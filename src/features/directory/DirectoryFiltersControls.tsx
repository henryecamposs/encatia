import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BadgeCheck, Clock, MoreHorizontal, RotateCcw, Search, Truck, X } from 'lucide-react';
import { getMergedBusinessCategories } from '@/domain/constants';
import { useBusinessCategories } from '@/data/queries';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import type { DirectoryFilters } from '@/store/useAppStore';
import { useAppStore } from '@/store/useAppStore';

export function countActiveDirectoryFilters(filters: DirectoryFilters): number {
  let count = 0;
  if (filters.query.trim()) count += 1;
  if (filters.sector !== 'all') count += 1;
  if (filters.categories.length > 0 || filters.category !== 'all') count += 1;
  if (filters.anchorIds.length > 0 || filters.anchorId !== 'all') count += 1;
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

const DEFAULT_TWO_ROW_CAP = 18;

export function CategoryFilterPills({ wrap = false, onSelect }: CategoryFilterPillsProps) {
  const filters = useAppStore((s) => s.filters);
  const toggleCategoryFilter = useAppStore((s) => s.toggleCategoryFilter);
  const setCategoriesFilter = useAppStore((s) => s.setCategoriesFilter);
  const { data: dynamicCategories } = useBusinessCategories();
  const categories = getMergedBusinessCategories(dynamicCategories);

  const selectedSet = useMemo(() => {
    const list =
      filters.categories.length > 0
        ? filters.categories
        : filters.category !== 'all'
          ? [filters.category]
          : [];
    return new Set(list);
  }, [filters.categories, filters.category]);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalSearch, setModalSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(() =>
    Math.min(DEFAULT_TWO_ROW_CAP, categories.length),
  );
  const containerRef = useRef<HTMLDivElement>(null);

  // Asegurar que cuando carguen categorías dinámicas, el cap inicial se actualice sin exceder 2 filas
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const recalcTwoRows = () => {
      const children = Array.from(container.children) as HTMLElement[];
      if (children.length === 0) return;

      // En jsdom/SSR todos los offsetTop son 0 -> mantener cap por defecto
      const hasLayout = children.some((el) => el.offsetTop > 0 || el.offsetHeight > 0);
      if (!hasLayout) {
        setVisibleCount(Math.min(DEFAULT_TWO_ROW_CAP, categories.length));
        return;
      }

      const rowTops: number[] = [];
      let fitCategories = 0;
      for (const el of children) {
        const role = el.dataset.pillRole;
        if (role === 'more') continue;
        const top = el.offsetTop;
        if (rowTops.length === 0 || Math.abs(top - rowTops[rowTops.length - 1]!) > 6) {
          rowTops.push(top);
        }
        if (rowTops.length > 2) break;
        if (role === 'cat') {
          fitCategories += 1;
        }
      }

      // Si todos cupieron en <= 2 filas, verificamos si el botón "..." cabe al final de la 2da fila
      const moreEl = children.find((el) => el.dataset.pillRole === 'more');
      if (moreEl && rowTops.length >= 2) {
        const secondRowTop = rowTops[1]!;
        if (moreEl.offsetTop - secondRowTop > 6 && fitCategories > 1) {
          fitCategories -= 1;
        }
      }

      if (fitCategories > 0 && fitCategories < visibleCount) {
        setVisibleCount(fitCategories);
      }
    };

    recalcTwoRows();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      setVisibleCount(Math.min(DEFAULT_TWO_ROW_CAP, categories.length));
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [categories.length, visibleCount]);

  const visibleCategories = useMemo(
    () => categories.slice(0, Math.min(visibleCount, categories.length)),
    [categories, visibleCount],
  );

  const visibleSlugSet = useMemo(
    () => new Set(visibleCategories.map((c) => c.value)),
    [visibleCategories],
  );

  const hiddenSelectedCount = useMemo(
    () => Array.from(selectedSet).filter((slug) => !visibleSlugSet.has(slug)).length,
    [selectedSet, visibleSlugSet],
  );

  const hasMoreCategories = categories.length > visibleCategories.length;

  const filteredModalCategories = useMemo(() => {
    const q = modalSearch.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.shortLabel.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q) ||
        c.value.toLowerCase().includes(q),
    );
  }, [categories, modalSearch]);

  return (
    <>
      <div
        ref={containerRef}
        className={
          wrap
            ? 'flex flex-wrap items-center gap-2'
            : 'flex w-full max-w-full min-w-0 flex-wrap items-center gap-2'
        }
      >
        <button
          type="button"
          data-pill-role="all"
          onClick={() => {
            toggleCategoryFilter('all');
            onSelect?.();
          }}
          className={`urban-btn h-9 shrink-0 cursor-pointer rounded-full px-3.5 text-xs font-extrabold transition-colors sm:h-10 sm:px-4 ${
            selectedSet.size === 0
              ? 'bg-asphalt text-asphalt-foreground'
              : 'bg-card text-foreground hover:bg-muted'
          }`}
        >
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-primary" />
          Todos
        </button>

        {visibleCategories.map((cat) => {
          const active = selectedSet.has(cat.value);
          return (
            <button
              key={cat.value}
              type="button"
              data-pill-role="cat"
              aria-pressed={active}
              onClick={() => {
                toggleCategoryFilter(cat.value);
                onSelect?.();
              }}
              className={`urban-btn h-9 shrink-0 cursor-pointer rounded-full px-3.5 text-xs font-bold transition-colors sm:h-10 sm:px-4 ${
                active
                  ? 'border-border bg-primary text-primary-foreground'
                  : 'bg-card text-foreground hover:bg-muted'
              }`}
              title={cat.label}
            >
              {cat.shortLabel}
            </button>
          );
        })}

        {(hasMoreCategories || categories.length > 6) && (
          <button
            type="button"
            data-pill-role="more"
            onClick={() => setModalOpen(true)}
            aria-label="Ver más categorías"
            title="Explorar todas las categorías (selección múltiple)"
            className={`urban-btn inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full px-3.5 text-xs font-black transition-colors sm:h-10 ${
              hiddenSelectedCount > 0
                ? 'border-border bg-primary text-primary-foreground'
                : 'bg-card text-foreground hover:bg-muted'
            }`}
          >
            <MoreHorizontal className="h-4 w-4" />
            {hiddenSelectedCount > 0 && (
              <span className="rounded-full bg-asphalt px-1.5 py-0.5 text-[10px] font-black text-asphalt-foreground">
                +{hiddenSelectedCount}
              </span>
            )}
          </button>
        )}
      </div>

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Todas las Categorías"
        subtitle="Selecciona una o varias categorías para filtrar. Haz clic nuevamente en una seleccionada para destildarla."
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={modalSearch}
                onChange={(e) => setModalSearch(e.target.value)}
                placeholder="Buscar categoría o rubro (ej. farmacia, panadería, taller)..."
                className="h-10 w-full rounded-xl border-2 border-border bg-card pr-8 pl-9 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
              />
              {modalSearch && (
                <button
                  type="button"
                  onClick={() => setModalSearch('')}
                  aria-label="Limpiar búsqueda de categorías"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {selectedSet.size > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCategoriesFilter([])}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Limpiar ({selectedSet.size})
              </Button>
            )}
          </div>

          <div className="max-h-[55vh] overflow-y-auto rounded-2xl border border-border-subtle bg-background-elevated p-3">
            {filteredModalCategories.length === 0 ? (
              <p className="py-6 text-center text-xs font-semibold text-muted-foreground">
                No se encontraron categorías para "{modalSearch}".
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {filteredModalCategories.map((cat) => {
                  const active = selectedSet.has(cat.value);
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleCategoryFilter(cat.value)}
                      className={`urban-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors ${
                        active
                          ? 'border-border bg-primary text-primary-foreground'
                          : 'bg-card text-foreground hover:bg-muted'
                      }`}
                      title={cat.label}
                    >
                      <span>{cat.shortLabel}</span>
                      {cat.label !== cat.shortLabel && (
                        <span
                          className={`text-[10px] font-medium ${
                            active ? 'text-primary-foreground/85' : 'text-muted-foreground'
                          }`}
                        >
                          · {cat.label}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-xs font-bold text-muted-foreground">
              {selectedSet.size === 0
                ? 'Mostrando todas las categorías'
                : `${selectedSet.size} ${selectedSet.size === 1 ? 'categoría seleccionada' : 'categorías seleccionadas'}`}
            </span>
            <Button type="button" variant="primary" size="sm" onClick={() => setModalOpen(false)}>
              Aplicar filtros
            </Button>
          </div>
        </div>
      </Dialog>
    </>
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
    filters.categories.length > 0 ||
    filters.category !== 'all' ||
    filters.anchorIds.length > 0 ||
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
