// Fecha y hora: 2026-12-01 10:04:40-04:00 (America/Caracas)
import { describe, expect, it } from 'vitest';
import { DEFAULT_GEO_STATES, DEFAULT_ZONES, verifyMasterPin } from '../constants';
import {
  areRawBusinessesDuplicate,
  buildBusinessInputFromRaw,
  buildSquareBounds,
  calculateLeadTier,
  computeBoundsRadiusMeters,
  computeEffectiveSearchRadius,
  computeNearestAnchorsLocal,
  extractCommercialSignals,
  filterZonesByQuery,
  findDuplicateZone,
  generateSectorGridBlocks,
  haversineMeters,
  hasOwnWebsiteDomain,
  isCoordinateWithinRadius,
  parseGbpScheduleToWeeklySchedule,
  resolveSmartBusinessCategory,
  resolveTenantContext,
  stripSystemGeoCodes,
} from '../geo-scanner';
import { DemoLocalRepository } from '@/data/demo-repository';
import { collectBusinessImageUrls } from '@/components/ui/SmartBusinessImage';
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
    expect(blocks[0]!.radius_m).toBe(200);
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

  it('enforces exact requestedRadius + 50m limit for 10.5166, -66.9445 (150m -> 200m) and computes bounds radius', () => {
    const center = { lat: 10.5166, lng: -66.9445 };
    const effective = computeEffectiveSearchRadius(150);
    expect(effective).toBe(200);
    expect(computeEffectiveSearchRadius(100)).toBe(150);

    // 7 locales reales en la cuadra (10m–47m) + válidos cercanos (65m, 113m, 137m)
    const insidePoints = [
      [10.516693107167322, -66.94407717659014],
      [10.51668879828288, -66.94434012675104],
      [10.51660262058121, -66.94459212065524],
      [10.51654229617573, -66.9446085550403],
      [10.516431104963333, -66.94414776934858],
      [10.516339509364533, -66.94472377264968],
      [10.51624686822943, -66.94441261495926],
      [10.517182192051495, -66.94447868161168],
      [10.515612434441312, -66.9447297225863],
      [10.51706264633037, -66.9456598644179],
    ] as const;

    for (const [lat, lng] of insidePoints) {
      expect(isCoordinateWithinRadius(center.lat, center.lng, lat, lng, effective).valid).toBe(
        true,
      );
    }

    // Locales remotos devueltos previamente (218m–916m) deben quedar rechazados
    const outsidePoints = [
      [10.510779899551187, -66.9503469067463],
      [10.510120358163038, -66.94030180681601],
      [10.513603894925131, -66.94624106626848],
      [10.51410269194016, -66.94660446441789],
      [10.512536798254835, -66.94321066259629],
      [10.510748253112181, -66.95040055092528],
      [10.516845295095425, -66.94252032208949],
      [10.513624992356368, -66.94626252394009],
      [10.51123179682957, -66.95021114907472],
      [10.515659387894273, -66.9382904509253],
      [10.511189601638586, -66.9503077085969],
      [0, 0],
    ] as const;

    for (const [lat, lng] of outsidePoints) {
      expect(isCoordinateWithinRadius(center.lat, center.lng, lat, lng, effective).valid).toBe(
        false,
      );
    }

    const sectorRadius = computeBoundsRadiusMeters(
      { north: 10.5155, south: 10.5085, east: -66.9405, west: -66.9485 },
      10.5119,
      -66.9445,
    );
    expect(sectorRadius).toBeGreaterThan(500);
    expect(sectorRadius).toBeLessThan(700);
  });

  it('parses Spanish GOSOM schedules, auto-resolves dynamic categories and fills Business metadata (Spec 18)', () => {
    const schedule = parseGbpScheduleToWeeklySchedule({
      lunes: ['9\u202fa.m.–5:30\u202fp.m.'],
      domingo: ['Cerrado'],
    });
    expect(schedule.mon).toEqual({ open: '09:00', close: '17:30', closed: false });
    expect(schedule.sun.closed).toBe(true);

    expect(resolveSmartBusinessCategory('Centro comercial', 'comercio-general')).toBe(
      'centro-comercial',
    );

    const rawCc: RawBusiness = {
      id: '7d5867dd-6c0b-4716-b1a8-eb79a247e6db',
      place_id: 'ChIJV8P9lSZfKowRq0CzfZQUcd4',
      cid: '16028615176784920747',
      state_id: 'state-distrito-capital',
      zone_id: 'zone-catia',
      sector_id: 'sec-catia-plaza-sucre',
      sector_slug: 'plaza-sucre',
      block_id: '4bf56d60-35ce-41ef-bb68-43e3ede7fdd9',
      name: 'Centro Comercial Catia',
      category: 'Centro comercial',
      suggested_category: 'comercio-general',
      whatsapp_verified: false,
      google_maps_url:
        'https://www.google.com/maps/search/?api=1&query=Centro+Comercial+Catia&query_place_id=ChIJV8P9lSZfKowRq0CzfZQUcd4',
      opening_hours_raw: {
        lunes: ['9\u202fa.m.–5:30\u202fp.m.'],
        domingo: ['Cerrado'],
      },
      photos_urls: ['https://lh3.googleusercontent.com/test1=w1280-h960-no'],
      address_raw: 'Sector La Matica ll, parte alta, Catia, Caracas',
      latitude: 10.515033,
      longitude: -66.944458,
      rating: 3.7,
      reviews_count: 57,
      plus_code: '772MG384+26',
      reviews_link:
        'https://search.google.com/local/reviews?placeid=ChIJV8P9lSZfKowRq0CzfZQUcd4&q=tiendas&authuser=0&hl=es&gl=US',
      about_raw: [
        {
          id: 'accessibility',
          name: 'Accesibilidad',
          options: [{ name: 'Entrada accesible para personas en silla de ruedas', enabled: true }],
        },
      ],
      nearest_anchors: [
        {
          anchor_id: '6f81c852-e2f7-47bd-93b5-b37596d6a93',
          name: 'Centro Clínico Virgen del Valle',
          anchor_type: 'LANDMARK',
          distance_m: 45,
        },
      ],
      landmark_reference: 'A 45m de Centro Clínico Virgen del Valle y a 198m de Banco Banesco Plaza Sucre',
      detected_keywords: [],
      detected_promos: [],
      lead_tier: 'C',
      lead_score: 0,
      status: 'RAW',
      source_engine: 'gosom_maps',
      raw_payload: {
        secondary_categories: ['Centro comercial', 'Galería'],
        media: {
          cover_url: 'https://lh3.googleusercontent.com/test1=w1280-h960-no',
          photos: [{ url: 'https://lh3.googleusercontent.com/test1=w1280-h960-no', source: 'gosom' }],
          videos: [{ url: 'https://www.google.com/maps/place/test', title: 'Videos', source: 'google_maps' }],
        },
      },
      created_at: '2026-12-06T12:43:00-04:00',
    };

    const biz = buildBusinessInputFromRaw(rawCc, { whatsapp_phone: '0414-1234567' });
    expect(biz.category).toBe('centro-comercial');
    expect(biz.gbp_place_id).toBe('ChIJV8P9lSZfKowRq0CzfZQUcd4');
    expect(biz.google_maps_reviews_url).toContain('ChIJV8P9lSZfKowRq0CzfZQUcd4');
    expect(biz.schedule?.mon).toEqual({ open: '09:00', close: '17:30', closed: false });
    expect(biz.schedule?.sun.closed).toBe(true);
    expect(biz.metadata?.google_profile?.cid).toBe('16028615176784920747');
    expect(biz.metadata?.location?.plus_code).toBe('772MG384+26');
    expect(biz.metadata?.location?.nearest_anchors).toHaveLength(1);
    expect(biz.metadata?.media?.videos).toHaveLength(1);

    // Con overrides enriquecidos (portada seleccionada, plan comercio, características y reseñas adicionales)
    const enrichedBiz = buildBusinessInputFromRaw(rawCc, {
      whatsapp_phone: '0414-1234567',
      plan: 'comercio',
      cover_image_url: 'https://lh3.googleusercontent.com/custom-cover=w1280-h960-no',
      gallery_urls: [
        'https://lh3.googleusercontent.com/custom-cover=w1280-h960-no',
        'https://lh3.googleusercontent.com/test1=w1280-h960-no',
      ],
      extra_features: ['Aire acondicionado', 'Estacionamiento'],
      additional_reviews: [
        {
          author_name: 'María Pérez',
          rating: 5,
          comment: 'Excelente atención y precios',
          source: 'google_business',
        },
      ],
    });
    expect(enrichedBiz.plan).toBe('comercio');
    expect(enrichedBiz.cover_image_url).toBe(
      'https://lh3.googleusercontent.com/custom-cover=w1280-h960-no',
    );
    expect(enrichedBiz.gallery_urls).toEqual([
      'https://lh3.googleusercontent.com/test1=w1280-h960-no',
    ]);
    expect(enrichedBiz.metadata?.attributes?.extra_features).toEqual([
      'Aire acondicionado',
      'Estacionamiento',
    ]);
    expect(enrichedBiz.google_reviews).toHaveLength(1);

    // collectBusinessImageUrls prioriza fotos reales sobre fallback genérico de categoría
    const collected = collectBusinessImageUrls({
      cover_image_url:
        'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80',
      gallery_urls: ['https://lh3.googleusercontent.com/real-photo=w1280-h960-no'],
      google_reviews: [
        {
          author_name: 'Luis',
          rating: 5,
          comment: 'Muy bueno',
          images: ['https://lh3.googleusercontent.com/review-photo=w1280-h960-no'],
          source: 'google_business',
        },
      ],
    });
    expect(collected).toEqual([
      'https://lh3.googleusercontent.com/real-photo=w1280-h960-no',
      'https://lh3.googleusercontent.com/review-photo=w1280-h960-no',
    ]);
  });

  it('strips internal system geo codes from anchors, blocks, and landmark references', () => {
    expect(
      stripSystemGeoCodes(
        'A 100m de Punto Central Gato Negro (GN-C01) y a 115m de Esquina Comercial Norte Gato Negro (GN-C02)',
      ),
    ).toBe('A 100m de Punto Central Gato Negro y a 115m de Esquina Comercial Norte Gato Negro');

    expect(stripSystemGeoCodes('PS-M04 · Estación Metro Plaza Sucre')).toBe(
      'Estación Metro Plaza Sucre',
    );
    expect(stripSystemGeoCodes('Cuadra EC-R14-C03 · Bulevar del cafetal')).toBe(
      'Bulevar del cafetal',
    );
    expect(stripSystemGeoCodes('Esquina Comercial [PB-C01] (AOA-C02)')).toBe('Esquina Comercial');

    const anchorWithCode: GeoAnchor = {
      id: 'anc-gn-1',
      zone_id: 'zone-catia',
      name: 'Punto Central Gato Negro (GN-C01)',
      slug: 'punto-central-gato-negro',
      anchor_type: 'LANDMARK',
      address_short: 'Av. Sucre, Gato Negro',
      latitude: 10.517,
      longitude: -66.942,
      is_active: true,
      created_at: '2026-12-14T23:54:00-04:00',
    };

    const nearest = computeNearestAnchorsLocal(10.517, -66.942, [anchorWithCode], 300, 3);
    expect(nearest[0]?.name).toBe('Punto Central Gato Negro');

    const rawLead: RawBusiness = {
      id: 'raw-clean-1',
      place_id: null,
      state_id: 'state-distrito-capital',
      zone_id: 'zone-catia',
      sector_slug: 'gato-negro',
      name: 'Panadería Flor de Cutira',
      category: 'Panadería',
      suggested_category: 'comida',
      whatsapp_verified: false,
      address_raw: 'Av. Sucre, Gato Negro, Catia',
      latitude: 10.517,
      longitude: -66.942,
      reviews_count: 0,
      landmark_reference: 'A 100m de Punto Central Gato Negro (GN-C01)',
      nearest_anchors: [],
      detected_keywords: [],
      detected_promos: [],
      lead_tier: 'C',
      lead_score: 0,
      status: 'RAW',
      source_engine: 'gosom_maps',
      created_at: '2026-12-14T23:54:00-04:00',
    };

    const input = buildBusinessInputFromRaw(rawLead);
    expect(input.landmark_reference).toBe('A 100m de Punto Central Gato Negro');
  });

  it('filters created zones by name, description, domain, city, sector, or status and detects duplicate names', () => {
    const sampleZones = [
      {
        ...DEFAULT_ZONES[0]!,
        id: 'zone-valencia',
        state_id: 'state-carabobo',
        slug: 'valencia',
        domain: 'envalencia.esmasbarato.com',
        name: 'enValencia',
        short_name: 'Valencia',
        city: 'Valencia',
        state: 'Carabobo',
        status: 'active' as const,
        seo_description: 'Directorio comercial del centro de Valencia y Av. Bolívar Norte',
        sectors: [{ value: 'avenida-bolivar', label: 'Av. Bolívar Norte', shortLabel: 'Bolívar' }],
      },
      {
        ...DEFAULT_ZONES[0]!,
        id: 'zone-san-diego',
        state_id: 'state-carabobo',
        slug: 'san-diego',
        domain: 'ensandiego.esmasbarato.com',
        name: 'enSanDiego',
        short_name: 'San Diego',
        city: 'Valencia',
        state: 'Carabobo',
        status: 'pending' as const,
        seo_description: 'Zona industrial y comercial de San Diego',
        sectors: [{ value: 'la-esmeralda', label: 'La Esmeralda', shortLabel: 'Esmeralda' }],
      },
    ];

    expect(filterZonesByQuery(sampleZones, 'bolivar norte')).toHaveLength(1);
    expect(filterZonesByQuery(sampleZones, 'bolivar norte')[0]?.id).toBe('zone-valencia');
    expect(filterZonesByQuery(sampleZones, 'industrial')).toHaveLength(1);
    expect(filterZonesByQuery(sampleZones, 'industrial')[0]?.id).toBe('zone-san-diego');
    expect(filterZonesByQuery(sampleZones, 'en espera')[0]?.id).toBe('zone-san-diego');
    expect(filterZonesByQuery(sampleZones, 'esmeralda')[0]?.id).toBe('zone-san-diego');
    expect(filterZonesByQuery(sampleZones, '')).toHaveLength(2);

    // Detecta duplicado al crear (otro id) ignorando tildes y mayúsculas
    const dup = findDuplicateZone(
      { id: 'zone-new', name: 'enSanDiego', short_name: 'san diego', slug: 'san-diego' },
      sampleZones,
    );
    expect(dup?.id).toBe('zone-san-diego');

    // No marca duplicado si es la misma zona editándose
    const selfEdit = findDuplicateZone(
      { id: 'zone-san-diego', name: 'enSanDiego', short_name: 'San Diego', slug: 'san-diego' },
      sampleZones,
    );
    expect(selfEdit).toBeNull();
  });

  it('generates sector grid blocks respecting selectable stepMeters (e.g. 150m x 150m)', () => {
    const sector: GeoSector = {
      id: 'sec-test-grid',
      zone_id: 'zone-catia',
      slug: 'san-diego',
      name: 'San Diego',
      short_label: 'San Diego',
      center_lat: 10.2519,
      center_lng: -67.9538,
      bounds: { north: 10.255, south: 10.249, east: -67.95, west: -67.957 },
      is_active: true,
    };
    const blocks150 = generateSectorGridBlocks(sector, 150, []);
    const blocks100 = generateSectorGridBlocks(sector, 100, []);
    expect(blocks150.length).toBeGreaterThan(0);
    expect(blocks150.length).toBeLessThan(blocks100.length);
    expect(blocks150[0]?.radius_m).toBe(150);
  });
});
