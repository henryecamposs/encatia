import { useRef, useState } from 'react';
import { Camera, Link2, Loader2, Trash2 } from 'lucide-react';
import { compressImageToWebpDataUrl } from '@/domain/image-compress';

interface ImageUploadFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

export function ImageUploadField({
  value,
  onChange,
  label = 'Foto de fachada o producto (se comprime a WebP < 300 KB)',
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [compressing, setCompressing] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setCompressing(true);
    setStatusNote(null);
    try {
      const result = await compressImageToWebpDataUrl(file);
      onChange(result.dataUrl);
      const kb = Math.round(result.sizeBytes / 1024);
      setStatusNote(`Foto optimizada (${kb} KB · ${result.mimeType.replace('image/', '').toUpperCase()})`);
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : 'Error al procesar imagen.');
    } finally {
      setCompressing(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold tracking-wide text-foreground uppercase">
        {label}
      </label>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={compressing}
          className="urban-btn inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-muted px-3 text-xs font-bold text-foreground hover:bg-primary hover:text-primary-foreground"
        >
          {compressing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Camera className="h-4 w-4" />
          )}
          {compressing ? 'Optimizando WebP...' : 'Tomar / Subir foto'}
        </button>

        <div className="relative flex-1">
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
        <div className="relative h-32 w-full overflow-hidden rounded-xl border-2 border-border bg-muted">
          <img
            src={value}
            alt="Vista previa"
            className="h-full w-full object-cover"
          />
        </div>
      )}
    </div>
  );
}
