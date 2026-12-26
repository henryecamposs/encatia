// Fecha y hora: 2026-12-06 10:17:40-04:00 (America/Caracas)
import { SCANNER_CONFIG } from '../config.js';
import {
  GENERIC_DISCOVERY_KEYWORDS,
  buildRubroSearchKeywords,
  computeGosomLimits,
  filterPlacesWithinRadius,
  hasValidCoordinates,
  haversineMeters,
} from './gosom-limits.js';

export interface ScrapedReviewCategory {
  name: string;
  rating?: number;
  value?: string;
}

export interface ScrapedGoogleReview {
  review_id?: string;
  author_name: string;
  author_avatar_url?: string;
  author_url?: string;
  language?: string;
  rating: number;
  comment: string;
  relative_time?: string;
  published_at?: string;
  images?: string[];
  owner_reply?: string;
  review_categories?: ScrapedReviewCategory[];
  source: 'google_business';
}

export interface ScrapedMediaPhoto {
  url: string;
  high_res_url?: string;
  category?: string;
  source: 'gosom' | 'google_review' | 'instagram' | 'website' | 'url_parser';
}

export interface ScrapedMediaVideo {
  url: string;
  thumbnail_url?: string;
  title?: string;
  source: 'google_maps' | 'instagram' | 'tiktok' | 'website';
}

export interface ScrapedGbpPlace {
  place_id: string | null;
  cid?: string;
  name: string;
  category: string;
  suggested_category?: string;
  secondary_categories?: string[];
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
  has_valid_coordinates?: boolean;
  distance_from_center_m?: number;
  rating?: number;
  reviews_count: number;
  google_reviews?: ScrapedGoogleReview[];
  reviews_per_rating?: Record<string, number>;
  description_raw?: string;
  about_raw?: Record<string, unknown> | Array<Record<string, unknown>>;
  price_range?: string;
  plus_code?: string;
  reviews_link?: string;
  raw_payload?: Record<string, unknown>;
}

const PHASE2_BATCH_SIZE = 4;
const PHASE2_MAX_PLACES = 60;

export function slugifyBusinessCategory(rawName: string): string {
  const clean = rawName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/^-+|-+$/g, '');
  return clean || 'comercio-general';
}

export function upgradeGoogleMediaUrl(rawUrl: string, width = 1280, height = 960): string {
  const clean = rawUrl.trim();
  if (!clean.startsWith('http')) return clean;
  if (!/lh[35]\.googleusercontent\.com|googleusercontent\.com/i.test(clean)) return clean;
  if (/=w\d+-h\d+/i.test(clean) || /=s\d+/i.test(clean)) {
    return clean.replace(/=(?:w\d+-h\d+(?:-[a-z-]+)?|s\d+(?:-[a-z-]+)?)$/i, `=w${width}-h${height}-no`);
  }
  return clean;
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
    const parsed = JSON.parse(raw) as T | null;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function formatGosomAddress(completeAddress?: string, fallbackAddress?: string): string {
  const rawComplete = (completeAddress ?? '').trim();
  const rawFallback = (fallbackAddress ?? '').trim();
  let result = rawFallback;

  if (rawComplete.startsWith('{') && rawComplete.endsWith('}')) {
    const parsed = safeJsonParse<{
      street?: string;
      borough?: string;
      city?: string;
      state?: string;
    } | null>(rawComplete, null);
    if (parsed) {
      const parts = [parsed.street, parsed.borough, parsed.city, parsed.state]
        .map((p) => (typeof p === 'string' ? p.trim() : ''))
        .filter(Boolean);
      if (parts.length > 0) {
        result = parts.join(', ');
      }
    }
  } else if (rawComplete) {
    result = rawComplete;
  }

  const withoutPlusCode = result.replace(/^[A-Z0-9]{4}\+[A-Z0-9]{2,4}[\s,]+/i, '').trim();
  return withoutPlusCode || result;
}

function normalizeNameForMatch(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function parseReviewCategories(rev: Record<string, unknown>): ScrapedReviewCategory[] {
  const out: ScrapedReviewCategory[] = [];
  const candidates = [
    rev.ReviewQuestions,
    rev.review_questions,
    rev.categories,
    rev.aspects,
    rev.Aspects,
    rev.topics,
    rev.tags,
  ];
  for (const cand of candidates) {
    if (!cand) continue;
    if (Array.isArray(cand)) {
      for (const item of cand) {
        if (typeof item === 'string' && item.trim()) {
          out.push({ name: item.trim() });
        } else if (item && typeof item === 'object') {
          const obj = item as Record<string, unknown>;
          const label = String(obj.name || obj.Question || obj.question || obj.label || obj.aspect || '').trim();
          if (!label) continue;
          const rawVal = obj.rating ?? obj.score ?? obj.Answer ?? obj.answer ?? obj.value;
          const numVal = typeof rawVal === 'number' ? rawVal : Number(rawVal);
          out.push({
            name: label,
            ...(Number.isFinite(numVal) && numVal >= 1 && numVal <= 5 ? { rating: numVal } : {}),
            ...(typeof rawVal === 'string' && rawVal.trim() ? { value: rawVal.trim() } : {}),
          });
        }
      }
    } else if (typeof cand === 'object') {
      for (const [k, v] of Object.entries(cand as Record<string, unknown>)) {
        const label = k.trim();
        if (!label) continue;
        const numVal = typeof v === 'number' ? v : Number(v);
        out.push({
          name: label,
          ...(Number.isFinite(numVal) && numVal >= 1 && numVal <= 5 ? { rating: numVal } : {}),
          ...(typeof v === 'string' && v.trim() ? { value: v.trim() } : {}),
        });
      }
    }
  }
  return out.slice(0, 10);
}

export function mapGosomRowToPlace(
  r: Record<string, string>,
  options?: { fastMode?: boolean },
): ScrapedGbpPlace {
  const openHours = safeJsonParse<Record<string, unknown>>(r.open_hours, {});
  const imagesParsed = safeJsonParse<Array<{ image?: string; title?: string; url?: string } | string>>(
    r.images,
    [],
  );
  const imagesRaw = Array.isArray(imagesParsed) ? imagesParsed : [];
  const mediaPhotos: ScrapedMediaPhoto[] = [];
  const mediaVideos: ScrapedMediaVideo[] = [];
  const seenPhotoUrls = new Set<string>();

  const pushPhoto = (rawUrl: string | undefined, category: string | undefined, source: ScrapedMediaPhoto['source']) => {
    const clean = (rawUrl ?? '').trim();
    if (!clean.startsWith('http')) return;
    const hd = upgradeGoogleMediaUrl(clean);
    if (seenPhotoUrls.has(hd)) return;
    seenPhotoUrls.add(hd);
    mediaPhotos.push({
      url: clean,
      ...(hd !== clean ? { high_res_url: hd } : {}),
      ...(category ? { category } : {}),
      source,
    });
  };

  for (const img of imagesRaw) {
    const imgUrl = typeof img === 'string' ? img : (img?.image || img?.url || '');
    const title = typeof img === 'object' && img?.title ? img.title.trim() : undefined;
    if (title && /video/i.test(title) && imgUrl.startsWith('http')) {
      mediaVideos.push({
        url: r.link?.trim() || upgradeGoogleMediaUrl(imgUrl),
        thumbnail_url: upgradeGoogleMediaUrl(imgUrl),
        title,
        source: 'google_maps',
      });
    }
    pushPhoto(imgUrl, title, 'gosom');
  }

  const thumbnail = r.thumbnail?.trim();
  if (thumbnail && thumbnail.startsWith('http')) {
    const hdThumb = upgradeGoogleMediaUrl(thumbnail);
    if (!seenPhotoUrls.has(hdThumb)) {
      seenPhotoUrls.add(hdThumb);
      mediaPhotos.unshift({
        url: thumbnail,
        ...(hdThumb !== thumbnail ? { high_res_url: hdThumb } : {}),
        category: 'Portada',
        source: 'gosom',
      });
    }
  }

  const streetViewUrl = r.street_view_url?.trim() || undefined;
  if (streetViewUrl && streetViewUrl.startsWith('http') && /lh[35]\.googleusercontent\.com/i.test(streetViewUrl)) {
    pushPhoto(streetViewUrl, 'Street View', 'gosom');
  }

  const ownerObj = safeJsonParse<{ id?: string; name?: string; link?: string } | null>(r.owner, null);
  const hasOwnerClaim = Boolean(ownerObj && (ownerObj.id || ownerObj.name));
  const isGbpClaimed = options?.fastMode ? undefined : hasOwnerClaim;
  const emailsParsed = safeJsonParse<string[]>(r.emails, []);
  const emailsList = Array.isArray(emailsParsed) ? emailsParsed : [];
  const latNum = Number(r.latitude);
  const lngNum = Number(r.longitude ?? r.longtitude);
  const validCoords = hasValidCoordinates(latNum, lngNum);

  const rawReviewsExtended = safeJsonParse<Array<Record<string, unknown>>>(
    r.user_reviews_extended,
    [],
  );
  const rawReviewsBase = safeJsonParse<Array<Record<string, unknown>>>(r.user_reviews, []);
  const extArr = Array.isArray(rawReviewsExtended) ? rawReviewsExtended : [];
  const baseArr = Array.isArray(rawReviewsBase) ? rawReviewsBase : [];
  const combinedReviews = extArr.length > 0 ? extArr : baseArr;
  const reviewCategoryCounts = new Map<string, number>();

  const googleReviews: ScrapedGoogleReview[] = combinedReviews
    .map((rev) => {
      const author = String(rev.Name || rev.author_name || 'Cliente Google').trim();
      const avatar =
        typeof rev.ProfilePicture === 'string' ? rev.ProfilePicture.trim() : undefined;
      const ratingVal = Number(rev.Rating ?? rev.rating_float ?? 5);
      const comment = String(
        rev.Description || rev.text_original || rev.text_translated || '',
      ).trim();
      const relTime = typeof rev.When === 'string' ? rev.When.trim() : undefined;
      const pubAt = typeof rev.published_at === 'string' ? rev.published_at.trim() : undefined;
      const reviewId = typeof rev.review_id === 'string' ? rev.review_id.trim() : undefined;
      const authorUrl = typeof rev.author_url === 'string' ? rev.author_url.trim() : undefined;
      const language = typeof rev.language === 'string' ? rev.language.trim() : undefined;
      const ownerReplyRaw = rev.ResponseFromOwnerText || rev.OwnerAnswer || rev.owner_answer;
      const ownerReply = typeof ownerReplyRaw === 'string' ? ownerReplyRaw.trim() : undefined;

      const rawRevImgs = Array.isArray(rev.Images) ? rev.Images : Array.isArray(rev.images) ? rev.images : [];
      const revImages: string[] = [];
      for (const ri of rawRevImgs) {
        const u = typeof ri === 'string' ? ri : (ri as { image?: string; url?: string })?.image || (ri as { url?: string })?.url || '';
        if (u && u.startsWith('http')) {
          const hd = upgradeGoogleMediaUrl(u);
          revImages.push(hd);
          pushPhoto(u, 'Reseña Google', 'google_review');
        }
      }

      const revCategories = parseReviewCategories(rev);
      for (const rc of revCategories) {
        reviewCategoryCounts.set(rc.name, (reviewCategoryCounts.get(rc.name) ?? 0) + 1);
      }

      return {
        ...(reviewId ? { review_id: reviewId } : {}),
        author_name: author || 'Cliente Google',
        ...(avatar && avatar.startsWith('http') ? { author_avatar_url: avatar } : {}),
        ...(authorUrl && authorUrl.startsWith('http') ? { author_url: authorUrl } : {}),
        ...(language ? { language } : {}),
        rating: Number.isFinite(ratingVal) ? Math.max(1, Math.min(5, Math.round(ratingVal))) : 5,
        comment,
        ...(relTime ? { relative_time: relTime } : {}),
        ...(pubAt ? { published_at: pubAt } : {}),
        ...(revImages.length > 0 ? { images: revImages.slice(0, 6) } : {}),
        ...(ownerReply ? { owner_reply: ownerReply } : {}),
        ...(revCategories.length > 0 ? { review_categories: revCategories } : {}),
        source: 'google_business' as const,
      };
    })
    .filter((rev) => rev.comment.length > 0 || rev.rating >= 1)
    .slice(0, 20);

  const reviewsPerRating = safeJsonParse<Record<string, number>>(r.reviews_per_rating, {});
  const aboutRaw = safeJsonParse<Record<string, unknown> | Array<Record<string, unknown>>>(r.about, {});
  const descriptionsParsed = safeJsonParse<string[]>(r.descriptions, []);
  const descriptionsArr = Array.isArray(descriptionsParsed) ? descriptionsParsed : [];
  const descriptionRaw =
    descriptionsArr.find((d) => typeof d === 'string' && d.trim().length > 0)?.trim() ||
    (r.descriptions && !r.descriptions.startsWith('[') ? r.descriptions.trim() : undefined);

  const categoryPrimary = r.category?.trim() || 'comercio-general';
  const rawSecCats = safeJsonParse<string[]>(r.categories, []);
  const secondaryCategories = (
    Array.isArray(rawSecCats)
      ? rawSecCats
      : (r.categories || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
  ).filter((c) => c.toLowerCase() !== categoryPrimary.toLowerCase());

  const completeAddress = safeJsonParse<Record<string, unknown> | null>(r.complete_address, null);
  const popularTimes = safeJsonParse<Record<string, unknown>>(r.popular_times, {});
  const menuObj = safeJsonParse<Record<string, unknown> | null>(r.menu, null);
  const reservationsObj = safeJsonParse<unknown>(r.reservations, null);
  const orderOnlineObj = safeJsonParse<unknown>(r.order_online, null);
  const reviewCollection = safeJsonParse<unknown>(r.review_collection, null);

  if (Array.isArray(aboutRaw)) {
    for (const sec of aboutRaw) {
      const secName = typeof sec?.name === 'string' ? sec.name.trim() : '';
      if (secName) {
        reviewCategoryCounts.set(secName, reviewCategoryCounts.get(secName) ?? 1);
      }
    }
  }

  const photosUrls = mediaPhotos
    .map((m) => m.high_res_url || m.url)
    .slice(0, 15);

  const rawPayload: Record<string, unknown> = {
    category_raw: categoryPrimary,
    ...(secondaryCategories.length > 0 ? { secondary_categories: secondaryCategories } : {}),
    ...(r.data_id?.trim() ? { data_id: r.data_id.trim() } : {}),
    ...(ownerObj && (ownerObj.id || ownerObj.name) ? { owner: ownerObj } : {}),
    ...(completeAddress ? { complete_address: completeAddress } : {}),
    ...(r.timezone?.trim() ? { timezone: r.timezone.trim() } : {}),
    ...(r.status?.trim() ? { business_status: r.status.trim() } : {}),
    ...(Object.keys(popularTimes).length > 0 ? { popular_times: popularTimes } : {}),
    ...(r.credit_cards_accepted?.trim() ? { credit_cards_accepted: r.credit_cards_accepted.trim() } : {}),
    ...(menuObj && (menuObj.link || menuObj.source) ? { menu: menuObj } : {}),
    ...(reservationsObj ? { reservations: reservationsObj } : {}),
    ...(orderOnlineObj ? { order_online: orderOnlineObj } : {}),
    ...(streetViewUrl ? { street_view_url: streetViewUrl } : {}),
    ...(reviewCollection ? { review_collection: reviewCollection } : {}),
    ...(reviewCategoryCounts.size > 0
      ? {
          review_categories_summary: Array.from(reviewCategoryCounts.entries()).map(
            ([name, count]) => ({ name, count }),
          ),
        }
      : {}),
    media: {
      ...(photosUrls[0] ? { cover_url: photosUrls[0] } : {}),
      ...(streetViewUrl ? { street_view_url: streetViewUrl } : {}),
      ...(r.link?.trim() ? { google_photos_url: r.link.trim() } : {}),
      photos: mediaPhotos.slice(0, 15),
      videos: mediaVideos.slice(0, 5),
    },
  };

  return {
    place_id: r.place_id?.trim() || null,
    cid: r.cid?.trim() || undefined,
    name: (r.title ?? '').trim(),
    category: categoryPrimary,
    suggested_category:
      categoryPrimary.toLowerCase() === 'comercio-general'
        ? 'comercio-general'
        : slugifyBusinessCategory(categoryPrimary),
    secondary_categories: secondaryCategories,
    phone_raw: r.phone?.trim() || undefined,
    website: r.web_site?.trim() || r.website?.trim() || undefined,
    email: emailsList[0]?.trim() || undefined,
    google_maps_url: r.link?.trim() || undefined,
    is_gbp_claimed: isGbpClaimed,
    opening_hours_raw: openHours,
    photos_urls: photosUrls,
    address_raw: formatGosomAddress(r.complete_address, r.address),
    latitude: validCoords ? latNum : Number.NaN,
    longitude: validCoords ? lngNum : Number.NaN,
    has_valid_coordinates: validCoords,
    rating: r.review_rating ? Number(r.review_rating) : undefined,
    reviews_count: r.review_count ? Number(r.review_count) : 0,
    google_reviews: googleReviews,
    reviews_per_rating: reviewsPerRating,
    description_raw: descriptionRaw,
    about_raw: aboutRaw,
    price_range: r.price_range?.trim() || undefined,
    plus_code: r.plus_code?.trim() || undefined,
    reviews_link: r.reviews_link?.trim() || undefined,
    raw_payload: rawPayload,
  };
}

export function deduplicateScrapedPlaces<T extends ScrapedGbpPlace>(places: T[]): T[] {
  const byKey = new Map<string, T>();
  for (const place of places) {
    const pid = place.place_id?.trim();
    const cid = place.cid?.trim();
    const key = pid
      ? `pid:${pid}`
      : cid
        ? `cid:${cid}`
        : `name:${normalizeNameForMatch(place.name)}:${place.latitude.toFixed(5)}:${place.longitude.toFixed(5)}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, place);
    } else {
      byKey.set(key, mergeEnrichedPlaceDetails(existing, place));
    }
  }
  return [...byKey.values()];
}

export function buildDirectPlaceUrl(
  place: Pick<ScrapedGbpPlace, 'google_maps_url' | 'place_id' | 'name' | 'latitude' | 'longitude'>,
): string | null {
  const rawUrl = place.google_maps_url?.trim();
  if (rawUrl && /^https:\/\/(www\.)?google\.com\/maps\/place\//i.test(rawUrl)) {
    return rawUrl;
  }
  if (place.place_id) {
    const coordSuffix =
      Number.isFinite(place.latitude) && Number.isFinite(place.longitude)
        ? ` ${place.latitude.toFixed(6)},${place.longitude.toFixed(6)}`
        : '';
    const query = new URLSearchParams({
      api: '1',
      query: `${place.name}${coordSuffix}`.trim(),
      query_place_id: place.place_id,
    });
    return `https://www.google.com/maps/search/?${query.toString()}`;
  }
  if (rawUrl && /^https:\/\/(www\.)?google\.com\/maps/i.test(rawUrl) && !/[?&]cid=/i.test(rawUrl)) {
    return rawUrl;
  }
  return null;
}

export function mergeEnrichedPlaceDetails<T extends ScrapedGbpPlace>(base: T, enriched: Partial<ScrapedGbpPlace>): T {
  const enrichedHasHours =
    enriched.opening_hours_raw && Object.keys(enriched.opening_hours_raw).length > 0;
  const enrichedHasAbout =
    enriched.about_raw &&
    (Array.isArray(enriched.about_raw)
      ? enriched.about_raw.length > 0
      : Object.keys(enriched.about_raw).length > 0);
  const enrichedHasPerRating =
    enriched.reviews_per_rating && Object.keys(enriched.reviews_per_rating).length > 0;
  const mergedPhotos = Array.from(
    new Set([...(enriched.photos_urls ?? []), ...(base.photos_urls ?? [])].filter(Boolean)),
  ).slice(0, 15);
  const mergedRawPayload: Record<string, unknown> = {
    ...base.raw_payload,
    ...enriched.raw_payload,
  };
  const baseMedia = (base.raw_payload?.media ?? {}) as {
    photos?: unknown[];
    videos?: unknown[];
    cover_url?: string;
    street_view_url?: string;
    google_photos_url?: string;
  };
  const enrichedMedia = (enriched.raw_payload?.media ?? {}) as {
    photos?: unknown[];
    videos?: unknown[];
    cover_url?: string;
    street_view_url?: string;
    google_photos_url?: string;
  };
  if (baseMedia || enrichedMedia) {
    mergedRawPayload.media = {
      ...baseMedia,
      ...enrichedMedia,
      photos: [...(enrichedMedia.photos ?? []), ...(baseMedia.photos ?? [])].slice(0, 15),
      videos: [...(enrichedMedia.videos ?? []), ...(baseMedia.videos ?? [])].slice(0, 5),
    };
  }

  return {
    ...base,
    place_id: base.place_id || enriched.place_id || null,
    cid: base.cid || enriched.cid,
    category:
      enriched.category && enriched.category !== 'comercio-general'
        ? enriched.category
        : base.category,
    suggested_category:
      enriched.suggested_category && enriched.suggested_category !== 'comercio-general'
        ? enriched.suggested_category
        : base.suggested_category,
    secondary_categories: Array.from(
      new Set([...(base.secondary_categories ?? []), ...(enriched.secondary_categories ?? [])]),
    ),
    phone_raw: enriched.phone_raw || base.phone_raw,
    website: enriched.website || base.website,
    email: enriched.email || base.email,
    google_maps_url: enriched.google_maps_url || base.google_maps_url,
    is_gbp_claimed:
      typeof enriched.is_gbp_claimed === 'boolean'
        ? enriched.is_gbp_claimed
        : base.is_gbp_claimed,
    opening_hours_raw: enrichedHasHours ? enriched.opening_hours_raw : base.opening_hours_raw,
    photos_urls: mergedPhotos,
    address_raw: enriched.address_raw || base.address_raw,
    rating: typeof enriched.rating === 'number' && Number.isFinite(enriched.rating)
      ? enriched.rating
      : base.rating,
    reviews_count: Math.max(base.reviews_count ?? 0, enriched.reviews_count ?? 0),
    google_reviews:
      enriched.google_reviews && enriched.google_reviews.length > 0
        ? enriched.google_reviews
        : base.google_reviews,
    reviews_per_rating: enrichedHasPerRating ? enriched.reviews_per_rating : base.reviews_per_rating,
    description_raw: enriched.description_raw || base.description_raw,
    about_raw: enrichedHasAbout ? enriched.about_raw : base.about_raw,
    price_range: enriched.price_range || base.price_range,
    plus_code: enriched.plus_code || base.plus_code,
    reviews_link: enriched.reviews_link || base.reviews_link,
    raw_payload: mergedRawPayload,
  };
}

export async function runGosomScrapeJob(params: {
  gosomApiUrl: string;
  payload: {
    name: string;
    keywords: string[];
    lang: string;
    lat: string;
    lon: string;
    zoom: number;
    radius: number;
    depth: number;
    email: boolean;
    fast_mode: boolean;
    max_time: number;
  };
  fetchImpl?: typeof fetch;
  pollIntervalMs?: number;
  maxPollAttempts?: number;
}): Promise<ScrapedGbpPlace[]> {
  const fetcher = params.fetchImpl ?? fetch;
  const pollIntervalMs = params.pollIntervalMs ?? 3000;
  const maxPollAttempts = params.maxPollAttempts ?? 65;

  const createRes = await fetcher(`${params.gosomApiUrl}/api/v1/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params.payload),
  });

  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => '');
    throw new Error(`gosom POST /api/v1/jobs HTTP ${createRes.status}: ${errText}`);
  }

  const created = (await createRes.json()) as { id?: string };
  if (!created.id) {
    throw new Error('gosom no devolvió id de trabajo.');
  }

  let finishedStatus = 'pending';
  for (let attempt = 0; attempt < maxPollAttempts; attempt++) {
    if (pollIntervalMs > 0) {
      await new Promise((r) => setTimeout(r, pollIntervalMs));
    }
    const statusRes = await fetcher(`${params.gosomApiUrl}/api/v1/jobs/${created.id}`);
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

  const dlRes = await fetcher(`${params.gosomApiUrl}/api/v1/jobs/${created.id}/download`);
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
    .map((r) => mapGosomRowToPlace(r, { fastMode: params.payload.fast_mode }));
}

function findMatchingBasePlaceIndex(
  places: ScrapedGbpPlace[],
  candidate: ScrapedGbpPlace,
): number {
  if (candidate.place_id) {
    const idx = places.findIndex((p) => p.place_id && p.place_id === candidate.place_id);
    if (idx >= 0) return idx;
  }
  if (candidate.cid) {
    const idx = places.findIndex((p) => p.cid && p.cid === candidate.cid);
    if (idx >= 0) return idx;
  }
  const candName = normalizeNameForMatch(candidate.name);
  if (!candName) return -1;
  return places.findIndex((p) => {
    if (normalizeNameForMatch(p.name) !== candName) return false;
    if (p.has_valid_coordinates && candidate.has_valid_coordinates) {
      return haversineMeters(p.latitude, p.longitude, candidate.latitude, candidate.longitude) <= 35;
    }
    return true;
  });
}

/**
 * Cliente REST híbrido en 2 fases para gosom/google-maps-scraper:
 * - Fase 1 (fast_mode: true): descubrimiento amplio sin rubros ni texto de sector/zona,
 *   centrado en (lat, lng) con radio = radiusMeters + 50m y corte estricto Haversine.
 * - Fase 2 (fast_mode: false selectivo): enriquecimiento completo GBP (fotos, reseñas, owner)
 *   únicamente para los locales validados dentro del radio efectivo.
 */
export async function fetchBlockViaGosom(params: {
  lat: number;
  lng: number;
  radiusMeters: number;
  categories?: string[];
  extraTags?: string[];
  jobLabel: string;
  enrichFullGbp?: boolean;
  fetchImpl?: typeof fetch;
  pollIntervalMs?: number;
  maxPollAttempts?: number;
  maxPhase2Places?: number;
}): Promise<ScrapedGbpPlace[]> {
  const limits = computeGosomLimits(params.radiusMeters);
  const explicitKeywords = buildRubroSearchKeywords(params.categories, params.extraTags);
  const discoveryKeywords =
    explicitKeywords.length > 0 ? explicitKeywords : [...GENERIC_DISCOVERY_KEYWORDS];

  // Fase 1: descubrimiento rápido con filtro de radio real en gosom (fast_mode: true)
  const rawPhase1 = await runGosomScrapeJob({
    gosomApiUrl: SCANNER_CONFIG.gosomApiUrl,
    fetchImpl: params.fetchImpl,
    pollIntervalMs: params.pollIntervalMs,
    maxPollAttempts: params.maxPollAttempts,
    payload: {
      name: `${params.jobLabel}:p1`,
      keywords: discoveryKeywords,
      lang: 'es',
      lat: String(params.lat),
      lon: String(params.lng),
      zoom: limits.zoom,
      radius: limits.effectiveRadiusMeters,
      depth: limits.depth,
      email: false,
      fast_mode: true,
      max_time: limits.maxTimeSeconds,
    },
  });

  let validatedPlaces = filterPlacesWithinRadius(
    deduplicateScrapedPlaces(rawPhase1),
    params.lat,
    params.lng,
    limits.effectiveRadiusMeters,
  );

  // Fallback puntual solo cuando se consultó un término explícito (ej. resolver enlace compartido) y Fase 1 devolvió 0
  if (validatedPlaces.length === 0 && explicitKeywords.length > 0) {
    const rawFallback = await runGosomScrapeJob({
      gosomApiUrl: SCANNER_CONFIG.gosomApiUrl,
      fetchImpl: params.fetchImpl,
      pollIntervalMs: params.pollIntervalMs,
      maxPollAttempts: params.maxPollAttempts,
      payload: {
        name: `${params.jobLabel}:p1-fb`,
        keywords: explicitKeywords,
        lang: 'es',
        lat: String(params.lat),
        lon: String(params.lng),
        zoom: limits.zoom,
        radius: limits.effectiveRadiusMeters,
        depth: 1,
        email: false,
        fast_mode: false,
        max_time: 120,
      },
    });
    validatedPlaces = filterPlacesWithinRadius(
      deduplicateScrapedPlaces(rawFallback),
      params.lat,
      params.lng,
      limits.effectiveRadiusMeters,
    );
    return validatedPlaces;
  }

  // Fase 2: enriquecimiento completo GBP (fast_mode: false) priorizando lugares con reseñas
  const shouldEnrichPhase2 = params.enrichFullGbp !== false && validatedPlaces.length > 0;
  if (shouldEnrichPhase2) {
    const maxPhase2 = params.maxPhase2Places ?? PHASE2_MAX_PLACES;
    const prioritized = [...validatedPlaces].sort((a, b) => {
      const revDiff = (b.reviews_count ?? 0) - (a.reviews_count ?? 0);
      if (revDiff !== 0) return revDiff;
      return (a.distance_from_center_m ?? 9999) - (b.distance_from_center_m ?? 9999);
    });
    const placeUrls = prioritized
      .slice(0, maxPhase2)
      .map((p) => buildDirectPlaceUrl(p))
      .filter((u): u is string => Boolean(u));

    for (let i = 0; i < placeUrls.length; i += PHASE2_BATCH_SIZE) {
      const batchUrls = placeUrls.slice(i, i + PHASE2_BATCH_SIZE);
      const mergeEnrichedList = (enrichedRows: ScrapedGbpPlace[]) => {
        for (const enriched of enrichedRows) {
          const matchIdx = findMatchingBasePlaceIndex(validatedPlaces, enriched);
          if (matchIdx >= 0) {
            validatedPlaces[matchIdx] = mergeEnrichedPlaceDetails(
              validatedPlaces[matchIdx]!,
              enriched,
            );
          } else if (
            enriched.has_valid_coordinates &&
            haversineMeters(params.lat, params.lng, enriched.latitude, enriched.longitude) <=
              limits.effectiveRadiusMeters
          ) {
            validatedPlaces.push({
              ...enriched,
              distance_from_center_m: Math.round(
                haversineMeters(params.lat, params.lng, enriched.latitude, enriched.longitude),
              ),
            });
          }
        }
      };

      try {
        const enrichedRows = await runGosomScrapeJob({
          gosomApiUrl: SCANNER_CONFIG.gosomApiUrl,
          fetchImpl: params.fetchImpl,
          pollIntervalMs: params.pollIntervalMs,
          maxPollAttempts: params.maxPollAttempts,
          payload: {
            name: `${params.jobLabel}:p2:${Math.floor(i / PHASE2_BATCH_SIZE) + 1}`,
            keywords: batchUrls,
            lang: 'es',
            lat: String(params.lat),
            lon: String(params.lng),
            zoom: limits.zoom,
            radius: limits.effectiveRadiusMeters,
            depth: 1,
            email: false,
            fast_mode: false,
            max_time: 240,
          },
        });
        mergeEnrichedList(enrichedRows);
      } catch {
        // Reintento individual por cada URL del lote fallido para no perder fotos/reseñas
        for (const singleUrl of batchUrls) {
          try {
            const singleRows = await runGosomScrapeJob({
              gosomApiUrl: SCANNER_CONFIG.gosomApiUrl,
              fetchImpl: params.fetchImpl,
              pollIntervalMs: params.pollIntervalMs,
              maxPollAttempts: params.maxPollAttempts,
              payload: {
                name: `${params.jobLabel}:p2-retry`,
                keywords: [singleUrl],
                lang: 'es',
                lat: String(params.lat),
                lon: String(params.lng),
                zoom: limits.zoom,
                radius: limits.effectiveRadiusMeters,
                depth: 1,
                email: false,
                fast_mode: false,
                max_time: 120,
              },
            });
            mergeEnrichedList(singleRows);
          } catch {
            // Degradación segura si una ficha individual falla
          }
        }
      }
    }
  }

  const finalPlaces = filterPlacesWithinRadius(
    deduplicateScrapedPlaces(validatedPlaces),
    params.lat,
    params.lng,
    limits.effectiveRadiusMeters,
  );

  if (explicitKeywords.length === 0) {
    return finalPlaces;
  }

  const filterTerms = Array.from(
    new Set(
      [...(params.categories ?? []), ...(params.extraTags ?? [])]
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    ),
  );

  return finalPlaces.map((place) => {
    const haystack = [
      place.name,
      place.category,
      ...(place.secondary_categories ?? []),
      place.description_raw ?? '',
      ...(place.google_reviews ?? []).map((r) => r.comment),
    ]
      .join(' ')
      .toLowerCase();

    const matchedTerms = filterTerms.filter((term) => haystack.includes(term));
    if (matchedTerms.length === 0) return place;
    return {
      ...place,
      raw_payload: {
        ...(place.raw_payload ?? {}),
        rubro_matches: matchedTerms,
      },
    };
  });
}
