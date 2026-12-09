// Fecha y hora: 2026-12-06 10:17:40-04:00 (America/Caracas)
/**
 * Utilidades puras de límites espaciales y parámetros GOSOM.
 * Todas las búsquedas (cuadra, sector o zona) se rigen exclusivamente por coordenadas centrales
 * y radio solicitado + 50m adicionales, sin rubros cerrados ni texto de sector/zona.
 */

export const SCAN_EXTRA_RADIUS_METERS = 50;

export const GENERIC_DISCOVERY_KEYWORDS = [
  'comercio',
  'tienda',
  'tiendas',
  'empresa',
  'empresas',
  'negocio',
  'local',
  'locales',
  'establecimientos',
  'servicio',
  'servicios',
  'centro comercial',
] as const;

export interface GosomSearchLimits {
  requestedRadiusMeters: number;
  effectiveRadiusMeters: number;
  zoom: number;
  depth: number;
  maxTimeSeconds: number;
}

export interface BoundsBoxLike {
  north: number;
  south: number;
  east: number;
  west: number;
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6_371_000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function hasValidCoordinates(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    !(lat === 0 && lng === 0) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function computeEffectiveRadiusMeters(
  requestedRadiusMeters: number,
  extraMeters = SCAN_EXTRA_RADIUS_METERS,
): number {
  const safeBase =
    Number.isFinite(requestedRadiusMeters) && requestedRadiusMeters > 0
      ? requestedRadiusMeters
      : 100;
  const safeExtra = Number.isFinite(extraMeters) && extraMeters > 0 ? extraMeters : 0;
  return Math.round(safeBase + safeExtra);
}

export function computeBoundsRadiusMeters(
  bounds: BoundsBoxLike | undefined | null,
  centerLat: number,
  centerLng: number,
  fallbackMeters = 400,
): number {
  if (
    !bounds ||
    !Number.isFinite(bounds.north) ||
    !Number.isFinite(bounds.south) ||
    !Number.isFinite(bounds.east) ||
    !Number.isFinite(bounds.west)
  ) {
    return fallbackMeters;
  }
  const corners: Array<[number, number]> = [
    [bounds.north, bounds.west],
    [bounds.north, bounds.east],
    [bounds.south, bounds.west],
    [bounds.south, bounds.east],
  ];
  const maxDist = Math.max(
    ...corners.map(([lat, lng]) => haversineMeters(centerLat, centerLng, lat, lng)),
  );
  return Math.max(50, Math.ceil(maxDist));
}

export function computeGosomLimits(requestedRadiusMeters: number): GosomSearchLimits {
  const safeRequested =
    Number.isFinite(requestedRadiusMeters) && requestedRadiusMeters > 0
      ? Math.round(requestedRadiusMeters)
      : 100;
  const effectiveRadiusMeters = computeEffectiveRadiusMeters(safeRequested);

  let zoom = 19;
  let depth = 5;
  let maxTimeSeconds = 180;

  if (effectiveRadiusMeters <= 250) {
    zoom = 19;
    depth = 5;
    maxTimeSeconds = 180;
  } else if (effectiveRadiusMeters <= 450) {
    zoom = 18;
    depth = 5;
    maxTimeSeconds = 210;
  } else if (effectiveRadiusMeters <= 900) {
    zoom = 17;
    depth = 5;
    maxTimeSeconds = 240;
  } else if (effectiveRadiusMeters <= 1800) {
    zoom = 16;
    depth = 6;
    maxTimeSeconds = 300;
  } else {
    zoom = 15;
    depth = 6;
    maxTimeSeconds = 300;
  }

  return {
    requestedRadiusMeters: safeRequested,
    effectiveRadiusMeters,
    zoom,
    depth,
    maxTimeSeconds,
  };
}

export interface SpatialPlaceLike {
  latitude: number;
  longitude: number;
  has_valid_coordinates?: boolean;
  distance_from_center_m?: number;
}

export function filterPlacesWithinRadius<T extends SpatialPlaceLike>(
  places: T[],
  centerLat: number,
  centerLng: number,
  maxRadiusMeters: number,
): Array<T & { distance_from_center_m: number }> {
  const result: Array<T & { distance_from_center_m: number }> = [];
  for (const place of places) {
    if (place.has_valid_coordinates === false) continue;
    if (!hasValidCoordinates(place.latitude, place.longitude)) continue;
    const distance = haversineMeters(centerLat, centerLng, place.latitude, place.longitude);
    if (distance <= maxRadiusMeters) {
      result.push({
        ...place,
        distance_from_center_m: Math.round(distance),
      });
    }
  }
  result.sort((a, b) => a.distance_from_center_m - b.distance_from_center_m);
  return result;
}

export function buildRubroSearchKeywords(
  categories?: string[],
  extraTags?: string[],
): string[] {
  const cleanCats = (categories ?? []).map((c) => c.trim()).filter(Boolean);
  const cleanTags = (extraTags ?? []).map((t) => t.trim()).filter(Boolean);
  const combined: string[] = [];
  const seen = new Set<string>();

  const pushTerm = (term: string) => {
    const key = term.toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    combined.push(term);
  };

  for (const cat of cleanCats) pushTerm(cat);
  for (const tag of cleanTags) pushTerm(tag);

  if (cleanCats.length > 0 && cleanTags.length > 0) {
    for (const cat of cleanCats.slice(0, 3)) {
      for (const tag of cleanTags.slice(0, 3)) {
        pushTerm(`${cat} ${tag}`);
      }
    }
  }

  return combined.slice(0, 15);
}
