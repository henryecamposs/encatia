---
title: ⚙️ Configuración y Entorno (.env)
project: enCatia
tags: [entorno, configuración, variables, scripts, rutas-api]
type: configuración
---

# ⚙️ Configuración del Entorno, Rutas API y Variables (.env)

## 📌 Datos Extraídos del Proyecto
* **Categoría**: Frontend Web (Vite / React SPA)
* **Punto de Entrada**: `src/index.ts`

### 🔑 Matriz de Variables de Entorno Detectadas

#### 📄 Archivo `.env`
| Variable | Valor (Sanitizado) | Estado |
| :--- | :--- | :--- |
| `VITE_MASTER_PIN` | `202699` | ✅ Presente |
| `VITE_VAPID_PUBLIC_KEY` | `BOxg...U-_w` | ✅ Presente |
| `ADMIN_SETUP_MASTER_KEY` | `esma...2026` | ✅ Presente |


#### 📄 Archivo `.env.local`
| Variable | Valor (Sanitizado) | Estado |
| :--- | :--- | :--- |
| `VITE_DATA_MODE` | `production` | ✅ Presente |
| `VITE_ESMASBARATO_API_URL` | `https://api.esmasbarato.com` | ✅ Presente |
| `VITE_ESMASBARATO_ANON_KEY` | `eyJh...hO44` | ✅ Presente |
| `VITE_MEDIA_UPLOAD_URL` | `https://api.esmasbarato.com/media/v1/upload` | ✅ Presente |
| `VITE_SCANNER_API_URL` | `https://api.esmasbarato.com/scanner/v1` | ✅ Presente |
| `VITE_ENCATIA_SALES_WHATSAPP` | `584147462136` | ✅ Presente |
| `VITE_TURNSTILE_SITE_KEY` | `0x4A...pLUH` | ✅ Presente |
| `VITE_MASTER_PIN` | `202699` | ✅ Presente |
| `VITE_VAPID_PUBLIC_KEY` | `BOxg...U-_w` | ✅ Presente |


#### 📄 Archivo `.env.example`
| Variable | Valor (Sanitizado) | Estado |
| :--- | :--- | :--- |
| `VITE_DATA_MODE` | `production` | ✅ Presente |
| `VITE_ESMASBARATO_API_URL` | `https://api.esmasbarato.com` | ✅ Presente |
| `VITE_ESMASBARATO_ANON_KEY` | `CHAN..._JWT` | ✅ Presente |
| `VITE_MEDIA_UPLOAD_URL` | `https://api.esmasbarato.com/media/v1/upload` | ✅ Presente |
| `VITE_SCANNER_API_URL` | `https://api.esmasbarato.com/scanner/v1` | ✅ Presente |
| `VITE_PUSH_ENGINE_URL` | `https://api.esmasbarato.com/push/v1` | ✅ Presente |
| `VITE_ENCATIA_SALES_WHATSAPP` | `584147462136` | ✅ Presente |
| `VITE_MASTER_PIN` | `202699` | ✅ Presente |
| `VITE_VAPID_PUBLIC_KEY` | `BOxg...U-_w` | ✅ Presente |
| `ADMIN_SETUP_MASTER_KEY` | `esma...2026` | ✅ Presente |


#### 📄 Archivo `.env.production`
| Variable | Valor (Sanitizado) | Estado |
| :--- | :--- | :--- |
| `VITE_DATA_MODE` | `production` | ✅ Presente |
| `VITE_ESMASBARATO_API_URL` | `https://api.esmasbarato.com` | ✅ Presente |
| `VITE_ESMASBARATO_ANON_KEY` | `eyJh...hO44` | ✅ Presente |
| `VITE_MEDIA_UPLOAD_URL` | `https://api.esmasbarato.com/media/v1/upload` | ✅ Presente |
| `VITE_SCANNER_API_URL` | `https://api.esmasbarato.com/scanner/v1` | ✅ Presente |
| `VITE_ENCATIA_SALES_WHATSAPP` | `584147462136` | ✅ Presente |
| `VITE_TURNSTILE_SITE_KEY` | `0x4A...pLUH` | ✅ Presente |
| `VITE_VAPID_PUBLIC_KEY` | `BOxg...U-_w` | ✅ Presente |


---

### 🌐 Configuración del Entorno y Rutas API Consumidas

#### 📡 Endpoints Base y Servicios Configurados
- **Supabase Backend Services**:
  - **URL Base**: `EXPO_PUBLIC_SUPABASE_URL` / `VITE_SUPABASE_URL`
  - **Anon Key**: `EXPO_PUBLIC_SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY`
  - **Servicios Integrados**: PostgreSQL, Auth, Realtime WebSockets, Storage RLS.
- **Pollinations AI API**:
  - **URL Base**: `https://pollinations.ai/p/` & `https://text.pollinations.ai/`
  - **Recursos**: Generación multimedia de imágenes, audio, video y completado de modelos LLM.
- **Pasarela / Gateways de Pago & Bancos**:
  - Rutas transaccionales de pago móvil, depósitos bancarios y gestión de saldo de billetera integradas mediante Supabase RPC / REST endpoints.

---

### 📜 Scripts de Ejecución (`package.json`)
- `npm run dev`: `vite`
- `npm run seo:sitemap`: `node scripts/20261202_095230_generate_seo_sitemap.mjs`
- `npm run icons:generate`: `node scripts/20261202_193120_generate_app_icons.mjs`
- `npm run build`: `npm run seo:sitemap && tsc --noEmit && vite build`
- `npm run preview`: `vite preview`
- `npm run test`: `vitest run`
- `npm run test:watch`: `vitest`
- `npm run lint`: `oxlint src`
- `npm run typecheck`: `tsc --noEmit`
- `npm run seed:geo`: `npx tsx --tsconfig tsconfig.json scripts/20261201_234100_generate_venezuela_geo_seed.mts`
- `npm run backup:db`: `node scripts/20261206_013911_backup_db.mjs`

---
## 🤖 Análisis de la IA: Seguridad y Entornos
* **Registro de Variables de Entorno**: Se han escaneado dinámicamente 30 variables de entorno. Se aplica una máscara de protección a credenciales sensibles para prevenir filtraciones en la documentación.
* **Manejo de Rutas API**: La aplicación centraliza la conexión con APIs externas mediante clientes instanciados en `src/lib/` (ej. Supabase SDK) y hooks reactivos en `src/hooks/queries/`.
* **Aislamiento de Entornos**: Asegurar que los archivos con credenciales reales (`.env.local`) permanezcan ignorados por Git y que únicamente las plantillas (`.env.example`) sean versionadas.

---
## 🔗 Referencias Relacionadas
[[000 - 🎯 enCatia - Visión General|🎯 Visión General]]
