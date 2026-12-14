// Fecha y hora: 2026-12-09 17:35:00-04:00 (America/Caracas)
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  Clock,
  Flame,
  LocateFixed,
  MapPin,
  Navigation,
  Radio,
  RefreshCw,
  X,
} from 'lucide-react';
import { sendLocationPingToPushEngine } from '@/domain/push-client';
import { formatDistanceMeters } from '@/domain/radar';
import { getOrCreateDeviceId } from '@/domain/reputation';
import type { NearbyRadarResult } from '@/domain/types';
import {
  activateSiteNotifications,
  getBrowserNotificationPermission,
  trackUserActivity,
} from '@/domain/user-analytics';
import { useNearbyBlockOffersMutation } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const GPS_INTERVAL_OPTIONS = [3, 5, 10, 15];

export function RadarBanner() {
  const [active, setActive] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [radarData, setRadarData] = useState<NearbyRadarResult | null>(null);
  const [hasPushContract, setHasPushContract] = useState(false);
  const [lastPingAt, setLastPingAt] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const lastPingAtRef = useRef<number>(0);

  const nearbyMutation = useNearbyBlockOffersMutation();
  const gpsIntervalMinutes = useAppStore((s) => s.gpsIntervalMinutes);
  const setGpsIntervalMinutes = useAppStore((s) => s.setGpsIntervalMinutes);
  const setNotificationsOptIn = useAppStore((s) => s.setNotificationsOptIn);
  const syncCanonicalDeviceId = useAppStore((s) => s.syncCanonicalDeviceId);
  const favoriteBusinessIds = useAppStore((s) => s.favoriteBusinessIds);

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
        setLastPingAt(lastPingAtRef.current);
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
      setErrorMsg('Tu navegador no soporta geolocalización.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setConnecting(false);
        setActive(true);
        void pingLocationNow(
          pos.coords.latitude,
          pos.coords.longitude,
          pos.coords.accuracy,
        );
      },
      (err) => {
        setConnecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          setErrorMsg('Permite el acceso al GPS para detectar ofertas en tu cuadra.');
          stopRadar();
        } else {
          setErrorMsg('Señal GPS débil; intenta actualizar en unos segundos.');
        }
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 12_000 },
    );
  }, [pingLocationNow, stopRadar]);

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

  const startRadar = async () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorMsg('Tu navegador no soporta ubicación.');
      return;
    }
    setErrorMsg(null);
    setConnecting(true);

    // Si aún no ha firmado contrato Push, solicitar permiso y firmarlo en el mismo paso
    if (getBrowserNotificationPermission() !== 'granted') {
      const signed = await activateSiteNotifications({
        favoriteBusinessIds,
        zoneName: 'esmasbarato.com',
      });
      if (signed.canonicalDeviceId) {
        syncCanonicalDeviceId(signed.canonicalDeviceId);
      }
      setNotificationsOptIn(signed.optedIn);
    }

    captureAndPingPosition();
  };

  if (!active) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={connecting}
          onClick={() => void startRadar()}
        >
          <LocateFixed className={`h-3.5 w-3.5 text-primary ${connecting ? 'animate-spin' : ''}`} />
          {connecting ? 'Activando ubicación...' : 'Recibir ofertas de la cuadra'}
        </Button>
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
                ✓ Radar de cuadra activo (cada {gpsIntervalMinutes} min)
              </p>
              {hasPushContract ? (
                <Badge variant="verified">Contrato Push activo</Badge>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    void activateSiteNotifications({
                      favoriteBusinessIds,
                      zoneName: 'esmasbarato.com',
                    }).then((r) => {
                      if (r.canonicalDeviceId) syncCanonicalDeviceId(r.canonicalDeviceId);
                      setNotificationsOptIn(r.optedIn);
                      if (r.permission === 'granted') setHasPushContract(true);
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-black text-primary hover:bg-primary/25"
                >
                  <BellRing className="h-3 w-3" />
                  Activar Push con app cerrada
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
                : 'Reportando posición programada para detectar ofertas nuevas en tu cuadra.'}
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {lastPingAt
                  ? `Último envío: ${new Date(lastPingAt).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}`
                  : 'Esperando GPS...'}
              </span>
              {(radarData?.deferred_count ?? 0) > 0 && (
                <span>
                  · {radarData?.deferred_count} oferta(s) adicional(es) en cola programada
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <select
            aria-label="Frecuencia de envío GPS"
            value={GPS_INTERVAL_OPTIONS.includes(gpsIntervalMinutes) ? gpsIntervalMinutes : 'custom'}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val) && val >= 1) {
                setGpsIntervalMinutes(val, true);
              }
            }}
            className="h-8 rounded-lg border border-border bg-card px-2 text-[11px] font-bold text-foreground focus:border-primary focus:outline-none"
          >
            {!GPS_INTERVAL_OPTIONS.includes(gpsIntervalMinutes) && (
              <option value="custom">Cada {gpsIntervalMinutes} min</option>
            )}
            {GPS_INTERVAL_OPTIONS.map((m) => (
              <option key={m} value={m}>
                GPS cada {m} min
              </option>
            ))}
          </select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={captureAndPingPosition}
            title="Enviar posición ahora"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Ahora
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
