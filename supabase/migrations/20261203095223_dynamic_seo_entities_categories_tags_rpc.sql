-- Fecha y hora: 2026-12-03 09:52:23-04:00 (America/Caracas)
-- Migración Spec 14: Entidades SEO Dinámicas (Comercios, Zonas, Sectores, Referencias, Categorías y Tags)
-- para Sitemaps vivos, llms.txt dinámico y Pre-renderizado Semántico en Cloudflare Edge.

BEGIN;

-- 1. Índices de rendimiento para tags y categorías de comercios activos
CREATE INDEX IF NOT EXISTS idx_businesses_tags_gin
  ON public.businesses USING GIN (tags);

CREATE INDEX IF NOT EXISTS idx_businesses_active_category
  ON public.businesses (category, updated_at DESC)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_businesses_active_updated
  ON public.businesses (updated_at DESC)
  WHERE status = 'active';

-- 2. Normalizador determinístico de slugs para tags comerciales (idéntico a slugifySeoTag en TS)
CREATE OR REPLACE FUNCTION public.seo_slugify_tag(p_tag TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE STRICT PARALLEL SAFE
AS $$
  SELECT trim(
    both '-' from left(
      trim(
        both '-' from regexp_replace(
          public.immutable_unaccent_lower(regexp_replace(trim(p_tag), '^#+', '')),
          '[^a-z0-9]+',
          '-',
          'g'
        )
      ),
      64
    )
  );
$$;

GRANT EXECUTE ON FUNCTION public.seo_slugify_tag(TEXT) TO anon, authenticated, service_role;

-- 3. RPC público de Sitemap XML + llms.txt dinámico (incluye estados, zonas, sectores, referencias, comercios, categorías y tags vivos)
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
        'slug', cat_list.cat_slug,
        'business_count', COALESCE(agg.cnt, 0),
        'updated_at', COALESCE(agg.max_updated, now())
      ) ORDER BY COALESCE(agg.cnt, 0) DESC, cat_list.ord ASC)
      FROM (
        VALUES
          ('talleres', 1),
          ('barberias-estetica', 2),
          ('comida', 3),
          ('tecnicos-reparacion', 4),
          ('repuestos', 5),
          ('hogar-servicios', 6),
          ('salud-farmacia', 7),
          ('comercio-general', 8)
      ) AS cat_list(cat_slug, ord)
      LEFT JOIN (
        SELECT b.category, COUNT(*)::int AS cnt, MAX(b.updated_at) AS max_updated
        FROM public.businesses b
        WHERE b.status = 'active'
        GROUP BY b.category
      ) agg ON agg.category = cat_list.cat_slug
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

-- 4. RPC público de resolución de entidad individual para SSR Semántico en Cloudflare Edge (_middleware.ts)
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

  -- B) Categoría de Negocio (/categoria/:categorySlug)
  IF p_kind = 'category' THEN
    IF v_clean_slug NOT IN (
      'talleres', 'barberias-estetica', 'comida', 'tecnicos-reparacion',
      'repuestos', 'hogar-servicios', 'salud-farmacia', 'comercio-general'
    ) THEN
      RETURN jsonb_build_object('found', false, 'kind', 'category');
    END IF;

    RETURN jsonb_build_object(
      'found', true,
      'kind', 'category',
      'category_slug', v_clean_slug,
      'business_count', (
        SELECT COUNT(*)::int FROM public.businesses b
        WHERE b.status = 'active' AND b.category = v_clean_slug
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
            AND b.category = v_clean_slug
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
          WHERE b1.status = 'active' AND b1.category = v_clean_slug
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
