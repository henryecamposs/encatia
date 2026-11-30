# Changelog — `enCatia`

Todos los cambios notables de este proyecto se documentan aquí en formato incremental (Keep a Changelog).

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
