// Fecha y hora: 2026-12-27 20:02:30-04:00 (America/Caracas)
import type { PublicidadAd, PublicidadSectionKey } from './types';

export interface StoredAdSectionQueue {
  orderedIds: string[];
  priorities: Record<string, number>;
  cursor: number;
  updatedAt: string;
}

export type StoredAdQueuesBySection = Partial<Record<PublicidadSectionKey, StoredAdSectionQueue>>;

export const ALL_AD_SECTIONS: PublicidadSectionKey[] = [
  'hero_banner',
  'extra_2col',
  'verified',
  'offers_fill',
  'inline_community',
  'system_ads',
];

const STORAGE_PREFIX = 'encatia_ad_rotation_queue_v1:';

function getStorageKey(zoneId?: string): string {
  return `${STORAGE_PREFIX}${zoneId && zoneId.trim() ? zoneId.trim() : 'all'}`;
}

export function sortAdsByPriorityAsc(ads: PublicidadAd[]): PublicidadAd[] {
  return [...ads].sort((a, b) => {
    const pa = Number.isFinite(a.priority_weight) ? a.priority_weight : 9999;
    const pb = Number.isFinite(b.priority_weight) ? b.priority_weight : 9999;
    if (pa !== pb) return pa - pb;
    const ca = Date.parse(a.created_at) || 0;
    const cb = Date.parse(b.created_at) || 0;
    if (cb !== ca) return cb - ca;
    return a.id.localeCompare(b.id);
  });
}

export function isAdEligibleForSection(
  ad: PublicidadAd,
  section: PublicidadSectionKey,
  zoneId?: string,
  nowMs: number = Date.now(),
): boolean {
  if (!ad.is_active) return false;
  if (zoneId && zoneId !== 'all' && ad.zone_id && ad.zone_id !== zoneId && ad.zone_id !== 'all') {
    return false;
  }
  const startMs = Date.parse(ad.starts_at);
  const expMs = Date.parse(ad.expires_at);
  if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  if (!Number.isNaN(expMs) && nowMs > expMs) return false;

  switch (section) {
    case 'hero_banner':
      return Boolean(ad.show_in_hero_banner) && !ad.is_system_ad;
    case 'extra_2col':
      return Boolean(ad.show_in_extra_2col) && !ad.is_system_ad;
    case 'verified':
      return Boolean(ad.show_in_verified) && !ad.is_system_ad;
    case 'offers_fill':
    case 'inline_community':
      return (ad.placement === 'inline' || ad.placement === 'both') && !ad.is_system_ad;
    case 'system_ads':
      return Boolean(ad.is_system_ad);
    default:
      return false;
  }
}

export function filterEligibleAdsForSection(
  ads: PublicidadAd[],
  section: PublicidadSectionKey,
  zoneId?: string,
  nowMs: number = Date.now(),
): PublicidadAd[] {
  return sortAdsByPriorityAsc(
    ads.filter((ad) => isAdEligibleForSection(ad, section, zoneId, nowMs)),
  );
}

export function reconcileStoredQueue(
  stored: StoredAdSectionQueue | null | undefined,
  eligibleAdsSorted: PublicidadAd[],
  nowIso: string = new Date().toISOString(),
): {
  queue: StoredAdSectionQueue;
  orderedAds: PublicidadAd[];
  didReorderForPriority: boolean;
} {
  if (eligibleAdsSorted.length === 0) {
    return {
      queue: { orderedIds: [], priorities: {}, cursor: 0, updatedAt: nowIso },
      orderedAds: [],
      didReorderForPriority: false,
    };
  }

  const byId = new Map<string, PublicidadAd>();
  const nextPriorities: Record<string, number> = {};
  for (const ad of eligibleAdsSorted) {
    byId.set(ad.id, ad);
    nextPriorities[ad.id] = ad.priority_weight ?? 9999;
  }

  if (!stored || !Array.isArray(stored.orderedIds) || stored.orderedIds.length === 0) {
    return {
      queue: {
        orderedIds: eligibleAdsSorted.map((a) => a.id),
        priorities: nextPriorities,
        cursor: 0,
        updatedAt: nowIso,
      },
      orderedAds: eligibleAdsSorted,
      didReorderForPriority: false,
    };
  }

  const validStoredIds = stored.orderedIds.filter((id) => byId.has(id));
  const validStoredSet = new Set(validStoredIds);
  const newAds = eligibleAdsSorted.filter((ad) => !validStoredSet.has(ad.id));

  const safePrevCursor =
    validStoredIds.length > 0 ? Math.max(0, stored.cursor) % validStoredIds.length : 0;
  const currentAdId = validStoredIds[safePrevCursor];
  const currentPriority = currentAdId
    ? (byId.get(currentAdId)?.priority_weight ?? 9999)
    : Number.POSITIVE_INFINITY;

  const existingPriorityChanged = validStoredIds.some((id) => {
    const prevP = stored.priorities?.[id];
    const nextP = byId.get(id)?.priority_weight;
    return prevP !== undefined && nextP !== undefined && prevP !== nextP;
  });

  const hasHigherPriorityNewAd = newAds.some(
    (ad) => (ad.priority_weight ?? 9999) < currentPriority,
  );

  if (existingPriorityChanged || hasHigherPriorityNewAd || validStoredIds.length === 0) {
    return {
      queue: {
        orderedIds: eligibleAdsSorted.map((a) => a.id),
        priorities: nextPriorities,
        cursor: 0,
        updatedAt: nowIso,
      },
      orderedAds: eligibleAdsSorted,
      didReorderForPriority: true,
    };
  }

  const mergedIds = [...validStoredIds, ...newAds.map((a) => a.id)];
  const orderedAds = mergedIds
    .map((id) => byId.get(id))
    .filter((ad): ad is PublicidadAd => Boolean(ad));

  return {
    queue: {
      orderedIds: mergedIds,
      priorities: nextPriorities,
      cursor: safePrevCursor % mergedIds.length,
      updatedAt: nowIso,
    },
    orderedAds,
    didReorderForPriority: false,
  };
}

export function loadAllSectionQueues(zoneId?: string): StoredAdQueuesBySection {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(getStorageKey(zoneId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoredAdQueuesBySection;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveAllSectionQueues(
  zoneId: string | undefined,
  queues: StoredAdQueuesBySection,
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(getStorageKey(zoneId), JSON.stringify(queues));
  } catch {
    // ignore storage quota
  }
}

export function loadSectionQueue(
  zoneId: string | undefined,
  section: PublicidadSectionKey,
): StoredAdSectionQueue | null {
  return loadAllSectionQueues(zoneId)[section] ?? null;
}

export function saveSectionQueue(
  zoneId: string | undefined,
  section: PublicidadSectionKey,
  queue: StoredAdSectionQueue,
): void {
  const all = loadAllSectionQueues(zoneId);
  all[section] = queue;
  saveAllSectionQueues(zoneId, all);
}

export function syncSectionQueuesOnBoot(
  ads: PublicidadAd[],
  zoneId?: string,
  nowMs: number = Date.now(),
): StoredAdQueuesBySection {
  const all = loadAllSectionQueues(zoneId);
  const nowIso = new Date(nowMs).toISOString();
  const next: StoredAdQueuesBySection = { ...all };

  for (const section of ALL_AD_SECTIONS) {
    const eligible = filterEligibleAdsForSection(ads, section, zoneId, nowMs);
    const { queue } = reconcileStoredQueue(all[section], eligible, nowIso);
    next[section] = queue;
  }

  saveAllSectionQueues(zoneId, next);
  return next;
}
