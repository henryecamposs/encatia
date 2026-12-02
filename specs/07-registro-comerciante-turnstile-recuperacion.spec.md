# Spec 07 — Registro de Comerciantes por Zona (sin Auth), Cloudflare Turnstile y Recuperación PIN / Admin

> **Fecha y hora:** 2026-12-02 01:00:00-04:00 (`America/Caracas`)

## 1. Reglas de Negocio
1. **Tabla `public.merchants` (sin `auth.users`):**
   - Cada comerciante se registra directamente en la tabla `public.merchants` de PostgreSQL enlazado a su `zone_id` y `state_id`, con `whatsapp_phone` normalizado (`58...`) único y `merchant_pin` de 4 dígitos.
   - `public.businesses.merchant_id` referencia a `public.merchants(id)`.
2. **Registro Simplificado por Zona en `/publicar`:**
   - El comerciante elige o confirma su **Zona** (y sector dinámico de esa zona), completa sus datos básicos sin crear cuenta de correo/contraseña en Auth, y valida **Cloudflare Turnstile**.
   - Se mantiene el periodo de gracia de 3 días (`trial_expires_at`), métodos de pago y generación de PIN rápido.
3. **Validador Anti-Bot Cloudflare Turnstile:**
   - Todo formulario público de alta o recuperación (`Publicar comercio`, `Recuperar PIN`, `Recuperar Admin`) incluye el widget Turnstile (`sitekey` pública) y verifica el token en el servidor (`https://challenges.cloudflare.com/turnstile/v0/siteverify`) antes de mutar la base de datos.
4. **Recuperación de PIN de Comerciante (`/mi-negocio`):**
   - Permite ingresar WhatsApp registrado + Turnstile, valida coincidencia en `merchants` / `businesses`, rota/actualiza el PIN de 4 dígitos y permite acceso inmediato.
5. **Recuperación de Usuario Admin (`/admin`):**
   - Permite ingresar correo Admin + Clave Maestra de Autorización + nueva contraseña + Turnstile, actualizando la contraseña en `auth.users` (GoTrue Admin API) y ofreciendo respaldo `.txt` en la PC.
