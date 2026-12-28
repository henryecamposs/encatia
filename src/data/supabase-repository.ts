import type { SupabaseClient } from '@supabase/supabase-js';
import { mergeWithDefaultTemplates } from '@/domain/message-templates';
import {
  BUSINESS_CATEGORIES,
  DEFAULT_WEEKLY_SCHEDULE,
  getCategoryFallbackImage,
  setDynamicCategoriesRegistry,
} from '@/domain/constants';
import {
  buildBusinessInputFromRaw,
  computeBoundsRadiusMeters,
  computeEffectiveSearchRadius,
  findDuplicateZone,
  generateSectorGridBlocks,
  resolveTenantContext,
  stripSystemGeoCodes,
} from '@/domain/geo-scanner';
import {
  createUniqueSlug,
  generateCouponCode,
  generateMerchantPin,
  isBusinessVisiblePublicly,
  normalizeVenezuelanPhone,
  rankActiveOffers,
} from '@/domain/offer-ranking';
import { addHoursCaracasIso, getCaracasNow } from '@/domain/time-caracas';
import { useAppStore } from '@/store/useAppStore';
import type {
  AiposLead,
  AiposLeadStatus,
  Business,
  BusinessMetricsSummary,
  BusinessReview,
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
  OutboundMessageLog,
  OutboundMessageQueueItem,
  PortalSectionBanner,
  PreloadGeoLibraryResult,
  PreloadGeoLibrarySelection,
  PublicidadAd,
  PublicidadAdStat,
  PublicidadAnalyticsSummary,
  PublicidadEventMeta,
  PublicidadEventType,
  PublicidadZoneStat,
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
  ZoneConfig,
} from '@/domain/types';
import { createDefaultSectionBanners, createSeedPublicidades } from './seed-ads';
import type {
  CreateAiposLeadInput,
  CreateBusinessInput,
  CreateOfferInput,
  EnCatiaRepository,
  UpdateBusinessInput,
  UpdateOfferAdminInput,
} from './repository';
import {
  filterGeoAnchorsMultilevel,
  loadVenezuelaGeoLibrary,
  makeAnchorSlug,
  selectGeoLibrarySlice,
} from './venezuela-geo-library';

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

  async listGeoStates(): Promise<GeoState[]> {
    const { data, error } = await this.client
      .from('geo_states')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as GeoState[];
  }

  async upsertGeoState(state: GeoState): Promise<GeoState> {
    const { data, error } = await this.client
      .from('geo_states')
      .upsert(state, { onConflict: 'id' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as GeoState;
  }

  async listZones(stateId?: string): Promise<ZoneConfig[]> {
    let query = this.client.from('zones').select('*');
    if (stateId) query = query.eq('state_id', stateId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as ZoneConfig[];
  }

  async upsertZone(zone: ZoneConfig): Promise<ZoneConfig> {
    const existingZones = await this.listZones();
    const duplicate = findDuplicateZone(zone, existingZones);
    if (duplicate) {
      throw new Error(
        `Ya existe una zona llamada "${duplicate.short_name}" (${duplicate.name}, ${duplicate.city}). Usa otro nombre.`,
      );
    }
    const { data, error } = await this.client
      .from('zones')
      .upsert(zone, { onConflict: 'id' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ZoneConfig;
  }

  async resolveZoneByHost(hostname: string, slugOverride?: string | null): Promise<ZoneConfig> {
    const ctx = await this.resolveTenantByHost(hostname, slugOverride);
    if (!ctx.activeZone) {
      throw new Error('No se encontró ninguna zona activa en la base de datos.');
    }
    return ctx.activeZone;
  }

  async resolveTenantByHost(
    hostname: string,
    zoneSlugOverride?: string | null,
    stateSlugOverride?: string | null,
  ): Promise<ResolvedTenantContext> {
    const [states, zones] = await Promise.all([this.listGeoStates(), this.listZones()]);
    return resolveTenantContext(hostname, states, zones, zoneSlugOverride, stateSlugOverride);
  }

  async listGeoSectors(zoneId?: string): Promise<GeoSector[]> {
    let query = this.client.from('geo_sectors').select('*');
    if (zoneId) query = query.eq('zone_id', zoneId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as GeoSector[];
  }

  async upsertGeoSector(sector: Omit<GeoSector, 'id'> & { id?: string }): Promise<GeoSector> {
    const id = sector.id || `sec-${sector.zone_id.replace(/^zone-/, '')}-${sector.slug}`;
    const payload = {
      id,
      zone_id: sector.zone_id,
      slug: sector.slug,
      name: sector.name,
      short_label: sector.short_label,
      center_lat: sector.center_lat,
      center_lng: sector.center_lng,
      bounds: sector.bounds,
      is_active: sector.is_active,
      ...(sector.seo_keywords ? { seo_keywords: sector.seo_keywords } : {}),
      ...(sector.seo_description !== undefined ? { seo_description: sector.seo_description } : {}),
    };
    const { data, error } = await this.client
      .from('geo_sectors')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as GeoSector;
  }

  async deleteGeoSector(sectorId: string): Promise<void> {
    await this.client
      .from('raw_businesses')
      .update({ sector_id: null, block_id: null })
      .eq('sector_id', sectorId);
    await this.client.from('geo_blocks').delete().eq('sector_id', sectorId);
    const { error } = await this.client.from('geo_sectors').delete().eq('id', sectorId);
    if (error) throw new Error(error.message);
  }

  async listGeoBlocks(sectorId?: string, zoneId?: string): Promise<GeoBlock[]> {
    let query = this.client.from('geo_blocks').select('*').order('code', { ascending: true });
    if (zoneId) query = query.eq('zone_id', zoneId);
    if (sectorId) query = query.eq('sector_id', sectorId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as GeoBlock[];
  }

  async upsertGeoBlock(
    block: Omit<GeoBlock, 'id' | 'raw_count'> & { id?: string; raw_count?: number },
  ): Promise<GeoBlock> {
    const payload: Record<string, unknown> = {
      sector_id: block.sector_id,
      zone_id: block.zone_id,
      code: block.code,
      label: block.label,
      center_lat: block.center_lat,
      center_lng: block.center_lng,
      radius_m: block.radius_m,
      bounds: block.bounds,
      is_manual: block.is_manual,
    };
    if (block.id) payload.id = block.id;

    const { data, error } = await this.client
      .from('geo_blocks')
      .upsert(payload, { onConflict: 'sector_id,code' })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as GeoBlock;
  }

  async deleteGeoBlock(blockId: string): Promise<void> {
    await this.client
      .from('raw_businesses')
      .update({ block_id: null })
      .eq('block_id', blockId);
    const { error } = await this.client.from('geo_blocks').delete().eq('id', blockId);
    if (error) throw new Error(error.message);
  }

  async generateSectorBlocks(
    sectorId: string,
    stepMeters = 100,
    excludeCodes: string[] = [],
  ): Promise<GeoBlock[]> {
    const sectors = await this.listGeoSectors();
    const sector = sectors.find((s) => s.id === sectorId);
    if (!sector) throw new Error('Sector no encontrado.');

    const excluded = new Set(excludeCodes);
    const anchors = await this.listGeoAnchors(sector.zone_id);
    const generated = generateSectorGridBlocks(sector, stepMeters, anchors).filter(
      (g) => !excluded.has(g.code),
    );
    if (generated.length === 0) {
      return this.listGeoBlocks(sectorId);
    }
    const rows = generated.map((g) => ({
      sector_id: g.sector_id,
      zone_id: g.zone_id,
      code: g.code,
      label: g.label,
      center_lat: g.center_lat,
      center_lng: g.center_lng,
      radius_m: g.radius_m,
      bounds: g.bounds,
      is_manual: false,
    }));
    const { error } = await this.client
      .from('geo_blocks')
      .upsert(rows, { onConflict: 'sector_id,code', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
    return this.listGeoBlocks(sectorId);
  }

  async listGeoAnchors(zoneIdOrFilters?: string | GeoAnchorFilters): Promise<GeoAnchor[]> {
    let query = this.client.from('geo_anchors').select('*').order('name', { ascending: true });
    if (typeof zoneIdOrFilters === 'string' && zoneIdOrFilters) {
      query = query.eq('zone_id', zoneIdOrFilters);
    } else if (zoneIdOrFilters && typeof zoneIdOrFilters === 'object') {
      if (zoneIdOrFilters.stateId && zoneIdOrFilters.stateId !== 'all') {
        query = query.eq('state_id', zoneIdOrFilters.stateId);
      }
      if (zoneIdOrFilters.zoneId && zoneIdOrFilters.zoneId !== 'all') {
        query = query.eq('zone_id', zoneIdOrFilters.zoneId);
      }
      if (zoneIdOrFilters.sectorId && zoneIdOrFilters.sectorId !== 'all') {
        query = query.eq('sector_id', zoneIdOrFilters.sectorId);
      }
      if (zoneIdOrFilters.blockId && zoneIdOrFilters.blockId !== 'all') {
        query = query.eq('block_id', zoneIdOrFilters.blockId);
      }
      if (zoneIdOrFilters.anchorType && zoneIdOrFilters.anchorType !== 'all') {
        query = query.eq('anchor_type', zoneIdOrFilters.anchorType);
      }
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const rows = ((data ?? []) as GeoAnchor[]).map((a) => ({
      ...a,
      slug: a.slug ?? makeAnchorSlug(a.name, a.zone_id, a.id),
    }));
    if (zoneIdOrFilters && typeof zoneIdOrFilters === 'object' && zoneIdOrFilters.query) {
      return filterGeoAnchorsMultilevel(rows, { query: zoneIdOrFilters.query });
    }
    return rows;
  }

  async getGeoAnchorBySlug(slug: string): Promise<GeoAnchor | null> {
    const clean = slug.trim().toLowerCase();
    const { data, error } = await this.client
      .from('geo_anchors')
      .select('*')
      .eq('slug', clean)
      .maybeSingle();
    if (!error && data) return data as GeoAnchor;
    const lib = await loadVenezuelaGeoLibrary();
    return lib.anchors.find((a) => a.slug?.toLowerCase() === clean) ?? null;
  }

  async preloadGeoLibrary(
    selection: PreloadGeoLibrarySelection,
  ): Promise<PreloadGeoLibraryResult> {
    const lib = await loadVenezuelaGeoLibrary();
    const slice = selectGeoLibrarySlice(lib, selection);
    const { data, error } = await this.client.rpc('bulk_preload_geo_library_rpc', {
      p_payload: slice,
    });
    if (error) throw new Error(error.message);
    return data as PreloadGeoLibraryResult;
  }

  async upsertGeoAnchor(
    input: Omit<GeoAnchor, 'id' | 'created_at'> & { id?: string },
  ): Promise<GeoAnchor> {
    const payload: Record<string, unknown> = {
      state_id: input.state_id ?? null,
      slug: input.slug ?? makeAnchorSlug(input.name, input.zone_id, input.id),
      zone_id: input.zone_id,
      sector_id: input.sector_id ?? null,
      block_id: input.block_id ?? null,
      sector_slug: input.sector_slug ?? null,
      name: input.name,
      anchor_type: input.anchor_type,
      address_short: input.address_short,
      latitude: input.latitude,
      longitude: input.longitude,
      is_popular: input.is_popular ?? true,
      seo_aliases: input.seo_aliases ?? [],
      is_active: input.is_active,
    };
    if (input.id) payload.id = input.id;
    const { data, error } = await this.client
      .from('geo_anchors')
      .upsert(payload, { onConflict: input.id ? 'id' : 'zone_id,name' })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as GeoAnchor;
  }

  async deleteGeoAnchor(anchorId: string): Promise<void> {
    const { error } = await this.client.from('geo_anchors').delete().eq('id', anchorId);
    if (error) throw new Error(error.message);
  }

  async listRawBusinesses(filters?: RawBusinessFilters): Promise<RawBusiness[]> {
    let query = this.client
      .from('raw_businesses')
      .select('*')
      .order('lead_score', { ascending: false });
    if (filters?.stateId && filters.stateId !== 'all') query = query.eq('state_id', filters.stateId);
    if (filters?.zoneId && filters.zoneId !== 'all') query = query.eq('zone_id', filters.zoneId);
    if (filters?.sectorId && filters.sectorId !== 'all') query = query.eq('sector_id', filters.sectorId);
    if (filters?.sectorSlug && filters.sectorSlug !== 'all') {
      query = query.eq('sector_slug', filters.sectorSlug);
    }
    if (filters?.blockId && filters.blockId !== 'all') query = query.eq('block_id', filters.blockId);
    if (filters?.leadTier && filters.leadTier !== 'all') query = query.eq('lead_tier', filters.leadTier);
    if (filters?.status && filters.status !== 'all') query = query.eq('status', filters.status);
    if (filters?.keyword && filters.keyword !== 'all') {
      query = query.contains('detected_keywords', [filters.keyword]);
    }
    if (filters?.onlyUnclaimedGbp) {
      query = query.eq('is_gbp_claimed', false);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as RawBusiness[];
  }

  async listScanJobs(filters?: { zoneId?: string; sectorId?: string }): Promise<ScanJobRecord[]> {
    let query = this.client
      .from('scan_jobs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    if (filters?.zoneId) query = query.eq('zone_id', filters.zoneId);
    if (filters?.sectorId) query = query.eq('sector_id', filters.sectorId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as ScanJobRecord[];
  }

  async runGridScanJob(input: RunScanJobInput): Promise<ScanJobResult> {
    const scope =
      input.scope ?? (input.block_ids && input.block_ids.length > 0 ? 'block' : 'sector');
    const blocks =
      scope === 'block' ? await this.listGeoBlocks(input.sector_id, input.zone_id) : [];
    const selectedBlocks =
      scope === 'block' && input.block_ids && input.block_ids.length > 0
        ? blocks.filter((b) => input.block_ids!.includes(b.id))
        : [];

    const firstBlock = selectedBlocks[0];
    let centerLat = input.center_lat ?? firstBlock?.center_lat ?? null;
    let centerLng = input.center_lng ?? firstBlock?.center_lng ?? null;
    let radiusM = input.radius_m ?? firstBlock?.radius_m ?? null;

    const zones = await this.listZones();
    const activeZone = zones.find((z) => z.id === input.zone_id);
    const zoneLabel = activeZone?.short_name ?? 'Catia';

    if (centerLat === null || centerLng === null || radiusM === null) {
      if (scope === 'zone' && activeZone) {
        centerLat = centerLat ?? activeZone.center_lat;
        centerLng = centerLng ?? activeZone.center_lng;
        radiusM =
          radiusM ?? computeBoundsRadiusMeters(activeZone.bounds, centerLat, centerLng, 1200);
      } else {
        const sectors = await this.listGeoSectors(input.zone_id);
        const activeSector = sectors.find((s) => s.id === input.sector_id);
        if (activeSector) {
          centerLat = centerLat ?? activeSector.center_lat;
          centerLng = centerLng ?? activeSector.center_lng;
          radiusM =
            radiusM ?? computeBoundsRadiusMeters(activeSector.bounds, centerLat, centerLng, 400);
        }
      }
    }

    const resolvedRadiusM = radiusM ?? 100;
    const effectiveRadiusM = computeEffectiveSearchRadius(resolvedRadiusM);
    const totalUnits = selectedBlocks.length > 0 ? selectedBlocks.length : 1;

    const { data: jobRow, error } = await this.client
      .from('scan_jobs')
      .insert({
        state_id: input.state_id,
        zone_id: input.zone_id,
        sector_id: input.sector_id,
        block_ids: selectedBlocks.map((b) => b.id),
        engine: input.engine,
        status: 'RUNNING',
        total_blocks: totalUnits,
        center_lat: centerLat,
        center_lng: centerLng,
        radius_m: effectiveRadiusM,
        force_rescan: Boolean(input.force_rescan),
        started_at: new Date().toISOString(),
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);

    const scannerApi =
      (import.meta.env.VITE_SCANNER_API_URL as string | undefined)?.trim() || '';
    const hasCoords =
      typeof centerLat === 'number' &&
      typeof centerLng === 'number' &&
      Number.isFinite(centerLat) &&
      Number.isFinite(centerLng);

    if (scannerApi && (selectedBlocks.length > 0 || hasCoords)) {
      const scanRes = await fetch(`${scannerApi.replace(/\/$/, '')}/jobs/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scanJobId: (jobRow as { id: string }).id,
          stateId: input.state_id,
          zoneId: input.zone_id,
          zoneLabel,
          sectorId: input.sector_id,
          sectorSlug: input.sector_slug,
          scope,
          centerLat,
          centerLng,
          radiusMeters: resolvedRadiusM,
          blocks: selectedBlocks.map((b) => ({
            ...b,
            center_lat: input.center_lat ?? b.center_lat,
            center_lng: input.center_lng ?? b.center_lng,
            radius_m: input.radius_m ?? b.radius_m ?? 100,
          })),
          engine: input.engine === 'google_places' ? 'google_places' : 'gosom_maps',
          categories: input.categories ?? [],
          extraTags: input.extra_tags ?? [],
          forceRescan: Boolean(input.force_rescan),
        }),
      });
      if (!scanRes.ok) {
        const errBody = await scanRes.text().catch(() => '');
        throw new Error(`No se pudo iniciar la búsqueda (${scanRes.status}): ${errBody}`);
      }
    }

    return {
      job_id: (jobRow as { id: string }).id,
      engine: input.engine,
      scanned_blocks: totalUnits,
      added_count: 0,
      deduplicated_count: 0,
      anchored_under_300m_count: 0,
      async_pending: Boolean(scannerApi && (selectedBlocks.length > 0 || hasCoords)),
    };
  }

  async enrichWithGooglePlaces(rawId: string): Promise<RawBusiness> {
    const { data, error } = await this.client
      .from('raw_businesses')
      .update({ source_engine: 'google_places', status: 'ENRICHED', enriched_at: new Date().toISOString() })
      .eq('id', rawId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as RawBusiness;
  }

  async migrateRawBusiness(
    rawId: string,
    overrides?: MigrateRawBusinessOverrides,
  ): Promise<{ rawBusiness: RawBusiness; business: Business }> {
    const { data: rawData, error: rawErr } = await this.client
      .from('raw_businesses')
      .select('*')
      .eq('id', rawId)
      .single();
    if (rawErr || !rawData) throw new Error(rawErr?.message || 'Prospecto no encontrado.');

    const raw = rawData as RawBusiness;
    const bizInput = buildBusinessInputFromRaw(raw, overrides);
    const hasValidPhone = Boolean(bizInput.whatsapp_phone && bizInput.whatsapp_phone.length >= 12);
    if (!hasValidPhone && !overrides?.allowWithoutPhone) {
      throw new Error('Ingresa un número WhatsApp venezolano válido para migrar.');
    }
    if (!hasValidPhone) {
      bizInput.whatsapp_phone = '';
      bizInput.is_verified = false;
    }

    const createdBiz = await this.createBusiness(bizInput);
    const { data: updatedRaw, error: updErr } = await this.client
      .from('raw_businesses')
      .update({
        whatsapp_e164: hasValidPhone ? bizInput.whatsapp_phone : null,
        whatsapp_verified: hasValidPhone,
        status: 'MIGRATED',
        migrated_business_id: createdBiz.id,
        migrated_at: new Date().toISOString(),
      })
      .eq('id', rawId)
      .select('*')
      .single();
    if (updErr) throw new Error(updErr.message);

    return { rawBusiness: updatedRaw as RawBusiness, business: createdBiz };
  }

  async updateRawBusinessStatus(
    rawId: string,
    status: RawBusinessStatus,
  ): Promise<RawBusiness> {
    const { data, error } = await this.client
      .from('raw_businesses')
      .update({ status })
      .eq('id', rawId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as RawBusiness;
  }

  async updateRawBusiness(
    rawId: string,
    input: import('@/domain/types').UpdateRawBusinessInput,
  ): Promise<RawBusiness> {
    const payload: Record<string, unknown> = {
      ...input,
      updated_at: new Date().toISOString(),
    };
    if (typeof input.whatsapp_e164 === 'string' && input.whatsapp_e164.trim()) {
      const normalized = normalizeVenezuelanPhone(input.whatsapp_e164);
      payload.whatsapp_e164 = normalized || input.whatsapp_e164.trim();
    }
    const { data, error } = await this.client
      .from('raw_businesses')
      .update(payload)
      .eq('id', rawId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as RawBusiness;
  }

  async clearRawProspects(params: {
    zoneId?: string;
    sectorId?: string;
  }): Promise<{ deleted_raw: number; deleted_jobs: number }> {
    const { data, error } = await this.client.rpc('clear_raw_prospects_rpc', {
      p_zone_id: params.zoneId ?? null,
      p_sector_id: params.sectorId ?? null,
    });
    if (error) throw new Error(error.message);
    return (data as { deleted_raw: number; deleted_jobs: number }) ?? {
      deleted_raw: 0,
      deleted_jobs: 0,
    };
  }

  async listBusinessCategories(): Promise<DynamicBusinessCategory[]> {
    const { data, error } = await this.client
      .from('business_categories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('usage_count', { ascending: false });
    if (error || !data || data.length === 0) {
      return BUSINESS_CATEGORIES.map((c, idx) => ({
        slug: c.value,
        label: c.label,
        short_label: c.shortLabel,
        fallback_image: c.fallbackImage,
        source: 'core' as const,
        sort_order: idx + 1,
      }));
    }
    const list = data as DynamicBusinessCategory[];
    setDynamicCategoriesRegistry(list);
    return list;
  }

  async ensureBusinessCategory(
    name: string,
    source: 'core' | 'gosom' | 'google_places' | 'manual' = 'manual',
    fallbackImage?: string,
  ): Promise<DynamicBusinessCategory> {
    const { data, error } = await this.client.rpc('upsert_business_category_rpc', {
      p_raw_name: name,
      p_source: source,
      p_fallback_image: fallbackImage ?? null,
    });
    if (error || !data) {
      return {
        slug: name,
        label: name,
        short_label: name.slice(0, 18),
        fallback_image: fallbackImage ?? getCategoryFallbackImage(name),
        source,
      };
    }
    return data as DynamicBusinessCategory;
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

  async listVerifiedBusinesses(zoneId?: string): Promise<Business[]> {
    let query = this.client
      .from('businesses')
      .select('*, services:business_services(*)')
      .eq('is_verified', true)
      .order('created_at', { ascending: false });

    if (zoneId) {
      query = query.eq('zone_id', zoneId);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return ((data ?? []) as Business[]).filter((b) => isBusinessVisiblePublicly(b));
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

    let resolvedCategory = input.category;
    try {
      const catRow = await this.ensureBusinessCategory(
        input.metadata?.google_profile?.category_raw || input.category,
        input.metadata?.google_profile?.source_engine === 'google_places'
          ? 'google_places'
          : input.metadata?.google_profile
            ? 'gosom'
            : 'manual',
        input.cover_image_url,
      );
      if (catRow?.slug && (!input.category || input.category === 'comercio-general')) {
        resolvedCategory = catRow.slug;
      }
    } catch {
      // No bloquear creación si el RPC aún no está disponible
    }

    const { data, error } = await this.client
      .from('businesses')
      .insert({
        slug,
        state_id: input.state_id ?? 'state-distrito-capital',
        zone_id: input.zone_id ?? 'zone-catia',
        sector_id: input.sector_id ?? null,
        block_id: input.block_id ?? null,
        name: input.name.trim(),
        tagline: input.tagline.trim(),
        description: input.description?.trim() || input.tagline.trim(),
        category: resolvedCategory,
        sector: input.sector,
        custom_sector: input.custom_sector?.trim() || null,
        tags: input.tags ?? [],
        landmark_reference: stripSystemGeoCodes(input.landmark_reference) || input.landmark_reference.trim(),
        maps_url: input.maps_url?.trim() || null,
        gbp_place_id:
          input.gbp_place_id?.trim() ||
          input.metadata?.google_profile?.place_id?.trim() ||
          null,
        gbp_review_url:
          input.gbp_review_url?.trim() ||
          input.google_maps_reviews_url?.trim() ||
          null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        whatsapp_phone: normalizeVenezuelanPhone(input.whatsapp_phone),
        merchant_pin: pin,
        cover_image_url:
          input.cover_image_url?.trim() || input.gallery_urls?.[0]?.trim() || '',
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
        social_profiles: input.social_profiles ?? null,
        baseline_rating: input.baseline_rating ?? null,
        baseline_reviews_count: input.baseline_reviews_count ?? 0,
        google_reviews: input.google_reviews ?? [],
        google_reviews_per_rating: input.google_reviews_per_rating ?? {},
        google_maps_reviews_url: input.google_maps_reviews_url?.trim() || null,
        metadata: input.metadata ?? {},
      })
      .select('*, services:business_services(*)')
      .single();

    if (error) throw new Error(error.message);
    return data as Business;
  }

  async updateBusiness(id: string, input: UpdateBusinessInput): Promise<Business> {
    const payload: Record<string, unknown> = { ...input };
    delete payload.services;
    if (typeof input.landmark_reference === 'string') {
      payload.landmark_reference =
        stripSystemGeoCodes(input.landmark_reference) || input.landmark_reference.trim();
    }
    if (input.whatsapp_phone) {
      payload.whatsapp_phone = normalizeVenezuelanPhone(input.whatsapp_phone);
    }
    if (input.metadata) {
      const existing = await this.getBusinessById(id);
      payload.metadata = {
        ...existing?.metadata,
        ...input.metadata,
      };
    }

    const { adminSession, merchantSession } = useAppStore.getState();
    const useMerchantPinRpc =
      Boolean(merchantSession?.pin) &&
      merchantSession?.businessId === id &&
      !adminSession.authenticated;

    if (useMerchantPinRpc && merchantSession?.pin) {
      const rpcPatch: Record<string, unknown> = {
        ...payload,
        ...(input.services ? { services: input.services } : {}),
      };
      const { error: rpcError } = await this.client.rpc('merchant_update_business_pin_rpc', {
        p_business_id: id,
        p_phone: normalizeVenezuelanPhone(merchantSession.phone),
        p_pin: merchantSession.pin.trim(),
        p_patch: rpcPatch,
      });
      if (rpcError) throw new Error(rpcError.message);
    } else {
      const { data: updatedRow, error } = await this.client
        .from('businesses')
        .update(payload)
        .eq('id', id)
        .select('id')
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!updatedRow) {
        throw new Error(
          'No se pudieron guardar los cambios por permisos de sesión. Inicia sesión nuevamente en /admin o entra con tu PIN en /mi-negocio.',
        );
      }

      if (input.services) {
        const { error: delErr } = await this.client
          .from('business_services')
          .delete()
          .eq('business_id', id);
        if (delErr) throw new Error(delErr.message);
        if (input.services.length > 0) {
          const { error: srvErr } = await this.client.from('business_services').insert(
            input.services.map((s, idx) => ({
              business_id: id,
              title: s.title,
              description: s.description ?? null,
              price_label: s.price_label ?? null,
              image_url: s.image_url ?? null,
              sort_order: idx + 1,
            })),
          );
          if (srvErr) throw new Error(srvErr.message);
        }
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
    const { merchantSession } = useAppStore.getState();
    if (merchantSession?.pin && merchantSession.businessId === businessId) {
      const { data: rpcRows, error: rpcErr } = await this.client.rpc(
        'merchant_list_offers_pin_rpc',
        {
          p_business_id: businessId,
          p_phone: normalizeVenezuelanPhone(merchantSession.phone),
          p_pin: merchantSession.pin.trim(),
        },
      );
      if (!rpcErr && Array.isArray(rpcRows)) {
        return rpcRows as Offer[];
      }
    }

    const { data, error } = await this.client
      .from('offers')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Offer[];
  }

  async listRankedOffers(now: Date = new Date()): Promise<RankedOffer[]> {
    const offers = await this.listAllOffers();
    const offerBizIds = [...new Set(offers.map((o) => o.business_id).filter(Boolean))];
    if (offerBizIds.length === 0) return [];

    const { data, error } = await this.client
      .from('businesses')
      .select('*, services:business_services(*)')
      .in('id', offerBizIds);

    if (error) throw new Error(error.message);
    const businesses = ((data ?? []) as Business[]).filter((b) => isBusinessVisiblePublicly(b));
    return rankActiveOffers(offers, businesses, now);
  }

  async createOffer(input: CreateOfferInput): Promise<Offer> {
    const biz = await this.getBusinessById(input.business_id);
    if (!biz) throw new Error('Comercio no encontrado.');

    const { adminSession, merchantSession } = useAppStore.getState();
    const couponCode = generateCouponCode();
    const expiresAt = addHoursCaracasIso(input.duration_days * 24);
    const useMerchantPinRpc =
      Boolean(merchantSession?.pin) &&
      merchantSession?.businessId === input.business_id &&
      !input.autoApprove;

    if (useMerchantPinRpc && merchantSession?.pin) {
      const { data: rpcOffer, error: rpcErr } = await this.client.rpc(
        'merchant_create_offer_pin_rpc',
        {
          p_business_id: input.business_id,
          p_phone: normalizeVenezuelanPhone(merchantSession.phone),
          p_pin: merchantSession.pin.trim(),
          p_title: input.title.trim(),
          p_description: input.description.trim(),
          p_badge_label: input.badge_label.trim().toUpperCase(),
          p_price_label: input.price_label?.trim() || '',
          p_image_url: input.image_url?.trim() || biz.cover_image_url || '',
          p_coupon_code: couponCode,
          p_expires_at: expiresAt,
        },
      );
      if (rpcErr) throw new Error(rpcErr.message);
      return rpcOffer as Offer;
    }

    if (!adminSession.authenticated) {
      throw new Error(
        'Tu sesión de comerciante no tiene el PIN activo. Cierra sesión e ingresa con tu WhatsApp y PIN en /mi-negocio.',
      );
    }

    const { data: authData } = await this.client.auth.getSession();
    if (!authData.session?.access_token) {
      useAppStore.getState().logoutAdmin();
      throw new Error(
        'Tu sesión de administrador/cargador expiró. Inicia sesión nuevamente en /admin para publicar ofertas.',
      );
    }

    const { data, error } = await this.client
      .from('offers')
      .insert({
        business_id: input.business_id,
        title: input.title.trim(),
        description: input.description.trim(),
        badge_label: input.badge_label.trim().toUpperCase(),
        price_label: input.price_label?.trim() || null,
        image_url: input.image_url?.trim() || biz.cover_image_url,
        coupon_code: couponCode,
        moderation_status: input.autoApprove ? 'approved' : 'pending',
        is_active: true,
        is_boosted: false,
        boost_expires_at: null,
        priority_weight: 25,
        expires_at: expiresAt,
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
    deviceId?: string,
    trafficSource: import('@/domain/types').TrafficSource = 'direct',
  ): Promise<void> {
    await this.client.rpc('record_business_metric_rpc', {
      p_business_id: businessId,
      p_event_type: eventType,
      p_offer_id: offerId,
      p_device_id: deviceId ?? null,
      p_traffic_source: trafficSource,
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
      throw new Error(error?.message || 'No se pudieron cargar las métricas del comercio.');
    }
    return data as BusinessMetricsSummary;
  }

  async listBusinessReviews(businessId?: string): Promise<BusinessReview[]> {
    let query = this.client
      .from('business_reviews')
      .select('*')
      .order('created_at', { ascending: false });
    if (businessId) query = query.eq('business_id', businessId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as BusinessReview[];
  }

  async addBusinessReview(input: {
    businessId: string;
    deviceId: string;
    authorName: string;
    authorPhone?: string;
    rating: 1 | 2 | 3 | 4 | 5;
    comment: string;
  }): Promise<BusinessReview> {
    const payload = {
      business_id: input.businessId,
      device_id: input.deviceId,
      author_name: input.authorName.trim(),
      author_phone: input.authorPhone?.trim() || null,
      rating: input.rating,
      comment: input.comment.trim(),
    };
    const { data, error } = await this.client
      .from('business_reviews')
      .upsert(payload, { onConflict: 'business_id,device_id' })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    await this.recordMetric(input.businessId, 'review_submitted', null, input.deviceId);
    return data as BusinessReview;
  }

  async toggleBusinessLike(
    businessId: string,
    deviceId: string,
  ): Promise<{ liked: boolean; likesCount: number }> {
    const { data, error } = await this.client.rpc('toggle_business_like_rpc', {
      p_business_id: businessId,
      p_device_id: deviceId,
    });
    if (error || !data) {
      throw new Error(error?.message || 'No se pudo actualizar Me gusta.');
    }
    const row = data as { liked: boolean; likes_count: number };
    return { liked: Boolean(row.liked), likesCount: Number(row.likes_count ?? 0) };
  }

  async captureLead(
    input: Omit<LeadCaptureRecord, 'id' | 'created_at'>,
  ): Promise<LeadCaptureRecord> {
    const { data, error } = await this.client
      .from('visitor_leads')
      .insert({
        device_id: input.device_id,
        business_id: input.business_id,
        offer_id: input.offer_id ?? null,
        action_type: input.action_type,
        visitor_name: input.visitor_name ?? null,
        visitor_phone: input.visitor_phone ?? null,
        skipped_identity: input.skipped_identity,
        device_meta: input.device_meta,
      })
      .select('*')
      .single();

    await this.recordMetric(
      input.business_id,
      input.action_type === 'internal_chat' ? 'chat_started' : input.action_type,
      input.offer_id ?? null,
      input.device_id,
    );

    if (error || !data) {
      throw new Error(error?.message || 'No se pudo registrar la interacción.');
    }
    return data as LeadCaptureRecord;
  }

  async listCapturedLeads(businessId?: string): Promise<LeadCaptureRecord[]> {
    let query = this.client
      .from('visitor_leads')
      .select('*')
      .order('created_at', { ascending: false });
    if (businessId) query = query.eq('business_id', businessId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as LeadCaptureRecord[];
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

  async listMessageTemplates(): Promise<MessageTemplate[]> {
    const { data, error } = await this.client.from('message_templates').select('*');
    if (error) throw new Error(error.message);
    return mergeWithDefaultTemplates((data ?? []) as MessageTemplate[]);
  }

  async updateMessageTemplate(
    key: MessageTemplateKey,
    input: UpdateMessageTemplateInput,
  ): Promise<MessageTemplate> {
    const { data: existing } = await this.client
      .from('message_templates')
      .select('*')
      .eq('key', key)
      .maybeSingle();
    const current = existing as MessageTemplate | null;
    const payload = {
      key,
      name: input.name?.trim() || current?.name || key,
      description: input.description?.trim() ?? current?.description ?? '',
      channel: current?.channel ?? 'whatsapp',
      direction: current?.direction ?? 'system_to_merchant',
      subject_template:
        input.subject_template !== undefined
          ? input.subject_template?.trim() || null
          : current?.subject_template ?? null,
      body_template: input.body_template,
      default_recipient:
        input.default_recipient !== undefined
          ? input.default_recipient?.trim() || null
          : current?.default_recipient ?? null,
      available_variables: current?.available_variables ?? [],
      is_active: input.is_active ?? true,
      updated_at: getCaracasNow().isoCaracas,
    };

    const { data, error } = await this.client
      .from('message_templates')
      .upsert(payload, { onConflict: 'key' })
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return data as MessageTemplate;
  }

  async resetMessageTemplateToDefault(key: MessageTemplateKey): Promise<MessageTemplate> {
    const { getDefaultMessageTemplate } = await import('@/domain/message-templates');
    const def = getDefaultMessageTemplate(key);
    return this.updateMessageTemplate(key, {
      name: def.name,
      description: def.description,
      subject_template: def.subject_template ?? null,
      body_template: def.body_template,
      default_recipient: def.default_recipient ?? null,
      is_active: true,
    });
  }

  async logOutboundMessage(input: CreateOutboundLogInput): Promise<OutboundMessageLog> {
    const { data, error } = await this.client.rpc('log_outbound_message_rpc', {
      p_template_key: input.template_key,
      p_channel: input.channel,
      p_direction: input.direction,
      p_recipient_target: input.recipient_target,
      p_recipient_label: input.recipient_label ?? null,
      p_business_id: input.business_id ?? null,
      p_offer_id: input.offer_id ?? null,
      p_raw_business_id: input.raw_business_id ?? null,
      p_rendered_subject: input.rendered_subject ?? null,
      p_rendered_body: input.rendered_body,
      p_target_url: input.target_url,
      p_source_context: input.source_context,
      p_actor_role: input.actor_role,
      p_device_id: input.device_id,
    });

    if (error || !data) {
      throw new Error(error?.message || 'No se pudo registrar el envío en bitácora.');
    }
    return data as OutboundMessageLog;
  }

  async listOutboundMessageLogs(): Promise<OutboundMessageLog[]> {
    const { data, error } = await this.client
      .from('outbound_message_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return (data ?? []) as OutboundMessageLog[];
  }

  async listMessageQueue(status: MessageQueueStatus | 'all' = 'all'): Promise<OutboundMessageQueueItem[]> {
    let query = this.client
      .from('outbound_message_queue')
      .select('*')
      .order('created_at', { ascending: true });
    if (status !== 'all') {
      query = query.eq('status', status);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as OutboundMessageQueueItem[];
  }

  async enqueueOutboundMessage(input: CreateMessageQueueInput): Promise<OutboundMessageQueueItem> {
    const { data, error } = await this.client
      .from('outbound_message_queue')
      .insert({
        template_key: input.template_key,
        channel: 'whatsapp',
        recipient_phone: normalizeVenezuelanPhone(input.recipient_phone),
        recipient_name: input.recipient_name.trim(),
        sector_label: input.sector_label ?? null,
        business_id: input.business_id ?? null,
        offer_id: input.offer_id ?? null,
        raw_business_id: input.raw_business_id ?? null,
        rendered_body: input.rendered_body,
        status: 'queued',
        source_context: input.source_context,
        queued_by_role: input.queued_by_role,
        queued_by_email: input.queued_by_email ?? null,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as OutboundMessageQueueItem;
  }

  async updateMessageQueueItem(
    id: string,
    patch: UpdateMessageQueueInput,
  ): Promise<OutboundMessageQueueItem> {
    const updatePayload: Record<string, unknown> = {};
    if (patch.status !== undefined) updatePayload.status = patch.status;
    if (patch.rendered_body !== undefined) updatePayload.rendered_body = patch.rendered_body;
    if (patch.sent_at !== undefined) {
      updatePayload.sent_at = patch.sent_at;
    } else if (patch.status === 'sent') {
      updatePayload.sent_at = getCaracasNow().isoCaracas;
    }

    const { data, error } = await this.client
      .from('outbound_message_queue')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as OutboundMessageQueueItem;
  }

  async deleteMessageQueueItem(id: string): Promise<void> {
    const { error } = await this.client.from('outbound_message_queue').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  async acceptBusinessTerms(input: {
    businessId: string;
    termsVersion: string;
    termsSnapshot: string[];
    termsUrl: string;
    deviceId?: string;
    userAgent?: string;
  }): Promise<BusinessTermsAcceptance> {
    const { data, error } = await this.client.rpc('accept_business_terms_rpc', {
      p_business_id: input.businessId,
      p_terms_version: input.termsVersion,
      p_terms_snapshot: input.termsSnapshot,
      p_terms_url: input.termsUrl,
      p_device_id: input.deviceId ?? null,
      p_user_agent: input.userAgent ?? null,
    });
    if (error) throw new Error(error.message);
    return data as BusinessTermsAcceptance;
  }

  async recordUserActivityBatch(
    events: import('@/domain/types').UserActivityEventInput[],
  ): Promise<{ inserted: number }> {
    if (events.length === 0) return { inserted: 0 };
    const { data, error } = await this.client.rpc('log_user_activity_batch_rpc', {
      p_events: events,
    });
    if (error) throw new Error(error.message);
    const parsed = data as { inserted?: number } | null;
    return { inserted: Number(parsed?.inserted ?? events.length) };
  }

  async replyBusinessReviewByPin(params: {
    businessId: string;
    phone: string;
    pin: string;
    reviewId: string;
    reply: string;
  }): Promise<BusinessReview> {
    const { data, error } = await this.client.rpc('reply_business_review_by_pin_rpc', {
      p_business_id: params.businessId,
      p_phone: normalizeVenezuelanPhone(params.phone),
      p_pin: params.pin.trim(),
      p_review_id: params.reviewId,
      p_reply: params.reply.trim(),
    });
    if (error) throw new Error(error.message);
    return data as BusinessReview;
  }

  async extendMerchantOfferByPin(params: {
    businessId: string;
    phone: string;
    pin: string;
    offerId: string;
    days?: number;
  }): Promise<Offer> {
    const { data, error } = await this.client.rpc('extend_merchant_offer_by_pin_rpc', {
      p_business_id: params.businessId,
      p_phone: normalizeVenezuelanPhone(params.phone),
      p_pin: params.pin.trim(),
      p_offer_id: params.offerId,
      p_days: params.days ?? 7,
    });
    if (error) throw new Error(error.message);
    return data as Offer;
  }

  async getMerchantTrafficBreakdown(
    businessId: string,
    days = 30,
  ): Promise<import('@/domain/types').MerchantTrafficBreakdown[]> {
    const { data, error } = await this.client.rpc('get_merchant_traffic_breakdown_rpc', {
      p_business_id: businessId,
      p_days: days,
    });
    if (error) throw new Error(error.message);
    const { getTrafficSourceLabel } = await import('@/domain/radar');
    const rows = Array.isArray(data) ? (data as Array<{ source: string; count: number }>) : [];
    return rows.map((row) => {
      const source = row.source as import('@/domain/types').TrafficSource;
      return {
        source,
        label: getTrafficSourceLabel(source),
        count: Number(row.count ?? 0),
      };
    });
  }

  async getMerchantRecommendations(
    businessId: string,
  ): Promise<import('@/domain/types').MerchantRecommendation[]> {
    const { data, error } = await this.client.rpc('get_merchant_recommendations_rpc', {
      p_business_id: businessId,
    });
    if (error) throw new Error(error.message);
    return Array.isArray(data)
      ? (data as import('@/domain/types').MerchantRecommendation[])
      : [];
  }

  async getNearbyBlockOffers(
    lat: number,
    lng: number,
    radiusMeters = 250,
  ): Promise<import('@/domain/types').NearbyRadarResult> {
    const { data, error } = await this.client.rpc('get_nearby_block_offers_rpc', {
      p_lat: lat,
      p_lng: lng,
      p_radius_m: radiusMeters,
    });
    if (error) throw new Error(error.message);
    return data as import('@/domain/types').NearbyRadarResult;
  }

  async upsertNotificationSubscription(
    input: import('@/domain/types').NotificationSubscriptionInput,
  ): Promise<void> {
    const { error } = await this.client.rpc('upsert_notification_subscription_rpc', {
      p_payload: input,
    });
    if (error) throw new Error(error.message);
  }

  async recordDeviceVisitedPlace(
    input: import('@/domain/types').DeviceVisitedPlaceInput,
  ): Promise<void> {
    const { error } = await this.client.rpc('record_device_visited_place_rpc', {
      p_payload: input,
    });
    if (error) throw new Error(error.message);
  }

  async getPushMonitoringSummary(
    days = 30,
  ): Promise<import('@/domain/types').PushMonitoringSummary> {
    const { data, error } = await this.client.rpc('get_push_monitoring_summary_rpc', {
      p_days: days,
    });
    if (error) throw new Error(error.message);
    return data as import('@/domain/types').PushMonitoringSummary;
  }

  async getUserAnalyticsSummary(
    zoneId?: string,
    days = 30,
  ): Promise<import('@/domain/types').UserAnalyticsSummary> {
    const { data, error } = await this.client.rpc('get_user_analytics_summary_rpc', {
      p_zone_id: zoneId ?? null,
      p_days: days,
    });
    if (error) throw new Error(error.message);
    return data as import('@/domain/types').UserAnalyticsSummary;
  }

  async getSearchKpis(
    zoneId?: string,
    days = 30,
  ): Promise<import('@/domain/types').SearchKpisSummary> {
    const { data, error } = await this.client.rpc('get_search_kpis_rpc', {
      p_zone_id: zoneId ?? null,
      p_days: days,
    });
    if (!error && data) {
      return data as import('@/domain/types').SearchKpisSummary;
    }

    // Fallback si aún no se ha aplicado la migración get_search_kpis_rpc
    const summary = await this.getUserAnalyticsSummary(zoneId, days);
    const total = summary.top_searches.reduce((acc, s) => acc + s.searches_count, 0);
    return {
      period_days: days,
      total_searches: total,
      unique_searchers: summary.unique_devices,
      zero_result_searches: 0,
      zero_result_rate: 0,
      avg_results_per_search: 0,
      top_queries: summary.top_searches.map((s) => ({
        query: s.query,
        searches_count: s.searches_count,
        unique_devices: 1,
        avg_results: 0,
        zero_results_count: 0,
        last_searched_at: new Date().toISOString(),
      })),
      zero_result_queries: [],
      daily_trend: [],
    };
  }

  private loadLocalPublicidades(): PublicidadAd[] {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createSeedPublicidades();
    }
    try {
      const raw = window.localStorage.getItem('encatia_publicidades_local_v1');
      if (!raw) {
        const seeded = createSeedPublicidades();
        window.localStorage.setItem('encatia_publicidades_local_v1', JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw) as PublicidadAd[];
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : createSeedPublicidades();
    } catch {
      return createSeedPublicidades();
    }
  }

  private saveLocalPublicidades(items: PublicidadAd[]): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem('encatia_publicidades_local_v1', JSON.stringify(items));
    } catch {
      // ignore storage quota
    }
  }

  private loadLocalSectionFlags(): Record<
    string,
    {
      show_in_hero_banner?: boolean;
      show_in_extra_2col?: boolean;
      show_in_verified?: boolean;
      is_system_ad?: boolean;
    }
  > {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    try {
      const raw = window.localStorage.getItem('encatia_publicidades_flags_v1');
      if (!raw) return {};
      const parsed = JSON.parse(raw) as Record<
        string,
        {
          show_in_hero_banner?: boolean;
          show_in_extra_2col?: boolean;
          show_in_verified?: boolean;
          is_system_ad?: boolean;
        }
      >;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  private saveLocalSectionFlag(
    adId: string,
    flags: {
      show_in_hero_banner?: boolean;
      show_in_extra_2col?: boolean;
      show_in_verified?: boolean;
      is_system_ad?: boolean;
    },
  ): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const current = this.loadLocalSectionFlags();
      current[adId] = { ...current[adId], ...flags };
      window.localStorage.setItem('encatia_publicidades_flags_v1', JSON.stringify(current));
    } catch {
      // ignore storage quota
    }
  }

  private isMissingPublicidadColumnError(err: { code?: string; message?: string } | null): boolean {
    if (!err) return false;
    const msg = (err.message ?? '').toLowerCase();
    return (
      err.code === '42703' ||
      err.code === 'PGRST204' ||
      msg.includes('show_in_hero_banner') ||
      msg.includes('show_in_extra_2col') ||
      msg.includes('show_in_verified') ||
      msg.includes('is_system_ad')
    );
  }

  private isMissingPublicidadesTableError(err: { code?: string; message?: string } | null): boolean {
    if (!err) return false;
    const msg = (err.message ?? '').toLowerCase();
    return err.code === 'PGRST205' || err.code === '42P01' || msg.includes('publicidades');
  }

  async listPublicidades(zoneId?: string): Promise<PublicidadAd[]> {
    let query = this.client
      .from('publicidades')
      .select('*')
      .order('priority_weight', { ascending: true })
      .order('created_at', { ascending: false });
    if (zoneId && zoneId !== 'all') {
      query = query.or(`zone_id.eq.${zoneId},zone_id.eq.all`);
    }
    const { data, error } = await query;
    if (error) {
      if (this.isMissingPublicidadesTableError(error)) {
        const local = this.loadLocalPublicidades();
        return zoneId && zoneId !== 'all'
          ? local.filter((a) => a.zone_id === zoneId || a.zone_id === 'all')
          : local;
      }
      throw new Error(error.message);
    }
    const rows = (data ?? []) as Array<Record<string, unknown>>;
    if (rows.length === 0) {
      const local = this.loadLocalPublicidades();
      return zoneId && zoneId !== 'all'
        ? local.filter((a) => a.zone_id === zoneId || a.zone_id === 'all')
        : local;
    }
    const localFlags = this.loadLocalSectionFlags();
    return rows.map((r) => {
      const id = String(r.id);
      const placement = ((r.placement as PublicidadAd['placement']) ?? 'both');
      const colSpan = ((Number(r.col_span) === 1 || Number(r.col_span) === 2 ? Number(r.col_span) : 4) as PublicidadAd['col_span']);
      const flags = localFlags[id];
      return {
        id,
        business_id: (r.business_id as string | null) ?? null,
        business_name: String(r.business_name ?? ''),
        business_slug: String(r.business_slug ?? ''),
        zone_id: String(r.zone_id ?? 'zone-catia'),
        title: String(r.title ?? ''),
        subtitle: String(r.subtitle ?? ''),
        cta_label: String(r.cta_label ?? 'Ver comercio'),
        badge_label: String(r.badge_label ?? 'PATROCINADO'),
        placement,
        col_span: colSpan,
        show_in_hero_banner:
          r.show_in_hero_banner !== undefined
            ? Boolean(r.show_in_hero_banner)
            : (flags?.show_in_hero_banner ?? (placement === 'hero' || placement === 'both')),
        show_in_extra_2col:
          r.show_in_extra_2col !== undefined
            ? Boolean(r.show_in_extra_2col)
            : (flags?.show_in_extra_2col ?? (colSpan === 2 && (placement === 'inline' || placement === 'both'))),
        show_in_verified:
          r.show_in_verified !== undefined
            ? Boolean(r.show_in_verified)
            : (flags?.show_in_verified ?? false),
        is_system_ad:
          r.is_system_ad !== undefined
            ? Boolean(r.is_system_ad)
            : (flags?.is_system_ad ?? false),
        mobile_banner_url: String(r.mobile_banner_url ?? '/ads/hero-mobile-seed.jpg'),
        web_banner_url: String(r.web_banner_url ?? '/ads/hero-web-seed.jpg'),
        display_duration_sec: Number(r.display_duration_sec ?? 6),
        starts_at: String(r.starts_at ?? new Date().toISOString()),
        expires_at: String(r.expires_at ?? new Date().toISOString()),
        cost_usd: Number(r.cost_usd ?? 0),
        currency: String(r.currency ?? 'USD'),
        billing_status: (r.billing_status as PublicidadAd['billing_status']) ?? 'paid',
        priority_weight: Number(r.priority_weight ?? 10),
        target_category: (r.target_category as string | null) ?? null,
        impressions_count: Number(r.impressions_count ?? 0),
        clicks_count: Number(r.clicks_count ?? 0),
        total_view_seconds: Number(r.total_view_seconds ?? 0),
        is_active: Boolean(r.is_active ?? true),
        notes: (r.notes as string | null) ?? null,
        created_at: String(r.created_at ?? new Date().toISOString()),
        updated_at: String(r.updated_at ?? new Date().toISOString()),
      };
    });
  }

  async createPublicidad(input: CreatePublicidadInput): Promise<PublicidadAd> {
    const nowIso = new Date().toISOString();
    const durationDays = Math.max(1, input.duration_days ?? 30);
    const startsAt = input.starts_at ?? nowIso;
    const expiresAt =
      input.expires_at ??
      new Date(Date.parse(startsAt) + durationDays * 24 * 60 * 60 * 1000).toISOString();
    const placement = input.placement ?? 'both';
    const colSpan = input.col_span ?? 4;
    const payload: PublicidadAd = {
      id: `ad-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      business_id: input.business_id ?? null,
      business_name: input.business_name.trim(),
      business_slug: input.business_slug.trim(),
      zone_id: input.zone_id ?? 'zone-catia',
      title: input.title.trim(),
      subtitle: input.subtitle.trim(),
      cta_label: input.cta_label?.trim() || 'Ver comercio',
      badge_label: input.badge_label?.trim() || 'PATROCINADO',
      placement,
      col_span: colSpan,
      show_in_hero_banner:
        input.show_in_hero_banner ?? (placement === 'hero' || placement === 'both'),
      show_in_extra_2col:
        input.show_in_extra_2col ?? (colSpan === 2 && (placement === 'inline' || placement === 'both')),
      show_in_verified: input.show_in_verified ?? false,
      is_system_ad: input.is_system_ad ?? false,
      mobile_banner_url: input.mobile_banner_url.trim() || '/ads/hero-mobile-seed.jpg',
      web_banner_url: input.web_banner_url.trim() || '/ads/hero-web-seed.jpg',
      display_duration_sec: Math.min(60, Math.max(2, Number(input.display_duration_sec) || 6)),
      starts_at: startsAt,
      expires_at: expiresAt,
      cost_usd: Math.max(0, Number(input.cost_usd) || 0),
      currency: input.currency ?? 'USD',
      billing_status: input.billing_status ?? 'paid',
      priority_weight: Number(input.priority_weight ?? 50),
      target_category: input.target_category ?? null,
      impressions_count: 0,
      clicks_count: 0,
      total_view_seconds: 0,
      is_active: input.is_active ?? true,
      notes: input.notes ?? null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const { error } = await this.client.from('publicidades').insert(payload);
    if (error) {
      if (this.isMissingPublicidadColumnError(error)) {
        const {
          show_in_hero_banner,
          show_in_extra_2col,
          show_in_verified,
          is_system_ad,
          ...legacyPayload
        } = payload;
        this.saveLocalSectionFlag(payload.id, {
          show_in_hero_banner,
          show_in_extra_2col,
          show_in_verified,
          is_system_ad,
        });
        const retry = await this.client.from('publicidades').insert(legacyPayload);
        if (!retry.error) return payload;
      }
      if (this.isMissingPublicidadesTableError(error)) {
        const current = this.loadLocalPublicidades();
        this.saveLocalPublicidades([payload, ...current]);
        return payload;
      }
      throw new Error(error.message);
    }
    return payload;
  }

  async updatePublicidad(id: string, patch: UpdatePublicidadInput): Promise<PublicidadAd> {
    const nowIso = new Date().toISOString();
    const { data, error } = await this.client
      .from('publicidades')
      .update({ ...patch, updated_at: nowIso })
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error && this.isMissingPublicidadColumnError(error)) {
      const {
        show_in_hero_banner,
        show_in_extra_2col,
        show_in_verified,
        is_system_ad,
        ...legacyPatch
      } = patch;
      this.saveLocalSectionFlag(id, {
        ...(show_in_hero_banner !== undefined ? { show_in_hero_banner } : {}),
        ...(show_in_extra_2col !== undefined ? { show_in_extra_2col } : {}),
        ...(show_in_verified !== undefined ? { show_in_verified } : {}),
        ...(is_system_ad !== undefined ? { is_system_ad } : {}),
      });
      const retry = await this.client
        .from('publicidades')
        .update({ ...legacyPatch, updated_at: nowIso })
        .eq('id', id)
        .select('*')
        .maybeSingle();
      if (!retry.error && retry.data) {
        const r = retry.data as Record<string, unknown>;
        return {
          ...(r as unknown as PublicidadAd),
          show_in_hero_banner:
            show_in_hero_banner ??
            (r.placement === 'hero' || r.placement === 'both'),
          show_in_extra_2col:
            show_in_extra_2col ??
            (Number(r.col_span) === 2 && (r.placement === 'inline' || r.placement === 'both')),
          show_in_verified: show_in_verified ?? false,
          is_system_ad: is_system_ad ?? false,
        };
      }
    }

    if (error || !data) {
      if (!error || this.isMissingPublicidadesTableError(error)) {
        const current = this.loadLocalPublicidades();
        const idx = current.findIndex((a) => a.id === id);
        if (idx !== -1) {
          const updated: PublicidadAd = { ...current[idx]!, ...patch, updated_at: nowIso };
          current[idx] = updated;
          this.saveLocalPublicidades(current);
          return updated;
        }
      }
      if (error) throw new Error(error.message);
      throw new Error('Publicidad no encontrada.');
    }

    const row = data as Record<string, unknown>;
    return {
      ...(row as unknown as PublicidadAd),
      show_in_hero_banner:
        row.show_in_hero_banner !== undefined
          ? Boolean(row.show_in_hero_banner)
          : (row.placement === 'hero' || row.placement === 'both'),
      show_in_extra_2col:
        row.show_in_extra_2col !== undefined
          ? Boolean(row.show_in_extra_2col)
          : (Number(row.col_span) === 2 && (row.placement === 'inline' || row.placement === 'both')),
      show_in_verified:
        row.show_in_verified !== undefined ? Boolean(row.show_in_verified) : false,
      is_system_ad:
        row.is_system_ad !== undefined ? Boolean(row.is_system_ad) : false,
    };
  }

  async deletePublicidad(id: string): Promise<void> {
    const { error } = await this.client.from('publicidades').delete().eq('id', id);
    if (error && !this.isMissingPublicidadesTableError(error)) {
      throw new Error(error.message);
    }
    const current = this.loadLocalPublicidades();
    this.saveLocalPublicidades(current.filter((a) => a.id !== id));
  }

  private loadLocalPublicidadAnalytics(): Array<{
    ad_id: string;
    zone_id: string;
    section: string;
    event_type: PublicidadEventType;
    view_seconds: number;
    created_at: string;
  }> {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    try {
      const raw = window.localStorage.getItem('encatia_publicidades_analytics_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw) as Array<{
        ad_id: string;
        zone_id: string;
        section: string;
        event_type: PublicidadEventType;
        view_seconds: number;
        created_at: string;
      }>;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private appendLocalPublicidadAnalytics(entry: {
    ad_id: string;
    zone_id: string;
    section: string;
    event_type: PublicidadEventType;
    view_seconds: number;
    created_at: string;
  }): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const list = this.loadLocalPublicidadAnalytics();
      const next = [...list, entry].slice(-800);
      window.localStorage.setItem('encatia_publicidades_analytics_v1', JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  }

  async recordPublicidadEvent(
    adId: string,
    event: PublicidadEventType,
    meta?: PublicidadEventMeta,
  ): Promise<void> {
    const viewSec = Math.max(0, Math.min(300, Math.round(meta?.viewSeconds ?? 0)));
    const zoneId = meta?.zoneId?.trim() || 'all';
    const section = meta?.section ?? 'extra_2col';

    this.appendLocalPublicidadAnalytics({
      ad_id: adId,
      zone_id: zoneId,
      section,
      event_type: event,
      view_seconds: event === 'view_time' ? viewSec : 0,
      created_at: new Date().toISOString(),
    });

    const { error: v2Error } = await this.client.rpc('record_publicidad_event_v2_rpc', {
      p_ad_id: adId,
      p_event: event,
      p_zone_id: zoneId,
      p_section: section,
      p_view_seconds: viewSec,
    });

    if (v2Error) {
      if (event === 'impression' || event === 'click') {
        await this.client.rpc('record_publicidad_event_rpc', {
          p_ad_id: adId,
          p_event: event,
        });
      }
      const current = this.loadLocalPublicidades();
      const idx = current.findIndex((a) => a.id === adId);
      if (idx !== -1) {
        const target = current[idx]!;
        current[idx] = {
          ...target,
          impressions_count:
            event === 'impression' ? target.impressions_count + 1 : target.impressions_count,
          clicks_count: event === 'click' ? target.clicks_count + 1 : target.clicks_count,
          total_view_seconds:
            event === 'view_time'
              ? (target.total_view_seconds ?? 0) + viewSec
              : (target.total_view_seconds ?? 0),
        };
        this.saveLocalPublicidades(current);
      }
    }
  }

  async getPublicidadAnalyticsSummary(days = 30): Promise<PublicidadAnalyticsSummary> {
    const ads = await this.listPublicidades();
    const cutoffIso = new Date(Date.now() - Math.max(1, days) * 24 * 3600 * 1000).toISOString();

    let events: Array<{
      ad_id: string;
      zone_id: string;
      event_type: PublicidadEventType;
      view_seconds: number;
      created_at: string;
    }> = [];

    const { data, error } = await this.client
      .from('publicidad_analytics_events')
      .select('ad_id, zone_id, event_type, view_seconds, created_at')
      .gte('created_at', cutoffIso)
      .order('created_at', { ascending: false })
      .limit(2000);

    if (!error && Array.isArray(data) && data.length > 0) {
      events = data.map((r) => ({
        ad_id: String(r.ad_id),
        zone_id: String(r.zone_id || 'all'),
        event_type: (r.event_type as PublicidadEventType) ?? 'impression',
        view_seconds: Number(r.view_seconds ?? 0),
        created_at: String(r.created_at),
      }));
    } else {
      events = this.loadLocalPublicidadAnalytics().filter((e) => e.created_at >= cutoffIso);
    }

    const zoneMap = new Map<string, PublicidadZoneStat>();
    const adMap = new Map<string, PublicidadAdStat & { _zones: Set<string>; _evViewSec: number }>();

    for (const ad of ads) {
      adMap.set(ad.id, {
        ad_id: ad.id,
        title: ad.title,
        business_name: ad.business_name,
        impressions_count: ad.impressions_count,
        view_seconds_total: ad.total_view_seconds ?? 0,
        clicks_count: ad.clicks_count,
        zones_seen: [],
        _zones: new Set(),
        _evViewSec: 0,
      });
    }

    for (const ev of events) {
      const z = zoneMap.get(ev.zone_id) ?? {
        zone_id: ev.zone_id,
        impressions_count: 0,
        view_seconds_total: 0,
        clicks_count: 0,
      };
      if (ev.event_type === 'impression') z.impressions_count += 1;
      if (ev.event_type === 'click') z.clicks_count += 1;
      if (ev.event_type === 'view_time') z.view_seconds_total += ev.view_seconds;
      zoneMap.set(ev.zone_id, z);

      const adStat = adMap.get(ev.ad_id);
      if (adStat) {
        adStat._zones.add(ev.zone_id);
        if (ev.event_type === 'view_time') adStat._evViewSec += ev.view_seconds;
      }
    }

    const by_ad: PublicidadAdStat[] = Array.from(adMap.values())
      .map(({ _zones, _evViewSec, ...rest }) => ({
        ...rest,
        view_seconds_total: Math.max(rest.view_seconds_total, _evViewSec),
        zones_seen: Array.from(_zones),
      }))
      .sort((a, b) => b.impressions_count + b.view_seconds_total - (a.impressions_count + a.view_seconds_total));

    const by_zone = Array.from(zoneMap.values()).sort(
      (a, b) => b.impressions_count - a.impressions_count,
    );

    const total_impressions = by_ad.reduce((s, a) => s + a.impressions_count, 0);
    const total_view_seconds = by_ad.reduce((s, a) => s + a.view_seconds_total, 0);
    const total_clicks = by_ad.reduce((s, a) => s + a.clicks_count, 0);

    return { total_impressions, total_view_seconds, total_clicks, by_zone, by_ad };
  }

  async seedPublicidades(): Promise<PublicidadAd[]> {
    const seeded = createSeedPublicidades();
    const { error } = await this.client
      .from('publicidades')
      .upsert(seeded, { onConflict: 'id', ignoreDuplicates: true });
    if (error && !this.isMissingPublicidadesTableError(error)) {
      throw new Error(error.message);
    }
    this.saveLocalPublicidades(seeded);
    return this.listPublicidades();
  }

  private loadLocalSectionBanners(): PortalSectionBanner[] {
    const defaults = Object.values(createDefaultSectionBanners());
    if (typeof window === 'undefined' || !window.localStorage) return defaults;
    try {
      const raw = window.localStorage.getItem('encatia_section_banners_v1');
      if (!raw) {
        window.localStorage.setItem('encatia_section_banners_v1', JSON.stringify(defaults));
        return defaults;
      }
      const parsed = JSON.parse(raw) as PortalSectionBanner[];
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : defaults;
    } catch {
      return defaults;
    }
  }

  private saveLocalSectionBanners(banners: PortalSectionBanner[]): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem('encatia_section_banners_v1', JSON.stringify(banners));
    } catch {
      // ignore storage quota
    }
  }

  async listSectionBanners(): Promise<PortalSectionBanner[]> {
    const { data, error } = await this.client.from('portal_section_banners').select('*');
    if (error) {
      return this.loadLocalSectionBanners();
    }
    const rows = (data ?? []) as PortalSectionBanner[];
    if (rows.length === 0) return this.loadLocalSectionBanners();
    const map = createDefaultSectionBanners();
    for (const row of rows) {
      map[row.section_key] = row;
    }
    return Object.values(map);
  }

  async upsertSectionBanner(banner: PortalSectionBanner): Promise<PortalSectionBanner> {
    const payload: PortalSectionBanner = {
      ...banner,
      updated_at: new Date().toISOString(),
    };
    const { error } = await this.client
      .from('portal_section_banners')
      .upsert(payload, { onConflict: 'section_key' });
    if (error) {
      const msg = (error.message ?? '').toLowerCase();
      if (
        error.code !== 'PGRST205' &&
        error.code !== '42P01' &&
        !msg.includes('portal_section_banners')
      ) {
        throw new Error(error.message);
      }
    }
    const current = this.loadLocalSectionBanners();
    const idx = current.findIndex((b) => b.section_key === payload.section_key);
    if (idx === -1) current.push(payload);
    else current[idx] = payload;
    this.saveLocalSectionBanners(current);
    return payload;
  }

  private loadLocalList<T>(key: string): T[] {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as T[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private saveLocalList<T>(key: string, items: T[]): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(items));
    } catch {
      // ignore storage quota
    }
  }

  async listContactMessages(): Promise<ContactMessageRecord[]> {
    const { data, error } = await this.client
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      return this.loadLocalList<ContactMessageRecord>('encatia_contact_messages_v1');
    }
    const rows = (data ?? []) as ContactMessageRecord[];
    return rows.length > 0
      ? rows
      : this.loadLocalList<ContactMessageRecord>('encatia_contact_messages_v1');
  }

  async createContactMessage(input: CreateContactMessageInput): Promise<ContactMessageRecord> {
    const nowIso = new Date().toISOString();
    const payload: ContactMessageRecord = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      zone_id: input.zone_id ?? 'zone-catia',
      channel: input.channel,
      sender_name: input.sender_name.trim() || 'Visitante',
      sender_contact: (input.sender_contact ?? '').trim(),
      message: input.message.trim(),
      device_id: input.device_id ?? null,
      status: 'new',
      admin_notes: null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    const { error } = await this.client.from('contact_messages').insert(payload);
    if (error) {
      const current = this.loadLocalList<ContactMessageRecord>('encatia_contact_messages_v1');
      this.saveLocalList('encatia_contact_messages_v1', [payload, ...current]);
    }
    return payload;
  }

  async updateContactMessageStatus(
    id: string,
    status: ContactMessageStatus,
    adminNotes?: string,
  ): Promise<ContactMessageRecord> {
    const nowIso = new Date().toISOString();
    const patch: Record<string, unknown> = { status, updated_at: nowIso };
    if (adminNotes !== undefined) patch.admin_notes = adminNotes;
    const { data, error } = await this.client
      .from('contact_messages')
      .update(patch)
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (!error && data) return data as ContactMessageRecord;

    const current = this.loadLocalList<ContactMessageRecord>('encatia_contact_messages_v1');
    const idx = current.findIndex((m) => m.id === id);
    if (idx !== -1) {
      const updated = {
        ...current[idx]!,
        status,
        admin_notes: adminNotes ?? current[idx]!.admin_notes ?? null,
        updated_at: nowIso,
      };
      current[idx] = updated;
      this.saveLocalList('encatia_contact_messages_v1', current);
      return updated;
    }
    throw new Error('Mensaje de contacto no encontrado.');
  }

  async listNewsletterSubscribers(): Promise<NewsletterSubscriberRecord[]> {
    const { data, error } = await this.client
      .from('newsletter_subscribers')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      return this.loadLocalList<NewsletterSubscriberRecord>('encatia_newsletter_subs_v1');
    }
    const rows = (data ?? []) as NewsletterSubscriberRecord[];
    return rows.length > 0
      ? rows
      : this.loadLocalList<NewsletterSubscriberRecord>('encatia_newsletter_subs_v1');
  }

  async subscribeNewsletter(
    input: CreateNewsletterSubscriberInput,
  ): Promise<NewsletterSubscriberRecord> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const nowIso = new Date().toISOString();
    const payload: NewsletterSubscriberRecord = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      zone_id: input.zone_id ?? 'zone-catia',
      email: normalizedEmail,
      device_id: input.device_id ?? null,
      source: input.source ?? 'home_banner',
      is_active: true,
      created_at: nowIso,
    };
    const { error } = await this.client.from('newsletter_subscribers').insert(payload);
    if (error) {
      const current = this.loadLocalList<NewsletterSubscriberRecord>('encatia_newsletter_subs_v1');
      const existing = current.find((s) => s.email.toLowerCase() === normalizedEmail);
      if (existing) return existing;
      this.saveLocalList('encatia_newsletter_subs_v1', [payload, ...current]);
    }
    return payload;
  }

  async deleteNewsletterSubscriber(id: string): Promise<void> {
    await this.client.from('newsletter_subscribers').delete().eq('id', id);
    const current = this.loadLocalList<NewsletterSubscriberRecord>('encatia_newsletter_subs_v1');
    this.saveLocalList(
      'encatia_newsletter_subs_v1',
      current.filter((s) => s.id !== id),
    );
  }
}
