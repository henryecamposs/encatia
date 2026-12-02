-- Fecha y hora: 2026-12-02 12:45:00-04:00
-- Migración: Convertir todos los bloques de búsqueda (geo_blocks) a cuadrados exactos de 100m x 100m
-- sin solapamiento y auto-nombrar los bloques genéricos según cualquier referencia (geo_anchors)
-- ubicada dentro de su área cuadrada.

BEGIN;

-- 1. Estandarizar todos los bloques a cuadrados exactos de 100m x 100m (±50m desde el centro)
UPDATE public.geo_blocks
SET
  radius_m = 100,
  bounds = jsonb_build_object(
    'north', ROUND((center_lat + (50.0 / 110574.0))::numeric, 6),
    'south', ROUND((center_lat - (50.0 / 110574.0))::numeric, 6),
    'east',  ROUND((center_lng + (50.0 / (111320.0 * GREATEST(0.25, COS(RADIANS(center_lat))))))::numeric, 6),
    'west',  ROUND((center_lng - (50.0 / (111320.0 * GREATEST(0.25, COS(RADIANS(center_lat))))))::numeric, 6)
  )
WHERE center_lat IS NOT NULL
  AND center_lng IS NOT NULL;

-- 2. Auto-nombrar bloques genéricos o vacíos usando el primer punto de referencia (geo_anchor)
--    que se encuentre dentro de las coordenadas de su cuadrado 100m x 100m.
WITH matched_anchor AS (
  SELECT DISTINCT ON (b.id)
    b.id AS block_id,
    b.code AS block_code,
    a.name AS anchor_name
  FROM public.geo_blocks b
  JOIN public.geo_anchors a
    ON a.is_active = true
   AND a.latitude BETWEEN (b.bounds->>'south')::double precision AND (b.bounds->>'north')::double precision
   AND a.longitude BETWEEN (b.bounds->>'west')::double precision AND (b.bounds->>'east')::double precision
  ORDER BY
    b.id,
    (CASE WHEN a.anchor_type = 'LANDMARK' THEN 0 ELSE 1 END),
    (CASE WHEN COALESCE(a.is_popular, false) THEN 0 ELSE 1 END),
    a.created_at ASC
)
UPDATE public.geo_blocks b
SET label = b.code || ' · ' || m.anchor_name
FROM matched_anchor m
WHERE b.id = m.block_id
  AND (
    b.label IS NULL
    OR btrim(b.label) = ''
    OR b.label LIKE 'Cuadra %'
    OR b.label LIKE 'Punto%'
    OR b.label LIKE 'Bloque %'
  );

NOTIFY pgrst, 'reload schema';

COMMIT;
