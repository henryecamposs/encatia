-- Fecha y hora: 2026-12-09 17:24:01-04:00 (America/Caracas)
-- Spec 21: Sistema de Mensajería Push Profesional:
-- 1) Configuración dinámica push_engine_settings (GPS cada 3 min por defecto, 2/día por comercio con 4h cooldown, 6/día global, 21:00-07:30 VET).
-- 2) Identidad canónica única (push_devices) + Contratos Push deduplicados por endpoint_hash (device_push_contracts).
-- 3) Relación normalizada de favoritos (device_favorites).
-- 4) Control de colas por zona (push_zone_queue_state) y cola persistente en tránsito (push_delivery_queue).
-- 5) Buzón persistente de usuario para estado "no vistas" y ACK real (device_notifications).
-- 6) Saneamiento de filas fantasma "Solo In-App" y migración de contratos VAPID reales existentes.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. CONFIGURACIÓN GLOBAL DEL MOTOR PUSH (Editable en vivo desde /admin)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.push_engine_settings (
  id text PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  gps_interval_minutes integer NOT NULL DEFAULT 3 CHECK (gps_interval_minutes BETWEEN 1 AND 60),
  max_daily_per_business integer NOT NULL DEFAULT 2 CHECK (max_daily_per_business BETWEEN 1 AND 10),
  business_cooldown_hours integer NOT NULL DEFAULT 4 CHECK (business_cooldown_hours BETWEEN 1 AND 24),
  max_daily_global_per_device integer NOT NULL DEFAULT 6 CHECK (max_daily_global_per_device BETWEEN 1 AND 50),
  quiet_hours_enabled boolean NOT NULL DEFAULT true,
  quiet_start_hour smallint NOT NULL DEFAULT 21 CHECK (quiet_start_hour BETWEEN 0 AND 23),
  quiet_start_minute smallint NOT NULL DEFAULT 0 CHECK (quiet_start_minute BETWEEN 0 AND 59),
  quiet_end_hour smallint NOT NULL DEFAULT 7 CHECK (quiet_end_hour BETWEEN 0 AND 23),
  quiet_end_minute smallint NOT NULL DEFAULT 30 CHECK (quiet_end_minute BETWEEN 0 AND 59),
  default_radius_m integer NOT NULL DEFAULT 500 CHECK (default_radius_m BETWEEN 100 AND 2000),
  zone_rate_limit_per_min integer NOT NULL DEFAULT 30 CHECK (zone_rate_limit_per_min BETWEEN 1 AND 500),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.push_engine_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.push_engine_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_push_engine_settings" ON public.push_engine_settings;
CREATE POLICY "public_read_push_engine_settings"
  ON public.push_engine_settings FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "admin_manage_push_engine_settings" ON public.push_engine_settings;
CREATE POLICY "admin_manage_push_engine_settings"
  ON public.push_engine_settings FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

-- ============================================================================
-- 2. DISPOSITIVOS CANÓNICOS (push_devices)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.push_devices (
  id text PRIMARY KEY,
  subscriber_role text NOT NULL DEFAULT 'visitor' CHECK (subscriber_role IN ('visitor', 'merchant', 'admin')),
  merchant_business_id uuid DEFAULT NULL REFERENCES public.businesses(id) ON DELETE SET NULL,
  platform text DEFAULT NULL,
  browser text DEFAULT NULL,
  os_name text DEFAULT NULL,
  device_label text DEFAULT NULL,
  user_agent text DEFAULT NULL,
  preferred_zone_id text DEFAULT NULL REFERENCES public.zones(id) ON DELETE SET NULL,
  preferred_sector_slug text DEFAULT NULL,
  last_zone_id text DEFAULT NULL,
  last_sector_slug text DEFAULT NULL,
  last_block_id uuid DEFAULT NULL REFERENCES public.geo_blocks(id) ON DELETE SET NULL,
  last_block_label text DEFAULT NULL,
  last_lat double precision DEFAULT NULL,
  last_lng double precision DEFAULT NULL,
  last_geom geography(Point, 4326) DEFAULT NULL,
  last_gps_at timestamptz DEFAULT NULL,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  is_online boolean NOT NULL DEFAULT false,
  gps_interval_override_minutes integer DEFAULT NULL CHECK (
    gps_interval_override_minutes IS NULL OR gps_interval_override_minutes BETWEEN 1 AND 60
  ),
  device_meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_devices_last_geom
  ON public.push_devices USING GIST (last_geom)
  WHERE last_geom IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_push_devices_location
  ON public.push_devices (last_zone_id, last_sector_slug, last_block_id);

CREATE INDEX IF NOT EXISTS idx_push_devices_online
  ON public.push_devices (is_online, last_seen_at DESC);

ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_manage_push_devices" ON public.push_devices;
CREATE POLICY "admin_manage_push_devices"
  ON public.push_devices FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

-- ============================================================================
-- 3. CONTRATOS PUSH FIRMADOS (Deduplicados por endpoint_hash)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.device_push_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  canonical_device_id text NOT NULL REFERENCES public.push_devices(id) ON DELETE CASCADE,
  channel_type text NOT NULL DEFAULT 'web_push_vapid'
    CHECK (channel_type IN ('web_push_vapid', 'fcm_native', 'apns_native')),
  origin text NOT NULL DEFAULT 'https://esmasbarato.com',
  endpoint text NOT NULL,
  endpoint_hash text NOT NULL UNIQUE,
  p256dh text DEFAULT NULL,
  auth text DEFAULT NULL,
  native_token text DEFAULT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked')),
  signed_at timestamptz NOT NULL DEFAULT now(),
  last_success_at timestamptz DEFAULT NULL,
  last_error text DEFAULT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_device_push_contracts_device_status
  ON public.device_push_contracts (canonical_device_id, status);

ALTER TABLE public.device_push_contracts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_manage_device_push_contracts" ON public.device_push_contracts;
CREATE POLICY "admin_manage_device_push_contracts"
  ON public.device_push_contracts FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

-- ============================================================================
-- 4. FAVORITOS NORMALIZADOS POR DISPOSITIVO (device_favorites)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.device_favorites (
  canonical_device_id text NOT NULL REFERENCES public.push_devices(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (canonical_device_id, business_id)
);

CREATE INDEX IF NOT EXISTS idx_device_favorites_business
  ON public.device_favorites (business_id, canonical_device_id);

ALTER TABLE public.device_favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_manage_device_favorites" ON public.device_favorites;
CREATE POLICY "admin_manage_device_favorites"
  ON public.device_favorites FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

-- ============================================================================
-- 5. ESTADO DE COLAS POR ZONA (push_zone_queue_state)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.push_zone_queue_state (
  zone_id text PRIMARY KEY REFERENCES public.zones(id) ON DELETE CASCADE,
  is_paused boolean NOT NULL DEFAULT false,
  rate_limit_per_min integer NOT NULL DEFAULT 30 CHECK (rate_limit_per_min BETWEEN 1 AND 500),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.push_zone_queue_state (zone_id)
SELECT id FROM public.zones
ON CONFLICT (zone_id) DO NOTHING;

ALTER TABLE public.push_zone_queue_state ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_manage_push_zone_queue_state" ON public.push_zone_queue_state;
CREATE POLICY "admin_manage_push_zone_queue_state"
  ON public.push_zone_queue_state FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

-- ============================================================================
-- 6. COLA PERSISTENTE EN TRÁNSITO POR ZONA Y DISPOSITIVO (push_delivery_queue)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.push_delivery_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  canonical_device_id text NOT NULL REFERENCES public.push_devices(id) ON DELETE CASCADE,
  contract_id uuid DEFAULT NULL REFERENCES public.device_push_contracts(id) ON DELETE SET NULL,
  zone_id text NOT NULL DEFAULT 'catia',
  sector_slug text DEFAULT NULL,
  block_id uuid DEFAULT NULL REFERENCES public.geo_blocks(id) ON DELETE SET NULL,
  block_label text DEFAULT NULL,
  business_id uuid DEFAULT NULL REFERENCES public.businesses(id) ON DELETE SET NULL,
  offer_id uuid DEFAULT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'block_visit'
    CHECK (source IN ('favorite_business', 'block_visit', 'offer_approved', 'sector_manual', 'device_manual', 'resend')),
  priority smallint NOT NULL DEFAULT 5,
  title text NOT NULL,
  body text NOT NULL,
  target_url text NOT NULL DEFAULT '/',
  icon_url text DEFAULT NULL,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN (
      'queued',
      'processing',
      'deferred_quiet_hours',
      'deferred_business_cap',
      'deferred_business_cooldown',
      'deferred_daily_cap',
      'sent',
      'received',
      'read',
      'failed',
      'expired',
      'cancelled'
    )),
  reason text DEFAULT NULL,
  scheduled_after timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0,
  last_error text DEFAULT NULL,
  force_override boolean NOT NULL DEFAULT false,
  sent_at timestamptz DEFAULT NULL,
  received_at timestamptz DEFAULT NULL,
  read_at timestamptz DEFAULT NULL,
  clicked_at timestamptz DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_push_delivery_queue_device_offer_auto
  ON public.push_delivery_queue (canonical_device_id, offer_id)
  WHERE offer_id IS NOT NULL AND source NOT IN ('resend', 'device_manual');

CREATE INDEX IF NOT EXISTS idx_push_delivery_queue_zone_status
  ON public.push_delivery_queue (zone_id, sector_slug, status, scheduled_after ASC);

CREATE INDEX IF NOT EXISTS idx_push_delivery_queue_device_priority
  ON public.push_delivery_queue (canonical_device_id, status, priority DESC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_push_delivery_queue_business_recent
  ON public.push_delivery_queue (business_id, canonical_device_id, sent_at DESC)
  WHERE business_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_push_delivery_queue_created
  ON public.push_delivery_queue (created_at DESC);

ALTER TABLE public.push_delivery_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_manage_push_delivery_queue" ON public.push_delivery_queue;
CREATE POLICY "admin_manage_push_delivery_queue"
  ON public.push_delivery_queue FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

-- ============================================================================
-- 7. BUZÓN PERSISTENTE DEL DISPOSITIVO (Estado "No Vistas" + ACK Real)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.device_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_id uuid DEFAULT NULL REFERENCES public.push_delivery_queue(id) ON DELETE SET NULL,
  canonical_device_id text NOT NULL REFERENCES public.push_devices(id) ON DELETE CASCADE,
  business_id uuid DEFAULT NULL REFERENCES public.businesses(id) ON DELETE SET NULL,
  offer_id uuid DEFAULT NULL REFERENCES public.offers(id) ON DELETE SET NULL,
  zone_id text DEFAULT NULL,
  sector_slug text DEFAULT NULL,
  block_label text DEFAULT NULL,
  source text NOT NULL DEFAULT 'block_visit',
  title text NOT NULL,
  body text NOT NULL,
  target_url text NOT NULL DEFAULT '/',
  delivery_status text NOT NULL DEFAULT 'sent' CHECK (delivery_status IN ('sent', 'received', 'failed')),
  is_read boolean NOT NULL DEFAULT false,
  received_at timestamptz DEFAULT NULL,
  read_at timestamptz DEFAULT NULL,
  clicked_at timestamptz DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_device_notifications_inbox
  ON public.device_notifications (canonical_device_id, is_read, created_at DESC);

ALTER TABLE public.device_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_manage_device_notifications" ON public.device_notifications;
CREATE POLICY "admin_manage_device_notifications"
  ON public.device_notifications FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

-- ============================================================================
-- 8. HELPER DE RESOLUCIÓN DE CUADRA / SECTOR / ZONA POR COORDENADAS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.resolve_geo_block_from_coords(
  p_lat double precision,
  p_lng double precision
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_point geography := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;
  v_block record;
  v_sector record;
BEGIN
  SELECT
    gb.id,
    gb.code,
    gb.label,
    gb.zone_id,
    gs.slug AS sector_slug
  INTO v_block
  FROM public.geo_blocks gb
  LEFT JOIN public.geo_sectors gs ON gs.id = gb.sector_id
  WHERE (
    gb.bounds IS NOT NULL
    AND p_lat BETWEEN (gb.bounds->>'south')::double precision AND (gb.bounds->>'north')::double precision
    AND p_lng BETWEEN (gb.bounds->>'west')::double precision AND (gb.bounds->>'east')::double precision
  )
  OR ST_DWithin(
    ST_SetSRID(ST_MakePoint(gb.center_lng, gb.center_lat), 4326)::geography,
    v_point,
    GREATEST(COALESCE(gb.radius_m, 150), 300)
  )
  ORDER BY ST_Distance(
    ST_SetSRID(ST_MakePoint(gb.center_lng, gb.center_lat), 4326)::geography,
    v_point
  ) ASC
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'block_id', v_block.id,
      'block_code', v_block.code,
      'block_label', v_block.label,
      'zone_id', v_block.zone_id,
      'sector_slug', v_block.sector_slug
    );
  END IF;

  SELECT
    gs.zone_id,
    gs.slug AS sector_slug,
    gs.name AS sector_name
  INTO v_sector
  FROM public.geo_sectors gs
  WHERE gs.is_active = true
    AND (
      (
        gs.bounds IS NOT NULL
        AND p_lat BETWEEN (gs.bounds->>'south')::double precision AND (gs.bounds->>'north')::double precision
        AND p_lng BETWEEN (gs.bounds->>'west')::double precision AND (gs.bounds->>'east')::double precision
      )
      OR ST_DWithin(
        ST_SetSRID(ST_MakePoint(gs.center_lng, gs.center_lat), 4326)::geography,
        v_point,
        1500
      )
    )
  ORDER BY ST_Distance(
    ST_SetSRID(ST_MakePoint(gs.center_lng, gs.center_lat), 4326)::geography,
    v_point
  ) ASC
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'block_id', NULL,
      'block_code', NULL,
      'block_label', v_sector.sector_name,
      'zone_id', v_sector.zone_id,
      'sector_slug', v_sector.sector_slug
    );
  END IF;

  RETURN jsonb_build_object(
    'block_id', NULL,
    'block_code', NULL,
    'block_label', NULL,
    'zone_id', NULL,
    'sector_slug', NULL
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.resolve_geo_block_from_coords(double precision, double precision) TO anon, authenticated, service_role;

-- ============================================================================
-- 9. HELPER DE REGLAS DE COLA POR DISPOSITIVO (2/día por comercio + 4h + 6/día global + VET)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.evaluate_push_device_rules(
  p_device_id text,
  p_business_id uuid,
  p_now timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cfg public.push_engine_settings;
  v_local_ts timestamp := p_now AT TIME ZONE 'America/Caracas';
  v_local_minutes integer := EXTRACT(HOUR FROM v_local_ts)::integer * 60 + EXTRACT(MINUTE FROM v_local_ts)::integer;
  v_quiet_start integer;
  v_quiet_end integer;
  v_in_quiet boolean := false;
  v_next_window timestamptz;
  v_day_start_utc timestamptz := (date_trunc('day', v_local_ts) AT TIME ZONE 'America/Caracas');
  v_global_today integer := 0;
  v_biz_today integer := 0;
  v_last_biz_sent timestamptz := NULL;
BEGIN
  SELECT * INTO v_cfg FROM public.push_engine_settings WHERE id = 'default';
  IF NOT FOUND THEN
    v_cfg.max_daily_per_business := 2;
    v_cfg.business_cooldown_hours := 4;
    v_cfg.max_daily_global_per_device := 6;
    v_cfg.quiet_hours_enabled := true;
    v_cfg.quiet_start_hour := 21;
    v_cfg.quiet_start_minute := 0;
    v_cfg.quiet_end_hour := 7;
    v_cfg.quiet_end_minute := 30;
  END IF;

  -- 1. Horario silencioso configurable (America/Caracas UTC-4)
  IF v_cfg.quiet_hours_enabled THEN
    v_quiet_start := v_cfg.quiet_start_hour * 60 + v_cfg.quiet_start_minute;
    v_quiet_end := v_cfg.quiet_end_hour * 60 + v_cfg.quiet_end_minute;
    IF v_quiet_start > v_quiet_end THEN
      v_in_quiet := (v_local_minutes >= v_quiet_start OR v_local_minutes < v_quiet_end);
    ELSE
      v_in_quiet := (v_local_minutes >= v_quiet_start AND v_local_minutes < v_quiet_end);
    END IF;

    IF v_in_quiet THEN
      IF v_local_minutes >= v_quiet_start THEN
        v_next_window := ((date_trunc('day', v_local_ts) + interval '1 day'
          + make_interval(hours => v_cfg.quiet_end_hour, mins => v_cfg.quiet_end_minute))
          AT TIME ZONE 'America/Caracas');
      ELSE
        v_next_window := ((date_trunc('day', v_local_ts)
          + make_interval(hours => v_cfg.quiet_end_hour, mins => v_cfg.quiet_end_minute))
          AT TIME ZONE 'America/Caracas');
      END IF;
      RETURN jsonb_build_object(
        'allowed', false,
        'status', 'deferred_quiet_hours',
        'reason', format('Diferida por horario silencioso (%02s:%02s–%02s:%02s VET)',
          v_cfg.quiet_start_hour, v_cfg.quiet_start_minute, v_cfg.quiet_end_hour, v_cfg.quiet_end_minute),
        'scheduled_after', v_next_window
      );
    END IF;
  END IF;

  -- 2. Tope global diario por dispositivo (día natural en Caracas)
  SELECT count(*)::integer INTO v_global_today
  FROM public.push_delivery_queue
  WHERE canonical_device_id = p_device_id
    AND status IN ('sent', 'received', 'read')
    AND sent_at >= v_day_start_utc
    AND source NOT IN ('device_manual', 'resend');

  IF v_global_today >= v_cfg.max_daily_global_per_device THEN
    v_next_window := ((date_trunc('day', v_local_ts) + interval '1 day'
      + make_interval(hours => v_cfg.quiet_end_hour, mins => v_cfg.quiet_end_minute))
      AT TIME ZONE 'America/Caracas');
    RETURN jsonb_build_object(
      'allowed', false,
      'status', 'deferred_daily_cap',
      'reason', format('En cola del dispositivo: tope global diario (%s/%s) alcanzado', v_global_today, v_cfg.max_daily_global_per_device),
      'scheduled_after', v_next_window
    );
  END IF;

  -- 3. Regla por comercio: máximo N/día (default 2) + cooldown mínimo (default 4h)
  IF p_business_id IS NOT NULL THEN
    SELECT count(*)::integer, max(sent_at)
    INTO v_biz_today, v_last_biz_sent
    FROM public.push_delivery_queue
    WHERE canonical_device_id = p_device_id
      AND business_id = p_business_id
      AND status IN ('sent', 'received', 'read')
      AND sent_at >= v_day_start_utc
      AND source NOT IN ('device_manual', 'resend');

    IF v_biz_today >= v_cfg.max_daily_per_business THEN
      v_next_window := ((date_trunc('day', v_local_ts) + interval '1 day'
        + make_interval(hours => v_cfg.quiet_end_hour, mins => v_cfg.quiet_end_minute))
        AT TIME ZONE 'America/Caracas');
      RETURN jsonb_build_object(
        'allowed', false,
        'status', 'deferred_business_cap',
        'reason', format('Diferida: límite de %s notificaciones diarias para este comercio alcanzado', v_cfg.max_daily_per_business),
        'scheduled_after', v_next_window
      );
    END IF;

    IF v_last_biz_sent IS NOT NULL
       AND v_last_biz_sent > p_now - make_interval(hours => v_cfg.business_cooldown_hours) THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'status', 'deferred_business_cooldown',
        'reason', format('Diferida: espaciado mínimo de %sh entre alertas del mismo comercio', v_cfg.business_cooldown_hours),
        'scheduled_after', v_last_biz_sent + make_interval(hours => v_cfg.business_cooldown_hours)
      );
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'allowed', true,
    'status', 'queued',
    'reason', 'Lista para envío inmediato',
    'scheduled_after', p_now
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.evaluate_push_device_rules(text, uuid, timestamptz) TO authenticated, service_role;

-- ============================================================================
-- 10. MIGRACIÓN DE CONTRATOS VAPID EXISTENTES + SANEAMIENTO "Solo In-App"
-- ============================================================================
-- Migrar solo suscripciones con contrato real (push_endpoint válido), deduplicando por endpoint_hash
WITH ranked_subs AS (
  SELECT
    ns.*,
    encode(digest(ns.push_endpoint, 'sha256'), 'hex') AS endpoint_hash,
    row_number() OVER (
      PARTITION BY encode(digest(ns.push_endpoint, 'sha256'), 'hex')
      ORDER BY ns.updated_at DESC NULLS LAST, ns.created_at DESC
    ) AS rn
  FROM public.notification_subscriptions ns
  WHERE ns.opted_in = true
    AND ns.is_active = true
    AND ns.push_endpoint IS NOT NULL
    AND length(trim(ns.push_endpoint)) > 10
    AND ns.push_p256dh IS NOT NULL
    AND ns.push_auth IS NOT NULL
)
INSERT INTO public.push_devices (
  id, subscriber_role, merchant_business_id, preferred_zone_id, preferred_sector_slug,
  device_meta, last_seen_at, created_at, updated_at
)
SELECT
  rs.device_id,
  CASE WHEN rs.subscriber_role IN ('visitor', 'merchant') THEN rs.subscriber_role ELSE 'visitor' END,
  rs.merchant_business_id,
  CASE WHEN EXISTS (SELECT 1 FROM public.zones z WHERE z.id = rs.preferred_zone_id) THEN rs.preferred_zone_id ELSE NULL END,
  rs.preferred_sector_slug,
  COALESCE(rs.device_meta, '{}'::jsonb),
  COALESCE(rs.updated_at, now()),
  COALESCE(rs.created_at, now()),
  now()
FROM ranked_subs rs
WHERE rs.rn = 1
ON CONFLICT (id) DO NOTHING;

WITH ranked_subs AS (
  SELECT
    ns.*,
    encode(digest(ns.push_endpoint, 'sha256'), 'hex') AS endpoint_hash,
    row_number() OVER (
      PARTITION BY encode(digest(ns.push_endpoint, 'sha256'), 'hex')
      ORDER BY ns.updated_at DESC NULLS LAST, ns.created_at DESC
    ) AS rn
  FROM public.notification_subscriptions ns
  WHERE ns.opted_in = true
    AND ns.is_active = true
    AND ns.push_endpoint IS NOT NULL
    AND length(trim(ns.push_endpoint)) > 10
    AND ns.push_p256dh IS NOT NULL
    AND ns.push_auth IS NOT NULL
)
INSERT INTO public.device_push_contracts (
  canonical_device_id, channel_type, origin, endpoint, endpoint_hash, p256dh, auth, status, signed_at, updated_at
)
SELECT
  rs.device_id,
  'web_push_vapid',
  'https://esmasbarato.com',
  rs.push_endpoint,
  rs.endpoint_hash,
  rs.push_p256dh,
  rs.push_auth,
  'active',
  COALESCE(rs.created_at, now()),
  now()
FROM ranked_subs rs
WHERE rs.rn = 1
  AND EXISTS (SELECT 1 FROM public.push_devices d WHERE d.id = rs.device_id)
ON CONFLICT (endpoint_hash) DO NOTHING;

-- Migrar favoritos reales asociados a dispositivos con contrato
INSERT INTO public.device_favorites (canonical_device_id, business_id)
SELECT DISTINCT
  d.id,
  fav_id::uuid
FROM public.notification_subscriptions ns
JOIN public.push_devices d ON d.id = ns.device_id
CROSS JOIN LATERAL unnest(COALESCE(ns.favorite_business_ids, '{}'::text[])) AS fav_id
WHERE fav_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = fav_id::uuid)
ON CONFLICT DO NOTHING;

-- Limpiar filas fantasma "Solo In-App" de la cola anterior (mantiene solo registros con contrato VAPID activo o ya enviados)
DELETE FROM public.block_offer_delivery_queue q
WHERE q.status IN ('queued', 'deferred_quiet_hours', 'deferred_daily_cap', 'deferred_business_cooldown')
  AND NOT EXISTS (
    SELECT 1 FROM public.device_push_contracts c
    WHERE c.canonical_device_id = q.device_id
      AND c.status = 'active'
  );

-- Endurecer enqueue_block_offer_for_visitors_rpc legacy por compatibilidad para nunca meter dispositivos sin contrato
CREATE OR REPLACE FUNCTION public.enqueue_block_offer_for_visitors_rpc(
  p_offer_id uuid,
  p_radius_m integer DEFAULT 500,
  p_trigger_source text DEFAULT 'offer_approved'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_offer record;
  v_point geography(Point, 4326) := NULL;
  v_radius integer := GREATEST(100, LEAST(COALESCE(p_radius_m, 500), 2000));
  v_visitor record;
  v_rule jsonb;
  v_enqueued integer := 0;
  v_deferred integer := 0;
  v_skipped integer := 0;
BEGIN
  SELECT
    o.id AS offer_id,
    o.title,
    o.badge_label,
    o.business_id,
    b.zone_id,
    b.sector,
    b.block_id::text AS block_id,
    COALESCE(gb.label, b.landmark_reference) AS block_label,
    b.latitude,
    b.longitude
  INTO v_offer
  FROM public.offers o
  JOIN public.businesses b ON b.id = o.business_id
  LEFT JOIN public.geo_blocks gb ON gb.id = b.block_id
  WHERE o.id = p_offer_id
    AND o.is_active = true
    AND o.moderation_status = 'approved'
    AND o.expires_at > now();

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Oferta no encontrada, inactiva o no aprobada', 'enqueued', 0);
  END IF;

  IF v_offer.latitude IS NOT NULL AND v_offer.longitude IS NOT NULL THEN
    v_point := ST_SetSRID(ST_MakePoint(v_offer.longitude, v_offer.latitude), 4326)::geography;
  END IF;

  FOR v_visitor IN
    SELECT DISTINCT ON (d.id)
      d.id AS device_id,
      COALESCE(d.last_block_id::text, v_offer.block_id) AS matched_block_id,
      CASE
        WHEN v_point IS NOT NULL AND d.last_geom IS NOT NULL
          THEN round(ST_Distance(d.last_geom, v_point))::integer
        ELSE NULL
      END AS dist_m
    FROM public.push_devices d
    JOIN public.device_push_contracts c ON c.canonical_device_id = d.id AND c.status = 'active'
    WHERE (
      EXISTS (
        SELECT 1 FROM public.device_favorites df
        WHERE df.canonical_device_id = d.id AND df.business_id = v_offer.business_id
      )
      OR (v_offer.block_id IS NOT NULL AND d.last_block_id::text = v_offer.block_id)
      OR (v_point IS NOT NULL AND d.last_geom IS NOT NULL AND ST_DWithin(d.last_geom, v_point, v_radius))
      OR (v_offer.sector IS NOT NULL AND d.last_sector_slug = v_offer.sector)
    )
    ORDER BY d.id, d.last_seen_at DESC
    LIMIT 1000
  LOOP
    IF EXISTS (
      SELECT 1 FROM public.block_offer_delivery_queue q
      WHERE q.device_id = v_visitor.device_id AND q.offer_id = p_offer_id
    ) THEN
      v_skipped := v_skipped + 1;
      CONTINUE;
    END IF;

    v_rule := public.evaluate_push_device_rules(v_visitor.device_id, v_offer.business_id, now());

    INSERT INTO public.block_offer_delivery_queue (
      device_id, offer_id, business_id, zone_id, sector_slug,
      block_id, block_label, distance_m, trigger_source,
      status, reason, scheduled_after
    )
    VALUES (
      v_visitor.device_id,
      p_offer_id,
      v_offer.business_id,
      v_offer.zone_id,
      v_offer.sector,
      v_visitor.matched_block_id,
      v_offer.block_label,
      v_visitor.dist_m,
      CASE WHEN p_trigger_source IN ('gps_visit', 'offer_approved', 'admin_manual') THEN p_trigger_source ELSE 'offer_approved' END,
      CASE WHEN v_rule->>'status' = 'deferred_business_cap' THEN 'deferred_daily_cap' ELSE v_rule->>'status' END,
      v_rule->>'reason',
      (v_rule->>'scheduled_after')::timestamptz
    )
    ON CONFLICT (device_id, offer_id) DO NOTHING;

    IF (v_rule->>'allowed')::boolean THEN
      v_enqueued := v_enqueued + 1;
    ELSE
      v_deferred := v_deferred + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'offer_id', p_offer_id,
    'enqueued', v_enqueued,
    'deferred', v_deferred,
    'skipped', v_skipped
  );
END;
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
