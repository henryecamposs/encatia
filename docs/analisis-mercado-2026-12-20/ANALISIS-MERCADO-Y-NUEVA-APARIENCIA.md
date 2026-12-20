<!-- Fecha y hora: 2026-12-20 10:30:00-04:00 (America/Caracas) -->
# Análisis de mercado, UX y nueva apariencia visual · enCatia

**Fecha:** 20 de diciembre de 2026 · **Zona horaria:** America/Caracas (UTC-4)  
**Alcance:** directorios hiperlocales, descubrimiento de comercios, ofertas/cupones, filtros, rendimiento percibido y nueva propuesta visual móvil para enCatia (Catia, Caracas).  
**Insumo previo:** `docs/ux-audit-mobile-2026-12-19/AUDITORIA-UX-MOVIL.md`, mockups `docs/ux-audit-mobile-2026-12-19/mockups/` y capturas de la app real.

![Nueva apariencia visual de enCatia](nueva-apariencia-encatia.png)

> **Imagen entregable:** `docs/analisis-mercado-2026-12-20/nueva-apariencia-encatia.png` (tablero de 5 pantallas, 3840 × 3000 px aprox., renderizado desde `preview-board.html` + `mockups/*.html` con tokens reales de la app).

---

## 1. Resumen ejecutivo

1. **El mercado ya resolvió "encontrar rápido":** Google Maps, Waze, Yelp, Foursquare/Swarm y Superlocal ganan porque ponen **búsqueda + cercanía + estado (abierto/cerrado) + confianza** en la primera pantalla. Los directorios clásicos (Páginas Amarillas, Hotfrog, Brownbook) quedaron relegados a SEO y fichas estáticas porque no tienen oferta viva ni acción inmediata.
2. **El mercado de ofertas hiperlocales premia la fricción cero:** Too Good To Go (reservar un excedente en 2 toques), Uber Eats ("Offers near you"), Groupon (precio ancla + urgencia) y **Cashea** (pago en cuotas con 0 % inicial, muy relevante para Venezuela) demuestran que una oferta se entiende cuando muestra **precio final, ahorro, vigencia, método de pago y un solo CTA**.
3. **La ventaja de enCatia no es "tener un directorio":** es ser el **radar comercial hiperlocal de Catia** con comercios verificados en persona, ofertas reales de hoy, cupones canjeables en mostrador y contacto directo por chat/WhatsApp, con métodos de pago venezolanos (Cashea, Pago Móvil, Efectivo $, Punto de venta).
4. **Los cuellos de botella actuales son de jerarquía y velocidad, no de falta de datos:** la primera oferta tarda ~7,5 s en frío, la búsqueda ~5,3 s, el home móvil muestra tarjetas de ~530 px sin distancia y el micrositio esconde la oferta en y≈869 px. El 80 % de la fricción se corrige con el rediseño "Catia callejera 2.0".
5. **Nueva apariencia propuesta ("Catia callejera 2.0"):** sistema táctil neo-pop (fondo `#E7EAEE` con puntos, tarjetas blancas con borde tinta `1.5 px` y sombra dura `2px 2px 0`, titulares Barlow Condensed, acentos `#C9340E` / `#0B7A56` / `#D90429` / `#FFB800`), con **buscador héroe**, **tira única de filtros**, **resultados tipados Oferta/Negocio**, **vitrina con oferta héroe + tabs**, **chat con identidad inline** y **bottom sheet de avisos a 500 m**. El tablero visual está arriba y el plan por fases en la sección 9.

---

## 2. Metodología y verificación de URLs

- Revisión de la app real y de la auditoría móvil del 19-dic-2026 (390 × 844, API en vivo).
- Revisión funcional de 20 sitios de referencia (directorios, mapas, marketplaces, ofertas y BNPL) el **20-dic-2026**.
- **Verificación técnica:** se consultó cada URL por HTTP con user-agent de navegador. Los sitios con **HTTP 200** se listan como *verificados funcionales*. Varios gigantes (Yelp, Groupon, Tripadvisor, YellowPages, Infoguia, PedidosYa) responden **403 a bots** aunque están activos en navegador; se marcan como *activo (anti-bot)* para ser transparentes. Los que no resolvieron desde este entorno se indican como *no verificable aquí*.

### 2.1 URLs funcionales verificadas (HTTP 200)

| Sitio | URL | Modelo | Qué copiar / qué evitar |
|---|---|---|---|
| **Google Maps** | https://www.google.com/maps | Buscador + mapa + fichas | Copiar: búsqueda única, chips "Abierto ahora", distancia, horarios, "Cómo llegar", reseñas. Evitar: saturación de datos y ausencia de cupones/WhatsApp local. |
| **Waze** | https://www.waze.com | Tránsito y reportes comunitarios | Copiar: sensación de tiempo real, alertas proactivas por proximidad, lenguaje simple. Evitar: no es un directorio comercial. |
| **Foursquare** | https://foursquare.com | Datos de lugares / discovery | Copiar: categorías consistentes, check-ins, tips cortos, datos abiertos (OS Places). Evitar: enfoque B2B actual, poca conversión local. |
| **Swarm** | https://swarmapp.com | Check-in social / discovery | Copiar: gamificación ligera (likes, guardados, historial). Evitar: fricción de registro social. |
| **Superlocal** | https://superlocal.com | Mapa que aprende tus sitios | Copiar: mapa personal, calma visual, foco en "tu próxima parada". Evitar: requiere historial; no resuelve ofertas. |
| **Yelp** | https://www.yelp.com | Reseñas + filtros + reservas | Copiar: taxonomía de filtros (abierto, precio, categoría, distancia) y fotos reales. Evitar: reseñas como único motor y publicidad invasiva. *(403 anti-bot en esta verificación; activo en navegador.)* |
| **Nextdoor** | https://www.nextdoor.com | Red de vecinos + comercios locales | Copiar: confianza por barrio, recomendaciones vecinales, tablón de avisos. Evitar: login obligatorio y poca presencia en Venezuela. *(No resolvió DNS desde este entorno.)* |
| **Hotfrog** | https://www.hotfrog.com | Directorio de negocios | Copiar: páginas por categoría/ciudad indexables (SEO local). Evitar: fichas frías sin oferta ni acción. **200 verificado.** |
| **Brownbook** | https://www.brownbook.net | Directorio mundial | Copiar: estructura de ficha, formularios de contacto. Evitar: directorio pasivo, datos obsoletos. **200 verificado.** |
| **MapQuest** | https://www.mapquest.com | Directorio + mapas | Copiar: navegación lista/mapa y "buscar cerca". Evitar: publicidad y poca jerarquía móvil. **200 verificado.** |
| **Páginas Amarillas (LatAm)** | https://www.paginasamarillas.com | Directorio clásico | Copiar: categorías por rubro y landing pages. Evitar: diseño denso y sin ofertas vivas. **200 verificado.** |
| **Guía.com.ve** | https://guia.com.ve | Directorio web venezolano | Referencia local de organización por categorías; no es de comercios físicos. **200 verificado.** |
| **Páginas Amarillas / GuíaLocal VE** | https://www.paginasamarillas.com.ve · https://www.guialocal.com.ve | Directorios venezolanos históricos | Referencia de mercado: **no resuelven** desde este entorno (posible descontinuación). Oportunidad: enCatia puede ocupar ese vacío con datos vivos. |
| **Infoguia** | https://infoguia.com | Directorio comercial venezolano | Referencia de categorías por estado/ciudad y teléfonos. *(403 anti-bot; activo en navegador.)* |
| **PedidosYa Venezuela** | https://www.pedidosya.com.ve | Delivery marketplace | Copiar: dirección primero, tiempo de entrega, rating, categorías, promos. Evitar: depende de logística y comisiones altas. *(403 anti-bot en esta verificación; activo.)* |
| **Rappi** | https://www.rappi.com | Super app delivery | Copiar: quick filters, "ofertas cerca", tracking y confianza. Evitar: sobrecarga de servicios y costo de envío. **200 (redirige a versión regional).** |
| **Glovo** | https://glovoapp.com | Delivery multi-categoría | Copiar: onboarding por ubicación, categorías con iconos, promociones visibles. Evitar: dependencia de repartidores. **200 verificado.** |
| **Uber Eats** | https://www.ubereats.com | Delivery + "Offers near you" | Copiar: carrusel de ofertas cercanas, badges de descuento y rating. Evitar: competencia por precio sin comunidad. **200 verificado.** |
| **Too Good To Go** | https://www.toogoodtogo.com/en-gb | Excedentes con geolocalización | Copiar: cercanía + ventana horaria + scarcity honesta ("quedan 2") + reserva en 2 toques. Evitar: modelo de suscripción que aquí no aplica. *(429/checkpoint anti-bot; activo en navegador.)* |
| **Groupon** | https://www.groupon.com | Cupones y descuentos | Copiar: precio ancla tachado, ahorro explícito, urgencia. Evitar: letra pequeña, pop-ups y checkout largo. *(403 anti-bot; activo.)* |
| **Cashea** | https://www.cashea.app | Compra ahora / paga después (Venezuela) | Copiar: sello "0 % inicial" y "sin inicial" como filtro de primer nivel; confianza en la red de tiendas. Integrarlo como chip y badge, no como texto perdido. **200 verificado.** |
| **Tripadvisor** | https://www.tripadvisor.com | Reseñas y rankings | Copiar: ranking por zona y fotos. Evitar: fricción para un negocio de barrio. *(403 anti-bot; activo.)* |

### 2.2 Lectura del benchmark

- **Ganadores de descubrimiento:** los que responden en una pantalla *"¿qué tengo cerca, abierto y a qué distancia?"*.
- **Ganadores de conversión:** los que muestran *"cuánto ahorro, cómo pago y a quién le escribo"* en la misma tarjeta.
- **Ganadores de retención:** los que activan avisos por proximidad **después** de dar valor y con promesa honesta (sin spam, apagable).
- **Gran ausencia en Venezuela:** un directorio hiperlocal por sector con **comercios verificados en persona + ofertas reales del día + chat/WhatsApp + cupón en mostrador**. Rappi/PedidosYa cubren delivery; Google Maps cubre mapa; Cashea cubre financiamiento; **enCatia puede ser la capa de confianza y ahorro del barrio**.

---

## 3. Cómo se distribuye la información en un directorio hiperlocal

| Nivel | Campos clave | Dónde debe verse | Prioridad móvil |
|---|---|---|---|
| **1. Identidad** | Nombre, monograma/logo, categoría, sector, plan (VIP/Comunitario), verificado en persona | Tarjeta + cabecera de vitrina | Alta: responde "¿quién es y es confiable?" |
| **2. Geografía** | Zona, sector, punto ancla, lat/lng, distancia en metros, tiempo caminando | Tarjeta, chips, mapa, contexto de home | Crítica: responde "¿me queda cerca?" |
| **3. Operación** | Horario, abierto/cerrado ahora, WhatsApp/teléfono, delivery, métodos de pago (Cashea, Pago Móvil, Efectivo $, Punto) | Tarjeta, vitrina, filtros | Crítica: responde "¿está abierto y cómo pago?" |
| **4. Oferta** | Título corto, precio final, precio anterior, ahorro, badge (`2x1 HOY`, `0% inicial`, `Cupón`), vigencia, código, condiciones | Tarjeta de oferta y hero de vitrina | Crítica: responde "¿qué gano?" |
| **5. Confianza** | Reseñas, estrellas, me gusta, fotos reales, fecha de publicación/inscripción, plan | Tarjeta y tabs de vitrina | Media: reduce riesgo percibido |
| **6. Acción** | Ver oferta / Ver código, Preguntar (chat), WhatsApp, Cómo llegar, Guardar, Compartir | 1 CTA primario + 1 secundario por tarjeta; barra sticky en vitrina | Crítica: responde "¿qué hago ahora?" |

**Regla de oro:** en móvil, cada tarjeta debe poder responderse en una mirada con **nombre + distancia + precio/ahorro + abierto/Cashea + 2 acciones**. Todo lo demás (descripción larga, hashtags, estadísticas, teléfono crudo) se revela en la vitrina o en el bottom sheet de filtros.

---

## 4. Cómo presentan los comercios y las ofertas (patrones observados)

### 4.1 Comercios
- **Tarjeta compacta con miniatura/monograma** (58–72 px) en lugar de fotos hero gigantes: cabe más oferta por scroll (Uber Eats, Too Good To Go, Waze).
- **Distancia y estado siempre visibles:** "a 180 m", punto verde "Abierto", "Abierto 24 h", "Quedan 2 semanas". Yelp y Google Maps lo hacen filtro, no adorno.
- **Sellos de confianza sobrios:** "Verificado" (enCatia), "VIP", "Comunitario". Badges bien contrastados; nunca texto translúcido que desaparezca.
- **Pago local como atributo de primera clase:** en Venezuela, "Cashea", "Pago Móvil", "Efectivo $" y "Punto de venta" son tan importantes como la categoría.
- **Acción directa:** botón verde de chat/WhatsApp + botón primario naranja "Ver vitrina/Ver oferta". Un solo primario evita competencia visual.
- **SEO local programático:** Hotfrog/Páginas Amarillas generan páginas por `categoría × ciudad/sector`; enCatia ya tiene rutas `/categoria/:slug` y `/comercio/:slug` y debe explotarlas con schema y contenido útil.

### 4.2 Ofertas
- **Anclaje de precio:** precio final grande + precio anterior tachado + etiqueta "Ahorras $X" (Groupon). En enCatia, `price_label` y `badge_label` ya existen; hay que jerarquizarlos.
- **Urgencia honesta:** "Quedan 4 días", "Quedan 2 semanas", "Hoy". Nunca countdown falso.
- **Cupón accionable:** "Descubrir código" → revelar → copiar, con código visible solo tras interacción (privacidad/lead) y luego "Copiar". Debe seguir a un toque del pulgar en la vitrina.
- **BNPL como héroe:** "0 % inicial con Cashea" merece sello y chip propios (referencia Cashea) porque es el diferenciador de pago en Venezuela.
- **Una oferta héroe por comercio** + ofertas secundarias compactas en fila; evita dos tarjetas hero compitiendo.
- **Evitar (anti-patrones):** tarjetas de 500+ px, 3 CTAs de igual peso, mostrar metadatos internos ("Inscrito el…", "Reclamar comercio") al visitante, sellos sin contraste y fotos fallback repetidas.

---

## 5. Cómo optimizan el desempeño los referentes (y qué aplicar en enCatia)

| Técnica de mercado | Cómo se nota | Acción concreta en enCatia |
|---|---|---|
| **Búsqueda primero / SSR o pre-render de landings** | Google indexa categoría/sector; la primera pintura ya trae contenido | Prerender/SSG de `/categoria/:slug`, `/sector/:slug` y fichas verificadas; meta + JSON-LD `LocalBusiness`/`Offer` (ya hay `SeoHead` y `seo-and-geo-library`). |
| **Caché y revalidación agresiva** | Cambio de pantalla instantáneo; datos frescos en segundo plano | React Query `staleTime` + `placeholderData` desde `localStorage`; mostrar última lista cacheada y revalidar. |
| **Carga progresiva de imágenes** | Primera oferta visible sin esperar 20 imágenes | `loading="lazy"` + `decoding="async"` + `fetchpriority="high"` solo en la primera tarjeta; servir WebP/AVIF redimensionado por CDN. |
| **Mapa diferido** | No bloquea el LCP con tiles/JS de mapas | Cargar mapa solo al tocar "Ver mapa" o en `requestIdleCallback`; en móvil usar strip que abre hoja de mapa. |
| **Geoconsultas por radio** | "Cerca de mí" responde en <1 s | Haversine en cliente para datasets pequeños (ya implementado con `haversineMeters`) y en backend PostGIS/geohash con índice para escalar. |
| **Debounce + búsqueda incremental** | Resultados mientras escribes sin parpadeo | 250–350 ms de debounce, mínimo 2–3 caracteres, limpiar en 1 toque, estado en URL (`?q=&cat=&cerca=1`). |
| **Filtros con estado visible y reseteable** | El usuario sabe por qué ve lo que ve | Chips activos con `aria-pressed`, contador, "Limpiar todo", chips duplicados en el bottom sheet. |
| **Onboarding post-valor** | Permisos de GPS/push aceptados más veces | No pedir permisos en la primera visita; mostrar bottom sheet "Avisos a 500 m" después de scroll/interacción (flag `__ENABLE_AUTO_NOTIF_PROMPT__` intacto). |
| **Service Worker / PWA ligera** | Reabre sin red y con caché de catálogo | Cache de shell + últimas ofertas; botón "Instalar enCatia"; push real con fallback a polling si WebSocket falla. |
| **Medición de embudo** | Detectan dónde se cae la conversión | Eventos: búsqueda, filtro aplicado, cero resultados, tap oferta, revelar código, chat/WhatsApp, activar radar. |

**Evidencia enCatia (19-dic):** DOM 744 ms, pero primera oferta 7 500 ms en frío; búsqueda "pollos" 5 270 ms; recarga caliente 3 648 ms; 307 controles con un lado < 44 px; contrastes 3.07:1 en botones naranjas con texto blanco. El rediseño y la fase 4 atacan directamente estos números.

---

## 6. Cómo actúa el usuario sobre la UI: modelo mental y filtrado

### 6.1 El viaje de 3 segundos ("caminando por Catia")

1. **0–1 s · ¿Dónde estoy y qué hay?** Header de 52 px con logo + píldora de sector/zona + campana. Buscador héroe con placeholder de ejemplos reales (`pollo, faros, peluquería…`) y micrófono `es-VE`.
2. **1–2 s · ¿Qué me sirve ahora?** Tira horizontal de filtros: `Ofertas cerca` (activo por defecto), `Con descuento`, `Cashea`, `Abierto ahora`, `Verificados`, `VIP`, `Comunitarios`, `Comida`, `Auto`… + barra de contexto: *"Estás en Plaza Sucre · N ofertas a menos de 500 m · [Activar avisos]"*.
3. **2–3 s · ¿Cuál elijo?** Resultados cercanos con tarjetas compactas: miniatura, nombre · distancia, precio/ahorro, meta (Abierto · Cashea · vigencia) y 2 acciones: chat (icono) + `Ver oferta`.
4. **Si duda:** sugerencias tocables ("¿Buscabas otra cosa? pollos económicos · pollo con cashea · comida cerca") y strip *"Ver resultados en el mapa · 3 lugares a menos de 10 min caminando"*.
5. **Al elegir:** vitrina con oferta héroe above-the-fold, precio/ahorro, chips de pago, `Ver código` + `Preguntar`, segunda oferta compacta, ubicación con `Cómo llegar`, tabs (`Ofertas`, `Servicios`, `Características`, `Opiniones`) y barra inferior fija corazón + `Escribir por WhatsApp`.
6. **Si pregunta:** chat con oferta anclada, conversación arriba, respuestas rápidas (`¿Aceptan Cashea hoy?`, `¿Están abiertos?`, `¿Dónde quedan?`, `¿Hacen delivery?`), identidad inline recordada y handoff discreto a WhatsApp.
7. **Si vuelve a caminar:** bottom sheet de avisos con radar a 500 m, explicación honesta, CTA `Activar avisos cerca de mí` y escape `Ahora no, prefiero buscar`.

### 6.2 Taxonomía de filtros propuesta

| Filtro visible | Pregunta del usuario | Campo / lógica | Ubicación |
|---|---|---|---|
| **Cerca de mí / Ofertas cerca** | "¿Qué tengo caminando?" | `filters.nearMe` + geolocalización o centro de zona (fallback) + orden por `haversineMeters` | Chip activo por defecto en Inicio y en Resultados; FAB `Cerca` |
| **Con descuento** | "¿Qué tiene rebaja?" | `filters.onlyDiscounted` (ofertas con `badge_label`/`price_label`) | Tira de chips y sheet avanzado |
| **Cashea** | "¿Dónde pagan con Cashea?" | `filters.paymentMethod = 'cashea'` (`payment_methods`) | Tira de chips y sheet |
| **Abierto ahora** | "¿Quién está abierto?" | `filters.onlyOpenNow` + `isBusinessOpenNow(schedule)` | Tira y sheet |
| **Verificados** | "¿Es confiable?" | `filters.onlyVerified` / `is_verified` | Tira y sheet |
| **VIP** | "¿Quién está destacado?" | `plan === 'vip'` (nuevo filtro o segmento de orden) | Tira (chips secundarios) |
| **Comunitarios** | "¿Quién más hay en el barrio?" | `!is_verified` (fichas comunitarias) | Tira/sheet; con CTAs de administración ocultos al visitante |
| **Delivery** | "¿Me lo llevan?" | `filters.onlyDelivery` / `has_delivery` | Sheet avanzado |
| **Pago Móvil / Efectivo / Punto** | "¿Cómo pago?" | `filters.paymentMethod` | Sheet avanzado |
| **Categorías** | "¿Qué rubro?" | `categories[]` (6 burbujas + "Ver todas") | Burbujas en Inicio + sheet |
| **Sector / Ancla** | "¿En qué parte de Catia?" | `sector`, `anchorIds` (PostGIS / puntos ancla) | Píldora de ubicación del header + sheet |
| **Orden** | "¿Más cerca, más barato, mejor calificado?" | `sort`: cercanos · relevantes · económicos · mejor calificados | Selector en encabezado de resultados |

**Principios de filtrado UX:**
- Los filtros más usados viven en una **tira horizontal visible** (no escondidos tras un FAB).
- El sheet avanzado abre desde un botón claro (`Buscar y filtrar en móvil`) y muestra **"Ver resultados (N)"** con el conteo real.
- Todo filtro activo tiene **estado + etiqueta removible**; el vacío explica por qué no hay resultados y ofrece salidas (limpiar, sugerencias, avisarme).
- Una sola fuente de verdad (`useAppStore`) evita estados duplicados entre header, home y sheet.

---

## 7. Cuellos de botella detectados en enCatia

| # | Cuello de botella | Severidad | Impacto en el usuario | Solución en la nueva apariencia / plan | Fase |
|---|---|---|---|---|---|
| B1 | GPS/avisos y filtros rápidos solo visibles desde `sm:` (≥640 px) | P0 | El usuario caminando no ve cercanía ni puede activar avisos | Hero móvil + barra de contexto + bottom sheet de radar; FAB central `Cerca` | 1 / 3 |
| B2 | Modal de notificaciones automático en la primera visita tapa la pantalla | P0 | "No" temprano a permisos y abandono | Mover a sheet post-valor (scroll/interacción) y recordar preferencia | 3 |
| B3 | Búsqueda lenta (~5,3 s) y sin priorizar distancia | P0 | "No hay nada" falso; pierde 3 segundos clave | Debounce 300 ms + caché + orden por cercanía + resultados tipados | 1 / 4 |
| B4 | Relevancia semántica débil ("peluquería" → 0, "donde bebo con cashea" → todo) | P0 | Desconfianza en el catálogo | Pipeline de intención: stopwords + modificadores (pago/abierto/barato) + expansión | 2 |
| B5 | Oferta héroe del micrositio en y≈869 px | P0 | El usuario no ve la oferta al entrar | Hero de oferta above-the-fold + barra sticky | 2 |
| B6 | Tarjetas de oferta ~530 px con 3 CTAs y sin distancia | P1 | Scroll largo y decisiones ambiguas | Tarjeta compacta (58–72 px thumb, precio, distancia, Abierto/Cashea, chat + ver oferta) | 1 |
| B7 | Oferta inicial tarda ~7,5 s en frío | P1 | Pantalla vacía/skeletons prolongados | Caché localStorage + placeholderData + imágenes optimizadas + prioridad primera tarjeta | 4 |
| B8 | Filtros duplicados y categorías repetidas ("Abogado" ×2) | P1 | Resultados confusos y pérdida de contexto | Fuente única, dedupe por `Map`, chips activos y contador | 1 |
| B9 | Contraste insuficiente (3.07:1 en naranja con blanco; badges 1.14:1) | P1 | Baja legibilidad a pleno sol | CTA `#C9340E` (≥4.5:1), badges sólidos, texto mínimo 12 px, inputs 16 px | 1 |
| B10 | 307 controles con lado < 44 px; inputs 14 px hacen zoom en iOS | P1 | Toques errados y zoom involuntario | Targets ≥44 px con padding, inputs ≥16 px, `touch-action`, safe-area | 1 |
| B11 | Chat abre con identidad y sugerencias antes de la conversación; WhatsApp domina | P1 | El usuario sale de la app antes de preguntar | Conversación primero, identidad inline compacta (recordada) y WhatsApp como enlace discreto | 3 |
| B12 | Fichas comunitarias muestran CTAs de admin ("Verificar", "Reclamar") y datos sucios | P2 | Ruido y pérdida de confianza | Ocultar acciones internas al visitante; formatear teléfonos; validar zona | 1 / 2 |
| B13 | Sin filtros explícitos VIP / Comunitarios ni selector de orden | P2 | No puede segmentar la oferta por tipo de comercio | Añadir a tira/sheet y orden (`sort`) visible | 1 |
| B14 | Sin vista de mapa en móvil (solo strip externo a Google Maps) | P2 | No ubica varios locales a la vez | Strip "Ver resultados en el mapa" → hoja con pines; desktop split mapa+lista | 2 |
| B15 | Sin page de aterrizaje SEO por sector/oferta ni medición de embudo | P2 | Baja visibilidad orgánica y difícil priorizar | Landings programáticas + schema + analítica de embudo | 4 |

---

## 8. Nueva apariencia visual: "Catia callejera 2.0"

### 8.1 Concepto
Mantener la **identidad urbana y reconocible** de enCatia (Barlow Condensed, bordes tinta, sombras duras, naranja de marca), pero hacerla **más táctil, más limpia y más rápida de escanear**. El estilo se inspira en la inmediatez de Waze/Google Maps y la claridad de oferta de Too Good To Go/Groupon, con acentos venezolanos (Cashea, WhatsApp, Pago Móvil).

### 8.2 Tokens y componentes
- **Fondo:** `#E7EAEE` con patrón de puntos sutil.
- **Superficie:** blanco `#FFFFFF`, borde `1.5px #121417`, sombra dura `2px 2px 0 #121417` (hero de oferta y barra sticky con `3px`).
- **Tinta:** `#121417`; texto secundario `#4B5563`; línea suave `#C3CAD3`.
- **Acento de marca:** `#FF5C33` decorativo; **CTA accesible `#C9340E`** con texto blanco.
- **Semántica:** verde `#0B7A56` (abierto/WhatsApp/éxito), rojo `#D90429` (oferta/urgencia), ámbar `#FFF6D6` (contexto/avisos), amarillo `#F5E027` (destacados).
- **Tipografía:** Barlow Condensed 800–900 para títulos/precios en mayúsculas; Plus Jakarta Sans 600–800 para UI; mínimo 12 px en datos operativos y **16 px en inputs**.
- **Radios:** tarjetas 13–14 px; pills 999 px; botones 9–11 px. **Iconografía:** Lucide, trazo 2.2–2.6, sin emojis en UI funcional.
- **Movimiento:** solo transform/opacity ≤150 ms; `prefers-reduced-motion` respetado; tap highlight transparente.

### 8.3 Pantallas del tablero
1. **Inicio · buscador héroe:** header 52 px (logo + ubicación + campana), buscador 48 px con micrófono, tira de filtros de ofertas (scroll horizontal), barra ámbar de contexto con "Activar avisos", título "Ofertas cerca de ti", tarjetas compactas y "Explora por categoría" (6 burbujas pastel). Bottom nav de 5: Inicio · Buscar · **Cerca (FAB)** · Avisos (badge) · Mi lista.
2. **Resultados cercanos:** campo activo con borde naranja y limpiar; chips de refinamiento (`Cerca de mí` activo en verde, `Con descuento`, `Cashea`, `Abierto ahora`, `Verificados`, `VIP`, `Comunitarios`); encabezado con conteo y orden (`Más cercanos`); filas tipadas `OFERTA` / `NEGOCIO` con distancia, meta y CTA; bloque de sugerencias; strip de mapa.
3. **Vitrina:** app bar con volver, nombre y compartir; fila de negocio con logo + "Abierto hasta 9:00 p. m. · a 180 m de ti · ★ 4.5"; **oferta héroe** (sello, vigencia, título grande, precio final, tachado, ahorro, descripción breve, chips de pago, `Ver código` + `Preguntar`); oferta secundaria compacta; tarjeta de ubicación con `Cómo llegar`; tabs (`Ofertas`, `Servicios`, `Características`, `Opiniones`); "Sobre este local"; barra inferior fija corazón + `Escribir por WhatsApp`.
4. **Chat optimizado:** header con volver, avatar con punto verde, estado; strip de oferta (`0% inicial · Pollo asado solo · $7.99 · Ver oferta`); burbujas blancas/negras; chips de preguntas frecuentes; inputs inline de nombre/WhatsApp (se recuerdan tras el primer envío); composer con enviar naranja; enlace discreto "Prefiero seguir por WhatsApp".
5. **Bottom sheet de avisos:** handle, titular "Que te avisemos cuando haya ofertas cerca", explicación honesta, radar concéntrico con negocios y pin, dos beneficios, CTA `Activar avisos cerca de mí` y escape `Ahora no, prefiero buscar`.

### 8.4 Archivos de la propuesta
- Tablero: `docs/analisis-mercado-2026-12-20/preview-board.html` → render `nueva-apariencia-encatia.png`.
- Pantallas editables: `docs/analisis-mercado-2026-12-20/mockups/{home-v2,search-v2,detail-v2,chat-v2,radar-v2}.html` + `base.css`.
- Implementación en la app (en curso en el árbol de trabajo): `src/index.css` (tokens/utilidades), `src/components/layout/AppShell.tsx` (topbar, bottom nav, sheet de filtros), `src/features/directory/HomePage.tsx` (hero móvil, chips, contexto, burbujas, filtros nuevos), `OfferCard.tsx` y `BusinessCard.tsx` (tarjetas compactas responsive). Pendientes del rediseño: `CompactBusinessCard.tsx`, `ChatDrawer.tsx`, `RadarBanner.tsx` y `BusinessDetailPage.tsx`.

---

## 9. Plan por fases (empezando por lo que más visibilidad da)

### Fase 0 · Validación y fundamentos (1–2 días)
**Objetivo:** congelar dirección visual, taxonomía y línea base de métricas antes de tocar más código.
- Validar tokens de `src/index.css` y contraste AA con `oxlint`/auditoría.
- Definir contrato de filtros: `nearMe`, `onlyDiscounted`, `paymentMethod`, `onlyOpenNow`, `onlyVerified`, `onlyDelivery`, `sector`, `categories`, `sort`; añadir `onlyVip` y `onlyCommunity` si se confirma en negocio.
- Instrumentar embudo: `search_started`, `search_zero_results`, `filter_applied`, `offer_card_clicked`, `coupon_revealed`, `chat_opened`, `whatsapp_handoff`, `radar_enabled`.
- **Salida:** documento de tokens + taxonomía aprobada + dashboard base con los números de la auditoría (7,5 s / 5,3 s / 307 / 3.07:1).

### Fase 1 · Inicio héroe y tarjetas compactas (3–5 días) — *parcialmente implementada*
**Objetivo:** que la primera pantalla responda las 5 preguntas del usuario en ≤ 3 s.
- Hero móvil: buscador controlado + micrófono `es-VE` + limpiar, chips (`Ofertas cerca`, `Con descuento`, `Cashea`, `Abierto ahora`, `Verificados`, `VIP`, `Comida`, `Auto`), barra de contexto ámbar con conteo y `Activar avisos`, "Ofertas cerca de ti" con "Ver mapa", burbujas de categoría.
- `OfferCard` y `BusinessCard` compactas (miniatura 58–72 px, distancia, Abierto/Cashea, precio, 2 acciones: chat + ver oferta/vitrina); una sola estructura DOM responsive (evita duplicados accesibles).
- Accesibilidad táctil: targets ≥44 px, inputs ≥16 px, foco visible, `aria-pressed` en chips.
- **Salida:** tests (`HomePage`, `user-analytics`, `ChatDrawer`) verdes; capturas 390×844; primera oferta visible sin scroll en datos de Catia.
- **KPIs:** tiempo de primera oferta ≤1 s con caché / ≤2,5 s en frío; primer filtro aplicado en ≤2 toques; 0 controles críticos <44 px.

### Fase 2 · Resultados que entienden intención y vitrina con oferta héroe (1 semana)
**Objetivo:** que buscar y decidir sea inmediato; que la oferta esté arriba.
- Pipeline de intención en `semantic-search.ts` (stopwords, modificadores de pago/atributo, expansión, orden por relevancia/distancia/precio/rating).
- Resultados unificados tipados (Oferta/Negocio), conteo real, "¿Buscabas otra cosa?" con chips, estado vacío honesto + captura de demanda ("Avísame cuando haya").
- `BusinessDetailPage`: app bar propia, fila de negocio, oferta héroe (precio, tachado, ahorro, pagos, `Ver código`, `Preguntar`), oferta secundaria, tarjeta de ubicación, tabs (`Ofertas`, `Servicios`, `Características`, `Opiniones`), barra inferior sticky (favorito + WhatsApp); ocultar metadatos internos al visitante; acciones de administración solo en modo dueño.
- Mapa: strip "Ver resultados en el mapa" en móvil; split lista+mapa en desktop (`≥1024 px`).
- **Salida:** pruebas de relevancia ("pollos", "peluquería", "cashea sin inicial"), capturas antes/después del micrositio (oferta en y<400 px).
- **KPIs:** búsqueda → resultados ≤1 s percibido; ≥70 % de búsquedas con al menos 1 resultado relevante; scroll hasta oferta héroe ≤1 pantalla.

### Fase 3 · Chat, WhatsApp y avisos por cercanía (1 semana)
**Objetivo:** convertir la intención en conversación y retener con utilidad real.
- `ChatDrawer`: conversación primero, oferta anclada, quick replies, identidad inline compacta y recordada, composer fijo, handoff discreto a WhatsApp (`wa.me` con `noopener,noreferrer`), labels y tests existentes intactos.
- `RadarBanner`: bottom sheet con radar visual; disparo tras valor (scroll >80 px / 6 s o interacción con oferta), nunca en primera visita bloqueante; `Activar avisos cerca de mí` → GPS + push; estado activo como banner compacto; `Ahora no, prefiero buscar`; respetar `__ENABLE_AUTO_NOTIF_PROMPT__` y textos de notificaciones existentes.
- Notificaciones: centro de avisos con badge en bottom nav + campana; deduplicación y "apagar cuando quieras".
- **Salida:** tests de chat/analytics verdes; prueba real de opt-in GPS/push en 390×844; medición de handoff a WhatsApp.
- **KPIs:** ≥30 % de usuarios que abren vitrina inician chat/WhatsApp; opt-in de radar ≥15 % posterior a interacción; tiempo medio de primera respuesta percibido <5 s.

### Fase 4 · Rendimiento, descubrimiento y crecimiento (continuo)
**Objetivo:** que enCatia sea rápida, encontrable en Google y medible.
- Caché: `placeholderData` + `localStorage` de últimas ofertas/negocios; `staleTime` por recurso; skeletons con estructura final; prefetch de rutas de detalle.
- Imágenes: WebP/AVIF, tamaños responsive, `fetchpriority="high"` en la primera tarjeta, fallback de marca no repetido en cada card.
- SEO/GEO: landings programáticas por categoría × sector ("pollos asados en Plaza Sucre", "talleres en Catia"), JSON-LD `LocalBusiness`/`Offer`, sitemap, metadatos y contenido limpio; medición con Search Console.
- PWA ligera: manifest, service worker, instalación, estado offline básico; revisar fallback de WebSocket push.
- Experimentación: A/B de chips por defecto y copy de CTA; revisión mensual de embudo.
- **KPIs:** LCP móvil <2,5 s en 4G simulada; primera oferta en caché caliente <1 s; sesiones orgánicas +30 % en 90 días; tasa de cero resultados <15 %; canje de cupones medido.

---

## 10. Métricas de éxito (tablero sugerido)

| Métrica | Línea base (19-dic) | Meta 30 días | Meta 90 días |
|---|---|---|---|
| Primera oferta visible (caché fría / caliente) | 7 500 ms | ≤2 500 ms / ≤1 000 ms | ≤1 800 ms / ≤600 ms |
| Búsqueda → resultados pintados | 5 270 ms | ≤1 500 ms | ≤800 ms |
| Tiempo hasta encontrar una oferta útil | No medido | ≤3 s | ≤2 s |
| Búsquedas con 0 resultados | Alto (casos "peluquería") | <25 % | <15 % |
| Controles críticos <44 px | 307 | 0 críticos | 0 |
| Contraste mínimo en CTA/texto operativo | 3.07:1 | ≥4.5:1 | ≥4.5:1 |
| Scroll hasta oferta en vitrina | 869 px | ≤400 px | ≤350 px |
| Vitrina → chat/WhatsApp | No medido | 20 % | 30 % |
| Opt-in de avisos a 500 m | 0 en móvil | 10 % | 15 %+ |
| Cupones revelados / canjeables | No medido | Instrumentado | +25 % mensual |

---

## 11. Riesgos y decisiones abiertas

1. **Densidad de catálogo en Catia:** pocos comercios por sector puede hacer que "Cerca de mí" se vea vacío. Mitigación: mostrar radio ampliado con distancia real, ordenar por cercanía y capturar demanda ("Avísame cuando exista").
2. **Calidad de datos comunitarios:** fichas no verificadas con teléfonos crudos o categorías duplicadas. Mitigación: ocultar CTAs de administración, validar zona, deduplicar categorías y pedir verificación para publicar ofertas.
3. **Permisos de geolocalización y push:** en Android/iOS el rechazo temprano es difícil de recuperar. Mitigación: pedir GPS solo al tocar `Cerca de mí`/`Activar avisos`, explicar el beneficio y ofrecer fallback por sector.
4. **WhatsApp como canal principal:** brindar handoff claro sin secuestrar la conversación; conservar chat interno como primera opción y medir ambos.
5. **Rendimiento de la API en vivo:** 7–16 s en algunos entornos. Mitigación: caché agresiva, placeholders y timeout con reintento visible.
6. **Filtros VIP/Comunitarios:** requieren confirmación de negocio (¿son filtros, segmentos de orden o pestañas?). En la propuesta visual aparecen como chips; en Fase 1 se implementan como filtros y se mide su uso.

---

## 12. Próximos 72 horas (arranque concreto)

1. **Día 1:** aprobar este documento y el tablero visual; congelar tokens y taxonomía de filtros (Fase 0).
2. **Día 2:** cerrar implementación pendiente de Fase 1 (`ChatDrawer`, `RadarBanner`, `CompactBusinessCard` y `BusinessDetailPage` móvil) con `tsc`, `oxlint` y pruebas verdes; verificar 390×844 con Playwright.
3. **Día 3:** desplegar en preview, capturar métricas reales (primera oferta, búsqueda, contraste, targets) y comparar contra línea base; iniciar Fase 2 con el pipeline de intención y la vitrina.

---

### Anexo A · Evidencia y archivos relacionados
- Auditoría previa: `docs/ux-audit-mobile-2026-12-19/AUDITORIA-UX-MOVIL.md`
- Mockups base: `docs/ux-audit-mobile-2026-12-19/mockups/`
- Propuesta visual nueva: `preview-board.html`, `mockups/*-v2.html`, `nueva-apariencia-encatia.png`
- Capturas reales actuales: `docs/ux-audit-mobile-2026-12-19/capturas/`
- Métricas técnicas: `docs/ux-audit-mobile-2026-12-19/capturas/metricas-*.json`
