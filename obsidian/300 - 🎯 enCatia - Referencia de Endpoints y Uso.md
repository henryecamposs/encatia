---
title: 📡 Referencia de Endpoints, Servicios y Persistencia
project: enCatia
updated: "2026-12-01 21:23:03-04:00"
tags: [apis, servicios, postgrest, gotrue, garage-s3, hooks, stores, zustand, persistencia]
type: api-referencia
---

# 📡 Referencia de Endpoints, Servicios y Persistencia

## 📌 Información Extraída del Repositorio, Entorno (`.env`) y Cerebro (`.brain/`)

### 💾 1. Capa de Persistencia Dual (`src/data/`)
- **Contrato Único:** `src/data/repository.ts` (`EnCatiaRepository`).
- **Modo Producción:** `src/data/supabase-client.ts` + `src/data/supabase-repository.ts` consumiendo PostgREST (`/rest/v1/*`) y GoTrue (`/auth/v1/*`) sobre PostgreSQL 17 + PostGIS 3.5 en VPS Linveo (`https://api.esmasbarato.com`).
- **Modo Demo Offline:** `src/data/demo-repository.ts` + `src/data/seed-catia.ts` + `src/data/seed-geo-scanner.ts` en `localStorage` con autorrecuperación ante JSON corrupto.
- **Cliente de Medios WebP:** `src/data/media-upload.ts` hacia `POST /media/v1/upload` (`folder`: `esmasbarato` | `portadas` | `productos`).

### 🗄️ 2. Tablas, RPCs y Migraciones SQL (`supabase/migrations/`)
- `supabase/migrations/20261129193752_encatia_core_schema.sql`
- `supabase/migrations/20261130085000_hub_multizona_v2.sql`
- `supabase/migrations/20261201095652_geo_scanner_schema.sql`
- `supabase/migrations/20261201180630_engagement_leads_owner_socials.sql`
- `supabase/migrations/20261201190300_geo_anchors_landmark_block.sql`
- `supabase/migrations/20261201192500_linveo_fullstack_rls_and_pin_rpcs.sql`
- `supabase/migrations/20261202004800_admin_registration_rpc.sql`
- `supabase/migrations/20261202010000_merchants_table_and_recovery_rpcs.sql`
- `supabase/migrations/20261202090500_blocks_100m_and_scan_history.sql`
- `supabase/migrations/20261202093000_google_business_reviews_and_full_data.sql`
- `supabase/migrations/20261202093500_seo_national_geo_library_and_gbp.sql`
- **RPCs Clave:** `upsert_raw_business_rpc` (deduplicación PostGIS `<15m` + trigram `>85%`), `toggle_business_like_rpc`, `record_business_metric_rpc`, `get_business_metrics_summary_rpc`, y RPCs `SECURITY DEFINER` autenticados por `whatsapp + quick_pin` en `20261201192500_linveo_fullstack_rls_and_pin_rpcs.sql`.

### 🎣 3. Hooks de React Query (`src/data/queries.ts`)
- **Territorio y Multi-Tenant:** `useGeoStates`, `useUpsertGeoStateMutation`, `useZones`, `useResolvedZone`, `useResolvedTenant`, `useUpsertZoneMutation`, `useGeoSectors`, `useGeoBlocks`, `useGeoAnchors`, `useRawBusinesses`.
- **Directorio, Ofertas, Chat y Engagement:** Consultas y mutaciones sobre `businesses`, `businessBySlug`, `rankedOffers`, `allOffers`, `conversations`, `messages`, `metrics`, `reviews`, `capturedLeads` y `aiposLeads`.

### 📦 4. Store Global de Cliente (`src/store/useAppStore.ts`)
- Zustand v5 gestionando `theme`, `filters`, `merchantSession`, `adminAuthenticated`, `visitorIdentity` (`deviceId`), `favoriteBusinessIds`, `favoriteOfferIds`, `likedBusinessIds`, `revealedOfferIds`, `activeZoneSlug`, `activeStateSlug`, `stateHeaderZoneFilter`, `welcomeSplashOpen`, `chatTarget`, `reviewModalTarget`, `couponLeadModalTarget`, `imageViewer`, `notifications` y `globalTags`.

---

## 🤖 Análisis y Recomendaciones de la IA (Tech Lead Assessment)
- **Seguridad en Mutaciones de Comerciantes:** El acceso por PIN rápido en `/mi-negocio` sin cuenta GoTrue individual exige que toda mutación de producción pase exclusivamente por los RPCs `SECURITY DEFINER` definidos en `20261201192500`, manteniendo cerradas las políticas RLS directas para `anon`.
- **Consistencia de Caché:** `queryKeys` centralizado permite invalidaciones precisas tras moderar ofertas, editar cercos geográficos o migrar prospectos a comercios activos.
