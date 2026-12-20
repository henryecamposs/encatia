// Fecha y hora: 2026-12-19 10:50:00-04:00 (America/Caracas)
import { useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Heart,
  RefreshCw,
  Search,
  Share2,
  SlidersHorizontal,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useSearchKpis, useUserAnalyticsSummary } from '@/data/queries';
import type { ZoneConfig } from '@/domain/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface SearchKpisPanelProps {
  zones: ZoneConfig[];
}

export function SearchKpisPanel({ zones }: SearchKpisPanelProps) {
  const [zoneId, setZoneId] = useState<string>('all');
  const [days, setDays] = useState<number>(30);

  const effectiveZoneId = zoneId === 'all' ? undefined : zoneId;
  const {
    data: searchKpis,
    isLoading: loadingSearch,
    refetch: refetchSearch,
  } = useSearchKpis(effectiveZoneId, days);
  const {
    data: userSummary,
    isLoading: loadingSummary,
    refetch: refetchSummary,
  } = useUserAnalyticsSummary(effectiveZoneId, days);

  const handleRefresh = () => {
    void refetchSearch();
    void refetchSummary();
  };

  return (
    <div className="space-y-4">
      {/* Cabecera y filtros de período/zona */}
      <section className="urban-card space-y-3 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-foreground">
              Control de Búsquedas &amp; KPIs
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
              Monitorea lo que buscan los usuarios en tiempo real, detecta búsquedas sin resultados
              (demanda insatisfecha para captar nuevos comercios) y evalúa el uso de filtros y
              fichas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Zona de KPIs"
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
              className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-extrabold text-foreground"
            >
              <option value="all">Todas las zonas</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.short_name} ({z.city})
                </option>
              ))}
            </select>

            <select
              aria-label="Período de análisis"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-extrabold text-foreground"
            >
              <option value={7}>Últimos 7 días</option>
              <option value={30}>Últimos 30 días</option>
              <option value={90}>Últimos 90 días</option>
            </select>

            <Button type="button" variant="outline" size="sm" onClick={handleRefresh}>
              <RefreshCw className="h-3.5 w-3.5" />
              Actualizar
            </Button>
          </div>
        </div>

        {/* Tarjetas KPI principales */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-border-subtle bg-background-elevated p-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span>Búsquedas totales</span>
              <Search className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-1 font-display text-2xl font-extrabold text-foreground">
              {loadingSearch ? '—' : (searchKpis?.total_searches ?? 0).toLocaleString('es-VE')}
            </p>
            <p className="text-[10.5px] font-semibold text-muted-foreground">
              Últimos {days} días
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-background-elevated p-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span>Buscadores únicos</span>
              <Users className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-1 font-display text-2xl font-extrabold text-foreground">
              {loadingSearch ? '—' : (searchKpis?.unique_searchers ?? 0).toLocaleString('es-VE')}
            </p>
            <p className="text-[10.5px] font-semibold text-muted-foreground">
              Dispositivos activos
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-background-elevated p-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span>Sin resultados</span>
              <AlertCircle className="h-4 w-4 text-accent-flash" />
            </div>
            <p className="mt-1 font-display text-2xl font-extrabold text-accent-flash">
              {loadingSearch
                ? '—'
                : `${(searchKpis?.zero_result_searches ?? 0).toLocaleString('es-VE')} (${searchKpis?.zero_result_rate ?? 0}%)`}
            </p>
            <p className="text-[10.5px] font-semibold text-muted-foreground">
              Demanda insatisfecha
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-background-elevated p-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span>Promedio resultados</span>
              <TrendingUp className="h-4 w-4 text-success" />
            </div>
            <p className="mt-1 font-display text-2xl font-extrabold text-foreground">
              {loadingSearch ? '—' : searchKpis?.avg_results_per_search ?? 0}
            </p>
            <p className="text-[10.5px] font-semibold text-muted-foreground">
              Locales + ofertas / búsqueda
            </p>
          </div>
        </div>

        {/* KPIs de interacción */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-card px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-muted-foreground">
              <BarChart3 className="h-3.5 w-3.5 text-primary" />
              Eventos totales
            </span>
            <strong className="font-mono font-extrabold text-foreground">
              {loadingSummary ? '—' : (userSummary?.total_events ?? 0).toLocaleString('es-VE')}
            </strong>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-card px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-muted-foreground">
              <Heart className="h-3.5 w-3.5 text-accent-flash" />
              Favoritos sitio
            </span>
            <strong className="font-mono font-extrabold text-foreground">
              {loadingSummary ? '—' : (userSummary?.site_favorites ?? 0).toLocaleString('es-VE')}
            </strong>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-card px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-muted-foreground">
              <Share2 className="h-3.5 w-3.5 text-success" />
              Compartidos
            </span>
            <strong className="font-mono font-extrabold text-foreground">
              {loadingSummary ? '—' : (userSummary?.site_shares ?? 0).toLocaleString('es-VE')}
            </strong>
          </div>
        </div>
      </section>

      {/* Top búsquedas + Demanda insatisfecha */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="urban-card space-y-3 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-foreground">
              Top búsquedas de usuarios
            </h3>
            <Badge variant="verified">{searchKpis?.top_queries.length ?? 0} términos</Badge>
          </div>

          {!searchKpis?.top_queries.length ? (
            <p className="py-6 text-center text-xs font-semibold text-muted-foreground">
              Aún no hay búsquedas registradas en este período.
            </p>
          ) : (
            <div className="space-y-1.5">
              {searchKpis.top_queries.map((row, idx) => (
                <div
                  key={row.query}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-card px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-[10px] font-extrabold text-foreground">
                      {idx + 1}
                    </span>
                    <span className="truncate font-extrabold text-foreground">“{row.query}”</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-[11px] font-bold text-muted-foreground">
                    <span>{row.unique_devices} u.</span>
                    <span>~{row.avg_results} res.</span>
                    <span className="rounded-full bg-orange-tint px-2 py-0.5 font-mono font-extrabold text-primary">
                      {row.searches_count}×
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="urban-card space-y-3 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-foreground">
              Oportunidades (0 resultados)
            </h3>
            <Badge variant="closed">
              {searchKpis?.zero_result_queries.length ?? 0} sin oferta
            </Badge>
          </div>

          {!searchKpis?.zero_result_queries.length ? (
            <p className="py-6 text-center text-xs font-semibold text-muted-foreground">
              Excelente: todas las búsquedas recientes devolvieron al menos 1 resultado.
            </p>
          ) : (
            <div className="space-y-1.5">
              {searchKpis.zero_result_queries.map((row) => (
                <div
                  key={`zero-${row.query}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-accent-flash/30 bg-red-tint/40 px-3 py-2 text-xs"
                >
                  <span className="truncate font-extrabold text-foreground">“{row.query}”</span>
                  <span className="shrink-0 rounded-full bg-card px-2 py-0.5 font-mono text-[11px] font-extrabold text-accent-flash">
                    {row.searches_count} búsquedas fallidas
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Filtros más usados */}
          <div className="border-t border-border-subtle pt-3">
            <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-extrabold text-foreground">
              <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
              Filtros más usados
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(userSummary?.top_filters ?? []).slice(0, 10).map((f) => (
                <span
                  key={`${f.filter_key}:${f.filter_value}`}
                  className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-card px-2.5 py-1 text-[11px] font-bold text-foreground"
                >
                  {f.filter_key}: <span className="text-primary">{f.filter_value}</span>
                  <strong className="font-mono text-muted-foreground">({f.uses_count})</strong>
                </span>
              ))}
              {(!userSummary?.top_filters || userSummary.top_filters.length === 0) && (
                <span className="text-[11px] text-muted-foreground">Sin datos de filtros aún.</span>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
