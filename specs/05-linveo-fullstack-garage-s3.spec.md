# Especificación SDD v1.0 — Full-Stack Propio `esmasbarato.com` en Linveo + Garage S3 WebP

> **Fecha y hora:** `2026-12-01 19:21:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Proyecto:** `enCatia` / Hub `esmasbarato.com`  
> **Estado:** Aprobada por el usuario

---

## 1. Objetivo y Alcance

Migrar la plataforma completa hacia el stack auto-alojado `infra/esmasbarato-vps/` en el VPS **Linveo (`50.114.206.105`)**, eliminando toda dependencia de Supabase Cloud:
- **Base de datos y API REST/RPC:** `esmasbarato-postgis` (PostgreSQL 17 + PostGIS 3.5) + `esmasbarato-postgrest` (`/rest/v1/*`) + `esmasbarato-auth` (GoTrue `/auth/v1/*`) bajo `https://api.esmasbarato.com`.
- **Storage S3 con Garage (`dxflrs/garage`) + Optimización WebP server-side y client-side:**
  - Contenedor `esmasbarato-garage` (`dxflrs/garage:v1.0.1`) en formato **S3 compatible** sobre volumen NVMe `esmasbarato_garage_data` / `esmasbarato_garage_meta`.
  - Microservicio `esmasbarato-media` (`services/media-storage/`, Node 22 + Fastify + `sharp` + `@aws-sdk/client-s3`) que recibe imágenes, **optimiza obligatoriamente a WebP** (máx. `1280px` / calidad adaptativa `<280 KB`, strip de metadatos EXIF), las sube al bucket `esmasbarato-media` en Garage S3 y las sirve/proxy con caché inmutable.
  - Estructura de directorios (prefijos S3) dentro del bucket `esmasbarato-media`:
    - `esmasbarato/` — Imágenes institucionales, campañas, banners, logos de zonas y ofertas.
    - `portadas/` — Portadas y fachadas de empresas/comercios.
    - `productos/` — Fotos de productos y servicios en vitrina.
  - Ruta pública a través del Gateway Nginx:
    - `POST https://api.esmasbarato.com/media/v1/upload` → sube y optimiza a WebP en Garage S3, devuelve `{ url, key, folder, sizeBytes, width, height, mimeType: 'image/webp' }`.
    - `GET https://api.esmasbarato.com/media/{folder}/{filename}.webp` → entrega directa desde Garage S3 (vía `esmasbarato-media` / Nginx) con `Cache-Control: public, max-age=31536000, immutable`.

---

## 2. Reglas de Negocio y Seguridad

1. **Cero Supabase Cloud:** Todas las variables de producción apuntan a `https://api.esmasbarato.com` con JWT propio firmado con `JWT_SECRET` de Linveo. El cliente frontend soporta tanto las nuevas variables `VITE_ESMASBARATO_API_URL` / `VITE_ESMASBARATO_ANON_KEY` como las heredadas `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` para transición sin roturas.
2. **Doble Optimización WebP (Cliente + Servidor):**
   - El frontend comprime previamente en el dispositivo (`compressImageToWebpBlob`) para ahorrar datos móviles en Venezuela (`<300 KB`).
   - El servidor `esmasbarato-media` vuelve a validar firma mágica / formato de imagen, elimina EXIF (privacidad GPS/cámara), redimensiona a máx. `1280px` y recodifica a `image/webp` con `sharp` antes de escribir el objeto en Garage S3.
   - Si el frontend corre en modo `demo` local sin `VITE_MEDIA_UPLOAD_URL`, conserva el fallback transparente a Data URL local para que las pruebas y el desarrollo offline sigan funcionando.
3. **Integridad SQL en Postgres Puro (Sin Supabase Cloud):**
   - `infra/esmasbarato-vps/init/00_bootstrap_roles_auth.sql` crea los roles `anon`, `authenticated`, `service_role`, `authenticator`, el esquema `auth` y las funciones `auth.uid()`, `auth.role()`, `auth.jwt()`.
   - `supabase/migrations/20261201180630_engagement_leads_owner_socials.sql` corrige el tipo `business_id` de `TEXT` a `UUID` para coincidir con `public.businesses(id)`, añade política `UPDATE` en `business_reviews`, agrega `device_id` y nuevos `event_type` a `business_metric_events` y actualiza los RPCs `record_business_metric_rpc` y `get_business_metrics_summary_rpc`.
   - Nueva migración `supabase/migrations/20261201192500_linveo_fullstack_rls_and_pin_rpcs.sql` habilita políticas RLS operativas para el chat híbrido (`chat_conversations`, `chat_messages`), flexibiliza `businesses.sector` para múltiples zonas/estados, y provee RPCs `SECURITY DEFINER` autenticados por PIN (`merchant_update_business_pin_rpc`, `merchant_create_offer_pin_rpc`, `merchant_reply_chat_pin_rpc`) para que `/mi-negocio` funcione en Linveo sin depender de sesiones de correo.

---

## 3. Contratos de API Media (`services/media-storage/`)

### `POST /media/v1/upload`
- **Content-Type:** `multipart/form-data`
- **Campos:**
  - `file` *(requerido)*: archivo de imagen (`image/webp`, `image/jpeg`, `image/png`, `image/avif`, máx `6 MB` de entrada).
  - `folder` *(requerido)*: `'esmasbarato' | 'portadas' | 'productos'`.
  - `entityId` *(opcional)*: slug o UUID del comercio/zona para trazabilidad en el prefijo (ej. `portadas/barberia-el-bulevar/20261201-uuid.webp`).
- **Headers:** `Authorization: Bearer <jwt>` o `apikey: <anon_key>` (verificado contra `ANON_JWT` / `JWT_SECRET`).
- **Respuesta `201 Created`:**
```json
{
  "url": "https://api.esmasbarato.com/media/portadas/barberia-el-bulevar/20261201-ab12cd34.webp",
  "key": "portadas/barberia-el-bulevar/20261201-ab12cd34.webp",
  "bucket": "esmasbarato-media",
  "folder": "portadas",
  "mimeType": "image/webp",
  "sizeBytes": 84210,
  "width": 1280,
  "height": 720
}
```

### `GET /media/:folder/*`
- Lee el objeto desde Garage S3 (`GetObjectCommand`) validando que `:folder` sea uno de `esmasbarato | portadas | productos` (bloqueando path traversal `..`).
- Responde con `Content-Type: image/webp`, `ETag` y `Cache-Control: public, max-age=31536000, immutable`.

### `GET /media/v1/health`
- Verifica conectividad con Garage S3 y devuelve `{ "status": "ok", "storage": "garage-s3", "bucket": "esmasbarato-media" }`.

---

## 4. Entregables de Código e Infraestructura

1. `infra/esmasbarato-vps/init/00_bootstrap_roles_auth.sql` — Roles PostgREST + esquema `auth` + helpers JWT.
2. `infra/esmasbarato-vps/garage/garage.toml` — Configuración S3 de Garage (`dxflrs/garage`) para nodo único en VPS Linveo.
3. `infra/esmasbarato-vps/scripts/20261201_192500_init_linveo_stack.sh` — Script automatizado de inicialización: genera JWTs si faltan, levanta Postgres + Bootstrap + GoTrue + Migraciones + configura layout/bucket/key de Garage S3 + crea usuario Admin.
4. `infra/esmasbarato-vps/scripts/20261201_192600_backup_linveo.sh` — Script de respaldo nocturno (`pg_dump` + snapshot de Garage).
5. `services/media-storage/` — Microservicio TypeScript (Fastify + `sharp` + `@aws-sdk/client-s3`) con Dockerfile y validación estricta WebP.
6. Actualización de `infra/esmasbarato-vps/docker-compose.yml`, `nginx/default.conf`, `.env.example` y `README.md`.
7. Corrección de `supabase/migrations/20261201180630_engagement_leads_owner_socials.sql` + nueva migración `supabase/migrations/20261201192500_linveo_fullstack_rls_and_pin_rpcs.sql`.
8. Actualización de Frontend:
   - `src/domain/image-compress.ts` (añade `compressImageToWebpBlob`).
   - `src/data/media-upload.ts` (cliente de subida hacia `api.esmasbarato.com/media/v1/upload` con fallback en modo demo).
   - `src/data/supabase-client.ts` (acepta `VITE_ESMASBARATO_API_URL` / `VITE_ESMASBARATO_ANON_KEY` y mantiene compatibilidad con `VITE_SUPABASE_*`).
   - `src/components/ui/ImageUploadField.tsx` + sus 4 consumidores (`QuickFieldRegisterForm`, `PublishBusinessPage`, `ShowcaseForm`, `OfferFormModal`) pasando `folder="portadas" | "productos" | "esmasbarato"`.
   - Pruebas unitarias en `src/data/__tests__/media-upload.test.ts`.
