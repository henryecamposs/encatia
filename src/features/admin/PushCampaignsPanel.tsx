// Fecha y hora: 2026-12-06 17:32:00-04:00 (America/Caracas)
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Activity,
  BellRing,
  CheckCircle2,
  Clock,
  Flame,
  MapPin,
  Play,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import {
  activateSiteNotifications,
  callPushOrchestratorApi,
} from '@/domain/user-analytics';
import { getOrCreateDeviceId } from '@/domain/reputation';
import { formatCaracasShortDate, isExpiredTimestamp } from '@/domain/time-caracas';
import {
  useAllOffers,
  useBusinesses,
  useGeoSectors,
  usePushMonitoringSummary,
  useZones,
} from '@/data/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const pushCampaignSchema = z.object({
  title: z.string().min(4, 'Escribe un título claro (mínimo 4 caracteres)').max(80),
  body: z.string().min(8, 'Escribe el mensaje de la notificación (mínimo 8 caracteres)').max(220),
  url: z.string().min(1, 'Indica la ruta destino (ej. / o /comercio/slug)'),
  zone_id: z.string().optional(),
  sector_slug: z.string().optional(),
  business_id: z.string().optional(),
  radius_m: z.coerce.number().min(100).max(2000),
});

type PushCampaignValues = z.infer<typeof pushCampaignSchema>;

interface PushCampaignsPanelProps {
  onToast: (message: string) => void;
}

export function PushCampaignsPanel({ onToast }: PushCampaignsPanelProps) {
  const { data: summary, isLoading, refetch } = usePushMonitoringSummary(30);
  const { data: zones = [] } = useZones();
  const { data: businesses = [] } = useBusinesses(true);
  const { data: allOffers = [] } = useAllOffers();

  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [testingDevice, setTestingDevice] = useState(false);
  const [selectedOfferToEnqueue, setSelectedOfferToEnqueue] = useState('');
  const [enqueuingOffer, setEnqueuingOffer] = useState(false);
  const [processingQueueId, setProcessingQueueId] = useState<string | null>(null);

  const activeApprovedOffers = allOffers.filter(
    (o) => o.is_active && o.moderation_status === 'approved' && !isExpiredTimestamp(o.expires_at),
  );
  const bizNameMap = new Map(businesses.map((b) => [b.id, b.name]));

  const handleEnqueueOfferVisitors = async () => {
    if (!selectedOfferToEnqueue) return;
    setEnqueuingOffer(true);
    try {
      const res = await callPushOrchestratorApi<{
        enqueued?: number;
        deferred?: number;
        skipped?: number;
        dispatch?: { dispatched_vapid?: number; awaiting_in_app?: number };
      }>('/push/enqueue-offer-visitors', {
        offer_id: selectedOfferToEnqueue,
        radius_m: 500,
        trigger_source: 'admin_manual',
      });
      onToast(
        `Oferta procesada: ${res.enqueued ?? 0} listos, ${res.deferred ?? 0} diferidos por anti-spam, ${res.dispatch?.dispatched_vapid ?? 0} enviados por Web Push (${res.skipped ?? 0} ya la tenían).`,
      );
      void refetch();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo encolar la oferta.');
    } finally {
      setEnqueuingOffer(false);
    }
  };

  const handleProcessBlockQueue = async (queueId?: string, force = false) => {
    setProcessingQueueId(queueId ?? 'ALL');
    try {
      const res = await callPushOrchestratorApi<{
        scanned?: number;
        dispatched_vapid?: number;
        deferred?: number;
        awaiting_in_app?: number;
      }>('/push/process-block-queue', {
        ...(queueId ? { queue_id: queueId } : {}),
        force,
      });
      onToast(
        `Cola procesada: ${res.dispatched_vapid ?? 0} Push enviados, ${res.deferred ?? 0} diferidos por anti-spam, ${res.awaiting_in_app ?? 0} pendientes para entrega in-app.`,
      );
      void refetch();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error procesando cola de ofertas por cuadra.');
    } finally {
      setProcessingQueueId(null);
    }
  };

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PushCampaignValues>({
    resolver: zodResolver(pushCampaignSchema),
    defaultValues: {
      title: '🔥 Nuevas ofertas calientes cerca de ti',
      body: 'Comercios que visitaste en tu sector acaban de publicar descuentos hoy.',
      url: '/',
      zone_id: '',
      sector_slug: '',
      business_id: '',
      radius_m: 500,
    },
  });

  const selectedZoneId = watch('zone_id') || undefined;
  const { data: sectors = [] } = useGeoSectors(selectedZoneId);

  const buildFilterPayload = (values: PushCampaignValues) => ({
    zone_id: values.zone_id || null,
    sector_slug: values.sector_slug || null,
    business_id: values.business_id || null,
    radius_m: Number(values.radius_m || 500),
  });

  const handlePreviewAudience = async () => {
    setPreviewLoading(true);
    try {
      const current = watch();
      const res = await callPushOrchestratorApi<{ matched_count: number }>(
        '/push/preview-audience',
        buildFilterPayload(current),
      );
      setPreviewCount(res.matched_count);
      onToast(
        `Audiencia afín calculada: ${res.matched_count} dispositivo(s) que ya visitaron la cuadra, sector o comercio.`,
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo calcular la audiencia.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const onSubmitCampaign = async (values: PushCampaignValues) => {
    try {
      const res = await callPushOrchestratorApi<{
        matched_count: number;
        enqueued: number;
      }>('/push/campaign', {
        title: values.title,
        body: values.body,
        url: values.url,
        category: 'promo',
        ...buildFilterPayload(values),
        created_by: 'admin_panel',
      });
      setPreviewCount(res.matched_count);
      onToast(
        `Campaña encolada: ${res.enqueued} notificación(es) push enviadas a clientes con afinidad real.`,
      );
      reset();
      void refetch();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error al despachar la campaña push.');
    }
  };

  const handleTestThisDevice = async () => {
    setTestingDevice(true);
    try {
      const deviceId = getOrCreateDeviceId();
      await activateSiteNotifications({
        preferredZoneId: selectedZoneId ?? null,
        zoneName: 'esmasbarato.com',
      });
      await callPushOrchestratorApi('/push/test-device', {
        device_id: deviceId,
        title: '🔔 Prueba Push en Vivo · esmasbarato.com',
        body: 'El sistema Web Push VAPID + BullMQ está operativo en este dispositivo.',
        url: '/admin',
      });
      onToast('Push de prueba enviado a este dispositivo.');
      void refetch();
    } catch (err) {
      onToast(
        err instanceof Error
          ? err.message
          : 'Activa el permiso de notificaciones en tu navegador antes de probar.',
      );
    } finally {
      setTestingDevice(false);
    }
  };

  const totalAttempts = (summary?.sent_count ?? 0) + (summary?.failed_count ?? 0);
  const deliveryRate =
    totalAttempts > 0 ? Math.round(((summary?.sent_count ?? 0) / totalAttempts) * 100) : 100;

  return (
    <div className="space-y-5">
      {/* Cabecera y Prueba en Vivo */}
      <div className="urban-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl font-black uppercase text-foreground">
              Monitoreo & Cola de Mensajería Push
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Política anti-spam activa: solo se envía a dispositivos que ya visitaron la cuadra (&le; 500 m), el sector o el comercio (máx. 2/día · 07:30–21:00 UTC-4 · cooldown 6h por local).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={testingDevice}
            onClick={() => void handleTestThisDevice()}
          >
            <BellRing className="h-3.5 w-3.5" />
            {testingDevice ? 'Enviando prueba...' : 'Probar Push en este dispositivo'}
          </Button>
        </div>
      </div>

      {/* KPIs de Monitoreo */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="urban-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span>Dispositivos VAPID Activos</span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-1.5 font-display text-3xl font-black text-foreground">
            {isLoading ? '—' : summary?.active_vapid_subscribers ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {summary?.merchant_vapid_subscribers ?? 0} comercios suscritos
          </p>
        </div>

        <div className="urban-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span>Lugares / Cuadras Visitadas</span>
            <MapPin className="h-4 w-4 text-success" />
          </div>
          <p className="mt-1.5 font-display text-3xl font-black text-success">
            {isLoading ? '—' : summary?.visited_places_records ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {summary?.unique_visited_devices ?? 0} dispositivos con historial (30d)
          </p>
        </div>

        <div className="urban-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span>Push Enviados (30d)</span>
            <CheckCircle2 className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-1.5 font-display text-3xl font-black text-primary">
            {isLoading ? '—' : summary?.sent_count ?? 0}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Tasa entrega: {deliveryRate}%
          </p>
        </div>

        <div className="urban-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span>Fallidos / Expirados</span>
            <Activity className="h-4 w-4 text-warning" />
          </div>
          <p className="mt-1.5 font-display text-3xl font-black text-foreground">
            {isLoading
              ? '—'
              : `${summary?.failed_count ?? 0} / ${summary?.expired_count ?? 0}`}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Limpieza automática 404/410
          </p>
        </div>
      </div>

      {/* Cola Persistente de Ofertas por Cuadra (Usuarios Visitantes) */}
      <section className="urban-card space-y-4 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-accent-flash" />
              <h3 className="font-display text-xl font-black uppercase text-foreground">
                Cola de Ofertas por Cuadra ({summary?.offer_queue?.length ?? 0})
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Registro automático de usuarios que visitaron una cuadra con ofertas activas. Evita duplicados y respeta horario 07:30–21:00 VET, máx. 2/día y descanso de 6h por comercio.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">En cola: {summary?.queue_ready_count ?? 0}</Badge>
            <Badge variant="warning">Diferidos: {summary?.queue_deferred_count ?? 0}</Badge>
            <Badge variant="verified">Entregados: {summary?.queue_sent_count ?? 0}</Badge>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={processingQueueId !== null}
              onClick={() => void handleProcessBlockQueue(undefined, false)}
            >
              <Play className="h-3.5 w-3.5" />
              {processingQueueId === 'ALL' ? 'Procesando...' : 'Procesar cola (reglas)'}
            </Button>
          </div>
        </div>

        {/* Encolar una oferta aprobada hacia todos los visitantes registrados de su cuadra */}
        <div className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-background-elevated p-3 sm:flex-row sm:items-center">
          <select
            value={selectedOfferToEnqueue}
            onChange={(e) => setSelectedOfferToEnqueue(e.target.value)}
            className="h-9 flex-1 rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
          >
            <option value="">Selecciona una oferta aprobada para encolar a visitantes de su cuadra...</option>
            {activeApprovedOffers.map((o) => (
              <option key={o.id} value={o.id}>
                [{o.badge_label}] {o.title} — {bizNameMap.get(o.business_id) ?? 'Comercio'}
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!selectedOfferToEnqueue || enqueuingOffer}
            onClick={() => void handleEnqueueOfferVisitors()}
          >
            <Send className="h-3.5 w-3.5 text-primary" />
            {enqueuingOffer ? 'Encolando...' : 'Encolar a visitantes de la cuadra'}
          </Button>
        </div>

        {!summary?.offer_queue?.length ? (
          <p className="rounded-xl border border-dashed border-border-subtle bg-card p-4 text-center text-xs text-muted-foreground">
            No hay ofertas registradas en la cola por cuadra todavía. Se llenará automáticamente cuando un usuario active su ubicación en una cuadra con ofertas o cuando encoles una oferta arriba.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-[11px] uppercase text-muted-foreground">
                  <th className="py-2 pr-3">Cuadra / Sector</th>
                  <th className="py-2 pr-3">Usuario</th>
                  <th className="py-2 pr-3">Oferta / Comercio</th>
                  <th className="py-2 pr-3">Estado y Regla</th>
                  <th className="py-2 text-right">Acción</th>
                </tr>
              </thead>
              <tbody>
                {summary.offer_queue.map((item) => {
                  const canSendNow =
                    item.status === 'queued' ||
                    item.status === 'deferred_quiet_hours' ||
                    item.status === 'deferred_daily_cap' ||
                    item.status === 'deferred_business_cooldown' ||
                    item.status === 'failed';
                  const statusLabel: Record<string, string> = {
                    queued: 'En cola',
                    deferred_quiet_hours: 'Diferida (horario)',
                    deferred_daily_cap: 'Diferida (tope 2/día)',
                    deferred_business_cooldown: 'Diferida (6h local)',
                    sent: 'Enviada Push',
                    delivered_in_app: 'Entregada en App',
                    failed: 'Fallida',
                    expired: 'Vencida',
                    cancelled: 'Cancelada',
                  };
                  return (
                    <tr key={item.id} className="border-b border-border-subtle/50 align-top">
                      <td className="py-2.5 pr-3">
                        <p className="font-bold text-foreground">
                          {item.block_label || item.sector_slug || 'Cercanía GPS'}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {item.distance_m !== null && item.distance_m !== undefined
                            ? `A ${item.distance_m} m · `
                            : ''}
                          {item.trigger_source === 'gps_visit'
                            ? 'Visita GPS'
                            : item.trigger_source === 'offer_approved'
                              ? 'Al aprobar'
                              : 'Manual'}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="font-mono text-[11px] font-bold text-foreground">
                          {item.device_id.slice(0, 14)}…
                        </p>
                        <Badge variant={item.has_vapid ? 'verified' : 'muted'}>
                          {item.has_vapid ? 'Web Push' : 'Solo In-App'}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="font-extrabold text-foreground">
                          [{item.discount_label}] {item.offer_title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">{item.business_name}</p>
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge
                          variant={
                            item.status === 'sent' || item.status === 'delivered_in_app'
                              ? 'verified'
                              : item.status === 'queued'
                                ? 'primary'
                                : item.status === 'failed' || item.status === 'expired'
                                  ? 'closed'
                                  : 'warning'
                          }
                        >
                          {statusLabel[item.status] ?? item.status}
                        </Badge>
                        {item.reason && (
                          <p className="mt-1 max-w-xs text-[10px] text-muted-foreground">
                            {item.reason}
                          </p>
                        )}
                        <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {item.sent_at
                            ? `Enviada: ${formatCaracasShortDate(item.sent_at)}`
                            : `Programada: ${formatCaracasShortDate(item.scheduled_after)}`}
                        </p>
                      </td>
                      <td className="py-2.5 text-right">
                        {canSendNow ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={processingQueueId !== null || !item.has_vapid}
                            title={
                              item.has_vapid
                                ? 'Enviar notificación Push ahora a este visitante'
                                : 'Sin suscripción Web Push; se entregará cuando abra la app'
                            }
                            onClick={() => void handleProcessBlockQueue(item.id, true)}
                          >
                            <Send className="h-3 w-3" />
                            {processingQueueId === item.id ? 'Enviando...' : 'Enviar ahora'}
                          </Button>
                        ) : (
                          <span className="text-[10px] font-bold text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Últimos visitantes registrados por cuadra */}
        {(summary?.recent_visitors?.length ?? 0) > 0 && (
          <div className="border-t border-border-subtle pt-3">
            <p className="mb-2 text-[11px] font-black uppercase text-muted-foreground">
              Últimos usuarios registrados en cuadras ({summary?.recent_visitors?.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {summary!.recent_visitors!.slice(0, 12).map((v) => (
                <div
                  key={v.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-card px-2.5 py-1 text-[11px]"
                >
                  <MapPin className="h-3 w-3 text-primary" />
                  <span className="font-bold text-foreground">{v.block_label || 'Cuadra'}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {v.device_id.slice(0, 10)}… ({v.visit_count}×)
                  </span>
                  {v.has_vapid && (
                    <span className="rounded bg-success/15 px-1 text-[9px] font-black text-success">
                      PUSH
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Constructor de Campaña Push por Afinidad */}
      <form
        onSubmit={handleSubmit(onSubmitCampaign)}
        className="urban-card space-y-4 rounded-2xl p-5"
        noValidate
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-black uppercase text-foreground">
              Crear Campaña Push con Afinidad Geográfica
            </h3>
            <p className="text-xs text-muted-foreground">
              El motor PostGIS empareja únicamente clientes que visitaron esa cuadra, sector o comercio.
            </p>
          </div>
          {previewCount !== null && (
            <Badge variant="verified">
              <ShieldCheck className="h-3.5 w-3.5" />
              {previewCount} cliente(s) afines
            </Badge>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Zona
            </label>
            <select
              {...register('zone_id')}
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            >
              <option value="">Todas / Según comercio</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} ({z.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Sector visitado
            </label>
            <select
              {...register('sector_slug')}
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            >
              <option value="">Cualquier sector</option>
              {sectors.map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Comercio específico
            </label>
            <select
              {...register('business_id')}
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            >
              <option value="">Ninguno (por zona/sector)</option>
              {businesses.slice(0, 120).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Radio cercanía (m)
            </label>
            <input
              type="number"
              {...register('radius_m')}
              min={100}
              max={2000}
              step={50}
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Título del aviso
            </label>
            <input
              {...register('title')}
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.title && (
              <p className="mt-1 text-xs font-bold text-accent-flash">{errors.title.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              URL destino al tocar
            </label>
            <input
              {...register('url')}
              placeholder="/ o /comercio/mi-negocio"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
            />
            {errors.url && (
              <p className="mt-1 text-xs font-bold text-accent-flash">{errors.url.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            Mensaje
          </label>
          <textarea
            {...register('body')}
            rows={2}
            className="w-full rounded-xl border-2 border-border bg-card p-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          {errors.body && (
            <p className="mt-1 text-xs font-bold text-accent-flash">{errors.body.message}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={previewLoading}
            onClick={() => void handlePreviewAudience()}
          >
            <Store className="h-3.5 w-3.5" />
            {previewLoading ? 'Calculando...' : 'Calcular audiencia afín'}
          </Button>

          <Button type="submit" variant="primary" size="sm" disabled={isSubmitting}>
            <Send className="h-3.5 w-3.5" />
            {isSubmitting ? 'Encolando...' : 'Encolar y enviar campaña Push'}
          </Button>
        </div>
      </form>

      {/* Historial de Campañas */}
      <section className="urban-card rounded-2xl p-4">
        <h3 className="mb-3 font-display text-xl font-black uppercase text-foreground">
          Campañas Push Recientes ({summary?.campaigns?.length ?? 0})
        </h3>
        {!summary?.campaigns?.length ? (
          <p className="text-xs text-muted-foreground">
            Aún no hay campañas despachadas. Crea tu primera campaña arriba o aprueba una oferta para activar el envío automático por afinidad.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-[11px] uppercase text-muted-foreground">
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Campaña</th>
                  <th className="py-2 pr-3">Afines</th>
                  <th className="py-2 pr-3">Enviados / Fallidos</th>
                  <th className="py-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {summary.campaigns.map((camp) => (
                  <tr key={camp.id} className="border-b border-border-subtle/50">
                    <td className="py-2 pr-3 font-mono text-[11px] text-muted-foreground">
                      {formatCaracasShortDate(camp.created_at)}
                    </td>
                    <td className="py-2 pr-3">
                      <p className="font-extrabold text-foreground">{camp.title}</p>
                      <p className="line-clamp-1 text-[11px] text-muted-foreground">{camp.body}</p>
                    </td>
                    <td className="py-2 pr-3 font-mono font-bold text-foreground">
                      {camp.matched_count}
                    </td>
                    <td className="py-2 pr-3 font-mono text-foreground">
                      {camp.sent_count} / {camp.failed_count}
                    </td>
                    <td className="py-2">
                      <Badge variant={camp.status === 'completed' ? 'verified' : 'warning'}>
                        {camp.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
