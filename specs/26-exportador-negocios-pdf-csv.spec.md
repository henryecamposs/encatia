# Spec 26 — Exportador de Listas de Negocios por Zona, Sector y Cuadra (PDF y CSV)

- **Fecha y hora:** 2026-12-17 20:20:06-04:00 (`America/Caracas`, UTC-4)
- **Módulos afectados:** `src/domain/business-export.ts` (nuevo), `src/components/ui/DataTable.tsx`, `src/features/admin/AdminPage.tsx` (pestaña *Comercios*), `src/features/admin/GeoScannerPanel.tsx` (pestaña *Búsqueda & Prospectos*).
- **Dependencias:** `jspdf` + `jspdf-autotable` (cargadas mediante `import()` dinámico para no afectar el bundle público).
- **Estado:** Aprobado por el usuario.

---

## a) Reglas de Negocio

1. **Alcance de la Exportación (Lista Filtrada Exacta):**
   - El exportador opera directamente sobre la **lista filtrada actual** que ve el administrador en pantalla (respetando los filtros de **Zona**, **Sector**, **Cuadra/Bloque**, **Estado**, **Nivel/Tags** y la búsqueda textual del `DataTable`).
   - Los botones de exportación (**Exportar CSV** y **Exportar PDF**) se ubican **al final de la lista filtrada** (pie del `DataTable`), deshabilitados cuando la lista filtrada tiene `0` registros.

2. **Soporte en las Dos Listas de Negocios del Admin:**
   - **Comercios Publicados (`/admin` → *Comercios*, `AdminPage.tsx`):**
     - Se añaden selectores en cascada de **Zona**, **Sector** y **Cuadra** junto al filtro de estado (`Todos`, `Activos`, `Pendientes`, `Pausados`) para poder segmentar y exportar los comercios publicados de una zona, sector o cuadra específica.
   - **Prospectos & Escáner (`/admin` → *Búsqueda & Prospectos*, `GeoScannerPanel.tsx`):**
     - Aprovecha los selectores territoriales ya existentes (**Estado → Zona → Sector → Cuadra**) más los filtros de nivel (`A/B/C`), estado (`Listos`, `Por revisar`, `Publicados`, `Descartados`), `Cashea`, `Delivery`, `2x1`, `Sin reclamar` y buscador de tabla.

3. **Formato CSV (Excel / Google Sheets compatible):**
   - Codificación UTF-8 con BOM (`\uFEFF`) y escape RFC-4180 de comillas/comas/saltos de línea.
   - Columnas exportadas:
     - `Nombre`, `Categoría`, `Zona`, `Sector`, `Cuadra`, `Referencia / Dirección`, `Teléfono / WhatsApp`, `Instagram`, `Estado`, `Calificación`, `Reseñas`, `Delivery`, `Métodos de Pago / Señales`, `Google Maps URL`.
   - Nombre de archivo descriptivo con marca de fecha `America/Caracas` (`YYYYMMDD_HHmm`):
     ej. `esmasbarato_comercios_catia_perez-bonalde_20261217_2020.csv`.

4. **Formato PDF (Generación Client-Side con `jsPDF` + `jspdf-autotable`):**
   - Orientación apaisada (`landscape`, tamaño `letter` o `a4`) para legibilidad tabular.
   - Encabezado profesional con:
     - Título del reporte (`esmasbarato.com — Listado de Comercios` / `Listado de Prospectos`),
     - Subtítulo con el alcance territorial filtrado (`Zona`, `Sector`, `Cuadra`) y total de registros,
     - Fecha y hora de generación en `America/Caracas` (`UTC-4`).
   - Tabla estilizada (`autoTable`) con columnas limpias (sin códigos internos de sistema en referencias visibles gracias a `stripSystemGeoCodes`), ajuste de texto (`cellWidth: 'wrap'`) y paginación automática (`Página X de Y` al pie).

---

## b) Contratos de Datos / Interfaces Compartidas

En `src/domain/business-export.ts`:

```ts
export interface BusinessExportScope {
  sourceLabel: 'Comercios' | 'Prospectos';
  zoneLabel?: string;
  sectorLabel?: string;
  blockLabel?: string;
  generatedAtLabel: string;
}

export interface ExportableBusinessRow {
  name: string;
  category: string;
  zone: string;
  sector: string;
  block: string;
  landmarkReference: string;
  phone: string;
  instagram: string;
  status: string;
  rating: string;
  reviewsCount: string;
  delivery: string;
  paymentsOrSignals: string;
  mapsUrl: string;
}

export function buildBusinessesCsv(rows: ExportableBusinessRow[]): string;

export function buildExportFileName(
  prefix: string,
  scope: Pick<BusinessExportScope, 'zoneLabel' | 'sectorLabel' | 'blockLabel'>,
  ext: 'csv' | 'pdf',
): string;

export async function exportBusinessesPdf(
  rows: ExportableBusinessRow[],
  scope: BusinessExportScope,
): Promise<void>;
```

En `src/components/ui/DataTable.tsx`:

```ts
interface DataTableProps<T> {
  // ...existentes
  renderFooterActions?: (filteredRows: T[]) => ReactNode;
}
```

---

## c) Componentes / UI y Estado

- `DataTable.tsx`: pasa `table.getFilteredRowModel().rows.map((r) => r.original)` a `renderFooterActions` y lo renderiza en el pie del `DataTable` junto a la paginación.
- `AdminPage.tsx`: estados `bizZoneFilter`, `bizSectorFilter`, `bizBlockFilter` en cascada dentro de `tab === 'businesses'` + `renderFooterActions` con botones **Exportar CSV** y **Exportar PDF** (con indicador `Generando PDF...` mientras carga el chunk dinámico de `jsPDF`).
- `GeoScannerPanel.tsx`: `renderFooterActions` en el `DataTable` de prospectos mapeando cada `RawBusiness` filtrado a `ExportableBusinessRow`.

---

## Criterios de Verificación (QA)

1. Pruebas unitarias en `src/domain/__tests__/business-export.test.ts` verificando `buildBusinessesCsv` (escape RFC-4180, BOM-ready, columnas completas), `buildExportFileName` (slugificación limpia por zona/sector/cuadra) y mapeo desde `Business` y `RawBusiness`.
2. Compuerta completa: `oxlint src functions`, `tsc --noEmit`, `vitest run` y `npm run build` en verde (verificando que `jspdf` quede en chunk dinámico separado).
