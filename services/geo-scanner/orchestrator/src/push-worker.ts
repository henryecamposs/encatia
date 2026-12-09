// Fecha y hora: 2026-12-06 17:25:00-04:00 (America/Caracas)
// Worker BullMQ + Web Push VAPID en VPS Linveo con:
// - Emparejamiento estricto por afinidad (match_push_audience_rpc: cuadra/cercanía, sector, comercio, favoritos)
// - Ventana silenciosa 21:00-07:30 UTC-4
// - Límite 2 push promocionales/día por dispositivo + cooldown 6h por comercio
// - Endpoints de previsualización, campañas, disparo automático y prueba por dispositivo
import type { FastifyInstance } from 'fastify';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Redis } from 'ioredis';
import { Queue, Worker } from 'bullmq';

export interface PushJobPayload {
  deviceId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  title: string;
  body: string;
  url: string;
  tag?: string;
  category: 'promo' | 'favorite' | 'expiring_coupon' | 'merchant_alert' | 'test';
  campaignId?: string | null;
  businessId?: string | null;
  offerId?: string | null;
  queueItemId?: string | null;
  force?: boolean;
}

export function isCaracasQuietHours(now = new Date()): boolean {
  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Caracas',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
  const [hStr, mStr] = hourStr.split(':');
  const minutes = Number(hStr) * 60 + Number(mStr);
  return minutes >= 21 * 60 || minutes < 7 * 60 + 30;
}

export function registerPushWorkerAndRoutes(params: {
  app: FastifyInstance;
  supabase: SupabaseClient;
  redis: Redis;
}) {
  const { app, supabase, redis } = params;
  const vapidPublicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const vapidPrivateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const vapidSubject = (process.env.VAPID_SUBJECT || 'mailto:ventas@esmasbarato.com').trim();

  const pushQueue = new Queue<PushJobPayload>('push-dispatch', { connection: redis });

  const worker = new Worker<PushJobPayload>(
    'push-dispatch',
    async (job) => {
      const data = job.data;
      if (!vapidPublicKey || !vapidPrivateKey) {
        return;
      }

      const isTest = data.category === 'test' || Boolean(data.force);

      // Guardrail 0: Evitar duplicar exactamente la misma oferta al mismo dispositivo
      if (!isTest && data.offerId) {
        const { count: dupCount } = await supabase
          .from('push_dispatch_logs')
          .select('*', { count: 'exact', head: true })
          .eq('device_id', data.deviceId)
          .eq('offer_id', data.offerId)
          .eq('status', 'sent');
        if ((dupCount ?? 0) >= 1) {
          if (data.queueItemId) {
            await supabase
              .from('block_offer_delivery_queue')
              .update({
                status: 'sent',
                reason: 'Ya enviada previamente a este dispositivo',
                updated_at: new Date().toISOString(),
              })
              .eq('id', data.queueItemId);
          }
          return;
        }
      }

      if (!isTest && data.category === 'promo' && isCaracasQuietHours()) {
        if (data.queueItemId) {
          await supabase
            .from('block_offer_delivery_queue')
            .update({
              status: 'deferred_quiet_hours',
              reason: 'Diferida por horario silencioso (21:00–07:30 VET)',
              scheduled_after: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('id', data.queueItemId);
        } else {
          await pushQueue.add('deferred-promo', data, { delay: 60 * 60 * 1000 });
        }
        return;
      }

      // Guardrail 1: Límite 2 push promocionales diarios por dispositivo visitante
      if (!isTest && data.category === 'promo') {
        const sinceDayIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
        const { count } = await supabase
          .from('push_dispatch_logs')
          .select('*', { count: 'exact', head: true })
          .eq('device_id', data.deviceId)
          .eq('category', 'promo')
          .eq('status', 'sent')
          .gte('sent_at', sinceDayIso);
        if ((count ?? 0) >= 2) {
          if (data.queueItemId) {
            await supabase
              .from('block_offer_delivery_queue')
              .update({
                status: 'deferred_daily_cap',
                reason: 'Diferida: límite diario de 2 ofertas cada 24h alcanzado',
                scheduled_after: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
                updated_at: new Date().toISOString(),
              })
              .eq('id', data.queueItemId);
          }
          return;
        }
      }

      // Guardrail 2: Cooldown de 6 horas por mismo comercio
      if (!isTest && data.businessId && data.category === 'promo') {
        const since6hIso = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
        const { count } = await supabase
          .from('push_dispatch_logs')
          .select('*', { count: 'exact', head: true })
          .eq('device_id', data.deviceId)
          .eq('business_id', data.businessId)
          .eq('status', 'sent')
          .gte('sent_at', since6hIso);
        if ((count ?? 0) >= 1) {
          if (data.queueItemId) {
            await supabase
              .from('block_offer_delivery_queue')
              .update({
                status: 'deferred_business_cooldown',
                reason: 'Diferida: descanso de 6h para el mismo comercio',
                scheduled_after: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
                updated_at: new Date().toISOString(),
              })
              .eq('id', data.queueItemId);
          }
          return;
        }
      }

      const webpush = await import('web-push');
      webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

      try {
        await webpush.sendNotification(
          {
            endpoint: data.endpoint,
            keys: { p256dh: data.p256dh, auth: data.auth },
          },
          JSON.stringify({
            title: data.title,
            body: data.body,
            url: data.url,
            tag: data.tag || 'esmasbarato-push',
          }),
        );

        await supabase.from('push_dispatch_logs').insert({
          device_id: data.deviceId,
          campaign_id: data.campaignId ?? null,
          business_id: data.businessId ?? null,
          offer_id: data.offerId ?? null,
          category: data.category,
          title: data.title,
          body: data.body,
          status: 'sent',
        });

        if (data.queueItemId) {
          await supabase
            .from('block_offer_delivery_queue')
            .update({
              status: 'sent',
              reason: 'Enviada por Web Push VAPID',
              sent_at: new Date().toISOString(),
              last_error: null,
              updated_at: new Date().toISOString(),
            })
            .eq('id', data.queueItemId);
        }

        if (data.campaignId) {
          const { data: camp } = await supabase
            .from('push_campaigns')
            .select('sent_count')
            .eq('id', data.campaignId)
            .single();
          await supabase
            .from('push_campaigns')
            .update({
              sent_count: Number(camp?.sent_count ?? 0) + 1,
              status: 'completed',
            })
            .eq('id', data.campaignId);
        }
      } catch (err: unknown) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        const logStatus = statusCode === 404 || statusCode === 410 ? 'expired' : 'failed';
        if (logStatus === 'expired') {
          await supabase
            .from('notification_subscriptions')
            .update({ is_active: false })
            .eq('device_id', data.deviceId);
        }
        await supabase.from('push_dispatch_logs').insert({
          device_id: data.deviceId,
          campaign_id: data.campaignId ?? null,
          business_id: data.businessId ?? null,
          offer_id: data.offerId ?? null,
          category: data.category,
          title: data.title,
          body: data.body,
          status: logStatus,
        });

        if (data.queueItemId) {
          const errMessage = err instanceof Error ? err.message : `HTTP ${statusCode || 'error'}`;
          await supabase
            .from('block_offer_delivery_queue')
            .update({
              status: logStatus === 'expired' ? 'expired' : 'failed',
              last_error: errMessage.slice(0, 240),
              reason:
                logStatus === 'expired'
                  ? 'Suscripción push expirada (404/410)'
                  : `Error temporal al enviar Push: ${errMessage.slice(0, 120)}`,
              updated_at: new Date().toISOString(),
            })
            .eq('id', data.queueItemId);
        }

        if (data.campaignId) {
          const { data: camp } = await supabase
            .from('push_campaigns')
            .select('failed_count')
            .eq('id', data.campaignId)
            .single();
          await supabase
            .from('push_campaigns')
            .update({
              failed_count: Number(camp?.failed_count ?? 0) + 1,
            })
            .eq('id', data.campaignId);
        }
      }
    },
    { connection: redis, concurrency: 4 },
  );

  // 1. Previsualizar cuántos dispositivos tienen afinidad real (cuadra/sector/comercio/favorito)
  app.post('/push/preview-audience', async (req, reply) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const { data, error } = await supabase.rpc('match_push_audience_rpc', {
      p_payload: body,
    });
    if (error) {
      return reply.code(500).send({ error: error.message });
    }
    const parsed = data as { matched_count?: number } | null;
    return { ok: true, matched_count: Number(parsed?.matched_count ?? 0) };
  });

  // 2. Crear campaña push y encolar estrictamente a audiencia con afinidad real
  app.post('/push/campaign', async (req, reply) => {
    const body = req.body as {
      title: string;
      body: string;
      url?: string;
      category?: PushJobPayload['category'];
      zone_id?: string | null;
      sector_slug?: string | null;
      block_id?: string | null;
      business_id?: string | null;
      offer_id?: string | null;
      latitude?: number | null;
      longitude?: number | null;
      radius_m?: number;
      created_by?: string;
    };

    if (!body?.title?.trim() || !body?.body?.trim()) {
      return reply.code(400).send({ error: 'title y body son requeridos' });
    }

    const { data: matchData, error: matchErr } = await supabase.rpc('match_push_audience_rpc', {
      p_payload: {
        zone_id: body.zone_id ?? null,
        sector_slug: body.sector_slug ?? null,
        block_id: body.block_id ?? null,
        business_id: body.business_id ?? null,
        offer_id: body.offer_id ?? null,
        latitude: body.latitude ?? null,
        longitude: body.longitude ?? null,
        radius_m: body.radius_m ?? 500,
      },
    });
    if (matchErr) {
      return reply.code(500).send({ error: matchErr.message });
    }

    const parsed = matchData as {
      matched_count?: number;
      audience?: Array<{
        device_id: string;
        push_endpoint: string;
        push_p256dh: string;
        push_auth: string;
      }>;
    } | null;

    const audience = parsed?.audience ?? [];
    const matchedCount = Number(parsed?.matched_count ?? audience.length);

    const { data: campaign, error: campErr } = await supabase
      .from('push_campaigns')
      .insert({
        title: body.title.trim(),
        body: body.body.trim(),
        target_url: body.url || '/',
        category: body.category || 'promo',
        zone_id: body.zone_id ?? null,
        sector_slug: body.sector_slug ?? null,
        block_id: body.block_id ?? null,
        business_id: body.business_id ?? null,
        offer_id: body.offer_id ?? null,
        radius_m: body.radius_m ?? 500,
        matched_count: matchedCount,
        enqueued_count: audience.length,
        status: audience.length > 0 ? 'queued' : 'completed',
        created_by: body.created_by || 'admin',
      })
      .select('*')
      .single();

    if (campErr) {
      return reply.code(500).send({ error: campErr.message });
    }

    for (const sub of audience) {
      await pushQueue.add('push-campaign-item', {
        deviceId: sub.device_id,
        endpoint: sub.push_endpoint,
        p256dh: sub.push_p256dh,
        auth: sub.push_auth,
        title: body.title.trim(),
        body: body.body.trim(),
        url: body.url || '/',
        category: body.category || 'promo',
        campaignId: campaign.id,
        businessId: body.business_id ?? null,
        offerId: body.offer_id ?? null,
      });
    }

    return {
      ok: true,
      campaign_id: campaign.id,
      matched_count: matchedCount,
      enqueued: audience.length,
    };
  });

  // 3. Prueba inmediata hacia un device_id específico
  app.post('/push/test-device', async (req, reply) => {
    const body = req.body as { device_id?: string; title?: string; body?: string; url?: string };
    const deviceId = body?.device_id?.trim();
    if (!deviceId) {
      return reply.code(400).send({ error: 'device_id requerido' });
    }

    const { data: sub, error } = await supabase
      .from('notification_subscriptions')
      .select('device_id, push_endpoint, push_p256dh, push_auth')
      .eq('device_id', deviceId)
      .eq('is_active', true)
      .single();

    if (error || !sub?.push_endpoint || !sub?.push_p256dh || !sub?.push_auth) {
      return reply
        .code(404)
        .send({ error: 'Este dispositivo no tiene una suscripción Web Push VAPID activa todavía.' });
    }

    await pushQueue.add('push-test', {
      deviceId: sub.device_id,
      endpoint: sub.push_endpoint,
      p256dh: sub.push_p256dh,
      auth: sub.push_auth,
      title: body.title?.trim() || '🔔 Prueba Push · esmasbarato.com',
      body:
        body.body?.trim() ||
        '¡Tu dispositivo ya recibe alertas push reales de ofertas en tus cuadras y comercios visitados!',
      url: body.url || '/',
      category: 'test',
    });

    return { ok: true, enqueued: 1 };
  });

  // 4. Endpoint /push/trigger (compatibilidad + alerta directa a comerciante o audiencia afín)
  app.post('/push/trigger', async (req, reply) => {
    const body = req.body as {
      zone_id?: string;
      sector_slug?: string;
      block_id?: string;
      business_id?: string;
      offer_id?: string;
      title: string;
      body: string;
      url?: string;
      category?: PushJobPayload['category'];
      target_role?: 'visitor' | 'merchant';
    };

    if (!body?.title || !body?.body) {
      return reply.code(400).send({ error: 'title y body son requeridos' });
    }

    if (body.target_role === 'merchant' && body.business_id) {
      const { data: subs } = await supabase
        .from('notification_subscriptions')
        .select('device_id, push_endpoint, push_p256dh, push_auth')
        .eq('opted_in', true)
        .eq('is_active', true)
        .eq('subscriber_role', 'merchant')
        .eq('merchant_business_id', body.business_id)
        .not('push_endpoint', 'is', null)
        .limit(20);

      let enqueued = 0;
      for (const sub of subs ?? []) {
        if (!sub.push_endpoint || !sub.push_p256dh || !sub.push_auth) continue;
        await pushQueue.add('push-merchant', {
          deviceId: sub.device_id,
          endpoint: sub.push_endpoint,
          p256dh: sub.push_p256dh,
          auth: sub.push_auth,
          title: body.title,
          body: body.body,
          url: body.url || '/mi-negocio',
          category: 'merchant_alert',
          businessId: body.business_id,
          offerId: body.offer_id ?? null,
        });
        enqueued += 1;
      }
      return { ok: true, enqueued };
    }

    // Para visitantes: siempre usar emparejamiento estricto por afinidad
    const { data: matchData } = await supabase.rpc('match_push_audience_rpc', {
      p_payload: {
        zone_id: body.zone_id ?? null,
        sector_slug: body.sector_slug ?? null,
        block_id: body.block_id ?? null,
        business_id: body.business_id ?? null,
      },
    });
    const parsed = matchData as {
      audience?: Array<{
        device_id: string;
        push_endpoint: string;
        push_p256dh: string;
        push_auth: string;
      }>;
    } | null;

    let enqueued = 0;
    for (const sub of parsed?.audience ?? []) {
      await pushQueue.add('push-affinity', {
        deviceId: sub.device_id,
        endpoint: sub.push_endpoint,
        p256dh: sub.push_p256dh,
        auth: sub.push_auth,
        title: body.title,
        body: body.body,
        url: body.url || '/',
        category: body.category || 'promo',
        businessId: body.business_id ?? null,
        offerId: body.offer_id ?? null,
      });
      enqueued += 1;
    }

    return { ok: true, enqueued };
  });

  // Helper: procesar cola persistente de ofertas por cuadra (block_offer_delivery_queue)
  const processPendingBlockOfferQueue = async (opts?: {
    queueId?: string;
    deviceId?: string;
    force?: boolean;
  }): Promise<{
    scanned: number;
    dispatched_vapid: number;
    deferred: number;
    awaiting_in_app: number;
    expired: number;
  }> => {
    const nowIso = new Date().toISOString();
    let query = supabase
      .from('block_offer_delivery_queue')
      .select(
        'id, device_id, offer_id, business_id, block_label, status, scheduled_after, attempts, offers(id, title, badge_label, is_active, moderation_status, expires_at), businesses(id, name, slug)',
      )
      .in('status', [
        'queued',
        'deferred_quiet_hours',
        'deferred_daily_cap',
        'deferred_business_cooldown',
        ...(opts?.force ? ['failed'] : []),
      ])
      .order('created_at', { ascending: true })
      .limit(opts?.queueId ? 1 : 50);

    if (opts?.queueId) {
      query = query.eq('id', opts.queueId);
    }
    if (opts?.deviceId) {
      query = query.eq('device_id', opts.deviceId);
    }
    if (!opts?.force) {
      query = query.lte('scheduled_after', nowIso);
    }

    const { data: rows, error } = await query;
    if (error || !rows) {
      return { scanned: 0, dispatched_vapid: 0, deferred: 0, awaiting_in_app: 0, expired: 0 };
    }

    let dispatchedVapid = 0;
    let deferred = 0;
    let awaitingInApp = 0;
    let expired = 0;

    for (const raw of rows as Array<Record<string, unknown>>) {
      const offerObj = Array.isArray(raw.offers)
        ? (raw.offers[0] as Record<string, unknown> | undefined)
        : (raw.offers as Record<string, unknown> | null);
      const bizObj = Array.isArray(raw.businesses)
        ? (raw.businesses[0] as Record<string, unknown> | undefined)
        : (raw.businesses as Record<string, unknown> | null);

      const offerActive =
        Boolean(offerObj?.is_active) &&
        offerObj?.moderation_status === 'approved' &&
        typeof offerObj?.expires_at === 'string' &&
        Date.parse(offerObj.expires_at) > Date.now();

      if (!offerObj || !bizObj || !offerActive) {
        await supabase
          .from('block_offer_delivery_queue')
          .update({
            status: 'expired',
            reason: 'Oferta vencida, pausada o no aprobada',
            updated_at: nowIso,
          })
          .eq('id', String(raw.id));
        expired += 1;
        continue;
      }

      if (!opts?.force) {
        const { data: ruleData } = await supabase.rpc('evaluate_promo_delivery_rules', {
          p_device_id: String(raw.device_id),
          p_business_id: String(raw.business_id),
        });
        const rule = ruleData as {
          allowed?: boolean;
          status?: string;
          reason?: string;
          scheduled_after?: string;
        } | null;

        if (rule && rule.allowed === false) {
          await supabase
            .from('block_offer_delivery_queue')
            .update({
              status: rule.status || 'deferred_daily_cap',
              reason: rule.reason || 'Diferida por reglas anti-spam',
              scheduled_after: rule.scheduled_after || new Date(Date.now() + 60 * 60 * 1000).toISOString(),
              updated_at: nowIso,
            })
            .eq('id', String(raw.id));
          deferred += 1;
          continue;
        }
      }

      const { data: sub } = await supabase
        .from('notification_subscriptions')
        .select('device_id, push_endpoint, push_p256dh, push_auth')
        .eq('device_id', String(raw.device_id))
        .eq('opted_in', true)
        .eq('is_active', true)
        .not('push_endpoint', 'is', null)
        .maybeSingle();

      if (!sub?.push_endpoint || !sub?.push_p256dh || !sub?.push_auth) {
        await supabase
          .from('block_offer_delivery_queue')
          .update({
            status: 'queued',
            reason: 'Sin Web Push VAPID activo; se entregará en la app / campanita al navegar',
            updated_at: nowIso,
          })
          .eq('id', String(raw.id));
        awaitingInApp += 1;
        continue;
      }

      await supabase
        .from('block_offer_delivery_queue')
        .update({
          attempts: Number(raw.attempts ?? 0) + 1,
          updated_at: nowIso,
        })
        .eq('id', String(raw.id));

      const blockLabel = raw.block_label ? ` en ${String(raw.block_label)}` : '';
      const badge = String(offerObj.badge_label || 'OFERTA');
      const offerTitle = String(offerObj.title || 'Promoción activa');
      const bizName = String(bizObj.name || 'Comercio local');
      const bizSlug = String(bizObj.slug || '');

      await pushQueue.add('push-block-offer', {
        deviceId: String(raw.device_id),
        endpoint: String(sub.push_endpoint),
        p256dh: String(sub.push_p256dh),
        auth: String(sub.push_auth),
        title: `🔥 ${badge} · ${bizName}`,
        body: `${offerTitle}${blockLabel}`,
        url: bizSlug ? `/comercio/${bizSlug}?src=radar_gps` : '/',
        tag: `offer-${String(raw.offer_id)}`,
        category: 'promo',
        businessId: String(raw.business_id),
        offerId: String(raw.offer_id),
        queueItemId: String(raw.id),
        force: Boolean(opts?.force),
      });
      dispatchedVapid += 1;
    }

    return {
      scanned: rows.length,
      dispatched_vapid: dispatchedVapid,
      deferred,
      awaiting_in_app: awaitingInApp,
      expired,
    };
  };

  // 5. Sincronizar visita GPS a una cuadra y despachar al instante ofertas elegibles
  app.post('/push/sync-block-visit', async (req, reply) => {
    const body = (req.body || {}) as {
      device_id?: string;
      latitude?: number;
      longitude?: number;
      radius_m?: number;
      visit_source?: string;
    };
    if (!body.device_id || typeof body.latitude !== 'number' || typeof body.longitude !== 'number') {
      return reply.code(400).send({ error: 'device_id, latitude y longitude son requeridos' });
    }
    const { data, error } = await supabase.rpc('sync_device_block_offers_rpc', {
      p_payload: {
        device_id: body.device_id,
        latitude: body.latitude,
        longitude: body.longitude,
        radius_m: body.radius_m ?? 500,
        visit_source: body.visit_source ?? 'radar_gps',
      },
    });
    if (error) {
      return reply.code(500).send({ error: error.message });
    }
    const dispatch = await processPendingBlockOfferQueue({
      deviceId: body.device_id,
      force: false,
    });
    return { ok: true, ...(data as Record<string, unknown>), dispatch };
  });

  // 6. Encolar una oferta aprobada para todos los visitantes de su cuadra/cercanía y despachar
  app.post('/push/enqueue-offer-visitors', async (req, reply) => {
    const body = (req.body || {}) as {
      offer_id?: string;
      radius_m?: number;
      trigger_source?: string;
    };
    if (!body.offer_id) {
      return reply.code(400).send({ error: 'offer_id es requerido' });
    }
    const { data, error } = await supabase.rpc('enqueue_block_offer_for_visitors_rpc', {
      p_offer_id: body.offer_id,
      p_radius_m: body.radius_m ?? 500,
      p_trigger_source: body.trigger_source ?? 'offer_approved',
    });
    if (error) {
      return reply.code(500).send({ error: error.message });
    }
    const dispatch = await processPendingBlockOfferQueue({ force: false });
    return { ok: true, ...(data as Record<string, unknown>), dispatch };
  });

  // 7. Procesar manualmente la cola pendiente desde /admin (toda la cola o un ítem específico)
  app.post('/push/process-block-queue', async (req) => {
    const body = (req.body || {}) as {
      queue_id?: string;
      device_id?: string;
      force?: boolean;
    };
    const dispatch = await processPendingBlockOfferQueue({
      queueId: body.queue_id,
      deviceId: body.device_id,
      force: Boolean(body.force),
    });
    return { ok: true, ...dispatch };
  });

  // Reprocesamiento automático cada 60s para liberar ofertas diferidas al cumplir horario/cooldown
  const queueSweepTimer = setInterval(() => {
    void processPendingBlockOfferQueue({ force: false }).catch(() => {
      // silencioso para no tumbar el proceso ante error transitorio
    });
  }, 60_000);
  queueSweepTimer.unref?.();

  return { pushQueue, worker };
}
