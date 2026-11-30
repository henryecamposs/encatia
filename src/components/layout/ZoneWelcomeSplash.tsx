import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crosshair,
  Loader2,
  Lock,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import { INACTIVE_VENEZUELA_STATES } from '@/domain/constants';
import type { ZoneConfig } from '@/domain/types';
import { useZones } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { EnCatiaLogo } from '@/components/brand/EnCatiaLogo';
import { Button } from '@/components/ui/Button';

function findNearestZone(lat: number, lng: number, zones: ZoneConfig[]): ZoneConfig | null {
  const candidates = zones.filter((z) => z.status !== 'inactive');
  if (candidates.length === 0) return zones[0] ?? null;
  let best = candidates[0]!;
  let bestDist = Infinity;
  for (const z of candidates) {
    const d = Math.hypot(lat - z.center_lat, lng - z.center_lng);
    if (d < bestDist) {
      bestDist = d;
      best = z;
    }
  }
  return best;
}

export function ZoneWelcomeSplash() {
  const open = useAppStore((s) => s.welcomeSplashOpen);
  const closeSplash = useAppStore((s) => s.closeWelcomeSplash);
  const setActiveZoneSlug = useAppStore((s) => s.setActiveZoneSlug);
  const lastConsultedZoneSlug = useAppStore((s) => s.lastConsultedZoneSlug);
  const hideWelcomeSplash = useAppStore((s) => s.hideWelcomeSplash);
  const setHideWelcomeSplash = useAppStore((s) => s.setHideWelcomeSplash);

  const { data: zones = [] } = useZones();
  const [selectedCity, setSelectedCity] = useState<'Caracas' | 'La Guaira'>('Caracas');
  const [highlightedSlug, setHighlightedSlug] = useState<string>(lastConsultedZoneSlug);
  const [locating, setLocating] = useState(false);
  const [locateMsg, setLocateMsg] = useState<string | null>(null);
  const [showCopies, setShowCopies] = useState(false);

  // Revelar aviso de copyright ("copies") unos segundos después de abrir el splash
  useEffect(() => {
    if (!open) {
      setShowCopies(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowCopies(true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    setHighlightedSlug(lastConsultedZoneSlug);
  }, [lastConsultedZoneSlug]);

  const cityZones = useMemo(
    () => zones.filter((z) => z.city === selectedCity),
    [zones, selectedCity],
  );

  if (!open) return null;

  const fallbackToIpOrLastKnown = async () => {
    try {
      const res = await fetch('https://ipapi.co/json/');
      if (res.ok) {
        const data = (await res.json()) as { latitude?: number; longitude?: number; city?: string };
        if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
          const nearest = findNearestZone(data.latitude, data.longitude, zones);
          if (nearest) {
            setSelectedCity(nearest.city === 'La Guaira' ? 'La Guaira' : 'Caracas');
            setHighlightedSlug(nearest.slug);
            setLocateMsg(
              `Ubicado por red (${data.city || nearest.city}): resaltamos ${nearest.short_name}.`,
            );
            setLocating(false);
            return;
          }
        }
      }
    } catch {
      // Sin conexión externa: usar última ubicación consultada
    }

    const fallbackZone =
      zones.find((z) => z.slug === lastConsultedZoneSlug) ?? zones[0];
    if (fallbackZone) {
      setSelectedCity(fallbackZone.city === 'La Guaira' ? 'La Guaira' : 'Caracas');
      setHighlightedSlug(fallbackZone.slug);
      setLocateMsg(
        `No pudimos usar el GPS, así que resaltamos tu última zona consultada: ${fallbackZone.short_name}.`,
      );
    }
    setLocating(false);
  };

  const handleLocateMe = () => {
    setLocating(true);
    setLocateMsg(null);

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const nearest = findNearestZone(pos.coords.latitude, pos.coords.longitude, zones);
          if (nearest) {
            setSelectedCity(nearest.city === 'La Guaira' ? 'La Guaira' : 'Caracas');
            setHighlightedSlug(nearest.slug);
            setLocateMsg(`¡Ubicación detectada! Tu zona más cercana es ${nearest.short_name}.`);
          }
          setLocating(false);
        },
        () => {
          void fallbackToIpOrLastKnown();
        },
        { timeout: 4500, enableHighAccuracy: false },
      );
    } else {
      void fallbackToIpOrLastKnown();
    }
  };

  const handleSelectZone = (zone: ZoneConfig) => {
    if (zone.status === 'inactive') return;
    if (zone.status === 'pending') {
      setLocateMsg(
        `${zone.short_name} está en etapa de apertura (en espera). Puedes explorar Catia o La Guaira mientras abre.`,
      );
      return;
    }
    setActiveZoneSlug(zone.slug);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-asphalt/80 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Selector de Zonas en Venezuela"
    >
      <div className="urban-card relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-card">
        {/* Cabecera Ciudad / Logo */}
        <div className="flex items-center justify-between border-b-2 border-border bg-asphalt px-5 py-4 text-asphalt-foreground">
          <div className="flex items-center gap-3">
            <EnCatiaLogo variant="full" forceTheme="dark" className="h-10" />
            <div>
              <p className="text-[11px] font-black tracking-widest text-primary uppercase">
                Hub Hiperlocal · Venezuela
              </p>
              <h2 className="font-display text-2xl font-black uppercase leading-none">
                {selectedCity} y Zonas Activas
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={closeSplash}
            aria-label="Cerrar selector de zonas"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-asphalt-foreground/25 text-asphalt-foreground hover:bg-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Botón Ubícame */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-border bg-muted/50 p-3">
            <div className="text-xs">
              <p className="font-extrabold text-foreground">¿En qué zona estás ahorita?</p>
              <p className="text-[11px] text-muted-foreground">
                Usa tu GPS o ubicación aproximada por internet sin complicaciones.
              </p>
            </div>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleLocateMe}
              disabled={locating}
            >
              {locating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Crosshair className="h-4 w-4" />
              )}
              {locating ? 'Ubicando...' : 'Ubícame'}
            </Button>
          </div>

          {locateMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-bold text-foreground">
              <Sparkles className="h-4 w-4 shrink-0 text-primary" />
              <span>{locateMsg}</span>
            </div>
          )}

          {/* Estados / Ciudades Activas vs Inactivas en modo Carrusel */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-black tracking-wider text-muted-foreground uppercase">
                Estados y Ciudades (Desliza)
              </p>
              <span className="text-[10px] text-muted-foreground">Carrusel nacional</span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto rounded-xl border border-border-subtle bg-background-elevated p-1.5 no-scrollbar scroll-smooth">
              {[
                { name: 'Caracas (Distrito Capital)', city: 'Caracas' as const, active: true },
                { name: 'La Guaira', city: 'La Guaira' as const, active: true },
                ...INACTIVE_VENEZUELA_STATES.map((st) => ({
                  name: st,
                  city: 'Caracas' as const,
                  active: false,
                })),
              ].map((st) => {
                const isSelected = st.active && selectedCity === st.city;
                return (
                  <button
                    key={st.name}
                    type="button"
                    onClick={() => {
                      if (st.active) {
                        setSelectedCity(st.city);
                      } else {
                        setLocateMsg(
                          `Expansión a ${st.name} próximamente. Explora Caracas o La Guaira mientras abrimos.`,
                        );
                      }
                    }}
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-extrabold whitespace-nowrap transition-all ${
                      isSelected
                        ? 'border-border bg-primary text-primary-foreground shadow-sm'
                        : st.active
                          ? 'border-border bg-card text-foreground hover:bg-muted'
                          : 'border-border-subtle bg-muted/60 text-muted-foreground opacity-65'
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{st.name}</span>
                    {!st.active && <Lock className="ml-0.5 h-3 w-3" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grid de Iconos de Zonas: solo logotipo, comercios en top-right, tag de estado abajo */}
          <div className="space-y-2">
            <p className="text-[11px] font-black tracking-wider text-muted-foreground uppercase">
              Zonas disponibles en {selectedCity}
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {cityZones.map((z) => {
                const isHighlighted = highlightedSlug === z.slug;
                const isInactive = z.status === 'inactive';
                const isPending = z.status === 'pending';

                return (
                  <button
                    key={z.id}
                    type="button"
                    disabled={isInactive}
                    onClick={() => handleSelectZone(z)}
                    className={`group relative flex min-h-[148px] flex-col items-center justify-between rounded-2xl border-2 p-3 text-center transition-all ${
                      isInactive
                        ? 'cursor-not-allowed border-border-subtle bg-muted/40 opacity-60 grayscale'
                        : isPending
                          ? 'cursor-pointer border-warning/70 bg-card hover:border-warning hover:bg-warning/10'
                          : isHighlighted
                            ? 'urban-card cursor-pointer border-primary bg-primary/10 ring-2 ring-primary/40'
                            : 'urban-card-sm cursor-pointer bg-card hover:-translate-y-0.5 hover:border-primary'
                    }`}
                  >
                    {/* Superior Derecha: Comercios */}
                    <span
                      className={`absolute top-2.5 right-2.5 rounded-full px-2 py-0.5 font-mono text-[10px] font-black shadow-xs ${
                        isInactive
                          ? 'bg-muted text-muted-foreground'
                          : isPending
                            ? 'bg-warning text-warning-foreground'
                            : 'bg-accent-flash text-accent-flash-foreground'
                      }`}
                    >
                      {z.badge_count_label}
                    </span>

                    {/* Superior Izquierda: Tu Zona si aplica */}
                    {isHighlighted && !isInactive && (
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-border bg-success px-2 py-0.5 text-[9px] font-black text-success-foreground uppercase shadow-xs">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        Tu zona
                      </span>
                    )}

                    {/* Centro: Solo el logotipo de la zona */}
                    <div className="my-auto flex h-20 w-full items-center justify-center p-1">
                      {z.logo_url ? (
                        <img
                          src={z.logo_url}
                          alt={z.name}
                          className="max-h-16 w-auto max-w-[85%] object-contain transition-transform duration-200 group-hover:scale-105"
                        />
                      ) : (
                        <span className="font-display text-xl font-black uppercase text-foreground">
                          {z.short_name}
                        </span>
                      )}
                    </div>

                    {/* Parte Inferior: Tag con los datos de estado activo */}
                    <div className="w-full pt-1">
                      <span
                        className={`inline-flex w-full items-center justify-center rounded-lg px-2 py-1 text-[10px] font-black tracking-wider uppercase ${
                          isInactive
                            ? 'bg-muted text-muted-foreground'
                            : isPending
                              ? 'border border-warning/40 bg-warning/20 text-warning-foreground'
                              : 'border border-primary/40 bg-primary/20 text-primary'
                        }`}
                      >
                        {isInactive ? 'Próximamente' : isPending ? 'En espera' : 'Activa'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer del Splash: No mostrar de nuevo + Copyright diferido */}
        <div className="space-y-2 border-t-2 border-border bg-muted/40 px-5 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
              <input
                type="checkbox"
                checked={hideWelcomeSplash}
                onChange={(e) => setHideWelcomeSplash(e.target.checked)}
                className="h-4 w-4 rounded accent-primary"
              />
              No mostrar de nuevo
            </label>

            <Button
              type="button"
              variant="asphalt"
              size="sm"
              onClick={() => {
                const target =
                  zones.find((z) => z.slug === highlightedSlug && z.status === 'active') ??
                  zones.find((z) => z.status === 'active');
                if (target) {
                  setActiveZoneSlug(target.slug);
                } else {
                  closeSplash();
                }
              }}
            >
              Entrar a {zones.find((z) => z.slug === highlightedSlug && z.status === 'active')?.short_name ?? 'Catia'}
            </Button>
          </div>

          {showCopies && (
            <p className="animate-fade-in text-center text-[10px] text-muted-foreground">
              © {new Date().getFullYear()} enCatia Hub · Ecosistema dPana Soft · Todos los derechos reservados.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
