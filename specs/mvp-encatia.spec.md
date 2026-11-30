# Especificación SDD — MVP `enCatia` (Directorio Hiperlocal, Ofertas Flash y Puente AIPOS Express)

- **Versión:** `1.0.0`
- **Fecha:** `2026-11-29` (`America/Caracas`, `UTC-4`)
- **Estado:** `APROBADA — EN EJECUCIÓN (DECISIONES /grill-me INTEGRADAS)`
- **Workspace:** `c:\Users\DELL\Documents\dPana Projects\enCatia`
- **Ecosistema:** `dPana Soft, C.A.` · Sinergia comercial con **AIPOS Express**

---

## 1. Visión del Producto e Identidad Visual

**`enCatia`** es una plataforma web *mobile-first* y rústico-urbana diseñada específicamente para **Catia (Parroquia Sucre, Caracas, Venezuela)**. Conecta a vecinos y compradores con talleres ocultos, comercios de callejón, barberías, técnicos, repuesteros y locales verificados **sin obligar al comerciante a cargar inventarios ni stock diario**.

### 1.1 Identidad Visual Aprobada
- **Logotipo Oficial:** **Versión 2** (`CATIA` en tipografía condensada gruesa con `C` abierta + prefijo `en` en cursiva *brush-script* naranja dPana `#FF5C33` integrado en la parte inferior izquierda + aro de mira con líneas rasgadas en segundo plano). Soporta versión **Light Mode** y **Dark Mode** en SVG vectorial limpio.
- **Paleta Semántica Obligatoria (CSS Custom Properties + Tailwind v4 — Prohibido hardcodear colores en componentes):**

| Token Semántico | Light Mode (*Concreto Mira*) | Dark Mode (*Asfalto Nocturno*) | Uso |
| :--- | :--- | :--- | :--- |
| `--background` | `#E3E6EA` | `#121417` | Lienzo principal (tono concreto de la mira) con textura sutil |
| `--card` | `#FFFFFF` | `#1C2026` | Tarjetas de comercios, ofertas y buscador |
| `--muted` | `#D5DAE0` | `#262B33` | Chips inactivos, superficies secundarias |
| `--foreground` | `#121417` | `#F4F5F7` | Títulos urbanos, nombres de locales, tinta principal |
| `--muted-foreground` | `#4B5563` | `#9CA3AF` | Referencias criollas, horarios, metadatos |
| `--border` | `#121417` | `#333A45` | Bordes firmes estilo afiche urbano (`1.5px–2px` en Light) |
| `--primary` | `#FF5C33` (`hover #D93814`) | `#FF5C33` (`hover #FF734F`) | Marca dPana, CTA *"Publica tu local"*, precios, banner AIPOS Express |
| `--accent-flash` | `#D90429` (`border #8A031A`) | `#E61938` (`border #9E0B1C`) | Sellos inclinados de alto contraste: `2x1 HOY`, `VIP`, `-30% FLASH` |
| `--success` | `#10B981` (`hover #059669`) | `#10B981` (`hover #34D399`) | Botón `Chat directo` / WhatsApp, estado `• Abierto`, sello Verificado |

- **Tipografía:**
  - Display / Títulos urbanos: `Barlow Condensed` (700–800, uppercase en cabeceras de sección)
  - UI / Cuerpo legible en calle: `Plus Jakarta Sans` / `Inter` (400–700)
  - Códigos de cupón y métricas: `JetBrains Mono`
- **Voz y Microcopy:** Coloquial, práctico y auténtico de Catia (*"¿Qué buscas hoy en Catia?"*, *"Ofertas calientes hoy"*, *"A 1 cuadra del Metro Plaza Sucre"*, *"Escríbele directo sin rodeos"*).

---

## 2. Reglas de Negocio Verificables

### RN-01: Cero Fricción de Inventario (Showcase Rápido)
- Un comercio puede crearse en menos de **2 minutos** con campos mínimos: `name`, `category`, `sector`, `landmark_reference`, `whatsapp_phone` y al menos una imagen o imagen predeterminada de rubro.
- Los ítems de servicios/productos (`business_services`) y precios referenciales (`price_usd` opcional) son **vitrina informativa**, nunca control de stock obligatorio.

### RN-02: Planes Comerciales y Motor de Prioridad de Ofertas
- Cada comercio pertenece a un plan (`BusinessPlan`):
  - `free`: Ficha básica en directorio, sin prioridad destacada, hasta **1 oferta** activa opcional (solo visible tras planes superiores).
  - `comercio`: Vitrina completa (galería + servicios + métodos de pago + métricas), hasta **4 ofertas activas** simultáneas.
  - `vip`: Posición prioritaria en su categoría, insignia **VIP**, ofertas ilimitadas y prioridad alta en la portada.
- **Publicidad / Boost de Ofertas:** Cualquier oferta puede activarse como **`is_boosted = true`** con fecha límite `boost_expires_at` (ej. 24h, 72h, 7 días) para aparecer en los primeros lugares de **"OFERTAS CALIENTES HOY"**.
- **Algoritmo determinístico de ordenamiento en portada (`rankActiveOffers`):**
  1. Filtrar solo ofertas con `moderation_status === 'approved'`, `is_active = true` y `expires_at > now(UTC-4)` cuyo comercio tenga `status = 'active'`.
  2. Calcular `effectivePriority`:
     - Boost vigente (`is_boosted && boost_expires_at > now`): **`+1000`**
     - Plan `vip`: **`+500`**
     - Plan `comercio`: **`+200`**
     - Plan `free`: **`+50`**
     - Sumar `priority_weight` manual (`0..100`).
  3. Ordenar por `effectivePriority DESC`, luego `created_at DESC`.
- **Moderación Obligatoria de Ofertas y Postulaciones (Decisión `/grill-me`):**
  - Toda oferta creada por un comerciante en `/mi-negocio` inicia con `moderation_status = 'pending'` y **requiere aprobación manual en `/admin`** antes de aparecer en portada.
  - Toda postulación desde `/publicar` entra con `status = 'pending'` hasta su aprobación/verificación en `/admin`.
- **Activación Manual de Planes, Boost y Acceso por PIN (Decisión `/grill-me`):**
  - Los comerciantes acceden a `/mi-negocio` usando **Teléfono WhatsApp + PIN numérico rápido** (4–6 dígitos) asignado o rotado desde `/admin` (con botón de 1 clic para enviar el acceso por WhatsApp al dueño).
  - El panel `/admin` usa autenticación estándar (email + contraseña en Supabase, o Switcher Demo en modo semilla).
  - La activación de planes (`comercio`, `vip`), `Boost Flash` (24h/72h/7d) y bandera `has_aipos_express` es **100% manual desde `/admin`** tras coordinar cobro en calle o WhatsApp (sin formulario de comprobante de pago en `/mi-negocio`).
- **Compresión Automática de Fotos en Campo:** Toda imagen subida desde cámara/galería en `/admin` o `/mi-negocio` se comprime automáticamente en cliente a **WebP (`< 300 KB`, máx `1280px`)** antes de guardarse.
- **Cupón Verificable:** Cada oferta genera automáticamente un código legible único tipo `ENCATIA-XXXX` (4 caracteres alfanuméricos sin caracteres ambiguos `O/0/I/1`) que el cliente muestra en el local para comprobar que llegó por `enCatia`.

### RN-03: Disciplina Horaria Venezuela (`America/Caracas`, `UTC-4`)
- El cálculo de estado **"Abierto ahora"** (`isBusinessOpenNow(schedule, now)`) y la expiración de ofertas/boosts se evalúan estrictamente convirtiendo la hora actual a `America/Caracas` (`UTC-4`).
- Soporta horarios partidos o nocturnos (ej. comida rápida abierta de `18:00` a `01:00`) y días marcados como cerrados (`closed: true`).

### RN-04: Chat Directo Híbrido y Trazabilidad de Leads
- Toda ficha de comercio y toda oferta exponen **dos vías coordinadas** sin fricción:
  1. **Chat Web en Vivo (`ChatDrawer`):** El visitante puede abrir el chat directo en la ficha o desde una oferta, ingresar su nombre (y teléfono opcional una sola vez, guardado en `localStorage`) y chatear en tiempo real. Si la conversación inicia desde una oferta, se adjunta el contexto de dicha oferta automáticamente. Si el comercio configuró mensaje de bienvenida (`welcome_message`), el sistema lo muestra al abrir el hilo.
  2. **WhatsApp Directo Trazable:** Al presionar *"Ir a WhatsApp"*, se registra asíncronamente un evento `whatsapp_click` (asociado a `business_id` y opcionalmente `offer_id`) y se abre `https://wa.me/58XXXXXXXXXX?text=<mensaje_codificado>` con contexto de `enCatia` y del código de oferta.
- **Métricas Visibles de Retorno:** El sistema registra 4 eventos livianos por comercio: `profile_view`, `offer_view`, `whatsapp_click`, `chat_started`. El comerciante ve sus totales de los últimos 30 días en `/mi-negocio` para percibir valor concreto antes de cada renovación.

### RN-05: Zonas Oficiales de Catia y Verificación Presencial
- Catálogo cerrado de **12 sub-sectores de Catia** para filtrado exacto:
  `bulevar-catia`, `perez-bonalde`, `propatria`, `plaza-sucre`, `los-flores`, `alta-vista`, `los-magallanes`, `la-silsa`, `casalta`, `gramoven`, `gato-negro`, `ruperto-lugo`.
- Catálogo de **8 categorías principales**:
  `talleres`, `barberias-estetica`, `comida`, `tecnicos-reparacion`, `repuestos`, `hogar-servicios`, `salud-farmacia`, `comercio-general`.
- Métodos de pago venezolanos soportados:
  `pago-movil`, `cashea`, `punto`, `efectivo-usd`, `efectivo-bs`, `zelle`, `binance`.
- Solo el rol `admin` puede activar `is_verified = true` (**Sello "Verificado en persona por enCatia"**) y modificar `plan` o `is_boosted`.

### RN-06: Embudo Comercial hacia AIPOS Express
- Todo comercio afiliado (y visitantes dueños de negocio desde el banner de portada) puede solicitar **AIPOS Express con tarifa preferencial `enCatia`** completando un formulario mínimo (nombre del negocio, contacto, WhatsApp, volumen aproximado de ventas/necesidad de facturación).
- El lead se registra en `aipos_leads` y se gestiona en `/admin` con estados: `nuevo` → `contactado` → `demo_agendada` → `activo` | `descartado`.

### RN-07: Arquitectura Dual (Datos Semilla Demo ↔ Supabase Real)
- La capa de acceso a datos expone una interfaz `EnCatiaRepository` única consumida por hooks de `@tanstack/react-query`.
- **Modo Semilla (`demo`):** Activo automáticamente cuando `VITE_SUPABASE_URL` no está definida o `VITE_DATA_MODE=demo`. Precarga **12 comercios realistas de Catia**, **8 ofertas con distintos planes/boosts**, **conversaciones de chat activas**, **métricas históricas** y **leads AIPOS**, persistiendo cualquier alta/edición/mensaje en `localStorage` con botón de reinicio y selector rápido de rol demo (*Visitante / Comerciante / Admin*).
- **Modo Producción (`supabase`):** Activo cuando `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` están configuradas. Utiliza Supabase PostgreSQL + Auth + Storage + Realtime (`postgres_changes` en `chat_messages`).

---

## 3. Contratos de Datos (TypeScript & Zod)

```ts
export type CatiaSector =
  | 'bulevar-catia'
  | 'perez-bonalde'
  | 'propatria'
  | 'plaza-sucre'
  | 'los-flores'
  | 'alta-vista'
  | 'los-magallanes'
  | 'la-silsa'
  | 'casalta'
  | 'gramoven'
  | 'gato-negro'
  | 'ruperto-lugo';

export type BusinessCategory =
  | 'talleres'
  | 'barberias-estetica'
  | 'comida'
  | 'tecnicos-reparacion'
  | 'repuestos'
  | 'hogar-servicios'
  | 'salud-farmacia'
  | 'comercio-general';

export type PaymentMethod =
  | 'pago-movil'
  | 'cashea'
  | 'punto'
  | 'efectivo-usd'
  | 'efectivo-bs'
  | 'zelle'
  | 'binance';

export type BusinessPlan = 'free' | 'comercio' | 'vip';
export type BusinessStatus = 'active' | 'paused' | 'pending';
export type UserRole = 'visitor' | 'merchant' | 'admin';

export interface DaySchedule {
  open: string;   // "08:00" (24h Venezuela UTC-4)
  close: string;  // "19:00" o "01:00" (si cierra pasada medianoche)
  closed?: boolean;
}

export type WeeklySchedule = Record<
  'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun',
  DaySchedule
>;

export interface BusinessServiceItem {
  id: string;
  business_id: string;
  title: string;
  description?: string;
  price_label?: string; // Opcional: ej. "Desde $5", "$12", "A consultar"
  sort_order: number;
}

export interface Business {
  id: string;
  slug: string;
  owner_id: string | null;
  name: string;
  tagline: string;
  description: string;
  category: BusinessCategory;
  sector: CatiaSector;
  landmark_reference: string; // Ej: "A 1 cuadra del Metro Plaza Sucre"
  maps_url?: string;
  whatsapp_phone: string;     // Normalizado 584XXXXXXXXX
  merchant_pin?: string;      // PIN rápido 4-6 dígitos (en Supabase se valida por hash vía RPC)
  cover_image_url: string;
  gallery_urls: string[];
  payment_methods: PaymentMethod[];
  has_delivery: boolean;
  schedule: WeeklySchedule;
  welcome_message: string;
  plan: BusinessPlan;
  is_verified: boolean;
  has_aipos_express: boolean;
  status: BusinessStatus;
  services: BusinessServiceItem[];
  created_at: string;
  updated_at: string;
}

export type OfferModerationStatus = 'pending' | 'approved' | 'rejected';

export interface Offer {
  id: string;
  business_id: string;
  title: string;             // Ej: "Afeitado + Corte 2x1 Hoy"
  description: string;
  badge_label: string;       // Ej: "2x1 HOY", "VIP", "-30% FLASH"
  price_label?: string;      // Ej: "Hoy $6"
  image_url: string;
  coupon_code: string;       // Ej: "ENCATIA-4B7K"
  moderation_status: OfferModerationStatus;
  is_active: boolean;
  is_boosted: boolean;
  boost_expires_at: string | null;
  priority_weight: number;   // 0..100
  expires_at: string;
  created_at: string;
}

export interface RankedOffer extends Offer {
  business: Pick<
    Business,
    'id' | 'slug' | 'name' | 'sector' | 'category' | 'whatsapp_phone' | 'plan' | 'is_verified' | 'landmark_reference'
  >;
  effective_priority: number;
}

export interface ChatConversation {
  id: string;
  business_id: string;
  offer_id: string | null;
  visitor_token: string;
  visitor_name: string;
  visitor_phone?: string;
  last_message_preview: string;
  last_message_at: string;
  unread_by_merchant: number;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_type: 'visitor' | 'merchant' | 'system';
  body: string;
  created_at: string;
}

export type MetricEventType =
  | 'profile_view'
  | 'offer_view'
  | 'whatsapp_click'
  | 'chat_started';

export interface BusinessMetricsSummary {
  business_id: string;
  period_days: number;
  profile_views: number;
  offer_views: number;
  whatsapp_clicks: number;
  chats_started: number;
}

export type AiposLeadStatus =
  | 'nuevo'
  | 'contactado'
  | 'demo_agendada'
  | 'activo'
  | 'descartado';

export interface AiposLead {
  id: string;
  business_id: string | null;
  business_name: string;
  contact_name: string;
  whatsapp_phone: string;
  sector: CatiaSector;
  billing_need: string;
  status: AiposLeadStatus;
  notes?: string;
  created_at: string;
}
```

---

## 4. Esquema PostgreSQL / Supabase + Seguridad RLS

El archivo SQL de migración (`supabase/migrations/YYYYMMDDHHMMSS_encatia_core_schema.sql`, con timestamp real `-04:00`) definirá:

1. **Tablas Principales:**
   - `profiles` (`id uuid PK references auth.users`, `role text check (role in ('visitor','merchant','admin'))`, `full_name`, `phone`, `created_at`)
   - `businesses` (índice único en `slug`, índices compuestos en `(status, sector, category)` y `(plan, is_verified)`)
   - `business_services` (`business_id FK on delete cascade`)
   - `offers` (índice en `(is_active, expires_at)` y `(is_boosted, boost_expires_at)`)
   - `chat_conversations` & `chat_messages` (habilitadas en publicación `supabase_realtime`)
   - `business_metric_events` (inserción vía RPC atómico `record_business_metric_rpc`)
   - `aipos_leads`
2. **Políticas RLS:**
   - `businesses` y `offers`: `SELECT` público para registros activos; `UPDATE/INSERT` del comerciante limitado a sus propios registros (sin permiso para auto-asignarse `plan`, `is_verified` ni `is_boosted`, validado por trigger); control total para `role = 'admin'`.
   - `chat_conversations` y `chat_messages`: el comerciante lee/responde solo conversaciones de su `business_id`; el visitante opera filtrado por su `visitor_token` + `conversation_id`; `admin` lectura de soporte.
   - `aipos_leads`: `INSERT` abierto (anónimo o autenticado) con validación de campos; `SELECT/UPDATE` exclusivo para `admin`.
3. **Bucket Storage:** `encatia-media` (imágenes WebP/JPG de fachadas, portfolios y ofertas, límite 3 MB por archivo).
4. **Cierre obligatorio de migración:** `NOTIFY pgrst, 'reload schema';`.

---

## 5. Arquitectura de Portales, Rutas y UI

### 5.1 Stack Tecnológico Confirmado
- **Core:** React 19 + TypeScript Strict + Vite 6 + React Router v7
- **Estilos:** Tailwind CSS v4 (tokens semánticos Light/Dark) + `lucide-react` + `qrcode.react` (generación de Sticker QR vectorizado)
- **Estado y Datos:** `@tanstack/react-query` (servidor/repositorio) + `zustand` (tema Light/Dark, filtros globales, rol demo, drawer de chat)
- **Formularios:** `react-hook-form` + `@hookform/resolvers/zod` + `zod` (errores mapeados al campo con `form.setError`)
- **Tablas:** `@tanstack/react-table` (`DataTable` reutilizable con paginación, búsqueda/filtros y columna final `MoreVertical` de 3 puntos)
- **Calidad:** `vitest` + `@testing-library/react` + `oxlint` + `tsc --noEmit`

### 5.2 Mapa de Rutas y Pantallas

| Ruta | Portal | Componentes y Funcionalidades Clave |
| :--- | :--- | :--- |
| `/` | **Público** | Navbar rústico-urbano con **Logo v2 SVG**, buscador instantáneo, selector de sub-sector de Catia, toggle Light/Dark, selector de rol Demo (visible en modo demo), botón *"Publica tu local"*. Carrusel/grid **"OFERTAS CALIENTES HOY"** con sellos rojos `#D90429` inclinados y ordenamiento VIP/Boost. Barra de categorías + filtros rápidos (`Abierto ahora`, `Pago Móvil`, `Cashea`, `Delivery`, `Verificados`). Grid **"COMERCIOS Y TALLERES VERIFICADOS"**. Banner inferior oscuro hacia **AIPOS Express**. |
| `/comercio/:slug` | **Público** | Ficha Showcase completa: foto de portada + galería, insignia *Verificado en persona* + badge `Abierto ahora / Cerrado`, referencia criolla + botón *"Cómo llegar (Maps)"*, métodos de pago, lista de servicios/precios opcionales, ofertas activas con botón **"Sacar código `ENCATIA-XXXX`"**, barra fija inferior móvil con **`Chat directo`** (abre `ChatDrawer`) + **`WhatsApp`** trazable. |
| `/publicar` | **Público** | Landing rápida de registro de interés comercial (*"Aparece enCatia + Activa AIPOS Express"*), comparativa clara de planes (`Gratis / Comercio / VIP`) y formulario de solicitud que crea lead o registra comercio pendiente. |
| `/mi-negocio` | **Comerciante** | Dashboard *mobile-first* con 5 pestañas: **1) Resumen & Métricas** (4 KPIs de 30 días + estado de plan), **2) Mi Vitrina** (editar datos, servicios, horarios, fotos con React Hook Form + Zod), **3) Mis Ofertas** (crear/pausar ofertas, código cupón, botón solicitar Boost), **4) Chat en Vivo** (bandeja de conversaciones con badge de no leídos y respuesta instantánea), **5) AIPOS Express** (beneficio de tarifa mínima + botón solicitar activación). |
| `/admin` | **Admin / Campo** | Consola operativa con 5 módulos: **1) Alta Rápida en Calle** (wizard/formulario ágil < 2 min desde celular con compresión de foto y autogeneración de slug), **2) Comercios (`DataTable`)** con filtros por sector/plan/verificado y menú 3 puntos (`Verificar`, `Cambiar Plan`, `Imprimir Sticker QR`, `Pausar/Activar`), **3) Ofertas & Boosts (`DataTable`)** con menú 3 puntos (`Activar Boost 24h/72h`, `Editar prioridad`, `Pausar`), **4) Generador Sticker QR** (vista imprimible A6/cuadrada con Logo v2 Dark/Light + QR a `/comercio/:slug` + nombre del negocio), **5) Leads AIPOS Express (`DataTable`)** con cambio de estado comercial. |

---

## 6. Criterios de Aceptación Verificables (QA Gate)

1. **Prioridad de Ofertas (`rankActiveOffers`):** Una oferta `is_boosted = true` vigente siempre aparece antes que una oferta `vip` no boosteada; una `vip` antes que `comercio`; una `comercio` antes que `free`; ofertas expiradas en hora `America/Caracas` (`UTC-4`) se excluyen automáticamente.
2. **Horario Venezuela (`isBusinessOpenNow`):** Evaluar horarios regulares y horarios que cruzan medianoche en `UTC-4` devuelve `true/false` exacto independientemente de la zona horaria local de la máquina de pruebas.
3. **Chat Híbrido y Trazabilidad:** Enviar un mensaje en el `ChatDrawer` desde `/comercio/:slug` persiste la conversación, incrementa `chats_started` en métricas y aparece inmediatamente en la bandeja de `/mi-negocio`. Hacer clic en WhatsApp registra `whatsapp_click` y construye la URL `https://wa.me/58...` con mensaje codificado y código de oferta si aplica.
4. **Cero Colores Hardcodeados & Dual Theme:** Alternar Light Mode (`#E3E6EA` Concreto Mira) y Dark Mode (`#121417` Asfalto) actualiza toda la interfaz y el Logo v2 SVG vía clases/variables semánticas sin estilos inline hardcodeados.
5. **Formularios y Tablas Estándar:** Todos los formularios validan con Zod y proyectan errores por campo; todas las listas administrativas utilizan `DataTable` (`@tanstack/react-table`) con paginación, filtros y menú vertical `MoreVertical`.
6. **Alta Rápida y Sticker QR:** Registrar un negocio nuevo desde `/admin` lo publica en `/` inmediatamente, permite filtrarlo por su sub-sector de Catia y genera su Sticker QR imprimible apuntando a `/comercio/:slug`.
7. **Compuerta de Compilación y Calidad:** `npx oxlint`, `npx tsc --noEmit`, `npm run test` (Vitest en verde) y `npm run build` pasan con cero errores.
