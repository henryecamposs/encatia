// Fecha y hora: 2026-12-01 10:04:40-04:00 (America/Caracas)
import { describe, expect, it } from 'vitest';
import { DEFAULT_GEO_STATES, DEFAULT_ZONES, verifyMasterPin } from '../constants';
import {
  areRawBusinessesDuplicate,
  buildBusinessInputFromRaw,
  buildSquareBounds,
  calculateLeadTier,
  computeNearestAnchorsLocal,
  extractCommercialSignals,
  generateSectorGridBlocks,
  haversineMeters,
  hasOwnWebsiteDomain,
  resolveTenantContext,
} from '../geo-scanner';
import { DemoLocalRepository } from '@/data/demo-repository';
import type { GeoAnchor, GeoSector, RawBusiness } from '../types';

describe('Geo-Scanner Domain (Señales VE, Scoring, Anclas <300m, Dedup y Subdominios esmasbarato.com)', () => {
  it('extracts Venezuelan payment, service, and promo signals accurately', () => {
    const bio =
      'Aceptamos Cashea, Krece, Pago Móvil a tasa BCV y Binance. Delivery gratis en Catia y promo 2x1 hoy -25% descuento!';
    const signals = extractCommercialSignals(bio, 'bio', '2026-12-01T10:00:00-04:00');

    expect(signals.keywords).toEqual(
      expect.arrayContaining([
        'cashea',
        'krece',
        'pago-movil',
        'bcv',
        'binance',
        'delivery',
        '2x1',
        'promo',
        'descuento',
        'porcentaje',
        'gratis',
      ]),
    );
    expect(signals.promos.length).toBeGreaterThanOrEqual(3);
  });

  it('classifies Tier A, B (including Linktree as non-own-website), and C deterministically', () => {
    expect(hasOwnWebsiteDomain('https://linktr.ee/tiendacatia')).toBe(false);
    expect(hasOwnWebsiteDomain('https://wa.me/584141234567')).toBe(false);
    expect(hasOwnWebsiteDomain('https://multirepuestoscatia.com.ve')).toBe(true);

    expect(
      calculateLeadTier({
        instagramFollowers: 12_500,
        reviewsCount: 18,
        detectedPromosCount: 0,
      }).lead_tier,
    ).toBe('A');

    expect(
      calculateLeadTier({
        instagramFollowers: 450,
        reviewsCount: 9,
        detectedPromosCount: 2,
        website: 'https://linktr.ee/tiendacatia',
        hasValidWhatsapp: true,
      }).lead_tier,
    ).toBe('B');

    expect(
      calculateLeadTier({
        instagramFollowers: 180,
        reviewsCount: 5,
        detectedPromosCount: 0,
        isGbpClaimed: false,
      }).lead_tier,
    ).toBe('C');
  });

  it('computes up to 2 nearest anchors within <300m and ignores distant anchors', () => {
    const anchors: GeoAnchor[] = [
      {
        id: 'anc-1',
        zone_id: 'zone-catia',
        name: 'Mango Bajito Catia',
        anchor_type: 'RETAIL_CHAIN',
        address_short: 'Bulevar',
        latitude: 10.5125,
        longitude: -66.9438,
        is_active: true,
        created_at: '2026-12-01T00:00:00-04:00',
      },
      {
        id: 'anc-2',
        zone_id: 'zone-catia',
        name: 'Estación Metro Pérez Bonalde',
        anchor_type: 'METRO',
        address_short: 'Pérez Bonalde',
        latitude: 10.5119,
        longitude: -66.9445,
        is_active: true,
        created_at: '2026-12-01T00:00:00-04:00',
      },
      {
        id: 'anc-far',
        zone_id: 'zone-catia',
        name: 'C.C. Propatria',
        anchor_type: 'MALL',
        address_short: 'Propatria',
        latitude: 10.5067,
        longitude: -66.9522,
        is_active: true,
        created_at: '2026-12-01T00:00:00-04:00',
      },
    ];

    const nearest = computeNearestAnchorsLocal(10.5123, -66.944, anchors, 300, 2);
    expect(nearest).toHaveLength(2);
    expect(nearest[0]!.name).toBe('Mango Bajito Catia');
    expect(nearest[0]!.distance_m).toBeLessThan(60);
    expect(nearest.some((a) => a.name === 'C.C. Propatria')).toBe(false);
  });

  it('deduplicates by exact place_id or <15m proximity + >85% name similarity', () => {
    const existing = {
      place_id: 'ChIJ_catia_001',
      name: 'Inversiones Repuestos El Chamo C.A.',
      latitude: 10.512,
      longitude: -66.944,
    };

    // Exact place_id
    expect(
      areRawBusinessesDuplicate(existing, {
        place_id: 'ChIJ_catia_001',
        name: 'Otro Nombre',
        latitude: 10.52,
        longitude: -66.95,
      }),
    ).toBe(true);

    // Same block <15m + >85% similar name without place_id
    expect(
      areRawBusinessesDuplicate(existing, {
        place_id: null,
        name: 'Inversiones Repuestos El Chamo CA',
        latitude: 10.51205,
        longitude: -66.94404,
      }),
    ).toBe(true);

    // Nearby <15m but completely different business name
    expect(
      areRawBusinessesDuplicate(existing, {
        place_id: null,
        name: 'Panadería y Pastelería Flor de Sucre',
        latitude: 10.51205,
        longitude: -66.94404,
      }),
    ).toBe(false);
  });

  it('generates 200m grid blocks for a 1 km² sector and maps RawBusiness to Business input', () => {
    const sector: GeoSector = {
      id: 'sec-catia-perez-bonalde',
      zone_id: 'zone-catia',
      slug: 'perez-bonalde',
      name: 'Pérez Bonalde',
      short_label: 'Pérez Bonalde',
      center_lat: 10.5119,
      center_lng: -66.9445,
      bounds: { north: 10.5165, south: 10.5075, east: -66.94, west: -66.949 },
      is_active: true,
    };

    const anchorInside: GeoAnchor = {
      id: 'anc-inside-1',
      zone_id: 'zone-catia',
      sector_id: 'sec-catia-perez-bonalde',
      name: 'Banco Banesco Plaza Sucre',
      anchor_type: 'BANK',
      address_short: 'Av. Sucre',
      latitude: 10.508,
      longitude: -66.9485,
      is_active: true,
      created_at: '2026-12-02T12:00:00-04:00',
    };
    const blocks = generateSectorGridBlocks(sector, 200, [anchorInside]);
    expect(blocks.length).toBeGreaterThanOrEqual(16);
    expect(blocks[0]!.radius_m).toBe(100);
    expect(blocks.some((b) => b.label.includes('Banco Banesco Plaza Sucre'))).toBe(true);

    const raw: RawBusiness = {
      id: 'raw-1',
      place_id: 'ChIJ_pb_10',
      state_id: 'state-distrito-capital',
      zone_id: 'zone-catia',
      sector_id: 'sec-catia-perez-bonalde',
      sector_slug: 'perez-bonalde',
      name: 'Calzados y Deportivos Pérez Bonalde',
      category: 'shoe_store',
      suggested_category: 'comercio-general',
      phone_raw: '0414-321.45.67',
      whatsapp_e164: '584143214567',
      whatsapp_verified: true,
      address_raw: 'Bulevar España',
      latitude: 10.512,
      longitude: -66.9442,
      reviews_count: 44,
      nearest_anchors: [
        {
          anchor_id: 'anc-1',
          name: 'Estación Metro Pérez Bonalde',
          anchor_type: 'METRO',
          distance_m: 38,
        },
      ],
      landmark_reference: 'Cerca de Estación Metro Pérez Bonalde (a 38m)',
      detected_keywords: ['cashea', 'pago-movil', 'delivery', '2x1'],
      detected_promos: [],
      lead_tier: 'B',
      lead_score: 80,
      status: 'ENRICHED',
      source_engine: 'gosom_maps',
      created_at: '2026-12-01T10:00:00-04:00',
    };

    const bizInput = buildBusinessInputFromRaw(raw);
    expect(bizInput.whatsapp_phone).toBe('584143214567');
    expect(bizInput.payment_methods).toEqual(expect.arrayContaining(['cashea', 'pago-movil']));
    expect(bizInput.has_delivery).toBe(true);
    expect(bizInput.landmark_reference).toContain('Metro Pérez Bonalde');
  });

  it('resolves national, state (encaracas.esmasbarato.com), and zone (encatia.esmasbarato.com) subdomains', () => {
    const national = resolveTenantContext('esmasbarato.com', DEFAULT_GEO_STATES, DEFAULT_ZONES);
    expect(national.mode).toBe('national');

    const stateHub = resolveTenantContext(
      'encaracas.esmasbarato.com',
      DEFAULT_GEO_STATES,
      DEFAULT_ZONES,
    );
    expect(stateHub.mode).toBe('state');
    expect(stateHub.activeState?.slug).toBe('caracas');
    expect(stateHub.availableZonesInScope.some((z) => z.slug === 'catia')).toBe(true);
    expect(stateHub.availableZonesInScope.some((z) => z.slug === 'el-valle')).toBe(true);

    const zoneDirect = resolveTenantContext(
      'encatia.esmasbarato.com',
      DEFAULT_GEO_STATES,
      DEFAULT_ZONES,
    );
    expect(zoneDirect.mode).toBe('zone');
    expect(zoneDirect.activeZone?.slug).toBe('catia');
  });

  it('calculates configurable N×N square bounds (e.g. 200×200) and supports sector upsert/delete + master PIN check', async () => {
    const sq100 = buildSquareBounds(10.5119, -66.9445, 100);
    const sq200 = buildSquareBounds(10.5119, -66.9445, 200);
    const height100 = haversineMeters(sq100.south, -66.9445, sq100.north, -66.9445);
    const height200 = haversineMeters(sq200.south, -66.9445, sq200.north, -66.9445);
    expect(height100).toBeGreaterThan(95);
    expect(height100).toBeLessThan(105);
    expect(height200).toBeGreaterThan(190);
    expect(height200).toBeLessThan(210);

    expect(verifyMasterPin('000000')).toBe(false);

    window.localStorage.clear();
    const repo = new DemoLocalRepository();
    const initialSectors = await repo.listGeoSectors('zone-catia');
    const target = initialSectors[0]!;
    const updated = await repo.upsertGeoSector({
      ...target,
      name: `${target.name} Editado`,
      short_label: 'Editado',
    });
    expect(updated.name).toContain('Editado');

    await repo.deleteGeoSector(target.id);
    const afterDelete = await repo.listGeoSectors('zone-catia');
    expect(afterDelete.some((s) => s.id === target.id)).toBe(false);
  });
});
