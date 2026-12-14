# Spec 21 — Sistema de Mensajería Push Profesional: Contrato Canónico por Dispositivo, Colas por Zona y Dispositivo, WebSockets en Tiempo Real y Centro de Monitoreo

> **Fecha y hora:** `2026-12-09 17:13:45-04:00` (`America/Caracas`, `UTC-4`)  
> **Proyecto:** `enCatia` / Hub Nacional `esmasbarato.com`  
> **Estado:** Aprobado por el usuario e implementado en código (Iteración 1/4 en verde)

---

## 0. Propuesta Arquitectónica y Decisión de Infraestructura

### Diagnóstico de Fallas Resueltas
1. **Duplicación de IDs por dispositivo (`58` `dev_...` fantasma):** `getOrCreateDeviceId()` solo usaba `localStorage`, aislado por subdominio (`esmasbarato.com` ≠ `encatia.esmasbarato.com`), y `notification_subscriptions` usaba `device_id` como PK sin deduplicar por el contrato real del navegador (`push_endpoint`).
2. **Contaminación de colas con `Solo In-App`:** `BusinessDetailPage` registraba en `device_visited_places` a todo visitante anónimo o bot sin permiso Push, generando cientos de filas inentregables en `block_offer_delivery_queue`.
3. **Ausencia de buzón persistente y estado "no vistas":** `public/sw.js` solo invocaba `showNotification()` sin confirmar recepción (`ACK`) ni persistir en BD, y la campanita leía solo `localStorage`.

### Decisión Backend: Nuevo Microservicio `services/push-engine/` en VPS Linveo (0% consumo Cloudflare Free)
- **Evaluación Cloudflare Workers Free Tier:** `100,000 req/día`, `10 ms` CPU/invocación, Queues Free `10,000 ops/día` (~3,300 mensajes/día, retención 24 h), `5` Cron Triggers máximo y Durable Objects WebSockets con concurrencia "Low". Con pings GPS cada `3 min`, solo 300 usuarios activos en 12 h ya generan `72,000 req/día`, agotando el plan gratis.
- **Arquitectura elegida:** Nuevo proyecto backend dedicado dentro del repositorio en **`services/push-engine/`** (Node 22 + TypeScript + Fastify + `@fastify/websocket` + BullMQ en `esmasbarato-redis` DB 2 + `web-push` VAPID + acceso directo `< 2 ms` a `esmasbarato-postgis`), expuesto vía `esmasbarato-gateway` en **`https://api.esmasbarato.com/push/v1/*`** y **`wss://api.esmasbarato.com/push/v1/ws`**. Cloudflare Pages queda 100% libre para el frontend SPA y SSR SEO.

---

## 1. Reglas de Negocio

### 1.1 Identidad Canónica y Contrato Push (W3C Web Push + VAPID)
1. **Un solo `canonical_device_id` entre todos los subdominios (`*.esmasbarato.com`):**
   - Al iniciar, el cliente resuelve su ID en orden: Cookie raíz (`esmb_device_id`, `Domain=.esmasbarato.com; Max-Age=31536000; SameSite=Lax; Secure`) → `IndexedDB` (`esmb_push_idb`, compartida con `sw.js`) → `localStorage` → generación nueva (`dev_<uuid>`), replicando el valor resultante en los 3 almacenes.
2. **Aceptar Notificaciones = Firmar Contrato Push:**
   - Al hacer clic en activar notificaciones, el cliente solicita permiso (`Notification.requestPermission()`), firma la suscripción criptográfica `PushManager.subscribe({ userVisibleOnly: true, applicationServerKey: VITE_VAPID_PUBLIC_KEY })` (respaldada nativamente por Google FCM en Chrome/Android/Edge, Apple APNs en Safari iOS PWA/macOS y Mozilla Autopush en Firefox) y registra el contrato en `POST /push/v1/contracts/sign`.
   - El backend calcula `endpoint_hash = sha256(push_endpoint)`. Si ese `endpoint_hash` ya existía bajo un `device_id` anterior, **fusiona automáticamente** historial de cuadras, favoritos, buzón y cola bajo el `canonical_device_id` existente y devuelve ese `canonical_device_id` al cliente para sincronizar Cookie/`IndexedDB`/`localStorage`.
   - La tabla `device_push_contracts` incluye `channel_type` (`web_push_vapid` | `fcm_native` | `apns_native`) para enchufar futuras apps móviles nativas sin rediseño.
3. **Frontera estricta de la Cola Push:**
   - **Únicamente** los dispositivos con un contrato Push activo (`status = 'active'` y credenciales VAPID/nativas válidas) entran en las colas de despacho Push.
   - Los visitantes anónimos sin contrato Push continúan registrando analíticas normales (`user_activity_events`) sin crear trabajos en la cola Push.

### 1.2 Tracking de Ubicación Programable (`3 min` por defecto)
1. Se reemplaza `navigator.geolocation.watchPosition` continuo por un **Scheduler de Posición Programable** basado en `getCurrentPosition`:
   - **Intervalo por defecto:** **`3 minutos`** (`180 s`), almacenado en `push_engine_settings.gps_interval_minutes` (editable globalmente en `/admin` entre `1` y `60` min) y con selector de preferencia local opcional en el frontend del cliente (respetando un piso mínimo de `1 min`).
   - Al abrir o retomar la pestaña/PWA (`visibilitychange` → `visible`), si ya transcurrieron `>= gps_interval_minutes` desde el último reporte, ejecuta un ping inmediato a `POST /push/v1/location/ping`.
   - En cada ping: PostGIS identifica la cuadra (`geo_blocks`), sector y zona, actualiza la última posición del dispositivo en `push_devices`, busca ofertas activas aprobadas en esa cuadra / radio configurado (`<= 500 m`) que ese `canonical_device_id` **nunca haya recibido ni tenga en cola**, y las encola respetando prioridades y cuotas.

### 1.3 Favoritos del Cliente
1. Al marcar/desmarcar comercios como favoritos (`♥`) en el frontend, además de persistir en Zustand/`localStorage`, si el dispositivo tiene contrato Push sincroniza inmediatamente la tabla relacional `device_favorites` (`PUT /push/v1/devices/:deviceId/favorites`).
2. Al aprobarse o publicarse una oferta activa (`moderation_status = 'approved'`), `services/push-engine/` detecta:
   - **Prioridad 1 (`priority = 10`, inmediata):** Todos los dispositivos con contrato Push que tengan ese `business_id` en `device_favorites` (sin importar en qué cuadra estén físicamente en ese instante).
   - **Prioridad 2 (`priority = 5`):** Todos los dispositivos con contrato Push cuya última cuadra o historial reciente (`<= 30 días`) coincida con la cuadra/radio de la oferta y no hayan recibido esa `offer_id`.

### 1.4 Arquitectura de Colas en 2 Niveles (Zona → Dispositivo) y Cuotas Anti-Saturación
1. **Nivel 1 — Cola por Zona (`zone-dispatch` agrupada por `zone_id` / `sector_slug` en BullMQ):**
   - Regula el ritmo de entrada y tasa de salida por zona (rate-limit por zona, ej. máx. `30` envíos/min por zona) para impedir colapsos cuando se aprueban múltiples ofertas masivas en un sector.
   - Permite pausar/reanudar/procesar una zona o sector específico desde `/admin` sin detener otras zonas.
2. **Nivel 2 — Cola por Dispositivo (`device-dispatch` en BullMQ + `push_delivery_queue` en PostgreSQL):**
   - Garantiza entrega ordenada por prioridad (`favorite_business` > `block_visit` > `sector_campaign`) y **cero duplicados** mediante `UNIQUE (canonical_device_id, offer_id)` cuando `offer_id IS NOT NULL`.
   - **Reglas anti-saturación (hora Venezuela `America/Caracas`, `UTC-4`, editables en `push_engine_settings`):**
     - **Tope por comercio:** Máximo **`2` notificaciones diarias por mismo `business_id`** hacia un mismo dispositivo, con **espaciado mínimo de `4 horas`** entre ellas.
     - **Tope global por dispositivo:** Máximo **`6` notificaciones promocionales diarias totales** por dispositivo (configurable en `/admin`). Cualquier notificación adicional se mantiene en la cola personal del dispositivo en estado `deferred_daily_cap` programada para el siguiente día hábil (`07:30 VET`).
     - **Horario silencioso:** **`21:00` a `07:30` `America/Caracas` (`UTC-4`)** configurable en `/admin`. Lo que entra en ese horario pasa a `deferred_quiet_hours` y se libera automáticamente a las `07:30 VET`.
     - **Override manual Admin:** Los envíos manuales o reenvíos desde `/admin` pueden marcar `force: true` para saltar el horario silencioso/cuotas cuando el operador lo solicite explícitamente.
   - **Auto-saneamiento:** Ante respuesta HTTP `404` o `410` del proveedor Push (Google/Apple/Mozilla), el contrato se marca automáticamente `status = 'expired'` y las entregas pendientes de ese contrato pasan a `expired`.

### 1.5 Entrega Dual (Push Nativo SO Siempre + WebSocket + Buzón "No Vistas")
1. **Toda notificación despachada** se persiste primero en `device_notifications` con un `notification_id` (UUID), estado `sent` y `read_at = NULL`.
2. **App cerrada o en segundo plano:**
   - Llega el **Web Push VAPID** al Service Worker (`public/sw.js`).
   - `sw.js` muestra la notificación nativa del SO (`showNotification`), actualiza el badge del ícono PWA (`navigator.setAppBadge`) y ejecuta un `fetch` keepalive a `POST /push/v1/ack/received` para marcar `received_at` y `status = 'received'`.
   - Al abrir la app posteriormente, el cliente hidrata `GET /push/v1/devices/:deviceId/inbox` (y conecta el WebSocket), mostrando todas las notificaciones con `read_at IS NULL` como **no vistas** en la campanita.
3. **App abierta en primer plano:**
   - Se mantiene conexión **WebSocket activa** (`wss://api.esmasbarato.com/push/v1/ws?device_id=...`).
   - **SIEMPRE se dispara también el Web Push nativo del SO** (para garantizar sonido/vibración del dispositivo) **Y** simultáneamente se emite el evento `notification.new` por WebSocket.
   - El frontend muestra una alerta flotante interactiva in-app, incrementa la campanita y **deduplica por `notification_id`** (evitando duplicados entre el evento WebSocket y `postMessage` del Service Worker).
   - Al hacer clic en una notificación (desde el SO o desde la campanita), se marca `read_at` y `clicked_at` vía `POST /push/v1/ack/read` y se actualiza el badge PWA.

---

## 2. Esquema de Base de Datos y Contratos de Datos

### 2.1 Migración SQL (`supabase/migrations/YYYYMMDDHHMMSS_push_engine_canonical_queues_and_inbox.sql`)
1. **`public.push_engine_settings`** (singleton `id = 'default'`):
   - `gps_interval_minutes integer NOT NULL DEFAULT 3 CHECK (gps_interval_minutes BETWEEN 1 AND 60)`
   - `max_daily_per_business integer NOT NULL DEFAULT 2 CHECK (max_daily_per_business BETWEEN 1 AND 10)`
   - `business_cooldown_hours integer NOT NULL DEFAULT 4 CHECK (business_cooldown_hours BETWEEN 1 AND 24)`
   - `max_daily_global_per_device integer NOT NULL DEFAULT 6 CHECK (max_daily_global_per_device BETWEEN 1 AND 50)`
   - `quiet_hours_enabled boolean NOT NULL DEFAULT true`
   - `quiet_start_hour smallint NOT NULL DEFAULT 21` / `quiet_start_minute smallint NOT NULL DEFAULT 0`
   - `quiet_end_hour smallint NOT NULL DEFAULT 7` / `quiet_end_minute smallint NOT NULL DEFAULT 30`
   - `default_radius_m integer NOT NULL DEFAULT 500`
   - `zone_rate_limit_per_min integer NOT NULL DEFAULT 30`
   - `updated_at timestamptz NOT NULL DEFAULT now()`
2. **`public.push_devices`** (entidad canónica única por dispositivo):
   - `id text PRIMARY KEY` (`dev_<uuid>`)
   - `subscriber_role text NOT NULL DEFAULT 'visitor' CHECK (subscriber_role IN ('visitor', 'merchant', 'admin'))`
   - `merchant_business_id uuid NULL REFERENCES public.businesses(id) ON DELETE SET NULL`
   - `platform text`, `browser text`, `os_name text`, `device_label text`, `user_agent text`
   - `preferred_zone_id text NULL REFERENCES public.zones(id) ON DELETE SET NULL`
   - `preferred_sector_slug text NULL`
   - `last_zone_id text NULL`, `last_sector_slug text NULL`, `last_block_id uuid NULL REFERENCES public.geo_blocks(id) ON DELETE SET NULL`, `last_block_label text NULL`
   - `last_lat double precision`, `last_lng double precision`, `last_geom geography(Point, 4326)`
   - `last_gps_at timestamptz NULL`, `last_seen_at timestamptz NOT NULL DEFAULT now()`, `is_online boolean NOT NULL DEFAULT false`
   - `gps_interval_override_minutes integer NULL`
   - `device_meta jsonb NOT NULL DEFAULT '{}'::jsonb`, `created_at timestamptz`, `updated_at timestamptz`
   - Índices: GIST en `last_geom`, índice en `(last_zone_id, last_sector_slug, last_block_id)`.
3. **`public.device_push_contracts`** (contrato firmado de mensajería Push):
   - `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
   - `canonical_device_id text NOT NULL REFERENCES public.push_devices(id) ON DELETE CASCADE`
   - `channel_type text NOT NULL DEFAULT 'web_push_vapid' CHECK (channel_type IN ('web_push_vapid', 'fcm_native', 'apns_native'))`
   - `origin text NOT NULL` (ej. `https://encatia.esmasbarato.com`)
   - `endpoint text NOT NULL`
   - `endpoint_hash text NOT NULL UNIQUE` (SHA-256 — clave de deduplicación/fusión)
   - `p256dh text NULL`, `auth text NULL`, `native_token text NULL`
   - `status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked'))`
   - `signed_at timestamptz NOT NULL DEFAULT now()`, `last_success_at timestamptz NULL`, `last_error text NULL`, `updated_at timestamptz NOT NULL DEFAULT now()`
4. **`public.device_favorites`** (relación normalizada de comercios favoritos por dispositivo):
   - `canonical_device_id text NOT NULL REFERENCES public.push_devices(id) ON DELETE CASCADE`
   - `business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE`
   - `created_at timestamptz NOT NULL DEFAULT now()`
   - `PRIMARY KEY (canonical_device_id, business_id)` + índice en `(business_id)` para fan-out instantáneo.
5. **`public.push_zone_queue_state`** (control de pausa/reanudación y métricas por zona/sector):
   - `zone_id text PRIMARY KEY REFERENCES public.zones(id) ON DELETE CASCADE`
   - `is_paused boolean NOT NULL DEFAULT false`, `rate_limit_per_min integer NOT NULL DEFAULT 30`, `updated_at timestamptz NOT NULL DEFAULT now()`
6. **`public.push_delivery_queue`** (cola persistente en tránsito por Zona y por Dispositivo):
   - `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
   - `canonical_device_id text NOT NULL REFERENCES public.push_devices(id) ON DELETE CASCADE`
   - `contract_id uuid NULL REFERENCES public.device_push_contracts(id) ON DELETE SET NULL`
   - `zone_id text NOT NULL`, `sector_slug text NULL`, `block_id uuid NULL`, `block_label text NULL`
   - `business_id uuid NULL REFERENCES public.businesses(id) ON DELETE SET NULL`
   - `offer_id uuid NULL REFERENCES public.offers(id) ON DELETE CASCADE`
   - `source text NOT NULL CHECK (source IN ('favorite_business', 'block_visit', 'offer_approved', 'sector_manual', 'device_manual', 'resend'))`
   - `priority smallint NOT NULL DEFAULT 5` (`10` = manual/favorito, `5` = cuadra, `3` = sector)
   - `title text NOT NULL`, `body text NOT NULL`, `target_url text NOT NULL DEFAULT '/'`, `icon_url text NULL`
   - `status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'deferred_quiet_hours', 'deferred_business_cap', 'deferred_business_cooldown', 'deferred_daily_cap', 'sent', 'received', 'read', 'failed', 'expired', 'cancelled'))`
   - `reason text NULL`, `scheduled_after timestamptz NOT NULL DEFAULT now()`, `attempts integer NOT NULL DEFAULT 0`, `last_error text NULL`, `force_override boolean NOT NULL DEFAULT false`
   - `sent_at timestamptz NULL`, `received_at timestamptz NULL`, `read_at timestamptz NULL`, `clicked_at timestamptz NULL`, `created_at timestamptz NOT NULL DEFAULT now()`, `updated_at timestamptz NOT NULL DEFAULT now()`
   - Índice único parcial: `UNIQUE (canonical_device_id, offer_id) WHERE offer_id IS NOT NULL AND source NOT IN ('resend', 'device_manual')`.
   - Índices compuestos por `(zone_id, sector_slug, status, scheduled_after)`, `(canonical_device_id, status, priority DESC, created_at ASC)`, `(business_id, canonical_device_id, sent_at DESC)`.
7. **`public.device_notifications`** (buzón persistente del usuario para estado "no vistas"):
   - `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
   - `queue_id uuid NULL REFERENCES public.push_delivery_queue(id) ON DELETE SET NULL`
   - `canonical_device_id text NOT NULL REFERENCES public.push_devices(id) ON DELETE CASCADE`
   - `business_id uuid NULL`, `offer_id uuid NULL`, `zone_id text NULL`, `sector_slug text NULL`, `block_label text NULL`
   - `source text NOT NULL`, `title text NOT NULL`, `body text NOT NULL`, `target_url text NOT NULL DEFAULT '/'`
   - `delivery_status text NOT NULL DEFAULT 'sent' CHECK (delivery_status IN ('sent', 'received', 'failed'))`
   - `is_read boolean NOT NULL DEFAULT false`, `received_at timestamptz NULL`, `read_at timestamptz NULL`, `clicked_at timestamptz NULL`, `created_at timestamptz NOT NULL DEFAULT now()`
   - Índice: `(canonical_device_id, is_read, created_at DESC)`.
8. **Saneamiento inicial en migración:**
   - Migrar las suscripciones activas reales con `push_endpoint IS NOT NULL` desde `notification_subscriptions` hacia `push_devices` + `device_push_contracts` + `device_favorites`.
   - Limpiar las filas fantasma `Solo In-App` sin contrato Push de `block_offer_delivery_queue`.
   - RLS habilitado en todas las tablas nuevas (`is_encatia_admin()` para administración; acceso de dispositivos vía `services/push-engine/` y RPCs `SECURITY DEFINER` acotados a `canonical_device_id`).

### 2.2 Interfaces TypeScript Compartidas (`src/domain/push-types.ts` y `services/push-engine/src/types.ts`)
- `PushEngineSettings`, `PushDeviceSummary`, `PushContractPayload`, `LocationPingRequest`, `LocationPingResponse`, `PushQueueItem`, `ZoneQueueStatusSummary`, `DeviceInboxNotification`, `PushMonitorSnapshot`, `PushWsServerEvent` (`notification.new` | `notification.read` | `monitor.queue_updated` | `monitor.device_presence` | `pong`).

---

## 3. Contratos API y WebSockets (`services/push-engine/`)

Expuesto en `https://api.esmasbarato.com/push/v1/*` y `wss://api.esmasbarato.com/push/v1/ws` (con `proxy_http_version 1.1`, `Upgrade`, `Connection "upgrade"` en `infra/esmasbarato-vps/nginx/default.conf`).

### Endpoints Públicos de Dispositivo
| Método / Ruta | Propósito |
|---|---|
| `GET /push/v1/config` | Devuelve `gps_interval_minutes`, `default_radius_m` y `vapid_public_key` para configurar el front en vivo. |
| `POST /push/v1/contracts/sign` | Firma/renueva contrato Push (`device_id`, `origin`, `subscription{endpoint,keys}`, `favorites`, `meta`). Deduplica por `endpoint_hash` y retorna `{ canonical_device_id, merged_from?, contract_id, unread_count }`. |
| `POST /push/v1/location/ping` | Recibe `{ device_id, latitude, longitude, accuracy_m?, source }`. Resuelve cuadra/sector PostGIS, evalúa ofertas activas no recibidas en esa cuadra/radio y encola en `zone-dispatch` → `device-dispatch`. |
| `PUT /push/v1/devices/:deviceId/favorites` | Sincroniza la lista de `business_ids` favoritos del dispositivo en `device_favorites`. |
| `GET /push/v1/devices/:deviceId/inbox` | Retorna las notificaciones del buzón del dispositivo (`unread_count`, lista ordenada por fecha) para sincronizar "no vistas" al abrir la app. |
| `POST /push/v1/ack/received` | Invocado desde `sw.js` al recibir un Push (`{ notification_id, queue_id, device_id }`) → marca `received_at` y `status = 'received'`. |
| `POST /push/v1/ack/read` | Marca una o todas las notificaciones como leídas/clicadas (`{ device_id, notification_ids?, mark_all?, clicked? }`). |
| `WS /push/v1/ws?device_id=...&role=client\|admin&token=...` | Canal bidireccional en tiempo real: entrega `notification.new` al cliente con la app abierta, rastrea presencia `is_online` y transmite actualizaciones en vivo de colas al monitor de `/admin`. |

### Endpoints Administrativos (JWT Admin válido obligatorio)
| Método / Ruta | Propósito |
|---|---|
| `POST /push/v1/events/offer-approved` | Disparado automáticamente al aprobar una oferta: encola prioridad alta (`10`) para todos los dispositivos con el comercio en Favoritos + prioridad normal (`5`) para dispositivos con contrato que visitaron la cuadra/radio. |
| `GET /push/v1/admin/monitor` | Snapshot completo: KPIs, colas en tránsito agrupadas por Zona/Sector, listado de dispositivos con contrato, conteos `queued/deferred/sent/received/read/failed`. |
| `GET /push/v1/admin/devices` & `GET /push/v1/admin/devices/:deviceId/history` | Listado paginado/filtrable de dispositivos y detalle de su cola personal, favoritos e historial completo. |
| `GET /push/v1/admin/queue` | Listado paginado/filtrable (`status`, `zone_id`, `sector_slug`, `device_id`, `business_id`, búsqueda) del registro completo de notificaciones. |
| `POST /push/v1/admin/send/sector` | Envío manual dirigido a dispositivos con contrato en una Zona / Sector / Cuadra específica (con `force_override` opcional). |
| `POST /push/v1/admin/send/device` | Envío manual directo o prueba a un `canonical_device_id` específico (salta cuotas si `force_override = true`). |
| `POST /push/v1/admin/queue/:queueId/resend` | Reenvía inmediatamente una notificación existente (`failed`, `deferred_*`, `sent` o `received`) generando trazabilidad clara. |
| `POST /push/v1/admin/zones/:zoneId/queue-control` | Acciones `pause`, `resume`, `drain_now` sobre la cola de una zona específica. |
| `PUT /push/v1/admin/settings` | Actualiza en vivo `push_engine_settings` (`gps_interval_minutes`, topes diarios, espaciado, horario silencioso) y propaga el cambio por WebSocket. |

---

## 4. Interfaces de Usuario y Estado Frontend

### 4.1 Experiencia del Cliente (`src/domain/device-identity.ts`, `src/domain/push-client.ts`, `public/sw.js`, `AppShell.tsx`, `RadarBanner.tsx`)
1. **Unificador de Identidad (`device-identity.ts`):** Sincroniza Cookie raíz `.esmasbarato.com` + `IndexedDB` + `localStorage`. Si `contracts/sign` devuelve un `canonical_device_id` fusionado, actualiza los 3 almacenes sin perder favoritos ni sesión.
2. **Activación 1-Clic ("Firmar Contrato Push"):** Al aceptar notificaciones en la campana o en *Recibir ofertas de la cuadra*, firma VAPID automáticamente, registra contrato en `push-engine`, sincroniza favoritos y abre el WebSocket.
3. **Scheduler GPS cada `3 min` (programable en front):**
   - Sustituye `watchPosition` continuo en `RadarBanner.tsx` por un temporizador configurable (default desde `GET /push/v1/config` = `3 min`, con selector amigable en la tarjeta del radar para que el usuario elija p. ej. `3 min / 5 min / 10 min / 15 min`).
   - Muestra próxima actualización GPS y cuadra detectada.
4. **WebSocket + Campanita Persistente + Alerta Flotante In-App:**
   - Hook `usePushRealtime()` montado en `AppShell.tsx`: hidrata buzón no visto desde `GET /push/v1/devices/:deviceId/inbox`, mantiene WebSocket con reconexión automática, escucha `BroadcastChannel('esmb-push')` desde `sw.js`, deduplica por `notification_id`, muestra un **Toast interactivo flotante** en pantalla cuando llega un aviso nuevo y actualiza `navigator.setAppBadge(unreadCount)`.
   - Al abrir la campanita o tocar un aviso, marca `read` en BD y actualiza el contador al instante.

### 4.2 Centro de Monitoreo Push en `/admin` (`src/features/admin/PushMonitoringCenter.tsx`)
Construido 100% con **Tailwind CSS tokens semánticos**, **TanStack Query**, **`react-hook-form` + `zod`**, y **`DataTable` (`@tanstack/react-table` con paginación, filtros y menú vertical de 3 puntos)**, actualizado en vivo vía WebSocket Admin:
1. **Cabecera + KPIs en vivo:** Contratos Push Activos, Online (WebSocket), En Cola / Diferidos, Enviadas / Recibidas (ACK real) / Vistas, Fallidas / Expiradas, + botón **Probar Push en este dispositivo**.
2. **Pestaña 1 — Colas en Tránsito (por Zona y Sector):**
   - Tarjetas vivas por Zona/Sector mostrando en tránsito (`queued`, `processing`, `deferred_*`), botón **Pausar / Reanudar** y **Procesar ahora**.
   - Formulario validado (`react-hook-form` + `zod`) para **Envío Manual por Zona / Sector / Cuadra** con vista previa de dispositivos elegibles con contrato.
3. **Pestaña 2 — Por Dispositivo:**
   - `DataTable` de dispositivos canónicos con contrato: indicador online/offline (WebSocket), plataforma/navegador, última cuadra y hace cuántos min reportó GPS, cantidad de favoritos, pendientes en su cola personal, última entrega, y menú 3 puntos (**Enviar manual**, **Ver cola e historial**, **Enviar prueba**).
4. **Pestaña 3 — Registro Completo (Enviadas / Recibidas / En Cola / Fallidas):**
   - `DataTable` con barra superior de filtros (`estado`, `zona`, `sector`, `origen: favorito/cuadra/manual`, buscador por dispositivo/comercio) mostrando trazabilidad `En cola → Enviada → Recibida (ACK) → Vista`, motivo de diferimiento/error y menú 3 puntos (**Reenviar ahora**, **Cancelar**).
5. **Pestaña 4 — Configuración del Motor:**
   - Formulario validado para editar en vivo: intervalo GPS (`3 min` default), máx. notificaciones/día por comercio (`2`), espaciado mínimo por comercio (`4 h`), máx. global/día por dispositivo (`6`), horario silencioso (`21:00–07:30 VET`) y radio default (`500 m`).

---

## 5. Criterios de Aceptación Verificables

1. **Identidad canónica sin duplicados:** Un mismo navegador visitando `esmasbarato.com` y `encatia.esmasbarato.com` conserva el mismo `canonical_device_id`; si firma contrato desde un `localStorage` borrado con el mismo `push_endpoint`, el backend lo fusiona al `canonical_device_id` original sin crear registros duplicados.
2. **Cola limpia:** Solo dispositivos con contrato Push activo entran en `push_delivery_queue`; las visitas anónimas sin Push no generan filas en cola y las filas viejas `Solo In-App` quedan saneadas.
3. **GPS programable cada 3 min:** El cliente no usa `watchPosition` continuo; envía pings cada `3 min` (o el valor configurado en `/admin` / front) y recibe ofertas de su cuadra que no haya recibido previamente.
4. **Favoritos con prioridad alta:** Al aprobar una oferta de un comercio marcado como favorito, el dispositivo recibe la notificación con prioridad alta (`source = 'favorite_business'`) aunque no esté físicamente en esa cuadra.
5. **Colas 2 niveles y cuotas exactas:** Se respeta máx. `2/día` por comercio (espaciado `>= 4 h`), tope global `6/día` por dispositivo y horario silencioso `21:00–07:30 VET`, difiriendo excedentes en la cola del dispositivo sin perderlos.
6. **Push abierto/cerrado + "No vistas" + ACK real:** Con la app cerrada llega notificación SO vía `sw.js`, registra ACK `received` en BD y al abrir la app aparece como **no vista** en la campanita; con la app abierta llega por WebSocket + notificación SO + alerta in-app sin duplicar en la campanita.
7. **Centro de Monitoreo en vivo:** `/admin` muestra colas en tránsito por zona/sector, vista por dispositivo, registro filtrable con **Reenviar** y **Envío manual por sector o dispositivo**, y configuración en vivo.
8. **Compuerta QA en verde:** `oxlint src functions`, `tsc --noEmit` (frontend + `services/push-engine`), `vitest run` (incluyendo tests unitarios de identidad canónica, cuotas 2/comercio + 6/global, horario Caracas y deduplicación de buzón) y `npm run build` sin errores, más actualización de `docker-compose.yml`, `nginx/default.conf`, `.brain/`, `CHANGELOG.md` y Obsidian.
