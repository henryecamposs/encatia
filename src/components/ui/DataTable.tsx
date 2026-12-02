import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { ChevronLeft, ChevronRight, MoreVertical, Search } from 'lucide-react';
import { Button } from './Button';

export interface RowActionItem<T> {
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  hidden?: (row: T) => boolean;
  onClick: (row: T) => void;
}

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  actions?: RowActionItem<T>[];
  searchPlaceholder?: string;
  filterSlot?: ReactNode;
  emptyMessage?: string;
  initialPageSize?: number;
}

function RowActionsMenu<T>({
  row,
  actions,
  isNearBottom = false,
}: {
  row: T;
  actions: RowActionItem<T>[];
  isNearBottom?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const visibleActions = actions.filter((a) => !a.hidden || !a.hidden(row));
  if (visibleActions.length === 0) return null;

  return (
    <div ref={menuRef} className="relative flex justify-end">
      <button
        type="button"
        aria-label="Abrir menú de acciones"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border-subtle bg-card text-foreground hover:border-border hover:bg-muted"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="menu"
          className={`urban-card-sm absolute right-0 z-30 min-w-48 rounded-xl p-1.5 shadow-xl ${
            isNearBottom ? 'bottom-full mb-1' : 'top-10'
          }`}
        >
          {visibleActions.map((action) => (
            <button
              key={action.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                action.onClick(row);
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
          ))}
        </div>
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
}: DataTableProps<T>) {
  const [globalFilter, setGlobalFilter] = useState('');

  const allColumns: ColumnDef<T, unknown>[] = actions?.length
    ? [
        ...columns,
        {
          id: '__actions',
          header: () => <span className="sr-only">Acciones</span>,
          cell: ({ row, table: t }) => {
            const rows = t.getRowModel().rows;
            const isNearBottom = rows.length > 2 && row.index >= rows.length - 2;
            return <RowActionsMenu row={row.original} actions={actions} isNearBottom={isNearBottom} />;
          },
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

  const filteredCount = table.getFilteredRowModel().rows.length;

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

          <div className="flex items-center gap-2">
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
