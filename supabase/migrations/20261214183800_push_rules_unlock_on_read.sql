-- Fecha y hora: 2026-12-14 18:38:00-04:00 (America/Caracas)
-- Spec 22 (Ampliación): Reglas de desbloqueo al leer notificaciones vistas.
-- 1) Si el cliente ya vio las notificaciones enviadas de un comercio (o las 2 del día / tope global),
--    se desbloquea inmediatamente el envío de la siguiente oferta pendiente en cola.
-- 2) Si aún tiene notificaciones enviadas sin ver (status IN ('sent', 'received')),
--    las nuevas ofertas quedan en cola diferidas hasta que las vea o venza la ventana.

BEGIN;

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
  v_global_unread integer := 0;
  v_biz_today integer := 0;
  v_biz_unread integer := 0;
  v_last_biz_unread_sent timestamptz := NULL;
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
        'reason', format('En cola hasta las %02s:%02s VET (horario nocturno)',
          v_cfg.quiet_end_hour, v_cfg.quiet_end_minute),
        'scheduled_after', v_next_window
      );
    END IF;
  END IF;

  -- 2. Tope global diario por dispositivo: solo frena si el cliente aún tiene notificaciones sin ver hoy
  SELECT
    count(*)::integer,
    count(*) FILTER (WHERE status IN ('sent', 'received'))::integer
  INTO v_global_today, v_global_unread
  FROM public.push_delivery_queue
  WHERE canonical_device_id = p_device_id
    AND status IN ('sent', 'received', 'read')
    AND sent_at >= v_day_start_utc
    AND source NOT IN ('device_manual', 'resend');

  IF v_global_today >= v_cfg.max_daily_global_per_device AND v_global_unread > 0 THEN
    v_next_window := ((date_trunc('day', v_local_ts) + interval '1 day'
      + make_interval(hours => v_cfg.quiet_end_hour, mins => v_cfg.quiet_end_minute))
      AT TIME ZONE 'America/Caracas');
    RETURN jsonb_build_object(
      'allowed', false,
      'status', 'deferred_daily_cap',
      'reason', format('En cola: esperando que el cliente vea sus %s oferta(s) pendientes del día', v_global_unread),
      'scheduled_after', v_next_window
    );
  END IF;

  -- 3. Regla por local comercial: máx. 2/día y cooldown 4h mientras no las haya visto.
  --    Apenas el cliente ve las notificaciones enviadas de ese comercio (v_biz_unread = 0),
  --    se desbloquea automáticamente la siguiente oferta pendiente.
  IF p_business_id IS NOT NULL THEN
    SELECT
      count(*)::integer,
      count(*) FILTER (WHERE status IN ('sent', 'received'))::integer,
      max(sent_at) FILTER (WHERE status IN ('sent', 'received'))
    INTO v_biz_today, v_biz_unread, v_last_biz_unread_sent
    FROM public.push_delivery_queue
    WHERE canonical_device_id = p_device_id
      AND business_id = p_business_id
      AND status IN ('sent', 'received', 'read')
      AND sent_at >= v_day_start_utc
      AND source NOT IN ('device_manual', 'resend');

    IF v_biz_today >= v_cfg.max_daily_per_business AND v_biz_unread > 0 THEN
      v_next_window := ((date_trunc('day', v_local_ts) + interval '1 day'
        + make_interval(hours => v_cfg.quiet_end_hour, mins => v_cfg.quiet_end_minute))
        AT TIME ZONE 'America/Caracas');
      RETURN jsonb_build_object(
        'allowed', false,
        'status', 'deferred_business_cap',
        'reason', format('En cola: esperando que el cliente vea las %s ofertas enviadas de este local', v_cfg.max_daily_per_business),
        'scheduled_after', v_next_window
      );
    END IF;

    IF v_biz_unread > 0
       AND v_last_biz_unread_sent IS NOT NULL
       AND v_last_biz_unread_sent > p_now - make_interval(hours => v_cfg.business_cooldown_hours) THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'status', 'deferred_business_cooldown',
        'reason', format('En cola: esperando que el cliente vea la oferta anterior de este local (o %sh)', v_cfg.business_cooldown_hours),
        'scheduled_after', v_last_biz_unread_sent + make_interval(hours => v_cfg.business_cooldown_hours)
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

NOTIFY pgrst, 'reload schema';

COMMIT;
