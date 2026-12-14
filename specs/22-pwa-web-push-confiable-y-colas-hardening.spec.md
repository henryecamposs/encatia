# Spec 22 — Notificaciones Web Push PWA Confiables (Navegador Abierto o Cerrado), Hardening de Colas y Despliegue Único `push-engine`

> **Fecha y hora:** `2026-12-14 15:28:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Proyecto:** `enCatia` / Hub Nacional `esmasbarato.com`  
> **Alcance:** Exclusivamente **Web / PWA** (PC Windows/macOS y Móvil Android/iOS PWA), sin app nativa Android por el momento.  
> **Estado:** Aprobado, implementado y desplegado en producción (`2026-12-14 15:43 -04:00`).

---

## 1. Reglas de Negocio

### 1.1 Activación 1-Clic Real ("Solo dar clic en aceptar y recibir notificaciones")
1. Al pulsar activar notificaciones, el cliente:
   - Garantiza registro inmediato del Service Worker (`ensureServiceWorkerReady(8000)` en `src/sw-register.ts`).
   - Obtiene la llave pública VAPID directamente desde `GET /push/v1/config` (fallback a `VITE_VAPID_PUBLIC_KEY`).
   - Compara `subscription.options.applicationServerKey` byte a byte con la clave VAPID vigente; si cambió, ejecuta `unsubscribe()` y re-suscribe limpiamente.
   - Firma contrato en `POST /push/v1/contracts/sign` devolviendo `{ canonical_device_id, contract_id }`.
2. **Cero falsos positivos:** No se marca activado si no se obtuvo `contract_id` real; ante fallo muestra motivo accionable (permiso denegado, iOS fuera de modo PWA standalone, SW no listo o servidor inalcanzable).
3. **Revocación real:** El botón *Pausar* ejecuta `unsubscribe()` y `POST /push/v1/contracts/revoke`.
4. **Auto-renovación en `public/sw.js`:** Listener `pushsubscriptionchange` lee `canonical_device_id` desde `IndexedDB` (`esmb_push_idb`) y re-firma contrato automáticamente.

### 1.2 Entrega Confiable con Navegador Abierto o Cerrado
- Despacho Web Push con `{ TTL: 86400, urgency: 'high' }` y **fan-out a todos los contratos activos** del `canonical_device_id` (multi-subdominio/navegador), marcando `expired` individualmente solo endpoints `404`/`410`.
- `public/sw.js` resuelve URLs absolutas en `notificationclick`, agrega vibración y envía `ACK` (`POST /push/v1/ack/received`).

### 1.3 Audiencia al Aprobar Ofertas (3 Niveles)
`POST /push/v1/events/offer-approved` (autenticado con JWT Admin):
- **P10 (`favorite_business`):** Favoritos del comercio.
- **P5 (`offer_approved`):** Cuadra / radio `500m` / historial `30 días`.
- **P3 (`zone_subscriber`):** Suscriptores activos de la zona (`COALESCE(last_zone_id, preferred_zone_id) = offer.zone_id`) que solo dieron clic en aceptar sin GPS ni favoritos, respetando cuotas anti-spam (`2/día` comercio, `4h`, `6/día` global, `21:00–07:30 VET`).

### 1.4 Hardening de Colas y Motor Único
- `services/geo-scanner/orchestrator` apaga el worker Push legacy por defecto (`ENABLE_LEGACY_PUSH_WORKER=false`).
- `services/push-engine/src/queues.ts`: recuperación de filas colgadas en `processing` (`> 5 min`), reclamo atómico `FOR UPDATE SKIP LOCKED`, `jobId` determinístico (`zone_<id>` / `dev_<id>`) y backoff exponencial (`attempts: 3`) para fallos transitorios `5xx`/red.

---

## 2. Migración SQL y Endpoints
- Migración `supabase/migrations/20261214153246_push_zone_subscriber_source.sql` (`source = 'zone_subscriber'` + índice parcial `idx_push_delivery_queue_sweeper_due`).
- `GET /health`, `GET /push/v1/config` y `GET /push/v1/admin/monitor` exponen `vapid_configured: boolean`.
- `POST /push/v1/contracts/revoke` revoca contratos activos del dispositivo.

---

## 3. Verificación y Despliegue
- Compuerta QA en verde (`oxlint`, `tsc`, `vitest` 23/93, `npm run build`).
- Despliegue vivo en VPS Linveo (`esmasbarato-postgis`, `esmasbarato-push-engine`, `esmasbarato-orchestrator`, `esmasbarato-gateway`) y frontend en Cloudflare Pages (`origin main`).
