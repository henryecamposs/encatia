import type {
  AiposLeadStatus,
  BusinessCategory,
  BusinessPlan,
  CatiaSector,
  DayKey,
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
  '584143662876';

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
    fallbackImage:
      'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=80',
  },
  {
    value: 'barberias-estetica',
    label: 'Barberías y Estética',
    shortLabel: 'Barberías',
    fallbackImage:
      'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80',
  },
  {
    value: 'comida',
    label: 'Comida y Panaderías',
    shortLabel: 'Comida',
    fallbackImage:
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
  },
  {
    value: 'tecnicos-reparacion',
    label: 'Técnicos y Reparación',
    shortLabel: 'Técnicos',
    fallbackImage:
      'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=900&q=80',
  },
  {
    value: 'repuestos',
    label: 'Repuestos y Ferretería',
    shortLabel: 'Repuestos',
    fallbackImage:
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80',
  },
  {
    value: 'hogar-servicios',
    label: 'Servicios del Hogar y Oficios',
    shortLabel: 'Oficios',
    fallbackImage:
      'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80',
  },
  {
    value: 'salud-farmacia',
    label: 'Salud y Farmacia',
    shortLabel: 'Salud',
    fallbackImage:
      'https://images.unsplash.com/photo-1576602976047-174e57a47881?auto=format&fit=crop&w=900&q=80',
  },
  {
    value: 'comercio-general',
    label: 'Comercio y Tiendas',
    shortLabel: 'Tiendas',
    fallbackImage:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80',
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
    annualPriceLabel: string;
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
    priceLabel: '$8 / mes',
    annualPriceLabel: '$59 / año',
    monthlyPriceUsd: 8,
    annualPriceUsd: 59,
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
    priceLabel: '$18 / mes',
    annualPriceLabel: '$159 / año',
    monthlyPriceUsd: 18,
    annualPriceUsd: 159,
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

export function getCategoryLabel(category: BusinessCategory): string {
  return BUSINESS_CATEGORIES.find((c) => c.value === category)?.label ?? category;
}

export function getCategoryShortLabel(category: BusinessCategory): string {
  return BUSINESS_CATEGORIES.find((c) => c.value === category)?.shortLabel ?? category;
}

export function getCategoryFallbackImage(category: BusinessCategory): string {
  return (
    BUSINESS_CATEGORIES.find((c) => c.value === category)?.fallbackImage ??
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
  pago_movil_phone: '0414-3662876',
  zelle_email: 'pagos@dpana.com.ve',
  binance_id: 'dPanaPay-VE',
};

export const DEFAULT_GEO_STATES: GeoState[] = [
  {
    id: 'state-distrito-capital',
    slug: 'caracas',
    name: 'Distrito Capital',
    display_city: 'Caracas',
    subdomain: 'encaracas.esmasbarato.com',
    alt_domains: ['encaracas.dpana.com.ve'],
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
    subdomain: 'enlaguaira.esmasbarato.com',
    alt_domains: ['enlaguaira.dpana.com.ve'],
    status: 'active',
    center_lat: 10.599,
    center_lng: -66.933,
    sort_order: 20,
  },
  {
    id: 'state-miranda',
    slug: 'miranda',
    name: 'Miranda',
    display_city: 'Miranda',
    subdomain: 'enmiranda.esmasbarato.com',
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
    subdomain: 'enzulia.esmasbarato.com',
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
    subdomain: 'encarabobo.esmasbarato.com',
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
    subdomain: 'enlara.esmasbarato.com',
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
    subdomain: 'enaragua.esmasbarato.com',
    status: 'inactive',
    center_lat: 10.2469,
    center_lng: -67.5958,
    sort_order: 70,
  },
  {
    id: 'state-anzoategui',
    slug: 'anzoategui',
    name: 'Anzoátegui',
    display_city: 'Puerto La Cruz',
    subdomain: 'enanzoategui.esmasbarato.com',
    status: 'inactive',
    center_lat: 10.2146,
    center_lng: -64.6328,
    sort_order: 80,
  },
  {
    id: 'state-bolivar',
    slug: 'bolivar',
    name: 'Bolívar',
    display_city: 'Ciudad Guayana',
    subdomain: 'enbolivar.esmasbarato.com',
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
    subdomain: 'entachira.esmasbarato.com',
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
    subdomain: 'enmerida.esmasbarato.com',
    status: 'inactive',
    center_lat: 8.5897,
    center_lng: -71.1561,
    sort_order: 110,
  },
  {
    id: 'state-nueva-esparta',
    slug: 'nueva-esparta',
    name: 'Nueva Esparta',
    display_city: 'Margarita',
    subdomain: 'enmargarita.esmasbarato.com',
    status: 'inactive',
    center_lat: 10.9971,
    center_lng: -63.9113,
    sort_order: 120,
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
