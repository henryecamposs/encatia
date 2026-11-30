// Fecha y hora: 2026-11-30 11:45:00-04:00
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface SectionPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  variant?: 'header' | 'footer';
  className?: string;
}

/**
 * Genera el array de páginas a mostrar con elipsis.
 * Sigue el patrón solicitado: 1 2 3 ... 16 17 18
 */
function getPaginationItems(current: number, total: number): Array<number | '...'> {
  if (total <= 6) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  // Si está cerca del inicio
  if (current <= 3) {
    return [1, 2, 3, '...', total - 2, total - 1, total];
  }

  // Si está cerca del final
  if (current >= total - 2) {
    return [1, 2, 3, '...', total - 2, total - 1, total];
  }

  // En el medio: muestra 1, elipsis, ventana actual, elipsis, total
  return [1, '...', current - 1, current, current + 1, '...', total];
}

export function SectionPagination({
  currentPage,
  totalPages,
  onPageChange,
  variant = 'footer',
  className = '',
}: SectionPaginationProps) {
  if (totalPages <= 1) return null;

  const items = getPaginationItems(currentPage, totalPages);
  const isHeader = variant === 'header';

  return (
    <nav
      aria-label="Paginación de sección"
      className={`inline-flex items-center gap-1 select-none ${className}`}
    >
      {/* Botón Anterior */}
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        aria-label="Página anterior"
        className={`inline-flex items-center justify-center rounded-lg border border-border-subtle bg-card text-foreground transition-all ${
          isHeader ? 'h-7 w-7 text-xs' : 'h-8 w-8 text-xs sm:h-8 sm:w-8'
        } ${
          currentPage <= 1
            ? 'cursor-not-allowed opacity-35'
            : 'cursor-pointer hover:bg-muted hover:border-primary active:scale-95'
        }`}
      >
        <ChevronLeft className={isHeader ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      </button>

      {/* Vista Móvil Compacta: Ej. "1 / 18" */}
      <span className="inline-flex sm:hidden px-2 font-mono text-[11px] font-extrabold text-foreground">
        {currentPage} / {totalPages}
      </span>

      {/* Botones de Páginas en Pantallas SM en adelante */}
      <div className="hidden sm:inline-flex items-center gap-1">
        {items.map((item, idx) => {
          if (item === '...') {
            return (
              <span
                key={`ellipsis-${idx}`}
                className="px-1 text-xs font-mono font-bold text-muted-foreground select-none"
              >
                ...
              </span>
            );
          }

          const isCurrent = item === currentPage;
          return (
            <button
              key={`page-${item}`}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={isCurrent ? 'page' : undefined}
              className={`inline-flex items-center justify-center rounded-lg border font-mono text-xs font-bold transition-all ${
                isHeader ? 'h-7 min-w-7 px-1.5' : 'h-8 min-w-8 px-2'
              } ${
                isCurrent
                  ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                  : 'cursor-pointer border-border-subtle bg-card text-foreground hover:bg-muted hover:border-primary/50'
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      {/* Botón Siguiente */}
      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        aria-label="Página siguiente"
        className={`inline-flex items-center justify-center rounded-lg border border-border-subtle bg-card text-foreground transition-all ${
          isHeader ? 'h-7 w-7 text-xs' : 'h-8 w-8 text-xs sm:h-8 sm:w-8'
        } ${
          currentPage >= totalPages
            ? 'cursor-not-allowed opacity-35'
            : 'cursor-pointer hover:bg-muted hover:border-primary active:scale-95'
        }`}
      >
        <ChevronRight className={isHeader ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      </button>
    </nav>
  );
}
