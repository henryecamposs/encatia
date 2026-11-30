# Especificación SDD — `enCatia` Hub Multi-Zona v2.0

> **Fecha:** 2026-11-30 (`America/Caracas`, `UTC-4`)  
> **Estado:** Borrador para revisión y aprobación del usuario (Fase 1 SDD)

---

## 1. Reglas de Negocio

### 1.1 Hub Multi-Zona por Dominio y Maestro de Zonas
- La plataforma funciona como un **Hub de Sitios Hiperlocales** filtrados por `hostname` (ej. `encatia.dpana.com.ve`, `encatia.com` → zona `catia`; `enchirica.com` → zona `chirica`; `enelvalle.com` → zona `el-valle`). En entornos `localhost` o previews se permite seleccionar/simular la zona mediante `?zona=<slug>` o desde el selector de zonas.
- Existe una configuración maestra de **Zonas (`ZoneConfig`)** almacenada en base de datos (`zones`), editable desde **Admin Campo** y respaldada en `DemoLocalRepository`:
  - **Estados y Ciudades:** Estados activos (`Caracas / Distrito Capital`, `La Guaira`); resto de estados de Venezuela mostrados como inactivos (*Próximamente*).
  - **Zonas iniciales en el Grid:** `Catia` (activa), `El Valle` (en espera), `Petare` y `Chacao` (inactivas), además de `La Guaira`.
  - **Badge de Abundancia:** Cada zona activa muestra un badge con `+100` (con el signo `+`) indicando volumen de comercios y talleres.
  - **Cerco Geográfico (Bounding Box):** Cada zona define sus coordenadas límite (`north`, `south`, `east`, `west`) y centro (`center_lat`, `center_lng`) para restringir el pin del mapa Leaflet dentro del perímetro de la zona.
  - **Datos de Pago del Hub:** Cada zona/hub almacena los datos de pago oficiales de enCatia (Pago Móvil, Zelle, Binance, titular, RIF/CI), **editables desde Admin Campo**, para mostrar al activar un plan.

### 1.2 Splash de Bienvenida ("Otras Zonas" + "Ubícame")
- Al abrir el sitio por primera vez (si no está marcado *"No mostrar de nuevo"*), se despliega un **Splash Modal de Bienvenida**:
  - Cabecera con la ciudad/estado actual y selector de estados (activos vs. inactivos).
  - Grid de iconos de zonas con badge `+100` y estado visual (activa / en espera / inactiva).
  - Resaltado automático con badge en la **última zona consultada** por el usuario.
  - **Botón "Ubícame":**
    1. Intenta `navigator.geolocation.getCurrentPosition`.
    2. Si el usuario niega el permiso, no sabe activarlo o falla, hace fallback automático por **geolocalización IP** (servicio público HTTPS sin fricción) o recupera la **última zona conocida** en `localStorage`, mostrando un mensaje amigable sin bloquear.
  - Checkbox **"No mostrar de nuevo"** persistido en `localStorage`.
- Opción **"Más zonas"** integrada en el menú desplegable (`AppShell`) para reabrir este selector en cualquier momento.

### 1.3 Planes Anuales, Activación Directa y Período de Gracia (3 Días)
- Se incorporan **Planes Anuales** junto a los mensuales:
  - **Plan Comercio:** `$8/mes` o **`$59/año`**.
  - **Plan VIP:** `$18/mes` o **`$159/año`**.
- **Activación Directa:** Al elegir un plan, el usuario accede directo a crear su cuenta comercial + definir su **PIN** de acceso rápido.
  - La cuenta queda con estado **`en_observacion` / `pending`** para verificación administrativa de pago, pero **puede publicar ofertas y gestionar su vitrina durante 3 días** (`trial_expires_at = now + 72h`).
  - Se muestran los **datos de pago de enCatia** configurados en la tabla maestra del Hub.

### 1.4 Subida de Fotos, Productos/Servicios con Imágenes y Edición
- **Selector Dual de Fotos (`ImageUploadField`):**
  - Botón 1: **Seleccionar del dispositivo** (`<input type="file" accept="image/*" />` sin `capture`).
  - Botón 2: **Tomar foto** (`<input type="file" accept="image/*" capture="environment" />`).
  - **Título limpio:** Se elimina cualquier referencia técnica a compresión WebP en el label visible.
- **Productos y Servicios (`BusinessServiceItem`):**
  - Se agrega `image_url?: string`.
  - Se muestra la **miniatura de la imagen** en el listado de productos/servicios (tanto en `Mi Negocio` como en `BusinessDetailPage`).
  - El **nombre del producto/servicio es un enlace/botón interactivo** que permite editar sus datos (nombre, descripción, precio), **cambiar su imagen** o **eliminarlo**.

### 1.5 Registro de Empresa: Tags, Sector "Otro" y Mapa Leaflet
- Al registrar un negocio (`PublishBusinessPage` y `QuickFieldRegisterForm`):
  - **Tags de Tipo de Negocio:** Campo interactivo de etiquetas/tags (sugeridas + personalizadas) almacenadas en `business.tags`.
  - **Sector "Otro":** Opción `'otro'` en el selector de sector; al elegirla, aparece un input obligatorio `custom_sector` para escribir el sector manualmente.
  - **Mapa Leaflet (`leaflet` + `react-leaflet`):** Mapa interactivo centrado en el cerco de la zona activa, donde el usuario puede hacer clic o arrastrar el marcador para fijar `latitude` y `longitude` exactos (validados dentro del cerco/bounding box de la zona).

### 1.6 Paginación, Límites Inteligentes, "Otros Locales" y Buscador
- **Ofertas Calientes Hoy:** Muestra hasta **20 ofertas** por defecto + botón inteligente **"Ver todas las ofertas"** si hay más de 20.
- **Comercios y Talleres Verificados:** Muestra hasta **50 locales** por defecto + botón inteligente **"Ver más locales"** (incremento de 50 en 50 o ver todos).
- **Nueva Sección "Otros Locales (No Verificados)":**
  - Agrupa los comercios con `is_verified === false`.
  - Se renderizan como **Badges compactos** (con enlace a su ficha y membresía/plan) colocados uno detrás del otro dentro de un **Card**, con **paginación de 50 en 50**.
- **Buscador Global Extendido:** El buscador del header filtra locales y ofertas coincidiendo también con el título y descripción de sus **productos y servicios** (`business.services`) y sus **tags**.

### 1.7 UX, Legales y Publicidad AIPOS Express
- **Botón Flotante "Buscar":** Icono flotante fijo en pantalla que hace scroll suave hacia el buscador del header y lo enfoca.
- **Pantalla de Términos y Condiciones:** Ruta `/terminos` accesible desde el registro y el footer.
- **Aviso de Copyright ("Copies"):** Se muestra en el **Splash inicial** (revelándose tras unos segundos de carga) y de forma permanente en el **pie de página**, sin popups invasivos adicionales.
- **Publicidad AIPOS Express:** Banner y modal optimizados destacando: *"Activa AIPOS Express para facturar tu negocio, organizar ventas, inventario y contabilidad desde el móvil, sin complicaciones."*

---

## 2. Contratos de Datos / Interfaces Compartidas (`src/domain/types.ts`)

```ts
export interface ZoneBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface HubPaymentInfo {
  pago_movil_bank: string;
  pago_movil_phone: string;
  pago_movil_id: string;
  zelle_email?: string;
  binance_id?: string;
  holder_name: string;
}

export interface ZoneConfig {
  id: string;
  slug: string; // 'catia' | 'el-valle' | 'chirica' | ...
  domain: string; // 'encatia.dpana.com.ve' | 'encatia.com' | ...
  name: string; // 'enCatia'
  city: string; // 'Caracas'
  state: string; // 'Distrito Capital' | 'La Guaira'
  logo_url?: string;
  badge_count_label: string; // '+100'
  is_active: boolean;
  is_state_active: boolean;
  sectors: { value: string; label: string; shortLabel: string }[];
  center_lat: number;
  center_lng: number;
  bounds: ZoneBounds;
  payment_info: HubPaymentInfo;
}

export interface BusinessServiceItem {
  id: string;
  business_id: string;
  title: string;
  description?: string;
  price_label?: string;
  image_url?: string; // NUEVO: imagen del producto/servicio
  sort_order: number;
}

export interface Business {
  // ...campos existentes...
  zone_id: string; // NUEVO: FK a ZoneConfig
  custom_sector?: string; // NUEVO: cuando sector === 'otro'
  tags: string[]; // NUEVO: tags de tipo de negocio
  latitude?: number; // NUEVO: coordenada Leaflet
  longitude?: number; // NUEVO: coordenada Leaflet
  billing_cycle?: 'monthly' | 'annual'; // NUEVO
  trial_expires_at?: string | null; // NUEVO: 3 días de gracia en observación
}
```

---

## 3. Base de Datos y APIs (`supabase/migrations/`)
- Nueva tabla `zones` (Master de Zonas) con RLS de lectura pública y escritura Admin.
- Columnas nuevas en `businesses`: `zone_id`, `custom_sector`, `tags`, `latitude`, `longitude`, `billing_cycle`, `trial_expires_at`.
- Columna nueva en `business_services`: `image_url`.
- Nuevos métodos en `EnCatiaRepository`:
  - `listZones(): Promise<ZoneConfig[]>`
  - `resolveZoneByHostname(hostname: string): Promise<ZoneConfig>`
  - `upsertZone(input: Partial<ZoneConfig>): Promise<ZoneConfig>`
  - `updateServiceItem(businessId: string, item: BusinessServiceItem): Promise<BusinessServiceItem>`
  - `deleteServiceItem(businessId: string, serviceId: string): Promise<void>`

---

## 4. Componentes e Interfaces de Usuario
- `ZoneWelcomeSplash.tsx` — Modal de bienvenida con Ciudad/Estado, Grid de Zonas (`+100`), botón *Ubícame*, última ubicación resaltada y checkbox *No mostrar de nuevo*.
- `ZoneMapPicker.tsx` — Selector de mapa Leaflet restringido al `ZoneBounds` de la zona activa.
- `CopyrightBanner.tsx` — Aviso temporal de derechos de autor mostrado tras unos segundos.
- `TermsPage.tsx` (`/terminos`) — Pantalla legal de Términos y Condiciones.
- `FloatingSearchButton.tsx` — Icono flotante para ir al ancla `#buscador-encatia`.
- Actualizaciones en `ImageUploadField.tsx`, `ShowcaseForm.tsx`, `HomePage.tsx`, `PublishBusinessPage.tsx`, `AppShell.tsx`, `AiposFooterBanner.tsx` y `AdminPage.tsx`.
