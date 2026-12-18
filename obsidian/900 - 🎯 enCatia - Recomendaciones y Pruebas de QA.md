---
title: 🧪 Recomendaciones y Pruebas de QA
project: enCatia
tags: [qa, pruebas, typescript, validación]
type: pruebas
---

# 🧪 Recomendaciones, QA e Itinerario Histórico de Pruebas

## 📌 Checklist Pre-Despliegue a Producción
- [ ] Comprobación estricta de tipos sin errores: `npx tsc --noEmit`
- [ ] Auditoría de código y linters: `npx oxlint` / `npm run lint`
- [ ] Sincronización completa de documentación en Obsidian

---
## 📜 Itinerario Histórico de Pruebas y Recomendaciones de QA (Línea de Tiempo)

## 📜 Itinerario Histórico de Pruebas y Recomendaciones de QA (Línea de Tiempo)

---

### 📜 Itinerario Histórico Acumulativo de Pruebas y Recomendaciones de QA
# Línea de Tiempo e Itinerario Acumulativo de Pruebas de QA — `enCatia`

> **Regla de Preservación:** Este archivo acumula cronológicamente todas las pruebas y escenarios QA ejecutados o recomendados por versión. Nunca se eliminan pruebas anteriores.

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

## 🤖 Análisis y Recomendaciones de la IA (Tech Lead Assessment)
- **Prioridad de QA en Producción Linveo:** Antes de abrir tráfico real en `encatia.esmasbarato.com`, ejecutar la prueba integral de **RLS + RPCs por PIN** sobre PostgreSQL 17 real y validar subida/descarga WebP en Garage S3 (`esmasbarato/`, `portadas/`, `productos/`).
- **Cobertura Futura:** Añadir pruebas automatizadas para `services/media-storage/` (validación MIME/EXIF/tamaño) y una prueba E2E Playwright del flujo completo *Descubrir código → Chat directo → Aprobación en `/admin`*.

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

### Recomendaciones y Pruebas de QA
- **Despliegue en Cloudflare Pages:** Verificar tras publicar que `https://esmasbarato.com/sw.js` responde con `Cache-Control: no-cache, no-store, must-revalidate` y `SW_VERSION` actualizado, y que la pestaña Application → Service Workers en móvil actualiza sin retener `index.html` viejo.
- **Pruebas en vivo tras migración SQL:** En `/admin` → `Cola & Plantillas`, confirmar que las 21 plantillas programables cargan desde `https://api.esmasbarato.com/rest/v1/message_templates` y validar el flujo `Enviar prueba` con un número de prueba verificando su registro en `outbound_message_logs`.
- **Suite Automatizada:** `tsc --noEmit`, `oxlint src` (`0` errores), `vitest run` (`16` archivos / `56` pruebas) y `npm run build` en verde.

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

---

### Verificación en Vivo y Compuerta QA
- **Linveo VPS:** Aplicada migración `20261206135444_update_official_whatsapp_584147462136.sql` en `esmasbarato-postgis`, reconstruido `esmasbarato-orchestrator` y recargado `esmasbarato-gateway` (`AIPOS` intacto `200`, `esmasbarato` `200`, `POST /scanner/v1/public/ci-ve` sin CAPTCHA rechazado con `403`, y `POST https://aipos-api.vercel.app/api/endpoints/ci-ve` con cédula `12764716` confirmado `200 OK` → `HENRY EULICES CAMPOS SUNIAGA`, `V127647166`, `DTTO. CAPITAL`).
- **Suite Automatizada:** Nueva suite [`ci-ve.test.tsx`](src/domain/__tests__/ci-ve.test.tsx) (`7` pruebas), compuerta completa `oxlint`, `tsc --noEmit` (raíz y orquestador), `vitest run` y `npm run build` ejecutada al cierre.

---

---

---

---

---

---

---

---

---

---

---

---

---

---

### Verificación y Pruebas de QA
- **Suite Automatizada (`gosom-limits.test.ts` + `geo-scanner.test.ts`):** Validado contra el caso real `10.5166, -66.9445` (`150m` → `200m` máx.): los `7` locales omitidos (`10m–47m`) y los `3` locales cercanos (`65m`, `113m`, `137m`) pasan el corte; los `11` puntos remotos (`218m–916m`) y coordenadas `(0, 0)` quedan rechazados.
- **Script de Verificación GOSOM:** [`20261206_102037_verify_gosom_coords.ts`](services/geo-scanner/orchestrator/scripts/20261206_102037_verify_gosom_coords.ts) (soporta ejecución offline y `--live` contra `GOSOM_API_URL`).
- **Compuerta QA:** `oxlint`, `tsc --noEmit`, `vitest run` (`19` archivos / `70` pruebas) y `npm run build` en verde.

---

---

---

---

---

---

---

---

---

---

---

---

---

---
## 🤖 Análisis de la IA: Calidad y Pruebas
* **Atención Prioritaria**: Garantizar el tipado estricto en los formularios y stores antes del pase a producción.
* **Pruebas de Carga**: Se sugiere integrar pruebas E2E (Cypress o Playwright) para validar el flujo transaccional y la regresión de características clave.

---
## 🔗 Referencias Relacionadas
[[000 - 🎯 enCatia - Visión General|🎯 Visión General]]
