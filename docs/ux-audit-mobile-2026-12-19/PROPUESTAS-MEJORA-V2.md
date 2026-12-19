<!-- Fecha y hora: 2026-12-19 05:07:00-04:00 (America/Caracas) -->
# Propuestas de Mejora UX/UI v2 y Prompts para Iteración Visual — enCatia

## 1. Skills Instaladas y Aplicadas
- **Nuevas instaladas hoy (`skills.sh`, verificadas Safe / 0 alerts):**
  - `design-systems-frontend-architecture` (`hueyexe/frontend-agent-skills`) — tokens semánticos, contratos de componentes y layout responsivo.
  - `ux-designer` (`szilu/ux-designer-skill`) — flujos de búsqueda < 3 s, accesibilidad WCAG 2.2 y microcopy para usuarios inexpertos.
- **Ya disponibles y aplicadas:**
  - `impeccable` v4.0.2 (detector mecánico en `0` alertas sobre los 9 archivos intervenidos)
  - `design-taste-frontend`
  - `frontend-design`
  - `mobile-native` (`100dvh`, `safe-area-inset-*`, `touch-action: manipulation`, inputs `>= 16px`, hover protegido por `@media (hover: hover) and (pointer: fine)`, `overscroll-behavior: contain`)
  - `web-design-guidelines`

## 2. Qué Ya Quedó Implementado Hoy (`specs/28-rediseno-ui-neo-pop-tactil-y-flujo-3s.spec.md`)
1. **Sistema Visual Neo-Pop Táctil Unificado:** Fondo concreto con patrón dot-grid (`#E7EAEE` / dark `#121417`), bordes tinta `1.5px–2px`, sombras duras desplazadas (`2px–3px`), tipografía `Barlow Condensed` (uppercase en titulares y precios) + `Plus Jakarta Sans`, paleta AA (`#C4330C`, `#0B7A56`, `#D90429`, `#FFF6D6`, `#FDE8EC`, `#E6F0FB`).
2. **Inicio (`HomePage.tsx` — Imagen 2):** Hero search con micrófono `es-VE` y limpieza en 1 toque; barra completa de filtros de ofertas (**Ofertas cerca**, **Con descuento**, **Cashea**, **0% inicial**, **VIP**, **Comunitarios**, **Verificados**, **Abierto ahora**, **Delivery**, **Pago Móvil** + categorías); cinta contextual crema (`Estás en Plaza Sucre · N ofertas cerca`) conectada al drawer de ubicación; tarjetas inline compactas con monogramas estilizados; sección **Explora por categoría** (6 baldosas pastel).
3. **Búsqueda Enfocada (`HomePage.tsx` — Imagen 1):** Motor semántico natural (`src/domain/semantic-search.ts`) que entiende `"repara faros del carro"`, `"peluqueria con descuentos"` (excluyendo mascotas), `"pollos mas economicos"`, `"donde bebo con cashea"` y `"cashea sin inicial"`; debounce `100ms`; tarjetas tipadas (`OFERTA` / `NEGOCIO`); selector de orden (**Más cercanos**, **Más relevantes**, **Más económicos**, **Mejor calificados**); caja punteada de sugerencias; banner **Ver resultados en el mapa**.
4. **Vitrina (`BusinessDetailPage.tsx` — Imagen 3):** Header contextual propio en móvil; **Oferta Hero Banner above-the-fold** con precio grande, badges de pago, imagen ampliable (Spec 23) y botones **Ver código** + **Preguntar**; ofertas secundarias intercambiables al hero; tarjeta de distancia/mapa; **Tabs (`Ofertas`, `Servicios`, `Características`, `Opiniones`)**; barra inferior sticky móvil (corazón + **Escribir por WhatsApp**).
5. **Chat Optimizado (`ChatDrawer.tsx` — Imagen 4):** Cabecera blanca con avatar + punto verde en vivo + accesos vitrina/llamar; strip crema de oferta anclada; burbujas blanca/negra con sombra dura; chips rápidos compactos (`¿Aceptan Cashea hoy?`, `¿Están abiertos?`, `¿Dónde quedan?`, `¿Hacen delivery?`); composer compacto + **Prefiero seguir por WhatsApp**.
6. **Drawer de Ubicación y Avisos (`LocationRadarDrawer.tsx` — Imagen 5):** Bottom sheet táctil en móvil / modal en desktop con ilustración concéntrica de radar, beneficios en lenguaje simple, botón **Activar avisos cerca de mí** (GPS + Web Push real) y salida **Ahora no, prefiero buscar**.

## 3. Siguientes Mejoras de Alto Impacto (Propuesta v2)
1. **Vista Dividida Desktop (Feed + Mapa Leaflet en vivo):** Al entrar desde PC (`>= 1024px`), fijar el mapa en la columna derecha (42%) sincronizado con las tarjetas de la izquierda (58%) para que el usuario vea dónde queda cada oferta sin saltar de página.
2. **Modo Caminando con Radio Configurable (200 m / 300 m / 500 m):** Tira compacta con interruptor `ON/OFF` y mini-mapa inline en móvil que traza ruta peatonal hacia los 3 locales más cercanos con oferta activa.
3. **Búsqueda por Foto / Audio Corto (Multimodal):** Junto al micrófono en el buscador, botón de cámara para fotografiar un repuesto o faro dañado y sugerir talleres compatibles.
4. **Atajos por Necesidad en 1 Toque (Home Cold-Start):** Cuando el usuario es nuevo y no sabe qué escribir, ofrecer 3 chips situacionales debajo del buscador: `"Comer barato"`, `"Sin inicial (Cashea)"`, `"Reparar carro"`.
5. **Unificación de Copy e Ilustración en el Mockup Móvil v2:** En la imagen conceptual generada corregir `"Calle Colombis"` → `"Calle Colombia"` y alinear el radio del banner (`300 m`) con la píldora activa (`< 500 m` → `< 300 m`).

## 4. Prompts Listos para Generar Variantes con IA de Imagen

### Prompt A — Billetera de Cupones QR en Mostrador (Móvil)
```text
Flat front-facing mobile app UI mockup (9:19.5 vertical phone screen, no hands, no perspective tilt), app "enCatia" (Caracas, Venezuela). Latin neo-pop tactile style: light concrete gray #E7EAEE dotted background, pure white cards with 2px solid #121417 border and hard 3px bottom-right offset shadow, condensed uppercase display headings (Barlow Condensed ExtraBold), rounded sans body (Plus Jakarta Sans), terracotta #C4330C, emerald #0B7A56, flash red #D90429, yellow #F5E027, soft cream #FFF6D6.

Screen: "MI BILLETERA DE CUPONES". Header with back button "<", bold uppercase title "MIS CUPONES GUARDADOS (3)", subtitle "Preséntalos en caja antes de pagar". Featured active coupon hero card: bright red badge "VÁLIDO HOY · 2x1", bold title "POLLO ASADO SOLO — $7.99", merchant "El Campanario · Plaza Sucre · a 180 m", big crisp black-and-white QR code centered in a dashed box with code "ENC-POL799" in monospace, green button "Cómo llegar" and terracotta button "Abrir chat". Below: two compact stacked coupon tickets ("0% inicial Cashea · Electroauto" and "20% Farmatodo · Cupón") with scissors-cut dashed side notches. Bottom nav bar with 5 icons and elevated circular terracotta radar button "Cerca". Zero gradients, zero glassmorphism, authentic crisp Spanish text.
```

### Prompt B — Pantalla de Bienvenida Ultra-Rápida (< 3 s para usuarios inexpertos)
```text
Flat front-facing mobile app UI mockup (9:19.5 vertical phone screen, no hands, no tilt), app "enCatia" (hyperlocal deals directory in Catia, Caracas). Same tactile neo-pop concrete style (#E7EAEE dot-grid, 2px #121417 borders, hard offset shadows, Barlow Condensed uppercase + Plus Jakarta Sans, #C4330C, #0B7A56, #D90429, #F5E027, #FFF6D6).

Screen: First-time "ENCUENTRA EN 3 SEGUNDOS". Clean giant condensed headline "¿QUÉ NECESITAS AHORITA?". Giant 56px search input "¿Ej. pollo barato, faros, peluquería?" with orange microphone button. Below: 2x3 grid of bold tactile pastel quick-intent cards with simple icons: "Comer por menos de $5" (peach), "Pagar con Cashea 0%" (soft pink), "Arreglar carro / moto" (light blue), "Barbería y belleza hoy" (lavender-pink), "Farmacia abierta" (mint green), "Algo con delivery" (warm yellow). Bottom cream card: "📍 Estoy caminando por Catia — Avísame de ofertas cerca" with terracotta button "Activar avisos". Crisp, friendly, accessible for first-time mobile users. No gradients, no glassmorphism.
```
