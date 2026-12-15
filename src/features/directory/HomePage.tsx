import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Heart,
  MapPin,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  EMPTY_ZONE_PLACEHOLDER,
  getCategoryShortLabel,
  getPaymentLabel,
  getSectorLabel,
} from '@/domain/constants';
import { haversineMeters, resolveZoneRedirectUrl, stripSystemGeoCodes } from '@/domain/geo-scanner';
import {
  findNearbyZoneSemanticMatches,
  matchesOfferSemanticQuery,
  scoreBusinessSemanticMatch,
} from '@/domain/semantic-search';
import { appendUtmToUrl } from '@/domain/message-templates';
import {
  activateSiteNotifications,
  promptInstallOrBookmarkSite,
  trackUserActivity,
} from '@/domain/user-analytics';
import type { BusinessCategory } from '@/domain/types';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { isBusinessOpenNow } from '@/domain/time-caracas';
import { buildHomeSeo } from '@/domain/seo';
import { SeoHead } from '@/components/seo/SeoHead';
import {
  useBusinesses,
  useGeoAnchors,
  useRankedOffers,
  useResolvedTenant,
  useResolvedZone,
  useZones,
} from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { SectionPagination } from '@/components/ui/SectionPagination';
import { BusinessCard } from './BusinessCard';
import { CompactBusinessCard } from './CompactBusinessCard';
import { CategoryFilterPills, QuickFilterButtons } from './DirectoryFiltersControls';
import { OfferCard } from './OfferCard';
import { RadarBanner } from '@/features/radar/RadarBanner';

const OFFERS_PAGE_SIZE = 10;
const VERIFIED_PAGE_SIZE = 20;
const COMMUNITY_PAGE_SIZE = 50;

const VERIFIED_CATEGORY_PHRASES: Record<BusinessCategory | 'all', string> = {
  all: 'locales verificados',
  talleres: 'talleres verificados',
  'barberias-estetica': 'barberías verificadas',
  comida: 'locales de comida verificados',
  'tecnicos-reparacion': 'técnicos verificados',
  repuestos: 'locales de repuestos verificados',
  'hogar-servicios': 'oficios verificados',
  'salud-farmacia': 'locales de salud verificados',
  'comercio-general': 'tiendas verificadas',
};

export function HomePage() {
  const filters = useAppStore((s) => s.filters);
  const resetFilters = useAppStore((s) => s.resetFilters);
  const activeZoneSlug = useAppStore((s) => s.activeZoneSlug);
  const activeStateSlug = useAppStore((s) => s.activeStateSlug);
  const stateHeaderZoneFilter = useAppStore((s) => s.stateHeaderZoneFilter);
  const theme = useAppStore((s) => s.theme);
  const { dispatchMessage } = useProgrammedMessenger();

  const { data: activeZone = EMPTY_ZONE_PLACEHOLDER } = useResolvedZone(activeZoneSlug);
  const { data: tenant } = useResolvedTenant(activeZoneSlug, activeStateSlug);
  const isAllZonesMode = tenant?.mode === 'national' && !activeZoneSlug;
  const isStateHubMode = tenant?.mode === 'state' && !activeZoneSlug;

  const allowedZoneIds = useMemo(() => {
    if (isAllZonesMode) return null;
    if (!isStateHubMode) return new Set(activeZone.id ? [activeZone.id] : []);
    if (stateHeaderZoneFilter !== 'all') return new Set([stateHeaderZoneFilter]);
    return new Set(
      (tenant?.availableZonesInScope ?? (activeZone.id ? [activeZone] : [])).map((z) => z.id),
    );
  }, [isAllZonesMode, isStateHubMode, stateHeaderZoneFilter, tenant?.availableZonesInScope, activeZone]);

  const {
    data: rankedOffers = [],
    isLoading: loadingOffers,
    isError: errorOffers,
    refetch: refetchOffers,
  } = useRankedOffers();
  const {
    data: businesses = [],
    isLoading: loadingBusinesses,
    isError: errorBusinesses,
    refetch: refetchBusinesses,
  } = useBusinesses(false, isAllZonesMode || isStateHubMode ? undefined : activeZone.id || undefined);

  const setFilter = useAppStore((s) => s.setFilter);
  const toggleCategoryFilter = useAppStore((s) => s.toggleCategoryFilter);
  const toggleAnchorFilter = useAppStore((s) => s.toggleAnchorFilter);
  const siteFavorited = useAppStore((s) => s.siteFavorited);
  const toggleSiteFavorite = useAppStore((s) => s.toggleSiteFavorite);
  const notificationsOptIn = useAppStore((s) => s.notificationsOptIn);
  const setNotificationsOptIn = useAppStore((s) => s.setNotificationsOptIn);
  const setNotifMenuOpen = useAppStore((s) => s.setNotifMenuOpen);
  const addNotification = useAppStore((s) => s.addNotification);
  const [siteFavNotice, setSiteFavNotice] = useState<string | null>(null);
  const siteFavTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (siteFavTimerRef.current !== null) {
        clearTimeout(siteFavTimerRef.current);
      }
    };
  }, []);
  const { data: rawZoneAnchors = [] } = useGeoAnchors(
    activeZone.id ? { zoneId: activeZone.id } : undefined,
  );
  const zoneAnchors = useMemo(() => {
    return [...rawZoneAnchors]
      .filter((a) => a.is_active)
      .sort((a, b) => {
        const popDiff = Number(Boolean(b.is_popular)) - Number(Boolean(a.is_popular));
        if (popDiff !== 0) return popDiff;
        return a.name.localeCompare(b.name, 'es');
      });
  }, [rawZoneAnchors]);

  const selectedCategoryIds = useMemo(() => {
    if (filters.categories.length > 0) return filters.categories;
    return filters.category !== 'all' ? [filters.category] : [];
  }, [filters.categories, filters.category]);

  const selectedAnchorIds = useMemo(() => {
    if (filters.anchorIds.length > 0) return filters.anchorIds;
    return filters.anchorId !== 'all' ? [filters.anchorId] : [];
  }, [filters.anchorIds, filters.anchorId]);

  const selectedAnchors = useMemo(() => {
    const idSet = new Set(selectedAnchorIds);
    return zoneAnchors.filter((a) => idSet.has(a.id));
  }, [zoneAnchors, selectedAnchorIds]);

  const offersSectionRef = useRef<HTMLElement>(null);
  const verifiedSectionRef = useRef<HTMLElement>(null);
  const communitySectionRef = useRef<HTMLElement>(null);

  const [offersPage, setOffersPage] = useState(1);
  const [verifiedPage, setVerifiedPage] = useState(1);
  const [communityPage, setCommunityPage] = useState(1);
  const [showAnchorsBar, setShowAnchorsBar] = useState(true);

  useEffect(() => {
    setShowAnchorsBar(true);
  }, [activeZone.id]);

  // Al cambiar filtros o zona, resetear a página 1
  useEffect(() => {
    setOffersPage(1);
    setVerifiedPage(1);
    setCommunityPage(1);
  }, [filters, activeZone.id]);

  const handleOffersPageChange = (page: number) => {
    setOffersPage(page);
    window.setTimeout(() => {
      offersSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const handleVerifiedPageChange = (page: number) => {
    setVerifiedPage(page);
    window.setTimeout(() => {
      verifiedSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const handleCommunityPageChange = (page: number) => {
    setCommunityPage(page);
    window.setTimeout(() => {
      communitySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const activeZoneLogoUrl = activeZone?.logo_url
    ? theme === 'dark'
      ? activeZone.logo_url.replace('-light.svg', '-dark.svg')
      : activeZone.logo_url.replace('-dark.svg', '-light.svg')
    : undefined;

  const { data: allZones = [] } = useZones();
  const normalizedQuery = filters.query.trim();
  const hasSemanticQuery = normalizedQuery.length >= 3;
  const { data: allHubBusinesses = [] } = useBusinesses(
    false,
    undefined,
  );

  const filteredOffers = useMemo(() => {
    const catSet = new Set(selectedCategoryIds);
    return rankedOffers.filter((offer) => {
      if (allowedZoneIds && !allowedZoneIds.has(offer.business.zone_id ?? 'zone-catia')) {
        return false;
      }
      if (filters.sector !== 'all' && offer.business.sector !== filters.sector) {
        return false;
      }
      if (catSet.size > 0 && !catSet.has(offer.business.category)) {
        return false;
      }
      if (selectedAnchors.length > 0) {
        const refLower = (offer.business.landmark_reference ?? '').toLowerCase();
        const matchesAnyAnchor = selectedAnchors.some((anchor) =>
          refLower.includes(stripSystemGeoCodes(anchor.name).toLowerCase()),
        );
        if (!matchesAnyAnchor) return false;
      }
      if (hasSemanticQuery && !matchesOfferSemanticQuery(offer, normalizedQuery)) {
        return false;
      }
      return true;
    });
  }, [rankedOffers, allowedZoneIds, filters.sector, selectedCategoryIds, selectedAnchors, hasSemanticQuery, normalizedQuery]);

  const filteredBusinesses = useMemo(() => {
    const catSet = new Set(selectedCategoryIds);
    const list: Array<{ biz: (typeof businesses)[number]; score: number }> = [];
    for (const biz of businesses) {
      if (allowedZoneIds && !allowedZoneIds.has(biz.zone_id ?? 'zone-catia')) continue;
      if (filters.sector !== 'all' && biz.sector !== filters.sector) continue;
      if (catSet.size > 0 && !catSet.has(biz.category)) continue;
      if (selectedAnchors.length > 0) {
        const refLower = (biz.landmark_reference ?? '').toLowerCase();
        const matchesAnyAnchor = selectedAnchors.some((anchor) => {
          const refMatch = refLower.includes(stripSystemGeoCodes(anchor.name).toLowerCase());
          const distMatch =
            typeof biz.latitude === 'number' &&
            typeof biz.longitude === 'number' &&
            haversineMeters(biz.latitude, biz.longitude, anchor.latitude, anchor.longitude) <= 350;
          return refMatch || distMatch;
        });
        if (!matchesAnyAnchor) continue;
      }
      if (
        filters.paymentMethod !== 'all' &&
        !biz.payment_methods.includes(filters.paymentMethod)
      ) {
        continue;
      }
      if (filters.onlyOpenNow && !isBusinessOpenNow(biz.schedule)) continue;
      if (filters.onlyVerified && !biz.is_verified) continue;
      if (filters.onlyDelivery && !biz.has_delivery) continue;

      const score = hasSemanticQuery ? scoreBusinessSemanticMatch(biz, normalizedQuery) : 1;
      if (score <= 0) continue;
      list.push({ biz, score });
    }
    if (hasSemanticQuery) {
      list.sort((a, b) => b.score - a.score);
    }
    return list.map((item) => item.biz);
  }, [businesses, allowedZoneIds, filters.sector, selectedCategoryIds, selectedAnchors, filters.paymentMethod, filters.onlyOpenNow, filters.onlyVerified, filters.onlyDelivery, hasSemanticQuery, normalizedQuery]);

  const nearbyZoneMatches = useMemo(() => {
    if (!hasSemanticQuery || isAllZonesMode || isStateHubMode) return [];
    const excluded = allowedZoneIds ?? new Set(activeZone.id ? [activeZone.id] : []);
    return findNearbyZoneSemanticMatches({
      allBusinesses: allHubBusinesses,
      zones: allZones,
      excludedZoneIds: excluded,
      originLat: activeZone.center_lat,
      originLng: activeZone.center_lng,
      query: normalizedQuery,
      limit: 6,
    });
  }, [
    hasSemanticQuery,
    isAllZonesMode,
    isStateHubMode,
    allowedZoneIds,
    activeZone.id,
    activeZone.center_lat,
    activeZone.center_lng,
    allHubBusinesses,
    allZones,
    normalizedQuery,
  ]);

  const totalVerifiedInZone = useMemo(
    () =>
      businesses.filter(
        (b) => (!allowedZoneIds || allowedZoneIds.has(b.zone_id ?? 'zone-catia')) && b.is_verified,
      ).length,
    [businesses, allowedZoneIds],
  );

  const verifiedBusinesses = useMemo(
    () =>
      filteredBusinesses
        .filter((b) => b.is_verified)
        .sort((a, b) => {
          const rank = (p: string) => (p === 'vip' ? 0 : p === 'comercio' ? 1 : 2);
          return rank(a.plan) - rank(b.plan);
        }),
    [filteredBusinesses],
  );
  const unverifiedBusinesses = useMemo(
    () => filteredBusinesses.filter((b) => !b.is_verified),
    [filteredBusinesses],
  );

  // Paginación: Ofertas Calientes (10 por página)
  const totalOffersPages = Math.max(1, Math.ceil(filteredOffers.length / OFFERS_PAGE_SIZE));
  const safeOffersPage = Math.min(offersPage, totalOffersPages);
  const visibleOffers = useMemo(() => {
    const start = (safeOffersPage - 1) * OFFERS_PAGE_SIZE;
    return filteredOffers.slice(start, start + OFFERS_PAGE_SIZE);
  }, [filteredOffers, safeOffersPage]);

  // Paginación: Comercios Verificados (20 por página)
  const totalVerifiedPages = Math.max(1, Math.ceil(verifiedBusinesses.length / VERIFIED_PAGE_SIZE));
  const safeVerifiedPage = Math.min(verifiedPage, totalVerifiedPages);
  const visibleVerified = useMemo(() => {
    const start = (safeVerifiedPage - 1) * VERIFIED_PAGE_SIZE;
    return verifiedBusinesses.slice(start, start + VERIFIED_PAGE_SIZE);
  }, [verifiedBusinesses, safeVerifiedPage]);

  // Paginación: Directorio Comunitario (50 por página)
  const totalCommunityPages = Math.max(
    1,
    Math.ceil(unverifiedBusinesses.length / COMMUNITY_PAGE_SIZE),
  );
  const safeCommunityPage = Math.min(communityPage, totalCommunityPages);
  const visibleCommunity = useMemo(() => {
    const start = (safeCommunityPage - 1) * COMMUNITY_PAGE_SIZE;
    return unverifiedBusinesses.slice(start, start + COMMUNITY_PAGE_SIZE);
  }, [unverifiedBusinesses, safeCommunityPage]);

  const hasActiveFilters =
    filters.query !== '' ||
    filters.sector !== 'all' ||
    selectedCategoryIds.length > 0 ||
    selectedAnchorIds.length > 0 ||
    filters.paymentMethod !== 'all' ||
    filters.onlyOpenNow ||
    filters.onlyVerified ||
    filters.onlyDelivery;

  const stripAnchorCode = (name: string) => stripSystemGeoCodes(name);

  const activeFilterDetails = useMemo(() => {
    const parts: string[] = [];
    if (filters.sector !== 'all') parts.push(`en ${getSectorLabel(filters.sector)}`);
    if (selectedAnchors.length > 0) {
      parts.push(
        `cerca de ${selectedAnchors.map((a) => stripAnchorCode(a.name)).join(' o ')}`,
      );
    }
    if (filters.paymentMethod !== 'all') parts.push(`con ${getPaymentLabel(filters.paymentMethod)}`);
    if (filters.onlyOpenNow) parts.push('abiertos ahora');
    if (filters.onlyDelivery) parts.push('con delivery');
    if (filters.query.trim()) parts.push(`para "${filters.query.trim()}"`);
    return parts.length > 0 ? ` ${parts.join(' · ')}` : '';
  }, [
    filters.sector,
    selectedAnchors,
    filters.paymentMethod,
    filters.onlyOpenNow,
    filters.onlyDelivery,
    filters.query,
  ]);

  const verifiedCategoryPhrase =
    selectedCategoryIds.length === 1
      ? VERIFIED_CATEGORY_PHRASES[selectedCategoryIds[0]!] ??
        `${getCategoryShortLabel(selectedCategoryIds[0]!).toLowerCase()} verificados`
      : VERIFIED_CATEGORY_PHRASES.all;

  // Registrar analíticas de búsquedas de texto con debounce
  useEffect(() => {
    const q = filters.query.trim();
    if (q.length < 2) return;
    const timer = window.setTimeout(() => {
      trackUserActivity({
        eventType: 'search_performed',
        stateId: tenant?.activeState?.id ?? null,
        zoneId: activeZone.id || null,
        sectorSlug: filters.sector !== 'all' ? filters.sector : null,
        searchQuery: q,
        filtersSnapshot: filters as unknown as Record<string, unknown>,
        metadata: {
          businesses_found: filteredBusinesses.length,
          offers_found: filteredOffers.length,
        },
      });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [
    filters.query,
    filters.sector,
    activeZone.id,
    tenant?.activeState?.id,
    filteredBusinesses.length,
    filteredOffers.length,
    filters,
  ]);

  const handleShareSite = () => {
    const originUrl =
      typeof window !== 'undefined' ? window.location.origin : 'https://esmasbarato.com';
    const hubHost =
      typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
    const sectorName =
      filters.sector !== 'all' ? getSectorLabel(filters.sector) : activeZone.short_name;
    const shareUrl = appendUtmToUrl(originUrl, 'whatsapp', 'compartir_portada');
    trackUserActivity({
      eventType: 'site_shared',
      stateId: tenant?.activeState?.id ?? null,
      zoneId: activeZone.id || null,
      sectorSlug: filters.sector !== 'all' ? filters.sector : null,
      metadata: { share_url: shareUrl, source: 'top_bar' },
    });
    void dispatchMessage({
      templateKey: 'share_site_with_users',
      recipientLabel: `Compartir ${activeZone.name}`,
      shareUrl,
      useNativeShare: true,
      sourceContext: 'home_top_bar_share_site',
      variables: {
        nombre_zona: activeZone.name,
        dominio_hub: hubHost,
        nombre_sector: sectorName,
        url_sitio: shareUrl,
      },
    });
  };

  const handleToggleSiteFavorite = async () => {
    const isFav = toggleSiteFavorite(
      isAllZonesMode ? null : activeZone.id || null,
      isAllZonesMode ? 'esmasbarato.com' : activeZone.name,
    );
    const label = isAllZonesMode ? 'esmasbarato.com' : activeZone.name;
    if (isFav) {
      const outcome = await promptInstallOrBookmarkSite();
      const favText =
        outcome === 'installed'
          ? `¡Gracias por tu Me gusta! ${label} instalado y agregado a favoritos.`
          : `¡Gracias por tu Me gusta! ${label} guardado en favoritos (Ctrl+D o Agregar a pantalla de inicio).`;

      if (!notificationsOptIn) {
        setSiteFavNotice(`${favText} ¿Quieres también recibir notificaciones de ofertas?`);
        setNotifMenuOpen(true);
      } else {
        setSiteFavNotice(favText);
      }
    } else {
      setSiteFavNotice(`${label} quitado de tus sitios favoritos.`);
    }
    if (siteFavTimerRef.current !== null) {
      clearTimeout(siteFavTimerRef.current);
    }
    siteFavTimerRef.current = setTimeout(() => setSiteFavNotice(null), 6000);
  };

  const handleActivateNotifFromBanner = async () => {
    const res = await activateSiteNotifications({
      preferredZoneId: isAllZonesMode ? null : activeZone.id || null,
      zoneName: isAllZonesMode ? 'esmasbarato.com' : activeZone.name,
    });
    setNotificationsOptIn(res.optedIn);
    if (res.optedIn) {
      addNotification({
        title: `Notificaciones activadas · ${isAllZonesMode ? 'esmasbarato.com' : activeZone.short_name}`,
        body: 'Recibirás avisos de ofertas calientes, cupones y nuevos comercios verificados.',
      });
      setSiteFavNotice('¡Notificaciones activadas y sitio guardado en favoritos!');
      setNotifMenuOpen(false);
    }
  };

  const homeSeo = useMemo(
    () =>
      buildHomeSeo({
        mode: tenant?.mode ?? 'zone',
        activeState: tenant?.activeState ?? null,
        activeZone,
        verifiedCount: totalVerifiedInZone,
        offersCount: filteredOffers.length,
      }),
    [tenant?.mode, tenant?.activeState, activeZone, totalVerifiedInZone, filteredOffers.length],
  );

  return (
    <div className="w-full max-w-full min-w-0 space-y-8">
      <SeoHead seo={homeSeo} />
      <h1 className="sr-only">{homeSeo.h1}</h1>

      {(errorOffers || errorBusinesses) && (
        <div
          role="alert"
          className="urban-card-sm flex flex-wrap items-center justify-between gap-3 rounded-2xl border-accent-flash bg-accent-flash/10 px-4 py-3 text-xs font-bold text-foreground"
        >
          <span>
            No se pudo actualizar la información desde el servidor de producción. Verifica tu conexión.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void refetchOffers();
              void refetchBusinesses();
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reintentar
          </Button>
        </div>
      )}

      {/* Sección 1: Barra de Categorías y Filtros Rápidos (solo escritorio; en móvil se abre desde el botón Buscar) */}
      <section
        aria-label="Filtros por categoría y pagos"
        className="hidden w-full max-w-full min-w-0 space-y-3 sm:block"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <CategoryFilterPills />
          </div>

          {/* Botones superiores: Compartir sitio + Me gusta (agregar sitio web a favoritos) */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleShareSite}
              aria-label={`Compartir ${activeZone.name}`}
              title={`Compartir ${activeZone.name}`}
              className="urban-btn inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-card text-success transition-colors hover:border-primary hover:bg-muted"
            >
              <Share2 className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                void handleToggleSiteFavorite();
              }}
              aria-label={
                siteFavorited
                  ? 'Quitar sitio web de favoritos'
                  : 'Me gusta · Agregar sitio web a favoritos'
              }
              aria-pressed={siteFavorited}
              title={
                siteFavorited
                  ? `${activeZone.name} guardado en favoritos`
                  : `Me gusta · Agregar ${activeZone.name} a favoritos`
              }
              className={`urban-btn inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition-colors hover:border-primary ${siteFavorited
                  ? 'bg-accent-flash/15 text-accent-flash'
                  : 'bg-card text-foreground hover:bg-muted'
                }`}
            >
              <Heart className={`h-4.5 w-4.5 ${siteFavorited ? 'fill-accent-flash' : ''}`} />
            </button>
          </div>
        </div>

        {siteFavNotice && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent-flash/40 bg-accent-flash/10 px-3 py-2 text-xs font-bold text-foreground">
            <span>{siteFavNotice}</span>
            <div className="flex items-center gap-2">
              {!notificationsOptIn && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    void handleActivateNotifFromBanner();
                  }}
                >
                  Recibir notificaciones
                </Button>
              )}
              <button
                type="button"
                onClick={() => setSiteFavNotice(null)}
                aria-label="Cerrar aviso"
                className="cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Filtros rápidos locales */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-border bg-card/85 p-3">
          <span className="inline-flex items-center gap-1.5 pr-1 text-sm font-extrabold text-foreground">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            Filtros rápidos:
          </span>

          <QuickFilterButtons showReset={hasActiveFilters} />

          {!showAnchorsBar && zoneAnchors.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAnchorsBar(true)}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-border-subtle bg-card px-2.5 text-xs font-bold text-foreground hover:bg-muted"
            >
              <MapPin className="h-3.5 w-3.5 text-primary" />
              Puntos de referencia
            </button>
          )}

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted/70 px-2.5 py-1 text-xs font-bold text-muted-foreground">
              <strong className="font-mono text-foreground">{filteredBusinesses.length}</strong>{' '}
              {filteredBusinesses.length === 1 ? 'comercio' : 'comercios'}
              {' · '}
              <strong className="font-mono text-foreground">{filteredOffers.length}</strong>{' '}
              {filteredOffers.length === 1 ? 'oferta' : 'ofertas'}
            </span>
          </div>
        </div>

        {/* Puntos de referencia populares de la zona (cabecera fija + scroll) */}
        {zoneAnchors.length > 0 && showAnchorsBar && (
          <div className="relative max-h-[170px] overflow-y-auto rounded-2xl border border-border-subtle bg-card/80 px-3 pb-2.5">
            <div className="sticky top-0 z-20 -mx-3 mb-2 flex items-center justify-between gap-2 border-b border-border-subtle/70 bg-card/95 px-3 py-2 backdrop-blur-md">
              <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-foreground">
                <MapPin className="h-4 w-4 text-primary" />
                Puntos de referencia en {activeZone.short_name}:
              </span>
              <button
                type="button"
                onClick={() => {
                  resetFilters();
                  setShowAnchorsBar(false);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border-subtle bg-card px-2 py-1 text-xs font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Cerrar y limpiar filtros"
              >
                <X className="h-3.5 w-3.5" />
                Cerrar
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => toggleAnchorFilter('all')}
                className={`inline-flex h-7 cursor-pointer items-center rounded-full border px-2.5 text-xs font-bold transition-colors ${selectedAnchorIds.length === 0
                    ? 'border-border bg-asphalt text-asphalt-foreground'
                    : 'border-border-subtle bg-muted/70 text-foreground hover:bg-muted'
                  }`}
              >
                Todos
              </button>
              {zoneAnchors.map((anchor) => {
                const active = selectedAnchorIds.includes(anchor.id);
                return (
                  <button
                    key={anchor.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleAnchorFilter(anchor.id)}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-bold transition-colors ${active
                        ? 'border-border bg-primary text-primary-foreground'
                        : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                      }`}
                  >
                    <MapPin className={`h-3 w-3 ${active ? 'text-primary-foreground' : 'text-accent-flash'}`} />
                    {stripAnchorCode(anchor.name)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Radar GPS de Cuadra */}
        <RadarBanner />

        {/* Fila de filtros activos como badges con icono eliminar */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-primary/30 bg-primary/5 px-3 py-2">
            <span className="pr-1 text-sm font-extrabold text-foreground">Filtros activos:</span>
            {filters.query.trim() && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-bold text-foreground">
                Búsqueda: {filters.query.trim()}
                <button
                  type="button"
                  onClick={() => setFilter('query', '')}
                  aria-label="Eliminar filtro de búsqueda"
                  className="cursor-pointer rounded-full p-0.5 hover:bg-muted"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {selectedCategoryIds.map((catSlug) => (
              <span
                key={catSlug}
                className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/15 px-2.5 py-0.5 text-xs font-bold text-foreground"
              >
                {getCategoryShortLabel(catSlug)}
                <button
                  type="button"
                  onClick={() => toggleCategoryFilter(catSlug)}
                  aria-label={`Eliminar filtro de categoría ${getCategoryShortLabel(catSlug)}`}
                  className="cursor-pointer rounded-full p-0.5 hover:bg-muted"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            {filters.sector !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-bold text-foreground">
                {getSectorLabel(filters.sector)}
                <button
                  type="button"
                  onClick={() => setFilter('sector', 'all')}
                  aria-label="Eliminar filtro de sector"
                  className="cursor-pointer rounded-full p-0.5 hover:bg-muted"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {selectedAnchors.map((anchor) => (
              <span
                key={anchor.id}
                className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/15 px-2.5 py-0.5 text-xs font-bold text-foreground"
              >
                <MapPin className="h-3 w-3 text-primary" />
                {stripAnchorCode(anchor.name)}
                <button
                  type="button"
                  onClick={() => toggleAnchorFilter(anchor.id)}
                  aria-label={`Eliminar filtro ${stripAnchorCode(anchor.name)}`}
                  className="cursor-pointer rounded-full p-0.5 hover:bg-muted"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            {filters.paymentMethod !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-bold text-foreground">
                {getPaymentLabel(filters.paymentMethod)}
                <button
                  type="button"
                  onClick={() => setFilter('paymentMethod', 'all')}
                  aria-label="Eliminar filtro de método de pago"
                  className="cursor-pointer rounded-full p-0.5 hover:bg-muted"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {filters.onlyOpenNow && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-bold text-foreground">
                Abierto ahora
                <button
                  type="button"
                  onClick={() => setFilter('onlyOpenNow', false)}
                  aria-label="Eliminar filtro Abierto ahora"
                  className="cursor-pointer rounded-full p-0.5 hover:bg-muted"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {filters.onlyVerified && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-bold text-foreground">
                Verificados
                <button
                  type="button"
                  onClick={() => setFilter('onlyVerified', false)}
                  aria-label="Eliminar filtro Verificados"
                  className="cursor-pointer rounded-full p-0.5 hover:bg-muted"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {filters.onlyDelivery && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-bold text-foreground">
                Delivery
                <button
                  type="button"
                  onClick={() => setFilter('onlyDelivery', false)}
                  aria-label="Eliminar filtro Delivery"
                  className="cursor-pointer rounded-full p-0.5 hover:bg-muted"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-full border border-border-subtle bg-card px-2.5 py-0.5 text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              Limpiar todo
            </button>
          </div>
        )}
      </section>

      {/* Sección 2: OFERTAS CALIENTES HOY (Paginación de 10 en 10) */}
      <section ref={offersSectionRef} aria-labelledby="offers-heading" className="space-y-4 scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2
                id="offers-heading"
                className="font-display text-3xl font-black tracking-tight text-foreground uppercase sm:text-4xl"
              >
                Ofertas Calientes Hoy
              </h2>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-2 border-border bg-accent-flash text-accent-flash-foreground">
                <Flame className="h-5 w-5" />
              </span>
            </div>
            <p className="text-xs font-medium text-muted-foreground sm:text-sm">
              Promociones reales en {activeZone.short_name} ordenadas por prioridad VIP y Flash · Chatea directo o canjea.
            </p>
          </div>

          {filters.sector !== 'all' && (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground">
                Zona: {getSectorLabel(filters.sector)}
              </span>
            </div>
          )}
        </div>

        {loadingOffers ? (
          <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="urban-card h-68 animate-pulse rounded-2xl bg-card/70"
              />
            ))}
          </div>
        ) : filteredOffers.length === 0 ? (
          <div className="urban-card-sm rounded-2xl p-5 text-center text-sm text-muted-foreground">
            No hay ofertas activas con los filtros actuales.{' '}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="cursor-pointer font-bold text-primary underline"
              >
                Ver todas las ofertas de {activeZone.short_name}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {visibleOffers.map((offer) => (
                <OfferCard key={offer.id} offer={offer} />
              ))}
            </div>

            {/* Paginación al Pie a la Derecha */}
            <div className="flex flex-wrap items-center justify-between border-t border-border-subtle pt-3 text-xs gap-2">
              <span className="font-semibold text-muted-foreground">
                {filteredOffers.length} ofertas · Página {safeOffersPage} de {totalOffersPages}
              </span>
              <SectionPagination
                currentPage={safeOffersPage}
                totalPages={totalOffersPages}
                onPageChange={handleOffersPageChange}
                variant="footer"
              />
            </div>
          </div>
        )}
      </section>

      {/* Sección 3: COMERCIOS Y TALLERES VERIFICADOS (Paginación de 20 en 20) */}
      <section ref={verifiedSectionRef} aria-labelledby="businesses-heading" className="space-y-4 scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="businesses-heading"
              className="font-display text-3xl font-black tracking-tight text-foreground uppercase sm:text-4xl"
            >
              Comercios y Talleres Verificados
            </h2>
            <p className="text-xs font-medium text-muted-foreground sm:text-sm">
              Mostrando <strong className="text-foreground">{visibleVerified.length}</strong> de{' '}
              <strong className="text-foreground">{totalVerifiedInZone}</strong>{' '}
              {verifiedCategoryPhrase}
              {activeFilterDetails} {activeZone.name}.
            </p>
          </div>
        </div>

        {loadingBusinesses ? (
          <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div
                key={n}
                className="urban-card h-68 animate-pulse rounded-2xl bg-card/70"
              />
            ))}
          </div>
        ) : verifiedBusinesses.length === 0 && unverifiedBusinesses.length === 0 ? (
          <div className="urban-card rounded-2xl p-8 text-center">
            <p className="font-display text-2xl font-extrabold uppercase text-foreground">
              No conseguimos locales con ese filtro
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Prueba buscando otro producto, servicio o limpia los filtros activos.
            </p>
            <Button variant="primary" className="mt-4" onClick={resetFilters}>
              Ver todo {activeZone.short_name}
            </Button>
          </div>
        ) : verifiedBusinesses.length === 0 ? (
          <div className="urban-card-sm rounded-2xl p-5 text-center text-sm text-muted-foreground">
            No hay {verifiedCategoryPhrase} con ese filtro, revisa el Directorio Comunitario abajo.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {visibleVerified.map((biz) => (
                <BusinessCard key={biz.id} business={biz} />
              ))}
            </div>

            {/* Paginación al Pie a la Derecha */}
            <div className="flex flex-wrap items-center justify-between border-t border-border-subtle pt-3 text-xs gap-2">
              <span className="font-semibold text-muted-foreground">
                {verifiedBusinesses.length} comercios verificados · Página {safeVerifiedPage} de {totalVerifiedPages}
              </span>
              <SectionPagination
                currentPage={safeVerifiedPage}
                totalPages={totalVerifiedPages}
                onPageChange={handleVerifiedPageChange}
                variant="footer"
              />
            </div>
          </div>
        )}
      </section>

      {/* Sección 4: DIRECTORIO COMUNITARIO (COMERCIOS ESTÁNDAR / GRATIS — Paginación de 50 en 50) */}
      {!filters.onlyVerified && unverifiedBusinesses.length > 0 && (
        <section ref={communitySectionRef} aria-labelledby="community-heading" className="space-y-4 scroll-mt-20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="community-heading"
                  className="font-display text-2xl font-black tracking-tight text-foreground uppercase sm:text-3xl"
                >
                  Directorio Comunitario ({activeZone.short_name})
                </h2>
                <span className="inline-flex h-7 items-center rounded-md border border-border-subtle bg-muted/70 px-2 font-mono text-[10px] font-black uppercase text-muted-foreground">
                  Estándar
                </span>
              </div>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Comercios y oficios registrados de la comunidad · Fichas de contacto telefónico directo.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {visibleCommunity.map((biz) => (
                <CompactBusinessCard
                  key={biz.id}
                  business={biz}
                  zoneLogoUrl={activeZoneLogoUrl}
                />
              ))}
            </div>

            {/* Paginación al Pie a la Derecha */}
            <div className="flex flex-wrap items-center justify-between border-t border-border-subtle pt-3 text-xs gap-2">
              <span className="font-semibold text-muted-foreground">
                {unverifiedBusinesses.length} locales comunitarios · Página {safeCommunityPage} de {totalCommunityPages}
              </span>
              <SectionPagination
                currentPage={safeCommunityPage}
                totalPages={totalCommunityPages}
                onPageChange={handleCommunityPageChange}
                variant="footer"
              />
            </div>
          </div>
        </section>
      )}

      {/* Sección 5: RESULTADOS EN ZONAS ALEDAÑAS (cuando hay búsqueda semántica activa) */}
      {nearbyZoneMatches.length > 0 && (
        <section aria-labelledby="nearby-zones-heading" className="space-y-4 rounded-2xl border-2 border-primary/30 bg-background-elevated/70 p-4 sm:p-5">
          <div>
            <h2
              id="nearby-zones-heading"
              className="font-display text-xl font-black tracking-tight text-foreground uppercase sm:text-2xl"
            >
              También se consiguió en otras zonas cercanas
            </h2>
            <p className="text-xs text-muted-foreground">
              Coincidencias para &ldquo;{normalizedQuery}&rdquo; en zonas vecinas a {activeZone.short_name}.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
            {nearbyZoneMatches.map(({ business, zone, distanceKm }) => {
              const zoneUrl = resolveZoneRedirectUrl(zone);
              return (
                <div key={business.id} className="flex flex-col gap-1.5">
                  <CompactBusinessCard
                    business={business}
                    zoneLogoUrl={zone.logo_url}
                  />
                  {zoneUrl && (
                    <a
                      href={zoneUrl}
                      className="inline-flex items-center justify-between rounded-xl border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-extrabold text-primary transition-colors hover:bg-primary/20"
                    >
                      <span>Ver en {zone.name}</span>
                      <span className="font-mono text-[10px]">~{distanceKm} km →</span>
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
