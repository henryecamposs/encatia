-- Fecha y hora: 2026-12-01 23:41:00-04:00 (America/Caracas)
-- Semilla Geográfica Nacional de Venezuela (24 Entidades Federales)
-- Pobla: geo_states -> zones -> geo_sectors -> geo_blocks -> geo_anchors (nivel Sector y nivel Bloque)

BEGIN;

-- Asegurar lectura pública de bloques para selectores y mapas en cliente/admin
DROP POLICY IF EXISTS geo_blocks_public_read ON public.geo_blocks;
CREATE POLICY geo_blocks_public_read ON public.geo_blocks FOR SELECT USING (true);

INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-distrito-capital', 'caracas', 'Distrito Capital', 'Caracas',
  'encaracas.esmasbarato.com', ARRAY['encaracas.dpana.com.ve']::text[], 'active',
  10.5, -66.9167, 10
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-catia', 'state-distrito-capital', 'catia', 'encatia.esmasbarato.com', ARRAY['encatia.dpana.com.ve', 'encatia.com', 'www.encatia.com', 'localhost', '127.0.0.1']::text[],
  'enCatia', 'Catia', 'Caracas', 'Distrito Capital',
  '/brand/encatia-light.svg', '+100', 'active', TRUE,
  '[{"id":"perez-bonalde","label":"Pérez Bonalde","shortLabel":"Pérez Bonalde"},{"id":"plaza-sucre","label":"Plaza Sucre","shortLabel":"Plaza Sucre"},{"id":"bulevar-catia","label":"Bulevar de Catia","shortLabel":"Bulevar"},{"id":"propatria","label":"Propatria","shortLabel":"Propatria"},{"id":"los-flores","label":"Los Flores de Catia","shortLabel":"Los Flores"},{"id":"alta-vista","label":"Alta Vista","shortLabel":"Alta Vista"},{"id":"los-magallanes","label":"Los Magallanes","shortLabel":"Magallanes"},{"id":"la-silsa","label":"La Silsa","shortLabel":"La Silsa"},{"id":"casalta","label":"Casalta","shortLabel":"Casalta"},{"id":"gramoven","label":"Gramovén","shortLabel":"Gramovén"},{"id":"gato-negro","label":"Gato Negro","shortLabel":"Gato Negro"},{"id":"ruperto-lugo","label":"Ruperto Lugo","shortLabel":"Ruperto Lugo"}]'::jsonb, 10.515, -66.942, '{"north":10.54,"south":10.49,"east":-66.917,"west":-66.967}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-perez-bonalde', 'zone-catia', 'perez-bonalde', 'Pérez Bonalde',
  'Pérez Bonalde', 10.5119, -66.9445, '{"north":10.5184,"south":10.5054,"east":-66.938,"west":-66.951}'::jsonb,
  ST_MakeEnvelope(-66.951, 10.5054, -66.938, 10.5184, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9ca21d83-09a0-4cf5-a6ce-676e8cf21dcf', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'perez-bonalde' LIMIT 1),
  NULL, 'perez-bonalde', 'Estación Metro Pérez Bonalde', 'METRO', 'Bulevar España con Av. Sucre',
  10.5119, -66.9445, ST_SetSRID(ST_MakePoint(-66.9445, 10.5119), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '915a664b-1849-456b-a3a7-c2f908ef04b3', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'perez-bonalde' LIMIT 1),
  NULL, 'perez-bonalde', 'Farmatodo Pérez Bonalde', 'RETAIL_CHAIN', 'Av. Sucre con Calle Panamericana',
  10.5112, -66.9449, ST_SetSRID(ST_MakePoint(-66.9449, 10.5112), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '37cc9dcf-2785-4140-a9a1-e503ac076e83', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'perez-bonalde' LIMIT 1),
  NULL, 'perez-bonalde', 'Mercado Municipal de Catia', 'MALL', 'Av. Atlántico con Calle Colombia',
  10.5105, -66.9456, ST_SetSRID(ST_MakePoint(-66.9456, 10.5105), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'bab9ca21-6969-48f8-abe6-aa62dcabc8a9',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'perez-bonalde' LIMIT 1),
  'zone-catia', 'PB-C01', 'Salida Metro Pérez Bonalde / Bulevar España',
  10.5119, -66.9445, 100, '{"north":10.5128,"south":10.511,"east":-66.9436,"west":-66.9454}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9445, 10.5119), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'bebf15d4-5376-460d-aed2-f126e508609c', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'perez-bonalde' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'perez-bonalde' AND b.code = 'PB-C01' LIMIT 1),
  'perez-bonalde', 'Esquina Banesco Bulevar España', 'LANDMARK', 'Av. España frente a salida norte del Metro',
  10.5119, -66.9445, ST_SetSRID(ST_MakePoint(-66.9445, 10.5119), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '9bcb8bd3-8e80-4d47-ab4a-ec64631bbc5e',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'perez-bonalde' LIMIT 1),
  'zone-catia', 'PB-C02', 'Corredor Av. Atlántico / Mercado de Catia',
  10.5107, -66.9454, 100, '{"north":10.5116,"south":10.5098,"east":-66.9445,"west":-66.9463}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9454, 10.5107), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '37b3009b-612c-4995-ac77-3406e35214a2', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'perez-bonalde' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'perez-bonalde' AND b.code = 'PB-C02' LIMIT 1),
  'perez-bonalde', 'Entrada Principal Mercado de Catia', 'LANDMARK', 'Calle Colombia con Av. Atlántico',
  10.5107, -66.9454, ST_SetSRID(ST_MakePoint(-66.9454, 10.5107), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '8f221fe2-5d76-4a56-acd8-53f5073d3afc',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'perez-bonalde' LIMIT 1),
  'zone-catia', 'PB-C03', 'Calle Colombia / Clínica Panamericana',
  10.513, -66.9453, 100, '{"north":10.5139,"south":10.5121,"east":-66.9444,"west":-66.9462}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9453, 10.513), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'bfea1c04-75d0-47e0-a857-46266682975d', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'perez-bonalde' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'perez-bonalde' AND b.code = 'PB-C03' LIMIT 1),
  'perez-bonalde', 'Esquina Clínica Panamericana', 'LANDMARK', 'Calle Colombia No. 15, Nueva Caracas',
  10.513, -66.9453, ST_SetSRID(ST_MakePoint(-66.9453, 10.513), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-plaza-sucre', 'zone-catia', 'plaza-sucre', 'Plaza Sucre',
  'Plaza Sucre', 10.5144, -66.9422, '{"north":10.5209,"south":10.5079,"east":-66.9357,"west":-66.9487}'::jsonb,
  ST_MakeEnvelope(-66.9487, 10.5079, -66.9357, 10.5209, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '17d6a622-6411-43c9-aa64-1f40c480373d', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'plaza-sucre' LIMIT 1),
  NULL, 'plaza-sucre', 'Plaza Sucre de Catia', 'PLAZA', 'Av. Sucre frente a Iglesia El Carmen',
  10.5144, -66.9422, ST_SetSRID(ST_MakePoint(-66.9422, 10.5144), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '65a63921-3be4-4038-a864-13757d0a89a1', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'plaza-sucre' LIMIT 1),
  NULL, 'plaza-sucre', 'Estación Metro Plaza Sucre', 'METRO', 'Av. Sucre, acceso Plaza Sucre',
  10.5147, -66.9418, ST_SetSRID(ST_MakePoint(-66.9418, 10.5147), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '3a55f934-00cc-41a0-afd1-5f9ce8032e99',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'plaza-sucre' LIMIT 1),
  'zone-catia', 'PS-C01', 'Entorno Plaza Sucre / Iglesia El Carmen',
  10.5144, -66.9422, 100, '{"north":10.5153,"south":10.5135,"east":-66.9413,"west":-66.9431}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9422, 10.5144), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0b862937-022f-49e3-a010-9c6c560d4a1f', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'plaza-sucre' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'plaza-sucre' AND b.code = 'PS-C01' LIMIT 1),
  'plaza-sucre', 'Parada Av. Sucre frente a Iglesia El Carmen', 'LANDMARK', 'Av. Sucre, acera norte de Plaza Sucre',
  10.5144, -66.9422, ST_SetSRID(ST_MakePoint(-66.9422, 10.5144), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'c948b2d7-f91f-4754-aacf-124a2f70e241',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'plaza-sucre' LIMIT 1),
  'zone-catia', 'PS-C02', 'Av. Sucre tramo Los Robles - Teatros',
  10.5156, -66.9432, 100, '{"north":10.5165,"south":10.5147,"east":-66.9423,"west":-66.9441}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9432, 10.5156), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9efebf21-3aba-41da-a088-d0cde332ac47', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'plaza-sucre' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'plaza-sucre' AND b.code = 'PS-C02' LIMIT 1),
  'plaza-sucre', 'Esquina Los Robles Av. Sucre', 'LANDMARK', 'Av. Sucre con Esq. Los Robles',
  10.5156, -66.9432, ST_SetSRID(ST_MakePoint(-66.9432, 10.5156), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-bulevar-catia', 'zone-catia', 'bulevar-catia', 'Bulevar de Catia',
  'Bulevar', 10.5132, -66.9433, '{"north":10.5197,"south":10.5067,"east":-66.9368,"west":-66.9498}'::jsonb,
  ST_MakeEnvelope(-66.9498, 10.5067, -66.9368, 10.5197, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f61e547e-b404-4006-aa9b-7bb47da1cc84', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'bulevar-catia' LIMIT 1),
  NULL, 'bulevar-catia', 'Traki Bulevar de Catia', 'RETAIL_CHAIN', 'Bulevar de Catia tramo central',
  10.5132, -66.9433, ST_SetSRID(ST_MakePoint(-66.9433, 10.5132), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'd6614422-6d13-48dd-afbd-2cd8992b55b1', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'bulevar-catia' LIMIT 1),
  NULL, 'bulevar-catia', 'Mango Bajito Bulevar de Catia', 'RETAIL_CHAIN', 'Av. Argentina / Bulevar de Catia',
  10.5125, -66.9438, ST_SetSRID(ST_MakePoint(-66.9438, 10.5125), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e4e3509d-3c28-4b6f-accb-2e1bfd7e1a37', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'bulevar-catia' LIMIT 1),
  NULL, 'bulevar-catia', 'Banco de Venezuela Bulevar de Catia', 'BANK', 'Bulevar de Catia con Calle Argentina',
  10.5136, -66.9428, ST_SetSRID(ST_MakePoint(-66.9428, 10.5136), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '5fa4ca53-7020-43ca-ae93-949c963c07f0',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'bulevar-catia' LIMIT 1),
  'zone-catia', 'BC-C01', 'Casco Central / Eje Principal Bulevar',
  10.5132, -66.9433, 100, '{"north":10.5141,"south":10.5123,"east":-66.9424,"west":-66.9442}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9433, 10.5132), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9f15c860-51b5-4064-aefe-a0aee140b012', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'bulevar-catia' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'bulevar-catia' AND b.code = 'BC-C01' LIMIT 1),
  'bulevar-catia', 'Punto Central Bulevar de Catia (BC-C01)', 'LANDMARK', 'Frente a Traki Bulevar de Catia, Caracas',
  10.5132, -66.9433, ST_SetSRID(ST_MakePoint(-66.9433, 10.5132), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'fc0ce26a-ae26-4584-abad-c301d95c7054',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'bulevar-catia' LIMIT 1),
  'zone-catia', 'BC-C02', 'Corredor Comercial Norte Bulevar',
  10.5148, -66.9421, 100, '{"north":10.5157,"south":10.5139,"east":-66.9412,"west":-66.943}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9421, 10.5148), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '55168e92-8721-4ce1-aea1-d9e1bb593880', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'bulevar-catia' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'bulevar-catia' AND b.code = 'BC-C02' LIMIT 1),
  'bulevar-catia', 'Esquina Comercial Norte Bulevar de Catia (BC-C02)', 'LANDMARK', 'A 200m al norte de Traki Bulevar de Catia',
  10.5148, -66.9421, ST_SetSRID(ST_MakePoint(-66.9421, 10.5148), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-propatria', 'zone-catia', 'propatria', 'Propatria',
  'Propatria', 10.5067, -66.9522, '{"north":10.5132,"south":10.5002,"east":-66.9457,"west":-66.9587}'::jsonb,
  ST_MakeEnvelope(-66.9587, 10.5002, -66.9457, 10.5132, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9924b64f-af53-4c31-a7c1-c31a983de35e', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'propatria' LIMIT 1),
  NULL, 'propatria', 'Centro Comercial Propatria', 'MALL', 'Av. Simón Bolívar frente a Metro Propatria',
  10.5067, -66.9522, ST_SetSRID(ST_MakePoint(-66.9522, 10.5067), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'b6b0fe78-2b65-4252-adc1-5e285429c152', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'propatria' LIMIT 1),
  NULL, 'propatria', 'Estación Metro Propatria', 'METRO', 'Terminal Línea 1 Metro Propatria',
  10.5071, -66.9526, ST_SetSRID(ST_MakePoint(-66.9526, 10.5071), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '8b975f7e-be36-4c5a-af55-079822f892ab',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'propatria' LIMIT 1),
  'zone-catia', 'PRO-C01', 'Casco Central / Eje Principal Propatria',
  10.5067, -66.9522, 100, '{"north":10.5076,"south":10.5058,"east":-66.9513,"west":-66.9531}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9522, 10.5067), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5e717039-f242-4eea-a831-2cb1c6730487', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'propatria' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'propatria' AND b.code = 'PRO-C01' LIMIT 1),
  'propatria', 'Punto Central Propatria (PRO-C01)', 'LANDMARK', 'Frente a Centro Comercial Propatria, Caracas',
  10.5067, -66.9522, ST_SetSRID(ST_MakePoint(-66.9522, 10.5067), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '413e8266-3eba-4c33-ac67-9c16827026b5',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'propatria' LIMIT 1),
  'zone-catia', 'PRO-C02', 'Corredor Comercial Norte Propatria',
  10.5083, -66.951, 100, '{"north":10.5092,"south":10.5074,"east":-66.9501,"west":-66.9519}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.951, 10.5083), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1c9e195f-d52e-4383-aa76-5726ecb3c398', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'propatria' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'propatria' AND b.code = 'PRO-C02' LIMIT 1),
  'propatria', 'Esquina Comercial Norte Propatria (PRO-C02)', 'LANDMARK', 'A 200m al norte de Centro Comercial Propatria',
  10.5083, -66.951, ST_SetSRID(ST_MakePoint(-66.951, 10.5083), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-los-flores', 'zone-catia', 'los-flores', 'Los Flores de Catia',
  'Los Flores', 10.5175, -66.939, '{"north":10.524,"south":10.511,"east":-66.9325,"west":-66.9455}'::jsonb,
  ST_MakeEnvelope(-66.9455, 10.511, -66.9325, 10.524, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e780f9b3-7aed-41bc-a675-954c9f9ef8f0', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'los-flores' LIMIT 1),
  NULL, 'los-flores', 'Puente Los Flores de Catia', 'LANDMARK', 'Calle Real de Los Flores con Av. Sucre',
  10.5175, -66.939, ST_SetSRID(ST_MakePoint(-66.939, 10.5175), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '891ab1c8-2e10-4857-a33e-93dc4d4841c6',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'los-flores' LIMIT 1),
  'zone-catia', 'LF-C01', 'Casco Central / Eje Principal Los Flores',
  10.5175, -66.939, 100, '{"north":10.5184,"south":10.5166,"east":-66.9381,"west":-66.9399}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.939, 10.5175), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '523163f9-cfe5-4e25-a07d-30647657e575', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'los-flores' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'los-flores' AND b.code = 'LF-C01' LIMIT 1),
  'los-flores', 'Punto Central Los Flores de Catia (LF-C01)', 'LANDMARK', 'Frente a Puente Los Flores de Catia, Caracas',
  10.5175, -66.939, ST_SetSRID(ST_MakePoint(-66.939, 10.5175), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '7f00a0bc-930e-4ac4-a4e2-b44c6ebf47db',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'los-flores' LIMIT 1),
  'zone-catia', 'LF-C02', 'Corredor Comercial Norte Los Flores',
  10.5191, -66.9378, 100, '{"north":10.52,"south":10.5182,"east":-66.9369,"west":-66.9387}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9378, 10.5191), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '87f6e1f1-eeab-408e-a0c0-577fdc023a8b', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'los-flores' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'los-flores' AND b.code = 'LF-C02' LIMIT 1),
  'los-flores', 'Esquina Comercial Norte Los Flores de Catia (LF-C02)', 'LANDMARK', 'A 200m al norte de Puente Los Flores de Catia',
  10.5191, -66.9378, ST_SetSRID(ST_MakePoint(-66.9378, 10.5191), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-alta-vista', 'zone-catia', 'alta-vista', 'Alta Vista',
  'Alta Vista', 10.5192, -66.945, '{"north":10.5257,"south":10.5127,"east":-66.9385,"west":-66.9515}'::jsonb,
  ST_MakeEnvelope(-66.9515, 10.5127, -66.9385, 10.5257, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '81547eee-ab86-4882-a238-f02c65a01642', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'alta-vista' LIMIT 1),
  NULL, 'alta-vista', 'Plaza de Alta Vista', 'PLAZA', 'Calle Principal de Alta Vista',
  10.5192, -66.945, ST_SetSRID(ST_MakePoint(-66.945, 10.5192), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '4b34e0bf-cae0-4d82-a59b-99b04cc2fbaf',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'alta-vista' LIMIT 1),
  'zone-catia', 'AV-C01', 'Casco Central / Eje Principal Alta Vista',
  10.5192, -66.945, 100, '{"north":10.5201,"south":10.5183,"east":-66.9441,"west":-66.9459}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.945, 10.5192), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c4976a5a-f793-4988-a3b9-577dfdea60ee', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'alta-vista' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'alta-vista' AND b.code = 'AV-C01' LIMIT 1),
  'alta-vista', 'Punto Central Alta Vista (AV-C01)', 'LANDMARK', 'Frente a Plaza de Alta Vista, Caracas',
  10.5192, -66.945, ST_SetSRID(ST_MakePoint(-66.945, 10.5192), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '0a77546c-ac37-41c4-af81-18c25cd834aa',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'alta-vista' LIMIT 1),
  'zone-catia', 'AV-C02', 'Corredor Comercial Norte Alta Vista',
  10.5208, -66.9438, 100, '{"north":10.5217,"south":10.5199,"east":-66.9429,"west":-66.9447}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9438, 10.5208), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '48321a96-b938-4448-aa34-286ed165d3b0', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'alta-vista' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'alta-vista' AND b.code = 'AV-C02' LIMIT 1),
  'alta-vista', 'Esquina Comercial Norte Alta Vista (AV-C02)', 'LANDMARK', 'A 200m al norte de Plaza de Alta Vista',
  10.5208, -66.9438, ST_SetSRID(ST_MakePoint(-66.9438, 10.5208), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-los-magallanes', 'zone-catia', 'los-magallanes', 'Los Magallanes',
  'Magallanes', 10.5148, -66.9535, '{"north":10.5213,"south":10.5083,"east":-66.947,"west":-66.96}'::jsonb,
  ST_MakeEnvelope(-66.96, 10.5083, -66.947, 10.5213, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '2766e992-f234-4458-a4ef-6549477e9064', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'los-magallanes' LIMIT 1),
  NULL, 'los-magallanes', 'Hospital General del Oeste Dr. José Gregorio Hernández', 'LANDMARK', 'Calle Real de Los Magallanes',
  10.5148, -66.9535, ST_SetSRID(ST_MakePoint(-66.9535, 10.5148), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'f0e4d7c4-f365-4243-a2ea-8189d8672e6e',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'los-magallanes' LIMIT 1),
  'zone-catia', 'LM-C01', 'Casco Central / Eje Principal Magallanes',
  10.5148, -66.9535, 100, '{"north":10.5157,"south":10.5139,"east":-66.9526,"west":-66.9544}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9535, 10.5148), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '95fa08c5-c535-4edb-afa0-6d18e21e2714', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'los-magallanes' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'los-magallanes' AND b.code = 'LM-C01' LIMIT 1),
  'los-magallanes', 'Punto Central Los Magallanes (LM-C01)', 'LANDMARK', 'Frente a Hospital General del Oeste Dr. José Gregorio Hernández, Caracas',
  10.5148, -66.9535, ST_SetSRID(ST_MakePoint(-66.9535, 10.5148), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '486af324-1b00-4aae-ab65-ddd2b5aecf98',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'los-magallanes' LIMIT 1),
  'zone-catia', 'LM-C02', 'Corredor Comercial Norte Magallanes',
  10.5164, -66.9523, 100, '{"north":10.5173,"south":10.5155,"east":-66.9514,"west":-66.9532}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9523, 10.5164), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1a3bc964-2a63-4c8a-aa34-935a02112b7e', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'los-magallanes' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'los-magallanes' AND b.code = 'LM-C02' LIMIT 1),
  'los-magallanes', 'Esquina Comercial Norte Los Magallanes (LM-C02)', 'LANDMARK', 'A 200m al norte de Hospital General del Oeste Dr. José Gregorio Hernández',
  10.5164, -66.9523, ST_SetSRID(ST_MakePoint(-66.9523, 10.5164), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-la-silsa', 'zone-catia', 'la-silsa', 'La Silsa',
  'La Silsa', 10.5055, -66.938, '{"north":10.512,"south":10.499,"east":-66.9315,"west":-66.9445}'::jsonb,
  ST_MakeEnvelope(-66.9445, 10.499, -66.9315, 10.512, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4059e6b9-51e0-4987-a004-0ba75292eb22', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'la-silsa' LIMIT 1),
  NULL, 'la-silsa', 'Redoma de La Silsa', 'LANDMARK', 'Av. Principal de La Silsa',
  10.5055, -66.938, ST_SetSRID(ST_MakePoint(-66.938, 10.5055), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '40ed3c1d-3076-4dae-a2e7-f9b925739542',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'la-silsa' LIMIT 1),
  'zone-catia', 'LS-C01', 'Casco Central / Eje Principal La Silsa',
  10.5055, -66.938, 100, '{"north":10.5064,"south":10.5046,"east":-66.9371,"west":-66.9389}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.938, 10.5055), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '17236a53-76f7-4738-a8d9-a86be143917d', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'la-silsa' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'la-silsa' AND b.code = 'LS-C01' LIMIT 1),
  'la-silsa', 'Punto Central La Silsa (LS-C01)', 'LANDMARK', 'Frente a Redoma de La Silsa, Caracas',
  10.5055, -66.938, ST_SetSRID(ST_MakePoint(-66.938, 10.5055), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'cd3ae1e0-37d9-46e1-aa33-e6f765828918',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'la-silsa' LIMIT 1),
  'zone-catia', 'LS-C02', 'Corredor Comercial Norte La Silsa',
  10.5071, -66.9368, 100, '{"north":10.508,"south":10.5062,"east":-66.9359,"west":-66.9377}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9368, 10.5071), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4941259f-3261-4048-a6d5-5f6182ea24d6', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'la-silsa' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'la-silsa' AND b.code = 'LS-C02' LIMIT 1),
  'la-silsa', 'Esquina Comercial Norte La Silsa (LS-C02)', 'LANDMARK', 'A 200m al norte de Redoma de La Silsa',
  10.5071, -66.9368, ST_SetSRID(ST_MakePoint(-66.9368, 10.5071), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-casalta', 'zone-catia', 'casalta', 'Casalta',
  'Casalta', 10.502, -66.956, '{"north":10.5085,"south":10.4955,"east":-66.9495,"west":-66.9625}'::jsonb,
  ST_MakeEnvelope(-66.9625, 10.4955, -66.9495, 10.5085, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'be0b4994-41ea-49af-a250-32d3cbbd74e6', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'casalta' LIMIT 1),
  NULL, 'casalta', 'Redoma de Casalta III', 'LANDMARK', 'Av. Principal de Casalta',
  10.502, -66.956, ST_SetSRID(ST_MakePoint(-66.956, 10.502), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '5f645a85-6e04-4014-a902-0ae7cefb2948',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'casalta' LIMIT 1),
  'zone-catia', 'CAS-C01', 'Casco Central / Eje Principal Casalta',
  10.502, -66.956, 100, '{"north":10.5029,"south":10.5011,"east":-66.9551,"west":-66.9569}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.956, 10.502), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '17124a0d-6c0f-4aed-a888-8bd00bebb9fe', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'casalta' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'casalta' AND b.code = 'CAS-C01' LIMIT 1),
  'casalta', 'Punto Central Casalta (CAS-C01)', 'LANDMARK', 'Frente a Redoma de Casalta III, Caracas',
  10.502, -66.956, ST_SetSRID(ST_MakePoint(-66.956, 10.502), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'c192864f-2cab-44a4-a303-e5623e83bd1d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'casalta' LIMIT 1),
  'zone-catia', 'CAS-C02', 'Corredor Comercial Norte Casalta',
  10.5036, -66.9548, 100, '{"north":10.5045,"south":10.5027,"east":-66.9539,"west":-66.9557}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9548, 10.5036), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9f441048-5e72-44e9-a7f2-d3dc90e58c8c', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'casalta' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'casalta' AND b.code = 'CAS-C02' LIMIT 1),
  'casalta', 'Esquina Comercial Norte Casalta (CAS-C02)', 'LANDMARK', 'A 200m al norte de Redoma de Casalta III',
  10.5036, -66.9548, ST_SetSRID(ST_MakePoint(-66.9548, 10.5036), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-gramoven', 'zone-catia', 'gramoven', 'Gramovén',
  'Gramovén', 10.522, -66.9565, '{"north":10.5285,"south":10.5155,"east":-66.95,"west":-66.963}'::jsonb,
  ST_MakeEnvelope(-66.963, 10.5155, -66.95, 10.5285, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '3dc26894-67ff-42d2-ac00-549291f223c2', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'gramoven' LIMIT 1),
  NULL, 'gramoven', 'Cortada de Catia / Gramovén', 'LANDMARK', 'Vía Principal de Gramovén',
  10.522, -66.9565, ST_SetSRID(ST_MakePoint(-66.9565, 10.522), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '9434e289-032f-4add-aa67-e15fed346bfb',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'gramoven' LIMIT 1),
  'zone-catia', 'GRA-C01', 'Casco Central / Eje Principal Gramovén',
  10.522, -66.9565, 100, '{"north":10.5229,"south":10.5211,"east":-66.9556,"west":-66.9574}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9565, 10.522), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1466bcd4-abd1-44d6-a1cc-c547fe0edcde', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'gramoven' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'gramoven' AND b.code = 'GRA-C01' LIMIT 1),
  'gramoven', 'Punto Central Gramovén (GRA-C01)', 'LANDMARK', 'Frente a Cortada de Catia / Gramovén, Caracas',
  10.522, -66.9565, ST_SetSRID(ST_MakePoint(-66.9565, 10.522), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'aa28a56c-2667-4ea5-aa67-1d9413dc43c5',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'gramoven' LIMIT 1),
  'zone-catia', 'GRA-C02', 'Corredor Comercial Norte Gramovén',
  10.5236, -66.9553, 100, '{"north":10.5245,"south":10.5227,"east":-66.9544,"west":-66.9562}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9553, 10.5236), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '385ed940-d947-4114-a0ac-0514b291d019', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'gramoven' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'gramoven' AND b.code = 'GRA-C02' LIMIT 1),
  'gramoven', 'Esquina Comercial Norte Gramovén (GRA-C02)', 'LANDMARK', 'A 200m al norte de Cortada de Catia / Gramovén',
  10.5236, -66.9553, ST_SetSRID(ST_MakePoint(-66.9553, 10.5236), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-gato-negro', 'zone-catia', 'gato-negro', 'Gato Negro',
  'Gato Negro', 10.5125, -66.9345, '{"north":10.519,"south":10.506,"east":-66.928,"west":-66.941}'::jsonb,
  ST_MakeEnvelope(-66.941, 10.506, -66.928, 10.519, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '71f0e4ef-a704-4908-a16d-b24f6c73ddb4', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'gato-negro' LIMIT 1),
  NULL, 'gato-negro', 'Estación Metro Gato Negro', 'METRO', 'Av. Sucre frente al Parque del Oeste Alí Primera',
  10.5125, -66.9345, ST_SetSRID(ST_MakePoint(-66.9345, 10.5125), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '1cff85f4-fa69-489f-a222-fd539d1fde29',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'gato-negro' LIMIT 1),
  'zone-catia', 'GN-C01', 'Casco Central / Eje Principal Gato Negro',
  10.5125, -66.9345, 100, '{"north":10.5134,"south":10.5116,"east":-66.9336,"west":-66.9354}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9345, 10.5125), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '6e9af251-1bf6-407d-a063-30da78d32cbd', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'gato-negro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'gato-negro' AND b.code = 'GN-C01' LIMIT 1),
  'gato-negro', 'Punto Central Gato Negro (GN-C01)', 'LANDMARK', 'Frente a Estación Metro Gato Negro, Caracas',
  10.5125, -66.9345, ST_SetSRID(ST_MakePoint(-66.9345, 10.5125), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'b2bc3a80-e938-46a4-aebb-c749cda6bced',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'gato-negro' LIMIT 1),
  'zone-catia', 'GN-C02', 'Corredor Comercial Norte Gato Negro',
  10.5141, -66.9333, 100, '{"north":10.515,"south":10.5132,"east":-66.9324,"west":-66.9342}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9333, 10.5141), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e4ba9536-85e1-46a3-a4a4-03161993bd48', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'gato-negro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'gato-negro' AND b.code = 'GN-C02' LIMIT 1),
  'gato-negro', 'Esquina Comercial Norte Gato Negro (GN-C02)', 'LANDMARK', 'A 200m al norte de Estación Metro Gato Negro',
  10.5141, -66.9333, ST_SetSRID(ST_MakePoint(-66.9333, 10.5141), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-ruperto-lugo', 'zone-catia', 'ruperto-lugo', 'Ruperto Lugo',
  'Ruperto Lugo', 10.5165, -66.932, '{"north":10.523,"south":10.51,"east":-66.9255,"west":-66.9385}'::jsonb,
  ST_MakeEnvelope(-66.9385, 10.51, -66.9255, 10.523, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '40ef5e63-698b-4c58-ace2-01fa38a318cc', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'ruperto-lugo' LIMIT 1),
  NULL, 'ruperto-lugo', 'Av. Principal de Ruperto Lugo', 'LANDMARK', 'Acceso desde Av. Sucre / Agua Salud',
  10.5165, -66.932, ST_SetSRID(ST_MakePoint(-66.932, 10.5165), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '7730837a-bd79-4bb8-a96c-0330e45b27d2',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'ruperto-lugo' LIMIT 1),
  'zone-catia', 'RL-C01', 'Casco Central / Eje Principal Ruperto Lugo',
  10.5165, -66.932, 100, '{"north":10.5174,"south":10.5156,"east":-66.9311,"west":-66.9329}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.932, 10.5165), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1ca4cd36-2ad0-407c-a1d6-d235767e8c7c', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'ruperto-lugo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'ruperto-lugo' AND b.code = 'RL-C01' LIMIT 1),
  'ruperto-lugo', 'Punto Central Ruperto Lugo (RL-C01)', 'LANDMARK', 'Frente a Av. Principal de Ruperto Lugo, Caracas',
  10.5165, -66.932, ST_SetSRID(ST_MakePoint(-66.932, 10.5165), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '949a0708-e192-41d3-a3cf-46af75f10fb8',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'ruperto-lugo' LIMIT 1),
  'zone-catia', 'RL-C02', 'Corredor Comercial Norte Ruperto Lugo',
  10.5181, -66.9308, 100, '{"north":10.519,"south":10.5172,"east":-66.9299,"west":-66.9317}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9308, 10.5181), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '7566aeae-9705-46db-a88f-167dfe214232', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'ruperto-lugo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia' AND s.slug = 'ruperto-lugo' AND b.code = 'RL-C02' LIMIT 1),
  'ruperto-lugo', 'Esquina Comercial Norte Ruperto Lugo (RL-C02)', 'LANDMARK', 'A 200m al norte de Av. Principal de Ruperto Lugo',
  10.5181, -66.9308, ST_SetSRID(ST_MakePoint(-66.9308, 10.5181), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-sabana-grande', 'state-distrito-capital', 'sabana-grande', 'ensabanagrande.esmasbarato.com', '{}'::text[],
  'enSabanaGrande', 'Sabana Grande', 'Caracas', 'Distrito Capital',
  NULL, '+100', 'active', TRUE,
  '[{"id":"bulevar-sabana-grande","label":"Bulevar de Sabana Grande","shortLabel":"Bulevar SG"},{"id":"plaza-venezuela","label":"Plaza Venezuela","shortLabel":"Plaza Venezuela"},{"id":"chacaito-oeste","label":"Chacaíto Comercial","shortLabel":"Chacaíto"},{"id":"el-recreo-florida","label":"El Recreo / La Florida","shortLabel":"El Recreo"},{"id":"san-bernardino","label":"San Bernardino","shortLabel":"San Bernardino"}]'::jsonb, 10.4945, -66.878, '{"north":10.5295,"south":10.4595,"east":-66.843,"west":-66.913}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-sabana-grande-bulevar-sabana-grande', 'zone-sabana-grande', 'bulevar-sabana-grande', 'Bulevar de Sabana Grande',
  'Bulevar SG', 10.4946, -66.8778, '{"north":10.5011,"south":10.4881,"east":-66.8713,"west":-66.8843}'::jsonb,
  ST_MakeEnvelope(-66.8843, 10.4881, -66.8713, 10.5011, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9b3e356f-8e8b-4975-a7cd-4713ab93b1b3', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'bulevar-sabana-grande' LIMIT 1),
  NULL, 'bulevar-sabana-grande', 'Centro Comercial City Market', 'MALL', 'Bulevar de Sabana Grande entre Calle Unión y Villaflor',
  10.4946, -66.8778, ST_SetSRID(ST_MakePoint(-66.8778, 10.4946), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '0f8e4e66-025f-45b2-aaae-c4508d09f527',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'bulevar-sabana-grande' LIMIT 1),
  'zone-sabana-grande', 'BSG-C01', 'Casco Central / Eje Principal Bulevar SG',
  10.4946, -66.8778, 100, '{"north":10.4955,"south":10.4937,"east":-66.8769,"west":-66.8787}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8778, 10.4946), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1d2e679f-d37b-4d81-ae4e-5da5eec3f93f', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'bulevar-sabana-grande' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-sabana-grande' AND s.slug = 'bulevar-sabana-grande' AND b.code = 'BSG-C01' LIMIT 1),
  'bulevar-sabana-grande', 'Punto Central Bulevar de Sabana Grande (BSG-C01)', 'LANDMARK', 'Frente a Centro Comercial City Market, Caracas',
  10.4946, -66.8778, ST_SetSRID(ST_MakePoint(-66.8778, 10.4946), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '38b31a2f-2bfd-4329-a590-4b2a15b8d7e3',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'bulevar-sabana-grande' LIMIT 1),
  'zone-sabana-grande', 'BSG-C02', 'Corredor Comercial Norte Bulevar SG',
  10.4962, -66.8766, 100, '{"north":10.4971,"south":10.4953,"east":-66.8757,"west":-66.8775}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8766, 10.4962), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '285c7f44-7a45-4a87-af4a-4347d07272cc', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'bulevar-sabana-grande' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-sabana-grande' AND s.slug = 'bulevar-sabana-grande' AND b.code = 'BSG-C02' LIMIT 1),
  'bulevar-sabana-grande', 'Esquina Comercial Norte Bulevar de Sabana Grande (BSG-C02)', 'LANDMARK', 'A 200m al norte de Centro Comercial City Market',
  10.4962, -66.8766, ST_SetSRID(ST_MakePoint(-66.8766, 10.4962), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-sabana-grande-plaza-venezuela', 'zone-sabana-grande', 'plaza-venezuela', 'Plaza Venezuela',
  'Plaza Venezuela', 10.4969, -66.8856, '{"north":10.5034,"south":10.4904,"east":-66.8791,"west":-66.8921}'::jsonb,
  ST_MakeEnvelope(-66.8921, 10.4904, -66.8791, 10.5034, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'df2f0806-2d01-4ebd-a877-01ffc779f4e4', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'plaza-venezuela' LIMIT 1),
  NULL, 'plaza-venezuela', 'Torre Phelps / Fuente Plaza Venezuela', 'PLAZA', 'Redoma Plaza Venezuela',
  10.4969, -66.8856, ST_SetSRID(ST_MakePoint(-66.8856, 10.4969), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'd1e37279-b848-4c90-ac27-f0ee46713610',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'plaza-venezuela' LIMIT 1),
  'zone-sabana-grande', 'PV-C01', 'Casco Central / Eje Principal Plaza Venezuela',
  10.4969, -66.8856, 100, '{"north":10.4978,"south":10.496,"east":-66.8847,"west":-66.8865}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8856, 10.4969), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '578f87d1-8b4d-4d1a-a64c-2da3c31937bf', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'plaza-venezuela' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-sabana-grande' AND s.slug = 'plaza-venezuela' AND b.code = 'PV-C01' LIMIT 1),
  'plaza-venezuela', 'Punto Central Plaza Venezuela (PV-C01)', 'LANDMARK', 'Frente a Torre Phelps / Fuente Plaza Venezuela, Caracas',
  10.4969, -66.8856, ST_SetSRID(ST_MakePoint(-66.8856, 10.4969), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'eeb09a9e-acc5-4ef0-a15f-57e3ef9cedfd',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'plaza-venezuela' LIMIT 1),
  'zone-sabana-grande', 'PV-C02', 'Corredor Comercial Norte Plaza Venezuela',
  10.4985, -66.8844, 100, '{"north":10.4994,"south":10.4976,"east":-66.8835,"west":-66.8853}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8844, 10.4985), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8b54f5c3-a0a8-4190-a7a8-88b1f984404c', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'plaza-venezuela' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-sabana-grande' AND s.slug = 'plaza-venezuela' AND b.code = 'PV-C02' LIMIT 1),
  'plaza-venezuela', 'Esquina Comercial Norte Plaza Venezuela (PV-C02)', 'LANDMARK', 'A 200m al norte de Torre Phelps / Fuente Plaza Venezuela',
  10.4985, -66.8844, ST_SetSRID(ST_MakePoint(-66.8844, 10.4985), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-sabana-grande-chacaito-oeste', 'zone-sabana-grande', 'chacaito-oeste', 'Chacaíto Comercial',
  'Chacaíto', 10.4922, -66.8685, '{"north":10.4987,"south":10.4857,"east":-66.862,"west":-66.875}'::jsonb,
  ST_MakeEnvelope(-66.875, 10.4857, -66.862, 10.4987, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '394f75a1-9de8-4387-a5d0-e010598bc677', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'chacaito-oeste' LIMIT 1),
  NULL, 'chacaito-oeste', 'C.C. Chacaíto / Plaza Brión', 'MALL', 'Bulevar Plaza Brión de Chacaíto',
  10.4922, -66.8685, ST_SetSRID(ST_MakePoint(-66.8685, 10.4922), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '62b3f4a6-fd0c-4ac2-a44d-7866598138bc',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'chacaito-oeste' LIMIT 1),
  'zone-sabana-grande', 'CO-C01', 'Casco Central / Eje Principal Chacaíto',
  10.4922, -66.8685, 100, '{"north":10.4931,"south":10.4913,"east":-66.8676,"west":-66.8694}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8685, 10.4922), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '3c6fc949-37bf-413e-ab6e-57a7302ea47b', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'chacaito-oeste' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-sabana-grande' AND s.slug = 'chacaito-oeste' AND b.code = 'CO-C01' LIMIT 1),
  'chacaito-oeste', 'Punto Central Chacaíto Comercial (CO-C01)', 'LANDMARK', 'Frente a C.C. Chacaíto / Plaza Brión, Caracas',
  10.4922, -66.8685, ST_SetSRID(ST_MakePoint(-66.8685, 10.4922), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'f0454077-9f7e-4ef8-af04-e8f0dfefdffd',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'chacaito-oeste' LIMIT 1),
  'zone-sabana-grande', 'CO-C02', 'Corredor Comercial Norte Chacaíto',
  10.4938, -66.8673, 100, '{"north":10.4947,"south":10.4929,"east":-66.8664,"west":-66.8682}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8673, 10.4938), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'd22441c2-f293-40d1-abfb-d516dafc5906', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'chacaito-oeste' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-sabana-grande' AND s.slug = 'chacaito-oeste' AND b.code = 'CO-C02' LIMIT 1),
  'chacaito-oeste', 'Esquina Comercial Norte Chacaíto Comercial (CO-C02)', 'LANDMARK', 'A 200m al norte de C.C. Chacaíto / Plaza Brión',
  10.4938, -66.8673, ST_SetSRID(ST_MakePoint(-66.8673, 10.4938), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-sabana-grande-el-recreo-florida', 'zone-sabana-grande', 'el-recreo-florida', 'El Recreo / La Florida',
  'El Recreo', 10.4928, -66.8758, '{"north":10.4993,"south":10.4863,"east":-66.8693,"west":-66.8823}'::jsonb,
  ST_MakeEnvelope(-66.8823, 10.4863, -66.8693, 10.4993, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4ba937ad-7ee3-4dad-abc4-cdf8d455d341', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'el-recreo-florida' LIMIT 1),
  NULL, 'el-recreo-florida', 'Centro Comercial El Recreo', 'MALL', 'Av. Casanova con Calle El Recreo',
  10.4928, -66.8758, ST_SetSRID(ST_MakePoint(-66.8758, 10.4928), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'f352bcf5-53d5-4aa2-a3c2-88b5791f1df7',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'el-recreo-florida' LIMIT 1),
  'zone-sabana-grande', 'ERF-C01', 'Casco Central / Eje Principal El Recreo',
  10.4928, -66.8758, 100, '{"north":10.4937,"south":10.4919,"east":-66.8749,"west":-66.8767}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8758, 10.4928), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9e35eca9-0ccc-440c-a6fc-c0ab8da036db', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'el-recreo-florida' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-sabana-grande' AND s.slug = 'el-recreo-florida' AND b.code = 'ERF-C01' LIMIT 1),
  'el-recreo-florida', 'Punto Central El Recreo / La Florida (ERF-C01)', 'LANDMARK', 'Frente a Centro Comercial El Recreo, Caracas',
  10.4928, -66.8758, ST_SetSRID(ST_MakePoint(-66.8758, 10.4928), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'd26c6d17-78b8-4e5d-ac64-0d4494af819c',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'el-recreo-florida' LIMIT 1),
  'zone-sabana-grande', 'ERF-C02', 'Corredor Comercial Norte El Recreo',
  10.4944, -66.8746, 100, '{"north":10.4953,"south":10.4935,"east":-66.8737,"west":-66.8755}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8746, 10.4944), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '901f2330-df7e-4fe5-a971-fb6da006c043', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'el-recreo-florida' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-sabana-grande' AND s.slug = 'el-recreo-florida' AND b.code = 'ERF-C02' LIMIT 1),
  'el-recreo-florida', 'Esquina Comercial Norte El Recreo / La Florida (ERF-C02)', 'LANDMARK', 'A 200m al norte de Centro Comercial El Recreo',
  10.4944, -66.8746, ST_SetSRID(ST_MakePoint(-66.8746, 10.4944), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-sabana-grande-san-bernardino', 'zone-sabana-grande', 'san-bernardino', 'San Bernardino',
  'San Bernardino', 10.5082, -66.8975, '{"north":10.5147,"south":10.5017,"east":-66.891,"west":-66.904}'::jsonb,
  ST_MakeEnvelope(-66.904, 10.5017, -66.891, 10.5147, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '7a742d43-44e1-4778-ab21-feac3627a6c1', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'san-bernardino' LIMIT 1),
  NULL, 'san-bernardino', 'Centro Médico de Caracas / C.C. Galerías Ávila', 'MALL', 'Av. Andrés Bello / San Bernardino',
  10.5082, -66.8975, ST_SetSRID(ST_MakePoint(-66.8975, 10.5082), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '2d619612-80da-4b53-a425-a1d9582e8f0b',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'san-bernardino' LIMIT 1),
  'zone-sabana-grande', 'SB-C01', 'Casco Central / Eje Principal San Bernardino',
  10.5082, -66.8975, 100, '{"north":10.5091,"south":10.5073,"east":-66.8966,"west":-66.8984}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8975, 10.5082), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0ad208db-7c6f-4bf2-ae3e-e9e4f480f7ce', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'san-bernardino' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-sabana-grande' AND s.slug = 'san-bernardino' AND b.code = 'SB-C01' LIMIT 1),
  'san-bernardino', 'Punto Central San Bernardino (SB-C01)', 'LANDMARK', 'Frente a Centro Médico de Caracas / C.C. Galerías Ávila, Caracas',
  10.5082, -66.8975, ST_SetSRID(ST_MakePoint(-66.8975, 10.5082), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '65ae8440-e498-4395-acd3-4b6b7e7f5bc7',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'san-bernardino' LIMIT 1),
  'zone-sabana-grande', 'SB-C02', 'Corredor Comercial Norte San Bernardino',
  10.5098, -66.8963, 100, '{"north":10.5107,"south":10.5089,"east":-66.8954,"west":-66.8972}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8963, 10.5098), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '2473af06-a6e0-439e-a8bc-4858781091f6', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'san-bernardino' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-sabana-grande' AND s.slug = 'san-bernardino' AND b.code = 'SB-C02' LIMIT 1),
  'san-bernardino', 'Esquina Comercial Norte San Bernardino (SB-C02)', 'LANDMARK', 'A 200m al norte de Centro Médico de Caracas / C.C. Galerías Ávila',
  10.5098, -66.8963, ST_SetSRID(ST_MakePoint(-66.8963, 10.5098), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-el-silencio', 'state-distrito-capital', 'el-silencio', 'enelsilencio.esmasbarato.com', ARRAY['enelsilencio.dpana.com.ve']::text[],
  'enElSilencio', 'El Silencio / Centro', 'Caracas', 'Distrito Capital',
  '/brand/enelsilencio-light.svg', '+100', 'active', TRUE,
  '[{"id":"capitolio-centro","label":"Capitolio / Plaza Bolívar","shortLabel":"Capitolio"},{"id":"la-hoyada","label":"La Hoyada / Av. Bolívar","shortLabel":"La Hoyada"},{"id":"la-candelaria","label":"La Candelaria","shortLabel":"La Candelaria"},{"id":"quinta-crespo","label":"Quinta Crespo","shortLabel":"Quinta Crespo"}]'::jsonb, 10.505, -66.918, '{"north":10.54,"south":10.47,"east":-66.883,"west":-66.953}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-el-silencio-capitolio-centro', 'zone-el-silencio', 'capitolio-centro', 'Capitolio / Plaza Bolívar',
  'Capitolio', 10.5058, -66.9146, '{"north":10.5123,"south":10.4993,"east":-66.9081,"west":-66.9211}'::jsonb,
  ST_MakeEnvelope(-66.9211, 10.4993, -66.9081, 10.5123, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '3ae4c1f5-eb28-47b9-a06a-9ada58a473f6', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'capitolio-centro' LIMIT 1),
  NULL, 'capitolio-centro', 'Estación Metro Capitolio', 'METRO', 'Av. Universidad con Esquina La Bolsa',
  10.5058, -66.9146, ST_SetSRID(ST_MakePoint(-66.9146, 10.5058), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'eca084c7-39a2-42f3-a2e7-4b44c0c4660e',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'capitolio-centro' LIMIT 1),
  'zone-el-silencio', 'CC-C01', 'Casco Central / Eje Principal Capitolio',
  10.5058, -66.9146, 100, '{"north":10.5067,"south":10.5049,"east":-66.9137,"west":-66.9155}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9146, 10.5058), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0f0c15ff-35f4-4c53-a842-f571eaa61153', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'capitolio-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-silencio' AND s.slug = 'capitolio-centro' AND b.code = 'CC-C01' LIMIT 1),
  'capitolio-centro', 'Punto Central Capitolio / Plaza Bolívar (CC-C01)', 'LANDMARK', 'Frente a Estación Metro Capitolio, Caracas',
  10.5058, -66.9146, ST_SetSRID(ST_MakePoint(-66.9146, 10.5058), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '63d19697-0e72-47bd-abef-305c8e4b9b50',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'capitolio-centro' LIMIT 1),
  'zone-el-silencio', 'CC-C02', 'Corredor Comercial Norte Capitolio',
  10.5074, -66.9134, 100, '{"north":10.5083,"south":10.5065,"east":-66.9125,"west":-66.9143}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9134, 10.5074), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '6fc43333-3c11-4820-a4e0-b31689e24426', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'capitolio-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-silencio' AND s.slug = 'capitolio-centro' AND b.code = 'CC-C02' LIMIT 1),
  'capitolio-centro', 'Esquina Comercial Norte Capitolio / Plaza Bolívar (CC-C02)', 'LANDMARK', 'A 200m al norte de Estación Metro Capitolio',
  10.5074, -66.9134, ST_SetSRID(ST_MakePoint(-66.9134, 10.5074), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-el-silencio-la-hoyada', 'zone-el-silencio', 'la-hoyada', 'La Hoyada / Av. Bolívar',
  'La Hoyada', 10.5032, -66.9098, '{"north":10.5097,"south":10.4967,"east":-66.9033,"west":-66.9163}'::jsonb,
  ST_MakeEnvelope(-66.9163, 10.4967, -66.9033, 10.5097, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '13c75aa6-2f4f-47fb-ad0c-e7ea8ff2efb9', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'la-hoyada' LIMIT 1),
  NULL, 'la-hoyada', 'Mercado La Hoyada / Terminal Nuevo Circo', 'METRO', 'Av. Lecuna con Av. Fuerzas Armadas',
  10.5032, -66.9098, ST_SetSRID(ST_MakePoint(-66.9098, 10.5032), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '96876058-9c5d-4ef7-a169-f25d01069c69',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'la-hoyada' LIMIT 1),
  'zone-el-silencio', 'LH-C01', 'Casco Central / Eje Principal La Hoyada',
  10.5032, -66.9098, 100, '{"north":10.5041,"south":10.5023,"east":-66.9089,"west":-66.9107}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9098, 10.5032), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'd437380c-fdac-4969-a829-f7cf0f00b7bd', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'la-hoyada' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-silencio' AND s.slug = 'la-hoyada' AND b.code = 'LH-C01' LIMIT 1),
  'la-hoyada', 'Punto Central La Hoyada / Av. Bolívar (LH-C01)', 'LANDMARK', 'Frente a Mercado La Hoyada / Terminal Nuevo Circo, Caracas',
  10.5032, -66.9098, ST_SetSRID(ST_MakePoint(-66.9098, 10.5032), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '33a8298b-f33c-45cf-add8-dcba1a389450',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'la-hoyada' LIMIT 1),
  'zone-el-silencio', 'LH-C02', 'Corredor Comercial Norte La Hoyada',
  10.5048, -66.9086, 100, '{"north":10.5057,"south":10.5039,"east":-66.9077,"west":-66.9095}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9086, 10.5048), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '56213520-b417-4bf7-a7fb-9606eabba7ab', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'la-hoyada' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-silencio' AND s.slug = 'la-hoyada' AND b.code = 'LH-C02' LIMIT 1),
  'la-hoyada', 'Esquina Comercial Norte La Hoyada / Av. Bolívar (LH-C02)', 'LANDMARK', 'A 200m al norte de Mercado La Hoyada / Terminal Nuevo Circo',
  10.5048, -66.9086, ST_SetSRID(ST_MakePoint(-66.9086, 10.5048), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-el-silencio-la-candelaria', 'zone-el-silencio', 'la-candelaria', 'La Candelaria',
  'La Candelaria', 10.5052, -66.9022, '{"north":10.5117,"south":10.4987,"east":-66.8957,"west":-66.9087}'::jsonb,
  ST_MakeEnvelope(-66.9087, 10.4987, -66.8957, 10.5117, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '50926d9e-ae09-40ca-a797-96e1954a2341', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'la-candelaria' LIMIT 1),
  NULL, 'la-candelaria', 'Centro Comercial Sambil La Candelaria', 'MALL', 'Av. Urdaneta / Cruz de Candelaria',
  10.5052, -66.9022, ST_SetSRID(ST_MakePoint(-66.9022, 10.5052), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '4154cc72-4049-4f4b-a2d2-ae62274602f1',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'la-candelaria' LIMIT 1),
  'zone-el-silencio', 'LC-C01', 'Casco Central / Eje Principal La Candelaria',
  10.5052, -66.9022, 100, '{"north":10.5061,"south":10.5043,"east":-66.9013,"west":-66.9031}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9022, 10.5052), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e3ad7ff9-352c-460c-ad11-3f88921a9528', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'la-candelaria' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-silencio' AND s.slug = 'la-candelaria' AND b.code = 'LC-C01' LIMIT 1),
  'la-candelaria', 'Punto Central La Candelaria (LC-C01)', 'LANDMARK', 'Frente a Centro Comercial Sambil La Candelaria, Caracas',
  10.5052, -66.9022, ST_SetSRID(ST_MakePoint(-66.9022, 10.5052), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'f2837ad1-75f5-4d50-abb1-d36ea2f8363a',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'la-candelaria' LIMIT 1),
  'zone-el-silencio', 'LC-C02', 'Corredor Comercial Norte La Candelaria',
  10.5068, -66.901, 100, '{"north":10.5077,"south":10.5059,"east":-66.9001,"west":-66.9019}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.901, 10.5068), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c79dd8b0-9738-4396-aa03-f33d686037db', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'la-candelaria' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-silencio' AND s.slug = 'la-candelaria' AND b.code = 'LC-C02' LIMIT 1),
  'la-candelaria', 'Esquina Comercial Norte La Candelaria (LC-C02)', 'LANDMARK', 'A 200m al norte de Centro Comercial Sambil La Candelaria',
  10.5068, -66.901, ST_SetSRID(ST_MakePoint(-66.901, 10.5068), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-el-silencio-quinta-crespo', 'zone-el-silencio', 'quinta-crespo', 'Quinta Crespo',
  'Quinta Crespo', 10.4962, -66.9178, '{"north":10.5027,"south":10.4897,"east":-66.9113,"west":-66.9243}'::jsonb,
  ST_MakeEnvelope(-66.9243, 10.4897, -66.9113, 10.5027, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'aafefba8-d0e7-4ee7-a28d-ac84f68823a4', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'quinta-crespo' LIMIT 1),
  NULL, 'quinta-crespo', 'Mercado Municipal de Quinta Crespo', 'MALL', 'Av. Baralt Sur, Quinta Crespo',
  10.4962, -66.9178, ST_SetSRID(ST_MakePoint(-66.9178, 10.4962), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'b3e9c2f6-2dfa-4429-a6a4-cd0539322bfb',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'quinta-crespo' LIMIT 1),
  'zone-el-silencio', 'QC-C01', 'Casco Central / Eje Principal Quinta Crespo',
  10.4962, -66.9178, 100, '{"north":10.4971,"south":10.4953,"east":-66.9169,"west":-66.9187}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9178, 10.4962), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '7ba3924a-df11-404d-aec8-3bec7475b542', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'quinta-crespo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-silencio' AND s.slug = 'quinta-crespo' AND b.code = 'QC-C01' LIMIT 1),
  'quinta-crespo', 'Punto Central Quinta Crespo (QC-C01)', 'LANDMARK', 'Frente a Mercado Municipal de Quinta Crespo, Caracas',
  10.4962, -66.9178, ST_SetSRID(ST_MakePoint(-66.9178, 10.4962), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '819fb179-549c-4507-a134-508b9096cd5c',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'quinta-crespo' LIMIT 1),
  'zone-el-silencio', 'QC-C02', 'Corredor Comercial Norte Quinta Crespo',
  10.4978, -66.9166, 100, '{"north":10.4987,"south":10.4969,"east":-66.9157,"west":-66.9175}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9166, 10.4978), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'cf3afdaf-16cc-4bf2-ac6d-831ef0ed2324', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'quinta-crespo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-silencio' AND s.slug = 'quinta-crespo' AND b.code = 'QC-C02' LIMIT 1),
  'quinta-crespo', 'Esquina Comercial Norte Quinta Crespo (QC-C02)', 'LANDMARK', 'A 200m al norte de Mercado Municipal de Quinta Crespo',
  10.4978, -66.9166, ST_SetSRID(ST_MakePoint(-66.9166, 10.4978), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-el-valle', 'state-distrito-capital', 'el-valle', 'enelvalle.esmasbarato.com', ARRAY['enelvalle.dpana.com.ve']::text[],
  'enElValle', 'El Valle', 'Caracas', 'Distrito Capital',
  '/brand/enelvalle-light.svg', '+100', 'active', TRUE,
  '[{"id":"los-jardines","label":"Los Jardines del Valle","shortLabel":"Los Jardines"},{"id":"centro-el-valle","label":"Centro Comercial El Valle","shortLabel":"El Valle Centro"},{"id":"coche","label":"Coche / Mercado Mayor","shortLabel":"Coche"}]'::jsonb, 10.464, -66.906, '{"north":10.499,"south":10.429,"east":-66.871,"west":-66.941}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-el-valle-los-jardines', 'zone-el-valle', 'los-jardines', 'Los Jardines del Valle',
  'Los Jardines', 10.4605, -66.9102, '{"north":10.467,"south":10.454,"east":-66.9037,"west":-66.9167}'::jsonb,
  ST_MakeEnvelope(-66.9167, 10.454, -66.9037, 10.467, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '62ef1802-f8bf-45e4-a779-f711188f6d30', 'zone-el-valle',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'los-jardines' LIMIT 1),
  NULL, 'los-jardines', 'Estación Metro Los Jardines', 'METRO', 'Av. Intercomunal de El Valle',
  10.4605, -66.9102, ST_SetSRID(ST_MakePoint(-66.9102, 10.4605), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '05ef7557-1718-4c50-ac52-8f265fe30fe7',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'los-jardines' LIMIT 1),
  'zone-el-valle', 'LJ-C01', 'Casco Central / Eje Principal Los Jardines',
  10.4605, -66.9102, 100, '{"north":10.4614,"south":10.4596,"east":-66.9093,"west":-66.9111}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9102, 10.4605), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '088d57ee-ba1f-4762-a0ae-483938ad50ed', 'zone-el-valle',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'los-jardines' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-valle' AND s.slug = 'los-jardines' AND b.code = 'LJ-C01' LIMIT 1),
  'los-jardines', 'Punto Central Los Jardines del Valle (LJ-C01)', 'LANDMARK', 'Frente a Estación Metro Los Jardines, Caracas',
  10.4605, -66.9102, ST_SetSRID(ST_MakePoint(-66.9102, 10.4605), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'b1cd51c5-4745-49a9-a865-26f61bd16ea4',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'los-jardines' LIMIT 1),
  'zone-el-valle', 'LJ-C02', 'Corredor Comercial Norte Los Jardines',
  10.4621, -66.909, 100, '{"north":10.463,"south":10.4612,"east":-66.9081,"west":-66.9099}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.909, 10.4621), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '10109926-45de-4e38-a744-2273479ed96e', 'zone-el-valle',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'los-jardines' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-valle' AND s.slug = 'los-jardines' AND b.code = 'LJ-C02' LIMIT 1),
  'los-jardines', 'Esquina Comercial Norte Los Jardines del Valle (LJ-C02)', 'LANDMARK', 'A 200m al norte de Estación Metro Los Jardines',
  10.4621, -66.909, ST_SetSRID(ST_MakePoint(-66.909, 10.4621), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-el-valle-centro-el-valle', 'zone-el-valle', 'centro-el-valle', 'Centro Comercial El Valle',
  'El Valle Centro', 10.4678, -66.9048, '{"north":10.4743,"south":10.4613,"east":-66.8983,"west":-66.9113}'::jsonb,
  ST_MakeEnvelope(-66.9113, 10.4613, -66.8983, 10.4743, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1b06bc8a-e958-4610-a5e5-6e76366a8531', 'zone-el-valle',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'centro-el-valle' LIMIT 1),
  NULL, 'centro-el-valle', 'C.C. El Valle / Estación Metro El Valle', 'MALL', 'Av. Intercomunal con Calle Cajigal',
  10.4678, -66.9048, ST_SetSRID(ST_MakePoint(-66.9048, 10.4678), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '78e5a200-c8a3-4759-a274-531fb2f79f1e',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'centro-el-valle' LIMIT 1),
  'zone-el-valle', 'CEV-C01', 'Casco Central / Eje Principal El Valle Centro',
  10.4678, -66.9048, 100, '{"north":10.4687,"south":10.4669,"east":-66.9039,"west":-66.9057}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9048, 10.4678), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '05f31a4f-462c-4b9b-abb9-5e20f6e56ac1', 'zone-el-valle',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'centro-el-valle' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-valle' AND s.slug = 'centro-el-valle' AND b.code = 'CEV-C01' LIMIT 1),
  'centro-el-valle', 'Punto Central Centro Comercial El Valle (CEV-C01)', 'LANDMARK', 'Frente a C.C. El Valle / Estación Metro El Valle, Caracas',
  10.4678, -66.9048, ST_SetSRID(ST_MakePoint(-66.9048, 10.4678), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '668fffa8-7194-46f4-a05b-4b568712077f',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'centro-el-valle' LIMIT 1),
  'zone-el-valle', 'CEV-C02', 'Corredor Comercial Norte El Valle Centro',
  10.4694, -66.9036, 100, '{"north":10.4703,"south":10.4685,"east":-66.9027,"west":-66.9045}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9036, 10.4694), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '7c856720-cdcb-46bd-a51d-75368998b6f8', 'zone-el-valle',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'centro-el-valle' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-valle' AND s.slug = 'centro-el-valle' AND b.code = 'CEV-C02' LIMIT 1),
  'centro-el-valle', 'Esquina Comercial Norte Centro Comercial El Valle (CEV-C02)', 'LANDMARK', 'A 200m al norte de C.C. El Valle / Estación Metro El Valle',
  10.4694, -66.9036, ST_SetSRID(ST_MakePoint(-66.9036, 10.4694), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-el-valle-coche', 'zone-el-valle', 'coche', 'Coche / Mercado Mayor',
  'Coche', 10.4512, -66.9165, '{"north":10.4577,"south":10.4447,"east":-66.91,"west":-66.923}'::jsonb,
  ST_MakeEnvelope(-66.923, 10.4447, -66.91, 10.4577, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ef8695a3-550d-48e3-abee-abd0cb95a17e', 'zone-el-valle',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'coche' LIMIT 1),
  NULL, 'coche', 'Mercado Mayorista de Coche', 'MALL', 'Av. Intercomunal de Coche',
  10.4512, -66.9165, ST_SetSRID(ST_MakePoint(-66.9165, 10.4512), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'a3492305-de76-42f7-a9ff-c20a632fe591',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'coche' LIMIT 1),
  'zone-el-valle', 'COC-C01', 'Casco Central / Eje Principal Coche',
  10.4512, -66.9165, 100, '{"north":10.4521,"south":10.4503,"east":-66.9156,"west":-66.9174}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9165, 10.4512), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'd49d1d83-22fb-4379-afed-fe6f8df1cbd7', 'zone-el-valle',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'coche' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-valle' AND s.slug = 'coche' AND b.code = 'COC-C01' LIMIT 1),
  'coche', 'Punto Central Coche / Mercado Mayor (COC-C01)', 'LANDMARK', 'Frente a Mercado Mayorista de Coche, Caracas',
  10.4512, -66.9165, ST_SetSRID(ST_MakePoint(-66.9165, 10.4512), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '452afa5c-7a31-4c38-ab6b-df886d320c70',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'coche' LIMIT 1),
  'zone-el-valle', 'COC-C02', 'Corredor Comercial Norte Coche',
  10.4528, -66.9153, 100, '{"north":10.4537,"south":10.4519,"east":-66.9144,"west":-66.9162}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9153, 10.4528), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5331a4ad-411b-49a3-a479-980d61f0647a', 'zone-el-valle',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-valle' AND slug = 'coche' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-valle' AND s.slug = 'coche' AND b.code = 'COC-C02' LIMIT 1),
  'coche', 'Esquina Comercial Norte Coche / Mercado Mayor (COC-C02)', 'LANDMARK', 'A 200m al norte de Mercado Mayorista de Coche',
  10.4528, -66.9153, ST_SetSRID(ST_MakePoint(-66.9153, 10.4528), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-el-paraiso', 'state-distrito-capital', 'el-paraiso', 'enelparaiso.esmasbarato.com', '{}'::text[],
  'enElParaiso', 'El Paraíso', 'Caracas', 'Distrito Capital',
  NULL, '+100', 'active', TRUE,
  '[{"id":"plaza-madariaga","label":"Plaza Madariaga / Av. Páez","shortLabel":"Madariaga"},{"id":"montalban","label":"Montalbán / La India","shortLabel":"Montalbán"},{"id":"san-martin","label":"San Martín / Artigas","shortLabel":"San Martín"}]'::jsonb, 10.4845, -66.938, '{"north":10.5195,"south":10.4495,"east":-66.903,"west":-66.973}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-el-paraiso-plaza-madariaga', 'zone-el-paraiso', 'plaza-madariaga', 'Plaza Madariaga / Av. Páez',
  'Madariaga', 10.4865, -66.9355, '{"north":10.493,"south":10.48,"east":-66.929,"west":-66.942}'::jsonb,
  ST_MakeEnvelope(-66.942, 10.48, -66.929, 10.493, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '784dbee4-a03b-4f15-a529-d34b6149b6da', 'zone-el-paraiso',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'plaza-madariaga' LIMIT 1),
  NULL, 'plaza-madariaga', 'C.C. Multiplaza Paraíso', 'MALL', 'Av. Páez de El Paraíso',
  10.4865, -66.9355, ST_SetSRID(ST_MakePoint(-66.9355, 10.4865), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '85eff056-cf83-4b2f-a70a-b1be17f1181b',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'plaza-madariaga' LIMIT 1),
  'zone-el-paraiso', 'PM-C01', 'Casco Central / Eje Principal Madariaga',
  10.4865, -66.9355, 100, '{"north":10.4874,"south":10.4856,"east":-66.9346,"west":-66.9364}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9355, 10.4865), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '46755507-be4d-4c37-ad8d-877dfad5e019', 'zone-el-paraiso',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'plaza-madariaga' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-paraiso' AND s.slug = 'plaza-madariaga' AND b.code = 'PM-C01' LIMIT 1),
  'plaza-madariaga', 'Punto Central Plaza Madariaga / Av. Páez (PM-C01)', 'LANDMARK', 'Frente a C.C. Multiplaza Paraíso, Caracas',
  10.4865, -66.9355, ST_SetSRID(ST_MakePoint(-66.9355, 10.4865), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'af56d18a-7c93-43d9-a83c-9d00a264fe2b',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'plaza-madariaga' LIMIT 1),
  'zone-el-paraiso', 'PM-C02', 'Corredor Comercial Norte Madariaga',
  10.4881, -66.9343, 100, '{"north":10.489,"south":10.4872,"east":-66.9334,"west":-66.9352}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9343, 10.4881), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '3fde3a88-3d16-4b96-a2da-2841f897307f', 'zone-el-paraiso',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'plaza-madariaga' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-paraiso' AND s.slug = 'plaza-madariaga' AND b.code = 'PM-C02' LIMIT 1),
  'plaza-madariaga', 'Esquina Comercial Norte Plaza Madariaga / Av. Páez (PM-C02)', 'LANDMARK', 'A 200m al norte de C.C. Multiplaza Paraíso',
  10.4881, -66.9343, ST_SetSRID(ST_MakePoint(-66.9343, 10.4881), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-el-paraiso-montalban', 'zone-el-paraiso', 'montalban', 'Montalbán / La India',
  'Montalbán', 10.4748, -66.9562, '{"north":10.4813,"south":10.4683,"east":-66.9497,"west":-66.9627}'::jsonb,
  ST_MakeEnvelope(-66.9627, 10.4683, -66.9497, 10.4813, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'd61fc436-b281-431f-aaaa-3b0a58158088', 'zone-el-paraiso',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'montalban' LIMIT 1),
  NULL, 'montalban', 'C.C. Galerías Paraíso / Redoma La India', 'MALL', 'Redoma de La India, Av. O’Higgins',
  10.4748, -66.9562, ST_SetSRID(ST_MakePoint(-66.9562, 10.4748), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'd4c0bc52-310a-48f1-af1e-22b01a755fae',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'montalban' LIMIT 1),
  'zone-el-paraiso', 'MON-C01', 'Casco Central / Eje Principal Montalbán',
  10.4748, -66.9562, 100, '{"north":10.4757,"south":10.4739,"east":-66.9553,"west":-66.9571}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9562, 10.4748), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c0f46987-899e-4fc9-a573-6ec2704bc9e6', 'zone-el-paraiso',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'montalban' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-paraiso' AND s.slug = 'montalban' AND b.code = 'MON-C01' LIMIT 1),
  'montalban', 'Punto Central Montalbán / La India (MON-C01)', 'LANDMARK', 'Frente a C.C. Galerías Paraíso / Redoma La India, Caracas',
  10.4748, -66.9562, ST_SetSRID(ST_MakePoint(-66.9562, 10.4748), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ebb08cde-81c3-48dd-a5e5-57913c04d865',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'montalban' LIMIT 1),
  'zone-el-paraiso', 'MON-C02', 'Corredor Comercial Norte Montalbán',
  10.4764, -66.955, 100, '{"north":10.4773,"south":10.4755,"east":-66.9541,"west":-66.9559}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.955, 10.4764), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '860c84bb-4f98-4a2f-afe9-993d266edfe9', 'zone-el-paraiso',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'montalban' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-paraiso' AND s.slug = 'montalban' AND b.code = 'MON-C02' LIMIT 1),
  'montalban', 'Esquina Comercial Norte Montalbán / La India (MON-C02)', 'LANDMARK', 'A 200m al norte de C.C. Galerías Paraíso / Redoma La India',
  10.4764, -66.955, ST_SetSRID(ST_MakePoint(-66.955, 10.4764), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-el-paraiso-san-martin', 'zone-el-paraiso', 'san-martin', 'San Martín / Artigas',
  'San Martín', 10.4955, -66.9332, '{"north":10.502,"south":10.489,"east":-66.9267,"west":-66.9397}'::jsonb,
  ST_MakeEnvelope(-66.9397, 10.489, -66.9267, 10.502, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e4ab85ed-a6bb-4667-a9ce-9e92c631a720', 'zone-el-paraiso',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'san-martin' LIMIT 1),
  NULL, 'san-martin', 'C.C. Los Molinos / Metro Artigas', 'MALL', 'Av. San Martín, Caracas',
  10.4955, -66.9332, ST_SetSRID(ST_MakePoint(-66.9332, 10.4955), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'e218c7dc-14cc-4ad2-af6c-c38783df9cac',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'san-martin' LIMIT 1),
  'zone-el-paraiso', 'SM-C01', 'Casco Central / Eje Principal San Martín',
  10.4955, -66.9332, 100, '{"north":10.4964,"south":10.4946,"east":-66.9323,"west":-66.9341}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9332, 10.4955), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5b0b51d6-da37-4acf-aa13-3e38dffccc15', 'zone-el-paraiso',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'san-martin' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-paraiso' AND s.slug = 'san-martin' AND b.code = 'SM-C01' LIMIT 1),
  'san-martin', 'Punto Central San Martín / Artigas (SM-C01)', 'LANDMARK', 'Frente a C.C. Los Molinos / Metro Artigas, Caracas',
  10.4955, -66.9332, ST_SetSRID(ST_MakePoint(-66.9332, 10.4955), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '550e2c52-fe91-4389-a87e-d637cafca934',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'san-martin' LIMIT 1),
  'zone-el-paraiso', 'SM-C02', 'Corredor Comercial Norte San Martín',
  10.4971, -66.932, 100, '{"north":10.498,"south":10.4962,"east":-66.9311,"west":-66.9329}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.932, 10.4971), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c17c2166-017f-4fb3-ab11-3476f5ec00ef', 'zone-el-paraiso',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-paraiso' AND slug = 'san-martin' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-paraiso' AND s.slug = 'san-martin' AND b.code = 'SM-C02' LIMIT 1),
  'san-martin', 'Esquina Comercial Norte San Martín / Artigas (SM-C02)', 'LANDMARK', 'A 200m al norte de C.C. Los Molinos / Metro Artigas',
  10.4971, -66.932, ST_SetSRID(ST_MakePoint(-66.932, 10.4971), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-caricuao', 'state-distrito-capital', 'caricuao', 'encaricuao.esmasbarato.com', '{}'::text[],
  'enCaricuao', 'Caricuao', 'Caracas', 'Distrito Capital',
  NULL, '+100', 'pending', TRUE,
  '[{"id":"ruiz-pineda","label":"Ruiz Pineda / UD7","shortLabel":"Ruiz Pineda"},{"id":"ud3-zoologico","label":"UD3 - UD5 / Zoológico","shortLabel":"UD3-UD5"},{"id":"antimano","label":"Antímano / Mamera","shortLabel":"Antímano"}]'::jsonb, 10.436, -66.979, '{"north":10.471,"south":10.401,"east":-66.944,"west":-67.014}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-caricuao-ruiz-pineda', 'zone-caricuao', 'ruiz-pineda', 'Ruiz Pineda / UD7',
  'Ruiz Pineda', 10.4335, -66.9862, '{"north":10.44,"south":10.427,"east":-66.9797,"west":-66.9927}'::jsonb,
  ST_MakeEnvelope(-66.9927, 10.427, -66.9797, 10.44, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '713f2db6-913f-49c5-a4c4-5a046d37030b', 'zone-caricuao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'ruiz-pineda' LIMIT 1),
  NULL, 'ruiz-pineda', 'Estación Metro Ruiz Pineda', 'METRO', 'Av. Principal de Ruiz Pineda',
  10.4335, -66.9862, ST_SetSRID(ST_MakePoint(-66.9862, 10.4335), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'e35a16f5-d228-4122-aae8-e5c623ec3ba8',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'ruiz-pineda' LIMIT 1),
  'zone-caricuao', 'RP-C01', 'Casco Central / Eje Principal Ruiz Pineda',
  10.4335, -66.9862, 100, '{"north":10.4344,"south":10.4326,"east":-66.9853,"west":-66.9871}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9862, 10.4335), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '62e79f1f-65aa-4b31-a96d-dd97019c5583', 'zone-caricuao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'ruiz-pineda' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-caricuao' AND s.slug = 'ruiz-pineda' AND b.code = 'RP-C01' LIMIT 1),
  'ruiz-pineda', 'Punto Central Ruiz Pineda / UD7 (RP-C01)', 'LANDMARK', 'Frente a Estación Metro Ruiz Pineda, Caracas',
  10.4335, -66.9862, ST_SetSRID(ST_MakePoint(-66.9862, 10.4335), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '9845e25a-548f-46a4-aa77-bf4f6d75ac69',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'ruiz-pineda' LIMIT 1),
  'zone-caricuao', 'RP-C02', 'Corredor Comercial Norte Ruiz Pineda',
  10.4351, -66.985, 100, '{"north":10.436,"south":10.4342,"east":-66.9841,"west":-66.9859}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.985, 10.4351), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8fbe18d7-e661-40eb-a975-30ff664fbd64', 'zone-caricuao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'ruiz-pineda' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-caricuao' AND s.slug = 'ruiz-pineda' AND b.code = 'RP-C02' LIMIT 1),
  'ruiz-pineda', 'Esquina Comercial Norte Ruiz Pineda / UD7 (RP-C02)', 'LANDMARK', 'A 200m al norte de Estación Metro Ruiz Pineda',
  10.4351, -66.985, ST_SetSRID(ST_MakePoint(-66.985, 10.4351), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-caricuao-ud3-zoologico', 'zone-caricuao', 'ud3-zoologico', 'UD3 - UD5 / Zoológico',
  'UD3-UD5', 10.4388, -66.9715, '{"north":10.4453,"south":10.4323,"east":-66.965,"west":-66.978}'::jsonb,
  ST_MakeEnvelope(-66.978, 10.4323, -66.965, 10.4453, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '098d17d7-1e1f-4fcb-a9a5-29c971d88cc3', 'zone-caricuao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'ud3-zoologico' LIMIT 1),
  NULL, 'ud3-zoologico', 'Estación Metro Zoológico', 'METRO', 'Redoma UD3 de Caricuao',
  10.4388, -66.9715, ST_SetSRID(ST_MakePoint(-66.9715, 10.4388), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ef8aca06-a204-49cc-aeee-eaff4e3e46c5',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'ud3-zoologico' LIMIT 1),
  'zone-caricuao', 'UZ-C01', 'Casco Central / Eje Principal UD3-UD5',
  10.4388, -66.9715, 100, '{"north":10.4397,"south":10.4379,"east":-66.9706,"west":-66.9724}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9715, 10.4388), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '08bc947c-23bc-49df-a999-ab00dcc4bf84', 'zone-caricuao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'ud3-zoologico' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-caricuao' AND s.slug = 'ud3-zoologico' AND b.code = 'UZ-C01' LIMIT 1),
  'ud3-zoologico', 'Punto Central UD3 - UD5 / Zoológico (UZ-C01)', 'LANDMARK', 'Frente a Estación Metro Zoológico, Caracas',
  10.4388, -66.9715, ST_SetSRID(ST_MakePoint(-66.9715, 10.4388), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '71a82034-4686-4cdf-a300-a26856a215b7',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'ud3-zoologico' LIMIT 1),
  'zone-caricuao', 'UZ-C02', 'Corredor Comercial Norte UD3-UD5',
  10.4404, -66.9703, 100, '{"north":10.4413,"south":10.4395,"east":-66.9694,"west":-66.9712}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9703, 10.4404), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '89a361e7-0be4-41ef-a98f-77fa69ae41e7', 'zone-caricuao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'ud3-zoologico' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-caricuao' AND s.slug = 'ud3-zoologico' AND b.code = 'UZ-C02' LIMIT 1),
  'ud3-zoologico', 'Esquina Comercial Norte UD3 - UD5 / Zoológico (UZ-C02)', 'LANDMARK', 'A 200m al norte de Estación Metro Zoológico',
  10.4404, -66.9703, ST_SetSRID(ST_MakePoint(-66.9703, 10.4404), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-caricuao-antimano', 'zone-caricuao', 'antimano', 'Antímano / Mamera',
  'Antímano', 10.4622, -66.9765, '{"north":10.4687,"south":10.4557,"east":-66.97,"west":-66.983}'::jsonb,
  ST_MakeEnvelope(-66.983, 10.4557, -66.97, 10.4687, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'b27bff1f-55b3-4424-a5d9-1a55ff746854', 'zone-caricuao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'antimano' LIMIT 1),
  NULL, 'antimano', 'Estación Metro Antímano', 'METRO', 'Carretera Vieja / Intercomunal de Antímano',
  10.4622, -66.9765, ST_SetSRID(ST_MakePoint(-66.9765, 10.4622), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '6733d13a-257a-4f97-abb3-2fbcd04d80e5',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'antimano' LIMIT 1),
  'zone-caricuao', 'ANT-C01', 'Casco Central / Eje Principal Antímano',
  10.4622, -66.9765, 100, '{"north":10.4631,"south":10.4613,"east":-66.9756,"west":-66.9774}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9765, 10.4622), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0d1378b7-31d1-4606-a410-bee3026fbf8d', 'zone-caricuao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'antimano' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-caricuao' AND s.slug = 'antimano' AND b.code = 'ANT-C01' LIMIT 1),
  'antimano', 'Punto Central Antímano / Mamera (ANT-C01)', 'LANDMARK', 'Frente a Estación Metro Antímano, Caracas',
  10.4622, -66.9765, ST_SetSRID(ST_MakePoint(-66.9765, 10.4622), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '522460eb-21a8-45ab-aec9-38bb908c4efd',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'antimano' LIMIT 1),
  'zone-caricuao', 'ANT-C02', 'Corredor Comercial Norte Antímano',
  10.4638, -66.9753, 100, '{"north":10.4647,"south":10.4629,"east":-66.9744,"west":-66.9762}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9753, 10.4638), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'fc2ca903-6025-4cae-a708-7cc0ca3b48e7', 'zone-caricuao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caricuao' AND slug = 'antimano' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-caricuao' AND s.slug = 'antimano' AND b.code = 'ANT-C02' LIMIT 1),
  'antimano', 'Esquina Comercial Norte Antímano / Mamera (ANT-C02)', 'LANDMARK', 'A 200m al norte de Estación Metro Antímano',
  10.4638, -66.9753, ST_SetSRID(ST_MakePoint(-66.9753, 10.4638), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-miranda', 'miranda', 'Miranda', 'Gran Caracas / Miranda',
  'enmiranda.esmasbarato.com', '{}'::text[], 'active',
  10.4806, -66.8036, 20
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-chacao', 'state-miranda', 'chacao', 'enchacao.esmasbarato.com', ARRAY['enchacao.dpana.com.ve']::text[],
  'enChacao', 'Chacao', 'Caracas', 'Miranda',
  '/brand/enchacao-light.svg', '+100', 'active', TRUE,
  '[{"id":"casco-chacao","label":"Casco de Chacao / Sambil","shortLabel":"Chacao Centro"},{"id":"altamira","label":"Altamira","shortLabel":"Altamira"},{"id":"los-palos-grandes","label":"Los Palos Grandes","shortLabel":"Palos Grandes"},{"id":"chuao-ccct","label":"Chuao / CCCT","shortLabel":"CCCT"}]'::jsonb, 10.496, -66.853, '{"north":10.531,"south":10.461,"east":-66.818,"west":-66.888}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-chacao-casco-chacao', 'zone-chacao', 'casco-chacao', 'Casco de Chacao / Sambil',
  'Chacao Centro', 10.4925, -66.8552, '{"north":10.499,"south":10.486,"east":-66.8487,"west":-66.8617}'::jsonb,
  ST_MakeEnvelope(-66.8617, 10.486, -66.8487, 10.499, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'bcb1b82b-aeb3-4c62-ae13-b10ef3106d17', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'casco-chacao' LIMIT 1),
  NULL, 'casco-chacao', 'Centro Sambil Caracas', 'MALL', 'Av. Libertador con Calle Elice, Chacao',
  10.4925, -66.8552, ST_SetSRID(ST_MakePoint(-66.8552, 10.4925), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '1a3caa6d-6dbe-42fa-aa3d-426783dd88c5',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'casco-chacao' LIMIT 1),
  'zone-chacao', 'CC-C01', 'Casco Central / Eje Principal Chacao Centro',
  10.4925, -66.8552, 100, '{"north":10.4934,"south":10.4916,"east":-66.8543,"west":-66.8561}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8552, 10.4925), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '307d75e7-7a66-4f67-a386-cd63c1e2b509', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'casco-chacao' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-chacao' AND s.slug = 'casco-chacao' AND b.code = 'CC-C01' LIMIT 1),
  'casco-chacao', 'Punto Central Casco de Chacao / Sambil (CC-C01)', 'LANDMARK', 'Frente a Centro Sambil Caracas, Caracas',
  10.4925, -66.8552, ST_SetSRID(ST_MakePoint(-66.8552, 10.4925), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'db232705-8a07-4533-abc4-8f6c71976b99',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'casco-chacao' LIMIT 1),
  'zone-chacao', 'CC-C02', 'Corredor Comercial Norte Chacao Centro',
  10.4941, -66.854, 100, '{"north":10.495,"south":10.4932,"east":-66.8531,"west":-66.8549}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.854, 10.4941), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0e32dbd7-86e7-486f-a002-9988dafc0985', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'casco-chacao' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-chacao' AND s.slug = 'casco-chacao' AND b.code = 'CC-C02' LIMIT 1),
  'casco-chacao', 'Esquina Comercial Norte Casco de Chacao / Sambil (CC-C02)', 'LANDMARK', 'A 200m al norte de Centro Sambil Caracas',
  10.4941, -66.854, ST_SetSRID(ST_MakePoint(-66.854, 10.4941), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-chacao-altamira', 'zone-chacao', 'altamira', 'Altamira',
  'Altamira', 10.4968, -66.8488, '{"north":10.5033,"south":10.4903,"east":-66.8423,"west":-66.8553}'::jsonb,
  ST_MakeEnvelope(-66.8553, 10.4903, -66.8423, 10.5033, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e0db2535-694e-4272-a573-3cb9fecb6fdf', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'altamira' LIMIT 1),
  NULL, 'altamira', 'Plaza Francia de Altamira', 'PLAZA', 'Av. Francisco de Miranda, Altamira',
  10.4968, -66.8488, ST_SetSRID(ST_MakePoint(-66.8488, 10.4968), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'f976f9c7-1a6c-4593-a489-0de04d3846ed',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'altamira' LIMIT 1),
  'zone-chacao', 'ALT-C01', 'Casco Central / Eje Principal Altamira',
  10.4968, -66.8488, 100, '{"north":10.4977,"south":10.4959,"east":-66.8479,"west":-66.8497}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8488, 10.4968), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'd055233e-9cec-4a07-aa69-1d5204ac4681', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'altamira' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-chacao' AND s.slug = 'altamira' AND b.code = 'ALT-C01' LIMIT 1),
  'altamira', 'Punto Central Altamira (ALT-C01)', 'LANDMARK', 'Frente a Plaza Francia de Altamira, Caracas',
  10.4968, -66.8488, ST_SetSRID(ST_MakePoint(-66.8488, 10.4968), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '529a055b-8e20-449b-aa21-15f359e7d4a9',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'altamira' LIMIT 1),
  'zone-chacao', 'ALT-C02', 'Corredor Comercial Norte Altamira',
  10.4984, -66.8476, 100, '{"north":10.4993,"south":10.4975,"east":-66.8467,"west":-66.8485}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8476, 10.4984), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '77a5284f-5716-45a3-a92d-231e74c37909', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'altamira' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-chacao' AND s.slug = 'altamira' AND b.code = 'ALT-C02' LIMIT 1),
  'altamira', 'Esquina Comercial Norte Altamira (ALT-C02)', 'LANDMARK', 'A 200m al norte de Plaza Francia de Altamira',
  10.4984, -66.8476, ST_SetSRID(ST_MakePoint(-66.8476, 10.4984), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-chacao-los-palos-grandes', 'zone-chacao', 'los-palos-grandes', 'Los Palos Grandes',
  'Palos Grandes', 10.4995, -66.8422, '{"north":10.506,"south":10.493,"east":-66.8357,"west":-66.8487}'::jsonb,
  ST_MakeEnvelope(-66.8487, 10.493, -66.8357, 10.506, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '6f32d794-fd9c-4773-adc4-3ed7bc872269', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'los-palos-grandes' LIMIT 1),
  NULL, 'los-palos-grandes', 'Plaza Los Palos Grandes / Parque Cristal', 'MALL', 'Av. Francisco de Miranda con 3ra Av. LPG',
  10.4995, -66.8422, ST_SetSRID(ST_MakePoint(-66.8422, 10.4995), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'a5c47f5e-c39b-4cf0-af0c-7293fc1759b5',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'los-palos-grandes' LIMIT 1),
  'zone-chacao', 'LPG-C01', 'Casco Central / Eje Principal Palos Grandes',
  10.4995, -66.8422, 100, '{"north":10.5004,"south":10.4986,"east":-66.8413,"west":-66.8431}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8422, 10.4995), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '74bd3b3c-d3ec-41c1-a5dc-e005b3b6844c', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'los-palos-grandes' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-chacao' AND s.slug = 'los-palos-grandes' AND b.code = 'LPG-C01' LIMIT 1),
  'los-palos-grandes', 'Punto Central Los Palos Grandes (LPG-C01)', 'LANDMARK', 'Frente a Plaza Los Palos Grandes / Parque Cristal, Caracas',
  10.4995, -66.8422, ST_SetSRID(ST_MakePoint(-66.8422, 10.4995), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'bffa12d0-9fca-4217-ae2b-c6580f0ac280',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'los-palos-grandes' LIMIT 1),
  'zone-chacao', 'LPG-C02', 'Corredor Comercial Norte Palos Grandes',
  10.5011, -66.841, 100, '{"north":10.502,"south":10.5002,"east":-66.8401,"west":-66.8419}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.841, 10.5011), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '226034cc-9151-4a9f-aa2d-4342d1695d6c', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'los-palos-grandes' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-chacao' AND s.slug = 'los-palos-grandes' AND b.code = 'LPG-C02' LIMIT 1),
  'los-palos-grandes', 'Esquina Comercial Norte Los Palos Grandes (LPG-C02)', 'LANDMARK', 'A 200m al norte de Plaza Los Palos Grandes / Parque Cristal',
  10.5011, -66.841, ST_SetSRID(ST_MakePoint(-66.841, 10.5011), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-chacao-chuao-ccct', 'zone-chacao', 'chuao-ccct', 'Chuao / CCCT',
  'CCCT', 10.4848, -66.8548, '{"north":10.4913,"south":10.4783,"east":-66.8483,"west":-66.8613}'::jsonb,
  ST_MakeEnvelope(-66.8613, 10.4783, -66.8483, 10.4913, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '7ece2e54-aa0e-49a8-ada6-cde33e43807a', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'chuao-ccct' LIMIT 1),
  NULL, 'chuao-ccct', 'Centro Ciudad Comercial Tamanaco (CCCT)', 'MALL', 'Av. La Estancia, Chuao',
  10.4848, -66.8548, ST_SetSRID(ST_MakePoint(-66.8548, 10.4848), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '474f3f95-1585-4942-a07f-293847d5fc18',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'chuao-ccct' LIMIT 1),
  'zone-chacao', 'CC-C01', 'Casco Central / Eje Principal CCCT',
  10.4848, -66.8548, 100, '{"north":10.4857,"south":10.4839,"east":-66.8539,"west":-66.8557}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8548, 10.4848), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '6b22c525-3c76-478e-ade9-ecf37889bafa', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'chuao-ccct' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-chacao' AND s.slug = 'chuao-ccct' AND b.code = 'CC-C01' LIMIT 1),
  'chuao-ccct', 'Punto Central Chuao / CCCT (CC-C01)', 'LANDMARK', 'Frente a Centro Ciudad Comercial Tamanaco (CCCT), Caracas',
  10.4848, -66.8548, ST_SetSRID(ST_MakePoint(-66.8548, 10.4848), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'dc94eb43-c51a-4927-a8d4-3964868cda9c',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'chuao-ccct' LIMIT 1),
  'zone-chacao', 'CC-C02', 'Corredor Comercial Norte CCCT',
  10.4864, -66.8536, 100, '{"north":10.4873,"south":10.4855,"east":-66.8527,"west":-66.8545}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8536, 10.4864), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'af74ea8a-512c-44f8-a7da-0907ecea34aa', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'chuao-ccct' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-chacao' AND s.slug = 'chuao-ccct' AND b.code = 'CC-C02' LIMIT 1),
  'chuao-ccct', 'Esquina Comercial Norte Chuao / CCCT (CC-C02)', 'LANDMARK', 'A 200m al norte de Centro Ciudad Comercial Tamanaco (CCCT)',
  10.4864, -66.8536, ST_SetSRID(ST_MakePoint(-66.8536, 10.4864), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-petare', 'state-miranda', 'petare', 'enpetare.esmasbarato.com', ARRAY['enpetare.dpana.com.ve']::text[],
  'enPetare', 'Petare / Sucre', 'Caracas', 'Miranda',
  '/brand/enpetare-light.svg', '+100', 'active', TRUE,
  '[{"id":"redoma-petare","label":"Redoma de Petare","shortLabel":"Redoma Petare"},{"id":"la-urbina","label":"La Urbina","shortLabel":"La Urbina"},{"id":"los-dos-caminos","label":"Los Dos Caminos / Millennium","shortLabel":"Dos Caminos"},{"id":"boleita-cortijos","label":"Boleíta / Los Cortijos","shortLabel":"Boleíta"}]'::jsonb, 10.478, -66.809, '{"north":10.513,"south":10.443,"east":-66.774,"west":-66.844}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-petare-redoma-petare', 'zone-petare', 'redoma-petare', 'Redoma de Petare',
  'Redoma Petare', 10.4765, -66.8038, '{"north":10.483,"south":10.47,"east":-66.7973,"west":-66.8103}'::jsonb,
  ST_MakeEnvelope(-66.8103, 10.47, -66.7973, 10.483, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '53596078-f58b-42d2-ac4a-256c257548b8', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'redoma-petare' LIMIT 1),
  NULL, 'redoma-petare', 'Estación Metro Petare / Redoma', 'METRO', 'Av. Francisco de Miranda, Redoma de Petare',
  10.4765, -66.8038, ST_SetSRID(ST_MakePoint(-66.8038, 10.4765), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '8f59cb93-1c16-4833-a50d-0c9c482b629d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'redoma-petare' LIMIT 1),
  'zone-petare', 'RP-C01', 'Casco Central / Eje Principal Redoma Petare',
  10.4765, -66.8038, 100, '{"north":10.4774,"south":10.4756,"east":-66.8029,"west":-66.8047}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8038, 10.4765), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '856646db-2e05-4eb9-aed4-ab4bf55c1661', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'redoma-petare' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-petare' AND s.slug = 'redoma-petare' AND b.code = 'RP-C01' LIMIT 1),
  'redoma-petare', 'Punto Central Redoma de Petare (RP-C01)', 'LANDMARK', 'Frente a Estación Metro Petare / Redoma, Caracas',
  10.4765, -66.8038, ST_SetSRID(ST_MakePoint(-66.8038, 10.4765), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '775bbc34-5730-4a15-aa47-ff0ba3733f04',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'redoma-petare' LIMIT 1),
  'zone-petare', 'RP-C02', 'Corredor Comercial Norte Redoma Petare',
  10.4781, -66.8026, 100, '{"north":10.479,"south":10.4772,"east":-66.8017,"west":-66.8035}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8026, 10.4781), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ee804fb8-2a4b-482b-a8c4-6ebfb6ae372f', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'redoma-petare' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-petare' AND s.slug = 'redoma-petare' AND b.code = 'RP-C02' LIMIT 1),
  'redoma-petare', 'Esquina Comercial Norte Redoma de Petare (RP-C02)', 'LANDMARK', 'A 200m al norte de Estación Metro Petare / Redoma',
  10.4781, -66.8026, ST_SetSRID(ST_MakePoint(-66.8026, 10.4781), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-petare-la-urbina', 'zone-petare', 'la-urbina', 'La Urbina',
  'La Urbina', 10.4882, -66.8065, '{"north":10.4947,"south":10.4817,"east":-66.8,"west":-66.813}'::jsonb,
  ST_MakeEnvelope(-66.813, 10.4817, -66.8, 10.4947, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '7622cbce-b41a-4fce-a62b-97e3b2e18658', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'la-urbina' LIMIT 1),
  NULL, 'la-urbina', 'Calle Principal de La Urbina', 'LANDMARK', 'Av. Principal de La Urbina con Calle 4',
  10.4882, -66.8065, ST_SetSRID(ST_MakePoint(-66.8065, 10.4882), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '27ce35d8-cae9-4383-aff9-38f61a18d4a6',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'la-urbina' LIMIT 1),
  'zone-petare', 'LU-C01', 'Casco Central / Eje Principal La Urbina',
  10.4882, -66.8065, 100, '{"north":10.4891,"south":10.4873,"east":-66.8056,"west":-66.8074}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8065, 10.4882), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'cc011ae9-bbfc-47e9-a63d-15db624b4df8', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'la-urbina' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-petare' AND s.slug = 'la-urbina' AND b.code = 'LU-C01' LIMIT 1),
  'la-urbina', 'Punto Central La Urbina (LU-C01)', 'LANDMARK', 'Frente a Calle Principal de La Urbina, Caracas',
  10.4882, -66.8065, ST_SetSRID(ST_MakePoint(-66.8065, 10.4882), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ef34b211-8901-4b7b-aac6-3d1bf676bf41',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'la-urbina' LIMIT 1),
  'zone-petare', 'LU-C02', 'Corredor Comercial Norte La Urbina',
  10.4898, -66.8053, 100, '{"north":10.4907,"south":10.4889,"east":-66.8044,"west":-66.8062}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8053, 10.4898), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'abc12b3e-d0fb-4b51-adf6-438080518d77', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'la-urbina' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-petare' AND s.slug = 'la-urbina' AND b.code = 'LU-C02' LIMIT 1),
  'la-urbina', 'Esquina Comercial Norte La Urbina (LU-C02)', 'LANDMARK', 'A 200m al norte de Calle Principal de La Urbina',
  10.4898, -66.8053, ST_SetSRID(ST_MakePoint(-66.8053, 10.4898), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-petare-los-dos-caminos', 'zone-petare', 'los-dos-caminos', 'Los Dos Caminos / Millennium',
  'Dos Caminos', 10.4945, -66.8318, '{"north":10.501,"south":10.488,"east":-66.8253,"west":-66.8383}'::jsonb,
  ST_MakeEnvelope(-66.8383, 10.488, -66.8253, 10.501, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4173a326-3a24-4c09-a930-fd5eea4f3229', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'los-dos-caminos' LIMIT 1),
  NULL, 'los-dos-caminos', 'Millennium Mall', 'MALL', 'Av. Rómulo Gallegos, Los Dos Caminos',
  10.4945, -66.8318, ST_SetSRID(ST_MakePoint(-66.8318, 10.4945), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'e8ab2b69-2770-4b51-a3d2-5e50a9e86d8c',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'los-dos-caminos' LIMIT 1),
  'zone-petare', 'LDC-C01', 'Casco Central / Eje Principal Dos Caminos',
  10.4945, -66.8318, 100, '{"north":10.4954,"south":10.4936,"east":-66.8309,"west":-66.8327}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8318, 10.4945), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'cf7a4d69-7ca7-4c99-a14a-99afa5880a11', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'los-dos-caminos' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-petare' AND s.slug = 'los-dos-caminos' AND b.code = 'LDC-C01' LIMIT 1),
  'los-dos-caminos', 'Punto Central Los Dos Caminos / Millennium (LDC-C01)', 'LANDMARK', 'Frente a Millennium Mall, Caracas',
  10.4945, -66.8318, ST_SetSRID(ST_MakePoint(-66.8318, 10.4945), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '3617975a-c929-4b1f-a2ff-1ba9b739d1a2',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'los-dos-caminos' LIMIT 1),
  'zone-petare', 'LDC-C02', 'Corredor Comercial Norte Dos Caminos',
  10.4961, -66.8306, 100, '{"north":10.497,"south":10.4952,"east":-66.8297,"west":-66.8315}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8306, 10.4961), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '35d1f2b2-1927-41b4-ac42-7da6a20020b9', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'los-dos-caminos' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-petare' AND s.slug = 'los-dos-caminos' AND b.code = 'LDC-C02' LIMIT 1),
  'los-dos-caminos', 'Esquina Comercial Norte Los Dos Caminos / Millennium (LDC-C02)', 'LANDMARK', 'A 200m al norte de Millennium Mall',
  10.4961, -66.8306, ST_SetSRID(ST_MakePoint(-66.8306, 10.4961), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-petare-boleita-cortijos', 'zone-petare', 'boleita-cortijos', 'Boleíta / Los Cortijos',
  'Boleíta', 10.4918, -66.8215, '{"north":10.4983,"south":10.4853,"east":-66.815,"west":-66.828}'::jsonb,
  ST_MakeEnvelope(-66.828, 10.4853, -66.815, 10.4983, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0e9ba661-8093-4db1-a507-5043a446fcb0', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'boleita-cortijos' LIMIT 1),
  NULL, 'boleita-cortijos', 'Boleíta Center / Metro Los Cortijos', 'MALL', 'Av. Principal de Boleíta Norte',
  10.4918, -66.8215, ST_SetSRID(ST_MakePoint(-66.8215, 10.4918), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '479e958f-c68e-44df-a544-e7912125fee1',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'boleita-cortijos' LIMIT 1),
  'zone-petare', 'BC-C01', 'Casco Central / Eje Principal Boleíta',
  10.4918, -66.8215, 100, '{"north":10.4927,"south":10.4909,"east":-66.8206,"west":-66.8224}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8215, 10.4918), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '3b6126c9-da83-4dfb-a2e8-1c16a31f2b50', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'boleita-cortijos' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-petare' AND s.slug = 'boleita-cortijos' AND b.code = 'BC-C01' LIMIT 1),
  'boleita-cortijos', 'Punto Central Boleíta / Los Cortijos (BC-C01)', 'LANDMARK', 'Frente a Boleíta Center / Metro Los Cortijos, Caracas',
  10.4918, -66.8215, ST_SetSRID(ST_MakePoint(-66.8215, 10.4918), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '2d137aa9-24ac-48ec-a120-b52bb0a2fb99',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'boleita-cortijos' LIMIT 1),
  'zone-petare', 'BC-C02', 'Corredor Comercial Norte Boleíta',
  10.4934, -66.8203, 100, '{"north":10.4943,"south":10.4925,"east":-66.8194,"west":-66.8212}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8203, 10.4934), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '56c91893-b832-4a2e-a417-25e629e90e82', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'boleita-cortijos' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-petare' AND s.slug = 'boleita-cortijos' AND b.code = 'BC-C02' LIMIT 1),
  'boleita-cortijos', 'Esquina Comercial Norte Boleíta / Los Cortijos (BC-C02)', 'LANDMARK', 'A 200m al norte de Boleíta Center / Metro Los Cortijos',
  10.4934, -66.8203, ST_SetSRID(ST_MakePoint(-66.8203, 10.4934), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-baruta', 'state-miranda', 'baruta', 'enbaruta.esmasbarato.com', '{}'::text[],
  'enBaruta', 'Baruta', 'Caracas', 'Miranda',
  NULL, '+100', 'active', TRUE,
  '[{"id":"las-mercedes","label":"Las Mercedes","shortLabel":"Las Mercedes"},{"id":"la-trinidad","label":"La Trinidad / Casco Baruta","shortLabel":"La Trinidad"},{"id":"prados-concresa","label":"Prados del Este / Concresa","shortLabel":"Concresa"}]'::jsonb, 10.454, -66.866, '{"north":10.489,"south":10.419,"east":-66.831,"west":-66.901}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-baruta-las-mercedes', 'zone-baruta', 'las-mercedes', 'Las Mercedes',
  'Las Mercedes', 10.4805, -66.8608, '{"north":10.487,"south":10.474,"east":-66.8543,"west":-66.8673}'::jsonb,
  ST_MakeEnvelope(-66.8673, 10.474, -66.8543, 10.487, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '6401f083-208a-4fd3-a8f1-932626a0562b', 'zone-baruta',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'las-mercedes' LIMIT 1),
  NULL, 'las-mercedes', 'Paseo El Hatillo / Tolón Fashion Mall', 'MALL', 'Av. Principal de Las Mercedes',
  10.4805, -66.8608, ST_SetSRID(ST_MakePoint(-66.8608, 10.4805), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '7a8b02f9-7943-4581-a0bf-adf35ad2eb78',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'las-mercedes' LIMIT 1),
  'zone-baruta', 'LM-C01', 'Casco Central / Eje Principal Las Mercedes',
  10.4805, -66.8608, 100, '{"north":10.4814,"south":10.4796,"east":-66.8599,"west":-66.8617}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8608, 10.4805), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ac8eabc6-987f-491d-afb0-4d86dcd57b48', 'zone-baruta',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'las-mercedes' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-baruta' AND s.slug = 'las-mercedes' AND b.code = 'LM-C01' LIMIT 1),
  'las-mercedes', 'Punto Central Las Mercedes (LM-C01)', 'LANDMARK', 'Frente a Paseo El Hatillo / Tolón Fashion Mall, Caracas',
  10.4805, -66.8608, ST_SetSRID(ST_MakePoint(-66.8608, 10.4805), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ec50460a-4fb4-4b79-ac11-efa4e5666af7',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'las-mercedes' LIMIT 1),
  'zone-baruta', 'LM-C02', 'Corredor Comercial Norte Las Mercedes',
  10.4821, -66.8596, 100, '{"north":10.483,"south":10.4812,"east":-66.8587,"west":-66.8605}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8596, 10.4821), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0feb5ca7-64cf-4242-a424-adf8ae392b8a', 'zone-baruta',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'las-mercedes' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-baruta' AND s.slug = 'las-mercedes' AND b.code = 'LM-C02' LIMIT 1),
  'las-mercedes', 'Esquina Comercial Norte Las Mercedes (LM-C02)', 'LANDMARK', 'A 200m al norte de Paseo El Hatillo / Tolón Fashion Mall',
  10.4821, -66.8596, ST_SetSRID(ST_MakePoint(-66.8596, 10.4821), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-baruta-la-trinidad', 'zone-baruta', 'la-trinidad', 'La Trinidad / Casco Baruta',
  'La Trinidad', 10.4328, -66.8752, '{"north":10.4393,"south":10.4263,"east":-66.8687,"west":-66.8817}'::jsonb,
  ST_MakeEnvelope(-66.8817, 10.4263, -66.8687, 10.4393, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ff806d6f-4fa3-433f-ae9d-835760249bd2', 'zone-baruta',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'la-trinidad' LIMIT 1),
  NULL, 'la-trinidad', 'Zona Comercial La Trinidad', 'LANDMARK', 'Av. González Rincones, La Trinidad',
  10.4328, -66.8752, ST_SetSRID(ST_MakePoint(-66.8752, 10.4328), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ecc0803c-062d-47da-add9-a128fcc4457b',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'la-trinidad' LIMIT 1),
  'zone-baruta', 'LT-C01', 'Casco Central / Eje Principal La Trinidad',
  10.4328, -66.8752, 100, '{"north":10.4337,"south":10.4319,"east":-66.8743,"west":-66.8761}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8752, 10.4328), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '648b91a0-36d0-450f-a7ae-05b591c861a0', 'zone-baruta',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'la-trinidad' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-baruta' AND s.slug = 'la-trinidad' AND b.code = 'LT-C01' LIMIT 1),
  'la-trinidad', 'Punto Central La Trinidad / Casco Baruta (LT-C01)', 'LANDMARK', 'Frente a Zona Comercial La Trinidad, Caracas',
  10.4328, -66.8752, ST_SetSRID(ST_MakePoint(-66.8752, 10.4328), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '5046710b-38f4-4ea5-ac40-76ce1c32b0e6',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'la-trinidad' LIMIT 1),
  'zone-baruta', 'LT-C02', 'Corredor Comercial Norte La Trinidad',
  10.4344, -66.874, 100, '{"north":10.4353,"south":10.4335,"east":-66.8731,"west":-66.8749}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.874, 10.4344), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '22395c0f-c286-404d-abc5-764fb10ff2f4', 'zone-baruta',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'la-trinidad' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-baruta' AND s.slug = 'la-trinidad' AND b.code = 'LT-C02' LIMIT 1),
  'la-trinidad', 'Esquina Comercial Norte La Trinidad / Casco Baruta (LT-C02)', 'LANDMARK', 'A 200m al norte de Zona Comercial La Trinidad',
  10.4344, -66.874, ST_SetSRID(ST_MakePoint(-66.874, 10.4344), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-baruta-prados-concresa', 'zone-baruta', 'prados-concresa', 'Prados del Este / Concresa',
  'Concresa', 10.4525, -66.872, '{"north":10.459,"south":10.446,"east":-66.8655,"west":-66.8785}'::jsonb,
  ST_MakeEnvelope(-66.8785, 10.446, -66.8655, 10.459, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '25f7721d-f92a-4cbd-a6df-5c48820b1ce5', 'zone-baruta',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'prados-concresa' LIMIT 1),
  NULL, 'prados-concresa', 'Centro Comercial Concresa', 'MALL', 'Av. Río Caura, Prados del Este',
  10.4525, -66.872, ST_SetSRID(ST_MakePoint(-66.872, 10.4525), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '13d95e60-4c8b-41c0-ac29-f478e37d0d18',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'prados-concresa' LIMIT 1),
  'zone-baruta', 'PC-C01', 'Casco Central / Eje Principal Concresa',
  10.4525, -66.872, 100, '{"north":10.4534,"south":10.4516,"east":-66.8711,"west":-66.8729}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.872, 10.4525), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'a3833941-3d52-4e81-ab9f-e7463ccc7e74', 'zone-baruta',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'prados-concresa' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-baruta' AND s.slug = 'prados-concresa' AND b.code = 'PC-C01' LIMIT 1),
  'prados-concresa', 'Punto Central Prados del Este / Concresa (PC-C01)', 'LANDMARK', 'Frente a Centro Comercial Concresa, Caracas',
  10.4525, -66.872, ST_SetSRID(ST_MakePoint(-66.872, 10.4525), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '7b2bc95c-2427-4d81-a267-2db6303b9df0',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'prados-concresa' LIMIT 1),
  'zone-baruta', 'PC-C02', 'Corredor Comercial Norte Concresa',
  10.4541, -66.8708, 100, '{"north":10.455,"south":10.4532,"east":-66.8699,"west":-66.8717}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8708, 10.4541), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '07510aa3-4728-4ca0-a650-26165abe00fc', 'zone-baruta',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-baruta' AND slug = 'prados-concresa' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-baruta' AND s.slug = 'prados-concresa' AND b.code = 'PC-C02' LIMIT 1),
  'prados-concresa', 'Esquina Comercial Norte Prados del Este / Concresa (PC-C02)', 'LANDMARK', 'A 200m al norte de Centro Comercial Concresa',
  10.4541, -66.8708, ST_SetSRID(ST_MakePoint(-66.8708, 10.4541), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-los-teques', 'state-miranda', 'los-teques', 'enlosteques.esmasbarato.com', '{}'::text[],
  'enLosTeques', 'Altos Mirandinos', 'Los Teques', 'Miranda',
  NULL, '+100', 'active', TRUE,
  '[{"id":"centro-los-teques","label":"Av. Bermúdez / Centro Los Teques","shortLabel":"Centro LTQ"},{"id":"san-antonio-altos","label":"San Antonio de los Altos","shortLabel":"San Antonio"},{"id":"carrizal","label":"Carrizal / La Cascada","shortLabel":"La Cascada"}]'::jsonb, 10.3445, -67.0432, '{"north":10.3795,"south":10.3095,"east":-67.0082,"west":-67.0782}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-los-teques-centro-los-teques', 'zone-los-teques', 'centro-los-teques', 'Av. Bermúdez / Centro Los Teques',
  'Centro LTQ', 10.3452, -67.0428, '{"north":10.3517,"south":10.3387,"east":-67.0363,"west":-67.0493}'::jsonb,
  ST_MakeEnvelope(-67.0493, 10.3387, -67.0363, 10.3517, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'bc0e49df-9f44-40ad-a743-a4af5291fe4f', 'zone-los-teques',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'centro-los-teques' LIMIT 1),
  NULL, 'centro-los-teques', 'Estación Metro Guaicaipuro / Av. Bermúdez', 'METRO', 'Av. Bermúdez, Los Teques',
  10.3452, -67.0428, ST_SetSRID(ST_MakePoint(-67.0428, 10.3452), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '26f05b86-66ae-4b54-a472-8fe4f38b6f4c',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'centro-los-teques' LIMIT 1),
  'zone-los-teques', 'CLT-C01', 'Casco Central / Eje Principal Centro LTQ',
  10.3452, -67.0428, 100, '{"north":10.3461,"south":10.3443,"east":-67.0419,"west":-67.0437}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.0428, 10.3452), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5d90df18-02e3-4a2b-a346-838e59319261', 'zone-los-teques',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'centro-los-teques' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-los-teques' AND s.slug = 'centro-los-teques' AND b.code = 'CLT-C01' LIMIT 1),
  'centro-los-teques', 'Punto Central Av. Bermúdez / Centro Los Teques (CLT-C01)', 'LANDMARK', 'Frente a Estación Metro Guaicaipuro / Av. Bermúdez, Los Teques',
  10.3452, -67.0428, ST_SetSRID(ST_MakePoint(-67.0428, 10.3452), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ca95b7cb-6891-41a2-a563-77f7dc7b9689',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'centro-los-teques' LIMIT 1),
  'zone-los-teques', 'CLT-C02', 'Corredor Comercial Norte Centro LTQ',
  10.3468, -67.0416, 100, '{"north":10.3477,"south":10.3459,"east":-67.0407,"west":-67.0425}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.0416, 10.3468), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0dde94c0-a66d-4c05-a152-b77a0d04fed1', 'zone-los-teques',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'centro-los-teques' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-los-teques' AND s.slug = 'centro-los-teques' AND b.code = 'CLT-C02' LIMIT 1),
  'centro-los-teques', 'Esquina Comercial Norte Av. Bermúdez / Centro Los Teques (CLT-C02)', 'LANDMARK', 'A 200m al norte de Estación Metro Guaicaipuro / Av. Bermúdez',
  10.3468, -67.0416, ST_SetSRID(ST_MakePoint(-67.0416, 10.3468), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-los-teques-san-antonio-altos', 'zone-los-teques', 'san-antonio-altos', 'San Antonio de los Altos',
  'San Antonio', 10.3742, -66.9518, '{"north":10.3807,"south":10.3677,"east":-66.9453,"west":-66.9583}'::jsonb,
  ST_MakeEnvelope(-66.9583, 10.3677, -66.9453, 10.3807, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1a57e41f-42a8-45e5-a576-360c44f5489e', 'zone-los-teques',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'san-antonio-altos' LIMIT 1),
  NULL, 'san-antonio-altos', 'C.C. La Casona / Galerías Las Américas', 'MALL', 'Carretera Panamericana Km 15, San Antonio',
  10.3742, -66.9518, ST_SetSRID(ST_MakePoint(-66.9518, 10.3742), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'f76184f5-2bec-45fd-a2bf-a9c35370539e',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'san-antonio-altos' LIMIT 1),
  'zone-los-teques', 'SAA-C01', 'Casco Central / Eje Principal San Antonio',
  10.3742, -66.9518, 100, '{"north":10.3751,"south":10.3733,"east":-66.9509,"west":-66.9527}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9518, 10.3742), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8c10c295-0739-45a4-a402-5186c40c9803', 'zone-los-teques',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'san-antonio-altos' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-los-teques' AND s.slug = 'san-antonio-altos' AND b.code = 'SAA-C01' LIMIT 1),
  'san-antonio-altos', 'Punto Central San Antonio de los Altos (SAA-C01)', 'LANDMARK', 'Frente a C.C. La Casona / Galerías Las Américas, Los Teques',
  10.3742, -66.9518, ST_SetSRID(ST_MakePoint(-66.9518, 10.3742), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '17163fe0-fb9d-4d05-a402-1c3a1be154e5',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'san-antonio-altos' LIMIT 1),
  'zone-los-teques', 'SAA-C02', 'Corredor Comercial Norte San Antonio',
  10.3758, -66.9506, 100, '{"north":10.3767,"south":10.3749,"east":-66.9497,"west":-66.9515}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9506, 10.3758), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8d666081-8c88-4470-aa94-916bcc2967b2', 'zone-los-teques',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'san-antonio-altos' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-los-teques' AND s.slug = 'san-antonio-altos' AND b.code = 'SAA-C02' LIMIT 1),
  'san-antonio-altos', 'Esquina Comercial Norte San Antonio de los Altos (SAA-C02)', 'LANDMARK', 'A 200m al norte de C.C. La Casona / Galerías Las Américas',
  10.3758, -66.9506, ST_SetSRID(ST_MakePoint(-66.9506, 10.3758), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-los-teques-carrizal', 'zone-los-teques', 'carrizal', 'Carrizal / La Cascada',
  'La Cascada', 10.3568, -66.9885, '{"north":10.3633,"south":10.3503,"east":-66.982,"west":-66.995}'::jsonb,
  ST_MakeEnvelope(-66.995, 10.3503, -66.982, 10.3633, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '19980f47-2f02-42a4-aa4b-042c5636b7d8', 'zone-los-teques',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'carrizal' LIMIT 1),
  NULL, 'carrizal', 'Centro Comercial La Cascada', 'MALL', 'Carretera Panamericana Km 21, Carrizal',
  10.3568, -66.9885, ST_SetSRID(ST_MakePoint(-66.9885, 10.3568), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'eccd6c9e-a2df-4981-acdc-c9cc645232de',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'carrizal' LIMIT 1),
  'zone-los-teques', 'CAR-C01', 'Casco Central / Eje Principal La Cascada',
  10.3568, -66.9885, 100, '{"north":10.3577,"south":10.3559,"east":-66.9876,"west":-66.9894}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9885, 10.3568), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'b3ebbddf-7d3e-4f8f-ac77-b41f939bcf4c', 'zone-los-teques',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'carrizal' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-los-teques' AND s.slug = 'carrizal' AND b.code = 'CAR-C01' LIMIT 1),
  'carrizal', 'Punto Central Carrizal / La Cascada (CAR-C01)', 'LANDMARK', 'Frente a Centro Comercial La Cascada, Los Teques',
  10.3568, -66.9885, ST_SetSRID(ST_MakePoint(-66.9885, 10.3568), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'df678ab9-ed5d-4aeb-aba0-d3fc4e62f648',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'carrizal' LIMIT 1),
  'zone-los-teques', 'CAR-C02', 'Corredor Comercial Norte La Cascada',
  10.3584, -66.9873, 100, '{"north":10.3593,"south":10.3575,"east":-66.9864,"west":-66.9882}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9873, 10.3584), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '2f535d3c-e934-47ec-a6da-2e9889367709', 'zone-los-teques',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-los-teques' AND slug = 'carrizal' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-los-teques' AND s.slug = 'carrizal' AND b.code = 'CAR-C02' LIMIT 1),
  'carrizal', 'Esquina Comercial Norte Carrizal / La Cascada (CAR-C02)', 'LANDMARK', 'A 200m al norte de Centro Comercial La Cascada',
  10.3584, -66.9873, ST_SetSRID(ST_MakePoint(-66.9873, 10.3584), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-guarenas-guatire', 'state-miranda', 'guarenas-guatire', 'enguarenas.esmasbarato.com', '{}'::text[],
  'enGuarenas', 'Guarenas-Guatire', 'Guarenas / Guatire', 'Miranda',
  NULL, '+100', 'active', TRUE,
  '[{"id":"intercomunal-guarenas","label":"Av. Intercomunal / Nueva Casarapa","shortLabel":"Guarenas"},{"id":"buenaventura-guatire","label":"Castillejo / Buenaventura Guatire","shortLabel":"Guatire"}]'::jsonb, 10.4702, -66.582, '{"north":10.5052,"south":10.4352,"east":-66.547,"west":-66.617}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-guarenas-guatire-intercomunal-guarenas', 'zone-guarenas-guatire', 'intercomunal-guarenas', 'Av. Intercomunal / Nueva Casarapa',
  'Guarenas', 10.4718, -66.6085, '{"north":10.4783,"south":10.4653,"east":-66.602,"west":-66.615}'::jsonb,
  ST_MakeEnvelope(-66.615, 10.4653, -66.602, 10.4783, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4f2e7b19-9468-4274-ab46-df5aab23ce16', 'zone-guarenas-guatire',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guarenas-guatire' AND slug = 'intercomunal-guarenas' LIMIT 1),
  NULL, 'intercomunal-guarenas', 'C.C. Miranda / Makro Guarenas', 'MALL', 'Av. Intercomunal Guarenas-Guatire',
  10.4718, -66.6085, ST_SetSRID(ST_MakePoint(-66.6085, 10.4718), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '2aafa4a0-d166-4e74-a00a-ec177ecf62ee',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guarenas-guatire' AND slug = 'intercomunal-guarenas' LIMIT 1),
  'zone-guarenas-guatire', 'IG-C01', 'Casco Central / Eje Principal Guarenas',
  10.4718, -66.6085, 100, '{"north":10.4727,"south":10.4709,"east":-66.6076,"west":-66.6094}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.6085, 10.4718), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '04b41a48-c920-4e78-a27b-c1c0253570e4', 'zone-guarenas-guatire',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guarenas-guatire' AND slug = 'intercomunal-guarenas' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-guarenas-guatire' AND s.slug = 'intercomunal-guarenas' AND b.code = 'IG-C01' LIMIT 1),
  'intercomunal-guarenas', 'Punto Central Av. Intercomunal / Nueva Casarapa (IG-C01)', 'LANDMARK', 'Frente a C.C. Miranda / Makro Guarenas, Guarenas / Guatire',
  10.4718, -66.6085, ST_SetSRID(ST_MakePoint(-66.6085, 10.4718), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'aa58bdbc-f627-45f1-a11e-e19a104e92a5',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guarenas-guatire' AND slug = 'intercomunal-guarenas' LIMIT 1),
  'zone-guarenas-guatire', 'IG-C02', 'Corredor Comercial Norte Guarenas',
  10.4734, -66.6073, 100, '{"north":10.4743,"south":10.4725,"east":-66.6064,"west":-66.6082}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.6073, 10.4734), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c04588af-ab41-43d7-a948-8a49eeb412ac', 'zone-guarenas-guatire',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guarenas-guatire' AND slug = 'intercomunal-guarenas' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-guarenas-guatire' AND s.slug = 'intercomunal-guarenas' AND b.code = 'IG-C02' LIMIT 1),
  'intercomunal-guarenas', 'Esquina Comercial Norte Av. Intercomunal / Nueva Casarapa (IG-C02)', 'LANDMARK', 'A 200m al norte de C.C. Miranda / Makro Guarenas',
  10.4734, -66.6073, ST_SetSRID(ST_MakePoint(-66.6073, 10.4734), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-guarenas-guatire-buenaventura-guatire', 'zone-guarenas-guatire', 'buenaventura-guatire', 'Castillejo / Buenaventura Guatire',
  'Guatire', 10.4712, -66.554, '{"north":10.4777,"south":10.4647,"east":-66.5475,"west":-66.5605}'::jsonb,
  ST_MakeEnvelope(-66.5605, 10.4647, -66.5475, 10.4777, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c454f224-75ec-47b2-a17a-01eee54125ee', 'zone-guarenas-guatire',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guarenas-guatire' AND slug = 'buenaventura-guatire' LIMIT 1),
  NULL, 'buenaventura-guatire', 'C.C. Buenaventura Vista Place', 'MALL', 'Av. Intercomunal Guarenas-Guatire, Guatire',
  10.4712, -66.554, ST_SetSRID(ST_MakePoint(-66.554, 10.4712), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '099a1dcc-4d7e-48c9-a932-5baa84cce4b0',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guarenas-guatire' AND slug = 'buenaventura-guatire' LIMIT 1),
  'zone-guarenas-guatire', 'BG-C01', 'Casco Central / Eje Principal Guatire',
  10.4712, -66.554, 100, '{"north":10.4721,"south":10.4703,"east":-66.5531,"west":-66.5549}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.554, 10.4712), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'af2b3d2b-a8d3-45e2-a75d-378ea7892760', 'zone-guarenas-guatire',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guarenas-guatire' AND slug = 'buenaventura-guatire' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-guarenas-guatire' AND s.slug = 'buenaventura-guatire' AND b.code = 'BG-C01' LIMIT 1),
  'buenaventura-guatire', 'Punto Central Castillejo / Buenaventura Guatire (BG-C01)', 'LANDMARK', 'Frente a C.C. Buenaventura Vista Place, Guarenas / Guatire',
  10.4712, -66.554, ST_SetSRID(ST_MakePoint(-66.554, 10.4712), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'f995fc56-5f24-4f72-aed2-b260fb0ffbd4',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guarenas-guatire' AND slug = 'buenaventura-guatire' LIMIT 1),
  'zone-guarenas-guatire', 'BG-C02', 'Corredor Comercial Norte Guatire',
  10.4728, -66.5528, 100, '{"north":10.4737,"south":10.4719,"east":-66.5519,"west":-66.5537}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.5528, 10.4728), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '67e9e602-9b04-4d7e-a968-985315738abe', 'zone-guarenas-guatire',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guarenas-guatire' AND slug = 'buenaventura-guatire' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-guarenas-guatire' AND s.slug = 'buenaventura-guatire' AND b.code = 'BG-C02' LIMIT 1),
  'buenaventura-guatire', 'Esquina Comercial Norte Castillejo / Buenaventura Guatire (BG-C02)', 'LANDMARK', 'A 200m al norte de C.C. Buenaventura Vista Place',
  10.4728, -66.5528, ST_SetSRID(ST_MakePoint(-66.5528, 10.4728), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-charallave', 'state-miranda', 'charallave', 'encharallave.esmasbarato.com', '{}'::text[],
  'enCharallave', 'Valles del Tuy', 'Charallave', 'Miranda',
  NULL, '+100', 'pending', TRUE,
  '[{"id":"centro-charallave","label":"Av. Bolívar de Charallave","shortLabel":"Charallave"},{"id":"cua-ocumare","label":"Cúa / Ocumare del Tuy","shortLabel":"Cúa"}]'::jsonb, 10.2425, -66.8572, '{"north":10.2775,"south":10.2075,"east":-66.8222,"west":-66.8922}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-charallave-centro-charallave', 'zone-charallave', 'centro-charallave', 'Av. Bolívar de Charallave',
  'Charallave', 10.2432, -66.8568, '{"north":10.2497,"south":10.2367,"east":-66.8503,"west":-66.8633}'::jsonb,
  ST_MakeEnvelope(-66.8633, 10.2367, -66.8503, 10.2497, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c0a7a536-60b9-4c91-a786-b2e74b314b83', 'zone-charallave',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-charallave' AND slug = 'centro-charallave' LIMIT 1),
  NULL, 'centro-charallave', 'Estación Ferrocarril Charallave Norte', 'METRO', 'Av. Tosta García / Av. Bolívar, Charallave',
  10.2432, -66.8568, ST_SetSRID(ST_MakePoint(-66.8568, 10.2432), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'c01e90f0-b2cb-43ce-a53c-88164291a8a5',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-charallave' AND slug = 'centro-charallave' LIMIT 1),
  'zone-charallave', 'CC-C01', 'Casco Central / Eje Principal Charallave',
  10.2432, -66.8568, 100, '{"north":10.2441,"south":10.2423,"east":-66.8559,"west":-66.8577}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8568, 10.2432), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f963ab1c-2980-444d-a575-c7552882ad84', 'zone-charallave',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-charallave' AND slug = 'centro-charallave' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-charallave' AND s.slug = 'centro-charallave' AND b.code = 'CC-C01' LIMIT 1),
  'centro-charallave', 'Punto Central Av. Bolívar de Charallave (CC-C01)', 'LANDMARK', 'Frente a Estación Ferrocarril Charallave Norte, Charallave',
  10.2432, -66.8568, ST_SetSRID(ST_MakePoint(-66.8568, 10.2432), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '1d6b0c22-b073-4770-a1ff-21c5ae2a869e',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-charallave' AND slug = 'centro-charallave' LIMIT 1),
  'zone-charallave', 'CC-C02', 'Corredor Comercial Norte Charallave',
  10.2448, -66.8556, 100, '{"north":10.2457,"south":10.2439,"east":-66.8547,"west":-66.8565}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8556, 10.2448), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ad7f9b52-e25e-4bb3-a8ce-836aa80956a8', 'zone-charallave',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-charallave' AND slug = 'centro-charallave' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-charallave' AND s.slug = 'centro-charallave' AND b.code = 'CC-C02' LIMIT 1),
  'centro-charallave', 'Esquina Comercial Norte Av. Bolívar de Charallave (CC-C02)', 'LANDMARK', 'A 200m al norte de Estación Ferrocarril Charallave Norte',
  10.2448, -66.8556, ST_SetSRID(ST_MakePoint(-66.8556, 10.2448), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-charallave-cua-ocumare', 'zone-charallave', 'cua-ocumare', 'Cúa / Ocumare del Tuy',
  'Cúa', 10.1585, -66.8858, '{"north":10.165,"south":10.152,"east":-66.8793,"west":-66.8923}'::jsonb,
  ST_MakeEnvelope(-66.8923, 10.152, -66.8793, 10.165, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '67c006d0-2ce2-4d90-ae96-77b88e1ce87c', 'zone-charallave',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-charallave' AND slug = 'cua-ocumare' LIMIT 1),
  NULL, 'cua-ocumare', 'Estación Ferrocarril Ezequiel Zamora Cúa', 'METRO', 'Centro de Cúa, Valles del Tuy',
  10.1585, -66.8858, ST_SetSRID(ST_MakePoint(-66.8858, 10.1585), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '065b41eb-f834-419e-a3ec-a51e3204a4e6',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-charallave' AND slug = 'cua-ocumare' LIMIT 1),
  'zone-charallave', 'CO-C01', 'Casco Central / Eje Principal Cúa',
  10.1585, -66.8858, 100, '{"north":10.1594,"south":10.1576,"east":-66.8849,"west":-66.8867}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8858, 10.1585), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'dc37bd28-bcb1-4cf9-a4a6-5b4288872aa6', 'zone-charallave',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-charallave' AND slug = 'cua-ocumare' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-charallave' AND s.slug = 'cua-ocumare' AND b.code = 'CO-C01' LIMIT 1),
  'cua-ocumare', 'Punto Central Cúa / Ocumare del Tuy (CO-C01)', 'LANDMARK', 'Frente a Estación Ferrocarril Ezequiel Zamora Cúa, Charallave',
  10.1585, -66.8858, ST_SetSRID(ST_MakePoint(-66.8858, 10.1585), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'a43ed00a-9288-45e6-a1de-2035717a3b8d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-charallave' AND slug = 'cua-ocumare' LIMIT 1),
  'zone-charallave', 'CO-C02', 'Corredor Comercial Norte Cúa',
  10.1601, -66.8846, 100, '{"north":10.161,"south":10.1592,"east":-66.8837,"west":-66.8855}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8846, 10.1601), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '421bf644-607e-4406-a7bc-731ab277d0b7', 'zone-charallave',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-charallave' AND slug = 'cua-ocumare' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-charallave' AND s.slug = 'cua-ocumare' AND b.code = 'CO-C02' LIMIT 1),
  'cua-ocumare', 'Esquina Comercial Norte Cúa / Ocumare del Tuy (CO-C02)', 'LANDMARK', 'A 200m al norte de Estación Ferrocarril Ezequiel Zamora Cúa',
  10.1601, -66.8846, ST_SetSRID(ST_MakePoint(-66.8846, 10.1601), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-la-guaira', 'la-guaira', 'La Guaira', 'La Guaira',
  'enlaguaira.esmasbarato.com', ARRAY['enlaguaira.dpana.com.ve']::text[], 'active',
  10.599, -66.933, 30
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-maiquetia', 'state-la-guaira', 'maiquetia', 'enmaiquetia.esmasbarato.com', ARRAY['enmaiquetia.dpana.com.ve']::text[],
  'enMaiquetia', 'Maiquetía', 'La Guaira', 'La Guaira',
  '/brand/enmaiquetia-light.svg', '+100', 'active', TRUE,
  '[{"id":"maiquetia-centro","label":"Calle Los Baños / Plaza El Cónsul","shortLabel":"El Cónsul"},{"id":"casco-la-guaira","label":"Casco Histórico La Guaira / Cinta Costera","shortLabel":"La Guaira"}]'::jsonb, 10.599, -66.953, '{"north":10.634,"south":10.564,"east":-66.918,"west":-66.988}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maiquetia-maiquetia-centro', 'zone-maiquetia', 'maiquetia-centro', 'Calle Los Baños / Plaza El Cónsul',
  'El Cónsul', 10.5968, -66.9542, '{"north":10.6033,"south":10.5903,"east":-66.9477,"west":-66.9607}'::jsonb,
  ST_MakeEnvelope(-66.9607, 10.5903, -66.9477, 10.6033, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4ec94752-ebe2-4381-a24a-cddb82b0f860', 'zone-maiquetia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maiquetia' AND slug = 'maiquetia-centro' LIMIT 1),
  NULL, 'maiquetia-centro', 'Plaza El Cónsul de Maiquetía', 'PLAZA', 'Av. Soublette con Calle Los Baños, Maiquetía',
  10.5968, -66.9542, ST_SetSRID(ST_MakePoint(-66.9542, 10.5968), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '5d6b7267-0cce-4fe6-ac28-56f507a2cedb',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maiquetia' AND slug = 'maiquetia-centro' LIMIT 1),
  'zone-maiquetia', 'MC-C01', 'Casco Central / Eje Principal El Cónsul',
  10.5968, -66.9542, 100, '{"north":10.5977,"south":10.5959,"east":-66.9533,"west":-66.9551}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9542, 10.5968), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e56ccad2-8bb0-4d81-a737-2d580e4c0fa7', 'zone-maiquetia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maiquetia' AND slug = 'maiquetia-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maiquetia' AND s.slug = 'maiquetia-centro' AND b.code = 'MC-C01' LIMIT 1),
  'maiquetia-centro', 'Punto Central Calle Los Baños / Plaza El Cónsul (MC-C01)', 'LANDMARK', 'Frente a Plaza El Cónsul de Maiquetía, La Guaira',
  10.5968, -66.9542, ST_SetSRID(ST_MakePoint(-66.9542, 10.5968), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '4a2f039a-d7a4-41a3-aea3-393d4ef86f57',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maiquetia' AND slug = 'maiquetia-centro' LIMIT 1),
  'zone-maiquetia', 'MC-C02', 'Corredor Comercial Norte El Cónsul',
  10.5984, -66.953, 100, '{"north":10.5993,"south":10.5975,"east":-66.9521,"west":-66.9539}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.953, 10.5984), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'd8485571-4dd1-4755-add6-17cd055610b0', 'zone-maiquetia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maiquetia' AND slug = 'maiquetia-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maiquetia' AND s.slug = 'maiquetia-centro' AND b.code = 'MC-C02' LIMIT 1),
  'maiquetia-centro', 'Esquina Comercial Norte Calle Los Baños / Plaza El Cónsul (MC-C02)', 'LANDMARK', 'A 200m al norte de Plaza El Cónsul de Maiquetía',
  10.5984, -66.953, ST_SetSRID(ST_MakePoint(-66.953, 10.5984), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maiquetia-casco-la-guaira', 'zone-maiquetia', 'casco-la-guaira', 'Casco Histórico La Guaira / Cinta Costera',
  'La Guaira', 10.6018, -66.9328, '{"north":10.6083,"south":10.5953,"east":-66.9263,"west":-66.9393}'::jsonb,
  ST_MakeEnvelope(-66.9393, 10.5953, -66.9263, 10.6083, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ddc5044c-0e3e-4031-a7a3-d23700186dd4', 'zone-maiquetia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maiquetia' AND slug = 'casco-la-guaira' LIMIT 1),
  NULL, 'casco-la-guaira', 'Cinta Costera / Terminal La Guaira', 'PLAZA', 'Av. Soublette, La Guaira',
  10.6018, -66.9328, ST_SetSRID(ST_MakePoint(-66.9328, 10.6018), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'd5ebe94f-eb45-48bc-aaf7-f42c3986eddc',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maiquetia' AND slug = 'casco-la-guaira' LIMIT 1),
  'zone-maiquetia', 'CLG-C01', 'Casco Central / Eje Principal La Guaira',
  10.6018, -66.9328, 100, '{"north":10.6027,"south":10.6009,"east":-66.9319,"west":-66.9337}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9328, 10.6018), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '25b5d041-4b1b-478b-a98f-3cf0ed98463a', 'zone-maiquetia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maiquetia' AND slug = 'casco-la-guaira' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maiquetia' AND s.slug = 'casco-la-guaira' AND b.code = 'CLG-C01' LIMIT 1),
  'casco-la-guaira', 'Punto Central Casco Histórico La Guaira / Cinta Costera (CLG-C01)', 'LANDMARK', 'Frente a Cinta Costera / Terminal La Guaira, La Guaira',
  10.6018, -66.9328, ST_SetSRID(ST_MakePoint(-66.9328, 10.6018), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'd9fc424a-4d8f-4f19-a661-9bb11b5b38c3',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maiquetia' AND slug = 'casco-la-guaira' LIMIT 1),
  'zone-maiquetia', 'CLG-C02', 'Corredor Comercial Norte La Guaira',
  10.6034, -66.9316, 100, '{"north":10.6043,"south":10.6025,"east":-66.9307,"west":-66.9325}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.9316, 10.6034), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9792651b-669b-4b60-a9f2-3759e184352c', 'zone-maiquetia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maiquetia' AND slug = 'casco-la-guaira' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maiquetia' AND s.slug = 'casco-la-guaira' AND b.code = 'CLG-C02' LIMIT 1),
  'casco-la-guaira', 'Esquina Comercial Norte Casco Histórico La Guaira / Cinta Costera (CLG-C02)', 'LANDMARK', 'A 200m al norte de Cinta Costera / Terminal La Guaira',
  10.6034, -66.9316, ST_SetSRID(ST_MakePoint(-66.9316, 10.6034), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-catia-la-mar', 'state-la-guaira', 'catia-la-mar', 'encatialamar.esmasbarato.com', '{}'::text[],
  'enCatiaLaMar', 'Catia La Mar', 'Catia La Mar', 'La Guaira',
  NULL, '+100', 'active', TRUE,
  '[{"id":"atlantida","label":"Av. Atlántida / La Lucha","shortLabel":"Atlántida"},{"id":"playa-grande","label":"Playa Grande / Urimare","shortLabel":"Playa Grande"}]'::jsonb, 10.6042, -67.0304, '{"north":10.6392,"south":10.5692,"east":-66.9954,"west":-67.0654}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-la-mar-atlantida', 'zone-catia-la-mar', 'atlantida', 'Av. Atlántida / La Lucha',
  'Atlántida', 10.6038, -67.0245, '{"north":10.6103,"south":10.5973,"east":-67.018,"west":-67.031}'::jsonb,
  ST_MakeEnvelope(-67.031, 10.5973, -67.018, 10.6103, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'dc93ffc6-0dcd-420b-a16e-86ba78477980', 'zone-catia-la-mar',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia-la-mar' AND slug = 'atlantida' LIMIT 1),
  NULL, 'atlantida', 'C.C. Costa del Sol / Av. Atlántida', 'MALL', 'Av. Atlántida, Catia La Mar',
  10.6038, -67.0245, ST_SetSRID(ST_MakePoint(-67.0245, 10.6038), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'cd230ec6-7c4f-45a4-a1ca-3f4d27dcc4f0',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia-la-mar' AND slug = 'atlantida' LIMIT 1),
  'zone-catia-la-mar', 'ATL-C01', 'Casco Central / Eje Principal Atlántida',
  10.6038, -67.0245, 100, '{"north":10.6047,"south":10.6029,"east":-67.0236,"west":-67.0254}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.0245, 10.6038), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'deb2a2f4-74e9-4527-a300-f54675b4b75a', 'zone-catia-la-mar',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia-la-mar' AND slug = 'atlantida' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia-la-mar' AND s.slug = 'atlantida' AND b.code = 'ATL-C01' LIMIT 1),
  'atlantida', 'Punto Central Av. Atlántida / La Lucha (ATL-C01)', 'LANDMARK', 'Frente a C.C. Costa del Sol / Av. Atlántida, Catia La Mar',
  10.6038, -67.0245, ST_SetSRID(ST_MakePoint(-67.0245, 10.6038), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '5113e1ba-a05b-4fb2-a66c-2184344003c4',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia-la-mar' AND slug = 'atlantida' LIMIT 1),
  'zone-catia-la-mar', 'ATL-C02', 'Corredor Comercial Norte Atlántida',
  10.6054, -67.0233, 100, '{"north":10.6063,"south":10.6045,"east":-67.0224,"west":-67.0242}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.0233, 10.6054), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f953e11f-b197-473d-a4ef-55676d7e1055', 'zone-catia-la-mar',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia-la-mar' AND slug = 'atlantida' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia-la-mar' AND s.slug = 'atlantida' AND b.code = 'ATL-C02' LIMIT 1),
  'atlantida', 'Esquina Comercial Norte Av. Atlántida / La Lucha (ATL-C02)', 'LANDMARK', 'A 200m al norte de C.C. Costa del Sol / Av. Atlántida',
  10.6054, -67.0233, ST_SetSRID(ST_MakePoint(-67.0233, 10.6054), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-catia-la-mar-playa-grande', 'zone-catia-la-mar', 'playa-grande', 'Playa Grande / Urimare',
  'Playa Grande', 10.6088, -67.0112, '{"north":10.6153,"south":10.6023,"east":-67.0047,"west":-67.0177}'::jsonb,
  ST_MakeEnvelope(-67.0177, 10.6023, -67.0047, 10.6153, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '54bb885e-fc7d-40d3-adeb-c287556e35cb', 'zone-catia-la-mar',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia-la-mar' AND slug = 'playa-grande' LIMIT 1),
  NULL, 'playa-grande', 'Bulevar de Playa Grande', 'PLAZA', 'Av. Principal de Playa Grande',
  10.6088, -67.0112, ST_SetSRID(ST_MakePoint(-67.0112, 10.6088), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'e2039032-cc58-43f1-a489-5ead2b128bd4',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia-la-mar' AND slug = 'playa-grande' LIMIT 1),
  'zone-catia-la-mar', 'PG-C01', 'Casco Central / Eje Principal Playa Grande',
  10.6088, -67.0112, 100, '{"north":10.6097,"south":10.6079,"east":-67.0103,"west":-67.0121}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.0112, 10.6088), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8befb71b-a0e6-41f7-aee8-1459535097ad', 'zone-catia-la-mar',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia-la-mar' AND slug = 'playa-grande' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia-la-mar' AND s.slug = 'playa-grande' AND b.code = 'PG-C01' LIMIT 1),
  'playa-grande', 'Punto Central Playa Grande / Urimare (PG-C01)', 'LANDMARK', 'Frente a Bulevar de Playa Grande, Catia La Mar',
  10.6088, -67.0112, ST_SetSRID(ST_MakePoint(-67.0112, 10.6088), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '5ca7e094-23ac-45e4-ade4-3fb82aa3078d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia-la-mar' AND slug = 'playa-grande' LIMIT 1),
  'zone-catia-la-mar', 'PG-C02', 'Corredor Comercial Norte Playa Grande',
  10.6104, -67.01, 100, '{"north":10.6113,"south":10.6095,"east":-67.0091,"west":-67.0109}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.01, 10.6104), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '671ff089-0f68-4c20-a994-64ca66c75a86', 'zone-catia-la-mar',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia-la-mar' AND slug = 'playa-grande' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-catia-la-mar' AND s.slug = 'playa-grande' AND b.code = 'PG-C02' LIMIT 1),
  'playa-grande', 'Esquina Comercial Norte Playa Grande / Urimare (PG-C02)', 'LANDMARK', 'A 200m al norte de Bulevar de Playa Grande',
  10.6104, -67.01, ST_SetSRID(ST_MakePoint(-67.01, 10.6104), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-caraballeda', 'state-la-guaira', 'caraballeda', 'encaraballeda.esmasbarato.com', '{}'::text[],
  'enCaraballeda', 'Caraballeda / Macuto', 'Caraballeda', 'La Guaira',
  NULL, '+100', 'pending', TRUE,
  '[{"id":"macuto-paseo","label":"Macuto / El Álamo","shortLabel":"Macuto"},{"id":"caribe-tanaguarena","label":"Caribe / Los Corales","shortLabel":"Caribe"}]'::jsonb, 10.6122, -66.8522, '{"north":10.6472,"south":10.5772,"east":-66.8172,"west":-66.8872}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-caraballeda-macuto-paseo', 'zone-caraballeda', 'macuto-paseo', 'Macuto / El Álamo',
  'Macuto', 10.6062, -66.8915, '{"north":10.6127,"south":10.5997,"east":-66.885,"west":-66.898}'::jsonb,
  ST_MakeEnvelope(-66.898, 10.5997, -66.885, 10.6127, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8add9a64-8a1e-449b-aeb9-f22b6c977e28', 'zone-caraballeda',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caraballeda' AND slug = 'macuto-paseo' LIMIT 1),
  NULL, 'macuto-paseo', 'Paseo de Macuto', 'PLAZA', 'Av. La Playa, Macuto',
  10.6062, -66.8915, ST_SetSRID(ST_MakePoint(-66.8915, 10.6062), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'dae5abf7-800d-42ad-a525-a856d00a68bb',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caraballeda' AND slug = 'macuto-paseo' LIMIT 1),
  'zone-caraballeda', 'MP-C01', 'Casco Central / Eje Principal Macuto',
  10.6062, -66.8915, 100, '{"north":10.6071,"south":10.6053,"east":-66.8906,"west":-66.8924}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8915, 10.6062), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'a2214675-49b8-428d-a1fd-dd97de2b4a17', 'zone-caraballeda',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caraballeda' AND slug = 'macuto-paseo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-caraballeda' AND s.slug = 'macuto-paseo' AND b.code = 'MP-C01' LIMIT 1),
  'macuto-paseo', 'Punto Central Macuto / El Álamo (MP-C01)', 'LANDMARK', 'Frente a Paseo de Macuto, Caraballeda',
  10.6062, -66.8915, ST_SetSRID(ST_MakePoint(-66.8915, 10.6062), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '8b4779b9-28cd-4b7c-ada9-f04abeae2205',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caraballeda' AND slug = 'macuto-paseo' LIMIT 1),
  'zone-caraballeda', 'MP-C02', 'Corredor Comercial Norte Macuto',
  10.6078, -66.8903, 100, '{"north":10.6087,"south":10.6069,"east":-66.8894,"west":-66.8912}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8903, 10.6078), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8ff3ff90-f2f1-4715-acb4-6d001c2b572b', 'zone-caraballeda',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caraballeda' AND slug = 'macuto-paseo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-caraballeda' AND s.slug = 'macuto-paseo' AND b.code = 'MP-C02' LIMIT 1),
  'macuto-paseo', 'Esquina Comercial Norte Macuto / El Álamo (MP-C02)', 'LANDMARK', 'A 200m al norte de Paseo de Macuto',
  10.6078, -66.8903, ST_SetSRID(ST_MakePoint(-66.8903, 10.6078), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-caraballeda-caribe-tanaguarena', 'zone-caraballeda', 'caribe-tanaguarena', 'Caribe / Los Corales',
  'Caribe', 10.6138, -66.8485, '{"north":10.6203,"south":10.6073,"east":-66.842,"west":-66.855}'::jsonb,
  ST_MakeEnvelope(-66.855, 10.6073, -66.842, 10.6203, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f0ed75b1-451e-4dac-ada4-cd04d254ed77', 'zone-caraballeda',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caraballeda' AND slug = 'caribe-tanaguarena' LIMIT 1),
  NULL, 'caribe-tanaguarena', 'C.C. Costa Mall / Av. Naiguatá', 'MALL', 'Urb. Caribe, Caraballeda',
  10.6138, -66.8485, ST_SetSRID(ST_MakePoint(-66.8485, 10.6138), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'cb4282d5-b92f-456e-a628-4c6361d8a159',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caraballeda' AND slug = 'caribe-tanaguarena' LIMIT 1),
  'zone-caraballeda', 'CT-C01', 'Casco Central / Eje Principal Caribe',
  10.6138, -66.8485, 100, '{"north":10.6147,"south":10.6129,"east":-66.8476,"west":-66.8494}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8485, 10.6138), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'de8aad5f-606b-4136-a454-c070fb6349b2', 'zone-caraballeda',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caraballeda' AND slug = 'caribe-tanaguarena' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-caraballeda' AND s.slug = 'caribe-tanaguarena' AND b.code = 'CT-C01' LIMIT 1),
  'caribe-tanaguarena', 'Punto Central Caribe / Los Corales (CT-C01)', 'LANDMARK', 'Frente a C.C. Costa Mall / Av. Naiguatá, Caraballeda',
  10.6138, -66.8485, ST_SetSRID(ST_MakePoint(-66.8485, 10.6138), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '93d27251-28c4-422f-af63-ba89cf2e1482',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caraballeda' AND slug = 'caribe-tanaguarena' LIMIT 1),
  'zone-caraballeda', 'CT-C02', 'Corredor Comercial Norte Caribe',
  10.6154, -66.8473, 100, '{"north":10.6163,"south":10.6145,"east":-66.8464,"west":-66.8482}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.8473, 10.6154), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c5342de0-7122-489e-a363-41d9b6299c07', 'zone-caraballeda',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-caraballeda' AND slug = 'caribe-tanaguarena' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-caraballeda' AND s.slug = 'caribe-tanaguarena' AND b.code = 'CT-C02' LIMIT 1),
  'caribe-tanaguarena', 'Esquina Comercial Norte Caribe / Los Corales (CT-C02)', 'LANDMARK', 'A 200m al norte de C.C. Costa Mall / Av. Naiguatá',
  10.6154, -66.8473, ST_SetSRID(ST_MakePoint(-66.8473, 10.6154), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-zulia', 'zulia', 'Zulia', 'Maracaibo',
  'enzulia.esmasbarato.com', '{}'::text[], 'active',
  10.6545, -71.6406, 40
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-maracaibo', 'state-zulia', 'maracaibo', 'enmaracaibo.esmasbarato.com', '{}'::text[],
  'enMaracaibo', 'Maracaibo', 'Maracaibo', 'Zulia',
  NULL, '+100', 'active', TRUE,
  '[{"id":"cinco-de-julio","label":"Av. 5 de Julio / Tierra Negra","shortLabel":"5 de Julio"},{"id":"delicias-norte","label":"Delicias Norte / Sambil Maracaibo","shortLabel":"Delicias Norte"},{"id":"bella-vista-mcbo","label":"Av. Bella Vista / Milagro","shortLabel":"Bella Vista"},{"id":"la-limpia-curva","label":"Av. La Limpia / Curva de Molina","shortLabel":"La Limpia"},{"id":"casco-central-mcbo","label":"Casco Central / Las Pulgas","shortLabel":"Centro Mcbo"}]'::jsonb, 10.6666, -71.6125, '{"north":10.7016,"south":10.6316,"east":-71.5775,"west":-71.6475}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maracaibo-cinco-de-julio', 'zone-maracaibo', 'cinco-de-julio', 'Av. 5 de Julio / Tierra Negra',
  '5 de Julio', 10.6692, -71.6085, '{"north":10.6757,"south":10.6627,"east":-71.602,"west":-71.615}'::jsonb,
  ST_MakeEnvelope(-71.615, 10.6627, -71.602, 10.6757, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '23aaf5d9-3ed8-42ad-acf2-9bfdcf6b2531', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'cinco-de-julio' LIMIT 1),
  NULL, 'cinco-de-julio', 'Plaza de la República / Av. 5 de Julio', 'PLAZA', 'Av. 5 de Julio con Av. Bella Vista, Maracaibo',
  10.6692, -71.6085, ST_SetSRID(ST_MakePoint(-71.6085, 10.6692), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '417159e6-ad1e-4201-ac5f-2009cf43421a',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'cinco-de-julio' LIMIT 1),
  'zone-maracaibo', 'CDJ-C01', 'Casco Central / Eje Principal 5 de Julio',
  10.6692, -71.6085, 100, '{"north":10.6701,"south":10.6683,"east":-71.6076,"west":-71.6094}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6085, 10.6692), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '81c33657-51f1-408c-aa08-d49f4cc6b477', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'cinco-de-julio' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracaibo' AND s.slug = 'cinco-de-julio' AND b.code = 'CDJ-C01' LIMIT 1),
  'cinco-de-julio', 'Punto Central Av. 5 de Julio / Tierra Negra (CDJ-C01)', 'LANDMARK', 'Frente a Plaza de la República / Av. 5 de Julio, Maracaibo',
  10.6692, -71.6085, ST_SetSRID(ST_MakePoint(-71.6085, 10.6692), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'a7312081-5900-4d2f-a998-70359d883d72',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'cinco-de-julio' LIMIT 1),
  'zone-maracaibo', 'CDJ-C02', 'Corredor Comercial Norte 5 de Julio',
  10.6708, -71.6073, 100, '{"north":10.6717,"south":10.6699,"east":-71.6064,"west":-71.6082}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6073, 10.6708), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '118eed5a-b626-4141-ae4e-9fb1b600363f', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'cinco-de-julio' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracaibo' AND s.slug = 'cinco-de-julio' AND b.code = 'CDJ-C02' LIMIT 1),
  'cinco-de-julio', 'Esquina Comercial Norte Av. 5 de Julio / Tierra Negra (CDJ-C02)', 'LANDMARK', 'A 200m al norte de Plaza de la República / Av. 5 de Julio',
  10.6708, -71.6073, ST_SetSRID(ST_MakePoint(-71.6073, 10.6708), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maracaibo-delicias-norte', 'zone-maracaibo', 'delicias-norte', 'Delicias Norte / Sambil Maracaibo',
  'Delicias Norte', 10.7185, -71.6295, '{"north":10.725,"south":10.712,"east":-71.623,"west":-71.636}'::jsonb,
  ST_MakeEnvelope(-71.636, 10.712, -71.623, 10.725, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8982d967-de6b-4499-a362-c12c683e039f', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'delicias-norte' LIMIT 1),
  NULL, 'delicias-norte', 'Centro Sambil Maracaibo', 'MALL', 'Av. Guajira, Zona Industrial Norte, Maracaibo',
  10.7185, -71.6295, ST_SetSRID(ST_MakePoint(-71.6295, 10.7185), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '6a9c75c7-dd6c-4784-a2ca-4a539b3df0c3',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'delicias-norte' LIMIT 1),
  'zone-maracaibo', 'DN-C01', 'Casco Central / Eje Principal Delicias Norte',
  10.7185, -71.6295, 100, '{"north":10.7194,"south":10.7176,"east":-71.6286,"west":-71.6304}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6295, 10.7185), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '357fd08e-f7d3-4055-a87b-8dc5fb3546b2', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'delicias-norte' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracaibo' AND s.slug = 'delicias-norte' AND b.code = 'DN-C01' LIMIT 1),
  'delicias-norte', 'Punto Central Delicias Norte / Sambil Maracaibo (DN-C01)', 'LANDMARK', 'Frente a Centro Sambil Maracaibo, Maracaibo',
  10.7185, -71.6295, ST_SetSRID(ST_MakePoint(-71.6295, 10.7185), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '233cf141-1f92-4c22-abca-cfb08ef3a2a0',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'delicias-norte' LIMIT 1),
  'zone-maracaibo', 'DN-C02', 'Corredor Comercial Norte Delicias Norte',
  10.7201, -71.6283, 100, '{"north":10.721,"south":10.7192,"east":-71.6274,"west":-71.6292}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6283, 10.7201), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '36f46a59-51ec-40d9-a9ca-984582ab5d6a', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'delicias-norte' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracaibo' AND s.slug = 'delicias-norte' AND b.code = 'DN-C02' LIMIT 1),
  'delicias-norte', 'Esquina Comercial Norte Delicias Norte / Sambil Maracaibo (DN-C02)', 'LANDMARK', 'A 200m al norte de Centro Sambil Maracaibo',
  10.7201, -71.6283, ST_SetSRID(ST_MakePoint(-71.6283, 10.7201), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maracaibo-bella-vista-mcbo', 'zone-maracaibo', 'bella-vista-mcbo', 'Av. Bella Vista / Milagro',
  'Bella Vista', 10.6582, -71.6042, '{"north":10.6647,"south":10.6517,"east":-71.5977,"west":-71.6107}'::jsonb,
  ST_MakeEnvelope(-71.6107, 10.6517, -71.5977, 10.6647, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ec641b26-ce84-490d-a90e-91e39f64965e', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'bella-vista-mcbo' LIMIT 1),
  NULL, 'bella-vista-mcbo', 'Parque La Marina / Av. Bella Vista', 'PLAZA', 'Av. 4 Bella Vista, Maracaibo',
  10.6582, -71.6042, ST_SetSRID(ST_MakePoint(-71.6042, 10.6582), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'f0397f9a-8413-4f70-a5a6-2e198906a3ad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'bella-vista-mcbo' LIMIT 1),
  'zone-maracaibo', 'BVM-C01', 'Casco Central / Eje Principal Bella Vista',
  10.6582, -71.6042, 100, '{"north":10.6591,"south":10.6573,"east":-71.6033,"west":-71.6051}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6042, 10.6582), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '208a2f74-5960-4b66-ad94-28b2d44a851b', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'bella-vista-mcbo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracaibo' AND s.slug = 'bella-vista-mcbo' AND b.code = 'BVM-C01' LIMIT 1),
  'bella-vista-mcbo', 'Punto Central Av. Bella Vista / Milagro (BVM-C01)', 'LANDMARK', 'Frente a Parque La Marina / Av. Bella Vista, Maracaibo',
  10.6582, -71.6042, ST_SetSRID(ST_MakePoint(-71.6042, 10.6582), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '3159ed48-6b11-4e29-a587-a7ee88aa9504',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'bella-vista-mcbo' LIMIT 1),
  'zone-maracaibo', 'BVM-C02', 'Corredor Comercial Norte Bella Vista',
  10.6598, -71.603, 100, '{"north":10.6607,"south":10.6589,"east":-71.6021,"west":-71.6039}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.603, 10.6598), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '25349f38-bbc3-4a1c-adb5-1ec053bba7c8', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'bella-vista-mcbo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracaibo' AND s.slug = 'bella-vista-mcbo' AND b.code = 'BVM-C02' LIMIT 1),
  'bella-vista-mcbo', 'Esquina Comercial Norte Av. Bella Vista / Milagro (BVM-C02)', 'LANDMARK', 'A 200m al norte de Parque La Marina / Av. Bella Vista',
  10.6598, -71.603, ST_SetSRID(ST_MakePoint(-71.603, 10.6598), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maracaibo-la-limpia-curva', 'zone-maracaibo', 'la-limpia-curva', 'Av. La Limpia / Curva de Molina',
  'La Limpia', 10.6698, -71.6785, '{"north":10.6763,"south":10.6633,"east":-71.672,"west":-71.685}'::jsonb,
  ST_MakeEnvelope(-71.685, 10.6633, -71.672, 10.6763, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'aa50c9ad-f37d-4920-a750-a83b92937a01', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'la-limpia-curva' LIMIT 1),
  NULL, 'la-limpia-curva', 'Galerías Mall Maracaibo', 'MALL', 'Av. La Limpia, Maracaibo Oeste',
  10.6698, -71.6785, ST_SetSRID(ST_MakePoint(-71.6785, 10.6698), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'fdd5fd92-8762-467d-a237-dbc809820b2c',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'la-limpia-curva' LIMIT 1),
  'zone-maracaibo', 'LLC-C01', 'Casco Central / Eje Principal La Limpia',
  10.6698, -71.6785, 100, '{"north":10.6707,"south":10.6689,"east":-71.6776,"west":-71.6794}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6785, 10.6698), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'fca7d101-0c85-4eaf-aacc-743c3cf49fa7', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'la-limpia-curva' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracaibo' AND s.slug = 'la-limpia-curva' AND b.code = 'LLC-C01' LIMIT 1),
  'la-limpia-curva', 'Punto Central Av. La Limpia / Curva de Molina (LLC-C01)', 'LANDMARK', 'Frente a Galerías Mall Maracaibo, Maracaibo',
  10.6698, -71.6785, ST_SetSRID(ST_MakePoint(-71.6785, 10.6698), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '9c780bca-5b2d-448c-a932-73f4d644cbc2',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'la-limpia-curva' LIMIT 1),
  'zone-maracaibo', 'LLC-C02', 'Corredor Comercial Norte La Limpia',
  10.6714, -71.6773, 100, '{"north":10.6723,"south":10.6705,"east":-71.6764,"west":-71.6782}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6773, 10.6714), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '019835dc-b0dd-4a4d-adfc-c33bee4200ef', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'la-limpia-curva' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracaibo' AND s.slug = 'la-limpia-curva' AND b.code = 'LLC-C02' LIMIT 1),
  'la-limpia-curva', 'Esquina Comercial Norte Av. La Limpia / Curva de Molina (LLC-C02)', 'LANDMARK', 'A 200m al norte de Galerías Mall Maracaibo',
  10.6714, -71.6773, ST_SetSRID(ST_MakePoint(-71.6773, 10.6714), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maracaibo-casco-central-mcbo', 'zone-maracaibo', 'casco-central-mcbo', 'Casco Central / Las Pulgas',
  'Centro Mcbo', 10.6415, -71.6075, '{"north":10.648,"south":10.635,"east":-71.601,"west":-71.614}'::jsonb,
  ST_MakeEnvelope(-71.614, 10.635, -71.601, 10.648, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0f4bfc4b-85e0-41c1-ad9f-36b6fe64ac91', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'casco-central-mcbo' LIMIT 1),
  NULL, 'casco-central-mcbo', 'Basílica de Nuestra Señora de Chiquinquirá', 'PLAZA', 'Paseo Ciencias, Casco Central de Maracaibo',
  10.6415, -71.6075, ST_SetSRID(ST_MakePoint(-71.6075, 10.6415), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'c68ad6c6-25b0-4bef-a134-0df0364ca549',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'casco-central-mcbo' LIMIT 1),
  'zone-maracaibo', 'CCM-C01', 'Casco Central / Eje Principal Centro Mcbo',
  10.6415, -71.6075, 100, '{"north":10.6424,"south":10.6406,"east":-71.6066,"west":-71.6084}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6075, 10.6415), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '36bf021d-dd08-40ff-a0e7-6c5154d2b2c7', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'casco-central-mcbo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracaibo' AND s.slug = 'casco-central-mcbo' AND b.code = 'CCM-C01' LIMIT 1),
  'casco-central-mcbo', 'Punto Central Casco Central / Las Pulgas (CCM-C01)', 'LANDMARK', 'Frente a Basílica de Nuestra Señora de Chiquinquirá, Maracaibo',
  10.6415, -71.6075, ST_SetSRID(ST_MakePoint(-71.6075, 10.6415), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'afb54329-f804-402f-a271-8a7630c3d9d8',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'casco-central-mcbo' LIMIT 1),
  'zone-maracaibo', 'CCM-C02', 'Corredor Comercial Norte Centro Mcbo',
  10.6431, -71.6063, 100, '{"north":10.644,"south":10.6422,"east":-71.6054,"west":-71.6072}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6063, 10.6431), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9bde974d-ffe4-40bc-aa5c-e13c17fb7130', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'casco-central-mcbo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracaibo' AND s.slug = 'casco-central-mcbo' AND b.code = 'CCM-C02' LIMIT 1),
  'casco-central-mcbo', 'Esquina Comercial Norte Casco Central / Las Pulgas (CCM-C02)', 'LANDMARK', 'A 200m al norte de Basílica de Nuestra Señora de Chiquinquirá',
  10.6431, -71.6063, ST_SetSRID(ST_MakePoint(-71.6063, 10.6431), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-san-francisco', 'state-zulia', 'san-francisco', 'ensanfrancisco.esmasbarato.com', '{}'::text[],
  'enSanFrancisco', 'San Francisco', 'San Francisco', 'Zulia',
  NULL, '+100', 'active', TRUE,
  '[{"id":"la-coromoto","label":"Urb. La Coromoto / Sierra Maestra","shortLabel":"La Coromoto"},{"id":"zona-sur-soler","label":"El Soler / Los Cortijos","shortLabel":"El Soler"}]'::jsonb, 10.5542, -71.6485, '{"north":10.5892,"south":10.5192,"east":-71.6135,"west":-71.6835}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-francisco-la-coromoto', 'zone-san-francisco', 'la-coromoto', 'Urb. La Coromoto / Sierra Maestra',
  'La Coromoto', 10.5785, -71.6382, '{"north":10.585,"south":10.572,"east":-71.6317,"west":-71.6447}'::jsonb,
  ST_MakeEnvelope(-71.6447, 10.572, -71.6317, 10.585, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'cb96e3ae-c802-4fd5-a817-364fce420017', 'zone-san-francisco',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-francisco' AND slug = 'la-coromoto' LIMIT 1),
  NULL, 'la-coromoto', 'Redoma La Coromoto / Mall Paseo San Francisco', 'MALL', 'Av. 40 La Coromoto, San Francisco',
  10.5785, -71.6382, ST_SetSRID(ST_MakePoint(-71.6382, 10.5785), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ca83ee00-08fc-4ba4-a1bc-39960eee9c64',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-francisco' AND slug = 'la-coromoto' LIMIT 1),
  'zone-san-francisco', 'LC-C01', 'Casco Central / Eje Principal La Coromoto',
  10.5785, -71.6382, 100, '{"north":10.5794,"south":10.5776,"east":-71.6373,"west":-71.6391}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6382, 10.5785), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'd9ce1873-5635-40b9-a6eb-f65e482f7d42', 'zone-san-francisco',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-francisco' AND slug = 'la-coromoto' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-francisco' AND s.slug = 'la-coromoto' AND b.code = 'LC-C01' LIMIT 1),
  'la-coromoto', 'Punto Central Urb. La Coromoto / Sierra Maestra (LC-C01)', 'LANDMARK', 'Frente a Redoma La Coromoto / Mall Paseo San Francisco, San Francisco',
  10.5785, -71.6382, ST_SetSRID(ST_MakePoint(-71.6382, 10.5785), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '1326a8d9-b941-4b38-ac65-00b74c41f5b2',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-francisco' AND slug = 'la-coromoto' LIMIT 1),
  'zone-san-francisco', 'LC-C02', 'Corredor Comercial Norte La Coromoto',
  10.5801, -71.637, 100, '{"north":10.581,"south":10.5792,"east":-71.6361,"west":-71.6379}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.637, 10.5801), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '75127054-4c94-49c8-ac05-39d776bd7c00', 'zone-san-francisco',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-francisco' AND slug = 'la-coromoto' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-francisco' AND s.slug = 'la-coromoto' AND b.code = 'LC-C02' LIMIT 1),
  'la-coromoto', 'Esquina Comercial Norte Urb. La Coromoto / Sierra Maestra (LC-C02)', 'LANDMARK', 'A 200m al norte de Redoma La Coromoto / Mall Paseo San Francisco',
  10.5801, -71.637, ST_SetSRID(ST_MakePoint(-71.637, 10.5801), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-francisco-zona-sur-soler', 'zone-san-francisco', 'zona-sur-soler', 'El Soler / Los Cortijos',
  'El Soler', 10.5382, -71.6765, '{"north":10.5447,"south":10.5317,"east":-71.67,"west":-71.683}'::jsonb,
  ST_MakeEnvelope(-71.683, 10.5317, -71.67, 10.5447, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ab37ec07-4979-4af5-a56c-2f2712012b32', 'zone-san-francisco',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-francisco' AND slug = 'zona-sur-soler' LIMIT 1),
  NULL, 'zona-sur-soler', 'Corredor Vial Urbano El Soler', 'LANDMARK', 'Vía a Perijá / El Soler',
  10.5382, -71.6765, ST_SetSRID(ST_MakePoint(-71.6765, 10.5382), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '08251215-d012-441a-a26e-7f4144265475',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-francisco' AND slug = 'zona-sur-soler' LIMIT 1),
  'zone-san-francisco', 'ZSS-C01', 'Casco Central / Eje Principal El Soler',
  10.5382, -71.6765, 100, '{"north":10.5391,"south":10.5373,"east":-71.6756,"west":-71.6774}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6765, 10.5382), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ac71a2ad-e72b-479b-a019-077b8dd335e8', 'zone-san-francisco',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-francisco' AND slug = 'zona-sur-soler' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-francisco' AND s.slug = 'zona-sur-soler' AND b.code = 'ZSS-C01' LIMIT 1),
  'zona-sur-soler', 'Punto Central El Soler / Los Cortijos (ZSS-C01)', 'LANDMARK', 'Frente a Corredor Vial Urbano El Soler, San Francisco',
  10.5382, -71.6765, ST_SetSRID(ST_MakePoint(-71.6765, 10.5382), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '57ff1e6f-5b5b-46b4-a4e4-d6cedd9bd873',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-francisco' AND slug = 'zona-sur-soler' LIMIT 1),
  'zone-san-francisco', 'ZSS-C02', 'Corredor Comercial Norte El Soler',
  10.5398, -71.6753, 100, '{"north":10.5407,"south":10.5389,"east":-71.6744,"west":-71.6762}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6753, 10.5398), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'fe70c9e1-9b05-4376-a29e-d59499681f55', 'zone-san-francisco',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-francisco' AND slug = 'zona-sur-soler' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-francisco' AND s.slug = 'zona-sur-soler' AND b.code = 'ZSS-C02' LIMIT 1),
  'zona-sur-soler', 'Esquina Comercial Norte El Soler / Los Cortijos (ZSS-C02)', 'LANDMARK', 'A 200m al norte de Corredor Vial Urbano El Soler',
  10.5398, -71.6753, ST_SetSRID(ST_MakePoint(-71.6753, 10.5398), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-costa-oriental', 'state-zulia', 'cabimas', 'encabimas.esmasbarato.com', '{}'::text[],
  'enCabimas', 'Cabimas / Ojeda', 'Cabimas / Ciudad Ojeda', 'Zulia',
  NULL, '+100', 'pending', TRUE,
  '[{"id":"centro-cabimas","label":"Casco Central Cabimas / Ambrosio","shortLabel":"Cabimas"},{"id":"centro-ojeda","label":"Centro Ciudad Ojeda / Av. Bolívar","shortLabel":"Ciudad Ojeda"}]'::jsonb, 10.3982, -71.4455, '{"north":10.4332,"south":10.3632,"east":-71.4105,"west":-71.4805}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-cabimas-centro-cabimas', 'zone-costa-oriental', 'centro-cabimas', 'Casco Central Cabimas / Ambrosio',
  'Cabimas', 10.3995, -71.4525, '{"north":10.406,"south":10.393,"east":-71.446,"west":-71.459}'::jsonb,
  ST_MakeEnvelope(-71.459, 10.393, -71.446, 10.406, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4b7bc11c-00f7-4d63-a28a-9ed2ea48dd9f', 'zone-costa-oriental',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-costa-oriental' AND slug = 'centro-cabimas' LIMIT 1),
  NULL, 'centro-cabimas', 'Centro Cívico de Cabimas', 'MALL', 'Av. Independencia, Casco Central Cabimas',
  10.3995, -71.4525, ST_SetSRID(ST_MakePoint(-71.4525, 10.3995), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'efbaede7-981b-4465-a1df-afac4950dda0',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-costa-oriental' AND slug = 'centro-cabimas' LIMIT 1),
  'zone-costa-oriental', 'CC-C01', 'Casco Central / Eje Principal Cabimas',
  10.3995, -71.4525, 100, '{"north":10.4004,"south":10.3986,"east":-71.4516,"west":-71.4534}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.4525, 10.3995), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '6502acd2-c73b-4e24-a8e6-aa867c8b45c8', 'zone-costa-oriental',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-costa-oriental' AND slug = 'centro-cabimas' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-costa-oriental' AND s.slug = 'centro-cabimas' AND b.code = 'CC-C01' LIMIT 1),
  'centro-cabimas', 'Punto Central Casco Central Cabimas / Ambrosio (CC-C01)', 'LANDMARK', 'Frente a Centro Cívico de Cabimas, Cabimas / Ciudad Ojeda',
  10.3995, -71.4525, ST_SetSRID(ST_MakePoint(-71.4525, 10.3995), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'bc9be63c-f5e5-4036-a9b7-4e403e45835f',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-costa-oriental' AND slug = 'centro-cabimas' LIMIT 1),
  'zone-costa-oriental', 'CC-C02', 'Corredor Comercial Norte Cabimas',
  10.4011, -71.4513, 100, '{"north":10.402,"south":10.4002,"east":-71.4504,"west":-71.4522}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.4513, 10.4011), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'eb5c04bd-ebd4-489e-af5f-09ed1726d759', 'zone-costa-oriental',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-costa-oriental' AND slug = 'centro-cabimas' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-costa-oriental' AND s.slug = 'centro-cabimas' AND b.code = 'CC-C02' LIMIT 1),
  'centro-cabimas', 'Esquina Comercial Norte Casco Central Cabimas / Ambrosio (CC-C02)', 'LANDMARK', 'A 200m al norte de Centro Cívico de Cabimas',
  10.4011, -71.4513, ST_SetSRID(ST_MakePoint(-71.4513, 10.4011), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-cabimas-centro-ojeda', 'zone-costa-oriental', 'centro-ojeda', 'Centro Ciudad Ojeda / Av. Bolívar',
  'Ciudad Ojeda', 10.1985, -71.3095, '{"north":10.205,"south":10.192,"east":-71.303,"west":-71.316}'::jsonb,
  ST_MakeEnvelope(-71.316, 10.192, -71.303, 10.205, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '7e743e87-bd7c-4d64-ac9f-04fbcd41bfd4', 'zone-costa-oriental',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-costa-oriental' AND slug = 'centro-ojeda' LIMIT 1),
  NULL, 'centro-ojeda', 'Plaza Alonso de Ojeda', 'PLAZA', 'Av. Bolívar de Ciudad Ojeda',
  10.1985, -71.3095, ST_SetSRID(ST_MakePoint(-71.3095, 10.1985), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '647224a4-47d3-4351-ae5c-68449db1f226',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-costa-oriental' AND slug = 'centro-ojeda' LIMIT 1),
  'zone-costa-oriental', 'CO-C01', 'Casco Central / Eje Principal Ciudad Ojeda',
  10.1985, -71.3095, 100, '{"north":10.1994,"south":10.1976,"east":-71.3086,"west":-71.3104}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.3095, 10.1985), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'a9e764da-82ff-42cd-af5f-98fbfcd5674a', 'zone-costa-oriental',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-costa-oriental' AND slug = 'centro-ojeda' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-costa-oriental' AND s.slug = 'centro-ojeda' AND b.code = 'CO-C01' LIMIT 1),
  'centro-ojeda', 'Punto Central Centro Ciudad Ojeda / Av. Bolívar (CO-C01)', 'LANDMARK', 'Frente a Plaza Alonso de Ojeda, Cabimas / Ciudad Ojeda',
  10.1985, -71.3095, ST_SetSRID(ST_MakePoint(-71.3095, 10.1985), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ddf0b772-9027-4019-a19c-2fecdad58129',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-costa-oriental' AND slug = 'centro-ojeda' LIMIT 1),
  'zone-costa-oriental', 'CO-C02', 'Corredor Comercial Norte Ciudad Ojeda',
  10.2001, -71.3083, 100, '{"north":10.201,"south":10.1992,"east":-71.3074,"west":-71.3092}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.3083, 10.2001), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4184e89d-df51-4084-af5f-f789bea77524', 'zone-costa-oriental',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-costa-oriental' AND slug = 'centro-ojeda' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-costa-oriental' AND s.slug = 'centro-ojeda' AND b.code = 'CO-C02' LIMIT 1),
  'centro-ojeda', 'Esquina Comercial Norte Centro Ciudad Ojeda / Av. Bolívar (CO-C02)', 'LANDMARK', 'A 200m al norte de Plaza Alonso de Ojeda',
  10.2001, -71.3083, ST_SetSRID(ST_MakePoint(-71.3083, 10.2001), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-carabobo', 'carabobo', 'Carabobo', 'Valencia',
  'encarabobo.esmasbarato.com', '{}'::text[], 'active',
  10.162, -68.0077, 50
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-valencia', 'state-carabobo', 'valencia', 'envalencia.esmasbarato.com', '{}'::text[],
  'enValencia', 'Valencia', 'Valencia', 'Carabobo',
  NULL, '+100', 'active', TRUE,
  '[{"id":"el-vinedo-bolivar","label":"El Viñedo / Av. Bolívar Norte","shortLabel":"El Viñedo"},{"id":"naguanagua","label":"Naguanagua / Mañongo","shortLabel":"Naguanagua"},{"id":"san-diego-valencia","label":"San Diego / Metrópolis","shortLabel":"San Diego"},{"id":"la-isabelica","label":"La Isabelica / Zona Industrial","shortLabel":"La Isabelica"},{"id":"centro-valencia","label":"Centro Histórico / Av. Lara","shortLabel":"Centro Valencia"}]'::jsonb, 10.1806, -68.0039, '{"north":10.2156,"south":10.1456,"east":-67.9689,"west":-68.0389}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-valencia-el-vinedo-bolivar', 'zone-valencia', 'el-vinedo-bolivar', 'El Viñedo / Av. Bolívar Norte',
  'El Viñedo', 10.2145, -68.0092, '{"north":10.221,"south":10.208,"east":-68.0027,"west":-68.0157}'::jsonb,
  ST_MakeEnvelope(-68.0157, 10.208, -68.0027, 10.221, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0e19a5bd-fa66-47ee-a9c8-0dd7729c6cb6', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'el-vinedo-bolivar' LIMIT 1),
  NULL, 'el-vinedo-bolivar', 'Plaza Drácula / Av. Bolívar Norte', 'PLAZA', 'Av. Bolívar Norte, Urb. El Viñedo, Valencia',
  10.2145, -68.0092, ST_SetSRID(ST_MakePoint(-68.0092, 10.2145), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '94c80068-57c5-42ce-a66d-0aebc4849759',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'el-vinedo-bolivar' LIMIT 1),
  'zone-valencia', 'EVB-C01', 'Casco Central / Eje Principal El Viñedo',
  10.2145, -68.0092, 100, '{"north":10.2154,"south":10.2136,"east":-68.0083,"west":-68.0101}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.0092, 10.2145), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '47cdabdc-aac5-4c5d-a110-29d27529ee14', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'el-vinedo-bolivar' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valencia' AND s.slug = 'el-vinedo-bolivar' AND b.code = 'EVB-C01' LIMIT 1),
  'el-vinedo-bolivar', 'Punto Central El Viñedo / Av. Bolívar Norte (EVB-C01)', 'LANDMARK', 'Frente a  Plaza Drácula / Av. Bolívar Norte, Valencia',
  10.2145, -68.0092, ST_SetSRID(ST_MakePoint(-68.0092, 10.2145), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '654da320-f181-4638-aca5-ed28c14aea8d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'el-vinedo-bolivar' LIMIT 1),
  'zone-valencia', 'EVB-C02', 'Corredor Comercial Norte El Viñedo',
  10.2161, -68.008, 100, '{"north":10.217,"south":10.2152,"east":-68.0071,"west":-68.0089}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.008, 10.2161), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '16e13fb4-410d-47c3-afbb-bfe287a0a31b', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'el-vinedo-bolivar' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valencia' AND s.slug = 'el-vinedo-bolivar' AND b.code = 'EVB-C02' LIMIT 1),
  'el-vinedo-bolivar', 'Esquina Comercial Norte El Viñedo / Av. Bolívar Norte (EVB-C02)', 'LANDMARK', 'A 200m al norte de  Plaza Drácula / Av. Bolívar Norte',
  10.2161, -68.008, ST_SetSRID(ST_MakePoint(-68.008, 10.2161), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-valencia-naguanagua', 'zone-valencia', 'naguanagua', 'Naguanagua / Mañongo',
  'Naguanagua', 10.2542, -68.0068, '{"north":10.2607,"south":10.2477,"east":-68.0003,"west":-68.0133}'::jsonb,
  ST_MakeEnvelope(-68.0133, 10.2477, -68.0003, 10.2607, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5fd3a4fd-03ad-4f60-a164-cb3557a00b98', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'naguanagua' LIMIT 1),
  NULL, 'naguanagua', 'Centro Sambil Valencia', 'MALL', 'Urb. Mañongo, Naguanagua',
  10.2542, -68.0068, ST_SetSRID(ST_MakePoint(-68.0068, 10.2542), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'e9f75b3a-e3b3-4345-af64-d264b161863d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'naguanagua' LIMIT 1),
  'zone-valencia', 'NAG-C01', 'Casco Central / Eje Principal Naguanagua',
  10.2542, -68.0068, 100, '{"north":10.2551,"south":10.2533,"east":-68.0059,"west":-68.0077}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.0068, 10.2542), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5894ab82-f645-47f1-a5a9-7fb4f4107c1a', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'naguanagua' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valencia' AND s.slug = 'naguanagua' AND b.code = 'NAG-C01' LIMIT 1),
  'naguanagua', 'Punto Central Naguanagua / Mañongo (NAG-C01)', 'LANDMARK', 'Frente a Centro Sambil Valencia, Valencia',
  10.2542, -68.0068, ST_SetSRID(ST_MakePoint(-68.0068, 10.2542), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '15a8dbef-716a-4252-aa0b-674f40a2b41f',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'naguanagua' LIMIT 1),
  'zone-valencia', 'NAG-C02', 'Corredor Comercial Norte Naguanagua',
  10.2558, -68.0056, 100, '{"north":10.2567,"south":10.2549,"east":-68.0047,"west":-68.0065}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.0056, 10.2558), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'bd4fd94b-9c94-4d8c-a83e-f89b5f553d6d', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'naguanagua' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valencia' AND s.slug = 'naguanagua' AND b.code = 'NAG-C02' LIMIT 1),
  'naguanagua', 'Esquina Comercial Norte Naguanagua / Mañongo (NAG-C02)', 'LANDMARK', 'A 200m al norte de Centro Sambil Valencia',
  10.2558, -68.0056, ST_SetSRID(ST_MakePoint(-68.0056, 10.2558), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-valencia-san-diego-valencia', 'zone-valencia', 'san-diego-valencia', 'San Diego / Metrópolis',
  'San Diego', 10.2298, -67.9612, '{"north":10.2363,"south":10.2233,"east":-67.9547,"west":-67.9677}'::jsonb,
  ST_MakeEnvelope(-67.9677, 10.2233, -67.9547, 10.2363, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '73fe52ed-8dfe-4eed-a1eb-a634c3a3749c', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'san-diego-valencia' LIMIT 1),
  NULL, 'san-diego-valencia', 'C.C. Metrópolis Valencia', 'MALL', 'Autopista Regional del Centro, San Diego',
  10.2298, -67.9612, ST_SetSRID(ST_MakePoint(-67.9612, 10.2298), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '2dcba430-ce3c-4b42-af40-770832b3d2f7',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'san-diego-valencia' LIMIT 1),
  'zone-valencia', 'SDV-C01', 'Casco Central / Eje Principal San Diego',
  10.2298, -67.9612, 100, '{"north":10.2307,"south":10.2289,"east":-67.9603,"west":-67.9621}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.9612, 10.2298), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'b9a39181-74c6-451d-a052-234a434f0457', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'san-diego-valencia' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valencia' AND s.slug = 'san-diego-valencia' AND b.code = 'SDV-C01' LIMIT 1),
  'san-diego-valencia', 'Punto Central San Diego / Metrópolis (SDV-C01)', 'LANDMARK', 'Frente a C.C. Metrópolis Valencia, Valencia',
  10.2298, -67.9612, ST_SetSRID(ST_MakePoint(-67.9612, 10.2298), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '3662e9b0-2f2b-4801-a902-a38ac47764b3',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'san-diego-valencia' LIMIT 1),
  'zone-valencia', 'SDV-C02', 'Corredor Comercial Norte San Diego',
  10.2314, -67.96, 100, '{"north":10.2323,"south":10.2305,"east":-67.9591,"west":-67.9609}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.96, 10.2314), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5648e824-de70-4c70-a338-9fe7056814e8', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'san-diego-valencia' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valencia' AND s.slug = 'san-diego-valencia' AND b.code = 'SDV-C02' LIMIT 1),
  'san-diego-valencia', 'Esquina Comercial Norte San Diego / Metrópolis (SDV-C02)', 'LANDMARK', 'A 200m al norte de C.C. Metrópolis Valencia',
  10.2314, -67.96, ST_SetSRID(ST_MakePoint(-67.96, 10.2314), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-valencia-la-isabelica', 'zone-valencia', 'la-isabelica', 'La Isabelica / Zona Industrial',
  'La Isabelica', 10.1518, -67.9635, '{"north":10.1583,"south":10.1453,"east":-67.957,"west":-67.97}'::jsonb,
  ST_MakeEnvelope(-67.97, 10.1453, -67.957, 10.1583, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1d26d538-27eb-4d30-a25c-4ecdd9d10d5b', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'la-isabelica' LIMIT 1),
  NULL, 'la-isabelica', 'Plaza Los Mangos La Isabelica', 'PLAZA', 'Av. Henry Ford, La Isabelica, Valencia',
  10.1518, -67.9635, ST_SetSRID(ST_MakePoint(-67.9635, 10.1518), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '1ad0b2a6-b941-49c6-a17b-dd5e31f43460',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'la-isabelica' LIMIT 1),
  'zone-valencia', 'LI-C01', 'Casco Central / Eje Principal La Isabelica',
  10.1518, -67.9635, 100, '{"north":10.1527,"south":10.1509,"east":-67.9626,"west":-67.9644}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.9635, 10.1518), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0feece01-e472-40eb-a7ec-c09bff7bc91e', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'la-isabelica' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valencia' AND s.slug = 'la-isabelica' AND b.code = 'LI-C01' LIMIT 1),
  'la-isabelica', 'Punto Central La Isabelica / Zona Industrial (LI-C01)', 'LANDMARK', 'Frente a Plaza Los Mangos La Isabelica, Valencia',
  10.1518, -67.9635, ST_SetSRID(ST_MakePoint(-67.9635, 10.1518), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'e707a05a-2d23-4719-aabe-650f1dec8325',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'la-isabelica' LIMIT 1),
  'zone-valencia', 'LI-C02', 'Corredor Comercial Norte La Isabelica',
  10.1534, -67.9623, 100, '{"north":10.1543,"south":10.1525,"east":-67.9614,"west":-67.9632}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.9623, 10.1534), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1375aec1-19c2-4eb8-a053-5107c93f4375', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'la-isabelica' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valencia' AND s.slug = 'la-isabelica' AND b.code = 'LI-C02' LIMIT 1),
  'la-isabelica', 'Esquina Comercial Norte La Isabelica / Zona Industrial (LI-C02)', 'LANDMARK', 'A 200m al norte de Plaza Los Mangos La Isabelica',
  10.1534, -67.9623, ST_SetSRID(ST_MakePoint(-67.9623, 10.1534), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-valencia-centro-valencia', 'zone-valencia', 'centro-valencia', 'Centro Histórico / Av. Lara',
  'Centro Valencia', 10.1782, -68.0005, '{"north":10.1847,"south":10.1717,"east":-67.994,"west":-68.007}'::jsonb,
  ST_MakeEnvelope(-68.007, 10.1717, -67.994, 10.1847, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4c79bb3e-31c2-4018-a809-38bd46da089b', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'centro-valencia' LIMIT 1),
  NULL, 'centro-valencia', 'Plaza Bolívar de Valencia', 'PLAZA', 'Calle Colombia con Av. Constitución, Valencia',
  10.1782, -68.0005, ST_SetSRID(ST_MakePoint(-68.0005, 10.1782), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'f1f0cca6-9d71-495d-a567-8bc869fe7379',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'centro-valencia' LIMIT 1),
  'zone-valencia', 'CV-C01', 'Casco Central / Eje Principal Centro Valencia',
  10.1782, -68.0005, 100, '{"north":10.1791,"south":10.1773,"east":-67.9996,"west":-68.0014}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.0005, 10.1782), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'd1a42871-954c-4359-a5d3-82ca1afdcfdb', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'centro-valencia' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valencia' AND s.slug = 'centro-valencia' AND b.code = 'CV-C01' LIMIT 1),
  'centro-valencia', 'Punto Central Centro Histórico / Av. Lara (CV-C01)', 'LANDMARK', 'Frente a Plaza Bolívar de Valencia, Valencia',
  10.1782, -68.0005, ST_SetSRID(ST_MakePoint(-68.0005, 10.1782), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'd5e4d10d-9303-466d-aff2-67d7cb9d81d5',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'centro-valencia' LIMIT 1),
  'zone-valencia', 'CV-C02', 'Corredor Comercial Norte Centro Valencia',
  10.1798, -67.9993, 100, '{"north":10.1807,"south":10.1789,"east":-67.9984,"west":-68.0002}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.9993, 10.1798), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e1ccb01b-f7a8-45ff-af0f-cce61eb241c7', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'centro-valencia' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valencia' AND s.slug = 'centro-valencia' AND b.code = 'CV-C02' LIMIT 1),
  'centro-valencia', 'Esquina Comercial Norte Centro Histórico / Av. Lara (CV-C02)', 'LANDMARK', 'A 200m al norte de Plaza Bolívar de Valencia',
  10.1798, -67.9993, ST_SetSRID(ST_MakePoint(-67.9993, 10.1798), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-puerto-cabello', 'state-carabobo', 'puerto-cabello', 'enpuertocabello.esmasbarato.com', '{}'::text[],
  'enPuertoCabello', 'Puerto Cabello', 'Puerto Cabello', 'Carabobo',
  NULL, '+100', 'pending', TRUE,
  '[{"id":"centro-pto-cabello","label":"Malecón / Centro Puerto Cabello","shortLabel":"Malecón PC"},{"id":"rancho-grande","label":"Rancho Grande / Av. La Paz","shortLabel":"Rancho Grande"}]'::jsonb, 10.4731, -68.0125, '{"north":10.5081,"south":10.4381,"east":-67.9775,"west":-68.0475}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-puerto-cabello-centro-pto-cabello', 'zone-puerto-cabello', 'centro-pto-cabello', 'Malecón / Centro Puerto Cabello',
  'Malecón PC', 10.4768, -68.0112, '{"north":10.4833,"south":10.4703,"east":-68.0047,"west":-68.0177}'::jsonb,
  ST_MakeEnvelope(-68.0177, 10.4703, -68.0047, 10.4833, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1b8d3f74-ac53-4d37-ac7e-595da27ceb55', 'zone-puerto-cabello',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-cabello' AND slug = 'centro-pto-cabello' LIMIT 1),
  NULL, 'centro-pto-cabello', 'Paseo El Malecón de Puerto Cabello', 'PLAZA', 'Calle Municipio / Malecón, Puerto Cabello',
  10.4768, -68.0112, ST_SetSRID(ST_MakePoint(-68.0112, 10.4768), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '0828f01e-2f59-4e85-a2ae-2a312e0f209d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-cabello' AND slug = 'centro-pto-cabello' LIMIT 1),
  'zone-puerto-cabello', 'CPC-C01', 'Casco Central / Eje Principal Malecón PC',
  10.4768, -68.0112, 100, '{"north":10.4777,"south":10.4759,"east":-68.0103,"west":-68.0121}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.0112, 10.4768), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '39d6deb0-7d6a-4714-a1ec-d5cd45822efc', 'zone-puerto-cabello',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-cabello' AND slug = 'centro-pto-cabello' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-puerto-cabello' AND s.slug = 'centro-pto-cabello' AND b.code = 'CPC-C01' LIMIT 1),
  'centro-pto-cabello', 'Punto Central Malecón / Centro Puerto Cabello (CPC-C01)', 'LANDMARK', 'Frente a Paseo El Malecón de Puerto Cabello, Puerto Cabello',
  10.4768, -68.0112, ST_SetSRID(ST_MakePoint(-68.0112, 10.4768), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '2cdbc789-35ca-428d-a93f-fafa2c913487',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-cabello' AND slug = 'centro-pto-cabello' LIMIT 1),
  'zone-puerto-cabello', 'CPC-C02', 'Corredor Comercial Norte Malecón PC',
  10.4784, -68.01, 100, '{"north":10.4793,"south":10.4775,"east":-68.0091,"west":-68.0109}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.01, 10.4784), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ed7bd1c5-3956-4285-a726-63fde64a3dcf', 'zone-puerto-cabello',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-cabello' AND slug = 'centro-pto-cabello' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-puerto-cabello' AND s.slug = 'centro-pto-cabello' AND b.code = 'CPC-C02' LIMIT 1),
  'centro-pto-cabello', 'Esquina Comercial Norte Malecón / Centro Puerto Cabello (CPC-C02)', 'LANDMARK', 'A 200m al norte de Paseo El Malecón de Puerto Cabello',
  10.4784, -68.01, ST_SetSRID(ST_MakePoint(-68.01, 10.4784), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-puerto-cabello-rancho-grande', 'zone-puerto-cabello', 'rancho-grande', 'Rancho Grande / Av. La Paz',
  'Rancho Grande', 10.4652, -68.0218, '{"north":10.4717,"south":10.4587,"east":-68.0153,"west":-68.0283}'::jsonb,
  ST_MakeEnvelope(-68.0283, 10.4587, -68.0153, 10.4717, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '6420a465-b679-4347-ac6b-141818001c34', 'zone-puerto-cabello',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-cabello' AND slug = 'rancho-grande' LIMIT 1),
  NULL, 'rancho-grande', 'C.C. Las Valentinas / Av. La Paz', 'MALL', 'Urb. Rancho Grande, Puerto Cabello',
  10.4652, -68.0218, ST_SetSRID(ST_MakePoint(-68.0218, 10.4652), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'faa1b245-e3eb-4a92-abc8-7b6b43073f8a',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-cabello' AND slug = 'rancho-grande' LIMIT 1),
  'zone-puerto-cabello', 'RG-C01', 'Casco Central / Eje Principal Rancho Grande',
  10.4652, -68.0218, 100, '{"north":10.4661,"south":10.4643,"east":-68.0209,"west":-68.0227}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.0218, 10.4652), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '254c4ab1-4871-40d1-ac2d-e5e8f288c83c', 'zone-puerto-cabello',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-cabello' AND slug = 'rancho-grande' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-puerto-cabello' AND s.slug = 'rancho-grande' AND b.code = 'RG-C01' LIMIT 1),
  'rancho-grande', 'Punto Central Rancho Grande / Av. La Paz (RG-C01)', 'LANDMARK', 'Frente a C.C. Las Valentinas / Av. La Paz, Puerto Cabello',
  10.4652, -68.0218, ST_SetSRID(ST_MakePoint(-68.0218, 10.4652), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ec57ee1a-ec65-4dc3-a2c0-90efef5c9d6d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-cabello' AND slug = 'rancho-grande' LIMIT 1),
  'zone-puerto-cabello', 'RG-C02', 'Corredor Comercial Norte Rancho Grande',
  10.4668, -68.0206, 100, '{"north":10.4677,"south":10.4659,"east":-68.0197,"west":-68.0215}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.0206, 10.4668), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'd7c39fea-3542-4194-a60e-6ddcecdd826f', 'zone-puerto-cabello',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-cabello' AND slug = 'rancho-grande' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-puerto-cabello' AND s.slug = 'rancho-grande' AND b.code = 'RG-C02' LIMIT 1),
  'rancho-grande', 'Esquina Comercial Norte Rancho Grande / Av. La Paz (RG-C02)', 'LANDMARK', 'A 200m al norte de C.C. Las Valentinas / Av. La Paz',
  10.4668, -68.0206, ST_SetSRID(ST_MakePoint(-68.0206, 10.4668), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-lara', 'lara', 'Lara', 'Barquisimeto',
  'enlara.esmasbarato.com', '{}'::text[], 'active',
  10.0678, -69.3474, 60
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-barquisimeto', 'state-lara', 'barquisimeto', 'enbarquisimeto.esmasbarato.com', '{}'::text[],
  'enBarquisimeto', 'Barquisimeto', 'Barquisimeto', 'Lara',
  NULL, '+100', 'active', TRUE,
  '[{"id":"este-trinitarias","label":"Este / Las Trinitarias / Los Leones","shortLabel":"Este Bqto"},{"id":"av-20-centro","label":"Av. 20 / Centro Barquisimeto","shortLabel":"Av. 20 Centro"},{"id":"oeste-obelisco","label":"El Obelisco / Metrópolis Oeste","shortLabel":"Oeste Bqto"}]'::jsonb, 10.0678, -69.3228, '{"north":10.1028,"south":10.0328,"east":-69.2878,"west":-69.3578}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-barquisimeto-este-trinitarias', 'zone-barquisimeto', 'este-trinitarias', 'Este / Las Trinitarias / Los Leones',
  'Este Bqto', 10.0725, -69.2885, '{"north":10.079,"south":10.066,"east":-69.282,"west":-69.295}'::jsonb,
  ST_MakeEnvelope(-69.295, 10.066, -69.282, 10.079, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c24d2cbc-1f1b-4792-a42f-d38079bd4852', 'zone-barquisimeto',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'este-trinitarias' LIMIT 1),
  NULL, 'este-trinitarias', 'C.C. Las Trinitarias / Sambil Barquisimeto', 'MALL', 'Av. Los Leones con Av. Libertador, Barquisimeto',
  10.0725, -69.2885, ST_SetSRID(ST_MakePoint(-69.2885, 10.0725), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'eda8073a-266a-4d4e-a342-c837d0858e4d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'este-trinitarias' LIMIT 1),
  'zone-barquisimeto', 'ET-C01', 'Casco Central / Eje Principal Este Bqto',
  10.0725, -69.2885, 100, '{"north":10.0734,"south":10.0716,"east":-69.2876,"west":-69.2894}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.2885, 10.0725), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '83626343-7928-4b3d-a2f8-64bd252ce677', 'zone-barquisimeto',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'este-trinitarias' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-barquisimeto' AND s.slug = 'este-trinitarias' AND b.code = 'ET-C01' LIMIT 1),
  'este-trinitarias', 'Punto Central Este / Las Trinitarias / Los Leones (ET-C01)', 'LANDMARK', 'Frente a C.C. Las Trinitarias / Sambil Barquisimeto, Barquisimeto',
  10.0725, -69.2885, ST_SetSRID(ST_MakePoint(-69.2885, 10.0725), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '55cee657-1cbc-4e18-adaf-dcc66b1e9e51',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'este-trinitarias' LIMIT 1),
  'zone-barquisimeto', 'ET-C02', 'Corredor Comercial Norte Este Bqto',
  10.0741, -69.2873, 100, '{"north":10.075,"south":10.0732,"east":-69.2864,"west":-69.2882}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.2873, 10.0741), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '3aad222f-42a4-4b7b-aabc-cfd5301506e3', 'zone-barquisimeto',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'este-trinitarias' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-barquisimeto' AND s.slug = 'este-trinitarias' AND b.code = 'ET-C02' LIMIT 1),
  'este-trinitarias', 'Esquina Comercial Norte Este / Las Trinitarias / Los Leones (ET-C02)', 'LANDMARK', 'A 200m al norte de C.C. Las Trinitarias / Sambil Barquisimeto',
  10.0741, -69.2873, ST_SetSRID(ST_MakePoint(-69.2873, 10.0741), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-barquisimeto-av-20-centro', 'zone-barquisimeto', 'av-20-centro', 'Av. 20 / Centro Barquisimeto',
  'Av. 20 Centro', 10.0662, -69.3188, '{"north":10.0727,"south":10.0597,"east":-69.3123,"west":-69.3253}'::jsonb,
  ST_MakeEnvelope(-69.3253, 10.0597, -69.3123, 10.0727, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0a9cb819-9794-472a-ac97-6eb1861dd4ac', 'zone-barquisimeto',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'av-20-centro' LIMIT 1),
  NULL, 'av-20-centro', 'Bulevar de la Avenida 20', 'PLAZA', 'Av. 20 entre Calles 25 y 32, Barquisimeto',
  10.0662, -69.3188, ST_SetSRID(ST_MakePoint(-69.3188, 10.0662), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '621608b5-1b63-483c-a0fa-2dd9dfb51286',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'av-20-centro' LIMIT 1),
  'zone-barquisimeto', 'A2C-C01', 'Casco Central / Eje Principal Av. 20 Centro',
  10.0662, -69.3188, 100, '{"north":10.0671,"south":10.0653,"east":-69.3179,"west":-69.3197}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.3188, 10.0662), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5c51f432-4285-4613-a0f5-dc4faf51b073', 'zone-barquisimeto',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'av-20-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-barquisimeto' AND s.slug = 'av-20-centro' AND b.code = 'A2C-C01' LIMIT 1),
  'av-20-centro', 'Punto Central Av. 20 / Centro Barquisimeto (A2C-C01)', 'LANDMARK', 'Frente a Bulevar de la Avenida 20, Barquisimeto',
  10.0662, -69.3188, ST_SetSRID(ST_MakePoint(-69.3188, 10.0662), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'e6b219af-03a8-4b56-a39d-1a22aaf89ffe',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'av-20-centro' LIMIT 1),
  'zone-barquisimeto', 'A2C-C02', 'Corredor Comercial Norte Av. 20 Centro',
  10.0678, -69.3176, 100, '{"north":10.0687,"south":10.0669,"east":-69.3167,"west":-69.3185}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.3176, 10.0678), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '2fef1899-b2d3-44ec-ab17-7a2e753e55b9', 'zone-barquisimeto',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'av-20-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-barquisimeto' AND s.slug = 'av-20-centro' AND b.code = 'A2C-C02' LIMIT 1),
  'av-20-centro', 'Esquina Comercial Norte Av. 20 / Centro Barquisimeto (A2C-C02)', 'LANDMARK', 'A 200m al norte de Bulevar de la Avenida 20',
  10.0678, -69.3176, ST_SetSRID(ST_MakePoint(-69.3176, 10.0678), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-barquisimeto-oeste-obelisco', 'zone-barquisimeto', 'oeste-obelisco', 'El Obelisco / Metrópolis Oeste',
  'Oeste Bqto', 10.0628, -69.3642, '{"north":10.0693,"south":10.0563,"east":-69.3577,"west":-69.3707}'::jsonb,
  ST_MakeEnvelope(-69.3707, 10.0563, -69.3577, 10.0693, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f2c088c1-f427-4c7a-a519-15146ce6839d', 'zone-barquisimeto',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'oeste-obelisco' LIMIT 1),
  NULL, 'oeste-obelisco', 'Monumento El Obelisco / C.C. Metrópolis', 'PLAZA', 'Av. Florencio Jiménez con Av. La Salle',
  10.0628, -69.3642, ST_SetSRID(ST_MakePoint(-69.3642, 10.0628), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '446baaf7-fc6e-481b-a3f3-67f3b23b226a',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'oeste-obelisco' LIMIT 1),
  'zone-barquisimeto', 'OO-C01', 'Casco Central / Eje Principal Oeste Bqto',
  10.0628, -69.3642, 100, '{"north":10.0637,"south":10.0619,"east":-69.3633,"west":-69.3651}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.3642, 10.0628), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'b00a686b-13d3-43db-a22c-20ad3be6bf03', 'zone-barquisimeto',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'oeste-obelisco' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-barquisimeto' AND s.slug = 'oeste-obelisco' AND b.code = 'OO-C01' LIMIT 1),
  'oeste-obelisco', 'Punto Central El Obelisco / Metrópolis Oeste (OO-C01)', 'LANDMARK', 'Frente a Monumento El Obelisco / C.C. Metrópolis, Barquisimeto',
  10.0628, -69.3642, ST_SetSRID(ST_MakePoint(-69.3642, 10.0628), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '5bffefcc-59df-43bd-a5fd-77e431096fb0',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'oeste-obelisco' LIMIT 1),
  'zone-barquisimeto', 'OO-C02', 'Corredor Comercial Norte Oeste Bqto',
  10.0644, -69.363, 100, '{"north":10.0653,"south":10.0635,"east":-69.3621,"west":-69.3639}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.363, 10.0644), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'b97b7018-7ad8-4503-ad84-393f008f98ea', 'zone-barquisimeto',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'oeste-obelisco' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-barquisimeto' AND s.slug = 'oeste-obelisco' AND b.code = 'OO-C02' LIMIT 1),
  'oeste-obelisco', 'Esquina Comercial Norte El Obelisco / Metrópolis Oeste (OO-C02)', 'LANDMARK', 'A 200m al norte de Monumento El Obelisco / C.C. Metrópolis',
  10.0644, -69.363, ST_SetSRID(ST_MakePoint(-69.363, 10.0644), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-cabudare', 'state-lara', 'cabudare', 'encabudare.esmasbarato.com', '{}'::text[],
  'enCabudare', 'Cabudare', 'Cabudare', 'Lara',
  NULL, '+100', 'active', TRUE,
  '[{"id":"valle-hondo","label":"Av. Intercomunal / Valle Hondo","shortLabel":"Valle Hondo"},{"id":"centro-cabudare","label":"Casco Central de Cabudare","shortLabel":"Cabudare Centro"}]'::jsonb, 10.0292, -69.2618, '{"north":10.0642,"south":9.9942,"east":-69.2268,"west":-69.2968}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-cabudare-valle-hondo', 'zone-cabudare', 'valle-hondo', 'Av. Intercomunal / Valle Hondo',
  'Valle Hondo', 10.0365, -69.2672, '{"north":10.043,"south":10.03,"east":-69.2607,"west":-69.2737}'::jsonb,
  ST_MakeEnvelope(-69.2737, 10.03, -69.2607, 10.043, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4476d07f-b1e7-41e0-ae4e-5cd9d8496ff2', 'zone-cabudare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cabudare' AND slug = 'valle-hondo' LIMIT 1),
  NULL, 'valle-hondo', 'Farmatodo Valle Hondo Cabudare', 'RETAIL_CHAIN', 'Av. Intercomunal Barquisimeto-Acarigua',
  10.0365, -69.2672, ST_SetSRID(ST_MakePoint(-69.2672, 10.0365), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ae7ce713-2824-4583-ab14-3e63339be46d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cabudare' AND slug = 'valle-hondo' LIMIT 1),
  'zone-cabudare', 'VH-C01', 'Casco Central / Eje Principal Valle Hondo',
  10.0365, -69.2672, 100, '{"north":10.0374,"south":10.0356,"east":-69.2663,"west":-69.2681}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.2672, 10.0365), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '3393ddd8-6c3c-4a46-afab-4a40ec11c319', 'zone-cabudare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cabudare' AND slug = 'valle-hondo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-cabudare' AND s.slug = 'valle-hondo' AND b.code = 'VH-C01' LIMIT 1),
  'valle-hondo', 'Punto Central Av. Intercomunal / Valle Hondo (VH-C01)', 'LANDMARK', 'Frente a Farmatodo Valle Hondo Cabudare, Cabudare',
  10.0365, -69.2672, ST_SetSRID(ST_MakePoint(-69.2672, 10.0365), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '28379ba2-7f74-495a-a7df-6c35fa4402d8',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cabudare' AND slug = 'valle-hondo' LIMIT 1),
  'zone-cabudare', 'VH-C02', 'Corredor Comercial Norte Valle Hondo',
  10.0381, -69.266, 100, '{"north":10.039,"south":10.0372,"east":-69.2651,"west":-69.2669}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.266, 10.0381), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5dbe5ffa-efdf-41b8-a724-1a4affc21abf', 'zone-cabudare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cabudare' AND slug = 'valle-hondo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-cabudare' AND s.slug = 'valle-hondo' AND b.code = 'VH-C02' LIMIT 1),
  'valle-hondo', 'Esquina Comercial Norte Av. Intercomunal / Valle Hondo (VH-C02)', 'LANDMARK', 'A 200m al norte de Farmatodo Valle Hondo Cabudare',
  10.0381, -69.266, ST_SetSRID(ST_MakePoint(-69.266, 10.0381), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-cabudare-centro-cabudare', 'zone-cabudare', 'centro-cabudare', 'Casco Central de Cabudare',
  'Cabudare Centro', 10.0278, -69.2595, '{"north":10.0343,"south":10.0213,"east":-69.253,"west":-69.266}'::jsonb,
  ST_MakeEnvelope(-69.266, 10.0213, -69.253, 10.0343, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '09f89a84-7b14-4215-a0cb-2b410d05662f', 'zone-cabudare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cabudare' AND slug = 'centro-cabudare' LIMIT 1),
  NULL, 'centro-cabudare', 'Plaza Bolívar de Cabudare', 'PLAZA', 'Av. Libertador de Cabudare',
  10.0278, -69.2595, ST_SetSRID(ST_MakePoint(-69.2595, 10.0278), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '4c275f0d-26dc-4a67-ac7d-7dc986c23752',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cabudare' AND slug = 'centro-cabudare' LIMIT 1),
  'zone-cabudare', 'CC-C01', 'Casco Central / Eje Principal Cabudare Centro',
  10.0278, -69.2595, 100, '{"north":10.0287,"south":10.0269,"east":-69.2586,"west":-69.2604}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.2595, 10.0278), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'a92a640b-bea5-4e8a-a900-693199911bae', 'zone-cabudare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cabudare' AND slug = 'centro-cabudare' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-cabudare' AND s.slug = 'centro-cabudare' AND b.code = 'CC-C01' LIMIT 1),
  'centro-cabudare', 'Punto Central Casco Central de Cabudare (CC-C01)', 'LANDMARK', 'Frente a Plaza Bolívar de Cabudare, Cabudare',
  10.0278, -69.2595, ST_SetSRID(ST_MakePoint(-69.2595, 10.0278), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '4a44910b-0bf8-4d6b-a045-132f21b19bca',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cabudare' AND slug = 'centro-cabudare' LIMIT 1),
  'zone-cabudare', 'CC-C02', 'Corredor Comercial Norte Cabudare Centro',
  10.0294, -69.2583, 100, '{"north":10.0303,"south":10.0285,"east":-69.2574,"west":-69.2592}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.2583, 10.0294), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '42d48cc5-d4d7-47b1-a43f-7672c63ce4a2', 'zone-cabudare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cabudare' AND slug = 'centro-cabudare' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-cabudare' AND s.slug = 'centro-cabudare' AND b.code = 'CC-C02' LIMIT 1),
  'centro-cabudare', 'Esquina Comercial Norte Casco Central de Cabudare (CC-C02)', 'LANDMARK', 'A 200m al norte de Plaza Bolívar de Cabudare',
  10.0294, -69.2583, ST_SetSRID(ST_MakePoint(-69.2583, 10.0294), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-aragua', 'aragua', 'Aragua', 'Maracay',
  'enaragua.esmasbarato.com', '{}'::text[], 'active',
  10.2469, -67.5958, 70
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-maracay', 'state-aragua', 'maracay', 'enmaracay.esmasbarato.com', '{}'::text[],
  'enMaracay', 'Maracay', 'Maracay', 'Aragua',
  NULL, '+100', 'active', TRUE,
  '[{"id":"las-delicias","label":"Las Delicias / Parque Aragua","shortLabel":"Las Delicias"},{"id":"av-bolivar-mcy","label":"Av. Bolívar / Calicanto","shortLabel":"Centro Maracay"},{"id":"el-limon-cana","label":"El Limón / Caña de Azúcar","shortLabel":"El Limón"}]'::jsonb, 10.2469, -67.5958, '{"north":10.2819,"south":10.2119,"east":-67.5608,"west":-67.6308}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maracay-las-delicias', 'zone-maracay', 'las-delicias', 'Las Delicias / Parque Aragua',
  'Las Delicias', 10.2652, -67.5892, '{"north":10.2717,"south":10.2587,"east":-67.5827,"west":-67.5957}'::jsonb,
  ST_MakeEnvelope(-67.5957, 10.2587, -67.5827, 10.2717, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '941bbbde-b884-4a31-a964-ca00ace3900c', 'zone-maracay',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'las-delicias' LIMIT 1),
  NULL, 'las-delicias', 'C.C. Las Américas / Hyper Jumbo Maracay', 'MALL', 'Av. Las Delicias, Maracay',
  10.2652, -67.5892, ST_SetSRID(ST_MakePoint(-67.5892, 10.2652), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ddcb91b6-8c23-4085-a646-871453caafa6',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'las-delicias' LIMIT 1),
  'zone-maracay', 'LD-C01', 'Casco Central / Eje Principal Las Delicias',
  10.2652, -67.5892, 100, '{"north":10.2661,"south":10.2643,"east":-67.5883,"west":-67.5901}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.5892, 10.2652), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '2a854780-0ca3-45f9-afef-4aab45e58369', 'zone-maracay',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'las-delicias' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracay' AND s.slug = 'las-delicias' AND b.code = 'LD-C01' LIMIT 1),
  'las-delicias', 'Punto Central Las Delicias / Parque Aragua (LD-C01)', 'LANDMARK', 'Frente a C.C. Las Américas / Hyper Jumbo Maracay, Maracay',
  10.2652, -67.5892, ST_SetSRID(ST_MakePoint(-67.5892, 10.2652), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '2edd26c3-ea5b-4382-a839-b40e495bdc80',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'las-delicias' LIMIT 1),
  'zone-maracay', 'LD-C02', 'Corredor Comercial Norte Las Delicias',
  10.2668, -67.588, 100, '{"north":10.2677,"south":10.2659,"east":-67.5871,"west":-67.5889}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.588, 10.2668), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8c222166-87c3-46c8-a304-b010e5ef153a', 'zone-maracay',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'las-delicias' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracay' AND s.slug = 'las-delicias' AND b.code = 'LD-C02' LIMIT 1),
  'las-delicias', 'Esquina Comercial Norte Las Delicias / Parque Aragua (LD-C02)', 'LANDMARK', 'A 200m al norte de C.C. Las Américas / Hyper Jumbo Maracay',
  10.2668, -67.588, ST_SetSRID(ST_MakePoint(-67.588, 10.2668), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maracay-av-bolivar-mcy', 'zone-maracay', 'av-bolivar-mcy', 'Av. Bolívar / Calicanto',
  'Centro Maracay', 10.2478, -67.5965, '{"north":10.2543,"south":10.2413,"east":-67.59,"west":-67.603}'::jsonb,
  ST_MakeEnvelope(-67.603, 10.2413, -67.59, 10.2543, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '66a84608-510d-42c7-ac63-5f24d7fff3bf', 'zone-maracay',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'av-bolivar-mcy' LIMIT 1),
  NULL, 'av-bolivar-mcy', 'C.C. Parque Aragua / Plaza Girardot', 'MALL', 'Av. Bolívar Este, Maracay',
  10.2478, -67.5965, ST_SetSRID(ST_MakePoint(-67.5965, 10.2478), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '2a2aa1fc-2ad6-4889-ac28-daf4ed17e4c6',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'av-bolivar-mcy' LIMIT 1),
  'zone-maracay', 'ABM-C01', 'Casco Central / Eje Principal Centro Maracay',
  10.2478, -67.5965, 100, '{"north":10.2487,"south":10.2469,"east":-67.5956,"west":-67.5974}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.5965, 10.2478), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'a34088c8-67e8-4287-a132-868761a9a21e', 'zone-maracay',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'av-bolivar-mcy' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracay' AND s.slug = 'av-bolivar-mcy' AND b.code = 'ABM-C01' LIMIT 1),
  'av-bolivar-mcy', 'Punto Central Av. Bolívar / Calicanto (ABM-C01)', 'LANDMARK', 'Frente a C.C. Parque Aragua / Plaza Girardot, Maracay',
  10.2478, -67.5965, ST_SetSRID(ST_MakePoint(-67.5965, 10.2478), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'e4737817-9bd5-4301-aff0-6c9240682f2f',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'av-bolivar-mcy' LIMIT 1),
  'zone-maracay', 'ABM-C02', 'Corredor Comercial Norte Centro Maracay',
  10.2494, -67.5953, 100, '{"north":10.2503,"south":10.2485,"east":-67.5944,"west":-67.5962}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.5953, 10.2494), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'd7cbdac2-b2e9-496f-a2fa-29cf20148800', 'zone-maracay',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'av-bolivar-mcy' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracay' AND s.slug = 'av-bolivar-mcy' AND b.code = 'ABM-C02' LIMIT 1),
  'av-bolivar-mcy', 'Esquina Comercial Norte Av. Bolívar / Calicanto (ABM-C02)', 'LANDMARK', 'A 200m al norte de C.C. Parque Aragua / Plaza Girardot',
  10.2494, -67.5953, ST_SetSRID(ST_MakePoint(-67.5953, 10.2494), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maracay-el-limon-cana', 'zone-maracay', 'el-limon-cana', 'El Limón / Caña de Azúcar',
  'El Limón', 10.2895, -67.6322, '{"north":10.296,"south":10.283,"east":-67.6257,"west":-67.6387}'::jsonb,
  ST_MakeEnvelope(-67.6387, 10.283, -67.6257, 10.296, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'b9203ef0-a4fb-4769-a9e8-6bbe71f28011', 'zone-maracay',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'el-limon-cana' LIMIT 1),
  NULL, 'el-limon-cana', 'Av. Universidad de El Limón', 'LANDMARK', 'Municipio Mario Briceño Iragorry, Maracay',
  10.2895, -67.6322, ST_SetSRID(ST_MakePoint(-67.6322, 10.2895), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '59214d9e-f355-4aea-a8e4-c63ada7bb4d8',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'el-limon-cana' LIMIT 1),
  'zone-maracay', 'ELC-C01', 'Casco Central / Eje Principal El Limón',
  10.2895, -67.6322, 100, '{"north":10.2904,"south":10.2886,"east":-67.6313,"west":-67.6331}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.6322, 10.2895), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '771c215a-0a04-4563-a842-61e405913caa', 'zone-maracay',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'el-limon-cana' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracay' AND s.slug = 'el-limon-cana' AND b.code = 'ELC-C01' LIMIT 1),
  'el-limon-cana', 'Punto Central El Limón / Caña de Azúcar (ELC-C01)', 'LANDMARK', 'Frente a Av. Universidad de El Limón, Maracay',
  10.2895, -67.6322, ST_SetSRID(ST_MakePoint(-67.6322, 10.2895), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '18c31852-611d-46ef-ab21-e34c05da85d5',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'el-limon-cana' LIMIT 1),
  'zone-maracay', 'ELC-C02', 'Corredor Comercial Norte El Limón',
  10.2911, -67.631, 100, '{"north":10.292,"south":10.2902,"east":-67.6301,"west":-67.6319}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.631, 10.2911), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '880e351a-ecdd-448e-a5db-2f48a0e2f481', 'zone-maracay',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'el-limon-cana' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maracay' AND s.slug = 'el-limon-cana' AND b.code = 'ELC-C02' LIMIT 1),
  'el-limon-cana', 'Esquina Comercial Norte El Limón / Caña de Azúcar (ELC-C02)', 'LANDMARK', 'A 200m al norte de Av. Universidad de El Limón',
  10.2911, -67.631, ST_SetSRID(ST_MakePoint(-67.631, 10.2911), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-turmero-cagua', 'state-aragua', 'turmero', 'enturmero.esmasbarato.com', '{}'::text[],
  'enTurmero', 'Turmero / Cagua', 'Turmero / Cagua', 'Aragua',
  NULL, '+100', 'active', TRUE,
  '[{"id":"encrucijada-turmero","label":"La Encrucijada / Centro Turmero","shortLabel":"Turmero"},{"id":"centro-cagua","label":"Centro de Cagua / Star Center","shortLabel":"Cagua"}]'::jsonb, 10.2285, -67.4742, '{"north":10.2635,"south":10.1935,"east":-67.4392,"west":-67.5092}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-turmero-encrucijada-turmero', 'zone-turmero-cagua', 'encrucijada-turmero', 'La Encrucijada / Centro Turmero',
  'Turmero', 10.2195, -67.4685, '{"north":10.226,"south":10.213,"east":-67.462,"west":-67.475}'::jsonb,
  ST_MakeEnvelope(-67.475, 10.213, -67.462, 10.226, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '760f34da-7b61-4909-abcc-dc84de436bfd', 'zone-turmero-cagua',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-turmero-cagua' AND slug = 'encrucijada-turmero' LIMIT 1),
  NULL, 'encrucijada-turmero', 'Redoma La Encrucijada de Turmero', 'LANDMARK', 'Intercomunal Santiago Mariño, Turmero',
  10.2195, -67.4685, ST_SetSRID(ST_MakePoint(-67.4685, 10.2195), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'eb2d1a64-b7d9-489e-ac67-25e388738e9e',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-turmero-cagua' AND slug = 'encrucijada-turmero' LIMIT 1),
  'zone-turmero-cagua', 'ET-C01', 'Casco Central / Eje Principal Turmero',
  10.2195, -67.4685, 100, '{"north":10.2204,"south":10.2186,"east":-67.4676,"west":-67.4694}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.4685, 10.2195), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '795d72ab-7cc8-437c-ac3f-3f59d1ff7201', 'zone-turmero-cagua',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-turmero-cagua' AND slug = 'encrucijada-turmero' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-turmero-cagua' AND s.slug = 'encrucijada-turmero' AND b.code = 'ET-C01' LIMIT 1),
  'encrucijada-turmero', 'Punto Central La Encrucijada / Centro Turmero (ET-C01)', 'LANDMARK', 'Frente a Redoma La Encrucijada de Turmero, Turmero / Cagua',
  10.2195, -67.4685, ST_SetSRID(ST_MakePoint(-67.4685, 10.2195), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '1836ec8a-2791-4b09-ae0e-6dd25568553c',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-turmero-cagua' AND slug = 'encrucijada-turmero' LIMIT 1),
  'zone-turmero-cagua', 'ET-C02', 'Corredor Comercial Norte Turmero',
  10.2211, -67.4673, 100, '{"north":10.222,"south":10.2202,"east":-67.4664,"west":-67.4682}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.4673, 10.2211), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8aa6f2cb-da73-4ec6-af80-9e21c0048504', 'zone-turmero-cagua',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-turmero-cagua' AND slug = 'encrucijada-turmero' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-turmero-cagua' AND s.slug = 'encrucijada-turmero' AND b.code = 'ET-C02' LIMIT 1),
  'encrucijada-turmero', 'Esquina Comercial Norte La Encrucijada / Centro Turmero (ET-C02)', 'LANDMARK', 'A 200m al norte de Redoma La Encrucijada de Turmero',
  10.2211, -67.4673, ST_SetSRID(ST_MakePoint(-67.4673, 10.2211), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-turmero-centro-cagua', 'zone-turmero-cagua', 'centro-cagua', 'Centro de Cagua / Star Center',
  'Cagua', 10.1865, -67.4592, '{"north":10.193,"south":10.18,"east":-67.4527,"west":-67.4657}'::jsonb,
  ST_MakeEnvelope(-67.4657, 10.18, -67.4527, 10.193, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '504e83c7-81a6-40e8-aed0-1d1b0b80d3a8', 'zone-turmero-cagua',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-turmero-cagua' AND slug = 'centro-cagua' LIMIT 1),
  NULL, 'centro-cagua', 'C.C. Star Center Cagua', 'MALL', 'Carretera Nacional de Cagua',
  10.1865, -67.4592, ST_SetSRID(ST_MakePoint(-67.4592, 10.1865), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ccbde168-94f5-4d37-a349-391dcccaa63f',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-turmero-cagua' AND slug = 'centro-cagua' LIMIT 1),
  'zone-turmero-cagua', 'CC-C01', 'Casco Central / Eje Principal Cagua',
  10.1865, -67.4592, 100, '{"north":10.1874,"south":10.1856,"east":-67.4583,"west":-67.4601}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.4592, 10.1865), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5d237821-cbb2-44ea-af9d-983e58bdfa40', 'zone-turmero-cagua',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-turmero-cagua' AND slug = 'centro-cagua' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-turmero-cagua' AND s.slug = 'centro-cagua' AND b.code = 'CC-C01' LIMIT 1),
  'centro-cagua', 'Punto Central Centro de Cagua / Star Center (CC-C01)', 'LANDMARK', 'Frente a C.C. Star Center Cagua, Turmero / Cagua',
  10.1865, -67.4592, ST_SetSRID(ST_MakePoint(-67.4592, 10.1865), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'c397048a-a35a-4180-ad9e-16ac5bd1fb51',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-turmero-cagua' AND slug = 'centro-cagua' LIMIT 1),
  'zone-turmero-cagua', 'CC-C02', 'Corredor Comercial Norte Cagua',
  10.1881, -67.458, 100, '{"north":10.189,"south":10.1872,"east":-67.4571,"west":-67.4589}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.458, 10.1881), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ae5ea6aa-e33b-4239-ad94-88b173f8d131', 'zone-turmero-cagua',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-turmero-cagua' AND slug = 'centro-cagua' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-turmero-cagua' AND s.slug = 'centro-cagua' AND b.code = 'CC-C02' LIMIT 1),
  'centro-cagua', 'Esquina Comercial Norte Centro de Cagua / Star Center (CC-C02)', 'LANDMARK', 'A 200m al norte de C.C. Star Center Cagua',
  10.1881, -67.458, ST_SetSRID(ST_MakePoint(-67.458, 10.1881), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-la-victoria', 'state-aragua', 'la-victoria', 'enlavictoria.esmasbarato.com', '{}'::text[],
  'enLaVictoria', 'La Victoria', 'La Victoria', 'Aragua',
  NULL, '+100', 'pending', TRUE,
  '[{"id":"centro-la-victoria","label":"Av. Francisco de Loreto / Palma Center","shortLabel":"La Victoria"}]'::jsonb, 10.2278, -67.3325, '{"north":10.2628,"south":10.1928,"east":-67.2975,"west":-67.3675}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-la-victoria-centro-la-victoria', 'zone-la-victoria', 'centro-la-victoria', 'Av. Francisco de Loreto / Palma Center',
  'La Victoria', 10.2282, -67.3332, '{"north":10.2347,"south":10.2217,"east":-67.3267,"west":-67.3397}'::jsonb,
  ST_MakeEnvelope(-67.3397, 10.2217, -67.3267, 10.2347, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '61f244ef-d47d-4320-ad66-48de40d15acf', 'zone-la-victoria',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-la-victoria' AND slug = 'centro-la-victoria' LIMIT 1),
  NULL, 'centro-la-victoria', 'Plaza José Félix Ribas / Palma Center', 'PLAZA', 'Centro de La Victoria, Aragua',
  10.2282, -67.3332, ST_SetSRID(ST_MakePoint(-67.3332, 10.2282), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'a2f1eb81-f023-413d-a371-e413d13f54c7',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-la-victoria' AND slug = 'centro-la-victoria' LIMIT 1),
  'zone-la-victoria', 'CLV-C01', 'Casco Central / Eje Principal La Victoria',
  10.2282, -67.3332, 100, '{"north":10.2291,"south":10.2273,"east":-67.3323,"west":-67.3341}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.3332, 10.2282), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c7ecf68c-8201-47de-ae4d-dce68156ceb8', 'zone-la-victoria',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-la-victoria' AND slug = 'centro-la-victoria' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-la-victoria' AND s.slug = 'centro-la-victoria' AND b.code = 'CLV-C01' LIMIT 1),
  'centro-la-victoria', 'Punto Central Av. Francisco de Loreto / Palma Center (CLV-C01)', 'LANDMARK', 'Frente a Plaza José Félix Ribas / Palma Center, La Victoria',
  10.2282, -67.3332, ST_SetSRID(ST_MakePoint(-67.3332, 10.2282), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '68306bd0-5a7e-4742-a59e-ed819014a365',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-la-victoria' AND slug = 'centro-la-victoria' LIMIT 1),
  'zone-la-victoria', 'CLV-C02', 'Corredor Comercial Norte La Victoria',
  10.2298, -67.332, 100, '{"north":10.2307,"south":10.2289,"east":-67.3311,"west":-67.3329}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.332, 10.2298), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9a8e6f99-39aa-4d6c-a193-87db92fdd9e0', 'zone-la-victoria',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-la-victoria' AND slug = 'centro-la-victoria' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-la-victoria' AND s.slug = 'centro-la-victoria' AND b.code = 'CLV-C02' LIMIT 1),
  'centro-la-victoria', 'Esquina Comercial Norte Av. Francisco de Loreto / Palma Center (CLV-C02)', 'LANDMARK', 'A 200m al norte de Plaza José Félix Ribas / Palma Center',
  10.2298, -67.332, ST_SetSRID(ST_MakePoint(-67.332, 10.2298), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-anzoategui', 'anzoategui', 'Anzoátegui', 'Lechería / PLC / Barcelona',
  'enanzoategui.esmasbarato.com', '{}'::text[], 'active',
  10.1885, -64.6825, 80
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-lecheria', 'state-anzoategui', 'lecheria', 'enlecheria.esmasbarato.com', '{}'::text[],
  'enLecheria', 'Lechería / PLC', 'Lechería / Puerto La Cruz', 'Anzoátegui',
  NULL, '+100', 'active', TRUE,
  '[{"id":"principal-lecheria","label":"Av. Principal de Lechería / Plaza Mayor","shortLabel":"Lechería"},{"id":"puerto-la-cruz","label":"Paseo de la Cruz y el Mar / Centro PLC","shortLabel":"Puerto La Cruz"},{"id":"barcelona-centro","label":"Av. Fuerzas Armadas / Nueva Barcelona","shortLabel":"Barcelona"}]'::jsonb, 10.1965, -64.6915, '{"north":10.2315,"south":10.1615,"east":-64.6565,"west":-64.7265}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-lecheria-principal-lecheria', 'zone-lecheria', 'principal-lecheria', 'Av. Principal de Lechería / Plaza Mayor',
  'Lechería', 10.1942, -64.6918, '{"north":10.2007,"south":10.1877,"east":-64.6853,"west":-64.6983}'::jsonb,
  ST_MakeEnvelope(-64.6983, 10.1877, -64.6853, 10.2007, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1a14d549-593e-4141-a827-598ade0c67ea', 'zone-lecheria',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'principal-lecheria' LIMIT 1),
  NULL, 'principal-lecheria', 'C.C. Plaza Mayor Lechería', 'MALL', 'Complejo Turístico El Morro, Lechería',
  10.1942, -64.6918, ST_SetSRID(ST_MakePoint(-64.6918, 10.1942), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '7bd93290-b153-4e74-a063-f03e44920942',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'principal-lecheria' LIMIT 1),
  'zone-lecheria', 'PL-C01', 'Casco Central / Eje Principal Lechería',
  10.1942, -64.6918, 100, '{"north":10.1951,"south":10.1933,"east":-64.6909,"west":-64.6927}'::jsonb,
  ST_SetSRID(ST_MakePoint(-64.6918, 10.1942), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '52f37792-1864-43d6-ab22-60b45b9f4071', 'zone-lecheria',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'principal-lecheria' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-lecheria' AND s.slug = 'principal-lecheria' AND b.code = 'PL-C01' LIMIT 1),
  'principal-lecheria', 'Punto Central Av. Principal de Lechería / Plaza Mayor (PL-C01)', 'LANDMARK', 'Frente a C.C. Plaza Mayor Lechería, Lechería / Puerto La Cruz',
  10.1942, -64.6918, ST_SetSRID(ST_MakePoint(-64.6918, 10.1942), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '1aa60251-1b3a-45f2-ac3d-d3aca58c7033',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'principal-lecheria' LIMIT 1),
  'zone-lecheria', 'PL-C02', 'Corredor Comercial Norte Lechería',
  10.1958, -64.6906, 100, '{"north":10.1967,"south":10.1949,"east":-64.6897,"west":-64.6915}'::jsonb,
  ST_SetSRID(ST_MakePoint(-64.6906, 10.1958), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'b505670c-d552-44a4-aba8-5912e9c2ce62', 'zone-lecheria',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'principal-lecheria' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-lecheria' AND s.slug = 'principal-lecheria' AND b.code = 'PL-C02' LIMIT 1),
  'principal-lecheria', 'Esquina Comercial Norte Av. Principal de Lechería / Plaza Mayor (PL-C02)', 'LANDMARK', 'A 200m al norte de C.C. Plaza Mayor Lechería',
  10.1958, -64.6906, ST_SetSRID(ST_MakePoint(-64.6906, 10.1958), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-lecheria-puerto-la-cruz', 'zone-lecheria', 'puerto-la-cruz', 'Paseo de la Cruz y el Mar / Centro PLC',
  'Puerto La Cruz', 10.2192, -64.6328, '{"north":10.2257,"south":10.2127,"east":-64.6263,"west":-64.6393}'::jsonb,
  ST_MakeEnvelope(-64.6393, 10.2127, -64.6263, 10.2257, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '79638b53-8ebc-49ad-aa9b-d9c2b1aa1f63', 'zone-lecheria',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'puerto-la-cruz' LIMIT 1),
  NULL, 'puerto-la-cruz', 'Paseo de la Cruz y el Mar (Paseo Colón)', 'PLAZA', 'Bulevar Paseo Colón, Puerto La Cruz',
  10.2192, -64.6328, ST_SetSRID(ST_MakePoint(-64.6328, 10.2192), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'a921f7a5-03de-42f2-aa97-acfa69dbd4fd',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'puerto-la-cruz' LIMIT 1),
  'zone-lecheria', 'PLC-C01', 'Casco Central / Eje Principal Puerto La Cruz',
  10.2192, -64.6328, 100, '{"north":10.2201,"south":10.2183,"east":-64.6319,"west":-64.6337}'::jsonb,
  ST_SetSRID(ST_MakePoint(-64.6328, 10.2192), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0754977f-d86a-4b73-a601-f71ef025353a', 'zone-lecheria',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'puerto-la-cruz' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-lecheria' AND s.slug = 'puerto-la-cruz' AND b.code = 'PLC-C01' LIMIT 1),
  'puerto-la-cruz', 'Punto Central Paseo de la Cruz y el Mar / Centro PLC (PLC-C01)', 'LANDMARK', 'Frente a Paseo de la Cruz y el Mar (Paseo Colón), Lechería / Puerto La Cruz',
  10.2192, -64.6328, ST_SetSRID(ST_MakePoint(-64.6328, 10.2192), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'cb294175-d8cb-44b4-a49b-24fb8467c01d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'puerto-la-cruz' LIMIT 1),
  'zone-lecheria', 'PLC-C02', 'Corredor Comercial Norte Puerto La Cruz',
  10.2208, -64.6316, 100, '{"north":10.2217,"south":10.2199,"east":-64.6307,"west":-64.6325}'::jsonb,
  ST_SetSRID(ST_MakePoint(-64.6316, 10.2208), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'fb242602-c512-4053-a5ce-28a7785821b0', 'zone-lecheria',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'puerto-la-cruz' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-lecheria' AND s.slug = 'puerto-la-cruz' AND b.code = 'PLC-C02' LIMIT 1),
  'puerto-la-cruz', 'Esquina Comercial Norte Paseo de la Cruz y el Mar / Centro PLC (PLC-C02)', 'LANDMARK', 'A 200m al norte de Paseo de la Cruz y el Mar (Paseo Colón)',
  10.2208, -64.6316, ST_SetSRID(ST_MakePoint(-64.6316, 10.2208), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-lecheria-barcelona-centro', 'zone-lecheria', 'barcelona-centro', 'Av. Fuerzas Armadas / Nueva Barcelona',
  'Barcelona', 10.1452, -64.6828, '{"north":10.1517,"south":10.1387,"east":-64.6763,"west":-64.6893}'::jsonb,
  ST_MakeEnvelope(-64.6893, 10.1387, -64.6763, 10.1517, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9a4db1c4-1e3e-4b6b-a799-33752aeb7123', 'zone-lecheria',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'barcelona-centro' LIMIT 1),
  NULL, 'barcelona-centro', 'C.C. Puente Real Nueva Barcelona', 'MALL', 'Av. Costanera / Nueva Barcelona',
  10.1452, -64.6828, ST_SetSRID(ST_MakePoint(-64.6828, 10.1452), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '8afe613e-4fc7-47c8-a6c2-444920a85b68',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'barcelona-centro' LIMIT 1),
  'zone-lecheria', 'BC-C01', 'Casco Central / Eje Principal Barcelona',
  10.1452, -64.6828, 100, '{"north":10.1461,"south":10.1443,"east":-64.6819,"west":-64.6837}'::jsonb,
  ST_SetSRID(ST_MakePoint(-64.6828, 10.1452), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1feac34b-9af6-4965-a9db-5f793aa6491d', 'zone-lecheria',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'barcelona-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-lecheria' AND s.slug = 'barcelona-centro' AND b.code = 'BC-C01' LIMIT 1),
  'barcelona-centro', 'Punto Central Av. Fuerzas Armadas / Nueva Barcelona (BC-C01)', 'LANDMARK', 'Frente a C.C. Puente Real Nueva Barcelona, Lechería / Puerto La Cruz',
  10.1452, -64.6828, ST_SetSRID(ST_MakePoint(-64.6828, 10.1452), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '27cf5bc8-47e3-4496-ad1f-63afb693e892',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'barcelona-centro' LIMIT 1),
  'zone-lecheria', 'BC-C02', 'Corredor Comercial Norte Barcelona',
  10.1468, -64.6816, 100, '{"north":10.1477,"south":10.1459,"east":-64.6807,"west":-64.6825}'::jsonb,
  ST_SetSRID(ST_MakePoint(-64.6816, 10.1468), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ca65253e-9fea-44cd-a79d-728dbf1535eb', 'zone-lecheria',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-lecheria' AND slug = 'barcelona-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-lecheria' AND s.slug = 'barcelona-centro' AND b.code = 'BC-C02' LIMIT 1),
  'barcelona-centro', 'Esquina Comercial Norte Av. Fuerzas Armadas / Nueva Barcelona (BC-C02)', 'LANDMARK', 'A 200m al norte de C.C. Puente Real Nueva Barcelona',
  10.1468, -64.6816, ST_SetSRID(ST_MakePoint(-64.6816, 10.1468), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-el-tigre', 'state-anzoategui', 'el-tigre', 'eneltigre.esmasbarato.com', '{}'::text[],
  'enElTigre', 'El Tigre', 'El Tigre', 'Anzoátegui',
  NULL, '+100', 'pending', TRUE,
  '[{"id":"av-miranda-tigre","label":"Av. Francisco de Miranda / San Remo","shortLabel":"El Tigre"}]'::jsonb, 8.8875, -64.2455, '{"north":8.9225,"south":8.8525,"east":-64.2105,"west":-64.2805}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-el-tigre-av-miranda-tigre', 'zone-el-tigre', 'av-miranda-tigre', 'Av. Francisco de Miranda / San Remo',
  'El Tigre', 8.8892, -64.2485, '{"north":8.8957,"south":8.8827,"east":-64.242,"west":-64.255}'::jsonb,
  ST_MakeEnvelope(-64.255, 8.8827, -64.242, 8.8957, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'faa58c09-43e2-4c19-ab2b-3dc8ada49c56', 'zone-el-tigre',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-tigre' AND slug = 'av-miranda-tigre' LIMIT 1),
  NULL, 'av-miranda-tigre', 'C.C. San Remo Mall El Tigre', 'MALL', 'Av. Francisco de Miranda, El Tigre',
  8.8892, -64.2485, ST_SetSRID(ST_MakePoint(-64.2485, 8.8892), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'd537d99d-3808-4913-ada3-eb64ad13bd88',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-tigre' AND slug = 'av-miranda-tigre' LIMIT 1),
  'zone-el-tigre', 'AMT-C01', 'Casco Central / Eje Principal El Tigre',
  8.8892, -64.2485, 100, '{"north":8.8901,"south":8.8883,"east":-64.2476,"west":-64.2494}'::jsonb,
  ST_SetSRID(ST_MakePoint(-64.2485, 8.8892), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8820efe8-9e04-4f42-a0ec-6dcd3f173418', 'zone-el-tigre',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-tigre' AND slug = 'av-miranda-tigre' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-tigre' AND s.slug = 'av-miranda-tigre' AND b.code = 'AMT-C01' LIMIT 1),
  'av-miranda-tigre', 'Punto Central Av. Francisco de Miranda / San Remo (AMT-C01)', 'LANDMARK', 'Frente a C.C. San Remo Mall El Tigre, El Tigre',
  8.8892, -64.2485, ST_SetSRID(ST_MakePoint(-64.2485, 8.8892), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'c11bf640-eacd-4252-a6a2-ba6c94a62438',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-tigre' AND slug = 'av-miranda-tigre' LIMIT 1),
  'zone-el-tigre', 'AMT-C02', 'Corredor Comercial Norte El Tigre',
  8.8908, -64.2473, 100, '{"north":8.8917,"south":8.8899,"east":-64.2464,"west":-64.2482}'::jsonb,
  ST_SetSRID(ST_MakePoint(-64.2473, 8.8908), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '32ae4c5c-4078-41d3-aa2d-259f64ad4573', 'zone-el-tigre',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-tigre' AND slug = 'av-miranda-tigre' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-tigre' AND s.slug = 'av-miranda-tigre' AND b.code = 'AMT-C02' LIMIT 1),
  'av-miranda-tigre', 'Esquina Comercial Norte Av. Francisco de Miranda / San Remo (AMT-C02)', 'LANDMARK', 'A 200m al norte de C.C. San Remo Mall El Tigre',
  8.8908, -64.2473, ST_SetSRID(ST_MakePoint(-64.2473, 8.8908), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-bolivar', 'bolivar', 'Bolívar', 'Puerto Ordaz / Ciudad Guayana',
  'enbolivar.esmasbarato.com', '{}'::text[], 'active',
  8.2965, -62.7355, 90
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-puerto-ordaz', 'state-bolivar', 'puerto-ordaz', 'enpuertoordaz.esmasbarato.com', '{}'::text[],
  'enPuertoOrdaz', 'Puerto Ordaz', 'Ciudad Guayana', 'Bolívar',
  NULL, '+100', 'active', TRUE,
  '[{"id":"alta-vista-pzo","label":"Alta Vista / Orinokia Mall","shortLabel":"Alta Vista PZO"},{"id":"unare","label":"Unare II / Av. Atlántico","shortLabel":"Unare"},{"id":"san-felix","label":"Centro de San Félix / El Roble","shortLabel":"San Félix"}]'::jsonb, 8.2968, -62.7312, '{"north":8.3318,"south":8.2618,"east":-62.6962,"west":-62.7662}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-puerto-ordaz-alta-vista-pzo', 'zone-puerto-ordaz', 'alta-vista-pzo', 'Alta Vista / Orinokia Mall',
  'Alta Vista PZO', 8.2975, -62.7295, '{"north":8.304,"south":8.291,"east":-62.723,"west":-62.736}'::jsonb,
  ST_MakeEnvelope(-62.736, 8.291, -62.723, 8.304, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '7711241a-74d7-46fc-a57d-0a9cc77028d2', 'zone-puerto-ordaz',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'alta-vista-pzo' LIMIT 1),
  NULL, 'alta-vista-pzo', 'Orinokia Mall Puerto Ordaz', 'MALL', 'Av. Guayana, Alta Vista, Puerto Ordaz',
  8.2975, -62.7295, ST_SetSRID(ST_MakePoint(-62.7295, 8.2975), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '0a144fbc-0ce0-49b3-a4f8-9f328a475de1',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'alta-vista-pzo' LIMIT 1),
  'zone-puerto-ordaz', 'AVP-C01', 'Casco Central / Eje Principal Alta Vista PZO',
  8.2975, -62.7295, 100, '{"north":8.2984,"south":8.2966,"east":-62.7286,"west":-62.7304}'::jsonb,
  ST_SetSRID(ST_MakePoint(-62.7295, 8.2975), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e49d1b24-ba1d-4b71-adb6-cbc6bc3c544f', 'zone-puerto-ordaz',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'alta-vista-pzo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-puerto-ordaz' AND s.slug = 'alta-vista-pzo' AND b.code = 'AVP-C01' LIMIT 1),
  'alta-vista-pzo', 'Punto Central Alta Vista / Orinokia Mall (AVP-C01)', 'LANDMARK', 'Frente a Orinokia Mall Puerto Ordaz, Ciudad Guayana',
  8.2975, -62.7295, ST_SetSRID(ST_MakePoint(-62.7295, 8.2975), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'e032b71c-40c9-4e45-adf4-3ff7ecb29717',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'alta-vista-pzo' LIMIT 1),
  'zone-puerto-ordaz', 'AVP-C02', 'Corredor Comercial Norte Alta Vista PZO',
  8.2991, -62.7283, 100, '{"north":8.3,"south":8.2982,"east":-62.7274,"west":-62.7292}'::jsonb,
  ST_SetSRID(ST_MakePoint(-62.7283, 8.2991), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '335bd45b-fb3e-4588-a6fe-da636d61ea55', 'zone-puerto-ordaz',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'alta-vista-pzo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-puerto-ordaz' AND s.slug = 'alta-vista-pzo' AND b.code = 'AVP-C02' LIMIT 1),
  'alta-vista-pzo', 'Esquina Comercial Norte Alta Vista / Orinokia Mall (AVP-C02)', 'LANDMARK', 'A 200m al norte de Orinokia Mall Puerto Ordaz',
  8.2991, -62.7283, ST_SetSRID(ST_MakePoint(-62.7283, 8.2991), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-puerto-ordaz-unare', 'zone-puerto-ordaz', 'unare', 'Unare II / Av. Atlántico',
  'Unare', 8.2768, -62.7685, '{"north":8.2833,"south":8.2703,"east":-62.762,"west":-62.775}'::jsonb,
  ST_MakeEnvelope(-62.775, 8.2703, -62.762, 8.2833, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4c195ef3-75b6-4f2b-a18c-10b548fe7118', 'zone-puerto-ordaz',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'unare' LIMIT 1),
  NULL, 'unare', 'Zona Comercial Unare II', 'LANDMARK', 'Av. Paseo Caroní con Av. Atlántico, Puerto Ordaz',
  8.2768, -62.7685, ST_SetSRID(ST_MakePoint(-62.7685, 8.2768), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'b144f944-7685-4e6f-a358-6999f39a49a1',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'unare' LIMIT 1),
  'zone-puerto-ordaz', 'UNA-C01', 'Casco Central / Eje Principal Unare',
  8.2768, -62.7685, 100, '{"north":8.2777,"south":8.2759,"east":-62.7676,"west":-62.7694}'::jsonb,
  ST_SetSRID(ST_MakePoint(-62.7685, 8.2768), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8a27c127-2c3d-423a-aafb-44442bbec077', 'zone-puerto-ordaz',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'unare' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-puerto-ordaz' AND s.slug = 'unare' AND b.code = 'UNA-C01' LIMIT 1),
  'unare', 'Punto Central Unare II / Av. Atlántico (UNA-C01)', 'LANDMARK', 'Frente a Zona Comercial Unare II, Ciudad Guayana',
  8.2768, -62.7685, ST_SetSRID(ST_MakePoint(-62.7685, 8.2768), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '58e0663e-d5ab-4548-a352-e056e4be1937',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'unare' LIMIT 1),
  'zone-puerto-ordaz', 'UNA-C02', 'Corredor Comercial Norte Unare',
  8.2784, -62.7673, 100, '{"north":8.2793,"south":8.2775,"east":-62.7664,"west":-62.7682}'::jsonb,
  ST_SetSRID(ST_MakePoint(-62.7673, 8.2784), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0db68726-400b-45aa-a7b3-3751a6d97882', 'zone-puerto-ordaz',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'unare' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-puerto-ordaz' AND s.slug = 'unare' AND b.code = 'UNA-C02' LIMIT 1),
  'unare', 'Esquina Comercial Norte Unare II / Av. Atlántico (UNA-C02)', 'LANDMARK', 'A 200m al norte de Zona Comercial Unare II',
  8.2784, -62.7673, ST_SetSRID(ST_MakePoint(-62.7673, 8.2784), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-puerto-ordaz-san-felix', 'zone-puerto-ordaz', 'san-felix', 'Centro de San Félix / El Roble',
  'San Félix', 8.3585, -62.6562, '{"north":8.365,"south":8.352,"east":-62.6497,"west":-62.6627}'::jsonb,
  ST_MakeEnvelope(-62.6627, 8.352, -62.6497, 8.365, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '7eb6c0c3-0ed8-4eec-a85a-90d4ac2ad05a', 'zone-puerto-ordaz',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'san-felix' LIMIT 1),
  NULL, 'san-felix', 'Redoma El Dorado / Centro San Félix', 'PLAZA', 'Av. Guayana, San Félix',
  8.3585, -62.6562, ST_SetSRID(ST_MakePoint(-62.6562, 8.3585), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '70dcc5af-690e-4766-aafc-96a3acc7e959',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'san-felix' LIMIT 1),
  'zone-puerto-ordaz', 'SF-C01', 'Casco Central / Eje Principal San Félix',
  8.3585, -62.6562, 100, '{"north":8.3594,"south":8.3576,"east":-62.6553,"west":-62.6571}'::jsonb,
  ST_SetSRID(ST_MakePoint(-62.6562, 8.3585), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '6ee8f675-81d7-469d-ac90-ac4d613a6e19', 'zone-puerto-ordaz',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'san-felix' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-puerto-ordaz' AND s.slug = 'san-felix' AND b.code = 'SF-C01' LIMIT 1),
  'san-felix', 'Punto Central Centro de San Félix / El Roble (SF-C01)', 'LANDMARK', 'Frente a Redoma El Dorado / Centro San Félix, Ciudad Guayana',
  8.3585, -62.6562, ST_SetSRID(ST_MakePoint(-62.6562, 8.3585), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '810f8913-6502-4a01-ae2b-358ab5c2c62b',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'san-felix' LIMIT 1),
  'zone-puerto-ordaz', 'SF-C02', 'Corredor Comercial Norte San Félix',
  8.3601, -62.655, 100, '{"north":8.361,"south":8.3592,"east":-62.6541,"west":-62.6559}'::jsonb,
  ST_SetSRID(ST_MakePoint(-62.655, 8.3601), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '892a44f5-9a7d-42f1-aaf1-9277696c2621', 'zone-puerto-ordaz',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ordaz' AND slug = 'san-felix' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-puerto-ordaz' AND s.slug = 'san-felix' AND b.code = 'SF-C02' LIMIT 1),
  'san-felix', 'Esquina Comercial Norte Centro de San Félix / El Roble (SF-C02)', 'LANDMARK', 'A 200m al norte de Redoma El Dorado / Centro San Félix',
  8.3601, -62.655, ST_SetSRID(ST_MakePoint(-62.655, 8.3601), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-ciudad-bolivar', 'state-bolivar', 'ciudad-bolivar', 'enciudadbolivar.esmasbarato.com', '{}'::text[],
  'enCiudadBolivar', 'Ciudad Bolívar', 'Ciudad Bolívar', 'Bolívar',
  NULL, '+100', 'pending', TRUE,
  '[{"id":"paseo-meneses","label":"Paseo Meneses / Paseo Orinoco","shortLabel":"Paseo Meneses"}]'::jsonb, 8.1222, -63.5498, '{"north":8.1572,"south":8.0872,"east":-63.5148,"west":-63.5848}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-ciudad-bolivar-paseo-meneses', 'zone-ciudad-bolivar', 'paseo-meneses', 'Paseo Meneses / Paseo Orinoco',
  'Paseo Meneses', 8.1285, -63.5462, '{"north":8.135,"south":8.122,"east":-63.5397,"west":-63.5527}'::jsonb,
  ST_MakeEnvelope(-63.5527, 8.122, -63.5397, 8.135, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c970f5df-e8dd-49d3-a104-07b35647f099', 'zone-ciudad-bolivar',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-ciudad-bolivar' AND slug = 'paseo-meneses' LIMIT 1),
  NULL, 'paseo-meneses', 'Mirador Angostura / Paseo Orinoco', 'PLAZA', 'Paseo Orinoco, Ciudad Bolívar',
  8.1285, -63.5462, ST_SetSRID(ST_MakePoint(-63.5462, 8.1285), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '28e727c3-f680-4499-a32b-41677ac74e09',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-ciudad-bolivar' AND slug = 'paseo-meneses' LIMIT 1),
  'zone-ciudad-bolivar', 'PM-C01', 'Casco Central / Eje Principal Paseo Meneses',
  8.1285, -63.5462, 100, '{"north":8.1294,"south":8.1276,"east":-63.5453,"west":-63.5471}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.5462, 8.1285), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '98ad911a-36ca-4b15-a5aa-aaac08cc5edd', 'zone-ciudad-bolivar',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-ciudad-bolivar' AND slug = 'paseo-meneses' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-ciudad-bolivar' AND s.slug = 'paseo-meneses' AND b.code = 'PM-C01' LIMIT 1),
  'paseo-meneses', 'Punto Central Paseo Meneses / Paseo Orinoco (PM-C01)', 'LANDMARK', 'Frente a Mirador Angostura / Paseo Orinoco, Ciudad Bolívar',
  8.1285, -63.5462, ST_SetSRID(ST_MakePoint(-63.5462, 8.1285), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '8b62ff1a-28c9-4e29-a0d2-7fdaf90d01b1',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-ciudad-bolivar' AND slug = 'paseo-meneses' LIMIT 1),
  'zone-ciudad-bolivar', 'PM-C02', 'Corredor Comercial Norte Paseo Meneses',
  8.1301, -63.545, 100, '{"north":8.131,"south":8.1292,"east":-63.5441,"west":-63.5459}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.545, 8.1301), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '2c3ee26a-68f6-4acf-a8a3-d8c69ebd41cf', 'zone-ciudad-bolivar',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-ciudad-bolivar' AND slug = 'paseo-meneses' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-ciudad-bolivar' AND s.slug = 'paseo-meneses' AND b.code = 'PM-C02' LIMIT 1),
  'paseo-meneses', 'Esquina Comercial Norte Paseo Meneses / Paseo Orinoco (PM-C02)', 'LANDMARK', 'A 200m al norte de Mirador Angostura / Paseo Orinoco',
  8.1301, -63.545, ST_SetSRID(ST_MakePoint(-63.545, 8.1301), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-nueva-esparta', 'nueva-esparta', 'Nueva Esparta', 'Isla de Margarita',
  'ennuevaesparta.esmasbarato.com', ARRAY['enmargarita.esmasbarato.com']::text[], 'active',
  10.9971, -63.8613, 100
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-margarita', 'state-nueva-esparta', 'porlamar', 'enporlamar.esmasbarato.com', '{}'::text[],
  'enPorlamar', 'Porlamar / Pampatar', 'Porlamar / Pampatar', 'Nueva Esparta',
  NULL, '+100', 'active', TRUE,
  '[{"id":"pampatar-sambil","label":"Pampatar / Jorge Coll / Sambil","shortLabel":"Pampatar"},{"id":"cuatro-de-mayo","label":"Av. 4 de Mayo / Santiago Mariño","shortLabel":"Porlamar"},{"id":"juan-griego","label":"Juan Griego Centro","shortLabel":"Juan Griego"}]'::jsonb, 10.9785, -63.8352, '{"north":11.0135,"south":10.9435,"east":-63.8002,"west":-63.8702}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-porlamar-pampatar-sambil', 'zone-margarita', 'pampatar-sambil', 'Pampatar / Jorge Coll / Sambil',
  'Pampatar', 10.9968, -63.8135, '{"north":11.0033,"south":10.9903,"east":-63.807,"west":-63.82}'::jsonb,
  ST_MakeEnvelope(-63.82, 10.9903, -63.807, 11.0033, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9de6d07d-186f-472a-ad78-6183648fb688', 'zone-margarita',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'pampatar-sambil' LIMIT 1),
  NULL, 'pampatar-sambil', 'Centro Sambil Margarita', 'MALL', 'Av. Jóvito Villalba, Pampatar',
  10.9968, -63.8135, ST_SetSRID(ST_MakePoint(-63.8135, 10.9968), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'b37ad54d-fbf3-41e5-a020-765b5a4762c8',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'pampatar-sambil' LIMIT 1),
  'zone-margarita', 'PS-C01', 'Casco Central / Eje Principal Pampatar',
  10.9968, -63.8135, 100, '{"north":10.9977,"south":10.9959,"east":-63.8126,"west":-63.8144}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.8135, 10.9968), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '43ca4045-182a-4a3f-a22a-7db68408655d', 'zone-margarita',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'pampatar-sambil' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-margarita' AND s.slug = 'pampatar-sambil' AND b.code = 'PS-C01' LIMIT 1),
  'pampatar-sambil', 'Punto Central Pampatar / Jorge Coll / Sambil (PS-C01)', 'LANDMARK', 'Frente a Centro Sambil Margarita, Porlamar / Pampatar',
  10.9968, -63.8135, ST_SetSRID(ST_MakePoint(-63.8135, 10.9968), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'dad83e07-f9a7-4650-a35c-d18a43448b92',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'pampatar-sambil' LIMIT 1),
  'zone-margarita', 'PS-C02', 'Corredor Comercial Norte Pampatar',
  10.9984, -63.8123, 100, '{"north":10.9993,"south":10.9975,"east":-63.8114,"west":-63.8132}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.8123, 10.9984), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'bd829479-4c02-4a63-a0a4-ab7182dcd7c5', 'zone-margarita',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'pampatar-sambil' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-margarita' AND s.slug = 'pampatar-sambil' AND b.code = 'PS-C02' LIMIT 1),
  'pampatar-sambil', 'Esquina Comercial Norte Pampatar / Jorge Coll / Sambil (PS-C02)', 'LANDMARK', 'A 200m al norte de Centro Sambil Margarita',
  10.9984, -63.8123, ST_SetSRID(ST_MakePoint(-63.8123, 10.9984), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-porlamar-cuatro-de-mayo', 'zone-margarita', 'cuatro-de-mayo', 'Av. 4 de Mayo / Santiago Mariño',
  'Porlamar', 10.9612, -63.8482, '{"north":10.9677,"south":10.9547,"east":-63.8417,"west":-63.8547}'::jsonb,
  ST_MakeEnvelope(-63.8547, 10.9547, -63.8417, 10.9677, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c43fe648-5c4c-46e9-a1de-c5c1a6394c15', 'zone-margarita',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'cuatro-de-mayo' LIMIT 1),
  NULL, 'cuatro-de-mayo', 'Bulevar Av. Santiago Mariño / 4 de Mayo', 'PLAZA', 'Av. 4 de Mayo, Porlamar',
  10.9612, -63.8482, ST_SetSRID(ST_MakePoint(-63.8482, 10.9612), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '6f875fbf-b247-4901-a9c9-f5c7a7d20de0',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'cuatro-de-mayo' LIMIT 1),
  'zone-margarita', 'CDM-C01', 'Casco Central / Eje Principal Porlamar',
  10.9612, -63.8482, 100, '{"north":10.9621,"south":10.9603,"east":-63.8473,"west":-63.8491}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.8482, 10.9612), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '83ed3732-622a-41eb-aa1c-5814fab863b1', 'zone-margarita',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'cuatro-de-mayo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-margarita' AND s.slug = 'cuatro-de-mayo' AND b.code = 'CDM-C01' LIMIT 1),
  'cuatro-de-mayo', 'Punto Central Av. 4 de Mayo / Santiago Mariño (CDM-C01)', 'LANDMARK', 'Frente a Bulevar Av. Santiago Mariño / 4 de Mayo, Porlamar / Pampatar',
  10.9612, -63.8482, ST_SetSRID(ST_MakePoint(-63.8482, 10.9612), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '92b9ba7e-0bfb-4066-a5b8-77d0e6d09257',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'cuatro-de-mayo' LIMIT 1),
  'zone-margarita', 'CDM-C02', 'Corredor Comercial Norte Porlamar',
  10.9628, -63.847, 100, '{"north":10.9637,"south":10.9619,"east":-63.8461,"west":-63.8479}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.847, 10.9628), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4e19063c-8768-4336-aacd-e9bfcd05feda', 'zone-margarita',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'cuatro-de-mayo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-margarita' AND s.slug = 'cuatro-de-mayo' AND b.code = 'CDM-C02' LIMIT 1),
  'cuatro-de-mayo', 'Esquina Comercial Norte Av. 4 de Mayo / Santiago Mariño (CDM-C02)', 'LANDMARK', 'A 200m al norte de Bulevar Av. Santiago Mariño / 4 de Mayo',
  10.9628, -63.847, ST_SetSRID(ST_MakePoint(-63.847, 10.9628), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-porlamar-juan-griego', 'zone-margarita', 'juan-griego', 'Juan Griego Centro',
  'Juan Griego', 11.0815, -63.9655, '{"north":11.088,"south":11.075,"east":-63.959,"west":-63.972}'::jsonb,
  ST_MakeEnvelope(-63.972, 11.075, -63.959, 11.088, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'a273ee55-04e3-490f-a499-d5d134c0916d', 'zone-margarita',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'juan-griego' LIMIT 1),
  NULL, 'juan-griego', 'Bahía y Bulevar Comercial de Juan Griego', 'PLAZA', 'Calle La Marina, Juan Griego',
  11.0815, -63.9655, ST_SetSRID(ST_MakePoint(-63.9655, 11.0815), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '5be42086-77d6-47dd-ae17-76abb0d75e47',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'juan-griego' LIMIT 1),
  'zone-margarita', 'JG-C01', 'Casco Central / Eje Principal Juan Griego',
  11.0815, -63.9655, 100, '{"north":11.0824,"south":11.0806,"east":-63.9646,"west":-63.9664}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.9655, 11.0815), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9ee27c39-ab74-4ac8-acac-78f059c7dbbb', 'zone-margarita',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'juan-griego' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-margarita' AND s.slug = 'juan-griego' AND b.code = 'JG-C01' LIMIT 1),
  'juan-griego', 'Punto Central Juan Griego Centro (JG-C01)', 'LANDMARK', 'Frente a Bahía y Bulevar Comercial de Juan Griego, Porlamar / Pampatar',
  11.0815, -63.9655, ST_SetSRID(ST_MakePoint(-63.9655, 11.0815), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '19553a67-3d61-461a-a4c1-7ad9841eb459',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'juan-griego' LIMIT 1),
  'zone-margarita', 'JG-C02', 'Corredor Comercial Norte Juan Griego',
  11.0831, -63.9643, 100, '{"north":11.084,"south":11.0822,"east":-63.9634,"west":-63.9652}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.9643, 11.0831), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '07116448-ec90-4ccd-a130-d3be026ce8f1', 'zone-margarita',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-margarita' AND slug = 'juan-griego' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-margarita' AND s.slug = 'juan-griego' AND b.code = 'JG-C02' LIMIT 1),
  'juan-griego', 'Esquina Comercial Norte Juan Griego Centro (JG-C02)', 'LANDMARK', 'A 200m al norte de Bahía y Bulevar Comercial de Juan Griego',
  11.0831, -63.9643, ST_SetSRID(ST_MakePoint(-63.9643, 11.0831), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-tachira', 'tachira', 'Táchira', 'San Cristóbal',
  'entachira.esmasbarato.com', '{}'::text[], 'active',
  7.7669, -72.225, 110
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-san-cristobal', 'state-tachira', 'san-cristobal', 'ensancristobal.esmasbarato.com', '{}'::text[],
  'enSanCristobal', 'San Cristóbal', 'San Cristóbal', 'Táchira',
  NULL, '+100', 'active', TRUE,
  '[{"id":"barrio-obrero","label":"Barrio Obrero / Plaza Los Mangos","shortLabel":"Barrio Obrero"},{"id":"la-concordia-sambil","label":"La Concordia / Sambil San Cristóbal","shortLabel":"La Concordia"},{"id":"septima-avenida-sc","label":"Séptima Avenida / Centro SC","shortLabel":"Centro SC"}]'::jsonb, 7.7682, -72.2225, '{"north":7.8032,"south":7.7332,"east":-72.1875,"west":-72.2575}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-cristobal-barrio-obrero', 'zone-san-cristobal', 'barrio-obrero', 'Barrio Obrero / Plaza Los Mangos',
  'Barrio Obrero', 7.7715, -72.2168, '{"north":7.778,"south":7.765,"east":-72.2103,"west":-72.2233}'::jsonb,
  ST_MakeEnvelope(-72.2233, 7.765, -72.2103, 7.778, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f250a584-e5e2-43e3-a225-b5fd645c598a', 'zone-san-cristobal',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'barrio-obrero' LIMIT 1),
  NULL, 'barrio-obrero', 'Plaza Los Mangos de Barrio Obrero', 'PLAZA', 'Carrera 22 con Calle 11, Barrio Obrero, San Cristóbal',
  7.7715, -72.2168, ST_SetSRID(ST_MakePoint(-72.2168, 7.7715), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'aaa32139-81f0-422b-a37d-20ae76986e0a',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'barrio-obrero' LIMIT 1),
  'zone-san-cristobal', 'BO-C01', 'Casco Central / Eje Principal Barrio Obrero',
  7.7715, -72.2168, 100, '{"north":7.7724,"south":7.7706,"east":-72.2159,"west":-72.2177}'::jsonb,
  ST_SetSRID(ST_MakePoint(-72.2168, 7.7715), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'da8c636d-5005-4d6d-ae14-f43a455db4f6', 'zone-san-cristobal',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'barrio-obrero' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-cristobal' AND s.slug = 'barrio-obrero' AND b.code = 'BO-C01' LIMIT 1),
  'barrio-obrero', 'Punto Central Barrio Obrero / Plaza Los Mangos (BO-C01)', 'LANDMARK', 'Frente a Plaza Los Mangos de Barrio Obrero, San Cristóbal',
  7.7715, -72.2168, ST_SetSRID(ST_MakePoint(-72.2168, 7.7715), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '26c004f8-9948-44db-a28d-d538564a9da5',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'barrio-obrero' LIMIT 1),
  'zone-san-cristobal', 'BO-C02', 'Corredor Comercial Norte Barrio Obrero',
  7.7731, -72.2156, 100, '{"north":7.774,"south":7.7722,"east":-72.2147,"west":-72.2165}'::jsonb,
  ST_SetSRID(ST_MakePoint(-72.2156, 7.7731), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'a26a9432-2670-4e78-ad07-f3e4505fcb23', 'zone-san-cristobal',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'barrio-obrero' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-cristobal' AND s.slug = 'barrio-obrero' AND b.code = 'BO-C02' LIMIT 1),
  'barrio-obrero', 'Esquina Comercial Norte Barrio Obrero / Plaza Los Mangos (BO-C02)', 'LANDMARK', 'A 200m al norte de Plaza Los Mangos de Barrio Obrero',
  7.7731, -72.2156, ST_SetSRID(ST_MakePoint(-72.2156, 7.7731), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-cristobal-la-concordia-sambil', 'zone-san-cristobal', 'la-concordia-sambil', 'La Concordia / Sambil San Cristóbal',
  'La Concordia', 7.7568, -72.2315, '{"north":7.7633,"south":7.7503,"east":-72.225,"west":-72.238}'::jsonb,
  ST_MakeEnvelope(-72.238, 7.7503, -72.225, 7.7633, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '54ce62af-817f-4a71-adbb-f06655b069b8', 'zone-san-cristobal',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'la-concordia-sambil' LIMIT 1),
  NULL, 'la-concordia-sambil', 'Centro Sambil San Cristóbal', 'MALL', 'Autopista San Cristóbal - La Fría, Táchira',
  7.7568, -72.2315, ST_SetSRID(ST_MakePoint(-72.2315, 7.7568), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '09b320b7-743a-4512-a074-6fbf47e0478f',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'la-concordia-sambil' LIMIT 1),
  'zone-san-cristobal', 'LCS-C01', 'Casco Central / Eje Principal La Concordia',
  7.7568, -72.2315, 100, '{"north":7.7577,"south":7.7559,"east":-72.2306,"west":-72.2324}'::jsonb,
  ST_SetSRID(ST_MakePoint(-72.2315, 7.7568), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '430c77db-14fc-4242-ab01-e9f22e1a7a07', 'zone-san-cristobal',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'la-concordia-sambil' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-cristobal' AND s.slug = 'la-concordia-sambil' AND b.code = 'LCS-C01' LIMIT 1),
  'la-concordia-sambil', 'Punto Central La Concordia / Sambil San Cristóbal (LCS-C01)', 'LANDMARK', 'Frente a Centro Sambil San Cristóbal, San Cristóbal',
  7.7568, -72.2315, ST_SetSRID(ST_MakePoint(-72.2315, 7.7568), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '0521bdd5-bb3d-4912-a6c6-ee1088d050d7',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'la-concordia-sambil' LIMIT 1),
  'zone-san-cristobal', 'LCS-C02', 'Corredor Comercial Norte La Concordia',
  7.7584, -72.2303, 100, '{"north":7.7593,"south":7.7575,"east":-72.2294,"west":-72.2312}'::jsonb,
  ST_SetSRID(ST_MakePoint(-72.2303, 7.7584), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8eb701b7-ac28-42be-af87-062d01b40bc6', 'zone-san-cristobal',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'la-concordia-sambil' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-cristobal' AND s.slug = 'la-concordia-sambil' AND b.code = 'LCS-C02' LIMIT 1),
  'la-concordia-sambil', 'Esquina Comercial Norte La Concordia / Sambil San Cristóbal (LCS-C02)', 'LANDMARK', 'A 200m al norte de Centro Sambil San Cristóbal',
  7.7584, -72.2303, ST_SetSRID(ST_MakePoint(-72.2303, 7.7584), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-cristobal-septima-avenida-sc', 'zone-san-cristobal', 'septima-avenida-sc', 'Séptima Avenida / Centro SC',
  'Centro SC', 7.7665, -72.2288, '{"north":7.773,"south":7.76,"east":-72.2223,"west":-72.2353}'::jsonb,
  ST_MakeEnvelope(-72.2353, 7.76, -72.2223, 7.773, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f63421ad-cc70-4916-a9fd-5a9756996764', 'zone-san-cristobal',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'septima-avenida-sc' LIMIT 1),
  NULL, 'septima-avenida-sc', 'Plaza Bolívar / Séptima Avenida', 'PLAZA', '7ma Avenida, Centro de San Cristóbal',
  7.7665, -72.2288, ST_SetSRID(ST_MakePoint(-72.2288, 7.7665), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'b0c40e5b-8e88-4274-aa41-b23073370c7d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'septima-avenida-sc' LIMIT 1),
  'zone-san-cristobal', 'SAS-C01', 'Casco Central / Eje Principal Centro SC',
  7.7665, -72.2288, 100, '{"north":7.7674,"south":7.7656,"east":-72.2279,"west":-72.2297}'::jsonb,
  ST_SetSRID(ST_MakePoint(-72.2288, 7.7665), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e93480d7-b4a5-42d2-aff7-132f60b279d2', 'zone-san-cristobal',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'septima-avenida-sc' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-cristobal' AND s.slug = 'septima-avenida-sc' AND b.code = 'SAS-C01' LIMIT 1),
  'septima-avenida-sc', 'Punto Central Séptima Avenida / Centro SC (SAS-C01)', 'LANDMARK', 'Frente a Plaza Bolívar / Séptima Avenida, San Cristóbal',
  7.7665, -72.2288, ST_SetSRID(ST_MakePoint(-72.2288, 7.7665), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'eee12ec0-c4f5-4993-aa22-cb79492eb4df',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'septima-avenida-sc' LIMIT 1),
  'zone-san-cristobal', 'SAS-C02', 'Corredor Comercial Norte Centro SC',
  7.7681, -72.2276, 100, '{"north":7.769,"south":7.7672,"east":-72.2267,"west":-72.2285}'::jsonb,
  ST_SetSRID(ST_MakePoint(-72.2276, 7.7681), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1c0773f4-e2ab-45fa-af81-0b4a6bfb050b', 'zone-san-cristobal',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-cristobal' AND slug = 'septima-avenida-sc' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-cristobal' AND s.slug = 'septima-avenida-sc' AND b.code = 'SAS-C02' LIMIT 1),
  'septima-avenida-sc', 'Esquina Comercial Norte Séptima Avenida / Centro SC (SAS-C02)', 'LANDMARK', 'A 200m al norte de Plaza Bolívar / Séptima Avenida',
  7.7681, -72.2276, ST_SetSRID(ST_MakePoint(-72.2276, 7.7681), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-frontera-tachira', 'state-tachira', 'san-antonio-tachira', 'ensanantoniotachira.esmasbarato.com', '{}'::text[],
  'enSanAntonio', 'San Antonio / Táriba', 'San Antonio del Táchira', 'Táchira',
  NULL, '+100', 'pending', TRUE,
  '[{"id":"av-venezuela-frontera","label":"Av. Venezuela / Aduana Principal","shortLabel":"San Antonio"},{"id":"tariba-centro","label":"Basílica y Centro de Táriba","shortLabel":"Táriba"}]'::jsonb, 7.8145, -72.443, '{"north":7.8495,"south":7.7795,"east":-72.408,"west":-72.478}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-antonio-tachira-av-venezuela-frontera', 'zone-frontera-tachira', 'av-venezuela-frontera', 'Av. Venezuela / Aduana Principal',
  'San Antonio', 7.8162, -72.4452, '{"north":7.8227,"south":7.8097,"east":-72.4387,"west":-72.4517}'::jsonb,
  ST_MakeEnvelope(-72.4517, 7.8097, -72.4387, 7.8227, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '371db93d-102c-425f-a106-e76770122067', 'zone-frontera-tachira',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-frontera-tachira' AND slug = 'av-venezuela-frontera' LIMIT 1),
  NULL, 'av-venezuela-frontera', 'Av. Venezuela de San Antonio del Táchira', 'LANDMARK', 'Corredor Comercial Fronterizo, San Antonio',
  7.8162, -72.4452, ST_SetSRID(ST_MakePoint(-72.4452, 7.8162), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '9555f565-7d34-4979-aa47-fb1881b8664d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-frontera-tachira' AND slug = 'av-venezuela-frontera' LIMIT 1),
  'zone-frontera-tachira', 'AVF-C01', 'Casco Central / Eje Principal San Antonio',
  7.8162, -72.4452, 100, '{"north":7.8171,"south":7.8153,"east":-72.4443,"west":-72.4461}'::jsonb,
  ST_SetSRID(ST_MakePoint(-72.4452, 7.8162), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'a2e9b153-80a7-415e-a14b-5fe6cb9f1059', 'zone-frontera-tachira',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-frontera-tachira' AND slug = 'av-venezuela-frontera' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-frontera-tachira' AND s.slug = 'av-venezuela-frontera' AND b.code = 'AVF-C01' LIMIT 1),
  'av-venezuela-frontera', 'Punto Central Av. Venezuela / Aduana Principal (AVF-C01)', 'LANDMARK', 'Frente a Av. Venezuela de San Antonio del Táchira, San Antonio del Táchira',
  7.8162, -72.4452, ST_SetSRID(ST_MakePoint(-72.4452, 7.8162), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '0cfb77de-e989-47b6-ac5f-fd9e06e95103',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-frontera-tachira' AND slug = 'av-venezuela-frontera' LIMIT 1),
  'zone-frontera-tachira', 'AVF-C02', 'Corredor Comercial Norte San Antonio',
  7.8178, -72.444, 100, '{"north":7.8187,"south":7.8169,"east":-72.4431,"west":-72.4449}'::jsonb,
  ST_SetSRID(ST_MakePoint(-72.444, 7.8178), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4caa8609-a84f-4e0a-ad8b-8ca366dc92db', 'zone-frontera-tachira',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-frontera-tachira' AND slug = 'av-venezuela-frontera' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-frontera-tachira' AND s.slug = 'av-venezuela-frontera' AND b.code = 'AVF-C02' LIMIT 1),
  'av-venezuela-frontera', 'Esquina Comercial Norte Av. Venezuela / Aduana Principal (AVF-C02)', 'LANDMARK', 'A 200m al norte de Av. Venezuela de San Antonio del Táchira',
  7.8178, -72.444, ST_SetSRID(ST_MakePoint(-72.444, 7.8178), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-antonio-tachira-tariba-centro', 'zone-frontera-tachira', 'tariba-centro', 'Basílica y Centro de Táriba',
  'Táriba', 7.8188, -72.2242, '{"north":7.8253,"south":7.8123,"east":-72.2177,"west":-72.2307}'::jsonb,
  ST_MakeEnvelope(-72.2307, 7.8123, -72.2177, 7.8253, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f3aa7a12-3d6d-473f-a6f4-eebeb4cd27e7', 'zone-frontera-tachira',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-frontera-tachira' AND slug = 'tariba-centro' LIMIT 1),
  NULL, 'tariba-centro', 'Basílica de Nuestra Señora de la Consolación', 'PLAZA', 'Carrera 5, Táriba',
  7.8188, -72.2242, ST_SetSRID(ST_MakePoint(-72.2242, 7.8188), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '83f2e464-11aa-42ae-a0f4-c2205f35525b',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-frontera-tachira' AND slug = 'tariba-centro' LIMIT 1),
  'zone-frontera-tachira', 'TC-C01', 'Casco Central / Eje Principal Táriba',
  7.8188, -72.2242, 100, '{"north":7.8197,"south":7.8179,"east":-72.2233,"west":-72.2251}'::jsonb,
  ST_SetSRID(ST_MakePoint(-72.2242, 7.8188), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5fd0a1e6-2a86-493d-acad-52427eafb557', 'zone-frontera-tachira',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-frontera-tachira' AND slug = 'tariba-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-frontera-tachira' AND s.slug = 'tariba-centro' AND b.code = 'TC-C01' LIMIT 1),
  'tariba-centro', 'Punto Central Basílica y Centro de Táriba (TC-C01)', 'LANDMARK', 'Frente a Basílica de Nuestra Señora de la Consolación, San Antonio del Táchira',
  7.8188, -72.2242, ST_SetSRID(ST_MakePoint(-72.2242, 7.8188), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '530eae03-b48f-4fb9-aa3e-f4fab2023fe4',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-frontera-tachira' AND slug = 'tariba-centro' LIMIT 1),
  'zone-frontera-tachira', 'TC-C02', 'Corredor Comercial Norte Táriba',
  7.8204, -72.223, 100, '{"north":7.8213,"south":7.8195,"east":-72.2221,"west":-72.2239}'::jsonb,
  ST_SetSRID(ST_MakePoint(-72.223, 7.8204), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'fb12d458-90c2-47f8-a625-2a449cedccd0', 'zone-frontera-tachira',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-frontera-tachira' AND slug = 'tariba-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-frontera-tachira' AND s.slug = 'tariba-centro' AND b.code = 'TC-C02' LIMIT 1),
  'tariba-centro', 'Esquina Comercial Norte Basílica y Centro de Táriba (TC-C02)', 'LANDMARK', 'A 200m al norte de Basílica de Nuestra Señora de la Consolación',
  7.8204, -72.223, ST_SetSRID(ST_MakePoint(-72.223, 7.8204), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-merida', 'merida', 'Mérida', 'Mérida',
  'enmerida.esmasbarato.com', '{}'::text[], 'active',
  8.5897, -71.1561, 120
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-merida-ciudad', 'state-merida', 'merida-ciudad', 'enmeridaciudad.esmasbarato.com', '{}'::text[],
  'enMerida', 'Mérida / Ejido', 'Mérida', 'Mérida',
  NULL, '+100', 'active', TRUE,
  '[{"id":"las-americas-merida","label":"Av. Las Américas / Rodeo Plaza","shortLabel":"Las Américas"},{"id":"centro-merida","label":"Plaza Bolívar / Teleférico Mukumbarí","shortLabel":"Centro Mérida"},{"id":"ejido-merida","label":"Ejido / Av. Centenario","shortLabel":"Ejido"}]'::jsonb, 8.5897, -71.1561, '{"north":8.6247,"south":8.5547,"east":-71.1211,"west":-71.1911}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-merida-ciudad-las-americas-merida', 'zone-merida-ciudad', 'las-americas-merida', 'Av. Las Américas / Rodeo Plaza',
  'Las Américas', 8.5795, -71.1682, '{"north":8.586,"south":8.573,"east":-71.1617,"west":-71.1747}'::jsonb,
  ST_MakeEnvelope(-71.1747, 8.573, -71.1617, 8.586, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '58ce047a-f11f-43d8-a6c1-9dd54811d1dc', 'zone-merida-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'las-americas-merida' LIMIT 1),
  NULL, 'las-americas-merida', 'C.C. Rodeo Plaza / Mercado Principal de Mérida', 'MALL', 'Av. Las Américas, Mérida',
  8.5795, -71.1682, ST_SetSRID(ST_MakePoint(-71.1682, 8.5795), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '07fd9f5b-8402-4190-a1d4-72e32177c24d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'las-americas-merida' LIMIT 1),
  'zone-merida-ciudad', 'LAM-C01', 'Casco Central / Eje Principal Las Américas',
  8.5795, -71.1682, 100, '{"north":8.5804,"south":8.5786,"east":-71.1673,"west":-71.1691}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.1682, 8.5795), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '585deb9d-80c4-4972-a8e1-edad5a438200', 'zone-merida-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'las-americas-merida' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-merida-ciudad' AND s.slug = 'las-americas-merida' AND b.code = 'LAM-C01' LIMIT 1),
  'las-americas-merida', 'Punto Central Av. Las Américas / Rodeo Plaza (LAM-C01)', 'LANDMARK', 'Frente a C.C. Rodeo Plaza / Mercado Principal de Mérida, Mérida',
  8.5795, -71.1682, ST_SetSRID(ST_MakePoint(-71.1682, 8.5795), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '7b23d6fd-4018-4e26-acf4-b8a27e201f01',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'las-americas-merida' LIMIT 1),
  'zone-merida-ciudad', 'LAM-C02', 'Corredor Comercial Norte Las Américas',
  8.5811, -71.167, 100, '{"north":8.582,"south":8.5802,"east":-71.1661,"west":-71.1679}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.167, 8.5811), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'afcf373b-ba62-4958-ad14-6fc3a3870054', 'zone-merida-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'las-americas-merida' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-merida-ciudad' AND s.slug = 'las-americas-merida' AND b.code = 'LAM-C02' LIMIT 1),
  'las-americas-merida', 'Esquina Comercial Norte Av. Las Américas / Rodeo Plaza (LAM-C02)', 'LANDMARK', 'A 200m al norte de C.C. Rodeo Plaza / Mercado Principal de Mérida',
  8.5811, -71.167, ST_SetSRID(ST_MakePoint(-71.167, 8.5811), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-merida-ciudad-centro-merida', 'zone-merida-ciudad', 'centro-merida', 'Plaza Bolívar / Teleférico Mukumbarí',
  'Centro Mérida', 8.5978, -71.1442, '{"north":8.6043,"south":8.5913,"east":-71.1377,"west":-71.1507}'::jsonb,
  ST_MakeEnvelope(-71.1507, 8.5913, -71.1377, 8.6043, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '823c5467-c37f-43e1-ac58-712534b9f49f', 'zone-merida-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'centro-merida' LIMIT 1),
  NULL, 'centro-merida', 'Estación Barinitas Teleférico Mukumbarí', 'PLAZA', 'Plaza Las Heroínas, Mérida',
  8.5978, -71.1442, ST_SetSRID(ST_MakePoint(-71.1442, 8.5978), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ccf4cec2-9a61-40bd-ab48-f3f0fc2b1488',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'centro-merida' LIMIT 1),
  'zone-merida-ciudad', 'CM-C01', 'Casco Central / Eje Principal Centro Mérida',
  8.5978, -71.1442, 100, '{"north":8.5987,"south":8.5969,"east":-71.1433,"west":-71.1451}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.1442, 8.5978), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1c30d5f3-55b7-4b74-ab18-f3dba7327a4b', 'zone-merida-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'centro-merida' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-merida-ciudad' AND s.slug = 'centro-merida' AND b.code = 'CM-C01' LIMIT 1),
  'centro-merida', 'Punto Central Plaza Bolívar / Teleférico Mukumbarí (CM-C01)', 'LANDMARK', 'Frente a Estación Barinitas Teleférico Mukumbarí, Mérida',
  8.5978, -71.1442, ST_SetSRID(ST_MakePoint(-71.1442, 8.5978), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'd7e87f7b-f7cc-46d0-a26a-cb71b42c0bae',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'centro-merida' LIMIT 1),
  'zone-merida-ciudad', 'CM-C02', 'Corredor Comercial Norte Centro Mérida',
  8.5994, -71.143, 100, '{"north":8.6003,"south":8.5985,"east":-71.1421,"west":-71.1439}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.143, 8.5994), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '18a5b37c-5675-4b1e-a122-3bf047b34d18', 'zone-merida-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'centro-merida' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-merida-ciudad' AND s.slug = 'centro-merida' AND b.code = 'CM-C02' LIMIT 1),
  'centro-merida', 'Esquina Comercial Norte Plaza Bolívar / Teleférico Mukumbarí (CM-C02)', 'LANDMARK', 'A 200m al norte de Estación Barinitas Teleférico Mukumbarí',
  8.5994, -71.143, ST_SetSRID(ST_MakePoint(-71.143, 8.5994), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-merida-ciudad-ejido-merida', 'zone-merida-ciudad', 'ejido-merida', 'Ejido / Av. Centenario',
  'Ejido', 8.5465, -71.2408, '{"north":8.553,"south":8.54,"east":-71.2343,"west":-71.2473}'::jsonb,
  ST_MakeEnvelope(-71.2473, 8.54, -71.2343, 8.553, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '19d513a2-fddd-441a-aaa0-bb08023bc526', 'zone-merida-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'ejido-merida' LIMIT 1),
  NULL, 'ejido-merida', 'C.C. Centenario de Ejido', 'MALL', 'Av. Centenario, Ejido',
  8.5465, -71.2408, ST_SetSRID(ST_MakePoint(-71.2408, 8.5465), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '143a2ab5-bc5d-4d93-a986-b7d7175afa80',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'ejido-merida' LIMIT 1),
  'zone-merida-ciudad', 'EM-C01', 'Casco Central / Eje Principal Ejido',
  8.5465, -71.2408, 100, '{"north":8.5474,"south":8.5456,"east":-71.2399,"west":-71.2417}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.2408, 8.5465), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9bc4285d-c659-49b7-a61a-6fa7dfe3f809', 'zone-merida-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'ejido-merida' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-merida-ciudad' AND s.slug = 'ejido-merida' AND b.code = 'EM-C01' LIMIT 1),
  'ejido-merida', 'Punto Central Ejido / Av. Centenario (EM-C01)', 'LANDMARK', 'Frente a C.C. Centenario de Ejido, Mérida',
  8.5465, -71.2408, ST_SetSRID(ST_MakePoint(-71.2408, 8.5465), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'aa1c6c53-9ceb-471e-a242-c93d0edd2b9c',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'ejido-merida' LIMIT 1),
  'zone-merida-ciudad', 'EM-C02', 'Corredor Comercial Norte Ejido',
  8.5481, -71.2396, 100, '{"north":8.549,"south":8.5472,"east":-71.2387,"west":-71.2405}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.2396, 8.5481), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '6ac7ce5b-e547-4b8a-a838-9ed0e55595aa', 'zone-merida-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-merida-ciudad' AND slug = 'ejido-merida' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-merida-ciudad' AND s.slug = 'ejido-merida' AND b.code = 'EM-C02' LIMIT 1),
  'ejido-merida', 'Esquina Comercial Norte Ejido / Av. Centenario (EM-C02)', 'LANDMARK', 'A 200m al norte de C.C. Centenario de Ejido',
  8.5481, -71.2396, ST_SetSRID(ST_MakePoint(-71.2396, 8.5481), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-el-vigia', 'state-merida', 'el-vigia', 'enelvigia.esmasbarato.com', '{}'::text[],
  'enElVigia', 'El Vigía', 'El Vigía', 'Mérida',
  NULL, '+100', 'pending', TRUE,
  '[{"id":"av-bolivar-vigia","label":"Av. Bolívar / Junior Mall El Vigía","shortLabel":"El Vigía"}]'::jsonb, 8.6185, -71.6528, '{"north":8.6535,"south":8.5835,"east":-71.6178,"west":-71.6878}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-el-vigia-av-bolivar-vigia', 'zone-el-vigia', 'av-bolivar-vigia', 'Av. Bolívar / Junior Mall El Vigía',
  'El Vigía', 8.6192, -71.6512, '{"north":8.6257,"south":8.6127,"east":-71.6447,"west":-71.6577}'::jsonb,
  ST_MakeEnvelope(-71.6577, 8.6127, -71.6447, 8.6257, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '9952152b-bb0b-4622-a6f5-e7452f08a971', 'zone-el-vigia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-vigia' AND slug = 'av-bolivar-vigia' LIMIT 1),
  NULL, 'av-bolivar-vigia', 'Junior Mall El Vigía', 'MALL', 'Av. Don Pepe Rojas / Av. Bolívar, El Vigía',
  8.6192, -71.6512, ST_SetSRID(ST_MakePoint(-71.6512, 8.6192), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'bd158f1c-feb1-439d-a5a0-4c488eadd332',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-vigia' AND slug = 'av-bolivar-vigia' LIMIT 1),
  'zone-el-vigia', 'ABV-C01', 'Casco Central / Eje Principal El Vigía',
  8.6192, -71.6512, 100, '{"north":8.6201,"south":8.6183,"east":-71.6503,"west":-71.6521}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.6512, 8.6192), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f34f2d23-2b52-4333-aaf0-dc6432fcf5f1', 'zone-el-vigia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-vigia' AND slug = 'av-bolivar-vigia' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-vigia' AND s.slug = 'av-bolivar-vigia' AND b.code = 'ABV-C01' LIMIT 1),
  'av-bolivar-vigia', 'Punto Central Av. Bolívar / Junior Mall El Vigía (ABV-C01)', 'LANDMARK', 'Frente a Junior Mall El Vigía, El Vigía',
  8.6192, -71.6512, ST_SetSRID(ST_MakePoint(-71.6512, 8.6192), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '85777801-448b-47a3-a800-6b55cf055b03',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-vigia' AND slug = 'av-bolivar-vigia' LIMIT 1),
  'zone-el-vigia', 'ABV-C02', 'Corredor Comercial Norte El Vigía',
  8.6208, -71.65, 100, '{"north":8.6217,"south":8.6199,"east":-71.6491,"west":-71.6509}'::jsonb,
  ST_SetSRID(ST_MakePoint(-71.65, 8.6208), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '406207cf-23f4-4175-a010-f3dabf129974', 'zone-el-vigia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-vigia' AND slug = 'av-bolivar-vigia' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-el-vigia' AND s.slug = 'av-bolivar-vigia' AND b.code = 'ABV-C02' LIMIT 1),
  'av-bolivar-vigia', 'Esquina Comercial Norte Av. Bolívar / Junior Mall El Vigía (ABV-C02)', 'LANDMARK', 'A 200m al norte de Junior Mall El Vigía',
  8.6208, -71.65, ST_SetSRID(ST_MakePoint(-71.65, 8.6208), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-monagas', 'monagas', 'Monagas', 'Maturín',
  'enmonagas.esmasbarato.com', '{}'::text[], 'active',
  9.7457, -63.1832, 130
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-maturin', 'state-monagas', 'maturin', 'enmaturin.esmasbarato.com', '{}'::text[],
  'enMaturin', 'Maturín', 'Maturín', 'Monagas',
  NULL, '+100', 'active', TRUE,
  '[{"id":"tipuro","label":"Tipuro / Palma Real / Monagas Plaza","shortLabel":"Tipuro"},{"id":"centro-maturin","label":"Av. Bolívar / Av. Bicentenario","shortLabel":"Centro Maturín"},{"id":"la-floresta-maturin","label":"La Floresta / Juanico","shortLabel":"Juanico"}]'::jsonb, 9.7457, -63.1832, '{"north":9.7807,"south":9.7107,"east":-63.1482,"west":-63.2182}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maturin-tipuro', 'zone-maturin', 'tipuro', 'Tipuro / Palma Real / Monagas Plaza',
  'Tipuro', 9.7842, -63.1685, '{"north":9.7907,"south":9.7777,"east":-63.162,"west":-63.175}'::jsonb,
  ST_MakeEnvelope(-63.175, 9.7777, -63.162, 9.7907, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '3a6de0e9-261c-4b22-a102-0afa0e2e80e1', 'zone-maturin',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'tipuro' LIMIT 1),
  NULL, 'tipuro', 'C.C. Monagas Plaza', 'MALL', 'Av. Alirio Ugarte Pelayo, Tipuro, Maturín',
  9.7842, -63.1685, ST_SetSRID(ST_MakePoint(-63.1685, 9.7842), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '9c8eb918-9456-4e1f-aa32-bf1b280da732',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'tipuro' LIMIT 1),
  'zone-maturin', 'TIP-C01', 'Casco Central / Eje Principal Tipuro',
  9.7842, -63.1685, 100, '{"north":9.7851,"south":9.7833,"east":-63.1676,"west":-63.1694}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.1685, 9.7842), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '786abcfd-1946-4923-a5db-ffea44ae4547', 'zone-maturin',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'tipuro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maturin' AND s.slug = 'tipuro' AND b.code = 'TIP-C01' LIMIT 1),
  'tipuro', 'Punto Central Tipuro / Palma Real / Monagas Plaza (TIP-C01)', 'LANDMARK', 'Frente a C.C. Monagas Plaza, Maturín',
  9.7842, -63.1685, ST_SetSRID(ST_MakePoint(-63.1685, 9.7842), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'c9758ff5-6793-4fe1-acf0-52ebe136bce8',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'tipuro' LIMIT 1),
  'zone-maturin', 'TIP-C02', 'Corredor Comercial Norte Tipuro',
  9.7858, -63.1673, 100, '{"north":9.7867,"south":9.7849,"east":-63.1664,"west":-63.1682}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.1673, 9.7858), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e38db141-32fb-4e10-ad4c-bee450187b38', 'zone-maturin',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'tipuro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maturin' AND s.slug = 'tipuro' AND b.code = 'TIP-C02' LIMIT 1),
  'tipuro', 'Esquina Comercial Norte Tipuro / Palma Real / Monagas Plaza (TIP-C02)', 'LANDMARK', 'A 200m al norte de C.C. Monagas Plaza',
  9.7858, -63.1673, ST_SetSRID(ST_MakePoint(-63.1673, 9.7858), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maturin-centro-maturin', 'zone-maturin', 'centro-maturin', 'Av. Bolívar / Av. Bicentenario',
  'Centro Maturín', 9.7462, -63.1815, '{"north":9.7527,"south":9.7397,"east":-63.175,"west":-63.188}'::jsonb,
  ST_MakeEnvelope(-63.188, 9.7397, -63.175, 9.7527, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '646cf7a1-4bd3-4b06-a0b7-3c885af7d90a', 'zone-maturin',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'centro-maturin' LIMIT 1),
  NULL, 'centro-maturin', 'Catedral de Maturín / Av. Bolívar', 'PLAZA', 'Av. Bolívar de Maturín',
  9.7462, -63.1815, ST_SetSRID(ST_MakePoint(-63.1815, 9.7462), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'a1abb6ee-789e-46ea-adfb-c173c8f5385a',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'centro-maturin' LIMIT 1),
  'zone-maturin', 'CM-C01', 'Casco Central / Eje Principal Centro Maturín',
  9.7462, -63.1815, 100, '{"north":9.7471,"south":9.7453,"east":-63.1806,"west":-63.1824}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.1815, 9.7462), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'a3c3d226-ef76-46b0-a230-c9b448f278d2', 'zone-maturin',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'centro-maturin' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maturin' AND s.slug = 'centro-maturin' AND b.code = 'CM-C01' LIMIT 1),
  'centro-maturin', 'Punto Central Av. Bolívar / Av. Bicentenario (CM-C01)', 'LANDMARK', 'Frente a Catedral de Maturín / Av. Bolívar, Maturín',
  9.7462, -63.1815, ST_SetSRID(ST_MakePoint(-63.1815, 9.7462), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '0e297312-dc22-4f03-a48d-71bcd4caf386',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'centro-maturin' LIMIT 1),
  'zone-maturin', 'CM-C02', 'Corredor Comercial Norte Centro Maturín',
  9.7478, -63.1803, 100, '{"north":9.7487,"south":9.7469,"east":-63.1794,"west":-63.1812}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.1803, 9.7478), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'a75cf6c0-9e1f-4e48-a384-621e64bdd3d1', 'zone-maturin',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'centro-maturin' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maturin' AND s.slug = 'centro-maturin' AND b.code = 'CM-C02' LIMIT 1),
  'centro-maturin', 'Esquina Comercial Norte Av. Bolívar / Av. Bicentenario (CM-C02)', 'LANDMARK', 'A 200m al norte de Catedral de Maturín / Av. Bolívar',
  9.7478, -63.1803, ST_SetSRID(ST_MakePoint(-63.1803, 9.7478), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-maturin-la-floresta-maturin', 'zone-maturin', 'la-floresta-maturin', 'La Floresta / Juanico',
  'Juanico', 9.7365, -63.1695, '{"north":9.743,"south":9.73,"east":-63.163,"west":-63.176}'::jsonb,
  ST_MakeEnvelope(-63.176, 9.73, -63.163, 9.743, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '877ae1fd-a4e8-4dfa-a1f1-335849dec55e', 'zone-maturin',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'la-floresta-maturin' LIMIT 1),
  NULL, 'la-floresta-maturin', 'C.C. Petroriente / Paseo Aeróbico Juanico', 'MALL', 'Sector Juanico, Maturín',
  9.7365, -63.1695, ST_SetSRID(ST_MakePoint(-63.1695, 9.7365), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'e0af2dc9-f572-4db5-ad68-9de5787773cf',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'la-floresta-maturin' LIMIT 1),
  'zone-maturin', 'LFM-C01', 'Casco Central / Eje Principal Juanico',
  9.7365, -63.1695, 100, '{"north":9.7374,"south":9.7356,"east":-63.1686,"west":-63.1704}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.1695, 9.7365), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ddf582da-585a-4d58-a27b-c6c5516400de', 'zone-maturin',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'la-floresta-maturin' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maturin' AND s.slug = 'la-floresta-maturin' AND b.code = 'LFM-C01' LIMIT 1),
  'la-floresta-maturin', 'Punto Central La Floresta / Juanico (LFM-C01)', 'LANDMARK', 'Frente a C.C. Petroriente / Paseo Aeróbico Juanico, Maturín',
  9.7365, -63.1695, ST_SetSRID(ST_MakePoint(-63.1695, 9.7365), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ad687e3d-4a0e-44df-adb0-da3d59639d1a',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'la-floresta-maturin' LIMIT 1),
  'zone-maturin', 'LFM-C02', 'Corredor Comercial Norte Juanico',
  9.7381, -63.1683, 100, '{"north":9.739,"south":9.7372,"east":-63.1674,"west":-63.1692}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.1683, 9.7381), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5245eefa-a39e-4349-a8f4-5aa60250e7f9', 'zone-maturin',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maturin' AND slug = 'la-floresta-maturin' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-maturin' AND s.slug = 'la-floresta-maturin' AND b.code = 'LFM-C02' LIMIT 1),
  'la-floresta-maturin', 'Esquina Comercial Norte La Floresta / Juanico (LFM-C02)', 'LANDMARK', 'A 200m al norte de C.C. Petroriente / Paseo Aeróbico Juanico',
  9.7381, -63.1683, ST_SetSRID(ST_MakePoint(-63.1683, 9.7381), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-falcon', 'falcon', 'Falcón', 'Punto Fijo / Coro',
  'enfalcon.esmasbarato.com', '{}'::text[], 'active',
  11.6955, -70.1995, 140
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-punto-fijo', 'state-falcon', 'punto-fijo', 'enpuntofijo.esmasbarato.com', '{}'::text[],
  'enPuntoFijo', 'Punto Fijo', 'Punto Fijo', 'Falcón',
  NULL, '+100', 'active', TRUE,
  '[{"id":"centro-punto-fijo","label":"Zona Libre / Sambil Paraguaná","shortLabel":"Paraguaná"},{"id":"puerta-maraven","label":"Puerta Maraven / Av. Ollarvides","shortLabel":"Puerta Maraven"}]'::jsonb, 11.6955, -70.1995, '{"north":11.7305,"south":11.6605,"east":-70.1645,"west":-70.2345}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-punto-fijo-centro-punto-fijo', 'zone-punto-fijo', 'centro-punto-fijo', 'Zona Libre / Sambil Paraguaná',
  'Paraguaná', 11.7082, -70.1845, '{"north":11.7147,"south":11.7017,"east":-70.178,"west":-70.191}'::jsonb,
  ST_MakeEnvelope(-70.191, 11.7017, -70.178, 11.7147, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '8f6632e9-4e48-40e1-aae7-318aea0a1561', 'zone-punto-fijo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-punto-fijo' AND slug = 'centro-punto-fijo' LIMIT 1),
  NULL, 'centro-punto-fijo', 'Centro Sambil Paraguaná', 'MALL', 'Av. Intercomunal Alí Primera, Punto Fijo',
  11.7082, -70.1845, ST_SetSRID(ST_MakePoint(-70.1845, 11.7082), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'd09a3748-d791-44fa-a775-b6c043586780',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-punto-fijo' AND slug = 'centro-punto-fijo' LIMIT 1),
  'zone-punto-fijo', 'CPF-C01', 'Casco Central / Eje Principal Paraguaná',
  11.7082, -70.1845, 100, '{"north":11.7091,"south":11.7073,"east":-70.1836,"west":-70.1854}'::jsonb,
  ST_SetSRID(ST_MakePoint(-70.1845, 11.7082), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0243eb8b-245b-4d71-ac08-f2156fdd94c0', 'zone-punto-fijo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-punto-fijo' AND slug = 'centro-punto-fijo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-punto-fijo' AND s.slug = 'centro-punto-fijo' AND b.code = 'CPF-C01' LIMIT 1),
  'centro-punto-fijo', 'Punto Central Zona Libre / Sambil Paraguaná (CPF-C01)', 'LANDMARK', 'Frente a Centro Sambil Paraguaná, Punto Fijo',
  11.7082, -70.1845, ST_SetSRID(ST_MakePoint(-70.1845, 11.7082), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '5480d61b-3c93-4fa1-a01f-0366df116133',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-punto-fijo' AND slug = 'centro-punto-fijo' LIMIT 1),
  'zone-punto-fijo', 'CPF-C02', 'Corredor Comercial Norte Paraguaná',
  11.7098, -70.1833, 100, '{"north":11.7107,"south":11.7089,"east":-70.1824,"west":-70.1842}'::jsonb,
  ST_SetSRID(ST_MakePoint(-70.1833, 11.7098), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '92297381-754d-424d-a87a-044b7d12dec1', 'zone-punto-fijo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-punto-fijo' AND slug = 'centro-punto-fijo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-punto-fijo' AND s.slug = 'centro-punto-fijo' AND b.code = 'CPF-C02' LIMIT 1),
  'centro-punto-fijo', 'Esquina Comercial Norte Zona Libre / Sambil Paraguaná (CPF-C02)', 'LANDMARK', 'A 200m al norte de Centro Sambil Paraguaná',
  11.7098, -70.1833, ST_SetSRID(ST_MakePoint(-70.1833, 11.7098), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-punto-fijo-puerta-maraven', 'zone-punto-fijo', 'puerta-maraven', 'Puerta Maraven / Av. Ollarvides',
  'Puerta Maraven', 11.6625, -70.1955, '{"north":11.669,"south":11.656,"east":-70.189,"west":-70.202}'::jsonb,
  ST_MakeEnvelope(-70.202, 11.656, -70.189, 11.669, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'fe029316-31b7-49fb-abf5-55a7ca69318f', 'zone-punto-fijo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-punto-fijo' AND slug = 'puerta-maraven' LIMIT 1),
  NULL, 'puerta-maraven', 'C.C. Las Virtudes', 'MALL', 'Urb. Puerta Maraven, Punto Fijo',
  11.6625, -70.1955, ST_SetSRID(ST_MakePoint(-70.1955, 11.6625), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'edbdc808-69cb-4e7b-a7dd-410dd9394936',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-punto-fijo' AND slug = 'puerta-maraven' LIMIT 1),
  'zone-punto-fijo', 'PM-C01', 'Casco Central / Eje Principal Puerta Maraven',
  11.6625, -70.1955, 100, '{"north":11.6634,"south":11.6616,"east":-70.1946,"west":-70.1964}'::jsonb,
  ST_SetSRID(ST_MakePoint(-70.1955, 11.6625), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'fce70f44-2006-4b84-ad33-57597844f8eb', 'zone-punto-fijo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-punto-fijo' AND slug = 'puerta-maraven' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-punto-fijo' AND s.slug = 'puerta-maraven' AND b.code = 'PM-C01' LIMIT 1),
  'puerta-maraven', 'Punto Central Puerta Maraven / Av. Ollarvides (PM-C01)', 'LANDMARK', 'Frente a C.C. Las Virtudes, Punto Fijo',
  11.6625, -70.1955, ST_SetSRID(ST_MakePoint(-70.1955, 11.6625), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '626358dd-77ad-4aff-a2cd-3e9374e331c6',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-punto-fijo' AND slug = 'puerta-maraven' LIMIT 1),
  'zone-punto-fijo', 'PM-C02', 'Corredor Comercial Norte Puerta Maraven',
  11.6641, -70.1943, 100, '{"north":11.665,"south":11.6632,"east":-70.1934,"west":-70.1952}'::jsonb,
  ST_SetSRID(ST_MakePoint(-70.1943, 11.6641), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '66efcac8-af63-49bd-a96f-bcc932c6f488', 'zone-punto-fijo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-punto-fijo' AND slug = 'puerta-maraven' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-punto-fijo' AND s.slug = 'puerta-maraven' AND b.code = 'PM-C02' LIMIT 1),
  'puerta-maraven', 'Esquina Comercial Norte Puerta Maraven / Av. Ollarvides (PM-C02)', 'LANDMARK', 'A 200m al norte de C.C. Las Virtudes',
  11.6641, -70.1943, ST_SetSRID(ST_MakePoint(-70.1943, 11.6641), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-coro', 'state-falcon', 'coro', 'encoro.esmasbarato.com', '{}'::text[],
  'enCoro', 'Coro', 'Santa Ana de Coro', 'Falcón',
  NULL, '+100', 'pending', TRUE,
  '[{"id":"manaure-coro","label":"Av. Manaure / Independencia Coro","shortLabel":"Av. Manaure"}]'::jsonb, 11.4045, -69.6734, '{"north":11.4395,"south":11.3695,"east":-69.6384,"west":-69.7084}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-coro-manaure-coro', 'zone-coro', 'manaure-coro', 'Av. Manaure / Independencia Coro',
  'Av. Manaure', 11.4068, -69.6712, '{"north":11.4133,"south":11.4003,"east":-69.6647,"west":-69.6777}'::jsonb,
  ST_MakeEnvelope(-69.6777, 11.4003, -69.6647, 11.4133, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '080e22a2-88be-42cf-a3fa-14964a23250a', 'zone-coro',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-coro' AND slug = 'manaure-coro' LIMIT 1),
  NULL, 'manaure-coro', 'C.C. Costa Azul / Av. Manaure', 'MALL', 'Av. Manaure, Santa Ana de Coro',
  11.4068, -69.6712, ST_SetSRID(ST_MakePoint(-69.6712, 11.4068), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'e426f9f2-51a8-4eb5-a3dd-ece03f1d2723',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-coro' AND slug = 'manaure-coro' LIMIT 1),
  'zone-coro', 'MC-C01', 'Casco Central / Eje Principal Av. Manaure',
  11.4068, -69.6712, 100, '{"north":11.4077,"south":11.4059,"east":-69.6703,"west":-69.6721}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.6712, 11.4068), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '19125e88-bbbf-43eb-aeb0-e780757a86bd', 'zone-coro',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-coro' AND slug = 'manaure-coro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-coro' AND s.slug = 'manaure-coro' AND b.code = 'MC-C01' LIMIT 1),
  'manaure-coro', 'Punto Central Av. Manaure / Independencia Coro (MC-C01)', 'LANDMARK', 'Frente a C.C. Costa Azul / Av. Manaure, Santa Ana de Coro',
  11.4068, -69.6712, ST_SetSRID(ST_MakePoint(-69.6712, 11.4068), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '9f2bde18-80d9-48a6-ab1e-eb64f163974c',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-coro' AND slug = 'manaure-coro' LIMIT 1),
  'zone-coro', 'MC-C02', 'Corredor Comercial Norte Av. Manaure',
  11.4084, -69.67, 100, '{"north":11.4093,"south":11.4075,"east":-69.6691,"west":-69.6709}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.67, 11.4084), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '817b1cbe-f8d0-4d6b-a13f-eb0e64533894', 'zone-coro',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-coro' AND slug = 'manaure-coro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-coro' AND s.slug = 'manaure-coro' AND b.code = 'MC-C02' LIMIT 1),
  'manaure-coro', 'Esquina Comercial Norte Av. Manaure / Independencia Coro (MC-C02)', 'LANDMARK', 'A 200m al norte de C.C. Costa Azul / Av. Manaure',
  11.4084, -69.67, ST_SetSRID(ST_MakePoint(-69.67, 11.4084), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-portuguesa', 'portuguesa', 'Portuguesa', 'Acarigua - Araure',
  'enportuguesa.esmasbarato.com', '{}'::text[], 'active',
  9.5597, -69.2017, 150
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-acarigua', 'state-portuguesa', 'acarigua', 'enacarigua.esmasbarato.com', '{}'::text[],
  'enAcarigua', 'Acarigua-Araure', 'Acarigua / Araure', 'Portuguesa',
  NULL, '+100', 'active', TRUE,
  '[{"id":"llano-mall-acarigua","label":"Av. Libertador / Llano Mall","shortLabel":"Acarigua Centro"},{"id":"araure-las-villas","label":"Araure / Av. Las Lágrimas","shortLabel":"Araure"}]'::jsonb, 9.5597, -69.2017, '{"north":9.5947,"south":9.5247,"east":-69.1667,"west":-69.2367}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-acarigua-llano-mall-acarigua', 'zone-acarigua', 'llano-mall-acarigua', 'Av. Libertador / Llano Mall',
  'Acarigua Centro', 9.5568, -69.2028, '{"north":9.5633,"south":9.5503,"east":-69.1963,"west":-69.2093}'::jsonb,
  ST_MakeEnvelope(-69.2093, 9.5503, -69.1963, 9.5633, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '45e985aa-49ec-4d5c-affe-0e6c93922382', 'zone-acarigua',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-acarigua' AND slug = 'llano-mall-acarigua' LIMIT 1),
  NULL, 'llano-mall-acarigua', 'Llano Mall Ciudad Comercial', 'MALL', 'Av. Páez con Av. Libertador, Acarigua',
  9.5568, -69.2028, ST_SetSRID(ST_MakePoint(-69.2028, 9.5568), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '482eddd2-aa1b-4567-a2ef-1ed1f0cb01cf',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-acarigua' AND slug = 'llano-mall-acarigua' LIMIT 1),
  'zone-acarigua', 'LMA-C01', 'Casco Central / Eje Principal Acarigua Centro',
  9.5568, -69.2028, 100, '{"north":9.5577,"south":9.5559,"east":-69.2019,"west":-69.2037}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.2028, 9.5568), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'd9b31a68-d431-4912-ac55-6115c683d15c', 'zone-acarigua',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-acarigua' AND slug = 'llano-mall-acarigua' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-acarigua' AND s.slug = 'llano-mall-acarigua' AND b.code = 'LMA-C01' LIMIT 1),
  'llano-mall-acarigua', 'Punto Central Av. Libertador / Llano Mall (LMA-C01)', 'LANDMARK', 'Frente a Llano Mall Ciudad Comercial, Acarigua / Araure',
  9.5568, -69.2028, ST_SetSRID(ST_MakePoint(-69.2028, 9.5568), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '0f57a4e1-fc9d-4312-a846-8ccf4da1be76',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-acarigua' AND slug = 'llano-mall-acarigua' LIMIT 1),
  'zone-acarigua', 'LMA-C02', 'Corredor Comercial Norte Acarigua Centro',
  9.5584, -69.2016, 100, '{"north":9.5593,"south":9.5575,"east":-69.2007,"west":-69.2025}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.2016, 9.5584), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'cd58736b-a70f-4778-ac4a-b79abec1b8fa', 'zone-acarigua',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-acarigua' AND slug = 'llano-mall-acarigua' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-acarigua' AND s.slug = 'llano-mall-acarigua' AND b.code = 'LMA-C02' LIMIT 1),
  'llano-mall-acarigua', 'Esquina Comercial Norte Av. Libertador / Llano Mall (LMA-C02)', 'LANDMARK', 'A 200m al norte de Llano Mall Ciudad Comercial',
  9.5584, -69.2016, ST_SetSRID(ST_MakePoint(-69.2016, 9.5584), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-acarigua-araure-las-villas', 'zone-acarigua', 'araure-las-villas', 'Araure / Av. Las Lágrimas',
  'Araure', 9.5752, -69.2145, '{"north":9.5817,"south":9.5687,"east":-69.208,"west":-69.221}'::jsonb,
  ST_MakeEnvelope(-69.221, 9.5687, -69.208, 9.5817, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c23c8dc8-256f-4853-a7f2-caef163ebed0', 'zone-acarigua',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-acarigua' AND slug = 'araure-las-villas' LIMIT 1),
  NULL, 'araure-las-villas', 'C.C. Buenaventura Araure', 'MALL', 'Av. Las Lágrimas, Araure',
  9.5752, -69.2145, ST_SetSRID(ST_MakePoint(-69.2145, 9.5752), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '0156e4dd-ed39-463a-ac34-9fa226495def',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-acarigua' AND slug = 'araure-las-villas' LIMIT 1),
  'zone-acarigua', 'ALV-C01', 'Casco Central / Eje Principal Araure',
  9.5752, -69.2145, 100, '{"north":9.5761,"south":9.5743,"east":-69.2136,"west":-69.2154}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.2145, 9.5752), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '421b5ef4-58c5-4b77-a95f-acd545f4936b', 'zone-acarigua',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-acarigua' AND slug = 'araure-las-villas' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-acarigua' AND s.slug = 'araure-las-villas' AND b.code = 'ALV-C01' LIMIT 1),
  'araure-las-villas', 'Punto Central Araure / Av. Las Lágrimas (ALV-C01)', 'LANDMARK', 'Frente a C.C. Buenaventura Araure, Acarigua / Araure',
  9.5752, -69.2145, ST_SetSRID(ST_MakePoint(-69.2145, 9.5752), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ed514dae-8baa-4118-a0b2-2dd2eeb60b22',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-acarigua' AND slug = 'araure-las-villas' LIMIT 1),
  'zone-acarigua', 'ALV-C02', 'Corredor Comercial Norte Araure',
  9.5768, -69.2133, 100, '{"north":9.5777,"south":9.5759,"east":-69.2124,"west":-69.2142}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.2133, 9.5768), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '332cad7f-a6ec-499e-a423-b8abfc25ab2a', 'zone-acarigua',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-acarigua' AND slug = 'araure-las-villas' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-acarigua' AND s.slug = 'araure-las-villas' AND b.code = 'ALV-C02' LIMIT 1),
  'araure-las-villas', 'Esquina Comercial Norte Araure / Av. Las Lágrimas (ALV-C02)', 'LANDMARK', 'A 200m al norte de C.C. Buenaventura Araure',
  9.5768, -69.2133, ST_SetSRID(ST_MakePoint(-69.2133, 9.5768), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-guanare', 'state-portuguesa', 'guanare', 'enguanare.esmasbarato.com', '{}'::text[],
  'enGuanare', 'Guanare', 'Guanare', 'Portuguesa',
  NULL, '+100', 'pending', TRUE,
  '[{"id":"centro-guanare","label":"Carrera Quinta / Plaza Bolívar Guanare","shortLabel":"Guanare Centro"}]'::jsonb, 9.0418, -69.7422, '{"north":9.0768,"south":9.0068,"east":-69.7072,"west":-69.7772}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-guanare-centro-guanare', 'zone-guanare', 'centro-guanare', 'Carrera Quinta / Plaza Bolívar Guanare',
  'Guanare Centro', 9.0432, -69.7445, '{"north":9.0497,"south":9.0367,"east":-69.738,"west":-69.751}'::jsonb,
  ST_MakeEnvelope(-69.751, 9.0367, -69.738, 9.0497, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0e010814-325e-4175-afed-879fee8d86a1', 'zone-guanare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guanare' AND slug = 'centro-guanare' LIMIT 1),
  NULL, 'centro-guanare', 'Basílica Catedral de Guanare', 'PLAZA', 'Carrera 5ta, Guanare',
  9.0432, -69.7445, ST_SetSRID(ST_MakePoint(-69.7445, 9.0432), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '359d57d5-3d7d-44ee-a43f-d079a3e6e864',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guanare' AND slug = 'centro-guanare' LIMIT 1),
  'zone-guanare', 'CG-C01', 'Casco Central / Eje Principal Guanare Centro',
  9.0432, -69.7445, 100, '{"north":9.0441,"south":9.0423,"east":-69.7436,"west":-69.7454}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.7445, 9.0432), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '23f06841-1a25-4a91-a495-f42c31a2fcc1', 'zone-guanare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guanare' AND slug = 'centro-guanare' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-guanare' AND s.slug = 'centro-guanare' AND b.code = 'CG-C01' LIMIT 1),
  'centro-guanare', 'Punto Central Carrera Quinta / Plaza Bolívar Guanare (CG-C01)', 'LANDMARK', 'Frente a Basílica Catedral de Guanare, Guanare',
  9.0432, -69.7445, ST_SetSRID(ST_MakePoint(-69.7445, 9.0432), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'e6b24873-f7d2-450a-a8fa-3372f2c9a15d',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guanare' AND slug = 'centro-guanare' LIMIT 1),
  'zone-guanare', 'CG-C02', 'Corredor Comercial Norte Guanare Centro',
  9.0448, -69.7433, 100, '{"north":9.0457,"south":9.0439,"east":-69.7424,"west":-69.7442}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.7433, 9.0448), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '3e092c5f-4f0f-44f6-a885-48fbb58865ae', 'zone-guanare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-guanare' AND slug = 'centro-guanare' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-guanare' AND s.slug = 'centro-guanare' AND b.code = 'CG-C02' LIMIT 1),
  'centro-guanare', 'Esquina Comercial Norte Carrera Quinta / Plaza Bolívar Guanare (CG-C02)', 'LANDMARK', 'A 200m al norte de Basílica Catedral de Guanare',
  9.0448, -69.7433, ST_SetSRID(ST_MakePoint(-69.7433, 9.0448), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-barinas', 'barinas', 'Barinas', 'Barinas',
  'enbarinas.esmasbarato.com', '{}'::text[], 'active',
  8.6226, -70.2075, 160
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-barinas-ciudad', 'state-barinas', 'barinas-ciudad', 'enbarinasciudad.esmasbarato.com', '{}'::text[],
  'enBarinas', 'Barinas', 'Barinas', 'Barinas',
  NULL, '+100', 'active', TRUE,
  '[{"id":"alto-barinas","label":"Alto Barinas / Cima","shortLabel":"Alto Barinas"},{"id":"av-23-enero-barinas","label":"Av. 23 de Enero / Centro Barinas","shortLabel":"23 de Enero"}]'::jsonb, 8.6226, -70.2075, '{"north":8.6576,"south":8.5876,"east":-70.1725,"west":-70.2425}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-barinas-ciudad-alto-barinas', 'zone-barinas-ciudad', 'alto-barinas', 'Alto Barinas / Cima',
  'Alto Barinas', 8.6048, -70.2365, '{"north":8.6113,"south":8.5983,"east":-70.23,"west":-70.243}'::jsonb,
  ST_MakeEnvelope(-70.243, 8.5983, -70.23, 8.6113, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '994b8c65-1f1f-4a7b-a848-1f38d2ba459f', 'zone-barinas-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barinas-ciudad' AND slug = 'alto-barinas' LIMIT 1),
  NULL, 'alto-barinas', 'C.C. Cima Barinas / El Dorado', 'MALL', 'Av. Andrés Varela, Alto Barinas',
  8.6048, -70.2365, ST_SetSRID(ST_MakePoint(-70.2365, 8.6048), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'a31a82bb-71c4-45a3-aa4a-0c09595d5978',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barinas-ciudad' AND slug = 'alto-barinas' LIMIT 1),
  'zone-barinas-ciudad', 'AB-C01', 'Casco Central / Eje Principal Alto Barinas',
  8.6048, -70.2365, 100, '{"north":8.6057,"south":8.6039,"east":-70.2356,"west":-70.2374}'::jsonb,
  ST_SetSRID(ST_MakePoint(-70.2365, 8.6048), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'a133ff7e-dce2-48ae-a7c6-e1916daace3d', 'zone-barinas-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barinas-ciudad' AND slug = 'alto-barinas' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-barinas-ciudad' AND s.slug = 'alto-barinas' AND b.code = 'AB-C01' LIMIT 1),
  'alto-barinas', 'Punto Central Alto Barinas / Cima (AB-C01)', 'LANDMARK', 'Frente a C.C. Cima Barinas / El Dorado, Barinas',
  8.6048, -70.2365, ST_SetSRID(ST_MakePoint(-70.2365, 8.6048), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '14518e2f-fb96-47ab-a2c7-c218f05f5a68',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barinas-ciudad' AND slug = 'alto-barinas' LIMIT 1),
  'zone-barinas-ciudad', 'AB-C02', 'Corredor Comercial Norte Alto Barinas',
  8.6064, -70.2353, 100, '{"north":8.6073,"south":8.6055,"east":-70.2344,"west":-70.2362}'::jsonb,
  ST_SetSRID(ST_MakePoint(-70.2353, 8.6064), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '821d301f-ad76-4d8f-ac70-371a19055254', 'zone-barinas-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barinas-ciudad' AND slug = 'alto-barinas' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-barinas-ciudad' AND s.slug = 'alto-barinas' AND b.code = 'AB-C02' LIMIT 1),
  'alto-barinas', 'Esquina Comercial Norte Alto Barinas / Cima (AB-C02)', 'LANDMARK', 'A 200m al norte de C.C. Cima Barinas / El Dorado',
  8.6064, -70.2353, ST_SetSRID(ST_MakePoint(-70.2353, 8.6064), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-barinas-ciudad-av-23-enero-barinas', 'zone-barinas-ciudad', 'av-23-enero-barinas', 'Av. 23 de Enero / Centro Barinas',
  '23 de Enero', 8.6245, -70.2085, '{"north":8.631,"south":8.618,"east":-70.202,"west":-70.215}'::jsonb,
  ST_MakeEnvelope(-70.215, 8.618, -70.202, 8.631, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '7d8b135b-4b92-4b8b-a457-750927b9f52e', 'zone-barinas-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barinas-ciudad' AND slug = 'av-23-enero-barinas' LIMIT 1),
  NULL, 'av-23-enero-barinas', 'C.C. Forum / Av. 23 de Enero', 'MALL', 'Av. 23 de Enero, Barinas',
  8.6245, -70.2085, ST_SetSRID(ST_MakePoint(-70.2085, 8.6245), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '0a1a0654-5f51-494b-a6d5-c310bc3d29bd',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barinas-ciudad' AND slug = 'av-23-enero-barinas' LIMIT 1),
  'zone-barinas-ciudad', 'A2E-C01', 'Casco Central / Eje Principal 23 de Enero',
  8.6245, -70.2085, 100, '{"north":8.6254,"south":8.6236,"east":-70.2076,"west":-70.2094}'::jsonb,
  ST_SetSRID(ST_MakePoint(-70.2085, 8.6245), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '654dc706-d0ae-4c75-a8ec-4d32a4e07382', 'zone-barinas-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barinas-ciudad' AND slug = 'av-23-enero-barinas' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-barinas-ciudad' AND s.slug = 'av-23-enero-barinas' AND b.code = 'A2E-C01' LIMIT 1),
  'av-23-enero-barinas', 'Punto Central Av. 23 de Enero / Centro Barinas (A2E-C01)', 'LANDMARK', 'Frente a C.C. Forum / Av. 23 de Enero, Barinas',
  8.6245, -70.2085, ST_SetSRID(ST_MakePoint(-70.2085, 8.6245), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '49deb2e9-6f99-4885-a7fb-86dc0754cb8b',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barinas-ciudad' AND slug = 'av-23-enero-barinas' LIMIT 1),
  'zone-barinas-ciudad', 'A2E-C02', 'Corredor Comercial Norte 23 de Enero',
  8.6261, -70.2073, 100, '{"north":8.627,"south":8.6252,"east":-70.2064,"west":-70.2082}'::jsonb,
  ST_SetSRID(ST_MakePoint(-70.2073, 8.6261), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '41f9ad66-4132-46c7-a4a6-8df07697ad3b', 'zone-barinas-ciudad',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barinas-ciudad' AND slug = 'av-23-enero-barinas' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-barinas-ciudad' AND s.slug = 'av-23-enero-barinas' AND b.code = 'A2E-C02' LIMIT 1),
  'av-23-enero-barinas', 'Esquina Comercial Norte Av. 23 de Enero / Centro Barinas (A2E-C02)', 'LANDMARK', 'A 200m al norte de C.C. Forum / Av. 23 de Enero',
  8.6261, -70.2073, ST_SetSRID(ST_MakePoint(-70.2073, 8.6261), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-sucre', 'sucre', 'Sucre', 'Cumaná / Carúpano',
  'ensucre.esmasbarato.com', '{}'::text[], 'active',
  10.4539, -64.1825, 170
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-cumana', 'state-sucre', 'cumana', 'encumana.esmasbarato.com', '{}'::text[],
  'enCumana', 'Cumaná', 'Cumaná', 'Sucre',
  NULL, '+100', 'active', TRUE,
  '[{"id":"bermudez-cumana","label":"Av. Bermúdez / Marina Plaza","shortLabel":"Cumaná Centro"},{"id":"carupano-centro","label":"Calle Independencia Carúpano","shortLabel":"Carúpano"}]'::jsonb, 10.4539, -64.1825, '{"north":10.4889,"south":10.4189,"east":-64.1475,"west":-64.2175}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-cumana-bermudez-cumana', 'zone-cumana', 'bermudez-cumana', 'Av. Bermúdez / Marina Plaza',
  'Cumaná Centro', 10.4612, -64.1812, '{"north":10.4677,"south":10.4547,"east":-64.1747,"west":-64.1877}'::jsonb,
  ST_MakeEnvelope(-64.1877, 10.4547, -64.1747, 10.4677, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'a3e0d68f-90f8-45dc-af82-ae0db2655f19', 'zone-cumana',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cumana' AND slug = 'bermudez-cumana' LIMIT 1),
  NULL, 'bermudez-cumana', 'C.C. Marina Plaza Cumaná', 'MALL', 'Av. Perimetral / Calle Mariño, Cumaná',
  10.4612, -64.1812, ST_SetSRID(ST_MakePoint(-64.1812, 10.4612), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '97886d39-9694-4038-aab8-45de73868957',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cumana' AND slug = 'bermudez-cumana' LIMIT 1),
  'zone-cumana', 'BC-C01', 'Casco Central / Eje Principal Cumaná Centro',
  10.4612, -64.1812, 100, '{"north":10.4621,"south":10.4603,"east":-64.1803,"west":-64.1821}'::jsonb,
  ST_SetSRID(ST_MakePoint(-64.1812, 10.4612), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'fb966767-52f4-4c79-aafb-416c2be42512', 'zone-cumana',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cumana' AND slug = 'bermudez-cumana' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-cumana' AND s.slug = 'bermudez-cumana' AND b.code = 'BC-C01' LIMIT 1),
  'bermudez-cumana', 'Punto Central Av. Bermúdez / Marina Plaza (BC-C01)', 'LANDMARK', 'Frente a C.C. Marina Plaza Cumaná, Cumaná',
  10.4612, -64.1812, ST_SetSRID(ST_MakePoint(-64.1812, 10.4612), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '27a8e0ee-87cc-40b1-a589-489b299a11ff',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cumana' AND slug = 'bermudez-cumana' LIMIT 1),
  'zone-cumana', 'BC-C02', 'Corredor Comercial Norte Cumaná Centro',
  10.4628, -64.18, 100, '{"north":10.4637,"south":10.4619,"east":-64.1791,"west":-64.1809}'::jsonb,
  ST_SetSRID(ST_MakePoint(-64.18, 10.4628), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '20cbc9a1-51c4-4cc8-a7a2-ae065cf9e107', 'zone-cumana',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cumana' AND slug = 'bermudez-cumana' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-cumana' AND s.slug = 'bermudez-cumana' AND b.code = 'BC-C02' LIMIT 1),
  'bermudez-cumana', 'Esquina Comercial Norte Av. Bermúdez / Marina Plaza (BC-C02)', 'LANDMARK', 'A 200m al norte de C.C. Marina Plaza Cumaná',
  10.4628, -64.18, ST_SetSRID(ST_MakePoint(-64.18, 10.4628), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-cumana-carupano-centro', 'zone-cumana', 'carupano-centro', 'Calle Independencia Carúpano',
  'Carúpano', 10.6678, -63.2585, '{"north":10.6743,"south":10.6613,"east":-63.252,"west":-63.265}'::jsonb,
  ST_MakeEnvelope(-63.265, 10.6613, -63.252, 10.6743, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '3ca8babe-3d54-4686-a472-21681ea098f3', 'zone-cumana',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cumana' AND slug = 'carupano-centro' LIMIT 1),
  NULL, 'carupano-centro', 'Bulevar Comercial Calle Independencia', 'PLAZA', 'Centro de Carúpano, Sucre',
  10.6678, -63.2585, ST_SetSRID(ST_MakePoint(-63.2585, 10.6678), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '9929ccc5-1b31-4e8a-aba7-91a143c681b2',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cumana' AND slug = 'carupano-centro' LIMIT 1),
  'zone-cumana', 'CC-C01', 'Casco Central / Eje Principal Carúpano',
  10.6678, -63.2585, 100, '{"north":10.6687,"south":10.6669,"east":-63.2576,"west":-63.2594}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.2585, 10.6678), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '2bde329e-aa9a-47a8-af2e-034af75746ec', 'zone-cumana',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cumana' AND slug = 'carupano-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-cumana' AND s.slug = 'carupano-centro' AND b.code = 'CC-C01' LIMIT 1),
  'carupano-centro', 'Punto Central Calle Independencia Carúpano (CC-C01)', 'LANDMARK', 'Frente a Bulevar Comercial Calle Independencia, Cumaná',
  10.6678, -63.2585, ST_SetSRID(ST_MakePoint(-63.2585, 10.6678), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '2f2a8368-b2ad-434e-a0ae-ce2ff784a13f',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cumana' AND slug = 'carupano-centro' LIMIT 1),
  'zone-cumana', 'CC-C02', 'Corredor Comercial Norte Carúpano',
  10.6694, -63.2573, 100, '{"north":10.6703,"south":10.6685,"east":-63.2564,"west":-63.2582}'::jsonb,
  ST_SetSRID(ST_MakePoint(-63.2573, 10.6694), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ebfadc0d-86c2-4a6c-aa0b-3e6bbbdb7615', 'zone-cumana',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-cumana' AND slug = 'carupano-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-cumana' AND s.slug = 'carupano-centro' AND b.code = 'CC-C02' LIMIT 1),
  'carupano-centro', 'Esquina Comercial Norte Calle Independencia Carúpano (CC-C02)', 'LANDMARK', 'A 200m al norte de Bulevar Comercial Calle Independencia',
  10.6694, -63.2573, ST_SetSRID(ST_MakePoint(-63.2573, 10.6694), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-trujillo', 'trujillo', 'Trujillo', 'Valera',
  'entrujillo.esmasbarato.com', '{}'::text[], 'active',
  9.3178, -70.6036, 180
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-valera', 'state-trujillo', 'valera', 'envalera.esmasbarato.com', '{}'::text[],
  'enValera', 'Valera / Trujillo', 'Valera', 'Trujillo',
  NULL, '+100', 'active', TRUE,
  '[{"id":"av-bolivar-valera","label":"Av. Bolívar de Valera / Las Acacias","shortLabel":"Valera Centro"},{"id":"trujillo-capital","label":"Casco Central de Trujillo","shortLabel":"Trujillo Cap."}]'::jsonb, 9.3178, -70.6036, '{"north":9.3528,"south":9.2828,"east":-70.5686,"west":-70.6386}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-valera-av-bolivar-valera', 'zone-valera', 'av-bolivar-valera', 'Av. Bolívar de Valera / Las Acacias',
  'Valera Centro', 9.3168, -70.6042, '{"north":9.3233,"south":9.3103,"east":-70.5977,"west":-70.6107}'::jsonb,
  ST_MakeEnvelope(-70.6107, 9.3103, -70.5977, 9.3233, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '75f6db82-6fae-4f3f-ac0c-1d5966731679', 'zone-valera',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valera' AND slug = 'av-bolivar-valera' LIMIT 1),
  NULL, 'av-bolivar-valera', 'C.C. Plaza Valera / Av. Bolívar', 'MALL', 'Av. Bolívar con Calle 10, Valera',
  9.3168, -70.6042, ST_SetSRID(ST_MakePoint(-70.6042, 9.3168), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '0b0f71dd-4f96-472b-a77b-91ff971b4afe',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valera' AND slug = 'av-bolivar-valera' LIMIT 1),
  'zone-valera', 'ABV-C01', 'Casco Central / Eje Principal Valera Centro',
  9.3168, -70.6042, 100, '{"north":9.3177,"south":9.3159,"east":-70.6033,"west":-70.6051}'::jsonb,
  ST_SetSRID(ST_MakePoint(-70.6042, 9.3168), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'bffc0095-a8c2-4c5d-ab9e-dc4692053100', 'zone-valera',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valera' AND slug = 'av-bolivar-valera' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valera' AND s.slug = 'av-bolivar-valera' AND b.code = 'ABV-C01' LIMIT 1),
  'av-bolivar-valera', 'Punto Central Av. Bolívar de Valera / Las Acacias (ABV-C01)', 'LANDMARK', 'Frente a C.C. Plaza Valera / Av. Bolívar, Valera',
  9.3168, -70.6042, ST_SetSRID(ST_MakePoint(-70.6042, 9.3168), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'f9415683-3ae7-4ffd-a77b-ccc55527d30a',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valera' AND slug = 'av-bolivar-valera' LIMIT 1),
  'zone-valera', 'ABV-C02', 'Corredor Comercial Norte Valera Centro',
  9.3184, -70.603, 100, '{"north":9.3193,"south":9.3175,"east":-70.6021,"west":-70.6039}'::jsonb,
  ST_SetSRID(ST_MakePoint(-70.603, 9.3184), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '90220373-c963-4467-ada7-7405cd685a22', 'zone-valera',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valera' AND slug = 'av-bolivar-valera' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valera' AND s.slug = 'av-bolivar-valera' AND b.code = 'ABV-C02' LIMIT 1),
  'av-bolivar-valera', 'Esquina Comercial Norte Av. Bolívar de Valera / Las Acacias (ABV-C02)', 'LANDMARK', 'A 200m al norte de C.C. Plaza Valera / Av. Bolívar',
  9.3184, -70.603, ST_SetSRID(ST_MakePoint(-70.603, 9.3184), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-valera-trujillo-capital', 'zone-valera', 'trujillo-capital', 'Casco Central de Trujillo',
  'Trujillo Cap.', 9.3662, -70.4365, '{"north":9.3727,"south":9.3597,"east":-70.43,"west":-70.443}'::jsonb,
  ST_MakeEnvelope(-70.443, 9.3597, -70.43, 9.3727, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'db428d17-3312-4cae-add7-c36229e6d5ef', 'zone-valera',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valera' AND slug = 'trujillo-capital' LIMIT 1),
  NULL, 'trujillo-capital', 'Plaza Bolívar de Trujillo', 'PLAZA', 'Av. Independencia, Trujillo',
  9.3662, -70.4365, ST_SetSRID(ST_MakePoint(-70.4365, 9.3662), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'a1baed5c-e9bb-4f52-a413-737dc433f565',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valera' AND slug = 'trujillo-capital' LIMIT 1),
  'zone-valera', 'TC-C01', 'Casco Central / Eje Principal Trujillo Cap.',
  9.3662, -70.4365, 100, '{"north":9.3671,"south":9.3653,"east":-70.4356,"west":-70.4374}'::jsonb,
  ST_SetSRID(ST_MakePoint(-70.4365, 9.3662), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f55e7e25-ef68-4d86-a82d-e66f02f945c7', 'zone-valera',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valera' AND slug = 'trujillo-capital' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valera' AND s.slug = 'trujillo-capital' AND b.code = 'TC-C01' LIMIT 1),
  'trujillo-capital', 'Punto Central Casco Central de Trujillo (TC-C01)', 'LANDMARK', 'Frente a Plaza Bolívar de Trujillo, Valera',
  9.3662, -70.4365, ST_SetSRID(ST_MakePoint(-70.4365, 9.3662), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '0364c118-7c00-4171-a7b1-fd1e70ff21b9',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valera' AND slug = 'trujillo-capital' LIMIT 1),
  'zone-valera', 'TC-C02', 'Corredor Comercial Norte Trujillo Cap.',
  9.3678, -70.4353, 100, '{"north":9.3687,"south":9.3669,"east":-70.4344,"west":-70.4362}'::jsonb,
  ST_SetSRID(ST_MakePoint(-70.4353, 9.3678), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'c7635176-33ed-4225-a9f3-74907460e5e0', 'zone-valera',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valera' AND slug = 'trujillo-capital' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-valera' AND s.slug = 'trujillo-capital' AND b.code = 'TC-C02' LIMIT 1),
  'trujillo-capital', 'Esquina Comercial Norte Casco Central de Trujillo (TC-C02)', 'LANDMARK', 'A 200m al norte de Plaza Bolívar de Trujillo',
  9.3678, -70.4353, ST_SetSRID(ST_MakePoint(-70.4353, 9.3678), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-yaracuy', 'yaracuy', 'Yaracuy', 'San Felipe',
  'enyaracuy.esmasbarato.com', '{}'::text[], 'active',
  10.3398, -68.7425, 190
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-san-felipe', 'state-yaracuy', 'san-felipe', 'ensanfelipe.esmasbarato.com', '{}'::text[],
  'enSanFelipe', 'San Felipe', 'San Felipe', 'Yaracuy',
  NULL, '+100', 'active', TRUE,
  '[{"id":"independencia-sf","label":"Av. Libertador / Independencia","shortLabel":"San Felipe"},{"id":"yaritagua","label":"Centro Comercial de Yaritagua","shortLabel":"Yaritagua"}]'::jsonb, 10.3398, -68.7425, '{"north":10.3748,"south":10.3048,"east":-68.7075,"west":-68.7775}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-felipe-independencia-sf', 'zone-san-felipe', 'independencia-sf', 'Av. Libertador / Independencia',
  'San Felipe', 10.3385, -68.7442, '{"north":10.345,"south":10.332,"east":-68.7377,"west":-68.7507}'::jsonb,
  ST_MakeEnvelope(-68.7507, 10.332, -68.7377, 10.345, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0ded397e-1d3f-4c9a-a7a5-1764fb44bbf6', 'zone-san-felipe',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-felipe' AND slug = 'independencia-sf' LIMIT 1),
  NULL, 'independencia-sf', 'Quinta Avenida / Av. Libertador San Felipe', 'PLAZA', 'Centro Comercial de San Felipe, Yaracuy',
  10.3385, -68.7442, ST_SetSRID(ST_MakePoint(-68.7442, 10.3385), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '605f7622-765d-43b3-a578-2a08e8bad41f',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-felipe' AND slug = 'independencia-sf' LIMIT 1),
  'zone-san-felipe', 'IS-C01', 'Casco Central / Eje Principal San Felipe',
  10.3385, -68.7442, 100, '{"north":10.3394,"south":10.3376,"east":-68.7433,"west":-68.7451}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.7442, 10.3385), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '4848e3db-ca0c-4e50-af2b-a073c2931ec4', 'zone-san-felipe',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-felipe' AND slug = 'independencia-sf' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-felipe' AND s.slug = 'independencia-sf' AND b.code = 'IS-C01' LIMIT 1),
  'independencia-sf', 'Punto Central Av. Libertador / Independencia (IS-C01)', 'LANDMARK', 'Frente a Quinta Avenida / Av. Libertador San Felipe, San Felipe',
  10.3385, -68.7442, ST_SetSRID(ST_MakePoint(-68.7442, 10.3385), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '54dd33d0-cf41-4a66-a288-ba39e9835041',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-felipe' AND slug = 'independencia-sf' LIMIT 1),
  'zone-san-felipe', 'IS-C02', 'Corredor Comercial Norte San Felipe',
  10.3401, -68.743, 100, '{"north":10.341,"south":10.3392,"east":-68.7421,"west":-68.7439}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.743, 10.3401), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f59d95ca-d226-44e9-a8fa-8c50c0eab1cc', 'zone-san-felipe',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-felipe' AND slug = 'independencia-sf' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-felipe' AND s.slug = 'independencia-sf' AND b.code = 'IS-C02' LIMIT 1),
  'independencia-sf', 'Esquina Comercial Norte Av. Libertador / Independencia (IS-C02)', 'LANDMARK', 'A 200m al norte de Quinta Avenida / Av. Libertador San Felipe',
  10.3401, -68.743, ST_SetSRID(ST_MakePoint(-68.743, 10.3401), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-felipe-yaritagua', 'zone-san-felipe', 'yaritagua', 'Centro Comercial de Yaritagua',
  'Yaritagua', 10.0802, -69.1262, '{"north":10.0867,"south":10.0737,"east":-69.1197,"west":-69.1327}'::jsonb,
  ST_MakeEnvelope(-69.1327, 10.0737, -69.1197, 10.0867, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '38a20121-a822-4a86-a028-8c8aa5136557', 'zone-san-felipe',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-felipe' AND slug = 'yaritagua' LIMIT 1),
  NULL, 'yaritagua', 'Plaza Bolívar de Yaritagua', 'PLAZA', 'Carrera 7, Yaritagua',
  10.0802, -69.1262, ST_SetSRID(ST_MakePoint(-69.1262, 10.0802), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'c4c7de0c-347a-4faa-a33d-feb640d13a4a',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-felipe' AND slug = 'yaritagua' LIMIT 1),
  'zone-san-felipe', 'YAR-C01', 'Casco Central / Eje Principal Yaritagua',
  10.0802, -69.1262, 100, '{"north":10.0811,"south":10.0793,"east":-69.1253,"west":-69.1271}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.1262, 10.0802), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '1fa76a74-5292-45f1-a08f-a39702ff6af8', 'zone-san-felipe',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-felipe' AND slug = 'yaritagua' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-felipe' AND s.slug = 'yaritagua' AND b.code = 'YAR-C01' LIMIT 1),
  'yaritagua', 'Punto Central Centro Comercial de Yaritagua (YAR-C01)', 'LANDMARK', 'Frente a Plaza Bolívar de Yaritagua, San Felipe',
  10.0802, -69.1262, ST_SetSRID(ST_MakePoint(-69.1262, 10.0802), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '4290a285-1449-4ade-a1be-1273511350d8',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-felipe' AND slug = 'yaritagua' LIMIT 1),
  'zone-san-felipe', 'YAR-C02', 'Corredor Comercial Norte Yaritagua',
  10.0818, -69.125, 100, '{"north":10.0827,"south":10.0809,"east":-69.1241,"west":-69.1259}'::jsonb,
  ST_SetSRID(ST_MakePoint(-69.125, 10.0818), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '097b91d5-a918-4fde-a56e-61b1e63c093a', 'zone-san-felipe',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-felipe' AND slug = 'yaritagua' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-felipe' AND s.slug = 'yaritagua' AND b.code = 'YAR-C02' LIMIT 1),
  'yaritagua', 'Esquina Comercial Norte Centro Comercial de Yaritagua (YAR-C02)', 'LANDMARK', 'A 200m al norte de Plaza Bolívar de Yaritagua',
  10.0818, -69.125, ST_SetSRID(ST_MakePoint(-69.125, 10.0818), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-guarico', 'guarico', 'Guárico', 'San Juan / Valle de la Pascua',
  'enguarico.esmasbarato.com', '{}'::text[], 'active',
  9.9115, -67.3538, 200
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-san-juan-morros', 'state-guarico', 'san-juan-morros', 'ensanjuandelosmorros.esmasbarato.com', '{}'::text[],
  'enSanJuan', 'San Juan / Guárico', 'San Juan de los Morros', 'Guárico',
  NULL, '+100', 'active', TRUE,
  '[{"id":"bolivar-san-juan","label":"Av. Bolívar San Juan de los Morros","shortLabel":"San Juan"},{"id":"valle-la-pascua","label":"Centro Valle de la Pascua","shortLabel":"Valle Pascua"},{"id":"calabozo-centro","label":"Casco Comercial de Calabozo","shortLabel":"Calabozo"}]'::jsonb, 9.9115, -67.3538, '{"north":9.9465,"south":9.8765,"east":-67.3188,"west":-67.3888}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-juan-morros-bolivar-san-juan', 'zone-san-juan-morros', 'bolivar-san-juan', 'Av. Bolívar San Juan de los Morros',
  'San Juan', 9.9118, -67.3542, '{"north":9.9183,"south":9.9053,"east":-67.3477,"west":-67.3607}'::jsonb,
  ST_MakeEnvelope(-67.3607, 9.9053, -67.3477, 9.9183, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '21d0a0bb-3f19-4a4e-a641-ec019a41f7a9', 'zone-san-juan-morros',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'bolivar-san-juan' LIMIT 1),
  NULL, 'bolivar-san-juan', 'Monumento San Juanote / Plaza Los Morros', 'PLAZA', 'Av. Bolívar, San Juan de los Morros',
  9.9118, -67.3542, ST_SetSRID(ST_MakePoint(-67.3542, 9.9118), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '2b0928c7-3772-4df1-a89f-c00a3290cebd',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'bolivar-san-juan' LIMIT 1),
  'zone-san-juan-morros', 'BSJ-C01', 'Casco Central / Eje Principal San Juan',
  9.9118, -67.3542, 100, '{"north":9.9127,"south":9.9109,"east":-67.3533,"west":-67.3551}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.3542, 9.9118), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '78710abd-df3d-427c-a5f4-512ae7bdb902', 'zone-san-juan-morros',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'bolivar-san-juan' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-juan-morros' AND s.slug = 'bolivar-san-juan' AND b.code = 'BSJ-C01' LIMIT 1),
  'bolivar-san-juan', 'Punto Central Av. Bolívar San Juan de los Morros (BSJ-C01)', 'LANDMARK', 'Frente a Monumento San Juanote / Plaza Los Morros, San Juan de los Morros',
  9.9118, -67.3542, ST_SetSRID(ST_MakePoint(-67.3542, 9.9118), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'd2859476-048f-4f14-a426-f1731ee4fc4e',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'bolivar-san-juan' LIMIT 1),
  'zone-san-juan-morros', 'BSJ-C02', 'Corredor Comercial Norte San Juan',
  9.9134, -67.353, 100, '{"north":9.9143,"south":9.9125,"east":-67.3521,"west":-67.3539}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.353, 9.9134), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'dbe3bef1-9d74-45df-a55d-e7470bff185c', 'zone-san-juan-morros',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'bolivar-san-juan' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-juan-morros' AND s.slug = 'bolivar-san-juan' AND b.code = 'BSJ-C02' LIMIT 1),
  'bolivar-san-juan', 'Esquina Comercial Norte Av. Bolívar San Juan de los Morros (BSJ-C02)', 'LANDMARK', 'A 200m al norte de Monumento San Juanote / Plaza Los Morros',
  9.9134, -67.353, ST_SetSRID(ST_MakePoint(-67.353, 9.9134), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-juan-morros-valle-la-pascua', 'zone-san-juan-morros', 'valle-la-pascua', 'Centro Valle de la Pascua',
  'Valle Pascua', 9.2155, -66.0078, '{"north":9.222,"south":9.209,"east":-66.0013,"west":-66.0143}'::jsonb,
  ST_MakeEnvelope(-66.0143, 9.209, -66.0013, 9.222, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e555d7f9-d763-4dd7-a63f-039253a2ca87', 'zone-san-juan-morros',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'valle-la-pascua' LIMIT 1),
  NULL, 'valle-la-pascua', 'C.C. Hiper Galerías Valle de la Pascua', 'MALL', 'Av. Rómulo Gallegos, Valle de la Pascua',
  9.2155, -66.0078, ST_SetSRID(ST_MakePoint(-66.0078, 9.2155), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '51d041b7-cac1-40b4-a115-7a92c08f87e6',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'valle-la-pascua' LIMIT 1),
  'zone-san-juan-morros', 'VLP-C01', 'Casco Central / Eje Principal Valle Pascua',
  9.2155, -66.0078, 100, '{"north":9.2164,"south":9.2146,"east":-66.0069,"west":-66.0087}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.0078, 9.2155), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '74efaafb-f3e7-41f8-a14a-b49c604fc1fd', 'zone-san-juan-morros',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'valle-la-pascua' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-juan-morros' AND s.slug = 'valle-la-pascua' AND b.code = 'VLP-C01' LIMIT 1),
  'valle-la-pascua', 'Punto Central Centro Valle de la Pascua (VLP-C01)', 'LANDMARK', 'Frente a C.C. Hiper Galerías Valle de la Pascua, San Juan de los Morros',
  9.2155, -66.0078, ST_SetSRID(ST_MakePoint(-66.0078, 9.2155), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ccd870e8-b625-42a8-acf7-923ee6ee44df',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'valle-la-pascua' LIMIT 1),
  'zone-san-juan-morros', 'VLP-C02', 'Corredor Comercial Norte Valle Pascua',
  9.2171, -66.0066, 100, '{"north":9.218,"south":9.2162,"east":-66.0057,"west":-66.0075}'::jsonb,
  ST_SetSRID(ST_MakePoint(-66.0066, 9.2171), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '42ce4c46-a8bc-4bef-a49a-6c78b5d0f0f1', 'zone-san-juan-morros',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'valle-la-pascua' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-juan-morros' AND s.slug = 'valle-la-pascua' AND b.code = 'VLP-C02' LIMIT 1),
  'valle-la-pascua', 'Esquina Comercial Norte Centro Valle de la Pascua (VLP-C02)', 'LANDMARK', 'A 200m al norte de C.C. Hiper Galerías Valle de la Pascua',
  9.2171, -66.0066, ST_SetSRID(ST_MakePoint(-66.0066, 9.2171), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-juan-morros-calabozo-centro', 'zone-san-juan-morros', 'calabozo-centro', 'Casco Comercial de Calabozo',
  'Calabozo', 8.9242, -67.4292, '{"north":8.9307,"south":8.9177,"east":-67.4227,"west":-67.4357}'::jsonb,
  ST_MakeEnvelope(-67.4357, 8.9177, -67.4227, 8.9307, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '59b6b37e-dca3-44bd-acb5-7fa80e554323', 'zone-san-juan-morros',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'calabozo-centro' LIMIT 1),
  NULL, 'calabozo-centro', 'Catedral y Plaza Bolívar de Calabozo', 'PLAZA', 'Carrera 12, Calabozo',
  8.9242, -67.4292, ST_SetSRID(ST_MakePoint(-67.4292, 8.9242), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '8866292b-ace0-48d6-ac94-9960330b9bf4',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'calabozo-centro' LIMIT 1),
  'zone-san-juan-morros', 'CC-C01', 'Casco Central / Eje Principal Calabozo',
  8.9242, -67.4292, 100, '{"north":8.9251,"south":8.9233,"east":-67.4283,"west":-67.4301}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.4292, 8.9242), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'b14fa1d0-67a4-497e-a98d-7bf8c23168cd', 'zone-san-juan-morros',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'calabozo-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-juan-morros' AND s.slug = 'calabozo-centro' AND b.code = 'CC-C01' LIMIT 1),
  'calabozo-centro', 'Punto Central Casco Comercial de Calabozo (CC-C01)', 'LANDMARK', 'Frente a Catedral y Plaza Bolívar de Calabozo, San Juan de los Morros',
  8.9242, -67.4292, ST_SetSRID(ST_MakePoint(-67.4292, 8.9242), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '698429fb-b9db-4da7-af6b-49a1b6ab33d6',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'calabozo-centro' LIMIT 1),
  'zone-san-juan-morros', 'CC-C02', 'Corredor Comercial Norte Calabozo',
  8.9258, -67.428, 100, '{"north":8.9267,"south":8.9249,"east":-67.4271,"west":-67.4289}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.428, 8.9258), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f0caa9b9-ced2-474b-a825-e41d29fffa7b', 'zone-san-juan-morros',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-juan-morros' AND slug = 'calabozo-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-juan-morros' AND s.slug = 'calabozo-centro' AND b.code = 'CC-C02' LIMIT 1),
  'calabozo-centro', 'Esquina Comercial Norte Casco Comercial de Calabozo (CC-C02)', 'LANDMARK', 'A 200m al norte de Catedral y Plaza Bolívar de Calabozo',
  8.9258, -67.428, ST_SetSRID(ST_MakePoint(-67.428, 8.9258), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-cojedes', 'cojedes', 'Cojedes', 'San Carlos / Tinaquillo',
  'encojedes.esmasbarato.com', '{}'::text[], 'active',
  9.6612, -68.5827, 210
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-san-carlos', 'state-cojedes', 'san-carlos', 'ensancarlos.esmasbarato.com', '{}'::text[],
  'enSanCarlos', 'San Carlos', 'San Carlos', 'Cojedes',
  NULL, '+100', 'active', TRUE,
  '[{"id":"bolivar-san-carlos","label":"Av. Bolívar de San Carlos","shortLabel":"San Carlos"},{"id":"tinaquillo-centro","label":"Av. Miranda de Tinaquillo","shortLabel":"Tinaquillo"}]'::jsonb, 9.6612, -68.5827, '{"north":9.6962,"south":9.6262,"east":-68.5477,"west":-68.6177}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-carlos-bolivar-san-carlos', 'zone-san-carlos', 'bolivar-san-carlos', 'Av. Bolívar de San Carlos',
  'San Carlos', 9.6625, -68.5842, '{"north":9.669,"south":9.656,"east":-68.5777,"west":-68.5907}'::jsonb,
  ST_MakeEnvelope(-68.5907, 9.656, -68.5777, 9.669, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5baa9aa6-5566-4390-abbc-9cea01f1efb2', 'zone-san-carlos',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-carlos' AND slug = 'bolivar-san-carlos' LIMIT 1),
  NULL, 'bolivar-san-carlos', 'Redoma El Mango / Av. Bolívar San Carlos', 'PLAZA', 'Av. Bolívar, San Carlos, Cojedes',
  9.6625, -68.5842, ST_SetSRID(ST_MakePoint(-68.5842, 9.6625), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '05bc16b1-b5b2-4167-a764-06669aac4d0c',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-carlos' AND slug = 'bolivar-san-carlos' LIMIT 1),
  'zone-san-carlos', 'BSC-C01', 'Casco Central / Eje Principal San Carlos',
  9.6625, -68.5842, 100, '{"north":9.6634,"south":9.6616,"east":-68.5833,"west":-68.5851}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.5842, 9.6625), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ba28c034-4f57-489b-a758-2eb2a66f7347', 'zone-san-carlos',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-carlos' AND slug = 'bolivar-san-carlos' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-carlos' AND s.slug = 'bolivar-san-carlos' AND b.code = 'BSC-C01' LIMIT 1),
  'bolivar-san-carlos', 'Punto Central Av. Bolívar de San Carlos (BSC-C01)', 'LANDMARK', 'Frente a Redoma El Mango / Av. Bolívar San Carlos, San Carlos',
  9.6625, -68.5842, ST_SetSRID(ST_MakePoint(-68.5842, 9.6625), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '58f3b420-848f-463d-ae0c-066446867711',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-carlos' AND slug = 'bolivar-san-carlos' LIMIT 1),
  'zone-san-carlos', 'BSC-C02', 'Corredor Comercial Norte San Carlos',
  9.6641, -68.583, 100, '{"north":9.665,"south":9.6632,"east":-68.5821,"west":-68.5839}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.583, 9.6641), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'e3a9c4a1-8184-4dcd-a5ce-a574e01ea0da', 'zone-san-carlos',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-carlos' AND slug = 'bolivar-san-carlos' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-carlos' AND s.slug = 'bolivar-san-carlos' AND b.code = 'BSC-C02' LIMIT 1),
  'bolivar-san-carlos', 'Esquina Comercial Norte Av. Bolívar de San Carlos (BSC-C02)', 'LANDMARK', 'A 200m al norte de Redoma El Mango / Av. Bolívar San Carlos',
  9.6641, -68.583, ST_SetSRID(ST_MakePoint(-68.583, 9.6641), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-carlos-tinaquillo-centro', 'zone-san-carlos', 'tinaquillo-centro', 'Av. Miranda de Tinaquillo',
  'Tinaquillo', 9.9188, -68.3048, '{"north":9.9253,"south":9.9123,"east":-68.2983,"west":-68.3113}'::jsonb,
  ST_MakeEnvelope(-68.3113, 9.9123, -68.2983, 9.9253, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '48c9f906-9b66-41b7-aa5c-dc268ed55da6', 'zone-san-carlos',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-carlos' AND slug = 'tinaquillo-centro' LIMIT 1),
  NULL, 'tinaquillo-centro', 'Arco de Taguanes / Centro Tinaquillo', 'PLAZA', 'Av. Miranda, Tinaquillo',
  9.9188, -68.3048, ST_SetSRID(ST_MakePoint(-68.3048, 9.9188), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '85425515-34c5-4a09-a0bf-8cd9ab03b14e',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-carlos' AND slug = 'tinaquillo-centro' LIMIT 1),
  'zone-san-carlos', 'TC-C01', 'Casco Central / Eje Principal Tinaquillo',
  9.9188, -68.3048, 100, '{"north":9.9197,"south":9.9179,"east":-68.3039,"west":-68.3057}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.3048, 9.9188), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'ca87e772-23d6-44da-a6a5-701e51342f70', 'zone-san-carlos',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-carlos' AND slug = 'tinaquillo-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-carlos' AND s.slug = 'tinaquillo-centro' AND b.code = 'TC-C01' LIMIT 1),
  'tinaquillo-centro', 'Punto Central Av. Miranda de Tinaquillo (TC-C01)', 'LANDMARK', 'Frente a Arco de Taguanes / Centro Tinaquillo, San Carlos',
  9.9188, -68.3048, ST_SetSRID(ST_MakePoint(-68.3048, 9.9188), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '2e99b118-11a1-431c-a010-63a1838fa545',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-carlos' AND slug = 'tinaquillo-centro' LIMIT 1),
  'zone-san-carlos', 'TC-C02', 'Corredor Comercial Norte Tinaquillo',
  9.9204, -68.3036, 100, '{"north":9.9213,"south":9.9195,"east":-68.3027,"west":-68.3045}'::jsonb,
  ST_SetSRID(ST_MakePoint(-68.3036, 9.9204), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '40af44ee-068c-4000-ae27-718deb8867c4', 'zone-san-carlos',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-carlos' AND slug = 'tinaquillo-centro' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-carlos' AND s.slug = 'tinaquillo-centro' AND b.code = 'TC-C02' LIMIT 1),
  'tinaquillo-centro', 'Esquina Comercial Norte Av. Miranda de Tinaquillo (TC-C02)', 'LANDMARK', 'A 200m al norte de Arco de Taguanes / Centro Tinaquillo',
  9.9204, -68.3036, ST_SetSRID(ST_MakePoint(-68.3036, 9.9204), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-apure', 'apure', 'Apure', 'San Fernando de Apure',
  'enapure.esmasbarato.com', '{}'::text[], 'active',
  7.8878, -67.4724, 220
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-san-fernando', 'state-apure', 'san-fernando', 'ensanfernando.esmasbarato.com', '{}'::text[],
  'enSanFernando', 'San Fernando', 'San Fernando de Apure', 'Apure',
  NULL, '+100', 'active', TRUE,
  '[{"id":"paseo-libertador-sf","label":"Paseo Libertador / Av. Carabobo","shortLabel":"San Fernando"},{"id":"biruaca","label":"Corredor Comercial Biruaca","shortLabel":"Biruaca"}]'::jsonb, 7.8878, -67.4724, '{"north":7.9228,"south":7.8528,"east":-67.4374,"west":-67.5074}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-fernando-paseo-libertador-sf', 'zone-san-fernando', 'paseo-libertador-sf', 'Paseo Libertador / Av. Carabobo',
  'San Fernando', 7.8892, -67.4718, '{"north":7.8957,"south":7.8827,"east":-67.4653,"west":-67.4783}'::jsonb,
  ST_MakeEnvelope(-67.4783, 7.8827, -67.4653, 7.8957, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '29052dcc-c0d6-4291-a46a-00fd16115b28', 'zone-san-fernando',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-fernando' AND slug = 'paseo-libertador-sf' LIMIT 1),
  NULL, 'paseo-libertador-sf', 'Monumento a San Fernando / Paseo Libertador', 'PLAZA', 'Paseo Libertador, San Fernando de Apure',
  7.8892, -67.4718, ST_SetSRID(ST_MakePoint(-67.4718, 7.8892), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '6e783f76-45f1-4968-a6bb-f3498bddc7ae',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-fernando' AND slug = 'paseo-libertador-sf' LIMIT 1),
  'zone-san-fernando', 'PLS-C01', 'Casco Central / Eje Principal San Fernando',
  7.8892, -67.4718, 100, '{"north":7.8901,"south":7.8883,"east":-67.4709,"west":-67.4727}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.4718, 7.8892), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '6a6bf16e-8aa2-4178-a2f6-44f470e930bc', 'zone-san-fernando',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-fernando' AND slug = 'paseo-libertador-sf' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-fernando' AND s.slug = 'paseo-libertador-sf' AND b.code = 'PLS-C01' LIMIT 1),
  'paseo-libertador-sf', 'Punto Central Paseo Libertador / Av. Carabobo (PLS-C01)', 'LANDMARK', 'Frente a Monumento a San Fernando / Paseo Libertador, San Fernando de Apure',
  7.8892, -67.4718, ST_SetSRID(ST_MakePoint(-67.4718, 7.8892), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '1b2fe622-5bcc-40f5-af01-17800ec79eef',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-fernando' AND slug = 'paseo-libertador-sf' LIMIT 1),
  'zone-san-fernando', 'PLS-C02', 'Corredor Comercial Norte San Fernando',
  7.8908, -67.4706, 100, '{"north":7.8917,"south":7.8899,"east":-67.4697,"west":-67.4715}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.4706, 7.8908), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '49379169-e5d2-4a07-aa02-255af0f42422', 'zone-san-fernando',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-fernando' AND slug = 'paseo-libertador-sf' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-fernando' AND s.slug = 'paseo-libertador-sf' AND b.code = 'PLS-C02' LIMIT 1),
  'paseo-libertador-sf', 'Esquina Comercial Norte Paseo Libertador / Av. Carabobo (PLS-C02)', 'LANDMARK', 'A 200m al norte de Monumento a San Fernando / Paseo Libertador',
  7.8908, -67.4706, ST_SetSRID(ST_MakePoint(-67.4706, 7.8908), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-san-fernando-biruaca', 'zone-san-fernando', 'biruaca', 'Corredor Comercial Biruaca',
  'Biruaca', 7.8448, -67.5168, '{"north":7.8513,"south":7.8383,"east":-67.5103,"west":-67.5233}'::jsonb,
  ST_MakeEnvelope(-67.5233, 7.8383, -67.5103, 7.8513, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '119af6e5-0aaf-4661-a7d0-b6c0d60d556e', 'zone-san-fernando',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-fernando' AND slug = 'biruaca' LIMIT 1),
  NULL, 'biruaca', 'Redoma de Biruaca', 'LANDMARK', 'Troncal 2, Biruaca, Apure',
  7.8448, -67.5168, ST_SetSRID(ST_MakePoint(-67.5168, 7.8448), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '22cc9274-c916-4491-ae09-31c989b6acd4',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-fernando' AND slug = 'biruaca' LIMIT 1),
  'zone-san-fernando', 'BIR-C01', 'Casco Central / Eje Principal Biruaca',
  7.8448, -67.5168, 100, '{"north":7.8457,"south":7.8439,"east":-67.5159,"west":-67.5177}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.5168, 7.8448), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '61683a2e-e921-4f3f-a6a8-2449e0463c00', 'zone-san-fernando',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-fernando' AND slug = 'biruaca' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-fernando' AND s.slug = 'biruaca' AND b.code = 'BIR-C01' LIMIT 1),
  'biruaca', 'Punto Central Corredor Comercial Biruaca (BIR-C01)', 'LANDMARK', 'Frente a Redoma de Biruaca, San Fernando de Apure',
  7.8448, -67.5168, ST_SetSRID(ST_MakePoint(-67.5168, 7.8448), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '3b59b7c0-e254-4ee0-aaf6-ad64ee7d54ed',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-fernando' AND slug = 'biruaca' LIMIT 1),
  'zone-san-fernando', 'BIR-C02', 'Corredor Comercial Norte Biruaca',
  7.8464, -67.5156, 100, '{"north":7.8473,"south":7.8455,"east":-67.5147,"west":-67.5165}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.5156, 7.8464), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '45dc4586-32eb-4c31-ae92-3d9ac3790b1d', 'zone-san-fernando',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-san-fernando' AND slug = 'biruaca' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-san-fernando' AND s.slug = 'biruaca' AND b.code = 'BIR-C02' LIMIT 1),
  'biruaca', 'Esquina Comercial Norte Corredor Comercial Biruaca (BIR-C02)', 'LANDMARK', 'A 200m al norte de Redoma de Biruaca',
  7.8464, -67.5156, ST_SetSRID(ST_MakePoint(-67.5156, 7.8464), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-delta-amacuro', 'delta-amacuro', 'Delta Amacuro', 'Tucupita',
  'endeltaamacuro.esmasbarato.com', '{}'::text[], 'active',
  9.058, -62.05, 230
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-tucupita', 'state-delta-amacuro', 'tucupita', 'entucupita.esmasbarato.com', '{}'::text[],
  'enTucupita', 'Tucupita', 'Tucupita', 'Delta Amacuro',
  NULL, '+100', 'active', TRUE,
  '[{"id":"paseo-manamo","label":"Paseo Manamo / Centro Tucupita","shortLabel":"Tucupita"}]'::jsonb, 9.058, -62.05, '{"north":9.093,"south":9.023,"east":-62.015,"west":-62.085}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-tucupita-paseo-manamo', 'zone-tucupita', 'paseo-manamo', 'Paseo Manamo / Centro Tucupita',
  'Tucupita', 9.0588, -62.0512, '{"north":9.0653,"south":9.0523,"east":-62.0447,"west":-62.0577}'::jsonb,
  ST_MakeEnvelope(-62.0577, 9.0523, -62.0447, 9.0653, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'b8bffe53-43e6-4c3f-aafd-cb382171650f', 'zone-tucupita',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-tucupita' AND slug = 'paseo-manamo' LIMIT 1),
  NULL, 'paseo-manamo', 'Catedral Divina Pastora / Paseo Manamo', 'PLAZA', 'Calle Centurión con Paseo Manamo, Tucupita',
  9.0588, -62.0512, ST_SetSRID(ST_MakePoint(-62.0512, 9.0588), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'ed73af42-f265-44cc-aca1-51216c30b4e8',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-tucupita' AND slug = 'paseo-manamo' LIMIT 1),
  'zone-tucupita', 'PM-C01', 'Casco Central / Eje Principal Tucupita',
  9.0588, -62.0512, 100, '{"north":9.0597,"south":9.0579,"east":-62.0503,"west":-62.0521}'::jsonb,
  ST_SetSRID(ST_MakePoint(-62.0512, 9.0588), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '5752b38f-f324-401b-a6bc-7fcb31a307ba', 'zone-tucupita',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-tucupita' AND slug = 'paseo-manamo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-tucupita' AND s.slug = 'paseo-manamo' AND b.code = 'PM-C01' LIMIT 1),
  'paseo-manamo', 'Punto Central Paseo Manamo / Centro Tucupita (PM-C01)', 'LANDMARK', 'Frente a Catedral Divina Pastora / Paseo Manamo, Tucupita',
  9.0588, -62.0512, ST_SetSRID(ST_MakePoint(-62.0512, 9.0588), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  'b4feb262-b486-4d7a-a539-9cb5444670b7',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-tucupita' AND slug = 'paseo-manamo' LIMIT 1),
  'zone-tucupita', 'PM-C02', 'Corredor Comercial Norte Tucupita',
  9.0604, -62.05, 100, '{"north":9.0613,"south":9.0595,"east":-62.0491,"west":-62.0509}'::jsonb,
  ST_SetSRID(ST_MakePoint(-62.05, 9.0604), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'fb5f7bce-1e70-4981-a3d0-28f0186e4b33', 'zone-tucupita',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-tucupita' AND slug = 'paseo-manamo' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-tucupita' AND s.slug = 'paseo-manamo' AND b.code = 'PM-C02' LIMIT 1),
  'paseo-manamo', 'Esquina Comercial Norte Paseo Manamo / Centro Tucupita (PM-C02)', 'LANDMARK', 'A 200m al norte de Catedral Divina Pastora / Paseo Manamo',
  9.0604, -62.05, ST_SetSRID(ST_MakePoint(-62.05, 9.0604), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  'state-amazonas', 'amazonas', 'Amazonas', 'Puerto Ayacucho',
  'enamazonas.esmasbarato.com', '{}'::text[], 'active',
  5.6639, -67.6236, 240
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();
INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  'zone-puerto-ayacucho', 'state-amazonas', 'puerto-ayacucho', 'enpuertoayacucho.esmasbarato.com', '{}'::text[],
  'enPuertoAyacucho', 'Puerto Ayacucho', 'Puerto Ayacucho', 'Amazonas',
  NULL, '+100', 'active', TRUE,
  '[{"id":"av-orinoco-ayacucho","label":"Av. Orinoco / Av. 23 de Enero","shortLabel":"Pto. Ayacucho"}]'::jsonb, 5.6639, -67.6236, '{"north":5.6989,"south":5.6289,"east":-67.5886,"west":-67.6586}'::jsonb, '{"holder_name":"dPana Soft / esmasbarato Hub","holder_id":"J-50123456-0","pago_movil_bank":"Banesco (0134)","pago_movil_phone":"0414-3662876","zelle_email":"ventas@esmasbarato.com","binance_id":"esmasbarato-VE"}'::jsonb
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();
INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  'sec-puerto-ayacucho-av-orinoco-ayacucho', 'zone-puerto-ayacucho', 'av-orinoco-ayacucho', 'Av. Orinoco / Av. 23 de Enero',
  'Pto. Ayacucho', 5.6645, -67.6248, '{"north":5.671,"south":5.658,"east":-67.6183,"west":-67.6313}'::jsonb,
  ST_MakeEnvelope(-67.6313, 5.658, -67.6183, 5.671, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  '0ae35791-07a2-4b67-a87e-76e1c83c459b', 'zone-puerto-ayacucho',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ayacucho' AND slug = 'av-orinoco-ayacucho' LIMIT 1),
  NULL, 'av-orinoco-ayacucho', 'Mercado Indígena / Plaza Bolívar Puerto Ayacucho', 'PLAZA', 'Av. Orinoco, Puerto Ayacucho',
  5.6645, -67.6248, ST_SetSRID(ST_MakePoint(-67.6248, 5.6645), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '683052e1-84bd-4125-a135-a7c2b8365aa0',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ayacucho' AND slug = 'av-orinoco-ayacucho' LIMIT 1),
  'zone-puerto-ayacucho', 'AOA-C01', 'Casco Central / Eje Principal Pto. Ayacucho',
  5.6645, -67.6248, 100, '{"north":5.6654,"south":5.6636,"east":-67.6239,"west":-67.6257}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.6248, 5.6645), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'f20905db-834e-49d0-afc1-9ead740b44fe', 'zone-puerto-ayacucho',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ayacucho' AND slug = 'av-orinoco-ayacucho' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-puerto-ayacucho' AND s.slug = 'av-orinoco-ayacucho' AND b.code = 'AOA-C01' LIMIT 1),
  'av-orinoco-ayacucho', 'Punto Central Av. Orinoco / Av. 23 de Enero (AOA-C01)', 'LANDMARK', 'Frente a Mercado Indígena / Plaza Bolívar Puerto Ayacucho, Puerto Ayacucho',
  5.6645, -67.6248, ST_SetSRID(ST_MakePoint(-67.6248, 5.6645), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;
INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  '5b05299a-7b70-47c3-ad15-3782c17caecd',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ayacucho' AND slug = 'av-orinoco-ayacucho' LIMIT 1),
  'zone-puerto-ayacucho', 'AOA-C02', 'Corredor Comercial Norte Pto. Ayacucho',
  5.6661, -67.6236, 100, '{"north":5.667,"south":5.6652,"east":-67.6227,"west":-67.6245}'::jsonb,
  ST_SetSRID(ST_MakePoint(-67.6236, 5.6661), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;
INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  'b985b186-0219-454f-a552-0dcf53e2a8d8', 'zone-puerto-ayacucho',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-puerto-ayacucho' AND slug = 'av-orinoco-ayacucho' LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = 'zone-puerto-ayacucho' AND s.slug = 'av-orinoco-ayacucho' AND b.code = 'AOA-C02' LIMIT 1),
  'av-orinoco-ayacucho', 'Esquina Comercial Norte Av. Orinoco / Av. 23 de Enero (AOA-C02)', 'LANDMARK', 'A 200m al norte de Mercado Indígena / Plaza Bolívar Puerto Ayacucho',
  5.6661, -67.6236, ST_SetSRID(ST_MakePoint(-67.6236, 5.6661), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;

DELETE FROM public.geo_blocks
WHERE code IN ('PB-R01-C01', 'PB-R01-C02', 'PS-R01-C01', 'BC-R01-C01')
  AND raw_count = 0;

DELETE FROM public.zones
WHERE id = 'zone-la-guaira'
  AND NOT EXISTS (SELECT 1 FROM public.businesses WHERE zone_id = 'zone-la-guaira');

COMMIT;
NOTIFY pgrst, 'reload schema';
