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

## 2026-12-03 17:05 (-04:00) - Edición de sectores/cuadras con guías y PIN en diálogo
- Rejillas guía punteadas (500 m zona, 100 m cuadras) solo visuales; autonombrado de sector vía Nominatim; borde ámbar para zona activa; PIN Maestro de eliminación gestionado dentro del diálogo Confirmar Eliminación.

## 2026-12-06 10:20 (-04:00) — Búsqueda Centrada en Coordenada (+50m), Modo Híbrido 2 Fases en GOSOM y Mapa (Spec 16)
- **Eliminación de contaminación por Sector/Zona y rubros cerrados en GOSOM:** Se suprime la concatenación de `sectorSlug` y `zoneLabel` en queries (`orchestrator/src/index.ts`) y se reemplazan los rubros combinados por términos genéricos amplios de descubrimiento (`GENERIC_DISCOVERY_KEYWORDS`) centrados en `(center_lat, center_lng)` con `effectiveRadiusMeters = requestedRadiusMeters + 50m`.
- **Estrategia Híbrida en 2 Fases (`gosom-client.ts`):** Fase 1 (`fast_mode: true`, `zoom` calibrado `15–19`, `depth: 5–6`, `radius = requested + 50m`) + corte Haversine estricto (rechazando `0`/`NaN` y puntos fuera de rango); Fase 2 (`fast_mode: false`) sobre las URLs directas validadas dentro del radio para obtener `is_gbp_claimed`, fotos y reseñas con degradación segura.
- **Unificación de alcances (`block`, `sector`, `zone`) + Mapa + PostGIS:** `computeBoundsRadiusMeters(bounds) + 50m` cuando no hay cuadra seleccionada; deduplicación Redis por alcance/cuadra; mapa `GeoTreeSelector` con círculo límite `+50m` y deduplicación por `id` real; migración `20261206102006_raw_businesses_block_reassignment_and_radius_guard.sql` para reasignar/sanear `block_id` fuera de rango.

## 2026-12-06 11:25 (-04:00) — Optimización VPS Linveo, Redis Multi-DB (`dpana-redis`) y Micro-Caching Nginx (Spec 17)
- **Aislamiento de Recursos sin Interrumpir `AIPOS`:** Se añaden límites estrictos (`cpus`, `mem_limit`, `shm_size`, `pids_limit` y rotación de logs `10m × 3`) en `infra/esmasbarato-vps/docker-compose.override.yml`, dejando `aipos-*` 100% operativo durante horario comercial y documentando el ajuste futuro de `aipos-postgres` (`shared_buffers=4GB → 2GB`) + consolidación de caché para ventana nocturna de mantenimiento.
- **Redis Multi-DB Compartido (`dpana-shared-cache` / `dpana-redis`):** Se mantiene `noeviction` en `esmasbarato-redis` para proteger BullMQ (`DB 0`), se separa la caché de 30 días de `esmasbarato-enricher` hacia `DB 1`, y se expone el alias `dpana-redis` en la red privada `dpana-shared-cache` (`DB 2+` para nuevos proyectos).
- **Nginx Micro-Caching Selectivo en `tmpfs` (`96m`):** Compresión `gzip` y caché de `60s` exclusivamente para `GET/HEAD` en `/rest/v1/rpc/get_public_seo_*` (`X-Cache-Status: MISS → HIT`), garantizando `BYPASS` inmediato para lecturas/mutaciones administrativas.
- **Nota técnica observada en prueba en vivo Fase 2 GOSOM:** En algunos locales sin `google_maps_url` de Fase 1, Google Maps redirigió `?api=1&query=<nombre>&query_place_id=...` hacia homónimos externos, pero el filtro Haversine de Spec 16 descartó esos homónimos (`outOfBoundsRemaining: 0`) preservando los `81` locales válidos de la cuadra; queda anotado como mejora opcional priorizar `?cid=` antes del query textual.
- **Registro en Dokploy Projects:** Se vincula `EsMasBarato (enCatia)` (`esmasbarato_project_01` → `compose` `esmasbarato-stack`, `sourceType: raw`, volúmenes `external: true` sobre `esmasbarato-stack_*` y rutas absolutas `/opt/esmasbarato/...`) dentro de la organización `dPana Soft` para visibilidad y gestión lado a lado con `AIPOS`.

## 2026-12-06 13:31 (-04:00) — Categorías Dinámicas, `metadata` Rica, Reseñas/Aspectos y Multimedia Externa HD (Spec 18)
- **Catálogo Dinámico `business_categories` sin `CHECK` Cerrado:** Se reemplaza `businesses_category_check` por `businesses_category_nonempty_check` y se crea `public.business_categories` con auto-registro desde GOSOM/Google Places (`upsert_business_category_rpc`) y fusión en UI (`getMergedBusinessCategories` + `useBusinessCategories`).
- **Multimedia por Referencia Externa (0 bytes en Linveo):** Todas las fotos y videos extraídos desde GOSOM (`images`, `thumbnail`, `street_view_url`, `Images` de reseñas), parser `!6s...` en URLs de Google Maps, Instagram (`instaloader` sin descarga) y webs (`og:video`/`og:image`) se guardan como referencias CDN externas (escalando sufijos Google a `=w1280-h960-no`) en `photos_urls`/`gallery_urls` y `metadata.media`.
- **Preservación Integral en `businesses`:** `buildBusinessInputFromRaw` y `createBusiness` pueblan `gbp_place_id`, `gbp_review_url`, `google_maps_reviews_url`, `landmark_reference`, horarios parseados en español (`9 a.m.–5:30 p.m.`), reseñas con categorías/aspectos (`review_categories`) y `metadata` completa (`location`, `google_profile`, `attributes`, `reviews_summary`, `media`) con merge seguro en `updateBusiness`.

## 2026-12-06 17:08 (-04:00) — Verificación Comunitaria con `CI-VE` + CAPTCHA por Consulta, WhatsApp `+58 4147462136` y Popups Flotantes (Spec 19)
- **Pre-carga de Ficha Existente en `/publicar?verificar=<slug>`:** Al reclamar/verificar un comercio comunitario, `/publicar` carga la ficha previa y actualiza el registro existente (`verify_business_id`) preservando reseñas, historial y slug.
- **Validación de Cédula `aipos-api` `CI-VE` con Turnstile por Consulta:** `POST /scanner/v1/public/ci-ve` valida el token de Cloudflare Turnstile en cada petición y `TurnstileWidget` ejecuta un reset automático (`resetSignal`) tras cada consulta para impedir reutilización por bots.
- **WhatsApp Oficial `+58 4147462136`:** Consolidado en código, variables de entorno y migración SQL `20261206135444` para todas las verificaciones, plantillas de mensajería y Pago Móvil de zonas.
- **Popups Verdaderamente Flotantes y Barra Fija de Referencias:** `RowActionsMenu` de `DataTable` migrado a React Portal (`document.body`, `fixed z-[9999]`) para escapar contenedores `overflow-hidden`/`overflow-x-auto`, y barra de *Puntos de referencia* fijada con `sticky top-0` ocultando códigos finales como `(LS-C02)`.


## 2026-12-07 21:05 (-04:00) — Subproyecto `brag-marketing/` y Campaña 1 9:16 (Sin Tarjetas Digitales)
- **Posicionamiento de Marca Dual (`esmasbarato.com` + `enCatia`):** Se consolida toda la estrategia publicitaria en `brag-marketing/` enfocada en Dark Mode dominante (`#121417`), logo protagonista (`>= 108px` en cabeceras, `>= 260px` en cierres) y **cero menciones a Tarjetas Digitales**.
- **Pauta Vertical 9:16 sin Espacios Vacíos (`flex: 1`):** Se estandariza el diseño de tarjetas PNG (`1080×1920`) y Reels Hyperframes (`v4`–`v7` y `c1`) con `flex: 1` en tarjetas informativas, tipografía ampliada (`31px–98px`), barra de progreso y subtítulos cinéticos sincronizados con locución neural venezolana (`edge-tts`: `es-VE-SebastianNeural` y `es-VE-PaolaNeural`).
- **Campaña 1 (`c1-campana1-publicar-zonas-qr` + 5 cards PNG):** Cubre publicación paso a paso en `esmasbarato.com/publicar`, sistema Zonas → Sectores → Cuadras (`enCatia`), búsqueda al instante (medicamentos, exámenes médicos, servicios, productos), notificaciones Push por cercanía/cuadra y escaneo QR en vitrina para lista de precios y ofertas sin hacer colas.

## 2026-12-08 14:19 (-04:00) — Rediseño de Filtros Multi-Select, Carga Total de Imágenes/Portada, Detalles Admin, Activación Enriquecida y Escaneo por Rubro (Spec 20)
- **Filtros Multi-Select Sin Scroll (`useAppStore.ts`, `DirectoryFiltersControls.tsx`, `HomePage.tsx`):** `DirectoryFilters` soporta `categories: BusinessCategory[]` y `anchorIds: string[]` manteniendo `category` y `anchorId` sincronizados para retrocompatibilidad; la barra de categorías se limita a 2 filas con modal scrollable `...`, resaltando seleccionados en naranja AIPOS (`bg-primary`) y eliminando cualquier auto-scroll al filtrar.
- **Carga Fiable de Fotos y Selector de Portada (`SmartBusinessImage.tsx`, `CompactBusinessCard.tsx`, `BusinessCard.tsx`, `BusinessDetailPage.tsx`):** Todas las imágenes externas usan `referrerPolicy="no-referrer"` con fallback progresivo en CDN Google, se consolidan fotos de `photos_urls` + `metadata.media.photos` + `google_reviews[*].images` + `street_view_url`, y en `createBusiness` no se fuerza stock genérico cuando no hay fotos reales (mostrando el logo de la zona en tarjetas estándar).
- **Gestión Completa en `/admin` y "Buscar por Cuadra" (`AdminBusinessDetailModal.tsx`, `ProspectDetailActivationModal.tsx`):** Nuevo item `Detalles` editable en la tabla de comercios, y modal de activación en 4 pestañas con características adicionales (`metadata.attributes.extra_features`), selector de portada, iframe de Google Maps (`output=embed`) + ventana auxiliar GBP, reseñas adicionales y creación de ofertas aprobadas al publicar para cualquier plan.
- **Escaneo por Rubro Multi-Categoría + Tags (`ScanByRubroModal.tsx`, `GeoTreeSelector.tsx`, `gosom-client.ts`):** Botón `Escanear por rubro` en la barra territorial enviando `categories` + `extraTags` (`buildRubroSearchKeywords`) al orquestador GOSOM sin contaminar con nombres de sector/zona.

## 2026-12-09 14:06 (-04:00) — Seguridad PIN/RLS (`data_loader` + `/mi-negocio`), Cola de Ofertas por Cuadra y Orden VIP
- **Seguridad en `/publicar` y RLS Unificado (`20261209044000`):** Se desactiva el auto-login tras registrar/verificar un local (`logoutMerchant()`), ocultando el PIN en verificaciones existentes para exigir autenticación en `/mi-negocio`. Se amplía `is_encatia_admin()` para `super_admin` y `data_loader` y se crea `merchant_list_offers_pin_rpc` para listar ofertas `pending` del comerciante.
- **Cola Persistente de Ofertas por Cuadra (`20261209132000`, `push-worker.ts`, `RadarBanner.tsx`, `PushCampaignsPanel.tsx`):** Registro automático de visitas GPS en `device_visited_places` con resolución PostGIS de `block_id`, cola única `(device_id, offer_id)` en `block_offer_delivery_queue` con reglas anti-spam (`07:30–21:00 VET`, máx. `2/día`, cooldown `6h` por comercio), corrección `b.block_id::text` en `match_push_audience_rpc` y entrega dual (Web Push VAPID + campanita/SW in-app).
- **Prioridad VIP y Pulido UI/UX:** Comercios VIP ordenados siempre antes de comercios normales en `HomePage.tsx`, logos zonales con fondo transparente (`h-12`/`h-20`), títulos `text-xl`/`text-2xl`, bloques Compartir/Estadísticas encima de Horario en `BusinessDetailPage.tsx`, filtros completos + alertas en Ofertas `/admin`, pestañas Vitrina/Ofertas en `AdminBusinessDetailModal.tsx` y redacción sutil/amigable en notificaciones y radar de cuadra.

## 2026-12-09 17:45 (-04:00) — Motor Push Dedicado (`services/push-engine`), Contrato Canónico por Dispositivo, Colas 2 Niveles y WebSockets (Spec 21)
- **Descartado Cloudflare Workers Free para el motor de colas/WS:** Los topes gratuitos de Cloudflare (`10,000 ops/día` en Queues con retención 24h, `10 ms` CPU, `5` Crons, DO WebSockets `Low` y `100k req/día`) se agotarían con pings GPS periódicos; se crea el microservicio dedicado **`services/push-engine/`** dentro de `enCatia` en Linveo (Fastify + `@fastify/websocket` + BullMQ en Redis `DB 2` + `pg` directo a PostGIS + `web-push` VAPID) sin consumir cuota de Cloudflare.
- **Identidad Canónica Única + Contrato Push W3C/VAPID:** `device-identity.ts` unifica `canonical_device_id` vía Cookie raíz `.esmasbarato.com` + `IndexedDB` + `localStorage`, y `POST /push/v1/contracts/sign` deduplica/fusiona automáticamente cualquier alias por `sha256(push_endpoint)` (`endpoint_hash`). Solo dispositivos con contrato Push activo entran en `push_delivery_queue` (saneando las filas fantasma `Solo In-App`).
- **Colas 2 Niveles, Favoritos, GPS 3 min y Buzón "No Vistas":** Cola Nivel 1 por Zona (`push-zone-dispatch` con pausa y rate limit) y Nivel 2 por Dispositivo (`push-device-dispatch` con prioridad Favoritos P10 > Cuadra P5, máx. `2/día` por comercio cada `4h`, tope global `6/día`, silencio `21:00–07:30 VET`). GPS programable cada `3 min` por defecto (sin `watchPosition` continuo). Entrega dual por Push nativo del SO (siempre) + WebSocket en primer plano + `ACK` de recepción en `public/sw.js` + buzón persistente `device_notifications` + Centro de Monitoreo en vivo en `/admin` (`PushMonitoringCenter.tsx`).

## 2026-12-14 15:43 (-04:00) — Web Push PWA Confiable (Abierto/Cerrado), Hardening de Colas y Despliegue Vivo Linveo (Spec 22)
- **Foco 100% PWA (W3C Web Push VAPID sobre FCM/APNs/WNS) sin App Android nativa por ahora:** Se consolida un único canal de producción `esmasbarato-push-engine` (apagando el worker legacy en `esmasbarato-orchestrator` con `ENABLE_LEGACY_PUSH_WORKER=false`) y se despliega en Linveo con migraciones `20261209172401` y `20261214153246`.
- **Suscripción 1-Clic Real sin Falsos Positivos (`sw-register.ts`, `user-analytics.ts`, `RadarBanner.tsx`, `sw.js`):** Registro inmediato del Service Worker (`ensureServiceWorkerReady` + `SKIP_WAITING`), invocación de `Notification.requestPermission()` antes de cualquier `await` para preservar el gesto de usuario en PC, sincronización de clave VAPID directo desde `GET /push/v1/config`, reintento limpio ante suscripciones corruptas/obsoletas, listener `pushsubscriptionchange`, revocación real `POST /push/v1/contracts/revoke`, feedback de error visible en `RadarBanner` y `AppShell`, y eliminación del selector de minutos GPS en la UI pública (solicitando activar GPS al abrir la app solo si no está activo).
- **Colas Endurecidas + Audiencia `zone_subscriber` + Desbloqueo al Leer (`queues.ts`, `routes.ts`, `20261214183800`):** Sweeper atómico `FOR UPDATE SKIP LOCKED` con recuperación de `processing` colgados, backoff exponencial (`attempts: 3`), `{ TTL: 86400, urgency: 'high' }`, fan-out a todos los contratos activos del dispositivo canónico, JWT Admin en `/events/offer-approved`, soporte para suscriptores de zona (`P3`), liberación automática de la siguiente oferta pendiente en `POST /push/v1/ack/read` cuando el cliente ya vio las notificaciones previas (`v_biz_unread = 0` / `v_global_unread = 0`), y lenguaje 100% comercial sin tecnicismos al cliente.

## 2026-12-14 23:59 (-04:00) — Saneamiento Total de Códigos Internos Geo en Frontend/SEO/DB + Respaldo Sin Teléfono Público
- **Saneamiento integral de códigos de sistema (`stripSystemGeoCodes` + migración `20261214235447`):** Los códigos internos de anclas y cuadras (`(GN-C01)`, `(GN-C02)`, `(AOA-C02)`, `[PB-C01]`, `PS-M04 · `, `Cuadra EC-R14-C03 · `) se eliminan de todas las vistas públicas, tarjetas, migas de pan, pie de página, SEO/JSON-LD, Edge SSR (`functions/_middleware.ts`), repositorios de escritura y base de datos (`geo_anchors.name`, `geo_blocks.label`, `businesses.landmark_reference`, `businesses.metadata.location.nearest_anchors`, `raw_businesses.landmark_reference`, colas push), conservando intacta la columna interna `geo_blocks.code` para el escáner en `/admin`.
- **Fallback limpio para locales comunitarios sin teléfono (`BusinessDetailPage.tsx`, `CompactBusinessCard.tsx`):** Cuando `whatsapp_phone` tiene menos de 7 dígitos, se evita renderizar enlaces `tel:` rotos (`📞 +`) mostrando el texto informativo *Sin teléfono público · Consultar en el local o dejar consulta en buzón* (detalle) y *Por verificar* (tarjeta compacta).

## 2026-12-17 20:20 (-04:00) — Buscador de Zonas, Validación Anti-Duplicados y Área Seleccionable en Dividir Cuadras (Spec 25)
- **Buscador y anti-duplicados de Zonas (`filterZonesByQuery`, `findDuplicateZone`):** Centralizados en `src/domain/geo-scanner.ts` y conectados en `ZonesMasterPanel.tsx` + `upsertZone` (`supabase-repository.ts` y `demo-repository.ts`) para buscar por nombre, descripción, dominio, ciudad/estado, sectores y disponibilidad, e impedir duplicados ignorando tildes, mayúsculas y prefijo `en`.
- **Área configurable al dividir en cuadras (`generateSectorGridBlocks` + `GeoTreeSelector.tsx`):** Se habilita `stepMeters` (`100`, `150`, `200`, `250`, `300`, `500` metros; rango seguro `50–1000m`) con previsualización en vivo en Leaflet dentro del modal **Dividir en cuadras**.

## 2026-12-17 20:32 (-04:00) — Exportador de Listas de Negocios por Zona, Sector y Cuadra en PDF y CSV (Spec 26)
- **Generación Client-Side Desacoplada (`business-export.ts` + `jspdf` / `jspdf-autotable`):** Se implementa descarga directa de CSV UTF-8 BOM y PDF horizontal (`landscape`) con carga dinámica (`import('jspdf')`, `import('jspdf-autotable')`) para no penalizar el bundle inicial del portal público, limpiando referencias mediante `stripSystemGeoCodes`.
- **Botones al Final de la Lista Filtrada (`DataTable.tsx` + `AdminPage.tsx` + `GeoScannerPanel.tsx`):** `DataTable` recibe `renderFooterActions(filteredRows)` y expone **Exportar CSV** y **Exportar PDF** al pie de la lista filtrada tanto en `/admin` → **Comercios** (con filtros en cascada por Zona, Sector y Cuadra) como en **Búsqueda & Prospectos**.

## 2026-12-17 20:45 (-04:00) — Archivo Automático de Notificaciones Vistas (+7 Días) (Spec 27)
- **Trazabilidad `readAt` + Partición por Antigüedad (`useAppStore.ts`, `AppShell.tsx`):** Las notificaciones leídas (`read === true`) con más de 7 días desde `readAt` (o `createdAt` como respaldo) pasan automáticamente al bloque colapsable **`Archivadas (N) · +7 días vistas`**, contraído por defecto; las no leídas y vistas hace menos de 7 días permanecen arriba.


---

## 📄 CHANGELOG.md Completo
# Changelog — `enCatia` / Hub `esmasbarato.com`

Todos los cambios notables de este proyecto se documentan aquí en formato incremental (Keep a Changelog).

## [0.9.28] - 2026-12-17 (`America/Caracas`, `UTC-4`)

### Añadido
- **Archivo Automático de Notificaciones Vistas (+7 Días) ([`specs/27-archivo-automatico-notificaciones-7d.spec.md`](specs/27-archivo-automatico-notificaciones-7d.spec.md)):**
  - Trazabilidad `readAt` en [`useAppStore.ts`](src/store/useAppStore.ts) (`syncServerInboxNotifications`, `markNotificationRead`, `markAllNotificationsRead`) y helper puro `partitionNotificationsByArchiveAge` (`NOTIFICATION_ARCHIVE_AFTER_MS = 7 días`).
  - En el popover de la campanita ([`AppShell.tsx`](src/components/layout/AppShell.tsx)), las notificaciones vistas hace más de 7 días se contraen automáticamente dentro de un desplegable **`Archivadas (N) · +7 días vistas`** (contraído por defecto), manteniendo visibles arriba las notificaciones no leídas y recientes.

## [0.9.27] - 2026-12-17 (`America/Caracas`, `UTC-4`)

### Añadido
- **Exportador de Listas de Negocios por Zona, Sector y Cuadra en PDF y CSV ([`specs/26-exportador-negocios-pdf-csv.spec.md`](specs/26-exportador-negocios-pdf-csv.spec.md)):**
  - Nuevo módulo [`business-export.ts`](src/domain/business-export.ts) con generación CSV UTF-8 BOM (`buildBusinessesCsv` / `downloadBusinessesCsv`) y PDF horizontal paginado (`exportBusinessesPdf`) usando `jspdf` + `jspdf-autotable` mediante carga dinámica (`import()`) sin afectar el bundle público.
  - Nuevo prop `renderFooterActions` en [`DataTable.tsx`](src/components/ui/DataTable.tsx) que ubica los botones **Exportar CSV** y **Exportar PDF** al final de la lista filtrada activa.
  - Integrado en `/admin` → **Comercios** ([`AdminPage.tsx`](src/features/admin/AdminPage.tsx), sumando filtros en cascada por **Zona**, **Sector** y **Cuadra**) y en `/admin` → **Búsqueda & Prospectos** ([`GeoScannerPanel.tsx`](src/features/admin/GeoScannerPanel.tsx)).

## [0.9.26] - 2026-12-17 (`America/Caracas`, `UTC-4`)

### Añadido
- **Buscador de Zonas Comerciales + Validación de Nombre Duplicado + Área Seleccionable en Dividir Cuadras ([`specs/25-buscador-zonas-y-validacion-duplicados.spec.md`](specs/25-buscador-zonas-y-validacion-duplicados.spec.md)):**
  - **Buscador Multifactor en [`ZonesMasterPanel.tsx`](src/features/admin/ZonesMasterPanel.tsx) (`filterZonesByQuery` en [`geo-scanner.ts`](src/domain/geo-scanner.ts)):** Permite filtrar en vivo las zonas creadas por nombre (`name`, `short_name`), dominio/subdominio, descripción (`seo_description`), palabras clave, ciudad, estado, sectores asociados y disponibilidad (`activa`, `en espera`, `inactiva`), en conjunto con el filtro de Estado y botón rápido para limpiar (`X`).
  - **Validación de Nombre Duplicado (`findDuplicateZone`):** Bloquea en tiempo real desde [`ZonesMasterPanel.tsx`](src/features/admin/ZonesMasterPanel.tsx) y de forma defensiva en `upsertZone` ([`supabase-repository.ts`](src/data/supabase-repository.ts), [`demo-repository.ts`](src/data/demo-repository.ts)) la creación de una zona cuyo nombre normalizado (`short_name`, `name` con/sin prefijo `en`, o `slug`) ya exista en otro registro.
  - **Área Configurable al Dividir en Cuadras ([`GeoTreeSelector.tsx`](src/features/admin/GeoTreeSelector.tsx), [`geo-scanner.ts`](src/domain/geo-scanner.ts)):** `generateSectorGridBlocks` respeta ahora el parámetro `stepMeters` (`50m` a `1000m`), y el modal **Dividir en cuadras** incorpora selector rápido de área (`100m × 100m`, `150m × 150m`, `200m × 200m`, `250m × 250m`, `300m × 300m`, `500m × 500m`) con recálculo inmediato de la cuadrícula en el mapa.

## [0.9.25] - 2026-12-15 (`America/Caracas`, `UTC-4`)

### Añadido
- **Canal de Envío Saliente por `botdpanasoft` (`specs/24-botdpanasoft-outbound-channel.spec.md`):**
  - Nuevo proxy Edge seguro [`functions/api/bot-send.ts`](functions/api/bot-send.ts) (`GET /api/bot-send?action=status` y `POST /api/bot-send`) conectado a `botdpanasoft` con secreto `BOTDPANASOFT_API_KEY` en Cloudflare Pages (nunca expuesto en navegador).
  - Switch global **`Canal: Bot dPanaSoft (API)` vs `WhatsApp Web`** en [`MessagingTemplatesPanel.tsx`](src/features/admin/MessagingTemplatesPanel.tsx) (con contador diario anti-ban en vivo) y [`GeoScannerPanel.tsx`](src/features/admin/GeoScannerPanel.tsx), más botón rápido por mensaje en la Cola de Envíos y banner de respaldo en 1 clic hacia `wa.me` cuando Meta exige plantilla fuera de ventana 24h.
  - Estado persistido `outboundDeliveryChannel` en [`useAppStore.ts`](src/store/useAppStore.ts) y soporte integrado en [`useProgrammedMessenger.ts`](src/features/messaging/useProgrammedMessenger.ts), registrando cada envío en AIPosts CRM bajo la etiqueta de sistema `esmasbarato`.

### Verificación QA
- `tsc --noEmit` (`0` errores), `npm run build` en verde (`12.89s`) y `vitest run src/features/admin/__tests__/MessagingTemplatesPanel.test.tsx` (`3/3` pruebas en verde).

## [0.9.24] - 2026-12-15 (`America/Caracas`, `UTC-4`)

### Corregido y Optimizado
- **Eliminación Total de Códigos Internos Geo en Frontend, SEO, Edge SSR y Base de Datos ([`geo-scanner.ts`](src/domain/geo-scanner.ts), [`20261214235447_strip_system_geo_codes_public_texts.sql`](supabase/migrations/20261214235447_strip_system_geo_codes_public_texts.sql)):**
  - Nuevo helper `stripSystemGeoCodes()` en [`geo-scanner.ts`](src/domain/geo-scanner.ts) que elimina cualquier código interno (`(GN-C01)`, `(GN-C02)`, `(AOA-C02)`, `[PB-C01]`, `PS-M04 · `, `Cuadra EC-R14-C03 · `) de `computeNearestAnchorsLocal`, `formatHumanAddress`, `buildLandmarkReferenceFromAnchors` y `buildBusinessInputFromRaw`.
  - Aplicado en toda la interfaz pública y metadatos: [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx), [`BusinessCard.tsx`](src/features/directory/BusinessCard.tsx), [`CompactBusinessCard.tsx`](src/features/directory/CompactBusinessCard.tsx), [`FavoritesDrawer.tsx`](src/features/directory/FavoritesDrawer.tsx), [`AiposFooterBanner.tsx`](src/components/layout/AiposFooterBanner.tsx), [`ExploreVenezuelaPage.tsx`](src/features/directory/ExploreVenezuelaPage.tsx) (migas de pan, tarjetas de cuadra sin `blk.code`, selector de cuadras y referencias), [`HomePage.tsx`](src/features/directory/HomePage.tsx), [`ZoneMapPicker.tsx`](src/components/ui/ZoneMapPicker.tsx), [`seo.ts`](src/domain/seo.ts), [`_middleware.ts`](functions/_middleware.ts) (`stripSystemGeoCodesEdge`) y [`supabase-repository.ts`](src/data/supabase-repository.ts).
  - Migración [`20261214235447_strip_system_geo_codes_public_texts.sql`](supabase/migrations/20261214235447_strip_system_geo_codes_public_texts.sql) aplicada en vivo en PostgreSQL Linveo (`244` anclas, `1277` bloques, `169` comercios y `563` prospectos saneados; `0` residuos), manteniendo intacta la columna interna `geo_blocks.code`.
- **Fallback Limpio Cuando un Comercio Comunitario No Tiene Teléfono ([`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx), [`CompactBusinessCard.tsx`](src/features/directory/CompactBusinessCard.tsx)):**
  - Evita mostrar enlaces `tel:` vacíos (`📞 +`) cuando `whatsapp_phone` tiene menos de 7 dígitos, mostrando *Sin teléfono público · Consultar en el local o dejar consulta en buzón* (detalle) y *Por verificar* (tarjeta compacta).

## [0.9.23] - 2026-12-14 (`America/Caracas`, `UTC-4`)

### Añadido
- **Imagen de Ofertas en Vitrina + Publicación Masiva de Prospectos Listos por Cuadra/Sector ([`specs/23-imagen-en-ofertas-y-publicacion-masiva-prospectos.spec.md`](specs/23-imagen-en-ofertas-y-publicacion-masiva-prospectos.spec.md)):**
  - **Miniatura en Tarjetas de Ofertas ([`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx)):** Cada tarjeta en *OFERTAS ACTIVAS HOY* muestra la imagen de la oferta (`offer.image_url`, con respaldo en `business.cover_image_url`) y permite ampliarla en `ImageViewerModal` al hacer clic.
  - **Botón `Publicar todos los listos (N)` ([`GeoScannerPanel.tsx`](src/features/admin/GeoScannerPanel.tsx), [`types.ts`](src/domain/types.ts), [`supabase-repository.ts`](src/data/supabase-repository.ts), [`demo-repository.ts`](src/data/demo-repository.ts)):** Publica en 1 clic todos los prospectos en estado `Listo` (`ENRICHED`) de la cuadra o sector filtrado, mostrando confirmación y progreso en vivo (`Publicando i/N...`). Incluye `allowWithoutPhone: true` para publicar también locales sin WhatsApp registrado como fichas comunitarias reclamables.

### Modificado y Corregido
- **Cards de Estadísticas Compactas en Vitrina ([`BusinessStatsCards.tsx`](src/components/ui/BusinessStatsCards.tsx)):** Optimizado el grid en modo `compact` a 2 columnas (`grid-cols-2`, `p-2.5`, `text-[11px]` + `text-lg`) para evitar recortes en los títulos (*Códigos descubiertos*, *Vistas (30d)*) y superposición de iconos.
- **Emoticones Limpios en Plantillas WhatsApp ([`message-templates.ts`](src/domain/message-templates.ts)):** Reemplazo de selector de variación (`🎟️` → `🎫`) y sanitización de `\uFFFD` / `\uFE0F` en `interpolateTemplateText()` para eliminar símbolos `` en el puente de WhatsApp Desktop.

### Recomendaciones y Pruebas de QA
- **Compuerta Técnica Ejecutada (`2026-12-14 22:13 -04:00`):** `oxlint src functions` (`0` errores en `129` archivos), `tsc --noEmit` (`0` errores), `vitest run` (**`23` archivos / `94` pruebas en verde**, incluyendo prueba de publicación masiva `allowWithoutPhone` en [`demo-repository.test.ts`](src/data/__tests__/demo-repository.test.ts)) y `npm run build` (`8.85s`).
- **Escenarios QA Posdespliegue:** En `/admin` → **Búsqueda & Prospectos**, seleccionar una cuadra/sector con locales en estado `Listo`, pulsar `Publicar todos los listos (N)` y confirmar que pasan a `Publicado` y aparecen en el directorio público; en `/comercio/:slug`, verificar que las ofertas activas muestran su foto y amplían en el visor.

## [0.9.22] - 2026-12-14 (`America/Caracas`, `UTC-4`)

### Añadido
- **Hardening Integral de Web Push PWA (Navegador Abierto o Cerrado), Audiencia por Zona sin GPS y Despliegue Vivo de `esmasbarato-push-engine` ([`specs/22-pwa-web-push-confiable-y-colas-hardening.spec.md`](specs/22-pwa-web-push-confiable-y-colas-hardening.spec.md)):**
  - **Migración SQL ([`20261214153246_push_zone_subscriber_source.sql`](supabase/migrations/20261214153246_push_zone_subscriber_source.sql)):** Habilita `source = 'zone_subscriber'` en `public.push_delivery_queue` para que usuarios que solo aceptaron notificaciones en la PWA (sin GPS ni favoritos) reciban ofertas aprobadas de su zona, e índice parcial `idx_push_delivery_queue_sweeper_due` para barrido atómico.
  - **Revocación Real de Contrato y Diagnóstico VAPID ([`routes.ts`](services/push-engine/src/routes.ts), [`push-client.ts`](src/domain/push-client.ts), [`PushMonitoringCenter.tsx`](src/features/admin/PushMonitoringCenter.tsx)):** Nuevo endpoint `POST /push/v1/contracts/revoke` conectado al botón *Pausar* de la campanita, exposición de `vapid_configured` en `GET /health`, `GET /push/v1/config` y `GET /push/v1/admin/monitor`, y banner de alerta en `/admin` si faltan llaves VAPID en el servidor.
  - **Auto-renovación de Suscripciones en Segundo Plano ([`public/sw.js`](public/sw.js)):** Listener `pushsubscriptionchange` que re-suscribe automáticamente con la clave VAPID vigente, lee `canonical_device_id` desde `IndexedDB` (`esmb_push_idb`) y re-firma el contrato en `/push/v1/contracts/sign`.

### Modificado y Corregido
- **Colas BullMQ a Prueba de Duplicados, Reinicios y Fallos Transitorios ([`queues.ts`](services/push-engine/src/queues.ts), [`index.ts`](services/geo-scanner/orchestrator/src/index.ts), [`docker-compose.yml`](infra/esmasbarato-vps/docker-compose.yml)):**
  - Barrido `sweepDueQueueItems()` atómico con `FOR UPDATE SKIP LOCKED`, recuperación automática de trabajos huérfanos en `processing` (`> 5 min`), `jobId` determinístico sin `Date.now()`, y reintentos con backoff exponencial (`attempts: 3`) en BullMQ para fallos transitorios de red/`5xx`.
  - Despacho Web Push con `{ TTL: 86400, urgency: 'high' }` y **fan-out a todos los contratos activos** del `canonical_device_id` (multi-subdominio/navegador) en lugar de `LIMIT 1`, expirando individualmente solo endpoints `404`/`410`.
  - Protección JWT Admin obligatoria en `POST /push/v1/events/offer-approved` (pasando `Authorization: Bearer` desde [`queries.ts`](src/data/queries.ts)) y ampliación de audiencia a 3 niveles (`favorite_business` P10 > `offer_approved` P5 > `zone_subscriber` P3).
  - Desactivación por defecto del worker Push legacy en `esmasbarato-orchestrator` (`ENABLE_LEGACY_PUSH_WORKER=false`) eliminando competencia con `esmasbarato-push-engine`.
- **Suscripción 1-Clic Honesta sin Falsos Positivos ([`sw-register.ts`](src/sw-register.ts), [`user-analytics.ts`](src/domain/user-analytics.ts), [`AppShell.tsx`](src/components/layout/AppShell.tsx), [`RadarBanner.tsx`](src/features/radar/RadarBanner.tsx), [`public/sw.js`](public/sw.js)):**
  - Registro inmediato del Service Worker con `ensureServiceWorkerReady(8000)` (forzando `SKIP_WAITING` si hay SW en espera), invocación síncrona de `Notification.requestPermission()` antes de cualquier `await` para preservar el gesto de clic en PC, resolución prioritaria de la llave VAPID desde `GET /push/v1/config`, rotación/reintento limpio ante `applicationServerKey` obsoleta o suscripción corrupta, detección explícita de iOS fuera de PWA (`ios_pwa_required`), mensaje diagnóstico claro en `RadarBanner` y `AppShell` (incluyendo modo incógnito / Brave), vibración + URL absoluta en `notificationclick`.
  - **UX Limpia del Radar GPS (`RadarBanner.tsx`):** Eliminado el selector `GPS cada X min` y el texto `(cada X min)` de la interfaz pública (el intervalo sigue gestionándose internamente desde `/admin`); al abrir la app o volver a primer plano verifica siempre si el GPS y las notificaciones Push están activos, pide activar el que falte en 1 clic, y **oculta por completo la barra radar** cuando ambos están activos operando silenciosamente en segundo plano.
  - **Saneamiento UUID y Auth Admin en `push-engine` ([`routes.ts`](services/push-engine/src/routes.ts), [`rules.ts`](services/push-engine/src/rules.ts), [`push-client.ts`](src/domain/push-client.ts)):** Filtrado tolerante de `favorites` y `merchant_business_id` para impedir `Invalid uuid` al firmar contratos Push; y corrección de `verifyAdminAccess()` para validar `user_metadata.admin_role` / `app_metadata.admin_role` y `public.profiles` (en lugar de la tabla inexistente `public.admin_users`) eliminando el `500 Internal Server Error` en `/admin` → **Monitoreo & Push**.
  - **Desbloqueo Automático al Leer Ofertas + Textos 100% Comerciales ([`20261214183800_push_rules_unlock_on_read.sql`](supabase/migrations/20261214183800_push_rules_unlock_on_read.sql), [`routes.ts`](services/push-engine/src/routes.ts), [`PushMonitoringCenter.tsx`](src/features/admin/PushMonitoringCenter.tsx), [`user-analytics.ts`](src/domain/user-analytics.ts), [`AppShell.tsx`](src/components/layout/AppShell.tsx), [`RadarBanner.tsx`](src/features/radar/RadarBanner.tsx)):**
    - Regla actualizada en `evaluate_push_device_rules`: las ofertas aprobadas entran en cola; si el cliente ya vio (`status = 'read'`) las notificaciones enviadas de un comercio o las del día (`v_biz_unread = 0` / `v_global_unread = 0`), `POST /push/v1/ack/read` libera y encola automáticamente la siguiente oferta pendiente de su cola (`deferred_business_cooldown`, `deferred_business_cap`, `deferred_daily_cap`).
    - Eliminada toda jerga técnica visible al cliente (`Push Engine`, `VAPID`, `WebSocket`, `Contrato canónico`), indicando siempre zona y local de forma amigable.
  - **Cero Pantalla SSR en Usuarios y Protección MIME en Chunks ([`functions/_middleware.ts`](functions/_middleware.ts), [`index.html`](index.html), [`public/sw.js`](public/sw.js)):** Inyección de `ssrBodyHtml` en `div#root` restringida a crawlers/bots (`Googlebot`, `WhatsApp`, `GPTBot`, etc.) preservando `<head>` SEO completo para todos; respuesta `404 text/plain` + `Cache-Control: no-store` para `/assets/*` obsoletos (evitando el error `MIME type of "text/html"`), `Cache-Control: no-cache, no-store, must-revalidate` en HTML y autorecuperación en `index.html`/`sw.js`.

### Recomendaciones y Pruebas de QA
- **Compuerta Técnica Ejecutada (`2026-12-14 15:39 -04:00`):** `services/push-engine` (`tsc --noEmit` + `tsc`, `0` errores), `services/geo-scanner/orchestrator` (`tsc --noEmit`, `0` errores), `oxlint src functions` (`0` advertencias, `0` errores en `129` archivos), `tsc --noEmit` raíz (`0` errores), `vitest run` (**`23` archivos / `93` pruebas en verde**, incluyendo rotación VAPID y fallo honesto en [`push-identity-and-inbox.test.ts`](src/domain/__tests__/push-identity-and-inbox.test.ts)) y `npm run build` (`6.58s`, `623` URLs base).
- **Verificación en Vivo VPS Linveo (`2026-12-14 15:42 -04:00`):** Aplicadas migraciones `20261209172401` (`7` dispositivos reales + `7` contratos activos migrados, `110` filas fantasma *Solo In-App* eliminadas) y `20261214153246`; levantado `esmasbarato-push-engine` (`vapidConfigured: true`), recreado `esmasbarato-orchestrator` (worker legacy desactivado), recargado `esmasbarato-gateway` (`nginx -t` OK) sin tocar `AIPOS` (`200 OK`); verificados `GET https://api.esmasbarato.com/push/v1/config` (`200`, `vapid_configured: true`, CORS OK), `POST /push/v1/events/offer-approved` sin JWT (`401`), y handshake `wss://api.esmasbarato.com/push/v1/ws` (`client.hello`).
- **Escenarios QA Posdespliegue (PC y Móvil PWA):**
  1. Abrir `https://encatia.esmasbarato.com` en Chrome/Edge (PC) y Chrome (Android), aceptar notificaciones en 1 clic y confirmar que aparece el dispositivo con contrato `active` en `/admin` → **Monitoreo & Push**.
  2. **Cerrar completamente la pestaña/navegador** y disparar **Enviar notificación manual** o **Probar Push en este dispositivo** desde `/admin`: validar llegada de alerta nativa en el SO, transición automática `En cola → Enviada → Recibida (ACK) → Vista en App` y navegación al hacer clic.
  3. Aprobar una oferta nueva en `/admin` y comprobar que le llega a dispositivos que solo aceptaron notificaciones (`source = 'zone_subscriber'`) respetando `2/día` comercio, `4h` espaciado, `6/día` global y horario silencioso `21:00–07:30 VET`.
  4. Pulsar **Pausar** en la campanita y confirmar en `/admin` que el contrato pasa a `revoked` y deja de recibir envíos hasta volver a activar.
  5. En iPhone (Safari sin instalar como PWA), pulsar activar notificaciones y verificar que muestra la instrucción clara de *Compartir → Agregar a pantalla de inicio* en lugar de un falso positivo.

## [0.9.21] - 2026-12-09 (`America/Caracas`, `UTC-4`)

### Añadido y Refactorizado
- **Sistema Profesional de Mensajería Push (`Spec 21`: Contratos Canónicos, Colas 2 Niveles por Zona/Dispositivo, WebSockets y Centro de Monitoreo) ([`specs/21-sistema-push-contratos-colas-zonas-websocket-y-monitoreo.spec.md`](specs/21-sistema-push-contratos-colas-zonas-websocket-y-monitoreo.spec.md)):**
  - **Nuevo Microservicio Backend `services/push-engine/` (VPS Linveo, 0% consumo Cloudflare Free):** Servicio independiente Node 22 + Fastify + `@fastify/websocket` + BullMQ (`esmasbarato-redis` DB 2) + `pg` directo a PostGIS + `web-push` VAPID, integrado en [`docker-compose.yml`](infra/esmasbarato-vps/docker-compose.yml), [`docker-compose.override.yml`](infra/esmasbarato-vps/docker-compose.override.yml) y [`nginx/default.conf`](infra/esmasbarato-vps/nginx/default.conf) (`/push/v1/*` y `wss://api.esmasbarato.com/push/v1/ws`).
  - **Migración SQL ([`20261209172401_push_engine_canonical_queues_and_inbox.sql`](supabase/migrations/20261209172401_push_engine_canonical_queues_and_inbox.sql)):** Tablas `push_engine_settings`, `push_devices`, `device_push_contracts` (deduplicado por `endpoint_hash` SHA-256), `device_favorites`, `push_zone_queue_state`, `push_delivery_queue` y `device_notifications` (buzón persistente "no vistas"), más helpers `resolve_geo_block_from_coords` y `evaluate_push_device_rules` (`2/día` por comercio con `4h` de espaciado, tope global configurable `6/día`, horario silencioso `21:00–07:30 VET`), migración de suscripciones VAPID activas y limpieza de filas fantasma `Solo In-App`.
  - **Identidad Canónica Unificada y Service Worker ([`device-identity.ts`](src/domain/device-identity.ts), [`reputation.ts`](src/domain/reputation.ts), [`push-client.ts`](src/domain/push-client.ts), [`user-analytics.ts`](src/domain/user-analytics.ts), [`public/sw.js`](public/sw.js)):** Sincronización de `canonical_device_id` entre Cookie raíz `.esmasbarato.com`, `IndexedDB` (`esmb_push_idb`) y `localStorage`, fusión automática en servidor por `endpoint_hash`, firma de contrato Push al aceptar notificaciones, `ACK` automático de recepción desde `sw.js` (`POST /push/v1/ack/received`), badge PWA (`setAppBadge`) y `BroadcastChannel('esmb-push')`.
  - **WebSocket en Tiempo Real, Buzón "No Vistas" y Scheduler GPS cada `3 min` ([`usePushRealtime.ts`](src/features/push/usePushRealtime.ts), [`useAppStore.ts`](src/store/useAppStore.ts), [`AppShell.tsx`](src/components/layout/AppShell.tsx), [`RadarBanner.tsx`](src/features/radar/RadarBanner.tsx), [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx), [`queries.ts`](src/data/queries.ts)):** WebSocket cliente con toast flotante in-app + Push nativo del SO siempre disparado, sincronización de notificaciones no vistas al abrir/retomar la app, sincronización de favoritos (`device_favorites`) con prioridad alta (`P10`) al aprobar ofertas, reemplazo de `watchPosition` continuo por pings GPS programables cada `3 min` por defecto (`3/5/10/15 min` en front) y aislamiento estricto para no encolar visitantes sin contrato Push.
  - **Centro de Monitoreo Push en `/admin` ([`PushMonitoringCenter.tsx`](src/features/admin/PushMonitoringCenter.tsx), [`AdminPage.tsx`](src/features/admin/AdminPage.tsx)):** Dashboard en vivo por WebSocket en 4 pestañas (*Colas por Zona & Sector* con pausa/reanudar/procesar + envío manual por sector, *Por Dispositivo* con estado online/última cuadra/favoritos/cola personal y envío directo, *Registro de Notificaciones* filtrable con `DataTable` + *Reenviar ahora*, y *Configuración en Vivo* del intervalo GPS y cuotas).

### Recomendaciones y Pruebas de QA
- **Compuerta Técnica Ejecutada (`2026-12-09 17:31 -04:00`):** `services/push-engine` (`tsc --noEmit` + `tsc`, `0` errores), `oxlint src functions` (`0` advertencias, `0` errores en `129` archivos), `tsc --noEmit` raíz (`0` errores), `vitest run` (**`23` archivos / `91` pruebas en verde**, incluyendo [`push-identity-and-inbox.test.ts`](src/domain/__tests__/push-identity-and-inbox.test.ts)) y `npm run build` (`7.07s`, `623` URLs base en `public/sitemap-base.xml`).
- **Despliegue Pendiente en Linveo VPS:** Aplicar migración `20261209172401_push_engine_canonical_queues_and_inbox.sql` en `esmasbarato-postgis`, construir/levantar el contenedor `esmasbarato-push-engine`, recargar `esmasbarato-gateway` (para habilitar `/push/v1/` y WebSocket `Upgrade`) y configurar `VITE_PUSH_ENGINE_URL=https://api.esmasbarato.com/push/v1` en Cloudflare Pages si se desea explícito.

## [0.9.20] - 2026-12-09 (`America/Caracas`, `UTC-4`)

### Añadido
- **Cola Persistente de Ofertas por Cuadra y Registro de Visitantes ([`20261209132000_block_offer_delivery_queue_and_fix_push.sql`](supabase/migrations/20261209132000_block_offer_delivery_queue_and_fix_push.sql), [`push-worker.ts`](services/geo-scanner/orchestrator/src/push-worker.ts), [`RadarBanner.tsx`](src/features/radar/RadarBanner.tsx), [`PushCampaignsPanel.tsx`](src/features/admin/PushCampaignsPanel.tsx)):**
  - Tabla `public.block_offer_delivery_queue` con clave única `(device_id, offer_id)` y estados de encolado/diferido/entregado, más helper `evaluate_promo_delivery_rules` (`07:30–21:00 VET`, máx. `2` ofertas cada `24h` por dispositivo y cooldown `6h` por mismo comercio).
  - RPCs `sync_device_block_offers_rpc`, `enqueue_block_offer_for_visitors_rpc`, `mark_block_offer_delivered_rpc` y mejoras en `record_device_visited_place_rpc` (auto-resolución de `zone_id`, `sector_slug` y `block_id` vía PostGIS) y `get_nearby_block_offers_rpc` (`500 m` + coincidencia por `block_id`).
  - Nuevos endpoints en `esmasbarato-orchestrator`: `POST /push/sync-block-visit`, `POST /push/enqueue-offer-visitors` y `POST /push/process-block-queue`, con barrido automático cada `60s`.
  - Nueva vista **Cola de Ofertas por Cuadra** y listado de últimos visitantes en `/admin` → **Monitoreo & Push**, con selector para encolar ofertas aprobadas a visitantes de la cuadra y botón **Enviar ahora** por fila.
- **Pestañas Vitrina y Ofertas en Detalles Admin ([`AdminBusinessDetailModal.tsx`](src/features/admin/AdminBusinessDetailModal.tsx)):** Alta/edición/eliminación de productos y servicios en vitrina y gestión directa de ofertas aprobadas desde el modal `Detalles` de `/admin`.
- **Respaldo de Clave Maestra en `.env` ([`.env.example`](.env.example)):** Documentada `ADMIN_SETUP_MASTER_KEY` para registro y recuperación administrativa.

### Modificado y Corregido
- **Corrección RLS Admin, Cargadores de Datos (`data_loader`) y Ofertas del Comerciante ([`20261209044000_fix_offers_vitrina_admin_dataloader_rls.sql`](supabase/migrations/20261209044000_fix_offers_vitrina_admin_dataloader_rls.sql), [`supabase-repository.ts`](src/data/supabase-repository.ts), [`AdminPage.tsx`](src/features/admin/AdminPage.tsx), [`queries.ts`](src/data/queries.ts)):**
  - Actualizada `public.is_encatia_admin()` para autorizar `super_admin`, `admin` y `data_loader`; reforzadas las políticas `offers_admin_all`, `services_admin_write` y `businesses_admin_all` con `USING` + `WITH CHECK`; y agregado `public.merchant_list_offers_pin_rpc` para que `/mi-negocio` muestre ofertas en estado `pending`.
  - Validación de sesión JWT activa en `/admin`, acceso de `data_loader` a la pestaña **Ofertas & Destacados**, e invalidación de caché del Service Worker tras crear/actualizar ofertas y comercios.
- **Filtros Completos y Alertas en Ofertas Admin ([`AdminPage.tsx`](src/features/admin/AdminPage.tsx)):** Filtros **Todas**, **Pendientes**, **Aprobadas**, **Pausadas**, **Por vencer (≤ 48h)** y **Vencidas**, con avisos superiores accionables para ofertas por aprobar y próximas a vencer.
- **Seguridad y UX en Registro/Verificación, Portada y Fichas ([`PublishBusinessPage.tsx`](src/features/onboarding/PublishBusinessPage.tsx), [`HomePage.tsx`](src/features/directory/HomePage.tsx), [`BusinessCard.tsx`](src/features/directory/BusinessCard.tsx), [`CompactBusinessCard.tsx`](src/features/directory/CompactBusinessCard.tsx), [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx), [`LocalNetworkLogo.tsx`](src/components/brand/LocalNetworkLogo.tsx), [`seo.ts`](src/domain/seo.ts), [`time-caracas.ts`](src/domain/time-caracas.ts), [`user-analytics.ts`](src/domain/user-analytics.ts)):**
  - Eliminado auto-login en `/publicar` (`logoutMerchant()`) y ocultado el PIN al verificar fichas existentes para exigir acceso con WhatsApp + PIN en `/mi-negocio`.
  - Corregido crash `buildBusinessSeo` (`schedule` opcional), `isBusinessOpenNow` seguro, desbordamiento `<fieldset>` en `/publicar` (`min-w-0`), logo de zona con fondo transparente (`h-12` comunitario / `h-20` verificado), títulos `text-xl`/`text-2xl` (VIP), ordenamiento prioritario VIP antes de comercios normales, bloques de compartir/estadísticas movidos encima de *Horario* en vitrina, y textos amigables sin tecnicismos en avisos de ofertas y radar de cuadra (`Recibir ofertas de la cuadra`).
- **Fix Crítico Push `match_push_audience_rpc` (`20261209132000`):** Corregido error `COALESCE types text and uuid cannot be matched` (`b.block_id::text`) que provocaba `HTTP 500` en `/push/campaign`.

### Recomendaciones y Pruebas de QA
- **Compuerta Técnica Ejecutada (`2026-12-09`):** `oxlint src functions` (`0` advertencias, `0` errores en `123` archivos), `tsc --noEmit` (raíz y orquestador, `0` errores), `vitest run --pool=forks --poolOptions.forks.maxForks=2` (`22` archivos / `88` pruebas en verde) y `npm run build` (`12.14s`, `623` URLs base en `public/sitemap-base.xml`).
- **Verificación en Vivo Linveo VPS:** Aplicadas migraciones `20261209044000` y `20261209132000`, reconstruido `esmasbarato-orchestrator`, validado `POST /push/sync-block-visit` sobre `PS-M03 · Calle Maury` (`1` oferta inmediata + `1` escalonada `deferred_daily_cap`, `0` duplicados en segunda llamada) y `match_push_audience_rpc` (`4` dispositivos afines).
- **Escenarios Recomendados Posdespliegue:** Probar en móvil real la activación de **Recibir ofertas de la cuadra** y **Cola de Ofertas por Cuadra** en `/admin` → **Monitoreo & Push** (incluyendo envío inmediato y diferido por horario silencioso `21:00–07:30 VET`), y verificar edición de ficha/vitrina/ofertas entrando con usuario `data_loader`.

## [0.9.19] - 2026-12-08 (`America/Caracas`, `UTC-4`)

### Añadido y Refactorizado
- **Rediseño de Filtros Multi-Select, Carga Total de Imágenes + Portada, Menú `Detalles` Admin, Ficha/Activación con Maps & Ofertas y Escaneo por Rubro ([`specs/20-rediseno-filtros-imagenes-fichas-y-escaneo-rubro.spec.md`](specs/20-rediseno-filtros-imagenes-fichas-y-escaneo-rubro.spec.md)):**
  - **Filtros de Categorías en 2 Filas + Modal Multi-Select + Referencias Multi-Select sin Scroll ([`useAppStore.ts`](src/store/useAppStore.ts), [`DirectoryFiltersControls.tsx`](src/features/directory/DirectoryFiltersControls.tsx), [`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Barra de categorías limitada a 2 filas con botón `...` que abre modal scrollable con buscador y selección múltiple; toggle en color accent naranja AIPOS (`bg-primary`) con deselección por segundo clic; multi-select en puntos de referencia y eliminación de `scrollIntoView` al aplicar filtros.
  - **Carga Total de Imágenes y Selección de Portada ([`SmartBusinessImage.tsx`](src/components/ui/SmartBusinessImage.tsx), [`CompactBusinessCard.tsx`](src/features/directory/CompactBusinessCard.tsx), [`BusinessCard.tsx`](src/features/directory/BusinessCard.tsx), [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx), [`geo-scanner.ts`](src/domain/geo-scanner.ts), [`supabase-repository.ts`](src/data/supabase-repository.ts)):** Consolidación de fotos de `photos_urls`, `metadata.media.photos`, `google_reviews[*].images` y `street_view_url` con `referrerPolicy="no-referrer"`, reintentos automáticos en CDNs Google, supresión del fallback stock repetido en tarjetas estándar sin fotos reales y botón *Usar como portada* en ficha pública (para Admin/Comerciante) y paneles Admin.
  - **Nuevo MenuItem `Detalles` Editable en `/admin` ([`AdminBusinessDetailModal.tsx`](src/features/admin/AdminBusinessDetailModal.tsx), [`AdminPage.tsx`](src/features/admin/AdminPage.tsx)):** Modal completo en 3 pestañas (*General y Contacto*, *Imágenes y Portada*, *Características, Pagos y Horario*) persistido vía `useUpdateBusinessMutation`.
  - **Ficha Enriquecida, Iframe Google Maps, Ofertas/Reseñas y Características en "Buscar por Cuadra" ([`ProspectDetailActivationModal.tsx`](src/features/admin/ProspectDetailActivationModal.tsx), [`GeoScannerPanel.tsx`](src/features/admin/GeoScannerPanel.tsx)):** Modal en 4 pestañas con características adicionales (`SUGGESTED_EXTRA_FEATURES` + personalizadas), selección de portada/galería, iframe de Google Maps + ventana auxiliar Google Business, captura de reseñas adicionales y creación de ofertas aprobadas al publicar sin importar el plan (incluido Plan Gratis).
  - **Botón `Escanear por rubro` Multi-Categoría y Tags Adicionales ([`ScanByRubroModal.tsx`](src/features/admin/ScanByRubroModal.tsx), [`GeoTreeSelector.tsx`](src/features/admin/GeoTreeSelector.tsx), [`index.ts`](services/geo-scanner/orchestrator/src/index.ts), [`gosom-client.ts`](services/geo-scanner/orchestrator/src/providers/gosom-client.ts), [`gosom-limits.ts`](services/geo-scanner/orchestrator/src/providers/gosom-limits.ts)):** Selección de sector, múltiples categorías y tags adicionales (`buildRubroSearchKeywords`), con coincidencia por nombre, categoría o reseñas en GOSOM.

### Recomendaciones y Pruebas de QA
- **Compuerta Técnica:** `oxlint src functions` (`0` advertencias, `0` errores en `120` archivos), `tsc --noEmit` (raíz y orquestador, `0` errores), `vitest run` (`21` archivos / `85` pruebas en verde + `5/5` pruebas en `gosom-limits.test.ts`) y `npm run build` (`13.69s`, `623` URLs base).

## [0.9.18] - 2026-12-07 (`America/Caracas`, `UTC-4`)

### Añadido
- **Subproyecto Publicitario `brag-marketing/` (Dark Mode Dominante, sin Tarjetas Digitales):**
  - **Análisis Estratégico y Planes ([`brag-marketing/README.md`](brag-marketing/README.md)):** Documentación maestra `00`–`04`, kit multicanal ([`01-kit-campanas-meta-tiktok-whatsapp.md`](brag-marketing/campaigns/01-kit-campanas-meta-tiktok-whatsapp.md)), plan publicitario 9:16 ([`02-plan-publicitario-efectivo-9x16.md`](brag-marketing/campaigns/02-plan-publicitario-efectivo-9x16.md)) y **Campaña 1** ([`campana-01-publicar-zonas-ofertas-qr.md`](brag-marketing/campaigns/campana-01-publicar-zonas-ofertas-qr.md)).
  - **3 Brochures HTML y PDF (`A4` Dark):** Comerciantes B2B + AIPOS (`6` págs.), Flyer Usuarios por Zonas/Cuadras/Push/QR (`2` págs.) y Dossier Aliados Zonales 60/40 (`2` págs.) en `brag-marketing/brochures/`.
  - **7 Videos `/brag` Renderizados (`Hyperframes` + locución neural `edge-tts` `es-VE`):** `v1` (`16:9`), `v2` (`9:16` Comerciantes), `v3` (`9:16` Clientes), `v4` (`9:16` Informativo), `v5` (`9:16` Comerciantes Info), `v6` (`9:16` Zonas/Cuadras/QR), `v7` (`9:16` Dinámico con subtítulos `flex: 1`) y **`c1-campana1-publicar-zonas-qr`** (`9:16` `33.5s` cubriendo publicación paso a paso, zonas/sectores/cuadras, medicamentos/exámenes, notificaciones por cercanía y QR sin colas).
  - **Piezas Gráficas 9:16 (`1080×1920`):** `4` tarjetas generales (`brag-marketing/images/social-9x16/`) y `5` tarjetas específicas de Campaña 1 (`brag-marketing/campaigns/campana-01/cards/`).
- **Higiene de Repositorio:** Ignorado `.hyperframes/` en [`.gitignore`](.gitignore) para evitar subir cachés temporales de renderizado.

### Recomendaciones y Pruebas de QA
- **Compuerta Técnica Pre-Despliegue:** `tsc --noEmit` (`0` errores), `oxlint src functions` (`0` advertencias, `0` errores en `116` archivos), `vitest run` (`21` archivos / `84` pruebas en verde) y `npm run build` (`10.12s`, `623` URLs base en `public/sitemap-base.xml`).
- **Validación Audiovisual (`Hyperframes check`):** Todas las composiciones renderizadas (`v1`–`v7` y `c1`) pasaron `npx hyperframes check --json` con `ok=True` y `0` errores de layout, contraste AA, audio y primer frame; verificación visual de fotogramas y tarjetas `9:16` confirmando cero espacios vacíos y tipografía legible en móvil.
- **Pruebas Recomendadas Post-Despliegue:** Verificar en producción (`esmasbarato.com` / `encatia.esmasbarato.com`) la descarga/visualización de assets públicos, la suscripción VAPID sin fricción y la trazabilidad de clics UTM desde los enlaces de Campaña 1 hacia `/publicar` y `/mi-billetera`.

## [0.9.17] - 2026-12-06 (`America/Caracas`, `UTC-4`)

### Añadido y Optimizado
- **Cola de Mensajería Push por Afinidad Geográfica, Monitoreo y Optimización UI Cliente/Comercio/Admin ([`specs/18-cola-mensajeria-push-geo-historial-y-activacion-sin-friccion.spec.md`](specs/18-cola-mensajeria-push-geo-historial-y-activacion-sin-friccion.spec.md)):**
  - **Migración SQL ([`20261206172000_push_geo_history_and_campaigns.sql`](supabase/migrations/20261206172000_push_geo_history_and_campaigns.sql)):** Tablas `device_visited_places` (con índice GIST PostGIS) y `push_campaigns`, más los RPCs `record_device_visited_place_rpc`, `match_push_audience_rpc` (emparejamiento estricto por cuadra/cercanía `<= 500m`, sector, comercio o favoritos) y `get_push_monitoring_summary_rpc`.
  - **Worker BullMQ Anti-Spam ([`push-worker.ts`](services/geo-scanner/orchestrator/src/push-worker.ts)):** Endpoints `/push/preview-audience`, `/push/campaign`, `/push/test-device` y `/push/trigger` con cooldown de `6h` por comercio, tope `2/día` por dispositivo, horario silencioso `21:00–07:30 UTC-4` y disparo automático al aprobar ofertas en [`queries.ts`](src/data/queries.ts).
  - **Optimización Frontend Cliente, Comercio y Admin:** Auto-reconexión silenciosa VAPID en [`AppShell.tsx`](src/components/layout/AppShell.tsx), registro automático de lugares/cuadras visitadas en [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx) y [`RadarBanner.tsx`](src/features/radar/RadarBanner.tsx), activador de alertas push para el negocio en [`MerchantDashboardPage.tsx`](src/features/merchant/MerchantDashboardPage.tsx), y nueva pestaña **`Monitoreo & Push`** ([`PushCampaignsPanel.tsx`](src/features/admin/PushCampaignsPanel.tsx)) en `/admin`.

### Recomendaciones y Pruebas de QA
- **Suite Automatizada:** `tsc --noEmit` (orquestador + frontend, `0` errores), `oxlint src functions` (`0` advertencias, `0` errores en `116` archivos), `vitest run` (`21` archivos / `84` pruebas en verde) y `npm run build` (`9.19s`).

## [0.9.16] - 2026-12-06 (`America/Caracas`, `UTC-4`)

### Añadido y Refactorizado
- **Verificación Comunitaria en `/publicar`, Validación de Cédula `CI-VE` (`aipos-api`) con CAPTCHA por Consulta y WhatsApp Oficial `+58 4147462136` ([`specs/19-verificacion-comercio-ci-ve-captcha-y-whatsapp.spec.md`](specs/19-verificacion-comercio-ci-ve-captcha-y-whatsapp.spec.md)):**
  - **Pre-carga de Ficha Existente ([`CompactBusinessCard.tsx`](src/features/directory/CompactBusinessCard.tsx), [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx), [`PublishBusinessPage.tsx`](src/features/onboarding/PublishBusinessPage.tsx), [`public-routes.ts`](services/geo-scanner/orchestrator/src/public-routes.ts)):** Al hacer clic en *Verificar comercio*, navega a `/publicar?verificar=<slug>`, precarga todos los datos del local existente, exige teléfono directo + correo real + validación de cédula, y actualiza la ficha existente (`verify_business_id`) sin duplicar slugs ni borrar historial.
  - **Validación `CI-VE` + CAPTCHA Obligatorio por Consulta ([`ci-ve.ts`](src/domain/ci-ve.ts), [`TurnstileWidget.tsx`](src/components/ui/TurnstileWidget.tsx), [`public-routes.ts`](services/geo-scanner/orchestrator/src/public-routes.ts)):** Proxy `POST /scanner/v1/public/ci-ve` protegido con `verifyTurnstileToken` hacia `https://aipos-api.vercel.app/api/endpoints/ci-ve`, autocompletado de `nombres`, `apellidos`, `rif`, `cedula` y `estado` en `owner_info` + `metadata.identity_verification`, y reseteo automático del widget Turnstile (`resetSignal`) tras cada consulta.
  - **WhatsApp Oficial `+58 4147462136` ([`constants.ts`](src/domain/constants.ts), [`20261206135444_update_official_whatsapp_584147462136.sql`](supabase/migrations/20261206135444_update_official_whatsapp_584147462136.sql)):** Actualizado `ENCATIA_SALES_WHATSAPP`, `DEFAULT_HUB_PAYMENT_INFO`, variables `.env*`, plantillas `message_templates` (`7` filas) y `zones.payment_info` (`49` zonas) en Linveo PostgreSQL.
- **Pulido UI: Cabecera Fija de Referencias y Popups Flotantes en Tablas ([`HomePage.tsx`](src/features/directory/HomePage.tsx), [`DataTable.tsx`](src/components/ui/DataTable.tsx), [`GeoScannerPanel.tsx`](src/features/admin/GeoScannerPanel.tsx)):**
  - Barra superior *Puntos de referencia en {zona}* + *Cerrar* fijada con `sticky top-0 z-20` dentro del contenedor scrollable, y limpieza visual de códigos finales en chips de referencia (ej. `(LS-C02)`).
  - Menú de acciones de `DataTable` (`RowActionsMenu`) renderizado con `createPortal(..., document.body)` + posicionamiento `fixed` y `z-[9999]` para evitar recortes por `overflow-hidden`/`overflow-x-auto`, junto con `z-[9990]` en el selector de *Columnas*.
- **Encolado Obligatorio de Mensajería al Agregar/Verificar Comercios y Sync Cloudflare Env ([`QuickFieldRegisterForm.tsx`](src/features/admin/QuickFieldRegisterForm.tsx), [`GeoScannerPanel.tsx`](src/features/admin/GeoScannerPanel.tsx), [`PublishBusinessPage.tsx`](src/features/onboarding/PublishBusinessPage.tsx), [`public-routes.ts`](services/geo-scanner/orchestrator/src/public-routes.ts)):**
  - Registro rápido en campo (`/admin`), migración desde Geo-Scanner (`forceMode: 'queue'`) y altas/verificaciones desde `/publicar` (`POST /public/merchants/register` con `enqueueWelcomeQueueItem` y modo demo) encolan automáticamente el mensaje de bienvenida/acceso en `outbound_message_queue`.
  - Sincronizadas todas las variables `VITE_*` (`.env.production` + `VITE_MASTER_PIN`) en los entornos `production` y `preview` del proyecto `encatia` en Cloudflare Pages.

### Verificación en Vivo y Compuerta QA
- **Linveo VPS:** Aplicada migración `20261206135444_update_official_whatsapp_584147462136.sql` en `esmasbarato-postgis`, reconstruido `esmasbarato-orchestrator` y recargado `esmasbarato-gateway` (`AIPOS` intacto `200`, `esmasbarato` `200`, `POST /scanner/v1/public/ci-ve` sin CAPTCHA rechazado con `403`, y `POST https://aipos-api.vercel.app/api/endpoints/ci-ve` con cédula `12764716` confirmado `200 OK` → `HENRY EULICES CAMPOS SUNIAGA`, `V127647166`, `DTTO. CAPITAL`).
- **Suite Automatizada:** Nueva suite [`ci-ve.test.tsx`](src/domain/__tests__/ci-ve.test.tsx) (`7` pruebas), compuerta completa `oxlint`, `tsc --noEmit` (raíz y orquestador), `vitest run` y `npm run build` ejecutada al cierre.

## [0.9.15] - 2026-12-06 (`America/Caracas`, `UTC-4`)

### Añadido
- **Web Push VAPID, Radar GPS de Cuadra, Modo QR de Fachada, Billetera Offline de Cupones y Panel Comerciante Pro ([`specs/16-web-push-radar-billetera-panel-comerciante.spec.md`](specs/16-web-push-radar-billetera-panel-comerciante.spec.md)):**
  - **Web Push VAPID Real ([`public/sw.js`](public/sw.js), [`user-analytics.ts`](src/domain/user-analytics.ts), [`push-worker.ts`](services/geo-scanner/orchestrator/src/push-worker.ts)):** Suscripción `PushManager` con `VITE_VAPID_PUBLIC_KEY`, listeners `push` / `notificationclick` en el Service Worker, y worker BullMQ/Redis con horario silencioso (`21:00–07:30 UTC-4`), límite de `2` envíos promocionales diarios por dispositivo y limpieza automática de endpoints expirados (`404/410`).
  - **Radar GPS de Cuadra y Modo QR de Fachada ([`RadarBanner.tsx`](src/features/radar/RadarBanner.tsx), [`radar.ts`](src/domain/radar.ts), [`StickerQrPrinter.tsx`](src/features/admin/StickerQrPrinter.tsx), [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx)):** Seguimiento GPS en PWA con `get_nearby_block_offers_rpc` (`ST_Contains`/`ST_DWithin` a `250m`), cooldown de `4h` por cuadra, atribución `?src=qr_fachada` en stickers impresos y cintillo presencial en la ficha pública.
  - **Billetera Offline de Cupones (`/mi-billetera`) y Manifest PWA Dinámico ([`CouponWalletPage.tsx`](src/features/wallet/CouponWalletPage.tsx), [`coupon-wallet.ts`](src/domain/coupon-wallet.ts), [`functions/manifest.webmanifest.ts`](functions/manifest.webmanifest.ts)):** Guardado automático al descubrir cupones en [`CouponRevealModal.tsx`](src/features/directory/CouponRevealModal.tsx), QR de canje offline, descarga en imagen `PNG` y manifest dinámico por subdominio de zona.
  - **Panel Comerciante Pro ([`MerchantInsightsSection.tsx`](src/features/merchant/MerchantInsightsSection.tsx), [`MerchantDashboardPage.tsx`](src/features/merchant/MerchantDashboardPage.tsx)):** Desglose de origen de visitas (`qr_fachada`, `google_seo`, `radar_gps`, `internal_search`, `social_share`), leads identificados con salto a WhatsApp, respuesta pública del propietario a reseñas (`reply_business_review_by_pin_rpc`), semáforo de vigencia + renovación `+7 días` en 1 clic (`extend_merchant_offer_by_pin_rpc`) y recomendaciones basadas en `user_activity_events` (`get_merchant_recommendations_rpc`).
  - **Migración SQL ([`20261206121200_push_radar_wallet_merchant_pro.sql`](supabase/migrations/20261206121200_push_radar_wallet_merchant_pro.sql)):** Ampliación de `notification_subscriptions`, `push_dispatch_logs`, `business_reviews`, `business_metric_events`, `user_activity_events` y 5 nuevos RPCs `SECURITY DEFINER`.

### Recomendaciones y Pruebas de QA
- **Suite Automatizada:** `tsc --noEmit` (`0` errores), `oxlint src functions` (`0` advertencias, `0` errores en `113` archivos), `vitest run` (`20` archivos / `74` pruebas en verde, incluyendo [`radar-wallet.test.ts`](src/domain/radar-wallet.test.ts)) y `npm run build` en verde (`15.91s`).
- **Pendiente Operativo en Linveo / Cloudflare:** Aplicar la migración `20261206121200_push_radar_wallet_merchant_pro.sql` en `esmasbarato-postgis` y configurar `VITE_VAPID_PUBLIC_KEY` / `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` para activar el despacho push en vivo.

## [0.9.15] - 2026-12-06 (`America/Caracas`, `UTC-4`)

### Añadido y Refactorizado
- **Categorías Dinámicas Automáticas, Landmark Estructurado, `metadata` Completa, Reseñas/Categorías y Multimedia Externa HD ([`specs/18-categorias-dinamicas-landmark-metadata-y-resenas-completas.spec.md`](specs/18-categorias-dinamicas-landmark-metadata-y-resenas-completas.spec.md)):**
  - **Catálogo Dinámico `business_categories` ([`20261206130849_dynamic_categories_metadata_and_review_taxonomies.sql`](supabase/migrations/20261206130849_dynamic_categories_metadata_and_review_taxonomies.sql), [`constants.ts`](src/domain/constants.ts), [`seo.ts`](src/domain/seo.ts), [`queries.ts`](src/data/queries.ts)):** Eliminado el `CHECK` cerrado a 8 categorías en `public.businesses`, creada la tabla `public.business_categories` con RPC `upsert_business_category_rpc`, auto-registro automático desde `upsert_raw_business_rpc` (`category` + `secondary_categories`) y `useBusinessCategories()` en filtros, formularios y SEO dinámico (`/categoria/:slug`). Backfill verificó `Centro Comercial Catia` (`Centro comercial` → `centro-comercial`).
  - **Extracción Completa GOSOM + Prioridad de Reseñas + Cero Descargas en VPS ([`gosom-client.ts`](services/geo-scanner/orchestrator/src/providers/gosom-client.ts), [`public-routes.ts`](services/geo-scanner/orchestrator/src/public-routes.ts), [`index.ts`](services/geo-scanner/orchestrator/src/index.ts), [`enricher`](services/geo-scanner/enricher/app/main.py)):**
    - Persistencia de `raw_businesses.raw_payload` con `secondary_categories`, `data_id`, `owner`, `complete_address`, `timezone`, `business_status`, `popular_times`, `credit_cards_accepted`, `menu`, `reservations`, `order_online`, `street_view_url` y `media` (`photos`, `videos`).
    - Reseñas Google extendidas con `review_id`, `author_url`, `language`, `images`, `owner_reply` y `review_categories` (`ReviewQuestions`/aspectos), además de ordenamiento de Fase 2 por `reviews_count DESC` en lotes de `8` con URLs ancladas por coordenada (sin `?cid=` ni redirecciones homónimas).
    - Referencias externas HD de fotos y videos sin ocupar disco en Linveo: escalado Google CDN `=w1280-h960-no`, decodificador `!6s...` + `data_id` en [`google-link.ts`](src/domain/google-link.ts) y `/public/resolve-google-link`, y captura externa de fotos/videos desde sitios web e Instagram en `enricher`.
  - **Migración Completa a `businesses.metadata`, Horarios Españoles y Vitrina ([`geo-scanner.ts`](src/domain/geo-scanner.ts), [`supabase-repository.ts`](src/data/supabase-repository.ts), [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx), [`ProspectEditDialog.tsx`](src/features/admin/ProspectEditDialog.tsx), [`PublishBusinessPage.tsx`](src/features/onboarding/PublishBusinessPage.tsx)):** `parseGbpScheduleToWeeklySchedule` soporta el formato real español de GOSOM (`{"lunes": ["9 a.m.–5:30 p.m."]}`), `createBusiness`/`buildBusinessInputFromRaw` guardan `gbp_place_id`, `gbp_review_url`, `google_maps_reviews_url`, `landmark_reference` y `metadata` (`location`, `google_profile`, `attributes`, `reviews_summary`, `media`) sin sobrescribir `terms_acceptance`, y la vitrina muestra atributos, anclas cercanas, videos externos y categorías/aspectos de reseñas.

### Verificación en Vivo y Compuerta QA
- **VPS Linveo:** Migración `20261206130849` ejecutada en `esmasbarato-postgis`, `GET /rest/v1/business_categories` validado con categorías `core` + `gosom`, `esmasbarato-orchestrator` y `esmasbarato-enricher` reconstruidos, `/public/resolve-google-link` verificado con enlace real `!6s...` (`data_id` y foto HD `=w1280-h960-no`), y `AIPOS` estable (`HTTP 200`).
- **Compuerta QA Local:** `oxlint` (`0` errores y `0` advertencias en `122` archivos), `tsc --noEmit` (`0` errores en app y orquestador), `vitest run` (`20` archivos / `77` pruebas aprobadas) y `npm run build` (`11.58s`).

## [0.9.14] - 2026-12-06 (`America/Caracas`, `UTC-4`)

### Añadido y Optimizado
- **Optimización del VPS Linveo, Redis Multi-DB Compartido, Nginx Micro-Caching y Despliegue Spec 16 ([`specs/17-optimizacion-vps-linveo-redis-y-despliegue-gosom.spec.md`](specs/17-optimizacion-vps-linveo-redis-y-despliegue-gosom.spec.md)):**
  - **Guardrails de Recursos en Compose ([`docker-compose.override.yml`](infra/esmasbarato-vps/docker-compose.override.yml)):** Límites explícitos de `cpus`, `mem_limit`, `shm_size` (`512m` para Chromium en `esmasbarato-gosom`), `pids_limit` y rotación de logs (`10m` × `3`) para todos los contenedores de `esmasbarato-stack` (`~210.6 MiB` activos en reposo), protegiendo la operación en vivo de `AIPOS`.
  - **Redis Multi-DB Compartido (`dpana-redis`) ([`docker-compose.yml`](infra/esmasbarato-vps/docker-compose.yml)):** `esmasbarato-redis` expone el alias `dpana-redis` en la red privada `dpana-shared-cache` con aislamiento lógico (`DB 0` para colas BullMQ y deduplicación, `DB 1` para caché 30 días de `esmasbarato-enricher`, `DB 2+` disponible para futuros proyectos).
  - **Nginx Micro-Caching & Gzip ([`00-cache.conf`](infra/esmasbarato-vps/nginx/00-cache.conf), [`default.conf`](infra/esmasbarato-vps/nginx/default.conf)):** Compresión `gzip` y micro-caché en `tmpfs` (`60s`) únicamente para `GET/HEAD` hacia `/rest/v1/rpc/get_public_seo_*` (`X-Cache-Status: MISS` → `HIT`), manteniendo `BYPASS` estricto en tablas y mutaciones de Admin/App.
  - **Despliegue y Limpieza Segura en VPS Linveo:** Aplicada la migración [`20261206102006_raw_businesses_block_reassignment_and_radius_guard.sql`](supabase/migrations/20261206102006_raw_businesses_block_reassignment_and_radius_guard.sql) en `esmasbarato-postgis` (`38` registros reasignados a sus cuadras exactas), reconstruido `esmasbarato-orchestrator`, eliminados `4` contenedores huérfanos en estado `Created` (`dokploy.1.*`) sin reiniciar `AIPOS`, y registrado el proyecto **`EsMasBarato (enCatia)`** (`esmasbarato-stack`) en Dokploy vinculado a los volúmenes y servicios vivos.

### Verificación en Vivo y Compuerta QA
- **Prueba en Vivo GOSOM (`10.5166, -66.9445`, `150m` → `200m` efectivos):** `81` comercios aceptados dentro del radio, `0` puntos fuera de rango (`outOfBoundsRemaining: 0`) y `7/7` locales esperados de la cuadra detectados.
- **Salud y Rendimiento VPS:** `https://api.esmasbarato.com/health` (`200 OK`), `https://api-aipos.dpana.com.ve/health` (`200 OK`, 0 reinicios), `esmasbarato-enricher` operando en Redis `DB 1`, y Nginx micro-cache validado (`MISS` → `HIT` en `get_public_seo_sitemap_entries_rpc`, `BYPASS` en `/rest/v1/zones`).
- **Compuerta QA Local:** `oxlint` (`0` errores en `114` archivos), `tsc --noEmit` (`0` errores), `vitest run` (`19` archivos / `70` pruebas en verde) y `npm run build` (`11.00s`).

## [0.9.13] - 2026-12-06 (`America/Caracas`, `UTC-4`)

### Corregido y Refactorizado
- **Búsqueda Centrada en Coordenada (`+50m`), Modo Híbrido 2 Fases en GOSOM y Mapa Admin ([`specs/16-gosom-limites-cuadra-y-busqueda-precisa.spec.md`](specs/16-gosom-limites-cuadra-y-busqueda-precisa.spec.md)):**
  - **Cero contaminación de Sector/Zona y cero rubros cerrados ([`index.ts`](services/geo-scanner/orchestrator/src/index.ts), [`config.ts`](services/geo-scanner/orchestrator/src/config.ts), [`gosom-limits.ts`](services/geo-scanner/orchestrator/src/providers/gosom-limits.ts)):** Eliminada la concatenación `${sectorSlug} ${zoneLabel}` en los queries enviados a GOSOM y sustituidos los rubros cerrados por términos genéricos amplios de descubrimiento comercial (`GENERIC_DISCOVERY_KEYWORDS`) centrados en `(center_lat, center_lng)`.
  - **Modo Híbrido en 2 Fases + Filtro Haversine Estricto ([`gosom-client.ts`](services/geo-scanner/orchestrator/src/providers/gosom-client.ts), [`google-places.ts`](services/geo-scanner/orchestrator/src/providers/google-places.ts)):**
    - *Fase 1 (`fast_mode: true`):* Usa `radius = requestedRadius + 50m`, `zoom` dinámico (`19` para cuadras `≤ 250m`, hasta `15` para zonas amplias) y `depth` calibrado (`5–6`), descartando coordenadas `0`/`NaN` y todo punto fuera de `effectiveRadiusMeters`.
    - *Fase 2 (`fast_mode: false` selectivo):* Enriquecimiento completo GBP (`owner` → `is_gbp_claimed`, fotos, reseñas, horarios) únicamente sobre las URLs directas validadas dentro del radio, con degradación segura a Fase 1 ante timeout.
  - **Soporte Unificado de Alcances (`block`, `sector`, `zone`) ([`geo-scanner.ts`](src/domain/geo-scanner.ts), [`supabase-repository.ts`](src/data/supabase-repository.ts), [`GeoScannerPanel.tsx`](src/features/admin/GeoScannerPanel.tsx)):** `computeEffectiveSearchRadius` (`+50m`), `computeBoundsRadiusMeters` (`bounds + 50m`) y selector de alcance (*Cuadra* / *Sector* / *Toda la zona*) sin requerir bloques previos.
  - **Mapa Admin y Re-asociación en BD ([`GeoTreeSelector.tsx`](src/features/admin/GeoTreeSelector.tsx), [`20261206102006_raw_businesses_block_reassignment_and_radius_guard.sql`](supabase/migrations/20261206102006_raw_businesses_block_reassignment_and_radius_guard.sql)):** Círculo punteado del radio efectivo (`+50m`), marcadores deduplicados por ID real dentro del área efectiva, clave Redis por alcance/cuadra, guardia espacial en `compute_raw_business_spatial_fields()` y saneamiento de prospectos fuera de rango en `raw_businesses`.

### Verificación y Pruebas de QA
- **Suite Automatizada (`gosom-limits.test.ts` + `geo-scanner.test.ts`):** Validado contra el caso real `10.5166, -66.9445` (`150m` → `200m` máx.): los `7` locales omitidos (`10m–47m`) y los `3` locales cercanos (`65m`, `113m`, `137m`) pasan el corte; los `11` puntos remotos (`218m–916m`) y coordenadas `(0, 0)` quedan rechazados.
- **Script de Verificación GOSOM:** [`20261206_102037_verify_gosom_coords.ts`](services/geo-scanner/orchestrator/scripts/20261206_102037_verify_gosom_coords.ts) (soporta ejecución offline y `--live` contra `GOSOM_API_URL`).
- **Compuerta QA:** `oxlint`, `tsc --noEmit`, `vitest run` (`19` archivos / `70` pruebas) y `npm run build` en verde.

## [0.9.12] - 2026-12-03 (`America/Caracas`, `UTC-4`)

### Añadido
- **Edición de sectores en `GeoTreeSelector.tsx`:** nombre/slug/etiqueta automáticos al hacer doble clic en el mapa (Nominatim reverse), vista previa de dominio/URL del sector, límites de la zona como referencia, rejilla guía punteada de 500 m en edición de sectores y de 100 m en edición de cuadras (solo guía visual).
- **Borde ámbar destacado** para la zona activa del subdominio en el mapa principal y en el mapa de referencia del sector.

### Corregido
- Eliminar sector/cuadra: el PIN Maestro se solicita dentro del diálogo *Confirmar Eliminación* (formulario controlado con `preventDefault`/`stopPropagation`), sin salir de `/admin`.

### Recomendaciones y Pruebas de QA
- Doble clic en el mapa de *Nuevo Sector* sin conexión a Nominatim: debe usarse el nombre de respaldo `Sector lat, lng`.
- Zonas sin `bounds`: no debe romperse el mapa ni mostrarse el borde ámbar.
- Eliminar sector con PIN inválido (bloquea) vs válido (elimina y permanece en `/admin`); probar con Enter en el campo PIN.
- Rendimiento de rejillas con zonas muy grandes (límite de 80 líneas por eje).
- Suite: `tsc --noEmit`, `oxlint src`, `vitest run` (18 archivos / 65 pruebas) y `npm run build` en verde.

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
