// Fecha y hora: 2026-12-01 23:27:00-04:00 (America/Caracas)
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

/** Parser RFC 4180 ligero para el CSV devuelto por gosom/google-maps-scraper. */
export function parseGosomCsv(csvText: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (csvText[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && csvText[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((c) => c.length > 0)) rows.push(row);
  }

  if (rows.length < 2) return [];
  const headers = rows[0]!.map((h) => h.trim());
  return rows.slice(1).map((cols) => {
    const record: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      const key = headers[j];
      if (key) record[key] = cols[j] ?? '';
    }
    return record;
  });
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Cliente REST para gosom/google-maps-scraper (creación asíncrona + polling + descarga CSV).
 */
export async function fetchBlockViaGosom(params: {
  lat: number;
  lng: number;
  radiusMeters: number;
  categories: string[];
  jobLabel: string;
}): Promise<ScrapedGbpPlace[]> {
  const createRes = await fetch(`${SCANNER_CONFIG.gosomApiUrl}/api/v1/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: params.jobLabel,
      keywords: params.categories,
      lang: 'es',
      lat: String(params.lat),
      lon: String(params.lng),
      zoom: 17,
      radius: Math.max(100, params.radiusMeters),
      depth: 1,
      email: false,
      fast_mode: false,
      max_time: 150,
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => '');
    throw new Error(`gosom POST /api/v1/jobs HTTP ${createRes.status}: ${errText}`);
  }

  const created = (await createRes.json()) as { id?: string };
  if (!created.id) {
    throw new Error('gosom no devolvió id de trabajo.');
  }

  // Polling hasta 180s (cada 3s)
  let finishedStatus = 'pending';
  for (let attempt = 0; attempt < 60; attempt++) {
    await new Promise((r) => setTimeout(r, 3000));
    const statusRes = await fetch(`${SCANNER_CONFIG.gosomApiUrl}/api/v1/jobs/${created.id}`);
    if (!statusRes.ok) continue;
    const statusJson = (await statusRes.json()) as { Status?: string; status?: string };
    const st = (statusJson.Status || statusJson.status || '').toLowerCase();
    if (st === 'ok' || st === 'failed') {
      finishedStatus = st;
      break;
    }
  }

  if (finishedStatus === 'failed') {
    throw new Error(`gosom job ${created.id} falló durante el scraping.`);
  }

  const dlRes = await fetch(`${SCANNER_CONFIG.gosomApiUrl}/api/v1/jobs/${created.id}/download`);
  if (!dlRes.ok) {
    if (finishedStatus !== 'ok') {
      throw new Error(`gosom job ${created.id} excedió el tiempo de espera.`);
    }
    throw new Error(`gosom download HTTP ${dlRes.status}`);
  }
  const csvText = await dlRes.text();
  if (!csvText.trim()) {
    if (finishedStatus !== 'ok') {
      throw new Error(`gosom job ${created.id} excedió el tiempo de espera.`);
    }
    return [];
  }

  const rows = parseGosomCsv(csvText);

  return rows
    .filter((r) => (r.title || '').trim().length > 0)
    .map((r) => {
      const openHours = safeJsonParse<Record<string, unknown>>(r.open_hours, {});
      const imagesRaw = safeJsonParse<Array<{ image?: string } | string>>(r.images, []);
      const photosUrls = imagesRaw
        .map((img) => (typeof img === 'string' ? img : img?.image || ''))
        .filter((u) => u.startsWith('http'))
        .slice(0, 3);
      const ownerObj = safeJsonParse<{ id?: string; name?: string } | null>(r.owner, null);
      const isGbpClaimed = Boolean(ownerObj && (ownerObj.id || ownerObj.name));
      const emailsList = safeJsonParse<string[]>(r.emails, []);
      const latNum = Number(r.latitude);
      const lngNum = Number(r.longitude);

      return {
        place_id: r.place_id?.trim() || null,
        cid: r.cid?.trim() || undefined,
        name: r.title!.trim(),
        category: r.category?.trim() || 'comercio-general',
        phone_raw: r.phone?.trim() || undefined,
        website: r.web_site?.trim() || r.website?.trim() || undefined,
        email: emailsList[0]?.trim() || undefined,
        google_maps_url: r.link?.trim() || undefined,
        is_gbp_claimed: isGbpClaimed,
        opening_hours_raw: openHours,
        photos_urls: photosUrls,
        address_raw: r.address?.trim() || '',
        latitude: Number.isFinite(latNum) && latNum !== 0 ? latNum : params.lat,
        longitude: Number.isFinite(lngNum) && lngNum !== 0 ? lngNum : params.lng,
        rating: r.review_rating ? Number(r.review_rating) : undefined,
        reviews_count: r.review_count ? Number(r.review_count) : 0,
      };
    });
}
