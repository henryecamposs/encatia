import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

/**
 * Resuelve la URL base del Full-Stack propio en Linveo (https://api.esmasbarato.com).
 * Soporta tanto VITE_ESMASBARATO_API_URL (nuevo estándar) como VITE_SUPABASE_URL (compatibilidad).
 */
export function getApiBaseUrl(): string {
  const raw =
    (import.meta.env.VITE_ESMASBARATO_API_URL as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
    '';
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
  const mode = (import.meta.env.VITE_DATA_MODE as string | undefined)?.toLowerCase();
  const url = getApiBaseUrl();
  const anonKey = getApiAnonKey();
  if (mode === 'demo') return false;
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
