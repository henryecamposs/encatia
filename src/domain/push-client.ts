// Fecha y hora: 2026-12-09 17:27:05-04:00 (America/Caracas)
import { getOrCreateDeviceId, setCanonicalDeviceId } from './reputation';
import type {
  DeviceInboxItem,
  LocationPingResponse,
  PushPublicConfig,
  SignPushContractResponse,
} from './push-types';

const PRODUCTION_PUSH_ENGINE_URL = 'https://api.esmasbarato.com/push/v1';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function filterValidUuids(ids?: string[] | null): string[] {
  if (!Array.isArray(ids)) return [];
  return ids.filter((id) => typeof id === 'string' && UUID_REGEX.test(id));
}

export function getPushEngineBaseUrl(): string {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_PUSH_ENGINE_URL as string | undefined)?.trim()
      : undefined;
  return (envUrl || PRODUCTION_PUSH_ENGINE_URL).replace(/\/+$/, '');
}

export function getPushEngineWsUrl(params: {
  role: 'client' | 'admin';
  deviceId?: string;
  token?: string;
}): string {
  const base = getPushEngineBaseUrl();
  const wsBase = base.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
  const qs = new URLSearchParams();
  qs.set('role', params.role);
  if (params.deviceId) qs.set('device_id', params.deviceId);
  if (params.token) qs.set('token', params.token);
  return `${wsBase}/ws?${qs.toString()}`;
}

export async function callPushEngineApi<T = Record<string, unknown>>(
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
    token?: string | null;
  },
): Promise<T> {
  const base = getPushEngineBaseUrl();
  const headers: Record<string, string> = {};
  if (options?.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options?.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  const method = options?.method ?? 'GET';
  const fetchInit: RequestInit = { method, headers };
  if (method !== 'GET' && options?.body !== undefined) {
    fetchInit.body = JSON.stringify(options.body);
  }
  const res = await fetch(`${base}${path.startsWith('/') ? path : `/${path}`}`, fetchInit);
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Error HTTP ${res.status} en Push Engine`);
  }
  return data;
}

export async function fetchPushPublicConfig(): Promise<PushPublicConfig> {
  return callPushEngineApi<PushPublicConfig>('/config');
}

export async function signPushContract(params: {
  deviceId?: string;
  subscription: {
    endpoint: string;
    p256dh: string;
    auth: string;
  };
  preferredZoneId?: string | null;
  preferredSectorSlug?: string | null;
  subscriberRole?: 'visitor' | 'merchant' | 'admin';
  merchantBusinessId?: string | null;
  favorites?: string[];
  deviceMeta?: Record<string, unknown>;
}): Promise<SignPushContractResponse> {
  const deviceId = params.deviceId || getOrCreateDeviceId();
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://esmasbarato.com';

  const validFavorites = filterValidUuids(params.favorites);
  const safeMerchantBusinessId =
    params.merchantBusinessId && UUID_REGEX.test(params.merchantBusinessId)
      ? params.merchantBusinessId
      : null;

  const res = await callPushEngineApi<SignPushContractResponse>('/contracts/sign', {
    method: 'POST',
    body: {
      device_id: deviceId,
      origin,
      channel_type: 'web_push_vapid',
      subscription: params.subscription,
      preferred_zone_id: params.preferredZoneId ?? null,
      preferred_sector_slug: params.preferredSectorSlug ?? null,
      subscriber_role: params.subscriberRole ?? 'visitor',
      merchant_business_id: safeMerchantBusinessId,
      favorites: validFavorites,
      device_meta: params.deviceMeta ?? {},
    },
  });

  if (res.canonical_device_id && res.canonical_device_id !== deviceId) {
    setCanonicalDeviceId(res.canonical_device_id);
  }
  return res;
}

export async function revokePushContract(params?: {
  deviceId?: string;
  endpoint?: string;
}): Promise<void> {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return;
  const resolvedId = params?.deviceId || getOrCreateDeviceId();
  try {
    await callPushEngineApi('/contracts/revoke', {
      method: 'POST',
      body: {
        device_id: resolvedId,
        endpoint: params?.endpoint,
      },
    });
  } catch {
    // best-effort
  }
}

export async function syncDeviceFavoritesToPushEngine(
  businessIds: string[],
  deviceId?: string,
): Promise<void> {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return;
  const resolvedId = deviceId || getOrCreateDeviceId();
  const validIds = filterValidUuids(businessIds);
  try {
    await callPushEngineApi(`/devices/${encodeURIComponent(resolvedId)}/favorites`, {
      method: 'PUT',
      body: { business_ids: validIds },
    });
  } catch {
    // Silencioso si el dispositivo aún no ha firmado contrato Push
  }
}

export async function sendLocationPingToPushEngine(params: {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  radiusMeters?: number;
  source?: string;
  deviceId?: string;
}): Promise<LocationPingResponse> {
  const resolvedId = params.deviceId || getOrCreateDeviceId();
  return callPushEngineApi<LocationPingResponse>('/location/ping', {
    method: 'POST',
    body: {
      device_id: resolvedId,
      latitude: params.latitude,
      longitude: params.longitude,
      accuracy_m: params.accuracyMeters,
      radius_m: params.radiusMeters,
      source: params.source || 'radar_gps',
    },
  });
}

export async function fetchDeviceInbox(deviceId?: string): Promise<{
  ok: boolean;
  unread_count: number;
  items: DeviceInboxItem[];
}> {
  const resolvedId = deviceId || getOrCreateDeviceId();
  return callPushEngineApi(`/devices/${encodeURIComponent(resolvedId)}/inbox`);
}

export function updateAppBadgeCount(unreadCount: number): void {
  if (typeof navigator === 'undefined') return;
  const nav = navigator as Navigator & {
    setAppBadge?: (count?: number) => Promise<void>;
    clearAppBadge?: () => Promise<void>;
  };
  if (unreadCount > 0 && typeof nav.setAppBadge === 'function') {
    void nav.setAppBadge(unreadCount).catch(() => undefined);
  } else if (unreadCount <= 0 && typeof nav.clearAppBadge === 'function') {
    void nav.clearAppBadge().catch(() => undefined);
  }
}

export async function ackNotificationsRead(params: {
  deviceId?: string;
  notificationIds?: string[];
  markAll?: boolean;
  clicked?: boolean;
}): Promise<void> {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return;
  const resolvedId = params.deviceId || getOrCreateDeviceId();
  try {
    await callPushEngineApi('/ack/read', {
      method: 'POST',
      body: {
        device_id: resolvedId,
        notification_ids: params.notificationIds,
        mark_all: Boolean(params.markAll),
        clicked: Boolean(params.clicked),
      },
    });
  } catch {
    // best-effort
  }
}

export async function notifyOfferApprovedToPushEngine(
  offerId: string,
  radiusMeters = 500,
  token?: string | null,
): Promise<void> {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return;
  try {
    await callPushEngineApi('/events/offer-approved', {
      method: 'POST',
      token,
      body: { offer_id: offerId, radius_m: radiusMeters },
    });
  } catch {
    // best-effort
  }
}
