// Fecha y hora: 2026-12-02 18:40:00-04:00 (America/Caracas)
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

export const PRODUCTION_API_URL = 'https://api.esmasbarato.com';

/**
 * Resuelve la URL base del Full-Stack propio en Linveo (https://api.esmasbarato.com).
 * En producción jamás cae a modo demo.
 */
export function getApiBaseUrl(): string {
  const raw =
    (import.meta.env.VITE_ESMASBARATO_API_URL as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
    (import.meta.env.MODE === 'test' ? '' : PRODUCTION_API_URL);
  return raw.trim().replace(/\/+$/, '');
}

/**
 * Resuelve el token ANON JWT firmado con el JWT_SECRET propio en Linveo.
 */
export function getApiAnonKey(): string {
  const raw =
    (import.meta.env.VITE_ESMASBARATO_ANON_KEY as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
    '';
  return raw.trim();
}

export function hasSupabaseEnv(): boolean {
  if (import.meta.env.MODE === 'test') return false;
  const url = getApiBaseUrl();
  const anonKey = getApiAnonKey();
  return Boolean(url && anonKey && url.startsWith('http'));
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!hasSupabaseEnv()) return null;
  if (!cachedClient) {
    cachedClient = createClient(getApiBaseUrl(), getApiAnonKey(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return cachedClient;
}
