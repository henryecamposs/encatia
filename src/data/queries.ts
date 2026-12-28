import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AiposLeadStatus,
  ContactMessageStatus,
  CreateContactMessageInput,
  CreateMessageQueueInput,
  CreateNewsletterSubscriberInput,
  CreateOutboundLogInput,
  CreatePublicidadInput,
  GeoAnchor,
  GeoAnchorFilters,
  GeoBlock,
  GeoSector,
  GeoState,
  GoogleBusinessReview,
  GoogleSyncLogRecord,
  LeadCaptureRecord,
  MessageQueueStatus,
  MessageTemplateKey,
  MetricEventType,
  MigrateRawBusinessOverrides,
  PortalSectionBanner,
  PreloadGeoLibrarySelection,
  PublicidadEventMeta,
  PublicidadEventType,
  RawBusinessFilters,
  RawBusinessStatus,
  RunScanJobInput,
  SyncGoogleBusinessRequest,
  UpdateMessageQueueInput,
  UpdateMessageTemplateInput,
  UpdatePublicidadInput,
  ZoneConfig,
} from '@/domain/types';
import {
  fetchGoogleReviewsPage,
  syncBusinessFromGoogleBusiness,
} from '@/domain/google-link';
import { setDynamicCategoriesRegistry } from '@/domain/constants';
import {
  buildBusinessIndexNowUrls,
  CANONICAL_ROOT_DOMAIN,
  triggerIndexNowPing,
} from '@/domain/seo';
import { loadVenezuelaGeoLibrary } from './venezuela-geo-library';
import type {
  CreateAiposLeadInput,
  CreateBusinessInput,
  CreateOfferInput,
  EnCatiaRepository,
  UpdateBusinessInput,
  UpdateOfferAdminInput,
} from './repository';
import { getSupabaseClient } from './supabase-client';
import { SupabaseRepository } from './supabase-repository';
import {
  registerAnalyticsSink,
  trackUserActivity,
} from '@/domain/user-analytics';
import { notifyOfferApprovedToPushEngine } from '@/domain/push-client';

let activeRepo: EnCatiaRepository | null = null;

registerAnalyticsSink({
  recordBatch: (events) => getRepository().recordUserActivityBatch(events),
  upsertNotification: (input) => getRepository().upsertNotificationSubscription(input),
  recordVisitedPlace: (input) => getRepository().recordDeviceVisitedPlace(input),
});

export function purgeLegacyDemoStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem('encatia_demo_db_v1');
    const rawNotifs = window.localStorage.getItem('encatia_notifications_v1');
    if (rawNotifs && rawNotifs.includes('notif-welcome-')) {
      window.localStorage.removeItem('encatia_notifications_v1');
    }
  } catch {
    // ignore storage restrictions
  }
}

export function notifyServiceWorkerInvalidateCache(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    navigator.serviceWorker.controller?.postMessage({ type: 'INVALIDATE_API_CACHE' });
  } catch {
    // ignore
  }
}

export function getRepository(): EnCatiaRepository {
  if (!activeRepo) {
    if (import.meta.env.MODE === 'test') {
      const testFactory = (
        globalThis as {
          __ENCATIA_TEST_REPO_FACTORY__?: () => EnCatiaRepository;
        }
      ).__ENCATIA_TEST_REPO_FACTORY__;
      if (testFactory) {
        activeRepo = testFactory();
        return activeRepo;
      }
    }

    const supa = getSupabaseClient();
    if (!supa) {
      throw new Error(
        'Falta configurar VITE_ESMASBARATO_API_URL y VITE_ESMASBARATO_ANON_KEY para conectar con la base de datos en producción.',
      );
    }
    purgeLegacyDemoStorage();
    activeRepo = new SupabaseRepository(supa);
  }
  return activeRepo;
}

export const queryKeys = {
  geoStates: ['geo-states'] as const,
  zones: (stateId?: string) => ['zones', stateId ?? 'all'] as const,
  activeZone: (host: string, slugOverride?: string | null) =>
    ['zones', 'active', host, slugOverride ?? ''] as const,
  tenantContext: (host: string, zoneSlug?: string | null, stateSlug?: string | null) =>
    ['tenant', host, zoneSlug ?? '', stateSlug ?? ''] as const,
  geoSectors: (zoneId?: string) => ['geo-sectors', zoneId ?? 'all'] as const,
  geoBlocks: (sectorId?: string, zoneId?: string) =>
    ['geo-blocks', sectorId ?? 'all', zoneId ?? 'all'] as const,
  geoAnchors: (zoneIdOrFilters?: string | GeoAnchorFilters) =>
    ['geo-anchors', zoneIdOrFilters ?? 'all'] as const,
  geoAnchorBySlug: (slug?: string) => ['geo-anchor-slug', slug ?? ''] as const,
  geoLibrary: ['venezuela-geo-library'] as const,
  rawBusinesses: (filters?: RawBusinessFilters) => ['raw-businesses', filters ?? {}] as const,
  verifiedBusinesses: (zoneId?: string) =>
    ['verified-businesses', zoneId ?? 'all'] as const,
  businesses: (includeAll = false, zoneId?: string) =>
    ['businesses', includeAll, zoneId ?? 'all'] as const,
  businessBySlug: (slug: string) => ['business', 'slug', slug] as const,
  businessById: (id: string) => ['business', 'id', id] as const,
  rankedOffers: ['offers', 'ranked'] as const,
  allOffers: ['offers', 'all'] as const,
  businessOffers: (businessId: string) => ['offers', 'business', businessId] as const,
  conversations: (businessId: string) => ['conversations', businessId] as const,
  visitorConversations: (token: string) => ['conversations', 'visitor', token] as const,
  visitorConversation: (businessId: string, token: string) =>
    ['conversations', businessId, token] as const,
  messages: (conversationId: string) => ['messages', conversationId] as const,
  metrics: (businessId: string) => ['metrics', businessId] as const,
  reviews: (businessId?: string) => ['reviews', businessId ?? 'all'] as const,
  capturedLeads: (businessId?: string) => ['captured-leads', businessId ?? 'all'] as const,
  aiposLeads: ['aipos-leads'] as const,
  messageTemplates: ['message-templates'] as const,
  outboundLogs: ['outbound-message-logs'] as const,
  messageQueue: (status: MessageQueueStatus | 'all' = 'all') =>
    ['outbound-message-queue', status] as const,
};

export function useGeoStates() {
  return useQuery({
    queryKey: queryKeys.geoStates,
    queryFn: () => getRepository().listGeoStates(),
  });
}

export function useUpsertGeoStateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (state: GeoState) => getRepository().upsertGeoState(state),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.geoStates });
      void qc.invalidateQueries({ queryKey: ['tenant'] });
    },
  });
}

export function useZones(stateId?: string) {
  return useQuery({
    queryKey: queryKeys.zones(stateId),
    queryFn: () => getRepository().listZones(stateId),
  });
}

export function useResolvedZone(slugOverride?: string | null) {
  const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  return useQuery({
    queryKey: queryKeys.activeZone(host, slugOverride),
    queryFn: () => getRepository().resolveZoneByHost(host, slugOverride),
  });
}

export function useResolvedTenant(
  zoneSlugOverride?: string | null,
  stateSlugOverride?: string | null,
) {
  const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  return useQuery({
    queryKey: queryKeys.tenantContext(host, zoneSlugOverride, stateSlugOverride),
    queryFn: () =>
      getRepository().resolveTenantByHost(host, zoneSlugOverride, stateSlugOverride),
  });
}

export function useUpsertZoneMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (zone: ZoneConfig) => getRepository().upsertZone(zone),
    onSuccess: (savedZone) => {
      void qc.invalidateQueries({ queryKey: ['zones'] });
      void qc.invalidateQueries({ queryKey: ['tenant'] });
      void triggerIndexNowPing([
        `${CANONICAL_ROOT_DOMAIN}/zona/${encodeURIComponent(savedZone.slug)}`,
        `${CANONICAL_ROOT_DOMAIN}/explorar`,
      ]);
    },
  });
}

export function useGeoSectors(zoneId?: string) {
  return useQuery({
    queryKey: queryKeys.geoSectors(zoneId),
    queryFn: () => getRepository().listGeoSectors(zoneId),
  });
}

export function useUpsertGeoSectorMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sector: Omit<GeoSector, 'id'> & { id?: string }) =>
      getRepository().upsertGeoSector(sector),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['geo-sectors'] });
      void qc.invalidateQueries({ queryKey: ['geo-blocks'] });
    },
  });
}

export function useDeleteGeoSectorMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sectorId: string) => getRepository().deleteGeoSector(sectorId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['geo-sectors'] });
      void qc.invalidateQueries({ queryKey: ['geo-blocks'] });
      void qc.invalidateQueries({ queryKey: ['raw-businesses'] });
      void qc.invalidateQueries({ queryKey: ['geo-anchors'] });
    },
  });
}

export function useGeoBlocks(sectorId?: string, zoneId?: string) {
  return useQuery({
    queryKey: queryKeys.geoBlocks(sectorId, zoneId),
    queryFn: () => getRepository().listGeoBlocks(sectorId, zoneId),
  });
}

export function useUpsertGeoBlockMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      block: Omit<GeoBlock, 'id' | 'raw_count'> & { id?: string; raw_count?: number },
    ) => getRepository().upsertGeoBlock(block),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['geo-blocks'] });
    },
  });
}

export function useDeleteGeoBlockMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (blockId: string) => getRepository().deleteGeoBlock(blockId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['geo-blocks'] });
      void qc.invalidateQueries({ queryKey: ['raw-businesses'] });
    },
  });
}

export function useGenerateSectorBlocksMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      sectorId,
      stepMeters = 100,
      excludeCodes = [],
    }: {
      sectorId: string;
      stepMeters?: number;
      excludeCodes?: string[];
    }) => getRepository().generateSectorBlocks(sectorId, stepMeters, excludeCodes),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['geo-blocks'] });
    },
  });
}

export function useGeoAnchors(zoneIdOrFilters?: string | GeoAnchorFilters) {
  return useQuery({
    queryKey: queryKeys.geoAnchors(zoneIdOrFilters),
    queryFn: () => getRepository().listGeoAnchors(zoneIdOrFilters),
  });
}

export function useGeoAnchorBySlug(slug?: string) {
  return useQuery({
    queryKey: queryKeys.geoAnchorBySlug(slug),
    queryFn: () => (slug ? getRepository().getGeoAnchorBySlug(slug) : Promise.resolve(null)),
    enabled: Boolean(slug),
  });
}

export function useVenezuelaGeoLibrary(enabled = true) {
  return useQuery({
    queryKey: queryKeys.geoLibrary,
    queryFn: () => loadVenezuelaGeoLibrary(),
    staleTime: Infinity,
    enabled,
  });
}

export function usePreloadGeoLibraryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (selection: PreloadGeoLibrarySelection) =>
      getRepository().preloadGeoLibrary(selection),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.geoStates });
      void qc.invalidateQueries({ queryKey: ['zones'] });
      void qc.invalidateQueries({ queryKey: ['geo-sectors'] });
      void qc.invalidateQueries({ queryKey: ['geo-blocks'] });
      void qc.invalidateQueries({ queryKey: ['geo-anchors'] });
      void qc.invalidateQueries({ queryKey: ['tenant'] });
    },
  });
}

export function useUpsertGeoAnchorMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (anchor: Omit<GeoAnchor, 'id' | 'created_at'> & { id?: string }) =>
      getRepository().upsertGeoAnchor(anchor),
    onSuccess: (savedAnchor) => {
      void qc.invalidateQueries({ queryKey: ['geo-anchors'] });
      if (savedAnchor.slug) {
        void triggerIndexNowPing([
          `${CANONICAL_ROOT_DOMAIN}/referencia/${encodeURIComponent(savedAnchor.slug)}`,
          `${CANONICAL_ROOT_DOMAIN}/explorar`,
        ]);
      }
    },
  });
}

export function useDeleteGeoAnchorMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (anchorId: string) => getRepository().deleteGeoAnchor(anchorId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['geo-anchors'] });
    },
  });
}

export function useRawBusinesses(filters?: RawBusinessFilters) {
  return useQuery({
    queryKey: queryKeys.rawBusinesses(filters),
    queryFn: () => getRepository().listRawBusinesses(filters),
  });
}

export function useScanJobs(zoneId?: string, sectorId?: string) {
  return useQuery({
    queryKey: ['scan-jobs', zoneId ?? 'all', sectorId ?? 'all'] as const,
    queryFn: () => getRepository().listScanJobs({ zoneId, sectorId }),
  });
}

export function useBusinessCategories() {
  return useQuery({
    queryKey: ['business-categories'] as const,
    queryFn: async () => {
      const list = await getRepository().listBusinessCategories();
      setDynamicCategoriesRegistry(list);
      return list;
    },
  });
}

export function useRunGridScanMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: RunScanJobInput) => getRepository().runGridScanJob(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['raw-businesses'] });
      void qc.invalidateQueries({ queryKey: ['geo-blocks'] });
      void qc.invalidateQueries({ queryKey: ['scan-jobs'] });
      void qc.invalidateQueries({ queryKey: ['business-categories'] });
    },
  });
}

export function useEnrichWithGooglePlacesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (rawId: string) => getRepository().enrichWithGooglePlaces(rawId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['raw-businesses'] });
    },
  });
}

export function useMigrateRawBusinessMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      rawId,
      overrides,
    }: {
      rawId: string;
      overrides?: MigrateRawBusinessOverrides;
    }) => getRepository().migrateRawBusiness(rawId, overrides),
    onSuccess: (migrated) => {
      void qc.invalidateQueries({ queryKey: ['raw-businesses'] });
      void qc.invalidateQueries({ queryKey: ['businesses'] });
      void qc.invalidateQueries({ queryKey: ['business-categories'] });
      void qc.invalidateQueries({ queryKey: queryKeys.rankedOffers });
      if (migrated.business.status === 'active') {
        void triggerIndexNowPing(buildBusinessIndexNowUrls(migrated.business));
      }
    },
  });
}

export function useUpdateRawBusinessStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ rawId, status }: { rawId: string; status: RawBusinessStatus }) =>
      getRepository().updateRawBusinessStatus(rawId, status),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['raw-businesses'] });
    },
  });
}

export function useClearRawProspectsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: { zoneId?: string; sectorId?: string }) =>
      getRepository().clearRawProspects(params),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['raw-businesses'] });
      void qc.invalidateQueries({ queryKey: ['scan-jobs'] });
    },
  });
}

export function useUpdateRawBusinessMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      rawId,
      input,
    }: {
      rawId: string;
      input: import('@/domain/types').UpdateRawBusinessInput;
    }) => getRepository().updateRawBusiness(rawId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['raw-businesses'] });
    },
  });
}

export function useVerifiedBusinesses(zoneId?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.verifiedBusinesses(zoneId),
    queryFn: async () => {
      const repo = getRepository();
      if (repo.listVerifiedBusinesses) {
        return repo.listVerifiedBusinesses(zoneId);
      }
      const all = await repo.listBusinesses(false, zoneId);
      return all.filter((b) => b.is_verified);
    },
    enabled,
  });
}

export function useBusinesses(includeAll = false, zoneId?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.businesses(includeAll, zoneId),
    queryFn: () => getRepository().listBusinesses(includeAll, zoneId),
    enabled,
  });
}

export function useBusinessBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: queryKeys.businessBySlug(slug ?? ''),
    queryFn: () => (slug ? getRepository().getBusinessBySlug(slug) : null),
    enabled: Boolean(slug),
  });
}

export function useBusinessById(id: string | undefined | null) {
  return useQuery({
    queryKey: queryKeys.businessById(id ?? ''),
    queryFn: () => (id ? getRepository().getBusinessById(id) : null),
    enabled: Boolean(id),
  });
}

export function useRankedOffers() {
  return useQuery({
    queryKey: queryKeys.rankedOffers,
    queryFn: () => getRepository().listRankedOffers(),
  });
}

export function useAllOffers() {
  return useQuery({
    queryKey: queryKeys.allOffers,
    queryFn: () => getRepository().listAllOffers(),
  });
}

export function useBusinessOffers(businessId: string | undefined | null) {
  return useQuery({
    queryKey: queryKeys.businessOffers(businessId ?? ''),
    queryFn: () => (businessId ? getRepository().listOffersByBusiness(businessId) : []),
    enabled: Boolean(businessId),
  });
}

export function useBusinessMetrics(businessId: string | undefined | null) {
  return useQuery({
    queryKey: queryKeys.metrics(businessId ?? ''),
    queryFn: () =>
      businessId ? getRepository().getBusinessMetrics(businessId, 30) : null,
    enabled: Boolean(businessId),
  });
}

export function useConversations(businessId: string | undefined | null) {
  return useQuery({
    queryKey: queryKeys.conversations(businessId ?? ''),
    queryFn: () => (businessId ? getRepository().listConversations(businessId) : []),
    enabled: Boolean(businessId),
    refetchInterval: 8000,
  });
}

export function useVisitorConversation(
  businessId: string | undefined | null,
  visitorToken: string,
) {
  return useQuery({
    queryKey: queryKeys.visitorConversation(businessId ?? '', visitorToken),
    queryFn: () =>
      businessId
        ? getRepository().getVisitorConversation(businessId, visitorToken)
        : null,
    enabled: Boolean(businessId && visitorToken),
  });
}

export function useVisitorConversations(visitorToken: string) {
  return useQuery({
    queryKey: queryKeys.visitorConversations(visitorToken),
    queryFn: () =>
      visitorToken ? getRepository().listVisitorConversations(visitorToken) : [],
    enabled: Boolean(visitorToken),
    refetchInterval: 8000,
  });
}

export function useMessages(conversationId: string | undefined | null) {
  return useQuery({
    queryKey: queryKeys.messages(conversationId ?? ''),
    queryFn: () => (conversationId ? getRepository().listMessages(conversationId) : []),
    enabled: Boolean(conversationId),
    refetchInterval: 4000,
  });
}

export function useAiposLeads() {
  return useQuery({
    queryKey: queryKeys.aiposLeads,
    queryFn: () => getRepository().listAiposLeads(),
  });
}

export function useCreateBusinessMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBusinessInput) => getRepository().createBusiness(input),
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: ['businesses'] });
      void qc.invalidateQueries({ queryKey: queryKeys.rankedOffers });
      if (created.status === 'active') {
        void triggerIndexNowPing(buildBusinessIndexNowUrls(created));
      }
    },
  });
}

export function useUpdateBusinessMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateBusinessInput }) =>
      getRepository().updateBusiness(id, input),
    onSuccess: (updated) => {
      void qc.invalidateQueries({ queryKey: ['businesses'] });
      void qc.invalidateQueries({ queryKey: queryKeys.businessById(updated.id) });
      void qc.invalidateQueries({ queryKey: queryKeys.businessBySlug(updated.slug) });
      void qc.invalidateQueries({ queryKey: queryKeys.businessOffers(updated.id) });
      void qc.invalidateQueries({ queryKey: queryKeys.rankedOffers });
      notifyServiceWorkerInvalidateCache();
      if (updated.status === 'active') {
        void triggerIndexNowPing(buildBusinessIndexNowUrls(updated));
      }
    },
  });
}

export function useRotatePinMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (businessId: string) => getRepository().rotateMerchantPin(businessId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['businesses'] });
    },
  });
}

export function useCreateOfferMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOfferInput) => getRepository().createOffer(input),
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: queryKeys.rankedOffers });
      void qc.invalidateQueries({ queryKey: queryKeys.allOffers });
      void qc.invalidateQueries({
        queryKey: queryKeys.businessOffers(created.business_id),
      });
      notifyServiceWorkerInvalidateCache();
    },
  });
}

export function useUpdateOfferMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateOfferAdminInput }) =>
      getRepository().updateOffer(id, input),
    onSuccess: (updated, vars) => {
      void qc.invalidateQueries({ queryKey: queryKeys.rankedOffers });
      void qc.invalidateQueries({ queryKey: queryKeys.allOffers });
      void qc.invalidateQueries({
        queryKey: queryKeys.businessOffers(updated.business_id),
      });
      notifyServiceWorkerInvalidateCache();
      // Al aprobar una oferta, notificar al Push Engine (Favoritos P10 + Cuadra P5 + Suscriptores Zona P3)
      if (vars.input.moderation_status === 'approved' && updated.is_active) {
        void (async () => {
          const supa = getSupabaseClient();
          const { data } = supa ? await supa.auth.getSession() : { data: { session: null } };
          await notifyOfferApprovedToPushEngine(
            updated.id,
            500,
            data.session?.access_token ?? null,
          );
        })();
      }
    },
  });
}

export function useSendVisitorMessageMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      businessId: string;
      offerId?: string | null;
      visitorToken: string;
      visitorName: string;
      visitorPhone?: string;
      body: string;
    }) => getRepository().sendVisitorMessage(params),
    onSuccess: (result, vars) => {
      void qc.invalidateQueries({ queryKey: queryKeys.conversations(vars.businessId) });
      void qc.invalidateQueries({
        queryKey: queryKeys.visitorConversation(vars.businessId, vars.visitorToken),
      });
      void qc.invalidateQueries({
        queryKey: queryKeys.visitorConversations(vars.visitorToken),
      });
      void qc.invalidateQueries({ queryKey: queryKeys.messages(result.conversation.id) });
      void qc.invalidateQueries({ queryKey: queryKeys.metrics(vars.businessId) });
    },
  });
}

export function useSendMerchantReplyMutation(businessId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: { conversationId: string; body: string }) =>
      getRepository().sendMerchantReply(params),
    onSuccess: (_msg, vars) => {
      void qc.invalidateQueries({ queryKey: queryKeys.messages(vars.conversationId) });
      void qc.invalidateQueries({ queryKey: queryKeys.conversations(businessId) });
    },
  });
}

export function useRecordMetricMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      businessId: string;
      eventType: MetricEventType;
      offerId?: string | null;
      deviceId?: string;
      trafficSource?: import('@/domain/types').TrafficSource;
    }) =>
      getRepository().recordMetric(
        params.businessId,
        params.eventType,
        params.offerId,
        params.deviceId,
        params.trafficSource,
      ),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: queryKeys.metrics(vars.businessId) });
      const mappedEventMap: Partial<
        Record<MetricEventType, import('@/domain/types').UserActivityEventType>
      > = {
        offer_view: 'offer_viewed',
        whatsapp_click: 'whatsapp_clicked',
        chat_started: 'chat_started',
        coupon_reveal: 'coupon_revealed',
        review_submitted: 'review_submitted',
        business_like: 'business_liked',
      };
      const mapped = mappedEventMap[vars.eventType];
      if (mapped) {
        trackUserActivity({
          eventType: mapped,
          businessId: vars.businessId,
          offerId: vars.offerId ?? null,
        });
      }
    },
  });
}

export function useBusinessReviews(businessId?: string) {
  return useQuery({
    queryKey: queryKeys.reviews(businessId),
    queryFn: () => getRepository().listBusinessReviews(businessId),
  });
}

export function useAddBusinessReviewMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      businessId: string;
      deviceId: string;
      authorName: string;
      authorPhone?: string;
      rating: 1 | 2 | 3 | 4 | 5;
      comment: string;
    }) => getRepository().addBusinessReview(input),
    onSuccess: (_rev, vars) => {
      void qc.invalidateQueries({ queryKey: ['reviews'] });
      void qc.invalidateQueries({ queryKey: queryKeys.metrics(vars.businessId) });
      void qc.invalidateQueries({ queryKey: ['businesses'] });
    },
  });
}

export function useToggleBusinessLikeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ businessId, deviceId }: { businessId: string; deviceId: string }) =>
      getRepository().toggleBusinessLike(businessId, deviceId),
    onSuccess: (_res, vars) => {
      void qc.invalidateQueries({ queryKey: ['businesses'] });
      void qc.invalidateQueries({ queryKey: ['business'] });
      void qc.invalidateQueries({ queryKey: queryKeys.rankedOffers });
      void qc.invalidateQueries({ queryKey: queryKeys.metrics(vars.businessId) });
    },
  });
}

export function useCaptureLeadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<LeadCaptureRecord, 'id' | 'created_at'>) =>
      getRepository().captureLead(input),
    onSuccess: (_rec, vars) => {
      void qc.invalidateQueries({ queryKey: ['captured-leads'] });
      void qc.invalidateQueries({ queryKey: queryKeys.metrics(vars.business_id) });
    },
  });
}

export function useCapturedLeads(businessId?: string) {
  return useQuery({
    queryKey: queryKeys.capturedLeads(businessId),
    queryFn: () => getRepository().listCapturedLeads(businessId),
  });
}

export function useCreateAiposLeadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAiposLeadInput) => getRepository().createAiposLead(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.aiposLeads });
    },
  });
}

export function useUpdateAiposLeadStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      notes,
    }: {
      id: string;
      status: AiposLeadStatus;
      notes?: string;
    }) => getRepository().updateAiposLeadStatus(id, status, notes),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.aiposLeads });
      void qc.invalidateQueries({ queryKey: ['businesses'] });
    },
  });
}

export function useMessageTemplates() {
  return useQuery({
    queryKey: queryKeys.messageTemplates,
    queryFn: () => getRepository().listMessageTemplates(),
    staleTime: 1000 * 60,
  });
}

export function useUpdateMessageTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      key,
      input,
    }: {
      key: MessageTemplateKey;
      input: UpdateMessageTemplateInput;
    }) => getRepository().updateMessageTemplate(key, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.messageTemplates });
    },
  });
}

export function useResetMessageTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (key: MessageTemplateKey) => getRepository().resetMessageTemplateToDefault(key),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.messageTemplates });
    },
  });
}

export function useOutboundMessageLogs(enabled = true) {
  return useQuery({
    queryKey: queryKeys.outboundLogs,
    queryFn: () => getRepository().listOutboundMessageLogs(),
    enabled,
  });
}

export function useLogOutboundMessageMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOutboundLogInput) => getRepository().logOutboundMessage(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.outboundLogs });
    },
  });
}

export function useMessageQueue(status: MessageQueueStatus | 'all' = 'all', enabled = true) {
  return useQuery({
    queryKey: queryKeys.messageQueue(status),
    queryFn: () => getRepository().listMessageQueue(status),
    enabled,
  });
}

export function useEnqueueOutboundMessageMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateMessageQueueInput) => getRepository().enqueueOutboundMessage(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['outbound-message-queue'] });
    },
  });
}

export function useUpdateMessageQueueMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateMessageQueueInput }) =>
      getRepository().updateMessageQueueItem(id, patch),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['outbound-message-queue'] });
    },
  });
}

export function useDeleteMessageQueueMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => getRepository().deleteMessageQueueItem(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['outbound-message-queue'] });
    },
  });
}

export function useAcceptBusinessTermsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      businessId: string;
      termsVersion: string;
      termsSnapshot: string[];
      termsUrl: string;
      deviceId?: string;
      userAgent?: string;
    }) => getRepository().acceptBusinessTerms(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['business'] });
      void qc.invalidateQueries({ queryKey: ['businesses'] });
    },
  });
}

export function useUserAnalyticsSummary(zoneId?: string, days = 30) {
  return useQuery({
    queryKey: ['user-analytics-summary', zoneId ?? 'all', days] as const,
    queryFn: () => getRepository().getUserAnalyticsSummary(zoneId, days),
  });
}

export function useSearchKpis(zoneId?: string, days = 30) {
  return useQuery({
    queryKey: ['search-kpis', zoneId ?? 'all', days] as const,
    queryFn: () => getRepository().getSearchKpis(zoneId, days),
  });
}

export function useMerchantTrafficBreakdown(businessId?: string, days = 30) {
  return useQuery({
    queryKey: ['merchant-traffic-breakdown', businessId ?? 'none', days] as const,
    queryFn: () => getRepository().getMerchantTrafficBreakdown(businessId!, days),
    enabled: Boolean(businessId),
  });
}

export function useMerchantRecommendations(businessId?: string) {
  return useQuery({
    queryKey: ['merchant-recommendations', businessId ?? 'none'] as const,
    queryFn: () => getRepository().getMerchantRecommendations(businessId!),
    enabled: Boolean(businessId),
  });
}

export function useReplyBusinessReviewMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      businessId: string;
      phone: string;
      pin: string;
      reviewId: string;
      reply: string;
    }) => getRepository().replyBusinessReviewByPin(params),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: queryKeys.reviews(vars.businessId) });
      void qc.invalidateQueries({ queryKey: queryKeys.reviews(undefined) });
    },
  });
}

export function useExtendMerchantOfferMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      businessId: string;
      phone: string;
      pin: string;
      offerId: string;
      days?: number;
    }) => getRepository().extendMerchantOfferByPin(params),
    onSuccess: (updated) => {
      void qc.invalidateQueries({ queryKey: queryKeys.businessOffers(updated.business_id) });
      void qc.invalidateQueries({ queryKey: queryKeys.rankedOffers });
      void qc.invalidateQueries({ queryKey: queryKeys.allOffers });
      void qc.invalidateQueries({
        queryKey: ['merchant-recommendations', updated.business_id],
      });
    },
  });
}

export function useNearbyBlockOffersMutation() {
  return useMutation({
    mutationFn: (params: { lat: number; lng: number; radiusMeters?: number }) =>
      getRepository().getNearbyBlockOffers(params.lat, params.lng, params.radiusMeters),
  });
}

export function usePushMonitoringSummary(days = 30) {
  return useQuery({
    queryKey: ['push-monitoring-summary', days] as const,
    queryFn: () => getRepository().getPushMonitoringSummary(days),
  });
}

export function usePublicidades(zoneId?: string) {
  return useQuery({
    queryKey: ['publicidades', zoneId ?? 'all'] as const,
    queryFn: () => getRepository().listPublicidades(zoneId),
    staleTime: 60_000,
  });
}

export function useCreatePublicidadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePublicidadInput) => getRepository().createPublicidad(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['publicidades'] });
    },
  });
}

export function useUpdatePublicidadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: { id: string; patch: UpdatePublicidadInput }) =>
      getRepository().updatePublicidad(params.id, params.patch),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['publicidades'] });
    },
  });
}

export function useDeletePublicidadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => getRepository().deletePublicidad(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['publicidades'] });
    },
  });
}

export function useSeedPublicidadesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => getRepository().seedPublicidades(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['publicidades'] });
    },
  });
}

export function useRecordPublicidadEventMutation() {
  return useMutation({
    mutationFn: (params: {
      adId: string;
      event: PublicidadEventType;
      meta?: PublicidadEventMeta;
    }) => getRepository().recordPublicidadEvent(params.adId, params.event, params.meta),
  });
}

export function usePublicidadAnalyticsSummary(days = 30) {
  return useQuery({
    queryKey: ['publicidades-analytics', days] as const,
    queryFn: () => getRepository().getPublicidadAnalyticsSummary(days),
    staleTime: 30_000,
  });
}

export function useSectionBanners() {
  return useQuery({
    queryKey: ['portal-section-banners'] as const,
    queryFn: () => getRepository().listSectionBanners(),
    staleTime: 60_000,
  });
}

export function useUpsertSectionBannerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (banner: PortalSectionBanner) => getRepository().upsertSectionBanner(banner),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['portal-section-banners'] });
    },
  });
}

export function useContactMessages() {
  return useQuery({
    queryKey: ['contact-messages'] as const,
    queryFn: () => getRepository().listContactMessages(),
  });
}

export function useCreateContactMessageMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateContactMessageInput) => getRepository().createContactMessage(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['contact-messages'] });
    },
  });
}

export function useUpdateContactMessageStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      id: string;
      status: ContactMessageStatus;
      adminNotes?: string;
    }) => getRepository().updateContactMessageStatus(params.id, params.status, params.adminNotes),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['contact-messages'] });
    },
  });
}

export function useNewsletterSubscribers() {
  return useQuery({
    queryKey: ['newsletter-subscribers'] as const,
    queryFn: () => getRepository().listNewsletterSubscribers(),
  });
}

export function useSubscribeNewsletterMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateNewsletterSubscriberInput) =>
      getRepository().subscribeNewsletter(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['newsletter-subscribers'] });
    },
  });
}

export function useDeleteNewsletterSubscriberMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => getRepository().deleteNewsletterSubscriber(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['newsletter-subscribers'] });
    },
  });
}

export function useInfiniteGoogleReviews(
  businessId?: string,
  initialReviews: GoogleBusinessReview[] = [],
  pageSize = 10,
) {
  return useInfiniteQuery({
    queryKey: ['google-reviews-infinite', businessId ?? '', pageSize] as const,
    enabled: Boolean(businessId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      if (!businessId) {
        return {
          items: [],
          total: 0,
          baseline_reviews_count: 0,
          offset: 0,
          limit: pageSize,
          next_offset: null,
        };
      }
      try {
        return await fetchGoogleReviewsPage(businessId, Number(pageParam || 0), pageSize);
      } catch {
        const offset = Number(pageParam || 0);
        const items = initialReviews.slice(offset, offset + pageSize);
        const nextOffset = offset + items.length;
        return {
          items,
          total: initialReviews.length,
          baseline_reviews_count: initialReviews.length,
          offset,
          limit: pageSize,
          next_offset: nextOffset < initialReviews.length ? nextOffset : null,
        };
      }
    },
    getNextPageParam: (lastPage) => lastPage.next_offset ?? undefined,
  });
}

export function useGoogleSyncLogs(filters?: { zoneId?: string; sectorId?: string; limit?: number }) {
  return useQuery({
    queryKey: ['google-sync-logs', filters ?? {}] as const,
    queryFn: async (): Promise<GoogleSyncLogRecord[]> => {
      const supa = getSupabaseClient();
      if (!supa) return [];
      let q = supa
        .from('google_sync_logs')
        .select('*')
        .order('synced_at', { ascending: false })
        .limit(filters?.limit ?? 150);
      if (filters?.zoneId && filters.zoneId !== 'all') q = q.eq('zone_id', filters.zoneId);
      if (filters?.sectorId && filters.sectorId !== 'all') q = q.eq('sector_id', filters.sectorId);
      const { data, error } = await q;
      if (error) return [];
      return (data ?? []) as GoogleSyncLogRecord[];
    },
  });
}

export function useSyncGoogleBusinessMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      businessId: string;
      slug?: string;
      payload?: SyncGoogleBusinessRequest;
    }) => syncBusinessFromGoogleBusiness(params.businessId, params.payload ?? {}),
    onSuccess: (res, vars) => {
      notifyServiceWorkerInvalidateCache();
      if (vars.slug) {
        qc.setQueryData(queryKeys.businessBySlug(vars.slug), res.business);
      }
      qc.setQueryData(queryKeys.businessById(vars.businessId), res.business);
      void qc.invalidateQueries({ queryKey: ['businesses'] });
      void qc.invalidateQueries({ queryKey: ['business', 'slug'] });
      void qc.invalidateQueries({ queryKey: ['business', 'id', vars.businessId] });
      void qc.invalidateQueries({ queryKey: ['google-reviews-infinite', vars.businessId] });
      void qc.invalidateQueries({ queryKey: ['google-sync-logs'] });
    },
  });
}
