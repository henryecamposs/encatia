// Fecha y hora: 2026-12-09 17:24:43-04:00 (America/Caracas)
import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import { Redis } from 'ioredis';
import { Pool } from 'pg';
import { PUSH_ENGINE_CONFIG } from './config.js';
import { PushQueueEngine } from './queues.js';
import { registerPushEngineRoutes } from './routes.js';
import { PushWsHub } from './ws-hub.js';

const app = Fastify({ logger: true });

await app.register(websocket, {
  options: { maxPayload: 1024 * 128 },
});

const pool = new Pool({
  connectionString: PUSH_ENGINE_CONFIG.databaseUrl,
  max: 15,
  idleTimeoutMillis: 30_000,
});

const redis = new Redis(PUSH_ENGINE_CONFIG.redisUrl, {
  maxRetriesPerRequest: null,
});

const wsHub = new PushWsHub(pool);
const queueEngine = new PushQueueEngine(pool, redis, wsHub);

registerPushEngineRoutes({ app, pool, wsHub, queueEngine });

const shutdown = async () => {
  wsHub.close();
  await queueEngine.close();
  await redis.quit();
  await pool.end();
  await app.close();
  process.exit(0);
};

process.on('SIGTERM', () => void shutdown());
process.on('SIGINT', () => void shutdown());

app.listen({ port: PUSH_ENGINE_CONFIG.port, host: '0.0.0.0' }, (err, address) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
  const vapidConfigured = Boolean(
    PUSH_ENGINE_CONFIG.vapidPublicKey && PUSH_ENGINE_CONFIG.vapidPrivateKey,
  );
  app.log.info(
    { vapidConfigured, vapidSubject: PUSH_ENGINE_CONFIG.vapidSubject },
    `esmasbarato-push-engine activo en ${address}`,
  );
  if (!vapidConfigured) {
    app.log.warn('VAPID_PUBLIC_KEY o VAPID_PRIVATE_KEY ausentes: los envíos Web Push fallarán.');
  }
});
