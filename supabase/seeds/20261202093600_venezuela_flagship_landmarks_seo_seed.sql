-- Fecha y hora: 2026-12-02 09:36:00-04:00 (America/Caracas)
-- Hitos Flagship SEO y enriquecimiento de metadatos nacionales (24 Entidades)
BEGIN;

INSERT INTO public.geo_anchors (
  id, slug, state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_popular, is_active
) VALUES (
  'e435d524-be17-4536-a7ab-2ac8e0537e10', 'parque-del-oeste-ali-primera-salida-metro-gato-negro-catia', 'state-distrito-capital', 'zone-catia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-catia' AND slug = 'gato-negro' LIMIT 1),
  'gato-negro', 'Parque del Oeste Alí Primera / Salida Metro Gato Negro', 'METRO', 'Av. Sucre, frente a Estación Gato Negro',
  10.5128, -66.9351, ST_SetSRID(ST_MakePoint(-66.9351, 10.5128), 4326), TRUE, TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  slug = EXCLUDED.slug,
  state_id = EXCLUDED.state_id,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  is_active = TRUE;

INSERT INTO public.geo_anchors (
  id, slug, state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_popular, is_active
) VALUES (
  '5ac6021f-01c1-4948-a087-cc876e5a75a0', 'plaza-bolivar-de-caracas-capitolio-el-silencio', 'state-distrito-capital', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'capitolio-centro' LIMIT 1),
  'capitolio-centro', 'Plaza Bolívar de Caracas / Capitolio', 'PUBLIC_OFFICE', 'Esquina de Las Monjas a Principal, Centro de Caracas',
  10.5061, -66.9146, ST_SetSRID(ST_MakePoint(-66.9146, 10.5061), 4326), TRUE, TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  slug = EXCLUDED.slug,
  state_id = EXCLUDED.state_id,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  is_active = TRUE;

INSERT INTO public.geo_anchors (
  id, slug, state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_popular, is_active
) VALUES (
  '34174ea8-cfef-4f23-a570-d82b4c799d29', 'terminal-nuevo-circo-estacion-la-hoyada-el-silencio', 'state-distrito-capital', 'zone-el-silencio',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-el-silencio' AND slug = 'capitolio-centro' LIMIT 1),
  'capitolio-centro', 'Terminal Nuevo Circo / Estación La Hoyada', 'TERMINAL', 'Av. Bolívar con Av. Lecuna, Caracas',
  10.5026, -66.9098, ST_SetSRID(ST_MakePoint(-66.9098, 10.5026), 4326), TRUE, TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  slug = EXCLUDED.slug,
  state_id = EXCLUDED.state_id,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  is_active = TRUE;

INSERT INTO public.geo_anchors (
  id, slug, state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_popular, is_active
) VALUES (
  '7b1a057d-99f6-40d5-ae5e-e9122389ddb4', 'ciudad-universitaria-ucv-hospital-clinico-universitario-sabana-grande', 'state-distrito-capital', 'zone-sabana-grande',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-sabana-grande' AND slug = 'plaza-venezuela' LIMIT 1),
  'plaza-venezuela', 'Ciudad Universitaria UCV / Hospital Clínico Universitario', 'UNIVERSITY', 'Plaza Venezuela, Parroquia El Recreo',
  10.4905, -66.8895, ST_SetSRID(ST_MakePoint(-66.8895, 10.4905), 4326), TRUE, TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  slug = EXCLUDED.slug,
  state_id = EXCLUDED.state_id,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  is_active = TRUE;

INSERT INTO public.geo_anchors (
  id, slug, state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_popular, is_active
) VALUES (
  '66195e55-3f66-4654-a602-2ce1c63bb4a6', 'centro-sambil-caracas-chacao-chacao', 'state-miranda', 'zone-chacao',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-chacao' AND slug = 'casco-chacao' LIMIT 1),
  'casco-chacao', 'Centro Sambil Caracas (Chacao)', 'MALL', 'Av. Libertador con Av. Francisco de Miranda, Chacao',
  10.4896, -66.8548, ST_SetSRID(ST_MakePoint(-66.8548, 10.4896), 4326), TRUE, TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  slug = EXCLUDED.slug,
  state_id = EXCLUDED.state_id,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  is_active = TRUE;

INSERT INTO public.geo_anchors (
  id, slug, state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_popular, is_active
) VALUES (
  '150f4b19-7506-4572-a55e-c97a90dd2759', 'terminal-de-oriente-antonio-jose-de-sucre-petare', 'state-miranda', 'zone-petare',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-petare' AND slug = 'la-urbina' LIMIT 1),
  'la-urbina', 'Terminal de Oriente Antonio José de Sucre', 'TERMINAL', 'Autopista Gran Mariscal de Ayacucho, Miranda',
  10.4765, -66.7745, ST_SetSRID(ST_MakePoint(-66.7745, 10.4765), 4326), TRUE, TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  slug = EXCLUDED.slug,
  state_id = EXCLUDED.state_id,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  is_active = TRUE;

INSERT INTO public.geo_anchors (
  id, slug, state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_popular, is_active
) VALUES (
  '23516404-89d7-467a-a2a8-a9a7f55f7237', 'aeropuerto-internacional-simon-bolivar-de-maiquetia-maiquetia', 'state-la-guaira', 'zone-maiquetia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maiquetia' AND slug = 'maiquetia-centro' LIMIT 1),
  'maiquetia-centro', 'Aeropuerto Internacional Simón Bolívar de Maiquetía', 'TERMINAL', 'Av. Intercomunal del Aeropuerto, Maiquetía, La Guaira',
  10.6031, -66.9906, ST_SetSRID(ST_MakePoint(-66.9906, 10.6031), 4326), TRUE, TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  slug = EXCLUDED.slug,
  state_id = EXCLUDED.state_id,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  is_active = TRUE;

INSERT INTO public.geo_anchors (
  id, slug, state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_popular, is_active
) VALUES (
  '49a689ae-10e2-4502-a34c-a2d70dad5773', 'basilica-de-nuestra-senora-de-chiquinquira-y-mercado-las-pulgas-maracaibo', 'state-zulia', 'zone-maracaibo',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracaibo' AND slug = 'cinco-de-julio' LIMIT 1),
  'cinco-de-julio', 'Basílica de Nuestra Señora de Chiquinquirá y Mercado Las Pulgas', 'MARKET', 'Casco Central de Maracaibo, Zulia',
  10.6427, -71.6125, ST_SetSRID(ST_MakePoint(-71.6125, 10.6427), 4326), TRUE, TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  slug = EXCLUDED.slug,
  state_id = EXCLUDED.state_id,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  is_active = TRUE;

INSERT INTO public.geo_anchors (
  id, slug, state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_popular, is_active
) VALUES (
  'a1922d70-e803-4856-a492-9a46e3db4395', 'sambil-valencia-redoma-de-guaparo-valencia', 'state-carabobo', 'zone-valencia',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-valencia' AND slug = 'el-vinedo-bolivar' LIMIT 1),
  'el-vinedo-bolivar', 'Sambil Valencia / Redoma de Guaparo', 'MALL', 'Av. Bolívar Norte / Mañongo, Carabobo',
  10.2286, -68.0044, ST_SetSRID(ST_MakePoint(-68.0044, 10.2286), 4326), TRUE, TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  slug = EXCLUDED.slug,
  state_id = EXCLUDED.state_id,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  is_active = TRUE;

INSERT INTO public.geo_anchors (
  id, slug, state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_popular, is_active
) VALUES (
  'e2bd555b-2354-4bdf-a526-29bac26eeb14', 'monumento-el-obelisco-mercado-mayorista-barquisimeto-barquisimeto', 'state-lara', 'zone-barquisimeto',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-barquisimeto' AND slug = 'este-trinitarias' LIMIT 1),
  'este-trinitarias', 'Monumento El Obelisco / Mercado Mayorista Barquisimeto', 'LANDMARK', 'Av. Libertador con Av. Florencio Jiménez, Lara',
  10.0642, -69.3578, ST_SetSRID(ST_MakePoint(-69.3578, 10.0642), 4326), TRUE, TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  slug = EXCLUDED.slug,
  state_id = EXCLUDED.state_id,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  is_active = TRUE;

INSERT INTO public.geo_anchors (
  id, slug, state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_popular, is_active
) VALUES (
  '2ac216ee-77fb-40ee-a835-0ddef2d0337d', 'terminal-central-de-pasajeros-de-maracay-maracay', 'state-aragua', 'zone-maracay',
  (SELECT id FROM public.geo_sectors WHERE zone_id = 'zone-maracay' AND slug = 'las-delicias' LIMIT 1),
  'las-delicias', 'Terminal Central de Pasajeros de Maracay', 'TERMINAL', 'Av. Constitución con Av. Fuerzas Aéreas, Aragua',
  10.2412, -67.5892, ST_SetSRID(ST_MakePoint(-67.5892, 10.2412), 4326), TRUE, TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  slug = EXCLUDED.slug,
  state_id = EXCLUDED.state_id,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  is_active = TRUE;
UPDATE public.geo_states SET iso_region = 'VE-A', seo_keywords = ARRAY['encaracas', 'comercios en caracas', 'ofertas en distrito capital', 'tiendas con cashea en caracas', 'directorios comerciales distrito capital']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Caracas (Distrito Capital) — encaracas.' WHERE id = 'state-distrito-capital';
UPDATE public.geo_states SET iso_region = 'VE-M', seo_keywords = ARRAY['enmiranda', 'comercios en gran caracas / miranda', 'ofertas en miranda', 'tiendas con cashea en gran caracas / miranda', 'directorios comerciales miranda']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Gran Caracas / Miranda (Miranda) — enmiranda.' WHERE id = 'state-miranda';
UPDATE public.geo_states SET iso_region = 'VE-X', seo_keywords = ARRAY['enlaguaira', 'comercios en la guaira', 'ofertas en la guaira', 'tiendas con cashea en la guaira', 'directorios comerciales la guaira']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en La Guaira (La Guaira) — enlaguaira.' WHERE id = 'state-la-guaira';
UPDATE public.geo_states SET iso_region = 'VE-V', seo_keywords = ARRAY['enzulia', 'comercios en maracaibo', 'ofertas en zulia', 'tiendas con cashea en maracaibo', 'directorios comerciales zulia']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Maracaibo (Zulia) — enzulia.' WHERE id = 'state-zulia';
UPDATE public.geo_states SET iso_region = 'VE-G', seo_keywords = ARRAY['encarabobo', 'comercios en valencia', 'ofertas en carabobo', 'tiendas con cashea en valencia', 'directorios comerciales carabobo']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Valencia (Carabobo) — encarabobo.' WHERE id = 'state-carabobo';
UPDATE public.geo_states SET iso_region = 'VE-K', seo_keywords = ARRAY['enlara', 'comercios en barquisimeto', 'ofertas en lara', 'tiendas con cashea en barquisimeto', 'directorios comerciales lara']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Barquisimeto (Lara) — enlara.' WHERE id = 'state-lara';
UPDATE public.geo_states SET iso_region = 'VE-D', seo_keywords = ARRAY['enaragua', 'comercios en maracay', 'ofertas en aragua', 'tiendas con cashea en maracay', 'directorios comerciales aragua']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Maracay (Aragua) — enaragua.' WHERE id = 'state-aragua';
UPDATE public.geo_states SET iso_region = 'VE-B', seo_keywords = ARRAY['enanzoategui', 'comercios en lechería / plc / barcelona', 'ofertas en anzoátegui', 'tiendas con cashea en lechería / plc / barcelona', 'directorios comerciales anzoátegui']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Lechería / PLC / Barcelona (Anzoátegui) — enanzoategui.' WHERE id = 'state-anzoategui';
UPDATE public.geo_states SET iso_region = 'VE-F', seo_keywords = ARRAY['enbolivar', 'comercios en puerto ordaz / ciudad guayana', 'ofertas en bolívar', 'tiendas con cashea en puerto ordaz / ciudad guayana', 'directorios comerciales bolívar']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Puerto Ordaz / Ciudad Guayana (Bolívar) — enbolivar.' WHERE id = 'state-bolivar';
UPDATE public.geo_states SET iso_region = 'VE-O', seo_keywords = ARRAY['ennuevaesparta', 'comercios en isla de margarita', 'ofertas en nueva esparta', 'tiendas con cashea en isla de margarita', 'directorios comerciales nueva esparta']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Isla de Margarita (Nueva Esparta) — ennuevaesparta.' WHERE id = 'state-nueva-esparta';
UPDATE public.geo_states SET iso_region = 'VE-S', seo_keywords = ARRAY['entachira', 'comercios en san cristóbal', 'ofertas en táchira', 'tiendas con cashea en san cristóbal', 'directorios comerciales táchira']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en San Cristóbal (Táchira) — entachira.' WHERE id = 'state-tachira';
UPDATE public.geo_states SET iso_region = 'VE-L', seo_keywords = ARRAY['enmerida', 'comercios en mérida', 'ofertas en mérida', 'tiendas con cashea en mérida', 'directorios comerciales mérida']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Mérida (Mérida) — enmerida.' WHERE id = 'state-merida';
UPDATE public.geo_states SET iso_region = 'VE-N', seo_keywords = ARRAY['enmonagas', 'comercios en maturín', 'ofertas en monagas', 'tiendas con cashea en maturín', 'directorios comerciales monagas']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Maturín (Monagas) — enmonagas.' WHERE id = 'state-monagas';
UPDATE public.geo_states SET iso_region = 'VE-I', seo_keywords = ARRAY['enfalcon', 'comercios en punto fijo / coro', 'ofertas en falcón', 'tiendas con cashea en punto fijo / coro', 'directorios comerciales falcón']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Punto Fijo / Coro (Falcón) — enfalcon.' WHERE id = 'state-falcon';
UPDATE public.geo_states SET iso_region = 'VE-P', seo_keywords = ARRAY['enportuguesa', 'comercios en acarigua - araure', 'ofertas en portuguesa', 'tiendas con cashea en acarigua - araure', 'directorios comerciales portuguesa']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Acarigua - Araure (Portuguesa) — enportuguesa.' WHERE id = 'state-portuguesa';
UPDATE public.geo_states SET iso_region = 'VE-E', seo_keywords = ARRAY['enbarinas', 'comercios en barinas', 'ofertas en barinas', 'tiendas con cashea en barinas', 'directorios comerciales barinas']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Barinas (Barinas) — enbarinas.' WHERE id = 'state-barinas';
UPDATE public.geo_states SET iso_region = 'VE-R', seo_keywords = ARRAY['ensucre', 'comercios en cumaná / carúpano', 'ofertas en sucre', 'tiendas con cashea en cumaná / carúpano', 'directorios comerciales sucre']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Cumaná / Carúpano (Sucre) — ensucre.' WHERE id = 'state-sucre';
UPDATE public.geo_states SET iso_region = 'VE-T', seo_keywords = ARRAY['entrujillo', 'comercios en valera', 'ofertas en trujillo', 'tiendas con cashea en valera', 'directorios comerciales trujillo']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Valera (Trujillo) — entrujillo.' WHERE id = 'state-trujillo';
UPDATE public.geo_states SET iso_region = 'VE-U', seo_keywords = ARRAY['enyaracuy', 'comercios en san felipe', 'ofertas en yaracuy', 'tiendas con cashea en san felipe', 'directorios comerciales yaracuy']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en San Felipe (Yaracuy) — enyaracuy.' WHERE id = 'state-yaracuy';
UPDATE public.geo_states SET iso_region = 'VE-J', seo_keywords = ARRAY['enguarico', 'comercios en san juan / valle de la pascua', 'ofertas en guárico', 'tiendas con cashea en san juan / valle de la pascua', 'directorios comerciales guárico']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en San Juan / Valle de la Pascua (Guárico) — enguarico.' WHERE id = 'state-guarico';
UPDATE public.geo_states SET iso_region = 'VE-H', seo_keywords = ARRAY['encojedes', 'comercios en san carlos / tinaquillo', 'ofertas en cojedes', 'tiendas con cashea en san carlos / tinaquillo', 'directorios comerciales cojedes']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en San Carlos / Tinaquillo (Cojedes) — encojedes.' WHERE id = 'state-cojedes';
UPDATE public.geo_states SET iso_region = 'VE-C', seo_keywords = ARRAY['enapure', 'comercios en san fernando de apure', 'ofertas en apure', 'tiendas con cashea en san fernando de apure', 'directorios comerciales apure']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en San Fernando de Apure (Apure) — enapure.' WHERE id = 'state-apure';
UPDATE public.geo_states SET iso_region = 'VE-Y', seo_keywords = ARRAY['endeltaamacuro', 'comercios en tucupita', 'ofertas en delta amacuro', 'tiendas con cashea en tucupita', 'directorios comerciales delta amacuro']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Tucupita (Delta Amacuro) — endeltaamacuro.' WHERE id = 'state-delta-amacuro';
UPDATE public.geo_states SET iso_region = 'VE-Z', seo_keywords = ARRAY['enamazonas', 'comercios en puerto ayacucho', 'ofertas en amazonas', 'tiendas con cashea en puerto ayacucho', 'directorios comerciales amazonas']::text[], seo_description = 'Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en Puerto Ayacucho (Amazonas) — enamazonas.' WHERE id = 'state-amazonas';
COMMIT;
NOTIFY pgrst, 'reload schema';
