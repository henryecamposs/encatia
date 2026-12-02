import { useRef, useState } from 'react';
import { Camera, Eye, ImagePlus, Link2, Loader2, Trash2 } from 'lucide-react';
import { uploadOptimizedImage, type MediaFolder } from '@/data/media-upload';
import { useAppStore } from '@/store/useAppStore';

interface ImageUploadFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  folder?: MediaFolder;
  entityId?: string;
}

export function ImageUploadField({
  value,
  onChange,
  label = 'Foto de fachada o producto',
  folder = 'portadas',
  entityId,
}: ImageUploadFieldProps) {
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    setStatusNote(null);
    try {
      const result = await uploadOptimizedImage(file, { folder, entityId });
      onChange(result.url);
      const kb = Math.max(1, Math.round(result.sizeBytes / 1024));
      setStatusNote(
        result.storage === 'garage-s3'
          ? `Foto optimizada y guardada en nube (${kb} KB)`
          : `Foto optimizada correctamente (${kb} KB)`,
      );
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : 'Error al procesar imagen.');
    } finally {
      setProcessing(false);
    }
  };

  const openImageViewer = useAppStore((s) => s.openImageViewer);

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold tracking-wide text-foreground uppercase">
        {label}
      </label>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        {/* Input para galería / archivos del dispositivo */}
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {/* Input directo para cámara */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            disabled={processing}
            className="urban-btn inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-muted px-3 text-xs font-bold text-foreground hover:bg-primary hover:text-primary-foreground"
          >
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            Subir de dispositivo
          </button>

          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            disabled={processing}
            className="urban-btn inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-muted px-3 text-xs font-bold text-foreground hover:bg-primary hover:text-primary-foreground"
          >
            <Camera className="h-4 w-4" />
            Tomar foto
          </button>
        </div>

        <div className="relative min-w-[180px] flex-1">
          <Link2 className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={value.startsWith('data:') ? '' : value}
            onChange={(e) => {
              setStatusNote(null);
              onChange(e.target.value);
            }}
            placeholder="O pega una URL de imagen (opcional)"
            className="h-10 w-full rounded-xl border-2 border-border-subtle bg-card pr-3 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>

        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setStatusNote(null);
            }}
            aria-label="Quitar foto"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-border-subtle bg-card text-accent-flash hover:bg-accent-flash/10"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {statusNote && <p className="text-xs font-semibold text-success">{statusNote}</p>}

      {value && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => openImageViewer(value, label)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openImageViewer(value, label);
            }
          }}
          title="Clic para ver en grande / pantalla completa"
          className="group relative h-32 w-full cursor-zoom-in overflow-hidden rounded-xl border-2 border-border bg-muted transition-all hover:border-primary"
        >
          <img
            src={value}
            alt="Vista previa"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 backdrop-blur-[1px] transition-opacity group-hover:opacity-100">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-xs font-bold text-white shadow-lg">
              <Eye className="h-3.5 w-3.5 text-primary" />
              Ver en modal
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
