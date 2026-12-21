-- Fecha y hora: 2026-12-20 21:52:00-04:00 (America/Caracas)
-- Función RPC para obtener analíticas consolidadas del Dashboard Administrativo

CREATE OR REPLACE FUNCTION public.get_admin_dashboard_analytics()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_businesses_total bigint := 0;
  v_businesses_verified bigint := 0;
  v_businesses_vip bigint := 0;
  v_businesses_paused bigint := 0;
  v_businesses_aipos bigint := 0;
  v_total_likes bigint := 0;
  v_zones_total bigint := 0;
  v_sectors_total bigint := 0;
  v_blocks_total bigint := 0;
  v_offers_active bigint := 0;
  v_internal_messages_total bigint := 0;
  v_whatsapp_sent_total bigint := 0;
  v_aipos_leads_total bigint := 0;
  v_recent_businesses jsonb := '[]'::jsonb;
BEGIN
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE is_verified = true),
    COUNT(*) FILTER (WHERE plan = 'vip'),
    COUNT(*) FILTER (WHERE status = 'paused'),
    COUNT(*) FILTER (WHERE has_aipos_express = true),
    COALESCE(SUM(COALESCE(likes_count, 0)), 0)
  INTO
    v_businesses_total,
    v_businesses_verified,
    v_businesses_vip,
    v_businesses_paused,
    v_businesses_aipos,
    v_total_likes
  FROM public.businesses;

  SELECT COUNT(*) INTO v_zones_total FROM public.zones;
  SELECT COUNT(*) INTO v_sectors_total FROM public.geo_sectors;
  SELECT COUNT(*) INTO v_blocks_total FROM public.geo_blocks;
  SELECT COUNT(*) INTO v_offers_active FROM public.offers WHERE is_active = true AND moderation_status = 'approved';
  SELECT COUNT(*) INTO v_internal_messages_total FROM public.chat_messages;
  SELECT COUNT(*) INTO v_whatsapp_sent_total FROM public.messaging_dispatch_logs WHERE status = 'sent';
  SELECT COUNT(*) INTO v_aipos_leads_total FROM public.aipos_leads;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'name', r.name,
        'slug', r.slug,
        'sector', r.sector,
        'plan', r.plan,
        'status', r.status,
        'is_verified', r.is_verified,
        'created_at', r.created_at
      )
    ),
    '[]'::jsonb
  )
  INTO v_recent_businesses
  FROM (
    SELECT id, name, slug, sector, plan, status, is_verified, created_at
    FROM public.businesses
    ORDER BY created_at DESC
    LIMIT 8
  ) r;

  RETURN jsonb_build_object(
    'businesses_total', v_businesses_total,
    'businesses_verified', v_businesses_verified,
    'businesses_vip', v_businesses_vip,
    'businesses_paused', v_businesses_paused,
    'businesses_aipos', v_businesses_aipos,
    'total_likes', v_total_likes,
    'zones_total', v_zones_total,
    'sectors_total', v_sectors_total,
    'blocks_total', v_blocks_total,
    'offers_active', v_offers_active,
    'internal_messages_total', v_internal_messages_total,
    'whatsapp_sent_total', v_whatsapp_sent_total,
    'aipos_leads_total', v_aipos_leads_total,
    'recent_businesses', v_recent_businesses
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_analytics() TO authenticated;
