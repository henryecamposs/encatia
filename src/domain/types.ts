export type CatiaSector =
  | 'bulevar-catia'
  | 'perez-bonalde'
  | 'propatria'
  | 'plaza-sucre'
  | 'los-flores'
  | 'alta-vista'
  | 'los-magallanes'
  | 'la-silsa'
  | 'casalta'
  | 'gramoven'
  | 'gato-negro'
  | 'ruperto-lugo'
  | 'otro';

export interface ZoneBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface HubPaymentInfo {
  holder_name: string;
  holder_id: string;
  pago_movil_bank: string;
  pago_movil_phone: string;
  zelle_email?: string;
  binance_id?: string;
}

export interface ZoneSectorOption {
  value: string;
  label: string;
  shortLabel: string;
}

export interface ZoneConfig {
  id: string;
  slug: string; // ej. 'catia', 'el-valle', 'petare', 'chacao', 'la-guaira'
  domain: string; // ej. 'encatia.dpana.com.ve'
  alt_domains?: string[];
  name: string; // ej. 'enCatia'
  short_name: string; // ej. 'Catia'
  city: string; // ej. 'Caracas' | 'La Guaira'
  state: string; // ej. 'Distrito Capital' | 'La Guaira'
  logo_url?: string;
  badge_count_label: string; // ej. '+100'
  status: 'active' | 'pending' | 'inactive';
  is_state_active: boolean;
  sectors: ZoneSectorOption[];
  center_lat: number;
  center_lng: number;
  bounds: ZoneBounds;
  payment_info: HubPaymentInfo;
}

export type BusinessCategory =
  | 'talleres'
  | 'barberias-estetica'
  | 'comida'
  | 'tecnicos-reparacion'
  | 'repuestos'
  | 'hogar-servicios'
  | 'salud-farmacia'
  | 'comercio-general';

export type PaymentMethod =
  | 'pago-movil'
  | 'cashea'
  | 'punto'
  | 'efectivo-usd'
  | 'efectivo-bs'
  | 'zelle'
  | 'binance';

export type BusinessPlan = 'free' | 'comercio' | 'vip';
export type BusinessStatus = 'active' | 'paused' | 'pending';
export type OfferModerationStatus = 'pending' | 'approved' | 'rejected';
export type UserRole = 'visitor' | 'merchant' | 'admin';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface DaySchedule {
  open: string; // "08:00" (24h Venezuela UTC-4)
  close: string; // "19:00" o "01:00" si cruza medianoche
  closed?: boolean;
}

export type WeeklySchedule = Record<DayKey, DaySchedule>;

export interface BusinessServiceItem {
  id: string;
  business_id: string;
  title: string;
  description?: string;
  price_label?: string;
  image_url?: string;
  sort_order: number;
}

export interface Business {
  id: string;
  slug: string;
  owner_id: string | null;
  zone_id?: string;
  name: string;
  tagline: string;
  description: string;
  category: BusinessCategory;
  sector: CatiaSector;
  custom_sector?: string;
  tags?: string[];
  landmark_reference: string;
  maps_url?: string;
  latitude?: number;
  longitude?: number;
  whatsapp_phone: string;
  merchant_pin?: string;
  cover_image_url: string;
  gallery_urls: string[];
  payment_methods: PaymentMethod[];
  has_delivery: boolean;
  schedule: WeeklySchedule;
  welcome_message: string;
  plan: BusinessPlan;
  billing_cycle?: 'monthly' | 'annual';
  trial_expires_at?: string | null;
  is_verified: boolean;
  has_aipos_express: boolean;
  status: BusinessStatus;
  services: BusinessServiceItem[];
  created_at: string;
  updated_at: string;
}

export interface Offer {
  id: string;
  business_id: string;
  title: string;
  description: string;
  badge_label: string;
  price_label?: string;
  image_url: string;
  coupon_code: string;
  moderation_status: OfferModerationStatus;
  is_active: boolean;
  is_boosted: boolean;
  boost_expires_at: string | null;
  priority_weight: number;
  expires_at: string;
  created_at: string;
}

export interface RankedOffer extends Offer {
  business: Pick<
    Business,
    | 'id'
    | 'slug'
    | 'name'
    | 'sector'
    | 'category'
    | 'whatsapp_phone'
    | 'plan'
    | 'is_verified'
    | 'landmark_reference'
    | 'zone_id'
    | 'tags'
    | 'services'
  >;
  effective_priority: number;
  has_active_boost: boolean;
}

export interface ChatConversation {
  id: string;
  business_id: string;
  offer_id: string | null;
  offer_title?: string | null;
  offer_coupon?: string | null;
  visitor_token: string;
  visitor_name: string;
  visitor_phone?: string;
  last_message_preview: string;
  last_message_at: string;
  unread_by_merchant: number;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_type: 'visitor' | 'merchant' | 'system';
  body: string;
  created_at: string;
}

export type MetricEventType =
  | 'profile_view'
  | 'offer_view'
  | 'whatsapp_click'
  | 'chat_started';

export interface MetricEvent {
  id: string;
  business_id: string;
  offer_id: string | null;
  event_type: MetricEventType;
  created_at: string;
}

export interface BusinessMetricsSummary {
  business_id: string;
  period_days: number;
  profile_views: number;
  offer_views: number;
  whatsapp_clicks: number;
  chats_started: number;
}

export type AiposLeadStatus =
  | 'nuevo'
  | 'contactado'
  | 'demo_agendada'
  | 'activo'
  | 'descartado';

export interface AiposLead {
  id: string;
  business_id: string | null;
  business_name: string;
  contact_name: string;
  whatsapp_phone: string;
  sector: CatiaSector;
  billing_need: string;
  status: AiposLeadStatus;
  notes?: string;
  created_at: string;
}
