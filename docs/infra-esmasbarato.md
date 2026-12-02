# Documentación de Infraestructura Unificada — `infra/esmasbarato-vps` (`esmasbarato.com`)

> **Última actualización:** 2026-12-02 (`America/Caracas`, `UTC-4`)  
> **Servidor:** VPS Linveo (`50.114.206.105`) · Ruta en servidor: `/opt/esmasbarato/` (symlink `/opt/esmasbarato-stack`)  
> **Aislamiento:** 100% independiente de `/opt/aipos-stack/` (`aipos-postgres`, `aipos-garage`, etc.). Solo comparte la red externa `dokploy-network` para publicar `https://api.esmasbarato.com` mediante `dokploy-traefik`.

---

## 1. Arquitectura de Servicios (10 Contenedores)

| Servicio / Contenedor | Imagen / Stack | Puerto Interno | Función |
| :--- | :--- | :---: | :--- |
| **`esmasbarato-gateway`** | `nginx:1.27-alpine` | `8080` | Gateway HTTP unificado con CORS multi-tenant (`esmasbarato.com`, `*.esmasbarato.com`, `*.dpana.com.ve`, `*.pages.dev`, `localhost`). |
| **`esmasbarato-postgis`** | `postgis/postgis:17-3.5-alpine` | `5432` (y `127.0.0.1:5433` en host) | Base de datos PostgreSQL 17 + PostGIS 3.5 + `pg_trgm` + `unaccent` + `pgcrypto`. |
| **`esmasbarato-redis`** | `redis:7.4-alpine` | `6379` | Colas BullMQ, caché de enriquecimiento (`30` días), deduplicación de `place_id` y cuota diaria de Google Places. |
| **`esmasbarato-postgrest`** | `postgrest/postgrest:v12.2.3` | `3000` | API REST `/rest/v1/*` directa sobre PostgreSQL con RLS y JWT HS256. |
| **`esmasbarato-auth`** | `supabase/gotrue:v2.158.1` | `9999` | Autenticación `/auth/v1/*` (GoTrue) para administradores y perfiles. |
| **`esmasbarato-garage`** | `dxflrs/garage:v1.0.1` | `3900` (S3) / `3901` (RPC) / `3903` (Admin) | Object Storage S3 auto-alojado (`bucket: esmasbarato-media`, `40 GB`). |
| **`esmasbarato-media`** | Node 22 + Fastify + `sharp` + AWS SDK S3 | `3050` | Endpoint `/media/v1/upload` y entrega `/media/{esmasbarato,portadas,productos}/*`: quita EXIF, redimensiona y optimiza a **WebP** (`< 280 KB`) antes de guardar en Garage S3. |
| **`esmasbarato-gosom`** | `gosom/google-maps-scraper:latest` | `8080` | Motor de extracción de Google Maps + atributos Google Business Profile por bloque de `200m`. |
| **`esmasbarato-enricher`** | Python 3.11 + Fastify/Uvicorn + BeautifulSoup + Instaloader | `8090` | Enriquecimiento web/Instagram y detección de señales comerciales VE (Pago Móvil, Cashea, Binance, delivery, promos). |
| **`esmasbarato-orchestrator`** | Node 22 + Fastify + BullMQ | `3040` | Endpoint `/scanner/v1/*`: genera cuadrículas `200m`, ejecuta jobs en `gosom` o `google_places`, deduplica y encola enriquecimiento. |

---

## 2. Rutas Públicas en `https://api.esmasbarato.com`

Enrutado por **Dokploy Traefik** (`/etc/dokploy/traefik/dynamic/esmasbarato.yml`) con certificado Let's Encrypt automático:

- `GET /health` → Salud del gateway Nginx.
- `/rest/v1/*` → PostgREST (`public`, `storage`).
- `/auth/v1/*` → GoTrue Auth.
- `/media/v1/health` · `POST /media/v1/upload` · `GET /media/<carpeta>/<archivo>.webp` → Optimización WebP + Garage S3.
- `/scanner/v1/health` · `POST /scanner/v1/blocks/generate` · `POST /scanner/v1/jobs/scan` → Orquestador Geo-Scanner.

### Frontend Multi-Tenant (Cloudflare Pages `encatia`)
- Proyecto Cloudflare Pages conectado a `github.com/henryecamposs/encatia` (`main`).
- Dominios `CNAME` proxied apuntando a `encatia.pages.dev`: `esmasbarato.com`, `www.esmasbarato.com`, `en<estado>.esmasbarato.com` y `en<zona>.esmasbarato.com`.
- Variables de entorno configuradas en Cloudflare Pages (`VITE_DATA_MODE=production`, `VITE_ESMASBARATO_API_URL`, `VITE_ESMASBARATO_ANON_KEY`, `VITE_MEDIA_UPLOAD_URL`, `VITE_SCANNER_API_URL`).

---

## 3. Estructura de Archivos Clave

- [docker-compose.yml](file:///c:/Users/DELL/Documents/dPana%20Projects/enCatia/infra/esmasbarato-vps/docker-compose.yml) — Definición completa de los 10 servicios.
- [default.conf](file:///c:/Users/DELL/Documents/dPana%20Projects/enCatia/infra/esmasbarato-vps/nginx/default.conf) — Proxy reverso y políticas CORS multi-dominio.
- [garage.toml](file:///c:/Users/DELL/Documents/dPana%20Projects/enCatia/infra/esmasbarato-vps/garage/garage.toml) — Configuración single-node de Garage S3.
- [00_bootstrap_roles_auth.sql](file:///c:/Users/DELL/Documents/dPana%20Projects/enCatia/infra/esmasbarato-vps/init/00_bootstrap_roles_auth.sql) — Roles (`anon`, `authenticated`, `service_role`, `authenticator`) y funciones `auth.jwt()`, `auth.uid()`, `auth.role()`.
- [20261201_192700_init_linveo_stack.sh](file:///c:/Users/DELL/Documents/dPana%20Projects/enCatia/infra/esmasbarato-vps/scripts/20261201_192700_init_linveo_stack.sh) — Despliegue idempotente desde cero + migraciones + semilla geográfica + Garage S3.
- [20261201_192800_backup_linveo.sh](file:///c:/Users/DELL/Documents/dPana%20Projects/enCatia/infra/esmasbarato-vps/scripts/20261201_192800_backup_linveo.sh) — Respaldo nocturno automático (`03:30 VET` por cron en `/var/backups/esmasbarato/`).
- [20261201234100_venezuela_geo_tree_seed.sql](file:///c:/Users/DELL/Documents/dPana%20Projects/enCatia/supabase/seeds/20261201234100_venezuela_geo_tree_seed.sql) — Semilla territorial nacional (`24` estados, `48` zonas, `127` sectores, `255` bloques y `388+` puntos de referencia).

---

## 4. Conexión Segura con pgAdmin 4 desde PC Local (Túnel SSH)

Por seguridad (y para no colisionar con `aipos-postgres` en `:5432`), `esmasbarato-postgis` **no expone su puerto a internet**; únicamente escucha en **`127.0.0.1:5433`** dentro del VPS.

Para conectarte desde **pgAdmin 4** en Windows:

1. En pgAdmin 4: **Object → Register → Server...**
2. Pestaña **General**:
   - **Name:** `esmasbarato-linveo-postgis`
3. Pestaña **Connection**:
   - **Host name/address:** `127.0.0.1`
   - **Port:** `5433`
   - **Maintenance database:** `esmasbarato`
   - **Username:** `postgres`
   - **Password:** *(valor de `POSTGRES_PASSWORD` en `/opt/esmasbarato/infra/esmasbarato-vps/.env`)*
4. Pestaña **SSH Tunnel**:
   - **Use SSH tunneling:** `Yes`
   - **Tunnel host:** `50.114.206.105`
   - **Tunnel port:** `22`
   - **Username:** `root`
   - **Authentication:** `Identity file`
   - **Identity file:** `C:\Users\DELL\.ssh\id_ed25519` *(tu llave SSH privada)*

> **Alternativa CLI rápida (port-forward manual):**
> ```powershell
> ssh -i "$env:USERPROFILE\.ssh\id_ed25519" -N -L 5433:127.0.0.1:5433 root@50.114.206.105
> ```
> Con esa ventana abierta, puedes conectar cualquier cliente (pgAdmin, DBeaver, DataGrip) directo a `localhost:5433`.

---

## 5. Activación Opcional de Google Places API (New)

El motor gratuito por defecto (`gosom_maps`) no requiere API Key. Si deseas habilitar además el motor oficial `google_places` en el orquestador:

1. Entra a **Google Cloud Console** (`https://console.cloud.google.com/`), crea o selecciona tu proyecto y activa una cuenta de **Facturación (Billing)**.
2. Ve a **APIs y servicios → Biblioteca**, busca **`Places API (New)`** (`places.googleapis.com`) y haz clic en **Habilitar**.
3. Ve a **APIs y servicios → Credenciales → Crear credenciales → Clave de API**.
4. Edita la clave creada para restringirla:
   - **Restricciones de aplicación:** Direcciones IP → `50.114.206.105` (el orquestador la consume exclusivamente desde el servidor).
   - **Restricciones de API:** seleccionar únicamente **Places API (New)**.
5. En el VPS Linveo, edita `/opt/esmasbarato/infra/esmasbarato-vps/.env`:
   ```env
   GOOGLE_PLACES_API_KEY=TU_CLAVE_AQUI
   PLACES_DAILY_QUOTA_MAX=250
   ```
6. Reinicia solo el orquestador:
   ```bash
   cd /opt/esmasbarato/infra/esmasbarato-vps && docker compose -p esmasbarato-stack up -d esmasbarato-orchestrator
   ```
