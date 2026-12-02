-- Fecha y hora: 2026-12-02 09:05:00-04:00 (America/Caracas)
-- Migración: Cambiar todos los bloques a 100m a la redonda y registrar coordenadas/historial en scan_jobs

BEGIN;

-- 1. Actualizar todos los bloques existentes y el default de geo_blocks a 100m
UPDATE public.geo_blocks
SET radius_m = 100;

ALTER TABLE public.geo_blocks
  ALTER COLUMN radius_m SET DEFAULT 100;

-- 2. Registrar coordenadas exactas, radio y bandera de regeneración en scan_jobs
ALTER TABLE public.scan_jobs
  ADD COLUMN IF NOT EXISTS center_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS center_lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS radius_m INTEGER NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS force_rescan BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_scan_jobs_sector_engine_status
  ON public.scan_jobs (sector_id, engine, status, created_at DESC);

NOTIFY pgrst, 'reload schema';

COMMIT;
