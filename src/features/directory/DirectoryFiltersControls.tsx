import { BadgeCheck, Clock, RotateCcw, Truck } from 'lucide-react';
import { getMergedBusinessCategories } from '@/domain/constants';
import { useBusinessCategories } from '@/data/queries';
import type { DirectoryFilters } from '@/store/useAppStore';
import { useAppStore } from '@/store/useAppStore';

export function countActiveDirectoryFilters(filters: DirectoryFilters): number {
  let count = 0;
  if (filters.query.trim()) count += 1;
  if (filters.sector !== 'all') count += 1;
  if (filters.category !== 'all') count += 1;
  if (filters.anchorId !== 'all') count += 1;
  if (filters.paymentMethod !== 'all') count += 1;
  if (filters.onlyOpenNow) count += 1;
  if (filters.onlyVerified) count += 1;
  if (filters.onlyDelivery) count += 1;
  return count;
}

interface CategoryFilterPillsProps {
  wrap?: boolean;
  onSelect?: () => void;
}

export function CategoryFilterPills({ wrap = false, onSelect }: CategoryFilterPillsProps) {
  const filters = useAppStore((s) => s.filters);
  const setFilter = useAppStore((s) => s.setFilter);
  const { data: dynamicCategories } = useBusinessCategories();
  const categories = getMergedBusinessCategories(dynamicCategories);

  return (
    <div
      className={
        wrap
          ? 'flex flex-wrap items-center gap-2'
          : 'no-scrollbar flex w-full max-w-full min-w-0 items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap'
      }
    >
      <button
        type="button"
        onClick={() => {
          setFilter('category', 'all');
          onSelect?.();
        }}
        className={`urban-btn h-9 shrink-0 cursor-pointer rounded-full px-3.5 text-xs font-extrabold transition-colors sm:h-10 sm:px-4 ${
          filters.category === 'all'
            ? 'bg-asphalt text-asphalt-foreground'
            : 'bg-card text-foreground hover:bg-muted'
        }`}
      >
        <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-primary" />
        Todos
      </button>

      {categories.map((cat) => {
        const active = filters.category === cat.value;
        return (
          <button
            key={cat.value}
            type="button"
            onClick={() => {
              setFilter('category', cat.value);
              onSelect?.();
            }}
            className={`urban-btn h-9 shrink-0 cursor-pointer rounded-full px-3.5 text-xs font-bold transition-colors sm:h-10 sm:px-4 ${
              active
                ? 'bg-primary text-primary-foreground'
                : 'bg-card text-foreground hover:bg-muted'
            }`}
          >
            {cat.shortLabel}
          </button>
        );
      })}
    </div>
  );
}

interface QuickFilterButtonsProps {
  showReset?: boolean;
  onSelect?: () => void;
}

export function QuickFilterButtons({ showReset = true, onSelect }: QuickFilterButtonsProps) {
  const filters = useAppStore((s) => s.filters);
  const setFilter = useAppStore((s) => s.setFilter);
  const resetFilters = useAppStore((s) => s.resetFilters);

  const hasQuickOrCategory =
    filters.category !== 'all' ||
    filters.anchorId !== 'all' ||
    filters.paymentMethod !== 'all' ||
    filters.onlyOpenNow ||
    filters.onlyVerified ||
    filters.onlyDelivery ||
    filters.query.trim().length > 0 ||
    filters.sector !== 'all';

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setFilter('onlyOpenNow', !filters.onlyOpenNow);
          onSelect?.();
        }}
        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
          filters.onlyOpenNow
            ? 'border-border bg-success text-success-foreground'
            : 'border-border-subtle bg-muted text-foreground hover:border-border'
        }`}
      >
        <Clock className="h-3.5 w-3.5" />
        Abierto ahora (VE)
      </button>

      <button
        type="button"
        onClick={() => {
          setFilter(
            'paymentMethod',
            filters.paymentMethod === 'cashea' ? 'all' : 'cashea',
          );
          onSelect?.();
        }}
        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
          filters.paymentMethod === 'cashea'
            ? 'border-border bg-primary text-primary-foreground'
            : 'border-border-subtle bg-muted text-foreground hover:border-border'
        }`}
      >
        Acepta Cashea
      </button>

      <button
        type="button"
        onClick={() => {
          setFilter(
            'paymentMethod',
            filters.paymentMethod === 'pago-movil' ? 'all' : 'pago-movil',
          );
          onSelect?.();
        }}
        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
          filters.paymentMethod === 'pago-movil'
            ? 'border-border bg-primary text-primary-foreground'
            : 'border-border-subtle bg-muted text-foreground hover:border-border'
        }`}
      >
        Pago Móvil
      </button>

      <button
        type="button"
        onClick={() => {
          setFilter('onlyDelivery', !filters.onlyDelivery);
          onSelect?.();
        }}
        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
          filters.onlyDelivery
            ? 'border-border bg-asphalt text-asphalt-foreground'
            : 'border-border-subtle bg-muted text-foreground hover:border-border'
        }`}
      >
        <Truck className="h-3.5 w-3.5" />
        Con Delivery
      </button>

      <button
        type="button"
        onClick={() => {
          setFilter('onlyVerified', !filters.onlyVerified);
          onSelect?.();
        }}
        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
          filters.onlyVerified
            ? 'border-border bg-success text-success-foreground'
            : 'border-border-subtle bg-muted text-foreground hover:border-border'
        }`}
      >
        <BadgeCheck className="h-3.5 w-3.5" />
        Solo verificados
      </button>

      {showReset && hasQuickOrCategory && (
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-accent-flash hover:bg-accent-flash/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Limpiar filtros
        </button>
      )}
    </>
  );
}
