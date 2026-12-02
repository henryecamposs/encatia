---
title: ⚡ Estrategias Avanzadas y Patrones
project: enCatia
tags: [estrategias, zustand, react-query, rendimiento, animación, optimización]
type: optimización
---

# ⚡ Estrategias Avanzadas, Funciones Especiales y Rendimiento

## 📌 Gestión de Estado y Comportamiento (.brain/knowledge/state_and_behavior.md)
# Gestión de Estado y Comportamiento — `enCatia` / Hub `esmasbarato.com`

> **Última actualización:** `2026-12-01` (`America/Caracas`, `UTC-4`)

## 1. Separación Estricta de Estado
- **Estado de Servidor / Repositorio (`@tanstack/react-query` v5 en `src/data/queries.ts`):**
  - `QueryClient` configurado con `staleTime: 20_000` y `retry: 1`.
  - Resuelve automáticamente el repositorio activo mediante `getRepository()`: `SupabaseRepository` cuando existen `VITE_ESMASBARATO_API_URL` + `VITE_ESMASBARATO_ANON_KEY` (y `VITE_DATA_MODE=production`), o `DemoLocalRepository` en modo demo/offline.
  - Claves centralizadas en `queryKeys`: `geoStates`, `zones`, `activeZone`, `tenantContext`, `geoSectors`, `geoBlocks`, `geoAnchors`, `rawBusinesses`, `businesses`, `businessBySlug`, `rankedOffers`, `conversations`, `messages`, `metrics`, `reviews`, `capturedLeads`, `aiposLeads`.
- **Estado Global de Cliente (`zustand` v5 en `src/store/useAppStore.ts`):**
  - **Tema y Navegación:** `theme`, `activeZoneSlug`, `activeStateSlug`, `stateHeaderZoneFilter`, `lastConsultedZoneSlug`, `welcomeSplashOpen`, `hideWelcomeSplash`.
  - **Filtros de Directorio:** `filters` (`query`, `sector`, `category`, `paymentMethod`, `onlyOpenNow`, `onlyVerified`, `onlyDelivery`).
  - **Sesiones:** `merchantSession` (`encatia_merchant_session_v1`, acceso rápido teléfono + PIN), `adminAuthenticated`, `demoRole`.
  - **Engagement e Identidad del Visitante:** `visitorIdentity` (`deviceId` persistente `dev_...`, `token`, `name`, `phone`), `favoriteBusinessIds`, `favoriteOfferIds`, `likedBusinessIds`, `revealedOfferIds`.
  - **Modales y Drawers:** `chatTarget`, `myMessagesOpen`, `favoritesDrawerOpen`, `reviewModalTarget`, `couponLeadModalTarget`, `aiposModalOpen`, `imageViewer`, `notifications`, `globalTags`.

## 2. Flujos Críticos de Comportamiento
- **Chat Directo Híbrido vs Buzón Comunitario:**
  - Comercios verificados registran el hilo en plataforma (`conversations`/`messages`), contabilizan métricas (`chat_start`, `whatsapp_click`) y ofrecen salto a WhatsApp con contexto de oferta.
  - Comercios del **Directorio Comunitario** (no verificados) operan en modo `internalOnly: true` reteniendo mensajes en el buzón interno para incentivar el reclamo y la verificación.
- **Captura de Leads sin Fricción (`CouponRevealModal`):**
  - Los cupones se renderizan enmascarados inicialmente. Al hacer clic en *Descubrir código*, se solicitan datos una sola vez con opción *Omitir y ver código*, registrando siempre el evento `coupon_reveal` ligado a `device_id`.
- **Subida Doble WebP (`ImageUploadField` + `media-upload.ts`):**
  - Compresión previa en el navegador (`image-compress.ts`, `< 300 KB`) y envío a `POST /media/v1/upload` en `esmasbarato-media` (`sharp` → WebP sin EXIF → Garage S3 en `esmasbarato/`, `portadas/` o `productos/`).
- **Resiliencia Offline:** `DemoLocalRepository` detecta y repara automáticamente payloads corruptos en `localStorage` recargando la semilla de Catia + Geo-Scanner sin romper la UI.


---

## 🚀 Estrategias Tecnológicas y Funciones Especiales

### 1. Gestión de Caché e Invalidation Strategies (TanStack React Query v5)
- **Invalidación Selectiva**: Las mutaciones de apuestas (`usePlaceBet`) y transacciones (`useCreateTransaction`) invocan la invalidación de claves de consulta (`wallet-balance`, `transactions-list`) para actualización instantánea sin recarga de página.
- **Stale Time Optimizado**: Se configuran tiempos de expiración diferenciados entre el catálogo de juegos (estático/duradero) y el saldo del usuario (dinámico/reactivo).

### 2. Actualizaciones Optimistas (Optimistic UI Updates)
- Cuando el usuario realiza una jugada o registro de transacción, el estado de Zustand refrena visualmente el saldo antes de confirmar el payload en la base de datos, eliminando la latencia percibida.

### 3. Rendimiento en Listado de Assets con FlashList
- Uso de `@shopify/flash-list` en lugar de `FlatList` estándar para renderizar catálogos de juegos y tablas transaccionales masivas sin caídas de framerate en dispositivos móviles ni en Web.

### 4. Animaciones de Alta Fidelidad y Micro-interacciones
- **React Native Reanimated 4**: Animaciones procesadas a nivel nativo en el UI Thread sin saturar el JS Bridge.
- **NativeWind v4 + Tailwind CSS**: Estilos compilados con utilidades CSS óptimas, garantizando una estética oscura premium sin sobrecarga de runtime.

### 5. Optimización Head & SEO Dinámico
- Integración de `react-helmet-async` para actualizar etiquetas OpenGraph, títulos y descripciones de meta dinámicamente según la vista activa.

---
## 🤖 Análisis de la IA: Patrones de Rendimiento
* **Evaluación de Fluidez**: La integración de FlashList y React Native Reanimated coloca la aplicación en el estándar de apps nativas de alta gama.
* **Sincronización Realtime**: Se recomienda estrechar la integración entre WebSockets de Supabase y las invalidaciones de React Query para asegurar consistencia del balance ante eventos concurrentes.

---
## 🔗 Referencias Relacionadas
[[000 - 🎯 enCatia - Visión General|🎯 Visión General]]
