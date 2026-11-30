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
});
