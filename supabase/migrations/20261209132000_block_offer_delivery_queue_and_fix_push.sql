-- Fecha y hora: 2026-12-09 13:20:00-04:00 (America/Caracas)
-- Corrección definitiva de avisos de ofertas por cuadra:
-- 1) Corrige crash COALESCE(text, uuid) en match_push_audience_rpc (HTTP 500 en /push/campaign).
-- 2) Backfill de businesses.block_id para locales con coordenadas dentro/cerca de geo_blocks.
-- 3) Auto-resolución de zone_id, sector_slug y block_id en record_device_visited_place_rpc al recibir GPS.
-- 4) Crea tabla persistente public.block_offer_delivery_queue (única por device_id + offer_id) con reglas anti-spam
--    (07:30-21:00 VET, máx. 2 ofertas/día por dispositivo, cooldown 6h por comercio).
-- 5) Crea RPCs sync_device_block_offers_rpc, enqueue_block_offer_for_visitors_rpc, mark_block_offer_delivered_rpc
--    y amplía get_push_monitoring_summary_rpc para que /admin visualice y despache la cola por cuadra.

BEGIN;

-- ============================================================================
-- 1. BACKFILL businesses.block_id PARA LOCALES CON COORDENADAS SIN CUADRA
-- ============================================================================
UPDATE public.businesses biz
SET block_id = matched.block_id
FROM (
  SELECT DISTINCT ON (b.id)
    b.id AS business_id,
    gb.id AS block_id
  FROM public.businesses b
  JOIN public.geo_blocks gb
    ON (
      gb.bounds IS NOT NULL
      AND b.latitude BETWEEN (gb.bounds->>'south')::double precision AND (gb.bounds->>'north')::double precision
      AND b.longitude BETWEEN (gb.bounds->>'west')::double precision AND (gb.bounds->>'east')::double precision
    )
    OR ST_DWithin(
      ST_SetSRID(ST_MakePoint(gb.center_lng, gb.center_lat), 4326)::geography,
      ST_SetSRID(ST_MakePoint(b.longitude, b.latitude), 4326)::geography,
      GREATEST(COALESCE(gb.radius_m, 150), 250)
    )
  WHERE b.block_id IS NULL
    AND b.latitude IS NOT NULL
    AND b.longitude IS NOT NULL
  ORDER BY
    b.id,
    ST_Distance(
      ST_SetSRID(ST_MakePoint(gb.center_lng, gb.center_lat), 4326)::geography,
      ST_SetSRID(ST_MakePoint(b.longitude, b.latitude), 4326)::geography
    ) ASC
) matched
WHERE biz.id = matched.business_id
  AND biz.block_id IS NULL;

-- ============================================================================
-- 2. TABLA PERSISTENTE block_offer_delivery_queue (Registro + Cola por Usuario/Cuadra)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.block_offer_delivery_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text NOT NULL,
  offer_id uuid NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  zone_id text DEFAULT NULL,
  sector_slug text DEFAULT NULL,
  block_id text DEFAULT NULL,
  block_label text DEFAULT NULL,
  distance_m integer DEFAULT NULL,
  trigger_source text NOT NULL DEFAULT 'gps_visit'
    CHECK (trigger_source IN ('gps_visit', 'offer_approved', 'admin_manual')),
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN (
      'queued',
      'deferred_quiet_hours',
      'deferred_daily_cap',
      'deferred_business_cooldown',
      'sent',
      'delivered_in_app',
      'failed',
      'expired',
      'cancelled'
    )),
  reason text DEFAULT NULL,
  scheduled_after timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0,
  last_error text DEFAULT NULL,
  sent_at timestamptz DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_block_offer_delivery_device_offer UNIQUE (device_id, offer_id)
);

CREATE INDEX IF NOT EXISTS idx_block_offer_queue_status_sched
  ON public.block_offer_delivery_queue (status, scheduled_after ASC);

CREATE INDEX IF NOT EXISTS idx_block_offer_queue_device_status
  ON public.block_offer_delivery_queue (device_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_block_offer_queue_block
  ON public.block_offer_delivery_queue (block_id, created_at DESC)
  WHERE block_id IS NOT NULL;

ALTER TABLE public.block_offer_delivery_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_manage_block_offer_delivery_queue" ON public.block_offer_delivery_queue;
CREATE POLICY "admin_manage_block_offer_delivery_queue"
  ON public.block_offer_delivery_queue FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

-- Índice de apoyo en push_dispatch_logs para verificar entregas previas por offer_id
CREATE INDEX IF NOT EXISTS idx_push_dispatch_logs_device_offer
  ON public.push_dispatch_logs (device_id, offer_id, status)
  WHERE offer_id IS NOT NULL;

-- ============================================================================
-- 3. HELPER DE REGLAS ANTI-SPAM (Hora Venezuela UTC-4, máx 2/día, cooldown 6h/comercio)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.evaluate_promo_delivery_rules(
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
  v_local_ts timestamp := p_now AT TIME ZONE 'America/Caracas';
  v_local_minutes integer := EXTRACT(HOUR FROM v_local_ts)::integer * 60 + EXTRACT(MINUTE FROM v_local_ts)::integer;
  v_next_morning timestamptz;
  v_daily_count integer := 0;
  v_biz_recent integer := 0;
BEGIN
  -- Regla 1: Horario silencioso 21:00 - 07:30 America/Caracas (UTC-4)
  IF v_local_minutes >= 21 * 60 OR v_local_minutes < 7 * 60 + 30 THEN
    IF v_local_minutes >= 21 * 60 THEN
      v_next_morning := ((date_trunc('day', v_local_ts) + interval '1 day' + interval '7 hours 30 minutes') AT TIME ZONE 'America/Caracas');
    ELSE
      v_next_morning := ((date_trunc('day', v_local_ts) + interval '7 hours 30 minutes') AT TIME ZONE 'America/Caracas');
    END IF;
    RETURN jsonb_build_object(
      'allowed', false,
      'status', 'deferred_quiet_hours',
      'reason', 'En espera por horario silencioso (se envía desde las 07:30 a. m. hora Venezuela)',
      'scheduled_after', v_next_morning
    );
  END IF;

  -- Regla 2: Máximo 2 ofertas promocionales cada 24h por dispositivo (cuenta Web Push + In-App entregados)
  SELECT count(*)::integer INTO v_daily_count
  FROM (
    SELECT offer_id FROM public.push_dispatch_logs
    WHERE device_id = p_device_id
      AND category = 'promo'
      AND status = 'sent'
      AND sent_at >= p_now - interval '24 hours'
    UNION
    SELECT offer_id FROM public.block_offer_delivery_queue
    WHERE device_id = p_device_id
      AND status IN ('sent', 'delivered_in_app')
      AND sent_at >= p_now - interval '24 hours'
  ) daily_sent;

  IF v_daily_count >= 2 THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'status', 'deferred_daily_cap',
      'reason', 'Diferida por límite anti-spam (máx. 2 ofertas cada 24h para este usuario)',
      'scheduled_after', p_now + interval '12 hours'
    );
  END IF;

  -- Regla 3: Cooldown de 6 horas por mismo comercio
  IF p_business_id IS NOT NULL THEN
    SELECT count(*)::integer INTO v_biz_recent
    FROM (
      SELECT id FROM public.push_dispatch_logs
      WHERE device_id = p_device_id
        AND business_id = p_business_id
        AND status = 'sent'
        AND sent_at >= p_now - interval '6 hours'
      UNION
      SELECT id FROM public.block_offer_delivery_queue
      WHERE device_id = p_device_id
        AND business_id = p_business_id
        AND status IN ('sent', 'delivered_in_app')
        AND sent_at >= p_now - interval '6 hours'
    ) biz_sent;

    IF v_biz_recent >= 1 THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'status', 'deferred_business_cooldown',
        'reason', 'Diferida por descanso de 6h entre ofertas del mismo comercio',
        'scheduled_after', p_now + interval '6 hours'
      );
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'allowed', true,
    'status', 'queued',
    'reason', 'Lista para envío inmediato (cumple reglas anti-spam)',
    'scheduled_after', p_now
  );
END;
$$;

-- ============================================================================
-- 4. MEJORAR record_device_visited_place_rpc (Auto-resuelve cuadra/sector/zona por GPS)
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
    IF v_lat IS NULL OR v_lng IS NULL OR v_block IS NULL OR v_zone_id IS NULL OR v_sector IS NULL THEN
      SELECT
        COALESCE(v_lat, b.latitude),
        COALESCE(v_lng, b.longitude),
        COALESCE(v_zone_id, b.zone_id),
        COALESCE(v_sector, b.sector),
        COALESCE(v_block, b.block_id::text)
      INTO v_lat, v_lng, v_zone_id, v_sector, v_block
      FROM public.businesses b
      WHERE b.id = v_biz_id;
    END IF;
  END IF;

  IF v_lat IS NOT NULL AND v_lng IS NOT NULL THEN
    v_geom := ST_SetSRID(ST_MakePoint(v_lng, v_lat), 4326)::geography;

    -- Auto-resolver cuadra, sector y zona cuando el dispositivo reporta coordenadas GPS
    IF v_block IS NULL OR v_zone_id IS NULL OR v_sector IS NULL THEN
      SELECT
        COALESCE(v_block, gb.id::text),
        COALESCE(v_zone_id, gb.zone_id),
        COALESCE(v_sector, gs.slug)
      INTO v_block, v_zone_id, v_sector
      FROM public.geo_blocks gb
      LEFT JOIN public.geo_sectors gs ON gs.id = gb.sector_id
      WHERE (
        gb.bounds IS NOT NULL
        AND v_lat BETWEEN (gb.bounds->>'south')::double precision AND (gb.bounds->>'north')::double precision
        AND v_lng BETWEEN (gb.bounds->>'west')::double precision AND (gb.bounds->>'east')::double precision
      )
      OR ST_DWithin(
        ST_SetSRID(ST_MakePoint(gb.center_lng, gb.center_lat), 4326)::geography,
        v_geom,
        GREATEST(COALESCE(gb.radius_m, 150), 300)
      )
      ORDER BY ST_Distance(
        ST_SetSRID(ST_MakePoint(gb.center_lng, gb.center_lat), 4326)::geography,
        v_geom
      ) ASC
      LIMIT 1;
    END IF;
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

  RETURN jsonb_build_object(
    'ok', true,
    'zone_id', v_zone_id,
    'sector_slug', v_sector,
    'block_id', v_block
  );
END;
$$;

-- ============================================================================
-- 5. CORREGIR match_push_audience_rpc (FIX CRÍTICO b.block_id::text + ANTI-DUPLICADO offer_id)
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
  v_offer_raw text := NULLIF(trim(p_payload->>'offer_id'), '');
  v_biz_id uuid := NULL;
  v_offer_id uuid := NULL;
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
    IF v_lat IS NULL OR v_lng IS NULL OR v_zone_id IS NULL OR v_sector IS NULL OR v_block IS NULL THEN
      SELECT
        COALESCE(v_lat, b.latitude),
        COALESCE(v_lng, b.longitude),
        COALESCE(v_zone_id, b.zone_id),
        COALESCE(v_sector, b.sector),
        COALESCE(v_block, b.block_id::text)
      INTO v_lat, v_lng, v_zone_id, v_sector, v_block
      FROM public.businesses b
      WHERE b.id = v_biz_id;
    END IF;
  END IF;

  IF v_offer_raw IS NOT NULL AND v_offer_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    v_offer_id := v_offer_raw::uuid;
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
      -- Evitar duplicar una misma oferta ya enviada al dispositivo
      AND (
        v_offer_id IS NULL
        OR (
          NOT EXISTS (
            SELECT 1 FROM public.push_dispatch_logs l
            WHERE l.device_id = ns.device_id
              AND l.offer_id = v_offer_id
              AND l.status = 'sent'
          )
          AND NOT EXISTS (
            SELECT 1 FROM public.block_offer_delivery_queue q
            WHERE q.device_id = ns.device_id
              AND q.offer_id = v_offer_id
              AND q.status IN ('sent', 'delivered_in_app')
          )
        )
      )
      AND (
        (v_biz_id IS NOT NULL AND v_biz_id::text = ANY(ns.favorite_business_ids))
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

-- ============================================================================
-- 6. MEJORAR get_nearby_block_offers_rpc (Incluye coincidencia por block_id + radio 500m)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_nearby_block_offers_rpc(
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer DEFAULT 500
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_point geography := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;
  v_radius integer := GREATEST(100, LEAST(COALESCE(p_radius_m, 500), 2000));
  v_block jsonb := NULL;
  v_block_id text := NULL;
  v_anchor jsonb := NULL;
  v_offers jsonb := '[]'::jsonb;
BEGIN
  SELECT
    jsonb_build_object(
      'id', b.id,
      'code', b.code,
      'label', b.label,
      'zone_id', b.zone_id,
      'sector_slug', gs.slug
    ),
    b.id::text
  INTO v_block, v_block_id
  FROM public.geo_blocks b
  LEFT JOIN public.geo_sectors gs ON gs.id = b.sector_id
  WHERE (
    b.bounds IS NOT NULL
    AND p_lat BETWEEN (b.bounds->>'south')::double precision AND (b.bounds->>'north')::double precision
    AND p_lng BETWEEN (b.bounds->>'west')::double precision AND (b.bounds->>'east')::double precision
  )
  OR ST_DWithin(
    ST_SetSRID(ST_MakePoint(b.center_lng, b.center_lat), 4326)::geography,
    v_point,
    GREATEST(COALESCE(b.radius_m, 150), 300)
  )
  ORDER BY ST_Distance(
    ST_SetSRID(ST_MakePoint(b.center_lng, b.center_lat), 4326)::geography,
    v_point
  ) ASC
  LIMIT 1;

  SELECT jsonb_build_object(
    'name', a.name,
    'distance_m', round(ST_Distance(ST_SetSRID(ST_MakePoint(a.longitude, a.latitude), 4326)::geography, v_point))::integer
  )
  INTO v_anchor
  FROM public.geo_anchors a
  WHERE a.latitude IS NOT NULL AND a.longitude IS NOT NULL
    AND ST_DWithin(
      ST_SetSRID(ST_MakePoint(a.longitude, a.latitude), 4326)::geography,
      v_point,
      600
    )
  ORDER BY ST_Distance(ST_SetSRID(ST_MakePoint(a.longitude, a.latitude), 4326)::geography, v_point) ASC
  LIMIT 1;

  SELECT COALESCE(jsonb_agg(row_data ORDER BY (row_data->>'distance_m')::integer ASC), '[]'::jsonb)
  INTO v_offers
  FROM (
    SELECT jsonb_build_object(
      'offer_id', o.id,
      'business_id', biz.id,
      'business_name', biz.name,
      'business_slug', biz.slug,
      'category', biz.category,
      'sector_label', biz.sector,
      'zone_id', biz.zone_id,
      'offer_title', o.title,
      'discount_label', o.badge_label,
      'valid_until', o.expires_at,
      'distance_m', CASE
        WHEN biz.latitude IS NOT NULL AND biz.longitude IS NOT NULL
          THEN round(ST_Distance(ST_SetSRID(ST_MakePoint(biz.longitude, biz.latitude), 4326)::geography, v_point))::integer
        ELSE 0
      END,
      'block_id', COALESCE(biz.block_id::text, v_block_id),
      'block_label', COALESCE(v_block->>'label', biz.landmark_reference),
      'accepts_cashea', ('cashea' = ANY(biz.payment_methods))
    ) AS row_data
    FROM public.offers o
    JOIN public.businesses biz ON biz.id = o.business_id
    WHERE o.is_active = true
      AND o.moderation_status = 'approved'
      AND o.expires_at > now()
      AND biz.status = 'active'
      AND (
        (v_block_id IS NOT NULL AND biz.block_id::text = v_block_id)
        OR (
          biz.latitude IS NOT NULL
          AND biz.longitude IS NOT NULL
          AND ST_DWithin(
            ST_SetSRID(ST_MakePoint(biz.longitude, biz.latitude), 4326)::geography,
            v_point,
            v_radius
          )
        )
      )
    LIMIT 20
  ) sub;

  RETURN jsonb_build_object(
    'block', v_block,
    'nearest_anchor', v_anchor,
    'offers', v_offers,
    'checked_at', to_char(now() AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD"T"HH24:MI:SS"-04:00"')
  );
END;
$$;

-- ============================================================================
-- 7. RPC sync_device_block_offers_rpc:
--    Registra visita a la cuadra, verifica si las ofertas activas ya fueron enviadas
--    al dispositivo y encola las no enviadas respetando reglas anti-spam.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.sync_device_block_offers_rpc(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_device_id text := trim(COALESCE(p_payload->>'device_id', ''));
  v_lat double precision := NULLIF(trim(p_payload->>'latitude'), '')::double precision;
  v_lng double precision := NULLIF(trim(p_payload->>'longitude'), '')::double precision;
  v_radius integer := GREATEST(100, LEAST(COALESCE((p_payload->>'radius_m')::integer, 500), 2000));
  v_nearby jsonb;
  v_block jsonb;
  v_offer jsonb;
  v_offer_id uuid;
  v_biz_id uuid;
  v_rule jsonb;
  v_existing_status text;
  v_already_logged boolean;
  v_newly_enqueued uuid[] := '{}'::uuid[];
  v_ready_offers jsonb := '[]'::jsonb;
  v_deferred_count integer := 0;
  v_already_sent_count integer := 0;
  v_ready_this_sync integer := 0;
BEGIN
  IF length(v_device_id) < 6 THEN
    RAISE EXCEPTION 'device_id inválido';
  END IF;
  IF v_lat IS NULL OR v_lng IS NULL THEN
    RAISE EXCEPTION 'latitude y longitude son requeridos';
  END IF;

  -- 1. Obtener cuadra, referencia y ofertas activas cercanas
  v_nearby := public.get_nearby_block_offers_rpc(v_lat, v_lng, v_radius);
  v_block := v_nearby->'block';

  -- 2. Registrar visita del usuario a la cuadra en device_visited_places
  PERFORM public.record_device_visited_place_rpc(jsonb_build_object(
    'device_id', v_device_id,
    'zone_id', v_block->>'zone_id',
    'sector_slug', v_block->>'sector_slug',
    'block_id', v_block->>'id',
    'latitude', v_lat,
    'longitude', v_lng,
    'visit_source', COALESCE(NULLIF(trim(p_payload->>'visit_source'), ''), 'radar_gps')
  ));

  -- 3. Evaluar cada oferta activa de la cuadra / cercanía
  FOR v_offer IN SELECT * FROM jsonb_array_elements(COALESCE(v_nearby->'offers', '[]'::jsonb))
  LOOP
    v_offer_id := (v_offer->>'offer_id')::uuid;
    v_biz_id := (v_offer->>'business_id')::uuid;

    SELECT status INTO v_existing_status
    FROM public.block_offer_delivery_queue
    WHERE device_id = v_device_id AND offer_id = v_offer_id;

    SELECT EXISTS (
      SELECT 1 FROM public.push_dispatch_logs
      WHERE device_id = v_device_id AND offer_id = v_offer_id AND status = 'sent'
    ) INTO v_already_logged;

    IF v_existing_status IN ('sent', 'delivered_in_app') OR v_already_logged THEN
      v_already_sent_count := v_already_sent_count + 1;
      CONTINUE;
    END IF;

    -- Evaluar reglas anti-spam vigentes (07:30-21:00 VET, máx 2/día, 6h/comercio)
    v_rule := public.evaluate_promo_delivery_rules(v_device_id, v_biz_id, now());

    -- Si ya aprobamos 1 oferta inmediata en este mismo chequeo GPS, diferir adicionales para no saturar
    IF (v_rule->>'allowed')::boolean AND v_ready_this_sync >= 1 THEN
      v_rule := jsonb_build_object(
        'allowed', false,
        'status', 'deferred_daily_cap',
        'reason', 'En cola escalonada para evitar saturar al cliente con múltiples avisos simultáneos',
        'scheduled_after', now() + interval '4 hours'
      );
    END IF;

    IF v_existing_status IS NULL THEN
      INSERT INTO public.block_offer_delivery_queue (
        device_id, offer_id, business_id, zone_id, sector_slug,
        block_id, block_label, distance_m, trigger_source,
        status, reason, scheduled_after
      )
      VALUES (
        v_device_id,
        v_offer_id,
        v_biz_id,
        COALESCE(v_offer->>'zone_id', v_block->>'zone_id'),
        COALESCE(v_offer->>'sector_label', v_block->>'sector_slug'),
        COALESCE(v_offer->>'block_id', v_block->>'id'),
        COALESCE(v_offer->>'block_label', v_block->>'label'),
        NULLIF(v_offer->>'distance_m', '')::integer,
        'gps_visit',
        v_rule->>'status',
        v_rule->>'reason',
        (v_rule->>'scheduled_after')::timestamptz
      )
      ON CONFLICT (device_id, offer_id) DO NOTHING;

      v_newly_enqueued := array_append(v_newly_enqueued, v_offer_id);
    ELSE
      -- Si estaba diferida y ya pasó el horario/regla, promover a 'queued'
      IF (v_rule->>'allowed')::boolean AND v_existing_status <> 'queued' THEN
        UPDATE public.block_offer_delivery_queue
        SET status = 'queued',
            reason = v_rule->>'reason',
            scheduled_after = now(),
            updated_at = now()
        WHERE device_id = v_device_id AND offer_id = v_offer_id;
      END IF;
    END IF;

    IF (v_rule->>'allowed')::boolean THEN
      v_ready_this_sync := v_ready_this_sync + 1;
      v_ready_offers := v_ready_offers || jsonb_build_array(v_offer);
    ELSE
      v_deferred_count := v_deferred_count + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'block', v_block,
    'nearest_anchor', v_nearby->'nearest_anchor',
    'offers', v_nearby->'offers',
    'checked_at', v_nearby->>'checked_at',
    'newly_enqueued_count', COALESCE(array_length(v_newly_enqueued, 1), 0),
    'ready_to_notify_offers', v_ready_offers,
    'deferred_count', v_deferred_count,
    'already_sent_count', v_already_sent_count
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.sync_device_block_offers_rpc(jsonb) TO anon, authenticated, service_role;

-- ============================================================================
-- 8. RPC mark_block_offer_delivered_rpc (Registra entrega in-app / local garantizada)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.mark_block_offer_delivered_rpc(
  p_device_id text,
  p_offer_id uuid,
  p_channel text DEFAULT 'delivered_in_app'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status text := CASE WHEN p_channel = 'sent' THEN 'sent' ELSE 'delivered_in_app' END;
  v_row public.block_offer_delivery_queue;
BEGIN
  UPDATE public.block_offer_delivery_queue
  SET status = v_status,
      sent_at = COALESCE(sent_at, now()),
      attempts = attempts + 1,
      reason = CASE
        WHEN v_status = 'sent' THEN 'Enviada por Web Push VAPID'
        ELSE 'Entregada al usuario dentro de la app / campanita'
      END,
      updated_at = now()
  WHERE device_id = p_device_id
    AND offer_id = p_offer_id
    AND status NOT IN ('sent', 'delivered_in_app')
  RETURNING * INTO v_row;

  IF FOUND THEN
    INSERT INTO public.push_dispatch_logs (
      device_id, business_id, offer_id, category, title, body, status
    )
    SELECT
      v_row.device_id,
      v_row.business_id,
      v_row.offer_id,
      'promo',
      COALESCE(o.badge_label || ' · ' || o.title, 'Oferta en tu cuadra'),
      COALESCE(b.name || ' — ' || o.title, 'Nueva oferta cerca de ti'),
      'sent'
    FROM public.offers o
    JOIN public.businesses b ON b.id = o.business_id
    WHERE o.id = v_row.offer_id;
  END IF;

  RETURN jsonb_build_object('ok', true, 'updated', FOUND);
END;
$$;

GRANT EXECUTE ON FUNCTION public.mark_block_offer_delivered_rpc(text, uuid, text) TO anon, authenticated, service_role;

-- ============================================================================
-- 9. RPC enqueue_block_offer_for_visitors_rpc:
--    Encola una oferta aprobada para TODOS los usuarios que han visitado su cuadra/cercanía
-- ============================================================================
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
    SELECT DISTINCT ON (dvp.device_id)
      dvp.device_id,
      COALESCE(dvp.block_id, v_offer.block_id) AS matched_block_id,
      CASE
        WHEN v_point IS NOT NULL AND dvp.geom IS NOT NULL
          THEN round(ST_Distance(dvp.geom, v_point))::integer
        ELSE NULL
      END AS dist_m
    FROM public.device_visited_places dvp
    WHERE dvp.last_visited_at >= now() - interval '30 days'
      AND (
        dvp.business_id = v_offer.business_id
        OR (v_offer.block_id IS NOT NULL AND dvp.block_id = v_offer.block_id)
        OR (v_point IS NOT NULL AND dvp.geom IS NOT NULL AND ST_DWithin(dvp.geom, v_point, v_radius))
        OR (v_offer.sector IS NOT NULL AND dvp.sector_slug = v_offer.sector)
      )
    ORDER BY dvp.device_id, dvp.last_visited_at DESC
    LIMIT 1000
  LOOP
    IF EXISTS (
      SELECT 1 FROM public.block_offer_delivery_queue q
      WHERE q.device_id = v_visitor.device_id AND q.offer_id = p_offer_id
    ) OR EXISTS (
      SELECT 1 FROM public.push_dispatch_logs l
      WHERE l.device_id = v_visitor.device_id AND l.offer_id = p_offer_id AND l.status = 'sent'
    ) THEN
      v_skipped := v_skipped + 1;
      CONTINUE;
    END IF;

    v_rule := public.evaluate_promo_delivery_rules(v_visitor.device_id, v_offer.business_id, now());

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
      v_rule->>'status',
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

GRANT EXECUTE ON FUNCTION public.enqueue_block_offer_for_visitors_rpc(uuid, integer, text) TO authenticated, service_role;

-- ============================================================================
-- 10. AMPLIAR get_push_monitoring_summary_rpc PARA VER COLA DE OFERTAS POR CUADRA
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
  v_queue_ready integer := 0;
  v_queue_deferred integer := 0;
  v_queue_sent integer := 0;
  v_campaigns jsonb := '[]'::jsonb;
  v_recent_logs jsonb := '[]'::jsonb;
  v_offer_queue jsonb := '[]'::jsonb;
  v_recent_visitors jsonb := '[]'::jsonb;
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

  SELECT
    count(*) FILTER (WHERE status = 'queued')::integer,
    count(*) FILTER (WHERE status IN ('deferred_quiet_hours', 'deferred_daily_cap', 'deferred_business_cooldown'))::integer,
    count(*) FILTER (WHERE status IN ('sent', 'delivered_in_app'))::integer
  INTO v_queue_ready, v_queue_deferred, v_queue_sent
  FROM public.block_offer_delivery_queue
  WHERE created_at >= now() - make_interval(days => v_days);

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

  SELECT COALESCE(jsonb_agg(item ORDER BY created_at DESC), '[]'::jsonb)
  INTO v_offer_queue
  FROM (
    SELECT
      q.created_at,
      jsonb_build_object(
        'id', q.id,
        'device_id', q.device_id,
        'offer_id', q.offer_id,
        'business_id', q.business_id,
        'business_name', b.name,
        'business_slug', b.slug,
        'offer_title', o.title,
        'discount_label', o.badge_label,
        'zone_id', q.zone_id,
        'sector_slug', q.sector_slug,
        'block_id', q.block_id,
        'block_label', COALESCE(q.block_label, gb.label, b.landmark_reference),
        'distance_m', q.distance_m,
        'trigger_source', q.trigger_source,
        'status', q.status,
        'reason', q.reason,
        'scheduled_after', q.scheduled_after,
        'attempts', q.attempts,
        'last_error', q.last_error,
        'sent_at', q.sent_at,
        'created_at', q.created_at,
        'has_vapid', EXISTS (
          SELECT 1 FROM public.notification_subscriptions ns
          WHERE ns.device_id = q.device_id
            AND ns.opted_in = true
            AND ns.is_active = true
            AND ns.push_endpoint IS NOT NULL
        )
      ) AS item
    FROM public.block_offer_delivery_queue q
    JOIN public.offers o ON o.id = q.offer_id
    JOIN public.businesses b ON b.id = q.business_id
    LEFT JOIN public.geo_blocks gb ON gb.id::text = q.block_id
    ORDER BY
      CASE WHEN q.status = 'queued' THEN 0 WHEN q.status LIKE 'deferred_%' THEN 1 ELSE 2 END,
      q.created_at DESC
    LIMIT 60
  ) sub;

  SELECT COALESCE(jsonb_agg(item ORDER BY last_visited_at DESC), '[]'::jsonb)
  INTO v_recent_visitors
  FROM (
    SELECT
      dvp.last_visited_at,
      jsonb_build_object(
        'id', dvp.id,
        'device_id', dvp.device_id,
        'zone_id', dvp.zone_id,
        'sector_slug', dvp.sector_slug,
        'block_id', dvp.block_id,
        'block_label', COALESCE(gb.label, dvp.sector_slug, 'Cercanía GPS'),
        'visit_source', dvp.visit_source,
        'visit_count', dvp.visit_count,
        'last_visited_at', dvp.last_visited_at,
        'has_vapid', EXISTS (
          SELECT 1 FROM public.notification_subscriptions ns
          WHERE ns.device_id = dvp.device_id
            AND ns.opted_in = true
            AND ns.is_active = true
            AND ns.push_endpoint IS NOT NULL
        )
      ) AS item
    FROM public.device_visited_places dvp
    LEFT JOIN public.geo_blocks gb ON gb.id::text = dvp.block_id
    ORDER BY dvp.last_visited_at DESC
    LIMIT 30
  ) sub;

  RETURN jsonb_build_object(
    'period_days', v_days,
    'active_vapid_subscribers', v_active_vapid,
    'merchant_vapid_subscribers', v_merchant_vapid,
    'visited_places_records', v_visited_places,
    'unique_visited_devices', v_unique_visited_devices,
    'sent_count', v_sent,
    'failed_count', v_failed,
    'expired_count', v_expired,
    'queue_ready_count', v_queue_ready,
    'queue_deferred_count', v_queue_deferred,
    'queue_sent_count', v_queue_sent,
    'campaigns', v_campaigns,
    'recent_logs', v_recent_logs,
    'offer_queue', v_offer_queue,
    'recent_visitors', v_recent_visitors
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_push_monitoring_summary_rpc(integer) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
