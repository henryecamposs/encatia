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

interface SlotItem {
  ad: PublicidadAd;
  remainingSec: number;
  isSystem: boolean;
}

export interface UseExtra2ColQueueResult {
  visibleSlots: SlotItem[];
  totalExtraCount: number;
  showingSystemOnly: boolean;
  isPaused: boolean;
  setPaused: (paused: boolean) => void;
}

export function useExtra2ColWithSystemFallback(
  ads: PublicidadAd[],
  zoneId?: string,
): UseExtra2ColQueueResult {
  const [isPaused, setPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false,
  );

  const extraReconciled = useMemo(() => {
    const eligible = filterEligibleAdsForSection(ads, 'extra_2col', zoneId);
    return reconcileStoredQueue(loadSectionQueue(zoneId, 'extra_2col'), eligible);
  }, [ads, zoneId]);

  const systemReconciled = useMemo(() => {
    const eligible = filterEligibleAdsForSection(ads, 'system_ads', zoneId);
    return reconcileStoredQueue(loadSectionQueue(zoneId, 'system_ads'), eligible);
  }, [ads, zoneId]);

  const extraAds = extraReconciled.orderedAds;
  const systemAds = systemReconciled.orderedAds;

  const extraKey = extraAds.map((a) => `${a.id}:${a.priority_weight}:${a.display_duration_sec}`).join('|');
  const sysKey = systemAds.map((a) => `${a.id}:${a.priority_weight}:${a.display_duration_sec}`).join('|');

  const durationOf = (ad: PublicidadAd) =>
    Math.min(60, Math.max(2, Number(ad.display_duration_sec) || 6));

  const [state, setState] = useState<{
    slots: [SlotItem | null, SlotItem | null];
    nextExtraIdx: number;
    nextSysIdx: number;
  }>(() => ({
    slots: [null, null],
    nextExtraIdx: 0,
    nextSysIdx: 0,
  }));

  useEffect(() => {
    saveSectionQueue(zoneId, 'extra_2col', extraReconciled.queue);
    saveSectionQueue(zoneId, 'system_ads', systemReconciled.queue);

    let exIdx = extraReconciled.queue.cursor < extraAds.length ? extraReconciled.queue.cursor : 0;
    let syIdx = systemReconciled.queue.cursor < systemAds.length ? systemReconciled.queue.cursor : 0;

    const pickInitialSlot = (otherId?: string): SlotItem | null => {
      if (exIdx < extraAds.length) {
        const ad = extraAds[exIdx++]!;
        return { ad, remainingSec: durationOf(ad), isSystem: false };
      }
      if (systemAds.length > 0) {
        const candidate = systemAds[syIdx % systemAds.length]!;
        if (otherId && candidate.id === otherId && systemAds.length === 1) {
          return null;
        }
        if (otherId && candidate.id === otherId && systemAds.length > 1) {
          syIdx += 1;
        }
        const ad = systemAds[syIdx % systemAds.length]!;
        syIdx += 1;
        return { ad, remainingSec: durationOf(ad), isSystem: true };
      }
      return null;
    };

    const s0 = pickInitialSlot();
    const s1 = pickInitialSlot(s0?.ad.id);

    setState({
      slots: [s0, s1],
      nextExtraIdx: exIdx,
      nextSysIdx: syIdx,
    });
  }, [zoneId, extraKey, sysKey, extraReconciled.queue, systemReconciled.queue, extraAds, systemAds]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisChange = () => setTabHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  useEffect(() => {
    if (isPaused || tabHidden) return;
    const hasActive = Boolean(state.slots[0] || state.slots[1]);
    if (!hasActive) return;

    const timer = window.setInterval(() => {
      setState((prev) => {
        let nextEx = prev.nextExtraIdx;
        let nextSy = prev.nextSysIdx;
        const nextSlots: [SlotItem | null, SlotItem | null] = [prev.slots[0], prev.slots[1]];
        let changed = false;

        for (let i = 0; i < 2; i += 1) {
          const slot = prev.slots[i];
          if (!slot) continue;

          if (slot.remainingSec > 1) {
            nextSlots[i] = { ...slot, remainingSec: slot.remainingSec - 1 };
            changed = true;
          } else {
            // Expiró el tiempo de este anuncio: tomar el siguiente en cola extra o pasar a cola sistema
            const otherId = nextSlots[i === 0 ? 1 : 0]?.ad.id;
            if (nextEx < extraAds.length) {
              const nextAd = extraAds[nextEx]!;
              nextEx += 1;
              nextSlots[i] = { ad: nextAd, remainingSec: durationOf(nextAd), isSystem: false };
              saveSectionQueue(zoneId, 'extra_2col', {
                ...extraReconciled.queue,
                cursor: nextEx % extraAds.length,
                updatedAt: new Date().toISOString(),
              });
              changed = true;
            } else if (systemAds.length > 0) {
              // Solo mostrar publicidad del sistema
              if (slot.isSystem && systemAds.length === 1) {
                nextSlots[i] = { ...slot, remainingSec: durationOf(slot.ad) };
                changed = true;
              } else {
                let candidate = systemAds[nextSy % systemAds.length]!;
                if (otherId && candidate.id === otherId) {
                  if (systemAds.length === 1) {
                    nextSlots[i] = null;
                    changed = true;
                    continue;
                  }
                  nextSy += 1;
                  candidate = systemAds[nextSy % systemAds.length]!;
                }
                nextSy += 1;
                nextSlots[i] = {
                  ad: candidate,
                  remainingSec: durationOf(candidate),
                  isSystem: true,
                };
                saveSectionQueue(zoneId, 'system_ads', {
                  ...systemReconciled.queue,
                  cursor: nextSy % systemAds.length,
                  updatedAt: new Date().toISOString(),
                });
                changed = true;
              }
            } else {
              // No hay más en cola ni publicidades del sistema
              nextSlots[i] = null;
              changed = true;
            }
          }
        }

        if (!changed) return prev;
        return { slots: nextSlots, nextExtraIdx: nextEx, nextSysIdx: nextSy };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isPaused, tabHidden, state.slots, extraAds, systemAds, zoneId, extraReconciled.queue, systemReconciled.queue]);

  const visibleSlots = state.slots.filter((s): s is SlotItem => Boolean(s));
  const showingSystemOnly =
    visibleSlots.length > 0 && visibleSlots.every((s) => s.isSystem);

  return {
    visibleSlots,
    totalExtraCount: extraAds.length,
    showingSystemOnly,
    isPaused,
    setPaused,
  };
}
