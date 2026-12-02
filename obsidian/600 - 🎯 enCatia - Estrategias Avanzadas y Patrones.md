---
title: ⚡ Estrategias Avanzadas y Patrones
project: enCatia
updated: "2026-12-01 21:23:03-04:00"
tags: [estrategias, zustand, react-query, postgis, webp, rendimiento]
type: optimización
---

# ⚡ Estrategias Avanzadas, Patrones y Rendimiento

## 📌 Información Extraída del Repositorio, Entorno (`.env`) y Cerebro (`.brain/`)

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

### 🚀 Patrones Técnicos Destacados
1. **Doble Optimización WebP (Cliente + Servidor):** `src/domain/image-compress.ts` reduce la foto en el dispositivo (`< 300 KB`, máx `1280px`) y `services/media-storage/` (`sharp`) vuelve a validar, eliminar EXIF y emitir WebP inmutable en Garage S3.
2. **Code-Splitting Manual en Vite (`vite.config.ts`):** Chunks separados para `react`, `tanstack`, `forms`, `leaflet`, `supabase` e `icons`.
3. **Deduplicación Espacial PostGIS + Trigramas:** `upsert_raw_business_rpc` evita duplicar locales combinando `place_id`, proximidad `< 15m` y similitud `pg_trgm > 85%`, calculando referencias automáticas a anclas `< 300m`.
4. **Identidad Sin Fricción (`device_id`):** Permite registrar leads `coupon_reveal`, likes idempotentes y favoritos sin forzar registro ni login previo del comprador.
5. **Disciplina Horaria `America/Caracas` (`UTC-4`):** Centralizada en `src/domain/time-caracas.ts` para estado *"Abierto ahora"* y vencimiento de Ofertas Calientes.

---

## 🤖 Análisis y Recomendaciones de la IA (Tech Lead Assessment)
- **Resiliencia en Redes Móviles:** La combinación de WebP inmutable, `staleTime: 20s` y recuperación automática de `localStorage` ofrece una UX fluida incluso en conexiones 3G/4G intermitentes de Caracas.
- **Escalabilidad Multi-Zona:** La resolución por subdominio (`resolveTenantContext`) permite habilitar nuevas zonas (`enChacao`, `enPetare`, `enLaGuaira`) solo agregando registros en `zones` y DNS wildcard sin recompilar el frontend.
