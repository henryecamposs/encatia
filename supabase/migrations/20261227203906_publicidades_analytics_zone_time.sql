-- Fecha y hora: 2026-12-27 20:39:06-04:00 (America/Caracas)
-- Analíticas de Publicidades: tiempo total mostrado (`total_view_seconds`),
-- impresiones, clics y desglose por zona/sección.

BEGIN;

ALTER TABLE public.publicidades
  ADD COLUMN IF NOT EXISTS total_view_seconds integer NOT NULL DEFAULT 0 CHECK (total_view_seconds >= 0);

CREATE TABLE IF NOT EXISTS public.publicidad_analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ad_id text NOT NULL,
  zone_id text NOT NULL DEFAULT 'all',
  section text NOT NULL DEFAULT 'extra_2col',
  event_type text NOT NULL CHECK (event_type IN ('impression', 'click', 'view_time')),
  view_seconds integer NOT NULL DEFAULT 0 CHECK (view_seconds >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_publicidad_analytics_ad_zone
  ON public.publicidad_analytics_events (zone_id, created_at DESC, ad_id);

ALTER TABLE public.publicidad_analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS publicidad_analytics_public_insert ON public.publicidad_analytics_events;
CREATE POLICY publicidad_analytics_public_insert ON public.publicidad_analytics_events
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS publicidad_analytics_admin_read ON public.publicidad_analytics_events;
CREATE POLICY publicidad_analytics_admin_read ON public.publicidad_analytics_events
  FOR SELECT
  USING (public.is_encatia_admin());

CREATE OR REPLACE FUNCTION public.record_publicidad_event_v2_rpc(
  p_ad_id text,
  p_event text,
  p_zone_id text DEFAULT 'all',
  p_section text DEFAULT 'extra_2col',
  p_view_seconds integer DEFAULT 0
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sec integer := GREATEST(0, LEAST(300, COALESCE(p_view_seconds, 0)));
  v_zone text := COALESCE(NULLIF(TRIM(p_zone_id), ''), 'all');
  v_sec_key text := COALESCE(NULLIF(TRIM(p_section), ''), 'extra_2col');
BEGIN
  IF p_event = 'impression' THEN
    UPDATE public.publicidades
    SET impressions_count = impressions_count + 1,
        updated_at = now()
    WHERE id = p_ad_id;
  ELSIF p_event = 'click' THEN
    UPDATE public.publicidades
    SET clicks_count = clicks_count + 1,
        updated_at = now()
    WHERE id = p_ad_id;
  ELSIF p_event = 'view_time' AND v_sec > 0 THEN
    UPDATE public.publicidades
    SET total_view_seconds = total_view_seconds + v_sec,
        updated_at = now()
    WHERE id = p_ad_id;
  END IF;

  IF p_event IN ('impression', 'click', 'view_time') THEN
    INSERT INTO public.publicidad_analytics_events (
      ad_id, zone_id, section, event_type, view_seconds
    ) VALUES (
      p_ad_id,
      v_zone,
      v_sec_key,
      p_event,
      CASE WHEN p_event = 'view_time' THEN v_sec ELSE 0 END
    );
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_publicidad_event_v2_rpc(text, text, text, text, integer) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
