# Especificación SDD 20 — Mapa Contraíble con Puntos de Referencia, Portada Default 1×1 con Logo de Zona, Corrección RLS en Vitrina/Ofertas/Detalles, Verificación Anti-Autofill y Buscador Semántico Multi-Zona

> **Fecha:** `2026-12-08 19:20:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Estado:** Borrador SDD para aprobación del usuario (Fase 1).  
> **Alcance:** Frontend React/Vite (`src/`), Cloudflare Worker/Pages si aplica y Migración PostgreSQL en Linveo (`supabase/migrations/`).

---

## 1. Reglas de Negocio y Objetivos

### A. Portada Default `1:1` (`esmasbarato.com`) + Logo de Zona en Esquina Inferior Derecha
1. **Eliminación de fotos genéricas stock (`img1`):** Reemplazar el fallback genérico actual (fotos Unsplash de mostrador/tienda) por una **imagen default `1:1` (`1080×1080`) propia** ubicada en `public/brand/default-cover-1x1.png` (diseñada con la referencia visual `img2`: retícula oscura radar + marca `esmasbarato.com` + `E+B` + *"¿Y PARA TI DÓNDE ES MÁS BARATO?"*).
2. **Logo de zona obligatorio abajo a la derecha:** En las tarjetas de comercio (`BusinessCard`, `CompactBusinessCard`, `OfferCard` y portada de `BusinessDetailPage`), cuando se muestre la imagen default `1:1` (y como sello zonal en esquina inferior derecha), se renderiza siempre el componente `LocalNetworkLogo` (`variant="compact"`, `forceTheme="dark"`) posicionado en `bottom-2 right-2` con la localidad/zona del comercio.

### B. Mapa Contraíble con Puntos de Referencia Globales + Categorías Alfabéticas Buscables
1. **Mapa contraíble (`ZoneMapPicker`):** Agregar prop `collapsible?: boolean` y `defaultExpanded?: boolean` (`false` por defecto en edición de detalle y vitrina `ShowcaseForm` / `AdminBusinessDetailModal` / `PublishBusinessPage`), con botón *"Expandir mapa para reubicar"* / *"Contraer mapa"*.
2. **Puntos de referencia globales visibles en el mapa:** Cargar `useGeoAnchors` dentro de `ZoneMapPicker` y dibujar marcadores diferenciados (tooltip con nombre del punto de referencia global) para orientar al usuario/admin al reubicar el pin del comercio.
3. **Categorías ordenadas alfabéticamente con buscador:** Reemplazar los `<select>` simples en `AdminBusinessDetailModal`, `PublishBusinessPage` y `ShowcaseForm` por un componente `SearchableCategorySelect` ordenado alfabéticamente (`localeCompare('es')`) donde al escribir se filtran al instante las categorías coincidentes sin distinguir tildes.

### C. Verificación de Comercio (`/publicar?verificar=<slug>`) — Anti-Autofill, Orden de Cédula, 1 Solo CAPTCHA y Skeleton
1. **Skeleton + bloqueo mientras carga:** Mientras `loadingVerifyTarget === true`, deshabilitar todo el formulario y mostrar un skeleton estructurado evitando edición prematura.
2. **Bloqueo real de autofill del navegador (`img3`):** Colocar `autoComplete="off"` en `<form>`, usar `autoComplete="new-password"` / atributos `name` no heurísticos (`field_biz_title`, `field_biz_mail`, etc.) y `readOnly` hasta `onFocus` en inputs críticos (`Nombre del local`, `Correo de contacto`, `WhatsApp`) para impedir que Chrome sobrescriba el nombre del local o correo con los datos personales del navegador.
3. **Ubicación al final y 1 solo CAPTCHA:** Mover la sección *"Validación de Persona de Contacto por Cédula \*"* a la parte baja del formulario, justo encima del botón **Verificar / Publicar**, y eliminar el segundo `TurnstileWidget` de la consulta de cédula: quedará **un único CAPTCHA Turnstile** al pie del formulario (`action="merchant_verify_and_ci"`). `POST /scanner/v1/public/ci-ve` aceptará validar la cédula con ese único token (sin invalidar el envío final si el token ya fue verificado o usando verificación unificada).

### D. Corrección Definitiva de Guardado en Base de Datos y Errores RLS (`img4` y `img5`)
**Causa raíz identificada:**
- `supabase-repository.ts` ejecutaba `.from('businesses').update()`, `.from('business_services').delete()/insert()` y `.from('offers').insert()` directamente vía PostgREST. Cuando el comerciante está autenticado por **PIN rápido** (`anon` JWT en `/mi-negocio`), PostgreSQL RLS rechaza `offers` (`img4`), `business_services` (`img5`) y filtra silenciosamente `UPDATE businesses` (`0` filas actualizadas sin error si no se verifica `.select().single()`).
- En `AdminBusinessDetailModal.tsx`, si la sesión admin en `AdminAccessGate` no tiene JWT GoTrue activo o si `businesses.update` no retorna fila verificada, también simula éxito sin guardar en BD.

**Solución:**
1. **Nueva migración SQL (`supabase/migrations/20261208_fix_merchant_pin_rls_and_semantic_search.sql`):**
   - Ampliar `merchant_update_business_pin_rpc(p_business_id, p_phone, p_pin, p_patch jsonb)` (`SECURITY DEFINER`) para actualizar **todos** los campos de vitrina (`name`, `tagline`, `description`, `category`, `sector`, `custom_sector`, `landmark_reference`, `maps_url`, `latitude`, `longitude`, `cover_image_url`, `gallery_urls`, `payment_methods`, `tags`, `welcome_message`, `has_delivery`, `schedule`, `owner_info`, `social_profiles`, `public_visibility`, `metadata`) **y reemplazar atómicamente `business_services` dentro de la misma transacción** (`DELETE` + `INSERT` desde `p_patch -> 'services'`).
   - Asegurar `merchant_create_offer_pin_rpc` funcional con `price_label`, `image_url`, `duration_days` y retorno completo de `public.offers`.
   - Crear `admin_update_business_rpc` o verificar explícitamente `affected row` en `supabase-repository.ts` usando `.select('id').single()` en updates directos de Admin para nunca devolver éxito silencioso si RLS bloquea la escritura.
2. **Enrutamiento automático en `supabase-repository.ts`:**
   - Si existe `merchantSession?.pin` y no hay sesión admin autenticada (`!adminSession.authenticated` o cuando `updateBusiness` / `createOffer` se invocan desde `/mi-negocio`), `updateBusiness` y `createOffer` invocan obligatoriamente `merchant_update_business_pin_rpc` y `merchant_create_offer_pin_rpc` respectivamente.

### E. Buscador Global Semántico, Búsqueda de 3+ Letras con Debounce y Zonas Aledañas
1. **Normalización sin acentos + coincidencia en cualquier parte del texto:** `normalizeSearchText` elimina diacríticos (`peluqueria` ↔ `peluquería`), minúsculas y espacios extra, buscando en nombre, slogan, descripción, categoría, tags, servicios/productos y punto de referencia.
2. **Mapa semántico de proximidad por referencia comercial (`src/domain/semantic-search.ts`):**
   - Grupos de sinónimos e intenciones comerciales bidireccionales:
     - `peluquería / barbería / corte de cabello / estética / salón / uñas / tinte`
     - `transporte / mudanzas / fletes / talleres / grúa / mecánico / latonería / cauchos`
     - `farmacia / medicamentos / medicinas / remedios / exámenes médicos / laboratorio / clínica / salud`
     - `comida / restaurante / panadería / café / hamburguesa / perro caliente / almuerzo / charcutería`
     - `ferretería / repuestos / plomería / electricidad / herramientas / construcción`
     - `tecnología / teléfonos / celulares / reparación / computadoras / laptops / servicio técnico`
     - `ropa / calzado / zapatos / boutique / moda / accesorios`
   - Ranking de relevancia: coincidencia exacta > coincidencia parcial (`includes`) > coincidencia por categoría/sinónimo semántico relacionado.
3. **Debounce + mínimo 3 letras:** El input global de `AppShell.tsx` conserva estado local instantáneo para escribir fluido, y aplica la búsqueda real al filtro con **debounce de `350ms`** cuando `query.trim().length >= 3` (o al limpiar cuando queda vacío `0` caracteres; si hay 1–2 letras muestra sugerencia sutil *"Escribe al menos 3 letras..."* sin disparar consultas/filtrados pesados).
4. **Extensión a zonas aledañas (`"También se encontró en otras zonas cercanas"`):**
   - Cuando se está dentro de una zona específica (ej. `enCatia`) y hay una búsqueda activa (`>= 3` letras), además de los resultados de la zona actual, se buscan coincidencias semánticas en comercios de **otras zonas cercanas** (ordenadas por distancia Haversine al centro de la zona activa o mismas entidad/estado).
   - Se renderiza un bloque dedicado al pie de los resultados: **"También se consiguió en otras zonas cercanas"**, mostrando cada comercio y debajo el **enlace directo a su zona** (ej. `Ir a enElSilencio →`, `Ir a enChacao →` con su subdominio/ruta).

---

## 2. Contratos de Datos y Archivos Afectados

- **Activos gráficos:** `public/brand/default-cover-1x1.png` (`1080×1080`).
- **Dominio nuevo:** `src/domain/semantic-search.ts` (`normalizeSearchText`, `expandSemanticTerms`, `scoreBusinessSearchMatch`, `filterAndRankNearbyZoneMatches`) + tests `src/domain/__tests__/semantic-search.test.ts`.
- **UI Compartida:**
  - `src/components/ui/ZoneMapPicker.tsx` (soporte `collapsible`, `defaultExpanded`, marcadores `geo_anchors`).
  - `src/components/ui/SearchableCategorySelect.tsx` (selector alfabético con filtro escribible).
  - `src/components/ui/SmartBusinessImage.tsx` + `src/domain/constants.ts` (reemplazo de fallback genérico por `default-cover-1x1.png`).
  - `src/features/directory/BusinessCard.tsx`, `CompactBusinessCard.tsx`, `OfferCard.tsx`, `BusinessDetailPage.tsx` (sello inferior derecho `<LocalNetworkLogo variant="compact" />`).
- **Formularios y Admin:**
  - `src/features/admin/AdminBusinessDetailModal.tsx` (mapa contraíble en pestaña general + `SearchableCategorySelect`).
  - `src/features/merchant/ShowcaseForm.tsx` (mapa contraíble + `SearchableCategorySelect`).
  - `src/features/onboarding/PublishBusinessPage.tsx` (skeleton/deshabilitado al cargar, anti-autofill, cédula abajo antes del submit, 1 solo CAPTCHA, mapa contraíble, `SearchableCategorySelect`).
  - `src/features/directory/HomePage.tsx` + `src/components/layout/AppShell.tsx` (buscador semántico, debounce 350ms + ≥3 letras, bloque *También se consiguió en otras zonas cercanas*).
- **Backend / Migración SQL & Worker:**
  - `supabase/migrations/20261208192000_fix_merchant_pin_rls_and_rpcs.sql`
  - `src/data/supabase-repository.ts`
  - `services/geo-scanner/orchestrator/src/public-routes.ts` (permitir validar `ci-ve` sin consumir el CAPTCHA único del formulario o mediante un único flujo sin doble widget).

---

## 3. Criterios de Aceptación (Verificables)
1. Al editar detalles en `/admin` o vitrina/productos/ofertas en `/mi-negocio` (con PIN), los cambios persisten en PostgreSQL sin errores RLS en `"offers"`, `"business_services"` ni `"businesses"`.
2. Todo local sin foto propia muestra la portada `1:1` de `esmasbarato.com` (`default-cover-1x1.png`) con el logo de su zona (`LocalNetworkLogo`) en la esquina inferior derecha.
3. En detalles, vitrina y publicar, el mapa aparece contraído por defecto con puntos de referencia globales visibles al expandir, y el campo de categoría está ordenado alfabéticamente y permite escribir para filtrar.
4. En `/publicar?verificar=<slug>`, se muestra skeleton mientras carga, no hay autofill indeseado del navegador, la validación de cédula está abajo antes del botón final y hay **1 solo CAPTCHA**.
5. Buscar `"peluqueria"` (sin tilde) devuelve `"Barberías"`, `"peluquerías"` y `"cortes de cabello"`, `"transporte"` devuelve `"mudanzas"` y `"talleres"`, espera 3+ letras con debounce, y en modo zona muestra el apartado de **zonas cercanas con su link**.
6. `npx tsc --noEmit`, `npx oxlint src functions`, `npx vitest run` y `npm run build` pasan en verde.
