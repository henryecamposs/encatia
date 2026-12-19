// Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas)
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigationType } from 'react-router-dom';
import {
  ArrowUp,
  Bell,
  Building2,
  Bus,
  Car,
  ChevronLeft,
  ChevronRight,
  Cog,
  Flame,
  Fuel,
  Gamepad2,
  Heart,
  Home as HomeIcon,
  LayoutGrid,
  MapPin,
  Mic,
  Pill,
  RotateCcw,
  Scissors,
  Search,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  UtensilsCrossed,
  Wrench,
  X,
} from 'lucide-react';
import {
  EMPTY_ZONE_PLACEHOLDER,
  getCategoryShortLabel,
  getPaymentLabel,
  getSectorLabel,
  getSectorShortLabel,
} from '@/domain/constants';
import { haversineMeters, resolveZoneRedirectUrl, stripSystemGeoCodes } from '@/domain/geo-scanner';
import {
  businessHasValidPhone,
  shouldHideLocationPublicly,
} from '@/domain/location-hygiene';
import {
  buildRelatedTagSuggestions,
  detectSearchIntent,
  extractPriceNumber,
  findNearbyZoneSemanticMatches,
  matchesOfferSemanticQuery,
  offerHasNoInitial,
  scoreBusinessSemanticMatch,
} from '@/domain/semantic-search';
import { appendUtmToUrl } from '@/domain/message-templates';
import {
  activateSiteNotifications,
  promptInstallOrBookmarkSite,
  trackUserActivity,
} from '@/domain/user-analytics';
import type { Business, BusinessCategory } from '@/domain/types';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { isBusinessOpenNow } from '@/domain/time-caracas';
import { buildHomeSeo } from '@/domain/seo';
import { SeoHead } from '@/components/seo/SeoHead';
import {
  useBusinesses,
  useGeoAnchors,
  usePublicidades,
  useRankedOffers,
  useResolvedTenant,
  useResolvedZone,
  useSectionBanners,
  useVerifiedBusinesses,
  useZones,
} from '@/data/queries';
import {
  buildRowAlignedCommunityEntries,
  createDefaultSectionBanners,
  filterActivePublicidades,
  resolvePublicidadBusiness,
} from '@/data/seed-ads';
import {
  loadLastSavedDeviceLocation,
  saveDeviceLocationIfStale,
} from '@/domain/location-storage';
import { type SearchSortMode, useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { AdHeroCarousel } from './AdHeroCarousel';
import { BusinessCard } from './BusinessCard';
import { CompactBusinessCard } from './CompactBusinessCard';
import { ContactNewsletterSection } from './ContactNewsletterSection';
import {
  CompactBusinessCardSkeleton,
  OfferCardSkeleton,
} from './DirectorySkeletons';
import {
  CategoryFilterPills,
  LandmarkFilterButton,
  QuickFilterButtons,
} from './DirectoryFiltersControls';
import { InlineAdBanner } from './InlineAdBanner';
import { OfferCard } from './OfferCard';
import { SectionHeaderBanner } from './SectionHeaderBanner';
import { RadarBanner } from '@/features/radar/RadarBanner';

const OFFERS_PAGE_SIZE = 25;
const OFFERS_AUTO_BATCH_CAP = 50;
const VERIFIED_PAGE_SIZE = 25;
const VERIFIED_AUTO_BATCH_CAP = 50;
const COMMUNITY_PAGE_SIZE = 25;
const COMMUNITY_AUTO_BATCH_CAP = 100;
const SEARCH_BATCH_SIZE = 25;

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

const EXPLORE_VIRTUAL_CATEGORY_KEYWORDS: Record<string, string> = {
  transporte: 'transporte',
  malls: 'centro comercial',
  gasolina: 'gasolinera',
  ocio: 'recreacion',
};

const EXPLORE_CATEGORY_TILES: Array<{
  id: string;
  category: BusinessCategory;
  label: string;
  fullTitle: string;
  icon: typeof UtensilsCrossed;
  bg: string;
  color: string;
}> = [
  { id: 'comida', category: 'comida', label: 'Comida', fullTitle: 'Comida y panaderías', icon: UtensilsCrossed, bg: 'bg-[#ffe1d5]', color: 'text-orange-cta' },
  { id: 'belleza', category: 'barberias-estetica', label: 'Belleza', fullTitle: 'Barberías y estética', icon: Scissors, bg: 'bg-[#fde3ec]', color: 'text-[#b41e57]' },
  { id: 'auto', category: 'talleres', label: 'Auto', fullTitle: 'Talleres y automotriz', icon: Car, bg: 'bg-[#dcebff]', color: 'text-[#165fae]' },
  { id: 'salud', category: 'salud-farmacia', label: 'Salud', fullTitle: 'Salud y farmacias', icon: Pill, bg: 'bg-[#d9f1e7]', color: 'text-success' },
  { id: 'hogar', category: 'hogar-servicios', label: 'Hogar', fullTitle: 'Servicios del hogar', icon: HomeIcon, bg: 'bg-[#fff0c2]', color: 'text-[#8a5a00]' },
  { id: 'tiendas', category: 'comercio-general', label: 'Tiendas', fullTitle: 'Comercio y tiendas', icon: ShoppingBag, bg: 'bg-[#d8f0f2]', color: 'text-[#0b6670]' },
  { id: 'servicios', category: 'tecnicos-reparacion', label: 'Servicios', fullTitle: 'Técnicos y servicios', icon: Wrench, bg: 'bg-[#ece4ff]', color: 'text-[#5b21b6]' },
  { id: 'repuestos', category: 'repuestos', label: 'Repuestos', fullTitle: 'Repuestos y ferretería', icon: Cog, bg: 'bg-[#ffebd6]', color: 'text-[#9a3412]' },
  { id: 'transporte', category: 'transporte', label: 'Transp.', fullTitle: 'Transporte, fletes y grúas', icon: Bus, bg: 'bg-[#ddf0ff]', color: 'text-[#0369a1]' },
  { id: 'malls', category: 'malls', label: 'Malls', fullTitle: 'Centros comerciales', icon: Building2, bg: 'bg-[#ffe5ea]', color: 'text-[#9f1239]' },
  { id: 'gasolina', category: 'gasolina', label: 'Gasolina', fullTitle: 'Estaciones de servicio', icon: Fuel, bg: 'bg-[#e3f6d5]', color: 'text-[#3f6212]' },
  { id: 'ocio', category: 'ocio', label: 'Ocio', fullTitle: 'Recreación y entretenimiento', icon: Gamepad2, bg: 'bg-[#fff3d6]', color: 'text-[#a16207]' },
  { id: 'otros', category: 'otros', label: 'Otros', fullTitle: 'Otros comercios y rubros', icon: LayoutGrid, bg: 'bg-[#edece8]', color: 'text-[#475569]' },
];

function matchesExploreCategorySet(
  biz: Pick<Business, 'name' | 'category' | 'sector' | 'landmark_reference'> &
    Partial<Pick<Business, 'tags' | 'tagline' | 'description' | 'services'>>,
  catSet: Set<string>,
): boolean {
  if (catSet.size === 0) return true;
  if (catSet.has(biz.category)) return true;
  if (catSet.has('otros') && !CORE_EXPLORE_CATEGORY_SLUGS.has(biz.category)) return true;
  for (const catKey of catSet) {
    const kw = EXPLORE_VIRTUAL_CATEGORY_KEYWORDS[catKey];
    if (kw && scoreBusinessSemanticMatch({ description: '', tagline: '', ...biz } as Business, kw) > 0) {
      return true;
    }
  }
  return false;
}

const CORE_EXPLORE_CATEGORY_SLUGS = new Set<string>([
  'comida',
  'barberias-estetica',
  'talleres',
  'salud-farmacia',
  'hogar-servicios',
  'comercio-general',
  'tecnicos-reparacion',
  'repuestos',
]);

export function HomePage() {
  const filters = useAppStore((s) => s.filters);
  const resetFilters = useAppStore((s) => s.resetFilters);
  const activeZoneSlug = useAppStore((s) => s.activeZoneSlug);
  const activeStateSlug = useAppStore((s) => s.activeStateSlug);
  const stateHeaderZoneFilter = useAppStore((s) => s.stateHeaderZoneFilter);
  const theme = useAppStore((s) => s.theme);
  const searchViewMode = useAppStore((s) => s.searchViewMode);
  const setSearchViewMode = useAppStore((s) => s.setSearchViewMode);
  const searchSort = useAppStore((s) => s.searchSort);
  const setSearchSort = useAppStore((s) => s.setSearchSort);
  const openRadarDrawer = useAppStore((s) => s.openRadarDrawer);
  const hiddenLocationTerms = useAppStore((s) => s.hiddenLocationTerms);
  const hideNoPhonePublic = useAppStore((s) => s.hideNoPhonePublic);
  const hideLowConfidencePublic = useAppStore((s) => s.hideLowConfidencePublic);
  const setFilter = useAppStore((s) => s.setFilter);
  const toggleCategoryFilter = useAppStore((s) => s.toggleCategoryFilter);
  const toggleAnchorFilter = useAppStore((s) => s.toggleAnchorFilter);
  const siteFavorited = useAppStore((s) => s.siteFavorited);
  const toggleSiteFavorite = useAppStore((s) => s.toggleSiteFavorite);
  const notificationsOptIn = useAppStore((s) => s.notificationsOptIn);
  const setNotificationsOptIn = useAppStore((s) => s.setNotificationsOptIn);
  const setNotifMenuOpen = useAppStore((s) => s.setNotifMenuOpen);
  const addNotification = useAppStore((s) => s.addNotification);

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

  const zoneFilterId = isAllZonesMode || isStateHubMode ? undefined : activeZone.id || undefined;
  const { data: allPublicidades = [] } = usePublicidades(zoneFilterId);
  const {
    data: rankedOffers = [],
    isLoading: loadingOffers,
    isError: errorOffers,
    refetch: refetchOffers,
  } = useRankedOffers();
  const {
    data: verifiedBusinessesFast = [],
    isLoading: loadingVerified,
  } = useVerifiedBusinesses(zoneFilterId);
  const {
    data: fullBusinesses = [],
    isLoading: loadingFullBusinesses,
    isError: errorBusinesses,
    refetch: refetchBusinesses,
  } = useBusinesses(false, zoneFilterId, !loadingOffers && !loadingVerified);
  const loadingBusinesses = loadingVerified || (loadingFullBusinesses && fullBusinesses.length === 0);
  const businesses = useMemo(
    () => (fullBusinesses.length > 0 ? fullBusinesses : verifiedBusinessesFast),
    [fullBusinesses, verifiedBusinessesFast],
  );
  const { data: sectionBannersList = [] } = useSectionBanners();
  const sectionBanners = useMemo(() => {
    const defaults = createDefaultSectionBanners();
    for (const item of sectionBannersList) {
      defaults[item.section_key] = item;
    }
    return defaults;
  }, [sectionBannersList]);

  const [siteFavNotice, setSiteFavNotice] = useState<string | null>(null);
  const siteFavTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mobileQuery, setMobileQuery] = useState(filters.query);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(() => {
    const saved = loadLastSavedDeviceLocation();
    return saved ? { lat: saved.lat, lng: saved.lng } : null;
  });
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const lastExternalQueryRef = useRef(filters.query);
  const lastTrackedSearchKeyRef = useRef<string>('');
  const mobileDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sincroniza solo cuando filters.query cambia desde fuera (ej. sugerencias o limpiar filtros), sin pisar escritura rápida
  useEffect(() => {
    if (filters.query !== lastExternalQueryRef.current) {
      lastExternalQueryRef.current = filters.query;
      setMobileQuery(filters.query);
    }
  }, [filters.query]);

  useEffect(() => {
    return () => {
      if (mobileDebounceRef.current !== null) clearTimeout(mobileDebounceRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.geolocation) {
      return;
    }
    const timer = window.setTimeout(() => {
      const readLocation = () => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            setUserCoords(next);
            saveDeviceLocationIfStale(next.lat, next.lng);
          },
          () => {
            // Mantiene la última ubicación guardada en storage o centro de zona
          },
          { enableHighAccuracy: false, maximumAge: 15 * 60 * 1000, timeout: 6000 },
        );
      };

      if (navigator.permissions?.query) {
        navigator.permissions
          .query({ name: 'geolocation' })
          .then((status) => {
            if (status.state === 'granted') readLocation();
          })
          .catch(() => undefined);
      }
    }, 1600);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!filters.nearMe) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(next);
        saveDeviceLocationIfStale(next.lat, next.lng, true);
      },
      () => {
        // Fallback a la última ubicación guardada o centro de la zona activa
      },
      { enableHighAccuracy: false, maximumAge: 120_000, timeout: 8000 },
    );
  }, [filters.nearMe]);

  const originCoords = useMemo(() => {
    if (userCoords) return userCoords;
    if (
      typeof activeZone.center_lat === 'number' &&
      typeof activeZone.center_lng === 'number'
    ) {
      return { lat: activeZone.center_lat, lng: activeZone.center_lng };
    }
    return null;
  }, [userCoords, activeZone.center_lat, activeZone.center_lng]);

  const sortAdsByNearest = (adsList: typeof allPublicidades) => {
    if (!originCoords) return adsList;
    return [...adsList].sort((a, b) => {
      const bizA = resolvePublicidadBusiness(a, businesses);
      const bizB = resolvePublicidadBusiness(b, businesses);
      const distA =
        bizA && typeof bizA.latitude === 'number' && typeof bizA.longitude === 'number'
          ? haversineMeters(originCoords.lat, originCoords.lng, bizA.latitude, bizA.longitude)
          : Number.POSITIVE_INFINITY;
      const distB =
        bizB && typeof bizB.latitude === 'number' && typeof bizB.longitude === 'number'
          ? haversineMeters(originCoords.lat, originCoords.lng, bizB.latitude, bizB.longitude)
          : Number.POSITIVE_INFINITY;
      if (distA !== distB) return distA - distB;
      return b.priority_weight - a.priority_weight;
    });
  };

  const heroAds = useMemo(
    () =>
      sortAdsByNearest(
        filterActivePublicidades(
          allPublicidades,
          isAllZonesMode || isStateHubMode ? undefined : activeZone.id || undefined,
          'hero',
        ),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allPublicidades, isAllZonesMode, isStateHubMode, activeZone.id, originCoords, businesses],
  );
  const inlineAds = useMemo(
    () =>
      sortAdsByNearest(
        filterActivePublicidades(
          allPublicidades,
          isAllZonesMode || isStateHubMode ? undefined : activeZone.id || undefined,
          'inline',
        ),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allPublicidades, isAllZonesMode, isStateHubMode, activeZone.id, originCoords, businesses],
  );
  const twoColSectionAds = useMemo(() => {
    const preferred = inlineAds.filter((a) => (a.col_span ?? 4) === 2);
    const pool = preferred.length >= 2 ? preferred : inlineAds;
    return pool.slice(0, 2);
  }, [inlineAds]);

  const distanceTo = (lat?: number, lng?: number): number | null => {
    if (!originCoords || typeof lat !== 'number' || typeof lng !== 'number') return null;
    return haversineMeters(originCoords.lat, originCoords.lng, lat, lng);
  };

  const formatDistance = (meters: number | null): string | null => {
    if (meters === null) return null;
    if (meters < 1000) return `a ${Math.max(10, Math.round(meters / 10) * 10)} m`;
    return `a ${(meters / 1000).toFixed(1)} km`;
  };

  const handleVoiceSearch = () => {
    type SpeechRecognitionLike = {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      start: () => void;
    };
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      mobileSearchInputRef.current?.focus();
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = 'es-VE';
      rec.interimResults = false;
      rec.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript ?? '';
        if (transcript.trim()) {
          setMobileQuery(transcript);
          setFilter('query', transcript);
          setSearchViewMode(true);
        }
      };
      rec.start();
    } catch {
      mobileSearchInputRef.current?.focus();
    }
  };

  const applySuggestion = (suggestion: string) => {
    setMobileQuery(suggestion);
    setFilter('query', suggestion);
    setSearchViewMode(true);
    const clean = suggestion.trim();
    if (clean.length >= 2) {
      lastTrackedSearchKeyRef.current = `${activeZone.id}|${clean.toLowerCase()}`;
      trackUserActivity({
        eventType: 'search_performed',
        stateId: tenant?.activeState?.id ?? null,
        zoneId: activeZone.id || null,
        sectorSlug: filters.sector !== 'all' ? filters.sector : null,
        searchQuery: clean,
        filtersSnapshot: { ...filters, query: clean } as unknown as Record<string, unknown>,
        metadata: {
          source: 'suggestion_chip',
          category: filters.category,
          sector: filters.sector,
          businesses_found: filteredBusinesses.length,
          offers_found: filteredOffers.length,
          results_total: filteredBusinesses.length + filteredOffers.length,
          zero_results: filteredBusinesses.length + filteredOffers.length === 0,
        },
      });
    }
  };

  const clearSearch = () => {
    lastTrackedSearchKeyRef.current = '';
    setMobileQuery('');
    setFilter('query', '');
    setSearchViewMode(false);
  };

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

  const navigationType = useNavigationType();
  const [offersVisibleCount, setOffersVisibleCount] = useState(OFFERS_PAGE_SIZE);
  const [offersAutoCap, setOffersAutoCap] = useState(OFFERS_AUTO_BATCH_CAP);
  const [verifiedVisibleCount, setVerifiedVisibleCount] = useState(VERIFIED_PAGE_SIZE);
  const [verifiedAutoCap, setVerifiedAutoCap] = useState(VERIFIED_AUTO_BATCH_CAP);
  const offersSentinelRef = useRef<HTMLDivElement>(null);
  const verifiedSentinelRef = useRef<HTMLDivElement>(null);
  const [communityVisibleCount, setCommunityVisibleCount] = useState(() => {
    if (typeof window === 'undefined' || !window.sessionStorage) return COMMUNITY_PAGE_SIZE;
    try {
      const raw = window.sessionStorage.getItem('encatia_home_community_state_v1');
      if (!raw) return COMMUNITY_PAGE_SIZE;
      const parsed = JSON.parse(raw) as { visible?: number };
      return typeof parsed.visible === 'number' && parsed.visible >= COMMUNITY_PAGE_SIZE
        ? parsed.visible
        : COMMUNITY_PAGE_SIZE;
    } catch {
      return COMMUNITY_PAGE_SIZE;
    }
  });
  const [communityAutoCap, setCommunityAutoCap] = useState(() => {
    if (typeof window === 'undefined' || !window.sessionStorage) return COMMUNITY_AUTO_BATCH_CAP;
    try {
      const raw = window.sessionStorage.getItem('encatia_home_community_state_v1');
      if (!raw) return COMMUNITY_AUTO_BATCH_CAP;
      const parsed = JSON.parse(raw) as { cap?: number };
      return typeof parsed.cap === 'number' && parsed.cap >= COMMUNITY_AUTO_BATCH_CAP
        ? parsed.cap
        : COMMUNITY_AUTO_BATCH_CAP;
    } catch {
      return COMMUNITY_AUTO_BATCH_CAP;
    }
  });
  const [searchVisibleCount, setSearchVisibleCount] = useState(SEARCH_BATCH_SIZE);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const communitySentinelRef = useRef<HTMLDivElement>(null);
  const isFirstFilterEffectRef = useRef(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    try {
      window.sessionStorage.setItem(
        'encatia_home_community_state_v1',
        JSON.stringify({ visible: communityVisibleCount, cap: communityAutoCap }),
      );
    } catch {
      // ignore storage restrictions
    }
  }, [communityVisibleCount, communityAutoCap]);

  useEffect(() => {
    if (isFirstFilterEffectRef.current) {
      isFirstFilterEffectRef.current = false;
      if (navigationType === 'POP') return;
    }
    setOffersVisibleCount(OFFERS_PAGE_SIZE);
    setOffersAutoCap(OFFERS_AUTO_BATCH_CAP);
    setVerifiedVisibleCount(VERIFIED_PAGE_SIZE);
    setVerifiedAutoCap(VERIFIED_AUTO_BATCH_CAP);
    setCommunityVisibleCount(COMMUNITY_PAGE_SIZE);
    setCommunityAutoCap(COMMUNITY_AUTO_BATCH_CAP);
    setSearchVisibleCount(SEARCH_BATCH_SIZE);
    if (filters.query.trim().length > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [filters, activeZone.id, navigationType]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => setShowBackToTop(window.scrollY > 1200);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const activeZoneLogoUrl = activeZone?.logo_url
    ? theme === 'dark'
      ? activeZone.logo_url.replace('-light.svg', '-dark.svg')
      : activeZone.logo_url.replace('-dark.svg', '-light.svg')
    : undefined;

  const { data: allZones = [] } = useZones();
  const normalizedQuery = filters.query.trim();
  const hasSemanticQuery = normalizedQuery.length >= 2;
  const searchIntent = useMemo(() => detectSearchIntent(normalizedQuery), [normalizedQuery]);
  const isSearchFocusedView = hasSemanticQuery || searchViewMode;
  const activeExploreTile = useMemo(
    () =>
      EXPLORE_CATEGORY_TILES.find(
        (t) => selectedCategoryIds.length === 1 && selectedCategoryIds[0] === t.category,
      ) ?? null,
    [selectedCategoryIds],
  );

  const { data: allHubBusinesses = [] } = useBusinesses(false, undefined);

  const filteredOffers = useMemo(() => {
    const catSet = new Set(selectedCategoryIds);
    const list = rankedOffers.filter((offer) => {
      if (allowedZoneIds && !allowedZoneIds.has(offer.business.zone_id ?? 'zone-catia')) {
        return false;
      }
      if (filters.sector !== 'all' && offer.business.sector !== filters.sector) {
        return false;
      }
      if (catSet.size > 0 && !matchesExploreCategorySet(offer.business, catSet)) {
        return false;
      }
      if (selectedAnchors.length > 0) {
        const refLower = (offer.business.landmark_reference ?? '').toLowerCase();
        const matchesAnyAnchor = selectedAnchors.some((anchor) =>
          refLower.includes(stripSystemGeoCodes(anchor.name).toLowerCase()),
        );
        if (!matchesAnyAnchor) return false;
      }
      if (
        filters.paymentMethod !== 'all' &&
        !offer.business.payment_methods.includes(filters.paymentMethod)
      ) {
        return false;
      }
      if (filters.onlyOpenNow && !isBusinessOpenNow(offer.business.schedule)) {
        return false;
      }
      if (filters.onlyVerified && !offer.business.is_verified) {
        return false;
      }
      if (filters.onlyCommunity && offer.business.is_verified) {
        return false;
      }
      if (filters.onlyVip && offer.business.plan !== 'vip') {
        return false;
      }
      if (filters.onlyNoInitial && !offerHasNoInitial(offer)) {
        return false;
      }
      if (filters.onlyDiscounted && !offer.badge_label && !offer.price_label) {
        return false;
      }
      if (hasSemanticQuery && !matchesOfferSemanticQuery(offer, normalizedQuery)) {
        return false;
      }
      return true;
    });

    const distanceOf = (offer: (typeof list)[number]) => {
      const { latitude, longitude } = offer.business;
      if (!originCoords || typeof latitude !== 'number' || typeof longitude !== 'number') {
        return Number.POSITIVE_INFINITY;
      }
      return haversineMeters(originCoords.lat, originCoords.lng, latitude, longitude);
    };

    if (searchSort === 'cheapest' || searchIntent.prefersCheapest) {
      list.sort((a, b) => {
        const pa = extractPriceNumber(a.price_label) ?? Number.POSITIVE_INFINITY;
        const pb = extractPriceNumber(b.price_label) ?? Number.POSITIVE_INFINITY;
        if (pa !== pb) return pa - pb;
        return distanceOf(a) - distanceOf(b);
      });
    } else if (searchSort === 'rating') {
      list.sort(
        (a, b) =>
          (b.business.baseline_rating ?? 0) - (a.business.baseline_rating ?? 0),
      );
    } else if (originCoords) {
      list.sort((a, b) => {
        const boostDiff = (b.is_boosted ? 1 : 0) - (a.is_boosted ? 1 : 0);
        if (!filters.nearMe && searchSort !== 'nearest' && boostDiff !== 0) {
          return boostDiff;
        }
        const distDiff = distanceOf(a) - distanceOf(b);
        if (distDiff !== 0) return distDiff;
        return (b.priority_weight ?? 0) - (a.priority_weight ?? 0);
      });
    }

    return list;
  }, [
    rankedOffers,
    allowedZoneIds,
    filters.sector,
    filters.paymentMethod,
    filters.onlyOpenNow,
    filters.onlyVerified,
    filters.onlyCommunity,
    filters.onlyVip,
    filters.onlyNoInitial,
    filters.onlyDiscounted,
    filters.nearMe,
    selectedCategoryIds,
    selectedAnchors,
    originCoords,
    hasSemanticQuery,
    normalizedQuery,
    searchSort,
    searchIntent.prefersCheapest,
  ]);

  const filteredBusinesses = useMemo(() => {
    const catSet = new Set(selectedCategoryIds);
    const list: Array<{ biz: (typeof businesses)[number]; score: number }> = [];
    for (const biz of businesses) {
      if (allowedZoneIds && !allowedZoneIds.has(biz.zone_id ?? 'zone-catia')) continue;
      if (
        shouldHideLocationPublicly(biz, {
          hideNoPhonePublic,
          hideLowConfidencePublic,
          hiddenLocationTerms,
        })
      ) {
        continue;
      }
      if (filters.onlyWithPhone && !biz.is_verified && !businessHasValidPhone(biz)) continue;
      if (filters.sector !== 'all' && biz.sector !== filters.sector) continue;
      if (catSet.size > 0 && !matchesExploreCategorySet(biz, catSet)) continue;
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
      if (filters.onlyCommunity && biz.is_verified) continue;
      if (filters.onlyVip && biz.plan !== 'vip') continue;
      if (filters.onlyNoInitial && !biz.payment_methods.includes('cashea')) continue;
      if (filters.onlyDelivery && !biz.has_delivery) continue;
      if (
        filters.onlyDiscounted &&
        !rankedOffers.some((offer) => offer.business_id === biz.id)
      ) {
        continue;
      }

      const score = hasSemanticQuery ? scoreBusinessSemanticMatch(biz, normalizedQuery) : 1;
      if (score <= 0) continue;
      list.push({ biz, score });
    }

    const distanceOf = (biz: (typeof list)[number]['biz']) => {
      if (!originCoords || typeof biz.latitude !== 'number' || typeof biz.longitude !== 'number') {
        return Number.POSITIVE_INFINITY;
      }
      return haversineMeters(originCoords.lat, originCoords.lng, biz.latitude, biz.longitude);
    };

    if (searchSort === 'rating') {
      list.sort(
        (a, b) => (b.biz.baseline_rating ?? 0) - (a.biz.baseline_rating ?? 0),
      );
    } else if ((filters.nearMe || searchSort === 'nearest') && originCoords && !hasSemanticQuery) {
      list.sort((a, b) => distanceOf(a.biz) - distanceOf(b.biz));
    } else if (hasSemanticQuery) {
      list.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return distanceOf(a.biz) - distanceOf(b.biz);
      });
    }
    return list.map((item) => item.biz);
  }, [
    businesses,
    allowedZoneIds,
    filters.sector,
    selectedCategoryIds,
    selectedAnchors,
    filters.paymentMethod,
    filters.onlyOpenNow,
    filters.onlyVerified,
    filters.onlyCommunity,
    filters.onlyVip,
    filters.onlyNoInitial,
    filters.onlyWithPhone,
    filters.onlyDelivery,
    filters.onlyDiscounted,
    filters.nearMe,
    hideNoPhonePublic,
    hideLowConfidencePublic,
    hiddenLocationTerms,
    rankedOffers,
    originCoords,
    hasSemanticQuery,
    normalizedQuery,
    searchSort,
  ]);

  const totalZoneBusinessesCount = useMemo(() => {
    let total = 0;
    for (const biz of businesses) {
      if (allowedZoneIds && !allowedZoneIds.has(biz.zone_id ?? 'zone-catia')) continue;
      if (
        shouldHideLocationPublicly(biz, {
          hideNoPhonePublic,
          hideLowConfidencePublic,
          hiddenLocationTerms,
        })
      ) {
        continue;
      }
      total += 1;
    }
    return total;
  }, [
    businesses,
    allowedZoneIds,
    hideNoPhonePublic,
    hideLowConfidencePublic,
    hiddenLocationTerms,
  ]);

  const exploreTileCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    const baseMatched: typeof businesses = [];
    for (const biz of businesses) {
      if (allowedZoneIds && !allowedZoneIds.has(biz.zone_id ?? 'zone-catia')) continue;
      if (
        shouldHideLocationPublicly(biz, {
          hideNoPhonePublic,
          hideLowConfidencePublic,
          hiddenLocationTerms,
        })
      ) {
        continue;
      }
      if (filters.onlyWithPhone && !biz.is_verified && !businessHasValidPhone(biz)) continue;
      if (filters.sector !== 'all' && biz.sector !== filters.sector) continue;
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
      if (filters.onlyCommunity && biz.is_verified) continue;
      if (filters.onlyVip && biz.plan !== 'vip') continue;
      if (filters.onlyNoInitial && !biz.payment_methods.includes('cashea')) continue;
      if (filters.onlyDelivery && !biz.has_delivery) continue;
      if (
        filters.onlyDiscounted &&
        !rankedOffers.some((offer) => offer.business_id === biz.id)
      ) {
        continue;
      }
      if (hasSemanticQuery && scoreBusinessSemanticMatch(biz, normalizedQuery) <= 0) continue;
      baseMatched.push(biz);
    }

    for (const tile of EXPLORE_CATEGORY_TILES) {
      const tileSet = new Set([tile.category]);
      counts[tile.id] = baseMatched.filter((b) => matchesExploreCategorySet(b, tileSet)).length;
    }
    return counts;
  }, [
    businesses,
    allowedZoneIds,
    hideNoPhonePublic,
    hideLowConfidencePublic,
    hiddenLocationTerms,
    filters.onlyWithPhone,
    filters.sector,
    selectedAnchors,
    filters.paymentMethod,
    filters.onlyOpenNow,
    filters.onlyVerified,
    filters.onlyCommunity,
    filters.onlyVip,
    filters.onlyNoInitial,
    filters.onlyDelivery,
    filters.onlyDiscounted,
    rankedOffers,
    hasSemanticQuery,
    normalizedQuery,
  ]);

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
  const unverifiedBusinesses = useMemo(() => {
    const list = filteredBusinesses.filter((b) => !b.is_verified);
    if (!originCoords || searchSort === 'rating') return list;
    return [...list].sort((a, b) => {
      const distA =
        typeof a.latitude === 'number' && typeof a.longitude === 'number'
          ? haversineMeters(originCoords.lat, originCoords.lng, a.latitude, a.longitude)
          : Number.POSITIVE_INFINITY;
      const distB =
        typeof b.latitude === 'number' && typeof b.longitude === 'number'
          ? haversineMeters(originCoords.lat, originCoords.lng, b.latitude, b.longitude)
          : Number.POSITIVE_INFINITY;
      return distA - distB;
    });
  }, [filteredBusinesses, originCoords, searchSort]);

  const activeOffersCountByBiz = useMemo(() => {
    const map = new Map<string, number>();
    for (const offer of rankedOffers) {
      map.set(offer.business_id, (map.get(offer.business_id) ?? 0) + 1);
    }
    return map;
  }, [rankedOffers]);

  const visibleOffers = useMemo(
    () => filteredOffers.slice(0, offersVisibleCount),
    [filteredOffers, offersVisibleCount],
  );
  const hasMoreOffers = visibleOffers.length < filteredOffers.length;
  const isAtOffersAutoCap = offersVisibleCount >= offersAutoCap;

  useEffect(() => {
    if (!hasMoreOffers || isAtOffersAutoCap) return;
    const node = offersSentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setOffersVisibleCount((prev) =>
            Math.min(prev + OFFERS_PAGE_SIZE, offersAutoCap, filteredOffers.length),
          );
        }
      },
      { rootMargin: '240px 0px' },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [hasMoreOffers, isAtOffersAutoCap, offersAutoCap, filteredOffers.length]);

  const relatedSuggestions = useMemo(
    () =>
      buildRelatedTagSuggestions({
        businesses: filteredBusinesses.length > 0 ? filteredBusinesses : businesses,
        activeQuery: normalizedQuery,
        fallbackChips: [
          ...searchIntent.suggestedChips,
          'peluquería',
          'farmacia 24h',
          'cauchos y batería',
          'ferretería',
          'repuestos',
          'comida rápida',
          'panadería',
          'electrónica',
          'pago móvil',
          'ofertas hoy',
        ],
        limit: 15,
      }),
    [filteredBusinesses, businesses, normalizedQuery, searchIntent.suggestedChips],
  );

  const visibleVerified = useMemo(
    () => verifiedBusinesses.slice(0, verifiedVisibleCount),
    [verifiedBusinesses, verifiedVisibleCount],
  );
  const hasMoreVerified = visibleVerified.length < verifiedBusinesses.length;
  const isAtVerifiedAutoCap = verifiedVisibleCount >= verifiedAutoCap;

  useEffect(() => {
    if (!hasMoreVerified || isAtVerifiedAutoCap) return;
    const node = verifiedSentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVerifiedVisibleCount((prev) =>
            Math.min(prev + VERIFIED_PAGE_SIZE, verifiedAutoCap, verifiedBusinesses.length),
          );
        }
      },
      { rootMargin: '240px 0px' },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [hasMoreVerified, isAtVerifiedAutoCap, verifiedAutoCap, verifiedBusinesses.length]);

  const visibleCommunity = useMemo(
    () => unverifiedBusinesses.slice(0, communityVisibleCount),
    [unverifiedBusinesses, communityVisibleCount],
  );
  const hasMoreCommunity = visibleCommunity.length < unverifiedBusinesses.length;
  const isAtAutoCap = communityVisibleCount >= communityAutoCap;

  useEffect(() => {
    if (!hasMoreCommunity || isAtAutoCap) return;
    const node = communitySentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setCommunityVisibleCount((prev) =>
            Math.min(prev + COMMUNITY_PAGE_SIZE, communityAutoCap, unverifiedBusinesses.length),
          );
        }
      },
      { rootMargin: '280px 0px' },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [hasMoreCommunity, isAtAutoCap, communityAutoCap, unverifiedBusinesses.length]);

  const hasActiveFilters =
    filters.query !== '' ||
    filters.sector !== 'all' ||
    selectedCategoryIds.length > 0 ||
    selectedAnchorIds.length > 0 ||
    filters.paymentMethod !== 'all' ||
    filters.onlyOpenNow ||
    filters.onlyVerified ||
    filters.onlyCommunity ||
    filters.onlyVip ||
    filters.onlyNoInitial ||
    filters.onlyWithPhone ||
    filters.onlyDelivery ||
    filters.nearMe ||
    filters.onlyDiscounted;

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
    if (filters.onlyNoInitial) parts.push('0% inicial');
    if (filters.onlyVip) parts.push('VIP');
    if (filters.onlyCommunity) parts.push('comunitarios');
    if (filters.onlyOpenNow) parts.push('abiertos ahora');
    if (filters.onlyDelivery) parts.push('con delivery');
    if (filters.nearMe) parts.push('cerca de ti');
    if (filters.onlyDiscounted) parts.push('con descuento');
    if (filters.query.trim()) parts.push(`para "${filters.query.trim()}"`);
    return parts.length > 0 ? ` ${parts.join(' · ')}` : '';
  }, [
    filters.sector,
    selectedAnchors,
    filters.paymentMethod,
    filters.onlyNoInitial,
    filters.onlyVip,
    filters.onlyCommunity,
    filters.onlyOpenNow,
    filters.onlyDelivery,
    filters.nearMe,
    filters.onlyDiscounted,
    filters.query,
  ]);

  const verifiedCategoryPhrase =
    selectedCategoryIds.length === 1
      ? VERIFIED_CATEGORY_PHRASES[selectedCategoryIds[0]!] ??
        `${getCategoryShortLabel(selectedCategoryIds[0]!).toLowerCase()} verificados`
      : VERIFIED_CATEGORY_PHRASES.all;

  useEffect(() => {
    const q = filters.query.trim();
    if (q.length < 3) {
      if (q.length === 0) lastTrackedSearchKeyRef.current = '';
      return;
    }
    const trackingKey = `${activeZone.id}|${q.toLowerCase()}`;
    if (lastTrackedSearchKeyRef.current === trackingKey) return;

    const timer = window.setTimeout(() => {
      if (lastTrackedSearchKeyRef.current === trackingKey) return;
      lastTrackedSearchKeyRef.current = trackingKey;
      const resultsTotal = filteredBusinesses.length + filteredOffers.length;
      trackUserActivity({
        eventType: 'search_performed',
        stateId: tenant?.activeState?.id ?? null,
        zoneId: activeZone.id || null,
        sectorSlug: filters.sector !== 'all' ? filters.sector : null,
        searchQuery: q,
        filtersSnapshot: filters as unknown as Record<string, unknown>,
        metadata: {
          source: 'typed',
          category: filters.category,
          sector: filters.sector,
          businesses_found: filteredBusinesses.length,
          offers_found: filteredOffers.length,
          results_total: resultsTotal,
          zero_results: resultsTotal === 0,
        },
      });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [
    filters.query,
    filters.category,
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
          : `¡Gracias por tu Me gusta! ${label} guardado en favoritos.`;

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

  const exploreMapUrl = activeZone.slug ? `/zona/${activeZone.slug}` : '/explorar';
  const totalSearchPlaces = filteredOffers.length + filteredBusinesses.length;

  return (
    <div className="w-full max-w-full min-w-0 space-y-4 sm:space-y-6">
      <SeoHead seo={homeSeo} />
      <h1 className="sr-only">{homeSeo.h1}</h1>

      {/* Servicio silencioso GPS en background */}
      <RadarBanner />

      {(errorOffers || errorBusinesses) && (
        <div
          role="alert"
          className="hard-card flex flex-wrap items-center justify-between gap-3 border-accent-flash bg-red-tint px-4 py-3 text-xs font-bold text-foreground"
        >
          <span>No se pudo actualizar la información. Verifica tu conexión.</span>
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

      {/* Hero Carrusel de Publicidades: sin bordes, ancho completo, encima de los filtros */}
      {!isSearchFocusedView && heroAds.length > 0 && (
        <AdHeroCarousel ads={heroAds} businesses={businesses} />
      )}

      {/* ================================================================
          HERO MÓVIL: Buscador (Image 1/2) + Barra rica de filtros + Cinta radar
          ================================================================ */}
      <section aria-label="Buscar ofertas cerca de ti" className="space-y-2.5 sm:hidden">
        <div
          className={`enc-searchbox ${
            isSearchFocusedView ? 'enc-searchbox-active' : ''
          }`}
        >
          <Search
            className={`h-[19px] w-[19px] shrink-0 ${
              isSearchFocusedView ? 'text-primary' : 'text-foreground'
            }`}
            strokeWidth={2.4}
          />
          <input
            ref={mobileSearchInputRef}
            type="search"
            name="encatia-mobile-search"
            value={mobileQuery}
            onChange={(e) => {
              const nextVal = e.target.value;
              setMobileQuery(nextVal);
              if (mobileDebounceRef.current !== null) clearTimeout(mobileDebounceRef.current);
              const trimmed = nextVal.trim();
              if (trimmed.length === 0) {
                lastExternalQueryRef.current = '';
                setFilter('query', '');
              } else if (trimmed.length > 3) {
                mobileDebounceRef.current = setTimeout(() => {
                  lastExternalQueryRef.current = nextVal;
                  setFilter('query', nextVal);
                }, 380);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const trimmed = mobileQuery.trim();
                if (trimmed.length > 0 && trimmed.length <= 3) return;
                if (mobileDebounceRef.current !== null) clearTimeout(mobileDebounceRef.current);
                lastExternalQueryRef.current = mobileQuery;
                setFilter('query', mobileQuery);
                setSearchViewMode(true);
                e.currentTarget.blur();
              }
            }}
            aria-label={`Buscar ofertas en ${activeZone.short_name}`}
            enterKeyHint="search"
            autoComplete="off"
            placeholder="¿Qué buscas? pollo, faros…"
            className="h-11 min-w-0 flex-1 bg-transparent text-base font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {mobileQuery.length > 0 ? (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Limpiar búsqueda"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleVoiceSearch}
              aria-label="Buscar por voz"
              title="Buscar por voz"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-orange-tint text-primary"
            >
              <Mic className="h-4.5 w-4.5" />
            </button>
          )}
        </div>

        {/* BARRA RICA DE FILTROS DE OFERTAS (Cerca, Cashea, 0% inicial, VIP, Comunitarios, Verificados, Descuento, Abierto, Delivery, Pago Móvil, Categorías) */}
        <div className="-mx-3.5 flex gap-1.5 overflow-x-auto px-3.5 pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setFilter('nearMe', !filters.nearMe)}
            aria-pressed={filters.nearMe}
            className={`hard-pill ${
              isSearchFocusedView
                ? filters.nearMe
                  ? 'hard-pill-active-green'
                  : 'text-foreground'
                : filters.nearMe ||
                    (filters.paymentMethod === 'all' &&
                      !filters.onlyNoInitial &&
                      !filters.onlyVip &&
                      !filters.onlyCommunity &&
                      !filters.onlyVerified &&
                      !filters.onlyDiscounted &&
                      !filters.onlyOpenNow &&
                      !filters.onlyDelivery &&
                      selectedCategoryIds.length === 0)
                  ? 'hard-pill-active'
                  : 'text-foreground'
            }`}
          >
            {isSearchFocusedView ? (
              <MapPin className="h-3.5 w-3.5" />
            ) : (
              <Flame className="h-3.5 w-3.5 text-[#ff7a52]" />
            )}
            {isSearchFocusedView ? 'Cerca de mí' : 'Ofertas cerca'}
          </button>

          <button
            type="button"
            onClick={() => setFilter('onlyDiscounted', !filters.onlyDiscounted)}
            aria-pressed={filters.onlyDiscounted}
            className={`hard-pill ${filters.onlyDiscounted ? 'hard-pill-active' : ''}`}
          >
            Con descuento
          </button>

          <button
            type="button"
            onClick={() =>
              setFilter('paymentMethod', filters.paymentMethod === 'cashea' ? 'all' : 'cashea')
            }
            aria-pressed={filters.paymentMethod === 'cashea'}
            className={`hard-pill ${
              filters.paymentMethod === 'cashea' ? 'hard-pill-active-flash' : ''
            }`}
          >
            Cashea
          </button>

          <button
            type="button"
            onClick={() => setFilter('onlyNoInitial', !filters.onlyNoInitial)}
            aria-pressed={filters.onlyNoInitial}
            className={`hard-pill ${filters.onlyNoInitial ? 'hard-pill-active-flash' : ''}`}
          >
            0% inicial
          </button>

          <button
            type="button"
            onClick={() => setFilter('onlyVip', !filters.onlyVip)}
            aria-pressed={filters.onlyVip}
            className={`hard-pill ${
              filters.onlyVip
                ? 'border-border bg-warning text-[#121417] shadow-[2px_2px_0_var(--border)]'
                : ''
            }`}
          >
            VIP
          </button>

          <button
            type="button"
            onClick={() => setFilter('onlyCommunity', !filters.onlyCommunity)}
            aria-pressed={filters.onlyCommunity}
            className={`hard-pill ${filters.onlyCommunity ? 'hard-pill-active' : ''}`}
          >
            Comunitarios
          </button>

          <button
            type="button"
            onClick={() => setFilter('onlyWithPhone', !filters.onlyWithPhone)}
            aria-pressed={filters.onlyWithPhone}
            className={`hard-pill ${filters.onlyWithPhone ? 'hard-pill-active-green' : ''}`}
          >
            Con teléfono
          </button>

          <button
            type="button"
            onClick={() => setFilter('onlyVerified', !filters.onlyVerified)}
            aria-pressed={filters.onlyVerified}
            className={`hard-pill ${filters.onlyVerified ? 'hard-pill-active-green' : ''}`}
          >
            Verificados
          </button>

          <button
            type="button"
            onClick={() => setFilter('onlyOpenNow', !filters.onlyOpenNow)}
            aria-pressed={filters.onlyOpenNow}
            className={`hard-pill ${filters.onlyOpenNow ? 'hard-pill-active-green' : ''}`}
          >
            Abierto ahora
          </button>

          <button
            type="button"
            onClick={() => setFilter('onlyDelivery', !filters.onlyDelivery)}
            aria-pressed={filters.onlyDelivery}
            className={`hard-pill ${filters.onlyDelivery ? 'hard-pill-active' : ''}`}
          >
            Delivery
          </button>

          <button
            type="button"
            onClick={() =>
              setFilter('paymentMethod', filters.paymentMethod === 'pago-movil' ? 'all' : 'pago-movil')
            }
            aria-pressed={filters.paymentMethod === 'pago-movil'}
            className={`hard-pill ${
              filters.paymentMethod === 'pago-movil' ? 'hard-pill-active' : ''
            }`}
          >
            Pago Móvil
          </button>

          {EXPLORE_CATEGORY_TILES.filter((t) => Boolean(t.category)).map((cat) => {
            const active = selectedCategoryIds.includes(cat.category!);
            return (
              <button
                key={`mob-chip-${cat.id}`}
                type="button"
                onClick={() => toggleCategoryFilter(cat.category!)}
                aria-pressed={active}
                className={`hard-pill ${active ? 'hard-pill-active' : ''}`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Cinta contextual crema (Image 2) que abre el Bottom Sheet Drawer (Image 5) */}
        {!isSearchFocusedView && (
          <div className="flex h-[42px] items-center gap-2 rounded-[13px] border-[1.5px] border-border bg-amber-tint pr-1.5 pl-3 text-[11px] font-semibold text-foreground shadow-[2px_2px_0_var(--border)]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-success shadow-[0_0_0_3px_rgba(11,122,86,0.18)]" />
            <span className="min-w-0 flex-1 truncate">
              <b className="font-extrabold">
                Estás en{' '}
                {filters.sector !== 'all'
                  ? getSectorShortLabel(filters.sector)
                  : activeZone.short_name}
              </b>{' '}
              · {filteredOffers.length} {filteredOffers.length === 1 ? 'oferta' : 'ofertas'}{' '}
              {filters.nearMe ? 'a menos de 500 m' : 'cerca'}
            </span>
            <button
              type="button"
              onClick={openRadarDrawer}
              className="inline-flex h-[30px] shrink-0 cursor-pointer items-center gap-1 rounded-[9px] border-[1.5px] border-border bg-primary px-2.5 text-[10.5px] font-extrabold text-primary-foreground shadow-[1.5px_1.5px_0_var(--border)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
            >
              <Bell className="h-3 w-3" />
              Activar avisos
            </button>
          </div>
        )}
      </section>

      {/* ================================================================
          SECCIÓN ESCRITORIO: Barra Unificada de Filtros ("Un Solo Volante")
          Categorías en desplegable + Referencias bajo demanda + Filtros rápidos
          ================================================================ */}
      <section
        aria-label="Filtros por categoría y pagos"
        className="hidden w-full max-w-full min-w-0 space-y-2.5 sm:block"
      >
        {siteFavNotice && (
          <div className="hard-card flex flex-wrap items-center justify-between gap-2 border-accent-flash bg-red-tint px-3 py-2 text-xs font-bold text-foreground">
            <span>{siteFavNotice}</span>
            <div className="flex items-center gap-2">
              {!notificationsOptIn && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => void handleActivateNotifFromBanner()}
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

        <div className="hard-card flex flex-wrap items-center gap-1.5 p-2">
          <span className="inline-flex items-center gap-1 pr-0.5 text-[10.5px] font-extrabold text-muted-foreground uppercase">
            <SlidersHorizontal className="h-3 w-3 text-primary" />
            Filtros:
          </span>

          <CategoryFilterPills mode="dropdown" />
          <LandmarkFilterButton
            anchors={zoneAnchors}
            zoneName={activeZone.short_name}
          />

          <span className="mx-0.5 hidden h-4 w-px bg-border-subtle lg:inline-block" aria-hidden="true" />

          <QuickFilterButtons showReset={hasActiveFilters} />

          <div className="ml-auto flex shrink-0 items-center gap-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-bold text-muted-foreground">
              <strong className="font-mono text-foreground">{filteredBusinesses.length}</strong>{' '}
              locales ·{' '}
              <strong className="font-mono text-foreground">{filteredOffers.length}</strong>{' '}
              ofertas
            </span>

            <button
              type="button"
              onClick={openRadarDrawer}
              className="hard-pill min-h-[28px] border-border bg-amber-tint px-2 text-[10.5px] text-foreground hover:bg-warning/30"
              title="Activar avisos de ofertas cercanas"
            >
              <Bell className="h-3 w-3 text-primary" />
              Avisos
            </button>

            <button
              type="button"
              onClick={handleShareSite}
              aria-label={`Compartir ${activeZone.name}`}
              title={`Compartir ${activeZone.name}`}
              className="hard-icon-btn h-7 w-7 text-success"
            >
              <Share2 className="h-3.5 w-3.5" />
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
              className={`hard-icon-btn h-7 w-7 ${
                siteFavorited ? 'bg-red-tint text-accent-flash' : 'text-foreground'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${siteFavorited ? 'fill-accent-flash' : ''}`} />
            </button>
          </div>
        </div>
      </section>

      {/* Barra de filtros activos (visible siempre que haya filtros o búsqueda para quitar en 1 clic) */}
      {hasActiveFilters && (
        <div
          aria-label="Filtros activos"
          className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-primary/35 bg-orange-tint/45 px-3 py-2"
        >
          <span className="pr-1 text-[11.5px] font-extrabold text-foreground">
            Filtros activos:
          </span>
          {filters.query.trim() && (
            <button
              type="button"
              onClick={clearSearch}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              “{filters.query.trim()}”
              <X className="h-3 w-3 text-primary" />
            </button>
          )}
          {selectedCategoryIds.map((catSlug) => (
            <button
              key={`act-cat-${catSlug}`}
              type="button"
              onClick={() => toggleCategoryFilter(catSlug)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-primary/40 bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              {getCategoryShortLabel(catSlug)}
              <X className="h-3 w-3 text-primary" />
            </button>
          ))}
          {filters.sector !== 'all' && (
            <button
              type="button"
              onClick={() => setFilter('sector', 'all')}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              {getSectorShortLabel(filters.sector)}
              <X className="h-3 w-3 text-primary" />
            </button>
          )}
          {selectedAnchors.map((anc) => (
            <button
              key={`act-anc-${anc.id}`}
              type="button"
              onClick={() => toggleAnchorFilter(anc.id)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              {stripAnchorCode(anc.name)}
              <X className="h-3 w-3 text-primary" />
            </button>
          ))}
          {filters.paymentMethod !== 'all' && (
            <button
              type="button"
              onClick={() => setFilter('paymentMethod', 'all')}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              {getPaymentLabel(filters.paymentMethod)}
              <X className="h-3 w-3 text-primary" />
            </button>
          )}
          {filters.nearMe && (
            <button
              type="button"
              onClick={() => setFilter('nearMe', false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              Cerca de mí
              <X className="h-3 w-3 text-primary" />
            </button>
          )}
          {filters.onlyDiscounted && (
            <button
              type="button"
              onClick={() => setFilter('onlyDiscounted', false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              Con descuento
              <X className="h-3 w-3 text-primary" />
            </button>
          )}
          {filters.onlyNoInitial && (
            <button
              type="button"
              onClick={() => setFilter('onlyNoInitial', false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              0% inicial
              <X className="h-3 w-3 text-primary" />
            </button>
          )}
          {filters.onlyVip && (
            <button
              type="button"
              onClick={() => setFilter('onlyVip', false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              VIP
              <X className="h-3 w-3 text-primary" />
            </button>
          )}
          {filters.onlyCommunity && (
            <button
              type="button"
              onClick={() => setFilter('onlyCommunity', false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              Comunitarios
              <X className="h-3 w-3 text-primary" />
            </button>
          )}
          {filters.onlyWithPhone && (
            <button
              type="button"
              onClick={() => setFilter('onlyWithPhone', false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              Con teléfono
              <X className="h-3 w-3 text-primary" />
            </button>
          )}
          {filters.onlyVerified && (
            <button
              type="button"
              onClick={() => setFilter('onlyVerified', false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              Solo verificados
              <X className="h-3 w-3 text-primary" />
            </button>
          )}
          {filters.onlyOpenNow && (
            <button
              type="button"
              onClick={() => setFilter('onlyOpenNow', false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              Abierto ahora
              <X className="h-3 w-3 text-primary" />
            </button>
          )}
          {filters.onlyDelivery && (
            <button
              type="button"
              onClick={() => setFilter('onlyDelivery', false)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-primary"
            >
              Delivery
              <X className="h-3 w-3 text-primary" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              resetFilters();
              clearSearch();
            }}
            className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-full border border-border-subtle bg-card px-2.5 py-0.5 text-[11px] font-extrabold text-primary hover:border-primary"
          >
            <RotateCcw className="h-3 w-3" />
            Limpiar todo
          </button>
        </div>
      )}

      {/* ================================================================
          SECCIÓN 2: OFERTAS CERCA DE TI (arriba de Explora por categoría)
          ================================================================ */}
      <section
        ref={offersSectionRef}
        id="ofertas-cerca"
        aria-labelledby="offers-heading"
        className={`space-y-2.5 scroll-mt-20 sm:space-y-4 ${
          isSearchFocusedView ? 'hidden' : 'block'
        }`}
      >
        <SectionHeaderBanner
          banner={sectionBanners.ofertas}
          headingId="offers-heading"
          titleOverride={
            <>
              <span className="sm:hidden">Ofertas cerca de ti</span>
              <span className="hidden sm:inline">
                {sectionBanners.ofertas.title || 'Ofertas Calientes Hoy'}
              </span>
            </>
          }
          subtitleOverride={
            filters.nearMe
              ? 'Ordenadas por distancia · actualizadas hoy'
              : sectionBanners.ofertas.subtitle ||
                `Promociones reales en ${activeZone.short_name} · actualizadas hoy`
          }
          rightSlot={
            <Link
              to={exploreMapUrl}
              className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-black/35 px-3 py-1 text-[11px] font-extrabold text-white backdrop-blur-xs hover:bg-black/55 sm:text-xs"
            >
              Ver mapa
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          }
        />

        {loadingOffers ? (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <OfferCardSkeleton key={n} />
            ))}
          </div>
        ) : filteredOffers.length === 0 ? (
          <div className="hard-card p-5 text-center text-sm text-muted-foreground">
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
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3">
              {visibleOffers.map((offer) => (
                <OfferCard
                  key={offer.id}
                  offer={offer}
                  distanceLabel={
                    formatDistance(
                      distanceTo(offer.business.latitude, offer.business.longitude),
                    ) ?? undefined
                  }
                />
              ))}
            </div>

            {hasMoreOffers && (
              <div ref={offersSentinelRef} className="space-y-3 pt-2">
                {isAtOffersAutoCap ? (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        const nextCap = offersAutoCap + OFFERS_AUTO_BATCH_CAP;
                        setOffersAutoCap(nextCap);
                        setOffersVisibleCount((prev) =>
                          Math.min(prev + OFFERS_PAGE_SIZE, nextCap, filteredOffers.length),
                        );
                      }}
                      className="enc-cta h-10 px-5 text-xs"
                    >
                      Cargar 50 más ({visibleOffers.length} de {filteredOffers.length})
                    </button>
                  </div>
                ) : (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() =>
                        setOffersVisibleCount((prev) =>
                          Math.min(prev + OFFERS_PAGE_SIZE, offersAutoCap, filteredOffers.length),
                        )
                      }
                      className="hard-pill"
                    >
                      Mostrar 25 más ({visibleOffers.length} de {filteredOffers.length})
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ================================================================
          EXPLORADOR POR CATEGORÍA (título de Negocios Recomendados arriba, conteos abajo)
          ================================================================ */}
      <section aria-label="Explora por categoría" className="space-y-2.5">
        <SectionHeaderBanner
          banner={sectionBanners.comercios}
          headingId="businesses-heading"
          titleOverride={
            isSearchFocusedView || filters.onlyCommunity
              ? 'Filtrar por categoría'
              : sectionBanners.comercios.title || 'Negocios recomendados'
          }
          rightSlot={
            <div className="flex items-center gap-2.5">
              {isSearchFocusedView && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-extrabold text-[#121417] hover:bg-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Volver a todo {activeZone.short_name}
                </button>
              )}
              <Link
                to={exploreMapUrl}
                className="inline-flex items-center rounded-full border border-white/30 bg-black/35 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs hover:bg-black/55"
              >
                Mapa y sectores
              </Link>
            </div>
          }
        />
        <div className="-mx-3.5 flex gap-2.5 overflow-x-auto px-3.5 pt-1 pb-1 no-scrollbar sm:mx-0 sm:px-0 lg:grid lg:grid-cols-[repeat(13,minmax(0,1fr))] lg:gap-1.5 lg:overflow-visible">
          {EXPLORE_CATEGORY_TILES.map(({ id, category, label, fullTitle, icon: Icon, bg, color }) => {
            const active = selectedCategoryIds.includes(category);
            const tileCount = exploreTileCounts[id] ?? 0;
            return (
              <button
                key={`tile-cat-${id}`}
                type="button"
                aria-pressed={active}
                title={fullTitle}
                onClick={() => toggleCategoryFilter(category)}
                className="flex w-[64px] shrink-0 cursor-pointer flex-col items-center gap-1.5 lg:w-auto"
              >
                <span
                  className={`relative flex h-12 w-12 items-center justify-center rounded-[15px] border-[1.5px] border-border shadow-[2px_2px_0_var(--border)] transition-transform active:translate-x-[1px] active:translate-y-[1px] active:shadow-none sm:h-13 sm:w-13 lg:w-full lg:max-w-[66px] ${bg} ${color} ${
                    active ? 'ring-2 ring-primary ring-offset-2' : ''
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.2} />
                  <span
                    aria-label={`${tileCount} comercios en ${label}`}
                    className={`absolute -right-1.5 -bottom-1.5 inline-flex min-w-[20px] items-center justify-center rounded-full border border-border px-1 py-0.5 font-mono text-[9.5px] leading-none font-black shadow-[1px_1px_0_var(--border)] ${
                      tileCount > 0
                        ? active
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-card text-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {tileCount}
                  </span>
                </span>
                <span className="max-w-full truncate text-[10.5px] font-extrabold text-foreground sm:text-[11px]">
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted-foreground sm:text-sm">
          <p>
            {hasActiveFilters ? (
              <>
                <strong className="text-foreground">
                  {filteredBusinesses.length.toLocaleString('es-VE')}
                </strong>{' '}
                ubicados con filtro · Mostrando{' '}
                <strong className="text-foreground">{visibleVerified.length}</strong> de{' '}
                <strong className="text-foreground">{totalVerifiedInZone}</strong>{' '}
                {verifiedCategoryPhrase}
                {activeFilterDetails} {activeZone.name}.
              </>
            ) : (
              <>
                Mostrando <strong className="text-foreground">{visibleVerified.length}</strong> de{' '}
                <strong className="text-foreground">{totalVerifiedInZone}</strong>{' '}
                {verifiedCategoryPhrase} en {activeZone.name} ·{' '}
                <strong className="font-mono text-foreground">
                  {totalZoneBusinessesCount.toLocaleString('es-VE')}
                </strong>{' '}
                comercios en BD.
              </>
            )}
          </p>
        </div>
      </section>

      {/* ================================================================
          VISTA RESULTADOS ENFOCADA (con sugerencias, mapa y salida clara arriba)
          ================================================================ */}
      {isSearchFocusedView && (
        <section aria-label="Resultados de búsqueda" className="space-y-3 sm:space-y-4">
          {/* Matriz dinámica de sugerencias según tags más repetidos en lo explorado (hasta 15) */}
          <div className="enc-suggest-box space-y-2">
            <p className="text-[12.5px] leading-snug font-semibold text-foreground">
              <strong className="font-extrabold">¿Buscabas otra cosa?</strong>{' '}
              <span className="text-muted-foreground">
                Relacionado con lo que exploras:
              </span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {relatedSuggestions.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => applySuggestion(chip)}
                  className="inline-flex h-8 cursor-pointer items-center rounded-full border border-border-subtle bg-card px-3 text-[11.5px] font-extrabold text-foreground hover:border-primary hover:text-primary"
                >
                  {chip}
                </button>
              ))}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    resetFilters();
                    setSearchViewMode(false);
                  }}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-[11.5px] font-extrabold text-primary"
                >
                  <RotateCcw className="h-3 w-3" />
                  Ver todo
                </button>
              )}
            </div>
          </div>

          {/* Banner celeste Ver resultados en el mapa */}
          <Link to={exploreMapUrl} className="enc-map-banner">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] border-border bg-card text-primary">
              <MapPin className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-extrabold text-foreground">
                Ver resultados en el mapa
              </p>
              <p className="text-[11.5px] font-semibold text-muted-foreground">
                {totalSearchPlaces} {totalSearchPlaces === 1 ? 'lugar' : 'lugares'} en {activeZone.short_name}
              </p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-primary" />
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-card px-3 py-2 text-xs">
            <span className="font-semibold text-muted-foreground">
              Explorando:{' '}
              <strong className="font-extrabold text-foreground">
                {activeExploreTile?.fullTitle || normalizedQuery || 'Búsqueda'}
              </strong>{' '}
              en {activeZone.short_name}
            </span>
            <button
              type="button"
              onClick={() => {
                resetFilters();
                clearSearch();
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-orange-tint px-2.5 py-1 text-[11px] font-extrabold text-primary hover:opacity-90"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Ver todo {activeZone.short_name}
            </button>
          </div>

          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <h2 className="enc-display text-[27px] font-black text-foreground sm:text-[32px]">
                Resultados cerca de ti
              </h2>
              <p className="mt-0.5 text-[12px] font-semibold text-muted-foreground">
                <strong className="font-extrabold text-foreground">
                  {filteredOffers.length} {filteredOffers.length === 1 ? 'oferta' : 'ofertas'}
                </strong>{' '}
                y{' '}
                <strong className="font-extrabold text-foreground">
                  {filteredBusinesses.length}{' '}
                  {filteredBusinesses.length === 1 ? 'negocio' : 'negocios'}
                </strong>{' '}
                · {activeZone.short_name}
              </p>
            </div>

            <label className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-extrabold text-foreground">
              <span className="sr-only">Ordenar resultados</span>
              <select
                value={searchSort}
                onChange={(e) => setSearchSort(e.target.value as SearchSortMode)}
                className="h-9 shrink-0 cursor-pointer rounded-full border-[1.5px] border-border bg-card px-2.5 pr-6 text-[11.5px] font-extrabold text-foreground shadow-[1.5px_1.5px_0_var(--border)] focus:border-primary focus:outline-none"
              >
                <option value="nearest">Más cercanos</option>
                <option value="relevant">Más relevantes</option>
                <option value="cheapest">Más económicos</option>
                <option value="rating">Mejor calificados</option>
              </select>
            </label>
          </div>

          {/* Lista unificada de Ofertas + Negocios (lotes de 25) */}
          {loadingOffers || loadingBusinesses ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <OfferCardSkeleton key={n} />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredOffers.slice(0, searchVisibleCount).map((offer) => (
                  <OfferCard
                    key={`srch-off-${offer.id}`}
                    offer={offer}
                    showTypeBadge
                    distanceLabel={
                      formatDistance(
                        distanceTo(offer.business.latitude, offer.business.longitude),
                      ) ?? undefined
                    }
                  />
                ))}

                {verifiedBusinesses.slice(0, searchVisibleCount).map((biz) => (
                  <BusinessCard
                    key={`srch-biz-${biz.id}`}
                    business={biz}
                    showTypeBadge
                    activeOffersCount={activeOffersCountByBiz.get(biz.id) ?? 0}
                    distanceLabel={
                      formatDistance(distanceTo(biz.latitude, biz.longitude)) ?? undefined
                    }
                  />
                ))}

                {unverifiedBusinesses.slice(0, searchVisibleCount).map((biz) => (
                  <CompactBusinessCard
                    key={`srch-com-${biz.id}`}
                    business={biz}
                    showTypeBadge
                    distanceLabel={
                      formatDistance(distanceTo(biz.latitude, biz.longitude)) ?? undefined
                    }
                  />
                ))}
              </div>

              {(verifiedBusinesses.length > searchVisibleCount ||
                unverifiedBusinesses.length > searchVisibleCount) && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setSearchVisibleCount((prev) => prev + SEARCH_BATCH_SIZE)}
                    className="hard-pill"
                  >
                    Mostrar 25 más
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ================================================================
          SECCIÓN 3: COMERCIOS Y TALLERES VERIFICADOS
          ================================================================ */}
      {!isSearchFocusedView && !filters.onlyCommunity && (
        <section
          ref={verifiedSectionRef}
          aria-labelledby="businesses-heading"
          className="space-y-3 scroll-mt-20 sm:space-y-4"
        >

          {loadingVerified ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <OfferCardSkeleton key={n} />
              ))}
            </div>
          ) : verifiedBusinesses.length === 0 ? (
            <div className="hard-card p-5 text-center text-sm text-muted-foreground">
              No hay {verifiedCategoryPhrase} con ese filtro.{' '}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="cursor-pointer font-bold text-primary underline"
                >
                  Ver todo {activeZone.short_name}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleVerified.map((biz) => (
                  <BusinessCard
                    key={biz.id}
                    business={biz}
                    activeOffersCount={activeOffersCountByBiz.get(biz.id) ?? 0}
                    distanceLabel={
                      formatDistance(distanceTo(biz.latitude, biz.longitude)) ?? undefined
                    }
                  />
                ))}
              </div>

              {hasMoreVerified && (
                <div ref={verifiedSentinelRef} className="space-y-3 pt-2">
                  {isAtVerifiedAutoCap ? (
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          const nextCap = verifiedAutoCap + VERIFIED_AUTO_BATCH_CAP;
                          setVerifiedAutoCap(nextCap);
                          setVerifiedVisibleCount((prev) =>
                            Math.min(
                              prev + VERIFIED_PAGE_SIZE,
                              nextCap,
                              verifiedBusinesses.length,
                            ),
                          );
                        }}
                        className="enc-cta h-10 px-5 text-xs"
                      >
                        Cargar 50 más ({visibleVerified.length} de {verifiedBusinesses.length})
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={() =>
                          setVerifiedVisibleCount((prev) =>
                            Math.min(
                              prev + VERIFIED_PAGE_SIZE,
                              verifiedAutoCap,
                              verifiedBusinesses.length,
                            ),
                          )
                        }
                        className="hard-pill"
                      >
                        Mostrar 25 más ({visibleVerified.length} de {verifiedBusinesses.length})
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ================================================================
          SECCIÓN CONTÁCTANOS Y BOLETÍN (entre Negocios recomendados y Publicidad)
          ================================================================ */}
      {!isSearchFocusedView && (
        <ContactNewsletterSection
          zoneId={activeZone.id || 'zone-catia'}
          zoneName={activeZone.short_name || activeZone.name}
        />
      )}

      {/* ================================================================
          SECCIÓN PUBLICIDAD DE 2 COLUMNAS (entre Comercios y Otros Comercios)
          ================================================================ */}
      {!isSearchFocusedView && twoColSectionAds.length > 0 && (
        <section aria-label="Publicidad destacada en 2 columnas" className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {twoColSectionAds.map((ad) => (
            <InlineAdBanner
              key={`two-col-section-${ad.id}`}
              ad={ad}
              businesses={businesses}
              colSpan={2}
              className="col-span-1"
            />
          ))}
        </section>
      )}

      {/* ================================================================
          SECCIÓN 4: OTROS NEGOCIOS (4 columnas completas + publicidad 1/2/4 cols)
          ================================================================ */}
      {!isSearchFocusedView && !filters.onlyVerified && (loadingBusinesses || unverifiedBusinesses.length > 0) && (
        <section
          ref={communitySectionRef}
          aria-labelledby="community-heading"
          className="space-y-3 scroll-mt-20 sm:space-y-4"
        >
          <SectionHeaderBanner
            banner={sectionBanners.otros_comercios}
            headingId="community-heading"
            titleOverride={
              sectionBanners.otros_comercios.title || `Otros negocios en ${activeZone.short_name}`
            }
          />

          {loadingVerified ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <CompactBusinessCardSkeleton key={n} />
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {buildRowAlignedCommunityEntries(
                  visibleCommunity,
                  inlineAds,
                  `${activeZone.id}-${filters.sector}-${selectedCategoryIds.join(',')}`,
                ).map((entry) =>
                  entry.kind === 'ad' ? (
                    <InlineAdBanner
                      key={entry.key}
                      ad={entry.ad}
                      businesses={businesses}
                      colSpan={entry.colSpan}
                    />
                  ) : (
                    <CompactBusinessCard
                      key={entry.business.id}
                      business={entry.business}
                      zoneLogoUrl={activeZoneLogoUrl}
                      distanceLabel={
                        formatDistance(
                          distanceTo(entry.business.latitude, entry.business.longitude),
                        ) ?? undefined
                      }
                    />
                  ),
                )}
              </div>

              {hasMoreCommunity && (
                <div ref={communitySentinelRef} className="space-y-3 pt-2">
                  {isAtAutoCap ? (
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          const nextCap = communityAutoCap + COMMUNITY_AUTO_BATCH_CAP;
                          setCommunityAutoCap(nextCap);
                          setCommunityVisibleCount((prev) =>
                            Math.min(prev + COMMUNITY_PAGE_SIZE, nextCap, unverifiedBusinesses.length),
                          );
                        }}
                        className="enc-cta h-10 px-5 text-xs"
                      >
                        Cargar 100 más ({visibleCommunity.length} de {unverifiedBusinesses.length})
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {[1, 2, 3, 4].map((n) => (
                          <CompactBusinessCardSkeleton key={`more-${n}`} />
                        ))}
                      </div>
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={() =>
                            setCommunityVisibleCount((prev) =>
                              Math.min(
                                prev + COMMUNITY_PAGE_SIZE,
                                communityAutoCap,
                                unverifiedBusinesses.length,
                              ),
                            )
                          }
                          className="hard-pill"
                        >
                          Mostrar 25 más ({visibleCommunity.length} de {unverifiedBusinesses.length})
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Resultados en zonas aledañas */}
      {nearbyZoneMatches.length > 0 && (
        <section
          aria-labelledby="nearby-zones-heading"
          className="hard-card space-y-3 border-primary/50 bg-orange-tint/40 p-4"
        >
          <div>
            <h2
              id="nearby-zones-heading"
              className="enc-display text-xl font-black text-foreground"
            >
              También en zonas cercanas
            </h2>
            <p className="text-xs text-muted-foreground">
              Coincidencias para &ldquo;{normalizedQuery}&rdquo; cerca de {activeZone.short_name}.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {nearbyZoneMatches.map(({ business, zone, distanceKm }) => {
              const zoneUrl = resolveZoneRedirectUrl(zone);
              return (
                <div key={business.id} className="flex flex-col gap-1.5">
                  <CompactBusinessCard business={business} zoneLogoUrl={zone.logo_url} />
                  {zoneUrl && (
                    <a
                      href={zoneUrl}
                      className="inline-flex items-center justify-between rounded-xl border border-primary/40 bg-card px-3 py-1.5 text-xs font-extrabold text-primary hover:bg-orange-tint"
                    >
                      <span>Ver en {zone.name}</span>
                      <span className="font-mono text-[10px]">~{distanceKm} km</span>
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Botón flotante Subir al inicio tras scroll largo */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Volver arriba"
          title="Subir al inicio"
          className="hard-icon-btn fixed right-4 bottom-24 z-30 h-11 w-11 rounded-full bg-asphalt text-asphalt-foreground shadow-[2.5px_2.5px_0_var(--primary)] sm:right-4 sm:bottom-20"
        >
          <ArrowUp className="h-5 w-5" strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
}
