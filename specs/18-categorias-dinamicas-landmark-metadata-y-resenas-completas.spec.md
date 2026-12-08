# Spec 18 — Categorías Dinámicas Automáticas, Landmark Estructurado, Metadata Rica de Comercio y Reseñas/Categorías de Reseñas

> **Fecha de creación:** 2026-12-06 12:57:49-04:00 (America/Caracas)
> **Estado:** Pendiente de aprobación explícita del usuario para iniciar implementación

---

## 1. Reglas de Negocio

1. **Catálogo Dinámico de Categorías (`business_categories`) + Auto-Registro:**
   - Eliminar el `CHECK` cerrado `businesses_category_check` que limitaba `public.businesses.category` a solo 8 valores, reemplazándolo por `businesses_category_nonempty_check CHECK (char_length(trim(category)) > 0)` (similar a `businesses_sector_nonempty_check`).
   - Crear la tabla `public.business_categories` sembrada con las 8 categorías base y categorías comerciales venezolanas frecuentes extraídas de Google Maps, permitiendo que cada nuevo prospecto de GOSOM / Google Places o registro manual cree automáticamente categorías nuevas en el sistema si aún no existen (ej. `"Centro comercial"` → slug `centro-comercial`, `"Carnicería"` → `carniceria`, `"Edificio multiusos"` → `edificio-multi-usos`).
   - Tanto la categoría principal (`category`) como las secundarias (`categories` / `secondary_categories`) y las categorías/atributos útiles del lugar se normalizan en `upsert_raw_business_rpc` y `upsert_business_category_rpc`, dejando de colapsar todo en `'comercio-general'` cuando existe un rubro explícito.
   - El frontend fusiona `BUSINESS_CATEGORIES` base con `business_categories` de PostgreSQL para filtros del directorio, SEO (`/categoria/:slug`), formularios `/admin` y `/publicar`, y selector de prospectos.

2. **Captura Máxima en GOSOM (`gosom-client.ts`, `index.ts`, `upsert_raw_business_rpc`):**
   - Persistir en `raw_businesses.raw_payload` la información adicional completa extraída de Google Maps (y omitida hoy como `{}`):
     - `secondary_categories`, `data_id`, `owner` (`id`, `name`, `link`), `complete_address` (`borough`, `street`, `city`, `postal_code`, `state`, `country`), `timezone`, `status` (operativo/horario), `popular_times`, `credit_cards_accepted`, `menu`, `reservations`, `order_online`, `street_view_url`, `thumbnail`, `review_categories_summary`, `descriptions`.
   - Priorizar en **Fase 2 (`fast_mode: false`)** de `gosom-client.ts` los locales que tengan `reviews_count > 0` o carezcan de `google_reviews` / `about_raw`, usando lotes pequeños (`PHASE2_BATCH_SIZE = 8`) y URLs ancladas con coordenadas (`google_maps_url` directa o `?api=1&query=<nombre> <lat>,<lng>&query_place_id=<place_id>`, evitando `?cid=` que genera error `scrollHeight` nulo en GOSOM y evitando redirecciones homónimas a México/EE. UU.).
   - Extraer de `user_reviews`, `user_reviews_extended`, `review_collection` y `about` tanto cada reseña individual (incluyendo `review_id`, `author_url`, `images`, `owner_reply`, `review_categories` / `aspects` como *Comida*, *Servicio*, *Ambiente*, *Calidad*, etc.) como un resumen de categorías/aspectos de reseñas.

3. **Preservación de Landmark, Horarios y `metadata` Enriquecida al Migrar/Registrar Comercios (`businesses`):**
   - `parseGbpScheduleToWeeklySchedule` soportará nativamente el formato de arreglos en español de GOSOM (`{"lunes": ["9\u202fa.m.–5:30\u202fp.m."], "domingo": ["Cerrado"]}`), además del formato inglés previo.
   - Al migrar un prospecto (`buildBusinessInputFromRaw` → `createBusiness`) o al registrar un comercio manualmente (`QuickFieldRegisterForm` / `PublishBusinessPage`), se guardará en `public.businesses`:
     - `landmark_reference` enriquecido con anclas cercanas (`nearest_anchors`) y referencia de dirección.
     - `gbp_place_id`, `google_maps_reviews_url` (`reviews_link`), `gbp_review_url`, `baseline_rating`, `baseline_reviews_count`, `google_reviews` (con categorías/aspectos y respuesta del dueño), `google_reviews_per_rating`.
     - `metadata` (`jsonb`) estructurada con:
       - `location`: `landmark_reference`, `nearest_anchors`, `address_raw`, `complete_address`, `plus_code`, `street_view_url`, `timezone`, `block_id`, `sector_id`, `sector_slug`.
       - `google_profile`: `place_id`, `cid`, `data_id`, `google_maps_url`, `reviews_link`, `is_gbp_claimed`, `owner`, `category_raw`, `secondary_categories`, `suggested_category`, `description_raw`, `price_range`, `business_status`, `source_engine`, `scan_job_id`, `raw_business_id`.
       - `attributes`: `about_raw`, `opening_hours_raw`, `popular_times`, `credit_cards_accepted`, `menu`, `reservations`, `order_online`, `detected_keywords`, `detected_promos`, `lead_tier`, `lead_score`.
       - `reviews_summary`: `rating`, `reviews_count`, `reviews_per_rating`, `review_categories`, `reviews_link`.
     - Conservando `metadata.terms_acceptance` existente mediante merge no destructivo en updates.

4. **Multimedia por Referencia Externa HD (Fotos y Videos sin Descargar en Linveo):**
   - **Cero almacenamiento local de medios de Google:** Ni GOSOM ni `enricher` ni `media-storage` descargan fotos o videos externos al disco/Garage S3 del VPS; todas las referencias de Google Maps (`lh3.googleusercontent.com`, `street_view_url`, `youtube`, `instagram`, URLs de galería de Google) se almacenan únicamente como URLs de referencia en `photos_urls` / `gallery_urls` y `metadata.media`.
   - **Escalado HD automático de URLs Google (`googleusercontent`):** Reescribir sufijos de miniatura (`=w408-h302-k-no`, `=s120...`) hacia `=w1280-h960-no` (o conservar las dimensiones `!7i...!8i...` cuando existan) manteniendo imágenes nítidas sin consumir ancho de banda ni disco del servidor.
   - **Parser de enlaces completos de Google Maps (`!6s...`, `!1e2`, `!3e12`):** Extraer automáticamente la foto HD codificada en `!6shttps%3A%2F%2Flh3...` + `data_id` (`0x...:0x...`) cuando el usuario o escáner pegue un enlace largo de Google Maps Fotos/StreetView/Videos.
   - **Extracción automática de galería (`photos` + `videos`) + `Images` de reseñas:**
     - En `gosom-client.ts`, recolectar **todas** las imágenes de `r.images` (con su etiqueta/categoría `title` como `"Todo"`, `"Interior"`, `"Exterior"`, `"Videos"`), `r.thumbnail`, `r.street_view_url`, e `Images` dentro de `user_reviews`/`user_reviews_extended` (sin recortar a 6).
     - En `esmasbarato-enricher` (con caché Redis 30 días en `DB 1`, timeout 12s y concurrencia 1), agregar un extractor Playwright ligero de pestaña **Fotos y Videos** sobre `google_maps_url` cuando `images` venga vacío desde GOSOM (ej. el caso real `ARTICULOS DE LIMPIEZA Y SEGURIDAD INDUSTRIAL`), extrayendo hasta 15 referencias de fotos HD y hasta 5 referencias de video/vista panorámica para `raw_businesses.raw_payload.media` → `businesses.metadata.media`.
   - **Visualización en Vitrina (`/comercio/:slug`) y `/admin`:** Mostrar galería completa con badges de categoría de foto/video y reproductor/enlace directo a videos referenciados sin cargar tráfico multimedia en Linveo.

5. **Retro-Relleno de Prospectos Existentes (`raw_businesses`):**
   - En la migración SQL, re-procesar categorías existentes en `raw_businesses` (`category` / `suggested_category`) para registrarlas en `business_categories` y corregir `suggested_category = 'comercio-general'` cuando `category` sea específica (ej. `"Centro comercial"` → `'centro-comercial'`), y rellenar `metadata` básica en comercios ya migrados que tengan vínculo con `raw_businesses`.

---

## 2. Contratos de Datos e Interfaces Compartidas

- **SQL (`supabase/migrations/20261206130000_dynamic_categories_metadata_and_review_taxonomies.sql`):**
  - Tabla `public.business_categories`:
    - `slug text PRIMARY KEY`, `label text NOT NULL`, `short_label text NOT NULL`, `fallback_image text NOT NULL`, `source text NOT NULL DEFAULT 'manual'`, `aliases text[] NOT NULL DEFAULT '{}'`, `usage_count integer NOT NULL DEFAULT 0`, `is_active boolean NOT NULL DEFAULT true`, `sort_order integer NOT NULL DEFAULT 100`, `created_at timestamptz`, `updated_at timestamptz`.
  - Función `public.slugify_business_category(text)` + RPC `public.upsert_business_category_rpc(p_name text, p_source text DEFAULT 'gosom', p_alias text DEFAULT NULL) RETURNS jsonb`.
  - Actualización de `public.upsert_raw_business_rpc(p_payload jsonb)` para:
    - Registrar automáticamente `category` (y elementos de `secondary_categories`) en `business_categories`.
    - Calcular `suggested_category` automáticamente a partir del slug resuelto si viene vacío o `'comercio-general'` con un nombre específico.
    - Persistir `raw_payload` completo cuando viene en `p_payload`.
    - Registrar categorías de `google_reviews` / `review_categories` dentro de `raw_payload` y `google_reviews`.
  - Actualización de `get_public_seo_entity_rpc` y `get_public_seo_sitemap_entries_rpc` para incluir categorías dinámicas de `business_categories` junto a las 8 base.
- **TypeScript (`src/domain/types.ts`, `src/data/repository.ts`, `services/geo-scanner/orchestrator/src/providers/gosom-client.ts`):**
  - `BusinessCategory = BusinessCategoryCore | (string & {})` + `DynamicBusinessCategory` interface.
  - `GoogleBusinessReview` extendido con `review_id?: string`, `author_url?: string`, `language?: string`, `images?: string[]`, `owner_reply?: string`, `review_categories?: Array<{ name: string; value?: string | number; rating?: number }>`.
  - `BusinessMetadata` tipado con `terms_acceptance?`, `location?`, `google_profile?`, `attributes?`, `reviews_summary?`, `media?: { cover_url?: string; street_view_url?: string; google_photos_url?: string; photos: Array<{ url: string; high_res_url?: string; category?: string; source: 'gosom' | 'enricher_playwright' | 'google_review' | 'url_parser' | 'manual' }>; videos: Array<{ url: string; thumbnail_url?: string; title?: string; source: 'google_maps' | 'enricher_playwright' | 'instagram' | 'tiktok' | 'manual' }> }`.
  - `RawBusiness.raw_payload?: Record<string, unknown>` y `CreateBusinessInput` con `metadata`, `gbp_place_id`, `gbp_review_url`, `google_maps_reviews_url`, `google_reviews`, `google_reviews_per_rating`.

---

## 3. UI / Endpoints y Estado

- **Hooks & Repositorio (`src/data/queries.ts`, `src/data/supabase-repository.ts`, `src/data/demo-repository.ts`):**
  - `useBusinessCategories()` + `listBusinessCategories()` / `ensureBusinessCategory()` con cache React Query.
- **Vitrina Pública (`src/features/directory/BusinessDetailPage.tsx`):**
  - Mostrar chips de atributos (`about_raw`), `price_range`, `plus_code`, anclas de referencia (`nearest_anchors`), enlace directo `"Ver todas las opiniones en Google"` (`google_maps_reviews_url`), y dentro de cada reseña de Google mostrar sus **categorías/aspectos evaluados** (`Comida`, `Servicio`, `Ambiente`, etc.) y respuesta del propietario cuando existan.
  - Permitir que filtros de portada, `/explorar` y `/categoria/:categorySlug` muestren y filtren todas las categorías activas creadas automáticamente.
- **Admin (`GeoScannerPanel.tsx`, `ProspectEditDialog.tsx`, `QuickFieldRegisterForm.tsx`):**
  - Mostrar selector con categorías dinámicas (incluyendo auto-creadas por el escáner), previsualizar `reviews_link`, `plus_code`, `about_raw` y `nearest_anchors`, y al migrar/crear guardar toda la `metadata` y categorías.

---

## 4. Plan de Verificación (Loop QA)
1. Migración SQL idempotente aplicada en `esmasbarato-postgis` en VPS Linveo + `NOTIFY pgrst, 'reload schema'`.
2. Reconstrucción de `esmasbarato-orchestrator` y prueba en vivo contra `esmasbarato-gosom` verificando creación automática en `business_categories`, llenado de `raw_payload`, `google_reviews` y `suggested_category != 'comercio-general'`.
3. Pruebas unitarias en `Vitest` para horarios españoles GOSOM, auto-categorización, extracción de categorías/aspectos de reseñas y `buildBusinessInputFromRaw` (`metadata`, `landmark_reference`, `reviews_link`, `gbp_place_id`).
4. Compuerta completa: `oxlint`, `tsc --noEmit`, `vitest run` y `npm run build` en verde.
