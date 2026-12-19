// Fecha y hora: 2026-12-19 08:40:00-04:00 (America/Caracas)
import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Megaphone, Star, Tag } from 'lucide-react';
import { useRecordPublicidadEventMutation } from '@/data/queries';
import { resolvePublicidadBusiness, resolvePublicidadTargetSlug } from '@/data/seed-ads';
import { getCategoryShortLabel, getSectorShortLabel } from '@/domain/constants';
import { stripSystemGeoCodes } from '@/domain/geo-scanner';
import { isBusinessOpenNow } from '@/domain/time-caracas';
import type { Business, PublicidadAd, PublicidadColSpan } from '@/domain/types';

interface InlineAdBannerProps {
  ad: PublicidadAd;
  businesses: Business[];
  colSpan?: PublicidadColSpan;
  className?: string;
}

export function InlineAdBanner({ ad, businesses, colSpan, className }: InlineAdBannerProps) {
  const { mutate: recordAdEvent } = useRecordPublicidadEventMutation();
  const impressedRef = useRef<string | null>(null);

  const effectiveSpan: PublicidadColSpan = colSpan ?? ad.col_span ?? 4;

  useEffect(() => {
    if (impressedRef.current !== ad.id) {
      impressedRef.current = ad.id;
      recordAdEvent({ adId: ad.id, event: 'impression' });
    }
  }, [ad.id, recordAdEvent]);

  const matchedBiz = useMemo(
    () => resolvePublicidadBusiness(ad, businesses),
    [ad, businesses],
  );
  const targetSlug = useMemo(
    () => matchedBiz?.slug ?? resolvePublicidadTargetSlug(ad, businesses),
    [matchedBiz, ad, businesses],
  );

  const cleanAddress = matchedBiz?.landmark_reference
    ? stripSystemGeoCodes(matchedBiz.landmark_reference)
    : '';
  const sectorLabel = matchedBiz ? getSectorShortLabel(matchedBiz.sector) : '';
  const categoryLabel = matchedBiz
    ? getCategoryShortLabel(matchedBiz.category)
    : ad.target_category
      ? getCategoryShortLabel(ad.target_category)
      : '';
  const tags = (matchedBiz?.tags ?? []).slice(0, effectiveSpan === 4 ? 4 : 2);
  const acceptsCashea = matchedBiz?.payment_methods.includes('cashea') ?? false;
  const openNow = matchedBiz?.schedule ? isBusinessOpenNow(matchedBiz.schedule) : null;
  const rating = matchedBiz?.baseline_rating;

  // Diseño de 1 columna (compacto dentro de la grilla de 4 columnas)
  if (effectiveSpan === 1) {
    return (
      <Link
        to={`/comercio/${targetSlug}`}
        onClick={() => recordAdEvent({ adId: ad.id, event: 'click' })}
        className="group relative flex flex-col justify-between overflow-hidden rounded-xl border-2 border-primary/70 bg-card shadow-[2px_2px_0_var(--border)] transition-transform hover:-translate-y-0.5"
        aria-label={`Publicidad de ${ad.business_name}: ${ad.title}`}
      >
        <div className="relative h-20 w-full overflow-hidden bg-[#121417]">
          <img
            src={ad.mobile_banner_url || '/ads/inline-ad-seed.jpg'}
            alt={ad.title}
            loading="lazy"
            className="h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121417]/85 via-transparent to-transparent" />
          <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-primary px-1.5 py-0.5 text-[8.5px] font-black text-primary-foreground uppercase">
            <Megaphone className="h-2.5 w-2.5" />
            Patrocinado
          </span>
          <p className="enc-display absolute right-2 bottom-1.5 left-2 truncate text-[16px] leading-none font-black text-white drop-shadow">
            {ad.business_name}
          </p>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-1.5 p-2">
          <div className="space-y-0.5">
            <p className="line-clamp-1 text-[11.5px] font-extrabold text-foreground">{ad.title}</p>
            {(cleanAddress || sectorLabel) && (
              <p className="line-clamp-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                <MapPin className="h-2.5 w-2.5 shrink-0 text-primary" />
                <span className="truncate">{cleanAddress || sectorLabel}</span>
              </p>
            )}
          </div>
          <div className="flex items-center justify-between gap-1 border-t border-border-subtle/50 pt-1">
            {categoryLabel && (
              <span className="truncate text-[9.5px] font-bold text-primary uppercase">
                {categoryLabel}
              </span>
            )}
            <span className="ml-auto inline-flex items-center gap-1 rounded-md bg-primary px-2 py-0.5 text-[10px] font-black text-primary-foreground">
              {ad.cta_label || 'Ver'}
              <ArrowRight className="h-2.5 w-2.5" />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  // Diseño elegante para 2 o 4 columnas:
  // Imagen lateral + Nombre de empresa grande arriba + Info/dirección + Footer con tags y CTA
  const spanClass =
    className ?? (effectiveSpan === 2 ? 'col-span-full sm:col-span-2' : 'col-span-full');

  return (
    <Link
      to={`/comercio/${targetSlug}`}
      onClick={() => recordAdEvent({ adId: ad.id, event: 'click' })}
      className={`${spanClass} group flex flex-col overflow-hidden rounded-2xl border-2 border-border bg-card shadow-[3px_3px_0_var(--border)] transition-transform hover:-translate-y-0.5 sm:flex-row sm:items-stretch`}
      aria-label={`Publicidad de ${ad.business_name}: ${ad.title}`}
    >
      {/* Arte visual izquierdo */}
      <div
        className={`relative h-32 w-full shrink-0 overflow-hidden bg-[#121417] sm:h-auto ${
          effectiveSpan === 2 ? 'sm:w-40 md:w-44' : 'sm:w-56 md:w-64'
        }`}
      >
        <img
          src={ad.mobile_banner_url || '/ads/inline-ad-seed.jpg'}
          alt={ad.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:hidden"
        />
        <img
          src={ad.web_banner_url || '/ads/inline-ad-seed.jpg'}
          alt={ad.title}
          loading="lazy"
          className="hidden h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:block"
        />
        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-md border border-border bg-primary px-2 py-0.5 text-[9px] font-black text-primary-foreground uppercase shadow-sm">
          <Megaphone className="h-2.5 w-2.5" />
          Publicidad
        </span>
      </div>

      {/* Contenido: en 4 columnas se divide en 2 columnas equilibradas (Empresa+badges | Dirección+info+CTA); en 2 columnas se apila limpio */}
      {effectiveSpan === 4 ? (
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 p-3.5 sm:px-5 sm:py-3.5 md:grid-cols-2 md:items-center md:gap-5">
          {/* Columna 1: Empresa, badges, oferta y tags */}
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h4 className="enc-display truncate text-[22px] leading-none font-black text-foreground sm:text-[26px]">
                  {ad.business_name}
                </h4>
                {ad.badge_label && (
                  <span className="shrink-0 rounded-md border border-border-subtle bg-amber-tint px-2 py-0.5 text-[9.5px] font-black text-foreground uppercase">
                    {ad.badge_label}
                  </span>
                )}
              </div>
              {typeof rating === 'number' && rating > 0 && (
                <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-extrabold text-foreground">
                  <Star className="h-3.5 w-3.5 fill-warning text-warning" />
                  {rating.toFixed(1)}
                </span>
              )}
            </div>

            <p className="line-clamp-1 text-sm font-extrabold text-primary">{ad.title}</p>
            {ad.subtitle && (
              <p className="line-clamp-1 text-[11.5px] font-medium text-muted-foreground">
                {ad.subtitle}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-1 pt-0.5">
              {categoryLabel && (
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-[9.5px] font-bold text-foreground">
                  {categoryLabel}
                </span>
              )}
              {openNow !== null && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                    openNow ? 'bg-green-tint text-success' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {openNow ? '● Abierto' : '● Cerrado'}
                </span>
              )}
              {acceptsCashea && <span className="enc-cashea">Cashea</span>}
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-0.5 rounded-md border border-border-subtle bg-background px-1.5 py-0.5 text-[9.5px] font-semibold text-muted-foreground"
                >
                  <Tag className="h-2.5 w-2.5 text-primary" />
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Columna 2: Dirección, puntos de referencia, info adicional y CTA */}
          <div className="flex min-w-0 flex-col justify-between gap-2.5 border-t border-border-subtle/60 pt-2.5 md:border-t-0 md:border-l md:pt-0 md:pl-5">
            <div className="space-y-1">
              {(cleanAddress || sectorLabel) && (
                <p className="flex items-start gap-1.5 text-xs font-semibold text-foreground/85">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="line-clamp-2">
                    {cleanAddress
                      ? `${cleanAddress}${sectorLabel ? ` · ${sectorLabel}` : ''}`
                      : sectorLabel}
                  </span>
                </p>
              )}
              {matchedBiz?.has_delivery && (
                <p className="text-[11px] font-bold text-success">
                  ✓ Servicio de delivery disponible
                </p>
              )}
            </div>

            <div className="flex items-center justify-end">
              <span className="enc-cta h-8 shrink-0 px-3.5 text-[11.5px]">
                <span>{ad.cta_label || 'Ver comercio'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3 sm:px-4 sm:py-3">
          {/* Cabecera: Nombre grande del comercio + badge + calificación */}
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h4 className="enc-display truncate text-[19px] leading-none font-black text-foreground sm:text-[21px]">
                  {ad.business_name}
                </h4>
                {ad.badge_label && (
                  <span className="shrink-0 rounded-md border border-border-subtle bg-amber-tint px-2 py-0.5 text-[9.5px] font-black text-foreground uppercase">
                    {ad.badge_label}
                  </span>
                )}
              </div>
              {typeof rating === 'number' && rating > 0 && (
                <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-extrabold text-foreground">
                  <Star className="h-3.5 w-3.5 fill-warning text-warning" />
                  {rating.toFixed(1)}
                </span>
              )}
            </div>

            <p className="line-clamp-1 text-sm font-extrabold text-primary">{ad.title}</p>
            {ad.subtitle && (
              <p className="line-clamp-1 text-[11.5px] font-medium text-muted-foreground">
                {ad.subtitle}
              </p>
            )}
            {(cleanAddress || sectorLabel) && (
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground/80">
                <MapPin className="h-3 w-3 shrink-0 text-primary" />
                <span className="truncate">
                  {cleanAddress
                    ? `${cleanAddress}${sectorLabel ? ` · ${sectorLabel}` : ''}`
                    : sectorLabel}
                </span>
              </p>
            )}
          </div>

          {/* Footer: Tags + estado a la izquierda, CTA a la derecha */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle/60 pt-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1">
              {categoryLabel && (
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-[9.5px] font-bold text-foreground">
                  {categoryLabel}
                </span>
              )}
              {openNow !== null && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                    openNow ? 'bg-green-tint text-success' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {openNow ? '● Abierto' : '● Cerrado'}
                </span>
              )}
              {acceptsCashea && <span className="enc-cashea">Cashea</span>}
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-0.5 rounded-md border border-border-subtle bg-background px-1.5 py-0.5 text-[9.5px] font-semibold text-muted-foreground"
                >
                  <Tag className="h-2.5 w-2.5 text-primary" />
                  {t}
                </span>
              ))}
            </div>

            <span className="enc-cta h-8 shrink-0 px-3 text-[11px]">
              <span>{ad.cta_label || 'Ver comercio'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      )}
    </Link>
  );
}
