<!-- Fecha y hora: 2026-12-19 05:46:57-04:00 (America/Caracas) -->
# Spec 29 — Sistema Inteligente de Filtrado y Ocultamiento de Ubicaciones (Sin Eliminar)

> **Estado:** En ejecución
> **Fecha:** `2026-12-19 05:46:57-04:00` (`America/Caracas`, `UTC-4`)

## 1. Problema
En el directorio comunitario aparecen fichas provenientes de escaneos que **no son comercios reales** o no tienen medio de contacto directo (ej. `"Bodega de Domingo"` sin teléfono, `"casa Moncada"` / *Sociedad De Vivienda*, `"casa"` / *Complejo De Vivienda*, callejones o residencias privadas). Eliminarlas definitivamente de la base de datos no sirve, porque **en futuros escaneos de zona vuelven a insertarse**.

## 2. Solución (Ocultar en vez de Borrar)
1. **Clasificador Inteligente (`src/domain/location-hygiene.ts`):**
   - Detecta fichas **sin teléfono válido** (`digits.length < 7`).
   - Detecta coincidencias por **palabras/características no comerciales** con límites de palabra (`casa`, `callejón`, `vivienda`, `sociedad de vivienda`, `complejo de vivienda`, `residencia`, `apartamento`, `apto`, `quinta`, `consejo comunal`, `vereda`, `escalera`, `pasaje`, `edificio residencial`), evitando falsos positivos (ej. `"Cashea"` o `"Casalta"` **no** disparan `"casa"`).
   - Permite que cada administrador agregue o elimine **características personalizadas** (ej. `"estacionamiento"`, `"iglesia"`, `"taller cerrado"`, `"almacén"`).
   - **Guardrail:** Nunca sugiere ni oculta automáticamente comercios **verificados (`is_verified`)** o **VIP (`plan === 'vip'`)**.
2. **Persistencia sin perder el registro en futuros escaneos:**
   - Al ocultar una ficha desde `/admin → Limpieza`, se actualiza `status = 'paused'` (nunca `DELETE`). El escáner sigue reconociendo el registro y no lo duplica.
   - El administrador puede **restaurar (`status = 'active'`)** cualquier ficha oculta en 1 clic.
3. **Filtro Público (`Con teléfono`) y Reglas Automáticas:**
   - En la barra de filtros (móvil y escritorio) se agrega el chip **`Con teléfono`** (`filters.onlyWithPhone`) para ocultar de inmediato los locales `"Sin teléfono"`.
   - El administrador puede activar/desactivar dos interruptores globales:
     - `Ocultar automáticamente en vista pública los locales sin teléfono` (`hideNoPhonePublic`).
     - `Ocultar automáticamente ubicaciones que coincidan con las reglas` (`hideLowConfidencePublic`).
4. **Panel Admin por Zona (`src/features/admin/LocationHygienePanel.tsx`):**
   - Selector de **Zona** para que el administrador de cada zona limpie sus fichas de forma independiente.
   - Editor de reglas/características (chips con `×` + campo para agregar + restaurar predeterminadas).
   - Pestañas de revisión: `Sugeridas`, `Sin teléfono`, `Por característica`, `Ocultas`, `Todas`.
   - Acción individual **Ocultar** / **Restaurar** y acción masiva **Ocultar sugeridas (N)** con progreso en vivo.

## 3. Criterios de Aceptación
- [ ] `src/domain/location-hygiene.ts` con tests unitarios (`0` falsos positivos en `"Cashea"` / `"Casalta"` / verificados).
- [ ] Chip **`Con teléfono`** funcional en filtros públicos móvil y escritorio.
- [ ] Nueva pestaña **`Limpieza`** en `/admin` operativa por zona, con reglas personalizables, ocultamiento reversible (`paused`/`active`) y acción masiva.
- [ ] `oxlint`, `tsc --noEmit`, `vitest` y `npm run build` en verde.
