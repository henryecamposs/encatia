// Fecha y hora: 2026-12-20 10:18:00-04:00 (America/Caracas)
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import { getCategoryShortLabel, getSectorShortLabel } from '@/domain/constants';
import type { Business } from '@/domain/types';
import {
  collectBusinessImageUrls,
  isGenericCategoryFallbackUrl,
} from '@/components/ui/SmartBusinessImage';

interface CompactBusinessCardProps {
  business: Business;
  zoneLogoUrl?: string;
  distanceLabel?: string;
  showTypeBadge?: boolean;
}

export function CompactBusinessCard({
  business,
  distanceLabel,
  showTypeBadge = false,
}: CompactBusinessCardProps) {
  const realImageUrls = useMemo(
    () => collectBusinessImageUrls(business).filter((url) => !isGenericCategoryFallbackUrl(url)),
    [business],
  );
  const bizInitial = business.name.trim().slice(0, 1).toUpperCase() || 'C';

  return (
    <article className="flex flex-col justify-between gap-2.5 rounded-[16px] border border-border bg-card p-3 shadow-[var(--shadow-soft)] transition-all hover:border-[var(--line-2)] hover:shadow-[var(--shadow-card)]">
      <div className="flex items-start gap-2.5">
        <Link
          to={`/comercio/${business.slug}`}
          className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-soft-2"
          tabIndex={-1}
        >
          {realImageUrls.length > 0 ? (
            <img
              src={realImageUrls[0]}
              alt={business.name}
              width={44}
              height={44}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="font-display text-[19px] leading-none font-extrabold text-muted-foreground select-none">
              {bizInitial}
            </span>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1.5">
            <Link
              to={`/comercio/${business.slug}`}
              className="line-clamp-1 text-[13.5px] leading-tight font-bold text-foreground hover:text-primary"
            >
              {business.name}
            </Link>
            {showTypeBadge ? (
              <span className="enc-chip-type-biz shrink-0">NEGOCIO</span>
            ) : (
              <span className="shrink-0 rounded-full bg-soft-2 px-2 py-0.5 text-[9px] font-bold text-muted-foreground">
                Sin reclamar
              </span>
            )}
          </div>

          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[10.5px] font-semibold text-muted-foreground">
            <span className="inline-flex min-w-0 items-center gap-1 truncate">
              <MapPin className="h-3 w-3 shrink-0 text-muted-2" />
              <span className="truncate">
                {getCategoryShortLabel(business.category)} · {getSectorShortLabel(business.sector)}
              </span>
            </span>
            {distanceLabel && (
              <span className="shrink-0 rounded-full bg-soft px-1.5 py-[1px] text-[9.5px] font-bold whitespace-nowrap text-ink-2">
                {distanceLabel}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-2.5">
        <Link
          to={`/publicar?verificar=${encodeURIComponent(business.slug)}`}
          className="text-[11px] font-extrabold whitespace-nowrap text-brand-strong hover:underline"
          title="Reclamar titularidad de este comercio como dueño"
        >
          Soy el dueño
        </Link>
        <Link
          to={`/comercio/${business.slug}`}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-[10px] border border-border bg-soft px-2.5 text-[11px] font-bold text-foreground transition-colors hover:border-primary hover:bg-brand-soft hover:text-brand-strong"
        >
          Ver ficha
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </article>
  );
}
