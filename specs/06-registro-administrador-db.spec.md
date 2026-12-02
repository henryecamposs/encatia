# Spec 06 — Registro de Administradores en Base de Datos y Guardado en PC

> **Fecha y hora:** 2026-12-02 00:48:00-04:00 (`America/Caracas`)

## 1. Reglas de Negocio
1. **Persistencia Real en Base de Datos (`auth.users` + `public.profiles`):**
   - Todo administrador nuevo se registra en GoTrue (`auth.users`) y se promueve en `public.profiles` con `role = 'admin'`, `full_name` y `phone`.
2. **Control de Seguridad (`promote_registered_admin_rpc`):**
   - Solo se permite asignar `role = 'admin'` si:
     - Quien ejecuta ya es administrador autenticado (`public.is_encatia_admin()`), **o**
     - Presenta la **Clave Maestra de Registro Admin** verificada en PostgreSQL vía `pgcrypto` (`crypt(...)`), **o**
     - No existe ningún administrador previo en `public.profiles`.
3. **Guardado de Credenciales en PC:**
   - Tanto en el formulario de ingreso/registro de `/admin` como dentro de la consola autenticada, el administrador puede:
     - Recordar su correo en `localStorage` (`Recordar correo en esta PC`).
     - Usar autocompletado estándar del navegador (`autoComplete="email"` / `autoComplete="new-password"`).
     - Descargar un archivo local `admin-esmasbarato-credenciales.txt` generado 100% en el navegador (`Blob`) con sus credenciales, enlace a `/admin` y fecha de creación para resguardar en su PC.
