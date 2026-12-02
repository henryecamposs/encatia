# Especificación SDD 06 — SEO Hiperlocal Multi-Dominio, Biblioteca Geográfica Precargable de Venezuela (24 Entidades), Google Search / AI-SEO, Redes Sociales y Google Business Profile

> **Fecha y hora:** `2026-12-02 09:08:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Proyecto:** `enCatia` / Hub Nacional `esmasbarato.com`  
> **Skills aplicadas:** `seo`, `schema`, `ai-seo`, `escaner-comercial-venezuela`  
> **Estado:** Aprobada por el usuario (`2026-12-02 09:28-04:00`)
> **Decisiones confirmadas:**
> 1. **Biblioteca Nacional (24 Entidades):** Profunda en Gran Caracas, La Guaira y ciudades principales + cobertura base completa (zonas, sectores, cuadras top `200m` y puntos de referencia clave) en el resto de los 24 estados.
> 2. **Edge Pre-Render SEO/Social:** Incluye Cloudflare Pages Functions (`functions/_middleware.ts` con `HTMLRewriter` + `wrangler.jsonc` con observabilidad habilitada) además de `<SeoHead />` en cliente para vistas previas instantáneas en WhatsApp, Instagram, Facebook, X y rastreadores sin JS.
> 3. **Google Business Profile Oficial:** Una **única ficha nacional `"esmasbarato.com"`** configurada como *Negocio de Área de Servicio (SAB)* con cobertura en toda **Venezuela**, acompañada de exportador CSV oficial para comercios aliados verificados.

---

## 1. Objetivo Estratégico

Lograr que **`esmasbarato.com`** y toda su red de subdominios estadales y zonales (`encaracas.esmasbarato.com`, `encatia.esmasbarato.com`, `enchacao.esmasbarato.com`, `enmiranda.esmasbarato.com`, `enzulia.esmasbarato.com`, etc.) alcancen **visibilidad inmediata y máxima indexación orgánica** en:
1. **Google Search y Google Maps / Local Pack** (búsquedas tipo *"talleres en Catia cerca de Pérez Bonalde"*, *"tiendas con Cashea en Caracas"*, *"ofertas hoy en Sabana Grande"*, *"encaracas"*, *"encatia"*).
2. **Motores de Respuesta con IA (AI Overviews, ChatGPT Search, Perplexity, Gemini, Claude)** mediante estructura semántica extraíble, datos estructurados `@graph` JSON-LD vigentes en 2026 y archivos legibles por agentes (`/llms.txt`, `/pricing.md`).
3. **Redes Sociales y Mensajería (WhatsApp, Instagram, TikTok, Facebook, X/Twitter, Telegram)** mediante etiquetas Open Graph dinámicas, tarjetas ricas `1200x630`, enlaces profundos con atribución UTM y kits de publicación.
4. **Biblioteca Geográfica Nacional Precargable (24 Entidades de Venezuela)** con Estados, Zonas Populares, Sectores, Cuadras Comerciales (`200m`) y Puntos de Referencia consultables por Estado, Zona, Sector, Cuadra y Tipo de Referencia.

---

## 2. Reglas de Negocio y Criterios SEO / GEO

### RN-01: Cero Keyword Stuffing — Posicionamiento por Páginas Hiperlocales Reales
- Google ignora `<meta name="keywords">` y penaliza listas artificiales de palabras clave ocultas (además de reducir `-8%` la visibilidad en motores de IA según estudios GEO).
- Para posicionar **`encaracas`, los 24 estados, todas las zonas, sectores, cuadras y puntos de referencia**, el sistema generará **rutas limpias, rastreables e indexables** con contenido visible real (título `<h1>` único, bloque de respuesta directa de 40–60 palabras, migas de pan, puntos de referencia cercanos, ofertas activas y comercios del lugar):
  - `/` — Portada contextual según subdominio (`esmasbarato.com` nacional, `encaracas.*` estadal, `encatia.*` zonal).
  - `/explorar` — Índice territorial nacional rastreable (**Directorio de los 24 Estados, Zonas, Sectores y Puntos de Referencia de Venezuela**) que actúa como *hub* de enlazado interno (`internal linking`) para Googlebot.
  - `/estado/:stateSlug` — Landing SEO estadal (ej. `/estado/caracas` ↔ canónico `https://encaracas.esmasbarato.com`).
  - `/zona/:zoneSlug` — Landing SEO zonal (ej. `/zona/catia` ↔ canónico `https://encatia.esmasbarato.com`).
  - `/zona/:zoneSlug/sector/:sectorSlug` — Landing SEO de sector y sus cuadras populares (ej. `/zona/catia/sector/perez-bonalde`).
  - `/referencia/:anchorSlug` — Landing SEO por punto de referencia (*"Comercios y ofertas cerca de Estación Metro Pérez Bonalde"*).
  - `/comercio/:slug` — Ficha pública enriquecida del comercio.

### RN-02: Biblioteca Geográfica Precargable de Toda Venezuela (`24` Entidades)
- Se construye un catálogo modular en `src/data/venezuela-geo-library/` (cargado bajo demanda con `import()` dinámico para **no inflar el bundle inicial** del comprador móvil) que cubre las **24 entidades federales** (`Distrito Capital` + `23 Estados`, más `Dependencias Federales` opcional):
  1. **24 Estados (`GeoState`):** Con `subdomain` (`encaracas`, `enlaguaira`, `enmiranda`, `enzulia`, `encarabobo`, `enlara`, `enaragua`, `enanzoategui`, `enbolivar`, `entachira`, `enmerida`, `enmargarita`, `enfalcon`, `enmonagas`, `ensucre`, `enportuguesa`, `enbarinas`, `enguarico`, `entrujillo`, `enyaracuy`, `enapure`, `encojedes`, `endelta`, `enamazonas`), capital, coordenadas, alias de búsqueda (`seo_keywords`) y resumen comercial.
  2. **Zonas Comerciales Populares por Estado (`ZoneConfig`):** Mínimo las zonas comerciales de mayor tráfico de cada estado (ej. Distrito Capital: *Catia, El Silencio/Centro, Sabana Grande/El Recreo, El Valle, San Martín, La Vega, Caricuao, Antímano, El Paraíso*; Miranda: *Petare, Chacao, Baruta/Las Mercedes, Los Teques, Guarenas, Guatire, Charallave/Valles del Tuy*; La Guaira: *Maiquetía, Catia La Mar, Macuto, Caraballeda*; Zulia: *Maracaibo Centro/Las Pulgas, Maracaibo Norte/5 de Julio, San Francisco, Cabimas*; Carabobo: *Valencia Centro, Valencia Norte/El Viñedo, Naguanagua, Puerto Cabello*; Lara: *Barquisimeto Centro, Barquisimeto Este, Cabudare*; Aragua: *Maracay Centro, Las Delicias, Turmero, Cagua, La Victoria*; y capitales/polos de los demás estados).
  3. **Sectores Populares por Zona (`GeoSector`):** Corredores, urbanizaciones y barrios comerciales clave de cada zona con sus `bounds` geográficos.
  4. **Cuadras / Bloques Populares (`GeoBlock` de `200m`):** Plantillas de cuadras de alto tráfico comercial por estado/zona/sector listas para escanear o activar.
  5. **Puntos de Referencia Multinivel (`GeoAnchor`):** Ampliación de tipos (`METRO`, `PLAZA`, `MALL`, `RETAIL_CHAIN`, `BANK`, `HOSPITAL`, `UNIVERSITY`, `TERMINAL`, `MARKET`, `PUBLIC_OFFICE`, `LANDMARK`) con vinculación explícita **`state_id` + `zone_id` + `sector_id` + `block_id` + `slug`**, permitiendo consultar y precargar referencias **por estado, por zona, por sector, por cuadra o por tipo de referencia**.
- Desde `/admin` (**Maestro de Zonas** y **Escáner & Prospectos**), el administrador tendrá un botón **"Precargar Biblioteca Venezuela"** para importar en 1 clic toda Venezuela o un Estado/Zona específico hacia la base de datos activa (Demo o PostgreSQL PostGIS en Linveo).

### RN-03: Datos Estructurados Schema.org (`@graph` JSON-LD Elegibles en Google 2026)
- Siguiendo las directrices vigentes de Google Search Central (`schema` skill v2.0.5 — sin depender de `FAQPage` ni `HowTo` retirados para rich results):
  - **En Portada / Estado / Zona / Sector / Referencia:** `@graph` con `Organization` (`esmasbarato.com` / `enCatia`), `WebSite`, `BreadcrumbList` jerárquico (`Venezuela → Estado → Zona → Sector → Referencia`) e `ItemList` de comercios verificados y ofertas activas.
  - **En `/comercio/:slug`:** `@graph` con subtipo específico de `LocalBusiness` (`AutoRepair`, `HairSalon`, `Bakery`/`FastFoodRestaurant`, `MobilePhoneStore`/`Store`, `Pharmacy`, `HomeAndConstructionBusiness`), `PostalAddress` (`addressCountry: "VE"`), `GeoCoordinates`, `OpeningHoursSpecification`, `telephone`, `sameAs` (Instagram, TikTok, Facebook, Web, Google Maps), `AggregateRating` (solo cuando `total_reviews > 0`, cumpliendo políticas anti-spam de Google) y catálogo de `Offer` vigentes con precios en `USD`.

### RN-04: Configuración Técnica para Google Search Console, Sitemaps y Bots IA
- **`index.html` y `<SeoHead />` reactivo:**
  - `<html lang="es-VE">`.
  - Meta tags dinámicos por ruta/subdominio: `<title>` (`50–60` caracteres con keyword local al inicio), `<meta name="description">` (`150–160` caracteres orientada a clic), `<link rel="canonical">`, `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">` (y `noindex, nofollow` automático en `/admin` y `/mi-negocio`).
  - Meta tags geográficos: `geo.region` (`VE-A`, `VE-X`, `VE-M`...), `geo.placename`, `geo.position` e `ICBM`.
  - Meta tags de verificación listos para activar por variable de entorno (`VITE_GOOGLE_SITE_VERIFICATION`, `VITE_BING_SITE_VERIFICATION`, `VITE_META_DOMAIN_VERIFICATION`).
- **`public/robots.txt`:** Permite `User-agent: *` (incluyendo `Googlebot`, `OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `meta-webindexer`), bloquea `/admin` y `/mi-negocio`, y declara `Sitemap: https://esmasbarato.com/sitemap.xml` y `https://api.esmasbarato.com/seo/sitemap.xml`.
- **Generador de Sitemaps XML:**
  1. Script de compilación que genera `public/sitemap.xml` con todas las rutas estáticas y todas las landings de Estados, Zonas, Sectores y Puntos de Referencia de la Biblioteca Nacional + comercios semilla.
  2. Endpoint vivo en el backend Linveo (`/seo/sitemap.xml` expuesto por Nginx/servicio ligero o consulta PostgREST) para incluir en tiempo real cada comercio nuevo migrado o registrado en producción.
- **Archivos AI-SEO (`public/llms.txt` y `public/pricing.md`):** Describen en Markdown limpio qué es `esmasbarato.com` / `enCatia` / `enCaracas`, su cobertura en los 24 estados de Venezuela, métodos de pago locales (`Cashea`, `Pago Móvil`), planes transparentes (`$0`, `$8/mes` o `$59/año`, `$18/mes` o `$159/año`) y enlaces canónicos para que ChatGPT, Perplexity, Claude y Gemini recomienden la plataforma.

### RN-05: Visibilidad Inmediata en Redes Sociales y PWA
- **Open Graph + Twitter/X Cards + WhatsApp Rich Link Preview:**
  - `og:type`, `og:locale="es_VE"`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image` (`1200x630`), `og:image:alt`, `twitter:card="summary_large_image"`.
  - En `/comercio/:slug`, usa la portada WebP del comercio como `og:image` y genera botón **"Compartir ficha optimizada"** (Web Share API + WhatsApp + copiar link con UTM) tanto para visitantes como para el dueño en `/mi-negocio`.
- **PWA Instalable (`public/manifest.webmanifest`):** Permite instalar `enCatia` / `esmasbarato.com` en pantalla de inicio en Android/iOS y mejora señales de experiencia móvil.

### RN-06: Google Business Profile (GBP) — Kit Oficial, Exportador CSV e Integración
- Dado que Google exige verificación humana de propietario (video/código/teléfono en `business.google.com`) para dar de alta fichas nuevas, se incorpora en `/admin` una nueva pestaña/módulo **"SEO & Google Business"**:
  1. **Generador de Ficha Oficial Google Business para el Hub (`enCatia` / `enCaracas` / `esmasbarato.com`) y para Comercios Verificados:** Prepara nombre normativo sin penalización GBP, categoría primaria/secundarias exactas de Google, descripción SEO de `750` caracteres con sectores y referencias reales, horario en formato GBP, URL con parámetros UTM (`?utm_source=google&utm_medium=gbp&utm_campaign=...`) y checklist guiado de verificación.
  2. **Exportador CSV de Importación Masiva de Google Business Profile:** Descarga plantilla oficial de Google Business para carga por lotes cuando se gestionen múltiples sedes/aliados verificados.
  3. **Vinculación Bidireccional Comercio ↔ GBP:** Campos `google_maps_url` / `gbp_place_id` en la vitrina para habilitar botón *"Ver ubicación / Reseñar en Google Maps"* e inyectarlo en `sameAs` y `hasMap` del Schema `LocalBusiness`.
  4. **Panel de Verificación Rápida Google Search Console & IndexNow:** Checklist interactivo + envío de ping `IndexNow` (Bing / ChatGPT / Perplexity) y enlaces directos de inspección de URLs en Google Search Console.

---

## 3. Contratos de Datos e Interfaces Compartidas (`src/domain/types.ts`)

```ts
export type GeoAnchorType =
  | 'BANK'
  | 'RETAIL_CHAIN'
  | 'METRO'
  | 'PLAZA'
  | 'MALL'
  | 'HOSPITAL'
  | 'UNIVERSITY'
  | 'TERMINAL'
  | 'MARKET'
  | 'PUBLIC_OFFICE'
  | 'LANDMARK';

export interface GeoSeoMetadata {
  slug_path: string;
  canonical_url: string;
  meta_title: string;
  meta_description: string;
  h1_title: string;
  answer_summary: string; // Bloque autocontenido 40-60 palabras (AI-SEO)
  keywords: string[]; // Variantes semánticas: encaracas, encatia, sectores, referencias
  iso_region: string; // ISO 3166-2:VE (ej. 'VE-A', 'VE-X', 'VE-M')
}

export interface GeoAnchor {
  id: string;
  slug: string; // ej. 'estacion-metro-perez-bonalde-catia'
  state_id: string; // FK explícita para filtrar referencias por Estado
  zone_id: string;
  sector_id?: string;
  block_id?: string;
  sector_slug?: string;
  name: string;
  anchor_type: GeoAnchorType;
  address_short: string;
  latitude: number;
  longitude: number;
  is_popular?: boolean;
  seo_aliases?: string[]; // ej. ['metro perez bonalde', 'salida bulevar catia']
  is_active: boolean;
  created_at: string;
}

export interface PreloadGeoLibrarySelection {
  scope: 'all_venezuela' | 'state' | 'zone';
  state_id?: string;
  zone_id?: string;
  include_blocks: boolean;
  include_anchors: boolean;
  overwrite_existing?: boolean;
}

export interface PreloadGeoLibraryResult {
  states_upserted: number;
  zones_upserted: number;
  sectors_upserted: number;
  blocks_upserted: number;
  anchors_upserted: number;
}
```

---

## 4. Migraciones SQL y Endpoints Esperados

1. **Migración SQL `supabase/migrations/YYYYMMDDHHMMSS_seo_national_geo_library_and_gbp.sql`:**
   - Añade en `geo_anchors`: `state_id TEXT REFERENCES geo_states(id)`, `slug TEXT UNIQUE`, `is_popular BOOLEAN DEFAULT true`, `seo_aliases TEXT[] DEFAULT '{}'`, y amplía el `CHECK` de `anchor_type` con los nuevos tipos (`HOSPITAL`, `UNIVERSITY`, `TERMINAL`, `MARKET`, `PUBLIC_OFFICE`).
   - Añade en `geo_states`, `zones` y `geo_sectors`: `iso_region TEXT`, `seo_keywords TEXT[] DEFAULT '{}'`, `seo_description TEXT`.
   - Añade en `businesses`: `gbp_place_id TEXT`, `gbp_review_url TEXT`.
   - RPC público de lectura `get_public_seo_sitemap_entries_rpc()` (`SECURITY DEFINER`, solo lectura de entidades activas) para construir sitemaps dinámicos en milisegundos.
   - RPC administrativo `bulk_preload_geo_library_rpc(payload JSONB)` transaccional (`BEGIN...COMMIT` + `NOTIFY pgrst, 'reload schema'`).
2. **Archivos Estáticos y Build SEO:**
   - `public/robots.txt`, `public/llms.txt`, `public/pricing.md`, `public/manifest.webmanifest`.
   - Script `scripts/YYYYMMDD_HHMMSS_generate_seo_assets.mjs` integrado en `npm run build` que genera `public/sitemap.xml` (con todos los estados, zonas, sectores, referencias y comercios semilla) y valida longitud de títulos/descripciones.

---

## 5. Componentes e Interfaces de Usuario

1. **`src/components/seo/SeoHead.tsx`:** Gestor ligero sin dependencias pesadas que sincroniza en tiempo real `<title>`, `<meta name="description">`, Open Graph, Twitter Cards, etiquetas `geo.*`, `<link rel="canonical">` y el bloque `<script type="application/ld+json">` con `@graph` validado.
2. **`src/features/directory/ExploreVenezuelaPage.tsx` (`/explorar`, `/estado/:stateSlug`, `/zona/:zoneSlug`, `/zona/:zoneSlug/sector/:sectorSlug`, `/referencia/:anchorSlug`):**
   - Páginas hiperlocales rápidas, limpias y semánticas que muestran el árbol navegable **Estado → Zona → Sector → Cuadras Populares → Puntos de Referencia**, bloque resumen para buscadores/IA, filtros rápidos y listado de ofertas/comercios cercanos.
   - Enlaces SEO discretos en el pie de página (`AiposFooterBanner.tsx`) hacia `/explorar` y las zonas/estados destacados para garantizar rastreo profundo (`crawl depth <= 3`).
3. **`src/features/admin/SeoAndGbpPanel.tsx` (Nueva pestaña en `/admin`: `"SEO & Google Business"`):**
   - **Precargador en 1 Clic de la Biblioteca Nacional (24 Estados):** Selector para precargar toda Venezuela o un estado específico con conteo en vivo de Estados, Zonas, Sectores, Cuadras `200m` y Puntos de Referencia.
   - **Buscador Multinivel de Puntos de Referencia:** Filtrado combinado por **Estado, Zona, Sector, Cuadra y Tipo de Referencia**.
   - **Generador Google Business Profile + Exportador CSV:** Ficha lista para copiar/importar en `business.google.com` tanto para `esmasbarato.com` / `enCatia` / `enCaracas` como para comercios verificados, más generador de links UTM para Instagram/TikTok/WhatsApp e IndexNow.

---

## 6. Criterios de Aceptación Verificables (QA Gate)

- [ ] `DEFAULT_GEO_STATES` + Biblioteca Precargable contienen las **24 entidades de Venezuela** con zonas populares, sectores, cuadras `200m` y puntos de referencia reales con coordenadas verificadas.
- [ ] Filtrado de puntos de referencia operativo por **Estado, Zona, Sector, Cuadra y Tipo de Referencia**.
- [ ] Cada vista (`/`, `/explorar`, `/estado/:slug`, `/zona/:slug`, `/zona/:slug/sector/:sectorSlug`, `/referencia/:anchorSlug`, `/comercio/:slug`) renderiza un único `<h1>`, migas de pan `BreadcrumbList`, meta tags OG/Twitter completos, etiquetas `geo.*` y JSON-LD `@graph` válido sin errores de esquema.
- [ ] `/admin` y `/mi-negocio` inyectan `<meta name="robots" content="noindex, nofollow">` y están excluidos en `robots.txt`.
- [ ] `npm run build` genera `dist/sitemap.xml`, `dist/robots.txt`, `dist/llms.txt`, `dist/pricing.md` y `dist/manifest.webmanifest`, manteniendo el chunk inicial liviano gracias a *code-splitting* (`React.lazy` + `import()` dinámico de la biblioteca nacional).
- [ ] `oxlint`, `tsc --noEmit` y suite `vitest` 100% en verde.
