// Fecha y hora: 2026-12-02 09:50:00-04:00 (America/Caracas)
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileText,
  Globe,
  MapPin,
  Rocket,
  Search,
  Share2,
  Sparkles,
} from 'lucide-react';
import {
  BUSINESS_CATEGORIES,
  GEO_ANCHOR_TYPE_LABELS,
} from '@/domain/constants';
import {
  buildBusinessIndexNowUrls,
  buildGoogleBusinessBulkCsv,
  buildNationalGbpKit,
  buildSocialShareKit,
  CANONICAL_ROOT_DOMAIN,
  extractActiveTagSummaries,
  triggerIndexNowPing,
} from '@/domain/seo';
import type {
  Business,
  GeoAnchorType,
  PreloadGeoLibraryResult,
  PreloadGeoLibrarySelection,
} from '@/domain/types';
import {
  filterGeoAnchorsMultilevel,
  mergeGeoLibraryWithLiveDb,
  selectGeoLibrarySlice,
} from '@/data/venezuela-geo-library';
import {
  useGeoAnchors,
  useGeoSectors,
  useGeoStates,
  usePreloadGeoLibraryMutation,
  useVenezuelaGeoLibrary,
  useZones,
} from '@/data/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface SeoAndGbpPanelProps {
  businesses: Business[];
  onNotify: (msg: string) => void;
}

export function SeoAndGbpPanel({ businesses, onNotify }: SeoAndGbpPanelProps) {
  const { data: baseLib, isLoading: loadingLib } = useVenezuelaGeoLibrary(true);
  const { data: liveStates } = useGeoStates();
  const { data: zones = [] } = useZones();
  const { data: liveSectors } = useGeoSectors();
  const { data: liveAnchors } = useGeoAnchors();
  const preloadMutation = usePreloadGeoLibraryMutation();
  const [pushingIndexNow, setPushingIndexNow] = useState(false);

  const lib = useMemo(() => {
    if (!baseLib) return null;
    return mergeGeoLibraryWithLiveDb(baseLib, {
      states: liveStates,
      zones,
      sectors: liveSectors,
      anchors: liveAnchors,
    });
  }, [baseLib, liveStates, zones, liveSectors, liveAnchors]);

  const activeBusinesses = useMemo(
    () => businesses.filter((b) => b.status === 'active'),
    [businesses],
  );
  const activeTags = useMemo(
    () => extractActiveTagSummaries(activeBusinesses),
    [activeBusinesses],
  );

  const handlePushIndexNow = async () => {
    setPushingIndexNow(true);
    try {
      const urls = new Set<string>([
        `${CANONICAL_ROOT_DOMAIN}/`,
        `${CANONICAL_ROOT_DOMAIN}/explorar`,
        `${CANONICAL_ROOT_DOMAIN}/publicar`,
        `${CANONICAL_ROOT_DOMAIN}/sitemap.xml`,
        `${CANONICAL_ROOT_DOMAIN}/sitemap-live.xml`,
        `${CANONICAL_ROOT_DOMAIN}/llms.txt`,
      ]);
      for (const cat of BUSINESS_CATEGORIES) {
        urls.add(`${CANONICAL_ROOT_DOMAIN}/categoria/${cat.value}`);
      }
      for (const biz of activeBusinesses.slice(0, 50)) {
        for (const u of buildBusinessIndexNowUrls(biz)) {
          urls.add(u);
        }
      }
      for (const z of zones.slice(0, 20)) {
        urls.add(`${CANONICAL_ROOT_DOMAIN}/zona/${encodeURIComponent(z.slug)}`);
      }
      for (const anc of (liveAnchors ?? []).slice(0, 20)) {
        if (anc.slug) {
          urls.add(`${CANONICAL_ROOT_DOMAIN}/referencia/${encodeURIComponent(anc.slug)}`);
        }
      }
      const ok = await triggerIndexNowPing(Array.from(urls));
      onNotify(
        ok
          ? `Indexación impulsada: ${Math.min(urls.size, 100)} URLs notificadas en vivo a IndexNow y cachés Edge.`
          : 'Solicitud de indexación enviada (verifica ejecución sobre el dominio productivo esmasbarato.com).',
      );
    } finally {
      setPushingIndexNow(false);
    }
  };

  // Estado del Precargador 1-Clic
  const [scope, setScope] = useState<PreloadGeoLibrarySelection['scope']>('all_venezuela');
  const [selectedStateId, setSelectedStateId] = useState<string>('state-distrito-capital');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('zone-catia');
  const [includeBlocks, setIncludeBlocks] = useState(true);
  const [includeAnchors, setIncludeAnchors] = useState(true);
  const [lastPreloadResult, setLastPreloadResult] = useState<PreloadGeoLibraryResult | null>(null);

  // Estado del Explorador Multinivel de Puntos de Referencia
  const [refStateId, setRefStateId] = useState<string>('all');
  const [refZoneId, setRefZoneId] = useState<string>('all');
  const [refSectorId, setRefSectorId] = useState<string>('all');
  const [refBlockId, setRefBlockId] = useState<string>('all');
  const [refType, setRefType] = useState<GeoAnchorType | 'all'>('all');
  const [refQuery, setRefQuery] = useState<string>('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const gbpKit = useMemo(() => buildNationalGbpKit(), []);
  const verifiedBusinesses = useMemo(
    () => businesses.filter((b) => b.is_verified && b.status === 'active'),
    [businesses],
  );

  const previewCounts = useMemo(() => {
    if (!lib) return { states: 0, zones: 0, sectors: 0, blocks: 0, anchors: 0 };
    const slice = selectGeoLibrarySlice(lib, {
      scope,
      state_id: selectedStateId,
      zone_id: selectedZoneId,
      include_blocks: includeBlocks,
      include_anchors: includeAnchors,
    });
    return {
      states: slice.states.length,
      zones: slice.zones.length,
      sectors: slice.sectors.length,
      blocks: slice.blocks.length,
      anchors: slice.anchors.length,
    };
  }, [lib, scope, selectedStateId, selectedZoneId, includeBlocks, includeAnchors]);

  const filteredLibraryAnchors = useMemo(() => {
    if (!lib) return [];
    return filterGeoAnchorsMultilevel(
      lib.anchors,
      {
        stateId: refStateId,
        zoneId: refZoneId,
        sectorId: refSectorId,
        blockId: refBlockId,
        anchorType: refType,
        query: refQuery,
      },
      lib.zones,
    );
  }, [lib, refStateId, refZoneId, refSectorId, refBlockId, refType, refQuery]);

  const copyText = async (key: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      onNotify(`${label} copiado al portapapeles.`);
      window.setTimeout(() => setCopiedField(null), 2200);
    } catch {
      onNotify(`No se pudo copiar automáticamente ${label}.`);
    }
  };

  const handleRunPreload = async () => {
    try {
      const res = await preloadMutation.mutateAsync({
        scope,
        state_id: scope === 'state' ? selectedStateId : undefined,
        zone_id: scope === 'zone' ? selectedZoneId : undefined,
        include_blocks: includeBlocks,
        include_anchors: includeAnchors,
      });
      setLastPreloadResult(res);
      onNotify(
        `Biblioteca precargada: ${res.states_upserted} estados, ${res.zones_upserted} zonas, ${res.sectors_upserted} sectores, ${res.blocks_upserted} cuadras y ${res.anchors_upserted} referencias.`,
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Error al precargar la biblioteca geográfica.',
      );
    }
  };

  const handleDownloadGbpCsv = (includeVerifiedAllies: boolean) => {
    const csv = buildGoogleBusinessBulkCsv(
      includeVerifiedAllies ? verifiedBusinesses : [],
      zones,
      true,
    );
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = includeVerifiedAllies
      ? 'esmasbarato_google_business_nacional_y_aliados.csv'
      : 'esmasbarato_google_business_ficha_nacional.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onNotify('Plantilla CSV de Google Business Profile descargada.');
  };

  const socialHubKit = useMemo(
    () =>
      buildSocialShareKit({
        url: CANONICAL_ROOT_DOMAIN,
        title: 'esmasbarato.com · Comercios, Talleres y Ofertas Hoy en Venezuela',
        summary:
          'Encuentra comercios verificados, ofertas calientes, Cashea y Pago Móvil en Caracas (enCaracas, enCatia), La Guaira, Miranda y los 24 estados.',
        campaign: 'lanzamiento_nacional_ve',
      }),
    [],
  );

  const refAvailableZones = useMemo(() => {
    if (!lib) return [];
    return refStateId === 'all' ? lib.zones : lib.zones.filter((z) => z.state_id === refStateId);
  }, [lib, refStateId]);

  const refAvailableSectors = useMemo(() => {
    if (!lib) return [];
    return refZoneId === 'all' ? lib.sectors : lib.sectors.filter((s) => s.zone_id === refZoneId);
  }, [lib, refZoneId]);

  const refAvailableBlocks = useMemo(() => {
    if (!lib) return [];
    if (refSectorId !== 'all') return lib.blocks.filter((b) => b.sector_id === refSectorId);
    if (refZoneId !== 'all') return lib.blocks.filter((b) => b.zone_id === refZoneId);
    return [];
  }, [lib, refZoneId, refSectorId]);

  return (
    <div className="space-y-6">
      {/* BLOQUE 0: Motor de Indexación Dinámica Automática (Sitemaps, llms.txt, Categorías, Tags e IndexNow) */}
      <section className="urban-card space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="verified">
                <Sparkles className="mr-1 h-3 w-3" />
                Indexación Automática Activa
              </Badge>
              <Badge variant="muted">Google Search Console + IndexNow + AI-SEO</Badge>
            </div>
            <h2 className="mt-1 font-display text-2xl font-black text-foreground uppercase">
              Estado en Vivo de Sitemaps, Categorías, #Tags y llms.txt
            </h2>
            <p className="text-xs text-muted-foreground">
              Todo negocio nuevo, zona, punto de referencia, categoría o #tag se publica automáticamente en
              el Sitemap en vivo, en el pre-renderizado Edge y en llms.txt sin necesidad de recompilar.
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            disabled={pushingIndexNow}
            onClick={() => void handlePushIndexNow()}
          >
            <Rocket className="h-4 w-4" />
            {pushingIndexNow ? 'Notificando motores...' : 'Impulsar Indexación Ahora'}
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <div className="rounded-xl border border-border-subtle bg-background px-3 py-2.5">
            <p className="font-mono text-lg font-extrabold text-primary">{activeBusinesses.length}</p>
            <p className="text-[11px] font-semibold text-muted-foreground">Comercios Indexables</p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-background px-3 py-2.5">
            <p className="font-mono text-lg font-extrabold text-foreground">{BUSINESS_CATEGORIES.length}</p>
            <p className="text-[11px] font-semibold text-muted-foreground">Categorías (/categoria/*)</p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-background px-3 py-2.5">
            <p className="font-mono text-lg font-extrabold text-success">{activeTags.length}</p>
            <p className="text-[11px] font-semibold text-muted-foreground">#Tags Activos (/tag/*)</p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-background px-3 py-2.5">
            <p className="font-mono text-lg font-extrabold text-foreground">{lib?.counts.zones ?? zones.length}</p>
            <p className="text-[11px] font-semibold text-muted-foreground">Zonas Vivas (/zona/*)</p>
          </div>
          <div className="col-span-2 rounded-xl border border-border-subtle bg-background px-3 py-2.5 sm:col-span-1">
            <p className="font-mono text-lg font-extrabold text-foreground">{lib?.counts.anchors ?? 0}</p>
            <p className="text-[11px] font-semibold text-muted-foreground">Referencias (/referencia/*)</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3 text-xs font-bold">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-foreground hover:border-primary hover:text-primary"
          >
            <FileText className="h-3.5 w-3.5 text-primary" />
            /sitemap.xml (Índice)
            <ExternalLink className="h-3 w-3 opacity-70" />
          </a>
          <a
            href="/sitemap-live.xml"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-foreground hover:border-primary hover:text-primary"
          >
            <FileText className="h-3.5 w-3.5 text-success" />
            /sitemap-live.xml (En vivo BD)
            <ExternalLink className="h-3 w-3 opacity-70" />
          </a>
          <a
            href="/llms.txt"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-foreground hover:border-primary hover:text-primary"
          >
            <Globe className="h-3.5 w-3.5 text-primary" />
            /llms.txt (Motores IA)
            <ExternalLink className="h-3 w-3 opacity-70" />
          </a>
          <a
            href="/llms-full.txt"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-foreground hover:border-primary hover:text-primary"
          >
            <Globe className="h-3.5 w-3.5 text-accent-flash" />
            /llms-full.txt (Catálogo IA Completo)
            <ExternalLink className="h-3 w-3 opacity-70" />
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-foreground hover:border-primary hover:text-primary"
          >
            /robots.txt
            <ExternalLink className="h-3 w-3 opacity-70" />
          </a>
        </div>
      </section>

      {/* BLOQUE 1: Precargador en 1 Clic de la Biblioteca Nacional de Venezuela (24 Estados) */}
      <section className="urban-card space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="primary">
                <Database className="mr-1 h-3 w-3" />
                Biblioteca Precargable 24 Estados
              </Badge>
              {lib && <Badge variant="verified">v{lib.version} lista</Badge>}
            </div>
            <h2 className="mt-1 font-display text-2xl font-black text-foreground uppercase">
              Precargar Estados, Zonas, Sectores, Cuadras y Referencias de Venezuela
            </h2>
            <p className="text-xs text-muted-foreground">
              Inyecta en 1 clic el catálogo nacional (profundo en Gran Caracas, La Guaira y capitales +
              cobertura completa de los 24 estados) directamente en la base activa para posicionamiento SEO y escaneo.
            </p>
          </div>

          <Link
            to="/explorar"
            className="urban-btn inline-flex items-center gap-1.5 rounded-xl bg-card px-3 py-2 text-xs font-extrabold text-primary"
          >
            <Globe className="h-3.5 w-3.5" />
            Ver Portal SEO /explorar
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-border-subtle bg-background p-4 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-extrabold text-muted-foreground uppercase">
              Alcance a precargar
            </label>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as PreloadGeoLibrarySelection['scope'])}
              className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground"
            >
              <option value="all_venezuela">Toda Venezuela (24 Estados completos)</option>
              <option value="state">Un Estado específico</option>
              <option value="zone">Una Zona específica</option>
            </select>
          </div>

          {scope === 'state' && lib && (
            <div>
              <label className="block text-[11px] font-extrabold text-muted-foreground uppercase">
                Estado objetivo
              </label>
              <select
                value={selectedStateId}
                onChange={(e) => setSelectedStateId(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground"
              >
                {lib.states.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.display_city})
                  </option>
                ))}
              </select>
            </div>
          )}

          {scope === 'zone' && lib && (
            <div>
              <label className="block text-[11px] font-extrabold text-muted-foreground uppercase">
                Zona objetivo
              </label>
              <select
                value={selectedZoneId}
                onChange={(e) => setSelectedZoneId(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground"
              >
                {lib.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} — {z.short_name} ({z.city})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col justify-center gap-2 text-xs font-bold text-foreground">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={includeBlocks}
                onChange={(e) => setIncludeBlocks(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Incluir Cuadras Populares ({previewCounts.blocks})
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={includeAnchors}
                onChange={(e) => setIncludeAnchors(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Incluir Puntos de Referencia ({previewCounts.anchors})
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2 text-xs font-bold text-muted-foreground">
            <span className="rounded-lg bg-muted px-2.5 py-1 text-foreground">
              {previewCounts.states} Estados
            </span>
            <span className="rounded-lg bg-muted px-2.5 py-1 text-foreground">
              {previewCounts.zones} Zonas
            </span>
            <span className="rounded-lg bg-muted px-2.5 py-1 text-foreground">
              {previewCounts.sectors} Sectores
            </span>
            <span className="rounded-lg bg-muted px-2.5 py-1 text-foreground">
              {previewCounts.blocks} Cuadras
            </span>
            <span className="rounded-lg bg-muted px-2.5 py-1 text-foreground">
              {previewCounts.anchors} Referencias
            </span>
          </div>

          <Button
            variant="primary"
            disabled={loadingLib || preloadMutation.isPending}
            onClick={() => void handleRunPreload()}
          >
            <Sparkles className="h-4 w-4" />
            {preloadMutation.isPending
              ? 'Precargando biblioteca...'
              : 'Precargar en Base de Datos Activa'}
          </Button>
        </div>

        {lastPreloadResult && (
          <div className="rounded-xl border border-success bg-success/10 p-3 text-xs font-bold text-foreground">
            <Check className="mr-1.5 inline h-4 w-4 text-success" />
            Precarga completada: {lastPreloadResult.states_upserted} estados,{' '}
            {lastPreloadResult.zones_upserted} zonas, {lastPreloadResult.sectors_upserted} sectores,{' '}
            {lastPreloadResult.blocks_upserted} cuadras y {lastPreloadResult.anchors_upserted}{' '}
            puntos de referencia listos.
          </div>
        )}
      </section>

      {/* BLOQUE 2: Consulta Multinivel de Puntos de Referencia (Estado / Zona / Sector / Cuadra / Tipo) */}
      <section className="urban-card space-y-4 rounded-2xl p-5">
        <div>
          <h3 className="font-display text-xl font-black text-foreground uppercase">
            <MapPin className="mr-1.5 inline h-5 w-5 text-primary" />
            Biblioteca de Puntos de Referencia Multinivel ({filteredLibraryAnchors.length})
          </h3>
          <p className="text-xs text-muted-foreground">
            Inspecciona los puntos de referencia por estado, zona, sector, cuadra o categoría urbana y
            abre su página SEO indexable.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={refQuery}
              onChange={(e) => setRefQuery(e.target.value)}
              placeholder="Buscar referencia..."
              className="h-9 w-full rounded-xl border border-border bg-background pr-2.5 pl-8 text-xs font-semibold text-foreground"
            />
          </div>

          <select
            aria-label="Estado de referencia"
            value={refStateId}
            onChange={(e) => {
              setRefStateId(e.target.value);
              setRefZoneId('all');
              setRefSectorId('all');
              setRefBlockId('all');
            }}
            className="h-9 min-w-0 truncate rounded-xl border border-border bg-background px-2 text-xs font-bold text-foreground"
          >
            <option value="all">Estado: Todos (24)</option>
            {(lib?.states ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Zona de referencia"
            value={refZoneId}
            onChange={(e) => {
              setRefZoneId(e.target.value);
              setRefSectorId('all');
              setRefBlockId('all');
            }}
            className="h-9 min-w-0 truncate rounded-xl border border-border bg-background px-2 text-xs font-bold text-foreground"
          >
            <option value="all">Zona: Todas</option>
            {refAvailableZones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.short_name} ({z.city})
              </option>
            ))}
          </select>

          <select
            aria-label="Sector de referencia"
            value={refSectorId}
            onChange={(e) => {
              setRefSectorId(e.target.value);
              setRefBlockId('all');
            }}
            className="h-9 min-w-0 truncate rounded-xl border border-border bg-background px-2 text-xs font-bold text-foreground"
          >
            <option value="all">Sector: Todos</option>
            {refAvailableSectors.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Cuadra de referencia"
            value={refBlockId}
            onChange={(e) => setRefBlockId(e.target.value)}
            className="h-9 min-w-0 truncate rounded-xl border border-border bg-background px-2 text-xs font-bold text-foreground"
          >
            <option value="all">Cuadra: Todas</option>
            {refAvailableBlocks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} · {b.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Tipo de punto de referencia"
            value={refType}
            onChange={(e) => setRefType(e.target.value as GeoAnchorType | 'all')}
            className="h-9 min-w-0 truncate rounded-xl border border-border bg-background px-2 text-xs font-bold text-foreground"
          >
            <option value="all">Tipo: Todos</option>
            {Object.entries(GEO_ANCHOR_TYPE_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredLibraryAnchors.slice(0, 36).map((anc) => {
            const z = lib?.zones.find((item) => item.id === anc.zone_id);
            return (
              <div
                key={anc.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-background px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-extrabold text-foreground">{anc.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {GEO_ANCHOR_TYPE_LABELS[anc.anchor_type]} · {z?.short_name ?? anc.zone_id}
                  </p>
                </div>
                <Link
                  to={`/referencia/${anc.slug ?? anc.id}`}
                  className="shrink-0 font-bold text-primary hover:underline"
                >
                  Ver SEO
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* BLOQUE 3: Kit Oficial de Ficha Nacional Google Business Profile ("esmasbarato.com" — Área de Servicio: Toda Venezuela) */}
      <section className="urban-card space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Badge variant="vip">Google Business Profile Oficial</Badge>
            <h3 className="mt-1 font-display text-2xl font-black text-foreground uppercase">
              Ficha Nacional Única "{gbpKit.businessName}" (Área de Servicio: Venezuela)
            </h3>
            <p className="text-xs text-muted-foreground">
              Google exige verificación del propietario en <code>business.google.com</code>. Copia cada
              campo normativo abajo o descarga el CSV oficial listo para importar.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href="https://business.google.com/create"
              target="_blank"
              rel="noopener noreferrer"
              className="urban-btn inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-extrabold text-primary-foreground"
            >
              Abrir Google Business
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Button
              variant="asphalt"
              size="sm"
              onClick={() => handleDownloadGbpCsv(false)}
            >
              <Download className="h-3.5 w-3.5" />
              CSV Ficha Nacional
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDownloadGbpCsv(true)}
            >
              <Download className="h-3.5 w-3.5" />
              CSV + {verifiedBusinesses.length} Verificados
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            { key: 'name', label: 'Nombre de la empresa', value: gbpKit.businessName },
            {
              key: 'cat',
              label: 'Categoría principal + adicionales',
              value: `${gbpKit.primaryCategory} | ${gbpKit.additionalCategories.join(', ')}`,
            },
            {
              key: 'area',
              label: 'Modo y Área de Servicio (sin dirección física visible)',
              value: gbpKit.serviceArea,
            },
            {
              key: 'web',
              label: 'Sitio web con atribución UTM',
              value: gbpKit.websiteWithUtm,
            },
            {
              key: 'pub',
              label: 'Enlace de registro / citas con UTM',
              value: gbpKit.appointmentOrPublishUrlWithUtm,
            },
            {
              key: 'phone',
              label: 'Teléfono principal y horario',
              value: `${gbpKit.phoneE164} · ${gbpKit.openingHoursGbp}`,
            },
          ].map((item) => (
            <div key={item.key} className="rounded-xl border border-border-subtle bg-background p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-muted-foreground uppercase">
                  {item.label}
                </span>
                <button
                  type="button"
                  onClick={() => void copyText(item.key, item.value, item.label)}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                >
                  {copiedField === item.key ? (
                    <Check className="h-3 w-3 text-success" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  Copiar
                </button>
              </div>
              <p className="mt-1 text-xs font-bold text-foreground">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-border-subtle bg-background p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-muted-foreground uppercase">
              Descripción SEO Oficial Google Business ({gbpKit.shortDescription750.length}/750 caracteres)
            </span>
            <button
              type="button"
              onClick={() =>
                void copyText('desc750', gbpKit.shortDescription750, 'Descripción Google Business')
              }
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-primary hover:underline"
            >
              <Copy className="h-3 w-3" />
              Copiar descripción
            </button>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-foreground">
            {gbpKit.shortDescription750}
          </p>
        </div>
      </section>

      {/* BLOQUE 4: Google Search Console, Motores de IA (llms.txt) y Difusión Social con UTM */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="urban-card space-y-3 rounded-2xl p-5">
          <h3 className="font-display text-xl font-black text-foreground uppercase">
            <Rocket className="mr-1.5 inline h-5 w-5 text-primary" />
            Google Search Console, Sitemaps y Motores de IA
          </h3>
          <p className="text-xs text-muted-foreground">
            Archivos técnicos generados automáticamente para indexación en Google, Bing, ChatGPT Search,
            Perplexity y Gemini:
          </p>
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            {[
              { href: '/sitemap.xml', label: 'sitemap.xml (Nacional)' },
              { href: '/robots.txt', label: 'robots.txt' },
              { href: '/llms.txt', label: 'llms.txt (AI-SEO)' },
              { href: '/pricing.md', label: 'pricing.md (Agentes IA)' },
              { href: '/manifest.webmanifest', label: 'PWA Manifest' },
            ].map((asset) => (
              <a
                key={asset.href}
                href={asset.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-foreground hover:border-primary hover:text-primary"
              >
                <FileText className="h-3.5 w-3.5 text-primary" />
                {asset.label}
              </a>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-3">
            <a
              href="https://search.google.com/search-console"
              target="_blank"
              rel="noopener noreferrer"
              className="urban-btn inline-flex items-center gap-1.5 rounded-xl bg-card px-3 py-1.5 text-xs font-extrabold text-foreground"
            >
              Google Search Console
              <ExternalLink className="h-3 w-3 text-primary" />
            </a>
            <a
              href={`https://search.google.com/test/rich-results?url=${encodeURIComponent(CANONICAL_ROOT_DOMAIN)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="urban-btn inline-flex items-center gap-1.5 rounded-xl bg-card px-3 py-1.5 text-xs font-extrabold text-foreground"
            >
              Probar Datos Estructurados
              <ExternalLink className="h-3 w-3 text-primary" />
            </a>
            <a
              href="https://www.bing.com/webmasters"
              target="_blank"
              rel="noopener noreferrer"
              className="urban-btn inline-flex items-center gap-1.5 rounded-xl bg-card px-3 py-1.5 text-xs font-extrabold text-foreground"
            >
              Bing Webmaster (ChatGPT)
              <ExternalLink className="h-3 w-3 text-primary" />
            </a>
          </div>
        </div>

        <div className="urban-card space-y-3 rounded-2xl p-5">
          <h3 className="font-display text-xl font-black text-foreground uppercase">
            <Share2 className="mr-1.5 inline h-5 w-5 text-success" />
            Visibilidad Inmediata en Redes Sociales (Links con UTM + OG)
          </h3>
          <p className="text-xs text-muted-foreground">
            Cada enlace incluye tarjetas Open Graph 1200x630 inyectadas en el Edge para vista previa
            instantánea en WhatsApp, Instagram, TikTok, Facebook, Telegram y X:
          </p>
          <div className="space-y-2 text-xs">
            {[
              { label: 'Link para Bio de Instagram', key: 'ig', url: socialHubKit.instagramBioLink },
              { label: 'Link para Bio de TikTok', key: 'tt', url: socialHubKit.tiktokBioLink },
              { label: 'Link para Difusión WhatsApp', key: 'wa', url: socialHubKit.whatsappDirectLink },
            ].map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-background px-3 py-2"
              >
                <div className="min-w-0">
                  <span className="block text-[10px] font-extrabold text-muted-foreground uppercase">
                    {row.label}
                  </span>
                  <span className="block truncate font-mono text-[11px] text-foreground">
                    {row.url}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText(row.key, row.url, row.label)}
                  className="shrink-0 cursor-pointer font-bold text-primary hover:underline"
                >
                  Copiar
                </button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={socialHubKit.whatsappShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="urban-btn inline-flex items-center gap-1 rounded-xl bg-success px-3 py-1.5 text-xs font-extrabold text-success-foreground"
            >
              Compartir en WhatsApp
            </a>
            <a
              href={socialHubKit.facebookShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="urban-btn inline-flex items-center gap-1 rounded-xl bg-card px-3 py-1.5 text-xs font-extrabold text-foreground"
            >
              Facebook
            </a>
            <a
              href={socialHubKit.xShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="urban-btn inline-flex items-center gap-1 rounded-xl bg-card px-3 py-1.5 text-xs font-extrabold text-foreground"
            >
              Publicar en X
            </a>
            <a
              href={socialHubKit.telegramShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="urban-btn inline-flex items-center gap-1 rounded-xl bg-card px-3 py-1.5 text-xs font-extrabold text-foreground"
            >
              Telegram
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
