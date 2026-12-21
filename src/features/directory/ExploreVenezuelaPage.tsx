// Fecha y hora: 2026-12-19 05:41:01-04:00 (America/Caracas)
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  Share2,
  Sparkles,
  Store,
  X,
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
import type { BusinessCategory } from '@/domain/types';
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
  usePublicidades,
  useRankedOffers,
  useVenezuelaGeoLibrary,
  useZones,
} from '@/data/queries';
import { buildRowAlignedCommunityEntries, filterActivePublicidades } from '@/data/seed-ads';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { useAppStore } from '@/store/useAppStore';
import { SeoHead } from '@/components/seo/SeoHead';
import { BusinessCard } from './BusinessCard';
import { CompactBusinessCard } from './CompactBusinessCard';
import { InlineAdBanner } from './InlineAdBanner';
import { OfferCard } from './OfferCard';
import { OffersThermometerMap } from './OffersThermometerMap';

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
  const { data: allPublicidades = [] } = usePublicidades();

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

  const [quickSearch, setQuickSearch] = useState('');
  const [exploreOnlyPhone, setExploreOnlyPhone] = useState(false);
  const [exploreOnlyCashea, setExploreOnlyCashea] = useState(false);
  const [exploreOnlyVerified, setExploreOnlyVerified] = useState(false);
  const [showAllAnchors, setShowAllAnchors] = useState(false);
  const [showAllCommunity, setShowAllCommunity] = useState(false);
  const [showCategoriesBlock, setShowCategoriesBlock] = useState(false);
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

  const filteredAnchors = useMemo(() => {
    if (!lib) return [];
    return filterGeoAnchorsMultilevel(
      lib.anchors,
      {
        stateId: resolvedContext?.state?.id,
        zoneId: resolvedContext?.zone?.id,
        sectorId: resolvedContext?.sector?.id,
        query: quickSearch,
      },
      lib.zones,
    );
  }, [lib, resolvedContext?.state?.id, resolvedContext?.zone?.id, resolvedContext?.sector?.id, quickSearch]);

  const handleOpenLivePortal = (zSlug: string, zDomain: string, secSlug?: string) => {
    const externalUrl = resolveZoneRedirectUrl({ slug: zSlug, domain: zDomain });
    if (externalUrl) {
      window.location.href = externalUrl;
      return;
    }
    setActiveZoneSlug(zSlug);
    setFilter('sector', secSlug ?? 'all');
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
      <div className="space-y-3 py-4">
        <div className="hard-card-hero h-36 animate-pulse bg-card/70" />
        <div className="hard-card h-56 animate-pulse bg-card/70" />
      </div>
    );
  }

  const normalizedFilter = quickSearch.trim().toLowerCase();

  const zonesForStateView = (
    resolvedContext.state
      ? lib.zones.filter((z) => z.state_id === resolvedContext.state!.id)
      : lib.zones
  ).filter(
    (z) =>
      !normalizedFilter ||
      z.short_name.toLowerCase().includes(normalizedFilter) ||
      z.city.toLowerCase().includes(normalizedFilter),
  );

  const sectorsForZoneView = (
    resolvedContext.zone
      ? lib.sectors.filter((s) => s.zone_id === resolvedContext.zone!.id)
      : []
  ).filter(
    (s) =>
      !normalizedFilter ||
      s.name.toLowerCase().includes(normalizedFilter) ||
      s.short_label.toLowerCase().includes(normalizedFilter),
  );

  const filteredBusinesses = matchingBusinesses.filter((b) => {
    if (exploreOnlyPhone && !b.is_verified && b.whatsapp_phone.replace(/\D/g, '').length < 7) {
      return false;
    }
    if (exploreOnlyCashea && !b.payment_methods.includes('cashea')) return false;
    if (exploreOnlyVerified && !b.is_verified) return false;
    if (!normalizedFilter) return true;
    return (
      b.name.toLowerCase().includes(normalizedFilter) ||
      (b.tagline ?? '').toLowerCase().includes(normalizedFilter) ||
      (b.landmark_reference ?? '').toLowerCase().includes(normalizedFilter)
    );
  });

  const verifiedBiz = filteredBusinesses.filter((b) => b.is_verified);
  const communityBiz = filteredBusinesses.filter((b) => !b.is_verified);

  // Titular y subtítulo humanos según el lugar
  const heroTitle =
    resolvedContext.view === 'anchor' && resolvedContext.anchor
      ? stripSystemGeoCodes(resolvedContext.anchor.name)
      : resolvedContext.view === 'sector' && resolvedContext.sector
        ? `${resolvedContext.sector.name}${resolvedContext.zone ? ` · ${resolvedContext.zone.short_name}` : ''}`
        : resolvedContext.view === 'zone' && resolvedContext.zone
          ? `Explora ${resolvedContext.zone.short_name}`
          : resolvedContext.view === 'state' && resolvedContext.state
            ? `Explora ${resolvedContext.state.name}`
            : resolvedContext.view === 'category' && resolvedContext.category
              ? getCategoryLabel(resolvedContext.category)
              : resolvedContext.view === 'tag' && resolvedContext.tagLabel
                ? `#${resolvedContext.tagLabel}`
                : 'Explora Venezuela';

  const heroSubtitle =
    resolvedContext.view === 'anchor' && resolvedContext.anchor
      ? `${resolvedContext.anchor.address_short} · Negocios y ofertas a pocos pasos de aquí.`
      : resolvedContext.view === 'sector' && resolvedContext.sector
        ? `Elige un lugar conocido o revisa las ofertas y negocios abiertos en ${resolvedContext.sector.name}.`
        : resolvedContext.view === 'zone' && resolvedContext.zone
          ? `Elige tu sector, busca un lugar conocido o entra directo a las ofertas de hoy en ${resolvedContext.zone.short_name}.`
          : resolvedContext.view === 'state' && resolvedContext.state
            ? `Elige una zona comercial de ${resolvedContext.state.name} para ver ofertas y negocios cerca.`
            : 'Elige tu ciudad o zona comercial para encontrar ofertas y negocios verificados cerca de ti.';

  const visibleAnchors = showAllAnchors ? filteredAnchors : filteredAnchors.slice(0, 12);
  const visibleCommunity = showAllCommunity ? communityBiz : communityBiz.slice(0, 6);

  return (
    <div className="space-y-5 pb-10">
      <SeoHead seo={seo} />

      {/* Ruta sencilla + botón volver */}
      <nav
        aria-label="Ruta territorial"
        className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-muted-foreground"
      >
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-foreground hover:text-primary"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Inicio
        </Link>
        <ChevronRight className="h-3 w-3 opacity-50" />
        <Link to="/explorar" className="hover:text-primary">
          Venezuela
        </Link>
        {resolvedContext.state && (
          <>
            <ChevronRight className="h-3 w-3 opacity-50" />
            <Link to={`/estado/${resolvedContext.state.slug}`} className="hover:text-primary">
              {resolvedContext.state.name}
            </Link>
          </>
        )}
        {resolvedContext.zone && (
          <>
            <ChevronRight className="h-3 w-3 opacity-50" />
            <Link to={`/zona/${resolvedContext.zone.slug}`} className="hover:text-primary">
              {resolvedContext.zone.short_name}
            </Link>
          </>
        )}
        {resolvedContext.sector && resolvedContext.zone && (
          <>
            <ChevronRight className="h-3 w-3 opacity-50" />
            <span className="text-foreground">{resolvedContext.sector.name}</span>
          </>
        )}
        {resolvedContext.anchor && (
          <>
            <ChevronRight className="h-3 w-3 opacity-50" />
            <span className="text-foreground">{stripSystemGeoCodes(resolvedContext.anchor.name)}</span>
          </>
        )}
      </nav>

      {/* Cabecera simple y accionable (sin solape en móvil) */}
      <header className="hard-card-hero space-y-3.5 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="enc-display text-[30px] leading-none font-extrabold text-foreground sm:text-[38px]">
              {heroTitle}
            </h1>
            <p className="max-w-2xl text-[13px] leading-snug font-medium text-muted-foreground sm:text-sm">
              {heroSubtitle}
            </p>
            <p className="pt-0.5 text-[11.5px] font-bold text-foreground">
              {matchingOffers.length} {matchingOffers.length === 1 ? 'oferta hoy' : 'ofertas hoy'}
              {' · '}
              {matchingBusinesses.length} {matchingBusinesses.length === 1 ? 'negocio' : 'negocios'}
              {sectorsForZoneView.length > 0 ? ` · ${sectorsForZoneView.length} sectores` : ''}
            </p>
          </div>

          <div className="flex w-full shrink-0 items-center justify-end gap-2 sm:w-auto">
            {resolvedContext.zone && (
              <button
                type="button"
                onClick={() =>
                  handleOpenLivePortal(
                    resolvedContext.zone!.slug,
                    resolvedContext.zone!.domain,
                    resolvedContext.sector?.slug,
                  )
                }
                className="enc-cta h-10 flex-1 px-4 text-[12.5px] sm:flex-none"
              >
                Ver ofertas en vivo
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleShareCurrentPage()}
              aria-label="Compartir guía"
              title={copiedShare ? 'Enlace copiado' : 'Compartir'}
              className="hard-icon-btn h-10 w-10"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Buscador único y filtros rápidos para eliminar/ajustar en 1 toque */}
        <div className="enc-searchbox">
          <Search className="h-4.5 w-4.5 shrink-0 text-muted-foreground" />
          <input
            type="search"
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            aria-label="Buscar sector, lugar conocido o negocio"
            placeholder="Busca un sector, lugar conocido o negocio (ej. Plaza Sucre, Metro, pollo)…"
            className="h-10 min-w-0 flex-1 bg-transparent text-base font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none sm:text-sm"
          />
          {quickSearch && (
            <button
              type="button"
              onClick={() => setQuickSearch('')}
              aria-label="Limpiar búsqueda"
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExploreOnlyPhone((v) => !v)}
            aria-pressed={exploreOnlyPhone}
            className={`hard-pill min-h-[32px] px-3 text-[11px] ${
              exploreOnlyPhone ? 'hard-pill-active-green' : ''
            }`}
          >
            Con teléfono
          </button>
          <button
            type="button"
            onClick={() => setExploreOnlyCashea((v) => !v)}
            aria-pressed={exploreOnlyCashea}
            className={`hard-pill min-h-[32px] px-3 text-[11px] ${
              exploreOnlyCashea ? 'hard-pill-active-flash' : ''
            }`}
          >
            Cashea
          </button>
          <button
            type="button"
            onClick={() => setExploreOnlyVerified((v) => !v)}
            aria-pressed={exploreOnlyVerified}
            className={`hard-pill min-h-[32px] px-3 text-[11px] ${
              exploreOnlyVerified ? 'hard-pill-active' : ''
            }`}
          >
            Confirmados
          </button>
          {(quickSearch || exploreOnlyPhone || exploreOnlyCashea || exploreOnlyVerified) && (
            <button
              type="button"
              onClick={() => {
                setQuickSearch('');
                setExploreOnlyPhone(false);
                setExploreOnlyCashea(false);
                setExploreOnlyVerified(false);
              }}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-orange-tint px-2.5 text-[11px] font-extrabold text-primary"
            >
              <X className="h-3 w-3" />
              Limpiar filtros
            </button>
          )}
        </div>
      </header>

      {/* MAPA TERMÓMETRO LEAFLET (amarillo -> rojo según cantidad relativa de ofertas) */}
      {(resolvedContext.zone || resolvedContext.sector || resolvedContext.anchor) && (
        <section aria-label="Mapa de ofertas cercanas" className="space-y-2">
          <OffersThermometerMap
            centerLat={
              resolvedContext.anchor?.latitude ??
              resolvedContext.sector?.center_lat ??
              resolvedContext.zone?.center_lat ??
              10.5145
            }
            centerLng={
              resolvedContext.anchor?.longitude ??
              resolvedContext.sector?.center_lng ??
              resolvedContext.zone?.center_lng ??
              -66.941
            }
            businesses={matchingBusinesses}
            offers={rankedOffers}
          />
        </section>
      )}

      {/* PASO 1: Sectores de la Zona (fácil de elegir en 1 toque) */}
      {resolvedContext.view === 'zone' && resolvedContext.zone && sectorsForZoneView.length > 0 && (
        <section aria-labelledby="heading-sectores" className="space-y-2.5">
          <h2 id="heading-sectores" className="enc-display text-[24px] font-extrabold text-foreground">
            ¿Por qué sector de {resolvedContext.zone.short_name} estás?
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {sectorsForZoneView.map((sec) => {
              const secBizCount = matchingBusinesses.filter((b) => b.sector === sec.slug).length;
              return (
                <Link
                  key={sec.id}
                  to={`/zona/${resolvedContext.zone!.slug}/sector/${sec.slug}`}
                  className="hard-card group flex items-center justify-between gap-2 p-3 transition-transform [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-extrabold text-foreground group-hover:text-primary">
                      {sec.name}
                    </p>
                    <p className="text-[11px] font-semibold text-muted-foreground">
                      {secBizCount > 0 ? `${secBizCount} negocios` : 'Ver lugares'}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-primary" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Vista Nacional: 24 Estados */}
      {resolvedContext.view === 'national' && (
        <section aria-labelledby="heading-estados" className="space-y-2.5">
          <h2 id="heading-estados" className="enc-display text-[24px] font-extrabold text-foreground">
            Elige un estado de Venezuela
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {lib.states
              .filter(
                (st) =>
                  !normalizedFilter ||
                  st.name.toLowerCase().includes(normalizedFilter) ||
                  st.display_city.toLowerCase().includes(normalizedFilter),
              )
              .map((st) => (
                <Link
                  key={st.id}
                  to={`/estado/${st.slug}`}
                  className="hard-card group flex items-center justify-between gap-2 p-3 transition-transform [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-extrabold text-foreground group-hover:text-primary">
                      {st.name}
                    </p>
                    <p className="truncate text-[11px] font-semibold text-muted-foreground">
                      {st.display_city}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-primary" />
                </Link>
              ))}
          </div>
        </section>
      )}

      {/* Vista Estado o Nacional: Zonas */}
      {(resolvedContext.view === 'national' || resolvedContext.view === 'state') &&
        zonesForStateView.length > 0 && (
          <section aria-labelledby="heading-zonas" className="space-y-2.5">
            <h2 id="heading-zonas" className="enc-display text-[24px] font-extrabold text-foreground">
              {resolvedContext.state
                ? `Zonas comerciales en ${resolvedContext.state.name}`
                : 'Zonas populares'}
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {zonesForStateView.map((z) => (
                <div key={z.id} className="hard-card flex items-center justify-between gap-3 p-3.5">
                  <div className="min-w-0">
                    <Link
                      to={`/zona/${z.slug}`}
                      className="block truncate text-[15px] font-extrabold text-foreground hover:text-primary"
                    >
                      {z.short_name}
                    </Link>
                    <p className="truncate text-[11.5px] font-semibold text-muted-foreground">
                      {z.city} · {z.state}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenLivePortal(z.slug, z.domain)}
                    className="enc-cta h-9 shrink-0 px-3 text-[11.5px]"
                  >
                    Ver ofertas
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

      {/* PASO 2: Ofertas activas hoy en esta ubicación */}
      {matchingOffers.length > 0 && (
        <section aria-labelledby="heading-ofertas-seo" className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent-flash" />
            <h2 id="heading-ofertas-seo" className="enc-display text-[24px] font-extrabold text-foreground">
              Ofertas activas aquí
            </h2>
          </div>
          <div className="flex flex-nowrap gap-3 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar sm:grid sm:grid-cols-2 sm:gap-2.5 sm:overflow-visible sm:pb-0 lg:grid-cols-3">
            {matchingOffers.map((offer) => (
              <div
                key={offer.id}
                className="w-[84vw] max-w-[330px] shrink-0 snap-start sm:w-auto sm:max-w-none"
              >
                <OfferCard offer={offer} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PASO 3: Negocios verificados y comunitarios */}
      {filteredBusinesses.length > 0 && (
        <section aria-labelledby="heading-comercios-seo" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="heading-comercios-seo" className="enc-display text-[24px] font-extrabold text-foreground">
              <Store className="mr-1.5 inline h-5 w-5 text-primary" />
              Negocios aquí ({filteredBusinesses.length})
            </h2>
            <Link to="/publicar" className="text-xs font-extrabold text-primary hover:underline">
              + Publicar mi negocio
            </Link>
          </div>

          {verifiedBiz.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold tracking-wider text-muted-foreground">
                Comercios recomendados ({verifiedBiz.length})
              </h3>
              <div className="flex flex-nowrap gap-3 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar sm:grid sm:grid-cols-2 sm:gap-2.5 sm:overflow-visible sm:pb-0 lg:grid-cols-3">
                {verifiedBiz.slice(0, 6).map((biz) => (
                  <div
                    key={biz.id}
                    className="w-[84vw] max-w-[330px] shrink-0 snap-start sm:w-auto sm:max-w-none"
                  >
                    <BusinessCard business={biz} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {communityBiz.length > 0 && (
            <div className="space-y-2.5 border-t border-border-subtle pt-3">
              <div className="flex items-center gap-2">
                <h3 className="enc-display text-[19px] font-extrabold text-muted-foreground">
                  Otros comercios ({communityBiz.length})
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {(() => {
                  const zoneIdFilter = resolvedContext?.zone?.id;
                  const inlineAds = filterActivePublicidades(allPublicidades, zoneIdFilter, 'inline');
                  return buildRowAlignedCommunityEntries(
                    visibleCommunity,
                    inlineAds,
                    `explore-${zoneIdFilter ?? 'all'}-${quickSearch}`,
                  ).map((entry) =>
                    entry.kind === 'ad' ? (
                      <InlineAdBanner
                        key={entry.key}
                        ad={entry.ad}
                        businesses={businesses}
                        colSpan={entry.colSpan}
                      />
                    ) : (
                      <CompactBusinessCard key={entry.business.id} business={entry.business} />
                    ),
                  );
                })()}
              </div>
              {communityBiz.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllCommunity((prev) => !prev)}
                  className="hard-pill mx-auto flex"
                >
                  {showAllCommunity
                    ? 'Ver menos negocios'
                    : `Ver más negocios (${communityBiz.length - 6} restantes)`}
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {/* PASO 4: Lugares conocidos cerca (simple, en chips tocables) */}
      {filteredAnchors.length > 0 && (
        <section aria-labelledby="heading-referencias" className="space-y-2.5">
          <div>
            <h2 id="heading-referencias" className="enc-display text-[22px] font-extrabold text-foreground">
              Buscar cerca de un lugar conocido
            </h2>
            <p className="text-xs font-medium text-muted-foreground">
              Toca una estación de Metro, plaza o punto de referencia para ver lo que está a pasos.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {visibleAnchors.map((anc) => (
              <Link
                key={anc.id}
                to={`/referencia/${anc.slug ?? anc.id}`}
                className="hard-pill min-h-[36px] px-3 text-[12px] hover:bg-muted"
                title={GEO_ANCHOR_TYPE_LABELS[anc.anchor_type]}
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span>{stripSystemGeoCodes(anc.name)}</span>
              </Link>
            ))}
          </div>

          {filteredAnchors.length > 12 && (
            <button
              type="button"
              onClick={() => setShowAllAnchors((prev) => !prev)}
              className="text-xs font-extrabold text-primary hover:underline"
            >
              {showAllAnchors
                ? 'Mostrar menos lugares'
                : `Ver los ${filteredAnchors.length} lugares conocidos`}
            </button>
          )}
        </section>
      )}

      {/* Bloque discreto y desplegable para explorar por categoría o especialidad (conserva SEO) */}
      <section className="hard-card overflow-hidden">
        <button
          type="button"
          onClick={() => setShowCategoriesBlock((prev) => !prev)}
          aria-expanded={showCategoriesBlock}
          className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left"
        >
          <div>
            <p className="text-[13px] font-extrabold text-foreground">
              Explorar por categoría o especialidad
            </p>
            <p className="text-[11px] font-medium text-muted-foreground">
              Comida, talleres, farmacias, peluquerías y más en toda Venezuela
            </p>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
              showCategoriesBlock ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showCategoriesBlock && (
          <div className="space-y-3 border-t border-border-subtle px-4 py-3.5">
            <div className="flex flex-wrap gap-2">
              {categorySummaries.map((cat) => (
                <Link
                  key={cat.slug}
                  to={`/categoria/${cat.slug}`}
                  className={`hard-pill min-h-[34px] px-3 text-[11.5px] ${
                    resolvedContext.category === cat.slug ? 'hard-pill-active' : ''
                  }`}
                >
                  {cat.shortLabel}
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5 border-t border-border-subtle/60 pt-3">
              {(activeTagSummaries.length > 0
                ? activeTagSummaries.slice(0, 24)
                : SUGGESTED_BUSINESS_TAGS.map((label) => ({
                    slug: slugifySeoTag(label),
                    label,
                    businessCount: 0,
                  }))
              ).map((tagItem) => (
                <Link
                  key={tagItem.slug}
                  to={`/tag/${tagItem.slug}`}
                  className="rounded-full border border-border-subtle bg-background-elevated px-2.5 py-1 text-[11px] font-bold text-foreground hover:border-primary hover:text-primary"
                >
                  #{tagItem.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default ExploreVenezuelaPage;
