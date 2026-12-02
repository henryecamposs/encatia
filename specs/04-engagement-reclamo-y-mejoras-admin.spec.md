# Especificación SDD v1.1 (Aprobada vía `/grill-me`) — Engagement Tipo Google Business, Leads con Device ID, Reclamo Universal y Mejoras Admin

> **Fecha y hora:** `2026-12-01 17:57:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Proyecto:** `enCatia` / Hub `esmasbarato.com`  
> **Estado:** Aprobada por el usuario tras sesión `/grill-me`

---

## 1. Decisiones Consensuadas en `/grill-me`

1. **Detalle de Comercio Comunitario (`!is_verified`):**
   - Muestra únicamente ubicación, teléfono (`tel:`), fecha de inscripción, botón **Verificar comercio**, botón discreto **Reclamar comercio** y **Buzón de chat interno** en la plataforma (sin botón de salto a WhatsApp externo), reteniendo las consultas para incentivar al dueño a verificar su local.
2. **Identidad de Dispositivo (`device_id`) + Captura Inteligente de Leads:**
   - Todo visitante recibe siempre un **`device_id` único persistente** (`dev_<uuid>`) junto con la máxima información permitida del navegador/dispositivo (`user_agent`, `platform`, `language`, `timezone`, `screen_resolution`, `viewport`, `touch_points`, `referrer`).
   - Si el visitante ya tiene su perfil guardado en el dispositivo (`name`, `phone`), los leads se asocian automáticamente a ese usuario + `device_id` sin volver a pedir datos.
   - Al pulsar **"Descubrir código"** (`img1`): si el usuario no tiene datos guardados, se abre un diálogo ágil solicitando Nombre y WhatsApp con opción **"Omitir y ver código"**. Si completa o si omite, **igual se guarda el cliente y el lead con su `device_id` y metadatos** y se revela el código.
   - Al **calificar con estrellas / opinar** (`img2`): el **Nombre es obligatorio** y el **Teléfono es opcional** (precargados si existen en el perfil local), guardando tanto la reseña como el lead vinculado al usuario + `device_id`.
   - **Me gusta (`👍`)** y **Favoritos (`♥`)**: acción en 1 clic registrando lead vinculado a `device_id` + perfil del usuario.
3. **Calculador Global de Puntuación (`1.0` a `5.0` estilo Google Business):**
   - Promedio Bayesiano ponderado (`1.0` a `5.0`, redondeado a 1 decimal) combinando las reseñas en la plataforma con la calificación base previa (`baseline_rating` / `baseline_reviews_count`), barras de distribución `5★..1★`, y estado `"Sin calificaciones"` (`0.0`) cuando el comercio no posee reseñas ni base previa.
4. **Cerco Geográfico Manual en Leaflet (`ZonesMasterPanel.tsx`):**
   - Buscador de zonas/localidades + botón **Mostrar / Contraer mapa** + rectángulo interactivo en Leaflet con **esquinas arrastrables** y modo **"Trazar con 2 clics"**, rellenando al instante `Tope Norte`, `Tope Sur`, `Tope Este`, `Tope Oeste` y centro.
5. **Visibilidad Universal de "Reclamar comercio":**
   - El botón semi-disimulado **"Reclamar comercio"** aparece discretamente en **todas las tarjetas** (`OfferCard`, `BusinessCard`, `CompactBusinessCard`) y en **todas las vistas de detalle** (`/comercio/:slug`, tanto comunitarias como VIP/Verificadas), abriendo WhatsApp directo al soporte del sitio web (`ENCATIA_SALES_WHATSAPP`) y registrando el lead de reclamo.

---

## 2. Reglas de Negocio Completas

### 2.1 Ofertas Calientes y Descubrimiento de Código (`img1`)
- El código promocional aparece oculto (`•••••••`) junto al enlace **"Descubrir código"**.
- Al descubrirlo (con captura u omisión identificada por `device_id`), se muestra el código real con botón de copiado, se registra el lead `coupon_reveal` y se genera aviso/estadística para el comercio.

### 2.2 Fichas Más Estrechas, Estrellas, Likes y Mi Lista de Favoritos (`img2`)
- Grilla más compacta de hasta **4 fichas por fila** en escritorio (`grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4`) tanto en **Ofertas Calientes Hoy** como en **Comercios y Talleres Verificados**.
- Barra inferior de acciones con botón **Chat directo** de ancho reducido a la izquierda + botones compactos de **Estrellas (`★`)**, **Favorito (`♥`)** y **Me gusta (`👍`)** a la derecha, más pie discreto con tiempo restante / **Reclamar comercio**.
- Directorio personal **"Mi Lista de Favoritos"** accesible desde el menú principal (`FavoritesDrawer.tsx`).

### 2.3 Ficha de Propietario, Redes con `+` Seguidores y Footer Legal
- En `/mi-negocio` (`ShowcaseForm.tsx`), el propietario configura y guarda:
  1. **Datos del Propietario** (`owner_info`: nombre completo, cédula/RIF, teléfono personal, correo, cargo).
  2. **Redes Sociales y Seguidores** (`social_profiles`: Instagram, TikTok, Facebook, Web y conteo de seguidores que se muestran públicamente con signo `+`, ej. `+18.400`).
  3. **Visibilidad en Ficha Pública** (`public_visibility`: mostrar/ocultar Likes, Estrellas y comentarios, Redes sociales y Fecha de inscripción).
- En la vista de detalle (`/comercio/:slug`) se muestra la **Fecha de inscripción** (`Inscrito el ...`) y, en comercios verificados, todos los bloques habilitados por el propietario (likes, resumen `1–5 ★` con comentarios, redes con `+` seguidores e indicadores de confianza).
- En el **Footer** (`AiposFooterBanner.tsx`) se agregan enlaces directos a **Soporte** (WhatsApp), **Términos y Condiciones** (`/terminos`) y **`ventas@esmasbarato.com`**.

### 2.4 Consola Admin y Filtros Dinámicos (`img3`, `img4`, `img5`, `img6`)
- **`ZonesMasterPanel.tsx`**: Buscador geográfico de zonas + botón **Mostrar/Contraer mapa** + cerco Leaflet con esquinas arrastrables y modo 2 clics rellenando Norte/Sur/Este/Oeste.
- **`AdminPage.tsx`**: Carrusel de pestañas con scroll horizontal asistido por flechas laterales.
- **`GeoTreeSelector.tsx` (`img3` + `img5`)**:
  - Selectores cerrados con ancho fijo contenido (`min-w-0 w-full max-w-full truncate`); solo el desplegable abierto expande el texto.
  - Botones de **Editar bloque** (`Pencil`) y **Eliminar bloque** (`Trash2`).
  - Filtrado dinámico de puntos de referencia/anclas: al elegir un bloque se ven **únicamente las anclas referentes a ese bloque** (y al elegir todo el sector, solo las del sector).
- **Eliminación total de jerga técnica (`img4`)**: Sustitución de nombres de tablas, motores o estados internos (`ESTADO PIPELINE`, `ENRICHED`, `RAW`, `MIGRATED`, `DISCARDED`, `PostGIS`, `geo_states`, `zones`, `geo_sectors`, `geo_blocks`, `state_id`, `place_id`, `gosom`, `Scraping`, `Google Places API`, `Lead Tier`, `CRM`, `Supabase Auth`) por español comercial natural en toda la aplicación.
- **Corrección de textos blancos (`img5`)**: Encapsulado de `.urban-card`, `.urban-card-sm` y `.urban-btn` en `@layer components` dentro de `src/index.css` para respetar `bg-asphalt text-asphalt-foreground` en modo claro.
- **Subtítulo dinámico de filtros (`img6`)**: En `HomePage.tsx`, mostrar descripción contextual del filtro aplicado (ej. *"Mostrando 1 de 4 talleres verificados enCatia"*).

---

## 3. Contratos TypeScript (`src/domain/types.ts`)

```ts
export interface VisitorDeviceMetadata {
  device_id: string;
  user_agent: string;
  platform: string;
  language: string;
  timezone: string;
  screen_resolution: string;
  viewport: string;
  touch_points: number;
  referrer?: string;
  captured_at: string;
}

export interface LeadCaptureRecord {
  id: string;
  device_id: string;
  business_id: string;
  offer_id?: string | null;
  action_type:
    | 'coupon_reveal'
    | 'review_submitted'
    | 'business_like'
    | 'favorite_added'
    | 'claim_click'
    | 'internal_chat';
  visitor_name?: string;
  visitor_phone?: string;
  skipped_identity: boolean;
  device_meta: VisitorDeviceMetadata;
  created_at: string;
}

export interface BusinessOwnerInfo {
  full_name: string;
  document_id?: string;
  owner_phone: string;
  owner_email?: string;
  role_title?: string;
}

export interface BusinessSocialProfiles {
  instagram_handle?: string;
  instagram_followers?: number;
  tiktok_handle?: string;
  tiktok_followers?: number;
  facebook_url?: string;
  facebook_followers?: number;
  website_url?: string;
}

export interface BusinessPublicVisibility {
  show_likes: boolean;
  show_reviews: boolean;
  show_socials: boolean;
  show_registration_date: boolean;
}

export interface BusinessReview {
  id: string;
  business_id: string;
  device_id: string;
  author_name: string;
  author_phone?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  created_at: string;
}

export interface GlobalRatingSummary {
  score: number; // 0.0 si sin calificaciones, o 1.0 - 5.0
  total_reviews: number;
  has_ratings: boolean;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}
```
