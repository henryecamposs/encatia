// Fecha y hora: 2026-12-27 20:02:30-04:00 (America/Caracas)
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  filterEligibleAdsForSection,
  loadSectionQueue,
  reconcileStoredQueue,
  saveSectionQueue,
} from '@/domain/ad-rotation-storage';
import type { PublicidadAd, PublicidadSectionKey } from '@/domain/types';

export interface UseAdRotationQueueResult {
  orderedAds: PublicidadAd[];
  visibleAds: PublicidadAd[];
  cursor: number;
  remainingSec: number;
  totalDurationSec: number;
  progressPct: number;
  isPaused: boolean;
  setPaused: (paused: boolean) => void;
  next: () => void;
  prev: () => void;
}

export function useAdRotationQueue(
  ads: PublicidadAd[],
  section: PublicidadSectionKey,
  zoneId?: string,
  visibleCount = 1,
): UseAdRotationQueueResult {
  const [isPaused, setPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false,
  );

  const reconciled = useMemo(() => {
    const eligible = filterEligibleAdsForSection(ads, section, zoneId);
    const stored = loadSectionQueue(zoneId, section);
    return reconcileStoredQueue(stored, eligible);
  }, [ads, section, zoneId]);

  const orderedAds = reconciled.orderedAds;
  const [cursor, setCursor] = useState<number>(() => reconciled.queue.cursor);

  // Sincronizar cursor con lo reconciliado en storage cuando cambia la lista o se reordena por prioridad
  useEffect(() => {
    saveSectionQueue(zoneId, section, reconciled.queue);
    setCursor(reconciled.queue.cursor);
  }, [zoneId, section, reconciled.queue]);

  const safeCursor = orderedAds.length > 0 ? ((cursor % orderedAds.length) + orderedAds.length) % orderedAds.length : 0;
  const leadAd = orderedAds[safeCursor] ?? null;
  const totalDurationSec = leadAd
    ? Math.min(60, Math.max(2, Number(leadAd.display_duration_sec) || 6))
    : 6;

  const [remainingSec, setRemainingSec] = useState<number>(totalDurationSec);

  useEffect(() => {
    setRemainingSec(totalDurationSec);
  }, [leadAd?.id, totalDurationSec, safeCursor]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisChange = () => setTabHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  const persistCursor = useCallback(
    (nextIdx: number) => {
      const current = loadSectionQueue(zoneId, section);
      if (current && current.orderedIds.length > 0) {
        saveSectionQueue(zoneId, section, {
          ...current,
          cursor: ((nextIdx % current.orderedIds.length) + current.orderedIds.length) % current.orderedIds.length,
          updatedAt: new Date().toISOString(),
        });
      }
    },
    [zoneId, section],
  );

  const next = useCallback(() => {
    if (orderedAds.length <= 1) return;
    setCursor((prev) => {
      const nextIdx = (prev + 1) % orderedAds.length;
      persistCursor(nextIdx);
      return nextIdx;
    });
  }, [orderedAds.length, persistCursor]);

  const prev = useCallback(() => {
    if (orderedAds.length <= 1) return;
    setCursor((prevIdx) => {
      const nextIdx = (prevIdx - 1 + orderedAds.length) % orderedAds.length;
      persistCursor(nextIdx);
      return nextIdx;
    });
  }, [orderedAds.length, persistCursor]);

  useEffect(() => {
    if (orderedAds.length <= 1 || isPaused || tabHidden || !leadAd) return;
    const interval = window.setInterval(() => {
      setRemainingSec((prevSec) => {
        if (prevSec <= 1) {
          setCursor((prevIdx) => {
            const nextIdx = (prevIdx + 1) % orderedAds.length;
            persistCursor(nextIdx);
            return nextIdx;
          });
          return totalDurationSec;
        }
        return prevSec - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [orderedAds.length, isPaused, tabHidden, leadAd, totalDurationSec, persistCursor]);

  const visibleAds = useMemo(() => {
    if (orderedAds.length === 0) return [];
    const count = Math.min(Math.max(1, visibleCount), orderedAds.length);
    const out: PublicidadAd[] = [];
    for (let i = 0; i < count; i += 1) {
      out.push(orderedAds[(safeCursor + i) % orderedAds.length]!);
    }
    return out;
  }, [orderedAds, safeCursor, visibleCount]);

  const progressPct =
    totalDurationSec > 0
      ? Math.min(100, Math.max(0, Math.round(((totalDurationSec - remainingSec) / totalDurationSec) * 100)))
      : 0;

  return {
    orderedAds,
    visibleAds,
    cursor: safeCursor,
    remainingSec,
    totalDurationSec,
    progressPct,
    isPaused,
    setPaused,
    next,
    prev,
  };
}
