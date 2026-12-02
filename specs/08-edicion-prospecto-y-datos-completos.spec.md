# Spec 08: Edición Completa de Prospecto (Área de Escaneo) y Mapa con Múltiples Puntos de Referencia

**Fecha:** 2026-12-02 09:54:00-04:00

## 1. Reglas de Negocio
1. Al pulsar **"Completar datos comerciales"** en el menú de acciones de un prospecto (`raw_businesses`), se abre un diálogo modal con **todos los datos del lugar** editables.
2. Todos los cambios guardados permanecen **exclusivamente en `raw_businesses`** (área de escaneo) hasta que el administrador decida aprobar/publicar el comercio en el directorio (`migrateRawBusiness`).
3. El diálogo incluye:
   - Todos los campos del negocio: nombre, categoría, categoría sugerida, teléfono, WhatsApp, email, **página web (`website`)**, Instagram (`@usuario` y seguidores), TikTok, dirección, descripción (`description_raw`), rango de precios, URL de Google Maps, estado GBP reclamado/libre, palabras clave (`detected_keywords`), calificación y opiniones de Google Business, y estado (`RAW` / `ENRICHED` / `DISCARDED`).
   - Un **mapa Leaflet interactivo** (`scrollWheelZoom={true}`) que muestra la ubicación exacta del local y **todos los puntos de referencia (`geo_anchors`) con sus nombres visibles en el mapa**.
   - Soporte para **agregar múltiples puntos de referencia** (clic en el mapa en modo "Agregar punto de referencia" + nombre + tipo -> crea en `geo_anchors` y lo añade a `nearest_anchors`), así como marcar/desmarcar múltiples puntos existentes asociados al local.
4. Al aprobar/migrar el prospecto (`buildBusinessInputFromRaw`), `website`, `instagram_handle`, `instagram_followers` y `tiktok_url` se transfieren a `social_profiles` del comercio publicado.

## 2. Contratos de Datos
- `UpdateRawBusinessInput`: subconjunto editable de `RawBusiness` (todos los campos editables + `nearest_anchors` + `landmark_reference`).
- `EnCatiaRepository.updateRawBusiness(rawId: string, input: UpdateRawBusinessInput): Promise<RawBusiness>`
- Hook `useUpdateRawBusinessMutation()` en `src/data/queries.ts`.
