# Especificación SDD 07 — Bloques Cuadrados Exactos `100m × 100m` y Auto-Nombrado por Referencia Interna

> **Fecha y hora:** `2026-12-02 12:42:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Consensuada vía:** `/grill-me`  
> **Estado:** Aprobada

## 1. Reglas de Negocio
1. **Geometría Única `100m × 100m`:** Todo bloque (`geo_blocks`) representa un cuadrado exacto de `100m` de lado (`±50m` en latitud y longitud compensada por `cos(lat)` desde `center_lat, center_lng`), sin solapamiento entre celdas vecinas de la cuadrícula.
2. **Visualización en Leaflet (`GeoTreeSelector.tsx`):** Se reemplazan los `<Circle>` superpuestos por `<Rectangle bounds={[[south, west], [north, east]]} />` usando los `bounds` exactos de cada bloque.
3. **Auto-Nombrado por Entidad o Referencia Interna:** Al generar o crear un bloque de `100m × 100m`, si existe un punto de referencia (`geo_anchors`) o entidad dentro de sus `bounds` (`south <= lat <= north && west <= lng <= east`), el bloque adopta automáticamente ese nombre (priorizando hitos sobre etiquetas genéricas).
4. **Asignación de Escaneo:** El escáner guarda todos los resultados devueltos bajo el bloque consultado (sin descartar locales cercanos al borde).
