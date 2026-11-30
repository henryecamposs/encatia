# MVP `enCatia` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir y verificar el MVP completo de **`enCatia`** (Portal Público hiperlocal de Catia, Panel del Comerciante, Panel Admin de Campo + Sticker QR + Leads AIPOS Express) con estética rústico-urbana Light/Dark, chat directo híbrido y arquitectura dual Semilla Demo ↔ Supabase.

**Architecture:** SPA ligera en **React 19 + TypeScript Strict + Vite 6 + Tailwind CSS v4**, estructurada por dominio (`domain/`, `data/`, `components/`, `features/`). La capa de datos implementa el contrato `EnCatiaRepository` con dos proveedores intercambiables (`DemoLocalRepository` precargado con comercios realistas de Catia en `localStorage` y `SupabaseRepository` para producción con PostgreSQL + RLS + Realtime + Storage). El estado de servidor se gestiona con `@tanstack/react-query` y el estado global de cliente (tema, sesión demo, filtros, drawer de chat) con `zustand`.

**Tech Stack:** React 19, TypeScript 5 (strict), Vite 6, Tailwind CSS v4, React Router v7, `@tanstack/react-query`, `zustand`, `react-hook-form`, `zod`, `@hookform/resolvers`, `@tanstack/react-table`, `lucide-react`, `qrcode.react`, `@supabase/supabase-js`, `vitest`, `@testing-library/react`, `oxlint`.

**Spec:** [`specs/mvp-encatia.spec.md`](file:///c:/Users/DELL/Documents/dPana%20Projects/enCatia/specs/mvp-encatia.spec.md)

## Global Constraints

- **Estética obligatoria:** Tokens semánticos CSS en Tailwind v4 (`--background: #E3E6EA` Light / `#121417` Dark, `--primary: #FF5C33`, `--accent-flash: #D90429`, `--success: #10B981`, `--border: #121417` Light / `#333A45` Dark). Prohibido hardcodear colores hex arbitrarios en componentes TSX.
- **No es Next.js:** Este proyecto es React + Vite; NO declarar `export const runtime = 'edge';`.
- **Zona horaria obligatoria:** Toda evaluación de horarios de apertura (`isBusinessOpenNow`) y vencimientos de ofertas/boosts opera estrictamente en `America/Caracas` (`UTC-4`).
- **Scripts y migraciones:** Toda migración SQL o script lleva marca de fecha y hora real (`YYYYMMDDHHMMSS_...sql`) y comentario de cabecera con zona horaria `-04:00`.
- **Formularios y tablas:** Todo formulario usa `react-hook-form` + `zod` con `form.setError`; toda tabla administrativa usa `@tanstack/react-table` (`DataTable`) con paginación, barra de filtros y menú de acciones de 3 puntos (`MoreVertical`).
- **Calidad QA:** Cada bloque cierra con `npx tsc --noEmit`, `npx oxlint` y `npm run test` en verde.

## Review Focus

1. **Horario nocturno cruzando medianoche en `UTC-4`:** Un local de comida abierto de `18:00` a `01:00` debe reportarse `abierto` a las `23:30` y a las `00:30` hora Caracas, y `cerrado` a las `02:00`, sin importar que el navegador esté en UTC o PST.
2. **Boost expirado en ofertas:** Una oferta con `is_boosted = true` pero `boost_expires_at` en el pasado NO debe recibir el bono `+1000` ni desplazarse por encima de un cliente `vip` activo.
3. **Teléfonos venezolanos sucios al crear ficha en calle:** Números pegados como `0414-123.45.67`, `+58 412 555 0000` o `4161112233` deben normalizarse de forma determinística a `584XXXXXXXXX` para que el enlace `https://wa.me/58...` nunca falle.
4. **Conmutación segura Demo ↔ Supabase y corrupción de `localStorage`:** Si el estado guardado en `localStorage` está corrupto o desactualizado de esquema, `DemoLocalRepository` debe recuperarse limpiamente con la semilla sin pantalla en blanco.
5. **Slug duplicado en alta rápida de calle:** Dos locales llamados `"Barbería El Bulevar"` registrados el mismo día deben generar slugs únicos (`barberia-el-bulevar`, `barberia-el-bulevar-2`) sin colisionar rutas `/comercio/:slug`.

---

## Mapa de Estructura de Archivos

```text
c:\Users\DELL\Documents\dPana Projects\enCatia\
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── .env.example
├── specs/mvp-encatia.spec.md
├── supabase/
│   └── migrations/<YYYYMMDDHHMMSS>_encatia_core_schema.sql
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css                           # Tokens semánticos Light/Dark + textura concreto + utilidades rústicas
    ├── domain/
    │   ├── types.ts                        # Contratos TS completos de la spec
    │   ├── constants.ts                    # 12 sub-sectores Catia, 8 categorías, métodos de pago, planes
    │   ├── schemas.ts                      # Esquemas Zod (Business, Offer, Chat, AiposLead, QuickFieldCreate)
    │   ├── time-caracas.ts                 # Disciplina horaria UTC-4 + isBusinessOpenNow
    │   ├── offer-ranking.ts                # rankActiveOffers + generateCouponCode + normalizeVenPhone + slugify
    │   └── __tests__/
    │       ├── time-caracas.test.ts
    │       └── offer-ranking.test.ts
    ├── data/
    │   ├── repository.ts                   # Interfaz EnCatiaRepository + factory getRepository()
    │   ├── seed-catia.ts                   # 12 comercios realistas de Catia, 8 ofertas, chats, métricas, leads AIPOS
    │   ├── demo-repository.ts              # Implementación localStorage resiliente
    │   ├── supabase-client.ts              # Cliente Supabase opcional por env vars
    │   ├── supabase-repository.ts          # Implementación PostgreSQL + RLS + Realtime + Storage
    │   ├── queries.ts                      # Hooks @tanstack/react-query (comercios, ofertas, chats, métricas, leads)
    │   └── __tests__/
    │       └── demo-repository.test.ts
    ├── store/
    │   └── useAppStore.ts                  # Zustand: theme (light/dark), demoRole, activeMerchantId, chatDrawerState, filters
    ├── components/
    │   ├── brand/
    │   │   └── EnCatiaLogo.tsx             # Logo v2 SVG (mira rasgada + CATIA + en cursivo) Light/Dark + versión compacta
    │   ├── layout/
    │   │   ├── AppShell.tsx                # Navbar urbano, buscador, selector de sector, theme toggle, rol demo
    │   │   └── AiposFooterBanner.tsx       # Banner inferior hacia AIPOS Express + modal rápido de lead
    │   └── ui/
    │       ├── DataTable.tsx               # @tanstack/react-table + paginación + filtros + MoreVertical acciones
    │       ├── Badge.tsx                   # Variantes: flash-red, vip, verified, open, payment, sector
    │       ├── Button.tsx                  # Estilo rústico-urbano con borde firme
    │       └── Dialog.tsx                  # Modal/Drawer accesible para chat, cupones y stickers
    └── features/
        ├── directory/
        │   ├── HomePage.tsx                # Portada: Ofertas Calientes + Categorías + Comercios Verificados
        │   ├── OfferCard.tsx               # Tarjeta rústica con sello rojo inclinado y CTA directo
        │   ├── BusinessCard.tsx            # Tarjeta de comercio con fachada, referencia criolla, pagos y estado Abierto
        │   └── BusinessDetailPage.tsx      # Ficha Showcase /comercio/:slug + galería + servicios + cupones + Chat/WhatsApp
        ├── chat/
        │   ├── ChatDrawer.tsx              # Cajón de chat en vivo + puente trazable a WhatsApp
        │   └── __tests__/
        │       └── ChatDrawer.test.tsx
        ├── merchant/
        │   ├── MerchantDashboardPage.tsx   # /mi-negocio (Métricas, Mi Vitrina, Mis Ofertas, Chat en Vivo, AIPOS Express)
        │   ├── ShowcaseForm.tsx            # React Hook Form + Zod edición vitrina/servicios/horarios
        │   └── OfferFormModal.tsx          # Creación/edición de oferta con vista previa de sello
        ├── admin/
        │   ├── AdminPage.tsx               # /admin (Comercios, Alta Rápida, Ofertas/Boosts, Sticker QR, Leads AIPOS)
        │   ├── QuickFieldRegisterForm.tsx  # Alta en calle < 2 min (React Hook Form + Zod)
        │   └── StickerQrPrinter.tsx        # Generador de Sticker QR imprimible con Logo v2 + descarga/print
        └── onboarding/
            └── PublishBusinessPage.tsx     # /publicar (Comparativa de planes + solicitud comercial / AIPOS Express)
```

---

### Task 1: Scaffolding del Proyecto, Tokens Rústico-Urbanos y Logo v2 SVG

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.env.example`
- Create: `src/index.css`, `src/main.tsx`, `src/store/useAppStore.ts`
- Create: `src/components/brand/EnCatiaLogo.tsx`
- Test: `src/store/__tests__/useAppStore.test.ts`

**Interfaces:**
- Produces:
  - `useAppStore()` (Zustand: `theme`, `toggleTheme`, `demoRole`, `setDemoRole`, `activeMerchantId`, `chatTarget`, `openChat`, `closeChat`)
  - `<EnCatiaLogo variant?: 'full' | 'compact', forceTheme?: 'light' | 'dark' />`

- [ ] **Step 1: Inicializar proyecto Vite + React 19 + TypeScript + Tailwind v4 + dependencias**
  Instalar: `react`, `react-dom`, `react-router-dom`, `@tanstack/react-query`, `@tanstack/react-table`, `zustand`, `react-hook-form`, `zod`, `@hookform/resolvers`, `lucide-react`, `qrcode.react`, `@supabase/supabase-js`, y devDeps (`typescript`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `oxlint`). Configurar Google Fonts (`Barlow Condensed`, `Plus Jakarta Sans`, `JetBrains Mono`, `Caveat`/`Yellowtail` para `en` cursivo) en `index.html`.
- [ ] **Step 2: Definir tokens semánticos Light/Dark en `src/index.css`**
  Implementar exactamente las variables de la sección 1.1 de la spec (`--background: #E3E6EA` Light / `#121417` Dark, `--primary: #FF5C33`, `--accent-flash: #D90429`, `--success: #10B981`, sombras duras urbanas `.urban-card`, textura sutil de concreto).
- [ ] **Step 3: Escribir test que falla para `useAppStore` (`theme` toggle y `chatTarget`)**
  Verificar en `src/store/__tests__/useAppStore.test.ts` que alternar tema sincroniza la clase `.dark` en `document.documentElement` y que `openChat({ businessId, offerId })` abre el drawer con el contexto exacto.
- [ ] **Step 4: Ejecutar Vitest y confirmar FAIL**
  Run: `npx vitest run src/store/__tests__/useAppStore.test.ts`
  Expected: FAIL (`Cannot find module '../useAppStore'`).
- [ ] **Step 5: Implementar `src/store/useAppStore.ts` y `src/components/brand/EnCatiaLogo.tsx`**
  Renderizar el Logo v2 vectorial SVG con la mira de líneas rasgadas en segundo plano, `CATIA` condensada con `C` abierta y `en` cursivo `#FF5C33` en la esquina inferior izquierda con recorte de contraste automático en Light y Dark.
- [ ] **Step 6: Ejecutar pruebas y checks estáticos**
  Run: `npx vitest run src/store/__tests__/useAppStore.test.ts && npx tsc --noEmit && npx oxlint`
  Expected: PASS.
- [ ] **Step 7: Commit**
  `git commit -m "chore: scaffold enCatia Vite React 19 app, urban Light/Dark tokens and Logo v2 SVG"`

---

### Task 2: Dominio Puro, Validación Zod, Disciplina Horaria Caracas (UTC-4) y Ranking de Ofertas

**Files:**
- Create: `src/domain/types.ts`, `src/domain/constants.ts`, `src/domain/schemas.ts`
- Create: `src/domain/time-caracas.ts`, `src/domain/offer-ranking.ts`
- Test: `src/domain/__tests__/time-caracas.test.ts`, `src/domain/__tests__/offer-ranking.test.ts`

**Interfaces:**
- Produces:
  - `CATIA_SECTORS`, `BUSINESS_CATEGORIES`, `PAYMENT_METHODS`, `BUSINESS_PLANS`
  - `businessSchema`, `quickFieldBusinessSchema`, `offerSchema`, `aiposLeadSchema`, `chatMessageSchema`
  - `getCaracasNow(date?: Date): { dayKey, minutesSinceMidnight, isoCaracas }`
  - `isBusinessOpenNow(schedule: WeeklySchedule, now?: Date): boolean`
  - `rankActiveOffers(offers: Offer[], businesses: Business[], now?: Date): RankedOffer[]`
  - `normalizeVenezuelanPhone(raw: string): string`
  - `buildWhatsAppUrl(phone: string, text: string): string`
  - `generateCouponCode(): string`
  - `createUniqueSlug(name: string, existingSlugs: string[]): string`

- [ ] **Step 1: Escribir tests que fallan para `time-caracas.ts` (incluyendo horario nocturno Review Focus #1)**
  Probar en `src/domain/__tests__/time-caracas.test.ts`:
  - Comercio abierto `08:00–19:00` en `UTC-4` a las `14:00` Caracas (`18:00Z`) → `true`; a las `20:00` Caracas (`00:00Z` día siguiente) → `false`.
  - Comida rápida nocturna `18:00–01:00`: a las `23:30` Caracas → `true`; a las `00:30` Caracas del día siguiente → `true`; a las `02:00` Caracas → `false`.
  - Día marcado `closed: true` → `false`.
- [ ] **Step 2: Escribir tests que fallan para `offer-ranking.ts` (incluyendo Review Focus #2, #3 y #5)**
  Probar en `src/domain/__tests__/offer-ranking.test.ts`:
  - Orden estricto: `boost vigente (+1000)` > `vip (+500)` > `comercio (+200)` > `free (+50)`.
  - Boost expirado (`boost_expires_at` en el pasado) pierde los `+1000` y cae al peso de su plan.
  - Ofertas expiradas o de comercios pausados se excluyen.
  - `normalizeVenezuelanPhone('0414-123.45.67') === '584141234567'`, `'+58 412 555 0000' === '584125550000'`.
  - `createUniqueSlug('Barbería El Bulevar', ['barberia-el-bulevar']) === 'barberia-el-bulevar-2'`.
  - `generateCouponCode()` cumple `/^ENCATIA-[A-HJ-NP-Z2-9]{4}$/`.
- [ ] **Step 3: Ejecutar Vitest y confirmar FAIL**
  Run: `npx vitest run src/domain/__tests__/`
  Expected: FAIL (módulos no existen).
- [ ] **Step 4: Implementar `types.ts`, `constants.ts`, `schemas.ts`, `time-caracas.ts` y `offer-ranking.ts`**
  Usar `Intl.DateTimeFormat('en-US', { timeZone: 'America/Caracas', ... })` para conversión exacta `UTC-4` sin librerías pesadas.
- [ ] **Step 5: Ejecutar pruebas y checks estáticos**
  Run: `npx vitest run src/domain/__tests__/ && npx tsc --noEmit && npx oxlint`
  Expected: PASS.
- [ ] **Step 6: Commit**
  `git commit -m "feat(domain): add enCatia types, Zod schemas, Caracas UTC-4 schedule and offer priority engine"`

---

### Task 3: Capa de Datos Dual (Semilla Catia + `DemoLocalRepository` + `SupabaseRepository` + Migración SQL)

**Files:**
- Create: `src/data/repository.ts`, `src/data/seed-catia.ts`, `src/data/demo-repository.ts`
- Create: `src/data/supabase-client.ts`, `src/data/supabase-repository.ts`, `src/data/queries.ts`
- Create: `supabase/migrations/<YYYYMMDDHHMMSS>_encatia_core_schema.sql` *(con fecha/hora real `-04:00` en nombre y cabecera)*
- Test: `src/data/__tests__/demo-repository.test.ts`

**Interfaces:**
- Consumes: `src/domain/types.ts`, `src/domain/offer-ranking.ts`
- Produces:
  - `EnCatiaRepository` (métodos: `listBusinesses`, `getBusinessBySlug`, `createBusiness`, `updateBusiness`, `listRankedOffers`, `createOffer`, `updateOffer`, `listConversations`, `listMessages`, `startOrSendChatMessage`, `recordMetric`, `getBusinessMetrics`, `listAiposLeads`, `createAiposLead`, `updateAiposLeadStatus`, `resetDemoData`)
  - `getRepository(): EnCatiaRepository`
  - Hooks React Query en `src/data/queries.ts` (`useBusinesses`, `useBusinessBySlug`, `useRankedOffers`, `useBusinessMetrics`, `useConversations`, `useMessages`, `useAiposLeads`, y mutaciones con invalidación automática)

- [ ] **Step 1: Escribir tests que fallan para `DemoLocalRepository` (incluyendo Review Focus #4)**
  Probar en `src/data/__tests__/demo-repository.test.ts`:
  - Carga 12 comercios realistas de Catia y ofertas ordenadas por prioridad.
  - Si `localStorage` contiene JSON corrupto (`"{broken"`), se recupera limpiamente con la semilla sin lanzar error.
  - `createBusiness` genera slug único y persiste el negocio.
  - `startOrSendChatMessage` crea conversación, guarda mensaje e incrementa `chats_started` en `getBusinessMetrics`.
  - `recordMetric(businessId, 'whatsapp_click')` incrementa `whatsapp_clicks`.
- [ ] **Step 2: Ejecutar Vitest y confirmar FAIL**
  Run: `npx vitest run src/data/__tests__/demo-repository.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implementar `seed-catia.ts`, `repository.ts`, `demo-repository.ts`, `supabase-client.ts`, `supabase-repository.ts` y `queries.ts`**
  Incluir en `seed-catia.ts` 12 comercios auténticos de distintos sub-sectores (ej. *Barbería El Bulevar*, *Taller Mecánico Los Flores*, *TecnoCatia Express*, *Repuestos La Silsa*, *Panadería Plaza Sucre*, *ElectroAuto Propatria*, *Costura y Tapicería Alta Vista*, *Refrigeración Magallanes*, *Ferretería Casalta*, *Arepera Nocturna Pérez Bonalde*, *Cerrajería 24/7 Gato Negro*, *Farmacia Popular Ruperto Lugo*) con fotos temáticas, referencias criollas reales y 8 ofertas con variedad de planes y boosts.
- [ ] **Step 4: Escribir la migración SQL de Supabase (`YYYYMMDDHHMMSS_encatia_core_schema.sql`)**
  Incluir cabecera con fecha/hora real `-04:00`, tablas, índices, RLS estricto, trigger que impide al comerciante auto-asignarse `vip`/`is_verified`/`is_boosted`, RPC `record_business_metric_rpc` y `NOTIFY pgrst, 'reload schema';`.
- [ ] **Step 5: Ejecutar pruebas y checks estáticos**
  Run: `npx vitest run src/data/__tests__/ && npx tsc --noEmit && npx oxlint`
  Expected: PASS.
- [ ] **Step 6: Commit**
  `git commit -m "feat(data): add dual Demo/Supabase repository, Catia seed catalog and PostgreSQL RLS migration"`

---

### Task 4: Componentes Base Rústico-Urbanos, Layout y Portal Público (`/` y `/comercio/:slug`)

**Files:**
- Create: `src/components/ui/Button.tsx`, `src/components/ui/Badge.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/DataTable.tsx`
- Create: `src/components/layout/AppShell.tsx`, `src/components/layout/AiposFooterBanner.tsx`
- Create: `src/features/directory/OfferCard.tsx`, `src/features/directory/BusinessCard.tsx`
- Create: `src/features/directory/HomePage.tsx`, `src/features/directory/BusinessDetailPage.tsx`
- Create: `src/features/onboarding/PublishBusinessPage.tsx`
- Test: `src/features/directory/__tests__/HomePage.test.tsx`

**Interfaces:**
- Consumes: `src/data/queries.ts`, `src/store/useAppStore.ts`, `src/components/brand/EnCatiaLogo.tsx`, `src/domain/time-caracas.ts`
- Produces:
  - `<DataTable columns data searchPlaceholder filterSlot />` (paginación + filtros + acciones `MoreVertical` reutilizable para Merchant y Admin)
  - `<HomePage />`, `<BusinessDetailPage />`, `<PublishBusinessPage />`

- [ ] **Step 1: Escribir test de integración que falla para `HomePage`**
  Verificar en `src/features/directory/__tests__/HomePage.test.tsx`:
  - Renderiza sección **"OFERTAS CALIENTES HOY"** con la oferta boosteada/VIP en primer lugar y su badge rojo.
  - Filtrar por sub-sector (`perez-bonalde`) y por categoría (`talleres`) filtra dinámicamente la grilla de comercios.
  - Hacer clic en *"Chat directo"* llama a `openChat` con el `businessId` y `offerId` correspondientes.
- [ ] **Step 2: Ejecutar Vitest y confirmar FAIL**
  Run: `npx vitest run src/features/directory/__tests__/HomePage.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Implementar UI kit rústico-urbano (`Button`, `Badge`, `Dialog`, `DataTable`), `AppShell`, `AiposFooterBanner` y las páginas públicas**
  Asegurar fidelidad visual con el prototipo aprobado: fondo concreto `#E3E6EA` (Light) / `#121417` (Dark), bordes nítidos `#121417`, sellos inclinados `#D90429` (`2x1 HOY`, `VIP`, `-30% FLASH`), badge `• Abierto` en `UTC-4`, badges de pago (`Pago Móvil`, `Cashea`), modal de cupón `ENCATIA-XXXX` y banner/modal **AIPOS Express**.
- [ ] **Step 4: Ejecutar pruebas y checks estáticos**
  Run: `npx vitest run src/features/directory/__tests__/ && npx tsc --noEmit && npx oxlint`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "feat(directory): build rustic-urban public Home, Business Showcase detail and AIPOS Express funnel"`

---

### Task 5: Chat Directo Híbrido (Web en Vivo + WhatsApp Trazable)

**Files:**
- Create: `src/features/chat/ChatDrawer.tsx`
- Test: `src/features/chat/__tests__/ChatDrawer.test.tsx`

**Interfaces:**
- Consumes: `src/store/useAppStore.ts`, `src/data/queries.ts`, `src/domain/offer-ranking.ts`
- Produces: `<ChatDrawer />` montado globalmente en `AppShell`

- [ ] **Step 1: Escribir test de integración que falla para `ChatDrawer`**
  Verificar en `src/features/chat/__tests__/ChatDrawer.test.tsx`:
  - Al abrir para un comercio con oferta, muestra el mensaje de bienvenida del local y el banner contextual de la oferta (`coupon_code`).
  - Al escribir nombre y mensaje y enviar, el mensaje aparece inmediatamente en el hilo y actualiza el contador `chats_started`.
  - Al hacer clic en **"Seguir por WhatsApp"**, registra `whatsapp_click` y genera el enlace `https://wa.me/58...` con el texto pre-llenado.
- [ ] **Step 2: Ejecutar Vitest y confirmar FAIL**
  Run: `npx vitest run src/features/chat/__tests__/ChatDrawer.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Implementar `src/features/chat/ChatDrawer.tsx`**
  Soportar respuestas rápidas sugeridas (*"¿Tienen disponibilidad hoy?"*, *"¿Aceptan Pago Móvil / Cashea?"*, *"¿Dónde exactamente quedan?"*), persistencia de identidad del visitante en `localStorage`, y suscripción Realtime cuando el repositorio activo sea Supabase.
- [ ] **Step 4: Ejecutar pruebas y checks estáticos**
  Run: `npx vitest run src/features/chat/__tests__/ && npx tsc --noEmit && npx oxlint`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "feat(chat): implement hybrid live Web Chat drawer with trackable WhatsApp bridge"`

---

### Task 6: Panel del Comerciante (`/mi-negocio`)

**Files:**
- Create: `src/features/merchant/MerchantDashboardPage.tsx`
- Create: `src/features/merchant/ShowcaseForm.tsx`
- Create: `src/features/merchant/OfferFormModal.tsx`
- Test: `src/features/merchant/__tests__/MerchantDashboardPage.test.tsx`

**Interfaces:**
- Consumes: `src/data/queries.ts`, `src/domain/schemas.ts`, `src/components/ui/DataTable.tsx`
- Produces: `<MerchantDashboardPage />`

- [ ] **Step 1: Escribir test de integración que falla para `MerchantDashboardPage`**
  Verificar en `src/features/merchant/__tests__/MerchantDashboardPage.test.tsx`:
  - Muestra los 4 KPIs reales del comercio (`Vistas de ficha`, `Vistas de ofertas`, `Clics WhatsApp`, `Chats iniciados`).
  - Permite crear una nueva oferta validada con Zod y verla reflejada en la lista con código `ENCATIA-XXXX`.
  - Permite responder una conversación desde la pestaña **Chat en Vivo** y ver la respuesta persistida.
- [ ] **Step 2: Ejecutar Vitest y confirmar FAIL**
  Run: `npx vitest run src/features/merchant/__tests__/MerchantDashboardPage.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Implementar `MerchantDashboardPage.tsx`, `ShowcaseForm.tsx` y `OfferFormModal.tsx`**
  - Todo formulario con `react-hook-form` + `zod` (`form.setError` en fallos).
  - Pestaña **AIPOS Express** explicando tarifa mínima de afiliado + botón directo que registra el lead en `aipos_leads`.
- [ ] **Step 4: Ejecutar pruebas y checks estáticos**
  Run: `npx vitest run src/features/merchant/__tests__/ && npx tsc --noEmit && npx oxlint`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "feat(merchant): build mobile-first merchant showcase, offers, live chat inbox and metrics portal"`

---

### Task 7: Panel Admin / Fuerza de Ventas en Campo (`/admin`), Sticker QR y CRM AIPOS Express

**Files:**
- Create: `src/features/admin/AdminPage.tsx`
- Create: `src/features/admin/QuickFieldRegisterForm.tsx`
- Create: `src/features/admin/StickerQrPrinter.tsx`
- Modify: `src/App.tsx` (enrutamiento completo de los 3 portales)
- Test: `src/features/admin/__tests__/AdminPage.test.tsx`

**Interfaces:**
- Consumes: `src/data/queries.ts`, `src/domain/schemas.ts`, `src/components/ui/DataTable.tsx`, `src/components/brand/EnCatiaLogo.tsx`
- Produces: `<AdminPage />`, `<StickerQrPrinter />`, rutas completas en `src/App.tsx`

- [ ] **Step 1: Escribir test de integración que falla para `AdminPage`**
  Verificar en `src/features/admin/__tests__/AdminPage.test.tsx`:
  - Alta rápida en calle crea un comercio nuevo en el repositorio con teléfono normalizado y slug único.
  - Tabla de comercios (`DataTable`) permite abrir menú `MoreVertical` y alternar `Verificado en persona` o subir plan a `vip`.
  - Tabla de ofertas permite activar `Boost Flash` y reflejar el cambio en el ranking.
  - Generador de Sticker QR renderiza el código QR apuntando a `/comercio/:slug` y el nombre del negocio.
- [ ] **Step 2: Ejecutar Vitest y confirmar FAIL**
  Run: `npx vitest run src/features/admin/__tests__/AdminPage.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Implementar `AdminPage.tsx`, `QuickFieldRegisterForm.tsx`, `StickerQrPrinter.tsx` y conectar `src/App.tsx`**
  - `StickerQrPrinter`: diseño listo para imprimir (`@media print`) en versión Asfalto Oscuro y Concreto Claro con el Logo v2, código QR vectorizado (`qrcode.react`) y copy *"ESTAMOS enCatia — Escanea para ver nuestras ofertas"*.
  - Todas las tablas (`Comercios`, `Ofertas & Boosts`, `Leads AIPOS Express`) usan `DataTable` con paginación, filtros y acciones `MoreVertical`.
- [ ] **Step 4: Ejecutar suite completa + Compuerta Final de QA**
  Run: `npx oxlint && npx tsc --noEmit && npm run test && npm run build`
  Expected: PASS en los 4 comandos con 0 errores.
- [ ] **Step 5: Consolidación de Memoria (Fase 5 SDD)**
  Actualizar `CHANGELOG.md`, crear memoria base `.brain/` (`architecture.md`, `decision_log.md`, `roadmap.md`) y sincronizar documentación.
- [ ] **Step 6: Commit**
  `git commit -m "feat(admin): add field quick-register, VIP/Boost manager, printable QR stickers and AIPOS leads CRM"`
