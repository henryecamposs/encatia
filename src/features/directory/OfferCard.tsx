// Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas)
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Eye,
  Heart,
  MessageCircle,
  Star,
  ThumbsUp,
  Ticket,
} from 'lucide-react';
import { getCategoryShortLabel, getSectorShortLabel } from '@/domain/constants';
import {
  calculateGlobalBusinessScore,
  collectPermittedDeviceMetadata,
} from '@/domain/reputation';
import { formatOfferPriceDisplay, offerHasNoInitial } from '@/domain/semantic-search';
import {
  formatPublishedAgeCaracas,
  formatRemainingTimeCaracas,
  isBusinessOpenNow,
} from '@/domain/time-caracas';
import type { RankedOffer } from '@/domain/types';
import {
  useBusinessReviews,
  useCaptureLeadMutation,
  useRecordMetricMutation,
  useToggleBusinessLikeMutation,
} from '@/data/queries';
import { isGenericCategoryFallbackUrl } from '@/components/ui/SmartBusinessImage';
import { useAppStore } from '@/store/useAppStore';
import { CardShareButton } from './CardShareButton';

interface OfferCardProps {
  offer: RankedOffer;
  distanceLabel?: string;
  showTypeBadge?: boolean;
}

function getOfferMonogramStyle(offer: RankedOffer): {
  bg: string;
  text: string;
  label: string;
  sizeClass: string;
} {
  const noInitial = offerHasNoInitial(offer);
  const badgeUpper = offer.badge_label.toUpperCase();
  if (noInitial || badgeUpper.includes('0%')) {
    return {
      bg: 'bg-red-tint',
      text: 'text-accent-flash',
      label: '0%',
      sizeClass: 'text-[28px]',
    };
  }
  if (badgeUpper.includes('CUPÓN') || badgeUpper.includes('CUPON') || badgeUpper.includes('100')) {
    return {
      bg: 'bg-blue-tint',
      text: 'text-[#1573c9]',
      label: badgeUpper.includes('100') ? '100' : '%',
      sizeClass: 'text-[22px]',
    };
  }
  return {
    bg: 'bg-yellow',
    text: 'text-[#121417]',
    label: offer.business.name.trim().slice(0, 1).toUpperCase() || 'O',
    sizeClass: 'text-[34px]',
  };
}

export function OfferCard({ offer, distanceLabel, showTypeBadge = false }: OfferCardProps) {
  const openChat = useAppStore((s) => s.openChat);
  const openReviewModal = useAppStore((s) => s.openReviewModal);
  const openCouponLeadModal = useAppStore((s) => s.openCouponLeadModal);
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const revealedOfferIds = useAppStore((s) => s.revealedOfferIds);
  const markOfferRevealed = useAppStore((s) => s.markOfferRevealed);
  const favoriteOfferIds = useAppStore((s) => s.favoriteOfferIds);
  const toggleFavoriteOffer = useAppStore((s) => s.toggleFavoriteOffer);
  const likedBusinessIds = useAppStore((s) => s.likedBusinessIds);
  const setLikedBusinessState = useAppStore((s) => s.setLikedBusinessState);
  const addNotification = useAppStore((s) => s.addNotification);

  const recordMetric = useRecordMetricMutation();
  const captureLead = useCaptureLeadMutation();
  const toggleLikeMutation = useToggleBusinessLikeMutation();
  const { data: allReviews = [] } = useBusinessReviews();

  const [copied, setCopied] = useState(false);

  const isRevealed = revealedOfferIds.includes(offer.id);
  const isFavorite = favoriteOfferIds.includes(offer.id);
  const isLiked = likedBusinessIds.includes(offer.business_id);
  const ageInfo = useMemo(
    () => formatPublishedAgeCaracas(offer.created_at),
    [offer.created_at],
  );

  const ratingSummary = useMemo(() => {
    const bizReviews = allReviews.filter((r) => r.business_id === offer.business_id);
    return calculateGlobalBusinessScore(
      bizReviews,
      offer.business.baseline_rating,
      offer.business.baseline_reviews_count,
    );
  }, [
    allReviews,
    offer.business_id,
    offer.business.baseline_rating,
    offer.business.baseline_reviews_count,
  ]);

  const handleOpenOfferChat = () => {
    recordMetric.mutate({
      businessId: offer.business_id,
      eventType: 'offer_view',
      offerId: offer.id,
      deviceId: visitorIdentity.deviceId,
    });
    openChat({ businessId: offer.business_id, offerId: offer.id });
  };

  const handleDiscoverCoupon = async () => {
    if (visitorIdentity.name.trim().length > 0) {
      markOfferRevealed(offer.id);
      captureLead.mutate({
        device_id: visitorIdentity.deviceId,
        business_id: offer.business_id,
        offer_id: offer.id,
        action_type: 'coupon_reveal',
        visitor_name: visitorIdentity.name,
        visitor_phone: visitorIdentity.phone || undefined,
        skipped_identity: false,
        device_meta: collectPermittedDeviceMetadata(visitorIdentity.deviceId),
      });
      addNotification({
        title: `Código desbloqueado: ${offer.coupon_code}`,
        body: `Preséntalo en ${offer.business.name} para "${offer.title}".`,
        chatTarget: { businessId: offer.business_id, offerId: offer.id },
      });
      try {
        await navigator.clipboard.writeText(offer.coupon_code);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        // fallback silencioso
      }
      return;
    }

    openCouponLeadModal({
      offerId: offer.id,
      businessId: offer.business_id,
      businessName: offer.business.name,
      offerTitle: offer.title,
      couponCode: offer.coupon_code,
      businessSlug: offer.business.slug,
      businessWhatsapp: offer.business.whatsapp_phone,
      sectorLabel: getSectorShortLabel(offer.business.sector),
      discountLabel: offer.badge_label,
      validUntil: offer.expires_at,
    });
  };

  const handleCopyCoupon = async () => {
    try {
      await navigator.clipboard.writeText(offer.coupon_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleToggleFavorite = () => {
    const added = toggleFavoriteOffer(offer.id);
    if (added) {
      captureLead.mutate({
        device_id: visitorIdentity.deviceId,
        business_id: offer.business_id,
        offer_id: offer.id,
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
        businessId: offer.business_id,
        deviceId: visitorIdentity.deviceId,
      });
      setLikedBusinessState(offer.business_id, res.liked);
      if (res.liked) {
        if (!favoriteOfferIds.includes(offer.id)) {
          toggleFavoriteOffer(offer.id);
        }
        captureLead.mutate({
          device_id: visitorIdentity.deviceId,
          business_id: offer.business_id,
          offer_id: offer.id,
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

  const likesCount = offer.business.likes_count ?? 0;
  const hasConfiguredSchedule = offer.business.schedule
    ? Object.values(offer.business.schedule).some((slot) =>
        Boolean(slot && !slot.closed && slot.open && slot.close),
      )
    : false;
  const openNow = hasConfiguredSchedule && isBusinessOpenNow(offer.business.schedule);
  const acceptsCashea = offer.business.payment_methods.includes('cashea');
  const noInitial = offerHasNoInitial(offer);
  const remainingLabel = formatRemainingTimeCaracas(offer.expires_at);
  const rawImg = (offer.image_url || '').trim();
  const hasRealImage = Boolean(rawImg && !isGenericCategoryFallbackUrl(rawImg));
  const monogram = getOfferMonogramStyle(offer);
  const priceFormatted = formatOfferPriceDisplay(offer);
  const hideRedundantPrice =
    priceFormatted.text.trim().toLowerCase() === offer.badge_label.trim().toLowerCase();
  const priceDisplay = priceFormatted.text;
  const priceIsHighlight = priceFormatted.isHighlight;
  const tagText =
    offer.business.plan === 'vip' && offer.badge_label.length > 10
      ? 'VIP'
      : offer.badge_label;
  const tagBg =
    offer.badge_label.toUpperCase().includes('CUPÓN') ||
    offer.badge_label.toUpperCase().includes('CUPON')
      ? 'bg-[#1573c9]'
      : 'bg-accent-flash';

  return (
    <article className="hard-card group flex flex-col gap-2 p-2.5 transition-transform duration-150 sm:p-3 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5">
      {/* Bloque superior fiel a mockups 1 & 2: thumb 60px + info + precio derecha */}
      <div className="flex items-start gap-2.5">
        <Link
          to={`/comercio/${offer.business.slug}`}
          className={`relative flex h-[60px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] border-[1.5px] border-border ${
            hasRealImage ? 'bg-muted' : monogram.bg
          }`}
          aria-label={`Ver oferta en ${offer.business.name}`}
        >
          {hasRealImage ? (
            <img
              src={rawImg}
              alt={offer.title}
              width={60}
              height={60}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105"
            />
          ) : (
            <span
              className={`font-display font-black leading-none select-none ${monogram.text} ${monogram.sizeClass}`}
            >
              {monogram.label}
            </span>
          )}
          <span
            className={`absolute bottom-1 left-1 max-w-[calc(100%-8px)] truncate rounded-[4px] px-1 py-[1px] text-[7.5px] leading-tight font-black tracking-wide text-white uppercase ${tagBg}`}
          >
            {tagText}
          </span>
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <Link
                to={`/comercio/${offer.business.slug}`}
                className="line-clamp-1 text-[14.5px] leading-tight font-extrabold text-foreground hover:text-primary"
              >
                {showTypeBadge ? offer.title : offer.title}
              </Link>
              <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[10.5px] font-bold text-muted-foreground">
                <span className="min-w-0 truncate">
                  <b className="font-extrabold text-foreground">{offer.business.name}</b>
                  {showTypeBadge ? ` · ${getCategoryShortLabel(offer.business.category)}` : ''}
                </span>
                {distanceLabel && (
                  <span className="shrink-0 rounded-full bg-orange-tint px-1.5 py-[1px] text-[10px] font-extrabold whitespace-nowrap text-primary">
                    {distanceLabel}
                  </span>
                )}
              </div>
            </div>
            {!hideRedundantPrice && (
              <span
                className={`font-display shrink-0 text-[21px] leading-none font-black whitespace-nowrap tabular-nums ${
                  priceIsHighlight ? 'text-accent-flash' : 'text-foreground'
                }`}
              >
                {priceDisplay}
              </span>
            )}
          </div>

          {/* Fila inferior inline: metadata a la izquierda + chat icon + Ver oferta */}
          <div className="mt-2 flex items-center justify-between gap-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[10px] font-bold text-muted-foreground">
              {showTypeBadge && (
                <span className="enc-chip-type-offer">OFERTA</span>
              )}
              {hasConfiguredSchedule && (
                <span className={openNow ? 'enc-open' : 'inline-flex items-center gap-1 whitespace-nowrap'}>
                  <i
                    className={`inline-block h-1.5 w-1.5 rounded-full ${
                      openNow ? 'bg-success' : 'bg-muted-foreground'
                    }`}
                  />
                  {openNow ? 'Abierto' : 'Cerrado'}
                </span>
              )}
              {acceptsCashea && (
                <span className="enc-cashea">
                  {noInitial ? 'Cashea 0%' : 'Cashea'}
                </span>
              )}
              {!showTypeBadge && !acceptsCashea && (
                <span className="truncate">{remainingLabel}</span>
              )}
              {showTypeBadge && !acceptsCashea && (
                <span className="truncate">{remainingLabel}</span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleOpenOfferChat}
                aria-label="Chat directo"
                title="Chat directo"
                className="enc-chat-btn h-[34px] w-[34px]"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={2.2} />
              </button>
              <Link
                to={`/comercio/${offer.business.slug}`}
                className="enc-cta h-[34px] px-3 text-[11.5px]"
              >
                Ver oferta
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Cupón y acciones sociales: visibles en escritorio sin abultar el listado móvil */}
      <div className="hidden items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-muted/60 px-2.5 py-1.5 sm:flex">
        {isRevealed ? (
          <>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-foreground">
              <Ticket className="h-3.5 w-3.5 shrink-0 text-accent-flash" />
              {offer.coupon_code}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyCoupon()}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-primary hover:underline"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-success" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copiar
                </>
              )}
            </button>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold tracking-widest text-muted-foreground select-none">
              <Ticket className="h-3.5 w-3.5 shrink-0 text-accent-flash" />
              ••••••••
            </span>
            <button
              type="button"
              onClick={() => void handleDiscoverCoupon()}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-extrabold text-primary underline-offset-2 hover:underline"
            >
              <Eye className="h-3.5 w-3.5" />
              Descubrir código
            </button>
          </>
        )}
      </div>

      <div className="hidden items-center justify-between gap-2 border-t border-border-subtle/50 pt-1.5 sm:flex">
        <span className="truncate text-[10px] font-semibold text-muted-foreground">
          {ageInfo.isNew ? 'Nueva hoy' : ageInfo.label} · {remainingLabel}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <CardShareButton
            business={offer.business}
            offerId={offer.id}
            offerTitle={offer.title}
            couponCode={offer.coupon_code}
            sourceContext="offer_card_share"
          />
          <button
            type="button"
            onClick={() =>
              openReviewModal({
                businessId: offer.business_id,
                businessName: offer.business.name,
              })
            }
            aria-label={`Calificar a ${offer.business.name}`}
            className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-extrabold text-foreground"
          >
            <Star className="h-3.5 w-3.5 fill-warning text-warning" />
            <span>{ratingSummary.has_ratings ? ratingSummary.score.toFixed(1) : '—'}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleFavorite}
            aria-label="Guardar oferta en favoritos"
            className={`inline-flex cursor-pointer items-center justify-center ${
              isFavorite ? 'text-accent-flash' : 'text-muted-foreground hover:text-accent-flash'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-accent-flash' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => void handleToggleLike()}
            aria-label="Dar me gusta"
            className={`inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold ${
              isLiked ? 'text-primary' : 'text-muted-foreground hover:text-primary'
            }`}
          >
            <ThumbsUp className={`h-3.5 w-3.5 ${isLiked ? 'fill-primary' : ''}`} />
            {likesCount > 0 && <span>{likesCount}</span>}
          </button>
        </div>
      </div>
    </article>
  );
}
