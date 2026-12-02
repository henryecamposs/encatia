// Fecha y hora: 2026-12-01 19:28:30-04:00 (America/Caracas)
import { describe, expect, it, vi } from 'vitest';
import * as imageCompress from '@/domain/image-compress';
import { uploadOptimizedImage } from '../media-upload';

describe('uploadOptimizedImage (Garage S3 WebP + Fallback Demo)', () => {
  it('optimiza a WebP y sube al endpoint Garage S3 respetando la carpeta (portadas, productos, esmasbarato)', async () => {
    const mockBlob = new Blob(['fake-webp-bytes'], { type: 'image/webp' });
    vi.spyOn(imageCompress, 'compressImageToWebpBlob').mockResolvedValueOnce({
      blob: mockBlob,
      dataUrl: 'data:image/webp;base64,ZmFrZQ==',
      sizeBytes: mockBlob.size,
      mimeType: 'image/webp',
    });

    let capturedFolder = '';
    let capturedEntity = '';
    let capturedFileName = '';

    const mockFetch = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const form = init?.body as FormData;
      capturedFolder = String(form.get('folder') ?? '');
      capturedEntity = String(form.get('entityId') ?? '');
      const file = form.get('file') as File;
      capturedFileName = file.name;

      return new Response(
        JSON.stringify({
          url: 'https://api.esmasbarato.com/media/productos/barberia-el-bulevar/20261201-abc123.webp',
          sizeBytes: 42000,
          mimeType: 'image/webp',
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      );
    }) as unknown as typeof fetch;

    const fakeFile = new File(['raw-jpg'], 'foto.jpg', { type: 'image/jpeg' });
    const res = await uploadOptimizedImage(fakeFile, {
      folder: 'productos',
      entityId: 'barberia-el-bulevar',
      uploadUrlOverride: 'https://api.esmasbarato.com/media/v1/upload',
      fetchImpl: mockFetch,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(capturedFolder).toBe('productos');
    expect(capturedEntity).toBe('barberia-el-bulevar');
    expect(capturedFileName).toMatch(/\.webp$/);
    expect(res.storage).toBe('garage-s3');
    expect(res.url).toBe(
      'https://api.esmasbarato.com/media/productos/barberia-el-bulevar/20261201-abc123.webp',
    );
    expect(res.mimeType).toBe('image/webp');
  });

  it('usa fallback local-demo WebP cuando no hay endpoint configurado', async () => {
    const mockBlob = new Blob(['demo-webp'], { type: 'image/webp' });
    vi.spyOn(imageCompress, 'compressImageToWebpBlob').mockResolvedValueOnce({
      blob: mockBlob,
      dataUrl: 'data:image/webp;base64,ZGVtbw==',
      sizeBytes: 9000,
      mimeType: 'image/webp',
    });

    const fakeFile = new File(['raw-png'], 'portada.png', { type: 'image/png' });
    const res = await uploadOptimizedImage(fakeFile, {
      folder: 'portadas',
      uploadUrlOverride: null,
    });

    expect(res.storage).toBe('local-demo');
    expect(res.url).toBe('data:image/webp;base64,ZGVtbw==');
    expect(res.folder).toBe('portadas');
  });
});
