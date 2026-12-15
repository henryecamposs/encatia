import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_STORAGE_KEY, DemoLocalRepository } from '../demo-repository';

describe('DemoLocalRepository', () => {
  let repo: DemoLocalRepository;

  beforeEach(() => {
    window.localStorage.clear();
    repo = new DemoLocalRepository();
  });

  it('loads realistic Catia businesses and ranked approved offers', async () => {
    const businesses = await repo.listBusinesses();
    expect(businesses.length).toBeGreaterThanOrEqual(12);
    expect(businesses.filter((b) => b.is_verified).length).toBe(12);
    expect(businesses.filter((b) => !b.is_verified).length).toBe(55);

    const rankedOffers = await repo.listRankedOffers();
    expect(rankedOffers.length).toBeGreaterThanOrEqual(6);
    // Boosted offer must come first
    expect(rankedOffers[0]?.has_active_boost).toBe(true);
    // Pending moderation offer must NOT appear in ranked public offers
    expect(rankedOffers.find((o) => o.moderation_status !== 'approved')).toBeUndefined();
  });

  it('recovers gracefully from corrupted localStorage JSON (Review Focus #4)', async () => {
    window.localStorage.setItem(DEMO_STORAGE_KEY, '{corrupted_json_!!!');
    const businesses = await repo.listBusinesses();
    expect(businesses.length).toBeGreaterThanOrEqual(12);
  });

  it('creates business with normalized phone, PIN and collision-free slug', async () => {
    const created = await repo.createBusiness({
      name: 'Barbería El Bulevar',
      tagline: 'Nueva sucursal',
      description: 'Segunda sucursal en Catia',
      category: 'barberias-estetica',
      sector: 'bulevar-catia',
      landmark_reference: 'Cerca de la Plaza',
      whatsapp_phone: '0414-999.88.77',
      payment_methods: ['pago-movil'],
      has_delivery: false,
      welcome_message: 'Hola bienvenido',
    });

    expect(created.slug).toBe('barberia-el-bulevar-2');
    expect(created.whatsapp_phone).toBe('584149998877');
    expect(created.merchant_pin).toMatch(/^\d{4}$/);

    const authOk = await repo.authenticateMerchantByPin(
      '0414-999-8877',
      created.merchant_pin!,
    );
    expect(authOk?.business.id).toBe(created.id);
  });

  it('requires manual admin moderation for merchant-created offers', async () => {
    const offer = await repo.createOffer({
      business_id: 'biz-barberia-bulevar',
      title: 'Promo Corte Miércoles',
      description: 'Corte clásico económico los miércoles',
      badge_label: 'MIÉRCOLES',
      duration_days: 5,
    });

    expect(offer.moderation_status).toBe('pending');
    const beforeApprove = await repo.listRankedOffers();
    expect(beforeApprove.find((o) => o.id === offer.id)).toBeUndefined();

    await repo.updateOffer(offer.id, { moderation_status: 'approved', boost_hours: 24 });
    const afterApprove = await repo.listRankedOffers();
    expect(afterApprove.find((o) => o.id === offer.id)?.has_active_boost).toBe(true);
  });

  it('tracks live chat starts and WhatsApp clicks in business metrics', async () => {
    const before = await repo.getBusinessMetrics('biz-repuestos-la-silsa');

    const { conversation } = await repo.sendVisitorMessage({
      businessId: 'biz-repuestos-la-silsa',
      visitorToken: 'vis_test_99',
      visitorName: 'Pedro',
      body: '¿Tienen filtro de aceite para Corsa?',
    });

    await repo.recordMetric('biz-repuestos-la-silsa', 'whatsapp_click');

    const after = await repo.getBusinessMetrics('biz-repuestos-la-silsa');
    expect(after.chats_started).toBe(before.chats_started + 1);
    expect(after.whatsapp_clicks).toBe(before.whatsapp_clicks + 1);

    const msgs = await repo.listMessages(conversation.id);
    expect(msgs.some((m) => m.sender_type === 'visitor' && m.body.includes('Corsa'))).toBe(true);
  });

  it('loads 4-level Geo-Tree, 10 Catia anchors, deduplicates pilot grid scans, and migrates prospects in 1 click', async () => {
    const states = await repo.listGeoStates();
    expect(states.some((s) => s.id === 'state-distrito-capital')).toBe(true);

    const caracasZones = await repo.listZones('state-distrito-capital');
    expect(caracasZones.some((z) => z.id === 'zone-catia')).toBe(true);

    const sectors = await repo.listGeoSectors('zone-catia');
    expect(sectors.length).toBeGreaterThanOrEqual(12);

    const anchors = await repo.listGeoAnchors('zone-catia');
    expect(anchors).toHaveLength(10);

    const pilotRaw = await repo.listRawBusinesses({
      zoneId: 'zone-catia',
      sectorSlug: 'perez-bonalde',
    });
    expect(pilotRaw.length).toBeGreaterThanOrEqual(6);
    expect(pilotRaw.every((r) => r.nearest_anchors.length > 0)).toBe(true);

    // Run pilot scan on Pérez Bonalde (includes 1 intentional duplicate place_id)
    const scanRes = await repo.runGridScanJob({
      state_id: 'state-distrito-capital',
      zone_id: 'zone-catia',
      sector_id: 'sec-catia-perez-bonalde',
      sector_slug: 'perez-bonalde',
      engine: 'gosom_maps',
    });
    expect(scanRes.deduplicated_count).toBeGreaterThanOrEqual(1);
    expect(scanRes.added_count).toBeGreaterThanOrEqual(2);

    // Verify 0 duplicate place_ids across entire rawBusinesses table
    const allRaw = await repo.listRawBusinesses();
    const nonNullPlaceIds = allRaw.map((r) => r.place_id).filter(Boolean);
    expect(new Set(nonNullPlaceIds).size).toBe(nonNullPlaceIds.length);

    // 1-click migrate a prospect into businesses
    const target = pilotRaw.find((r) => Boolean(r.whatsapp_e164))!;
    const { rawBusiness, business } = await repo.migrateRawBusiness(target.id);
    expect(rawBusiness.status).toBe('MIGRATED');
    expect(rawBusiness.migrated_business_id).toBe(business.id);
    expect(business.whatsapp_phone).toMatch(/^58\d{10}$/);
    expect(business.landmark_reference.length).toBeGreaterThan(8);
  });

  it('permite publicación masiva de prospectos Listos sin teléfono cuando allowWithoutPhone es true', async () => {
    const allRaw = await repo.listRawBusinesses();
    const noPhoneRaw = allRaw.find((r) => !r.whatsapp_e164 && r.status !== 'MIGRATED')!;
    expect(noPhoneRaw).toBeDefined();

    await expect(repo.migrateRawBusiness(noPhoneRaw.id)).rejects.toThrow(/WhatsApp/i);

    const migrated = await repo.migrateRawBusiness(noPhoneRaw.id, {
      allowWithoutPhone: true,
    });
    expect(migrated.rawBusiness.status).toBe('MIGRATED');
    expect(migrated.business.is_verified).toBe(false);
    expect(migrated.business.whatsapp_phone).toBe('');
  });
});
