# Spec 16 — Búsqueda Centrada en Coordenada (`+50m`), Modo Híbrido 2 Fases en GOSOM y Refactorización del Escáner (`cuadra`, `sector`, `zona`)

> **Fecha y hora:** `2026-12-06 10:15:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Estado:** `APROBADA POR EL USUARIO — EN EJECUCIÓN (LOOP SDD)`  
> **Módulos involucrados:** `services/geo-scanner/orchestrator/`, `src/domain/geo-scanner.ts`, `src/domain/types.ts`, `src/data/supabase-repository.ts`, `src/features/admin/GeoScannerPanel.tsx`, `src/features/admin/GeoTreeSelector.tsx`, `supabase/migrations/`

---

## 0. Diagnóstico Técnico Verificado (`10.5166, -66.9445`, `150m` → `200m` máx.)

1. **Causa 1 — Contaminación textual de sector/zona en el query (`services/geo-scanner/orchestrator/src/index.ts`):**
   El orquestador anexaba `${sectorSlug} ${zoneLabel}` al query de búsqueda, provocando que Google Maps re-centrara en el centroide de `Pérez Bonalde / Catia` (`360m–916m` de distancia) e ignorara la coordenada real enviada (`10.5166, -66.9445`).
2. **Causa 2 — `fast_mode: false` en `gosom` ignora `radius` (`gosom-client.ts`):**
   Verificado en el código fuente oficial de `gosom/google-maps-scraper` (`runner/jobs.go` y `gmaps/job.go`): `GmapJob` (`fast_mode: false`) no filtra por `radius`; solo `SearchJob` (`fast_mode: true`) ejecuta `filterAndSortEntriesWithinRadius`.
3. **Causa 3 — Keywords por rubros cerrados + `zoom: 17` + `depth: 1`:**
   Búsquedas combinadas (`restaurante farmacia barberia`) con `zoom: 17` (~1,410m de viewport) y `depth: 1` truncaban resultados y dejaban fuera los 7 locales reales ubicados entre **10m y 47m** de `10.5166, -66.9445`.
4. **Causa 4 — Ausencia de filtro espacial Haversine y fallback falso de coordenadas:**
   El orquestador no descartaba lugares fuera de rango y `gosom-client.ts` reemplazaba coordenadas `0`/`NaN` por `(params.lat, params.lng)`.
5. **Causa 5 — Deduplicación Redis / `upsert_raw_business_rpc` y filtros de mapa (`GeoTreeSelector.tsx`):**
   - `dedup:place:${place_id}` saltaba locales ya vistos en otros bloques/sectores sin asociarlos al bloque actual; `upsert_raw_business_rpc` no actualizaba `block_id` en re-escaneos.
   - `GeoTreeSelector.tsx` filtraba los marcadores solo al `block_id` activo y deduplicaba por `${name}-${lat.toFixed(4)}`, ocultando locales existentes dentro del área real de la cuadra/sector.

---

## 1. Reglas de Negocio (Aprobadas)

- **RN-01 Búsqueda Unificada por Localización Centrada y Radio (`center_lat`, `center_lng`, `+50m`):**
  - No se envía a GOSOM ningún indicador textual de si la búsqueda es por *cuadra*, *sector* o *zona*.
  - Todas las búsquedas (`block`, `sector` o `zone`) se rigen exclusivamente por las coordenadas centrales `(center_lat, center_lng)` y el radio base `requestedRadiusMeters` (para cuadra: `block.radius_m`; para sector/zona: radio calculado desde el centro a sus `bounds` si no se envía explícito) + **50 metros adicionales**:
    `effectiveRadiusMeters = requestedRadiusMeters + 50`.
  - Ejemplo: `150m` → `200m` a la redonda; `100m` → `150m` a la redonda.
- **RN-02 Búsqueda Genérica Sin Rubros (Todo lo que esté alrededor):**
  - Se eliminan los rubros específicos como filtro obligatorio (`taller mecanico repuestos`, `restaurante farmacia barberia`) y la concatenación de sector/zona.
  - En su lugar, la **Fase 1** consulta términos genéricos amplios de descubrimiento comercial en español (ej. `comercio`, `tienda`, `local`, `establecimiento`, `negocio`, `servicios`, `empresa`) centrados estrictamente en `(center_lat, center_lng)` con `zoom` calibrado y `depth` adecuado, para capturar **todos los locales comerciales registrados** en el área sin sesgo por categoría.
- **RN-03 Modo Híbrido en 2 Fases en GOSOM (`gosom-client.ts`):**
  - **Fase 1 — Descubrimiento Rápido y Acotado (`fast_mode: true`):**
    - Ejecuta las búsquedas genéricas centradas en `(lat, lng)` con `radius: effectiveRadiusMeters`, `zoom` dinámico y `depth` calibrado (ej. `depth: 3–5`).
    - Descarta inmediatamente todo resultado sin coordenadas reales válidas o cuya distancia Haversine respecto a `(center_lat, center_lng)` sea `> effectiveRadiusMeters`.
  - **Fase 2 — Enriquecimiento Completo GBP (`fast_mode: false` selectivo por URL directa):**
    - Toma únicamente los locales verificados dentro de `<= effectiveRadiusMeters` (con `google_maps_url` / `place_id` / `cid`) y los consulta en bloques controlados en `gosom` (`fast_mode: false`, `depth: 1`) para obtener ficha completa de Google Business (`is_gbp_claimed`, `photos_urls`, `google_reviews`, `reviews_per_rating`, `opening_hours_raw`, `description_raw`, `about_raw`, `price_range`).
    - Si Fase 2 falla o excede el tiempo en áreas muy densas, fusiona lo obtenido sin perder los resultados válidos de Fase 1 (y filtra nuevamente por distancia Haversine `<= effectiveRadiusMeters` para evitar cualquier desvío).
- **RN-04 Calibración Dinámica de `zoom` y `depth` en GOSOM según `effectiveRadiusMeters`:**
  - `<= 250m`: `zoom = 19`, `depth = 4`, `max_time = 180`
  - `251m – 450m`: `zoom = 18`, `depth = 4`, `max_time = 210`
  - `451m – 900m`: `zoom = 17`, `depth = 5`, `max_time = 240`
  - `901m – 1800m`: `zoom = 16`, `depth = 6`, `max_time = 300`
  - `> 1800m`: `zoom = 15`, `depth = 6`, `max_time = 300`
- **RN-05 Paridad en Google Places, Persistencia y Mapa Admin:**
  - `google-places.ts` también aplica `effectiveRadiusMeters = requestedRadius + 50` (respetando el máximo de la API) y post-filtro Haversine `<= effectiveRadiusMeters`.
  - `upsert_raw_business_rpc` reasigna `block_id` si el local vuelve a capturarse dentro del radio válido de una cuadra.
  - En el mapa de `GeoTreeSelector.tsx`, al seleccionar una cuadra o sector, se muestran todos los locales (`rawBusinesses` + `businesses`) que físicamente estén dentro de `<= effectiveRadiusMeters` (además del círculo punteado visual del límite `+50m` y el rectángulo `N × N` m).

---

## 2. Contratos e Interfaces Compartidas

- **`src/domain/geo-scanner.ts`:**
  - `computeEffectiveSearchRadius(requestedMeters: number, extraMeters = 50): number`
  - `computeBoundsRadiusMeters(bounds: ZoneBounds, centerLat: number, centerLng: number): number`
  - `isCoordinateWithinRadius(centerLat: number, centerLng: number, targetLat: number, targetLng: number, maxRadiusMeters: number): { valid: boolean; distanceMeters: number }`
- **`src/domain/types.ts` (`RunScanJobInput`):**
  - Añade `scope?: 'block' | 'sector' | 'zone'` y garantiza envío de `center_lat`, `center_lng` y `radius_m` en todo escaneo.
- **`services/geo-scanner/orchestrator/src/providers/gosom-client.ts`:**
  - `GENERIC_DISCOVERY_KEYWORDS`: términos genéricos centrados (sin rubros cerrados, sin nombre de sector/zona).
  - `computeGosomLimits(requestedRadiusMeters: number)`: calcula `effectiveRadiusMeters = requested + 50`, `zoom`, `depth`, `maxTime`.
  - `filterPlacesWithinRadius(...)`: filtra por coordenadas válidas y distancia Haversine `<= effectiveRadiusMeters`.
  - `fetchBlockViaGosom(...)`: implementa Fase 1 (`fast_mode: true`) + Fase 2 (`fast_mode: false` por URL directa) + fusión de atributos GBP + corte Haversine final.
- **`services/geo-scanner/orchestrator/src/index.ts`:**
  - `POST /jobs/scan` acepta búsqueda directa por `{ centerLat, centerLng, radiusMeters }` (cuadra, sector o zona) además de `blocks`, sin concatenar `sectorSlug` ni `zoneLabel` a los keywords.
  - Worker `fetch-places`: deduplicación por `blockId` o `scanScope` sin ocultar locales que pertenecen físicamente a la cuadra actual; filtro Haversine antes de `upsert_raw_business_rpc`.

---

## 3. Entregables de Verificación y Tests

1. **Suite automatizada (`services/geo-scanner/orchestrator/tests/gosom-limits.test.ts` + `src/domain/__tests__/geo-scanner.test.ts`):**
   - Verificación con el dataset real de `10.5166, -66.9445` (`150m` → `200m`): los 7 locales omitidos (`10m–47m`) y los válidos (`65m`, `113m`, `137m`) pasan; los 10 remotos (`361m–916m`) y `218m` se rechazan.
   - Verificación de ausencia total de `sectorSlug` / `zoneLabel` / rubros en el payload enviado a GOSOM y verificación del modo híbrido 2 fases con mocks de HTTP.
2. **Script de verificación en vivo (`services/geo-scanner/orchestrator/scripts/20261206_101500_verify_gosom_coords.ts`):**
   - Prueba real con `10.5166, -66.9445` (`150m` → `200m` efectivos) para auditar resultados devueltos vs límites.
3. **Compuerta QA completa:** `oxlint`, `tsc --noEmit`, `vitest run`, tests del orquestador y `npm run build` en verde.
