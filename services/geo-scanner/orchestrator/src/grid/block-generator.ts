// Fecha y hora: 2026-12-01 10:02:45-04:00 (America/Caracas)
export interface BoundsBox {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface GeneratedBlockNode {
  code: string;
  label: string;
  center_lat: number;
  center_lng: number;
  radius_m: number;
  bounds: BoundsBox;
}

/**
 * Divide el polígono/bounding-box de un sector en nodos de cuadrícula cada ~200m (150m-250m)
 * para evitar el tope de ~60-120 resultados de Google Maps / Google Places.
 */
export function generateGridBlocksFromBounds(
  sectorSlug: string,
  bounds: BoundsBox,
  stepMeters = 200,
): GeneratedBlockNode[] {
  const safeStep = Math.max(120, Math.min(400, stepMeters));
  const midLatRad = (((bounds.north + bounds.south) / 2) * Math.PI) / 180;
  const latStep = safeStep / 110_574;
  const lngStep = safeStep / (111_320 * Math.max(0.25, Math.cos(midLatRad)));
  const prefix = sectorSlug
    .split('-')
    .map((p) => p[0]?.toUpperCase() ?? 'B')
    .join('')
    .slice(0, 3);

  const nodes: GeneratedBlockNode[] = [];
  let row = 1;
  for (let lat = bounds.south + latStep / 2; lat <= bounds.north; lat += latStep) {
    let col = 1;
    for (let lng = bounds.west + lngStep / 2; lng <= bounds.east; lng += lngStep) {
      const code = `${prefix}-R${String(row).padStart(2, '0')}-C${String(col).padStart(2, '0')}`;
      nodes.push({
        code,
        label: `Cuadra ${code} (${sectorSlug})`,
        center_lat: Number(lat.toFixed(6)),
        center_lng: Number(lng.toFixed(6)),
        radius_m: safeStep,
        bounds: {
          north: Number((lat + latStep / 2).toFixed(6)),
          south: Number((lat - latStep / 2).toFixed(6)),
          east: Number((lng + lngStep / 2).toFixed(6)),
          west: Number((lng - lngStep / 2).toFixed(6)),
        },
      });
      col += 1;
    }
    row += 1;
  }

  return nodes;
}
