-- Fecha y hora: 2026-12-01 09:56:52-04:00 (America/Caracas)
-- Migración 03: Árbol Geográfico Relacional Multi-Tenant (geo_states -> zones -> geo_sectors -> geo_blocks),
-- Motor de Puntos Ancla PostGIS (<300m), Deduplicación Espacial (<15m + >85% similitud) y Pipeline Geo-Scanner.

BEGIN;

-- 1. Extensiones geoespaciales y búsqueda difusa
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Función inmutable segura para índices GIN con unaccent + lower en PostgreSQL 17
CREATE OR REPLACE FUNCTION public.immutable_unaccent_lower(p_text TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
AS $$
  SELECT lower(public.unaccent('public.unaccent', coalesce(p_text, '')));
$$;

-- 2. Compatibilidad Multi-Zona en public.businesses (reemplazar CHECK cerrado a los 12 sectores de Catia)
ALTER TABLE public.businesses
  DROP CONSTRAINT IF EXISTS businesses_sector_check;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'businesses_sector_nonempty_check'
  ) THEN
    ALTER TABLE public.businesses
      ADD CONSTRAINT businesses_sector_nonempty_check
      CHECK (char_length(trim(sector)) > 0);
  END IF;
END $$;

-- =========================================================================
-- 3. NIVEL 1 DEL ÁRBOL: public.geo_states (Estados / Regiones Multi-Tenant)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.geo_states (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  display_city TEXT NOT NULL,
  subdomain TEXT UNIQUE,
  alt_domains TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('active', 'pending', 'inactive')),
  center_lat DOUBLE PRECISION NOT NULL,
  center_lng DOUBLE PRECISION NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
)
VALUES
  ('state-distrito-capital', 'caracas', 'Distrito Capital', 'Caracas', 'encaracas.esmasbarato.com', ARRAY['encaracas.dpana.com.ve'], 'active', 10.5000, -66.9167, 10),
  ('state-la-guaira', 'la-guaira', 'La Guaira', 'La Guaira', 'enlaguaira.esmasbarato.com', ARRAY['enlaguaira.dpana.com.ve'], 'active', 10.5990, -66.9330, 20),
  ('state-miranda', 'miranda', 'Miranda', 'Miranda / Gran Caracas', 'enmiranda.esmasbarato.com', '{}', 'pending', 10.4806, -66.8036, 30),
  ('state-zulia', 'zulia', 'Zulia', 'Maracaibo', 'enzulia.esmasbarato.com', '{}', 'inactive', 10.6545, -71.6406, 40),
  ('state-carabobo', 'carabobo', 'Carabobo', 'Valencia', 'encarabobo.esmasbarato.com', '{}', 'inactive', 10.1620, -68.0077, 50),
  ('state-lara', 'lara', 'Lara', 'Barquisimeto', 'enlara.esmasbarato.com', '{}', 'inactive', 10.0678, -69.3474, 60),
  ('state-aragua', 'aragua', 'Aragua', 'Maracay', 'enaragua.esmasbarato.com', '{}', 'inactive', 10.2469, -67.5958, 70),
  ('state-anzoategui', 'anzoategui', 'Anzoátegui', 'Puerto La Cruz / Barcelona', 'enanzoategui.esmasbarato.com', '{}', 'inactive', 10.2146, -64.6328, 80),
  ('state-bolivar', 'bolivar', 'Bolívar', 'Ciudad Guayana', 'enbolivar.esmasbarato.com', '{}', 'inactive', 8.3114, -62.7116, 90),
  ('state-tachira', 'tachira', 'Táchira', 'San Cristóbal', 'entachira.esmasbarato.com', '{}', 'inactive', 7.7669, -72.2250, 100),
  ('state-merida', 'merida', 'Mérida', 'Mérida', 'enmerida.esmasbarato.com', '{}', 'inactive', 8.5897, -71.1561, 110),
  ('state-nueva-esparta', 'nueva-esparta', 'Nueva Esparta', 'Margarita', 'enmargarita.esmasbarato.com', '{}', 'inactive', 10.9971, -63.9113, 120)
ON CONFLICT (id) DO UPDATE SET
  subdomain = EXCLUDED.subdomain,
  status = EXCLUDED.status,
  sort_order = EXCLUDED.sort_order;

-- =========================================================================
-- 4. NIVEL 2 DEL ÁRBOL: Relación FK state_id en public.zones + Subdominios esmasbarato.com
-- =========================================================================
ALTER TABLE public.zones
  ADD COLUMN IF NOT EXISTS state_id TEXT REFERENCES public.geo_states(id) ON DELETE RESTRICT;

UPDATE public.zones
SET state_id = CASE
  WHEN state ILIKE '%Guaira%' OR slug IN ('la-guaira', 'maiquetia') THEN 'state-la-guaira'
  ELSE 'state-distrito-capital'
END
WHERE state_id IS NULL;

-- Completar catálogo relacional de zonas iniciales y dominios *.esmasbarato.com
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, center_lat, center_lng, bounds, payment_info
)
VALUES
  (
    'zone-catia', 'state-distrito-capital', 'catia', 'encatia.esmasbarato.com',
    ARRAY['encatia.dpana.com.ve', 'encatia.com', 'www.encatia.com', 'localhost', '127.0.0.1'],
    'enCatia', 'Catia', 'Caracas', 'Distrito Capital', '/brand/encatia-light.svg', '+100',
    'active', TRUE, 10.5150, -66.9420,
    '{"north": 10.534, "south": 10.494, "east": -66.918, "west": -66.972}'::jsonb,
    '{"holder_name": "dPana Soft / esmasbarato Hub", "holder_id": "J-50123456-0", "pago_movil_bank": "Banesco (0134)", "pago_movil_phone": "0414-3662876", "zelle_email": "pagos@dpana.com.ve", "binance_id": "dPanaPay-VE"}'::jsonb
  ),
  (
    'zone-el-silencio', 'state-distrito-capital', 'el-silencio', 'enelsilencio.esmasbarato.com',
    ARRAY['enelsilencio.dpana.com.ve', 'enelsilencio.com'],
    'enElSilencio', 'El Silencio', 'Caracas', 'Distrito Capital', '/brand/enelsilencio-light.svg', '+100',
    'inactive', TRUE, 10.5050, -66.9180,
    '{"north": 10.520, "south": 10.490, "east": -66.900, "west": -66.935}'::jsonb,
    '{"holder_name": "dPana Soft / esmasbarato Hub", "holder_id": "J-50123456-0", "pago_movil_bank": "Banesco (0134)", "pago_movil_phone": "0414-3662876", "zelle_email": "pagos@dpana.com.ve", "binance_id": "dPanaPay-VE"}'::jsonb
  ),
  (
    'zone-el-valle', 'state-distrito-capital', 'el-valle', 'enelvalle.esmasbarato.com',
    ARRAY['enelvalle.dpana.com.ve', 'enelvalle.com'],
    'enElValle', 'El Valle', 'Caracas', 'Distrito Capital', '/brand/enelvalle-light.svg', '+50',
    'pending', TRUE, 10.4640, -66.9060,
    '{"north": 10.482, "south": 10.442, "east": -66.885, "west": -66.932}'::jsonb,
    '{"holder_name": "dPana Soft / esmasbarato Hub", "holder_id": "J-50123456-0", "pago_movil_bank": "Banesco (0134)", "pago_movil_phone": "0414-3662876", "zelle_email": "pagos@dpana.com.ve", "binance_id": "dPanaPay-VE"}'::jsonb
  ),
  (
    'zone-petare', 'state-distrito-capital', 'petare', 'enpetare.esmasbarato.com',
    ARRAY['enpetare.dpana.com.ve', 'enpetare.com'],
    'enPetare', 'Petare', 'Caracas', 'Distrito Capital', '/brand/enpetare-light.svg', '+100',
    'inactive', TRUE, 10.4780, -66.8090,
    '{"north": 10.495, "south": 10.460, "east": -66.780, "west": -66.835}'::jsonb,
    '{"holder_name": "dPana Soft / esmasbarato Hub", "holder_id": "J-50123456-0", "pago_movil_bank": "Banesco (0134)", "pago_movil_phone": "0414-3662876", "zelle_email": "pagos@dpana.com.ve", "binance_id": "dPanaPay-VE"}'::jsonb
  ),
  (
    'zone-chacao', 'state-distrito-capital', 'chacao', 'enchacao.esmasbarato.com',
    ARRAY['enchacao.dpana.com.ve', 'enchacao.com'],
    'enChacao', 'Chacao', 'Caracas', 'Distrito Capital', '/brand/enchacao-light.svg', '+100',
    'inactive', TRUE, 10.4960, -66.8530,
    '{"north": 10.512, "south": 10.480, "east": -66.835, "west": -66.872}'::jsonb,
    '{"holder_name": "dPana Soft / esmasbarato Hub", "holder_id": "J-50123456-0", "pago_movil_bank": "Banesco (0134)", "pago_movil_phone": "0414-3662876", "zelle_email": "pagos@dpana.com.ve", "binance_id": "dPanaPay-VE"}'::jsonb
  ),
  (
    'zone-maiquetia', 'state-la-guaira', 'maiquetia', 'enmaiquetia.esmasbarato.com',
    ARRAY['enmaiquetia.dpana.com.ve', 'enlaguaira.esmasbarato.com', 'enlaguaira.dpana.com.ve'],
    'enMaiquetia', 'Maiquetía', 'La Guaira', 'La Guaira', '/brand/enmaiquetia-light.svg', '+100',
    'active', TRUE, 10.5990, -66.9330,
    '{"north": 10.625, "south": 10.575, "east": -66.840, "west": -67.040}'::jsonb,
    '{"holder_name": "dPana Soft / esmasbarato Hub", "holder_id": "J-50123456-0", "pago_movil_bank": "Banesco (0134)", "pago_movil_phone": "0414-3662876", "zelle_email": "pagos@dpana.com.ve", "binance_id": "dPanaPay-VE"}'::jsonb
  )
ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains;

CREATE INDEX IF NOT EXISTS idx_zones_state_id ON public.zones (state_id, status);

-- Endurecer política de escritura en zones a solo rol admin
DROP POLICY IF EXISTS "Admin gestiona zonas" ON public.zones;
CREATE POLICY zones_admin_manage
  ON public.zones FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

-- =========================================================================
-- 5. NIVEL 3 DEL ÁRBOL: public.geo_sectors (Sectores por Zona)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.geo_sectors (
  id TEXT PRIMARY KEY,
  zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  short_label TEXT NOT NULL,
  center_lat DOUBLE PRECISION NOT NULL,
  center_lng DOUBLE PRECISION NOT NULL,
  bounds JSONB NOT NULL,
  geom GEOMETRY(Polygon, 4326),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (zone_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_geo_sectors_zone ON public.geo_sectors (zone_id, is_active);
CREATE INDEX IF NOT EXISTS idx_geo_sectors_geom ON public.geo_sectors USING GIST (geom);

INSERT INTO public.geo_sectors (id, zone_id, slug, name, short_label, center_lat, center_lng, bounds)
VALUES
  ('sec-catia-perez-bonalde', 'zone-catia', 'perez-bonalde', 'Pérez Bonalde', 'Pérez Bonalde', 10.5119, -66.9445, '{"north": 10.5155, "south": 10.5085, "east": -66.9405, "west": -66.9485}'::jsonb),
  ('sec-catia-plaza-sucre', 'zone-catia', 'plaza-sucre', 'Plaza Sucre', 'Plaza Sucre', 10.5144, -66.9422, '{"north": 10.5180, "south": 10.5115, "east": -66.9385, "west": -66.9455}'::jsonb),
  ('sec-catia-bulevar', 'zone-catia', 'bulevar-catia', 'Bulevar de Catia', 'Bulevar', 10.5132, -66.9433, '{"north": 10.5162, "south": 10.5105, "east": -66.9398, "west": -66.9468}'::jsonb),
  ('sec-catia-propatria', 'zone-catia', 'propatria', 'Propatria', 'Propatria', 10.5067, -66.9522, '{"north": 10.5105, "south": 10.5030, "east": -66.9480, "west": -66.9565}'::jsonb),
  ('sec-catia-los-flores', 'zone-catia', 'los-flores', 'Los Flores de Catia', 'Los Flores', 10.5175, -66.9390, '{"north": 10.5210, "south": 10.5145, "east": -66.9350, "west": -66.9425}'::jsonb),
  ('sec-catia-alta-vista', 'zone-catia', 'alta-vista', 'Alta Vista', 'Alta Vista', 10.5192, -66.9450, '{"north": 10.5230, "south": 10.5155, "east": -66.9410, "west": -66.9490}'::jsonb),
  ('sec-catia-magallanes', 'zone-catia', 'los-magallanes', 'Los Magallanes', 'Magallanes', 10.5148, -66.9535, '{"north": 10.5185, "south": 10.5110, "east": -66.9495, "west": -66.9575}'::jsonb),
  ('sec-catia-la-silsa', 'zone-catia', 'la-silsa', 'La Silsa', 'La Silsa', 10.5055, -66.9380, '{"north": 10.5090, "south": 10.5020, "east": -66.9340, "west": -66.9420}'::jsonb),
  ('sec-catia-casalta', 'zone-catia', 'casalta', 'Casalta', 'Casalta', 10.5020, -66.9560, '{"north": 10.5055, "south": 10.4985, "east": -66.9520, "west": -66.9600}'::jsonb),
  ('sec-catia-gramoven', 'zone-catia', 'gramoven', 'Gramovén', 'Gramovén', 10.5220, -66.9565, '{"north": 10.5260, "south": 10.5180, "east": -66.9520, "west": -66.9610}'::jsonb),
  ('sec-catia-gato-negro', 'zone-catia', 'gato-negro', 'Gato Negro', 'Gato Negro', 10.5125, -66.9345, '{"north": 10.5160, "south": 10.5090, "east": -66.9305, "west": -66.9385}'::jsonb),
  ('sec-catia-ruperto-lugo', 'zone-catia', 'ruperto-lugo', 'Ruperto Lugo', 'Ruperto Lugo', 10.5165, -66.9320, '{"north": 10.5200, "south": 10.5130, "east": -66.9280, "west": -66.9360}'::jsonb),
  ('sec-maiquetia-centro', 'zone-maiquetia', 'maiquetia-centro', 'Maiquetía Centro', 'Maiquetía', 10.5990, -66.9530, '{"north": 10.6040, "south": 10.5940, "east": -66.9460, "west": -66.9600}'::jsonb),
  ('sec-el-valle-jardines', 'zone-el-valle', 'los-jardines', 'Los Jardines del Valle', 'Los Jardines', 10.4640, -66.9060, '{"north": 10.4700, "south": 10.4580, "east": -66.9000, "west": -66.9120}'::jsonb)
ON CONFLICT (id) DO NOTHING;

UPDATE public.geo_sectors
SET geom = ST_MakeEnvelope(
  (bounds->>'west')::DOUBLE PRECISION,
  (bounds->>'south')::DOUBLE PRECISION,
  (bounds->>'east')::DOUBLE PRECISION,
  (bounds->>'north')::DOUBLE PRECISION,
  4326
)
WHERE geom IS NULL AND bounds ? 'west';

-- =========================================================================
-- 6. NIVEL 4 DEL ÁRBOL: public.geo_blocks (Bloques / Cuadras ~200m Híbridos)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.geo_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sector_id TEXT NOT NULL REFERENCES public.geo_sectors(id) ON DELETE CASCADE,
  zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  label TEXT NOT NULL,
  center_lat DOUBLE PRECISION NOT NULL,
  center_lng DOUBLE PRECISION NOT NULL,
  radius_m INTEGER NOT NULL DEFAULT 200 CHECK (radius_m BETWEEN 50 AND 1000),
  bounds JSONB NOT NULL,
  geom GEOMETRY(Point, 4326) NOT NULL,
  is_manual BOOLEAN NOT NULL DEFAULT FALSE,
  last_scanned_at TIMESTAMPTZ,
  raw_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (sector_id, code)
);

CREATE INDEX IF NOT EXISTS idx_geo_blocks_geom ON public.geo_blocks USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_geo_blocks_sector ON public.geo_blocks (sector_id, zone_id);

CREATE OR REPLACE FUNCTION public.sync_point_geom_4326()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.geom := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_block_geom_4326()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.geom := ST_SetSRID(ST_MakePoint(NEW.center_lng, NEW.center_lat), 4326);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_geo_blocks_sync_geom ON public.geo_blocks;
CREATE TRIGGER trg_geo_blocks_sync_geom
  BEFORE INSERT OR UPDATE OF center_lat, center_lng ON public.geo_blocks
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_block_geom_4326();

-- Semilla inicial de bloques piloto de 200m en Pérez Bonalde y Plaza Sucre
INSERT INTO public.geo_blocks (sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual)
VALUES
  ('sec-catia-perez-bonalde', 'zone-catia', 'PB-R01-C01', 'Salida Metro Pérez Bonalde / Av. España', 10.5119, -66.9445, 200, '{"north":10.5128,"south":10.5110,"east":-66.9436,"west":-66.9454}'::jsonb, ST_SetSRID(ST_MakePoint(-66.9445, 10.5119), 4326), FALSE),
  ('sec-catia-perez-bonalde', 'zone-catia', 'PB-R01-C02', 'Corredor Av. Atlántico / Mercado de Catia', 10.5107, -66.9454, 200, '{"north":10.5116,"south":10.5098,"east":-66.9445,"west":-66.9463}'::jsonb, ST_SetSRID(ST_MakePoint(-66.9454, 10.5107), 4326), FALSE),
  ('sec-catia-plaza-sucre', 'zone-catia', 'PS-R01-C01', 'Entorno Plaza Sucre / Av. Sucre', 10.5144, -66.9422, 200, '{"north":10.5153,"south":10.5135,"east":-66.9413,"west":-66.9431}'::jsonb, ST_SetSRID(ST_MakePoint(-66.9422, 10.5144), 4326), FALSE),
  ('sec-catia-bulevar', 'zone-catia', 'BC-R01-C01', 'Bulevar Central Mango Bajito - Traki', 10.5129, -66.9434, 200, '{"north":10.5138,"south":10.5120,"east":-66.9425,"west":-66.9443}'::jsonb, ST_SetSRID(ST_MakePoint(-66.9434, 10.5129), 4326), FALSE)
ON CONFLICT (sector_id, code) DO NOTHING;

-- Añadir referencias opcionales de trazabilidad en businesses
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS state_id TEXT REFERENCES public.geo_states(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sector_id TEXT REFERENCES public.geo_sectors(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS block_id UUID REFERENCES public.geo_blocks(id) ON DELETE SET NULL;

-- =========================================================================
-- 7. MOTOR DE PUNTOS ANCLA: public.geo_anchors + 10 Anclas Semilla en Catia
-- =========================================================================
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

CREATE INDEX IF NOT EXISTS idx_geo_anchors_geom ON public.geo_anchors USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_geo_anchors_zone_type ON public.geo_anchors (zone_id, anchor_type, is_active);

DROP TRIGGER IF EXISTS trg_geo_anchors_sync_geom ON public.geo_anchors;
CREATE TRIGGER trg_geo_anchors_sync_geom
  BEFORE INSERT OR UPDATE OF latitude, longitude ON public.geo_anchors
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_point_geom_4326();

INSERT INTO public.geo_anchors (
  zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom
)
VALUES
  ('zone-catia', 'sec-catia-perez-bonalde', 'perez-bonalde', 'Estación Metro Pérez Bonalde', 'METRO', 'Bulevar España con Av. Sucre', 10.5119, -66.9445, ST_SetSRID(ST_MakePoint(-66.9445, 10.5119), 4326)),
  ('zone-catia', 'sec-catia-plaza-sucre', 'plaza-sucre', 'Plaza Sucre de Catia', 'PLAZA', 'Av. Sucre frente a la Iglesia El Carmen', 10.5142, -66.9424, ST_SetSRID(ST_MakePoint(-66.9424, 10.5142), 4326)),
  ('zone-catia', 'sec-catia-plaza-sucre', 'plaza-sucre', 'Estación Metro Plaza Sucre', 'METRO', 'Av. Sucre, salida Plaza Sucre', 10.5147, -66.9418, ST_SetSRID(ST_MakePoint(-66.9418, 10.5147), 4326)),
  ('zone-catia', 'sec-catia-bulevar', 'bulevar-catia', 'Mango Bajito Catia', 'RETAIL_CHAIN', 'Bulevar de Catia, tramo central', 10.5125, -66.9438, ST_SetSRID(ST_MakePoint(-66.9438, 10.5125), 4326)),
  ('zone-catia', 'sec-catia-bulevar', 'bulevar-catia', 'Traki Bulevar de Catia', 'RETAIL_CHAIN', 'Bulevar de Catia', 10.5131, -66.9431, ST_SetSRID(ST_MakePoint(-66.9431, 10.5131), 4326)),
  ('zone-catia', 'sec-catia-perez-bonalde', 'perez-bonalde', 'Farmatodo Av. Sucre / Pérez Bonalde', 'RETAIL_CHAIN', 'Av. Sucre cerca de Pérez Bonalde', 10.5112, -66.9449, ST_SetSRID(ST_MakePoint(-66.9449, 10.5112), 4326)),
  ('zone-catia', 'sec-catia-bulevar', 'bulevar-catia', 'Banco de Venezuela Bulevar de Catia', 'BANK', 'Bulevar de Catia con Calle Argentina', 10.5136, -66.9428, ST_SetSRID(ST_MakePoint(-66.9428, 10.5136), 4326)),
  ('zone-catia', 'sec-catia-perez-bonalde', 'perez-bonalde', 'Banesco Pérez Bonalde', 'BANK', 'Av. España, Pérez Bonalde', 10.5121, -66.9441, ST_SetSRID(ST_MakePoint(-66.9441, 10.5121), 4326)),
  ('zone-catia', 'sec-catia-perez-bonalde', 'perez-bonalde', 'Mercado Municipal de Catia', 'MALL', 'Calle Colombia / Av. Atlántico', 10.5105, -66.9456, ST_SetSRID(ST_MakePoint(-66.9456, 10.5105), 4326)),
  ('zone-catia', 'sec-catia-propatria', 'propatria', 'C.C. Propatria', 'MALL', 'Av. Bolívar frente a Metro Propatria', 10.5067, -66.9522, ST_SetSRID(ST_MakePoint(-66.9522, 10.5067), 4326))
ON CONFLICT (zone_id, name) DO NOTHING;

-- =========================================================================
-- 8. TRABAJOS DE ESCANEO Y PROSPECTOS CRUDOS: scan_jobs + raw_businesses
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.scan_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state_id TEXT NOT NULL REFERENCES public.geo_states(id) ON DELETE CASCADE,
  zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  sector_id TEXT NOT NULL REFERENCES public.geo_sectors(id) ON DELETE CASCADE,
  block_ids UUID[] NOT NULL DEFAULT '{}',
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
  whatsapp_e164 TEXT,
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
  status TEXT NOT NULL DEFAULT 'RAW'
    CHECK (status IN ('RAW', 'ENRICHED', 'MIGRATED', 'DISCARDED')),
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
  ON public.raw_businesses USING GIN (public.immutable_unaccent_lower(name) gin_trgm_ops);

-- =========================================================================
-- 9. TRIGGER POSTGIS: Cálculo Automático de 2 Anclas (<300m) + Bloque Cercano
-- =========================================================================
CREATE OR REPLACE FUNCTION public.compute_raw_business_spatial_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_anchors JSONB;
  v_first_name TEXT;
  v_first_dist INTEGER;
  v_second_name TEXT;
  v_second_dist INTEGER;
  v_count INTEGER;
BEGIN
  NEW.geom := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326);
  NEW.updated_at := NOW();

  -- Resolver block_id automáticamente dentro del sector si no fue fijado manualmente
  IF NEW.block_id IS NULL AND NEW.sector_id IS NOT NULL THEN
    SELECT b.id INTO NEW.block_id
    FROM public.geo_blocks b
    WHERE b.sector_id = NEW.sector_id
    ORDER BY b.geom <-> NEW.geom
    LIMIT 1;
  END IF;

  -- Buscar hasta 2 geo_anchors activos en un radio de 300 metros
  WITH nearby AS (
    SELECT
      a.id,
      a.name,
      a.anchor_type,
      ROUND(ST_Distance(a.geom::geography, NEW.geom::geography))::INTEGER AS distance_m
    FROM public.geo_anchors a
    WHERE a.zone_id = NEW.zone_id
      AND a.is_active = TRUE
      AND ST_DWithin(a.geom::geography, NEW.geom::geography, 300)
    ORDER BY a.geom <-> NEW.geom
    LIMIT 2
  )
  SELECT
    COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'anchor_id', n.id,
          'name', n.name,
          'anchor_type', n.anchor_type,
          'distance_m', n.distance_m
        )
      ),
      '[]'::jsonb
    ),
    COUNT(*)::INTEGER
  INTO v_anchors, v_count
  FROM nearby n;

  NEW.nearest_anchors := v_anchors;

  -- Generar landmark_reference sugerido si viene vacío
  IF COALESCE(trim(NEW.landmark_reference), '') = '' THEN
    IF v_count >= 2 THEN
      v_first_name := v_anchors->0->>'name';
      v_first_dist := (v_anchors->0->>'distance_m')::INTEGER;
      v_second_name := v_anchors->1->>'name';
      v_second_dist := (v_anchors->1->>'distance_m')::INTEGER;
      NEW.landmark_reference := format(
        'A %sm de %s y a %sm de %s',
        v_first_dist, v_first_name, v_second_dist, v_second_name
      );
    ELSIF v_count = 1 THEN
      v_first_name := v_anchors->0->>'name';
      v_first_dist := (v_anchors->0->>'distance_m')::INTEGER;
      NEW.landmark_reference := format('Cerca de %s (a %sm)', v_first_name, v_first_dist);
    ELSE
      NEW.landmark_reference := COALESCE(
        NULLIF(trim(NEW.address_raw), ''),
        format('Sector %s', NEW.sector_slug)
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_raw_businesses_compute_anchors ON public.raw_businesses;
CREATE TRIGGER trg_raw_businesses_compute_anchors
  BEFORE INSERT OR UPDATE OF latitude, longitude, zone_id, sector_id ON public.raw_businesses
  FOR EACH ROW
  EXECUTE FUNCTION public.compute_raw_business_spatial_fields();

-- =========================================================================
-- 10. RPCs ATÓMICOS: Deduplicación (<15m + >85% similitud) y Migración 1-Clic
-- =========================================================================
CREATE OR REPLACE FUNCTION public.upsert_raw_business_rpc(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_place_id TEXT := NULLIF(trim(p_payload->>'place_id'), '');
  v_zone_id TEXT := p_payload->>'zone_id';
  v_name TEXT := trim(p_payload->>'name');
  v_lat DOUBLE PRECISION := (p_payload->>'latitude')::DOUBLE PRECISION;
  v_lng DOUBLE PRECISION := (p_payload->>'longitude')::DOUBLE PRECISION;
  v_point GEOMETRY(Point, 4326) := ST_SetSRID(ST_MakePoint(v_lng, v_lat), 4326);
  v_existing_id UUID;
  v_deduplicated BOOLEAN := FALSE;
  v_row public.raw_businesses;
BEGIN
  -- 1. Coincidencia exacta por place_id
  IF v_place_id IS NOT NULL THEN
    SELECT id INTO v_existing_id
    FROM public.raw_businesses
    WHERE place_id = v_place_id
    LIMIT 1;
  END IF;

  -- 2. Coincidencia espacial (<15m) + similitud trigram de nombre (>85%)
  IF v_existing_id IS NULL THEN
    SELECT id INTO v_existing_id
    FROM public.raw_businesses r
    WHERE r.zone_id = v_zone_id
      AND ST_DWithin(r.geom::geography, v_point::geography, 15)
      AND similarity(
        public.immutable_unaccent_lower(r.name),
        public.immutable_unaccent_lower(v_name)
      ) > 0.85
    ORDER BY r.geom <-> v_point
    LIMIT 1;
  END IF;

  IF v_existing_id IS NOT NULL THEN
    v_deduplicated := TRUE;
    UPDATE public.raw_businesses
    SET
      phone_raw = COALESCE(NULLIF(trim(p_payload->>'phone_raw'), ''), phone_raw),
      whatsapp_e164 = COALESCE(NULLIF(trim(p_payload->>'whatsapp_e164'), ''), whatsapp_e164),
      email = COALESCE(NULLIF(trim(p_payload->>'email'), ''), email),
      website = COALESCE(NULLIF(trim(p_payload->>'website'), ''), website),
      instagram_handle = COALESCE(NULLIF(trim(p_payload->>'instagram_handle'), ''), instagram_handle),
      instagram_followers = COALESCE((p_payload->>'instagram_followers')::INTEGER, instagram_followers),
      tiktok_url = COALESCE(NULLIF(trim(p_payload->>'tiktok_url'), ''), tiktok_url),
      google_maps_url = COALESCE(NULLIF(trim(p_payload->>'google_maps_url'), ''), google_maps_url),
      is_gbp_claimed = COALESCE((p_payload->>'is_gbp_claimed')::BOOLEAN, is_gbp_claimed),
      rating = COALESCE((p_payload->>'rating')::DOUBLE PRECISION, rating),
      reviews_count = GREATEST(COALESCE((p_payload->>'reviews_count')::INTEGER, 0), reviews_count),
      updated_at = NOW()
    WHERE id = v_existing_id
    RETURNING * INTO v_row;
  ELSE
    INSERT INTO public.raw_businesses (
      place_id, cid, scan_job_id, state_id, zone_id, sector_id, sector_slug, block_id,
      name, category, suggested_category, phone_raw, whatsapp_e164, whatsapp_verified,
      email, website, instagram_handle, instagram_followers, tiktok_url,
      google_maps_url, is_gbp_claimed, opening_hours_raw, photos_urls,
      address_raw, latitude, longitude, geom, rating, reviews_count,
      detected_keywords, detected_promos, lead_tier, lead_score, status, source_engine
    )
    VALUES (
      v_place_id,
      NULLIF(trim(p_payload->>'cid'), ''),
      NULLIF(p_payload->>'scan_job_id', '')::UUID,
      p_payload->>'state_id',
      v_zone_id,
      NULLIF(p_payload->>'sector_id', ''),
      COALESCE(NULLIF(trim(p_payload->>'sector_slug'), ''), 'otro'),
      NULLIF(p_payload->>'block_id', '')::UUID,
      v_name,
      COALESCE(NULLIF(trim(p_payload->>'category'), ''), 'comercio-general'),
      COALESCE(NULLIF(trim(p_payload->>'suggested_category'), ''), 'comercio-general'),
      NULLIF(trim(p_payload->>'phone_raw'), ''),
      NULLIF(trim(p_payload->>'whatsapp_e164'), ''),
      COALESCE((p_payload->>'whatsapp_verified')::BOOLEAN, FALSE),
      NULLIF(trim(p_payload->>'email'), ''),
      NULLIF(trim(p_payload->>'website'), ''),
      NULLIF(trim(p_payload->>'instagram_handle'), ''),
      (p_payload->>'instagram_followers')::INTEGER,
      NULLIF(trim(p_payload->>'tiktok_url'), ''),
      NULLIF(trim(p_payload->>'google_maps_url'), ''),
      (p_payload->>'is_gbp_claimed')::BOOLEAN,
      COALESCE(p_payload->'opening_hours_raw', '{}'::jsonb),
      COALESCE(ARRAY(SELECT jsonb_array_elements_text(COALESCE(p_payload->'photos_urls', '[]'::jsonb))), '{}'),
      COALESCE(p_payload->>'address_raw', ''),
      v_lat,
      v_lng,
      v_point,
      (p_payload->>'rating')::DOUBLE PRECISION,
      COALESCE((p_payload->>'reviews_count')::INTEGER, 0),
      COALESCE(ARRAY(SELECT jsonb_array_elements_text(COALESCE(p_payload->'detected_keywords', '[]'::jsonb))), '{}'),
      COALESCE(p_payload->'detected_promos', '[]'::jsonb),
      COALESCE(p_payload->>'lead_tier', 'C'),
      COALESCE((p_payload->>'lead_score')::INTEGER, 0),
      COALESCE(p_payload->>'status', 'RAW'),
      COALESCE(p_payload->>'source_engine', 'gosom_maps')
    )
    RETURNING * INTO v_row;
  END IF;

  RETURN jsonb_build_object(
    'deduplicated', v_deduplicated,
    'record', to_jsonb(v_row)
  );
END;
$$;

-- =========================================================================
-- 11. POLÍTICAS RLS ESTRICTAS
-- =========================================================================
ALTER TABLE public.geo_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geo_sectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geo_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geo_anchors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scan_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.raw_businesses ENABLE ROW LEVEL SECURITY;

-- Catálogos geográficos públicos en lectura, escritura exclusiva Admin
CREATE POLICY geo_states_public_read ON public.geo_states
  FOR SELECT USING (TRUE);
CREATE POLICY geo_states_admin_all ON public.geo_states
  FOR ALL USING (public.is_encatia_admin()) WITH CHECK (public.is_encatia_admin());

CREATE POLICY geo_sectors_public_read ON public.geo_sectors
  FOR SELECT USING (is_active = TRUE OR public.is_encatia_admin());
CREATE POLICY geo_sectors_admin_all ON public.geo_sectors
  FOR ALL USING (public.is_encatia_admin()) WITH CHECK (public.is_encatia_admin());

CREATE POLICY geo_anchors_public_read ON public.geo_anchors
  FOR SELECT USING (is_active = TRUE OR public.is_encatia_admin());
CREATE POLICY geo_anchors_admin_all ON public.geo_anchors
  FOR ALL USING (public.is_encatia_admin()) WITH CHECK (public.is_encatia_admin());

-- Bloques operativos, trabajos de escaneo y prospectos crudos: 100% privados Admin
CREATE POLICY geo_blocks_admin_only ON public.geo_blocks
  FOR ALL USING (public.is_encatia_admin()) WITH CHECK (public.is_encatia_admin());

CREATE POLICY scan_jobs_admin_only ON public.scan_jobs
  FOR ALL USING (public.is_encatia_admin()) WITH CHECK (public.is_encatia_admin());

CREATE POLICY raw_businesses_admin_only ON public.raw_businesses
  FOR ALL USING (public.is_encatia_admin()) WITH CHECK (public.is_encatia_admin());

COMMIT;

NOTIFY pgrst, 'reload schema';
