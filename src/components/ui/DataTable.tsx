import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { ChevronDown, ChevronLeft, ChevronRight, MoreVertical, Search } from 'lucide-react';
import { Button } from './Button';

export interface RowActionItem<T> {
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  hidden?: (row: T) => boolean;
  onClick?: (row: T) => void;
  children?: RowActionItem<T>[];
}

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  actions?: RowActionItem<T>[];
  searchPlaceholder?: string;
  filterSlot?: ReactNode;
  emptyMessage?: string;
  initialPageSize?: number;
  renderFooterActions?: (filteredRows: T[]) => ReactNode;
}

function RowActionsMenu<T>({
  row,
  actions,
}: {
  row: T;
  actions: RowActionItem<T>[];
}) {
  const [open, setOpen] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ top?: number; bottom?: number; right: number }>({
    top: 0,
    right: 16,
  });
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const portalMenuRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 220 && rect.top > spaceBelow;
    const right = Math.max(8, window.innerWidth - rect.right);
    if (openUp) {
      setCoords({ bottom: window.innerHeight - rect.top + 6, right });
    } else {
      setCoords({ top: rect.bottom + 6, right });
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const inTrigger = menuRef.current?.contains(target);
      const inPortal = portalMenuRef.current?.contains(target);
      if (!inTrigger && !inPortal) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const handleRepositionOrClose = () => {
      setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleRepositionOrClose, true);
    window.addEventListener('resize', handleRepositionOrClose);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleRepositionOrClose, true);
      window.removeEventListener('resize', handleRepositionOrClose);
    };
  }, [open, updatePosition]);

  const visibleActions = actions
    .map((action) => {
      if (action.hidden && action.hidden(row)) return null;
      if (action.children) {
        const visibleChildren = action.children.filter((c) => !c.hidden || !c.hidden(row));
        if (visibleChildren.length === 0) return null;
        return { ...action, children: visibleChildren };
      }
      return action;
    })
    .filter((a): a is RowActionItem<T> => a !== null);
  if (visibleActions.length === 0) return null;

  return (
    <div ref={menuRef} className="relative flex justify-end">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Abrir menú de acciones"
        aria-expanded={open}
        onClick={() => {
          if (!open) {
            setExpandedGroup(null);
            updatePosition();
          }
          setOpen((prev) => !prev);
        }}
        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-card text-foreground hover:border-border hover:bg-muted"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={portalMenuRef}
            role="menu"
            style={{
              top: coords.top !== undefined ? `${coords.top}px` : undefined,
              bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
              right: `${coords.right}px`,
            }}
            className="urban-card-sm fixed z-[9999] max-h-[75vh] min-w-56 overflow-y-auto rounded-xl border border-border bg-card p-1.5 shadow-2xl"
          >
            {visibleActions.map((action) => {
              const hasChildren = Boolean(action.children && action.children.length > 0);
              const isExpanded = expandedGroup === action.label;

              if (hasChildren && action.children) {
                return (
                  <div key={action.label} className="my-0.5">
                    <button
                      type="button"
                      role="menuitem"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedGroup((prev) => (prev === action.label ? null : action.label))}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                    >
                      <span className="flex items-center gap-2">
                        {action.icon}
                        <span>{action.label}</span>
                      </span>
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                      )}
                    </button>
                    {isExpanded && (
                      <div className="mt-0.5 ml-3 flex flex-col gap-0.5 border-l border-border-subtle pl-2">
                        {action.children.map((child) => (
                          <button
                            key={child.label}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpen(false);
                              setExpandedGroup(null);
                              child.onClick?.(row);
                            }}
                            className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                              child.danger
                                ? 'text-accent-flash hover:bg-accent-flash/10'
                                : 'text-foreground hover:bg-muted'
                            }`}
                          >
                            {child.icon}
                            <span>{child.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <button
                  key={action.label}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    setExpandedGroup(null);
                    action.onClick?.(row);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    action.danger
                      ? 'text-accent-flash hover:bg-accent-flash/10'
                      : 'text-foreground hover:bg-muted'
                  }`}
                >
                  {action.icon}
                  <span>{action.label}</span>
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}

export function DataTable<T>({
  data,
  columns,
  actions,
  searchPlaceholder = 'Buscar en la tabla...',
  filterSlot,
  emptyMessage = 'No hay registros que coincidan con tu búsqueda.',
  initialPageSize = 8,
  renderFooterActions,
}: DataTableProps<T>) {
  const [globalFilter, setGlobalFilter] = useState('');

  const allColumns: ColumnDef<T, unknown>[] = actions?.length
    ? [
        ...columns,
        {
          id: '__actions',
          header: () => <span className="sr-only">Acciones</span>,
          cell: ({ row }) => <RowActionsMenu row={row.original} actions={actions} />,
        },
      ]
    : columns;

  const table = useReactTable({
    data,
    columns: allColumns,
    state: {
      globalFilter,
    },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: initialPageSize,
      },
    },
  });

  const filteredRows = table.getFilteredRowModel().rows;
  const filteredCount = filteredRows.length;

  return (
    <div className="w-full max-w-full min-w-0 space-y-3">
      {/* Barra superior de búsqueda y filtros */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-10 w-full rounded-xl border-2 border-border bg-card pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>
        {filterSlot && <div className="flex flex-wrap items-center gap-2">{filterSlot}</div>}
      </div>

      {/* Tabla con contención estricta para evitar desborde horizontal en móvil */}
      <div className="urban-card w-full max-w-full min-w-0 overflow-hidden rounded-2xl">
        <div className="min-h-[400px] w-full max-w-full min-w-0 overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-left text-sm">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr
                  key={headerGroup.id}
                  className="border-b-2 border-border bg-muted/70 text-xs font-extrabold tracking-wider text-foreground uppercase"
                >
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-4 py-3 whitespace-nowrap">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={allColumns.length}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-muted/40"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 align-middle">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación obligatoria */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-border bg-muted/40 px-4 py-2.5 text-xs">
          <span className="font-semibold text-muted-foreground">
            {filteredCount} registro{filteredCount === 1 ? '' : 's'} · Página{' '}
            <strong className="text-foreground">
              {table.getState().pagination.pageIndex + 1}
            </strong>{' '}
            de <strong className="text-foreground">{Math.max(1, table.getPageCount())}</strong>
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {renderFooterActions?.(filteredRows.map((r) => r.original))}
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Siguiente
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
