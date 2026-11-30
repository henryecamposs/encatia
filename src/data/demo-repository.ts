import { DEFAULT_WEEKLY_SCHEDULE, DEFAULT_ZONES, getCategoryFallbackImage } from '@/domain/constants';
import {
  createUniqueSlug,
  generateCouponCode,
  generateMerchantPin,
  isBusinessVisiblePublicly,
  normalizeVenezuelanPhone,
  rankActiveOffers,
} from '@/domain/offer-ranking';
import { addHoursCaracasIso, getCaracasNow } from '@/domain/time-caracas';
import type {
  AiposLead,
  AiposLeadStatus,
  Business,
  BusinessMetricsSummary,
  ChatConversation,
  ChatMessage,
  MetricEventType,
  Offer,
  RankedOffer,
  ZoneConfig,
} from '@/domain/types';
import type {
  CreateAiposLeadInput,
  CreateBusinessInput,
  CreateOfferInput,
  EnCatiaRepository,
  UpdateBusinessInput,
  UpdateOfferAdminInput,
} from './repository';
import {
  createCatiaSeedSnapshot,
  DEMO_SCHEMA_VERSION,
  type DemoStoreSnapshot,
} from './seed-catia';

export const DEMO_STORAGE_KEY = 'encatia_demo_db_v1';

function isValidSnapshot(value: unknown): value is DemoStoreSnapshot {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<DemoStoreSnapshot>;
  return (
    candidate.version === DEMO_SCHEMA_VERSION &&
    Array.isArray(candidate.businesses) &&
    Array.isArray(candidate.offers) &&
    Array.isArray(candidate.conversations) &&
    Array.isArray(candidate.messages) &&
    Array.isArray(candidate.metrics) &&
    Array.isArray(candidate.aiposLeads)
  );
}

export class DemoLocalRepository implements EnCatiaRepository {
  readonly mode = 'demo' as const;
  private memoryFallback: DemoStoreSnapshot | null = null;

  private load(): DemoStoreSnapshot {
    if (typeof window === 'undefined' || !window.localStorage) {
      if (!this.memoryFallback) {
        this.memoryFallback = createCatiaSeedSnapshot();
      }
      return this.memoryFallback;
    }

    try {
      const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (!raw) {
        const seeded = createCatiaSeedSnapshot();
        this.save(seeded);
        return seeded;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!isValidSnapshot(parsed)) {
        const seeded = createCatiaSeedSnapshot();
        this.save(seeded);
        return seeded;
      }
      // Si la base local previa no tenía comercios comunitarios estándar, incorporar semilla
      if (parsed.businesses.filter((b) => !b.is_verified).length < 20) {
        const fresh = createCatiaSeedSnapshot();
        const existingIds = new Set(parsed.businesses.map((b) => b.id));
        const missing = fresh.businesses.filter((b) => !existingIds.has(b.id));
        parsed.businesses.push(...missing);
        this.save(parsed);
      }
      return parsed;
    } catch {
      // Recuperación limpia ante JSON corrupto en localStorage (Review Focus #4)
      const seeded = createCatiaSeedSnapshot();
      this.save(seeded);
      return seeded;
    }
  }

  private save(snapshot: DemoStoreSnapshot): void {
    this.memoryFallback = snapshot;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(snapshot));
      } catch {
        // Quota excedida con muchas imágenes base64: mantener estado en memoria
      }
    }
  }

  async listZones(): Promise<ZoneConfig[]> {
    const db = this.load();
    const baseZones = db.zones && db.zones.length > 0 ? db.zones : DEFAULT_ZONES;
    return baseZones.map((z) => {
      const defaultMatch = DEFAULT_ZONES.find((d) => d.slug === z.slug || d.id === z.id);
      return {
        ...z,
        logo_url: defaultMatch?.logo_url ?? z.logo_url,
      };
    });
  }

  async upsertZone(zone: ZoneConfig): Promise<ZoneConfig> {
    const db = this.load();
    const zones = [...(db.zones && db.zones.length > 0 ? db.zones : DEFAULT_ZONES)];
    const idx = zones.findIndex((z) => z.id === zone.id || z.slug === zone.slug);
    if (idx === -1) {
      zones.push(zone);
    } else {
      zones[idx] = zone;
    }
    db.zones = zones;
    this.save(db);
    return zone;
  }

  async resolveZoneByHost(hostname: string, slugOverride?: string | null): Promise<ZoneConfig> {
    const zones = await this.listZones();
    if (slugOverride) {
      const bySlug = zones.find((z) => z.slug === slugOverride);
      if (bySlug) return bySlug;
    }
    const cleanHost = hostname.toLowerCase().trim();
    const byDomain = zones.find(
      (z) =>
        z.domain.toLowerCase() === cleanHost ||
        (z.alt_domains ?? []).some((d) => d.toLowerCase() === cleanHost) ||
        cleanHost.includes(z.slug),
    );
    return byDomain ?? zones[0] ?? DEFAULT_ZONES[0]!;
  }

  async listBusinesses(includeAll = false, zoneId?: string): Promise<Business[]> {
    const db = this.load();
    let list = includeAll
      ? db.businesses
      : db.businesses.filter((b) => isBusinessVisiblePublicly(b));

    if (zoneId) {
      list = list.filter((b) => (b.zone_id ?? 'zone-catia') === zoneId);
    }

    const planOrder = { vip: 3, comercio: 2, free: 1 };
    return [...list].sort((a, b) => {
      if (planOrder[b.plan] !== planOrder[a.plan]) {
        return planOrder[b.plan] - planOrder[a.plan];
      }
      if (a.is_verified !== b.is_verified) {
        return a.is_verified ? -1 : 1;
      }
      return Date.parse(b.created_at) - Date.parse(a.created_at);
    });
  }

  async getBusinessBySlug(slug: string): Promise<Business | null> {
    const db = this.load();
    return db.businesses.find((b) => b.slug === slug) ?? null;
  }

  async getBusinessById(id: string): Promise<Business | null> {
    const db = this.load();
    return db.businesses.find((b) => b.id === id) ?? null;
  }

  async createBusiness(input: CreateBusinessInput): Promise<Business> {
    const db = this.load();
    const nowIso = getCaracasNow().isoCaracas;
    const id = `biz-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const slug = createUniqueSlug(
      input.name,
      db.businesses.map((b) => b.slug),
    );
    const normalizedPhone = normalizeVenezuelanPhone(input.whatsapp_phone);
    const coverImage =
      input.cover_image_url && input.cover_image_url.trim().length > 0
        ? input.cover_image_url.trim()
        : getCategoryFallbackImage(input.category);

    const business: Business = {
      id,
      slug,
      owner_id: null,
      zone_id: input.zone_id ?? 'zone-catia',
      name: input.name.trim(),
      tagline: input.tagline.trim(),
      description: input.description?.trim() || input.tagline.trim(),
      category: input.category,
      sector: input.sector,
      custom_sector: input.custom_sector?.trim() || undefined,
      tags: input.tags ?? [],
      landmark_reference: input.landmark_reference.trim(),
      maps_url: input.maps_url?.trim() || undefined,
      latitude: input.latitude,
      longitude: input.longitude,
      whatsapp_phone: normalizedPhone,
      merchant_pin: input.merchant_pin?.trim() || generateMerchantPin(),
      cover_image_url: coverImage,
      gallery_urls: input.gallery_urls ?? [],
      payment_methods: input.payment_methods,
      has_delivery: input.has_delivery,
      schedule: input.schedule ?? DEFAULT_WEEKLY_SCHEDULE,
      welcome_message: input.welcome_message.trim(),
      plan: input.plan ?? 'free',
      billing_cycle: input.billing_cycle ?? 'monthly',
      trial_expires_at: input.trial_expires_at ?? null,
      is_verified: input.is_verified ?? false,
      has_aipos_express: input.has_aipos_express ?? false,
      status: input.status ?? 'active',
      services: (input.services ?? []).map((srv, idx) => ({
        ...srv,
        id: srv.id || `srv-${Date.now().toString(36)}-${idx}`,
        business_id: id,
      })),
      created_at: nowIso,
      updated_at: nowIso,
    };

    db.businesses.unshift(business);
    this.save(db);
    return business;
  }

  async updateBusiness(id: string, input: UpdateBusinessInput): Promise<Business> {
    const db = this.load();
    const idx = db.businesses.findIndex((b) => b.id === id);
    if (idx === -1) throw new Error('Comercio no encontrado.');

    const current = db.businesses[idx]!;
    const nowIso = getCaracasNow().isoCaracas;
    const normalizedPhone = input.whatsapp_phone
      ? normalizeVenezuelanPhone(input.whatsapp_phone)
      : current.whatsapp_phone;

    const updated: Business = {
      ...current,
      ...input,
      whatsapp_phone: normalizedPhone,
      cover_image_url:
        input.cover_image_url !== undefined
          ? input.cover_image_url.trim() || current.cover_image_url
          : current.cover_image_url,
      services:
        input.services !== undefined
          ? input.services.map((srv, i) => ({
              ...srv,
              id: `srv-${id}-${i}-${Date.now().toString(36)}`,
              business_id: id,
            }))
          : current.services,
      updated_at: nowIso,
    };

    db.businesses[idx] = updated;
    this.save(db);
    return updated;
  }

  async rotateMerchantPin(businessId: string): Promise<{ businessId: string; pin: string }> {
    const pin = generateMerchantPin();
    await this.updateBusiness(businessId, { merchant_pin: pin });
    return { businessId, pin };
  }

  async authenticateMerchantByPin(
    phone: string,
    pin: string,
  ): Promise<{ business: Business } | null> {
    const db = this.load();
    const normalized = normalizeVenezuelanPhone(phone);
    const trimmedPin = pin.trim();
    const match = db.businesses.find(
      (b) => b.whatsapp_phone === normalized && b.merchant_pin === trimmedPin,
    );
    return match ? { business: match } : null;
  }

  async listAllOffers(): Promise<Offer[]> {
    const db = this.load();
    return [...db.offers].sort(
      (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
    );
  }

  async listOffersByBusiness(businessId: string): Promise<Offer[]> {
    const db = this.load();
    return db.offers
      .filter((o) => o.business_id === businessId)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  }

  async listRankedOffers(now: Date = new Date()): Promise<RankedOffer[]> {
    const db = this.load();
    return rankActiveOffers(db.offers, db.businesses, now);
  }

  async createOffer(input: CreateOfferInput): Promise<Offer> {
    const db = this.load();
    const biz = db.businesses.find((b) => b.id === input.business_id);
    if (!biz) throw new Error('El comercio asociado no existe.');

    const nowIso = getCaracasNow().isoCaracas;
    const offer: Offer = {
      id: `off-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      business_id: input.business_id,
      title: input.title.trim(),
      description: input.description.trim(),
      badge_label: input.badge_label.trim().toUpperCase(),
      price_label: input.price_label?.trim() || undefined,
      image_url: input.image_url?.trim() || biz.cover_image_url,
      coupon_code: generateCouponCode(),
      // Decisión /grill-me: toda oferta nueva del comerciante requiere aprobación manual en /admin
      moderation_status: input.autoApprove ? 'approved' : 'pending',
      is_active: true,
      is_boosted: false,
      boost_expires_at: null,
      priority_weight: 25,
      expires_at: addHoursCaracasIso(input.duration_days * 24),
      created_at: nowIso,
    };

    db.offers.unshift(offer);
    this.save(db);
    return offer;
  }

  async updateOffer(id: string, input: UpdateOfferAdminInput): Promise<Offer> {
    const db = this.load();
    const idx = db.offers.findIndex((o) => o.id === id);
    if (idx === -1) throw new Error('Oferta no encontrada.');

    const current = db.offers[idx]!;
    let boostExpiresAt = current.boost_expires_at;
    let isBoosted = input.is_boosted ?? current.is_boosted;

    if (input.boost_hours !== undefined) {
      if (input.boost_hours === null || input.boost_hours <= 0) {
        isBoosted = false;
        boostExpiresAt = null;
      } else {
        isBoosted = true;
        boostExpiresAt = addHoursCaracasIso(input.boost_hours);
      }
    }

    const updated: Offer = {
      ...current,
      moderation_status: input.moderation_status ?? current.moderation_status,
      is_active: input.is_active ?? current.is_active,
      is_boosted: isBoosted,
      boost_expires_at: boostExpiresAt,
      priority_weight: input.priority_weight ?? current.priority_weight,
    };

    db.offers[idx] = updated;
    this.save(db);
    return updated;
  }

  async listConversations(businessId: string): Promise<ChatConversation[]> {
    const db = this.load();
    return db.conversations
      .filter((c) => c.business_id === businessId)
      .sort((a, b) => Date.parse(b.last_message_at) - Date.parse(a.last_message_at));
  }

  async listVisitorConversations(visitorToken: string): Promise<ChatConversation[]> {
    const db = this.load();
    return db.conversations
      .filter((c) => c.visitor_token === visitorToken)
      .sort((a, b) => Date.parse(b.last_message_at) - Date.parse(a.last_message_at));
  }

  async getVisitorConversation(
    businessId: string,
    visitorToken: string,
  ): Promise<ChatConversation | null> {
    const db = this.load();
    return (
      db.conversations.find(
        (c) => c.business_id === businessId && c.visitor_token === visitorToken,
      ) ?? null
    );
  }

  async listMessages(conversationId: string): Promise<ChatMessage[]> {
    const db = this.load();
    return db.messages
      .filter((m) => m.conversation_id === conversationId)
      .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  }

  async sendVisitorMessage(params: {
    businessId: string;
    offerId?: string | null;
    visitorToken: string;
    visitorName: string;
    visitorPhone?: string;
    body: string;
  }): Promise<{ conversation: ChatConversation; message: ChatMessage }> {
    const db = this.load();
    const nowIso = getCaracasNow().isoCaracas;
    const biz = db.businesses.find((b) => b.id === params.businessId);
    if (!biz) throw new Error('Comercio no encontrado.');

    const offer = params.offerId
      ? db.offers.find((o) => o.id === params.offerId) ?? null
      : null;

    let conv = db.conversations.find(
      (c) => c.business_id === params.businessId && c.visitor_token === params.visitorToken,
    );

    let isNewConversation = false;
    if (!conv) {
      isNewConversation = true;
      conv = {
        id: `conv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        business_id: params.businessId,
        offer_id: offer?.id ?? null,
        offer_title: offer?.title ?? null,
        offer_coupon: offer?.coupon_code ?? null,
        visitor_token: params.visitorToken,
        visitor_name: params.visitorName.trim(),
        visitor_phone: params.visitorPhone?.trim() || undefined,
        last_message_preview: params.body.trim(),
        last_message_at: nowIso,
        unread_by_merchant: 1,
        created_at: nowIso,
      };
      db.conversations.unshift(conv);

      // Mensaje automático de bienvenida o contexto de oferta
      if (offer) {
        db.messages.push({
          id: `msg-sys-${Date.now().toString(36)}`,
          conversation_id: conv.id,
          sender_type: 'system',
          body: `Consulta iniciada desde la oferta "${offer.title}" (Código ${offer.coupon_code}).`,
          created_at: nowIso,
        });
      }

      if (biz.welcome_message) {
        db.messages.push({
          id: `msg-wlc-${Date.now().toString(36)}`,
          conversation_id: conv.id,
          sender_type: 'merchant',
          body: biz.welcome_message,
          created_at: nowIso,
        });
      }
    } else {
      conv.visitor_name = params.visitorName.trim() || conv.visitor_name;
      if (params.visitorPhone?.trim()) {
        conv.visitor_phone = params.visitorPhone.trim();
      }
      if (offer && conv.offer_id !== offer.id) {
        conv.offer_id = offer.id;
        conv.offer_title = offer.title;
        conv.offer_coupon = offer.coupon_code;
      }
      conv.last_message_preview = params.body.trim();
      conv.last_message_at = nowIso;
      conv.unread_by_merchant += 1;
    }

    const message: ChatMessage = {
      id: `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      conversation_id: conv.id,
      sender_type: 'visitor',
      body: params.body.trim(),
      created_at: nowIso,
    };

    db.messages.push(message);

    if (isNewConversation) {
      db.metrics.push({
        id: `met-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        business_id: params.businessId,
        offer_id: offer?.id ?? null,
        event_type: 'chat_started',
        created_at: nowIso,
      });
    }

    this.save(db);
    return { conversation: { ...conv }, message };
  }

  async sendMerchantReply(params: {
    conversationId: string;
    body: string;
  }): Promise<ChatMessage> {
    const db = this.load();
    const conv = db.conversations.find((c) => c.id === params.conversationId);
    if (!conv) throw new Error('Conversación no encontrada.');

    const nowIso = getCaracasNow().isoCaracas;
    const message: ChatMessage = {
      id: `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      conversation_id: conv.id,
      sender_type: 'merchant',
      body: params.body.trim(),
      created_at: nowIso,
    };

    db.messages.push(message);
    conv.last_message_preview = message.body;
    conv.last_message_at = nowIso;
    conv.unread_by_merchant = 0;

    this.save(db);
    return message;
  }

  async markConversationRead(conversationId: string): Promise<void> {
    const db = this.load();
    const conv = db.conversations.find((c) => c.id === conversationId);
    if (conv) {
      conv.unread_by_merchant = 0;
      this.save(db);
    }
  }

  async recordMetric(
    businessId: string,
    eventType: MetricEventType,
    offerId: string | null = null,
  ): Promise<void> {
    const db = this.load();
    db.metrics.push({
      id: `met-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      business_id: businessId,
      offer_id: offerId,
      event_type: eventType,
      created_at: getCaracasNow().isoCaracas,
    });
    this.save(db);
  }

  async getBusinessMetrics(
    businessId: string,
    periodDays = 30,
  ): Promise<BusinessMetricsSummary> {
    const db = this.load();
    const cutoff = Date.now() - periodDays * 86_400_000;
    const summary: BusinessMetricsSummary = {
      business_id: businessId,
      period_days: periodDays,
      profile_views: 0,
      offer_views: 0,
      whatsapp_clicks: 0,
      chats_started: 0,
    };

    for (const ev of db.metrics) {
      if (ev.business_id !== businessId) continue;
      if (Date.parse(ev.created_at) < cutoff) continue;
      if (ev.event_type === 'profile_view') summary.profile_views += 1;
      if (ev.event_type === 'offer_view') summary.offer_views += 1;
      if (ev.event_type === 'whatsapp_click') summary.whatsapp_clicks += 1;
      if (ev.event_type === 'chat_started') summary.chats_started += 1;
    }

    return summary;
  }

  async listAiposLeads(): Promise<AiposLead[]> {
    const db = this.load();
    return [...db.aiposLeads].sort(
      (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
    );
  }

  async createAiposLead(input: CreateAiposLeadInput): Promise<AiposLead> {
    const db = this.load();
    const lead: AiposLead = {
      id: `lead-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      business_id: input.business_id ?? null,
      business_name: input.business_name.trim(),
      contact_name: input.contact_name.trim(),
      whatsapp_phone: normalizeVenezuelanPhone(input.whatsapp_phone),
      sector: input.sector,
      billing_need: input.billing_need.trim(),
      status: 'nuevo',
      created_at: getCaracasNow().isoCaracas,
    };
    db.aiposLeads.unshift(lead);
    this.save(db);
    return lead;
  }

  async updateAiposLeadStatus(
    id: string,
    status: AiposLeadStatus,
    notes?: string,
  ): Promise<AiposLead> {
    const db = this.load();
    const idx = db.aiposLeads.findIndex((l) => l.id === id);
    if (idx === -1) throw new Error('Lead AIPOS no encontrado.');

    const current = db.aiposLeads[idx]!;
    const updated: AiposLead = {
      ...current,
      status,
      notes: notes !== undefined ? notes : current.notes,
    };
    db.aiposLeads[idx] = updated;

    // Si el lead pasa a "activo" y tiene negocio asociado, marcamos has_aipos_express = true
    if (status === 'activo' && updated.business_id) {
      const biz = db.businesses.find((b) => b.id === updated.business_id);
      if (biz) {
        biz.has_aipos_express = true;
      }
    }

    this.save(db);
    return updated;
  }

  async resetDemoData(): Promise<void> {
    const fresh = createCatiaSeedSnapshot();
    this.save(fresh);
  }
}
