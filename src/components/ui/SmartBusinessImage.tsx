// Fecha y hora: 2026-12-08 14:01:30-04:00
import { useEffect, useMemo, useState } from 'react';
import { BUSINESS_CATEGORIES, DEFAULT_BUSINESS_COVER_1X1 } from '@/domain/constants';
import type { Business, RawBusiness } from '@/domain/types';

const GENERIC_FALLBACK_BASES = [
  ...BUSINESS_CATEGORIES.map((c) => c.fallbackImage.split('?')[0]!),
  'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3',
  'https://images.unsplash.com/photo-1585747860715-2ba37e788b70',
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5',
  'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b',
  'https://images.unsplash.com/photo-1581092160607-ee22621dd758',
  'https://images.unsplash.com/photo-1504148455328-c376907d081c',
  'https://images.unsplash.com/photo-1576602976047-174e57a47881',
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8',
  'https://images.unsplash.com/photo-155674',
];

export function isGenericCategoryFallbackUrl(url?: string | null): boolean {
  const clean = (url ?? '').trim();
  if (!clean) return false;
  return GENERIC_FALLBACK_BASES.some((base) => clean.startsWith(base));
}

function normalizeImageUrl(raw?: string | null): string {
  const clean = (raw ?? '').trim();
  if (!clean) return '';
  if (clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('/')) {
    return clean;
  }
  return '';
}

export function expandGoogleImageCandidates(url: string): string[] {
  const clean = normalizeImageUrl(url);
  if (!clean) return [];
  const candidates = [clean];
  if (/googleusercontent\.com/i.test(clean)) {
    const w800 = clean.replace(/=(?:w\d+-h\d+(?:-[a-z-]+)?|s\d+(?:-[a-z-]+)?)$/i, '=w800-h600-no');
    const kNo = clean.replace(/=(?:w\d+-h\d+(?:-[a-z-]+)?|s\d+(?:-[a-z-]+)?)$/i, '=w600-h450-k-no');
    const s640 = clean.replace(/=(?:w\d+-h\d+(?:-[a-z-]+)?|s\d+(?:-[a-z-]+)?)$/i, '=s640');
    if (w800 !== clean) candidates.push(w800);
    if (kNo !== clean) candidates.push(kNo);
    if (s640 !== clean) candidates.push(s640);
  }
  return Array.from(new Set(candidates));
}

export function collectBusinessImageUrls(
  business: Partial<
    Pick<Business, 'cover_image_url' | 'gallery_urls' | 'metadata' | 'google_reviews'>
  >,
): string[] {
  const realUrls: string[] = [];
  const fallbackUrls: string[] = [];

  const pushUrl = (raw?: string | null) => {
    const clean = normalizeImageUrl(raw);
    if (!clean) return;
    if (isGenericCategoryFallbackUrl(clean)) {
      if (!fallbackUrls.includes(clean)) fallbackUrls.push(clean);
    } else if (!realUrls.includes(clean)) {
      realUrls.push(clean);
    }
  };

  pushUrl(business.cover_image_url);
  for (const g of business.gallery_urls ?? []) pushUrl(g);
  pushUrl(business.metadata?.media?.cover_url);
  for (const p of business.metadata?.media?.photos ?? []) {
    pushUrl(p.high_res_url || p.url);
    pushUrl(p.url);
  }
  pushUrl(business.metadata?.location?.street_view_url);
  pushUrl(business.metadata?.media?.street_view_url);
  for (const rev of business.google_reviews ?? []) {
    for (const img of rev.images ?? []) pushUrl(img);
  }

  return realUrls.length > 0 ? realUrls : [DEFAULT_BUSINESS_COVER_1X1];
}

export function collectRawBusinessImageUrls(
  raw: Partial<Pick<RawBusiness, 'photos_urls' | 'raw_payload' | 'google_reviews'>>,
): string[] {
  const urls: string[] = [];
  const pushUrl = (candidate?: string | null) => {
    const clean = normalizeImageUrl(candidate);
    if (clean && !urls.includes(clean)) urls.push(clean);
  };

  for (const p of raw.photos_urls ?? []) pushUrl(p);

  const payload =
    raw.raw_payload && typeof raw.raw_payload === 'object'
      ? (raw.raw_payload as Record<string, unknown>)
      : {};
  const media =
    payload.media && typeof payload.media === 'object'
      ? (payload.media as {
          cover_url?: string;
          street_view_url?: string;
          photos?: Array<{ url?: string; high_res_url?: string }>;
        })
      : undefined;

  pushUrl(media?.cover_url);
  for (const p of media?.photos ?? []) {
    pushUrl(p.high_res_url || p.url);
    pushUrl(p.url);
  }
  pushUrl(typeof payload.street_view_url === 'string' ? payload.street_view_url : media?.street_view_url);

  for (const rev of raw.google_reviews ?? []) {
    for (const img of rev.images ?? []) pushUrl(img);
  }

  return urls;
}

interface SmartBusinessImageProps {
  urls: string[];
  alt: string;
  fallbackLogoUrl?: string;
  className?: string;
  fallbackClassName?: string;
  loading?: 'lazy' | 'eager';
  showFallbackLogo?: boolean;
}

export function SmartBusinessImage({
  urls,
  alt,
  fallbackLogoUrl,
  className = 'h-full w-full object-cover',
  fallbackClassName = 'max-h-16 w-auto max-w-[85%] object-contain select-none opacity-85',
  loading = 'lazy',
  showFallbackLogo = true,
}: SmartBusinessImageProps) {
  const candidates = useMemo(() => {
    const expanded: string[] = [];
    for (const u of urls) {
      for (const variant of expandGoogleImageCandidates(u)) {
        if (!expanded.includes(variant)) expanded.push(variant);
      }
    }
    return expanded;
  }, [urls]);

  const candidatesKey = candidates.join('|');
  const [attemptIndex, setAttemptIndex] = useState(0);

  useEffect(() => {
    setAttemptIndex(0);
  }, [candidatesKey]);

  const currentSrc = candidates[attemptIndex];

  if (!currentSrc) {
    if (!showFallbackLogo) return null;
    return (
      <img
        src={fallbackLogoUrl || DEFAULT_BUSINESS_COVER_1X1}
        alt={alt}
        className={fallbackLogoUrl ? fallbackClassName : className}
      />
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setAttemptIndex((prev) => prev + 1)}
      className={className}
    />
  );
}
