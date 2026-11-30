# Especificación SDD — Módulo 03: Escáner Comercial Hiperlocal, Enriquecimiento y Pipeline de Prospectos (`/admin`)

- **Versión:** `1.0.0`
- **Fecha y hora:** `2026-11-30 13:24:05-04:00` (`America/Caracas`, `UTC-4`)
- **Estado:** `BORRADOR — PENDIENTE DE APROBACIÓN EXPLÍCITA (FASE 1 SDD)`
- **Proyecto:** `enCatia` / Hub Multi-Zona (`dPana Soft, C.A.`)
- **Referencias Obligatorias:**
  - [`specs/mvp-encatia.spec.md`](./mvp-encatia.spec.md) (`v1.0.0`)
  - [`specs/hub-multizona-v2.spec.md`](./hub-multizona-v2.spec.md) (`v2.0`)
  - [`specs/paginacion-seccion-gratuitos.spec.md`](./paginacion-seccion-gratuitos.spec.md)
  - [`docs/superpowers/plans/2026-11-29-mvp-encatia.md`](../docs/superpowers/plans/2026-11-29-mvp-encatia.md)
  - [`.agents/skills/escaner-comercial-venezuela/SKILL.md`](../.agents/skills/escaner-comercial-venezuela/SKILL.md)

---

## 0. Análisis de Alineación y Restricciones Globales del Proyecto

Tras auditar las especificaciones y el código existente de `enCatia`, este módulo respeta estrictamente las siguientes restricciones arquitectónicas:

1. **Stack Frontend (`src/`):** React 19 + TypeScript Strict + Vite 6 + Tailwind CSS v4 + React Router v7 + `@tanstack/react-query` + `zustand` + `react-hook-form` + `zod` + `@tanstack/react-table` (`DataTable`). **No es Next.js** (prohibido usar `export const runtime = 'edge'`).
2. **Aislamiento Estricto de Bundle (Zero Scraping en Cliente):** Ninguna dependencia de scraping, navegador headless, Redis, BullMQ, Python, `crawl4ai` o `instaloader` puede importarse dentro de `src/` ni en el `package.json` raíz de Vite. Todo el pipeline de captura y enriquecimiento reside exclusivamente fuera de `src/` bajo `services/geo-scanner/`.
3. **Resolución de Hallazgos Críticos en Migraciones Previas:**
   - **Constraint heredada `businesses.sector`:** En `supabase/migrations/20261129193752_encatia_core_schema.sql`, la columna `businesses.sector` posee un `CHECK` cerrado a los 12 slugs de Catia, lo cual bloquearía migrar comercios de otras zonas del Hub Multi-Zona (`zone-el-valle`, `zone-petare`, `zone-maiquetia`, etc.) o el valor `'otro'`. La migración SQL de este módulo debe reemplazar dicho `CHECK` por validación no vacía y coherente con `zones`/`geo_sectors`.
   - **Extensión PostGIS:** El esquema core actual solo habilita `pgcrypto`. La nueva migración habilitará `postgis`, `pg_trgm` y `unaccent` para soportar geometrías `Point(4326)`, índices `GIST`, distancias geográficas en metros y deduplicación por similitud de nombre (`> 85%`).
   - **Seguridad RLS de Tablas de Prospección:** A diferencia de la tabla `businesses` (lectura pública cuando está activa) o `zones` (lectura pública), las tablas `raw_businesses`, `geo_sectors`, `scan_jobs` y `scan_grid_cells` son **estrictamente internas**: lectura/escritura en cliente solo mediante `public.is_encatia_admin()` y acceso de backend del worker vía `service_role`.
4. **Disciplina Horaria Venezuela (`America/Caracas`, `UTC-4`):** Todo timestamp de migraciones (`YYYYMMDDHHMMSS_...sql`), scripts (`-04:00`), expiración de caché (30 días), métricas de escaneo y fechas mostradas en `/admin` opera en `America/Caracas` (`UTC-4`).
5. **Estética Rústico-Urbana Light/Dark:** Toda la UI de la nueva pestaña en `/admin` utiliza exclusivamente tokens CSS semánticos de `src/index.css` (`--background`, `--card`, `--muted`, `--foreground`, `--border`, `--primary`, `--accent-flash`, `--success`, `--warning`, `--asphalt`). Prohibido hardcodear colores hex en archivos `.tsx`.

---

## 1. Arquitectura Separada (Worker Fuera de `src/` + UI en `/admin`)

### 1.1 Diagrama de Componentes y Flujo de Datos

```text
┌───────────────────────────────────────────────────────────────────────────────┐
│  services/geo-scanner/ (Fuera de src/ · Docker Compose / VPS / Local Ops)     │
│                                                                               │
│  [1] Node/TS BullMQ Orchestrator (services/geo-scanner/orchestrator/)         │
│      ├── Queue: generate-grid  ──► Lee ZoneBounds de `zones` (step 200m)      │
│      ├── Queue: fetch-places   ──► Motor Principal: gosom/google-maps-scraper │
│      │                             Motor Alternativo: Google Places API (New) │
│      ├── Deduplication Gate    ──► Redis TTL 30d + RPC `upsert_raw_business`  │
│      ├── Queue: enrich-social  ──► Llama Worker Python (rate-limit estricto)  │
│      └── Queue: score-lead     ──► Diccionario VE + Tier A/B/C ──► Supabase   │
│                                                                               │
│  [2] Python Enricher Worker (services/geo-scanner/enricher/)                  │
│      ├── unclecode/crawl4ai        (webs, Linktree, wa.me, IG, TikTok, email) │
│      ├── Search Discovery          (site:instagram.com "Nombre" "Zona")       │
│      ├── instaloader/instaloader   (bio + últimos 12 posts, caché Redis 30d)  │
│      └── Signal & Phone Normalizer (584XXXXXXXXX + keywords + promos JSONB)   │
└───────────────────────────────────────┬───────────────────────────────────────┘
                                        │ Supabase Service Role (HTTPS / RPC)
                                        ▼
┌───────────────────────────────────────────────────────────────────────────────┐
│  Supabase PostgreSQL + PostGIS (supabase/migrations/..._geo_scanner_schema)   │
│  • Jerarquía 4 niveles: STATE (zones.state) → ZONE (zones) → SECTOR           │
│    (geo_sectors) → BLOCK (scan_grid_cells ~200m)                              │
│  • geo_anchors (GIST 4326) + raw_businesses (Trigger anclas <300m + Dedup)    │
│  • RPC atómico: migrate_raw_business_rpc ──► inserta en `businesses`          │
└───────────────────────────────────────┬───────────────────────────────────────┘
                                        │ RLS: public.is_encatia_admin()
                                        ▼
┌───────────────────────────────────────────────────────────────────────────────┐
│  Frontend SPA enCatia (src/features/admin/) — SIN scraping en navegador       │
│  • Pestaña "Escáner & Prospectos" en AdminPage.tsx                            │
│  • Arquitectura Dual: DemoLocalRepository (lote realista Catia) ↔ Supabase    │
│  • DataTable (@tanstack/react-table) + filtros + acción 1 clic "Migrar"       │
│  • Enlace directo al Sticker QR Imprimible (StickerQrPrinter.tsx)             │
└───────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Estructura de Carpetas del Worker (`services/geo-scanner/`)

```text
services/geo-scanner/
├── docker-compose.yml              # Redis 7 + gosom-maps-scraper + orchestrator + enricher
├── .env.example                    # SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GOOGLE_PLACES_API_KEY, IG_SESSION...
├── orchestrator/                   # Node.js 22 + TypeScript + BullMQ + ioredis + @supabase/supabase-js
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                # Arranque de workers BullMQ + API HTTP local opcional para disparar jobs
│       ├── config.ts               # Rate limits, TTL 30d, TZ='America/Caracas'
│       ├── grid/
│       │   └── grid-generator.ts   # Grilla 200m (150m-250m) desde ZoneBounds / geo_sectors
│       ├── providers/
│       │   ├── gosom-client.ts     # Cliente REST API para gosom/google-maps-scraper
│       │   └── google-places.ts    # Alternativa oficial Places API (New) SearchNearby + validación anclas
│       ├── queues/
│       │   ├── generate-grid.job.ts
│       │   ├── fetch-places.job.ts
│       │   ├── enrich-social.job.ts
│       │   └── score-lead.job.ts
│       └── scoring/
│           └── lead-scorer.ts      # Paridad exacta con diccionario VE y Tier A/B/C
└── enricher/                       # Python 3.11+ (FastAPI / Redis worker + pytest)
    ├── pyproject.toml
    ├── requirements.txt            # crawl4ai, instaloader, fastapi, uvicorn, redis, phonenumbers, pytest
    └── app/
        ├── main.py                 # Endpoint interno /enrich + healthcheck
        ├── cache.py                # Caché Redis 30 días por place_id / website / instagram_handle
        ├── crawlers/
        │   ├── web_crawler.py      # unclecode/crawl4ai (extracción IG, TikTok, wa.me, linktr.ee, emails)
        │   ├── search_discovery.py # Fallback site:instagram.com "<Nombre>" "<Zona>"
        │   └── ig_instaloader.py   # instaloader con rate-limit estricto, backoff y caché 30d
        ├── extractors/
        │   └── signal_detector.py  # Diccionario VE (pagos, servicios, promos)
        ├── normalizers/
        │   └── phone_ve.py         # Normalización 584XXXXXXXXX + validación prefijo móvil WhatsApp
        └── tests/
            ├── test_signal_detector.py
            └── test_phone_ve.py
```

### 1.3 Motores de Extracción, Grid Mode 200m y Política de Rate-Limit

1. **División Territorial en 4 Niveles (`STATE → ZONE → SECTOR → BLOCK`):**
   - **Nivel 1 (`STATE`):** Columna `zones.state` (ej. `Distrito Capital`, `La Guaira`, `Miranda`, `Zulia`, `Carabobo`, `Lara`).
   - **Nivel 2 (`ZONE`):** Tabla maestra `zones` existente (`zone-catia`, `zone-el-valle`, `zone-petare`, `zone-chacao`, `zone-maiquetia`, etc.) con `bounds: ZoneBounds` (`north`, `south`, `east`, `west`).
   - **Nivel 3 (`SECTOR`):** Tabla `geo_sectors` vinculada a `zone_id` (ej. `perez-bonalde`, `plaza-sucre`, `bulevar-catia`, `propatria`, `gato-negro`, etc.) con centroide y bounding box/polígono propio.
   - **Nivel 4 (`BLOCK` / Cuadra):** Tabla `scan_grid_cells` generada al dividir el `ZoneBounds` (o polígono del sector) en nodos equidistantes cada **`200m`** (configurable `150m–250m`). En latitudes venezolanas (`~10.5° N`):
     - Paso de latitud $\Delta\text{lat} \approx \frac{200}{110\,574} \approx 0.001809^\circ$.
     - Paso de longitud $\Delta\text{lng} \approx \frac{200}{111\,320 \cdot \cos(\text{lat})} \approx 0.001827^\circ$.
     - Cada celda genera un identificador determinístico `cell_code` (ej. `catia:r04:c07` o índice Uber H3 res 9/10) para reanudar escaneos sin repetir celdas ya consultadas dentro de los últimos 30 días.

2. **Motor Principal (`gosom/google-maps-scraper` Docker REST API):**
   - Contenedor configurado en `services/geo-scanner/docker-compose.yml` consumido vía HTTP REST API desde el job `fetch-places`.
   - Ejecuta búsquedas por celda de 200m + lista de categorías objetivo venezolanas (`talleres automotrices`, `barberías`, `restaurantes y comida rápida`, `panaderías`, `reparación de celulares y electrónica`, `repuestos automotrices`, `ferreterías`, `farmacias`, `tiendas de ropa y calzado`) para eludir el límite de ~60–120 resultados por consulta de Maps.
   - Captura `place_id`, `name`, `category`, `phone_raw`, `website`, `email` (si gosom lo extrae), `address_raw`, `latitude`, `longitude`, `rating`, `reviews_count`.

3. **Motor Alternativo Oficial (`Google Places API (New)`):**
   - Configurado como proveedor intercambiable (`ENGINE=google_places`) para:
     1. **Siembra y verificación de `geo_anchors`** (bancos, cadenas retail, estaciones de Metro, plazas, centros comerciales).
     2. **Validación de precisión legal y datos estructurados** en zonas piloto usando `places:searchNearby` (`includedTypes`: `auto_repair`, `beauty_salon`, `restaurant`, `bakery`, `pharmacy`, `hardware_store`, `electronics_store`, `clothing_store`) con `radius = 200.0`, caché en Redis de **30 días por `place_id`** y field mask mínimo para controlar costos.

4. **Pipeline de Enriquecimiento Python (`services/geo-scanner/enricher/`) y Control Anti-Bloqueo:**
   - **Paso A (Normalización WhatsApp):** Limpia `phone_raw` al estándar `584XXXXXXXXX` (detectando operadoras móviles `412`, `414`, `424`, `416`, `426` vs fijos `212/...`). Verifica si existen enlaces `wa.me/` o `api.whatsapp.com` durante el crawling web para marcar `whatsapp_verified = true`.
   - **Paso B (Web / Linktree con `unclecode/crawl4ai`):** Si el comercio posee `website` (incluyendo `linktr.ee`, `beacons.ai`, `bio.link`, `wa.me`), `crawl4ai` renderiza y extrae enlaces salientes (`instagram.com`, `tiktok.com`, `wa.me`), correos electrónicos y texto limpio para detección de señales.
   - **Paso C (Descubrimiento por Search API):** Si no tiene `website` o no expuso Instagram en su web, consulta Search API con `site:instagram.com "<Nombre Local>" "<Zona>"` (ej. `site:instagram.com "Barberia El Bulevar" "Catia"`) tomando el primer perfil coincidente por similitud de nombre/ubicación.
   - **Paso D (Análisis Instagram con `instaloader/instaloader`):**
     - **Caché obligatorio 30 días en Redis:** Antes de consultar Instagram, verifica `ig:profile:{handle}` (`TTL = 2592000s`). Si existe caché vigente, reutiliza bio, `followers_count` y textos sin golpear Instagram.
     - **Rate-limit estricto BullMQ:** Concurrencia máxima `1` en la cola `enrich-social`, pausa base `10s ± 3s` de jitter entre solicitudes y backoff exponencial (`5m → 30m → 2h`) ante HTTP `429` o challenge, marcando el prospecto con `enrich_error` sin bloquear el resto del lote.
     - Extrae `followers`, `biography`, `external_url` y texto de los últimos `<= 12` posts para el detector de señales y promociones.

---

## 2. Esquema PostgreSQL + PostGIS

**Archivo futuro de migración (Fase 2):** `supabase/migrations/<YYYYMMDDHHMMSS>_geo_scanner_schema.sql`  
*(Con timestamp real al momento de creación en `America/Caracas`, `-04:00`.)*

### 2.1 Cabecera, Extensiones y Compatibilidad Previa

```sql
-- Fecha y hora: <YYYY-MM-DD HH:MM:SS>-04:00 (America/Caracas)
-- Migración 03: Pipeline Geo-Scanner Hiperlocal, Puntos Ancla PostGIS,
-- Jerarquía 4 Niveles (State -> Zone -> Sector -> Block) y Prospectos Crudos.

BEGIN;

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Compatibilidad Hub Multi-Zona: permitir sectores de cualquier zona y 'otro' en businesses
ALTER TABLE public.businesses
  DROP CONSTRAINT IF EXISTS businesses_sector_check;

ALTER TABLE public.businesses
  ADD CONSTRAINT businesses_sector_nonempty_check
  CHECK (char_length(trim(sector)) > 0);
```

### 2.2 Jerarquía Geográfica (`geo_sectors`, `scan_jobs`, `scan_grid_cells`)

1. **`public.geo_sectors` (Nivel 3: Sector dentro de Zona):**
   - `id TEXT PRIMARY KEY` (ej. `'catia:perez-bonalde'`)
   - `zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE`
   - `slug TEXT NOT NULL` (ej. `'perez-bonalde'`)
   - `name TEXT NOT NULL` (ej. `'Pérez Bonalde'`)
   - `center_lat DOUBLE PRECISION NOT NULL`
   - `center_lng DOUBLE PRECISION NOT NULL`
   - `bounds JSONB NOT NULL` (`{ north, south, east, west }`)
   - `geom GEOMETRY(Polygon, 4326)` (índice `GIST`)
   - `UNIQUE (zone_id, slug)`

2. **`public.scan_jobs` y `public.scan_grid_cells` (Nivel 4: Cuadra / Celda 200m):**
   - `scan_jobs`: `id UUID PK`, `zone_id TEXT REFERENCES zones(id)`, `sector_slug TEXT`, `engine TEXT CHECK (engine IN ('gosom_maps', 'google_places', 'demo_simulation'))`, `grid_step_meters INTEGER NOT NULL DEFAULT 200`, `bounds JSONB NOT NULL`, `status TEXT CHECK (status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'PARTIAL'))`, `total_cells INTEGER`, `scanned_cells INTEGER`, `raw_found INTEGER`, `dedup_skipped INTEGER`, `started_at TIMESTAMPTZ`, `finished_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ DEFAULT NOW()`.
   - `scan_grid_cells`: `id UUID PK`, `job_id UUID REFERENCES scan_jobs(id) ON DELETE CASCADE`, `zone_id TEXT NOT NULL`, `sector_slug TEXT NOT NULL`, `cell_code TEXT NOT NULL`, `center_lat DOUBLE PRECISION NOT NULL`, `center_lng DOUBLE PRECISION NOT NULL`, `radius_m INTEGER NOT NULL DEFAULT 200`, `geom GEOMETRY(Point, 4326) NOT NULL`, `status TEXT CHECK (status IN ('PENDING', 'DONE', 'FAILED'))`, `places_count INTEGER DEFAULT 0`, `scanned_at TIMESTAMPTZ`, `UNIQUE (zone_id, cell_code)`.

### 2.3 Tabla `public.geo_anchors` y Semilla Inicial de Catia

```sql
CREATE TABLE IF NOT EXISTS public.geo_anchors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  sector_slug TEXT,
  name TEXT NOT NULL,
  anchor_type TEXT NOT NULL CHECK (
    anchor_type IN ('BANK', 'RETAIL_CHAIN', 'METRO', 'PLAZA', 'MALL')
  ),
  address_short TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  geom GEOMETRY(Point, 4326) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (zone_id, name)
);

CREATE INDEX IF NOT EXISTS idx_geo_anchors_geom
  ON public.geo_anchors USING GIST (geom);

CREATE INDEX IF NOT EXISTS idx_geo_anchors_zone_type
  ON public.geo_anchors (zone_id, anchor_type, is_active);
```

#### Semilla Inicial Obligatoria: 10 Puntos Ancla Reales en Catia (`zone-catia`)

*(Nota de validación: las coordenadas semilla listadas están acotadas dentro de los límites de `zone-catia` `{ north: 10.534, south: 10.494, east: -66.918, west: -66.972 }` y deben confirmarse/afinarse contra Google Places API / levantamiento en campo durante la ejecución del Piloto en Fase 2.)*

| # | `name` | `anchor_type` | `sector_slug` | Lat / Lng Referencial |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `Estación Metro Pérez Bonalde` | `METRO` | `perez-bonalde` | `10.5119, -66.9445` |
| 2 | `Plaza Sucre de Catia` | `PLAZA` | `plaza-sucre` | `10.5142, -66.9424` |
| 3 | `Estación Metro Plaza Sucre` | `METRO` | `plaza-sucre` | `10.5147, -66.9418` |
| 4 | `Mango Bajito Catia` | `RETAIL_CHAIN` | `bulevar-catia` | `10.5125, -66.9438` |
| 5 | `Traki Bulevar de Catia` | `RETAIL_CHAIN` | `bulevar-catia` | `10.5131, -66.9431` |
| 6 | `Farmatodo Av. Sucre / Pérez Bonalde` | `RETAIL_CHAIN` | `perez-bonalde` | `10.5112, -66.9449` |
| 7 | `Banco de Venezuela Bulevar de Catia` | `BANK` | `bulevar-catia` | `10.5136, -66.9428` |
| 8 | `Banesco Pérez Bonalde` | `BANK` | `perez-bonalde` | `10.5121, -66.9441` |
| 9 | `Mercado Municipal de Catia` | `MALL` | `perez-bonalde` | `10.5105, -66.9456` |
| 10 | `C.C. Propatria` | `MALL` | `propatria` | `10.5067, -66.9522` |

### 2.4 Tabla `public.raw_businesses`

```sql
CREATE TABLE IF NOT EXISTS public.raw_businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id TEXT UNIQUE,
  zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  sector_slug TEXT NOT NULL,
  block_cell_id TEXT,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'comercio-general',
  suggested_category TEXT NOT NULL DEFAULT 'comercio-general',
  phone_raw TEXT,
  whatsapp_e164 TEXT, -- Normalizado 584XXXXXXXXX (compatible con wa.me/584XXXXXXXXX)
  whatsapp_verified BOOLEAN NOT NULL DEFAULT FALSE,
  email TEXT,
  website TEXT,
  instagram_handle TEXT,
  instagram_followers INTEGER,
  tiktok_url TEXT,
  address_raw TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  geom GEOMETRY(Point, 4326) NOT NULL,
  rating DOUBLE PRECISION,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  nearest_anchors JSONB NOT NULL DEFAULT '[]'::jsonb,
  landmark_reference TEXT NOT NULL DEFAULT '',
  detected_keywords TEXT[] NOT NULL DEFAULT '{}',
  detected_promos JSONB NOT NULL DEFAULT '[]'::jsonb,
  lead_tier TEXT NOT NULL DEFAULT 'C' CHECK (lead_tier IN ('A', 'B', 'C')),
  lead_score INTEGER NOT NULL DEFAULT 0 CHECK (lead_score BETWEEN 0 AND 100),
  status TEXT NOT NULL DEFAULT 'RAW' CHECK (status IN ('RAW', 'ENRICHED', 'MIGRATED', 'DISCARDED')),
  migrated_business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,
  source_engine TEXT NOT NULL DEFAULT 'gosom_maps',
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  enriched_at TIMESTAMPTZ,
  migrated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_raw_businesses_geom
  ON public.raw_businesses USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_raw_businesses_zone_sector_status
  ON public.raw_businesses (zone_id, sector_slug, status);
CREATE INDEX IF NOT EXISTS idx_raw_businesses_tier_status
  ON public.raw_businesses (lead_tier, status);
CREATE INDEX IF NOT EXISTS idx_raw_businesses_keywords
  ON public.raw_businesses USING GIN (detected_keywords);
CREATE INDEX IF NOT EXISTS idx_raw_businesses_name_trgm
  ON public.raw_businesses USING GIN (lower(unaccent(name)) gin_trgm_ops);
```

### 2.5 Trigger PostGIS de Puntos Ancla (`< 300m`) y `landmark_reference`

Al insertar o actualizar ubicación en `raw_businesses`, un trigger `BEFORE INSERT OR UPDATE OF latitude, longitude, geom` ejecutará:

1. Construir `NEW.geom := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)`.
2. Consultar los **2 `geo_anchors` activos más cercanos en un radio `< 300m`** dentro de la misma zona:

```sql
SELECT jsonb_agg(
  jsonb_build_object(
    'anchor_id', a.id,
    'name', a.name,
    'anchor_type', a.anchor_type,
    'distance_m', a.metros
  )
)
INTO v_anchors
FROM (
  SELECT
    id,
    name,
    anchor_type,
    ROUND(ST_Distance(geom::geography, NEW.geom::geography))::INTEGER AS metros
  FROM public.geo_anchors
  WHERE zone_id = NEW.zone_id
    AND is_active = TRUE
    AND ST_DWithin(geom::geography, NEW.geom::geography, 300)
  ORDER BY geom <-> NEW.geom
  LIMIT 2
) AS a;
```

3. Generar `NEW.landmark_reference` automático (solo si no fue editado manualmente):
   - **2 anclas encontrados:** `"A <d1>m de <Ancla1> y a <d2>m de <Ancla2>"` (ej. `"A 45m de Mango Bajito Catia y a 110m de Estación Metro Pérez Bonalde"`).
   - **1 ancla encontrado:** `"Cerca de <Ancla1> (a <d1>m)"`.
   - **0 anclas en `< 300m`:** Fallback limpio usando `address_raw` o sector (`"Sector <sector_slug> · <address_raw>"`).

### 2.6 Reglas de Deduplicación y RPCs Atómicos

1. **Deduplicación Obligatoria (`upsert_raw_business_rpc`):**
   - **Regla 1 (Determinística por `place_id`):** Si `p_place_id IS NOT NULL` y existe en `raw_businesses`, actualiza métricas frescas (`rating`, `reviews_count`, `website`, `phone_raw`) conservando `status = 'MIGRATED'` o `'DISCARDED'` si ya fue procesado por un operador.
   - **Regla 2 (Espacial + Nombre para nodos solapados o sin `place_id`):** Si no coincide `place_id`, busca coincidencia en `raw_businesses` donde:
     - `zone_id = p_zone_id`
     - `ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography, 15)` (`< 15 metros`)
     - `similarity(lower(unaccent(name)), lower(unaccent(p_name))) > 0.85` (`> 85%` de similitud trigram).
     - Si existe coincidencia, **no inserta fila duplicada**; fusiona campos faltantes (`coalesce`) e incrementa contador de duplicados evitados en `scan_jobs`.
   - **Regla 3 (Alerta de Solapamiento con Directorio Público):** Al listar prospectos, se puede marcar si ya existe un comercio publicado en `businesses` con el mismo `whatsapp_phone` normalizado o a `< 15m` con similitud `> 85%`.

2. **Migración Atómica 1-Clic (`migrate_raw_business_rpc`):**
   - Ejecuta `BEGIN ... COMMIT` verificando `public.is_encatia_admin()`.
   - Bloquea la fila `raw_businesses` con `FOR UPDATE` para evitar doble migración concurrente.
   - Si `status = 'MIGRATED'` y `migrated_business_id IS NOT NULL`, retorna el negocio existente de forma idempotente.
   - Inserta el nuevo comercio en `public.businesses` (con `slug` único, teléfono normalizado `584XXXXXXXXX`, `zone_id`, `sector`, `latitude`, `longitude`, `landmark_reference`, `payment_methods`, `has_delivery`, `tags`, `merchant_pin` aleatorio 4 dígitos, `is_verified = false`, `status = 'active'` o `'pending'`), actualiza `raw_businesses.status = 'MIGRATED'`, `migrated_business_id = v_biz_id`, `migrated_at = NOW()`.

3. **Políticas RLS y Cierre de Migración:**
   - `geo_anchors`: `SELECT` público para `is_active = TRUE` o admin; `ALL` exclusivo para `public.is_encatia_admin()`.
   - `geo_sectors`, `scan_jobs`, `scan_grid_cells`, `raw_businesses`: `ENABLE ROW LEVEL SECURITY` + política única `ALL USING (public.is_encatia_admin()) WITH CHECK (public.is_encatia_admin())`.
   - Cierre obligatorio del archivo SQL: `NOTIFY pgrst, 'reload schema';`.

---

## 3. Diccionario de Señales Comerciales (Venezuela) y Lead Scoring

### 3.1 Diccionario de Señales y Normalización

El extractor (tanto en Python `signal_detector.py` como en TypeScript `src/domain/geo-scanner.ts`) normaliza acentos y mayúsculas para analizar `bio`, `posts`, `website` y título/categoría de Maps:

| Categoría de Señal | Keywords Canónicas (`detected_keywords`) | Patrones / Sinónimos Detectados | Mapeo hacia `businesses` (al migrar) |
| :--- | :--- | :--- | :--- |
| **Pagos** | `cashea`, `krece`, `pago-movil`, `zelle`, `binance`, `bcv`, `divisas`, `punto` | `cashea`, `krece`, `pago movil`, `pago móvil`, `pagomovil`, `zelle`, `binance`, `usdt`, `bcv`, `tasa bcv`, `divisas`, `efectivo $`, `punto`, `punto de venta` | `payment_methods`: `'cashea'`, `'pago-movil'`, `'zelle'`, `'binance'`, `'punto'`, `'efectivo-usd'` (`divisas`), `'efectivo-bs'` (`bcv`). Si no detecta ninguno, fallback `['pago-movil']`. |
| **Servicios** | `delivery`, `envios`, `pick-up`, `24-horas`, `mayor-y-detal` | `delivery`, `motorizado`, `envios`, `envíos`, `envios nacionales`, `pick up`, `pickup`, `retiro en tienda`, `24 horas`, `24h`, `24/7`, `mayor y detal`, `al mayor` | `has_delivery = true` si incluye `delivery` o `envios`. Se añaden como `tags` legibles (`24 horas`, `Precios al mayor`, `Delivery`, `Pick Up`). |
| **Promociones** | `2x1`, `3x2`, `combo`, `oferta`, `promo`, `descuento`, `porcentaje`, `gratis`, `regalo` | `2x1`, `3x2`, `combo`, `oferta`, `promo`, `promocion`, `descuento`, `\d+\s*%`, `-%`, `gratis`, `regalo`, `obsequio` | Alimenta `detected_promos` (`{ keyword, snippet, source, captured_at }`) y sirve como señal de negocio activo para Scoring **Tier B**. |

### 3.2 Reglas Determinísticas de Lead Scoring (`calculateLeadTier`)

Evaluación estricta en orden descendente (`A → B → C`):

1. **Helper de Web Propia (`hasOwnWebsite`):**
   - Devuelve `false` si `website` es vacío o apunta a redes/agregadores (`instagram.com`, `tiktok.com`, `facebook.com`, `wa.me`, `api.whatsapp.com`, `linktr.ee`, `beacons.ai`, `bio.link`, `taplink.cc`). Solo dominios propios cuentan como web propia.
2. **`Tier A` (Ancla / Alto Tráfico — Candidato Plan VIP + AIPOS Express):**
   - Condición: `instagram_followers > 10000 || reviews_count > 100`.
3. **`Tier B` (Comercio Activo — Candidato Plan Comercio):**
   - Condición (si no es Tier A): `(instagram_followers >= 1000 && instagram_followers <= 10000) || (detected_promos.length > 0 && !hasOwnWebsite)`.
4. **`Tier C` (Invisible Digital / Calle — Candidato Alta Gratis + Sticker QR):**
   - Condición (resto de casos): `< 1,000` seguidores y `<= 100` reseñas sin promos activas sin web, o presencia exclusiva en Maps/calle.

Además, se calcula un `lead_score` (`0..100`) para ordenar dentro de cada Tier combinando presencia de WhatsApp válido (`+25`), Instagram encontrado (`+20`), señales de pago populares como Cashea/Pago Móvil (`+15`), promos activas (`+15`), reseñas (`+15`) y ancla `<150m` (`+10`).

---

## 4. Contratos TypeScript, Capa Dual y Módulos en `src/`

### 4.1 Nuevos Tipos en `src/domain/types.ts`

```ts
export type GeoAnchorType = 'BANK' | 'RETAIL_CHAIN' | 'METRO' | 'PLAZA' | 'MALL';
export type LeadTier = 'A' | 'B' | 'C';
export type RawBusinessStatus = 'RAW' | 'ENRICHED' | 'MIGRATED' | 'DISCARDED';

export interface GeoAnchor {
  id: string;
  zone_id: string;
  sector_slug?: string;
  name: string;
  anchor_type: GeoAnchorType;
  address_short: string;
  latitude: number;
  longitude: number;
  is_active: boolean;
  created_at: string;
}

export interface NearestAnchorRef {
  anchor_id: string;
  name: string;
  anchor_type: GeoAnchorType;
  distance_m: number;
}

export interface DetectedPromoSignal {
  keyword: string;
  snippet: string;
  source: 'bio' | 'post' | 'website' | 'maps';
  captured_at: string;
}

export interface RawBusiness {
  id: string;
  place_id: string | null;
  zone_id: string;
  sector_slug: string;
  block_cell_id?: string;
  name: string;
  category: string;
  suggested_category: BusinessCategory;
  phone_raw?: string;
  whatsapp_e164?: string; // Normalizado 584XXXXXXXXX
  whatsapp_verified: boolean;
  email?: string;
  website?: string;
  instagram_handle?: string;
  instagram_followers?: number;
  tiktok_url?: string;
  address_raw: string;
  latitude: number;
  longitude: number;
  rating?: number;
  reviews_count: number;
  nearest_anchors: NearestAnchorRef[];
  landmark_reference: string;
  detected_keywords: string[];
  detected_promos: DetectedPromoSignal[];
  lead_tier: LeadTier;
  lead_score: number;
  status: RawBusinessStatus;
  migrated_business_id?: string | null;
  source_engine: 'gosom_maps' | 'google_places' | 'demo_simulation';
  enriched_at?: string | null;
  migrated_at?: string | null;
  created_at: string;
}

export interface RawBusinessFilters {
  zoneId?: string;
  sectorSlug?: string;
  leadTier?: LeadTier | 'all';
  status?: RawBusinessStatus | 'all';
  keyword?: string;
}

export interface MigrateRawBusinessOverrides {
  whatsapp_phone?: string;
  category?: BusinessCategory;
  sector?: CatiaSector;
  custom_sector?: string;
  plan?: BusinessPlan;
  is_verified?: boolean;
  status?: BusinessStatus;
  landmark_reference?: string;
}
```

### 4.2 Lógica Pura Compartida (`src/domain/geo-scanner.ts`)

Funciones puras con cobertura unitaria en Vitest:
- `extractCommercialSignals(text, source, now)`: detecta keywords y promos según el diccionario de la Sección 3.1.
- `hasOwnWebsiteDomain(website)`: distingue dominios propios vs Linktree/redes/WhatsApp.
- `calculateLeadTier(params)`: retorna `{ lead_tier: LeadTier, lead_score: number }`.
- `haversineMeters(lat1, lng1, lat2, lng2)` y `computeNearestAnchorsLocal(lat, lng, anchors, radiusMeters = 300, limit = 2)`: replica exacta del cálculo PostGIS para `DemoLocalRepository`.
- `buildLandmarkReferenceFromAnchors(anchors, sectorLabel, addressRaw)`: genera el texto sugerido de referencia criolla.
- `mapRawCategoryToBusinessCategory(rawCategory)`: traduce categorías de Google Maps (`auto_repair`, `barber_shop`, `bakery`, `pharmacy`, `hardware_store`, `electronics_store`, etc.) al enum `BusinessCategory` de `enCatia`.
- `buildBusinessInputFromRaw(raw, overrides)`: construye `CreateBusinessInput` listo para `createBusiness`, integrando `normalizeVenezuelanPhone`, `payment_methods`, `has_delivery`, `tags`, `latitude`, `longitude` y `landmark_reference`.

### 4.3 Extensión de `EnCatiaRepository` (`src/data/repository.ts` + `queries.ts`)

Nuevos métodos obligatorios en `DemoLocalRepository` y `SupabaseRepository`:
- `listGeoAnchors(zoneId?: string): Promise<GeoAnchor[]>`
- `listRawBusinesses(filters?: RawBusinessFilters): Promise<RawBusiness[]>`
- `migrateRawBusiness(rawId: string, overrides?: MigrateRawBusinessOverrides): Promise<{ rawBusiness: RawBusiness; business: Business }>`
- `updateRawBusinessStatus(rawId: string, status: RawBusinessStatus): Promise<RawBusiness>`
- `simulatePilotGridScan?(zoneId: string, sectorSlug: string): Promise<{ added: number; deduplicated: number; totalAnchorsLinked: number }>` *(operación de prueba en `DemoLocalRepository` sobre grilla de 200m en Pérez Bonalde / Plaza Sucre).*

---

## 5. Integración en `/admin` de `enCatia`

### 5.1 Nueva Pestaña en `src/features/admin/AdminPage.tsx`

- Ampliar `AdminTab` con `'scanner'`:
  - Etiqueta: **`Escáner & Prospectos`** (con contador de pendientes `RAW + ENRICHED`).
  - Icono: `Radar` / `Crosshair` de `lucide-react`.
- Renderiza el componente modular `src/features/admin/GeoScannerPanel.tsx` (y modal auxiliar `src/features/admin/RawBusinessDetailModal.tsx` / `MigrateProspectModal.tsx`).

### 5.2 Tabla Estándar `DataTable` (`@tanstack/react-table`) y Filtros

- **Tarjeta Resumen KPI (4 bloques compactos):**
  1. Total Prospectos en Zona / Sector (`RAW` + `ENRICHED`).
  2. Distribución por Tier (`Tier A` · `Tier B` · `Tier C`).
  3. Tasa de Cruce Digital (`% WhatsApp válido` · `% Instagram detectado`).
  4. Migrados a `enCatia` (`MIGRATED`).
- **Barra de Filtros (`filterSlot` + búsqueda global de `DataTable`):**
  - Selector de **Zona** (`zone_id`).
  - Selector de **Sector** (`sector_slug`, ej. `perez-bonalde`, `plaza-sucre`, `bulevar-catia`).
  - Selector de **Lead Tier** (`Todos | Tier A | Tier B | Tier C`).
  - Selector de **Estado** (`Todos | RAW | ENRICHED | MIGRATED | DISCARDED`).
  - Chips rápidos de **Señales Comerciales**: `Cashea`, `Delivery`, `2x1 / Promo`, `Solo WhatsApp`.
- **Columnas de la Tabla:**
  1. `Comercio / Anclas (<300m)`: Nombre, categoría sugerida, sector, texto `landmark_reference` y badges con distancia en metros a los hasta 2 anclas más cercanos.
  2. `Scoring & Señales`: `Badge` semántico por Tier (`Tier A` → `vip`/`primary`, `Tier B` → `flash`/`warning`, `Tier C` → `muted`), seguidores IG + reseñas Maps, chips de `detected_keywords` (ej. `Cashea`, `Delivery`, `2x1`).
  3. `Contacto`: WhatsApp normalizado (`+58...`) o aviso *"Sin teléfono móvil"* + `@instagram_handle` + web/Linktree.
  4. `Estado`: `RAW` | `ENRICHED` | `MIGRATED` | `DISCARDED`.
- **Menú de Acciones de 3 Puntos (`MoreVertical` vía `RowActionItem<RawBusiness>[]`):**
  1. **`Migrar a enCatia (1 clic)`** *(oculta si `status === 'MIGRATED' || status === 'DISCARDED'`)*:
     - Si el prospecto tiene `whatsapp_e164` válido (12 dígitos `58...`), ejecuta inmediatamente `migrateRawBusiness(raw.id)`, genera `slug` único con `createUniqueSlug`, normaliza teléfono con `normalizeVenezuelanPhone`, asigna `zone_id`, `latitude`, `longitude`, `tags`, `payment_methods`, `has_delivery` y `landmark_reference` desde los anclas.
     - **Caso borde sin teléfono válido:** Si `whatsapp_e164` está vacío o es inválido para WhatsApp, abre un mini modal validado con `react-hook-form` + `zod` (`venPhoneField`) para capturar o confirmar el número en calle antes de completar la migración.
     - Tras migrar con éxito, muestra toast con enlace directo **`Generar Sticker QR`** (cambia a la pestaña `'qr'` preseleccionando el nuevo comercio) y botón opcional de prospección por WhatsApp.
  2. **`Ver detalle, promos y anclas`**: Abre modal con bio/promociones detectadas, coordenadas en mapa/Google Maps y distancias exactas a anclas.
  3. **`Escribir por WhatsApp`**: Solo si tiene `whatsapp_e164`; abre `buildWhatsAppUrl` con mensaje prellenado de captación `enCatia`.
  4. **`Abrir Instagram`**: Solo si tiene `instagram_handle`.
  5. **`Descartar prospecto`** (`danger: true`): Marca `status = 'DISCARDED'` (ej. comercio cerrado o duplicado manual).

### 5.3 Semilla Realista en `DemoLocalRepository` (`src/data/seed-catia.ts`)

- Precarga los **10 puntos ancla reales de Catia** (`SEED_GEO_ANCHORS`) y un lote realista de **24 prospectos crudos (`SEED_RAW_BUSINESSES`)** distribuidos principalmente en **Pérez Bonalde, Plaza Sucre, Bulevar de Catia, Propatria y Gato Negro**, cubriendo:
  - Casos `Tier A` (`> 10k` seguidores o `> 100` reseñas), `Tier B` (`1k–10k` seguidores o promos sin web propia) y `Tier C` (`< 1k` o solo Maps).
  - Señales reales (`cashea`, `krece`, `pago-movil`, `zelle`, `binance`, `delivery`, `2x1`, `combo`).
  - Casos de prueba de borde: un comercio con `linktr.ee` + promos (debe puntuar `Tier B`), un comercio sin teléfono (`whatsapp_e164: undefined`) para probar el modal de captura en migración, y un comercio ya `MIGRATED`.
- Además, un botón **"Simular Escaneo Piloto (Grid 200m)"** en modo `demo` permite probar en vivo la inserción de un lote de cuadrícula con deduplicación (`0` duplicados) y cálculo automático de los 2 anclas a `< 300m`.

---

## 6. Plan de Piloto y Criterios de Aceptación (QA Gate)

### 6.1 Piloto Controlado: 1 km² en Pérez Bonalde / Plaza Sucre (Catia)

- **Polígono del Piloto (`1 km²` aprox.):** Bounding box acotado alrededor de Metro Pérez Bonalde y Plaza Sucre (`north: 10.5180, south: 10.5090, east: -66.9390, west: -66.9482`), dividido en una cuadrícula de `~200m` (`5 × 5 = 25` nodos).
- **Fases de Validación del Piloto:**
  1. **Piloto Smoke (Fase 2 Inicial):** Captura y enriquecimiento de **20–50 comercios de prueba** en el polígono para validar integración `gosom` / Places, `crawl4ai`, `instaloader`, trigger PostGIS y migración en `/admin`.
  2. **Benchmark de Densidad Completa (Skill `escaner-comercial-venezuela`):** Escalado sobre los 25 nodos multi-categoría esperando **≥ 150 comercios** en el `1 km²` sin truncamiento por el límite de Maps.
- **Métricas Verificables del Reporte de Piloto:**
  - `0` duplicados por `place_id` ni por proximidad (`< 15m`) + similitud de nombre (`> 85%`).
  - `100%` de los comercios dentro de Pérez Bonalde / Plaza Sucre con `nearest_anchors` poblado (`1–2` anclas a `< 300m`) y `landmark_reference` legible.
  - Reporte de tasa de cruce: `% con whatsapp_e164 normalizado`, `% con instagram_handle`, `% con detected_keywords` (`cashea`/`delivery`/`promos`) y desglose `Tier A / B / C`.

### 6.2 Criterios de Aceptación y Compuerta Final de QA

- [ ] **Aislamiento de Bundle:** `src/` no importa módulos de scraping, Redis, BullMQ ni Python; `npm run build` compila limpio sin incrementar el bundle público.
- [ ] **Esquema SQL + PostGIS:** Migración `supabase/migrations/<YYYYMMDDHHMMSS>_geo_scanner_schema.sql` con timestamp `-04:00`, `geo_anchors` (10 anclas de Catia + índice `GIST`), `raw_businesses`, trigger `< 300m`, función de deduplicación `< 15m` + `> 85%`, RPC `migrate_raw_business_rpc`, RLS estricto `is_encatia_admin()` y cierre `NOTIFY pgrst, 'reload schema';`.
- [ ] **Diccionario VE y Scoring:** Pruebas unitarias en Vitest (`src/domain/__tests__/geo-scanner.test.ts`) y Pytest (`services/geo-scanner/enricher/app/tests/`) validando extracción de `cashea`/`delivery`/`2x1`/etc., normalización `584XXXXXXXXX`, detección de agregadores (`linktr.ee`) como "sin web propia" y clasificación exacta `Tier A / B / C`.
- [ ] **UI `/admin` Dual (`Demo` ↔ `Supabase`):** Pestaña **"Escáner & Prospectos"** con `DataTable`, filtros por zona/sector/tier/keyword (`Cashea`, `Delivery`), menú `MoreVertical`, migración en 1 clic creando negocio con `createUniqueSlug` + `normalizeVenezuelanPhone` + anclas `< 300m`, transición directa a **Sticker QR**, y soporte completo Light/Dark sin hex hardcodeados.
- [ ] **Compuerta de Calidad Obligatoria en Verde:**
  - `npx oxlint` (0 errores)
  - `npx tsc --noEmit` (0 errores)
  - `npm run test` (100% tests pasando)
  - `npm run build` (build Vite + TS limpio)

---

> **Siguiente Paso (Esperando Aprobación):** Una vez apruebes esta especificación SDD, se procederá a la **Fase 2** generando el plan de implementación por bloques (`services/geo-scanner/`, migración SQL PostGIS, dominio + repositorio dual, UI `/admin` + tests) y ejecutando el bucle TDD/QA hasta dejar toda la compuerta en verde.
