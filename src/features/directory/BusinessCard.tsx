import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Heart,
  MapPin,
  MessageCircle,
  Star,
  ThumbsUp,
  Truck,
} from 'lucide-react';
import {
  getCategoryShortLabel,
  getPaymentLabel,
  getSectorShortLabel,
} from '@/domain/constants';
import { stripSystemGeoCodes } from '@/domain/geo-scanner';
import { slugifySeoTag } from '@/domain/seo';
import {
  calculateGlobalBusinessScore,
  collectPermittedDeviceMetadata,
} from '@/domain/reputation';
import { formatPublishedAgeCaracas, isBusinessOpenNow } from '@/domain/time-caracas';
import type { Business } from '@/domain/types';
import {
  useBusinessReviews,
  useCaptureLeadMutation,
  useToggleBusinessLikeMutation,
  useZones,
} from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { LocalNetworkLogo } from '@/components/brand/LocalNetworkLogo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  collectBusinessImageUrls,
  SmartBusinessImage,
} from '@/components/ui/SmartBusinessImage';
import { CardShareButton } from './CardShareButton';

interface BusinessCardProps {
  business: Business;
}

export function BusinessCard({ business }: BusinessCardProps) {
  const openChat = useAppStore((s) => s.openChat);
  const openReviewModal = useAppStore((s) => s.openReviewModal);
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const favoriteBusinessIds = useAppStore((s) => s.favoriteBusinessIds);
  const toggleFavoriteBusiness = useAppStore((s) => s.toggleFavoriteBusiness);
  const likedBusinessIds = useAppStore((s) => s.likedBusinessIds);
  const setLikedBusinessState = useAppStore((s) => s.setLikedBusinessState);

  const { data: allReviews = [] } = useBusinessReviews();
  const { data: zones = [] } = useZones();
  const bizZone = zones.find((z) => z.id === (business.zone_id ?? 'zone-catia'));
  const captureLead = useCaptureLeadMutation();
  const toggleLikeMutation = useToggleBusinessLikeMutation();

  const openNow = isBusinessOpenNow(business.schedule);
  const isFavorite = favoriteBusinessIds.includes(business.id);
  const isLiked = likedBusinessIds.includes(business.id);
  const ageInfo = useMemo(
    () => formatPublishedAgeCaracas(business.created_at),
    [business.created_at],
  );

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
        // Al dar me gusta, se agrega automáticamente a Mi Lista de Favoritos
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
  const imageUrls = useMemo(() => collectBusinessImageUrls(business), [business]);

  return (
    <article className="urban-card flex flex-col overflow-hidden rounded-2xl transition-transform hover:-translate-y-0.5">
      <div className="relative flex h-36 w-full items-center justify-center overflow-hidden border-b-2 border-border bg-muted">
        <Link to={`/comercio/${business.slug}`} className="flex h-full w-full items-center justify-center">
          <SmartBusinessImage
            urls={imageUrls}
            alt={business.name}
            fallbackLogoUrl="/brand/encatia-light.svg"
            className="h-full w-full object-cover"
            fallbackClassName="max-h-20 w-auto max-w-[75%] object-contain opacity-85"
          />
        </Link>

        {/* Estado Abierto / Cerrado (Hora Caracas UTC-4) */}
        <div className="absolute bottom-2 left-2">
          <Badge variant={openNow ? 'open' : 'closed'}>
            <span
              className={`h-2 w-2 rounded-full ${openNow ? 'bg-success' : 'bg-muted-foreground'
                }`}
            />
            {openNow ? 'Abierto' : 'Cerrado'}
          </Badge>
        </div>

        {/* Logo de Zona en esquina inferior derecha (transparente) */}
        <div className="pointer-events-none absolute right-2 bottom-1">
          <LocalNetworkLogo
            locality={bizZone?.slug ?? 'catia'}
            zoneName={bizZone?.short_name}
            variant="compact"
            forceTheme="dark"
            className={`${business.is_verified ? 'h-20' : 'h-12'} w-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]`}
          />
        </div>

        {/* Plan VIP + Verificado en persona */}
        <div className="absolute top-2 right-2 flex items-center gap-1">
          {business.plan === 'vip' && <Badge variant="vip">VIP</Badge>}
          {business.is_verified && (
            <span
              title="Verificado en persona"
              className="inline-flex items-center gap-1 rounded-md border border-border bg-card/95 px-1.5 py-0.5 text-[10px] font-extrabold text-foreground"
            >
              <BadgeCheck className="h-3 w-3 text-success" />
              Verificado
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-primary uppercase">
            <Link
              to={`/categoria/${business.category}`}
              className="truncate hover:underline"
            >
              {getCategoryShortLabel(business.category)}
            </Link>
            <span className="shrink-0 text-muted-foreground">
              {getSectorShortLabel(business.sector)}
            </span>
          </div>

          <Link
            to={`/comercio/${business.slug}`}
            className={`mt-0.5 block line-clamp-1 leading-tight font-extrabold text-foreground hover:text-primary ${
              business.plan === 'vip' ? 'text-2xl' : 'text-xl'
            }`}
          >
            {business.name}
          </Link>

          <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
            {business.tagline}
          </p>

          <p className="mt-1 flex items-start gap-1 text-[11px] font-medium text-foreground/90">
            <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-accent-flash" />
            <span className="line-clamp-2">{stripSystemGeoCodes(business.landmark_reference) || 'Ubicación local'}</span>
          </p>

          {business.tags && business.tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {business.tags.slice(0, 3).map((tag) => {
                const tSlug = slugifySeoTag(tag);
                if (!tSlug) return null;
                return (
                  <Link
                    key={tag}
                    to={`/tag/${tSlug}`}
                    className="rounded-md border border-border-subtle bg-muted/50 px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    #{tag.replace(/^#+/, '')}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Métodos de pago venezolanos + Delivery */}
        <div className="mt-auto flex flex-wrap items-center gap-1 pt-0.5">
          {business.payment_methods.slice(0, 3).map((pm) => (
            <Badge key={pm} variant="payment" className="text-[10px]">
              {getPaymentLabel(pm)}
            </Badge>
          ))}
          {business.has_delivery && (
            <Badge variant="verified" className="text-[10px]">
              <Truck className="h-2.5 w-2.5" />
              Delivery
            </Badge>
          )}
        </div>

        {/* Fila Superior: Los dos botones (Chat directo + Ver vitrina centrado) */}
        <div className="flex items-center gap-2 pt-1">
          <Button
            variant="success"
            size="sm"
            className="h-8 flex-1 justify-center px-2 text-[11px]"
            onClick={() => openChat({ businessId: business.id })}
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            Chat directo
          </Button>
          <Link to={`/comercio/${business.slug}`} className="flex-1">
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-full justify-center px-2 text-[11px]"
            >
              Ver vitrina
            </Button>
          </Link>
        </div>

        {/* Fila Inferior: Badge Nuevo (sin días) o fecha de inscripción a la izquierda + Iconos sin bordes a la derecha */}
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
              title={`Calificar a ${business.name} (${ratingSummary.total_reviews} opiniones)`}
              aria-label={`Calificar a ${business.name}`}
              className="inline-flex cursor-pointer items-center gap-1 bg-transparent p-0.5 text-[11px] font-extrabold text-foreground transition-transform hover:scale-105"
            >
              <Star className="h-3.5 w-3.5 fill-warning text-warning" />
              <span>{ratingSummary.has_ratings ? ratingSummary.score.toFixed(1) : '—'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFavorite}
              title={isFavorite ? 'Quitar de Mi Lista de Favoritos' : 'Guardar en Mi Lista de Favoritos'}
              aria-label="Guardar comercio en favoritos"
              className={`inline-flex cursor-pointer items-center justify-center bg-transparent p-0.5 transition-transform hover:scale-110 ${isFavorite ? 'text-accent-flash' : 'text-muted-foreground hover:text-accent-flash'
                }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-accent-flash' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => void handleToggleLike()}
              title="Me gusta este comercio (se agrega a tus favoritos)"
              aria-label="Dar me gusta al comercio"
              className={`inline-flex cursor-pointer items-center gap-1 bg-transparent p-0.5 text-[11px] font-bold transition-transform hover:scale-105 ${isLiked ? 'text-primary' : 'text-muted-foreground hover:text-primary'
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
