// Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas)
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigationType } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUp,
  Building2,
  Bus,
  Car,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cog,
  Fuel,
  Gamepad2,
  Home as HomeIcon,
  LayoutGrid,
  MapPin,
  Megaphone,
  Mic,
  Navigation,
  Pill,
  RotateCcw,
  Scissors,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  UtensilsCrossed,
  Wrench,
  X,
} from 'lucide-react';
import {
  EMPTY_ZONE_PLACEHOLDER,
  getCategoryShortLabel,
  getPaymentLabel,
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
import { trackUserActivity } from '@/domain/user-analytics';
import type { Business, BusinessCategory, CatiaSector } from '@/domain/types';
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
  useVerifiedBusinesses,
  useZones,
} from '@/data/queries';
import { syncSectionQueuesOnBoot } from '@/domain/ad-rotation-storage';
import { useAdRotationQueue } from '@/hooks/useAdRotationQueue';
import {
  loadLastSavedDeviceLocation,
  saveDeviceLocationIfStale,
} from '@/domain/location-storage';
import { type SearchSortMode, useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { BusinessCard } from './BusinessCard';
import { CompactBusinessCard } from './CompactBusinessCard';
import { ContactNewsletterSection } from './ContactNewsletterSection';
import {
  CompactBusinessCardSkeleton,
  OfferCardSkeleton,
} from './DirectorySkeletons';
import { HomeDesktopHero } from './HomeDesktopHero';
import { AdaptiveAdCard } from './AdaptiveAdCard';
import { AdHeroCarousel } from './AdHeroCarousel';
import { OfferCard } from './OfferCard';
import { ZoneConnectedMapSection } from './ZoneConnectedMapSection';
import { RadarBanner } from '@/features/radar/RadarBanner';

const OFFERS_PAGE_SIZE = 25;
const OFFERS_AUTO_BATCH_CAP = 50;
const VERIFIED_PAGE_SIZE = 25;
const VERIFIED_AUTO_BATCH_CAP = 50;
const COMMUNITY_INITIAL_COUNT = 12;
const COMMUNITY_PAGE_SIZE = 24;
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

const CATEGORY_SUBTITLES: Record<string, string> = {
  comida: 'Pollo, panaderías',
  auto: 'Talleres, repuestos',
  salud: 'Farmacias',
  belleza: 'Barberías',
  hogar: 'Tiendas',
  servicios: 'Técnicos',
  tiendas: 'Bodegas',
  repuestos: 'Ferreterías',
  transporte: 'Fletes, grúas',
  malls: 'Centros',
  gasolina: 'Estaciones',
  ocio: 'Recreación',
  otros: 'Todas',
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
  { id: 'comida', category: 'comida', label: 'Comida', fullTitle: 'Comida y panaderías', icon: UtensilsCrossed, bg: 'bg-[#FFE9DF] dark:bg-[#2E1B14]', color: 'text-brand-strong' },
  { id: 'auto', category: 'talleres', label: 'Auto', fullTitle: 'Talleres y automotriz', icon: Car, bg: 'bg-[#E7F0FF] dark:bg-[#142338]', color: 'text-blue' },
  { id: 'salud', category: 'salud-farmacia', label: 'Salud', fullTitle: 'Salud y farmacias', icon: Pill, bg: 'bg-[#E3F4ED] dark:bg-[#112B22]', color: 'text-success' },
  { id: 'belleza', category: 'barberias-estetica', label: 'Belleza', fullTitle: 'Barberías y estética', icon: Scissors, bg: 'bg-[#FCE7F1] dark:bg-[#2E1622]', color: 'text-pink' },
  { id: 'hogar', category: 'hogar-servicios', label: 'Hogar', fullTitle: 'Servicios del hogar', icon: HomeIcon, bg: 'bg-[#FFF1C9] dark:bg-[#2E2510]', color: 'text-[#8A5A00] dark:text-[#FFCC66]' },
  { id: 'servicios', category: 'tecnicos-reparacion', label: 'Servicios', fullTitle: 'Técnicos y servicios', icon: Wrench, bg: 'bg-[#EFEAFE] dark:bg-[#211A36]', color: 'text-[#5B3EC8] dark:text-[#B5A3FF]' },
  { id: 'tiendas', category: 'comercio-general', label: 'Comercio', fullTitle: 'Comercio y tiendas', icon: ShoppingBag, bg: 'bg-[#E1F4F4] dark:bg-[#112A2A]', color: 'text-[#0A7A7A] dark:text-[#6EE7E7]' },
  { id: 'repuestos', category: 'repuestos', label: 'Repuestos', fullTitle: 'Repuestos y ferretería', icon: Cog, bg: 'bg-[#FFEBD6] dark:bg-[#2E2012]', color: 'text-[#9A3412] dark:text-[#FDBA74]' },
  { id: 'transporte', category: 'transporte', label: 'Transp.', fullTitle: 'Transporte, fletes y grúas', icon: Bus, bg: 'bg-[#DDF0FF] dark:bg-[#122636]', color: 'text-[#0369A1] dark:text-[#7DD3FC]' },
  { id: 'malls', category: 'malls', label: 'Malls', fullTitle: 'Centros comerciales', icon: Building2, bg: 'bg-[#FFE5EA] dark:bg-[#2E151B]', color: 'text-[#9F1239] dark:text-[#FDA4AF]' },
  { id: 'gasolina', category: 'gasolina', label: 'Gasolina', fullTitle: 'Estaciones de servicio', icon: Fuel, bg: 'bg-[#E3F6D5] dark:bg-[#192B12]', color: 'text-[#3F6212] dark:text-[#BEF264]' },
  { id: 'ocio', category: 'ocio', label: 'Ocio', fullTitle: 'Recreación y entretenimiento', icon: Gamepad2, bg: 'bg-[#FFF3D6] dark:bg-[#2D2410]', color: 'text-[#A16207] dark:text-[#FDE047]' },
  { id: 'otros', category: 'otros', label: 'Otros', fullTitle: 'Otros comercios y rubros', icon: LayoutGrid, bg: 'bg-[#EEF1F5] dark:bg-[#1E242E]', color: 'text-[#475467] dark:text-[#CBD5E1]' },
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
  const openChat = useAppStore((s) => s.openChat);
  const favoriteOfferIds = useAppStore((s) => s.favoriteOfferIds);
  const toggleFavoriteOffer = useAppStore((s) => s.toggleFavoriteOffer);
  const hiddenLocationTerms = useAppStore((s) => s.hiddenLocationTerms);
  const hideNoPhonePublic = useAppStore((s) => s.hideNoPhonePublic);
  const hideLowConfidencePublic = useAppStore((s) => s.hideLowConfidencePublic);
  const setFilter = useAppStore((s) => s.setFilter);
  const toggleCategoryFilter = useAppStore((s) => s.toggleCategoryFilter);
  const toggleAnchorFilter = useAppStore((s) => s.toggleAnchorFilter);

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

  useEffect(() => {
    if (allPublicidades.length > 0) {
      syncSectionQueuesOnBoot(allPublicidades, zoneFilterId);
    }
  }, [allPublicidades, zoneFilterId]);

  const heroQueue = useAdRotationQueue(allPublicidades, 'hero_banner', zoneFilterId, 1);
  const extra2ColQueue = useAdRotationQueue(allPublicidades, 'extra_2col', zoneFilterId, 2);
  const verifiedAdsQueue = useAdRotationQueue(allPublicidades, 'verified', zoneFilterId, 2);
  const offersFillQueue = useAdRotationQueue(allPublicidades, 'offers_fill', zoneFilterId, 4);

  const heroFallbackAd = useMemo(
    () => heroQueue.visibleAds[0] ?? allPublicidades.find((a) => a.is_active) ?? allPublicidades[0],
    [heroQueue.visibleAds, allPublicidades],
  );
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

  const [mobileQuery, setMobileQuery] = useState(filters.query);
  const [mobileActiveFiltersOpen, setMobileActiveFiltersOpen] = useState(false);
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
  const [communityVisibleCount, setCommunityVisibleCount] = useState(COMMUNITY_INITIAL_COUNT);
  const [searchVisibleCount, setSearchVisibleCount] = useState(SEARCH_BATCH_SIZE);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const isFirstFilterEffectRef = useRef(true);

  useEffect(() => {
    if (isFirstFilterEffectRef.current) {
      isFirstFilterEffectRef.current = false;
      if (navigationType === 'POP') return;
    }
    setOffersVisibleCount(OFFERS_PAGE_SIZE);
    setOffersAutoCap(OFFERS_AUTO_BATCH_CAP);
    setVerifiedVisibleCount(VERIFIED_PAGE_SIZE);
    setVerifiedAutoCap(VERIFIED_AUTO_BATCH_CAP);
    setCommunityVisibleCount(COMMUNITY_INITIAL_COUNT);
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

  const zoneOffers = useMemo(
    () =>
      rankedOffers.filter(
        (offer) => !allowedZoneIds || allowedZoneIds.has(offer.business.zone_id ?? 'zone-catia'),
      ),
    [rankedOffers, allowedZoneIds],
  );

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
    <div className="w-full max-w-full min-w-0">
      <SeoHead seo={homeSeo} />

      {/* Servicio silencioso GPS en background */}
      <RadarBanner />

      {/* ================================================================
          HERO ESCRITORIO (100% sitio-web.html)
          ================================================================ */}
      {!isSearchFocusedView && (
        <HomeDesktopHero
          zoneShortName={activeZone.short_name || 'Catia'}
          stateName={tenant?.activeState?.name || 'Distrito Capital'}
          query={mobileQuery}
          onQueryChange={(nextVal) => {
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
          onSubmitSearch={() => {
            const trimmed = mobileQuery.trim();
            if (trimmed.length === 0) {
              document.getElementById('ofertas-cerca')?.scrollIntoView({ behavior: 'smooth' });
              return;
            }
            if (mobileDebounceRef.current !== null) clearTimeout(mobileDebounceRef.current);
            lastExternalQueryRef.current = mobileQuery;
            setFilter('query', mobileQuery);
            setSearchViewMode(true);
          }}
          onClearSearch={clearSearch}
          onVoiceSearch={handleVoiceSearch}
          onPickPopular={(term) => {
            if (term.toLowerCase() === 'cashea') {
              setFilter('paymentMethod', filters.paymentMethod === 'cashea' ? 'all' : 'cashea');
              document.getElementById('ofertas-cerca')?.scrollIntoView({ behavior: 'smooth' });
              return;
            }
            applySuggestion(term);
          }}
          nearMeActive={filters.nearMe}
          onToggleNearMe={() => setFilter('nearMe', !filters.nearMe)}
          offers={zoneOffers}
          fallbackAd={heroFallbackAd}
          fallbackAdRemainingSec={heroQueue.remainingSec}
          fallbackAdTotalSec={heroQueue.totalDurationSec}
          onFallbackMouseEnter={() => heroQueue.setPaused(true)}
          onFallbackMouseLeave={() => heroQueue.setPaused(false)}
          getDistance={(lat, lng) => formatDistance(distanceTo(lat, lng)) ?? undefined}
          favoriteOfferIds={favoriteOfferIds}
          onToggleFeaturedFavorite={(offerId) => toggleFavoriteOffer(offerId)}
          onOpenFeaturedChat={(businessId, offerId) => openChat({ businessId, offerId })}
        />
      )}

      {/* ================================================================
          HERO MÓVIL PRIMARY STICKY (selector + buscador centrado)
          ================================================================ */}
      <section
        aria-label="Buscar ofertas cerca de ti"
        className="sticky top-[72px] z-[550] bg-primary px-3.5 pt-0.5 pb-3 text-primary-foreground shadow-sm sm:hidden"
      >
        <h1 className="sr-only">{homeSeo.h1}</h1>

        {/* Estás cerca de [Sector, Zona] */}
        <div className="flex items-center justify-center gap-2 px-0.5">
          <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[9px] bg-white/15 text-white">
            <MapPin className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <span className="block text-[8.5px] leading-none font-extrabold tracking-[0.06em] text-white/80 uppercase">
              Estás cerca de
            </span>
            <select
              aria-label={`Cambiar sector en ${activeZone.short_name}`}
              value={filters.sector}
              onChange={(e) => setFilter('sector', e.target.value as CatiaSector | 'all')}
              className="mt-0.5 max-w-full cursor-pointer bg-transparent text-xs leading-tight font-extrabold text-white focus:outline-none [&>option]:text-foreground"
            >
              <option value="all">Todo {activeZone.short_name}</option>
              {(activeZone.sectors ?? []).map((s, idx) => (
                <option key={`m-sec-${s.value}-${idx}`} value={s.value}>
                  {s.shortLabel}, {activeZone.short_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Buscador móvil centrado en el bottom del hero */}
        <div
          className={`mx-auto mt-2.5 flex h-[46px] max-w-md items-center gap-2 rounded-[15px] border bg-card pr-1.5 pl-3 text-foreground shadow-[0_8px_20px_rgba(0,0,0,0.16)] transition-all ${
            isSearchFocusedView ? 'border-white ring-4 ring-white/30' : 'border-white/80'
          }`}
        >
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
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
            placeholder={`¿Qué buscas en ${activeZone.short_name}?`}
            className="h-full min-w-0 flex-1 bg-transparent text-base font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setMobileActiveFiltersOpen((prev) => !prev)}
            aria-label="Ver filtros activos"
            aria-expanded={mobileActiveFiltersOpen}
            className={`relative flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-[11px] transition-colors ${
              hasActiveFilters
                ? 'bg-brand-soft text-brand-strong'
                : 'bg-soft text-muted-foreground hover:text-foreground'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {hasActiveFilters && (
              <span className="absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-1 text-[8.5px] font-extrabold text-primary-foreground">
                •
              </span>
            )}
          </button>

          {mobileQuery.length > 0 ? (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Limpiar búsqueda"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-soft-2 text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleVoiceSearch}
              aria-label="Buscar por voz"
              title="Buscar por voz"
              className="flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-[11px] bg-brand-soft text-brand-strong"
            >
              <Mic className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {!isSearchFocusedView && heroQueue.orderedAds.length > 0 && (
        <AdHeroCarousel ads={heroQueue.orderedAds} businesses={businesses} />
      )}

      {/* Barra de filtros activos (en móvil se despliega al tocar el botón dentro del buscador) */}
      {hasActiveFilters && (
        <div
          className={`mx-auto w-full max-w-[1220px] px-3.5 pt-2.5 sm:px-5 ${
            mobileActiveFiltersOpen ? 'block' : 'hidden sm:block'
          }`}
        >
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
                {activeZone.sectors?.find((s) => s.value === filters.sector)?.shortLabel ||
                  activeZone.sectors?.find((s) => s.value === filters.sector)?.label ||
                  getSectorShortLabel(filters.sector)}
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
        </div>
      )}

      {/* Chips limpios móvil en fondo card (no primary): Ofertas · Cashea · Abierto ahora · Con descuento · Cerca de mí */}
      <div className="border-b border-border bg-card px-3.5 py-2.5 sm:hidden">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={() => {
              resetFilters();
              setSearchViewMode(false);
            }}
            className={`inline-flex h-[30px] shrink-0 cursor-pointer items-center rounded-full border px-3 text-[11px] font-bold ${
              !hasActiveFilters
                ? 'border-foreground bg-foreground text-background'
                : 'border-border bg-card text-ink-2'
            }`}
          >
            Ofertas
          </button>
          <button
            type="button"
            onClick={() =>
              setFilter('paymentMethod', filters.paymentMethod === 'cashea' ? 'all' : 'cashea')
            }
            aria-pressed={filters.paymentMethod === 'cashea'}
            className={`inline-flex h-[30px] shrink-0 cursor-pointer items-center rounded-full border px-3 text-[11px] font-bold ${
              filters.paymentMethod === 'cashea'
                ? 'border-[#F0DD8A] bg-cashea text-cashea-ink'
                : 'border-border bg-card text-ink-2'
            }`}
          >
            Cashea
          </button>
          <button
            type="button"
            onClick={() => setFilter('onlyOpenNow', !filters.onlyOpenNow)}
            aria-pressed={filters.onlyOpenNow}
            className={`inline-flex h-[30px] shrink-0 cursor-pointer items-center rounded-full border px-3 text-[11px] font-bold ${
              filters.onlyOpenNow
                ? 'border-success bg-success text-white'
                : 'border-border bg-card text-ink-2'
            }`}
          >
            Abierto ahora
          </button>
          <button
            type="button"
            onClick={() => setFilter('onlyDiscounted', !filters.onlyDiscounted)}
            aria-pressed={filters.onlyDiscounted}
            className={`inline-flex h-[30px] shrink-0 cursor-pointer items-center rounded-full border px-3 text-[11px] font-bold ${
              filters.onlyDiscounted
                ? 'border-foreground bg-foreground text-background'
                : 'border-border bg-card text-ink-2'
            }`}
          >
            Con descuento
          </button>
          <button
            type="button"
            onClick={() => setFilter('nearMe', !filters.nearMe)}
            aria-pressed={filters.nearMe}
            className={`inline-flex h-[30px] shrink-0 cursor-pointer items-center gap-1 rounded-full border px-3 text-[11px] font-bold ${
              filters.nearMe
                ? 'border-[#FFD9CB] bg-brand-soft text-brand-strong'
                : 'border-border bg-card text-ink-2'
            }`}
          >
            <Navigation className="h-3 w-3" />
            Cerca de mí
          </button>
        </div>
      </div>

      {/* ================================================================
          TIRA BLANCA DE CATEGORÍAS (todas visibles con scroll horizontal)
          ================================================================ */}
      <section aria-label="Explora por categoría" className="border-y border-border bg-card">
        <div className="mx-auto max-w-[1220px] px-2.5 py-3 sm:px-5 sm:py-4">
          <div className="flex flex-nowrap items-start gap-2.5 overflow-x-auto no-scrollbar sm:gap-3.5">
            {EXPLORE_CATEGORY_TILES.map(({ id, category, label, fullTitle, icon: Icon }) => {
              const active = selectedCategoryIds.includes(category);
              const sub = CATEGORY_SUBTITLES[id];
              return (
                <button
                  key={`tile-cat-${id}`}
                  type="button"
                  aria-label={label}
                  aria-pressed={active}
                  title={fullTitle}
                  onClick={() => toggleCategoryFilter(category)}
                  className="group flex w-[62px] shrink-0 cursor-pointer flex-col items-center gap-1.5 sm:w-[96px]"
                >
                  <span
                    className={`flex h-[46px] w-[46px] items-center justify-center rounded-[16px] bg-brand-soft text-brand-strong transition-transform group-hover:scale-105 sm:h-[54px] sm:w-[54px] sm:rounded-[18px] ${
                      active ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : ''
                    }`}
                  >
                    <Icon className="h-5 w-5 sm:h-[23px] sm:w-[23px]" strokeWidth={2} />
                  </span>
                  <b className="max-w-full truncate text-[10px] leading-none font-bold text-ink-2 sm:text-[11.5px]">
                    {label}
                  </b>
                  {sub && (
                    <span className="hidden max-w-full truncate text-[9.5px] font-semibold text-muted-2 sm:block">
                      {sub}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================
          CONTENEDOR PRINCIPAL CENTRADO (max-w-1220px, aire limpio)
          ================================================================ */}
      <div className="mx-auto w-full max-w-[1220px] space-y-7 px-3.5 pt-3.5 pb-6 sm:space-y-9 sm:px-5 sm:pt-8">
        {(errorOffers || errorBusinesses) && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-accent-flash/30 bg-red-tint px-4 py-3 text-xs font-bold text-foreground"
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

        {/* Banner de cercanía móvil con combinación primary */}
        {!isSearchFocusedView && (
          <div className="flex h-[38px] items-center gap-2 rounded-[12px] border border-primary/25 bg-brand-soft pr-1.5 pl-2.5 text-[10.5px] font-semibold text-brand-strong sm:hidden">
            <span className="h-2 w-2 shrink-0 rounded-full bg-primary shadow-[0_0_0_3px_rgba(201,52,14,0.18)]" />
            <span className="min-w-0 flex-1 truncate">
              <b className="font-extrabold">
                {filteredOffers.length} {filteredOffers.length === 1 ? 'oferta' : 'ofertas'}
              </b>{' '}
              a menos de 500 m
            </span>
            <button
              type="button"
              onClick={openRadarDrawer}
              className="h-[26px] shrink-0 cursor-pointer rounded-[8px] bg-primary px-2.5 text-[9.5px] font-extrabold whitespace-nowrap text-primary-foreground"
            >
              Activar avisos
            </button>
          </div>
        )}

      {/* ================================================================
          SECCIÓN 1: OFERTAS CERCA DE TI (100% sitio-web.html + sitio-movil.html)
          ================================================================ */}
      <section
        ref={offersSectionRef}
        id="ofertas-cerca"
        aria-labelledby="offers-heading"
        className={`space-y-3.5 scroll-mt-20 sm:space-y-4 ${
          isSearchFocusedView ? 'hidden' : 'block'
        }`}
      >
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2
              id="offers-heading"
              className="font-display text-[22px] leading-[1.06] font-bold tracking-[-0.028em] text-foreground sm:text-[30px]"
            >
              Ofertas cerca de ti
              <span className="sr-only"> · Ofertas Calientes Hoy</span>
            </h2>
            <p className="mt-1 hidden text-xs font-medium text-muted-foreground sm:block sm:text-[12.5px]">
              Elegidas en comercios de {activeZone.short_name}. Precio, distancia y estado siempre a
              la vista.
            </p>
          </div>
          <Link
            to={exploreMapUrl}
            className="inline-flex shrink-0 items-center gap-1 pb-0.5 text-xs font-extrabold whitespace-nowrap text-brand-strong hover:underline"
          >
            <span className="sm:hidden">Ver todas</span>
            <span className="hidden sm:inline">Ver todas las ofertas</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Fila de filtros limpios en escritorio (100% sitio-web.html) */}
        <section
          aria-label="Filtros por categoría y pagos"
          className="hidden sm:block"
        >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetFilters}
            className={`inline-flex h-[32px] cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-bold transition-colors ${
              !hasActiveFilters
                ? 'border-foreground bg-foreground text-background shadow-[0_3px_8px_rgba(17,24,39,0.18)]'
                : 'border-border bg-card text-ink-2 hover:border-[var(--line-2)]'
            }`}
          >
            <SlidersHorizontal className="h-3 w-3 text-[#FF8E6C]" />
            Todos
          </button>
          <button
            type="button"
            onClick={() => setFilter('onlyOpenNow', !filters.onlyOpenNow)}
            aria-pressed={filters.onlyOpenNow}
            className={`inline-flex h-[32px] cursor-pointer items-center rounded-full border px-3 text-[11.5px] font-bold transition-colors ${
              filters.onlyOpenNow
                ? 'border-success bg-success text-white'
                : 'border-border bg-card text-ink-2 hover:border-[var(--line-2)]'
            }`}
          >
            Abierto ahora
          </button>
          <button
            type="button"
            onClick={() =>
              setFilter('paymentMethod', filters.paymentMethod === 'cashea' ? 'all' : 'cashea')
            }
            aria-pressed={filters.paymentMethod === 'cashea'}
            className={`inline-flex h-[32px] cursor-pointer items-center rounded-full border px-3 text-[11.5px] font-bold transition-colors ${
              filters.paymentMethod === 'cashea'
                ? 'border-[#F0DD8A] bg-cashea text-cashea-ink'
                : 'border-border bg-card text-ink-2 hover:border-[var(--line-2)]'
            }`}
          >
            Cashea
          </button>
          <button
            type="button"
            onClick={() => setFilter('onlyDiscounted', !filters.onlyDiscounted)}
            aria-pressed={filters.onlyDiscounted}
            className={`inline-flex h-[32px] cursor-pointer items-center rounded-full border px-3 text-[11.5px] font-bold transition-colors ${
              filters.onlyDiscounted
                ? 'border-foreground bg-foreground text-background'
                : 'border-border bg-card text-ink-2 hover:border-[var(--line-2)]'
            }`}
          >
            Con descuento
          </button>
          <button
            type="button"
            onClick={() => setFilter('nearMe', !filters.nearMe)}
            aria-pressed={filters.nearMe}
            className={`inline-flex h-[32px] cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-bold transition-colors ${
              filters.nearMe
                ? 'border-brand-strong bg-brand-strong text-white'
                : 'border-[#FFD9CB] bg-brand-soft text-brand-strong dark:border-brand-border'
            }`}
          >
            <Navigation className="h-3 w-3" />
            Cerca de mí
          </button>

          <label className="ml-auto inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-card px-3 text-[11px] font-bold text-ink-2">
            <span>Orden:</span>
            <select
              aria-label="Ordenar ofertas"
              value={searchSort}
              onChange={(e) => setSearchSort(e.target.value as SearchSortMode)}
              className="h-[32px] cursor-pointer bg-transparent font-extrabold text-foreground focus:outline-none"
            >
              <option value="nearest">más cerca primero</option>
              <option value="relevant">más relevantes</option>
              <option value="cheapest">más económicos</option>
              <option value="rating">mejor calificados</option>
            </select>
          </label>
        </div>
        </section>

        {loadingOffers ? (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <OfferCardSkeleton key={n} />
            ))}
          </div>
        ) : filteredOffers.length === 0 ? (
          <div className="flex flex-col items-center gap-2.5 rounded-[20px] border border-border bg-card p-6 text-center text-sm text-muted-foreground shadow-[var(--shadow-card)]">
            <p>
              No hay ofertas activas con los filtros actuales.
              {hasActiveFilters && (
                <>
                  {' '}
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="cursor-pointer font-bold text-primary underline"
                  >
                    Ver todas las ofertas de {activeZone.short_name}
                  </button>
                </>
              )}
            </p>
            <Link
              to="/publicar"
              className="inline-flex h-9 items-center gap-1.5 rounded-[11px] bg-primary px-4 text-xs font-extrabold text-primary-foreground shadow-[0_4px_10px_rgba(201,52,14,0.2)] hover:bg-primary-hover"
            >
              <Store className="h-3.5 w-3.5" />
              Publicar mi comercio y ofertas
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Carrusel en móvil + grid de 4 columnas en desktop */}
            <div className="flex flex-nowrap gap-3 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar sm:grid sm:grid-cols-2 sm:gap-3.5 sm:overflow-visible sm:pb-0 lg:grid-cols-4">
              {visibleOffers.map((offer, idx) => (
                <div
                  key={offer.id}
                  className="w-[84vw] max-w-[330px] shrink-0 snap-start sm:w-auto sm:max-w-none"
                >
                  <OfferCard
                    offer={offer}
                    variant="featured"
                    priorityImage={idx < 4}
                    distanceLabel={
                      formatDistance(
                        distanceTo(offer.business.latitude, offer.business.longitude),
                      ) ?? undefined
                    }
                  />
                </div>
              ))}
              {visibleOffers.length > 0 &&
                visibleOffers.length < 4 &&
                offersFillQueue.visibleAds
                  .slice(0, 4 - visibleOffers.length)
                  .map((ad, idx) => {
                    const adBiz = businesses.find(
                      (b) =>
                        (ad.business_id && b.id === ad.business_id) ||
                        (ad.business_slug && b.slug === ad.business_slug),
                    );
                    return (
                      <AdaptiveAdCard
                        key={`offer-fill-ad-${ad.id}`}
                        ad={ad}
                        variant="offer_fill_card"
                        businesses={businesses}
                        zoneShortName={activeZone.short_name}
                        activeOffersCount={adBiz ? (activeOffersCountByBiz.get(adBiz.id) ?? 0) : 0}
                        distanceLabel={
                          adBiz
                            ? formatDistance(distanceTo(adBiz.latitude, adBiz.longitude)) ?? undefined
                            : undefined
                        }
                        remainingSec={idx === 0 ? offersFillQueue.remainingSec : undefined}
                        totalDurationSec={idx === 0 ? offersFillQueue.totalDurationSec : undefined}
                        onMouseEnter={() => offersFillQueue.setPaused(true)}
                        onMouseLeave={() => offersFillQueue.setPaused(false)}
                      />
                    );
                  })}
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
          SECCIÓN 2: MAPA Y LISTA CONECTADOS (100% sitio-web.html + sitio-movil.html)
          ================================================================ */}
      {!isSearchFocusedView && (
        <ZoneConnectedMapSection
          zoneShortName={activeZone.short_name || 'Catia'}
          centerLat={activeZone.center_lat || 10.5117}
          centerLng={activeZone.center_lng || -66.9422}
          exploreMapUrl={exploreMapUrl}
          offers={filteredOffers}
          businesses={verifiedBusinesses}
          userCoords={userCoords}
          onUserCoordsChange={setUserCoords}
          formatDistanceFor={(lat, lng) => formatDistance(distanceTo(lat, lng)) ?? undefined}
        />
      )}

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
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-border bg-card text-primary">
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
              <h2 className="enc-display text-[27px] font-extrabold text-foreground sm:text-[32px]">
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
                className="h-9 shrink-0 cursor-pointer rounded-full border border-border bg-card px-2.5 pr-6 text-[11.5px] font-extrabold text-foreground focus:border-primary focus:outline-none"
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
          SECCIÓN 3: COMERCIOS VERIFICADOS EN [ZONA] (100% sitio-web.html)
          ================================================================ */}
      {!isSearchFocusedView && !filters.onlyCommunity && (
        <section
          ref={verifiedSectionRef}
          id="comercios-verificados"
          aria-labelledby="businesses-heading"
          className="space-y-4 scroll-mt-20"
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2
                id="businesses-heading"
                className="font-display text-[22px] leading-[1.06] font-bold tracking-[-0.028em] text-foreground sm:text-[30px]"
              >
                Comercios en {activeZone.short_name}
              </h2>
              <p className="mt-1 hidden text-xs font-medium text-muted-foreground sm:block sm:text-[12.5px]">
                Mostrando <strong className="text-foreground">{visibleVerified.length}</strong> de{' '}
                <strong className="text-foreground">{totalVerifiedInZone}</strong>{' '}
                {verifiedCategoryPhrase} {activeZone.name} · Con reseñas, horario confirmado y formas
                de pago reales.
              </p>
            </div>
            <Link
              to={exploreMapUrl}
              className="inline-flex shrink-0 items-center gap-1 pb-0.5 text-xs font-extrabold whitespace-nowrap text-brand-strong hover:underline"
            >
              Ver todos
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loadingVerified ? (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <OfferCardSkeleton key={n} />
              ))}
            </div>
          ) : verifiedBusinesses.length === 0 ? (
            <div className="flex flex-col items-center gap-2.5 rounded-[20px] border border-border bg-card p-6 text-center text-sm text-muted-foreground shadow-[var(--shadow-card)]">
              <p>
                No hay {verifiedCategoryPhrase} con ese filtro.
                {hasActiveFilters && (
                  <>
                    {' '}
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="cursor-pointer font-bold text-primary underline"
                    >
                      Ver todo {activeZone.short_name}
                    </button>
                  </>
                )}
              </p>
              <Link
                to="/publicar"
                className="inline-flex h-9 items-center gap-1.5 rounded-[11px] bg-primary px-4 text-xs font-extrabold text-primary-foreground shadow-[0_4px_10px_rgba(201,52,14,0.2)] hover:bg-primary-hover"
              >
                <Store className="h-3.5 w-3.5" />
                Publica tu comercio
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-nowrap gap-3 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar sm:grid sm:grid-cols-2 sm:gap-3.5 sm:overflow-visible sm:pb-0 lg:grid-cols-4">
                {visibleVerified.map((biz) => (
                  <div
                    key={biz.id}
                    className="w-[84vw] max-w-[330px] shrink-0 snap-start sm:w-auto sm:max-w-none"
                  >
                    <BusinessCard
                      business={biz}
                      activeOffersCount={activeOffersCountByBiz.get(biz.id) ?? 0}
                      distanceLabel={
                        formatDistance(distanceTo(biz.latitude, biz.longitude)) ?? undefined
                      }
                    />
                  </div>
                ))}
                {verifiedAdsQueue.visibleAds.map((ad, idx) => {
                  const adBiz = businesses.find(
                    (b) =>
                      (ad.business_id && b.id === ad.business_id) ||
                      (ad.business_slug && b.slug === ad.business_slug),
                  );
                  return (
                    <div
                      key={`verified-ad-${ad.id}`}
                      className="w-[84vw] max-w-[330px] shrink-0 snap-start sm:w-auto sm:max-w-none"
                    >
                      <AdaptiveAdCard
                        ad={ad}
                        variant="verified_card"
                        businesses={businesses}
                        zoneShortName={activeZone.short_name}
                        activeOffersCount={adBiz ? (activeOffersCountByBiz.get(adBiz.id) ?? 0) : 0}
                        distanceLabel={
                          adBiz
                            ? formatDistance(distanceTo(adBiz.latitude, adBiz.longitude)) ?? undefined
                            : undefined
                        }
                        remainingSec={idx === 0 ? verifiedAdsQueue.remainingSec : undefined}
                        totalDurationSec={idx === 0 ? verifiedAdsQueue.totalDurationSec : undefined}
                        onMouseEnter={() => verifiedAdsQueue.setPaused(true)}
                        onMouseLeave={() => verifiedAdsQueue.setPaused(false)}
                      />
                    </div>
                  );
                })}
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
          BANNER PARA COMERCIOS (100% sitio-web.html + sitio-movil.html)
          ================================================================ */}
      {!isSearchFocusedView && (
        <section
          aria-label="Publica tu negocio"
          className="relative flex flex-col justify-between gap-6 overflow-hidden rounded-[26px] border border-[#FFDDD0] bg-gradient-to-br from-[#FFF5F0] via-[#FFEDE4] to-[#FFE2D4] p-6 sm:p-8 lg:flex-row lg:items-center dark:border-brand-border dark:from-[#261813] dark:via-[#221612] dark:to-[#1C1310]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-52 hidden h-64 w-64 rounded-full bg-white/45 lg:block dark:bg-white/5"
          />
          <div className="relative z-10">
            <span className="inline-flex h-[28px] items-center gap-1.5 rounded-full border border-[#FFD3C3] bg-card px-3 text-[10px] font-extrabold tracking-[0.07em] text-brand-strong uppercase dark:border-brand-border">
              <Store className="h-3.5 w-3.5" />
              Para comercios
            </span>
            <h2 className="font-display mt-3 max-w-[640px] text-[22px] leading-[1.1] font-bold tracking-[-0.028em] text-foreground sm:text-[30px]">
              ¿Tienes un negocio en {activeZone.short_name}? Haz que los vecinos te encuentren.
            </h2>
            <p className="mt-2 hidden max-w-[600px] text-xs leading-relaxed font-medium text-[#6B4A3E] sm:block sm:text-[13px] dark:text-muted-foreground">
              Publica tus ofertas, aparece en el mapa y recibe preguntas por WhatsApp. Sin
              comisiones por venta y con acompañamiento para subir tus fotos.
            </p>
          </div>

          <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-2.5">
            <Link
              to="/publicar"
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[14px] bg-primary px-5 text-[13px] font-extrabold whitespace-nowrap text-primary-foreground shadow-[0_6px_14px_rgba(201,52,14,0.24)] transition-colors hover:bg-primary-hover sm:flex-none"
            >
              Publica tu negocio
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/publicar#planes"
              className="hidden h-12 items-center justify-center rounded-[14px] border border-[var(--line-2)] bg-card px-5 text-[13px] font-extrabold whitespace-nowrap text-foreground shadow-[var(--shadow-soft)] transition-colors hover:border-primary hover:text-primary sm:inline-flex"
            >
              Conocer planes
            </Link>
          </div>
        </section>
      )}

      {/* ================================================================
          SECCIÓN 3.5: PUBLICIDAD EXTRA 2 COLUMNAS (ordenada + temporizador)
          ================================================================ */}
      {!isSearchFocusedView && extra2ColQueue.visibleAds.length > 0 && (
        <section
          aria-label="Publicidad destacada en 2 columnas"
          className="space-y-3"
          onMouseEnter={() => extra2ColQueue.setPaused(true)}
          onMouseLeave={() => extra2ColQueue.setPaused(false)}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-[10px] font-extrabold tracking-[0.06em] text-brand-strong uppercase">
                <Megaphone className="h-3 w-3" />
                Publicidad destacada
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-muted-foreground">
                <Clock className="h-3 w-3 text-primary" />
                {extra2ColQueue.remainingSec}s
              </span>
            </div>
            {extra2ColQueue.orderedAds.length > 2 && (
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] font-bold text-muted-foreground">
                  {extra2ColQueue.cursor + 1}/{extra2ColQueue.orderedAds.length}
                </span>
                <button
                  type="button"
                  onClick={extra2ColQueue.prev}
                  aria-label="Publicidad anterior"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground hover:border-primary hover:text-primary"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={extra2ColQueue.next}
                  aria-label="Siguiente publicidad"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground hover:border-primary hover:text-primary"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div
            className={`grid grid-cols-1 gap-3.5 ${
              extra2ColQueue.visibleAds.length > 1 ? 'md:grid-cols-2' : ''
            }`}
          >
            {extra2ColQueue.visibleAds.map((ad, idx) => {
              const adBiz = businesses.find(
                (b) =>
                  (ad.business_id && b.id === ad.business_id) ||
                  (ad.business_slug && b.slug === ad.business_slug),
              );
              return (
                <AdaptiveAdCard
                  key={`extra-2col-${ad.id}`}
                  ad={ad}
                  variant="extra_2col"
                  businesses={businesses}
                  zoneShortName={activeZone.short_name}
                  activeOffersCount={adBiz ? (activeOffersCountByBiz.get(adBiz.id) ?? 0) : 0}
                  distanceLabel={
                    adBiz
                      ? formatDistance(distanceTo(adBiz.latitude, adBiz.longitude)) ?? undefined
                      : undefined
                  }
                  remainingSec={idx === 0 ? extra2ColQueue.remainingSec : undefined}
                  totalDurationSec={idx === 0 ? extra2ColQueue.totalDurationSec : undefined}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* ================================================================
          SECCIÓN 4: OTROS NEGOCIOS (10 iniciales, sin publicidad, Ver más +25)
          ================================================================ */}
      {!isSearchFocusedView && !filters.onlyVerified && (loadingBusinesses || unverifiedBusinesses.length > 0) && (
        <section
          ref={communitySectionRef}
          aria-labelledby="community-heading"
          className="space-y-3.5 scroll-mt-20 sm:space-y-4"
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2
                id="community-heading"
                className="font-display text-[22px] leading-[1.06] font-bold tracking-[-0.025em] text-foreground sm:text-[26px]"
              >
                Otros comercios en {activeZone.short_name}
              </h2>
              <p className="mt-1 hidden text-xs font-medium text-muted-foreground sm:block">
                Mostrando {visibleCommunity.length} de {unverifiedBusinesses.length} comercios
                comunitarios · Reclama tu negocio como dueño para destacar.
              </p>
            </div>
            <Link
              to={exploreMapUrl}
              className="inline-flex shrink-0 items-center gap-1 pb-0.5 text-xs font-extrabold whitespace-nowrap text-brand-strong hover:underline"
            >
              Ver todos
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loadingVerified ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <CompactBusinessCardSkeleton key={n} />
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {visibleCommunity.map((biz, idx) => (
                  <div key={biz.id} className={idx >= 6 ? 'hidden sm:block' : ''}>
                    <CompactBusinessCard
                      business={biz}
                      zoneLogoUrl={activeZoneLogoUrl}
                      distanceLabel={
                        formatDistance(distanceTo(biz.latitude, biz.longitude)) ?? undefined
                      }
                    />
                  </div>
                ))}
              </div>

              {hasMoreCommunity && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCommunityVisibleCount((prev) =>
                        Math.min(prev + COMMUNITY_PAGE_SIZE, unverifiedBusinesses.length),
                      )
                    }
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] border border-[var(--line-2)] bg-card px-5 text-xs font-extrabold text-foreground shadow-[var(--shadow-soft)] transition-colors hover:border-primary hover:text-primary"
                  >
                    Ver todos ({visibleCommunity.length} de {unverifiedBusinesses.length})
                  </button>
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
          className="hard-card space-y-3 border-brand-border bg-brand-soft/60 p-4"
        >
          <div>
            <h2
              id="nearby-zones-heading"
              className="enc-display text-xl font-extrabold text-foreground"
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

      {/* Boletín y Contacto (limpio al final) */}
      {!isSearchFocusedView && (
        <ContactNewsletterSection
          zoneId={activeZone.id || 'zone-catia'}
          zoneName={activeZone.short_name || activeZone.name}
        />
      )}

      {/* Botón flotante Subir al inicio tras scroll largo */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Volver arriba"
          title="Subir al inicio"
          className="hard-icon-btn fixed right-4 bottom-24 z-30 h-11 w-11 rounded-full bg-card text-foreground shadow-[var(--shadow-pop)] sm:right-4 sm:bottom-20"
        >
          <ArrowUp className="h-5 w-5" strokeWidth={2.5} />
        </button>
      )}
      </div>
    </div>
  );
}
