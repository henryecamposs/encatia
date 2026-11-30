import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  MapPin,
  MessageCircle,
  Truck,
} from 'lucide-react';
import {
  getCategoryShortLabel,
  getPaymentLabel,
  getSectorShortLabel,
} from '@/domain/constants';
import { isBusinessOpenNow } from '@/domain/time-caracas';
import type { Business } from '@/domain/types';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface BusinessCardProps {
  business: Business;
}

export function BusinessCard({ business }: BusinessCardProps) {
  const openChat = useAppStore((s) => s.openChat);
  const openNow = isBusinessOpenNow(business.schedule);

  return (
    <article className="urban-card flex flex-col overflow-hidden rounded-2xl transition-transform hover:-translate-y-0.5">
      <div className="relative h-40 w-full overflow-hidden border-b-2 border-border bg-muted">
        <Link to={`/comercio/${business.slug}`} className="block h-full w-full">
          <img
            src={business.cover_image_url}
            alt={business.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </Link>

        {/* Estado Abierto / Cerrado (Hora Caracas UTC-4) */}
        <div className="absolute bottom-2.5 left-2.5">
          <Badge variant={openNow ? 'open' : 'closed'}>
            <span
              className={`h-2 w-2 rounded-full ${
                openNow ? 'bg-success' : 'bg-muted-foreground'
              }`}
            />
            {openNow ? 'Abierto' : 'Cerrado'}
          </Badge>
        </div>

        {/* Plan VIP + Verificado en persona */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          {business.plan === 'vip' && <Badge variant="vip">VIP</Badge>}
          {business.is_verified && (
            <span
              title="Verificado en persona por enCatia"
              className="inline-flex items-center gap-1 rounded-md border border-border bg-card/95 px-2 py-0.5 text-[10px] font-extrabold text-foreground"
            >
              <BadgeCheck className="h-3.5 w-3.5 text-success" />
              Verificado
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-primary uppercase">
            <span>{getCategoryShortLabel(business.category)}</span>
            <span className="text-muted-foreground">
              {getSectorShortLabel(business.sector)}
            </span>
          </div>

          <Link
            to={`/comercio/${business.slug}`}
            className="mt-0.5 block line-clamp-1 text-base font-extrabold text-foreground hover:text-primary"
          >
            {business.name}
          </Link>

          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
            {business.tagline}
          </p>

          <p className="mt-1.5 flex items-start gap-1 text-xs font-medium text-foreground/90">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-flash" />
            <span className="line-clamp-2">{business.landmark_reference}</span>
          </p>
        </div>

        {/* Métodos de pago venezolanos + Delivery */}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
          {business.payment_methods.slice(0, 3).map((pm) => (
            <Badge key={pm} variant="payment">
              {getPaymentLabel(pm)}
            </Badge>
          ))}
          {business.has_delivery && (
            <Badge variant="verified">
              <Truck className="h-3 w-3" />
              Delivery
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button
            variant="success"
            size="sm"
            className="flex-1"
            onClick={() => openChat({ businessId: business.id })}
          >
            <MessageCircle className="h-4 w-4" />
            Chat directo
          </Button>
          <Link to={`/comercio/${business.slug}`}>
            <Button variant="outline" size="sm">
              Ver vitrina
            </Button>
          </Link>
        </div>
      </div>
    </article>
  );
}
