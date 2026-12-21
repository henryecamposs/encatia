import type {
  AiposLeadStatus,
  BusinessCategory,
  BusinessPlan,
  CatiaSector,
  DayKey,
  DynamicBusinessCategory,
  GeoAnchorType,
  GeoSector,
  GeoState,
  PaymentMethod,
  WeeklySchedule,
  ZoneConfig,
} from './types';

export const ENCATIA_SALES_WHATSAPP =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    (import.meta.env.VITE_ENCATIA_SALES_WHATSAPP as string | undefined)) ||
  '584147462136';

export function getConfiguredMasterPin(): string {
  const raw =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_MASTER_PIN as string | undefined)
      : undefined;
  return (raw ?? '').trim();
}

export function verifyMasterPin(candidatePin: string): boolean {
  const configured = getConfiguredMasterPin();
  if (!configured) return false;
  return candidatePin.trim() === configured;
}

export const AIPOS_EXPRESS_DEMO_URL = 'https://aipossuite.com/aipos-express';

export const TERMS_VERSION = '2026-11';

export const TERMS_ACCEPTANCE_CLAUSES: string[] = [
  '1. Naturaleza del Servicio: Directorio hiperlocal y canal de contacto directo entre clientes y comercios sin intermediación de pagos.',
  '2. Registro, Verificación y Gracia: Plan gratuito o pago con período de observación de 72 h; el sello Verificado se otorga tras validación de campo o documental.',
  '3. Publicación de Vitrina y Contacto: Autorizas la exhibición pública de tu vitrina, horarios, ubicación y contacto directo WhatsApp dentro de tu zona en esmasbarato.com.',
  '4. Moderación y Uso Responsable: Las ofertas y datos publicados deben ser reales y verificables; el sistema puede moderar contenido inexacto.',
];

export const CATIA_SECTORS: Array<{ value: CatiaSector; label: string; shortLabel: string }> = [
  { value: 'bulevar-catia', label: 'Bulevar de Catia', shortLabel: 'Bulevar' },
  { value: 'perez-bonalde', label: 'Pérez Bonalde', shortLabel: 'Pérez Bonalde' },
  { value: 'propatria', label: 'Propatria', shortLabel: 'Propatria' },
  { value: 'plaza-sucre', label: 'Plaza Sucre', shortLabel: 'Plaza Sucre' },
  { value: 'los-flores', label: 'Los Flores de Catia', shortLabel: 'Los Flores' },
  { value: 'alta-vista', label: 'Alta Vista', shortLabel: 'Alta Vista' },
  { value: 'los-magallanes', label: 'Los Magallanes', shortLabel: 'Magallanes' },
  { value: 'la-silsa', label: 'La Silsa', shortLabel: 'La Silsa' },
  { value: 'casalta', label: 'Casalta', shortLabel: 'Casalta' },
  { value: 'gramoven', label: 'Gramovén', shortLabel: 'Gramovén' },
  { value: 'gato-negro', label: 'Gato Negro', shortLabel: 'Gato Negro' },
  { value: 'ruperto-lugo', label: 'Ruperto Lugo', shortLabel: 'Ruperto Lugo' },
  { value: 'otro', label: 'Otro sector (especificar)', shortLabel: 'Otro' },
];

export const SUGGESTED_BUSINESS_TAGS: string[] = [
  '24 horas',
  'Atención inmediata',
  'Precios al mayor',
  'Repuestos originales',
  'Servicio a domicilio',
  'Garantía escrita',
  'Escaneo computarizado',
  'Recién horneado',
  'Corte clásico / degradado',
  'Reparación express',
];

export const SUGGESTED_EXTRA_FEATURES: string[] = [
  'Aire acondicionado',
  'Estacionamiento',
  'Wi-Fi para clientes',
  'Punto de venta',
  'Acepta divisas',
  'Acepta Cashea',
  'Delivery disponible',
  'Abierto 24 horas',
  'Atención por cita',
  'Acceso para silla de ruedas',
  'Envíos nacionales',
  'Facturación fiscal',
];

export const DEFAULT_BUSINESS_COVER_1X1 = '/brand/default-cover-1x1.png';

export const BUSINESS_CATEGORIES: Array<{
  value: BusinessCategory;
  label: string;
  shortLabel: string;
  fallbackImage: string;
}> = [
  {
    value: 'talleres',
    label: 'Talleres y Automotriz',
    shortLabel: 'Talleres',
    fallbackImage: DEFAULT_BUSINESS_COVER_1X1,
  },
  {
    value: 'barberias-estetica',
    label: 'Barberías y Estética',
    shortLabel: 'Barberías',
    fallbackImage: DEFAULT_BUSINESS_COVER_1X1,
  },
  {
    value: 'comida',
    label: 'Comida y Panaderías',
    shortLabel: 'Comida',
    fallbackImage: DEFAULT_BUSINESS_COVER_1X1,
  },
  {
    value: 'tecnicos-reparacion',
    label: 'Técnicos y Reparación',
    shortLabel: 'Técnicos',
    fallbackImage: DEFAULT_BUSINESS_COVER_1X1,
  },
  {
    value: 'repuestos',
    label: 'Repuestos y Ferretería',
    shortLabel: 'Repuestos',
    fallbackImage: DEFAULT_BUSINESS_COVER_1X1,
  },
  {
    value: 'hogar-servicios',
    label: 'Servicios del Hogar y Oficios',
    shortLabel: 'Oficios',
    fallbackImage: DEFAULT_BUSINESS_COVER_1X1,
  },
  {
    value: 'salud-farmacia',
    label: 'Salud y Farmacia',
    shortLabel: 'Salud',
    fallbackImage: DEFAULT_BUSINESS_COVER_1X1,
  },
  {
    value: 'comercio-general',
    label: 'Comercio y Tiendas',
    shortLabel: 'Tiendas',
    fallbackImage: DEFAULT_BUSINESS_COVER_1X1,
  },
];

export const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string }> = [
  { value: 'pago-movil', label: 'Pago Móvil' },
  { value: 'cashea', label: 'Cashea' },
  { value: 'punto', label: 'Punto de Venta' },
  { value: 'efectivo-usd', label: 'Efectivo $' },
  { value: 'efectivo-bs', label: 'Efectivo Bs' },
  { value: 'zelle', label: 'Zelle' },
  { value: 'binance', label: 'Binance' },
];

export const BUSINESS_PLANS: Record<
  BusinessPlan,
  {
    label: string;
    priceLabel: string;
    strikePriceLabel?: string;
    promoNote?: string;
    annualPriceLabel: string;
    annualStrikeLabel?: string;
    annualPromoNote?: string;
    monthlyPriceUsd: number;
    annualPriceUsd: number;
    maxActiveOffers: number;
    priorityBase: number;
    features: string[];
  }
> = {
  free: {
    label: 'Gratis',
    priceLabel: '$0 / mes',
    annualPriceLabel: '$0 / año',
    monthlyPriceUsd: 0,
    annualPriceUsd: 0,
    maxActiveOffers: 1,
    priorityBase: 50,
    features: [
      'Ficha en el directorio de Catia',
      'Botón de Chat Directo y WhatsApp',
      'Referencia zonal y horario en vivo',
      '1 oferta activa (sujeta a aprobación)',
    ],
  },
  comercio: {
    label: 'Comercio',
    priceLabel: '$3.90 / mes',
    strikePriceLabel: '$5/mes',
    promoNote: '3 primeros meses · Luego $5/mes',
    annualPriceLabel: '$49 / año',
    annualStrikeLabel: '$60/año',
    annualPromoNote: 'Paga anual y asegura tarifa fija ($4.08/mes)',
    monthlyPriceUsd: 5,
    annualPriceUsd: 49,
    maxActiveOffers: 4,
    priorityBase: 200,
    features: [
      'Vitrina completa con portfolio y servicios',
      'Hasta 4 ofertas activas simultáneas',
      'Métricas reales de vistas y clics WhatsApp',
      'Tarifa preferencial para AIPOS Express',
    ],
  },
  vip: {
    label: 'VIP',
    priceLabel: '$7.90 / mes',
    strikePriceLabel: '$15/mes',
    promoNote: '3 primeros meses · Luego $15/mes',
    annualPriceLabel: '$149 / año',
    annualStrikeLabel: '$180/año',
    annualPromoNote: 'Paga anual y ahorra sobre la tarifa de $15/mes',
    monthlyPriceUsd: 15,
    annualPriceUsd: 149,
    maxActiveOffers: 25,
    priorityBase: 500,
    features: [
      'Prioridad VIP en portada y tope de categoría',
      'Sello destacado VIP + ofertas ilimitadas',
      'Difusión prioritaria en canales enCatia',
      'Acceso preferencial a AIPOS Express + soporte',
    ],
  },
};

export const DAY_LABELS: Record<DayKey, string> = {
  mon: 'Lunes',
  tue: 'Martes',
  wed: 'Miércoles',
  thu: 'Jueves',
  fri: 'Viernes',
  sat: 'Sábado',
  sun: 'Domingo',
};

export const DAY_ORDER: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const DEFAULT_WEEKLY_SCHEDULE: WeeklySchedule = {
  mon: { open: '08:00', close: '18:00' },
  tue: { open: '08:00', close: '18:00' },
  wed: { open: '08:00', close: '18:00' },
  thu: { open: '08:00', close: '18:00' },
  fri: { open: '08:00', close: '18:00' },
  sat: { open: '08:30', close: '16:00' },
  sun: { open: '09:00', close: '13:00', closed: true },
};

export const AIPOS_LEAD_STATUS_LABELS: Record<AiposLeadStatus, string> = {
  nuevo: 'Nuevo',
  contactado: 'Contactado',
  demo_agendada: 'Demo agendada',
  activo: 'Activo en AIPOS',
  descartado: 'Descartado',
};

export function getSectorLabel(sector: CatiaSector, customSector?: string): string {
  if (sector === 'otro' && customSector?.trim()) return customSector.trim();
  return CATIA_SECTORS.find((s) => s.value === sector)?.label ?? sector;
}

export function getSectorShortLabel(sector: CatiaSector, customSector?: string): string {
  if (sector === 'otro' && customSector?.trim()) return customSector.trim();
  return CATIA_SECTORS.find((s) => s.value === sector)?.shortLabel ?? sector;
}

let dynamicCategoriesRegistry: DynamicBusinessCategory[] = [];

export function setDynamicCategoriesRegistry(categories: DynamicBusinessCategory[]): void {
  dynamicCategoriesRegistry = categories;
}

export function getMergedBusinessCategories(
  dynamicList?: DynamicBusinessCategory[],
): Array<{
  value: BusinessCategory;
  label: string;
  shortLabel: string;
  fallbackImage: string;
  usageCount?: number;
}> {
  const sourceList = dynamicList ?? dynamicCategoriesRegistry;
  type MergedCategory = {
    value: BusinessCategory;
    label: string;
    shortLabel: string;
    fallbackImage: string;
    usageCount?: number;
  };
  const bySlug = new Map<string, MergedCategory>();

  for (const base of BUSINESS_CATEGORIES) {
    bySlug.set(base.value, { ...base });
  }
  for (const dyn of sourceList) {
    if (!dyn?.slug || dyn.is_active === false) continue;
    const prev = bySlug.get(dyn.slug);
    bySlug.set(dyn.slug, {
      value: dyn.slug,
      label: dyn.label || prev?.label || humanizeCategorySlug(dyn.slug),
      shortLabel: dyn.short_label || prev?.shortLabel || humanizeCategorySlug(dyn.slug),
      fallbackImage: dyn.fallback_image || prev?.fallbackImage || DEFAULT_BUSINESS_COVER_1X1,
      usageCount: dyn.usage_count ?? prev?.usageCount,
    });
  }

  // Deduplicar categorías que representan el mismo rubro (ej. "abogado" y "abogados" con igual etiqueta)
  const normalizeKey = (raw: string) =>
    raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  const byLabel = new Map<string, MergedCategory>();
  for (const cat of bySlug.values()) {
    const key = `${normalizeKey(cat.label)}|${normalizeKey(cat.shortLabel)}`;
    const existing = byLabel.get(key);
    if (!existing || (cat.usageCount ?? 0) > (existing.usageCount ?? 0)) {
      byLabel.set(key, cat);
    }
  }

  // Primero los rubros con uso real en la zona (mayor a menor), luego el resto por etiqueta
  return Array.from(byLabel.values()).sort((a, b) => {
    const usageDiff = (b.usageCount ?? 0) - (a.usageCount ?? 0);
    if (usageDiff !== 0) return usageDiff;
    return a.label.localeCompare(b.label, 'es');
  });
}

export function slugifyBusinessCategory(rawName: string): string {
  const clean = rawName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/^-+|-+$/g, '');
  return clean || 'comercio-general';
}

export function humanizeCategorySlug(slug: string): string {
  const clean = slug.replace(/-/g, ' ').trim();
  if (!clean) return 'Comercio Local';
  return clean.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getCategoryLabel(
  category: BusinessCategory,
  dynamicList?: DynamicBusinessCategory[],
): string {
  const merged = getMergedBusinessCategories(dynamicList);
  return merged.find((c) => c.value === category)?.label ?? humanizeCategorySlug(category);
}

export function getCategoryShortLabel(
  category: BusinessCategory,
  dynamicList?: DynamicBusinessCategory[],
): string {
  const merged = getMergedBusinessCategories(dynamicList);
  return merged.find((c) => c.value === category)?.shortLabel ?? humanizeCategorySlug(category);
}

export function getCategoryFallbackImage(
  category: BusinessCategory,
  dynamicList?: DynamicBusinessCategory[],
): string {
  const merged = getMergedBusinessCategories(dynamicList);
  return (
    merged.find((c) => c.value === category)?.fallbackImage ??
    BUSINESS_CATEGORIES[0]!.fallbackImage
  );
}

export function getPaymentLabel(method: PaymentMethod): string {
  return PAYMENT_METHODS.find((m) => m.value === method)?.label ?? method;
}

export const DEFAULT_HUB_PAYMENT_INFO = {
  holder_name: 'dPana Soft / enCatia Hub',
  holder_id: 'J-50123456-0',
  pago_movil_bank: 'Banesco (0134)',
  pago_movil_phone: '0414-7462136',
  zelle_email: 'pagos@dpana.com.ve',
  binance_id: 'dPanaPay-VE',
};

export const GEO_ANCHOR_TYPE_LABELS: Record<GeoAnchorType, string> = {
  METRO: 'Estación de Metro / Transporte',
  PLAZA: 'Plaza / Parque Histórico',
  MALL: 'Centro Comercial',
  RETAIL_CHAIN: 'Tienda Ancla / Cadena Comercial',
  BANK: 'Agencia Bancaria',
  HOSPITAL: 'Hospital / Clínica',
  UNIVERSITY: 'Universidad / Instituto',
  TERMINAL: 'Terminal de Pasajeros / Aeropuerto',
  MARKET: 'Mercado Municipal / Popular',
  PUBLIC_OFFICE: 'Sede Pública / Registro',
  LANDMARK: 'Punto de Referencia Local',
};

export const EMPTY_STATE_PLACEHOLDER: GeoState = {
  id: '',
  slug: 'venezuela',
  name: 'Venezuela',
  display_city: 'Venezuela',
  iso_region: 'VE',
  status: 'active',
  center_lat: 10.4806,
  center_lng: -66.9036,
  sort_order: 0,
};

export const EMPTY_ZONE_PLACEHOLDER: ZoneConfig = {
  id: '',
  state_id: '',
  slug: '',
  domain: 'esmasbarato.com',
  name: 'esmasbarato.com',
  short_name: 'Venezuela',
  city: 'Venezuela',
  state: 'Venezuela',
  iso_region: 'VE',
  badge_count_label: '',
  status: 'active',
  is_state_active: true,
  sectors: [],
  center_lat: 10.4806,
  center_lng: -66.9036,
  bounds: { north: 10.6, south: 10.3, east: -66.7, west: -67.0 },
  payment_info: DEFAULT_HUB_PAYMENT_INFO,
};

export const DEFAULT_GEO_STATES: GeoState[] = [
  {
    id: 'state-distrito-capital',
    slug: 'caracas',
    name: 'Distrito Capital',
    display_city: 'Caracas',
    iso_region: 'VE-A',
    subdomain: 'encaracas.esmasbarato.com',
    alt_domains: ['encaracas.dpana.com.ve', 'encaracas.com'],
    seo_keywords: ['encaracas', 'comercios en caracas', 'ofertas en caracas', 'talleres en caracas', 'cashea caracas'],
    seo_description: 'Directorio comercial de Caracas (enCaracas): ofertas hoy, talleres, tiendas verificadas, Cashea y Pago Móvil por zonas, sectores y puntos de referencia.',
    status: 'active',
    center_lat: 10.5,
    center_lng: -66.9167,
    sort_order: 10,
  },
  {
    id: 'state-la-guaira',
    slug: 'la-guaira',
    name: 'La Guaira',
    display_city: 'La Guaira',
    iso_region: 'VE-X',
    subdomain: 'enlaguaira.esmasbarato.com',
    alt_domains: ['enlaguaira.dpana.com.ve'],
    seo_keywords: ['enlaguaira', 'enmaiquetia', 'comercios en la guaira', 'catia la mar', 'macuto', 'caraballeda'],
    seo_description: 'Comercios, talleres, restaurantes y ofertas verificadas en La Guaira, Maiquetía, Catia La Mar, Macuto y Caraballeda.',
    status: 'active',
    center_lat: 10.599,
    center_lng: -66.933,
    sort_order: 20,
  },
  {
    id: 'state-miranda',
    slug: 'miranda',
    name: 'Miranda',
    display_city: 'Miranda / Este de Caracas',
    iso_region: 'VE-M',
    subdomain: 'enmiranda.esmasbarato.com',
    seo_keywords: ['enmiranda', 'enchacao', 'enpetare', 'los teques', 'guarenas', 'guatire', 'baruta', 'las mercedes'],
    seo_description: 'Directorio hiperlocal en Miranda: Chacao, Petare, Baruta, El Hatillo, Altos Mirandinos, Guarenas, Guatire y Valles del Tuy.',
    status: 'pending',
    center_lat: 10.4806,
    center_lng: -66.8036,
    sort_order: 30,
  },
  {
    id: 'state-zulia',
    slug: 'zulia',
    name: 'Zulia',
    display_city: 'Maracaibo',
    iso_region: 'VE-V',
    subdomain: 'enzulia.esmasbarato.com',
    seo_keywords: ['enzulia', 'enmaracaibo', 'comercios en maracaibo', 'san francisco zulia', 'cabimas', 'ciudad ojeda'],
    seo_description: 'Ofertas, repuestos, clínicas y comercios verificados en Maracaibo, San Francisco, Cabimas y Costa Oriental del Lago.',
    status: 'inactive',
    center_lat: 10.6545,
    center_lng: -71.6406,
    sort_order: 40,
  },
  {
    id: 'state-carabobo',
    slug: 'carabobo',
    name: 'Carabobo',
    display_city: 'Valencia',
    iso_region: 'VE-G',
    subdomain: 'encarabobo.esmasbarato.com',
    seo_keywords: ['encarabobo', 'envalencia', 'comercios en valencia', 'naguanagua', 'san diego carabobo', 'puerto cabello'],
    seo_description: 'Directorio comercial de Valencia, Naguanagua, San Diego y Puerto Cabello con ofertas del día y atención directa.',
    status: 'inactive',
    center_lat: 10.162,
    center_lng: -68.0077,
    sort_order: 50,
  },
  {
    id: 'state-lara',
    slug: 'lara',
    name: 'Lara',
    display_city: 'Barquisimeto',
    iso_region: 'VE-K',
    subdomain: 'enlara.esmasbarato.com',
    seo_keywords: ['enlara', 'enbarquisimeto', 'comercios en barquisimeto', 'cabudare', 'carora'],
    seo_description: 'Comercios, talleres y mayoristas verificados en Barquisimeto, Cabudare y Carora.',
    status: 'inactive',
    center_lat: 10.0678,
    center_lng: -69.3474,
    sort_order: 60,
  },
  {
    id: 'state-aragua',
    slug: 'aragua',
    name: 'Aragua',
    display_city: 'Maracay',
    iso_region: 'VE-D',
    subdomain: 'enaragua.esmasbarato.com',
    seo_keywords: ['enaragua', 'enmaracay', 'comercios en maracay', 'turmero', 'cagua', 'la victoria aragua'],
    seo_description: 'Guía comercial hiperlocal de Maracay, Las Delicias, Turmero, Cagua y La Victoria.',
    status: 'inactive',
    center_lat: 10.2469,
    center_lng: -67.5958,
    sort_order: 70,
  },
  {
    id: 'state-anzoategui',
    slug: 'anzoategui',
    name: 'Anzoátegui',
    display_city: 'Barcelona / Lechería / Puerto La Cruz',
    iso_region: 'VE-B',
    subdomain: 'enanzoategui.esmasbarato.com',
    seo_keywords: ['enanzoategui', 'enlecheria', 'puerto la cruz', 'barcelona anzoategui', 'el tigre'],
    seo_description: 'Ofertas y comercios en Lechería, Puerto La Cruz, Barcelona y El Tigre.',
    status: 'inactive',
    center_lat: 10.2146,
    center_lng: -64.6328,
    sort_order: 80,
  },
  {
    id: 'state-bolivar',
    slug: 'bolivar',
    name: 'Bolívar',
    display_city: 'Ciudad Guayana / Puerto Ordaz',
    iso_region: 'VE-F',
    subdomain: 'enbolivar.esmasbarato.com',
    seo_keywords: ['enbolivar', 'enpuertoordaz', 'san felix', 'ciudad guayana', 'ciudad bolivar'],
    seo_description: 'Directorio comercial de Puerto Ordaz, San Félix y Ciudad Bolívar.',
    status: 'inactive',
    center_lat: 8.3114,
    center_lng: -62.7116,
    sort_order: 90,
  },
  {
    id: 'state-tachira',
    slug: 'tachira',
    name: 'Táchira',
    display_city: 'San Cristóbal',
    iso_region: 'VE-S',
    subdomain: 'entachira.esmasbarato.com',
    seo_keywords: ['entachira', 'ensancristobal', 'comercios en san cristobal', 'tariba', 'san antonio del tachira'],
    seo_description: 'Comercios, repuestos y servicios verificados en San Cristóbal, Barrio Obrero, Táriba y frontera.',
    status: 'inactive',
    center_lat: 7.7669,
    center_lng: -72.225,
    sort_order: 100,
  },
  {
    id: 'state-merida',
    slug: 'merida',
    name: 'Mérida',
    display_city: 'Mérida',
    iso_region: 'VE-L',
    subdomain: 'enmerida.esmasbarato.com',
    seo_keywords: ['enmerida', 'comercios en merida', 'ejido', 'el vigia'],
    seo_description: 'Guía comercial y turística de Mérida, Las Américas, Ejido y El Vigía.',
    status: 'inactive',
    center_lat: 8.5897,
    center_lng: -71.1561,
    sort_order: 110,
  },
  {
    id: 'state-nueva-esparta',
    slug: 'nueva-esparta',
    name: 'Nueva Esparta',
    display_city: 'Isla de Margarita',
    iso_region: 'VE-O',
    subdomain: 'enmargarita.esmasbarato.com',
    alt_domains: ['ennuevaesparta.esmasbarato.com'],
    seo_keywords: ['enmargarita', 'porlamar', 'pampatar', 'juan griego', 'comercios en margarita'],
    seo_description: 'Comercios libres de puerto, tiendas, restaurantes y servicios en Porlamar, Pampatar y La Asunción.',
    status: 'inactive',
    center_lat: 10.9971,
    center_lng: -63.9113,
    sort_order: 120,
  },
  {
    id: 'state-falcon',
    slug: 'falcon',
    name: 'Falcón',
    display_city: 'Coro / Punto Fijo',
    iso_region: 'VE-I',
    subdomain: 'enfalcon.esmasbarato.com',
    seo_keywords: ['enfalcon', 'punto fijo', 'coro', 'tucacas', 'chichiriviche'],
    seo_description: 'Directorio comercial de Punto Fijo, Coro y la Costa Oriental de Falcón.',
    status: 'inactive',
    center_lat: 11.4045,
    center_lng: -69.6734,
    sort_order: 130,
  },
  {
    id: 'state-monagas',
    slug: 'monagas',
    name: 'Monagas',
    display_city: 'Maturín',
    iso_region: 'VE-N',
    subdomain: 'enmonagas.esmasbarato.com',
    seo_keywords: ['enmonagas', 'enmaturin', 'comercios en maturin', 'tipuro'],
    seo_description: 'Comercios, talleres petroleros y tiendas verificadas en Maturín y Tipuro.',
    status: 'inactive',
    center_lat: 9.7457,
    center_lng: -63.1832,
    sort_order: 140,
  },
  {
    id: 'state-sucre',
    slug: 'sucre',
    name: 'Sucre',
    display_city: 'Cumaná / Carúpano',
    iso_region: 'VE-R',
    subdomain: 'ensucre.esmasbarato.com',
    seo_keywords: ['ensucre', 'cumana', 'carupano', 'comercios en cumana'],
    seo_description: 'Guía comercial de Cumaná y Carúpano con ofertas activas y contacto directo.',
    status: 'inactive',
    center_lat: 10.4539,
    center_lng: -64.1826,
    sort_order: 150,
  },
  {
    id: 'state-portuguesa',
    slug: 'portuguesa',
    name: 'Portuguesa',
    display_city: 'Acarigua - Araure / Guanare',
    iso_region: 'VE-P',
    subdomain: 'enportuguesa.esmasbarato.com',
    seo_keywords: ['enportuguesa', 'acarigua', 'araure', 'guanare', 'repuestos agricolas'],
    seo_description: 'Directorio agroindustrial y comercial de Acarigua, Araure y Guanare.',
    status: 'inactive',
    center_lat: 9.5547,
    center_lng: -69.1956,
    sort_order: 160,
  },
  {
    id: 'state-barinas',
    slug: 'barinas',
    name: 'Barinas',
    display_city: 'Barinas',
    iso_region: 'VE-E',
    subdomain: 'enbarinas.esmasbarato.com',
    seo_keywords: ['enbarinas', 'alto barinas', 'comercios en barinas', 'socopo'],
    seo_description: 'Tiendas, agrocomercios, talleres y ofertas en Alto Barinas, Centro y Socopó.',
    status: 'inactive',
    center_lat: 8.6226,
    center_lng: -70.2075,
    sort_order: 170,
  },
  {
    id: 'state-guarico',
    slug: 'guarico',
    name: 'Guárico',
    display_city: 'San Juan de los Morros / Calabozo',
    iso_region: 'VE-J',
    subdomain: 'enguarico.esmasbarato.com',
    seo_keywords: ['enguarico', 'san juan de los morros', 'calabozo', 'valle de la pascua'],
    seo_description: 'Directorio comercial de San Juan de los Morros, Valle de la Pascua y Calabozo.',
    status: 'inactive',
    center_lat: 9.9115,
    center_lng: -67.3538,
    sort_order: 180,
  },
  {
    id: 'state-trujillo',
    slug: 'trujillo',
    name: 'Trujillo',
    display_city: 'Valera / Trujillo',
    iso_region: 'VE-T',
    subdomain: 'entrujillo.esmasbarato.com',
    seo_keywords: ['entrujillo', 'valera', 'comercios en valera', 'bocono'],
    seo_description: 'Comercios, mayoristas y talleres verificados en Valera, Trujillo y Boconó.',
    status: 'inactive',
    center_lat: 9.3178,
    center_lng: -70.6036,
    sort_order: 190,
  },
  {
    id: 'state-yaracuy',
    slug: 'yaracuy',
    name: 'Yaracuy',
    display_city: 'San Felipe / Yaritagua',
    iso_region: 'VE-U',
    subdomain: 'enyaracuy.esmasbarato.com',
    seo_keywords: ['enyaracuy', 'san felipe yaracuy', 'independencia', 'yaritagua', 'chivacoa'],
    seo_description: 'Guía comercial de San Felipe, Independencia, Yaritagua y Chivacoa.',
    status: 'inactive',
    center_lat: 10.3399,
    center_lng: -68.7425,
    sort_order: 200,
  },
  {
    id: 'state-apure',
    slug: 'apure',
    name: 'Apure',
    display_city: 'San Fernando de Apure',
    iso_region: 'VE-C',
    subdomain: 'enapure.esmasbarato.com',
    seo_keywords: ['enapure', 'san fernando de apure', 'guasdualito'],
    seo_description: 'Directorio de comercios, repuestos y servicios en San Fernando de Apure y Guasdualito.',
    status: 'inactive',
    center_lat: 7.8878,
    center_lng: -67.4724,
    sort_order: 210,
  },
  {
    id: 'state-cojedes',
    slug: 'cojedes',
    name: 'Cojedes',
    display_city: 'San Carlos / Tinaquillo',
    iso_region: 'VE-H',
    subdomain: 'encojedes.esmasbarato.com',
    seo_keywords: ['encojedes', 'san carlos cojedes', 'tinaquillo'],
    seo_description: 'Comercios, ferreterías y talleres en San Carlos y Tinaquillo.',
    status: 'inactive',
    center_lat: 9.6612,
    center_lng: -68.5827,
    sort_order: 220,
  },
  {
    id: 'state-delta-amacuro',
    slug: 'delta-amacuro',
    name: 'Delta Amacuro',
    display_city: 'Tucupita',
    iso_region: 'VE-Y',
    subdomain: 'endelta.esmasbarato.com',
    alt_domains: ['endeltaamacuro.esmasbarato.com'],
    seo_keywords: ['endelta', 'tucupita', 'comercios en tucupita'],
    seo_description: 'Directorio comercial y de servicios fluviales/urbanos en Tucupita, Delta Amacuro.',
    status: 'inactive',
    center_lat: 9.0581,
    center_lng: -62.05,
    sort_order: 230,
  },
  {
    id: 'state-amazonas',
    slug: 'amazonas',
    name: 'Amazonas',
    display_city: 'Puerto Ayacucho',
    iso_region: 'VE-Z',
    subdomain: 'enamazonas.esmasbarato.com',
    seo_keywords: ['enamazonas', 'puerto ayacucho', 'comercios en puerto ayacucho'],
    seo_description: 'Comercios, suministros, turismo y servicios verificados en Puerto Ayacucho, Amazonas.',
    status: 'inactive',
    center_lat: 5.6639,
    center_lng: -67.6236,
    sort_order: 240,
  },
];

export const INACTIVE_VENEZUELA_STATES: string[] = DEFAULT_GEO_STATES.filter(
  (s) => s.status === 'inactive',
).map((s) => s.name);

/**
 * Maestro Relacional de Zonas del Hub esmasbarato.com / dPana (vinculadas por state_id).
 */
export const DEFAULT_ZONES: ZoneConfig[] = [
  {
    id: 'zone-catia',
    state_id: 'state-distrito-capital',
    slug: 'catia',
    domain: 'encatia.esmasbarato.com',
    alt_domains: ['encatia.dpana.com.ve', 'encatia.com', 'www.encatia.com', 'localhost', '127.0.0.1'],
    name: 'enCatia',
    short_name: 'Catia',
    city: 'Caracas',
    state: 'Distrito Capital',
    logo_url: '/brand/encatia-light.svg',
    badge_count_label: '+100',
    status: 'active',
    is_state_active: true,
    sectors: CATIA_SECTORS,
    center_lat: 10.515,
    center_lng: -66.942,
    bounds: {
      north: 10.534,
      south: 10.494,
      east: -66.918,
      west: -66.972,
    },
    payment_info: DEFAULT_HUB_PAYMENT_INFO,
  },
  {
    id: 'zone-el-silencio',
    state_id: 'state-distrito-capital',
    slug: 'el-silencio',
    domain: 'enelsilencio.esmasbarato.com',
    alt_domains: ['enelsilencio.dpana.com.ve', 'enelsilencio.com'],
    name: 'enElSilencio',
    short_name: 'El Silencio',
    city: 'Caracas',
    state: 'Distrito Capital',
    logo_url: '/brand/enelsilencio-light.svg',
    badge_count_label: '+100',
    status: 'inactive',
    is_state_active: true,
    sectors: [
      { value: 'centro', label: 'Centro / Torres de El Silencio', shortLabel: 'Centro' },
      { value: 'capitolio', label: 'Capitolio / La Hoyada', shortLabel: 'Capitolio' },
      { value: 'san-juan', label: 'San Juan', shortLabel: 'San Juan' },
      { value: 'otro', label: 'Otro sector', shortLabel: 'Otro' },
    ],
    center_lat: 10.505,
    center_lng: -66.918,
    bounds: {
      north: 10.52,
      south: 10.49,
      east: -66.9,
      west: -66.935,
    },
    payment_info: DEFAULT_HUB_PAYMENT_INFO,
  },
  {
    id: 'zone-el-valle',
    state_id: 'state-distrito-capital',
    slug: 'el-valle',
    domain: 'enelvalle.esmasbarato.com',
    alt_domains: ['enelvalle.dpana.com.ve', 'enelvalle.com'],
    name: 'enElValle',
    short_name: 'El Valle',
    city: 'Caracas',
    state: 'Distrito Capital',
    logo_url: '/brand/enelvalle-light.svg',
    badge_count_label: '+50',
    status: 'pending',
    is_state_active: true,
    sectors: [
      { value: 'los-jardines', label: 'Los Jardines del Valle', shortLabel: 'Los Jardines' },
      { value: 'coche', label: 'Coche', shortLabel: 'Coche' },
      { value: 'longaray', label: 'Longaray', shortLabel: 'Longaray' },
      { value: 'otro', label: 'Otro sector', shortLabel: 'Otro' },
    ],
    center_lat: 10.464,
    center_lng: -66.906,
    bounds: {
      north: 10.482,
      south: 10.442,
      east: -66.885,
      west: -66.932,
    },
    payment_info: DEFAULT_HUB_PAYMENT_INFO,
  },
  {
    id: 'zone-petare',
    state_id: 'state-distrito-capital',
    slug: 'petare',
    domain: 'enpetare.esmasbarato.com',
    alt_domains: ['enpetare.dpana.com.ve', 'enpetare.com'],
    name: 'enPetare',
    short_name: 'Petare',
    city: 'Caracas',
    state: 'Distrito Capital',
    logo_url: '/brand/enpetare-light.svg',
    badge_count_label: '+100',
    status: 'inactive',
    is_state_active: true,
    sectors: [
      { value: 'redoma', label: 'Redoma de Petare', shortLabel: 'Redoma' },
      { value: 'la-california', label: 'La California Norte/Sur', shortLabel: 'La California' },
      { value: 'palo-verde', label: 'Palo Verde', shortLabel: 'Palo Verde' },
      { value: 'otro', label: 'Otro sector', shortLabel: 'Otro' },
    ],
    center_lat: 10.478,
    center_lng: -66.809,
    bounds: {
      north: 10.495,
      south: 10.46,
      east: -66.78,
      west: -66.835,
    },
    payment_info: DEFAULT_HUB_PAYMENT_INFO,
  },
  {
    id: 'zone-chacao',
    state_id: 'state-distrito-capital',
    slug: 'chacao',
    domain: 'enchacao.esmasbarato.com',
    alt_domains: ['enchacao.dpana.com.ve', 'enchacao.com'],
    name: 'enChacao',
    short_name: 'Chacao',
    city: 'Caracas',
    state: 'Distrito Capital',
    logo_url: '/brand/enchacao-light.svg',
    badge_count_label: '+100',
    status: 'inactive',
    is_state_active: true,
    sectors: [
      { value: 'casco-chacao', label: 'Casco de Chacao', shortLabel: 'Casco' },
      { value: 'los-palos-grandes', label: 'Los Palos Grandes', shortLabel: 'Palos Grandes' },
      { value: 'el-rosal', label: 'El Rosal', shortLabel: 'El Rosal' },
      { value: 'otro', label: 'Otro sector', shortLabel: 'Otro' },
    ],
    center_lat: 10.496,
    center_lng: -66.853,
    bounds: {
      north: 10.512,
      south: 10.48,
      east: -66.835,
      west: -66.872,
    },
    payment_info: DEFAULT_HUB_PAYMENT_INFO,
  },
  {
    id: 'zone-el-cafetal',
    state_id: 'state-miranda',
    slug: 'el-cafetal',
    domain: 'enelcafetal.esmasbarato.com',
    alt_domains: ['elcafetal.esmasbarato.com', 'enelcafetal.dpana.com.ve'],
    name: 'enElCafetal',
    short_name: 'El Cafetal',
    city: 'Caracas',
    state: 'Miranda',
    logo_url: '/brand/esmasbarato-light.svg',
    badge_count_label: '+100',
    status: 'active',
    is_state_active: true,
    sectors: [
      { value: 'boulevard-cafetal', label: 'Boulevard de El Cafetal', shortLabel: 'Boulevard' },
      { value: 'santa-paula', label: 'Santa Paula', shortLabel: 'Santa Paula' },
      { value: 'cumbres-de-curumo', label: 'Cumbres de Curumo', shortLabel: 'Curumo' },
      { value: 'santa-clara', label: 'Santa Clara', shortLabel: 'Santa Clara' },
      { value: 'otro', label: 'Otro sector', shortLabel: 'Otro' },
    ],
    center_lat: 10.466,
    center_lng: -66.831,
    bounds: {
      north: 10.482,
      south: 10.45,
      east: -66.812,
      west: -66.85,
    },
    payment_info: DEFAULT_HUB_PAYMENT_INFO,
  },
  {
    id: 'zone-las-mercedes',
    state_id: 'state-miranda',
    slug: 'las-mercedes',
    domain: 'enlasmercedes.esmasbarato.com',
    alt_domains: ['lasmercedes.esmasbarato.com', 'enlasmercedes.dpana.com.ve'],
    name: 'enLasMercedes',
    short_name: 'Las Mercedes',
    city: 'Caracas',
    state: 'Miranda',
    logo_url: '/brand/esmasbarato-light.svg',
    badge_count_label: '+100',
    status: 'active',
    is_state_active: true,
    sectors: [
      { value: 'calle-paris', label: 'Calle París', shortLabel: 'Calle París' },
      { value: 'calle-madrid', label: 'Calle Madrid', shortLabel: 'Calle Madrid' },
      { value: 'av-principal-las-mercedes', label: 'Av. Principal de Las Mercedes', shortLabel: 'Av. Principal' },
      { value: 'tolon', label: 'Tolón / Paseo Las Mercedes', shortLabel: 'Tolón' },
      { value: 'otro', label: 'Otro sector', shortLabel: 'Otro' },
    ],
    center_lat: 10.481,
    center_lng: -66.859,
    bounds: {
      north: 10.494,
      south: 10.468,
      east: -66.842,
      west: -66.876,
    },
    payment_info: DEFAULT_HUB_PAYMENT_INFO,
  },
  {
    id: 'zone-maiquetia',
    state_id: 'state-la-guaira',
    slug: 'maiquetia',
    domain: 'enmaiquetia.esmasbarato.com',
    alt_domains: ['enmaiquetia.dpana.com.ve', 'enmaiquetia.com', 'enlaguaira.dpana.com.ve', 'enlaguaira.com'],
    name: 'enMaiquetia',
    short_name: 'Maiquetía',
    city: 'La Guaira',
    state: 'La Guaira',
    logo_url: '/brand/enmaiquetia-light.svg',
    badge_count_label: '+100',
    status: 'active',
    is_state_active: true,
    sectors: [
      { value: 'maiquetia-centro', label: 'Maiquetía Centro', shortLabel: 'Maiquetía' },
      { value: 'catia-la-mar', label: 'Catia La Mar', shortLabel: 'Catia La Mar' },
      { value: 'macuto', label: 'Macuto', shortLabel: 'Macuto' },
      { value: 'caraballeda', label: 'Caraballeda', shortLabel: 'Caraballeda' },
      { value: 'otro', label: 'Otro sector', shortLabel: 'Otro' },
    ],
    center_lat: 10.599,
    center_lng: -66.933,
    bounds: {
      north: 10.625,
      south: 10.575,
      east: -66.84,
      west: -67.04,
    },
    payment_info: DEFAULT_HUB_PAYMENT_INFO,
  },
];

export const DEFAULT_GEO_SECTORS: GeoSector[] = [
  { id: 'sec-catia-perez-bonalde', zone_id: 'zone-catia', slug: 'perez-bonalde', name: 'Pérez Bonalde', short_label: 'Pérez Bonalde', center_lat: 10.5119, center_lng: -66.9445, bounds: { north: 10.5155, south: 10.5085, east: -66.9405, west: -66.9485 }, is_active: true },
  { id: 'sec-catia-plaza-sucre', zone_id: 'zone-catia', slug: 'plaza-sucre', name: 'Plaza Sucre', short_label: 'Plaza Sucre', center_lat: 10.5144, center_lng: -66.9422, bounds: { north: 10.518, south: 10.5115, east: -66.9385, west: -66.9455 }, is_active: true },
  { id: 'sec-catia-bulevar', zone_id: 'zone-catia', slug: 'bulevar-catia', name: 'Bulevar de Catia', short_label: 'Bulevar', center_lat: 10.5132, center_lng: -66.9433, bounds: { north: 10.5162, south: 10.5105, east: -66.9398, west: -66.9468 }, is_active: true },
  { id: 'sec-catia-propatria', zone_id: 'zone-catia', slug: 'propatria', name: 'Propatria', short_label: 'Propatria', center_lat: 10.5067, center_lng: -66.9522, bounds: { north: 10.5105, south: 10.503, east: -66.948, west: -66.9565 }, is_active: true },
  { id: 'sec-catia-los-flores', zone_id: 'zone-catia', slug: 'los-flores', name: 'Los Flores de Catia', short_label: 'Los Flores', center_lat: 10.5175, center_lng: -66.939, bounds: { north: 10.521, south: 10.5145, east: -66.935, west: -66.9425 }, is_active: true },
  { id: 'sec-catia-alta-vista', zone_id: 'zone-catia', slug: 'alta-vista', name: 'Alta Vista', short_label: 'Alta Vista', center_lat: 10.5192, center_lng: -66.945, bounds: { north: 10.523, south: 10.5155, east: -66.941, west: -66.949 }, is_active: true },
  { id: 'sec-catia-magallanes', zone_id: 'zone-catia', slug: 'los-magallanes', name: 'Los Magallanes', short_label: 'Magallanes', center_lat: 10.5148, center_lng: -66.9535, bounds: { north: 10.5185, south: 10.511, east: -66.9495, west: -66.9575 }, is_active: true },
  { id: 'sec-catia-la-silsa', zone_id: 'zone-catia', slug: 'la-silsa', name: 'La Silsa', short_label: 'La Silsa', center_lat: 10.5055, center_lng: -66.938, bounds: { north: 10.509, south: 10.502, east: -66.934, west: -66.942 }, is_active: true },
  { id: 'sec-catia-casalta', zone_id: 'zone-catia', slug: 'casalta', name: 'Casalta', short_label: 'Casalta', center_lat: 10.502, center_lng: -66.956, bounds: { north: 10.5055, south: 10.4985, east: -66.952, west: -66.96 }, is_active: true },
  { id: 'sec-catia-gramoven', zone_id: 'zone-catia', slug: 'gramoven', name: 'Gramovén', short_label: 'Gramovén', center_lat: 10.522, center_lng: -66.9565, bounds: { north: 10.526, south: 10.518, east: -66.952, west: -66.961 }, is_active: true },
  { id: 'sec-catia-gato-negro', zone_id: 'zone-catia', slug: 'gato-negro', name: 'Gato Negro', short_label: 'Gato Negro', center_lat: 10.5125, center_lng: -66.9345, bounds: { north: 10.516, south: 10.509, east: -66.9305, west: -66.9385 }, is_active: true },
  { id: 'sec-catia-ruperto-lugo', zone_id: 'zone-catia', slug: 'ruperto-lugo', name: 'Ruperto Lugo', short_label: 'Ruperto Lugo', center_lat: 10.5165, center_lng: -66.932, bounds: { north: 10.52, south: 10.513, east: -66.928, west: -66.936 }, is_active: true },
  { id: 'sec-maiquetia-centro', zone_id: 'zone-maiquetia', slug: 'maiquetia-centro', name: 'Maiquetía Centro', short_label: 'Maiquetía', center_lat: 10.599, center_lng: -66.953, bounds: { north: 10.604, south: 10.594, east: -66.946, west: -66.96 }, is_active: true },
  { id: 'sec-el-valle-jardines', zone_id: 'zone-el-valle', slug: 'los-jardines', name: 'Los Jardines del Valle', short_label: 'Los Jardines', center_lat: 10.464, center_lng: -66.906, bounds: { north: 10.47, south: 10.458, east: -66.9, west: -66.912 }, is_active: true },
];
