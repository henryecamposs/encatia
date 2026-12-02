// Fecha y hora: 2026-12-01 10:02:45-04:00 (America/Caracas)
export const SCANNER_CONFIG = {
  port: Number(process.env.PORT || 3040),
  redisUrl: process.env.REDIS_URL || 'redis://127.0.0.1:6379/0',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  gosomApiUrl: process.env.GOSOM_API_URL || 'http://127.0.0.1:8080',
  enricherApiUrl: process.env.ENRICHER_API_URL || 'http://127.0.0.1:8090',
  googlePlacesApiKey: process.env.GOOGLE_PLACES_API_KEY || '',
  placesDailyQuotaMax: Number(process.env.PLACES_DAILY_QUOTA_MAX || 250),
  cacheTtlSeconds: 30 * 24 * 60 * 60, // 30 días
  defaultGridStepMeters: 100,
  defaultCategories: [
    'comercio tienda',
    'taller mecanico repuestos',
    'restaurante farmacia barberia',
  ],
} as const;
