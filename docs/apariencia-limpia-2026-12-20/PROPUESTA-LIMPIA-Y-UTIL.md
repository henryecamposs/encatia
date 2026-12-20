# enCatia · Propuesta visual limpia y útil

**Fecha:** 20 de diciembre de 2026  
**Alcance:** revisión de la bóveda Obsidian «07 Performance apps», nueva dirección visual (inspiración Glovo + Yelp), sistema de componentes, fichas de producto y comercio, propuesta de logotipo y logos por zona, paleta, tema y plan de implementación.  
**Estado:** propuesta de diseño. No se modificó código de la app en esta iteración.

**Entregables visuales:**

- [Sistema de componentes y fichas de producto](sistema-componentes-y-fichas.png)
- [Apariencia de la app en móvil (3 pantallas)](apariencia-app-movil.png)

> Las imágenes se pueden regenerar abriendo en el navegador `sistema-componentes-y-fichas.html` o `apariencia-app-movil.html` (mismos archivos de esta carpeta). Las fotos de ejemplo son de Unsplash y se usan solo en los mockups.

---

## 1. Resumen ejecutivo

La app viene de un estilo «Catia callejera» (neo-pop): fondo con puntos, bordes negros de 2 px, sombras duras, mayúsculas condensadas y varios acentos compitiendo. Funciona para una campaña, pero para una guía de comercios de uso diario añade ruido y hace que la oferta se lea más lento.

La bóveda de Obsidian apunta a otra cosa: una app **amigable, limpia y práctica**, con referencias de Rappi, Glovo, Yelp, Cashea, Brownbook y Páginas Amarillas. La nueva dirección visual se resume en:

> **Limpio para encontrar. Útil para decidir.**

- **Limpio como Glovo:** superficies blancas, tarjetas con borde de 1 px y sombra suave, radios de 14–22 px, aire y un solo acento fuerte.
- **Útil como Yelp:** cada ficha responde lo que el usuario necesita para decidir: qué es, cuánto cuesta, a cuántos metros está, si está abierto, cómo se paga, si es confiable y cómo actuar.
- **Móvil primero:** buscador héroe, categorías circulares, mapa y lista conectados, hoja inferior y WhatsApp siempre a un toque.
- **Marca en evolución:** se conserva el ADN `en[Zona]` y el naranja; se retira la mira rasgada, Impact y Comic Sans; entra un pin con «en» + nombre de la zona en Outfit.

La propuesta mantiene los textos, roles, `aria-label` y comportamiento de escritorio que exigen las pruebas actuales. La implementación se plantea por fases (sección 8) para no romper `HomePage`, `ChatDrawer`, `user-analytics` ni el flag `__ENABLE_AUTO_NOTIF_PROMPT__`.

---

## 2. Lectura de la bóveda «07 Performance apps»

La carpeta `Conocimientos\01 - 🏢 dPana Soft\🔬 07 Performance apps` contiene una sola nota: **`01 esmasbarato.com.md`**, titulada *«Análisis de estilo visual»* (20/12/2026). Incluye 21 imágenes de referencia (Rappi, Glovo, Yelp, Cashea, Brownbook, Páginas Amarillas, mapa móvil, ficha de negocio, footer de zonas, registro, aliados, etc.).

Hallazgos que se traducen en decisiones de diseño:

| Señal de la bóveda | Decisión en esta propuesta |
|---|---|
| Rappi/Glovo: buscador protagonista y categorías visibles al entrar | Buscador héroe con voz `es-VE`, chips de un toque y categorías circulares con ícono (sin depender de fotos) |
| Yelp: ficha de comercio con foto, rating, horario, ubicación, etiquetas y acciones | Ficha de comercio con cover, verificado, estrellas, horario, dirección con distancia, tags de pago/servicio, oferta activa y acciones directas |
| Yelp: filtros en chips y lista + mapa sincronizados | Chips de filtros rápidos, pin con precio y hoja inferior en móvil; hover/tap sincroniza lista y mapa |
| Glovo: tarjetas grandes, una oferta héroe por tarjeta | `OfferCard` destacada con foto ancha, precio y ahorro protagonistas; sello rojo solo para urgencia real |
| Cashea: blanco, tarjetas grises redondeadas, acento cálido y mucho aire | Fondo `#F6F7F9`, tarjetas blancas, radios amplios, naranja como acento y amarillo suave para Cashea |
| Footer con zonas y locales cercanos | Footer con enlaces internos a zonas y comercios cercanos, más «Trabaja con nosotros» |
| Fotos del local subidas por el comercio | Galería en la ficha y acceso «Fotos» en acciones rápidas |
| Mapa móvil con hoja inferior | Pantalla Explorar: mapa arriba, pins con precio, bottom sheet con resultados y filtros siempre a mano |

**Aclaratoria sobre rendimiento:** la nota de la bóveda es de **estilo visual**, no de métricas de carga. No contiene Core Web Vitals ni datos de Lighthouse. Para hablar de rendimiento real hay que medir producción (sección 9). Lo que sí aporta la bóveda es una pista clara: menos ruido visual y menos familias tipográficas también reducen peso y mejoran la lectura.

---

## 3. Dirección visual

### 3.1 Principios

1. **Una acción principal por pantalla.** El naranja accesible se reserva para «Ver oferta», «Ver código» o el CTA de compra. WhatsApp va en verde; las secundarias en blanco con borde de 1 px.
2. **La oferta se entiende en 3 segundos.** Orden de lectura: foto → comercio → oferta → precio/ahorro → estado (abierto/distancia) → acción.
3. **Cada señal responde una duda.** ¿Abre? ¿Cómo pago? ¿Me queda cerca? ¿Es confiable? Nunca solo color: siempre texto o ícono acompañando.
4. **Superficies tranquilas.** Se eliminan el fondo punteado, los bordes negros de 2 px y las sombras duras. Borde de 1 px `#E5E7EB`, sombra suave y radios de 12–22 px.
5. **Títulos en caja de oración.** Se retiran las mayúsculas gritadas de Barlow Condensed; se conserva la jerarquía por tamaño y peso.

### 3.2 Antes → después

| Elemento | Antes («Catia callejera») | Después (limpio + útil) |
|---|---|---|
| Fondo | `#E7EAEE` con puntos | `#F6F7F9` liso, con un halo cálido muy suave en el tablero |
| Tarjetas | Borde 2 px `#121417` + sombra dura `2px 2px 0` | Superficie `#FFFFFF`, borde 1 px, sombra suave, radio 18 px |
| Títulos | Barlow Condensed, mayúsculas | Outfit 700/800, caja de oración, tracking negativo leve |
| Cuerpo | Plus Jakarta Sans | Plus Jakarta Sans (se mantiene) |
| Otras fuentes | Caveat (script) y JetBrains Mono | Se retiran del tema principal |
| Acento | Naranja + rojo + amarillo + lima compitiendo | Naranja `#FF5C33` (marca) y `#C9340E` (CTA); verde WhatsApp/abierto; rojo solo urgencia; amarillo suave Cashea |
| Marca | Mira rasgada + Impact + Comic Sans | Pin con «en» + nombre de zona en Outfit ExtraBold |
| Botones | Sombra dura, mayúsculas | Radio 12–14 px, peso 800, sin mayúsculas forzadas, un CTA primario |
| Badges | Bordes fuertes, varios estilos | Píldoras suaves con texto + color; urgencia en borde 8 px tipo sello |

---

## 4. Sistema de diseño (tokens propuestos)

### 4.1 Color

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#F6F7F9` | Fondo de app |
| `--surface` | `#FFFFFF` | Tarjetas y hojas |
| `--soft` / `--soft-2` | `#F8F9FB` / `#F2F4F7` | Grupos, inputs, placeholders |
| `--ink` | `#111827` | Textos y titulares |
| `--ink-2` | `#344054` | Texto secundario fuerte |
| `--muted` | `#667085` | Texto de apoyo (~5.0:1 sobre blanco) |
| `--muted-2` | `#98A2B3` | Placeholders y metadatos no críticos |
| `--line` | `#E5E7EB` | Bordes de 1 px |
| `--line-2` | `#D0D5DD` | Bordes de controles |
| `--brand` | `#FF5C33` | Marca, decoración, íconos sobre fondos claros (~3.1:1: no usar en texto pequeño sobre blanco) |
| `--brand-strong` | `#C9340E` | CTA y texto de acento con blanco (~5.3:1, AA) |
| `--brand-soft` | `#FFF1EB` | Fondos de acento y chips |
| `--green` | `#0B7A56` | WhatsApp y estado abierto (~5.3:1) |
| `--red` | `#D90429` | Urgencia real y favoritos (~5.2:1) |
| `--amber` | `#FFB800` | Estrellas y ratings |
| `--cashea-bg` / `--cashea-ink` | `#FFF2B8` / `#5C4400` | Sello Cashea |
| `--blue` / `--blue-soft` | `#1D5FBF` / `#EAF2FF` | Verificado |

**Tema oscuro (opcional, no por defecto):** fondo `#0E1116`, superficie `#161B22`, tinta `#F3F4F6`, borde `#2A313C`. El tema claro es el predeterminado porque la app se usa mayormente de día y en la calle. El oscuro se activa por preferencia del sistema o interruptor manual, manteniendo los mismos tokens semánticos.

### 4.2 Tipografía

- **Outfit (700/800):** marca, titulares, precios y nombres de oferta. Tracking `-0.02em` a `-0.04em`.
- **Plus Jakarta Sans (400–800):** interfaz, filtros, cuerpo y metadatos.
- Solo dos familias (antes cuatro). Cargar con `display=swap`, subset `latin` y `preconnect` a `fonts.gstatic.com`.
- Tamaños móviles de referencia: título de pantalla 26–30 px; título de oferta destacada 20–22 px; precio héroe 27–31 px; nombre en lista 14–15 px; cuerpo 12–13 px; metadatos 10–11 px.
- **No usar `text-transform: uppercase` en títulos.** Reservarlo para micro-etiquetas (eyebrows) y siempre con tracking.

### 4.3 Forma, espacio y sombra

- Radios: chips/píldoras 999 px; botones 12–14 px; inputs 12–15 px; fotos de ficha 14–18 px; tarjetas 18–22 px; hojas móviles 24 px.
- Espaciado base 4 px; padding de tarjeta 12–14 px en móvil y 16–20 px en escritorio.
- Sombra de tarjeta: `0 1px 2px rgba(16,24,40,.04), 0 7px 18px rgba(16,24,40,.055)`.
- Sombra de CTA: tinte del propio color al 20–24 %, sin negro.
- Toque mínimo: 44×44 px en controles móviles (los íconos de 34–36 px van dentro de un área de toque mayor).
- Foco visible: borde `#FF5C33` + halo `rgba(255,92,51,.18)`.

### 4.4 Iconografía

Set lineal de 24 px, trazo 2 px, extremos redondeados, un solo estilo. Los íconos de categoría van dentro de burbujas de 45–48 px con fondos tintados (naranja, azul, verde, rosa, ámbar, gris). No se usan emojis como íconos de interfaz.

---

## 5. Componentes

El tablero `sistema-componentes-y-fichas.png` muestra cuatro grupos:

1. **Búsqueda y filtros:** buscador héroe con micrófono `es-VE`, chips de filtros (Todos, Ofertas, Abierto ahora, Cashea, Con descuento, Cerca de mí), categorías circulares con ícono y chips de estado de filtros activos / orden.
2. **Botones y acciones:** primario (`#C9340E`), WhatsApp (verde), secundario (blanco con borde 1 px), íconos cuadrados (favorito, compartir, avisos con punto rojo, WhatsApp), enlace «Ver todas».
3. **Badges y señales:** Abierto / Cerrado con punto, sello `2x1 HOY`, Cashea, Verificado, distancia (`A 180 m`), Oferta, Últimos cupos; bloque de rating con estrellas; fila de métodos de pago.
4. **Navegación y campos:** mini barra superior con pin + zona + ubicación + avisos; barra inferior de 5 accesos con botón central «Cerca»; tabs internas con subrayado naranja; input con foco visible; selector de tema claro/oscuro.

### Reglas de interacción

- Un solo botón primario por tarjeta/pantalla.
- En tarjetas de oferta, WhatsApp es un botón cuadrado verde contiguo al primario (no compite en jerarquía).
- Los badges de urgencia (`2x1 HOY`, `Oferta hoy`) solo aparecen si hay vigencia real; si no, la tarjeta se ve limpia.
- Estados de oferta: **abierta** (badge verde + CTA activo), **cerrada** (badge gris + CTA «Ver horarios»), **agotada** (botón deshabilitado + aviso claro).
- En el mapa, el pin muestra el precio o el beneficio (`$6`, `$7.99`, `2x1`) y al tocarlo abre la ficha sin perder la búsqueda.

---

## 6. Fichas de producto y comercio

### 6.1 Oferta en lista (resultados, búsqueda y mapa)

- Miniatura cuadrada de 94 px (o 82 px en móvil) con radio 14 px.
- Línea de comercio: logo/letra, nombre, check verificado si aplica.
- Título de oferta en Plus Jakarta Sans 800, precio en Outfit 800 con precio anterior tachado y chip de ahorro verde.
- Metadatos en una línea: estado abierto, distancia, chips (Cashea).
- Pie con sello de urgencia a la izquierda y acciones a la derecha.
- Variante compacta sin foto grande para listas densas en el mapa o el bottom sheet.

### 6.2 Oferta destacada (home y descubrimiento)

- Foto ancha (16:9 aprox.) con chip de oferta arriba a la izquierda y favorito arriba a la derecha.
- Cuerpo con comercio + categoría + zona + rating, título de oferta, precio grande + precio anterior + ahorro, descripción corta, estado/distancia/Cashea y CTA principal + WhatsApp.
- Una sola oferta héroe por tarjeta, como Glovo.

### 6.3 Ficha de comercio (estilo Yelp)

- Cover con chip «Verificado» y favorito.
- Nombre, categoría, rating con estrellas y número de reseñas.
- Horario y distancia en una línea; dirección completa con ícono de pin y tiempo caminando.
- Tags útiles: Cashea, Delivery, Pago Móvil, Para llevar.
- Franja «Oferta en este local» que lleva directo al detalle.
- Acciones: «Preguntar» (WhatsApp) y «Ver vitrina»; debajo, acciones rápidas: Llamar, Cómo llegar, Compartir, Fotos.

### 6.4 Detalle de oferta (estilo Cashea limpio)

- Cabecera del comercio con acciones (compartir, favorito) y tabs (Oferta, Servicios, Reseñas, Cómo llegar).
- Bloque héroe de la oferta con sello, vigencia, título, precio/ahorro, descripción y métodos de pago antes del CTA.
- CTA principal «Ver código» + «Preguntar» en verde suave.
- Fila de ubicación con «Cómo llegar».
- Bloque «Más de este local» (por ejemplo, «0% inicial con Cashea»).

Los datos de ejemplo vienen del seed real de Catia: «El Campanario de Catia», «Barbería El Bulevar», «Panadería Plaza Sucre», «Afeitado + Corte 2x1 Hoy» (`Hoy $6`), «Pollo asado solo» (`$7.99`), «Combo Desayuno» (`$4`).

---

## 7. Marca: logotipo y logos por zona

### Recomendación: evolución, no ruptura

Sí conviene cambiar el logotipo y unificar los logos por zona, pero **conservando** dos activos de marca: el nombre `en[Zona]` y el naranja. El problema actual no es el concepto, es la ejecución:

- La mira rasgada + Impact + Comic Sans conviven con la nueva dirección limpia y abarrotan el encabezado.
- Cada zona tiene un SVG distinto (`encatia`, `enchacao`, `enpetare`, `enelsilencio`, `enelvalle`, `enmaiquetia` en versiones light/dark) que replica el mismo ruido y es costoso de mantener.
- En móvil, el logo compite con el buscador y la ubicación.

### Propuesta: pin «en» + zona

- **Símbolo:** pin de mapa naranja `#FF5C33` con las letras «en» en blanco (Outfit ExtraBold).
- **Wordmark:** nombre de la zona en Outfit ExtraBold, tracking `-0.04em`. Ejemplo: `[pin en] Catia`.
- **Un solo componente `ZoneLogo`** con prop `zone` alimenta todas las zonas, el favicon, el ícono de app, la cabecera web, el footer de zonas y redes.
- **Variantes:** light (tinta `#111827`), dark (texto `#F3F4F6`), y un símbolo suelto para favicon/avatar.
- **Qué se retira:** mira táctica, Impact, Comic Sans, subtítulos decorativos dentro del logo.
- **Qué se conserva:** nombre `en[Zona]`, naranja de marca y el concepto de «pin» (que además conecta con mapa y cercanía, el corazón del producto).

### Migración técnica sugerida

1. Crear `src/components/brand/ZoneLogo.tsx` (SVG inline del pin + wordmark) con tests de render por zona y modo.
2. Mantener temporalmente `ZoneCrosshairLogo.tsx`, `EnCatiaLogo.tsx` y los SVG actuales como alias de compatibilidad.
3. Regenerar `public/brand/en{zona}-{light,dark}.svg` y los PNG oficiales con el mismo sistema; actualizar `logo_url` en `DEFAULT_ZONES` (`src/domain/constants.ts`) sin cambiar dominios ni slugs.
4. Actualizar favicon y manifest (iconos 192/512) con el pin «en».
5. Revisar `LocalNetworkLogo` y `EsMasBaratoLogo` para que la red dPana comparta el mismo lenguaje cuando aparezcan juntos.

---

## 8. Plan de implementación por fases

Cada fase busca ser independiente y verificable con las pruebas existentes.

| Fase | Qué se hace | Archivos principales | Criterio de salida |
|---|---|---|---|
| 0. Aprobación | Validar dirección, logo y paleta con el equipo | Este documento + PNG | Visto bueno a la propuesta |
| 1. Tokens y base | Reemplazar tokens neo-pop por los nuevos; retirar puntos, sombras duras y fuentes sobrantes; ajustar radios y foco | `src/index.css`, `index.html` (carga de fuentes) | Tokens nuevos documentados; sin regresiones visuales en escritorio |
| 2. Shell y navegación | Barra superior con `ZoneLogo` + ubicación + avisos; barra inferior móvil de 5 accesos; tabs | `src/components/layout/AppShell.tsx`, `ZoneLogo.tsx` | Navegación y `aria-label` existentes intactos |
| 3. Home y filtros | Buscador héroe, chips, categorías circulares, banner de cercanía, secciones de ofertas | `src/features/directory/HomePage.tsx`, `DirectoryFiltersControls.tsx`, `src/stores/useAppStore.ts` | Pruebas de `HomePage` en verde; textos y roles exactos preservados |
| 4. Tarjetas y fichas | Restilizar `OfferCard`, `BusinessCard`, `CompactBusinessCard`; nueva ficha de comercio y detalle de oferta | `src/features/directory/OfferCard.tsx`, `BusinessCard.tsx`, `BusinessDetailPage.tsx`, `CompactBusinessCard.tsx` | Lista, destacada, compacta y ficha revisadas en móvil y escritorio |
| 5. Mapa + lista | Pins con precio, sincronización hover/tap, bottom sheet móvil | Componentes de mapa/explorar | Lista y mapa comparten selección y filtros |
| 6. Resto de UI | `ChatDrawer`, `RadarBanner`, banner de notificaciones, footer con zonas y «Trabaja con nosotros» | `src/features/chat/ChatDrawer.tsx`, `src/features/radar/RadarBanner.tsx` | Pruebas de `ChatDrawer` y `user-analytics` en verde; flag `__ENABLE_AUTO_NOTIF_PROMPT__` operativo |
| 7. Tema oscuro | Activar variante oscura por preferencia o interruptor | `src/index.css` (`.dark`), selector en ajustes | Contraste AA en ambos temas |
| 8. Medición y pulido | Lighthouse, pruebas en dispositivo real, ajustes de rendimiento | — | KPIs de la sección 10 medidos |

**Restricciones que se mantienen en todas las fases:**

- No cambiar textos visibles, `aria-label`, roles ni nombres accesibles que las pruebas existentes verifican.
- Mantener el comportamiento de escritorio y los flujos de chat/notificaciones.
- No tocar el contrato de la API (`RankedOffer` y campos de distancia/horario/pagos ya ampliados).
- Respetar `prefers-reduced-motion`.

---

## 9. Rendimiento

### Lo que dice (y no dice) la bóveda

La nota de «07 Performance apps» analiza estilo visual, no tiempos de carga. No hay LCP, INP, CLS ni puntuaciones de Lighthouse en la bóveda. Cualquier promesa de rendimiento debe partir de una medición real de `app.esmasbarato.com`.

### Señales observadas fuera de la bóveda

- En una prueba puntual en headless, la API `api.esmasbarato.com` tardó entre 7 y 16 segundos en responder. Si se confirma en producción, **la latencia del backend es el mayor cuello de botella**, muy por encima de CSS o fuentes. Hay que medir TTFB y tiempo de respuesta por endpoint, y considerar caché/CDN para catálogo, zonas y ofertas.
- La propuesta reduce cuatro familias tipográficas a dos y elimina texturas/sombras costosas, pero eso solo ahorra algunos KB; no sustituye la medición de red.

### Recomendaciones concretas

1. **Fuentes:** dos familias, pesos necesarios (Outfit 700/800; Plus Jakarta Sans 500/600/700/800), `display=swap`, `preconnect` y, si se autoalojan, subset `latin` en WOFF2 con `font-display: swap`.
2. **Imágenes de ofertas y comercios:** servir miniaturas redimensionadas (por ejemplo 96, 200 y 400 px) en AVIF/WebP, con `width`/`height` explícitos para evitar CLS y `loading="lazy"` + `decoding="async"` fuera de la primera pantalla. La foto héroe de la primera tarjeta sí se carga con prioridad (`fetchpriority="high"`).
3. **CSS:** tokens semánticos y utilidades; evitar sombras grandes o `backdrop-filter` masivo en listas largas. Mantener el CSS crítico en línea si el build lo permite.
4. **JS y mapa:** cargar el mapa de forma diferida (solo al abrir Explorar o al tocar «Ver mapa»), no en el primer render de Inicio. Virtualizar o paginar listas largas.
5. **Estados de carga:** skeletons con la misma geometría de la tarjeta final para reducir CLS y percepción de espera. Manejar error de red con reintento visible.
6. **Medición:** instalar `web-vitals` o equivalente y registrar LCP, INP y CLS por ruta y tipo de conexión; correr Lighthouse móvil (Moto G / 4G simulada) antes y después de cada fase.
7. **Backend:** medir y cachear las respuestas más usadas (zonas, categorías, ofertas cercanas). Un cache en CDN para datos públicos puede bajar el tiempo de carga más que cualquier cambio visual.

### Metas sugeridas (a validar con línea base)

| Métrica | Meta móvil |
|---|---|
| LCP | < 2.5 s (p75) |
| INP | < 200 ms (p75) |
| CLS | < 0.1 (p75) |
| Peso inicial de fuentes | < 120 KB WOFF2 total |
| Lighthouse Performance móvil | ≥ 90 tras optimizar backend e imágenes |

---

## 10. Cómo medir el éxito del rediseño

- **Descubrimiento:** porcentaje de sesiones que usan búsqueda o categorías; tiempo hasta el primer toque en una oferta o comercio.
- **Decisión:** tasa de apertura de ficha desde lista/mapa; uso de «Cómo llegar», «Preguntar por WhatsApp» y «Ver código».
- **Confianza:** interacción con reseñas, métodos de pago y sellos de verificado.
- **Retención:** usuarios que vuelven a abrir la app en 7 días.
- **Rendimiento:** Core Web Vitals y latencia de API (sección 9).

Se recomienda comparar 2 semanas antes y 2 semanas después de cada fase, segmentando por dispositivo (móvil/escritorio) y por zona.

---

## 11. Decisiones que se piden al equipo

1. **Logo:** ¿se aprueba la evolución a pin «en» + zona en Outfit, retirando mira rasgada, Impact y Comic Sans?
2. **Paleta:** ¿se adopta el tema claro limpio con `#C9340E` como CTA y se deja el oscuro como opción?
3. **Prioridad de implementación:** ¿empezamos por tokens + Home + tarjetas (fases 1–4) o por la ficha de comercio y el mapa?
4. **Medición de rendimiento:** ¿autorizamos una medición formal de `app.esmasbarato.com` (Lighthouse + Web Vitals + tiempos de API) para fijar línea base?

---

## Anexo · Archivos de esta iteración

| Archivo | Descripción |
|---|---|
| `sistema-componentes-y-fichas.png` | Tablero 1920 px (render 1.5×): componentes, fichas de producto/comercio, marca, color y tema |
| `sistema-componentes-y-fichas.html` | Fuente editable del tablero |
| `apariencia-app-movil.png` | Tres pantallas móviles: Inicio, Explorar (mapa + lista), Ficha/detalle de oferta |
| `apariencia-app-movil.html` | Fuente editable de las pantallas |
| `assets/*.jpg` | Fotos de ejemplo (Unsplash) usadas solo en los mockups |

Los documentos previos de auditoría y benchmark siguen disponibles en `docs/ux-audit-mobile-2026-12-19/` y `docs/analisis-mercado-2026-12-20/`.
