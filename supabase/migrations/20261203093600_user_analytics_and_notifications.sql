-- Fecha y hora: 2026-12-03 09:36:00-04:00 (America/Caracas)
-- Migración: Estructura integral de analíticas de operaciones del usuario (locales vistos, filtros usados,
-- búsquedas, compartidos, favorito del sitio) y suscripción a notificaciones por dispositivo.

BEGIN;

-- 1. Tabla maestra de eventos y operaciones analíticas del usuario
CREATE TABLE IF NOT EXISTS public.user_activity_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text NOT NULL,
  session_id text NOT NULL,
  user_role text NOT NULL DEFAULT 'visitor',
  event_type text NOT NULL CHECK (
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
      'notifications_dismissed'
    )
  ),
  state_id text DEFAULT NULL,
  zone_id text DEFAULT NULL,
  sector_slug text DEFAULT NULL,
  business_id uuid DEFAULT NULL REFERENCES public.businesses(id) ON DELETE SET NULL,
  offer_id uuid DEFAULT NULL REFERENCES public.offers(id) ON DELETE SET NULL,
  anchor_id text DEFAULT NULL,
  search_query text DEFAULT NULL,
  filters_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_activity_events_created_at
  ON public.user_activity_events(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_activity_events_zone_type
  ON public.user_activity_events(zone_id, event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_activity_events_business_id
  ON public.user_activity_events(business_id, created_at DESC)
  WHERE business_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_user_activity_events_device_id
  ON public.user_activity_events(device_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_activity_events_filters_gin
  ON public.user_activity_events USING GIN (filters_snapshot);

-- 2. Tabla de preferencias / suscripción de notificaciones del sitio por dispositivo
CREATE TABLE IF NOT EXISTS public.notification_subscriptions (
  device_id text PRIMARY KEY,
  opted_in boolean NOT NULL DEFAULT false,
  permission_state text NOT NULL DEFAULT 'default' CHECK (
    permission_state IN ('default', 'granted', 'denied', 'unsupported')
  ),
  preferred_zone_id text DEFAULT NULL,
  device_meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notification_subscriptions_zone_opted
  ON public.notification_subscriptions(preferred_zone_id, opted_in);

-- 3. Políticas RLS
ALTER TABLE public.user_activity_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_insert_user_activity_events" ON public.user_activity_events;
CREATE POLICY "public_insert_user_activity_events"
  ON public.user_activity_events FOR INSERT
  WITH CHECK (length(trim(device_id)) >= 6);

DROP POLICY IF EXISTS "admin_read_user_activity_events" ON public.user_activity_events;
CREATE POLICY "admin_read_user_activity_events"
  ON public.user_activity_events FOR SELECT
  USING (public.is_encatia_admin());

DROP POLICY IF EXISTS "admin_read_notification_subscriptions" ON public.notification_subscriptions;
CREATE POLICY "admin_read_notification_subscriptions"
  ON public.notification_subscriptions FOR SELECT
  USING (public.is_encatia_admin());

-- 4. RPC atómico para inserción en lote de operaciones analíticas (tolerante a IDs no-UUID o borrados)
CREATE OR REPLACE FUNCTION public.log_user_activity_batch_rpc(p_events jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item jsonb;
  v_inserted integer := 0;
  v_device_id text;
  v_session_id text;
  v_event_type text;
  v_biz_raw text;
  v_offer_raw text;
  v_biz_id uuid;
  v_offer_id uuid;
BEGIN
  IF p_events IS NULL OR jsonb_typeof(p_events) <> 'array' THEN
    RETURN jsonb_build_object('inserted', 0);
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_events)
  LOOP
    v_device_id := trim(COALESCE(v_item->>'device_id', ''));
    v_session_id := COALESCE(NULLIF(trim(v_item->>'session_id'), ''), 'ses_default');
    v_event_type := trim(COALESCE(v_item->>'event_type', ''));

    IF length(v_device_id) < 6 OR v_event_type = '' THEN
      CONTINUE;
    END IF;

    v_biz_id := NULL;
    v_biz_raw := NULLIF(trim(COALESCE(v_item->>'business_id', '')), '');
    IF v_biz_raw IS NOT NULL AND v_biz_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      SELECT id INTO v_biz_id FROM public.businesses WHERE id = v_biz_raw::uuid;
    END IF;

    v_offer_id := NULL;
    v_offer_raw := NULLIF(trim(COALESCE(v_item->>'offer_id', '')), '');
    IF v_offer_raw IS NOT NULL AND v_offer_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      SELECT id INTO v_offer_id FROM public.offers WHERE id = v_offer_raw::uuid;
    END IF;

    BEGIN
      INSERT INTO public.user_activity_events (
        device_id,
        session_id,
        user_role,
        event_type,
        state_id,
        zone_id,
        sector_slug,
        business_id,
        offer_id,
        anchor_id,
        search_query,
        filters_snapshot,
        metadata,
        created_at
      ) VALUES (
        v_device_id,
        v_session_id,
        COALESCE(NULLIF(trim(v_item->>'user_role'), ''), 'visitor'),
        v_event_type,
        NULLIF(trim(v_item->>'state_id'), ''),
        NULLIF(trim(v_item->>'zone_id'), ''),
        NULLIF(trim(v_item->>'sector_slug'), ''),
        v_biz_id,
        v_offer_id,
        NULLIF(trim(v_item->>'anchor_id'), ''),
        NULLIF(trim(v_item->>'search_query'), ''),
        COALESCE(v_item->'filters_snapshot', '{}'::jsonb),
        COALESCE(v_item->'metadata', '{}'::jsonb),
        COALESCE(NULLIF(trim(v_item->>'created_at'), '')::timestamptz, now())
      );
      v_inserted := v_inserted + 1;
    EXCEPTION WHEN OTHERS THEN
      -- Ignorar evento individual malformado sin abortar el lote
      CONTINUE;
    END;
  END LOOP;

  RETURN jsonb_build_object('inserted', v_inserted);
END;
$$;

-- 5. RPC para guardar preferencia de notificaciones del sitio por dispositivo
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
  v_meta jsonb := COALESCE(p_payload->'device_meta', '{}'::jsonb);
  v_row public.notification_subscriptions;
BEGIN
  IF length(v_device_id) < 6 THEN
    RAISE EXCEPTION 'device_id inválido';
  END IF;

  IF v_perm NOT IN ('default', 'granted', 'denied', 'unsupported') THEN
    v_perm := 'default';
  END IF;

  INSERT INTO public.notification_subscriptions (
    device_id,
    opted_in,
    permission_state,
    preferred_zone_id,
    device_meta,
    updated_at
  ) VALUES (
    v_device_id,
    v_opted_in,
    v_perm,
    v_zone,
    v_meta,
    now()
  )
  ON CONFLICT (device_id) DO UPDATE SET
    opted_in = EXCLUDED.opted_in,
    permission_state = EXCLUDED.permission_state,
    preferred_zone_id = COALESCE(EXCLUDED.preferred_zone_id, public.notification_subscriptions.preferred_zone_id),
    device_meta = EXCLUDED.device_meta,
    updated_at = now()
  RETURNING * INTO v_row;

  RETURN to_jsonb(v_row);
END;
$$;

-- 6. RPC de resumen analítico (locales más vistos, filtros más usados, búsquedas y notificaciones)
CREATE OR REPLACE FUNCTION public.get_user_analytics_summary_rpc(
  p_zone_id text DEFAULT NULL,
  p_days integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_since timestamptz := now() - make_interval(days => GREATEST(1, COALESCE(p_days, 30)));
  v_total_events bigint;
  v_unique_devices bigint;
  v_site_favorites bigint;
  v_site_shares bigint;
  v_notif_opted_in bigint;
  v_top_businesses jsonb;
  v_top_filters jsonb;
  v_top_searches jsonb;
BEGIN
  SELECT
    COUNT(*),
    COUNT(DISTINCT device_id),
    COUNT(*) FILTER (WHERE event_type = 'site_favorited' AND COALESCE((metadata->>'favorited')::boolean, true) = true),
    COUNT(*) FILTER (WHERE event_type = 'site_shared')
  INTO v_total_events, v_unique_devices, v_site_favorites, v_site_shares
  FROM public.user_activity_events
  WHERE created_at >= v_since
    AND (p_zone_id IS NULL OR zone_id = p_zone_id);

  SELECT COUNT(*)
  INTO v_notif_opted_in
  FROM public.notification_subscriptions
  WHERE opted_in = true
    AND (p_zone_id IS NULL OR preferred_zone_id = p_zone_id);

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_top_businesses
  FROM (
    SELECT
      COALESCE(e.business_id::text, e.metadata->>'business_slug', 'desconocido') AS business_key,
      COALESCE(b.name, e.metadata->>'business_name', 'Comercio') AS business_name,
      COUNT(*)::int AS views_count
    FROM public.user_activity_events e
    LEFT JOIN public.businesses b ON b.id = e.business_id
    WHERE e.event_type = 'business_viewed'
      AND e.created_at >= v_since
      AND (p_zone_id IS NULL OR e.zone_id = p_zone_id)
    GROUP BY 1, 2
    ORDER BY views_count DESC
    LIMIT 10
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_top_filters
  FROM (
    SELECT
      COALESCE(metadata->>'filter_key', 'general') AS filter_key,
      COALESCE(metadata->>'filter_value', 'all') AS filter_value,
      COUNT(*)::int AS uses_count
    FROM public.user_activity_events
    WHERE event_type = 'filter_applied'
      AND created_at >= v_since
      AND (p_zone_id IS NULL OR zone_id = p_zone_id)
    GROUP BY 1, 2
    ORDER BY uses_count DESC
    LIMIT 12
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_top_searches
  FROM (
    SELECT
      lower(trim(search_query)) AS query,
      COUNT(*)::int AS searches_count
    FROM public.user_activity_events
    WHERE event_type = 'search_performed'
      AND search_query IS NOT NULL
      AND length(trim(search_query)) >= 2
      AND created_at >= v_since
      AND (p_zone_id IS NULL OR zone_id = p_zone_id)
    GROUP BY 1
    ORDER BY searches_count DESC
    LIMIT 10
  ) t;

  RETURN jsonb_build_object(
    'period_days', GREATEST(1, COALESCE(p_days, 30)),
    'total_events', COALESCE(v_total_events, 0),
    'unique_devices', COALESCE(v_unique_devices, 0),
    'site_favorites', COALESCE(v_site_favorites, 0),
    'site_shares', COALESCE(v_site_shares, 0),
    'notifications_opted_in', COALESCE(v_notif_opted_in, 0),
    'top_businesses', v_top_businesses,
    'top_filters', v_top_filters,
    'top_searches', v_top_searches
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.log_user_activity_batch_rpc(jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.upsert_notification_subscription_rpc(jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_user_analytics_summary_rpc(text, integer) TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;

