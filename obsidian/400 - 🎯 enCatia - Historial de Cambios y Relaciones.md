---
title: 📜 Historial de Cambios y Registro de Decisiones
project: enCatia
tags: [changelog, adr, historial, decisiones]
type: changelog
---

# 📜 Historial de Cambios y Registro de Decisiones (ADR)

## 📌 Registro de Decisiones Arquitectónicas (.brain/history/decision_log.md)
# Decision Log — `enCatia`

## 2026-11-29 (`America/Caracas`, `UTC-4`)

1. **Nombre e Identidad (`enCatia` + Logo v2):** Aprobado logotipo con `CATIA` condensada (`C` abierta), prefijo `en` cursivo en naranja dPana `#FF5C33` en la esquina inferior izquierda y mira de líneas rasgadas en segundo plano. Fondo Light Mode `#E3E6EA` derivado de la mira y acento alto contraste rojo rústico `#D90429`.
2. **Stack SPA Ligera:** React 19 + Vite 6 + Tailwind CSS v4 (no es Next.js, por lo que no aplica Edge Runtime). Code-splitting en chunks separados (`react`, `tanstack`, `supabase`, `forms`) para carga rápida en móviles de Caracas.
3. **Acceso de Comerciantes por WhatsApp + PIN rápido (`/grill-me`):** Pensado para dueños de talleres con baja fricción técnica; Admin usa Auth estándar (email + contraseña) y tiene rotación/envío de PIN por WhatsApp en 1 clic.
4. **Activación Manual de Planes VIP y Boost (`/grill-me`):** 100% controlada desde `/admin` tras coordinar cobro presencial o por WhatsApp; sin formulario de comprobantes en `/mi-negocio` durante el MVP.
5. **Moderación Obligatoria de Ofertas (`/grill-me`):** Toda oferta creada por comerciantes entra en estado `pending` y solo aparece en la portada tras aprobación manual en `/admin`.
6. **Compresión de Fotos en Campo (`/grill-me`):** Conversión automática client-side a WebP (`< 300 KB`, máx `1280px`) antes de persistir.
7. **Dualidad Semilla Demo ↔ Supabase:** Repositorio desacoplado que permite probar el 100% de la plataforma al instante y conectar Supabase configurando `.env` + migración SQL.

## 2026-12-01 (`America/Caracas`, `UTC-4`) — `/grill-me` Geo-Scanner & Hub `esmasbarato.com`

8. **Jerarquía Territorial Relacional en 4 Niveles:** Se reemplazan las listas estáticas por tablas relacionales `geo_states` → `zones` (`state_id` FK) → `geo_sectors` (`zone_id` FK) → `geo_blocks` (`sector_id` FK, bloques híbridos de 200m autogenerados y editables/manuales).
9. **UX Multi-Tenant por Subdominio (`esmasbarato.com`):** Subdominios de Estado (`encaracas.esmasbarato.com`) abren modal de zonas hijas y `<select>` superior de Zonas; subdominios de Zona (`encatia.esmasbarato.com`) omiten el modal inicial y muestran `<select>` superior de Sectores, conservando *"Más zonas"* en el menú de 3 líneas.
10. **Pack Unificado Independiente en VPS Linveo (`/opt/esmasbarato-stack/`):** Tras verificar que `aipos-postgres` usa `postgres:17-alpine` sin PostGIS, se acordó un Full-Stack dedicado para `api.esmasbarato.com` con `postgis/postgis:17-3.5-alpine`, PostgREST, GoTrue, Redis 7 y workers Geo-Scanner, manteniendo el frontend SPA en Cloudflare Pages.
11. **Estrategia Híbrida Scraping + Google Business + Google Places:** `gosom/google-maps-scraper` opera por defecto en cuadrícula de 200m extrayendo atributos de Google Business Profile (`is_gbp_claimed`, horarios, fotos, CID), mientras `Google Places API (New)` queda bajo switch manual y cuota diaria en Redis para sembrar anclas o completar fichas faltantes.


## 2026-12-01 (`America/Caracas`, `UTC-4`) — `/grill-me` Engagement, Leads con `device_id`, Reclamo Universal y Mejoras Admin

19. **Buzón Interno para Directorio Comunitario:** Las fichas comunitarias no verificadas abren detalle restringido (solo teléfono, ubicación, fecha de inscripción y *Verificar comercio*) con mensajería retenida en un buzón interno de la plataforma sin salto a WhatsApp externo para incentivar al dueño a reclamar/verificar su local.
20. **Identidad Persistente por Dispositivo (`device_id`) y Captura sin Bloqueo:** Todo visitante recibe siempre un `device_id` único (`dev_...`) + metadatos estándar permitidos del navegador. Al *Descubrir código* se solicita Nombre + WhatsApp una sola vez con opción de *Omitir*, guardando igualmente el lead con `device_id`; al calificar con estrellas (`1–5 ★`), el nombre es obligatorio y el teléfono opcional.
21. **Calculador Global Bayesiano (`1.0–5.0 ★`) y Control del Propietario:** Puntuación ponderada combinando reseñas en plataforma con calificación previa, acompañada de Likes, directorio personal *Mi Lista de Favoritos*, redes sociales con seguidores prefijados con `+` y switches de visibilidad pública + datos privados de titularidad en `/mi-negocio`.
22. **Reclamo Universal y Lenguaje Comercial Limpio:** El botón discreto *Reclamar comercio* aparece en todas las tarjetas y vistas de detalle enviando WhatsApp directo a soporte; toda etiqueta técnica interna de base de datos o motores se reemplaza en UI por español comercial claro.


## 2026-12-01 (`America/Caracas`, `UTC-4`) — Full-Stack Propio Linveo + Garage S3 WebP (Cero Supabase Cloud)

23. **Almacenamiento S3 Auto-Alojado con Garage + Optimización Doble WebP:** Se incorpora `dxflrs/garage:v1.0.1` + microservicio `services/media-storage/` (`Fastify` + `sharp` + `@aws-sdk/client-s3`) en `infra/esmasbarato-vps/`, organizando el bucket `esmasbarato-media` en 3 directorios oficiales (`esmasbarato/`, `portadas/`, `productos/`) servidos vía Nginx en `https://api.esmasbarato.com/media/*` con caché inmutable.
24. **Independencia Total de Supabase Cloud en PostgreSQL 17/PostGIS:** Bootstrap SQL dedicado (`00_bootstrap_roles_auth.sql`) para roles y `auth.uid()`/`auth.role()`, corrección estricta `UUID` en tablas de engagement y RPCs `SECURITY DEFINER` autenticados por PIN rápido para `/mi-negocio`.

33. **Arranque Limpio en Producción + Semilla Geográfica Nacional (24 Estados):** Se vacían todos los comercios/ofertas de prueba en Linveo (`0` negocios) para iniciar captación real desde cero, dejando pre-sembrado todo el territorio nacional (`24` entidades federales, `48` zonas, `127` sectores, `255` bloques y `388+` puntos de referencia de sector y de bloque) mediante `20261201234100_venezuela_geo_tree_seed.sql`.

## 2026-12-02 (`America/Caracas`, `UTC-4`) — SEO Hiperlocal Multi-Dominio, Biblioteca Precargable 24 Estados, Edge OG y Google Business Nacional

34. **SEO Hiperlocal por Rutas Reales + Edge `HTMLRewriter` (Cero Keyword Stuffing):** En lugar de acumular listas ocultas de keywords penalizables, se habilitan landings semánticas rastreables (`/explorar`, `/estado/:slug`, `/zona/:slug`, `/zona/:slug/sector/:sectorSlug`, `/referencia/:anchorSlug`) respaldadas por `functions/_middleware.ts` en Cloudflare Pages (`HTMLRewriter`) y `<SeoHead />` con `@graph` JSON-LD vigente, `robots.txt`, `sitemap.xml` (`616` URLs) + `sitemap-live.xml`, `llms.txt` y `pricing.md`.
35. **Biblioteca Precargable Multinivel bajo `import()` Dinámico:** Se empaqueta `src/data/venezuela-geo-library/` (`24` estados, `48` zonas, `127` sectores, `255` cuadras y `399` referencias con `state_id`, `zone_id`, `sector_id`, `block_id`, `anchor_type` y `slug`) sin inflar el bundle principal gracias a `React.lazy` y carga diferida, con precarga en 1 clic desde `/admin`.
36. **Ficha Única Nacional en Google Business Profile (`esmasbarato.com`):** Por decisión del usuario, el kit oficial GBP configura una sola ficha nacional `"esmasbarato.com"` como *Negocio de Área de Servicio (SAB)* para toda Venezuela, acompañada de exportador CSV masivo para comercios aliados verificados.
37. **Bloques de Búsqueda Cuadrados 100m × 100m Sin Solapamiento (`/grill-me`):** Reemplazo de círculos solapados por cuadrados exactos de `100m × 100m` (`±50m` desde `center_lat, center_lng`), renderizados con `<Rectangle>` en Leaflet y auto-nombrados a partir de cualquier `geo_anchor` ubicado dentro de sus límites (`bounds`), manteniendo todos los resultados devueltos por el escáner bajo el `block_id` consultado.
38. **Mensajería Programable Omnicanal, Bitácora del Navegador y Cola de Envíos Móvil (Spec 10):** Centralización de las 21 plantillas (WhatsApp, Email `mailto:`, Instagram, TikTok, Facebook y Compartir Sitio) en `message_templates` y `useProgrammedMessenger`, con auditoría obligatoria de cada intento en `outbound_message_logs` (`log_outbound_message_rpc`) y cola diferida `outbound_message_queue` (*Modo PC* activable para encolar envíos y despacharlos uno a uno posteriormente desde el móvil).
39. **Cero Fallbacks/Semilla en Producción + Persistencia 5m/24h + Service Worker (Spec 11):** Eliminación completa de `DemoLocalRepository`, `seed-catia.ts` y constantes `DEFAULT_*` como fallback en producción (aislando el repositorio de pruebas solo a `src/test/setup.ts`), configuración de `.env.production`, persistencia React Query (`staleTime: 5 min`, `gcTime/maxAge: 24 h`), `public/sw.js` (Network-First HTML, Cache-First 5m/24h datos API con invalidación en mutaciones, Cache-First ≥24h imágenes) y `public/_headers`.
40. **Desplegable Móvil de Filtros, Demo AIPOS Express y Aceptación de Términos por Enlace (Spec 12):** En móvil web (`< 640px`) se ocultan los filtros superiores y el botón flotante Buscar despliega el panel completo de búsqueda y filtros. Las plantillas de mensajería usan el dominio corrido de la zona (`{{dominio_zona}}`), incluyen `https://aipossuite.com/aipos-express` (`{{url_demo_aipos}}`) y anexan `?aceptar_terminos=1` para registrar una única vez en `businesses.metadata.terms_acceptance` vía `accept_business_terms_rpc`.

## 2026-12-03 (`America/Caracas`, `UTC-4`) — Indexación Dinámica Edge SSR, Categorías, `#Tags`, Sitemaps & `llms.txt` Vivos (Spec 14)

41. **Pre-renderizado Semántico en Cloudflare Edge + Protección Anti Soft-404:** `functions/_middleware.ts` consulta `get_public_seo_entity_rpc` en PostgreSQL Linveo e inyecta tanto `<head>` completo (Meta tags, `canonical` unificado en `esmasbarato.com`, Open Graph, Geo-tags VE y JSON-LD `@graph`) como contenido HTML semántico dentro de `<div id="root">` (`<h1>`, enlaces internos a categorías y `#tags`, servicios y ofertas) para indexación inmediata por Googlebot sin depender de JS diferido, devolviendo `404` + `noindex` para entidades inexistentes.
42. **Taxonomía Comercial Indexable (`/categoria/:slug` y `/tag/:tagSlug`) + Fusión Territorial Viva:** Toda categoría oficial y cualquier `#tag` asignado a comercios activos genera automáticamente una landing indexable conectada con `ExploreVenezuelaPage.tsx`, `BusinessDetailPage.tsx` y `BusinessCard.tsx`; `mergeGeoLibraryWithLiveDb` fusiona zonas, sectores y referencias dinámicas de BD con el catálogo base.
43. **Sitemaps, `llms.txt` e IndexNow en Piloto Automático:** `/sitemap.xml` actúa como Sitemap Index vivo (`/sitemap-base.xml` + `/sitemap-live.xml`), `/llms.txt` y `/llms-full.txt` se generan en vivo desde PostgreSQL en Cloudflare Edge, y `POST /api/indexnow` notifica proactivamente URLs nuevas/actualizadas tras altas/ediciones o desde `/admin`.
44. **Dimensión Editable de Cuadra (`N × N` m) y Borrado de Sectores/Cuadras Protegido por PIN Maestro (Spec 15):** Las cuadras permiten configurar su lado en metros (`50`–`1000` m, ej. `200m × 200m` vía `buildSquareBounds`) y tanto sectores como cuadras disponen de botones *Editar* y *Eliminar* en la barra de resumen de `GeoTreeSelector.tsx`, exigiendo confirmación con `VITE_MASTER_PIN` almacenado únicamente en `.env` / `.env.local`.

## 2026-12-03 (`America/Caracas`, `UTC-4`) — Acciones Superiores, Suscripción a Notificaciones y Analíticas Integrales de Usuario

41. **Acciones Superiores, Opt-In Automático de Notificaciones y Analíticas por Lotes (Spec 13):** El botón *Compartir sitio* se reubica en la barra superior de categorías junto al icono *Me gusta / Favorito del sitio* (`beforeinstallprompt` + estado persistente). El desplegable de notificaciones incorpora *Recibir notificaciones de este sitio* y se abre automáticamente al iniciar si el usuario no está suscrito. Toda operación del usuario (locales vistos, filtros usados, búsquedas, compartidos, favoritos, notificaciones) se estructura localmente (`encatia_user_analytics_v1`) y se sincroniza en lotes asíncronos hacia `public.user_activity_events` (`log_user_activity_batch_rpc`) y `public.notification_subscriptions`.


---

## 📄 CHANGELOG.md Completo
# Changelog — `enCatia` / Hub `esmasbarato.com`

Todos los cambios notables de este proyecto se documentan aquí en formato incremental (Keep a Changelog).

## [0.9.11] - 2026-12-03 (`America/Caracas`, `UTC-4`)

### Added & Changed
- **Dimensión Configurable de Cuadra (`N × N` m), Edición/Eliminación de Sector y Confirmación con PIN Maestro ([`specs/15-edicion-area-cuadras-y-sector-pin-maestro.spec.md`](specs/15-edicion-area-cuadras-y-sector-pin-maestro.spec.md)):**
  - **Metros de Área Editables ([`GeoTreeSelector.tsx`](src/features/admin/GeoTreeSelector.tsx), [`geo-scanner.ts`](src/domain/geo-scanner.ts)):** El modal *Editar Cuadra o Bloque* permite indicar los metros de lado (`50`–`1000` m, ej. `200` → `Cuadrado 200m × 200m`), actualizando el rectángulo de vista previa en Leaflet y recalculando `bounds` con `buildSquareBounds`.
  - **Botones Editar y Eliminar para Sector y Cuadra ([`GeoTreeSelector.tsx`](src/features/admin/GeoTreeSelector.tsx)):** Incorporados en la barra de resumen inferior (*Referencias en ...*) para editar o eliminar la cuadra activa o el sector seleccionado (*Todo el sector*), respaldados por `upsertGeoSector` y `deleteGeoSector` en [`repository.ts`](src/data/repository.ts), [`supabase-repository.ts`](src/data/supabase-repository.ts) y [`demo-repository.ts`](src/data/demo-repository.ts).
  - **Confirmación con PIN Maestro (`VITE_MASTER_PIN` en `.env`):** Toda eliminación de sector o cuadra exige validar el PIN maestro configurado en `.env` / `.env.local` (documentado como placeholder en `.env.example` sin exponer secretos en Git) mediante `verifyMasterPin` en [`constants.ts`](src/domain/constants.ts).

### Recomendaciones y Pruebas de QA
- **Área y Eliminación Protegida (`/admin` → Búsqueda & Prospectos):** Editar una cuadra cambiando los metros a `200`, comprobar que el mapa muestra `200m × 200m` y probar eliminar un sector o cuadra con PIN inválido (bloquea) vs `VITE_MASTER_PIN` válido (elimina y actualiza).
- **Suite Automatizada:** `oxlint src functions` (`0` advertencias, `0` errores en `106` archivos), `tsc --noEmit` (`0` errores), `vitest run` (`18` archivos / `64` pruebas en verde) y `npm run build` en verde.

## [0.9.10] - 2026-12-03 (`America/Caracas`, `UTC-4`)

### Added & Changed
- **Sistema Integral de Indexación Dinámica (Comercios, Zonas, Referencias, Categorías y `#Tags`), Edge SSR, Sitemaps & `llms.txt` Vivos e IndexNow ([`specs/14-seo-indexacion-dinamica-categorias-tags-edge.spec.md`](specs/14-seo-indexacion-dinamica-categorias-tags-edge.spec.md)):**
  - **Pre-renderizado Semántico en Cloudflare Edge ([`functions/_middleware.ts`](functions/_middleware.ts)):** Inyecta con `HTMLRewriter` tanto el `<head>` completo (Meta tags, `canonical`, `hreflang`, Geo-tags VE, Open Graph y JSON-LD `@graph` con `AggregateRating`, `OpeningHoursSpecification`, `knowsAbout`, `makesOffer`, `CollectionPage`/`ItemList` y `BreadcrumbList`) como un resumen HTML semántico dentro de `<div id="root">` (`<h1>`, enlaces a categoría, `#tags` y listado de comercios) para indexación inmediata por Googlebot sin esperar la cola JavaScript. Devuelve `HTTP 404` + `noindex` cuando un comercio, categoría, tag o referencia no existe (protección anti Soft-404).
  - **Rutas Indexables de Categorías y `#Tags` ([`src/domain/seo.ts`](src/domain/seo.ts), [`src/App.tsx`](src/App.tsx), [`ExploreVenezuelaPage.tsx`](src/features/directory/ExploreVenezuelaPage.tsx)):** Nuevas landings `/categoria/:categorySlug` y `/tag/:tagSlug` con `slugifySeoTag`, `buildCategorySeo`, `buildTagSeo`, resúmenes AI-SEO y enlaces internos rastreables desde [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx), [`BusinessCard.tsx`](src/features/directory/BusinessCard.tsx) y `/explorar`.
  - **Fusión Territorial en Vivo (`BD + Biblioteca Base`):** `mergeGeoLibraryWithLiveDb` en [`src/data/venezuela-geo-library/index.ts`](src/data/venezuela-geo-library/index.ts) combina en tiempo real las zonas, sectores y puntos de referencia creados dinámicamente en PostgreSQL con el catálogo base.
  - **Sitemaps y `llms.txt` 100% Dinámicos en Producción:** Nuevo Sitemap Index vivo [`functions/sitemap.xml.ts`](functions/sitemap.xml.ts) conectando `/sitemap-base.xml` (generado en build) y [`functions/sitemap-live.xml.ts`](functions/sitemap-live.xml.ts) (actualización automática desde PostgreSQL incluyendo comercios activos, categorías, `#tags`, estados, zonas, sectores y referencias dinámicas). Nuevas funciones Edge [`functions/llms.txt.ts`](functions/llms.txt.ts) y [`functions/llms-full.txt.ts`](functions/llms-full.txt.ts) actualizadas en vivo para motores IA.
  - **Notificación Instantánea IndexNow ([`functions/api/indexnow.ts`](functions/api/indexnow.ts) + [`public/esmasbaratoindexnow2026ve.txt`](public/esmasbaratoindexnow2026ve.txt)):** Disparo automático no bloqueante al crear/actualizar comercios, zonas o puntos de referencia en [`src/data/queries.ts`](src/data/queries.ts) y botón manual **Impulsar Indexación Ahora** + panel de métricas vivas en [`SeoAndGbpPanel.tsx`](src/features/admin/SeoAndGbpPanel.tsx).
  - **Migración SQL SEO Dinámico en Linveo ([`20261203095223_dynamic_seo_entities_categories_tags_rpc.sql`](supabase/migrations/20261203095223_dynamic_seo_entities_categories_tags_rpc.sql)):** Índices GIN en `businesses.tags`, función `seo_slugify_tag`, ampliación de `get_public_seo_sitemap_entries_rpc()` con `categories` y `tags`, y nuevo RPC `get_public_seo_entity_rpc()` para resolución Edge sub-15ms.

### Recomendaciones y Pruebas de QA
- **Rastreo Googlebot / Rich Results Test:** Verificar con `curl` o Inspector de URLs de Google Search Console que `/comercio/:slug`, `/categoria/talleres`, `/tag/:tagSlug` y `/referencia/:slug` entregan `<h1>`, JSON-LD `@graph` y `<link rel="canonical">` directamente en el HTML inicial de Cloudflare Edge, y que `/comercio/no-existe-test` retorna `404` + `noindex`.
- **Actualización Automática de Sitemaps & `llms.txt`:** Confirmar tras publicar un comercio nuevo (con `#tags`) o crear un punto de referencia en `/admin` que aparece inmediatamente en `https://esmasbarato.com/sitemap-live.xml`, `https://esmasbarato.com/llms.txt` y `https://esmasbarato.com/llms-full.txt` sin recompilar.
- **Suite Automatizada:** `oxlint src functions` (`0` advertencias, `0` errores en `106` archivos), `tsc --noEmit` (`0` errores), `vitest run` (`18` archivos / `63` pruebas en verde) y `npm run build` en verde (`623` URLs base + bundle productivo).

## [0.9.9] - 2026-12-03 (`America/Caracas`, `UTC-4`)

### Added & Changed
- **Barra Superior — Compartir Sitio y Me Gusta / Favorito del Sitio (`specs/13-barra-superior-notificaciones-y-analiticas-usuario.spec.md`):**
  - Movido el botón **Compartir sitio** desde la barra de *Filtros rápidos* hacia la barra superior derecha de categorías en [`HomePage.tsx`](src/features/directory/HomePage.tsx), acompañado de un botón de icono **Me gusta / Agregar sitio web a favoritos** (`Heart`, con persistencia en `encatia_site_favorited_v1` e invocación de `beforeinstallprompt` PWA cuando está disponible).
- **Menú de Notificaciones y Apertura Automática al Iniciar ([`AppShell.tsx`](src/components/layout/AppShell.tsx)):**
  - Incorporado el bloque **Recibir notificaciones de este sitio** dentro del desplegable de notificaciones con solicitud de permiso al navegador (`Notification.requestPermission()`), persistencia local y remota (`notification_subscriptions`) y notificación de bienvenida.
  - Al iniciar el sitio (con el splash de zonas cerrado), si el usuario aún no recibe notificaciones y no ha descartado el aviso en la sesión actual, el menú de notificaciones se despliega automáticamente invitando a activarlas.
- **Estructura Integral de Analíticas de Operaciones del Usuario ([`user-analytics.ts`](src/domain/user-analytics.ts) + [`20261203093600_user_analytics_and_notifications.sql`](supabase/migrations/20261203093600_user_analytics_and_notifications.sql)):**
  - Nueva tabla PostgreSQL `public.user_activity_events` (índices por fecha, zona/tipo, comercio, dispositivo e índice GIN sobre `filters_snapshot`), tabla `public.notification_subscriptions` y RPCs `log_user_activity_batch_rpc`, `upsert_notification_subscription_rpc` y `get_user_analytics_summary_rpc` aplicadas en Linveo (`esmasbarato-postgis`).
  - Registro automático dual (perfil local inmediato `encatia_user_analytics_v1` + sincronización asíncrona por lotes) de locales vistos (`business_viewed`), filtros aplicados/limpiados (`filter_applied`, `filter_cleared`), búsquedas (`search_performed`), compartidos (`site_shared`), favorito del sitio (`site_favorited`), selección de zona, clics a WhatsApp/chat, cupones y notificaciones.

### Recomendaciones y Pruebas de QA
- **Barra Superior y Notificaciones:** Verificar en escritorio los dos botones cuadrados (*Compartir* y *Me gusta / Favorito del sitio*) a la derecha de la fila de categorías, y abrir una ventana en incógnito para confirmar la apertura automática del menú **Recibir notificaciones de este sitio**.
- **Suite Automatizada:** `oxlint src` (`0` advertencias, `0` errores en `99` archivos), `tsc --noEmit` (`0` errores), `vitest run` (`18` archivos / `62` pruebas en verde) y `npm run build` en verde (`10.78s`).

## [0.9.8] - 2026-12-02 (`America/Caracas`, `UTC-4`)

### Changed & Added
- **Compartir en Tarjetas de Ofertas y Comercios Verificados ([`CardShareButton.tsx`](src/features/directory/CardShareButton.tsx)):**
  - Agregado el botón de compartir (`Share2`) en la barra inferior de [`BusinessCard.tsx`](src/features/directory/BusinessCard.tsx) y [`OfferCard.tsx`](src/features/directory/OfferCard.tsx), conectado a `useProgrammedMessenger` (`share_publication_whatsapp` + `navigator.share` en móvil) con UTM por zona y bitácora del navegador.
- **Mapa Limpio al Editar Cuadra ([`GeoTreeSelector.tsx`](src/features/admin/GeoTreeSelector.tsx)):**
  - Al editar una cuadra o bloque existente (`editingBlockId`), se ocultan las cuadras fantasmas vecinas (`ghostBlocks={[]}`) manteniendo visibles el bloque en edición, el sector activo y los contornos fantasmas de sectores/zonas.
- **Estadísticas en Menú Admin y Vitrina No Comunitaria ([`BusinessStatsCards.tsx`](src/components/ui/BusinessStatsCards.tsx)):**
  - Agregado el ítem **Ver estadísticas** en el menú desplegable de cada comercio en [`AdminPage.tsx`](src/features/admin/AdminPage.tsx) con modal de métricas de `30` días (*Vistas*, *Códigos descubiertos*, *Clics a WhatsApp*, *Chats iniciados* y *Me gusta*).
  - Mostrada la sección **Estadísticas de la Vitrina (30 días)** en [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx) exclusivamente para comercios verificados (vitrina no comunitaria).

### Recomendaciones y Pruebas de QA
- **Tarjetas y Vitrina:** Verificar el botón compartir en *Comercios Verificados* y *Ofertas Calientes*, y confirmar que las estadísticas aparecen en vitrinas verificadas pero no en fichas comunitarias.
- **Editor de Cuadra (`/admin` → Escáner):** Editar una cuadra y confirmar que no aparecen cuadras fantasmas alrededor, conservando los contornos de sector/zona.
- **Suite Automatizada:** `oxlint src` (`0` advertencias, `0` errores en `97` archivos), `tsc --noEmit` (`0` errores), `vitest run` (`17` archivos / `59` pruebas en verde) y `npm run build` en verde (`7.26s`).

## [0.9.7] - 2026-12-02 (`America/Caracas`, `UTC-4`)

### Changed & Added
- **Desplegable Móvil de Filtros y Limpieza Superior en Móvil Web:**
  - Extraídos los controles compartidos [`DirectoryFiltersControls.tsx`](src/features/directory/DirectoryFiltersControls.tsx) (`CategoryFilterPills`, `QuickFilterButtons`, `countActiveDirectoryFilters`).
  - En [`HomePage.tsx`](src/features/directory/HomePage.tsx), la barra superior de categorías y *Filtros rápidos* usa `hidden sm:block` para mantenerse oculta en móvil web y visible en escritorio.
  - En [`AppShell.tsx`](src/components/layout/AppShell.tsx), el botón flotante de lupa en móvil (`sm:hidden`) despliega un panel encima del botón con buscador, selector de sector, categorías, filtros rápidos, badge de filtros activos y botón **Ver resultados**.
- **Demo AIPOS Express, Dominio Corrido de Zona y Aceptación de Términos por Enlace (`specs/12-aipos-demo-dominio-zona-y-aceptacion-terminos.spec.md`):**
  - **Enlace Demo Oficial AIPOS Express:** Añadida la constante `AIPOS_EXPRESS_DEMO_URL` (`https://aipossuite.com/aipos-express`) e inyectada automáticamente como `{{url_demo_aipos}}` en todas las plantillas que invitan a usar AIPOS Express (`scanner_prospect_approved`, `field_quick_register_welcome`, `aipos_lead_admin_followup`, `aipos_lead_to_sales`).
  - **Dominio Corrido de Zona (`{{dominio_zona}}`):** Reemplazado `{{nombre_zona}} ({{dominio_hub}})` por `{{dominio_zona}}` (ej. `encatia.esmasbarato.com`) y generados todos los enlaces de vitrina (`/comercio/:slug`) y `/mi-negocio` sobre el dominio propio de la zona del comercio mediante `buildMerchantLinks` en [`message-templates.ts`](src/domain/message-templates.ts) (`GeoScannerPanel.tsx`, `QuickFieldRegisterForm.tsx`, `AdminPage.tsx`, `PublishBusinessPage.tsx`).
  - **Aceptación de Términos de Una Sola Vez (`?aceptar_terminos=1`):** Nueva migración [`20261202193525_business_metadata_terms_acceptance.sql`](supabase/migrations/20261202193525_business_metadata_terms_acceptance.sql) ejecutada en Linveo (`esmasbarato-postgis`), añadiendo `businesses.metadata` (`JSONB`) + RPC idempotente `accept_business_terms_rpc`, y componente [`TermsAcceptanceGate.tsx`](src/features/legal/TermsAcceptanceGate.tsx) montado en `AppShell.tsx` que registra fecha/hora (`UTC-4`), versión, cláusulas, `device_id` y `user_agent` y no vuelve a mostrarse tras aceptar.

### Recomendaciones y Pruebas de QA
- **Validación en Móvil Real:** Abrir la portada en viewport móvil (`< 640px`), confirmar que los filtros superiores están ocultos, tocar el botón flotante naranja de búsqueda y validar el desplegable de filtros.
- **Validación de Términos por Enlace:** Abrir un enlace de comercio con `?aceptar_terminos=1`, aceptar los términos en el modal, verificar en PostgreSQL `businesses.metadata->'terms_acceptance'` y recargar el mismo enlace con `?aceptar_terminos=1` confirmando que el modal ya no aparece.
- **Suite Automatizada:** `oxlint src` (`0` advertencias, `0` errores en `95` archivos), `tsc --noEmit` (`0` errores), `vitest run` (`17` archivos / `59` pruebas en verde) y `npm run build` en verde (`8.51s`).

## [0.9.6] - 2026-12-02 (`America/Caracas`, `UTC-4`)

### Changed & Added
- **Eliminación Total de Data Semilla/Fallbacks, Persistencia Real (`5 min / 24 h`), Service Worker y Header Compartir (`specs/11-persistencia-sin-fallback-y-service-worker.spec.md`):**
  - **Cero Data Semilla y Cero Fallbacks en Producción:** Desacoplado `DemoLocalRepository` exclusivamente hacia [src/test/setup.ts](src/test/setup.ts) para Vitest, eliminado todo fallback a `DEFAULT_GEO_STATES`, `DEFAULT_ZONES`, `DEFAULT_GEO_SECTORS`, `DEFAULT_NOTIFICATIONS`, accesos demo y captura silenciosa de errores en [`supabase-repository.ts`](src/data/supabase-repository.ts) y [`supabase-client.ts`](src/data/supabase-client.ts). Añadido `.env.production` con todas las variables productivas para `https://api.esmasbarato.com` y purga automática de `encatia_demo_db_v1` en el arranque.
  - **Persistencia Real de Datos (`5 min` frescura / `24 h` retención):** Nuevo módulo [`src/data/query-persister.ts`](src/data/query-persister.ts) conectado en [`src/App.tsx`](src/App.tsx) con `staleTime = 5 min`, `gcTime = 24 h`, hidratación condicionada al `__APP_BUILD_ID__` activo y refresco automático al volver al foco o reconectar.
  - **Service Worker (`public/sw.js`) + `src/sw-register.ts` + `public/_headers`:** Versionado automático por build en `vite.config.ts`; navegación HTML *Network-First* con recarga automática ante nuevos despliegues; imágenes (`/media/*` y formatos gráficos) *Cache-First* ≥ `24 h`; datos API GET (`/rest/v1/*`) *Cache-First* con frescura de `5 min` (revalidación en segundo plano entre `5 min` y `24 h`, expiración `> 24 h`) e invalidación inmediata tras cualquier mutación; cabeceras Cloudflare `no-cache, no-store, must-revalidate` para `index.html` y `sw.js`.
  - **Icono Compartir en Header del Menú (`AppShell.tsx`):** Movido el acceso de compartir sitio como botón de icono junto a Favoritos y Mis Mensajes en la cabecera del menú desplegable.
  - **Envío de Prueba Directo por Plantilla (`MessagingTemplatesPanel.tsx`):** Agregada la acción `Enviar prueba` en el menú desplegable (`MoreVertical`) de cada plantilla programable, solicitando únicamente el número telefónico destino (`templateTestSendSchema`) para previsualizar el mensaje renderizado con variables de ejemplo, registrarlo en la bitácora del navegador y abrir el envío real.

### Recomendaciones y Pruebas de QA
- **Despliegue en Cloudflare Pages:** Verificar tras publicar que `https://esmasbarato.com/sw.js` responde con `Cache-Control: no-cache, no-store, must-revalidate` y `SW_VERSION` actualizado, y que la pestaña Application → Service Workers en móvil actualiza sin retener `index.html` viejo.
- **Pruebas en vivo tras migración SQL:** En `/admin` → `Cola & Plantillas`, confirmar que las 21 plantillas programables cargan desde `https://api.esmasbarato.com/rest/v1/message_templates` y validar el flujo `Enviar prueba` con un número de prueba verificando su registro en `outbound_message_logs`.
- **Suite Automatizada:** `tsc --noEmit`, `oxlint src` (`0` errores), `vitest run` (`16` archivos / `56` pruebas) y `npm run build` en verde.

## [0.9.5] - 2026-12-02 (`America/Caracas`, `UTC-4`)

### Added
- **Sistema de Plantillas de Mensajería Programables, Difusión Social, Bitácora del Navegador y Cola de Envíos Móvil (`specs/10-plantillas-mensajeria-programables.spec.md`):**
  - Motor de **21 plantillas editables** en [`src/domain/message-templates.ts`](src/domain/message-templates.ts) y tabla PostgreSQL [`public.message_templates`](supabase/migrations/20261202154346_programmable_messaging_templates_and_logs.sql) cubriendo toda la mensajería WhatsApp, Email (`mailto:ventas@esmasbarato.com`) y Redes Sociales (`Instagram`, `TikTok`, `Facebook`, `WhatsApp`).
  - **Escáner → Aprobación y Paso al Sitio Web (`scanner_prospect_approved`):** Al aprobar un pronóstico en [`GeoScannerPanel.tsx`](src/features/admin/GeoScannerPanel.tsx), genera el mensaje de marketing con emoticones, posicionamiento sectorial con `{{nombre_sector}}`, acceso/PIN de vitrina, invitación a facturar con **AIPOS Express** e invitación de referidos (enviando teléfono + nombre del negocio, o solo nombre del negocio).
  - **Cola de Envíos Diferidos (`outbound_message_queue` · Modo PC → Móvil Uno por Uno):** Permite que el administrador o cargador de datos en PC sin WhatsApp encolen mensajes automáticamente al aprobar/registrar comercios, ofertas, rotación de PIN o seguimiento AIPOS, y luego desde su teléfono móvil los despachen **uno por uno** con edición al vuelo desde `/admin` → **`Cola & Plantillas`**.
  - **Publicación y Difusión en Redes (`OfferFormModal.tsx`, `PublishBusinessPage.tsx`, `SocialShareBar.tsx`):** Al crear una publicación/oferta o vitrina, habilita envío directo de aviso al sistema por WhatsApp y barra de compartición para **Instagram, TikTok, Facebook y WhatsApp** con copiado automático de texto + hashtags + UTM al portapapeles.
  - **Compartir Sitio y Recuperación de Claves por WhatsApp (`AppShell.tsx`, `HomePage.tsx`, `ExploreVenezuelaPage.tsx`, `MerchantDashboardPage.tsx`):** Botón global *"Compartir sitio"* con plantilla programable, envío del nuevo PIN recuperado a WhatsApp (`merchant_pin_recovery_delivery`) y solicitud directa de recuperación al soporte (`merchant_pin_recovery_request`).
  - **Bitácora Universal de Mensajería del Navegador (`outbound_message_logs` + `log_outbound_message_rpc`):** Todo intento de envío por `wa.me`, `mailto:`, `navigator.share` o compartición social desde cualquier vista pasa por [`useProgrammedMessenger.ts`](src/features/messaging/useProgrammedMessenger.ts) registrando canal, destinatario, mensaje exacto renderizado, URL, `source_context`, rol y `device_id`.
  - **Módulo Admin Editable (`MessagingTemplatesPanel.tsx`):** Nueva pestaña en `/admin` (`Cola & Plantillas`) con sub-vistas *Cola de Envíos Móvil*, *Plantillas Programables* (editor `react-hook-form` + `zod`, inserción de variables `{{...}}`, vista previa en tiempo real y restaurar original) y *Bitácora del Navegador*.

### Recomendaciones y Pruebas de QA
- **Aplicar Migración SQL en PostgreSQL Linveo:** Ejecutar [`supabase/migrations/20261202154346_programmable_messaging_templates_and_logs.sql`](supabase/migrations/20261202154346_programmable_messaging_templates_and_logs.sql) sobre `esmasbarato-postgis` para habilitar las tablas `message_templates`, `outbound_message_logs`, `outbound_message_queue` y el RPC `log_outbound_message_rpc`.
- **Prueba PC → Móvil de Cola:** En `/admin` → *Búsqueda & Prospectos* con *Cola móvil* activo, aprobar 2 comercios del escáner, abrir `/admin` desde el móvil → *Cola & Plantillas* → *Despacho 1 a 1* y validar apertura de `wa.me` y paso a estado `Enviado` + registro en *Bitácora del Navegador*.
- **Verificación de Tests Automatizados:** Suite completa ejecutada en verde (`tsc --noEmit`, `oxlint src` 0 errores, `vitest run` `15` archivos / `51` pruebas y `npm run build` exitoso).

## [0.9.4] - 2026-12-02 (`America/Caracas`, `UTC-4`)

### Changed
- **Bloques de Búsqueda Cuadrados 100m × 100m Sin Solapamiento y Auto-Nombrado (`specs/07-bloques-cuadrados-100x100.spec.md`):**
  - Reemplazo de círculos solapados (`<Circle>`) por cuadrados exactos de **100m × 100m** (`<Rectangle>` en Leaflet, `±50m` desde el centro) en [`src/domain/geo-scanner.ts`](src/domain/geo-scanner.ts), [`services/geo-scanner/orchestrator/src/grid/block-generator.ts`](services/geo-scanner/orchestrator/src/grid/block-generator.ts) y [`src/features/admin/GeoTreeSelector.tsx`](src/features/admin/GeoTreeSelector.tsx).
  - Auto-nombrado de bloques nuevos y existentes a partir de cualquier punto de referencia (`geo_anchors`) ubicado dentro del cuadrado `100m × 100m`.
  - Migración SQL [`supabase/migrations/20261202124500_square_blocks_100x100_and_auto_names.sql`](supabase/migrations/20261202124500_square_blocks_100x100_and_auto_names.sql) ejecutada directamente sobre PostgreSQL Linveo (`336` bloques estandarizados a `100m × 100m` y `12` bloques genéricos auto-nombrados).

## [0.9.3] - 2026-12-02 (`America/Caracas`, `UTC-4`)

### Added
- **SEO Hiperlocal Multi-Dominio, AI-SEO y Redes Sociales (`specs/06-seo-hiperlocal-biblioteca-venezuela-gbp.spec.md`, `src/domain/seo.ts`, `src/components/seo/SeoHead.tsx`):**
  - Páginas hiperlocales rastreables e indexables (`/explorar`, `/estado/:stateSlug`, `/zona/:zoneSlug`, `/zona/:zoneSlug/sector/:sectorSlug` y `/referencia/:anchorSlug`) con `<h1>` único, bloque de respuesta directa (40–60 palabras para AI Overviews, ChatGPT, Perplexity y Gemini), migas de pan y enlaces internos desde el footer (`AiposFooterBanner.tsx`).
  - Datos estructurados Schema.org `@graph` JSON-LD vigentes en 2026 (`Organization`, `WebSite`, `BreadcrumbList`, `Place` y subtipos específicos de `LocalBusiness` con `PostalAddress` VE, `GeoCoordinates`, `OpeningHoursSpecification`, `Offer` y `AggregateRating`).
  - Middleware Edge en Cloudflare Pages ([`functions/_middleware.ts`](functions/_middleware.ts) + [`wrangler.jsonc`](wrangler.jsonc) con `HTMLRewriter` y observabilidad activa) que inyecta en servidor `<title>`, `<meta description>`, `canonical`, etiquetas `geo.*` (`VE-A`..`VE-Z`), Open Graph / WhatsApp / Instagram / X Cards y JSON-LD para vistas previas sociales instantáneas.
  - Recursos de rastreo y descubrimiento IA: [`public/robots.txt`](public/robots.txt), generador automático [`public/sitemap.xml`](public/sitemap.xml) (`616` URLs indexables), endpoint vivo [`functions/sitemap-live.xml.ts`](functions/sitemap-live.xml.ts), [`public/llms.txt`](public/llms.txt), [`public/pricing.md`](public/pricing.md) y [`public/manifest.webmanifest`](public/manifest.webmanifest).
- **Biblioteca Geográfica Precargable de Toda Venezuela (`src/data/venezuela-geo-library/`, `20261202093500_seo_national_geo_library_and_gbp.sql`):**
  - Catálogo modular bajo carga dinámica (`import()`) con las **24 entidades federales**, **48 zonas populares**, **127 sectores**, **255 cuadras comerciales** y **399 puntos de referencia** (`METRO`, `PLAZA`, `MALL`, `RETAIL_CHAIN`, `BANK`, `HOSPITAL`, `UNIVERSITY`, `TERMINAL`, `MARKET`, `PUBLIC_OFFICE`, `LANDMARK`) filtrables de forma combinada por **Estado, Zona, Sector, Cuadra y Tipo de Referencia**.
  - Nueva pestaña en `/admin` → **`SEO & Google Business`** (`SeoAndGbpPanel.tsx`) con precargador nacional/estadal/zonal en 1 clic (`bulk_preload_geo_library_rpc`), ficha oficial única **Google Business Profile `"esmasbarato.com"`** (Área de Servicio: toda Venezuela), exportador CSV oficial de importación masiva y kit de enlaces sociales con UTM.
  - Code-splitting con `React.lazy` en `src/App.tsx` para `/admin`, `/mi-negocio` y `/explorar`.

### Recomendaciones y Pruebas de QA
- **Validación Rich Results & Open Graph Edge:** Probar `https://esmasbarato.com/`, `https://encaracas.esmasbarato.com/`, `https://encatia.esmasbarato.com/`, `/explorar` y `/referencia/estacion-metro-perez-bonalde-catia` en *Google Rich Results Test* y compartiendo enlaces en WhatsApp/Telegram/Facebook verificando tarjeta `summary_large_image` e inyección de `HTMLRewriter`.
- **Google Search Console & Google Business Profile:** Registrar la propiedad de dominio `esmasbarato.com` en Google Search Console, enviar `https://esmasbarato.com/sitemap.xml` y `https://esmasbarato.com/sitemap-live.xml`, e importar/verificar la ficha nacional `esmasbarato.com` en `business.google.com` usando el CSV descargado desde `/admin` → *SEO & Google Business*.

## [0.9.2] - 2026-12-01 (`America/Caracas`, `UTC-4`)

### Added
- **Semilla Geográfica Nacional de Venezuela — 24 Entidades Federales (`scripts/20261201_234100_generate_venezuela_geo_seed.mts`, `supabase/seeds/20261201234100_venezuela_geo_tree_seed.sql`):**
  - Generador determinístico e idempotente (`npm run seed:geo`) y script SQL aplicado en producción (Linveo PostGIS) con los **24 estados/entidades federales**, **48 zonas comerciales populares** (`*.esmasbarato.com`), **127 sectores** con polígonos PostGIS `ST_MakeEnvelope`, **255 bloques/cuadras de 200m** y **388+ lugares de referencia** (`geo_anchors`) tanto a nivel de **sector** (`block_id IS NULL`) como específicos por **cuadra/bloque** (`block_id` asignado).

### Changed & Fixed
- **Puesta en Cero de Comercios en Producción (`Linveo PostGIS + Redis`):** Limpieza integral (`TRUNCATE ... RESTART IDENTITY CASCADE` + `FLUSHDB` en `esmasbarato-redis`) dejando `0` comercios, `0` ofertas y `0` prospectos para iniciar el alta real de negocios desde cero sobre el árbol territorial completo.
- **Pipeline Geo-Scanner Operativo con `gosom/google-maps-scraper` (`gosom-client.ts`, `orchestrator/src/index.ts`):** Implementado polling asíncrono (`max_time: 120s`), parser CSV RFC 4180 completo de atributos Google Business Profile, actualización en vivo de `scan_jobs`/`geo_blocks` y deduplicación en Redis posterior a la persistencia en PostGIS.

### Recomendaciones y Pruebas de QA
- Verificar en `/admin` (`admin@esmasbarato.com`) la navegación fluida del selector en cascada `Estado (24) → Zona (48) → Sector (127) → Cuadra/Bloque (255)` comprobando que al seleccionar un sector o una cuadra se visualizan sus puntos de referencia en Leaflet.
- Confirmar en `https://encatia.esmasbarato.com` que el portal público muestra estado limpio (`0` comercios y `0` ofertas) sin arrastrar datos demo y que el primer escaneo o alta manual pobla el directorio inmediatamente.

## [0.9.1] - 2026-12-01 (`America/Caracas`, `UTC-4`)

### Added
- **Full-Stack Independiente en Linveo + Storage S3 con Garage y Optimización WebP (`specs/05-linveo-fullstack-garage-s3.spec.md`):**
  - Servicio **Garage S3** (`dxflrs/garage:v1.0.1`, [`garage.toml`](infra/esmasbarato-vps/garage/garage.toml)) y microservicio **`services/media-storage/`** (Node 22 + Fastify + `sharp` + `@aws-sdk/client-s3`) que optimiza automáticamente toda imagen a **WebP** (sin EXIF, `<280 KB`) y almacena por directorio S3 (`esmasbarato/`, `portadas/`, `productos/`) expuesto en `https://api.esmasbarato.com/media/*`.
  - Bootstrap SQL [`00_bootstrap_roles_auth.sql`](infra/esmasbarato-vps/init/00_bootstrap_roles_auth.sql) para PostgREST/GoTrue sobre PostgreSQL 17 puro sin Supabase Cloud.
  - Migración [`20261201192500_linveo_fullstack_rls_and_pin_rpcs.sql`](supabase/migrations/20261201192500_linveo_fullstack_rls_and_pin_rpcs.sql) con políticas RLS operativas de chat híbrido, flexibilidad multi-zona en `businesses.sector` y RPCs `SECURITY DEFINER` autenticados por PIN para `/mi-negocio`.
  - Scripts de inicialización [`20261201_192700_init_linveo_stack.sh`](infra/esmasbarato-vps/scripts/20261201_192700_init_linveo_stack.sh) y respaldo nocturno [`20261201_192800_backup_linveo.sh`](infra/esmasbarato-vps/scripts/20261201_192800_backup_linveo.sh).
  - Cliente de subida [`media-upload.ts`](src/data/media-upload.ts) integrado en `ImageUploadField.tsx` y todos los formularios (`portadas`, `productos`, `esmasbarato`), más soporte a `VITE_ESMASBARATO_API_URL` / `VITE_ESMASBARATO_ANON_KEY` y pruebas en `media-upload.test.ts`.
- **Puntos de Referencia Escritos + Pin en Mapa para Cuadras y Sectores (`GeoTreeSelector.tsx`, `20261201190300_geo_anchors_landmark_block.sql`):**
  - Captura y eliminación de referencias personalizadas (`anchor_type = 'LANDMARK'`) con pin interactivo en Leaflet tanto en edición de cuadras (`block_id`) como en sectores, además de zoom con rueda del mouse, pestañas Admin en 2 filas, enlaces Google Maps/Business, badge `Nuevo` limpio y plan mensual por defecto.

### Fixed
- **Incompatibilidad `TEXT` vs `UUID` en [`20261201180630_engagement_leads_owner_socials.sql`](supabase/migrations/20261201180630_engagement_leads_owner_socials.sql):** Corrección de claves foráneas `business_id` a `UUID`, política `UPDATE` en `business_reviews`, columna `device_id` en `business_metric_events` y firma actualizada de `record_business_metric_rpc` / `get_business_metrics_summary_rpc`.

### Recomendaciones y Pruebas de QA
- **Seguridad, RLS y RPCs por PIN (`20261201192500_linveo_fullstack_rls_and_pin_rpcs.sql`):**
  - Verificar en el PostgreSQL 17/PostGIS de Linveo que un cliente con `ANON_JWT` **no puede** mutar directamente `businesses` ni `offers` vía `PATCH/DELETE` en `/rest/v1/*`, y que únicamente los RPCs `SECURITY DEFINER` con verificación de `whatsapp + quick_pin` permiten actualizar vitrina, visibilidad pública y crear ofertas en estado `pending`.
  - Validar en modo producción que `admin_role` autenticado en GoTrue (`/auth/v1/token`) puede moderar ofertas, gestionar `geo_states / zones / geo_sectors / geo_blocks / geo_anchors` y migrar `raw_businesses`, mientras que un visitante anónimo recibe `401/403` en tablas protegidas.
- **Almacenamiento S3 Garage y Optimización WebP (`services/media-storage` + `media-upload.ts`):**
  - Probar subida de imágenes `JPG/PNG/HEIC` de gran tamaño (`> 5 MB`) en los tres directorios (`portadas/`, `productos/`, `esmasbarato/`) verificando doble compresión, eliminación de metadatos EXIF, formato final `image/webp` (`< 280 KB`), respuesta `Cache-Control: public, max-age=31536000, immutable` y fallback seguro a data URL cuando `VITE_MEDIA_UPLOAD_URL` no está configurado.
  - Probar payloads inválidos (archivos no-imagen, MIME falsificado, nombres de carpeta fuera de la lista blanca) confirmando rechazo HTTP `400/415` sin escritura en bucket.
- **Engagement, `device_id` y Conversión Comunitario vs Verificado:**
  - Ejecutar escenarios de regresión en `/` y `/comercio/:slug`: enmascarado inicial del cupón → *Descubrir código* con y sin datos de contacto (verificando persistencia de `device_id` en `visitor_leads`), cálculo Bayesiano de estrellas (`1.0–5.0 ★`), toggle de *Me gusta* sin duplicados por dispositivo (`toggle_business_like_rpc`) y persistencia de *Mi Lista de Favoritos*.
  - Confirmar que un comercio del **Directorio Comunitario** (no verificado) oculta el salto a WhatsApp externo y dirige exclusivamente al buzón interno y a los botones *Verificar comercio* / *Reclamar comercio*.
- **Multi-Tenant por Subdominio y Consola Geo-Scanner (`/admin`):**
  - Validar resolución de contexto en `esmasbarato.com` (selector nacional), `encaracas.esmasbarato.com` (modal de zonas + `<select>` de zonas) y `encatia.esmasbarato.com` (sin modal inicial + `<select>` de sectores).
  - Probar en `/admin` el trazado manual de cerco en Leaflet, creación/eliminación de bloques `200m` y anclas `LANDMARK`, deduplicación espacial (`< 15m` + similitud trigram `> 85%`) y migración en 1 clic a **Sticker QR**.
- **Orden Estricto de Migraciones y Respaldo en Linveo:**
  - Ejecutar `20261201_192700_init_linveo_stack.sh` en una base limpia validando que las 6 migraciones (`20261129193752` hasta `20261201192500`) aplican sin errores tras `00_bootstrap_roles_auth.sql` y el arranque inicial de GoTrue, seguido de una prueba de respaldo y restauración con `20261201_192800_backup_linveo.sh`.
  - Evaluar en la siguiente iteración *code-splitting* adicional del chunk principal `dist/assets/index-*.js` (`645 kB`, gzip `169 kB`) mediante `React.lazy` para rutas `/admin` y `/mi-negocio`.

## [0.9.0] - 2026-12-01 (`America/Caracas`, `UTC-4`)

### Added
- **Engagement Tipo Google Business (`1.0–5.0 ★`), Me Gusta, Favoritos y Leads con `device_id` (`reputation.ts`, `ReviewModal.tsx`, `FavoritesDrawer.tsx`, `CouponRevealModal.tsx`):**
  - Generador persistente de identificador único de dispositivo (`dev_...`) y captura de metadatos permitidos del navegador para asociar cada interacción/lead incluso cuando el visitante omite llenar sus datos.
  - Enlace **"Descubrir código"** en `OfferCard` y detalle de vitrina que enmascara inicialmente el cupón, solicita datos una sola vez (con opción *Omitir y ver código*) y registra leads `coupon_reveal` reflejados en las métricas de `/mi-negocio`.
  - Calculador global Bayesiano ponderado (`1.0 a 5.0 ★`) con barras de distribución `5★..1★`, reseñas verificadas con nombre obligatorio y teléfono opcional, contador de **Me gusta (`👍`)** y directorio personal **"Mi Lista de Favoritos"** accesible desde `Menú enCatia`.
- **Diferenciación Comunitario vs Verificado, Reclamo Universal y Datos de Propietario (`BusinessDetailPage.tsx`, `ShowcaseForm.tsx`, `AiposFooterBanner.tsx`):**
  - Vista restringida para comercios del **Directorio Comunitario** mostrando solo ubicación, teléfono, fecha de inscripción, botón **Verificar comercio**, botón discreto **Reclamar comercio** y **Buzón de chat interno** en plataforma (sin salto a WhatsApp externo).
  - En fichas verificadas: visualización de likes, estrellas con comentarios, fecha de inscripción y **redes sociales con seguidores en formato `+18.400`**, gobernados por interruptores de visibilidad pública configurables por el propietario en `/mi-negocio` junto con sus **Datos del Propietario** (`owner_info`).
  - Botón discreto **Reclamar comercio** presente en todas las tarjetas y vistas de detalle conectado al WhatsApp de soporte oficial; inclusión de **Soporte**, **Términos y Condiciones** y **`ventas@esmasbarato.com`** en el footer global.
  - Migración SQL [`20261201180630_engagement_leads_owner_socials.sql`](supabase/migrations/20261201180630_engagement_leads_owner_socials.sql) con tablas `business_reviews`, `business_likes`, `visitor_leads`, RLS y RPC atómico `toggle_business_like_rpc`.
- **Cerco Geográfico Interactivo en Leaflet y Mejoras de Consola Admin (`ZonesMasterPanel.tsx`, `GeoTreeSelector.tsx`, `GeoScannerPanel.tsx`, `AdminPage.tsx`):**
  - Buscador geográfico de zonas en Venezuela + botón **Mostrar/Contraer mapa** + trazado manual del cerco en **Leaflet** (esquinas arrastrables `NO`/`SE` y modo *Trazar con 2 clics*) que rellena automáticamente los topes Norte, Sur, Este y Oeste.
  - Carrusel de pestañas en `/admin` con desplazamiento horizontal y flechas laterales.
  - Iconos **Editar** y **Eliminar bloque/cuadra** en `GeoTreeSelector.tsx` y filtrado exclusivo de puntos de referencia cercanos pertenecientes al bloque seleccionado.

### Changed & Fixed
- **Fichas más compactas y subtítulos dinámicos de filtro (`HomePage.tsx`, `OfferCard.tsx`, `BusinessCard.tsx`):** Grilla de 4 columnas en escritorio con botón *Chat directo* compacto junto a controles `★ / ♥ / 👍`, paginación únicamente al pie de cada sección, contador de filtrados en la barra de filtros rápidos y subtítulo contextual según el filtro activo (ej. *"Mostrando 2 de 2 talleres verificados enCatia"*).
- **Contención de `<select>`, Contraste Light Mode y Lenguaje Comercial (`GeoTreeSelector.tsx`, `GeoScannerPanel.tsx`, `index.css`):**
  - Encapsulado de `.urban-card`, `.urban-card-sm`, `.urban-btn` y `.flash-stamp` en `@layer components` corrigiendo textos blancos invisibles sobre tarjetas oscuras (`bg-asphalt`) en modo claro.
  - Selectores cerrados con ancho fijo (`min-w-0 truncate`) sin deformar la grilla por nombres largos.
  - Sustitución integral de jerga técnica interna por español comercial claro en toda la interfaz.

## [0.8.0] - 2026-12-01 (`America/Caracas`, `UTC-4`)

### Added
- **Árbol Geográfico Relacional Multi-Tenant (`geo_states → zones → geo_sectors → geo_blocks`):**
  - Migración SQL PostGIS [`20261201095652_geo_scanner_schema.sql`](supabase/migrations/20261201095652_geo_scanner_schema.sql) con `postgis`, `pg_trgm`, `unaccent`, llave foránea `zones.state_id`, bloques híbridos de `200m`, semilla de **10 puntos ancla reales de Catia** (`geo_anchors`), trigger espacial `<300m` (`nearest_anchors` + `landmark_reference`) y RPC `upsert_raw_business_rpc` con deduplicación por `place_id` o `<15m` + similitud trigram `>85%`.
  - Resolución dinámica de subdominios (`resolveTenantContext` en `src/domain/geo-scanner.ts`):
    - `esmasbarato.com` → selector nacional desde `geo_states` + `zones`.
    - `encaracas.esmasbarato.com` → abre modal de zonas de Caracas y convierte el `<select>` del header en selector de **Zonas**.
    - `encatia.esmasbarato.com` → entra directo a la zona sin modal inicial y muestra el `<select>` de **Sectores** en el header, manteniendo *"Más zonas"* en el menú desplegable.
- **Pack Unificado Linveo VPS y Workers Desacoplados (`infra/esmasbarato-vps/`, `services/geo-scanner/`):**
  - Stack Docker Compose aislado de AIPOS (`/opt/esmasbarato-stack/` → `https://api.esmasbarato.com`) con `postgis/postgis:17-3.5-alpine`, `PostgREST`, `GoTrue`, `Redis 7`, `Nginx Gateway` (CORS `*.esmasbarato.com`) y `gosom/google-maps-scraper`.
  - Orquestador `services/geo-scanner/orchestrator/` (Node 22 + TypeScript + BullMQ) con cuadrícula `200m`, extracción Google Business Profile (`is_gbp_claimed`, horarios, fotos, CID) y switch hacia `Google Places API (New)` con tope diario en Redis.
  - Enricher `services/geo-scanner/enricher/` (Python FastAPI + `unclecode/crawl4ai` + `site:instagram.com` + `instaloader` rate-limited con caché Redis de 30 días + diccionario de señales venezolanas `Cashea`, `Krece`, `Pago Móvil`, `Delivery`, `2x1` y Lead Scoring `Tier A/B/C`).
- **Consola "Escáner & Prospectos" en `/admin` (`GeoTreeSelector.tsx`, `GeoScannerPanel.tsx`, `ZonesMasterPanel.tsx`):**
  - Selector jerárquico interactivo `Estado → Zona → Sector → Bloque` con autogeneración de grilla `200m`, creación/edición manual de bloques y vista opcional en mapa Leaflet.
  - Tabla `DataTable` (`@tanstack/react-table`) con filtros por Tier, Estado, keywords (`Cashea`, `Delivery`, `2x1`) y `GBP sin reclamar`, más acción **Migrar a enCatia (1 clic)** conectada directo al generador de **Sticker QR**.
- **Skill de Proyecto y Especificación SDD v2.0:**
  - Incorporación de `.agents/skills/escaner-comercial-venezuela/SKILL.md` y consolidación de `specs/03-geo-scanner-pipeline.spec.md`.

## [0.7.0] - 2026-11-30 (`America/Caracas`, `UTC-4`)

### Added
- **Modal Visor Global de Imagen en Alta Definición (`ImageViewerModal.tsx`, `useAppStore.ts`):**
  - Al hacer clic en cualquier imagen de producto, fachada, galería o imagen previa en `ShowcaseForm`, `ImageUploadField` o `BusinessDetailPage`, se abre un visor modal centrado con fondo oscuro translúcido `backdrop-blur`, botón de cierre, soporte para tecla Escape, enlace a imagen original y pie de título.
- **Grid Deslizable de Tags de 2 Filas y Gestión Global en Admin (`ShowcaseForm.tsx`, `PublishBusinessPage.tsx`, `AdminPage.tsx`):**
  - Selector de tags en un grid de 2 filas con scroll horizontal fluido (`grid-rows-2 auto-cols-max no-scrollbar`).
  - Al ingresar o seleccionar nuevos tags en el registro o vitrina, se añaden automáticamente a los tags globales del hub (`globalTags`).
  - Nueva pestaña **Tags Globales** en `/admin` que permite crear nuevos tags, ver el número de comercios activos que los usan, eliminarlos o restaurar los valores sugeridos por defecto.
- **Configurador de Horario de Atención Semanal en Vitrina (`ShowcaseForm.tsx`):**
  - Panel interactivo para editar el horario de atención por día de la semana (`Lunes` a `Domingo`), con horas de apertura/cierre, opción de marcar días cerrados, y botones rápidos para *"Copiar Lunes a Lun-Vie"* o *"Cerrar/Abrir Domingos"*. Los datos se guardan directamente en el campo `schedule` del comercio.
- **Integración de Logotipos Oficiales de Zonas (`public/brand/logos/`, `DEFAULT_ZONES`):**
  - Incorporación de los logotipos oficiales tipo diana adjuntos por el usuario: `enCatia`, `enChacao`, `enPetare`, `enElValle`, `enMaiquetia` y `enElSilencio`.
- **Rediseño del Botón de Zona y Carrusel Nacional de Estados en Splash (`ZoneWelcomeSplash.tsx`):**
  - Los estados se muestran en un carrusel deslizable horizontal (`overflow-x-auto no-scrollbar`) con Caracas y La Guaira activos y el resto de los estados disponibles para exploración futura.
  - El botón de cada zona muestra únicamente su logotipo oficial en el centro, el badge de comercios (`+100`) en la esquina superior derecha y la etiqueta de estado (`Activa`, `En espera`, `Próximamente`) en la parte inferior.

## [0.6.0] - 2026-11-30 (`America/Caracas`, `UTC-4`)

### Added
- **Arquitectura Hub Multi-Zona por Dominio (`zones`, `ZonesMasterPanel.tsx`, `useAppStore.ts`):**
  - Migración SQL `20261130085000_hub_multizona_v2.sql` con tabla maestra `zones`, cercos geográficos (límites Norte/Sur/Este/Oeste), datos de pago configurables y soporte para múltiples dominios (`encatia.*`, `enelvalle.*`, `enlaguaira.*`, etc.).
  - Nueva pestaña **Maestro de Zonas** en `/admin` para editar estado, dominio, cerco geográfico y datos de pago oficiales de enCatia.
- **Splash de Bienvenida Multi-Zona con "Ubícame" (`ZoneWelcomeSplash.tsx`):**
  - Selector por Ciudad/Estado (**Caracas** y **La Guaira** activos; resto de estados inactivos), grid de zonas con badges `+100`, resaltado automático de la última zona consultada, checkbox *"No mostrar de nuevo"* y aviso de copyright revelado tras unos segundos.
  - Botón **Ubícame** con geolocalización GPS y fallback automático por IP o última ubicación conocida.
  - Opción **"Más zonas"** agregada al menú desplegable de tres líneas.
- **Mapa Interactivo Leaflet con Cerco Geográfico (`ZoneMapPicker.tsx`):**
  - Integración de `leaflet` y `react-leaflet` para fijar ubicación exacta del local dentro del perímetro configurado para la zona.
- **Planes Anuales, Activación Directa y Gracia de 3 Días (`PublishBusinessPage.tsx`):**
  - Planes anuales (**$59/año** Comercio y **$159/año** VIP) con activación directa creando usuario + PIN rápido, datos de pago del Hub y permiso inmediato de publicación por 3 días mientras se aprueba el registro.
- **Productos/Servicios con Imágenes, Edición Inline y Tags (`ShowcaseForm.tsx`, `BusinessDetailPage.tsx`):**
  - Miniaturas de imagen en la lista de productos/servicios y nombre convertible en enlace para editar datos, cambiar imagen o eliminar.
  - Selector de tags de tipo de negocio y opción de sector **"Otro"** con campo manual.
- **Portada Escalable, Otros Locales, Buscador Extendido y Legales (`HomePage.tsx`, `AppShell.tsx`, `TermsPage.tsx`):**
  - Ofertas calientes hasta **20** + *"Ver todas"*; Verificados hasta **50** + *"Ver más"*; nueva sección **Otros Locales (No Verificados)** en badges de membresía paginados de 50 en 50.
  - Buscador global ampliado para localizar productos, servicios y tags; botón flotante **Buscar** hacia `#buscador-encatia`.
  - Nueva pantalla `/terminos` de **Términos y Condiciones** y publicidad resaltada de **AIPOS Express**.

### Changed
- **Carga de Imágenes Dual (`ImageUploadField.tsx`):**
  - Botones separados para **Subir de dispositivo** o **Tomar foto**, eliminando la mención técnica a compresión WebP del título.

## [0.5.5] - 2026-11-30 (`America/Caracas`, `UTC-4`)

### Fixed
- **Fijación Sticky del Header al Hacer Scroll (`AppShell.tsx`, `index.css`):**
  - Se eliminó `overflow-x: hidden` de los contenedores ancestros (`html`, `body`, `#root` y `AppShell`), reemplazándolo por `overflow-x: clip`, ya que en las especificaciones CSS `overflow: hidden` desactiva el contexto de scroll del viewport para `position: sticky`.
  - Ahora el header permanece firmemente visible y fijado en `top: 0` (`sticky top-0 z-40`) con su fondo translúcido `backdrop-blur-sm` al desplazarse verticalmente por toda la aplicación en móvil y escritorio.

## [0.5.4] - 2026-11-30 (`America/Caracas`, `UTC-4`)

### Changed
- **Reordenamiento de Filtros debajo del Header (`HomePage.tsx`):**
  - Se trasladó la sección completa de filtros (Carrusel de Categorías y Filtros Rápidos) directamente debajo del header del portal público para acceso inmediato al entrar al sitio.
  - **Carrusel de Categorías en Móvil:** Las categorías ya no se apilan en 3 filas verticales desordenadas; ahora se despliegan en un carrusel horizontal con desplazamiento táctil fluido (`overflow-x-auto no-scrollbar`), manteniendo botones legibles con `shrink-0`.
  - **Contenedor de Filtros Rápidos:** Ubicado justo debajo del carrusel de categorías con las opciones de disponibilidad inmediata, métodos de pago (Cashea, Pago Móvil), delivery y locales verificados.
  - La sección de *Ofertas Calientes Hoy* y el *Directorio de Comercios y Talleres* se despliegan a continuación, respondiendo de inmediato a los filtros seleccionados.

## [0.5.3] - 2026-11-29 (`America/Caracas`, `UTC-4`)

### Fixed
- **Corrección de Desborde Horizontal y Vacío Lateral en Modo Móvil (`AdminPage.tsx`, `DataTable.tsx`, `AppShell.tsx`, `index.css`):**
  - **Contención de Tablas TanStack (`DataTable.tsx`):** Se blindó la tarjeta de tablas con `w-full max-w-full min-w-0 overflow-hidden` y el contenedor de scroll con `overflow-x-auto min-w-0`, asegurando que las tablas anchas (Comercios, Ofertas y Leads AIPOS) hagan scroll horizontal estrictamente dentro de su tarjeta sin empujar el ancho de la página ni crear vacíos laterales en teléfonos.
  - **Menú de Acciones Inteligente (`RowActionsMenu`):** Detecta si la fila está cerca del final de la tabla para desplegarse hacia arriba (`bottom-full mb-1`), evitando recortes o scroll vertical indeseado.
  - **Barra de Pestañas Móvil:** Se añadió `w-full max-w-full min-w-0 no-scrollbar` al selector de pestañas del Admin y de Mi Negocio para permitir desplazamiento táctil suave sin desbordar el layout.
  - **Blindaje Global de Viewport (`index.css`, `AppShell.tsx`):** Se restringió `html`, `body` y `#root` con `overflow-x: hidden; max-width: 100%`, y `<main>` con `min-w-0 flex-1`, erradicando el zoom-out no deseado y el fondo vacío en dispositivos móviles.

## [0.5.2] - 2026-11-29 (`America/Caracas`, `UTC-4`)

### Added
- **Modo Oscuro Adaptativo al Dispositivo (`useAppStore.ts`):**
  - Detección automática en tiempo real de la preferencia del sistema operativo o navegador (`prefers-color-scheme: dark`).
  - Si el usuario no ha forzado manualmente un tema, la aplicación se adapta al instante al modo claro u oscuro configurado en su teléfono o computadora.
  - Se mantiene la opción de conmutar manualmente en cualquier momento desde el menú.

### Changed
- **Cierre al Hacer Clic Fuera en Desplegables (`AppShell.tsx`):**
  - Implementación de backdrop completo y detector de eventos `pointerdown` global para cerrar automáticamente tanto el menú `MENÚ ENCATIA` como el desplegable de `Notificaciones` al hacer clic o tap en cualquier lugar exterior de la pantalla.
  - Soporte para tecla `Escape` y compatibilidad táctil en dispositivos móviles, tablets y monitores de escritorio.

### Changed
- **Enlaces a Publicación y Vitrina en el Chat (`ChatDrawer.tsx`):**
  - **Título de la Oferta Activa:** Se convirtió en enlace interactivo hacia la publicación del comercio con icono `ExternalLink` (ventana con flecha), subrayado y cambio de color hover.
  - **Nombre del Comercio en Cabecera:** Enlace directo con icono `ExternalLink` y texto guía `"Ver vitrina"` para enviar al usuario a la vitrina del negocio.

## [0.5.0] - 2026-11-29 (`America/Caracas`, `UTC-4`)

### Added
- **Campana de Notificaciones en Navbar (`AppShell.tsx`, `useAppStore.ts`):**
  - Nuevo botón de notificaciones junto al menú de 3 líneas (móvil y escritorio) con contador de no leídas y panel desplegable interactivo.
- **Mis Mensajes en el Menú Desplegable (`MyMessagesDrawer.tsx`, `AppShell.tsx`):**
  - Nueva opción *Mis Mensajes* dentro del menú `MENÚ ENCATIA` con contador de conversaciones activas para retomar cualquier chat directo con locales de Catia.
  - Nuevo método `listVisitorConversations` en `EnCatiaRepository`, `DemoLocalRepository` y `SupabaseRepository`.

### Changed
- **Mejoras de UX en el Chat Directo (`ChatDrawer.tsx`):**
  - **Cabecera clicable:** Hacer clic en el header del chat (nombre/descripción del local) navega directamente a la publicación del comercio (`/comercio/:slug`).
  - **Preguntas predefinidas minimizables:** Botón `X` para contraer las preguntas sugeridas y botón/icono contraído en el header del chat para volver a expandirlas.
  - **Datos de usuario persistentes:** Los campos `Tu nombre *` y `Tu WhatsApp (opcional)` solo se muestran si el usuario no ha registrado sus datos; una vez guardados en `localStorage`, quedan ocultos para dar mayor espacio al chat.
- **Cinta Superior de Modo Semilla:** Restringida exclusivamente a entorno de desarrollo local (`import.meta.env.DEV`) para mantener limpio el encabezado en producción (`encatia.dpana.com.ve`).

## [0.4.0] - 2026-11-29 (`America/Caracas`, `UTC-4`)

### Added
- **Repositorio Oficial en GitHub:**
  - Creación y vinculación del repositorio público [`https://github.com/henryecamposs/encatia`](https://github.com/henryecamposs/encatia) en la rama `main`.
- **Despliegue Continuo en Cloudflare Pages:**
  - Proyecto `encatia` creado en Cloudflare Pages con compilación automática vía GitHub (`npm run build`, output `dist`, Node 22).
  - Configuración de reglas de enrutamiento SPA en [`public/_redirects`](public/_redirects) (`/* /index.html 200`) para navegación y recarga sin error 404.
- **Dominio Personalizado y DNS con SSL:**
  - Registro CNAME proxied en la zona de Cloudflare `dpana.com.ve` apuntando a `encatia.pages.dev`.
  - Certificado SSL/TLS activado y enrutamiento en producción en [`https://encatia.dpana.com.ve`](https://encatia.dpana.com.ve).

## [0.3.0] - 2026-11-29 (`America/Caracas`, `UTC-4`)

### Changed
- **Chat Directo Híbrido (`ChatDrawer.tsx`):**
  - Transformación de las preguntas predefinidas rápidas (`QUICK_PROMPTS`) de carrusel horizontal a filas verticales apiladas de ancho completo, estilo interactivo de Facebook Messenger, permitiendo lectura y pulsación directa sin deslizamiento horizontal.
- **Rediseño del Encabezado Urbano (`AppShell.tsx`, `EnCatiaLogo.tsx`):**
  - **Logotipo Principal en Navbar:** Escala aumentada al doble del tamaño (`variant="navbar"`, `h-16 sm:h-20`), sobresaliendo por encima de la barra con efecto stencil urbano de alto impacto.
  - **Menú de 3 Líneas (Hamburguesa):** Incorporación de botón de menú de 3 líneas con desplegable accesible donde se reubicaron:
    - Selector/conmutador de Modo Oscuro (Asfalto) / Modo Claro (Concreto).
    - Enlaces directos a los portales: *Explorar Catia*, *Mi Negocio (PIN)*, *Admin Campo* y *Publicar mi local*.
    - Acción de reinicio de datos semilla demo.
  - **Eliminación de Elementos Redundantes:** Se eliminó el botón suelto de sol/luna del navbar y la sub-barra inferior fija, despejando la visual y ganando espacio vertical.
- **Optimización Responsive Móvil (`AppShell.tsx`):**
  - Centrado vertical simétrico (`items-center`) de la fila superior móvil (Logo agrandado, botón Publicar y botón de menú de 3 líneas).
  - Centrado vertical de la barra de búsqueda y alineación al píxel exacto (`160.78px`) del pin rojo y del selector desplegable de sector `Todo Catia`.

## [0.2.0] - 2026-11-29 (`America/Caracas`, `UTC-4`)

### Added
- **Expansión de Red Multimarca Hiperlocal (enPetare, enChacao, enElValle, enMaiquetia, enElsilencio):**
  - Generación y estandarización de la familia completa de logotipos de la red dPana en **Modo Light** (`#E3E6EA`) y **Modo Dark** (`#121417`).
  - Implementación del componente React [`LocalNetworkLogo.tsx`](src/components/brand/LocalNetworkLogo.tsx) soportando dos modos arquitectónicos:
    1. `styleMode="mira-on-en"`: Diana táctica rasgada centrada exactamente en el isotipo **`en`** (`#FF5C33`).
    2. `styleMode="mira-centered"`: Mira centrada en el centro geométrico de cada localidad con **`en`** anclado en la 1ra letra.
  - Exportación de componentes alias dedicados: `EnPetareLogo`, `EnChacaoLogo`, `EnElValleLogo`, `EnMaiquetiaLogo`, `EnElSilencioLogo`.
  - Archivos vectoriales SVG independientes de producción guardados en [`public/brand/`](public/brand/).
  - Muestra visual comparativa de alta resolución generada en [`public/brand/logos_red_dpana_light_dark.png`](public/brand/logos_red_dpana_light_dark.png) y catálogo detallado en el artefacto de memoria.

## [0.1.0] - 2026-11-29 (`America/Caracas`, `UTC-4`)

### Added
- **Identidad Visual y Sistema de Diseño Rústico-Urbano (`Light Mode` / `Dark Mode`):**
  - Logotipo oficial **Versión 2** en SVG vectorial (`EnCatiaLogo.tsx`) con mira de líneas rasgadas, `CATIA` condensada con `C` abierta y `en` cursivo `#FF5C33`.
  - Paleta semántica en Tailwind CSS v4 (`--background: #E3E6EA` Concreto Mira / `#121417` Asfalto Nocturno, `--primary: #FF5C33` Naranja dPana, `--accent-flash: #D90429` Rojo Agresivo, `--success: #10B981` Verde Activo).
- **Dominio Puro y Disciplina Horaria Venezuela (`America/Caracas`, `UTC-4`):**
  - Motor determinístico `rankActiveOffers` (`Boost vigente +1000 > VIP +500 > Comercio +200 > Gratis +50`), filtro obligatorio de moderación aprobada y códigos verificables `ENCATIA-XXXX`.
  - Evaluador `isBusinessOpenNow` con soporte para horarios diurnos y turnos nocturnos cruzando medianoche en `UTC-4`.
  - Normalización de teléfonos venezolanos (`584XXXXXXXXX`), generación de slugs únicos sin colisión, generador de PIN rápido y compresión automática de fotos en campo a WebP (`< 300 KB`).
- **Capa Dual Semilla Catia ↔ Supabase:**
  - `DemoLocalRepository` resiliente en `localStorage` con 12 comercios realistas de Catia (cubriendo los 12 sub-sectores oficiales), 8 ofertas (incluyendo cola pendiente de moderación), conversaciones, métricas y leads de AIPOS Express.
  - `SupabaseRepository` + migración SQL completa [`20261129193752_encatia_core_schema.sql`](supabase/migrations/20261129193752_encatia_core_schema.sql) con RLS, triggers de protección de campos admin, Realtime para chat y RPCs atómicos (`verify_merchant_pin_rpc`, `record_business_metric_rpc`, `get_business_metrics_summary_rpc`).
- **3 Portales Funcionales Completos:**
  - **Portal Público (`/` · `/comercio/:slug` · `/publicar`):** Ofertas Calientes con sellos rojos inclinados, filtros por sub-sector de Catia, categoría, `Abierto ahora`, `Pago Móvil`, `Cashea`, `Delivery` y `Verificados`, vitrina sin inventario obligatorio y embudo hacia **AIPOS Express**.
  - **Chat Directo Híbrido (`ChatDrawer.tsx`):** Chat web en vivo contextualizado por oferta + botón directo a WhatsApp con tracking de clics (`whatsapp_click` y `chat_started`).
  - **Panel del Comerciante (`/mi-negocio`):** Acceso rápido por **WhatsApp + PIN numérico**, KPIs reales de 30 días, editor de vitrina/servicios (`react-hook-form` + `zod`), gestor de ofertas sujetas a aprobación manual, bandeja de chat en vivo y solicitud de **AIPOS Express**.
  - **Panel Admin de Campo (`/admin`):** Alta rápida en calle (`< 2 min`) con envío de PIN por WhatsApp en 1 clic, tablas `@tanstack/react-table` con paginación/filtros/menú `MoreVertical` para Comercios, Moderación de Ofertas & Boosts (24h/72h) y Leads AIPOS Express, más generador de **Sticker QR imprimible** Light/Dark.
- **Calidad y Verificación:** Suite de 20 pruebas unitarias y de integración (`Vitest` + Testing Library), `tsc --noEmit`, `oxlint` y `vite build` con code-splitting optimizado para redes móviles.


---
## 🤖 Análisis de la IA: Evolución del Sistema
* **Trazabilidad Arquitectónica**: Las decisiones registradas (ADRs) demuestran una resolución efectiva de problemas de layout y modularización de componentes.
* **Control de Versiones**: El seguimiento con Keep a Changelog asegura transparencia en los despliegues.

---
## 🔗 Referencias Relacionadas
[[000 - 🎯 enCatia - Visión General|🎯 Visión General]]
