# Spec 16 — Web Push VAPID, Radar GPS de Cuadra, Modo QR de Fachada, Billetera Offline de Cupones, Manifest PWA Dinámico y Panel Comerciante Pro

> **Fecha y hora:** `2026-12-06 11:50:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Proyecto:** `enCatia` / Hub Nacional `esmasbarato.com`  
> **Estado:** Borrador SDD para aprobación explícita del usuario (previo al bucle de implementación)  
> **Nota de Alcance:** Tarjetas Digitales explícitamente excluidas de esta especificación.

---

## 1. Objetivo

Implementar el paquete integral de retención, proximidad y analítica accionable de `esmasbarato.com` / `enCatia` sobre la infraestructura existente (**VPS Linveo** `PostgreSQL 17 + PostGIS 3.5 + Redis 7 + BullMQ` y **Cloudflare Pages Edge**), habilitando:

1. **Web Push Real vía VAPID (`public/sw.js` + Worker BullMQ/Redis):** Notificaciones nativas que llegan al usuario y al comerciante incluso con el navegador cerrado, manteniendo intacta la Cola WhatsApp PC→Móvil existente (`$0` costo extra).
2. **Radar GPS de Cuadra + Modo QR de Fachada:** Detección espacial exacta de la cuadra (`geo_blocks`, `ST_Contains` en PostGIS) y radio cercano (`250m`) con cooldown de `4h`, más experiencia contextual al escanear Stickers QR en vidrieras (`?src=qr_fachada`).
3. **Billetera Offline de Cupones (`/mi-billetera`) + Manifest PWA Dinámico por Zona:** Guardado local persistente de cupones con código QR de canje y descarga en imagen `PNG` utilizable sin internet, más instalación PWA con nombre e ícono propios del subdominio/zona activo (`functions/manifest.webmanifest.ts`).
4. **Panel Comerciante Pro (`/mi-negocio`):** Origen de visitas (`QR fachada`, `Google/IA`, `Radar`, `Buscador`), leads identificados con botón directo a WhatsApp, respuesta pública del propietario a reseñas (`1.0–5.0 ★`), alertas de vencimiento (`24h` y `2h` antes en `UTC-4`) con renovación en 1 clic y recomendaciones inteligentes basadas en demanda real (`user_activity_events`).

---

## 2. Reglas de Negocio

### 2.1. Web Push Real (VAPID) + Motor BullMQ/Redis (`$0` Costo Extra)
- **RN-01 Suscripción VAPID:** Al aceptar notificaciones en el menú de campana (`AppShell.tsx`) o en el botón *"Avísame de ofertas en mi zona/favoritos"*, el navegador registra `pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })` y envía el objeto `PushSubscription` (`endpoint`, `keys.p256dh`, `keys.auth`) + `preferred_zone_id`, `preferred_sector_slug`, `favorite_business_ids`, `role` (`visitor` | `merchant`) y `merchant_business_id` hacia `upsert_notification_subscription_rpc`.
- **RN-02 Worker de Despacho (`services/geo-scanner/orchestrator` + `web-push`):**
  - Cola BullMQ `push-notifications` respaldada por Redis 7 en Linveo.
  - **Reglas Anti-Fatiga:**
    - Horario silencioso para usuarios B2C: `21:00` a `07:30` hora `America/Caracas (UTC-4)` (se encolan o difieren para las `07:35`, salvo alertas críticas de vencimiento o reseñas al comerciante).
    - Tope máximo de **2 notificaciones push promocionales por día** por `device_id` visitante (las notificaciones de comercios marcados como Favoritos `♥` o cupones por vencer tienen prioridad).
    - Cooldown de **4 horas** por `block_id` para alertas del Radar de Cuadra.
    - Limpieza automática: si el servicio Push (FCM/Apple) devuelve `HTTP 404` o `410 Gone`, la suscripción se marca `is_active = false` automáticamente.
- **RN-03 Eventos Disparadores Automáticos:**
  - *Usuario:* (a) Nueva oferta aprobada en su zona/sector o en un comercio marcado como favorito `♥`; (b) Cupón guardado en su billetera a `4h` de vencer (`UTC-4`); (c) Nuevo comercio verificado en su zona (resumen diario/semanal).
  - *Comerciante:* (a) Nueva reseña recibida en su vitrina; (b) Nuevo lead de cupón descubierto o mensaje de chat; (c) Oferta activa a `24h` y `2h` de vencer (`UTC-4`); (d) Recomendación semanal de demanda local (Lunes `08:30 UTC-4`).

### 2.2. Radar GPS de Cuadra y Modo QR de Fachada
- **RN-04 Radar GPS Activo (`Radar en mi Cuadra`):**
  - Botón accesible en la barra superior de `HomePage.tsx` / `AppShell.tsx`. Al activarlo, utiliza `navigator.geolocation.watchPosition` (`enableHighAccuracy: true`, `maximumAge: 30000`, distancia mínima de actualización `>= 40m`) mientras la pestaña/PWA está abierta.
  - Consulta el RPC PostGIS `get_nearby_block_offers_rpc(p_lat, p_lng, p_radius_m DEFAULT 250)` que resuelve:
    1. La cuadra exacta (`geo_blocks`) que contiene al usuario (`ST_Contains`) o la más cercana en `< 250m`.
    2. El punto de referencia (`geo_anchors`) más cercano en metros reales.
    3. Las ofertas aprobadas vigentes (`UTC-4`) y comercios activos dentro del radio, ordenados por distancia en metros (`distance_m`).
  - Muestra un banner vivo con la cuadra detectada y, si no se ha notificado esa cuadra en las últimas `4h` (`encatia_radar_cooldown_v1`), dispara una notificación local en `sw.js` y registra `radar_block_entered` en `user_activity_events`.
- **RN-05 Modo QR de Fachada (`?src=qr_fachada`):**
  - `StickerQrPrinter.tsx` codifica la URL `/comercio/:slug?src=qr_fachada&block=:blockId` (manteniendo compatibilidad con enlaces previos sin query params).
  - Cuando `BusinessDetailPage.tsx` detecta `src=qr_fachada`:
    1. Registra la métrica con origen `'qr_fachada'` en `business_metric_events` y `user_activity_events`.
    2. Muestra un cintillo contextual superior: *"📍 Estás frente a [Nombre del Comercio] · Mira sus ofertas de hoy y opina"*.
    3. Muestra al pie una sección *"Otras ofertas calientes cerca de esta cuadra"* usando el `block_id` o coordenadas del local.

### 2.3. Billetera Offline de Cupones (`/mi-billetera`) y Manifest PWA Dinámico
- **RN-06 Billetera Offline (`/mi-billetera` + Acceso desde menú y barra):**
  - Al descubrir/revelar un cupón en `CouponRevealModal.tsx` o `BusinessDetailPage.tsx`, además de mostrar el código, se guarda automáticamente en **Mi Billetera** (`encatia_coupon_wallet_v1` en `localStorage` + respaldo en `visitor_leads`).
  - Cada cupón en `/mi-billetera` renderiza:
    - Nombre del comercio, sector, título de la oferta, código legible y **código QR único de canje** (`encatia://cupon/<offer_id>/<device_id>`).
    - Cuenta regresiva en vivo en `America/Caracas (UTC-4)` (`Activa` / `Por vencer` / `Expirada`).
    - Botón **"Guardar en galería (PNG)"** que genera en `<canvas>` una tarjeta cupón de alta legibilidad (`#121417` + `#FF5C33`) descargable para usar sin conexión dentro de cualquier local.
    - Botón **"Ir por WhatsApp"** / **"Ver en mapa"**.
- **RN-07 Manifest PWA Dinámico por Zona (`functions/manifest.webmanifest.ts`):**
  - Intercepta `/manifest.webmanifest` en Cloudflare Edge según el `Host` de la petición:
    - Si es `encatia.esmasbarato.com` → `name: "enCatia · esmasbarato.com"`, `short_name: "enCatia"`, `start_url: "/?utm_source=pwa_home"`.
    - Si es `esmasbarato.com` u otro subdominio registrado en PostgreSQL (`zones`), resuelve dinámicamente el nombre de la zona para que al pulsar **Favorito / Instalar App** en `AppShell.tsx` / `HomePage.tsx`, el teléfono instale la zona con su nombre e identidad propia.

### 2.4. Panel Comerciante Pro (`/mi-negocio`)
- **RN-08 Origen de Visitas y Leads Identificados:**
  - En `/mi-negocio`, la pestaña *Resumen / Analíticas* desglosa las visitas de los últimos `30` días por canal de origen (`QR de fachada`, `Buscador Google / IA`, `Radar de Cuadra`, `Buscador interno`, `Compartido WhatsApp / RRSS`) y lista los leads identificados (`visitor_leads` con nombre/teléfono cuando fueron provistos) con botón 1-clic **"Escribir por WhatsApp"**.
- **RN-09 Respuesta Pública del Propietario a Reseñas:**
  - Nueva sub-sección *"Opiniones y Estrellas"* en `/mi-negocio` listando todas las reseñas de `business_reviews`.
  - El comerciante autenticado por PIN puede escribir o editar una respuesta pública (`merchant_reply`, máx. `400` caracteres) vía RPC `SECURITY DEFINER` `reply_business_review_by_pin_rpc`.
  - La respuesta del propietario se muestra debajo del comentario del cliente en `BusinessDetailPage.tsx`.
- **RN-10 Alertas de Vencimiento y Renovación 1-Clic:**
  - Cada oferta en `/mi-negocio` muestra un semáforo de vigencia (`UTC-4`):
    - Verde: `> 24h` restantes.
    - Ámbar (`⚠️ Vence pronto`): `<= 24h` restantes.
    - Rojo (`Expirada`): fecha pasada.
  - Botón **"Renovar +7 días"** en ofertas por vencer o expiradas que llama a `extend_merchant_offer_by_pin_rpc` (extiende `valid_until` `+7` días desde hoy en `UTC-4` sin re-subir imágenes ni re-llenar el formulario).
- **RN-11 Motor de Recomendaciones de Demanda Local:**
  - RPC `get_merchant_recommendations_rpc(p_business_id)` analiza los últimos `14` días de `user_activity_events` en la misma `zone_id` y `category` / `sector` del comercio y entrega hasta **3 tarjetas accionables** con datos reales:
    1. *Demanda sin cubrir:* Búsquedas o filtros frecuentes en su sector/categoría (ej. `"Cashea"`, `"Delivery"`, término más buscado) vs. ofertas activas del comercio.
    2. *Días/horas pico de la zona:* Día y franja horaria con mayor volumen de eventos `business_viewed` / `coupon_revealed` en esa zona.
    3. *Recordatorio de frescura / vencimiento:* Alerta si lleva `> 10` días sin ofertas activas o tiene una oferta por vencer en `< 24h`, con botón directo **"Crear oferta recomendada"** que pre-rellena `OfferFormModal.tsx`.

---

## 3. Contratos de Datos e Interfaces Compartidas (`src/domain/types.ts`)

```ts
export type TrafficSource =
  | 'qr_fachada'
  | 'google_seo'
  | 'radar_gps'
  | 'internal_search'
  | 'social_share'
  | 'direct';

export interface SavedWalletCoupon {
  id: string; // `${offer_id}:${device_id}`
  offer_id: string;
  business_id: string;
  business_name: string;
  business_slug: string;
  business_whatsapp: string;
  sector_label: string;
  offer_title: string;
  discount_label: string;
  coupon_code: string;
  valid_until: string; // ISO UTC-4
  saved_at: string;
  qr_payload: string;
}

export interface NearbyRadarOffer {
  offer_id: string;
  business_id: string;
  business_name: string;
  business_slug: string;
  category: BusinessCategory;
  sector_label: string;
  offer_title: string;
  discount_label: string;
  valid_until: string;
  distance_m: number;
  block_id?: string | null;
  block_label?: string | null;
  accepts_cashea: boolean;
}

export interface NearbyRadarResult {
  block: { id: string; code: string; label: string } | null;
  nearest_anchor: { name: string; distance_m: number } | null;
  offers: NearbyRadarOffer[];
  checked_at: string;
}

export interface MerchantRecommendation {
  id: string;
  kind: 'demand_gap' | 'peak_window' | 'offer_expiring' | 'inactivity_nudge';
  title: string;
  description: string;
  metric_badge: string;
  suggested_offer_title?: string;
  suggested_tag?: string;
}

export interface MerchantTrafficBreakdown {
  source: TrafficSource;
  label: string;
  count: number;
}
```

---

## 4. Base de Datos, Edge y Worker (`PostgreSQL / PostGIS + Cloudflare Edge + Linveo BullMQ`)

### 4.1. Nueva Migración SQL (`supabase/migrations/YYYYMMDDHHMMSS_push_radar_wallet_merchant_pro.sql`)
1. **Ampliación de `notification_subscriptions`:**
   - Columnas: `push_endpoint TEXT`, `push_p256dh TEXT`, `push_auth TEXT`, `preferred_sector_slug TEXT`, `favorite_business_ids TEXT[] NOT NULL DEFAULT '{}'`, `subscriber_role TEXT NOT NULL DEFAULT 'visitor'` (`'visitor' | 'merchant'`), `merchant_business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL`, `is_active BOOLEAN NOT NULL DEFAULT true`.
   - Nueva tabla `public.push_dispatch_logs` (`id`, `device_id`, `business_id`, `offer_id`, `category`, `title`, `body`, `status` `'sent'|'failed'|'expired'`, `sent_at` `UTC-4`) para respetar el límite de `2` envíos/día por visitante y auditar entregas.
2. **Ampliación de `business_reviews` y `business_metric_events`:**
   - En `business_reviews`: `merchant_reply TEXT`, `merchant_replied_at TIMESTAMPTZ`.
   - En `business_metric_events`: `traffic_source TEXT NOT NULL DEFAULT 'direct'` (indexado por `(business_id, traffic_source, created_at DESC)`).
   - En `user_activity_events`: ampliar `CHECK` de `event_type` añadiendo `'radar_block_entered'`, `'coupon_saved_wallet'`, `'qr_fachada_scanned'`.
3. **Nuevos RPCs `SECURITY DEFINER`:**
   - `get_nearby_block_offers_rpc(p_lat double precision, p_lng double precision, p_radius_m integer DEFAULT 250) RETURNS jsonb` (usa `ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)` y `ST_DWithin` / `ST_Contains`).
   - `reply_business_review_by_pin_rpc(p_business_id uuid, p_phone text, p_pin text, p_review_id uuid, p_reply text) RETURNS jsonb`.
   - `extend_merchant_offer_by_pin_rpc(p_business_id uuid, p_phone text, p_pin text, p_offer_id uuid, p_days integer DEFAULT 7) RETURNS jsonb`.
   - `get_merchant_recommendations_rpc(p_business_id uuid) RETURNS jsonb`.
   - `get_merchant_traffic_breakdown_rpc(p_business_id uuid, p_days integer DEFAULT 30) RETURNS jsonb`.
4. `NOTIFY pgrst, 'reload schema';`.

### 4.2. Worker Web Push en VPS Linveo (`services/geo-scanner/orchestrator/`)
- Dependencia `web-push` + variables `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:ventas@esmasbarato.com`) en `.env` de infraestructura (placeholder en `.env.example`, nunca secretos en Git).
- Nueva cola BullMQ `push-dispatch` + scheduler recurrente cada `15 minutos`:
  - Detecta ofertas aprobadas por vencer en `24h` / `2h` y encola push al comerciante.
  - Detecta ofertas recién aprobadas y encola push segmentado a visitantes de la zona/sector o con el local en favoritos (respetando horario `07:30–21:00 UTC-4` y tope `2/día`).
  - Detecta cupones en `visitor_leads` por vencer en `4h` y notifica al visitante suscrito.
  - Lunes `08:30 UTC-4`: envía resumen/recomendación semanal a comerciantes suscritos.
- Endpoint interno/admin autenticado `POST /scanner/v1/push/trigger` para disparo inmediato al aprobar ofertas o recibir reseñas desde `/admin` o `SupabaseRepository`.

### 4.3. Service Worker & Cloudflare Edge
- **`public/sw.js`:** Añadir listeners `push` (parsea JSON `{ title, body, url, tag, icon }`, invoca `self.registration.showNotification`) y `notificationclick` (enfoca pestaña existente o abre `event.notification.data.url`).
- **`functions/manifest.webmanifest.ts`:** Resuelve subdominio activo en PostgreSQL (`zones`) y devuelve JSON `application/manifest+json` dinámico con nombre/short_name/start_url de la zona.

---

## 5. Componentes UI y Rutas (`src/`)

1. **`src/domain/radar.ts` & `src/domain/coupon-wallet.ts`:** Funciones puras para evaluación de cooldown `4h`, formateo de distancia en metros, generación de payload QR y renderizado Canvas `PNG` del cupón descargable.
2. **`src/features/radar/RadarBanner.tsx`:** Control *"Radar en mi Cuadra"* en barra superior/portada con estado activo/pausado, cuadra detectada, punto de referencia cercano y listado desplegable de ofertas a `< 250m`.
3. **`src/features/wallet/CouponWalletPage.tsx` (Nueva ruta `/mi-billetera` en `App.tsx`):** Billetera offline de cupones guardados con QR de canje, cuenta regresiva `UTC-4`, botón *"Guardar imagen PNG"*, filtro *Vigentes / Expirados* y acceso directo desde `AppShell.tsx` + `CouponRevealModal.tsx`.
4. **`src/features/directory/BusinessDetailPage.tsx` & `StickerQrPrinter.tsx`:**
   - Captura `?src=qr_fachada`, muestra cintillo contextual de visita presencial y bloque de ofertas en la misma cuadra, además de renderizar la respuesta pública del propietario en cada reseña.
5. **`src/features/merchant/MerchantDashboardPage.tsx`:**
   - Tarjeta de **Origen de Visitas (`QR fachada`, `Google/IA`, `Radar`, `Buscador`)** y lista de **Leads Identificados** con acción WhatsApp.
   - Sub-sección **Opiniones & Respuestas** (responder reseñas).
   - Semáforo de vencimiento + botón **Renovar +7 días** en ofertas.
   - Bloque **Recomendaciones de Demanda Local** con botón **Crear oferta recomendada**.

---

## 6. Criterios de Aceptación Verificables

1. Al aprobar notificaciones con VAPID configurado, `pushManager.subscribe` guarda `push_endpoint`, `p256dh` y `auth` en `notification_subscriptions`; `sw.js` recibe evento `push` y abre la URL destino en `notificationclick`.
2. El worker BullMQ respeta la ventana silenciosa `21:00–07:30 UTC-4` para visitantes y el tope de `2` push promocionales diarios por `device_id`.
3. `get_nearby_block_offers_rpc` devuelve la cuadra exacta (`geo_blocks`) y ofertas dentro de `250m` ordenadas por `distance_m`; el Radar respeta el cooldown de `4h` por cuadra.
4. Abrir `/comercio/:slug?src=qr_fachada` registra `traffic_source = 'qr_fachada'` y muestra el cintillo contextual presencial.
5. Descubrir cualquier cupón lo persiste automáticamente en `/mi-billetera` (`encatia_coupon_wallet_v1`), muestra su QR de canje offline y descarga una imagen `PNG` válida.
6. `GET /manifest.webmanifest` en `encatia.esmasbarato.com` responde con `short_name: "enCatia"`.
7. En `/mi-negocio`, el comerciante puede ver el desglose de origen de visitas, responder públicamente a una reseña (`merchant_reply` visible en `/comercio/:slug`), renovar una oferta `+7` días en 1 clic y ver recomendaciones basadas en `user_activity_events`.
8. Compuerta QA completa en verde tras la implementación: `tsc --noEmit`, `oxlint src functions`, `vitest run` y `npm run build`.

