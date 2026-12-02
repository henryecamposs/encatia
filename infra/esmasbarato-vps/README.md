# Documentación de Infraestructura Unificada — `esmasbarato.com` (VPS Linveo + Garage S3 + Cloudflare)

> **Fecha:** `2026-12-01` (`America/Caracas`, `UTC-4`)  
> **Host VPS:** Linveo `50.114.206.105` (`KVMOH05`, `6 vCores`, `16 GB RAM`, `100 GB NVMe`)  
> **Directorio en servidor:** `/opt/esmasbarato-stack/` (**100% aislado** de `/opt/aipos-stack/`)  
> **Dominio API:** `https://api.esmasbarato.com`

---

## 1. Arquitectura 100% Propia en Linveo (Cero Supabase Cloud)

Toda la plataforma corre dentro del VPS Linveo sin depender de servicios externos de base de datos ni de almacenamiento:

1. **Base de Datos y API REST/Auth:** `esmasbarato-postgis` (PostgreSQL 17 + PostGIS 3.5) + `esmasbarato-postgrest` (`/rest/v1/*`) + `esmasbarato-auth` (`/auth/v1/*`) detrás de `https://api.esmasbarato.com`.
2. **Almacenamiento S3 con Garage + Optimización WebP (`esmasbarato-garage` + `esmasbarato-media`):**
   - Toda foto se comprime en el dispositivo (`<300 KB`) y se vuelve a validar/optimizar en servidor con `sharp` a **`image/webp`** (eliminando metadatos EXIF y limitando a `1280px` / `1024px`) antes de almacenarse en **Garage S3** (`bucket: esmasbarato-media`).
   - Estructura oficial de directorios S3:
     - `esmasbarato/` — Imágenes de la plataforma, ofertas, campañas y logos.
     - `portadas/` — Portadas y fachadas de comercios.
     - `productos/` — Fotos de productos y servicios en vitrina.
   - Entrega pública vía `https://api.esmasbarato.com/media/{folder}/{archivo}.webp` con `Cache-Control: public, max-age=31536000, immutable`.

---

## 2. Inventario de Contenedores (`docker-compose.yml`)

| Contenedor | Imagen / Build | Puerto Interno | Rol | Volúmenes |
| :--- | :--- | :--- | :--- | :--- |
| `esmasbarato-postgis` | `postgis/postgis:17-3.5-alpine` | `5432` | BD relacional + PostGIS 3.5 (`TZ=America/Caracas`) | `esmasbarato_pgdata` |
| `esmasbarato-redis` | `redis:7.4-alpine` | `6379` | Colas BullMQ + caché 30 días | `esmasbarato_redis` |
| `esmasbarato-postgrest` | `postgrest/postgrest:v12.2.3` | `3000` | API REST y RPCs (`/rest/v1/*`) | — |
| `esmasbarato-auth` | `supabase/gotrue:v2.158.1` | `9999` | Autenticación JWT Admin (`/auth/v1/*`) | — |
| `esmasbarato-garage` | `dxflrs/garage:v1.0.1` | `3900` | Almacenamiento de objetos **S3 compatible** en NVMe | `esmasbarato_garage_meta`, `esmasbarato_garage_data` |
| `esmasbarato-media` | Node 22 + Fastify + `sharp` (`services/media-storage`) | `3050` | Optimización WebP y proxy S3 (`/media/v1/upload`, `/media/*`) | — |
| `esmasbarato-gosom` | `gosom/google-maps-scraper:latest` | `8080` | Búsqueda comercial por cuadrícula 200m | `esmasbarato_gosom` |
| `esmasbarato-enricher` | Python 3.11 FastAPI (`services/geo-scanner/enricher`) | `8090` | Señales comerciales VE, webs e Instagram | — |
| `esmasbarato-orchestrator` | Node 22 + BullMQ (`services/geo-scanner/orchestrator`) | `3040` | Colas y API `/scanner/v1/*` | — |
| `esmasbarato-gateway` | `nginx:1.27-alpine` | `8080` | Reverse proxy único detrás de Traefik (`api.esmasbarato.com`) | `./nginx/default.conf` |

---

## 3. Rutas del Gateway (`https://api.esmasbarato.com`)

- `GET /health` → Estado del gateway.
- `/rest/v1/*` → `esmasbarato-postgrest:3000` (tablas y RPCs).
- `/auth/v1/*` → `esmasbarato-auth:9999` (login Admin en `/admin`).
- `/scanner/v1/*` → `esmasbarato-orchestrator:3040` (escáner de cuadras).
- `POST /media/v1/upload` → Sube y optimiza imagen a WebP en Garage S3 (`folder`: `esmasbarato` | `portadas` | `productos`).
- `GET /media/{folder}/{key}.webp` → Entrega de imágenes WebP desde Garage S3.
- `GET /media/v1/health` → Verificación de conexión contra el bucket en Garage S3.

---

## 4. Puesta en Marcha en VPS Linveo

1. Copiar `infra/esmasbarato-vps/`, `services/` y `supabase/migrations/` a `/opt/esmasbarato-stack/`.
2. Copiar `.env.example` a `.env` y completar `POSTGRES_PASSWORD`, `AUTHENTICATOR_PASSWORD`, `JWT_SECRET` (64 hex), `ANON_JWT`, `SERVICE_ROLE_JWT` y `GARAGE_RPC_SECRET` (`openssl rand -hex 32`).
3. Copiar `traefik/esmasbarato-dynamic.yml` en `/etc/dokploy/traefik/dynamic/esmasbarato.yml` y apuntar en Cloudflare DNS `A api.esmasbarato.com → 50.114.206.105` (DNS Only para certificado Let's Encrypt).
4. Ejecutar el script de inicialización:
   ```bash
   chmod +x scripts/20261201_192700_init_linveo_stack.sh scripts/20261201_192800_backup_linveo.sh
   ./scripts/20261201_192700_init_linveo_stack.sh
   ```
5. Si fue la primera vez, copiar `Key ID` y `Secret key` impresos por Garage S3 al `.env` (`GARAGE_S3_ACCESS_KEY_ID` y `GARAGE_S3_SECRET_ACCESS_KEY`) y reiniciar el contenedor media:
   ```bash
   docker compose up -d esmasbarato-media
   ```
6. Configurar el frontend (`.env.production` o Cloudflare Pages) con:
   ```env
   VITE_DATA_MODE=production
   VITE_ESMASBARATO_API_URL=https://api.esmasbarato.com
   VITE_ESMASBARATO_ANON_KEY=<ANON_JWT>
   VITE_MEDIA_UPLOAD_URL=https://api.esmasbarato.com/media/v1/upload
   VITE_SCANNER_API_URL=https://api.esmasbarato.com/scanner/v1
   ```

---

## 5. Orden Estricto de Migraciones SQL

1. `infra/esmasbarato-vps/init/00_bootstrap_roles_auth.sql`
2. Arranque de `esmasbarato-auth` (crea `auth.users`)
3. `supabase/migrations/20261129193752_encatia_core_schema.sql`
4. `supabase/migrations/20261130085000_hub_multizona_v2.sql`
5. `supabase/migrations/20261201095652_geo_scanner_schema.sql`
6. `supabase/migrations/20261201180630_engagement_leads_owner_socials.sql`
7. `supabase/migrations/20261201190300_geo_anchors_landmark_block.sql`
8. `supabase/migrations/20261201192500_linveo_fullstack_rls_and_pin_rpcs.sql`
9. `supabase/migrations/20261202004800_admin_registration_rpc.sql`
10. `supabase/migrations/20261202010000_merchants_table_and_recovery_rpcs.sql`
11. `supabase/migrations/20261202090500_blocks_100m_and_scan_history.sql`
12. `supabase/migrations/20261202093000_google_business_reviews_and_full_data.sql`
13. `supabase/migrations/20261202093500_seo_national_geo_library_and_gbp.sql`
