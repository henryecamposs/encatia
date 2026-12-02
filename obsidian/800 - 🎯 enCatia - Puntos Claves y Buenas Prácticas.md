---
title: 💡 Puntos Claves y Buenas Prácticas
project: enCatia
updated: "2026-12-01 21:23:03-04:00"
tags: [diseño, ui, ux, tailwind, accesibilidad]
type: buenas-prácticas
---

# 💡 Estilos, UI/UX y Buenas Prácticas

## 📌 Información Extraída del Repositorio, Entorno (`.env`) y Cerebro (`.brain/`)

# Guía de Estilos y UI/UX — `enCatia` / Hub `esmasbarato.com`

> **Última actualización:** `2026-12-01` (`America/Caracas`, `UTC-4`)

## 1. Filosofía Visual ("Concreto Callejero + Alto Contraste Urbano")
- Estilizado exclusivamente con **Tailwind CSS v4** (`@import "tailwindcss";` + `@theme inline` en `src/index.css`) y tokens semánticos (`bg-background`, `bg-card`, `text-foreground`, `bg-primary`, `bg-accent-flash`, `bg-asphalt`). Prohibido hardcodear colores arbitrarios.
- Soporte dual **Light Mode (Concreto Mira)** y **Dark Mode (Asfalto Nocturno)** con escucha reactiva a `prefers-color-scheme` y persistencia en `localStorage` (`encatia_theme_v1`).

## 2. Paleta de Tokens Semánticos (`src/index.css`)
| Token | Light Mode | Dark Mode | Uso Principal |
| :--- | :--- | :--- | :--- |
| `--background` | `#E3E6EA` | `#121417` | Fondo base con trama radial sutil tipo concreto |
| `--card` | `#FFFFFF` | `#1C2026` | Tarjetas de comercios, ofertas y paneles |
| `--foreground` | `#121417` | `#F4F5F7` | Texto principal de alto contraste |
| `--primary` | `#FF5C33` | `#FF5C33` | Acento ADN dPana (CTAs, prefijo `en` cursivo) |
| `--accent-flash` | `#D90429` | `#E61938` | Ofertas Flash, sellos `2x1 HOY`, badges VIP |
| `--success` | `#10B981` | `#10B981` | Estado abierto, comercios verificados, WhatsApp |
| `--warning` | `#FFB800` | `#FFB800` | Moderación pendiente, estrellas `★` |
| `--asphalt` | `#121417` | `#0B0D10` | Banners VIP, AIPOS Express y stickers QR |

## 3. Tipografía y Componentes Clave
- **Fuentes:** `--font-display` (`Barlow Condensed`), `--font-sans` (`Plus Jakarta Sans`), `--font-script` (`Caveat`), `--font-mono` (`JetBrains Mono`).
- **Utilidades en `@layer components`:** `.urban-card`, `.urban-card-sm`, `.urban-btn`, `.flash-stamp` (encapsuladas en `@layer components` para preservar especificidad de utilidades Tailwind como `bg-asphalt text-white`).
- **Patrones UI Consolidados:**
  - Header `sticky top-0 z-40` respaldado por `overflow-x: clip` en `html`/`body`.
  - Grilla compacta de 4 columnas en escritorio con controles `★ / ♥ / 👍` y botón *Chat directo* compacto.
  - Paginación únicamente al pie de cada sección (`SectionPagination.tsx`).
  - Selectores `<select>` contenidos con `min-w-0 truncate` sin deformar la grilla.
  - `DataTable` (`@tanstack/react-table`) con búsqueda, paginación y menú vertical de 3 puntos (`MoreVertical`).
  - Soporte `@media print` dedicado a `.print-sticker-area` para impresión limpia de **Stickers QR** de calle.
  - Lenguaje 100% comercial en español venezolano claro (cero jerga técnica en UI pública y administrativa).

---

## 🤖 Análisis y Recomendaciones de la IA (Tech Lead Assessment)
- **Prevención de Regresiones CSS en Tailwind v4:** Encapsular `.urban-card`, `.urban-card-sm`, `.urban-btn` y `.flash-stamp` dentro de `@layer components` resolvió los conflictos de especificidad con utilidades como `bg-asphalt` y `text-white` en Light Mode. Mantener esta disciplina para cualquier clase custom futura.
- **Estándares de Formularios y Listados:** Todos los formularios emplean `react-hook-form` + `zod`, y los listados administrativos usan `DataTable` (`@tanstack/react-table`) con paginación, barra de filtros y menú vertical `MoreVertical`.
