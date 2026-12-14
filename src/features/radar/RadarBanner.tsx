// Fecha y hora: 2026-12-14 16:10:00-04:00 (America/Caracas)
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  Flame,
  LocateFixed,
  MapPin,
  Navigation,
  Radio,
  RefreshCw,
  X,
} from 'lucide-react';
import { EMPTY_ZONE_PLACEHOLDER } from '@/domain/constants';
import { sendLocationPingToPushEngine } from '@/domain/push-client';
import { formatDistanceMeters } from '@/domain/radar';
import { getOrCreateDeviceId } from '@/domain/reputation';
import type { NearbyRadarResult } from '@/domain/types';
import {
  activateSiteNotifications,
  getBrowserNotificationPermission,
  trackUserActivity,
} from '@/domain/user-analytics';
import { useNearbyBlockOffersMutation, useResolvedZone } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const GPS_PROMPT_DISMISSED_SESSION_KEY = 'encatia_gps_prompt_dismissed_v1';

export function RadarBanner() {
  const [active, setActive] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [activatingPush, setActivatingPush] = useState(false);
  const [showGpsPrompt, setShowGpsPrompt] = useState(false);
  const [radarData, setRadarData] = useState<NearbyRadarResult | null>(null);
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

  // Sincronizar estado visual del contrato Push si ya se activó desde la campanita superior
  useEffect(() => {
    if (notificationsOptIn && getBrowserNotificationPermission() === 'granted') {
      setHasPushContract(true);
    }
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
        let result: NearbyRadarResult | null = null;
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
          result = {
            block: pingRes.block,
            nearest_anchor: pingRes.nearest_anchor,
            offers: pingRes.offers,
            checked_at: pingRes.checked_at,
            newly_enqueued_count: pingRes.enqueued_count,
            deferred_count: pingRes.deferred_count,
          };
        } catch {
          result = await nearbyMutation.mutateAsync({ lat, lng, radiusMeters: 500 });
        }

        lastPingAtRef.current = Date.now();
        setRadarData(result);
        setErrorMsg(null);

        if (result.offers.length > 0 && result.block?.id) {
          trackUserActivity({
            eventType: 'radar_block_entered',
            businessId: result.offers[0]!.business_id,
            offerId: result.offers[0]!.offer_id,
            metadata: {
              block_id: result.block.id,
              block_label: result.block.label,
              offers_count: result.offers.length,
            },
          });
        }
      } catch {
        setErrorMsg('No se pudo consultar ofertas cercanas en este momento.');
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
            'Permiso de ubicación bloqueado. Habilítalo desde el candado de la barra de direcciones e intenta de nuevo.',
          );
          stopRadar();
        } else {
          setErrorMsg('No pudimos obtener tu ubicación en este momento; intenta de nuevo.');
        }
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 12_000 },
    );
  }, [pingLocationNow, stopRadar]);

  // Al abrir la app: si el GPS ya está autorizado se activa automáticamente; si no está activo, pedir que se active
  useEffect(() => {
    if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return;
    if (welcomeSplashOpen || active) return;
    if (!('geolocation' in navigator)) return;

    let cancelled = false;
    const isDismissedInSession = () => {
      try {
        return window.sessionStorage.getItem(GPS_PROMPT_DISMISSED_SESSION_KEY) === '1';
      } catch {
        return false;
      }
    };

    const checkGpsPermission = async () => {
      try {
        if (navigator.permissions && typeof navigator.permissions.query === 'function') {
          const status = await navigator.permissions.query({
            name: 'geolocation' as PermissionName,
          });
          if (cancelled) return;
          if (status.state === 'granted') {
            setShowGpsPrompt(false);
            captureAndPingPosition();
            return;
          }
          if (status.state === 'prompt' && !isDismissedInSession()) {
            setShowGpsPrompt(true);
          }
          return;
        }
      } catch {
        // Fallback si el navegador no soporta navigator.permissions.query('geolocation')
      }

      if (!cancelled && !isDismissedInSession()) {
        setShowGpsPrompt(true);
      }
    };

    void checkGpsPermission();
    return () => {
      cancelled = true;
    };
  }, [welcomeSplashOpen, active, captureAndPingPosition]);

  // Scheduler interno silencioso controlado desde /admin (sin mostrar intervalo al usuario)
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
    // Invocar geolocalización directamente en el gesto de clic para garantizar diálogo nativo en PC y móvil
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

  // Cuando el GPS NO está activo: pedir activación al abrir la app (o botón discreto si fue descartado)
  if (!active) {
    if (showGpsPrompt) {
      return (
        <section className="rounded-xl border border-primary/35 bg-primary/5 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <LocateFixed className={`h-4 w-4 ${connecting ? 'animate-spin' : ''}`} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-foreground">
                  Activa tu ubicación GPS para ver ofertas en tu cuadra
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Te mostraremos promociones cercanas y comercios activos a tu alrededor.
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

    return (
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={connecting}
            onClick={startRadar}
          >
            <LocateFixed className={`h-3.5 w-3.5 text-primary ${connecting ? 'animate-spin' : ''}`} />
            {connecting ? 'Activando ubicación...' : 'Activar ubicación GPS'}
          </Button>
        </div>
        {errorMsg && (
          <p className="rounded-lg bg-accent-flash/10 px-3 py-1.5 text-xs font-semibold text-accent-flash">
            {errorMsg}
          </p>
        )}
      </div>
    );
  }

  return (
    <section className="rounded-xl border border-success/40 bg-success/5 px-3.5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-success/15 text-success">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-extrabold text-success">
                ✓ Radar de cuadra activo
              </p>
              {hasPushContract ? (
                <Badge variant="verified">Notificaciones Push activas</Badge>
              ) : (
                <button
                  type="button"
                  disabled={activatingPush}
                  onClick={() => void handleActivatePush()}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-[10px] font-black text-primary hover:bg-primary/25 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <BellRing className={`h-3 w-3 ${activatingPush ? 'animate-pulse' : ''}`} />
                  {activatingPush ? 'Activando notificaciones...' : 'Activar Push con app cerrada'}
                </button>
              )}
            </div>
            <p className="text-[11px] text-foreground">
              {radarData?.block
                ? `Ubicado en ${radarData.block.label}${
                    radarData.nearest_anchor
                      ? ` · A ${formatDistanceMeters(radarData.nearest_anchor.distance_m)} de ${radarData.nearest_anchor.name}`
                      : ''
                  }.`
                : 'Detectando comercios y ofertas activas cerca de tu ubicación.'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={captureAndPingPosition}
            title="Actualizar ubicación ahora"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </Button>

          <Button type="button" variant="ghost" size="sm" onClick={stopRadar}>
            <X className="h-3.5 w-3.5" />
            Ocultar
          </Button>
        </div>
      </div>

      {errorMsg && (
        <p className="mt-2 rounded-lg bg-accent-flash/10 px-3 py-1.5 text-xs font-semibold text-accent-flash">
          {errorMsg}
        </p>
      )}

      {active && radarData && (
        <div className="mt-3 border-t border-border-subtle pt-3">
          {radarData.offers.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No hay ofertas activas a menos de 500 m de tu posición actual.
            </p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {radarData.offers.slice(0, 6).map((item) => (
                <Link
                  key={item.offer_id}
                  to={`/comercio/${item.business_slug}?src=radar_gps`}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-border-subtle bg-muted/50 p-3 transition hover:border-primary"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-foreground">
                        {item.business_name}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-primary">
                        {item.offer_title}
                      </p>
                    </div>
                    <Badge variant="flash" className="shrink-0">
                      <Flame className="h-3 w-3" />
                      {item.discount_label}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                      <Navigation className="h-3 w-3 text-primary" />
                      A {formatDistanceMeters(item.distance_m)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {item.accepts_cashea ? 'Acepta Cashea' : item.sector_label}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
