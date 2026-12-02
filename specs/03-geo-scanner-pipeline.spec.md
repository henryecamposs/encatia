# Especificación SDD — Módulo 03: Arquitectura Multi-Tenant Geo-Tree (`esmasbarato.com`), Escáner Comercial Hiperlocal e Infraestructura Linveo

- **Versión:** `2.0.0` *(Decisiones `/grill-me` integradas)*
- **Fecha y hora:** `2026-12-01 09:50:47-04:00` (`America/Caracas`, `UTC-4`)
- **Estado:** `ESPECIFICACIÓN CONSOLIDADA (/grill-me COMPLETADO) — LISTA PARA APROBACIÓN DE FASE 2`
- **Proyecto:** `enCatia` / Hub Multi-Tenant `esmasbarato.com` (`dPana Soft, C.A.`)
- **Referencias Obligatorias:**
  - [`specs/mvp-encatia.spec.md`](./mvp-encatia.spec.md) (`v1.0.0`)
  - [`specs/hub-multizona-v2.spec.md`](./hub-multizona-v2.spec.md) (`v2.0`)
  - [`specs/paginacion-seccion-gratuitos.spec.md`](./paginacion-seccion-gratuitos.spec.md)
  - [`docs/superpowers/plans/2026-11-29-mvp-encatia.md`](../docs/superpowers/plans/2026-11-29-mvp-encatia.md)
  - [`.agents/skills/escaner-comercial-venezuela/SKILL.md`](../.agents/skills/escaner-comercial-venezuela/SKILL.md)

---

## 0. Análisis de Alineación y Decisiones Cerradas (`/grill-me`)

1. **Multi-Tenant Relacional en 4 Niveles (`Estado → Zona → Sector → Bloque`):**
   - Se elimina la lista estática `INACTIVE_VENEZUELA_STATES` y los literales `'Caracas' | 'La Guaira'` de [`ZoneWelcomeSplash.tsx`](../src/components/layout/ZoneWelcomeSplash.tsx).
   - Toda la jerarquía territorial vive en PostgreSQL con llaves foráneas relacionales (`geo_states` → `zones.state_id` → `geo_sectors.zone_id` → `geo_blocks.sector_id`) y se carga dinámicamente en la app cliente según el subdominio o selección del usuario.
2. **Enrutamiento y UX por Subdominio (`esmasbarato.com`):**
   - **Subdominio de Estado/Ciudad** (ej. `encaracas.esmasbarato.com`): abre automáticamente el **Modal Selector de Zonas** filtrado a las zonas de ese Estado/Ciudad y convierte el `<select>` de la barra superior en un **Selector de Zonas** (`Todas las zonas de Caracas` o zona hija específica).
   - **Subdominio de Zona** (ej. `encatia.esmasbarato.com`, `encatia.dpana.com.ve`): **NO** abre el modal splash al entrar; muestra en la barra superior únicamente el **Selector de Sectores** de esa zona y conserva *"Más zonas"* dentro del menú desplegable de 3 líneas.
   - **Dominio Raíz** (`esmasbarato.com`): abre el selector nacional alimentado por `geo_states` + `zones`.
3. **Pack Unificado Full-Stack Independiente en Linveo + Frontend en Cloudflare Pages:**
   - **Backend VPS Linveo (`50.114.206.105`):** Nuevo stack dockerizado **100% independiente de `/opt/aipos-stack/`** bajo `/opt/esmasbarato-stack/` (Dokploy + Traefik) expuesto en `https://api.esmasbarato.com`. Incluye `postgis/postgis:17-3.5-alpine` (verificado en Linveo que `aipos-postgres` usa `postgres:17-alpine` sin PostGIS), `PostgREST`, `GoTrue Auth`, `Redis 7`, `Storage-API + Garage`, `Nginx Gateway` y los contenedores de `services/geo-scanner/`.
   - **Frontend SPA:** Desplegado en **Cloudflare Pages** con dominios/subdominios configurados (`esmasbarato.com`, `encatia.esmasbarato.com`, `encaracas.esmasbarato.com`, etc.) apuntando a `VITE_SUPABASE_URL=https://api.esmasbarato.com`.
4. **Árbol Admin (`Estado → Zona → Sector → Bloque`) y Bloques Híbridos 200m:**
   - El panel `/admin` incorpora un **Árbol Territorial Interactivo** donde el operador selecciona `Estado → Zona → Sector → Bloque(s)` donde ubicará e indexará la información escaneada.
   - Los bloques (`geo_blocks`) son híbridos: se autogeneran en cuadrícula de `200m` desde el perímetro del sector y el Admin puede renombrarlos (ej. `"Av. Sucre / Metro Pérez Bonalde"`) o dibujar/crear bloques manuales sobre Leaflet.
5. **Estrategia Híbrida Scraping + Google Business Profile + Google Places API:**
   - **Motor Principal (Default):** `gosom/google-maps-scraper` (Docker REST API) por cuadrícula de 200m para evitar costos por volumen de API key, capturando ficha completa de **Google Business Profile** (`place_id`, `cid`, `google_maps_url`, `is_gbp_claimed`, horarios `opening_hours_raw`, fotos `photos_urls`, categoría, rating, reseñas, teléfono, web).
   - **Alternancia con Google Places API (New):** Disponible mediante switch manual en `/admin` para sembrar/validar `geo_anchors` o completar fichas individuales sin teléfono/datos, protegido por tope diario de cuota en Redis (`30d` caché).
6. **Restricciones del Frontend (`src/`):**
   - React 19 + TypeScript Strict + Vite 6 + Tailwind CSS v4 (tokens semánticos Light/Dark de [`src/index.css`](../src/index.css), cero hex hardcodeados en TSX). **No es Next.js** (no aplica `export const runtime = 'edge'`).
   - Prohibido importar librerías de scraping, Redis, BullMQ o Python dentro de `src/`.
   - Todo formulario usa `react-hook-form` + `zod` (`form.setError`); toda tabla usa `DataTable` (`@tanstack/react-table` + paginación + filtros + menú `MoreVertical`).
   - Disciplina horaria estricta `America/Caracas` (`UTC-4`) en migraciones, scripts, caché y UI.

---

## 1. Arquitectura Separada (`infra/esmasbarato-vps/` + `services/geo-scanner/` + `src/`)

### 1.1 Topología del Pack Unificado `esmasbarato.com`

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ CLOUDFLARE DNS & PAGES (Frontend SPA Vite 6 + React 19)                      │
│ • esmasbarato.com            ──► Mode 'national' (Modal Estados & Zonas)     │
│ • encaracas.esmasbarato.com  ──► Mode 'state' (Modal Zonas Caracas + Select) │
│ • encatia.esmasbarato.com    ──► Mode 'zone' (Sin modal · Select Sectores)   │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │ HTTPS (CORS *.esmasbarato.com)
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ LINVEO VPS (50.114.206.105) · /opt/esmasbarato-stack/ (Dokploy + Traefik)    │
│ Stack Independiente de /opt/aipos-stack/ · Dominio API: api.esmasbarato.com  │
│                                                                              │
│  [Nginx Gateway :8080]                                                       │
│    ├── /rest/v1/*    ──► esmasbarato-postgrest (:3000)                       │
│    ├── /auth/v1/*    ──► esmasbarato-auth (GoTrue :9999)                     │
│    ├── /storage/v1/* ──► esmasbarato-storage-api + esmasbarato-garage (S3)   │
│    └── /scanner/v1/* ──► esmasbarato-orchestrator (API protegida JWT Admin)  │
│                                                                              │
│  [Base de Datos & Caché]                                                     │
│    ├── esmasbarato-postgis (postgis/postgis:17-3.5-alpine + pg_trgm/unaccent)│
│    └── esmasbarato-redis   (redis:7.4-alpine · BullMQ + caché 30 días)       │
│                                                                              │
│  [Workers Geo-Scanner (services/geo-scanner/)]                               │
│    ├── orchestrator (Node 22/TS + BullMQ: generate-grid, fetch-places,       │
│    │                 dedup-gate, enrich-social, score-lead)                  │
│    ├── gosom-maps-scraper (Docker REST API · Grid 200m + Google Business)    │
│    └── enricher (Python 3.11 FastAPI: unclecode/crawl4ai + site:instagram.com│
│                  + instaloader rate-limited 30d + signal_detector + phoneVE) │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Estructura de Archivos Backend & Infraestructura

```text
infra/esmasbarato-vps/
├── docker-compose.yml              # Pack unificado completo para Linveo (/opt/esmasbarato-stack/)
├── .env.example                    # Variables sin secretos reales (JWT, PG, S3, Places API, IG)
├── nginx/
│   └── default.conf                # Gateway /rest/v1, /auth/v1, /storage/v1, /scanner/v1 + CORS *.esmasbarato.com
└── traefik/
    └── esmasbarato-dynamic.yml     # Router HTTPS api.esmasbarato.com (TLS Let's Encrypt / Cloudflare)

services/geo-scanner/
├── orchestrator/                   # Node.js 22 + TypeScript + BullMQ + ioredis + @supabase/supabase-js
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                # Workers BullMQ + Fastify/HTTP API (/jobs, /blocks/generate, /places-enrich)
│       ├── config.ts               # TZ='America/Caracas', TTL 30d, cuota diaria Places API
│       ├── grid/
│       │   └── block-generator.ts  # Genera bloques de 200m (150m-250m) dentro de bounds de Sector
│       ├── providers/
│       │   ├── gosom-client.ts     # Scraping Google Maps / Google Business Profile vía gosom REST API
│       │   └── google-places.ts    # Places API (New) SearchNearby + Details (switch manual + anclas + cuota)
│       ├── queues/
│       │   ├── generate-grid.job.ts
│       │   ├── fetch-places.job.ts
│       │   ├── enrich-social.job.ts
│       │   └── score-lead.job.ts
│       └── scoring/
│           └── lead-scorer.ts      # Diccionario VE + Tier A/B/C + señales Google Business
└── enricher/                       # Python 3.11+ (FastAPI + pytest)
    ├── requirements.txt            # crawl4ai, instaloader, fastapi, uvicorn, redis, pytest
    └── app/
        ├── main.py                 # POST /enrich + GET /health
        ├── cache.py                # Caché Redis 30 días (ig:profile:{handle}, web:{hash})
        ├── crawlers/
        │   ├── web_crawler.py      # unclecode/crawl4ai (IG, TikTok, wa.me, linktr.ee, emails)
        │   ├── search_discovery.py # Fallback site:instagram.com "<Nombre>" "<Zona>"
        │   └── ig_instaloader.py   # instaloader (concurrencia 1, jitter 10s±3s, backoff 429, caché 30d)
        ├── extractors/
        │   └── signal_detector.py  # Diccionario VE (pagos, servicios, promos)
        └── normalizers/
            └── phone_ve.py         # Normalización 584XXXXXXXXX + móvil WA vs fijo 212
```

### 1.3 Reglas Operativas del Pipeline de Extracción

1. **Árbol de Destino Obligatorio en cada Job (`state_id → zone_id → sector_id → block_id`):**
   - El Admin selecciona en `/admin` el nodo objetivo del árbol (`Estado`, `Zona`, `Sector` y `1 o más Bloques` o `Todo el Sector`).
   - Cada comercio capturado queda vinculado relacionalmente a `state_id`, `zone_id`, `sector_id` y `block_id` (resolviendo automáticamente el bloque más cercano si el escaneo cubre todo el sector).
2. **Motor Principal (`gosom/google-maps-scraper`) y Google Business Profile:**
   - Ejecuta búsquedas por celda/bloque (`200m`) combinando categorías comerciales venezolanas (`talleres`, `repuestos`, `barberias`, `comida`, `panaderias`, `ferreterias`, `farmacias`, `electronica`, `tiendas`) para evitar el límite de ~60–120 resultados.
   - Extrae explícitamente los atributos de **Google Business Profile**:
     - `place_id`, `cid`, `google_maps_url`
     - `is_gbp_claimed` *(indica si el dueño ya reclamó su ficha en Google Business o figura como no reclamada — señal comercial clave)*
     - `opening_hours_raw` *(horarios semanales de Google Business convertibles a `WeeklySchedule` al migrar)*
     - `photos_urls` *(hasta 3 URLs de fachada/fotos públicas de Google Business)*
     - `rating`, `reviews_count`, `phone_raw`, `website`, `address_raw`, `latitude`, `longitude`.
3. **Alternancia Controlada con `Google Places API (New)`:**
   - Configurada por switch manual en `/admin`:
     - **`gosom_maps` (Default):** 100% scraping por cuadrícula de 200m (sin consumo de Places Key).
     - **`google_places` (Switch Manual):** para **sembrar/validar `geo_anchors`** o ejecutar un barrido oficial acotado con caché Redis de 30 días por `place_id`.
     - **Acción puntual por fila (*"Completar con Google Places"*):** en `/admin`, cuando un prospecto scraped llega sin teléfono o sin horarios de Google Business, consulta `Place Details` bajo tope diario configurable en Redis (`PLACES_DAILY_QUOTA_MAX`).
4. **Enriquecimiento Social (`crawl4ai` + `instaloader` + Redis 30 días):**
   - **Paso 1 (`phone_ve`):** Normaliza teléfonos venezolanos a `584XXXXXXXXX` (`412/414/424/416/426`) y distingue fijos (`58212...`).
   - **Paso 2 (`unclecode/crawl4ai`):** Si el local tiene `website` (o agregador `linktr.ee` / `beacons.ai` / `bio.link` / `wa.me`), extrae enlaces a Instagram, TikTok, WhatsApp (`wa.me`), correos y texto comercial.
   - **Paso 3 (`site:instagram.com`):** Si no posee web o no enlazó Instagram, busca `site:instagram.com "<Nombre>" "<Zona>"`.
   - **Paso 4 (`instaloader/instaloader`):** Concurrencia `1` en BullMQ, pausa `10s ± 3s`, backoff ante `429` y **caché Redis de 30 días** por `handle` para leer seguidores, bio y últimos `<= 12` posts sin sufrir bloqueos.

---

## 2. Esquema PostgreSQL + PostGIS (Jerarquía Relacional 4 Niveles + Escáner)

**Archivo futuro de migración (Fase 2):** `supabase/migrations/<YYYYMMDDHHMMSS>_geo_scanner_schema.sql`  
*(Cabecera obligatoria con fecha/hora real `-04:00` y cierre `NOTIFY pgrst, 'reload schema';`.)*

### 2.1 Compatibilidad Previa y Extensiones

```sql
-- Fecha y hora: <YYYY-MM-DD HH:MM:SS>-04:00 (America/Caracas)
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Eliminar restricción heredada cerrada a los 12 sectores de Catia en businesses
ALTER TABLE public.businesses
  DROP CONSTRAINT IF EXISTS businesses_sector_check;

ALTER TABLE public.businesses
  ADD CONSTRAINT businesses_sector_nonempty_check
  CHECK (char_length(trim(sector)) > 0);
```

### 2.2 Árbol Geográfico Relacional (`geo_states → zones → geo_sectors → geo_blocks`)

1. **Nivel 1 — `public.geo_states` (Estados / Regiones Hub):**
   - `id TEXT PRIMARY KEY` (ej. `'state-distrito-capital'`, `'state-la-guaira'`, `'state-miranda'`, `'state-zulia'`, `'state-carabobo'`, `'state-lara'`, etc.)
   - `slug TEXT UNIQUE NOT NULL` (ej. `'caracas'`, `'la-guaira'`, `'miranda'`)
   - `name TEXT NOT NULL` (ej. `'Distrito Capital'`, `'La Guaira'`)
   - `display_city TEXT NOT NULL` (ej. `'Caracas'`, `'La Guaira'`)
   - `subdomain TEXT UNIQUE` (ej. `'encaracas.esmasbarato.com'`, `'enlaguaira.esmasbarato.com'`)
   - `alt_domains TEXT[] NOT NULL DEFAULT '{}'`
   - `status TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('active', 'pending', 'inactive'))`
   - `center_lat DOUBLE PRECISION NOT NULL`, `center_lng DOUBLE PRECISION NOT NULL`
   - `sort_order INTEGER NOT NULL DEFAULT 100`
   - `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

2. **Nivel 2 — Ampliación Relacional de `public.zones` (`state_id` FK):**
   - `ALTER TABLE public.zones ADD COLUMN IF NOT EXISTS state_id TEXT REFERENCES public.geo_states(id) ON DELETE RESTRICT;`
   - `alt_domains` actualizado en seed para incluir `encatia.esmasbarato.com`, `enelvalle.esmasbarato.com`, `enpetare.esmasbarato.com`, `enchacao.esmasbarato.com`, `enelsilencio.esmasbarato.com`, `enmaiquetia.esmasbarato.com` (manteniendo compatibilidad con `*.dpana.com.ve` y `localhost`).
   - Cada nueva zona agregada por Admin en `/admin` requiere `state_id` relacional válido (`geo_states.id`).

3. **Nivel 3 — `public.geo_sectors` (Sectores por Zona):**
   - `id TEXT PRIMARY KEY` (ej. `'sec-catia-perez-bonalde'`)
   - `zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE`
   - `slug TEXT NOT NULL` (ej. `'perez-bonalde'`, `'plaza-sucre'`, `'bulevar-catia'`, ...)
   - `name TEXT NOT NULL` (`'Pérez Bonalde'`)
   - `short_label TEXT NOT NULL` (`'Pérez Bonalde'`)
   - `center_lat DOUBLE PRECISION NOT NULL`, `center_lng DOUBLE PRECISION NOT NULL`
   - `bounds JSONB NOT NULL` (`{ north, south, east, west }`)
   - `geom GEOMETRY(Polygon, 4326)` + índice `GIST`
   - `is_active BOOLEAN NOT NULL DEFAULT TRUE`
   - `UNIQUE (zone_id, slug)`

4. **Nivel 4 — `public.geo_blocks` (Bloques / Cuadras ~200m Híbridos):**
   - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `sector_id TEXT NOT NULL REFERENCES public.geo_sectors(id) ON DELETE CASCADE`
   - `zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE`
   - `code TEXT NOT NULL` (ej. `'PB-R02-C03'` o `'PB-MANUAL-01'`)
   - `label TEXT NOT NULL` (editable por Admin, ej. `'Alrededores Metro Pérez Bonalde'`)
   - `center_lat DOUBLE PRECISION NOT NULL`, `center_lng DOUBLE PRECISION NOT NULL`
   - `radius_m INTEGER NOT NULL DEFAULT 200 CHECK (radius_m BETWEEN 50 AND 1000)`
   - `bounds JSONB NOT NULL` (`{ north, south, east, west }`)
   - `geom GEOMETRY(Point, 4326) NOT NULL` + índice `GIST`
   - `is_manual BOOLEAN NOT NULL DEFAULT FALSE`
   - `last_scanned_at TIMESTAMPTZ`, `raw_count INTEGER NOT NULL DEFAULT 0`
   - `UNIQUE (sector_id, code)`

5. **Relación en `public.businesses`:**
   - Ampliar `businesses` con `sector_id TEXT REFERENCES public.geo_sectors(id) ON DELETE SET NULL`, `block_id UUID REFERENCES public.geo_blocks(id) ON DELETE SET NULL` (opcionales/rellenados al migrar desde el escáner) para trazabilidad completa hasta la cuadra de origen.

### 2.3 Tabla `public.geo_anchors` y Semilla de 10 Anclas Reales en Catia

```sql
CREATE TABLE IF NOT EXISTS public.geo_anchors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  sector_id TEXT REFERENCES public.geo_sectors(id) ON DELETE SET NULL,
  sector_slug TEXT,
  name TEXT NOT NULL,
  anchor_type TEXT NOT NULL CHECK (
    anchor_type IN ('BANK', 'RETAIL_CHAIN', 'METRO', 'PLAZA', 'MALL')
  ),
  address_short TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  geom GEOMETRY(Point, 4326) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (zone_id, name)
);

CREATE INDEX IF NOT EXISTS idx_geo_anchors_geom
  ON public.geo_anchors USING GIST (geom);
```

| # | `name` | `anchor_type` | `sector_slug` | Lat / Lng Referencial |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `Estación Metro Pérez Bonalde` | `METRO` | `perez-bonalde` | `10.5119, -66.9445` |
| 2 | `Plaza Sucre de Catia` | `PLAZA` | `plaza-sucre` | `10.5142, -66.9424` |
| 3 | `Estación Metro Plaza Sucre` | `METRO` | `plaza-sucre` | `10.5147, -66.9418` |
| 4 | `Mango Bajito Catia` | `RETAIL_CHAIN` | `bulevar-catia` | `10.5125, -66.9438` |
| 5 | `Traki Bulevar de Catia` | `RETAIL_CHAIN` | `bulevar-catia` | `10.5131, -66.9431` |
| 6 | `Farmatodo Av. Sucre / Pérez Bonalde` | `RETAIL_CHAIN` | `perez-bonalde` | `10.5112, -66.9449` |
| 7 | `Banco de Venezuela Bulevar de Catia` | `BANK` | `bulevar-catia` | `10.5136, -66.9428` |
| 8 | `Banesco Pérez Bonalde` | `BANK` | `perez-bonalde` | `10.5121, -66.9441` |
| 9 | `Mercado Municipal de Catia` | `MALL` | `perez-bonalde` | `10.5105, -66.9456` |
| 10 | `C.C. Propatria` | `MALL` | `propatria` | `10.5067, -66.9522` |

*(Coordenadas semilla acotadas dentro de `zone-catia`; se validan y calibran contra Google Places/OSM durante la ejecución del Piloto.)*

### 2.4 Tablas `public.scan_jobs` y `public.raw_businesses`

```sql
CREATE TABLE IF NOT EXISTS public.scan_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state_id TEXT NOT NULL REFERENCES public.geo_states(id) ON DELETE CASCADE,
  zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  sector_id TEXT NOT NULL REFERENCES public.geo_sectors(id) ON DELETE CASCADE,
  block_ids UUID[] NOT NULL DEFAULT '{}', -- vacío = todo el sector
  engine TEXT NOT NULL DEFAULT 'gosom_maps'
    CHECK (engine IN ('gosom_maps', 'google_places', 'demo_simulation')),
  categories TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'PARTIAL')),
  total_blocks INTEGER NOT NULL DEFAULT 0,
  scanned_blocks INTEGER NOT NULL DEFAULT 0,
  raw_found INTEGER NOT NULL DEFAULT 0,
  dedup_skipped INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.raw_businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id TEXT UNIQUE,
  cid TEXT,
  scan_job_id UUID REFERENCES public.scan_jobs(id) ON DELETE SET NULL,
  state_id TEXT NOT NULL REFERENCES public.geo_states(id) ON DELETE CASCADE,
  zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  sector_id TEXT REFERENCES public.geo_sectors(id) ON DELETE SET NULL,
  sector_slug TEXT NOT NULL,
  block_id UUID REFERENCES public.geo_blocks(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'comercio-general',
  suggested_category TEXT NOT NULL DEFAULT 'comercio-general',
  phone_raw TEXT,
  whatsapp_e164 TEXT, -- Normalizado 584XXXXXXXXX
  whatsapp_verified BOOLEAN NOT NULL DEFAULT FALSE,
  email TEXT,
  website TEXT,
  instagram_handle TEXT,
  instagram_followers INTEGER,
  tiktok_url TEXT,
  google_maps_url TEXT,
  is_gbp_claimed BOOLEAN,
  opening_hours_raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  photos_urls TEXT[] NOT NULL DEFAULT '{}',
  address_raw TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  geom GEOMETRY(Point, 4326) NOT NULL,
  rating DOUBLE PRECISION,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  nearest_anchors JSONB NOT NULL DEFAULT '[]'::jsonb,
  landmark_reference TEXT NOT NULL DEFAULT '',
  detected_keywords TEXT[] NOT NULL DEFAULT '{}',
  detected_promos JSONB NOT NULL DEFAULT '[]'::jsonb,
  lead_tier TEXT NOT NULL DEFAULT 'C' CHECK (lead_tier IN ('A', 'B', 'C')),
  lead_score INTEGER NOT NULL DEFAULT 0 CHECK (lead_score BETWEEN 0 AND 100),
  status TEXT NOT NULL DEFAULT 'RAW' CHECK (status IN ('RAW', 'ENRICHED', 'MIGRATED', 'DISCARDED')),
  migrated_business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,
  source_engine TEXT NOT NULL DEFAULT 'gosom_maps',
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  enriched_at TIMESTAMPTZ,
  migrated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_raw_businesses_geom
  ON public.raw_businesses USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_raw_businesses_tree_status
  ON public.raw_businesses (state_id, zone_id, sector_slug, block_id, status);
CREATE INDEX IF NOT EXISTS idx_raw_businesses_tier_status
  ON public.raw_businesses (lead_tier, status);
CREATE INDEX IF NOT EXISTS idx_raw_businesses_keywords
  ON public.raw_businesses USING GIN (detected_keywords);
CREATE INDEX IF NOT EXISTS idx_raw_businesses_name_trgm
  ON public.raw_businesses USING GIN (lower(unaccent(name)) gin_trgm_ops);
```

### 2.5 Triggers PostGIS, Deduplicación, RPCs Atómicos y RLS

1. **Trigger PostGIS `< 300m` (`trg_raw_businesses_compute_anchors`):**
   - Sincroniza `NEW.geom := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)`.
   - Si `NEW.block_id IS NULL` y existen bloques en `NEW.sector_id`, asigna automáticamente el `geo_blocks.id` más cercano (`ORDER BY geom <-> NEW.geom LIMIT 1`).
   - Busca hasta **2 `geo_anchors` activos dentro de `< 300m`** (`ST_DWithin(geom::geography, NEW.geom::geography, 300) ORDER BY geom <-> NEW.geom LIMIT 2`), guarda `{ anchor_id, name, anchor_type, distance_m }` en `nearest_anchors` y genera `landmark_reference` (`"A 45m de Mango Bajito Catia y a 110m de Estación Metro Pérez Bonalde"`).
2. **Deduplicación (`upsert_raw_business_rpc`):**
   - Coincidencia exacta por `place_id`, o espacial `< 15m` (`ST_DWithin`) + similitud trigram `similarity(lower(unaccent(name)), lower(unaccent(p_name))) > 0.85` dentro de la misma `zone_id`. Fusiona datos nuevos sin duplicar ni revertir registros `MIGRATED`/`DISCARDED`.
3. **Migración 1-Clic (`migrate_raw_business_rpc`):**
   - Verifica `public.is_encatia_admin()`, bloquea fila `FOR UPDATE`, genera `slug` único, convierte `opening_hours_raw` de Google Business a `WeeklySchedule` (o `DEFAULT_WEEKLY_SCHEDULE` si vacío), inserta en `public.businesses` (con `state_id`/`zone_id`, `sector`, `sector_id`, `block_id`, `latitude`, `longitude`, `tags`, `payment_methods`, `landmark_reference`) y actualiza `raw_businesses.status = 'MIGRATED'`.
4. **RLS Esticto:**
   - `geo_states`, `zones`, `geo_sectors`, `geo_anchors`: lectura pública de registros activos (`SELECT`), mutaciones solo `public.is_encatia_admin()`.
   - `geo_blocks`, `scan_jobs`, `raw_businesses`: acceso exclusivo `public.is_encatia_admin()` (oculto a visitantes y comerciantes).
   - Cierre obligatorio: `NOTIFY pgrst, 'reload schema';`.

---

## 3. Diccionario de Señales Comerciales (Venezuela) y Lead Scoring

### 3.1 Diccionario de Señales y Mapeo

| Categoría | Keywords (`detected_keywords`) | Variantes Detectadas (Bio / Web / Posts / GBP) | Impacto al Migrar a `enCatia` |
| :--- | :--- | :--- | :--- |
| **Pagos** | `cashea`, `krece`, `pago-movil`, `zelle`, `binance`, `bcv`, `divisas`, `punto` | `cashea`, `krece`, `pago movil`, `pagomovil`, `zelle`, `binance`, `usdt`, `bcv`, `divisas`, `punto` | Mapea a `payment_methods` (`cashea`, `pago-movil`, `zelle`, `binance`, `punto`, `efectivo-usd`, `efectivo-bs`; fallback `['pago-movil']`). |
| **Servicios** | `delivery`, `envios`, `pick-up`, `24-horas`, `mayor-y-detal` | `delivery`, `motorizado`, `envios`, `envíos`, `pick up`, `pickup`, `24 horas`, `24/7`, `mayor y detal` | Activa `has_delivery = true` (`delivery`/`envios`) y agrega `tags` semánticos. |
| **Promociones** | `2x1`, `3x2`, `combo`, `oferta`, `promo`, `descuento`, `porcentaje`, `gratis`, `regalo` | `2x1`, `3x2`, `combo`, `oferta`, `promo`, `descuento`, `\d+\s*%`, `gratis`, `regalo` | Pobla `detected_promos` JSONB e impulsa `Tier B` cuando no hay web propia. |

### 3.2 Clasificación Automática (`calculateLeadTier`)

1. **`hasOwnWebsite`:** Dominios como `linktr.ee`, `bio.link`, `beacons.ai`, `wa.me`, `instagram.com`, `tiktok.com`, `facebook.com` cuentan como **sin web propia** (`false`).
2. **`Tier A` (Plan VIP + AIPOS Express):** `instagram_followers > 10000 || reviews_count > 100`.
3. **`Tier B` (Plan Comercio):** `(instagram_followers >= 1000 && instagram_followers <= 10000) || (detected_promos.length > 0 && !hasOwnWebsite)`.
4. **`Tier C` (Alta Gratis + Sticker QR):** `< 1000` seguidores y `<= 100` reseñas sin promos destacadas sin web propia, o presencia exclusiva en Maps/Google Business *(con marca de oportunidad adicional cuando `is_gbp_claimed === false`)*.

---

## 4. Contratos Frontend, Subdominios e Integración en `/admin`

### 4.1 Resolución Multi-Tenant en `src/` (`AppShell.tsx` + `ZoneWelcomeSplash.tsx`)

1. **Contrato `ResolvedTenantContext` (`resolveTenantByHost`):**
   - `mode: 'national' | 'state' | 'zone'`
   - `activeState: GeoState | null`
   - `activeZone: ZoneConfig | null`
   - `availableZonesInScope: ZoneConfig[]`
2. **Reglas de UX obligatorias según `mode`:**
   - **`mode === 'state'` (ej. `encaracas.esmasbarato.com`):**
     - Abre automáticamente `ZoneWelcomeSplash` mostrando las zonas de ese Estado (`geo_states.id`), salvo que el usuario haya marcado *"No mostrar de nuevo"*.
     - El `<select>` en la barra superior de [`AppShell.tsx`](../src/components/layout/AppShell.tsx#L245-L260) muestra **"Todas las zonas de {activeState.display_city}"** + lista dinámica de zonas de ese Estado; al elegir una zona, filtra `HomePage` por esa zona o navega a ella.
     - El menú desplegable de 3 líneas conserva *"Más zonas"*.
   - **`mode === 'zone'` (ej. `encatia.esmasbarato.com`):**
     - **NO** abre `ZoneWelcomeSplash` automáticamente al entrar.
     - El `<select>` de la barra superior muestra únicamente los **Sectores** de esa zona (`geo_sectors` / `activeZone.sectors`), ej. `Todo Catia`, `Pérez Bonalde`, `Plaza Sucre`.
     - El menú desplegable de 3 líneas conserva *"Más zonas"* para cambiar de zona o estado manualmente.
   - **`mode === 'national'` (ej. `esmasbarato.com`):**
     - Abre `ZoneWelcomeSplash` con el carrusel completo de `geo_states` cargado dinámicamente desde base de datos.

### 4.2 Módulo en `/admin` (`AdminPage.tsx` → Pestaña `"Escáner & Prospectos"`)

1. **Selector en Árbol (`GeoTreeSelector.tsx`):**
   - Árbol interactivo colapsable de 4 niveles: **`Estado` → `Zona` → `Sector` → `Bloque`**.
   - Permite al Admin:
     - Seleccionar exactamente en qué `Estado / Zona / Sector / Bloque(s)` ejecutará el escaneo y dónde quedará ubicada la data capturada.
     - Crear o renombrar bloques (`geo_blocks`) y visualizar la cuadrícula de 200m sobre un mapa Leaflet interactivo.
     - Elegir el motor de extracción para ese lote: **`Scraping Grid 200m (gosom · Default)`** o **`Google Places API (New)`** (con contador de cuota diaria disponible).
2. **Maestro de Estados y Zonas (`ZonesMasterPanel.tsx`):**
   - Actualizado para exigir `state_id` relacional (`geo_states`) al crear o editar cualquier zona, además de gestionar `geo_sectors` y `geo_anchors`.
3. **Tabla de Prospectos (`GeoScannerPanel.tsx` con `DataTable`):**
   - Usa el componente estándar [`DataTable`](../src/components/ui/DataTable.tsx) (`@tanstack/react-table` + paginación + menú `MoreVertical`).
   - Filtros combinables: árbol activo (`Estado / Zona / Sector / Bloque`), `Lead Tier (A/B/C)`, `Estado Pipeline (RAW/ENRICHED/MIGRATED/DISCARDED)`, keywords (`Cashea`, `Delivery`, `2x1 / Promo`) y badge `GBP Sin Reclamar` (`is_gbp_claimed === false`).
   - **Acciones `MoreVertical` (`RowActionItem<RawBusiness>[]`):**
     - **`Migrar a enCatia (1 clic)`**: convierte a `businesses` usando `createUniqueSlug` y `normalizeVenezuelanPhone` (si falta teléfono válido, abre mini modal `react-hook-form` + `zod`), hereda `zone_id`, `sector`, `sector_id`, `block_id`, `latitude`, `longitude`, `tags`, `payment_methods`, `has_delivery`, `schedule` (desde Google Business `opening_hours_raw`) y `landmark_reference` (`<300m` anclas). Ofrece botón directo a **Sticker QR**.
     - **`Completar con Google Places`** (consumo puntual con API Key si faltan teléfono/horarios).
     - **`Ver detalle, Google Business y anclas`** (horarios GBP, fotos, estado reclamado, promos detectadas, anclas `<300m`).
     - **`Abrir WhatsApp`** / **`Abrir Instagram`** / **`Descartar prospecto`**.
4. **Arquitectura Dual (`DemoLocalRepository` ↔ `SupabaseRepository`):**
   - En modo `demo`, `DemoLocalRepository` precarga `geo_states`, `zones` (con `state_id`), `geo_sectors`, `geo_blocks` de Catia, los 10 `geo_anchors` y ~24 `raw_businesses` realistas, además de un simulador local de cuadrícula `200m` para probar todo el flujo en `/admin` sin Docker/VPS.

---

## 5. Plan de Piloto y Criterios de Aceptación (QA Gate)

1. **Piloto Acotado — 1 km² en Pérez Bonalde / Plaza Sucre (`zone-catia`):**
   - Árbol seleccionado: `Distrito Capital (Caracas) → Catia → Pérez Bonalde / Plaza Sucre → Bloques 200m`.
   - **Smoke Inicial:** 20–50 comercios reales extraídos con `gosom/google-maps-scraper` + ficha Google Business + `crawl4ai`/`instaloader`.
   - **Benchmark de Densidad (Skill):** ≥ 150 comercios en `1 km²` multi-categoría.
   - **Verificaciones obligatorias:** `0` duplicados (`place_id` y `<15m + >85%`), `100%` con referencia a `<= 2` anclas `<300m`, y reporte de tasa de cruce (`% WhatsApp E.164`, `% Instagram`, `% Google Business sin reclamar`, `% señales Cashea/Delivery`, distribución `Tier A/B/C`).
2. **Compuerta Final de Calidad en Verde:**
   - `npx oxlint && npx tsc --noEmit && npm run test && npm run build` (`0` errores) + `pytest` en `services/geo-scanner/enricher/` + validación de endpoints `api.esmasbarato.com` en Linveo VPS.
