// Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas)
import { useEffect, useState } from 'react';
import L from 'leaflet';
import { Circle, MapContainer, Marker, TileLayer } from 'react-leaflet';
import { Bell, CheckCircle2, LocateFixed, MapPin } from 'lucide-react';
import { EMPTY_ZONE_PLACEHOLDER } from '@/domain/constants';
import {
  loadLastSavedDeviceLocation,
  saveDeviceLocationIfStale,
} from '@/domain/location-storage';
import { sendLocationPingToPushEngine } from '@/domain/push-client';
import { getOrCreateDeviceId } from '@/domain/reputation';
import {
  activateSiteNotifications,
  getBrowserNotificationPermission,
  trackUserActivity,
} from '@/domain/user-analytics';
import { useResolvedZone } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';

export function LocationRadarDrawer() {
  const isOpen = useAppStore((s) => s.radarDrawerOpen);
  const closeDrawer = useAppStore((s) => s.closeRadarDrawer);
  const activeZoneSlug = useAppStore((s) => s.activeZoneSlug);
  const filters = useAppStore((s) => s.filters);
  const favoriteBusinessIds = useAppStore((s) => s.favoriteBusinessIds);
  const merchantSession = useAppStore((s) => s.merchantSession);
  const notificationsOptIn = useAppStore((s) => s.notificationsOptIn);
  const setNotificationsOptIn = useAppStore((s) => s.setNotificationsOptIn);
  const syncCanonicalDeviceId = useAppStore((s) => s.syncCanonicalDeviceId);
  const addNotification = useAppStore((s) => s.addNotification);
  const setFilter = useAppStore((s) => s.setFilter);

  const { data: activeZone = EMPTY_ZONE_PLACEHOLDER } = useResolvedZone(activeZoneSlug);

  const [activating, setActivating] = useState(false);
  const [locatingMap, setLocatingMap] = useState(false);
  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lng: number } | null>(() => {
    const saved = loadLastSavedDeviceLocation();
    return saved ? { lat: saved.lat, lng: saved.lng } : null;
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRequestLocation = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setErrorMsg('Tu navegador no soporta geolocalización.');
      return;
    }
    setLocatingMap(true);
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCurrentCoords(coords);
        saveDeviceLocationIfStale(coords.lat, coords.lng, true);
        setLocatingMap(false);
      },
      () => {
        setLocatingMap(false);
        setErrorMsg('No pudimos obtener tu ubicación. Activa el GPS o los permisos del navegador.');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    );
  };

  const isAlreadyActive =
    notificationsOptIn && getBrowserNotificationPermission() === 'granted';

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeDrawer]);

  if (!isOpen) return null;

  const zoneLabel = activeZone.short_name || 'Catia';

  const handleActivateAll = async () => {
    setActivating(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      // 1. Invocar activación Push primero (síncrono respecto al clic para Safari/Chrome)
      const pushRes = await activateSiteNotifications({
        preferredZoneId: activeZone.id || null,
        preferredSectorSlug: filters.sector !== 'all' ? filters.sector : null,
        favoriteBusinessIds,
        subscriberRole: merchantSession ? 'merchant' : 'visitor',
        merchantBusinessId: merchantSession?.businessId ?? null,
        zoneName: activeZone.name || 'enCatia',
      });

      if (pushRes.canonicalDeviceId) {
        syncCanonicalDeviceId(pushRes.canonicalDeviceId);
      }
      setNotificationsOptIn(pushRes.optedIn);

      // 2. Activar GPS para ordenar ofertas por cercanía y registrar cuadra actual
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setFilter('nearMe', true);
            const deviceId = getOrCreateDeviceId();
            void sendLocationPingToPushEngine({
              deviceId,
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              accuracyMeters: pos.coords.accuracy,
              radiusMeters: 500,
              source: 'radar_drawer',
            }).catch(() => {
              // fallback silencioso
            });
            trackUserActivity({
              eventType: 'radar_block_entered',
              zoneId: activeZone.id || null,
              metadata: { source: 'radar_drawer', radius_m: 500 },
            });
          },
          () => {
            // Si el usuario niega GPS pero sí permitió Push, sigue recibiendo alertas de la zona
          },
          { enableHighAccuracy: true, maximumAge: 60_000, timeout: 10_000 },
        );
      }

      if (pushRes.optedIn) {
        addNotification({
          title: `Avisos activos cerca de ti (${zoneLabel})`,
          body: 'Te avisaremos solo cuando haya ofertas reales verificadas a menos de 500 m.',
        });
        setStatusMsg('¡Listo! Ya te avisaremos cuando haya ofertas cerca.');
        window.setTimeout(() => closeDrawer(), 900);
      } else {
        setErrorMsg(
          pushRes.failureMessage ||
            'No se pudieron activar las notificaciones en este navegador. Verifica el permiso del sitio.',
        );
      }
    } finally {
      setActivating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[700] flex items-end justify-center bg-asphalt/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="radar-drawer-title"
      onClick={closeDrawer}
    >
      <div
        className="enc-sheet relative w-full max-h-[90dvh] overflow-y-auto overscroll-contain px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:max-w-[440px] sm:rounded-[24px] sm:border sm:border-border sm:p-6 sm:shadow-[var(--shadow-pop)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line-soft sm:hidden"
          aria-hidden="true"
        />

        <h2
          id="radar-drawer-title"
          className="enc-display text-[27px] leading-[1.05] font-extrabold text-foreground sm:text-[30px]"
        >
          Que te avisemos cuando haya ofertas cerca
        </h2>

        <p className="mt-2.5 text-[13px] leading-[1.45] font-medium text-muted-foreground">
          Mientras caminas por {zoneLabel}, te llega una notificación solo si hay una oferta a menos de 500&nbsp;m. Sin spam. Puedes apagarlo cuando quieras.
        </p>

        {/* Mapa en vivo con ubicación actual o solicitud de activar ubicación */}
        {currentCoords ? (
          <div className="relative mt-4 h-[170px] w-full overflow-hidden rounded-[16px] border border-border bg-soft-2">
            <MapContainer
              center={[currentCoords.lat, currentCoords.lng]}
              zoom={15}
              zoomControl={false}
              attributionControl={false}
              className="z-0 h-full w-full"
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <Circle
                center={[currentCoords.lat, currentCoords.lng]}
                radius={500}
                pathOptions={{ color: '#C9340E', fillColor: '#C9340E', fillOpacity: 0.1 }}
              />
              <Marker
                position={[currentCoords.lat, currentCoords.lng]}
                icon={L.divIcon({
                  className: 'enc-radar-user-pin',
                  html: '<div style="width:16px;height:16px;border-radius:999px;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 0 0 5px rgba(37,99,235,0.22);"></div>',
                  iconSize: [16, 16],
                  iconAnchor: [8, 8],
                })}
              />
            </MapContainer>
            <button
              type="button"
              onClick={handleRequestLocation}
              aria-label="Actualizar ubicación en mapa"
              className="absolute right-2.5 bottom-2.5 z-[400] inline-flex h-8 cursor-pointer items-center gap-1 rounded-[10px] border border-border bg-card/95 px-2.5 text-[11px] font-extrabold text-foreground shadow-sm"
            >
              <LocateFixed className={`h-3.5 w-3.5 text-primary ${locatingMap ? 'animate-spin' : ''}`} />
              Tu ubicación
            </button>
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center justify-center gap-2.5 rounded-[16px] border border-border bg-soft px-4 py-5 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
              <MapPin className="h-5 w-5" />
            </span>
            <p className="text-[12.5px] font-bold text-foreground">
              Activa tu ubicación para ver el mapa en vivo a menos de 500&nbsp;m
            </p>
            <button
              type="button"
              onClick={handleRequestLocation}
              disabled={locatingMap}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] bg-primary px-4 text-xs font-extrabold text-primary-foreground shadow-xs hover:bg-primary-hover disabled:opacity-60"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              {locatingMap ? 'Ubicando...' : 'Activar ubicación'}
            </button>
          </div>
        )}

        {/* Beneficios */}
        <ul className="mt-4 space-y-3">
          <li className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-border bg-orange-tint text-primary">
              <MapPin className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] leading-snug font-extrabold text-foreground">
                Usamos tu ubicación mientras recorres
              </p>
              <p className="text-[12px] leading-snug font-medium text-muted-foreground">
                Así ordenamos por distancia y filtramos lo que está a pasos.
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-border bg-brand-soft text-primary">
              <Bell className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] leading-snug font-extrabold text-foreground">
                Solo ofertas reales verificadas
              </p>
              <p className="text-[12px] leading-snug font-medium text-muted-foreground">
                Negocios verificados, abiertos ahora y con pago confirmado.
              </p>
            </div>
          </li>
        </ul>

        {statusMsg && (
          <p
            role="status"
            aria-live="polite"
            className="mt-4 flex items-center gap-2 rounded-[12px] border border-success/20 bg-green-tint px-3 py-2 text-xs font-extrabold text-success"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {statusMsg}
          </p>
        )}

        {errorMsg && (
          <p
            role="alert"
            className="mt-4 rounded-[12px] border border-accent-flash/30 bg-red-tint px-3 py-2 text-xs font-bold leading-snug text-accent-flash"
          >
            {errorMsg}
          </p>
        )}

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={activating}
            onClick={() => void handleActivateAll()}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-transparent bg-primary text-[14.5px] font-extrabold text-primary-foreground shadow-[0_6px_14px_rgba(201,52,14,0.22)] transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {isAlreadyActive ? (
              <>
                <CheckCircle2 className="h-4.5 w-4.5" />
                Actualizar mi ubicación cercana
              </>
            ) : (
              <>
                <Bell className={`h-4.5 w-4.5 ${activating ? 'animate-pulse' : ''}`} />
                {activating ? 'Activando avisos…' : 'Activar avisos cerca de mí'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={closeDrawer}
            className="flex h-10 w-full cursor-pointer items-center justify-center rounded-xl text-[13px] font-extrabold text-muted-foreground transition-colors hover:text-foreground"
          >
            Ahora no, prefiero buscar
          </button>
        </div>
      </div>
    </div>
  );
}
