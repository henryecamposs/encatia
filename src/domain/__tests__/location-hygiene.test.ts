// Fecha y hora: 2026-12-19 05:46:57-04:00 (America/Caracas)
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HIDDEN_LOCATION_TERMS,
  evaluateLocationHygiene,
  shouldHideLocationPublicly,
} from '../location-hygiene';
import type { Business } from '../types';

function makeBiz(overrides: Partial<Business> = {}): Business {
  return {
    id: 'biz-hyg',
    slug: 'biz-hyg',
    owner_id: null,
    name: 'Comercio Demo',
    tagline: 'Atención local',
    description: '',
    category: 'comida',
    sector: 'plaza-sucre',
    landmark_reference: 'Plaza Sucre',
    whatsapp_phone: '584141234567',
    payment_methods: ['pago-movil'],
    has_delivery: false,
    has_aipos_express: false,
    is_verified: false,
    plan: 'free',
    status: 'active',
    cover_image_url: '/brand/default-cover-1x1.png',
    gallery_urls: [],
    services: [],
    schedule: {
      mon: { open: '08:00', close: '18:00' },
      tue: { open: '08:00', close: '18:00' },
      wed: { open: '08:00', close: '18:00' },
      thu: { open: '08:00', close: '18:00' },
      fri: { open: '08:00', close: '18:00' },
      sat: { open: '08:00', close: '18:00' },
      sun: { open: '08:00', close: '18:00', closed: true },
    },
    welcome_message: 'Hola',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('location-hygiene (filtrado inteligente sin eliminar)', () => {
  it('flags residential houses and missing phones accurately', () => {
    const casaMoncada = makeBiz({
      name: 'casa Moncada',
      tagline: 'Sociedad De Vivienda',
      whatsapp_phone: '',
    });
    const res = evaluateLocationHygiene(casaMoncada, DEFAULT_HIDDEN_LOCATION_TERMS);
    expect(res.isNoPhone).toBe(true);
    expect(res.matchedTerms).toContain('casa');
    expect(res.suggestedHide).toBe(true);
    expect(res.severity).toBe('high');
  });

  it('avoids false positives on Cashea / Casalta and protects verified/VIP businesses', () => {
    const casaltaShop = makeBiz({
      name: 'Repuestos Casalta',
      tagline: 'Aceptamos Cashea 0% inicial',
      whatsapp_phone: '584149998877',
    });
    expect(evaluateLocationHygiene(casaltaShop, DEFAULT_HIDDEN_LOCATION_TERMS).suggestedHide).toBe(false);

    const verifiedHouse = makeBiz({
      name: 'La Casa del Pollo',
      is_verified: true,
      whatsapp_phone: '',
    });
    expect(evaluateLocationHygiene(verifiedHouse, DEFAULT_HIDDEN_LOCATION_TERMS).isProtected).toBe(true);
    expect(evaluateLocationHygiene(verifiedHouse, DEFAULT_HIDDEN_LOCATION_TERMS).suggestedHide).toBe(false);
    expect(
      shouldHideLocationPublicly(verifiedHouse, {
        hideNoPhonePublic: true,
        hideLowConfidencePublic: true,
        hiddenLocationTerms: DEFAULT_HIDDEN_LOCATION_TERMS,
      }),
    ).toBe(false);
  });

  it('respects custom admin characteristics and public auto-hide flags', () => {
    const customBiz = makeBiz({
      name: 'Estacionamiento Privado El Sol',
      whatsapp_phone: '584121112233',
    });
    expect(
      shouldHideLocationPublicly(customBiz, {
        hideNoPhonePublic: false,
        hideLowConfidencePublic: true,
        hiddenLocationTerms: ['estacionamiento privado'],
      }),
    ).toBe(true);
  });
});
