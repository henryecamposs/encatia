// Fecha y hora: 2026-12-01 18:02:30-04:00
import { describe, expect, it } from 'vitest';
import {
  buildClaimBusinessWhatsAppUrl,
  calculateGlobalBusinessScore,
  collectPermittedDeviceMetadata,
  formatFollowersWithPlus,
  generateUniqueDeviceId,
  getOrCreateDeviceId,
} from '../reputation';

describe('Reputación Global (1-5 ★), Device ID y Formato de Seguidores', () => {
  it('genera siempre un device_id único y persistente con metadatos permitidos', () => {
    const id1 = generateUniqueDeviceId();
    const id2 = generateUniqueDeviceId();
    expect(id1).toMatch(/^dev_/);
    expect(id2).toMatch(/^dev_/);
    expect(id1).not.toBe(id2);

    const persisted1 = getOrCreateDeviceId();
    const persisted2 = getOrCreateDeviceId();
    expect(persisted1).toBe(persisted2);

    const meta = collectPermittedDeviceMetadata(persisted1);
    expect(meta.device_id).toBe(persisted1);
    expect(meta.captured_at).toContain('-04:00');
  });

  it('devuelve 0.0 y has_ratings=false cuando el comercio no tiene opiniones ni base previa', () => {
    const summary = calculateGlobalBusinessScore([]);
    expect(summary.score).toBe(0);
    expect(summary.total_reviews).toBe(0);
    expect(summary.has_ratings).toBe(false);
  });

  it('calcula promedio Bayesiano ponderado del 1 al 5 combinando opiniones reales y base previa', () => {
    const withBaseline = calculateGlobalBusinessScore(
      [
        { rating: 5 },
        { rating: 5 },
        { rating: 4 },
      ],
      4.6,
      10,
    );
    expect(withBaseline.has_ratings).toBe(true);
    expect(withBaseline.total_reviews).toBe(13);
    expect(withBaseline.score).toBeGreaterThanOrEqual(4.5);
    expect(withBaseline.score).toBeLessThanOrEqual(5);

    const onlyPlatform = calculateGlobalBusinessScore([
      { rating: 5 },
      { rating: 5 },
      { rating: 5 },
      { rating: 4 },
    ]);
    expect(onlyPlatform.has_ratings).toBe(true);
    expect(onlyPlatform.total_reviews).toBe(4);
    expect(onlyPlatform.score).toBeGreaterThanOrEqual(4.5);
    expect(onlyPlatform.distribution[5]).toBe(3);
    expect(onlyPlatform.distribution[4]).toBe(1);
  });

  it('formatea seguidores con el signo + delante y construye WhatsApp de reclamo a soporte', () => {
    expect(formatFollowersWithPlus(18400)).toMatch(/^\+18[.,]400$/);
    expect(formatFollowersWithPlus(0)).toBeNull();
    expect(formatFollowersWithPlus(undefined)).toBeNull();

    const claimUrl = buildClaimBusinessWhatsAppUrl(
      { name: 'Barbería El Bulevar', slug: 'barberia-el-bulevar', sector: 'bulevar-catia' },
      'enCatia',
    );
    expect(claimUrl).toContain('https://wa.me/584147462136');
    expect(decodeURIComponent(claimUrl)).toContain('Barbería El Bulevar');
    expect(decodeURIComponent(claimUrl)).toContain('reclamar');
  });
});
