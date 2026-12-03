# Spec 14 — Sistema Integral de Indexación Dinámica (Comercios, Zonas, Referencias, Categorías y Tags), Edge SSR, Sitemaps & `llms.txt` Vivos e IndexNow

> **Fecha y hora:** `2026-12-03 09:47:30-04:00` (`America/Caracas`, `UTC-4`) · **Versión objetivo:** `0.9.9` · **Estado:** Aprobado por el usuario para ejecución inmediata

---

## 1. Objetivo

Garantizar que cada **comercio nuevo** (ej. `"dPana Soft"` → `https://esmasbarato.com/comercio/dpana-soft`), **zona**, **sector**, **punto de referencia**, **categoría de negocio** (`/categoria/:categorySlug`) y **tag comercial** (`/tag/:tagSlug`) agregado dinámicamente en producción:

1. Sea pre-renderizado semánticamente en el primer byte desde **Cloudflare Edge (`functions/_middleware.ts`)** tanto en `<head>` (Meta tags + Schema.org `@graph` completo) como en `<body>` (`<div id="root">` hidratable/reemplazable por React), eliminando la dependencia de la cola diferida de JavaScript de Googlebot y corrigiendo respuestas *Soft-404* (`404` + `noindex` cuando un comercio no existe).
2. Quede expuesto y actualizado **a diario/cada 30 min de forma 100% automática** en `/sitemap.xml` (Sitemap Index vivo), `/sitemap-live.xml`, `/llms.txt` y `/llms-full.txt` leyendo directamente de PostgreSQL (`esmasbarato-postgis` en VPS Linveo).
3. Convierta las **categorías** y los **tags** colocados en cualquier negocio en páginas de aterrizaje indexables de primer nivel con enlaces internos reales (`<a href="/categoria/...">`, `<a href="/tag/...">`) desde tarjetas, vitrinas y `/explorar`.
4. Notifique proactivamente a motores de búsqueda mediante **IndexNow** al publicar o actualizar entidades, además de ofrecer disparo manual y diagnóstico en vivo desde `/admin` → `SEO & Google Business`.

---

## 2. Reglas de Negocio

- **RN-01 Dominio Canónico Unificado (`esmasbarato.com`):** Toda vitrina de comercio (`/comercio/:slug`), categoría (`/categoria/:categorySlug`), tag (`/tag/:tagSlug`) y referencia (`/referencia/:anchorSlug`) consolida su `<link rel="canonical">` sobre `https://esmasbarato.com/...` para concentrar autoridad de dominio en Google Search Console y mostrar `esmasbarato.com` con migas de pan enriquecidas en los resultados de búsqueda.
- **RN-02 Pre-renderizado Semántico Edge (`HTMLRewriter` en `<head>` + `<body>`):**
  - En `functions/_middleware.ts`, las rutas públicas indexables (`/comercio/:slug`, `/categoria/:categorySlug`, `/tag/:tagSlug`, `/referencia/:anchorSlug`, `/zona/:zoneSlug`, `/zona/:zoneSlug/sector/:sectorSlug`, `/estado/:stateSlug`, `/explorar`, `/`) inyectan:
    1. En `<head>`: `<title>`, `<meta name="description">`, `<meta name="keywords">`, `canonical`, `hreflang` (`es-VE`, `es`, `x-default`), etiquetas `geo.*`, Open Graph (`es_VE`), Twitter Card (`summary_large_image`) y Schema.org JSON-LD `@graph` completo (`Organization`, `BreadcrumbList`, subtipo `LocalBusiness` con `AggregateRating`, `OpeningHoursSpecification`, `PostalAddress`, `GeoCoordinates`, `paymentAccepted`, `knowsAbout` con tags, `makesOffer` y `sameAs`, o `CollectionPage` / `ItemList` para categorías, tags y zonas).
    2. En `<div id="root">`: un bloque HTML semántico limpio (`<article data-edge-ssr="true">...</article>`) con `<h1>`, resumen descriptivo, ubicación, categoría enlazada, lista de `#tags` enlazados (`/tag/:tagSlug`), ofertas activas y comercios relacionados. Al hidratarse/montarse la SPA en el cliente (`createRoot(root).render(<App />)`), React reemplaza el contenido de `#root` de forma transparente.
- **RN-03 Protección Anti Soft-404:** Si se solicita `/comercio/:slug` o `/referencia/:anchorSlug` y el registro no existe ni en PostgreSQL ni en la biblioteca base, el Edge devuelve código HTTP `404` con `<meta name="robots" content="noindex, nofollow" />`.
- **RN-04 Fusión Dinámica del Árbol Territorial (`BD + Biblioteca Base`):**
  - `ExploreVenezuelaPage.tsx` y el selector `mergeGeoLibraryWithLiveDb` fusionan en cliente `venezuela-library.json` con los registros vivos de `geo_states`, `zones`, `geo_sectors` y `geo_anchors` provenientes de PostgreSQL, priorizando los registros de base de datos para que cualquier zona, sector o punto de referencia creado desde `/admin` sea navegable e indexable al instante sin recompilar.
- **RN-05 Indexación de Categorías (`/categoria/:categorySlug`):**
  - Cada una de las 8 categorías oficiales (`BUSINESS_CATEGORIES`) posee su ruta dedicada `/categoria/:categorySlug` con `<h1>`, bloque de respuesta directa de 40–60 palabras (AI-SEO), Schema `CollectionPage` + `ItemList` + `BreadcrumbList`, listado de comercios activos de la categoría y ofertas vigentes.
- **RN-06 Indexación Automática de Tags (`/tag/:tagSlug`):**
  - Función pura determinística `slugifySeoTag(rawTag)` (minúsculas, sin acentos, guiones simples, máx. 64 caracteres).
  - Todo tag asignado a al menos 1 comercio activo (`businesses.tags`) genera automáticamente su entidad SEO indexable en `/tag/:tagSlug`, aparece en `/sitemap-live.xml` y `/llms-full.txt`, se inyecta en `keywords` y `knowsAbout` del comercio, y se enlaza como `<Link to="/tag/:tagSlug">#tag</Link>` desde `BusinessDetailPage.tsx`, `BusinessCard.tsx` y `ExploreVenezuelaPage.tsx`.
- **RN-07 Sitemaps 100% Vivos sin Recompilación:**
  - `/sitemap-base.xml`: generado en build (`scripts/20261202_095230_generate_seo_sitemap.mjs`) con la estructura territorial semilla y las 8 categorías base.
  - `/sitemap.xml` (`functions/sitemap.xml.ts`): Sitemap Index dinámico (`<sitemapindex>`) que referencia `/sitemap-base.xml` y `/sitemap-live.xml` con fecha actual `America/Caracas` (`UTC-4`).
  - `/sitemap-live.xml` (`functions/sitemap-live.xml.ts`): Sitemap dinámico conectado a `get_public_seo_sitemap_entries_rpc()` (`Cache-Control: public, max-age=1800, s-maxage=3600`) incluyendo comercios activos, estados, zonas dinámicas, sectores dinámicos, puntos de referencia dinámicos, categorías activas y todos los tags activos (`/tag/:tagSlug`) con su `<lastmod>` real.
- **RN-08 `llms.txt` y `llms-full.txt` Dinámicos en Vivo:**
  - `functions/llms.txt.ts` y `functions/llms-full.txt.ts` reemplazan al archivo estático `public/llms.txt`, consultando `get_public_seo_sitemap_entries_rpc()` (`Cache-Control: public, max-age=1800, s-maxage=14400`) para entregar a motores IA el resumen nacional actualizado más el índice vivo de comercios activos/verificados, categorías, tags populares, zonas y puntos de referencia recién creados.
- **RN-09 Notificación Proactiva de Indexación (IndexNow):**
  - Clave pública verificable en `/<INDEXNOW_KEY>.txt` y endpoint Edge `POST /api/indexnow` (`functions/api/indexnow.ts`) que notifica lotes de URLs (`esmasbarato.com/comercio/:slug`, `/categoria/:cat`, `/tag/:tag`, `/zona/:zone`, `/referencia/:anchor`, `/sitemap.xml`, `/sitemap-live.xml`) a `https://api.indexnow.org/indexnow`.
  - Se dispara automáticamente en segundo plano (best-effort sin bloquear la UI) al publicar/aprobar/editar un comercio, crear/editar una zona o crear/editar un punto de referencia, y cuenta con botón manual **"Impulsar Indexación Ahora"** en `/admin` → `SEO & Google Business`.
- **RN-10 Disciplina Horaria y Calidad:** Todos los sellos temporales y scripts nuevos utilizan `America/Caracas` (`UTC-4`). Cero `any` explícitos sin justificación, 0 errores en `oxlint src` y `tsc --noEmit`.

---

## 3. Contratos de Datos e Interfaces Compartidas

```ts
// src/domain/seo.ts
export interface SeoTagSummary {
  slug: string;
  label: string;
  businessCount: number;
  updatedAt?: string;
}

export interface SeoCategorySummary {
  slug: BusinessCategory;
  label: string;
  shortLabel: string;
  businessCount: number;
  updatedAt?: string;
}

export function slugifySeoTag(tag: string): string;
export function humanizeTagSlug(tagSlug: string): string;
export function extractActiveTagSummaries(businesses: Business[]): SeoTagSummary[];
export function buildCategorySeo(params: {
  category: BusinessCategory;
  businessesCount: number;
  offersCount: number;
  topTags: SeoTagSummary[];
}): GeoSeoMetadata;
export function buildTagSeo(params: {
  tagSlug: string;
  tagLabel: string;
  businessesCount: number;
  offersCount: number;
  relatedCategories: BusinessCategory[];
}): GeoSeoMetadata;
```

---

## 4. Base de Datos y Endpoints Edge

### 4.1 Migración PostgreSQL (`supabase/migrations/YYYYMMDDHHMMSS_dynamic_seo_entities_categories_tags_rpc.sql`)
1. Índice GIN `idx_businesses_tags_gin` sobre `public.businesses USING GIN (tags)` e índice `idx_businesses_active_category` sobre `(category) WHERE status = 'active'`.
2. Función auxiliar SQL inmutable `public.seo_slugify_tag(p_tag TEXT) RETURNS TEXT` usando `public.immutable_unaccent_lower`.
3. Actualización de `public.get_public_seo_sitemap_entries_rpc() RETURNS JSONB` (`SECURITY DEFINER`, `GRANT EXECUTE` a `anon, authenticated, service_role`):
   - Retorna `generated_at` (`America/Caracas`), `states`, `zones` (con `updated_at`), `sectors` (con `zone_slug`), `anchors` (con `slug`, `name`, `anchor_type`, `zone_slug`, `address_short`, `updated_at`), `businesses` (con `slug`, `name`, `category`, `tagline`, `zone_slug`, `sector`, `landmark_reference`, `tags`, `is_verified`, `updated_at`), `categories` (`slug`, `business_count`, `updated_at`) y `tags` (`slug`, `label`, `business_count`, `updated_at`).
4. Nueva función `public.get_public_seo_entity_rpc(p_kind TEXT, p_slug TEXT, p_parent_slug TEXT DEFAULT NULL) RETURNS JSONB` (`SECURITY DEFINER`, `GRANT EXECUTE` a `anon, authenticated, service_role`):
   - Resuelve en una sola consulta sub-15ms el detalle público completo para Edge SSR de:
     - `p_kind = 'business'`: ficha completa del comercio activo + zona + estado + reseñas agregadas + hasta 6 ofertas aprobadas activas.
     - `p_kind = 'anchor'`: punto de referencia activo + zona + sector + hasta 12 comercios activos cercanos/de la zona.
     - `p_kind = 'zone'` / `'sector'` / `'state'`: entidad geográfica viva en BD + conteo y muestra de comercios activos.
     - `p_kind = 'category'`: comercios activos de la categoría + tags frecuentes + ofertas activas.
     - `p_kind = 'tag'`: comercios activos cuyo `tags` contiene un elemento con `seo_slugify_tag(tag) = p_slug` + categorías relacionadas.
5. `NOTIFY pgrst, 'reload schema';`.

### 4.2 Funciones Cloudflare Pages (`functions/`)
- `functions/_middleware.ts`: SSR semántico Edge (`<head>` + `<div id="root">`) + JSON-LD `@graph` completo + HTTP `404` real en entidades inexistentes.
- `functions/sitemap.xml.ts`: Sitemap Index XML vivo (`/sitemap-base.xml` + `/sitemap-live.xml`).
- `functions/sitemap-live.xml.ts`: Sitemap XML completo con comercios, zonas, sectores, referencias, categorías y tags vivos desde PostgreSQL.
- `functions/llms.txt.ts` y `functions/llms-full.txt.ts`: Guías Markdown vivas para motores IA con comercios verificados/activos, categorías, tags y referencias.
- `functions/api/indexnow.ts` + `public/esmasbaratoindexnow2026ve.txt`: Ping IndexNow inmediato para URLs nuevas/actualizadas.

---

## 5. Componentes UI y Flujos

- **`src/App.tsx`:** Añadir rutas `/categoria/:categorySlug` y `/tag/:tagSlug` hacia `<ExploreVenezuelaPage />`.
- **`src/features/directory/ExploreVenezuelaPage.tsx`:**
  - Fusionar catálogo estático `venezuela-library.json` con queries vivas (`useGeoStates`, `useZones`, `useGeoSectors`, `useGeoAnchors`) mediante `mergeGeoLibraryWithLiveDb`.
  - Soportar vistas `'category'` y `'tag'` con `<h1>`, resumen directo AI-SEO, migas de pan, comercios filtrados, ofertas relacionadas y sección rastreable de **Categorías Comerciales** y **Tags Indexados** (`<Link to="/categoria/...">`, `<Link to="/tag/...">`).
- **`src/features/directory/BusinessDetailPage.tsx` y `BusinessCard.tsx`:**
  - Convertir etiquetas de categoría y `#tags` en enlaces `<Link>` navegables e indexables hacia `/categoria/:categorySlug` y `/tag/:tagSlug`.
- **`src/features/admin/SeoAndGbpPanel.tsx` + mutaciones en `src/data/queries.ts`:**
  - Disparo automático no bloqueante a `/api/indexnow` al crear/actualizar comercios, zonas, sectores o puntos de referencia.
  - Tarjeta en `SeoAndGbpPanel.tsx` mostrando contadores vivos de URLs indexables (comercios, zonas, sectores, referencias, categorías, tags), enlaces directos a `/sitemap.xml`, `/sitemap-live.xml`, `/llms.txt`, `/llms-full.txt` y botón **Impulsar Indexación Ahora (IndexNow)**.

---

## 6. Criterios de Aceptación

1. `slugifySeoTag('dPana Soft · Facturación!')` produce `'dpana-soft-facturacion'` y `extractActiveTagSummaries` agrupa comercios activos por slug de tag sin duplicados.
2. `buildCategorySeo` y `buildTagSeo` generan `canonicalUrl` bajo `https://esmasbarato.com/categoria/...` y `https://esmasbarato.com/tag/...` con `@graph` JSON-LD válido (`CollectionPage`, `ItemList`, `BreadcrumbList`).
3. `mergeGeoLibraryWithLiveDb` incorpora zonas, sectores y puntos de referencia creados dinámicamente que no existen en `venezuela-library.json`.
4. `BusinessDetailPage` renderiza enlaces `<a href="/categoria/...">` y `<a href="/tag/...">` para cada tag del comercio.
5. En el VPS Linveo, `SELECT public.get_public_seo_sitemap_entries_rpc()` y `SELECT public.get_public_seo_entity_rpc('category', 'talleres', NULL)` responden sin errores con las nuevas llaves `categories` y `tags`.
6. Compuerta QA completa en verde: `tsc --noEmit`, `oxlint src`, `vitest run` y `npm run build`.
