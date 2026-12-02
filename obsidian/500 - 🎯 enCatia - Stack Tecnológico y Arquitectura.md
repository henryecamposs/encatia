---
title: 🏛️ Stack Tecnológico y Arquitectura
project: enCatia
tags: [stack, arquitectura, estructura, src]
type: arquitectura
---

# 🏛️ Stack Tecnológico y Arquitectura

## 📌 Resumen de Arquitectura (.brain/knowledge/architecture.md)
# Arquitectura del Proyecto — `enCatia` / Hub `esmasbarato.com`

> **Última actualización:** `2026-12-01` (`America/Caracas`, `UTC-4`) · **Versión:** `0.9.1`

## 1. Stack Tecnológico Principal
- **Frontend SPA:** React 19 + TypeScript Strict (`tsc --noEmit`) + Vite 6 (`vite.config.ts`) + Tailwind CSS v4 + React Router DOM v7.
- **Estado y Datos:** `@tanstack/react-query` v5 (caché y mutaciones de repositorio) + `zustand` v5 (`src/store/useAppStore.ts` para estado de UI, filtros, sesión comerciante por PIN, identidad persistente por `device_id`, favoritos, likes y tema).
- **Formularios y Tablas:** `react-hook-form` + `zod` (`@hookform/resolvers`) + `@tanstack/react-table` (`src/components/ui/DataTable.tsx` con búsqueda, paginación y menú de acciones `MoreVertical`).
- **Mapas Geográficos:** `leaflet` + `react-leaflet` (`ZoneMapPicker.tsx`, cerco manual en `ZonesMasterPanel.tsx`, pin de anclas `LANDMARK` en `GeoTreeSelector.tsx`).
- **Calidad y Testing:** `oxlint` (101 reglas en `src/`), `vitest` + `@testing-library/react` + `jsdom` (11 suites / 36 pruebas activas).

## 2. Arquitectura Modular (`src/`)
- `src/domain/`: Reglas puras del negocio (`types.ts`, `schemas.ts`, `constants.ts`, `time-caracas.ts`, `offer-ranking.ts`, `reputation.ts`, `geo-scanner.ts`, `image-compress.ts`).
- `src/data/`: Capa de Datos Dual (`EnCatiaRepository` → `DemoLocalRepository` en `localStorage` vs `SupabaseRepository` contra PostgREST/GoTrue en Linveo) + `media-upload.ts` (Garage S3 WebP) + `queries.ts` (React Query v5).
- `src/features/`: Módulos por dominio: `directory/` (`HomePage`, `BusinessDetailPage`, `OfferCard`, `BusinessCard`, `CompactBusinessCard`, `CouponRevealModal`, `ReviewModal`, `FavoritesDrawer`), `chat/` (`ChatDrawer`, `MyMessagesDrawer`), `onboarding/` (`PublishBusinessPage`), `merchant/` (`MerchantDashboardPage`, `ShowcaseForm`, `OfferFormModal`), `admin/` (`AdminPage`, `QuickFieldRegisterForm`, `StickerQrPrinter`, `ZonesMasterPanel`, `GeoTreeSelector`, `GeoScannerPanel`) y `legal/` (`TermsPage`).
- `src/components/`: `brand/`, `layout/` (`AppShell`, `ZoneWelcomeSplash`, `AiposFooterBanner`, `AiposLeadModal`) y `ui/` (`Badge`, `Button`, `DataTable`, `Dialog`, `ImageUploadField`, `ImageViewerModal`, `SectionPagination`, `ZoneMapPicker`).

## 3. Infraestructura Unificada Propia en VPS Linveo (Cero Supabase Cloud)
- **Directorio IaC:** `infra/esmasbarato-vps/` → `/opt/esmasbarato-stack/` (aislado de `/opt/aipos-stack/`, API `https://api.esmasbarato.com`).
- **Servicios:** `esmasbarato-postgis` (PostgreSQL 17 + PostGIS 3.5), `esmasbarato-postgrest`, `esmasbarato-auth` (GoTrue), `esmasbarato-redis`, `esmasbarato-garage` (S3), `esmasbarato-media` (`services/media-storage/`, Fastify + `sharp`), `esmasbarato-gosom`, `esmasbarato-enricher` (Python FastAPI), `esmasbarato-orchestrator` (Node BullMQ) y `esmasbarato-gateway` (Nginx).
- **Rutas SPA (`src/App.tsx`):** `/` · `/comercio/:slug` · `/publicar` · `/mi-negocio` · `/admin` · `/terminos`.


## 📁 Inventario de Módulos Detectados en `src/`
* **Vistas / Pantallas**: 0 archivos detectados.
* **Stores Globales (Zustand)**: 0 módulos detectados.
* **Hooks Personalizados**: 0 módulos detectados.
* **Módulos de Librería (`src/lib/`)**: 0 módulos detectados.

---
## 🤖 Análisis de la IA: Evaluación de Arquitectura
* **Separación de Responsabilidades**: La arquitectura modular organizada por roles y dominios facilita la incorporación de nuevas pantallas sin colisionar con componentes existentes.
* **Flexibilidad Universal**: La combinación de Expo con React Router DOM garantiza compatibilidad multiplataforma eficiente en Web, iOS y Android.

---
## 🔗 Referencias Relacionadas
[[000 - 🎯 enCatia - Visión General|🎯 Visión General]]
