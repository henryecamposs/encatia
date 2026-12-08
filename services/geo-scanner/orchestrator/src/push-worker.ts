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

      const isTest = data.category === 'test';

      if (!isTest && data.category === 'promo' && isCaracasQuietHours()) {
        await pushQueue.add('deferred-promo', data, { delay: 60 * 60 * 1000 });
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

  return { pushQueue, worker };
}
