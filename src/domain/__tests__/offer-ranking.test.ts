import { describe, expect, it } from 'vitest';
import { DEFAULT_WEEKLY_SCHEDULE } from '../constants';
import {
  buildWhatsAppUrl,
  createUniqueSlug,
  generateCouponCode,
  normalizeVenezuelanPhone,
  rankActiveOffers,
} from '../offer-ranking';
import type { Business, Offer } from '../types';

const NOW = new Date('2026-11-29T20:00:00Z'); // 16:00 Caracas

function makeBusiness(id: string, plan: Business['plan'], status: Business['status'] = 'active'): Business {
  return {
    id,
    slug: `biz-${id}`,
    owner_id: null,
    name: `Comercio ${id}`,
    tagline: 'Servicio en Catia',
    description: 'Descripción de prueba',
    category: 'barberias-estetica',
    sector: 'bulevar-catia',
    landmark_reference: 'Frente al Bulevar',
    whatsapp_phone: '584141234567',
    cover_image_url: 'https://example.com/img.jpg',
    gallery_urls: [],
    payment_methods: ['pago-movil'],
    has_delivery: false,
    schedule: DEFAULT_WEEKLY_SCHEDULE,
    welcome_message: 'Hola',
    plan,
    is_verified: true,
    has_aipos_express: false,
    status,
    services: [],
    created_at: '2026-11-20T12:00:00-04:00',
    updated_at: '2026-11-20T12:00:00-04:00',
  };
}

function makeOffer(overrides: Partial<Offer>): Offer {
  return {
    id: 'off-1',
    business_id: 'free',
    title: 'Promo test',
    description: 'Detalles',
    badge_label: '2x1 HOY',
    image_url: 'https://example.com/offer.jpg',
    coupon_code: 'ENCATIA-ABCD',
    moderation_status: 'approved',
    is_active: true,
    is_boosted: false,
    boost_expires_at: null,
    priority_weight: 0,
    expires_at: '2026-12-05T23:59:00-04:00',
    created_at: '2026-11-28T10:00:00-04:00',
    ...overrides,
  };
}

describe('offer-ranking and local domain utilities', () => {
  it('ranks offers strictly as Active Boost > VIP > Comercio > Free and filters expired/pending', () => {
    const businesses = [
      makeBusiness('free', 'free'),
      makeBusiness('comercio', 'comercio'),
      makeBusiness('vip', 'vip'),
      makeBusiness('paused', 'vip', 'paused'),
    ];

    const offers: Offer[] = [
      makeOffer({ id: 'free-offer', business_id: 'free' }),
      makeOffer({ id: 'comercio-offer', business_id: 'comercio' }),
      makeOffer({ id: 'vip-offer', business_id: 'vip' }),
      makeOffer({
        id: 'boosted-free',
        business_id: 'free',
        is_boosted: true,
        boost_expires_at: '2026-12-01T10:00:00-04:00',
      }),
      // Expired boost should NOT outrank VIP (Review Focus #2)
      makeOffer({
        id: 'expired-boost-comercio',
        business_id: 'comercio',
        is_boosted: true,
        boost_expires_at: '2026-11-29T10:00:00-04:00',
        created_at: '2026-11-29T09:00:00-04:00',
      }),
      // Pending moderation MUST be excluded
      makeOffer({ id: 'pending-vip', business_id: 'vip', moderation_status: 'pending' }),
      // Expired offer MUST be excluded
      makeOffer({ id: 'expired-offer', business_id: 'vip', expires_at: '2026-11-28T23:59:00-04:00' }),
      // Paused business MUST be excluded
      makeOffer({ id: 'paused-biz-offer', business_id: 'paused' }),
    ];

    const ranked = rankActiveOffers(offers, businesses, NOW);
    expect(ranked.map((o) => o.id)).toEqual([
      'boosted-free',
      'vip-offer',
      'expired-boost-comercio',
      'comercio-offer',
      'free-offer',
    ]);
    expect(ranked[0]?.has_active_boost).toBe(true);
    expect(ranked[2]?.has_active_boost).toBe(false);
  });

  it('normalizes messy Venezuelan phone formats cleanly (Review Focus #3)', () => {
    expect(normalizeVenezuelanPhone('0414-123.45.67')).toBe('584141234567');
    expect(normalizeVenezuelanPhone('+58 412 555 0000')).toBe('584125550000');
    expect(normalizeVenezuelanPhone('4161112233')).toBe('584161112233');
    expect(normalizeVenezuelanPhone('+58 0424-777-8899')).toBe('584247778899');
    expect(buildWhatsAppUrl('0414-1234567', 'Hola enCatia')).toBe(
      'https://wa.me/584141234567?text=Hola%20enCatia',
    );
  });

  it('generates collision-free slugs for duplicate business names (Review Focus #5)', () => {
    expect(createUniqueSlug('Barbería El Bulevar', [])).toBe('barberia-el-bulevar');
    expect(createUniqueSlug('Barbería El Bulevar', ['barberia-el-bulevar'])).toBe(
      'barberia-el-bulevar-2',
    );
    expect(
      createUniqueSlug('Barbería El Bulevar', ['barberia-el-bulevar', 'barberia-el-bulevar-2']),
    ).toBe('barberia-el-bulevar-3');
  });

  it('generates readable verifiable coupon codes', () => {
    const code = generateCouponCode();
    expect(code).toMatch(/^ENCATIA-[A-HJ-NP-Z2-9]{4}$/);
  });
});
