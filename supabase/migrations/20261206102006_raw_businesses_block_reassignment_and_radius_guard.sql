-- Fecha y hora: 2026-12-06 10:20:06-04:00 (America/Caracas)
-- Migración: Guardia espacial (+50m) en asignación automática de bloques,
-- re-asociación de block_id en upsert_raw_business_rpc y saneamiento de prospectos fuera de rango.

BEGIN;

-- 1. Trigger espacial: asignar block_id automático únicamente si el comercio cae dentro de (radius_m + 50m)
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

  -- Resolver block_id automáticamente solo si existe una cuadra cuyo límite (radius_m + 50m) contenga al local
  IF NEW.block_id IS NULL AND NEW.sector_id IS NOT NULL THEN
    SELECT b.id INTO NEW.block_id
    FROM public.geo_blocks b
    WHERE b.sector_id = NEW.sector_id
      AND ST_DWithin(
        b.geom::geography,
        NEW.geom::geography,
        COALESCE(b.radius_m, 100) + 50
      )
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

-- 2. RPC upsert_raw_business_rpc: permite reasignar block_id cuando un escaneo específico
--    captura un prospecto válido dentro del radio efectivo de la cuadra escaneada.
CREATE OR REPLACE FUNCTION public.upsert_raw_business_rpc(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_place_id text := NULLIF(trim(p_payload->>'place_id'), '');
  v_name text := COALESCE(NULLIF(trim(p_payload->>'name'), ''), 'Comercio Local');
  v_zone_id text := COALESCE(NULLIF(trim(p_payload->>'zone_id'), ''), 'zone-catia');
  v_lat double precision := (p_payload->>'latitude')::double precision;
  v_lng double precision := (p_payload->>'longitude')::double precision;
  v_point geometry(Point, 4326);
  v_block_id uuid := NULLIF(trim(p_payload->>'block_id'), '')::uuid;
  v_sector_id text := NULLIF(trim(p_payload->>'sector_id'), '');
  v_sector_slug text := NULLIF(trim(p_payload->>'sector_slug'), '');
  v_scan_job_id uuid := NULLIF(trim(p_payload->>'scan_job_id'), '')::uuid;
  v_reassign_block boolean := COALESCE((p_payload->>'reassign_block')::boolean, false);
  v_existing_id uuid;
  v_deduplicated boolean := false;
  v_row public.raw_businesses;
BEGIN
  IF v_lat IS NULL OR v_lng IS NULL OR (v_lat = 0 AND v_lng = 0) THEN
    RAISE EXCEPTION 'Coordenadas geográficas inválidas para %', v_name;
  END IF;

  v_point := ST_SetSRID(ST_MakePoint(v_lng, v_lat), 4326);

  IF v_place_id IS NOT NULL THEN
    SELECT id INTO v_existing_id
    FROM public.raw_businesses
    WHERE place_id = v_place_id
    LIMIT 1;
  END IF;

  IF v_existing_id IS NULL THEN
    SELECT id INTO v_existing_id
    FROM public.raw_businesses
    WHERE zone_id = v_zone_id
      AND lower(trim(name)) = lower(trim(v_name))
      AND ST_DWithin(geom::geography, v_point::geography, 60)
    LIMIT 1;
  END IF;

  IF v_existing_id IS NOT NULL THEN
    v_deduplicated := true;
    UPDATE public.raw_businesses
    SET
      scan_job_id = COALESCE(v_scan_job_id, scan_job_id),
      sector_id = CASE
        WHEN v_reassign_block AND v_sector_id IS NOT NULL THEN v_sector_id
        ELSE COALESCE(sector_id, v_sector_id)
      END,
      sector_slug = CASE
        WHEN v_reassign_block AND v_sector_slug IS NOT NULL THEN v_sector_slug
        ELSE COALESCE(NULLIF(trim(sector_slug), ''), v_sector_slug, 'otro')
      END,
      block_id = CASE
        WHEN v_reassign_block AND v_block_id IS NOT NULL THEN v_block_id
        WHEN block_id IS NULL AND v_block_id IS NOT NULL THEN v_block_id
        ELSE block_id
      END,
      phone_raw = COALESCE(NULLIF(trim(p_payload->>'phone_raw'), ''), phone_raw),
      whatsapp_e164 = COALESCE(NULLIF(trim(p_payload->>'whatsapp_e164'), ''), whatsapp_e164),
      email = COALESCE(NULLIF(trim(p_payload->>'email'), ''), email),
      website = COALESCE(NULLIF(trim(p_payload->>'website'), ''), website),
      instagram_handle = COALESCE(NULLIF(trim(p_payload->>'instagram_handle'), ''), instagram_handle),
      instagram_followers = COALESCE((p_payload->>'instagram_followers')::integer, instagram_followers),
      tiktok_url = COALESCE(NULLIF(trim(p_payload->>'tiktok_url'), ''), tiktok_url),
      google_maps_url = COALESCE(NULLIF(trim(p_payload->>'google_maps_url'), ''), google_maps_url),
      is_gbp_claimed = COALESCE((p_payload->>'is_gbp_claimed')::boolean, is_gbp_claimed),
      rating = COALESCE((p_payload->>'rating')::double precision, rating),
      reviews_count = GREATEST(COALESCE((p_payload->>'reviews_count')::integer, 0), reviews_count),
      opening_hours_raw = CASE
        WHEN p_payload ? 'opening_hours_raw' AND p_payload->'opening_hours_raw' <> '{}'::jsonb
        THEN p_payload->'opening_hours_raw'
        ELSE opening_hours_raw
      END,
      photos_urls = CASE
        WHEN p_payload ? 'photos_urls' AND jsonb_array_length(COALESCE(p_payload->'photos_urls', '[]'::jsonb)) > 0
        THEN ARRAY(SELECT jsonb_array_elements_text(p_payload->'photos_urls'))
        ELSE photos_urls
      END,
      google_reviews = CASE
        WHEN p_payload ? 'google_reviews' AND jsonb_array_length(COALESCE(p_payload->'google_reviews', '[]'::jsonb)) > 0
        THEN p_payload->'google_reviews'
        ELSE google_reviews
      END,
      reviews_per_rating = CASE
        WHEN p_payload ? 'reviews_per_rating' AND p_payload->'reviews_per_rating' <> '{}'::jsonb
        THEN p_payload->'reviews_per_rating'
        ELSE reviews_per_rating
      END,
      description_raw = COALESCE(NULLIF(trim(p_payload->>'description_raw'), ''), description_raw),
      about_raw = CASE
        WHEN p_payload ? 'about_raw' AND p_payload->'about_raw' <> '{}'::jsonb
        THEN p_payload->'about_raw'
        ELSE about_raw
      END,
      price_range = COALESCE(NULLIF(trim(p_payload->>'price_range'), ''), price_range),
      plus_code = COALESCE(NULLIF(trim(p_payload->>'plus_code'), ''), plus_code),
      reviews_link = COALESCE(NULLIF(trim(p_payload->>'reviews_link'), ''), reviews_link),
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
      google_reviews, reviews_per_rating, description_raw, about_raw, price_range, plus_code, reviews_link,
      detected_keywords, detected_promos, lead_tier, lead_score, status, source_engine
    )
    VALUES (
      v_place_id,
      NULLIF(trim(p_payload->>'cid'), ''),
      v_scan_job_id,
      p_payload->>'state_id',
      v_zone_id,
      v_sector_id,
      COALESCE(v_sector_slug, 'otro'),
      v_block_id,
      v_name,
      COALESCE(NULLIF(trim(p_payload->>'category'), ''), 'comercio-general'),
      COALESCE(NULLIF(trim(p_payload->>'suggested_category'), ''), 'comercio-general'),
      NULLIF(trim(p_payload->>'phone_raw'), ''),
      NULLIF(trim(p_payload->>'whatsapp_e164'), ''),
      COALESCE((p_payload->>'whatsapp_verified')::boolean, false),
      NULLIF(trim(p_payload->>'email'), ''),
      NULLIF(trim(p_payload->>'website'), ''),
      NULLIF(trim(p_payload->>'instagram_handle'), ''),
      (p_payload->>'instagram_followers')::integer,
      NULLIF(trim(p_payload->>'tiktok_url'), ''),
      NULLIF(trim(p_payload->>'google_maps_url'), ''),
      (p_payload->>'is_gbp_claimed')::boolean,
      COALESCE(p_payload->'opening_hours_raw', '{}'::jsonb),
      COALESCE(ARRAY(SELECT jsonb_array_elements_text(COALESCE(p_payload->'photos_urls', '[]'::jsonb))), '{}'),
      COALESCE(p_payload->>'address_raw', ''),
      v_lat,
      v_lng,
      v_point,
      (p_payload->>'rating')::double precision,
      COALESCE((p_payload->>'reviews_count')::integer, 0),
      COALESCE(p_payload->'google_reviews', '[]'::jsonb),
      COALESCE(p_payload->'reviews_per_rating', '{}'::jsonb),
      NULLIF(trim(p_payload->>'description_raw'), ''),
      COALESCE(p_payload->'about_raw', '{}'::jsonb),
      NULLIF(trim(p_payload->>'price_range'), ''),
      NULLIF(trim(p_payload->>'plus_code'), ''),
      NULLIF(trim(p_payload->>'reviews_link'), ''),
      COALESCE(ARRAY(SELECT jsonb_array_elements_text(COALESCE(p_payload->'detected_keywords', '[]'::jsonb))), '{}'),
      COALESCE(p_payload->'detected_promos', '[]'::jsonb),
      COALESCE(p_payload->>'lead_tier', 'C'),
      COALESCE((p_payload->>'lead_score')::integer, 0),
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

-- 3. Saneamiento seguro de prospectos existentes cuya block_id asignada excede (radius_m + 50m):
--    Si otra cuadra de la misma zona los contiene dentro de su límite (+50m), se reasignan; si no, quedan en NULL.
UPDATE public.raw_businesses r
SET block_id = (
  SELECT b2.id
  FROM public.geo_blocks b2
  WHERE b2.zone_id = r.zone_id
    AND ST_DWithin(
      b2.geom::geography,
      r.geom::geography,
      COALESCE(b2.radius_m, 100) + 50
    )
  ORDER BY b2.geom <-> r.geom
  LIMIT 1
)
FROM public.geo_blocks b
WHERE r.block_id = b.id
  AND NOT ST_DWithin(
    b.geom::geography,
    r.geom::geography,
    COALESCE(b.radius_m, 100) + 50
  );

NOTIFY pgrst, 'reload schema';

COMMIT;
