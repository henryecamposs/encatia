/**
 * Compresión automática client-side a WebP (< 300 KB, máx 1280px)
 * para fotos tomadas desde la cámara o galería del celular en campo.
 */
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
