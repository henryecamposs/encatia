// Fecha y hora: 2026-12-09 17:24:43-04:00 (America/Caracas)
import type { Pool } from 'pg';

export interface WsLike {
  readyState: number;
  send: (data: string) => void;
  ping?: () => void;
  close: (code?: number, reason?: string) => void;
  on: (event: string, listener: (...args: unknown[]) => void) => void;
}

const WS_OPEN = 1;

export class PushWsHub {
  private readonly deviceSockets = new Map<string, Set<WsLike>>();
  private readonly adminSockets = new Set<WsLike>();
  private readonly heartbeatTimer: ReturnType<typeof setInterval>;

  constructor(private readonly pool: Pool) {
    this.heartbeatTimer = setInterval(() => {
      for (const sockets of this.deviceSockets.values()) {
        for (const ws of sockets) {
          if (ws.readyState === WS_OPEN) {
            ws.ping?.();
          }
        }
      }
      for (const ws of this.adminSockets) {
        if (ws.readyState === WS_OPEN) {
          ws.ping?.();
        }
      }
    }, 30_000);
    this.heartbeatTimer.unref?.();
  }

  async registerClient(deviceId: string, ws: WsLike): Promise<void> {
    let set = this.deviceSockets.get(deviceId);
    if (!set) {
      set = new Set();
      this.deviceSockets.set(deviceId, set);
    }
    set.add(ws);

    await this.pool
      .query(
        `UPDATE public.push_devices
         SET is_online = true, last_seen_at = now(), updated_at = now()
         WHERE id = $1`,
        [deviceId],
      )
      .catch(() => undefined);

    this.broadcastToAdmins({
      type: 'monitor.device_presence',
      payload: { device_id: deviceId, is_online: true, online_devices: this.getOnlineDeviceCount() },
    });

    ws.on('close', () => {
      const current = this.deviceSockets.get(deviceId);
      if (current) {
        current.delete(ws);
        if (current.size === 0) {
          this.deviceSockets.delete(deviceId);
          void this.pool
            .query(
              `UPDATE public.push_devices
               SET is_online = false, last_seen_at = now(), updated_at = now()
               WHERE id = $1`,
              [deviceId],
            )
            .catch(() => undefined);
          this.broadcastToAdmins({
            type: 'monitor.device_presence',
            payload: {
              device_id: deviceId,
              is_online: false,
              online_devices: this.getOnlineDeviceCount(),
            },
          });
        }
      }
    });

    ws.on('message', (raw) => {
      try {
        const text = typeof raw === 'string' ? raw : String(raw);
        const msg = JSON.parse(text) as { type?: string };
        if (msg.type === 'ping' && ws.readyState === WS_OPEN) {
          ws.send(JSON.stringify({ type: 'pong', ts: new Date().toISOString() }));
        }
      } catch {
        // ignore malformed frames
      }
    });
  }

  registerAdmin(ws: WsLike): void {
    this.adminSockets.add(ws);
    ws.on('close', () => {
      this.adminSockets.delete(ws);
    });
    ws.on('message', (raw) => {
      try {
        const text = typeof raw === 'string' ? raw : String(raw);
        const msg = JSON.parse(text) as { type?: string };
        if (msg.type === 'ping' && ws.readyState === WS_OPEN) {
          ws.send(JSON.stringify({ type: 'pong', ts: new Date().toISOString() }));
        }
      } catch {
        // ignore
      }
    });
  }

  sendToDevice(deviceId: string, event: { type: string; payload: unknown }): boolean {
    const sockets = this.deviceSockets.get(deviceId);
    if (!sockets || sockets.size === 0) return false;
    const raw = JSON.stringify(event);
    let delivered = false;
    for (const ws of sockets) {
      if (ws.readyState === WS_OPEN) {
        ws.send(raw);
        delivered = true;
      }
    }
    return delivered;
  }

  broadcastToAllDevices(event: { type: string; payload: unknown }): void {
    const raw = JSON.stringify(event);
    for (const sockets of this.deviceSockets.values()) {
      for (const ws of sockets) {
        if (ws.readyState === WS_OPEN) {
          ws.send(raw);
        }
      }
    }
  }

  broadcastToAdmins(event: { type: string; payload: unknown }): void {
    if (this.adminSockets.size === 0) return;
    const raw = JSON.stringify(event);
    for (const ws of this.adminSockets) {
      if (ws.readyState === WS_OPEN) {
        ws.send(raw);
      }
    }
  }

  getOnlineDeviceCount(): number {
    return this.deviceSockets.size;
  }

  getOnlineDeviceIds(): string[] {
    return Array.from(this.deviceSockets.keys());
  }

  close(): void {
    clearInterval(this.heartbeatTimer);
    for (const sockets of this.deviceSockets.values()) {
      for (const ws of sockets) ws.close();
    }
    for (const ws of this.adminSockets) {
      ws.close();
    }
  }
}
