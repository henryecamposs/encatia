// Fecha y hora: 2026-12-02 09:53:00-04:00 (America/Caracas)
import { describe, expect, it } from 'vitest';
import { DEFAULT_GEO_STATES, DEFAULT_ZONES } from '@/domain/constants';
import {
  buildAnchorSeo,
  buildBusinessIndexNowUrls,
  buildBusinessSeo,
  buildCategorySeo,
  buildGoogleBusinessBulkCsv,
  buildHomeSeo,
  buildNationalGbpKit,
  buildSocialShareKit,
  buildTagSeo,
  extractActiveTagSummaries,
  slugifySeoTag,
} from '@/domain/seo';
import { DemoLocalRepository } from '@/data/demo-repository';
import {
  filterGeoAnchorsMultilevel,
  loadVenezuelaGeoLibrary,
  mergeGeoLibraryWithLiveDb,
} from '@/data/venezuela-geo-library';

describe('SEO Hiperlocal, Biblioteca Nacional 24 Estados y Google Business Profile', () => {
  it('incluye las 24 entidades federales de Venezuela en DEFAULT_GEO_STATES y en la biblioteca precargable', async () => {
    expect(DEFAULT_GEO_STATES).toHaveLength(24);
    const lib = await loadVenezuelaGeoLibrary();
    expect(lib.states).toHaveLength(24);
    expect(lib.zones.length).toBeGreaterThanOrEqual(48);
    expect(lib.sectors.length).toBeGreaterThanOrEqual(120);
    expect(lib.blocks.length).toBeGreaterThanOrEqual(250);
    expect(lib.anchors.length).toBeGreaterThanOrEqual(390);
  });

  it('filtra puntos de referencia por estado, zona, sector, cuadra y tipo de referencia', async () => {
    const lib = await loadVenezuelaGeoLibrary();

    const byState = filterGeoAnchorsMultilevel(
      lib.anchors,
      { stateId: 'state-distrito-capital' },
      lib.zones,
    );
    expect(byState.length).toBeGreaterThan(20);
    expect(byState.every((a) => a.state_id === 'state-distrito-capital')).toBe(true);

    const byZoneAndType = filterGeoAnchorsMultilevel(
      lib.anchors,
      { zoneId: 'zone-catia', anchorType: 'METRO' },
      lib.zones,
    );
    expect(byZoneAndType.length).toBeGreaterThanOrEqual(2);
    expect(byZoneAndType.some((a) => a.name.includes('Pérez Bonalde'))).toBe(true);

    const sampleBlock = lib.blocks.find((b) => b.zone_id === 'zone-catia');
    expect(sampleBlock).toBeDefined();
    const byBlock = filterGeoAnchorsMultilevel(
      lib.anchors,
      { blockId: sampleBlock!.id },
      lib.zones,
    );
    expect(byBlock.length).toBeGreaterThanOrEqual(1);
    expect(byBlock.every((a) => a.block_id === sampleBlock!.id)).toBe(true);
  });

  it('precarga en 1 clic toda Venezuela en DemoLocalRepository y permite consultar referencias por slug', async () => {
    window.localStorage.clear();
    const repo = new DemoLocalRepository();
    const res = await repo.preloadGeoLibrary({
      scope: 'all_venezuela',
      include_blocks: true,
      include_anchors: true,
    });
    expect(res.states_upserted).toBe(24);
    expect(res.zones_upserted).toBeGreaterThanOrEqual(48);
    expect(res.anchors_upserted).toBeGreaterThanOrEqual(390);

    const zuliaZones = await repo.listZones('state-zulia');
    expect(zuliaZones.length).toBeGreaterThanOrEqual(1);

    const metroAnchor = await repo.getGeoAnchorBySlug('estacion-metro-perez-bonalde-catia');
    expect(metroAnchor).not.toBeNull();
    expect(metroAnchor?.name).toContain('Pérez Bonalde');
  });

  it('genera metadatos SEO, JSON-LD @graph válido y kit Google Business nacional de esmasbarato.com', async () => {
    const repo = new DemoLocalRepository();
    const businesses = await repo.listBusinesses();
    const sampleBiz = businesses.find((b) => b.is_verified) ?? businesses[0]!;
    const zone = DEFAULT_ZONES[0]!;

    const stateSeo = buildHomeSeo({
      mode: 'state',
      activeState: DEFAULT_GEO_STATES[0]!,
      activeZone: zone,
    });
    expect(stateSeo.canonicalUrl).toBe('https://encaracas.esmasbarato.com/');
    expect(stateSeo.title).toContain('encaracas');

    const bizSeo = buildBusinessSeo({
      business: sampleBiz,
      zone,
      offers: [],
      ratingSummary: {
        score: 4.8,
        total_reviews: 14,
        has_ratings: true,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 3, 5: 11 },
      },
    });
    expect(bizSeo.ogType).toBe('business.business');
    expect(bizSeo.jsonLdGraph?.length).toBe(3);

    const lib = await loadVenezuelaGeoLibrary();
    const anchorSeo = buildAnchorSeo({
      anchor: lib.anchors[0]!,
      state: lib.states[0]!,
      zone,
      nearbyBusinessesCount: 9,
    });
    expect(anchorSeo.canonicalUrl).toContain('/referencia/');

    const gbpKit = buildNationalGbpKit();
    expect(gbpKit.businessName).toBe('esmasbarato.com');
    expect(gbpKit.businessMode).toBe('SERVICE_AREA_BUSINESS');
    expect(gbpKit.shortDescription750.length).toBeLessThanOrEqual(750);

    const csv = buildGoogleBusinessBulkCsv([sampleBiz], [zone], true);
    expect(csv).toContain('ESMASBARATO-VE-NACIONAL');
    expect(csv).toContain(sampleBiz.name);

    const social = buildSocialShareKit({
      url: 'https://esmasbarato.com',
      title: 'esmasbarato.com',
      summary: 'Ofertas en Venezuela',
    });
    expect(social.instagramBioLink).toContain('utm_source=instagram');
    expect(social.whatsappShareHref).toContain('wa.me');
  });

  it('normaliza e indexa categorías, #tags comerciales, URLs IndexNow y entidades geográficas dinámicas (Spec 14)', async () => {
    expect(slugifySeoTag('#dPana Soft · Facturación Fiscal!')).toBe('dpana-soft-facturacion-fiscal');
    expect(slugifySeoTag('  24 Horas / Delivery  ')).toBe('24-horas-delivery');

    const repo = new DemoLocalRepository();
    const businesses = await repo.listBusinesses();
    const first = businesses[0]!;
    const taggedBiz = {
      ...first,
      slug: 'dpana-soft',
      name: 'dPana Soft',
      status: 'active' as const,
      tags: ['Software POS', 'Facturación Fiscal', '#dPanaSoft'],
    };

    const tagSummaries = extractActiveTagSummaries([taggedBiz]);
    expect(tagSummaries.map((t) => t.slug)).toContain('software-pos');
    expect(tagSummaries.map((t) => t.slug)).toContain('facturacion-fiscal');
    expect(tagSummaries.map((t) => t.slug)).toContain('dpanasoft');

    const catSeo = buildCategorySeo({
      category: 'tecnicos-reparacion',
      businessesCount: 12,
      offersCount: 3,
      topTags: tagSummaries,
      sampleBusinesses: [taggedBiz],
    });
    expect(catSeo.canonicalUrl).toBe('https://esmasbarato.com/categoria/tecnicos-reparacion');
    expect(catSeo.jsonLdGraph?.length).toBe(3);

    const tagSeo = buildTagSeo({
      tagSlug: 'software-pos',
      tagLabel: 'Software POS',
      businessesCount: 4,
      offersCount: 1,
      relatedCategories: ['tecnicos-reparacion'],
      sampleBusinesses: [taggedBiz],
    });
    expect(tagSeo.canonicalUrl).toBe('https://esmasbarato.com/tag/software-pos');
    expect(tagSeo.h1).toContain('#Software POS');

    const indexNowUrls = buildBusinessIndexNowUrls({
      ...taggedBiz,
      zoneSlug: 'catia',
    });
    expect(indexNowUrls).toContain('https://esmasbarato.com/comercio/dpana-soft');
    expect(indexNowUrls).toContain('https://esmasbarato.com/categoria/' + taggedBiz.category);
    expect(indexNowUrls).toContain('https://esmasbarato.com/tag/software-pos');
    expect(indexNowUrls).toContain('https://esmasbarato.com/zona/catia');

    const baseLib = await loadVenezuelaGeoLibrary();
    const merged = mergeGeoLibraryWithLiveDb(baseLib, {
      anchors: [
        {
          id: 'anc-dynamic-dpana-hq',
          zone_id: 'zone-catia',
          slug: 'torre-comercial-dpana-catia',
          name: 'Torre Comercial dPana',
          anchor_type: 'LANDMARK',
          address_short: 'Av. Sucre, Catia',
          latitude: 10.513,
          longitude: -66.943,
          is_active: true,
          created_at: '2026-12-03T10:00:00-04:00',
        },
      ],
    });
    expect(merged.counts.anchors).toBe(baseLib.counts.anchors + 1);
    expect(merged.anchors.some((a) => a.slug === 'torre-comercial-dpana-catia')).toBe(true);
  });
});
