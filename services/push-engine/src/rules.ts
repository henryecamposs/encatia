// Fecha y hora: 2026-12-09 17:24:43-04:00 (America/Caracas)
import crypto from 'node:crypto';

export interface PushEngineSettingsRow {
  gps_interval_minutes: number;
  max_daily_per_business: number;
  business_cooldown_hours: number;
  max_daily_global_per_device: number;
  quiet_hours_enabled: boolean;
  quiet_start_hour: number;
  quiet_start_minute: number;
  quiet_end_hour: number;
  quiet_end_minute: number;
  default_radius_m: number;
  zone_rate_limit_per_min: number;
  updated_at?: string;
}

export function hashPushEndpoint(endpoint: string): string {
  return crypto.createHash('sha256').update(endpoint.trim()).digest('hex');
}

export function parseDeviceLabel(userAgent?: string | null, platform?: string | null): {
  browser: string;
  osName: string;
  deviceLabel: string;
} {
  const ua = (userAgent || '').toLowerCase();
  let osName = 'Web';
  if (ua.includes('android')) osName = 'Android';
  else if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) osName = 'iOS';
  else if (ua.includes('windows')) osName = 'Windows';
  else if (ua.includes('mac os') || ua.includes('macintosh')) osName = 'macOS';
  else if (ua.includes('linux')) osName = 'Linux';
  else if (platform) osName = platform.slice(0, 24);

  let browser = 'Navegador';
  if (ua.includes('edg/')) browser = 'Edge';
  else if (ua.includes('opr/') || ua.includes('opera')) browser = 'Opera';
  else if (ua.includes('chrome/') && !ua.includes('edg/')) browser = 'Chrome';
  else if (ua.includes('firefox/')) browser = 'Firefox';
  else if (ua.includes('safari/') && !ua.includes('chrome/')) browser = 'Safari';

  return {
    browser,
    osName,
    deviceLabel: `${osName} · ${browser}`,
  };
}

export function verifySupabaseJwt(
  token: string | undefined,
  secret: string,
): {
  sub?: string;
  email?: string;
  role?: string;
  user_metadata?: { admin_role?: string };
  app_metadata?: { admin_role?: string };
} | null {
  if (!token || !secret) return null;
  const clean = token.replace(/^Bearer\s+/i, '').trim();
  const parts = clean.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');

  const a = Buffer.from(sigB64);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf-8'),
    ) as {
      sub?: string;
      email?: string;
      role?: string;
      exp?: number;
      user_metadata?: { admin_role?: string };
      app_metadata?: { admin_role?: string };
    };
    if (payload.exp && Date.now() / 1000 > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function isCaracasQuietHoursWithConfig(
  settings: Pick<
    PushEngineSettingsRow,
    | 'quiet_hours_enabled'
    | 'quiet_start_hour'
    | 'quiet_start_minute'
    | 'quiet_end_hour'
    | 'quiet_end_minute'
  >,
  now = new Date(),
): boolean {
  if (!settings.quiet_hours_enabled) return false;
  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Caracas',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
  const [hStr, mStr] = hourStr.split(':');
  const minutes = Number(hStr) * 60 + Number(mStr);
  const start = settings.quiet_start_hour * 60 + settings.quiet_start_minute;
  const end = settings.quiet_end_hour * 60 + settings.quiet_end_minute;
  if (start > end) {
    return minutes >= start || minutes < end;
  }
  return minutes >= start && minutes < end;
}
