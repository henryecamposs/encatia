# Spec 30: Módulo de Publicidades (Hero Carrusel, Banners Inline en Otros Negocios, Base de Datos y Admin Ads)

- **Fecha y hora:** 2026-12-19 07:55:00-04:00 (America/Caracas)
- **Estado:** Aprobado para implementación inmediata

## 1. Reglas de Negocio
1. **Navegación Inferior Móvil (`AppShell.tsx`):**
   - Se elimina el botón `Avisos` (notificaciones) de la barra inferior móvil (manteniendo la campana en el header superior).
   - En su lugar se coloca el botón `Ofertas`, que navega a `/` y desplaza/enfoca la sección `#ofertas-cerca`.
2. **Reorganización de Exploración y Títulos (`HomePage.tsx`):**
   - Se elimina el texto/título `"Explora por categoría"`.
   - El encabezado principal `"NEGOCIOS RECOMENDADOS"` (junto con `Mapa y sectores`) se muestra **encima** de la fila de íconos de categoría.
   - La línea de cantidad de comercios encontrados (`Mostrando X de Y locales...` / `X comercios en BD` / `X ubicados con filtro`) se muestra **debajo** de la fila de íconos de categoría.
3. **Hero Carrusel de Publicidades (`AdHeroCarousel.tsx`):**
   - Se muestra tanto en móvil como en web sobre el directorio principal (`HomePage.tsx`), rotando automáticamente según `display_duration_sec` de cada campaña activa con `placement` `'hero'` o `'both'`.
   - Usa `mobile_banner_url` en viewport móvil (`< sm`) y `web_banner_url` en viewport escritorio (`sm:+`).
   - Al hacer clic, registra el clic y navega directamente a `/comercio/:business_slug` (o `target_url` si existe).
4. **Publicidad Inline en `Otros negocios` (`HomePage.tsx` y `ExploreVenezuelaPage.tsx`):**
   - Dentro del listado de otros negocios (`Sin confirmar`), cada intervalo aleatorio determinístico entre **10 y 15** fichas se intercala un banner publicitario horizontal (`placement` `'inline'` o `'both'`).
   - Al darle clic, navega al comercio anunciante (`/comercio/:business_slug`) y registra métrica de clic.
5. **Módulo Administrativo de Publicidades (`AdsManagerPanel.tsx`) & Base de Datos:**
   - Nueva pestaña `Publicidad` en `/admin` para crear, editar, pausar/activar, eliminar y monitorear campañas: comercio origen, zona, título, subtítulo, CTA, ubicación (`hero | inline | both`), banner móvil, banner web, tiempo de muestra en segundos (`display_duration_sec`), fecha inicio/fin, costo en USD (`cost_usd`), estado de cobro (`paid | pending | courtesy | expired`), prioridad (`priority_weight`), categoría objetivo opcional y notas.
   - Migración SQL `20261219075500_publicidades_ads_module.sql` con tabla `public.publicidades`, RLS admin, RPC atómico de impresiones/clics y **20 publicidades semilla** de Catia + imágenes semilla en `public/ads/`.
