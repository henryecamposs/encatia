// Fecha y hora: 2026-12-09 17:32:00-04:00 (America/Caracas)
import { useEffect, useRef, useState } from 'react';
import { hydrateCanonicalDeviceId } from '@/domain/device-identity';
import {
  fetchDeviceInbox,
  fetchPushPublicConfig,
  getPushEngineWsUrl,
} from '@/domain/push-client';
import { useAppStore } from '@/store/useAppStore';

export interface LivePushToast {
  id: string;
  serverNotificationId?: string;
  title: string;
  body: string;
  targetUrl: string;
}

export function usePushRealtime() {
  const [liveToast, setLiveToast] = useState<LivePushToast | null>(null);
  const [wsConnected, setWsConnected] = useState(false);

  const deviceId = useAppStore((s) => s.visitorIdentity.deviceId);
  const syncCanonicalDeviceId = useAppStore((s) => s.syncCanonicalDeviceId);
  const addNotification = useAppStore((s) => s.addNotification);
  const syncServerInboxNotifications = useAppStore((s) => s.syncServerInboxNotifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const setGpsIntervalMinutes = useAppStore((s) => s.setGpsIntervalMinutes);

  const toastTimerRef = useRef<number | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());

  const showToastOnce = (toast: LivePushToast) => {
    const dedupKey = toast.serverNotificationId || toast.id;
    if (seenIdsRef.current.has(dedupKey)) return;
    seenIdsRef.current.add(dedupKey);
    setLiveToast(toast);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setLiveToast(null);
    }, 6500);
  };

  useEffect(() => {
    if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return;
    let active = true;

    const refreshInboxAndConfig = async () => {
      const resolvedId = await hydrateCanonicalDeviceId();
      if (!active) return;
      syncCanonicalDeviceId(resolvedId);

      try {
        const cfg = await fetchPushPublicConfig();
        if (active && cfg.gps_interval_minutes) {
          const userOverride = window.localStorage.getItem('encatia_gps_interval_min_v1');
          if (!userOverride) {
            setGpsIntervalMinutes(cfg.gps_interval_minutes, false);
          }
        }
      } catch {
        // fallback al intervalo local (3 min)
      }

      try {
        const inbox = await fetchDeviceInbox(resolvedId);
        if (active && Array.isArray(inbox.items)) {
          syncServerInboxNotifications(inbox.items);
        }
      } catch {
        // silencioso si offline
      }
    };

    void refreshInboxAndConfig();

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshInboxAndConfig();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [syncCanonicalDeviceId, syncServerInboxNotifications, setGpsIntervalMinutes]);

  // Canal WebSocket del cliente + BroadcastChannel desde public/sw.js
  useEffect(() => {
    if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return;
    if (!deviceId || deviceId.length < 6) return;

    let disposed = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let pingTimer: number | null = null;
    let attempt = 0;

    const connect = () => {
      if (disposed) return;
      try {
        ws = new WebSocket(getPushEngineWsUrl({ role: 'client', deviceId }));
      } catch {
        return;
      }

      ws.onopen = () => {
        attempt = 0;
        setWsConnected(true);
        if (pingTimer !== null) window.clearInterval(pingTimer);
        pingTimer = window.setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25_000);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            payload?: Record<string, unknown>;
          };
          if (msg.type === 'notification.new' && msg.payload) {
            const p = msg.payload;
            const srvId = p.id ? String(p.id) : undefined;
            const title = String(p.title || 'Nueva oferta cerca de ti');
            const body = String(p.body || '');
            const targetUrl = String(p.target_url || '/');

            addNotification({
              serverNotificationId: srvId,
              title,
              body,
              linkTo: targetUrl,
            });
            showToastOnce({
              id: srvId || `ws-${Date.now()}`,
              serverNotificationId: srvId,
              title,
              body,
              targetUrl,
            });
          } else if (msg.type === 'settings.updated' && msg.payload?.gps_interval_minutes) {
            const userOverride = window.localStorage.getItem('encatia_gps_interval_min_v1');
            if (!userOverride) {
              setGpsIntervalMinutes(Number(msg.payload.gps_interval_minutes), false);
            }
          }
        } catch {
          // ignore malformed WS frames
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (pingTimer !== null) {
          window.clearInterval(pingTimer);
          pingTimer = null;
        }
        if (!disposed) {
          attempt = Math.min(attempt + 1, 5);
          const delay = Math.min(30_000, 2000 * attempt);
          reconnectTimer = window.setTimeout(connect, delay);
        }
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel('esmb-push');
        channel.onmessage = (ev) => {
          const data = ev.data as {
            type?: string;
            payload?: Record<string, unknown>;
          };
          if (data?.type === 'sw.push_received' && data.payload) {
            const p = data.payload;
            const srvId = p.id ? String(p.id) : undefined;
            const title = String(p.title || 'Nueva oferta');
            const body = String(p.body || '');
            const targetUrl = String(p.target_url || '/');
            addNotification({
              serverNotificationId: srvId,
              title,
              body,
              linkTo: targetUrl,
            });
            showToastOnce({
              id: srvId || `sw-${Date.now()}`,
              serverNotificationId: srvId,
              title,
              body,
              targetUrl,
            });
          }
        };
      } catch {
        // ignore BroadcastChannel error
      }
    }

    return () => {
      disposed = true;
      setWsConnected(false);
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (pingTimer !== null) window.clearInterval(pingTimer);
      ws?.close();
      channel?.close();
    };
  }, [deviceId, addNotification, setGpsIntervalMinutes]);

  const dismissLiveToast = () => setLiveToast(null);
  const openLiveToast = () => {
    if (!liveToast) return;
    if (liveToast.serverNotificationId) {
      markNotificationRead(`srv-${liveToast.serverNotificationId}`);
    }
    setLiveToast(null);
  };

  return {
    liveToast,
    wsConnected,
    dismissLiveToast,
    openLiveToast,
  };
}
