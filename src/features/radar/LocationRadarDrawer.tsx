// Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas)
import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, MapPin } from 'lucide-react';
import { EMPTY_ZONE_PLACEHOLDER } from '@/domain/constants';
import { sendLocationPingToPushEngine } from '@/domain/push-client';
import { getOrCreateDeviceId } from '@/domain/reputation';
import {
  activateSiteNotifications,
  getBrowserNotificationPermission,
  trackUserActivity,
} from '@/domain/user-analytics';
import { useRankedOffers, useResolvedZone } from '@/data/queries';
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
  const { data: rankedOffers = [] } = useRankedOffers();

  const [activating, setActivating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
  const uniqueBusinesses = Array.from(
    new Map(rankedOffers.map((o) => [o.business_id, o])).values(),
  );
  const leftInitial =
    uniqueBusinesses[0]?.business.name?.trim().slice(0, 1).toUpperCase() || 'C';
  const rightTopLabel = rankedOffers.some((o) => o.badge_label.includes('0%') || o.title.includes('0%'))
    ? '0%'
    : uniqueBusinesses[1]?.business.name?.trim().slice(0, 2).toUpperCase() || '0%';
  const rightBottomInitial =
    uniqueBusinesses[1]?.business.name?.trim().slice(0, 1).toUpperCase() || 'F';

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
      className="fixed inset-0 z-50 flex items-end justify-center bg-asphalt/55 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="radar-drawer-title"
      onClick={closeDrawer}
    >
      <div
        className="enc-sheet relative w-full max-h-[90dvh] overflow-y-auto overscroll-contain px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:max-w-[440px] sm:rounded-[24px] sm:border-2 sm:border-border sm:p-6 sm:shadow-[4px_4px_0_var(--border)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line-soft sm:hidden"
          aria-hidden="true"
        />

        <h2
          id="radar-drawer-title"
          className="enc-display text-[32px] leading-[0.98] font-black text-foreground sm:text-[34px]"
        >
          Que te avisemos cuando haya ofertas cerca
        </h2>

        <p className="mt-2.5 text-[13px] leading-[1.45] font-medium text-muted-foreground">
          Mientras caminas por {zoneLabel}, te llega una notificación solo si hay una oferta a menos de 500&nbsp;m. Sin spam. Puedes apagarlo cuando quieras.
        </p>

        {/* Tarjeta visual de radar concéntrico (idéntica al mockup 5) */}
        <div
          aria-hidden="true"
          className="relative mt-4 flex h-[126px] w-full items-center justify-center overflow-hidden rounded-[16px] border-2 border-border bg-card shadow-[2px_2px_0_var(--border)]"
        >
          <span className="enc-radar-ring absolute h-[144px] w-[144px] rounded-full border-[3px] border-primary/35" />
          <span className="enc-radar-ring absolute h-[96px] w-[96px] rounded-full border-[3px] border-primary/50" />

          {/* Pin central */}
          <span className="relative z-10 flex h-10 w-9 items-center justify-center rounded-t-full rounded-br-full rounded-bl-[6px] -rotate-45 border-2 border-border bg-primary shadow-[2px_2px_0_var(--border)]">
            <span className="h-3 w-3 rotate-45 rounded-full bg-card/90" />
          </span>

          {/* Badges flotantes de comercios cercanos */}
          <span className="absolute top-[28%] left-[12%] inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] border-[1.5px] border-border bg-yellow px-1.5 font-display text-[17px] font-black text-[#121417] shadow-[2px_2px_0_var(--border)]">
            {leftInitial}
          </span>
          <span className="absolute top-[36%] right-[12%] inline-flex h-8 min-w-9 items-center justify-center rounded-[10px] border-[1.5px] border-border bg-red-tint px-1.5 font-display text-[15px] font-black text-accent-flash shadow-[2px_2px_0_var(--border)]">
            {rightTopLabel}
          </span>
          <span className="absolute right-[24%] bottom-[16%] inline-flex h-7 min-w-7 items-center justify-center rounded-[9px] border-[1.5px] border-border bg-blue-tint px-1.5 font-display text-[14px] font-black text-[#165fae] shadow-[2px_2px_0_var(--border)]">
            {rightBottomInitial}
          </span>
        </div>

        {/* Beneficios */}
        <ul className="mt-4 space-y-3">
          <li className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] border-border bg-orange-tint text-primary">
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
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] border-border bg-red-tint text-accent-flash">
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
            className="mt-4 flex items-center gap-2 rounded-xl border border-success bg-green-tint px-3 py-2 text-xs font-extrabold text-success"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {statusMsg}
          </p>
        )}

        {errorMsg && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-accent-flash bg-red-tint px-3 py-2 text-xs font-bold leading-snug text-[#9e021d] dark:text-[#ff99aa]"
          >
            {errorMsg}
          </p>
        )}

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={activating}
            onClick={() => void handleActivateAll()}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border-2 border-border bg-primary text-[14.5px] font-extrabold text-primary-foreground shadow-[2.5px_2.5px_0_var(--border)] transition-transform active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:opacity-60"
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
