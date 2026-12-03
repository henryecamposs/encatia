import { DEFAULT_MESSAGE_TEMPLATES } from '@/domain/message-templates';
import {
  DEFAULT_GEO_SECTORS,
  DEFAULT_GEO_STATES,
  DEFAULT_WEEKLY_SCHEDULE,
  DEFAULT_ZONES,
} from '@/domain/constants';
import { addHoursCaracasIso } from '@/domain/time-caracas';
import { DEFAULT_PUBLIC_VISIBILITY } from '@/domain/reputation';
import type {
  AiposLead,
  Business,
  BusinessReview,
  ChatConversation,
  ChatMessage,
  GeoAnchor,
  GeoBlock,
  GeoSector,
  GeoState,
  LeadCaptureRecord,
  MessageTemplate,
  MetricEvent,
  Offer,
  OutboundMessageLog,
  OutboundMessageQueueItem,
  RawBusiness,
  WeeklySchedule,
  ZoneConfig,
} from '@/domain/types';
import {
  createGeoAnchorsSeed,
  createGeoBlocksSeed,
  createRawBusinessesSeed,
} from './seed-geo-scanner';

export interface DemoStoreSnapshot {
  version: number;
  geoStates?: GeoState[];
  zones?: ZoneConfig[];
  geoSectors?: GeoSector[];
  geoBlocks?: GeoBlock[];
  geoAnchors?: GeoAnchor[];
  rawBusinesses?: RawBusiness[];
  businesses: Business[];
  offers: Offer[];
  conversations: ChatConversation[];
  messages: ChatMessage[];
  metrics: MetricEvent[];
  reviews?: BusinessReview[];
  likedKeys?: string[]; // `${businessId}:${deviceId}`
  capturedLeads?: LeadCaptureRecord[];
  aiposLeads: AiposLead[];
  scanJobs?: import('@/domain/types').ScanJobRecord[];
  messageTemplates?: MessageTemplate[];
  outboundMessageLogs?: OutboundMessageLog[];
  outboundMessageQueue?: OutboundMessageQueueItem[];
  userActivityEvents?: import('@/domain/types').UserActivityEventInput[];
  notificationSubscriptions?: Record<string, import('@/domain/types').NotificationSubscriptionInput>;
}

export const DEMO_SCHEMA_VERSION = 1;

const EXTENDED_SCHEDULE: WeeklySchedule = {
  mon: { open: '07:00', close: '20:30' },
  tue: { open: '07:00', close: '20:30' },
  wed: { open: '07:00', close: '20:30' },
  thu: { open: '07:00', close: '20:30' },
  fri: { open: '07:00', close: '21:00' },
  sat: { open: '07:30', close: '20:00' },
  sun: { open: '08:00', close: '18:00' },
};

const NIGHT_SCHEDULE: WeeklySchedule = {
  mon: { open: '17:30', close: '01:00' },
  tue: { open: '17:30', close: '01:00' },
  wed: { open: '17:30', close: '01:00' },
  thu: { open: '17:30', close: '01:30' },
  fri: { open: '17:30', close: '02:00' },
  sat: { open: '17:30', close: '02:00' },
  sun: { open: '17:30', close: '00:30' },
};

const FULL_DAY_SCHEDULE: WeeklySchedule = {
  mon: { open: '00:00', close: '23:59' },
  tue: { open: '00:00', close: '23:59' },
  wed: { open: '00:00', close: '23:59' },
  thu: { open: '00:00', close: '23:59' },
  fri: { open: '00:00', close: '23:59' },
  sat: { open: '00:00', close: '23:59' },
  sun: { open: '00:00', close: '23:59' },
};

export function createCatiaSeedSnapshot(now: Date = new Date()): DemoStoreSnapshot {
  const daysAgo = (d: number) => addHoursCaracasIso(-d * 24, now);
  const hoursFromNow = (h: number) => addHoursCaracasIso(h, now);

  const businesses: Business[] = [
    {
      id: 'biz-barberia-bulevar',
      slug: 'barberia-el-bulevar',
      owner_id: null,
      name: 'Barbería El Bulevar',
      tagline: 'Degradados, barba con toalla caliente y cejas al detalle',
      description:
        'Barbería urbana con 4 barberos activos en pleno Bulevar de Catia. Atendemos por orden de llegada o reservando tu turno directo por chat sin hacer cola.',
      category: 'barberias-estetica',
      sector: 'bulevar-catia',
      landmark_reference: 'Bulevar de Catia, diagonal al Banco de Venezuela, local 4',
      maps_url: 'https://maps.google.com/?q=Bulevar+de+Catia+Caracas',
      whatsapp_phone: '584142101001',
      merchant_pin: '1234',
      cover_image_url:
        'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80',
      gallery_urls: [
        'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=80',
      ],
      payment_methods: ['pago-movil', 'cashea', 'punto', 'efectivo-usd'],
      has_delivery: false,
      schedule: EXTENDED_SCHEDULE,
      welcome_message:
        '¡Hola pana! Tenemos silla disponible ahorita. Dinos qué corte o promo te interesa y te apartamos turno.',
      plan: 'vip',
      is_verified: true,
      has_aipos_express: true,
      status: 'active',
      services: [
        {
          id: 'srv-1',
          business_id: 'biz-barberia-bulevar',
          title: 'Corte Fade + Cejas',
          description: 'Incluye perfilado con navaja y secado',
          price_label: '$5',
          sort_order: 1,
        },
        {
          id: 'srv-2',
          business_id: 'biz-barberia-bulevar',
          title: 'Corte + Barba con Toalla Caliente',
          description: 'Afeitado completo con espuma y bálsamo',
          price_label: '$8',
          sort_order: 2,
        },
        {
          id: 'srv-3',
          business_id: 'biz-barberia-bulevar',
          title: 'Corte Escolar / Niño',
          price_label: '$4',
          sort_order: 3,
        },
      ],
      created_at: daysAgo(25),
      updated_at: daysAgo(1),
    },
    {
      id: 'biz-taller-los-flores',
      slug: 'taller-mecanico-los-flores',
      owner_id: null,
      name: 'Taller Mecánico Los Flores',
      tagline: 'Mecánica ligera, frenos, tren delantero y cambio de aceite',
      description:
        'Taller familiar con más de 15 años en Los Flores de Catia. Te damos presupuesto honesto por chat antes de desarmar, con garantía escrita en mano de obra.',
      category: 'talleres',
      sector: 'los-flores',
      landmark_reference: 'Calle Real de Los Flores, 50m abajo de la estación de servicio, portón gris',
      maps_url: 'https://maps.google.com/?q=Los+Flores+de+Catia+Caracas',
      whatsapp_phone: '584122101002',
      merchant_pin: '2345',
      cover_image_url:
        'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=900&q=80',
      gallery_urls: [
        'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=80',
      ],
      payment_methods: ['pago-movil', 'efectivo-usd', 'zelle', 'punto'],
      has_delivery: false,
      schedule: DEFAULT_WEEKLY_SCHEDULE,
      welcome_message:
        'Buenas, ¡bienvenido al Taller Los Flores! Indícanos modelo de tu carro y año para darte precio rápido.',
      plan: 'vip',
      is_verified: true,
      has_aipos_express: false,
      status: 'active',
      services: [
        {
          id: 'srv-4',
          business_id: 'biz-taller-los-flores',
          title: 'Cambio de Aceite + Revisión de 15 Puntos',
          description: 'Mano de obra + revisión de frenos y fluidos',
          price_label: 'Desde $12',
          sort_order: 1,
        },
        {
          id: 'srv-5',
          business_id: 'biz-taller-los-flores',
          title: 'Cambio de Pastillas de Freno',
          price_label: 'Desde $18',
          sort_order: 2,
        },
        {
          id: 'srv-6',
          business_id: 'biz-taller-los-flores',
          title: 'Revisión Tren Delantero',
          price_label: 'Presupuesto gratis',
          sort_order: 3,
        },
      ],
      created_at: daysAgo(22),
      updated_at: daysAgo(2),
    },
    {
      id: 'biz-tecnocatia-express',
      slug: 'tecnocatia-express',
      owner_id: null,
      name: 'TecnoCatia Express',
      tagline: 'Pantallas, pines de carga y micro-soldadura el mismo día',
      description:
        'Servicio técnico certificado en Pérez Bonalde para Android y iPhone. Reparaciones delante del cliente en menos de 1 hora en fallas comunes.',
      category: 'tecnicos-reparacion',
      sector: 'perez-bonalde',
      landmark_reference: 'Galería Pérez Bonalde, PB, pasillo central local 14 (a 30m del Metro)',
      maps_url: 'https://maps.google.com/?q=Metro+Perez+Bonalde+Caracas',
      whatsapp_phone: '584242101003',
      merchant_pin: '3456',
      cover_image_url:
        'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=900&q=80',
      gallery_urls: [],
      payment_methods: ['pago-movil', 'cashea', 'efectivo-usd', 'binance'],
      has_delivery: true,
      schedule: EXTENDED_SCHEDULE,
      welcome_message:
        '¡Hola! Escríbenos el modelo exacto de tu teléfono y la falla para confirmarte disponibilidad de repuesto al momento.',
      plan: 'comercio',
      is_verified: true,
      has_aipos_express: false,
      status: 'active',
      services: [
        {
          id: 'srv-7',
          business_id: 'biz-tecnocatia-express',
          title: 'Cambio de Pantalla (Redmi / Samsung / Tecno)',
          description: 'Incluye vidrio templado gratis',
          price_label: 'Desde $22',
          sort_order: 1,
        },
        {
          id: 'srv-8',
          business_id: 'biz-tecnocatia-express',
          title: 'Cambio de Pin de Carga Tipo C',
          price_label: '$10',
          sort_order: 2,
        },
      ],
      created_at: daysAgo(19),
      updated_at: daysAgo(1),
    },
    {
      id: 'biz-repuestos-la-silsa',
      slug: 'repuestos-la-silsa',
      owner_id: null,
      name: 'Repuestos La Silsa',
      tagline: 'Filtros, correas, empacaduras y lubricantes al mejor precio',
      description:
        'Distribuidora de repuestos automotrices multimarca (Chevrolet, Toyota, Ford, Hyundai, Chery). Si no lo tenemos en mostrador, te lo ubicamos el mismo día.',
      category: 'repuestos',
      sector: 'la-silsa',
      landmark_reference: 'Frente a la Av. Sucre, entrada de La Silsa, edificio azul esquina',
      whatsapp_phone: '584142101004',
      merchant_pin: '4567',
      cover_image_url:
        'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80',
      gallery_urls: [],
      payment_methods: ['pago-movil', 'cashea', 'punto', 'efectivo-usd', 'efectivo-bs'],
      has_delivery: true,
      schedule: DEFAULT_WEEKLY_SCHEDULE,
      welcome_message:
        '¡Saludos! Mándanos foto de la pieza o el modelo de tu vehículo y te pasamos cotización en Bolívares BCV y divisas.',
      plan: 'comercio',
      is_verified: true,
      has_aipos_express: false,
      status: 'active',
      services: [
        {
          id: 'srv-9',
          business_id: 'biz-repuestos-la-silsa',
          title: 'Combo 4L Aceite Semisintético + Filtro',
          price_label: 'Desde $26',
          sort_order: 1,
        },
        {
          id: 'srv-10',
          business_id: 'biz-repuestos-la-silsa',
          title: 'Pastillas de Freno Cerámica',
          price_label: 'Desde $16',
          sort_order: 2,
        },
      ],
      created_at: daysAgo(18),
      updated_at: daysAgo(3),
    },
    {
      id: 'biz-panaderia-plaza-sucre',
      slug: 'panaderia-plaza-sucre',
      owner_id: null,
      name: 'Panadería Plaza Sucre',
      tagline: 'Pan campesino recién horneado, cachitos y café colado',
      description:
        'Tradición de Catia desde 1998. Hornadas cada 2 horas, pastelería fría, desayunos resueltos y combos familiares.',
      category: 'comida',
      sector: 'plaza-sucre',
      landmark_reference: 'A 1 cuadra de la salida sur del Metro Plaza Sucre, bajando hacia la iglesia',
      whatsapp_phone: '584122101005',
      merchant_pin: '5678',
      cover_image_url:
        'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80',
      gallery_urls: [],
      payment_methods: ['pago-movil', 'cashea', 'punto', 'efectivo-bs', 'efectivo-usd'],
      has_delivery: true,
      schedule: EXTENDED_SCHEDULE,
      welcome_message:
        '¡Buen día vecino! Acaba de salir pan campesino calientico. ¿Qué te apartamos?',
      plan: 'vip',
      is_verified: true,
      has_aipos_express: true,
      status: 'active',
      services: [
        {
          id: 'srv-11',
          business_id: 'biz-panaderia-plaza-sucre',
          title: 'Combo Desayuno (2 Cachitos + 2 Cafés)',
          price_label: '$4',
          sort_order: 1,
        },
        {
          id: 'srv-12',
          business_id: 'biz-panaderia-plaza-sucre',
          title: 'Torta de Encargo 1 Kg',
          price_label: 'Desde $15',
          sort_order: 2,
        },
      ],
      created_at: daysAgo(24),
      updated_at: daysAgo(1),
    },
    {
      id: 'biz-electroauto-propatria',
      slug: 'electroauto-propatria',
      owner_id: null,
      name: 'ElectroAuto Propatria',
      tagline: 'Alternadores, arranques, baterías y escáner OBD2',
      description:
        'Especialistas en electricidad automotriz e inyección electrónica. Auxilio rápido en Propatria, Casalta y Pérez Bonalde.',
      category: 'talleres',
      sector: 'propatria',
      landmark_reference: 'A 2 cuadras del C.C. Propatria, calle lateral frente a la parada de busetas',
      whatsapp_phone: '584162101006',
      merchant_pin: '6789',
      cover_image_url:
        'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=900&q=80',
      gallery_urls: [],
      payment_methods: ['pago-movil', 'punto', 'efectivo-usd'],
      has_delivery: false,
      schedule: DEFAULT_WEEKLY_SCHEDULE,
      welcome_message:
        '¡Hola! Cuéntanos si el carro no prende o prende luz de check engine y te orientamos de una vez.',
      plan: 'comercio',
      is_verified: true,
      has_aipos_express: false,
      status: 'active',
      services: [
        {
          id: 'srv-13',
          business_id: 'biz-electroauto-propatria',
          title: 'Escaneo Computarizado OBD2 + Borrado de Fallas',
          price_label: '$8',
          sort_order: 1,
        },
        {
          id: 'srv-14',
          business_id: 'biz-electroauto-propatria',
          title: 'Mantenimiento de Alternador / Arranque',
          price_label: 'Desde $20',
          sort_order: 2,
        },
      ],
      created_at: daysAgo(16),
      updated_at: daysAgo(2),
    },
    {
      id: 'biz-tapiceria-alta-vista',
      slug: 'tapiceria-y-costura-alta-vista',
      owner_id: null,
      name: 'Tapicería y Costura Alta Vista',
      tagline: 'Forros de asientos, muebles, cortinas y arreglos de ropa',
      description:
        'Taller escondido con acabado impecable: tapizamos muebles de sala, asientos de motos y carros, además de ajustes de pantalones y uniformes escolares.',
      category: 'hogar-servicios',
      sector: 'alta-vista',
      landmark_reference: 'Calle Principal de Alta Vista, casa #18 portón marrón, subir 1 cuadra desde la plaza',
      whatsapp_phone: '584142101007',
      merchant_pin: '7890',
      cover_image_url:
        'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=900&q=80',
      gallery_urls: [],
      payment_methods: ['pago-movil', 'efectivo-usd', 'efectivo-bs'],
      has_delivery: false,
      schedule: DEFAULT_WEEKLY_SCHEDULE,
      welcome_message:
        'Hola, mándanos foto del mueble, asiento o prenda y te decimos costo aproximado y tiempo de entrega.',
      plan: 'free',
      is_verified: true,
      has_aipos_express: false,
      status: 'active',
      services: [
        {
          id: 'srv-15',
          business_id: 'biz-tapiceria-alta-vista',
          title: 'Forro Asiento de Moto Antideslizante',
          price_label: '$10',
          sort_order: 1,
        },
        {
          id: 'srv-16',
          business_id: 'biz-tapiceria-alta-vista',
          title: 'Ruedo de Pantalón / Cambio de Cierre',
          price_label: 'Desde $3',
          sort_order: 2,
        },
      ],
      created_at: daysAgo(15),
      updated_at: daysAgo(4),
    },
    {
      id: 'biz-refrigeracion-magallanes',
      slug: 'refrigeracion-los-magallanes',
      owner_id: null,
      name: 'Refrigeración Los Magallanes',
      tagline: 'Aires acondicionados, neveras y lavadoras a domicilio en todo Catia',
      description:
        'Técnicos con herramientas propias y carga de gas garantizada. Visitamos tu casa o comercio el mismo día sin recargo extra dentro de Parroquia Sucre.',
      category: 'tecnicos-reparacion',
      sector: 'los-magallanes',
      landmark_reference: 'Av. Principal de Los Magallanes, frente al Hospital, taller local B',
      whatsapp_phone: '584242101008',
      merchant_pin: '8901',
      cover_image_url:
        'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80',
      gallery_urls: [],
      payment_methods: ['pago-movil', 'efectivo-usd', 'zelle'],
      has_delivery: true,
      schedule: EXTENDED_SCHEDULE,
      welcome_message:
        'Buenas, ¿qué equipo presenta falla (aire, nevera o lavadora) y en qué sector de Catia estás?',
      plan: 'comercio',
      is_verified: true,
      has_aipos_express: false,
      status: 'active',
      services: [
        {
          id: 'srv-17',
          business_id: 'biz-refrigeracion-magallanes',
          title: 'Mantenimiento Preventivo Aire Split',
          price_label: '$25',
          sort_order: 1,
        },
        {
          id: 'srv-18',
          business_id: 'biz-refrigeracion-magallanes',
          title: 'Diagnóstico de Nevera / Lavadora a Domicilio',
          price_label: '$10 (se descuenta si reparas)',
          sort_order: 2,
        },
      ],
      created_at: daysAgo(14),
      updated_at: daysAgo(2),
    },
    {
      id: 'biz-arepera-gato-negro',
      slug: 'arepera-nocturna-el-gato',
      owner_id: null,
      name: 'Arepera Nocturna El Gato',
      tagline: 'Arepas fulles, pepitos y perros calientes hasta la madrugada',
      description:
        'El punto obligado de las noches en Gato Negro. Reina pepiada, pelúa, pabellón y pepitos gratinados con delivery rápido por todo Catia.',
      category: 'comida',
      sector: 'gato-negro',
      landmark_reference: 'Salida Metro Gato Negro, acera norte al lado de la farmacia',
      whatsapp_phone: '584122101009',
      merchant_pin: '1122',
      cover_image_url:
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
      gallery_urls: [],
      payment_methods: ['pago-movil', 'efectivo-usd', 'efectivo-bs', 'punto'],
      has_delivery: true,
      schedule: NIGHT_SCHEDULE,
      welcome_message:
        '¡Buenas noches! Ya tenemos la plancha prendida. Pide por aquí para retirar sin espera o por delivery.',
      plan: 'comercio',
      is_verified: true,
      has_aipos_express: false,
      status: 'active',
      services: [
        {
          id: 'srv-19',
          business_id: 'biz-arepera-gato-negro',
          title: 'Arepa Full Relleno (Reina / Pelúa / Catira)',
          price_label: '$3.50',
          sort_order: 1,
        },
        {
          id: 'srv-20',
          business_id: 'biz-arepera-gato-negro',
          title: 'Pepito Mixto Gratinado 30cm',
          price_label: '$7',
          sort_order: 2,
        },
      ],
      created_at: daysAgo(12),
      updated_at: daysAgo(1),
    },
    {
      id: 'biz-ferreteria-casalta',
      slug: 'ferreteria-y-plomeria-casalta',
      owner_id: null,
      name: 'Ferretería y Plomería Casalta',
      tagline: 'Tuberías, llaves, bombas de agua, cables y pintura al detal',
      description:
        'Todo para resolver fugas, electricidad residencial y remodelaciones en Casalta I, II y III. Asesoría honesta para que compres exactamente la pieza que necesitas.',
      category: 'repuestos',
      sector: 'casalta',
      landmark_reference: 'Casalta II, bloque 4 planta baja, al lado de la parada de jeeps',
      whatsapp_phone: '584142101010',
      merchant_pin: '2233',
      cover_image_url:
        'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80',
      gallery_urls: [],
      payment_methods: ['pago-movil', 'punto', 'efectivo-bs', 'efectivo-usd'],
      has_delivery: false,
      schedule: DEFAULT_WEEKLY_SCHEDULE,
      welcome_message:
        '¡Hola vecino! Si tienes foto de la conexión o llave que buscas, descríbela aquí y te confirmamos existencia.',
      plan: 'free',
      is_verified: true,
      has_aipos_express: false,
      status: 'active',
      services: [
        {
          id: 'srv-21',
          business_id: 'biz-ferreteria-casalta',
          title: 'Kit Flotante + Válvula para Tanque',
          price_label: '$9',
          sort_order: 1,
        },
      ],
      created_at: daysAgo(10),
      updated_at: daysAgo(3),
    },
    {
      id: 'biz-cerrajeria-gramoven',
      slug: 'cerrajeria-24-7-gramoven',
      owner_id: null,
      name: 'Cerrajería 24/7 Gramovén',
      tagline: 'Apertura de puertas, carros y copias de llaves al instante',
      description:
        'Emergencias de cerrajería en casa o vehículo sin romper la cerradura. Copias de llaves planas, multipunto y llaves con chip.',
      category: 'hogar-servicios',
      sector: 'gramoven',
      landmark_reference: 'Calle Real de Gramovén, a media cuadra del módulo policial',
      whatsapp_phone: '584162101011',
      merchant_pin: '3344',
      cover_image_url:
        'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=900&q=80',
      gallery_urls: [],
      payment_methods: ['pago-movil', 'efectivo-usd'],
      has_delivery: true,
      schedule: FULL_DAY_SCHEDULE,
      welcome_message:
        'Atención de emergencia 24/7 en Catia. Dinos si es puerta de casa o carro y tu ubicación.',
      plan: 'free',
      is_verified: true,
      has_aipos_express: false,
      status: 'active',
      services: [
        {
          id: 'srv-22',
          business_id: 'biz-cerrajeria-gramoven',
          title: 'Apertura de Puerta Residencial',
          price_label: 'Desde $15',
          sort_order: 1,
        },
        {
          id: 'srv-23',
          business_id: 'biz-cerrajeria-gramoven',
          title: 'Copia de Llave Multipunto',
          price_label: '$4',
          sort_order: 2,
        },
      ],
      created_at: daysAgo(9),
      updated_at: daysAgo(2),
    },
    {
      id: 'biz-farmacia-ruperto-lugo',
      slug: 'farmacia-popular-ruperto-lugo',
      owner_id: null,
      name: 'Farmacia Popular Ruperto Lugo',
      tagline: 'Medicinas genéricas y de marca, tensión arterial y delivery',
      description:
        'Consulta existencia de tus récipes directo por chat antes de salir de casa. Aceptamos Cashea y Pago Móvil a tasa BCV oficial.',
      category: 'salud-farmacia',
      sector: 'ruperto-lugo',
      landmark_reference: 'Av. Principal Ruperto Lugo, esquina calle 2, frente a la parada',
      whatsapp_phone: '584242101012',
      merchant_pin: '4455',
      cover_image_url:
        'https://images.unsplash.com/photo-1576602976047-174e57a47881?auto=format&fit=crop&w=900&q=80',
      gallery_urls: [],
      payment_methods: ['pago-movil', 'cashea', 'punto', 'efectivo-bs', 'efectivo-usd'],
      has_delivery: true,
      schedule: EXTENDED_SCHEDULE,
      welcome_message:
        'Hola, escríbenos el nombre del medicamento y dosis y te confirmamos existencia y precio BCV en 2 minutos.',
      plan: 'vip',
      is_verified: true,
      has_aipos_express: true,
      status: 'active',
      services: [
        {
          id: 'srv-24',
          business_id: 'biz-farmacia-ruperto-lugo',
          title: 'Toma de Tensión Arterial',
          price_label: 'Gratis para vecinos',
          sort_order: 1,
        },
      ],
      created_at: daysAgo(20),
      updated_at: daysAgo(1),
    },
  ];

  // 55 Comercios comunitarios estándar gratuitos (no verificados) para poblar y probar paginación de 50 en 50
  const freeCommunityNames = [
    'Pastelería Los Frailes', 'Taller El Padrino', 'Bodega Doña Juana', 'Reparaciones La 14',
    'Ferretería Popular Sucre', 'Autolavado Magallanes', 'Cerrajería El Chino', 'Abasto El Progreso',
    'Costuras y Arreglos Carmen', 'Cauchos y Rines Propatria', 'Peluquería Linda Flor', 'Panificadora Gato Negro',
    'Taller de Calzado Don Pedro', 'Comercializadora Catia Centro', 'Ferre-Materiales La Silsa', 'Pizzería La Redoma',
    'Electrónica El Rayo', 'Bodegón El Vecindario', 'Bordados y Estampados Alta Vista', 'Repuestos El Amortiguador',
    'Carnicería Los Compadres', 'Viveres y Charcutería Santa Rosa', 'Librería y Papelería Sucre', 'Técnicos de Neveras Catia',
    'Distribuidora de Huevos El Sol', 'Multiservicios Pérez Bonalde', 'Frutería La Bendición', 'Carpintería Hermanos Gómez',
    'Auto-Frenos Casalta', 'Variedades y Regalos La Milagrosa', 'Panadería Dulce Trigo', 'Tapicería Automotriz El Maestro',
    'Óptica Comunitaria Ruperto Lugo', 'Venta de Gas y Repuestos El Callejón', 'Distribuidora San Juan', 'Moto-Repuestos La Trocha',
    'Tacos y Hamburguesas El Catire', 'Ferretería El Tornillo Feliz', 'Salón de Belleza Yelitza', 'Repuestos Electro-Hogar',
    'Agroveterinaria La Colina', 'Mini Market El Esfuerzo', 'Taller de Frenos El Ávila', 'Comidas Rápidas La Esquina',
    'Peluquería Unisex Los Muchachos', 'Lavamática Express Ruperto', 'Láminas y Maderas Catia', 'Chicha Tradicional Don Beto',
    'Sopas y Hervidos Doña Rosa', 'Repuestos y Baterías El Cacique', 'Suministros Médicos del Oeste', 'Bodega Mi Esperanza',
    'Electromecánica Los Amigos', 'Taller Motores La Pastora Oeste', 'Reparación de Celulares FastFix Catia'
  ];

  const catiaSectorsList = [
    'perez-bonalde', 'plaza-sucre', 'bulevar-catia', 'propatria',
    'los-magallanes', 'alta-vista', 'la-silsa', 'los-flores',
    'casalta', 'gramoven', 'gato-negro', 'ruperto-lugo'
  ] as const;

  const categoriesList = [
    'comida', 'tecnicos-reparacion', 'repuestos', 'hogar-servicios',
    'barberias-estetica', 'salud-farmacia', 'comercio-general'
  ] as const;

  const sampleImages = [
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1576602976047-174e57a47881?auto=format&fit=crop&w=400&q=80',
  ];

  const freeBusinesses: Business[] = freeCommunityNames.map((name, idx) => {
    const num = idx + 1;
    const sector = catiaSectorsList[idx % catiaSectorsList.length]!;
    const category = categoriesList[idx % categoriesList.length]!;
    // Alternar: algunos con imagen real y otros sin imagen (para probar el fallback al logotipo SVG de la localidad)
    const hasImage = idx % 2 === 0;
    const coverImage = hasImage ? sampleImages[idx % sampleImages.length]! : '';
    const phoneSuffix = String(num).padStart(4, '0');

    return {
      id: `biz-free-${num}`,
      slug: `comercio-estandar-${num}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      owner_id: null,
      name,
      tagline: 'Comercio local registrado en enCatia',
      description: `Atención directa en Catia, sector ${sector}. Productos y servicios a precios accesibles para la comunidad.`,
      category,
      sector,
      landmark_reference: `Sector ${sector}, Catia, Caracas`,
      whatsapp_phone: `58412${phoneSuffix}`,
      phone: `0412-555${phoneSuffix.slice(-4)}`,
      merchant_pin: '0000',
      cover_image_url: coverImage,
      gallery_urls: coverImage ? [coverImage] : [],
      payment_methods: ['pago-movil', 'efectivo-usd', 'efectivo-bs'],
      has_delivery: idx % 3 === 0,
      schedule: DEFAULT_WEEKLY_SCHEDULE,
      welcome_message: `¡Hola! Somos ${name}. Déjanos tu mensaje y te responderemos lo antes posible.`,
      plan: 'free',
      is_verified: false,
      has_aipos_express: false,
      status: 'active',
      zone_id: 'zone-catia',
      services: [],
      created_at: daysAgo(Math.max(1, 30 - idx)),
      updated_at: daysAgo(1),
    };
  });

  const allBusinesses = [...businesses, ...freeBusinesses];

  const offers: Offer[] = [
    {
      id: 'off-barberia-2x1',
      business_id: 'biz-barberia-bulevar',
      title: 'Afeitado + Corte 2x1 Hoy',
      description: 'Vienen dos panas y pagan un solo combo completo. Válido mostrando tu código enCatia.',
      badge_label: '2x1 HOY',
      price_label: 'Hoy $6',
      image_url:
        'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80',
      coupon_code: 'ENCATIA-2X1B',
      moderation_status: 'approved',
      is_active: true,
      is_boosted: true,
      boost_expires_at: hoursFromNow(48),
      priority_weight: 90,
      expires_at: hoursFromNow(96),
      created_at: daysAgo(1),
    },
    {
      id: 'off-tecno-pantalla',
      business_id: 'biz-tecnocatia-express',
      title: 'Pantalla + Vidrio Templado -30%',
      description: 'Descuento relámpago en instalación de pantalla para Redmi, Samsung y Tecno. Listo en 45 min.',
      badge_label: '-30% FLASH',
      price_label: 'Desde $19',
      image_url:
        'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=900&q=80',
      coupon_code: 'ENCATIA-TEC3',
      moderation_status: 'approved',
      is_active: true,
      is_boosted: true,
      boost_expires_at: hoursFromNow(24),
      priority_weight: 70,
      expires_at: hoursFromNow(72),
      created_at: daysAgo(1),
    },
    {
      id: 'off-taller-aceite',
      business_id: 'biz-taller-los-flores',
      title: 'Cambio de Aceite + Revisión de Frenos',
      description: 'Mano de obra + revisión de 15 puntos + diagnóstico de tren delantero incluido gratis.',
      badge_label: 'VIP',
      price_label: 'Mano de obra $10',
      image_url:
        'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=900&q=80',
      coupon_code: 'ENCATIA-FLR7',
      moderation_status: 'approved',
      is_active: true,
      is_boosted: false,
      boost_expires_at: null,
      priority_weight: 80,
      expires_at: hoursFromNow(144),
      created_at: daysAgo(2),
    },
    {
      id: 'off-panaderia-combo',
      business_id: 'biz-panaderia-plaza-sucre',
      title: 'Combo Mañanero: 2 Cachitos + 2 Cafés',
      description: 'Disponible toda la mañana en Plaza Sucre. Presenta tu código en caja.',
      badge_label: 'COMBO VIP',
      price_label: 'Solo $4',
      image_url:
        'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80',
      coupon_code: 'ENCATIA-PAN4',
      moderation_status: 'approved',
      is_active: true,
      is_boosted: false,
      boost_expires_at: null,
      priority_weight: 60,
      expires_at: hoursFromNow(120),
      created_at: daysAgo(2),
    },
    {
      id: 'off-electro-escaner',
      business_id: 'biz-electroauto-propatria',
      title: 'Escaneo OBD2 + Prueba de Batería',
      description: 'Detectamos fallas de sensores, alternador y batería al instante.',
      badge_label: 'OFERTA',
      price_label: 'Hoy $6',
      image_url:
        'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=900&q=80',
      coupon_code: 'ENCATIA-OBD6',
      moderation_status: 'approved',
      is_active: true,
      is_boosted: false,
      boost_expires_at: null,
      priority_weight: 40,
      expires_at: hoursFromNow(120),
      created_at: daysAgo(3),
    },
    {
      id: 'off-arepera-duo',
      business_id: 'biz-arepera-gato-negro',
      title: 'Dúo Nocturno: 2 Arepas Full + 2 Maltas',
      description: 'A partir de las 6:00 PM en Gato Negro. También aplica para delivery.',
      badge_label: 'NOCTURNA',
      price_label: '$7 el dúo',
      image_url:
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
      coupon_code: 'ENCATIA-ARP7',
      moderation_status: 'approved',
      is_active: true,
      is_boosted: false,
      boost_expires_at: null,
      priority_weight: 30,
      expires_at: hoursFromNow(168),
      created_at: daysAgo(3),
    },
    {
      id: 'off-cerrajeria-llaves',
      business_id: 'biz-cerrajeria-gramoven',
      title: 'Copia de Llaves Multipunto 2x1',
      description: 'Trae tu llave original a Gramovén y llévate dos copias por el precio de una.',
      badge_label: '2x1 LLAVES',
      price_label: '$4 las dos',
      image_url:
        'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=900&q=80',
      coupon_code: 'ENCATIA-LLV2',
      moderation_status: 'approved',
      is_active: true,
      is_boosted: false,
      boost_expires_at: null,
      priority_weight: 10,
      expires_at: hoursFromNow(96),
      created_at: daysAgo(4),
    },
    {
      id: 'off-pending-refrigeracion',
      business_id: 'biz-refrigeracion-magallanes',
      title: 'Mantenimiento Aire Split + Revisión de Gas',
      description: 'Oferta recién enviada por el comerciante esperando aprobación manual en /admin.',
      badge_label: 'PROMO SPLIT',
      price_label: 'Hoy $20',
      image_url:
        'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80',
      coupon_code: 'ENCATIA-FRIO',
      moderation_status: 'pending',
      is_active: true,
      is_boosted: false,
      boost_expires_at: null,
      priority_weight: 20,
      expires_at: hoursFromNow(168),
      created_at: daysAgo(0),
    },
  ];

  const conversations: ChatConversation[] = [
    {
      id: 'conv-demo-1',
      business_id: 'biz-barberia-bulevar',
      offer_id: 'off-barberia-2x1',
      offer_title: 'Afeitado + Corte 2x1 Hoy',
      offer_coupon: 'ENCATIA-2X1B',
      visitor_token: 'vis_carlos_catia',
      visitor_name: 'Carlos Méndez',
      visitor_phone: '0414-5521983',
      last_message_preview: '¡Hola pana! Tenemos turno ahorita a las 4:30 PM, ¿vienes con tu pana?',
      last_message_at: addHoursCaracasIso(-1, now),
      unread_by_merchant: 1,
      created_at: addHoursCaracasIso(-2, now),
    },
    {
      id: 'conv-demo-2',
      business_id: 'biz-taller-los-flores',
      offer_id: 'off-taller-aceite',
      offer_title: 'Cambio de Aceite + Revisión de Frenos',
      offer_coupon: 'ENCATIA-FLR7',
      visitor_token: 'vis_maria_sucre',
      visitor_name: 'María Rojas',
      visitor_phone: '0412-8874312',
      last_message_preview: '¿Aceptan Pago Móvil a tasa BCV para un Aveo 2011?',
      last_message_at: addHoursCaracasIso(-3, now),
      unread_by_merchant: 1,
      created_at: addHoursCaracasIso(-4, now),
    },
  ];

  const messages: ChatMessage[] = [
    {
      id: 'msg-1',
      conversation_id: 'conv-demo-1',
      sender_type: 'system',
      body: 'Consulta iniciada desde la oferta "Afeitado + Corte 2x1 Hoy" (Código ENCATIA-2X1B).',
      created_at: addHoursCaracasIso(-2, now),
    },
    {
      id: 'msg-2',
      conversation_id: 'conv-demo-1',
      sender_type: 'visitor',
      body: 'Buenas tardes, ¿todavía aplica el 2x1 hoy si llegamos en 20 minutos?',
      created_at: addHoursCaracasIso(-2, now),
    },
    {
      id: 'msg-3',
      conversation_id: 'conv-demo-1',
      sender_type: 'merchant',
      body: '¡Hola pana! Tenemos turno ahorita a las 4:30 PM, ¿vienes con tu pana?',
      created_at: addHoursCaracasIso(-1, now),
    },
    {
      id: 'msg-4',
      conversation_id: 'conv-demo-2',
      sender_type: 'visitor',
      body: '¿Aceptan Pago Móvil a tasa BCV para un Aveo 2011?',
      created_at: addHoursCaracasIso(-3, now),
    },
  ];

  // Métricas realistas de últimos días para demostrar prueba de valor al comerciante
  const metrics: MetricEvent[] = [];
  const seedMetricBlock = (
    businessId: string,
    counts: { pv: number; ov: number; wa: number; ch: number },
  ) => {
    const pushN = (type: MetricEvent['event_type'], n: number) => {
      for (let i = 0; i < n; i += 1) {
        metrics.push({
          id: `met-${businessId}-${type}-${i}`,
          business_id: businessId,
          offer_id: null,
          event_type: type,
          created_at: daysAgo(i % 14),
        });
      }
    };
    pushN('profile_view', counts.pv);
    pushN('offer_view', counts.ov);
    pushN('whatsapp_click', counts.wa);
    pushN('chat_started', counts.ch);
  };

  seedMetricBlock('biz-barberia-bulevar', { pv: 184, ov: 96, wa: 31, ch: 18 });
  seedMetricBlock('biz-taller-los-flores', { pv: 142, ov: 64, wa: 24, ch: 11 });
  seedMetricBlock('biz-tecnocatia-express', { pv: 128, ov: 79, wa: 29, ch: 15 });
  seedMetricBlock('biz-panaderia-plaza-sucre', { pv: 165, ov: 82, wa: 19, ch: 9 });
  seedMetricBlock('biz-repuestos-la-silsa', { pv: 94, ov: 38, wa: 22, ch: 7 });

  const aiposLeads: AiposLead[] = [
    {
      id: 'lead-1',
      business_id: 'biz-taller-los-flores',
      business_name: 'Taller Mecánico Los Flores',
      contact_name: 'José Gregorio Flores',
      whatsapp_phone: '584122101002',
      sector: 'los-flores',
      billing_need: 'Emitir presupuestos/recibos rápidos y llevar caja diaria en Bs y divisas.',
      status: 'demo_agendada',
      notes: 'Interesado en tarifa mínima por ser cliente VIP de enCatia.',
      created_at: daysAgo(2),
    },
    {
      id: 'lead-2',
      business_id: 'biz-repuestos-la-silsa',
      business_name: 'Repuestos La Silsa',
      contact_name: 'Luis Alberto Paredes',
      whatsapp_phone: '584142101004',
      sector: 'la-silsa',
      billing_need: 'Controlar cierre de caja con Pago Móvil, Cashea y tasa BCV automática.',
      status: 'nuevo',
      created_at: daysAgo(1),
    },
    {
      id: 'lead-3',
      business_id: 'biz-barberia-bulevar',
      business_name: 'Barbería El Bulevar',
      contact_name: 'Anthony Pérez',
      whatsapp_phone: '584142101001',
      sector: 'bulevar-catia',
      billing_need: 'Facturación express y control de comisiones por barbero.',
      status: 'activo',
      notes: 'Ya operando con AIPOS Express.',
      created_at: daysAgo(10),
    },
  ];

  const geoAnchors = createGeoAnchorsSeed(now);
  const geoBlocks = createGeoBlocksSeed(now);
  const rawBusinesses = createRawBusinessesSeed(geoAnchors, now);

  const seedReviews: BusinessReview[] = [
    {
      id: 'rev-seed-1',
      business_id: 'biz-barberia-bulevar',
      device_id: 'dev_seed_101',
      author_name: 'Carlos Mendoza',
      author_phone: '584141112233',
      rating: 5,
      comment: 'Excelente degradado y atención rápida sin tanta cola en el Bulevar.',
      created_at: daysAgo(4),
    },
    {
      id: 'rev-seed-2',
      business_id: 'biz-barberia-bulevar',
      device_id: 'dev_seed_102',
      author_name: 'Gabriel Rivas',
      rating: 5,
      comment: 'La promo 2x1 salió brutal, aceptaron Pago Móvil al instante.',
      created_at: daysAgo(2),
    },
    {
      id: 'rev-seed-3',
      business_id: 'biz-tecnocatia-express',
      device_id: 'dev_seed_103',
      author_name: 'Mariana Gómez',
      rating: 5,
      comment: 'Cambiaron la pantalla de mi Redmi en 40 minutos con garantía escrita.',
      created_at: daysAgo(3),
    },
    {
      id: 'rev-seed-4',
      business_id: 'biz-taller-los-flores',
      device_id: 'dev_seed_104',
      author_name: 'Pedro Hernández',
      rating: 4,
      comment: 'Revisión honesta del tren delantero y buenos precios de mano de obra.',
      created_at: daysAgo(5),
    },
    {
      id: 'rev-seed-5',
      business_id: 'biz-panaderia-plaza-sucre',
      device_id: 'dev_seed_105',
      author_name: 'Luisa Bolívar',
      rating: 5,
      comment: 'Los mejores cachitos recién horneados frente a Plaza Sucre.',
      created_at: daysAgo(1),
    },
  ];

  const socialSeedMap: Record<
    string,
    { ig: string; igFollowers: number; tt?: string; ttFollowers?: number; likes: number; baseRating: number; baseCount: number }
  > = {
    'biz-barberia-bulevar': {
      ig: 'barberiaelbulevar.ccs',
      igFollowers: 18400,
      tt: 'barberiaelbulevar',
      ttFollowers: 9200,
      likes: 64,
      baseRating: 4.8,
      baseCount: 42,
    },
    'biz-taller-los-flores': {
      ig: 'tallerlosflores_catia',
      igFollowers: 7500,
      likes: 39,
      baseRating: 4.7,
      baseCount: 28,
    },
    'biz-tecnocatia-express': {
      ig: 'tecnocatia.express',
      igFollowers: 22600,
      tt: 'tecnocatia',
      ttFollowers: 15300,
      likes: 81,
      baseRating: 4.9,
      baseCount: 55,
    },
    'biz-panaderia-plaza-sucre': {
      ig: 'panaderiaplazasucre',
      igFollowers: 14100,
      likes: 52,
      baseRating: 4.8,
      baseCount: 37,
    },
  };

  return {
    version: DEMO_SCHEMA_VERSION,
    geoStates: DEFAULT_GEO_STATES,
    zones: DEFAULT_ZONES,
    geoSectors: DEFAULT_GEO_SECTORS,
    geoBlocks,
    geoAnchors,
    rawBusinesses,
    businesses: allBusinesses.map((b, i) => {
      const socialPreset = socialSeedMap[b.id];
      if (socialPreset) {
        return {
          ...b,
          state_id: b.state_id ?? 'state-distrito-capital',
          zone_id: b.zone_id ?? 'zone-catia',
          tags: b.tags ?? [],
          likes_count: b.likes_count ?? socialPreset.likes,
          baseline_rating: b.baseline_rating ?? socialPreset.baseRating,
          baseline_reviews_count: b.baseline_reviews_count ?? socialPreset.baseCount,
          social_profiles: b.social_profiles ?? {
            instagram_handle: socialPreset.ig,
            instagram_followers: socialPreset.igFollowers,
            tiktok_handle: socialPreset.tt,
            tiktok_followers: socialPreset.ttFollowers,
          },
          public_visibility: b.public_visibility ?? { ...DEFAULT_PUBLIC_VISIBILITY },
        };
      }

      return {
        ...b,
        state_id: b.state_id ?? 'state-distrito-capital',
        zone_id: b.zone_id ?? 'zone-catia',
        tags: b.tags ?? [],
        likes_count: b.likes_count ?? (b.is_verified ? 14 + (i % 19) : 0),
        baseline_rating: b.baseline_rating ?? (b.is_verified ? 4.6 : undefined),
        baseline_reviews_count: b.baseline_reviews_count ?? (b.is_verified ? 8 + (i % 12) : 0),
        social_profiles:
          b.social_profiles ??
          (b.is_verified
            ? {
                instagram_handle: `${b.slug.replace(/-/g, '')}.ccs`,
                instagram_followers: 2400 + i * 650,
              }
            : undefined),
        public_visibility: b.public_visibility ?? { ...DEFAULT_PUBLIC_VISIBILITY },
      };
    }),
    offers,
    conversations,
    messages,
    metrics,
    reviews: seedReviews,
    likedKeys: [],
    capturedLeads: [],
    aiposLeads,
    messageTemplates: DEFAULT_MESSAGE_TEMPLATES.map((t) => ({ ...t })),
    outboundMessageLogs: [],
    outboundMessageQueue: [],
  };
}
