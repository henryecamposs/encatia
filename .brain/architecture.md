# Arquitectura del Proyecto — `enCatia` / Hub `esmasbarato.com`

> **Última actualización:** `2026-12-03` (`America/Caracas`, `UTC-4`) · **Versión:** `0.9.10`

## 1. Stack Tecnológico Principal
- **Frontend SPA:** React 19 + TypeScript Strict (`tsc --noEmit`) + Vite 6 (`vite.config.ts`) + Tailwind CSS v4 + React Router DOM v7 + Service Worker (`public/sw.js`, `src/sw-register.ts`, `public/_headers`).
- **Estado y Datos:** `@tanstack/react-query` v5 (`5 min` frescura / `24 h` retención mediante `src/data/query-persister.ts`) + `zustand` v5 (`src/store/useAppStore.ts` para estado de UI, filtros, sesión comerciante por PIN, identidad persistente por `device_id`, favoritos, likes y tema).
- **Formularios y Tablas:** `react-hook-form` + `zod` (`@hookform/resolvers`) + `@tanstack/react-table` (`src/components/ui/DataTable.tsx` con búsqueda, paginación y menú de acciones `MoreVertical`).
- **Mapas Geográficos:** `leaflet` + `react-leaflet` (`ZoneMapPicker.tsx`, cerco manual en `ZonesMasterPanel.tsx`, pin de anclas `LANDMARK` en `GeoTreeSelector.tsx`).
- **Calidad y Testing:** `oxlint` (`0` advertencias, `0` errores en `106` archivos `src/` + `functions/`), `vitest` + `@testing-library/react` + `jsdom` (`18` suites / `63` pruebas activas).

## 2. Arquitectura Modular (`src/`)
- `src/domain/`: Reglas puras del negocio sin dependencias UI:
  - `types.ts`, `schemas.ts`, `constants.ts`
  - `message-templates.ts`: Motor de **21 plantillas programables** (WhatsApp, Email y Redes Sociales) con interpolación de variables `{{...}}` y helpers de compartición/envío.
  - `time-caracas.ts`: Disciplina horaria estricta `America/Caracas` (`UTC-4`).
  - `offer-ranking.ts`: Algoritmo de prioridad para Ofertas Calientes (Boost / VIP / vigencia).
  - `reputation.ts`: Identificador de dispositivo (`dev_...`), metadatos del navegador y calculador Bayesiano `1.0–5.0 ★`.
  - `geo-scanner.ts`: Resolución Multi-Tenant por subdominio (`national`, `state`, `zone`), grilla `200m` y heurística comercial.
  - `image-compress.ts`: Compresión client-side a WebP (`< 300 KB`, máx `1280px`).
- `src/data/`: Capa de Datos Real (Cero Semilla/Fallbacks en Producción):
  - `supabase-client.ts` + `supabase-repository.ts`: Cliente PostgREST/GoTrue apuntando exclusivamente al stack propio en Linveo (`VITE_ESMASBARATO_API_URL` / `VITE_ESMASBARATO_ANON_KEY`, `.env.production`), sin `DemoLocalRepository` ni fallbacks silenciosos en producción (`DemoLocalRepository` desacoplado únicamente hacia `src/test/setup.ts`).
  - `query-persister.ts`: Persistencia controlada de React Query en `localStorage` (`5 min` frescura / `24 h` retención) ligada a `__APP_BUILD_ID__`.
  - `media-upload.ts`: Subida hacia Garage S3 (`VITE_MEDIA_UPLOAD_URL`) organizada en `esmasbarato/`, `portadas/` y `productos/`.
  - `queries.ts`: Hooks centralizados de React Query (`queryKeys` + `useQuery` / `useMutation`).
- `src/features/`: Módulos funcionales por rol y vista:
  - `messaging/`: `useProgrammedMessenger.ts` (despacho universal `wa.me` / `mailto:` / `navigator.share` / redes con registro obligatorio en `outbound_message_logs`) y `SocialShareBar.tsx`.
  - `directory/` (`/` · `/comercio/:slug` · `/explorar` · `/estado/:stateSlug` · `/zona/:zoneSlug` · `/zona/:zoneSlug/sector/:sectorSlug` · `/referencia/:anchorSlug` · `/categoria/:categorySlug` · `/tag/:tagSlug`): `HomePage`, `ExploreVenezuelaPage`, `BusinessDetailPage`, `DirectoryFiltersControls`, `OfferCard`, `BusinessCard`, `CompactBusinessCard`, `CouponRevealModal`, `ReviewModal`, `FavoritesDrawer`.
- **Cloudflare Pages Edge (`functions/`):** `_middleware.ts` (SSR semántico `<head>` + `#root` + JSON-LD `@graph` + anti Soft-404), `sitemap.xml.ts` (Sitemap Index vivo), `sitemap-live.xml.ts`, `llms.txt.ts`, `llms-full.txt.ts` y `api/indexnow.ts` conectados a `api.esmasbarato.com`.
  - `chat/`: `ChatDrawer` (Chat Directo Híbrido trazable + buzón interno comunitario) y `MyMessagesDrawer`.
  - `onboarding/` (`/publicar`): `PublishBusinessPage` (registro con planes anuales/mensuales, PIN rápido y gracia de 3 días).
  - `merchant/` (`/mi-negocio`): `MerchantDashboardPage`, `ShowcaseForm` (vitrina, horario semanal, productos con foto, redes `+seguidores`, visibilidad y datos del propietario), `OfferFormModal`.
  - `admin/` (`/admin`): `AdminPage`, `QuickFieldRegisterForm`, `StickerQrPrinter`, `ZonesMasterPanel`, `GeoTreeSelector`, `GeoScannerPanel`, `MessagingTemplatesPanel` (Cola de Envíos Móvil, Plantillas Programables con `Enviar prueba` y Bitácora del Navegador).
  - `legal/` (`/terminos` y gate `?aceptar_terminos=1`): `TermsPage`, `TermsAcceptanceGate`.
- `src/components/`: `brand/` (`EnCatiaLogo`, `LocalNetworkLogo`), `layout/` (`AppShell`, `ZoneWelcomeSplash`, `AiposFooterBanner`, `AiposLeadModal`), `ui/` (`Badge`, `Button`, `DataTable`, `Dialog`, `ImageUploadField`, `ImageViewerModal`, `SectionPagination`, `ZoneMapPicker`).

## 3. Multi-Tenant por Subdominio (`esmasbarato.com`)
- `esmasbarato.com` (`mode: 'national'`): Splash nacional desde `geo_states` + `zones`.
- `encaracas.esmasbarato.com` (`mode: 'state'`): Modal de zonas del estado + `<select>` superior de **Zonas**.
- `encatia.esmasbarato.com` (`mode: 'zone'`): Entrada directa sin modal inicial + `<select>` superior de **Sectores**, conservando *"Más zonas"* en el menú de 3 líneas.

## 4. Infraestructura Unificada Propia en VPS Linveo (Cero Supabase Cloud)
- **Directorio IaC:** `infra/esmasbarato-vps/` → `/opt/esmasbarato-stack/` (aislado de `/opt/aipos-stack/`, dominio `https://api.esmasbarato.com`).
- **Contenedores Docker (`docker-compose.yml`):**
  - `esmasbarato-postgis` (`postgis/postgis:17-3.5-alpine`), `esmasbarato-postgrest` (`v12.2.3`), `esmasbarato-auth` (`supabase/gotrue:v2.158.1`), `esmasbarato-redis` (`7.4-alpine`).
  - `esmasbarato-garage` (`dxflrs/garage:v1.0.1`) + `esmasbarato-media` (`services/media-storage/`, Node 22 + Fastify + `sharp` + `@aws-sdk/client-s3`) para almacenamiento S3 WebP en `esmasbarato/`, `portadas/` y `productos/`.
  - `esmasbarato-gosom` (`gosom/google-maps-scraper`), `esmasbarato-enricher` (`services/geo-scanner/enricher/`, Python FastAPI + `crawl4ai` + `instaloader`), `esmasbarato-orchestrator` (`services/geo-scanner/orchestrator/`, Node 22 + BullMQ).
  - `esmasbarato-gateway` (`nginx:1.27-alpine`) detrás de Traefik.
- **Migraciones SQL (`supabase/migrations/`):** 6 migraciones versionadas en orden estricto tras `infra/esmasbarato-vps/init/00_bootstrap_roles_auth.sql`.
