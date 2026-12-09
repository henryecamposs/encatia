# Spec 20 — Rediseño de Filtros Multi-Select (2 Filas + Modal), Carga Total de Imágenes y Portada, Detalles Admin Editables, Ficha/Activación con Maps & Ofertas, y Escaneo por Rubro

> **Fecha y hora:** 2026-12-08 13:57:00-04:00 (America/Caracas)
> **Estado:** Aprobado por el usuario · En ejecución

---

## 1. Reglas de Negocio y Diseño UI

### 1.1 Filtros de Categorías en 2 Filas, Modal Multi-Select, Puntos de Referencia Multi-Select y Sin Scroll Automático (`img1` + Nota)
- **Categorías en 2 filas + botón `...`:**
  - La barra de categorías (`CategoryFilterPills`) muestra como máximo **2 filas visibles** y un botón de tres puntos (`...`) al final de la segunda fila.
  - Si hay categorías seleccionadas que no caben en las 2 filas visibles, el botón `...` muestra un indicador numérico con la cantidad total seleccionada.
  - **Multi-select con toggle naranja AIPOS (`bg-primary text-primary-foreground`):** hacer clic en una categoría la selecciona/tilda en color accent naranja AIPOS; hacer clic de nuevo sobre una seleccionada la destilda. Si todas quedan destildadas, vuelve automáticamente a `Todos`.
  - Al pulsar `...` se abre un **modal scrollable** con buscador interno y selección múltiple de todas las categorías disponibles.
- **Puntos de referencia Multi-Select:**
  - En la barra de puntos de referencia (`HomePage.tsx`), el usuario puede tildar/destildar múltiples puntos de referencia en color naranja AIPOS (`bg-primary text-primary-foreground`).
  - Se muestran comercios y ofertas vinculados o a `<= 350m` de **cualquiera** de los puntos seleccionados.
- **Sin scroll automático al filtrar:**
  - Al seleccionar o quitar categorías, filtros rápidos o puntos de referencia, la página **no** ejecuta `scrollIntoView` ni altera la posición actual del scroll.

### 1.2 Menú de Acciones en `/admin` → Nuevo Item `Detalles` (`img2`)
- En la tabla de comercios de `/admin`, el menú de acciones (`...`) incorpora el elemento **`Detalles`** en la primera posición.
- Al abrir `Detalles`, se muestra un modal completo y editable con todos los datos del comercio organizado en pestañas:
  1. **General y Contacto:** nombre, slogan, descripción, categoría, sector/custom_sector, WhatsApp/teléfono, punto de referencia, dirección, coordenadas, URL Google Maps, plan (`free`, `comercio`, `vip`), estado (`active`, `pending`, `paused`), switches `Verificado en persona` y `AIPOS Express`, y redes sociales.
  2. **Imágenes y Portada:** visualización de todas las imágenes del comercio, selección de imagen de portada con 1 clic, eliminación de imágenes, carga por archivo (`ImageUploadField`) y agregado de URLs externas.
  3. **Características, Pagos y Horario:** métodos de pago, delivery, tags, características adicionales (`metadata.attributes` / `metadata.custom_features`) y horario semanal editable.
- Los cambios se guardan directamente en PostgreSQL vía `useUpdateBusinessMutation`.

### 1.3 Carga Confiable de Todas las Imágenes y Selector de Portada (`img3`)
- Se crea `SmartBusinessImage` y helpers `collectBusinessImageUrls` / `collectRawBusinessImageUrls`:
  - Todas las etiquetas `<img>` de fotos externas (Google Maps / Googleusercontent) usan `referrerPolicy="no-referrer"` para evitar bloqueos `403`.
  - En caso de error de carga (`onError`), reintenta automáticamente variantes de tamaño de Google CDN o avanza a la siguiente foto válida antes de mostrar el logotipo de la zona.
  - Al migrar un prospecto (`buildBusinessInputFromRaw`), se consolidan **todas** las fotos de `photos_urls`, `raw_payload.media.photos`, `google_reviews[*].images` y `street_view_url`.
  - En `createBusiness`, cuando no existen fotos reales, no se fuerza una foto stock genérica repetida como `cover_image_url`, permitiendo que la tarjeta muestre el logo de la zona.
  - Tanto en el detalle de Admin, en el modal de Buscar por Cuadra y en `BusinessDetailPage` (para sesiones Admin o Comerciante propietario) se puede elegir cualquier foto de la galería como **portada**.

### 1.4 Ficha Completa, Iframe Google Maps, Ofertas/Reseñas y Características en "Buscar por Cuadra" (`img4`)
- En `/admin` → **Búsqueda & Prospectos**, el modal de detalle/activación (`ProspectDetailActivationModal`) integra 4 pestañas:
  1. **Ficha y Características:** edición completa de teléfono/WhatsApp, categoría, referencia, descripción, plan (`free`, `comercio`, `vip`), verificado y **características adicionales** (chips predefinidos + características personalizadas).
  2. **Imágenes y Portada:** visualización de todas las imágenes recuperadas, selección de portada y selección/agregado de imágenes para la galería.
  3. **Google Maps (Iframe):** iframe embebido (`maps.google.com/maps?q=...&output=embed&hl=es`) junto con botones directos para abrir el perfil completo de Google Business / Maps en ventana auxiliar y copiar ofertas, reseñas o fotos que Google restringe en iframe.
  4. **Ofertas y Reseñas:** muestra `detected_promos` (con botón 1-clic *"Usar como oferta"*), reseñas de Google existentes con formulario para **agregar reseñas adicionales**, y un creador rápido de **ofertas aprobadas** para publicar junto con el comercio **sin importar el plan elegido** (incluido Plan Gratis).
- Al pulsar **Publicar en directorio**, persiste toda la información enriquecida (portada, galería, características adicionales, reseñas adicionales, plan) y crea automáticamente todas las ofertas configuradas.

### 1.5 Botón "Escanear por rubro" con Multi-Categorías y Tags Adicionales (`img5`)
- En la barra superior de ubicación (`GeoTreeSelector`), se añade el botón **`Escanear por rubro`** junto a *Dividir en cuadras*, *+ Nuevo sector*, *+ Nueva cuadra*, *Referencia del sector* y *Mostrar mapa*.
- Abre `ScanByRubroModal` con:
  - Selector de **Sector** (preselecciona el sector activo).
  - **Multi-select de Categorías / Rubros** (ej. *Farmacia*, *Salud*, *Ferretería*, etc.).
  - **Tags adicionales para el escaneo** (ej. `medicamentos`, `24 horas`, `laboratorio`).
- Al ejecutar, `POST /jobs/scan` envía `categories` y `extraTags` a GOSOM centrado en el sector (`+50m`), ejecuta Fase 2 para extraer reseñas, categorías y fotos completas, y etiqueta coincidencias en `detected_keywords`.

---

## 2. Contratos de Datos e Interfaces

- `DirectoryFilters` (`src/store/useAppStore.ts`):
  - `categories: BusinessCategory[]` (mantiene `category: BusinessCategory | 'all'` sincronizado).
  - `anchorIds: string[]` (mantiene `anchorId: string | 'all'` sincronizado).
- `MigrateProspectOverrides` (`src/domain/geo-scanner.ts` / `src/data/repository.ts`):
  - Extiende con `cover_image_url?`, `gallery_urls?`, `description?`, `tags?`, `extra_features?`, `additional_reviews?`.
- `RunScanJobInput` (`src/domain/types.ts`):
  - Extiende con `categories?: string[]`, `extra_tags?: string[]`.
- `POST /jobs/scan` (`services/geo-scanner/orchestrator/src/index.ts`):
  - Acepta `categories?: string[]` y `extraTags?: string[]`.
