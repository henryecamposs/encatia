// Fecha y hora: 2026-12-20 09:45:00-04:00 (America/Caracas)
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Heart,
  MapPin,
  MessageCircle,
  Share2,
  Star,
  Store,
  ThumbsUp,
  Ticket,
} from 'lucide-react';
import { CasheaIcon } from '@/components/ui/CasheaIcon';
import { getCategoryShortLabel, getPaymentLabel, getSectorShortLabel } from '@/domain/constants';
import { stripSystemGeoCodes } from '@/domain/geo-scanner';
import {
  calculateGlobalBusinessScore,
  collectPermittedDeviceMetadata,
} from '@/domain/reputation';
import { isBusinessOpenNow } from '@/domain/time-caracas';
import type { Business } from '@/domain/types';
import {
  useBusinessReviews,
  useCaptureLeadMutation,
  useToggleBusinessLikeMutation,
} from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import {
  collectBusinessImageUrls,
  isGenericCategoryFallbackUrl,
} from '@/components/ui/SmartBusinessImage';

interface BusinessCardProps {
  business: Business;
  distanceLabel?: string;
  showTypeBadge?: boolean;
  activeOffersCount?: number;
}

export function BusinessCard({
  business,
  distanceLabel,
  showTypeBadge = false,
  activeOffersCount = 0,
}: BusinessCardProps) {
  const openChat = useAppStore((s) => s.openChat);
  const openReviewModal = useAppStore((s) => s.openReviewModal);
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const favoriteBusinessIds = useAppStore((s) => s.favoriteBusinessIds);
  const toggleFavoriteBusiness = useAppStore((s) => s.toggleFavoriteBusiness);
  const likedBusinessIds = useAppStore((s) => s.likedBusinessIds);
  const setLikedBusinessState = useAppStore((s) => s.setLikedBusinessState);

  const { data: allReviews = [] } = useBusinessReviews();
  const captureLead = useCaptureLeadMutation();
  const toggleLikeMutation = useToggleBusinessLikeMutation();

  const hasConfiguredSchedule = business.schedule
    ? Object.values(business.schedule).some((slot) =>
        Boolean(slot && !slot.closed && slot.open && slot.close),
      )
    : false;
  const openNow = hasConfiguredSchedule && isBusinessOpenNow(business.schedule);
  const isFavorite = favoriteBusinessIds.includes(business.id);
  const isLiked = likedBusinessIds.includes(business.id);

  const ratingSummary = useMemo(() => {
    const bizReviews = allReviews.filter((r) => r.business_id === business.id);
    return calculateGlobalBusinessScore(
      bizReviews,
      business.baseline_rating,
      business.baseline_reviews_count,
    );
  }, [allReviews, business.id, business.baseline_rating, business.baseline_reviews_count]);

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

  const realPhotos = useMemo(
    () => collectBusinessImageUrls(business).filter((u) => !isGenericCategoryFallbackUrl(u)),
    [business],
  );
  const bizInitial = business.name.trim().slice(0, 1).toUpperCase() || 'C';
  const cleanAddress =
    stripSystemGeoCodes(business.landmark_reference) || getSectorShortLabel(business.sector);
  const filledStars = ratingSummary.has_ratings ? Math.round(ratingSummary.score) : 0;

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

  const displayTags = useMemo(() => {
    const tags: Array<{ label: string; isCashea?: boolean }> = [];
    if (business.payment_methods.includes('cashea')) {
      tags.push({ label: 'Cashea', isCashea: true });
    }
    if (business.has_delivery) {
      tags.push({ label: 'Delivery' });
    }
    for (const pm of business.payment_methods) {
      if (pm === 'cashea') continue;
      const lbl = getPaymentLabel(pm);
      if (lbl && tags.length < 4) tags.push({ label: lbl });
    }
    return tags;
  }, [business.payment_methods, business.has_delivery]);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-border bg-card shadow-[var(--shadow-card)] transition-all duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--line-2)]">
      {/* Cover superior estilo Yelp limpio (+20px alto) */}
      <div className="relative h-[120px] w-full overflow-hidden bg-soft-2 sm:h-[132px]">
        <Link
          to={`/comercio/${business.slug}`}
          className="block h-full w-full"
          aria-label={`Ver vitrina de ${business.name}`}
        >
          {realPhotos.length > 0 ? (
            <img
              src={realPhotos[0]}
              alt={business.name}
              width={400}
              height={128}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-soft via-soft to-blue-tint">
              <span className="font-display text-4xl font-extrabold text-brand-strong/70 select-none">
                {bizInitial}
              </span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/16 via-transparent to-black/14" />
        </Link>

        <div className="absolute top-2 right-2.5 bottom-2 z-10 flex flex-col justify-between">
          <button
            type="button"
            onClick={handleToggleFavorite}
            aria-label={isFavorite ? 'Quitar comercio de favoritos' : 'Guardar en favoritos'}
            aria-pressed={isFavorite}
            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/95 shadow-[0_3px_10px_rgba(0,0,0,0.12)] transition-transform active:scale-95 dark:bg-card/95 ${
              isFavorite ? 'text-accent-flash' : 'text-ink-2 hover:text-accent-flash'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-accent-flash' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => void handleToggleLike()}
            aria-label={`Me gusta ${business.name}`}
            aria-pressed={isLiked}
            title="Me gusta"
            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/95 shadow-[0_3px_10px_rgba(0,0,0,0.12)] transition-transform active:scale-95 dark:bg-card/95 ${
              isLiked ? 'text-primary' : 'text-ink-2 hover:text-primary'
            }`}
          >
            <ThumbsUp className={`h-3.5 w-3.5 ${isLiked ? 'fill-primary' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              const shareUrl = `${window.location.origin}/comercio/${business.slug}`;
              if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                void navigator.share({ title: business.name, url: shareUrl }).catch(() => {});
              } else {
                void navigator.clipboard?.writeText(shareUrl).catch(() => {});
              }
            }}
            aria-label={`Compartir ${business.name}`}
            title={`Compartir ${business.name}`}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/95 text-ink-2 shadow-[0_3px_10px_rgba(0,0,0,0.12)] transition-colors hover:text-primary active:scale-95 dark:bg-card/95"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Cuerpo limpio compacto */}
      <div className="flex flex-1 flex-col p-3">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/comercio/${business.slug}`}
            className="font-display line-clamp-1 text-[17px] leading-[1.08] font-bold tracking-[-0.022em] text-foreground hover:text-primary sm:text-[18px]"
          >
            {business.name}
          </Link>
          {showTypeBadge && <span className="enc-chip-type-biz shrink-0">NEGOCIO</span>}
        </div>

        <p className="mt-0.5 line-clamp-1 text-[11px] font-semibold text-muted-foreground">
          {getCategoryShortLabel(business.category)}
          {business.tagline ? ` · ${business.tagline}` : ` · ${getSectorShortLabel(business.sector)}`}
        </p>

        {/* Estrellas + calificación + reseñas */}
        <button
          type="button"
          onClick={() =>
            openReviewModal({
              businessId: business.id,
              businessName: business.name,
            })
          }
          aria-label={`Calificar a ${business.name}`}
          className="mt-1.5 inline-flex w-fit cursor-pointer items-center gap-1.5 text-[11px] font-extrabold text-ink-2 hover:text-primary"
        >
          <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                className={`h-3.5 w-3.5 ${
                  i <= filledStars
                    ? 'fill-warning text-warning'
                    : 'fill-[#E4E7EC] text-[#E4E7EC] dark:fill-muted dark:text-muted'
                }`}
              />
            ))}
          </span>
          <span>{ratingSummary.has_ratings ? ratingSummary.score.toFixed(1) : 'Nuevo'}</span>
          {ratingSummary.total_reviews > 0 && (
            <span className="font-semibold text-muted-foreground">
              ({ratingSummary.total_reviews}{' '}
              {ratingSummary.total_reviews === 1 ? 'reseña' : 'reseñas'})
            </span>
          )}
        </button>

        {/* Estado horario + distancia */}
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-ink-2">
          {hasConfiguredSchedule && (
            <span className={openNow ? 'enc-open font-extrabold' : 'inline-flex items-center gap-1 text-muted-foreground'}>
              <i
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  openNow ? 'bg-success' : 'bg-muted-2'
                }`}
              />
              {openNow ? 'Abierto ahora' : 'Cerrado'}
            </span>
          )}
          {distanceLabel && (
            <>
              {hasConfiguredSchedule && <span className="text-muted-foreground">·</span>}
              <span className="text-muted-foreground">{distanceLabel}</span>
            </>
          )}
        </div>

        {/* Dirección */}
        <div className="mt-1 flex items-start gap-1.5 text-[11px] leading-snug font-semibold text-muted-foreground">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-strong" />
          <span className="line-clamp-1">
            {cleanAddress} · {getSectorShortLabel(business.sector)}
          </span>
        </div>

        {/* Tags útiles de pago y servicio */}
        {displayTags.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1">
            {displayTags.map((tag) =>
              tag.isCashea ? (
                <span
                  key={tag.label}
                  title="Acepta Cashea"
                  aria-label="Acepta Cashea"
                  className="inline-flex h-5.5 items-center justify-center rounded-[7px] border border-[#F0DD8A] bg-[#FFE600] px-1"
                >
                  <CasheaIcon className="h-4 w-4" />
                </span>
              ) : (
                <span
                  key={tag.label}
                  className="inline-flex h-5.5 items-center rounded-[7px] border border-border bg-card px-2 text-[10px] font-bold text-ink-2"
                >
                  {tag.label}
                </span>
              ),
            )}
          </div>
        )}

        {/* Franja de oferta activa (o espacio reservado para igualar altura entre fichas) */}
        {activeOffersCount > 0 ? (
          <Link
            to={`/comercio/${business.slug}?tab=ofertas`}
            className="mt-2 flex h-[34px] items-center gap-2 rounded-[10px] border border-brand-border bg-brand-soft px-2 transition-opacity hover:opacity-90"
          >
            <span className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-[6px] bg-card text-brand-strong">
              <Ticket className="h-3 w-3" />
            </span>
            <span className="min-w-0 flex-1 truncate text-[10.5px] font-extrabold text-brand-strong">
              {activeOffersCount}{' '}
              {activeOffersCount === 1 ? 'oferta activa en este local' : 'ofertas activas en este local'}
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-brand-strong" />
          </Link>
        ) : (
          <div className="mt-2 h-[34px]" aria-hidden="true" />
        )}

        {/* Acciones: Preguntar (WhatsApp verde) + Ver vitrina (blanco borde 1px) */}
        <div className="mt-auto flex gap-2 pt-2.5">
          <button
            type="button"
            onClick={() => openChat({ businessId: business.id })}
            aria-label={`Chat directo con ${business.name}`}
            className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] bg-success px-3 text-[11.5px] font-extrabold text-white shadow-[0_5px_12px_rgba(11,122,86,0.18)] transition-colors hover:bg-success-hover"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Preguntar
          </button>
          <Link
            to={`/comercio/${business.slug}`}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-[var(--line-2)] bg-card px-3 text-[11.5px] font-extrabold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <Store className="h-3.5 w-3.5" />
            Ver vitrina
          </Link>
        </div>
      </div>
    </article>
  );
}
