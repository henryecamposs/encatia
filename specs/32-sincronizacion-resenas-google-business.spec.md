# Spec 32 — Diagnóstico y Sincronización de Reseñas desde Google Business (Botón en Vitrina + Reparación de UI)

> **Fecha de creación:** 2026-12-26 09:57:00-04:00 (`America/Caracas`)
> **Última actualización:** 2026-12-26 10:41:00-04:00 (`America/Caracas`)
> **Estado:** Implementada y verificada (`tsc`, `oxlint` y `vite build` en verde; pendiente despliegue del orquestador en VPS Linveo para activar el endpoint nuevo en producción)

---

## 1. Diagnóstico Verificado en Producción (`https://api.esmasbarato.com`)

| Métrica | Valor Real |
| --- | ---: |
| Total de comercios en `public.businesses` | `1,884` |
| Reseñas internas en `public.business_reviews` | `1` |
| Comercios con `baseline_reviews_count > 0` (tienen reseñas en Google) | `1,235` |
| Comercios con `baseline_reviews_count > 0` pero `google_reviews = []` (sin comentarios) | `1,086` (`87.9%`) |
| Comercios con `google_reviews` poblado | `149` (`12.1%`) |
| Comercios sin `baseline_rating` (incluye `El Campanario de catia`) | `3` |

### Causas Raíz Confirmadas
1. **Caso `El Campanario de catia` (creado manualmente vía `/publicar?verificar=...` el `2026-12-08`):** No existe en `raw_businesses`; sus campos `gbp_place_id`, `baseline_rating`, `baseline_reviews_count`, `google_reviews`, `google_reviews_per_rating` y `google_maps_reviews_url` están vacíos/nulos y `maps_url` solo guarda coordenadas genéricas (`https://maps.google.com/?q=10.516601,-66.944072`).
2. **Al verificar/actualizar en `public-routes.ts` (`POST /public/merchants/register`):** Cuando `verifyBusinessId` actualiza una ficha existente, **omite** guardar `gbp_place_id`, `gbp_review_url`, `baseline_rating`, `baseline_reviews_count`, `google_reviews`, `google_reviews_per_rating` y `google_maps_reviews_url`.
3. **En `public-routes.ts` (`POST /public/resolve-google-link`):**
   - Llama a `fetchBlockViaGosom({ ..., enrichFullGbp: false })`, desactivando Fase 2 (`fast_mode: false`) donde Gosom extrae reseñas y distribución por estrellas.
   - No extrae coordenadas de URLs con `?q=lat,lng` o `?query=Nombre lat,lng`.
4. **En `src/domain/google-link.ts`:** Lee `VITE_GEO_SCANNER_URL` y `VITE_SUPABASE_URL`, pero el entorno real usa `VITE_SCANNER_API_URL` y `VITE_ESMASBARATO_API_URL` (solo funciona por el fallback hardcodeado).
5. **En `src/features/directory/BusinessDetailPage.tsx` (Tab `Reseñas`):** Cuando sí existen `google_reviews` (ej. `Mari Milla Market`), no muestra estrellas individuales por comentario, avatar, respuesta del propietario, categorías/aspectos (`review_categories`), distribución `1–5 ★`, ni enlace `"Ver todas en Google Business"`.
6. **Cobertura parcial del escaneo inicial:** `1,086` de `1,235` comercios con reseñas en Google (`87.9%`) solo trajeron promedio y contador (`baseline_rating` / `baseline_reviews_count`), sin los textos individuales (`google_reviews`), y no existía botón de sincronización bajo demanda.

---

## 2. Reglas de Negocio

1. **Botón en Vitrina (`/comercio/:slug`, pestaña `Reseñas`):**
   - Mostrar botón **`Actualizar desde Google`** (actualiza **TODO** lo disponible desde la ficha de Google Business: reseñas, calificación, distribución por estrellas, fotos/galería HD, horarios si faltan, descripción si falta, Plus Code, dirección/metadata, categoría cruda y enlace de reseñas).
   - **Visibilidad aprobada (Opción A):** Visible **únicamente** para **Admin autenticado** o **Comerciante dueño** (`adminAuthenticated || merchantSession?.businessId === business.id`).
   - Mostrar fecha de última sincronización (`metadata.reviews_summary.last_synced_at`), estado de carga, feedback inline de éxito/error y campo opcional para pegar enlace `share.google` / `maps.app.goo.gl` / `maps/place` si la coincidencia automática no encuentra el local.
2. **Actualización por sectores en `/admin` (`AdminPage.tsx`, pestaña `Comercios`):**
   - En lugar de un script externo, incluir un botón **`Actualizar sector desde Google`** en la barra de herramientas de `Comercios`.
   - Permite elegir Zona y Sector (o `Todos los sectores` de la zona seleccionada), muestra barra de progreso en vivo (`procesados / total`, `actualizados`, `errores`), ejecuta llamadas secuenciales (concurrencia `1`) para proteger Gosom/VPS y permite detener en cualquier momento.
2. **Construcción automática de URL de búsqueda:**
   - Si el negocio tiene `gbp_place_id`: usar `https://www.google.com/maps/search/?api=1&query=<nombre>+<lat>,<lng>&query_place_id=<gbp_place_id>`.
   - Si tiene `maps_url` de tipo `/maps/place/`: usar `maps_url`.
   - Si solo tiene nombre + coordenadas (`latitude`/`longitude`): usar `https://www.google.com/maps/place/<nombre>/@<lat>,<lng>,17z` (formato validado en vivo con `El Campanario de Catia`).
   - Permitir opcionalmente pegar un enlace manual de Google Business (`share.google/...` o `maps.app.goo.gl/...`) en caso de que el comercio no tenga `place_id` ni coincidencia exacta.
3. **Persistencia no destructiva (`service_role`):**
   - Actualizar únicamente campos Google y `metadata.reviews_summary` / `metadata.google_profile` (haciendo merge sin borrar `metadata.terms_acceptance`, `identity_verification`, ni `verification_claim`).
   - Fusionar `google_reviews` deduplicando por `review_id` (o `author_name + comment`) para no perder reseñas históricas ni reseñas adicionales agregadas manualmente.
   - Calcular `google_maps_reviews_url` como fallback `https://search.google.com/local/reviews?placeid=${place_id}&hl=es` cuando Gosom no devuelva `reviews_link`.
   - **Nunca** sobrescribir `baseline_reviews_count` con un número menor al ya guardado, ni borrar `business_reviews` internas de la plataforma.
4. **Visualización enriquecida en Vitrina (`BusinessDetailPage.tsx`):**
   - Separar claramente:
     - **Valoración en Google Business** (`baseline_rating`, `baseline_reviews_count`, barras `1–5 ★` desde `google_reviews_per_rating`, tarjetas con avatar, estrellas por reseña, fecha relativa, aspectos/categorías evaluadas, respuesta del dueño, y enlace externo `"Ver todas en Google"`).
     - **Valoraciones en &lt;Zona&gt; · esmasbarato** (`business_reviews` internas).
5. **Reparación de flujo base:**
   - Activar `enrichFullGbp: true` en `/public/resolve-google-link` (con fallback rápido si supera timeout).
   - Soportar `?q=lat,lng` y `?query=... lat,lng` en `/public/resolve-google-link`.
   - Propagar campos Google en el `update` de `verifyBusinessId` dentro de `/public/merchants/register`.
   - Leer `VITE_SCANNER_API_URL` y `VITE_ESMASBARATO_API_URL` en `src/domain/google-link.ts`.
6. **Sincronización masiva por lotes (opcional, script/admin):**
   - Incluir script/endpoint de backfill controlado (`batch size` pequeño, concurrencia `1`, respeto a Redis/Gosom) para poblar los `1,086` comercios que hoy tienen `baseline_reviews_count > 0` pero `google_reviews = []`.

---

## 3. Contratos de Datos e Interfaces Compartidas

### Endpoint Orquestador (`services/geo-scanner/orchestrator/src/public-routes.ts`)
- `POST /public/businesses/:businessId/sync-google-reviews`
  - **Request body:**
    ```ts
    interface SyncGoogleReviewsRequest {
      google_url?: string;      // Enlace opcional share.google / maps.app.goo.gl / maps/place
      force?: boolean;          // Solo Admin puede omitir cooldown de 6h/24h
      turnstileToken?: string;  // Requerido si se habilita para visitantes públicos
      merchant_pin?: string;    // Opcional para autorización comerciante
      merchant_phone?: string;  // Opcional para autorización comerciante
      admin_access_token?: string;
    }
    ```
  - **Response (`200 OK`):**
    ```ts
    interface SyncGoogleReviewsResponse {
      ok: boolean;
      business_id: string;
      source: 'gosom' | 'google_places';
      place_id: string | null;
      rating: number | null;
      reviews_count: number;
      google_reviews_saved: number;
      google_reviews_new: number;
      reviews_per_rating: Record<string, number>;
      google_maps_reviews_url: string | null;
      synced_at: string; // ISO UTC-4 America/Caracas
      business: Business;
    }
    ```
  - **Respuestas de error:** `400` (sin coordenadas ni enlace), `404` (comercio no existe), `429` (cooldown activo / rate limit), `502` (Gosom no devolvió coincidencia válida).

### Metadata (`src/domain/types.ts`)
- Extender `BusinessMetadata.reviews_summary` con:
  - `last_synced_at?: string;`
  - `last_sync_source?: 'gosom' | 'google_places' | 'manual';`

### Helper Frontend (`src/domain/google-link.ts` + `src/data/queries.ts`)
- `syncBusinessGoogleReviews(businessId: string, options?: SyncGoogleReviewsRequest): Promise<SyncGoogleReviewsResponse>`
- Hook React Query: `useSyncGoogleReviewsMutation()` (invalida `['business', slug]` y `['businesses']` al completar).

---

## 4. Criterios de Aceptación (Verificación QA)

1. Al pulsar **`Actualizar desde Google`** en la vitrina de `El Campanario de catia`, se obtienen y guardan `place_id = ChIJrQwy6fNeKowRMG3M0qTTVcI`, `baseline_rating = 4`, `baseline_reviews_count = 108`, `google_reviews_per_rating` (`52/24/19/6/7`), `google_maps_reviews_url` y las reseñas en `google_reviews`.
2. La pestaña **`Reseñas`** muestra **`Reseñas (108)`**, el bloque **Valoración en Google Business** con distribución `1–5 ★`, estrellas por comentario, avatar, respuesta del dueño y enlace a Google, separado de las **Valoraciones en enCatia · esmasbarato**.
3. `POST /public/resolve-google-link` acepta `?q=lat,lng` y trae `google_reviews` completos (`enrichFullGbp: true`).
4. `POST /public/merchants/register` con `verify_business_id` persiste los campos Google importados.
5. `src/domain/google-link.ts` lee `VITE_SCANNER_API_URL` / `VITE_ESMASBARATO_API_URL`.
6. Prueba real de sincronización ejecutada y verificada contra `public.businesses` para `El Campanario de catia`.
7. `npx oxlint`, `npx tsc --noEmit`, `npx vitest run` y `npm run build` pasan en verde.
