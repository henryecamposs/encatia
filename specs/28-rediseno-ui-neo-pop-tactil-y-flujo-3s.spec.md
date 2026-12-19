<!-- Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas) -->
# Spec 28 — Rediseño Visual Neo-Pop Táctil ("Caminando por Catia") y Flujo de Búsqueda < 3 s

> **Estado:** En ejecución (aprobado directamente por el usuario con 5 mockups de referencia)
> **Fecha:** `2026-12-19 04:54:27-04:00` (`America/Caracas`, `UTC-4`)
> **Referencias visuales del usuario:**
> - Imagen 1 (`Buscar` — resultados unificados `OFERTA`/`NEGOCIO`, chips verdes/blancos, sugerencias punteadas, banner mapa)
> - Imagen 2 (`Inicio` — hero search con micrófono, barra rica de filtros de ofertas, cinta radar `Plaza Sucre`, tarjetas inline compactas, `Explora por categoría`, barra inferior con botón central `Cerca`)
> - Imagen 3 (`Vitrina` — oferta hero above-the-fold, precio grande + ahorro, chips de pago, `Ver código` + `Preguntar`, ubicación, tabs `Ofertas` / `Servicios` / `Características` / `Opiniones`, barra sticky inferior con corazón + WhatsApp)
> - Imagen 4 (`Chat` — cabecera clara con avatar + estado en vivo + vitrina/llamar, strip amarillo de oferta anclada, burbujas blanca/negra con sombra dura, chips rápidos compactos, composer compacto + link WhatsApp)
> - Imagen 5 (`Avisos cerca` — bottom sheet drawer de ubicación y alertas radar < 500 m con ilustración de anillos concéntricos y CTA `Activar avisos cerca de mí`)

## 1. Objetivo de Negocio y UX (< 3 segundos)
Permitir que una persona que camina por Catia (o cualquier zona de `esmasbarato.com`) logre en **≤ 3 segundos y con una sola mano**:
1. Entender qué ofertas están cerca ahora mismo (precio, distancia en metros, estado `Abierto`, `Cashea / 0% inicial`, `VIP`, `Comunitario`).
2. Buscar con lenguaje natural venezolano (*"repara faros del carro"*, *"peluqueria con descuentos"*, *"pollos mas economicos"*, *"donde bebo con cashea"*, *"cashea sin inicial"*) sin resultados basura (ej. no mezclar peluquería humana con peluquería canina).
3. Ver la oferta principal **above-the-fold** al entrar a la vitrina de un negocio y consultar características/servicios/opiniones en tabs.
4. Escribirle al comercio sin fricción desde un chat táctil con contexto de oferta anclado y sugerencias de 1 toque.
5. Activar notificaciones de cercanía (GPS + Web Push) desde un drawer amigable sin bloquear la primera visita.

## 2. Sistema Visual Unificado ("Catia Callejera Tactil")
- **Tipografía:** `Barlow Condensed` (700–900, uppercase en titulares y precios) + `Plus Jakarta Sans` (500–800 en cuerpo y controles) + `JetBrains Mono` (códigos de cupón).
- **Superficie:** fondo concreto claro `#E7EAEE` con patrón dot-grid radial sutil (`#121417` en modo oscuro).
- **Bordes y sombras:** tarjetas blancas con borde `1.5px–2px solid var(--border)` y sombra dura desplazada (`2px 2px 0` / `3px 3px 0`), radios `13px–16px`.
- **Paleta semántica AA (`≥ 4.5:1`):**
  - Terracota CTA (`--primary`): `#C9340E` (texto blanco)
  - Verde directo (`--success`): `#0B7A56` (texto blanco)
  - Rojo oferta (`--accent-flash`): `#D90429`
  - Tintes pastel de soporte: `--amber-tint` (`#FFF6D6`), `--red-tint` (`#FDE8EC`), `--orange-tint` (`#FFF0EA`), `--green-tint` (`#E6F4EE`), `--yellow` (`#F5E027`)
- **Reglas Mobile-Native:** `viewport-fit=cover`, `env(safe-area-inset-*)`, `100dvh` en drawers/chat, `font-size >= 16px` en inputs móviles, `touch-action: manipulation`, `-webkit-tap-highlight-color: transparent`, `overscroll-behavior: contain` en drawers, `@media (hover: hover) and (pointer: fine)` en hovers, respeto a `prefers-reduced-motion`.

## 3. Contratos de Estado y Dominio
### 3.1 `DirectoryFilters` (`src/store/useAppStore.ts`)
Se añaden filtros explícitos para la barra de ofertas:
- `onlyNoInitial: boolean` — ofertas/negocios con `0% inicial` / `sin inicial` / Cashea sin inicial.
- `onlyVip: boolean` — comercios u ofertas de negocios `plan === 'vip'`.
- `onlyCommunity: boolean` — comercios estándar/comunitarios (`!is_verified`).
- `searchSort: 'nearest' | 'relevant' | 'cheapest' | 'rating'` — ordenamiento en vista de resultados.
- `radarDrawerOpen: boolean` + `openRadarDrawer()` / `closeRadarDrawer()` — controla el Bottom Sheet Drawer de Ubicación y Avisos (Imagen 5).

### 3.2 Motor Semántico Natural (`src/domain/semantic-search.ts`)
- Eliminación de stopwords españolas (`donde`, `puedo`, `pagar`, `con`, `me`, `el`, `la`, `los`, `las`, `del`, `al`, `para`, `ahorrarme`, `mas`, `que`, `hay`, `en`, `un`, `una`).
- Extracción de intenciones (`detectSearchIntent(rawQuery)`):
  - `requiresCashea`: `"cashea"`, `"cuotas"`, `"financiamiento"`.
  - `requiresNoInitial`: `"sin inicial"`, `"0% inicial"`, `"0 inicial"`, `"ahorrarme el pago inicial"`, `"no pagues hoy"`.
  - `prefersCheapest`: `"economico"`, `"economicos"`, `"barato"`, `"baratos"`, `"mas economico"`, `"descuento"`, `"descuentos"`, `"oferta"`, `"promo"`.
  - `prefersOpenNow`: `"abierto"`, `"ahorita"`.
  - `prefersDelivery`: `"delivery"`, `"domicilio"`.
  - `suggestedChips`: genera 3 sugerencias dinámicas relevantes según la consulta.
- Nuevos grupos semánticos: faros/luces/electroauto (`repara faros del carro`) y bebidas/bar/licores/tasca (`donde bebo`).
- Filtro de exclusión cruzada: consultas de estética/peluquería humana excluyen resultados de mascotas/perros/gatos salvo que la consulta mencione mascotas.
- Helper `extractPriceNumber(priceLabel?: string): number | null` para ordenar por más económico y calcular ahorros.

## 4. Vistas y Componentes Rediseñados
1. **`HomePage.tsx` (Imagen 2 — Inicio & Imagen 1 — Buscar):**
   - **Modo Inicio (sin query activa ni `/buscar`):**
     - Hero search bar (`¿Qué buscas? pollo, faros, peluquería…`) + botón micrófono (Web Speech API `es-VE`).
     - Barra rica de filtros scroll-horizontal en móvil / flex en desktop: `Ofertas cerca`, `Cashea`, `0% inicial`, `VIP`, `Comunitarios`, `Verificados`, `Con descuento`, `Abierto ahora`, `Delivery`, `Pago Móvil`, `Comida`, `Auto`, `Belleza`, `Salud`.
     - Cinta contextual crema (`Estás en Plaza Sucre · N ofertas cerca`) con botón `Activar avisos` que abre `LocationRadarDrawer`.
     - `OFERTAS CERCA DE TI` con `OfferCard` compacta e inline (thumb 58px + sello + comercio/distancia + precio grande + título + estado/Cashea + botón chat cuadrado + `Ver oferta`).
     - Sección `Explora por categoría` con 6 baldosas pastel con borde duro (`Comida`, `Belleza`, `Auto`, `Salud`, `Hogar`, `Tiendas`) + enlace `Todo Catia` hacia `/explorar`.
     - Secciones de `Comercios Verificados` y `Directorio Comunitario` con las nuevas tarjetas neo-pop táctiles compactas.
   - **Modo Resultados (Imagen 1 — cuando hay query >= 2 chars o filtro de búsqueda activo):**
     - Search box con borde terracota (`border-primary`), halo suave y botón `×` para limpiar.
     - Barra de chips con `Cerca de mí` activo en verde (`#0B7A56`).
     - Encabezado `RESULTADOS CERCA DE TI`, conteo `X ofertas y Y negocios · menos de 1 km` (o zona), selector de orden (`Más cercanos`, `Más relevantes`, `Más económicos`, `Mejor calificados`).
     - Tarjetas unificadas tipadas con pill `OFERTA` o `NEGOCIO`, botón chat verde y CTA `Ver oferta` / `Ver vitrina`.
     - Caja punteada naranja `¿Buscabas otra cosa?` con 3 sugerencias tocables.
     - Banner celeste `Ver resultados en el mapa` enlazando a `/explorar`.
2. **`BusinessDetailPage.tsx` (Imagen 3 — Vitrina con Oferta Hero + Tabs):**
   - Header sticky blanco con botón `<`, nombre + categoría/sector, botón compartir.
   - Cabecera compacta de marca (monograma/logo cuadrado + `<h1>` condensed + línea `● Abierto/Horario · distancia · ★ rating`).
   - **Tarjeta Hero de Oferta Principal above-the-fold** (borde 2px, sombra 3px): pill `OFERTA HOY`, vencimiento, título condensed, precio gigante + ahorro/tachado, imagen ampliable si existe (Spec 23), badges de pago, botones `Ver código` (terracota) y `Preguntar` (verde).
   - Tarjetas compactas para ofertas secundarias (tocables para promover al hero).
   - Tarjeta de ubicación con distancia estimada y botón `Cómo llegar`.
   - **Tabs accesibles (`role="tablist"`):** `Ofertas (N)`, `Servicios`, `Características` (pagos, delivery, AIPOS, horario semanal, redes, galería/videos, estadísticas), `Opiniones (N)` (Google + locales + escribir opinión).
   - **Barra sticky inferior:** botón corazón + botón verde ancho `Escribir por WhatsApp` (o `Dejar consulta` si es comunitario sin teléfono).
   - Preserva compatibilidad completa de fichas comunitarias (estilo unificado neo-pop, acceso a verificar/reclamar discreto al pie).
3. **`ChatDrawer.tsx` (Imagen 4 — Chat Optimizado):**
   - Cabecera clara blanca (`<`, avatar con punto verde online, nombre + estado, botones vitrina + llamar).
   - Strip amarillo de oferta anclada con badge rojo, título, precio y botón `Ver oferta`.
   - Hilo sobre fondo dot-grid con divisor de fecha, burbujas blanca (negocio) y negra con sombra terracota (usuario).
   - Chips de respuesta rápida en fila compacta (`¿Aceptan Cashea hoy?` destacado en verde, `¿Están abiertos?`, `¿Dónde quedan?`, `¿Hacen delivery?`), minimizables.
   - Composer compacto: fila doble `Nombre / WhatsApp` solo para invitados, input `Escribe tu mensaje…`, botón enviar cuadrado terracota y link centrado `Prefiero seguir por WhatsApp`.
4. **`LocationRadarDrawer.tsx` + `RadarBanner.tsx` (Imagen 5 — Drawer de Ubicación y Avisos):**
   - Bottom sheet en móvil / modal centrado en desktop.
   - Titular `QUE TE AVISEMOS CUANDO HAYA OFERTAS CERCA`, copy humano sin spam, ilustración SVG/CSS de radar con 3 pines flotantes, 2 filas de beneficio, botón `Activar avisos cerca de mí` (GPS + Web Push real) y enlace `Ahora no, prefiero buscar`.
   - `RadarBanner.tsx` mantiene el scheduler GPS silencioso en background y ofrece apertura rápida al drawer desde cualquier CTA `Activar avisos` / `Cerca`.
5. **`AppShell.tsx`:**
   - Topbar móvil limpia con logo, pill de ubicación (abre selector rápido de sector o drawer de ubicación), campana con contador y menú.
   - Bottom nav móvil fija de 5 ítems (`Inicio`, `Buscar`, FAB central circular `Cerca`, `Avisos`, `Mi lista`).
   - Desktop responsive coherente con el mismo sistema visual neo-pop táctil.

## 5. Criterios de Aceptación Verificables
- [ ] `npm run lint` (`oxlint src`) — 0 errores.
- [ ] `npm run typecheck` (`tsc --noEmit`) — 0 errores.
- [ ] `npm test` (`vitest run`) — tests actualizados y 100% en verde (incluyendo tests de `detectSearchIntent`, filtros VIP/Comunitarios/0% inicial y exclusión de mascotas en búsqueda de peluquería).
- [ ] `npm run build` — compilación limpia sin errores.
- [ ] Inspección visual en modo móvil (`390×844`) y desktop en vivo contra `http://127.0.0.1:5173`: las 5 vistas (`Inicio`, `Buscar`, `Vitrina`, `Chat`, `Drawer Ubicación`) fieles a los mockups y con contraste/overflow/tacto limpios.
- [ ] Detección `impeccable` ejecutada sobre los archivos modificados.
- [ ] Propuestas visuales de mejora y prompts generados/entregados al usuario.
