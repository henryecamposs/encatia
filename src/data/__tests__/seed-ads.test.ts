// Fecha y hora: 2026-12-19 08:20:00-04:00 (America/Caracas)
import { describe, expect, it } from 'vitest';
import {
  buildInlineAdMap,
  buildRowAlignedCommunityEntries,
  createDefaultSectionBanners,
  createSeedPublicidades,
  filterActivePublicidades,
  resolvePublicidadTargetSlug,
} from '../seed-ads';
import type { Business } from '@/domain/types';

describe('seed-ads & publicidades helpers', () => {
  it('generates 20 active seed publicidades with mobile and web banners', () => {
    const ads = createSeedPublicidades(new Date('2026-12-19T08:00:00-04:00'));
    expect(ads).toHaveLength(20);
    for (const ad of ads) {
      expect(ad.mobile_banner_url.startsWith('/ads/')).toBe(true);
      expect(ad.web_banner_url.startsWith('/ads/')).toBe(true);
      expect(ad.display_duration_sec).toBeGreaterThanOrEqual(2);
      expect(ad.cost_usd).toBeGreaterThan(0);
    }
  });

  it('filters hero and inline ads cleanly while excluding paused or expired items', () => {
    const now = new Date('2026-12-19T08:00:00-04:00');
    const ads = createSeedPublicidades(now);
    ads[0]!.is_active = false;
    ads[1]!.expires_at = '2026-12-18T00:00:00-04:00';

    const heroAds = filterActivePublicidades(ads, 'zone-catia', 'hero', now.getTime());
    const inlineAds = filterActivePublicidades(ads, 'zone-catia', 'inline', now.getTime());

    expect(heroAds.some((a) => a.id === ads[0]!.id)).toBe(false);
    expect(heroAds.some((a) => a.id === ads[1]!.id)).toBe(false);
    expect(heroAds.length).toBeGreaterThan(0);
    expect(inlineAds.length).toBeGreaterThan(0);
  });

  it('inserts inline ads every 10 to 15 items deterministically', () => {
    const ads = createSeedPublicidades();
    const inlineAds = filterActivePublicidades(ads, 'zone-catia', 'inline');
    const map = buildInlineAdMap(60, inlineAds, 'zone-catia-test');

    const indices = [...map.keys()].sort((a, b) => a - b);
    expect(indices.length).toBeGreaterThanOrEqual(3);
    let prev = -1;
    for (const idx of indices) {
      const gap = idx - prev;
      expect(gap).toBeGreaterThanOrEqual(10);
      expect(gap).toBeLessThanOrEqual(15);
      prev = idx;
    }
  });

  it('resolves target business slug accurately with category/verified fallback', () => {
    const ads = createSeedPublicidades();
    const mockBiz = [
      {
        id: 'b-1',
        slug: 'el-campanario-de-catia',
        name: 'El Campanario de Catia',
        category: 'comida',
        is_verified: true,
      },
    ] as unknown as Business[];

    expect(resolvePublicidadTargetSlug(ads[0]!, mockBiz)).toBe('el-campanario-de-catia');
    expect(resolvePublicidadTargetSlug(ads[5]!, mockBiz)).toBe('el-campanario-de-catia');
  });

  it('aligns 1-col, 2-col, and 4-col inline ads to complete 4-column rows without gaps', () => {
    const ads = createSeedPublicidades();
    const inlineAds = filterActivePublicidades(ads, 'zone-catia', 'inline');
    for (const count of [17, 18, 19, 20, 31]) {
      const mockBusinesses = Array.from({ length: count }, (_, idx) => ({
        id: `biz-${idx}`,
        slug: `biz-${idx}`,
        name: `Comercio ${idx}`,
      })) as unknown as Business[];

      const entries = buildRowAlignedCommunityEntries(mockBusinesses, inlineAds, `seed-${count}`);
      let runningCols = 0;
      for (const entry of entries) {
        if (entry.kind === 'ad' && entry.colSpan === 4) {
          expect(runningCols % 4).toBe(0);
        }
        runningCols += entry.kind === 'business' ? 1 : entry.colSpan;
      }
      expect(runningCols % 4).toBe(0);
    }

    const banners = createDefaultSectionBanners();
    expect(banners.ofertas.section_key).toBe('ofertas');
    expect(banners.comercios.section_key).toBe('comercios');
    expect(banners.otros_comercios.section_key).toBe('otros_comercios');
  });
});
