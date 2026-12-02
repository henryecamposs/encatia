-- Fecha y hora: 2026-12-02 11:18:00-04:00 (America/Caracas)
-- RPC administrativo para limpiar prospectos crudos (raw_businesses no migrados) y reiniciar búsqueda por sector o zona

BEGIN;

CREATE OR REPLACE FUNCTION public.clear_raw_prospects_rpc(
  p_zone_id TEXT DEFAULT NULL,
  p_sector_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted_raw INT := 0;
  v_deleted_jobs INT := 0;
BEGIN
  IF COALESCE(auth.role(), '') NOT IN ('authenticated', 'service_role') THEN
    RAISE EXCEPTION 'No autorizado para limpiar prospectos';
  END IF;

  IF p_sector_id IS NOT NULL AND btrim(p_sector_id) <> '' AND p_sector_id <> 'all' THEN
    DELETE FROM public.raw_businesses
    WHERE sector_id = p_sector_id
      AND status <> 'MIGRATED';
    GET DIAGNOSTICS v_deleted_raw = ROW_COUNT;

    DELETE FROM public.scan_jobs
    WHERE sector_id = p_sector_id;
    GET DIAGNOSTICS v_deleted_jobs = ROW_COUNT;
  ELSIF p_zone_id IS NOT NULL AND btrim(p_zone_id) <> '' AND p_zone_id <> 'all' THEN
    DELETE FROM public.raw_businesses
    WHERE zone_id = p_zone_id
      AND status <> 'MIGRATED';
    GET DIAGNOSTICS v_deleted_raw = ROW_COUNT;

    DELETE FROM public.scan_jobs
    WHERE zone_id = p_zone_id;
    GET DIAGNOSTICS v_deleted_jobs = ROW_COUNT;
  ELSE
    DELETE FROM public.raw_businesses
    WHERE status <> 'MIGRATED';
    GET DIAGNOSTICS v_deleted_raw = ROW_COUNT;

    DELETE FROM public.scan_jobs;
    GET DIAGNOSTICS v_deleted_jobs = ROW_COUNT;
  END IF;

  RETURN jsonb_build_object(
    'deleted_raw', v_deleted_raw,
    'deleted_jobs', v_deleted_jobs
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.clear_raw_prospects_rpc(TEXT, TEXT) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
