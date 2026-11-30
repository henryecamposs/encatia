import type {
  AiposLeadStatus,
  BusinessCategory,
  BusinessPlan,
  CatiaSector,
  DayKey,
  PaymentMethod,
  WeeklySchedule,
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
    maxActiveOffers: number;
    priorityBase: number;
    features: string[];
  }
> = {
  free: {
    label: 'Gratis',
    priceLabel: '$0 / mes',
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

export function getSectorLabel(sector: CatiaSector): string {
  return CATIA_SECTORS.find((s) => s.value === sector)?.label ?? sector;
}

export function getSectorShortLabel(sector: CatiaSector): string {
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
