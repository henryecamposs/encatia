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

---

### v0.9.13 (2026-12-06 · Búsqueda Centrada +50m, Modo Híbrido 2 Fases en GOSOM y Mapa Admin — Spec 16)
- **Verificación Ejecutada (`2026-12-06 10:22 -04:00`):**
  - `npx oxlint src functions services/geo-scanner/orchestrator/src services/geo-scanner/orchestrator/tests`: **0 warnings, 0 errors** en `114` archivos.
  - `npx tsc --noEmit`: **0 errores**.
  - `npx vitest run`: **19 archivos de prueba / 70 pruebas en verde** (incluye `services/geo-scanner/orchestrator/tests/gosom-limits.test.ts` y pruebas con coordenadas reales `10.5166, -66.9445` en `src/domain/__tests__/geo-scanner.test.ts`).
  - `npx tsx services/geo-scanner/orchestrator/scripts/20261206_102037_verify_gosom_coords.ts`: `10/21` aceptados (`<= 200m`), `11` remotos (`218m–916m`) rechazados.
  - `npm run build`: **0 errores**, `623` URLs base en `public/sitemap-base.xml` y bundle productivo compilado en verde.
- **Escenarios QA Posdespliegue en VPS Linveo:**
  - Aplicar migración `supabase/migrations/20261206102006_raw_businesses_block_reassignment_and_radius_guard.sql` en `esmasbarato-postgis` y reconstruir `esmasbarato-orchestrator` (`docker compose up -d --build esmasbarato-orchestrator`).
  - Ejecutar `GOSOM_API_URL=http://esmasbarato-gosom:8080 npx tsx services/geo-scanner/orchestrator/scripts/20261206_102037_verify_gosom_coords.ts --live` (o escaneo desde `/admin` en `10.5166, -66.9445` · `150m`) confirmando que ningún local excede `200m` y aparecen los locales cercanos de la cuadra.

---

### v0.9.14 (2026-12-06 · Optimización VPS Linveo, Redis Multi-DB, Nginx Micro-Caching y Despliegue Spec 16 — Spec 17)
- **Verificación Ejecutada en Producción VPS (`2026-12-06 11:24 -04:00`):**
  - Migración `20261206102006` aplicada en `esmasbarato-postgis`: `UPDATE 38` (`MIGRATION_OK`).
  - `esmasbarato-stack` recreado con `docker-compose.override.yml`: los `10` contenedores en verde (`~210.6 MiB` en reposo con topes `mem_limit`/`cpus`), `4` contenedores `Created` residuales (`dokploy.1.*`) eliminados, y `AIPOS` intacto (`0` reinicios, `https://api-aipos.dpana.com.ve/health` HTTP `200`).
  - Salud y caché HTTP: `https://api.esmasbarato.com/health` HTTP `200`, `nginx -t` OK, `GET /rest/v1/rpc/get_public_seo_sitemap_entries_rpc` (`X-Cache-Status: MISS` → `HIT`) y `GET /rest/v1/zones` (`BYPASS`) con CORS intacto.
  - Redis Multi-DB: `esmasbarato-enricher` conectado a `redis://esmasbarato-redis:6379/1` (`db0`: `289` keys, `db1`: `4` keys).
  - **Prueba en Vivo GOSOM (`10.5166, -66.9445` · `150m` → `200m`):** `81` comercios aceptados dentro de `200m`, `0` fuera de rango (`outOfBoundsRemaining: 0`), `7/7` locales esperados de la cuadra detectados en `153.2s`.
- **Compuerta QA Local Posdespliegue (`2026-12-06 11:22 -04:00`):**
  - `npx oxlint src functions services/geo-scanner/orchestrator/src services/geo-scanner/orchestrator/tests`: `0 warnings, 0 errors` (`114` archivos).
  - `npx tsc --noEmit`: `0` errores.
  - `npx vitest run`: `19` archivos de prueba / `70` pruebas aprobadas.
  - `npm run build`: compilado en `11.00s` (`623` URLs en `public/sitemap-base.xml`).
- **Pendiente para Ventana de Mantenimiento Nocturna:**
  - Ajustar `shared_buffers=2GB` en `/opt/aipos-stack/docker-compose.yml` para `aipos-postgres`, conectar `aipos-cache-proxy` a `dpana-redis` (`DB 2`) si se desea retirar `aipos-redis`, y restringir en `ufw` el acceso público a `5432/6432/6379/5433` tras confirmar que no existan clientes externos directos.

---

### v0.9.15 (2026-12-06 · Categorías Dinámicas, Landmark/Metadata Rica, Reseñas y Multimedia Externa HD — Spec 18)
- **Verificación en Vivo VPS (`2026-12-06 13:31 -04:00`):**
  - Migración `20261206130849_dynamic_categories_metadata_and_review_taxonomies.sql` aplicada en `esmasbarato-postgis`: creada tabla `business_categories`, backfilled `Centro Comercial Catia` (`centro-comercial`) y categorías reales (`carniceria`, `tienda-de-repuestos-para-automoviles`, etc.), verificada vía `GET /rest/v1/business_categories`.
  - `esmasbarato-orchestrator` y `esmasbarato-enricher` reconstruidos; `POST /scanner/v1/public/resolve-google-link` verificado con el enlace real `!6s...` (`data_id` + `photos_urls` escalada a `=w1280-h960-no`, sin duplicados). `AIPOS` intacto (`HTTP 200`).
- **Compuerta QA Local Posdespliegue (`2026-12-06 13:30 -04:00`):**
  - `npx oxlint src functions services/geo-scanner/orchestrator/src services/geo-scanner/orchestrator/tests`: `0 warnings, 0 errors` (`122` archivos).
  - `npx tsc -p services/geo-scanner/orchestrator/tsconfig.json --noEmit` & `npx tsc --noEmit`: `0` errores.
  - `npx vitest run`: `20` archivos de prueba / `77` pruebas aprobadas (incluye pruebas de horarios españoles GOSOM, `metadata`, categorías dinámicas, `review_categories` y parser `!6s...`).
  - `npm run build`: `11.58s` (`623` URLs base en `public/sitemap-base.xml`).


---

### v0.9.16 – v0.9.18 (2026-12-06 / 2026-12-07 · Verificación `CI-VE`, Push Geo-Historial, `brag-marketing/` y Campaña 1)
- **Compuerta QA Pre-Despliegue (`2026-12-07 21:06 -04:00`):**
  - `npx tsc --noEmit`: `0` errores.
  - `npx oxlint src functions`: `0 warnings, 0 errors` (`116` archivos, `101` reglas).
  - `npx vitest run`: `21` archivos de prueba / `84` pruebas aprobadas (incluye `ci-ve.test.tsx`, `radar-wallet.test.ts` y `user-analytics.test.tsx`).
  - `npm run build`: compilado en `10.12s` (`623` URLs en `public/sitemap-base.xml`).
- **Validación Audiovisual (`Hyperframes check`):**
  - `v1`–`v7` y `c1-campana1-publicar-zonas-qr` validados con `npx hyperframes check --json` (`ok=True`, `0` errores de layout, contraste AA, audio y primer frame), más verificación visual de fotogramas y tarjetas PNG `1080×1920` sin espacios vacíos.
- **Pruebas Recomendadas Post-Despliegue:**
  - Confirmar en `esmasbarato.com` / `encatia.esmasbarato.com` la suscripción VAPID sin fricción, la trazabilidad de clics UTM desde Campaña 1 hacia `/publicar` y el correcto canje offline en `/mi-billetera`.


---

### v0.9.20 (2026-12-09 · Cola de Ofertas por Cuadra, Seguridad RLS `data_loader`/PIN, Prioridad VIP y Pulido UX)
- **Compuerta QA Local (`2026-12-09 14:07 -04:00`):**
  - `.\node_modules\.bin\oxlint.cmd src functions`: `0 warnings, 0 errors` (`123` archivos, `101` reglas).
  - `npx tsc --noEmit` (raíz y `services/geo-scanner/orchestrator`): `0` errores.
  - `npx vitest run --pool=forks --poolOptions.forks.maxForks=2 --testTimeout=25000`: **`22` archivos / `88` pruebas en verde** (actualizadas `AdminPage.test.tsx` y `user-analytics.test.tsx`).
  - `npm run build` (`seo:sitemap && tsc --noEmit && vite build`): compilado en `12.14s` (`623` URLs base en `public/sitemap-base.xml`).
- **Verificación en Vivo Linveo VPS:**
  - Aplicadas migraciones `20261209044000_fix_offers_vitrina_admin_dataloader_rls.sql` y `20261209132000_block_offer_delivery_queue_and_fix_push.sql` en `esmasbarato-postgis` (`UPDATE 2` en backfill `businesses.block_id`).
  - Reconstruido `esmasbarato-orchestrator` y validado `POST https://api.esmasbarato.com/scanner/v1/push/sync-block-visit` sobre `PS-M03 · Calle Maury` (`newly_enqueued_count: 2`, `1` inmediata + `1` escalonada `deferred_daily_cap`, `0` duplicados al reintentar) y `match_push_audience_rpc` (`4` dispositivos afines).
- **Pruebas Recomendadas Posdespliegue:**
  - Validar en producción la activación de **Recibir ofertas de la cuadra** y gestión de **Cola de Ofertas por Cuadra** en `/admin` → **Monitoreo & Push** bajo reglas anti-spam (`07:30–21:00 VET`, `2/día`, cooldown `6h`), además de edición de fichas/vitrina/ofertas con rol `data_loader`.

---

### v0.9.21 (2026-12-09 · Sistema Push Profesional: Contratos Canónicos, Colas Zona/Dispositivo, WebSockets y Centro de Monitoreo — Spec 21)
- **Compuerta QA Local (`2026-12-09 17:31 -04:00`):**
  - `services/push-engine`: `npm run typecheck` (`tsc --noEmit`) y `npm run build` (`tsc`) con `0` errores.
  - `npx oxlint src functions`: `0 warnings, 0 errors` en `129` archivos (`101` reglas).
  - `npx tsc --noEmit`: `0` errores.
  - `npx vitest run --pool=forks --poolOptions.forks.maxForks=2`: **`23` archivos / `91` pruebas en verde** (incluye `src/domain/__tests__/push-identity-and-inbox.test.ts` validando prioridad Cookie canónica `.esmasbarato.com`, deduplicación de buzón por `serverNotificationId` y scheduler GPS `3 min`).
  - `npm run build` (`seo:sitemap && tsc --noEmit && vite build`): compilado en `7.07s` (`623` URLs base en `public/sitemap-base.xml`).
- **Pruebas Recomendadas Posdespliegue en Linveo VPS:**
  - Verificar migración `20261209172401`, contenedor `esmasbarato-push-engine` (`/push/v1/config` y `wss://api.esmasbarato.com/push/v1/ws`), unificación de un mismo móvil entre `esmasbarato.com` y `encatia.esmasbarato.com`, llegada de Push nativo con app cerrada + aparición como "no vista" al abrir, prioridad inmediata al aprobar oferta de comercio favorito, y envío manual/reenvío desde `/admin` → **Monitoreo & Push**.

---

### v0.9.22 (2026-12-14 · Web Push PWA Confiable, Hardening de Colas y Despliegue Vivo `esmasbarato-push-engine` — Spec 22)
- **Compuerta QA Local (`2026-12-14 15:39 -04:00`):**
  - `services/push-engine`: `tsc --noEmit` + `tsc` (`0` errores); `services/geo-scanner/orchestrator`: `tsc --noEmit` (`0` errores).
  - `.\node_modules\.bin\oxlint.cmd src functions`: `0 warnings, 0 errors` (`129` archivos, `101` reglas).
  - `npx tsc --noEmit`: `0` errores.
  - `npx vitest run --pool=forks --poolOptions.forks.maxForks=2`: **`23` archivos / `93` pruebas en verde** (nuevas pruebas en `src/domain/__tests__/push-identity-and-inbox.test.ts` cubriendo fallo honesto ante permiso denegado y re-suscripción automática ante cambio de `applicationServerKey` VAPID).
  - `npm run build`: compilado en `6.58s` (`623` URLs base en `public/sitemap-base.xml`).
- **Verificación en Vivo VPS Linveo (`2026-12-14 15:42 -04:00`):**
  - Aplicadas migraciones `20261209172401_push_engine_canonical_queues_and_inbox.sql` (`7` dispositivos + `7` contratos activos migrados, `110` filas *Solo In-App* eliminadas) y `20261214153246_push_zone_subscriber_source.sql`.
  - Levantado `esmasbarato-push-engine` bajo proyecto `esmasbarato-stack` (`vapidConfigured: true`), recreado `esmasbarato-orchestrator` (`Worker Push legacy desactivado`) y recargado `esmasbarato-gateway` (`nginx -t` OK); `AIPOS` intacto (`HTTP 200`, `0` reinicios).
  - Validados `GET https://api.esmasbarato.com/push/v1/config` (`200 OK`, `vapid_configured: true`, CORS `https://encatia.esmasbarato.com`), guardia JWT `POST /push/v1/events/offer-approved` (`HTTP 401` sin token) y WebSocket `wss://api.esmasbarato.com/push/v1/ws` (`client.hello`).
- **Escenarios QA Posdespliegue (PC y Móvil PWA):**
  - Activar notificaciones en 1 clic desde PC (Chrome/Edge) y móvil Android PWA, cerrar navegador completamente y disparar prueba manual desde `/admin` verificando notificación nativa del SO, `ACK` automático (`received`), buzón no visto al abrir y navegación al tocar la alerta.
  - Aprobar oferta en `/admin` y comprobar recepción en dispositivos suscritos solo con clic (`zone_subscriber`), pausa/revocación (`POST /push/v1/contracts/revoke`) y mensaje iOS PWA en Safari no standalone.

---

### v0.9.23 (2026-12-14 · Imagen en Cards de Ofertas de Vitrina + Publicación Masiva de Prospectos Listos — Spec 23)
- **Compuerta QA Local (`2026-12-14 21:00 -04:00`):**
  - `.\node_modules\.bin\oxlint.cmd src functions`: `0 warnings, 0 errors` (`129` archivos, `101` reglas).
  - `npx tsc --noEmit`: `0` errores.
  - `npx vitest run --pool=forks --poolOptions.forks.maxForks=2`: **`23` archivos / `94` pruebas en verde** (añadida prueba unitaria `allowWithoutPhone` en `src/data/__tests__/demo-repository.test.ts`).
  - `npm run build`: compilado en `11.16s` (`623` URLs base).
- **Escenarios QA Posdespliegue:**
  - Confirmar miniatura con zoom en *OFERTAS ACTIVAS HOY* de `/comercio/:slug` y publicación masiva `Publicar todos los listos (N)` en `/admin` → **Búsqueda & Prospectos** por cuadra y por sector.

---

### v0.9.24 (2026-12-15 · Saneamiento de Códigos Internos Geo en Frontend/SEO/DB y Fallback Teléfono Comunitario)
- **Compuerta QA Local (`2026-12-15 00:04 -04:00`):**
  - `.\node_modules\.bin\oxlint.cmd src functions`: `0 warnings, 0 errors` (`129` archivos, `101` reglas).
  - `npx tsc --noEmit`: `0` errores.
  - `npx vitest run --pool=forks --poolOptions.forks.maxForks=2`: **`23` archivos / `95` pruebas en verde** (`68.40s`, incluyendo prueba unitaria de `stripSystemGeoCodes`, `computeNearestAnchorsLocal` y `buildBusinessInputFromRaw` en `src/domain/__tests__/geo-scanner.test.ts`).
  - `npm run build` (`seo:sitemap && tsc --noEmit && vite build`): compilado en `15.10s` (`623` URLs base).
- **Verificación en Vivo VPS Linveo (`2026-12-14 23:57 -04:00`):**
  - Aplicada migración `20261214235447_strip_system_geo_codes_public_texts.sql` en `esmasbarato-postgis` (`244` anclas + `1277` bloques + `169` comercios + `563` prospectos saneados; verificación posterior `remaining_biz = 0`, `remaining_anchors = 0`, `remaining_blocks = 0`).
- **Escenarios QA Posdespliegue:**
  - Verificar en `/`, `/comercio/:slug`, `/explorar`, `/referencia/:slug`, tarjetas favoritas, footer y Edge SSR que ningún código interno (`(GN-C01)`, `(GN-C02)`, `PS-M04 · `) aparezca visible y que los locales sin teléfono muestren *Sin teléfono público · Consultar en el local o dejar consulta en buzón* / *Por verificar* en lugar de `📞 +`.

---

### v0.9.26 (2026-12-17 · Buscador de Zonas, Validación Anti-Duplicados y Área Seleccionable en Dividir Cuadras — Spec 25)
- **Compuerta QA Local (`2026-12-17 20:21 -04:00`):**
  - `.\node_modules\.bin\oxlint.cmd src functions`: `0 warnings, 0 errors` (`130` archivos, `101` reglas).
  - `npx tsc --noEmit`: `0` errores.
  - `npx vitest run --pool=forks --poolOptions.forks.maxForks=2`: **`23` archivos / `97` pruebas en verde** (`54.25s`, incluyendo nuevas pruebas para `filterZonesByQuery`, `findDuplicateZone` y `generateSectorGridBlocks` con `stepMeters = 150` en `src/domain/__tests__/geo-scanner.test.ts`).
  - `npm run build` (`seo:sitemap && tsc --noEmit && vite build`): compilado en `10.36s` (`623` URLs base).
- **Escenarios QA Posdespliegue:**
  - En `/admin` → **Maestro de Zonas**, buscar zonas por nombre, descripción, dominio o disponibilidad (`en espera`), intentar crear una zona con nombre repetido y confirmar el bloqueo con mensaje de error.
  - En `/admin` → **Búsqueda & Prospectos** → **Dividir en cuadras**, alternar entre `100m × 100m`, `150m × 150m` y `200m × 200m` y verificar la actualización de celdas en el mapa antes de crear.

---

### v0.9.27 (2026-12-17 · Exportador de Listas de Negocios por Zona, Sector y Cuadra en PDF y CSV — Spec 26)
- **Compuerta QA Local (`2026-12-17 20:32 -04:00`):**
  - `.\node_modules\.bin\oxlint.cmd src functions`: `0 warnings, 0 errors` (`132` archivos, `101` reglas).
  - `npx tsc --noEmit`: `0` errores.
  - `npx vitest run --pool=forks --poolOptions.forks.maxForks=2`: **`24` archivos / `99` pruebas en verde** (`53.98s`, incluyendo `src/domain/__tests__/business-export.test.ts` validando CSV RFC-4180, limpieza de códigos internos y nombres de archivo por alcance territorial).
  - `npm run build` (`seo:sitemap && tsc --noEmit && vite build`): compilado en `12.64s`, con `jspdf.es.min` (`128.93 kB` gzip) y `jspdf.plugin.autotable` (`10.06 kB` gzip) aislados en chunks dinámicos.
- **Escenarios QA Posdespliegue:**
  - En `/admin` → **Comercios**, filtrar por **Zona**, **Sector** y **Cuadra** (y buscador) y pulsar **Exportar CSV** y **Exportar PDF** al pie de la tabla para comprobar descarga correcta.
  - En `/admin` → **Búsqueda & Prospectos**, filtrar por **Cuadra** / **Sector** / **Cashea** y validar que **Exportar CSV** / **Exportar PDF** exporte exactamente las filas filtradas.

---

### v0.9.28 (2026-12-17 · Archivo Automático de Notificaciones Vistas +7 Días — Spec 27)
- **Compuerta QA Local (`2026-12-17 20:45 -04:00`):**
  - `.\node_modules\.bin\oxlint.cmd src functions`: `0 warnings, 0 errors` (`132` archivos, `101` reglas).
  - `npx tsc --noEmit`: `0` errores.
  - `npx vitest run --pool=forks --poolOptions.forks.maxForks=2`: **`24` archivos / `100` pruebas en verde** (nueva prueba en `src/domain/__tests__/push-identity-and-inbox.test.ts` validando partición por 7 días vistas y preservación de no leídas).
  - `npm run build`: compilado en `1m 15s` (`623` URLs base).
- **Escenarios QA Posdespliegue:**
  - Abrir la campanita de notificaciones con elementos vistos hace más de 7 días y confirmar que aparecen contraídos en **`Archivadas (N) · +7 días vistas`**, expandiéndose con clic.