-- Fecha y hora: 2026-12-02 09:30:00-04:00
-- Migración: Extracción completa de Google Business (comentarios, distribución por estrellas, descripción, atributos)
-- y persistencia en raw_businesses y businesses.

BEGIN;

ALTER TABLE public.raw_businesses
  ADD COLUMN IF NOT EXISTS google_reviews jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS reviews_per_rating jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS description_raw text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS about_raw jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS price_range text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS plus_code text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS reviews_link text DEFAULT NULL;

ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS google_reviews jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS google_reviews_per_rating jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS google_maps_reviews_url text DEFAULT NULL;

CREATE OR REPLACE FUNCTION public.upsert_raw_business_rpc(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_place_id text := NULLIF(trim(p_payload->>'place_id'), '');
  v_name text := COALESCE(NULLIF(trim(p_payload->>'name'), ''), 'Comercio Local');
  v_zone_id text := COALESCE(NULLIF(trim(p_payload->>'zone_id'), ''), 'zone-catia');
  v_lat double precision := COALESCE((p_payload->>'latitude')::double precision, 10.5125);
  v_lng double precision := COALESCE((p_payload->>'longitude')::double precision, -66.9462);
  v_point geometry(Point, 4326) := ST_SetSRID(ST_MakePoint(v_lng, v_lat), 4326);
  v_existing_id uuid;
  v_deduplicated boolean := false;
  v_row public.raw_businesses;
BEGIN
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
      NULLIF(p_payload->>'scan_job_id', '')::uuid,
      p_payload->>'state_id',
      v_zone_id,
      NULLIF(p_payload->>'sector_id', ''),
      COALESCE(NULLIF(trim(p_payload->>'sector_slug'), ''), 'otro'),
      NULLIF(p_payload->>'block_id', '')::uuid,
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

NOTIFY pgrst, 'reload schema';

COMMIT;
