// Fecha y hora: 2026-12-20 09:45:00-04:00 (America/Caracas)
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Check,
  ChevronRight,
  Copy,
  Eye,
  Heart,
  MessageCircle,
  Star,
  Ticket,
} from 'lucide-react';
import { getCategoryShortLabel, getSectorShortLabel } from '@/domain/constants';
import {
  calculateGlobalBusinessScore,
  collectPermittedDeviceMetadata,
} from '@/domain/reputation';
import { formatOfferPriceDisplay, offerHasNoInitial } from '@/domain/semantic-search';
import {
  formatRemainingTimeCaracas,
  isBusinessOpenNow,
} from '@/domain/time-caracas';
import type { RankedOffer } from '@/domain/types';
import {
  useBusinessReviews,
  useCaptureLeadMutation,
  useRecordMetricMutation,
} from '@/data/queries';
import { isGenericCategoryFallbackUrl } from '@/components/ui/SmartBusinessImage';
import { useAppStore } from '@/store/useAppStore';

export type OfferCardVariant = 'featured' | 'row' | 'compact';

interface OfferCardProps {
  offer: RankedOffer;
  distanceLabel?: string;
  showTypeBadge?: boolean;
  variant?: OfferCardVariant;
  priorityImage?: boolean;
}

function getLogoTint(name: string): { bg: string; text: string } {
  const code = (name.trim().charCodeAt(0) || 65) % 4;
  if (code === 0) return { bg: 'bg-[#FFF1E0] dark:bg-[#2F2112]', text: 'text-[#9A5B00] dark:text-[#FFCC80]' };
  if (code === 1) return { bg: 'bg-brand-soft', text: 'text-brand-strong' };
  if (code === 2) return { bg: 'bg-green-tint', text: 'text-success' };
  return { bg: 'bg-blue-tint', text: 'text-blue' };
}

function extractOldPriceAndSavings(offer: RankedOffer): {
  oldPriceLabel: string | null;
  savingsLabel: string | null;
} {
  const combined = `${offer.badge_label} ${offer.price_label ?? ''} ${offer.description ?? ''}`;
  const pctMatch = combined.match(/(\d{1,2})\s*%/);
  const beforeMatch = combined.match(/antes\s*\$?\s*(\d+(?:[.,]\d{1,2})?)/i);
  const oldPriceLabel = beforeMatch ? `$${beforeMatch[1]!.replace(',', '.')}` : null;
  let savingsLabel: string | null = null;
  if (pctMatch && !offer.badge_label.includes('0%')) {
    savingsLabel = `-${pctMatch[1]}%`;
  } else if (/2x1/i.test(combined)) {
    savingsLabel = '-50%';
  }
  return { oldPriceLabel, savingsLabel };
}

export function OfferCard({
  offer,
  distanceLabel,
  showTypeBadge = false,
  variant = 'featured',
  priorityImage = false,
}: OfferCardProps) {
  const openChat = useAppStore((s) => s.openChat);
  const openCouponLeadModal = useAppStore((s) => s.openCouponLeadModal);
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const revealedOfferIds = useAppStore((s) => s.revealedOfferIds);
  const markOfferRevealed = useAppStore((s) => s.markOfferRevealed);
  const favoriteOfferIds = useAppStore((s) => s.favoriteOfferIds);
  const toggleFavoriteOffer = useAppStore((s) => s.toggleFavoriteOffer);
  const addNotification = useAppStore((s) => s.addNotification);

  const recordMetric = useRecordMetricMutation();
  const captureLead = useCaptureLeadMutation();
  const { data: allReviews = [] } = useBusinessReviews();

  const [copied, setCopied] = useState(false);

  const isRevealed = revealedOfferIds.includes(offer.id);
  const isFavorite = favoriteOfferIds.includes(offer.id);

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

  const hasConfiguredSchedule = offer.business.schedule
    ? Object.values(offer.business.schedule).some((slot) =>
        Boolean(slot && !slot.closed && slot.open && slot.close),
      )
    : false;
  const openNow = hasConfiguredSchedule && isBusinessOpenNow(offer.business.schedule);
  const acceptsCashea = offer.business.payment_methods.includes('cashea');
  const noInitial = offerHasNoInitial(offer);
  const remainingLabel = formatRemainingTimeCaracas(offer.expires_at);
  const rawImg = (offer.image_url || offer.business.cover_image_url || '').trim();
  const hasRealImage = Boolean(rawImg && !isGenericCategoryFallbackUrl(rawImg));
  const bizInitial = offer.business.name.trim().slice(0, 1).toUpperCase() || 'O';
  const logoTint = getLogoTint(offer.business.name);
  const priceFormatted = formatOfferPriceDisplay(offer);
  const { oldPriceLabel, savingsLabel } = extractOldPriceAndSavings(offer);

  /* ================================================================
     VARIANTE COMPACTA (lista densa / mapa móvil)
     ================================================================ */
  if (variant === 'compact') {
    return (
      <Link
        to={`/comercio/${offer.business.slug}`}
        className="flex items-center gap-2.5 rounded-[16px] border border-border bg-card p-2.5 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--line-2)]"
      >
        <div className={`h-[52px] w-[52px] shrink-0 overflow-hidden rounded-[11px] ${hasRealImage ? 'bg-soft-2' : logoTint.bg} flex items-center justify-center`}>
          {hasRealImage ? (
            <img
              src={rawImg}
              alt={offer.title}
              width={52}
              height={52}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className={`font-display text-xl font-extrabold ${logoTint.text}`}>{bizInitial}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <b className="block truncate text-[12px] leading-tight font-extrabold text-foreground">
            {offer.title}
          </b>
          <span className="mt-0.5 block truncate text-[10px] font-semibold text-muted-foreground">
            {offer.business.name}
            {hasConfiguredSchedule ? ` · ${openNow ? 'Abierto' : 'Cerrado'}` : ''}
            {distanceLabel ? ` · ${distanceLabel}` : ''}
          </span>
        </div>
        <span className="font-display shrink-0 text-[16px] font-extrabold text-brand-strong tabular-nums">
          {priceFormatted.text}
        </span>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-soft text-muted-foreground">
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </Link>
    );
  }

  /* ================================================================
     VARIANTE EN LISTA / FILA (Card 01 sistema-componentes + móvil top)
     ================================================================ */
  if (variant === 'row') {
    return (
      <article className="overflow-hidden rounded-[18px] border border-border bg-card shadow-[var(--shadow-card)] transition-all duration-150 hover:border-[var(--line-2)]">
        <div className="flex items-start gap-2.5 p-2.5">
          <Link
            to={`/comercio/${offer.business.slug}`}
            className={`flex h-[84px] w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-[13px] ${hasRealImage ? 'bg-soft-2' : logoTint.bg}`}
            aria-label={`Ver oferta en ${offer.business.name}`}
          >
            {hasRealImage ? (
              <img
                src={rawImg}
                alt={offer.title}
                width={84}
                height={84}
                loading={priorityImage ? 'eager' : 'lazy'}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className={`font-display text-3xl font-extrabold ${logoTint.text}`}>{bizInitial}</span>
            )}
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground">
              <span className={`inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] font-display text-[9.5px] font-extrabold ${logoTint.bg} ${logoTint.text}`}>
                {bizInitial}
              </span>
              <span className="truncate">{offer.business.name}</span>
              {offer.business.is_verified && (
                <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-blue" />
              )}
            </div>

            <Link
              to={`/comercio/${offer.business.slug}`}
              className="mt-1 line-clamp-1 block text-[14px] leading-snug font-extrabold tracking-[-0.01em] text-foreground hover:text-primary"
            >
              {offer.title}
            </Link>

            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-[19px] leading-none font-extrabold tracking-[-0.02em] text-foreground tabular-nums">
                {priceFormatted.text}
              </span>
              {oldPriceLabel && (
                <span className="text-[11px] font-semibold text-muted-2 line-through">
                  {oldPriceLabel}
                </span>
              )}
              {savingsLabel && (
                <span className="rounded-[5px] bg-green-tint px-1.5 py-0.5 text-[9px] font-extrabold text-success">
                  {savingsLabel}
                </span>
              )}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[9.5px] font-bold text-muted-foreground">
              {showTypeBadge && <span className="enc-chip-type-offer">OFERTA</span>}
              {hasConfiguredSchedule && (
                <span className={openNow ? 'enc-open' : 'inline-flex items-center gap-1'}>
                  <i className={`inline-block h-1.5 w-1.5 rounded-full ${openNow ? 'bg-success' : 'bg-muted-2'}`} />
                  {openNow ? 'Abierto' : 'Cerrado'}
                </span>
              )}
              {distanceLabel && (
                <>
                  <span>·</span>
                  <span>{distanceLabel}</span>
                </>
              )}
              {acceptsCashea && (
                <span className="enc-cashea">{noInitial ? 'Cashea 0%' : 'Cashea'}</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 border-t border-border-subtle px-2.5 py-2">
          <span className="mr-auto inline-flex h-[24px] items-center gap-1 rounded-[7px] bg-accent-flash px-2 text-[9.5px] font-extrabold text-white shadow-[0_3px_8px_rgba(217,4,41,0.2)]">
            <Ticket className="h-3 w-3" />
            {offer.badge_label}
          </span>

          {isRevealed ? (
            <button
              type="button"
              onClick={() => void handleCopyCoupon()}
              className="inline-flex h-[30px] cursor-pointer items-center gap-1 rounded-[9px] border border-brand-border bg-brand-soft px-2 font-mono text-[10px] font-extrabold text-brand-strong"
            >
              {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
              {offer.coupon_code}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleDiscoverCoupon()}
              aria-label="Descubrir código"
              className="inline-flex h-[30px] cursor-pointer items-center gap-1 rounded-[9px] border border-border bg-soft px-2 text-[10px] font-bold text-ink-2 hover:border-primary hover:text-primary"
            >
              <Eye className="h-3 w-3" />
              Código
            </button>
          )}

          <Link
            to={`/comercio/${offer.business.slug}`}
            className="inline-flex h-[30px] items-center gap-1 rounded-[9px] bg-primary px-2.5 text-[10.5px] font-extrabold text-primary-foreground shadow-[0_4px_10px_rgba(201,52,14,0.2)] hover:bg-primary-hover"
          >
            <Ticket className="h-3 w-3" />
            Ver oferta
          </Link>

          <button
            type="button"
            onClick={handleOpenOfferChat}
            aria-label="Chat directo"
            title="Preguntar por WhatsApp"
            className="inline-flex h-[30px] w-[30px] shrink-0 cursor-pointer items-center justify-center rounded-[9px] bg-green-tint text-success hover:opacity-90"
          >
            <MessageCircle className="h-4 w-4" />
          </button>
        </div>
      </article>
    );
  }

  /* ================================================================
     VARIANTE DESTACADA (100% sitio-web.html + Card 02 Glovo visual)
     ================================================================ */
  return (
    <article className="group flex flex-col overflow-hidden rounded-[20px] border border-border bg-card shadow-[var(--shadow-card)] transition-all duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--line-2)]">
      {/* Foto ancha superior con sello de urgencia TL y corazón TR */}
      <div className="relative h-[164px] w-full overflow-hidden bg-soft-2 sm:h-[172px]">
        <Link
          to={`/comercio/${offer.business.slug}`}
          className="block h-full w-full"
          aria-label={`Ver oferta ${offer.title} en ${offer.business.name}`}
        >
          {hasRealImage ? (
            <img
              src={rawImg}
              alt={offer.title}
              width={400}
              height={172}
              loading={priorityImage ? 'eager' : 'lazy'}
              className="h-full w-full object-cover transition-transform duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105"
            />
          ) : (
            <div className={`flex h-full w-full items-center justify-center ${logoTint.bg}`}>
              <span className={`font-display text-5xl font-extrabold opacity-80 ${logoTint.text}`}>
                {bizInitial}
              </span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/18 via-transparent to-black/10" />
        </Link>

        <span className="absolute top-3 left-3 z-10 inline-flex h-[27px] items-center gap-1 rounded-[8px] bg-accent-flash px-2.5 text-[10px] font-extrabold text-white shadow-[0_4px_10px_rgba(217,4,41,0.22)]">
          <Ticket className="h-3 w-3" />
          {offer.badge_label}
        </span>

        <button
          type="button"
          onClick={handleToggleFavorite}
          aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar oferta en favoritos'}
          aria-pressed={isFavorite}
          className={`absolute top-3 right-3 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/95 shadow-[0_3px_10px_rgba(0,0,0,0.14)] transition-transform active:scale-95 dark:bg-card/95 ${
            isFavorite ? 'text-accent-flash' : 'text-ink-2 hover:text-accent-flash'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-accent-flash' : ''}`} />
        </button>
      </div>

      {/* Cuerpo limpio */}
      <div className="flex flex-1 flex-col p-4">
        {/* Fila del comercio: logo + nombre + verificado + rating */}
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] font-display text-[16px] font-extrabold ${logoTint.bg} ${logoTint.text}`}
          >
            {bizInitial}
          </span>
          <div className="min-w-0 flex-1">
            <Link
              to={`/comercio/${offer.business.slug}`}
              className="flex items-center gap-1 text-[12px] font-extrabold text-foreground hover:text-primary"
            >
              <span className="truncate">{offer.business.name}</span>
              {offer.business.is_verified && (
                <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-blue" />
              )}
            </Link>
            <span className="block truncate text-[10.5px] font-semibold text-muted-foreground">
              {getCategoryShortLabel(offer.business.category)} · {getSectorShortLabel(offer.business.sector)}
            </span>
          </div>
          {ratingSummary.has_ratings && (
            <span className="font-display inline-flex shrink-0 items-center gap-1 text-[13.5px] font-bold text-foreground tabular-nums">
              <Star className="h-3.5 w-3.5 fill-warning text-warning" />
              {ratingSummary.score.toFixed(1)}
            </span>
          )}
        </div>

        {/* Título de oferta */}
        <Link
          to={`/comercio/${offer.business.slug}`}
          className="font-display mt-2.5 line-clamp-1 text-[20px] leading-[1.1] font-bold tracking-[-0.02em] text-foreground hover:text-primary"
        >
          {offer.title}
        </Link>

        {/* Precio protagonista + precio anterior + chip ahorro (Card 02 img4) */}
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="font-display text-[28px] leading-none font-extrabold tracking-[-0.03em] text-foreground tabular-nums">
            {priceFormatted.text}
          </span>
          {oldPriceLabel && (
            <span className="text-[12.5px] font-semibold text-muted-2 line-through">
              {oldPriceLabel}
            </span>
          )}
          {savingsLabel && (
            <span className="rounded-[6px] bg-green-tint px-1.5 py-0.5 text-[10px] font-extrabold text-success">
              {savingsLabel}
            </span>
          )}
        </div>

        {/* Descripción corta */}
        <p className="mt-1.5 line-clamp-1 text-[11.5px] font-medium text-muted-foreground">
          {offer.description || `Válido presentando el código en ${offer.business.name}.`}
        </p>

        {/* Estado abierto + distancia + Cashea + acceso compacto a código */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold text-muted-foreground">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {showTypeBadge && <span className="enc-chip-type-offer">OFERTA</span>}
            {hasConfiguredSchedule && (
              <span className={openNow ? 'enc-open font-extrabold' : 'inline-flex items-center gap-1'}>
                <i
                  className={`inline-block h-1.5 w-1.5 rounded-full ${
                    openNow ? 'bg-success' : 'bg-muted-2'
                  }`}
                />
                {openNow ? 'Abierto' : 'Cerrado'}
              </span>
            )}
            {distanceLabel && (
              <>
                <span>·</span>
                <span>{distanceLabel}</span>
              </>
            )}
            {acceptsCashea && (
              <span className="rounded-[6px] bg-cashea px-1.5 py-0.5 text-[9.5px] font-extrabold text-cashea-ink">
                {noInitial ? 'Cashea 0%' : 'Cashea'}
              </span>
            )}
          </div>

          {isRevealed ? (
            <button
              type="button"
              onClick={() => void handleCopyCoupon()}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[6px] bg-brand-soft px-2 py-0.5 font-mono text-[10px] font-extrabold text-brand-strong hover:opacity-85"
            >
              {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
              {offer.coupon_code}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleDiscoverCoupon()}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-[10.5px] font-extrabold text-brand-strong hover:underline"
            >
              <Eye className="h-3 w-3" />
              Descubrir código
            </button>
          )}
        </div>

        {/* Acciones: Ver oferta ancho completo + WhatsApp cuadrado verde (Card 02 img4) */}
        <div className="mt-auto flex items-center gap-2 pt-3.5">
          <Link
            to={`/comercio/${offer.business.slug}`}
            className="inline-flex h-[42px] flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-primary px-3 text-[12.5px] font-extrabold text-primary-foreground shadow-[0_6px_14px_rgba(201,52,14,0.22)] transition-colors hover:bg-primary-hover"
          >
            <Ticket className="h-4 w-4" />
            Ver oferta
          </Link>
          <button
            type="button"
            onClick={handleOpenOfferChat}
            aria-label="Chat directo"
            title={`Preguntar por WhatsApp · ${remainingLabel}`}
            className="inline-flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-[12px] bg-green-tint text-success transition-opacity hover:opacity-85"
          >
            <MessageCircle className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
