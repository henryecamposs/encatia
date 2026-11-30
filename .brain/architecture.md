# Arquitectura del Proyecto — `enCatia`

- **Stack:** React 19 + TypeScript Strict + Vite 6 + Tailwind CSS v4 + React Router v7.
- **Estado:** `@tanstack/react-query` (datos de servidor/repositorio) + `zustand` (`useAppStore`: tema Light/Dark, filtros globales, sesión merchant por PIN, sesión admin, estado del `ChatDrawer` y modal AIPOS Express).
- **Formularios y Tablas:** `react-hook-form` + `zod` + `@tanstack/react-table` (`DataTable` reutilizable con paginación, búsqueda y menú `MoreVertical`).
- **Capa de Datos Dual (`EnCatiaRepository`):**
  - `DemoLocalRepository`: Semilla interactiva con 12 comercios reales de Catia en `localStorage` y recuperación automática ante corrupción JSON.
  - `SupabaseRepository`: PostgreSQL + RLS + Realtime + RPCs atómicos (`supabase/migrations/20261129193752_encatia_core_schema.sql`).
- **Zona Horaria:** Estrictamente `America/Caracas` (`UTC-4`) en `src/domain/time-caracas.ts`.
- **Identidad Visual:** Logo v2 SVG (`src/components/brand/EnCatiaLogo.tsx`) y tokens semánticos en `src/index.css` (Concreto Mira `#E3E6EA`, Asfalto `#121417`, Naranja dPana `#FF5C33`, Rojo Agresivo `#D90429`, Verde Activo `#10B981`).
