-- Fecha y hora: 2026-12-06 17:20:00-04:00 (America/Caracas)
-- Migración Spec 18: Historial de cuadras/sectores/comercios visitados por dispositivo,
-- campañas push, emparejamiento estricto por afinidad geográfica y monitoreo push.

BEGIN;

-- ============================================================================
-- 1. TABLA device_visited_places (Historial Geográfico y Comercial por Dispositivo)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.device_visited_places (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text NOT NULL,
  zone_id text DEFAULT NULL,
  sector_slug text DEFAULT NULL,
  block_id text DEFAULT NULL,
  business_id uuid DEFAULT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  category text DEFAULT NULL,
  latitude double precision DEFAULT NULL,
  longitude double precision DEFAULT NULL,
  geom geography(Point, 4326) DEFAULT NULL,
  visit_source text NOT NULL DEFAULT 'web_view',
  visit_count integer NOT NULL DEFAULT 1,
  last_visited_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_device_visited_places_key
  ON public.device_visited_places (
    device_id,
    COALESCE(zone_id, ''),
    COALESCE(sector_slug, ''),
    COALESCE(block_id, ''),
    COALESCE(business_id::text, '')
  );

CREATE INDEX IF NOT EXISTS idx_device_visited_places_geom
  ON public.device_visited_places USING GIST (geom)
  WHERE geom IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_device_visited_places_lookup
  ON public.device_visited_places (zone_id, sector_slug, block_id, last_visited_at DESC);

CREATE INDEX IF NOT EXISTS idx_device_visited_places_business
  ON public.device_visited_places (business_id, last_visited_at DESC)
  WHERE business_id IS NOT NULL;

ALTER TABLE public.device_visited_places ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_read_device_visited_places" ON public.device_visited_places;
CREATE POLICY "admin_read_device_visited_places"
  ON public.device_visited_places FOR SELECT
  USING (public.is_encatia_admin());

-- ============================================================================
-- 2. TABLA push_campaigns (Cola y Auditoría de Campañas Push)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.push_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  target_url text NOT NULL DEFAULT '/',
  category text NOT NULL DEFAULT 'promo',
  zone_id text DEFAULT NULL,
  sector_slug text DEFAULT NULL,
  block_id text DEFAULT NULL,
  business_id uuid DEFAULT NULL REFERENCES public.businesses(id) ON DELETE SET NULL,
  offer_id uuid DEFAULT NULL REFERENCES public.offers(id) ON DELETE SET NULL,
  radius_m integer NOT NULL DEFAULT 500,
  matched_count integer NOT NULL DEFAULT 0,
  enqueued_count integer NOT NULL DEFAULT 0,
  sent_count integer NOT NULL DEFAULT 0,
  failed_count integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
  created_by text DEFAULT 'system',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_campaigns_created
  ON public.push_campaigns (created_at DESC);

ALTER TABLE public.push_campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_manage_push_campaigns" ON public.push_campaigns;
CREATE POLICY "admin_manage_push_campaigns"
  ON public.push_campaigns FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

-- Vincular push_dispatch_logs opcionalmente a campaign_id
ALTER TABLE public.push_dispatch_logs
  ADD COLUMN IF NOT EXISTS campaign_id uuid DEFAULT NULL REFERENCES public.push_campaigns(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_push_dispatch_logs_business_cooldown
  ON public.push_dispatch_logs (device_id, business_id, sent_at DESC)
  WHERE business_id IS NOT NULL;

-- ============================================================================
-- 3. RPC record_device_visited_place_rpc (Registro Idempotente de Visitas)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.record_device_visited_place_rpc(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_device_id text := trim(COALESCE(p_payload->>'device_id', ''));
  v_zone_id text := NULLIF(trim(p_payload->>'zone_id'), '');
  v_sector text := NULLIF(trim(p_payload->>'sector_slug'), '');
  v_block text := NULLIF(trim(p_payload->>'block_id'), '');
  v_biz_raw text := NULLIF(trim(p_payload->>'business_id'), '');
  v_biz_id uuid := NULL;
  v_category text := NULLIF(trim(p_payload->>'category'), '');
  v_lat double precision := NULLIF(trim(p_payload->>'latitude'), '')::double precision;
  v_lng double precision := NULLIF(trim(p_payload->>'longitude'), '')::double precision;
  v_source text := COALESCE(NULLIF(trim(p_payload->>'visit_source'), ''), 'web_view');
  v_geom geography(Point, 4326) := NULL;
BEGIN
  IF length(v_device_id) < 6 THEN
    RAISE EXCEPTION 'device_id inválido';
  END IF;

  IF v_biz_raw IS NOT NULL AND v_biz_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    v_biz_id := v_biz_raw::uuid;
  END IF;

  IF v_lat IS NOT NULL AND v_lng IS NOT NULL THEN
    v_geom := ST_SetSRID(ST_MakePoint(v_lng, v_lat), 4326)::geography;
  END IF;

  INSERT INTO public.device_visited_places (
    device_id, zone_id, sector_slug, block_id, business_id, category,
    latitude, longitude, geom, visit_source, visit_count, last_visited_at
  )
  VALUES (
    v_device_id, v_zone_id, v_sector, v_block, v_biz_id, v_category,
    v_lat, v_lng, v_geom, v_source, 1, now()
  )
  ON CONFLICT (
    device_id,
    COALESCE(zone_id, ''),
    COALESCE(sector_slug, ''),
    COALESCE(block_id, ''),
    COALESCE(business_id::text, '')
  )
  DO UPDATE SET
    visit_count = device_visited_places.visit_count + 1,
    category = COALESCE(EXCLUDED.category, device_visited_places.category),
    latitude = COALESCE(EXCLUDED.latitude, device_visited_places.latitude),
    longitude = COALESCE(EXCLUDED.longitude, device_visited_places.longitude),
    geom = COALESCE(EXCLUDED.geom, device_visited_places.geom),
    visit_source = EXCLUDED.visit_source,
    last_visited_at = now();

  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_device_visited_place_rpc(jsonb) TO anon, authenticated, service_role;

-- ============================================================================
-- 4. RPC match_push_audience_rpc (Emparejamiento Estricto por Afinidad Real)
-- Solo devuelve dispositivos VAPID que ya visitaron la cuadra/cercanía, sector,
-- comercio o lo tienen en favoritos.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.match_push_audience_rpc(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_zone_id text := NULLIF(trim(p_payload->>'zone_id'), '');
  v_sector text := NULLIF(trim(p_payload->>'sector_slug'), '');
  v_block text := NULLIF(trim(p_payload->>'block_id'), '');
  v_biz_raw text := NULLIF(trim(p_payload->>'business_id'), '');
  v_biz_id uuid := NULL;
  v_lat double precision := NULLIF(trim(p_payload->>'latitude'), '')::double precision;
  v_lng double precision := NULLIF(trim(p_payload->>'longitude'), '')::double precision;
  v_radius integer := GREATEST(100, LEAST(COALESCE((p_payload->>'radius_m')::integer, 500), 2000));
  v_days integer := GREATEST(1, LEAST(COALESCE((p_payload->>'lookback_days')::integer, 30), 90));
  v_point geography(Point, 4326) := NULL;
  v_audience jsonb := '[]'::jsonb;
  v_count integer := 0;
BEGIN
  IF v_biz_raw IS NOT NULL AND v_biz_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    v_biz_id := v_biz_raw::uuid;
    -- Si no pasaron coordenadas explícitas, leerlas del comercio
    IF v_lat IS NULL OR v_lng IS NULL THEN
      SELECT b.latitude, b.longitude, COALESCE(v_zone_id, b.zone_id), COALESCE(v_sector, b.sector), COALESCE(v_block, b.block_id)
      INTO v_lat, v_lng, v_zone_id, v_sector, v_block
      FROM public.businesses b
      WHERE b.id = v_biz_id;
    END IF;
  END IF;

  IF v_lat IS NOT NULL AND v_lng IS NOT NULL THEN
    v_point := ST_SetSRID(ST_MakePoint(v_lng, v_lat), 4326)::geography;
  END IF;

  SELECT COALESCE(jsonb_agg(sub.item), '[]'::jsonb), count(*)::integer
  INTO v_audience, v_count
  FROM (
    SELECT DISTINCT ON (ns.device_id)
      jsonb_build_object(
        'device_id', ns.device_id,
        'push_endpoint', ns.push_endpoint,
        'push_p256dh', ns.push_p256dh,
        'push_auth', ns.push_auth,
        'match_reason',
          CASE
            WHEN v_biz_id IS NOT NULL AND v_biz_id::text = ANY(ns.favorite_business_ids) THEN 'favorite_business'
            WHEN v_biz_id IS NOT NULL AND EXISTS (
              SELECT 1 FROM public.device_visited_places dvp
              WHERE dvp.device_id = ns.device_id
                AND dvp.business_id = v_biz_id
                AND dvp.last_visited_at >= now() - make_interval(days => v_days)
            ) THEN 'visited_business'
            WHEN v_block IS NOT NULL AND EXISTS (
              SELECT 1 FROM public.device_visited_places dvp
              WHERE dvp.device_id = ns.device_id
                AND dvp.block_id = v_block
                AND dvp.last_visited_at >= now() - make_interval(days => v_days)
            ) THEN 'visited_block'
            WHEN v_point IS NOT NULL AND EXISTS (
              SELECT 1 FROM public.device_visited_places dvp
              WHERE dvp.device_id = ns.device_id
                AND dvp.geom IS NOT NULL
                AND ST_DWithin(dvp.geom, v_point, v_radius)
                AND dvp.last_visited_at >= now() - make_interval(days => v_days)
            ) THEN 'nearby_visited'
            ELSE 'visited_sector'
          END
      ) AS item
    FROM public.notification_subscriptions ns
    WHERE ns.opted_in = true
      AND ns.is_active = true
      AND ns.push_endpoint IS NOT NULL
      AND ns.push_p256dh IS NOT NULL
      AND ns.push_auth IS NOT NULL
      AND (
        -- 1. Favorito del comercio
        (v_biz_id IS NOT NULL AND v_biz_id::text = ANY(ns.favorite_business_ids))
        -- 2. Visitó este comercio, esta cuadra, este sector o estuvo cerca (<= radius)
        OR EXISTS (
          SELECT 1
          FROM public.device_visited_places dvp
          WHERE dvp.device_id = ns.device_id
            AND dvp.last_visited_at >= now() - make_interval(days => v_days)
            AND (
              (v_biz_id IS NOT NULL AND dvp.business_id = v_biz_id)
              OR (v_block IS NOT NULL AND dvp.block_id = v_block)
              OR (v_sector IS NOT NULL AND dvp.sector_slug = v_sector)
              OR (v_point IS NOT NULL AND dvp.geom IS NOT NULL AND ST_DWithin(dvp.geom, v_point, v_radius))
              OR (v_biz_id IS NULL AND v_block IS NULL AND v_sector IS NULL AND v_zone_id IS NOT NULL AND dvp.zone_id = v_zone_id)
            )
        )
        -- 3. Suscrito explícitamente al sector
        OR (v_sector IS NOT NULL AND ns.preferred_sector_slug = v_sector)
      )
    LIMIT 1000
  ) sub;

  RETURN jsonb_build_object(
    'matched_count', v_count,
    'audience', v_audience
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.match_push_audience_rpc(jsonb) TO authenticated, service_role;

-- ============================================================================
-- 5. RPC get_push_monitoring_summary_rpc (Dashboard de Monitoreo Push en /admin)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_push_monitoring_summary_rpc(p_days integer DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days integer := GREATEST(1, LEAST(COALESCE(p_days, 30), 90));
  v_active_vapid integer := 0;
  v_merchant_vapid integer := 0;
  v_visited_places integer := 0;
  v_unique_visited_devices integer := 0;
  v_sent integer := 0;
  v_failed integer := 0;
  v_expired integer := 0;
  v_campaigns jsonb := '[]'::jsonb;
  v_recent_logs jsonb := '[]'::jsonb;
BEGIN
  SELECT count(*)::integer INTO v_active_vapid
  FROM public.notification_subscriptions
  WHERE opted_in = true AND is_active = true AND push_endpoint IS NOT NULL;

  SELECT count(*)::integer INTO v_merchant_vapid
  FROM public.notification_subscriptions
  WHERE opted_in = true AND is_active = true AND push_endpoint IS NOT NULL AND subscriber_role = 'merchant';

  SELECT count(*)::integer, count(DISTINCT device_id)::integer
  INTO v_visited_places, v_unique_visited_devices
  FROM public.device_visited_places
  WHERE last_visited_at >= now() - make_interval(days => v_days);

  SELECT
    count(*) FILTER (WHERE status = 'sent')::integer,
    count(*) FILTER (WHERE status = 'failed')::integer,
    count(*) FILTER (WHERE status = 'expired')::integer
  INTO v_sent, v_failed, v_expired
  FROM public.push_dispatch_logs
  WHERE sent_at >= now() - make_interval(days => v_days);

  SELECT COALESCE(jsonb_agg(to_jsonb(c) ORDER BY c.created_at DESC), '[]'::jsonb)
  INTO v_campaigns
  FROM (
    SELECT * FROM public.push_campaigns ORDER BY created_at DESC LIMIT 30
  ) c;

  SELECT COALESCE(jsonb_agg(to_jsonb(l) ORDER BY l.sent_at DESC), '[]'::jsonb)
  INTO v_recent_logs
  FROM (
    SELECT * FROM public.push_dispatch_logs ORDER BY sent_at DESC LIMIT 40
  ) l;

  RETURN jsonb_build_object(
    'period_days', v_days,
    'active_vapid_subscribers', v_active_vapid,
    'merchant_vapid_subscribers', v_merchant_vapid,
    'visited_places_records', v_visited_places,
    'unique_visited_devices', v_unique_visited_devices,
    'sent_count', v_sent,
    'failed_count', v_failed,
    'expired_count', v_expired,
    'campaigns', v_campaigns,
    'recent_logs', v_recent_logs
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_push_monitoring_summary_rpc(integer) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;

