# Spec 15 — Dimensión Editable de Cuadra (`N × N` m), Edición/Eliminación de Sector y Cuadra, y Confirmación con PIN Maestro

> **Fecha y hora:** `2026-12-03 14:21:00-04:00` (`America/Caracas`, `UTC-4`) · **Versión objetivo:** `0.9.11` · **Estado:** Pendiente de aprobación del usuario

---

## 1. Objetivo

1. Permitir indicar los **metros de lado del área cuadrada** (ej. `200` → cuadrado `200m × 200m`, rango `50m`–`1000m`) al crear o editar una cuadra o bloque en `GeoTreeSelector.tsx` (img1), recalculando dinámicamente su rectángulo en el mapa y sus `bounds` en PostgreSQL.
2. Agregar los botones **Editar** (`Pencil`) y **Eliminar** (`Trash2`) en la barra de resumen de `Ubicación de Búsqueda` (`GeoTreeSelector.tsx`, img2) tanto para el **Sector** seleccionado (cuando está activo *"Todo el sector"*) como para la **Cuadra / Bloque** seleccionada.
3. Proteger la eliminación de cualquier **Sector** o **Cuadra** mediante un modal de confirmación con **PIN Maestro**, validado contra la variable de entorno `VITE_MASTER_PIN` almacenada en `.env` (y `.env.local` / documentada como placeholder en `.env.example` sin exponer secretos en Git).

---

## 2. Reglas de Negocio

- **RN-01 Dimensión Configurable (`N × N` m):**
  - En el formulario `Editar Cuadra o Bloque` / `Nueva Cuadra de Búsqueda` (`GeoTreeSelector.tsx`), el campo **Dimensión de Cuadra** pasa de ser texto fijo a un input numérico editable (`radius_m`, `50`–`1000` m, paso `10` m, default `100`) acompañado de la etiqueta dinámica `Cuadrado {N}m × {N}m`.
  - Función pura `buildSquareBounds(centerLat, centerLng, sideMeters = 100): ZoneBounds` en `src/domain/geo-scanner.ts` que calcula `±(sideMeters / 2)` metros desde el centro (`buildSquare100x100Bounds` delega en `buildSquareBounds(..., 100)`).
  - La vista previa del rectángulo en el mapa del modal (`circle={{ lat, lng, radius }}`), la etiqueta en la barra de resumen (`Cuadro {radius_m}m × {radius_m}m`) y el guardado en `upsertGeoBlock` usan el `sideMeters` indicado.
- **RN-02 Edición y Eliminación de Sector y Cuadra (`img2`):**
  - En la barra de resumen inferior (`Referencias en ...`), a la derecha, se muestran siempre los dos botones de acción rápida (**Editar** `Pencil` y **Eliminar** `Trash2`):
    - Si hay una **Cuadra o Bloque** seleccionado (`activeBlock`): editan o solicitan eliminar esa cuadra.
    - Si está seleccionado **"Todo el sector"** (`!activeBlock && activeSector`): editan el sector (modal `Editar Sector`: `name`, `short_label`, `slug`, `is_active` y `bounds`/`center`) o solicitan eliminar ese sector.
  - Al eliminar un **Sector**, se desvinculan (`sector_id = NULL`) o eliminan en cascada sus dependencias según las FK de PostgreSQL (`geo_blocks` tiene `ON DELETE CASCADE`; `businesses` y `raw_businesses` / `geo_anchors` tienen `ON DELETE SET NULL`), y se selecciona automáticamente el siguiente sector disponible de la zona.
- **RN-03 Confirmación Obligatoria con PIN Maestro (`.env`):**
  - La variable `VITE_MASTER_PIN` se configura en `.env` y `.env.local` (archivos ignorados por Git) y se documenta en `.env.example` como `VITE_MASTER_PIN=CHANGE_ME_MASTER_PIN`.
  - Al pulsar **Eliminar** sobre un Sector o una Cuadra, se abre el modal **Confirmar Eliminación con PIN Maestro**:
    - Muestra el tipo y nombre exacto del elemento a eliminar (ej. `Sector: Pérez Bonalde` o `Cuadra: PS-C01`).
    - Exige ingresar el **PIN Maestro** (`PasswordInput`).
    - Si `VITE_MASTER_PIN` no está configurado en el entorno o el PIN ingresado no coincide, bloquea la eliminación y muestra error explícito en el modal.
    - Si coincide, ejecuta `deleteGeoSector` o `deleteGeoBlock`, invalida las queries correspondientes y notifica con toast.

---

## 3. Contratos de Datos e Interfaces Compartidas

```ts
// src/domain/geo-scanner.ts
export function buildSquareBounds(
  centerLat: number,
  centerLng: number,
  sideMeters?: number,
): ZoneBounds;

// src/domain/schemas.ts
export const geoSectorFormSchema = z.object({
  name: z.string().trim().min(2, 'Nombre requerido').max(80),
  short_label: z.string().trim().min(2, 'Etiqueta corta requerida').max(40),
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
  is_active: z.boolean(),
});

// src/data/repository.ts
upsertGeoSector(
  sector: Omit<GeoSector, 'id'> & { id?: string },
): Promise<GeoSector>;
deleteGeoSector(sectorId: string): Promise<void>;
```

---

## 4. Base de Datos / Variables de Entorno

- **RLS `public.geo_sectors`:** Ya cuenta con política `geo_sectors_admin_all` para rol `authenticated` (`20261201095652_geo_scanner_schema.sql`).
- **Variables de entorno:**
  - `.env` y `.env.local`: `VITE_MASTER_PIN=<PIN_MAESTRO>` (ignorado por `.gitignore`).
  - `.env.example`: `VITE_MASTER_PIN=CHANGE_ME_MASTER_PIN`.

---

## 5. Componentes UI Afectados

- `src/domain/geo-scanner.ts`: `buildSquareBounds`.
- `src/domain/schemas.ts`: `geoSectorFormSchema`.
- `src/data/repository.ts`, `src/data/demo-repository.ts`, `src/data/supabase-repository.ts`, `src/data/queries.ts`: `upsertGeoSector`, `deleteGeoSector`, `useUpsertGeoSectorMutation`, `useDeleteGeoSectorMutation`.
- `src/features/admin/GeoTreeSelector.tsx`:
  - Campo numérico editable `Dimensión de Cuadra (metros)` con etiqueta `{N}m × {N}m` y rectángulo proporcional en el mapa.
  - Botones **Editar** y **Eliminar** en la barra derecha de `Referencias en ...` (img2) para Sector o Cuadra.
  - Modal `Editar Sector` y modal `Confirmar Eliminación con PIN Maestro`.

---

## 6. Criterios de Aceptación (Vitest + QA)

1. `buildSquareBounds(10.5119, -66.9445, 200)` genera un rectángulo de ~200m × 200m (el doble de ancho/alto que `100m`).
2. Al guardar una cuadra con `radius_m = 200`, se persisten `radius_m: 200` y `bounds` de `200m × 200m`.
3. En `GeoTreeSelector`, los botones **Editar** y **Eliminar** aparecen en la barra de resumen tanto para Sector como para Cuadra.
4. Al intentar eliminar un Sector o Cuadra con PIN incorrecto, **no** se ejecuta el borrado y se muestra error; con el `VITE_MASTER_PIN` correcto, se ejecuta `deleteGeoSector` o `deleteGeoBlock`.
5. Compuerta QA: `npx oxlint src functions`, `tsc --noEmit`, `vitest run` y `npm run build` en verde.
