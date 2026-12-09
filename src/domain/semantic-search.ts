// Fecha y hora: 2026-12-08 19:48:00-04:00
import type { Business, BusinessCategory, RankedOffer, ZoneConfig } from './types';
import { haversineMeters } from './geo-scanner';
import { getCategoryLabel } from './constants';

/** Normaliza texto eliminando diacríticos/tildes, mayúsculas y espacios repetidos. */
export function normalizeSearchText(raw: string): string {
  return (raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Grupos semánticos de proximidad por referencia comercial en Venezuela.
 * Permite que "peluqueria" encuentre "barberia" y "corte de cabello", o que
 * "transporte" encuentre "mudanzas" y "talleres", etc.
 */
const SEMANTIC_PROXIMITY_GROUPS: string[][] = [
  [
    'peluqueria',
    'peluquerias',
    'barberia',
    'barberias',
    'barbero',
    'corte de cabello',
    'cortes de cabello',
    'estetica',
    'salon de belleza',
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
    'cauchos',
    'cauchera',
    'latoneria',
    'pintura automotriz',
    'electroauto',
    'aire acondicionado automotriz',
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
    'pollo',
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
    'veterinaria',
    'veterinario',
    'mascotas',
    'perros',
    'gatos',
    'alimento para mascotas',
    'peluqueria canina',
  ],
];

/** Mapeo explícito de palabras clave hacia categorías comerciales afines. */
const KEYWORD_TO_CATEGORY_PROXIMITY: Array<{ keywords: string[]; categories: BusinessCategory[] }> = [
  {
    keywords: ['peluqueria', 'barberia', 'corte', 'cabello', 'estetica', 'salon', 'unas', 'cejas'],
    categories: ['barberias-estetica'],
  },
  {
    keywords: ['transporte', 'mudanza', 'flete', 'grua', 'taller', 'mecanico', 'carro', 'caucho'],
    categories: ['talleres', 'repuestos'],
  },
  {
    keywords: ['medicamento', 'medicina', 'farmacia', 'examen', 'laboratorio', 'clinica', 'doctor', 'salud'],
    categories: ['salud-farmacia'],
  },
  {
    keywords: ['almuerzo', 'pan', 'cafe', 'hamburguesa', 'pizza', 'pollo', 'abasto', 'charcuteria', 'carniceria'],
    categories: ['comida'],
  },
  {
    keywords: ['plomero', 'electricista', 'llave', 'cerrajeria', 'refrigeracion', 'limpieza', 'hogar'],
    categories: ['hogar-servicios', 'repuestos', 'tecnicos-reparacion'],
  },
  {
    keywords: ['celular', 'telefono', 'laptop', 'computadora', 'pantalla', 'tecnico', 'reparacion'],
    categories: ['tecnicos-reparacion'],
  },
  {
    keywords: ['ferreteria', 'herramienta', 'repuesto', 'tornillo', 'pintura'],
    categories: ['repuestos', 'talleres'],
  },
  {
    keywords: ['ropa', 'zapato', 'calzado', 'boutique', 'moda', 'tienda', 'juguete', 'regalo'],
    categories: ['comercio-general'],
  },
];

/** Expande un query de búsqueda a términos semánticamente equivalentes y categorías afines. */
export function expandSemanticSearch(rawQuery: string): {
  normalized: string;
  tokens: string[];
  expandedTerms: string[];
  relatedCategories: Set<BusinessCategory>;
} {
  const normalized = normalizeSearchText(rawQuery);
  if (!normalized) {
    return { normalized: '', tokens: [], expandedTerms: [], relatedCategories: new Set() };
  }

  const tokens = normalized.split(' ').filter((t) => t.length >= 2);
  const expandedSet = new Set<string>([normalized, ...tokens]);
  const relatedCategories = new Set<BusinessCategory>();

  for (const group of SEMANTIC_PROXIMITY_GROUPS) {
    const groupMatched = group.some(
      (term) =>
        term.includes(normalized) ||
        normalized.includes(term) ||
        tokens.some((tok) => tok.length >= 3 && (term.includes(tok) || tok.includes(term))),
    );
    if (groupMatched) {
      for (const term of group) expandedSet.add(term);
    }
  }

  for (const mapping of KEYWORD_TO_CATEGORY_PROXIMITY) {
    if (
      mapping.keywords.some(
        (kw) =>
          normalized.includes(kw) ||
          kw.includes(normalized) ||
          tokens.some((tok) => tok.length >= 3 && (kw.includes(tok) || tok.includes(kw))),
      )
    ) {
      for (const cat of mapping.categories) relatedCategories.add(cat);
    }
  }

  return {
    normalized,
    tokens,
    expandedTerms: Array.from(expandedSet),
    relatedCategories,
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
  const { normalized, tokens, expandedTerms, relatedCategories } = expandSemanticSearch(rawQuery);
  if (!normalized) return 1;

  const haystack = buildBusinessSearchHaystack(biz);
  const nameNorm = normalizeSearchText(biz.name);

  if (nameNorm === normalized) return 100;
  if (nameNorm.includes(normalized)) return 85;
  if (haystack.includes(normalized)) return 70;

  if (tokens.length > 1 && tokens.every((t) => haystack.includes(t))) {
    return 60;
  }

  let best = 0;
  for (const term of expandedTerms) {
    if (term.length >= 3 && haystack.includes(term)) {
      best = Math.max(best, 42);
    }
  }

  if (relatedCategories.has(biz.category)) {
    best = Math.max(best, 30);
  }

  return best;
}

/** Verifica si una oferta coincide con búsqueda normalizada o semántica. */
export function matchesOfferSemanticQuery(offer: RankedOffer, rawQuery: string): boolean {
  const { normalized, tokens, expandedTerms, relatedCategories } = expandSemanticSearch(rawQuery);
  if (!normalized) return true;

  const offerHaystack = normalizeSearchText(
    `${offer.title} ${offer.description} ${offer.badge_label} ${offer.price_label ?? ''}`,
  );
  const bizHaystack = buildBusinessSearchHaystack(offer.business);
  const combined = `${offerHaystack} ${bizHaystack}`;

  if (combined.includes(normalized)) return true;
  if (tokens.length > 1 && tokens.every((t) => combined.includes(t))) return true;
  if (expandedTerms.some((term) => term.length >= 3 && combined.includes(term))) return true;
  if (relatedCategories.has(offer.business.category)) return true;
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
  if (normalized.length < 3) return [];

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
