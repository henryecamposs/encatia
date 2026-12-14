// Fecha y hora: 2026-12-09 17:38:00-04:00 (America/Caracas)
import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Activity,
  BellRing,
  CheckCircle2,
  Clock,
  Eye,
  Heart,
  MapPin,
  Pause,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Smartphone,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {
  callPushEngineApi,
  getPushEngineWsUrl,
} from '@/domain/push-client';
import type {
  PushEngineSettings,
  PushMonitorDeviceItem,
  PushMonitorQueueItem,
  PushMonitorSnapshot,
  PushMonitorZoneSummary,
} from '@/domain/push-types';
import { getOrCreateDeviceId } from '@/domain/reputation';
import { formatCaracasShortDate } from '@/domain/time-caracas';
import { activateSiteNotifications } from '@/domain/user-analytics';
import { useGeoSectors, useZones } from '@/data/queries';
import { getSupabaseClient } from '@/data/supabase-client';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable, type RowActionItem } from '@/components/ui/DataTable';
import { Dialog } from '@/components/ui/Dialog';

type MonitorSubTab = 'zones' | 'devices' | 'registry' | 'settings';

const sectorSendSchema = z.object({
  zone_id: z.string().min(1, 'Selecciona una zona'),
  sector_slug: z.string().optional(),
  title: z.string().min(3, 'Mínimo 3 caracteres').max(100),
  body: z.string().min(4, 'Mínimo 4 caracteres').max(260),
  target_url: z.string().min(1, 'Indica la ruta destino').max(300),
  force_override: z.boolean(),
});
type SectorSendValues = z.infer<typeof sectorSendSchema>;

const deviceSendSchema = z.object({
  title: z.string().min(3, 'Mínimo 3 caracteres').max(100),
  body: z.string().min(4, 'Mínimo 4 caracteres').max(260),
  target_url: z.string().min(1, 'Indica la ruta destino').max(300),
  force_override: z.boolean(),
});
type DeviceSendValues = z.infer<typeof deviceSendSchema>;

const settingsFormSchema = z.object({
  gps_interval_minutes: z.coerce.number().int().min(1).max(60),
  max_daily_per_business: z.coerce.number().int().min(1).max(10),
  business_cooldown_hours: z.coerce.number().int().min(1).max(24),
  max_daily_global_per_device: z.coerce.number().int().min(1).max(50),
  quiet_hours_enabled: z.boolean(),
  quiet_start_hour: z.coerce.number().int().min(0).max(23),
  quiet_start_minute: z.coerce.number().int().min(0).max(59),
  quiet_end_hour: z.coerce.number().int().min(0).max(23),
  quiet_end_minute: z.coerce.number().int().min(0).max(59),
  default_radius_m: z.coerce.number().int().min(100).max(2000),
  zone_rate_limit_per_min: z.coerce.number().int().min(1).max(500),
});
type SettingsFormValues = z.infer<typeof settingsFormSchema>;

async function getAdminJwt(): Promise<string | null> {
  const supa = getSupabaseClient();
  if (!supa) return null;
  const { data } = await supa.auth.getSession();
  return data.session?.access_token ?? null;
}

const QUEUE_STATUS_META: Record<
  string,
  { label: string; variant: 'primary' | 'warning' | 'verified' | 'closed' | 'muted' }
> = {
  queued: { label: 'En cola', variant: 'primary' },
  processing: { label: 'Procesando', variant: 'primary' },
  deferred_quiet_hours: { label: 'Diferida (horario)', variant: 'warning' },
  deferred_business_cap: { label: 'Diferida (2/comercio)', variant: 'warning' },
  deferred_business_cooldown: { label: 'Diferida (4h comercio)', variant: 'warning' },
  deferred_daily_cap: { label: 'Diferida (tope global)', variant: 'warning' },
  sent: { label: 'Enviada Push', variant: 'verified' },
  received: { label: 'Recibida (ACK)', variant: 'verified' },
  read: { label: 'Vista en App', variant: 'verified' },
  failed: { label: 'Fallida', variant: 'closed' },
  expired: { label: 'Expirada', variant: 'muted' },
  cancelled: { label: 'Cancelada', variant: 'muted' },
};

const SOURCE_LABELS: Record<string, string> = {
  favorite_business: 'Favorito',
  block_visit: 'Visita Cuadra',
  offer_approved: 'Oferta Aprobada',
  zone_subscriber: 'Suscriptor Zona',
  sector_manual: 'Manual Sector',
  device_manual: 'Manual Dispositivo',
  resend: 'Reenvío',
};

interface PushMonitoringCenterProps {
  onToast: (message: string) => void;
}

export function PushMonitoringCenter({ onToast }: PushMonitoringCenterProps) {
  const qc = useQueryClient();
  const [subTab, setSubTab] = useState<MonitorSubTab>('zones');
  const [wsLive, setWsLive] = useState(false);
  const [testingThisDevice, setTestingThisDevice] = useState(false);

  // Filtros del registro
  const [queueStatusFilter, setQueueStatusFilter] = useState<string>('all');
  const [queueZoneFilter, setQueueZoneFilter] = useState<string>('');
  const [queueSourceFilter, setQueueSourceFilter] = useState<string>('');
  const [deviceZoneFilter, setDeviceZoneFilter] = useState<string>('');

  // Modales por dispositivo
  const [sendTargetDevice, setSendTargetDevice] = useState<PushMonitorDeviceItem | null>(null);
  const [historyDeviceId, setHistoryDeviceId] = useState<string | null>(null);

  const { data: zones = [] } = useZones();

  const monitorQuery = useQuery({
    queryKey: ['push-monitor-snapshot'],
    queryFn: async () => {
      const token = await getAdminJwt();
      if (!token) throw new Error('Sesión JWT administrativa requerida.');
      return callPushEngineApi<PushMonitorSnapshot>('/admin/monitor', { token });
    },
    refetchInterval: 30_000,
  });

  const devicesQuery = useQuery({
    queryKey: ['push-monitor-devices', deviceZoneFilter],
    queryFn: async () => {
      const token = await getAdminJwt();
      if (!token) return { ok: true, items: [] as PushMonitorDeviceItem[] };
      const qs = deviceZoneFilter ? `?zone_id=${encodeURIComponent(deviceZoneFilter)}` : '';
      return callPushEngineApi<{ ok: boolean; items: PushMonitorDeviceItem[] }>(
        `/admin/devices${qs}`,
        { token },
      );
    },
  });

  const queueQuery = useQuery({
    queryKey: ['push-monitor-queue', queueStatusFilter, queueZoneFilter, queueSourceFilter],
    queryFn: async () => {
      const token = await getAdminJwt();
      if (!token) return { ok: true, items: [] as PushMonitorQueueItem[] };
      const params = new URLSearchParams();
      if (queueStatusFilter !== 'all') params.set('status', queueStatusFilter);
      if (queueZoneFilter) params.set('zone_id', queueZoneFilter);
      if (queueSourceFilter) params.set('source', queueSourceFilter);
      const qs = params.toString();
      return callPushEngineApi<{ ok: boolean; items: PushMonitorQueueItem[] }>(
        `/admin/queue${qs ? `?${qs}` : ''}`,
        { token },
      );
    },
  });

  const deviceHistoryQuery = useQuery({
    queryKey: ['push-monitor-device-history', historyDeviceId],
    enabled: Boolean(historyDeviceId),
    queryFn: async () => {
      const token = await getAdminJwt();
      if (!token || !historyDeviceId) return null;
      return callPushEngineApi<{
        ok: boolean;
        device: PushMonitorDeviceItem | null;
        favorites: Array<{ business_id: string; name: string; sector: string }>;
        queue: PushMonitorQueueItem[];
      }>(`/admin/devices/${encodeURIComponent(historyDeviceId)}/history`, { token });
    },
  });

  // WebSocket en vivo para actualizar colas y presencia de dispositivos al instante
  useEffect(() => {
    if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return;
    let disposed = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;

    const connect = async () => {
      const token = await getAdminJwt();
      if (!token || disposed) return;
      try {
        ws = new WebSocket(getPushEngineWsUrl({ role: 'admin', token }));
      } catch {
        return;
      }

      ws.onopen = () => setWsLive(true);
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as { type?: string };
          if (
            msg.type === 'monitor.queue_updated' ||
            msg.type === 'monitor.device_presence' ||
            msg.type === 'monitor.settings_updated'
          ) {
            void qc.invalidateQueries({ queryKey: ['push-monitor-snapshot'] });
            void qc.invalidateQueries({ queryKey: ['push-monitor-devices'] });
            void qc.invalidateQueries({ queryKey: ['push-monitor-queue'] });
          }
        } catch {
          // ignore
        }
      };
      ws.onclose = () => {
        setWsLive(false);
        if (!disposed) {
          reconnectTimer = window.setTimeout(() => void connect(), 5000);
        }
      };
      ws.onerror = () => ws?.close();
    };

    void connect();
    return () => {
      disposed = true;
      setWsLive(false);
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [qc]);

  const invalidateAllMonitor = () => {
    void qc.invalidateQueries({ queryKey: ['push-monitor-snapshot'] });
    void qc.invalidateQueries({ queryKey: ['push-monitor-devices'] });
    void qc.invalidateQueries({ queryKey: ['push-monitor-queue'] });
  };

  // Formularios
  const sectorForm = useForm<SectorSendValues>({
    resolver: zodResolver(sectorSendSchema),
    defaultValues: {
      zone_id: 'catia',
      sector_slug: '',
      title: '🔥 Ofertas activas hoy en tu sector',
      body: 'Comercios verificados cerca de ti tienen descuentos especiales disponibles ahora.',
      target_url: '/',
      force_override: false,
    },
  });
  const selectedSectorZoneId = sectorForm.watch('zone_id');
  const { data: sectorsForSend = [] } = useGeoSectors(selectedSectorZoneId);

  const deviceSendForm = useForm<DeviceSendValues>({
    resolver: zodResolver(deviceSendSchema),
    defaultValues: {
      title: '🔔 Aviso directo · esmasbarato.com',
      body: 'Tienes una promoción especial esperándote en la plataforma.',
      target_url: '/',
      force_override: true,
    },
  });

  const settingsForm = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    values: monitorQuery.data?.settings ?? {
      gps_interval_minutes: 3,
      max_daily_per_business: 2,
      business_cooldown_hours: 4,
      max_daily_global_per_device: 6,
      quiet_hours_enabled: true,
      quiet_start_hour: 21,
      quiet_start_minute: 0,
      quiet_end_hour: 7,
      quiet_end_minute: 30,
      default_radius_m: 500,
      zone_rate_limit_per_min: 30,
    },
  });

  const handleTestThisDevice = async () => {
    setTestingThisDevice(true);
    try {
      const signed = await activateSiteNotifications({
        preferredZoneId: 'catia',
        zoneName: 'esmasbarato.com',
      });
      if (!signed.pushContractActive) {
        throw new Error(
          signed.failureMessage ||
            'No se pudo firmar el contrato Web Push en este navegador. Verifica permisos y recarga.',
        );
      }
      const targetDeviceId = signed.canonicalDeviceId || getOrCreateDeviceId();
      const token = await getAdminJwt();
      if (!token) throw new Error('Sesión administrativa requerida.');
      await callPushEngineApi('/admin/send/device', {
        method: 'POST',
        token,
        body: {
          device_id: targetDeviceId,
          title: '🔔 Prueba en vivo · Push Engine',
          body: 'Contrato canónico + Web Push VAPID + WebSocket operando correctamente en este dispositivo.',
          target_url: '/admin',
          force_override: true,
        },
      });
      onToast(`Push de prueba encolado hacia ${targetDeviceId.slice(0, 14)}…`);
      invalidateAllMonitor();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo enviar la prueba Push.');
    } finally {
      setTestingThisDevice(false);
    }
  };

  const handleZoneControl = async (
    zoneId: string,
    action: 'pause' | 'resume' | 'drain_now',
  ) => {
    try {
      const token = await getAdminJwt();
      if (!token) throw new Error('Sesión administrativa requerida.');
      const res = await callPushEngineApi<{ enqueued?: number }>(
        `/admin/zones/${encodeURIComponent(zoneId)}/queue-control`,
        {
          method: 'POST',
          token,
          body: { action },
        },
      );
      onToast(
        action === 'pause'
          ? `Cola de ${zoneId} pausada.`
          : action === 'resume'
            ? `Cola de ${zoneId} reanudada.`
            : `Cola de ${zoneId} procesada (${res.enqueued ?? 0} ítems).`,
      );
      invalidateAllMonitor();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error controlando cola de zona.');
    }
  };

  const handleResendQueueItem = async (queueId: string) => {
    try {
      const token = await getAdminJwt();
      if (!token) throw new Error('Sesión administrativa requerida.');
      await callPushEngineApi(`/admin/queue/${encodeURIComponent(queueId)}/resend`, {
        method: 'POST',
        token,
      });
      onToast('Notificación reenviada inmediatamente.');
      invalidateAllMonitor();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo reenviar la notificación.');
    }
  };

  const handleCancelQueueItem = async (queueId: string) => {
    try {
      const token = await getAdminJwt();
      if (!token) throw new Error('Sesión administrativa requerida.');
      await callPushEngineApi(`/admin/queue/${encodeURIComponent(queueId)}/cancel`, {
        method: 'POST',
        token,
      });
      onToast('Envío cancelado.');
      invalidateAllMonitor();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo cancelar el envío.');
    }
  };

  const onSubmitSectorSend = async (values: SectorSendValues) => {
    try {
      const token = await getAdminJwt();
      if (!token) throw new Error('Sesión administrativa requerida.');
      const res = await callPushEngineApi<{ matched: number; enqueued: number }>(
        '/admin/send/sector',
        {
          method: 'POST',
          token,
          body: {
            zone_id: values.zone_id,
            sector_slug: values.sector_slug || null,
            title: values.title,
            body: values.body,
            target_url: values.target_url,
            force_override: values.force_override,
          },
        },
      );
      onToast(
        `Sector procesado: ${res.enqueued} notificación(es) encoladas para ${res.matched} dispositivo(s) con contrato.`,
      );
      invalidateAllMonitor();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error al enviar al sector.');
    }
  };

  const onSubmitDeviceSend = async (values: DeviceSendValues) => {
    if (!sendTargetDevice) return;
    try {
      const token = await getAdminJwt();
      if (!token) throw new Error('Sesión administrativa requerida.');
      await callPushEngineApi('/admin/send/device', {
        method: 'POST',
        token,
        body: {
          device_id: sendTargetDevice.id,
          title: values.title,
          body: values.body,
          target_url: values.target_url,
          force_override: values.force_override,
        },
      });
      onToast(`Notificación enviada a ${sendTargetDevice.id.slice(0, 14)}…`);
      setSendTargetDevice(null);
      invalidateAllMonitor();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error enviando al dispositivo.');
    }
  };

  const onSubmitSettings = async (values: SettingsFormValues) => {
    try {
      const token = await getAdminJwt();
      if (!token) throw new Error('Sesión administrativa requerida.');
      await callPushEngineApi<{ settings: PushEngineSettings }>('/admin/settings', {
        method: 'PUT',
        token,
        body: values,
      });
      onToast('Configuración del motor Push actualizada y sincronizada en vivo.');
      invalidateAllMonitor();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo guardar la configuración.');
    }
  };

  const deviceColumns = useMemo<ColumnDef<PushMonitorDeviceItem, unknown>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Dispositivo Canónico',
        cell: ({ row }) => {
          const d = row.original;
          return (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                {d.is_online ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-black text-success">
                    <Wifi className="h-3 w-3" />
                    Online
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                    <WifiOff className="h-3 w-3" />
                    Offline
                  </span>
                )}
                <Badge variant={d.contract_status === 'active' ? 'verified' : 'closed'}>
                  {d.contract_status === 'active' ? 'Contrato Activo' : d.contract_status || 'Sin contrato'}
                </Badge>
              </div>
              <p className="font-mono text-[11px] font-bold text-foreground">{d.id.slice(0, 18)}…</p>
              <p className="text-[11px] text-muted-foreground">
                {d.device_label || 'Navegador'} · {d.subscriber_role === 'merchant' ? 'Comerciante' : 'Cliente'}
              </p>
            </div>
          );
        },
      },
      {
        accessorKey: 'last_block_label',
        header: 'Última Cuadra / GPS',
        cell: ({ row }) => {
          const d = row.original;
          return (
            <div className="space-y-0.5 text-xs">
              <p className="font-bold text-foreground">
                {d.last_block_label || d.last_sector_slug || d.preferred_zone_id || 'Sin GPS aún'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {d.last_zone_id || d.preferred_zone_id || '—'}
                {d.last_sector_slug ? ` · ${d.last_sector_slug}` : ''}
              </p>
              {d.last_gps_at && (
                <p className="font-mono text-[10px] text-muted-foreground">
                  GPS: {formatCaracasShortDate(d.last_gps_at)}
                </p>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'favorites_count',
        header: 'Favoritos y Cola',
        cell: ({ row }) => {
          const d = row.original;
          return (
            <div className="space-y-1 text-xs">
              <p className="inline-flex items-center gap-1 font-bold text-foreground">
                <Heart className="h-3.5 w-3.5 text-accent-flash" />
                {d.favorites_count} favorito(s)
              </p>
              <p className="text-[11px] text-muted-foreground">
                En cola personal: <span className="font-bold text-primary">{d.pending_queue_count}</span>
              </p>
            </div>
          );
        },
      },
      {
        accessorKey: 'sent_count',
        header: 'Entrega (Env / Rec / Vistas)',
        cell: ({ row }) => {
          const d = row.original;
          return (
            <div className="font-mono text-xs font-bold text-foreground">
              <span>{d.sent_count}</span>
              <span className="text-muted-foreground"> / </span>
              <span className="text-success">{d.received_count}</span>
              <span className="text-muted-foreground"> / </span>
              <span className="text-primary">{d.read_count}</span>
            </div>
          );
        },
      },
    ],
    [],
  );

  const deviceActions = useMemo<RowActionItem<PushMonitorDeviceItem>[]>(
    () => [
      {
        label: 'Enviar notificación manual',
        icon: <Send className="h-3.5 w-3.5 text-primary" />,
        hidden: (row) => row.contract_status !== 'active',
        onClick: (row) => setSendTargetDevice(row),
      },
      {
        label: 'Ver cola e historial',
        icon: <Eye className="h-3.5 w-3.5 text-foreground" />,
        onClick: (row) => setHistoryDeviceId(row.id),
      },
    ],
    [],
  );

  const queueColumns = useMemo<ColumnDef<PushMonitorQueueItem, unknown>[]>(
    () => [
      {
        accessorKey: 'zone_id',
        header: 'Zona / Cuadra / Origen',
        cell: ({ row }) => {
          const q = row.original;
          return (
            <div className="space-y-1 text-xs">
              <p className="font-bold text-foreground">
                {q.block_label || q.sector_slug || q.zone_id}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {q.zone_id}
                {q.sector_slug ? ` · ${q.sector_slug}` : ''}
              </p>
              <Badge variant={q.source === 'favorite_business' ? 'flash' : 'muted'}>
                {SOURCE_LABELS[q.source] ?? q.source} (P{q.priority})
              </Badge>
            </div>
          );
        },
      },
      {
        accessorKey: 'canonical_device_id',
        header: 'Dispositivo',
        cell: ({ row }) => {
          const q = row.original;
          return (
            <div className="space-y-0.5">
              <p className="font-mono text-[11px] font-bold text-foreground">
                {q.canonical_device_id.slice(0, 14)}…
              </p>
              <p className="text-[11px] text-muted-foreground">
                {q.device_label || 'Web Push'} {q.device_online ? '· Online' : ''}
              </p>
            </div>
          );
        },
      },
      {
        accessorKey: 'title',
        header: 'Notificación / Comercio',
        cell: ({ row }) => {
          const q = row.original;
          return (
            <div className="max-w-xs space-y-0.5 text-xs">
              <p className="font-extrabold text-foreground">{q.title}</p>
              <p className="line-clamp-2 text-[11px] text-muted-foreground">{q.body}</p>
              {q.business_name && (
                <p className="text-[10px] font-bold text-primary">{q.business_name}</p>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'status',
        header: 'Estado / Trazabilidad',
        cell: ({ row }) => {
          const q = row.original;
          const meta = QUEUE_STATUS_META[q.status] ?? {
            label: q.status,
            variant: 'muted' as const,
          };
          return (
            <div className="space-y-1 text-xs">
              <Badge variant={meta.variant}>{meta.label}</Badge>
              {q.reason && (
                <p className="max-w-xs text-[10px] text-muted-foreground">{q.reason}</p>
              )}
              <p className="inline-flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                <Clock className="h-3 w-3" />
                {q.read_at
                  ? `Vista: ${formatCaracasShortDate(q.read_at)}`
                  : q.received_at
                    ? `Recibida: ${formatCaracasShortDate(q.received_at)}`
                    : q.sent_at
                      ? `Enviada: ${formatCaracasShortDate(q.sent_at)}`
                      : `Prog: ${formatCaracasShortDate(q.scheduled_after)}`}
              </p>
            </div>
          );
        },
      },
    ],
    [],
  );

  const queueActions = useMemo<RowActionItem<PushMonitorQueueItem>[]>(
    () => [
      {
        label: 'Reenviar ahora',
        icon: <RotateCcw className="h-3.5 w-3.5 text-primary" />,
        onClick: (row) => void handleResendQueueItem(row.id),
      },
      {
        label: 'Cancelar envío',
        icon: <XCircle className="h-3.5 w-3.5 text-accent-flash" />,
        danger: true,
        hidden: (row) => ['sent', 'received', 'read', 'cancelled', 'expired'].includes(row.status),
        onClick: (row) => void handleCancelQueueItem(row.id),
      },
    ],
    [],
  );

  const kpis = monitorQuery.data?.kpis;
  const zoneRows: PushMonitorZoneSummary[] = monitorQuery.data?.zones ?? [];
  const sectorRows = monitorQuery.data?.sectors ?? [];

  return (
    <div className="space-y-5">
      {/* Cabecera */}
      <div className="urban-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Radio className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl font-black uppercase text-foreground">
              Centro de Monitoreo & Colas Push
            </h2>
            <Badge variant={wsLive ? 'verified' : 'warning'}>
              {wsLive ? 'WebSocket en Vivo' : 'Reconectando WS...'}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Contratos canónicos por dispositivo (sin duplicados) · Colas por Zona y por Dispositivo · Máx. {monitorQuery.data?.settings.max_daily_per_business ?? 2}/día por comercio ({monitorQuery.data?.settings.business_cooldown_hours ?? 4}h) · GPS cada {monitorQuery.data?.settings.gps_interval_minutes ?? 3} min.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={invalidateAllMonitor}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={testingThisDevice}
            onClick={() => void handleTestThisDevice()}
          >
            <BellRing className="h-3.5 w-3.5" />
            {testingThisDevice ? 'Enviando...' : 'Probar Push en este dispositivo'}
          </Button>
        </div>
      </div>

      {monitorQuery.data && monitorQuery.data.vapid_configured === false && (
        <div className="rounded-xl border border-accent-flash/40 bg-accent-flash/10 px-4 py-3 text-xs font-bold text-accent-flash">
          ⚠️ Atención: El servidor `esmasbarato-push-engine` no tiene configuradas las llaves `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`. Los envíos Web Push fallarán hasta configurarlas en Linveo.
        </div>
      )}

      {/* KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="urban-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span>Contratos Push Activos</span>
            <Smartphone className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-1.5 font-display text-3xl font-black text-foreground">
            {kpis?.active_contracts ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {kpis?.online_devices ?? 0} online ahora por WebSocket
          </p>
        </div>

        <div className="urban-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span>Colas en Tránsito</span>
            <Clock className="h-4 w-4 text-warning" />
          </div>
          <p className="mt-1.5 font-display text-3xl font-black text-warning">
            {(kpis?.queued_count ?? 0) + (kpis?.deferred_count ?? 0)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {kpis?.queued_count ?? 0} listas · {kpis?.deferred_count ?? 0} diferidas
          </p>
        </div>

        <div className="urban-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span>Enviadas (30d)</span>
            <Send className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-1.5 font-display text-3xl font-black text-primary">
            {kpis?.sent_count ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Despachadas por VAPID
          </p>
        </div>

        <div className="urban-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span>Recibidas / Vistas</span>
            <CheckCircle2 className="h-4 w-4 text-success" />
          </div>
          <p className="mt-1.5 font-display text-3xl font-black text-success">
            {kpis?.received_count ?? 0} / {kpis?.read_count ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Confirmadas por Service Worker
          </p>
        </div>

        <div className="urban-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span>Fallidas / Expiradas</span>
            <Activity className="h-4 w-4 text-accent-flash" />
          </div>
          <p className="mt-1.5 font-display text-3xl font-black text-foreground">
            {kpis?.failed_count ?? 0} / {kpis?.expired_count ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Limpieza automática 404/410
          </p>
        </div>
      </div>

      {/* Sub-navegación */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'zones' as const, label: 'Colas por Zona & Sector', icon: MapPin },
          { id: 'devices' as const, label: 'Por Dispositivo', icon: Smartphone },
          { id: 'registry' as const, label: 'Registro de Notificaciones', icon: Activity },
          { id: 'settings' as const, label: 'Configuración en Vivo', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold transition ${
                active
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-foreground hover:border-primary'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* PESTAÑA 1: COLAS EN TRÁNSITO POR ZONA Y SECTOR + ENVÍO MANUAL POR SECTOR */}
      {subTab === 'zones' && (
        <div className="space-y-5">
          <section className="urban-card space-y-3 rounded-2xl p-4 sm:p-5">
            <h3 className="font-display text-xl font-black uppercase text-foreground">
              Colas en Tránsito por Zona ({zoneRows.length})
            </h3>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {zoneRows.map((z) => (
                <div
                  key={z.zone_id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-muted/40 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-foreground">{z.zone_name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {z.active_devices} dispositivo(s) con contrato · máx {z.rate_limit_per_min}/min
                      </p>
                    </div>
                    <Badge variant={z.is_paused ? 'closed' : 'verified'}>
                      {z.is_paused ? 'Pausada' : 'Activa'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 text-center font-mono text-xs">
                    <div className="rounded-lg bg-card p-1.5">
                      <p className="font-black text-primary">{z.queued_count}</p>
                      <p className="text-[9px] text-muted-foreground">En cola</p>
                    </div>
                    <div className="rounded-lg bg-card p-1.5">
                      <p className="font-black text-warning">{z.deferred_count}</p>
                      <p className="text-[9px] text-muted-foreground">Diferidas</p>
                    </div>
                    <div className="rounded-lg bg-card p-1.5">
                      <p className="font-black text-success">{z.sent_count}</p>
                      <p className="text-[9px] text-muted-foreground">Enviadas</p>
                    </div>
                    <div className="rounded-lg bg-card p-1.5">
                      <p className="font-black text-foreground">{z.read_count}</p>
                      <p className="text-[9px] text-muted-foreground">Vistas</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void handleZoneControl(z.zone_id, z.is_paused ? 'resume' : 'pause')
                      }
                    >
                      {z.is_paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                      {z.is_paused ? 'Reanudar' : 'Pausar'}
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={z.is_paused}
                      onClick={() => void handleZoneControl(z.zone_id, 'drain_now')}
                    >
                      <Play className="h-3 w-3" />
                      Procesar
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {sectorRows.length > 0 && (
              <div className="border-t border-border-subtle pt-3">
                <p className="mb-2 text-[11px] font-black uppercase text-muted-foreground">
                  Tráfico en Cola por Sector
                </p>
                <div className="flex flex-wrap gap-2">
                  {sectorRows.map((s) => (
                    <div
                      key={`${s.zone_id}-${s.sector_slug}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-card px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-bold text-foreground">
                        {s.zone_id} / {s.sector_slug}
                      </span>
                      <span className="font-mono text-[11px] text-primary">
                        {s.queued_count} cola
                      </span>
                      <span className="font-mono text-[11px] text-warning">
                        {s.deferred_count} dif
                      </span>
                      <span className="font-mono text-[11px] text-success">
                        {s.sent_count} env
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Envío manual por Zona / Sector */}
          <form
            onSubmit={sectorForm.handleSubmit(onSubmitSectorSend)}
            className="urban-card space-y-4 rounded-2xl p-5"
            noValidate
          >
            <div>
              <h3 className="font-display text-xl font-black uppercase text-foreground">
                Envío Manual por Zona o Sector
              </h3>
              <p className="text-xs text-muted-foreground">
                Despacha una notificación a todos los dispositivos con contrato Push activo ubicados o suscritos en esa zona o sector.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Zona
                </label>
                <select
                  {...sectorForm.register('zone_id')}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name} ({z.city})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Sector (opcional)
                </label>
                <select
                  {...sectorForm.register('sector_slug')}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="">Toda la zona</option>
                  {sectorsForSend.map((s) => (
                    <option key={s.id} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  URL destino
                </label>
                <input
                  {...sectorForm.register('target_url')}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Título
                </label>
                <input
                  {...sectorForm.register('title')}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
                {sectorForm.formState.errors.title && (
                  <p className="mt-1 text-xs font-bold text-accent-flash">
                    {sectorForm.formState.errors.title.message}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Mensaje
                </label>
                <input
                  {...sectorForm.register('body')}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
                {sectorForm.formState.errors.body && (
                  <p className="mt-1 text-xs font-bold text-accent-flash">
                    {sectorForm.formState.errors.body.message}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
                <input
                  type="checkbox"
                  {...sectorForm.register('force_override')}
                  className="h-4 w-4 accent-primary"
                />
                Saltar horario silencioso y cuotas (envío inmediato)
              </label>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={sectorForm.formState.isSubmitting}
              >
                <Send className="h-3.5 w-3.5" />
                {sectorForm.formState.isSubmitting ? 'Encolando...' : 'Enviar al sector'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* PESTAÑA 2: MONITOREO POR DISPOSITIVO */}
      {subTab === 'devices' && (
        <section className="urban-card space-y-4 rounded-2xl p-4 sm:p-5">
          <DataTable
            data={devicesQuery.data?.items ?? []}
            columns={deviceColumns}
            actions={deviceActions}
            searchPlaceholder="Buscar por device_id, cuadra o navegador..."
            emptyMessage="Aún no hay dispositivos con contrato Push firmado."
            filterSlot={
              <select
                value={deviceZoneFilter}
                onChange={(e) => setDeviceZoneFilter(e.target.value)}
                className="h-10 rounded-xl border-2 border-border bg-card px-3 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
              >
                <option value="">Todas las zonas</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            }
          />
        </section>
      )}

      {/* PESTAÑA 3: REGISTRO COMPLETO DE NOTIFICACIONES */}
      {subTab === 'registry' && (
        <section className="urban-card space-y-4 rounded-2xl p-4 sm:p-5">
          <DataTable
            data={queueQuery.data?.items ?? []}
            columns={queueColumns}
            actions={queueActions}
            searchPlaceholder="Filtrar por dispositivo, comercio, cuadra o título..."
            emptyMessage="No hay registros en la cola con estos filtros."
            filterSlot={
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={queueStatusFilter}
                  onChange={(e) => setQueueStatusFilter(e.target.value)}
                  className="h-10 rounded-xl border-2 border-border bg-card px-3 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="all">Todos los estados</option>
                  <option value="in_transit">En tránsito (cola + diferidas)</option>
                  <option value="queued">En cola</option>
                  <option value="deferred_quiet_hours">Diferidas (horario)</option>
                  <option value="deferred_business_cap">Diferidas (2/comercio)</option>
                  <option value="deferred_business_cooldown">Diferidas (4h comercio)</option>
                  <option value="deferred_daily_cap">Diferidas (tope global)</option>
                  <option value="sent">Enviadas Push</option>
                  <option value="received">Recibidas (ACK)</option>
                  <option value="read">Vistas en App</option>
                  <option value="failed">Fallidas</option>
                  <option value="expired">Expiradas</option>
                </select>
                <select
                  value={queueZoneFilter}
                  onChange={(e) => setQueueZoneFilter(e.target.value)}
                  className="h-10 rounded-xl border-2 border-border bg-card px-3 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="">Todas las zonas</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
                <select
                  value={queueSourceFilter}
                  onChange={(e) => setQueueSourceFilter(e.target.value)}
                  className="h-10 rounded-xl border-2 border-border bg-card px-3 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="">Todos los orígenes</option>
                  <option value="favorite_business">Favorito</option>
                  <option value="block_visit">Visita a cuadra</option>
                  <option value="offer_approved">Oferta aprobada</option>
                  <option value="sector_manual">Manual sector</option>
                  <option value="device_manual">Manual dispositivo</option>
                  <option value="resend">Reenvío</option>
                </select>
              </div>
            }
          />
        </section>
      )}

      {/* PESTAÑA 4: CONFIGURACIÓN EN VIVO */}
      {subTab === 'settings' && (
        <form
          onSubmit={settingsForm.handleSubmit(onSubmitSettings)}
          className="urban-card space-y-5 rounded-2xl p-5"
          noValidate
        >
          <div>
            <h3 className="font-display text-xl font-black uppercase text-foreground">
              Parámetros del Motor Push y Frecuencia GPS
            </h3>
            <p className="text-xs text-muted-foreground">
              Los cambios se guardan en PostgreSQL y se propagan en tiempo real por WebSocket a los clientes conectados.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Intervalo GPS cliente (minutos)
              </label>
              <input
                type="number"
                {...settingsForm.register('gps_interval_minutes')}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Máx. notificaciones / día por comercio
              </label>
              <input
                type="number"
                {...settingsForm.register('max_daily_per_business')}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Espaciado mínimo mismo comercio (horas)
              </label>
              <input
                type="number"
                {...settingsForm.register('business_cooldown_hours')}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Tope global diario por dispositivo
              </label>
              <input
                type="number"
                {...settingsForm.register('max_daily_global_per_device')}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Radio de detección cuadra (metros)
              </label>
              <input
                type="number"
                {...settingsForm.register('default_radius_m')}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Límite caudal por zona (envíos / min)
              </label>
              <input
                type="number"
                {...settingsForm.register('zone_rate_limit_per_min')}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-border-subtle bg-muted/40 p-4 space-y-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-extrabold uppercase text-foreground">
              <input
                type="checkbox"
                {...settingsForm.register('quiet_hours_enabled')}
                className="h-4 w-4 accent-primary"
              />
              Activar horario silencioso (America/Caracas UTC-4)
            </label>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-muted-foreground">
                  Inicio silencio (Hora)
                </label>
                <input
                  type="number"
                  {...settingsForm.register('quiet_start_hour')}
                  className="h-9 w-full rounded-lg border border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-muted-foreground">
                  Inicio silencio (Min)
                </label>
                <input
                  type="number"
                  {...settingsForm.register('quiet_start_minute')}
                  className="h-9 w-full rounded-lg border border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-muted-foreground">
                  Fin silencio (Hora)
                </label>
                <input
                  type="number"
                  {...settingsForm.register('quiet_end_hour')}
                  className="h-9 w-full rounded-lg border border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-muted-foreground">
                  Fin silencio (Min)
                </label>
                <input
                  type="number"
                  {...settingsForm.register('quiet_end_minute')}
                  className="h-9 w-full rounded-lg border border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={settingsForm.formState.isSubmitting}
            >
              <Settings className="h-3.5 w-3.5" />
              {settingsForm.formState.isSubmitting ? 'Guardando...' : 'Guardar configuración'}
            </Button>
          </div>
        </form>
      )}

      {/* Modal: Enviar notificación manual a un dispositivo */}
      <Dialog
        open={Boolean(sendTargetDevice)}
        onClose={() => setSendTargetDevice(null)}
        title={`Enviar Push a ${sendTargetDevice?.id.slice(0, 16) ?? ''}…`}
        maxWidthClass="max-w-lg"
      >
        <form
          onSubmit={deviceSendForm.handleSubmit(onSubmitDeviceSend)}
          className="space-y-4"
          noValidate
        >
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Título
            </label>
            <input
              {...deviceSendForm.register('title')}
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {deviceSendForm.formState.errors.title && (
              <p className="mt-1 text-xs font-bold text-accent-flash">
                {deviceSendForm.formState.errors.title.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Mensaje
            </label>
            <textarea
              {...deviceSendForm.register('body')}
              rows={3}
              className="w-full rounded-xl border-2 border-border bg-card p-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {deviceSendForm.formState.errors.body && (
              <p className="mt-1 text-xs font-bold text-accent-flash">
                {deviceSendForm.formState.errors.body.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              URL destino
            </label>
            <input
              {...deviceSendForm.register('target_url')}
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
            <input
              type="checkbox"
              {...deviceSendForm.register('force_override')}
              className="h-4 w-4 accent-primary"
            />
            Enviar inmediatamente (ignorar horario silencioso y cuotas)
          </label>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setSendTargetDevice(null)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={deviceSendForm.formState.isSubmitting}
            >
              <Send className="h-3.5 w-3.5" />
              Enviar ahora
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal: Cola e historial de un dispositivo */}
      <Dialog
        open={Boolean(historyDeviceId)}
        onClose={() => setHistoryDeviceId(null)}
        title={`Cola e Historial · ${historyDeviceId?.slice(0, 18) ?? ''}…`}
        maxWidthClass="max-w-3xl"
      >
        {deviceHistoryQuery.isLoading ? (
          <p className="py-6 text-center text-xs text-muted-foreground">Cargando historial...</p>
        ) : (
          <div className="space-y-4 text-xs">
            {(deviceHistoryQuery.data?.favorites?.length ?? 0) > 0 && (
              <div>
                <p className="mb-1.5 font-black uppercase text-muted-foreground">
                  Sitios Favoritos ({deviceHistoryQuery.data?.favorites.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {deviceHistoryQuery.data?.favorites.map((fav) => (
                    <Badge key={fav.business_id} variant="flash">
                      ♥ {fav.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="mb-1.5 font-black uppercase text-muted-foreground">
                Cola Personal y Entregas ({deviceHistoryQuery.data?.queue.length ?? 0})
              </p>
              <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                {(deviceHistoryQuery.data?.queue ?? []).map((item) => {
                  const meta = QUEUE_STATUS_META[item.status] ?? {
                    label: item.status,
                    variant: 'muted' as const,
                  };
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-muted/40 p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                          <span className="font-bold text-foreground">{item.title}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{item.body}</p>
                        {item.reason && (
                          <p className="mt-0.5 text-[10px] text-muted-foreground">{item.reason}</p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleResendQueueItem(item.id)}
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reenviar
                      </Button>
                    </div>
                  );
                })}
                {!deviceHistoryQuery.data?.queue?.length && (
                  <p className="py-4 text-center text-muted-foreground">
                    Sin notificaciones registradas para este dispositivo todavía.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
