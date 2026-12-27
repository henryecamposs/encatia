// Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas)
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Film,
  Globe,
  Heart,
  Inbox,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  Receipt,
  RefreshCw,
  Share2,
  ShieldAlert,
  Sparkles,
  Star,
  ThumbsUp,
  Ticket,
  Truck,
} from 'lucide-react';
import {
  DAY_LABELS,
  DAY_ORDER,
  EMPTY_ZONE_PLACEHOLDER,
  ENCATIA_SALES_WHATSAPP,
  getCategoryShortLabel,
  getPaymentLabel,
  getSectorLabel,
  getSectorShortLabel,
} from '@/domain/constants';
import { haversineMeters, stripSystemGeoCodes } from '@/domain/geo-scanner';
import { appendUtmToUrl } from '@/domain/message-templates';
import { detectTrafficSourceFromLocation } from '@/domain/radar';
import {
  calculateGlobalBusinessScore,
  collectPermittedDeviceMetadata,
  DEFAULT_PUBLIC_VISIBILITY,
  formatFollowersWithPlus,
} from '@/domain/reputation';
import { formatOfferPriceDisplay, formatPhoneDisplay, offerHasNoInitial } from '@/domain/semantic-search';
import {
  getBrowserNotificationPermission,
  recordDeviceVisitedPlace,
  trackUserActivity,
} from '@/domain/user-analytics';
import { SeoHead } from '@/components/seo/SeoHead';
import { buildBusinessSeo, CANONICAL_ROOT_DOMAIN, slugifySeoTag } from '@/domain/seo';
import { SocialShareBar } from '@/features/messaging/SocialShareBar';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import {
  formatCaracasShortDate,
  formatRemainingTimeCaracas,
  isBusinessOpenNow,
  isExpiredTimestamp,
} from '@/domain/time-caracas';
import {
  useBusinessBySlug,
  useBusinessMetrics,
  useBusinessOffers,
  useBusinessReviews,
  useCaptureLeadMutation,
  useInfiniteGoogleReviews,
  usePublicidades,
  useRecordMetricMutation,
  useResolvedZone,
  useSyncGoogleBusinessMutation,
  useToggleBusinessLikeMutation,
  useUpdateBusinessMutation,
} from '@/data/queries';
import { getSupabaseClient } from '@/data/supabase-client';
import {
  collectBusinessImageUrls,
  isGenericCategoryFallbackUrl,
} from '@/components/ui/SmartBusinessImage';
import { useAppStore } from '@/store/useAppStore';
import { BusinessStatsCards } from '@/components/ui/BusinessStatsCards';
import { Button } from '@/components/ui/Button';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';

type DetailTab = 'ofertas' | 'servicios' | 'caracteristicas' | 'opiniones' | 'como_llegar' | 'publicidades';

export function BusinessDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const trafficSource = useMemo(
    () =>
      detectTrafficSourceFromLocation(
        location.search,
        typeof document !== 'undefined' ? document.referrer : '',
      ),
    [location.search],
  );
  const isQrFachada = trafficSource === 'qr_fachada';

  const { data: business, isLoading } = useBusinessBySlug(slug);
  const { data: businessMetrics, isLoading: metricsLoading } = useBusinessMetrics(
    business?.is_verified ? business.id : undefined,
  );
  const { data: offers = [] } = useBusinessOffers(business?.id);
  const { data: reviews = [] } = useBusinessReviews(business?.id);
  const { data: allPublicidades = [] } = usePublicidades(business?.zone_id);
  const businessAds = useMemo(
    () =>
      allPublicidades.filter(
        (ad) =>
          ad.is_active &&
          ((business?.id && ad.business_id === business.id) ||
            (business?.slug && ad.business_slug === business.slug)),
      ),
    [allPublicidades, business?.id, business?.slug],
  );

  const activeZoneSlug = useAppStore((s) => s.activeZoneSlug);
  const { data: activeZone = EMPTY_ZONE_PLACEHOLDER } = useResolvedZone(activeZoneSlug);

  const openChat = useAppStore((s) => s.openChat);
  const openImageViewer = useAppStore((s) => s.openImageViewer);
  const openReviewModal = useAppStore((s) => s.openReviewModal);
  const openCouponLeadModal = useAppStore((s) => s.openCouponLeadModal);
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const revealedOfferIds = useAppStore((s) => s.revealedOfferIds);
  const markOfferRevealed = useAppStore((s) => s.markOfferRevealed);
  const saveWalletCoupon = useAppStore((s) => s.saveWalletCoupon);
  const favoriteBusinessIds = useAppStore((s) => s.favoriteBusinessIds);
  const toggleFavoriteBusiness = useAppStore((s) => s.toggleFavoriteBusiness);
  const likedBusinessIds = useAppStore((s) => s.likedBusinessIds);
  const setLikedBusinessState = useAppStore((s) => s.setLikedBusinessState);
  const adminAuthenticated = useAppStore((s) => s.adminAuthenticated);
  const merchantSession = useAppStore((s) => s.merchantSession);

  const recordMetric = useRecordMetricMutation();
  const captureLead = useCaptureLeadMutation();
  const toggleLikeMutation = useToggleBusinessLikeMutation();
  const updateBusinessMutation = useUpdateBusinessMutation();
  const syncGoogleMutation = useSyncGoogleBusinessMutation();
  const { dispatchMessage } = useProgrammedMessenger();

  const [coverNotice, setCoverNotice] = useState<string | null>(null);
  const [googleSyncUrl, setGoogleSyncUrl] = useState('');
  const [googleSyncStructure, setGoogleSyncStructure] = useState(false);
  const [googleSyncBoxOpen, setGoogleSyncBoxOpen] = useState(false);
  const [googleSyncNotice, setGoogleSyncNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('ofertas');
  const [selectedHeroOfferId, setSelectedHeroOfferId] = useState<string | null>(null);
  const trackedRef = useRef<string | null>(null);
  const tabsSectionRef = useRef<HTMLDivElement | null>(null);
  const reviewsSentinelRef = useRef<HTMLDivElement | null>(null);

  const scrollToTab = (tab: DetailTab) => {
    setActiveTab(tab);
    window.setTimeout(() => {
      tabsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  useEffect(() => {
    setSelectedHeroOfferId(null);
    const params = new URLSearchParams(window.location.search);
    const requestedTab = params.get('tab');
    if (
      requestedTab === 'ofertas' ||
      requestedTab === 'servicios' ||
      requestedTab === 'caracteristicas' ||
      requestedTab === 'opiniones' ||
      requestedTab === 'como_llegar'
    ) {
      setActiveTab(requestedTab);
    } else {
      setActiveTab('ofertas');
    }
  }, [business?.id]);

  useEffect(() => {
    if (business && trackedRef.current !== business.id) {
      trackedRef.current = business.id;
      recordMetric.mutate({
        businessId: business.id,
        eventType: 'profile_view',
        deviceId: visitorIdentity.deviceId,
        trafficSource,
      });
      if (getBrowserNotificationPermission() === 'granted') {
        recordDeviceVisitedPlace({
          zone_id: business.zone_id ?? activeZone.id ?? null,
          sector_slug: business.sector,
          block_id: business.block_id ?? null,
          business_id: business.id,
          category: business.category,
          latitude: business.latitude ?? null,
          longitude: business.longitude ?? null,
          visit_source: trafficSource,
        });
      }
      if (trafficSource === 'qr_fachada') {
        trackUserActivity({
          eventType: 'qr_fachada_scanned',
          stateId: business.state_id ?? null,
          zoneId: business.zone_id ?? activeZone.id ?? null,
          sectorSlug: business.sector,
          businessId: business.id,
          metadata: { business_slug: business.slug },
        });
      }
      trackUserActivity({
        eventType: 'business_viewed',
        stateId: business.state_id ?? null,
        zoneId: business.zone_id ?? activeZone.id ?? null,
        sectorSlug: business.sector,
        businessId: business.id,
        metadata: {
          business_slug: business.slug,
          business_name: business.name,
          category: business.category,
          is_verified: business.is_verified,
        },
      });
    }
  }, [business, recordMetric, visitorIdentity.deviceId, activeZone.id, trafficSource]);

  const ratingSummary = useMemo(() => {
    if (!business) return calculateGlobalBusinessScore([]);
    return calculateGlobalBusinessScore(
      reviews,
      business.baseline_rating,
      business.baseline_reviews_count,
    );
  }, [business, reviews]);

  const googleReviews = useMemo(() => business?.google_reviews ?? [], [business?.google_reviews]);
  const {
    data: infiniteGooglePages,
    hasNextPage: hasMoreGoogleReviews,
    isFetchingNextPage: loadingMoreGoogleReviews,
    fetchNextPage: fetchMoreGoogleReviews,
  } = useInfiniteGoogleReviews(business?.id, googleReviews, 10);

  const visibleGoogleReviews = useMemo(() => {
    const pages = infiniteGooglePages?.pages ?? [];
    if (pages.length === 0) return googleReviews.slice(0, 10);
    return pages.flatMap((p) => p.items);
  }, [infiniteGooglePages, googleReviews]);

  useEffect(() => {
    if (activeTab !== 'opiniones' || !hasMoreGoogleReviews) return;
    const target = reviewsSentinelRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !loadingMoreGoogleReviews) {
          void fetchMoreGoogleReviews();
        }
      },
      { rootMargin: '120px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [activeTab, hasMoreGoogleReviews, loadingMoreGoogleReviews, fetchMoreGoogleReviews]);

  const hasGoogleBusinessData =
    Boolean(business?.baseline_rating) ||
    Boolean(business?.baseline_reviews_count && business.baseline_reviews_count > 0) ||
    googleReviews.length > 0;

  const allBusinessPhotos = useMemo(
    () => (business ? collectBusinessImageUrls(business) : []),
    [business],
  );
  const realBusinessPhotos = useMemo(
    () => allBusinessPhotos.filter((u) => !isGenericCategoryFallbackUrl(u)),
    [allBusinessPhotos],
  );
  const extraFeatures = useMemo(
    () => business?.metadata?.attributes?.extra_features ?? [],
    [business],
  );
  const canSelectCover = Boolean(
    business && (adminAuthenticated || merchantSession?.businessId === business.id),
  );
  const canSyncGoogle = canSelectCover;

  const handleSyncFromGoogle = async () => {
    if (!business) return;
    setGoogleSyncNotice(null);
    try {
      let adminAccessToken: string | undefined;
      if (adminAuthenticated) {
        const supa = getSupabaseClient();
        if (supa) {
          const { data } = await supa.auth.getSession();
          const session = data.session;
          const isExpiring =
            !session?.access_token ||
            (typeof session.expires_at === 'number' && session.expires_at * 1000 < Date.now() + 60_000);
          if (isExpiring) {
            const { data: refreshed } = await supa.auth.refreshSession();
            adminAccessToken = refreshed.session?.access_token;
          } else {
            adminAccessToken = session.access_token;
          }
        }
      }
      const hasMerchantCreds = Boolean(
        merchantSession?.businessId === business.id && merchantSession.pin,
      );
      if (!adminAccessToken && !hasMerchantCreds) {
        setGoogleSyncNotice({
          type: 'error',
          text: 'Tu sesión de administrador expiró en este navegador. Vuelve a iniciar sesión en /admin para sincronizar.',
        });
        return;
      }
      const res = await syncGoogleMutation.mutateAsync({
        businessId: business.id,
        slug: business.slug,
        payload: {
          google_url: googleSyncUrl.trim() || undefined,
          force: adminAuthenticated,
          sync_mode: 'single',
          sync_structure: Boolean(googleSyncUrl.trim() || googleSyncStructure),
          fetch_all_reviews: true,
          admin_access_token: adminAccessToken,
          ...(hasMerchantCreds && merchantSession
            ? {
                merchant_phone: merchantSession.phone,
                merchant_pin: merchantSession.pin,
              }
            : {}),
        },
      });
      setGoogleSyncBoxOpen(false);
      setGoogleSyncUrl('');
      setGoogleSyncNotice({
        type: 'success',
        text: `Ficha actualizada (${res.source}): ${res.rating ? `${res.rating.toFixed(1)} ★ · ` : ''}${res.reviews_count} opiniones (${res.google_reviews_saved} guardadas, ${res.google_reviews_new} nuevas, ${res.photos_added} fotos nuevas${res.structure_updated ? ', estructura/dirección actualizada' : ''}).`,
      });
    } catch (err) {
      setGoogleSyncNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo actualizar desde Google Business.',
      });
    }
  };

  const visibleOffers = useMemo(
    () =>
      offers.filter(
        (o) =>
          o.moderation_status === 'approved' &&
          o.is_active &&
          !isExpiredTimestamp(o.expires_at),
      ),
    [offers],
  );

  const distanceInfo = useMemo(() => {
    if (
      !business ||
      typeof business.latitude !== 'number' ||
      typeof business.longitude !== 'number' ||
      typeof activeZone.center_lat !== 'number' ||
      typeof activeZone.center_lng !== 'number'
    ) {
      return null;
    }
    const meters = Math.round(
      haversineMeters(
        activeZone.center_lat,
        activeZone.center_lng,
        business.latitude,
        business.longitude,
      ),
    );
    const label = meters < 1000 ? `a ${Math.max(10, Math.round(meters / 10) * 10)} m` : `a ${(meters / 1000).toFixed(1)} km`;
    const walkMin = Math.max(1, Math.round(meters / 80));
    return { meters, label, walkMin };
  }, [business, activeZone.center_lat, activeZone.center_lng]);

  const handleSetCoverImage = async (targetUrl: string) => {
    if (!business) return;
    const nextGallery = realBusinessPhotos.filter((u) => u !== targetUrl);
    await updateBusinessMutation.mutateAsync({
      id: business.id,
      input: {
        cover_image_url: targetUrl,
        gallery_urls: nextGallery,
      },
    });
    setCoverNotice('Portada actualizada.');
    window.setTimeout(() => setCoverNotice(null), 3000);
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="hard-card h-16 animate-pulse bg-card/70" />
        <div className="hard-card-hero h-56 animate-pulse bg-card/70" />
        <div className="hard-card h-40 animate-pulse bg-card/70" />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="hard-card-hero mx-auto max-w-xl p-8 text-center">
        <h1 className="enc-display text-3xl font-extrabold text-foreground">
          Comercio no encontrado
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Este enlace puede haber cambiado o el local aún no está publicado en {activeZone.name}.
        </p>
        <Link to="/" className="mt-4 inline-block">
          <Button variant="primary">Volver a {activeZone.short_name}</Button>
        </Link>
      </div>
    );
  }

  const businessSeo = buildBusinessSeo({
    business,
    zone: activeZone,
    offers,
    ratingSummary,
  });

  const visibility = {
    ...DEFAULT_PUBLIC_VISIBILITY,
    ...business.public_visibility,
  };

  const isFavorite = favoriteBusinessIds.includes(business.id);
  const isLiked = likedBusinessIds.includes(business.id);
  const likesCount = business.likes_count ?? 0;
  const registrationDateText = formatCaracasShortDate(business.created_at);
  const hasConfiguredSchedule = DAY_ORDER.some((day) => {
    const slot = business.schedule[day];
    return Boolean(slot && !slot.closed && slot.open && slot.close);
  });
  const openNow = hasConfiguredSchedule && isBusinessOpenNow(business.schedule);
  const hasValidPhone = business.whatsapp_phone.trim().length >= 7;
  const formattedPhone = hasValidPhone ? formatPhoneDisplay(business.whatsapp_phone) : '';
  const bizInitial = business.name.trim().slice(0, 1).toUpperCase() || 'C';
  const cleanAddress = stripSystemGeoCodes(business.landmark_reference) || 'Ubicación local registrada';
  const totalReviewsCount =
    (business.baseline_reviews_count ?? 0) + reviews.length;

  const socials = business.social_profiles;
  const hasAnySocial = Boolean(
    socials?.instagram_handle ||
      socials?.tiktok_handle ||
      socials?.facebook_url ||
      socials?.website_url,
  );

  const heroOffer =
    visibleOffers.find((o) => o.id === selectedHeroOfferId) ?? visibleOffers[0] ?? null;
  const secondaryOffers = heroOffer
    ? visibleOffers.filter((o) => o.id !== heroOffer.id)
    : [];

  const handleShareBusiness = () => {
    const sectorLabel = getSectorLabel(business.sector, business.custom_sector);
    const shareUrl = appendUtmToUrl(businessSeo.canonicalUrl, 'whatsapp', business.slug);
    void dispatchMessage({
      templateKey: 'share_publication_whatsapp',
      recipientLabel: `Compartir ${business.name}`,
      businessId: business.id,
      shareUrl,
      useNativeShare: true,
      sourceContext: 'business_detail_top_share',
      variables: {
        nombre_sector: sectorLabel,
        nombre_zona: activeZone.name,
        nombre_comercio: business.name,
        titulo_oferta: heroOffer?.title || business.tagline || `Vitrina de ${business.name}`,
        codigo_cupon: heroOffer?.coupon_code || 'DIRECTO',
        url_publicacion: shareUrl,
      },
    });
  };

  const handleClaimBusiness = () => {
    captureLead.mutate({
      device_id: visitorIdentity.deviceId,
      business_id: business.id,
      offer_id: null,
      action_type: 'claim_click',
      visitor_name: visitorIdentity.name || undefined,
      visitor_phone: visitorIdentity.phone || undefined,
      skipped_identity: !visitorIdentity.name,
      device_meta: collectPermittedDeviceMetadata(visitorIdentity.deviceId),
    });
    const originUrl =
      typeof window !== 'undefined' ? window.location.origin : CANONICAL_ROOT_DOMAIN;
    const hubHost =
      typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
    void dispatchMessage({
      templateKey: 'claim_business_to_support',
      recipientOverride: ENCATIA_SALES_WHATSAPP,
      recipientLabel: `Reclamo: ${business.name}`,
      businessId: business.id,
      sourceContext: 'business_detail_claim',
      variables: {
        nombre_zona: activeZone.name,
        dominio_hub: hubHost,
        nombre_comercio: business.name,
        url_vitrina: `${originUrl}/comercio/${business.slug}`,
      },
    });
  };

  const handleToggleFavorite = () => {
    const added = toggleFavoriteBusiness(business.id);
    if (added) {
      captureLead.mutate({
        device_id: visitorIdentity.deviceId,
        business_id: business.id,
        offer_id: null,
        action_type: 'favorite_added',
        visitor_name: visitorIdentity.name || undefined,
        visitor_phone: visitorIdentity.phone || undefined,
        skipped_identity: !visitorIdentity.name,
        device_meta: collectPermittedDeviceMetadata(visitorIdentity.deviceId),
      });
    }
  };

  const handleToggleLike = async () => {
    try {
      const res = await toggleLikeMutation.mutateAsync({
        businessId: business.id,
        deviceId: visitorIdentity.deviceId,
      });
      setLikedBusinessState(business.id, res.liked);
      if (res.liked) {
        captureLead.mutate({
          device_id: visitorIdentity.deviceId,
          business_id: business.id,
          offer_id: null,
          action_type: 'business_like',
          visitor_name: visitorIdentity.name || undefined,
          visitor_phone: visitorIdentity.phone || undefined,
          skipped_identity: !visitorIdentity.name,
          device_meta: collectPermittedDeviceMetadata(visitorIdentity.deviceId),
        });
      }
    } catch {
      // ignore transient error
    }
  };

  const handleWhatsAppDirect = () => {
    recordMetric.mutate({
      businessId: business.id,
      eventType: 'whatsapp_click',
      deviceId: visitorIdentity.deviceId,
    });
    const hubHost =
      typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
    const sectorLabel = getSectorLabel(business.sector, business.custom_sector);
    void dispatchMessage({
      templateKey: 'visitor_to_business_whatsapp',
      recipientOverride: business.whatsapp_phone,
      recipientLabel: business.name,
      businessId: business.id,
      sourceContext: 'business_detail_whatsapp_direct',
      variables: {
        nombre_comercio: business.name,
        nombre_zona: activeZone.name,
        dominio_hub: hubHost,
        nombre_sector: sectorLabel,
      },
    });
  };

  const handleRevealDetailOffer = (offerId: string, couponCode: string, offerTitle: string) => {
    const matchedOffer = offers.find((o) => o.id === offerId);
    const sectorLabel = getSectorLabel(business.sector, business.custom_sector);
    if (visitorIdentity.name.trim().length > 0) {
      markOfferRevealed(offerId);
      saveWalletCoupon({
        offer_id: offerId,
        business_id: business.id,
        business_name: business.name,
        business_slug: business.slug,
        business_whatsapp: business.whatsapp_phone,
        sector_label: sectorLabel,
        offer_title: offerTitle,
        discount_label: matchedOffer?.badge_label ?? 'OFERTA',
        coupon_code: couponCode,
        valid_until:
          matchedOffer?.expires_at ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      });
      captureLead.mutate({
        device_id: visitorIdentity.deviceId,
        business_id: business.id,
        offer_id: offerId,
        action_type: 'coupon_reveal',
        visitor_name: visitorIdentity.name,
        visitor_phone: visitorIdentity.phone || undefined,
        skipped_identity: false,
        device_meta: collectPermittedDeviceMetadata(visitorIdentity.deviceId),
      });
      return;
    }
    openCouponLeadModal({
      offerId,
      businessId: business.id,
      businessName: business.name,
      offerTitle,
      couponCode,
      businessSlug: business.slug,
      businessWhatsapp: business.whatsapp_phone,
      sectorLabel,
      discountLabel: matchedOffer?.badge_label ?? 'OFERTA',
      validUntil: matchedOffer?.expires_at,
    });
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-4 pb-24 sm:space-y-5 sm:pb-6">
      <SeoHead seo={businessSeo} />

      {isQrFachada && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary bg-amber-tint px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-bold text-foreground">
            <MapPin className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Estás frente a <strong>{business.name}</strong> · Revisa sus ofertas y guarda tu cupón.
            </span>
          </div>
          <Link
            to="/mi-billetera"
            className="enc-cta h-8 text-[11px]"
          >
            <Ticket className="h-3.5 w-3.5" />
            Mi Billetera
          </Link>
        </div>
      )}

      {/* Layout responsivo: 1 columna en móvil, 2 columnas en desktop con columna derecha inmóvil */}
      <div className="grid items-start gap-4 lg:grid-cols-3 lg:gap-6">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          {/* ================================================================
              03 FICHA DE COMERCIO (Perfil, confianza y acciones — img3)
              ================================================================ */}
          <section
            aria-label="Ficha de comercio"
            className="overflow-hidden rounded-[22px] border border-border bg-card shadow-[var(--shadow-card)]"
          >
            {/* Banner de portada con Verificado + Favorito */}
            <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-[#FFF1EB] via-[#FFE5D8] to-[#FFF8F2] sm:h-52 dark:from-[#2B1D17] dark:via-[#221814] dark:to-card">
              {realBusinessPhotos.length > 0 ? (
                <img
                  src={realBusinessPhotos[0]}
                  alt={business.name}
                  onClick={() => openImageViewer(realBusinessPhotos[0]!, business.name)}
                  title="Clic para ampliar imagen"
                  className="h-full w-full cursor-zoom-in object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <div className="flex flex-col items-center gap-1 text-center opacity-75">
                    <span className="font-display text-[44px] leading-none font-extrabold text-primary/40">
                      {bizInitial}
                    </span>
                    <span className="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                      {getCategoryShortLabel(business.category)} · {getSectorShortLabel(business.sector)}
                    </span>
                  </div>
                </div>
              )}

              {/* Badges superiores izquierdos: Volver (ChevronLeft) + Verificado/Ficha comunitaria */}
              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
                  aria-label="Volver"
                  title="Volver"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border/70 bg-card/95 text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-muted active:scale-95"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={2.4} />
                </button>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-extrabold shadow-xs backdrop-blur-sm ${
                    business.is_verified
                      ? 'border-border/70 bg-card/95 text-blue'
                      : 'border-border/70 bg-card/95 text-muted-foreground'
                  }`}
                >
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {business.is_verified ? 'Verificado' : 'Ficha comunitaria'}
                </span>
                {business.plan === 'vip' && (
                  <span className="rounded-full bg-warning px-2.5 py-1 text-[10.5px] font-extrabold tracking-wide text-warning-foreground shadow-xs">
                    VIP
                  </span>
                )}
              </div>

              {/* Botones superiores derechos: Favorito + Compartir debajo */}
              <div className="absolute top-3 right-3 flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleFavorite}
                  aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                  aria-pressed={isFavorite}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border/70 bg-card/95 text-accent-flash shadow-xs backdrop-blur-sm transition-transform active:scale-95"
                >
                  <Heart className={`h-4.5 w-4.5 ${isFavorite ? 'fill-accent-flash' : ''}`} strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  onClick={handleShareBusiness}
                  aria-label={`Compartir ${business.name}`}
                  title={`Compartir ${business.name}`}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border/70 bg-card/95 text-foreground shadow-xs backdrop-blur-sm transition-colors hover:text-primary active:scale-95"
                >
                  <Share2 className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>

              {/* Botones inferiores derechos sobre portada (Estado abierto/cerrado + Cómo llegar) */}
              <div className="absolute right-3 bottom-3 flex flex-col items-end gap-1.5">
                <span
                  className={`inline-flex h-7 items-center gap-1.5 rounded-full border border-border/70 bg-card/95 px-2.5 text-[11px] font-extrabold shadow-xs backdrop-blur-sm ${
                    hasConfiguredSchedule
                      ? openNow
                        ? 'text-success'
                        : 'text-muted-foreground'
                      : 'text-success'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      hasConfiguredSchedule
                        ? openNow
                          ? 'bg-success'
                          : 'bg-muted-foreground/60'
                        : 'bg-success'
                    }`}
                  />
                  {hasConfiguredSchedule
                    ? openNow
                      ? 'Abierto ahora'
                      : 'Cerrado'
                    : business.is_verified
                      ? 'Abierto'
                      : 'Disponible'}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {hasValidPhone && (
                    <a
                      href={`tel:${business.whatsapp_phone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border/70 bg-card/95 px-3 text-[11.5px] font-extrabold text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-muted lg:hidden"
                    >
                      <Phone className="h-3.5 w-3.5 text-primary" />
                      Llamar
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => scrollToTab('como_llegar')}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border/70 bg-card/95 px-3 text-[11.5px] font-extrabold text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-muted"
                  >
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    Cómo llegar
                  </button>
                </div>
              </div>
            </div>

            {/* Cuerpo de Ficha de comercio */}
            <div className="space-y-3 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h1 className="enc-display text-[22px] leading-[1.1] font-extrabold text-foreground sm:text-[28px]">
                    {business.name}
                  </h1>
                  <p className="mt-1 text-[13px] font-medium text-muted-foreground">
                    {getCategoryShortLabel(business.category)} ·{' '}
                    {business.tagline || getSectorLabel(business.sector, business.custom_sector)}
                  </p>

                  {(ratingSummary.has_ratings || totalReviewsCount > 0) && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-[12px]">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= Math.round(ratingSummary.score || 5)
                                ? 'fill-warning text-warning'
                                : 'text-muted-foreground/30'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-extrabold text-foreground">
                        {ratingSummary.score > 0 ? ratingSummary.score.toFixed(1) : '5.0'}
                      </span>
                      <span className="font-medium text-muted-foreground">
                        ({totalReviewsCount} {totalReviewsCount === 1 ? 'reseña' : 'reseñas'})
                      </span>
                    </div>
                  )}
                </div>

                {/* Cuadro de logo / inicial a la derecha */}
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-border bg-soft-2">
                  {realBusinessPhotos.length > 0 ? (
                    <img
                      src={realBusinessPhotos[0]}
                      alt={business.name}
                      width={48}
                      height={48}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-[22px] leading-none font-extrabold text-ink-2">
                      {bizInitial}
                    </span>
                  )}
                </div>
              </div>

              {/* Estado abierto + distancia + dirección */}
              <div className="space-y-1 text-[12.5px]">
                <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-bold">
                  <span
                    className={
                      hasConfiguredSchedule
                        ? openNow
                          ? 'text-success'
                          : 'text-muted-foreground'
                        : 'text-success'
                    }
                  >
                    ●{' '}
                    {hasConfiguredSchedule
                      ? openNow
                        ? 'Abierto ahora'
                        : 'Cerrado ahorita'
                      : business.is_verified
                        ? 'Disponible hoy'
                        : 'Ficha comunitaria'}
                  </span>
                  {distanceInfo && (
                    <span className="text-muted-foreground">· A {distanceInfo.label.replace(/^a\s+/i, '')} de ti</span>
                  )}
                </p>

                <p className="flex items-start gap-1.5 font-medium text-muted-foreground">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>
                    {cleanAddress}, {getSectorShortLabel(business.sector)}
                    {distanceInfo ? ` · ${distanceInfo.walkMin} min caminando` : ''}
                  </span>
                </p>
              </div>

              {/* Chips de pago y servicio */}
              <div className="flex flex-wrap items-center gap-1.5">
                {business.payment_methods.includes('cashea') && (
                  <span className="enc-cashea px-2.5 py-1 text-[11px]">
                    {heroOffer && offerHasNoInitial(heroOffer) ? 'Cashea 0%' : 'Cashea'}
                  </span>
                )}
                {business.has_delivery && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-background-elevated px-2.5 py-1 text-[11px] font-bold text-foreground">
                    <Truck className="h-3 w-3 text-success" />
                    Delivery
                  </span>
                )}
                {business.payment_methods
                  .filter((pm) => pm !== 'cashea')
                  .slice(0, 4)
                  .map((pm) => (
                    <span
                      key={pm}
                      className="rounded-full border border-border-subtle bg-background-elevated px-2.5 py-1 text-[11px] font-bold text-foreground"
                    >
                      {getPaymentLabel(pm)}
                    </span>
                  ))}
              </div>

              {/* Franja clickable "Oferta en este local" (exacta img3) */}
              {heroOffer && (
                <button
                  type="button"
                  onClick={() => scrollToTab('ofertas')}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-[14px] border border-[#FFD9CB] bg-brand-soft/65 px-3.5 py-2.5 text-left transition-colors hover:bg-brand-soft"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-card text-primary shadow-xs">
                    <Ticket className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11.5px] font-extrabold text-primary">
                      Oferta en este local
                    </span>
                    <span className="block truncate text-[12px] font-bold text-foreground">
                      {heroOffer.title} · {formatOfferPriceDisplay(heroOffer).text}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-primary" />
                </button>
              )}
            </div>
          </section>

          {/* ================================================================
              04 DETALLE DE OFERTA Y TABS DE VITRINA (exacto img3)
              ================================================================ */}
          <section
            ref={tabsSectionRef}
            aria-label="Detalle de oferta y vitrina"
            className="rounded-[22px] border border-border bg-card p-4 shadow-[var(--shadow-card)] sm:p-5"
          >
            {/* Mini cabecera de comercio (idéntica a Card 04 img3) */}
            <div className="flex items-center justify-between gap-3 pb-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-border bg-soft-2">
                  {realBusinessPhotos.length > 0 ? (
                    <img
                      src={realBusinessPhotos[0]}
                      alt={business.name}
                      width={40}
                      height={40}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-[18px] font-extrabold text-ink-2">
                      {bizInitial}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-[13.5px] font-extrabold text-foreground">
                      {business.name}
                    </span>
                    {business.is_verified && (
                      <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-blue" />
                    )}
                  </div>
                  <p className="truncate text-[11px] font-semibold text-muted-foreground">
                    {getCategoryShortLabel(business.category)} ·{' '}
                    {hasConfiguredSchedule ? (openNow ? 'Abierto' : 'Cerrado') : 'Disponible'}
                    {distanceInfo ? ` · ${distanceInfo.label}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleShareBusiness}
                  aria-label="Compartir oferta"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted"
                >
                  <Share2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleFavorite}
                  aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-accent-flash hover:bg-muted"
                >
                  <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-accent-flash' : ''}`} />
                </button>
              </div>
            </div>

            {/* Tabs: Ofertas · Servicios · Características · Reseñas · Cómo llegar */}
            <div
              role="tablist"
              aria-label="Secciones de la vitrina"
              className="no-scrollbar flex gap-1 overflow-x-auto border-b border-border-subtle"
            >
              {(
                [
                  { id: 'ofertas', label: visibleOffers.length > 0 ? `Ofertas (${visibleOffers.length})` : 'Oferta' },
                  {
                    id: 'servicios',
                    label:
                      business.services.length > 0
                        ? `Servicios (${business.services.length})`
                        : 'Servicios',
                  },
                  { id: 'caracteristicas', label: 'Características' },
                  { id: 'opiniones', label: `Reseñas (${totalReviewsCount})` },
                  { id: 'como_llegar', label: 'Cómo llegar' },
                  {
                    id: 'publicidades',
                    label: businessAds.length > 0 ? `Publicidades (${businessAds.length})` : 'Publicidades',
                  },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative shrink-0 cursor-pointer px-2.5 py-2.5 text-[12px] font-extrabold whitespace-nowrap transition-colors sm:px-3 sm:text-[13px] ${
                      isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {tab.label}
                    {isActive && (
                      <span className="absolute right-2 bottom-0 left-2 h-[3px] rounded-t-full bg-primary" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-4" role="tabpanel">
              {activeTab === 'ofertas' && (
                <div className="space-y-4">
                  {heroOffer ? (
                    <div className="space-y-3 rounded-[16px] border border-[#FFE3D8] bg-gradient-to-b from-[#FFF6F1] to-[#FFFDFC] p-4 dark:border-brand-border dark:from-brand-soft/30 dark:to-card">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-[8px] bg-accent-flash px-2.5 py-1 font-display text-[11.5px] font-extrabold tracking-wide text-white">
                          {heroOffer.badge_label}
                        </span>
                        <span className="text-[11.5px] font-bold text-muted-foreground">
                          {formatRemainingTimeCaracas(heroOffer.expires_at)}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h2 className="enc-display text-[22px] leading-[1.1] font-extrabold text-foreground sm:text-[26px]">
                            {heroOffer.title}
                          </h2>
                          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                            {(() => {
                              const pf = formatOfferPriceDisplay(heroOffer);
                              const sameAsTitle =
                                pf.text.trim().toLowerCase() === heroOffer.title.trim().toLowerCase();
                              return (
                                <>
                                  {!sameAsTitle && (
                                    <span className="font-display text-[36px] leading-none font-extrabold text-foreground tabular-nums sm:text-[42px]">
                                      {pf.text}
                                    </span>
                                  )}
                                  {offerHasNoInitial(heroOffer) && (
                                    <span className="inline-flex items-center rounded-full bg-green-tint px-2.5 py-1 text-[11px] font-extrabold text-success">
                                      Sin pago inicial
                                    </span>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>

                        {(heroOffer.image_url || business.cover_image_url) &&
                          !isGenericCategoryFallbackUrl(
                            heroOffer.image_url || business.cover_image_url,
                          ) && (
                            <img
                              src={heroOffer.image_url || business.cover_image_url}
                              alt={heroOffer.title}
                              width={80}
                              height={80}
                              onClick={() =>
                                openImageViewer(
                                  heroOffer.image_url || business.cover_image_url,
                                  heroOffer.title,
                                )
                              }
                              className="h-18 w-18 shrink-0 cursor-zoom-in rounded-[12px] border border-border object-cover sm:h-20 sm:w-20"
                            />
                          )}
                      </div>

                      <p className="text-[12.5px] leading-snug font-medium text-muted-foreground">
                        {heroOffer.description}
                      </p>

                      {/* Chips de pago dentro del detalle de oferta */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {business.payment_methods.includes('cashea') && (
                          <span className="enc-cashea px-2.5 py-1 text-[11px]">
                            {offerHasNoInitial(heroOffer) ? 'Cashea 0% inicial' : 'Cashea'}
                          </span>
                        )}
                        {business.payment_methods
                          .filter((pm) => pm !== 'cashea')
                          .slice(0, 3)
                          .map((pm) => (
                            <span
                              key={pm}
                              className="rounded-full border border-border-subtle bg-card px-2.5 py-1 text-[11px] font-bold text-foreground"
                            >
                              {getPaymentLabel(pm)}
                            </span>
                          ))}
                      </div>

                      {/* Botones gemelos: Ver código (terracota) + Preguntar (verde suave) */}
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        {revealedOfferIds.includes(heroOffer.id) ? (
                          <button
                            type="button"
                            onClick={() =>
                              void navigator.clipboard?.writeText(heroOffer.coupon_code).catch(() => {})
                            }
                            className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-transparent bg-primary px-3 font-display text-[13px] font-extrabold tracking-wide text-primary-foreground shadow-[0_5px_12px_rgba(201,52,14,0.22)] active:scale-[0.98]"
                          >
                            <Ticket className="h-4 w-4 shrink-0" />
                            <span className="truncate">{heroOffer.coupon_code}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleRevealDetailOffer(
                                heroOffer.id,
                                heroOffer.coupon_code,
                                heroOffer.title,
                              )
                            }
                            className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-transparent bg-primary px-3 text-[13px] font-extrabold text-primary-foreground shadow-[0_5px_12px_rgba(201,52,14,0.22)] active:scale-[0.98]"
                          >
                            <Ticket className="h-4 w-4 shrink-0" />
                            Ver código
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openChat({ businessId: business.id, offerId: heroOffer.id })}
                          className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-success/25 bg-green-tint px-3 text-[13px] font-extrabold text-success active:scale-[0.98]"
                        >
                          <MessageCircle className="h-4 w-4 shrink-0" />
                          Preguntar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-[16px] border border-border-subtle bg-muted/35 p-4 text-center">
                      <p className="text-[13px] font-semibold text-muted-foreground">
                        Este comercio no tiene ofertas activas en este momento.
                      </p>
                      <button
                        type="button"
                        onClick={
                          business.is_verified && hasValidPhone
                            ? handleWhatsAppDirect
                            : () => openChat({ businessId: business.id, internalOnly: !business.is_verified })
                        }
                        className="mt-3 inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] bg-success px-4 text-[13px] font-extrabold text-success-foreground shadow-[0_5px_12px_rgba(11,122,86,0.2)] transition-colors hover:bg-success-hover"
                      >
                        {business.is_verified && hasValidPhone ? (
                          <WhatsAppIcon className="h-4 w-4" />
                        ) : (
                          <MessageCircle className="h-4 w-4" />
                        )}
                        {business.is_verified && hasValidPhone
                          ? 'Escribir por WhatsApp'
                          : 'Dejar consulta'}
                      </button>
                    </div>
                  )}

                  {/* Tarjeta compacta de dirección dentro del detalle (img3) */}
                  <div className="flex items-center gap-3 rounded-[14px] border border-border-subtle bg-background-elevated p-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-orange-tint text-primary">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-extrabold text-foreground">
                        {cleanAddress}
                      </p>
                      <p className="text-[11px] font-medium text-muted-foreground">
                        {distanceInfo
                          ? `${distanceInfo.label} · ${distanceInfo.walkMin} min caminando`
                          : getSectorLabel(business.sector)}
                      </p>
                    </div>
                    {business.maps_url && (
                      <a
                        href={business.maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 text-[12px] font-extrabold text-primary hover:underline"
                      >
                        Cómo llegar
                      </a>
                    )}
                  </div>

                  {/* MÁS DE ESTE LOCAL */}
                  {secondaryOffers.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <p className="text-[10.5px] font-extrabold tracking-wider text-muted-foreground uppercase">
                        Más de este local
                      </p>
                      {secondaryOffers.map((off) => {
                        const isNoInit = offerHasNoInitial(off);
                        return (
                          <button
                            key={off.id}
                            type="button"
                            onClick={() => setSelectedHeroOfferId(off.id)}
                            className="flex w-full cursor-pointer items-center gap-3 rounded-[14px] border border-border bg-card p-3 text-left transition-colors hover:bg-muted/40"
                          >
                            <span
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] font-display text-[14px] font-extrabold ${
                                isNoInit
                                  ? 'bg-red-tint text-accent-flash'
                                  : 'bg-amber-tint text-cashea-ink'
                              }`}
                            >
                              {isNoInit ? '0%' : off.badge_label.slice(0, 3).toUpperCase()}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13px] font-extrabold text-foreground">
                                {off.title}
                              </p>
                              <p className="truncate text-[11px] font-medium text-muted-foreground">
                                {formatOfferPriceDisplay(off).text} · {off.description}
                              </p>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'servicios' && (
                <div className="space-y-2.5">
                  {business.services.length === 0 ? (
                    <div className="hard-card p-4 text-center text-xs font-semibold text-muted-foreground">
                      Este comercio atiende presupuestos personalizados directo por chat o WhatsApp.
                    </div>
                  ) : (
                    business.services.map((srv) => (
                      <div
                        key={srv.id}
                        className="hard-card flex items-center justify-between gap-3 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {srv.image_url && (
                            <img
                              src={srv.image_url}
                              alt={srv.title}
                              width={52}
                              height={52}
                              loading="lazy"
                              onClick={() => openImageViewer(srv.image_url!, srv.title)}
                              className="h-13 w-13 shrink-0 cursor-zoom-in rounded-[10px] border border-border object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-extrabold text-foreground">
                              {srv.title}
                            </p>
                            {srv.description && (
                              <p className="text-[11.5px] text-muted-foreground">
                                {srv.description}
                              </p>
                            )}
                          </div>
                        </div>
                        {srv.price_label && (
                          <span className="shrink-0 font-display text-[20px] font-extrabold text-primary">
                            {srv.price_label}
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'caracteristicas' && (
                <div className="space-y-4">
                  {/* Pagos y modalidades */}
                  <div className="hard-card space-y-2.5 p-3.5">
                    <h3 className="enc-display text-[19px] font-extrabold text-foreground">
                      Pagos y servicios
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {business.payment_methods.map((pm) => (
                        <span
                          key={pm}
                          className="rounded-full border border-border-subtle bg-background-elevated px-2.5 py-1 text-[11.5px] font-bold text-foreground"
                        >
                          {getPaymentLabel(pm)}
                        </span>
                      ))}
                      {business.has_delivery && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-tint px-2.5 py-1 text-[11.5px] font-extrabold text-success">
                          <Truck className="h-3.5 w-3.5" />
                          Delivery disponible
                        </span>
                      )}
                      {business.has_aipos_express && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-tint px-2.5 py-1 text-[11.5px] font-extrabold text-primary">
                          <Receipt className="h-3.5 w-3.5" />
                          AIPOS Express
                        </span>
                      )}
                    </div>
                    {extraFeatures.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {extraFeatures.map((feat) => (
                          <span
                            key={feat}
                            className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-0.5 text-[11px] font-bold text-foreground"
                          >
                            <Check className="h-3 w-3 text-success" />
                            {feat}
                          </span>
                        ))}
                      </div>
                    )}
                    {hasValidPhone && (
                      <div className="border-t border-border-subtle pt-2.5">
                        <a
                          href={`tel:${business.whatsapp_phone}`}
                          className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-primary hover:underline"
                        >
                          <Phone className="h-4 w-4" />
                          Teléfono: {formattedPhone}
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Horario */}
                  <div className="hard-card space-y-2 p-3.5">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-primary" />
                      <h3 className="enc-display text-[19px] font-extrabold text-foreground">
                        Horario (Hora Venezuela)
                      </h3>
                    </div>
                    {!hasConfiguredSchedule ? (
                      <p className="text-xs font-medium text-muted-foreground">
                        Horario no registrado todavía. Pregunta por chat antes de acercarte.
                      </p>
                    ) : (
                      <div className="space-y-1 text-xs">
                        {DAY_ORDER.map((day) => {
                          const slot = business.schedule[day];
                          return (
                            <div
                              key={day}
                              className="flex items-center justify-between border-b border-border-subtle/50 pb-1 last:border-none"
                            >
                              <span className="font-semibold text-muted-foreground">
                                {DAY_LABELS[day]}
                              </span>
                              <span className="font-mono font-bold text-foreground">
                                {!slot || slot.closed ? 'Cerrado' : `${slot.open} – ${slot.close}`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Redes y Etiquetas */}
                  {visibility.show_socials && hasAnySocial && (
                    <div className="hard-card space-y-2.5 p-3.5">
                      <h3 className="enc-display text-[19px] font-extrabold text-foreground">
                        Redes sociales
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {socials?.instagram_handle && (
                          <a
                            href={`https://instagram.com/${socials.instagram_handle.replace(/^@/, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hard-pill text-[11.5px]"
                          >
                            <Instagram className="h-3.5 w-3.5 text-accent-flash" />
                            @{socials.instagram_handle.replace(/^@/, '')}
                            {formatFollowersWithPlus(socials.instagram_followers) && (
                              <span className="text-primary">
                                {formatFollowersWithPlus(socials.instagram_followers)}
                              </span>
                            )}
                          </a>
                        )}
                        {socials?.tiktok_handle && (
                          <a
                            href={`https://tiktok.com/@${socials.tiktok_handle.replace(/^@/, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hard-pill text-[11.5px]"
                          >
                            TikTok @{socials.tiktok_handle.replace(/^@/, '')}
                          </a>
                        )}
                        {socials?.facebook_url && (
                          <a
                            href={socials.facebook_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hard-pill text-[11.5px]"
                          >
                            Facebook
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {socials?.website_url && (
                          <a
                            href={socials.website_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hard-pill text-[11.5px]"
                          >
                            <Globe className="h-3.5 w-3.5 text-primary" />
                            Sitio web
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Fotos y Videos */}
                  {(realBusinessPhotos.length > 0 ||
                    (business.metadata?.media?.videos?.length ?? 0) > 0) && (
                    <div className="hard-card space-y-2.5 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="enc-display text-[19px] font-extrabold text-foreground">
                          Fotos del local ({realBusinessPhotos.length})
                        </h3>
                        {coverNotice && (
                          <span className="text-[11px] font-bold text-success">{coverNotice}</span>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {realBusinessPhotos.map((url, idx) => {
                          const isCover = business.cover_image_url === url;
                          return (
                            <div
                              key={`${url}-${idx}`}
                              className="group relative overflow-hidden rounded-[10px] border border-border bg-muted"
                            >
                              <img
                                src={url}
                                alt={`${business.name} foto ${idx + 1}`}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                onClick={() =>
                                  openImageViewer(url, `${business.name} - Foto ${idx + 1}`)
                                }
                                className="h-24 w-full cursor-zoom-in object-cover"
                              />
                              {canSelectCover && (
                                <button
                                  type="button"
                                  onClick={() => void handleSetCoverImage(url)}
                                  disabled={updateBusinessMutation.isPending}
                                  className="absolute right-1 bottom-1 left-1 cursor-pointer rounded-md bg-asphalt/75 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-[2px]"
                                >
                                  {isCover ? 'Portada' : 'Usar'}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {(business.metadata?.media?.videos?.length ?? 0) > 0 && (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {business.metadata!.media!.videos!.map((vid, vIdx) => (
                            <a
                              key={`${vid.url}-${vIdx}`}
                              href={vid.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 rounded-xl border border-border-subtle bg-background-elevated p-2 text-xs"
                            >
                              <Film className="h-4 w-4 shrink-0 text-primary" />
                              <span className="truncate font-bold text-foreground">
                                {vid.title || `Video ${vIdx + 1}`}
                              </span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {business.tags && business.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {business.tags.map((tag) => {
                        const tSlug = slugifySeoTag(tag);
                        return tSlug ? (
                          <Link
                            key={tag}
                            to={`/tag/${tSlug}`}
                            className="rounded-full border border-border-subtle bg-card px-2.5 py-1 text-[11px] font-bold text-foreground hover:border-primary hover:text-primary"
                          >
                            #{tag.replace(/^#+/, '')}
                          </Link>
                        ) : null;
                      })}
                    </div>
                  )}

                  {business.is_verified && (
                    <div className="hard-card space-y-2 p-3.5">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-primary" />
                        <h3 className="enc-display text-[17px] font-extrabold text-foreground">
                          Actividad reciente (30 días)
                        </h3>
                      </div>
                      <BusinessStatsCards
                        metrics={businessMetrics}
                        isLoading={metricsLoading}
                        likesCount={likesCount}
                        compact
                      />
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'opiniones' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-[30px] leading-none font-extrabold text-foreground">
                        {ratingSummary.has_ratings ? ratingSummary.score.toFixed(1) : '—'}
                      </span>
                      <div className="text-[11.5px] font-semibold text-muted-foreground">
                        <div className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`h-3.5 w-3.5 ${
                                s <= Math.round(ratingSummary.score)
                                  ? 'fill-warning text-warning'
                                  : 'text-muted-foreground/30'
                              }`}
                            />
                          ))}
                        </div>
                        <span>{totalReviewsCount} opiniones</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canSyncGoogle && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={syncGoogleMutation.isPending}
                          onClick={() => void handleSyncFromGoogle()}
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 text-primary ${
                              syncGoogleMutation.isPending ? 'animate-spin' : ''
                            }`}
                          />
                          {syncGoogleMutation.isPending
                            ? 'Actualizando...'
                            : 'Actualizar desde Google'}
                        </Button>
                      )}
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() =>
                          openReviewModal({
                            businessId: business.id,
                            businessName: business.name,
                          })
                        }
                      >
                        <Star className="h-3.5 w-3.5" />
                        Escribir opinión
                      </Button>
                    </div>
                  </div>

                  {canSyncGoogle && (
                    <div className="space-y-2 rounded-xl border border-border-subtle bg-background-elevated p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          {business.metadata?.reviews_summary?.last_synced_at
                            ? `Última sincronización con Google: ${formatCaracasShortDate(business.metadata.reviews_summary.last_synced_at)}`
                            : 'Sincroniza reseñas, calificación, fotos HD, horarios y datos de la ficha desde Google Business.'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setGoogleSyncBoxOpen((prev) => !prev)}
                          className="cursor-pointer text-[11px] font-bold text-primary hover:underline"
                        >
                          {googleSyncBoxOpen ? 'Ocultar enlace manual' : 'Usar enlace Google'}
                        </button>
                      </div>

                      {googleSyncBoxOpen && (
                        <div className="space-y-2">
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              type="url"
                              value={googleSyncUrl}
                              onChange={(e) => setGoogleSyncUrl(e.target.value)}
                              placeholder="Pega enlace share.google/... o maps.app.goo.gl/... (actualiza toda la ficha)"
                              className="h-9 flex-1 rounded-lg border border-border bg-card px-2.5 text-xs text-foreground"
                            />
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              disabled={syncGoogleMutation.isPending}
                              onClick={() => void handleSyncFromGoogle()}
                            >
                              Sincronizar enlace
                            </Button>
                          </div>
                          <label className="flex cursor-pointer items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                            <input
                              type="checkbox"
                              checked={Boolean(googleSyncUrl.trim()) || googleSyncStructure}
                              onChange={(e) => setGoogleSyncStructure(e.target.checked)}
                              className="h-3.5 w-3.5 accent-primary"
                            />
                            <span>
                              Actualizar también dirección, punto de referencia, coordenadas, descripción y horarios
                            </span>
                          </label>
                        </div>
                      )}

                      {googleSyncNotice && (
                        <p
                          className={`text-[11.5px] font-bold ${
                            googleSyncNotice.type === 'success' ? 'text-success' : 'text-accent-flash'
                          }`}
                        >
                          {googleSyncNotice.text}
                        </p>
                      )}
                    </div>
                  )}

                  {hasGoogleBusinessData && (
                    <div className="space-y-3 rounded-2xl border border-border-subtle bg-card p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                        <div>
                          <p className="text-[12px] font-extrabold text-foreground">
                            Valoración en Google Business
                          </p>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs">
                            <span className="font-display text-lg font-extrabold text-foreground">
                              {business.baseline_rating ? business.baseline_rating.toFixed(1) : '—'}
                            </span>
                            <div className="flex gap-0.5">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`h-3.5 w-3.5 ${
                                    s <= Math.round(business.baseline_rating ?? 0)
                                      ? 'fill-warning text-warning'
                                      : 'text-muted-foreground/30'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-[11px] font-semibold text-muted-foreground">
                              ({business.baseline_reviews_count ?? googleReviews.length} opiniones)
                            </span>
                          </div>
                        </div>

                        {(business.google_maps_reviews_url || business.gbp_review_url) && (
                          <a
                            href={business.google_maps_reviews_url || business.gbp_review_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11.5px] font-extrabold text-primary hover:underline"
                          >
                            Ver todas en Google
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>

                      {business.google_reviews_per_rating &&
                        Object.keys(business.google_reviews_per_rating).length > 0 && (
                          <div className="space-y-1">
                            {([5, 4, 3, 2, 1] as const).map((star) => {
                              const count = Number(
                                business.google_reviews_per_rating?.[String(star)] ?? 0,
                              );
                              const totalDist = Math.max(
                                1,
                                Object.values(business.google_reviews_per_rating ?? {}).reduce(
                                  (acc, n) => acc + Number(n || 0),
                                  0,
                                ),
                              );
                              const pct = Math.round((count / totalDist) * 100);
                              return (
                                <div key={star} className="flex items-center gap-2 text-[11px]">
                                  <span className="w-6 font-bold text-foreground">{star}★</span>
                                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                                    <div
                                      className="h-full rounded-full bg-warning"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <span className="w-8 text-right font-mono text-[10px] text-muted-foreground">
                                    {count}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                      {visibleGoogleReviews.length > 0 ? (
                        <div className="space-y-2 pt-1">
                          <p className="text-[11px] font-semibold text-muted-foreground">
                            Mostrando {visibleGoogleReviews.length} de {googleReviews.length} reseñas guardadas
                            {business.baseline_reviews_count && business.baseline_reviews_count > googleReviews.length
                              ? ` (${business.baseline_reviews_count} totales en Google)`
                              : ''}
                          </p>
                          {visibleGoogleReviews.map((grev, idx) => (
                            <div
                              key={`${grev.review_id || grev.author_name}-${idx}`}
                              className="hard-card space-y-1.5 p-3 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  {grev.author_avatar_url ? (
                                    <img
                                      src={grev.author_avatar_url}
                                      alt={grev.author_name}
                                      width={28}
                                      height={28}
                                      loading="lazy"
                                      referrerPolicy="no-referrer"
                                      className="h-7 w-7 shrink-0 rounded-full border border-border object-cover"
                                    />
                                  ) : (
                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-extrabold text-foreground">
                                      {grev.author_name.slice(0, 1).toUpperCase()}
                                    </span>
                                  )}
                                  <div className="min-w-0">
                                    <span className="block truncate font-extrabold text-foreground">
                                      {grev.author_name}
                                    </span>
                                    <div className="flex items-center gap-1">
                                      <div className="flex gap-0.5">
                                        {[1, 2, 3, 4, 5].map((s) => (
                                          <Star
                                            key={s}
                                            className={`h-3 w-3 ${
                                              s <= grev.rating
                                                ? 'fill-warning text-warning'
                                                : 'text-muted-foreground/30'
                                            }`}
                                          />
                                        ))}
                                      </div>
                                      {grev.relative_time && (
                                        <span className="text-[10px] text-muted-foreground">
                                          · {grev.relative_time}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {grev.comment && (
                                <p className="leading-relaxed text-muted-foreground">
                                  {grev.comment}
                                </p>
                              )}

                              {grev.review_categories && grev.review_categories.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-0.5">
                                  {grev.review_categories.map((cat, cIdx) => (
                                    <span
                                      key={`${cat.name}-${cIdx}`}
                                      className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-bold text-foreground"
                                    >
                                      {cat.name}
                                      {cat.rating ? ` ${cat.rating}★` : cat.value ? `: ${cat.value}` : ''}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {grev.owner_reply && (
                                <div className="rounded-lg border border-border-subtle bg-background-elevated p-2 text-[11px]">
                                  <span className="font-extrabold text-foreground">
                                    Respuesta del propietario:
                                  </span>{' '}
                                  <span className="text-muted-foreground">{grev.owner_reply}</span>
                                </div>
                              )}
                            </div>
                          ))}
                          {hasMoreGoogleReviews && (
                            <div ref={reviewsSentinelRef} className="flex justify-center pt-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={loadingMoreGoogleReviews}
                                onClick={() => void fetchMoreGoogleReviews()}
                              >
                                {loadingMoreGoogleReviews
                                  ? 'Cargando más reseñas...'
                                  : 'Cargar 10 reseñas más'}
                              </Button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Este comercio tiene {business.baseline_reviews_count ?? 0} opiniones en
                          Google, pero aún no se han descargado los comentarios individuales.
                          {canSyncGoogle
                            ? ' Pulsa "Actualizar desde Google" para importarlos.'
                            : ''}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-2">
                    <p className="text-[11.5px] font-extrabold text-foreground">
                      Valoraciones en {activeZone.short_name} · esmasbarato ({reviews.length})
                    </p>
                    {reviews.length === 0 ? (
                      <div className="hard-card p-5 text-center text-xs font-semibold text-muted-foreground">
                        Sé el primero en compartir tu experiencia en {business.name}.
                      </div>
                    ) : (
                      reviews.map((rev) => (
                        <div key={rev.id} className="hard-card p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-foreground">{rev.author_name}</span>
                            <span className="text-[10px] text-muted-foreground">
                              {formatCaracasShortDate(rev.created_at)}
                            </span>
                          </div>
                          <div className="mt-1 flex gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`h-3 w-3 ${
                                  s <= rev.rating
                                    ? 'fill-warning text-warning'
                                    : 'text-muted-foreground/30'
                                }`}
                              />
                            ))}
                          </div>
                          {rev.comment && (
                            <p className="mt-1 leading-relaxed text-muted-foreground">
                              {rev.comment}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'como_llegar' && (
                <div className="space-y-3">
                  <div className="flex items-start gap-3 rounded-[16px] border border-border-subtle bg-background-elevated p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-orange-tint text-primary">
                      <MapPin className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-[14px] font-extrabold text-foreground">
                        {cleanAddress}
                      </p>
                      <p className="text-[12px] font-semibold text-muted-foreground">
                        {getSectorLabel(business.sector, business.custom_sector)} · {activeZone.name}
                      </p>
                      {distanceInfo && (
                        <p className="text-[12px] font-bold text-primary">
                          {distanceInfo.label} · {distanceInfo.walkMin} min caminando desde tu ubicación
                        </p>
                      )}
                    </div>
                  </div>

                  {business.maps_url ? (
                    <a
                      href={business.maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-[12px] bg-primary text-[13.5px] font-extrabold text-primary-foreground shadow-[0_5px_12px_rgba(201,52,14,0.22)]"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Abrir ruta en Google Maps
                    </a>
                  ) : (
                    <p className="text-center text-xs font-medium text-muted-foreground">
                      Usa la referencia {cleanAddress} en {getSectorLabel(business.sector, business.custom_sector)}.
                    </p>
                  )}
                </div>
              )}

              {activeTab === 'publicidades' && (
                <div className="space-y-2.5">
                  {businessAds.length === 0 ? (
                    <div className="hard-card p-5 text-center text-xs font-semibold text-muted-foreground">
                      Este comercio no tiene campañas publicitarias activas en este momento.
                    </div>
                  ) : (
                    [...businessAds]
                      .sort((a, b) => (a.priority_weight ?? 9999) - (b.priority_weight ?? 9999))
                      .map((ad) => (
                        <div
                          key={ad.id}
                          className="flex flex-col gap-3 rounded-[14px] border border-border-subtle bg-background-elevated p-3 sm:flex-row sm:items-center"
                        >
                          {(ad.web_banner_url || ad.mobile_banner_url) && (
                            <img
                              src={ad.web_banner_url || ad.mobile_banner_url}
                              alt={ad.title}
                              loading="lazy"
                              className="h-24 w-full shrink-0 rounded-[10px] border border-border object-cover sm:h-16 sm:w-28"
                            />
                          )}
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full bg-asphalt/85 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white uppercase">
                                {ad.badge_label || 'Publicidad'}
                              </span>
                              <span className="font-display truncate text-sm font-extrabold text-foreground">
                                {ad.title}
                              </span>
                            </div>
                            {ad.subtitle && (
                              <p className="line-clamp-2 text-xs text-muted-foreground">
                                {ad.subtitle}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] font-medium text-muted-foreground">
                              <span>
                                Posición:{' '}
                                <strong className="font-semibold text-foreground">
                                  #{ad.priority_weight ?? '—'}
                                </strong>
                              </span>
                              <span>
                                Fecha:{' '}
                                <strong className="font-semibold text-foreground">
                                  {ad.starts_at || ad.created_at
                                    ? new Date(ad.starts_at || ad.created_at!).toLocaleDateString('es-VE')
                                    : '—'}
                                </strong>
                              </span>
                              <span>
                                Vencimiento:{' '}
                                <strong className="font-semibold text-foreground">
                                  {ad.expires_at
                                    ? new Date(ad.expires_at).toLocaleDateString('es-VE')
                                    : 'Sin vencimiento'}
                                </strong>
                              </span>
                              <span>
                                Tiempo:{' '}
                                <strong className="font-semibold text-foreground">
                                  {ad.display_duration_sec ? `${ad.display_duration_sec}s` : '—'}
                                </strong>
                              </span>
                              <span>
                                Clics:{' '}
                                <strong className="font-semibold text-foreground">
                                  {ad.clicks_count ?? 0}
                                </strong>
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Bloque discreto de verificación/reclamo para comercios comunitarios (móvil) */}
          {!business.is_verified && (
            <div className="hard-card space-y-2.5 bg-amber-tint p-4 lg:hidden">
              <p className="text-[13px] font-extrabold text-foreground">
                ¿Eres el dueño de {business.name}?
              </p>
              <p className="text-[12px] text-muted-foreground">
                Verifica tu comercio para publicar ofertas, activar Chat Directo y aparecer con sello verificado.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/publicar?verificar=${encodeURIComponent(business.slug)}`}>
                  <Button variant="primary" size="sm">
                    <Sparkles className="h-3.5 w-3.5" />
                    Soy el dueño
                  </Button>
                </Link>
                <button
                  type="button"
                  onClick={handleClaimBusiness}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-muted-foreground hover:text-primary hover:underline"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Reclamar con soporte
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Columna lateral de escritorio (inmóvil al hacer scroll) */}
        <aside className="hidden lg:sticky lg:top-20 lg:block lg:self-start">
          <div className="space-y-3">
          <div className="hard-card-hero space-y-2.5 p-3.5">
            <h3 className="enc-display text-[22px] font-extrabold text-foreground">
              Contacto directo
            </h3>

            <Button
              variant="success"
              size="lg"
              className="w-full"
              onClick={
                business.is_verified && hasValidPhone
                  ? handleWhatsAppDirect
                  : () => openChat({ businessId: business.id, internalOnly: !business.is_verified })
              }
            >
              {business.is_verified && hasValidPhone ? (
                <WhatsAppIcon className="h-5 w-5" />
              ) : (
                <MessageCircle className="h-5 w-5" />
              )}
              {business.is_verified && hasValidPhone
                ? 'Escribir por WhatsApp'
                : 'Dejar consulta'}
            </Button>

            <Button
              variant="outline"
              size="md"
              className="w-full"
              onClick={() => openChat({ businessId: business.id, internalOnly: !business.is_verified })}
            >
              <Inbox className="h-4 w-4 text-primary" />
              Chat interno rápido
            </Button>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleToggleFavorite}
                className={`hard-pill flex-1 ${isFavorite ? 'border-accent-flash text-accent-flash' : ''}`}
              >
                <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-accent-flash' : ''}`} />
                {isFavorite ? 'Guardado' : 'Guardar'}
              </button>
              <button
                type="button"
                onClick={() => void handleToggleLike()}
                className={`hard-pill flex-1 ${isLiked ? 'border-primary text-primary' : ''}`}
              >
                <ThumbsUp className={`h-3.5 w-3.5 ${isLiked ? 'fill-primary' : ''}`} />
                Me gusta {likesCount > 0 ? `(${likesCount})` : ''}
              </button>
              {hasValidPhone && (
                <a
                  href={`tel:${business.whatsapp_phone.replace(/[^\d+]/g, '')}`}
                  className="hard-pill flex-1"
                >
                  <Phone className="h-3.5 w-3.5 text-primary" />
                  Llamar
                </a>
              )}
            </div>

            <div className="border-t border-border-subtle pt-3">
              <SocialShareBar
                businessName={business.name}
                sectorLabel={getSectorLabel(business.sector, business.custom_sector)}
                zoneName={activeZone.name}
                publicUrl={businessSeo.canonicalUrl}
                businessId={business.id}
                sourceContext="business_detail_social_bar"
                titleLabel="Compartir vitrina"
              />
            </div>

            {visibility.show_registration_date && (
              <div className="flex items-center justify-between border-t border-border-subtle pt-2.5 text-[11px] text-muted-foreground">
                <span>Registrado {registrationDateText}</span>
                <button
                  type="button"
                  onClick={handleClaimBusiness}
                  className="cursor-pointer font-semibold hover:text-primary hover:underline"
                >
                  Reclamar
                </button>
              </div>
            )}
          </div>

          {!business.is_verified && (
            <div className="hard-card space-y-2 bg-amber-tint p-3">
              <p className="text-[12.5px] font-extrabold text-foreground">
                ¿Eres el dueño de {business.name}?
              </p>
              <p className="text-[11.5px] leading-snug text-muted-foreground">
                Verifica tu comercio para publicar ofertas, activar Chat Directo y aparecer con sello verificado.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/publicar?verificar=${encodeURIComponent(business.slug)}`}>
                  <Button variant="primary" size="sm">
                    <Sparkles className="h-3.5 w-3.5" />
                    Soy el dueño
                  </Button>
                </Link>
                <button
                  type="button"
                  onClick={handleClaimBusiness}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-muted-foreground hover:text-primary hover:underline"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Reclamar con soporte
                </button>
              </div>
            </div>
          )}
          </div>
        </aside>
      </div>

      {/* BARRA INFERIOR STICKY MÓVIL (fiel al mockup 3: corazón + botón verde ancho WhatsApp) */}
      <div
        className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2.5 border-t border-border bg-card px-3.5 pt-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom))] lg:hidden"
        style={{ boxShadow: '0 -6px 20px rgba(16,24,40,0.08)' }}
      >
        <button
          type="button"
          onClick={handleToggleFavorite}
          aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          aria-pressed={isFavorite}
          className={`flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[13px] border border-border bg-card active:scale-[0.98] ${
            isFavorite ? 'text-accent-flash' : 'text-accent-flash'
          }`}
        >
          <Heart className={`h-5 w-5 ${isFavorite ? 'fill-accent-flash' : ''}`} strokeWidth={2.2} />
        </button>

        {business.is_verified && hasValidPhone ? (
          <button
            type="button"
            onClick={handleWhatsAppDirect}
            className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[13px] border border-transparent bg-success text-[14.5px] font-extrabold text-success-foreground shadow-[0_6px_14px_rgba(11,122,86,0.22)] active:scale-[0.98]"
          >
            <WhatsAppIcon className="h-5 w-5" />
            Escribir por WhatsApp
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openChat({ businessId: business.id, internalOnly: !business.is_verified })}
            className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[13px] border border-transparent bg-success text-[14.5px] font-extrabold text-success-foreground shadow-[0_6px_14px_rgba(11,122,86,0.22)] active:scale-[0.98]"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={2.2} />
            Dejar consulta al local
          </button>
        )}
      </div>
    </div>
  );
}
