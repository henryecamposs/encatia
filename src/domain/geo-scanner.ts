// Fecha y hora: 2026-12-01 10:04:40-04:00 (America/Caracas)
import { CATIA_SECTORS, DEFAULT_WEEKLY_SCHEDULE } from './constants';
import { normalizeVenezuelanPhone } from './offer-ranking';
import type { CreateBusinessInput } from '@/data/repository';
import type {
  BusinessCategory,
  CatiaSector,
  DayKey,
  DetectedPromoSignal,
  GeoAnchor,
  GeoBlock,
  GeoSector,
  GeoState,
  LeadTier,
  MigrateRawBusinessOverrides,
  NearestAnchorRef,
  PaymentMethod,
  RawBusiness,
  ResolvedTenantContext,
  WeeklySchedule,
  ZoneBounds,
  ZoneConfig,
} from './types';

const AGGREGATOR_HOSTS = [
  'linktr.ee',
  'bio.link',
  'beacons.ai',
  'taplink.cc',
  'wa.me',
  'api.whatsapp.com',
  'instagram.com',
  'tiktok.com',
  'facebook.com',
];

const SIGNAL_RULES: Array<{
  group: 'payment' | 'service' | 'promo';
  canonical: string;
  regex: RegExp;
}> = [
    // Pagos
    { group: 'payment', canonical: 'cashea', regex: /\bcashea\b/i },
    { group: 'payment', canonical: 'krece', regex: /\bkrece\b/i },
    { group: 'payment', canonical: 'pago-movil', regex: /\bpago\s*movil\b/i },
    { group: 'payment', canonical: 'zelle', regex: /\bzelle\b/i },
    { group: 'payment', canonical: 'binance', regex: /\b(binance|usdt)\b/i },
    { group: 'payment', canonical: 'bcv', regex: /\b(tasa\s*)?bcv\b/i },
    { group: 'payment', canonical: 'divisas', regex: /\b(divisas|efectivo\s*\$|dolares)\b/i },
    { group: 'payment', canonical: 'punto', regex: /\bpunto(\s+de\s+venta)?\b/i },
    // Servicios
    { group: 'service', canonical: 'delivery', regex: /\b(delivery|motorizado)\b/i },
    { group: 'service', canonical: 'envios', regex: /\benvios?\b/i },
    { group: 'service', canonical: 'pick-up', regex: /\b(pick\s*-?\s*up|retiro\s+en\s+tienda)\b/i },
    { group: 'service', canonical: '24-horas', regex: /\b(24\s*horas|24h|24\/7)\b/i },
    {
      group: 'service',
      canonical: 'mayor-y-detal',
      regex: /\b(mayor\s+y\s+detal|al\s+mayor|por\s+mayor)\b/i,
    },
    // Promociones
    { group: 'promo', canonical: '2x1', regex: /\b2\s*x\s*1\b/i },
    { group: 'promo', canonical: '3x2', regex: /\b3\s*x\s*2\b/i },
    { group: 'promo', canonical: 'combo', regex: /\bcombos?\b/i },
    { group: 'promo', canonical: 'oferta', regex: /\bofertas?\b/i },
    { group: 'promo', canonical: 'promo', regex: /\bpromos?(cion(es)?)?\b/i },
    { group: 'promo', canonical: 'descuento', regex: /\bdescuentos?\b/i },
    {
      group: 'promo',
      canonical: 'porcentaje',
      regex: /(-\s*\d{1,2}\s*%|\b\d{1,2}\s*%\s*(off|desc|descuento|menos))/i,
    },
    { group: 'promo', canonical: 'gratis', regex: /\bgratis\b/i },
    { group: 'promo', canonical: 'regalo', regex: /\b(regalos?|obsequios?)\b/i },
  ];

export function stripAccentsLower(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function hasOwnWebsiteDomain(website?: string | null): boolean {
  if (!website || !website.trim()) return false;
  const raw = website.trim().includes('://') ? website.trim() : `https://${website.trim()}`;
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!host || !host.includes('.')) return false;
    return !AGGREGATOR_HOSTS.some((agg) => host === agg || host.endsWith(`.${agg}`));
  } catch {
    return false;
  }
}

export function extractCommercialSignals(
  text: string | undefined | null,
  source: DetectedPromoSignal['source'] = 'bio',
  nowIso: string = new Date().toISOString(),
): { keywords: string[]; promos: DetectedPromoSignal[] } {
  if (!text || !text.trim()) {
    return { keywords: [], promos: [] };
  }

  const clean = stripAccentsLower(text);
  const keywords: string[] = [];
  const promos: DetectedPromoSignal[] = [];

  for (const rule of SIGNAL_RULES) {
    const match = rule.regex.exec(clean);
    if (!match) continue;
    if (!keywords.includes(rule.canonical)) {
      keywords.push(rule.canonical);
    }
    if (rule.group === 'promo') {
      const start = Math.max(0, match.index - 25);
      const end = Math.min(text.length, match.index + match[0].length + 45);
      promos.push({
        keyword: rule.canonical,
        snippet: text.slice(start, end).replace(/\s+/g, ' ').trim(),
        source,
        captured_at: nowIso,
      });
    }
  }

  return { keywords, promos };
}

export function calculateLeadTier(params: {
  instagramFollowers?: number | null;
  reviewsCount?: number;
  detectedPromosCount?: number;
  website?: string | null;
  hasValidWhatsapp?: boolean;
  detectedKeywords?: string[];
  isGbpClaimed?: boolean | null;
}): { lead_tier: LeadTier; lead_score: number } {
  const followers = params.instagramFollowers ?? 0;
  const reviews = params.reviewsCount ?? 0;
  const promosCount = params.detectedPromosCount ?? 0;
  const ownWebsite = hasOwnWebsiteDomain(params.website);
  const kws = new Set(params.detectedKeywords ?? []);

  let tier: LeadTier = 'C';
  if (followers > 10_000 || reviews > 100) {
    tier = 'A';
  } else if ((followers >= 1_000 && followers <= 10_000) || (promosCount > 0 && !ownWebsite)) {
    tier = 'B';
  }

  let score = 0;
  if (params.hasValidWhatsapp) score += 25;
  if (followers > 0) score += followers >= 1_000 ? 20 : 10;
  if (['cashea', 'krece', 'pago-movil', 'binance', 'zelle'].some((k) => kws.has(k))) {
    score += 15;
  }
  if (promosCount > 0) score += 15;
  if (reviews >= 20) score += 15;
  else if (reviews > 0) score += 8;
  if (params.isGbpClaimed === false) score += 10;

  return { lead_tier: tier, lead_score: Math.min(100, score) };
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

export function computeNearestAnchorsLocal(
  lat: number,
  lng: number,
  anchors: GeoAnchor[],
  radiusMeters = 300,
  limit = 2,
): NearestAnchorRef[] {
  return anchors
    .filter((a) => a.is_active)
    .map((a) => ({
      anchor_id: a.id,
      name: a.name,
      anchor_type: a.anchor_type,
      distance_m: Math.round(haversineMeters(lat, lng, a.latitude, a.longitude)),
    }))
    .filter((item) => item.distance_m <= radiusMeters)
    .sort((a, b) => a.distance_m - b.distance_m)
    .slice(0, limit);
}

/**
 * Convierte direcciones crudas de Google Maps / Gosom (incluyendo JSON `{borough, street, city, state}`
 * o prefijos Plus Code tipo `G379+GR2, ...`) en texto legible para cualquier usuario.
 */
export function formatHumanAddress(rawAddress?: string | null): string {
  const trimmed = (rawAddress ?? '').trim();
  if (!trimmed) return '';

  let text = trimmed;
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        street?: string;
        borough?: string;
        city?: string;
        state?: string;
      };
      const parts = [parsed.street, parsed.borough, parsed.city, parsed.state]
        .map((p) => (typeof p === 'string' ? p.trim() : ''))
        .filter(Boolean);
      if (parts.length > 0) {
        text = parts.join(', ');
      }
    } catch {
      // mantener texto original si no es JSON válido
    }
  }

  // Quitar Plus Code al inicio si hay dirección real después (ej. "G379+GR2, Av. Sucre" -> "Av. Sucre")
  const withoutPlusCode = text.replace(/^[A-Z0-9]{4}\+[A-Z0-9]{2,4}[\s,]+/i, '').trim();
  return withoutPlusCode || text;
}

export function buildLandmarkReferenceFromAnchors(
  anchors: NearestAnchorRef[],
  sectorSlug: string,
  addressRaw?: string,
): string {
  if (anchors.length >= 2) {
    return `A ${anchors[0]!.distance_m}m de ${anchors[0]!.name} y a ${anchors[1]!.distance_m}m de ${anchors[1]!.name}`;
  }
  if (anchors.length === 1) {
    return `Cerca de ${anchors[0]!.name} (a ${anchors[0]!.distance_m}m)`;
  }
  const cleanAddress = formatHumanAddress(addressRaw);
  if (cleanAddress) {
    return cleanAddress;
  }
  return `Sector ${sectorSlug}`;
}

/**
 * Similitud trigram/Dice normalizada (0..1) equivalente a pg_trgm similarity().
 */
export function computeNameSimilarity(a: string, b: string): number {
  const clean = (s: string) =>
    stripAccentsLower(s)
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const sa = `  ${clean(a)} `;
  const sb = `  ${clean(b)} `;
  if (sa.trim() === sb.trim()) return 1;
  if (sa.length < 3 || sb.length < 3) return 0;

  const trigrams = (str: string) => {
    const set = new Set<string>();
    for (let i = 0; i <= str.length - 3; i += 1) {
      set.add(str.slice(i, i + 3));
    }
    return set;
  };

  const ta = trigrams(sa);
  const tb = trigrams(sb);
  let shared = 0;
  for (const gram of ta) {
    if (tb.has(gram)) shared += 1;
  }
  return (2 * shared) / (ta.size + tb.size);
}

export function areRawBusinessesDuplicate(
  existing: Pick<RawBusiness, 'place_id' | 'name' | 'latitude' | 'longitude'>,
  candidate: Pick<RawBusiness, 'place_id' | 'name' | 'latitude' | 'longitude'>,
): boolean {
  if (existing.place_id && candidate.place_id && existing.place_id === candidate.place_id) {
    return true;
  }
  const distMeters = haversineMeters(
    existing.latitude,
    existing.longitude,
    candidate.latitude,
    candidate.longitude,
  );
  if (distMeters >= 15) return false;
  return computeNameSimilarity(existing.name, candidate.name) > 0.85;
}

/**
 * Builds exact N m x N m square bounds (±sideMeters/2 from center) without overlap.
 */
export function buildSquareBounds(
  centerLat: number,
  centerLng: number,
  sideMeters = 100,
): ZoneBounds {
  const clamped = Number.isFinite(sideMeters) ? Math.min(1000, Math.max(50, sideMeters)) : 100;
  const halfMeters = clamped / 2;
  const halfLat = halfMeters / 110_574;
  const latRad = (centerLat * Math.PI) / 180;
  const halfLng = halfMeters / (111_320 * Math.max(0.25, Math.cos(latRad)));
  return {
    north: Number((centerLat + halfLat).toFixed(6)),
    south: Number((centerLat - halfLat).toFixed(6)),
    east: Number((centerLng + halfLng).toFixed(6)),
    west: Number((centerLng - halfLng).toFixed(6)),
  };
}

/**
 * Builds exact 100m x 100m square bounds (±50m from center) without overlap.
 */
export function buildSquare100x100Bounds(centerLat: number, centerLng: number): ZoneBounds {
  return buildSquareBounds(centerLat, centerLng, 100);
}

/**
 * Finds the best geo-anchor located inside the given square bounds to auto-name a block.
 */
export function findAnchorInsideBounds(bounds: ZoneBounds, anchors: GeoAnchor[]): GeoAnchor | undefined {
  return anchors.find(
    (anchor) =>
      anchor.latitude >= bounds.south &&
      anchor.latitude <= bounds.north &&
      anchor.longitude >= bounds.west &&
      anchor.longitude <= bounds.east,
  );
}

export function generateSectorGridBlocks(
  sector: GeoSector,
  stepMeters = 100,
  anchors: GeoAnchor[] = [],
): GeoBlock[] {
  // Always enforce 100m x 100m non-overlapping square cells
  void stepMeters;
  const safeStep = 100;
  const midLatRad = (((sector.bounds.north + sector.bounds.south) / 2) * Math.PI) / 180;
  const latStep = safeStep / 110_574;
  const lngStep = safeStep / (111_320 * Math.max(0.25, Math.cos(midLatRad)));
  const prefix = sector.slug
    .split('-')
    .map((p) => p[0]?.toUpperCase() ?? 'B')
    .join('')
    .slice(0, 3);

  const sectorAnchors = anchors.filter(
    (a) => a.sector_id === sector.id || a.zone_id === sector.zone_id,
  );

  const blocks: GeoBlock[] = [];
  let row = 1;
  for (let lat = sector.bounds.south + latStep / 2; lat <= sector.bounds.north; lat += latStep) {
    let col = 1;
    for (let lng = sector.bounds.west + lngStep / 2; lng <= sector.bounds.east; lng += lngStep) {
      const code = `${prefix}-R${String(row).padStart(2, '0')}-C${String(col).padStart(2, '0')}`;
      const centerLat = Number(lat.toFixed(6));
      const centerLng = Number(lng.toFixed(6));
      const bounds: ZoneBounds = {
        north: Number((lat + latStep / 2).toFixed(6)),
        south: Number((lat - latStep / 2).toFixed(6)),
        east: Number((lng + lngStep / 2).toFixed(6)),
        west: Number((lng - lngStep / 2).toFixed(6)),
      };
      const insideAnchor = findAnchorInsideBounds(bounds, sectorAnchors);
      blocks.push({
        id: `blk-${sector.slug}-${code.toLowerCase()}`,
        sector_id: sector.id,
        zone_id: sector.zone_id,
        code,
        label: insideAnchor
          ? `${code} · ${insideAnchor.name}`
          : `Cuadra ${code} · ${sector.short_label}`,
        center_lat: centerLat,
        center_lng: centerLng,
        radius_m: safeStep,
        bounds,
        is_manual: false,
        last_scanned_at: null,
        raw_count: 0,
      });
      col += 1;
    }
    row += 1;
  }
  return blocks;
}

export function mapRawCategoryToBusinessCategory(rawCategory: string): BusinessCategory {
  const c = stripAccentsLower(rawCategory);
  if (/(taller|mecanic|auto_repair|latoner|caucher|electroauto)/.test(c)) return 'talleres';
  if (/(barber|peluquer|salon|estetica|beauty|spa|unas)/.test(c)) return 'barberias-estetica';
  if (/(restauran|panader|comida|bakery|cafe|areper|pizz|pollo)/.test(c)) return 'comida';
  if (/(tecnic|celular|electron|comput|refrigeracion|reparacion)/.test(c)) {
    return 'tecnicos-reparacion';
  }
  if (/(repuesto|ferreter|hardware|autopart|tornill|pintura)/.test(c)) return 'repuestos';
  if (/(farmac|salud|clinic|odont|optic|laboratorio|pharmacy)/.test(c)) return 'salud-farmacia';
  if (/(cerrajer|plomer|costur|tapicer|hogar|lavander)/.test(c)) return 'hogar-servicios';
  return 'comercio-general';
}

export function parseGbpScheduleToWeeklySchedule(
  rawHours?: Record<string, string>,
): WeeklySchedule {
  if (!rawHours || Object.keys(rawHours).length === 0) {
    return { ...DEFAULT_WEEKLY_SCHEDULE };
  }
  const schedule: WeeklySchedule = structuredClone(DEFAULT_WEEKLY_SCHEDULE);
  const keys: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

  for (const key of keys) {
    const val = rawHours[key];
    if (!val) continue;
    if (/cerrado|closed/i.test(val)) {
      schedule[key] = { open: '08:00', close: '18:00', closed: true };
      continue;
    }
    const match = /(\d{1,2}:\d{2})\s*[-–a]\s*(\d{1,2}:\d{2})/.exec(val);
    if (match) {
      schedule[key] = {
        open: match[1]!.padStart(5, '0'),
        close: match[2]!.padStart(5, '0'),
      };
    }
  }
  return schedule;
}

export function buildBusinessInputFromRaw(
  raw: RawBusiness,
  overrides?: MigrateRawBusinessOverrides,
): CreateBusinessInput {
  const kws = new Set(raw.detected_keywords);
  const paymentMethods: PaymentMethod[] = [];
  if (kws.has('pago-movil') || kws.has('bcv')) paymentMethods.push('pago-movil');
  if (kws.has('cashea')) paymentMethods.push('cashea');
  if (kws.has('punto')) paymentMethods.push('punto');
  if (kws.has('divisas')) paymentMethods.push('efectivo-usd');
  if (kws.has('zelle')) paymentMethods.push('zelle');
  if (kws.has('binance')) paymentMethods.push('binance');
  if (paymentMethods.length === 0) paymentMethods.push('pago-movil');

  const tags: string[] = [];
  if (kws.has('24-horas')) tags.push('24 horas');
  if (kws.has('mayor-y-detal')) tags.push('Precios al mayor');
  if (kws.has('delivery') || kws.has('envios')) tags.push('Servicio a domicilio');
  if (kws.has('cashea')) tags.push('Acepta Cashea');
  if (kws.has('krece')) tags.push('Acepta Krece');

  const knownCatiaSectors = new Set(CATIA_SECTORS.map((s) => s.value));
  const resolvedSector: CatiaSector =
    overrides?.sector ??
    (knownCatiaSectors.has(raw.sector_slug as CatiaSector)
      ? (raw.sector_slug as CatiaSector)
      : 'otro');

  const suggestedPlan =
    overrides?.plan ?? (raw.lead_tier === 'A' ? 'vip' : raw.lead_tier === 'B' ? 'comercio' : 'free');

  const category = overrides?.category ?? raw.suggested_category ?? mapRawCategoryToBusinessCategory(raw.category);
  const cleanPhone = normalizeVenezuelanPhone(
    overrides?.whatsapp_phone || raw.whatsapp_e164 || raw.phone_raw || '',
  );

  return {
    state_id: raw.state_id,
    zone_id: raw.zone_id,
    sector_id: raw.sector_id,
    block_id: raw.block_id,
    name: raw.name,
    tagline: `${raw.category} en ${raw.sector_slug.replace(/-/g, ' ')}`.slice(0, 115),
    description:
      raw.description_raw?.trim() ||
      raw.detected_promos[0]?.snippet ||
      `Comercio perfilado en ${raw.landmark_reference || raw.address_raw}. Contáctanos directo por WhatsApp.`,
    category,
    sector: resolvedSector,
    custom_sector:
      resolvedSector === 'otro' ? overrides?.custom_sector || raw.sector_slug : overrides?.custom_sector,
    tags,
    landmark_reference:
      overrides?.landmark_reference?.trim() ||
      raw.landmark_reference ||
      buildLandmarkReferenceFromAnchors(raw.nearest_anchors, raw.sector_slug, raw.address_raw),
    maps_url: raw.google_maps_url || undefined,
    latitude: raw.latitude,
    longitude: raw.longitude,
    whatsapp_phone: cleanPhone,
    cover_image_url: raw.photos_urls?.[0] || undefined,
    gallery_urls: raw.photos_urls?.slice(1) ?? [],
    payment_methods: paymentMethods,
    has_delivery: kws.has('delivery') || kws.has('envios'),
    schedule: parseGbpScheduleToWeeklySchedule(raw.opening_hours_raw),
    welcome_message: `¡Hola! Gracias por escribirnos desde enCatia (${raw.name}). ¿En qué te ayudamos hoy?`,
    plan: suggestedPlan === 'vip' || suggestedPlan === 'comercio' ? 'free' : suggestedPlan,
    is_verified: overrides?.is_verified ?? false,
    has_aipos_express: false,
    status: overrides?.status ?? 'active',
    social_profiles:
      raw.website || raw.instagram_handle || raw.tiktok_url
        ? {
          website_url: raw.website || undefined,
          instagram_handle: raw.instagram_handle || undefined,
          instagram_followers: raw.instagram_followers || undefined,
          tiktok_handle: raw.tiktok_url || undefined,
        }
        : undefined,
    baseline_rating: raw.rating,
    baseline_reviews_count: raw.reviews_count ?? 0,
    google_reviews: raw.google_reviews ?? [],
    google_reviews_per_rating: raw.reviews_per_rating ?? {},
    google_maps_reviews_url: raw.reviews_link,
  };
}

/**
 * Resuelve el modo Multi-Tenant según el hostname o parámetros (?zona= / ?estado= / ?hub=nacional):
 * - 'national': esmasbarato.com -> abre selector nacional
 * - 'state': encaracas.esmasbarato.com -> abre modal zonas del estado + select de zonas en barra superior
 * - 'zone': encatia.esmasbarato.com -> sin modal automático + select de sectores en barra superior
 */
export function resolveTenantContext(
  hostname: string,
  states: GeoState[],
  zones: ZoneConfig[],
  zoneSlugOverride?: string | null,
  stateSlugOverride?: string | null,
): ResolvedTenantContext {
  const cleanHost = hostname.toLowerCase().trim();

  if (zoneSlugOverride) {
    const z = zones.find((item) => item.slug === zoneSlugOverride);
    if (z) {
      const st = states.find((s) => s.id === z.state_id) ?? states[0] ?? null;
      return {
        mode: 'zone',
        activeState: st,
        activeZone: z,
        availableZonesInScope: zones.filter((item) => item.state_id === z.state_id),
      };
    }
  }

  if (stateSlugOverride) {
    const st = states.find((s) => s.slug === stateSlugOverride || s.id === stateSlugOverride);
    if (st) {
      const stateZones = zones.filter((z) => z.state_id === st.id);
      return {
        mode: 'state',
        activeState: st,
        activeZone: stateZones[0] ?? zones[0] ?? null,
        availableZonesInScope: stateZones,
      };
    }
  }

  // Dominio raíz nacional esmasbarato.com
  if (cleanHost === 'esmasbarato.com' || cleanHost === 'www.esmasbarato.com') {
    const defaultState = states.find((s) => s.status === 'active') ?? states[0] ?? null;
    const stateZones = defaultState ? zones.filter((z) => z.state_id === defaultState.id) : zones;
    return {
      mode: 'national',
      activeState: defaultState,
      activeZone: stateZones[0] ?? zones[0] ?? null,
      availableZonesInScope: stateZones,
    };
  }

  // Coincidencia con Subdominio de Estado (ej. encaracas.esmasbarato.com)
  const matchedState = states.find(
    (s) =>
      s.subdomain?.toLowerCase() === cleanHost ||
      (s.alt_domains ?? []).some((d) => d.toLowerCase() === cleanHost) ||
      cleanHost === `en${s.slug}.esmasbarato.com`,
  );
  // Verificar primero si coincide exacto con una Zona específica (ej. enmaiquetia vs enlaguaira)
  const matchedZoneExact = zones.find(
    (z) =>
      z.domain.toLowerCase() === cleanHost ||
      cleanHost === `en${z.slug.replace(/-/g, '')}.esmasbarato.com` ||
      cleanHost === `en${z.slug}.esmasbarato.com`,
  );

  if (matchedState && !matchedZoneExact) {
    const stateZones = zones.filter((z) => z.state_id === matchedState.id);
    return {
      mode: 'state',
      activeState: matchedState,
      activeZone: stateZones[0] ?? zones[0] ?? null,
      availableZonesInScope: stateZones,
    };
  }

  // Coincidencia con Subdominio de Zona (ej. encatia.esmasbarato.com, encatia.dpana.com.ve, localhost)
  const byZone =
    matchedZoneExact ??
    zones.find(
      (z) =>
        (z.alt_domains ?? []).some((d) => d.toLowerCase() === cleanHost) ||
        cleanHost.includes(z.slug),
    ) ??
    zones[0] ??
    null;

  const parentState =
    (byZone ? states.find((s) => s.id === byZone.state_id) : null) ?? states[0] ?? null;

  return {
    mode: 'zone',
    activeState: parentState,
    activeZone: byZone,
    availableZonesInScope: parentState
      ? zones.filter((z) => z.state_id === parentState.id)
      : zones,
  };
}


/**
 * Devuelve la URL absoluta de destino cuando se selecciona una zona en producción multi-tenant,
 * o null en entorno local/test para permitir cambio instantáneo en memoria (?zona=).
 */
export function resolveZoneRedirectUrl(
  zone: Pick<ZoneConfig, 'domain' | 'slug'>,
  currentHostname: string = typeof window !== 'undefined' ? window.location.hostname : 'localhost',
  currentPathname: string = typeof window !== 'undefined' ? window.location.pathname : '/',
): string | null {
  const cleanHost = currentHostname.toLowerCase().trim();
  const targetDomain = zone.domain?.toLowerCase().trim();
  if (!targetDomain) return null;

  const isMultiTenantProdHost =
    cleanHost === 'esmasbarato.com' ||
    cleanHost.endsWith('.esmasbarato.com') ||
    cleanHost.endsWith('.dpana.com.ve') ||
    cleanHost.endsWith('.pages.dev');

  if (!isMultiTenantProdHost || cleanHost === targetDomain) {
    return null;
  }

  const safePath = currentPathname && currentPathname !== '/' ? currentPathname : '';
  return `https://${targetDomain}${safePath}`;
}
