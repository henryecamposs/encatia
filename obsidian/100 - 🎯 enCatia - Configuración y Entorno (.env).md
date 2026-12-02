---
title: ⚙️ Configuración y Entorno (.env)
project: enCatia
updated: "2026-12-01 21:23:03-04:00"
tags: [entorno, configuración, variables, scripts, rutas-api, linveo]
type: configuración
---

# ⚙️ Configuración del Entorno, Rutas API y Variables (`.env`)

## 📌 Información Extraída del Repositorio, Entorno (`.env`) y Cerebro (`.brain/`)
- **Archivos de entorno presentes:** Solo plantillas sanitizadas (`.env.example` y `infra/esmasbarato-vps/.env.example`); los archivos reales `.env` / `.env.local` están protegidos en `.gitignore`.
- **Zona Horaria Obligatoria:** `America/Caracas` (`UTC-4`) tanto en el contenedor `esmasbarato-postgis` como en `src/domain/time-caracas.ts`.

### 🔑 Matriz de Variables de Entorno Detectadas
#### 📄 Archivo `.env.example`
| Variable | Valor (Sanitizado) | Estado |
| :--- | :--- | :--- |
| `VITE_DATA_MODE` | `production` | ✅ Plantilla |
| `VITE_ESMASBARATO_API_URL` | `https://api.esmasbarato.com` | ✅ Plantilla |
| `VITE_ESMASBARATO_ANON_KEY` | `CHANGE_ME_SIGNED_ANON_JWT` *(plantilla)* | ✅ Plantilla |
| `VITE_MEDIA_UPLOAD_URL` | `https://api.esmasbarato.com/media/v1/upload` | ✅ Plantilla |
| `VITE_SCANNER_API_URL` | `https://api.esmasbarato.com/scanner/v1` | ✅ Plantilla |
| `VITE_ENCATIA_SALES_WHATSAPP` | `584143662876` | ✅ Plantilla |

#### 📄 Archivo `infra/esmasbarato-vps/.env.example`
| Variable | Valor (Sanitizado) | Estado |
| :--- | :--- | :--- |
| `TZ` | `America/Caracas` | ✅ Plantilla |
| `POSTGRES_DB` | `esmasbarato` | ✅ Plantilla |
| `POSTGRES_USER` | `postgres` | ✅ Plantilla |
| `POSTGRES_PASSWORD` | `CHANGE_ME_STRONG_PG_PASSWORD` *(plantilla)* | ✅ Plantilla |
| `AUTHENTICATOR_USER` | `auth...ator` | ✅ Plantilla |
| `AUTHENTICATOR_PASSWORD` | `CHANGE_ME_STRONG_AUTH_PASSWORD` *(plantilla)* | ✅ Plantilla |
| `JWT_SECRET` | `CHANGE_ME_64_CHAR_HEX_JWT_SECRET` *(plantilla)* | ✅ Plantilla |
| `ANON_JWT` | `CHANGE_ME_SIGNED_ANON_JWT` *(plantilla)* | ✅ Plantilla |
| `SERVICE_ROLE_JWT` | `CHANGE_ME_SIGNED_SERVICE_ROLE_JWT` *(plantilla)* | ✅ Plantilla |
| `GARAGE_RPC_SECRET` | `CHANGE_ME_64_CHAR_HEX_RPC_SECRET` *(plantilla)* | ✅ Plantilla |
| `GARAGE_S3_BUCKET` | `esmasbarato-media` | ✅ Plantilla |
| `GARAGE_S3_ACCESS_KEY_ID` | `CHANGE_ME_GARAGE_ACCESS_KEY` *(plantilla)* | ✅ Plantilla |
| `GARAGE_S3_SECRET_ACCESS_KEY` | `CHANGE_ME_GARAGE_SECRET_KEY` *(plantilla)* | ✅ Plantilla |
| `ADMIN_EMAIL` | `admin@esmasbarato.com` | ✅ Plantilla |
| `ADMIN_PASSWORD` | `CHANGE_ME_ADMIN_PASSWORD` *(plantilla)* | ✅ Plantilla |
| `GOOGLE_PLACES_API_KEY` | *[Vacío]* | ✅ Plantilla |
| `PLACES_DAILY_QUOTA_MAX` | `250` | ✅ Plantilla |
| `SEARCH_API_KEY` | *[Vacío]* | ✅ Plantilla |
| `IG_USERNAME` | *[Vacío]* | ✅ Plantilla |
| `IG_SESSION_FILE` | *[Vacío]* | ✅ Plantilla |

### 🌐 Rutas del API Gateway Unificado (`https://api.esmasbarato.com`)
- `GET /health` → Estado del Nginx Gateway (`esmasbarato-gateway:8080`).
- `/rest/v1/*` → `esmasbarato-postgrest:3000` (tablas relacionales, PostGIS y RPCs).
- `/auth/v1/*` → `esmasbarato-auth:9999` (GoTrue JWT Admin para `/admin`).
- `/scanner/v1/*` → `esmasbarato-orchestrator:3040` (colas BullMQ de escaneo comercial `200m`).
- `POST /media/v1/upload` → `esmasbarato-media:3050` (optimización `sharp` WebP sin EXIF hacia Garage S3).
- `GET /media/{folder}/{key}.webp` → Entrega pública desde Garage S3 (`esmasbarato/`, `portadas/`, `productos/`) con caché inmutable (`max-age=31536000`).
- `GET /media/v1/health` → Verificación de salud del bucket `esmasbarato-media`.

### 📜 Scripts de Ejecución (`package.json`)
- `npm run dev`: `vite`
- `npm run seo:sitemap`: `node scripts/20261202_095230_generate_seo_sitemap.mjs`
- `npm run build`: `npm run seo:sitemap && tsc --noEmit && vite build`
- `npm run preview`: `vite preview`
- `npm run test`: `vitest run`
- `npm run test:watch`: `vitest`
- `npm run lint`: `oxlint src`
- `npm run typecheck`: `tsc --noEmit`
- `npm run seed:geo`: `npx tsx --tsconfig tsconfig.json scripts/20261201_234100_generate_venezuela_geo_seed.mts`

---

## 🤖 Análisis y Recomendaciones de la IA (Tech Lead Assessment)
- **Higiene de Secretos:** El repositorio no versiona credenciales reales. Al aprovisionar Linveo, generar `JWT_SECRET` y `GARAGE_RPC_SECRET` con `openssl rand -hex 32` y firmar `ANON_JWT` / `SERVICE_ROLE_JWT` con ese mismo secreto.
- **Compatibilidad de Variables Frontend:** `src/data/supabase-client.ts` prioriza `VITE_ESMASBARATO_API_URL` y `VITE_ESMASBARATO_ANON_KEY`, manteniendo compatibilidad con despliegues en Cloudflare Pages y fallback automático a modo demo si se omite configuración.
- **Riesgo Operativo a Vigilar:** En el primer arranque de Garage S3 (`20261201_192700_init_linveo_stack.sh`), las llaves `GARAGE_S3_ACCESS_KEY_ID` y `GARAGE_S3_SECRET_ACCESS_KEY` deben copiarse al `.env` del servidor y reiniciar `esmasbarato-media` para habilitar subidas reales.
