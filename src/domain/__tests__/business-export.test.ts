// Fecha y hora: 2026-12-17 20:27:30-04:00 (America/Caracas)
import { describe, expect, it } from 'vitest';
import {
  buildBusinessesCsv,
  buildExportFileName,
  mapBusinessToExportRow,
  mapRawBusinessToExportRow,
} from '../business-export';
import { DEFAULT_WEEKLY_SCHEDULE } from '../constants';
import type { Business, RawBusiness } from '../types';

describe('Business Exporter (CSV & PDF Helpers)', () => {
  it('maps Business and RawBusiness stripping internal geo codes', () => {
    const biz: Business = {
      id: 'biz-1',
      owner_id: null,
      slug: 'taller-catia',
      zone_id: 'zone-catia',
      block_id: 'blk-1',
      name: 'Taller "El Rey", C.A.',
      tagline: 'Frenos y tren delantero',
      description: 'Servicio garantizado',
      category: 'talleres',
      sector: 'perez-bonalde',
      landmark_reference: 'A 80m de Metro Pérez Bonalde (PB-C01)',
      whatsapp_phone: '584141234567',
      merchant_pin: '1234',
      cover_image_url: '',
      gallery_urls: [],
      payment_methods: ['pago-movil', 'cashea'],
      has_delivery: true,
      has_aipos_express: false,
      schedule: DEFAULT_WEEKLY_SCHEDULE,
      welcome_message: 'Hola',
      plan: 'comercio',
      is_verified: true,
      status: 'active',
      baseline_rating: 4.7,
      baseline_reviews_count: 19,
      social_profiles: { instagram_handle: 'tallerelrey' },
      services: [],
      created_at: '2026-12-17T10:00:00-04:00',
      updated_at: '2026-12-17T10:00:00-04:00',
    };

    const row = mapBusinessToExportRow(biz, {
      zoneNameById: new Map([['zone-catia', 'Catia']]),
      blockLabelById: new Map([['blk-1', 'PB-R01-C01 · Av. España']]),
    });

    expect(row.landmarkReference).toBe('A 80m de Metro Pérez Bonalde');
    expect(row.block).toBe('Av. España');
    expect(row.phone).toBe('+584141234567');
    expect(row.instagram).toBe('@tallerelrey');
    expect(row.rating).toBe('4.7');

    const csv = buildBusinessesCsv([row]);
    expect(csv.split('\r\n')).toHaveLength(2);
    expect(csv).toContain('"Taller ""El Rey"", C.A."');
    expect(csv).toContain('Pago Móvil, Cashea');

    const raw: RawBusiness = {
      id: 'raw-1',
      place_id: null,
      state_id: 'state-distrito-capital',
      zone_id: 'zone-catia',
      sector_id: 'sec-1',
      sector_slug: 'perez-bonalde',
      block_id: 'blk-1',
      name: 'Panadería Central',
      category: 'Panadería',
      suggested_category: 'comida',
      whatsapp_verified: false,
      address_raw: 'Av. España',
      latitude: 10.51,
      longitude: -66.94,
      reviews_count: 12,
      rating: 4.5,
      landmark_reference: 'Frente a Plaza Sucre (PS-C01)',
      nearest_anchors: [],
      detected_keywords: ['cashea', 'delivery'],
      detected_promos: [],
      lead_tier: 'A',
      lead_score: 85,
      status: 'ENRICHED',
      source_engine: 'gosom_maps',
      created_at: '2026-12-17T10:00:00-04:00',
    };

    const rawRow = mapRawBusinessToExportRow(raw, {
      zoneNameById: new Map([['zone-catia', 'Catia']]),
      sectorNameById: new Map([['sec-1', 'Pérez Bonalde']]),
      blockLabelById: new Map([['blk-1', 'Av. España']]),
    });

    expect(rawRow.landmarkReference).toBe('Frente a Plaza Sucre');
    expect(rawRow.status).toBe('Listo');
    expect(rawRow.sector).toBe('Pérez Bonalde');
  });

  it('builds clean export file names by zone, sector, and block', () => {
    const fileName = buildExportFileName(
      'Comercios',
      {
        zoneLabel: 'Catia',
        sectorLabel: 'Pérez Bonalde',
        blockLabel: 'PS-M04 · Estación Metro Plaza Sucre',
      },
      'pdf',
    );
    expect(fileName).toMatch(/^esmasbarato_comercios_catia_perez-bonalde_estacion-metro-plaza-sucre_\d{8}_\d{4}\.pdf$/);
  });
});
