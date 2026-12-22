import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Crosshair,
  Loader2,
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

  const [selectedStateId, setSelectedStateId] = useState<string>('all');
  const [highlightedSlug, setHighlightedSlug] = useState<string>(lastConsultedZoneSlug);
  const [zoneQuery, setZoneQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [locateMsg, setLocateMsg] = useState<string | null>(null);
  const zonesSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setZoneQuery('');
      return;
    }
    if (tenant?.activeState?.id) {
      setSelectedStateId(tenant.activeState.id);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSplash();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // Solo sincroniza el estado inicial al abrir el modal, nunca sobrescribe la selección manual del usuario
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, closeSplash]);

  useEffect(() => {
    setHighlightedSlug(lastConsultedZoneSlug);
  }, [lastConsultedZoneSlug]);

  const selectedState: GeoState | null = useMemo(() => {
    if (selectedStateId === 'all') return null;
    return (
      states.find((s) => s.id === selectedStateId) ??
      states[0] ??
      EMPTY_STATE_PLACEHOLDER
    );
  }, [states, selectedStateId]);

  const visibleZones = useMemo(() => {
    const q = zoneQuery.trim().toLowerCase();
    const base =
      selectedStateId === 'all' || !selectedState
        ? zones
        : zones.filter(
          (z) => (z.state_id ?? 'state-distrito-capital') === selectedState.id,
        );
    if (!q) return base;
    return base.filter((z) => {
      const haystack = `${z.name} ${z.short_name} ${z.city} ${z.state} ${z.slug}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [zones, selectedStateId, selectedState, zoneQuery]);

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
      className="fixed inset-0 z-[800] flex items-end justify-center bg-asphalt/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Selector de Zonas en Venezuela"
      onClick={closeSplash}
    >
      <div
        className="relative flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[24px] border border-border bg-card shadow-[var(--shadow-pop)] sm:max-h-[85vh] sm:rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle solo en móvil */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-border" />
        </div>

        {/* Cabecera compacta con esmasbarato.com visible en grande */}
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-4 py-3 sm:px-5 sm:py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <EsMasBaratoLogo className="h-14 w-auto shrink-0 sm:h-11" />
              <div className="min-w-0">
                  <p className="font-display truncate text-lg leading-none font-extrabold tracking-[-0.025em] text-primary sm:text-xl">
                    esmasbarato.com
                  </p>
                    <h2 className="mt-0.5 truncate text-xs font-bold text-muted-foreground sm:text-[12.5px]">
                      {selectedState
                        ? `${selectedState.display_city} · ${selectedState.name}`
                        : 'Venezuela · Todos los estados'}
                    </h2>
                  </div>
              </div>

              <button
                type="button"
                onClick={closeSplash}
                aria-label="Cerrar selector de zonas"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-border bg-card text-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Contenido compacto y adaptable */}
            <div className="flex-1 space-y-3.5 overflow-y-auto overscroll-contain p-4 sm:p-5">
              {/* Buscador + Select de Estados + Botón Ubícame */}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="search"
                    value={zoneQuery}
                    onChange={(e) => {
                      const next = e.target.value;
                      setZoneQuery(next);
                      if (next.trim().length > 0 && selectedStateId !== 'all') {
                        setSelectedStateId('all');
                      }
                    }}
                    placeholder="Buscar zona o ciudad (Catia, Chacao, Maiquetía...)"
                    aria-label="Buscar zona"
                    className="h-10 w-full rounded-xl border border-border bg-soft/60 pr-3 pl-9 text-xs font-semibold text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Filtrar por estado"
                    value={selectedStateId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedStateId(nextId);
                      setZoneQuery('');
                      if (nextId !== 'all') {
                        const st = states.find((s) => s.id === nextId);
                        if (st && st.status === 'inactive') {
                          setLocateMsg(
                            `Expansión a ${st.name} (${st.display_city}) próximamente.`,
                          );
                        } else {
                          setLocateMsg(null);
                        }
                      } else {
                        setLocateMsg(null);
                      }
                    }}
                    className="h-10 min-w-0 flex-1 cursor-pointer rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground focus:border-primary focus:outline-none sm:w-[175px] sm:flex-none"
                  >
                    <option value="all">Todos los estados</option>
                    {states.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                        {st.status === 'inactive' ? ' (Pronto)' : ''}
                      </option>
                    ))}
                  </select>

                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    className="h-10 shrink-0 px-3.5 text-xs"
                    onClick={handleLocateMe}
                    disabled={locating}
                  >
                    {locating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Crosshair className="h-3.5 w-3.5" />
                    )}
                    <span>{locating ? 'Ubicando...' : 'Ubícame'}</span>
                  </Button>
                </div>
              </div>

              {locateMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-brand-soft px-3 py-1.5 text-[11.5px] font-bold text-foreground">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{locateMsg}</span>
                </div>
              )}

              {/* Grid compacto y elegante de Zonas */}
              <div ref={zonesSectionRef} className="space-y-2 scroll-mt-2">
                <div className="flex items-center justify-between px-0.5">
                  <p className="text-[10px] font-extrabold tracking-wider text-muted-foreground uppercase">
                    {zoneQuery.trim()
                      ? `Resultados para "${zoneQuery.trim()}" (${visibleZones.length})`
                      : selectedState
                        ? `Zonas en ${selectedState.display_city} (${visibleZones.length})`
                        : `Todas las zonas (${visibleZones.length})`}
                  </p>
                  {zoneQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setZoneQuery('')}
                      className="cursor-pointer text-[10.5px] font-bold text-primary hover:underline"
                    >
                      Limpiar búsqueda
                    </button>
                  )}
                </div>
                {visibleZones.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-5 text-center text-xs text-muted-foreground">
                    {zoneQuery.trim() ? (
                      <>No encontramos zonas que coincidan con <strong>{zoneQuery.trim()}</strong>.</>
                    ) : (
                      <>
                        Aún no hay zonas activadas en <strong>{selectedState?.name ?? 'este estado'}</strong>. Pronto abriremos convocatoria en {selectedState?.subdomain ?? 'esmasbarato.com'}.
                      </>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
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
                          className={`group relative flex min-h-[86px] cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-2.5 text-left transition-all sm:min-h-[92px] sm:p-3 ${isInactive
                              ? 'border-border-subtle bg-muted/30 opacity-75 hover:bg-muted/50 hover:opacity-100'
                              : isPending
                                ? 'border-border bg-card hover:border-warning/50 hover:shadow-sm'
                                : isHighlighted
                                  ? 'border-primary/50 bg-brand-soft/60 shadow-sm ring-2 ring-primary/20'
                                  : 'border-border bg-card hover:border-primary/40 hover:shadow-sm'
                            }`}
                        >
                          <div className="flex w-full items-center justify-between gap-1.5">
                            <ZoneLogo
                              zone={z.short_name}
                              className="h-7 w-auto max-w-[calc(100%-22px)] shrink-0 transition-transform duration-200 group-hover:scale-[1.03] sm:h-8"
                            />
                            {isHighlighted && !isInactive && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                            )}
                          </div>

                          <div className="mt-2.5 flex w-full items-center justify-between gap-1.5">
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${isInactive
                                  ? 'bg-muted text-muted-foreground'
                                  : isPending
                                    ? 'bg-amber-tint text-cashea-ink'
                                    : 'bg-green-tint text-success'
                                }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${isInactive
                                    ? 'bg-muted-foreground/60'
                                    : isPending
                                      ? 'bg-warning'
                                      : 'bg-success'
                                  }`}
                              />
                              {isInactive ? 'Pronto' : isPending ? 'Espera' : 'Activa'}
                            </span>

                            {affiliateCount > 0 ? (
                              <span className="truncate font-mono text-[10px] font-bold text-muted-foreground">
                                {affiliateCount > 30 ? `+${affiliateCount}` : affiliateCount}
                              </span>
                            ) : (
                              <span className="truncate text-[10px] font-semibold text-muted-foreground">
                                {z.city}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Footer compacto */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-soft/50 px-4 py-2.5 sm:px-5">
              <p className="text-[10.5px] text-muted-foreground">
                © {new Date().getFullYear()} esmasbarato.com ·{' '}
                <span className="font-bold text-primary">by dPana Soft</span>
              </p>

              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[10.5px] font-bold text-foreground">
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
