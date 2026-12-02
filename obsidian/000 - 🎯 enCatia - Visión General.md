---
title: 🎯 Visión General de enCatia
project: enCatia
prefix: "295"
version: "0.9.1"
updated: "2026-12-01 21:23:03-04:00"
tags: [visión-general, moc, base-conocimiento, encatia, esmasbarato]
status: activo
type: moc
---

# 🎯 Visión General — enCatia / Hub `esmasbarato.com`

## 📌 Información Extraída del Repositorio, Entorno (`.env`) y Cerebro (`.brain/`)
- **Tipo de Proyecto:** Frontend Web SPA (Vite 6 + React 19 + TypeScript Strict + Tailwind CSS v4) + Pack Full-Stack Propio en VPS Linveo (PostgreSQL 17 + PostGIS 3.5 + PostgREST + GoTrue + Redis 7 + Garage S3 + Fastify Media WebP + Geo-Scanner BullMQ/Python).
- **Versión Release:** `0.9.1` (`package.json`: `encatia@0.1.0`)
- **Repositorio Remoto:** https://github.com/henryecamposs/encatia.git
- **Entorno / Despliegue:** https://esmasbarato.com / https://encatia.esmasbarato.com / https://api.esmasbarato.com
- **Especificaciones SDD Registradas (11):** `specs/03-geo-scanner-pipeline.spec.md`, `specs/04-engagement-reclamo-y-mejoras-admin.spec.md`, `specs/05-linveo-fullstack-garage-s3.spec.md`, `specs/06-registro-administrador-db.spec.md`, `specs/06-seo-hiperlocal-biblioteca-venezuela-gbp.spec.md`, `specs/07-google-business-reviews-y-datos-completos.spec.md`, `specs/07-registro-comerciante-turnstile-recuperacion.spec.md`, `specs/08-edicion-prospecto-y-datos-completos.spec.md`, `specs/hub-multizona-v2.spec.md`, `specs/mvp-encatia.spec.md`, `specs/paginacion-seccion-gratuitos.spec.md`
- **Migraciones SQL PostGIS (11):** `20261129193752_encatia_core_schema.sql`, `20261130085000_hub_multizona_v2.sql`, `20261201095652_geo_scanner_schema.sql`, `20261201180630_engagement_leads_owner_socials.sql`, `20261201190300_geo_anchors_landmark_block.sql`, `20261201192500_linveo_fullstack_rls_and_pin_rpcs.sql`, `20261202004800_admin_registration_rpc.sql`, `20261202010000_merchants_table_and_recovery_rpcs.sql`, `20261202090500_blocks_100m_and_scan_history.sql`, `20261202093000_google_business_reviews_and_full_data.sql`, `20261202093500_seo_national_geo_library_and_gbp.sql`

### 🗺️ Mapa del Conocimiento (MOC)
- [[100 - 🎯 enCatia - Configuración y Entorno (.env)|⚙️ 100 - Configuración y Entorno (.env)]]
- [[200 - 🎯 enCatia - Integración de IA (Generative AI)|🤖 200 - Integración de IA (Generative AI)]]
- [[300 - 🎯 enCatia - Referencia de Endpoints y Uso|📡 300 - Referencia de Endpoints y Uso]]
- [[400 - 🎯 enCatia - Historial de Cambios y Relaciones|📜 400 - Historial de Cambios y Relaciones]]
- [[500 - 🎯 enCatia - Stack Tecnológico y Arquitectura|🏛️ 500 - Stack Tecnológico y Arquitectura]]
- [[600 - 🎯 enCatia - Estrategias Avanzadas y Patrones|⚡ 600 - Estrategias Avanzadas y Patrones]]
- [[700 - 🎯 enCatia - Conocimientos Adicionales y Guías|📖 700 - Conocimientos Adicionales y Guías]]
- [[800 - 🎯 enCatia - Puntos Claves y Buenas Prácticas|💡 800 - Puntos Claves y Buenas Prácticas]]
- [[900 - 🎯 enCatia - Recomendaciones y Pruebas de QA|🧪 900 - Recomendaciones y Pruebas de QA]]
- [[1000 - 🎯 enCatia - Notas Personales y Tareas|📝 1000 - Notas Personales y Tareas]]

---

## 🤖 Análisis y Recomendaciones de la IA (Tech Lead Assessment)
- **Madurez Arquitectónica:** `enCatia` evolucionó de un MVP local en Catia a un **Hub Multi-Tenant nacional** (`esmasbarato.com`) completamente autónomo de Supabase Cloud, aislando su stack de datos, medios S3 WebP y escáner geográfico en `/opt/esmasbarato-stack/` sobre el VPS Linveo.
- **Coherencia Dual Demo ↔ Producción:** La interfaz `EnCatiaRepository` permite operar el 100% de la plataforma en modo offline con semilla realista (ideal para pruebas y demos de calle) y cambiar a producción únicamente mediante variables de entorno.
- **Siguiente Hito Crítico:** Aprovisionar físicamente `/opt/esmasbarato-stack/` en Linveo (`50.114.206.105`), validar TLS/DNS en Cloudflare para `api.esmasbarato.com` y correr el piloto real de `1 km²` en Pérez Bonalde / Plaza Sucre.
