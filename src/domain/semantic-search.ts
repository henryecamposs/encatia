// Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas)
import type { Business, BusinessCategory, Offer, RankedOffer, ZoneConfig } from './types';
import { haversineMeters } from './geo-scanner';
import { getCategoryLabel } from './constants';

/** Normaliza texto eliminando diacríticos/tildes, mayúsculas y espacios repetidos. */
export function normalizeSearchText(raw: string): string {
  return (raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9%\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SPANISH_STOPWORDS = new Set([
  'donde',
  'puedo',
  'puede',
  'pagar',
  'pago',
  'ahorrar',
  'ahorrarme',
  'con',
  'sin',
  'del',
  'los',
  'las',
  'una',
  'uno',
  'unos',
  'unas',
  'que',
  'hay',
  'por',
  'para',
  'mas',
  'muy',
  'aqui',
  'cerca',
  'bulevar',
  'catia',
  'quiero',
  'busco',
  'necesito',
  'este',
  'esta',
  'estos',
  'estas',
  'mis',
  'sus',
  'hoy',
  'ahora',
  'ahorita',
]);

/** Palabras modificadoras de intención que no son el producto/rubro principal. */
const INTENT_MODIFIER_WORDS = new Set([
  'cashea',
  'inicial',
  '0%',
  'cuotas',
  'financiamiento',
  'economico',
  'economicos',
  'economica',
  'economicas',
  'barato',
  'baratos',
  'barata',
  'baratas',
  'descuento',
  'descuentos',
  'oferta',
  'ofertas',
  'promo',
  'promocion',
  'abierto',
  'abierta',
  'abiertos',
  'delivery',
  'domicilio',
  'vip',
  'comunitario',
  'comunitarios',
]);

/**
 * Grupos semánticos de proximidad por referencia comercial en Venezuela.
 * Permite que "peluqueria" encuentre "barberia" y "corte de cabello", o que
 * "repara faros del carro" encuentre "talleres" y "electroauto", etc.
 */
const SEMANTIC_PROXIMITY_GROUPS: string[][] = [
  [
    'peluqueria',
    'peluquerias',
    'peluquero',
    'barberia',
    'barberias',
    'barbero',
    'corte de cabello',
    'cortes de cabello',
    'corte',
    'estetica',
    'salon de belleza',
    'belleza',
    'estilista',
    'cejas',
    'unas',
    'manicure',
    'pedicure',
    'tinte',
    'secado',
    'barber',
  ],
  [
    'faros',
    'faro',
    'pulir faros',
    'pulitura',
    'luces',
    'bombillo',
    'bombillos',
    'electroauto',
    'autoperiquitos',
    'transporte',
    'mudanza',
    'mudanzas',
    'flete',
    'fletes',
    'grua',
    'gruas',
    'taller',
    'talleres',
    'mecanica',
    'mecanico',
    'automotriz',
    'carro',
    'carros',
    'vehiculo',
    'cauchos',
    'cauchera',
    'latoneria',
    'pintura automotriz',
    'aire acondicionado automotriz',
    'bateria',
    'frenos',
    'aceite',
    'moto',
    'motos',
  ],
  [
    'farmacia',
    'farmacias',
    'medicamento',
    'medicamentos',
    'medicina',
    'medicinas',
    'remedio',
    'remedios',
    'pastilla',
    'pastillas',
    'examen medico',
    'examenes medicos',
    'laboratorio',
    'laboratorios',
    'analisis clinico',
    'clinica',
    'medico',
    'doctor',
    'consulta medica',
    'odontologia',
    'odonto',
    'optica',
    'lentes',
    'salud',
  ],
  [
    'pollo',
    'pollos',
    'pollo asado',
    'pollo en brasa',
    'pollos en brasa',
    'pollo a la brasa',
    'pollera',
    'pollos economicos',
    'asado',
    'brasa',
    'pollito',
  ],
  [
    'bebo',
    'beber',
    'bebida',
    'bebidas',
    'trago',
    'tragos',
    'cerveza',
    'cervezas',
    'birra',
    'birras',
    'curda',
    'licor',
    'licores',
    'licoreria',
    'bodegon',
    'bar',
    'bares',
    'tasca',
    'coctel',
    'cocteles',
    'ron',
    'whisky',
  ],
  [
    'comida',
    'restaurante',
    'restaurant',
    'panaderia',
    'pasteleria',
    'cafe',
    'cafeteria',
    'hamburguesa',
    'hamburguesas',
    'perro caliente',
    'perros calientes',
    'pizza',
    'empanadas',
    'arepas',
    'almuerzo',
    'cena',
    'desayuno',
    'charcuteria',
    'carniceria',
    'supermercado',
    'abasto',
    'bodega',
    'viveres',
  ],
  [
    'ferreteria',
    'repuesto',
    'repuestos',
    'plomeria',
    'plomero',
    'electricidad',
    'electricista',
    'herramientas',
    'pintura',
    'construccion',
    'cerrajeria',
    'cerrajero',
    'albanileria',
    'refrigeracion',
    'tecnico aire',
  ],
  [
    'tecnico',
    'tecnicos',
    'reparacion',
    'repara',
    'reparar',
    'celulares',
    'celular',
    'telefono',
    'telefonos',
    'computadora',
    'computadoras',
    'laptop',
    'laptops',
    'electronica',
    'microsoldadura',
    'pantalla',
    'servicio tecnico',
    'soporte tecnico',
  ],
  [
    'ropa',
    'tienda de ropa',
    'boutique',
    'calzado',
    'zapatos',
    'zapateria',
    'moda',
    'lenceria',
    'camisas',
    'pantalones',
    'accesorios',
    'carteras',
    'bolsos',
  ],
  [
    'gasolinera',
    'gasolineras',
    'gasolina',
    'combustible',
    'estacion de servicio',
    'bomba de gasolina',
    'pdvsa',
  ],
  [
    'recreacion',
    'ocio',
    'parque',
    'cine',
    'teatro',
    'deporte',
    'gimnasio',
    'gym',
    'cancha',
    'club',
    'entretenimiento',
    'juegos',
  ],
  [
    'centro comercial',
    'centros comerciales',
    'mall',
    'galeria comercial',
    'plaza comercial',
    'cc',
  ],
  [
    'veterinaria',
    'veterinario',
    'mascotas',
    'mascota',
    'perros',
    'perro',
    'gatos',
    'gato',
    'alimento para mascotas',
    'peluqueria canina',
    'pets',
  ],
];

/** Mapeo explícito de palabras clave hacia categorías comerciales afines. */
const KEYWORD_TO_CATEGORY_PROXIMITY: Array<{ keywords: string[]; categories: BusinessCategory[] }> = [
  {
    keywords: ['peluqueria', 'barberia', 'corte', 'cabello', 'estetica', 'salon', 'unas', 'cejas', 'belleza'],
    categories: ['barberias-estetica'],
  },
  {
    keywords: ['faros', 'faro', 'luces', 'electroauto', 'transporte', 'mudanza', 'flete', 'grua', 'taller', 'mecanico', 'carro', 'caucho', 'bateria', 'frenos'],
    categories: ['talleres', 'repuestos'],
  },
  {
    keywords: ['medicamento', 'medicina', 'farmacia', 'examen', 'laboratorio', 'clinica', 'doctor', 'salud'],
    categories: ['salud-farmacia'],
  },
  {
    keywords: ['almuerzo', 'pan', 'cafe', 'hamburguesa', 'pizza', 'pollo', 'pollos', 'brasa', 'abasto', 'charcuteria', 'carniceria', 'bebida', 'cerveza', 'licor', 'bar', 'tasca', 'bodegon'],
    categories: ['comida'],
  },
  {
    keywords: ['plomero', 'electricista', 'llave', 'cerrajeria', 'refrigeracion', 'limpieza', 'hogar'],
    categories: ['hogar-servicios', 'repuestos', 'tecnicos-reparacion'],
  },
  {
    keywords: ['celular', 'telefono', 'laptop', 'computadora', 'pantalla', 'tecnico'],
    categories: ['tecnicos-reparacion'],
  },
  {
    keywords: ['ferreteria', 'herramienta', 'repuesto', 'tornillo', 'pintura'],
    categories: ['repuestos', 'talleres'],
  },
  {
    keywords: ['ropa', 'zapato', 'calzado', 'boutique', 'moda', 'tienda', 'juguete', 'regalo', 'licoreria', 'bodegon'],
    categories: ['comercio-general'],
  },
];

const PET_TERMS = ['mascota', 'mascotas', 'perro', 'perros', 'gato', 'gatos', 'canina', 'canino', 'pets', 'veterinar'];
const HUMAN_GROOMING_TERMS = ['peluqueria', 'peluquerias', 'barberia', 'barberias', 'barbero', 'corte de cabello', 'estetica', 'salon de belleza', 'belleza', 'cejas', 'unas', 'manicure', 'pedicure'];

export interface DetectedSearchIntent {
  normalized: string;
  coreTokens: string[];
  requiresCashea: boolean;
  requiresNoInitial: boolean;
  prefersCheapest: boolean;
  prefersDiscount: boolean;
  prefersOpenNow: boolean;
  prefersDelivery: boolean;
  isDrinkQuery: boolean;
  isHeadlightQuery: boolean;
  isHumanGroomingOnly: boolean;
  suggestedChips: string[];
}

/** Detecta intenciones comerciales en lenguaje natural venezolano. */
export function detectSearchIntent(rawQuery: string): DetectedSearchIntent {
  const normalized = normalizeSearchText(rawQuery);
  const tokens = normalized ? normalized.split(' ').filter((t) => t.length >= 2) : [];

  const requiresNoInitial =
    normalized.includes('sin inicial') ||
    normalized.includes('0% inicial') ||
    normalized.includes('0 inicial') ||
    normalized.includes('cero inicial') ||
    normalized.includes('ahorrarme el pago inicial') ||
    normalized.includes('pago inicial') ||
    normalized.includes('no pagues hoy');

  const requiresCashea = requiresNoInitial || normalized.includes('cashea') || normalized.includes('cuotas');

  const prefersCheapest =
    normalized.includes('economic') ||
    normalized.includes('barato') ||
    normalized.includes('barata') ||
    normalized.includes('mas barato') ||
    normalized.includes('precio');

  const prefersDiscount =
    normalized.includes('descuento') ||
    normalized.includes('oferta') ||
    normalized.includes('promo') ||
    normalized.includes('2x1');

  const prefersOpenNow = normalized.includes('abierto') || normalized.includes('ahorita');
  const prefersDelivery = normalized.includes('delivery') || normalized.includes('domicilio');

  const isDrinkQuery = ['bebo', 'beber', 'trago', 'tragos', 'cerveza', 'birra', 'bar', 'tasca', 'licor', 'licoreria', 'bodegon', 'ron', 'coctel'].some((kw) =>
    normalized.includes(kw),
  );
  const isHeadlightQuery = ['faro', 'faros', 'luces', 'electroauto', 'pulir'].some((kw) =>
    normalized.includes(kw),
  );

  const mentionsPet = PET_TERMS.some((kw) => normalized.includes(kw));
  const mentionsHumanGrooming = HUMAN_GROOMING_TERMS.some((kw) => normalized.includes(kw));
  const isHumanGroomingOnly = mentionsHumanGrooming && !mentionsPet;

  const coreTokens = tokens.filter(
    (t) => !SPANISH_STOPWORDS.has(t) && !INTENT_MODIFIER_WORDS.has(t) && t.length >= 3,
  );

  let suggestedChips: string[];
  if (normalized.includes('pollo')) {
    suggestedChips = ['pollos económicos', 'pollo con cashea', 'comida cerca'];
  } else if (isHeadlightQuery || normalized.includes('carro') || normalized.includes('taller')) {
    suggestedChips = ['electroauto', 'talleres cerca', 'repuestos con cashea'];
  } else if (isHumanGroomingOnly) {
    suggestedChips = ['barbería abierta', 'corte con descuento', 'peluquería cashea'];
  } else if (isDrinkQuery) {
    suggestedChips = ['licorería cerca', 'comida y bebidas', 'con delivery'];
  } else if (requiresCashea) {
    suggestedChips = ['0% inicial cashea', 'comida con cashea', 'talleres con cashea'];
  } else {
    suggestedChips = ['pollo asado', 'reparar faros', 'cashea 0% inicial'];
  }

  return {
    normalized,
    coreTokens,
    requiresCashea,
    requiresNoInitial,
    prefersCheapest,
    prefersDiscount,
    prefersOpenNow,
    prefersDelivery,
    isDrinkQuery,
    isHeadlightQuery,
    isHumanGroomingOnly,
    suggestedChips,
  };
}

/** Extrae el menor precio numérico en dólares de etiquetas como "$7.99", "$12,50" o "Desde $5". */
export function extractPriceNumber(priceLabel?: string | null): number | null {
  if (!priceLabel) return null;
  const cleaned = priceLabel.replace(/\s+/g, ' ').trim();
  const dollarMatch = cleaned.match(/\$\s*(\d+(?:[.,]\d{1,2})?)/);
  if (dollarMatch?.[1]) {
    const val = Number.parseFloat(dollarMatch[1].replace(',', '.'));
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  const trailingDollarMatch = cleaned.match(/(\d+(?:[.,]\d{1,2})?)\s*\$/);
  if (trailingDollarMatch?.[1]) {
    const val = Number.parseFloat(trailingDollarMatch[1].replace(',', '.'));
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  const usdMatch = cleaned.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:usd|\$)/i);
  if (usdMatch?.[1]) {
    const val = Number.parseFloat(usdMatch[1].replace(',', '.'));
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  return null;
}

/** Normaliza etiquetas de precio sucias de la API ("0" -> "0% inicial", "7.99$" -> "$7.99"). */
export function formatOfferPriceDisplay(
  offer: Pick<Offer, 'title' | 'description' | 'badge_label' | 'price_label'>,
): { text: string; isHighlight: boolean } {
  const noInitial = offerHasNoInitial(offer);
  const raw = (offer.price_label ?? '').trim();

  if (!raw || raw === '0' || raw === '0.0' || raw === '0.00' || raw === '$0' || raw === '0$') {
    if (noInitial) return { text: '0% inicial', isHighlight: true };
    if (raw === '0' || raw === '$0' || raw === '0$') return { text: 'Gratis', isHighlight: true };
    return { text: offer.badge_label || 'Oferta', isHighlight: true };
  }

  const trailingDollar = raw.match(/^(\d+(?:[.,]\d{1,2})?)\s*\$$/);
  if (trailingDollar?.[1]) {
    const num = trailingDollar[1].replace(',', '.');
    return { text: `$${num}`, isHighlight: false };
  }

  if (/^\d+(?:[.,]\d{1,2})?$/.test(raw)) {
    return { text: `$${raw.replace(',', '.')}`, isHighlight: false };
  }

  return { text: raw, isHighlight: noInitial };
}

/** Determina si una oferta promociona 0% inicial / sin inicial / no pagues hoy. */
export function offerHasNoInitial(
  offer: Pick<Offer, 'title' | 'description' | 'badge_label' | 'price_label'>,
): boolean {
  const haystack = normalizeSearchText(
    `${offer.title} ${offer.description} ${offer.badge_label} ${offer.price_label ?? ''}`,
  );
  return (
    haystack.includes('0% inicial') ||
    haystack.includes('0 inicial') ||
    haystack.includes('sin inicial') ||
    haystack.includes('cero inicial') ||
    haystack.includes('no pagues hoy') ||
    haystack.includes('paga el ano que viene') ||
    haystack.includes('paga despues')
  );
}

/** Determina si un negocio menciona 0% inicial / sin inicial en su perfil. */
export function businessHasNoInitial(biz: Business): boolean {
  const haystack = normalizeSearchText(
    `${biz.name} ${biz.tagline} ${biz.description} ${(biz.tags ?? []).join(' ')} ${(biz.metadata?.attributes?.extra_features ?? []).join(' ')}`,
  );
  return (
    haystack.includes('0% inicial') ||
    haystack.includes('0 inicial') ||
    haystack.includes('sin inicial') ||
    haystack.includes('cero inicial') ||
    haystack.includes('no pagues hoy')
  );
}

/** Formatea teléfonos venezolanos crudos (ej. 584149040334 -> 0414-904 03 34). */
export function formatPhoneDisplay(raw?: string | null): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (!digits) return '';
  let local = digits;
  if (digits.startsWith('58') && digits.length === 12) {
    local = `0${digits.slice(2)}`;
  } else if (digits.startsWith('580') && digits.length === 13) {
    local = digits.slice(2);
  }
  if (local.length === 11 && local.startsWith('0')) {
    return `${local.slice(0, 4)}-${local.slice(4, 7)} ${local.slice(7, 9)} ${local.slice(9, 11)}`;
  }
  return raw?.trim() ?? '';
}

/** Expande un query de búsqueda a términos semánticamente equivalentes y categorías afines. */
export function expandSemanticSearch(rawQuery: string): {
  normalized: string;
  tokens: string[];
  expandedTerms: string[];
  relatedCategories: Set<BusinessCategory>;
  intent: DetectedSearchIntent;
} {
  const intent = detectSearchIntent(rawQuery);
  const { normalized, coreTokens } = intent;
  if (!normalized) {
    return {
      normalized: '',
      tokens: [],
      expandedTerms: [],
      relatedCategories: new Set(),
      intent,
    };
  }

  const effectiveTokens =
    coreTokens.length > 0
      ? coreTokens
      : normalized
          .split(' ')
          .filter((t) => t.length >= 2 && !SPANISH_STOPWORDS.has(t));

  const expandedSet = new Set<string>(effectiveTokens);
  if (effectiveTokens.length > 0) {
    expandedSet.add(effectiveTokens.join(' '));
  }
  const relatedCategories = new Set<BusinessCategory>();

  for (const group of SEMANTIC_PROXIMITY_GROUPS) {
    const groupMatched = group.some((term) =>
      effectiveTokens.some((tok) => tok.length >= 3 && (term.includes(tok) || tok.includes(term))),
    );
    if (groupMatched) {
      for (const term of group) expandedSet.add(term);
    }
  }

  for (const mapping of KEYWORD_TO_CATEGORY_PROXIMITY) {
    if (
      mapping.keywords.some((kw) =>
        effectiveTokens.some((tok) => tok.length >= 3 && (kw.includes(tok) || tok.includes(kw))),
      )
    ) {
      for (const cat of mapping.categories) relatedCategories.add(cat);
    }
  }

  return {
    normalized,
    tokens: effectiveTokens,
    expandedTerms: Array.from(expandedSet),
    relatedCategories,
    intent,
  };
}

/** Construye texto buscable normalizado para un comercio. */
export function buildBusinessSearchHaystack(
  biz: Partial<Business> & Pick<Business, 'name' | 'category' | 'landmark_reference'>,
): string {
  const servicesText = (biz.services ?? [])
    .map((s) => `${s.title} ${s.description ?? ''}`)
    .join(' ');
  const tagsText = (biz.tags ?? []).join(' ');
  const categoryLabel = getCategoryLabel(biz.category);
  const extraFeatures = (biz.metadata?.attributes?.extra_features ?? []).join(' ');
  return normalizeSearchText(
    `${biz.name} ${biz.tagline ?? ''} ${biz.description ?? ''} ${categoryLabel} ${biz.category} ${biz.landmark_reference} ${servicesText} ${tagsText} ${extraFeatures}`,
  );
}

/** Calcula puntaje de relevancia semántica (> 0 si coincide). */
export function scoreBusinessSemanticMatch(
  biz: Business,
  rawQuery: string,
): number {
  const { normalized, tokens, expandedTerms, relatedCategories, intent } =
    expandSemanticSearch(rawQuery);
  if (!normalized) return 1;

  if (intent.requiresCashea && !biz.payment_methods.includes('cashea')) {
    return 0;
  }
  if (intent.requiresNoInitial && !businessHasNoInitial(biz)) {
    return 0;
  }

  const haystack = buildBusinessSearchHaystack(biz);
  const nameNorm = normalizeSearchText(biz.name);

  // Evita que "peluqueria" devuelva peluquería canina / mascotas salvo que se busque mascotas
  if (intent.isHumanGroomingOnly) {
    const isPetBiz = PET_TERMS.some((kw) => haystack.includes(kw));
    if (isPetBiz) return 0;
  }

  // Si la consulta solo pide intención (ej. "cashea", "0% inicial", "oferta"), cualquier comercio que cumplió el filtro califica
  if (intent.coreTokens.length === 0) {
    return intent.requiresNoInitial ? 95 : intent.requiresCashea ? 80 : 50;
  }

  if (nameNorm === normalized) return 100;
  if (nameNorm.includes(intent.coreTokens.join(' '))) return 88;
  if (haystack.includes(intent.coreTokens.join(' '))) return 75;

  if (tokens.length > 1 && tokens.every((t) => haystack.includes(t))) {
    return 65;
  }

  let best = 0;
  for (const tok of tokens) {
    if (tok.length >= 3 && haystack.includes(tok)) {
      best = Math.max(best, 55);
    }
  }
  for (const term of expandedTerms) {
    if (term.length >= 3 && haystack.includes(term)) {
      best = Math.max(best, 42);
    }
  }

  const isSpecificFoodQuery = ['pollo', 'pollos', 'brasa', 'pizza', 'hamburguesa', 'arepa', 'empanada', 'sushi', 'helado', 'cafe', 'pan', 'torta', 'pasticho'].some((kw) =>
    normalized.includes(kw),
  );
  if (best === 0 && relatedCategories.has(biz.category)) {
    // No mezclar todo el rubro comida cuando el usuario pidió un plato específico ("pollo asado") ni en bebidas
    if (intent.isDrinkQuery || isSpecificFoodQuery) {
      return 0;
    }
    best = 30;
  }

  if (best > 0 && intent.prefersCheapest) {
    best += 8;
  }
  return best;
}

/** Verifica si una oferta coincide con búsqueda normalizada o semántica. */
export function matchesOfferSemanticQuery(offer: RankedOffer, rawQuery: string): boolean {
  const { normalized, tokens, expandedTerms, relatedCategories, intent } =
    expandSemanticSearch(rawQuery);
  if (!normalized) return true;

  if (intent.requiresCashea && !offer.business.payment_methods.includes('cashea')) {
    return false;
  }
  if (intent.requiresNoInitial && !offerHasNoInitial(offer)) {
    return false;
  }

  const offerHaystack = normalizeSearchText(
    `${offer.title} ${offer.description} ${offer.badge_label} ${offer.price_label ?? ''}`,
  );
  const bizHaystack = buildBusinessSearchHaystack(offer.business);
  const combined = `${offerHaystack} ${bizHaystack}`;

  if (intent.isHumanGroomingOnly && PET_TERMS.some((kw) => combined.includes(kw))) {
    return false;
  }

  // Consulta puramente de intención (ej. "cashea", "sin inicial", "ofertas")
  if (intent.coreTokens.length === 0) {
    return true;
  }

  // Si la oferta contiene explícitamente los términos clave
  if (offerHaystack.includes(intent.coreTokens.join(' '))) return true;
  if (tokens.length > 0 && tokens.every((t) => offerHaystack.includes(t))) return true;

  // Para consultas específicas de producto (ej. "pollo"), exigir coincidencia en oferta o en el giro del negocio
  if (combined.includes(intent.coreTokens.join(' '))) return true;
  if (tokens.length > 1 && tokens.every((t) => combined.includes(t))) return true;
  if (expandedTerms.some((term) => term.length >= 3 && offerHaystack.includes(term))) return true;
  if (expandedTerms.some((term) => term.length >= 3 && bizHaystack.includes(term))) {
    // Si busca "pollo" y el negocio es "El Campanario" (pollos), pero la oferta es genérica de Cashea 0%, sí es relevante
    return true;
  }
  const isSpecificFoodQuery = ['pollo', 'pollos', 'brasa', 'pizza', 'hamburguesa', 'arepa', 'empanada', 'sushi', 'helado', 'cafe', 'pan', 'torta', 'pasticho'].some((kw) =>
    normalized.includes(kw),
  );
  if (!intent.isDrinkQuery && !isSpecificFoodQuery && relatedCategories.has(offer.business.category)) {
    return true;
  }
  return false;
}

export interface NearbyZoneSearchMatch {
  business: Business;
  zone: ZoneConfig;
  distanceKm: number;
  score: number;
}

/**
 * Encuentra comercios coincidentes en zonas aledañas cuando el usuario busca dentro de una zona específica.
 */
export function findNearbyZoneSemanticMatches(params: {
  allBusinesses: Business[];
  zones: ZoneConfig[];
  excludedZoneIds: Set<string>;
  originLat?: number;
  originLng?: number;
  query: string;
  limit?: number;
}): NearbyZoneSearchMatch[] {
  const {
    allBusinesses,
    zones,
    excludedZoneIds,
    originLat = 10.5145,
    originLng = -66.941,
    query,
    limit = 6,
  } = params;

  const normalized = normalizeSearchText(query);
  if (normalized.length < 2) return [];

  const zoneById = new Map(zones.map((z) => [z.id, z]));
  const matches: NearbyZoneSearchMatch[] = [];

  for (const biz of allBusinesses) {
    const zId = biz.zone_id ?? '';
    if (!zId || excludedZoneIds.has(zId)) continue;
    const zone = zoneById.get(zId);
    if (!zone) continue;

    const score = scoreBusinessSemanticMatch(biz, query);
    if (score <= 0) continue;

    const distKm =
      haversineMeters(
        originLat,
        originLng,
        biz.latitude ?? zone.center_lat,
        biz.longitude ?? zone.center_lng,
      ) / 1000;

    matches.push({
      business: biz,
      zone,
      distanceKm: Number(distKm.toFixed(1)),
      score,
    });
  }

  return matches
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.distanceKm - b.distanceKm;
    })
    .slice(0, limit);
}

/**
 * Construye una matriz dinámica de hasta `limit` sugerencias de términos similares
 * usando los tags/características/servicios más repetidos dentro de los negocios explorados actualmente.
 */
export function buildRelatedTagSuggestions(params: {
  businesses: Business[];
  activeQuery: string;
  fallbackChips: string[];
  limit?: number;
}): string[] {
  const { businesses, activeQuery, fallbackChips, limit = 5 } = params;
  const activeNorm = normalizeSearchText(activeQuery);
  const freq = new Map<string, { label: string; count: number }>();

  const registerTerm = (raw: string) => {
    const clean = raw.replace(/^#+/, '').trim();
    if (clean.length < 3 || clean.length > 28) return;
    const norm = normalizeSearchText(clean);
    if (!norm || norm === activeNorm) return;
    if (activeNorm && (activeNorm.includes(norm) || norm.includes(activeNorm))) return;
    const prev = freq.get(norm);
    if (prev) {
      prev.count += 1;
    } else {
      freq.set(norm, { label: clean, count: 1 });
    }
  };

  for (const biz of businesses) {
    for (const tag of biz.tags ?? []) registerTerm(tag);
    for (const feat of biz.metadata?.attributes?.extra_features ?? []) registerTerm(feat);
    for (const srv of biz.services ?? []) {
      if (srv.title) registerTerm(srv.title);
    }
  }

  const ranked = Array.from(freq.values())
    .sort((a, b) => b.count - a.count)
    .map((x) => x.label);

  const result: string[] = [];
  const seenNorms = new Set<string>();
  const pushUnique = (label: string) => {
    const norm = normalizeSearchText(label);
    if (!norm || seenNorms.has(norm) || norm === activeNorm) return;
    seenNorms.add(norm);
    result.push(label);
  };

  for (const item of ranked) {
    if (result.length >= limit) break;
    pushUnique(item);
  }
  for (const chip of fallbackChips) {
    if (result.length >= limit) break;
    pushUnique(chip);
  }
  return result.slice(0, limit);
}
