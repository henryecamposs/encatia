---
title: 🤖 Integración de IA (Generative AI)
project: enCatia
updated: "2026-12-01 21:23:03-04:00"
tags: [ia, sdd, agentes, automatización, geo-scanner]
type: documentación-ia
---

# 🤖 Integración de IA y Automatización del Ciclo SDD

## 📌 Información Extraída del Repositorio, Entorno (`.env`) y Cerebro (`.brain/`)
- **En Tiempo de Ejecución (Runtime):** El repositorio `enCatia` **no depende de llamadas pagas a LLMs en el frontend** para mantener latencia mínima y costo cero por consulta en móviles de Caracas. La inteligencia de prospección comercial se ejecuta en `services/geo-scanner/enricher/` (Python FastAPI + `crawl4ai` + `instaloader` + diccionario comercial venezolano de señales `Cashea`, `Krece`, `Pago Móvil`, `Delivery`, `2x1` y Lead Scoring `Tier A/B/C`).
- **En Tiempo de Desarrollo (Metodología SDD & Skills):**
  - Skill dedicada del proyecto: `.agents/skills/escaner-comercial-venezuela/SKILL.md`.
  - Especificaciones SDD persistidas en `specs/`:
    - `specs/03-geo-scanner-pipeline.spec.md`
    - `specs/04-engagement-reclamo-y-mejoras-admin.spec.md`
    - `specs/05-linveo-fullstack-garage-s3.spec.md`
    - `specs/06-registro-administrador-db.spec.md`
    - `specs/06-seo-hiperlocal-biblioteca-venezuela-gbp.spec.md`
    - `specs/07-google-business-reviews-y-datos-completos.spec.md`
    - `specs/07-registro-comerciante-turnstile-recuperacion.spec.md`
    - `specs/08-edicion-prospecto-y-datos-completos.spec.md`
    - `specs/hub-multizona-v2.spec.md`
    - `specs/mvp-encatia.spec.md`
    - `specs/paginacion-seccion-gratuitos.spec.md`
  - Bucle autónomo de calidad con `oxlint` + `tsc --noEmit` + `vitest run` y sincronización automática con `.brain/` y Obsidian.

---

## 🤖 Análisis y Recomendaciones de la IA (Tech Lead Assessment)
- **Decisiones de Costo-Beneficio:** Evitar APIs de LLM en el portal público garantiza previsibilidad financiera y respuestas instantáneas. Cuando se incorpore la **Fase 3** (búsqueda inversa *"Necesito un presupuesto"* o normalización semántica de catálogos desde fotos), se recomienda aislar las llamadas de IA detrás de un worker asíncrono en `services/` con cuota en Redis.
- **Calidad del Enricher Comercial:** El diccionario venezolano y la caché Redis de 30 días evitan bloqueos de scraping y reducen consultas repetidas a Instagram/sitios externos.
