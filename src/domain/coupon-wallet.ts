// Fecha y hora: 2026-12-06 12:15:00-04:00 (America/Caracas)
import type { SavedWalletCoupon } from './types';
import { formatCaracasShortDate, getCaracasNow } from './time-caracas';

export const COUPON_WALLET_STORAGE_KEY = 'encatia_coupon_wallet_v1';

export function buildCouponQrPayload(offerId: string, deviceId: string, couponCode: string): string {
  return `encatia://cupon/${offerId}/${deviceId}?code=${encodeURIComponent(couponCode)}`;
}

export function readWalletCoupons(): SavedWalletCoupon[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(COUPON_WALLET_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedWalletCoupon[]) : [];
  } catch {
    return [];
  }
}

export function saveCouponToWallet(
  input: Omit<SavedWalletCoupon, 'id' | 'saved_at' | 'qr_payload'> & { deviceId: string },
): SavedWalletCoupon[] {
  const existing = readWalletCoupons();
  const id = `${input.offer_id}:${input.deviceId}`;
  const entry: SavedWalletCoupon = {
    id,
    offer_id: input.offer_id,
    business_id: input.business_id,
    business_name: input.business_name,
    business_slug: input.business_slug,
    business_whatsapp: input.business_whatsapp,
    sector_label: input.sector_label,
    offer_title: input.offer_title,
    discount_label: input.discount_label,
    coupon_code: input.coupon_code,
    valid_until: input.valid_until,
    saved_at: getCaracasNow().isoCaracas,
    qr_payload: buildCouponQrPayload(input.offer_id, input.deviceId, input.coupon_code),
  };

  const next = [entry, ...existing.filter((item) => item.id !== id && item.offer_id !== input.offer_id)].slice(
    0,
    60,
  );
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(COUPON_WALLET_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function removeCouponFromWallet(offerId: string): SavedWalletCoupon[] {
  const next = readWalletCoupons().filter((item) => item.offer_id !== offerId);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(COUPON_WALLET_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function renderCouponCardPngDataUrl(coupon: SavedWalletCoupon, qrCanvas?: HTMLCanvasElement | null): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 440;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Fondo asfalto oscuro
  ctx.fillStyle = '#121417';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Franja superior naranja dPana
  ctx.fillStyle = '#FF5C33';
  ctx.fillRect(0, 0, canvas.width, 16);

  // Badge descuento
  ctx.fillStyle = '#D90429';
  ctx.fillRect(36, 44, 210, 38);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText((coupon.discount_label || 'OFERTA').slice(0, 18).toUpperCase(), 50, 70);

  // Marca y comercio
  ctx.fillStyle = '#FF5C33';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('esmasbarato.com · CUPÓN GUARDADO', 268, 70);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(coupon.business_name.slice(0, 28), 36, 134);

  ctx.fillStyle = '#D1D5DB';
  ctx.font = '22px sans-serif';
  ctx.fillText(coupon.offer_title.slice(0, 42), 36, 174);

  // Caja del código
  ctx.fillStyle = '#1C2026';
  ctx.fillRect(36, 206, 430, 118);
  ctx.strokeStyle = '#FF5C33';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 206, 430, 118);

  ctx.fillStyle = '#9CA3AF';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('CÓDIGO DE CANJE EN TIENDA', 56, 238);

  ctx.fillStyle = '#FFB800';
  ctx.font = 'bold 42px monospace';
  ctx.fillText(coupon.coupon_code.slice(0, 14), 56, 294);

  // Vigencia y sector
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '18px sans-serif';
  ctx.fillText(`Sector: ${coupon.sector_label}`, 36, 368);
  ctx.fillText(`Válido hasta: ${formatCaracasShortDate(coupon.valid_until)} (Hora VE)`, 36, 398);

  // QR a la derecha
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(504, 116, 220, 220);
  if (qrCanvas) {
    ctx.drawImage(qrCanvas, 514, 126, 200, 200);
  } else {
    ctx.fillStyle = '#121417';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('QR CANJE', 566, 232);
  }

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '14px sans-serif';
  ctx.fillText('Presenta en caja sin conexión', 518, 364);

  return canvas.toDataURL('image/png');
}
