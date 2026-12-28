// Fecha y hora: 2026-12-19 07:58:00-04:00 (America/Caracas)
import { addHoursCaracasIso } from '@/domain/time-caracas';
import type {
  Business,
  PortalSectionBanner,
  PortalSectionKey,
  PublicidadAd,
  PublicidadColSpan,
  PublicidadPlacement,
} from '@/domain/types';

export const SEED_AD_IMAGES = {
  heroWeb: '/ads/hero-web-seed.jpg',
  heroMobile: '/ads/hero-mobile-seed.jpg',
  inlineFeed: '/ads/inline-ad-seed.jpg',
} as const;

interface SeedAdBlueprint {
  id: string;
  business_name: string;
  business_slug: string;
  title: string;
  subtitle: string;
  cta_label: string;
  badge_label: string;
  placement: PublicidadPlacement;
  col_span?: PublicidadColSpan;
  mobile_banner_url: string;
  web_banner_url: string;
  display_duration_sec: number;
  cost_usd: number;
  billing_status: PublicidadAd['billing_status'];
  priority_weight: number;
  target_category: string;
  notes: string;
}

const BLUEPRINTS: SeedAdBlueprint[] = [
  {
    id: 'ad-seed-01',
    business_name: 'El Campanario de Catia',
    business_slug: 'el-campanario-de-catia',
    title: 'Pollo Asado Familiar + Hallaquitas',
    subtitle: 'Pide hoy con Cashea sin inicial en Plaza Sucre. Entrega rápida.',
    cta_label: 'Pedir oferta',
    badge_label: 'VIP TOP',
    placement: 'both',
    mobile_banner_url: SEED_AD_IMAGES.heroWeb,
    web_banner_url: SEED_AD_IMAGES.heroWeb,
    display_duration_sec: 6,
    cost_usd: 45,
    billing_status: 'paid',
    priority_weight: 100,
    target_category: 'comida',
    notes: 'Campaña destacada Plaza Sucre',
  },
  {
    id: 'ad-seed-02',
    business_name: 'Farmatodo Plaza Sucre',
    business_slug: 'farmatodo-plaza-sucre',
    title: '2x1 en Vitaminas y Cuidado Personal',
    subtitle: 'Abierto hasta tarde en Plaza Sucre con delivery expreso.',
    cta_label: 'Ver farmacia',
    badge_label: 'OFERTA FLASH',
    placement: 'both',
    mobile_banner_url: SEED_AD_IMAGES.inlineFeed,
    web_banner_url: SEED_AD_IMAGES.heroWeb,
    display_duration_sec: 7,
    cost_usd: 60,
    billing_status: 'paid',
    priority_weight: 95,
    target_category: 'salud-farmacia',
    notes: 'Banner farmacéutico horario extendido',
  },
  {
    id: 'ad-seed-03',
    business_name: 'Barbería El Bulevar',
    business_slug: 'barberia-el-bulevar',
    title: 'Corte + Barba con Toalla Caliente $7',
    subtitle: 'Reserva tu silla sin hacer cola en pleno Bulevar de Catia.',
    cta_label: 'Agendar turno',
    badge_label: 'BULEVAR',
    placement: 'both',
    col_span: 2,
    mobile_banner_url: SEED_AD_IMAGES.heroMobile,
    web_banner_url: SEED_AD_IMAGES.heroMobile,
    display_duration_sec: 5,
    cost_usd: 30,
    billing_status: 'paid',
    priority_weight: 90,
    target_category: 'barberias-estetica',
    notes: 'Pauta semanal barbería',
  },
  {
    id: 'ad-seed-04',
    business_name: 'dPana Soft',
    business_slug: 'dpana-soft',
    title: 'Sistemas POS y Páginas Web con Cashea',
    subtitle: 'Digitaliza tu comercio en Catia desde cuota inicial mínima.',
    cta_label: 'Cotizar ahora',
    badge_label: 'TECNOLOGÍA',
    placement: 'both',
    mobile_banner_url: SEED_AD_IMAGES.inlineFeed,
    web_banner_url: SEED_AD_IMAGES.inlineFeed,
    display_duration_sec: 8,
    cost_usd: 50,
    billing_status: 'paid',
    priority_weight: 88,
    target_category: 'comercio-general',
    notes: 'Pauta institucional AIPOS / Web',
  },
  {
    id: 'ad-seed-05',
    business_name: 'Repuestos Propatria Express',
    business_slug: 'repuestos-propatria-express',
    title: 'Kit de Frenos y Tren Delantero al Mayor',
    subtitle: 'Envíos directos al taller o retiro en Av. Bolívar de Propatria.',
    cta_label: 'Ver repuestos',
    badge_label: 'AUTO PRO',
    placement: 'inline',
    col_span: 1,
    mobile_banner_url: SEED_AD_IMAGES.inlineFeed,
    web_banner_url: SEED_AD_IMAGES.inlineFeed,
    display_duration_sec: 6,
    cost_usd: 25,
    billing_status: 'paid',
    priority_weight: 84,
    target_category: 'repuestos',
    notes: 'Banner inline repuestos',
  },
  {
    id: 'ad-seed-06',
    business_name: 'Cauchos y Alineación Pérez Bonalde',
    business_slug: 'cauchos-y-alineacion-perez-bonalde',
    title: 'Alineación + Balanceo + Rotación Gratis',
    subtitle: 'Montura al instante diagonal a la estación Pérez Bonalde.',
    cta_label: 'Ir al taller',
    badge_label: 'TALLER',
    placement: 'hero',
    col_span: 2,
    mobile_banner_url: SEED_AD_IMAGES.inlineFeed,
    web_banner_url: SEED_AD_IMAGES.inlineFeed,
    display_duration_sec: 6,
    cost_usd: 35,
    billing_status: 'paid',
    priority_weight: 82,
    target_category: 'talleres',
    notes: 'Carrusel automotriz',
  },
  {
    id: 'ad-seed-07',
    business_name: 'Panadería La Flor de Catia',
    business_slug: 'panaderia-la-flor-de-catia',
    title: 'Desayunos Criollos y Pan Caliente desde 6AM',
    subtitle: 'Cachitos, café con leche y pastelería fresca en la esquina.',
    cta_label: 'Ver menú',
    badge_label: 'MAÑANA',
    placement: 'both',
    mobile_banner_url: SEED_AD_IMAGES.heroWeb,
    web_banner_url: SEED_AD_IMAGES.heroWeb,
    display_duration_sec: 5,
    cost_usd: 28,
    billing_status: 'paid',
    priority_weight: 80,
    target_category: 'comida',
    notes: 'Horario matutino',
  },
  {
    id: 'ad-seed-08',
    business_name: 'Ferretería El Amparo Total',
    business_slug: 'ferreteria-el-amparo-total',
    title: 'Pinturas, Bombillos y Herramientas en Cuotas',
    subtitle: 'Aceptamos Cashea, Pago Móvil y divisas con descuento.',
    cta_label: 'Ver catálogo',
    badge_label: 'HOGAR',
    placement: 'inline',
    col_span: 1,
    mobile_banner_url: SEED_AD_IMAGES.inlineFeed,
    web_banner_url: SEED_AD_IMAGES.inlineFeed,
    display_duration_sec: 6,
    cost_usd: 22,
    billing_status: 'paid',
    priority_weight: 78,
    target_category: 'hogar-servicios',
    notes: 'Pauta quincenal ferretería',
  },
  {
    id: 'ad-seed-09',
    business_name: 'Clínica Dental Sucre',
    business_slug: 'clinica-dental-sucre',
    title: 'Limpieza Dental + Diagnóstico Digital',
    subtitle: 'Atención lunes a sábado con planes financiados sin recargo.',
    cta_label: 'Pedir cita',
    badge_label: 'SALUD',
    placement: 'hero',
    mobile_banner_url: SEED_AD_IMAGES.inlineFeed,
    web_banner_url: SEED_AD_IMAGES.heroWeb,
    display_duration_sec: 7,
    cost_usd: 40,
    billing_status: 'paid',
    priority_weight: 76,
    target_category: 'salud-farmacia',
    notes: 'Campaña odontología',
  },
  {
    id: 'ad-seed-10',
    business_name: 'ElectroMóvil Catia',
    business_slug: 'electromovil-catia',
    title: 'Cambio de Pantalla y Batería en 45 Minutos',
    subtitle: 'Garantía escrita y forros protectores en Galería Sucre.',
    cta_label: 'Reparar hoy',
    badge_label: 'TÉCNICO',
    placement: 'inline',
    col_span: 1,
    mobile_banner_url: SEED_AD_IMAGES.inlineFeed,
    web_banner_url: SEED_AD_IMAGES.inlineFeed,
    display_duration_sec: 5,
    cost_usd: 20,
    billing_status: 'paid',
    priority_weight: 74,
    target_category: 'tecnicos-reparacion',
    notes: 'Banner inline técnicos',
  },
  {
    id: 'ad-seed-11',
    business_name: 'Pollera Los Magallanes',
    business_slug: 'pollera-los-magallanes',
    title: 'Combo 2 Pollos + Papas + Refresco 2L',
    subtitle: 'Delivery sin costo cerca del Hospital de Los Magallanes.',
    cta_label: 'Pedir combo',
    badge_label: 'DELIVERY',
    placement: 'both',
    mobile_banner_url: SEED_AD_IMAGES.heroWeb,
    web_banner_url: SEED_AD_IMAGES.heroWeb,
    display_duration_sec: 6,
    cost_usd: 32,
    billing_status: 'paid',
    priority_weight: 72,
    target_category: 'comida',
    notes: 'Pauta comida familiar',
  },
  {
    id: 'ad-seed-12',
    business_name: 'Moda Urbana Gato Negro',
    business_slug: 'moda-urbana-gato-negro',
    title: 'Zapatos y Jeans Importados con Cashea',
    subtitle: 'Estrena hoy y paga en cuotas quincenales sin complicaciones.',
    cta_label: 'Ver tienda',
    badge_label: 'MODA',
    placement: 'inline',
    mobile_banner_url: SEED_AD_IMAGES.heroMobile,
    web_banner_url: SEED_AD_IMAGES.inlineFeed,
    display_duration_sec: 6,
    cost_usd: 24,
    billing_status: 'paid',
    priority_weight: 70,
    target_category: 'comercio-general',
    notes: 'Banner moda inline',
  },
  {
    id: 'ad-seed-13',
    business_name: 'Autolavado Brillo Express',
    business_slug: 'autolavado-brillo-express',
    title: 'Lavado Motor + Tapicería + Pulitura',
    subtitle: 'Promoción martes y miércoles en Casalta II con espera techada.',
    cta_label: 'Reservar lavado',
    badge_label: 'AUTO',
    placement: 'inline',
    col_span: 1,
    mobile_banner_url: SEED_AD_IMAGES.inlineFeed,
    web_banner_url: SEED_AD_IMAGES.inlineFeed,
    display_duration_sec: 5,
    cost_usd: 18,
    billing_status: 'paid',
    priority_weight: 68,
    target_category: 'talleres',
    notes: 'Promo autolavado',
  },
  {
    id: 'ad-seed-14',
    business_name: 'Óptica Visión Catia',
    business_slug: 'optica-vision-catia',
    title: 'Examen de la Vista Gratis por Compra de Montura',
    subtitle: 'Cristales antirreflejo listos en 24 horas en el Bulevar.',
    cta_label: 'Consultar',
    badge_label: 'SALUD',
    placement: 'hero',
    mobile_banner_url: SEED_AD_IMAGES.heroMobile,
    web_banner_url: SEED_AD_IMAGES.heroWeb,
    display_duration_sec: 6,
    cost_usd: 35,
    billing_status: 'paid',
    priority_weight: 66,
    target_category: 'salud-farmacia',
    notes: 'Hero salud visual',
  },
  {
    id: 'ad-seed-15',
    business_name: 'Pizzería Don Sucre',
    business_slug: 'pizzeria-don-sucre',
    title: 'Pizza Familiar Doble Queso + 6 Tequeños',
    subtitle: 'Horno de piedra abierto hasta las 11PM viernes y sábado.',
    cta_label: 'Ver promos',
    badge_label: 'NOCHE',
    placement: 'inline',
    mobile_banner_url: SEED_AD_IMAGES.heroWeb,
    web_banner_url: SEED_AD_IMAGES.heroWeb,
    display_duration_sec: 6,
    cost_usd: 26,
    billing_status: 'paid',
    priority_weight: 64,
    target_category: 'comida',
    notes: 'Pauta nocturna',
  },
  {
    id: 'ad-seed-16',
    business_name: 'Studio Nails & Cejas Bella',
    business_slug: 'studio-nails-y-cejas-bella',
    title: 'Manicure Semipermanente + Laminado de Cejas',
    subtitle: 'A 2 cuadras del Metro Agua Salud. Pide tu cita directa.',
    cta_label: 'Ver estilos',
    badge_label: 'BELLEZA',
    placement: 'inline',
    mobile_banner_url: SEED_AD_IMAGES.heroMobile,
    web_banner_url: SEED_AD_IMAGES.heroMobile,
    display_duration_sec: 5,
    cost_usd: 19,
    billing_status: 'paid',
    priority_weight: 62,
    target_category: 'barberias-estetica',
    notes: 'Banner belleza inline',
  },
  {
    id: 'ad-seed-17',
    business_name: 'Lubricantes Av. Sucre',
    business_slug: 'lubricantes-av-sucre',
    title: 'Cambio de Aceite + Filtro Incluido',
    subtitle: 'Aceites minerales y sintéticos originales con revisión gratis.',
    cta_label: 'Cotizar aceite',
    badge_label: 'MOTOR',
    placement: 'inline',
    col_span: 1,
    mobile_banner_url: SEED_AD_IMAGES.inlineFeed,
    web_banner_url: SEED_AD_IMAGES.inlineFeed,
    display_duration_sec: 5,
    cost_usd: 21,
    billing_status: 'paid',
    priority_weight: 60,
    target_category: 'repuestos',
    notes: 'Inline mantenimiento',
  },
  {
    id: 'ad-seed-18',
    business_name: 'Papelería y Copias Metro',
    business_slug: 'papeleria-y-copias-metro',
    title: 'Útiles Escolares, Plastificado y Planos',
    subtitle: 'Descuentos por lista completa a metros de Pérez Bonalde.',
    cta_label: 'Ver precios',
    badge_label: 'ESCOLAR',
    placement: 'inline',
    col_span: 1,
    mobile_banner_url: SEED_AD_IMAGES.inlineFeed,
    web_banner_url: SEED_AD_IMAGES.inlineFeed,
    display_duration_sec: 5,
    cost_usd: 15,
    billing_status: 'paid',
    priority_weight: 58,
    target_category: 'comercio-general',
    notes: 'Inline escolar',
  },
  {
    id: 'ad-seed-19',
    business_name: 'Gym Fuerza Catia',
    business_slug: 'gym-fuerza-catia',
    title: 'Inscripción Gratis + 1era Semana de Prueba',
    subtitle: 'Máquinas nuevas, aire acondicionado y coach personalizado.',
    cta_label: 'Entrenar hoy',
    badge_label: 'FITNESS',
    placement: 'hero',
    mobile_banner_url: SEED_AD_IMAGES.heroMobile,
    web_banner_url: SEED_AD_IMAGES.heroMobile,
    display_duration_sec: 6,
    cost_usd: 30,
    billing_status: 'courtesy',
    priority_weight: 56,
    target_category: 'otros',
    notes: 'Cortesía lanzamiento',
  },
  {
    id: 'ad-seed-20',
    business_name: 'Heladería Artesanal Parque Oeste',
    business_slug: 'heladeria-artesanal-parque-oeste',
    title: 'Barquillas Dobles 2x1 Tardes de Catia',
    subtitle: 'Frente al Parque Alí Primera. Sabores tropicales naturales.',
    cta_label: 'Ir a probar',
    badge_label: 'POSTRES',
    placement: 'both',
    mobile_banner_url: SEED_AD_IMAGES.heroWeb,
    web_banner_url: SEED_AD_IMAGES.inlineFeed,
    display_duration_sec: 5,
    cost_usd: 22,
    billing_status: 'paid',
    priority_weight: 55,
    target_category: 'comida',
    notes: 'Cierre bloque semilla',
  },
];

export function createSeedPublicidades(now: Date = new Date()): PublicidadAd[] {
  const createdAt = addHoursCaracasIso(-24, now);
  const expiresAt = addHoursCaracasIso(24 * 30, now);
  return BLUEPRINTS.map((bp) => ({
    id: bp.id,
    business_id: null,
    business_name: bp.business_name,
    business_slug: bp.business_slug,
    zone_id: 'zone-catia',
    title: bp.title,
    subtitle: bp.subtitle,
    cta_label: bp.cta_label,
    badge_label: bp.badge_label,
    placement: bp.placement,
    col_span: bp.col_span ?? (bp.id.endsWith('0') || bp.id.endsWith('3') || bp.id.endsWith('7') || bp.id.endsWith('8') ? 1 : bp.id.endsWith('2') || bp.id.endsWith('5') ? 2 : 4),
    show_in_hero_banner: bp.placement === 'hero' || bp.placement === 'both',
    show_in_extra_2col:
      (bp.col_span ?? (bp.id.endsWith('2') || bp.id.endsWith('5') ? 2 : 4)) === 2 &&
      (bp.placement === 'inline' || bp.placement === 'both'),
    show_in_verified: bp.id === 'ad-seed-01' || bp.id === 'ad-seed-02' || bp.id === 'ad-seed-04',
    is_system_ad: bp.id === 'ad-seed-04',
    mobile_banner_url: bp.mobile_banner_url,
    web_banner_url: bp.web_banner_url,
    display_duration_sec: bp.display_duration_sec,
    starts_at: createdAt,
    expires_at: expiresAt,
    cost_usd: bp.cost_usd,
    currency: 'USD',
    billing_status: bp.billing_status,
    priority_weight: bp.priority_weight,
    target_category: bp.target_category,
    impressions_count: 0,
    clicks_count: 0,
    total_view_seconds: 0,
    is_active: true,
    notes: bp.notes,
    created_at: createdAt,
    updated_at: createdAt,
  }));
}

export function resolvePublicidadTargetSlug(
  ad: PublicidadAd,
  businesses: Business[],
): string {
  if (businesses.length === 0) return ad.business_slug;

  if (ad.business_id) {
    const byId = businesses.find((b) => b.id === ad.business_id);
    if (byId) return byId.slug;
  }

  const bySlug = businesses.find((b) => b.slug === ad.business_slug);
  if (bySlug) return bySlug.slug;

  const normAdName = ad.business_name.trim().toLowerCase();
  const byName = businesses.find((b) => {
    const bn = b.name.trim().toLowerCase();
    return bn === normAdName || bn.includes(normAdName) || normAdName.includes(bn);
  });
  if (byName) return byName.slug;

  if (ad.target_category) {
    const byCat =
      businesses.find((b) => b.category === ad.target_category && b.is_verified) ??
      businesses.find((b) => b.category === ad.target_category);
    if (byCat) return byCat.slug;
  }

  const verifiedFallback = businesses.find((b) => b.is_verified) ?? businesses[0];
  return verifiedFallback?.slug ?? ad.business_slug;
}

export function filterActivePublicidades(
  ads: PublicidadAd[],
  zoneId: string | undefined,
  placement: 'hero' | 'inline',
  nowMs: number = Date.now(),
): PublicidadAd[] {
  return ads
    .filter((ad) => {
      if (!ad.is_active) return false;
      if (zoneId && ad.zone_id && ad.zone_id !== zoneId && ad.zone_id !== 'all') return false;
      if (ad.placement !== 'both' && ad.placement !== placement) return false;
      const startMs = Date.parse(ad.starts_at);
      const expMs = Date.parse(ad.expires_at);
      if (!Number.isNaN(startMs) && nowMs < startMs) return false;
      if (!Number.isNaN(expMs) && nowMs > expMs) return false;
      return true;
    })
    .sort((a, b) => {
      const pa = a.priority_weight ?? 9999;
      const pb = b.priority_weight ?? 9999;
      if (pa !== pb) return pa - pb;
      const ca = Date.parse(a.created_at) || 0;
      const cb = Date.parse(b.created_at) || 0;
      if (cb !== ca) return cb - ca;
      return a.id.localeCompare(b.id);
    });
}

/**
 * Calcula posiciones aleatorias determinísticas entre cada 10 y 15 comercios
 * para intercalar banners publicitarios dentro de "Otros negocios".
 */
export function buildInlineAdMap(
  totalItems: number,
  inlineAds: PublicidadAd[],
  seedString: string,
): Map<number, PublicidadAd> {
  const result = new Map<number, PublicidadAd>();
  if (totalItems < 10 || inlineAds.length === 0) return result;

  let hash = 2166136261;
  for (let i = 0; i < seedString.length; i += 1) {
    hash ^= seedString.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  let cursor = 10 + (Math.abs(hash) % 6); // 10..15 inclusive
  let adIdx = Math.abs(hash >> 3) % inlineAds.length;
  let step = 1;

  while (cursor <= totalItems) {
    result.set(cursor - 1, inlineAds[adIdx % inlineAds.length]!);
    const nextGap = 10 + (Math.abs(hash + step * 31) % 6); // 10..15
    cursor += nextGap;
    adIdx += 1;
    step += 1;
  }

  return result;
}

export function resolvePublicidadBusiness(
  ad: PublicidadAd,
  businesses: Business[],
): Business | null {
  if (businesses.length === 0) return null;
  if (ad.business_id) {
    const byId = businesses.find((b) => b.id === ad.business_id);
    if (byId) return byId;
  }
  const bySlug = businesses.find((b) => b.slug === ad.business_slug);
  if (bySlug) return bySlug;

  const normAdName = ad.business_name.trim().toLowerCase();
  const byName = businesses.find((b) => {
    const bn = b.name.trim().toLowerCase();
    return bn === normAdName || bn.includes(normAdName) || normAdName.includes(bn);
  });
  if (byName) return byName;

  if (ad.target_category) {
    return (
      businesses.find((b) => b.category === ad.target_category && b.is_verified) ??
      businesses.find((b) => b.category === ad.target_category) ??
      null
    );
  }
  return null;
}

export type CommunityGridEntry =
  | { kind: 'business'; business: Business }
  | { kind: 'ad'; ad: PublicidadAd; colSpan: PublicidadColSpan; key: string };

/**
 * Construye una lista alineada a 4 columnas para "Otros negocios":
 * - Cada 10–15 comercios inserta publicidad.
 * - Si quedan 1 o 2 huecos en la fila actual, coloca una publicidad de 1 o 2 columnas
 *   para completar exactamente la fila de 4 sin dejar espacios vacíos.
 * - Si la fila ya está completa (múltiplo de 4), inserta un banner completo de 4 columnas.
 */
export function buildRowAlignedCommunityEntries(
  businesses: Business[],
  inlineAds: PublicidadAd[],
  seedString: string,
): CommunityGridEntry[] {
  const entries: CommunityGridEntry[] = [];
  if (businesses.length === 0) return entries;
  if (inlineAds.length === 0) {
    return businesses.map((business) => ({ kind: 'business', business }));
  }

  let hash = 2166136261;
  for (let i = 0; i < seedString.length; i += 1) {
    hash ^= seedString.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const pickAdBySpan = (span: PublicidadColSpan, offset: number): PublicidadAd => {
    const exact = inlineAds.filter((a) => (a.col_span ?? 4) === span);
    const pool = exact.length > 0 ? exact : inlineAds;
    return pool[Math.abs(offset) % pool.length]!;
  };

  let nextAdThreshold = 10 + (Math.abs(hash) % 6); // 10..15
  let sinceLastAd = 0;
  let colPos = 0;
  let adStep = 0;

  for (let i = 0; i < businesses.length; i += 1) {
    entries.push({ kind: 'business', business: businesses[i]! });
    colPos = (colPos + 1) % 4;
    sinceLastAd += 1;

    if (sinceLastAd >= nextAdThreshold) {
      const remaining = (4 - colPos) % 4;
      if (remaining === 0) {
        const ad4 = pickAdBySpan(4, hash + adStep);
        entries.push({ kind: 'ad', ad: ad4, colSpan: 4, key: `ad4-${i}-${ad4.id}` });
        colPos = 0;
        adStep += 1;
        sinceLastAd = 0;
        nextAdThreshold = 10 + (Math.abs(hash + adStep * 31) % 6);
      } else if (remaining === 1) {
        const ad1 = pickAdBySpan(1, hash + adStep);
        entries.push({ kind: 'ad', ad: ad1, colSpan: 1, key: `ad1-${i}-${ad1.id}` });
        colPos = 0;
        adStep += 1;
        sinceLastAd = 0;
        nextAdThreshold = 10 + (Math.abs(hash + adStep * 31) % 6);
      } else if (remaining === 2) {
        const ad2 = pickAdBySpan(2, hash + adStep);
        entries.push({ kind: 'ad', ad: ad2, colSpan: 2, key: `ad2-${i}-${ad2.id}` });
        colPos = 0;
        adStep += 1;
        sinceLastAd = 0;
        nextAdThreshold = 10 + (Math.abs(hash + adStep * 31) % 6);
      }
      // Si remaining === 3 (solo 1 item en la fila), esperamos a que se complete o llegue a remaining === 2/0
    }
  }

  // Si al final de la grilla quedaron 1, 2 o 3 espacios vacíos, completar la fila de 4
  const tailRemaining = (4 - colPos) % 4;
  if (tailRemaining === 1 && businesses.length >= 4) {
    const ad1 = pickAdBySpan(1, hash + adStep + 7);
    entries.push({ kind: 'ad', ad: ad1, colSpan: 1, key: `ad1-tail-${ad1.id}` });
  } else if (tailRemaining === 2 && businesses.length >= 4) {
    const ad2 = pickAdBySpan(2, hash + adStep + 7);
    entries.push({ kind: 'ad', ad: ad2, colSpan: 2, key: `ad2-tail-${ad2.id}` });
  } else if (tailRemaining === 3 && businesses.length >= 4) {
    const ad2 = pickAdBySpan(2, hash + adStep + 7);
    const ad1 = pickAdBySpan(1, hash + adStep + 8);
    entries.push({ kind: 'ad', ad: ad2, colSpan: 2, key: `ad2-tail-${ad2.id}` });
    entries.push({ kind: 'ad', ad: ad1, colSpan: 1, key: `ad1-tail-${ad1.id}` });
  }

  return entries;
}

export function createDefaultSectionBanners(): Record<PortalSectionKey, PortalSectionBanner> {
  const nowIso = new Date().toISOString();
  return {
    ofertas: {
      section_key: 'ofertas',
      title: 'OFERTAS CALIENTES HOY',
      subtitle: 'Promociones reales en tu zona · actualizadas hoy',
      badge_text: 'FLASH HOY',
      bg_image_url: SEED_AD_IMAGES.heroWeb,
      bg_color: '#c9340e',
      text_color: '#ffffff',
      is_active: true,
      updated_at: nowIso,
    },
    comercios: {
      section_key: 'comercios',
      title: 'NEGOCIOS RECOMENDADOS',
      subtitle: 'Locales verificados, con atención rápida y promos activas',
      badge_text: 'VERIFICADOS',
      bg_image_url: SEED_AD_IMAGES.heroMobile,
      bg_color: '#121417',
      text_color: '#ffffff',
      is_active: true,
      updated_at: nowIso,
    },
    otros_comercios: {
      section_key: 'otros_comercios',
      title: 'OTROS COMERCIOS EN LA ZONA',
      subtitle: 'Directorio comunitario por sector · reclama tu negocio para destacar',
      badge_text: '',
      bg_image_url: SEED_AD_IMAGES.inlineFeed,
      bg_color: '#2a2f38',
      text_color: '#ffffff',
      is_active: true,
      updated_at: nowIso,
    },
  };
}
