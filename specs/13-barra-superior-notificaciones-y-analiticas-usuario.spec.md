# Spec 13: Acciones Superiores (Compartir y Favorito del Sitio), Suscripción a Notificaciones y Arquitectura de Analíticas de Usuario

**Fecha y hora:** 2026-12-03 09:36:00-04:00 (`America/Caracas`, `UTC-4`)

## 1. Reglas de Negocio
1. **Barra Superior — Compartir Sitio y Me Gusta / Agregar Sitio a Favoritos:**
   - El botón `Compartir sitio` se retira de la barra inferior `Filtros rápidos:` y se ubica en la barra superior de categorías (`HomePage.tsx`), alineado a la derecha junto con un nuevo botón de icono **Me gusta / Agregar sitio web a favoritos** (`Heart`).
   - Al pulsar **Me gusta / Favorito del sitio**, se persiste el estado en `localStorage` (`encatia_site_favorited_v1`) y en el store global, se invoca el prompt nativo PWA (`beforeinstallprompt`) si el navegador lo soporta (o aviso de confirmación para fijar en el navegador) y se registra el evento analítico `site_favorited`.
2. **Menú de Notificaciones y Apertura Automática al Iniciar:**
   - En el menú desplegable de la campana de notificaciones (`AppShell.tsx`) se incorpora la tarjeta **Recibir notificaciones de este sitio** con botón directo **Activar notificaciones**.
   - Al iniciar el sitio (cuando el modal de zonas no esté abierto), si el usuario **no** tiene activadas las notificaciones (`!notificationsOptIn` o permiso del navegador distinto de `granted`) y no lo ha descartado en la sesión actual, se despliega automáticamente el menú de notificaciones invitando a activarlas.
   - Al activar notificaciones, se solicita permiso al navegador (`Notification.requestPermission()`), se persiste el opt-in localmente y en PostgreSQL (`public.notification_subscriptions`), se envía una notificación de bienvenida y se registra `notifications_enabled`.
3. **Estructura Integral de Analíticas de Operaciones del Usuario (`user_activity_events`):**
   - Toda operación relevante del usuario queda estructurada en un perfil local (`encatia_user_analytics_v1`: locales vistos, filtros aplicados, búsquedas recientes, historial de acciones) y se sincroniza en lotes asíncronos (`batch` con debounce de `1.5s` y `visibilitychange`) hacia PostgreSQL (`public.user_activity_events`).
   - Eventos registrados automáticamente:
     - `business_viewed`: locales visitados en ficha de detalle (`id`, `slug`, `name`, `category`, `sector`, `zone_id`).
     - `filter_applied` / `filter_cleared`: cada categoría, sector, punto de referencia, medio de pago o filtro rápido aplicado o limpiado, con `filters_snapshot` completo.
     - `search_performed`: consultas de texto (con debounce de `700ms` y cantidad de resultados).
     - `site_shared`, `site_favorited`, `business_favorited`, `offer_favorited`, `coupon_revealed`, `zone_selected`, `whatsapp_clicked`, `chat_started`, `notifications_enabled`, `notifications_dismissed`.

## 2. Contratos de Datos (TypeScript)
- `UserActivityEventType`: `'page_view' | 'zone_selected' | 'business_viewed' | 'offer_viewed' | 'coupon_revealed' | 'filter_applied' | 'filter_cleared' | 'search_performed' | 'site_shared' | 'site_favorited' | 'publication_shared' | 'business_liked' | 'business_favorited' | 'offer_favorited' | 'whatsapp_clicked' | 'chat_started' | 'review_submitted' | 'notifications_enabled' | 'notifications_dismissed'`
- `UserActivityEventInput`: `{ id?: string; device_id: string; session_id: string; user_role: string; event_type: UserActivityEventType; state_id?: string | null; zone_id?: string | null; sector_slug?: string | null; business_id?: string | null; offer_id?: string | null; anchor_id?: string | null; search_query?: string | null; filters_snapshot?: Record<string, unknown>; metadata?: Record<string, unknown>; created_at?: string }`
- `NotificationSubscriptionInput`: `{ device_id: string; opted_in: boolean; permission_state: 'default' | 'granted' | 'denied' | 'unsupported'; preferred_zone_id?: string | null; device_meta?: Record<string, unknown> }`
- `UserAnalyticsSummary`: resumen agregado de eventos, dispositivos únicos, locales más vistos, filtros más usados, búsquedas frecuentes y suscripciones a notificaciones.

## 3. Contratos de Base de Datos / RPCs (PostgreSQL)
- Tabla `public.user_activity_events` con índices por `created_at`, `(zone_id, event_type, created_at DESC)`, `business_id`, `device_id` y GIN sobre `filters_snapshot`.
- Tabla `public.notification_subscriptions` con PK `device_id`.
- RPC `public.log_user_activity_batch_rpc(p_events jsonb) RETURNS jsonb` (`SECURITY DEFINER`).
- RPC `public.upsert_notification_subscription_rpc(p_payload jsonb) RETURNS jsonb` (`SECURITY DEFINER`).
- RPC `public.get_user_analytics_summary_rpc(p_zone_id text DEFAULT NULL, p_days integer DEFAULT 30) RETURNS jsonb` (`SECURITY DEFINER`).

## 4. Criterios de Aceptación
- Botones **Compartir sitio** y **Me gusta (agregar sitio a favoritos)** visibles en la barra superior derecha de categorías en `HomePage.tsx` (y accesibles en el encabezado del menú en `AppShell.tsx`).
- Menú de notificaciones muestra la tarjeta de activación de notificaciones y se despliega automáticamente al iniciar si el usuario aún no recibe notificaciones.
- Al ver un local, aplicar/limpiar filtros, buscar, compartir, marcar favorito o activar notificaciones, se persisten los registros en `encatia_user_analytics_v1` y en `public.user_activity_events`.
- `oxlint src`, `tsc --noEmit`, `vitest run` y `npm run build` pasan sin errores.

