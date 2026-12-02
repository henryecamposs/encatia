-- Fecha y hora: 2026-12-02 09:35:00-04:00 (America/Caracas)
-- Migración: SEO Hiperlocal Multi-Dominio, Biblioteca Geográfica Nacional Precargable (24 Entidades de Venezuela) y Google Business Profile

BEGIN;

-- 1. Metadatos SEO regionales en geo_states, zones y geo_sectors
ALTER TABLE public.geo_states
  ADD COLUMN IF NOT EXISTS iso_region TEXT,
  ADD COLUMN IF NOT EXISTS seo_keywords TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS seo_description TEXT;

ALTER TABLE public.zones
  ADD COLUMN IF NOT EXISTS iso_region TEXT,
  ADD COLUMN IF NOT EXISTS seo_keywords TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS seo_description TEXT;

ALTER TABLE public.geo_sectors
  ADD COLUMN IF NOT EXISTS seo_keywords TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS seo_description TEXT;

-- 2. Vinculación multinivel de Puntos de Referencia (por Estado, Zona, Sector, Cuadra y Tipo)
ALTER TABLE public.geo_anchors
  ADD COLUMN IF NOT EXISTS state_id TEXT REFERENCES public.geo_states(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS is_popular BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS seo_aliases TEXT[] NOT NULL DEFAULT '{}';

-- Backfill state_id y slug en anclas existentes
UPDATE public.geo_anchors a
SET state_id = z.state_id
FROM public.zones z
WHERE a.zone_id = z.id AND a.state_id IS NULL;

UPDATE public.geo_anchors
SET slug = trim(both '-' from lower(regexp_replace(public.immutable_unaccent_lower(name || '-' || zone_id || '-' || left(id::text, 6)), '[^a-z0-9]+', '-', 'g')))
WHERE slug IS NULL;

-- Ampliar restricción CHECK de anchor_type con todos los tipos de referencia urbana
ALTER TABLE public.geo_anchors
  DROP CONSTRAINT IF EXISTS geo_anchors_anchor_type_check;

ALTER TABLE public.geo_anchors
  ADD CONSTRAINT geo_anchors_anchor_type_check
  CHECK (anchor_type IN (
    'BANK',
    'RETAIL_CHAIN',
    'METRO',
    'PLAZA',
    'MALL',
    'HOSPITAL',
    'UNIVERSITY',
    'TERMINAL',
    'MARKET',
    'PUBLIC_OFFICE',
    'LANDMARK'
  ));

CREATE UNIQUE INDEX IF NOT EXISTS idx_geo_anchors_slug_unique
  ON public.geo_anchors (slug)
  WHERE slug IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_geo_anchors_multilevel
  ON public.geo_anchors (state_id, zone_id, sector_id, block_id, anchor_type)
  WHERE is_active = true;

-- Trigger para autocompletar state_id y slug en cualquier INSERT/UPDATE de geo_anchors (incluyendo semillas SQL)
CREATE OR REPLACE FUNCTION public.enrich_geo_anchor_seo_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.state_id IS NULL AND NEW.zone_id IS NOT NULL THEN
    SELECT state_id INTO NEW.state_id FROM public.zones WHERE id = NEW.zone_id LIMIT 1;
  END IF;

  IF NEW.slug IS NULL OR btrim(NEW.slug) = '' THEN
    NEW.slug := trim(both '-' from regexp_replace(
      public.immutable_unaccent_lower(COALESCE(NEW.name, 'referencia') || '-' || regexp_replace(COALESCE(NEW.zone_id, 've'), '^zone-', '')),
      '[^a-z0-9]+', '-', 'g'
    ));
    IF EXISTS (SELECT 1 FROM public.geo_anchors g WHERE g.slug = NEW.slug AND g.id IS DISTINCT FROM NEW.id) THEN
      NEW.slug := NEW.slug || '-' || left(COALESCE(NEW.id::text, md5(random()::text)), 6);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_geo_anchors_enrich_seo ON public.geo_anchors;
CREATE TRIGGER trg_geo_anchors_enrich_seo
  BEFORE INSERT OR UPDATE ON public.geo_anchors
  FOR EACH ROW
  EXECUTE FUNCTION public.enrich_geo_anchor_seo_fields();

-- 3. Vinculación de Google Business Profile en comercios activos
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS gbp_place_id TEXT,
  ADD COLUMN IF NOT EXISTS gbp_review_url TEXT;

-- 4. RPC público de solo lectura para Sitemap XML dinámico e indexación rápida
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
        'slug', s.slug,
        'subdomain', s.subdomain,
        'status', s.status
      ) ORDER BY s.sort_order)
      FROM public.geo_states s
    ), '[]'::jsonb),
    'zones', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'slug', z.slug,
        'domain', z.domain,
        'status', z.status
      ))
      FROM public.zones z
    ), '[]'::jsonb),
    'sectors', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'slug', sec.slug,
        'zone_slug', z.slug
      ))
      FROM public.geo_sectors sec
      JOIN public.zones z ON z.id = sec.zone_id
      WHERE sec.is_active = true
    ), '[]'::jsonb),
    'anchors', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'slug', a.slug,
        'anchor_type', a.anchor_type,
        'updated_at', a.created_at
      ))
      FROM public.geo_anchors a
      WHERE a.is_active = true AND a.slug IS NOT NULL
    ), '[]'::jsonb),
    'businesses', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'slug', b.slug,
        'updated_at', b.updated_at,
        'is_verified', b.is_verified
      ))
      FROM public.businesses b
      WHERE b.status = 'active'
    ), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seo_sitemap_entries_rpc() TO anon, authenticated, service_role;

-- 5. RPC administrativo transaccional para precargar en 1 clic la Biblioteca Nacional (24 Estados)
CREATE OR REPLACE FUNCTION public.bulk_preload_geo_library_rpc(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_states_count INT := 0;
  v_zones_count INT := 0;
  v_sectors_count INT := 0;
  v_blocks_count INT := 0;
  v_anchors_count INT := 0;
  v_item JSONB;
  v_block_uuid UUID;
  v_anchor_uuid UUID;
BEGIN
  IF COALESCE(auth.role(), '') NOT IN ('authenticated', 'service_role') THEN
    RAISE EXCEPTION 'No autorizado para precargar la biblioteca geográfica nacional';
  END IF;

  -- Upsert Estados
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_payload->'states', '[]'::jsonb))
  LOOP
    INSERT INTO public.geo_states (
      id, slug, name, display_city, iso_region, subdomain, alt_domains,
      seo_keywords, seo_description, status, center_lat, center_lng, sort_order
    ) VALUES (
      v_item->>'id',
      v_item->>'slug',
      v_item->>'name',
      v_item->>'display_city',
      v_item->>'iso_region',
      v_item->>'subdomain',
      ARRAY(SELECT jsonb_array_elements_text(COALESCE(v_item->'alt_domains', '[]'::jsonb))),
      ARRAY(SELECT jsonb_array_elements_text(COALESCE(v_item->'seo_keywords', '[]'::jsonb))),
      v_item->>'seo_description',
      COALESCE(v_item->>'status', 'inactive'),
      (v_item->>'center_lat')::DOUBLE PRECISION,
      (v_item->>'center_lng')::DOUBLE PRECISION,
      COALESCE((v_item->>'sort_order')::INT, 100)
    )
    ON CONFLICT (id) DO UPDATE SET
      iso_region = COALESCE(EXCLUDED.iso_region, public.geo_states.iso_region),
      subdomain = COALESCE(EXCLUDED.subdomain, public.geo_states.subdomain),
      seo_keywords = EXCLUDED.seo_keywords,
      seo_description = COALESCE(EXCLUDED.seo_description, public.geo_states.seo_description),
      center_lat = EXCLUDED.center_lat,
      center_lng = EXCLUDED.center_lng,
      sort_order = EXCLUDED.sort_order,
      updated_at = NOW();
    v_states_count := v_states_count + 1;
  END LOOP;

  -- Upsert Zonas
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_payload->'zones', '[]'::jsonb))
  LOOP
    INSERT INTO public.zones (
      id, state_id, slug, domain, alt_domains, name, short_name, city, state,
      iso_region, seo_keywords, seo_description, logo_url, badge_count_label,
      status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
    ) VALUES (
      v_item->>'id',
      v_item->>'state_id',
      v_item->>'slug',
      v_item->>'domain',
      ARRAY(SELECT jsonb_array_elements_text(COALESCE(v_item->'alt_domains', '[]'::jsonb))),
      v_item->>'name',
      v_item->>'short_name',
      v_item->>'city',
      v_item->>'state',
      v_item->>'iso_region',
      ARRAY(SELECT jsonb_array_elements_text(COALESCE(v_item->'seo_keywords', '[]'::jsonb))),
      v_item->>'seo_description',
      v_item->>'logo_url',
      COALESCE(v_item->>'badge_count_label', '+50'),
      COALESCE(v_item->>'status', 'inactive'),
      COALESCE((v_item->>'is_state_active')::BOOLEAN, false),
      COALESCE(v_item->'sectors', '[]'::jsonb),
      (v_item->>'center_lat')::DOUBLE PRECISION,
      (v_item->>'center_lng')::DOUBLE PRECISION,
      COALESCE(v_item->'bounds', '{}'::jsonb),
      COALESCE(v_item->'payment_info', '{}'::jsonb)
    )
    ON CONFLICT (id) DO UPDATE SET
      state_id = EXCLUDED.state_id,
      iso_region = COALESCE(EXCLUDED.iso_region, public.zones.iso_region),
      seo_keywords = EXCLUDED.seo_keywords,
      seo_description = COALESCE(EXCLUDED.seo_description, public.zones.seo_description),
      sectors = EXCLUDED.sectors,
      bounds = EXCLUDED.bounds,
      updated_at = NOW();
    v_zones_count := v_zones_count + 1;
  END LOOP;

  -- Upsert Sectores
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_payload->'sectors', '[]'::jsonb))
  LOOP
    INSERT INTO public.geo_sectors (
      id, zone_id, slug, name, short_label, seo_keywords, seo_description,
      center_lat, center_lng, bounds, geom, is_active
    ) VALUES (
      v_item->>'id',
      v_item->>'zone_id',
      v_item->>'slug',
      v_item->>'name',
      v_item->>'short_label',
      ARRAY(SELECT jsonb_array_elements_text(COALESCE(v_item->'seo_keywords', '[]'::jsonb))),
      v_item->>'seo_description',
      (v_item->>'center_lat')::DOUBLE PRECISION,
      (v_item->>'center_lng')::DOUBLE PRECISION,
      COALESCE(v_item->'bounds', '{}'::jsonb),
      CASE
        WHEN (v_item->'bounds') ? 'west' THEN ST_MakeEnvelope(
          (v_item->'bounds'->>'west')::DOUBLE PRECISION,
          (v_item->'bounds'->>'south')::DOUBLE PRECISION,
          (v_item->'bounds'->>'east')::DOUBLE PRECISION,
          (v_item->'bounds'->>'north')::DOUBLE PRECISION,
          4326
        )
        ELSE NULL
      END,
      COALESCE((v_item->>'is_active')::BOOLEAN, true)
    )
    ON CONFLICT (zone_id, slug) DO UPDATE SET
      seo_keywords = EXCLUDED.seo_keywords,
      seo_description = COALESCE(EXCLUDED.seo_description, public.geo_sectors.seo_description),
      bounds = EXCLUDED.bounds,
      geom = COALESCE(EXCLUDED.geom, public.geo_sectors.geom),
      is_active = EXCLUDED.is_active;
    v_sectors_count := v_sectors_count + 1;
  END LOOP;

  -- Upsert Cuadras / Bloques Populares (compatibles con UUID)
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_payload->'blocks', '[]'::jsonb))
  LOOP
    v_block_uuid := CASE
      WHEN COALESCE(v_item->>'id', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN (v_item->>'id')::UUID
      ELSE gen_random_uuid()
    END;

    INSERT INTO public.geo_blocks (
      id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
    ) VALUES (
      v_block_uuid,
      v_item->>'sector_id',
      v_item->>'zone_id',
      v_item->>'code',
      v_item->>'label',
      (v_item->>'center_lat')::DOUBLE PRECISION,
      (v_item->>'center_lng')::DOUBLE PRECISION,
      COALESCE((v_item->>'radius_m')::INT, 200),
      COALESCE(v_item->'bounds', '{}'::jsonb),
      ST_SetSRID(ST_MakePoint((v_item->>'center_lng')::DOUBLE PRECISION, (v_item->>'center_lat')::DOUBLE PRECISION), 4326),
      COALESCE((v_item->>'is_manual')::BOOLEAN, false)
    )
    ON CONFLICT (sector_id, code) DO UPDATE SET
      label = EXCLUDED.label,
      center_lat = EXCLUDED.center_lat,
      center_lng = EXCLUDED.center_lng,
      bounds = EXCLUDED.bounds,
      geom = EXCLUDED.geom;
    v_blocks_count := v_blocks_count + 1;
  END LOOP;

  -- Upsert Puntos de Referencia Multinivel (compatibles con UUID)
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_payload->'anchors', '[]'::jsonb))
  LOOP
    v_anchor_uuid := CASE
      WHEN COALESCE(v_item->>'id', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN (v_item->>'id')::UUID
      ELSE gen_random_uuid()
    END;

    v_block_uuid := CASE
      WHEN COALESCE(v_item->>'block_id', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN (v_item->>'block_id')::UUID
      ELSE NULL
    END;

    INSERT INTO public.geo_anchors (
      id, slug, state_id, zone_id, sector_id, block_id, sector_slug,
      name, anchor_type, address_short, latitude, longitude, geom,
      is_popular, seo_aliases, is_active
    ) VALUES (
      v_anchor_uuid,
      NULLIF(v_item->>'slug', ''),
      NULLIF(v_item->>'state_id', ''),
      v_item->>'zone_id',
      NULLIF(v_item->>'sector_id', ''),
      v_block_uuid,
      NULLIF(v_item->>'sector_slug', ''),
      v_item->>'name',
      v_item->>'anchor_type',
      COALESCE(v_item->>'address_short', ''),
      (v_item->>'latitude')::DOUBLE PRECISION,
      (v_item->>'longitude')::DOUBLE PRECISION,
      ST_SetSRID(ST_MakePoint((v_item->>'longitude')::DOUBLE PRECISION, (v_item->>'latitude')::DOUBLE PRECISION), 4326),
      COALESCE((v_item->>'is_popular')::BOOLEAN, true),
      ARRAY(SELECT jsonb_array_elements_text(COALESCE(v_item->'seo_aliases', '[]'::jsonb))),
      COALESCE((v_item->>'is_active')::BOOLEAN, true)
    )
    ON CONFLICT (zone_id, name) DO UPDATE SET
      slug = COALESCE(EXCLUDED.slug, public.geo_anchors.slug),
      state_id = COALESCE(EXCLUDED.state_id, public.geo_anchors.state_id),
      sector_id = COALESCE(EXCLUDED.sector_id, public.geo_anchors.sector_id),
      block_id = COALESCE(EXCLUDED.block_id, public.geo_anchors.block_id),
      anchor_type = EXCLUDED.anchor_type,
      address_short = EXCLUDED.address_short,
      latitude = EXCLUDED.latitude,
      longitude = EXCLUDED.longitude,
      geom = EXCLUDED.geom,
      seo_aliases = EXCLUDED.seo_aliases,
      is_active = EXCLUDED.is_active;
    v_anchors_count := v_anchors_count + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'states_upserted', v_states_count,
    'zones_upserted', v_zones_count,
    'sectors_upserted', v_sectors_count,
    'blocks_upserted', v_blocks_count,
    'anchors_upserted', v_anchors_count
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.bulk_preload_geo_library_rpc(JSONB) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
