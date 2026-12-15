# Spec 23 — Imagen de Ofertas en Vitrina + Publicación Masiva en 1 Clic de Prospectos Listos por Cuadra o Sector

> **Fecha y hora:** `2026-12-14 20:56:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Proyecto:** `enCatia` / Hub Nacional `esmasbarato.com`  
> **Estado:** Aprobado, implementado, verificado en QA y desplegado (`2026-12-14 21:01 -04:00`)

---

## 1. Reglas de Negocio

### 1.1 Imagen de la Oferta en Tarjetas de Vitrina (`BusinessDetailPage.tsx`)
1. En la sección **OFERTAS ACTIVAS HOY** de la ficha pública (`/comercio/:slug`), cada tarjeta de oferta mostrará la **imagen real de la oferta** (`offer.image_url`) cuando exista (o la portada del comercio como respaldo visual si `offer.image_url` está vacía).
2. La imagen se renderiza en un contenedor cuadrado/horizontal limpio (`h-24 w-24 sm:h-28 sm:w-28 rounded-xl object-cover shrink-0 border border-border-subtle`) a la izquierda del contenido de la oferta, con clic para ampliar en `ImageViewerModal`.
3. En el directorio principal (`OfferCard.tsx`), la tarjeta ya renderiza `offer.image_url` en su cabecera (`h-36`).

### 1.2 Botón "Publicar todos (N)" por Cuadra o Sector (`GeoScannerPanel.tsx`)
1. En `/admin` → **Búsqueda & Prospectos**, encima/junto a la barra de filtros de la tabla de prospectos, se añade el botón de acción masiva:
   - **`Publicar todos los listos (N)`** (indicando si aplica a la **cuadra seleccionada** o al **sector completo** según la selección activa en `GeoTreeSelector`).
   - Solo cuenta e incluye prospectos cuyo estado actual sea **`ENRICHED` (`Listo`)** dentro del alcance filtrado actual (`prospects`), excluyendo `MIGRATED`, `RAW` y `DISCARDED`.
2. **Comportamiento al hacer clic (1 clic con confirmación rápida):**
   - Muestra un diálogo o confirmación breve indicando cuántos locales `Listo` se van a publicar en esa cuadra/sector (ej. *"Se publicarán 10 locales listos de Redoma de La Silsa en el directorio"*).
   - Procesa secuencialmente cada prospecto `ENRICHED` (`migrateRawBusiness(raw.id, { allowWithoutPhone: true })`):
     - **Si tiene WhatsApp válido:** se publica con su teléfono y encola bienvenida si aplica.
     - **Si NO tiene WhatsApp (`Sin móvil`):** se publica igualmente en el directorio como **ficha comunitaria no verificada** (`is_verified: false`, `plan: 'free'`, `whatsapp_phone: ''`) para que aparezca en el directorio y pueda ser reclamada con *"Verificar comercio"*.
   - Muestra progreso en vivo (`Publicando 4/10...`), invalida las queries de `raw-businesses` y `businesses`, y notifica el resumen final (`X publicados, Y errores`).

---

## 2. Contratos de Datos e Interfaces (`src/domain/types.ts`, `src/data/supabase-repository.ts`, `src/data/demo-repository.ts`)

1. **`MigrateRawBusinessOverrides` (`src/domain/types.ts`):**
   - Agregar `allowWithoutPhone?: boolean`.
2. **`migrateRawBusiness(rawId, overrides)` (`supabase-repository.ts` y `demo-repository.ts`):**
   - Si `overrides?.allowWithoutPhone === true`, permitir `whatsapp_phone` vacío al crear la ficha comunitaria (`whatsapp_verified: Boolean(bizInput.whatsapp_phone && bizInput.whatsapp_phone.length >= 12)`).
   - Mantener la validación estricta de WhatsApp venezolano cuando `allowWithoutPhone` es `false` o `undefined` (migración manual unitaria desde el modal).

---

## 3. Componentes UI Afectados
- [`src/features/directory/BusinessDetailPage.tsx`](src/features/directory/BusinessDetailPage.tsx): Mostrar imagen de la oferta (`offer.image_url`) en cada card de **OFERTAS ACTIVAS HOY** con zoom al hacer clic.
- [`src/features/admin/GeoScannerPanel.tsx`](src/features/admin/GeoScannerPanel.tsx): Agregar botón **`Publicar todos los listos (N)`** por cuadra/sector con indicador de progreso y confirmación.
- [`src/domain/types.ts`](src/domain/types.ts), [`src/data/supabase-repository.ts`](src/data/supabase-repository.ts), [`src/data/demo-repository.ts`](src/data/demo-repository.ts): Soporte `allowWithoutPhone` en `migrateRawBusiness`.

---

## 4. Criterios de Aceptación Verificables
1. En `/comercio/:slug`, las cards de **OFERTAS ACTIVAS HOY** muestran la miniatura de `offer.image_url` (y abren el visor al tocarla).
2. En `/admin` → **Búsqueda & Prospectos**, al tener prospectos en estado `Listo` (`ENRICHED`) en una cuadra o sector, el botón **`Publicar todos los listos (N)`** los publica todos en el directorio en 1 clic (incluidos los que no tienen teléfono, como fichas comunitarias reclamables) y actualiza su estado a `Publicado` (`MIGRATED`).
3. Compuerta QA en verde: `oxlint src functions`, `tsc --noEmit`, `vitest run` y `npm run build`.
