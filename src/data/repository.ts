import type {
  AiposLead,
  AiposLeadStatus,
  Business,
  BusinessMetricsSummary,
  BusinessMetadata,
  BusinessOwnerInfo,
  BusinessPlan,
  BusinessPublicVisibility,
  BusinessReview,
  BusinessServiceItem,
  BusinessSocialProfiles,
  BusinessStatus,
  BusinessTermsAcceptance,
  ChatConversation,
  ChatMessage,
  ContactMessageRecord,
  ContactMessageStatus,
  CreateContactMessageInput,
  CreateMessageQueueInput,
  CreateNewsletterSubscriberInput,
  CreateOutboundLogInput,
  CreatePublicidadInput,
  DynamicBusinessCategory,
  GeoAnchor,
  GeoAnchorFilters,
  GeoBlock,
  GeoSector,
  GeoState,
  LeadCaptureRecord,
  MessageQueueStatus,
  MessageTemplate,
  MessageTemplateKey,
  MetricEventType,
  MigrateRawBusinessOverrides,
  NewsletterSubscriberRecord,
  Offer,
  OfferModerationStatus,
  OutboundMessageLog,
  OutboundMessageQueueItem,
  PortalSectionBanner,
  PreloadGeoLibraryResult,
  PreloadGeoLibrarySelection,
  PublicidadAd,
  PublicidadAnalyticsSummary,
  PublicidadEventMeta,
  PublicidadEventType,
  RankedOffer,
  RawBusiness,
  RawBusinessFilters,
  RawBusinessStatus,
  ResolvedTenantContext,
  RunScanJobInput,
  ScanJobRecord,
  ScanJobResult,
  UpdateMessageQueueInput,
  UpdateMessageTemplateInput,
  UpdatePublicidadInput,
  UpdateRawBusinessInput,
  ZoneConfig,
} from '@/domain/types';

export interface CreateBusinessInput {
  state_id?: string;
  zone_id?: string;
  sector_id?: string;
  block_id?: string;
  name: string;
  tagline: string;
  description: string;
  category: Business['category'];
  sector: Business['sector'];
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
  owner_info?: BusinessOwnerInfo;
  social_profiles?: BusinessSocialProfiles;
  public_visibility?: BusinessPublicVisibility;
  likes_count?: number;
  baseline_rating?: number;
  baseline_reviews_count?: number;
  google_reviews?: Business['google_reviews'];
  google_reviews_per_rating?: Business['google_reviews_per_rating'];
  google_maps_reviews_url?: string;
  metadata?: BusinessMetadata;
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

  // Maestro Multi-Tenant: Estados -> Zonas -> Sectores -> Bloques
  listGeoStates(): Promise<GeoState[]>;
  upsertGeoState(state: GeoState): Promise<GeoState>;
  listZones(stateId?: string): Promise<ZoneConfig[]>;
  upsertZone(zone: ZoneConfig): Promise<ZoneConfig>;
  resolveZoneByHost(hostname: string, slugOverride?: string | null): Promise<ZoneConfig>;
  resolveTenantByHost(
    hostname: string,
    zoneSlugOverride?: string | null,
    stateSlugOverride?: string | null,
  ): Promise<ResolvedTenantContext>;
  listGeoSectors(zoneId?: string): Promise<GeoSector[]>;
  upsertGeoSector(sector: Omit<GeoSector, 'id'> & { id?: string }): Promise<GeoSector>;
  deleteGeoSector(sectorId: string): Promise<void>;
  listGeoBlocks(sectorId?: string, zoneId?: string): Promise<GeoBlock[]>;
  upsertGeoBlock(
    block: Omit<GeoBlock, 'id' | 'raw_count'> & { id?: string; raw_count?: number },
  ): Promise<GeoBlock>;
  deleteGeoBlock(blockId: string): Promise<void>;
  generateSectorBlocks(
    sectorId: string,
    stepMeters?: number,
    excludeCodes?: string[],
  ): Promise<GeoBlock[]>;

  // Escáner Comercial, Puntos Ancla Multinivel y Biblioteca Precargable Nacional
  listGeoAnchors(zoneIdOrFilters?: string | GeoAnchorFilters): Promise<GeoAnchor[]>;
  getGeoAnchorBySlug(slug: string): Promise<GeoAnchor | null>;
  preloadGeoLibrary(selection: PreloadGeoLibrarySelection): Promise<PreloadGeoLibraryResult>;
  upsertGeoAnchor(
    anchor: Omit<GeoAnchor, 'id' | 'created_at'> & { id?: string },
  ): Promise<GeoAnchor>;
  deleteGeoAnchor(anchorId: string): Promise<void>;
  listRawBusinesses(filters?: RawBusinessFilters): Promise<RawBusiness[]>;
  listScanJobs(filters?: { zoneId?: string; sectorId?: string }): Promise<ScanJobRecord[]>;
  runGridScanJob(input: RunScanJobInput): Promise<ScanJobResult>;
  enrichWithGooglePlaces(rawId: string): Promise<RawBusiness>;
  migrateRawBusiness(
    rawId: string,
    overrides?: MigrateRawBusinessOverrides,
  ): Promise<{ rawBusiness: RawBusiness; business: Business }>;
  updateRawBusinessStatus(rawId: string, status: RawBusinessStatus): Promise<RawBusiness>;
  clearRawProspects(params: {
    zoneId?: string;
    sectorId?: string;
  }): Promise<{ deleted_raw: number; deleted_jobs: number }>;
  updateRawBusiness(rawId: string, input: UpdateRawBusinessInput): Promise<RawBusiness>;

  // Comercios
  listBusinessCategories(): Promise<DynamicBusinessCategory[]>;
  ensureBusinessCategory(
    name: string,
    source?: 'core' | 'gosom' | 'google_places' | 'manual',
    fallbackImage?: string,
  ): Promise<DynamicBusinessCategory>;
  listBusinesses(includeAll?: boolean, zoneId?: string): Promise<Business[]>;
  listVerifiedBusinesses?(zoneId?: string): Promise<Business[]>;
  getBusinessBySlug(slug: string): Promise<Business | null>;
  getBusinessById(id: string): Promise<Business | null>;
  createBusiness(input: CreateBusinessInput): Promise<Business>;
  updateBusiness(id: string, input: UpdateBusinessInput): Promise<Business>;
  rotateMerchantPin(businessId: string): Promise<{ businessId: string; pin: string }>;
  authenticateMerchantByPin(
    phone: string,
    pin: string,
  ): Promise<{ business: Business } | null>;
  acceptBusinessTerms(input: {
    businessId: string;
    termsVersion: string;
    termsSnapshot: string[];
    termsUrl: string;
    deviceId?: string;
    userAgent?: string;
  }): Promise<BusinessTermsAcceptance>;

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

  // Métricas, Reputación, Likes y Captura de Leads por Dispositivo
  recordMetric(
    businessId: string,
    eventType: MetricEventType,
    offerId?: string | null,
    deviceId?: string,
    trafficSource?: import('@/domain/types').TrafficSource,
  ): Promise<void>;
  getBusinessMetrics(businessId: string, periodDays?: number): Promise<BusinessMetricsSummary>;
  listBusinessReviews(businessId?: string): Promise<BusinessReview[]>;
  addBusinessReview(input: {
    businessId: string;
    deviceId: string;
    authorName: string;
    authorPhone?: string;
    rating: 1 | 2 | 3 | 4 | 5;
    comment: string;
  }): Promise<BusinessReview>;
  replyBusinessReviewByPin(params: {
    businessId: string;
    phone: string;
    pin: string;
    reviewId: string;
    reply: string;
  }): Promise<BusinessReview>;
  extendMerchantOfferByPin(params: {
    businessId: string;
    phone: string;
    pin: string;
    offerId: string;
    days?: number;
  }): Promise<Offer>;
  getMerchantTrafficBreakdown(
    businessId: string,
    days?: number,
  ): Promise<import('@/domain/types').MerchantTrafficBreakdown[]>;
  getMerchantRecommendations(
    businessId: string,
  ): Promise<import('@/domain/types').MerchantRecommendation[]>;
  getNearbyBlockOffers(
    lat: number,
    lng: number,
    radiusMeters?: number,
  ): Promise<import('@/domain/types').NearbyRadarResult>;
  toggleBusinessLike(
    businessId: string,
    deviceId: string,
  ): Promise<{ liked: boolean; likesCount: number }>;
  captureLead(
    input: Omit<LeadCaptureRecord, 'id' | 'created_at'>,
  ): Promise<LeadCaptureRecord>;
  listCapturedLeads(businessId?: string): Promise<LeadCaptureRecord[]>;

  // Leads AIPOS Express
  listAiposLeads(): Promise<AiposLead[]>;
  createAiposLead(input: CreateAiposLeadInput): Promise<AiposLead>;
  updateAiposLeadStatus(
    id: string,
    status: AiposLeadStatus,
    notes?: string,
  ): Promise<AiposLead>;

  // Mensajería Programable, Bitácora del Navegador y Cola de Envíos Móvil
  listMessageTemplates(): Promise<MessageTemplate[]>;
  updateMessageTemplate(
    key: MessageTemplateKey,
    input: UpdateMessageTemplateInput,
  ): Promise<MessageTemplate>;
  resetMessageTemplateToDefault(key: MessageTemplateKey): Promise<MessageTemplate>;
  logOutboundMessage(input: CreateOutboundLogInput): Promise<OutboundMessageLog>;
  listOutboundMessageLogs(): Promise<OutboundMessageLog[]>;
  listMessageQueue(status?: MessageQueueStatus | 'all'): Promise<OutboundMessageQueueItem[]>;
  enqueueOutboundMessage(input: CreateMessageQueueInput): Promise<OutboundMessageQueueItem>;
  updateMessageQueueItem(
    id: string,
    patch: UpdateMessageQueueInput,
  ): Promise<OutboundMessageQueueItem>;
  deleteMessageQueueItem(id: string): Promise<void>;

  // Analíticas de operaciones del usuario, historial de visitas y monitoreo push
  recordUserActivityBatch(
    events: import('@/domain/types').UserActivityEventInput[],
  ): Promise<{ inserted: number }>;
  upsertNotificationSubscription(
    input: import('@/domain/types').NotificationSubscriptionInput,
  ): Promise<void>;
  recordDeviceVisitedPlace(
    input: import('@/domain/types').DeviceVisitedPlaceInput,
  ): Promise<void>;
  getPushMonitoringSummary(
    days?: number,
  ): Promise<import('@/domain/types').PushMonitoringSummary>;
  getUserAnalyticsSummary(
    zoneId?: string,
    days?: number,
  ): Promise<import('@/domain/types').UserAnalyticsSummary>;
  getSearchKpis(
    zoneId?: string,
    days?: number,
  ): Promise<import('@/domain/types').SearchKpisSummary>;

  // Módulo de Publicidades (Hero Carrusel + Inline en Otros Negocios + Admin)
  listPublicidades(zoneId?: string): Promise<PublicidadAd[]>;
  createPublicidad(input: CreatePublicidadInput): Promise<PublicidadAd>;
  updatePublicidad(id: string, patch: UpdatePublicidadInput): Promise<PublicidadAd>;
  deletePublicidad(id: string): Promise<void>;
  recordPublicidadEvent(
    adId: string,
    event: PublicidadEventType,
    meta?: PublicidadEventMeta,
  ): Promise<void>;
  getPublicidadAnalyticsSummary(days?: number): Promise<PublicidadAnalyticsSummary>;
  seedPublicidades(): Promise<PublicidadAd[]>;
  listSectionBanners(): Promise<PortalSectionBanner[]>;
  upsertSectionBanner(banner: PortalSectionBanner): Promise<PortalSectionBanner>;

  // Contáctanos y Boletines por Email
  listContactMessages(): Promise<ContactMessageRecord[]>;
  createContactMessage(input: CreateContactMessageInput): Promise<ContactMessageRecord>;
  updateContactMessageStatus(
    id: string,
    status: ContactMessageStatus,
    adminNotes?: string,
  ): Promise<ContactMessageRecord>;
  listNewsletterSubscribers(): Promise<NewsletterSubscriberRecord[]>;
  subscribeNewsletter(
    input: CreateNewsletterSubscriberInput,
  ): Promise<NewsletterSubscriberRecord>;
  deleteNewsletterSubscriber(id: string): Promise<void>;

  // Utilidad demo
  resetDemoData?(): Promise<void>;
}
