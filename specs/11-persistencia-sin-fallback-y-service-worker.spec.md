# Spec 11 — Eliminación Total de Data Semilla/Fallbacks, Persistencia Real (5 min / 24 h) y Service Worker

**Fecha y hora:** 2026-12-02 18:47:00-04:00 (`America/Caracas`, `UTC-4`)  
**Estado:** Completada y verificada en verde (`Fase 5 — Consolidación de Memoria`)  
**Proyecto:** `enCatia` / Hub Nacional `esmasbarato.com`

---

## 1. Diagnóstico de Causa Raíz (Por qué el móvil cargaba versión vieja y datos semilla)

1. **`DemoLocalRepository` empaquetado en producción (`src/data/queries.ts` + `supabase-client.ts`):**
   - `src/data/queries.ts` importaba directamente `DemoLocalRepository`, `seed-catia.ts` y `seed-geo-scanner.ts`. Al compilar, cadenas como `"Barbería El Bulevar"` y `"MODO SEMILLA CATIA"` quedaban dentro de `dist/assets/*.js`.
   - En compilaciones sin `.env.local` (ej. despliegue desde Git sin variables en Cloudflare Pages), `hasSupabaseEnv()` devolvía `false` y activaba silenciosamente `DemoLocalRepository` en lugar de fallar o conectar al backend real.
2. **Fallbacks ocultos en `SupabaseRepository` (`src/data/supabase-repository.ts`) y componentes UI:**
   - `listGeoStates()`, `listZones()`, `listGeoSectors()` y `listMessageTemplates()` devolvían constantes estáticas (`DEFAULT_GEO_STATES`, `DEFAULT_ZONES`, `DEFAULT_GEO_SECTORS`, `DEFAULT_MESSAGE_TEMPLATES`) si la API respondía con error o vacío, ocultando fallas reales de conexión o migración.
   - `useAppStore.ts` contenía `DEFAULT_NOTIFICATIONS` con comercios demo ficticios y varios componentes usaban `= DEFAULT_ZONES[0]!` como valor por defecto.
3. **Ausencia de `public/_headers` y Service Worker (`public/sw.js`):**
   - Sin cabecera `Cache-Control: no-cache, no-store, must-revalidate` en `index.html` ni Service Worker con `Network-First` para navegación y limpieza de cachés antiguos, los navegadores móviles retenían el `index.html` viejo apuntando a chunks antiguos.

---

## 2. Reglas de Negocio y Arquitectura de Caché / Persistencia

### 2.1. Cero Data Semilla y Cero Fallbacks en Producción
1. **Desacoplamiento absoluto de `DemoLocalRepository`:**
   - `src/data/queries.ts` **nunca** importará `demo-repository.ts`, `seed-catia.ts` ni `seed-geo-scanner.ts`.
   - En pruebas unitarias (`Vitest` en `src/test/setup.ts`), el repositorio in-memory de test se inyectará únicamente mediante un registro global exclusivo de entorno de pruebas (`globalThis.__ENCATIA_TEST_REPOSITORY_FACTORY__`), de manera que el bundle de producción (`vite build`) contenga **0 bytes** de datos semilla.
2. **Conexión estricta a Producción (`src/data/supabase-client.ts`):**
   - `getApiBaseUrl()` usa `VITE_ESMASBARATO_API_URL` (o `https://api.esmasbarato.com` por defecto en producción).
   - Se elimina el modo `'demo'` silencioso en navegador. Si falta `VITE_ESMASBARATO_ANON_KEY`, se lanza un error explícito visible en pantalla (`Configuración de API incompleta`) en lugar de mostrar datos falsos.
   - Adicionalmente se configura `.env.production` (o variables de build) con la URL de producción para builds continuos.
3. **Eliminación de todos los fallbacks en `SupabaseRepository` y UI:**
   - `listGeoStates`, `listZones`, `listGeoSectors`, `listMessageTemplates`, `listScanJobs`, `listBusinessReviews`, `listCapturedLeads`, `listOutboundMessageLogs`, `listMessageQueue`, `logOutboundMessage`, `captureLead` propagan errores reales (`throw new Error(...)`) o retornan el resultado real de PostgreSQL (`[]` si la tabla está vacía), **sin devolver `DEFAULT_*` ni objetos falsos**.
   - Se eliminan `DEFAULT_NOTIFICATIONS` demo de `useAppStore.ts`, la cinta `MODO SEMILLA CATIA` en `AppShell.tsx`, los botones de demo 1-clic en `MerchantDashboardPage.tsx` y `AdminAccessGate.tsx`, y los valores `= DEFAULT_ZONES[0]!` en componentes productivos (usando estados reales de carga/error hasta que el API responda).
   - En el arranque (`src/main.tsx`), se purgan automáticamente las llaves de demostración viejas (`encatia_demo_db_v1`) y cualquier notificación demo residual de `localStorage`.

### 2.2. Persistencia Real de Datos (Frescura 5 min · Retención 24 h)
- **`src/data/query-persister.ts` + `src/App.tsx`:**
  - `QueryClient` configurado con:
    - `staleTime: 5 * 60 * 1000` (**5 minutos**): toda consulta en memoria/caché expira su frescura a los 5 minutos y se revalida contra `https://api.esmasbarato.com`.
    - `gcTime: 24 * 60 * 60 * 1000` (**24 horas**): retención máxima de datos reales en memoria y persistencia.
    - `refetchOnWindowFocus: true` y `refetchOnReconnect: true`.
  - Persistencia en `localStorage` (`encatia_rq_cache_v2`) versionada por `BUILD_ID` (`__APP_BUILD_ID__`) con TTL máximo de **24 horas**:
    - Al iniciar la app, si hay datos reales guardados hace menos de `24h` (y del mismo `BUILD_ID`), se hidratan de inmediato mientras React Query refresca en segundo plano todo lo que supere los `5 minutos`.
    - Cualquier dato con más de `24h` o de una versión anterior de la app se descarta automáticamente.

### 2.3. Service Worker (`public/sw.js`) + Registro en Cliente (`src/sw-register.ts`) + `public/_headers`
- **`public/sw.js`** (versionado con `__APP_BUILD_ID__` inyectado o generado en build/plugin de Vite):
  1. **Activación inmediata y limpieza de versiones viejas:** `self.skipWaiting()` en `install`, `self.clients.claim()` en `activate`, borrando todo caché de versiones anteriores (`encatia-*`).
  2. **Navegación HTML (`/`, `/comercio/*`, `/admin`, `/mi-negocio`, `/explorar`, `index.html`):**
     - Estrategia **Network-First** (`cache: 'no-store'` hacia la red; solo si no hay red usa caché HTML reciente ≤ 5 min) para que el móvil siempre reciba la versión más reciente de la aplicación.
  3. **Assets estáticos versionados (`/assets/*.js`, `/assets/*.css`, fuentes):**
     - **Cache-First** (asociado al `APP_VERSION` actual; al cambiar de deploy se limpia en `activate`).
  4. **Imágenes (`https://api.esmasbarato.com/media/*`, `.webp`, `.png`, `.jpg`, `.jpeg`, `.svg`, `.ico`):**
     - **Cache-First** con TTL mínimo de **24 horas** (hasta **7 días** para `/media/` inmutables, **24 horas** mínimo para cualquier otra imagen) usando marca temporal `x-sw-cached-at` y limpieza automática de entradas expiradas.
  5. **Datos API GET (`https://api.esmasbarato.com/rest/v1/*`):**
     - **Cache-First con frescura de 5 minutos y retención de 24 horas**:
       - Edad `< 5 min` → devuelve respuesta cacheada inmediatamente (`Cache-First`).
       - Edad entre `5 min` y `24 h` → devuelve respuesta cacheada inmediatamente y dispara actualización en segundo plano (`revalidate`) para mantener la información al día.
       - Edad `> 24 h` → descarta caché y obtiene datos frescos de la red.
     - **Invalidación instantánea tras escrituras:** Cualquier petición `POST`, `PATCH`, `PUT`, `DELETE` o `/rpc/` hacia el API, o mensaje `INVALIDATE_API_CACHE` enviado desde `queries.ts` tras una mutación, limpia la caché de datos API del Service Worker para que los cambios se reflejen de inmediato.
     - Nunca cachea endpoints de autenticación (`/auth/v1/*`) ni encabezados privados.
- **`src/sw-register.ts`:**
  - Registra `/sw.js` en producción (`updateViaCache: 'none'`), revisa actualizaciones al volver a primer plano (`visibilitychange`), envía `SKIP_WAITING` y recarga automáticamente la pestaña cuando cambia el controlador (`controllerchange`) para que el móvil nunca se quede en la app vieja.
- **`public/_headers`:**
  - Garantiza en Cloudflare Pages `Cache-Control: no-cache, no-store, must-revalidate` en `/index.html`, `/sw.js` y `/manifest.webmanifest`, y `public, max-age=31536000, immutable` en `/assets/*`.

---

## 3. Criterios de Aceptación Verificables

1. `npm run build` produce un bundle `dist/` con **0 referencias** a `MODO SEMILLA CATIA`, `Barbería El Bulevar`, `DemoLocalRepository` ni `seed-catia`.
2. En modo producción, `SupabaseRepository` nunca retorna `DEFAULT_GEO_STATES`, `DEFAULT_ZONES`, `DEFAULT_GEO_SECTORS` ni `DEFAULT_MESSAGE_TEMPLATES` ante errores; propaga el error o muestra los datos reales de la BD.
3. Existen `public/sw.js` (con estrategias diferenciadas: Network-First HTML, Cache-First ≥ 24h imágenes, Cache-First 5m fresco / 24h retención para datos API + invalidación en mutaciones), `src/sw-register.ts`, `src/data/query-persister.ts` y `public/_headers`.
4. `npx tsc --noEmit`, `npx oxlint src`, `npx vitest run` (incluyendo pruebas del persister TTL 5m/24h, `supabase-repository` sin fallbacks y validación del Service Worker) y `npm run build` pasan 100% en verde.
