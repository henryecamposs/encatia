// Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas)
import { useCallback, useEffect, useRef } from 'react';
import { sendLocationPingToPushEngine } from '@/domain/push-client';
import { saveDeviceLocationIfStale } from '@/domain/location-storage';
import { getOrCreateDeviceId } from '@/domain/reputation';
import { trackUserActivity } from '@/domain/user-analytics';
import { useNearbyBlockOffersMutation } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';

/**
 * Servicio silencioso en segundo plano para pings GPS cuando el usuario ya otorgó permiso.
 * La interfaz visible de activación ahora vive exclusivamente en LocationRadarDrawer (mockup 5)
 * y en la cinta contextual crema de HomePage (mockup 2).
 */
export function RadarBanner() {
  const timerRef = useRef<number | null>(null);
  const lastPingAtRef = useRef<number>(0);

  const nearbyMutation = useNearbyBlockOffersMutation();
  const gpsIntervalMinutes = useAppStore((s) => s.gpsIntervalMinutes);

  const pingLocationNow = useCallback(
    async (lat: number, lng: number, accuracyM?: number) => {
      saveDeviceLocationIfStale(lat, lng);
      const deviceId = getOrCreateDeviceId();
      try {
        let blockId: string | undefined;
        let blockLabel: string | undefined;
        let firstOffer: { business_id: string; offer_id: string } | undefined;
        let offersCount = 0;

        try {
          const pingRes = await sendLocationPingToPushEngine({
            deviceId,
            latitude: lat,
            longitude: lng,
            accuracyMeters: accuracyM,
            radiusMeters: 500,
            source: 'radar_gps',
          });
          blockId = pingRes.block?.id;
          blockLabel = pingRes.block?.label;
          offersCount = pingRes.offers.length;
          if (pingRes.offers[0]) {
            firstOffer = {
              business_id: pingRes.offers[0].business_id,
              offer_id: pingRes.offers[0].offer_id,
            };
          }
        } catch {
          const fallbackRes = await nearbyMutation.mutateAsync({ lat, lng, radiusMeters: 500 });
          blockId = fallbackRes.block?.id;
          blockLabel = fallbackRes.block?.label;
          offersCount = fallbackRes.offers.length;
          if (fallbackRes.offers[0]) {
            firstOffer = {
              business_id: fallbackRes.offers[0].business_id,
              offer_id: fallbackRes.offers[0].offer_id,
            };
          }
        }

        lastPingAtRef.current = Date.now();

        if (offersCount > 0 && blockId && firstOffer) {
          trackUserActivity({
            eventType: 'radar_block_entered',
            businessId: firstOffer.business_id,
            offerId: firstOffer.offer_id,
            metadata: {
              block_id: blockId,
              block_label: blockLabel,
              offers_count: offersCount,
            },
          });
        }
      } catch {
        // Silencioso en pings de fondo para no interrumpir la navegación
      }
    },
    [nearbyMutation],
  );

  const captureAndPingPosition = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void pingLocationNow(
          pos.coords.latitude,
          pos.coords.longitude,
          pos.coords.accuracy,
        );
      },
      () => {
        // Silencioso si el permiso aún no fue otorgado
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 12_000 },
    );
  }, [pingLocationNow]);

  useEffect(() => {
    if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return;
    if (!('geolocation' in navigator)) return;

    let cancelled = false;
    let active = false;
    const intervalMs = Math.max(1, gpsIntervalMinutes) * 60_000;

    const startTimerIfGranted = async () => {
      try {
        if (!navigator.permissions?.query) return;
        const status = await navigator.permissions.query({
          name: 'geolocation' as PermissionName,
        });
        if (cancelled) return;
        if (status.state === 'granted') {
          active = true;
          captureAndPingPosition();
          if (timerRef.current !== null) window.clearInterval(timerRef.current);
          timerRef.current = window.setInterval(() => {
            captureAndPingPosition();
          }, intervalMs);
        }
      } catch {
        // Fallback silencioso
      }
    };

    void startTimerIfGranted();

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && active) {
        if (Date.now() - lastPingAtRef.current >= intervalMs) {
          captureAndPingPosition();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [gpsIntervalMinutes, captureAndPingPosition]);

  return null;
}
