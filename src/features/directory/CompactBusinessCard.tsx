// Fecha y hora: 2026-12-19 05:41:01-04:00 (America/Caracas)
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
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
    <article className="flex flex-col justify-between gap-2 rounded-xl border border-border-subtle bg-card/70 p-2 text-muted-foreground transition-colors hover:border-border hover:bg-card">
      {/* Cabecera compacta: avatar + nombre tenue + categoría/sector/distancia */}
      <div className="flex items-start gap-2">
        <Link
          to={`/comercio/${business.slug}`}
          className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-border-subtle bg-muted/70"
          tabIndex={-1}
        >
          {realImageUrls.length > 0 ? (
            <img
              src={realImageUrls[0]}
              alt={business.name}
              width={40}
              height={40}
              loading="lazy"
              className="h-full w-full object-cover opacity-85"
            />
          ) : (
            <span className="font-display text-[20px] leading-none font-bold text-muted-foreground select-none">
              {bizInitial}
            </span>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1.5">
            <Link
              to={`/comercio/${business.slug}`}
              className="line-clamp-1 text-[13px] leading-tight font-semibold text-foreground/80 hover:text-primary"
            >
              {business.name}
            </Link>
            {showTypeBadge ? (
              <span className="enc-chip-type-biz shrink-0">NEGOCIO</span>
            ) : (
              <span className="shrink-0 rounded-[5px] bg-muted px-1.5 py-0.5 text-[8.5px] font-bold text-muted-foreground uppercase">
                Sin confirmar
              </span>
            )}
          </div>

          <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
            <span className="min-w-0 truncate">
              {getCategoryShortLabel(business.category)} · {getSectorShortLabel(business.sector)}
            </span>
            {distanceLabel && (
              <span className="shrink-0 rounded-full bg-muted px-1.5 py-[1px] text-[9.5px] font-semibold whitespace-nowrap text-muted-foreground">
                {distanceLabel}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Footer compacto: verificar y ver ficha (sin teléfono ni punto de referencia) */}
      <div className="flex items-center justify-between gap-2 border-t border-border-subtle/40 pt-1.5">
        <Link
          to={`/publicar?verificar=${encodeURIComponent(business.slug)}`}
          className="text-[10px] font-semibold whitespace-nowrap text-muted-foreground underline-offset-2 hover:text-primary hover:underline"
          title="Verificar titularidad de este comercio"
        >
          Verificar comercio
        </Link>
        <Link
          to={`/comercio/${business.slug}`}
          className="inline-flex h-[26px] shrink-0 items-center rounded-[7px] border border-border-subtle bg-muted/60 px-2.5 text-[10.5px] font-bold text-foreground/80 hover:border-primary hover:text-primary"
        >
          Ver ficha
        </Link>
      </div>
    </article>
  );
}
