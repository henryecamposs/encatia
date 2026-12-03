# Línea de Tiempo e Itinerario Acumulativo de Pruebas de QA — `enCatia`

> **Regla de Preservación:** Este archivo acumula cronológicamente todas las pruebas y escenarios QA ejecutados o recomendados por versión. Nunca se eliminan pruebas anteriores.

---

### v0.1.0 – v0.7.0 (2026-11-29 / 2026-11-30 · MVP, Hub Multi-Zona v2 y UX Vitrina)
- **Suite Automatizada Inicial (Vitest):**
  - `src/domain/__tests__/time-caracas.test.ts`: Validación estricta de horarios y cierres en zona `America/Caracas` (`UTC-4`).
  - `src/domain/__tests__/offer-ranking.test.ts`: Prioridad de Ofertas Calientes (`Boost` → `VIP` → estándar) y filtrado de expiradas.
  - `src/data/__tests__/demo-repository.test.ts`: Semilla de Catia, recuperación ante corrupción JSON en `localStorage`, normalización telefónica, PIN único y moderación obligatoria de ofertas.
  - `src/features/chat/__tests__/ChatDrawer.test.tsx`: Contexto de oferta en chat híbrido y registro de salto a WhatsApp.
  - `src/features/merchant/__tests__/MerchantDashboardPage.test.tsx`: Acceso por teléfono + PIN rápido, métricas 30 días y creación de oferta en estado `pending`.
  - `src/store/__tests__/useAppStore.test.ts`: Cambio de tema Light/Dark y persistencia de estado global.
- **Pruebas Funcionales de Regresión:**
  - Header sticky fijado en móvil y escritorio (`overflow-x: clip`), carrusel horizontal de categorías sin apilamiento vertical, visor de imágenes HD (`ImageViewerModal`), tags globales en 2 filas y horarios semanales en `ShowcaseForm`.

---

### v0.8.0 (2026-12-01 · Hub Multi-Tenant `esmasbarato.com` y Geo-Scanner PostGIS)
- **Suite Automatizada Incorporada:**
  - `src/domain/__tests__/geo-scanner.test.ts` (6 pruebas): Resolución Multi-Tenant (`esmasbarato.com`, `encaracas.esmasbarato.com`, `encatia.esmasbarato.com`), generación de bloques `200m` y heurística comercial venezolana.
  - `src/features/admin/__tests__/AdminPage.test.tsx` (3 pruebas): Login Admin Demo, registro rápido de campo + Sticker QR, aprobación de ofertas desde menú de 3 puntos `MoreVertical` y filtrado/migración de prospectos (`Cashea` + sector) en 1 clic a Sticker QR.
  - `src/features/directory/__tests__/HomePage.test.tsx`: Validación de selector de Sectores en subdominio de zona vs selector de Zonas en subdominio de estado (`encaracas`).
- **Escenarios QA Recomendados:**
  - Probar deduplicación espacial en PostGIS (`upsert_raw_business_rpc`: `< 15m` + similitud trigram `> 85%`) y cálculo automático de `nearest_anchors` (`< 300m`) con los 10 puntos ancla de Catia.

---

### v0.9.0 – v0.9.1 (2026-12-01 · Engagement `device_id`, Reclamo Universal y Full-Stack Linveo + Garage S3 WebP)
- **Verificación de Despliegue Ejecutada (`2026-12-01 21:20 -04:00`):**
  - `npm run lint` (`oxlint src`): **0 warnings, 0 errors** en 67 archivos (101 reglas).
  - `npm test` (`vitest run`): **11 archivos de prueba / 36 pruebas en verde** (incluye `src/domain/__tests__/reputation.test.ts` y `src/data/__tests__/media-upload.test.ts`).
  - `npm run build` (`tsc --noEmit && vite build`): **0 errores**, bundle generado en `15.35s`.
- **Escenarios y Recomendaciones de QA Activos:**
  - **Seguridad RLS y RPCs por PIN (`20261201192500`):** Confirmar que `ANON_JWT` no puede mutar `businesses`/`offers` directo por REST y que únicamente los RPCs `SECURITY DEFINER` autenticados por `whatsapp + quick_pin` permiten edición desde `/mi-negocio`, mientras `/admin` requiere JWT GoTrue con `admin_role`.
  - **Garage S3 + `services/media-storage/`:** Subir imágenes `> 5 MB` (`JPG/PNG/HEIC`) en `portadas/`, `productos/` y `esmasbarato/` verificando conversión a WebP sin EXIF (`< 280 KB`), `Cache-Control: public, max-age=31536000, immutable` y rechazo `400/415` para MIME/carpetas no permitidas.
  - **Engagement y Comunitario vs Verificado:** Probar *Descubrir código* con y sin datos de contacto verificando registro de `device_id` en `visitor_leads`, cálculo Bayesiano `1.0–5.0 ★`, idempotencia de `toggle_business_like_rpc`, *Mi Lista de Favoritos* y retención en buzón interno (sin salto a WhatsApp) para comercios no verificados.
  - **Infraestructura Linveo:** Ejecutar `20261201_192700_init_linveo_stack.sh` sobre base virgen verificando las 6 migraciones SQL en orden estricto tras `00_bootstrap_roles_auth.sql` + GoTrue, y validar ciclo completo de backup/restore con `20261201_192800_backup_linveo.sh`.
  - **Optimización Pendiente:** Aplicar `React.lazy` a `/admin` y `/mi-negocio` para reducir el chunk principal `dist/assets/index-*.js` (`645 kB`, gzip `169 kB`).

---

### v0.9.3 (2026-12-02 · SEO Hiperlocal Multi-Dominio, Biblioteca Precargable 24 Estados, Edge OG y Google Business Nacional)
- **Verificación Ejecutada (`2026-12-02 09:55 -04:00`):**
  - `npm run lint` (`oxlint src`): **0 warnings, 0 errors** en 76 archivos (101 reglas).
  - `npm test` (`vitest run`): **12 archivos de prueba / 40 pruebas en verde** (incluye `src/domain/__tests__/seo-and-geo-library.test.ts`).
  - `npm run seo:sitemap`: **616 URLs indexables** generadas en `public/sitemap.xml` (24 estados, 48 zonas, 127 sectores, 399 puntos de referencia y comercios semilla).
  - `npm run build` (`tsc --noEmit && vite build`): **0 errores**, `venezuela-library` aislada en chunk diferido (`83.65 kB` gzip) y `AdminPage` / `MerchantDashboardPage` / `ExploreVenezuelaPage` divididos con `React.lazy`.
- **Recomendaciones QA Posdespliegue:**
  - Validar en *Google Rich Results Test* el grafo `@graph` JSON-LD de `/`, `/explorar`, `/estado/caracas`, `/zona/catia`, `/referencia/estacion-metro-perez-bonalde-catia` y `/comercio/:slug`.
  - Comprobar vista previa Open Graph inyectada por `functions/_middleware.ts` (`HTMLRewriter`) al pegar enlaces en WhatsApp, Telegram, Facebook e Instagram.
  - Dar de alta `esmasbarato.com` en Google Search Console (enviando `/sitemap.xml` y `/sitemap-live.xml`) y completar verificación de propietario de la ficha nacional `esmasbarato.com` en `business.google.com`.

---

### v0.9.10 (2026-12-03 · SEO Dinámico Edge SSR, Categorías, `#Tags`, Sitemaps/`llms.txt` Vivos e IndexNow — Spec 14)
- **Verificación Ejecutada (`2026-12-03 10:25 -04:00`):**
  - `npx oxlint src functions`: **0 warnings, 0 errors** en `106` archivos (101 reglas).
  - `npm test` (`vitest run`): **18 archivos de prueba / 63 pruebas en verde** (incluye validación de `slugifySeoTag`, `extractActiveTagSummaries`, `buildCategorySeo`, `buildTagSeo`, `buildBusinessIndexNowUrls` y `mergeGeoLibraryWithLiveDb` en `seo-and-geo-library.test.ts`).
  - `npm run build` (`seo:sitemap && tsc --noEmit && vite build`): **0 errores**, `623` URLs base en `public/sitemap-base.xml` y bundle productivo compilado en `9.83s`.
  - **Linveo PostgreSQL:** Migración `20261203095223_dynamic_seo_entities_categories_tags_rpc.sql` ejecutada en `esmasbarato-postgis` con verificación HTTP en vivo contra `https://api.esmasbarato.com/rest/v1/rpc/get_public_seo_sitemap_entries_rpc` y `get_public_seo_entity_rpc`.
- **Escenarios QA Posdespliegue:**
  - Confirmar con Google Search Console (Inspector de URLs) y `curl` que `/comercio/:slug`, `/categoria/talleres`, `/tag/:tagSlug` y `/referencia/:slug` devuelven HTML semántico (`<h1>`, `canonical`, JSON-LD `@graph`) directamente desde Edge y que `/comercio/no-existe-test` retorna `404` + `noindex`.
  - Crear/aprobar un comercio con `#tags` y un punto de referencia nuevo en `/admin` y validar su aparición inmediata en `/sitemap-live.xml`, `/llms.txt`, `/llms-full.txt` y notificación `/api/indexnow`.

---

### v0.9.11 (2026-12-03 · Dimensión Editable de Cuadra, Edición/Eliminación de Sector y PIN Maestro — Spec 15)
- **Verificación Ejecutada (`2026-12-03 14:25 -04:00`):**
  - `npx oxlint src functions`: **0 warnings, 0 errors** en `106` archivos (101 reglas).
  - `npm test` (`vitest run`): **18 archivos de prueba / 64 pruebas en verde** (incluye `buildSquareBounds` `200m × 200m`, `verifyMasterPin`, `upsertGeoSector` y `deleteGeoSector` en `geo-scanner.test.ts`).
  - `npm run build`: **0 errores**, `623` URLs base y bundle productivo en verde (`8.08s`).
- **Escenarios QA Posdespliegue:**
  - En Cloudflare Pages → Settings → Environment variables, asegurar que `VITE_MASTER_PIN` esté configurado antes del build productivo si se usa eliminación en producción.
