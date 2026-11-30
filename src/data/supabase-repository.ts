import type { SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_WEEKLY_SCHEDULE, DEFAULT_ZONES, getCategoryFallbackImage } from '@/domain/constants';
import {
  createUniqueSlug,
  generateCouponCode,
  generateMerchantPin,
  isBusinessVisiblePublicly,
  normalizeVenezuelanPhone,
  rankActiveOffers,
} from '@/domain/offer-ranking';
import { addHoursCaracasIso } from '@/domain/time-caracas';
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

/**
 * Repositorio productivo contra Supabase (PostgreSQL + RLS + RPCs + Realtime).
 * Activo automáticamente cuando VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY están presentes.
 */
export class SupabaseRepository implements EnCatiaRepository {
  readonly mode = 'supabase' as const;
  private readonly client: SupabaseClient;

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  async listZones(): Promise<ZoneConfig[]> {
    const { data, error } = await this.client.from('zones').select('*');
    if (error || !data || data.length === 0) {
      return DEFAULT_ZONES;
    }
    return data as ZoneConfig[];
  }

  async upsertZone(zone: ZoneConfig): Promise<ZoneConfig> {
    const { data, error } = await this.client
      .from('zones')
      .upsert(zone, { onConflict: 'id' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ZoneConfig;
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
    let query = this.client
      .from('businesses')
      .select('*, services:business_services(*)')
      .order('created_at', { ascending: false });

    if (zoneId) {
      query = query.eq('zone_id', zoneId);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const all = (data ?? []) as Business[];
    return includeAll ? all : all.filter((b) => isBusinessVisiblePublicly(b));
  }

  async getBusinessBySlug(slug: string): Promise<Business | null> {
    const { data, error } = await this.client
      .from('businesses')
      .select('*, services:business_services(*)')
      .eq('slug', slug)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return (data as Business | null) ?? null;
  }

  async getBusinessById(id: string): Promise<Business | null> {
    const { data, error } = await this.client
      .from('businesses')
      .select('*, services:business_services(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return (data as Business | null) ?? null;
  }

  async createBusiness(input: CreateBusinessInput): Promise<Business> {
    const { data: slugsData } = await this.client.from('businesses').select('slug');
    const existingSlugs = (slugsData ?? []).map((r: { slug: string }) => r.slug);
    const slug = createUniqueSlug(input.name, existingSlugs);
    const pin = input.merchant_pin?.trim() || generateMerchantPin();

    const { data, error } = await this.client
      .from('businesses')
      .insert({
        slug,
        zone_id: input.zone_id ?? 'zone-catia',
        name: input.name.trim(),
        tagline: input.tagline.trim(),
        description: input.description?.trim() || input.tagline.trim(),
        category: input.category,
        sector: input.sector,
        custom_sector: input.custom_sector?.trim() || null,
        tags: input.tags ?? [],
        landmark_reference: input.landmark_reference.trim(),
        maps_url: input.maps_url?.trim() || null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        whatsapp_phone: normalizeVenezuelanPhone(input.whatsapp_phone),
        merchant_pin: pin,
        cover_image_url:
          input.cover_image_url?.trim() || getCategoryFallbackImage(input.category),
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
      })
      .select('*, services:business_services(*)')
      .single();

    if (error) throw new Error(error.message);
    return data as Business;
  }

  async updateBusiness(id: string, input: UpdateBusinessInput): Promise<Business> {
    const payload: Record<string, unknown> = { ...input };
    delete payload.services;
    if (input.whatsapp_phone) {
      payload.whatsapp_phone = normalizeVenezuelanPhone(input.whatsapp_phone);
    }

    const { error } = await this.client.from('businesses').update(payload).eq('id', id);
    if (error) throw new Error(error.message);

    if (input.services) {
      await this.client.from('business_services').delete().eq('business_id', id);
      if (input.services.length > 0) {
        const { error: srvErr } = await this.client.from('business_services').insert(
          input.services.map((s, idx) => ({
            business_id: id,
            title: s.title,
            description: s.description ?? null,
            price_label: s.price_label ?? null,
            sort_order: idx + 1,
          })),
        );
        if (srvErr) throw new Error(srvErr.message);
      }
    }

    const refreshed = await this.getBusinessById(id);
    if (!refreshed) throw new Error('Comercio no encontrado tras actualizar.');
    return refreshed;
  }

  async rotateMerchantPin(businessId: string): Promise<{ businessId: string; pin: string }> {
    const pin = generateMerchantPin();
    const { error } = await this.client
      .from('businesses')
      .update({ merchant_pin: pin })
      .eq('id', businessId);
    if (error) throw new Error(error.message);
    return { businessId, pin };
  }

  async authenticateMerchantByPin(
    phone: string,
    pin: string,
  ): Promise<{ business: Business } | null> {
    const normalized = normalizeVenezuelanPhone(phone);
    const { data, error } = await this.client.rpc('verify_merchant_pin_rpc', {
      p_phone: normalized,
      p_pin: pin.trim(),
    });
    if (error || !data) return null;
    const biz = await this.getBusinessById(String(data));
    return biz ? { business: biz } : null;
  }

  async listAllOffers(): Promise<Offer[]> {
    const { data, error } = await this.client
      .from('offers')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Offer[];
  }

  async listOffersByBusiness(businessId: string): Promise<Offer[]> {
    const { data, error } = await this.client
      .from('offers')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Offer[];
  }

  async listRankedOffers(now: Date = new Date()): Promise<RankedOffer[]> {
    const [offers, businesses] = await Promise.all([
      this.listAllOffers(),
      this.listBusinesses(false),
    ]);
    return rankActiveOffers(offers, businesses, now);
  }

  async createOffer(input: CreateOfferInput): Promise<Offer> {
    const biz = await this.getBusinessById(input.business_id);
    if (!biz) throw new Error('Comercio no encontrado.');

    const { data, error } = await this.client
      .from('offers')
      .insert({
        business_id: input.business_id,
        title: input.title.trim(),
        description: input.description.trim(),
        badge_label: input.badge_label.trim().toUpperCase(),
        price_label: input.price_label?.trim() || null,
        image_url: input.image_url?.trim() || biz.cover_image_url,
        coupon_code: generateCouponCode(),
        moderation_status: input.autoApprove ? 'approved' : 'pending',
        is_active: true,
        is_boosted: false,
        boost_expires_at: null,
        priority_weight: 25,
        expires_at: addHoursCaracasIso(input.duration_days * 24),
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return data as Offer;
  }

  async updateOffer(id: string, input: UpdateOfferAdminInput): Promise<Offer> {
    const payload: Record<string, unknown> = {};
    if (input.moderation_status !== undefined) {
      payload.moderation_status = input.moderation_status;
    }
    if (input.is_active !== undefined) payload.is_active = input.is_active;
    if (input.priority_weight !== undefined) payload.priority_weight = input.priority_weight;
    if (input.boost_hours !== undefined) {
      if (input.boost_hours === null || input.boost_hours <= 0) {
        payload.is_boosted = false;
        payload.boost_expires_at = null;
      } else {
        payload.is_boosted = true;
        payload.boost_expires_at = addHoursCaracasIso(input.boost_hours);
      }
    } else if (input.is_boosted !== undefined) {
      payload.is_boosted = input.is_boosted;
    }

    const { data, error } = await this.client
      .from('offers')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as Offer;
  }

  async listConversations(businessId: string): Promise<ChatConversation[]> {
    const { data, error } = await this.client
      .from('chat_conversations')
      .select('*')
      .eq('business_id', businessId)
      .order('last_message_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as ChatConversation[];
  }

  async listVisitorConversations(visitorToken: string): Promise<ChatConversation[]> {
    const { data, error } = await this.client
      .from('chat_conversations')
      .select('*')
      .eq('visitor_token', visitorToken)
      .order('last_message_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as ChatConversation[];
  }

  async getVisitorConversation(
    businessId: string,
    visitorToken: string,
  ): Promise<ChatConversation | null> {
    const { data, error } = await this.client
      .from('chat_conversations')
      .select('*')
      .eq('business_id', businessId)
      .eq('visitor_token', visitorToken)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as ChatConversation | null) ?? null;
  }

  async listMessages(conversationId: string): Promise<ChatMessage[]> {
    const { data, error } = await this.client
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as ChatMessage[];
  }

  async sendVisitorMessage(params: {
    businessId: string;
    offerId?: string | null;
    visitorToken: string;
    visitorName: string;
    visitorPhone?: string;
    body: string;
  }): Promise<{ conversation: ChatConversation; message: ChatMessage }> {
    let conv = await this.getVisitorConversation(params.businessId, params.visitorToken);
    if (!conv) {
      const { data: created, error } = await this.client
        .from('chat_conversations')
        .insert({
          business_id: params.businessId,
          offer_id: params.offerId ?? null,
          visitor_token: params.visitorToken,
          visitor_name: params.visitorName.trim(),
          visitor_phone: params.visitorPhone?.trim() || null,
          last_message_preview: params.body.trim(),
          unread_by_merchant: 1,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      conv = created as ChatConversation;
      await this.recordMetric(params.businessId, 'chat_started', params.offerId ?? null);
    } else {
      await this.client
        .from('chat_conversations')
        .update({
          last_message_preview: params.body.trim(),
          last_message_at: new Date().toISOString(),
          unread_by_merchant: conv.unread_by_merchant + 1,
        })
        .eq('id', conv.id);
    }

    const { data: msg, error: msgErr } = await this.client
      .from('chat_messages')
      .insert({
        conversation_id: conv.id,
        sender_type: 'visitor',
        body: params.body.trim(),
      })
      .select('*')
      .single();
    if (msgErr) throw new Error(msgErr.message);

    return { conversation: conv, message: msg as ChatMessage };
  }

  async sendMerchantReply(params: {
    conversationId: string;
    body: string;
  }): Promise<ChatMessage> {
    const { data: msg, error } = await this.client
      .from('chat_messages')
      .insert({
        conversation_id: params.conversationId,
        sender_type: 'merchant',
        body: params.body.trim(),
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);

    await this.client
      .from('chat_conversations')
      .update({
        last_message_preview: params.body.trim(),
        last_message_at: new Date().toISOString(),
        unread_by_merchant: 0,
      })
      .eq('id', params.conversationId);

    return msg as ChatMessage;
  }

  async markConversationRead(conversationId: string): Promise<void> {
    await this.client
      .from('chat_conversations')
      .update({ unread_by_merchant: 0 })
      .eq('id', conversationId);
  }

  async recordMetric(
    businessId: string,
    eventType: MetricEventType,
    offerId: string | null = null,
  ): Promise<void> {
    await this.client.rpc('record_business_metric_rpc', {
      p_business_id: businessId,
      p_event_type: eventType,
      p_offer_id: offerId,
    });
  }

  async getBusinessMetrics(
    businessId: string,
    periodDays = 30,
  ): Promise<BusinessMetricsSummary> {
    const { data, error } = await this.client.rpc('get_business_metrics_summary_rpc', {
      p_business_id: businessId,
      p_days: periodDays,
    });
    if (error || !data) {
      return {
        business_id: businessId,
        period_days: periodDays,
        profile_views: 0,
        offer_views: 0,
        whatsapp_clicks: 0,
        chats_started: 0,
      };
    }
    return data as BusinessMetricsSummary;
  }

  async listAiposLeads(): Promise<AiposLead[]> {
    const { data, error } = await this.client
      .from('aipos_leads')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as AiposLead[];
  }

  async createAiposLead(input: CreateAiposLeadInput): Promise<AiposLead> {
    const { data, error } = await this.client
      .from('aipos_leads')
      .insert({
        business_id: input.business_id ?? null,
        business_name: input.business_name.trim(),
        contact_name: input.contact_name.trim(),
        whatsapp_phone: normalizeVenezuelanPhone(input.whatsapp_phone),
        sector: input.sector,
        billing_need: input.billing_need.trim(),
        status: 'nuevo',
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as AiposLead;
  }

  async updateAiposLeadStatus(
    id: string,
    status: AiposLeadStatus,
    notes?: string,
  ): Promise<AiposLead> {
    const { data, error } = await this.client
      .from('aipos_leads')
      .update({ status, ...(notes !== undefined ? { notes } : {}) })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as AiposLead;
  }
}
