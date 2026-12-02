-- Fecha y hora: 2026-12-01 19:03:00-04:00
-- Puntos de referencia escritos + pin en mapa para sectores y cuadras (geo_anchors.block_id + tipo LANDMARK)

BEGIN;

ALTER TABLE public.geo_anchors
  ADD COLUMN IF NOT EXISTS block_id TEXT REFERENCES public.geo_blocks(id) ON DELETE CASCADE;

ALTER TABLE public.geo_anchors DROP CONSTRAINT IF EXISTS geo_anchors_anchor_type_check;
ALTER TABLE public.geo_anchors
  ADD CONSTRAINT geo_anchors_anchor_type_check
  CHECK (anchor_type IN ('BANK', 'RETAIL_CHAIN', 'METRO', 'PLAZA', 'MALL', 'LANDMARK'));

CREATE INDEX IF NOT EXISTS idx_geo_anchors_block ON public.geo_anchors (block_id);

NOTIFY pgrst, 'reload schema';

COMMIT;
