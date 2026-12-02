// Fecha y hora: 2026-12-02 18:44:45-04:00 (America/Caracas)
import { beforeEach, describe, expect, it } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import {
  DATA_FRESHNESS_MS,
  DATA_RETENTION_MS,
  IMAGE_MIN_CACHE_MS,
  PERSIST_CACHE_STORAGE_KEY,
  hydrateQueryClientFromStorage,
  persistQueryClientSnapshot,
} from '../query-persister';
import { purgeLegacyDemoStorage } from '../queries';

describe('query-persister (Persistencia 5 min frescura / 24 h retención y purga demo)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('enforces 5-minute freshness and 24-hour retention constants', () => {
    expect(DATA_FRESHNESS_MS).toBe(5 * 60 * 1000);
    expect(DATA_RETENTION_MS).toBe(24 * 60 * 60 * 1000);
    expect(IMAGE_MIN_CACHE_MS).toBeGreaterThanOrEqual(24 * 60 * 60 * 1000);
  });

  it('persists and hydrates real query data within 24h for matching buildId', () => {
    const qc1 = new QueryClient();
    const now = 1_796_250_000_000;
    qc1.setQueryData(['businesses', false, 'zone-catia'], [{ id: 'b1', name: 'Real Store' }], {
      updatedAt: now - 2 * 60 * 1000,
    });
    persistQueryClientSnapshot(qc1, 'build-101', now);

    const qc2 = new QueryClient();
    const hydrated = hydrateQueryClientFromStorage(qc2, 'build-101', now + 3 * 60 * 1000);
    expect(hydrated).toBe(1);
    expect(qc2.getQueryData(['businesses', false, 'zone-catia'])).toEqual([
      { id: 'b1', name: 'Real Store' },
    ]);
  });

  it('drops persisted cache when buildId changes or retention exceeds 24h', () => {
    const qc1 = new QueryClient();
    const now = 1_796_250_000_000;
    qc1.setQueryData(['geo-states'], [{ id: 's1', name: 'Distrito Capital' }], {
      updatedAt: now,
    });
    persistQueryClientSnapshot(qc1, 'build-old', now);

    // Build mismatch (app actualizada en móvil)
    const qcWrongBuild = new QueryClient();
    expect(hydrateQueryClientFromStorage(qcWrongBuild, 'build-new', now + 1000)).toBe(0);
    expect(window.localStorage.getItem(PERSIST_CACHE_STORAGE_KEY)).toBeNull();

    // Expired > 24h
    persistQueryClientSnapshot(qc1, 'build-new', now);
    const qcExpired = new QueryClient();
    expect(
      hydrateQueryClientFromStorage(qcExpired, 'build-new', now + DATA_RETENTION_MS + 1000),
    ).toBe(0);
    expect(window.localStorage.getItem(PERSIST_CACHE_STORAGE_KEY)).toBeNull();
  });

  it('purges legacy demo storage and seed welcome notifications', () => {
    window.localStorage.setItem('encatia_demo_db_v1', '{"businesses":[]}');
    window.localStorage.setItem(
      'encatia_notifications_v1',
      JSON.stringify([{ id: 'notif-welcome-1', title: 'Demo' }]),
    );

    purgeLegacyDemoStorage();

    expect(window.localStorage.getItem('encatia_demo_db_v1')).toBeNull();
    expect(window.localStorage.getItem('encatia_notifications_v1')).toBeNull();
  });
});
