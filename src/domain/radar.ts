// Fecha y hora: 2026-12-06 12:15:00-04:00 (America/Caracas)
import type { TrafficSource } from './types';

export const RADAR_COOLDOWN_STORAGE_KEY = 'encatia_radar_cooldown_v1';
export const RADAR_COOLDOWN_MS = 4 * 60 * 60 * 1000; // 4 horas

export function formatDistanceMeters(meters: number): string {
  const safe = Math.max(0, Math.round(meters));
  if (safe < 1000) {
    return `${safe} m`;
  }
  return `${(safe / 1000).toFixed(1)} km`;
}

export function canNotifyRadarBlock(blockId: string, nowMs = Date.now()): boolean {
  if (!blockId || typeof window === 'undefined' || !window.localStorage) return true;
  try {
    const raw = window.localStorage.getItem(RADAR_COOLDOWN_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    const lastTs = map[blockId];
    if (!lastTs || Number.isNaN(lastTs)) return true;
    return nowMs - lastTs >= RADAR_COOLDOWN_MS;
  } catch {
    return true;
  }
}

export function markRadarBlockNotified(blockId: string, nowMs = Date.now()): void {
  if (!blockId || typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(RADAR_COOLDOWN_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    map[blockId] = nowMs;
    window.localStorage.setItem(RADAR_COOLDOWN_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function detectTrafficSourceFromLocation(
  search: string,
  referrer: string,
): TrafficSource {
  try {
    const params = new URLSearchParams(search || '');
    const src = (params.get('src') || params.get('utm_source') || '').toLowerCase();
    if (src === 'qr_fachada' || src === 'qr_sticker') return 'qr_fachada';
    if (src === 'radar' || src === 'radar_gps') return 'radar_gps';
    if (src === 'search' || src === 'internal_search') return 'internal_search';
    if (['whatsapp', 'instagram', 'tiktok', 'facebook', 'share'].includes(src)) {
      return 'social_share';
    }
  } catch {
    // ignore URL parse errors
  }

  const ref = (referrer || '').toLowerCase();
  if (/google\.|bing\.|duckduckgo\.|perplexity\.ai|chatgpt\.com/.test(ref)) {
    return 'google_seo';
  }
  if (/instagram\.com|tiktok\.com|facebook\.com|t\.co|wa\.me/.test(ref)) {
    return 'social_share';
  }
  return 'direct';
}

export function getTrafficSourceLabel(source: TrafficSource): string {
  const labels: Record<TrafficSource, string> = {
    qr_fachada: 'QR en Fachada',
    google_seo: 'Google / Buscadores IA',
    radar_gps: 'Radar GPS de Cuadra',
    internal_search: 'Buscador Interno',
    social_share: 'WhatsApp / Redes Sociales',
    direct: 'Visita Directa / Portada',
  };
  return labels[source] ?? 'Visita Directa';
}
