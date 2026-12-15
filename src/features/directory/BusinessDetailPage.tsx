import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Calendar,
  Clock,
  ExternalLink,
  Eye,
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
  getPaymentLabel,
  getSectorLabel,
} from '@/domain/constants';
import { stripSystemGeoCodes } from '@/domain/geo-scanner';
import { appendUtmToUrl } from '@/domain/message-templates';
import { detectTrafficSourceFromLocation } from '@/domain/radar';
import {
  calculateGlobalBusinessScore,
  collectPermittedDeviceMetadata,
  DEFAULT_PUBLIC_VISIBILITY,
  formatFollowersWithPlus,
} from '@/domain/reputation';
import { getBrowserNotificationPermission, recordDeviceVisitedPlace, trackUserActivity } from '@/domain/user-analytics';
import { ZoneCrosshairLogo } from '@/components/brand/ZoneCrosshairLogo';
import { SeoHead } from '@/components/seo/SeoHead';
import { buildBusinessSeo, CANONICAL_ROOT_DOMAIN, slugifySeoTag } from '@/domain/seo';
import { SocialShareBar } from '@/features/messaging/SocialShareBar';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import {
  formatCaracasShortDate,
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
  SmartBusinessImage,
} from '@/components/ui/SmartBusinessImage';
import { useAppStore } from '@/store/useAppStore';
import { LocalNetworkLogo } from '@/components/brand/LocalNetworkLogo';
import { Badge } from '@/components/ui/Badge';
import { BusinessStatsCards } from '@/components/ui/BusinessStatsCards';
import { Button } from '@/components/ui/Button';

export function BusinessDetailPage() {
  const { slug } = useParams<{ slug: string }>();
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
  const [coverNotice, setCoverNotice] = useState<string | null>(null);
  const { dispatchMessage } = useProgrammedMessenger();
  const trackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (business && trackedRef.current !== business.id) {
      trackedRef.current = business.id;
      recordMetric.mutate({
        businessId: business.id,
        eventType: 'profile_view',
        deviceId: visitorIdentity.deviceId,
        trafficSource,
      });
      // Registrar afinidad geográfica solo si el dispositivo ya concedió permiso Push (evita contaminar listas con visitantes anónimos)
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
  }, [business, recordMetric, visitorIdentity.deviceId, activeZone.id]);

  const ratingSummary = useMemo(() => {
    if (!business) return calculateGlobalBusinessScore([]);
    return calculateGlobalBusinessScore(
      reviews,
      business.baseline_rating,
      business.baseline_reviews_count,
    );
  }, [business, reviews]);

  const localRatingSummary = useMemo(
    () => calculateGlobalBusinessScore(reviews),
    [reviews],
  );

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
    return <div className="urban-card h-96 animate-pulse rounded-2xl bg-card/70" />;
  }

  if (!business) {
    return (
      <div className="urban-card mx-auto max-w-xl rounded-2xl p-8 text-center">
        <h1 className="font-display text-3xl font-black text-foreground uppercase">
          Comercio no encontrado
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Este enlace puede haber cambiado o el local aún no está publicado en {activeZone.name}.
        </p>
        <Link to="/" className="mt-4 inline-block">
          <Button variant="primary">Volver al directorio de {activeZone.short_name}</Button>
        </Link>
      </div>
    );
  }

  const visibility = {
    ...DEFAULT_PUBLIC_VISIBILITY,
    ...business.public_visibility,
  };

  const isFavorite = favoriteBusinessIds.includes(business.id);
  const isLiked = likedBusinessIds.includes(business.id);
  const likesCount = business.likes_count ?? 0;

  const registrationDateText = formatCaracasShortDate(business.created_at);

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

  // =========================================================================
  // MODO 1: FICHA ESTÁNDAR DEL DIRECTORIO COMUNITARIO (NO VERIFICADA)
  // Solo ubicación, teléfono, fecha de inscripción, buzón de chat interno,
  // botón "Verificar comercio" y botón semi-disimulado "Reclamar comercio".
  // =========================================================================
  const businessSeo = buildBusinessSeo({
    business,
    zone: activeZone,
    offers,
    ratingSummary,
  });

  if (!business.is_verified) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-5 pb-16">
        <SeoHead seo={businessSeo} />
      {isQrFachada && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-primary bg-primary/10 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-bold text-foreground">
            <MapPin className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Estás frente a <strong>{business.name}</strong> · Revisa sus ofertas de hoy, guarda tu cupón o deja tu opinión.
            </span>
          </div>
          <Link
            to="/mi-billetera"
            className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-extrabold text-primary-foreground"
          >
            <Ticket className="h-3 w-3" />
            Mi Billetera
          </Link>
        </div>
      )}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al directorio de {activeZone.short_name}
        </Link>

        <div className="urban-card overflow-hidden rounded-2xl">
          <div className="flex flex-col gap-4 border-b-2 border-border bg-background-elevated p-5 sm:flex-row sm:items-center">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-border bg-card p-2">
              {realBusinessPhotos.length > 0 ? (
                <SmartBusinessImage
                  urls={realBusinessPhotos}
                  alt={business.name}
                  fallbackLogoUrl="/brand/encatia-light.svg"
                  className="h-full w-full rounded-xl object-cover"
                />
              ) : (
                <ZoneCrosshairLogo
                  zone={activeZone.short_name}
                  className="max-h-16 w-auto"
                />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="muted">Ficha Estándar Comunitaria</Badge>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  Inscrito el {registrationDateText}
                </span>
              </div>
              <p className="text-xs font-extrabold text-primary uppercase">
                <Link
                  to={`/categoria/${business.category}`}
                  className="hover:underline"
                >
                  {getCategoryLabel(business.category)}
                </Link>{' '}
                · {getSectorLabel(business.sector)}
              </p>
              <h1 className="font-display text-3xl font-black text-foreground uppercase">
                {business.name}
              </h1>
              {business.tags && business.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {business.tags.map((tag) => {
                    const tSlug = slugifySeoTag(tag);
                    return tSlug ? (
                      <Link
                        key={tag}
                        to={`/tag/${tSlug}`}
                        className="rounded-lg border border-border-subtle bg-muted/60 px-2 py-0.5 text-[11px] font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
                      >
                        #{tag.replace(/^#+/, '')}
                      </Link>
                    ) : null;
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-5 p-5 sm:grid-cols-2">
            {/* Datos esenciales permitidos: Ubicación y Teléfono */}
            <div className="space-y-4">
              <div className="rounded-xl border border-border-subtle bg-background-elevated p-4 space-y-3">
                <h2 className="font-display text-lg font-black text-foreground uppercase">
                  Ubicación y Teléfono
                </h2>

                <div className="flex items-start gap-2.5 text-xs text-foreground">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-flash" />
                  <div>
                    <p className="font-bold">Dirección / Referencia</p>
                    <p className="mt-0.5 text-muted-foreground">
                      {stripSystemGeoCodes(business.landmark_reference) || 'Sector local registrado'}
                    </p>
                    {business.maps_url && (
                      <a
                        href={business.maps_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 font-extrabold text-primary hover:underline"
                      >
                        Ver ubicación en Google Maps
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5 border-t border-border-subtle pt-3 text-xs text-foreground">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <p className="font-bold">Teléfono registrado</p>
                    {business.whatsapp_phone.trim().length >= 7 ? (
                      <a
                        href={`tel:${business.whatsapp_phone}`}
                        className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 font-mono text-xs font-extrabold text-foreground hover:border-primary hover:text-primary"
                      >
                        <Phone className="h-3.5 w-3.5 text-primary" />
                        +{business.whatsapp_phone}
                      </a>
                    ) : (
                      <p className="mt-0.5 text-muted-foreground">
                        Sin teléfono público · Consultar en el local o dejar consulta en buzón
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Interacción social rápida (Favorito / Calificar) */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openReviewModal({ businessId: business.id, businessName: business.name })
                  }
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border-subtle bg-card px-3 text-xs font-extrabold text-foreground hover:border-warning"
                >
                  <Star className="h-4 w-4 fill-warning text-warning" />
                  {ratingSummary.has_ratings
                    ? `${ratingSummary.score.toFixed(1)} (${ratingSummary.total_reviews})`
                    : 'Calificar negocio'}
                </button>

                <button
                  type="button"
                  onClick={handleToggleFavorite}
                  className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${isFavorite
                      ? 'border-accent-flash bg-accent-flash/10 text-accent-flash'
                      : 'border-border-subtle bg-card text-foreground hover:border-accent-flash'
                    }`}
                >
                  <Heart className={`h-4 w-4 ${isFavorite ? 'fill-accent-flash' : ''}`} />
                  {isFavorite ? 'En Favoritos' : 'Guardar en Favoritos'}
                </button>
              </div>

              {extraFeatures.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {extraFeatures.map((feat) => (
                    <Badge key={feat} variant="muted" className="text-[10px]">
                      {feat}
                    </Badge>
                  ))}
                </div>
              )}

              {realBusinessPhotos.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-black text-foreground uppercase">
                      Fotos del local ({realBusinessPhotos.length})
                    </p>
                    {coverNotice && (
                      <span className="text-[11px] font-bold text-success">{coverNotice}</span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {realBusinessPhotos.map((url, idx) => {
                      const isCover = business.cover_image_url === url || (idx === 0 && !business.cover_image_url);
                      return (
                        <div key={`${url}-${idx}`} className="group relative overflow-hidden rounded-xl border border-border-subtle bg-muted">
                          <img
                            src={url}
                            alt={`${business.name} foto ${idx + 1}`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onClick={() => openImageViewer(url, `${business.name} - Foto ${idx + 1}`)}
                            className="h-20 w-full cursor-zoom-in object-cover"
                          />
                          {canSelectCover && (
                            <button
                              type="button"
                              onClick={() => {
                                void handleSetCoverImage(url);
                              }}
                              disabled={updateBusinessMutation.isPending}
                              className={`absolute right-1 bottom-1 left-1 cursor-pointer rounded-md px-1.5 py-0.5 text-[9px] font-black uppercase ${
                                isCover
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-asphalt/85 text-asphalt-foreground hover:bg-primary hover:text-primary-foreground'
                              }`}
                            >
                              {isCover ? 'Portada' : 'Usar portada'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Buzón de Chat Interno (Sin WhatsApp Directo) + Verificar Comercio */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-border bg-card p-4">
              <div className="space-y-3">
                <h2 className="font-display text-lg font-black text-foreground uppercase">
                  Buzón Interno y Verificación
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Este comercio pertenece al Directorio Comunitario estándar y aún no tiene activado el Chat Directo a WhatsApp ni vitrina de ofertas.
                </p>

                <Button
                  variant="outline"
                  size="md"
                  className="w-full"
                  onClick={() => openChat({ businessId: business.id, internalOnly: true })}
                >
                  <Inbox className="h-4 w-4 text-primary" />
                  Dejar consulta en buzón interno
                </Button>

                <div className="rounded-xl border border-warning/50 bg-warning/10 p-3 space-y-2">
                  <p className="text-xs font-extrabold text-foreground">
                    ¿Trabajas aquí o eres el dueño?
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Verifica tu comercio para habilitar Chat Directo, catálogo de fotos, horarios, redes sociales y publicar ofertas calientes.
                  </p>
                  <Link
                    to={`/publicar?verificar=${encodeURIComponent(business.slug)}`}
                    className="block"
                  >
                    <Button variant="primary" size="md" className="w-full">
                      <Sparkles className="h-4 w-4" />
                      Verificar comercio ahora
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="flex items-center justify-end border-t border-border-subtle pt-2.5">
                <button
                  type="button"
                  onClick={handleClaimBusiness}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-muted-foreground/80 underline-offset-2 hover:text-primary hover:underline"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Reclamar comercio con soporte
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODO 2: FICHA COMPLETA DE COMERCIO VERIFICADO / VIP
  // =========================================================================
  const openNow = isBusinessOpenNow(business.schedule);
  const visibleOffers = offers.filter(
    (o) =>
      o.moderation_status === 'approved' &&
      o.is_active &&
      !isExpiredTimestamp(o.expires_at),
  );

  const socials = business.social_profiles;
  const hasAnySocial = Boolean(
    socials?.instagram_handle ||
    socials?.tiktok_handle ||
    socials?.facebook_url ||
    socials?.website_url,
  );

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
    <div className="w-full max-w-full min-w-0 space-y-6 pb-20 sm:pb-6">
      <SeoHead seo={businessSeo} />
      {isQrFachada && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-primary bg-primary/10 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-bold text-foreground">
            <MapPin className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Estás frente a <strong>{business.name}</strong> · Revisa sus ofertas de hoy, guarda tu cupón o deja tu opinión.
            </span>
          </div>
          <Link
            to="/mi-billetera"
            className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-extrabold text-primary-foreground"
          >
            <Ticket className="h-3 w-3" />
            Mi Billetera
          </Link>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a todos los comercios en {activeZone.short_name}
        </Link>
        <button
          type="button"
          onClick={() => {
            const sectorLabel = getSectorLabel(business.sector, business.custom_sector);
            const shareUrl = appendUtmToUrl(businessSeo.canonicalUrl, 'whatsapp', business.slug);
            void dispatchMessage({
              templateKey: 'share_publication_whatsapp',
              recipientLabel: `Compartir ${business.name}`,
              businessId: business.id,
              shareUrl,
              sourceContext: 'business_detail_top_share',
              variables: {
                nombre_sector: sectorLabel,
                nombre_zona: activeZone.name,
                nombre_comercio: business.name,
                titulo_oferta: business.tagline || `Vitrina de ${business.name}`,
                codigo_cupon: 'DIRECTO',
                url_publicacion: shareUrl,
              },
            });
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground hover:border-primary hover:text-primary"
        >
          <Share2 className="h-3.5 w-3.5 text-primary" />
          Compartir ficha en redes
        </button>
      </div>

      {/* Cabecera Showcase */}
      <div className="urban-card overflow-hidden rounded-2xl">
        <div
          role="button"
          tabIndex={0}
          onClick={() => openImageViewer(business.cover_image_url, business.name)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') openImageViewer(business.cover_image_url, business.name);
          }}
          title="Clic para ver foto completa"
          className="group relative h-56 w-full cursor-zoom-in border-b-2 border-border bg-muted sm:h-72"
        >
          <SmartBusinessImage
            urls={allBusinessPhotos}
            alt={business.name}
            fallbackLogoUrl="/brand/encatia-light.svg"
            loading="eager"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-asphalt/90 via-asphalt/30 to-transparent" />

          <div className="pointer-events-none absolute right-4 bottom-12 z-10 sm:bottom-14">
            <LocalNetworkLogo
              locality={activeZone.slug}
              zoneName={activeZone.short_name}
              variant="compact"
              forceTheme="dark"
              className="h-20 w-auto drop-shadow-[0_2px_5px_rgba(0,0,0,0.85)]"
            />
          </div>

          <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
            <Badge variant={openNow ? 'open' : 'closed'}>
              <span
                className={`h-2 w-2 rounded-full ${openNow ? 'bg-success' : 'bg-muted-foreground'
                  }`}
              />
              {openNow ? 'Abierto ahora (Caracas)' : 'Cerrado ahorita'}
            </Badge>
            {business.plan === 'vip' && <Badge variant="vip">Comercio VIP</Badge>}
            {business.is_verified && (
              <Badge variant="verified" className="bg-card/95">
                <BadgeCheck className="h-3.5 w-3.5 text-success" />
                Verificado en persona
              </Badge>
            )}
          </div>

          <div className="absolute right-4 bottom-4 left-4 flex flex-col justify-between gap-3 text-asphalt-foreground sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-wider text-primary uppercase">
                <Link
                  to={`/categoria/${business.category}`}
                  className="hover:underline"
                >
                  {getCategoryLabel(business.category)}
                </Link>{' '}
                · {getSectorLabel(business.sector)}
              </p>
              <h1 className="font-display text-3xl font-black uppercase sm:text-5xl">
                {business.name}
              </h1>
              <p className="mt-1 text-sm text-asphalt-foreground/90">{business.tagline}</p>
            </div>

            {visibility.show_registration_date && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-asphalt/80 px-2.5 py-1 text-[11px] font-semibold text-asphalt-foreground/85">
                <Calendar className="h-3 w-3 text-primary" />
                Inscrito el {registrationDateText}
              </span>
            )}
          </div>
        </div>

        {/* Cinta de Interacción Social: Estrellas, Likes, Favoritos */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-background-elevated px-5 py-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {visibility.show_reviews && (
              <button
                type="button"
                onClick={() =>
                  openReviewModal({ businessId: business.id, businessName: business.name })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-subtle bg-card px-3 py-1.5 font-extrabold text-foreground hover:border-warning"
              >
                <Star className="h-4 w-4 fill-warning text-warning" />
                <span>
                  {ratingSummary.has_ratings
                    ? `${ratingSummary.score.toFixed(1)} / 5.0`
                    : 'Sin calificaciones'}
                </span>
                <span className="text-muted-foreground">
                  ({ratingSummary.total_reviews}{' '}
                  {ratingSummary.total_reviews === 1 ? 'opinión' : 'opiniones'})
                </span>
              </button>
            )}

            {visibility.show_likes && (
              <button
                type="button"
                onClick={() => void handleToggleLike()}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 font-bold transition-colors ${isLiked
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border-subtle bg-card text-foreground hover:border-primary'
                  }`}
              >
                <ThumbsUp className={`h-4 w-4 ${isLiked ? 'fill-primary' : ''}`} />
                <span>Me gusta</span>
                <strong className="font-mono">{likesCount}</strong>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleFavorite}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 font-bold transition-colors ${isFavorite
                  ? 'border-accent-flash bg-accent-flash/10 text-accent-flash'
                  : 'border-border-subtle bg-card text-foreground hover:border-accent-flash'
                }`}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-accent-flash' : ''}`} />
              <span>{isFavorite ? 'Guardado en Favoritos' : 'Guardar en Mi Lista'}</span>
            </button>
          </div>

          {visibility.show_reviews && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                openReviewModal({ businessId: business.id, businessName: business.name })
              }
            >
              <Star className="h-3.5 w-3.5 text-warning" />
              Calificar y opinar
            </Button>
          )}
        </div>

        <div className="grid gap-6 p-5 lg:grid-cols-3">
          {/* Columna principal: Descripción, Redes (+seguidores), Ofertas, Servicios, Galería y Reseñas */}
          <div className="space-y-6 lg:col-span-2">
            <div>
              <h2 className="font-display text-xl font-black text-foreground uppercase">
                Sobre este local / taller
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {business.description}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {business.payment_methods.map((pm) => (
                  <Badge key={pm} variant="payment">
                    {getPaymentLabel(pm)}
                  </Badge>
                ))}
                {business.has_delivery && (
                  <Badge variant="verified">
                    <Truck className="h-3.5 w-3.5" />
                    Delivery / A domicilio
                  </Badge>
                )}
                {business.has_aipos_express && (
                  <Badge variant="primary">
                    <Receipt className="mr-1 h-3.5 w-3.5" />
                    Factura con AIPOS Express
                  </Badge>
                )}
              </div>

              {business.tags && business.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {business.tags.map((tag) => {
                    const tSlug = slugifySeoTag(tag);
                    if (!tSlug) {
                      return (
                        <span
                          key={tag}
                          className="rounded-lg border border-border-subtle bg-muted/60 px-2 py-0.5 text-[11px] font-semibold text-foreground"
                        >
                          #{tag.replace(/^#+/, '')}
                        </span>
                      );
                    }
                    return (
                      <Link
                        key={tag}
                        to={`/tag/${tSlug}`}
                        className="rounded-lg border border-border-subtle bg-muted/60 px-2 py-0.5 text-[11px] font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
                      >
                        #{tag.replace(/^#+/, '')}
                      </Link>
                    );
                  })}
                </div>
              )}

              {extraFeatures.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {extraFeatures.map((feat) => (
                    <span
                      key={feat}
                      className="rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-foreground"
                    >
                      ✓ {feat}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Redes Sociales y Seguidores con prefijo + */}
            {visibility.show_socials && hasAnySocial && (
              <div className="rounded-2xl border border-border-subtle bg-background-elevated p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Share2 className="h-4 w-4 text-primary" />
                  <h2 className="font-display text-lg font-black text-foreground uppercase">
                    Redes Sociales y Comunidad
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {socials?.instagram_handle && (
                    <a
                      href={`https://instagram.com/${socials.instagram_handle.replace(/^@/, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
                    >
                      <Instagram className="h-4 w-4 text-accent-flash" />
                      <span>@{socials.instagram_handle.replace(/^@/, '')}</span>
                      {formatFollowersWithPlus(socials.instagram_followers) && (
                        <span className="rounded-md bg-primary/15 px-1.5 py-0.5 font-mono text-[11px] font-black text-primary">
                          {formatFollowersWithPlus(socials.instagram_followers)} seg.
                        </span>
                      )}
                    </a>
                  )}

                  {socials?.tiktok_handle && (
                    <a
                      href={`https://tiktok.com/@${socials.tiktok_handle.replace(/^@/, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
                    >
                      <span className="font-mono text-xs font-black">TikTok</span>
                      <span>@{socials.tiktok_handle.replace(/^@/, '')}</span>
                      {formatFollowersWithPlus(socials.tiktok_followers) && (
                        <span className="rounded-md bg-primary/15 px-1.5 py-0.5 font-mono text-[11px] font-black text-primary">
                          {formatFollowersWithPlus(socials.tiktok_followers)} seg.
                        </span>
                      )}
                    </a>
                  )}

                  {socials?.facebook_url && (
                    <a
                      href={socials.facebook_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
                    >
                      <span>Facebook</span>
                      {formatFollowersWithPlus(socials.facebook_followers) && (
                        <span className="rounded-md bg-primary/15 px-1.5 py-0.5 font-mono text-[11px] font-black text-primary">
                          {formatFollowersWithPlus(socials.facebook_followers)} seg.
                        </span>
                      )}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  {socials?.website_url && (
                    <a
                      href={socials.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
                    >
                      <Globe className="h-4 w-4 text-primary" />
                      <span>Sitio web oficial</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Ofertas activas del negocio (con Descubrir Código) */}
            {visibleOffers.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-display text-xl font-black text-foreground uppercase">
                  Ofertas activas hoy
                </h2>
                <div className="space-y-3">
                  {visibleOffers.map((offer) => {
                    const isRevealed = revealedOfferIds.includes(offer.id);
                    const offerImage = (offer.image_url || business.cover_image_url || '').trim();
                    return (
                      <div
                        key={offer.id}
                        className="urban-card-sm flex flex-col justify-between gap-3 rounded-xl p-4 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 items-start gap-3.5">
                          {offerImage && (
                            <img
                              src={offerImage}
                              alt={offer.title}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              onClick={() => openImageViewer(offerImage, offer.title)}
                              title="Clic para ampliar imagen de la oferta"
                              className="h-20 w-20 shrink-0 cursor-zoom-in rounded-xl border border-border-subtle object-cover transition-transform hover:scale-105 sm:h-24 sm:w-24"
                            />
                          )}
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="flash">{offer.badge_label}</Badge>
                              {offer.price_label && (
                                <span className="font-display text-lg font-black text-primary">
                                  {offer.price_label}
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-extrabold text-foreground">
                              {offer.title}
                            </h3>
                            <p className="text-xs text-muted-foreground">{offer.description}</p>
                            <div className="pt-1">
                              {isRevealed ? (
                                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-foreground">
                                  <Ticket className="h-3.5 w-3.5 text-accent-flash" />
                                  Código en tienda: {offer.coupon_code}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRevealDetailOffer(
                                      offer.id,
                                      offer.coupon_code,
                                      offer.title,
                                    )
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-extrabold text-primary underline-offset-2 hover:underline"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Descubrir código promocional
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="success"
                          size="sm"
                          className="shrink-0"
                          onClick={() =>
                            openChat({ businessId: business.id, offerId: offer.id })
                          }
                        >
                          <MessageCircle className="h-4 w-4" />
                          Preguntar oferta
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Vitrina / Servicios */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-black text-foreground uppercase">
                  Servicios y Vitrina Referencial
                </h2>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  Consulta disponibilidad directa por chat
                </span>
              </div>

              {business.services.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-subtle bg-muted/40 p-4 text-xs text-muted-foreground">
                  Este comercio atiende presupuestos personalizados directo por chat o WhatsApp.
                </div>
              ) : (
                <div className="divide-y divide-border-subtle overflow-hidden rounded-xl border-2 border-border bg-background-elevated">
                  {business.services.map((srv) => (
                    <div
                      key={srv.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {srv.image_url && (
                          <img
                            src={srv.image_url}
                            alt={srv.title}
                            loading="lazy"
                            onClick={() => openImageViewer(srv.image_url!, srv.title)}
                            title="Clic para ampliar imagen"
                            className="h-12 w-12 shrink-0 cursor-zoom-in rounded-lg border border-border object-cover transition-transform hover:scale-105"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-foreground">{srv.title}</p>
                          {srv.description && (
                            <p className="text-xs text-muted-foreground">{srv.description}</p>
                          )}
                        </div>
                      </div>
                      {srv.price_label && (
                        <span className="shrink-0 rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-xs font-extrabold text-primary">
                          {srv.price_label}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Galería y Videos por Referencia Externa */}
            {(realBusinessPhotos.length > 0 ||
              business.gallery_urls.length > 0 ||
              (business.metadata?.media?.videos?.length ?? 0) > 0 ||
              business.metadata?.media?.google_photos_url) && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-xl font-black text-foreground uppercase">
                      Trabajos, Fotos y Videos
                    </h2>
                    {coverNotice && (
                      <Badge variant="verified">{coverNotice}</Badge>
                    )}
                  </div>
                  {business.metadata?.media?.google_photos_url && (
                    <a
                      href={business.metadata.media.google_photos_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      Ver galería en Google Maps <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                {(realBusinessPhotos.length > 0 ? realBusinessPhotos : business.gallery_urls).length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {(realBusinessPhotos.length > 0 ? realBusinessPhotos : business.gallery_urls).map((url, idx) => {
                      const isCover = business.cover_image_url === url;
                      return (
                        <div
                          key={`${url}-${idx}`}
                          className={`group relative overflow-hidden rounded-xl border-2 bg-muted ${
                            isCover ? 'border-primary' : 'border-border'
                          }`}
                        >
                          <img
                            src={url}
                            alt={`${business.name} muestra ${idx + 1}`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onClick={() =>
                              openImageViewer(url, `${business.name} - Muestra ${idx + 1}`)
                            }
                            title="Clic para ampliar imagen"
                            className="h-32 w-full cursor-zoom-in object-cover transition-transform group-hover:scale-105"
                          />
                          {canSelectCover && (
                            <button
                              type="button"
                              onClick={() => {
                                void handleSetCoverImage(url);
                              }}
                              disabled={updateBusinessMutation.isPending}
                              className={`absolute right-2 bottom-2 cursor-pointer rounded-lg px-2 py-1 text-[10px] font-black uppercase shadow-sm ${
                                isCover
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-asphalt/85 text-asphalt-foreground hover:bg-primary hover:text-primary-foreground'
                              }`}
                            >
                              {isCover ? 'Portada actual' : 'Usar como portada'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {(business.metadata?.media?.videos?.length ?? 0) > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {business.metadata!.media!.videos!.map((vid, vIdx) => (
                      <a
                        key={`${vid.url}-${vIdx}`}
                        href={vid.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 rounded-xl border border-border-subtle bg-card p-2.5 text-xs transition-colors hover:border-primary"
                      >
                        {vid.thumbnail_url ? (
                          <img
                            src={vid.thumbnail_url}
                            alt={vid.title || `Video ${vIdx + 1}`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-12 w-16 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Film className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-foreground">
                            {vid.title || `Video de ${business.name}`}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                            Abrir video ({vid.source || 'Google'}) <ExternalLink className="h-3 w-3" />
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Bloque 1: Valoración y Comentarios en Google Business */}
            {visibility.show_reviews && hasGoogleBusinessData && (
              <div className="space-y-4 rounded-2xl border-2 border-border bg-background-elevated p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-black text-foreground uppercase">
                      Valoración en Google Business
                    </h2>
                    <Badge variant="primary">
                      Google Business
                    </Badge>
                  </div>
                  {(business.google_maps_reviews_url || business.maps_url) && (
                    <a
                      href={business.google_maps_reviews_url || business.maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      Ver reseñas en Google <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="grid gap-4 rounded-xl border border-border-subtle bg-card p-4 sm:grid-cols-12 sm:items-center">
                  <div className="text-center sm:col-span-4 sm:border-r sm:border-border-subtle sm:pr-4">
                    <p className="font-display text-5xl font-black text-foreground">
                      {business.baseline_rating ? business.baseline_rating.toFixed(1) : '—'}
                    </p>
                    <div className="mt-1 flex items-center justify-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${s <= Math.round(business.baseline_rating ?? 0)
                              ? 'fill-warning text-warning'
                              : 'text-muted-foreground/30'
                            }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
                      {business.baseline_reviews_count ?? googleReviews.length}{' '}
                      {(business.baseline_reviews_count ?? googleReviews.length) === 1
                        ? 'opinión en Google Business'
                        : 'opiniones en Google Business'}
                    </p>
                  </div>

                  <div className="space-y-1.5 sm:col-span-8">
                    {([5, 4, 3, 2, 1] as const).map((starLevel) => {
                      const perRating = business.google_reviews_per_rating ?? {};
                      const hasExactDist = Object.keys(perRating).length > 0;
                      const count = hasExactDist
                        ? Number(perRating[String(starLevel)] ?? 0)
                        : (ratingSummary.distribution[starLevel] || 0);
                      const denom = business.baseline_reviews_count || googleReviews.length || 1;
                      const pct = Math.min(100, Math.round((count / denom) * 100));
                      return (
                        <div key={starLevel} className="flex items-center gap-2 text-xs">
                          <span className="w-7 font-mono font-bold text-foreground">
                            {starLevel} ★
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-warning transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-9 text-right font-mono text-[11px] text-muted-foreground">
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {((business.metadata?.reviews_summary?.review_categories?.length ?? 0) > 0 ||
                  (Array.isArray(business.metadata?.attributes?.about_raw) &&
                    business.metadata.attributes.about_raw.length > 0)) && (
                  <div className="flex flex-wrap gap-1.5">
                    {business.metadata?.reviews_summary?.review_categories?.map((cat) => (
                      <span
                        key={cat.name}
                        className="rounded-lg border border-primary/25 bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary"
                      >
                        {cat.name} ({cat.count})
                      </span>
                    ))}
                    {Array.isArray(business.metadata?.attributes?.about_raw) &&
                      business.metadata.attributes.about_raw.flatMap((section) => {
                        const opts = Array.isArray((section as { options?: unknown[] }).options)
                          ? ((section as { options: Array<{ name?: string; enabled?: boolean }> }).options)
                          : [];
                        return opts
                          .filter((o) => o?.enabled !== false && o?.name)
                          .slice(0, 4)
                          .map((o, idx) => (
                            <span
                              key={`${o.name}-${idx}`}
                              className="rounded-lg border border-border-subtle bg-card px-2.5 py-1 text-[11px] font-semibold text-muted-foreground"
                            >
                              {o.name}
                            </span>
                          ));
                      })}
                  </div>
                )}

                {googleReviews.length > 0 && (
                  <div className="space-y-2.5">
                    {googleReviews.map((grev, idx) => (
                      <div
                        key={`${grev.author_name}-${idx}`}
                        className="rounded-xl border border-border-subtle bg-card p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {grev.author_avatar_url ? (
                              <img
                                src={grev.author_avatar_url}
                                alt={grev.author_name}
                                className="h-6 w-6 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-[10px] font-black text-primary">
                                {grev.author_name.slice(0, 1).toUpperCase()}
                              </div>
                            )}
                            <span className="font-extrabold text-foreground">{grev.author_name}</span>
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                              Google Business
                            </span>
                          </div>
                          {grev.relative_time && (
                            <span className="text-[10px] text-muted-foreground">
                              {grev.relative_time}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`h-3 w-3 ${s <= grev.rating
                                  ? 'fill-warning text-warning'
                                  : 'text-muted-foreground/30'
                                }`}
                            />
                          ))}
                        </div>
                        {grev.comment && (
                          <p className="mt-1.5 leading-relaxed text-muted-foreground">
                            {grev.comment}
                          </p>
                        )}
                        {grev.review_categories && grev.review_categories.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {grev.review_categories.map((rc, rcIdx) => (
                              <span
                                key={`${rc.name}-${rcIdx}`}
                                className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold text-foreground"
                              >
                                {rc.name}
                                {rc.rating ? `: ${rc.rating}/5` : rc.value ? `: ${rc.value}` : ''}
                              </span>
                            ))}
                          </div>
                        )}
                        {grev.images && grev.images.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {grev.images.slice(0, 4).map((rImg, rImgIdx) => (
                              <img
                                key={`${rImg}-${rImgIdx}`}
                                src={rImg}
                                alt={`Foto reseña ${grev.author_name}`}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                onClick={() =>
                                  openImageViewer(rImg, `Reseña de ${grev.author_name}`)
                                }
                                className="h-12 w-12 cursor-zoom-in rounded-lg border border-border-subtle object-cover"
                              />
                            ))}
                          </div>
                        )}
                        {grev.owner_reply && (
                          <div className="mt-2 rounded-lg border-l-2 border-primary bg-muted/60 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                            <span className="font-bold text-foreground">Respuesta del comercio: </span>
                            {grev.owner_reply}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Bloque 2: Valoraciones y Opiniones locales en esta zona de esmasbarato */}
            {visibility.show_reviews && (
              <div className="space-y-4 rounded-2xl border-2 border-border bg-background-elevated p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-black text-foreground uppercase">
                      Valoraciones en {activeZone.name} · esmasbarato
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Opiniones directas de vecinos y clientes en esta zona de esmasbarato.
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      openReviewModal({ businessId: business.id, businessName: business.name })
                    }
                  >
                    <Star className="h-3.5 w-3.5" />
                    Escribir opinión
                  </Button>
                </div>

                <div className="grid gap-4 rounded-xl border border-border-subtle bg-card p-4 sm:grid-cols-12 sm:items-center">
                  <div className="text-center sm:col-span-4 sm:border-r sm:border-border-subtle sm:pr-4">
                    <p className="font-display text-5xl font-black text-foreground">
                      {localRatingSummary.has_ratings ? localRatingSummary.score.toFixed(1) : '—'}
                    </p>
                    <div className="mt-1 flex items-center justify-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${s <= Math.round(localRatingSummary.score)
                              ? 'fill-warning text-warning'
                              : 'text-muted-foreground/30'
                            }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
                      {reviews.length}{' '}
                      {reviews.length === 1
                        ? `calificación en ${activeZone.name}`
                        : `calificaciones en ${activeZone.name}`}
                    </p>
                  </div>

                  <div className="space-y-1.5 sm:col-span-8">
                    {([5, 4, 3, 2, 1] as const).map((starLevel) => {
                      const count = localRatingSummary.distribution[starLevel] || 0;
                      const pct =
                        reviews.length > 0
                          ? Math.round((count / reviews.length) * 100)
                          : 0;
                      return (
                        <div key={starLevel} className="flex items-center gap-2 text-xs">
                          <span className="w-7 font-mono font-bold text-foreground">
                            {starLevel} ★
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-warning transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-9 text-right font-mono text-[11px] text-muted-foreground">
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {reviews.length === 0 ? (
                  <p className="text-center text-xs text-muted-foreground">
                    Sé el primero en dejar un comentario en {activeZone.name} (esmasbarato) sobre {business.name}.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-border-subtle bg-card p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-foreground">{rev.author_name}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {formatCaracasShortDate(rev.created_at)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`h-3 w-3 ${s <= rev.rating
                                  ? 'fill-warning text-warning'
                                  : 'text-muted-foreground/30'
                                }`}
                            />
                          ))}
                        </div>
                        {rev.comment && (
                          <p className="mt-1.5 leading-relaxed text-muted-foreground">
                            {rev.comment}
                          </p>
                        )}
                        {rev.merchant_reply && (
                          <div className="mt-2 rounded-lg border-l-2 border-primary bg-muted/60 px-2.5 py-1.5">
                            <p className="text-[10px] font-extrabold uppercase text-primary">
                              Respuesta de {business.name}
                            </p>
                            <p className="mt-0.5 text-xs text-foreground">{rev.merchant_reply}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Columna Lateral: Contacto Directo, Referencia Criolla, Horario y Reclamar */}
          <aside className="space-y-4">
            <div className="urban-card-sm space-y-3 rounded-2xl bg-background-elevated p-4">
              <h3 className="font-display text-lg font-black text-foreground uppercase">
                Contacto sin rodeos
              </h3>

              <Button
                variant="success"
                size="lg"
                className="w-full"
                onClick={() => openChat({ businessId: business.id })}
              >
                <MessageCircle className="h-5 w-5" />
                Abrir Chat Directo
              </Button>

              <Button
                variant="outline"
                size="md"
                className="w-full"
                onClick={handleWhatsAppDirect}
              >
                <Phone className="h-4 w-4 text-success" />
                Escribir por WhatsApp
              </Button>

              <div className="border-t border-border-subtle pt-3">
                <p className="flex items-start gap-2 text-xs font-semibold text-foreground">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-flash" />
                  <span>{stripSystemGeoCodes(business.landmark_reference) || 'Ubicación local'}</span>
                </p>
                {(business.metadata?.location?.nearest_anchors?.length ?? 0) > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {business.metadata!.location!.nearest_anchors!.map((anc) => (
                      <span
                        key={anc.anchor_id}
                        className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground"
                      >
                        A {anc.distance_m}m de {stripSystemGeoCodes(anc.name)}
                      </span>
                    ))}
                  </div>
                )}
                {(business.metadata?.location?.plus_code ||
                  business.metadata?.google_profile?.price_range) && (
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {business.metadata?.location?.plus_code
                      ? `Plus Code: ${business.metadata.location.plus_code}`
                      : ''}
                    {business.metadata?.location?.plus_code &&
                    business.metadata?.google_profile?.price_range
                      ? ' · '
                      : ''}
                    {business.metadata?.google_profile?.price_range
                      ? `Rango: ${business.metadata.google_profile.price_range}`
                      : ''}
                  </p>
                )}
                {business.maps_url && (
                  <a
                    href={business.maps_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold text-primary hover:underline"
                  >
                    Cómo llegar en Google Maps
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            <SocialShareBar
              businessName={business.name}
              sectorLabel={getSectorLabel(business.sector, business.custom_sector)}
              zoneName={activeZone.name}
              publicUrl={businessSeo.canonicalUrl}
              businessId={business.id}
              sourceContext="business_detail_social_bar"
              titleLabel="Recomendar o compartir este comercio"
            />

            <div className="space-y-2 rounded-2xl border border-border-subtle bg-background-elevated p-3.5">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" />
                <h2 className="font-display text-sm font-black text-foreground uppercase">
                  Estadísticas de la Vitrina (30 días)
                </h2>
              </div>
              <BusinessStatsCards
                metrics={businessMetrics}
                isLoading={metricsLoading}
                likesCount={business.likes_count ?? 0}
                compact
              />
            </div>

            {/* Horario Caracas */}
            <div className="urban-card-sm space-y-2.5 rounded-2xl p-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <h3 className="font-display text-lg font-black text-foreground uppercase">
                  Horario (Hora Venezuela)
                </h3>
              </div>

              <div className="space-y-1.5 text-xs">
                {DAY_ORDER.map((day) => {
                  const slot = business.schedule[day];
                  return (
                    <div
                      key={day}
                      className="flex items-center justify-between border-b border-border-subtle/60 pb-1 last:border-none"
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
            </div>

            {/* Botón semi-disimulado Reclamar comercio (decisión /grill-me #5) */}
            <div className="flex items-center justify-between rounded-xl border border-border-subtle/60 bg-card/70 px-3.5 py-2.5 text-[11px] text-muted-foreground">
              <span>Ficha registrada el {registrationDateText}</span>
              <button
                type="button"
                onClick={handleClaimBusiness}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-muted-foreground/85 underline-offset-2 transition-colors hover:text-primary hover:underline"
              >
                <ShieldAlert className="h-3 w-3" />
                Reclamar comercio
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
