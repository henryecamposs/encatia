-- Fecha y hora: 2026-12-06 12:12:00-04:00 (America/Caracas)
-- Migración Spec 16: Web Push VAPID, Radar GPS de Cuadra, Modo QR de Fachada,
-- Billetera de Cupones y Panel Comerciante Pro.

BEGIN;

-- ============================================================================
-- 1. AMPLIACIÓN DE notification_subscriptions Y BITÁCORA push_dispatch_logs
-- ============================================================================
ALTER TABLE public.notification_subscriptions
  ADD COLUMN IF NOT EXISTS push_endpoint text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS push_p256dh text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS push_auth text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS preferred_sector_slug text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS favorite_business_ids text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS subscriber_role text NOT NULL DEFAULT 'visitor',
  ADD COLUMN IF NOT EXISTS merchant_business_id uuid DEFAULT NULL REFERENCES public.businesses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'notification_subscriptions_role_chk'
  ) THEN
    ALTER TABLE public.notification_subscriptions
      ADD CONSTRAINT notification_subscriptions_role_chk
      CHECK (subscriber_role IN ('visitor', 'merchant'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_notification_subscriptions_active_push
  ON public.notification_subscriptions(is_active, opted_in, preferred_zone_id)
  WHERE push_endpoint IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_notification_subscriptions_merchant
  ON public.notification_subscriptions(merchant_business_id)
  WHERE merchant_business_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.push_dispatch_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text NOT NULL,
  business_id uuid DEFAULT NULL REFERENCES public.businesses(id) ON DELETE SET NULL,
  offer_id uuid DEFAULT NULL REFERENCES public.offers(id) ON DELETE SET NULL,
  category text NOT NULL DEFAULT 'promo',
  title text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'failed', 'expired')),
  sent_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_dispatch_logs_device_day
  ON public.push_dispatch_logs(device_id, sent_at DESC);

ALTER TABLE public.push_dispatch_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_read_push_dispatch_logs" ON public.push_dispatch_logs;
CREATE POLICY "admin_read_push_dispatch_logs"
  ON public.push_dispatch_logs FOR SELECT
  USING (public.is_encatia_admin());

-- Actualizar upsert_notification_subscription_rpc preservando compatibilidad
CREATE OR REPLACE FUNCTION public.upsert_notification_subscription_rpc(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_device_id text := trim(COALESCE(p_payload->>'device_id', ''));
  v_opted_in boolean := COALESCE((p_payload->>'opted_in')::boolean, false);
  v_perm text := COALESCE(NULLIF(trim(p_payload->>'permission_state'), ''), 'default');
  v_zone text := NULLIF(trim(p_payload->>'preferred_zone_id'), '');
  v_sector text := NULLIF(trim(p_payload->>'preferred_sector_slug'), '');
  v_meta jsonb := COALESCE(p_payload->'device_meta', '{}'::jsonb);
  v_endpoint text := NULLIF(trim(p_payload->>'push_endpoint'), '');
  v_p256dh text := NULLIF(trim(p_payload->>'push_p256dh'), '');
  v_auth text := NULLIF(trim(p_payload->>'push_auth'), '');
  v_role text := COALESCE(NULLIF(trim(p_payload->>'subscriber_role'), ''), 'visitor');
  v_merchant_raw text := NULLIF(trim(p_payload->>'merchant_business_id'), '');
  v_merchant_id uuid := NULL;
  v_favs text[] := '{}'::text[];
  v_row public.notification_subscriptions;
BEGIN
  IF length(v_device_id) < 6 THEN
    RAISE EXCEPTION 'device_id inválido';
  END IF;

  IF v_perm NOT IN ('default', 'granted', 'denied', 'unsupported') THEN
    v_perm := 'default';
  END IF;

  IF v_role NOT IN ('visitor', 'merchant') THEN
    v_role := 'visitor';
  END IF;

  IF v_merchant_raw IS NOT NULL AND v_merchant_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    v_merchant_id := v_merchant_raw::uuid;
  END IF;

  IF jsonb_typeof(p_payload->'favorite_business_ids') = 'array' THEN
    SELECT COALESCE(array_agg(val), '{}'::text[])
    INTO v_favs
    FROM jsonb_array_elements_text(p_payload->'favorite_business_ids') AS val;
  END IF;

  INSERT INTO public.notification_subscriptions (
    device_id, opted_in, permission_state, preferred_zone_id, preferred_sector_slug,
    favorite_business_ids, subscriber_role, merchant_business_id,
    push_endpoint, push_p256dh, push_auth, device_meta, is_active, updated_at
  )
  VALUES (
    v_device_id, v_opted_in, v_perm, v_zone, v_sector,
    v_favs, v_role, v_merchant_id,
    v_endpoint, v_p256dh, v_auth, v_meta, true, now()
  )
  ON CONFLICT (device_id) DO UPDATE SET
    opted_in = EXCLUDED.opted_in,
    permission_state = EXCLUDED.permission_state,
    preferred_zone_id = COALESCE(EXCLUDED.preferred_zone_id, notification_subscriptions.preferred_zone_id),
    preferred_sector_slug = COALESCE(EXCLUDED.preferred_sector_slug, notification_subscriptions.preferred_sector_slug),
    favorite_business_ids = CASE
      WHEN p_payload ? 'favorite_business_ids' THEN EXCLUDED.favorite_business_ids
      ELSE notification_subscriptions.favorite_business_ids
    END,
    subscriber_role = CASE
      WHEN p_payload ? 'subscriber_role' THEN EXCLUDED.subscriber_role
      ELSE notification_subscriptions.subscriber_role
    END,
    merchant_business_id = COALESCE(EXCLUDED.merchant_business_id, notification_subscriptions.merchant_business_id),
    push_endpoint = COALESCE(EXCLUDED.push_endpoint, notification_subscriptions.push_endpoint),
    push_p256dh = COALESCE(EXCLUDED.push_p256dh, notification_subscriptions.push_p256dh),
    push_auth = COALESCE(EXCLUDED.push_auth, notification_subscriptions.push_auth),
    device_meta = EXCLUDED.device_meta,
    is_active = true,
    updated_at = now()
  RETURNING * INTO v_row;

  RETURN to_jsonb(v_row);
END;
$$;

GRANT EXECUTE ON FUNCTION public.upsert_notification_subscription_rpc(jsonb) TO anon, authenticated, service_role;

-- ============================================================================
-- 2. RESEÑAS CON RESPUESTA DE PROPIETARIO Y MÉTRICAS CON ORIGEN DE TRÁFICO
-- ============================================================================
ALTER TABLE public.business_reviews
  ADD COLUMN IF NOT EXISTS merchant_reply text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS merchant_replied_at timestamptz DEFAULT NULL;

ALTER TABLE public.business_metric_events
  ADD COLUMN IF NOT EXISTS traffic_source text NOT NULL DEFAULT 'direct';

CREATE INDEX IF NOT EXISTS idx_business_metric_events_source
  ON public.business_metric_events(business_id, traffic_source, created_at DESC);

-- Ampliar CHECK de event_type en user_activity_events
ALTER TABLE public.user_activity_events
  DROP CONSTRAINT IF EXISTS user_activity_events_event_type_check;

ALTER TABLE public.user_activity_events
  ADD CONSTRAINT user_activity_events_event_type_check CHECK (
    event_type IN (
      'page_view',
      'zone_selected',
      'business_viewed',
      'offer_viewed',
      'coupon_revealed',
      'filter_applied',
      'filter_cleared',
      'search_performed',
      'site_shared',
      'site_favorited',
      'publication_shared',
      'business_liked',
      'business_favorited',
      'offer_favorited',
      'whatsapp_clicked',
      'chat_started',
      'review_submitted',
      'notifications_enabled',
      'notifications_dismissed',
      'radar_block_entered',
      'coupon_saved_wallet',
      'qr_fachada_scanned'
    )
  );

-- Sobrecarga / reemplazo de record_business_metric_rpc aceptando p_traffic_source
DROP FUNCTION IF EXISTS public.record_business_metric_rpc(uuid, text, uuid, text);
CREATE OR REPLACE FUNCTION public.record_business_metric_rpc(
  p_business_id uuid,
  p_event_type text,
  p_offer_id uuid DEFAULT NULL,
  p_device_id text DEFAULT NULL,
  p_traffic_source text DEFAULT 'direct'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_source text := COALESCE(NULLIF(trim(p_traffic_source), ''), 'direct');
BEGIN
  IF v_source NOT IN ('qr_fachada', 'google_seo', 'radar_gps', 'internal_search', 'social_share', 'direct') THEN
    v_source := 'direct';
  END IF;

  INSERT INTO public.business_metric_events (business_id, offer_id, event_type, device_id, traffic_source)
  VALUES (p_business_id, p_offer_id, p_event_type, p_device_id, v_source);
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_business_metric_rpc(uuid, text, uuid, text, text) TO anon, authenticated, service_role;

-- ============================================================================
-- 3. RPC RADAR GPS DE CUADRA (PostGIS ST_Contains + ST_DWithin)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_nearby_block_offers_rpc(
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer DEFAULT 250
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_point geography := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;
  v_geom geometry := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326);
  v_radius integer := GREATEST(50, LEAST(COALESCE(p_radius_m, 250), 1500));
  v_block jsonb := NULL;
  v_anchor jsonb := NULL;
  v_offers jsonb := '[]'::jsonb;
BEGIN
  -- 1. Cuadra exacta (ST_Contains sobre bounds o cercanía al centro)
  SELECT jsonb_build_object(
    'id', b.id,
    'code', b.code,
    'label', b.label
  )
  INTO v_block
  FROM public.geo_blocks b
  WHERE (
    b.bounds IS NOT NULL
    AND p_lat BETWEEN (b.bounds->>'south')::double precision AND (b.bounds->>'north')::double precision
    AND p_lng BETWEEN (b.bounds->>'west')::double precision AND (b.bounds->>'east')::double precision
  )
  OR ST_DWithin(
    ST_SetSRID(ST_MakePoint(b.center_lng, b.center_lat), 4326)::geography,
    v_point,
    GREATEST(COALESCE(b.radius_m, 100), 100)
  )
  ORDER BY ST_Distance(
    ST_SetSRID(ST_MakePoint(b.center_lng, b.center_lat), 4326)::geography,
    v_point
  ) ASC
  LIMIT 1;

  -- 2. Punto de referencia más cercano (< 500m)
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
      500
    )
  ORDER BY ST_Distance(ST_SetSRID(ST_MakePoint(a.longitude, a.latitude), 4326)::geography, v_point) ASC
  LIMIT 1;

  -- 3. Ofertas vigentes dentro del radio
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
      'offer_title', o.title,
      'discount_label', o.badge_label,
      'valid_until', o.expires_at,
      'distance_m', round(ST_Distance(ST_SetSRID(ST_MakePoint(biz.longitude, biz.latitude), 4326)::geography, v_point))::integer,
      'block_id', biz.block_id,
      'block_label', COALESCE(v_block->>'label', biz.landmark_reference),
      'accepts_cashea', ('cashea' = ANY(biz.payment_methods))
    ) AS row_data
    FROM public.offers o
    JOIN public.businesses biz ON biz.id = o.business_id
    WHERE o.is_active = true
      AND o.moderation_status = 'approved'
      AND o.expires_at > now()
      AND biz.status = 'active'
      AND biz.latitude IS NOT NULL
      AND biz.longitude IS NOT NULL
      AND ST_DWithin(
        ST_SetSRID(ST_MakePoint(biz.longitude, biz.latitude), 4326)::geography,
        v_point,
        v_radius
      )
    LIMIT 15
  ) sub;

  RETURN jsonb_build_object(
    'block', v_block,
    'nearest_anchor', v_anchor,
    'offers', v_offers,
    'checked_at', to_char(now() AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD"T"HH24:MI:SS"-04:00"')
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_nearby_block_offers_rpc(double precision, double precision, integer) TO anon, authenticated, service_role;

-- ============================================================================
-- 4. RPCs PANEL COMERCIANTE PRO (Responder Reseña, Renovar Oferta, Origen y Recomendaciones)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.reply_business_review_by_pin_rpc(
  p_business_id uuid,
  p_phone text,
  p_pin text,
  p_review_id uuid,
  p_reply text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_valid boolean := false;
  v_clean text := left(trim(COALESCE(p_reply, '')), 400);
  v_row public.business_reviews;
BEGIN
  IF length(v_clean) < 2 THEN
    RAISE EXCEPTION 'La respuesta debe tener al menos 2 caracteres';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.businesses
    WHERE id = p_business_id
      AND whatsapp_phone = p_phone
      AND merchant_pin = p_pin
  ) INTO v_valid;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Credenciales de comerciante inválidas';
  END IF;

  UPDATE public.business_reviews
  SET merchant_reply = v_clean,
      merchant_replied_at = now()
  WHERE id = p_review_id
    AND business_id = p_business_id
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Reseña no encontrada para este comercio';
  END IF;

  RETURN to_jsonb(v_row);
END;
$$;

GRANT EXECUTE ON FUNCTION public.reply_business_review_by_pin_rpc(uuid, text, text, uuid, text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.extend_merchant_offer_by_pin_rpc(
  p_business_id uuid,
  p_phone text,
  p_pin text,
  p_offer_id uuid,
  p_days integer DEFAULT 7
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_valid boolean := false;
  v_days integer := GREATEST(1, LEAST(COALESCE(p_days, 7), 30));
  v_row public.offers;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.businesses
    WHERE id = p_business_id
      AND whatsapp_phone = p_phone
      AND merchant_pin = p_pin
  ) INTO v_valid;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Credenciales de comerciante inválidas';
  END IF;

  UPDATE public.offers
  SET expires_at = GREATEST(expires_at, now()) + make_interval(days => v_days),
      is_active = true
  WHERE id = p_offer_id
    AND business_id = p_business_id
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Oferta no encontrada para este comercio';
  END IF;

  RETURN to_jsonb(v_row);
END;
$$;

GRANT EXECUTE ON FUNCTION public.extend_merchant_offer_by_pin_rpc(uuid, text, text, uuid, integer) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_merchant_traffic_breakdown_rpc(
  p_business_id uuid,
  p_days integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days integer := GREATEST(1, LEAST(COALESCE(p_days, 30), 90));
  v_result jsonb;
BEGIN
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'source', src.traffic_source,
    'count', src.total
  ) ORDER BY src.total DESC), '[]'::jsonb)
  INTO v_result
  FROM (
    SELECT traffic_source, count(*)::integer AS total
    FROM public.business_metric_events
    WHERE business_id = p_business_id
      AND event_type = 'profile_view'
      AND created_at >= now() - make_interval(days => v_days)
    GROUP BY traffic_source
  ) src;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_merchant_traffic_breakdown_rpc(uuid, integer) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_merchant_recommendations_rpc(
  p_business_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_biz public.businesses;
  v_recs jsonb := '[]'::jsonb;
  v_top_query text;
  v_top_query_count integer := 0;
  v_peak_day text;
  v_peak_count integer := 0;
  v_expiring_offer record;
  v_active_offers_count integer := 0;
BEGIN
  SELECT * INTO v_biz FROM public.businesses WHERE id = p_business_id;
  IF v_biz.id IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  -- Contar ofertas activas vigentes
  SELECT count(*)::integer INTO v_active_offers_count
  FROM public.offers
  WHERE business_id = p_business_id
    AND is_active = true
    AND expires_at > now();

  -- 1. Oferta por vencer en < 24h
  SELECT id, title, expires_at INTO v_expiring_offer
  FROM public.offers
  WHERE business_id = p_business_id
    AND is_active = true
    AND expires_at > now()
    AND expires_at <= now() + interval '24 hours'
  ORDER BY expires_at ASC
  LIMIT 1;

  IF v_expiring_offer.id IS NOT NULL THEN
    v_recs := v_recs || jsonb_build_array(jsonb_build_object(
      'id', 'rec-expiring-' || v_expiring_offer.id::text,
      'kind', 'offer_expiring',
      'title', 'Tu oferta está por vencer',
      'description', 'La promoción "' || v_expiring_offer.title || '" vence en menos de 24 horas. Renuévala en 1 clic para mantener tu visibilidad.',
      'metric_badge', 'Vence < 24h',
      'suggested_offer_title', v_expiring_offer.title
    ));
  ELSIF v_active_offers_count = 0 THEN
    v_recs := v_recs || jsonb_build_array(jsonb_build_object(
      'id', 'rec-no-active-offer',
      'kind', 'inactivity_nudge',
      'title', 'Activa una oferta caliente hoy',
      'description', 'No tienes ofertas activas en este momento. Los comercios con al menos 1 oferta vigente reciben hasta 3x más clics a WhatsApp.',
      'metric_badge', '0 ofertas activas',
      'suggested_offer_title', 'Promo Especial Hoy en ' || v_biz.name
    ));
  END IF;

  -- 2. Demanda real en su zona (búsquedas últimos 14 días)
  SELECT lower(trim(search_query)), count(*)::integer
  INTO v_top_query, v_top_query_count
  FROM public.user_activity_events
  WHERE event_type = 'search_performed'
    AND search_query IS NOT NULL
    AND length(trim(search_query)) >= 3
    AND (v_biz.zone_id IS NULL OR zone_id = v_biz.zone_id)
    AND created_at >= now() - interval '14 days'
  GROUP BY lower(trim(search_query))
  ORDER BY count(*) DESC
  LIMIT 1;

  IF v_top_query IS NOT NULL AND v_top_query_count >= 2 THEN
    v_recs := v_recs || jsonb_build_array(jsonb_build_object(
      'id', 'rec-demand-query',
      'kind', 'demand_gap',
      'title', 'Tendencia de búsqueda en tu zona',
      'description', 'Vecinos de tu zona buscaron "' || v_top_query || '" ' || v_top_query_count::text || ' veces en los últimos 14 días. Crea una oferta o etiqueta relacionada.',
      'metric_badge', v_top_query_count::text || ' búsquedas',
      'suggested_offer_title', 'Especial ' || initcap(v_top_query),
      'suggested_tag', v_top_query
    ));
  END IF;

  -- 3. Día pico de actividad en la zona (hora Caracas)
  SELECT to_char(created_at AT TIME ZONE 'America/Caracas', 'TMDay'), count(*)::integer
  INTO v_peak_day, v_peak_count
  FROM public.user_activity_events
  WHERE (v_biz.zone_id IS NULL OR zone_id = v_biz.zone_id)
    AND created_at >= now() - interval '30 days'
  GROUP BY 1
  ORDER BY count(*) DESC
  LIMIT 1;

  IF v_peak_day IS NOT NULL AND v_peak_count >= 3 THEN
    v_recs := v_recs || jsonb_build_array(jsonb_build_object(
      'id', 'rec-peak-window',
      'kind', 'peak_window',
      'title', 'Mejor día para publicar ofertas',
      'description', 'El pico de tráfico en tu zona se concentra alrededor de ' || trim(v_peak_day) || ' (' || v_peak_count::text || ' interacciones). Programa tu oferta flash antes de ese día.',
      'metric_badge', trim(v_peak_day)
    ));
  END IF;

  RETURN v_recs;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_merchant_recommendations_rpc(uuid) TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
