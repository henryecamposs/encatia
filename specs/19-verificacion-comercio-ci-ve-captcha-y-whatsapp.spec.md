# Spec 19 — Verificación de Comercio Comunitario (Precarga en `/publicar`), Validación de Cédula `CI-VE` con CAPTCHA por Consulta y Número Oficial `+58 4147462136`

> **Fecha de creación:** 2026-12-06 13:33:00-04:00 (America/Caracas)
> **Estado:** Pendiente de aprobación explícita del usuario para iniciar implementación

---

## 1. Reglas de Negocio

1. **Precarga Completa al Dar Clic en "Verificar comercio":**
   - Tanto [`CompactBusinessCard.tsx`](../src/features/directory/CompactBusinessCard.tsx) como [`BusinessDetailPage.tsx`](../src/features/directory/BusinessDetailPage.tsx) redirigen a `/publicar?verificar=<business.slug>` (en lugar de `/publicar` vacío).
   - [`PublishBusinessPage.tsx`](../src/features/onboarding/PublishBusinessPage.tsx) detecta `?verificar=<slug-o-id>`, carga el comercio existente (`getBusinessBySlug` / `getBusinessById`), selecciona su zona y rellena todos los campos existentes: `name`, `tagline`, `description`, `category`, `sector`, `custom_sector`, `tags`, `landmark_reference`, `maps_url`, `latitude`, `longitude`, `whatsapp_phone`, `cover_image_url`, `gallery_urls`, `payment_methods`, `has_delivery`, `welcome_message`, `plan`, `owner_info`, `social_profiles` y `metadata`.
   - Muestra un banner informativo claro (*"Verificando y reclamando ficha existente: ..."*) y al enviar actualiza dicha ficha (`verify_business_id`) sin duplicar el comercio ni perder reseñas/likes/métricas previas.

2. **Validación Obligatoria de Identidad por Cédula (`aipos-api` `CI-VE`) + CAPTCHA por Cada Consulta:**
   - Para verificar un comercio (y disponible también al publicar un negocio nuevo), se incorpora el módulo de **Validación de Persona de Contacto por Cédula**:
     - Campo numérico de Cédula venezolana (`6–10` dígitos).
     - Widget **Cloudflare Turnstile** dedicado (`action="verify_ci_ve"`) que **se reinicia automáticamente tras cada consulta** (éxito o error), garantizando estrictamente que **cada validación de cédula requiere resolver/emitir un CAPTCHA nuevo anti-bot**.
   - El backend (`POST /scanner/v1/public/ci-ve`) valida primero el `turnstileToken` contra `siteverify` (HTTP `403` si falta o expiró), sanitiza la cédula y consulta `POST https://aipos-api.vercel.app/api/endpoints/ci-ve` (`{ "cedula": "..." }`), propagando limpiamente `200`, `404` (*"Cédula no encontrada en el registro civil"*) y `429` (*"Límite de consultas alcanzado. Intente en 10 segundos."*).
   - Al responder `200 OK`:
     - Rellena automáticamente **Nombre completo** (`${nombres} ${apellidos}`), **Cédula** (`V-${cedula}`), **RIF** (`rif`, ej. `V127647166`) y **Estado** (`estado`, ej. `DTTO. CAPITAL`).
     - Exige además datos reales de contacto del titular en modo verificación (`owner_phone` / `whatsapp_phone` válido y `owner_email` real).
     - Persiste la evidencia dentro de `businesses.owner_info` y `businesses.metadata.identity_verification` (`source: 'aipos-api-ci-ve'`, `cedula`, `rif`, `nombres`, `apellidos`, `estado`, `verified_at`).

3. **Número Oficial `+58 4147462136` para Verificaciones y Toda la Mensajería Web:**
   - Reemplazar todas las referencias del número anterior (`584143662876` / `0414-3662876`) por **`584147462136`** (`+58 414-7462136` / `0414-7462136`) en:
     - [`constants.ts`](../src/domain/constants.ts) (`ENCATIA_SALES_WHATSAPP`, `DEFAULT_HUB_PAYMENT_INFO`).
     - `.env.example`, `.env.local`, `.env.production` (`VITE_ENCATIA_SALES_WHATSAPP=584147462136`).
     - [`MessagingTemplatesPanel.tsx`](../src/features/admin/MessagingTemplatesPanel.tsx) (placeholder), migraciones/semillas y pruebas unitarias.
     - Nueva migración SQL idempotente que actualiza `default_recipient` en `public.message_templates` y `pago_movil_phone` en `public.zones.payment_info` dentro de PostgreSQL Linveo para todas las plantillas que apuntaban a `584143662876`.

---

## 2. Contratos de Datos y Endpoints

- **Backend Orchestrator (`services/geo-scanner/orchestrator/src/public-routes.ts`):**
  - `POST /scanner/v1/public/ci-ve`:
    - Request: `{ cedula: string, turnstileToken: string }`
    - Response `200`: `{ status: 200, nombres: string, apellidos: string, rif: string, cedula: string, estado: string }`
    - Errors: `400` cédula inválida, `403` CAPTCHA inválido/ausente, `404` / `429` propagados de `aipos-api`.
  - `POST /scanner/v1/public/merchants/register`:
    - Acepta campo opcional `verify_business_id?: string` y `identity_verification?: Record<string, unknown>`. Cuando `verify_business_id` está presente, actualiza el comercio comunitario existente (conservando `slug` y métricas, fusionando `metadata` y actualizando `owner_info`, `whatsapp_phone`, datos de vitrina y `status`).
- **Frontend (`src/domain/ci-ve.ts`):**
  - `lookupVenezuelanCedula(params: { cedula: string; turnstileToken: string })` con validación local de dígitos y soporte limpio en modo `test` (mockeable sin depender de red externa en Vitest, y ejecutable en vivo contra `aipos-api.vercel.app` mediante script verificador).

---

## 3. Plan de Verificación (Loop QA)
1. **Test en vivo confirmado (`12764716` → `HENRY EULICES CAMPOS SUNIAGA`):** script de verificación dedicado `services/geo-scanner/orchestrator/scripts/...` / Vitest validando parsing, rechazo sin CAPTCHA y llamada real a `https://aipos-api.vercel.app/api/endpoints/ci-ve`.
2. **Pruebas UI/Dominio (`Vitest`):** verificar que clic en *"Verificar comercio"* apunta a `/publicar?verificar=<slug>`, que `PublishBusinessPage` precarga los datos del local, exige nuevo CAPTCHA por consulta de cédula y usa `584147462136` en mensajería.
3. **Despliegue en VPS Linveo:** aplicar migración SQL de actualización `584147462136` en `esmasbarato-postgis`, reconstruir `esmasbarato-orchestrator` y verificar `POST /scanner/v1/public/ci-ve`.
4. **Compuerta QA:** `oxlint`, `tsc --noEmit`, `vitest run` y `npm run build` en verde.
