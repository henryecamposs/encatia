# Auditoría UX/UI móvil · enCatia
**Fecha:** 19 de diciembre de 2026 · **Viewport analizado:** 390 × 844 (móvil, DPR 2, UA iPhone) · **Datos:** API en vivo `api.esmasbarato.com` · **Servidor local:** http://127.0.0.1:5173

## 1. Resumen ejecutivo

La app tiene una identidad visual fuerte y coherente (estilo "urbano/brutalista": Barlow Condensed, bordes negros de 1.5–2 px, sombras duras, naranja `#FF5C33`, modo claro "Concreto"). Sin embargo, **en móvil el flujo real del usuario que camina por Catia está roto en 4 puntos críticos**:

1. **La capa "cerca de mí" y las notificaciones automáticas son invisibles en móvil.** `RadarBanner` (GPS + push) y las píldoras de categorías/filtros rápidos viven dentro del bloque `hidden sm:block` de `HomePage.tsx` (~L529, `<RadarBanner />` en L690). El usuario que camina solo ve un FAB naranja flotante que tapa contenido.
2. **La primera pantalla no responde las preguntas del usuario en ≤ 3 s.** Al entrar, un modal de notificaciones cubre toda la pantalla; al cerrarlo, se ven tarjetas de oferta gigantes (~530 px cada una) con CTAs repetidos y sin distancia ni jerarquía clara de "qué gano yo". La búsqueda tarda **~5.3 s** en mostrar resultados (5270 ms medidos) y la carga inicial de ofertas **~7.5 s** en caché fría (744 ms hasta DOM).
3. **La búsqueda no entiende la intención ni limpia los resultados.** "peluquería" devuelve 0 ofertas y 0 verificados, y termina mostrando una ficha comunitaria no relacionada (`@tus_consentidospets`, "PELUQUERO", Los Flores) con CTAs de administración ("Verificar comercio", "Reclamar comercio") expuestos al visitante. "donde bebo con cashea" devuelve las 3 ofertas sin filtrar.
4. **El micrositio del negocio y el chat esconden la acción principal.** En `/comercio/el-campanario-de-catia` la primera oferta aparece en y≈869 px (más de una pantalla de scroll); el chat abre con un strip de oferta, 3 sugerencias y 2 campos de identidad antes de que el usuario pueda escribir.

**Traducción de negocio:** cada paso extra y cada tarjeta sin distancia reducen la probabilidad de que alguien parado en el Bulevar de Catia llegue a "ver oferta → preguntar → comprar".

---

## 2. Evidencia medida

| Métrica | Valor | Archivo |
|---|---|---|
| Tiempo hasta DOM (caché fría) | 744 ms | `capturas/metricas-busqueda.json` |
| Tiempo hasta 1ª oferta visible (caché fría) | 7 500 ms | `capturas/metricas-busqueda.json` |
| Búsqueda "pollos" → resultados pintados | 5 270 ms | `capturas/metricas-tecnicas.json` |
| Recarga en caliente | 3 648 ms | `capturas/metricas-tecnicas.json` |
| Inputs con font-size < 16 px | 2 (búsqueda 14 px, select 12 px) → riesgo de zoom iOS | `capturas/metricas-tecnicas.json` |
| Controles táctiles con algún lado < 44 px | 307 | `capturas/metricas-tecnicas.json` |
| Imágenes sin `alt` | 0 de 56 ✅ | `capturas/metricas-tecnicas.json` |
| Scroll horizontal | No ✅ | `capturas/metricas-tecnicas.json` |
| Contrastes insuficientes detectados | Botones naranja con texto blanco **3.07:1** (texto 11–12 px), badge "Verificado" 1.14:1, badges "Delivery" 1.14:1, hashtags 2.78:1 | `capturas/metricas-tecnicas.json` |
| Primera oferta en el micrositio | y = 869 px | `capturas/metricas-micrositio.json` |
| Altura documento micrositio móvil | 3 929 px | `capturas/metricas-micrositio.json` |
| Categorías duplicadas en filtros | "Abogado" ×2 | `capturas/metricas-busqueda.json` |

### Capturas de la app actual
Todas en `capturas/`:
- `01-home-primera-visita-modal.png` → modal de notificación que tapa la pantalla al entrar.
- `02-home-primera-visita.png` / `03-home-ofertas.png` → primer viewport tras cerrar: solo se ve el inicio de las ofertas; cero cercanía, cero distancia.
- `04-home-verificados.png` → negocios verificados recién en y≈1 382 px.
- `05-home-directorio-comunitario.png` → directorio comunitario con tarjetas altas repetidas (logo-marca de agua "en CATIA"), teléfonos en formato crudo (`584149040334`), 3 CTAs compitiendo.
- `06-filtros-movil.png` → bottom-sheet solo accesible desde el FAB.
- `07-busqueda-peluqueria.png`, `08-busqueda-cashea.png`, `09-busqueda-pollos.png` → fallos de relevancia y estados vacíos.
- `10-micrositio-negocio-top.png` … `13-micrositio-horario-footer.png` → micrositio.
- `14-chat-directo.png`, `15-menu.png`, `16-home-cargando-skeletons.png`.

---

## 3. Hallazgos detallados (severidad)

### 🔴 P0 — Bloquean el caso de uso "caminando por Catia"

**H1. GPS y notificaciones push no existen en móvil.**
- `RadarBanner.tsx` pide geolocalización (`navigator.geolocation.getCurrentPosition`, L132) y luego push, pero `HomePage.tsx` lo renderiza en L690 dentro de la sección `hidden ... sm:block` (L~529) que solo se muestra desde `sm` (≥ 640 px).
- No hay ningún otro punto de entrada en móvil para activar avisos por cercanía. El botón de campana del header abre un panel de notificaciones, no la activación de push/GPS.
- **Impacto:** el deseo #1 del usuario ("que me lleguen las ofertas automáticamente mientras camino") no tiene camino en teléfono.

**H2. El modal de notificación de primera visita interrumpe antes de dar valor.**
- En la primera visita se auto-abre el panel de notificaciones a pantalla completa (`AppShell.tsx`) sin haber mostrado una sola oferta ni explicado el beneficio. El CTA es "Cerrar".
- **Impacto:** fricción inmediata + un "No" de permisos difícil de recuperar.

**H3. La búsqueda no prioriza por distancia ni entiende intención.**
- "pollos" devuelve 2 ofertas, incluida la de Cashea 0% (no relacionada por producto), más 1 negocio y entradas comunitarias irrelevantes.
- "donde bebo con cashea" devuelve las 3 ofertas sin filtrar (stopwords y frase natural no se procesan; `semantic-search.ts` normaliza y expande por tokens, pero no requiere que "cashea" + intención se cumpla).
- "peluquería" → 0 resultados en ofertas/verificados; el directorio comunitario devuelve una ficha que ni siquiera está en Catia (Los Flores / 23 de Enero) y con teléfono `584141231974`. Al visitante se le muestran CTAs de admin: **"Verificar comercio"** y **"Reclamar comercio"**.
- **Impacto:** el usuario concluye "aquí no hay lo que busco" cuando el problema es el índice y el ranking.

**H4. En el micrositio del negocio, la oferta no está above-the-fold.**
- Primer viewport = hero con logo de fondo + badges solapados + metadatos de admin ("Inscrito el 08-dic., 08:50 p. m."), stats vacías ("Sin calificaciones (0 opiniones)", "Me gusta 1"), 3 botones ("Guardar en Mi Lista", "Calificar y opinar"). La primera oferta real está en **y≈869 px**.
- Los CTA primarios del negocio (ver código, preguntar, WhatsApp) están repartidos al final de la página; no hay barra inferior sticky.
- Horario: los 7 días salen "Cerrado" porque el negocio no configuró horarios → el usuario no sabe si está abierto. Debe mostrarse "Horario no registrado" en vez de "Cerrado".

### 🟠 P1 — Fricción alta en conversión

**H5. Primer viewport del home sin propuesta de valor ni cercanía.**
- Header sticky ~108 px con 2 filas (logo + Publicar + burger + campana; buscador 204 px + select de sector). El input de búsqueda trunca el placeholder ("¿Qué buscas hoy en C…"), sin `aria-label`, y con debounce 350 ms + mínimo 3 caracteres.
- Tras cerrar el modal, solo se ven tarjetas de ofertas enormes (~530 px) con 3 CTAs cada una ("Descubrir código", "Chat directo", "Ver vitrina"), sellos "NO PAGUES HOY"/"VIP" y una imagen fallback de logo. Sin distancia, sin horario, sin categoría, sin badge de verificado en la tarjeta de oferta.
- El usuario no ve "¿está cerca de mí?", "¿está abierto?", "¿acepta Cashea?" en una sola mirada.

**H6. FAB flotante de búsqueda/filtros tapa contenido y duplica la búsqueda.**
- El botón naranja fixed bottom-right se superpone a tarjetas y textos durante todo el scroll. Al abrir el bottom-sheet `role="dialog"` repite el buscador, el select de sector y añade categorías con "Abogado" duplicado y un "…" que abre otro modal.
- En `AppShell.tsx` el header y el sheet mantienen estados de búsqueda/filtros duplicados → el usuario pierde el contexto.

**H7. El chat móvil abre "al revés": primero identidad y sugerencias, luego conversación.**
- `ChatDrawer.tsx` es overlay full-screen. Arriba: header oscuro + strip de oferta. Centro: área vacía grande. Abajo (antes del composer): 3 chips de preguntas sugeridas + botón verde enorme "¿Prefieres WhatsApp? Seguir chat directo por WhatsApp", luego inputs "Tu nombre*" y "Tu WhatsApp (opcional)", y por último el campo de mensaje (placeholder pequeño).
- En 844 px de alto, el primer mensaje del usuario queda en el tercio inferior; el foco visual es WhatsApp (sacar al usuario de la app). Pedir nombre y teléfono *antes* de la primera respuesta sube la fricción.

**H8. Contraste y legibilidad insuficientes en elementos clave.**
- Naranja `#FF5C33` con blanco = **3.07:1** en texto de 11–12 px (falla WCAG AA 4.5:1): botón "Publicar", CTA "Chat directo" de ofertas, banners push.
- Badges "Verificado" (texto oscuro sobre fondo `oklab` claro translúcido) = **1.14:1**; "Delivery" = 1.14:1; hashtags a 10 px = 2.78:1.
- Uso de 10–11 px para información operativa (horario, "quedan X días", dirección).

**H9. Accesibilidad táctil y de teclado.**
- 307 controles con un lado < 44 px (chips de 26–32 px, X de cerrar, iconos de 30 px).
- Inputs con font-size 14 px y 12 px provocan zoom automático en iOS al enfocar.
- Sin `:focus-visible` visible en varios controles, sin `aria-label` en el buscador del header; algunos `aria-expanded` existen pero el estado activo de filtros es solo color.
- Sin `prefers-reduced-motion`, `overscroll-behavior`, `-webkit-tap-highlight-color: transparent`, `touch-action` ni `viewport-fit=cover` / `env(safe-area-inset-*)` en `index.css` / `index.html` → en iPhone real la barra inferior/inferior del sheet puede quedar bajo el notch/home indicator, y hay flashes grises al tocar.

**H10. Menú público mezclado con herramientas internas.**
- El drawer muestra "Modo Claro (Concreto) + Cambiar", "Explorar Catia", **"Mi Negocio (PIN)"**, **"Admin Campo"**, "Más zonas". Un visitante ve entradas que no le corresponden; "Modo oscuro" no está descubrible.

### 🟡 P2 — Pulido y confianza

**H11. Datos sucios visibles al usuario.**
- Teléfonos sin formato (`584149040334`), direcciones largas truncadas, categoría "PELUQUERO" para una cuenta de mascotas, entradas comunitarias fuera de la zona. El usuario juzga la credibilidad del directorio en 2 segundos por esto.
- En micrositio: "Inscrito el 08-dic., 08:50 p. m." y "Ficha registrada… / Reclamar comercio" son metadatos internos que no aportan al comprador.
- Emojis/símbolos decorativos en algunos CTA ("→", emoji de fuego en filtros) compiten con iconografía Lucide.

**H12. Rendimiento percibido.**
- Skeletons visibles ~4–7 s en frío. Pese a tener la API externa, se puede: cachear en `localStorage`/React Query `placeholderData`, mostrar primero las ofertas en caché y revalidar, reducir el peso de imágenes fallback repetidas (misma URL cargada N veces), y priorizar `fetchpriority="high"` en la primera imagen.
- Advertencia de consola: fallo de WebSocket push (revisar si el fallback a polling está cubierto).

**H13. 404 de recurso y `theme-color` desalineado** (`#E3E6EA` vs fondo real `#E7EAEE`; el color de la barra del navegador móvil debe coincidir con el header).

---

## 4. Propuesta de rediseño móvil ("Caminando por Catia")

> Principio rector: **una pantalla = una decisión**. El usuario caminando tiene 3 segundos y una mano ocupada. Toda tarjeta debe responder: *qué es · a cuánto · a cuántos metros · está abierto · puedo pagar como quiero*.

Los mockups de alta fidelidad están en `imagenes/` (capturas 2×, 780×1688, mismo sistema visual de marca):

| Mockup | Pantalla | Qué cambia |
|---|---|---|
| `imagenes/01-propuesta-inicio.png` | **Inicio** | Header de 52 px (logo + píldora de sector "Plaza Sucre" + campana). Buscador grande (48 px, fuente 16 px) con micrófono. Chips horizontales: **Ofertas cerca** (activo), Cashea, Abierto ahora, Comida, Auto. **Barra de contexto ámbar**: "Estás en Plaza Sucre · 12 ofertas a menos de 500 m [Activar avisos]". Título "Ofertas cerca de ti". Tarjetas compactas (~130 px) con miniatura 58 px, nombre + **distancia** (180 m), precio grande + tachado, título de oferta en una línea, fila meta (Abierto · Cashea) y **solo 2 acciones**: botón chat icono + "Ver oferta". Grid de 6 categorías con iconos en cuadros de color. **Bottom nav de 5 pestañas** con FAB central "Cerca" (radar). |
| `imagenes/02-propuesta-busqueda.png` | **Búsqueda** | Campo activo con borde naranja y botón limpiar. Chips de refinamiento (Cerca de mí en verde activo, Con descuento, Cashea, Abierto ahora, Verificados). Encabezado "Resultados cerca de ti · 2 ofertas y 1 negocio · menos de 1 km" + orden "Más cercanos". Resultados unificados tipados (OFERTA / NEGOCIO) con distancia. Bloque "¿Buscabas otra cosa?" con sugerencias tocables. Franja "Ver resultados en el mapa · 3 lugares a menos de 10 min caminando". Bottom nav. |
| `imagenes/03-propuesta-vitrina.png` | **Vitrina del negocio** | App bar 52 px con volver, nombre y compartir. Cabecera compacta: logo 52 px + H1 + "Abierto hasta 9:00 p. m. · a 180 m de ti · ★ 4.5". **Hero de oferta above-the-fold**: sello "OFERTA HOY", "Quedan 4 días", título grande, precio $7.99 / tachado $12 / "Ahorras $4", descripción corta, chips de pago (Cashea 0% inicial, Pago Móvil, Efectivo $, Punto de venta) y dos CTA grandes: **Ver código** (primario) y Preguntar (verde suave). Segunda oferta en fila compacta, tarjeta de ubicación con "Cómo llegar", tabs Ofertas/Servicios/Opiniones. **Barra inferior sticky**: corazón guardar + **Escribir por WhatsApp** (verde). |
| `imagenes/04-propuesta-chat.png` | **Chat** | Header 62 px con avatar + estado en vivo + iconos vitrina y llamada. Strip de oferta contextual con "Ver oferta". Conversación real visible (burbujas negras del usuario, blancas del negocio, con hora y ✓✓). Preguntas rápidas en 2 filas de chips **debajo** de los mensajes. Composer fijo abajo: nombre y WhatsApp como campos inline compactos (se recuerdan tras el primer envío), campo de mensaje de 46 px (16 px) + botón enviar naranja. Enlace discreto "Prefiero seguir por WhatsApp" al pie. |
| `imagenes/05-propuesta-avisos-cerca.png` | **Sheet de avisos cerca** | Bottom sheet (en vez de modal a pantalla completa) con visual de radar y 3 negocios cercanos, propuesta de valor honesta ("solo si hay una oferta a menos de 500 m. Sin spam. Puedes apagarlo cuando quieras"), CTA grande **"Activar avisos cerca de mí"** y escape claro "Ahora no, prefiero buscar". Se dispara *después* de que el usuario vea la primera oferta o toque una oferta, no en la primera visita. |

### Sistema de diseño propuesto (se mantiene la marca, se corrige el contraste)
- **Naranja CTA:** usar `#C9340E` (ratio ≥ 5.0 con blanco) para texto/botones; reservar `#FF5C33` para acentos decorativos, bordes y focos. Alternativa: mantener `#FF5C33` solo con texto negro `#121417` (contraste ~5.4:1).
- **Verde WhatsApp:** `#0B7A56` (blanco cumple AA).
- **Rojo oferta:** `#D90429` con blanco o `#A1021F` en pills sobre `#FDE8EC`.
- **Tipografía:** Barlow Condensed 700–900 para títulos y precios; Plus Jakarta Sans 600–800 para cuerpo/UI; mínimo **12 px** para texto operativo y **16 px** en inputs. Eliminar 10 px para datos importantes.
- **Radios y sombras:** mantener `border 1.5px #121417` + `box-shadow 2px 2px 0` en tarjetas; reservar sombra de 3 px para hero de oferta y barra sticky, para crear jerarquía sin ruido.
- **Espaciado:** grid base 4 px; padding lateral 14 px; separación entre tarjetas 8 px.
- **Iconografía:** Lucide 20–24 px, trazo 2.2–2.6, sin emojis en UI funcional.
- **Bottom nav:** 68 px + `env(safe-area-inset-bottom)`; 5 destinos: Inicio, Buscar, Cerca (FAB central), Avisos (badge), Mi lista. Reemplaza el menú hamburguesa como navegación principal; el drawer queda para cuenta/negocio/admin y "Publicar local".
- **Estados táctiles:** `-webkit-tap-highlight-color: transparent`, `:active { transform: translateY(1px) }`, `:focus-visible { outline: 3px solid #FF5C33; outline-offset: 2px }`, todos los targets ≥ 44 px (con padding invisible si el icono es 24 px).
- **Plataforma móvil** (checklist `mobile-native`): `viewport-fit=cover`, `100dvh` en overlays, `overscroll-behavior: contain` en drawer/sheet, `touch-action: manipulation`, `prefers-reduced-motion`, inputs ≥ 16 px, `theme-color` = color del header.
- **Modo oscuro:** mantener tokens, accesible desde ajustes de cuenta, no esconderlo como "Cambiar" ambiguo.

---

## 5. Roadmap priorizado (impacto × esfuerzo)

### Sprint 0 — Quick wins (1–2 días, alto impacto)
1. **Mover `RadarBanner` fuera del `hidden sm:block`** y convertirlo en un banner compacto/hoja contextual en móvil (o barra de contexto como en el mockup) accesible desde el FAB "Cerca" y desde Inicio. No pedir permisos en la primera visita: disparar después de la primera interacción con una oferta o primer scroll.
2. **Bajar el modal de notificaciones de primera visita** a un banner/hoja no bloqueante; guardar preferencia en `localStorage`. El botón "Cerrar" nunca debe ser el CTA principal.
3. **Contraste:** reemplazar texto blanco sobre `#FF5C33` por `#C9340E` o texto oscuro; arreglar badges translúcidos ("Verificado", "Delivery") con fondos sólidos; subir hashtags a 11–12 px con `#4B5563`.
4. **Contraste/tipografía:** inputs del buscador (14 px) y selects (12 px) → **16 px**; `aria-label="Buscar comercios, ofertas o categorías"` en el input del header; añadir `theme-color` correcto; añadir bloque base en `index.css` (`tap-highlight`, `::selection`, `:focus-visible`, `prefers-reduced-motion`, `overscroll-behavior`, `100dvh`).
5. **Eliminar del menú público** "Mi Negocio (PIN)" y "Admin Campo" (moverlos a `/admin` o a un modo cuenta con PIN); renombrar "Modo Claro (Concreto) / CAMBIAR" por "Apariencia".
6. **FAB:** retirarlo en móvil cuando exista bottom nav (el destino "Cerca" lo reemplaza) → elimina el solapamiento de contenido y el buscador duplicado del sheet.
7. **Deduplicar categorías** en `CategoryFilterPills` (usar `Map` por `value`) y ocultar categorías con 0 negocios en la zona (o agruparlas en "Ver todas").
8. **Horario vacío:** si `business_hours` no tiene datos, mostrar "Horario no registrado · pregunta por chat" en vez de "Cerrado" los 7 días.

### Sprint 1 — Búsqueda que entiende a la gente (3–5 días)
9. **Ranking por cercanía:** cuando haya geolocalización (o sector elegido), ordenar resultados por distancia (haversine ya existe en `geo-scanner.ts`) y mostrar "a X m". Añadir distancia a `OfferCard` y `CompactBusinessCard`.
10. **Pipeline de intención en `semantic-search.ts`:**
    - Quitar stopwords del español ("donde", "puedo", "que", "con", "para", "los", "las", "y", "de", "en", "mi", "me", "quiero", "busco", "hay", "cerca").
    - Extraer modificadores: **medio de pago** (`cashea`, `pago movil`, `efectivo`, `punto`, `zelle`, `binance`) → filtrar `payment_methods`; **atributo** (`barato/economic` → orden por precio, `abierto` → `isBusinessOpenNow`, `descuento/0 inicial` → `is_cashea`/tipo de oferta); **producto/servicio** → tokens restantes.
    - Una oferta coincide si cumple **todos** los modificadores presentes y al menos 1 token de producto/servicio (con expansión semántica). Si no hay match exacto, mostrar "No encontramos X en Catia todavía" + sugerencias y búsqueda ampliada (solo producto).
    - Añadir campo `intent` al resultado para pintar chips activos ("Cashea ✓ · Abierto ahora ✓").
11. **Unificar resultados:** una lista tipada (Oferta / Negocio) con badge y CTA distinto, en lugar de 3 secciones largas. Mostrar el conteo real ("2 ofertas y 1 negocio · menos de 1 km").
12. **Estados vacíos honestos:** nunca mostrar fichas comunitarias fuera de la zona o sin relación; si no hay resultados, explicar, sugerir chips tocables y ofrecer "Avisarme cuando exista" (captura de demanda = oro para el negocio).
13. **Ocultar CTAs de administración** ("Verificar comercio", "Reclamar comercio") para visitantes no autenticados; moverlos a "¿Eres el dueño? Reclama esta ficha" al final de la ficha.
14. **Cache de resultados** (React Query `staleTime` + `placeholderData` desde `localStorage`) para que la búsqueda se sienta instantánea y la primera oferta aparezca < 1 s con datos previos; debounce 250 ms y búsqueda desde **2 letras** o al enviar.

### Sprint 2 — Home, tarjetas y vitrina (1 semana)
15. **Rediseño del Home móvil** según `01-propuesta-inicio.png`: header 52 px, buscador 48 px con micrófono (Web Speech API si hay soporte; si no, ocultar), chips de filtro, barra de contexto con GPS/avisos, ofertas compactas con distancia y 2 acciones, categorías en grid, bottom nav.
16. **`OfferCard` compacta en móvil:** una variante `variant="compact"` (miniatura 58 px, precio + tachado, distancia, Abierto/Cashea) y mantener la tarjeta grande solo en desktop o como destacado del día (máximo 1).
17. **Detalle del negocio rediseñado** según `03-propuesta-vitrina.png`:
    - Hero de oferta above-the-fold (la oferta más relevante), metadatos de admin fuera del flujo público.
    - Tabs sticky "Ofertas · Servicios · Opiniones" y anclas.
    - **Barra inferior sticky** con guardar + WhatsApp/Preguntar; el código promocional abre `CouponRevealModal` simplificado (nombre + WhatsApp opcional, sin bloquear "Omitir y ver código" como botón secundario).
    - Colapsar secciones de bajo uso (estadísticas de 30 días, hashtags, "Trabajos, Fotos y Videos" cuando solo hay el logo).
    - Evaluar quitar el `AIPOS Express` footer de la ficha del negocio (es ruido en el momento de compra).
18. **Chat reordenado** según `04-propuesta-chat.png`: conversación primero; identidad compacta en el composer (recordada); preguntas rápidas como chips horizontales sobre el composer; WhatsApp como acción secundaria (icono en header + link discreto), no como botón dominante; oferta contextual en strip colapsable.
19. **Datos limpios:** formatear teléfonos venezolanos (`0414-123 4567` / `+58 414-123 4567`) en un helper `formatVePhone`; validar que fichas comunitarias pertenezcan a la zona activa; unificar categorías (`peluquería`/`barbería`).

### Sprint 3 — Retención y medición (continuo)
20. **Cerca / Radar:** sección dedicada accesible desde el FAB central con mapa (o lista + mapa embebido), radio ajustable (250 m / 500 m / 1 km), activación de push con opt-in progresivo, y registro de eventos (`radar_enabled`, `offer_viewed`, `coupon_revealed`, `chat_started`, `whatsapp_click`).
21. **Notificaciones útiles:** agrupar ("3 ofertas nuevas cerca de Plaza Sucre"), deep-link a la oferta; nunca promociones de negocios cerrados o no verificados.
22. **PWA:** manifest ya existe; añadir banner "Agregar a inicio" tras la primera compra/chat exitoso y estrategia de caché del shell.
23. **QA continuo:** añadir prueba visual móvil 390×844 a CI (Playwright), chequeo de contraste automatizado y Lighthouse móvil en `/` y `/comercio/:slug`.

---

## 6. Checklist de aceptación para "encontrar en ≤ 3 s"
- [ ] Desde la apertura, el primer viewport muestra: buscador visible y enfocable, ofertas cercanas con distancia y **ningún modal bloqueante**.
- [ ] Con geolocalización concedida, la primera tarjeta está a < 300 m (o se explica que aún no hay ofertas cerca y se muestra la más próxima).
- [ ] Buscar "pollos" muestra primero pollo (no Cashea genérico); "peluqueria con descuentos" devuelve peluquerías/barberías o un estado vacío con sugerencia; "donde bebo con cashea" solo devuelve ofertas gastronómicas con Cashea.
- [ ] En la ficha de negocio, la oferta principal y su CTA "Ver código" son visibles sin scroll en 390×844.
- [ ] En el chat, el usuario puede escribir y enviar sin completar nombre/teléfono antes (opcional, recordado tras el primer envío).
- [ ] Ningún CTA primario tiene contraste < 4.5:1; todos los controles interactivos miden ≥ 44×44 px; inputs con font-size ≥ 16 px.
- [ ] No existe scroll horizontal en 320, 360, 390 y 430 px.
- [ ] El menú público no muestra "Admin Campo" ni "Mi Negocio (PIN)".

---

## 7. Archivos del proyecto relevantes para implementar
- `src/components/layout/AppShell.tsx` — header, buscador, bottom sheet de filtros, FAB, drawer, auto-apertura de notificaciones.
- `src/features/directory/HomePage.tsx` — orden de secciones; bloque `hidden sm:block` (~L529, `RadarBanner` en L690).
- `src/features/radar/RadarBanner.tsx` — flujo GPS + push (geolocalización en L132).
- `src/features/directory/DirectoryFiltersControls.tsx` — `CategoryFilterPills` (duplicados) y `QuickFilterButtons`.
- `src/features/directory/OfferCard.tsx`, `BusinessCard.tsx`, `CompactBusinessCard.tsx` — tarjetas.
- `src/features/directory/BusinessDetailPage.tsx` — micrositio (~80 KB; requiere refactor por secciones).
- `src/features/chat/ChatDrawer.tsx` — drawer de chat.
- `src/features/directory/CouponRevealModal.tsx`, `ReviewModal.tsx`.
- `src/domain/semantic-search.ts`, `src/domain/geo-scanner.ts`, `src/domain/time-caracas.ts` — búsqueda, distancia, horario.
- `src/index.css` — tokens semánticos, fuentes, utilidades `urban-*`.
- `docs/ux-audit-mobile-2026-12-19/mockups/` — HTML/CSS fuente de los mockups (editables y re-renderizables con Playwright).

---

## 8. Estado de implementación — Sprint 0 (completado 2026-12-19)

Verificado en vivo a 390×844 (iPhone, DPR 2): `npx tsc --noEmit` OK, `oxlint src` 0 errores, 14/14 pruebas dirigidas en verde.

| # | Mejora | Archivo(s) | Verificación |
|---|--------|-----------|--------------|
| 1 | **Sin modal automático de notificaciones al abrir**: la activación de avisos pasa a ser no bloqueante (tarjeta de radar en inicio + campana del header). El auto-open solo se conserva tras el flag de pruebas `__ENABLE_AUTO_NOTIF_PROMPT__`. | `AppShell.tsx` | 0 diálogos visibles al cargar en frío. |
| 2 | **Radar GPS + avisos visible en móvil**: `RadarBanner` salió de la sección `hidden sm:block`; aparece bajo el header, pide activación tras 6 s o primer scroll (no en el primer pintado), con botones de 40 px e ícono. | `HomePage.tsx`, `RadarBanner.tsx` | "Activa tu ubicación…" visible en móvil; no aparece antes de los 6 s. |
| 3 | **Navegación inferior móvil de 5 pestañas** (Inicio, Avisos, Buscar central, Mi lista, Billetera) que reemplaza el FAB flotante que tapaba tarjetas; el botón central abre el sheet de filtros. | `AppShell.tsx` | Barra fija de 66 px, `main` con `padding-bottom` de seguridad + `safe-area-inset-bottom`. |
| 4 | **Header móvil inteligente**: al bajar se colapsa la fila del logo (120 px → 66 px) y al subir vuelve; botones de 44 px (`Publicar`, menú, campana). | `AppShell.tsx` | Medido: 120 px → 66 px con anti-oscilación por bloqueo de 280 ms. |
| 5 | **Buscador accesible y sin zoom iOS**: `aria-label` descriptivo (`Buscar comercios, ofertas o categorías en Catia`), `type="search"`, `enterKeyHint="search"`, placeholder con ejemplos ("pollo, faros, peluquería…") y `font-size: 16px` forzado en inputs/selects móviles. | `AppShell.tsx`, `index.css` | `fontSize` computado = 16 px en header y sheet. |
| 6 | **Contraste AA**: `--primary` claro pasa de `#FF5C33` a `#C9340E` (5.2:1 con blanco), `--success` a `#0B7A56`; en modo oscuro el texto sobre naranja pasa a `#121417` (5.4:1). Badges "Verificado" y "Advertencia" ahora sólidos (sin translucidez). Hashtags a `text-xs`. | `index.css`, `Badge.tsx`, `BusinessDetailPage.tsx` | Botón Publicar: `rgb(201,52,14)` con texto blanco; badge Verificado: fondo `card` + texto `foreground`. |
| 7 | **Hero de vitrina legible**: gradiente más fuerte, categoría en mostaza (`text-warning`), título con sombra, fecha con texto completo y logo de zona oculto en móvil (se montaba sobre el título). | `BusinessDetailPage.tsx` | Captura 390×844: título, categoría y fecha legibles sobre foto. |
| 8 | **Horarios honestos**: sin horario cargado → badge "Horario no registrado" y tarjeta "Este comercio aún no ha cargado su horario. Pregúntale por chat o WhatsApp antes de ir."; en tarjetas de comercio se oculta el estado "Cerrado" cuando no hay horario. | `BusinessDetailPage.tsx`, `BusinessCard.tsx` | Detalle: "Horario no registrado" ✓, ya no dice "Cerrado ahorita" ✓. |
| 9 | **Menú público limpio**: se quitaron "Mi Negocio (PIN)" y "Admin Campo" del menú; el acceso de comerciantes queda discreto en el footer ("Portal de comercios"). La opción de tema se renombró a "Apariencia · Modo claro/oscuro · Cambiar". | `AppShell.tsx`, `AiposFooterBanner.tsx` | Menú muestra solo Explorar Catia y Más zonas + Apariencia. |
| 10 | **Categorías deduplicadas y útiles**: `getMergedBusinessCategories` deduplica por etiqueta normalizada y ordena por `usageCount`; las píldoras ocultan rubros con 0 usos (el modal conserva el catálogo completo). Píldoras de 44 px y botón "··· Más" con etiqueta visible. | `constants.ts`, `DirectoryFiltersControls.tsx` | Sheet móvil: Tienda, Variedades, Carnicería, Más (sin duplicados). |
| 11 | **Bases móviles nativas**: `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`, `:focus-visible` de 3 px, `prefers-reduced-motion`, `overscroll-behavior: contain` en sheets, `100dvh` en el sheet de filtros, `viewport-fit=cover` y `theme-color` sincronizado con el tema (`#FFFFFF` / `#1C2026`). | `index.css`, `index.html`, `useAppStore.ts` | `theme-color` = `#FFFFFF` en claro. |

### Pendiente para Sprint 1 (siguiente paso sugerido)
- Intención de búsqueda: sinónimos/expansión ("repara faros", "peluquería con descuentos", "pollos más económicos", "dónde bebo con cashea"), resultados ordenados por relevancia + distancia, estado vacío con sugerencias y eliminación de resultados no relacionados.
- Mostrar distancia y estado abierto/cerrado en cada tarjeta de oferta, y ordenar por cercanía cuando el GPS está activo.
- Ficha: oferta principal + CTA "Ver código" visibles sin scroll en 390×844.
- Chat: permitir escribir y enviar antes de pedir nombre/teléfono.
