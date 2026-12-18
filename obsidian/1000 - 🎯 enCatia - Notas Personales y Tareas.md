---
title: 📝 Notas Personales y Tareas
project: enCatia
tags: [notas, roadmap, tareas, pendientes]
type: notas-personales
---

# 📝 Observaciones del Programador y Roadmap

## 📌 Notas del Programador (.brain/tasks/personal_notes.md)
# Notas Personales y Deuda Técnica — `enCatia` / Hub `esmasbarato.com`

> **Última actualización:** `2026-12-01` (`America/Caracas`, `UTC-4`)

## Observaciones del Proyecto
- **Independencia Total de Infraestructura:** Toda la capa de persistencia, autenticación, storage S3 WebP y escáner comercial corre en el VPS Linveo (`50.114.206.105`) dentro de `/opt/esmasbarato-stack/` sin dependencias de Supabase Cloud y 100% aislado de `/opt/aipos-stack/`.
- **Frontend en Cloudflare Pages:** El frontend SPA (`Vite + React 19`) se publica automáticamente desde `origin main` y resuelve el tenant por hostname (`esmasbarato.com`, `encaracas.esmasbarato.com`, `encatia.esmasbarato.com`).
- **Compatibilidad Dual:** Mantener siempre `DemoLocalRepository` sincronizado con `SupabaseRepository` para demos instantáneas en campo y pruebas automatizadas rápidas en Vitest.

## Deuda Técnica Identificada
1. **Tamaño del Chunk Principal (`dist/assets/index-*.js` ≈ `645 kB` / `169 kB` gzip):** Separar rutas pesadas (`/admin`, `/mi-negocio`) con `React.lazy` + `Suspense` para mejorar aún más el primer render en redes móviles de Caracas.
2. **Puesta en Marcha Física en VPS Linveo:** Falta ejecutar el aprovisionamiento inicial en `50.114.206.105` (`/opt/esmasbarato-stack/`), configurar los DNS `api.esmasbarato.com` y wildcards en Cloudflare, y correr el piloto real de `1 km²` en Pérez Bonalde / Plaza Sucre.
3. **Pruebas de Integración de Microservicios:** Incorporar suite automatizada para `services/media-storage/` (Fastify + `sharp`) y `services/geo-scanner/orchestrator/` (BullMQ) dentro del CI.


## 📌 Roadmap y Deuda Técnica (.brain/tasks/roadmap.md)
# Roadmap — `enCatia`

## Fase 1 — MVP Completo (Completada · 2026-11-29)
- [x] Análisis de mercado hiperlocal en Catia, marca `enCatia`, Logo v2 Light/Dark y prototipo visual.
- [x] Especificación SDD (`specs/mvp-encatia.spec.md`) y Plan de Implementación (`docs/superpowers/plans/2026-11-29-mvp-encatia.md`).
- [x] Dominio puro, hora `America/Caracas` (`UTC-4`), ranking de ofertas y compresión WebP.
- [x] Capa dual Semilla Catia (12 locales) + Supabase Repository + Migración SQL RLS.
- [x] Portal Público (`/` · `/comercio/:slug` · `/publicar`) + Chat Directo Híbrido trazable.
- [x] Panel Comerciante (`/mi-negocio` con PIN rápido) + Panel Admin de Campo (`/admin` + Sticker QR + Leads AIPOS Express).
- [x] Suite de 20 pruebas (`Vitest`), `tsc --noEmit`, `oxlint` y `vite build` en verde.

## Fase 2 — Hub Multi-Tenant `esmasbarato.com` & Pipeline Geo-Scanner (Completada en Código · 2026-12-01)
- [x] Skill de proyecto `.agents/skills/escaner-comercial-venezuela/SKILL.md` y especificación SDD consolidada (`specs/03-geo-scanner-pipeline.spec.md` v2.0).
- [x] Migración `20261201095652_geo_scanner_schema.sql` con PostGIS, `pg_trgm`, árbol relacional 4 niveles (`geo_states → zones → geo_sectors → geo_blocks`), 10 puntos ancla en Catia (`<300m`), deduplicación (`<15m + >85%`) y RLS admin.
- [x] Pack unificado `infra/esmasbarato-vps/` para VPS Linveo (`/opt/esmasbarato-stack/` · `api.esmasbarato.com`) + workers `services/geo-scanner/` (`orchestrator` BullMQ + `enricher` Python `crawl4ai`/`instaloader`).
- [x] Resolución Multi-Tenant por subdominio (`esmasbarato.com`, `encaracas.esmasbarato.com`, `encatia.esmasbarato.com`) y consola `/admin` → **Escáner & Prospectos** con migración 1-clic a Sticker QR.
- [x] Desplegar `/opt/esmasbarato-stack/` en VPS Linveo (`50.114.206.105`), conectar DNS `api.esmasbarato.com` y subdominios en Cloudflare Pages, sembrar 67 comercios / 8 ofertas / 12 estados / 7 zonas y activar TLS + Garage S3 WebP en vivo.
- [ ] Correr el piloto real de escaneo de `1 km²` en Pérez Bonalde / Plaza Sucre desde `/admin`.

## Fase 2.5 — Engagement, Leads por Dispositivo, Reclamo de Comercios y UX Admin (Completada · 2026-12-01)
- [x] Especificación SDD `specs/04-engagement-reclamo-y-mejoras-admin.spec.md` consensuada vía `/grill-me`.
- [x] Enlace *Descubrir código* con captura de leads + `device_id` persistente, calculador global `1.0–5.0 ★` estilo Google Business, Likes (`👍`) y directorio personal *Mi Lista de Favoritos* (`♥`).
- [x] Fichas más compactas (4 columnas), detalle diferenciado Comunitario (buzón interno sin WhatsApp directo) vs Verificado (redes con `+seguidores`, reseñas, visibilidad configurable y datos del propietario), botón *Reclamar comercio* universal y enlaces legales/comerciales en footer (`ventas@esmasbarato.com`).
- [x] Buscador geográfico y cerco manual en Leaflet (`ZonesMasterPanel`), scroll horizontal en pestañas Admin, corrección de `<select>` y contraste `@layer components`, edición/eliminación de bloques, anclas filtradas por bloque y limpieza integral de jerga técnica.

## Fase 3 — Crecimiento & Integración Profunda con AIPOS Express
- [ ] Búsqueda inversa (*"Necesito un presupuesto"* con alerta a técnicos verificados del sector).
- [ ] Sincronización en 1 clic de catálogo/ofertas desde **AIPOS Express** hacia `enCatia`.
- [ ] Expansión multi-zona bajo arquitectura `en[Zona]` (`enPetare`, `enLaGuaira`, `enElValle`).


## Fase 2.6 — Independencia Total en Linveo + Garage S3 WebP (Completada en Código · 2026-12-01)
- [x] Especificación SDD `specs/05-linveo-fullstack-garage-s3.spec.md`.
- [x] Bootstrap SQL `00_bootstrap_roles_auth.sql`, corrección `UUID`/métricas en `20261201180630` y migración RLS/PIN `20261201192500`.
- [x] Garage S3 (`dxflrs/garage`) + microservicio `services/media-storage/` (optimización WebP + prefijos `esmasbarato/`, `portadas/`, `productos/`) integrados en `docker-compose.yml` y `nginx/default.conf`.
- [x] Frontend conectado a `VITE_ESMASBARATO_API_URL`, `VITE_ESMASBARATO_ANON_KEY` y `VITE_MEDIA_UPLOAD_URL` con `ImageUploadField` por carpeta y scripts de inicialización/backup en Linveo.

## Fase 2.7 — SEO Hiperlocal Multi-Dominio, Biblioteca Precargable 24 Estados y Google Business (Completada · 2026-12-02)
- [x] Especificación SDD `specs/06-seo-hiperlocal-biblioteca-venezuela-gbp.spec.md` aprobada.
- [x] Biblioteca Geográfica Precargable de toda Venezuela (`24` estados, `48` zonas, `127` sectores, `255` cuadras y `399` puntos de referencia multinivel filtrables por estado, zona, sector, cuadra y tipo) + migración `20261202093500_seo_national_geo_library_and_gbp.sql`.
- [x] Rutas hiperlocales indexables (`/explorar`, `/estado/:slug`, `/zona/:slug`, `/zona/:slug/sector/:sectorSlug`, `/referencia/:anchorSlug`), `<SeoHead />` con Schema `@graph`, Cloudflare Pages Edge Middleware (`functions/_middleware.ts` + `sitemap-live.xml.ts`), `sitemap.xml` (`616` URLs), `robots.txt`, `llms.txt`, `pricing.md` y `manifest.webmanifest`.
- [x] Consola `/admin` → **SEO & Google Business** con precargador 1-clic, ficha nacional `esmasbarato.com` (Área de Servicio Venezuela), exportador CSV oficial GBP y `React.lazy` code-splitting.
- [ ] Verificar propiedad DNS en Google Search Console, enviar sitemaps y completar la verificación de propietario de `esmasbarato.com` en `business.google.com`.

## Fase 2.8 — Mensajería Programable, Difusión Social, Bitácora y Cola Móvil (Completada en Código · 2026-12-02)
- [x] Especificación SDD `specs/10-plantillas-mensajeria-programables.spec.md` aprobada.
- [x] Migración `20261202154346_programmable_messaging_templates_and_logs.sql` (`message_templates`, `outbound_message_logs`, `outbound_message_queue`, `log_outbound_message_rpc`).
- [x] Catálogo editable de 21 plantillas (`src/domain/message-templates.ts`), `useProgrammedMessenger.ts`, `SocialShareBar.tsx` (Instagram, TikTok, Facebook, WhatsApp) y módulo `/admin` → **Cola & Plantillas** (`MessagingTemplatesPanel.tsx`).
- [x] Integración integral en Escáner, Alta Rápida, Ofertas, Mi Negocio (recuperación de clave por WhatsApp), Publicar, Chat, Footer (`mailto:` + Soporte) y Compartir Sitio (`51` pruebas `Vitest` + `tsc` + `oxlint` + `vite build` en verde).
- [x] Ejecutar migración `20261202154346_programmable_messaging_templates_and_logs.sql` en el PostgreSQL de Linveo (`esmasbarato-postgis`, BD `esmasbarato`, `21` plantillas activas vía `api.esmasbarato.com`).

## Fase 2.9 — Producción Estricta Sin Fallbacks, Persistencia 5m/24h y Service Worker (Completada · 2026-12-02)
- [x] Especificación SDD `specs/11-persistencia-sin-fallback-y-service-worker.spec.md` aprobada.
- [x] Eliminación total de `DemoLocalRepository` / datos semilla / fallbacks `DEFAULT_*` en producción + `.env.production` completo.
- [x] Persistencia React Query `localStorage` (`staleTime: 5 min`, `gcTime: 24 h`, invalidación por `BUILD_ID`), `public/sw.js` (Network-First HTML, Cache-First 5m/24h API, Cache-First ≥24h imágenes), `src/sw-register.ts`, `public/_headers` e icono Compartir en header del menú (`55` pruebas `Vitest` en verde).

## Fase 2.10 — Filtros Móviles, Demo AIPOS Express y Aceptación de Términos por Enlace (Completada · 2026-12-02)
- [x] Ocultar filtros superiores en móvil web (`hidden sm:block`) y abrir desplegable de búsqueda/filtros desde el botón flotante en `AppShell.tsx` (`DirectoryFiltersControls.tsx`).
- [x] Especificación SDD `specs/12-aipos-demo-dominio-zona-y-aceptacion-terminos.spec.md` aprobada e implementada (`https://aipossuite.com/aipos-express`, `{{dominio_zona}}`, `?aceptar_terminos=1` + `TermsAcceptanceGate.tsx`).
- [x] Migración `20261202193525_business_metadata_terms_acceptance.sql` ejecutada en Linveo (`esmasbarato-postgis` / `esmasbarato`) y `59` pruebas `Vitest` + `tsc` + `oxlint` + `npm run build` en verde.

## Fase 2.11 — Barra Superior (Compartir + Favorito del Sitio), Notificaciones Opt-In y Analíticas de Usuario (Completada · 2026-12-03)
- [x] Especificación SDD `specs/13-barra-superior-notificaciones-y-analiticas-usuario.spec.md` e implementación en `HomePage.tsx`, `AppShell.tsx`, `BusinessDetailPage.tsx` y `src/domain/user-analytics.ts`.
- [x] Migración `20261203093600_user_analytics_and_notifications.sql` (`user_activity_events`, `notification_subscriptions`, `log_user_activity_batch_rpc`, `upsert_notification_subscription_rpc`, `get_user_analytics_summary_rpc`) aplicada en Linveo (`esmasbarato-postgis`).
- [x] Suite automatizada en verde (`18` archivos / `62` pruebas `Vitest`, `oxlint` 0 errores/advertencias, `tsc --noEmit` y `npm run build`).

## Fase 2.12 — Indexación Dinámica Integral (Comercios, Zonas, Referencias, Categorías y `#Tags`), Edge SSR & IndexNow (Completada · 2026-12-03)
- [x] Especificación SDD `specs/14-seo-indexacion-dinamica-categorias-tags-edge.spec.md` aprobada.
- [x] Migración `20261203095223_dynamic_seo_entities_categories_tags_rpc.sql` ejecutada en Linveo (`esmasbarato-postgis`: índices GIN de `tags`, `seo_slugify_tag`, `get_public_seo_sitemap_entries_rpc` ampliado y `get_public_seo_entity_rpc`).
- [x] Pre-renderizado semántico Edge (`functions/_middleware.ts` en `<head>` + `<div id="root">` + HTTP `404` anti Soft-404), Sitemap Index vivo (`functions/sitemap.xml.ts` + `sitemap-live.xml.ts`), `llms.txt` & `llms-full.txt` dinámicos y endpoint `/api/indexnow`.
- [x] Rutas indexables `/categoria/:categorySlug` y `/tag/:tagSlug`, fusión territorial viva (`mergeGeoLibraryWithLiveDb`) y enlaces internos en tarjetas/vitrinas (`18` archivos / `63` pruebas `Vitest`, `oxlint src functions` `0` errores, `tsc --noEmit` y `npm run build` en verde).

## Fase 2.13 — Edición de Área de Cuadras (`N × N` m), Edición/Eliminación de Sectores y PIN Maestro (Completada · 2026-12-03)
- [x] Especificación SDD `specs/15-edicion-area-cuadras-y-sector-pin-maestro.spec.md` aprobada.
- [x] `buildSquareBounds` configurable (`50`–`1000` m), `upsertGeoSector` / `deleteGeoSector`, `GeoTreeSelector.tsx` con botones Editar/Eliminar en barra inferior y modal de confirmación con `VITE_MASTER_PIN` en `.env` (`18` archivos / `64` pruebas `Vitest` + `oxlint` + `tsc` + `vite build` en verde).

## Fase 2.14 — Web Push VAPID, Radar GPS de Cuadra, Billetera Offline y Panel Comerciante Pro (Completada en Código · 2026-12-06)
- [x] Especificación SDD `specs/16-web-push-radar-billetera-panel-comerciante.spec.md` aprobada vía `/grill-me` (Tarjetas Digitales omitidas).
- [x] Migración SQL `20261206121200_push_radar_wallet_merchant_pro.sql` + `public/sw.js` VAPID + `services/geo-scanner/orchestrator/src/push-worker.ts` + `functions/manifest.webmanifest.ts`.
- [x] Radar GPS de Cuadra (`RadarBanner.tsx`), Modo QR de Fachada (`?src=qr_fachada`), Billetera Offline (`/mi-billetera` con descarga `PNG`) y Panel Comerciante Pro (`MerchantInsightsSection.tsx` + renovación `+7 días`).
- [x] Suite QA en verde: `tsc --noEmit`, `oxlint src functions` (`0` errores en `113` archivos), `vitest run` (`20` archivos / `74` pruebas) y `npm run build` (`15.91s`).
- [x] Fase 2 `brag-marketing/`: Imágenes de referencia y capturas Dark organizadas, 3 brochures HTML/PDF exportados, 3 videos `/brag` con locución neural venezolana renderizados (`brag.mp4` + `brag.jpg`) y kit de campañas Meta/TikTok/Google/WhatsApp listo.

## Fase 2.14 — Búsqueda Centrada (`+50m`), Modo Híbrido 2 Fases en GOSOM y Mapa Admin (Completada en Código · 2026-12-06)
- [x] Especificación SDD `specs/16-gosom-limites-cuadra-y-busqueda-precisa.spec.md` aprobada.
- [x] Eliminación de rubros y nombres de sector/zona en queries GOSOM (`gosom-limits.ts`, `gosom-client.ts`, `index.ts`), modo híbrido en 2 fases (`fast_mode: true` con `zoom`/`depth`/`radius + 50m` + filtro Haversine estricto; `fast_mode: false` selectivo por URL directa), paridad en `google-places.ts` y soporte unificado `block`/`sector`/`zone` (`bounds + 50m`).
- [x] Mapa en `GeoTreeSelector.tsx` con círculo límite `+50m` y deduplicación por ID real, distancia por fila en `GeoScannerPanel.tsx`, migración `20261206102006_raw_businesses_block_reassignment_and_radius_guard.sql` y suite de verificación (`19` archivos / `70` pruebas `Vitest`, `oxlint`, `tsc`, script verificador y `npm run build` en verde).
- [x] Desplegar `esmasbarato-orchestrator` y aplicar migración `20261206102006` en VPS Linveo, validar en vivo sobre `10.5166, -66.9445` (`81` locales `<= 200m`, `7/7` esperados, `0` fuera de rango).

## Fase 2.15 — Optimización VPS Linveo, Redis Multi-DB Compartido y Micro-Caching Nginx (Completada · 2026-12-06)
- [x] Especificación SDD `specs/17-optimizacion-vps-linveo-redis-y-despliegue-gosom.spec.md`.
- [x] Guardrails `cpus`/`mem_limit`/`shm_size`/`pids_limit` y rotación de logs en `infra/esmasbarato-vps/docker-compose.override.yml`.
- [x] Separación lógica Redis Multi-DB (`DB 0` BullMQ, `DB 1` Enricher, alias compartido `dpana-redis` en red privada `dpana-shared-cache`) y micro-caché Nginx `tmpfs` para RPCs públicos SEO (`00-cache.conf`, `default.conf`).
- [ ] En ventana nocturna sin POS activo: reducir `aipos-postgres` `shared_buffers` (`4GB → 2GB`), migrar `aipos-cache-proxy` a `dpana-redis` (`DB 2`) y cerrar puertos DB/Redis en `ufw`.

## Fase 2.16 — Categorías Dinámicas, Metadata Rica, Reseñas/Aspectos y Multimedia Externa HD (Completada · 2026-12-06)
- [x] Especificación SDD `specs/18-categorias-dinamicas-landmark-metadata-y-resenas-completas.spec.md` aprobada.
- [x] Migración `20261206130849_dynamic_categories_metadata_and_review_taxonomies.sql` aplicada en Linveo (`business_categories` sin `CHECK` cerrado, auto-registro en `upsert_raw_business_rpc`, `raw_payload` persistido y SEO dinámico `/categoria/:slug`).
- [x] `gosom-client.ts`, `enricher` y `public-routes.ts` actualizados para extraer categorías de reseñas (`review_categories`), horarios españoles, `raw_payload` completo y referencias CDN externas HD de fotos y videos (`=w1280-h960-no`, `!6s...`, Instagram/web) sin descargas al VPS.
- [x] Dominio, repositorios (`metadata`, `gbp_place_id`, `landmark_reference`, `reviews_link`), UI admin/vitrina y suite QA (`20` archivos / `77` pruebas `Vitest`, `oxlint`, `tsc`, `vite build`) en verde.

## Fase 2.17 — Verificación Comunitaria `CI-VE` + CAPTCHA, WhatsApp `+58 4147462136` y Pulido UI (Completada · 2026-12-06)
- [x] Especificación SDD `specs/19-verificacion-comercio-ci-ve-captcha-y-whatsapp.spec.md` aprobada.
- [x] Flujo `/publicar?verificar=<slug>` con pre-carga integral, actualización sin duplicados (`verify_business_id`), proxy `POST /scanner/v1/public/ci-ve` (`aipos-api`) y CAPTCHA Turnstile reiniciado por cada consulta.
- [x] Migración `20261206135444_update_official_whatsapp_584147462136.sql` aplicada en Linveo + actualización global a `+58 4147462136`.
- [x] Cabecera `sticky` en *Puntos de referencia*, limpieza de códigos `(LS-C02)` y menús flotantes `DataTable` con `createPortal` (`z-[9999]`).


## Fase 2.18 — Filtros Multi-Select, Detalles Admin (Vitrina/Ofertas), RLS y Cola de Ofertas por Cuadra (Completada · 2026-12-09)
- [x] Especificación SDD `specs/20-rediseno-filtros-imagenes-fichas-y-escaneo-rubro.spec.md` implementada y ampliada con pestañas Vitrina/Ofertas en `AdminBusinessDetailModal.tsx`, filtros completos + alertas en Ofertas `/admin` y respaldo `ADMIN_SETUP_MASTER_KEY` en `.env`.
- [x] Migraciones `20261209044000` (RLS unificado `super_admin` + `data_loader` + `merchant_list_offers_pin_rpc`) y `20261209132000` (`block_offer_delivery_queue`, `evaluate_promo_delivery_rules`, `sync_device_block_offers_rpc`, `enqueue_block_offer_for_visitors_rpc`, fix `match_push_audience_rpc`) aplicadas en Linveo + orchestrator reconstruido.
- [x] Seguridad en `/publicar` (sin auto-login; acceso requerido en `/mi-negocio`), orden VIP prioritario, logos de zona transparentes (`h-12`/`h-20`), UX amigable en avisos/radar y QA completo en verde (`22` archivos / `88` pruebas, `oxlint`, `tsc`, `vite build`).

## Fase 2.19 — Sistema Push Profesional: Contratos Canónicos, Colas Zona/Dispositivo, WebSockets y Centro de Monitoreo (Completada en Código · 2026-12-09)
- [x] Especificación SDD `specs/21-sistema-push-contratos-colas-zonas-websocket-y-monitoreo.spec.md` consensuada vía `/grill-me`.
- [x] Migración `20261209172401_push_engine_canonical_queues_and_inbox.sql` (`push_engine_settings`, `push_devices`, `device_push_contracts`, `device_favorites`, `push_zone_queue_state`, `push_delivery_queue`, `device_notifications`) + saneamiento `Solo In-App`.
- [x] Microservicio `services/push-engine/` (Fastify + WebSocket + BullMQ 2 niveles Zona/Dispositivo + `pg` + `web-push`) integrado en `docker-compose.yml`, `docker-compose.override.yml` y `nginx/default.conf`.
- [x] Identidad canónica cross-subdomain (`device-identity.ts`), `public/sw.js` con ACK/Badge/BroadcastChannel, `usePushRealtime.ts` (WebSocket + buzón no vistas + toast), `RadarBanner.tsx` con GPS programable cada `3 min` y `PushMonitoringCenter.tsx` en `/admin` (`23` archivos / `91` pruebas `Vitest`, `oxlint`, `tsc`, `vite build` en verde).
- [x] Desplegar `esmasbarato-push-engine`, aplicar migración `20261209172401` y recargar `esmasbarato-gateway` en VPS Linveo.

## Fase 2.20 — Web Push PWA Confiable (Abierto/Cerrado), Hardening de Colas y Despliegue Vivo (Completada · 2026-12-14)
- [x] Especificación SDD `specs/22-pwa-web-push-confiable-y-colas-hardening.spec.md` aprobada.
- [x] Hardening en `services/push-engine/` (sweeper atómico `FOR UPDATE SKIP LOCKED`, recuperación de `processing`, backoff exponencial, `TTL: 86400` + `urgency: 'high'`, fan-out multi-contrato, `POST /push/v1/contracts/revoke`, JWT en `/events/offer-approved`, audiencia `zone_subscriber`) y desactivación del worker legacy en `esmasbarato-orchestrator`.
- [x] Migración `20261214153246_push_zone_subscriber_source.sql` aplicada en Linveo junto con `20261209172401`, `esmasbarato-push-engine` activo (`vapid_configured: true`) y `wss://api.esmasbarato.com/push/v1/ws` validado en vivo.
- [x] Frontend y `public/sw.js` endurecidos (`ensureServiceWorkerReady`, sync VAPID con servidor, rotación automática `applicationServerKey`, `pushsubscriptionchange`, feedback honesto sin falsos positivos, iOS PWA hint y `23` suites / `93` tests en verde).

## Fase 2.21 — Imagen de Ofertas en Vitrina y Publicación Masiva de Prospectos Listos (Completada · 2026-12-14)
- [x] Especificación SDD `specs/23-imagen-en-ofertas-y-publicacion-masiva-prospectos.spec.md` aprobada.
- [x] Miniatura `offer.image_url` con zoom en *OFERTAS ACTIVAS HOY* (`BusinessDetailPage.tsx`) y botón `Publicar todos los listos (N)` por cuadra/sector en `GeoScannerPanel.tsx` (`allowWithoutPhone: true` en `supabase-repository.ts` y `demo-repository.ts`, `23` suites / `94` tests en verde).

## Fase 2.22 — Saneamiento de Códigos Internos Geo en Frontend/SEO/DB y Fallback Teléfono Comunitario (Completada · 2026-12-14)
- [x] Helper `stripSystemGeoCodes` (`src/domain/geo-scanner.ts`) integrado en `BusinessDetailPage.tsx`, `BusinessCard.tsx`, `CompactBusinessCard.tsx`, `FavoritesDrawer.tsx`, `AiposFooterBanner.tsx`, `ExploreVenezuelaPage.tsx`, `HomePage.tsx`, `ZoneMapPicker.tsx`, `src/domain/seo.ts`, `functions/_middleware.ts` y `supabase-repository.ts`.
- [x] Corrección de botones `tel:` vacíos (`📞 +`) cuando `whatsapp_phone` está vacío en locales comunitarios (`BusinessDetailPage.tsx` y `CompactBusinessCard.tsx`).
- [x] Migración `20261214235447_strip_system_geo_codes_public_texts.sql` aplicada y verificada en Linveo (`244` anclas + `1277` bloques + `169` comercios + `563` prospectos limpios; `0` residuos, conservando `geo_blocks.code`).

## Fase 2.23 — Buscador de Zonas, Validación Anti-Duplicados y Área Seleccionable en Dividir Cuadras (Completada · 2026-12-17)
- [x] Especificación SDD `specs/25-buscador-zonas-y-validacion-duplicados.spec.md` completada.
- [x] Buscador multifactor en `ZonesMasterPanel.tsx` (`filterZonesByQuery`) y validación anti-duplicados (`findDuplicateZone`) en UI y repositorios (`supabase-repository.ts`, `demo-repository.ts`).
- [x] Selector de área de cuadras (`100×100m`, `150×150m`, `200×200m`, `250×250m`, `300×300m`, `500×500m`) en `GeoTreeSelector.tsx` + `generateSectorGridBlocks` (`23` suites / `97` pruebas en verde).

## Fase 2.24 — Exportador de Listas de Negocios por Zona, Sector y Cuadra en PDF y CSV (Completada · 2026-12-17)
- [x] Especificación SDD `specs/26-exportador-negocios-pdf-csv.spec.md` aprobada.
- [x] Módulo `src/domain/business-export.ts` (CSV UTF-8 BOM + PDF `jspdf` / `jspdf-autotable` en carga dinámica) y prop `renderFooterActions` en `DataTable.tsx`.
- [x] Integrado al pie de las listas filtradas en `/admin` → **Comercios** (con filtros en cascada Zona → Sector → Cuadra) y **Búsqueda & Prospectos** (`24` suites / `99` pruebas en verde).

## Fase 2.25 — Archivo Automático de Notificaciones Vistas (+7 Días) (Completada · 2026-12-17)
- [x] Especificación SDD `specs/27-archivo-automatico-notificaciones-7d.spec.md` aprobada.
- [x] Trazabilidad `readAt` + `partitionNotificationsByArchiveAge` en `src/store/useAppStore.ts` y sección colapsable **`Archivadas (N) · +7 días vistas`** en `src/components/layout/AppShell.tsx` (`24` suites / `100` pruebas en verde).


---
## 🤖 Análisis de la IA: Plan de Acción Sugerido
1. **Prioridad 1**: Consolidar la sincronización en tiempo real de la billetera con Supabase Realtime.
2. **Prioridad 2**: Expandir las pruebas automatizadas QA para los endpoints de transacciones financieras.

---
## 🔗 Referencias Relacionadas
[[000 - 🎯 enCatia - Visión General|🎯 Visión General]]
