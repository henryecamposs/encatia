# Spec 12 — Link Demo AIPOS Express, Dominio de Zona Corrido y Aceptación de Términos por Enlace

> **Fecha:** `2026-12-02 19:29` (`America/Caracas`, `UTC-4`) · **Versión objetivo:** `0.9.7` · **Estado:** Pendiente de aprobación

## 1. Objetivo
1. Toda plantilla que invite a usar **AIPOS Express** debe incluir el enlace al demo oficial: `https://aipossuite.com/aipos-express`.
2. Las plantillas deben mostrar el **dominio corrido de la zona del comercio** (ej. `encatia.esmasbarato.com`) en lugar de `enCatia (esmasbarato.com)`, y los enlaces (`url_vitrina`, `url_mi_negocio`) deben construirse sobre ese dominio (no sobre el dominio desde donde opera el admin).
3. El enlace enviado al comercio debe llevar el parámetro `?aceptar_terminos=1`. Al abrirlo se muestra un modal de **Términos y Condiciones** con botón **Aceptar**; al aceptar se registra en PostgreSQL (metadata del comercio) el momento exacto y los términos aceptados. Si ya fueron aceptados, el modal **no vuelve a mostrarse** aunque el enlace tenga el parámetro.

## 2. Reglas de Negocio
- **RN-01 Demo AIPOS:** Nueva variable de plantilla `{{url_demo_aipos}}` con valor fijo por defecto `https://aipossuite.com/aipos-express` (constante `AIPOS_EXPRESS_DEMO_URL` en `src/domain/constants.ts`). Se inyecta automáticamente en el render de cualquier plantilla (no requiere que cada pantalla la pase).
- **RN-02 Plantillas afectadas (AIPOS):** `scanner_prospect_approved`, `aipos_lead_admin_followup`, `aipos_lead_to_sales` y toda otra plantilla cuyo cuerpo mencione *AIPOS Express* → se añade la línea `🎬 *Mira el demo aquí:* {{url_demo_aipos}}`.
- **RN-03 Dominio de zona:** Nueva variable `{{dominio_zona}}` = `zone.domain` del comercio (ej. `encatia.esmasbarato.com`); fallback a `zone_id` → zona activa → `esmasbarato.com`. El texto *"parte oficial de \*{{nombre_zona}} ({{dominio_hub}})\*"* pasa a *"parte oficial de \*{{dominio_zona}}\*"*. Helper puro `buildZoneBaseUrl(zone)` → `https://{zone.domain}`.
- **RN-04 Enlaces con zona:** `url_vitrina = https://{dominio_zona}/comercio/{slug}?aceptar_terminos=1` y `url_mi_negocio = https://{dominio_zona}/mi-negocio?aceptar_terminos=1` en los flujos *Sistema → Comercio* (escáner aprobado, registro rápido de campo, aprobación de vitrina/oferta, rotación/recuperación de PIN).
- **RN-05 Modal de términos:** Si la URL contiene `aceptar_terminos=1` y la ruta es `/comercio/:slug` (comercio por slug) o `/mi-negocio` (comercio de la sesión), se consulta el comercio:
  - `metadata.terms_acceptance.accepted_at` **existe** → no se muestra nada y se limpia el parámetro de la URL.
  - **No existe** → modal bloqueante con resumen de términos versión `TERMS_VERSION = '2026-11'`, enlace a `/terminos` completo y botones **Aceptar términos** / **Ahora no**.
- **RN-06 Registro:** Al aceptar se llama RPC `accept_business_terms_rpc(p_business_id, p_terms_version, p_terms_snapshot, p_device_id, p_user_agent)` que guarda en `businesses.metadata.terms_acceptance` (`SECURITY DEFINER`, idempotente: si ya existe `accepted_at` no lo sobrescribe) y devuelve el registro. Sello horario `now()` (`timestamptz`) + `accepted_at_caracas` formateado `UTC-4`.
- **RN-07 Una sola vez:** Tras aceptar, se invalida la query del comercio, se cierra el modal y se elimina `aceptar_terminos` de la URL (`history.replaceState`). Además se guarda `encatia_terms_accepted_{businessId}` en `localStorage` como atajo para no re-consultar.

## 3. Contratos de Datos
```ts
// src/domain/types.ts
export interface BusinessTermsAcceptance {
  accepted: true;
  accepted_at: string;          // ISO timestamptz
  accepted_at_caracas: string;  // 'YYYY-MM-DD HH:mm:ss-04:00'
  terms_version: string;        // '2026-11'
  terms_url: string;            // 'https://{dominio_zona}/terminos'
  terms_snapshot: string[];     // títulos/cláusulas aceptadas
  device_id?: string;
  user_agent?: string;
  source: 'whatsapp_link';
}
export interface BusinessMetadata {
  terms_acceptance?: BusinessTermsAcceptance;
  [key: string]: unknown;
}
// Business += metadata?: BusinessMetadata;

// Repositorio
acceptBusinessTerms(input: {
  businessId: string;
  termsVersion: string;
  termsSnapshot: string[];
  termsUrl: string;
  deviceId?: string;
  userAgent?: string;
}): Promise<BusinessTermsAcceptance>;
```

## 4. Base de Datos (migración `YYYYMMDDHHMMSS_business_metadata_terms_acceptance.sql`)
- `ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;`
- Índice parcial `idx_businesses_terms_accepted` sobre `(metadata->'terms_acceptance'->>'accepted_at')`.
- Función `public.accept_business_terms_rpc(...) RETURNS jsonb` (`SECURITY DEFINER`, `SET search_path = public`), `GRANT EXECUTE` a `anon, authenticated`.
- `UPDATE public.message_templates` para las plantillas afectadas (añadir `{{url_demo_aipos}}`, `{{dominio_zona}}` y `available_variables`) solo si `is_customized = false` (no pisar ediciones del admin).
- `NOTIFY pgrst, 'reload schema';` · Ejecutar en Linveo `esmasbarato-postgis` / DB `esmasbarato`.

## 5. UI
- **`TermsAcceptanceGate.tsx`** (`src/features/legal/`): montado en `AppShell`, lee `useSearchParams`, resuelve el comercio y muestra el modal (`Dialog` existente, tokens semánticos Tailwind, cláusulas resumidas, checkbox *"He leído y acepto"* obligatorio antes de habilitar **Aceptar**).
- **`MessagingTemplatesPanel`:** muestra las nuevas variables `{{url_demo_aipos}}` y `{{dominio_zona}}` en el insertador y en la vista previa de ejemplo.

## 6. Criterios de Aceptación (Vitest)
1. `renderProgrammedMessage('scanner_prospect_approved')` contiene `https://aipossuite.com/aipos-express` y `encatia.esmasbarato.com` y no contiene `enCatia (esmasbarato.com)`.
2. `buildMerchantLinks(business, zone)` genera `https://encatia.esmasbarato.com/comercio/{slug}?aceptar_terminos=1`.
3. Abrir `/comercio/:slug?aceptar_terminos=1` con comercio sin aceptación → muestra modal; al aceptar llama `acceptBusinessTerms` y el modal desaparece.
4. Abrir de nuevo con `metadata.terms_acceptance.accepted_at` presente → **no** muestra modal.
5. Sin el parámetro → nunca muestra el modal.
6. Compuerta QA: `tsc --noEmit`, `oxlint src`, `vitest run`, `npm run build` en verde.
