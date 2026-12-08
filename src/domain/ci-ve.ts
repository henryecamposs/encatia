// Fecha y hora: 2026-12-06 13:56:30-04:00 (America/Caracas)
import { hasSupabaseEnv } from '@/data/supabase-client';

export interface CedulaVeRecord {
  status: number;
  nombres: string;
  apellidos: string;
  rif: string;
  cedula: string;
  estado: string;
}

export function normalizeCedulaDigits(raw: string): string {
  return raw.replace(/\D/g, '').trim();
}

function resolveScannerApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_GEO_SCANNER_URL as string | undefined)?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  const supaUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  if (supaUrl && !supaUrl.includes('127.0.0.1')) {
    return `${supaUrl.replace(/\/+$/, '')}/scanner/v1`;
  }
  return 'https://api.esmasbarato.com/scanner/v1';
}

export async function lookupVenezuelanCedula(params: {
  cedula: string;
  turnstileToken: string;
  fetchImpl?: typeof fetch;
}): Promise<CedulaVeRecord> {
  const cleanCedula = normalizeCedulaDigits(params.cedula);
  if (cleanCedula.length < 6 || cleanCedula.length > 10) {
    throw new Error('Ingresa un número de cédula válido (entre 6 y 10 dígitos).');
  }
  const token = params.turnstileToken.trim();
  if (!token) {
    throw new Error('Completa el CAPTCHA antes de consultar la cédula.');
  }

  const fetcher = params.fetchImpl ?? fetch;

  // En modo test/demo sin proxy Supabase, permitir probar contra endpoint o mock directo
  if ((import.meta.env.MODE === 'test' || !hasSupabaseEnv()) && !params.fetchImpl) {
    const res = await fetcher('https://aipos-api.vercel.app/api/endpoints/ci-ve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cedula: cleanCedula }),
    });
    const json = (await res.json().catch(() => ({}))) as Partial<CedulaVeRecord> & {
      error?: string;
    };
    if (!res.ok) {
      throw new Error(json.error || `Error consultando cédula (HTTP ${res.status}).`);
    }
    return {
      status: Number(json.status ?? 200),
      nombres: String(json.nombres ?? '').trim(),
      apellidos: String(json.apellidos ?? '').trim(),
      rif: String(json.rif ?? '').trim(),
      cedula: String(json.cedula ?? cleanCedula).trim(),
      estado: String(json.estado ?? '').trim(),
    };
  }

  const endpoint = `${resolveScannerApiBaseUrl()}/public/ci-ve`;
  const res = await fetcher(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cedula: cleanCedula, turnstileToken: token }),
  });

  const json = (await res.json().catch(() => ({}))) as Partial<CedulaVeRecord> & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(json.error || `No se pudo validar la cédula (HTTP ${res.status}).`);
  }

  return {
    status: Number(json.status ?? 200),
    nombres: String(json.nombres ?? '').trim(),
    apellidos: String(json.apellidos ?? '').trim(),
    rif: String(json.rif ?? '').trim(),
    cedula: String(json.cedula ?? cleanCedula).trim(),
    estado: String(json.estado ?? '').trim(),
  };
}
