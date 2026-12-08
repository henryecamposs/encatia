# Spec 18 — Cola de Mensajería Push por Afinidad Geográfica (Cuadras/Sectores/Comercios Visitados), Monitoreo y Optimización UI Cliente/Comercio/Admin

> **Fecha y hora:** `2026-12-06 17:20:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Proyecto:** `enCatia` / Hub Nacional `esmasbarato.com`  
> **Estado:** Aprobado por el usuario para ejecución inmediata

---

## 1. Reglas de Negocio y Estrategia Anti-Spam

1. **Regla Estricta de Relevancia (Cero Spam Ciego):**
   - Solo se envían notificaciones push promocionales a dispositivos suscritos (`opted_in = true`, `is_active = true`, `push_endpoint IS NOT NULL`) que hayan demostrado **afinidad previa real**:
     - Visitaron la **cuadra** (`block_id`) o estuvieron físicamente cerca (`ST_DWithin <= 500m`) en los últimos `30` días (`device_visited_places`), **o**
     - Visitaron ese **comercio** (`business_id`) o ese **sector** (`sector_slug`), **o**
     - Guardaron ese comercio en **Favoritos (`♥`)**.
2. **Guardrails Anti-Fatiga (`America/Caracas`, `UTC-4`):**
   - Ventana de envío promocional: `07:30` a `21:00 UTC-4` (fuera de esa ventana se difiere automáticamente).
   - Tope máximo: **2 push promocionales al día** por `device_id`.
   - Cooldown por comercio: máximo **1 push cada 6 horas** del mismo `business_id` al mismo `device_id`.
   - Limpieza automática de suscripciones expiradas (`HTTP 404 / 410`).
3. **Activación Sin Fricción en `esmasbarato.com`:**
   - Si el usuario ya concedió permiso (`Notification.permission === 'granted'`), al entrar a la app se refresca silenciosamente su `PushSubscription` VAPID en segundo plano sin volver a molestarlo.
   - Si aún no ha activado notificaciones, se ofrece activación limpia en 1 toque desde la campana y al realizar acciones de valor (revelar cupón, guardar favorito, activar Radar).
4. **Historial Geográfico y Comercial (`device_visited_places`):**
   - Se registra automáticamente en segundo plano cuando el usuario visita `/comercio/:slug` (incluyendo QR de fachada), selecciona un sector en portada o detecta una cuadra en el Radar GPS.
5. **Optimización de Interfaces:**
   - **Frontend Cliente:** Auto-sync silencioso VAPID + registro de lugares visitados + banner compacto no intrusivo en campana.
   - **Frontend Comercio (`/mi-negocio`):** Activador en 1 clic *"Alertas Push para mi Negocio"* que vincula el dispositivo como `subscriber_role = 'merchant'` para recibir avisos de reseñas, leads y vencimientos.
   - **Frontend Admin (`/admin` → `Monitoreo & Push`):** KPIs en vivo de monitoreo push, botón **"Probar Push en Este Dispositivo"**, constructor de campañas con previsualización exacta de audiencia afín (`match_push_audience_rpc`) y tabla de historial de campañas/envíos.

---

## 2. Esquema de Base de Datos y RPCs (`20261206172000_push_geo_history_and_campaigns.sql`)

- Tabla `public.device_visited_places`: `id`, `device_id`, `zone_id`, `sector_slug`, `block_id`, `business_id`, `category`, `latitude`, `longitude`, `geom geography(Point, 4326)`, `visit_source`, `visit_count`, `last_visited_at`, `created_at` (índice GIST en `geom` y compuesto en `(device_id, sector_slug, block_id, business_id)`).
- Tabla `public.push_campaigns`: `id`, `title`, `body`, `target_url`, `category`, `zone_id`, `sector_slug`, `block_id`, `business_id`, `offer_id`, `radius_m`, `matched_count`, `enqueued_count`, `sent_count`, `failed_count`, `status`, `created_by`, `created_at`.
- RPC `public.record_device_visited_place_rpc(p_payload jsonb) RETURNS jsonb`.
- RPC `public.match_push_audience_rpc(p_payload jsonb) RETURNS jsonb`.
- RPC `public.get_push_monitoring_summary_rpc(p_days integer DEFAULT 30) RETURNS jsonb`.

---

## 3. Criterios de Aceptación

1. Al visitar un comercio o detectar una cuadra en Radar, se registra en `device_visited_places`.
2. `match_push_audience_rpc` retorna **únicamente** dispositivos con afinidad en cuadra/cercanía (`<= 500m`), sector, comercio o favoritos.
3. En `/admin` → `Monitoreo & Push`, el administrador puede ver KPIs en vivo, previsualizar audiencia afín, enviar prueba al dispositivo actual y despachar una campaña a la cola BullMQ.
4. En `/mi-negocio`, el comerciante puede activar alertas push vinculadas a su `business_id`.
5. Al aprobar una oferta en `/admin`, se dispara automáticamente el encolado push afín en segundo plano (best-effort).
6. Compuerta QA (`tsc --noEmit`, `oxlint src functions`, `vitest run`, `npm run build`) y despliegue en VPS Linveo en verde.

