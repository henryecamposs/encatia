-- Fecha y hora: 2026-12-06 13:08:49-04:00 (America/Caracas)
-- Spec 18: Categorías dinámicas automáticas (business_categories), eliminación de CHECK cerrado en businesses.category,
-- persistencia de raw_payload completo, multimedia externa referenciada, categorías de reseñas y SEO dinámico.

BEGIN;

-- 1. Liberar CHECK cerrado de public.businesses.category (similar a businesses_sector_nonempty_check)
ALTER TABLE public.businesses
  DROP CONSTRAINT IF EXISTS businesses_category_check;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'businesses_category_nonempty_check'
  ) THEN
    ALTER TABLE public.businesses
      ADD CONSTRAINT businesses_category_nonempty_check
      CHECK (char_length(trim(category)) > 0);
  END IF;
END $$;

-- 2. Tabla dinámica de categorías comerciales
CREATE TABLE IF NOT EXISTS public.business_categories (
  slug TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  short_label TEXT NOT NULL,
  fallback_image TEXT NOT NULL DEFAULT 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80',
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('core', 'gosom', 'google_places', 'manual')),
  aliases TEXT[] NOT NULL DEFAULT '{}'::text[],
  usage_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_business_categories_active_sort
  ON public.business_categories (is_active, sort_order, usage_count DESC, slug);

ALTER TABLE public.business_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "business_categories_public_select" ON public.business_categories;
CREATE POLICY "business_categories_public_select"
  ON public.business_categories FOR SELECT
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "business_categories_admin_all" ON public.business_categories;
CREATE POLICY "business_categories_admin_all"
  ON public.business_categories FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

GRANT SELECT ON public.business_categories TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.business_categories TO authenticated, service_role;

-- 3. Semilla oficial de las 8 categorías core
INSERT INTO public.business_categories (slug, label, short_label, fallback_image, source, aliases, sort_order)
VALUES
  ('talleres', 'Talleres y Automotriz', 'Talleres', 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=80', 'core', ARRAY['taller', 'mecanico', 'latoneria', 'cauchera', 'electroauto'], 1),
  ('barberias-estetica', 'Barberías y Estética', 'Barberías', 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80', 'core', ARRAY['barberia', 'peluqueria', 'salon de belleza', 'estetica', 'spa'], 2),
  ('comida', 'Comida y Panaderías', 'Comida', 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80', 'core', ARRAY['restaurante', 'panaderia', 'cafeteria', 'arepera', 'comida rapida', 'pizzeria'], 3),
  ('tecnicos-reparacion', 'Técnicos y Reparación', 'Técnicos', 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=900&q=80', 'core', ARRAY['servicio tecnico', 'celulares', 'reparacion', 'computacion', 'refrigeracion'], 4),
  ('repuestos', 'Repuestos y Ferretería', 'Repuestos', 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80', 'core', ARRAY['repuestos', 'ferreteria', 'autopartes', 'pinturas', 'tornilleria'], 5),
  ('hogar-servicios', 'Servicios del Hogar y Oficios', 'Oficios', 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=900&q=80', 'core', ARRAY['cerrajeria', 'plomeria', 'costura', 'tapiceria', 'lavanderia'], 6),
  ('salud-farmacia', 'Salud, Farmacias y Ópticas', 'Salud', 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=900&q=80', 'core', ARRAY['farmacia', 'clinica', 'odontologia', 'optica', 'laboratorio'], 7),
  ('comercio-general', 'Comercio y Variedades', 'Variedades', 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80', 'core', ARRAY['comercio', 'tienda', 'variedades'], 8)
ON CONFLICT (slug) DO UPDATE SET
  label = EXCLUDED.label,
  short_label = EXCLUDED.short_label,
  fallback_image = EXCLUDED.fallback_image,
  sort_order = LEAST(public.business_categories.sort_order, EXCLUDED.sort_order),
  updated_at = NOW();

-- 4. Funciones determinísticas para slugificar y auto-registrar categorías descubiertas
CREATE OR REPLACE FUNCTION public.slugify_business_category(p_name TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE STRICT PARALLEL SAFE
AS $$
  SELECT trim(
    both '-' from left(
      trim(
        both '-' from regexp_replace(
          public.immutable_unaccent_lower(trim(p_name)),
          '[^a-z0-9]+',
          '-',
          'g'
        )
      ),
      64
    )
  );
$$;

GRANT EXECUTE ON FUNCTION public.slugify_business_category(TEXT) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.upsert_business_category_rpc(
  p_raw_name TEXT,
  p_source TEXT DEFAULT 'gosom',
  p_fallback_image TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT := trim(regexp_replace(COALESCE(p_raw_name, ''), '\s+', ' ', 'g'));
  v_lower TEXT;
  v_slug TEXT;
  v_short TEXT;
  v_source TEXT := CASE
    WHEN COALESCE(p_source, '') IN ('core', 'gosom', 'google_places', 'manual') THEN p_source
    ELSE 'gosom'
  END;
  v_row public.business_categories;
BEGIN
  IF v_clean = '' THEN
    SELECT * INTO v_row FROM public.business_categories WHERE slug = 'comercio-general' LIMIT 1;
    RETURN to_jsonb(v_row);
  END IF;

  v_lower := lower(public.immutable_unaccent_lower(v_clean));
  v_slug := public.slugify_business_category(v_clean);

  IF v_slug = '' THEN
    v_slug := 'comercio-general';
  END IF;

  -- Si ya existe exactamente por slug o alias normalizado, incrementar uso y anexar alias
  SELECT * INTO v_row
  FROM public.business_categories c
  WHERE c.slug = v_slug
     OR EXISTS (
       SELECT 1 FROM unnest(c.aliases) a
       WHERE public.immutable_unaccent_lower(a) = v_lower
     )
  ORDER BY (c.slug = v_slug) DESC, c.sort_order ASC
  LIMIT 1;

  IF FOUND THEN
    UPDATE public.business_categories
    SET
      usage_count = usage_count + 1,
      aliases = CASE
        WHEN v_lower <> public.immutable_unaccent_lower(label)
         AND NOT (v_lower = ANY(SELECT public.immutable_unaccent_lower(x) FROM unnest(aliases) x))
        THEN array_append(aliases, v_clean)
        ELSE aliases
      END,
      is_active = TRUE,
      updated_at = NOW()
    WHERE slug = v_row.slug
    RETURNING * INTO v_row;

    RETURN to_jsonb(v_row);
  END IF;

  -- Construir etiqueta legible y short_label (máx 20 chars sin cortar feo)
  v_clean := upper(left(v_clean, 1)) || substr(v_clean, 2);
  v_short := CASE
    WHEN char_length(v_clean) <= 18 THEN v_clean
    ELSE trim(split_part(v_clean, ' ', 1))
  END;

  INSERT INTO public.business_categories (
    slug, label, short_label, fallback_image, source, aliases, usage_count, is_active, sort_order
  )
  VALUES (
    v_slug,
    v_clean,
    COALESCE(NULLIF(v_short, ''), left(v_clean, 18)),
    COALESCE(
      NULLIF(trim(p_fallback_image), ''),
      'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80'
    ),
    v_source,
    ARRAY[v_clean],
    1,
    TRUE,
    100
  )
  ON CONFLICT (slug) DO UPDATE SET
    usage_count = public.business_categories.usage_count + 1,
    is_active = TRUE,
    updated_at = NOW()
  RETURNING * INTO v_row;

  RETURN to_jsonb(v_row);
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_business_category_rpc(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.upsert_business_category_rpc(TEXT, TEXT, TEXT) TO authenticated, service_role;

-- 5. Backfill automático de categorías ya capturadas en raw_businesses y businesses
DO $$
DECLARE
  rec RECORD;
  v_cat_json JSONB;
  v_resolved_slug TEXT;
BEGIN
  FOR rec IN
    SELECT id, category, suggested_category
    FROM public.raw_businesses
    WHERE COALESCE(trim(category), '') <> ''
      AND lower(trim(category)) <> 'comercio-general'
  LOOP
    v_cat_json := public.upsert_business_category_rpc(rec.category, 'gosom', NULL);
    v_resolved_slug := COALESCE(NULLIF(v_cat_json->>'slug', ''), 'comercio-general');

    IF rec.suggested_category IS NULL
       OR rec.suggested_category = ''
       OR rec.suggested_category = 'comercio-general' THEN
      UPDATE public.raw_businesses
      SET suggested_category = v_resolved_slug,
          updated_at = NOW()
      WHERE id = rec.id;
    END IF;
  END LOOP;

  FOR rec IN
    SELECT DISTINCT category
    FROM public.businesses
    WHERE COALESCE(trim(category), '') <> ''
  LOOP
    PERFORM public.upsert_business_category_rpc(rec.category, 'manual', NULL);
  END LOOP;
END $$;

-- 6. Actualizar upsert_raw_business_rpc: auto-registra categorías (principal + secundarias),
--    resuelve suggested_category real, persiste raw_payload completo y fusiona photos_urls sin perder existentes.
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
  v_raw_category text := COALESCE(NULLIF(trim(p_payload->>'category'), ''), 'comercio-general');
  v_suggested_in text := NULLIF(trim(p_payload->>'suggested_category'), '');
  v_source_engine text := COALESCE(NULLIF(trim(p_payload->>'source_engine'), ''), 'gosom_maps');
  v_cat_source text := CASE WHEN v_source_engine = 'google_places' THEN 'google_places' ELSE 'gosom' END;
  v_cat_json jsonb;
  v_resolved_category_slug text := 'comercio-general';
  v_sec_cat text;
  v_raw_payload jsonb := COALESCE(p_payload->'raw_payload', '{}'::jsonb);
  v_existing_id uuid;
  v_deduplicated boolean := false;
  v_row public.raw_businesses;
BEGIN
  IF v_lat IS NULL OR v_lng IS NULL OR (v_lat = 0 AND v_lng = 0) THEN
    RAISE EXCEPTION 'Coordenadas geográficas inválidas para %', v_name;
  END IF;

  v_point := ST_SetSRID(ST_MakePoint(v_lng, v_lat), 4326);

  -- Auto-registrar categoría principal en public.business_categories
  IF lower(v_raw_category) <> 'comercio-general' THEN
    v_cat_json := public.upsert_business_category_rpc(
      v_raw_category,
      v_cat_source,
      NULLIF(trim(p_payload->'photos_urls'->>0), '')
    );
    v_resolved_category_slug := COALESCE(NULLIF(v_cat_json->>'slug', ''), 'comercio-general');
  END IF;

  -- Si llega una lista de categorías secundarias en raw_payload, registrarlas también
  IF jsonb_typeof(v_raw_payload->'secondary_categories') = 'array' THEN
    FOR v_sec_cat IN
      SELECT jsonb_array_elements_text(v_raw_payload->'secondary_categories')
    LOOP
      IF COALESCE(trim(v_sec_cat), '') <> '' AND lower(trim(v_sec_cat)) <> 'comercio-general' THEN
        PERFORM public.upsert_business_category_rpc(v_sec_cat, v_cat_source, NULL);
      END IF;
    END LOOP;
  END IF;

  IF v_suggested_in IS NULL OR v_suggested_in = '' OR v_suggested_in = 'comercio-general' THEN
    v_suggested_in := v_resolved_category_slug;
  ELSE
    PERFORM public.upsert_business_category_rpc(v_suggested_in, v_cat_source, NULL);
  END IF;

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
      cid = COALESCE(NULLIF(trim(p_payload->>'cid'), ''), cid),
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
      category = CASE
        WHEN lower(v_raw_category) <> 'comercio-general' THEN v_raw_category
        ELSE category
      END,
      suggested_category = CASE
        WHEN v_suggested_in <> 'comercio-general' THEN v_suggested_in
        ELSE suggested_category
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
        THEN ARRAY(
          SELECT DISTINCT u
          FROM unnest(
            COALESCE(photos_urls, '{}'::text[]) ||
            ARRAY(SELECT jsonb_array_elements_text(p_payload->'photos_urls'))
          ) AS u
          WHERE COALESCE(trim(u), '') <> ''
        )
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
        WHEN p_payload ? 'about_raw' AND p_payload->'about_raw' <> '{}'::jsonb AND p_payload->'about_raw' <> '[]'::jsonb
        THEN p_payload->'about_raw'
        ELSE about_raw
      END,
      price_range = COALESCE(NULLIF(trim(p_payload->>'price_range'), ''), price_range),
      plus_code = COALESCE(NULLIF(trim(p_payload->>'plus_code'), ''), plus_code),
      reviews_link = COALESCE(NULLIF(trim(p_payload->>'reviews_link'), ''), reviews_link),
      raw_payload = COALESCE(raw_payload, '{}'::jsonb) || v_raw_payload,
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
      raw_payload, detected_keywords, detected_promos, lead_tier, lead_score, status, source_engine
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
      v_raw_category,
      COALESCE(v_suggested_in, 'comercio-general'),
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
      v_raw_payload,
      COALESCE(ARRAY(SELECT jsonb_array_elements_text(COALESCE(p_payload->'detected_keywords', '[]'::jsonb))), '{}'),
      COALESCE(p_payload->'detected_promos', '[]'::jsonb),
      COALESCE(p_payload->>'lead_tier', 'C'),
      COALESCE((p_payload->>'lead_score')::integer, 0),
      COALESCE(p_payload->>'status', 'RAW'),
      v_source_engine
    )
    RETURNING * INTO v_row;
  END IF;

  RETURN jsonb_build_object(
    'deduplicated', v_deduplicated,
    'record', to_jsonb(v_row)
  );
END;
$$;

-- 7. Ampliar SEO dinámico para incluir todas las categorías de public.business_categories
CREATE OR REPLACE FUNCTION public.get_public_seo_sitemap_entries_rpc()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'generated_at', timezone('America/Caracas', now()),
    'states', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', s.id,
        'slug', s.slug,
        'name', s.name,
        'display_city', s.display_city,
        'subdomain', s.subdomain,
        'iso_region', s.iso_region,
        'status', s.status,
        'updated_at', s.updated_at
      ) ORDER BY s.sort_order)
      FROM public.geo_states s
    ), '[]'::jsonb),
    'zones', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', z.id,
        'slug', z.slug,
        'name', z.name,
        'short_name', z.short_name,
        'city', z.city,
        'state', z.state,
        'state_id', z.state_id,
        'domain', z.domain,
        'iso_region', z.iso_region,
        'status', z.status,
        'updated_at', z.updated_at
      ) ORDER BY z.status = 'active' DESC, z.short_name ASC)
      FROM public.zones z
    ), '[]'::jsonb),
    'sectors', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', sec.id,
        'slug', sec.slug,
        'name', sec.name,
        'short_label', sec.short_label,
        'zone_id', sec.zone_id,
        'zone_slug', z.slug,
        'updated_at', sec.created_at
      ) ORDER BY z.slug, sec.name)
      FROM public.geo_sectors sec
      JOIN public.zones z ON z.id = sec.zone_id
      WHERE sec.is_active = true
    ), '[]'::jsonb),
    'anchors', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'slug', a.slug,
        'name', a.name,
        'anchor_type', a.anchor_type,
        'address_short', a.address_short,
        'zone_id', a.zone_id,
        'zone_slug', z.slug,
        'sector_slug', a.sector_slug,
        'updated_at', a.created_at
      ) ORDER BY a.is_popular DESC, a.created_at DESC)
      FROM public.geo_anchors a
      LEFT JOIN public.zones z ON z.id = a.zone_id
      WHERE a.is_active = true AND a.slug IS NOT NULL AND a.slug <> ''
    ), '[]'::jsonb),
    'businesses', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'slug', b.slug,
        'name', b.name,
        'category', b.category,
        'tagline', b.tagline,
        'zone_id', b.zone_id,
        'zone_slug', COALESCE(z.slug, 'catia'),
        'zone_short_name', COALESCE(z.short_name, 'Catia'),
        'city', COALESCE(z.city, 'Caracas'),
        'sector', b.sector,
        'custom_sector', b.custom_sector,
        'landmark_reference', b.landmark_reference,
        'tags', COALESCE(b.tags, '{}'::text[]),
        'is_verified', b.is_verified,
        'updated_at', b.updated_at
      ) ORDER BY b.is_verified DESC, b.updated_at DESC)
      FROM public.businesses b
      LEFT JOIN public.zones z ON z.id = b.zone_id
      WHERE b.status = 'active'
    ), '[]'::jsonb),
    'categories', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'slug', c.slug,
        'label', c.label,
        'short_label', c.short_label,
        'business_count', COALESCE(agg.cnt, 0),
        'updated_at', COALESCE(agg.max_updated, c.updated_at, now())
      ) ORDER BY COALESCE(agg.cnt, 0) DESC, c.sort_order ASC, c.usage_count DESC)
      FROM public.business_categories c
      LEFT JOIN (
        SELECT b.category, COUNT(*)::int AS cnt, MAX(b.updated_at) AS max_updated
        FROM public.businesses b
        WHERE b.status = 'active'
        GROUP BY b.category
      ) agg ON agg.category = c.slug
      WHERE c.is_active = true
    ), '[]'::jsonb),
    'tags', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'slug', t_agg.tag_slug,
        'label', t_agg.tag_label,
        'business_count', t_agg.cnt,
        'updated_at', t_agg.max_updated
      ) ORDER BY t_agg.cnt DESC, t_agg.tag_slug ASC)
      FROM (
        SELECT
          public.seo_slugify_tag(raw_tag) AS tag_slug,
          MIN(regexp_replace(trim(raw_tag), '^#+', '')) AS tag_label,
          COUNT(DISTINCT b.id)::int AS cnt,
          MAX(b.updated_at) AS max_updated
        FROM public.businesses b
        CROSS JOIN LATERAL unnest(b.tags) AS raw_tag
        WHERE b.status = 'active'
          AND public.seo_slugify_tag(raw_tag) <> ''
        GROUP BY public.seo_slugify_tag(raw_tag)
      ) t_agg
    ), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seo_sitemap_entries_rpc() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_public_seo_entity_rpc(
  p_kind TEXT,
  p_slug TEXT,
  p_parent_slug TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_slug TEXT := lower(trim(COALESCE(p_slug, '')));
  v_parent_slug TEXT := lower(trim(COALESCE(p_parent_slug, '')));
  v_tag_slug TEXT;
  v_cat_row public.business_categories;
  v_result JSONB;
BEGIN
  IF v_clean_slug = '' THEN
    RETURN jsonb_build_object('found', false, 'kind', p_kind);
  END IF;

  -- A) Vitrina de Comercio (/comercio/:slug)
  IF p_kind = 'business' THEN
    SELECT jsonb_build_object(
      'found', true,
      'kind', 'business',
      'business', jsonb_build_object(
        'id', b.id,
        'slug', b.slug,
        'name', b.name,
        'tagline', b.tagline,
        'description', b.description,
        'category', b.category,
        'sector', b.sector,
        'custom_sector', b.custom_sector,
        'landmark_reference', b.landmark_reference,
        'maps_url', b.maps_url,
        'whatsapp_phone', b.whatsapp_phone,
        'cover_image_url', b.cover_image_url,
        'payment_methods', COALESCE(b.payment_methods, '{}'::text[]),
        'has_delivery', b.has_delivery,
        'schedule', COALESCE(b.schedule, '{}'::jsonb),
        'tags', COALESCE(b.tags, '{}'::text[]),
        'social_profiles', b.social_profiles,
        'is_verified', b.is_verified,
        'baseline_rating', b.baseline_rating,
        'baseline_reviews_count', COALESCE(b.baseline_reviews_count, 0),
        'latitude', b.latitude,
        'longitude', b.longitude,
        'updated_at', b.updated_at
      ),
      'zone', CASE WHEN z.id IS NOT NULL THEN jsonb_build_object(
        'id', z.id,
        'slug', z.slug,
        'domain', z.domain,
        'name', z.name,
        'short_name', z.short_name,
        'city', z.city,
        'state', z.state,
        'iso_region', COALESCE(z.iso_region, 'VE-A'),
        'center_lat', z.center_lat,
        'center_lng', z.center_lng
      ) ELSE NULL END,
      'state', CASE WHEN st.id IS NOT NULL THEN jsonb_build_object(
        'id', st.id,
        'slug', st.slug,
        'name', st.name,
        'display_city', st.display_city,
        'iso_region', COALESCE(st.iso_region, 'VE')
      ) ELSE NULL END,
      'reviews_summary', (
        SELECT jsonb_build_object(
          'local_count', COUNT(*)::int,
          'local_avg', ROUND(AVG(r.rating)::numeric, 2)
        )
        FROM public.business_reviews r
        WHERE r.business_id = b.id
      ),
      'offers', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'title', o.title,
          'description', o.description,
          'price_label', o.price_label,
          'badge_label', o.badge_label,
          'expires_at', o.expires_at
        ) ORDER BY o.is_boosted DESC, o.priority_weight DESC, o.created_at DESC)
        FROM (
          SELECT o1.*
          FROM public.offers o1
          WHERE o1.business_id = b.id
            AND o1.is_active = true
            AND o1.moderation_status = 'approved'
            AND o1.expires_at > now()
          ORDER BY o1.is_boosted DESC, o1.priority_weight DESC, o1.created_at DESC
          LIMIT 6
        ) o
      ), '[]'::jsonb),
      'services', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'title', sv.title,
          'description', sv.description,
          'price_label', sv.price_label
        ) ORDER BY sv.sort_order ASC)
        FROM (
          SELECT s1.*
          FROM public.business_services s1
          WHERE s1.business_id = b.id
          ORDER BY s1.sort_order ASC
          LIMIT 8
        ) sv
      ), '[]'::jsonb)
    ) INTO v_result
    FROM public.businesses b
    LEFT JOIN public.zones z ON z.id = b.zone_id
    LEFT JOIN public.geo_states st ON st.id = COALESCE(b.state_id, z.state_id)
    WHERE lower(b.slug) = v_clean_slug
      AND b.status = 'active'
    LIMIT 1;

    RETURN COALESCE(v_result, jsonb_build_object('found', false, 'kind', 'business'));
  END IF;

  -- B) Categoría de Negocio dinámica (/categoria/:categorySlug)
  IF p_kind = 'category' THEN
    SELECT * INTO v_cat_row
    FROM public.business_categories c
    WHERE c.slug = v_clean_slug AND c.is_active = true
    LIMIT 1;

    IF NOT FOUND AND NOT EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.status = 'active' AND lower(b.category) = v_clean_slug
    ) THEN
      RETURN jsonb_build_object('found', false, 'kind', 'category');
    END IF;

    RETURN jsonb_build_object(
      'found', true,
      'kind', 'category',
      'category_slug', v_clean_slug,
      'category_label', COALESCE(v_cat_row.label, initcap(replace(v_clean_slug, '-', ' '))),
      'business_count', (
        SELECT COUNT(*)::int FROM public.businesses b
        WHERE b.status = 'active' AND lower(b.category) = v_clean_slug
      ),
      'top_tags', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('slug', tg.tag_slug, 'label', tg.tag_label, 'count', tg.cnt))
        FROM (
          SELECT
            public.seo_slugify_tag(raw_t) AS tag_slug,
            MIN(regexp_replace(trim(raw_t), '^#+', '')) AS tag_label,
            COUNT(DISTINCT b.id)::int AS cnt
          FROM public.businesses b
          CROSS JOIN LATERAL unnest(b.tags) AS raw_t
          WHERE b.status = 'active'
            AND lower(b.category) = v_clean_slug
            AND public.seo_slugify_tag(raw_t) <> ''
          GROUP BY public.seo_slugify_tag(raw_t)
          ORDER BY cnt DESC, tag_slug ASC
          LIMIT 16
        ) tg
      ), '[]'::jsonb),
      'businesses', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'slug', bx.slug,
          'name', bx.name,
          'tagline', bx.tagline,
          'sector', bx.sector,
          'landmark_reference', bx.landmark_reference,
          'zone_short_name', COALESCE(zx.short_name, 'Catia'),
          'city', COALESCE(zx.city, 'Caracas'),
          'is_verified', bx.is_verified,
          'tags', COALESCE(bx.tags, '{}'::text[])
        ))
        FROM (
          SELECT b1.*
          FROM public.businesses b1
          WHERE b1.status = 'active' AND lower(b1.category) = v_clean_slug
          ORDER BY b1.is_verified DESC, b1.updated_at DESC
          LIMIT 24
        ) bx
        LEFT JOIN public.zones zx ON zx.id = bx.zone_id
      ), '[]'::jsonb)
    );
  END IF;

  -- C) Tag Comercial (/tag/:tagSlug)
  IF p_kind = 'tag' THEN
    v_tag_slug := public.seo_slugify_tag(v_clean_slug);
    IF v_tag_slug = '' THEN
      RETURN jsonb_build_object('found', false, 'kind', 'tag');
    END IF;

    SELECT jsonb_build_object(
      'found', (agg.cnt > 0),
      'kind', 'tag',
      'tag_slug', v_tag_slug,
      'tag_label', COALESCE(agg.tag_label, replace(v_tag_slug, '-', ' ')),
      'business_count', agg.cnt,
      'categories', COALESCE(agg.cats, '[]'::jsonb),
      'businesses', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'slug', bx.slug,
          'name', bx.name,
          'category', bx.category,
          'tagline', bx.tagline,
          'sector', bx.sector,
          'landmark_reference', bx.landmark_reference,
          'zone_short_name', COALESCE(zx.short_name, 'Catia'),
          'city', COALESCE(zx.city, 'Caracas'),
          'is_verified', bx.is_verified,
          'tags', COALESCE(bx.tags, '{}'::text[])
        ))
        FROM (
          SELECT b1.*
          FROM public.businesses b1
          WHERE b1.status = 'active'
            AND EXISTS (
              SELECT 1 FROM unnest(b1.tags) t WHERE public.seo_slugify_tag(t) = v_tag_slug
            )
          ORDER BY b1.is_verified DESC, b1.updated_at DESC
          LIMIT 24
        ) bx
        LEFT JOIN public.zones zx ON zx.id = bx.zone_id
      ), '[]'::jsonb)
    ) INTO v_result
    FROM (
      SELECT
        COUNT(DISTINCT b.id)::int AS cnt,
        MIN(regexp_replace(trim(raw_t), '^#+', '')) AS tag_label,
        jsonb_agg(DISTINCT b.category) FILTER (WHERE b.category IS NOT NULL) AS cats
      FROM public.businesses b
      CROSS JOIN LATERAL unnest(b.tags) AS raw_t
      WHERE b.status = 'active'
        AND public.seo_slugify_tag(raw_t) = v_tag_slug
    ) agg;

    RETURN COALESCE(v_result, jsonb_build_object('found', false, 'kind', 'tag'));
  END IF;

  -- D) Punto de Referencia Dinámico (/referencia/:anchorSlug)
  IF p_kind = 'anchor' THEN
    SELECT jsonb_build_object(
      'found', true,
      'kind', 'anchor',
      'anchor', jsonb_build_object(
        'slug', a.slug,
        'name', a.name,
        'anchor_type', a.anchor_type,
        'address_short', a.address_short,
        'latitude', a.latitude,
        'longitude', a.longitude,
        'sector_slug', a.sector_slug,
        'seo_aliases', COALESCE(a.seo_aliases, '{}'::text[])
      ),
      'zone', CASE WHEN z.id IS NOT NULL THEN jsonb_build_object(
        'id', z.id,
        'slug', z.slug,
        'domain', z.domain,
        'name', z.name,
        'short_name', z.short_name,
        'city', z.city,
        'state', z.state,
        'iso_region', COALESCE(z.iso_region, 'VE')
      ) ELSE NULL END,
      'businesses', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'slug', bx.slug,
          'name', bx.name,
          'category', bx.category,
          'tagline', bx.tagline,
          'landmark_reference', bx.landmark_reference,
          'is_verified', bx.is_verified
        ))
        FROM (
          SELECT b1.*
          FROM public.businesses b1
          WHERE b1.status = 'active'
            AND b1.zone_id = a.zone_id
          ORDER BY
            CASE
              WHEN b1.latitude IS NOT NULL AND b1.longitude IS NOT NULL THEN
                ((b1.latitude - a.latitude)^2 + (b1.longitude - a.longitude)^2)
              ELSE 999999
            END ASC,
            b1.is_verified DESC
          LIMIT 16
        ) bx
      ), '[]'::jsonb)
    ) INTO v_result
    FROM public.geo_anchors a
    LEFT JOIN public.zones z ON z.id = a.zone_id
    WHERE lower(a.slug) = v_clean_slug
      AND a.is_active = true
    LIMIT 1;

    RETURN COALESCE(v_result, jsonb_build_object('found', false, 'kind', 'anchor'));
  END IF;

  -- E) Zona Dinámica (/zona/:zoneSlug o subdominio)
  IF p_kind = 'zone' THEN
    SELECT jsonb_build_object(
      'found', true,
      'kind', 'zone',
      'zone', jsonb_build_object(
        'id', z.id,
        'slug', z.slug,
        'domain', z.domain,
        'name', z.name,
        'short_name', z.short_name,
        'city', z.city,
        'state', z.state,
        'iso_region', COALESCE(z.iso_region, 'VE'),
        'seo_description', z.seo_description,
        'center_lat', z.center_lat,
        'center_lng', z.center_lng
      ),
      'sectors', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('slug', sec.slug, 'name', sec.name))
        FROM public.geo_sectors sec
        WHERE sec.zone_id = z.id AND sec.is_active = true
      ), '[]'::jsonb),
      'businesses', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'slug', bx.slug,
          'name', bx.name,
          'category', bx.category,
          'tagline', bx.tagline,
          'landmark_reference', bx.landmark_reference,
          'is_verified', bx.is_verified
        ))
        FROM (
          SELECT b1.*
          FROM public.businesses b1
          WHERE b1.status = 'active' AND b1.zone_id = z.id
          ORDER BY b1.is_verified DESC, b1.updated_at DESC
          LIMIT 20
        ) bx
      ), '[]'::jsonb)
    ) INTO v_result
    FROM public.zones z
    WHERE lower(z.slug) = v_clean_slug OR lower(z.domain) = v_clean_slug
    LIMIT 1;

    RETURN COALESCE(v_result, jsonb_build_object('found', false, 'kind', 'zone'));
  END IF;

  -- F) Sector Dinámico (/zona/:zoneSlug/sector/:sectorSlug)
  IF p_kind = 'sector' THEN
    SELECT jsonb_build_object(
      'found', true,
      'kind', 'sector',
      'sector', jsonb_build_object(
        'id', sec.id,
        'slug', sec.slug,
        'name', sec.name,
        'short_label', sec.short_label,
        'seo_description', sec.seo_description,
        'center_lat', sec.center_lat,
        'center_lng', sec.center_lng
      ),
      'zone', jsonb_build_object(
        'id', z.id,
        'slug', z.slug,
        'domain', z.domain,
        'name', z.name,
        'short_name', z.short_name,
        'city', z.city,
        'state', z.state,
        'iso_region', COALESCE(z.iso_region, 'VE')
      ),
      'businesses', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'slug', bx.slug,
          'name', bx.name,
          'category', bx.category,
          'tagline', bx.tagline,
          'landmark_reference', bx.landmark_reference,
          'is_verified', bx.is_verified
        ))
        FROM (
          SELECT b1.*
          FROM public.businesses b1
          WHERE b1.status = 'active'
            AND b1.zone_id = z.id
            AND lower(b1.sector) = lower(sec.slug)
          ORDER BY b1.is_verified DESC, b1.updated_at DESC
          LIMIT 20
        ) bx
      ), '[]'::jsonb)
    ) INTO v_result
    FROM public.geo_sectors sec
    JOIN public.zones z ON z.id = sec.zone_id
    WHERE lower(sec.slug) = v_clean_slug
      AND (v_parent_slug = '' OR lower(z.slug) = v_parent_slug)
      AND sec.is_active = true
    LIMIT 1;

    RETURN COALESCE(v_result, jsonb_build_object('found', false, 'kind', 'sector'));
  END IF;

  -- G) Estado (/estado/:stateSlug o subdominio)
  IF p_kind = 'state' THEN
    SELECT jsonb_build_object(
      'found', true,
      'kind', 'state',
      'state', jsonb_build_object(
        'id', st.id,
        'slug', st.slug,
        'name', st.name,
        'display_city', st.display_city,
        'subdomain', st.subdomain,
        'iso_region', COALESCE(st.iso_region, 'VE'),
        'seo_description', st.seo_description,
        'center_lat', st.center_lat,
        'center_lng', st.center_lng
      ),
      'zones', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('slug', z.slug, 'short_name', z.short_name, 'city', z.city))
        FROM public.zones z
        WHERE z.state_id = st.id
      ), '[]'::jsonb)
    ) INTO v_result
    FROM public.geo_states st
    WHERE lower(st.slug) = v_clean_slug OR lower(COALESCE(st.subdomain, '')) = v_clean_slug
    LIMIT 1;

    RETURN COALESCE(v_result, jsonb_build_object('found', false, 'kind', 'state'));
  END IF;

  RETURN jsonb_build_object('found', false, 'kind', p_kind);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seo_entity_rpc(TEXT, TEXT, TEXT) TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
