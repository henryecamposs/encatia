# Proyecto `brag-marketing` — Publicidad, Marketing, Brochures y Videos `/brag` para `esmasbarato.com` / `enCatia`

> **Actualizado:** `2026-12-06 18:20:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Estado Actual:** **Fase 2 Completada** — *Spec 16 y Spec 18 desplegadas en producción, 3 Brochures HTML/PDF exportados, 3 Videos `/brag` con locución neural venezolana renderizados (`16:9` + `9:16`), referencias visuales organizadas y kit de campañas Meta/TikTok/Google/WhatsApp listo. Tarjetas Digitales omitidas del alcance.*

---

## Estructura del Subproyecto `brag-marketing/`

### Documentos de Análisis Estratégico (Fase 1)
1. **[00-product-marketing-context.md](./00-product-marketing-context.md)** — Contexto maestro de marca (`esmasbarato.com` con `enCatia` como piloto vivo), planes vigentes (`Gratis $0`, `Comercio $2.50/mes`, `VIP $5/mes`), familia **AIPOS** (`Express`, `Starter/Pro/Enterprise Retail y Food`), tokens visuales exactos (`src/index.css`) y activos en `public/brand/`.
2. **[01-descripcion-proyecto-y-publico.md](./01-descripcion-proyecto-y-publico.md)** — Qué es el proyecto, para qué sirve, perfiles de audiencia (Comerciantes, Usuarios/Vecinos, Aliados), ventaja competitiva y psicología de marketing aplicada.
3. **[02-plan-de-marketing-integral.md](./02-plan-de-marketing-integral.md)** — Plan de marketing 360° (Marco ORB, adquisición dual B2B + B2C, estrategia de contenidos 60/30/10, ángulos publicitarios, lanzamiento en 5 fases, escenarios de presupuesto y KPIs).
4. **[03-arquitectura-funcional-y-propuestas-tecnologicas.md](./03-arquitectura-funcional-y-propuestas-tecnologicas.md)** — Auditoría *Ya Existe vs. Evolución* sobre buscador/SEO, ofertas calientes, Web Push VAPID + BullMQ/Redis, Radar GPS de cuadra (`ST_Contains`), QR de fachada, Billetera Offline de Cupones, Manifest PWA dinámico por zona y Panel Comerciante Pro.
5. **[04-plan-creativo-brag-brochures-y-activos.md](./04-plan-creativo-brag-brochures-y-activos.md)** — Rúbrica de 9 preguntas del skill `/brag`, planificación de **3 videos `/brag` con locución (`--voice`)**, arquitectura de los **3 brochures HTML/PDF** y plan de piezas visuales para Fase 2.

---

### Entregables de Producción (Fase 2 — Completados)

#### 1. Brochures HTML y PDF (`brochures/`)
- **Comerciantes B2B + AIPOS:** [`01_brochure_comerciantes_esmasbarato.html`](./brochures/01_brochure_comerciantes_esmasbarato.html) → [`01_brochure_comerciantes_esmasbarato.pdf`](./brochures/01_brochure_comerciantes_esmasbarato.pdf) (`6` páginas)
- **Flyer Usuarios (Radar & Cupones Offline):** [`02_flyer_usuarios_radar_cupones.html`](./brochures/02_flyer_usuarios_radar_cupones.html) → [`02_flyer_usuarios_radar_cupones.pdf`](./brochures/02_flyer_usuarios_radar_cupones.pdf) (`2` páginas)
- **Dossier Aliados Zonales (Modelo 60/40):** [`03_dossier_aliados_zonales.html`](./brochures/03_dossier_aliados_zonales.html) → [`03_dossier_aliados_zonales.pdf`](./brochures/03_dossier_aliados_zonales.pdf) (`2` páginas)

#### 2. Videos `/brag` con Locución Neural Venezolana (`videos/`)
- **V1 — Hub `esmasbarato.com` (Horizontal `1920x1080`, `22.0s`, voz `es-VE-SebastianNeural`):**
  - [`v1-hub-esmasbarato/brag.mp4`](./videos/v1-hub-esmasbarato/brag.mp4) · [`brag.jpg`](./videos/v1-hub-esmasbarato/brag.jpg) · [`brag-plan.md`](./videos/v1-hub-esmasbarato/brag-plan.md) · [`share-copy.txt`](./videos/v1-hub-esmasbarato/share-copy.txt)
- **V2 — Comerciantes Panel Pro, Sticker QR y AIPOS Suite (Vertical `1080x1920`, `23.0s`, voz `es-VE-PaolaNeural`):**
  - [`v2-comerciantes-panel-aipos/brag.mp4`](./videos/v2-comerciantes-panel-aipos/brag.mp4) · [`brag.jpg`](./videos/v2-comerciantes-panel-aipos/brag.jpg) · [`brag-plan.md`](./videos/v2-comerciantes-panel-aipos/brag-plan.md) · [`share-copy.txt`](./videos/v2-comerciantes-panel-aipos/share-copy.txt)
- **V3 — Clientes Radar 100m, Cupones Offline y WhatsApp (Vertical `1080x1920`, `19.0s`, voz `es-VE-SebastianNeural`):**
  - [`v3-clientes-radar-cupones/brag.mp4`](./videos/v3-clientes-radar-cupones/brag.mp4) · [`brag.jpg`](./videos/v3-clientes-radar-cupones/brag.jpg) · [`brag-plan.md`](./videos/v3-clientes-radar-cupones/brag-plan.md) · [`share-copy.txt`](./videos/v3-clientes-radar-cupones/share-copy.txt)
- **V4 — Reel 9:16 Informativo: Qué es, Para Quién y Por Qué Suscribirte (Vertical `1080x1920`, `20.0s`, voz `es-VE-SebastianNeural`):**
  - [`v4-reel-9x16-esmasbarato-clientes/brag.mp4`](./videos/v4-reel-9x16-esmasbarato-clientes/brag.mp4) · [`brag.jpg`](./videos/v4-reel-9x16-esmasbarato-clientes/brag.jpg) · [`brag-plan.md`](./videos/v4-reel-9x16-esmasbarato-clientes/brag-plan.md) · [`share-copy.txt`](./videos/v4-reel-9x16-esmasbarato-clientes/share-copy.txt)
- **V5 — Reel 9:16 Comerciantes: Antes vs Ahora, Panel Pro y Planes (Vertical `1080x1920`, `23.0s`, voz `es-VE-PaolaNeural`):**
  - [`v5-reel-9x16-comerciantes-info/brag.mp4`](./videos/v5-reel-9x16-comerciantes-info/brag.mp4) · [`brag.jpg`](./videos/v5-reel-9x16-comerciantes-info/brag.jpg) · [`brag-plan.md`](./videos/v5-reel-9x16-comerciantes-info/brag-plan.md) · [`share-copy.txt`](./videos/v5-reel-9x16-comerciantes-info/share-copy.txt)
- **V6 — Reel 9:16 Ultra-Dinámico Sin Espacios Vacíos: Zonas, Cuadras, Push por Cercanía y QR Lista de Precios (Vertical `1080x1920`, `22.0s`, voz `es-VE-SebastianNeural`):**
  - [`v6-reel-9x16-zonas-cuadras-qr-dinamico/brag.mp4`](./videos/v6-reel-9x16-zonas-cuadras-qr-dinamico/brag.mp4) · [`brag.jpg`](./videos/v6-reel-9x16-zonas-cuadras-qr-dinamico/brag.jpg) · [`brag-plan.md`](./videos/v6-reel-9x16-zonas-cuadras-qr-dinamico/brag-plan.md) · [`share-copy.txt`](./videos/v6-reel-9x16-zonas-cuadras-qr-dinamico/share-copy.txt)
- **V7 — Reel 9:16 Ultra-Atractivo con Subtítulos Dinámicos, Badges Animados y Letras Grandes (`flex: 1` cero huecos, Vertical `1080x1920`, `22.0s`, voz `es-VE-SebastianNeural`):**
  - [`v7-reel-9x16-dinamico-subtitulos/brag.mp4`](./videos/v7-reel-9x16-dinamico-subtitulos/brag.mp4) · [`brag.jpg`](./videos/v7-reel-9x16-dinamico-subtitulos/brag.jpg) · [`brag-plan.md`](./videos/v7-reel-9x16-dinamico-subtitulos/brag-plan.md) · [`share-copy.txt`](./videos/v7-reel-9x16-dinamico-subtitulos/share-copy.txt)
- **C1 — Campaña 1: Cómo Publicar, Zonas/Cuadras, Búsqueda al Instante, Push de Ofertas y QR sin Colas (Vertical `1080x1920`, `33.5s`, voz `es-VE-PaolaNeural`):**
  - [`c1-campana1-publicar-zonas-qr/brag.mp4`](./videos/c1-campana1-publicar-zonas-qr/brag.mp4) · [`brag.jpg`](./videos/c1-campana1-publicar-zonas-qr/brag.jpg) · [`brag-plan.md`](./videos/c1-campana1-publicar-zonas-qr/brag-plan.md) · [`share-copy.txt`](./videos/c1-campana1-publicar-zonas-qr/share-copy.txt)

#### 3. Activos Visuales y Campañas (`images/` y `campaigns/`)
- **`images/refs/`** — `10` piezas de referencia curadas (personaje en calle, Sticker QR en vidrio, Radar 100m, Catálogo en vivo, Vitrina 24/7).
- **`images/captures/`** — `11` capturas móviles Dark reales de `esmasbarato.com` / `enCatia`.
- **`images/social-9x16/`** — `4` tarjetas PNG `1080x1920` listas para Stories/Reels/WhatsApp (`01_que_es_esmasbarato_9x16.png` a `04_planes_comerciantes_9x16.png`).
- **`campaigns/`** — [`01-kit-campanas-meta-tiktok-whatsapp.md`](./campaigns/01-kit-campanas-meta-tiktok-whatsapp.md), [`02-plan-publicitario-efectivo-9x16.md`](./campaigns/02-plan-publicitario-efectivo-9x16.md) y **Campaña 1:** [`campana-01-publicar-zonas-ofertas-qr.md`](./campaigns/campana-01-publicar-zonas-ofertas-qr.md) + `5` tarjetas 9:16 en `campaigns/campana-01/cards/`.
