# Spec 07: Extracción Completa de Google Business (Datos + Comentarios) y Separación de Valoraciones

**Fecha:** 2026-12-02 09:28:00-04:00

## 1. Reglas de Negocio
1. Al escanear comercios con **Gosom** o **Google Places**, el sistema debe extraer y guardar **todos los datos disponibles del negocio**, incluyendo:
   - Calificación promedio (`rating`) y total de opiniones (`reviews_count`).
   - Distribución por estrellas (`reviews_per_rating`: `1..5`).
   - Comentarios individuales de clientes (`google_reviews`: autor, avatar, estrellas, fecha relativa/ISO, texto del comentario).
   - Descripción editorial (`description_raw`), atributos/servicios/pagos (`about_raw`), rango de precios (`price_range`), Plus Code (`plus_code`), link directo de reseñas (`reviews_link`), horarios (`opening_hours_raw`) y fotos (`photos_urls`).
2. Al migrar un prospecto (`raw_businesses`) al directorio público (`businesses`), se transfieren `baseline_rating`, `baseline_reviews_count`, `google_reviews`, `google_reviews_per_rating` y `google_maps_reviews_url`.
3. En la ficha pública del comercio (`BusinessDetailPage`) y en el explorador admin (`GeoScannerPanel`):
   - Se debe **indicar explícitamente** cuáles datos y comentarios corresponden a **Valoración en Google Business**.
   - El resto de las valoraciones y comentarios creados por usuarios dentro de la plataforma se muestran como **Valoraciones en &lt;Zona&gt; de esmasbarato** (ej. `Valoraciones en Catia · esmasbarato`), separados de la valoración importada de Google Business.

## 2. Contratos de Datos
- `GoogleBusinessReview`: `{ author_name: string; author_avatar_url?: string; rating: number; comment: string; relative_time?: string; published_at?: string; source: 'google_business' }`
- `RawBusiness`: agrega `google_reviews?: GoogleBusinessReview[]`, `reviews_per_rating?: Record<string, number>`, `description_raw?: string`, `about_raw?: Record<string, unknown>`, `price_range?: string`, `plus_code?: string`, `reviews_link?: string`.
- `Business` / `CreateBusinessInput`: agrega `google_reviews?: GoogleBusinessReview[]`, `google_reviews_per_rating?: Record<string, number>`, `google_maps_reviews_url?: string`.

## 3. Criterios de Aceptación
- `esmasbarato-orchestrator` guarda `google_reviews` y datos completos en `public.raw_businesses` al ejecutar un escaneo con Gosom.
- `GeoScannerPanel` muestra `Valoración Google Business` y los comentarios extraídos.
- `BusinessDetailPage` renderiza claramente el bloque **Valoración en Google Business** (con sus comentarios) y aparte el bloque **Valoraciones en &lt;Zona&gt; de esmasbarato**.
- `tsc --noEmit`, `oxlint src`, y `vitest run` pasan en verde.
