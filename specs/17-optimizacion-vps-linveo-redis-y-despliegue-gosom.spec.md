# Spec 17 — Optimización del VPS Linveo, Redis Multi-DB Compartido, Nginx Micro-Caching y Despliegue de GOSOM (Spec 16)

> **Fecha de creación:** 2026-12-06 11:12:00-04:00 (America/Caracas)
> **Estado:** Aprobada por instrucción directa del usuario ("haz lo mejor que puedas hacer y lo mas eficiente para mantener el servidor fresco... puedes usar un solo servicio redis divididos en dos proyectos o los que vengan para la memoria cache")
> **Contexto VPS:** Linveo `50.114.206.105` (`6 vCores`, `15 GiB RAM`, `96 GiB NVMe`), operando en paralelo con el stack productivo `AIPOS` (`EL CAMPANARIO DE CATIA, C.A.` activo en vivo).

---

## 1. Principios y Reglas de Negocio

1. **Cero Disrupción a Producción (`AIPOS`):**
   - El stack `aipos-*` atiende ventas POS en tiempo real. Queda estrictamente prohibido reiniciar `aipos-postgres`, `aipos-pgbouncer`, `aipos-redis`, `aipos-garage` o `aipos-gateway` durante horario operativo.
   - Cualquier consolidación futura de `AIPOS` hacia un Redis/Storage unificado se documentará como runbook para ventana nocturna de mantenimiento.
2. **Aislamiento de Recursos por Contenedor (Docker Compose Guardrails):**
   - Todo servicio en `infra/esmasbarato-vps/docker-compose.yml` debe declarar límites estrictos de CPU (`cpus`), memoria (`mem_limit`), `shm_size` (donde aplica Playwright/Chromium o Postgres) y rotación de logs (`json-file`, `10m` × `3`), evitando que un pico de `gosom` (Chromium) o `enricher` sature los `6 vCores` o consuma la RAM de `AIPOS`.
3. **Redis Multi-DB Compartido (`dpana-redis`):**
   - Separación lógica por base de datos dentro de `esmasbarato-redis` (alias de red `dpana-redis` expuesto en la red privada `dpana-shared` y con contraseña opcional vía `SHARED_REDIS_PASSWORD`):
     - `DB 0`: Colas BullMQ y deduplicación del `esmasbarato-orchestrator` (`noeviction` obligatorio para no perder jobs).
     - `DB 1`: Caché HTTP/redes de 30 días de `esmasbarato-enricher` (`REDIS_URL=redis://.../1`, todas las llaves con TTL).
     - `DB 2+`: Reservado para futuros proyectos / `aipos-cache-proxy` al migrar en ventana de mantenimiento.
4. **Nginx Gateway Micro-Caching & Compresión:**
   - Activar compresión `gzip` (JSON, CSS, JS, SVG, XML) en `infra/esmasbarato-vps/nginx/default.conf`.
   - Configurar `proxy_cache_path` (`/var/cache/nginx/postgrest`, `128m`) exclusivamente para lecturas anónimas seguras (`GET/HEAD` en `/rest/v1/rpc/get_public_seo_*`) con TTL corto (`60s`), `proxy_cache_use_stale error timeout updating` y header diagnóstico `X-Cache-Status`.
   - Todo tráfico autenticado, mutaciones (`POST/PUT/PATCH/DELETE`), consultas admin o headers `Cache-Control: no-cache` / `x-bypass-cache` hacen bypass automático para garantizar lecturas inmediatas tras edición en Admin.
   - Elevar `proxy_read_timeout 120s` en `/scanner/v1/` para resolver enlaces largos sin falsos `504`.
5. **Despliegue de Spec 16 + Limpieza Segura:**
   - Aplicar la migración `supabase/migrations/20261206102006_raw_businesses_block_reassignment_and_radius_guard.sql` en `esmasbarato-postgis`.
   - Sincronizar `services/geo-scanner/orchestrator`, `infra/esmasbarato-vps/docker-compose.yml` y `infra/esmasbarato-vps/nginx/default.conf` a `/opt/esmasbarato/`.
   - Reconstruir `esmasbarato-orchestrator` y recrear `esmasbarato-stack` con los nuevos límites.
   - Eliminar únicamente los 4 contenedores huérfanos en estado `Created` (`dokploy.1.*`), sin tocar volúmenes ni servicios activos.
6. **Seguridad de Puertos / Documentación Dokploy:**
   - Documentar el riesgo detectado en `ufw` (`5432`, `6432`, `6379`, `5433` abiertos a Internet; los respaldos usan túnel `ssh + docker exec`, por lo que esos puertos pueden cerrarse tras confirmar que no hay clientes externos directos).

---

## 2. Presupuesto de Recursos (`esmasbarato-stack`)

| Servicio | `cpus` | `mem_limit` | `shm_size` | `pids_limit` | Nota |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `esmasbarato-postgis` | `2.0` | `1536m` | `256m` | `256` | Tuneo conservador (`shared_buffers=512MB`, `work_mem=8MB`) |
| `esmasbarato-redis` (`dpana-redis`) | `0.5` | `640m` | — | `128` | `maxmemory 512mb`, `noeviction`, multi-DB `0, 1, 2+` |
| `esmasbarato-postgrest` | `1.0` | `256m` | — | `128` | API REST PostgREST |
| `esmasbarato-auth` | `0.5` | `192m` | — | `128` | GoTrue JWT auth |
| `esmasbarato-gosom` | `2.0` | `1536m` | `512m` | `512` | Chromium `/dev/shm` >= 512MB para evitar crashes |
| `esmasbarato-enricher` | `1.5` | `1024m` | `256m` | `256` | Playwright/scrapes en `/1` Redis |
| `esmasbarato-orchestrator` | `1.0` | `512m` | — | `256` | BullMQ + Haversine filter Spec 16 |
| `esmasbarato-garage` | `0.5` | `256m` | — | `128` | S3 media storage |
| `esmasbarato-media` | `1.0` | `512m` | — | `128` | Procesador de imágenes WebP |
| `esmasbarato-gateway` | `0.5` | `128m` | — | `128` | Nginx + gzip + micro-cache SEO RPCs |

> **Techo acumulado `esmasbarato-stack`:** `~6.59 GiB` máximo en pico absoluto (operación normal `< 450 MiB`), garantizando `>= 8 GiB` libres siempre para `AIPOS` (`shared_buffers=4GB`) y el sistema en los `15 GiB` totales del VPS.

---

## 3. Criterios de Aceptación Verificables

1. `docker compose -p esmasbarato-stack config` valida sin errores en el VPS.
2. Todos los contenedores de `esmasbarato-stack` reportan `MEM LIMIT` y estado `Up` / `healthy`.
3. `AIPOS` mantiene cero reinicios y `https://api-aipos.dpana.com.ve/health` responde `200 OK`.
4. `https://api.esmasbarato.com/health` responde `200 OK` y `X-Cache-Status` aparece en `GET /rest/v1/rpc/get_public_seo_*`.
5. `esmasbarato-enricher` utiliza `DB 1` en Redis (`CLIENT LIST` / `INFO keyspace` muestra separación limpia) y `esmasbarato-orchestrator` usa `DB 0`.
6. Prueba en vivo de Spec 16 contra `esmasbarato-gosom` en `10.5166, -66.9445` (`150m` -> `200m`) confirma `outOfBoundsCount == 0` y detección dentro del límite exacto de cuadra.
7. Suite local en verde (`oxlint`, `npx vitest run`, `npm run build`).
