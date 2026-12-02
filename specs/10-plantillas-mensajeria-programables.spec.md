# Spec 10 — Sistema de Plantillas de Mensajería Programables, Difusión Social y Bitácora de Envíos del Navegador

**Fecha y hora:** 2026-12-02 16:01:00-04:00 (`America/Caracas`, `UTC-4`)  
**Estado:** Completada y verificada en verde (`Fase 5 — Consolidación de Memoria`)  
**Proyecto:** `enCatia` / Hub Nacional `esmasbarato.com`

---

## 1. Auditoría Integral de Mensajería Actual en la Aplicación

Tras inspeccionar todo el código fuente (`src/`, `functions/`, `services/`, `supabase/migrations/`), se identificaron todos los puntos donde la plataforma envía o recibe mensajería por **WhatsApp**, **Email** o **Compartir en Redes** desde el navegador, los cuales actualmente tienen textos fijos (*hardcodeados*) y **no registran bitácora centralizada de intentos de envío**:

| # | Clave de Plantilla (`template_key`) | Dirección | Canal | Ubicación Actual / Nueva en la App | Estado Actual |
|---|---|---|---|---|---|
| 1 | `scanner_prospect_approved` | Sistema/Admin → Comercio | WhatsApp | `GeoScannerPanel.tsx` (al aprobar/publicar pronóstico del escáner hacia el sitio web) + `AdminPage.tsx` | **NUEVO** (antes solo mostraba toast sin disparar mensaje de bienvenida/marketing/AIPOS/referidos) |
| 2 | `scanner_prospect_precontact` | Sistema/Admin → Prospecto | WhatsApp | `GeoScannerPanel.tsx:521` (*Escribir por WhatsApp* antes de migrar) | Texto fijo sin registro |
| 3 | `field_quick_register_welcome` | Sistema/Admin → Comercio | WhatsApp | `QuickFieldRegisterForm.tsx:123` (*Alta rápida en calle: acceso + PIN*) | Texto fijo sin registro |
| 4 | `offer_approved_notify_merchant` | Sistema/Admin → Comercio | WhatsApp | `AdminPage.tsx:388` (al aprobar oferta o activar Boost Flash) | **NUEVO** (aviso en 1 clic al comerciante) |
| 5 | `aipos_lead_admin_followup` | Sistema/Admin → Comercio | WhatsApp | `AdminPage.tsx:509` (*Seguimiento a lead de AIPOS Express*) | Texto fijo sin registro |
| 6 | `merchant_pin_recovery_delivery` | Sistema/Admin → Comercio | WhatsApp | `AdminPage.tsx:288` (*Rotar PIN*) + `MerchantDashboardPage.tsx:241` (*Enviar PIN recuperado a WhatsApp*) | Parcial / texto fijo sin registro |
| 7 | `merchant_pin_recovery_request` | Comercio → Sistema | WhatsApp | `MerchantDashboardPage.tsx` (*Solicitar recuperación/asistencia de clave PIN por WhatsApp*) | **NUEVO** |
| 8 | `merchant_business_created_to_system` | Comercio → Sistema | WhatsApp | `PublishBusinessPage.tsx:462` (*Al crear primera publicación / vitrina en `/publicar`*) | Texto fijo sin registro |
| 9 | `merchant_offer_created_to_system` | Comercio → Sistema | WhatsApp | `OfferFormModal.tsx` (modal post-creación) + `MerchantDashboardPage.tsx:647` (*Avisar nueva publicación/oferta al sistema*) | Parcial en listado; faltaba acción directa al crear |
| 10 | `merchant_vip_boost_request` | Comercio → Sistema | WhatsApp | `MerchantDashboardPage.tsx:560` (*Pedir Plan VIP o Boost Flash*) | Texto fijo sin registro |
| 11 | `visitor_to_business_whatsapp` | Cliente → Comercio | WhatsApp | `BusinessDetailPage.tsx:422` (*Escribir por WhatsApp en ficha verificada*) | Texto fijo (solo contaba métrica simple) |
| 12 | `visitor_to_business_chat_offer` | Cliente → Comercio | WhatsApp | `ChatDrawer.tsx:137` (*Continuar consulta / canjear cupón por WhatsApp*) | Texto fijo (solo contaba métrica simple) |
| 13 | `claim_business_to_support` | Comercio/Dueño → Sistema | WhatsApp | `reputation.ts:226` → `BusinessDetailPage.tsx:162` y `CompactBusinessCard.tsx:38` (*Reclamar comercio*) | Texto fijo sin bitácora completa de mensaje |
| 14 | `aipos_lead_to_sales` | Comercio → Sistema | WhatsApp | `AiposLeadModal.tsx:87` (*Coordinar activación de AIPOS Express*) | Texto fijo sin registro de mensaje saliente |
| 15 | `footer_general_support_whatsapp` | Usuario/Comercio → Sistema | WhatsApp | `reputation.ts:242` → `AiposFooterBanner.tsx:29` (*Soporte oficial*) | Texto fijo sin registro |
| 16 | `footer_sales_email` | Usuario/Comercio → Sistema | Email (`mailto:`) | `AiposFooterBanner.tsx:123` (`ventas@esmasbarato.com` con asunto y cuerpo precargado) | `mailto:` plano sin asunto/plantilla ni registro |
| 17 | `share_site_with_users` | Usuario → Otros Usuarios | WhatsApp / Web Share | `ExploreVenezuelaPage.tsx:236`, `AppShell.tsx` y `HomePage.tsx` (*Compartir el sitio con otros usuarios*) | Texto básico sin plantilla editable ni registro |
| 18 | `share_publication_instagram` | Comercio/Usuario → RRSS | Instagram | `MerchantDashboardPage.tsx` y `BusinessDetailPage.tsx` (*Compartir vitrina u oferta en Instagram*) | **NUEVO** (copia caption optimizada + link UTM y abre Instagram) |
| 19 | `share_publication_tiktok` | Comercio/Usuario → RRSS | TikTok | `MerchantDashboardPage.tsx` y `BusinessDetailPage.tsx` (*Compartir vitrina u oferta en TikTok*) | **NUEVO** (copia guion/caption viral + link UTM y abre TikTok) |
| 20 | `share_publication_facebook` | Comercio/Usuario → RRSS | Facebook | `MerchantDashboardPage.tsx` y `BusinessDetailPage.tsx` (*Compartir vitrina u oferta en Facebook*) | **NUEVO** (copia texto persuasivo + abre `facebook.com/sharer`) |
| 21 | `share_publication_whatsapp` | Comercio/Usuario → WhatsApp | WhatsApp | `MerchantDashboardPage.tsx` y `BusinessDetailPage.tsx` (*Compartir vitrina u oferta en estados/grupos*) | **NUEVO** |

*(Adicionalmente, el sistema mantiene el **Buzón Interno en base de datos** `chat_messages` en `ChatDrawer.tsx` para comercios comunitarios no verificados).*

---

## 2. Reglas de Negocio y Textos Base Solicitados

### 2.1. Aprobación de Pronóstico del Escáner hacia el Sitio Web (`scanner_prospect_approved`)
- **Flujo:** Cuando en **Búsqueda & Prospectos** (`GeoScannerPanel.tsx`) un pronóstico/prospecto del escáner es aprobado y pasado al directorio web (`handleQuickMigrate` o `onSubmitMigrateModal`), el sistema:
  1. Migra el comercio y genera su enlace público (`{{url_vitrina}}`) y su PIN de acceso (`{{pin_acceso}}`).
  2. Presenta confirmación inmediata y dispara (o abre en 1 clic si el bloqueador de popups interviene tras llamada asíncrona) el mensaje de WhatsApp hacia el dueño del comercio (`{{telefono_comercio}}`), registrando el intento en la bitácora.
- **Copy Base de Marketing Agresivo + AIPOS Express + Referidos:**
  > 🏆🔥 *¡FELICITACIONES, {{nombre_comercio}}!* 🚀✨
  >
  > Tenemos el **HONOR** de incorporarte oficialmente a *{{nombre_zona}} ({{dominio_hub}})*, el **Gran Directorio Comercial Sectorial #1 mejor posicionado en Google y buscadores IA** 📍🔝.
  >
  > 💥 Por pertenecer al popular y movido sector *{{nombre_sector}}* ({{punto_referencia}}), miles de clientes que buscan comprar HOY cerca de ti ahora te localizarán **10X MÁS RÁPIDO Y SIN INTERMEDIARIOS** 📲💸.
  >
  > 🛍️ *¡Exhibe tu vitrina digital ahora mismo y domina tu cuadra!*
  > 👉 *Tu Vitrina Pública:* {{url_vitrina}}
  > 🔐 *Panel para subir fotos y ofertas 2x1:* {{url_mi_negocio}}
  > 🔑 *Tu PIN rápido de propietario:* *{{pin_acceso}}*
  >
  > ⚡🧾 *¡VENDE Y FACTURA A VELOCIDAD EXTREMA CON AIPOS EXPRESS!*
  > Por ser parte de nuestro directorio tienes tarifa preferencial exclusiva en *AIPOS Express*: factura en **menos de 3 segundos**, controla tu caja en **Bs / USD** al instante y cierra el día sin pérdidas. ¡Pregúntanos aquí mismo y actívalo HOY! 🚀💰
  >
  > 🤝🔥 *¡MULTIPLICA EL ÉXITO CON TUS AMIGOS COMERCIANTES!*
  > ¿Conoces otro local, taller o emprendimiento que merezca vender más? **Respóndenos este mensaje enviando el número de teléfono y el nombre del negocio (¡o solo el nombre del negocio!)** y nuestro equipo lo sumará a la plataforma. ¡Hagamos crecer todo {{nombre_sector}} juntos! 🙌🇻🇪

### 2.2. Creación de Publicación → Mensaje al Sistema (`merchant_offer_created_to_system` y `merchant_business_created_to_system`)
- Cuando el comerciante crea una nueva oferta/publicación en `OfferFormModal.tsx`, en lugar de cerrarse silenciosamente, muestra una vista de confirmación con:
  - Botón directo **"Enviar aviso al sistema por WhatsApp"** (`merchant_offer_created_to_system`) dirigido al número administrativo configurable (`{{telefono_soporte}}`), indicando negocio, sector, título de la publicación, código de cupón y solicitud de aprobación rápida / Boost Flash.
  - Botones inmediatos para **compartir su publicación en Instagram, TikTok, Facebook y WhatsApp**.
- Igualmente, al crear su primera vitrina en `/publicar`, el botón de contacto al sistema usa la plantilla programable `merchant_business_created_to_system`.

### 2.3. Compartir el Sitio con Otros Usuarios (`share_site_with_users`)
- Botón **"Compartir sitio"** accesible en `AppShell.tsx` (cabecera/menú), `HomePage.tsx` y `ExploreVenezuelaPage.tsx` que renderiza la plantilla `share_site_with_users` con emoticones, propuesta de valor hiperlocal y enlace con parámetros UTM, permitiendo enviarlo directo por WhatsApp o Web Share API y registrando el evento en la bitácora.

### 2.4. Kit de Difusión de Publicación para Instagram, TikTok y Facebook
- Componente reutilizable `<SocialShareButtons />` disponible en:
  1. `/mi-negocio` (tanto para la vitrina general como en cada tarjeta de oferta/publicación y justo después de crear una publicación).
  2. `/comercio/:slug` (`BusinessDetailPage.tsx`, para que tanto el dueño como visitantes difundan el comercio).
- Como Instagram y TikTok web no aceptan un parámetro URL que rellene el texto de un post automáticamente como WhatsApp, al pulsar **Instagram** o **TikTok** el sistema:
  1. Renderiza la plantilla programable correspondiente (`share_publication_instagram` / `share_publication_tiktok`) con ganchos comerciales, emoticones, hashtags locales (`#{{hashtag_zona}} #{{hashtag_sector}} #esmasbarato`) y link rastreable UTM.
  2. **Copia automáticamente el texto + enlace al portapapeles** mostrando aviso claro (*"Texto y enlace copiados, pégalo en tu Historia, Reel o Bio"*), registra el intento en la bitácora y abre la red social correspondiente.
- Al pulsar **Facebook**, copia el texto promocional al portapapeles, registra el intento y abre `https://www.facebook.com/sharer/sharer.php?u=...` con la URL pública (cuyas metaetiquetas Open Graph ya están inyectadas en servidor por `functions/_middleware.ts`).

### 2.5. Recuperación de Claves / PIN por WhatsApp
- En `/mi-negocio` (`MerchantDashboardPage.tsx` → *¿Olvidaste tu PIN?*):
  1. Tras validar Cloudflare Turnstile y generar/recuperar el PIN, además de mostrarlo en pantalla, ofrece el botón **"Enviarme mi nuevo PIN a WhatsApp"** usando `merchant_pin_recovery_delivery`.
  2. Añade la opción directa **"Solicitar recuperación de clave con Soporte por WhatsApp"** (`merchant_pin_recovery_request`) para comerciantes que cambiaron de línea o requieren asistencia humana inmediata, precargando su teléfono y nombre del comercio hacia `{{telefono_soporte}}`.
  3. En `/admin` → *Comercios* → *"Rotar PIN y abrir WhatsApp"*, utiliza la misma plantilla editable `merchant_pin_recovery_delivery`.

### 2.6. Registro Universal de Mensajería Intentada desde el Navegador (`outbound_message_logs`)
- **Regla estricta:** Todo intento de envío o compartición originado en el navegador (`wa.me`, `mailto:`, `navigator.share`, `facebook.com/sharer`, apertura asistida de `instagram.com` / `tiktok.com`) debe ejecutarse a través del servicio central `triggerProgrammedMessage(...)`.
- Antes de ejecutar `window.open(...)`, `window.location.href = 'mailto:...'` o `navigator.share(...)`, el servicio:
  1. Resuelve la plantilla activa desde caché/BD (o fallback semilla si no hay red).
  2. Interpola todas las variables `{{variable}}` limpiando placeholders vacíos sin dejar texto roto (nunca mostrar `undefined` ni `{{...}}` crudo).
  3. Registra de forma asíncrona no bloqueante un registro en `outbound_message_logs` con:
     - `id`, `created_at` (`America/Caracas` `UTC-4`)
     - `template_key`, `channel`, `direction`
     - `business_id` (opcional), `offer_id` (opcional), `raw_business_id` (opcional)
     - `recipient_target` (teléfono normalizado E.164, email o red social)
     - `rendered_subject` (para email) y `rendered_body` (mensaje exacto generado)
     - `target_url` (URL final invocada desde el navegador)
     - `source_context` (ej. `admin_scanner_approve`, `merchant_offer_created`, `public_business_detail`, `footer_email`, etc.)
     - `actor_role` (`visitor` | `merchant` | `super_admin` | `data_loader`) y `device_id`.

### 2.7. Cola de Envíos Diferidos (PC → Móvil Uno por Uno) (`outbound_message_queue`)
- **Motivación operativa:** El administrador o cargador de datos frecuentemente trabaja desde un **PC sin WhatsApp Web iniciado**. Para no perder envíos ni obligar a tener WhatsApp abierto en la computadora, el sistema ofrece un **Modo PC (Encolar envíos WhatsApp)** activo por defecto en escritorio (con interruptor rápido en `/admin` y en el escáner):
  1. Cuando el admin aprueba un pronóstico del escáner, registra un comercio en calle, aprueba una oferta, rota un PIN o gestiona un lead AIPOS, puede elegir **"Poner en cola de envíos (Móvil)"** (o se encola automáticamente si está en Modo PC).
  2. El mensaje se guarda ya interpolado (`rendered_body`, `recipient_phone`, `recipient_name`, `template_key`, `business_id`, `raw_business_id`, `source_context`, `status = 'queued'`) en la base de datos.
  3. Posteriormente, cuando el administrador abre `/admin` → **Plantillas & Mensajes** → **Cola de Envíos (Móvil)** desde su **teléfono móvil**:
     - Visualiza el **Despachador Paso a Paso (Uno por Uno)**: muestra el primer mensaje pendiente de la cola, permite editar el texto al vuelo si lo desea, y ofrece el botón principal **"Abrir WhatsApp y Marcar Enviado ✓"**.
     - Al presionarlo, abre `https://wa.me/<telefono>?text=...` en el WhatsApp del teléfono, marca el ítem como `sent` con `sent_at` en hora Caracas (`UTC-4`), registra el envío real en `outbound_message_logs` y avanza automáticamente al siguiente mensaje pendiente en la cola.
     - Permite también **Descartar**, **Solo marcar enviado** o **Reencolar** cualquier elemento.

### 2.8. Módulo Programable de Edición de Plantillas en `/admin` (`MessagingTemplatesPanel.tsx`)
- Exclusivo para el rol **`Administrador Maestro`** (`super_admin`) para edición de plantillas y auditoría completa de bitácora (y sub-pestaña **Cola de Envíos** accesible también para **`Cargador de Datos`** para despachar sus envíos desde el móvil).
- Dentro de `/admin` → nueva pestaña **"Plantillas & Mensajes"** con badge dinámico de pendientes en cola:
  1. **Cola de Envíos (Móvil):** Despachador uno-por-uno + listado filtrable (`Pendientes`, `Enviados`, `Descartados`).
  2. **Plantillas Editables (21):** `DataTable` (`@tanstack/react-table`) con paginación, buscador, filtro por canal y dirección, columna de 3 puntos (`MoreVertical`), modal de edición con `react-hook-form` + `zod`, chips de inserción de variables `{{...}}`, vista previa en vivo y botón **Restaurar original de fábrica**.
  3. **Bitácora del Navegador (`outbound_message_logs`):** `DataTable` con KPIs, filtros por canal/dirección/plantilla y detalle completo del mensaje intentado desde el navegador.

---

## 3. Contratos de Datos / Interfaces TypeScript (`src/domain/types.ts`)

```ts
export type MessageChannel =
  | 'whatsapp'
  | 'email'
  | 'instagram'
  | 'tiktok'
  | 'facebook'
  | 'web_share';

export type MessageDirection =
  | 'system_to_merchant'
  | 'merchant_to_system'
  | 'visitor_to_merchant'
  | 'visitor_to_system'
  | 'social_share';

export type MessageTemplateKey =
  | 'scanner_prospect_approved'
  | 'scanner_prospect_precontact'
  | 'field_quick_register_welcome'
  | 'offer_approved_notify_merchant'
  | 'aipos_lead_admin_followup'
  | 'merchant_pin_recovery_delivery'
  | 'merchant_pin_recovery_request'
  | 'merchant_business_created_to_system'
  | 'merchant_offer_created_to_system'
  | 'merchant_vip_boost_request'
  | 'visitor_to_business_whatsapp'
  | 'visitor_to_business_chat_offer'
  | 'claim_business_to_support'
  | 'aipos_lead_to_sales'
  | 'footer_general_support_whatsapp'
  | 'footer_sales_email'
  | 'share_site_with_users'
  | 'share_publication_instagram'
  | 'share_publication_tiktok'
  | 'share_publication_facebook'
  | 'share_publication_whatsapp';

export interface MessageTemplate {
  key: MessageTemplateKey;
  name: string;
  description: string;
  channel: MessageChannel;
  direction: MessageDirection;
  subject_template?: string; // Usado cuando channel === 'email'
  body_template: string;
  default_recipient?: string; // Teléfono soporte o correo ventas cuando aplica
  available_variables: string[];
  is_active: boolean;
  updated_at: string;
}

export interface OutboundMessageLog {
  id: string;
  template_key: MessageTemplateKey;
  channel: MessageChannel;
  direction: MessageDirection;
  recipient_target: string;
  recipient_label?: string;
  business_id?: string | null;
  offer_id?: string | null;
  raw_business_id?: string | null;
  rendered_subject?: string | null;
  rendered_body: string;
  target_url: string;
  source_context: string;
  actor_role: 'visitor' | 'merchant' | 'super_admin' | 'data_loader';
  device_id: string;
  created_at: string;
}

export type MessageQueueStatus = 'queued' | 'sent' | 'cancelled';

export interface OutboundMessageQueueItem {
  id: string;
  template_key: MessageTemplateKey;
  channel: 'whatsapp';
  recipient_phone: string;
  recipient_name: string;
  sector_label?: string | null;
  business_id?: string | null;
  offer_id?: string | null;
  raw_business_id?: string | null;
  rendered_body: string;
  status: MessageQueueStatus;
  source_context: string;
  queued_by_role: 'super_admin' | 'data_loader';
  queued_by_email?: string | null;
  created_at: string;
  sent_at?: string | null;
}
```

---

## 4. Base de Datos y Endpoints (`PostgreSQL / PostgREST + Demo Repository`)

1. **Nueva Migración SQL (`supabase/migrations/20261202154500_programmable_messaging_templates_and_logs.sql`):**
   - Tabla `public.message_templates` (`key TEXT PRIMARY KEY`, `name`, `description`, `channel`, `direction`, `subject_template`, `body_template`, `default_recipient`, `available_variables TEXT[]`, `is_active BOOLEAN`, `updated_at TIMESTAMPTZ`) pre-sembrada de forma idempotente (`ON CONFLICT (key) DO NOTHING`) con las **21 plantillas oficiales**.
   - Tabla `public.outbound_message_logs` (`id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, índices por `created_at DESC`, `template_key`, `channel`, `business_id`).
   - Tabla `public.outbound_message_queue` (`id UUID PRIMARY KEY DEFAULT gen_random_uuid()`, `template_key`, `channel`, `recipient_phone`, `recipient_name`, `sector_label`, `business_id`, `offer_id`, `raw_business_id`, `rendered_body`, `status` (`queued` | `sent` | `cancelled`), `source_context`, `queued_by_role`, `queued_by_email`, `created_at`, `sent_at`).
   - **Políticas RLS:**
     - `message_templates`: lectura pública (`SELECT` para `anon` y `authenticated`), escritura/actualización exclusiva de administradores autenticados (`public.is_encatia_admin()`).
     - `outbound_message_logs`: inserción pública controlada vía RPC atómico `log_outbound_message_rpc` (`SECURITY DEFINER` con validación de longitud y sanitización); lectura (`SELECT`) exclusiva para administradores autenticados en `/admin`.
     - `outbound_message_queue`: lectura, inserción, edición de mensaje y cambio de estado (`queued` → `sent`/`cancelled`) exclusivos para administradores autenticados (`public.is_encatia_admin()`).
   - `NOTIFY pgrst, 'reload schema';` al cierre de la migración.
2. **Paridad en `EnCatiaRepository` (`repository.ts`, `demo-repository.ts`, `supabase-repository.ts`, `queries.ts`):**
   - `listMessageTemplates()`
   - `updateMessageTemplate(key, input)`
   - `resetMessageTemplateToDefault(key)`
   - `logOutboundMessage(input)`
   - `listOutboundMessageLogs()`
   - `listMessageQueue(status?)`
   - `enqueueOutboundMessage(input)`
   - `updateMessageQueueItem(id, patch)`

---

## 5. Componentes de Interfaz y Diseño UI

1. **`src/domain/message-templates.ts`:** Catálogo maestro de las 21 plantillas por defecto, diccionario documentado de variables `{{...}}`, motor puro `renderMessageTemplate(template, variables)` y generador de enlaces por canal (`wa.me`, `mailto:`, `facebook.com/sharer`, `instagram.com`, `tiktok.com`).
2. **`src/features/messaging/useProgrammedMessenger.ts`:** Hook centralizado para disparar cualquier plantilla desde cualquier vista, copiando al portapapeles cuando el canal lo requiera (Instagram/TikTok/Facebook), abriendo la URL destino y registrando automáticamente el evento en `outbound_message_logs`.
3. **`src/features/messaging/SocialShareBar.tsx`:** Barra/menú reutilizable con tokens semánticos Tailwind para compartir sitio, vitrina o publicación en **Instagram, TikTok, Facebook y WhatsApp** con feedback inmediato de copiado.
4. **`src/features/admin/MessagingTemplatesPanel.tsx`:** Módulo completo en `/admin` con:
   - Sub-vista **Plantillas Editables** (`DataTable` + modal de edición `react-hook-form` + `zod` + inserción de variables `{{...}}` + vista previa estilo WhatsApp/Email/RRSS + restaurar original).
   - Sub-vista **Registro de Mensajería del Navegador** (`DataTable` paginada + filtros por canal, dirección y plantilla + modal de lectura íntegra / reenvío).
5. **Integración transversal en las vistas existentes:**
   - `GeoScannerPanel.tsx` (disparo de bienvenida agresiva + AIPOS + referidos al aprobar pronóstico y pasar al sitio web, más modal/botón de envío inmediato).
   - `OfferFormModal.tsx` y `MerchantDashboardPage.tsx` (pantalla post-creación de oferta con aviso al sistema por WhatsApp + botones de compartir en Instagram/TikTok/Facebook + recuperación/envío de PIN por WhatsApp).
   - `PublishBusinessPage.tsx`, `QuickFieldRegisterForm.tsx`, `AdminPage.tsx`, `ChatDrawer.tsx`, `BusinessDetailPage.tsx`, `CompactBusinessCard.tsx`, `ExploreVenezuelaPage.tsx`, `AppShell.tsx`, `AiposLeadModal.tsx` y `AiposFooterBanner.tsx`.

---

## 6. Criterios de Aceptación Verificables

1. Al aprobar/migrar un pronóstico del escáner hacia el directorio web, se prepara/abre automáticamente el mensaje de WhatsApp al dueño con el texto de honor, posicionamiento SEO, `{{nombre_sector}}`, enlace de vitrina, PIN, invitación agresiva a **AIPOS Express** e invitación de referidos (enviando teléfono + nombre del negocio, o solo nombre del negocio).
2. Al crear una publicación/oferta o registrar un negocio, el usuario puede enviar en 1 clic el mensaje programado al sistema y compartir su publicación en **Instagram, TikTok, Facebook y WhatsApp**.
3. Existe opción visible para **compartir el sitio con otros usuarios** y **recuperar/recibir clave PIN por WhatsApp**.
4. **Cero mensajes hardcodeados sueltos:** los 21 puntos de contacto por WhatsApp, Email (`mailto:`) y RRSS leen su contenido del motor de plantillas programables.
5. **100% de trazabilidad en navegador:** cada clic que intenta abrir `wa.me`, `mailto:`, `navigator.share` o compartición social queda registrado en `outbound_message_logs` y es consultable desde `/admin`.
6. Desde `/admin` → **Plantillas & Mensajes**, un Administrador Maestro puede modificar cualquier plantilla en caliente, ver la previsualización con variables interpoladas y restaurar el valor de fábrica cuando lo desee.
7. `npx tsc --noEmit`, `oxlint` y `vitest run` pasan en verde (`0` errores), incluyendo pruebas unitarias de interpolación de variables, las 21 plantillas y el registro de bitácora.
