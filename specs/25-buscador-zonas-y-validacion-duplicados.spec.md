# Spec 25 — Buscador de Zonas Comerciales y Validación de Nombre Duplicado

- **Fecha y hora:** 2026-12-17 20:05:37-04:00 (`America/Caracas`, UTC-4)
- **Módulo afectado:** `/admin` → **Maestro de Zonas Comerciales** (`ZonesMasterPanel.tsx`), dominio (`geo-scanner.ts` / `constants.ts`), repositorios (`supabase-repository.ts`, `demo-repository.ts`).
- **Estado:** Aprobado por el usuario (`continuar`). Incluye selector de área de cuadras (`100×100m`, `150×150m`, `200×200m`, `250×250m`, `300×300m`, `500×500m`) en **Dividir en cuadras** (`GeoTreeSelector.tsx` + `generateSectorGridBlocks`).

---

## a) Reglas de Negocio

1. **Buscador Multifactor de Zonas Creadas (`ZonesMasterPanel`):**
   - Se incorpora un campo de búsqueda en la barra superior de **Maestro de Zonas Comerciales**, ubicado a la izquierda del `<select>` de Estado y el botón `+ Nueva Zona`.
   - El buscador filtra en vivo las tarjetas de zonas (en conjunto con el filtro de Estado seleccionado).
   - La búsqueda es insensible a mayúsculas/minúsculas y tildes (`NFD`), y evalúa coincidencias sobre:
     - Identidad de zona: `name` (ej. `enValencia`), `short_name` (ej. `Valencia`), `slug`, `domain` (ej. `envalencia.esmasbarato.com`), `alt_domains`.
     - Descripción y palabras clave: `seo_description`, `seo_keywords`.
     - Ubicación y características: `city`, `state`, `badge_count_label`, `status` (etiquetas `"activa"`, `"en espera"`, `"inactiva"`), y nombres/etiquetas de sectores hijos (`sectors[].label`, `sectors[].shortLabel`, `sectors[].value`).
   - Debe incluir botón rápido para limpiar la búsqueda (`X`) y mostrar un estado vacío claro cuando no haya zonas que coincidan con el filtro aplicado.

2. **Validación de Nombre de Zona No Duplicado al Crear / Guardar:**
   - Antes de guardar una zona (especialmente al crear una nueva mediante `+ Nueva Zona`), el sistema valida contra todas las zonas registradas que no exista otra zona con el mismo nombre o identificador equivalente:
     - Se comparan de forma normalizada (sin tildes, minúsculas, espacios colapsados): `short_name`, `name` (con o sin prefijo `en`), y `slug`.
     - Si se está editando una zona existente, se excluye de la comparación la propia zona (`z.id !== candidate.id`).
   - Si existe coincidencia:
     - En la UI (`ZonesMasterPanel`): se muestra un mensaje de error claro debajo del campo **Nombre de la Zona** indicando con qué zona existente entra en conflicto (ej. `Ya existe la zona "enValencia" (Valencia, Carabobo). Usa otro nombre.`), y se deshabilita/bloquea el guardado hasta corregirlo.
     - En la capa de repositorio (`upsertZone` en `SupabaseRepository` y `DemoLocalRepository`): se valida también de forma defensiva para evitar duplicados incluso por llamadas directas.

---

## b) Contratos de Datos / Funciones Puras de Dominio

En `src/domain/geo-scanner.ts`:

```ts
export function filterZonesByQuery(zones: ZoneConfig[], query: string): ZoneConfig[];

export function findDuplicateZone(
  candidate: Pick<ZoneConfig, 'id' | 'name' | 'short_name' | 'slug'>,
  existingZones: ZoneConfig[],
): ZoneConfig | null;
```

- `filterZonesByQuery`: retorna `zones` intacto si `query.trim() === ''`; en caso contrario soporta múltiples términos separados por espacio (todos deben coincidir en alguno de los campos indexados de la zona).
- `findDuplicateZone`: retorna la primera `ZoneConfig` existente cuyo `short_name`, `name` o `slug` normalizado coincida con `candidate` (excluyendo `z.id === candidate.id`), o `null` si es válido.

---

## c) Contratos de Repositorio y Persistencia

- `SupabaseRepository.upsertZone(zone)` y `DemoLocalRepository.upsertZone(zone)`:
  - Consultan/verifican la lista de zonas existentes y lanzan un `Error` legible en español si `findDuplicateZone(zone, existingZones)` encuentra un conflicto antes de ejecutar el `upsert`.

---

## d) Componentes / Interfaz de Usuario y Estado

- **`src/features/admin/ZonesMasterPanel.tsx`:**
  - Nuevo estado `zoneListSearch: string` (default `''`).
  - Input de búsqueda con icono `Search` y botón limpiar `X` en la barra de controles del encabezado (junto al `<select>` de Estado y `+ Nueva Zona`).
  - `visibleZones` calculado mediante `useMemo` combinando `selectedStateFilter` + `filterZonesByQuery(..., zoneListSearch)`.
  - Estado `duplicateZoneError` derivado de `findDuplicateZone(editingZone, zones)` y `saveError: string | null` para errores al guardar.
  - Al pulsar `+ Nueva Zona`, además de inicializar la zona en estado `pending`, se hace scroll suave hacia el configurador (`scrollToConfigurator()`).

---

## Criterios de Verificación (QA)

1. Pruebas unitarias en `src/domain/__tests__/geo-scanner.test.ts` para `filterZonesByQuery` (por nombre, dominio, descripción `seo_description`, ciudad/estado, sector y estado `"en espera"`) y `findDuplicateZone` (detección de duplicado exacto, con tildes/mayúsculas, por `en<Nombre>`/`slug`, y exclusión del mismo `id` al editar).
2. Verificación completa: `oxlint`, `tsc --noEmit`, `vitest run` y `npm run build` en verde.
