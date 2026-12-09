// Fecha y hora: 2026-12-08 14:13:30-04:00
import { useEffect, useMemo, useState } from 'react';
import { Crosshair, Plus, RotateCcw, Search, Tag, X } from 'lucide-react';
import { getMergedBusinessCategories } from '@/domain/constants';
import type { GeoSector } from '@/domain/types';
import { useBusinessCategories } from '@/data/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

const COMMON_RUBRO_KEYWORDS: Array<{ id: string; label: string; keyword: string }> = [
  { id: 'farmacia', label: 'Farmacia', keyword: 'Farmacia' },
  { id: 'clinica', label: 'Clínica / Laboratorio', keyword: 'Clínica' },
  { id: 'ferreteria', label: 'Ferretería', keyword: 'Ferretería' },
  { id: 'panaderia', label: 'Panadería', keyword: 'Panadería' },
  { id: 'supermercado', label: 'Supermercado / Abasto', keyword: 'Supermercado' },
  { id: 'restaurante', label: 'Restaurante / Comida', keyword: 'Restaurante' },
  { id: 'taller-mecanico', label: 'Taller mecánico', keyword: 'Taller mecánico' },
  { id: 'repuestos-auto', label: 'Repuestos automotrices', keyword: 'Repuestos' },
  { id: 'barberia', label: 'Barbería / Peluquería', keyword: 'Barbería' },
  { id: 'odontologia', label: 'Odontología', keyword: 'Odontología' },
  { id: 'optica', label: 'Óptica', keyword: 'Óptica' },
  { id: 'veterinaria', label: 'Veterinaria', keyword: 'Veterinaria' },
  { id: 'papeleria', label: 'Papelería / Librería', keyword: 'Papelería' },
  { id: 'bodegon', label: 'Bodegón / Licorería', keyword: 'Licorería' },
];

interface ScanByRubroModalProps {
  open: boolean;
  onClose: () => void;
  sectors: GeoSector[];
  activeSectorId: string;
  isScanning?: boolean;
  onRunScan: (params: {
    sectorId: string;
    categories: string[];
    extraTags: string[];
  }) => Promise<void> | void;
}

export function ScanByRubroModal({
  open,
  onClose,
  sectors,
  activeSectorId,
  isScanning = false,
  onRunScan,
}: ScanByRubroModalProps) {
  const { data: dynamicCategories } = useBusinessCategories();
  const mergedCategories = getMergedBusinessCategories(dynamicCategories);

  const [sectorId, setSectorId] = useState(activeSectorId);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [extraTags, setExtraTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSectorId(activeSectorId || sectors[0]?.id || '');
    setSearchQuery('');
    setErrorMsg(null);
  }, [open, activeSectorId, sectors]);

  const rubroOptions = useMemo(() => {
    const byKey = new Map<string, { key: string; label: string; keyword: string }>();
    for (const preset of COMMON_RUBRO_KEYWORDS) {
      byKey.set(preset.keyword.toLowerCase(), {
        key: preset.id,
        label: preset.label,
        keyword: preset.keyword,
      });
    }
    for (const cat of mergedCategories) {
      const kw = cat.shortLabel || cat.label;
      const lower = kw.toLowerCase();
      if (!byKey.has(lower)) {
        byKey.set(lower, {
          key: cat.value,
          label: cat.label !== cat.shortLabel ? `${cat.shortLabel} · ${cat.label}` : cat.shortLabel,
          keyword: kw,
        });
      }
    }
    return Array.from(byKey.values());
  }, [mergedCategories]);

  const filteredRubros = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rubroOptions;
    return rubroOptions.filter(
      (r) => r.label.toLowerCase().includes(q) || r.keyword.toLowerCase().includes(q),
    );
  }, [rubroOptions, searchQuery]);

  const toggleCategory = (keyword: string) => {
    setSelectedCategories((prev) =>
      prev.includes(keyword) ? prev.filter((item) => item !== keyword) : [...prev, keyword],
    );
  };

  const addTagsFromInput = (raw: string) => {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setExtraTags((prev) => {
      const next = [...prev];
      for (const p of parts) {
        if (!next.some((t) => t.toLowerCase() === p.toLowerCase())) {
          next.push(p);
        }
      }
      return next;
    });
    setTagInput('');
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!sectorId) {
      setErrorMsg('Selecciona un sector para ejecutar el escaneo por rubro.');
      return;
    }
    const pendingTag = tagInput.trim();
    const finalTags = pendingTag
      ? Array.from(
          new Set([
            ...extraTags,
            ...pendingTag
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          ]),
        )
      : extraTags;

    if (selectedCategories.length === 0 && finalTags.length === 0) {
      setErrorMsg('Selecciona al menos una categoría o agrega un tag adicional para escanear.');
      return;
    }

    await onRunScan({
      sectorId,
      categories: selectedCategories,
      extraTags: finalTags,
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Escanear por Rubro"
      subtitle="Selecciona una o varias categorías y tags adicionales. GOSOM buscará locales cuya categoría, nombre o reseñas coincidan dentro del sector."
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4 text-xs">
        {errorMsg && (
          <div className="rounded-xl border border-accent-flash bg-accent-flash/10 px-3 py-2 font-bold text-accent-flash">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="mb-1 block font-bold text-foreground uppercase">
            1. Sector de escaneo
          </label>
          <select
            value={sectorId}
            onChange={(e) => setSectorId(e.target.value)}
            className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs font-extrabold text-foreground"
          >
            {sectors.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.name} ({sec.center_lat.toFixed(4)}, {sec.center_lng.toFixed(4)})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="font-bold text-foreground uppercase">
              2. Categorías / Rubros (Multi-select)
            </label>
            {selectedCategories.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedCategories([])}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-accent-flash hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Limpiar ({selectedCategories.length})
              </button>
            )}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrar rubros (ej. farmacia, salud, taller, ferretería)..."
              className="h-9 w-full rounded-xl border border-border bg-card pr-3 pl-8 text-xs text-foreground"
            />
          </div>

          <div className="max-h-52 overflow-y-auto rounded-2xl border border-border-subtle bg-background-elevated p-3">
            <div className="flex flex-wrap gap-1.5">
              {filteredRubros.map((item) => {
                const active = selectedCategories.includes(item.keyword);
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleCategory(item.keyword)}
                    className={`h-8 cursor-pointer rounded-full border px-3 text-xs font-bold transition-colors ${
                      active
                        ? 'border-border bg-primary text-primary-foreground'
                        : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-border-subtle bg-background-elevated p-3">
          <label className="inline-flex items-center gap-1.5 font-bold text-foreground uppercase">
            <Tag className="h-3.5 w-3.5 text-primary" />
            3. Tags o Palabras Clave Adicionales para el Escaneo
          </label>
          <p className="text-[11px] text-muted-foreground">
            Opcional: añade términos específicos (ej. <em>medicamentos, laboratorio, 24 horas, genéricos</em>) para ampliar el rastreo de GOSOM.
          </p>
          <div className="flex gap-2">
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  addTagsFromInput(tagInput);
                }
              }}
              placeholder="Escribe uno o varios tags separados por coma y presiona Enter..."
              className="h-9 flex-1 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addTagsFromInput(tagInput)}
            >
              <Plus className="h-3.5 w-3.5" />
              Añadir tag
            </Button>
          </div>
          {extraTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {extraTags.map((t) => (
                <Badge key={t} variant="primary" className="gap-1">
                  #{t}
                  <button
                    type="button"
                    onClick={() => setExtraTags((prev) => prev.filter((x) => x !== t))}
                    aria-label={`Quitar tag ${t}`}
                    className="cursor-pointer hover:opacity-80"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
          <span className="font-semibold text-muted-foreground">
            {selectedCategories.length} categorías · {extraTags.length} tags adicionales
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={isScanning}
              onClick={() => {
                void handleSubmit();
              }}
            >
              <Crosshair className="h-3.5 w-3.5" />
              {isScanning ? 'Iniciando escaneo...' : 'Escanear por rubro'}
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
