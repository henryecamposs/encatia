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

### 📜 Itinerario Histórico Acumulativo de Pruebas y Recomendaciones de QA
# Línea de Tiempo e Itinerario Acumulativo de Pruebas de QA — `enCatia`

> **Regla de Preservación:** Este archivo acumula cronológicamente todas las pruebas y escenarios QA ejecutados o recomendados por versión. Nunca se eliminan pruebas anteriores.

---

---

## 🤖 Análisis y Recomendaciones de la IA (Tech Lead Assessment)
- **Prioridad de QA en Producción Linveo:** Antes de abrir tráfico real en `encatia.esmasbarato.com`, ejecutar la prueba integral de **RLS + RPCs por PIN** sobre PostgreSQL 17 real y validar subida/descarga WebP en Garage S3 (`esmasbarato/`, `portadas/`, `productos/`).
- **Cobertura Futura:** Añadir pruebas automatizadas para `services/media-storage/` (validación MIME/EXIF/tamaño) y una prueba E2E Playwright del flujo completo *Descubrir código → Chat directo → Aprobación en `/admin`*.

---

### Recomendaciones y Pruebas de QA
- Verificar en `/admin` (`admin@esmasbarato.com`) la navegación fluida del selector en cascada `Estado (24) → Zona (48) → Sector (127) → Cuadra/Bloque (255)` comprobando que al seleccionar un sector o una cuadra se visualizan sus puntos de referencia en Leaflet.
- Confirmar en `https://encatia.esmasbarato.com` que el portal público muestra estado limpio (`0` comercios y `0` ofertas) sin arrastrar datos demo y que el primer escaneo o alta manual pobla el directorio inmediatamente.

---
## 🤖 Análisis de la IA: Calidad y Pruebas
* **Atención Prioritaria**: Garantizar el tipado estricto en los formularios y stores antes del pase a producción.
* **Pruebas de Carga**: Se sugiere integrar pruebas E2E (Cypress o Playwright) para validar el flujo transaccional y la regresión de características clave.

---
## 🔗 Referencias Relacionadas
[[000 - 🎯 enCatia - Visión General|🎯 Visión General]]
