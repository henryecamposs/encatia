// Fecha y hora: 2026-12-06 12:40:00-04:00 (America/Caracas)
import { beforeEach, describe, expect, it } from 'vitest';
import {
  canNotifyRadarBlock,
  detectTrafficSourceFromLocation,
  formatDistanceMeters,
  markRadarBlockNotified,
} from './radar';
import {
  buildCouponQrPayload,
  readWalletCoupons,
  removeCouponFromWallet,
  saveCouponToWallet,
} from './coupon-wallet';
import { DemoLocalRepository } from '@/data/demo-repository';

describe('Spec 16 — Radar, Billetera de Cupones y Panel Comerciante Pro', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('detecta origen de tráfico QR fachada, radar, Google y directo', () => {
    expect(detectTrafficSourceFromLocation('?src=qr_fachada&block=b1', '')).toBe('qr_fachada');
    expect(detectTrafficSourceFromLocation('?src=radar_gps', '')).toBe('radar_gps');
    expect(detectTrafficSourceFromLocation('', 'https://www.google.com/search?q=catia')).toBe(
      'google_seo',
    );
    expect(detectTrafficSourceFromLocation('', '')).toBe('direct');
  });

  it('respeta cooldown de 4 horas por cuadra en Radar GPS', () => {
    const t0 = 1_700_000_000_000;
    expect(canNotifyRadarBlock('blk-01', t0)).toBe(true);
    markRadarBlockNotified('blk-01', t0);
    expect(canNotifyRadarBlock('blk-01', t0 + 60 * 60 * 1000)).toBe(false); // 1h después
    expect(canNotifyRadarBlock('blk-01', t0 + 4 * 60 * 60 * 1000 + 1)).toBe(true); // >4h después
    expect(formatDistanceMeters(85)).toBe('85 m');
    expect(formatDistanceMeters(1350)).toBe('1.4 km');
  });

  it('guarda, lee y elimina cupones en la Billetera Offline con payload QR', () => {
    const payload = buildCouponQrPayload('off-1', 'dev-123', 'CATIA2X1');
    expect(payload).toContain('encatia://cupon/off-1/dev-123');

    saveCouponToWallet({
      deviceId: 'dev-123',
      offer_id: 'off-1',
      business_id: 'biz-1',
      business_name: 'Arepera El Bulevar',
      business_slug: 'arepera-el-bulevar',
      business_whatsapp: '584141112233',
      sector_label: 'Bulevar de Catia',
      offer_title: '2x1 en Arepas',
      discount_label: '2x1 HOY',
      coupon_code: 'CATIA2X1',
      valid_until: '2026-12-31T23:59:00-04:00',
    });

    const list = readWalletCoupons();
    expect(list).toHaveLength(1);
    expect(list[0]!.coupon_code).toBe('CATIA2X1');

    const afterRemove = removeCouponFromWallet('off-1');
    expect(afterRemove).toHaveLength(0);
  });

  it('soporta respuesta pública a reseñas, extensión de oferta y desglose de origen en DemoLocalRepository', async () => {
    const repo = new DemoLocalRepository();
    const businesses = await repo.listBusinesses();
    const biz = businesses[0]!;
    const offer = await repo.createOffer({
      business_id: biz.id,
      title: 'Promo Test Vigencia',
      description: 'Descripción prueba extensión',
      badge_label: '2x1 HOY',
      duration_days: 3,
      autoApprove: true,
    });

    await repo.recordMetric(biz.id, 'profile_view', null, 'dev-1', 'qr_fachada');
    await repo.recordMetric(biz.id, 'profile_view', null, 'dev-2', 'google_seo');

    const breakdown = await repo.getMerchantTrafficBreakdown(biz.id, 30);
    expect(breakdown.some((b) => b.source === 'qr_fachada' && b.count >= 1)).toBe(true);

    const review = await repo.addBusinessReview({
      businessId: biz.id,
      deviceId: 'dev-9',
      authorName: 'Carlos P.',
      rating: 5,
      comment: 'Excelente atención con Pago Móvil',
    });

    const replied = await repo.replyBusinessReviewByPin({
      businessId: biz.id,
      phone: biz.whatsapp_phone,
      pin: biz.merchant_pin || '1234',
      reviewId: review.id,
      reply: '¡Gracias por tu visita Carlos!',
    });
    expect(replied.merchant_reply).toBe('¡Gracias por tu visita Carlos!');

    const prevValidMs = Date.parse(offer.expires_at);
    const extended = await repo.extendMerchantOfferByPin({
      businessId: biz.id,
      phone: biz.whatsapp_phone,
      pin: biz.merchant_pin || '1234',
      offerId: offer.id,
      days: 7,
    });
    expect(Date.parse(extended.expires_at)).toBeGreaterThan(prevValidMs);

    const recs = await repo.getMerchantRecommendations(biz.id);
    expect(Array.isArray(recs)).toBe(true);
  });
});
