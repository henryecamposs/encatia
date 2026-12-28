// Fecha y hora: 2026-12-19 08:12:00-04:00 (America/Caracas)
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Megaphone } from 'lucide-react';
import { useRecordPublicidadEventMutation } from '@/data/queries';
import { resolvePublicidadTargetSlug } from '@/data/seed-ads';
import type { Business, PublicidadAd } from '@/domain/types';
import { sentenceCaseBannerText } from './SectionHeaderBanner';

interface AdHeroCarouselProps {
  ads: PublicidadAd[];
  businesses: Business[];
  zoneId?: string;
}

export function AdHeroCarousel({ ads, businesses, zoneId }: AdHeroCarouselProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const { mutate: recordAdEvent } = useRecordPublicidadEventMutation();
  const impressedIdsRef = useRef<Set<string>>(new Set());

  const safeIndex = ads.length > 0 ? index % ads.length : 0;
  const currentAd = ads[safeIndex] ?? null;
  const durationSec = currentAd
    ? Math.min(60, Math.max(2, currentAd.display_duration_sec || 6))
    : 6;
  const [_remainingSec, setRemainingSec] = useState<number>(durationSec);

  useEffect(() => {
    setRemainingSec(durationSec);
  }, [currentAd?.id, durationSec, safeIndex]);

  useEffect(() => {
    if (!currentAd) return;
    if (!impressedIdsRef.current.has(currentAd.id)) {
      impressedIdsRef.current.add(currentAd.id);
      recordAdEvent({
        adId: currentAd.id,
        event: 'impression',
        meta: { zoneId: zoneId ?? 'all', section: 'hero_banner' },
      });
    }
    const mountedAt = Date.now();
    return () => {
      const elapsedSec = Math.round((Date.now() - mountedAt) / 1000);
      if (elapsedSec >= 1) {
        recordAdEvent({
          adId: currentAd.id,
          event: 'view_time',
          meta: {
            zoneId: zoneId ?? 'all',
            section: 'hero_banner',
            viewSeconds: Math.min(elapsedSec, durationSec),
          },
        });
      }
    };
  }, [currentAd, durationSec, zoneId, recordAdEvent]);

  useEffect(() => {
    if (ads.length <= 1 || paused || !currentAd) return;
    const interval = window.setInterval(() => {
      setRemainingSec((prevSec) => {
        if (prevSec <= 1) {
          setIndex((prev) => (prev + 1) % ads.length);
          return durationSec;
        }
        return prevSec - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [ads.length, currentAd, paused, durationSec]);

  const targetSlug = useMemo(
    () => (currentAd ? resolvePublicidadTargetSlug(currentAd, businesses) : ''),
    [currentAd, businesses],
  );

  if (!currentAd) return null;

  return (
    <section
      aria-label="Publicidad destacada de comercios"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative left-1/2 -mt-3 w-screen -translate-x-1/2 overflow-hidden bg-[#111827] sm:-mt-6"
    >
      <Link
        to={`/comercio/${targetSlug}`}
        onClick={() =>
          recordAdEvent({
            adId: currentAd.id,
            event: 'click',
            meta: { zoneId: zoneId ?? 'all', section: 'hero_banner' },
          })
        }
        className="group relative block h-[240px] w-full overflow-hidden focus:outline-none sm:h-[310px] lg:h-[360px]"
      >
        {/* Slides con transición cross-fade + zoom suave */}
        {ads.map((ad, idx) => {
          const isCurrent = idx === safeIndex;
          return (
            <div
              key={ad.id}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 transition-all duration-700 ease-out ${
                isCurrent ? 'z-10 scale-100 opacity-100' : 'z-0 scale-105 opacity-0'
              }`}
            >
              <img
                src={ad.mobile_banner_url || '/ads/hero-mobile-seed.jpg'}
                alt={ad.title}
                className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.02] sm:hidden"
                loading={idx === 0 ? 'eager' : 'lazy'}
              />
              <img
                src={ad.web_banner_url || '/ads/hero-web-seed.jpg'}
                alt={ad.title}
                className="hidden h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.02] sm:block"
                loading={idx === 0 ? 'eager' : 'lazy'}
              />
            </div>
          );
        })}

        {/* Scrim sutil arriba y abajo para dejar el centro del arte publicitario 100% visible */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-28 bg-gradient-to-b from-[#0b0d10]/80 via-[#0b0d10]/35 to-transparent sm:h-32"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-28 bg-gradient-to-t from-[#0b0d10]/92 via-[#0b0d10]/60 to-transparent sm:h-32"
        />

        {/* Contenido superpuesto: Fila superior con nombre de empresa grande + Fila inferior compacta */}
        <div className="relative z-30 mx-auto flex h-full max-w-7xl flex-col justify-between px-3.5 py-3 sm:px-6 sm:py-5">
          {/* Fila superior: Nombre de la empresa en fuente alta y llamativa */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-extrabold tracking-[0.02em] text-primary-foreground shadow-[0_4px_10px_rgba(201,52,14,0.25)]">
                <Megaphone className="h-3 w-3" />
                {sentenceCaseBannerText(currentAd.badge_label || 'Patrocinado')}
              </span>
              <h2 className="enc-display truncate text-[24px] leading-none font-extrabold tracking-tight text-white drop-shadow-[0_3px_12px_rgba(0,0,0,0.8)] sm:text-[36px] lg:text-[42px]">
                {currentAd.business_name}
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="hidden rounded-full border border-white/25 bg-black/35 px-2.5 py-0.5 text-[10px] font-bold text-white/90 backdrop-blur-sm sm:inline-flex">
                Publicidad · {safeIndex + 1}/{ads.length}
              </span>
            </div>
          </div>

          {/* Fila inferior: Texto compacto en una fila bien distribuido + CTA */}
          <div className="flex items-center justify-between gap-3 rounded-[16px] border border-white/15 bg-black/45 px-3 py-2 backdrop-blur-md sm:px-4 sm:py-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-2 text-white">
              <span className="truncate text-[12.5px] font-extrabold tracking-[-0.01em] sm:text-[14.5px]">
                {currentAd.title}
              </span>
              {currentAd.subtitle && (
                <span className="hidden truncate text-[12px] font-medium text-white/80 md:inline">
                  · {currentAd.subtitle}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {ads.length > 1 && (
                <div className="hidden items-center gap-1 sm:flex">
                  {ads.slice(0, 8).map((ad, idx) => (
                    <span
                      key={ad.id}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === safeIndex ? 'w-4 bg-primary' : 'w-1.5 bg-white/45'
                      }`}
                    />
                  ))}
                </div>
              )}

              <span className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1.5 text-[11px] font-extrabold text-foreground shadow-[var(--shadow-card)] transition-transform group-hover:scale-105 sm:px-3.5 sm:py-1.5 sm:text-xs">
                <span>{currentAd.cta_label || 'Ver comercio'}</span>
                <ArrowRight className="h-3.5 w-3.5 text-primary" />
              </span>
            </div>
          </div>
        </div>
      </Link>

      {/* Controles laterales flotantes */}
      {ads.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setIndex((prev) => (prev - 1 + ads.length) % ads.length);
            }}
            aria-label="Publicidad anterior"
            className="absolute top-1/2 left-2.5 z-40 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/40 text-white backdrop-blur-md transition hover:bg-black/70 sm:flex"
          >
            <ChevronLeft className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setIndex((prev) => (prev + 1) % ads.length);
            }}
            aria-label="Siguiente publicidad"
            className="absolute top-1/2 right-2.5 z-40 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/40 text-white backdrop-blur-md transition hover:bg-black/70 sm:flex"
          >
            <ChevronRight className="h-4.5 w-4.5" />
          </button>
        </>
      )}

      {/* Barra de progreso animada del slide */}
      {ads.length > 1 && !paused && (
        <div
          key={`progress-${currentAd.id}-${safeIndex}`}
          className="absolute inset-x-0 bottom-0 z-40 h-[3px] origin-left bg-primary"
          style={{
            animation: `shrinkProgress ${durationSec}s linear forwards`,
          }}
        />
      )}
    </section>
  );
}
