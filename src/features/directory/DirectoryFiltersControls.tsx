import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  ChevronDown,
  Clock,
  LayoutGrid,
  MapPin,
  MoreHorizontal,
  RotateCcw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { getMergedBusinessCategories } from '@/domain/constants';
import { stripSystemGeoCodes } from '@/domain/geo-scanner';
import type { GeoAnchor } from '@/domain/types';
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
  if (filters.nearMe) count += 1;
  if (filters.onlyDiscounted) count += 1;
  if (filters.onlyNoInitial) count += 1;
  if (filters.onlyVip) count += 1;
  if (filters.onlyCommunity) count += 1;
  if (filters.onlyWithPhone) count += 1;
  return count;
}

interface CategoryFilterPillsProps {
  wrap?: boolean;
  mode?: 'pills' | 'dropdown';
  onSelect?: () => void;
}

const DEFAULT_TWO_ROW_CAP = 18;
const GENERIC_SHORT_LABELS = new Set([
  'tienda',
  'empresa',
  'servicio',
  'servicios',
  'agencia',
  'proveedor',
  'centro',
  'oficina',
  'oficinas',
  'local',
  'comercio',
]);

function getCleanCategoryChipLabel(shortLabel: string, label: string): string {
  const s = shortLabel.trim();
  const l = label.trim();
  if (!s) return l;
  if (GENERIC_SHORT_LABELS.has(s.toLowerCase()) && l.length > s.length) {
    return l;
  }
  return s;
}

export function CategoryFilterPills({
  wrap = false,
  mode = 'pills',
  onSelect,
}: CategoryFilterPillsProps) {
  const filters = useAppStore((s) => s.filters);
  const toggleCategoryFilter = useAppStore((s) => s.toggleCategoryFilter);
  const setCategoriesFilter = useAppStore((s) => s.setCategoriesFilter);
  const { data: dynamicCategories } = useBusinessCategories();
  const categories = getMergedBusinessCategories(dynamicCategories);
  // En las píldoras principales solo mostramos rubros con uso real en la zona
  // (si la fuente no reporta usageCount, se muestran todos). El modal conserva el catálogo completo.
  const pillCategories = useMemo(
    () => categories.filter((c) => c.usageCount === undefined || c.usageCount > 0),
    [categories],
  );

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
    Math.min(DEFAULT_TWO_ROW_CAP, pillCategories.length),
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
        setVisibleCount(Math.min(DEFAULT_TWO_ROW_CAP, pillCategories.length));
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
      setVisibleCount(Math.min(DEFAULT_TWO_ROW_CAP, pillCategories.length));
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [pillCategories.length, visibleCount]);

  const visibleCategories = useMemo(
    () => pillCategories.slice(0, Math.min(visibleCount, pillCategories.length)),
    [pillCategories, visibleCount],
  );

  const visibleSlugSet = useMemo(
    () => new Set(visibleCategories.map((c) => c.value)),
    [visibleCategories],
  );

  const hiddenSelectedCount = useMemo(
    () => Array.from(selectedSet).filter((slug) => !visibleSlugSet.has(slug)).length,
    [selectedSet, visibleSlugSet],
  );

  const hasMoreCategories = pillCategories.length > visibleCategories.length;

  const deduplicatedModalCategories = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<(typeof categories)[number] & { displayName: string }> = [];
    for (const c of categories) {
      const displayName = getCleanCategoryChipLabel(c.shortLabel, c.label);
      const key = displayName.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...c, displayName });
    }
    return out;
  }, [categories]);

  const filteredModalCategories = useMemo(() => {
    const q = modalSearch.trim().toLowerCase();
    if (!q) return deduplicatedModalCategories;
    return deduplicatedModalCategories.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q) ||
        c.value.toLowerCase().includes(q),
    );
  }, [deduplicatedModalCategories, modalSearch]);

  const selectedLabelSummary = useMemo(() => {
    if (selectedSet.size === 0) return 'Categorías';
    if (selectedSet.size === 1) {
      const firstSlug = Array.from(selectedSet)[0];
      const match = deduplicatedModalCategories.find((c) => c.value === firstSlug);
      return match?.displayName ?? '1 categoría';
    }
    return `Categorías (${selectedSet.size})`;
  }, [selectedSet, deduplicatedModalCategories]);

  return (
    <>
      {mode === 'dropdown' ? (
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          aria-expanded={modalOpen}
          className={`hard-pill min-h-[36px] px-3 text-[12px] ${
            selectedSet.size > 0
              ? 'border-border bg-primary text-primary-foreground shadow-[2px_2px_0_var(--border)]'
              : 'bg-card text-foreground hover:bg-muted'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
          <span className="max-w-[140px] truncate">{selectedLabelSummary}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        </button>
      ) : (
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
          className={`hard-pill h-10 px-3.5 text-[12px] sm:h-10 sm:px-4 ${
            selectedSet.size === 0
              ? 'hard-pill-active'
              : 'text-foreground hover:bg-muted'
          }`}
        >
          <span
            className={`mr-1 inline-block h-2 w-2 rounded-full ${
              selectedSet.size === 0 ? 'bg-primary' : 'bg-primary'
            }`}
          />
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
              className={`hard-pill h-7 px-2.5 text-[10.5px] ${
                active
                  ? 'border-border bg-primary text-primary-foreground shadow-[2px_2px_0_var(--border)]'
                  : 'text-foreground hover:bg-muted'
              }`}
              title={cat.label}
            >
              {cat.shortLabel}
            </button>
          );
        })}

        {(hasMoreCategories || pillCategories.length > 6) && (
          <button
            type="button"
            data-pill-role="more"
            onClick={() => setModalOpen(true)}
            aria-label="Ver más categorías"
            title="Explorar todas las categorías (selección múltiple)"
            className={`hard-pill h-7 px-2.5 text-[10.5px] ${
              hiddenSelectedCount > 0
                ? 'border-border bg-primary text-primary-foreground shadow-[2px_2px_0_var(--border)]'
                : 'text-foreground hover:bg-muted'
            }`}
          >
            <MoreHorizontal className="h-4 w-4" />
            <span>Más</span>
            {hiddenSelectedCount > 0 && (
              <span className="rounded-full bg-asphalt px-1.5 py-0.5 text-[10px] font-black text-asphalt-foreground">
                +{hiddenSelectedCount}
              </span>
            )}
          </button>
        )}
      </div>
      )}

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
                aria-label="Buscar categoría o rubro"
                placeholder="Buscar categoría o rubro (ej. farmacia, panadería, taller)..."
                className="h-11 w-full rounded-xl border-2 border-border bg-card pr-8 pl-9 text-sm font-bold text-foreground focus:border-primary focus:outline-none sm:h-10"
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

          <div>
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
                      onClick={() => {
                        toggleCategoryFilter(cat.value);
                        onSelect?.();
                      }}
                      className={`hard-pill min-h-[36px] px-3.5 text-[12px] ${
                        active
                          ? 'border-border bg-primary text-primary-foreground shadow-[2px_2px_0_var(--border)]'
                          : 'bg-card text-foreground hover:bg-muted'
                      }`}
                      title={cat.label}
                    >
                      <span>{cat.displayName}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <p className="text-xs font-bold text-muted-foreground">
            {selectedSet.size === 0
              ? 'Se aplica al instante al tocar cualquier categoría.'
              : `${selectedSet.size} ${selectedSet.size === 1 ? 'categoría activa' : 'categorías activas'} · se aplica al instante`}
          </p>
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
    filters.nearMe ||
    filters.onlyDiscounted ||
    filters.onlyNoInitial ||
    filters.onlyVip ||
    filters.onlyCommunity ||
    filters.onlyWithPhone ||
    filters.query.trim().length > 0 ||
    filters.sector !== 'all';

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setFilter('nearMe', !filters.nearMe);
          onSelect?.();
        }}
        className={`hard-pill h-7 px-2.5 text-[10.5px] ${
          filters.nearMe ? 'hard-pill-active-green' : 'text-foreground hover:bg-muted'
        }`}
      >
        <MapPin className="h-3.5 w-3.5" />
        Cerca de mí
      </button>

      <button
        type="button"
        onClick={() => {
          setFilter('onlyDiscounted', !filters.onlyDiscounted);
          onSelect?.();
        }}
        className={`hard-pill h-7 px-2.5 text-[10.5px] ${
          filters.onlyDiscounted ? 'hard-pill-active' : 'text-foreground hover:bg-muted'
        }`}
      >
        Con descuento
      </button>

      <button
        type="button"
        onClick={() => {
          setFilter('onlyOpenNow', !filters.onlyOpenNow);
          onSelect?.();
        }}
        className={`hard-pill h-7 px-2.5 text-[10.5px] ${
          filters.onlyOpenNow
            ? 'hard-pill-active-green'
            : 'text-foreground hover:bg-muted'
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
        className={`hard-pill h-7 px-2.5 text-[10.5px] ${
          filters.paymentMethod === 'cashea'
            ? 'border-border bg-accent-flash text-white shadow-[2px_2px_0_var(--border)]'
            : 'text-foreground hover:bg-muted'
        }`}
      >
        Acepta Cashea
      </button>

      <button
        type="button"
        onClick={() => {
          setFilter('onlyNoInitial', !filters.onlyNoInitial);
          onSelect?.();
        }}
        aria-pressed={filters.onlyNoInitial}
        className={`hard-pill min-h-[28px] px-2.5 text-[10.5px] ${
          filters.onlyNoInitial
            ? 'hard-pill-active-flash'
            : 'text-foreground hover:bg-muted'
        }`}
      >
        0% inicial
      </button>

      <button
        type="button"
        onClick={() => {
          setFilter('onlyVip', !filters.onlyVip);
          onSelect?.();
        }}
        aria-pressed={filters.onlyVip}
        className={`hard-pill min-h-[28px] px-2.5 text-[10.5px] ${
          filters.onlyVip
            ? 'border-border bg-warning text-[#121417] shadow-[2px_2px_0_var(--border)]'
            : 'text-foreground hover:bg-muted'
        }`}
      >
        VIP
      </button>

      <button
        type="button"
        onClick={() => {
          setFilter('onlyCommunity', !filters.onlyCommunity);
          onSelect?.();
        }}
        aria-pressed={filters.onlyCommunity}
        className={`hard-pill min-h-[28px] px-2.5 text-[10.5px] ${
          filters.onlyCommunity
            ? 'hard-pill-active'
            : 'text-foreground hover:bg-muted'
        }`}
      >
        Comunitarios
      </button>

      <button
        type="button"
        onClick={() => {
          setFilter('onlyWithPhone', !filters.onlyWithPhone);
          onSelect?.();
        }}
        aria-pressed={filters.onlyWithPhone}
        className={`hard-pill min-h-[28px] px-2.5 text-[10.5px] ${
          filters.onlyWithPhone
            ? 'hard-pill-active-green'
            : 'text-foreground hover:bg-muted'
        }`}
      >
        Con teléfono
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
        className={`hard-pill h-7 px-2.5 text-[10.5px] ${
          filters.paymentMethod === 'pago-movil'
            ? 'hard-pill-active'
            : 'text-foreground hover:bg-muted'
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
        className={`hard-pill h-7 px-2.5 text-[10.5px] ${
          filters.onlyDelivery
            ? 'hard-pill-active'
            : 'text-foreground hover:bg-muted'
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
        className={`hard-pill h-7 px-2.5 text-[10.5px] ${
          filters.onlyVerified
            ? 'hard-pill-active-green'
            : 'text-foreground hover:bg-muted'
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

interface LandmarkFilterButtonProps {
  anchors: GeoAnchor[];
  zoneName: string;
}

export function LandmarkFilterButton({ anchors, zoneName }: LandmarkFilterButtonProps) {
  const filters = useAppStore((s) => s.filters);
  const toggleAnchorFilter = useAppStore((s) => s.toggleAnchorFilter);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const selectedIds = useMemo(() => {
    if (filters.anchorIds.length > 0) return filters.anchorIds;
    return filters.anchorId !== 'all' ? [filters.anchorId] : [];
  }, [filters.anchorIds, filters.anchorId]);

  const filteredAnchors = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return anchors;
    return anchors.filter((a) => stripSystemGeoCodes(a.name).toLowerCase().includes(q));
  }, [anchors, search]);

  if (anchors.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        className={`hard-pill min-h-[36px] px-3 text-[12px] ${
          selectedIds.length > 0
            ? 'hard-pill-active'
            : 'bg-card text-foreground hover:bg-muted'
        }`}
        title={`Filtrar por punto de referencia en ${zoneName}`}
      >
        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
        <span>
          {selectedIds.length > 0
            ? `Referencias (${selectedIds.length})`
            : 'Referencias'}
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0" />
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Puntos de referencia en ${zoneName}`}
        subtitle="Elige uno o varios lugares conocidos para ver solo negocios cercanos."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-3.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label={`Buscar punto de referencia en ${zoneName}`}
                placeholder="Buscar metro, plaza, banco, clínica…"
                className="h-10 w-full rounded-xl border-2 border-border bg-card pr-8 pl-9 text-sm font-bold text-foreground focus:border-primary focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {selectedIds.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toggleAnchorFilter('all')}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Limpiar
              </Button>
            )}
          </div>

          <div>
            {filteredAnchors.length === 0 ? (
              <p className="py-5 text-center text-xs font-semibold text-muted-foreground">
                No se encontraron referencias para &ldquo;{search}&rdquo;.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {filteredAnchors.map((anchor) => {
                  const active = selectedIds.includes(anchor.id);
                  const cleanName = stripSystemGeoCodes(anchor.name);
                  return (
                    <button
                      key={anchor.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleAnchorFilter(anchor.id)}
                      className={`hard-pill min-h-[34px] px-3 text-[11.5px] ${
                        active
                          ? 'border-border bg-primary text-primary-foreground shadow-[2px_2px_0_var(--border)]'
                          : 'bg-card text-foreground hover:bg-muted'
                      }`}
                    >
                      <MapPin
                        className={`h-3 w-3 shrink-0 ${
                          active ? 'text-primary-foreground' : 'text-accent-flash'
                        }`}
                      />
                      <span>{cleanName}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <p className="text-xs font-bold text-muted-foreground">
            {selectedIds.length === 0
              ? 'Se aplica al instante al tocar un punto de referencia.'
              : `${selectedIds.length} ${selectedIds.length === 1 ? 'referencia activa' : 'referencias activas'} · se aplica al instante`}
          </p>
        </div>
      </Dialog>
    </>
  );
}
