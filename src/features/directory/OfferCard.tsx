import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Eye,
  Flame,
  Heart,
  MessageCircle,
  Star,
  ThumbsUp,
  Ticket,
} from 'lucide-react';
import { getSectorShortLabel } from '@/domain/constants';
import {
  calculateGlobalBusinessScore,
  collectPermittedDeviceMetadata,
} from '@/domain/reputation';
import {
  formatPublishedAgeCaracas,
  formatRemainingTimeCaracas,
} from '@/domain/time-caracas';
import type { RankedOffer } from '@/domain/types';
import {
  useBusinessReviews,
  useCaptureLeadMutation,
  useRecordMetricMutation,
  useToggleBusinessLikeMutation,
} from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CardShareButton } from './CardShareButton';

interface OfferCardProps {
  offer: RankedOffer;
}

export function OfferCard({ offer }: OfferCardProps) {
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
        // Al dar me gusta, se agrega automáticamente a Mi Lista de Favoritos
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

  return (
    <article className="urban-card group flex flex-col overflow-hidden rounded-2xl transition-transform hover:-translate-y-0.5">
      {/* Imagen compacta + Sello Rojo */}
      <div className="relative h-36 w-full overflow-hidden border-b-2 border-border bg-muted">
        <Link to={`/comercio/${offer.business.slug}`} className="block h-full w-full">
          <img
            src={offer.image_url}
            alt={offer.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        <div className="absolute top-2.5 right-2.5 z-10">
          <Badge variant="flash">{offer.badge_label}</Badge>
        </div>

        <div className="absolute top-2.5 left-2.5 flex items-center gap-1">
          {offer.has_active_boost && (
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-asphalt px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-primary uppercase">
              <Flame className="h-2.5 w-2.5" />
              Destacada
            </span>
          )}
          {offer.business.plan === 'vip' && <Badge variant="vip">VIP</Badge>}
        </div>

        {offer.price_label && (
          <div className="absolute bottom-2 left-2 rounded-lg border-2 border-border bg-card/95 px-2 py-0.5 font-display text-sm font-extrabold text-primary">
            {offer.price_label}
          </div>
        )}

        {/* Días restantes para la publicación en la esquina inferior derecha de la imagen (img5) */}
        <div className="absolute right-2 bottom-2 rounded-md border border-border bg-asphalt/90 px-2 py-0.5 text-[10px] font-extrabold text-asphalt-foreground">
          {formatRemainingTimeCaracas(offer.expires_at)}
        </div>
      </div>

      {/* Cuerpo compacto */}
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div>
          <Link
            to={`/comercio/${offer.business.slug}`}
            className="line-clamp-1 text-sm font-extrabold text-foreground hover:text-primary"
          >
            {offer.business.name}
          </Link>
          <p className="mt-0.5 line-clamp-1 text-[11px] font-bold text-primary">
            {getSectorShortLabel(offer.business.sector)} · {offer.title}
          </p>
          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
            {offer.description}
          </p>
        </div>

        {/* Caja de Código con "Descubrir código" */}
        <div className="mt-auto flex items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-muted/70 px-2.5 py-1.5">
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

        {/* Fila Superior: Dos botones (Chat directo + Ver vitrina centrado) */}
        <div className="flex items-center gap-2 pt-0.5">
          <Button
            variant={offer.has_active_boost ? 'success' : 'primary'}
            size="sm"
            className="h-8 flex-1 justify-center px-2 text-[11px]"
            onClick={handleOpenOfferChat}
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            Chat directo
          </Button>
          <Link to={`/comercio/${offer.business.slug}`} className="flex-1">
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-full justify-center px-2 text-[11px]"
            >
              Ver vitrina
            </Button>
          </Link>
        </div>

        {/* Fila Inferior: Badge Nuevo (sin días) o fecha de publicación a la izquierda | Iconos sin bordes a la derecha */}
        <div className="flex items-center justify-between gap-2 border-t border-border-subtle/50 pt-1.5">
          <div className="flex min-w-0 items-center gap-1.5 text-[10px]">
            {ageInfo.isNew ? (
              <Badge variant="flash" className="px-1.5 py-0 text-[9px]">
                Nuevo
              </Badge>
            ) : (
              <span className="truncate font-semibold text-muted-foreground">
                {ageInfo.label}
              </span>
            )}
          </div>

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
              title="Ver o asignar estrellas y opinión"
              aria-label={`Calificar a ${offer.business.name}`}
              className="inline-flex cursor-pointer items-center gap-1 bg-transparent p-0.5 text-[11px] font-extrabold text-foreground transition-transform hover:scale-105"
            >
              <Star className="h-3.5 w-3.5 fill-warning text-warning" />
              <span>{ratingSummary.has_ratings ? ratingSummary.score.toFixed(1) : '—'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFavorite}
              title={isFavorite ? 'Quitar de Mi Lista de Favoritos' : 'Guardar en Mi Lista de Favoritos'}
              aria-label="Guardar oferta en favoritos"
              className={`inline-flex cursor-pointer items-center justify-center bg-transparent p-0.5 transition-transform hover:scale-110 ${
                isFavorite ? 'text-accent-flash' : 'text-muted-foreground hover:text-accent-flash'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-accent-flash' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => void handleToggleLike()}
              title="Me gusta este comercio (se agrega a tus favoritos)"
              aria-label="Dar me gusta"
              className={`inline-flex cursor-pointer items-center gap-1 bg-transparent p-0.5 text-[11px] font-bold transition-transform hover:scale-105 ${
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
