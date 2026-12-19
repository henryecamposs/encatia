// Fecha y hora: 2026-12-02 18:43:10-04:00 (America/Caracas)
import type { QueryClient } from '@tanstack/react-query';

export const DATA_FRESHNESS_MS = 5 * 60 * 1000; // 5 minutos
export const DATA_RETENTION_MS = 8 * 60 * 60 * 1000; // 8 horas en storage local
export const IMAGE_MIN_CACHE_MS = 24 * 60 * 60 * 1000; // 24 horas mínimo

export const PERSIST_CACHE_STORAGE_KEY = 'encatia_rq_cache_v2';

interface PersistedQueryEntry {
  queryKey: readonly unknown[];
  data: unknown;
  dataUpdatedAt: number;
}

interface PersistedCachePayload {
  buildId: string;
  savedAt: number;
  entries: PersistedQueryEntry[];
}

const NON_PERSISTED_ROOT_KEYS = new Set([
  'outbound-message-logs',
  'outbound-message-queue',
  'captured-leads',
  'aipos-leads',
  'conversations',
  'messages',
  'metrics',
  'raw-businesses',
  'scan-jobs',
  'venezuela-geo-library',
]);

function isPersistableQuery(queryKey: readonly unknown[], data: unknown): boolean {
  if (data === undefined || data === null) return false;
  const root = String(queryKey[0] ?? '');
  if (NON_PERSISTED_ROOT_KEYS.has(root)) return false;
  return true;
}

export function hydrateQueryClientFromStorage(
  queryClient: QueryClient,
  buildId: string,
  now = Date.now(),
): number {
  if (typeof window === 'undefined' || !window.localStorage) return 0;

  try {
    const raw = window.localStorage.getItem(PERSIST_CACHE_STORAGE_KEY);
    if (!raw) return 0;

    const parsed = JSON.parse(raw) as Partial<PersistedCachePayload>;
    if (
      !parsed ||
      parsed.buildId !== buildId ||
      typeof parsed.savedAt !== 'number' ||
      !Array.isArray(parsed.entries)
    ) {
      window.localStorage.removeItem(PERSIST_CACHE_STORAGE_KEY);
      return 0;
    }

    if (now - parsed.savedAt > DATA_RETENTION_MS) {
      window.localStorage.removeItem(PERSIST_CACHE_STORAGE_KEY);
      return 0;
    }

    let hydratedCount = 0;
    for (const entry of parsed.entries) {
      if (
        !entry ||
        !Array.isArray(entry.queryKey) ||
        typeof entry.dataUpdatedAt !== 'number' ||
        now - entry.dataUpdatedAt > DATA_RETENTION_MS
      ) {
        continue;
      }
      if (!isPersistableQuery(entry.queryKey, entry.data)) continue;

      queryClient.setQueryData(entry.queryKey, entry.data, {
        updatedAt: entry.dataUpdatedAt,
      });
      hydratedCount += 1;
    }

    return hydratedCount;
  } catch {
    try {
      window.localStorage.removeItem(PERSIST_CACHE_STORAGE_KEY);
    } catch {
      // ignore
    }
    return 0;
  }
}

export function persistQueryClientSnapshot(
  queryClient: QueryClient,
  buildId: string,
  now = Date.now(),
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    const entries: PersistedQueryEntry[] = [];
    for (const q of queryClient.getQueryCache().getAll()) {
      if (q.state.status !== 'success') continue;
      if (!isPersistableQuery(q.queryKey, q.state.data)) continue;
      if (now - q.state.dataUpdatedAt > DATA_RETENTION_MS) continue;
      entries.push({
        queryKey: q.queryKey,
        data: q.state.data,
        dataUpdatedAt: q.state.dataUpdatedAt,
      });
    }

    const payload: PersistedCachePayload = {
      buildId,
      savedAt: now,
      entries,
    };

    window.localStorage.setItem(PERSIST_CACHE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function subscribeQueryClientPersistence(
  queryClient: QueryClient,
  buildId: string,
): () => void {
  if (typeof window === 'undefined') return () => {};

  let timer: number | null = null;
  const scheduleSave = () => {
    if (timer !== null) return;
    timer = window.setTimeout(() => {
      timer = null;
      persistQueryClientSnapshot(queryClient, buildId);
    }, 600);
  };

  const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
    if (event.type === 'updated' || event.type === 'added' || event.type === 'removed') {
      scheduleSave();
    }
  });

  return () => {
    unsubscribeQueries();
    if (timer !== null) {
      window.clearTimeout(timer);
    }
  };
}
