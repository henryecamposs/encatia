import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-2xl',
  footer,
  children,
}: SheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[800] flex justify-end bg-asphalt/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`relative flex h-full w-full flex-col border-l border-border bg-card shadow-[var(--shadow-pop)] ${maxWidthClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border-subtle px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display truncate text-xl font-extrabold tracking-[-0.025em] text-foreground sm:text-2xl">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[11px] border border-border bg-card text-foreground hover:border-primary/40 hover:text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Cuerpo scrolleable */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {/* Pie fijo opcional */}
        {footer && (
          <div className="shrink-0 border-t border-border-subtle bg-card px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
