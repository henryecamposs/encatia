// Fecha y hora: 2026-12-01 19:26:00-04:00 (America/Caracas)
// Cliente de subida de imágenes hacia Garage S3 (esmasbarato-media) con optimización WebP previa.

import { compressImageToWebpBlob } from '@/domain/image-compress';
import { getApiAnonKey, getApiBaseUrl, getSupabaseClient, hasSupabaseEnv } from './supabase-client';

export type MediaFolder = 'esmasbarato' | 'portadas' | 'productos';

export interface UploadedMediaResult {
  url: string;
  sizeBytes: number;
  mimeType: string;
  folder: MediaFolder;
  storage: 'garage-s3' | 'local-demo';
}

export function resolveMediaUploadUrl(): string | null {
  const explicit = (import.meta.env.VITE_MEDIA_UPLOAD_URL as string | undefined)?.trim();
  if (explicit && explicit.startsWith('http')) {
    return explicit;
  }
  if (!hasSupabaseEnv()) return null;
  const apiBase = getApiBaseUrl();
  return apiBase ? `${apiBase}/media/v1/upload` : null;
}

/**
 * Optimiza la imagen en cliente a WebP y, si el Full-Stack de Linveo está configurado,
 * la sube al servicio esmasbarato-media respaldado por Garage S3 dentro de la carpeta indicada
 * (`esmasbarato`, `portadas` o `productos`). En modo demo sin backend, usa fallback local.
 */
export async function uploadOptimizedImage(
  file: File,
  options: {
    folder?: MediaFolder;
    entityId?: string;
    uploadUrlOverride?: string | null;
    fetchImpl?: typeof fetch;
  } = {},
): Promise<UploadedMediaResult> {
  const folder: MediaFolder = options.folder ?? 'portadas';
  const maxWidth = folder === 'productos' ? 1024 : 1280;
  const compressed = await compressImageToWebpBlob(file, maxWidth, 300 * 1024);

  const uploadUrl =
    options.uploadUrlOverride !== undefined
      ? options.uploadUrlOverride
      : resolveMediaUploadUrl();

  if (!uploadUrl) {
    return {
      url: compressed.dataUrl,
      sizeBytes: compressed.sizeBytes,
      mimeType: compressed.mimeType,
      folder,
      storage: 'local-demo',
    };
  }

  const formData = new FormData();
  const ext = compressed.mimeType === 'image/webp' ? 'webp' : 'jpg';
  const uploadFile = new File([compressed.blob], `${folder}-${Date.now()}.${ext}`, {
    type: compressed.mimeType,
  });
  formData.append('folder', folder);
  if (options.entityId?.trim()) {
    formData.append('entityId', options.entityId.trim());
  }
  formData.append('file', uploadFile);

  const headers: Record<string, string> = {};
  const anonKey = getApiAnonKey();
  if (anonKey) {
    headers.apikey = anonKey;
  }

  // Si hay sesión autenticada (ej. Admin en GoTrue), adjuntar su Bearer JWT; si no, usar anonKey
  const client = getSupabaseClient();
  let bearerToken = anonKey;
  if (client) {
    try {
      const { data } = await client.auth.getSession();
      if (data.session?.access_token) {
        bearerToken = data.session.access_token;
      }
    } catch {
      // mantener anonKey
    }
  }
  if (bearerToken) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }

  const doFetch = options.fetchImpl ?? fetch;
  const response = await doFetch(uploadUrl, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (!response.ok) {
    let errDetail = `Error HTTP ${response.status}`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) errDetail = body.error;
    } catch {
      // ignore json parse
    }
    throw new Error(`No se pudo subir la foto al servidor: ${errDetail}`);
  }

  const payload = (await response.json()) as {
    url: string;
    sizeBytes?: number;
    mimeType?: string;
  };

  if (!payload.url) {
    throw new Error('El servidor no devolvió una dirección válida para la imagen.');
  }

  return {
    url: payload.url,
    sizeBytes: payload.sizeBytes ?? compressed.sizeBytes,
    mimeType: payload.mimeType ?? 'image/webp',
    folder,
    storage: 'garage-s3',
  };
}
