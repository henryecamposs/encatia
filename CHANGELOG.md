# Changelog — `enCatia` / Hub `esmasbarato.com`

Todos los cambios notables de este proyecto se documentan aquí en formato incremental (Keep a Changelog).

## [0.9.49] - 2026-12-27 (`America/Caracas`, `UTC-4`)

### Añadido y Modificado
- **Visibilidad Limitada, 2 Líneas en Extra 2 Columnas y Analíticas de Tiempo/Zona ([`20261227203906_publicidades_analytics_zone_time.sql`](supabase/migrations/20261227203906_publicidades_analytics_zone_time.sql)):**
  - En [`AdaptiveAdCard.tsx`](src/features/directory/AdaptiveAdCard.tsx) (`extra_2col`) se dividió la ubicación en 2 líneas (referencia arriba; sector, zona, distancia y ofertas abajo).
  - En [`useAdRotationQueue.ts`](src/hooks/useAdRotationQueue.ts) (`useExtra2ColWithSystemFallback`) y [`HomePage.tsx`](src/features/directory/HomePage.tsx), cada publicidad destacada permanece visible solo por su `display_duration_sec` y al agotarse la cola pasa exclusivamente a `system_ads`.
  - Registro acumulado de tiempo mostrado (`total_view_seconds`), impresiones y clics por zona (`publicidad_analytics_events` + RPC `record_publicidad_event_v2_rpc` con respaldo local) y panel de analíticas por zona/tiempo en [`AdsManagerPanel.tsx`](src/features/admin/AdsManagerPanel.tsx).
- **Publicidad Extra 2 Columnas, Destinos Hero/Verificados y Cola en `localStorage` ([`33-publicidades-secciones-cola-storage-y-editor.spec.md`](specs/33-publicidades-secciones-cola-storage-y-editor.spec.md)):**
  - Nueva migración [`20261227200230_publicidades_section_flags.sql`](supabase/migrations/20261227200230_publicidades_section_flags.sql) con banderas booleanas `show_in_hero_banner`, `show_in_extra_2col` y `show_in_verified` + respaldo local automático en [`supabase-repository.ts`](src/data/supabase-repository.ts) y [`demo-repository.ts`](src/data/demo-repository.ts).
  - Motor de cola ordenada por sección en `localStorage` ([`ad-rotation-storage.ts`](src/domain/ad-rotation-storage.ts), [`useAdRotationQueue.ts`](src/hooks/useAdRotationQueue.ts)): sincroniza las colas al iniciar sesión, respeta `priority_weight ASC` (menor número = mayor prioridad), reordena automáticamente cuando entran nuevas campañas de prioridad superior y rota cada anuncio según `display_duration_sec` con contador y barra de progreso.
  - Nuevo componente adaptativo [`AdaptiveAdCard.tsx`](src/features/directory/AdaptiveAdCard.tsx) e integración en [`HomePage.tsx`](src/features/directory/HomePage.tsx), [`HomeDesktopHero.tsx`](src/features/directory/HomeDesktopHero.tsx) y [`AdHeroCarousel.tsx`](src/features/directory/AdHeroCarousel.tsx) (nueva sección de 2 columnas entre *Para comercios* y *Otros comercios*, rotación en *Banner Hero*, tarjetas adaptadas en *Comercios Verificados* y relleno en *Ofertas*).
  - Editor de campañas rediseñado en [`AdsManagerPanel.tsx`](src/features/admin/AdsManagerPanel.tsx) con tarjetas toggle por destino, selector visual de columnas (`1 | 2 | 4`), vista previa adaptativa y corrección de bugs en drag-and-drop y tipos.

### Recomendaciones y Pruebas de QA
- Ejecutar la migración `supabase/migrations/20261227200230_publicidades_section_flags.sql` en Supabase SQL Editor.
- Probar en `/admin` → **Publicidad & Ads** el editor rediseñado marcando **Banner Hero**, **Publicidad Extra 2 Columnas** y **Mostrar en Verificados**, y verificar en `/` la rotación con temporizador y el reordenamiento en `localStorage`.

## [0.9.48] - 2026-12-26 (`America/Caracas`, `UTC-4`)

### Añadido y Modificado
- **Sincronización Completa desde Google Business ([`public-routes.ts`](services/geo-scanner/orchestrator/src/public-routes.ts), [`google-link.ts`](src/domain/google-link.ts), [`queries.ts`](src/data/queries.ts), [`types.ts`](src/domain/types.ts)):**
  - Nuevo endpoint `POST /public/businesses/:businessId/sync-google-reviews` en el orquestador (protegido Opción A: solo Admin JWT o Comerciante dueño vía teléfono + PIN).
  - Actualiza **todo** desde la ficha de Google Business (`gosom`, `fast_mode: false`): reseñas deduplicadas, calificación, contador, distribución `1–5 ★`, enlace directo a reseñas, fotos HD / galería (`cover_image_url` si estaba vacía o genérica), horarios si faltan, descripción si falta, Plus Code, dirección y `metadata` sin borrar datos previos ni reseñas internas.
  - Nuevo botón **`Actualizar desde Google`** en la pestaña **`Reseñas`** de [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx) (visible solo para Admin o comerciante dueño), con soporte para enlace manual (`share.google` / `maps.app.goo.gl`), fecha de última sincronización y restauración visual completa de **Valoración en Google Business** (estrellas por comentario, avatar, barras `1–5 ★`, aspectos evaluados, respuesta del propietario y enlace externo).
  - Nuevo botón **`Actualizar sector` / `Actualizar desde Google`** en **`/admin` → Comercios** ([`AdminPage.tsx`](src/features/admin/AdminPage.tsx)) para sincronizar en secuencia (concurrencia `1`) con progreso en vivo y botón **Detener**.

### Corregido
- **Parser y Enriquecimiento en `resolve-google-link` ([`public-routes.ts`](services/geo-scanner/orchestrator/src/public-routes.ts)):** Añadido soporte de coordenadas `?q=lat,lng` / `?query=... lat,lng`, activado `enrichFullGbp: true` (`maxPhase2Places: 2`) y fallback de `reviews_link`.
- **Persistencia en verificación de comercios ([`public-routes.ts`](services/geo-scanner/orchestrator/src/public-routes.ts)):** `POST /public/merchants/register` ahora guarda campos Google (`gbp_place_id`, `baseline_rating`, `baseline_reviews_count`, `google_reviews`, `google_reviews_per_rating`, `google_maps_reviews_url`) cuando actualiza una ficha existente (`verifyBusinessId`).
- **Variables de entorno en `google-link.ts` ([`google-link.ts`](src/domain/google-link.ts)):** Lectura de `VITE_SCANNER_API_URL` y `VITE_ESMASBARATO_API_URL` además de fallbacks legacy.

### Recomendaciones y Pruebas de QA
- **Despliegue Orquestador:** Desplegar `services/geo-scanner/orchestrator` en el VPS Linveo y probar **`Actualizar desde Google`** en *El Campanario de catia* (y luego probar **`Actualizar sector`** en `/admin` → Comercios).

## [0.9.47] - 2026-12-22 (`America/Caracas`, `UTC-4`)

### Añadido y Modificado
- **Selector de Zonas en Header y Modal Rediseñado ([`AppShell.tsx`](src/components/layout/AppShell.tsx), [`ZoneWelcomeSplash.tsx`](src/components/layout/ZoneWelcomeSplash.tsx)):**
  - Botón **`Zonas`** con icono de globo en la barra superior de escritorio, botón **`Publica`** en `bg-primary`, botón de usuario compacto solo con icono y navbar adaptable a nombres largos de zonas.
  - Modal selector de zonas compacto y adaptable (`z-[800]`, bottom sheet en móvil / centrado en desktop) con **`esmasbarato.com`** destacado en cabecera, `<select>` de estados (cambia automáticamente a **`Todos los estados`** al buscar) y `<ZoneLogo />` visible en cada tarjeta.
- **Mapa Móvil sin Bloqueo de Scroll ([`ZoneConnectedMapSection.tsx`](src/features/directory/ZoneConnectedMapSection.tsx)):** Capa invisible de doble toque (`touch-pan-y`, `z-[350]`) en móvil para que el scroll vertical de la página fluya normalmente hasta que el usuario dé doble toque.

### Corregido
- **Selección de Estados con `?zona=` en URL ([`ZoneWelcomeSplash.tsx`](src/components/layout/ZoneWelcomeSplash.tsx)):** Corregido el efecto que revertía el estado seleccionado cuando había un parámetro de zona en la URL.
- **Altura Uniforme en Fichas de Oferta ([`OfferCard.tsx`](src/features/directory/OfferCard.tsx)):** Añadido `h-full` al `<article>` destacado para igualar la altura de todas las fichas en fila/carrusel.

### Recomendaciones y Pruebas de QA
- **Header, Zonas, Mapa Móvil y Fichas:** Verificar en escritorio el header adaptable con nombres largos y `Publica`/`User`; en el modal de zonas probar el `<select>` de estados con `?zona=cabudare` y búsqueda global; en móvil confirmar que el scroll fluye sobre el mapa hasta dar doble toque; y validar que todas las fichas de oferta mantienen la misma altura.

## [0.9.46] - 2026-12-20 (`America/Caracas`, `UTC-4`)

### Añadido
- **Dashboard Analítico en `/admin` ([`AdminDashboardPanel.tsx`](src/features/admin/AdminDashboardPanel.tsx), [`20261220215200_admin_dashboard_analytics_rpc.sql`](supabase/migrations/20261220215200_admin_dashboard_analytics_rpc.sql)):**
  - Nueva pestaña **`Dashboard`** organizada en categorías y subcategorías: **Comercios** (`Total`, `Verificados`, `VIP`, `Pausados`, `AIPOS Express`), **Zonas y Cobertura** (`Zonas`, `Sectores`, `Cuadras`), **Interacción y Mensajería** (`Me gustas`, `Mensajes internos`, `Enviados WhatsApp`, `Ofertas activas`) y **Lista de recientes**.
  - Función RPC `public.get_admin_dashboard_analytics()` en PostgreSQL/Supabase con respaldo local automático.
- **Filtros Avanzados en Tabla de Comercios ([`AdminPage.tsx`](src/features/admin/AdminPage.tsx)):** Añadidos botones de filtro por **`VIP`**, **`Verificados`** y **`AIPOS Express`** (`has_aipos_express`).

### Corregido
- **Diálogo sobre Header y Backdrop ([`Dialog.tsx`](src/components/ui/Dialog.tsx)):** Elevado el z-index del modal y su backdrop a `z-[800]` (sobre `<header>` `z-[600]` y drawers `z-[700]`) para que el título del diálogo nunca quede cubierto.

### Recomendaciones y Pruebas de QA
- **Panel `/admin`:** Verificar la carga de la pestaña **`Dashboard`** (con y sin la RPC aplicada en Supabase), probar los filtros **`VIP`**, **`Verificados`** y **`AIPOS Express`** en **Comercios**, y abrir el modal **Detalles** confirmando que el título y backdrop quedan por encima del header.

## [0.9.45] - 2026-12-20 (`America/Caracas`, `UTC-4`)

### Modificado
- **Hero de Escritorio `bg-primary` ([`HomeDesktopHero.tsx`](src/features/directory/HomeDesktopHero.tsx)):** Aplicado fondo de marca `bg-primary` con tipografía blanca de alto contraste en píldora de zona, título, descripción y señales de confianza.
- **Carruseles Móviles en Página de Exploración ([`ExploreVenezuelaPage.tsx`](src/features/directory/ExploreVenezuelaPage.tsx)):** Convertidas las secciones **`Ofertas activas aquí`** y **`Comercios recomendados`** (`Negocios aquí`) a carruseles horizontales en móvil (`snap-x snap-mandatory`), manteniendo el grid en tablet y escritorio.

### Recomendaciones y Pruebas de QA
- **Hero Desktop y `/explorar` Móvil:** Verificar contraste del texto blanco sobre `bg-primary` en escritorio y deslizar horizontalmente los carruseles de `Ofertas activas aquí` y `Negocios aquí` en móvil.

## [0.9.44] - 2026-12-20 (`America/Caracas`, `UTC-4`)

### Corregido
- **Jerarquía Z-Index y Toggle Exclusivo de Drawers ([`AppShell.tsx`](src/components/layout/AppShell.tsx), [`LocationRadarDrawer.tsx`](src/features/radar/LocationRadarDrawer.tsx)):** Elevados todos los drawers y backdrops a `z-[700]` / `z-[690]` para mostrarse siempre por encima del header y buscador sticky; al pulsar cualquier botón de la barra inferior (`Inicio`, `Buscar`, `Cerca`, `Avisos`, `Mi lista`), se cierran los drawers abiertos y se alterna el del botón presionado.

### Recomendaciones y Pruebas de QA
- **Drawers Móviles:** Abrir `Buscar`, `Cerca`, `Avisos` y `Mi lista` verificando que cubren el header y que al pulsar otro botón o el mismo botón, el drawer anterior se cierra o se contrae.

## [0.9.43] - 2026-12-20 (`America/Caracas`, `UTC-4`)

### Añadido y Modificado
- **Mapa en Vivo en Radar de Cercanía ([`LocationRadarDrawer.tsx`](src/features/radar/LocationRadarDrawer.tsx)):** Reemplazada la ilustración estática del radar por un mapa Leaflet en vivo centrado en la ubicación actual (`Circle` 500 m + pin azul), o una tarjeta con botón **`Activar ubicación`** si el GPS aún no está activo.
- **Nuevos Subdominios de Zonas ([`constants.ts`](src/domain/constants.ts)):** Añadidas las zonas **`El Cafetal`** (`enelcafetal.esmasbarato.com`) y **`Las Mercedes`** (`enlasmercedes.esmasbarato.com`) con sus sectores y límites geográficos, y regenerado el sitemap SEO (`623` URLs).
- **Botón “Ver todos” y Estados Vacíos ([`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Actualizado el botón inferior de **Otros comercios** a **`Ver todos`** y dejado únicamente el botón principal en los estados vacíos.

### Recomendaciones y Pruebas de QA
- **Radar de Cercanía:** Abrir el modal de avisos cercanos sin ubicación guardada y validar el botón **`Activar ubicación`**; luego con GPS activo, confirmar el mapa Leaflet con radio de `500 m`.

## [0.9.42] - 2026-12-20 (`America/Caracas`, `UTC-4`)

### Corregido
- **Cambio de Zona a Subdominio desde Footer ([`AiposFooterBanner.tsx`](src/components/layout/AiposFooterBanner.tsx)):** Al hacer clic en una zona cercana del footer (ej. `Maiquetía`), redirige al subdominio de esa zona (`resolveZoneRedirectUrl`) o cambia a `/` con la zona seleccionada.
- **Z-Index del Mapa vs Header y Barra Inferior ([`ZoneConnectedMapSection.tsx`](src/features/directory/ZoneConnectedMapSection.tsx), [`AppShell.tsx`](src/components/layout/AppShell.tsx), [`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Añadido `isolate` al contenedor del mapa Leaflet y elevados `<header>` / barra inferior móvil (`z-[600]`) y buscador sticky móvil (`z-[550]`).

### Recomendaciones y Pruebas de QA
- **Footer y Mapa en Scroll:** Hacer clic en una zona del footer para validar la redirección al subdominio/home; hacer scroll sobre el mapa en móvil y confirmar que los controles del mapa quedan debajo del header y barra inferior.

## [0.9.41] - 2026-12-20 (`America/Caracas`, `UTC-4`)

### Añadido y Modificado
- **Botón “Instalar app” en Menú ([`AppShell.tsx`](src/components/layout/AppShell.tsx)):** Detecta modo standalone y eventos `beforeinstallprompt` / `appinstalled` para mostrar el botón **`Instalar app`** al final del menú cuando la PWA aún no está instalada.
- **Iconos PWA y Apple ([`public/icons/`](public/icons/), [`apple-touch-icon.png`](public/apple-touch-icon.png)):** Actualizados `icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png` y `apple-touch-icon.png` con el isotipo oficial.

### Recomendaciones y Pruebas de QA
- **Instalación PWA:** Abrir el menú en navegador móvil/desktop (no standalone) y confirmar que aparece **`Instalar app`**; verificar en modo instalado que el botón se oculta y los nuevos iconos cargan correctamente.

## [0.9.40] - 2026-12-20 (`America/Caracas`, `UTC-4`)

### Añadido y Modificado
- **Header + Hero Móvil `bg-primary` Sticky ([`AppShell.tsx`](src/components/layout/AppShell.tsx), [`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Logo centrado grande y menú de tres líneas en header móvil `bg-primary` sin borde divisor; buscador móvil sticky debajo del header con botón de filtros integrado (`SlidersHorizontal`) que despliega `Filtros activos` bajo demanda.
- **Carruseles Móviles y Categorías Unificadas ([`HomePage.tsx`](src/features/directory/HomePage.tsx), [`ZoneConnectedMapSection.tsx`](src/features/directory/ZoneConnectedMapSection.tsx)):**
  - `Ofertas cerca de ti` (`Ver todas`) y `Comercios en {zona}` (`Ver todos`) en carrusel horizontal en móvil.
  - `Mapa de {zona}` (`Mapa`, `h-[400px]` en móvil, sin descripción y con carrusel horizontal de comercios).
  - Todos los botones de categorías unificados a `bg-brand-soft text-brand-strong`.
  - Subtítulos descriptivos ocultos en móvil (`hidden sm:block`), banner de cercanía en combinación `primary`, y **Otros comercios** limitado a **6 ítems** en móvil con enlace **`Ver todos`**.
- **Footer `bg-primary` ([`AiposFooterBanner.tsx`](src/components/layout/AiposFooterBanner.tsx)):** Fondo de marca `bg-primary` con contraste blanco en enlaces, badges y pie legal.

### Recomendaciones y Pruebas de QA
- **Vista Móvil (`/`):** Validar header + buscador sticky `bg-primary` sin línea divisoria, despliegue de `Filtros activos` desde el botón dentro del buscador, carruseles horizontales, banner `primary` de cercanía, límite de 6 ítems en `Otros comercios` y footer `bg-primary`.

## [0.9.39] - 2026-12-20 (`America/Caracas`, `UTC-4`)

### Modificado
- **Copy Comercial en Header, Footer y CTA ([`AppShell.tsx`](src/components/layout/AppShell.tsx), [`AiposFooterBanner.tsx`](src/components/layout/AiposFooterBanner.tsx), [`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Reemplazado `"Trabaja con nosotros"` por **`"Publica tu negocio"`** para un llamado a la acción más directo y atractivo para comerciantes.

### Recomendaciones y Pruebas de QA
- **Navegación y CTAs:** Verificar que el botón del header, los enlaces del footer y el banner CTA muestran **`Publica tu negocio`** y dirigen correctamente a `/publicar`.

## [0.9.38] - 2026-12-20 (`America/Caracas`, `UTC-4`)

### Modificado
- **Ofertas de la Zona en el Hero ([`HomePage.tsx`](src/features/directory/HomePage.tsx), [`HomeDesktopHero.tsx`](src/features/directory/HomeDesktopHero.tsx)):** El carrusel principal ahora muestra exclusivamente las ofertas activas de la zona (`zoneOffers`) sin verse afectado por filtros como `Cerca de mí`, y el contador indica **`ofertas activas en {zoneShortName}`**.
- **Fichas de Oferta Alineadas al Prototipo ([`OfferCard.tsx`](src/features/directory/OfferCard.tsx), [`HomeDesktopHero.tsx`](src/features/directory/HomeDesktopHero.tsx)):** Descripción corta encima del precio (sin duplicar el título), precio oculto si coincide con el título, estado limpio y footer con vigencia (`Quedan X días` / badge) a la izquierda + botones compactos **`Ver oferta`** y **WhatsApp** a la derecha.
- **Tira Completa de Categorías con Scroll ([`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Eliminados los botones `Más` / `Menos`; todas las categorías se muestran en una sola fila con scroll horizontal en móvil y web.

### Corregido
- **Estabilidad y Geolocalización del Mapa Conectado ([`ZoneConnectedMapSection.tsx`](src/features/directory/ZoneConnectedMapSection.tsx)):** `MapViewportController` ya no re-centra ni interrumpe el desplazamiento manual del usuario en cada re-render, y el botón **Mi ubicación** (`LocateFixed`) ahora solicita la posición GPS real del dispositivo (`navigator.geolocation.getCurrentPosition`), centra el mapa y dibuja el marcador azul del usuario.

### Recomendaciones y Pruebas de QA
- **Hero y Tira de Categorías:** Activar el filtro `Cerca de mí` y confirmar que el Hero mantiene las ofertas de la zona; validar en móvil el scroll horizontal fluido de todas las categorías sin botones `Más`/`Menos`.
- **Mapa Conectado:** Arrastrar el mapa manualmente y comprobar que no rebota; pulsar **Mi ubicación** y verificar que centra en la coordenada GPS del dispositivo con el punto azul.

## [0.9.37] - 2026-12-20 (`America/Caracas`, `UTC-4`)

### Añadido
- **Nuevo Sistema Visual Limpio (Light & Dark Mode) ([`HomePage.tsx`](src/features/directory/HomePage.tsx), [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx), [`AdminPage.tsx`](src/features/admin/AdminPage.tsx)):**
  - Rediseño integral con tarjetas limpias (`03 Ficha de comercio` + `04 Detalle de oferta` con pestañas `Ofertas`, `Servicios`, `Características`, `Reseñas` y `Cómo llegar`), `Acciones rápidas`, franja `Oferta en este local` y dashboard administrativo con sidebar lateral.
  - Carrusel paginado de categorías con botones **`Más`** / **`Menos`**, carrusel automático de ofertas destacadas en el hero, sección de **Mapa + Lista conectados** con zoom por defecto `15` (`DEFAULT_MAP_ZOOM = 15`), scroll automático al seleccionar comercio y botón `Mapa completo` sobre el mapa Leaflet.
  - En estados vacíos de **Ofertas cerca de ti** y **Comercios verificados** en [`HomePage.tsx`](src/features/directory/HomePage.tsx), añadido enlace directo **`Destacar tu comercio`** (`/publicar?plan=vip`) junto al mensaje de estado vacío.

### Modificado
- **Barra de Filtros Activos Siempre Bajo el Header ([`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Reubicado el bloque `Filtros activos` inmediatamente debajo de `<RadarBanner />` (debajo del header y encima del hero/tira de categorías) con soporte de etiquetas de sector para todas las zonas (`activeZone.sectors`).
- **Footer Dinámico por Zona y Proximidad ([`AiposFooterBanner.tsx`](src/components/layout/AiposFooterBanner.tsx)):** Muestra los sectores reales de la zona activa y las 6 zonas más cercanas por distancia Haversine; al hacer clic en un sector del footer se activa la zona, se aplica `setFilter('sector', s.value)`, se navega a `/` y se hace scroll suave al inicio.

### Corregido
- **Selección de Sector desde el Footer ([`AiposFooterBanner.tsx`](src/components/layout/AiposFooterBanner.tsx)):** Corregido el enlace de sectores en el footer para que seleccione el sector en el filtro global y lo muestre inmediatamente en `Filtros activos` y en el selector del header.

### Recomendaciones y Pruebas de QA
- **Filtros y Footer:** En `/` y en `/zona/<slug>`, hacer clic en cualquier sector del footer y verificar que `Filtros activos` aparece justo debajo del header con el nombre legible del sector seleccionado y la lista filtrada.
- **Detalle de Comercio (`/comercio/<slug>`):** Validar tanto comercios con ofertas activas como comercios sin ofertas en desktop y móvil, comprobando las pestañas `Ofertas`, `Servicios`, `Características`, `Reseñas` y `Cómo llegar`, más `Acciones rápidas` (`Llamar`, `Cómo llegar`, `Compartir`, `Fotos`, `Chat interno`).
- **Estados Vacíos y Mapa:** Filtrar por una combinación sin resultados (ej. en `San Diego`) para validar el enlace **`Destacar tu comercio`** y verificar que el mapa Leaflet inicia en zoom `15`.

## [0.9.36] - 2026-12-19 (`America/Caracas`, `UTC-4`)

### Modificado
- **Sugerencias Relacionadas en Búsqueda ([`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Ampliado el bloque **¿Buscabas otra cosa?** de 5 a **15 sugerencias** (`limit: 15`) combinando tags, atributos y servicios frecuentes con 10 términos adicionales de respaldo.

### Recomendaciones y Pruebas de QA
- **Vista de Búsqueda en `/`:** Realizar una búsqueda y confirmar que **¿Buscabas otra cosa?** muestra hasta 15 chips seleccionables que actualizan la búsqueda al hacer clic.

## [0.9.35] - 2026-12-19 (`America/Caracas`, `UTC-4`)

### Añadido y Modificado
- **Reorganización Superior en Vista de Búsqueda ([`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Al buscar un producto o servicio, la barra de **Filtros**, la tira **Filtrar por categoría**, las sugerencias **`¿Buscabas otra cosa?`** y el acceso **`Ver resultados en el mapa`** ahora aparecen en la parte superior, encima de **Resultados cerca de ti**.
- **Control de Búsquedas de Usuarios y KPIs ([`HomePage.tsx`](src/features/directory/HomePage.tsx), [`20261219105000_search_kpis_rpc.sql`](supabase/migrations/20261219105000_search_kpis_rpc.sql), [`SearchKpisPanel.tsx`](src/features/admin/SearchKpisPanel.tsx), [`AdminPage.tsx`](src/features/admin/AdminPage.tsx)):**
  - Registro deduplicado de `search_performed` con conteo total de resultados, bandera `zero_results`, categoría, sector y origen (`typed` / `suggestion_chip`).
  - Nueva pestaña **`Búsquedas & KPIs`** en `/admin` con métricas de búsquedas totales, buscadores únicos, tasa sin resultados (demanda insatisfecha), promedio de resultados, **Top búsquedas**, **Oportunidades (0 resultados)** y **Filtros más usados**.

### Recomendaciones y Pruebas de QA
- **Vista de Búsqueda en `/`:** Buscar un término (ej. `casa`) y confirmar que **Filtros**, **Filtrar por categoría**, **`¿Buscabas otra cosa?`** y **Ver resultados en el mapa** aparecen encima de **Resultados cerca de ti**.
- **Panel `/admin` → Búsquedas & KPIs:** Verificar que se muestran las búsquedas registradas y aplicar la migración `20261219105000_search_kpis_rpc.sql` en Supabase si se requiere el detalle completo de `zero_result_queries` y tendencia de 14 días en producción.

## [0.9.34] - 2026-12-19 (`America/Caracas`, `UTC-4`)

### Añadido y Modificado
- **Limpieza Inteligente de Ubicaciones ([`LocationHygienePanel.tsx`](src/features/admin/LocationHygienePanel.tsx)):**
  - Ordenamiento alfabético natural por nombre (`localeCompare` en español con `numeric: true`) como orden predeterminado en todas las pestañas (`Sugeridas`, `Sin teléfono`, `Por característica`, `Ocultas` y `Todas`), junto con un selector para alternar entre **Nombre (A-Z)**, **Nombre (Z-A)** y **Prioridad**.
  - Miniatura de imagen del comercio (`44×44 px`) con respaldo automático a inicial tipográfica si no hay foto o falla la carga (`LocationThumb`).
  - Botón directo **Google Maps** en cada fila (`maps_url`, coordenadas o búsqueda por nombre/referencia) para inspeccionar la ubicación antes de ocultarla o restaurarla.

### Recomendaciones y Pruebas de QA
- **Panel `/admin` → Limpieza de Ubicaciones:** Confirmar que todas las pestañas muestran los locales ordenados alfabéticamente por nombre (`A-Z`), que las miniaturas cargan sin iconos rotos y que el botón **Google Maps** abre la ubicación en una nueva pestaña.

## [0.9.33] - 2026-12-19 (`America/Caracas`, `UTC-4`)

### Modificado
- **Ubicación del Importador Google en `/publicar` ([`PublishBusinessPage.tsx`](src/features/onboarding/PublishBusinessPage.tsx)):** Movido `<GoogleBusinessImportBox />` fuera y encima del cuadro del formulario de activación, mostrándolo exclusivamente para comercios nuevos fuera del directorio (`!verifyingBusiness`) y ocultándolo al reclamar una ficha existente (`?verificar=...`).

### Recomendaciones y Pruebas de QA
- **Flujo de Alta Nueva vs Reclamo:** Validar `/publicar` (muestra el importador de Google encima del formulario) frente a `/publicar?verificar=<slug>` (oculta el importador y muestra directamente el formulario de reclamo como dueño).

## [0.9.32] - 2026-12-19 (`America/Caracas`, `UTC-4`)

### Añadido y Optimizado
- **Carga Rápida en Lotes y Eliminación de Cuello de Botella 7 s ([`supabase-repository.ts`](src/data/supabase-repository.ts), [`queries.ts`](src/data/queries.ts), [`HomePage.tsx`](src/features/directory/HomePage.tsx)):**
  - `listRankedOffers` ahora consulta únicamente los comercios con ofertas activas (`.in('id', offerBizIds)`) en lugar de descargar todo el directorio (`1,363+` locales).
  - Flujo de carga por prioridad: **1. Publicidad → 2. Ofertas → 3. Comercios verificados (`useVerifiedBusinesses`) → 4. Comercios por reclamar**.
  - Service Worker ([`sw.js`](public/sw.js)) con `ignoreVary: true` y cobertura ampliada para endpoints `/rest/v1/` Cache-First hasta 8 horas con revalidación en segundo plano.
- **Paginación Progresiva con Tope 50 en Ofertas y Comercios Verificados ([`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Carga de 25 en 25 con botón centrado **`Cargar 50 más`** cada 50 registros en móvil y web.
- **Ubicación Guardada cada 15 min y Ordenamiento por Cercanía ([`location-storage.ts`](src/domain/location-storage.ts), [`RadarBanner.tsx`](src/features/radar/RadarBanner.tsx), [`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Persistencia en `localStorage` cada 15 min y ordenamiento automático por cercanía para ofertas, otros comercios y publicidades.
- **Navegación Móvil y Restauración de Scroll ([`AppShell.tsx`](src/components/layout/AppShell.tsx), [`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Restauración exacta de `scrollY` y cantidad cargada al volver (`POP`); botón Atrás en móvil cierra modales/drawers y exige doble Atrás en `/` para salir.

### Modificado
- **Reclamo como Dueño ([`CompactBusinessCard.tsx`](src/features/directory/CompactBusinessCard.tsx), [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx), [`PublishBusinessPage.tsx`](src/features/onboarding/PublishBusinessPage.tsx)):** Etiqueta **`Sin reclamar`** en cards (eliminado `Sin confirmar` de cards y encabezados) y enlace naranja **`Soy el dueño`** hacia `/publicar?verificar=...` con copy explícito de reclamo.
- **Reajuste de Precios de Suscripción ([`constants.ts`](src/domain/constants.ts), [`pricing.md`](public/pricing.md), [`PublishBusinessPage.tsx`](src/features/onboarding/PublishBusinessPage.tsx)):** Plan Comercio **`$3.90 / mes`** (3 primeros meses, luego `$5/mes`) y Plan VIP **`$7.90 / mes`** (3 primeros meses, luego `$15/mes`).

### Corregido
- **Filtrado Inline en Explorador ([`HomePage.tsx`](src/features/directory/HomePage.tsx)):** `Transp.`, `Malls`, `Gasolina` y `Ocio` ahora filtran directamente mediante `toggleCategoryFilter` y `matchesExploreCategorySet` igual que `Comida`, `Salud` y `Belleza`, sin escribir en el buscador ni redirigir a la vista de búsqueda.

### Recomendaciones y Pruebas de QA
- **Regresión Móvil / PWA:** Probar en dispositivo móvil que al abrir una ficha desde la fila 60+ de `Otros negocios` y pulsar Atrás, restaure exactamente el scroll y la cantidad cargada; verificar el toast de doble Atrás en `/`.
- **Filtrado Inline:** Validar que pulsar `Transp.`, `Malls`, `Gasolina` u `Ocio` no altere `#buscador-encatia` y que un segundo clic restaure todos los comercios.
- **Precios y Reclamo:** Confirmar en `/publicar?verificar=<slug>` los montos `$3.90/mes` y `$7.90/mes` (topes `$5` y `$15`) y el encabezado de reclamo como dueño.

## [0.9.31] - 2026-12-19 (`America/Caracas`, `UTC-4`)

### Añadido
- **Sección `Contáctanos` y `Boletines por Email` ([`specs/31-contactanos-boletines-admin.spec.md`](specs/31-contactanos-boletines-admin.spec.md), [`ContactNewsletterSection.tsx`](src/features/directory/ContactNewsletterSection.tsx), [`ContactsNewsletterPanel.tsx`](src/features/admin/ContactsNewsletterPanel.tsx)):**
  - En portada (entre `Negocios recomendados` y la publicidad de 2 columnas): botón WhatsApp directo en móvil, formulario de notificación al sistema en web y suscripción de correo electrónico al boletín.
  - Tablas `contact_messages` y `newsletter_subscribers` creadas y activas en PostgreSQL ([`20261219090500_contact_messages_and_newsletter.sql`](supabase/migrations/20261219090500_contact_messages_and_newsletter.sql)) junto a la pestaña **Boletines & Contacto** en `/admin` con exportación CSV.

### Modificado y Optimizado
- **Service Worker Cache-First 8h + Revalidación en Segundo Plano ([`sw.js`](public/sw.js), [`query-persister.ts`](src/data/query-persister.ts)):** Retención de datos API y `localStorage` por 8 horas sirviendo caché al instante y refrescando en segundo plano.
- **Publicidad de 4 columnas dividida ([`InlineAdBanner.tsx`](src/features/directory/InlineAdBanner.tsx)):** Columna izquierda con empresa, badges, oferta y tags; columna derecha con dirección, referencias, delivery y CTA.
- **Paginación con tope cada 100 registros ([`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Auto-carga de 25 en 25 hasta 100 registros y botón centrado `Cargar 100 más`.
- **Scroll al inicio automático ([`AppShell.tsx`](src/components/layout/AppShell.tsx), [`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Al abrir cualquier ficha/ruta o ejecutar búsqueda.

### Corregido
- **Codificación UTF-8 en PostgreSQL (`publicidades` y `portal_section_banners`):** Re-sembrados los registros en UTF-8 puro (`TECNOLOGÍA`, `Páginas`, `Barbería`, `Alineación`) eliminando caracteres corruptos.

### Recomendaciones y Pruebas de QA
- **Limpieza de caché local:** En navegadores que ya habían cacheado la respuesta previa antes del re-sembrado UTF-8, la revalidación en segundo plano del Service Worker (`8h Cache-First`) actualizará automáticamente el texto limpio al recargar.
- **Validación RLS:** Verificar en entorno público que el envío de `Contáctanos` (web/móvil) y suscripción por email inserten en PostgreSQL y se reflejen inmediatamente en `/admin` → `Boletines & Contacto`.

## [0.9.30] - 2026-12-19 (`America/Caracas`, `UTC-4`)

### Añadido
- **Sistema Completo de Publicidades (`publicidades`) y Banners de Sección ([`specs/30-publicidades-carrusel-y-admin-ads.spec.md`](specs/30-publicidades-carrusel-y-admin-ads.spec.md)):**
  - **Hero Carrusel Full-Bleed ([`AdHeroCarousel.tsx`](src/features/directory/AdHeroCarousel.tsx)):** Banner sin bordes a ancho completo de la pantalla (`w-screen`), rotando según `display_duration_sec`, con transición cross-fade + zoom suave, nombre de empresa grande arriba, barra inferior compacta y barra de progreso animada.
  - **Publicidad Inline en `Otros negocios` ([`InlineAdBanner.tsx`](src/features/directory/InlineAdBanner.tsx), [`seed-ads.ts`](src/data/seed-ads.ts)):** Banners de 1, 2 y 4 columnas alineados por fila mediante `buildRowAlignedCommunityEntries` cada 10–15 fichas sin dejar huecos en la grilla de 4 columnas, mostrando nombre grande de la empresa, dirección, tags, estado y CTA.
  - **Sección de Publicidad de 2 Columnas ([`HomePage.tsx`](src/features/directory/HomePage.tsx)):** Bloque de 2 columnas entre `Negocios recomendados` y `Otros negocios`.
  - **Banners de Encabezado Configurables ([`SectionHeaderBanner.tsx`](src/features/directory/SectionHeaderBanner.tsx)):** Encabezados personalizables (`Ofertas Calientes`, `Comercios`, `Otros Comercios`) en fondo, color, imagen, badge y textos desde Admin.
  - **Módulo Administrativo `Publicidad & Ads` ([`AdsManagerPanel.tsx`](src/features/admin/AdsManagerPanel.tsx)):** CRUD completo, subida de banners móvil/web, tiempo de muestra, columnas (`1 | 2 | 4`), costo USD, estado de cobro, métricas (`impressions_count`, `clicks_count`, CTR) y configurador en vivo de banners de sección.
  - **Base de Datos y 20 Semillas ([`20261219075500_publicidades_ads_module.sql`](supabase/migrations/20261219075500_publicidades_ads_module.sql), [`20261219083000_section_banners_and_ad_colspan.sql`](supabase/migrations/20261219083000_section_banners_and_ad_colspan.sql)):** Tablas `publicidades` y `portal_section_banners`, RLS admin, RPC atómico `record_publicidad_event_rpc`, 3 banners semilla en `public/ads/` y 20 campañas semilla de Catia.
- **Limpieza Inteligente de Ubicaciones ([`location-hygiene.ts`](src/domain/location-hygiene.ts), [`LocationHygienePanel.tsx`](src/features/admin/LocationHygienePanel.tsx)):** Filtrado/ocultamiento no destructivo de casas/callejones/sin teléfono en `/admin`.
- **Mapa Termómetro de Ofertas ([`OffersThermometerMap.tsx`](src/features/directory/OffersThermometerMap.tsx)):** Mapa Leaflet amarillo→rojo con `scrollWheelZoom`, opacidad `70%` y etiqueta `Ofertas calientes`.

### Modificado
- **Explorador, Filtros y Debouncer ([`AppShell.tsx`](src/components/layout/AppShell.tsx), [`HomePage.tsx`](src/features/directory/HomePage.tsx), [`DirectoryFiltersControls.tsx`](src/features/directory/DirectoryFiltersControls.tsx)):** Debouncer de `380ms` con umbral `> 3` letras; botón `Ofertas` en barra inferior móvil sustituyendo a `Avisos`; badges de conteo siempre visibles en las 13 categorías (incluyendo `Otros`); `Negocios recomendados` encima de los íconos y conteos debajo; barra de filtros compactada debajo del Hero Carrusel.
- **Fichas de Comercio ([`BusinessCard.tsx`](src/features/directory/BusinessCard.tsx), [`CompactBusinessCard.tsx`](src/features/directory/CompactBusinessCard.tsx), [`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx)):** Título `text-xl` y badge clicable de ofertas (`?tab=ofertas`) en `BusinessCard`; `CompactBusinessCard` en 4 columnas tenue sin teléfono ni punto de referencia; cabecera unificada en `BusinessDetailPage`.

### Corregido
- **Drawer de Notificaciones Móvil ([`AppShell.tsx`](src/components/layout/AppShell.tsx)):** Movido el drawer fuera de `<header>` (`backdrop-blur-sm`) para evitar que `position: fixed` quedara recortado arriba.
- **Alineación de `InlineAdBanner` en 2 y 4 columnas:** Eliminada la columna intermedia estrecha que truncaba los títulos.

### Recomendaciones y Pruebas de QA
- **Migraciones SQL en Producción:** Ejecutar `supabase db push` (o aplicar `20261219075500_publicidades_ads_module.sql` y `20261219083000_section_banners_and_ad_colspan.sql`) antes de validar métricas reales en Supabase; mientras tanto opera el fallback local.
- **Pruebas de Regresión UI:** Verificar en móvil (`390x844`) y desktop (`1440x900`) que `AdHeroCarousel` no genere scroll horizontal (`overflow-x-clip`), que cada fila de `Otros negocios` cierre exactamente en 4 columnas sin huecos, y que `Publicidad & Ads` en `/admin` guarde cambios de `portal_section_banners`.
- **Seguridad RLS:** Confirmar que usuarios `anon` solo puedan leer `publicidades` y `portal_section_banners` y ejecutar `record_publicidad_event_rpc`, mientras que `INSERT/UPDATE/DELETE` queden restringidos a `is_encatia_admin()`.

## [0.9.29] - 2026-12-19 (`America/Caracas`, `UTC-4`)

### Añadido y Rediseñado
- **Rediseño Visual Neo-Pop Táctil ("Catia Callejera") y Flujo < 3 s ([`specs/28-rediseno-ui-neo-pop-tactil-y-flujo-3s.spec.md`](specs/28-rediseno-ui-neo-pop-tactil-y-flujo-3s.spec.md)):**
  - **Skills UI/UX instaladas y aplicadas:** `design-systems-frontend-architecture` (`hueyexe/frontend-agent-skills`) y `ux-designer` (`szilu/ux-designer-skill`), sumadas a `impeccable` (`0` alertas), `design-taste-frontend`, `frontend-design`, `mobile-native` y `web-design-guidelines`.
  - **Sistema de diseño unificado ([`index.css`](src/index.css), [`index.html`](index.html)):** Fondo concreto dot-grid, bordes tinta `1.5px–2px`, sombras duras desplazadas, tipografía `Barlow Condensed` + `Plus Jakarta Sans`, tokens pastel (`--amber-tint`, `--red-tint`, `--green-tint`, `--blue-tint`, `--orange-tint`), `theme-color` dual light/dark, protección `hover` para pantallas táctiles, `overscroll-behavior: contain` y entradas `>= 16px` en móvil.
  - **Inicio y Búsqueda Unificada ([`HomePage.tsx`](src/features/directory/HomePage.tsx), [`OfferCard.tsx`](src/features/directory/OfferCard.tsx), [`BusinessCard.tsx`](src/features/directory/BusinessCard.tsx), [`CompactBusinessCard.tsx`](src/features/directory/CompactBusinessCard.tsx), [`DirectoryFiltersControls.tsx`](src/features/directory/DirectoryFiltersControls.tsx)):** Barra hero de búsqueda con micrófono `es-VE` y debounce `100ms`; barra completa de filtros (`Ofertas cerca`, `Con descuento`, `Cashea`, `0% inicial`, `VIP`, `Comunitarios`, `Verificados`, `Abierto ahora`, `Delivery`, `Pago Móvil`, categorías); cinta contextual crema (`Activar avisos`); tarjetas compactas inline con monogramas estilizados; sección `Explora por categoría` (6 baldosas pastel); y vista enfocada `RESULTADOS CERCA DE TI` con tarjetas tipadas (`OFERTA`/`NEGOCIO`), selector de orden, sugerencias dinámicas y enlace al mapa.
  - **Motor semántico natural ([`semantic-search.ts`](src/domain/semantic-search.ts)):** Stopwords en español venezolano, detección de intenciones (`detectSearchIntent`), extracción de precios (`extractPriceNumber`), filtro `0% inicial` (`offerHasNoInitial`), formateo telefónico (`formatPhoneDisplay`) y exclusión de peluquería canina/mascotas en búsquedas de estética humana.
  - **Vitrina con Oferta Hero + Tabs ([`BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx)):** Cabecera propia en móvil, tarjeta hero de oferta principal above-the-fold (precio grande, pagos, imagen ampliable, `Ver código` y `Preguntar`), ofertas secundarias seleccionables, tarjeta de distancia/ubicación, tabs accesibles (`Ofertas`, `Servicios`, `Características`, `Opiniones`) y barra inferior sticky (`♥` + `Escribir por WhatsApp`).
  - **Chat Optimizado ([`ChatDrawer.tsx`](src/features/chat/ChatDrawer.tsx)):** Cabecera blanca con avatar y punto verde en vivo, accesos vitrina/llamar, strip crema de oferta anclada, burbujas blanca/negra con sombra dura, chips rápidos compactos (`¿Aceptan Cashea hoy?`, `¿Están abiertos?`, `¿Dónde quedan?`, `¿Hacen delivery?`), composer compacto y salida `Prefiero seguir por WhatsApp`.
  - **Drawer de Ubicación y Avisos ([`LocationRadarDrawer.tsx`](src/features/radar/LocationRadarDrawer.tsx), [`RadarBanner.tsx`](src/features/radar/RadarBanner.tsx), [`AppShell.tsx`](src/components/layout/AppShell.tsx)):** Bottom sheet táctil (móvil) / modal (desktop) con radar concéntrico animado, activación real de GPS + Web Push y scheduler GPS silencioso en background.
  - **Propuestas v2 y Prompts ([`PROPUESTAS-MEJORA-V2.md`](docs/ux-audit-mobile-2026-12-19/PROPUESTAS-MEJORA-V2.md)):** Recomendaciones de siguiente iteración y 2 mockups conceptuales generados (`Modo Caminando` móvil y `Vista Dividida Feed + Mapa` web).

### Verificación QA
- `npm run lint` (`oxlint src`): `0` advertencias, `0` errores (`125` archivos).
- `impeccable detect`: `[]` (`0` alertas sobre los 9 archivos clave).
- `npm run typecheck` (`tsc --noEmit`): `0` errores.
- `npm run build`: compilación limpia (`22.24s`, `623` URLs en `public/sitemap-base.xml`).
- `vitest run`: suites clave (`AdminPage`, `HomePage`, `ci-ve`, `MessagingTemplatesPanel`, `semantic-search`, `ChatDrawer`) en verde (`24/24` pruebas).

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
