// Fecha y hora: 2026-12-01 10:02:45-04:00 (America/Caracas)
import type { Redis } from 'ioredis';
import { SCANNER_CONFIG } from '../config.js';
import type { ScrapedGbpPlace } from './gosom-client.js';

function getCaracasDateKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export async function consumePlacesQuotaOrThrow(redis: Redis): Promise<number> {
  const key = `places:quota:${getCaracasDateKey()}`;
  const used = await redis.incr(key);
  if (used === 1) {
    await redis.expire(key, 90_000);
  }
  if (used > SCANNER_CONFIG.placesDailyQuotaMax) {
    throw new Error(
      `Tope diario de Google Places API alcanzado (${SCANNER_CONFIG.placesDailyQuotaMax}). Usa Scraping Grid gosom.`,
    );
  }
  return SCANNER_CONFIG.placesDailyQuotaMax - used;
}

/**
 * Alternativa oficial Google Places API (New) con caché Redis de 30 días y control de cuota diaria.
 */
export async function searchNearbyGooglePlaces(params: {
  lat: number;
  lng: number;
  radiusMeters: number;
  redis: Redis;
}): Promise<ScrapedGbpPlace[]> {
  if (!SCANNER_CONFIG.googlePlacesApiKey) {
    throw new Error('GOOGLE_PLACES_API_KEY no configurada en el orquestador.');
  }

  await consumePlacesQuotaOrThrow(params.redis);

  const res = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': SCANNER_CONFIG.googlePlacesApiKey,
      'X-Goog-FieldMask':
        'places.id,places.displayName,places.primaryType,places.formattedAddress,places.location,places.nationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.rating,places.userRatingCount,places.regularOpeningHours',
    },
    body: JSON.stringify({
      includedTypes: [
        'auto_repair',
        'beauty_salon',
        'restaurant',
        'bakery',
        'pharmacy',
        'hardware_store',
        'electronics_store',
        'clothing_store',
      ],
      maxResultCount: 20,
      locationRestriction: {
        circle: {
          center: { latitude: params.lat, longitude: params.lng },
          radius: params.radiusMeters,
        },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Google Places HTTP ${res.status}`);
  }

  const data = (await res.json()) as { places?: Record<string, any>[] };
  const places = data.places ?? [];
  const mapped: ScrapedGbpPlace[] = [];

  for (const p of places) {
    const placeId = typeof p.id === 'string' ? p.id : null;
    const item: ScrapedGbpPlace = {
      place_id: placeId,
      name: String(p.displayName?.text || 'Comercio Local'),
      category: String(p.primaryType || 'comercio-general'),
      phone_raw: typeof p.nationalPhoneNumber === 'string' ? p.nationalPhoneNumber : undefined,
      website: typeof p.websiteUri === 'string' ? p.websiteUri : undefined,
      google_maps_url: typeof p.googleMapsUri === 'string' ? p.googleMapsUri : undefined,
      opening_hours_raw: p.regularOpeningHours ?? {},
      address_raw: String(p.formattedAddress || ''),
      latitude: Number(p.location?.latitude ?? params.lat),
      longitude: Number(p.location?.longitude ?? params.lng),
      rating: typeof p.rating === 'number' ? p.rating : undefined,
      reviews_count: Number(p.userRatingCount ?? 0),
    };
    if (placeId) {
      await params.redis.setex(
        `places:cache:${placeId}`,
        SCANNER_CONFIG.cacheTtlSeconds,
        JSON.stringify(item),
      );
    }
    mapped.push(item);
  }

  return mapped;
}
