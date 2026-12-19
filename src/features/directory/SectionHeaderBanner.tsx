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

export function SectionHeaderBanner({
  banner,
  titleOverride,
  subtitleOverride,
  headingId,
  rightSlot,
}: SectionHeaderBannerProps) {
  if (!banner.is_active) {
    return (
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 id={headingId} className="enc-display text-[25px] font-black text-foreground sm:text-3xl">
            {titleOverride ?? banner.title}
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
    <div
      className="relative overflow-hidden rounded-2xl border-2 border-border px-4 py-3 shadow-[2px_2px_0_var(--border)] sm:px-5 sm:py-3.5"
      style={{ backgroundColor: banner.bg_color || '#121417' }}
    >
      {banner.bg_image_url && (
        <img
          src={banner.bg_image_url}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          loading="lazy"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/25"
      />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5" style={{ color: banner.text_color || '#ffffff' }}>
          <div className="flex flex-wrap items-center gap-2">
            {banner.badge_text && (
              <span className="rounded-md bg-primary px-2 py-0.5 text-[9.5px] font-black tracking-wider text-primary-foreground uppercase">
                {banner.badge_text}
              </span>
            )}
            <h2
              id={headingId}
              className="enc-display text-[22px] leading-tight font-black tracking-tight sm:text-[28px]"
            >
              {titleOverride ?? banner.title}
            </h2>
          </div>
          {(subtitleOverride || banner.subtitle) && (
            <p className="text-[11.5px] font-medium opacity-90 sm:text-[13px]">
              {subtitleOverride ?? banner.subtitle}
            </p>
          )}
        </div>

        {rightSlot && <div className="relative z-10 shrink-0">{rightSlot}</div>}
      </div>
    </div>
  );
}
