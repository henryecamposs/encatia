// Fecha y hora: 2026-12-09 17:24:43-04:00 (America/Caracas)
import { Queue, Worker } from 'bullmq';
import type { Redis } from 'ioredis';
import type { Pool } from 'pg';
import webpush from 'web-push';
import { PUSH_ENGINE_CONFIG } from './config.js';
import type { PushWsHub } from './ws-hub.js';

export interface ZoneDispatchJob {
  queueId: string;
  zoneId: string;
  sectorSlug?: string | null;
  deviceId: string;
  priority: number;
  forceOverride?: boolean;
}

export interface DeviceDispatchJob {
  queueId: string;
  deviceId: string;
  forceOverride?: boolean;
}

export class PushQueueEngine {
  public readonly zoneQueue: Queue<ZoneDispatchJob>;
  public readonly deviceQueue: Queue<DeviceDispatchJob>;
  private readonly zoneWorker: Worker<ZoneDispatchJob>;
  private readonly deviceWorker: Worker<DeviceDispatchJob>;
  private readonly sweepTimer: ReturnType<typeof setInterval>;

  constructor(
    private readonly pool: Pool,
    private readonly redis: Redis,
    private readonly wsHub: PushWsHub,
  ) {
    if (PUSH_ENGINE_CONFIG.vapidPublicKey && PUSH_ENGINE_CONFIG.vapidPrivateKey) {
      webpush.setVapidDetails(
        PUSH_ENGINE_CONFIG.vapidSubject,
        PUSH_ENGINE_CONFIG.vapidPublicKey,
        PUSH_ENGINE_CONFIG.vapidPrivateKey,
      );
    }

    this.zoneQueue = new Queue<ZoneDispatchJob>('push-zone-dispatch', {
      connection: redis,
      defaultJobOptions: {
        removeOnComplete: 500,
        removeOnFail: 500,
      },
    });

    this.deviceQueue = new Queue<DeviceDispatchJob>('push-device-dispatch', {
      connection: redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5_000,
        },
        removeOnComplete: 500,
        removeOnFail: 500,
      },
    });

    // Cola Nivel 1: por Zona/Sector (controla pausa por zona y rate-limit por minuto)
    this.zoneWorker = new Worker<ZoneDispatchJob>(
      'push-zone-dispatch',
      async (job) => {
        const data = job.data;
        if (!data.forceOverride) {
          const zoneRes = await this.pool.query<{
            is_paused: boolean;
            rate_limit_per_min: number;
          }>(
            `SELECT is_paused, rate_limit_per_min
             FROM public.push_zone_queue_state
             WHERE zone_id = $1`,
            [data.zoneId],
          );
          const zoneState = zoneRes.rows[0];
          if (zoneState?.is_paused) {
            await this.pool.query(
              `UPDATE public.push_delivery_queue
               SET reason = 'Cola de la zona pausada por administrador',
                   scheduled_after = now() + interval '5 minutes',
                   updated_at = now()
               WHERE id = $1 AND status IN ('queued', 'processing')`,
              [data.queueId],
            );
            return;
          }

          const limitPerMin = zoneState?.rate_limit_per_min ?? 30;
          const minuteBucket = Math.floor(Date.now() / 60_000);
          const rateKey = `push:zone_rate:${data.zoneId}:${minuteBucket}`;
          const currentCount = await this.redis.incr(rateKey);
          if (currentCount === 1) {
            await this.redis.expire(rateKey, 70);
          }
          if (currentCount > limitPerMin) {
            await this.zoneQueue.add('zone-rate-deferred', data, {
              delay: 15_000,
              priority: Math.max(1, 20 - data.priority),
            });
            return;
          }
        }

        const devJobId = `dev_${data.queueId}`;
        const existingDevJob = await this.deviceQueue.getJob(devJobId);
        if (existingDevJob) {
          const state = await existingDevJob.getState();
          if (state === 'active' || state === 'waiting' || state === 'delayed') {
            return;
          }
          await existingDevJob.remove().catch(() => undefined);
        }

        await this.deviceQueue.add(
          'device-deliver',
          {
            queueId: data.queueId,
            deviceId: data.deviceId,
            forceOverride: data.forceOverride,
          },
          {
            priority: Math.max(1, 20 - data.priority),
            jobId: devJobId,
          },
        );
      },
      { connection: redis, concurrency: 6 },
    );

    // Cola Nivel 2: por Dispositivo (prioridad, reglas anti-spam 2/comercio + 6/día + VET, envío Push + WebSocket + inbox)
    this.deviceWorker = new Worker<DeviceDispatchJob>(
      'push-device-dispatch',
      async (job) => {
        const maxAttempts = Number(job.opts.attempts ?? 3);
        const isFinalAttempt = job.attemptsMade + 1 >= maxAttempts;
        await this.processDeviceDelivery(
          job.data.queueId,
          Boolean(job.data.forceOverride),
          isFinalAttempt,
        );
      },
      { connection: redis, concurrency: 4 },
    );

    this.sweepTimer = setInterval(() => {
      void this.sweepDueQueueItems().catch(() => undefined);
    }, 60_000);
    this.sweepTimer.unref?.();
  }

  async enqueueQueueItem(params: {
    queueId: string;
    zoneId: string;
    sectorSlug?: string | null;
    deviceId: string;
    priority: number;
    forceOverride?: boolean;
  }): Promise<void> {
    const zoneJobId = `zone_${params.queueId}`;
    const existing = await this.zoneQueue.getJob(zoneJobId);
    if (existing) {
      const state = await existing.getState();
      if (state === 'active' || state === 'waiting' || state === 'delayed') {
        return;
      }
      await existing.remove().catch(() => undefined);
    }

    await this.zoneQueue.add(
      'zone-route',
      {
        queueId: params.queueId,
        zoneId: params.zoneId || 'catia',
        sectorSlug: params.sectorSlug ?? null,
        deviceId: params.deviceId,
        priority: params.priority,
        forceOverride: Boolean(params.forceOverride),
      },
      {
        priority: Math.max(1, 20 - params.priority),
        jobId: zoneJobId,
      },
    );
  }

  async sweepDueQueueItems(limit = 80): Promise<number> {
    // 1. Recuperar trabajos huérfanos en 'processing' tras un reinicio inesperado (> 5 min)
    await this.pool.query(
      `UPDATE public.push_delivery_queue
       SET status = CASE WHEN attempts >= 3 THEN 'failed' ELSE 'queued' END,
           scheduled_after = now(),
           reason = CASE
             WHEN attempts >= 3 THEN 'Interrumpida tras superar límite de reintentos'
             ELSE 'Recuperada automáticamente tras reinicio del worker'
           END,
           updated_at = now()
       WHERE status = 'processing'
         AND updated_at < now() - interval '5 minutes'`,
    );

    // 2. Reclamar lote atómicamente con FOR UPDATE SKIP LOCKED para impedir doble despacho
    const client = await this.pool.connect();
    let rows: Array<{
      id: string;
      zone_id: string;
      sector_slug: string | null;
      canonical_device_id: string;
      priority: number;
      force_override: boolean;
    }> = [];

    try {
      await client.query('BEGIN');
      const res = await client.query<{
        id: string;
        zone_id: string;
        sector_slug: string | null;
        canonical_device_id: string;
        priority: number;
        force_override: boolean;
      }>(
        `WITH due AS (
           SELECT q.id
           FROM public.push_delivery_queue q
           LEFT JOIN public.push_zone_queue_state zs ON zs.zone_id = q.zone_id
           WHERE q.status IN (
             'queued',
             'deferred_quiet_hours',
             'deferred_business_cap',
             'deferred_business_cooldown',
             'deferred_daily_cap'
           )
           AND q.scheduled_after <= now()
           AND COALESCE(zs.is_paused, false) = false
           ORDER BY q.priority DESC, q.created_at ASC
           LIMIT $1
           FOR UPDATE OF q SKIP LOCKED
         )
         UPDATE public.push_delivery_queue q
         SET scheduled_after = now() + interval '3 minutes',
             updated_at = now()
         FROM due
         WHERE q.id = due.id
         RETURNING q.id, q.zone_id, q.sector_slug, q.canonical_device_id, q.priority, q.force_override`,
        [limit],
      );
      rows = res.rows;
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    for (const row of rows) {
      await this.enqueueQueueItem({
        queueId: row.id,
        zoneId: row.zone_id,
        sectorSlug: row.sector_slug,
        deviceId: row.canonical_device_id,
        priority: row.priority,
        forceOverride: row.force_override,
      });
    }
    return rows.length;
  }

  async processDeviceDelivery(
    queueId: string,
    forceOverride = false,
    isFinalAttempt = true,
  ): Promise<void> {
    const qRes = await this.pool.query<{
      id: string;
      canonical_device_id: string;
      contract_id: string | null;
      zone_id: string;
      sector_slug: string | null;
      block_label: string | null;
      business_id: string | null;
      offer_id: string | null;
      source: string;
      priority: number;
      title: string;
      body: string;
      target_url: string;
      icon_url: string | null;
      status: string;
      force_override: boolean;
      attempts: number;
    }>(`SELECT * FROM public.push_delivery_queue WHERE id = $1`, [queueId]);

    const item = qRes.rows[0];
    if (!item) return;

    const effectiveForce = forceOverride || item.force_override;

    if (!effectiveForce && ['sent', 'received', 'read', 'expired', 'cancelled'].includes(item.status)) {
      return;
    }

    // 1. Validar que la oferta asociada (si existe) siga aprobada y vigente
    if (item.offer_id && item.source !== 'device_manual') {
      const offerRes = await this.pool.query<{
        is_active: boolean;
        moderation_status: string;
        expires_at: string;
      }>(
        `SELECT is_active, moderation_status, expires_at
         FROM public.offers
         WHERE id = $1`,
        [item.offer_id],
      );
      const offer = offerRes.rows[0];
      const validOffer =
        Boolean(offer?.is_active) &&
        offer?.moderation_status === 'approved' &&
        Date.parse(offer?.expires_at || '') > Date.now();

      if (!validOffer) {
        await this.pool.query(
          `UPDATE public.push_delivery_queue
           SET status = 'expired', reason = 'Oferta pausada, rechazada o vencida', updated_at = now()
           WHERE id = $1`,
          [item.id],
        );
        this.wsHub.broadcastToAdmins({ type: 'monitor.queue_updated', payload: { queue_id: item.id } });
        return;
      }
    }

    // 2. Evaluar reglas de cuota por dispositivo / comercio / horario Venezuela
    if (!effectiveForce && !['device_manual', 'resend'].includes(item.source)) {
      const ruleRes = await this.pool.query<{
        evaluate_push_device_rules: {
          allowed: boolean;
          status: string;
          reason: string;
          scheduled_after: string;
        };
      }>(`SELECT public.evaluate_push_device_rules($1, $2, now())`, [
        item.canonical_device_id,
        item.business_id,
      ]);

      const rule = ruleRes.rows[0]?.evaluate_push_device_rules;
      if (rule && !rule.allowed) {
        await this.pool.query(
          `UPDATE public.push_delivery_queue
           SET status = $2, reason = $3, scheduled_after = $4, updated_at = now()
           WHERE id = $1`,
          [item.id, rule.status, rule.reason, rule.scheduled_after],
        );
        this.wsHub.broadcastToAdmins({ type: 'monitor.queue_updated', payload: { queue_id: item.id } });
        return;
      }
    }

    // 3. Buscar TODOS los contratos Web Push activos del dispositivo canónico (multi-subdominio/navegador)
    const contractRes = await this.pool.query<{
      id: string;
      channel_type: string;
      endpoint: string;
      p256dh: string | null;
      auth: string | null;
    }>(
      `SELECT id, channel_type, endpoint, p256dh, auth
       FROM public.device_push_contracts
       WHERE canonical_device_id = $1
         AND status = 'active'
         AND channel_type = 'web_push_vapid'
         AND endpoint IS NOT NULL
         AND p256dh IS NOT NULL
         AND auth IS NOT NULL
       ORDER BY updated_at DESC
       LIMIT 10`,
      [item.canonical_device_id],
    );

    const activeContracts = contractRes.rows;
    const primaryContract = activeContracts[0];
    if (!primaryContract) {
      await this.pool.query(
        `UPDATE public.push_delivery_queue
         SET status = 'expired', reason = 'Dispositivo sin contrato Push activo', updated_at = now()
         WHERE id = $1`,
        [item.id],
      );
      this.wsHub.broadcastToAdmins({ type: 'monitor.queue_updated', payload: { queue_id: item.id } });
      return;
    }

    if (!PUSH_ENGINE_CONFIG.vapidPublicKey || !PUSH_ENGINE_CONFIG.vapidPrivateKey) {
      await this.pool.query(
        `UPDATE public.push_delivery_queue
         SET status = 'failed', last_error = 'Claves VAPID no configuradas en servidor', updated_at = now()
         WHERE id = $1`,
        [item.id],
      );
      return;
    }

    await this.pool.query(
      `UPDATE public.push_delivery_queue
       SET status = 'processing', contract_id = $2, attempts = attempts + 1, updated_at = now()
       WHERE id = $1`,
      [item.id, primaryContract.id],
    );

    // 4. Reutilizar o crear notificación persistente en device_notifications (evita duplicados en reintentos)
    const existingNotif = await this.pool.query<{ id: string; created_at: string }>(
      `SELECT id, created_at
       FROM public.device_notifications
       WHERE queue_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [item.id],
    );

    let notifRow = existingNotif.rows[0];
    if (!notifRow) {
      const notifInsert = await this.pool.query<{
        id: string;
        created_at: string;
      }>(
        `INSERT INTO public.device_notifications (
           queue_id, canonical_device_id, business_id, offer_id,
           zone_id, sector_slug, block_label, source,
           title, body, target_url, delivery_status, is_read
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'sent', false)
         RETURNING id, created_at`,
        [
          item.id,
          item.canonical_device_id,
          item.business_id,
          item.offer_id,
          item.zone_id,
          item.sector_slug,
          item.block_label,
          item.source,
          item.title,
          item.body,
          item.target_url,
        ],
      );
      notifRow = notifInsert.rows[0]!;
    }

    const unreadRes = await this.pool.query<{ cnt: string }>(
      `SELECT count(*)::text AS cnt
       FROM public.device_notifications
       WHERE canonical_device_id = $1 AND is_read = false`,
      [item.canonical_device_id],
    );
    const unreadCount = Number(unreadRes.rows[0]?.cnt ?? 1);

    const pushPayload = JSON.stringify({
      notification_id: notifRow.id,
      queue_id: item.id,
      device_id: item.canonical_device_id,
      title: item.title,
      body: item.body,
      url: item.target_url,
      icon: item.icon_url || '/icons/icon-192.png',
      tag: item.offer_id ? `offer-${item.offer_id}` : `push-${notifRow.id}`,
      unread_count: unreadCount,
      source: item.source,
      created_at: notifRow.created_at,
    });

    const pushOptions = {
      TTL: 86_400,
      urgency: 'high' as const,
    };

    // 5. Fan-out Web Push VAPID de alta prioridad (TTL 24h + urgency high) hacia todos los contratos activos
    let deliveredCount = 0;
    let expiredCount = 0;
    let lastErrMessage = '';
    let lastStatusCode = 0;

    for (const contract of activeContracts) {
      try {
        await webpush.sendNotification(
          {
            endpoint: contract.endpoint,
            keys: { p256dh: contract.p256dh!, auth: contract.auth! },
          },
          pushPayload,
          pushOptions,
        );
        deliveredCount += 1;
        await this.pool.query(
          `UPDATE public.device_push_contracts
           SET last_success_at = now(), last_error = NULL, updated_at = now()
           WHERE id = $1`,
          [contract.id],
        );
      } catch (err: unknown) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        const errMessage = err instanceof Error ? err.message : `HTTP ${statusCode || 'error'}`;
        lastStatusCode = statusCode;
        lastErrMessage = errMessage;
        const isExpired = statusCode === 404 || statusCode === 410;

        if (isExpired) {
          expiredCount += 1;
          await this.pool.query(
            `UPDATE public.device_push_contracts
             SET status = 'expired', last_error = $2, updated_at = now()
             WHERE id = $1`,
            [contract.id, errMessage.slice(0, 240)],
          );
        } else {
          await this.pool.query(
            `UPDATE public.device_push_contracts
             SET last_error = $2, updated_at = now()
             WHERE id = $1`,
            [contract.id, errMessage.slice(0, 240)],
          );
        }
      }
    }

    if (deliveredCount > 0) {
      await this.pool.query(
        `UPDATE public.push_delivery_queue
         SET status = 'sent',
             sent_at = COALESCE(sent_at, now()),
             last_error = NULL,
             reason = $2,
             updated_at = now()
         WHERE id = $1`,
        [
          item.id,
          deliveredCount > 1
            ? `Enviada por Web Push VAPID a ${deliveredCount} contratos activos`
            : 'Enviada por Web Push VAPID (FCM/APNs/WNS)',
        ],
      );

      await this.pool.query(
        `UPDATE public.device_notifications
         SET delivery_status = 'sent'
         WHERE id = $1 AND delivery_status = 'failed'`,
        [notifRow.id],
      );

      // 6. Emitir por WebSocket si el cliente está conectado en primer plano
      this.wsHub.sendToDevice(item.canonical_device_id, {
        type: 'notification.new',
        payload: {
          id: notifRow.id,
          queue_id: item.id,
          title: item.title,
          body: item.body,
          target_url: item.target_url,
          source: item.source,
          block_label: item.block_label,
          business_id: item.business_id,
          offer_id: item.offer_id,
          is_read: false,
          created_at: notifRow.created_at,
          unread_count: unreadCount,
        },
      });
    } else {
      const allExpired = expiredCount === activeContracts.length;

      if (!allExpired && !isFinalAttempt) {
        // Error transitorio (5xx/red): dejar registro para backoff exponencial de BullMQ
        await this.pool.query(
          `UPDATE public.push_delivery_queue
           SET status = 'queued',
               last_error = $2,
               reason = $3,
               scheduled_after = now() + interval '1 minute',
               updated_at = now()
           WHERE id = $1`,
          [
            item.id,
            lastErrMessage.slice(0, 240),
            `Reintentando envío Push (${lastStatusCode || 'red'}): ${lastErrMessage.slice(0, 120)}`,
          ],
        );
        this.wsHub.broadcastToAdmins({
          type: 'monitor.queue_updated',
          payload: { queue_id: item.id, device_id: item.canonical_device_id },
        });
        throw new Error(lastErrMessage || 'Error transitorio Web Push');
      }

      await this.pool.query(
        `UPDATE public.push_delivery_queue
         SET status = $2,
             last_error = $3,
             reason = $4,
             updated_at = now()
         WHERE id = $1`,
        [
          item.id,
          allExpired ? 'expired' : 'failed',
          lastErrMessage.slice(0, 240),
          allExpired
            ? 'Suscripción Push expirada (404/410)'
            : `Error al entregar Push: ${lastErrMessage.slice(0, 140)}`,
        ],
      );

      await this.pool.query(
        `UPDATE public.device_notifications
         SET delivery_status = 'failed'
         WHERE id = $1`,
        [notifRow.id],
      );
    }

    this.wsHub.broadcastToAdmins({
      type: 'monitor.queue_updated',
      payload: { queue_id: item.id, device_id: item.canonical_device_id },
    });
  }

  async close(): Promise<void> {
    clearInterval(this.sweepTimer);
    await this.zoneWorker.close();
    await this.deviceWorker.close();
    await this.zoneQueue.close();
    await this.deviceQueue.close();
  }
}
