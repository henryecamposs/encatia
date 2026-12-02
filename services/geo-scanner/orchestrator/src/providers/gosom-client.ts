// Fecha y hora: 2026-12-01 10:02:45-04:00 (America/Caracas)
import { SCANNER_CONFIG } from '../config.js';

export interface ScrapedGbpPlace {
  place_id: string | null;
  cid?: string;
  name: string;
  category: string;
  phone_raw?: string;
  website?: string;
  email?: string;
  google_maps_url?: string;
  is_gbp_claimed?: boolean;
  opening_hours_raw?: Record<string, unknown>;
  photos_urls?: string[];
  address_raw: string;
  latitude: number;
  longitude: number;
  rating?: number;
  reviews_count: number;
}

/**
 * Cliente REST para gosom/google-maps-scraper capturando atributos completos de Google Business Profile.
 */
export async function fetchBlockViaGosom(params: {
  lat: number;
  lng: number;
  radiusMeters: number;
  categories: string[];
  jobLabel: string;
}): Promise<ScrapedGbpPlace[]> {
  const res = await fetch(`${SCANNER_CONFIG.gosomApiUrl}/api/v1/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: params.jobLabel,
      keywords: params.categories,
      lang: 'es',
      lat: String(params.lat),
      lon: String(params.lng),
      zoom: 17,
      radius: params.radiusMeters,
      depth: 1,
      email: true,
      fast_mode: false,
    }),
  });

  if (!res.ok) {
    throw new Error(`gosom HTTP ${res.status}`);
  }

  const created = (await res.json()) as { id?: string; results?: Record<string, unknown>[] };
  const rows = Array.isArray(created.results) ? created.results : [];

  return rows.map((r) => ({
    place_id: typeof r.place_id === 'string' ? r.place_id : null,
    cid: typeof r.cid === 'string' ? r.cid : undefined,
    name: String(r.title || r.name || 'Comercio Local'),
    category: String(r.category || 'comercio-general'),
    phone_raw: typeof r.phone === 'string' ? r.phone : undefined,
    website: typeof r.web_site === 'string' ? r.web_site : undefined,
    email: Array.isArray(r.emails) && typeof r.emails[0] === 'string' ? r.emails[0] : undefined,
    google_maps_url: typeof r.link === 'string' ? r.link : undefined,
    is_gbp_claimed: typeof r.unclaimed_listing === 'boolean' ? !r.unclaimed_listing : undefined,
    opening_hours_raw:
      r.open_hours && typeof r.open_hours === 'object'
        ? (r.open_hours as Record<string, unknown>)
        : {},
    photos_urls: Array.isArray(r.images)
      ? r.images.slice(0, 3).map((img) => String(img))
      : [],
    address_raw: String(r.address || ''),
    latitude: Number(r.latitude ?? params.lat),
    longitude: Number(r.longitude ?? params.lng),
    rating: r.review_rating !== undefined ? Number(r.review_rating) : undefined,
    reviews_count: Number(r.review_count ?? 0),
  }));
}
