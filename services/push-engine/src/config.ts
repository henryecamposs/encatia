// Fecha y hora: 2026-12-09 17:24:43-04:00 (America/Caracas)
export const PUSH_ENGINE_CONFIG = {
  port: Number(process.env.PORT || 3060),
  redisUrl: process.env.REDIS_URL || 'redis://127.0.0.1:6379/2',
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgres://postgres:postgres@127.0.0.1:5433/esmasbarato',
  jwtSecret: (process.env.JWT_SECRET || '').trim(),
  vapidPublicKey: (process.env.VAPID_PUBLIC_KEY || '').trim(),
  vapidPrivateKey: (process.env.VAPID_PRIVATE_KEY || '').trim(),
  vapidSubject: (process.env.VAPID_SUBJECT || 'mailto:ventas@esmasbarato.com').trim(),
} as const;
