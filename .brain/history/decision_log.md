# Decision Log — `enCatia`

## 2026-11-29 (`America/Caracas`, `UTC-4`)

1. **Nombre e Identidad (`enCatia` + Logo v2):** Aprobado logotipo con `CATIA` condensada (`C` abierta), prefijo `en` cursivo en naranja dPana `#FF5C33` en la esquina inferior izquierda y mira de líneas rasgadas en segundo plano. Fondo Light Mode `#E3E6EA` derivado de la mira y acento alto contraste rojo rústico `#D90429`.
2. **Stack SPA Ligera:** React 19 + Vite 6 + Tailwind CSS v4 (no es Next.js, por lo que no aplica Edge Runtime). Code-splitting en chunks separados (`react`, `tanstack`, `supabase`, `forms`) para carga rápida en móviles de Caracas.
3. **Acceso de Comerciantes por WhatsApp + PIN rápido (`/grill-me`):** Pensado para dueños de talleres con baja fricción técnica; Admin usa Auth estándar (email + contraseña) y tiene rotación/envío de PIN por WhatsApp en 1 clic.
4. **Activación Manual de Planes VIP y Boost (`/grill-me`):** 100% controlada desde `/admin` tras coordinar cobro presencial o por WhatsApp; sin formulario de comprobantes en `/mi-negocio` durante el MVP.
5. **Moderación Obligatoria de Ofertas (`/grill-me`):** Toda oferta creada por comerciantes entra en estado `pending` y solo aparece en la portada tras aprobación manual en `/admin`.
6. **Compresión de Fotos en Campo (`/grill-me`):** Conversión automática client-side a WebP (`< 300 KB`, máx `1280px`) antes de persistir.
7. **Dualidad Semilla Demo ↔ Supabase:** Repositorio desacoplado que permite probar el 100% de la plataforma al instante y conectar Supabase configurando `.env` + migración SQL.

## 2026-12-01 (`America/Caracas`, `UTC-4`) — `/grill-me` Geo-Scanner & Hub `esmasbarato.com`

8. **Jerarquía Territorial Relacional en 4 Niveles:** Se reemplazan las listas estáticas por tablas relacionales `geo_states` → `zones` (`state_id` FK) → `geo_sectors` (`zone_id` FK) → `geo_blocks` (`sector_id` FK, bloques híbridos de 200m autogenerados y editables/manuales).
9. **UX Multi-Tenant por Subdominio (`esmasbarato.com`):** Subdominios de Estado (`encaracas.esmasbarato.com`) abren modal de zonas hijas y `<select>` superior de Zonas; subdominios de Zona (`encatia.esmasbarato.com`) omiten el modal inicial y muestran `<select>` superior de Sectores, conservando *"Más zonas"* en el menú de 3 líneas.
10. **Pack Unificado Independiente en VPS Linveo (`/opt/esmasbarato-stack/`):** Tras verificar que `aipos-postgres` usa `postgres:17-alpine` sin PostGIS, se acordó un Full-Stack dedicado para `api.esmasbarato.com` con `postgis/postgis:17-3.5-alpine`, PostgREST, GoTrue, Redis 7 y workers Geo-Scanner, manteniendo el frontend SPA en Cloudflare Pages.
11. **Estrategia Híbrida Scraping + Google Business + Google Places:** `gosom/google-maps-scraper` opera por defecto en cuadrícula de 200m extrayendo atributos de Google Business Profile (`is_gbp_claimed`, horarios, fotos, CID), mientras `Google Places API (New)` queda bajo switch manual y cuota diaria en Redis para sembrar anclas o completar fichas faltantes.


## 2026-12-01 (`America/Caracas`, `UTC-4`) — `/grill-me` Engagement, Leads con `device_id`, Reclamo Universal y Mejoras Admin

19. **Buzón Interno para Directorio Comunitario:** Las fichas comunitarias no verificadas abren detalle restringido (solo teléfono, ubicación, fecha de inscripción y *Verificar comercio*) con mensajería retenida en un buzón interno de la plataforma sin salto a WhatsApp externo para incentivar al dueño a reclamar/verificar su local.
20. **Identidad Persistente por Dispositivo (`device_id`) y Captura sin Bloqueo:** Todo visitante recibe siempre un `device_id` único (`dev_...`) + metadatos estándar permitidos del navegador. Al *Descubrir código* se solicita Nombre + WhatsApp una sola vez con opción de *Omitir*, guardando igualmente el lead con `device_id`; al calificar con estrellas (`1–5 ★`), el nombre es obligatorio y el teléfono opcional.
21. **Calculador Global Bayesiano (`1.0–5.0 ★`) y Control del Propietario:** Puntuación ponderada combinando reseñas en plataforma con calificación previa, acompañada de Likes, directorio personal *Mi Lista de Favoritos*, redes sociales con seguidores prefijados con `+` y switches de visibilidad pública + datos privados de titularidad en `/mi-negocio`.
22. **Reclamo Universal y Lenguaje Comercial Limpio:** El botón discreto *Reclamar comercio* aparece en todas las tarjetas y vistas de detalle enviando WhatsApp directo a soporte; toda etiqueta técnica interna de base de datos o motores se reemplaza en UI por español comercial claro.


## 2026-12-01 (`America/Caracas`, `UTC-4`) — Full-Stack Propio Linveo + Garage S3 WebP (Cero Supabase Cloud)

23. **Almacenamiento S3 Auto-Alojado con Garage + Optimización Doble WebP:** Se incorpora `dxflrs/garage:v1.0.1` + microservicio `services/media-storage/` (`Fastify` + `sharp` + `@aws-sdk/client-s3`) en `infra/esmasbarato-vps/`, organizando el bucket `esmasbarato-media` en 3 directorios oficiales (`esmasbarato/`, `portadas/`, `productos/`) servidos vía Nginx en `https://api.esmasbarato.com/media/*` con caché inmutable.
24. **Independencia Total de Supabase Cloud en PostgreSQL 17/PostGIS:** Bootstrap SQL dedicado (`00_bootstrap_roles_auth.sql`) para roles y `auth.uid()`/`auth.role()`, corrección estricta `UUID` en tablas de engagement y RPCs `SECURITY DEFINER` autenticados por PIN rápido para `/mi-negocio`.

33. **Arranque Limpio en Producción + Semilla Geográfica Nacional (24 Estados):** Se vacían todos los comercios/ofertas de prueba en Linveo (`0` negocios) para iniciar captación real desde cero, dejando pre-sembrado todo el territorio nacional (`24` entidades federales, `48` zonas, `127` sectores, `255` bloques y `388+` puntos de referencia de sector y de bloque) mediante `20261201234100_venezuela_geo_tree_seed.sql`.

## 2026-12-02 (`America/Caracas`, `UTC-4`) — SEO Hiperlocal Multi-Dominio, Biblioteca Precargable 24 Estados, Edge OG y Google Business Nacional

34. **SEO Hiperlocal por Rutas Reales + Edge `HTMLRewriter` (Cero Keyword Stuffing):** En lugar de acumular listas ocultas de keywords penalizables, se habilitan landings semánticas rastreables (`/explorar`, `/estado/:slug`, `/zona/:slug`, `/zona/:slug/sector/:sectorSlug`, `/referencia/:anchorSlug`) respaldadas por `functions/_middleware.ts` en Cloudflare Pages (`HTMLRewriter`) y `<SeoHead />` con `@graph` JSON-LD vigente, `robots.txt`, `sitemap.xml` (`616` URLs) + `sitemap-live.xml`, `llms.txt` y `pricing.md`.
35. **Biblioteca Precargable Multinivel bajo `import()` Dinámico:** Se empaqueta `src/data/venezuela-geo-library/` (`24` estados, `48` zonas, `127` sectores, `255` cuadras y `399` referencias con `state_id`, `zone_id`, `sector_id`, `block_id`, `anchor_type` y `slug`) sin inflar el bundle principal gracias a `React.lazy` y carga diferida, con precarga en 1 clic desde `/admin`.
36. **Ficha Única Nacional en Google Business Profile (`esmasbarato.com`):** Por decisión del usuario, el kit oficial GBP configura una sola ficha nacional `"esmasbarato.com"` como *Negocio de Área de Servicio (SAB)* para toda Venezuela, acompañada de exportador CSV masivo para comercios aliados verificados.
37. **Bloques de Búsqueda Cuadrados 100m × 100m Sin Solapamiento (`/grill-me`):** Reemplazo de círculos solapados por cuadrados exactos de `100m × 100m` (`±50m` desde `center_lat, center_lng`), renderizados con `<Rectangle>` en Leaflet y auto-nombrados a partir de cualquier `geo_anchor` ubicado dentro de sus límites (`bounds`), manteniendo todos los resultados devueltos por el escáner bajo el `block_id` consultado.
38. **Mensajería Programable Omnicanal, Bitácora del Navegador y Cola de Envíos Móvil (Spec 10):** Centralización de las 21 plantillas (WhatsApp, Email `mailto:`, Instagram, TikTok, Facebook y Compartir Sitio) en `message_templates` y `useProgrammedMessenger`, con auditoría obligatoria de cada intento en `outbound_message_logs` (`log_outbound_message_rpc`) y cola diferida `outbound_message_queue` (*Modo PC* activable para encolar envíos y despacharlos uno a uno posteriormente desde el móvil).
39. **Cero Fallbacks/Semilla en Producción + Persistencia 5m/24h + Service Worker (Spec 11):** Eliminación completa de `DemoLocalRepository`, `seed-catia.ts` y constantes `DEFAULT_*` como fallback en producción (aislando el repositorio de pruebas solo a `src/test/setup.ts`), configuración de `.env.production`, persistencia React Query (`staleTime: 5 min`, `gcTime/maxAge: 24 h`), `public/sw.js` (Network-First HTML, Cache-First 5m/24h datos API con invalidación en mutaciones, Cache-First ≥24h imágenes) y `public/_headers`.
