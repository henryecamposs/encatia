// Fecha y hora: 2026-12-26 12:45:00-04:00 (America/Caracas)
import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  MapPin,
  RefreshCw,
  Square,
  Star,
} from 'lucide-react';
import { getSectorShortLabel } from '@/domain/constants';
import { formatCaracasShortDate } from '@/domain/time-caracas';
import type { Business, ZoneConfig } from '@/domain/types';
import { getSupabaseClient } from '@/data/supabase-client';
import {
  useGeoBlocks,
  useGeoSectors,
  useGoogleSyncLogs,
  useSyncGoogleBusinessMutation,
} from '@/data/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface GoogleSyncPanelProps {
  businesses: Business[];
  zones: ZoneConfig[];
  onNotify: (msg: string) => void;
}

type SyncFilterMode = 'all' | 'never_synced' | 'missing_comments' | 'with_errors';

export function GoogleSyncPanel({
  businesses,
  zones,
  onNotify,
}: GoogleSyncPanelProps) {
  const [zoneFilter, setZoneFilter] = useState<string>('zone-catia');
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [blockFilter, setBlockFilter] = useState<string>('all');
  const [syncModeFilter, setSyncModeFilter] = useState<SyncFilterMode>('all');
  const [syncStructure, setSyncStructure] = useState<boolean>(false);
  const [fetchAllReviews, setFetchAllReviews] = useState<boolean>(true);
  const [subView, setSubView] = useState<'businesses' | 'logs'>('businesses');
  const [bizPage, setBizPage] = useState(1);
  const [logsPage, setLogsPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [singleSyncingId, setSingleSyncingId] = useState<string | null>(null);
  const [batchState, setBatchState] = useState<{
    running: boolean;
    done: number;
    total: number;
    ok: number;
    errors: number;
    currentName: string;
    scopeLabel: string;
  } | null>(null);
  const cancelRef = useRef(false);

  const { data: sectors = [] } = useGeoSectors(zoneFilter !== 'all' ? zoneFilter : undefined);
  const { data: blocks = [] } = useGeoBlocks(
    sectorFilter !== 'all' ? sectorFilter : undefined,
    zoneFilter !== 'all' ? zoneFilter : undefined,
  );
  const { data: syncLogs = [], refetch: refetchLogs } = useGoogleSyncLogs({
    zoneId: zoneFilter,
    sectorId: sectorFilter,
    limit: 150,
  });
  const syncMutation = useSyncGoogleBusinessMutation();

  const latestLogByBiz = useMemo(() => {
    const map = new Map<string, (typeof syncLogs)[number]>();
    for (const log of syncLogs) {
      if (!map.has(log.business_id)) {
        map.set(log.business_id, log);
      }
    }
    return map;
  }, [syncLogs]);

  const blockLabelById = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of blocks) map.set(b.id, `${b.code} · ${b.label}`);
    return map;
  }, [blocks]);

  const zoneScoped = useMemo(() => {
    return businesses.filter((b) => {
      if (zoneFilter !== 'all' && (b.zone_id ?? 'zone-catia') !== zoneFilter) return false;
      if (sectorFilter !== 'all') {
        const matchedSector = sectors.find((s) => s.id === sectorFilter || s.slug === sectorFilter);
        const matchesId = b.sector_id === sectorFilter;
        const matchesSlug = matchedSector
          ? b.sector === matchedSector.slug || b.sector_id === matchedSector.id
          : b.sector === sectorFilter;
        if (!matchesId && !matchesSlug) return false;
      }
      if (blockFilter !== 'all' && b.block_id !== blockFilter) return false;
      return true;
    });
  }, [businesses, zoneFilter, sectorFilter, blockFilter, sectors]);

  const filteredBusinesses = useMemo(() => {
    return zoneScoped.filter((b) => {
      const lastSynced = b.metadata?.reviews_summary?.last_synced_at;
      const latestLog = latestLogByBiz.get(b.id);
      if (syncModeFilter === 'never_synced') return !lastSynced;
      if (syncModeFilter === 'missing_comments') {
        return !b.google_reviews || b.google_reviews.length === 0;
      }
      if (syncModeFilter === 'with_errors') return latestLog?.status === 'error';
      return true;
    });
  }, [zoneScoped, syncModeFilter, latestLogByBiz]);

  const totalBizPages = Math.max(1, Math.ceil(filteredBusinesses.length / pageSize));
  const safeBizPage = Math.min(bizPage, totalBizPages);
  const pagedBusinesses = useMemo(() => {
    const start = (safeBizPage - 1) * pageSize;
    return filteredBusinesses.slice(start, start + pageSize);
  }, [filteredBusinesses, safeBizPage, pageSize]);

  const totalLogsPages = Math.max(1, Math.ceil(syncLogs.length / pageSize));
  const safeLogsPage = Math.min(logsPage, totalLogsPages);
  const pagedLogs = useMemo(() => {
    const start = (safeLogsPage - 1) * pageSize;
    return syncLogs.slice(start, start + pageSize);
  }, [syncLogs, safeLogsPage, pageSize]);

  const stats = useMemo(() => {
    let synced = 0;
    let withComments = 0;
    let withErrors = 0;
    for (const b of zoneScoped) {
      if (b.metadata?.reviews_summary?.last_synced_at) synced += 1;
      if (b.google_reviews && b.google_reviews.length > 0) withComments += 1;
      if (latestLogByBiz.get(b.id)?.status === 'error') withErrors += 1;
    }
    return {
      total: zoneScoped.length,
      synced,
      withComments,
      withErrors,
    };
  }, [zoneScoped, latestLogByBiz]);

  const getAdminToken = async (): Promise<string | undefined> => {
    const supa = getSupabaseClient();
    if (!supa) return undefined;
    const { data } = await supa.auth.getSession();
    const session = data.session;
    const isExpiring =
      !session?.access_token ||
      (typeof session.expires_at === 'number' && session.expires_at * 1000 < Date.now() + 60_000);
    if (isExpiring) {
      const { data: refreshed } = await supa.auth.refreshSession();
      return refreshed.session?.access_token;
    }
    return session.access_token;
  };

  const handleSyncSingle = async (biz: Business) => {
    if (singleSyncingId || batchState?.running) return;
    setSingleSyncingId(biz.id);
    try {
      const token = await getAdminToken();
      const res = await syncMutation.mutateAsync({
        businessId: biz.id,
        slug: biz.slug,
        payload: {
          force: true,
          sync_mode: blockFilter !== 'all' ? 'block' : sectorFilter !== 'all' ? 'sector' : 'single',
          sync_structure: syncStructure,
          fetch_all_reviews: fetchAllReviews,
          admin_access_token: token,
        },
      });
      onNotify(
        `Sincronizado ${biz.name}: ${res.rating ? `${res.rating.toFixed(1)} ★ · ` : ''}${res.reviews_count} opiniones (${res.google_reviews_saved} guardadas, ${res.photos_added} fotos nuevas).`,
      );
      void refetchLogs();
    } catch (err) {
      onNotify(
        `Error sincronizando ${biz.name}: ${err instanceof Error ? err.message : 'Error desconocido'}`,
      );
      void refetchLogs();
    } finally {
      setSingleSyncingId(null);
    }
  };

  const handleSyncBatch = async () => {
    if (filteredBusinesses.length === 0 || batchState?.running) return;
    cancelRef.current = false;
    const token = await getAdminToken();
    const syncMode = blockFilter !== 'all' ? 'block' : 'sector';
    const selectedSectorObj = sectors.find((s) => s.id === sectorFilter || s.slug === sectorFilter);
    const scopeLabel =
      blockFilter !== 'all'
        ? blockLabelById.get(blockFilter) || 'Cuadra'
        : selectedSectorObj?.name ||
          zones.find((z) => z.id === zoneFilter)?.short_name ||
          'Zona';

    const queue = [...filteredBusinesses].sort((a, b) => {
      const aMiss = !a.google_reviews || a.google_reviews.length === 0 ? 0 : 1;
      const bMiss = !b.google_reviews || b.google_reviews.length === 0 ? 0 : 1;
      if (aMiss !== bMiss) return aMiss - bMiss;
      return (b.baseline_reviews_count ?? 0) - (a.baseline_reviews_count ?? 0);
    });

    let done = 0;
    let ok = 0;
    let errors = 0;
    setBatchState({
      running: true,
      done: 0,
      total: queue.length,
      ok: 0,
      errors: 0,
      currentName: queue[0]?.name ?? '',
      scopeLabel,
    });

    for (const biz of queue) {
      if (cancelRef.current) break;
      setBatchState({
        running: true,
        done,
        total: queue.length,
        ok,
        errors,
        currentName: biz.name,
        scopeLabel,
      });
      try {
        await syncMutation.mutateAsync({
          businessId: biz.id,
          slug: biz.slug,
          payload: {
            force: true,
            sync_mode: syncMode,
            sync_structure: syncStructure,
            fetch_all_reviews: fetchAllReviews,
            admin_access_token: token,
          },
        });
        ok += 1;
      } catch {
        errors += 1;
      }
      done += 1;
      setBatchState({
        running: true,
        done,
        total: queue.length,
        ok,
        errors,
        currentName: biz.name,
        scopeLabel,
      });
    }

    const cancelled = cancelRef.current;
    setBatchState(null);
    void refetchLogs();
    onNotify(
      cancelled
        ? `Sincronización detenida (${scopeLabel}): ${ok} OK, ${errors} errores (${done}/${queue.length}).`
        : `Sincronización completada (${scopeLabel}): ${ok} OK, ${errors} errores.`,
    );
  };

  return (
    <div className="space-y-4">
      <div className="hard-card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="enc-display text-xl font-extrabold text-foreground">
              Sincronización Google Business por Sector y Cuadra
            </h2>
            <p className="text-xs text-muted-foreground">
              Actualiza reseñas completas, fotos HD, calificación y estructura de comercios por sector o cuadra, con registro de errores y última fecha.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={subView === 'businesses' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setSubView('businesses')}
            >
              Comercios ({filteredBusinesses.length})
            </Button>
            <Button
              type="button"
              variant={subView === 'logs' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setSubView('logs')}
            >
              <History className="h-3.5 w-3.5" />
              Registro ({syncLogs.length})
            </Button>
          </div>
        </div>

        {/* Métricas rápidas */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-border-subtle bg-background-elevated p-2.5">
            <span className="block text-[10px] font-bold text-muted-foreground">Comercios en filtro</span>
            <strong className="font-display text-xl font-extrabold text-foreground">{stats.total}</strong>
          </div>
          <div className="rounded-xl border border-border-subtle bg-background-elevated p-2.5">
            <span className="block text-[10px] font-bold text-muted-foreground">Sincronizados</span>
            <strong className="font-display text-xl font-extrabold text-success">{stats.synced}</strong>
          </div>
          <div className="rounded-xl border border-border-subtle bg-background-elevated p-2.5">
            <span className="block text-[10px] font-bold text-muted-foreground">Con reseñas guardadas</span>
            <strong className="font-display text-xl font-extrabold text-primary">{stats.withComments}</strong>
          </div>
          <div className="rounded-xl border border-border-subtle bg-background-elevated p-2.5">
            <span className="block text-[10px] font-bold text-muted-foreground">Con errores recientes</span>
            <strong className="font-display text-xl font-extrabold text-accent-flash">{stats.withErrors}</strong>
          </div>
        </div>

        {/* Filtros de Zona -> Sector -> Cuadra */}
        <div className="grid gap-2 sm:grid-cols-4">
          <select
            value={zoneFilter}
            onChange={(e) => {
              setZoneFilter(e.target.value);
              setSectorFilter('all');
              setBlockFilter('all');
              setBizPage(1);
              setLogsPage(1);
            }}
            className="h-9 rounded-lg border border-border bg-card px-2.5 text-xs font-bold text-foreground"
          >
            <option value="all">Todas las zonas</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.short_name}
              </option>
            ))}
          </select>

          <select
            value={sectorFilter}
            onChange={(e) => {
              setSectorFilter(e.target.value);
              setBlockFilter('all');
              setBizPage(1);
              setLogsPage(1);
            }}
            className="h-9 rounded-lg border border-border bg-card px-2.5 text-xs font-bold text-foreground"
          >
            <option value="all">Todos los sectores</option>
            {sectors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={blockFilter}
            onChange={(e) => {
              setBlockFilter(e.target.value);
              setBizPage(1);
            }}
            className="h-9 rounded-lg border border-border bg-card px-2.5 text-xs font-bold text-foreground"
          >
            <option value="all">Todas las cuadras</option>
            {blocks.map((blk) => (
              <option key={blk.id} value={blk.id}>
                {blk.code} · {blk.label}
              </option>
            ))}
          </select>

          <select
            value={syncModeFilter}
            onChange={(e) => {
              setSyncModeFilter(e.target.value as SyncFilterMode);
              setBizPage(1);
            }}
            className="h-9 rounded-lg border border-border bg-card px-2.5 text-xs font-bold text-foreground"
          >
            <option value="all">Todos los estados</option>
            <option value="never_synced">Sin sincronizar aún</option>
            <option value="missing_comments">Sin comentarios guardados</option>
            <option value="with_errors">Solo con errores</option>
          </select>
        </div>

        {/* Opciones y botón maestro */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-foreground">
              <input
                type="checkbox"
                checked={fetchAllReviews}
                onChange={(e) => setFetchAllReviews(e.target.checked)}
                className="h-3.5 w-3.5 accent-primary"
              />
              Extraer todas las reseñas (Playwright hasta 150)
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-foreground">
              <input
                type="checkbox"
                checked={syncStructure}
                onChange={(e) => setSyncStructure(e.target.checked)}
                className="h-3.5 w-3.5 accent-primary"
              />
              Actualizar dirección, coordenadas y estructura
            </label>
          </div>

          <div className="flex items-center gap-2">
            {batchState?.running && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  cancelRef.current = true;
                }}
              >
                <Square className="h-3.5 w-3.5 text-accent-flash" />
                Detener
              </Button>
            )}
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={filteredBusinesses.length === 0 || Boolean(batchState?.running)}
              onClick={() => void handleSyncBatch()}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${batchState?.running ? 'animate-spin' : ''}`} />
              {batchState?.running
                ? `Sincronizando ${batchState.done}/${batchState.total}...`
                : blockFilter !== 'all'
                  ? `Sincronizar Cuadra (${filteredBusinesses.length})`
                  : sectorFilter !== 'all'
                    ? `Sincronizar Sector (${filteredBusinesses.length})`
                    : `Sincronizar Filtrados (${filteredBusinesses.length})`}
            </Button>
          </div>
        </div>

        {batchState?.running && (
          <div className="space-y-1.5 rounded-xl border border-primary/30 bg-brand-soft/40 p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-foreground">
                [{batchState.scopeLabel}] Procesando: <strong>{batchState.currentName}</strong>
              </span>
              <span className="font-mono font-bold text-muted-foreground">
                {batchState.ok} OK · {batchState.errors} errores · {batchState.done}/{batchState.total}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{
                  width: `${Math.round((batchState.done / Math.max(1, batchState.total)) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {subView === 'businesses' ? (
        <div className="hard-card overflow-hidden">
          <div className="max-h-[540px] divide-y divide-border-subtle overflow-y-auto">
            {filteredBusinesses.length === 0 ? (
              <p className="p-6 text-center text-xs font-semibold text-muted-foreground">
                No hay comercios en este filtro.
              </p>
            ) : (
              pagedBusinesses.map((biz) => {
                const lastSyncedAt = biz.metadata?.reviews_summary?.last_synced_at;
                const latestLog = latestLogByBiz.get(biz.id);
                const photosCount =
                  (biz.cover_image_url ? 1 : 0) + (biz.gallery_urls?.length ?? 0);
                const reviewsSaved = biz.google_reviews?.length ?? 0;

                return (
                  <div
                    key={biz.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 text-xs hover:bg-muted/30"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={`/comercio/${biz.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-extrabold text-foreground hover:text-primary hover:underline"
                        >
                          {biz.name}
                        </a>
                        <Badge variant="muted">{getSectorShortLabel(biz.sector)}</Badge>
                        {biz.block_id && blockLabelById.get(biz.block_id) && (
                          <Badge variant="muted">{blockLabelById.get(biz.block_id)}</Badge>
                        )}
                        {latestLog?.status === 'error' && (
                          <Badge variant="flash">
                            <AlertCircle className="mr-1 inline h-3 w-3" />
                            Error
                          </Badge>
                        )}
                        {latestLog?.status === 'ok' && (
                          <Badge variant="open">
                            <CheckCircle2 className="mr-1 inline h-3 w-3" />
                            OK
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3 w-3 fill-warning text-warning" />
                          {biz.baseline_rating ? biz.baseline_rating.toFixed(1) : '—'} (
                          {biz.baseline_reviews_count ?? 0} en Google · {reviewsSaved} guardadas)
                        </span>
                        <span>· {photosCount} fotos</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {lastSyncedAt
                            ? `Última sync: ${formatCaracasShortDate(lastSyncedAt)}`
                            : 'Sin sincronizar'}
                        </span>
                        {biz.landmark_reference && (
                          <span className="inline-flex max-w-xs items-center gap-1 truncate">
                            <MapPin className="h-3 w-3 shrink-0" />
                            {biz.landmark_reference}
                          </span>
                        )}
                      </div>

                      {latestLog?.status === 'error' && latestLog.error_message && (
                        <p className="text-[11px] font-semibold text-accent-flash">
                          Último error: {latestLog.error_message}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <a
                        href={`/comercio/${biz.slug}?tab=opiniones`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-[11px] font-bold text-foreground hover:bg-muted"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Vitrina
                      </a>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={Boolean(singleSyncingId) || Boolean(batchState?.running)}
                        onClick={() => void handleSyncSingle(biz)}
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 text-primary ${
                            singleSyncingId === biz.id ? 'animate-spin' : ''
                          }`}
                        />
                        {singleSyncingId === biz.id ? 'Sincronizando...' : 'Sincronizar'}
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          {filteredBusinesses.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-muted/30 px-3 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                <span>
                  Mostrando {(safeBizPage - 1) * pageSize + 1}–
                  {Math.min(safeBizPage * pageSize, filteredBusinesses.length)} de{' '}
                  {filteredBusinesses.length} · Página {safeBizPage} de {totalBizPages}
                </span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setBizPage(1);
                    setLogsPage(1);
                  }}
                  aria-label="Elementos por página"
                  className="h-7 rounded-md border border-border bg-card px-1.5 text-[11px] font-bold text-foreground"
                >
                  <option value={10}>10 / pág</option>
                  <option value={20}>20 / pág</option>
                  <option value={50}>50 / pág</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safeBizPage <= 1}
                  onClick={() => setBizPage((p) => Math.max(1, p - 1))}
                >
                  Anterior
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safeBizPage >= totalBizPages}
                  onClick={() => setBizPage((p) => Math.min(totalBizPages, p + 1))}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="hard-card overflow-hidden">
          <div className="max-h-[540px] divide-y divide-border-subtle overflow-y-auto">
            {syncLogs.length === 0 ? (
              <p className="p-6 text-center text-xs font-semibold text-muted-foreground">
                Aún no hay registros de sincronización en este filtro.
              </p>
            ) : (
              pagedLogs.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={log.status === 'ok' ? 'open' : 'flash'}>
                        {log.status === 'ok' ? 'OK' : 'ERROR'}
                      </Badge>
                      <strong className="text-foreground">{log.business_name}</strong>
                      {log.sector_label && <Badge variant="muted">{log.sector_label}</Badge>}
                      <Badge variant="muted">{log.sync_mode}</Badge>
                    </div>
                    {log.status === 'ok' ? (
                      <p className="text-[11px] text-muted-foreground">
                        {log.rating ? `${Number(log.rating).toFixed(1)} ★ · ` : ''}
                        {log.reviews_count} opiniones ({log.google_reviews_saved} guardadas,{' '}
                        {log.google_reviews_new} nuevas, {log.photos_added} fotos nuevas
                        {log.structure_updated ? ', estructura actualizada' : ''})
                      </p>
                    ) : (
                      <p className="text-[11px] font-semibold text-accent-flash">
                        {log.error_message || 'Error en sincronización'}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground">
                    {formatCaracasShortDate(log.synced_at)}
                  </span>
                </div>
              ))
            )}
          </div>
          {syncLogs.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-muted/30 px-3 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                <span>
                  Mostrando {(safeLogsPage - 1) * pageSize + 1}–
                  {Math.min(safeLogsPage * pageSize, syncLogs.length)} de {syncLogs.length} · Página{' '}
                  {safeLogsPage} de {totalLogsPages}
                </span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setBizPage(1);
                    setLogsPage(1);
                  }}
                  aria-label="Elementos por página"
                  className="h-7 rounded-md border border-border bg-card px-1.5 text-[11px] font-bold text-foreground"
                >
                  <option value={10}>10 / pág</option>
                  <option value={20}>20 / pág</option>
                  <option value={50}>50 / pág</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safeLogsPage <= 1}
                  onClick={() => setLogsPage((p) => Math.max(1, p - 1))}
                >
                  Anterior
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safeLogsPage >= totalLogsPages}
                  onClick={() => setLogsPage((p) => Math.min(totalLogsPages, p + 1))}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
