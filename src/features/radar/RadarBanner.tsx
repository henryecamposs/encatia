// Fecha y hora: 2026-12-06 12:20:00-04:00 (America/Caracas)
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, LocateFixed, MapPin, Navigation, Radio, X } from 'lucide-react';
import {
  canNotifyRadarBlock,
  formatDistanceMeters,
  markRadarBlockNotified,
} from '@/domain/radar';
import { getOrCreateDeviceId } from '@/domain/reputation';
import {
  callPushOrchestratorApi,
  recordDeviceVisitedPlace,
  trackUserActivity,
} from '@/domain/user-analytics';
import type { NearbyRadarResult } from '@/domain/types';
import { useNearbyBlockOffersMutation } from '@/data/queries';
import { getSupabaseClient } from '@/data/supabase-client';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function RadarBanner() {
  const [active, setActive] = useState(false);
  const [connecting, setConnecting] = useState(false);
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
    setConnecting(false);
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

  const showLocalBrowserNotification = async (title: string, body: string, url: string) => {
    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      window.Notification.permission !== 'granted'
    ) {
      return;
    }
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, {
            body,
            icon: '/favicon-32x32.png',
            badge: '/favicon-32x32.png',
            data: { url },
            tag: `block-offer-${url}`,
          });
          return;
        }
      }
      new window.Notification(title, { body, icon: '/favicon-32x32.png' });
    } catch {
      // fallback silencioso a la campanita in-app
    }
  };

  const queryNearby = async (lat: number, lng: number) => {
    const deviceId = getOrCreateDeviceId();
    try {
      let result: NearbyRadarResult | null = null;

      // 1. Vía principal: Orchestrator Linveo (registra visita + revisa duplicados + encola respetando reglas + despacha Web Push VAPID)
      try {
        result = await callPushOrchestratorApi<NearbyRadarResult>('/push/sync-block-visit', {
          device_id: deviceId,
          latitude: lat,
          longitude: lng,
          radius_m: 500,
          visit_source: 'radar_gps',
        });
      } catch {
        // 2. Fallback directo al RPC PostgreSQL si el orchestrator no responde temporalmente
        const supa = getSupabaseClient();
        if (supa) {
          const { data: rpcData, error: rpcErr } = await supa.rpc('sync_device_block_offers_rpc', {
            p_payload: {
              device_id: deviceId,
              latitude: lat,
              longitude: lng,
              radius_m: 500,
              visit_source: 'radar_gps',
            },
          });
          if (!rpcErr && rpcData) {
            result = rpcData as NearbyRadarResult;
          }
        }
      }

      // 3. Último fallback (modo test/demo sin Supabase)
      if (!result) {
        result = await nearbyMutation.mutateAsync({ lat, lng, radiusMeters: 500 });
        recordDeviceVisitedPlace({
          zone_id: result.block?.zone_id ?? null,
          sector_slug: result.block?.sector_slug ?? null,
          block_id: result.block?.id ?? null,
          latitude: lat,
          longitude: lng,
          visit_source: 'radar_gps',
        });
      }

      setRadarData(result);
      setErrorMsg(null);

      // Ofertas nuevas listas para notificar al usuario (garantizando entrega in-app si no hubo Web Push VAPID)
      const readyOffers =
        result.ready_to_notify_offers && result.ready_to_notify_offers.length > 0
          ? result.ready_to_notify_offers
          : result.block?.id && result.offers.length > 0 && canNotifyRadarBlock(result.block.id)
            ? [result.offers[0]!]
            : [];

      if (readyOffers.length > 0) {
        const primary = readyOffers[0]!;
        if (result.block?.id) {
          markRadarBlockNotified(result.block.id);
        }
        trackUserActivity({
          eventType: 'radar_block_entered',
          businessId: primary.business_id,
          offerId: primary.offer_id,
          metadata: {
            block_id: result.block?.id,
            block_label: result.block?.label,
            offers_count: result.offers.length,
            delivered_count: readyOffers.length,
          },
        });

        const notifTitle = `🔥 ${primary.discount_label} · ${primary.business_name}`;
        const notifBody = `${primary.offer_title}${result.block?.label ? ` (${result.block.label})` : ''}`;
        const notifUrl = `/comercio/${primary.business_slug}?src=radar_gps`;

        addNotification({
          title: notifTitle,
          body: notifBody,
          linkTo: notifUrl,
        });

        // Si el orchestrator no envió por Web Push VAPID, entregar vía notificación local + registrar entrega en BD para no repetir
        const vapidSent = (result.dispatch?.dispatched_vapid ?? 0) > 0;
        if (!vapidSent) {
          void showLocalBrowserNotification(notifTitle, notifBody, notifUrl);
          const supa = getSupabaseClient();
          if (supa) {
            void supa.rpc('mark_block_offer_delivered_rpc', {
              p_device_id: deviceId,
              p_offer_id: primary.offer_id,
              p_channel: 'delivered_in_app',
            });
          }
        }
      }
    } catch {
      setErrorMsg('No se pudo consultar ofertas cercanas en este momento.');
    }
  };

  const startRadar = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorMsg('Tu navegador no soporta ubicación.');
      return;
    }
    setErrorMsg(null);
    setConnecting(true);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setConnecting(false);
        setActive(true);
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

  if (!active) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={connecting}
          onClick={startRadar}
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
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-success/15 text-success">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-success">
              ✓ Estás recibiendo ofertas de la cuadra
            </p>
            <p className="text-[11px] text-foreground">
              {radarData?.block
                ? `Ubicado en ${radarData.block.label}${
                    radarData.nearest_anchor
                      ? ` · A ${formatDistanceMeters(radarData.nearest_anchor.distance_m)} de ${radarData.nearest_anchor.name}`
                      : ''
                  }.`
                : 'Te avisaremos al instante cuando pases cerca de promociones activas.'}
            </p>
            <p className="mt-0.5 text-[10px] text-muted-foreground">
              {radarData && (radarData.deferred_count ?? 0) > 0
                ? `Tienes ${radarData.deferred_count} oferta(s) adicional(es) en cola programada para no saturarte.`
                : 'Puedes seguir navegando tranquilo; las ofertas cercanas aparecerán aquí y en tu campanita.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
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
