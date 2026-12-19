// Fecha y hora: 2026-12-19 05:46:57-04:00 (America/Caracas)
import type { Business } from './types';

export const DEFAULT_HIDDEN_LOCATION_TERMS: string[] = [
  'casa',
  'callejon',
  'vivienda',
  'sociedad de vivienda',
  'complejo de vivienda',
  'residencia',
  'residencias',
  'apartamento',
  'apto',
  'quinta',
  'consejo comunal',
  'vereda',
  'escalera',
  'pasaje residencial',
  'sin nombre',
];

function normalizeText(raw: string): string {
  return (raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Devuelve true si el negocio tiene al menos 7 dígitos telefónicos válidos. */
export function businessHasValidPhone(
  biz: Pick<Business, 'whatsapp_phone'>,
): boolean {
  const digits = (biz.whatsapp_phone ?? '').replace(/\D/g, '');
  return digits.length >= 7;
}

/**
 * Busca coincidencia con límites de palabra para evitar falsos positivos
 * (ej. "casa" no coincide con "casalta", "cashea" ni "casado").
 */
export function matchesHiddenTerm(haystack: string, rawTerm: string): boolean {
  const term = normalizeText(rawTerm);
  if (term.length < 2) return false;
  const re = new RegExp(`(?:^|\\s)${escapeRegex(term)}(?:$|\\s)`);
  return re.test(haystack);
}

export interface LocationHygieneResult {
  isNoPhone: boolean;
  matchedTerms: string[];
  isProtected: boolean;
  isHidden: boolean;
  reasons: string[];
  suggestedHide: boolean;
  severity: 'none' | 'low' | 'medium' | 'high';
}

/**
 * Evalúa si una ubicación comercial parece una vivienda, callejón, ficha sin contacto
 * o coincide con características definidas por el administrador para ocultar.
 */
export function evaluateLocationHygiene(
  biz: Business,
  customTerms: string[] = DEFAULT_HIDDEN_LOCATION_TERMS,
): LocationHygieneResult {
  const isNoPhone = !businessHasValidPhone(biz);
  const isProtected = Boolean(biz.is_verified || biz.plan === 'vip');
  const isHidden = biz.status === 'paused';

  const haystack = normalizeText(
    [
      biz.name,
      biz.tagline,
      biz.description,
      biz.category,
      biz.landmark_reference,
      ...(biz.tags ?? []),
      ...(biz.metadata?.attributes?.extra_features ?? []),
    ].join(' '),
  );

  const matchedTerms: string[] = [];
  for (const term of customTerms) {
    const clean = term.trim();
    if (!clean) continue;
    if (matchesHiddenTerm(haystack, clean)) {
      if (!matchedTerms.some((m) => normalizeText(m) === normalizeText(clean))) {
        matchedTerms.push(clean);
      }
    }
  }

  const reasons: string[] = [];
  if (isNoPhone) {
    reasons.push('Sin teléfono');
  }
  for (const term of matchedTerms.slice(0, 3)) {
    reasons.push(`Coincide: "${term}"`);
  }

  const nameNorm = normalizeText(biz.name);
  const isGenericName =
    nameNorm.length <= 2 ||
    nameNorm === 'casa' ||
    nameNorm === 'callejon' ||
    nameNorm === 'edificio' ||
    nameNorm === 'residencia' ||
    nameNorm === 'sin nombre';
  if (isGenericName && !reasons.some((r) => r.includes('genérico'))) {
    reasons.push('Nombre genérico');
  }

  const suggestedHide =
    !isProtected &&
    !isHidden &&
    (matchedTerms.length > 0 || isGenericName || isNoPhone);

  let severity: LocationHygieneResult['severity'] = 'none';
  if (!isProtected) {
    if ((matchedTerms.length > 0 || isGenericName) && isNoPhone) {
      severity = 'high';
    } else if (matchedTerms.length > 0 || isGenericName) {
      severity = 'medium';
    } else if (isNoPhone) {
      severity = 'low';
    }
  }

  return {
    isNoPhone,
    matchedTerms,
    isProtected,
    isHidden,
    reasons,
    suggestedHide,
    severity,
  };
}

/** Determina si una ubicación debe ocultarse en la vista pública según las reglas activas. */
export function shouldHideLocationPublicly(
  biz: Business,
  options: {
    hideNoPhonePublic: boolean;
    hideLowConfidencePublic: boolean;
    hiddenLocationTerms: string[];
  },
): boolean {
  if (biz.status === 'paused') return true;
  if (biz.is_verified || biz.plan === 'vip') return false;
  if (!options.hideNoPhonePublic && !options.hideLowConfidencePublic) return false;

  const evalRes = evaluateLocationHygiene(biz, options.hiddenLocationTerms);
  if (options.hideNoPhonePublic && evalRes.isNoPhone) return true;
  if (options.hideLowConfidencePublic && evalRes.matchedTerms.length > 0) return true;
  return false;
}
