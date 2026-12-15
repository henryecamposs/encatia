# Especificación SDD 24: Canal de Envío Saliente por `botdpanasoft` en enCatia (`*.esmasbarato.com`)

> **Fecha y hora:** 2026-12-14 23:35:00-04:00 (America/Caracas)
> **Estado:** Pendiente de aprobación explícita del usuario
> **Especificación Maestra Relacionada:** [`AIPosts/specs/multi-domain-bots-and-encatia-bridge.spec.md`](file:///C:/Users/DELL/Documents/dPana%20Projects/AIPosts/specs/multi-domain-bots-and-encatia-bridge.spec.md)

---

## 1. Objetivo

Permitir que los administradores y cargadores de datos de **enCatia (`*.esmasbarato.com`)** elijan enviar los mensajes salientes a comercios directamente a través del **Bot dPanaSoft (`botdpanasoft` / WhatsApp Cloud API)** en lugar de abrir `wa.me`, manteniendo trazabilidad en AIPosts bajo la etiqueta de sistema **`EsMasBarato`**, respeto a la ventana de 24h de Meta (plantillas + fallback opcional a `wa.me`) y protección anti-ban.

---

## 2. Reglas de Negocio

1. **Selector Global de Canal de Envío (`outboundDeliveryChannel`):**
   - Dos modos seleccionables con 1 clic:
     - `whatsapp_web`: Comportamiento clásico (`https://wa.me/...` en nueva pestaña).
     - `botdpanasoft`: Envío real vía Cloudflare Pages Function `/api/bot-send` → `botdpanasoft` (`/api/outbound/send`).
   - Persistido en `localStorage` (`encatia_outbound_channel_v1`) dentro de `useAppStore` junto a `adminQueueMode`.
2. **Ubicación del Botón Selector y Botón Rápido por Mensaje:**
   - **Switch global visible** en el encabezado de **MessagingTemplatesPanel** (Cola de Envíos y Plantillas) y en la barra de acciones de **GeoScannerPanel**, mostrando además el contador diario anti-ban (`ej. 12/200 hoy`).
   - **Botón rápido por mensaje** en cada fila de la Cola de Envíos y en el panel activo de despacho para enviar ese mensaje específico vía **Bot dPanaSoft** o **WhatsApp Web** sin cambiar la preferencia global.
3. **Etiquetado Automático y Respuestas del Bot EsMasBarato:**
   - Todo envío vía `/api/bot-send` adjunta `sourceSystem: 'esmasbarato'`, `sourceDomain: window.location.hostname`, `templateKey` y `sourceContext`.
   - `botdpanasoft` crea/actualiza el contacto y la conversación en AIPosts CRM marcados como `source_system = 'esmasbarato'`. Cuando el comercio responda, el **Bot EsMasBarato** atiende la conversación automáticamente.
4. **Manejo Elegante de Ventana 24h de Meta (Fallback Sin Fricción):**
   - Si el contacto tiene ventana de 24h abierta → se envía el texto libre directamente y el ítem de cola se marca `sent`.
   - Si el contacto es nuevo (fuera de 24h) y hay plantilla Meta configurada para `esmasbarato` → se envía la plantilla Meta y el ítem se marca `sent`.
   - Si el contacto es nuevo y aún no hay plantilla Meta configurada → `/api/bot-send` devuelve `META_WINDOW_CLOSED_NEEDS_TEMPLATE` y la UI muestra un aviso claro con botón de **fallback inmediato "Abrir en WhatsApp Web (wa.me)"** sin marcar el envío como completado hasta que salga realmente.
   - Si se alcanza el tope anti-ban diario (`DAILY_RATE_LIMIT_REACHED`) → se bloquea el envío por API y se avisa al operador.
5. **Seguridad:**
   - La clave `BOTDPANASOFT_API_KEY` vive únicamente como variable secreta de Cloudflare Pages en `functions/api/bot-send.ts`, jamás en el bundle `VITE_*` del navegador.

---

## 3. Contratos Técnicos

### 3.1 Cloudflare Pages Function: `functions/api/bot-send.ts`
- `GET /api/bot-send?action=status`: consulta `GET ${BOTDPANASOFT_URL}/api/outbound/status?system=esmasbarato` y devuelve `{ ok, configured, dailySentCount, dailyLimit, hasMetaTemplate, metaTemplateName }`.
- `POST /api/bot-send`:
  - Valida payload mínimo (`recipientPhone`, `text`).
  - Reenvía a `POST ${BOTDPANASOFT_URL}/api/outbound/send` con `Authorization: Bearer ${BOTDPANASOFT_API_KEY}`.
  - Propaga status (`200`, `409`, `429`, `400`, `502`) y JSON estructurado al cliente.

### 3.2 Estado y Hook (`src/store/useAppStore.ts` & `src/features/messaging/useProgrammedMessenger.ts`)
- `useAppStore`:
  - `outboundDeliveryChannel: 'whatsapp_web' | 'botdpanasoft'` (default `'whatsapp_web'` hasta que el admin active el botón `Bot dPanaSoft`).
  - `setOutboundDeliveryChannel(channel)`
- `useProgrammedMessenger`:
  - Nuevo método `sendViaBotDpanaSoft(params)` + integración transparente en `dispatchMessage`, `dispatchOrEnqueueAdminMessage` y `sendQueuedMessageNow` aceptando `deliveryChannelOverride?: 'whatsapp_web' | 'botdpanasoft'`.
  - Al enviar exitosamente por `botdpanasoft`, registra en `outbound_message_logs` con `source_context` anotado (`botdpanasoft:...`) y marca el ítem de cola como `sent`.

### 3.3 Tipos (`src/domain/types.ts`)
- `export type OutboundDeliveryChannel = 'whatsapp_web' | 'botdpanasoft';`
- `BotDpanaSoftSendResult` con `ok`, `deliveryMode`, `code`, `error`, `canFallbackToWaMe`, `dailySentCount`, `dailyLimit`, `conversationId`.

---

## 4. Criterios de Aceptación

1. `npx tsc --noEmit` y `npm run build` en verde en `enCatia`.
2. Switch global visible y accesible en `MessagingTemplatesPanel` y `GeoScannerPanel` alternando entre `WhatsApp Web` y `Bot dPanaSoft`.
3. Botón rápido por ítem en Cola de Envíos permitiendo disparar un mensaje directo vía `Bot dPanaSoft` o `WhatsApp Web`.
4. Proxy `functions/api/bot-send.ts` operativo sin exponer credenciales en frontend.
5. Registro en bitácora y conversación creada en AIPosts CRM bajo sistema `esmasbarato`.
6. Documentación sincronizada en Obsidian `295 - 🎯 enCatia` y `CHANGELOG.md`.
