import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Loader2,
  Lock,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import { DEFAULT_GEO_STATES } from '@/domain/constants';
import { resolveZoneRedirectUrl } from '@/domain/geo-scanner';
import type { GeoState, ZoneConfig } from '@/domain/types';
import { useGeoStates, useResolvedTenant, useZones } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { EnCatiaLogo } from '@/components/brand/EnCatiaLogo';
import { LocalNetworkLogo } from '@/components/brand/LocalNetworkLogo';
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
  const activeZoneSlug = useAppStore((s) => s.activeZoneSlug);
  const activeStateSlug = useAppStore((s) => s.activeStateSlug);
  const setActiveZoneSlug = useAppStore((s) => s.setActiveZoneSlug);
  const setStateHeaderZoneFilter = useAppStore((s) => s.setStateHeaderZoneFilter);
  const lastConsultedZoneSlug = useAppStore((s) => s.lastConsultedZoneSlug);
  const hideWelcomeSplash = useAppStore((s) => s.hideWelcomeSplash);
  const setHideWelcomeSplash = useAppStore((s) => s.setHideWelcomeSplash);
  const theme = useAppStore((s) => s.theme);

  const { data: states = DEFAULT_GEO_STATES } = useGeoStates();
  const { data: zones = [] } = useZones();
  const { data: tenant } = useResolvedTenant(activeZoneSlug, activeStateSlug);

  const [selectedStateId, setSelectedStateId] = useState<string>('state-distrito-capital');
  const [highlightedSlug, setHighlightedSlug] = useState<string>(lastConsultedZoneSlug);
  const [locating, setLocating] = useState(false);
  const [locateMsg, setLocateMsg] = useState<string | null>(null);
  const [showCopies, setShowCopies] = useState(false);
  const statesScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (tenant?.activeState?.id) {
      setSelectedStateId(tenant.activeState.id);
    }
  }, [tenant?.activeState?.id]);

  const scrollStates = (direction: 'left' | 'right') => {
    if (!statesScrollRef.current) return;
    const delta = direction === 'left' ? -220 : 220;
    statesScrollRef.current.scrollBy({ left: delta, behavior: 'smooth' });
  };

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

  const selectedState: GeoState = useMemo(
    () =>
      states.find((s) => s.id === selectedStateId) ??
      states[0] ??
      DEFAULT_GEO_STATES[0]!,
    [states, selectedStateId],
  );

  const stateZones = useMemo(
    () =>
      zones.filter(
        (z) => (z.state_id ?? 'state-distrito-capital') === selectedState.id,
      ),
    [zones, selectedState.id],
  );

  if (!open) return null;

  const applyDetectedZone = (nearest: ZoneConfig, prefixMsg: string) => {
    if (nearest.state_id) {
      setSelectedStateId(nearest.state_id);
    }
    setHighlightedSlug(nearest.slug);
    setLocateMsg(`${prefixMsg} ${nearest.short_name}.`);
  };

  const fallbackToIpOrLastKnown = async () => {
    try {
      const res = await fetch('https://ipapi.co/json/');
      if (res.ok) {
        const data = (await res.json()) as {
          latitude?: number;
          longitude?: number;
          city?: string;
        };
        if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
          const nearest = findNearestZone(data.latitude, data.longitude, zones);
          if (nearest) {
            applyDetectedZone(
              nearest,
              `Ubicado por red (${data.city || nearest.city}): resaltamos`,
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
      applyDetectedZone(
        fallbackZone,
        'No pudimos usar el GPS, así que resaltamos tu última zona consultada:',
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
            applyDetectedZone(nearest, '¡Ubicación detectada! Tu zona más cercana es');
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
    setHighlightedSlug(zone.slug);
    if (tenant?.mode === 'state' && zone.state_id === tenant.activeState?.id) {
      setStateHeaderZoneFilter(zone.id);
    }
    setActiveZoneSlug(zone.slug);

    if (zone.status === 'active') {
      const targetUrl = resolveZoneRedirectUrl(zone);
      if (targetUrl) {
        window.location.assign(targetUrl);
        return;
      }
      if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
        const url = new URL(window.location.href);
        url.searchParams.set('zona', zone.slug);
        window.history.replaceState({}, '', url.toString());
      }
      closeSplash();
    } else if (zone.status === 'pending') {
      setLocateMsg(
        `${zone.short_name} está en etapa de apertura. Logotipo y portal adaptados a ${zone.short_name}.`,
      );
    } else {
      setLocateMsg(
        `${zone.short_name} abrirá próximamente. Logotipo y portal adaptados a ${zone.short_name}.`,
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-asphalt/80 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Selector de Zonas en Venezuela"
    >
      <div className="urban-card relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-card">
        <div className="flex items-center justify-between border-b-2 border-border bg-asphalt px-5 py-4 text-asphalt-foreground">
          <div className="flex items-center gap-3">
            <EnCatiaLogo variant="full" forceTheme="dark" className="h-10" />
            <div>
              <p className="text-[11px] font-black tracking-widest text-primary uppercase">
                Hub Multi-Zona · esmasbarato.com
              </p>
              <h2 className="font-display text-2xl font-black uppercase leading-none">
                {selectedState.display_city} ({selectedState.name})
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
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-border bg-muted/50 p-3">
            <div className="text-xs">
              <p className="font-extrabold text-foreground">¿En qué zona estás ahorita?</p>
              <p className="text-[11px] text-muted-foreground">
                Usa tu GPS o elige tu Estado y Zona desde nuestro catálogo nacional.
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

          {/* Carrusel Relacional de Estados (geo_states desde BD) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-black tracking-wider text-muted-foreground uppercase">
                Estados y Regiones ({states.length})
              </p>
              <div className="flex items-center gap-1.5">
                <span className="mr-1 hidden text-[10px] text-muted-foreground sm:inline">
                  Desliza por Venezuela
                </span>
                <button
                  type="button"
                  onClick={() => scrollStates('left')}
                  aria-label="Desplazar estados a la izquierda"
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-card text-foreground transition-transform hover:bg-muted active:scale-95"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollStates('right')}
                  aria-label="Desplazar estados a la derecha"
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-card text-foreground transition-transform hover:bg-muted active:scale-95"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div
              ref={statesScrollRef}
              className="no-scrollbar flex items-center gap-2 overflow-x-auto rounded-xl border border-border-subtle bg-background-elevated p-1.5 scroll-smooth"
            >
              {states.map((st) => {
                const isActiveOrPending = st.status !== 'inactive';
                const isSelected = selectedState.id === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setSelectedStateId(st.id);
                      if (!isActiveOrPending) {
                        setLocateMsg(
                          `Expansión a ${st.name} (${st.display_city}) próximamente. Puedes registrar zonas desde Admin.`,
                        );
                      } else {
                        setLocateMsg(null);
                      }
                    }}
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-extrabold whitespace-nowrap transition-all ${
                      isSelected
                        ? 'border-border bg-primary text-primary-foreground shadow-sm'
                        : isActiveOrPending
                          ? 'border-border bg-card text-foreground hover:bg-muted'
                          : 'border-border-subtle bg-muted/60 text-muted-foreground opacity-70'
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>
                      {st.display_city !== st.name
                        ? `${st.display_city} (${st.name})`
                        : st.name}
                    </span>
                    {!isActiveOrPending && <Lock className="ml-0.5 h-3 w-3" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grid Relacional de Zonas del Estado Seleccionado */}
          <div className="space-y-2">
            <p className="text-[11px] font-black tracking-wider text-muted-foreground uppercase">
              Zonas en {selectedState.display_city} ({stateZones.length})
            </p>
            {stateZones.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-border-subtle bg-muted/30 p-6 text-center text-xs text-muted-foreground">
                Aún no hay zonas activadas en <strong>{selectedState.name}</strong>. Pronto abriremos convocatoria comercial en {selectedState.subdomain ?? 'esmasbarato.com'}.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {stateZones.map((z) => {
                  const isHighlighted = highlightedSlug === z.slug;
                  const isInactive = z.status === 'inactive';
                  const isPending = z.status === 'pending';
                  const resolvedLogoUrl = z.logo_url
                    ? theme === 'dark'
                      ? z.logo_url.replace('-light.svg', '-dark.svg')
                      : z.logo_url.replace('-dark.svg', '-light.svg')
                    : '';

                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => handleSelectZone(z)}
                      className={`group relative flex min-h-[160px] cursor-pointer flex-col items-center justify-center rounded-2xl border-0 p-3 text-center transition-all sm:min-h-[175px] sm:p-4 ${
                        isInactive
                          ? 'bg-muted/30 opacity-75 hover:bg-muted/50 hover:opacity-100'
                          : isPending
                            ? 'bg-card shadow-xs hover:bg-muted/30 hover:shadow-md'
                            : isHighlighted
                              ? 'bg-primary/10 shadow-md ring-2 ring-primary/30'
                              : 'bg-card shadow-xs hover:bg-muted/20 hover:shadow-md'
                      }`}
                    >
                      {isHighlighted && !isInactive && (
                        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-[9px] font-black text-success-foreground uppercase shadow-xs">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          Tu zona
                        </span>
                      )}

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

                      <div className="flex h-24 w-full items-center justify-center px-1 py-1 sm:h-28">
                        {resolvedLogoUrl ? (
                          <img
                            src={resolvedLogoUrl}
                            alt={z.name}
                            className="max-h-32 w-auto max-w-[88%] object-contain transition-all duration-200 select-none group-hover:scale-105 sm:max-h-36"
                          />
                        ) : (
                          <LocalNetworkLogo
                            locality={z.slug}
                            zoneName={z.short_name}
                            zoneLabel={z.name}
                            variant="compact"
                            className="max-h-24 w-auto max-w-[92%] transition-all duration-200 group-hover:scale-105"
                          />
                        )}
                      </div>

                      <span
                        className={`absolute right-2.5 bottom-2.5 rounded-md px-2 py-0.5 text-[9px] font-black tracking-wider uppercase shadow-xs ${
                          isInactive
                            ? 'bg-muted/80 text-muted-foreground'
                            : isPending
                              ? 'bg-warning/20 font-extrabold text-warning-foreground'
                              : 'bg-primary/20 font-extrabold text-primary'
                        }`}
                      >
                        {isInactive ? 'Próximamente' : isPending ? 'En espera' : 'Activa'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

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
                  stateZones.find((z) => z.slug === highlightedSlug) ??
                  stateZones[0] ??
                  zones.find((z) => z.slug === highlightedSlug) ??
                  zones[0];
                if (target) {
                  setActiveZoneSlug(target.slug);
                }
                closeSplash();
              }}
            >
              Entrar a{' '}
              {zones.find((z) => z.slug === highlightedSlug)?.short_name ??
                stateZones[0]?.short_name ??
                'Catia'}
            </Button>
          </div>

          {showCopies && (
            <p className="animate-fade-in text-center text-[10px] text-muted-foreground">
              © {new Date().getFullYear()} esmasbarato.com · enCatia Hub · Ecosistema dPana Soft · Todos los derechos reservados.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
