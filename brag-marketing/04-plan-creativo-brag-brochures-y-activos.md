# Plan Creativo Pre-Producción: Videos `/brag`, Brochures e Imágenes — `brag-marketing`

> **Fecha:** `2026-12-04 12:06:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Documento:** `04-plan-creativo-brag-brochures-y-activos.md`  
> **Estado:** Pre-producción estratégica (Sin código de composición, sin imágenes generadas, sin HTML/PDF renderizados y sin videos renderizados hasta recibir aprobación).  
> **Skills de Producción Previstos para Fase 2:** `/brag` (referenciado en `Remate-fijo/.skills/brag`) + `hyperframes` + `html-to-pdf-exporter` + `ad-creative` + `copywriting` + `social` + generación de imágenes.

---

## 1. Inspección `/brag` — Rúbrica Oficial de 9 Preguntas (Paso 1 del Skill Brag)

Extraído directamente del código real de `enCatia` / `esmasbarato.com` (`index.html`, `src/index.css`, `src/domain/constants.ts`, `HomePage.tsx`, `BusinessDetailPage.tsx`, `MerchantDashboardPage.tsx`, `StickerQrPrinter.tsx`, `GeoTreeSelector.tsx` y `public/brand/`):

1. **¿Qué es la aplicación? (1 frase):**  
   `esmasbarato.com` (iniciando con `enCatia`) es el radar comercial hiperlocal de Venezuela que conecta a compradores con las ofertas calientes, cupones, vitrinas verificadas y tarjetas digitales de los comercios de su propia cuadra (`100m × 100m`), enlazando la calle directo con WhatsApp y el ecosistema AIPOS.
2. **¿Cuál es la promesa más impactante que genera reacción inmediata?**  
   *"Tu cuadra completa en el teléfono: caminas por el sector, recibes ofertas calientes con Cashea y Pago Móvil, guardas tu cupón y sellas tu Tarjeta Digital — desde `$2.50/mes` para el comercio o conectado en automático a cualquier versión de AIPOS."*
3. **¿Cuál es el gancho visual más fuerte del producto?**  
   El contraste urbano **Asfalto Oscuro (`#121417`) + Naranja dPana (`#FF5C33`) + Rojo Flash (`#D90429`)** combinado con el logo tipo diana/mira (*en*Catia), el mapa de cuadras `100m × 100m`, el **Sticker QR de calle** y las tarjetas de oferta con sello `2×1 HOY` + botón *Descubrir código* + tarjeta digital de sellos.
4. **¿Qué debe mostrarse de la interfaz real (cero relleno abstracto)?**  
   - Selector multi-zona de Venezuela (`enCatia`, `enChacao`, `enPetare`, `enElValle`, `enMaiquetia`).
   - Portada con filtros reales venezolanos (`Cashea`, `Pago Móvil`, `Delivery`, `Abierto ahora`) y tarjetas de Ofertas Calientes.
   - Modal *Descubrir código* guardando cupón en `/mi-billetera` + reseñas `1.0–5.0 ★` con respuesta del dueño + botón favorito (`♥`) + campana Web Push y botón **Radar en mi Cuadra**.
   - Sticker QR de fachada (`?src=qr_fachada`) y Panel `/mi-negocio` mostrando origen de visitas, alertas de vencimiento (`24h`/`2h`) y recomendaciones de demanda local.
5. **¿Cuál es la duración óptima por video `/brag`?**  
   - **Videos principales `/brag` (Lanzamiento / Producto):** `20–24 segundos` (cumpliendo la ley creativa `/brag` de `15–25s`, alto ritmo sin sacrificar tiempo de lectura).
   - **Cápsulas verticales TikTok/Reels/Estados WhatsApp:** `18–22 segundos` (`1080×1920`, respetando zona segura `720×1200`).
6. **¿Qué tono encaja mejor?**  
   - **Preset `/brag`:** `app-store` fusionado con `polished` (energía comercial callejera limpia, tarjetas nítidas, nada corporativo aburrido).
   - **Dirección creativa:** *"Alta energía urbana venezolana: concreto, neón naranja `#FF5C33`, ritmo de bulevar comercial, demostración real en pantalla móvil."*
7. **¿Cómo debe sentirse el audio?**  
   - **Base musical + Locución (`--voice`):** Locución natural en español venezolano (Kokoro/TTS vía Hyperframes) complementada con música upbeat (`happy-beats-business-moves-vol-1` o `vol-9` ~118–124 BPM, volumen `0.25–0.32` bajo voz) y SFX sincronizados a interacciones reales (tap de filtro `Cashea`, sonido de escaneo QR, revelación de cupón, ping de Radar GPS).
8. **¿Cuál es el borrador de texto para compartir (`share-copy`)?**  
   *"Las ofertas calientes de tu cuadra, cupones en tu teléfono, vitrinas verificadas con Cashea/Pago Móvil y Tarjetas Digitales manuales o conectadas a AIPOS. Conoce esmasbarato.com (iniciando enCatia)."*
9. **¿Cuál es el flujo real de usuario (*entrada → acción clave → resultado*) que protagonizará el video?**  
   - **Flujo Usuario (B2C):** Camina por la cuadra / escanea Sticker QR → entra a `enCatia`, activa Radar o filtra `Cashea` y toca *Descubrir código* → guarda cupón offline en `/mi-billetera` y fija su zona en pantalla de inicio.
   - **Flujo Comerciante (B2B):** Entra a `/mi-negocio` → publica oferta caliente y recibe alerta de demanda local → llegan visitas desde Google/QR fachada, cupones guardados, reseñas `5★` con respuesta y leads directo a su WhatsApp.

---

## 2. Suite Planificada de Videos `/brag` (Producción en Fase 2 con Hyperframes)

En lugar de hacer un solo video genérico que intente decir todo a la vez, proponemos producir **3 piezas `/brag` enfocadas** (cada una de `20–22s`, en formatos `16:9` horizontal para web/YouTube/presentaciones y `9:16` vertical para Reels/TikTok/Estados WhatsApp):

| # | Video `/brag` | Audiencia | Formato | Duración | Arco Narrativo (Hook → Flujo → Cierre) |
| :-: | :--- | :--- | :---: | :---: | :--- |
  - **Hook (3s):** *"¿Y si las ofertas de tu cuadra te avisaran al pasar?"* → **Flujo (15s):** Mapa zonas Venezuela (`enCatia` + 48 zonas) → Ofertas Calientes con Cashea/Pago Móvil → Escaneo QR en vidriera + Radar de cuadra → Billetera de cupones → **Cierre (4s):** Logo diana `esmasbarato.com` + CTA
  - **V2 (`brag-comerciantes-panel-aipos` · 24s):** *"Tu negocio a 2 cuadras del cliente… y todavía no sale en Google"* → Vitrina verificada en 3 min → Sticker QR en puerta → Panel `/mi-negocio` (origen de visitas, respuesta a reseñas `5★`, alerta de vencimiento y recomendación de demanda) → Puente hacia **AIPOS Express / Suite** → *"Publica hoy en esmasbarato.com/publicar"*
  - **V3 (`brag-clientes-radar-cupones` · 20s):** *"Antes de pagar de más en tu sector, haz esto"* → Alerta GPS de cuadra (*"3 ofertas a 80m"*) → Filtro `Cashea` + `Abierto ahora` → Toca *Descubrir código* y guarda en **Billetera Offline (`/mi-billetera`)** → Favorito `♥` + PWA de zona en pantalla de inicio → *"Guarda tu zona en esmasbarato.com"*
- **Locución (`--voice`):** Activada en los 3 videos `/brag` con guion natural en español venezolano, complementada con música upbeat y SFX sincronizados.

---

## 3. Arquitectura de los 3 Brochures Oficiales (`brag-marketing/brochures/`)

Todos los brochures se diseñarán en Fase 2 como **HTML responsive con tokens exactos de `esmasbarato.com`** (enfocados en la marca madre nacional `esmasbarato.com` usando `enCatia` como piloto vivo) y exportados a **PDF de alta resolución (impresión + envío ligero por WhatsApp `< 3 MB`)** mediante `html-to-pdf-exporter`.

### Brochure 1 — Brochure Comercial B2B + Puente AIPOS (`BROCHURE_COMERCIANTES_ESMASBARATO.pdf`)
- **Formato:** 6 páginas A4 / Carta (optimizado para lectura móvil por WhatsApp e impresión).
- **Estructura página por página:**
  1. **Portada de Impacto:** Logo `esmasbarato.com` + `enCatia` (piloto vivo), titular *"Pon tu comercio frente a cada comprador de tu cuadra — 24/7 y sin comisiones"*, mockups reales de vitrina móvil + Sticker QR.
  2. **El Problema y la Solución Hiperlocal:** Por qué las historias de 24h no bastan; cómo te encuentran en Google, ChatGPT y en el buscador por cuadra/sector/referencia (`Cashea`, `Pago Móvil`, `Delivery`, horario en vivo).
  3. **Cómo Funciona en 4 Pasos:** ① Crea tu vitrina con PIN rápido → ② Pega tu Sticker QR en la vidriera → ③ Publica Ofertas Calientes → ④ Recibe clientes directo en tu WhatsApp.
  4. **Tu Centro de Mando (`/mi-negocio`) y Notificaciones Web Push:** Origen de visitas (`QR fachada`, `Google/IA`, `Radar`), respuesta pública a reseñas (`1.0–5.0 ★`), alertas antes de vencer ofertas (`24h`/`2h`) con renovación 1-clic y recomendaciones inteligentes basadas en búsquedas reales del sector.
  5. **Puente de Crecimiento hacia AIPOS Suite:** Cómo dar el salto cuando el negocio crece hacia **AIPOS Express / Starter / Pro / Enterprise** (facturación `< 3s` sin internet, tasa BCV automática, inventario, KDS y modelo amortizable a `$0` en el 4to año).
  6. **Planes Transparentes y Cierre:** Tabla visual `Gratis ($0)` · `Comercio ($2.50/mes promo · $49/año)` · `VIP ($5/mes promo · $149/año)` + QR directo a `esmasbarato.com/publicar` y WhatsApp `+58 414-3662876`.

### Brochure 2 — Guía Rápida / Flyer para Usuarios y Vecinos (`FLYER_USUARIOS_RADAR_CUPONES.pdf`)
- **Formato:** 2 páginas (anverso/reverso) de lectura en 30 segundos, ideal para compartir en grupos de WhatsApp o imprimir como volante de calle.
- **Contenido clave:**
  - Cómo activar el **Radar de Cuadra GPS** y notificaciones Web Push de ofertas calientes.
  - Cómo escanear el **Sticker QR** en la puerta del comercio y ver vitrina + ofertas de la cuadra.
  - Cómo guardar cupones en **Mi Billetera (`/mi-billetera`)** para canjearlos en caja incluso sin señal (`PNG`).
  - Cómo dar estrellas, guardar comercios favoritos y fijar `esmasbarato.com` / `enCatia` como ícono PWA en el teléfono.

### Brochure 3 — Dossier para Aliados, Promotores de Zona y Distribuidores AIPOS (`DOSSIER_ALIADOS_ZONALES.pdf`)
- **Formato:** 4 páginas ejecutivas.
- **Contenido clave:** Oportunidad territorial (`24 estados · 48 zonas · 399+ referencias`), flujo de prospección con el Escáner `100m × 100m`, modelo de comisiones/márgenes de distribuidores AIPOS (`30%–40%`) y cómo abrir una nueva zona `en[Ciudad].esmasbarato.com`.

---

## 4. Plan de Imágenes y Activos Visuales (`brag-marketing/images/`)

### 4.1. Inventario de Activos Reales Reutilizables (Ya existen en `public/brand/`)
- **Identidad:** Logotipos vectoriales `SVG` y `PNG` de `esmasbarato`, `enCatia`, `enChacao`, `enPetare`, `enElValle`, `enMaiquetia`, `enElSilencio` (versiones Light & Dark).
- **Pantallas reales del sistema (11 capturas):** `captura_movil_dark_home.png`, `_comercio.png`, `_oferta.png`, `_vitrina.png`, `_chat.png`, `_dashboard.png`, `_publicar.png`, `_sticker.png`, `_cashea.png`, `_delivery.png`, `_empresa.png`.
- **Artes base existentes (11 piezas):** `public/brand/estados/estado_1..3` y `publi_04..11`.

### 4.2. Nuevas Imágenes Estratégicas a Generar / Maquetar en Fase 2 (12 Piezas Clave)
Todas respetarán estrictamente la paleta `#121417` / `#E3E6EA` / `#FF5C33` / `#D90429` / `#10B981` / `#FFB800` y la tipografía `Barlow Condensed` + `Plus Jakarta Sans`:

1. **`img-01-hero-ecosistema.png`** — Portada panorámica `16:9` de `esmasbarato.com` mostrando un teléfono flotante con `enCatia` sobre un mapa urbano estilizado con pines de cuadra `100m × 100m` y badges `2×1 HOY` / `Cashea`.
2. **`img-02-escaneo-qr-fachada.png`** — Escena callejera realista venezolana: comprador escaneando con su celular el **Sticker QR negro/naranja de `enCatia`** pegado en la vidriera de un comercio local, con holograma limpio de la vitrina y cupón.
3. **`img-03-radar-gps-cuadra.png`** — Visualización tipo mapa nocturno/urbano de una cuadra (`100m × 100m`) con pulso radar naranja `#FF5C33` y notificación push real apareciendo en la pantalla del móvil (*"3 Ofertas Calientes en tu cuadra"*).
4. **`img-04-billetera-cupones-movil.png`** — Mockup móvil mostrando la **Billetera de Cupones** guardados en el teléfono (QR de canje, cuenta regresiva `UTC-4`, botón *Guardar imagen*).
5. **`img-05-respuesta-resenas-vitrina.png`** — Captura real + mockup destacando reseñas `5.0 ★` con respuesta pública del propietario y origen de visitas (`QR fachada`, `Google`, `Radar`).
6. **`img-06-puente-aipos-express.png`** — Pieza visual mostrando la evolución de `esmasbarato.com` hacia **AIPOS Suite** (`Express`, `Starter`, `Pro`, `Enterprise` amortizable a `$0` al 4to año).
7. **`img-07-panel-comerciante-inteligente.png`** — Infografía UI real de `/mi-negocio` destacando: *Origen de visitas*, *Reseñas con respuesta*, *Alerta de vencimiento (`24h`/`2h`) + renovar 1-clic* y *Recomendaciones de demanda local*.
8. **`img-08-comparativa-planes-b2b.png`** — Pieza visual comparativa lista para WhatsApp/Instagram con los 3 planes (`Gratis $0` · `Comercio $2.50/mes` · `VIP $5/mes`).
9. **`img-09-carrusel-usuario-5-pasos.png`** *(Set 5 slides `1080×1350`)* — Guía visual para redes: *① Busca tu zona → ② Activa notificaciones/radar → ③ Guarda cupones → ④ Escanea QR y opina ★ → ⑤ Fija tu zona en favoritos*.
10. **`img-10-kit-sticker-qr-print.png`** — Maqueta profesional del **Sticker QR físico** en versiones Asfalto Oscuro y Concreto Claro para vidrieras y habladores de mostrador.
11. **`img-11-red-nacional-venezuela.png`** — Mapa estilizado de Venezuela con los 24 estados iluminados y los nodos pioneros (`enCatia`, `enCaracas`, `enChacao`, `enPetare`, `enElValle`, `enMaiquetia`).
12. **`img-12-miniaturas-brag-covers.png`** — Portadas optimizadas (`16:9` y `9:16`) para los 3 videos `/brag` y reels.

---

## 5. Compuerta de Aprobación y Decisiones Antes de Iniciar Fase 2 (Producción)

Antes de escribir una sola línea de código, generar imágenes, diseñar los brochures HTML/PDF o renderizar videos `/brag`, confirma o ajusta estas **4 decisiones rápidas**:

1. **Orden de Producción Preferido tras aprobar este análisis:**
   - *Opción A (Recomendada — Marketing Primero):* Generar primero las **Imágenes + Brochures HTML/PDF + Videos `/brag`** dentro de `brag-marketing/` para salir a vender y validar en calle de inmediato, y luego ejecutar las specs técnicas (`T1–T4`).
   - *Opción B (Producto + Marketing en Paralelo):* Especificar e implementar primero **T1 (Web Push + Panel Comerciante Pro)** y **T2 (Tarjetas Digitales Manuales + Billetera de Cupones)** en la app real para luego capturar pantallas 100% reales en los brochures y videos `/brag`.
2. **Alcance del Primer Brochure y Primer Video `/brag`:**
   - ¿Quieres enfocar el primer brochure y el primer video `/brag` sobre la marca nacional **`esmasbarato.com` (con `enCatia` como ejemplo vivo)**, o hacer la primera tanda dedicada 100% a **`enCatia`**?
3. **Locución en los Videos `/brag`:**
   - ¿Los videos `/brag` irán **solo con música upbeat + SFX + tipografía cinética en español** (estilo estándar `/brag`, ideal para verse incluso en silencio en redes) o deseas activar **narración con voz (`--voice`)**?
4. **Regla Comercial de Tarjetas Digitales en los Planes:**
   - Confirmar si en los brochures publicamos:
     - **Plan Gratis (`$0`):** Solo ficha comunitaria (sin Tarjeta Digital).
     - **Plan Comercio (`$2.50/mes` promo / `$49/año`):** Incluye **Tarjeta Digital Manual** (Presentación + Sellos/Puntos + Saldo básico).
     - **Plan VIP (`$5/mes` promo / `$149/año`):** Incluye **Tarjetas Digitales Avanzadas** + difusión prioritaria.
     - **Cualquier versión AIPOS (`Express`, `Starter`, `Pro`, `Enterprise`):** Desbloquea **Tarjetas Digitales Automáticas sincronizadas en caja**.
