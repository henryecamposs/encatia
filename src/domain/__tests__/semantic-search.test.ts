// Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas)
import { describe, expect, it } from 'vitest';
import {
  detectSearchIntent,
  extractPriceNumber,
  formatOfferPriceDisplay,
  formatPhoneDisplay,
  matchesOfferSemanticQuery,
  offerHasNoInitial,
  scoreBusinessSemanticMatch,
} from '../semantic-search';
import type { Business, RankedOffer } from '../types';

function makeBiz(overrides: Partial<Business> = {}): Business {
  return {
    id: 'biz-test',
    slug: 'biz-test',
    owner_id: null,
    name: 'Negocio Demo',
    category: 'comida',
    sector: 'plaza-sucre',
    tagline: 'Atención inmediata',
    description: 'Local en Plaza Sucre',
    landmark_reference: 'Frente a Plaza Sucre',
    whatsapp_phone: '584141234567',
    payment_methods: ['pago-movil'],
    has_delivery: false,
    has_aipos_express: false,
    is_verified: true,
    plan: 'comercio',
    status: 'active',
    cover_image_url: '/brand/default-cover-1x1.png',
    gallery_urls: [],
    services: [],
    schedule: {
      mon: { open: '08:00', close: '20:00' },
      tue: { open: '08:00', close: '20:00' },
      wed: { open: '08:00', close: '20:00' },
      thu: { open: '08:00', close: '20:00' },
      fri: { open: '08:00', close: '20:00' },
      sat: { open: '08:00', close: '20:00' },
      sun: { open: '08:00', close: '20:00', closed: true },
    },
    welcome_message: 'Hola',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('semantic-search (flujo < 3s lenguaje natural venezolano)', () => {
  it('extracts intent flags from natural Venezuelan queries', () => {
    const noInit = detectSearchIntent(
      'donde puedo pagar con cashea y ahorrarme el pago inicial',
    );
    expect(noInit.requiresCashea).toBe(true);
    expect(noInit.requiresNoInitial).toBe(true);

    const cheap = detectSearchIntent('pollos mas economicos');
    expect(cheap.prefersCheapest).toBe(true);
    expect(cheap.coreTokens).toContain('pollos');

    const drink = detectSearchIntent('donde bebo con cashea');
    expect(drink.requiresCashea).toBe(true);
    expect(drink.isDrinkQuery).toBe(true);

    const groom = detectSearchIntent('peluqueria con descuentos');
    expect(groom.isHumanGroomingOnly).toBe(true);
    expect(groom.prefersDiscount).toBe(true);
  });

  it('excludes pet grooming when searching for human hair salon', () => {
    const petSalon = makeBiz({
      name: 'Tus Consentidos Pets',
      category: 'barberias-estetica',
      tagline: 'Peluquería canina y baño de perros',
    });
    const humanSalon = makeBiz({
      name: 'Barbería El Bulevar',
      category: 'barberias-estetica',
      tagline: 'Corte de cabello y barba',
    });

    expect(scoreBusinessSemanticMatch(petSalon, 'peluqueria con descuentos')).toBe(0);
    expect(scoreBusinessSemanticMatch(humanSalon, 'peluqueria con descuentos')).toBeGreaterThan(0);
  });

  it('matches headlight repair query to automotive workshops and filters cashea strictly', () => {
    const electroauto = makeBiz({
      name: 'Electroauto Los Flores',
      category: 'talleres',
      tagline: 'Pulitura de faros, luces y alternadores',
      payment_methods: ['pago-movil', 'cashea'],
    });
    const bakery = makeBiz({
      name: 'Panadería Central',
      category: 'comida',
      tagline: 'Pan recién horneado',
      payment_methods: ['pago-movil'],
    });

    expect(scoreBusinessSemanticMatch(electroauto, 'repara faros del carro')).toBeGreaterThan(0);
    expect(scoreBusinessSemanticMatch(bakery, 'repara faros del carro')).toBe(0);
    expect(scoreBusinessSemanticMatch(bakery, 'donde bebo con cashea')).toBe(0);
  });

  it('parses USD prices, detects 0% initial offers, and formats Venezuelan phones', () => {
    expect(extractPriceNumber('$7.99')).toBe(7.99);
    expect(extractPriceNumber('Desde $12,50')).toBe(12.5);
    expect(extractPriceNumber('Cupón 2x1')).toBeNull();
    expect(formatPhoneDisplay('584149040334')).toBe('0414-904 03 34');
    expect(
      formatOfferPriceDisplay({
        title: '0% inicial con Cashea',
        description: 'Sin pago inicial',
        badge_label: 'NO PAGUES HOY',
        price_label: '0',
      }).text,
    ).toBe('0% inicial');
    expect(
      formatOfferPriceDisplay({
        title: 'Pollo asado solo',
        description: 'Entero',
        badge_label: 'HOY',
        price_label: '7.99$',
      }).text,
    ).toBe('$7.99');

    const casheaOffer: RankedOffer = {
      id: 'off-1',
      business_id: 'biz-1',
      title: 'Come hoy y paga el año que viene',
      description: 'Cashea 0% inicial',
      badge_label: 'NO PAGUES HOY',
      price_label: '0% inicial',
      image_url: '',
      coupon_code: 'ZERO',
      moderation_status: 'approved',
      is_active: true,
      is_boosted: false,
      boost_expires_at: null,
      priority_weight: 10,
      expires_at: new Date(Date.now() + 86400_000).toISOString(),
      created_at: new Date().toISOString(),
      effective_priority: 200,
      has_active_boost: false,
      business: {
        id: 'biz-1',
        slug: 'el-campanario',
        name: 'El Campanario',
        sector: 'plaza-sucre',
        category: 'comida',
        whatsapp_phone: '584141112233',
        plan: 'vip',
        is_verified: true,
        landmark_reference: 'Plaza Sucre',
        services: [],
        cover_image_url: '/brand/default-cover-1x1.png',
        tagline: 'Pollos asados en Plaza Sucre',
        schedule: makeBiz().schedule,
        payment_methods: ['cashea', 'pago-movil'],
      },
    };

    expect(offerHasNoInitial(casheaOffer)).toBe(true);
    expect(
      matchesOfferSemanticQuery(
        casheaOffer,
        'donde puedo pagar con cashea y ahorrarme el pago inicial',
      ),
    ).toBe(true);
  });
});
