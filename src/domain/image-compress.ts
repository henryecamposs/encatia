/**
 * Compresión automática client-side a WebP (< 300 KB, máx 1280px)
 * para fotos tomadas desde la cámara o galería del celular en campo.
 */
function dataUrlToBlob(dataUrl: string, fallbackMime = 'image/webp'): Blob {
  const [header = '', base64 = ''] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);base64/i);
  const mimeType = mimeMatch?.[1] || fallbackMime;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export async function compressImageToWebpDataUrl(
  file: File,
  maxWidth = 1280,
  targetBytes = 300 * 1024,
): Promise<{ dataUrl: string; sizeBytes: number; mimeType: string }> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
      el.src = objectUrl;
    });

    const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * ratio));
    const height = Math.max(1, Math.round(img.height * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Contexto gráfico no disponible en el navegador.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const mimeType = canvas.toDataURL('image/webp').startsWith('data:image/webp')
      ? 'image/webp'
      : 'image/jpeg';

    let quality = 0.84;
    let dataUrl = canvas.toDataURL(mimeType, quality);

    const estimateBytes = (url: string) => Math.ceil((url.length * 3) / 4);
    while (estimateBytes(dataUrl) > targetBytes && quality > 0.35) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL(mimeType, quality);
    }

    return {
      dataUrl,
      sizeBytes: estimateBytes(dataUrl),
      mimeType,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function compressImageToWebpBlob(
  file: File,
  maxWidth = 1280,
  targetBytes = 300 * 1024,
): Promise<{ blob: Blob; dataUrl: string; sizeBytes: number; mimeType: string }> {
  const result = await compressImageToWebpDataUrl(file, maxWidth, targetBytes);
  const blob = dataUrlToBlob(result.dataUrl, result.mimeType);
  return {
    blob,
    dataUrl: result.dataUrl,
    sizeBytes: blob.size || result.sizeBytes,
    mimeType: blob.type || result.mimeType,
  };
}
