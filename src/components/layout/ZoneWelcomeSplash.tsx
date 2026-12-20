import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Crosshair,
  Loader2,
  Lock,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { EMPTY_STATE_PLACEHOLDER } from '@/domain/constants';
import { resolveZoneRedirectUrl } from '@/domain/geo-scanner';
import type { GeoState, ZoneConfig } from '@/domain/types';
import { useBusinesses, useGeoStates, useResolvedTenant, useZones } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { EsMasBaratoLogo } from '@/components/brand/EsMasBaratoLogo';
import { ZoneLogo } from '@/components/brand/ZoneLogo';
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

  const { data: states = [] } = useGeoStates();
  const { data: zones = [] } = useZones();
  const { data: allBusinesses = [] } = useBusinesses();
  const { data: tenant } = useResolvedTenant(activeZoneSlug, activeStateSlug);

  const zoneAffiliateCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of allBusinesses) {
      const zId = b.zone_id ?? 'zone-catia';
      counts.set(zId, (counts.get(zId) ?? 0) + 1);
    }
    return counts;
  }, [allBusinesses]);

  const [selectedStateId, setSelectedStateId] = useState<string>('state-distrito-capital');
  const [highlightedSlug, setHighlightedSlug] = useState<string>(lastConsultedZoneSlug);
  const [zoneQuery, setZoneQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [locateMsg, setLocateMsg] = useState<string | null>(null);
  const zonesSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (tenant?.activeState?.id) {
      setSelectedStateId(tenant.activeState.id);
    }
  }, [tenant?.activeState?.id]);

  useEffect(() => {
    if (!open) {
      setZoneQuery('');
    }
  }, [open]);

  useEffect(() => {
    setHighlightedSlug(lastConsultedZoneSlug);
  }, [lastConsultedZoneSlug]);

  const selectedState: GeoState = useMemo(
    () =>
      states.find((s) => s.id === selectedStateId) ??
      states[0] ??
      EMPTY_STATE_PLACEHOLDER,
    [states, selectedStateId],
  );

  const visibleZones = useMemo(() => {
    const q = zoneQuery.trim().toLowerCase();
    if (!q) {
      return zones.filter(
        (z) => (z.state_id ?? 'state-distrito-capital') === selectedState.id,
      );
    }
    return zones.filter((z) => {
      const haystack = `${z.name} ${z.short_name} ${z.city} ${z.slug}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [zones, selectedState.id, zoneQuery]);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-asphalt/50 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Selector de Zonas en Venezuela"
    >
      <div className="urban-card relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] bg-card shadow-[var(--shadow-pop)]">
        <div className="flex items-center justify-between border-b border-border bg-card px-5 py-3 text-foreground">
          <div className="flex items-center gap-3">
            <EsMasBaratoLogo className="h-11 w-auto" />
            <div>
              <p className="text-[10px] font-extrabold tracking-[0.06em] text-primary">
                esmasbarato.com
              </p>
              <h2 className="font-display text-xl font-extrabold leading-none tracking-[-0.025em] sm:text-2xl">
                {selectedState.display_city} ({selectedState.name})
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={closeSplash}
            aria-label="Cerrar selector de zonas"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[11px] border border-border bg-card text-foreground hover:border-primary/40 hover:text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {/* Buscador de zonas + Botón Ubícame a la derecha */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={zoneQuery}
                onChange={(e) => setZoneQuery(e.target.value)}
                placeholder="Buscar zona o ciudad (ej. Catia, Sabana Grande, Chacao)..."
                aria-label="Buscar zona"
                className="h-10 w-full rounded-xl border border-border bg-card pr-3 pl-9 text-xs font-semibold text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </div>
            <Button
              type="button"
              variant="primary"
              size="sm"
              className="h-10 shrink-0 px-3.5"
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
            <div className="flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-bold text-foreground">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>{locateMsg}</span>
            </div>
          )}

          {/* Array de Estados y Regiones sin carrusel */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-extrabold tracking-wider text-muted-foreground">
              Estados y Regiones ({states.length})
            </p>
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border-subtle bg-background-elevated p-2">
              {states.map((st) => {
                const isActiveOrPending = st.status !== 'inactive';
                const isSelected = !zoneQuery.trim() && selectedState.id === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setZoneQuery('');
                      setSelectedStateId(st.id);
                      if (!isActiveOrPending) {
                        setLocateMsg(
                          `Expansión a ${st.name} (${st.display_city}) próximamente. Puedes registrar zonas desde Admin.`,
                        );
                      } else {
                        setLocateMsg(null);
                      }
                      window.requestAnimationFrame(() => {
                        zonesSectionRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      });
                    }}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-extrabold whitespace-nowrap transition-all ${
                      isSelected
                        ? 'border-transparent bg-primary text-primary-foreground shadow-[0_3px_8px_rgba(201,52,14,0.2)]'
                        : isActiveOrPending
                          ? 'border-border bg-card text-foreground hover:bg-muted'
                          : 'border-border-subtle bg-muted/60 text-muted-foreground opacity-70'
                    }`}
                  >
                    <MapPin className="h-3 w-3" />
                    <span>{st.name}</span>
                    {!isActiveOrPending && <Lock className="ml-0.5 h-2.5 w-2.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grid Relacional de Zonas */}
          <div ref={zonesSectionRef} className="space-y-2 scroll-mt-2">
            <p className="text-[10px] font-extrabold tracking-wider text-muted-foreground">
              {zoneQuery.trim()
                ? `Resultados para "${zoneQuery.trim()}" (${visibleZones.length})`
                : `Zonas en ${selectedState.display_city} (${visibleZones.length})`}
            </p>
            {visibleZones.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-5 text-center text-xs text-muted-foreground">
                {zoneQuery.trim() ? (
                  <>No encontramos zonas que coincidan con <strong>{zoneQuery.trim()}</strong>.</>
                ) : (
                  <>
                    Aún no hay zonas activadas en <strong>{selectedState.name}</strong>. Pronto abriremos convocatoria comercial en {selectedState.subdomain ?? 'esmasbarato.com'}.
                  </>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {visibleZones.map((z) => {
                  const isHighlighted = highlightedSlug === z.slug;
                  const isInactive = z.status === 'inactive';
                  const isPending = z.status === 'pending';
                  const affiliateCount = zoneAffiliateCounts.get(z.id) ?? 0;

                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => handleSelectZone(z)}
                      className={`group relative flex min-h-[125px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-border-subtle p-2.5 text-center transition-all sm:min-h-[138px] sm:p-3 ${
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
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-[9px] font-extrabold text-success-foreground">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          Tu zona
                        </span>
                      )}

                      {affiliateCount > 30 && (
                        <span
                          className={`absolute top-2 right-2 rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold shadow-xs ${
                            isInactive
                              ? 'bg-muted text-muted-foreground'
                              : isPending
                                ? 'bg-amber-tint text-cashea-ink'
                                : 'bg-primary text-primary-foreground'
                          }`}
                        >
                          +{affiliateCount}
                        </span>
                      )}

                      <div className="flex h-20 w-full items-center justify-center px-1 py-1 sm:h-22">
                        <ZoneLogo
                          zone={z.short_name}
                          className="max-h-20 w-auto max-w-[92%] transition-all duration-200 group-hover:scale-105"
                        />
                      </div>

                      <span
                        className={`absolute right-2 bottom-2 rounded-full px-2 py-0.5 text-[9px] font-extrabold tracking-[0.02em] ${
                          isInactive
                            ? 'bg-muted/80 text-muted-foreground'
                            : isPending
                              ? 'bg-amber-tint font-extrabold text-cashea-ink'
                              : 'bg-brand-soft font-extrabold text-primary'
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

        {/* Footer de una sola fila: Copyright + by dPana Soft + check al final */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/40 px-4 py-2.5">
          <p className="text-[11px] text-muted-foreground">
            © {new Date().getFullYear()} esmasbarato.com ·{' '}
            <span className="font-bold text-primary">by dPana Soft</span> · Todos los derechos reservados.
          </p>

          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-foreground">
            <input
              type="checkbox"
              checked={hideWelcomeSplash}
              onChange={(e) => setHideWelcomeSplash(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-primary"
            />
            No mostrar de nuevo
          </label>
        </div>
      </div>
    </div>
  );
}
