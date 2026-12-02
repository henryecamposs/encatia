-- Fecha y hora: 2026-12-01 18:06:30-04:00 (corregida 2026-12-01 19:22:30-04:00)
-- Migración incremental: Engagement (Estrellas 1-5, Likes, Favoritos), Leads con Device ID,
-- Datos de Propietario, Redes Sociales con Seguidores y Visibilidad Pública.
-- Compatible 100% con businesses.id UUID en PostgreSQL 17 / PostGIS (Linveo).

BEGIN;

-- 1. Columnas extendidas en businesses
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS owner_info jsonb DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS social_profiles jsonb DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS public_visibility jsonb DEFAULT '{"show_likes":true,"show_reviews":true,"show_socials":true,"show_registration_date":true}'::jsonb,
  ADD COLUMN IF NOT EXISTS likes_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS baseline_rating numeric(3,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS baseline_reviews_count integer NOT NULL DEFAULT 0;

-- 2. Ampliar business_metric_events para device_id y nuevos tipos de eventos
ALTER TABLE public.business_metric_events
  ADD COLUMN IF NOT EXISTS device_id text DEFAULT NULL;

ALTER TABLE public.business_metric_events
  DROP CONSTRAINT IF EXISTS business_metric_events_event_type_check;

ALTER TABLE public.business_metric_events
  ADD CONSTRAINT business_metric_events_event_type_check CHECK (
    event_type IN (
      'profile_view',
      'offer_view',
      'whatsapp_click',
      'chat_started',
      'coupon_reveal',
      'review_submitted',
      'business_like',
      'favorite_added',
      'claim_click'
    )
  );

-- 3. Tabla de opiniones y estrellas (1 a 5) por dispositivo
CREATE TABLE IF NOT EXISTS public.business_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  author_name text NOT NULL,
  author_phone text DEFAULT NULL,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT business_reviews_unique_device UNIQUE (business_id, device_id)
);

CREATE INDEX IF NOT EXISTS idx_business_reviews_business_id
  ON public.business_reviews(business_id, created_at DESC);

-- 4. Tabla de Me gusta únicos por dispositivo
CREATE TABLE IF NOT EXISTS public.business_likes (
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (business_id, device_id)
);

-- 5. Tabla de leads capturados por acción y metadatos del dispositivo
CREATE TABLE IF NOT EXISTS public.visitor_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text NOT NULL,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  offer_id uuid REFERENCES public.offers(id) ON DELETE SET NULL,
  action_type text NOT NULL CHECK (
    action_type IN (
      'coupon_reveal',
      'review_submitted',
      'business_like',
      'favorite_added',
      'claim_click',
      'internal_chat'
    )
  ),
  visitor_name text DEFAULT NULL,
  visitor_phone text DEFAULT NULL,
  skipped_identity boolean NOT NULL DEFAULT false,
  device_meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_visitor_leads_business_id
  ON public.visitor_leads(business_id, created_at DESC);

-- 6. Políticas RLS
ALTER TABLE public.business_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visitor_leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_business_reviews" ON public.business_reviews;
CREATE POLICY "public_read_business_reviews"
  ON public.business_reviews FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "public_upsert_business_reviews" ON public.business_reviews;
CREATE POLICY "public_upsert_business_reviews"
  ON public.business_reviews FOR INSERT
  WITH CHECK (length(trim(author_name)) >= 2 AND rating BETWEEN 1 AND 5);

DROP POLICY IF EXISTS "public_update_business_reviews" ON public.business_reviews;
CREATE POLICY "public_update_business_reviews"
  ON public.business_reviews FOR UPDATE
  USING (true)
  WITH CHECK (length(trim(author_name)) >= 2 AND rating BETWEEN 1 AND 5);

DROP POLICY IF EXISTS "public_insert_visitor_leads" ON public.visitor_leads;
CREATE POLICY "public_insert_visitor_leads"
  ON public.visitor_leads FOR INSERT
  WITH CHECK (length(trim(device_id)) >= 6);

DROP POLICY IF EXISTS "admin_read_visitor_leads" ON public.visitor_leads;
CREATE POLICY "admin_read_visitor_leads"
  ON public.visitor_leads FOR SELECT
  USING (public.is_encatia_admin());

-- 7. RPC atómico para alternar Me Gusta por dispositivo
CREATE OR REPLACE FUNCTION public.toggle_business_like_rpc(
  p_business_id uuid,
  p_device_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_exists boolean;
  v_likes integer;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM public.business_likes
    WHERE business_id = p_business_id AND device_id = p_device_id
  ) INTO v_exists;

  IF v_exists THEN
    DELETE FROM public.business_likes
    WHERE business_id = p_business_id AND device_id = p_device_id;

    UPDATE public.businesses
    SET likes_count = GREATEST(0, likes_count - 1)
    WHERE id = p_business_id
    RETURNING likes_count INTO v_likes;

    RETURN jsonb_build_object('liked', false, 'likes_count', COALESCE(v_likes, 0));
  ELSE
    INSERT INTO public.business_likes (business_id, device_id)
    VALUES (p_business_id, p_device_id)
    ON CONFLICT DO NOTHING;

    UPDATE public.businesses
    SET likes_count = likes_count + 1
    WHERE id = p_business_id
    RETURNING likes_count INTO v_likes;

    INSERT INTO public.business_metric_events (business_id, event_type, device_id)
    VALUES (p_business_id, 'business_like', p_device_id);

    RETURN jsonb_build_object('liked', true, 'likes_count', COALESCE(v_likes, 0));
  END IF;
END;
$$;

-- 8. Actualizar RPCs de métricas con p_device_id y nuevos contadores
DROP FUNCTION IF EXISTS public.record_business_metric_rpc(uuid, text, uuid);
CREATE OR REPLACE FUNCTION public.record_business_metric_rpc(
  p_business_id uuid,
  p_event_type text,
  p_offer_id uuid DEFAULT NULL,
  p_device_id text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.business_metric_events (business_id, offer_id, event_type, device_id)
  VALUES (p_business_id, p_offer_id, p_event_type, p_device_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_business_metrics_summary_rpc(
  p_business_id uuid,
  p_days integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH ev AS (
    SELECT event_type
    FROM public.business_metric_events
    WHERE business_id = p_business_id
      AND created_at >= NOW() - MAKE_INTERVAL(days => GREATEST(1, p_days))
  ),
  rev AS (
    SELECT COUNT(*)::int AS cnt, COALESCE(AVG(rating), 0)::numeric(3,1) AS avg_r
    FROM public.business_reviews
    WHERE business_id = p_business_id
  ),
  biz AS (
    SELECT COALESCE(likes_count, 0) AS likes_count,
           COALESCE(baseline_reviews_count, 0) AS base_cnt,
           COALESCE(baseline_rating, 0) AS base_rating
    FROM public.businesses
    WHERE id = p_business_id
  )
  SELECT jsonb_build_object(
    'business_id', p_business_id,
    'period_days', p_days,
    'profile_views', (SELECT COUNT(*) FROM ev WHERE event_type = 'profile_view'),
    'offer_views', (SELECT COUNT(*) FROM ev WHERE event_type = 'offer_view'),
    'whatsapp_clicks', (SELECT COUNT(*) FROM ev WHERE event_type = 'whatsapp_click'),
    'chats_started', (SELECT COUNT(*) FROM ev WHERE event_type = 'chat_started'),
    'coupon_leads', (SELECT COUNT(*) FROM ev WHERE event_type = 'coupon_reveal'),
    'favorites_count', (SELECT COUNT(*) FROM ev WHERE event_type = 'favorite_added'),
    'likes_count', COALESCE((SELECT likes_count FROM biz), 0),
    'reviews_count', COALESCE((SELECT cnt FROM rev), 0) + COALESCE((SELECT base_cnt FROM biz), 0),
    'average_rating', CASE
      WHEN COALESCE((SELECT cnt FROM rev), 0) + COALESCE((SELECT base_cnt FROM biz), 0) = 0 THEN 0
      ELSE ROUND(
        (
          COALESCE((SELECT cnt * avg_r FROM rev), 0) +
          COALESCE((SELECT base_cnt * base_rating FROM biz), 0)
        ) / NULLIF(COALESCE((SELECT cnt FROM rev), 0) + COALESCE((SELECT base_cnt FROM biz), 0), 0),
        1
      )
    END
  );
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
