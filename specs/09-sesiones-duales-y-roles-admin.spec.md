# Spec 09 — Registro Obligatorio de Comerciante, Sesiones Duales, Cierre de Sesión y Roles de Admin

**Fecha:** 2026-12-02 (`America/Caracas`, `UTC-4`)  
**Estado:** Pendiente de aprobación explícita del usuario (`Fase 1 — SDD`)

---

## 1. Reglas de Negocio

1. **Corrección en "Mi Vitrina" (`/mi-negocio` → `ShowcaseForm.tsx`):**
   - Asegurar que al entrar a **Mi Vitrina**, los cambios de nombre, slogan, categoría, sector, mapa, tags, fotos, horario, métodos de pago, catálogo de servicios y visibilidad pública se guarden sin fallos tanto en modo producción (PostgREST/Linveo) como en modo local, mostrando feedback explícito ante cualquier error de validación o de red.
2. **Registro Obligatorio de Usuario al Crear la Primera Publicación (`/publicar`):**
   - En `/publicar` (`PublishBusinessPage.tsx`), la sección de **Cuenta de Acceso (Usuario Comerciante)** pasa a ser **obligatoria** en el primer registro:
     - **Usuario / WhatsApp principal** (requerido y único)
     - **Nombre del titular / encargado** (requerido)
     - **PIN / Clave de acceso de 4 dígitos** (obligatorio, sin generación silenciosa vacía) + confirmación o visibilidad toggle, para que el comerciante pueda iniciar sesión en **`/mi-negocio`** en el futuro, crear nuevas publicaciones/ofertas y modificar su vitrina.
   - Al completar la primera publicación, se inicia automáticamente la sesión de comerciante (`merchantSession`).
3. **Sesiones Duales Concurrentes + "Cerrar Sesión" en Menú Desplegable (`AppShell.tsx`):**
   - Un mismo equipo/navegador puede mantener **dos sesiones activas al mismo tiempo** de forma independiente:
     1. **Sesión Comerciante (`merchantSession`)** — para gestionar `/mi-negocio` y publicaciones propias.
     2. **Sesión Admin (`adminAuthenticated` + `adminRole`)** — para gestionar `/admin`.
   - En el **menú desplegable superior derecho (`☰` en `AppShell.tsx`)**, cuando exista al menos una sesión iniciada, se muestra el bloque **"Sesiones activas"** con botones independientes de **"Cerrar sesión"** para cada sesión activa (`Cerrar sesión Comerciante` y/o `Cerrar sesión Admin`), además de **"Cerrar todas las sesiones"**.
4. **Diálogo de Tipo de Admin y Registro de Cargadores de Datos en `/admin` (`AdminAccessGate.tsx` & `AdminPage.tsx`):**
   - Al ingresar a **Admin de Campo** (o al cambiar de modo en `/admin`), se muestra un diálogo/selector claro de **Tipo de Administrador**:
     - **`Administrador Maestro`** (*Parametrizador del Sistema*): Acceso total a todas las pestañas (`Comercios`, `Moderación`, `Maestro de Zonas`, `Búsqueda & Prospectos`, `SEO & Google Business`, `Registro en Calle`, `Stickers QR`, `AIPOS Leads` y gestión de usuarios).
     - **`Cargador de Datos`** (*Operador de Campo / Carga Manual*): Rol especializado para personal que carga comercios y referencias manualmente. Solo tiene acceso operativo a **`Registro en Calle`**, **`Búsqueda & Prospectos`** (ver/completar datos/referencias), **`Comercios`** (solo carga/edición básica) y **`Stickers QR`**, ocultando/bloqueando las pestañas de parametrización global (`Maestro de Zonas`, `SEO & Google Business`, `Moderación`, `AIPOS Leads` y configuración de planes/pagos).
   - **Registro de Cargadores de Datos por Email:**
     - Desde el botón/modal de registro de usuarios en `/admin` (exclusivo de **Administrador Maestro**), se permite registrar nuevos usuarios con selector de rol (**`Administrador Maestro`** o **`Cargador de Datos`**), indicando **Nombre completo**, **Correo electrónico**, **Contraseña (mín. 8 caracteres)** y **Clave Maestra de Autorización** (`GoTrue` + `user_metadata.role = 'data_loader' | 'super_admin'`).

---

## 2. Contratos de Datos / Interfaces TypeScript

```ts
export type AdminRole = 'super_admin' | 'data_loader';

export interface AdminSessionInfo {
  authenticated: boolean;
  role: AdminRole;
  email?: string;
  fullName?: string;
}
```

- `useAppStore` (`src/store/useAppStore.ts`):
  - Mantiene `merchantSession: MerchantSession | null` y `adminSession: AdminSessionInfo` (`adminAuthenticated` derivado o sincronizado para compatibilidad con tests).
  - Acciones `logoutMerchant()`, `logoutAdmin()`, `logoutAllSessions()`.

---

## 3. Endpoints / Persistencia Esperada

1. **GoTrue + RPC en `public-routes.ts` / Supabase (`registerAdminUser`):**
   - `POST /public/admin/register` (o RPC existente `create_admin_user`) acepta `role: 'super_admin' | 'data_loader'` y `full_name`, guardándolos en `raw_user_meta_data` de `auth.users` para que al iniciar sesión el frontend lea `user.user_metadata.role` (por defecto `'super_admin'` para admins existentes).
2. **`quickFieldBusinessSchema` (`src/domain/schemas.ts`):**
   - En el flujo `/publicar`, validar que `merchant_pin` sea obligatorio (exactamente 4 dígitos numéricos) y `owner_name` obligatorio al crear la primera publicación.

---

## 4. Componentes y UI

1. **`src/components/layout/AppShell.tsx`**: Bloque de sesiones activas + botones **"Cerrar sesión"** en el menú desplegable `☰`.
2. **`src/features/admin/AdminAccessGate.tsx`**: Diálogo/selector visual de tipo de acceso (**`Administrador Maestro`** vs **`Cargador de Datos`**) al entrar y en el formulario de registro de **`Cargador de Datos`** con email.
3. **`src/features/admin/AdminPage.tsx`**: Filtrado de pestañas y acciones según `adminRole` (`super_admin` vs `data_loader`).
4. **`src/features/onboarding/PublishBusinessPage.tsx`**: Bloque obligatorio de registro de usuario comerciante (Nombre + WhatsApp + PIN de 4 dígitos obligatorio) en la primera publicación.
5. **`src/features/merchant/ShowcaseForm.tsx`**: Revisión y corrección de guardado/errores en **Mi Vitrina**.
