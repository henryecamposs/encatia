# Decision Log — `enCatia`

## 2026-12-26 (`America/Caracas`, `UTC-4`) — Sincronización Completa desde Google Business (Vitrina + Admin por Sectores)

57. **Sincronización Completa Google Business (`public-routes.ts`, `BusinessDetailPage.tsx`, `AdminPage.tsx`, `google-link.ts`, `queries.ts`):**
    - Se agrega `POST /public/businesses/:businessId/sync-google-reviews` en `esmasbarato-orchestrator` (Opción A: Admin JWT o Comerciante dueño teléfono + PIN) para actualizar reseñas deduplicadas, rating, distribución `1–5 ★`, enlace Google, fotos HD/galería, horarios si faltan, descripción si falta y `metadata` sin borrar datos previos ni reseñas internas.
    - En la vitrina (`/comercio/:slug`, pestaña `Reseñas`), botón **`Actualizar desde Google`** visible solo para Admin/dueño y restauración visual completa de **Valoración en Google Business** separada de **Valoraciones en &lt;Zona&gt; · esmasbarato**.
    - En `/admin` → `Comercios`, botón **`Actualizar sector` / `Actualizar desde Google`** secuencial (concurrencia `1`) con progreso y cancelación.
    - Fixes en `resolve-google-link` (`?q=lat,lng`, `enrichFullGbp: true`, fallback `reviews_link`), `verifyBusinessId` en `/public/merchants/register` y lectura de `VITE_SCANNER_API_URL` / `VITE_ESMASBARATO_API_URL` en `google-link.ts`.

## 2026-12-22 (`America/Caracas`, `UTC-4`) — Selector de Zonas, Header Adaptable, Mapa Doble Toque y Altura Uniforme

55. **Header y Modal de Zonas (`AppShell.tsx`, `ZoneWelcomeSplash.tsx`):** Botón `Zonas` con globo, `Publica` en `bg-primary`, usuario solo icono, navbar adaptable a nombres largos y modal compacto `z-[800]` con `<select>` de estados (`Todos los estados` automático al buscar) y fix de `?zona=` al abrir.
56. **Mapa Móvil Doble Toque y Fichas Uniformes (`ZoneConnectedMapSection.tsx`, `OfferCard.tsx`):** Capa invisible `touch-pan-y` (`z-[350]`, desbloqueo por doble toque `<= 400ms` vía `onClick`) y `h-full` en `OfferCard` destacada.

## 2026-12-20 (`America/Caracas`, `UTC-4`) — Dashboard Analítico Admin, Filtros VIP/Verificados/AIPOS y Dialog z-[800]

53. **Dashboard Analítico y RPC (`AdminDashboardPanel.tsx`, `20261220215200_admin_dashboard_analytics_rpc.sql`):** Nueva pestaña `Dashboard` en `/admin` agrupada en Comercios, Zonas y Cobertura, Interacción y Mensajería y Lista de recientes, alimentada por `get_admin_dashboard_analytics()` con respaldo local.
54. **Filtros Admin y Dialog z-[800] (`AdminPage.tsx`, `Dialog.tsx`):** Se añaden filtros `VIP`, `Verificados` y `AIPOS Express` (`has_aipos_express`) en Comercios y se eleva `Dialog` a `z-[800]` sobre el header.

## 2026-12-20 (`America/Caracas`, `UTC-4`) — Hero Desktop `bg-primary` y Carruseles en Exploración

51. **Hero Desktop `bg-primary` (`HomeDesktopHero.tsx`):** Se aplica `bg-primary` al hero de escritorio con texto blanco de alto contraste.
52. **Carruseles en Exploración (`ExploreVenezuelaPage.tsx`):** `Ofertas activas aquí` y `Comercios recomendados` (`Negocios aquí`) se muestran en carrusel horizontal en móvil.

## 2026-12-20 (`America/Caracas`, `UTC-4`) — Drawers sobre Header y Toggle Exclusivo

50. **Drawers sobre Header (`AppShell.tsx`, `LocationRadarDrawer.tsx`):** Drawers y backdrops elevados a `z-[700]`/`z-[690]` sobre el header (`z-[600]`), y cierre exclusivo de drawers al pulsar cualquier botón de la barra inferior.

## 2026-12-20 (`America/Caracas`, `UTC-4`) — Mapa en Vivo en Radar, Subdominios El Cafetal/Las Mercedes y Ajustes Finales

48. **Mapa en Vivo en Radar (`LocationRadarDrawer.tsx`):** Muestra mapa Leaflet con radio de 500 m en la ubicación actual o solicita **`Activar ubicación`** si no está activa.
49. **Nuevos Subdominios (`constants.ts`, `sitemap-base.xml`):** Se agregan `el-cafetal` (`enelcafetal.esmasbarato.com`) y `las-mercedes` (`enlasmercedes.esmasbarato.com`) y se regenera el sitemap SEO.

## 2026-12-20 (`America/Caracas`, `UTC-4`) — Cambio de Zona en Footer y Z-Index del Mapa

47. **Cambio de Zona y Z-Index (`AiposFooterBanner.tsx`, `ZoneConnectedMapSection.tsx`, `AppShell.tsx`, `HomePage.tsx`):** Las zonas cercanas del footer redirigen al subdominio correspondiente (`resolveZoneRedirectUrl`); se encapsula el mapa con `isolate` y se elevan header/barra inferior (`z-[600]`) y buscador sticky (`z-[550]`).

## 2026-12-20 (`America/Caracas`, `UTC-4`) — Botón Instalar App e Iconos PWA Oficiales

46. **Instalación PWA e Iconos (`AppShell.tsx`, `public/icons/`, `public/apple-touch-icon.png`):** Se agrega **`Instalar app`** en el menú cuando no está en modo standalone (usando `beforeinstallprompt` o guía iOS) y se regeneran los iconos `192`, `512`, `maskable` y `apple-touch-icon` con el isotipo oficial.

## 2026-12-20 (`America/Caracas`, `UTC-4`) — Mobile Hero Sticky `bg-primary`, Carruseles, Filtros en Buscador y Footer `bg-primary`

44. **Header + Hero Móvil Sticky (`AppShell.tsx`, `HomePage.tsx`):** Header `bg-primary` con logo centrado y menú de 3 líneas sin borde divisor; buscador móvil sticky con botón integrado para desplegar `Filtros activos`.
45. **Carruseles Móviles, Categorías Uniformes y Footer `bg-primary` (`HomePage.tsx`, `ZoneConnectedMapSection.tsx`, `AiposFooterBanner.tsx`):** Carruseles en Ofertas, Mapa (`400px`) y Comercios; categorías unificadas en `bg-brand-soft text-brand-strong`; `Otros comercios` limitado a 6 en móvil con `Ver todos`; footer `bg-primary`.

## 2026-12-20 (`America/Caracas`, `UTC-4`) — Copy Comercial “Publica tu negocio”

43. **Reemplazo de Copy CTA (`AppShell.tsx`, `AiposFooterBanner.tsx`, `HomePage.tsx`):** Se sustituye `"Trabaja con nosotros"` por **`"Publica tu negocio"`** en header, footer y banner CTA para comunicar valor directo al comerciante.

## 2026-12-20 (`America/Caracas`, `UTC-4`) — Hero de Zona, Fichas Prototipo, Categorías Scroll y Geolocalización en Mapa

40. **Hero con Ofertas de la Zona (`HomePage.tsx`, `HomeDesktopHero.tsx`):** Se separa `zoneOffers` de `filteredOffers` para que el carrusel del Hero siempre muestre las ofertas activas de la zona sin depender de `nearMe` ni otros filtros.
41. **Fichas Prototipo y Categorías Scroll (`OfferCard.tsx`, `HomeDesktopHero.tsx`, `HomePage.tsx`):** Se unifica el layout prototipo (descripción sobre precio, deduplicación título/precio, footer vigencia + `Ver oferta` + WhatsApp) y se elimina la paginación `Más`/`Menos` de categorías dejando todas visibles en scroll horizontal.
42. **Estabilidad y GPS en `ZoneConnectedMapSection.tsx`:** `MapViewportController` solo centra al cambiar de zona o por `selectionSeq` explícito, y el botón **Mi ubicación** usa `navigator.geolocation.getCurrentPosition` con marcador azul del usuario.

## 2026-12-20 (`America/Caracas`, `UTC-4`) — Sistema Visual Limpio, Detalle 03+04, Mapa Zoom 15, Filtros Bajo Header y Footer Interactivo

37. **Sistema Visual Limpio (`HomePage.tsx`, `BusinessDetailPage.tsx`, `AdminPage.tsx`):** Se adopta el diseño limpio en Light y Dark mode con tarjetas sin bordes duros, hero con carrusel de ofertas, tira de categorías paginada (`Más`/`Menos`), mapa conectado Leaflet (`DEFAULT_MAP_ZOOM = 15`), dashboard administrativo con sidebar y estados vacíos con enlace **`Destacar tu comercio`** (`/publicar?plan=vip`).
38. **Detalle de Comercio 03 + 04 (`BusinessDetailPage.tsx`):** Portada con `Verificado` y favorito, franja `Oferta en este local`, botones `Preguntar` / `Ver vitrina`, `Acciones rápidas` y tarjeta inferior con cabecera mini y pestañas `Ofertas`, `Servicios`, `Características`, `Reseñas` y `Cómo llegar`.
39. **Filtros Bajo Header y Sectores en Footer (`HomePage.tsx`, `AiposFooterBanner.tsx`):** `Filtros activos` se ubica siempre debajo del header; los sectores del footer sincronizan `activeZoneSlug`, aplican `setFilter('sector', s.value)`, navegan a `/` y hacen scroll al inicio.

## 2026-12-19 (`America/Caracas`, `UTC-4`) — Ampliación de Sugerencias en Búsqueda a 15 Términos

36. **Matriz de Sugerencias (`HomePage.tsx`):** Se amplía `relatedSuggestions` de 5 a 15 chips con 10 términos adicionales de respaldo para facilitar la exploración cuando una búsqueda específica arroja pocos o cero resultados.

## 2026-12-19 (`America/Caracas`, `UTC-4`) — Controles de Búsqueda Arriba y KPIs de Búsquedas en `/admin`

34. **Jerarquía Superior en Búsqueda (`HomePage.tsx`):** En la vista enfocada de resultados (`isSearchFocusedView`), la barra de filtros, el explorador por categoría, las sugerencias relacionadas y el acceso al mapa se renderizan por encima del listado **Resultados cerca de ti**.
35. **Analítica y KPIs de Búsquedas (`SearchKpisPanel.tsx`, `get_search_kpis_rpc`):** Se deduplica el tracking de `search_performed` con `results_total` y `zero_results` para alimentar la pestaña **Búsquedas & KPIs** en `/admin`, detectando demanda insatisfecha (`0 resultados`) y términos más buscados.

## 2026-12-19 (`America/Caracas`, `UTC-4`) — Orden Alfabético, Miniaturas y Google Maps en Limpieza de Ubicaciones

33. **Moderación Visual en `LocationHygienePanel.tsx`:** Se ordenan las ubicaciones por nombre (`A-Z` natural por defecto, con selector `A-Z` / `Z-A` / `Prioridad`), se añade miniatura `44×44` con fallback tipográfico (`LocationThumb`) y acceso directo a **Google Maps** en cada fila para verificar si una ficha corresponde a vivienda o comercio real antes de ocultarla.

## 2026-12-19 (`America/Caracas`, `UTC-4`) — Importador Google fuera del Formulario en `/publicar`

32. **Separación de Alta Nueva vs Reclamo en `/publicar`:** El bloque `GoogleBusinessImportBox` se ubica fuera y encima de la tarjeta del formulario únicamente para registros nuevos (`!verifyingBusiness`).

## 2026-12-19 (`America/Caracas`, `UTC-4`) — Carga Rápida por Lotes, Navegación Móvil, Precios y Explorador Inline

28. **Flujo de Carga en Lotes y Optimización de `listRankedOffers`:** Se desacopla `listRankedOffers` de `listBusinesses(false)` consultando solo los comercios con ofertas activas, y se ejecuta la carga escalonada: Publicidad → Ofertas → Comercios Verificados → Comercios por Reclamar.
29. **Restauración de Scroll y Doble-Back en Móvil (`AppShell.tsx`):** Se guarda `scrollY` por `location.key` para restaurar al volver (`POP`) y se intercepta `popstate` en móvil/PWA para cerrar modales/drawers primero y exigir doble pulsación de Atrás en `/` para salir.
30. **Explorador Unificado sin Salto a Búsqueda (`matchesExploreCategorySet`):** Todos los íconos (`Transp.`, `Malls`, `Gasolina`, `Ocio`, `Otros` y categorías base) filtran inline sin modificar `filters.query`.
31. **Reajuste de Precios Promocionales:** Plan Comercio `$3.90/mes` (3 meses, luego `$5/mes`) y Plan VIP `$7.90/mes` (3 meses, luego `$15/mes`).

## 2026-12-19 (`America/Caracas`, `UTC-4`) — Contáctanos, Boletines, Cache-First 8h y UTF-8 DB

25. **Caché 8h Cache-First + Revalidación en Segundo Plano:** `sw.js` y `query-persister.ts` retienen datos por 8 horas sirviendo al instante desde caché/storage y actualizando en background (`event.waitUntil`).
26. **Contáctanos & Boletines (`contact_messages`, `newsletter_subscribers`):** Canal dual (WhatsApp en móvil, notificación al sistema en web) + suscripción por email administrados desde `/admin` → `Boletines & Contacto`.
27. **Despliegue de Migraciones UTF-8:** Se utiliza `scp` + redirección directa en `psql` para preservar bytes UTF-8 sin alteración de encoding en PowerShell.

## 2026-12-19 (`America/Caracas`, `UTC-4`) — Publicidades Full-Bleed, Grilla 4-Columnas y Banners de Sección

22. **Módulo de Publicidades (`publicidades`) + Fallback Local:** Se implementa la tabla `public.publicidades` con soporte de columnas (`1 | 2 | 4`), ubicación (`hero | inline | both`), tiempo de muestra (`display_duration_sec`), costo USD y métricas (`impressions_count`, `clicks_count`), respaldado por fallback en `localStorage` con 20 campañas semilla para operación continua en desarrollo.
23. **Alineación Sin Huecos en Grilla de 4 Columnas (`buildRowAlignedCommunityEntries`):** Para evitar espacios vacíos antes de banners inline en `Otros negocios`, se rellenan los huecos restantes de la fila con anuncios de 1 o 2 columnas y solo se insertan anuncios de 4 columnas al completar una fila de 4.
24. **Banners de Encabezado Configurables (`portal_section_banners`):** Los encabezados de `Ofertas Calientes`, `Comercios` y `Otros Comercios` se configuran dinámicamente (título, subtítulo, badge, color e imagen de fondo) desde `/admin` → `Publicidad & Ads`.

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

## 2026-12-19 (`America/Caracas`, `UTC-4`) — Rediseño Neo-Pop Táctil ("Catia Callejera") y Flujo < 3 s (`Spec 28`)

41. **Alineación Visual Completa con los 5 Mockups Propios:** Se reemplaza la estética previa fragmentada en `HomePage`, `OfferCard`, `BusinessCard`, `CompactBusinessCard`, `BusinessDetailPage`, `ChatDrawer`, `FavoritesDrawer`, `AppShell` y se crea `LocationRadarDrawer` bajo un sistema neo-pop táctil unificado (concreto dot-grid, bordes tinta `1.5px–2px`, sombras duras desplazadas, `Barlow Condensed` + `Plus Jakarta Sans`, paleta AA).
42. **Motor Semántico Natural < 3 s y Filtros Enriquecidos:** `semantic-search.ts` ahora elimina stopwords en español venezolano, detecta intenciones (`cashea`, `0% inicial`, `más económico`, `bebo`, `faros`, `peluquería`), excluye mascotas en búsquedas de estética humana, formatea teléfonos (`0414-...`) y añade los filtros `0% inicial`, `VIP` y `Comunitarios` en `DirectoryFilters` + selector de orden en la vista unificada de búsqueda.
43. **Radar Silencioso + Bottom Sheet bajo Demanda:** `RadarBanner.tsx` opera exclusivamente como scheduler GPS silencioso en background cuando el permiso ya existe; toda invitación visible abre el `LocationRadarDrawer` desde la cinta crema `Activar avisos` o el botón central `Cerca`.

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
