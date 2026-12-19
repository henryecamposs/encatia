// Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas)
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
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
  getCategoryLabel,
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
  useRecordMetricMutation,
  useResolvedZone,
  useToggleBusinessLikeMutation,
  useUpdateBusinessMutation,
} from '@/data/queries';
import {
  collectBusinessImageUrls,
  isGenericCategoryFallbackUrl,
} from '@/components/ui/SmartBusinessImage';
import { useAppStore } from '@/store/useAppStore';
import { BusinessStatsCards } from '@/components/ui/BusinessStatsCards';
import { Button } from '@/components/ui/Button';

type DetailTab = 'ofertas' | 'servicios' | 'caracteristicas' | 'opiniones';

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
  const { dispatchMessage } = useProgrammedMessenger();

  const [coverNotice, setCoverNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('ofertas');
  const [selectedHeroOfferId, setSelectedHeroOfferId] = useState<string | null>(null);
  const trackedRef = useRef<string | null>(null);

  useEffect(() => {
    setSelectedHeroOfferId(null);
    const params = new URLSearchParams(window.location.search);
    const requestedTab = params.get('tab');
    if (
      requestedTab === 'ofertas' ||
      requestedTab === 'servicios' ||
      requestedTab === 'caracteristicas' ||
      requestedTab === 'opiniones'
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

  const googleReviews = business?.google_reviews ?? [];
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
        <h1 className="enc-display text-3xl font-black text-foreground">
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
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-primary bg-amber-tint px-4 py-2.5 text-xs shadow-[2px_2px_0_var(--border)]">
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

      {/* Layout responsivo: 1 columna en móvil (fiel al mockup 3), 2 columnas en desktop */}
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        <div className="min-w-0 space-y-3.5 lg:col-span-2">
          {/* Identidad compacta del comercio (con botón volver a la izquierda y compartir a la derecha) */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
              aria-label="Volver atrás"
              className="hard-icon-btn h-10 w-10 shrink-0"
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={2.4} />
            </button>

            <button
              type="button"
              onClick={() =>
                realBusinessPhotos.length > 0 &&
                openImageViewer(realBusinessPhotos[0]!, business.name)
              }
              className={`flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-[14px] border-2 border-border bg-[#f5efe1] shadow-[2px_2px_0_var(--border)] sm:h-14 sm:w-14 ${
                realBusinessPhotos.length > 0 ? 'cursor-zoom-in' : 'cursor-default'
              }`}
              aria-label={`Foto de ${business.name}`}
            >
              {realBusinessPhotos.length > 0 ? (
                <img
                  src={realBusinessPhotos[0]}
                  alt={business.name}
                  width={56}
                  height={56}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-display text-[28px] leading-none font-black text-[#121417] sm:text-[30px]">
                  {bizInitial}
                </span>
              )}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h1 className="enc-display text-[24px] leading-[0.98] font-black text-foreground sm:text-[34px]">
                  {business.name}
                </h1>
                {business.plan === 'vip' && (
                  <span className="rounded-[6px] border border-border bg-warning px-1.5 py-0.5 text-[10px] font-black text-[#121417] uppercase">
                    VIP
                  </span>
                )}
              </div>

              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] font-bold text-muted-foreground">
                <span
                  className={
                    hasConfiguredSchedule
                      ? openNow
                        ? 'text-success'
                        : 'text-muted-foreground'
                      : 'text-muted-foreground'
                  }
                >
                  ●{' '}
                  {hasConfiguredSchedule
                    ? openNow
                      ? 'Abierto ahora'
                      : 'Cerrado ahorita'
                    : business.is_verified
                      ? 'Verificado'
                      : 'Ficha comunitaria'}
                </span>
                <span>
                  · {getCategoryShortLabel(business.category)} · {getSectorShortLabel(business.sector)}
                </span>
                {distanceInfo && <span>· {distanceInfo.label}</span>}
                {ratingSummary.has_ratings && (
                  <span className="inline-flex items-center gap-0.5 text-foreground">
                    · ★ {ratingSummary.score.toFixed(1)}
                  </span>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={handleShareBusiness}
              aria-label={`Compartir ${business.name}`}
              className="hard-icon-btn h-10 w-10 shrink-0"
            >
              <Share2 className="h-4.5 w-4.5" strokeWidth={2.2} />
            </button>
          </div>

          {/* HERO BANNER DE OFERTA PRINCIPAL (above-the-fold, fiel al mockup 3) */}
          {heroOffer ? (
            <section
              aria-label="Oferta principal"
              className="hard-card-hero space-y-3 p-4 shadow-[4px_4px_0_var(--border)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-[8px] border border-accent-flash-border bg-accent-flash px-2.5 py-1 font-display text-[13px] font-black tracking-wide text-white uppercase">
                  {heroOffer.badge_label}
                </span>
                <span className="text-[12px] font-bold text-muted-foreground">
                  {formatRemainingTimeCaracas(heroOffer.expires_at)}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="enc-display text-[26px] leading-[1.02] font-black text-foreground sm:text-[32px]">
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
                            <span
                              className={`font-display text-[42px] leading-none font-black tabular-nums sm:text-[48px] ${
                                pf.isHighlight ? 'text-accent-flash' : 'text-foreground'
                              }`}
                            >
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
                  !isGenericCategoryFallbackUrl(heroOffer.image_url || business.cover_image_url) && (
                    <img
                      src={heroOffer.image_url || business.cover_image_url}
                      alt={heroOffer.title}
                      width={88}
                      height={88}
                      onClick={() =>
                        openImageViewer(
                          heroOffer.image_url || business.cover_image_url,
                          heroOffer.title,
                        )
                      }
                      title="Clic para ampliar imagen"
                      className="h-20 w-20 shrink-0 cursor-zoom-in rounded-[12px] border-[1.5px] border-border object-cover shadow-[2px_2px_0_var(--border)] sm:h-24 sm:w-24"
                    />
                  )}
              </div>

              <p className="text-[13px] leading-snug font-medium text-muted-foreground">
                {heroOffer.description}
              </p>

              {/* Chips de pago del comercio */}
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
                      className="rounded-full border border-border-subtle bg-background-elevated px-2.5 py-1 text-[11px] font-bold text-foreground"
                    >
                      {getPaymentLabel(pm)}
                    </span>
                  ))}
                {business.has_delivery && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-tint px-2.5 py-1 text-[11px] font-extrabold text-success">
                    <Truck className="h-3 w-3" />
                    Delivery
                  </span>
                )}
              </div>

              {/* Botones gemelos: Ver código (terracota) + Preguntar (verde suave) */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {revealedOfferIds.includes(heroOffer.id) ? (
                  <button
                    type="button"
                    onClick={() =>
                      void navigator.clipboard?.writeText(heroOffer.coupon_code).catch(() => {})
                    }
                    className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border-2 border-border bg-primary px-3 font-mono text-[13px] font-black text-primary-foreground shadow-[2px_2px_0_var(--border)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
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
                    className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border-2 border-border bg-primary px-3 text-[13.5px] font-extrabold text-primary-foreground shadow-[2px_2px_0_var(--border)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                  >
                    <Ticket className="h-4 w-4 shrink-0" />
                    Ver código
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openChat({ businessId: business.id, offerId: heroOffer.id })}
                  className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border-2 border-success bg-green-tint px-3 text-[13.5px] font-extrabold text-success shadow-[2px_2px_0_var(--border)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  Preguntar
                </button>
              </div>
            </section>
          ) : (
            <section className="hard-card-hero space-y-2.5 p-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-[7px] bg-blue-tint px-2 py-0.5 text-[10px] font-black text-[#243b53] uppercase">
                  {business.is_verified ? 'Comercio verificado' : 'Ficha comunitaria'}
                </span>
                <span className="rounded-[7px] bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                  {getCategoryLabel(business.category)}
                </span>
              </div>
              <p className="text-[14px] leading-snug font-extrabold text-foreground">
                {business.tagline || business.description || `${business.name} en ${getSectorLabel(business.sector)}.`}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {business.payment_methods.map((pm) => (
                  <span
                    key={pm}
                    className="rounded-full border border-border-subtle bg-background-elevated px-2.5 py-0.5 text-[11px] font-bold text-foreground"
                  >
                    {getPaymentLabel(pm)}
                  </span>
                ))}
              </div>
              {!business.is_verified && (
                <button
                  type="button"
                  onClick={() => openChat({ businessId: business.id, internalOnly: true })}
                  className="mt-1 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border-2 border-border bg-primary text-[13px] font-extrabold text-primary-foreground shadow-[2px_2px_0_var(--border)]"
                >
                  <Inbox className="h-4 w-4" />
                  Dejar consulta en buzón interno
                </button>
              )}
            </section>
          )}

          {/* Ofertas secundarias en tira compacta */}
          {secondaryOffers.length > 0 && (
            <div className="space-y-2">
              {secondaryOffers.map((off) => {
                const isNoInit = offerHasNoInitial(off);
                return (
                  <button
                    key={off.id}
                    type="button"
                    onClick={() => setSelectedHeroOfferId(off.id)}
                    className="hard-card flex w-full cursor-pointer items-center gap-3 p-3 text-left transition-colors hover:bg-muted/40"
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[11px] border-[1.5px] border-border font-display text-[17px] font-black ${
                        isNoInit ? 'bg-red-tint text-accent-flash' : 'bg-yellow text-[#121417]'
                      }`}
                    >
                      {isNoInit ? '0%' : off.badge_label.slice(0, 3).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-extrabold text-foreground">
                        {off.title}
                      </p>
                      <p className="truncate text-[11.5px] font-medium text-muted-foreground">
                        {formatOfferPriceDisplay(off).text} · {off.description}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-0.5 text-[12px] font-extrabold text-primary">
                      Ver oferta
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Tarjeta de ubicación rápida (móvil + escritorio) */}
          <div className="hard-card flex items-center gap-3 p-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] border-border bg-orange-tint text-primary">
              <MapPin className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-[13px] font-extrabold text-foreground">
                {cleanAddress}
              </p>
              <p className="text-[11.5px] font-semibold text-muted-foreground">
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
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-[10px] border-[1.5px] border-border bg-card px-3 text-[11.5px] font-extrabold text-foreground shadow-[1.5px_1.5px_0_var(--border)] hover:bg-muted"
              >
                Cómo llegar
              </a>
            )}
          </div>

          {/* TABS DE CARACTERÍSTICAS / OFERTAS / SERVICIOS / OPINIONES (fiel al mockup 3) */}
          <div className="pt-1">
            <div
              role="tablist"
              aria-label="Secciones de la vitrina"
              className="no-scrollbar flex gap-1 overflow-x-auto border-b-[1.5px] border-border-subtle"
            >
              {(
                [
                  { id: 'ofertas', label: `Ofertas (${visibleOffers.length})` },
                  {
                    id: 'servicios',
                    label:
                      business.services.length > 0
                        ? `Servicios (${business.services.length})`
                        : 'Servicios',
                  },
                  { id: 'caracteristicas', label: 'Características' },
                  { id: 'opiniones', label: `Opiniones (${totalReviewsCount})` },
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
                    className={`relative shrink-0 cursor-pointer px-2 py-2.5 text-[12px] font-extrabold whitespace-nowrap transition-colors sm:px-3 sm:text-[13px] ${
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

            <div className="pt-3.5" role="tabpanel">
              {activeTab === 'ofertas' && (
                <div className="space-y-3">
                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    <strong className="font-extrabold text-foreground">Sobre este local: </strong>
                    {business.description || business.tagline || `${business.name} en ${getSectorLabel(business.sector)}.`}
                  </p>

                  {visibleOffers.length === 0 ? (
                    <div className="hard-card p-4 text-center text-xs font-semibold text-muted-foreground">
                      Este comercio no tiene ofertas activas en este momento. Escríbele para consultar precios del día.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {visibleOffers.map((off) => {
                        const revealed = revealedOfferIds.includes(off.id);
                        const offerImg = (off.image_url || business.cover_image_url || '').trim();
                        return (
                          <div key={off.id} className="hard-card flex items-start gap-3 p-3">
                            {offerImg && !isGenericCategoryFallbackUrl(offerImg) && (
                              <img
                                src={offerImg}
                                alt={off.title}
                                width={68}
                                height={68}
                                loading="lazy"
                                onClick={() => openImageViewer(offerImg, off.title)}
                                className="h-[68px] w-[68px] shrink-0 cursor-zoom-in rounded-[10px] border-[1.5px] border-border object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="enc-chip-type-offer">{off.badge_label}</span>
                                {(() => {
                                  const pf = formatOfferPriceDisplay(off);
                                  if (pf.text.trim().toLowerCase() === off.title.trim().toLowerCase()) {
                                    return null;
                                  }
                                  return (
                                    <span
                                      className={`font-display text-[19px] leading-none font-black ${
                                        pf.isHighlight ? 'text-accent-flash' : 'text-foreground'
                                      }`}
                                    >
                                      {pf.text}
                                    </span>
                                  );
                                })()}
                              </div>
                              <p className="mt-1 text-[13.5px] font-extrabold text-foreground">
                                {off.title}
                              </p>
                              <p className="mt-0.5 text-[12px] text-muted-foreground">
                                {off.description}
                              </p>
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                {revealed ? (
                                  <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1 font-mono text-[11.5px] font-bold text-foreground">
                                    <Ticket className="h-3.5 w-3.5 text-accent-flash" />
                                    {off.coupon_code}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRevealDetailOffer(off.id, off.coupon_code, off.title)
                                    }
                                    className="enc-cta h-8 text-[11px]"
                                  >
                                    Ver código
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    openChat({ businessId: business.id, offerId: off.id })
                                  }
                                  className="enc-chat-btn h-8 px-2.5 text-[11px] font-extrabold"
                                >
                                  Preguntar
                                </button>
                              </div>
                            </div>
                          </div>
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
                              className="h-13 w-13 shrink-0 cursor-zoom-in rounded-[10px] border-[1.5px] border-border object-cover"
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
                          <span className="shrink-0 font-display text-[20px] font-black text-primary">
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
                    <h3 className="enc-display text-[19px] font-black text-foreground">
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
                      <h3 className="enc-display text-[19px] font-black text-foreground">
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
                      <h3 className="enc-display text-[19px] font-black text-foreground">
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
                        <h3 className="enc-display text-[19px] font-black text-foreground">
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
                              className="group relative overflow-hidden rounded-[10px] border-[1.5px] border-border bg-muted"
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
                                  className="absolute right-1 bottom-1 left-1 cursor-pointer rounded bg-asphalt/90 px-1 py-0.5 text-[9px] font-black text-white uppercase"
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
                        <h3 className="enc-display text-[17px] font-black text-foreground">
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
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-[30px] leading-none font-black text-foreground">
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

                  {hasGoogleBusinessData && googleReviews.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-black text-muted-foreground uppercase">
                        En Google Business
                      </p>
                      {googleReviews.map((grev, idx) => (
                        <div key={`${grev.author_name}-${idx}`} className="hard-card p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-foreground">
                              {grev.author_name}
                            </span>
                            {grev.relative_time && (
                              <span className="text-[10px] text-muted-foreground">
                                {grev.relative_time}
                              </span>
                            )}
                          </div>
                          {grev.comment && (
                            <p className="mt-1 leading-relaxed text-muted-foreground">
                              {grev.comment}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {reviews.length === 0 && (!hasGoogleBusinessData || googleReviews.length === 0) ? (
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
              )}
            </div>
          </div>

          {/* Bloque discreto de verificación/reclamo para comercios comunitarios */}
          {!business.is_verified && (
            <div className="hard-card space-y-2.5 bg-amber-tint p-4">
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
                    Verificar comercio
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

        {/* Columna lateral de escritorio */}
        <aside className="hidden space-y-4 lg:block">
          <div className="hard-card-hero sticky top-24 space-y-3 p-4">
            <h3 className="enc-display text-[22px] font-black text-foreground">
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
              <MessageCircle className="h-5 w-5" />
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
        </aside>
      </div>

      {/* BARRA INFERIOR STICKY MÓVIL (fiel al mockup 3: corazón + botón verde ancho WhatsApp) */}
      <div
        className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2.5 border-t-[1.5px] border-border bg-card px-3.5 pt-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom))] lg:hidden"
        style={{ boxShadow: '0 -2px 10px rgba(18,20,23,0.08)' }}
      >
        <button
          type="button"
          onClick={handleToggleFavorite}
          aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          aria-pressed={isFavorite}
          className={`flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[13px] border-2 border-border bg-card shadow-[2px_2px_0_var(--border)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none ${
            isFavorite ? 'text-accent-flash' : 'text-accent-flash'
          }`}
        >
          <Heart className={`h-5 w-5 ${isFavorite ? 'fill-accent-flash' : ''}`} strokeWidth={2.2} />
        </button>

        {business.is_verified && hasValidPhone ? (
          <button
            type="button"
            onClick={handleWhatsAppDirect}
            className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[13px] border-2 border-border bg-success text-[14.5px] font-extrabold text-success-foreground shadow-[2.5px_2.5px_0_var(--border)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={2.2} />
            Escribir por WhatsApp
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openChat({ businessId: business.id, internalOnly: !business.is_verified })}
            className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[13px] border-2 border-border bg-success text-[14.5px] font-extrabold text-success-foreground shadow-[2.5px_2.5px_0_var(--border)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={2.2} />
            Dejar consulta al local
          </button>
        )}
      </div>
    </div>
  );
}
