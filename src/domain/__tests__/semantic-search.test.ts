// Fecha y hora: 2026-12-08 19:58:00-04:00
import { describe, expect, it } from 'vitest';
import { DEFAULT_WEEKLY_SCHEDULE } from '../constants';
import {
  findNearbyZoneSemanticMatches,
  normalizeSearchText,
  scoreBusinessSemanticMatch,
} from '../semantic-search';
import type { Business, ZoneConfig } from '../types';

const makeBiz = (overrides: Partial<Business>): Business => ({
  id: 'b-1',
  slug: 'local-1',
  owner_id: null,
  zone_id: 'zone-catia',
  name: 'Local Prueba',
  tagline: 'Servicio local',
  description: '',
  category: 'comercio-general',
  sector: 'bulevar-catia',
  landmark_reference: 'Bulevar de Catia',
  whatsapp_phone: '584140000001',
  cover_image_url: '/brand/default-cover-1x1.png',
  gallery_urls: [],
  payment_methods: ['pago-movil'],
  has_delivery: false,
  schedule: DEFAULT_WEEKLY_SCHEDULE,
  welcome_message: 'Hola',
  plan: 'comercio',
  is_verified: true,
  has_aipos_express: false,
  status: 'active',
  services: [],
  tags: [],
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
  ...overrides,
});

describe('semantic-search (Spec 20)', () => {
  it('normalizes accents and matches peluqueria with Peluquería, Barberías and corte de cabello', () => {
    expect(normalizeSearchText('Peluquería & Estética')).toBe('peluqueria estetica');

    const barber = makeBiz({
      name: 'Barbería El Catire',
      tagline: 'Corte de cabello y barba',
      category: 'barberias-estetica',
    });
    expect(scoreBusinessSemanticMatch(barber, 'peluqueria')).toBeGreaterThan(0);
  });

  it('matches transporte with mudanzas and talleres by commercial proximity', () => {
    const taller = makeBiz({
      id: 'b-taller',
      name: 'Taller Mecánico Central',
      tagline: 'Tren delantero y frenos',
      category: 'talleres',
    });
    const mudanzas = makeBiz({
      id: 'b-mud',
      name: 'Fletes y Mudanzas Caracas',
      tagline: 'Camiones disponibles',
      category: 'hogar-servicios',
    });
    expect(scoreBusinessSemanticMatch(taller, 'transporte')).toBeGreaterThan(0);
    expect(scoreBusinessSemanticMatch(mudanzas, 'transporte')).toBeGreaterThan(0);
  });

  it('finds nearby zone semantic matches with distance and excludes current zone', () => {
    const zones: ZoneConfig[] = [
      {
        id: 'zone-catia',
        slug: 'catia',
        domain: 'encatia.esmasbarato.com',
        name: 'enCatia',
        short_name: 'Catia',
        city: 'Caracas',
        state: 'Distrito Capital',
        badge_count_label: '0 comercios',
        status: 'active',
        is_state_active: true,
        center_lat: 10.5145,
        center_lng: -66.941,
        bounds: { north: 10.53, south: 10.49, east: -66.91, west: -66.97 },
        payment_info: {
          holder_name: 'Demo',
          holder_id: 'V-1',
          pago_movil_bank: '0102',
          pago_movil_phone: '0414',
        },
        sectors: [],
      },
      {
        id: 'zone-el-silencio',
        slug: 'el-silencio',
        domain: 'enelsilencio.esmasbarato.com',
        name: 'enElSilencio',
        short_name: 'El Silencio',
        city: 'Caracas',
        state: 'Distrito Capital',
        badge_count_label: '0 comercios',
        status: 'active',
        is_state_active: true,
        center_lat: 10.506,
        center_lng: -66.919,
        bounds: { north: 10.52, south: 10.49, east: -66.9, west: -66.93 },
        payment_info: {
          holder_name: 'Demo',
          holder_id: 'V-1',
          pago_movil_bank: '0102',
          pago_movil_phone: '0414',
        },
        sectors: [],
      },
    ];

    const matches = findNearbyZoneSemanticMatches({
      allBusinesses: [
        makeBiz({ id: 'b-catia', zone_id: 'zone-catia', name: 'Peluquería Catia' }),
        makeBiz({
          id: 'b-silencio',
          zone_id: 'zone-el-silencio',
          name: 'Salón & Corte El Silencio',
          category: 'barberias-estetica',
        }),
      ],
      zones,
      excludedZoneIds: new Set(['zone-catia']),
      originLat: 10.5145,
      originLng: -66.941,
      query: 'peluqueria',
    });

    expect(matches).toHaveLength(1);
    expect(matches[0]?.zone.id).toBe('zone-el-silencio');
    expect(matches[0]?.business.id).toBe('b-silencio');
  });
});
