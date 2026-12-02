// Fecha y hora: 2026-12-01 18:01:30-04:00
import { ENCATIA_SALES_WHATSAPP } from './constants';
import { getDefaultMessageTemplate, renderProgrammedMessage } from './message-templates';
import { getCaracasNow } from './time-caracas';
import type {
  Business,
  BusinessPublicVisibility,
  BusinessReview,
  GlobalRatingSummary,
  VisitorDeviceMetadata,
} from './types';

export const DEVICE_ID_STORAGE_KEY = 'encatia_device_id_v1';

export const DEFAULT_PUBLIC_VISIBILITY: BusinessPublicVisibility = {
  show_likes: true,
  show_reviews: true,
  show_socials: true,
  show_registration_date: true,
};

let memoryDeviceId: string | null = null;

/**
 * Generador determinístico/persistente de ID único de dispositivo (`dev_...`).
 * Siempre garantiza un identificador válido en navegador, SSR o pruebas.
 */
export function generateUniqueDeviceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `dev_${crypto.randomUUID()}`;
  }
  const ts = Date.now().toString(36);
  const randA = Math.random().toString(36).slice(2, 10);
  const randB = Math.random().toString(36).slice(2, 10);
  return `dev_${ts}_${randA}${randB}`;
}

export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined' || !window.localStorage) {
    if (!memoryDeviceId) {
      memoryDeviceId = generateUniqueDeviceId();
    }
    return memoryDeviceId;
  }

  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.startsWith('dev_') && existing.length >= 10) {
      memoryDeviceId = existing;
      return existing;
    }
    const created = generateUniqueDeviceId();
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    memoryDeviceId = created;
    return created;
  } catch {
    if (!memoryDeviceId) {
      memoryDeviceId = generateUniqueDeviceId();
    }
    return memoryDeviceId;
  }
}

/**
 * Captura la mayor información estándar permitida del dispositivo/navegador
 * sin solicitar permisos intrusivos (sin cámara, micrófono ni GPS forzado).
 */
export function collectPermittedDeviceMetadata(customDeviceId?: string): VisitorDeviceMetadata {
  const device_id = customDeviceId || getOrCreateDeviceId();
  const captured_at = getCaracasNow().isoCaracas;

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      device_id,
      user_agent: 'server-or-test',
      platform: 'unknown',
      language: 'es-VE',
      timezone: 'America/Caracas',
      screen_resolution: '0x0',
      viewport: '0x0',
      touch_points: 0,
      captured_at,
    };
  }

  const nav = navigator as Navigator & {
    userAgentData?: { platform?: string };
    connection?: { effectiveType?: string };
  };

  const platform =
    nav.userAgentData?.platform ||
    nav.platform ||
    'web';

  const timezone =
    (typeof Intl !== 'undefined' &&
      Intl.DateTimeFormat().resolvedOptions().timeZone) ||
    'America/Caracas';

  const screen_resolution =
    typeof window.screen !== 'undefined'
      ? `${window.screen.width}x${window.screen.height}`
      : '0x0';

  const viewport = `${window.innerWidth || 0}x${window.innerHeight || 0}`;

  const prefersDark =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  return {
    device_id,
    user_agent: (nav.userAgent || 'unknown').slice(0, 260),
    platform: String(platform).slice(0, 64),
    language: nav.language || 'es-VE',
    timezone,
    screen_resolution,
    viewport,
    touch_points: nav.maxTouchPoints ?? 0,
    color_scheme: prefersDark ? 'dark' : 'light',
    connection_type: nav.connection?.effectiveType || undefined,
    referrer:
      typeof document !== 'undefined' && document.referrer
        ? document.referrer.slice(0, 200)
        : undefined,
    captured_at,
  };
}

/**
 * Calculador Global de Puntuación (1.0 a 5.0) estilo Google Business con suavizado Bayesiano.
 * - Si no existen reseñas en plataforma ni calificación base previa: devuelve score 0.0 (has_ratings: false).
 * - Si tiene calificación base previa (ej. negocio importado): combina ponderadamente la base previa con las reseñas reales.
 * - Si solo tiene reseñas en plataforma: aplica suavizado Bayesiano suave (C = 1, M = 4.2) acotado a [1.0, 5.0]
 *   para evitar que una sola opinión extrema distorsione artificialmente el promedio.
 */
export function calculateGlobalBusinessScore(
  reviews: Pick<BusinessReview, 'rating'>[],
  baselineRating?: number,
  baselineReviewsCount?: number,
): GlobalRatingSummary {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  let platformSum = 0;
  for (const rev of reviews) {
    const clamped = Math.max(1, Math.min(5, Math.round(rev.rating))) as 1 | 2 | 3 | 4 | 5;
    distribution[clamped] += 1;
    platformSum += clamped;
  }

  const platformCount = reviews.length;
  const validBaselineCount =
    baselineReviewsCount && baselineReviewsCount > 0 && baselineRating && baselineRating >= 1
      ? Math.round(baselineReviewsCount)
      : 0;
  const validBaselineRating =
    validBaselineCount > 0 && baselineRating
      ? Math.max(1, Math.min(5, baselineRating))
      : 0;

  // Si hay base previa, distribuir proporcionalmente en las barras para coherencia visual
  if (validBaselineCount > 0) {
    const roundedStar = Math.max(1, Math.min(5, Math.round(validBaselineRating))) as 1 | 2 | 3 | 4 | 5;
    const secondaryStar = (roundedStar === 5 ? 4 : roundedStar + 1) as 1 | 2 | 3 | 4 | 5;
    const primaryShare = Math.round(validBaselineCount * 0.75);
    const secondaryShare = Math.max(0, validBaselineCount - primaryShare);
    distribution[roundedStar] += primaryShare;
    distribution[secondaryStar] += secondaryShare;
  }

  const totalReviews = platformCount + validBaselineCount;

  if (totalReviews === 0) {
    return {
      score: 0,
      total_reviews: 0,
      has_ratings: false,
      distribution,
    };
  }

  let rawScore: number;
  if (validBaselineCount > 0) {
    // Promedio Bayesiano usando la reputación previa como prior ponderado real
    rawScore =
      (validBaselineCount * validBaselineRating + platformSum) /
      (validBaselineCount + platformCount);
  } else {
    // Suavizado Bayesiano ligero (prior C=1, media M=4.2) estilo directorio comercial
    const priorWeight = 1;
    const priorMean = 4.2;
    rawScore = (priorWeight * priorMean + platformSum) / (priorWeight + platformCount);
  }

  const clampedScore = Math.max(1, Math.min(5, Number(rawScore.toFixed(1))));

  return {
    score: clampedScore,
    total_reviews: totalReviews,
    has_ratings: true,
    distribution,
  };
}

/**
 * Formatea cantidad de seguidores anteponiendo siempre el signo "+" (ej. 18400 -> "+18.400").
 */
export function formatFollowersWithPlus(count?: number | null): string | null {
  if (count === undefined || count === null || Number.isNaN(count) || count <= 0) {
    return null;
  }
  const formatted = Math.round(count).toLocaleString('es-VE');
  return `+${formatted}`;
}

/**
 * Genera el enlace de WhatsApp directo al soporte oficial del sitio web para reclamar un comercio.
 */
export function buildClaimBusinessWhatsAppUrl(
  business: Pick<Business, 'name' | 'slug' | 'sector'>,
  zoneLabel = 'enCatia',
): string {
  const pageUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/comercio/${business.slug}`
      : `https://esmasbarato.com/comercio/${business.slug}`;

  return renderProgrammedMessage({
    template: getDefaultMessageTemplate('claim_business_to_support'),
    recipientOverride: ENCATIA_SALES_WHATSAPP,
    variables: {
      nombre_zona: zoneLabel,
      dominio_hub: 'esmasbarato.com',
      nombre_comercio: business.name,
      url_vitrina: pageUrl,
    },
  }).targetUrl;
}

/**
 * Genera enlace directo a soporte general en el footer.
 */
export function buildSupportWhatsAppUrl(zoneLabel = 'esmasbarato.com'): string {
  return renderProgrammedMessage({
    template: getDefaultMessageTemplate('footer_general_support_whatsapp'),
    recipientOverride: ENCATIA_SALES_WHATSAPP,
    variables: {
      nombre_zona: zoneLabel,
      dominio_hub: 'esmasbarato.com',
    },
  }).targetUrl;
}
