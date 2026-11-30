import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Flame, MessageCircle, Ticket } from 'lucide-react';
import { getSectorShortLabel } from '@/domain/constants';
import { formatRemainingTimeCaracas } from '@/domain/time-caracas';
import type { RankedOffer } from '@/domain/types';
import { useRecordMetricMutation } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface OfferCardProps {
  offer: RankedOffer;
}

export function OfferCard({ offer }: OfferCardProps) {
  const openChat = useAppStore((s) => s.openChat);
  const recordMetric = useRecordMetricMutation();
  const [copied, setCopied] = useState(false);

  const handleOpenOfferChat = () => {
    recordMetric.mutate({
      businessId: offer.business_id,
      eventType: 'offer_view',
      offerId: offer.id,
    });
    openChat({ businessId: offer.business_id, offerId: offer.id });
  };

  const handleCopyCoupon = async () => {
    recordMetric.mutate({
      businessId: offer.business_id,
      eventType: 'offer_view',
      offerId: offer.id,
    });
    try {
      await navigator.clipboard.writeText(offer.coupon_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article className="urban-card group flex flex-col overflow-hidden rounded-2xl transition-transform hover:-translate-y-0.5">
      {/* Imagen + Sello Rojo Agresivo Inclinado */}
      <div className="relative h-40 w-full overflow-hidden border-b-2 border-border bg-muted">
        <Link to={`/comercio/${offer.business.slug}`} className="block h-full w-full">
          <img
            src={offer.image_url}
            alt={offer.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {/* Sello Flash de Alto Contraste (#D90429) */}
        <div className="absolute top-3 right-3 z-10">
          <Badge variant="flash">{offer.badge_label}</Badge>
        </div>

        {/* Etiqueta Boost / VIP en esquina superior izquierda */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          {offer.has_active_boost && (
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-asphalt px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-primary uppercase">
              <Flame className="h-3 w-3" />
              Destacada
            </span>
          )}
          {offer.business.plan === 'vip' && <Badge variant="vip">VIP</Badge>}
        </div>

        {offer.price_label && (
          <div className="absolute bottom-2.5 left-2.5 rounded-lg border-2 border-border bg-card/95 px-2.5 py-0.5 font-display text-base font-extrabold text-primary">
            {offer.price_label}
          </div>
        )}
      </div>

      {/* Cuerpo */}
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div>
          <Link
            to={`/comercio/${offer.business.slug}`}
            className="line-clamp-1 text-base font-extrabold text-foreground hover:text-primary"
          >
            {offer.business.name}
          </Link>
          <p className="mt-0.5 text-xs font-bold text-primary">
            {getSectorShortLabel(offer.business.sector)} · {offer.title}
          </p>
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
            {offer.description}
          </p>
        </div>

        {/* Código verificable ENCATIA-XXXX */}
        <div className="mt-auto flex items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-muted/70 px-2.5 py-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-foreground">
            <Ticket className="h-3.5 w-3.5 text-accent-flash" />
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
                Sacar código
              </>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <Button
            variant={offer.has_active_boost ? 'success' : 'primary'}
            size="sm"
            className="flex-1"
            onClick={handleOpenOfferChat}
          >
            <MessageCircle className="h-4 w-4" />
            Chat directo
          </Button>
          <span className="text-[10px] font-bold text-muted-foreground whitespace-nowrap">
            {formatRemainingTimeCaracas(offer.expires_at)}
          </span>
        </div>
      </div>
    </article>
  );
}
