// Fecha y hora: 2026-12-02 09:44:00-04:00 (America/Caracas)
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ChevronRight,
  Compass,
  Grid,
  Hash,
  Layers,
  MapPin,
  Search,
  Share2,
  Sparkles,
} from 'lucide-react';
import {
  GEO_ANCHOR_TYPE_LABELS,
  getCategoryLabel,
  SUGGESTED_BUSINESS_TAGS,
} from '@/domain/constants';
import { haversineMeters, resolveZoneRedirectUrl, stripSystemGeoCodes } from '@/domain/geo-scanner';
import { appendUtmToUrl } from '@/domain/message-templates';
import {
  buildAnchorSeo,
  buildCategorySeo,
  buildExploreVenezuelaSeo,
  buildHomeSeo,
  buildSectorSeo,
  buildTagSeo,
  extractActiveTagSummaries,
  extractCategorySummaries,
  humanizeTagSlug,
  isValidBusinessCategory,
  slugifySeoTag,
} from '@/domain/seo';
import type { BusinessCategory, GeoAnchorType } from '@/domain/types';
import {
  filterGeoAnchorsMultilevel,
  mergeGeoLibraryWithLiveDb,
} from '@/data/venezuela-geo-library';
import {
  useBusinesses,
  useGeoAnchorBySlug,
  useGeoAnchors,
  useGeoSectors,
  useGeoStates,
  useRankedOffers,
  useVenezuelaGeoLibrary,
  useZones,
} from '@/data/queries';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { useAppStore } from '@/store/useAppStore';
import { SeoHead } from '@/components/seo/SeoHead';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { BusinessCard } from './BusinessCard';
import { CompactBusinessCard } from './CompactBusinessCard';
import { OfferCard } from './OfferCard';

export function ExploreVenezuelaPage() {
  const { stateSlug, zoneSlug, sectorSlug, anchorSlug, categorySlug, tagSlug } = useParams<{
    stateSlug?: string;
    zoneSlug?: string;
    sectorSlug?: string;
    anchorSlug?: string;
    categorySlug?: string;
    tagSlug?: string;
  }>();
  const navigate = useNavigate();
  const setActiveZoneSlug = useAppStore((s) => s.setActiveZoneSlug);
  const setFilter = useAppStore((s) => s.setFilter);
  const { dispatchMessage } = useProgrammedMessenger();

  const { data: baseLib, isLoading } = useVenezuelaGeoLibrary(true);
  const { data: liveStates } = useGeoStates();
  const { data: liveZones } = useZones();
  const { data: liveSectors } = useGeoSectors();
  const { data: liveAnchors } = useGeoAnchors();
  const { data: directAnchor } = useGeoAnchorBySlug(anchorSlug);
  const { data: businesses = [] } = useBusinesses(false);
  const { data: rankedOffers = [] } = useRankedOffers();

  const lib = useMemo(() => {
    if (!baseLib) return null;
    const combinedAnchors = [
      ...(liveAnchors ?? []),
      ...(directAnchor ? [directAnchor] : []),
    ];
    return mergeGeoLibraryWithLiveDb(baseLib, {
      states: liveStates,
      zones: liveZones,
      sectors: liveSectors,
      anchors: combinedAnchors,
    });
  }, [baseLib, liveStates, liveZones, liveSectors, liveAnchors, directAnchor]);

  const categorySummaries = useMemo(() => extractCategorySummaries(businesses), [businesses]);
  const activeTagSummaries = useMemo(() => extractActiveTagSummaries(businesses), [businesses]);

  // Filtros multinivel interactivos de Puntos de Referencia
  const [filterStateId, setFilterStateId] = useState<string>('all');
  const [filterZoneId, setFilterZoneId] = useState<string>('all');
  const [filterSectorId, setFilterSectorId] = useState<string>('all');
  const [filterBlockId, setFilterBlockId] = useState<string>('all');
  const [filterAnchorType, setFilterAnchorType] = useState<GeoAnchorType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);

  const resolvedContext = useMemo(() => {
    if (!lib) return null;

    if (categorySlug && isValidBusinessCategory(categorySlug)) {
      const cat = categorySlug.toLowerCase() as BusinessCategory;
      return {
        view: 'category' as const,
        category: cat,
        tagSlug: null,
        tagLabel: null,
        state: null,
        zone: null,
        sector: null,
        block: null,
        anchor: null,
      };
    }

    if (tagSlug) {
      const normalizedSlug = slugifySeoTag(tagSlug) || 'comercio-local';
      const activeMatch = activeTagSummaries.find((t) => t.slug === normalizedSlug);
      const suggestedMatch = SUGGESTED_BUSINESS_TAGS.find(
        (t) => slugifySeoTag(t) === normalizedSlug,
      );
      const resolvedLabel =
        activeMatch?.label ?? suggestedMatch ?? humanizeTagSlug(normalizedSlug);
      return {
        view: 'tag' as const,
        category: null,
        tagSlug: normalizedSlug,
        tagLabel: resolvedLabel,
        state: null,
        zone: null,
        sector: null,
        block: null,
        anchor: null,
      };
    }

    if (anchorSlug) {
      const anchor =
        lib.anchors.find((a) => a.slug?.toLowerCase() === anchorSlug.toLowerCase()) ?? null;
      const zone = anchor ? lib.zones.find((z) => z.id === anchor.zone_id) ?? null : null;
      const state =
        (anchor?.state_id ? lib.states.find((s) => s.id === anchor.state_id) : null) ??
        (zone?.state_id ? lib.states.find((s) => s.id === zone.state_id) : null) ??
        null;
      const sector =
        (anchor?.sector_id ? lib.sectors.find((s) => s.id === anchor.sector_id) : null) ?? null;
      const block =
        (anchor?.block_id ? lib.blocks.find((b) => b.id === anchor.block_id) : null) ?? null;
      return {
        view: 'anchor' as const,
        category: null,
        tagSlug: null,
        tagLabel: null,
        state,
        zone,
        sector,
        block,
        anchor,
      };
    }

    if (zoneSlug && sectorSlug) {
      const zone = lib.zones.find((z) => z.slug.toLowerCase() === zoneSlug.toLowerCase()) ?? null;
      const state = zone?.state_id
        ? lib.states.find((s) => s.id === zone.state_id) ?? null
        : null;
      const sector = zone
        ? lib.sectors.find(
            (sec) =>
              sec.zone_id === zone.id && sec.slug.toLowerCase() === sectorSlug.toLowerCase(),
          ) ?? null
        : null;
      return {
        view: 'sector' as const,
        category: null,
        tagSlug: null,
        tagLabel: null,
        state,
        zone,
        sector,
        block: null,
        anchor: null,
      };
    }

    if (zoneSlug) {
      const zone = lib.zones.find((z) => z.slug.toLowerCase() === zoneSlug.toLowerCase()) ?? null;
      const state = zone?.state_id
        ? lib.states.find((s) => s.id === zone.state_id) ?? null
        : null;
      return {
        view: 'zone' as const,
        category: null,
        tagSlug: null,
        tagLabel: null,
        state,
        zone,
        sector: null,
        block: null,
        anchor: null,
      };
    }

    if (stateSlug) {
      const state =
        lib.states.find((s) => s.slug.toLowerCase() === stateSlug.toLowerCase()) ?? null;
      return {
        view: 'state' as const,
        category: null,
        tagSlug: null,
        tagLabel: null,
        state,
        zone: null,
        sector: null,
        block: null,
        anchor: null,
      };
    }

    return {
      view: 'national' as const,
      category: null,
      tagSlug: null,
      tagLabel: null,
      state: null,
      zone: null,
      sector: null,
      block: null,
      anchor: null,
    };
  }, [lib, stateSlug, zoneSlug, sectorSlug, anchorSlug, categorySlug, tagSlug, activeTagSummaries]);

  const matchingBusinesses = useMemo(() => {
    if (!resolvedContext || !lib) return [];
    const { view, state, zone, sector, anchor, category, tagSlug: activeTagSlug } = resolvedContext;
    if (view === 'category' && category) {
      return businesses.filter((b) => b.category === category);
    }
    if (view === 'tag' && activeTagSlug) {
      return businesses.filter((b) =>
        (b.tags ?? []).some((t) => slugifySeoTag(t) === activeTagSlug),
      );
    }
    if (view === 'anchor' && anchor) {
      return businesses.filter((b) => {
        if (b.latitude && b.longitude) {
          return haversineMeters(anchor.latitude, anchor.longitude, b.latitude, b.longitude) <= 650;
        }
        if (anchor.sector_slug && b.sector === anchor.sector_slug) return true;
        return b.zone_id === anchor.zone_id;
      });
    }
    if (view === 'sector' && zone && sector) {
      return businesses.filter(
        (b) => (b.zone_id ?? 'zone-catia') === zone.id && b.sector === sector.slug,
      );
    }
    if (view === 'zone' && zone) {
      return businesses.filter((b) => (b.zone_id ?? 'zone-catia') === zone.id);
    }
    if (view === 'state' && state) {
      const stateZoneIds = new Set(lib.zones.filter((z) => z.state_id === state.id).map((z) => z.id));
      return businesses.filter((b) => stateZoneIds.has(b.zone_id ?? 'zone-catia'));
    }
    return businesses.slice(0, 16);
  }, [resolvedContext, lib, businesses]);

  const matchingOffers = useMemo(() => {
    const bizIds = new Set(matchingBusinesses.map((b) => b.id));
    return rankedOffers.filter((o) => bizIds.has(o.business_id)).slice(0, 8);
  }, [matchingBusinesses, rankedOffers]);

  const seo = useMemo(() => {
    if (!lib || !resolvedContext) {
      return buildExploreVenezuelaSeo({ states: 24, zones: 48, sectors: 127, anchors: 399 });
    }
    if (resolvedContext.view === 'category' && resolvedContext.category) {
      return buildCategorySeo({
        category: resolvedContext.category,
        businessesCount: matchingBusinesses.length,
        offersCount: matchingOffers.length,
        topTags: extractActiveTagSummaries(matchingBusinesses),
        sampleBusinesses: matchingBusinesses,
      });
    }
    if (resolvedContext.view === 'tag' && resolvedContext.tagSlug) {
      const relatedCats = Array.from(new Set(matchingBusinesses.map((b) => b.category)));
      return buildTagSeo({
        tagSlug: resolvedContext.tagSlug,
        tagLabel: resolvedContext.tagLabel ?? undefined,
        businessesCount: matchingBusinesses.length,
        offersCount: matchingOffers.length,
        relatedCategories: relatedCats,
        sampleBusinesses: matchingBusinesses,
      });
    }
    if (resolvedContext.view === 'anchor' && resolvedContext.anchor) {
      return buildAnchorSeo({
        anchor: resolvedContext.anchor,
        state: resolvedContext.state,
        zone: resolvedContext.zone,
        sector: resolvedContext.sector,
        nearbyBusinessesCount: matchingBusinesses.length,
      });
    }
    if (resolvedContext.view === 'sector' && resolvedContext.zone && resolvedContext.sector) {
      const secBlocks = lib.blocks.filter((b) => b.sector_id === resolvedContext.sector!.id);
      const secAnchors = lib.anchors.filter((a) => a.sector_id === resolvedContext.sector!.id);
      return buildSectorSeo({
        state: resolvedContext.state,
        zone: resolvedContext.zone,
        sector: resolvedContext.sector,
        blocks: secBlocks,
        anchors: secAnchors,
      });
    }
    if (resolvedContext.view === 'zone' && resolvedContext.zone) {
      return buildHomeSeo({
        mode: 'zone',
        activeState: resolvedContext.state,
        activeZone: resolvedContext.zone,
        verifiedCount: matchingBusinesses.filter((b) => b.is_verified).length,
        offersCount: matchingOffers.length,
      });
    }
    if (resolvedContext.view === 'state' && resolvedContext.state) {
      return buildHomeSeo({
        mode: 'state',
        activeState: resolvedContext.state,
        activeZone: null,
        verifiedCount: matchingBusinesses.filter((b) => b.is_verified).length,
        offersCount: matchingOffers.length,
      });
    }
    return buildExploreVenezuelaSeo(lib.counts);
  }, [lib, resolvedContext, matchingBusinesses, matchingOffers]);

  const effectiveStateFilter =
    resolvedContext?.state?.id ?? (filterStateId !== 'all' ? filterStateId : undefined);
  const effectiveZoneFilter =
    resolvedContext?.zone?.id ?? (filterZoneId !== 'all' ? filterZoneId : undefined);
  const effectiveSectorFilter =
    resolvedContext?.sector?.id ?? (filterSectorId !== 'all' ? filterSectorId : undefined);

  const filteredAnchors = useMemo(() => {
    if (!lib) return [];
    return filterGeoAnchorsMultilevel(
      lib.anchors,
      {
        stateId: effectiveStateFilter,
        zoneId: effectiveZoneFilter,
        sectorId: effectiveSectorFilter,
        blockId: filterBlockId,
        anchorType: filterAnchorType,
        query: searchQuery,
      },
      lib.zones,
    );
  }, [
    lib,
    effectiveStateFilter,
    effectiveZoneFilter,
    effectiveSectorFilter,
    filterBlockId,
    filterAnchorType,
    searchQuery,
  ]);

  const handleOpenLivePortal = (zSlug: string, zDomain: string, secSlug?: string) => {
    const externalUrl = resolveZoneRedirectUrl({ slug: zSlug, domain: zDomain });
    if (externalUrl) {
      window.location.href = externalUrl;
      return;
    }
    setActiveZoneSlug(zSlug);
    if (secSlug) {
      setFilter('sector', secSlug);
    } else {
      setFilter('sector', 'all');
    }
    navigate(`/?zona=${encodeURIComponent(zSlug)}`);
  };

  const handleShareCurrentPage = async () => {
    const shareUrl = appendUtmToUrl(seo.canonicalUrl, 'whatsapp', 'seo_territorial_ve');
    const hubHost =
      typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
    const result = await dispatchMessage({
      templateKey: 'share_site_with_users',
      recipientLabel: `Compartir ${seo.h1}`,
      shareUrl,
      useNativeShare: true,
      copyToClipboard: true,
      sourceContext: 'explore_venezuela_share',
      variables: {
        nombre_zona: resolvedContext?.zone?.name || resolvedContext?.state?.name || 'esmasbarato.com',
        dominio_hub: hubHost,
        nombre_sector: resolvedContext?.sector?.name || resolvedContext?.anchor?.name || 'Venezuela',
        url_sitio: shareUrl,
      },
    });
    if (result.copiedToClipboard) {
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2500);
    }
  };

  if (isLoading || !lib || !resolvedContext) {
    return (
      <div className="space-y-4 py-6">
        <div className="urban-card h-40 animate-pulse rounded-2xl bg-card/70" />
        <div className="urban-card h-80 animate-pulse rounded-2xl bg-card/70" />
      </div>
    );
  }

  const zonesForStateView = resolvedContext.state
    ? lib.zones.filter((z) => z.state_id === resolvedContext.state!.id)
    : lib.zones;

  const sectorsForZoneView = resolvedContext.zone
    ? lib.sectors.filter((s) => s.zone_id === resolvedContext.zone!.id)
    : [];

  const blocksForCurrentView = resolvedContext.sector
    ? lib.blocks.filter((b) => b.sector_id === resolvedContext.sector!.id)
    : resolvedContext.zone
      ? lib.blocks.filter((b) => b.zone_id === resolvedContext.zone!.id)
      : [];

  const availableZonesInSelector =
    filterStateId === 'all'
      ? lib.zones
      : lib.zones.filter((z) => z.state_id === filterStateId);

  const availableSectorsInSelector =
    (effectiveZoneFilter
      ? lib.sectors.filter((s) => s.zone_id === effectiveZoneFilter)
      : lib.sectors);

  const availableBlocksInSelector =
    (effectiveSectorFilter
      ? lib.blocks.filter((b) => b.sector_id === effectiveSectorFilter)
      : effectiveZoneFilter
        ? lib.blocks.filter((b) => b.zone_id === effectiveZoneFilter)
        : []);

  const verifiedBiz = matchingBusinesses.filter((b) => b.is_verified);
  const communityBiz = matchingBusinesses.filter((b) => !b.is_verified);

  return (
    <div className="space-y-6 pb-8">
      <SeoHead seo={seo} />

      {/* Migas de pan semánticas rastreables */}
      <nav
        aria-label="Ruta territorial"
        className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-muted-foreground"
      >
        <Link to="/" className="hover:text-primary hover:underline">
          Inicio
        </Link>
        <ChevronRight className="h-3.5 w-3.5 opacity-60" />
        <Link to="/explorar" className="hover:text-primary hover:underline">
          Venezuela (24 Estados)
        </Link>
        {resolvedContext.state && (
          <>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            <Link
              to={`/estado/${resolvedContext.state.slug}`}
              className="hover:text-primary hover:underline"
            >
              {resolvedContext.state.name}
            </Link>
          </>
        )}
        {resolvedContext.zone && (
          <>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            <Link
              to={`/zona/${resolvedContext.zone.slug}`}
              className="hover:text-primary hover:underline"
            >
              {resolvedContext.zone.short_name} ({resolvedContext.zone.name})
            </Link>
          </>
        )}
        {resolvedContext.sector && resolvedContext.zone && (
          <>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            <Link
              to={`/zona/${resolvedContext.zone.slug}/sector/${resolvedContext.sector.slug}`}
              className="text-foreground hover:text-primary hover:underline"
            >
              {resolvedContext.sector.name}
            </Link>
          </>
        )}
        {resolvedContext.anchor && (
          <>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            <span className="text-foreground">{stripSystemGeoCodes(resolvedContext.anchor.name)}</span>
          </>
        )}
        {resolvedContext.category && (
          <>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            <span className="text-foreground">{getCategoryLabel(resolvedContext.category)}</span>
          </>
        )}
        {resolvedContext.tagSlug && (
          <>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            <span className="text-foreground">#{resolvedContext.tagLabel}</span>
          </>
        )}
      </nav>

      {/* Cabecera SEO + Bloque de Respuesta Directa (AI-SEO 40-60 palabras) */}
      <header className="urban-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">
                <Compass className="mr-1 h-3 w-3" />
                Red Comercial esmasbarato.com
              </Badge>
              {resolvedContext.state?.subdomain && (
                <Badge variant="muted">{resolvedContext.state.subdomain}</Badge>
              )}
              {resolvedContext.zone?.domain && (
                <Badge variant="verified">{resolvedContext.zone.domain}</Badge>
              )}
              {resolvedContext.anchor && (
                <Badge variant="muted">
                  {GEO_ANCHOR_TYPE_LABELS[resolvedContext.anchor.anchor_type]}
                </Badge>
              )}
            </div>

            <h1 className="font-display text-2xl font-black tracking-tight text-foreground uppercase sm:text-4xl">
              {seo.h1}
            </h1>

            <p className="text-sm leading-relaxed text-muted-foreground">{seo.answerSummary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {resolvedContext.zone && (
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  handleOpenLivePortal(
                    resolvedContext.zone!.slug,
                    resolvedContext.zone!.domain,
                    resolvedContext.sector?.slug,
                  )
                }
              >
                Abrir vitrina en vivo
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => void handleShareCurrentPage()}>
              <Share2 className="h-3.5 w-3.5" />
              {copiedShare ? 'Enlace copiado' : 'Compartir guía'}
            </Button>
          </div>
        </div>

        {/* Métricas reales de cobertura nacional/local (señal E-E-A-T + GEO) */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-border-subtle pt-4 sm:grid-cols-5">
          <div className="rounded-xl bg-background px-3 py-2">
            <p className="font-mono text-lg font-extrabold text-primary">{lib.counts.states}</p>
            <p className="text-[11px] font-semibold text-muted-foreground">Estados de Venezuela</p>
          </div>
          <div className="rounded-xl bg-background px-3 py-2">
            <p className="font-mono text-lg font-extrabold text-foreground">{lib.counts.zones}</p>
            <p className="text-[11px] font-semibold text-muted-foreground">Zonas Populares</p>
          </div>
          <div className="rounded-xl bg-background px-3 py-2">
            <p className="font-mono text-lg font-extrabold text-foreground">{lib.counts.sectors}</p>
            <p className="text-[11px] font-semibold text-muted-foreground">Sectores Comerciales</p>
          </div>
          <div className="rounded-xl bg-background px-3 py-2">
            <p className="font-mono text-lg font-extrabold text-foreground">{lib.counts.blocks}</p>
            <p className="text-[11px] font-semibold text-muted-foreground">Cuadras Populares</p>
          </div>
          <div className="col-span-2 rounded-xl bg-background px-3 py-2 sm:col-span-1">
            <p className="font-mono text-lg font-extrabold text-success">{lib.counts.anchors}</p>
            <p className="text-[11px] font-semibold text-muted-foreground">Puntos de Referencia</p>
          </div>
        </div>
      </header>

      {/* Detalle específico cuando se consulta un Punto de Referencia */}
      {resolvedContext.view === 'anchor' && resolvedContext.anchor && (
        <section className="urban-card rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-black text-foreground uppercase">
                Ubicación y Contexto Urbano
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                <MapPin className="mr-1 inline h-4 w-4 text-primary" />
                <strong>{resolvedContext.anchor.address_short}</strong>
              </p>
              {resolvedContext.block && (
                <p className="mt-1 text-xs font-semibold text-muted-foreground">
                  Sector / Cuadra:{' '}
                  <span className="text-foreground">
                    {stripSystemGeoCodes(resolvedContext.block.label) || 'Cuadra comercial local'}
                  </span>
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* NIVEL 1: Listado de los 24 Estados de Venezuela (en vista Nacional) */}
      {resolvedContext.view === 'national' && (
        <section aria-labelledby="heading-estados" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="heading-estados"
              className="font-display text-xl font-black text-foreground uppercase sm:text-2xl"
            >
              24 Estados y Entidades Federales de Venezuela
            </h2>
            <span className="text-xs font-bold text-muted-foreground">
              Subdominios en[Estado].esmasbarato.com
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {lib.states.map((st) => {
              const stZones = lib.zones.filter((z) => z.state_id === st.id);
              const stAnchorsCount = lib.anchors.filter((a) => a.state_id === st.id).length;
              const enLabel = st.subdomain?.split('.')[0] ?? `en${st.slug}`;
              return (
                <Link
                  key={st.id}
                  to={`/estado/${st.slug}`}
                  className="urban-card-sm group flex flex-col justify-between rounded-xl p-3.5 transition-transform hover:-translate-y-0.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-extrabold text-primary">
                        {enLabel}
                      </span>
                      <Badge variant={st.status === 'active' ? 'verified' : 'muted'}>
                        {stZones.length} {stZones.length === 1 ? 'zona' : 'zonas'}
                      </Badge>
                    </div>
                    <h3 className="mt-1 text-base font-extrabold text-foreground group-hover:text-primary">
                      {st.name}
                    </h3>
                    <p className="text-xs text-muted-foreground">{st.display_city}</p>
                  </div>
                  <p className="mt-2.5 text-[11px] font-semibold text-muted-foreground">
                    {stAnchorsCount} referencias comerciales →
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* NIVEL 2: Zonas Populares del Estado (o destacadas nacionales) */}
      {(resolvedContext.view === 'national' || resolvedContext.view === 'state') && (
        <section aria-labelledby="heading-zonas" className="space-y-3">
          <h2
            id="heading-zonas"
            className="font-display text-xl font-black text-foreground uppercase sm:text-2xl"
          >
            {resolvedContext.state
              ? `Zonas Comerciales Populares en ${resolvedContext.state.name}`
              : 'Zonas Comerciales Destacadas en Venezuela'}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {zonesForStateView.map((z) => {
              const zSectors = lib.sectors.filter((s) => s.zone_id === z.id);
              const zBlocks = lib.blocks.filter((b) => b.zone_id === z.id);
              return (
                <div key={z.id} className="urban-card-sm flex flex-col justify-between rounded-xl p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold text-primary">
                        {z.name}
                      </span>
                      <span className="text-[11px] font-semibold text-muted-foreground">
                        {z.city} · {z.state}
                      </span>
                    </div>
                    <Link
                      to={`/zona/${z.slug}`}
                      className="mt-1 block text-lg font-extrabold text-foreground hover:text-primary hover:underline"
                    >
                      Comercios y Ofertas en {z.short_name}
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {zSectors.length} sectores · {zBlocks.length} cuadras comerciales mapeadas
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {zSectors.slice(0, 5).map((sec) => (
                        <Link
                          key={sec.id}
                          to={`/zona/${z.slug}/sector/${sec.slug}`}
                          className="rounded-lg border border-border-subtle bg-background px-2 py-0.5 text-[11px] font-semibold text-foreground hover:border-primary hover:text-primary"
                        >
                          {sec.short_label}
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-2.5">
                    <Link
                      to={`/zona/${z.slug}`}
                      className="text-xs font-extrabold text-primary hover:underline"
                    >
                      Explorar sectores y cuadras →
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleOpenLivePortal(z.slug, z.domain)}
                      className="cursor-pointer text-xs font-bold text-muted-foreground hover:text-foreground"
                    >
                      Ir al catálogo
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* NIVEL 3: Sectores de la Zona seleccionada */}
      {resolvedContext.view === 'zone' && resolvedContext.zone && (
        <section aria-labelledby="heading-sectores" className="space-y-3">
          <h2
            id="heading-sectores"
            className="font-display text-xl font-black text-foreground uppercase sm:text-2xl"
          >
            Sectores Populares de {resolvedContext.zone.short_name} ({resolvedContext.zone.name})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sectorsForZoneView.map((sec) => {
              const secBlocks = lib.blocks.filter((b) => b.sector_id === sec.id);
              const secAnchors = lib.anchors.filter((a) => a.sector_id === sec.id);
              return (
                <Link
                  key={sec.id}
                  to={`/zona/${resolvedContext.zone!.slug}/sector/${sec.slug}`}
                  className="urban-card-sm group rounded-xl p-4 transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-foreground group-hover:text-primary">
                      {sec.name}
                    </h3>
                    <Badge variant="muted">{secBlocks.length} cuadras</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {secAnchors.slice(0, 2).map((a) => a.name).join(' · ') ||
                      `Sector comercial en ${resolvedContext.zone!.short_name}`}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* NIVEL 4: Cuadras / Bloques Comerciales Populares */}
      {(resolvedContext.view === 'zone' || resolvedContext.view === 'sector') &&
        blocksForCurrentView.length > 0 && (
          <section aria-labelledby="heading-cuadras" className="space-y-3">
            <h2
              id="heading-cuadras"
              className="font-display text-xl font-black text-foreground uppercase sm:text-2xl"
            >
              <Grid className="mr-1.5 inline h-5 w-5 text-primary" />
              Cuadras y Corredores Comerciales Populares
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {blocksForCurrentView.map((blk) => {
                const blkAnchors = lib.anchors.filter((a) => a.block_id === blk.id);
                return (
                  <div key={blk.id} className="rounded-xl border border-border bg-card p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-foreground">
                        {stripSystemGeoCodes(blk.label) || 'Corredor comercial'}
                      </p>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        Radio {blk.radius_m}m
                      </span>
                    </div>
                    {blkAnchors.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {blkAnchors.map((a) => (
                          <Link
                            key={a.id}
                            to={`/referencia/${a.slug}`}
                            className="inline-flex items-center gap-1 rounded-md bg-background px-2 py-0.5 text-[11px] font-semibold text-primary hover:underline"
                          >
                            <MapPin className="h-3 w-3" />
                            {stripSystemGeoCodes(a.name)}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

      {/* Ofertas y Comercios Activos en el lugar consultado */}
      {matchingOffers.length > 0 && (
        <section aria-labelledby="heading-ofertas-seo" className="space-y-3">
          <h2
            id="heading-ofertas-seo"
            className="font-display text-xl font-black text-foreground uppercase sm:text-2xl"
          >
            <Sparkles className="mr-1.5 inline h-5 w-5 text-accent-flash" />
            Ofertas Calientes Activas en esta Ubicación
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {matchingOffers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} />
            ))}
          </div>
        </section>
      )}

      {matchingBusinesses.length > 0 && (
        <section aria-labelledby="heading-comercios-seo" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="heading-comercios-seo"
              className="font-display text-xl font-black text-foreground uppercase sm:text-2xl"
            >
              <Building2 className="mr-1.5 inline h-5 w-5 text-primary" />
              Comercios y Talleres Registrados ({matchingBusinesses.length})
            </h2>
            <Link to="/publicar" className="text-xs font-extrabold text-primary hover:underline">
              + Publicar mi negocio aquí
            </Link>
          </div>
          {verifiedBiz.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {verifiedBiz.slice(0, 8).map((biz) => (
                <BusinessCard key={biz.id} business={biz} />
              ))}
            </div>
          )}
          {communityBiz.length > 0 && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {communityBiz.slice(0, 12).map((biz) => (
                <CompactBusinessCard key={biz.id} business={biz} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Índice Rastreable de Categorías Comerciales y Especialidades (#Tags Indexables) */}
      <section
        aria-labelledby="heading-categorias-tags"
        className="urban-card space-y-4 rounded-2xl p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="heading-categorias-tags"
              className="font-display text-xl font-black text-foreground uppercase sm:text-2xl"
            >
              <Layers className="mr-1.5 inline h-5 w-5 text-primary" />
              Categorías de Negocios y Especialidades Indexadas
            </h2>
            <p className="text-xs text-muted-foreground">
              Explora comercios verificados por rubro oficial o por especialidad (#tag) en toda Venezuela.
            </p>
          </div>
          <Link to="/publicar" className="text-xs font-extrabold text-primary hover:underline">
            + Agregar mi negocio y tags →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {categorySummaries.map((cat) => {
            const isSelected = resolvedContext.category === cat.slug;
            return (
              <Link
                key={cat.slug}
                to={`/categoria/${cat.slug}`}
                className={`rounded-xl border p-3 transition-colors ${
                  isSelected
                    ? 'border-primary bg-primary/10'
                    : 'border-border-subtle bg-background hover:border-primary'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-foreground">{cat.shortLabel}</span>
                  <Badge variant={cat.businessCount > 0 ? 'verified' : 'muted'}>
                    {cat.businessCount}
                  </Badge>
                </div>
                <p className="mt-1 truncate text-[11px] text-muted-foreground">{cat.label}</p>
              </Link>
            );
          })}
        </div>

        <div className="border-t border-border-subtle pt-3">
          <p className="mb-2 flex items-center gap-1 text-[11px] font-extrabold tracking-wide text-muted-foreground uppercase">
            <Hash className="h-3.5 w-3.5 text-primary" />
            Especialidades y Tags Comerciales Activos (
            {activeTagSummaries.length > 0
              ? activeTagSummaries.length
              : SUGGESTED_BUSINESS_TAGS.length}
            )
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(activeTagSummaries.length > 0
              ? activeTagSummaries.slice(0, 48)
              : SUGGESTED_BUSINESS_TAGS.map((label) => ({
                  slug: slugifySeoTag(label),
                  label,
                  businessCount: 0,
                }))
            ).map((tagItem) => {
              const isSelected = resolvedContext.tagSlug === tagItem.slug;
              return (
                <Link
                  key={tagItem.slug}
                  to={`/tag/${tagItem.slug}`}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border-subtle bg-background text-foreground hover:border-primary hover:text-primary'
                  }`}
                >
                  <span>#{tagItem.label}</span>
                  {tagItem.businessCount > 0 && (
                    <span className="font-mono text-[10px] opacity-80">
                      ({tagItem.businessCount})
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* NIVEL 5: Buscador Multinivel de Puntos de Referencia (por Estado, Zona, Sector, Cuadra y Tipo) */}
      <section aria-labelledby="heading-referencias" className="urban-card space-y-4 rounded-2xl p-5">
        <div>
          <h2
            id="heading-referencias"
            className="font-display text-xl font-black text-foreground uppercase sm:text-2xl"
          >
            Directorio de Puntos de Referencia ({filteredAnchors.length})
          </h2>
          <p className="text-xs text-muted-foreground">
            Filtra referencias comerciales por estado, zona, sector, cuadra o tipo de hito urbano
            (estaciones de Metro, plazas, centros comerciales, bancos, hospitales, mercados y terminales).
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ej. Metro Pérez Bonalde, Sambil, Traki..."
              className="h-10 w-full rounded-xl border border-border bg-background pr-3 pl-9 text-xs font-semibold text-foreground"
            />
          </div>

          {!resolvedContext.state && (
            <select
              aria-label="Filtrar referencias por estado"
              value={filterStateId}
              onChange={(e) => {
                setFilterStateId(e.target.value);
                setFilterZoneId('all');
                setFilterSectorId('all');
                setFilterBlockId('all');
              }}
              className="h-10 min-w-0 truncate rounded-xl border border-border bg-background px-2.5 text-xs font-bold text-foreground"
            >
              <option value="all">Todos los estados (24)</option>
              {lib.states.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}

          {!resolvedContext.zone && (
            <select
              aria-label="Filtrar referencias por zona"
              value={filterZoneId}
              onChange={(e) => {
                setFilterZoneId(e.target.value);
                setFilterSectorId('all');
                setFilterBlockId('all');
              }}
              className="h-10 min-w-0 truncate rounded-xl border border-border bg-background px-2.5 text-xs font-bold text-foreground"
            >
              <option value="all">Todas las zonas</option>
              {availableZonesInSelector.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.short_name} ({z.city})
                </option>
              ))}
            </select>
          )}

          {!resolvedContext.sector && (
            <select
              aria-label="Filtrar referencias por sector"
              value={filterSectorId}
              onChange={(e) => {
                setFilterSectorId(e.target.value);
                setFilterBlockId('all');
              }}
              className="h-10 min-w-0 truncate rounded-xl border border-border bg-background px-2.5 text-xs font-bold text-foreground"
            >
              <option value="all">Todos los sectores</option>
              {availableSectorsInSelector.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.name}
                </option>
              ))}
            </select>
          )}

          {availableBlocksInSelector.length > 0 && (
            <select
              aria-label="Filtrar referencias por cuadra"
              value={filterBlockId}
              onChange={(e) => setFilterBlockId(e.target.value)}
              className="h-10 min-w-0 truncate rounded-xl border border-border bg-background px-2.5 text-xs font-bold text-foreground"
            >
              <option value="all">Todas las cuadras</option>
              {availableBlocksInSelector.map((blk) => (
                <option key={blk.id} value={blk.id}>
                  {stripSystemGeoCodes(blk.label) || 'Cuadra comercial'}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Filtrar por tipo de punto de referencia"
            value={filterAnchorType}
            onChange={(e) => setFilterAnchorType(e.target.value as GeoAnchorType | 'all')}
            className="h-10 min-w-0 truncate rounded-xl border border-border bg-background px-2.5 text-xs font-bold text-foreground"
          >
            <option value="all">Todos los tipos</option>
            {Object.entries(GEO_ANCHOR_TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAnchors.slice(0, 60).map((anc) => {
            const z = lib.zones.find((item) => item.id === anc.zone_id);
            return (
              <Link
                key={anc.id}
                to={`/referencia/${anc.slug ?? anc.id}`}
                className="flex items-start justify-between gap-2 rounded-xl border border-border-subtle bg-background p-3 hover:border-primary"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-foreground">{stripSystemGeoCodes(anc.name)}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{anc.address_short}</p>
                  <p className="mt-1 text-[10px] font-bold text-primary">
                    {GEO_ANCHOR_TYPE_LABELS[anc.anchor_type]} {z ? `· ${z.short_name}, ${z.city}` : ''}
                  </p>
                </div>
                <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default ExploreVenezuelaPage;
