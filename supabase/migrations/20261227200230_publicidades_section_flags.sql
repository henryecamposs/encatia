-- Fecha y hora: 2026-12-27 20:02:30-04:00 (America/Caracas)
-- Spec 33: Banderas de sección para publicidades (Banner Hero, Extra 2 Columnas, Verificados)
-- e índice de prioridad ascendente (menor número = mayor prioridad).

BEGIN;

ALTER TABLE public.publicidades
  ADD COLUMN IF NOT EXISTS show_in_hero_banner boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS show_in_extra_2col boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS show_in_verified boolean NOT NULL DEFAULT false;

-- Backfill seguro para campañas existentes
UPDATE public.publicidades
SET
  show_in_hero_banner = (placement IN ('hero', 'both')),
  show_in_extra_2col = (col_span = 2 AND placement IN ('inline', 'both'))
WHERE show_in_hero_banner = false
  AND show_in_extra_2col = false;

CREATE INDEX IF NOT EXISTS idx_publicidades_priority_asc
  ON public.publicidades (is_active, zone_id, priority_weight ASC, created_at DESC);

NOTIFY pgrst, 'reload schema';

COMMIT;
