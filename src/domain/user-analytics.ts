// Fecha y hora: 2026-12-03 09:39:00-04:00 (America/Caracas)
import { collectPermittedDeviceMetadata, getOrCreateDeviceId } from './reputation';
import { getCaracasNow } from './time-caracas';
import type {
  DeviceVisitedPlaceInput,
  LocalUserAnalyticsProfile,
  NotificationPermissionState,
  NotificationSubscriptionInput,
  UserActivityEventInput,
  UserActivityEventType,
} from './types';

export interface AnalyticsPersistenceSink {
  recordBatch: (events: UserActivityEventInput[]) => Promise<{ inserted: number }>;
  upsertNotification: (input: NotificationSubscriptionInput) => Promise<void>;
  recordVisitedPlace?: (input: DeviceVisitedPlaceInput) => Promise<void>;
}

let activeAnalyticsSink: AnalyticsPersistenceSink | null = null;

export function registerAnalyticsSink(sink: AnalyticsPersistenceSink | null): void {
  activeAnalyticsSink = sink;
}

export const USER_ANALYTICS_STORAGE_KEY = 'encatia_user_analytics_v1';
export const SESSION_ID_STORAGE_KEY = 'encatia_session_id_v1';
export const SITE_FAVORITED_STORAGE_KEY = 'encatia_site_favorited_v1';
export const NOTIF_OPT_IN_STORAGE_KEY = 'encatia_notifications_opt_in_v1';
export const NOTIF_PROMPT_DISMISSED_SESSION_KEY = 'encatia_notif_prompt_dismissed_session_v1';

const MAX_RECENT_OPERATIONS = 150;
const MAX_VISITED_BUSINESSES = 50;
const MAX_USED_FILTERS = 40;
const MAX_RECENT_SEARCHES = 25;
const FLUSH_DEBOUNCE_MS = 1200;

let memorySessionId: string | null = null;
let pendingEventsQueue: UserActivityEventInput[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredPwaPrompt: BeforeInstallPromptEvent | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    deferredPwaPrompt = e as BeforeInstallPromptEvent;
  });

  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && pendingEventsQueue.length > 0) {
      void flushUserActivityQueue();
    }
  });
}

export function getOrCreateSessionId(): string {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    if (!memorySessionId) {
      memorySessionId = `ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    }
    return memorySessionId;
  }

  try {
    const existing = window.sessionStorage.getItem(SESSION_ID_STORAGE_KEY);
    if (existing && existing.startsWith('ses_')) {
      memorySessionId = existing;
      return existing;
    }
    const created = `ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    window.sessionStorage.setItem(SESSION_ID_STORAGE_KEY, created);
    memorySessionId = created;
    return created;
  } catch {
    if (!memorySessionId) {
      memorySessionId = `ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    }
    return memorySessionId;
  }
}

function buildEmptyProfile(deviceId: string): LocalUserAnalyticsProfile {
  return {
    device_id: deviceId,
    updated_at: getCaracasNow().isoCaracas,
    site_favorited: readSiteFavoritedFlag(),
    notifications_opted_in: readNotificationsOptInFlag(),
    visited_businesses: [],
    used_filters: [],
    recent_searches: [],
    recent_operations: [],
  };
}

export function readSiteFavoritedFlag(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(SITE_FAVORITED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function readNotificationsOptInFlag(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    if (window.localStorage.getItem(NOTIF_OPT_IN_STORAGE_KEY) === 'true') {
      return true;
    }
    if ('Notification' in window && window.Notification?.permission === 'granted') {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function getBrowserNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window) || !window.Notification) {
    return 'unsupported';
  }
  const perm = window.Notification.permission;
  if (perm === 'granted' || perm === 'denied' || perm === 'default') {
    return perm;
  }
  return 'default';
}

export function getLocalUserAnalyticsProfile(): LocalUserAnalyticsProfile {
  const deviceId = getOrCreateDeviceId();
  if (typeof window === 'undefined' || !window.localStorage) {
    return buildEmptyProfile(deviceId);
  }

  try {
    const raw = window.localStorage.getItem(USER_ANALYTICS_STORAGE_KEY);
    if (!raw) return buildEmptyProfile(deviceId);
    const parsed = JSON.parse(raw) as Partial<LocalUserAnalyticsProfile>;
    return {
      device_id: parsed.device_id || deviceId,
      updated_at: parsed.updated_at || getCaracasNow().isoCaracas,
      site_favorited:
        typeof parsed.site_favorited === 'boolean'
          ? parsed.site_favorited
          : readSiteFavoritedFlag(),
      notifications_opted_in:
        typeof parsed.notifications_opted_in === 'boolean'
          ? parsed.notifications_opted_in
          : readNotificationsOptInFlag(),
      visited_businesses: Array.isArray(parsed.visited_businesses)
        ? parsed.visited_businesses
        : [],
      used_filters: Array.isArray(parsed.used_filters) ? parsed.used_filters : [],
      recent_searches: Array.isArray(parsed.recent_searches) ? parsed.recent_searches : [],
      recent_operations: Array.isArray(parsed.recent_operations)
        ? parsed.recent_operations
        : [],
    };
  } catch {
    return buildEmptyProfile(deviceId);
  }
}

function saveLocalUserAnalyticsProfile(profile: LocalUserAnalyticsProfile): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(USER_ANALYTICS_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // quota full o modo privado restringido
  }
}

export interface TrackUserActivityParams {
  eventType: UserActivityEventType;
  userRole?: string;
  stateId?: string | null;
  zoneId?: string | null;
  sectorSlug?: string | null;
  businessId?: string | null;
  offerId?: string | null;
  anchorId?: string | null;
  searchQuery?: string | null;
  filtersSnapshot?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

/**
 * Registra cualquier operación del usuario (locales vistos, filtros usados, búsquedas,
 * compartir, favorito del sitio, notificaciones, etc.) en el perfil local inmediato
 * y en la cola asíncrona hacia PostgreSQL (`user_activity_events`).
 */
export function trackUserActivity(params: TrackUserActivityParams): UserActivityEventInput {
  const deviceId = getOrCreateDeviceId();
  const sessionId = getOrCreateSessionId();
  const nowIso = new Date().toISOString();
  const caracasIso = getCaracasNow().isoCaracas;

  const pathname =
    typeof window !== 'undefined' ? window.location.pathname : '/';

  const event: UserActivityEventInput = {
    device_id: deviceId,
    session_id: sessionId,
    user_role: params.userRole || 'visitor',
    event_type: params.eventType,
    state_id: params.stateId ?? null,
    zone_id: params.zoneId ?? null,
    sector_slug: params.sectorSlug ?? null,
    business_id: params.businessId ?? null,
    offer_id: params.offerId ?? null,
    anchor_id: params.anchorId ?? null,
    search_query: params.searchQuery?.trim() || null,
    filters_snapshot: params.filtersSnapshot ?? {},
    metadata: {
      pathname,
      caracas_time: caracasIso,
      ...params.metadata,
    },
    created_at: nowIso,
  };

  // 1. Actualizar estructura local inmediata para analíticas e historial de usuario
  const profile = getLocalUserAnalyticsProfile();
  profile.updated_at = caracasIso;
  profile.recent_operations = [event, ...profile.recent_operations].slice(
    0,
    MAX_RECENT_OPERATIONS,
  );

  if (params.eventType === 'business_viewed' && params.businessId) {
    const slug = String(params.metadata?.business_slug ?? '');
    const name = String(params.metadata?.business_name ?? 'Comercio');
    const category = String(params.metadata?.category ?? 'comercio-general');
    const sector = String(params.sectorSlug ?? params.metadata?.sector ?? 'all');

    const existingIdx = profile.visited_businesses.findIndex(
      (b) => b.business_id === params.businessId,
    );
    if (existingIdx >= 0) {
      const prev = profile.visited_businesses[existingIdx]!;
      const updatedEntry = {
        ...prev,
        slug: slug || prev.slug,
        name: name || prev.name,
        category: category || prev.category,
        sector: sector || prev.sector,
        zone_id: params.zoneId ?? prev.zone_id,
        views_count: prev.views_count + 1,
        last_viewed_at: caracasIso,
      };
      profile.visited_businesses.splice(existingIdx, 1);
      profile.visited_businesses.unshift(updatedEntry);
    } else {
      profile.visited_businesses.unshift({
        business_id: params.businessId,
        slug,
        name,
        category,
        sector,
        zone_id: params.zoneId ?? undefined,
        views_count: 1,
        last_viewed_at: caracasIso,
      });
    }
    profile.visited_businesses = profile.visited_businesses.slice(0, MAX_VISITED_BUSINESSES);
  }

  if (params.eventType === 'filter_applied') {
    const key = String(params.metadata?.filter_key ?? 'general');
    const value = String(params.metadata?.filter_value ?? 'all');
    if (value && value !== 'all' && value !== 'false') {
      const idx = profile.used_filters.findIndex(
        (f) => f.key === key && f.value === value,
      );
      if (idx >= 0) {
        const prev = profile.used_filters[idx]!;
        profile.used_filters.splice(idx, 1);
        profile.used_filters.unshift({
          key,
          value,
          uses_count: prev.uses_count + 1,
          last_used_at: caracasIso,
        });
      } else {
        profile.used_filters.unshift({
          key,
          value,
          uses_count: 1,
          last_used_at: caracasIso,
        });
      }
      profile.used_filters = profile.used_filters.slice(0, MAX_USED_FILTERS);
    }
  }

  if (params.eventType === 'search_performed' && params.searchQuery?.trim()) {
    const q = params.searchQuery.trim();
    profile.recent_searches = [
      q,
      ...profile.recent_searches.filter((item) => item.toLowerCase() !== q.toLowerCase()),
    ].slice(0, MAX_RECENT_SEARCHES);
  }

  if (params.eventType === 'site_favorited') {
    profile.site_favorited = Boolean(params.metadata?.favorited ?? true);
  }

  if (params.eventType === 'notifications_enabled') {
    profile.notifications_opted_in = true;
  }

  saveLocalUserAnalyticsProfile(profile);

  // 2. Encolar para sincronización asíncrona con base de datos
  pendingEventsQueue.push(event);
  scheduleFlush();

  return event;
}

function scheduleFlush(): void {
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
  }
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushUserActivityQueue();
  }, FLUSH_DEBOUNCE_MS);
}

export async function flushUserActivityQueue(): Promise<number> {
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (pendingEventsQueue.length === 0) return 0;

  const batch = [...pendingEventsQueue];
  pendingEventsQueue = [];

  if (!activeAnalyticsSink) return 0;

  try {
    const res = await activeAnalyticsSink.recordBatch(batch);
    return res.inserted;
  } catch {
    // No bloquear la experiencia de usuario si falla red temporalmente; ya quedó en perfil local
    return 0;
  }
}

export async function promptInstallOrBookmarkSite(): Promise<'installed' | 'bookmarked'> {
  if (deferredPwaPrompt) {
    try {
      await deferredPwaPrompt.prompt();
      const choice = await deferredPwaPrompt.userChoice;
      deferredPwaPrompt = null;
      if (choice.outcome === 'accepted') {
        return 'installed';
      }
    } catch {
      // continuar con guardado local de favorito
    }
  }
  return 'bookmarked';
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function subscribeBrowserWebPush(): Promise<{
  endpoint: string;
  p256dh: string;
  auth: string;
} | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return null;
  }
  const vapidPublicKey =
    typeof import.meta !== 'undefined' && import.meta.env
      ? ((import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)?.trim() ?? '')
      : '';
  if (!vapidPublicKey) return null;

  try {
    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
      });
    }
    const json = subscription.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      return null;
    }
    return {
      endpoint: json.endpoint,
      p256dh: json.keys.p256dh,
      auth: json.keys.auth,
    };
  } catch {
    return null;
  }
}

export async function activateSiteNotifications(params: {
  preferredZoneId?: string | null;
  preferredSectorSlug?: string | null;
  favoriteBusinessIds?: string[];
  subscriberRole?: 'visitor' | 'merchant';
  merchantBusinessId?: string | null;
  zoneName?: string;
}): Promise<{
  optedIn: boolean;
  permission: NotificationPermissionState;
}> {
  const deviceId = getOrCreateDeviceId();
  let permission: NotificationPermissionState = getBrowserNotificationPermission();

  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    typeof window.Notification?.requestPermission === 'function'
  ) {
    try {
      const requested = await window.Notification.requestPermission();
      if (requested === 'granted' || requested === 'denied' || requested === 'default') {
        permission = requested;
      }
    } catch {
      // mantener estado actual
    }
  }

  // Si el navegador no soporta Notification API o el usuario aceptó (o activó alertas in-app cuando es unsupported/default sin bloqueo explícito)
  const optedIn = permission !== 'denied';

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(NOTIF_OPT_IN_STORAGE_KEY, optedIn ? 'true' : 'false');
    } catch {
      // ignore
    }
  }

  const deviceMeta = collectPermittedDeviceMetadata(deviceId) as unknown as Record<string, unknown>;
  const pushKeys = permission === 'granted' ? await subscribeBrowserWebPush() : null;

  if (activeAnalyticsSink) {
    try {
      await activeAnalyticsSink.upsertNotification({
        device_id: deviceId,
        opted_in: optedIn,
        permission_state: permission,
        preferred_zone_id: params.preferredZoneId ?? null,
        preferred_sector_slug: params.preferredSectorSlug ?? null,
        favorite_business_ids: params.favoriteBusinessIds,
        subscriber_role: params.subscriberRole ?? 'visitor',
        merchant_business_id: params.merchantBusinessId ?? null,
        push_endpoint: pushKeys?.endpoint ?? null,
        push_p256dh: pushKeys?.p256dh ?? null,
        push_auth: pushKeys?.auth ?? null,
        device_meta: deviceMeta,
      });
    } catch {
      // persistido en localStorage aunque falle red
    }
  }

  if (optedIn) {
    trackUserActivity({
      eventType: 'notifications_enabled',
      zoneId: params.preferredZoneId ?? null,
      metadata: {
        permission_state: permission,
        zone_name: params.zoneName ?? 'esmasbarato.com',
      },
    });

    if (
      permission === 'granted' &&
      typeof window !== 'undefined' &&
      'Notification' in window
    ) {
      try {
        new window.Notification(`Notificaciones activadas · ${params.zoneName || 'esmasbarato.com'}`, {
          body: 'Te avisaremos cuando salgan ofertas calientes y nuevos comercios verificados en tu zona.',
          icon: '/favicon.svg',
        });
      } catch {
        // Algunos navegadores móviles requieren SW showNotification
      }
    }
  }

  return { optedIn, permission };
}

/**
 * Si el usuario ya concedió permiso previamente (`granted`), refresca silenciosamente
 * su suscripción VAPID y metadatos en PostgreSQL sin pedir permiso ni mostrar popups.
 */
export async function syncExistingPushSubscriptionSilently(params: {
  preferredZoneId?: string | null;
  preferredSectorSlug?: string | null;
  favoriteBusinessIds?: string[];
  subscriberRole?: 'visitor' | 'merchant';
  merchantBusinessId?: string | null;
}): Promise<boolean> {
  if (getBrowserNotificationPermission() !== 'granted') return false;
  const deviceId = getOrCreateDeviceId();
  const pushKeys = await subscribeBrowserWebPush();
  if (!activeAnalyticsSink) return Boolean(pushKeys);

  try {
    await activeAnalyticsSink.upsertNotification({
      device_id: deviceId,
      opted_in: true,
      permission_state: 'granted',
      preferred_zone_id: params.preferredZoneId ?? null,
      preferred_sector_slug: params.preferredSectorSlug ?? null,
      favorite_business_ids: params.favoriteBusinessIds,
      subscriber_role: params.subscriberRole ?? 'visitor',
      merchant_business_id: params.merchantBusinessId ?? null,
      push_endpoint: pushKeys?.endpoint ?? null,
      push_p256dh: pushKeys?.p256dh ?? null,
      push_auth: pushKeys?.auth ?? null,
      device_meta: collectPermittedDeviceMetadata(deviceId) as unknown as Record<string, unknown>,
    });
    return true;
  } catch {
    return false;
  }
}

export function recordDeviceVisitedPlace(
  input: Omit<DeviceVisitedPlaceInput, 'device_id'>,
): void {
  if (!activeAnalyticsSink?.recordVisitedPlace) return;
  const deviceId = getOrCreateDeviceId();
  void activeAnalyticsSink
    .recordVisitedPlace({
      ...input,
      device_id: deviceId,
    })
    .catch(() => {
      // registro best-effort sin bloquear UX
    });
}

export async function callPushOrchestratorApi<T = Record<string, unknown>>(
  path:
    | '/push/preview-audience'
    | '/push/campaign'
    | '/push/test-device'
    | '/push/trigger'
    | '/push/sync-block-visit'
    | '/push/enqueue-offer-visitors'
    | '/push/process-block-queue',
  payload: Record<string, unknown>,
): Promise<T> {
  const base =
    (typeof import.meta !== 'undefined' &&
      import.meta.env &&
      (import.meta.env.VITE_SCANNER_API_URL as string | undefined)?.trim()) ||
    'https://api.esmasbarato.com/scanner/v1';

  const res = await fetch(`${base.replace(/\/$/, '')}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Error HTTP ${res.status} en servicio Push`);
  }
  return data;
}
