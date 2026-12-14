// Fecha y hora: 2026-12-09 17:24:43-04:00 (America/Caracas)
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Pool } from 'pg';
import { z } from 'zod';
import { PUSH_ENGINE_CONFIG } from './config.js';
import type { PushQueueEngine } from './queues.js';
import {
  hashPushEndpoint,
  parseDeviceLabel,
  verifySupabaseJwt,
  type PushEngineSettingsRow,
} from './rules.js';
import type { PushWsHub, WsLike } from './ws-hub.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const signContractSchema = z.object({
  device_id: z.string().min(6).max(128),
  origin: z.string().min(4).max(240).optional(),
  channel_type: z.enum(['web_push_vapid', 'fcm_native', 'apns_native']).default('web_push_vapid'),
  subscription: z.object({
    endpoint: z.string().min(10).max(2048),
    p256dh: z.string().min(10).max(512).optional(),
    auth: z.string().min(6).max(256).optional(),
    native_token: z.string().min(10).max(2048).optional(),
  }),
  preferred_zone_id: z.string().nullable().optional(),
  preferred_sector_slug: z.string().nullable().optional(),
  subscriber_role: z.enum(['visitor', 'merchant', 'admin']).default('visitor'),
  merchant_business_id: z.string().nullable().optional(),
  favorites: z.array(z.string()).max(200).optional(),
  device_meta: z.record(z.unknown()).optional(),
});

const locationPingSchema = z.object({
  device_id: z.string().min(6).max(128),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy_m: z.number().min(0).max(50000).optional(),
  radius_m: z.number().int().min(100).max(2000).optional(),
  source: z.string().max(40).optional(),
});

const sendSectorSchema = z.object({
  zone_id: z.string().min(1),
  sector_slug: z.string().nullable().optional(),
  block_id: z.string().uuid().nullable().optional(),
  business_id: z.string().uuid().nullable().optional(),
  offer_id: z.string().uuid().nullable().optional(),
  title: z.string().min(3).max(100),
  body: z.string().min(4).max(260),
  target_url: z.string().min(1).max(300).default('/'),
  force_override: z.boolean().default(false),
});

const sendDeviceSchema = z.object({
  device_id: z.string().min(6).max(128),
  business_id: z.string().uuid().nullable().optional(),
  offer_id: z.string().uuid().nullable().optional(),
  title: z.string().min(3).max(100),
  body: z.string().min(4).max(260),
  target_url: z.string().min(1).max(300).default('/'),
  force_override: z.boolean().default(true),
});

const settingsSchema = z.object({
  gps_interval_minutes: z.number().int().min(1).max(60),
  max_daily_per_business: z.number().int().min(1).max(10),
  business_cooldown_hours: z.number().int().min(1).max(24),
  max_daily_global_per_device: z.number().int().min(1).max(50),
  quiet_hours_enabled: z.boolean(),
  quiet_start_hour: z.number().int().min(0).max(23),
  quiet_start_minute: z.number().int().min(0).max(59),
  quiet_end_hour: z.number().int().min(0).max(23),
  quiet_end_minute: z.number().int().min(0).max(59),
  default_radius_m: z.number().int().min(100).max(2000),
  zone_rate_limit_per_min: z.number().int().min(1).max(500),
});

async function getEngineSettings(pool: Pool): Promise<PushEngineSettingsRow> {
  const res = await pool.query<PushEngineSettingsRow>(
    `SELECT * FROM public.push_engine_settings WHERE id = 'default'`,
  );
  return (
    res.rows[0] ?? {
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
    }
  );
}

const ADMIN_ROLES = new Set(['super_admin', 'admin', 'data_loader']);

async function verifyAdminAccess(
  pool: Pool,
  token: string | undefined,
): Promise<{ authorized: boolean; actor?: string }> {
  const claims = verifySupabaseJwt(token, PUSH_ENGINE_CONFIG.jwtSecret);
  if (!claims) return { authorized: false };
  if (claims.role === 'service_role') {
    return { authorized: true, actor: 'service_role' };
  }
  const metaRole =
    claims.user_metadata?.admin_role || claims.app_metadata?.admin_role || '';
  if (ADMIN_ROLES.has(metaRole)) {
    return { authorized: true, actor: claims.email || claims.sub || metaRole };
  }
  if (!claims.sub) return { authorized: false };
  const adminRes = await pool.query<{ id: string; role: string }>(
    `SELECT id::text AS id, role
     FROM public.profiles
     WHERE id::text = $1
       AND role IN ('super_admin', 'admin', 'data_loader')
     LIMIT 1`,
    [claims.sub],
  );
  if (adminRes.rows.length === 0) return { authorized: false };
  return { authorized: true, actor: claims.email || adminRes.rows[0]!.id };
}

export function registerPushEngineRoutes(params: {
  app: FastifyInstance;
  pool: Pool;
  wsHub: PushWsHub;
  queueEngine: PushQueueEngine;
}): void {
  const { app, pool, wsHub, queueEngine } = params;

  const requireAdmin = async (req: FastifyRequest, reply: FastifyReply) => {
    const authHeader =
      (req.headers.authorization as string | undefined) ||
      ((req.query as Record<string, string | undefined>)?.token ?? undefined);
    const check = await verifyAdminAccess(pool, authHeader);
    if (!check.authorized) {
      return reply.code(401).send({ error: 'Sesión administrativa requerida o expirada.' });
    }
    return check;
  };

  // --------------------------------------------------------------------------
  // Health & Config Pública
  // --------------------------------------------------------------------------
  app.get('/health', async () => {
    await pool.query('SELECT 1');
    const vapidConfigured = Boolean(
      PUSH_ENGINE_CONFIG.vapidPublicKey && PUSH_ENGINE_CONFIG.vapidPrivateKey,
    );
    return {
      ok: true,
      service: 'esmasbarato-push-engine',
      vapid_configured: vapidConfigured,
      online_devices: wsHub.getOnlineDeviceCount(),
      tz: 'America/Caracas',
    };
  });

  app.get('/push/v1/config', async () => {
    const settings = await getEngineSettings(pool);
    const vapidConfigured = Boolean(
      PUSH_ENGINE_CONFIG.vapidPublicKey && PUSH_ENGINE_CONFIG.vapidPrivateKey,
    );
    return {
      ok: true,
      gps_interval_minutes: settings.gps_interval_minutes,
      default_radius_m: settings.default_radius_m,
      quiet_hours_enabled: settings.quiet_hours_enabled,
      vapid_public_key: PUSH_ENGINE_CONFIG.vapidPublicKey || null,
      vapid_configured: vapidConfigured,
    };
  });

  // --------------------------------------------------------------------------
  // WebSocket Bidireccional (Clientes & Operadores Admin)
  // --------------------------------------------------------------------------
  app.get('/push/v1/ws', { websocket: true }, async (socket, req) => {
    const ws = socket as unknown as WsLike;
    const query = (req.query || {}) as {
      device_id?: string;
      role?: string;
      token?: string;
    };
    const role = query.role === 'admin' ? 'admin' : 'client';

    if (role === 'admin') {
      const check = await verifyAdminAccess(pool, query.token);
      if (!check.authorized) {
        ws.close(4401, 'Unauthorized');
        return;
      }
      wsHub.registerAdmin(ws);
      ws.send(
        JSON.stringify({
          type: 'monitor.hello',
          payload: { online_devices: wsHub.getOnlineDeviceCount() },
        }),
      );
      return;
    }

    const deviceId = (query.device_id || '').trim();
    if (deviceId.length < 6) {
      ws.close(4400, 'device_id required');
      return;
    }
    await wsHub.registerClient(deviceId, ws);
    const unreadRes = await pool.query<{ cnt: string }>(
      `SELECT count(*)::text AS cnt
       FROM public.device_notifications
       WHERE canonical_device_id = $1 AND is_read = false`,
      [deviceId],
    );
    ws.send(
      JSON.stringify({
        type: 'client.hello',
        payload: {
          canonical_device_id: deviceId,
          unread_count: Number(unreadRes.rows[0]?.cnt ?? 0),
        },
      }),
    );
  });

  // --------------------------------------------------------------------------
  // 1. Firmar Contrato Push + Unificación Canónica por endpoint_hash
  // --------------------------------------------------------------------------
  app.post('/push/v1/contracts/sign', async (req, reply) => {
    const parsed = signContractSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.issues[0]?.message || 'Payload inválido' });
    }
    const input = parsed.data;
    const validFavorites = (input.favorites ?? []).filter((id) => UUID_REGEX.test(id));
    const safeMerchantBusinessId =
      input.merchant_business_id && UUID_REGEX.test(input.merchant_business_id)
        ? input.merchant_business_id
        : null;
    const endpointHash = hashPushEndpoint(input.subscription.endpoint);
    const ua = String(
      input.device_meta?.user_agent || req.headers['user-agent'] || '',
    ).slice(0, 260);
    const platform = String(input.device_meta?.platform || '').slice(0, 64);
    const { browser, osName, deviceLabel } = parseDeviceLabel(ua, platform);

    const client = await pool.connect();
    let canonicalDeviceId = input.device_id.trim();
    let mergedFrom: string | null = null;
    let contractId = '';

    try {
      await client.query('BEGIN');

      const existingContract = await client.query<{
        id: string;
        canonical_device_id: string;
      }>(
        `SELECT id, canonical_device_id
         FROM public.device_push_contracts
         WHERE endpoint_hash = $1
         LIMIT 1`,
        [endpointHash],
      );

      if (existingContract.rows[0]) {
        const existingCanonical = existingContract.rows[0].canonical_device_id;
        if (existingCanonical !== canonicalDeviceId) {
          mergedFrom = canonicalDeviceId;
          canonicalDeviceId = existingCanonical;
        }
      }

      const safeZone =
        input.preferred_zone_id &&
        (
          await client.query<{ id: string }>(
            `SELECT id FROM public.zones WHERE id = $1 LIMIT 1`,
            [input.preferred_zone_id],
          )
        ).rows[0]
          ? input.preferred_zone_id
          : null;

      await client.query(
        `INSERT INTO public.push_devices (
           id, subscriber_role, merchant_business_id,
           platform, browser, os_name, device_label, user_agent,
           preferred_zone_id, preferred_sector_slug, device_meta,
           last_seen_at, updated_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, now(), now())
         ON CONFLICT (id) DO UPDATE SET
           subscriber_role = COALESCE(EXCLUDED.subscriber_role, public.push_devices.subscriber_role),
           merchant_business_id = COALESCE(EXCLUDED.merchant_business_id, public.push_devices.merchant_business_id),
           platform = COALESCE(NULLIF(EXCLUDED.platform, ''), public.push_devices.platform),
           browser = COALESCE(NULLIF(EXCLUDED.browser, ''), public.push_devices.browser),
           os_name = COALESCE(NULLIF(EXCLUDED.os_name, ''), public.push_devices.os_name),
           device_label = COALESCE(NULLIF(EXCLUDED.device_label, ''), public.push_devices.device_label),
           user_agent = COALESCE(NULLIF(EXCLUDED.user_agent, ''), public.push_devices.user_agent),
           preferred_zone_id = COALESCE(EXCLUDED.preferred_zone_id, public.push_devices.preferred_zone_id),
           preferred_sector_slug = COALESCE(EXCLUDED.preferred_sector_slug, public.push_devices.preferred_sector_slug),
           device_meta = public.push_devices.device_meta || EXCLUDED.device_meta,
           last_seen_at = now(),
           updated_at = now()`,
        [
          canonicalDeviceId,
          input.subscriber_role,
          safeMerchantBusinessId,
          platform || null,
          browser,
          osName,
          deviceLabel,
          ua || null,
          safeZone,
          input.preferred_sector_slug ?? null,
          JSON.stringify(input.device_meta ?? {}),
        ],
      );

      // Si hubo fusión de un alias anterior, migrar favoritos y limpiar el alias duplicado
      if (mergedFrom) {
        await client.query(
          `INSERT INTO public.device_favorites (canonical_device_id, business_id)
           SELECT $1, business_id
           FROM public.device_favorites
           WHERE canonical_device_id = $2
           ON CONFLICT DO NOTHING`,
          [canonicalDeviceId, mergedFrom],
        );
        await client.query(
          `UPDATE public.push_delivery_queue
           SET canonical_device_id = $1
           WHERE canonical_device_id = $2
             AND (offer_id IS NULL OR NOT EXISTS (
               SELECT 1 FROM public.push_delivery_queue q2
               WHERE q2.canonical_device_id = $1 AND q2.offer_id = public.push_delivery_queue.offer_id
             ))`,
          [canonicalDeviceId, mergedFrom],
        );
        await client.query(
          `UPDATE public.device_notifications
           SET canonical_device_id = $1
           WHERE canonical_device_id = $2`,
          [canonicalDeviceId, mergedFrom],
        );
        await client.query(`DELETE FROM public.push_devices WHERE id = $1`, [mergedFrom]);
      }

      const contractRes = await client.query<{ id: string }>(
        `INSERT INTO public.device_push_contracts (
           canonical_device_id, channel_type, origin, endpoint, endpoint_hash,
           p256dh, auth, native_token, status, signed_at, last_error, updated_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active', now(), NULL, now())
         ON CONFLICT (endpoint_hash) DO UPDATE SET
           canonical_device_id = EXCLUDED.canonical_device_id,
           origin = EXCLUDED.origin,
           endpoint = EXCLUDED.endpoint,
           p256dh = COALESCE(EXCLUDED.p256dh, public.device_push_contracts.p256dh),
           auth = COALESCE(EXCLUDED.auth, public.device_push_contracts.auth),
           native_token = COALESCE(EXCLUDED.native_token, public.device_push_contracts.native_token),
           status = 'active',
           last_error = NULL,
           updated_at = now()
         RETURNING id`,
        [
          canonicalDeviceId,
          input.channel_type,
          input.origin || 'https://esmasbarato.com',
          input.subscription.endpoint,
          endpointHash,
          input.subscription.p256dh ?? null,
          input.subscription.auth ?? null,
          input.subscription.native_token ?? null,
        ],
      );
      contractId = contractRes.rows[0]!.id;

      if (validFavorites.length > 0) {
        await client.query(
          `INSERT INTO public.device_favorites (canonical_device_id, business_id)
           SELECT $1, b.id
           FROM public.businesses b
           WHERE b.id = ANY($2::uuid[])
           ON CONFLICT DO NOTHING`,
          [canonicalDeviceId, validFavorites],
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      req.log.error(err, 'Error al firmar contrato Push');
      return reply.code(500).send({ error: 'No se pudo registrar el contrato Push.' });
    } finally {
      client.release();
    }

    const unreadRes = await pool.query<{ cnt: string }>(
      `SELECT count(*)::text AS cnt
       FROM public.device_notifications
       WHERE canonical_device_id = $1 AND is_read = false`,
      [canonicalDeviceId],
    );

    wsHub.broadcastToAdmins({
      type: 'monitor.queue_updated',
      payload: { reason: 'contract_signed', device_id: canonicalDeviceId },
    });

    return {
      ok: true,
      canonical_device_id: canonicalDeviceId,
      merged_from: mergedFrom,
      contract_id: contractId,
      unread_count: Number(unreadRes.rows[0]?.cnt ?? 0),
    };
  });

  // --------------------------------------------------------------------------
  // 1.1 Revocar / Pausar Contrato Push del Dispositivo
  // --------------------------------------------------------------------------
  app.post('/push/v1/contracts/revoke', async (req, reply) => {
    const body = (req.body || {}) as { device_id?: string; endpoint?: string };
    const deviceId = body.device_id?.trim();
    if (!deviceId || deviceId.length < 6) {
      return reply.code(400).send({ error: 'device_id requerido' });
    }

    if (body.endpoint && body.endpoint.trim().length > 10) {
      const endpointHash = hashPushEndpoint(body.endpoint);
      await pool.query(
        `UPDATE public.device_push_contracts
         SET status = 'revoked', updated_at = now()
         WHERE canonical_device_id = $1 AND endpoint_hash = $2 AND status = 'active'`,
        [deviceId, endpointHash],
      );
    } else {
      await pool.query(
        `UPDATE public.device_push_contracts
         SET status = 'revoked', updated_at = now()
         WHERE canonical_device_id = $1 AND status = 'active'`,
        [deviceId],
      );
    }

    wsHub.broadcastToAdmins({
      type: 'monitor.queue_updated',
      payload: { reason: 'contract_revoked', device_id: deviceId },
    });

    return { ok: true, device_id: deviceId };
  });

  // --------------------------------------------------------------------------
  // 2. Sincronizar Favoritos del Dispositivo
  // --------------------------------------------------------------------------
  app.put('/push/v1/devices/:deviceId/favorites', async (req, reply) => {
    const { deviceId } = req.params as { deviceId: string };
    const body = (req.body || {}) as { business_ids?: string[] };
    const businessIds = Array.isArray(body.business_ids)
      ? body.business_ids.filter((id) => typeof id === 'string' && UUID_REGEX.test(id))
      : [];

    const devCheck = await pool.query<{ id: string }>(
      `SELECT id FROM public.push_devices WHERE id = $1`,
      [deviceId],
    );
    if (!devCheck.rows[0]) {
      return reply.code(404).send({ error: 'Dispositivo sin contrato Push registrado' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`DELETE FROM public.device_favorites WHERE canonical_device_id = $1`, [
        deviceId,
      ]);
      if (businessIds.length > 0) {
        await client.query(
          `INSERT INTO public.device_favorites (canonical_device_id, business_id)
           SELECT $1, b.id
           FROM public.businesses b
           WHERE b.id = ANY($2::uuid[])
           ON CONFLICT DO NOTHING`,
          [deviceId, businessIds],
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      req.log.error(err, 'Error sincronizando favoritos');
      return reply.code(500).send({ error: 'Error sincronizando favoritos' });
    } finally {
      client.release();
    }

    return { ok: true, count: businessIds.length };
  });

  // --------------------------------------------------------------------------
  // 3. Ping de Ubicación cada N minutos (Default 3 min) -> Cuadra + Cola Push
  // --------------------------------------------------------------------------
  app.post('/push/v1/location/ping', async (req, reply) => {
    const parsed = locationPingSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.issues[0]?.message || 'GPS inválido' });
    }
    const { device_id, latitude, longitude, radius_m, source } = parsed.data;
    const settings = await getEngineSettings(pool);
    const effectiveRadius = radius_m ?? settings.default_radius_m;

    // Verificar si el dispositivo tiene contrato Push activo
    const contractRes = await pool.query<{ id: string }>(
      `SELECT c.id
       FROM public.device_push_contracts c
       WHERE c.canonical_device_id = $1
         AND c.status = 'active'
       LIMIT 1`,
      [device_id],
    );
    const activeContract = contractRes.rows[0];

    // Resolver cuadra / sector / zona vía PostGIS
    const blockRes = await pool.query<{
      resolve_geo_block_from_coords: {
        block_id: string | null;
        block_code: string | null;
        block_label: string | null;
        zone_id: string | null;
        sector_slug: string | null;
      };
    }>(`SELECT public.resolve_geo_block_from_coords($1, $2)`, [latitude, longitude]);
    const loc = blockRes.rows[0]?.resolve_geo_block_from_coords ?? {
      block_id: null,
      block_code: null,
      block_label: null,
      zone_id: null,
      sector_slug: null,
    };

    // Consultar punto de referencia y ofertas activas cercanas (vía RPC existente para respuesta homogénea)
    const nearbyRes = await pool.query<{
      get_nearby_block_offers_rpc: {
        block: { id: string; code: string; label: string; zone_id?: string | null; sector_slug?: string | null } | null;
        nearest_anchor: { name: string; distance_m: number } | null;
        offers: Array<{
          offer_id: string;
          business_id: string;
          business_name: string;
          business_slug: string;
          offer_title: string;
          discount_label: string;
          distance_m: number;
          block_id?: string | null;
          block_label?: string | null;
          zone_id?: string | null;
          sector_label?: string | null;
        }>;
        checked_at: string;
      };
    }>(`SELECT public.get_nearby_block_offers_rpc($1, $2, $3)`, [
      latitude,
      longitude,
      effectiveRadius,
    ]);
    const nearby = nearbyRes.rows[0]?.get_nearby_block_offers_rpc;

    // Si NO tiene contrato Push firmado, no contamina push_devices ni la cola Push
    if (!activeContract) {
      return {
        ok: true,
        has_contract: false,
        block: nearby?.block ?? null,
        nearest_anchor: nearby?.nearest_anchor ?? null,
        offers: nearby?.offers ?? [],
        checked_at: nearby?.checked_at ?? new Date().toISOString(),
        enqueued_count: 0,
        deferred_count: 0,
      };
    }

    // Actualizar última posición del dispositivo canónico
    await pool.query(
      `UPDATE public.push_devices
       SET last_zone_id = COALESCE($2, last_zone_id),
           last_sector_slug = COALESCE($3, last_sector_slug),
           last_block_id = COALESCE($4::uuid, last_block_id),
           last_block_label = COALESCE($5, last_block_label),
           last_lat = $6,
           last_lng = $7,
           last_geom = ST_SetSRID(ST_MakePoint($7, $6), 4326)::geography,
           last_gps_at = now(),
           last_seen_at = now(),
           updated_at = now()
       WHERE id = $1`,
      [
        device_id,
        loc.zone_id,
        loc.sector_slug,
        loc.block_id,
        loc.block_label,
        latitude,
        longitude,
      ],
    );

    // Registrar también en device_visited_places para historial analítico
    await pool
      .query(
        `SELECT public.record_device_visited_place_rpc($1::jsonb)`,
        [
          JSON.stringify({
            device_id,
            zone_id: loc.zone_id,
            sector_slug: loc.sector_slug,
            block_id: loc.block_id,
            latitude,
            longitude,
            visit_source: source || 'radar_gps',
          }),
        ],
      )
      .catch(() => undefined);

    // Encolar ofertas activas en esa cuadra / radio que este dispositivo no haya recibido nunca
    let enqueuedCount = 0;
    let deferredCount = 0;
    let readyBatch = 0;

    for (const offer of nearby?.offers ?? []) {
      const existsRes = await pool.query<{ id: string }>(
        `SELECT id FROM public.push_delivery_queue
         WHERE canonical_device_id = $1 AND offer_id = $2
         LIMIT 1`,
        [device_id, offer.offer_id],
      );
      if (existsRes.rows[0]) continue;

      const favRes = await pool.query<{ exists: boolean }>(
        `SELECT EXISTS(
           SELECT 1 FROM public.device_favorites
           WHERE canonical_device_id = $1 AND business_id = $2
         ) AS exists`,
        [device_id, offer.business_id],
      );
      const isFav = Boolean(favRes.rows[0]?.exists);
      const priority = isFav ? 10 : 5;
      const itemSource = isFav ? 'favorite_business' : 'block_visit';
      const zoneId = offer.zone_id || loc.zone_id || 'catia';
      const blockLabel = offer.block_label || loc.block_label || 'tu cuadra';

      const ruleRes = await pool.query<{
        evaluate_push_device_rules: {
          allowed: boolean;
          status: string;
          reason: string;
          scheduled_after: string;
        };
      }>(`SELECT public.evaluate_push_device_rules($1, $2, now())`, [
        device_id,
        offer.business_id,
      ]);
      let rule = ruleRes.rows[0]?.evaluate_push_device_rules ?? {
        allowed: true,
        status: 'queued',
        reason: 'Lista para envío inmediato',
        scheduled_after: new Date().toISOString(),
      };

      // Si ya encolamos 1 oferta inmediata en este ping GPS, escalonar adicionales 2h en la cola del dispositivo
      if (rule.allowed && readyBatch >= 1) {
        rule = {
          allowed: false,
          status: 'deferred_daily_cap',
          reason: 'Escalonada en cola del dispositivo para no saturar con múltiples avisos a la vez',
          scheduled_after: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        };
      }

      const insertRes = await pool.query<{ id: string }>(
        `INSERT INTO public.push_delivery_queue (
           canonical_device_id, contract_id, zone_id, sector_slug,
           block_id, block_label, business_id, offer_id,
           source, priority, title, body, target_url,
           status, reason, scheduled_after
         )
         VALUES ($1, $2, $3, $4, $5::uuid, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         ON CONFLICT DO NOTHING
         RETURNING id`,
        [
          device_id,
          activeContract.id,
          zoneId,
          loc.sector_slug || offer.sector_label || null,
          offer.block_id || loc.block_id || null,
          blockLabel,
          offer.business_id,
          offer.offer_id,
          itemSource,
          priority,
          `🔥 ${offer.discount_label} · ${offer.business_name}`,
          `${offer.offer_title} (cerca de ${blockLabel})`,
          `/comercio/${offer.business_slug}?src=radar_gps`,
          rule.status,
          rule.reason,
          rule.scheduled_after,
        ],
      );

      const createdId = insertRes.rows[0]?.id;
      if (createdId) {
        if (rule.allowed) {
          readyBatch += 1;
          enqueuedCount += 1;
          await queueEngine.enqueueQueueItem({
            queueId: createdId,
            zoneId,
            sectorSlug: loc.sector_slug,
            deviceId: device_id,
            priority,
          });
        } else {
          deferredCount += 1;
        }
      }
    }

    if (enqueuedCount > 0 || deferredCount > 0) {
      wsHub.broadcastToAdmins({
        type: 'monitor.queue_updated',
        payload: { reason: 'location_ping', device_id, enqueued_count: enqueuedCount },
      });
    }

    return {
      ok: true,
      has_contract: true,
      block: nearby?.block ?? null,
      nearest_anchor: nearby?.nearest_anchor ?? null,
      offers: nearby?.offers ?? [],
      checked_at: nearby?.checked_at ?? new Date().toISOString(),
      enqueued_count: enqueuedCount,
      deferred_count: deferredCount,
      gps_interval_minutes: settings.gps_interval_minutes,
    };
  });

  // --------------------------------------------------------------------------
  // 4. Evento al aprobar oferta -> Fan-out Favoritos (P10) + Cuadra (P5) + Suscriptores Zona (P3)
  // --------------------------------------------------------------------------
  app.post('/push/v1/events/offer-approved', async (req, reply) => {
    const auth = await requireAdmin(req, reply);
    if (!auth || !('authorized' in auth)) return;

    const body = (req.body || {}) as { offer_id?: string; radius_m?: number };
    const offerId = body.offer_id?.trim();
    if (!offerId) {
      return reply.code(400).send({ error: 'offer_id es requerido' });
    }

    const offerRes = await pool.query<{
      offer_id: string;
      offer_title: string;
      badge_label: string;
      business_id: string;
      business_name: string;
      business_slug: string;
      zone_id: string;
      sector: string;
      block_id: string | null;
      block_label: string | null;
      latitude: number | null;
      longitude: number | null;
    }>(
      `SELECT
         o.id AS offer_id, o.title AS offer_title, o.badge_label,
         b.id AS business_id, b.name AS business_name, b.slug AS business_slug,
         b.zone_id, b.sector, b.block_id::text AS block_id,
         COALESCE(gb.label, b.landmark_reference) AS block_label,
         b.latitude, b.longitude
       FROM public.offers o
       JOIN public.businesses b ON b.id = o.business_id
       LEFT JOIN public.geo_blocks gb ON gb.id = b.block_id
       WHERE o.id = $1
         AND o.is_active = true
         AND o.moderation_status = 'approved'
         AND o.expires_at > now()`,
      [offerId],
    );

    const offer = offerRes.rows[0];
    if (!offer) {
      return reply.code(404).send({ error: 'Oferta no encontrada o no aprobada' });
    }

    const settings = await getEngineSettings(pool);
    const radiusM = body.radius_m ?? settings.default_radius_m;

    // Audiencia combinada con contrato activo:
    // P10 Favoritos + P5 Cuadra/Radio/Historial + P3 Suscriptores de la Zona (solo dieron clic en aceptar)
    const audienceRes = await pool.query<{
      canonical_device_id: string;
      contract_id: string;
      source: string;
      priority: number;
    }>(
      `WITH candidates AS (
         SELECT
           d.id AS canonical_device_id,
           c.id AS contract_id,
           'favorite_business'::text AS source,
           10::smallint AS priority
         FROM public.device_favorites df
         JOIN public.push_devices d ON d.id = df.canonical_device_id
         JOIN public.device_push_contracts c ON c.canonical_device_id = d.id AND c.status = 'active'
         WHERE df.business_id = $1

         UNION ALL

         SELECT
           d.id AS canonical_device_id,
           c.id AS contract_id,
           'offer_approved'::text AS source,
           5::smallint AS priority
         FROM public.push_devices d
         JOIN public.device_push_contracts c ON c.canonical_device_id = d.id AND c.status = 'active'
         WHERE ($2::text IS NOT NULL AND d.last_block_id::text = $2)
            OR (
              $3::double precision IS NOT NULL AND $4::double precision IS NOT NULL AND d.last_geom IS NOT NULL
              AND ST_DWithin(
                d.last_geom,
                ST_SetSRID(ST_MakePoint($4, $3), 4326)::geography,
                $5
              )
            )
            OR EXISTS (
              SELECT 1 FROM public.device_visited_places dvp
              WHERE dvp.device_id = d.id
                AND dvp.last_visited_at >= now() - interval '30 days'
                AND (
                  dvp.business_id = $1
                  OR ($2::text IS NOT NULL AND dvp.block_id = $2)
                  OR ($3::double precision IS NOT NULL AND $4::double precision IS NOT NULL AND dvp.geom IS NOT NULL
                      AND ST_DWithin(dvp.geom, ST_SetSRID(ST_MakePoint($4, $3), 4326)::geography, $5))
                )
            )

         UNION ALL

         SELECT
           d.id AS canonical_device_id,
           c.id AS contract_id,
           'zone_subscriber'::text AS source,
           3::smallint AS priority
         FROM public.push_devices d
         JOIN public.device_push_contracts c ON c.canonical_device_id = d.id AND c.status = 'active'
         WHERE COALESCE(d.last_zone_id, d.preferred_zone_id) = $6
            OR (d.last_zone_id IS NULL AND d.preferred_zone_id IS NULL)
       )
       SELECT DISTINCT ON (canonical_device_id)
         canonical_device_id, contract_id, source, priority
       FROM candidates
       ORDER BY canonical_device_id, priority DESC`,
      [offer.business_id, offer.block_id, offer.latitude, offer.longitude, radiusM, offer.zone_id],
    );

    let enqueued = 0;
    let deferred = 0;

    for (const target of audienceRes.rows) {
      const ruleRes = await pool.query<{
        evaluate_push_device_rules: {
          allowed: boolean;
          status: string;
          reason: string;
          scheduled_after: string;
        };
      }>(`SELECT public.evaluate_push_device_rules($1, $2, now())`, [
        target.canonical_device_id,
        offer.business_id,
      ]);
      const rule = ruleRes.rows[0]?.evaluate_push_device_rules ?? {
        allowed: true,
        status: 'queued',
        reason: 'Lista para envío',
        scheduled_after: new Date().toISOString(),
      };

      const title =
        target.source === 'favorite_business'
          ? `❤️ Nuevo en tu favorito · ${offer.business_name}`
          : `🔥 ${offer.badge_label} · ${offer.business_name}`;

      const ins = await pool.query<{ id: string }>(
        `INSERT INTO public.push_delivery_queue (
           canonical_device_id, contract_id, zone_id, sector_slug,
           block_id, block_label, business_id, offer_id,
           source, priority, title, body, target_url,
           status, reason, scheduled_after
         )
         VALUES ($1, $2, $3, $4, $5::uuid, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         ON CONFLICT DO NOTHING
         RETURNING id`,
        [
          target.canonical_device_id,
          target.contract_id,
          offer.zone_id,
          offer.sector,
          offer.block_id,
          offer.block_label,
          offer.business_id,
          offer.offer_id,
          target.source,
          target.priority,
          title,
          offer.offer_title,
          `/comercio/${offer.business_slug}?src=${target.source}`,
          rule.status,
          rule.reason,
          rule.scheduled_after,
        ],
      );

      const qId = ins.rows[0]?.id;
      if (!qId) continue;

      if (rule.allowed) {
        enqueued += 1;
        await queueEngine.enqueueQueueItem({
          queueId: qId,
          zoneId: offer.zone_id,
          sectorSlug: offer.sector,
          deviceId: target.canonical_device_id,
          priority: target.priority,
        });
      } else {
        deferred += 1;
      }
    }

    wsHub.broadcastToAdmins({
      type: 'monitor.queue_updated',
      payload: { reason: 'offer_approved', offer_id: offerId, enqueued, deferred },
    });

    return {
      ok: true,
      matched: audienceRes.rows.length,
      enqueued,
      deferred,
    };
  });

  // --------------------------------------------------------------------------
  // 5. Buzón Persistente "No Vistas" y ACKs (Recibida desde SW / Vista desde App)
  // --------------------------------------------------------------------------
  app.get('/push/v1/devices/:deviceId/inbox', async (req) => {
    const { deviceId } = req.params as { deviceId: string };
    const { rows } = await pool.query(
      `SELECT id, queue_id, canonical_device_id, business_id, offer_id,
              zone_id, sector_slug, block_label, source, title, body,
              target_url, delivery_status, is_read, received_at, read_at, clicked_at, created_at
       FROM public.device_notifications
       WHERE canonical_device_id = $1
       ORDER BY created_at DESC
       LIMIT 40`,
      [deviceId],
    );
    const unreadCount = rows.filter((r) => !r.is_read).length;
    return { ok: true, unread_count: unreadCount, items: rows };
  });

  app.post('/push/v1/ack/received', async (req) => {
    const body = (req.body || {}) as {
      notification_id?: string;
      queue_id?: string;
      device_id?: string;
    };
    if (body.notification_id) {
      await pool.query(
        `UPDATE public.device_notifications
         SET delivery_status = 'received', received_at = COALESCE(received_at, now())
         WHERE id = $1`,
        [body.notification_id],
      );
    }
    if (body.queue_id) {
      await pool.query(
        `UPDATE public.push_delivery_queue
         SET status = CASE WHEN status = 'read' THEN 'read' ELSE 'received' END,
             received_at = COALESCE(received_at, now()),
             reason = CASE WHEN status = 'read' THEN reason ELSE 'Confirmada recepción en dispositivo (SW ACK)' END,
             updated_at = now()
         WHERE id = $1`,
        [body.queue_id],
      );
    }
    wsHub.broadcastToAdmins({
      type: 'monitor.queue_updated',
      payload: { reason: 'ack_received', queue_id: body.queue_id },
    });
    return { ok: true };
  });

  app.post('/push/v1/ack/read', async (req, reply) => {
    const body = (req.body || {}) as {
      device_id?: string;
      notification_ids?: string[];
      mark_all?: boolean;
      clicked?: boolean;
    };
    const deviceId = body.device_id?.trim();
    if (!deviceId) return reply.code(400).send({ error: 'device_id requerido' });

    if (body.mark_all) {
      await pool.query(
        `UPDATE public.device_notifications
         SET is_read = true, read_at = COALESCE(read_at, now())
         WHERE canonical_device_id = $1 AND is_read = false`,
        [deviceId],
      );
      await pool.query(
        `UPDATE public.push_delivery_queue
         SET status = 'read', read_at = COALESCE(read_at, now()), updated_at = now()
         WHERE canonical_device_id = $1 AND status IN ('sent', 'received')`,
        [deviceId],
      );
    } else if (Array.isArray(body.notification_ids) && body.notification_ids.length > 0) {
      await pool.query(
        `UPDATE public.device_notifications
         SET is_read = true,
             read_at = COALESCE(read_at, now()),
             clicked_at = CASE WHEN $3 THEN COALESCE(clicked_at, now()) ELSE clicked_at END
         WHERE canonical_device_id = $1 AND id = ANY($2::uuid[])`,
        [deviceId, body.notification_ids, Boolean(body.clicked)],
      );
      await pool.query(
        `UPDATE public.push_delivery_queue q
         SET status = 'read',
             read_at = COALESCE(q.read_at, now()),
             clicked_at = CASE WHEN $3 THEN COALESCE(q.clicked_at, now()) ELSE q.clicked_at END,
             updated_at = now()
         FROM public.device_notifications dn
         WHERE dn.queue_id = q.id
           AND dn.canonical_device_id = $1
           AND dn.id = ANY($2::uuid[])`,
        [deviceId, body.notification_ids, Boolean(body.clicked)],
      );
    }

    wsHub.sendToDevice(deviceId, {
      type: 'notification.read',
      payload: { mark_all: Boolean(body.mark_all), notification_ids: body.notification_ids ?? [] },
    });

    // Si el cliente ya vio sus notificaciones y tiene ofertas pendientes diferidas en cola,
    // evaluar y liberar inmediatamente la siguiente oferta elegible.
    const deferredRes = await pool.query<{
      id: string;
      zone_id: string;
      sector_slug: string | null;
      business_id: string | null;
      priority: number;
    }>(
      `SELECT id, zone_id, sector_slug, business_id, priority
       FROM public.push_delivery_queue
       WHERE canonical_device_id = $1
         AND status IN ('deferred_business_cooldown', 'deferred_business_cap', 'deferred_daily_cap')
       ORDER BY priority DESC, created_at ASC
       LIMIT 5`,
      [deviceId],
    );

    let unlockedCount = 0;
    for (const pending of deferredRes.rows) {
      const ruleRes = await pool.query<{
        evaluate_push_device_rules: {
          allowed: boolean;
          status: string;
          reason: string;
          scheduled_after: string;
        };
      }>(`SELECT public.evaluate_push_device_rules($1, $2, now())`, [
        deviceId,
        pending.business_id,
      ]);
      const rule = ruleRes.rows[0]?.evaluate_push_device_rules;
      if (rule?.allowed) {
        await pool.query(
          `UPDATE public.push_delivery_queue
           SET status = 'queued',
               scheduled_after = now(),
               reason = 'Desbloqueada automáticamente al ver notificaciones anteriores',
               updated_at = now()
           WHERE id = $1`,
          [pending.id],
        );
        await queueEngine.enqueueQueueItem({
          queueId: pending.id,
          zoneId: pending.zone_id,
          sectorSlug: pending.sector_slug,
          deviceId,
          priority: pending.priority,
        });
        unlockedCount += 1;
        break; // Liberar de a 1 oferta pendiente por lectura para no saturar
      }
    }

    wsHub.broadcastToAdmins({
      type: 'monitor.queue_updated',
      payload: { reason: 'ack_read', device_id: deviceId, unlocked_count: unlockedCount },
    });

    return { ok: true, unlocked_count: unlockedCount };
  });

  // --------------------------------------------------------------------------
  // 6. Centro de Monitoreo Admin (/push/v1/admin/*)
  // --------------------------------------------------------------------------
  app.get('/push/v1/admin/monitor', async (req, reply) => {
    const auth = await requireAdmin(req, reply);
    if (!auth || !('authorized' in auth)) return;

    const settings = await getEngineSettings(pool);

    const kpiRes = await pool.query<{
      active_contracts: string;
      unique_devices: string;
      online_devices: string;
      queued_count: string;
      deferred_count: string;
      sent_count: string;
      received_count: string;
      read_count: string;
      failed_count: string;
      expired_count: string;
    }>(`
      SELECT
        (SELECT count(*) FROM public.device_push_contracts WHERE status = 'active')::text AS active_contracts,
        (SELECT count(*) FROM public.push_devices)::text AS unique_devices,
        (SELECT count(*) FROM public.push_devices WHERE is_online = true)::text AS online_devices,
        count(*) FILTER (WHERE status IN ('queued', 'processing'))::text AS queued_count,
        count(*) FILTER (WHERE status LIKE 'deferred_%')::text AS deferred_count,
        count(*) FILTER (WHERE status IN ('sent', 'received', 'read'))::text AS sent_count,
        count(*) FILTER (WHERE status IN ('received', 'read'))::text AS received_count,
        count(*) FILTER (WHERE status = 'read')::text AS read_count,
        count(*) FILTER (WHERE status = 'failed')::text AS failed_count,
        count(*) FILTER (WHERE status = 'expired')::text AS expired_count
      FROM public.push_delivery_queue
      WHERE created_at >= now() - interval '30 days'
    `);

    const zonesRes = await pool.query(`
      SELECT
        z.id AS zone_id,
        z.name AS zone_name,
        z.short_name AS zone_short_name,
        COALESCE(zs.is_paused, false) AS is_paused,
        COALESCE(zs.rate_limit_per_min, 30) AS rate_limit_per_min,
        (SELECT count(*)::int FROM public.push_devices d
          JOIN public.device_push_contracts c ON c.canonical_device_id = d.id AND c.status = 'active'
          WHERE COALESCE(d.last_zone_id, d.preferred_zone_id) = z.id) AS active_devices,
        count(q.id) FILTER (WHERE q.status IN ('queued', 'processing'))::int AS queued_count,
        count(q.id) FILTER (WHERE q.status LIKE 'deferred_%')::int AS deferred_count,
        count(q.id) FILTER (WHERE q.status IN ('sent', 'received', 'read'))::int AS sent_count,
        count(q.id) FILTER (WHERE q.status IN ('received', 'read'))::int AS received_count,
        count(q.id) FILTER (WHERE q.status = 'read')::int AS read_count,
        count(q.id) FILTER (WHERE q.status = 'failed')::int AS failed_count
      FROM public.zones z
      LEFT JOIN public.push_zone_queue_state zs ON zs.zone_id = z.id
      LEFT JOIN public.push_delivery_queue q ON q.zone_id = z.id AND q.created_at >= now() - interval '30 days'
      WHERE z.is_active = true
      GROUP BY z.id, z.name, z.short_name, zs.is_paused, zs.rate_limit_per_min
      ORDER BY queued_count DESC, deferred_count DESC, active_devices DESC, z.name ASC
    `);

    const sectorsRes = await pool.query(`
      SELECT
        q.zone_id,
        COALESCE(q.sector_slug, 'general') AS sector_slug,
        count(*) FILTER (WHERE q.status IN ('queued', 'processing'))::int AS queued_count,
        count(*) FILTER (WHERE q.status LIKE 'deferred_%')::int AS deferred_count,
        count(*) FILTER (WHERE q.status IN ('sent', 'received', 'read'))::int AS sent_count,
        count(*) FILTER (WHERE q.status = 'failed')::int AS failed_count
      FROM public.push_delivery_queue q
      WHERE q.created_at >= now() - interval '30 days'
      GROUP BY q.zone_id, COALESCE(q.sector_slug, 'general')
      ORDER BY queued_count DESC, deferred_count DESC
      LIMIT 40
    `);

    const row = kpiRes.rows[0];
    const vapidConfigured = Boolean(
      PUSH_ENGINE_CONFIG.vapidPublicKey && PUSH_ENGINE_CONFIG.vapidPrivateKey,
    );
    return {
      ok: true,
      vapid_configured: vapidConfigured,
      settings,
      kpis: {
        active_contracts: Number(row?.active_contracts ?? 0),
        unique_devices: Number(row?.unique_devices ?? 0),
        online_devices: Math.max(Number(row?.online_devices ?? 0), wsHub.getOnlineDeviceCount()),
        queued_count: Number(row?.queued_count ?? 0),
        deferred_count: Number(row?.deferred_count ?? 0),
        sent_count: Number(row?.sent_count ?? 0),
        received_count: Number(row?.received_count ?? 0),
        read_count: Number(row?.read_count ?? 0),
        failed_count: Number(row?.failed_count ?? 0),
        expired_count: Number(row?.expired_count ?? 0),
      },
      zones: zonesRes.rows,
      sectors: sectorsRes.rows,
      online_device_ids: wsHub.getOnlineDeviceIds(),
    };
  });

  app.get('/push/v1/admin/devices', async (req, reply) => {
    const auth = await requireAdmin(req, reply);
    if (!auth || !('authorized' in auth)) return;

    const q = (req.query || {}) as { zone_id?: string; search?: string; limit?: string };
    const limit = Math.min(200, Math.max(10, Number(q.limit || 100)));
    const search = (q.search || '').trim();
    const zoneId = (q.zone_id || '').trim();

    const { rows } = await pool.query(
      `SELECT
         d.id,
         d.subscriber_role,
         d.device_label,
         d.os_name,
         d.browser,
         d.preferred_zone_id,
         d.preferred_sector_slug,
         d.last_zone_id,
         d.last_sector_slug,
         d.last_block_id,
         d.last_block_label,
         d.last_lat,
         d.last_lng,
         d.last_gps_at,
         d.last_seen_at,
         d.is_online,
         d.created_at,
         (
           SELECT c.status FROM public.device_push_contracts c
           WHERE c.canonical_device_id = d.id
           ORDER BY (c.status = 'active') DESC, c.updated_at DESC
           LIMIT 1
         ) AS contract_status,
         (
           SELECT c.origin FROM public.device_push_contracts c
           WHERE c.canonical_device_id = d.id
           ORDER BY (c.status = 'active') DESC, c.updated_at DESC
           LIMIT 1
         ) AS contract_origin,
         (SELECT count(*)::int FROM public.device_favorites df WHERE df.canonical_device_id = d.id) AS favorites_count,
         (SELECT count(*)::int FROM public.push_delivery_queue q
           WHERE q.canonical_device_id = d.id AND q.status IN ('queued', 'processing', 'deferred_quiet_hours', 'deferred_business_cap', 'deferred_business_cooldown', 'deferred_daily_cap')) AS pending_queue_count,
         (SELECT count(*)::int FROM public.push_delivery_queue q
           WHERE q.canonical_device_id = d.id AND q.status IN ('sent', 'received', 'read')) AS sent_count,
         (SELECT count(*)::int FROM public.push_delivery_queue q
           WHERE q.canonical_device_id = d.id AND q.status IN ('received', 'read')) AS received_count,
         (SELECT count(*)::int FROM public.push_delivery_queue q
           WHERE q.canonical_device_id = d.id AND q.status = 'read') AS read_count
       FROM public.push_devices d
       WHERE ($1 = '' OR COALESCE(d.last_zone_id, d.preferred_zone_id) = $1)
         AND ($2 = '' OR d.id ILIKE '%' || $2 || '%' OR COALESCE(d.last_block_label, '') ILIKE '%' || $2 || '%' OR COALESCE(d.device_label, '') ILIKE '%' || $2 || '%')
       ORDER BY d.is_online DESC, d.last_seen_at DESC
       LIMIT $3`,
      [zoneId, search, limit],
    );

    return { ok: true, items: rows };
  });

  app.get('/push/v1/admin/devices/:deviceId/history', async (req, reply) => {
    const auth = await requireAdmin(req, reply);
    if (!auth || !('authorized' in auth)) return;

    const { deviceId } = req.params as { deviceId: string };
    const [deviceRes, contractsRes, favsRes, queueRes] = await Promise.all([
      pool.query(`SELECT * FROM public.push_devices WHERE id = $1`, [deviceId]),
      pool.query(
        `SELECT id, channel_type, origin, status, signed_at, last_success_at, last_error, updated_at
         FROM public.device_push_contracts
         WHERE canonical_device_id = $1
         ORDER BY updated_at DESC`,
        [deviceId],
      ),
      pool.query(
        `SELECT df.business_id, b.name, b.slug, b.sector, df.created_at
         FROM public.device_favorites df
         JOIN public.businesses b ON b.id = df.business_id
         WHERE df.canonical_device_id = $1
         ORDER BY df.created_at DESC`,
        [deviceId],
      ),
      pool.query(
        `SELECT q.*, b.name AS business_name, o.title AS offer_title
         FROM public.push_delivery_queue q
         LEFT JOIN public.businesses b ON b.id = q.business_id
         LEFT JOIN public.offers o ON o.id = q.offer_id
         WHERE q.canonical_device_id = $1
         ORDER BY q.created_at DESC
         LIMIT 60`,
        [deviceId],
      ),
    ]);

    return {
      ok: true,
      device: deviceRes.rows[0] ?? null,
      contracts: contractsRes.rows,
      favorites: favsRes.rows,
      queue: queueRes.rows,
    };
  });

  app.get('/push/v1/admin/queue', async (req, reply) => {
    const auth = await requireAdmin(req, reply);
    if (!auth || !('authorized' in auth)) return;

    const q = (req.query || {}) as {
      status?: string;
      zone_id?: string;
      sector_slug?: string;
      source?: string;
      device_id?: string;
      limit?: string;
    };

    const limit = Math.min(300, Math.max(20, Number(q.limit || 150)));
    const { rows } = await pool.query(
      `SELECT
         q.*,
         d.device_label,
         d.is_online AS device_online,
         b.name AS business_name,
         b.slug AS business_slug,
         o.title AS offer_title,
         o.badge_label AS discount_label
       FROM public.push_delivery_queue q
       LEFT JOIN public.push_devices d ON d.id = q.canonical_device_id
       LEFT JOIN public.businesses b ON b.id = q.business_id
       LEFT JOIN public.offers o ON o.id = q.offer_id
       WHERE ($1 = '' OR q.status = $1 OR ($1 = 'in_transit' AND q.status IN ('queued', 'processing', 'deferred_quiet_hours', 'deferred_business_cap', 'deferred_business_cooldown', 'deferred_daily_cap')))
         AND ($2 = '' OR q.zone_id = $2)
         AND ($3 = '' OR q.sector_slug = $3)
         AND ($4 = '' OR q.source = $4)
         AND ($5 = '' OR q.canonical_device_id = $5)
       ORDER BY
         CASE WHEN q.status IN ('queued', 'processing') THEN 0 WHEN q.status LIKE 'deferred_%' THEN 1 ELSE 2 END,
         q.priority DESC,
         q.created_at DESC
       LIMIT $6`,
      [
        (q.status || '').trim(),
        (q.zone_id || '').trim(),
        (q.sector_slug || '').trim(),
        (q.source || '').trim(),
        (q.device_id || '').trim(),
        limit,
      ],
    );

    return { ok: true, items: rows };
  });

  app.post('/push/v1/admin/send/sector', async (req, reply) => {
    const auth = await requireAdmin(req, reply);
    if (!auth || !('authorized' in auth)) return;

    const parsed = sendSectorSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.issues[0]?.message || 'Datos inválidos' });
    }
    const input = parsed.data;

    const targetsRes = await pool.query<{
      canonical_device_id: string;
      contract_id: string;
      sector_slug: string | null;
      block_id: string | null;
      block_label: string | null;
    }>(
      `SELECT DISTINCT ON (d.id)
         d.id AS canonical_device_id,
         c.id AS contract_id,
         COALESCE(d.last_sector_slug, d.preferred_sector_slug) AS sector_slug,
         d.last_block_id::text AS block_id,
         d.last_block_label AS block_label
       FROM public.push_devices d
       JOIN public.device_push_contracts c ON c.canonical_device_id = d.id AND c.status = 'active'
       WHERE COALESCE(d.last_zone_id, d.preferred_zone_id) = $1
         AND ($2::text IS NULL OR $2 = '' OR COALESCE(d.last_sector_slug, d.preferred_sector_slug) = $2)
         AND ($3::text IS NULL OR $3 = '' OR d.last_block_id::text = $3)
       ORDER BY d.id, d.last_seen_at DESC
       LIMIT 1000`,
      [input.zone_id, input.sector_slug ?? null, input.block_id ?? null],
    );

    let enqueued = 0;
    for (const t of targetsRes.rows) {
      const ins = await pool.query<{ id: string }>(
        `INSERT INTO public.push_delivery_queue (
           canonical_device_id, contract_id, zone_id, sector_slug,
           block_id, block_label, business_id, offer_id,
           source, priority, title, body, target_url,
           status, reason, force_override
         )
         VALUES ($1, $2, $3, $4, $5::uuid, $6, $7, $8, 'sector_manual', 8, $9, $10, $11, 'queued', 'Envío manual por sector (Admin)', $12)
         RETURNING id`,
        [
          t.canonical_device_id,
          t.contract_id,
          input.zone_id,
          input.sector_slug || t.sector_slug || null,
          input.block_id || t.block_id || null,
          t.block_label,
          input.business_id ?? null,
          input.offer_id ?? null,
          input.title.trim(),
          input.body.trim(),
          input.target_url.trim(),
          input.force_override,
        ],
      );
      const qId = ins.rows[0]?.id;
      if (qId) {
        enqueued += 1;
        await queueEngine.enqueueQueueItem({
          queueId: qId,
          zoneId: input.zone_id,
          sectorSlug: input.sector_slug || t.sector_slug || null,
          deviceId: t.canonical_device_id,
          priority: 8,
          forceOverride: input.force_override,
        });
      }
    }

    wsHub.broadcastToAdmins({
      type: 'monitor.queue_updated',
      payload: { reason: 'admin_send_sector', zone_id: input.zone_id, enqueued },
    });

    return { ok: true, matched: targetsRes.rows.length, enqueued };
  });

  app.post('/push/v1/admin/send/device', async (req, reply) => {
    const auth = await requireAdmin(req, reply);
    if (!auth || !('authorized' in auth)) return;

    const parsed = sendDeviceSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.issues[0]?.message || 'Datos inválidos' });
    }
    const input = parsed.data;

    const targetRes = await pool.query<{
      id: string;
      contract_id: string;
      zone_id: string;
      sector_slug: string | null;
      block_id: string | null;
      block_label: string | null;
    }>(
      `SELECT
         d.id,
         c.id AS contract_id,
         COALESCE(d.last_zone_id, d.preferred_zone_id, 'catia') AS zone_id,
         COALESCE(d.last_sector_slug, d.preferred_sector_slug) AS sector_slug,
         d.last_block_id::text AS block_id,
         d.last_block_label AS block_label
       FROM public.push_devices d
       JOIN public.device_push_contracts c ON c.canonical_device_id = d.id AND c.status = 'active'
       WHERE d.id = $1
       LIMIT 1`,
      [input.device_id],
    );
    const t = targetRes.rows[0];
    if (!t) {
      return reply.code(404).send({ error: 'Este dispositivo no tiene contrato Push activo.' });
    }

    const ins = await pool.query<{ id: string }>(
      `INSERT INTO public.push_delivery_queue (
         canonical_device_id, contract_id, zone_id, sector_slug,
         block_id, block_label, business_id, offer_id,
         source, priority, title, body, target_url,
         status, reason, force_override
       )
       VALUES ($1, $2, $3, $4, $5::uuid, $6, $7, $8, 'device_manual', 10, $9, $10, $11, 'queued', 'Envío manual directo al dispositivo (Admin)', $12)
       RETURNING id`,
      [
        t.id,
        t.contract_id,
        t.zone_id,
        t.sector_slug,
        t.block_id,
        t.block_label,
        input.business_id ?? null,
        input.offer_id ?? null,
        input.title.trim(),
        input.body.trim(),
        input.target_url.trim(),
        input.force_override,
      ],
    );
    const qId = ins.rows[0]!.id;

    await queueEngine.enqueueQueueItem({
      queueId: qId,
      zoneId: t.zone_id,
      sectorSlug: t.sector_slug,
      deviceId: t.id,
      priority: 10,
      forceOverride: input.force_override,
    });

    return { ok: true, queue_id: qId };
  });

  app.post('/push/v1/admin/queue/:queueId/resend', async (req, reply) => {
    const auth = await requireAdmin(req, reply);
    if (!auth || !('authorized' in auth)) return;

    const { queueId } = req.params as { queueId: string };
    const origRes = await pool.query<{
      id: string;
      canonical_device_id: string;
      contract_id: string | null;
      zone_id: string;
      sector_slug: string | null;
      block_id: string | null;
      block_label: string | null;
      business_id: string | null;
      offer_id: string | null;
      title: string;
      body: string;
      target_url: string;
      status: string;
    }>(`SELECT * FROM public.push_delivery_queue WHERE id = $1`, [queueId]);

    const orig = origRes.rows[0];
    if (!orig) {
      return reply.code(404).send({ error: 'Registro en cola no encontrado' });
    }

    let dispatchQueueId = orig.id;
    // Si aún no ha sido enviada/recibida/leída, reinyectar la misma fila con force_override = true
    if (['queued', 'failed', 'deferred_quiet_hours', 'deferred_business_cap', 'deferred_business_cooldown', 'deferred_daily_cap'].includes(orig.status)) {
      await pool.query(
        `UPDATE public.push_delivery_queue
         SET status = 'queued',
             force_override = true,
             scheduled_after = now(),
             reason = 'Reenvío manual inmediato por administrador',
             updated_at = now()
         WHERE id = $1`,
        [orig.id],
      );
    } else {
      // Si ya fue enviada/recibida/leída, crear nuevo registro de reenvío auditable
      const ins = await pool.query<{ id: string }>(
        `INSERT INTO public.push_delivery_queue (
           canonical_device_id, contract_id, zone_id, sector_slug,
           block_id, block_label, business_id, offer_id,
           source, priority, title, body, target_url,
           status, reason, force_override
         )
         VALUES ($1, $2, $3, $4, $5::uuid, $6, $7, $8, 'resend', 10, $9, $10, $11, 'queued', 'Reenvío manual desde monitor Admin', true)
         RETURNING id`,
        [
          orig.canonical_device_id,
          orig.contract_id,
          orig.zone_id,
          orig.sector_slug,
          orig.block_id,
          orig.block_label,
          orig.business_id,
          orig.offer_id,
          orig.title,
          orig.body,
          orig.target_url,
        ],
      );
      dispatchQueueId = ins.rows[0]!.id;
    }

    await queueEngine.enqueueQueueItem({
      queueId: dispatchQueueId,
      zoneId: orig.zone_id,
      sectorSlug: orig.sector_slug,
      deviceId: orig.canonical_device_id,
      priority: 10,
      forceOverride: true,
    });

    return { ok: true, queue_id: dispatchQueueId };
  });

  app.post('/push/v1/admin/queue/:queueId/cancel', async (req, reply) => {
    const auth = await requireAdmin(req, reply);
    if (!auth || !('authorized' in auth)) return;

    const { queueId } = req.params as { queueId: string };
    await pool.query(
      `UPDATE public.push_delivery_queue
       SET status = 'cancelled', reason = 'Cancelada manualmente por administrador', updated_at = now()
       WHERE id = $1 AND status NOT IN ('sent', 'received', 'read')`,
      [queueId],
    );
    wsHub.broadcastToAdmins({
      type: 'monitor.queue_updated',
      payload: { reason: 'queue_cancelled', queue_id: queueId },
    });
    return { ok: true };
  });

  app.post('/push/v1/admin/zones/:zoneId/queue-control', async (req, reply) => {
    const auth = await requireAdmin(req, reply);
    if (!auth || !('authorized' in auth)) return;

    const { zoneId } = req.params as { zoneId: string };
    const body = (req.body || {}) as { action?: 'pause' | 'resume' | 'drain_now' };
    const action = body.action;

    if (action === 'pause' || action === 'resume') {
      await pool.query(
        `INSERT INTO public.push_zone_queue_state (zone_id, is_paused, updated_at)
         VALUES ($1, $2, now())
         ON CONFLICT (zone_id) DO UPDATE SET is_paused = EXCLUDED.is_paused, updated_at = now()`,
        [zoneId, action === 'pause'],
      );
      if (action === 'resume') {
        await queueEngine.sweepDueQueueItems(100);
      }
      wsHub.broadcastToAdmins({
        type: 'monitor.queue_updated',
        payload: { reason: `zone_${action}`, zone_id: zoneId },
      });
      return { ok: true, zone_id: zoneId, is_paused: action === 'pause' };
    }

    if (action === 'drain_now') {
      const pendingRes = await pool.query<{
        id: string;
        sector_slug: string | null;
        canonical_device_id: string;
        priority: number;
      }>(
        `SELECT id, sector_slug, canonical_device_id, priority
         FROM public.push_delivery_queue
         WHERE zone_id = $1
           AND status IN ('queued', 'deferred_quiet_hours', 'deferred_business_cap', 'deferred_business_cooldown', 'deferred_daily_cap')
         ORDER BY priority DESC, created_at ASC
         LIMIT 100`,
        [zoneId],
      );
      for (const row of pendingRes.rows) {
        await queueEngine.enqueueQueueItem({
          queueId: row.id,
          zoneId,
          sectorSlug: row.sector_slug,
          deviceId: row.canonical_device_id,
          priority: row.priority,
          forceOverride: false,
        });
      }
      return { ok: true, enqueued: pendingRes.rows.length };
    }

    return reply.code(400).send({ error: 'Acción inválida (pause | resume | drain_now)' });
  });

  app.put('/push/v1/admin/settings', async (req, reply) => {
    const auth = await requireAdmin(req, reply);
    if (!auth || !('authorized' in auth)) return;

    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.issues[0]?.message || 'Configuración inválida' });
    }
    const s = parsed.data;

    const { rows } = await pool.query<PushEngineSettingsRow>(
      `UPDATE public.push_engine_settings
       SET gps_interval_minutes = $1,
           max_daily_per_business = $2,
           business_cooldown_hours = $3,
           max_daily_global_per_device = $4,
           quiet_hours_enabled = $5,
           quiet_start_hour = $6,
           quiet_start_minute = $7,
           quiet_end_hour = $8,
           quiet_end_minute = $9,
           default_radius_m = $10,
           zone_rate_limit_per_min = $11,
           updated_at = now()
       WHERE id = 'default'
       RETURNING *`,
      [
        s.gps_interval_minutes,
        s.max_daily_per_business,
        s.business_cooldown_hours,
        s.max_daily_global_per_device,
        s.quiet_hours_enabled,
        s.quiet_start_hour,
        s.quiet_start_minute,
        s.quiet_end_hour,
        s.quiet_end_minute,
        s.default_radius_m,
        s.zone_rate_limit_per_min,
      ],
    );

    const updated = rows[0];
    wsHub.broadcastToAllDevices({
      type: 'settings.updated',
      payload: { gps_interval_minutes: updated?.gps_interval_minutes ?? s.gps_interval_minutes },
    });
    wsHub.broadcastToAdmins({
      type: 'monitor.settings_updated',
      payload: updated,
    });

    return { ok: true, settings: updated };
  });
}
