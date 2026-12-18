// Fecha y hora: 2026-12-09 17:42:00-04:00 (America/Caracas)
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEVICE_ID_COOKIE_NAME,
  DEVICE_ID_STORAGE_KEY,
  getCanonicalDeviceIdSync,
  persistCanonicalDeviceId,
  readDeviceIdCookie,
} from '@/domain/device-identity';
import {
  activateSiteNotifications,
  resetCachedServerVapidKey,
  subscribeBrowserWebPush,
} from '@/domain/user-analytics';
import { NOTIFICATION_ARCHIVE_AFTER_MS, partitionNotificationsByArchiveAge, useAppStore } from '@/store/useAppStore';

describe('Identidad canónica de dispositivo y buzón Push', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.cookie = `${DEVICE_ID_COOKIE_NAME}=; Path=/; Max-Age=0`;
    useAppStore.setState({ notifications: [] });
    resetCachedServerVapidKey();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('prioriza la cookie canónica sobre un localStorage ausente o diferente', () => {
    const canonical = 'dev_11111111-2222-3333-4444-555555555555';
    persistCanonicalDeviceId(canonical);
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, 'dev_stale-alias-9999');

    const resolved = getCanonicalDeviceIdSync();
    expect(resolved).toBe(canonical);
    expect(readDeviceIdCookie()).toBe(canonical);
    expect(window.localStorage.getItem(DEVICE_ID_STORAGE_KEY)).toBe(canonical);
  });

  it('deduplica notificaciones por serverNotificationId y preserva estado no vista al abrir la app', () => {
    const store = useAppStore.getState();
    store.syncServerInboxNotifications([
      {
        id: 'notif-uuid-1',
        queue_id: 'q-1',
        canonical_device_id: 'dev_11111111-2222-3333-4444-555555555555',
        business_id: 'biz-1',
        offer_id: 'off-1',
        zone_id: 'catia',
        sector_slug: 'calle-maury',
        block_label: 'Calle Maury',
        source: 'favorite_business',
        title: '❤️ Favorito en oferta',
        body: '20% en Pollo Asado',
        target_url: '/comercio/el-campanario',
        delivery_status: 'received',
        is_read: false,
        received_at: '2026-12-09T17:00:00Z',
        read_at: null,
        clicked_at: null,
        created_at: '2026-12-09T17:00:00Z',
      },
    ]);

    // Intentar inyectar la misma notificación por WebSocket no debe duplicarla
    store.addNotification({
      serverNotificationId: 'notif-uuid-1',
      title: '❤️ Favorito en oferta',
      body: '20% en Pollo Asado',
      linkTo: '/comercio/el-campanario',
    });

    const afterDedup = useAppStore.getState().notifications;
    expect(afterDedup).toHaveLength(1);
    expect(afterDedup[0]?.read).toBe(false);

    store.markNotificationRead(afterDedup[0]!.id);
    expect(useAppStore.getState().notifications[0]?.read).toBe(true);
  });

  it('mantiene intervalo GPS programable en 3 minutos por defecto y acotado a [1..60]', () => {
    expect(useAppStore.getState().gpsIntervalMinutes).toBe(3);

    useAppStore.getState().setGpsIntervalMinutes(5, true);
    expect(useAppStore.getState().gpsIntervalMinutes).toBe(5);
    expect(window.localStorage.getItem('encatia_gps_interval_min_v1')).toBe('5');

    useAppStore.getState().setGpsIntervalMinutes(0);
    expect(useAppStore.getState().gpsIntervalMinutes).toBe(1);

    useAppStore.getState().setGpsIntervalMinutes(120);
    expect(useAppStore.getState().gpsIntervalMinutes).toBe(60);
  });

  it('reporta fallo explícito sin falso positivo cuando el permiso de notificaciones es denegado', async () => {
    const requestPermission = vi.fn().mockResolvedValue('denied');
    vi.stubGlobal(
      'Notification',
      Object.assign(vi.fn(), { permission: 'default', requestPermission }),
    );

    const res = await activateSiteNotifications({ preferredZoneId: 'catia', zoneName: 'enCatia' });
    expect(res.optedIn).toBe(false);
    expect(res.pushContractActive).toBe(false);
    expect(res.failureReason).toBe('permission_denied');
    expect(res.failureMessage).toContain('Bloqueaste');
  });

  it('re-suscribe automáticamente si la suscripción previa tenía otra applicationServerKey VAPID', async () => {
    const staleUnsubscribe = vi.fn().mockResolvedValue(true);
    const staleSub = {
      options: { applicationServerKey: new Uint8Array([1, 2, 3, 4]).buffer },
      unsubscribe: staleUnsubscribe,
      toJSON: () => ({ endpoint: 'https://stale.example/sub', keys: { p256dh: 'old', auth: 'old' } }),
    };
    const freshSub = {
      options: { applicationServerKey: null },
      toJSON: () => ({
        endpoint: 'https://fcm.googleapis.com/fcm/send/fresh-token-123',
        keys: { p256dh: 'fresh_p256dh_key', auth: 'fresh_auth_key' },
      }),
    };
    const subscribe = vi.fn().mockResolvedValue(freshSub);
    const fakeReg = {
      active: {},
      pushManager: {
        getSubscription: vi.fn().mockResolvedValue(staleSub),
        subscribe,
      },
    };

    Object.defineProperty(window, 'PushManager', { value: function PushManager() {}, configurable: true });
    Object.defineProperty(navigator, 'serviceWorker', {
      value: {
        getRegistration: vi.fn().mockResolvedValue(fakeReg),
        ready: Promise.resolve(fakeReg),
      },
      configurable: true,
    });

    const subRes = await subscribeBrowserWebPush();
    expect(staleUnsubscribe).toHaveBeenCalledTimes(1);
    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(subRes.subscription?.endpoint).toBe('https://fcm.googleapis.com/fcm/send/fresh-token-123');
    expect(subRes.subscription?.p256dh).toBe('fresh_p256dh_key');
  });

  it('archiva automáticamente notificaciones con más de 7 días vistas manteniendo activas las recientes y no leídas', () => {
    const nowMs = Date.parse('2026-12-17T20:00:00-04:00');
    const eightDaysAgoIso = new Date(nowMs - NOTIFICATION_ARCHIVE_AFTER_MS - 86_400_000).toISOString();
    const twoDaysAgoIso = new Date(nowMs - 2 * 86_400_000).toISOString();

    const items = [
      { id: 'unread-old', read: false, readAt: null, createdAt: eightDaysAgoIso },
      { id: 'read-recent', read: true, readAt: twoDaysAgoIso, createdAt: eightDaysAgoIso },
      { id: 'read-old-explicit', read: true, readAt: eightDaysAgoIso, createdAt: eightDaysAgoIso },
      { id: 'read-old-fallback', read: true, readAt: null, createdAt: eightDaysAgoIso },
    ];

    const { active, archived } = partitionNotificationsByArchiveAge(items, nowMs);
    expect(active.map((i) => i.id)).toEqual(['unread-old', 'read-recent']);
    expect(archived.map((i) => i.id)).toEqual(['read-old-explicit', 'read-old-fallback']);
  });
});
