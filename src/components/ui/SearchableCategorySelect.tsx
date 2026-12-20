// Fecha y hora: 2026-12-08 19:50:00-04:00
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { normalizeSearchText } from '@/domain/semantic-search';

export interface CategoryOption {
  value: string;
  label: string;
}

interface SearchableCategorySelectProps {
  value: string;
  onChange: (value: string) => void;
  options: CategoryOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function SearchableCategorySelect({
  value,
  onChange,
  options,
  placeholder = 'Escribe para buscar categoría...',
  disabled = false,
  className = '',
}: SearchableCategorySelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  const sortedOptions = useMemo(
    () => [...options].sort((a, b) => a.label.localeCompare(b.label, 'es')),
    [options],
  );

  const selectedOption = useMemo(
    () => sortedOptions.find((o) => o.value === value),
    [sortedOptions, value],
  );

  const filtered = useMemo(() => {
    const q = normalizeSearchText(search);
    if (!q) return sortedOptions;
    return sortedOptions.filter(
      (o) => normalizeSearchText(o.label).includes(q) || normalizeSearchText(o.value).includes(q),
    );
  }, [sortedOptions, search]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        className="flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 text-left text-xs font-bold text-foreground transition-colors hover:border-primary/60 focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="truncate">{selectedOption?.label ?? value ?? placeholder}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-xl border border-border bg-card p-1.5 shadow-[var(--shadow-pop)]">
          <div className="relative mb-1.5">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              autoFocus
              autoComplete="off"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={placeholder}
              className="h-9 w-full rounded-lg border border-border-subtle bg-background-elevated pr-2.5 pl-8 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
            />
          </div>
          <div className="max-h-56 overflow-y-auto space-y-0.5">
            {filtered.length === 0 ? (
              <p className="px-2 py-3 text-center text-[11px] text-muted-foreground">
                No se encontraron categorías para &ldquo;{search}&rdquo;.
              </p>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setSearch('');
                      setOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-primary/15 text-primary'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
