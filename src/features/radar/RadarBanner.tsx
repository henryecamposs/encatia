// Fecha y hora: 2026-12-14 16:18:00-04:00 (America/Caracas)
import { useCallback, useEffect, useRef, useState } from 'react';
import { BellRing, LocateFixed, X } from 'lucide-react';
import { EMPTY_ZONE_PLACEHOLDER } from '@/domain/constants';
import { sendLocationPingToPushEngine } from '@/domain/push-client';
import { getOrCreateDeviceId } from '@/domain/reputation';
import {
  activateSiteNotifications,
  getBrowserNotificationPermission,
  trackUserActivity,
} from '@/domain/user-analytics';
import { useNearbyBlockOffersMutation, useResolvedZone } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';

const GPS_PROMPT_DISMISSED_SESSION_KEY = 'encatia_gps_prompt_dismissed_v1';

export function RadarBanner() {
  const [active, setActive] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [activatingPush, setActivatingPush] = useState(false);
  const [showGpsPrompt, setShowGpsPrompt] = useState(false);
  const [hasPushContract, setHasPushContract] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const lastPingAtRef = useRef<number>(0);
  const lastCoordsRef = useRef<{ lat: number; lng: number; accuracy?: number } | null>(null);

  const nearbyMutation = useNearbyBlockOffersMutation();
  const gpsIntervalMinutes = useAppStore((s) => s.gpsIntervalMinutes);
  const notificationsOptIn = useAppStore((s) => s.notificationsOptIn);
  const setNotificationsOptIn = useAppStore((s) => s.setNotificationsOptIn);
  const syncCanonicalDeviceId = useAppStore((s) => s.syncCanonicalDeviceId);
  const favoriteBusinessIds = useAppStore((s) => s.favoriteBusinessIds);
  const welcomeSplashOpen = useAppStore((s) => s.welcomeSplashOpen);
  const activeZoneSlug = useAppStore((s) => s.activeZoneSlug);
  const filters = useAppStore((s) => s.filters);
  const merchantSession = useAppStore((s) => s.merchantSession);
  const { data: activeZone = EMPTY_ZONE_PLACEHOLDER } = useResolvedZone(activeZoneSlug);

  // Verificar continuamente si las notificaciones Push siguen activas
  useEffect(() => {
    const syncPushFlag = () => {
      const granted = getBrowserNotificationPermission() === 'granted';
      setHasPushContract(Boolean(notificationsOptIn && granted));
    };
    syncPushFlag();
    document.addEventListener('visibilitychange', syncPushFlag);
    return () => document.removeEventListener('visibilitychange', syncPushFlag);
  }, [notificationsOptIn]);

  const stopRadar = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setActive(false);
    setConnecting(false);
  }, []);

  const pingLocationNow = useCallback(
    async (lat: number, lng: number, accuracyM?: number) => {
      const deviceId = getOrCreateDeviceId();
      lastCoordsRef.current = { lat, lng, accuracy: accuracyM };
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
          setHasPushContract(pingRes.has_contract);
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
        setErrorMsg(null);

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
        // silencioso en pings de fondo para no interrumpir navegación
      }
    },
    [nearbyMutation],
  );

  const captureAndPingPosition = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setConnecting(false);
      setErrorMsg('Tu navegador no soporta geolocalización.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setConnecting(false);
        setShowGpsPrompt(false);
        setActive(true);
        setErrorMsg(null);
        void pingLocationNow(
          pos.coords.latitude,
          pos.coords.longitude,
          pos.coords.accuracy,
        );
      },
      (err) => {
        setConnecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          setErrorMsg(
            'Permiso de ubicación bloqueado. Habilítalo desde el candado de la barra de direcciones para recibir ofertas cercanas.',
          );
          setShowGpsPrompt(true);
          stopRadar();
        }
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 12_000 },
    );
  }, [pingLocationNow, stopRadar]);

  // Siempre revisar si el GPS está activo (al abrir y al volver a la app)
  useEffect(() => {
    if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return;
    if (welcomeSplashOpen) return;
    if (!('geolocation' in navigator)) return;

    let cancelled = false;
    let permStatus: PermissionStatus | null = null;

    const isDismissedInSession = () => {
      try {
        return window.sessionStorage.getItem(GPS_PROMPT_DISMISSED_SESSION_KEY) === '1';
      } catch {
        return false;
      }
    };

    const verifyGpsState = async () => {
      try {
        if (navigator.permissions && typeof navigator.permissions.query === 'function') {
          const status = await navigator.permissions.query({
            name: 'geolocation' as PermissionName,
          });
          if (cancelled) return;
          permStatus = status;

          if (status.state === 'granted') {
            setShowGpsPrompt(false);
            if (!active) {
              captureAndPingPosition();
            }
          } else {
            if (active) stopRadar();
            if (!isDismissedInSession()) {
              setShowGpsPrompt(true);
            }
          }

          status.onchange = () => {
            if (cancelled) return;
            if (status.state === 'granted') {
              setShowGpsPrompt(false);
              captureAndPingPosition();
            } else {
              stopRadar();
              setShowGpsPrompt(true);
            }
          };
          return;
        }
      } catch {
        // Fallback si el navegador no soporta navigator.permissions.query('geolocation')
      }

      if (!cancelled && !active && !isDismissedInSession()) {
        setShowGpsPrompt(true);
      }
    };

    void verifyGpsState();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void verifyGpsState();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      if (permStatus) permStatus.onchange = null;
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [welcomeSplashOpen, active, captureAndPingPosition, stopRadar]);

  // Scheduler interno silencioso controlado desde /admin
  useEffect(() => {
    if (!active) return;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
    }
    const intervalMs = Math.max(1, gpsIntervalMinutes) * 60_000;
    timerRef.current = window.setInterval(() => {
      captureAndPingPosition();
    }, intervalMs);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const elapsed = Date.now() - lastPingAtRef.current;
        if (elapsed >= intervalMs) {
          captureAndPingPosition();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [active, gpsIntervalMinutes, captureAndPingPosition]);

  const startRadar = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorMsg('Tu navegador no soporta ubicación.');
      return;
    }
    setErrorMsg(null);
    setConnecting(true);
    captureAndPingPosition();
  };

  const dismissGpsPrompt = () => {
    setShowGpsPrompt(false);
    try {
      window.sessionStorage.setItem(GPS_PROMPT_DISMISSED_SESSION_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleActivatePush = async () => {
    setActivatingPush(true);
    setErrorMsg(null);
    try {
      const r = await activateSiteNotifications({
        preferredZoneId: activeZone.id || null,
        preferredSectorSlug: filters.sector !== 'all' ? filters.sector : null,
        favoriteBusinessIds,
        subscriberRole: merchantSession ? 'merchant' : 'visitor',
        merchantBusinessId: merchantSession?.businessId ?? null,
        zoneName: activeZone.name || 'esmasbarato.com',
      });
      if (r.canonicalDeviceId) {
        syncCanonicalDeviceId(r.canonicalDeviceId);
      }
      setNotificationsOptIn(r.optedIn);
      if (r.pushContractActive) {
        setHasPushContract(true);
        setErrorMsg(null);
        if (lastCoordsRef.current) {
          void pingLocationNow(
            lastCoordsRef.current.lat,
            lastCoordsRef.current.lng,
            lastCoordsRef.current.accuracy,
          );
        }
      } else {
        setHasPushContract(false);
        setErrorMsg(
          r.failureMessage ||
            'No se pudo activar las notificaciones Push en este navegador. Verifica los permisos del sitio.',
        );
      }
    } finally {
      setActivatingPush(false);
    }
  };

  // 1. Si el GPS NO está activo: pedir activación al ingresar (si fue descartado, no estorbar)
  if (!active) {
    if (!showGpsPrompt) {
      return null;
    }
    return (
      <section className="rounded-xl border border-primary/35 bg-primary/5 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <LocateFixed className={`h-4 w-4 ${connecting ? 'animate-spin' : ''}`} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-foreground">
                Activa tu ubicación GPS para detectar ofertas en tu cuadra
              </p>
              <p className="text-[11px] text-muted-foreground">
                Te avisaremos cuando estés cerca de promociones activas.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={connecting}
              onClick={startRadar}
            >
              <LocateFixed className={`h-3.5 w-3.5 ${connecting ? 'animate-spin' : ''}`} />
              {connecting ? 'Activando GPS...' : 'Activar ubicación'}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={dismissGpsPrompt}>
              <X className="h-3.5 w-3.5" />
              Ahora no
            </Button>
          </div>
        </div>
        {errorMsg && (
          <p className="mt-2 rounded-lg bg-accent-flash/10 px-3 py-1.5 text-xs font-semibold text-accent-flash">
            {errorMsg}
          </p>
        )}
      </section>
    );
  }

  // 2. Si el GPS está activo pero aún falta conectar notificaciones Push: dar facilidad de conexión en 1 clic
  if (!hasPushContract) {
    return (
      <section className="rounded-xl border border-primary/35 bg-primary/5 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <BellRing className={`h-4 w-4 ${activatingPush ? 'animate-pulse' : ''}`} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-foreground">
                Activa tus avisos para recibir ofertas de comercios en {activeZone.short_name || 'tu zona'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Tu ubicación ya está activa; solo falta permitir los avisos de ofertas cercanas.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={activatingPush}
            onClick={() => void handleActivatePush()}
          >
            <BellRing className={`h-3.5 w-3.5 ${activatingPush ? 'animate-pulse' : ''}`} />
            {activatingPush ? 'Activando...' : 'Activar avisos de ofertas'}
          </Button>
        </div>
        {errorMsg && (
          <p className="mt-2 rounded-lg bg-accent-flash/10 px-3 py-1.5 text-xs font-semibold text-accent-flash">
            {errorMsg}
          </p>
        )}
      </section>
    );
  }

  // 3. GPS activo + Push activo: ocultar la barra radar y operar silenciosamente en segundo plano
  return null;
}
