// Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas)
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Heart,
  MessageCircle,
  Star,
  ThumbsUp,
  Truck,
} from 'lucide-react';
import { getCategoryShortLabel, getSectorShortLabel } from '@/domain/constants';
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
import { CardShareButton } from './CardShareButton';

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

  const handleToggleLike = async () => {
    try {
      const res = await toggleLikeMutation.mutateAsync({
        businessId: business.id,
        deviceId: visitorIdentity.deviceId,
      });
      setLikedBusinessState(business.id, res.liked);
      if (res.liked) {
        if (!favoriteBusinessIds.includes(business.id)) {
          toggleFavoriteBusiness(business.id);
        }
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

  const likesCount = business.likes_count ?? 0;
  const realPhotos = useMemo(
    () => collectBusinessImageUrls(business).filter((u) => !isGenericCategoryFallbackUrl(u)),
    [business],
  );
  const acceptsCashea = business.payment_methods.includes('cashea');
  const bizInitial = business.name.trim().slice(0, 1).toUpperCase() || 'C';
  const cleanTagline = business.tagline || stripSystemGeoCodes(business.landmark_reference) || getSectorShortLabel(business.sector);

  return (
    <article className="hard-card group flex flex-col gap-2 p-2.5 transition-transform duration-150 sm:p-3 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5">
      <div className="flex items-start gap-2.5">
        <Link
          to={`/comercio/${business.slug}`}
          className="relative flex h-[60px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] border-[1.5px] border-border bg-[#f5efe1]"
          aria-label={`Ver vitrina de ${business.name}`}
        >
          {realPhotos.length > 0 ? (
            <img
              src={realPhotos[0]}
              alt={business.name}
              width={60}
              height={60}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105"
            />
          ) : (
            <span className="font-display text-[32px] leading-none font-black text-[#655a2e] select-none">
              {bizInitial}
            </span>
          )}
          {business.plan === 'vip' && (
            <span className="absolute bottom-1 left-1 rounded-[4px] bg-warning px-1 py-[1px] text-[7.5px] leading-tight font-black text-[#121417] uppercase">
              VIP
            </span>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <Link
                to={`/comercio/${business.slug}`}
                className="line-clamp-1 text-xl leading-tight font-extrabold text-foreground hover:text-primary"
              >
                {business.name}
              </Link>
              <p className="enc-biz-line mt-0.5">
                {getCategoryShortLabel(business.category)}
                {cleanTagline ? ` · ${cleanTagline}` : ''}
              </p>
            </div>
            {ratingSummary.has_ratings && (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[13px] font-extrabold text-foreground tabular-nums">
                {ratingSummary.score.toFixed(1)}
                <Star className="h-3.5 w-3.5 fill-foreground text-foreground" />
              </span>
            )}
          </div>

          <div className="mt-2 flex items-center justify-between gap-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[10px] font-bold text-muted-foreground">
              {showTypeBadge && <span className="enc-chip-type-biz">NEGOCIO</span>}
              {activeOffersCount > 0 && (
                <Link
                  to={`/comercio/${business.slug}?tab=ofertas`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-[7px] border border-primary bg-primary px-2 py-0.5 text-[10.5px] font-black whitespace-nowrap text-primary-foreground shadow-[1px_1px_0_var(--border)] transition-transform hover:scale-105"
                  title={`Ver ${activeOffersCount} ${activeOffersCount === 1 ? 'oferta activa' : 'ofertas activas'} de ${business.name}`}
                >
                  <span>🔥</span>
                  <span>
                    {activeOffersCount} {activeOffersCount === 1 ? 'oferta' : 'ofertas'}
                  </span>
                </Link>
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
              {acceptsCashea && <span className="enc-cashea">Cashea</span>}
              {business.has_delivery && !acceptsCashea && (
                <span className="inline-flex items-center gap-0.5 rounded-[5px] bg-green-tint px-1.5 py-0.5 text-[9.5px] font-extrabold text-success">
                  <Truck className="h-2.5 w-2.5" />
                  Delivery
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => openChat({ businessId: business.id })}
                aria-label={`Chat directo con ${business.name}`}
                title="Chat directo"
                className="enc-chat-btn h-[34px] w-[34px]"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={2.2} />
              </button>
              <Link
                to={`/comercio/${business.slug}`}
                className="enc-cta h-[34px] px-3 text-[11.5px]"
              >
                Ver vitrina
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Pie con sector + distancia a la izquierda, Verificado y acciones a la derecha */}
      <div className="flex items-center justify-between gap-2 border-t border-border-subtle/50 pt-1.5">
        <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-bold">
          <span className="truncate text-muted-foreground">
            {getSectorShortLabel(business.sector)}
          </span>
          {distanceLabel && (
            <span className="inline-flex shrink-0 items-center rounded-full bg-orange-tint px-2 py-0.5 text-[10.5px] font-extrabold whitespace-nowrap text-primary">
              {distanceLabel}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {business.is_verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-green-tint px-2 py-0.5 text-[10.5px] font-extrabold whitespace-nowrap text-success">
              <BadgeCheck className="h-3 w-3 shrink-0" />
              Confirmado
            </span>
          )}

          <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <CardShareButton
            business={business}
            sourceContext="business_card_share"
          />
          <button
            type="button"
            onClick={() =>
              openReviewModal({
                businessId: business.id,
                businessName: business.name,
              })
            }
            aria-label={`Calificar a ${business.name}`}
            className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-extrabold text-foreground"
          >
            <Star className="h-3.5 w-3.5 fill-warning text-warning" />
            <span>{ratingSummary.has_ratings ? ratingSummary.score.toFixed(1) : '—'}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleFavorite}
            aria-label="Guardar en favoritos"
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
      </div>
    </article>
  );
}
