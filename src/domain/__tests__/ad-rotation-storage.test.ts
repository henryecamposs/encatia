// Fecha y hora: 2026-12-27 20:02:30-04:00 (America/Caracas)
import { describe, expect, it } from 'vitest';
import {
  filterEligibleAdsForSection,
  reconcileStoredQueue,
  type StoredAdSectionQueue,
} from '@/domain/ad-rotation-storage';
import type { PublicidadAd } from '@/domain/types';

function makeAd(overrides: Partial<PublicidadAd> & { id: string }): PublicidadAd {
  const now = '2026-12-27T20:00:00-04:00';
  return {
    business_id: null,
    business_name: `Comercio ${overrides.id}`,
    business_slug: `comercio-${overrides.id}`,
    zone_id: 'zone-catia',
    title: `Anuncio ${overrides.id}`,
    subtitle: 'Subtítulo',
    cta_label: 'Ver',
    badge_label: 'VIP',
    placement: 'both',
    col_span: 2,
    show_in_hero_banner: true,
    show_in_extra_2col: true,
    show_in_verified: false,
    is_system_ad: false,
    mobile_banner_url: '/ads/hero-mobile-seed.jpg',
    web_banner_url: '/ads/hero-web-seed.jpg',
    display_duration_sec: 6,
    starts_at: '2026-12-01T00:00:00-04:00',
    expires_at: '2027-02-01T00:00:00-04:00',
    cost_usd: 20,
    currency: 'USD',
    billing_status: 'paid',
    priority_weight: 50,
    target_category: null,
    impressions_count: 0,
    clicks_count: 0,
    is_active: true,
    notes: null,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

describe('ad-rotation-storage', () => {
  it('filters eligible ads by section flags and sorts by priority_weight ASC', () => {
    const ads = [
      makeAd({ id: 'ad-30', priority_weight: 30, show_in_extra_2col: true }),
      makeAd({ id: 'ad-10', priority_weight: 10, show_in_extra_2col: true }),
      makeAd({ id: 'ad-hidden', priority_weight: 5, show_in_extra_2col: false }),
      makeAd({ id: 'ad-paused', priority_weight: 1, show_in_extra_2col: true, is_active: false }),
    ];

    const eligible = filterEligibleAdsForSection(
      ads,
      'extra_2col',
      'zone-catia',
      Date.parse('2026-12-27T20:00:00-04:00'),
    );

    expect(eligible.map((a) => a.id)).toEqual(['ad-10', 'ad-30']);
  });

  it('preserves stored cursor and order when no higher-priority ad arrives', () => {
    const ads = [
      makeAd({ id: 'ad-10', priority_weight: 10 }),
      makeAd({ id: 'ad-20', priority_weight: 20 }),
      makeAd({ id: 'ad-30', priority_weight: 30 }),
    ];
    const stored: StoredAdSectionQueue = {
      orderedIds: ['ad-10', 'ad-20'],
      priorities: { 'ad-10': 10, 'ad-20': 20 },
      cursor: 1,
      updatedAt: '2026-12-27T19:00:00-04:00',
    };

    const result = reconcileStoredQueue(stored, ads);
    expect(result.didReorderForPriority).toBe(false);
    expect(result.queue.orderedIds).toEqual(['ad-10', 'ad-20', 'ad-30']);
    expect(result.queue.cursor).toBe(1);
  });

  it('reorders stored queue and resets cursor to 0 when a new ad has higher priority (smaller number)', () => {
    const ads = [
      makeAd({ id: 'ad-05', priority_weight: 5 }),
      makeAd({ id: 'ad-10', priority_weight: 10 }),
      makeAd({ id: 'ad-20', priority_weight: 20 }),
    ];
    const stored: StoredAdSectionQueue = {
      orderedIds: ['ad-10', 'ad-20'],
      priorities: { 'ad-10': 10, 'ad-20': 20 },
      cursor: 1,
      updatedAt: '2026-12-27T19:00:00-04:00',
    };

    const result = reconcileStoredQueue(stored, ads);
    expect(result.didReorderForPriority).toBe(true);
    expect(result.queue.orderedIds).toEqual(['ad-05', 'ad-10', 'ad-20']);
    expect(result.queue.cursor).toBe(0);
  });

  it('reorders stored queue when an existing ad priority changes', () => {
    const ads = [
      makeAd({ id: 'ad-20', priority_weight: 5 }),
      makeAd({ id: 'ad-10', priority_weight: 10 }),
    ];
    const stored: StoredAdSectionQueue = {
      orderedIds: ['ad-10', 'ad-20'],
      priorities: { 'ad-10': 10, 'ad-20': 20 },
      cursor: 1,
      updatedAt: '2026-12-27T19:00:00-04:00',
    };

    const result = reconcileStoredQueue(stored, ads);
    expect(result.didReorderForPriority).toBe(true);
    expect(result.queue.orderedIds).toEqual(['ad-20', 'ad-10']);
    expect(result.queue.cursor).toBe(0);
  });
});
