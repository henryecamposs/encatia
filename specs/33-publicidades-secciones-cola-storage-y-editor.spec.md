# Spec 33: Secciones de Publicidad (Extra 2 Columnas, Banner Hero, Verificados), Cola Ordenada en Storage con Temporizador y Rediseño del Editor

- **Fecha y hora:** 2026-12-27 19:54:12-04:00 (`America/Caracas`, UTC-4)
- **Estado:** Borrador pendiente de aprobación del usuario
- **Predecesor:** [`30-publicidades-carrusel-y-admin-ads.spec.md`](30-publicidades-carrusel-y-admin-ads.spec.md)

---

## 1. Objetivo y Alcance
Evolucionar el motor de publicidades de `enCatia` / `esmasbarato.com` para:
1. Incorporar una nueva **Sección de Publicidad Extra (2 columnas)** en `HomePage` justo entre el banner **"Para comercios / ¿Tienes un negocio en [Zona]?"** y la sección **"Otros comercios en [Zona]"**.
2. Agregar banderas de ubicación explícitas en cada campaña publicitaria:
   - **`show_in_extra_2col`** (*Publicidad extra 2 columnas*).
   - **`show_in_hero_banner`** (*Sección Banner Hero*).
   - **`show_in_verified`** (*Sección Verificados*).
   - Mantener compatibilidad con `placement` (`hero | inline | both`) y `col_span` (`1 | 2 | 4`) derivados automáticamente de los destinos activos.
3. Implementar una **Cola de Reproducción Ordenada por Sección en `localStorage`** con **contador/temporizador por anuncio** basado en `display_duration_sec` y **reordenamiento automático** cuando ingresen nuevas campañas con prioridad superior (menor `priority_weight`).
4. Crear un **Renderizador Adaptativo (`AdaptiveAdCard`)** que detecte en qué sección se renderiza cada anuncio al cargar la página y adapte automáticamente su estructura visual, imagen (`mobile_banner_url` / `web_banner_url`), metadatos del comercio y barra de progreso/temporizador.
5. **Rediseñar el Editor de Campañas (`AdsManagerPanel.tsx`)** eliminando los `<select>` comprimidos/truncados (`Ubicación` y `Columnas`), organizando los campos en secciones claras, tarjetas toggle por destino, selector visual de columnas y vista previa adaptativa.
6. Corregir los bugs preexistentes detectados en el módulo de ads (`AdsManagerPanel.tsx` drag-and-drop con `input` en lugar de `patch`, `HomePage.tsx` import faltante de `getRepository` y propiedades inexistentes `target_url` / `image_url`, e inconsistencia `ASC` vs `DESC` en `priority_weight`).

---

## 2. Reglas de Negocio

### 2.1 Convención Única de Prioridad (ASC)
- **Menor número = mayor prioridad** (`10` se muestra antes que `20`, `20` antes que `30`, etc.).
- Desempate determinístico: `created_at` descendente y luego `id` ascendente.
- Se unifica en **todo** el repositorio, `seed-ads.ts`, `AdsManagerPanel.tsx`, `HomePage.tsx`, `BusinessDetailPage.tsx` y `AdHeroCarousel.tsx`.

### 2.2 Destinos de Publicidad (Nuevas Propiedades)
| Propiedad | Tipo | Default | Dónde se muestra |
| :--- | :--- | :--- | :--- |
| `show_in_hero_banner` | `boolean` | `false` (`true` si `placement` es `'hero'` o `'both'` en migración) | Sección Banner Hero (`HomeDesktopHero` / `AdHeroCarousel` según aprobación). |
| `show_in_verified` | `boolean` | `false` | Sección **Comercios en [Zona]** (`#comercios-verificados`), adaptada al formato tarjeta de comercio (`BusinessCard`). |
| `show_in_extra_2col` | `boolean` | `false` | Nueva sección **Publicidad Extra (2 columnas)** entre el banner *Para comercios* y *Otros comercios en [Zona]*. |
| `placement` | `'hero' \| 'inline' \| 'both'` | Derivado | Sincronizado automáticamente al guardar para compatibilidad con vistas legacy (`ExploreVenezuelaPage`, relleno de ofertas y lista comunitaria). |
| `col_span` | `1 \| 2 \| 4` | `4` (o `2` si `show_in_extra_2col`) | Formato de grilla para inserciones inline y relleno de huecos. |

> **Regla de derivación automática de `placement` al guardar:**
> - `hasHero = show_in_hero_banner`
> - `hasInline = show_in_inline_feed || show_in_extra_2col || show_in_verified`
> - Si `hasHero && hasInline` → `'both'`; si solo `hasHero` → `'hero'`; en caso contrario → `'inline'`.
> *(Se recomienda además conservar/exponer un toggle explícito **"Entre Otros Comercios / Relleno Ofertas"** usando `placement` `'inline' | 'both'` para no perder control granular.)*

### 2.3 Cola Ordenada por Sección en `localStorage` + Reordenamiento por Prioridad
- **Clave de almacenamiento:** `encatia_ad_rotation_queue_v1:<zoneKey>` (donde `zoneKey` es `zoneId ?? 'all'`).
- **Secciones independientes:**
  1. `'hero_banner'` (anuncios activos con `show_in_hero_banner === true`)
  2. `'extra_2col'` (anuncios activos con `show_in_extra_2col === true`)
  3. `'verified'` (anuncios activos con `show_in_verified === true`)
  4. `'offers_fill'` (anuncios activos para relleno en `Ofertas cerca de ti`)
  5. `'inline_community'` (anuncios activos para `Otros comercios` / `ExploreVenezuela`)
- **Algoritmo de reconciliación al cargar la página / iniciar sesión:**
  1. Filtrar campañas elegibles de la sección: `is_active === true`, zona coincidente (`zone_id === zoneId || zone_id === 'all'`), dentro de vigencia (`starts_at <= now <= expires_at`) y bandera de sección activa.
  2. Ordenar la lista entrante por `priority_weight ASC` (desempate por `created_at DESC`, `id ASC`).
  3. Leer el estado persistido en `localStorage` para esa sección:
     ```ts
     interface StoredAdSectionQueue {
       orderedIds: string[];             // Orden de reproducción persistido
       priorities: Record<string, number>; // Último priority_weight visto por id
       cursor: number;                   // Índice actual de arranque
       updatedAt: string;                // ISO timestamp America/Caracas
     }
     ```
  4. **Detección de nuevas publicidades con prioridad superior o cambios de prioridad:**
     - Comparar cada anuncio elegible contra `stored.orderedIds` y `stored.priorities`.
     - Si existe **al menos un anuncio nuevo** cuyo `priority_weight` sea **menor (prioridad superior)** al `priority_weight` del anuncio actualmente en `stored.cursor` (o menor al máximo almacenado en el prefijo pendiente), **OR** si algún anuncio existente cambió su `priority_weight`:
       - **Reordenar completamente `orderedIds`** por `priority_weight ASC` y reiniciar `cursor = 0` para que las campañas de mayor prioridad salgan primero de inmediato.
     - En caso contrario (mismos anuncios o nuevos con prioridad inferior/igual):
       - Eliminar IDs que ya no sean elegibles (pausados/vencidos/quitados de la sección).
       - Conservar el orden existente y anexar nuevos de menor prioridad al final (o en su posición ordenada).
       - Mantener `cursor` válido (`cursor % orderedIds.length`), arrancando exactamente desde donde quedó guardado al iniciar sesión.
  5. **Avance por temporizador (`display_duration_sec`):**
     - Cada anuncio visible mantiene un contador en segundos (`Math.min(60, Math.max(2, ad.display_duration_sec || 6))`).
     - Pausa automática en `hover` (`onMouseEnter` / `onMouseLeave`) y cuando la pestaña no está visible (`document.visibilityState === 'hidden'`).
     - Al llegar a `0`, avanza al siguiente elemento de `orderedIds` (circular), actualiza `cursor` en `localStorage` y muestra el nuevo contador/barra de progreso.
     - En secciones con múltiples slots simultáneos (ej. **Publicidad Extra 2 columnas**, mostrando 2 anuncios lado a lado en escritorio):
       - Si hay ≥ 2 anuncios, Slot A muestra `orderedIds[cursor]` y Slot B muestra `orderedIds[(cursor + 1) % len]`.
       - Cuando el anuncio con menor tiempo o el ciclo principal expira (contador visible por tarjeta), rota al siguiente par / avanza `cursor` (cada slot o por turno, configurable; por defecto cada tarjeta respeta **su propio** `display_duration_sec` evitando duplicar el mismo `ad.id` simultáneamente).
     - Si solo hay 1 anuncio activo en una sección de 2 columnas, se expande elegantemente a ancho completo (o queda en 1 slot limpio sin repetir).
     - Si hay 0 anuncios activos para `extra_2col`, la sección no se renderiza (evita espacios vacíos).
- **Resiliencia:** Cualquier fallo de `localStorage` (modo privado / cuota) degrada a cola en memoria sin romper el render.

### 2.4 Registro de Impresiones y Clics
- Registrar impresión (`recordPublicidadEvent(ad.id, 'impression')`) una sola vez por `(sección, ad.id)` en la sesión de la vista para evitar inflación.
- Registrar clic (`recordPublicidadEvent(ad.id, 'click')`) en todo CTA/enlace de cualquier formato adaptativo.

---

## 3. Contratos de Datos / Interfaces Compartidas

### 3.1 `src/domain/types.ts`
```ts
export type PublicidadSectionKey =
  | 'hero_banner'
  | 'extra_2col'
  | 'verified'
  | 'offers_fill'
  | 'inline_community';

export interface PublicidadAd {
  // ... campos existentes sin cambios ...
  placement: PublicidadPlacement;
  col_span: PublicidadColSpan;
  show_in_hero_banner: boolean;
  show_in_extra_2col: boolean;
  show_in_verified: boolean;
  // ... resto de campos existentes ...
}

export interface CreatePublicidadInput {
  // ... campos existentes ...
  show_in_hero_banner?: boolean;
  show_in_extra_2col?: boolean;
  show_in_verified?: boolean;
}
```

### 3.2 Migración SQL (`supabase/migrations/YYYYMMDDHHMMSS_publicidades_section_flags.sql`)
- Añadir columnas booleanas `NOT NULL DEFAULT false` a `public.publicidades`:
  - `show_in_hero_banner boolean NOT NULL DEFAULT false`
  - `show_in_extra_2col boolean NOT NULL DEFAULT false`
  - `show_in_verified boolean NOT NULL DEFAULT false`
- Backfill seguro:
  - `show_in_hero_banner = (placement IN ('hero', 'both'))`
  - `show_in_extra_2col = (col_span = 2 AND placement IN ('inline', 'both'))`
  - `show_in_verified = false` (opt-in explícito desde el editor, o se activan 2–3 semillas para demo).
- Crear índice `idx_publicidades_priority_asc` en `(is_active, zone_id, priority_weight ASC, created_at DESC)`.
- Ejecutar `NOTIFY pgrst, 'reload schema';` dentro de `BEGIN...COMMIT`.
- **Compatibilidad hacia atrás:** En `supabase-repository.ts`, normalizar filas antiguas donde esas columnas sean `undefined` usando los defaults derivados de `placement`/`col_span`. Si Supabase responde error de columna inexistente (`42703` / `PGRST204`), guardar/leer en el respaldo local con aviso controlado sin romper la UI.

### 3.3 Motor de Cola y Temporizador (`src/domain/ad-rotation-storage.ts` + `src/hooks/useAdRotationQueue.ts`)
- **`ad-rotation-storage.ts`** (funciones puras testeables):
  - `sortAdsByPriorityAsc(ads: PublicidadAd[]): PublicidadAd[]`
  - `filterEligibleAdsForSection(ads: PublicidadAd[], section: PublicidadSectionKey, zoneId?: string, nowMs?: number): PublicidadAd[]`
  - `reconcileStoredQueue(stored: StoredAdSectionQueue | null, eligibleAds: PublicidadAd[], nowIso: string): { queue: StoredAdSectionQueue; orderedAds: PublicidadAd[]; didReorderForPriority: boolean }`
  - `loadSectionQueue(zoneId: string | undefined, section: PublicidadSectionKey): StoredAdSectionQueue | null`
  - `saveSectionQueue(zoneId: string | undefined, section: PublicidadSectionKey, queue: StoredAdSectionQueue): void`
  - `advanceSectionCursor(zoneId: string | undefined, section: PublicidadSectionKey, step?: number): number`
- **`useAdRotationQueue(ads, section, zoneId, visibleCount)`**:
  - Devuelve `{ visibleAds, allOrderedAds, activeCursor, remainingSec, totalDurationSec, progressPct, isPaused, setPaused, next, prev }`.
  - Actualiza el contador cada `1000ms` (o barra CSS fluida + texto `Xs` cada segundo).
  - Al llegar a `0`, avanza según el orden en `localStorage` y persiste el nuevo `cursor`.

---

## 4. Componentes / Interfaces de Usuario y Estado

### 4.1 `AdaptiveAdCard.tsx` (nuevo componente en `src/features/directory/`)
Componente único que recibe:
- `ad: PublicidadAd`
- `variant: 'hero_banner' | 'extra_2col' | 'verified_card' | 'offer_fill_card' | 'inline_community'`
- `businesses: Business[]`
- `zoneShortName?: string`
- `activeOffersCount?: number`
- `distanceLabel?: string`
- `remainingSec?: number`
- `totalDurationSec?: number`
- `isPaused?: boolean`
- `colSpan?: PublicidadColSpan`

Adapta automáticamente:
- **Banner Hero (`hero_banner`):** Arte full-bleed responsive (`mobile_banner_url` en móvil, `web_banner_url` en desktop), nombre del comercio, badge, título, CTA, contador `Xs` y barra de progreso superior/inferior.
- **Extra 2 Columnas (`extra_2col`):** Tarjeta horizontal panorámica (`grid-cols-1 md:grid-cols-2`) con imagen a la izquierda/fondo, insignia `VIP` / `Verificado` si aplica, nombre del comercio, título, subtítulo, punto de referencia/zona/sector/distancia, CTA y contador `Xs` + barra de progreso sutil.
- **Verificados (`verified_card`):** Misma altura y estructura visual que `BusinessCard` (portada `h-36`, badge `Publicidad`, `VIP`/`Verificado`, nombre del comercio, título de la promo, ubicación/distancia y CTA + botón WhatsApp si existe teléfono válido), más indicador discreto de tiempo restante `Xs`.
- **Relleno de Ofertas (`offer_fill_card`):** Misma altura que `OfferCard` en la grilla de 4 columnas, con rotación automática por `display_duration_sec` y contador `Xs`.
- **Inline Comunitario (`inline_community`):** Delega/adapta la vista `1 | 2 | 4` columnas con barra de progreso y contador `Xs`.

### 4.2 Nueva Sección en `HomePage.tsx`
- Ubicación exacta (según captura): **inmediatamente debajo** del banner `"¿Tienes un negocio en [Zona]?"` y **antes** de `"Otros comercios en [Zona]"`.
- Grid `grid-cols-1 gap-3.5 md:grid-cols-2`.
- Consume `useAdRotationQueue(allPublicidades, 'extra_2col', zoneFilterId, 2)`.
- Cada una de las 2 tarjetas muestra su anuncio en orden de `localStorage`, su tiempo restante `Xs`, barra de progreso y controles de navegación si hay > 2 anuncios.

### 4.3 Rediseño del Editor en `AdsManagerPanel.tsx`
Reorganización limpia dentro de `Sheet` (`maxWidthClass="max-w-3xl"`):
1. **Sección A — Comercio y Contenido:**
   - Buscador + selector de comercio origen en fila limpia + inputs `Nombre visible` y `Slug` en 2 columnas.
   - `Título del anuncio`, `Subtítulo / Gancho`, `Botón CTA`, `Etiqueta / Badge`.
2. **Sección B — ¿Dónde se muestra? (Destinos con tarjetas seleccionables):**
   - Grid `sm:grid-cols-2` de tarjetas interactivas (con icono, título y micro-descripción, **sin** dropdown truncado):
     - `Banner Hero` → `show_in_hero_banner`
     - `Publicidad Extra (2 columnas)` → `show_in_extra_2col`
     - `Sección Verificados` → `show_in_verified`
     - `Feed Inline y Relleno de Ofertas` → control booleano derivado de `placement`
   - **Formato / Columnas (selector visual de botones segmentados):** `1 columna` | `2 columnas` | `4 columnas` (ancho completo).
   - **Zona:** `<select>` de ancho cómodo (`Todas las zonas` o zona específica).
3. **Sección C — Orden, Tiempo y Pauta:**
   - Grid equilibrado `grid-cols-2 sm:grid-cols-3` con etiquetas completas:
     - `Prioridad (Posición)` — helper *"Menor número = sale primero (10, 20, 30…)"*
     - `Tiempo visible (seg)` (`2–60`)
     - `Días de pauta` (`1–365`)
     - `Costo (USD)`
     - `Estado de cobro`
     - `Rubro objetivo`
4. **Sección D — Banners Móvil y Web + Vista Previa Adaptativa:**
   - Subida y URL de `Banner para Móvil` y `Banner para Web` con vista previa limpia.
   - Bloque compacto **Vista previa** mostrando cómo lucirá el anuncio en el primer destino marcado.
5. **Listados de Campañas (`AdsManagerPanel`):**
   - Mostrar badges de destinos activos (`Hero`, `Extra 2 col`, `Verificados`, `Inline`).
   - Corregir `handleDropReorder` (`patch: { priority_weight: nextWeight }`).

---

## 5. Criterios de Aceptación / Pruebas
1. Al marcar `show_in_extra_2col` en una o más campañas, aparecen entre el banner *Para comercios* y *Otros comercios en [Zona]* en una grilla de 2 columnas, respetando `priority_weight ASC`.
2. Al marcar `show_in_hero_banner`, aparecen en la sección Banner Hero con su formato adaptado y su temporizador `display_duration_sec`.
3. Al marcar `show_in_verified`, aparecen en **Comercios en [Zona]** adaptadas al formato de `BusinessCard` con su temporizador.
4. La cola ordenada por sección se persiste en `localStorage`; al recargar continúa en el orden almacenado. Al crear o activar una campaña nueva con `priority_weight` menor (prioridad superior), la cola en `localStorage` se reordena automáticamente y esa campaña sale primero.
5. Cada publicidad muestra y respeta su contador en segundos (`display_duration_sec`), pausándose al pasar el mouse o cambiar de pestaña.
6. El editor rediseñado no trunca etiquetas ni selects (`Ubicación` / `Columnas`), muestra tarjetas toggle claras y guarda/actualiza correctamente tanto en Supabase como en modo local/demo.
7. `npx oxlint` y `npx tsc --noEmit` en verde (sin errores en los archivos tocados), más tests unitarios Vitest para `ad-rotation-storage.ts` cubriendo: orden ASC, persistencia de cursor, inserción de nueva campaña de mayor prioridad (reordenamiento) y cambio de prioridad existente.
