import type {
  AiposLead,
  AiposLeadStatus,
  Business,
  BusinessMetricsSummary,
  BusinessPlan,
  BusinessServiceItem,
  BusinessStatus,
  ChatConversation,
  ChatMessage,
  MetricEventType,
  Offer,
  OfferModerationStatus,
  RankedOffer,
  ZoneConfig,
} from '@/domain/types';

export interface CreateBusinessInput {
  zone_id?: string;
  name: string;
  tagline: string;
  description: string;
  category: Business['category'];
  sector: Business['sector'];
  custom_sector?: string;
  tags?: string[];
  landmark_reference: string;
  maps_url?: string;
  latitude?: number;
  longitude?: number;
  whatsapp_phone: string;
  merchant_pin?: string;
  cover_image_url?: string;
  gallery_urls?: string[];
  payment_methods: Business['payment_methods'];
  has_delivery: boolean;
  schedule?: Business['schedule'];
  welcome_message: string;
  plan?: BusinessPlan;
  billing_cycle?: 'monthly' | 'annual';
  trial_expires_at?: string | null;
  is_verified?: boolean;
  has_aipos_express?: boolean;
  status?: BusinessStatus;
  services?: Array<Omit<BusinessServiceItem, 'id' | 'business_id'> & { id?: string }>;
}

export interface UpdateBusinessInput extends Partial<CreateBusinessInput> {
  merchant_pin?: string;
}

export interface CreateOfferInput {
  business_id: string;
  title: string;
  description: string;
  badge_label: string;
  price_label?: string;
  image_url?: string;
  duration_days: number;
  autoApprove?: boolean;
}

export interface UpdateOfferAdminInput {
  moderation_status?: OfferModerationStatus;
  is_active?: boolean;
  is_boosted?: boolean;
  boost_hours?: number | null;
  priority_weight?: number;
}

export interface CreateAiposLeadInput {
  business_id?: string | null;
  business_name: string;
  contact_name: string;
  whatsapp_phone: string;
  sector: Business['sector'];
  billing_need: string;
}

export interface EnCatiaRepository {
  readonly mode: 'demo' | 'supabase';

  // Maestro de Zonas del Hub
  listZones(): Promise<ZoneConfig[]>;
  upsertZone(zone: ZoneConfig): Promise<ZoneConfig>;
  resolveZoneByHost(hostname: string, slugOverride?: string | null): Promise<ZoneConfig>;

  // Comercios
  listBusinesses(includeAll?: boolean, zoneId?: string): Promise<Business[]>;
  getBusinessBySlug(slug: string): Promise<Business | null>;
  getBusinessById(id: string): Promise<Business | null>;
  createBusiness(input: CreateBusinessInput): Promise<Business>;
  updateBusiness(id: string, input: UpdateBusinessInput): Promise<Business>;
  rotateMerchantPin(businessId: string): Promise<{ businessId: string; pin: string }>;
  authenticateMerchantByPin(
    phone: string,
    pin: string,
  ): Promise<{ business: Business } | null>;

  // Ofertas
  listAllOffers(): Promise<Offer[]>;
  listOffersByBusiness(businessId: string): Promise<Offer[]>;
  listRankedOffers(now?: Date): Promise<RankedOffer[]>;
  createOffer(input: CreateOfferInput): Promise<Offer>;
  updateOffer(id: string, input: UpdateOfferAdminInput): Promise<Offer>;

  // Chat híbrido
  listConversations(businessId: string): Promise<ChatConversation[]>;
  listVisitorConversations(visitorToken: string): Promise<ChatConversation[]>;
  getVisitorConversation(
    businessId: string,
    visitorToken: string,
  ): Promise<ChatConversation | null>;
  listMessages(conversationId: string): Promise<ChatMessage[]>;
  sendVisitorMessage(params: {
    businessId: string;
    offerId?: string | null;
    visitorToken: string;
    visitorName: string;
    visitorPhone?: string;
    body: string;
  }): Promise<{ conversation: ChatConversation; message: ChatMessage }>;
  sendMerchantReply(params: {
    conversationId: string;
    body: string;
  }): Promise<ChatMessage>;
  markConversationRead(conversationId: string): Promise<void>;

  // Métricas
  recordMetric(
    businessId: string,
    eventType: MetricEventType,
    offerId?: string | null,
  ): Promise<void>;
  getBusinessMetrics(businessId: string, periodDays?: number): Promise<BusinessMetricsSummary>;

  // Leads AIPOS Express
  listAiposLeads(): Promise<AiposLead[]>;
  createAiposLead(input: CreateAiposLeadInput): Promise<AiposLead>;
  updateAiposLeadStatus(
    id: string,
    status: AiposLeadStatus,
    notes?: string,
  ): Promise<AiposLead>;

  // Utilidad demo
  resetDemoData?(): Promise<void>;
}
