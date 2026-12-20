// Fecha y hora: 2026-12-19 08:35:00-04:00 (America/Caracas)
import type { ReactNode } from 'react';
import type { PortalSectionBanner } from '@/domain/types';

interface SectionHeaderBannerProps {
  banner: PortalSectionBanner;
  titleOverride?: ReactNode;
  subtitleOverride?: ReactNode;
  headingId?: string;
  rightSlot?: ReactNode;
}

/**
 * Normaliza títulos de banners escritos en MAYÚSCULAS o en Formato Título
 * (p. ej. "OFERTAS CALIENTES HOY" / "Ofertas Calientes Hoy" → "Ofertas calientes hoy").
 */
export function sentenceCaseBannerText(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  const words = trimmed.split(/\s+/).filter((w) => /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(w));
  if (words.length === 0) return trimmed;
  const isAllCaps = !/[a-záéíóúüñ]/.test(trimmed);
  const isTitleCase = words.every((w) => /^[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]*[A-ZÁÉÍÓÚÜÑ]/.test(w));
  if (!isAllCaps && !isTitleCase) return trimmed;
  const lower = trimmed.toLocaleLowerCase('es-VE');
  const firstLetter = lower.search(/[a-záéíóúüñ]/);
  if (firstLetter < 0) return lower;
  return (
    lower.slice(0, firstLetter) +
    lower.charAt(firstLetter).toLocaleUpperCase('es-VE') +
    lower.slice(firstLetter + 1)
  );
}

export function SectionHeaderBanner({
  banner,
  titleOverride,
  subtitleOverride,
  headingId,
  rightSlot,
}: SectionHeaderBannerProps) {
  const rawTitle = titleOverride ?? banner.title;
  const displayTitle =
    typeof rawTitle === 'string' ? sentenceCaseBannerText(rawTitle) : rawTitle;
  const displayBadge =
    banner.badge_text ? sentenceCaseBannerText(banner.badge_text) : banner.badge_text;

  if (!banner.is_active) {
    return (
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 id={headingId} className="enc-display text-[25px] font-extrabold text-foreground sm:text-3xl">
            {displayTitle}
          </h2>
          {(subtitleOverride || banner.subtitle) && (
            <p className="mt-0.5 text-xs font-medium text-muted-foreground sm:text-sm">
              {subtitleOverride ?? banner.subtitle}
            </p>
          )}
        </div>
        {rightSlot}
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-[20px] border border-border bg-card px-4 py-3.5 shadow-[var(--shadow-card)] sm:px-5 sm:py-4">
      {banner.bg_image_url && (
        <img
          src={banner.bg_image_url}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.07]"
          loading="lazy"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-primary"
      />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {displayBadge && (
              <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[10px] font-extrabold tracking-[0.02em] text-primary">
                {displayBadge}
              </span>
            )}
            <h2
              id={headingId}
              className="enc-display text-[22px] leading-tight text-foreground sm:text-[28px]"
            >
              {displayTitle}
            </h2>
          </div>
          {(subtitleOverride || banner.subtitle) && (
            <p className="text-[11.5px] font-medium text-muted-foreground sm:text-[13px]">
              {subtitleOverride ?? banner.subtitle}
            </p>
          )}
        </div>

        {rightSlot && <div className="relative z-10 shrink-0">{rightSlot}</div>}
      </div>
    </div>
  );
}
