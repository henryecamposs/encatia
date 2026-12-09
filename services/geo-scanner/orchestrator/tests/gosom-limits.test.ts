// Fecha y hora: 2026-12-06 10:20:37-04:00 (America/Caracas)
import { describe, expect, it } from 'vitest';
import {
  buildDirectPlaceUrl,
  fetchBlockViaGosom,
  mapGosomRowToPlace,
  upgradeGoogleMediaUrl,
} from '../src/providers/gosom-client.js';
import {
  GENERIC_DISCOVERY_KEYWORDS,
  buildRubroSearchKeywords,
  computeBoundsRadiusMeters,
  computeGosomLimits,
  filterPlacesWithinRadius,
} from '../src/providers/gosom-limits.js';

const TEST_CENTER = { lat: 10.5166, lng: -66.9445 };

const USER_REPORTED_RETURNED_OUTSIDE = [
  { name: 'Remoto Av El Cuartel 1', lat: 10.510779899551187, lng: -66.9503469067463 },
  { name: 'Remoto Gato Negro', lat: 10.510120358163038, lng: -66.94030180681601 },
  { name: 'Remoto Plaza Sucre 1', lat: 10.513603894925131, lng: -66.94624106626848 },
  { name: 'Remoto Plaza Sucre 2', lat: 10.51410269194016, lng: -66.94660446441789 },
  { name: 'Remoto Bulevar', lat: 10.512536798254835, lng: -66.94321066259629 },
  { name: 'Remoto Av El Cuartel 2', lat: 10.510748253112181, lng: -66.95040055092528 },
  { name: 'Distribuidor Sucre 218m', lat: 10.516845295095425, lng: -66.94252032208949 },
  { name: 'Remoto Plaza Sucre 3', lat: 10.513624992356368, lng: -66.94626252394009 },
  { name: 'Remoto Perez Bonalde 1', lat: 10.51123179682957, lng: -66.95021114907472 },
  { name: 'Los Frailes 687m', lat: 10.515659387894273, lng: -66.9382904509253 },
  { name: 'Remoto Perez Bonalde 2', lat: 10.511189601638586, lng: -66.9503077085969 },
];

const USER_REPORTED_VALID_AND_MISSING = [
  { id: 'ChIJ_ok_65m', name: 'Local Calle Colon 65m', lat: 10.517182192051495, lng: -66.94447868161168 },
  { id: 'ChIJ_ok_137m', name: 'Local Borde 137m', lat: 10.51706264633037, lng: -66.9456598644179 },
  { id: 'ChIJ_ok_113m', name: 'Local Sur 113m', lat: 10.515612434441312, lng: -66.9447297225863 },
  { id: 'ChIJ_m1', name: 'Local Cuadra 1 (47m)', lat: 10.516693107167322, lng: -66.94407717659014 },
  { id: 'ChIJ_m2', name: 'Local Cuadra 2 (20m)', lat: 10.51668879828288, lng: -66.94434012675104 },
  { id: 'ChIJ_m3', name: 'Local Cuadra 3 (10m)', lat: 10.51660262058121, lng: -66.94459212065524 },
  { id: 'ChIJ_m4', name: 'Local Cuadra 4 (13m)', lat: 10.51654229617573, lng: -66.9446085550403 },
  { id: 'ChIJ_m5', name: 'Local Cuadra 5 (43m)', lat: 10.516431104963333, lng: -66.94414776934858 },
  { id: 'ChIJ_m6', name: 'Local Cuadra 6 (38m)', lat: 10.516339509364533, lng: -66.94472377264968 },
  { id: 'ChIJ_m7', name: 'Local Cuadra 7 (40m)', lat: 10.51624686822943, lng: -66.94441261495926 },
];

function csvEscape(val: string): string {
  return `"${val.replace(/"/g, '""')}"`;
}

describe('Orquestador GOSOM — Límites Centrados (+50m), Cero Rubros/Sector y Modo Híbrido 2 Fases', () => {
  it('computes calibrated zoom/depth and exact requested + 50m effective radius for block, sector and zone', () => {
    const blk100 = computeGosomLimits(100);
    expect(blk100.effectiveRadiusMeters).toBe(150);
    expect(blk100.zoom).toBe(19);

    const blk150 = computeGosomLimits(150);
    expect(blk150.effectiveRadiusMeters).toBe(200);
    expect(blk150.zoom).toBe(19);
    expect(blk150.depth).toBeGreaterThanOrEqual(5);

    const sectorRadius = computeBoundsRadiusMeters(
      { north: 10.5155, south: 10.5085, east: -66.9405, west: -66.9485 },
      10.5119,
      -66.9445,
    );
    const secLimits = computeGosomLimits(sectorRadius);
    expect(secLimits.effectiveRadiusMeters).toBe(sectorRadius + 50);
    expect(secLimits.zoom).toBe(17);

    const zoneRadius = computeBoundsRadiusMeters(
      { north: 10.534, south: 10.494, east: -66.918, west: -66.972 },
      10.515,
      -66.942,
    );
    const zoneLimits = computeGosomLimits(zoneRadius);
    expect(zoneLimits.effectiveRadiusMeters).toBe(zoneRadius + 50);
    expect(zoneLimits.zoom).toBe(15);
  });

  it('filters out all remote points (>200m) and keeps all 10 valid/missing points around 10.5166,-66.9445', () => {
    const candidates = [
      ...USER_REPORTED_RETURNED_OUTSIDE.map((p) => ({ latitude: p.lat, longitude: p.lng, name: p.name })),
      ...USER_REPORTED_VALID_AND_MISSING.map((p) => ({ latitude: p.lat, longitude: p.lng, name: p.name })),
      { latitude: 0, longitude: 0, name: 'Coordenada Nula', has_valid_coordinates: false },
    ];

    const filtered = filterPlacesWithinRadius(candidates, TEST_CENTER.lat, TEST_CENTER.lng, 200);
    expect(filtered).toHaveLength(USER_REPORTED_VALID_AND_MISSING.length);
    expect(filtered.every((p) => p.distance_from_center_m <= 200)).toBe(true);
    expect(filtered[0]!.name).toBe('Local Cuadra 3 (10m)');
  });

  it('executes 2-phase hybrid GOSOM discovery without sector/rubro pollution and merges GBP details', async () => {
    const postedPayloads: Array<Record<string, unknown>> = [];
    let jobCounter = 0;

    const phase1Header = 'title,place_id,cid,category,phone,web_site,address,latitude,longitude,review_rating,review_count,link';
    const phase1Rows = [
      ...USER_REPORTED_VALID_AND_MISSING.map((p) =>
        [
          csvEscape(p.name),
          csvEscape(p.id),
          csvEscape(`cid_${p.id}`),
          csvEscape('Comercio local'),
          csvEscape('04141234567'),
          csvEscape(''),
          csvEscape('Av. Sucre, Catia'),
          String(p.lat),
          String(p.lng),
          '4.6',
          '18',
          csvEscape(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name)}&query_place_id=${p.id}`),
        ].join(','),
      ),
      ...USER_REPORTED_RETURNED_OUTSIDE.map((p, idx) =>
        [
          csvEscape(p.name),
          csvEscape(`ChIJ_far_${idx}`),
          csvEscape(`cid_far_${idx}`),
          csvEscape('Comercio remoto'),
          csvEscape(''),
          csvEscape(''),
          csvEscape('Perez Bonalde, Catia'),
          String(p.lat),
          String(p.lng),
          '4.1',
          '9',
          csvEscape(''),
        ].join(','),
      ),
      [
        csvEscape('Sin Coordenadas Reales'),
        csvEscape('ChIJ_zero'),
        csvEscape(''),
        csvEscape('Comercio'),
        csvEscape(''),
        csvEscape(''),
        csvEscape(''),
        '0',
        '0',
        '',
        '0',
        csvEscape(''),
      ].join(','),
    ];
    const phase1Csv = [phase1Header, ...phase1Rows].join('\n');

    const phase2Header =
      'title,place_id,cid,category,phone,web_site,address,latitude,longitude,review_rating,review_count,owner,images,thumbnail,user_reviews,open_hours';
    const phase2Rows = USER_REPORTED_VALID_AND_MISSING.map((p, idx) =>
      [
        csvEscape(p.name),
        csvEscape(p.id),
        csvEscape(`cid_${p.id}`),
        csvEscape('Comercio local'),
        csvEscape('04141234567'),
        csvEscape('https://tienda.example.com'),
        csvEscape('Av. Sucre, Catia'),
        String(p.lat),
        String(p.lng),
        '4.7',
        '22',
        csvEscape(idx % 2 === 0 ? '{"id":"own1","name":"Propietario"}' : '{"id":"","name":""}'),
        csvEscape('[{"image":"https://lh3.googleusercontent.com/photo1"}]'),
        csvEscape('https://lh3.googleusercontent.com/thumb1'),
        csvEscape('[{"Name":"Ana","Rating":5,"Description":"Excelente atención"}]'),
        csvEscape('{"mon":"08:00-18:00"}'),
      ].join(','),
    );
    const phase2Csv = [phase2Header, ...phase2Rows].join('\n');

    const mockFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.endsWith('/api/v1/jobs') && init?.method === 'POST') {
        jobCounter += 1;
        postedPayloads.push(JSON.parse(String(init.body)) as Record<string, unknown>);
        return new Response(JSON.stringify({ id: `job-${jobCounter}` }), { status: 201 });
      }
      if (
        url.endsWith('/api/v1/jobs/job-1') ||
        url.endsWith('/api/v1/jobs/job-2') ||
        url.endsWith('/api/v1/jobs/job-3')
      ) {
        return new Response(JSON.stringify({ status: 'ok' }), { status: 200 });
      }
      if (url.endsWith('/api/v1/jobs/job-1/download')) {
        return new Response(phase1Csv, { status: 200 });
      }
      if (url.endsWith('/api/v1/jobs/job-2/download')) {
        return new Response(phase2Csv, { status: 200 });
      }
      if (url.endsWith('/api/v1/jobs/job-3/download')) {
        return new Response(phase2Csv, { status: 200 });
      }
      return new Response('Not found', { status: 404 });
    };

    const results = await fetchBlockViaGosom({
      lat: TEST_CENTER.lat,
      lng: TEST_CENTER.lng,
      radiusMeters: 150,
      jobLabel: 'zone-catia:perez-bonalde:blk-150',
      fetchImpl: mockFetch,
      pollIntervalMs: 0,
    });

    // Debe haber ejecutado Fase 1 (fast_mode: true) y Fase 2 en lotes de 8 (job-2 + job-3)
    expect(postedPayloads).toHaveLength(3);

    const p1 = postedPayloads[0]!;
    expect(p1.fast_mode).toBe(true);
    expect(p1.radius).toBe(200);
    expect(p1.zoom).toBe(19);
    expect(p1.lat).toBe(String(TEST_CENTER.lat));
    expect(p1.lon).toBe(String(TEST_CENTER.lng));
    expect(p1.keywords).toEqual([...GENERIC_DISCOVERY_KEYWORDS]);
    expect(JSON.stringify(p1.keywords)).not.toMatch(/perez|bonalde|catia|taller|farmacia/i);

    const p2 = postedPayloads[1]!;
    const p3 = postedPayloads[2]!;
    expect(p2.fast_mode).toBe(false);
    expect(p3.fast_mode).toBe(false);
    const totalPhase2Urls = (p2.keywords as string[]).length + (p3.keywords as string[]).length;
    expect(totalPhase2Urls).toBe(USER_REPORTED_VALID_AND_MISSING.length);
    expect((p2.keywords as string[]).every((u) => u.startsWith('https://www.google.com/maps'))).toBe(
      true,
    );

    // Solo deben permanecer los 10 válidos <= 200m y enriquecidos con Fase 2
    expect(results).toHaveLength(USER_REPORTED_VALID_AND_MISSING.length);
    expect(results.every((r) => (r.distance_from_center_m ?? 999) <= 200)).toBe(true);
    expect(results.some((r) => r.is_gbp_claimed === true)).toBe(true);
    expect(results.some((r) => r.is_gbp_claimed === false)).toBe(true);
    expect(results[0]!.photos_urls?.length).toBeGreaterThan(0);
    expect(results[0]!.google_reviews?.length).toBeGreaterThan(0);
  });

  it('preserves Phase 1 valid places if Phase 2 fails or times out', async () => {
    let jobCounter = 0;
    const phase1Csv = [
      'title,place_id,latitude,longitude,review_count',
      '"Comercio Sobreviviente","ChIJ_surv_1",10.516602,-66.944592,12',
      '"Comercio Lejano","ChIJ_far_99",10.510779,-66.950346,30',
    ].join('\n');

    const mockFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.endsWith('/api/v1/jobs') && init?.method === 'POST') {
        jobCounter += 1;
        if (jobCounter === 2) {
          return new Response('Timeout', { status: 504 });
        }
        return new Response(JSON.stringify({ id: `job-${jobCounter}` }), { status: 201 });
      }
      if (url.endsWith('/api/v1/jobs/job-1')) {
        return new Response(JSON.stringify({ status: 'ok' }), { status: 200 });
      }
      if (url.endsWith('/api/v1/jobs/job-1/download')) {
        return new Response(phase1Csv, { status: 200 });
      }
      return new Response('err', { status: 500 });
    };

    const results = await fetchBlockViaGosom({
      lat: TEST_CENTER.lat,
      lng: TEST_CENTER.lng,
      radiusMeters: 150,
      jobLabel: 'resilience-test',
      fetchImpl: mockFetch,
      pollIntervalMs: 0,
    });

    expect(results).toHaveLength(1);
    expect(results[0]!.name).toBe('Comercio Sobreviviente');
    expect(results[0]!.distance_from_center_m).toBeLessThanOrEqual(200);
  });

  it('extracts HD photos, video refs, secondary categories, review categories and anchored URLs (Spec 18)', () => {
    expect(
      upgradeGoogleMediaUrl('https://lh3.googleusercontent.com/grass-cs/ABC=w408-h302-k-no'),
    ).toBe('https://lh3.googleusercontent.com/grass-cs/ABC=w1280-h960-no');

    const mapped = mapGosomRowToPlace({
      title: 'Centro Comercial Catia',
      place_id: 'ChIJV8P9lSZfKowRq0CzfZQUcd4',
      cid: '16028615176784920747',
      category: 'Centro comercial',
      categories: '["Centro comercial","Galería comercial"]',
      latitude: '10.515033',
      longitude: '-66.944458',
      thumbnail: 'https://lh3.googleusercontent.com/grass-cs/THUMB=w408-h302-k-no',
      images: JSON.stringify([
        { title: 'Exterior', image: 'https://lh3.googleusercontent.com/p/EXT=w400-h300-k-no' },
        { title: 'Videos', image: 'https://lh3.googleusercontent.com/p/VID=w400-h300-k-no' },
      ]),
      plus_code: '772MG384+26',
      reviews_link: 'https://search.google.com/local/reviews?placeid=ChIJV8P9lSZfKowRq0CzfZQUcd4',
      user_reviews: JSON.stringify([
        {
          Name: 'Carlos',
          Rating: 5,
          Description: 'Excelente ambiente',
          Images: ['https://lh3.googleusercontent.com/p/REV=w400-h300-k-no'],
          OwnerAnswer: 'Gracias por tu visita',
          ReviewQuestions: { Ambiente: 5, Servicio: 4 },
        },
      ]),
    });

    expect(mapped.suggested_category).toBe('centro-comercial');
    expect(mapped.photos_urls?.length).toBeGreaterThanOrEqual(4);
    expect(mapped.photos_urls?.[0]).toContain('=w1280-h960-no');
    expect(mapped.google_reviews?.[0]?.review_categories).toEqual([
      { name: 'Ambiente', rating: 5 },
      { name: 'Servicio', rating: 4 },
    ]);
    expect(mapped.google_reviews?.[0]?.owner_reply).toBe('Gracias por tu visita');
    expect((mapped.raw_payload?.media as { videos?: unknown[] })?.videos).toHaveLength(1);
    expect(mapped.raw_payload?.secondary_categories).toEqual(['Galería comercial']);

    const anchoredUrl = buildDirectPlaceUrl({
      name: 'Centro Comercial Catia',
      place_id: 'ChIJV8P9lSZfKowRq0CzfZQUcd4',
      latitude: 10.515033,
      longitude: -66.944458,
      google_maps_url: undefined,
    });
    expect(anchoredUrl).toContain('10.515033');
    expect(anchoredUrl).not.toContain('?cid=');

    const rubroKeywords = buildRubroSearchKeywords(
      ['Farmacia', 'Salud'],
      ['24 horas', 'medicamentos'],
    );
    expect(rubroKeywords).toEqual(
      expect.arrayContaining([
        'Farmacia',
        'Salud',
        '24 horas',
        'medicamentos',
        'Farmacia 24 horas',
        'Farmacia medicamentos',
      ]),
    );
  });
});
