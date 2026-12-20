import { useEffect } from 'react';
import { X, ExternalLink } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

export function ImageViewerModal() {
  const imageViewer = useAppStore((s) => s.imageViewer);
  const closeImageViewer = useAppStore((s) => s.closeImageViewer);

  useEffect(() => {
    if (!imageViewer.isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeImageViewer();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [imageViewer.isOpen, closeImageViewer]);

  if (!imageViewer.isOpen || !imageViewer.imageUrl) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Visor de imagen"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-3 backdrop-blur-md animate-in fade-in duration-200"
      onClick={closeImageViewer}
    >
      <div
        className="relative flex flex-col items-center max-w-[92vw] max-h-[92vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra superior con acciones */}
        <div className="absolute top-2 right-2 z-10 flex items-center gap-2">
          <a
            href={imageViewer.imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Abrir imagen original"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/90 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={closeImageViewer}
            aria-label="Cerrar visor"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/90 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Imagen en grande */}
        <img
          src={imageViewer.imageUrl}
          alt={imageViewer.title || 'Vista previa ampliada'}
          className="max-h-[82vh] max-w-[90vw] select-none rounded-xl border border-white/10 object-contain shadow-[var(--shadow-pop)]"
          loading="eager"
        />

        {/* Pie de foto / Título si existe */}
        {imageViewer.title && (
          <div className="mt-2.5 max-w-full rounded-lg bg-black/70 px-4 py-1.5 text-center text-xs font-semibold text-white/90 backdrop-blur-sm">
            {imageViewer.title}
          </div>
        )}
      </div>
    </div>
  );
}
