# Análisis Funcional y Propuestas Tecnológicas — Ecosistema `esmasbarato.com` + Tarjetas Digitales + AIPOS

> **Fecha:** `2026-12-04 12:04:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Documento:** `03-arquitectura-funcional-y-propuestas-tecnologicas.md` — Auditoría de Capacidades Actuales (`v0.9.12`) y Propuestas Tecnológicas para Comerciantes, Usuarios y Sistema de Tarjetas Digitales (Fase de Análisis previo a código)

> **Nota de Alcance (`2026-12-06`):** Tras la sesión `/grill-me`, la sección 7 (*Sistema de Tarjetas Digitales*) fue **omitida del alcance actual**. La especificación técnica ejecutable aprobada para implementación inmediata se encuentra en [`specs/16-web-push-radar-billetera-panel-comerciante.spec.md`](../specs/16-web-push-radar-billetera-panel-comerciante.spec.md).

---

## 1. Mapa Ejecutivo: ¿Qué YA Existe en Producción vs. Qué Proponemos Construir?

`esmasbarato.com` opera hoy sobre una infraestructura propia de alto rendimiento en **VPS Linveo** (`PostgreSQL 17 + PostGIS 3.5`, `PostgREST`, `GoTrue`, `Redis 7`, `Garage S3 WebP`, `BullMQ Orchestrator`, `Python Enricher`, `Gosom Scraper`) + **Cloudflare Pages Edge** (`HTMLRewriter` SSR). Esto permite implementar casi todas las nuevas propuestas con **costo adicional de infraestructura cercano a `$0`**.

| Capacidad Solicitada | Estado Actual (`v0.9.12`) | Evolución Tecnológica Propuesta | Prioridad |
| :--- | :--- | :--- | :---: |
| **Localización de nuevos negocios en buscadores** | ✅ Edge SSR, `/comercio`, `/categoria`, `/tag`, `/referencia`, Sitemaps vivos, `llms.txt` vivo, IndexNow automático | 🔼 Autocompletado semántico por intención + ordenamiento por distancia GPS real (`ST_DWithin`) + tarjetas enriquecidas con estado "Abierto ahora" y ofertas | **P1** |
| **Publicación de ofertas calientes** | ✅ Modal en `/mi-negocio` (`UTC-4`), cupón enmascarado, ranking `Boost > VIP > Comercio`, moderación `/admin`, share 1-clic | 🔼 "Oferta Express en 30s" con plantillas por rubro, programación de fecha futura (quincenas), auto-generador de arte para Estados/Reels, alertas pre-vencimiento y relanzamiento 1-clic | **P1** |
| **Notificaciones y Mensajería Omnicanal (Comerciante + Usuario)** | 🟡 21 plantillas editables + Cola WhatsApp PC→Móvil + Opt-in `Notification` local + `notification_subscriptions` | 🚀 **Web Push real vía VAPID en `sw.js`** (llega con navegador cerrado) + **Motor de Disparadores en BullMQ/Redis** + Bot Telegram / WhatsApp Channels por zona + WhatsApp Cloud API (Fase 2) | **P0** |
| **Ubicación GPS en el sitio y alrededores (Zona, Sector, Cuadra)** | 🟡 Botón "Ubícame" en splash + `haversineMeters` + polígonos PostGIS `geo_blocks` (`100m×100m`) y `geo_anchors` | 🚀 **Radar de Cuadra PWA** (`watchPosition` + `get_nearby_block_offers_rpc` con cooldown anti-spam) + **Fase B: App Ligera Nativa (Capacitor/Expo)** para geofencing real con pantalla apagada | **P0 / P2** |
| **Inteligencia para el Comerciante** (visitas, opiniones, vencimientos, recomendaciones) | 🟡 Métricas 30d básicas (vistas, WhatsApp, cupones, chats, likes) + listado de leads | 🚀 Panel avanzado en `/mi-negocio`: **origen de visitas (`QR` vs `Google` vs `Radar`)**, **feed de opiniones con respuesta pública**, **semáforo de vencimiento (`24h`/`2h`)** y **Motor de Recomendaciones de Demanda Local** basado en `user_activity_events` | **P0** |
| **Experiencia completa del Usuario** (cupones guardados, QR fachada, estrellas, favoritos sitio/zona) | ✅ QR Sticker imprimible, estrellas Bayesianas `1.0–5.0★`, favoritos comercio, botón favorito sitio + PWA prompt | 🚀 **Billetera de Cupones Offline** (QR de canje único + descarga PNG + Apple/Google Wallet Fase 2), **QR de fachada con atribución (`?src=qr_fachada`)**, **manifiesto PWA dinámico por zona (`enCatia` en pantalla de inicio)** y respaldo cross-device opcional | **P0 / P1** |
| **NUEVO: Sistema de Tarjetas Digitales (Manual + Integrado AIPOS)** | ⚪ No implementado aún (solo existe billetera/fidelización base en AIPOS Enterprise) | 🌟 **Módulo completo de Tarjetas Digitales** (Presentación/Vitrina + Sellos/Fidelización + Saldo/Prepago/Vuelto) en **Modo Manual** (incluido al suscribirse a `esmasbarato.com`) y **Modo Automático** conectado con **cualquier versión de AIPOS** (`Express`, `Starter/Pro/Enterprise Retail & Food`) | **P0 (Diferenciador Estrella)** |

---

## 2. Cómo se Localizan los Nuevos Negocios en el Buscador (Google, IA y Buscador Interno)

### 2.1. En Buscadores Externos (Google, Bing, ChatGPT, Perplexity, Gemini)
El flujo ya construido en `v0.9.10`–`v0.9.12` funciona como una máquina automática de indexación en 4 pasos:
1. **Alta instantánea:** El negocio entra por `/publicar`, por alta rápida de campo o al migrarse desde el Escáner `100m × 100m`.
2. **Pre-renderizado Edge en el primer byte (`functions/_middleware.ts`):** Sin esperar JavaScript, Cloudflare Edge entrega `<title>`, `canonical`, geo-etiquetas `VE`, Schema.org `@graph` (`LocalBusiness`, `AggregateRating`, `OpeningHoursSpecification`, `makesOffer`, `knowsAbout` con `#tags`) y HTML semántico con `<h1>`.
3. **Auto-descubrimiento vivo:** El negocio, su categoría (`/categoria/:slug`), sus `#tags` (`/tag/:slug`) y su punto de referencia (`/referencia/:slug`) entran de inmediato en `/sitemap-live.xml`, `/llms.txt` y `/llms-full.txt` sin recompilar la web.
4. **Aviso proactivo (`IndexNow`):** `POST /api/indexnow` notifica automáticamente las URLs recién creadas a los buscadores compatibles.

### 2.2. Propuesta de Evolución del Buscador Interno Hiperlocal
Para que un vecino encuentre un negocio recién agregado en menos de 3 segundos:
- **Búsqueda Híbrida Full-Text + Trigram + Proximidad PostGIS (`search_businesses_smart_rpc`):**
  - Tolera errores de escritura venezolanos comunes (*"caucho"*, *"cauchera"*, *"barveria"*, *"cachapa"*, *"cashea"*), busca simultáneamente en nombre, categoría, `#tags`, productos de vitrina, sector y punto de referencia (`pg_trgm` + `unaccent`), y pondera la cercanía real al usuario (`ST_Distance`).
- **Chips de Intención Rápida en la Barra de Búsqueda:**
  - *"Cerca de mí (< 300m)"*, *"Abierto ahora"*, *"Acepta Cashea"*, *"Con Oferta Hoy"*, *"Con Tarjeta Digital"*, *"Nuevos esta semana"*.
- **Badge "Recién llegado a tu sector" (14 días):**
  - Impulso temporal en resultados de búsqueda y carrusel de novedades para que todo comercio recién inscrito obtenga sus primeras visitas y reseñas desde la semana 1.

---

## 3. Cómo se Publican y Gestionan las Ofertas Calientes

### 3.1. Flujo Actual + Optimización "Oferta en 30 Segundos"
1. **Creación ultrarrápida (`/mi-negocio` → *Nueva Oferta*):**
   - **Propuesta de Plantillas por Rubro:** El dueño elige un atajo (*"2×1 Hoy"*, *"Combo Quincena"*, *"Descuento Pago Móvil / Efectivo"*, *"Happy Hour / Horas Flojas"*) que pre-llena estructura ganadora, código de cupón sugerido y vigencia en hora `America/Caracas (UTC-4)`.
   - **Programación de Publicación:** Permitir agendar ofertas para días específicos (ej. programar el miércoles una oferta que se encienda automáticamente el viernes de quincena a las 8:00 AM `UTC-4`).
2. **Moderación Ágil y Automática por Nivel de Confianza:**
   - Comercios nuevos o Plan Gratis pasan por moderación rápida en `/admin` (control anti-spam y ofertas falsas).
   - **Propuesta:** Comercios **Verificados / VIP** con historial limpio (≥ 3 ofertas aprobadas sin reportes) obtienen **Publicación Inmediata con Auditoría Posterior** para poder lanzar promos relámpago de 3 horas sin esperar aprobación manual.
3. **Generador Automático de Imagen Promocional (1 clic):**
   - Al aprobarse la oferta, el sistema genera en cliente (Canvas/SVG) un arte cuadrado `1080×1080` y vertical `1080×1920` con foto del producto, precio/descuento, código enmascarado, QR directo al cupón y marca de la zona (`enCatia`), listo para subir a Estados de WhatsApp, Instagram Stories y TikTok junto a la barra `SocialShareBar`.

---

## 4. Sistema Integral de Notificaciones y Mensajería Omnicanal

Objetivo: mantener **siempre conectados** tanto al **comerciante** como al **usuario común** sobre nuevas ofertas calientes, nuevos comercios, vencimientos y actividad de vitrina, **sin generar spam ni depender de plataformas caras desde el día 1**.

### 4.1. Arquitectura de 4 Capas sobre Infraestructura Propia (VPS Linveo)

```
┌────────────────────────────────────────────────────────────────────────────┐
│                   EVENTOS EN POSTGRESQL (esmasbarato-postgis)              │
│  Nueva Oferta · Oferta por Vencer · Nuevo Comercio · Reseña · Chat · GPS   │
└────────────────────────────────────┬───────────────────────────────────────┘
                                     │ Trigger / Worker Cron
                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│            MOTOR DE REGLAS Y COLAS (BullMQ + Redis 7 en Linveo)            │
│  · Segmentación: Estado → Zona → Sector → Cuadra → Categorías Favoritas    │
│  · Anti-Fatiga (Rate Limit): máx 2 push/día por usuario · Horas silenciosas│
│    (21:00 a 07:30 UTC-4) · Cooldown por cuadra (4 horas)                   │
└───────────┬────────────────────┬─────────────────────┬─────────────────────┘
            │                    │                     │
            ▼                    ▼                     ▼
  ┌──────────────────┐ ┌──────────────────┐  ┌──────────────────────────┐
  │ CAPA 1 (COSTO $0)│ │ CAPA 2 (IN-APP)  │  │ CAPA 3 (MENSAJERÍA)      │
  │ Web Push VAPID   │ │ Bandeja Campana  │  │ · Cola WhatsApp PC→Móvil │
  │ en public/sw.js  │ │ + Badges en vivo │  │ · Canales Telegram/WA    │
  │ (Android + iOS   │ │ + Feed Ofertas   │  │   por Zona (@enCatia)    │
  │  PWA instalada)  │ │   de mi Zona     │  │ · WhatsApp Cloud API     │
  └──────────────────┘ └──────────────────┘  │   (Fase 2 Comerciantes)  │
                                             └──────────────────────────┘
```

### 4.2. Matriz de Disparadores hacia el USUARIO / CLIENTE

| Evento Disparador | Canal Principal | Segmentación Inteligente | Ejemplo de Aviso |
| :--- | :--- | :--- | :--- |
| **Nueva Oferta Caliente en su Zona/Sector** | Web Push + Campana + Canal Zona | Usuarios suscritos a esa zona/sector o que filtraron esa categoría (`user_activity_events`) | *"🔥 2×1 en Almuerzos hoy en Pérez Bonalde (a 120m del Metro). Guarda tu cupón antes de las 3:00 PM."* |
| **Alerta GPS de Cuadra (Radar Activo)** | Push Local / In-App / Geofence Nativo | Usuario entra a un bloque `geo_blocks` con ofertas activas (cooldown 4h) | *"📍 Estás en la cuadra de Plaza Sucre: 3 comercios tienen ofertas calientes ahora mismo."* |
| **Nuevo Comercio Verificado en su Zona** | Web Push (resumen semanal) + Campana | Usuarios de la zona interesados en esa categoría | *"✨ Nuevo comercio verificado enCatia: Taller Turbo Express (acepta Cashea · 4.9★)."* |
| **Cupón Guardado por Vencer** | Web Push + Campana | Usuario que guardó un cupón sin canjear (`4 horas` antes de expirar en `UTC-4`) | *"⏳ Tu cupón de 20% OFF en Barbería El Corte vence hoy a las 7:00 PM."* |
| **Comercio Favorito Publica Nueva Oferta** | Web Push inmediato (alta prioridad) | Usuarios que marcaron `♥` en ese comercio | *"❤️ Tu favorito Panadería La Central acaba de publicar combo de cachitos hoy."* |
| **Movimiento en Tarjeta Digital** | Web Push + Comprobante en App | Dueño de la tarjeta tras sellado, abono o premio desbloqueado | *"🎉 ¡Sumaste tu sello 5/6 en Barbería El Corte! En tu próxima visita tu corte es GRATIS."* |

### 4.3. Matriz de Disparadores hacia el COMERCIANTE

| Evento Disparador | Canal Principal | Valor para el Comerciante | Ejemplo de Aviso |
| :--- | :--- | :--- | :--- |
| **Nuevo Cliente Descubre Cupón / Escribe al Chat** | Web Push + Badge `/mi-negocio` + Telegram/WA | Respuesta rápida que cierra ventas calientes | *"🎫 Nuevo cupón descubierto en tu oferta 'Cambio de Aceite' + 1 mensaje pendiente en chat."* |
| **Nueva Opinión / Calificación con Estrellas** | Web Push + Email/WA | Gestionar reputación en minutos y agradecer | *"⭐ María G. calificó tu comercio con 5 estrellas: 'Excelente atención con Cashea'. Responde ahora."* |
| **Oferta por Vencer (`24h` y `2h` antes)** | Web Push + Cola WA / Telegram | Evita quedarse sin ofertas visibles en portada | *"⏰ Tu oferta 'Combo 2×1' vence mañana a las 6:00 PM. Toca aquí para renovarla o lanzar una nueva."* |
| **Recomendación Inteligente de Publicación** | Web Push (Lunes/Jueves) + Panel `/mi-negocio` | Publicar justo cuando hay demanda sin cubrir | *"📈 64 vecinos buscaron 'repuestos + Cashea' en tu sector esta semana y solo hay 1 oferta. ¡Publica una hoy!"* |
| **Resumen Semanal de Rendimiento** | WhatsApp / Telegram / Panel | Demuestra ROI claro de la suscripción (`$2.50–$15/mes`) | *"📊 Resumen semanal: 142 visitas a tu vitrina, 19 clics a WhatsApp, 11 cupones guardados y 8 sellos en Tarjetas Digitales."* |
| **Alerta de Suscripción / Renovación / Beneficio AIPOS** | WhatsApp / Panel | Retención y upsell natural sin fricción | *"🚀 Ya superaste 30 sellos manuales este mes. Conecta AIPOS Express y automatiza tus tarjetas en caja."* |

---

## 5. Ubicación del Usuario en el Sitio y Alrededores (GPS, Radar de Cuadra y Geofencing)

### 5.1. Cómo Aprovechamos el Árbol Geográfico PostGIS Existente (`24 Estados → 48 Zonas → 127 Sectores → Cuadras N×N m`)
Cada comercio verificado posee coordenadas `latitude / longitude` + `geom` PostGIS, vinculado a su `zone_id`, `sector`, `block_id` (cuadra exacta de `100m × 100m` o tamaño configurado) y sus `nearest_anchors` (`< 300m`).

### 5.2. Solución Técnica Honesta en 2 Fases (Respetando Límites Reales de Navegadores iOS/Android)

> **Nota técnica clave de transparencia:** Por políticas de privacidad y batería de Apple (Safari iOS) y Google (Chrome Android), una página web/PWA **solo puede leer el GPS cuando el usuario tiene la app abierta o activa en pantalla**; un navegador web no permite rastrear GPS en segundo plano con el teléfono bloqueado en el bolsillo. Por eso diseñamos una **arquitectura progresiva de dos fases**:

#### Fase A — Inmediata en Web / PWA (Sin pasar por App Store / Play Store)
1. **Modo "Radar en mi Cuadra" (Activo al abrir `esmasbarato.com`):**
   - Botón destacado en la barra superior: **"📍 Radar Cerca de Mí"**.
   - Al activarlo, usa `navigator.geolocation.watchPosition` (con `enableHighAccuracy: true`, muestreo eficiente cada `45–60s` o desplazamiento `> 40m`) y llama a un nuevo RPC PostGIS:
     ```sql
     get_nearby_block_offers_rpc(p_lat DOUBLE PRECISION, p_lng DOUBLE PRECISION, p_radius_m INTEGER DEFAULT 250)
     ```
   - El RPC ejecuta `ST_Contains(geo_blocks.geom, user_point)` para identificar la **cuadra exacta** donde está parado el usuario más los comercios en un radio de `150m–300m`, devolviendo:
     - Nombre de la cuadra y punto de referencia más cercano (*"Estás a 45m de Metro Pérez Bonalde"*).
     - Lista instantánea de **Ofertas Calientes en esta cuadra** ordenadas por metros reales (`a 20m`, `a 65m`, `a 110m`).
     - Banner interactivo + notificación local inmediata (con cooldown de 4h por cuadra para no molestar).
2. **Anclaje por Código QR de Fachada (El "Geofencing Físico" de Cero Batería):**
   - Cuando el peatón escanea el **Sticker QR** pegado fuera del comercio (`/comercio/:slug?src=qr_fachada&block=:blockId`), la plataforma **sabe exactamente en qué cuadra está parado sin siquiera pedir permiso GPS**, le abre la vitrina del local y, debajo, muestra un carrusel *"Otras ofertas calientes en esta misma cuadra"*.
3. **Ubicación Favorita + Push por Sector/Cuadra (Funciona con Navegador Cerrado):**
   - El usuario selecciona sus **1 a 3 sectores o cuadras habituales** (ej. *"Donde vivo: Los Flores"*, *"Donde trabajo: Bulevar de Catia"*) y recibe **Web Push VAPID real** en cualquier momento del día aunque tenga el navegador cerrado.

#### Fase B — App Ligera Nativa *"esmasbarato Radar"* (Capacitor / Expo React Native · Mes 5–6)
- Envuelve la experiencia PWA en una app liviana (`< 15 MB`) para Android/iOS con **Geofencing nativo de bajo consumo** (`Android GeofencingClient` + `iOS CLCircularRegion`).
- Sincroniza únicamente los 15–20 polígonos de cuadras con ofertas activas en la zona del usuario (consumo de batería mínimo, sin rastreo continuo por segundo).
- **Resultado:** El usuario camina con el teléfono en el bolsillo por el Bulevar de Catia y, al entrar a una cuadra con una oferta caliente de su interés, **el teléfono vibra automáticamente** con la alerta y el botón directo al cupón.

---

## 6. Propuestas Tecnológicas Detalladas por Beneficiario

### 6.1. Para el Comerciante (`/mi-negocio` — Centro de Mando Comercial)

| Necesidad del Comerciante | Solución Tecnológica Propuesta | Datos / Base Técnica Requerida |
| :--- | :--- | :--- |
| **1. Saber quiénes visitan su vitrina** | **Tablero de Audiencia y Embudo en `/mi-negocio`:**<br>• **Tráfico agregado (privacidad respetada):** visitas diarias/30d, horas pico, día con más interés, origen del tráfico (`QR en fachada`, `Google/IA`, `Radar de Cuadra`, `Buscador interno`, `Compartido WhatsApp`).<br>• **Visitantes identificados (Leads con consentimiento):** lista de vecinos que revelaron cupones, iniciaron chat o activaron su Tarjeta Digital (nombre, teléfono, fecha y oferta de interés) con botón 1-clic para escribirles por WhatsApp. | Cruce de `business_metric_events` + `user_activity_events` (con `utm_source` / `src=qr_fachada`) + `visitor_leads` + titulares de `digital_cards` |
| **2. Saber quiénes opinan y gestionar reputación** | **Módulo "Opiniones y Estrellas" en `/mi-negocio`:**<br>• Alerta inmediata al recibir una reseña (`1.0–5.0 ★`).<br>• Botón **"Responder públicamente como Propietario"** (genera enorme confianza frente a futuros clientes).<br>• Enlace QR / WhatsApp *"Pedir calificación a mi cliente"* para multiplicar reseñas reales tras cada compra. | Ampliación de `business_reviews` (`merchant_reply`, `merchant_replied_at`) + RPC autenticado por PIN |
| **3. Saber cuándo se vence una oferta** | **Semáforo de Vigencia + Alertas Proactivas:**<br>• Indicador visual en cada oferta (`Activa · 4 días`, `⚠️ Vence en 18h`, `🔴 Vencida`).<br>• Notificación automática `24h` y `2h` antes del vencimiento (`America/Caracas`, `UTC-4`).<br>• Botón **"Renovar +7 días en 1 clic"** o **"Duplicar con nuevo precio"** sin volver a subir fotos ni llenar todo el formulario. | Cron worker en `esmasbarato-orchestrator` consultando `offers.valid_until` en `UTC-4` + nueva mutación `duplicateOrExtendOffer` |
| **4. Saber cuándo debe publicar ofertas (Recomendaciones)** | **Asesor Inteligente de Demanda Local (Motor de Reglas + Datos Reales):**<br>• Analiza `user_activity_events` de los últimos 14 días en la misma `zone_id` / `sector` / `category`.<br>• Detecta **brechas de demanda** (búsquedas altas con pocas ofertas activas), **días/horas pico** del sector (ej. jueves 4 PM–7 PM y quincenas) e **inactividad del comercio** (`> 10 días` sin ofertas).<br>• Muestra tarjetas accionables en `/mi-negocio`: *"⚡ Oportunidad en Pérez Bonalde: 52 búsquedas de 'Barbería + Pago Móvil' esta semana. Publica una oferta para el viernes."* + botón directo *"Crear esta oferta ahora"*. | Nuevo RPC `get_merchant_recommendations_rpc(p_business_id)` sobre `user_activity_events` + `offers` + calendario quincenal VE |

### 6.2. Para el Usuario / Cliente (Experiencia Móvil Sin Fricción)

| Necesidad del Usuario | Solución Tecnológica Propuesta | Estado y Mejora Concreta |
| :--- | :--- | :--- |
| **1. Conocer ofertas calientes en su zona, sector y cuadra** | **Portada Hiperlocal + Feed "Hoy en tu Cuadra":** Selector en cascada `Zona → Sector → Cuadra/Referencia`, ordenamiento por cercanía y vigencia `UTC-4`, más suscripción a alertas push filtrables por categorías favoritas. | Potencia `HomePage.tsx` + nuevo filtro por cuadra/proximidad GPS |
| **2. Recibir notificaciones al entrar a una cuadra por GPS** | **Radar de Cuadra (Fase A PWA + Fase B App Nativa Geofencing):** Aviso no intrusivo con contador de ofertas activas en esa cuadra (`a < 150m`), botón directo a cupones y silenciador rápido por 24h. | Nuevo módulo `src/features/radar/` + RPC PostGIS `get_nearby_block_offers_rpc` |
| **3. Recibir cupones y guardarlos en el teléfono** | **"Mi Billetera de Cupones" (100% Offline-First):**<br>• Al revelar o reclamar un cupón, se guarda automáticamente en su billetera local (`IndexedDB` + caché SW) con **código legible + código QR de canje único**, foto del comercio, cuenta regresiva `UTC-4` y ubicación.<br>• Botón **"Guardar imagen en galería (PNG)"** (funciona sin señal dentro de un local o sótano).<br>• **Fase 2:** Exportación nativa a **Google Wallet** y **Apple Wallet (`.pkpass`)** desde servidor Linveo. | Evolución de `CouponRevealModal.tsx` → nuevo drawer/ruta `/mi-billetera` + generador de tarjeta cupón Canvas/PNG + tabla `claimed_coupons` |
| **4. Escanear QR fuera del comercio y ver la vitrina** | **Experiencia "Modo Fachada" (`?src=qr_fachada`):**<br>• El Sticker QR en la puerta abre la vitrina en `< 1.5s` (WebP + Edge + SW).<br>• Muestra cabecera contextual *"📍 Estás en [Nombre del Local]"* con botones inmediatos: **Ver Ofertas de Hoy**, **Catálogo / Precios**, **Activar Tarjeta Digital**, **Opinar ★** y **WhatsApp**.<br>• Registra la visita como `source = 'qr_fachada'` en las estadísticas del comerciante. | Extensión de `StickerQrPrinter.tsx` + detección de query param en `BusinessDetailPage.tsx` |
| **5. Dar estrellas y opinar en cualquier comercio** | **Reputación Vecinal Transparente:**<br>• Calificación Bayesiana `1.0–5.0 ★` (ya implementada) ampliada con **etiquetas rápidas de opinión** (*"Buen precio"*, *"Atención rápida"*, *"Acepta Cashea"*, *"Lugar limpio"*), opción de foto del producto/servicio y visualización de respuesta del dueño. | Evolución de `ReviewModal.tsx` y `business_reviews` |
| **6. Agregar como favorito un comercio** | **"Mis Comercios Favoritos" con Alertas Directas:**<br>• Al tocar `♥` en un local, además de guardarlo en `FavoritesDrawer`, el usuario puede activar *"Avísame cuando publique oferta caliente"* (uniendo favoritos con Web Push). | Conexión de `favoriteBusinessIds` con `notification_subscriptions` |
| **7. Agregar como favorita la página `esmasbarato` y su zona** | **Instalación PWA por Subdominio de Zona (`manifest` dinámico):**<br>• El botón `♥` de la barra superior (Spec 13) dispara el prompt nativo **"Instalar en pantalla de inicio"** (`beforeinstallprompt` en Android + guía visual de 2 pasos en Safari iOS).<br>• **Mejora clave:** Servir `/manifest.webmanifest` dinámicamente desde Cloudflare Edge (`functions/manifest.webmanifest.ts`) según el subdominio activo: si el usuario entra a `encatia.esmasbarato.com`, el ícono instalado en su teléfono se llama **"enCatia · esmasbarato"** y abre directo en su zona! | Nueva Edge Function `functions/manifest.webmanifest.ts` + refuerzo visual del banner de instalación por zona |

---

## 7. Propuesta Estrella: Nuevo Sistema de Tarjetas Digitales (`esmasbarato` Manual + Integración Total AIPOS)

Este módulo convierte a `esmasbarato.com` de un "directorio donde la gente mira ofertas" en un **sistema cotidiano de retención y recompra** que amarra al usuario con el comercio y al comercio con el ecosistema **AIPOS Suite**.

### 7.1. Concepto Unificado: Una Sola Tarjeta Digital Multi-Propósito por Comercio
Cada comercio suscrito (`Plan Comercio` o `Plan VIP` en `esmasbarato.com`, o cliente activo de **cualquier versión de AIPOS**) puede activar su **Tarjeta Digital Oficial**, con su logo, colores/sello y un **QR personal único** para cada cliente guardado en el teléfono del comprador (`/mi-billetera` + acceso offline + futuro Google/Apple Wallet).

El comercio elige qué **modalidades** habilita en su tarjeta:
1. **Tarjeta de Presentación y Vitrina Interactiva (Base — Siempre incluida):**
   - Reemplaza las tarjetas de papel: incluye logo, QR hacia la vitrina en `esmasbarato.com`, contacto vCard descargable, horario en vivo, métodos de pago (`Pago Móvil`, `Cashea`, `Zelle`) y ubicación en mapa.
2. **Tarjeta de Fidelización por Sellos o Puntos (*Cliente Frecuente*):**
   - Ejemplo clásico de calle: *"Acumula 6 sellos (cortes, almuerzos, lavados de carro, compras ≥ $10) y el 7mo es GRATIS o tiene 25% OFF"*.
   - Muestra barra visual de progreso (*Goal-Gradient Effect*: cuando el cliente lleva 4/6 sellos, acelera sus visitas para completar el premio).
3. **Tarjeta de Saldo Prepago / Gift Card / Billetera de Vuelto (*Billetera del Local*):**
   - Resuelve un problema real diario en Venezuela: **la falta de sencillo en dólares**. Si un cliente paga con `$20` una cuenta de `$17`, en lugar de perder la venta o dar un papelito, el comercio le acredita **`$3.00` a favor en su Tarjeta Digital** (o le vende una Gift Card prepagada para regalar). El cliente ve su saldo exacto en el teléfono y regresa obligatoriamente a gastarlo en ese mismo local.

### 7.2. Comparativa de Operación: Modo Manual (`esmasbarato`) vs. Modo Automático (`AIPOS`)

| Dimensión | **Nivel 1: Modo Manual (`esmasbarato.com`)** | **Nivel 2: Modo Automático (Cualquier Versión AIPOS)** |
| :--- | :--- | :--- |
| **Quién puede acceder** | Todo comercio con **Plan Comercio** (`$2.50–$5/mes`) o **Plan VIP** (`$5–$15/mes`) suscrito en `esmasbarato.com` | Todo comercio que adquiera o ya use **AIPOS Express**, **AIPOS Starter / Pro / Enterprise Retail** o **AIPOS Starter / Pro / Enterprise Food** |
| **Hardware necesario** | Solo el teléfono celular del dueño o encargado (navegador web `/mi-negocio`) | Caja POS AIPOS (PC, tablet, terminal móvil o kiosko) + lector de código de barras/QR o pantalla táctil |
| **Emisión de tarjeta al cliente** | El cliente escanea el QR del local (o recibe enlace por WhatsApp), ingresa su nombre y teléfono una sola vez y recibe su Tarjeta Digital al instante | Automático al registrarse como cliente en caja AIPOS (cédula/teléfono) o al vincular su tarjeta existente de `esmasbarato.com` |
| **Cómo se suman sellos / puntos / saldo** | El comerciante abre el **Escáner QR integrado en `/mi-negocio`**, apunta al QR del teléfono del cliente, elige `+1 sello` o `+$ saldo`, ingresa monto/nota opcional y confirma con su **PIN rápido** | **100% Automático al facturar en caja:** al cobrar la venta en AIPOS, el sistema calcula automáticamente los puntos/sellos según el total/productos o abona el vuelto digital, y sincroniza en tiempo real vía webhook hacia la tarjeta del cliente |
| **Cómo se canjea un premio o saldo** | Escaneo del QR del cliente + confirmación con PIN de propietario → saldo/sellos se descuentan y queda recibo digital para ambos | **Cero fraude / Cero error de cajero:** el saldo o descuento de fidelidad se aplica como forma de pago o descuento automático en la factura AIPOS y cuadra directo en el **Reporte Z diario** |
| **Prevención de fraude y auditoría** | Bitácora inmutable (`card_transactions`) con fecha/hora `UTC-4`, PIN de operador, límite configurable de sellos por día y notificación push al cliente con cada movimiento | Control total por roles de cajero/administrador en AIPOS, auditoría fiscal/interna paralela y conciliación contable automática |
| **Promociones cruzadas** | Publicación manual de ofertas desde `/mi-negocio` | Sincronización en 1 clic de promociones (`combo_bundle`, `2x1`, descuentos por volumen) desde AIPOS hacia **Ofertas Calientes** de `esmasbarato.com` |

### 7.3. Arquitectura Técnica de Datos Propuesta para Tarjetas Digitales (Lista para futura Spec SDD)

- **Tablas nuevas en `esmasbarato-postgis`:**
  1. `digital_card_programs`: configuración del programa por comercio (`business_id`, `card_type`: `'stamps' | 'points' | 'prepaid_balance' | 'hybrid'`, `title`, `brand_color`, `stamps_target`, `reward_description`, `aipos_integration_mode`: `'manual' | 'aipos_linked'`, `aipos_company_id`, `is_active`).
  2. `customer_digital_cards`: instancia de tarjeta emitida a un cliente (`id`, `program_id`, `business_id`, `customer_phone`, `customer_name`, `device_id`, `qr_token` firmado/único, `current_stamps`, `points_balance`, `balance_usd`, `total_redemptions`, `status`, `created_at`).
  3. `digital_card_transactions`: libro mayor inmutable (*append-only ledger*) de todos los movimientos (`card_id`, `business_id`, `tx_type`: `'stamp_add' | 'reward_redeem' | 'balance_credit' | 'balance_debit'`, `delta_stamps`, `delta_balance_usd`, `source`: `'manual_web' | 'aipos_webhook'`, `external_invoice_ref`, `operator_label`, `created_at` en `UTC-4`).
- **Puente API Seguro `esmasbarato ↔ AIPOS` (`aipos-api`):**
  - Autenticación HMAC-SHA256 por `aipos_company_id` + API Key por comercio.
  - Endpoints bidireccionales:
    - `POST /api/integrations/aipos/card-event`: AIPOS notifica venta/abono/canje → actualiza `customer_digital_cards` + dispara Web Push al cliente.
    - `GET /api/integrations/aipos/card-lookup?qr_token=...`: AIPOS consulta saldo/premios disponibles en tiempo real antes de cerrar la factura en caja.
- **Puente Comercial Estratégico (Por qué esta función vende AIPOS sola):**
  - El comerciante arranca con **Tarjetas Digitales Manuales** en `esmasbarato.com` (`$2.50–$5/mes`) sin comprar hardware ni cambiar su forma de trabajar.
  - Cuando alcanza volumen (ej. `> 50` clientes con tarjeta activa o `> 100` movimientos al mes), `/mi-negocio` le muestra un aviso inteligente: *"Tienes 68 clientes frecuentes usando tu Tarjeta Digital manual. Con AIPOS Express o Starter Retail/Food cada factura suma puntos y abona vueltos en automático, cuadra tu caja y al 4to año el sistema es 100% tuyo."*

---

## 8. Hoja de Ruta Tecnológica Priorizada (Orden Recomendado de Implementación Post-Aprobación)

Cada bloque se implementará en el futuro bajo metodología SDD (`specs/*.spec.md` → Loop QA en verde) una vez aprobados estos análisis y las piezas de marketing:

| Fase Técnica | Módulo / Spec Futura | Impacto Comercial | Esfuerzo Estimado | Costo Infra Adicional |
| :--- | :--- | :---: | :---: | :---: |
| **T1 (Prioridad Máxima)** | **Motor Web Push VAPID + Alertas de Vencimiento + Panel Comerciante Pro** (respuestas a reseñas, origen QR fachada, recomendaciones de demanda local) | Muy Alto | Medio | `$0` (Linveo Redis/BullMQ + `sw.js`) |
| **T2 (Prioridad Máxima)** | **Sistema de Tarjetas Digitales — Nivel 1 (Modo Manual en `esmasbarato.com`) + Billetera Offline de Cupones y Tarjetas (`/mi-billetera`) + Manifest PWA Dinámico por Zona** | Muy Alto (Diferenciador de venta) | Medio-Alto | `$0` (PostGIS + Garage S3) |
| **T3 (Alta Prioridad)** | **Radar de Cuadra GPS en PWA (`get_nearby_block_offers_rpc` + `watchPosition`) + Generador de Arte de Oferta 1-Clic + Programación de Ofertas** | Alto | Medio | `$0` (PostGIS ya tiene polígonos) |
| **T4 (Integración Ecosistema)** | **Conector Bidireccional Tarjetas Digitales ↔ AIPOS (Express, Starter, Pro y Enterprise Retail/Food)** | Muy Alto (Monetización LTV) | Medio-Alto | `$0` (API entre VPS Linveo) |
| **T5 (Expansión Nativa)** | **App Ligera Nativa (*esmasbarato Radar* con Geofencing Background real) + Apple/Google Wallet `.pkpass` + WhatsApp Cloud API** | Alto (Escala masiva) | Alto | Cuentas Store (`$25` Play / `$99/año` Apple) + uso WhatsApp API |
