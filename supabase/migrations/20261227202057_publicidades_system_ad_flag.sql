-- Fecha y hora: 2026-12-27 20:20:57-04:00 (America/Caracas)
-- Spec 33 (Ampliación): Campo is_system_ad para cola de publicidades del sistema.

BEGIN;

ALTER TABLE public.publicidades
  ADD COLUMN IF NOT EXISTS is_system_ad boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_publicidades_system_ad
  ON public.publicidades (is_active, is_system_ad, zone_id, priority_weight ASC);

NOTIFY pgrst, 'reload schema';

COMMIT;
