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
  | 'otro'
  | (string & {});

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

export type GeoEntityStatus = 'active' | 'pending' | 'inactive';

export interface GeoState {
  id: string; // ej. 'state-distrito-capital'
  slug: string; // ej. 'caracas', 'la-guaira'
  name: string; // ej. 'Distrito Capital'
  display_city: string; // ej. 'Caracas'
  iso_region?: string; // ISO 3166-2:VE ej. 'VE-A'
  subdomain?: string; // ej. 'encaracas.esmasbarato.com'
  alt_domains?: string[];
  seo_keywords?: string[];
  seo_description?: string;
  status: GeoEntityStatus;
  center_lat: number;
  center_lng: number;
  sort_order: number;
}

export interface ZoneConfig {
  id: string;
  state_id?: string; // FK relacional a GeoState.id
  slug: string; // ej. 'catia', 'el-valle', 'petare', 'chacao', 'la-guaira'
  domain: string; // ej. 'encatia.esmasbarato.com'
  alt_domains?: string[];
  name: string; // ej. 'enCatia'
  short_name: string; // ej. 'Catia'
  city: string; // ej. 'Caracas' | 'La Guaira'
  state: string; // ej. 'Distrito Capital' | 'La Guaira'
  iso_region?: string;
  seo_keywords?: string[];
  seo_description?: string;
  logo_url?: string;
  badge_count_label: string; // ej. '+100'
  status: GeoEntityStatus;
  is_state_active: boolean;
  sectors: ZoneSectorOption[];
  center_lat: number;
  center_lng: number;
  bounds: ZoneBounds;
  payment_info: HubPaymentInfo;
}

export interface GeoSector {
  id: string; // ej. 'sec-catia-perez-bonalde'
  zone_id: string;
  slug: string; // ej. 'perez-bonalde'
  name: string;
  short_label: string;
  seo_keywords?: string[];
  seo_description?: string;
  center_lat: number;
  center_lng: number;
  bounds: ZoneBounds;
  is_active: boolean;
}

export interface GeoBlock {
  id: string;
  sector_id: string;
  zone_id: string;
  code: string; // ej. 'PB-R01-C01'
  label: string; // ej. 'Salida Metro Pérez Bonalde / Av. España'
  center_lat: number;
  center_lng: number;
  radius_m: number;
  bounds: ZoneBounds;
  is_manual: boolean;
  last_scanned_at?: string | null;
  raw_count: number;
}

export type TenantMode = 'national' | 'state' | 'zone';

export interface ResolvedTenantContext {
  mode: TenantMode;
  activeState: GeoState | null;
  activeZone: ZoneConfig | null;
  availableZonesInScope: ZoneConfig[];
}

export type BusinessCategoryCore =
  | 'talleres'
  | 'barberias-estetica'
  | 'comida'
  | 'tecnicos-reparacion'
  | 'repuestos'
  | 'hogar-servicios'
  | 'salud-farmacia'
  | 'comercio-general';

export type BusinessCategory = BusinessCategoryCore | (string & {});

export interface DynamicBusinessCategory {
  slug: BusinessCategory;
  label: string;
  short_label: string;
  fallback_image: string;
  source: 'core' | 'gosom' | 'google_places' | 'manual';
  aliases?: string[];
  usage_count?: number;
  is_active?: boolean;
  sort_order?: number;
}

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

export interface VisitorDeviceMetadata {
  device_id: string;
  user_agent: string;
  platform: string;
  language: string;
  timezone: string;
  screen_resolution: string;
  viewport: string;
  touch_points: number;
  color_scheme?: string;
  connection_type?: string;
  referrer?: string;
  captured_at: string;
}

export type LeadActionType =
  | 'coupon_reveal'
  | 'review_submitted'
  | 'business_like'
  | 'favorite_added'
  | 'claim_click'
  | 'internal_chat';

export interface LeadCaptureRecord {
  id: string;
  device_id: string;
  business_id: string;
  offer_id?: string | null;
  action_type: LeadActionType;
  visitor_name?: string;
  visitor_phone?: string;
  skipped_identity: boolean;
  device_meta: VisitorDeviceMetadata;
  created_at: string;
}

export interface BusinessOwnerInfo {
  full_name: string;
  document_id?: string;
  owner_phone: string;
  owner_email?: string;
  role_title?: string;
}

export interface BusinessSocialProfiles {
  instagram_handle?: string;
  instagram_followers?: number;
  tiktok_handle?: string;
  tiktok_followers?: number;
  facebook_url?: string;
  facebook_followers?: number;
  website_url?: string;
}

export interface BusinessPublicVisibility {
  show_likes: boolean;
  show_reviews: boolean;
  show_socials: boolean;
  show_registration_date: boolean;
}

export interface BusinessReview {
  id: string;
  business_id: string;
  device_id: string;
  author_name: string;
  author_phone?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  merchant_reply?: string | null;
  merchant_replied_at?: string | null;
  created_at: string;
}

export interface GlobalRatingSummary {
  score: number;
  total_reviews: number;
  has_ratings: boolean;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface GoogleBusinessReviewCategory {
  name: string;
  rating?: number;
  value?: string;
}

export interface GoogleBusinessReview {
  review_id?: string;
  author_name: string;
  author_avatar_url?: string;
  author_url?: string;
  language?: string;
  rating: number;
  comment: string;
  relative_time?: string;
  published_at?: string;
  images?: string[];
  owner_reply?: string;
  review_categories?: GoogleBusinessReviewCategory[];
  source: 'google_business';
}

export interface BusinessMediaPhoto {
  url: string;
  high_res_url?: string;
  category?: string;
  source?: string;
  post_url?: string;
}

export interface BusinessMediaVideo {
  url: string;
  thumbnail_url?: string;
  title?: string;
  source?: string;
}

export interface BusinessTermsAcceptance {
  accepted: true;
  accepted_at: string;
  accepted_at_caracas: string;
  terms_version: string;
  terms_url: string;
  terms_snapshot: string[];
  device_id?: string;
  user_agent?: string;
  source: 'whatsapp_link';
}

export interface BusinessMetadata {
  terms_acceptance?: BusinessTermsAcceptance;
  location?: {
    landmark_reference?: string;
    nearest_anchors?: NearestAnchorRef[];
    address_raw?: string;
    complete_address?: Record<string, unknown>;
    plus_code?: string;
    street_view_url?: string;
    timezone?: string;
    block_id?: string;
    sector_id?: string;
    sector_slug?: string;
    latitude?: number;
    longitude?: number;
  };
  google_profile?: {
    place_id?: string | null;
    cid?: string;
    data_id?: string;
    google_maps_url?: string;
    reviews_link?: string;
    is_gbp_claimed?: boolean;
    owner?: Record<string, unknown>;
    category_raw?: string;
    secondary_categories?: string[];
    suggested_category?: string;
    description_raw?: string;
    price_range?: string;
    business_status?: string;
    source_engine?: string;
    scan_job_id?: string | null;
    raw_business_id?: string;
  };
  attributes?: {
    about_raw?: Record<string, unknown> | Array<Record<string, unknown>>;
    opening_hours_raw?: Record<string, string | string[]>;
    popular_times?: Record<string, unknown>;
    credit_cards_accepted?: string;
    menu?: Record<string, unknown>;
    reservations?: unknown;
    order_online?: unknown;
    detected_keywords?: string[];
    detected_promos?: DetectedPromoSignal[];
    extra_features?: string[];
    lead_tier?: LeadTier;
    lead_score?: number;
  };
  reviews_summary?: {
    rating?: number;
    reviews_count?: number;
    reviews_per_rating?: Record<string, number>;
    review_categories?: Array<{ name: string; count: number }>;
    reviews_link?: string;
    last_synced_at?: string;
    last_sync_source?: 'gosom' | 'google_places' | 'manual';
  };
  media?: {
    cover_url?: string;
    street_view_url?: string;
    google_photos_url?: string;
    photos?: BusinessMediaPhoto[];
    videos?: BusinessMediaVideo[];
  };
  [key: string]: unknown;
}

export interface Business {
  id: string;
  slug: string;
  owner_id: string | null;
  state_id?: string;
  zone_id?: string;
  sector_id?: string;
  block_id?: string;
  name: string;
  tagline: string;
  description: string;
  category: BusinessCategory;
  sector: CatiaSector;
  custom_sector?: string;
  tags?: string[];
  landmark_reference: string;
  maps_url?: string;
  gbp_place_id?: string;
  gbp_review_url?: string;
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
  owner_info?: BusinessOwnerInfo;
  social_profiles?: BusinessSocialProfiles;
  public_visibility?: BusinessPublicVisibility;
  likes_count?: number;
  baseline_rating?: number;
  baseline_reviews_count?: number;
  google_reviews?: GoogleBusinessReview[];
  google_reviews_per_rating?: Record<string, number>;
  google_maps_reviews_url?: string;
  metadata?: BusinessMetadata;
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
    | 'likes_count'
    | 'baseline_rating'
    | 'baseline_reviews_count'
    | 'public_visibility'
    | 'latitude'
    | 'longitude'
    | 'schedule'
    | 'payment_methods'
    | 'cover_image_url'
    | 'tagline'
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
  | 'chat_started'
  | 'coupon_reveal'
  | 'review_submitted'
  | 'business_like'
  | 'favorite_added'
  | 'claim_click';

export type TrafficSource =
  | 'qr_fachada'
  | 'google_seo'
  | 'radar_gps'
  | 'internal_search'
  | 'social_share'
  | 'direct';

export interface MetricEvent {
  id: string;
  business_id: string;
  offer_id: string | null;
  event_type: MetricEventType;
  device_id?: string;
  traffic_source?: TrafficSource;
  created_at: string;
}

export interface BusinessMetricsSummary {
  business_id: string;
  period_days: number;
  profile_views: number;
  offer_views: number;
  whatsapp_clicks: number;
  chats_started: number;
  coupon_leads?: number;
  likes_count?: number;
  favorites_count?: number;
  reviews_count?: number;
  average_rating?: number;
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

export type GeoAnchorType =
  | 'BANK'
  | 'RETAIL_CHAIN'
  | 'METRO'
  | 'PLAZA'
  | 'MALL'
  | 'HOSPITAL'
  | 'UNIVERSITY'
  | 'TERMINAL'
  | 'MARKET'
  | 'PUBLIC_OFFICE'
  | 'LANDMARK';
export type LeadTier = 'A' | 'B' | 'C';
export type RawBusinessStatus = 'RAW' | 'ENRICHED' | 'MIGRATED' | 'DISCARDED';
export type ScanEngine = 'gosom_maps' | 'google_places' | 'demo_simulation';
export type ScanScope = 'block' | 'sector' | 'zone';

export interface GeoAnchor {
  id: string;
  slug?: string;
  state_id?: string;
  zone_id: string;
  sector_id?: string;
  block_id?: string;
  sector_slug?: string;
  name: string;
  anchor_type: GeoAnchorType;
  address_short: string;
  latitude: number;
  longitude: number;
  is_popular?: boolean;
  seo_aliases?: string[];
  is_active: boolean;
  created_at: string;
}

export interface GeoAnchorFilters {
  stateId?: string;
  zoneId?: string;
  sectorId?: string;
  blockId?: string;
  anchorType?: GeoAnchorType | 'all';
  query?: string;
}

export interface PreloadGeoLibrarySelection {
  scope: 'all_venezuela' | 'state' | 'zone';
  state_id?: string;
  zone_id?: string;
  include_blocks: boolean;
  include_anchors: boolean;
  overwrite_existing?: boolean;
}

export interface PreloadGeoLibraryResult {
  states_upserted: number;
  zones_upserted: number;
  sectors_upserted: number;
  blocks_upserted: number;
  anchors_upserted: number;
}

export interface GeoSeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  h1: string;
  answerSummary: string;
  keywords: string[];
  isoRegion: string;
  placename: string;
  latitude: number;
  longitude: number;
  ogImage: string;
  ogType?: 'website' | 'business.business' | 'place';
  noindex?: boolean;
  jsonLdGraph?: Record<string, unknown>[];
}

export interface NearestAnchorRef {
  anchor_id: string;
  name: string;
  anchor_type: GeoAnchorType;
  distance_m: number;
}

export interface DetectedPromoSignal {
  keyword: string;
  snippet: string;
  source: 'bio' | 'post' | 'website' | 'maps';
  captured_at: string;
}

export interface RawBusiness {
  id: string;
  place_id: string | null;
  cid?: string;
  scan_job_id?: string | null;
  state_id: string;
  zone_id: string;
  sector_id?: string;
  sector_slug: string;
  block_id?: string;
  name: string;
  category: string;
  suggested_category: BusinessCategory;
  phone_raw?: string;
  whatsapp_e164?: string;
  whatsapp_verified: boolean;
  email?: string;
  website?: string;
  instagram_handle?: string;
  instagram_followers?: number;
  tiktok_url?: string;
  google_maps_url?: string;
  is_gbp_claimed?: boolean;
  opening_hours_raw?: Record<string, string | string[]>;
  photos_urls?: string[];
  address_raw: string;
  latitude: number;
  longitude: number;
  rating?: number;
  reviews_count: number;
  google_reviews?: GoogleBusinessReview[];
  reviews_per_rating?: Record<string, number>;
  description_raw?: string;
  about_raw?: Record<string, unknown> | Array<Record<string, unknown>>;
  price_range?: string;
  plus_code?: string;
  reviews_link?: string;
  nearest_anchors: NearestAnchorRef[];
  landmark_reference: string;
  detected_keywords: string[];
  detected_promos: DetectedPromoSignal[];
  lead_tier: LeadTier;
  lead_score: number;
  status: RawBusinessStatus;
  migrated_business_id?: string | null;
  source_engine: ScanEngine;
  raw_payload?: Record<string, unknown>;
  enriched_at?: string | null;
  migrated_at?: string | null;
  created_at: string;
}

export interface RawBusinessFilters {
  stateId?: string;
  zoneId?: string;
  sectorId?: string;
  sectorSlug?: string;
  blockId?: string;
  leadTier?: LeadTier | 'all';
  status?: RawBusinessStatus | 'all';
  keyword?: string;
  onlyUnclaimedGbp?: boolean;
}

export interface UpdateRawBusinessInput {
  name?: string;
  category?: string;
  suggested_category?: BusinessCategory;
  phone_raw?: string | null;
  whatsapp_e164?: string | null;
  whatsapp_verified?: boolean;
  email?: string | null;
  website?: string | null;
  instagram_handle?: string | null;
  instagram_followers?: number | null;
  tiktok_url?: string | null;
  google_maps_url?: string | null;
  is_gbp_claimed?: boolean;
  address_raw?: string;
  description_raw?: string | null;
  price_range?: string | null;
  latitude?: number;
  longitude?: number;
  rating?: number | null;
  reviews_count?: number;
  nearest_anchors?: NearestAnchorRef[];
  landmark_reference?: string;
  detected_keywords?: string[];
  detected_promos?: DetectedPromoSignal[];
  photos_urls?: string[];
  google_reviews?: GoogleBusinessReview[];
  raw_payload?: Record<string, unknown>;
  status?: RawBusinessStatus;
}

export interface MigrateRawBusinessOverrides {
  whatsapp_phone?: string;
  category?: BusinessCategory;
  sector?: CatiaSector;
  custom_sector?: string;
  plan?: BusinessPlan;
  is_verified?: boolean;
  status?: BusinessStatus;
  landmark_reference?: string;
  description?: string;
  cover_image_url?: string;
  gallery_urls?: string[];
  tags?: string[];
  extra_features?: string[];
  additional_reviews?: GoogleBusinessReview[];
  payment_methods?: PaymentMethod[];
  has_delivery?: boolean;
  allowWithoutPhone?: boolean;
}

export interface RunScanJobInput {
  state_id: string;
  zone_id: string;
  sector_id: string;
  sector_slug: string;
  scope?: ScanScope;
  block_ids?: string[];
  engine: ScanEngine;
  center_lat?: number;
  center_lng?: number;
  radius_m?: number;
  force_rescan?: boolean;
  categories?: string[];
  extra_tags?: string[];
}

export interface ScanJobRecord {
  id: string;
  state_id: string;
  zone_id: string;
  sector_id: string;
  block_ids: string[];
  engine: ScanEngine;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'PARTIAL';
  total_blocks: number;
  scanned_blocks: number;
  raw_found: number;
  dedup_skipped: number;
  center_lat?: number | null;
  center_lng?: number | null;
  radius_m?: number | null;
  force_rescan?: boolean;
  error_message?: string | null;
  started_at?: string | null;
  finished_at?: string | null;
  created_at: string;
}

export interface ScanJobResult {
  job_id: string;
  engine: ScanEngine;
  scanned_blocks: number;
  added_count: number;
  deduplicated_count: number;
  anchored_under_300m_count: number;
  async_pending?: boolean;
}

export interface ResolveGoogleLinkRequest {
  url: string;
}

export interface ResolvedGoogleBusinessData {
  resolved_url: string;
  source: 'cache' | 'gosom' | 'google_places' | 'url_metadata' | 'demo';
  name: string;
  category?: string;
  suggested_category?: BusinessCategory;
  address_short?: string;
  landmark_reference?: string;
  latitude?: number;
  longitude?: number;
  whatsapp_phone?: string;
  instagram_handle?: string;
  website?: string;
  cid?: string;
  place_id?: string;
  data_id?: string;
  rating?: number;
  reviews_count?: number;
  reviews_link?: string;
  plus_code?: string;
  price_range?: string;
  photos_urls?: string[];
  google_reviews?: GoogleBusinessReview[];
  reviews_per_rating?: Record<string, number>;
  about_raw?: Record<string, unknown> | Array<Record<string, unknown>>;
  raw_payload?: Record<string, unknown>;
  weekly_schedule?: WeeklySchedule;
}

export interface SyncGoogleBusinessRequest {
  google_url?: string;
  merchant_phone?: string;
  merchant_pin?: string;
  admin_access_token?: string;
  force?: boolean;
  sync_mode?: 'single' | 'sector' | 'block';
  sync_structure?: boolean;
  fetch_all_reviews?: boolean;
}

export interface SyncGoogleBusinessResponse {
  ok: boolean;
  business_id: string;
  source: 'gosom' | 'gosom+playwright' | 'google_places';
  place_id: string | null;
  rating: number | null;
  reviews_count: number;
  google_reviews_saved: number;
  google_reviews_new: number;
  photos_added: number;
  structure_updated?: boolean;
  reviews_per_rating: Record<string, number>;
  google_maps_reviews_url: string | null;
  synced_at: string;
  business: Business;
}

export interface GoogleReviewsPageResponse {
  items: GoogleBusinessReview[];
  total: number;
  baseline_reviews_count: number;
  offset: number;
  limit: number;
  next_offset: number | null;
}

export interface GoogleSyncLogRecord {
  id: string;
  business_id: string;
  zone_id?: string | null;
  sector_id?: string | null;
  block_id?: string | null;
  business_name: string;
  sector_label?: string | null;
  sync_mode: 'single' | 'sector' | 'block';
  status: 'ok' | 'error';
  error_message?: string | null;
  rating?: number | null;
  reviews_count: number;
  google_reviews_saved: number;
  google_reviews_new: number;
  photos_added: number;
  structure_updated: boolean;
  synced_at: string;
}

export type MessageChannel =
  | 'whatsapp'
  | 'email'
  | 'instagram'
  | 'tiktok'
  | 'facebook'
  | 'web_share';

export type MessageDirection =
  | 'system_to_merchant'
  | 'merchant_to_system'
  | 'visitor_to_merchant'
  | 'visitor_to_system'
  | 'social_share';

export type MessageTemplateKey =
  | 'scanner_prospect_approved'
  | 'scanner_prospect_precontact'
  | 'field_quick_register_welcome'
  | 'offer_approved_notify_merchant'
  | 'aipos_lead_admin_followup'
  | 'merchant_pin_recovery_delivery'
  | 'merchant_pin_recovery_request'
  | 'merchant_business_created_to_system'
  | 'merchant_offer_created_to_system'
  | 'merchant_vip_boost_request'
  | 'visitor_to_business_whatsapp'
  | 'visitor_to_business_chat_offer'
  | 'claim_business_to_support'
  | 'aipos_lead_to_sales'
  | 'footer_general_support_whatsapp'
  | 'footer_sales_email'
  | 'share_site_with_users'
  | 'share_publication_instagram'
  | 'share_publication_tiktok'
  | 'share_publication_facebook'
  | 'share_publication_whatsapp';

export interface MessageTemplate {
  key: MessageTemplateKey;
  name: string;
  description: string;
  channel: MessageChannel;
  direction: MessageDirection;
  subject_template?: string | null;
  body_template: string;
  default_recipient?: string | null;
  available_variables: string[];
  is_active: boolean;
  updated_at: string;
}

export interface UpdateMessageTemplateInput {
  name?: string;
  description?: string;
  subject_template?: string | null;
  body_template: string;
  default_recipient?: string | null;
  is_active?: boolean;
}

export type MessageActorRole = 'visitor' | 'merchant' | 'super_admin' | 'data_loader';

export interface OutboundMessageLog {
  id: string;
  template_key: MessageTemplateKey;
  channel: MessageChannel;
  direction: MessageDirection;
  recipient_target: string;
  recipient_label?: string | null;
  business_id?: string | null;
  offer_id?: string | null;
  raw_business_id?: string | null;
  rendered_subject?: string | null;
  rendered_body: string;
  target_url: string;
  source_context: string;
  actor_role: MessageActorRole;
  device_id: string;
  created_at: string;
}

export type CreateOutboundLogInput = Omit<OutboundMessageLog, 'id' | 'created_at'>;

export type MessageQueueStatus = 'queued' | 'sent' | 'cancelled';

export interface OutboundMessageQueueItem {
  id: string;
  template_key: MessageTemplateKey;
  channel: 'whatsapp';
  recipient_phone: string;
  recipient_name: string;
  sector_label?: string | null;
  business_id?: string | null;
  offer_id?: string | null;
  raw_business_id?: string | null;
  rendered_body: string;
  status: MessageQueueStatus;
  source_context: string;
  queued_by_role: 'super_admin' | 'data_loader';
  queued_by_email?: string | null;
  created_at: string;
  sent_at?: string | null;
}

export interface CreateMessageQueueInput {
  template_key: MessageTemplateKey;
  recipient_phone: string;
  recipient_name: string;
  sector_label?: string | null;
  business_id?: string | null;
  offer_id?: string | null;
  raw_business_id?: string | null;
  rendered_body: string;
  source_context: string;
  queued_by_role: 'super_admin' | 'data_loader';
  queued_by_email?: string | null;
}

export interface UpdateMessageQueueInput {
  status?: MessageQueueStatus;
  rendered_body?: string;
  sent_at?: string | null;
}

export type UserActivityEventType =
  | 'page_view'
  | 'zone_selected'
  | 'business_viewed'
  | 'offer_viewed'
  | 'coupon_revealed'
  | 'filter_applied'
  | 'filter_cleared'
  | 'search_performed'
  | 'site_shared'
  | 'site_favorited'
  | 'publication_shared'
  | 'business_liked'
  | 'business_favorited'
  | 'offer_favorited'
  | 'whatsapp_clicked'
  | 'chat_started'
  | 'review_submitted'
  | 'notifications_enabled'
  | 'notifications_dismissed'
  | 'radar_block_entered'
  | 'coupon_saved_wallet'
  | 'qr_fachada_scanned';

export interface UserActivityEventInput {
  id?: string;
  device_id: string;
  session_id: string;
  user_role: string;
  event_type: UserActivityEventType;
  state_id?: string | null;
  zone_id?: string | null;
  sector_slug?: string | null;
  business_id?: string | null;
  offer_id?: string | null;
  anchor_id?: string | null;
  search_query?: string | null;
  filters_snapshot?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  created_at?: string;
}

export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export interface NotificationSubscriptionInput {
  device_id: string;
  opted_in: boolean;
  permission_state: NotificationPermissionState;
  preferred_zone_id?: string | null;
  preferred_sector_slug?: string | null;
  favorite_business_ids?: string[];
  subscriber_role?: 'visitor' | 'merchant';
  merchant_business_id?: string | null;
  push_endpoint?: string | null;
  push_p256dh?: string | null;
  push_auth?: string | null;
  device_meta?: Record<string, unknown>;
}

export interface SavedWalletCoupon {
  id: string;
  offer_id: string;
  business_id: string;
  business_name: string;
  business_slug: string;
  business_whatsapp: string;
  sector_label: string;
  offer_title: string;
  discount_label: string;
  coupon_code: string;
  valid_until: string;
  saved_at: string;
  qr_payload: string;
}

export interface NearbyRadarOffer {
  offer_id: string;
  business_id: string;
  business_name: string;
  business_slug: string;
  category: BusinessCategory;
  sector_label: string;
  offer_title: string;
  discount_label: string;
  valid_until: string;
  distance_m: number;
  block_id?: string | null;
  block_label?: string | null;
  accepts_cashea: boolean;
}

export interface NearbyRadarResult {
  block: { id: string; code: string; label: string; zone_id?: string | null; sector_slug?: string | null } | null;
  nearest_anchor: { name: string; distance_m: number } | null;
  offers: NearbyRadarOffer[];
  checked_at: string;
  newly_enqueued_count?: number;
  ready_to_notify_offers?: NearbyRadarOffer[];
  deferred_count?: number;
  already_sent_count?: number;
  dispatch?: {
    scanned: number;
    dispatched_vapid: number;
    deferred: number;
    awaiting_in_app: number;
    expired: number;
  };
}

export interface MerchantRecommendation {
  id: string;
  kind: 'demand_gap' | 'peak_window' | 'offer_expiring' | 'inactivity_nudge';
  title: string;
  description: string;
  metric_badge: string;
  suggested_offer_title?: string;
  suggested_tag?: string;
}

export interface MerchantTrafficBreakdown {
  source: TrafficSource;
  label: string;
  count: number;
}

export interface DeviceVisitedPlaceInput {
  device_id: string;
  zone_id?: string | null;
  sector_slug?: string | null;
  block_id?: string | null;
  business_id?: string | null;
  category?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  visit_source?: string;
}

export interface PushCampaignRecord {
  id: string;
  title: string;
  body: string;
  target_url: string;
  category: string;
  zone_id?: string | null;
  sector_slug?: string | null;
  block_id?: string | null;
  business_id?: string | null;
  radius_m: number;
  matched_count: number;
  enqueued_count: number;
  sent_count: number;
  failed_count: number;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  created_by?: string;
  created_at: string;
}

export interface PushDispatchLogRecord {
  id: string;
  device_id: string;
  campaign_id?: string | null;
  business_id?: string | null;
  offer_id?: string | null;
  category: string;
  title: string;
  body: string;
  status: 'sent' | 'failed' | 'expired';
  sent_at: string;
}

export interface BlockOfferQueueItem {
  id: string;
  device_id: string;
  offer_id: string;
  business_id: string;
  business_name: string;
  business_slug: string;
  offer_title: string;
  discount_label: string;
  zone_id?: string | null;
  sector_slug?: string | null;
  block_id?: string | null;
  block_label?: string | null;
  distance_m?: number | null;
  trigger_source: 'gps_visit' | 'offer_approved' | 'admin_manual';
  status:
    | 'queued'
    | 'deferred_quiet_hours'
    | 'deferred_daily_cap'
    | 'deferred_business_cooldown'
    | 'sent'
    | 'delivered_in_app'
    | 'failed'
    | 'expired'
    | 'cancelled';
  reason?: string | null;
  scheduled_after: string;
  attempts: number;
  last_error?: string | null;
  sent_at?: string | null;
  created_at: string;
  has_vapid: boolean;
}

export interface RecentBlockVisitorRecord {
  id: string;
  device_id: string;
  zone_id?: string | null;
  sector_slug?: string | null;
  block_id?: string | null;
  block_label?: string | null;
  visit_source: string;
  visit_count: number;
  last_visited_at: string;
  has_vapid: boolean;
}

export interface PushMonitoringSummary {
  period_days: number;
  active_vapid_subscribers: number;
  merchant_vapid_subscribers: number;
  visited_places_records: number;
  unique_visited_devices: number;
  sent_count: number;
  failed_count: number;
  expired_count: number;
  queue_ready_count?: number;
  queue_deferred_count?: number;
  queue_sent_count?: number;
  campaigns: PushCampaignRecord[];
  recent_logs: PushDispatchLogRecord[];
  offer_queue?: BlockOfferQueueItem[];
  recent_visitors?: RecentBlockVisitorRecord[];
}

export interface UserAnalyticsSummary {
  period_days: number;
  total_events: number;
  unique_devices: number;
  site_favorites: number;
  site_shares: number;
  notifications_opted_in: number;
  top_businesses: Array<{
    business_key: string;
    business_name: string;
    views_count: number;
  }>;
  top_filters: Array<{
    filter_key: string;
    filter_value: string;
    uses_count: number;
  }>;
  top_searches: Array<{
    query: string;
    searches_count: number;
  }>;
}

export interface SearchKpisSummary {
  period_days: number;
  total_searches: number;
  unique_searchers: number;
  zero_result_searches: number;
  zero_result_rate: number;
  avg_results_per_search: number;
  top_queries: Array<{
    query: string;
    searches_count: number;
    unique_devices: number;
    avg_results: number;
    zero_results_count: number;
    last_searched_at: string;
  }>;
  zero_result_queries: Array<{
    query: string;
    searches_count: number;
    last_searched_at: string;
  }>;
  daily_trend: Array<{
    day: string;
    searches_count: number;
    zero_results_count: number;
  }>;
}

export interface VisitedBusinessEntry {
  business_id: string;
  slug: string;
  name: string;
  category: string;
  sector: string;
  zone_id?: string;
  views_count: number;
  last_viewed_at: string;
}

export interface FilterUsageEntry {
  key: string;
  value: string;
  uses_count: number;
  last_used_at: string;
}

export interface LocalUserAnalyticsProfile {
  device_id: string;
  updated_at: string;
  site_favorited: boolean;
  notifications_opted_in: boolean;
  visited_businesses: VisitedBusinessEntry[];
  used_filters: FilterUsageEntry[];
  recent_searches: string[];
  recent_operations: UserActivityEventInput[];
}

export type OutboundDeliveryChannel = 'whatsapp_web' | 'botdpanasoft';

export interface BotDpanaSoftSendResult {
  ok: boolean;
  deliveryMode?: 'free_text_24h' | 'meta_template';
  deduplicated?: boolean;
  conversationId?: string | null;
  waMessageId?: string | null;
  sourceSystem?: string;
  sourceDomain?: string;
  dailySentCount?: number;
  dailyLimit?: number;
  code?: string;
  error?: string;
  canFallbackToWaMe?: boolean;
}

export interface BotDpanaSoftStatus {
  ok: boolean;
  configured: boolean;
  systemKey: string;
  displayName?: string;
  dailySentCount: number;
  dailyLimit: number;
  hasMetaTemplate: boolean;
  metaTemplateName: string | null;
  metaTemplateLang?: string;
  error?: string;
}

export type PublicidadPlacement = 'hero' | 'inline' | 'both';
export type PublicidadBillingStatus = 'pending' | 'paid' | 'courtesy' | 'expired';
export type PublicidadColSpan = 1 | 2 | 4;
export type PublicidadSectionKey =
  | 'hero_banner'
  | 'extra_2col'
  | 'verified'
  | 'offers_fill'
  | 'inline_community'
  | 'system_ads';

export interface PublicidadAd {
  id: string;
  business_id: string | null;
  business_name: string;
  business_slug: string;
  zone_id: string;
  title: string;
  subtitle: string;
  cta_label: string;
  badge_label: string;
  placement: PublicidadPlacement;
  col_span: PublicidadColSpan;
  show_in_hero_banner: boolean;
  show_in_extra_2col: boolean;
  show_in_verified: boolean;
  is_system_ad: boolean;
  mobile_banner_url: string;
  web_banner_url: string;
  display_duration_sec: number;
  starts_at: string;
  expires_at: string;
  cost_usd: number;
  currency: string;
  billing_status: PublicidadBillingStatus;
  priority_weight: number;
  target_category?: string | null;
  impressions_count: number;
  clicks_count: number;
  total_view_seconds?: number;
  is_active: boolean;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatePublicidadInput {
  business_id?: string | null;
  business_name: string;
  business_slug: string;
  zone_id?: string;
  title: string;
  subtitle: string;
  cta_label?: string;
  badge_label?: string;
  placement: PublicidadPlacement;
  col_span?: PublicidadColSpan;
  show_in_hero_banner?: boolean;
  show_in_extra_2col?: boolean;
  show_in_verified?: boolean;
  is_system_ad?: boolean;
  mobile_banner_url: string;
  web_banner_url: string;
  display_duration_sec: number;
  duration_days?: number;
  starts_at?: string;
  expires_at?: string;
  cost_usd: number;
  currency?: string;
  billing_status?: PublicidadBillingStatus;
  priority_weight?: number;
  target_category?: string | null;
  is_active?: boolean;
  notes?: string | null;
}

export type UpdatePublicidadInput = Partial<CreatePublicidadInput>;

export type PublicidadEventType = 'impression' | 'click' | 'view_time';

export interface PublicidadEventMeta {
  zoneId?: string;
  section?: PublicidadSectionKey;
  viewSeconds?: number;
}

export interface PublicidadZoneStat {
  zone_id: string;
  impressions_count: number;
  view_seconds_total: number;
  clicks_count: number;
}

export interface PublicidadAdStat {
  ad_id: string;
  title: string;
  business_name: string;
  impressions_count: number;
  view_seconds_total: number;
  clicks_count: number;
  zones_seen: string[];
}

export interface PublicidadAnalyticsSummary {
  total_impressions: number;
  total_view_seconds: number;
  total_clicks: number;
  by_zone: PublicidadZoneStat[];
  by_ad: PublicidadAdStat[];
}

export type PortalSectionKey = 'ofertas' | 'comercios' | 'otros_comercios';

export interface PortalSectionBanner {
  section_key: PortalSectionKey;
  title: string;
  subtitle: string;
  badge_text: string;
  bg_image_url: string;
  bg_color: string;
  text_color: string;
  is_active: boolean;
  updated_at: string;
}

export type ContactMessageChannel = 'whatsapp_mobile' | 'web_notification';
export type ContactMessageStatus = 'new' | 'contacted' | 'resolved';

export interface ContactMessageRecord {
  id: string;
  zone_id: string;
  channel: ContactMessageChannel;
  sender_name: string;
  sender_contact: string;
  message: string;
  device_id?: string | null;
  status: ContactMessageStatus;
  admin_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateContactMessageInput {
  zone_id?: string;
  channel: ContactMessageChannel;
  sender_name: string;
  sender_contact?: string;
  message: string;
  device_id?: string | null;
}

export interface NewsletterSubscriberRecord {
  id: string;
  zone_id: string;
  email: string;
  device_id?: string | null;
  source: string;
  is_active: boolean;
  created_at: string;
}

export interface CreateNewsletterSubscriberInput {
  zone_id?: string;
  email: string;
  device_id?: string | null;
  source?: string;
}
