import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AiposLeadStatus, MetricEventType, ZoneConfig } from '@/domain/types';
import { DemoLocalRepository } from './demo-repository';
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

let activeRepo: EnCatiaRepository | null = null;

export function getRepository(): EnCatiaRepository {
  if (!activeRepo) {
    const supa = getSupabaseClient();
    activeRepo = supa ? new SupabaseRepository(supa) : new DemoLocalRepository();
  }
  return activeRepo;
}

export const queryKeys = {
  zones: ['zones'] as const,
  activeZone: (host: string, slugOverride?: string | null) =>
    ['zones', 'active', host, slugOverride ?? ''] as const,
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
  aiposLeads: ['aipos-leads'] as const,
};

export function useZones() {
  return useQuery({
    queryKey: queryKeys.zones,
    queryFn: () => getRepository().listZones(),
  });
}

export function useResolvedZone(slugOverride?: string | null) {
  const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  return useQuery({
    queryKey: queryKeys.activeZone(host, slugOverride),
    queryFn: () => getRepository().resolveZoneByHost(host, slugOverride),
  });
}

export function useUpsertZoneMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (zone: ZoneConfig) => getRepository().upsertZone(zone),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.zones });
    },
  });
}

export function useBusinesses(includeAll = false, zoneId?: string) {
  return useQuery({
    queryKey: queryKeys.businesses(includeAll, zoneId),
    queryFn: () => getRepository().listBusinesses(includeAll, zoneId),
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
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['businesses'] });
      void qc.invalidateQueries({ queryKey: queryKeys.rankedOffers });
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
      void qc.invalidateQueries({ queryKey: queryKeys.rankedOffers });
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
    },
  });
}

export function useUpdateOfferMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateOfferAdminInput }) =>
      getRepository().updateOffer(id, input),
    onSuccess: (updated) => {
      void qc.invalidateQueries({ queryKey: queryKeys.rankedOffers });
      void qc.invalidateQueries({ queryKey: queryKeys.allOffers });
      void qc.invalidateQueries({
        queryKey: queryKeys.businessOffers(updated.business_id),
      });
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
    }) => getRepository().recordMetric(params.businessId, params.eventType, params.offerId),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: queryKeys.metrics(vars.businessId) });
    },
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
