# Spec 08 — Importación Automática de Negocio desde Enlace Compartido de Google Business / Google Maps

**Fecha:** 2026-12-02 (`America/Caracas`, `UTC-4`)  
**Estado:** Pendiente de aprobación explícita del usuario (`Fase 1 — SDD`)

---

## 1. Reglas de Negocio

1. **Entrada única inteligente en el formulario de publicación (`/publicar` y opcionalmente `/admin` Registro en Calle):**
   - El comerciante (o vendedor en calle) puede pegar directamente un enlace compartido desde:
     - **Perfil de Empresa en Google / Google Search (`share.google/...`, `g.co/kgs/...`)**, ej.: `https://share.google/uzRosdv0ogKRZR6M2`
     - **Google Maps (`maps.app.goo.gl/...`, `goo.gl/maps/...`, `google.com/maps/...`)**, ej.: `https://maps.app.goo.gl/EacaRRFgb1qAdQrB8`
   - Al pulsar **"Cargar datos desde Google"** (o al pegar un enlace válido), el sistema resuelve el enlace y autocompleta automáticamente los campos del formulario:
     - Nombre comercial (`name`)
     - Categoría sugerida (`category`)
     - Coordenadas exactas (`latitude`, `longitude`) y pin en `ZoneMapPicker` + selección automática de Zona/Sector más cercano si aplica
     - Dirección corta / punto de referencia (`address_short` / `landmark_reference`)
     - Teléfono / WhatsApp (`whatsapp_phone`) si aparece en formato móvil venezolano (`0412/0414/0424/0416/0426`)
     - Sitio web / Instagram (`instagram`) si aparece en el perfil
     - Horario semanal (`weekly_schedule`) si se obtiene desde `gosom` / Places
2. **Estrategia de Resolución en Cascada (Rápida y Resiliente):**
   - **Paso 1 — Resolución de redirecciones y metadatos HTTP:** El backend sigue los redirects (`share.google/...` → URL final de Google Search/Maps, `maps.app.goo.gl/...` → `google.com/maps/place/...`), extrae coordenadas (`@lat,lng`, `!3d...!4d...`, `ll=`), `cid` / `place_id`, título (`og:title` / nombre del lugar) y descripción/dirección (`og:description`).
   - **Paso 2 — Enriquecimiento en tiempo real vía `gosom` (y/o caché `raw_businesses` / Google Places si hay cuota):** Con el nombre + coordenadas obtenidos en el Paso 1, el orquestador consulta primero si ya existe en `raw_businesses` por `cid`/`place_id`, o lanza una búsqueda puntual en `gosom` (con timeout controlado) para extraer teléfono, horario, categoría, web/redes y dirección completa.
   - **Paso 3 — Degradación elegante:** Si `gosom` tarda o no devuelve ficha completa, se aplican de inmediato los datos del Paso 1 (nombre, dirección y coordenadas exactas en el mapa) y se informa al usuario qué campos puede completar manualmente.
3. **Guía Visual Interactiva ("¿Cómo compartir desde Google?"):**
   - Junto al input del enlace se incluye el botón **"¿Cómo obtener el enlace? (Ver guía)"**, que abre un modal/pantalla visual con **capturas ilustrativas paso a paso** en dos pestañas:
     - **Desde Google Business / Buscador (`share.google`):** Buscar tu negocio → Tocar icono **Compartir** → **Copiar enlace** → Pegar en `esmasbarato.com`.
     - **Desde Google Maps (`maps.app.goo.gl`):** Abrir tu local en Maps → Tocar **Compartir** → **Copiar enlace** → Pegar en `esmasbarato.com`.
4. **Seguridad:**
   - Solo se permiten hostnames oficiales de Google (`share.google`, `maps.app.goo.gl`, `goo.gl`, `g.co`, `google.com`, `www.google.com`, `maps.google.com`) en el resolver del backend para evitar SSRF.

---

## 2. Contratos de Datos / Interfaces TypeScript

```ts
export interface ResolveGoogleLinkRequest {
  url: string;
}

export interface ResolvedGoogleBusinessData {
  resolved_url: string;
  source: 'cache' | 'gosom' | 'google_places' | 'url_metadata';
  name: string;
  suggested_category?: BusinessCategory;
  address_short?: string;
  landmark_reference?: string;
  latitude?: number;
  longitude?: number;
  whatsapp_phone?: string;
  instagram_handle?: string;
  website?: string;
  cid?: string;
  place_id?: string;
  rating?: number;
  reviews_count?: number;
  weekly_schedule?: WeeklySchedule;
}
```

---

## 3. Endpoints / APIs Esperados

1. **`POST /public/resolve-google-link`** (en `services/geo-scanner/orchestrator/src/public-routes.ts`, expuesto vía `https://api.esmasbarato.com/scanner/public/resolve-google-link` o proxy en Nginx):
   - Valida que `url` pertenezca a dominios permitidos de Google.
   - Resuelve redirects (`fetch` con `redirect: 'follow'` + parseo de `og:url`, `og:title`, `og:description`, `@lat,lng`, `!3d...!4d...`, `cid`).
   - Busca coincidencia previa en PostgreSQL (`raw_businesses`) o ejecuta extracción puntual con `gosom` (`runGosomGridScan` con query `"<nombre>"` en el punto exacto).
   - Devuelve `ResolvedGoogleBusinessData` en JSON.
2. **Fallback en Modo Demo / Tests (`DemoLocalRepository` o servicio cliente):**
   - Si el backend no está disponible en modo demo/test, parsea localmente URLs directas de Google Maps (`@lat,lng`, `q=`) o devuelve una respuesta controlada sin romper el flujo.

---

## 4. Componentes y UI

1. **`src/components/ui/GoogleBusinessImportBox.tsx`** (reutilizable):
   - Input para pegar enlace `share.google/...` o `maps.app.goo.gl/...` + botón **`Cargar datos`** (con estado de carga y feedback de campos autocompletados).
   - Botón **`¿Cómo copiar el enlace?`** que abre **`GoogleShareGuideDialog.tsx`**.
2. **`src/components/ui/GoogleShareGuideDialog.tsx`**:
   - Modal/pantalla visual con pestañas **Google Business (`share.google`)** y **Google Maps (`maps.app.goo.gl`)**, mostrando capturas UI ilustradas paso a paso con el botón **Compartir** resaltado y botón de prueba rápida.
3. **Integración en `src/features/onboarding/PublishBusinessPage.tsx`** (y opcionalmente `QuickFieldRegisterForm.tsx` si lo apruebas).
