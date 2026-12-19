import { BUSINESS_PLANS } from './constants';
import { isExpiredTimestamp } from './time-caracas';
import type { Business, Offer, RankedOffer } from './types';

export const BOOST_PRIORITY_BONUS = 1000;

/**
 * Un comercio es visible en el directorio público si está activo,
 * o si está "en observación" (pending) dentro de su período de gracia de 3 días.
 */
export function isBusinessVisiblePublicly(biz: Business, now: Date = new Date()): boolean {
  if (biz.status === 'active') return true;
  if (biz.status === 'pending' && biz.trial_expires_at) {
    return !isExpiredTimestamp(biz.trial_expires_at, now);
  }
  return false;
}

/**
 * Ordenamiento determinístico de "OFERTAS CALIENTES HOY":
 * 1) Solo ofertas aprobadas en moderación, activas, no vencidas y de comercios visibles (activos o en gracia 3d).
 * 2) Puntaje efectivo: Boost vigente (+1000) + Plan (VIP 500, Comercio 200, Free 50) + priority_weight.
 * 3) Desempate: created_at más reciente primero.
 */
export function rankActiveOffers(
  offers: Offer[],
  businesses: Business[],
  now: Date = new Date(),
): RankedOffer[] {
  const businessMap = new Map<string, Business>();
  for (const biz of businesses) {
    if (isBusinessVisiblePublicly(biz, now)) {
      businessMap.set(biz.id, biz);
    }
  }

  const ranked: RankedOffer[] = [];

  for (const offer of offers) {
    if (offer.moderation_status !== 'approved') continue;
    if (!offer.is_active) continue;
    if (isExpiredTimestamp(offer.expires_at, now)) continue;

    const biz = businessMap.get(offer.business_id);
    if (!biz) continue;

    const hasActiveBoost =
      offer.is_boosted && !isExpiredTimestamp(offer.boost_expires_at, now);

    const planBase = BUSINESS_PLANS[biz.plan].priorityBase;
    const clampedWeight = Math.max(0, Math.min(100, offer.priority_weight || 0));
    const effectivePriority =
      (hasActiveBoost ? BOOST_PRIORITY_BONUS : 0) + planBase + clampedWeight;

    ranked.push({
      ...offer,
      business: {
        id: biz.id,
        slug: biz.slug,
        name: biz.name,
        sector: biz.sector,
        category: biz.category,
        whatsapp_phone: biz.whatsapp_phone,
        plan: biz.plan,
        is_verified: biz.is_verified,
        landmark_reference: biz.landmark_reference,
        zone_id: biz.zone_id,
        tags: biz.tags,
        services: biz.services,
        likes_count: biz.likes_count,
        baseline_rating: biz.baseline_rating,
        baseline_reviews_count: biz.baseline_reviews_count,
        public_visibility: biz.public_visibility,
        latitude: biz.latitude,
        longitude: biz.longitude,
        schedule: biz.schedule,
        payment_methods: biz.payment_methods,
        cover_image_url: biz.cover_image_url,
        tagline: biz.tagline,
      },
      effective_priority: effectivePriority,
      has_active_boost: hasActiveBoost,
    });
  }

  return ranked.sort((a, b) => {
    if (b.effective_priority !== a.effective_priority) {
      return b.effective_priority - a.effective_priority;
    }
    return Date.parse(b.created_at) - Date.parse(a.created_at);
  });
}

/**
 * Normaliza números telefónicos venezolanos sucios (ej. "0414-123.45.67", "+58 412 555 0000", "4161112233")
 * al formato internacional limpio requerido por wa.me ("584XXXXXXXXX").
 */
export function normalizeVenezuelanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';

  // Ya viene con prefijo 58 + 10 dígitos (ej. 584141234567)
  if (digits.startsWith('58') && digits.length === 12) {
    return digits;
  }

  // Viene con 5804... (usuario pegó +58 0414...)
  if (digits.startsWith('580') && digits.length === 13) {
    return `58${digits.slice(3)}`;
  }

  // Formato local venezolano con 0 inicial (ej. 04141234567 o 02121234567)
  if (digits.startsWith('0') && digits.length === 11) {
    return `58${digits.slice(1)}`;
  }

  // Formato sin 0 inicial (10 dígitos, ej. 4141234567)
  if (digits.length === 10 && (digits.startsWith('4') || digits.startsWith('2'))) {
    return `58${digits}`;
  }

  return digits;
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const normalized = normalizeVenezuelanPhone(phone);
  const encoded = encodeURIComponent(text.trim());
  return `https://wa.me/${normalized}?text=${encoded}`;
}

const COUPON_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateCouponCode(): string {
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    const idx = Math.floor(Math.random() * COUPON_ALPHABET.length);
    suffix += COUPON_ALPHABET[idx] ?? 'X';
  }
  return `ENCATIA-${suffix}`;
}

export function generateMerchantPin(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return String(num);
}

export function slugifyText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function createUniqueSlug(name: string, existingSlugs: string[]): string {
  const base = slugifyText(name) || 'comercio-catia';
  const existingSet = new Set(existingSlugs.map((s) => s.toLowerCase()));
  if (!existingSet.has(base)) {
    return base;
  }

  let counter = 2;
  while (existingSet.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}
