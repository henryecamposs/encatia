# Roadmap — `enCatia`

## Fase 1 — MVP Completo (Completada · 2026-11-29)
- [x] Análisis de mercado hiperlocal en Catia, marca `enCatia`, Logo v2 Light/Dark y prototipo visual.
- [x] Especificación SDD (`specs/mvp-encatia.spec.md`) y Plan de Implementación (`docs/superpowers/plans/2026-11-29-mvp-encatia.md`).
- [x] Dominio puro, hora `America/Caracas` (`UTC-4`), ranking de ofertas y compresión WebP.
- [x] Capa dual Semilla Catia (12 locales) + Supabase Repository + Migración SQL RLS.
- [x] Portal Público (`/` · `/comercio/:slug` · `/publicar`) + Chat Directo Híbrido trazable.
- [x] Panel Comerciante (`/mi-negocio` con PIN rápido) + Panel Admin de Campo (`/admin` + Sticker QR + Leads AIPOS Express).
- [x] Suite de 20 pruebas (`Vitest`), `tsc --noEmit`, `oxlint` y `vite build` en verde.

## Fase 2 — Piloto Real en Catia & Producción Supabase (Siguiente)
- [ ] Crear proyecto Supabase productivo y aplicar `supabase/migrations/20261129193752_encatia_core_schema.sql` + bucket `encatia-media`.
- [ ] Subir fotos a Supabase Storage (actualmente dataUrl WebP optimizado en demo) y habilitar suscripción Realtime en `ChatDrawer` y `/mi-negocio`.
- [ ] Configurar dominio `encatia.com` / `encatia.com.ve` y despliegue en Cloudflare Pages / Linveo VPS.
- [ ] Afiliar primeros 100–150 comercios semilla en Bulevar de Catia, Pérez Bonalde y Los Flores con Sticker QR físico.

## Fase 3 — Crecimiento & Integración Profunda con AIPOS Express
- [ ] Búsqueda inversa (*"Necesito un presupuesto"* con alerta a técnicos verificados del sector).
- [ ] Sincronización en 1 clic de catálogo/ofertas desde **AIPOS Express** hacia `enCatia`.
- [ ] Expansión multi-zona bajo arquitectura `en[Zona]` (`enPetare`, `enLaGuaira`, `enElValle`).
