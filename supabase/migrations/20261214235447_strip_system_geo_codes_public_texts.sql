-- Fecha y hora: 2026-12-14 23:54:47-04:00 (America/Caracas)
-- Migración: Elimina códigos internos del sistema de textos públicos en anclas, cuadras, comercios, prospectos y colas push.
-- NOTA: Preserva intacta la columna interna geo_blocks.code para trazabilidad del escáner admin.

BEGIN;

-- Helper temporal idempotente para limpiar códigos tipo (GN-C01), [PB-C01], "PS-M04 · " y "Cuadra EC-R14-C03 · "
CREATE OR REPLACE FUNCTION public._tmp_strip_system_geo_codes(raw_text TEXT)
RETURNS TEXT
LANGUAGE SQL
IMMUTABLE
AS $$
  SELECT CASE
    WHEN raw_text IS NULL THEN NULL
    ELSE NULLIF(
      BTRIM(
        REGEXP_REPLACE(
          REGEXP_REPLACE(
            REGEXP_REPLACE(
              REGEXP_REPLACE(
                raw_text,
                '\s*\([A-Z]{1,6}(-[A-Z0-9]+)+\)',
                '',
                'g'
              ),
              '\s*\[[A-Z]{1,6}(-[A-Z0-9]+)+\]',
              '',
              'g'
            ),
            '(^|[·•]\s*)(Cuadra\s+)?[A-Z]{1,6}(-[A-Z0-9]+)+\s*[·•:-]\s*',
            '\1',
            'g'
          ),
          '\s{2,}',
          ' ',
          'g'
        )
      ),
      ''
    )
  END;
$$;

-- 1. Puntos de referencia (geo_anchors.name)
UPDATE public.geo_anchors
SET name = COALESCE(public._tmp_strip_system_geo_codes(name), name)
WHERE name IS NOT NULL
  AND name ~ '(\([A-Z]{1,6}(-[A-Z0-9]+)+\)|\[[A-Z]{1,6}(-[A-Z0-9]+)+\]|(^|[·•]\s*)(Cuadra\s+)?[A-Z]{1,6}(-[A-Z0-9]+)+\s*[·•:-])';

-- 2. Etiquetas de cuadra (geo_blocks.label) — se conserva geo_blocks.code
UPDATE public.geo_blocks
SET label = COALESCE(public._tmp_strip_system_geo_codes(label), label)
WHERE label IS NOT NULL
  AND label ~ '(\([A-Z]{1,6}(-[A-Z0-9]+)+\)|\[[A-Z]{1,6}(-[A-Z0-9]+)+\]|(^|[·•]\s*)(Cuadra\s+)?[A-Z]{1,6}(-[A-Z0-9]+)+\s*[·•:-])';

-- 3. Comercios publicados (businesses.landmark_reference y metadata.location.nearest_anchors)
UPDATE public.businesses
SET landmark_reference = COALESCE(public._tmp_strip_system_geo_codes(landmark_reference), landmark_reference)
WHERE landmark_reference IS NOT NULL
  AND landmark_reference ~ '(\([A-Z]{1,6}(-[A-Z0-9]+)+\)|\[[A-Z]{1,6}(-[A-Z0-9]+)+\]|(^|[·•]\s*)(Cuadra\s+)?[A-Z]{1,6}(-[A-Z0-9]+)+\s*[·•:-])';

-- Limpiar también los nombres guardados dentro de metadata.location.nearest_anchors si existen
UPDATE public.businesses b
SET metadata = jsonb_set(
  b.metadata,
  '{location,nearest_anchors}',
  COALESCE(
    (
      SELECT jsonb_agg(
        jsonb_set(
          elem,
          '{name}',
          to_jsonb(COALESCE(public._tmp_strip_system_geo_codes(elem->>'name'), elem->>'name'))
        )
      )
      FROM jsonb_array_elements(b.metadata->'location'->'nearest_anchors') AS elem
    ),
    '[]'::jsonb
  ),
  true
)
WHERE b.metadata ? 'location'
  AND jsonb_typeof(b.metadata->'location'->'nearest_anchors') = 'array'
  AND b.metadata->'location'->>'nearest_anchors' ~ '(\([A-Z]{1,6}(-[A-Z0-9]+)+\)|\[[A-Z]{1,6}(-[A-Z0-9]+)+\])';

-- 4. Prospectos en escáner (raw_businesses.landmark_reference)
UPDATE public.raw_businesses
SET landmark_reference = COALESCE(public._tmp_strip_system_geo_codes(landmark_reference), landmark_reference)
WHERE landmark_reference IS NOT NULL
  AND landmark_reference ~ '(\([A-Z]{1,6}(-[A-Z0-9]+)+\)|\[[A-Z]{1,6}(-[A-Z0-9]+)+\]|(^|[·•]\s*)(Cuadra\s+)?[A-Z]{1,6}(-[A-Z0-9]+)+\s*[·•:-])';

-- 5. Colas e historial push públicos (block_label)
UPDATE public.push_delivery_queue
SET block_label = COALESCE(public._tmp_strip_system_geo_codes(block_label), block_label)
WHERE block_label IS NOT NULL
  AND block_label ~ '(\([A-Z]{1,6}(-[A-Z0-9]+)+\)|\[[A-Z]{1,6}(-[A-Z0-9]+)+\]|(^|[·•]\s*)(Cuadra\s+)?[A-Z]{1,6}(-[A-Z0-9]+)+\s*[·•:-])';

UPDATE public.device_notifications
SET block_label = COALESCE(public._tmp_strip_system_geo_codes(block_label), block_label)
WHERE block_label IS NOT NULL
  AND block_label ~ '(\([A-Z]{1,6}(-[A-Z0-9]+)+\)|\[[A-Z]{1,6}(-[A-Z0-9]+)+\]|(^|[·•]\s*)(Cuadra\s+)?[A-Z]{1,6}(-[A-Z0-9]+)+\s*[·•:-])';

DROP FUNCTION IF EXISTS public._tmp_strip_system_geo_codes(TEXT);

COMMIT;

NOTIFY pgrst, 'reload schema';
