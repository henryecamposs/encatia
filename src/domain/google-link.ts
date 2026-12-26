// Fecha y hora: 2026-12-02 14:22:30-04:00 (America/Caracas)
import { hasSupabaseEnv } from '@/data/supabase-client';
import { mapRawCategoryToBusinessCategory } from './geo-scanner';
import type {
  GoogleReviewsPageResponse,
  ResolvedGoogleBusinessData,
  SyncGoogleBusinessRequest,
  SyncGoogleBusinessResponse,
} from './types';

const ALLOWED_GOOGLE_HOSTS = new Set([
  'share.google',
  'maps.app.goo.gl',
  'goo.gl',
  'g.co',
  'google.com',
  'www.google.com',
  'maps.google.com',
  'google.co.ve',
  'www.google.co.ve',
]);

/**
 * Valida que la URL pertenezca únicamente a dominios oficiales de Google Business / Google Maps.
 */
export function isValidGoogleBusinessOrMapsUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_GOOGLE_HOSTS.has(host) || host.endsWith('.google.com');
  } catch {
    return false;
  }
}

/**
 * Extrae nombre y coordenadas directamente de enlaces largos de Google Maps (cuando están presentes en la URL).
 */
export function parseDirectGoogleMapsUrl(rawUrl: string): Partial<ResolvedGoogleBusinessData> {
  try {
    const parsed = new URL(rawUrl.trim());
    const full = parsed.toString();

    let latitude: number | undefined;
    let longitude: number | undefined;

    // Patrón !3dLAT!4dLNG (pin exacto del comercio)
    const exactMatch = full.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    if (exactMatch) {
      latitude = Number(exactMatch[1]);
      longitude = Number(exactMatch[2]);
    } else {
      // Patrón @LAT,LNG
      const atMatch = full.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
      if (atMatch) {
        latitude = Number(atMatch[1]);
        longitude = Number(atMatch[2]);
      } else {
        const llParam = parsed.searchParams.get('ll') ?? parsed.searchParams.get('q') ?? '';
        const llMatch = llParam.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
        if (llMatch) {
          latitude = Number(llMatch[1]);
          longitude = Number(llMatch[2]);
        }
      }
    }

    let name = '';
    const placeMatch = parsed.pathname.match(/\/maps\/place\/([^/]+)/i);
    if (placeMatch?.[1]) {
      name = decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
    } else {
      const qParam = parsed.searchParams.get('q') ?? parsed.searchParams.get('query') ?? '';
      if (qParam && !/^-?\d+\.\d+\s*,\s*-?\d+\.\d+$/.test(qParam.trim())) {
        name = qParam.trim();
      }
    }

    const cid =
      parsed.searchParams.get('cid') ??
      parsed.searchParams.get('ludocid') ??
      undefined;
    const dataId = full.match(/(0x[0-9a-f]+:0x[0-9a-f]+)/i)?.[1];
    const placeId = full.match(/(ChIJ[A-Za-z0-9_-]{10,})/)?.[1];

    const photosUrls: string[] = [];
    const s6Match = full.match(/!6s(https?(?::|%3A)[^!]+)/i);
    if (s6Match?.[1]) {
      try {
        const decoded = decodeURIComponent(s6Match[1]);
        if (/^https?:\/\//i.test(decoded)) {
          const hd = /lh[35]\.googleusercontent\.com/i.test(decoded)
            ? decoded.replace(/=(?:w\d+-h\d+(?:-[a-z-]+)?|s\d+(?:-[a-z-]+)?)$/i, '=w1280-h960-no')
            : decoded;
          photosUrls.push(hd);
        }
      } catch {
        // ignore invalid uri component
      }
    }

    return {
      resolved_url: full,
      name,
      suggested_category: name ? mapRawCategoryToBusinessCategory(name) : undefined,
      latitude: Number.isFinite(latitude) ? latitude : undefined,
      longitude: Number.isFinite(longitude) ? longitude : undefined,
      cid,
      data_id: dataId,
      place_id: placeId,
      ...(photosUrls.length > 0 ? { photos_urls: photosUrls } : {}),
    };
  } catch {
    return {};
  }
}

function resolveScannerApiBaseUrl(): string {
  const configured = (
    (import.meta.env.VITE_SCANNER_API_URL as string | undefined) ||
    (import.meta.env.VITE_GEO_SCANNER_URL as string | undefined) ||
    ''
  ).trim();
  if (configured) return configured.replace(/\/+$/, '');
  const apiUrl = (
    (import.meta.env.VITE_ESMASBARATO_API_URL as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
    ''
  ).trim();
  if (apiUrl && !apiUrl.includes('127.0.0.1')) {
    return `${apiUrl.replace(/\/+$/, '')}/scanner/v1`;
  }
  return 'https://api.esmasbarato.com/scanner/v1';
}

/**
 * Sincroniza ficha completa (reseñas, calificación, fotos, horarios y metadata) desde Google Business.
 * Requiere sesión Admin JWT o credenciales de Comerciante dueño (Opción A).
 */
export async function syncBusinessFromGoogleBusiness(
  businessId: string,
  payload: SyncGoogleBusinessRequest = {},
): Promise<SyncGoogleBusinessResponse> {
  const endpoint = `${resolveScannerApiBaseUrl()}/public/businesses/${encodeURIComponent(businessId)}/sync-google-reviews`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (payload.admin_access_token) {
    headers.Authorization = `Bearer ${payload.admin_access_token}`;
  }
  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => ({}))) as SyncGoogleBusinessResponse & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(json.error || `No se pudo actualizar desde Google (HTTP ${res.status}).`);
  }
  return json;
}

/**
 * Obtiene reseñas de Google paginadas (de 10 en 10) para scroll infinito con React Query.
 */
export async function fetchGoogleReviewsPage(
  businessId: string,
  offset = 0,
  limit = 10,
): Promise<GoogleReviewsPageResponse> {
  const endpoint = `${resolveScannerApiBaseUrl()}/public/businesses/${encodeURIComponent(businessId)}/google-reviews?offset=${offset}&limit=${limit}`;
  const res = await fetch(endpoint);
  if (!res.ok) {
    throw new Error(`Error cargando reseñas (HTTP ${res.status}).`);
  }
  return (await res.json()) as GoogleReviewsPageResponse;
}

/**
 * Resuelve enlaces compartidos de Google Business (`share.google/...`) o Google Maps (`maps.app.goo.gl/...`)
 * consultando el orquestador (redirects + gosom/caché) con degradación elegante en modo demo/test.
 */
export async function resolveGoogleBusinessLink(
  rawUrl: string,
): Promise<ResolvedGoogleBusinessData> {
  const url = rawUrl.trim();
  if (!isValidGoogleBusinessOrMapsUrl(url)) {
    throw new Error(
      'Ingresa un enlace válido de Google Business (share.google/...) o Google Maps (maps.app.goo.gl/...).',
    );
  }

  const localParsed = parseDirectGoogleMapsUrl(url);

  if (import.meta.env.MODE === 'test' || !hasSupabaseEnv()) {
    return {
      resolved_url: localParsed.resolved_url ?? url,
      source: localParsed.latitude ? 'url_metadata' : 'demo',
      name: localParsed.name || 'Comercio desde Google',
      suggested_category: localParsed.suggested_category,
      latitude: localParsed.latitude,
      longitude: localParsed.longitude,
      cid: localParsed.cid,
    };
  }

  const endpoint = `${resolveScannerApiBaseUrl()}/public/resolve-google-link`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(
      body.error || `No se pudo leer el enlace de Google (HTTP ${res.status}).`,
    );
  }

  return (await res.json()) as ResolvedGoogleBusinessData;
}
