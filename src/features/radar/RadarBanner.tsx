// Fecha y hora: 2026-12-06 12:20:00-04:00 (America/Caracas)
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, LocateFixed, MapPin, Navigation, Radio, X } from 'lucide-react';
import {
  canNotifyRadarBlock,
  formatDistanceMeters,
  markRadarBlockNotified,
} from '@/domain/radar';
import { recordDeviceVisitedPlace, trackUserActivity } from '@/domain/user-analytics';
import type { NearbyRadarResult } from '@/domain/types';
import { useNearbyBlockOffersMutation } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function RadarBanner() {
  const [active, setActive] = useState(false);
  const [radarData, setRadarData] = useState<NearbyRadarResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastCoordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const nearbyMutation = useNearbyBlockOffersMutation();
  const addNotification = useAppStore((s) => s.addNotification);

  const stopRadar = () => {
    if (
      watchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setActive(false);
  };

  useEffect(() => {
    return () => {
      if (
        watchIdRef.current !== null &&
        typeof navigator !== 'undefined' &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const queryNearby = async (lat: number, lng: number) => {
    try {
      const result = await nearbyMutation.mutateAsync({ lat, lng, radiusMeters: 250 });
      setRadarData(result);
      setErrorMsg(null);

      recordDeviceVisitedPlace({
        block_id: result.block?.id ?? null,
        latitude: lat,
        longitude: lng,
        visit_source: 'radar_gps',
      });

      const blockId = result.block?.id;
      if (blockId && result.offers.length > 0 && canNotifyRadarBlock(blockId)) {
        markRadarBlockNotified(blockId);
        trackUserActivity({
          eventType: 'radar_block_entered',
          metadata: {
            block_id: blockId,
            block_label: result.block?.label,
            offers_count: result.offers.length,
          },
        });
        addNotification({
          title: `📍 ${result.offers.length} oferta(s) cerca en ${result.block?.label || 'tu cuadra'}`,
          body: `Destacada: ${result.offers[0]!.business_name} · ${result.offers[0]!.offer_title}`,
          linkTo: `/comercio/${result.offers[0]!.business_slug}`,
        });

        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          window.Notification.permission === 'granted'
        ) {
          try {
            new window.Notification(
              `📍 Ofertas en tu cuadra (${result.block?.label || 'cerca de ti'})`,
              {
                body: `${result.offers.length} comercio(s) con promociones activas a menos de 250m.`,
                icon: '/favicon.svg',
              },
            );
          } catch {
            // ignore mobile SW notification requirement
          }
        }
      }
    } catch {
      setErrorMsg('No se pudo consultar ofertas cercanas en este momento.');
    }
  };

  const startRadar = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorMsg('Tu navegador no soporta geolocalización GPS.');
      return;
    }
    setErrorMsg(null);
    setActive(true);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const prev = lastCoordsRef.current;
        if (prev) {
          const dLat = Math.abs(lat - prev.lat);
          const dLng = Math.abs(lng - prev.lng);
          // Evitar consultas repetidas si el desplazamiento es menor a ~40m
          if (dLat < 0.00035 && dLng < 0.00035) {
            return;
          }
        }
        lastCoordsRef.current = { lat, lng };
        void queryNearby(lat, lng);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setErrorMsg('Permite el acceso al GPS para detectar ofertas en tu cuadra.');
          stopRadar();
        } else {
          setErrorMsg('Buscando señal GPS... muévete a un espacio abierto e intenta de nuevo.');
        }
      },
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 12_000 },
    );
  };

  return (
    <section className="rounded-2xl border-2 border-border bg-card p-3.5 shadow-sm sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              active
                ? 'bg-primary text-primary-foreground animate-pulse'
                : 'bg-primary/10 text-primary'
            }`}
          >
            <Radio className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-black uppercase tracking-tight text-foreground sm:text-lg">
              Radar de Cuadra GPS
            </h2>
            <p className="text-xs text-muted-foreground">
              {active
                ? radarData?.block
                  ? `Ubicado en: ${radarData.block.label}${
                      radarData.nearest_anchor
                        ? ` · A ${formatDistanceMeters(radarData.nearest_anchor.distance_m)} de ${radarData.nearest_anchor.name}`
                        : ''
                    }`
                  : 'Escaneando comercios y ofertas a menos de 250 m...'
                : 'Activa tu ubicación para ver ofertas calientes en la cuadra donde estás caminando.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!active ? (
            <Button type="button" variant="primary" size="sm" onClick={startRadar}>
              <LocateFixed className="h-4 w-4" />
              Radar en mi Cuadra
            </Button>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={stopRadar}>
              <X className="h-4 w-4" />
              Pausar Radar
            </Button>
          )}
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
              No hay ofertas activas a menos de 250 m de tu posición actual. Prueba caminar hacia el bulevar o explora tu sector abajo.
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
