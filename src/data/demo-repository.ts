import {
  DEFAULT_MESSAGE_TEMPLATES,
  getDefaultMessageTemplate,
  mergeWithDefaultTemplates,
} from '@/domain/message-templates';
import {
  BUSINESS_CATEGORIES,
  DEFAULT_GEO_SECTORS,
  DEFAULT_GEO_STATES,
  DEFAULT_WEEKLY_SCHEDULE,
  DEFAULT_ZONES,
  getCategoryFallbackImage,
  setDynamicCategoriesRegistry,
  slugifyBusinessCategory,
} from '@/domain/constants';
import {
  areRawBusinessesDuplicate,
  buildBusinessInputFromRaw,
  computeEffectiveSearchRadius,
  findDuplicateZone,
  generateSectorGridBlocks,
  isCoordinateWithinRadius,
  resolveTenantContext,
} from '@/domain/geo-scanner';
import {
  createUniqueSlug,
  generateCouponCode,
  generateMerchantPin,
  isBusinessVisiblePublicly,
  normalizeVenezuelanPhone,
  rankActiveOffers,
} from '@/domain/offer-ranking';
import {
  calculateGlobalBusinessScore,
  DEFAULT_PUBLIC_VISIBILITY,
} from '@/domain/reputation';
import { addHoursCaracasIso, getCaracasNow } from '@/domain/time-caracas';
import type {
  AiposLead,
  AiposLeadStatus,
  Business,
  BusinessMetricsSummary,
  BusinessReview,
  BusinessTermsAcceptance,
  ChatConversation,
  ChatMessage,
  CreateMessageQueueInput,
  CreateOutboundLogInput,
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
  Offer,
  OutboundMessageLog,
  OutboundMessageQueueItem,
  PreloadGeoLibraryResult,
  PreloadGeoLibrarySelection,
  RankedOffer,
  RawBusiness,
  RawBusinessFilters,
  RawBusinessStatus,
  ResolvedTenantContext,
  RunScanJobInput,
  ScanJobResult,
  UpdateMessageQueueInput,
  UpdateMessageTemplateInput,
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
import { createDefaultSectionBanners, createSeedPublicidades } from './seed-ads';
import { buildSimulatedPilotBatch } from './seed-geo-scanner';
import {
  filterGeoAnchorsMultilevel,
  loadVenezuelaGeoLibrary,
  makeAnchorSlug,
  selectGeoLibrarySlice,
} from './venezuela-geo-library';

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
      // Si la base local previa no tenía comercios comunitarios estándar o semilla Geo-Scanner, incorporar
      if (
        parsed.businesses.filter((b) => !b.is_verified).length < 20 ||
        !parsed.geoAnchors ||
        !parsed.rawBusinesses ||
        !parsed.geoStates ||
        !parsed.reviews
      ) {
        const fresh = createCatiaSeedSnapshot();
        const existingIds = new Set(parsed.businesses.map((b) => b.id));
        const missing = fresh.businesses.filter((b) => !existingIds.has(b.id));
        parsed.businesses = parsed.businesses.map((b) => {
          const seedMatch = fresh.businesses.find((fb) => fb.id === b.id);
          return {
            ...b,
            likes_count: b.likes_count ?? seedMatch?.likes_count ?? 0,
            baseline_rating: b.baseline_rating ?? seedMatch?.baseline_rating,
            baseline_reviews_count:
              b.baseline_reviews_count ?? seedMatch?.baseline_reviews_count ?? 0,
            social_profiles: b.social_profiles ?? seedMatch?.social_profiles,
            public_visibility:
              b.public_visibility ?? seedMatch?.public_visibility ?? { ...DEFAULT_PUBLIC_VISIBILITY },
          };
        });
        parsed.businesses.push(...missing);
        parsed.geoStates = parsed.geoStates ?? fresh.geoStates;
        parsed.geoSectors = parsed.geoSectors ?? fresh.geoSectors;
        parsed.geoBlocks = parsed.geoBlocks ?? fresh.geoBlocks;
        parsed.geoAnchors = parsed.geoAnchors ?? fresh.geoAnchors;
        parsed.rawBusinesses = parsed.rawBusinesses ?? fresh.rawBusinesses;
        parsed.reviews = parsed.reviews ?? fresh.reviews ?? [];
        parsed.likedKeys = parsed.likedKeys ?? [];
        parsed.capturedLeads = parsed.capturedLeads ?? [];
        parsed.messageTemplates = parsed.messageTemplates ?? fresh.messageTemplates ?? DEFAULT_MESSAGE_TEMPLATES;
        parsed.outboundMessageLogs = parsed.outboundMessageLogs ?? [];
        parsed.outboundMessageQueue = parsed.outboundMessageQueue ?? [];
        this.save(parsed);
      }
      if (!parsed.messageTemplates || !parsed.outboundMessageLogs || !parsed.outboundMessageQueue) {
        parsed.messageTemplates = mergeWithDefaultTemplates(parsed.messageTemplates ?? []);
        parsed.outboundMessageLogs = parsed.outboundMessageLogs ?? [];
        parsed.outboundMessageQueue = parsed.outboundMessageQueue ?? [];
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

  async listGeoStates(): Promise<GeoState[]> {
    const db = this.load();
    const stored = db.geoStates && db.geoStates.length > 0 ? db.geoStates : DEFAULT_GEO_STATES;
    const byId = new Map(stored.map((s) => [s.id, s]));
    for (const def of DEFAULT_GEO_STATES) {
      const prev = byId.get(def.id);
      byId.set(def.id, prev ? { ...def, ...prev, iso_region: prev.iso_region ?? def.iso_region, seo_keywords: prev.seo_keywords ?? def.seo_keywords } : def);
    }
    return [...byId.values()].sort((a, b) => a.sort_order - b.sort_order);
  }

  async upsertGeoState(state: GeoState): Promise<GeoState> {
    const db = this.load();
    const list = [...(db.geoStates && db.geoStates.length > 0 ? db.geoStates : DEFAULT_GEO_STATES)];
    const idx = list.findIndex((s) => s.id === state.id || s.slug === state.slug);
    if (idx === -1) list.push(state);
    else list[idx] = state;
    db.geoStates = list;
    this.save(db);
    return state;
  }

  async listZones(stateId?: string): Promise<ZoneConfig[]> {
    const db = this.load();
    const baseZones = db.zones && db.zones.length > 0 ? db.zones : DEFAULT_ZONES;
    const enriched = baseZones.map((z) => {
      const defaultMatch = DEFAULT_ZONES.find((d) => d.slug === z.slug || d.id === z.id);
      return {
        ...z,
        state_id: z.state_id ?? defaultMatch?.state_id ?? 'state-distrito-capital',
        logo_url: defaultMatch?.logo_url ?? z.logo_url,
      };
    });
    return stateId ? enriched.filter((z) => z.state_id === stateId) : enriched;
  }

  async upsertZone(zone: ZoneConfig): Promise<ZoneConfig> {
    const db = this.load();
    const zones = [...(db.zones && db.zones.length > 0 ? db.zones : DEFAULT_ZONES)];
    const duplicate = findDuplicateZone(zone, zones);
    if (duplicate) {
      throw new Error(
        `Ya existe una zona llamada "${duplicate.short_name}" (${duplicate.name}, ${duplicate.city}). Usa otro nombre.`,
      );
    }
    const normalized: ZoneConfig = {
      ...zone,
      state_id: zone.state_id ?? 'state-distrito-capital',
    };
    const idx = zones.findIndex((z) => z.id === normalized.id);
    if (idx === -1) {
      zones.push(normalized);
    } else {
      zones[idx] = normalized;
    }
    db.zones = zones;
    this.save(db);
    return normalized;
  }

  async resolveZoneByHost(hostname: string, slugOverride?: string | null): Promise<ZoneConfig> {
    const ctx = await this.resolveTenantByHost(hostname, slugOverride);
    return ctx.activeZone ?? DEFAULT_ZONES[0]!;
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
    const db = this.load();
    const list = db.geoSectors && db.geoSectors.length > 0 ? db.geoSectors : DEFAULT_GEO_SECTORS;
    return zoneId ? list.filter((s) => s.zone_id === zoneId) : list;
  }

  async upsertGeoSector(
    input: Omit<GeoSector, 'id'> & { id?: string },
  ): Promise<GeoSector> {
    const db = this.load();
    const list = [...(db.geoSectors && db.geoSectors.length > 0 ? db.geoSectors : DEFAULT_GEO_SECTORS)];
    const sector: GeoSector = {
      ...input,
      id: input.id || `sec-${input.zone_id.replace(/^zone-/, '')}-${input.slug}`,
    };
    const idx = list.findIndex((s) => s.id === sector.id);
    if (idx === -1) list.push(sector);
    else list[idx] = { ...list[idx]!, ...sector };
    db.geoSectors = list;
    this.save(db);
    return sector;
  }

  async deleteGeoSector(sectorId: string): Promise<void> {
    const db = this.load();
    const list = [...(db.geoSectors && db.geoSectors.length > 0 ? db.geoSectors : DEFAULT_GEO_SECTORS)];
    db.geoSectors = list.filter((s) => s.id !== sectorId);
    db.geoBlocks = (db.geoBlocks ?? []).filter((b) => b.sector_id !== sectorId);
    if (db.rawBusinesses) {
      db.rawBusinesses = db.rawBusinesses.map((r) =>
        r.sector_id === sectorId ? { ...r, sector_id: undefined, block_id: undefined } : r,
      );
    }
    this.save(db);
  }

  async listGeoBlocks(sectorId?: string, zoneId?: string): Promise<GeoBlock[]> {
    const db = this.load();
    let list = db.geoBlocks ?? [];
    if (zoneId) list = list.filter((b) => b.zone_id === zoneId);
    if (sectorId) list = list.filter((b) => b.sector_id === sectorId);
    return list;
  }

  async upsertGeoBlock(
    input: Omit<GeoBlock, 'id' | 'raw_count'> & { id?: string; raw_count?: number },
  ): Promise<GeoBlock> {
    const db = this.load();
    const blocks = [...(db.geoBlocks ?? [])];
    const block: GeoBlock = {
      ...input,
      id: input.id || `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      raw_count: input.raw_count ?? 0,
    };
    const idx = blocks.findIndex(
      (b) => b.id === block.id || (b.sector_id === block.sector_id && b.code === block.code),
    );
    if (idx === -1) blocks.push(block);
    else blocks[idx] = { ...blocks[idx]!, ...block, id: blocks[idx]!.id };
    db.geoBlocks = blocks;
    this.save(db);
    return block;
  }

  async deleteGeoBlock(blockId: string): Promise<void> {
    const db = this.load();
    db.geoBlocks = (db.geoBlocks ?? []).filter((b) => b.id !== blockId);
    // Desvincular prospectos que apuntaban a ese bloque sin eliminarlos
    if (db.rawBusinesses) {
      db.rawBusinesses = db.rawBusinesses.map((r) =>
        r.block_id === blockId ? { ...r, block_id: undefined } : r,
      );
    }
    this.save(db);
  }

  async generateSectorBlocks(
    sectorId: string,
    stepMeters = 100,
    excludeCodes: string[] = [],
  ): Promise<GeoBlock[]> {
    const db = this.load();
    const sectors = db.geoSectors ?? DEFAULT_GEO_SECTORS;
    const sector = sectors.find((s) => s.id === sectorId);
    if (!sector) throw new Error('Sector no encontrado para generar cuadrícula.');

    const excluded = new Set(excludeCodes);
    const anchors = db.geoAnchors ?? [];
    const generated = generateSectorGridBlocks(sector, stepMeters, anchors).filter(
      (b) => !excluded.has(b.code),
    );
    const existing = [...(db.geoBlocks ?? [])];
    for (const blk of generated) {
      if (!existing.some((e) => e.sector_id === blk.sector_id && e.code === blk.code)) {
        existing.push(blk);
      }
    }
    db.geoBlocks = existing;
    this.save(db);
    return existing.filter((b) => b.sector_id === sectorId);
  }

  async listGeoAnchors(zoneIdOrFilters?: string | GeoAnchorFilters): Promise<GeoAnchor[]> {
    const db = this.load();
    const zones = await this.listZones();
    const zoneStateMap = new Map(zones.map((z) => [z.id, z.state_id ?? 'state-distrito-capital']));
    const anchors = (db.geoAnchors ?? []).map((a) => ({
      ...a,
      state_id: a.state_id ?? zoneStateMap.get(a.zone_id) ?? 'state-distrito-capital',
      slug: a.slug ?? makeAnchorSlug(a.name, a.zone_id, a.id),
    }));
    if (!zoneIdOrFilters) return anchors;
    if (typeof zoneIdOrFilters === 'string') {
      return anchors.filter((a) => a.zone_id === zoneIdOrFilters);
    }
    return filterGeoAnchorsMultilevel(anchors, zoneIdOrFilters, zones);
  }

  async getGeoAnchorBySlug(slug: string): Promise<GeoAnchor | null> {
    const clean = slug.trim().toLowerCase();
    const local = await this.listGeoAnchors();
    const found = local.find((a) => a.slug?.toLowerCase() === clean);
    if (found) return found;
    const lib = await loadVenezuelaGeoLibrary();
    return lib.anchors.find((a) => a.slug?.toLowerCase() === clean) ?? null;
  }

  async preloadGeoLibrary(
    selection: PreloadGeoLibrarySelection,
  ): Promise<PreloadGeoLibraryResult> {
    const lib = await loadVenezuelaGeoLibrary();
    const slice = selectGeoLibrarySlice(lib, selection);
    const db = this.load();

    // Estados
    const stateMap = new Map((db.geoStates ?? DEFAULT_GEO_STATES).map((s) => [s.id, s]));
    for (const s of slice.states) {
      const prev = stateMap.get(s.id);
      stateMap.set(s.id, prev && !selection.overwrite_existing ? { ...s, status: prev.status } : s);
    }
    db.geoStates = [...stateMap.values()];

    // Zonas
    const zoneMap = new Map((db.zones ?? DEFAULT_ZONES).map((z) => [z.id, z]));
    for (const z of slice.zones) {
      const prev = zoneMap.get(z.id);
      zoneMap.set(
        z.id,
        prev && !selection.overwrite_existing
          ? { ...z, status: prev.status, logo_url: prev.logo_url ?? z.logo_url, payment_info: prev.payment_info }
          : z,
      );
    }
    db.zones = [...zoneMap.values()];

    // Sectores
    const secMap = new Map((db.geoSectors ?? DEFAULT_GEO_SECTORS).map((s) => [s.id, s]));
    for (const sec of slice.sectors) {
      secMap.set(sec.id, sec);
    }
    db.geoSectors = [...secMap.values()];

    // Cuadras / Bloques
    const blkList = [...(db.geoBlocks ?? [])];
    let blocksUpserted = 0;
    for (const blk of slice.blocks) {
      const idx = blkList.findIndex(
        (b) => b.id === blk.id || (b.sector_id === blk.sector_id && b.code === blk.code),
      );
      if (idx >= 0) {
        blkList[idx] = { ...blkList[idx]!, ...blk, raw_count: blkList[idx]!.raw_count };
      } else {
        blkList.push(blk);
      }
      blocksUpserted += 1;
    }
    db.geoBlocks = blkList;

    // Puntos de Referencia Multinivel
    const ancList = [...(db.geoAnchors ?? [])];
    let anchorsUpserted = 0;
    for (const anc of slice.anchors) {
      const idx = ancList.findIndex(
        (a) =>
          a.id === anc.id ||
          (a.zone_id === anc.zone_id && a.name.toLowerCase() === anc.name.toLowerCase()),
      );
      if (idx >= 0) {
        ancList[idx] = { ...ancList[idx]!, ...anc };
      } else {
        ancList.push(anc);
      }
      anchorsUpserted += 1;
    }
    db.geoAnchors = ancList;

    this.save(db);
    return {
      states_upserted: slice.states.length,
      zones_upserted: slice.zones.length,
      sectors_upserted: slice.sectors.length,
      blocks_upserted: blocksUpserted,
      anchors_upserted: anchorsUpserted,
    };
  }

  async upsertGeoAnchor(
    input: Omit<GeoAnchor, 'id' | 'created_at'> & { id?: string },
  ): Promise<GeoAnchor> {
    const db = this.load();
    const anchors = [...(db.geoAnchors ?? [])];
    const zones = db.zones ?? DEFAULT_ZONES;
    const parentZone = zones.find((z) => z.id === input.zone_id);
    const idx = input.id ? anchors.findIndex((a) => a.id === input.id) : -1;
    const id = input.id || `anc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const anchor: GeoAnchor = {
      ...input,
      id,
      state_id: input.state_id ?? parentZone?.state_id ?? 'state-distrito-capital',
      slug: input.slug ?? makeAnchorSlug(input.name, parentZone?.slug ?? input.zone_id, id),
      created_at: idx >= 0 ? anchors[idx]!.created_at : getCaracasNow().isoCaracas,
    };
    if (idx >= 0) anchors[idx] = anchor;
    else anchors.push(anchor);
    db.geoAnchors = anchors;
    this.save(db);
    return anchor;
  }

  async deleteGeoAnchor(anchorId: string): Promise<void> {
    const db = this.load();
    db.geoAnchors = (db.geoAnchors ?? []).filter((a) => a.id !== anchorId);
    this.save(db);
  }

  async listRawBusinesses(filters?: RawBusinessFilters): Promise<RawBusiness[]> {
    const db = this.load();
    let list = [...(db.rawBusinesses ?? [])];
    if (filters?.stateId && filters.stateId !== 'all') {
      list = list.filter((r) => r.state_id === filters.stateId);
    }
    if (filters?.zoneId && filters.zoneId !== 'all') {
      list = list.filter((r) => r.zone_id === filters.zoneId);
    }
    if (filters?.sectorId && filters.sectorId !== 'all') {
      list = list.filter((r) => r.sector_id === filters.sectorId);
    }
    if (filters?.sectorSlug && filters.sectorSlug !== 'all') {
      list = list.filter((r) => r.sector_slug === filters.sectorSlug);
    }
    if (filters?.blockId && filters.blockId !== 'all') {
      list = list.filter((r) => r.block_id === filters.blockId);
    }
    if (filters?.leadTier && filters.leadTier !== 'all') {
      list = list.filter((r) => r.lead_tier === filters.leadTier);
    }
    if (filters?.status && filters.status !== 'all') {
      list = list.filter((r) => r.status === filters.status);
    }
    if (filters?.keyword && filters.keyword !== 'all') {
      const kw = filters.keyword.toLowerCase();
      list = list.filter((r) => r.detected_keywords.some((k) => k.toLowerCase() === kw));
    }
    if (filters?.onlyUnclaimedGbp) {
      list = list.filter((r) => r.is_gbp_claimed === false);
    }

    const tierRank = { A: 3, B: 2, C: 1 };
    return list.sort((a, b) => {
      if (tierRank[b.lead_tier] !== tierRank[a.lead_tier]) {
        return tierRank[b.lead_tier] - tierRank[a.lead_tier];
      }
      return b.lead_score - a.lead_score;
    });
  }

  async listScanJobs(filters?: { zoneId?: string; sectorId?: string }): Promise<import('@/domain/types').ScanJobRecord[]> {
    const db = this.load();
    let list = [...(db.scanJobs ?? [])];
    if (filters?.zoneId) list = list.filter((j) => j.zone_id === filters.zoneId);
    if (filters?.sectorId) list = list.filter((j) => j.sector_id === filters.sectorId);
    return list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async runGridScanJob(input: RunScanJobInput): Promise<ScanJobResult> {
    const db = this.load();
    const sectors = db.geoSectors ?? DEFAULT_GEO_SECTORS;
    const sector = sectors.find((s) => s.id === input.sector_id);
    const blocks = (db.geoBlocks ?? []).filter((b) =>
      input.block_ids && input.block_ids.length > 0
        ? input.block_ids.includes(b.id)
        : b.sector_id === input.sector_id,
    );
    const centerLat = input.center_lat ?? blocks[0]?.center_lat ?? sector?.center_lat ?? 10.5119;
    const centerLng = input.center_lng ?? blocks[0]?.center_lng ?? sector?.center_lng ?? -66.9445;
    const requestedRadiusM = input.radius_m ?? blocks[0]?.radius_m ?? 100;
    const effectiveRadiusM = computeEffectiveSearchRadius(requestedRadiusM);
    const targetBlockId =
      input.block_ids && input.block_ids.length > 0 ? blocks[0]?.id : undefined;
    const anchors = (db.geoAnchors ?? []).filter((a) => a.zone_id === input.zone_id);

    const incoming = buildSimulatedPilotBatch(
      input.state_id,
      input.zone_id,
      input.sector_id,
      input.sector_slug,
      targetBlockId,
      anchors,
      centerLat,
      centerLng,
    ).filter(
      (candidate) =>
        isCoordinateWithinRadius(
          centerLat,
          centerLng,
          candidate.latitude,
          candidate.longitude,
          effectiveRadiusM,
        ).valid,
    );

    const rawList = [...(db.rawBusinesses ?? [])];
    let added = 0;
    let deduplicated = 0;
    let anchored = 0;

    for (const candidate of incoming) {
      const dup = rawList.find((existing) => areRawBusinessesDuplicate(existing, candidate));
      if (dup) {
        deduplicated += 1;
        dup.reviews_count = Math.max(dup.reviews_count, candidate.reviews_count);
      } else {
        rawList.unshift({ ...candidate, source_engine: input.engine });
        added += 1;
        if (candidate.nearest_anchors.length > 0) anchored += 1;
      }
    }

    const nowIso = getCaracasNow().isoCaracas;
    for (const blk of blocks) {
      blk.last_scanned_at = nowIso;
      blk.raw_count = rawList.filter((r) => r.block_id === blk.id).length;
    }

    const jobId = `job-${Date.now().toString(36)}`;
    db.scanJobs = [
      {
        id: jobId,
        state_id: input.state_id,
        zone_id: input.zone_id,
        sector_id: input.sector_id,
        block_ids: blocks.map((b) => b.id),
        engine: input.engine,
        status: 'COMPLETED' as const,
        total_blocks: Math.max(1, blocks.length),
        scanned_blocks: Math.max(1, blocks.length),
        raw_found: added,
        dedup_skipped: deduplicated,
        center_lat: centerLat,
        center_lng: centerLng,
        radius_m: effectiveRadiusM,
        force_rescan: Boolean(input.force_rescan),
        started_at: nowIso,
        finished_at: nowIso,
        created_at: nowIso,
      },
      ...(db.scanJobs ?? []),
    ].slice(0, 50);

    db.rawBusinesses = rawList;
    this.save(db);

    return {
      job_id: jobId,
      engine: input.engine,
      scanned_blocks: Math.max(1, blocks.length),
      added_count: added,
      deduplicated_count: deduplicated,
      anchored_under_300m_count: anchored,
    };
  }

  async enrichWithGooglePlaces(rawId: string): Promise<RawBusiness> {
    const db = this.load();
    const list = [...(db.rawBusinesses ?? [])];
    const idx = list.findIndex((r) => r.id === rawId);
    if (idx === -1) throw new Error('Prospecto no encontrado.');

    const current = list[idx]!;
    const fallbackPhone =
      current.whatsapp_e164 || `58414${String(Math.floor(1000000 + Math.random() * 8999999))}`;
    const cleanSlugHandle = current.name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 20);
    const updated: RawBusiness = {
      ...current,
      whatsapp_e164: fallbackPhone,
      phone_raw: current.phone_raw || `0${fallbackPhone.slice(2, 5)}-${fallbackPhone.slice(5)}`,
      whatsapp_verified: true,
      instagram_handle: current.instagram_handle || `${cleanSlugHandle}.ve`,
      instagram_followers: current.instagram_followers ?? 1250,
      google_maps_url:
        current.google_maps_url ||
        `https://www.google.com/maps/search/?api=1&query=${current.latitude},${current.longitude}`,
      rating: current.rating ?? 4.6,
      reviews_count: current.reviews_count > 0 ? current.reviews_count : 18,
      opening_hours_raw:
        Object.keys(current.opening_hours_raw ?? {}).length > 0
          ? current.opening_hours_raw
          : { mon: '08:00 - 18:00', tue: '08:00 - 18:00', sat: '09:00 - 16:00' },
      status: current.status === 'RAW' ? 'ENRICHED' : current.status,
      source_engine: 'google_places',
      enriched_at: getCaracasNow().isoCaracas,
    };
    list[idx] = updated;
    db.rawBusinesses = list;
    this.save(db);
    return updated;
  }

  async updateRawBusiness(
    rawId: string,
    input: import('@/domain/types').UpdateRawBusinessInput,
  ): Promise<RawBusiness> {
    const db = this.load();
    const list = [...(db.rawBusinesses ?? [])];
    const idx = list.findIndex((r) => r.id === rawId);
    if (idx === -1) throw new Error('Prospecto crudo no encontrado.');

    const current = list[idx]!;
    const updated: RawBusiness = {
      ...current,
      ...input,
      phone_raw: input.phone_raw === null ? undefined : (input.phone_raw ?? current.phone_raw),
      whatsapp_e164:
        input.whatsapp_e164 === null ? undefined : (input.whatsapp_e164 ?? current.whatsapp_e164),
      email: input.email === null ? undefined : (input.email ?? current.email),
      website: input.website === null ? undefined : (input.website ?? current.website),
      instagram_handle:
        input.instagram_handle === null
          ? undefined
          : (input.instagram_handle ?? current.instagram_handle),
      instagram_followers:
        input.instagram_followers === null
          ? undefined
          : (input.instagram_followers ?? current.instagram_followers),
      tiktok_url: input.tiktok_url === null ? undefined : (input.tiktok_url ?? current.tiktok_url),
      google_maps_url:
        input.google_maps_url === null
          ? undefined
          : (input.google_maps_url ?? current.google_maps_url),
      description_raw:
        input.description_raw === null
          ? undefined
          : (input.description_raw ?? current.description_raw),
      price_range:
        input.price_range === null ? undefined : (input.price_range ?? current.price_range),
      rating: input.rating === null ? undefined : (input.rating ?? current.rating),
    };
    list[idx] = updated;
    db.rawBusinesses = list;
    this.save(db);
    return updated;
  }

  async migrateRawBusiness(
    rawId: string,
    overrides?: MigrateRawBusinessOverrides,
  ): Promise<{ rawBusiness: RawBusiness; business: Business }> {
    const db = this.load();
    const list = [...(db.rawBusinesses ?? [])];
    const idx = list.findIndex((r) => r.id === rawId);
    if (idx === -1) throw new Error('Prospecto crudo no encontrado.');

    const raw = list[idx]!;
    if (raw.status === 'MIGRATED' && raw.migrated_business_id) {
      const existingBiz = db.businesses.find((b) => b.id === raw.migrated_business_id);
      if (existingBiz) {
        return { rawBusiness: raw, business: existingBiz };
      }
    }

    const bizInput = buildBusinessInputFromRaw(raw, overrides);
    const hasValidPhone = Boolean(bizInput.whatsapp_phone && bizInput.whatsapp_phone.length >= 12);
    if (!hasValidPhone && !overrides?.allowWithoutPhone) {
      throw new Error('Ingresa un número WhatsApp venezolano válido para completar la migración.');
    }
    if (!hasValidPhone) {
      bizInput.whatsapp_phone = '';
      bizInput.is_verified = false;
    }

    const createdBiz = await this.createBusiness(bizInput);
    const refreshedDb = this.load();
    const refreshedRawList = [...(refreshedDb.rawBusinesses ?? [])];
    const refreshedIdx = refreshedRawList.findIndex((r) => r.id === rawId);
    const nowIso = getCaracasNow().isoCaracas;
    const updatedRaw: RawBusiness = {
      ...raw,
      whatsapp_e164: hasValidPhone ? bizInput.whatsapp_phone : undefined,
      whatsapp_verified: hasValidPhone,
      status: 'MIGRATED',
      migrated_business_id: createdBiz.id,
      migrated_at: nowIso,
    };
    if (refreshedIdx !== -1) {
      refreshedRawList[refreshedIdx] = updatedRaw;
      refreshedDb.rawBusinesses = refreshedRawList;
      this.save(refreshedDb);
    }

    return { rawBusiness: updatedRaw, business: createdBiz };
  }

  async updateRawBusinessStatus(
    rawId: string,
    status: RawBusinessStatus,
  ): Promise<RawBusiness> {
    const db = this.load();
    const list = [...(db.rawBusinesses ?? [])];
    const idx = list.findIndex((r) => r.id === rawId);
    if (idx === -1) throw new Error('Prospecto no encontrado.');

    const updated: RawBusiness = {
      ...list[idx]!,
      status,
    };
    list[idx] = updated;
    db.rawBusinesses = list;
    this.save(db);
    return updated;
  }

  async clearRawProspects(params: {
    zoneId?: string;
    sectorId?: string;
  }): Promise<{ deleted_raw: number; deleted_jobs: number }> {
    const db = this.load();
    const prevRaw = db.rawBusinesses ?? [];
    const nextRaw = prevRaw.filter((r) => {
      if (r.status === 'MIGRATED') return true;
      if (params.sectorId && params.sectorId !== 'all') return r.sector_id !== params.sectorId;
      if (params.zoneId && params.zoneId !== 'all') return r.zone_id !== params.zoneId;
      return false;
    });
    db.rawBusinesses = nextRaw;
    this.save(db);
    return {
      deleted_raw: prevRaw.length - nextRaw.length,
      deleted_jobs: 0,
    };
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
      state_id: input.state_id ?? 'state-distrito-capital',
      zone_id: input.zone_id ?? 'zone-catia',
      sector_id: input.sector_id,
      block_id: input.block_id,
      name: input.name.trim(),
      tagline: input.tagline.trim(),
      description: input.description?.trim() || input.tagline.trim(),
      category: input.category,
      sector: input.sector,
      custom_sector: input.custom_sector?.trim() || undefined,
      tags: input.tags ?? [],
      landmark_reference: input.landmark_reference.trim(),
      maps_url: input.maps_url?.trim() || undefined,
      gbp_place_id: input.gbp_place_id?.trim() || input.metadata?.google_profile?.place_id || undefined,
      gbp_review_url: input.gbp_review_url?.trim() || input.google_maps_reviews_url?.trim() || undefined,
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
      owner_info: input.owner_info,
      social_profiles: input.social_profiles,
      public_visibility: input.public_visibility ?? { ...DEFAULT_PUBLIC_VISIBILITY },
      likes_count: input.likes_count ?? 0,
      baseline_rating: input.baseline_rating,
      baseline_reviews_count: input.baseline_reviews_count ?? 0,
      google_reviews: input.google_reviews ?? [],
      google_reviews_per_rating: input.google_reviews_per_rating ?? {},
      google_maps_reviews_url: input.google_maps_reviews_url,
      metadata: input.metadata ?? {},
      created_at: nowIso,
      updated_at: nowIso,
    };

    await this.ensureBusinessCategory(input.category, 'manual', coverImage);
    db.businesses.unshift(business);
    this.save(db);
    return business;
  }

  async listBusinessCategories(): Promise<DynamicBusinessCategory[]> {
    const db = this.load();
    const base: DynamicBusinessCategory[] = BUSINESS_CATEGORIES.map((c, idx) => ({
      slug: c.value,
      label: c.label,
      short_label: c.shortLabel,
      fallback_image: c.fallbackImage,
      source: 'core',
      sort_order: idx + 1,
    }));
    const seen = new Set(base.map((c) => c.slug));
    for (const biz of db.businesses) {
      if (biz.category && !seen.has(biz.category)) {
        seen.add(biz.category);
        base.push({
          slug: biz.category,
          label: biz.metadata?.google_profile?.category_raw || biz.category,
          short_label: biz.category.slice(0, 18),
          fallback_image: getCategoryFallbackImage(biz.category),
          source: 'manual',
          sort_order: 100,
        });
      }
    }
    for (const raw of db.rawBusinesses ?? []) {
      const slug = raw.suggested_category || slugifyBusinessCategory(raw.category);
      if (slug && !seen.has(slug)) {
        seen.add(slug);
        base.push({
          slug,
          label: raw.category,
          short_label: raw.category.slice(0, 18),
          fallback_image: getCategoryFallbackImage(slug),
          source: 'gosom',
          sort_order: 100,
        });
      }
    }
    setDynamicCategoriesRegistry(base);
    return base;
  }

  async ensureBusinessCategory(
    name: string,
    source: 'core' | 'gosom' | 'google_places' | 'manual' = 'manual',
    fallbackImage?: string,
  ): Promise<DynamicBusinessCategory> {
    const slug = slugifyBusinessCategory(name);
    const label = name.trim() || 'Comercio y Variedades';
    const item: DynamicBusinessCategory = {
      slug,
      label,
      short_label: label.slice(0, 18),
      fallback_image: fallbackImage ?? getCategoryFallbackImage(slug),
      source,
    };
    const existing = await this.listBusinessCategories();
    if (!existing.some((c) => c.slug === slug)) {
      setDynamicCategoriesRegistry([...existing, item]);
    }
    return item;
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
      metadata: input.metadata
        ? { ...current.metadata, ...input.metadata }
        : current.metadata,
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
    deviceId?: string,
    trafficSource: import('@/domain/types').TrafficSource = 'direct',
  ): Promise<void> {
    const db = this.load();
    db.metrics.push({
      id: `met-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      business_id: businessId,
      offer_id: offerId,
      event_type: eventType,
      device_id: deviceId,
      traffic_source: trafficSource,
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
    const biz = db.businesses.find((b) => b.id === businessId);
    const bizReviews = (db.reviews ?? []).filter((r) => r.business_id === businessId);
    const ratingSummary = calculateGlobalBusinessScore(
      bizReviews,
      biz?.baseline_rating,
      biz?.baseline_reviews_count,
    );

    const summary: BusinessMetricsSummary = {
      business_id: businessId,
      period_days: periodDays,
      profile_views: 0,
      offer_views: 0,
      whatsapp_clicks: 0,
      chats_started: 0,
      coupon_leads: 0,
      likes_count: biz?.likes_count ?? 0,
      favorites_count: 0,
      reviews_count: ratingSummary.total_reviews,
      average_rating: ratingSummary.score,
    };

    for (const ev of db.metrics) {
      if (ev.business_id !== businessId) continue;
      if (Date.parse(ev.created_at) < cutoff) continue;
      if (ev.event_type === 'profile_view') summary.profile_views += 1;
      if (ev.event_type === 'offer_view') summary.offer_views += 1;
      if (ev.event_type === 'whatsapp_click') summary.whatsapp_clicks += 1;
      if (ev.event_type === 'chat_started') summary.chats_started += 1;
      if (ev.event_type === 'coupon_reveal') summary.coupon_leads = (summary.coupon_leads ?? 0) + 1;
      if (ev.event_type === 'favorite_added') {
        summary.favorites_count = (summary.favorites_count ?? 0) + 1;
      }
    }

    return summary;
  }

  async listBusinessReviews(businessId?: string): Promise<BusinessReview[]> {
    const db = this.load();
    const all = db.reviews ?? [];
    const filtered = businessId ? all.filter((r) => r.business_id === businessId) : all;
    return [...filtered].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  }

  async addBusinessReview(input: {
    businessId: string;
    deviceId: string;
    authorName: string;
    authorPhone?: string;
    rating: 1 | 2 | 3 | 4 | 5;
    comment: string;
  }): Promise<BusinessReview> {
    const db = this.load();
    const nowIso = getCaracasNow().isoCaracas;
    const reviews = [...(db.reviews ?? [])];

    const review: BusinessReview = {
      id: `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      business_id: input.businessId,
      device_id: input.deviceId,
      author_name: input.authorName.trim(),
      author_phone: input.authorPhone?.trim() || undefined,
      rating: input.rating,
      comment: input.comment.trim(),
      created_at: nowIso,
    };

    // Si este dispositivo ya había opinado en este comercio, actualizar su reseña más reciente
    const existingIdx = reviews.findIndex(
      (r) => r.business_id === input.businessId && r.device_id === input.deviceId,
    );
    if (existingIdx !== -1) {
      reviews[existingIdx] = review;
    } else {
      reviews.unshift(review);
    }

    db.reviews = reviews;
    db.metrics.push({
      id: `met-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      business_id: input.businessId,
      offer_id: null,
      event_type: 'review_submitted',
      device_id: input.deviceId,
      created_at: nowIso,
    });
    this.save(db);
    return review;
  }

  async toggleBusinessLike(
    businessId: string,
    deviceId: string,
  ): Promise<{ liked: boolean; likesCount: number }> {
    const db = this.load();
    const biz = db.businesses.find((b) => b.id === businessId);
    if (!biz) throw new Error('Comercio no encontrado.');

    const key = `${businessId}:${deviceId}`;
    const likedKeys = new Set(db.likedKeys ?? []);
    const alreadyLiked = likedKeys.has(key);

    if (alreadyLiked) {
      likedKeys.delete(key);
      biz.likes_count = Math.max(0, (biz.likes_count ?? 1) - 1);
    } else {
      likedKeys.add(key);
      biz.likes_count = (biz.likes_count ?? 0) + 1;
      db.metrics.push({
        id: `met-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        business_id: businessId,
        offer_id: null,
        event_type: 'business_like',
        device_id: deviceId,
        created_at: getCaracasNow().isoCaracas,
      });
    }

    db.likedKeys = Array.from(likedKeys);
    this.save(db);
    return { liked: !alreadyLiked, likesCount: biz.likes_count ?? 0 };
  }

  async captureLead(
    input: Omit<LeadCaptureRecord, 'id' | 'created_at'>,
  ): Promise<LeadCaptureRecord> {
    const db = this.load();
    const nowIso = getCaracasNow().isoCaracas;
    const record: LeadCaptureRecord = {
      ...input,
      id: `lcap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      created_at: nowIso,
    };
    db.capturedLeads = [record, ...(db.capturedLeads ?? [])];

    const metricMap: Partial<Record<LeadCaptureRecord['action_type'], MetricEventType>> = {
      coupon_reveal: 'coupon_reveal',
      review_submitted: 'review_submitted',
      business_like: 'business_like',
      favorite_added: 'favorite_added',
      claim_click: 'claim_click',
    };
    const metricType = metricMap[input.action_type];
    if (metricType) {
      db.metrics.push({
        id: `met-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        business_id: input.business_id,
        offer_id: input.offer_id ?? null,
        event_type: metricType,
        device_id: input.device_id,
        created_at: nowIso,
      });
    }

    this.save(db);
    return record;
  }

  async listCapturedLeads(businessId?: string): Promise<LeadCaptureRecord[]> {
    const db = this.load();
    const list = db.capturedLeads ?? [];
    const filtered = businessId ? list.filter((l) => l.business_id === businessId) : list;
    return [...filtered].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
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

  async listMessageTemplates(): Promise<MessageTemplate[]> {
    const db = this.load();
    return mergeWithDefaultTemplates(db.messageTemplates ?? []);
  }

  async updateMessageTemplate(
    key: MessageTemplateKey,
    input: UpdateMessageTemplateInput,
  ): Promise<MessageTemplate> {
    const db = this.load();
    const list = mergeWithDefaultTemplates(db.messageTemplates ?? []);
    const idx = list.findIndex((t) => t.key === key);
    if (idx === -1) throw new Error('Plantilla de mensajería no encontrada.');

    const current = list[idx]!;
    const updated: MessageTemplate = {
      ...current,
      name: input.name?.trim() || current.name,
      description: input.description?.trim() ?? current.description,
      subject_template:
        input.subject_template !== undefined
          ? input.subject_template?.trim() || null
          : current.subject_template,
      body_template: input.body_template,
      default_recipient:
        input.default_recipient !== undefined
          ? input.default_recipient?.trim() || null
          : current.default_recipient,
      is_active: input.is_active ?? current.is_active,
      updated_at: getCaracasNow().isoCaracas,
    };
    list[idx] = updated;
    db.messageTemplates = list;
    this.save(db);
    return updated;
  }

  async resetMessageTemplateToDefault(key: MessageTemplateKey): Promise<MessageTemplate> {
    const db = this.load();
    const def = getDefaultMessageTemplate(key);
    const freshItem: MessageTemplate = {
      ...def,
      updated_at: getCaracasNow().isoCaracas,
    };
    const list = mergeWithDefaultTemplates(db.messageTemplates ?? []).map((t) =>
      t.key === key ? freshItem : t,
    );
    db.messageTemplates = list;
    this.save(db);
    return freshItem;
  }

  async logOutboundMessage(input: CreateOutboundLogInput): Promise<OutboundMessageLog> {
    const db = this.load();
    const record: OutboundMessageLog = {
      ...input,
      id: `msglog-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      created_at: getCaracasNow().isoCaracas,
    };
    db.outboundMessageLogs = [record, ...(db.outboundMessageLogs ?? [])].slice(0, 500);
    this.save(db);
    return record;
  }

  async listOutboundMessageLogs(): Promise<OutboundMessageLog[]> {
    const db = this.load();
    const logs = db.outboundMessageLogs ?? [];
    return [...logs].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  }

  async listMessageQueue(status: MessageQueueStatus | 'all' = 'all'): Promise<OutboundMessageQueueItem[]> {
    const db = this.load();
    const items = db.outboundMessageQueue ?? [];
    const filtered = status === 'all' ? items : items.filter((item) => item.status === status);
    return [...filtered].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  }

  async enqueueOutboundMessage(input: CreateMessageQueueInput): Promise<OutboundMessageQueueItem> {
    const db = this.load();
    const item: OutboundMessageQueueItem = {
      ...input,
      id: `msgq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      channel: 'whatsapp',
      recipient_phone: normalizeVenezuelanPhone(input.recipient_phone),
      status: 'queued',
      created_at: getCaracasNow().isoCaracas,
      sent_at: null,
    };
    db.outboundMessageQueue = [...(db.outboundMessageQueue ?? []), item];
    this.save(db);
    return item;
  }

  async updateMessageQueueItem(
    id: string,
    patch: UpdateMessageQueueInput,
  ): Promise<OutboundMessageQueueItem> {
    const db = this.load();
    const list = db.outboundMessageQueue ?? [];
    const idx = list.findIndex((q) => q.id === id);
    if (idx === -1) throw new Error('Elemento de cola no encontrado.');

    const current = list[idx]!;
    const updated: OutboundMessageQueueItem = {
      ...current,
      ...patch,
      sent_at:
        patch.sent_at !== undefined
          ? patch.sent_at
          : patch.status === 'sent'
            ? getCaracasNow().isoCaracas
            : current.sent_at,
    };
    list[idx] = updated;
    db.outboundMessageQueue = list;
    this.save(db);
    return updated;
  }

  async deleteMessageQueueItem(id: string): Promise<void> {
    const db = this.load();
    db.outboundMessageQueue = (db.outboundMessageQueue ?? []).filter((q) => q.id !== id);
    this.save(db);
  }

  async acceptBusinessTerms(input: {
    businessId: string;
    termsVersion: string;
    termsSnapshot: string[];
    termsUrl: string;
    deviceId?: string;
    userAgent?: string;
  }): Promise<BusinessTermsAcceptance> {
    const db = this.load();
    const idx = db.businesses.findIndex((b) => b.id === input.businessId);
    if (idx === -1) throw new Error('Comercio no encontrado.');
    const biz = db.businesses[idx]!;
    const existing = biz.metadata?.terms_acceptance;
    if (existing?.accepted_at) {
      return existing;
    }

    const now = getCaracasNow();
    const utcNow = new Date().toISOString();
    const acceptance: BusinessTermsAcceptance = {
      accepted: true,
      accepted_at: utcNow,
      accepted_at_caracas: now.isoCaracas,
      terms_version: input.termsVersion,
      terms_url: input.termsUrl,
      terms_snapshot: input.termsSnapshot,
      device_id: input.deviceId,
      user_agent: input.userAgent,
      source: 'whatsapp_link',
    };

    db.businesses[idx] = {
      ...biz,
      metadata: {
        ...biz.metadata,
        terms_acceptance: acceptance,
      },
      updated_at: utcNow,
    };
    this.save(db);
    return acceptance;
  }

  async resetDemoData(): Promise<void> {
    const fresh = createCatiaSeedSnapshot();
    this.save(fresh);
  }

  async recordUserActivityBatch(
    events: import('@/domain/types').UserActivityEventInput[],
  ): Promise<{ inserted: number }> {
    if (events.length === 0) return { inserted: 0 };
    const db = this.load();
    const existing = db.userActivityEvents ?? [];
    const normalized = events.map((ev, idx) => ({
      ...ev,
      id: ev.id || `uact-${Date.now().toString(36)}-${idx}`,
      created_at: ev.created_at || getCaracasNow().isoCaracas,
    }));
    db.userActivityEvents = [...normalized, ...existing].slice(0, 500);
    this.save(db);
    return { inserted: normalized.length };
  }

  async upsertNotificationSubscription(
    input: import('@/domain/types').NotificationSubscriptionInput,
  ): Promise<void> {
    const db = this.load();
    const subs = { ...db.notificationSubscriptions };
    subs[input.device_id] = input;
    db.notificationSubscriptions = subs;
    this.save(db);
  }

  async recordDeviceVisitedPlace(
    _input: import('@/domain/types').DeviceVisitedPlaceInput,
  ): Promise<void> {
    // En modo demo/test no requiere persistencia PostGIS
  }

  async getPushMonitoringSummary(
    days = 30,
  ): Promise<import('@/domain/types').PushMonitoringSummary> {
    const db = this.load();
    const subs = Object.values(db.notificationSubscriptions ?? {});
    const activeVapid = subs.filter((s) => s.opted_in && Boolean(s.push_endpoint)).length;
    const merchantVapid = subs.filter(
      (s) => s.opted_in && Boolean(s.push_endpoint) && s.subscriber_role === 'merchant',
    ).length;
    return {
      period_days: days,
      active_vapid_subscribers: activeVapid,
      merchant_vapid_subscribers: merchantVapid,
      visited_places_records: 0,
      unique_visited_devices: 0,
      sent_count: 0,
      failed_count: 0,
      expired_count: 0,
      campaigns: [],
      recent_logs: [],
    };
  }

  async getUserAnalyticsSummary(
    zoneId?: string,
    days = 30,
  ): Promise<import('@/domain/types').UserAnalyticsSummary> {
    const db = this.load();
    const events = (db.userActivityEvents ?? []).filter(
      (e) => !zoneId || e.zone_id === zoneId,
    );
    const devices = new Set(events.map((e) => e.device_id));
    const bizCounts = new Map<string, { name: string; count: number }>();
    const filterCounts = new Map<string, { key: string; value: string; count: number }>();
    const searchCounts = new Map<string, number>();
    let siteFavs = 0;
    let siteShares = 0;

    for (const ev of events) {
      if (ev.event_type === 'site_favorited' && ev.metadata?.favorited !== false) {
        siteFavs += 1;
      }
      if (ev.event_type === 'site_shared') {
        siteShares += 1;
      }
      if (ev.event_type === 'business_viewed') {
        const key = ev.business_id || String(ev.metadata?.business_slug || 'biz');
        const name = String(ev.metadata?.business_name || 'Comercio');
        const prev = bizCounts.get(key);
        bizCounts.set(key, { name, count: (prev?.count ?? 0) + 1 });
      }
      if (ev.event_type === 'filter_applied') {
        const fKey = String(ev.metadata?.filter_key || 'general');
        const fVal = String(ev.metadata?.filter_value || 'all');
        const mapKey = `${fKey}:${fVal}`;
        const prev = filterCounts.get(mapKey);
        filterCounts.set(mapKey, { key: fKey, value: fVal, count: (prev?.count ?? 0) + 1 });
      }
      if (ev.event_type === 'search_performed' && ev.search_query?.trim()) {
        const q = ev.search_query.trim().toLowerCase();
        searchCounts.set(q, (searchCounts.get(q) ?? 0) + 1);
      }
    }

    const subs = Object.values(db.notificationSubscriptions ?? {}).filter(
      (s) => s.opted_in && (!zoneId || s.preferred_zone_id === zoneId),
    );

    return {
      period_days: days,
      total_events: events.length,
      unique_devices: devices.size,
      site_favorites: siteFavs,
      site_shares: siteShares,
      notifications_opted_in: subs.length,
      top_businesses: [...bizCounts.entries()]
        .map(([business_key, v]) => ({
          business_key,
          business_name: v.name,
          views_count: v.count,
        }))
        .sort((a, b) => b.views_count - a.views_count)
        .slice(0, 10),
      top_filters: [...filterCounts.values()]
        .map((v) => ({
          filter_key: v.key,
          filter_value: v.value,
          uses_count: v.count,
        }))
        .sort((a, b) => b.uses_count - a.uses_count)
        .slice(0, 12),
      top_searches: [...searchCounts.entries()]
        .map(([query, searches_count]) => ({ query, searches_count }))
        .sort((a, b) => b.searches_count - a.searches_count)
        .slice(0, 10),
    };
  }

  async getSearchKpis(
    zoneId?: string,
    days = 30,
  ): Promise<import('@/domain/types').SearchKpisSummary> {
    const db = this.load();
    const cutoff = Date.now() - Math.max(1, days) * 86_400_000;
    const events = (db.userActivityEvents ?? []).filter((e) => {
      if (e.event_type !== 'search_performed' || !e.search_query?.trim()) return false;
      if (zoneId && e.zone_id !== zoneId) return false;
      const ts = new Date(e.created_at ?? Date.now()).getTime();
      return !Number.isNaN(ts) && ts >= cutoff;
    });

    const devices = new Set<string>();
    const byQuery = new Map<
      string,
      {
        count: number;
        devices: Set<string>;
        resultsSum: number;
        zeroCount: number;
        lastAt: string;
      }
    >();
    const byDay = new Map<string, { searches: number; zeros: number }>();
    let zeroTotal = 0;
    let resultsSum = 0;

    for (const ev of events) {
      devices.add(ev.device_id);
      const q = (ev.search_query ?? '').trim().toLowerCase();
      if (q.length < 2) continue;
      const meta = ev.metadata ?? {};
      const resTotal =
        typeof meta.results_total === 'number'
          ? meta.results_total
          : Number(meta.businesses_found ?? 0) + Number(meta.offers_found ?? 0);
      const isZero = resTotal === 0;
      if (isZero) zeroTotal += 1;
      resultsSum += resTotal;

      const createdAt = ev.created_at ?? new Date().toISOString();
      const entry = byQuery.get(q) ?? {
        count: 0,
        devices: new Set<string>(),
        resultsSum: 0,
        zeroCount: 0,
        lastAt: createdAt,
      };
      entry.count += 1;
      entry.devices.add(ev.device_id);
      entry.resultsSum += resTotal;
      if (isZero) entry.zeroCount += 1;
      if (createdAt > entry.lastAt) entry.lastAt = createdAt;
      byQuery.set(q, entry);

      const day = createdAt.slice(0, 10);
      const dEntry = byDay.get(day) ?? { searches: 0, zeros: 0 };
      dEntry.searches += 1;
      if (isZero) dEntry.zeros += 1;
      byDay.set(day, dEntry);
    }

    const total = events.length;
    const topQueries = [...byQuery.entries()]
      .map(([query, v]) => ({
        query,
        searches_count: v.count,
        unique_devices: v.devices.size,
        avg_results: Math.round((v.resultsSum / Math.max(1, v.count)) * 10) / 10,
        zero_results_count: v.zeroCount,
        last_searched_at: v.lastAt,
      }))
      .sort((a, b) => b.searches_count - a.searches_count)
      .slice(0, 25);

    const zeroResultQueries = topQueries
      .filter((q) => q.zero_results_count > 0)
      .map((q) => ({
        query: q.query,
        searches_count: q.zero_results_count,
        last_searched_at: q.last_searched_at,
      }))
      .sort((a, b) => b.searches_count - a.searches_count)
      .slice(0, 15);

    return {
      period_days: days,
      total_searches: total,
      unique_searchers: devices.size,
      zero_result_searches: zeroTotal,
      zero_result_rate: total > 0 ? Math.round((zeroTotal / total) * 1000) / 10 : 0,
      avg_results_per_search: total > 0 ? Math.round((resultsSum / total) * 10) / 10 : 0,
      top_queries: topQueries,
      zero_result_queries: zeroResultQueries,
      daily_trend: [...byDay.entries()]
        .map(([day, v]) => ({
          day,
          searches_count: v.searches,
          zero_results_count: v.zeros,
        }))
        .sort((a, b) => a.day.localeCompare(b.day))
        .slice(-14),
    };
  }

  async replyBusinessReviewByPin(params: {
    businessId: string;
    phone: string;
    pin: string;
    reviewId: string;
    reply: string;
  }): Promise<BusinessReview> {
    const db = this.load();
    const normalized = normalizeVenezuelanPhone(params.phone);
    const biz = db.businesses.find(
      (b) => b.id === params.businessId && b.whatsapp_phone === normalized && b.merchant_pin === params.pin.trim(),
    );
    if (!biz) throw new Error('Credenciales de comerciante inválidas');
    const reviews = db.reviews ?? [];
    const idx = reviews.findIndex(
      (r) => r.id === params.reviewId && r.business_id === params.businessId,
    );
    if (idx === -1) throw new Error('Reseña no encontrada para este comercio');
    const updated: BusinessReview = {
      ...reviews[idx]!,
      merchant_reply: params.reply.trim().slice(0, 400),
      merchant_replied_at: getCaracasNow().isoCaracas,
    };
    reviews[idx] = updated;
    db.reviews = reviews;
    this.save(db);
    return updated;
  }

  async extendMerchantOfferByPin(params: {
    businessId: string;
    phone: string;
    pin: string;
    offerId: string;
    days?: number;
  }): Promise<Offer> {
    const db = this.load();
    const normalized = normalizeVenezuelanPhone(params.phone);
    const biz = db.businesses.find(
      (b) => b.id === params.businessId && b.whatsapp_phone === normalized && b.merchant_pin === params.pin.trim(),
    );
    if (!biz) throw new Error('Credenciales de comerciante inválidas');
    const idx = db.offers.findIndex(
      (o) => o.id === params.offerId && o.business_id === params.businessId,
    );
    if (idx === -1) throw new Error('Oferta no encontrada para este comercio');
    const current = db.offers[idx]!;
    const days = Math.max(1, Math.min(params.days ?? 7, 30));
    const baseMs = Math.max(Date.parse(current.expires_at) || Date.now(), Date.now());
    const nextIso = new Date(baseMs + days * 24 * 60 * 60 * 1000).toISOString();
    const updated: Offer = {
      ...current,
      expires_at: nextIso,
      is_active: true,
    };
    db.offers[idx] = updated;
    this.save(db);
    return updated;
  }

  async getMerchantTrafficBreakdown(
    businessId: string,
    days = 30,
  ): Promise<import('@/domain/types').MerchantTrafficBreakdown[]> {
    const db = this.load();
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    const counts = new Map<import('@/domain/types').TrafficSource, number>();
    for (const m of db.metrics) {
      if (m.business_id !== businessId || m.event_type !== 'profile_view') continue;
      if (Date.parse(m.created_at) < cutoff) continue;
      const src = m.traffic_source ?? 'direct';
      counts.set(src, (counts.get(src) ?? 0) + 1);
    }
    const { getTrafficSourceLabel } = await import('@/domain/radar');
    return [...counts.entries()]
      .map(([source, count]) => ({
        source,
        label: getTrafficSourceLabel(source),
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }

  async getMerchantRecommendations(
    businessId: string,
  ): Promise<import('@/domain/types').MerchantRecommendation[]> {
    const db = this.load();
    const biz = db.businesses.find((b) => b.id === businessId);
    if (!biz) return [];
    const recs: import('@/domain/types').MerchantRecommendation[] = [];
    const nowMs = Date.now();
    const activeOffers = db.offers.filter(
      (o) => o.business_id === businessId && o.is_active && Date.parse(o.expires_at) > nowMs,
    );
    const expiring = activeOffers.find(
      (o) => Date.parse(o.expires_at) - nowMs <= 24 * 60 * 60 * 1000,
    );
    if (expiring) {
      recs.push({
        id: `rec-expiring-${expiring.id}`,
        kind: 'offer_expiring',
        title: 'Tu oferta está por vencer',
        description: `La promoción "${expiring.title}" vence en menos de 24 horas. Renuévala en 1 clic.`,
        metric_badge: 'Vence < 24h',
        suggested_offer_title: expiring.title,
      });
    } else if (activeOffers.length === 0) {
      recs.push({
        id: 'rec-no-active-offer',
        kind: 'inactivity_nudge',
        title: 'Activa una oferta caliente hoy',
        description:
          'No tienes ofertas activas en este momento. Publica una promoción para aparecer en portada y Radar.',
        metric_badge: '0 ofertas activas',
        suggested_offer_title: `Promo Especial Hoy en ${biz.name}`,
      });
    }

    const searchMap = new Map<string, number>();
    for (const ev of db.userActivityEvents ?? []) {
      if (ev.event_type === 'search_performed' && ev.search_query?.trim()) {
        const q = ev.search_query.trim().toLowerCase();
        searchMap.set(q, (searchMap.get(q) ?? 0) + 1);
      }
    }
    const topSearch = [...searchMap.entries()].sort((a, b) => b[1] - a[1])[0];
    if (topSearch) {
      recs.push({
        id: 'rec-demand-query',
        kind: 'demand_gap',
        title: 'Tendencia de búsqueda en tu zona',
        description: `Vecinos buscaron "${topSearch[0]}" ${topSearch[1]} veces recientemente.`,
        metric_badge: `${topSearch[1]} búsquedas`,
        suggested_offer_title: `Especial ${topSearch[0]}`,
        suggested_tag: topSearch[0],
      });
    }

    return recs;
  }

  async getNearbyBlockOffers(
    lat: number,
    lng: number,
    radiusMeters = 250,
  ): Promise<import('@/domain/types').NearbyRadarResult> {
    const db = this.load();
    const { haversineMeters } = await import('@/domain/geo-scanner');
    const block =
      (db.geoBlocks ?? []).find(
        (b) =>
          b.bounds &&
          lat >= b.bounds.south &&
          lat <= b.bounds.north &&
          lng >= b.bounds.west &&
          lng <= b.bounds.east,
      ) ?? null;

    const nearestAnchor =
      (db.geoAnchors ?? [])
        .map((a) => ({
          name: a.name,
          distance_m: Math.round(haversineMeters(lat, lng, a.latitude, a.longitude)),
        }))
        .filter((a) => a.distance_m <= 500)
        .sort((a, b) => a.distance_m - b.distance_m)[0] ?? null;

    const nowMs = Date.now();
    const offers: import('@/domain/types').NearbyRadarOffer[] = [];
    for (const o of db.offers) {
      if (!o.is_active || o.moderation_status !== 'approved' || Date.parse(o.expires_at) <= nowMs) {
        continue;
      }
      const biz = db.businesses.find((b) => b.id === o.business_id);
      if (!biz || biz.status !== 'active' || biz.latitude == null || biz.longitude == null) {
        continue;
      }
      const dist = Math.round(haversineMeters(lat, lng, biz.latitude, biz.longitude));
      if (dist <= radiusMeters) {
        offers.push({
          offer_id: o.id,
          business_id: biz.id,
          business_name: biz.name,
          business_slug: biz.slug,
          category: biz.category,
          sector_label: biz.sector,
          offer_title: o.title,
          discount_label: o.badge_label,
          valid_until: o.expires_at,
          distance_m: dist,
          block_id: biz.block_id ?? block?.id ?? null,
          block_label: block?.label ?? biz.landmark_reference,
          accepts_cashea: biz.payment_methods.includes('cashea'),
        });
      }
    }

    offers.sort((a, b) => a.distance_m - b.distance_m);

    return {
      block: block ? { id: block.id, code: block.code, label: block.label } : null,
      nearest_anchor: nearestAnchor,
      offers: offers.slice(0, 15),
      checked_at: getCaracasNow().isoCaracas,
    };
  }

  private publicidadesStore: import('@/domain/types').PublicidadAd[] = createSeedPublicidades();

  async listPublicidades(zoneId?: string): Promise<import('@/domain/types').PublicidadAd[]> {
    return zoneId && zoneId !== 'all'
      ? this.publicidadesStore.filter((a) => a.zone_id === zoneId || a.zone_id === 'all')
      : [...this.publicidadesStore];
  }

  async createPublicidad(
    input: import('@/domain/types').CreatePublicidadInput,
  ): Promise<import('@/domain/types').PublicidadAd> {
    const nowIso = new Date().toISOString();
    const durationDays = Math.max(1, input.duration_days ?? 30);
    const startsAt = input.starts_at ?? nowIso;
    const expiresAt =
      input.expires_at ??
      new Date(Date.parse(startsAt) + durationDays * 24 * 60 * 60 * 1000).toISOString();
    const item: import('@/domain/types').PublicidadAd = {
      id: `ad-demo-${Date.now()}`,
      business_id: input.business_id ?? null,
      business_name: input.business_name,
      business_slug: input.business_slug,
      zone_id: input.zone_id ?? 'zone-catia',
      title: input.title,
      subtitle: input.subtitle,
      cta_label: input.cta_label ?? 'Ver comercio',
      badge_label: input.badge_label ?? 'PATROCINADO',
      placement: input.placement ?? 'both',
      col_span: input.col_span ?? 4,
      show_in_hero_banner:
        input.show_in_hero_banner ??
        (input.placement === 'hero' || input.placement === 'both'),
      show_in_extra_2col:
        input.show_in_extra_2col ??
        ((input.col_span ?? 4) === 2 && (input.placement === 'inline' || input.placement === 'both')),
      show_in_verified: input.show_in_verified ?? false,
      is_system_ad: input.is_system_ad ?? false,
      mobile_banner_url: input.mobile_banner_url,
      web_banner_url: input.web_banner_url,
      display_duration_sec: input.display_duration_sec ?? 6,
      starts_at: startsAt,
      expires_at: expiresAt,
      cost_usd: input.cost_usd ?? 0,
      currency: input.currency ?? 'USD',
      billing_status: input.billing_status ?? 'paid',
      priority_weight: input.priority_weight ?? 50,
      target_category: input.target_category ?? null,
      impressions_count: 0,
      clicks_count: 0,
      total_view_seconds: 0,
      is_active: input.is_active ?? true,
      notes: input.notes ?? null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    this.publicidadesStore = [item, ...this.publicidadesStore];
    return item;
  }

  async updatePublicidad(
    id: string,
    patch: import('@/domain/types').UpdatePublicidadInput,
  ): Promise<import('@/domain/types').PublicidadAd> {
    const idx = this.publicidadesStore.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Publicidad no encontrada');
    const updated = {
      ...this.publicidadesStore[idx]!,
      ...patch,
      updated_at: new Date().toISOString(),
    };
    this.publicidadesStore[idx] = updated;
    return updated;
  }

  async deletePublicidad(id: string): Promise<void> {
    this.publicidadesStore = this.publicidadesStore.filter((a) => a.id !== id);
  }

  private publicidadAnalyticsLog: Array<{
    ad_id: string;
    zone_id: string;
    section: string;
    event_type: import('@/domain/types').PublicidadEventType;
    view_seconds: number;
    created_at: string;
  }> = [];

  async recordPublicidadEvent(
    adId: string,
    event: import('@/domain/types').PublicidadEventType,
    meta?: import('@/domain/types').PublicidadEventMeta,
  ): Promise<void> {
    const viewSec = Math.max(0, Math.round(meta?.viewSeconds ?? 0));
    const zoneId = meta?.zoneId?.trim() || 'all';
    const section = meta?.section ?? 'extra_2col';
    this.publicidadAnalyticsLog.push({
      ad_id: adId,
      zone_id: zoneId,
      section,
      event_type: event,
      view_seconds: event === 'view_time' ? viewSec : 0,
      created_at: new Date().toISOString(),
    });
    const idx = this.publicidadesStore.findIndex((a) => a.id === adId);
    if (idx === -1) return;
    const target = this.publicidadesStore[idx]!;
    this.publicidadesStore[idx] = {
      ...target,
      impressions_count:
        event === 'impression' ? target.impressions_count + 1 : target.impressions_count,
      clicks_count: event === 'click' ? target.clicks_count + 1 : target.clicks_count,
      total_view_seconds:
        event === 'view_time'
          ? (target.total_view_seconds ?? 0) + viewSec
          : (target.total_view_seconds ?? 0),
    };
  }

  async getPublicidadAnalyticsSummary(
    days = 30,
  ): Promise<import('@/domain/types').PublicidadAnalyticsSummary> {
    const cutoff = Date.now() - Math.max(1, days) * 24 * 3600 * 1000;
    const zoneMap = new Map<string, import('@/domain/types').PublicidadZoneStat>();
    const adMap = new Map<string, import('@/domain/types').PublicidadAdStat & { _zones: Set<string> }>();

    for (const ad of this.publicidadesStore) {
      adMap.set(ad.id, {
        ad_id: ad.id,
        title: ad.title,
        business_name: ad.business_name,
        impressions_count: ad.impressions_count,
        view_seconds_total: ad.total_view_seconds ?? 0,
        clicks_count: ad.clicks_count,
        zones_seen: [],
        _zones: new Set(),
      });
    }

    for (const ev of this.publicidadAnalyticsLog) {
      if (Date.parse(ev.created_at) < cutoff) continue;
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
      if (adStat) adStat._zones.add(ev.zone_id);
    }

    const by_ad = Array.from(adMap.values())
      .map(({ _zones, ...rest }) => ({ ...rest, zones_seen: Array.from(_zones) }))
      .sort((a, b) => b.impressions_count - a.impressions_count);
    const by_zone = Array.from(zoneMap.values()).sort(
      (a, b) => b.impressions_count - a.impressions_count,
    );

    return {
      total_impressions: this.publicidadesStore.reduce((s, a) => s + a.impressions_count, 0),
      total_view_seconds: this.publicidadesStore.reduce(
        (s, a) => s + (a.total_view_seconds ?? 0),
        0,
      ),
      total_clicks: this.publicidadesStore.reduce((s, a) => s + a.clicks_count, 0),
      by_zone,
      by_ad,
    };
  }

  async seedPublicidades(): Promise<import('@/domain/types').PublicidadAd[]> {
    this.publicidadesStore = createSeedPublicidades();
    return [...this.publicidadesStore];
  }

  private sectionBannersStore: import('@/domain/types').PortalSectionBanner[] = Object.values(
    createDefaultSectionBanners(),
  );

  async listSectionBanners(): Promise<import('@/domain/types').PortalSectionBanner[]> {
    return [...this.sectionBannersStore];
  }

  async upsertSectionBanner(
    banner: import('@/domain/types').PortalSectionBanner,
  ): Promise<import('@/domain/types').PortalSectionBanner> {
    const updated = { ...banner, updated_at: new Date().toISOString() };
    const idx = this.sectionBannersStore.findIndex((b) => b.section_key === updated.section_key);
    if (idx === -1) this.sectionBannersStore.push(updated);
    else this.sectionBannersStore[idx] = updated;
    return updated;
  }

  private contactMessagesStore: import('@/domain/types').ContactMessageRecord[] = [];
  private newsletterSubscribersStore: import('@/domain/types').NewsletterSubscriberRecord[] = [];

  async listContactMessages(): Promise<import('@/domain/types').ContactMessageRecord[]> {
    return [...this.contactMessagesStore];
  }

  async createContactMessage(
    input: import('@/domain/types').CreateContactMessageInput,
  ): Promise<import('@/domain/types').ContactMessageRecord> {
    const nowIso = new Date().toISOString();
    const record: import('@/domain/types').ContactMessageRecord = {
      id: `msg-demo-${Date.now()}`,
      zone_id: input.zone_id ?? 'zone-catia',
      channel: input.channel,
      sender_name: input.sender_name,
      sender_contact: input.sender_contact ?? '',
      message: input.message,
      device_id: input.device_id ?? null,
      status: 'new',
      admin_notes: null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    this.contactMessagesStore = [record, ...this.contactMessagesStore];
    return record;
  }

  async updateContactMessageStatus(
    id: string,
    status: import('@/domain/types').ContactMessageStatus,
    adminNotes?: string,
  ): Promise<import('@/domain/types').ContactMessageRecord> {
    const idx = this.contactMessagesStore.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error('Mensaje no encontrado');
    const updated = {
      ...this.contactMessagesStore[idx]!,
      status,
      admin_notes: adminNotes ?? this.contactMessagesStore[idx]!.admin_notes ?? null,
      updated_at: new Date().toISOString(),
    };
    this.contactMessagesStore[idx] = updated;
    return updated;
  }

  async listNewsletterSubscribers(): Promise<
    import('@/domain/types').NewsletterSubscriberRecord[]
  > {
    return [...this.newsletterSubscribersStore];
  }

  async subscribeNewsletter(
    input: import('@/domain/types').CreateNewsletterSubscriberInput,
  ): Promise<import('@/domain/types').NewsletterSubscriberRecord> {
    const normalized = input.email.trim().toLowerCase();
    const existing = this.newsletterSubscribersStore.find(
      (s) => s.email.toLowerCase() === normalized,
    );
    if (existing) return existing;
    const record: import('@/domain/types').NewsletterSubscriberRecord = {
      id: `sub-demo-${Date.now()}`,
      zone_id: input.zone_id ?? 'zone-catia',
      email: normalized,
      device_id: input.device_id ?? null,
      source: input.source ?? 'home_banner',
      is_active: true,
      created_at: new Date().toISOString(),
    };
    this.newsletterSubscribersStore = [record, ...this.newsletterSubscribersStore];
    return record;
  }

  async deleteNewsletterSubscriber(id: string): Promise<void> {
    this.newsletterSubscribersStore = this.newsletterSubscribersStore.filter((s) => s.id !== id);
  }
}
