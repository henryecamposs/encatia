// Fecha y hora: 2026-12-27 20:02:30-04:00 (America/Caracas)
import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  MapPin,
  Megaphone,
  Store,
} from 'lucide-react';
import { useRecordPublicidadEventMutation } from '@/data/queries';
import { resolvePublicidadBusiness, resolvePublicidadTargetSlug } from '@/data/seed-ads';
import { getCategoryShortLabel, getSectorShortLabel } from '@/domain/constants';
import { stripSystemGeoCodes } from '@/domain/geo-scanner';
import { isBusinessOpenNow } from '@/domain/time-caracas';
import type {
  Business,
  PublicidadAd,
  PublicidadColSpan,
  PublicidadSectionKey,
} from '@/domain/types';
import { InlineAdBanner } from './InlineAdBanner';

export type AdaptiveAdVariant =
  | 'hero_banner'
  | 'extra_2col'
  | 'verified_card'
  | 'offer_fill_card'
  | 'inline_community';

interface AdaptiveAdCardProps {
  ad: PublicidadAd;
  variant: AdaptiveAdVariant;
  businesses: Business[];
  zoneId?: string;
  zoneShortName?: string;
  section?: PublicidadSectionKey;
  activeOffersCount?: number;
  distanceLabel?: string;
  colSpan?: PublicidadColSpan;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export function AdaptiveAdCard({
  ad,
  variant,
  businesses,
  zoneId,
  zoneShortName = 'Catia',
  section,
  activeOffersCount = 0,
  distanceLabel,
  colSpan,
  onMouseEnter,
  onMouseLeave,
}: AdaptiveAdCardProps) {
  const { mutate: recordAdEvent } = useRecordPublicidadEventMutation();
  const impressedKeyRef = useRef<string | null>(null);
  const resolvedSection: PublicidadSectionKey =
    section ??
    (variant === 'hero_banner'
      ? 'hero_banner'
      : variant === 'verified_card'
        ? 'verified'
        : variant === 'offer_fill_card'
          ? 'offers_fill'
          : variant === 'inline_community'
            ? 'inline_community'
            : 'extra_2col');

  useEffect(() => {
    const key = `${resolvedSection}:${ad.id}`;
    if (impressedKeyRef.current !== key) {
      impressedKeyRef.current = key;
      recordAdEvent({
        adId: ad.id,
        event: 'impression',
        meta: { zoneId: zoneId ?? 'all', section: resolvedSection },
      });
    }
    const mountedAt = Date.now();
    return () => {
      const elapsedSec = Math.round((Date.now() - mountedAt) / 1000);
      if (elapsedSec >= 1) {
        recordAdEvent({
          adId: ad.id,
          event: 'view_time',
          meta: {
            zoneId: zoneId ?? 'all',
            section: resolvedSection,
            viewSeconds: Math.min(elapsedSec, ad.display_duration_sec || 60),
          },
        });
      }
    };
  }, [ad.id, ad.display_duration_sec, resolvedSection, zoneId, recordAdEvent]);

  const matchedBiz = useMemo(
    () => resolvePublicidadBusiness(ad, businesses),
    [ad, businesses],
  );
  const targetSlug = useMemo(
    () => matchedBiz?.slug ?? resolvePublicidadTargetSlug(ad, businesses),
    [matchedBiz, ad, businesses],
  );

  if (variant === 'inline_community') {
    return (
      <InlineAdBanner
        ad={ad}
        businesses={businesses}
        colSpan={colSpan ?? ad.col_span}
      />
    );
  }

  const cleanLandmark = matchedBiz?.landmark_reference
    ? stripSystemGeoCodes(matchedBiz.landmark_reference)
    : '';
  const sectorLabel = matchedBiz ? getSectorShortLabel(matchedBiz.sector) : '';
  const categoryLabel = matchedBiz
    ? getCategoryShortLabel(matchedBiz.category)
    : ad.target_category
      ? getCategoryShortLabel(ad.target_category)
      : '';
  const openNow = matchedBiz?.schedule ? isBusinessOpenNow(matchedBiz.schedule) : null;
  const acceptsCashea = matchedBiz?.payment_methods.includes('cashea') ?? false;
  const bannerImg = ad.web_banner_url || ad.mobile_banner_url || '/ads/hero-web-seed.jpg';
  const mobileImg = ad.mobile_banner_url || ad.web_banner_url || '/ads/hero-mobile-seed.jpg';

  const timerPill = null;
  const progressBar = null;

  // 1. Formato Banner Hero (tarjeta principal derecha del Hero)
  if (variant === 'hero_banner') {
    return (
      <Link
        to={targetSlug ? `/comercio/${targetSlug}` : '/publicar'}
        onClick={() =>
          recordAdEvent({
            adId: ad.id,
            event: 'click',
            meta: { zoneId: zoneId ?? 'all', section: resolvedSection },
          })
        }
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        className="group relative block overflow-hidden rounded-[22px] border border-border bg-card shadow-[0_16px_40px_rgba(16,24,40,0.12)] transition-transform hover:-translate-y-0.5"
      >
        <div className="relative h-[200px] overflow-hidden bg-soft-2">
          <img
            src={mobileImg}
            alt={ad.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:hidden"
          />
          <img
            src={bannerImg}
            alt={ad.title}
            className="hidden h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:block"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25" />
          <div className="absolute top-3.5 right-3.5 left-3.5 flex items-center justify-between gap-2">
            <span className="inline-flex h-[26px] items-center gap-1 rounded-[8px] bg-primary px-2.5 text-[10px] font-extrabold text-primary-foreground shadow-sm">
              <Megaphone className="h-3 w-3" />
              {ad.badge_label || 'PUBLICIDAD'}
            </span>
            {timerPill}
          </div>
          {ad.business_name && (
            <span className="absolute bottom-3 left-3.5 rounded-lg bg-asphalt/80 px-2.5 py-1 text-[11px] font-extrabold text-white backdrop-blur-xs">
              {ad.business_name}
            </span>
          )}
        </div>

        <div className="space-y-2 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-extrabold tracking-[0.04em] text-brand-strong uppercase">
              {ad.business_name}
            </span>
          </div>
          <h2 className="font-display line-clamp-1 text-xl leading-tight font-bold text-foreground sm:text-2xl">
            {ad.title}
          </h2>
          {ad.subtitle && (
            <p className="line-clamp-2 text-xs font-medium text-muted-foreground">
              {ad.subtitle}
            </p>
          )}
          <div className="pt-1">
            <span className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[12px] bg-primary px-4 text-xs font-extrabold text-primary-foreground shadow-[0_6px_14px_rgba(201,52,14,0.22)]">
              {ad.cta_label || 'Ver más'}
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </div>
        {progressBar}
      </Link>
    );
  }

  // 2. Formato Sección Publicidad Extra (2 columnas)
  if (variant === 'extra_2col') {
    return (
      <Link
        to={targetSlug ? `/comercio/${targetSlug}` : '/publicar'}
        onClick={() =>
          recordAdEvent({
            adId: ad.id,
            event: 'click',
            meta: { zoneId: zoneId ?? 'all', section: resolvedSection },
          })
        }
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-border bg-card shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-primary"
      >
        <div className="flex flex-1 flex-col sm:flex-row">
          <div className="relative h-40 w-full shrink-0 overflow-hidden bg-muted sm:h-auto sm:w-44 md:w-52">
            <img
              src={mobileImg}
              alt={ad.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:hidden"
            />
            <img
              src={bannerImg}
              alt={ad.title}
              loading="lazy"
              className="hidden h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:block"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25" />
            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-asphalt/85 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white uppercase backdrop-blur-xs">
              <Megaphone className="h-2.5 w-2.5 text-primary" />
              {ad.badge_label || 'Publicidad'}
            </span>
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
              {matchedBiz?.plan === 'vip' && (
                <span className="rounded-full bg-warning px-2 py-0.5 text-[10px] font-extrabold text-warning-foreground shadow-xs">
                  VIP
                </span>
              )}
              {matchedBiz?.is_verified && (
                <span
                  title="Comercio verificado"
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/95 text-blue shadow-xs"
                >
                  <BadgeCheck className="h-3 w-3" />
                </span>
              )}
            </div>
            {ad.business_name && (
              <span className="absolute right-2.5 bottom-2 left-2.5 truncate rounded-lg bg-asphalt/80 px-2 py-1 text-[11px] font-extrabold text-white backdrop-blur-xs">
                {ad.business_name}
              </span>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  {categoryLabel && (
                    <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-bold text-foreground">
                      {categoryLabel}
                    </span>
                  )}
                  {openNow !== null && (
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                        openNow ? 'bg-green-tint text-success' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {openNow ? '● Abierto' : '● Cerrado'}
                    </span>
                  )}
                  {acceptsCashea && <span className="enc-cashea">Cashea</span>}
                </div>
                {timerPill}
              </div>

              <h3 className="font-display line-clamp-2 text-lg leading-snug font-extrabold text-foreground group-hover:text-primary">
                {ad.title}
              </h3>
              {ad.subtitle && (
                <p className="line-clamp-2 text-xs font-medium text-muted-foreground">
                  {ad.subtitle}
                </p>
              )}
            </div>

            <div className="space-y-2 border-t border-border-subtle pt-2.5">
              {(cleanLandmark || sectorLabel || distanceLabel || activeOffersCount > 0) && (
                <div className="space-y-0.5 text-[11px] text-muted-foreground">
                  {cleanLandmark && (
                    <p className="flex items-center gap-1 truncate font-semibold">
                      <MapPin className="h-3 w-3 shrink-0 text-primary" />
                      <span className="truncate">{cleanLandmark}</span>
                    </p>
                  )}
                  <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-bold">
                    <span>
                      {sectorLabel ? `${sectorLabel} · ` : ''}
                      {zoneShortName}
                    </span>
                    {distanceLabel && <span>· {distanceLabel}</span>}
                    {activeOffersCount > 0 && (
                      <span className="text-primary">
                        · {activeOffersCount} {activeOffersCount === 1 ? 'oferta' : 'ofertas'}
                      </span>
                    )}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-primary">
                  {ad.cta_label || 'Ver más'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </div>
        </div>
        {progressBar}
      </Link>
    );
  }

  // 3. Formato Sección Verificados (BusinessCard-like) o Relleno de Ofertas (OfferCard-like)
  const isVerifiedCard = variant === 'verified_card';

  return (
    <Link
      to={targetSlug ? `/comercio/${targetSlug}` : '/publicar'}
      onClick={() => recordAdEvent({ adId: ad.id, event: 'click' })}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`group flex h-full flex-col overflow-hidden rounded-[20px] border border-border bg-card shadow-[var(--shadow-card)] transition-all hover:border-primary ${
        isVerifiedCard ? '' : 'hidden sm:flex'
      }`}
    >
      <div className="relative h-40 w-full overflow-hidden bg-muted">
        {bannerImg ? (
          <img
            src={bannerImg}
            alt={ad.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-soft via-soft to-amber-tint">
            <Store className="h-8 w-8 text-primary" />
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-asphalt/80 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white uppercase backdrop-blur-xs">
          {ad.badge_label || 'Publicidad'}
        </span>
        <div className="absolute top-3 right-3 flex items-center gap-1">
          {timerPill}
          {matchedBiz?.plan === 'vip' && (
            <span className="rounded-full bg-warning px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-warning-foreground shadow-xs">
              VIP
            </span>
          )}
          {matchedBiz?.is_verified && (
            <span
              title="Comercio verificado"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-blue shadow-xs"
            >
              <BadgeCheck className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
        {ad.business_name && (
          <span className="absolute right-3 bottom-2.5 left-3 truncate rounded-lg bg-asphalt/80 px-2.5 py-1 text-[11px] font-extrabold text-white backdrop-blur-xs">
            {ad.business_name}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display line-clamp-2 text-lg font-extrabold text-foreground group-hover:text-primary">
          {ad.title}
        </h3>
        {ad.subtitle && (
          <p className="mt-1 line-clamp-2 text-xs font-medium text-muted-foreground">
            {ad.subtitle}
          </p>
        )}
        {matchedBiz && (
          <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
            {cleanLandmark && (
              <p className="flex items-center gap-1 truncate font-semibold">
                <MapPin className="h-3 w-3 shrink-0 text-primary" />
                <span className="truncate">{cleanLandmark}</span>
              </p>
            )}
            <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-bold">
              <span>
                {sectorLabel} · {zoneShortName}
              </span>
              {distanceLabel && <span>· {distanceLabel}</span>}
              {activeOffersCount > 0 && (
                <span className="text-primary">
                  · {activeOffersCount} {activeOffersCount === 1 ? 'oferta' : 'ofertas'}
                </span>
              )}
            </p>
          </div>
        )}
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-primary">
            {ad.cta_label || 'Ver más'}
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
          {acceptsCashea && <span className="enc-cashea">Cashea</span>}
        </div>
      </div>
      {progressBar}
    </Link>
  );
}
