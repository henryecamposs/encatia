-- Fecha y hora: 2026-12-02 11:10:00-04:00 (America/Caracas)
-- Reparación de coordenadas reales verificadas (OSM + Google Maps) para los puntos de referencia de Catia (zone-catia)

BEGIN;

WITH repairs (match_name, new_name, new_lat, new_lng, new_addr) AS (
  VALUES
    ('Estación Metro Plaza Sucre', 'Estación Metro Plaza Sucre', 10.51550, -66.94635, 'Av. Sucre, Plaza Sucre, Catia'),
    ('Estación Metro Pérez Bonalde', 'Estación Metro Pérez Bonalde', 10.50797, -66.94753, 'Av. España / Bulevar de Catia, Pérez Bonalde'),
    ('Mango Bajito Bulevar de Catia', 'Mango Bajito Bulevar de Catia', 10.51587, -66.94675, 'Bulevar de Catia con Calle Argentina'),
    ('Mango Bajito Catia', 'Mango Bajito Catia', 10.51587, -66.94675, 'Bulevar de Catia con Calle Argentina'),
    ('Plaza Sucre de Catia', 'Plaza Sucre de Catia', 10.51454, -66.94645, 'Plaza Sucre, Bulevar de Catia'),
    ('Mercado Municipal de Catia', 'Mercado Municipal de Catia', 10.51033, -66.94703, 'Av. Atlántico con Calle Colombia, Catia'),
    ('Entrada Principal Mercado de Catia', 'Entrada Principal Mercado de Catia', 10.51033, -66.94703, 'Calle Colombia con Av. Atlántico, Catia'),
    ('Banesco Pérez Bonalde', 'Banesco Pérez Bonalde', 10.50896, -66.94782, 'Bulevar de Catia, Pérez Bonalde'),
    ('Esquina Banesco Bulevar España', 'Esquina Banesco Bulevar España', 10.50896, -66.94782, 'Bulevar de Catia / Av. España, Pérez Bonalde'),
    ('Banco de Venezuela Bulevar de Catia', 'Banco de Venezuela Bulevar de Catia', 10.50910, -66.94784, 'Bulevar de Catia, tramo Pérez Bonalde'),
    ('Farmatodo Pérez Bonalde', 'Farmatodo Catia / Los Magallanes', 10.51563, -66.94543, 'Calle Real de Los Magallanes con Bulevar, Catia'),
    ('Farmatodo Av. Sucre / Pérez Bonalde', 'Farmatodo Catia / Los Magallanes', 10.51563, -66.94543, 'Calle Real de Los Magallanes con Bulevar, Catia'),
    ('Centro Comercial Propatria', 'Centro Comercial Propatria', 10.50415, -66.95290, 'Av. Principal de Propatria'),
    ('C.C. Propatria', 'C.C. Propatria', 10.50415, -66.95290, 'Av. Principal de Propatria'),
    ('Estación Metro Propatria', 'Estación Metro Propatria', 10.50446, -66.95602, 'Av. 2 de Propatria frente a Plaza del Metro'),
    ('Hospital General del Oeste Dr. José Gregorio Hernández', 'Hospital General del Oeste Dr. José Gregorio Hernández', 10.51615, -66.95482, 'Av. La Laguna, Los Magallanes de Catia'),
    ('Centro Comercial el Lago', 'Centro Comercial El Lago', 10.51310, -66.94805, 'Av. Simón Bolívar, Catia'),
    ('Parque del Oeste AlÃ­ Primera / Salida Metro Gato Negro', 'Parque del Oeste Alí Primera / Salida Metro Gato Negro', 10.51421, -66.93977, 'Av. Sucre, Parque del Oeste Alí Primera')
)
UPDATE public.geo_anchors a
SET
  name = CASE
    WHEN EXISTS (
      SELECT 1 FROM public.geo_anchors x
      WHERE x.zone_id = a.zone_id AND x.name = r.new_name AND x.id <> a.id
    ) THEN a.name
    ELSE r.new_name
  END,
  latitude = r.new_lat,
  longitude = r.new_lng,
  address_short = r.new_addr,
  geom = ST_SetSRID(ST_MakePoint(r.new_lng, r.new_lat), 4326)
FROM repairs r
WHERE a.zone_id = 'zone-catia'
  AND lower(a.name) = lower(r.match_name);

-- Insertar Mundo Total Bulevar de Catia si no existe aún como referencia
INSERT INTO public.geo_anchors (
  state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short,
  latitude, longitude, geom, is_popular, is_active
)
SELECT
  'state-distrito-capital',
  'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'bulevar-catia' LIMIT 1),
  'bulevar-catia',
  'Mundo Total Bulevar de Catia',
  'RETAIL_CHAIN',
  'Bulevar de Catia frente a Plaza Sucre',
  10.51437,
  -66.94665,
  ST_SetSRID(ST_MakePoint(-66.94665, 10.51437), 4326),
  true,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM public.geo_anchors WHERE zone_id = 'zone-catia' AND name = 'Mundo Total Bulevar de Catia'
);

NOTIFY pgrst, 'reload schema';

COMMIT;
