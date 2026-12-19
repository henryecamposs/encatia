// Fecha y hora: 2026-12-19 05:46:57-04:00 (America/Caracas)
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Eye,
  EyeOff,
  MapPin,
  PhoneOff,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { getCategoryShortLabel, getSectorShortLabel } from '@/domain/constants';
import { stripSystemGeoCodes } from '@/domain/geo-scanner';
import { evaluateLocationHygiene } from '@/domain/location-hygiene';
import { formatPhoneDisplay } from '@/domain/semantic-search';
import type { Business, ZoneConfig } from '@/domain/types';
import { useUpdateBusinessMutation } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface LocationHygienePanelProps {
  businesses: Business[];
  zones: ZoneConfig[];
  onNotify: (message: string) => void;
}

type HygieneFilterMode = 'suggested' | 'no-phone' | 'pattern' | 'hidden' | 'all';
type HygieneSortMode = 'name-asc' | 'name-desc' | 'severity';

function getGoogleMapsHref(biz: Business, zoneCity?: string): string {
  if (biz.maps_url?.trim()) return biz.maps_url.trim();
  if (typeof biz.latitude === 'number' && typeof biz.longitude === 'number') {
    return `https://www.google.com/maps/search/?api=1&query=${biz.latitude},${biz.longitude}`;
  }
  const query = [biz.name, stripSystemGeoCodes(biz.landmark_reference), zoneCity]
    .filter(Boolean)
    .join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || biz.name)}`;
}

function LocationThumb({ name, imageUrl }: { name: string; imageUrl?: string }) {
  const [failed, setFailed] = useState(false);
  const initial = (name.trim().charAt(0) || '?').toUpperCase();

  if (imageUrl && !failed) {
    return (
      <img
        src={imageUrl}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-11 w-11 shrink-0 rounded-xl border border-border-subtle bg-background-elevated object-cover"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-background-elevated font-display text-base font-black text-muted-foreground"
    >
      {initial}
    </div>
  );
}

export function LocationHygienePanel({
  businesses,
  zones,
  onNotify,
}: LocationHygienePanelProps) {
  const hiddenLocationTerms = useAppStore((s) => s.hiddenLocationTerms);
  const addHiddenLocationTerm = useAppStore((s) => s.addHiddenLocationTerm);
  const removeHiddenLocationTerm = useAppStore((s) => s.removeHiddenLocationTerm);
  const resetHiddenLocationTerms = useAppStore((s) => s.resetHiddenLocationTerms);
  const hideNoPhonePublic = useAppStore((s) => s.hideNoPhonePublic);
  const setHideNoPhonePublic = useAppStore((s) => s.setHideNoPhonePublic);
  const hideLowConfidencePublic = useAppStore((s) => s.hideLowConfidencePublic);
  const setHideLowConfidencePublic = useAppStore((s) => s.setHideLowConfidencePublic);

  const updateBusiness = useUpdateBusinessMutation();

  const [selectedZoneId, setSelectedZoneId] = useState<string>('all');
  const [filterMode, setFilterMode] = useState<HygieneFilterMode>('suggested');
  const [sortMode, setSortMode] = useState<HygieneSortMode>('name-asc');
  const [searchQuery, setSearchQuery] = useState('');
  const [newTerm, setNewTerm] = useState('');
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);

  const zoneMap = useMemo(() => new Map(zones.map((z) => [z.id, z])), [zones]);

  const evaluated = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return businesses
      .filter((b) => selectedZoneId === 'all' || (b.zone_id ?? 'zone-catia') === selectedZoneId)
      .filter((b) => {
        if (!q) return true;
        return (
          b.name.toLowerCase().includes(q) ||
          (b.tagline ?? '').toLowerCase().includes(q) ||
          (b.landmark_reference ?? '').toLowerCase().includes(q)
        );
      })
      .map((biz) => ({
        biz,
        hygiene: evaluateLocationHygiene(biz, hiddenLocationTerms),
      }));
  }, [businesses, selectedZoneId, searchQuery, hiddenLocationTerms]);

  const counts = useMemo(() => {
    let suggested = 0;
    let noPhone = 0;
    let pattern = 0;
    let hidden = 0;
    for (const item of evaluated) {
      if (item.hygiene.suggestedHide) suggested += 1;
      if (item.hygiene.isNoPhone && !item.hygiene.isProtected) noPhone += 1;
      if (item.hygiene.matchedTerms.length > 0 && !item.hygiene.isProtected) pattern += 1;
      if (item.hygiene.isHidden) hidden += 1;
    }
    return { suggested, noPhone, pattern, hidden, all: evaluated.length };
  }, [evaluated]);

  const visibleItems = useMemo(() => {
    const compareName = (a: Business, b: Business) =>
      a.name.localeCompare(b.name, 'es', { numeric: true, sensitivity: 'base' });
    const rank = (sev: string) =>
      sev === 'high' ? 0 : sev === 'medium' ? 1 : sev === 'low' ? 2 : 3;

    return evaluated
      .filter(({ hygiene }) => {
        if (filterMode === 'suggested') return hygiene.suggestedHide;
        if (filterMode === 'no-phone') return hygiene.isNoPhone && !hygiene.isProtected;
        if (filterMode === 'pattern') return hygiene.matchedTerms.length > 0 && !hygiene.isProtected;
        if (filterMode === 'hidden') return hygiene.isHidden;
        return true;
      })
      .sort((a, b) => {
        if (sortMode === 'name-asc') return compareName(a.biz, b.biz);
        if (sortMode === 'name-desc') return compareName(b.biz, a.biz);
        const sevDiff = rank(a.hygiene.severity) - rank(b.hygiene.severity);
        return sevDiff !== 0 ? sevDiff : compareName(a.biz, b.biz);
      });
  }, [evaluated, filterMode, sortMode]);

  const handleAddTerm = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTerm.trim();
    if (clean.length < 2) return;
    addHiddenLocationTerm(clean);
    setNewTerm('');
    onNotify(`Regla agregada: "${clean}"`);
  };

  const handleToggleHide = async (biz: Business, hide: boolean) => {
    await updateBusiness.mutateAsync({
      id: biz.id,
      input: { status: hide ? 'paused' : 'active' },
    });
    onNotify(
      hide
        ? `"${biz.name}" ocultado (se conserva para que futuros escaneos no lo dupliquen).`
        : `"${biz.name}" restaurado y visible nuevamente.`,
    );
  };

  const handleBulkHideVisible = async () => {
    const targets = visibleItems.filter((i) => !i.hygiene.isHidden && !i.hygiene.isProtected);
    if (targets.length === 0) return;
    const confirmed = window.confirm(
      `¿Ocultar ${targets.length} ubicaciones?\n\nNo se eliminan de la base de datos: quedan pausadas para que los próximos escaneos no las vuelvan a duplicar. Puedes restaurarlas cuando quieras.`,
    );
    if (!confirmed) return;

    let done = 0;
    for (const item of targets) {
      done += 1;
      setBulkProgress(`Ocultando ${done}/${targets.length}…`);
      await updateBusiness.mutateAsync({
        id: item.biz.id,
        input: { status: 'paused' },
      });
    }
    setBulkProgress(null);
    onNotify(`${done} ubicaciones ocultadas correctamente.`);
  };

  return (
    <div className="space-y-4">
      {/* Cabecera explicativa */}
      <section className="urban-card space-y-3 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-black text-foreground uppercase">
              Limpieza Inteligente de Ubicaciones
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
              Detecta automáticamente casas comunes, viviendas, callejones y fichas sin teléfono.{' '}
              <strong className="text-foreground">Recomendación:</strong> oculta en lugar de eliminar
              para que los próximos escaneos no vuelvan a crearlas como duplicadas.
            </p>
          </div>

          <select
            aria-label="Seleccionar zona para limpieza"
            value={selectedZoneId}
            onChange={(e) => setSelectedZoneId(e.target.value)}
            className="h-9 rounded-xl border-2 border-border bg-card px-3 text-xs font-extrabold text-foreground"
          >
            <option value="all">Todas las zonas</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.short_name} ({z.city})
              </option>
            ))}
          </select>
        </div>

        {/* Interruptores automáticos */}
        <div className="grid gap-2.5 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border-subtle bg-background-elevated p-3">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-foreground">
                Ocultar automáticamente &ldquo;Sin teléfono&rdquo;
              </p>
              <p className="text-[11px] text-muted-foreground">
                No muestra en la portada pública fichas comunitarias sin contacto.
              </p>
            </div>
            <input
              type="checkbox"
              checked={hideNoPhonePublic}
              onChange={(e) => {
                setHideNoPhonePublic(e.target.checked);
                onNotify(
                  e.target.checked
                    ? 'Fichas sin teléfono ocultas en la vista pública.'
                    : 'Fichas sin teléfono visibles nuevamente en la vista pública.',
                );
              }}
              className="h-4.5 w-4.5 shrink-0 accent-primary"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border-subtle bg-background-elevated p-3">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-foreground">
                Ocultar automáticamente por características
              </p>
              <p className="text-[11px] text-muted-foreground">
                Aplica las reglas de abajo (casas, callejones, viviendas) sin tocar locales verificados.
              </p>
            </div>
            <input
              type="checkbox"
              checked={hideLowConfidencePublic}
              onChange={(e) => {
                setHideLowConfidencePublic(e.target.checked);
                onNotify(
                  e.target.checked
                    ? 'Filtro automático por características activado.'
                    : 'Filtro automático por características desactivado.',
                );
              }}
              className="h-4.5 w-4.5 shrink-0 accent-primary"
            />
          </label>
        </div>

        {/* Reglas / Características personalizadas */}
        <div className="space-y-2 border-t border-border-subtle pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-foreground uppercase">
              Características para detectar y ocultar ({hiddenLocationTerms.length})
            </p>
            <button
              type="button"
              onClick={() => {
                resetHiddenLocationTerms();
                onNotify('Reglas predeterminadas restauradas.');
              }}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-primary"
            >
              <RotateCcw className="h-3 w-3" />
              Restaurar sugeridas
            </button>
          </div>

          <form onSubmit={handleAddTerm} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newTerm}
              onChange={(e) => setNewTerm(e.target.value)}
              placeholder='Ej. "callejón", "casa", "estacionamiento privado", "iglesia"…'
              className="h-9 min-w-[220px] flex-1 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
            />
            <Button type="submit" variant="primary" size="sm">
              <Plus className="h-3.5 w-3.5" />
              Agregar característica
            </Button>
          </form>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {hiddenLocationTerms.map((term) => (
              <span
                key={term}
                className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-card px-2.5 py-1 text-[11px] font-bold text-foreground"
              >
                {term}
                <button
                  type="button"
                  onClick={() => removeHiddenLocationTerm(term)}
                  aria-label={`Quitar regla ${term}`}
                  className="cursor-pointer rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-accent-flash"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Barra de filtros + búsqueda + acción masiva */}
      <section className="urban-card space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'suggested', label: `Sugeridas (${counts.suggested})`, icon: Sparkles },
                { id: 'no-phone', label: `Sin teléfono (${counts.noPhone})`, icon: PhoneOff },
                { id: 'pattern', label: `Por característica (${counts.pattern})`, icon: AlertTriangle },
                { id: 'hidden', label: `Ocultas (${counts.hidden})`, icon: EyeOff },
                { id: 'all', label: `Todas (${counts.all})`, icon: ShieldCheck },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilterMode(id)}
                className={`hard-pill min-h-[34px] px-3 text-[11.5px] ${
                  filterMode === id ? 'hard-pill-active' : 'text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {filterMode !== 'hidden' &&
            visibleItems.some((i) => !i.hygiene.isHidden && !i.hygiene.isProtected) && (
              <Button
                type="button"
                variant="flash"
                size="sm"
                disabled={Boolean(bulkProgress)}
                onClick={() => void handleBulkHideVisible()}
              >
                <EyeOff className="h-3.5 w-3.5" />
                {bulkProgress ||
                  `Ocultar todas (${visibleItems.filter((i) => !i.hygiene.isHidden && !i.hygiene.isProtected).length})`}
              </Button>
            )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrar ubicaciones por nombre, descripción o dirección…"
              className="h-10 w-full rounded-xl border border-border bg-background-elevated pr-3 pl-9 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
            />
          </div>
          <select
            aria-label="Ordenar ubicaciones"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as HygieneSortMode)}
            className="h-10 rounded-xl border border-border bg-background-elevated px-3 text-xs font-extrabold text-foreground focus:border-primary focus:outline-none"
          >
            <option value="name-asc">Orden: Nombre (A-Z)</option>
            <option value="name-desc">Orden: Nombre (Z-A)</option>
            <option value="severity">Orden: Prioridad</option>
          </select>
        </div>

        {/* Lista revisable */}
        {visibleItems.length === 0 ? (
          <p className="py-6 text-center text-xs font-semibold text-muted-foreground">
            No hay ubicaciones en esta categoría con los filtros actuales.
          </p>
        ) : (
          <div className="space-y-2">
            {visibleItems.slice(0, 80).map(({ biz, hygiene }) => {
              const zoneObj = zoneMap.get(biz.zone_id ?? 'zone-catia');
              const thumbUrl = biz.cover_image_url?.trim() || biz.gallery_urls?.[0]?.trim() || '';
              const mapsHref = getGoogleMapsHref(biz, zoneObj?.city);
              return (
                <div
                  key={biz.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-card p-3"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <LocationThumb name={biz.name} imageUrl={thumbUrl} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-[13.5px] font-extrabold text-foreground">
                          {biz.name}
                        </span>
                        {hygiene.isHidden && <Badge variant="closed">Oculta</Badge>}
                        {hygiene.isProtected && <Badge variant="verified">Protegida</Badge>}
                        {hygiene.reasons.map((r) => (
                          <span
                            key={r}
                            className="rounded-md bg-red-tint px-1.5 py-0.5 text-[10px] font-extrabold text-[#9e021d] dark:text-[#ff99aa]"
                          >
                            {r}
                          </span>
                        ))}
                      </div>

                      <p className="truncate text-[11px] font-semibold text-muted-foreground">
                        {getCategoryShortLabel(biz.category)} · {getSectorShortLabel(biz.sector)}
                        {zoneObj ? ` · ${zoneObj.short_name}` : ''}
                        {' · '}
                        {biz.whatsapp_phone.trim().length >= 7
                          ? formatPhoneDisplay(biz.whatsapp_phone)
                          : 'Sin teléfono'}
                        {' · '}
                        {stripSystemGeoCodes(biz.landmark_reference) || 'Sin referencia'}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Abrir ${biz.name} en Google Maps`}
                      className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border-2 border-border bg-background-elevated px-2.5 text-[11.5px] font-extrabold text-foreground transition-colors hover:border-primary hover:text-primary"
                    >
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      Google Maps
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                    {hygiene.isHidden ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={updateBusiness.isPending}
                        onClick={() => void handleToggleHide(biz, false)}
                      >
                        <Eye className="h-3.5 w-3.5 text-success" />
                        Restaurar
                      </Button>
                    ) : !hygiene.isProtected ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={updateBusiness.isPending}
                        onClick={() => void handleToggleHide(biz, true)}
                      >
                        <EyeOff className="h-3.5 w-3.5 text-accent-flash" />
                        Ocultar
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
            {visibleItems.length > 80 && (
              <p className="pt-1 text-center text-[11px] font-semibold text-muted-foreground">
                Mostrando las primeras 80 de {visibleItems.length}. Usa el buscador o filtra por zona para afinar.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
