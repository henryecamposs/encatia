-- Fecha y hora: 2026-12-19 10:50:00-04:00 (America/Caracas)
-- KPIs detallados de búsquedas de usuarios sobre user_activity_events

CREATE INDEX IF NOT EXISTS idx_user_activity_search_created
  ON public.user_activity_events (event_type, created_at DESC)
  WHERE event_type = 'search_performed';

CREATE OR REPLACE FUNCTION public.get_search_kpis_rpc(
  p_zone_id text DEFAULT NULL,
  p_days integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days integer := GREATEST(1, COALESCE(p_days, 30));
  v_since timestamptz := now() - make_interval(days => v_days);
  v_total_searches bigint := 0;
  v_unique_searchers bigint := 0;
  v_zero_result_searches bigint := 0;
  v_avg_results numeric := 0;
  v_top_queries jsonb := '[]'::jsonb;
  v_zero_result_queries jsonb := '[]'::jsonb;
  v_daily_trend jsonb := '[]'::jsonb;
BEGIN
  WITH base AS (
    SELECT
      lower(trim(search_query)) AS q,
      device_id,
      created_at,
      COALESCE(
        NULLIF(metadata->>'results_total', '')::int,
        COALESCE(NULLIF(metadata->>'businesses_found', '')::int, 0) +
        COALESCE(NULLIF(metadata->>'offers_found', '')::int, 0),
        0
      ) AS results_total
    FROM public.user_activity_events
    WHERE event_type = 'search_performed'
      AND search_query IS NOT NULL
      AND length(trim(search_query)) >= 2
      AND created_at >= v_since
      AND (p_zone_id IS NULL OR zone_id = p_zone_id)
  )
  SELECT
    COUNT(*),
    COUNT(DISTINCT device_id),
    COUNT(*) FILTER (WHERE results_total = 0),
    COALESCE(ROUND(AVG(results_total)::numeric, 1), 0)
  INTO v_total_searches, v_unique_searchers, v_zero_result_searches, v_avg_results
  FROM base;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_top_queries
  FROM (
    SELECT
      lower(trim(search_query)) AS query,
      COUNT(*)::int AS searches_count,
      COUNT(DISTINCT device_id)::int AS unique_devices,
      COALESCE(ROUND(AVG(
        COALESCE(
          NULLIF(metadata->>'results_total', '')::int,
          COALESCE(NULLIF(metadata->>'businesses_found', '')::int, 0) +
          COALESCE(NULLIF(metadata->>'offers_found', '')::int, 0),
          0
        )
      )::numeric, 1), 0) AS avg_results,
      COUNT(*) FILTER (
        WHERE COALESCE(
          NULLIF(metadata->>'results_total', '')::int,
          COALESCE(NULLIF(metadata->>'businesses_found', '')::int, 0) +
          COALESCE(NULLIF(metadata->>'offers_found', '')::int, 0),
          0
        ) = 0
      )::int AS zero_results_count,
      MAX(created_at) AS last_searched_at
    FROM public.user_activity_events
    WHERE event_type = 'search_performed'
      AND search_query IS NOT NULL
      AND length(trim(search_query)) >= 2
      AND created_at >= v_since
      AND (p_zone_id IS NULL OR zone_id = p_zone_id)
    GROUP BY 1
    ORDER BY searches_count DESC, last_searched_at DESC
    LIMIT 25
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_zero_result_queries
  FROM (
    SELECT
      lower(trim(search_query)) AS query,
      COUNT(*)::int AS searches_count,
      MAX(created_at) AS last_searched_at
    FROM public.user_activity_events
    WHERE event_type = 'search_performed'
      AND search_query IS NOT NULL
      AND length(trim(search_query)) >= 2
      AND created_at >= v_since
      AND (p_zone_id IS NULL OR zone_id = p_zone_id)
      AND COALESCE(
        NULLIF(metadata->>'results_total', '')::int,
        COALESCE(NULLIF(metadata->>'businesses_found', '')::int, 0) +
        COALESCE(NULLIF(metadata->>'offers_found', '')::int, 0),
        0
      ) = 0
    GROUP BY 1
    ORDER BY searches_count DESC, last_searched_at DESC
    LIMIT 15
  ) t;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_daily_trend
  FROM (
    SELECT
      to_char(created_at AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD') AS day,
      COUNT(*)::int AS searches_count,
      COUNT(*) FILTER (
        WHERE COALESCE(
          NULLIF(metadata->>'results_total', '')::int,
          COALESCE(NULLIF(metadata->>'businesses_found', '')::int, 0) +
          COALESCE(NULLIF(metadata->>'offers_found', '')::int, 0),
          0
        ) = 0
      )::int AS zero_results_count
    FROM public.user_activity_events
    WHERE event_type = 'search_performed'
      AND search_query IS NOT NULL
      AND length(trim(search_query)) >= 2
      AND created_at >= now() - interval '14 days'
      AND (p_zone_id IS NULL OR zone_id = p_zone_id)
    GROUP BY 1
    ORDER BY 1 ASC
  ) t;

  RETURN jsonb_build_object(
    'period_days', v_days,
    'total_searches', COALESCE(v_total_searches, 0),
    'unique_searchers', COALESCE(v_unique_searchers, 0),
    'zero_result_searches', COALESCE(v_zero_result_searches, 0),
    'zero_result_rate', CASE WHEN v_total_searches > 0 THEN ROUND((v_zero_result_searches::numeric * 100.0) / v_total_searches, 1) ELSE 0 END,
    'avg_results_per_search', COALESCE(v_avg_results, 0),
    'top_queries', v_top_queries,
    'zero_result_queries', v_zero_result_queries,
    'daily_trend', v_daily_trend
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_search_kpis_rpc(text, integer) TO anon, authenticated, service_role;
