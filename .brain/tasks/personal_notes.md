# Notas Personales y Deuda Técnica — `enCatia` / Hub `esmasbarato.com`

> **Última actualización:** `2026-12-01` (`America/Caracas`, `UTC-4`)

## Observaciones del Proyecto
- **Independencia Total de Infraestructura:** Toda la capa de persistencia, autenticación, storage S3 WebP y escáner comercial corre en el VPS Linveo (`50.114.206.105`) dentro de `/opt/esmasbarato-stack/` sin dependencias de Supabase Cloud y 100% aislado de `/opt/aipos-stack/`.
- **Frontend en Cloudflare Pages:** El frontend SPA (`Vite + React 19`) se publica automáticamente desde `origin main` y resuelve el tenant por hostname (`esmasbarato.com`, `encaracas.esmasbarato.com`, `encatia.esmasbarato.com`).
- **Compatibilidad Dual:** Mantener siempre `DemoLocalRepository` sincronizado con `SupabaseRepository` para demos instantáneas en campo y pruebas automatizadas rápidas en Vitest.

## Deuda Técnica Identificada
1. **Tamaño del Chunk Principal (`dist/assets/index-*.js` ≈ `645 kB` / `169 kB` gzip):** Separar rutas pesadas (`/admin`, `/mi-negocio`) con `React.lazy` + `Suspense` para mejorar aún más el primer render en redes móviles de Caracas.
2. **Puesta en Marcha Física en VPS Linveo:** Falta ejecutar el aprovisionamiento inicial en `50.114.206.105` (`/opt/esmasbarato-stack/`), configurar los DNS `api.esmasbarato.com` y wildcards en Cloudflare, y correr el piloto real de `1 km²` en Pérez Bonalde / Plaza Sucre.
3. **Pruebas de Integración de Microservicios:** Incorporar suite automatizada para `services/media-storage/` (Fastify + `sharp`) y `services/geo-scanner/orchestrator/` (BullMQ) dentro del CI.
