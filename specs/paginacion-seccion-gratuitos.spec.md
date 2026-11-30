# Especificación SDD — Paginación Universal, Scroll de Ciudades y Directorio de Comercios Estándar

> **Fecha y hora:** 2026-11-30 11:40:00-04:00 (`America/Caracas`, `UTC-4`)  
> **Estado:** Borrador para revisión y aprobación del usuario (Fase 1 SDD)

---

## 1. Resumen y Objetivos

Esta especificación cubre la implementación de tres requerimientos de alto impacto en la experiencia de usuario y modelo de negocio de `enCatia`:
1. **Scroll Horizontal de Estados y Ciudades** en el Splash Modal con controles accesibles para deslizar fácilmente en móvil y escritorio.
2. **Nueva Sección "Directorio Comunitario" (Comercios Estándar / Cuota Gratis no verificados)**:
   - Se evita la palabra "a la espera" (usando términos como *"Comercios Registrados"* o *"Directorio Comunitario · Estándar"*).
   - Tarjetas compactas horizontales: miniatura o logotipo de la zona a la izquierda, datos comerciales y telefónicos a la derecha, **sin chat directo**.
   - Copy persuasivo para incentivar al comerciante a pasar a Verificado (con Chat, Ofertas y Catálogo).
   - Generación de datos semilla (50+ comercios gratuitos) para poblar y probar la paginación.
3. **Componente de Paginación Universal Reutilizable**:
   - Integrado en:
     - **Ofertas Calientes:** 10 por página.
     - **Comercios Verificados:** 20 por página.
     - **Directorio Comunitario (Gratis):** 50 por página.
   - Controles duplicados: **en la cabecera (arriba a la derecha)** y **en el pie (abajo a la derecha)** de cada sección.
   - Navegación móvil ergonómica con flechas Anterior / Siguiente.
   - Algoritmo de numeración colapsable inteligente con elipsis: ej. `1 2 3 ... 16 17 18`.
   - **Scroll automático al principio de la sección respectiva** al cambiar de página.

---

## 2. Reglas de Negocio

### 2.1 Scroll Horizontal en Estados y Ciudades (Splash Modal)
- El carrusel de estados debe permitir arrastre táctil en móvil (`touch`), scroll con rueda del ratón/trackpad y botones de desplazamiento lateral (flechas izquierda/derecha) para navegación inmediata en escritorio.
- El carrusel no debe romper el layout vertical del modal ni generar scrollbar antiestética.

### 2.2 Directorio de Comercios Estándar (No Verificados / Cuota Gratis)
- **Criterio de pertenencia:** Comercios con `is_verified === false` o plan `free` en la zona activa.
- **Sin palabra "A la espera":** Se denomina públicamente **"Directorio Comunitario"** con subtítulo *"Comercios registrados con ficha estándar gratuita"*.
- **Diseño de Ficha Compacta:**
  - Layout horizontal: Imagen o avatar a la izquierda (dimensiones optimizadas `w-20 h-20` o `w-24 h-24`). Si no tiene foto, se renderiza automáticamente el **logotipo SVG de la localidad activa** (`activeZone.logo_url`).
  - Datos a la derecha: Nombre del local, categoría / sector, dirección física breve, teléfono de contacto directo (`tel:` / llamada normal).
  - **Restricción estricta de plan gratis:** **NO** incluye botón de Chat Directo interno ni insignias VIP/Verificado.
  - **Gatillo de Conversión (Upsell a Verificado):** Mensaje o badge visual sutil indicando: *"Ficha Estándar Gratuita · Sube a Comercio Verificado para activar Chat Directo, Catálogo y Ofertas en portada"*.
- **Grid de visualización:**
  - En escritorio: Múltiples columnas compactas (2 columnas en tablet, 3 columnas en pantallas grandes).
  - En móvil: Tarjetas delgadas y compactas apiladas verticalmente que permiten ver 3 o 4 comercios simultáneamente en pantalla sin scroll excesivo.

### 2.3 Paginación Universal
- **Políticas de tamaño de página:**
  - **Ofertas Calientes:** `10 ofertas por página`.
  - **Comercios Verificados:** `20 comercios por página`.
  - **Directorio Comunitario:** `50 comercios por página`.
- **Posición dual de controles:**
  - **Cabecera de la sección:** Al lado derecho del título de la sección (en móvil se alinea de forma compacta).
  - **Pie de la sección:** Al lado derecho de la base de la lista.
- **Comportamiento interactivo:**
  - Flechas Anterior (`<`) y Siguiente (`>`) con deshabilitación cuando se está en la primera o última página.
  - Numeración dinámica con elipsis: muestra hasta 3 páginas iniciales, elipsis (`...`) si hay salto, y hasta 3 páginas finales (o ventana móvil de páginas alrededor de la actual).
  - **Scroll Ancla:** Al cambiar de página desde cualquier control, la ventana realiza un `scrollIntoView({ behavior: 'smooth', block: 'start' })` hacia el contenedor de la sección paginada.

---

## 3. Contratos de Datos y Componentes

### 3.1 Componente `SectionPagination.tsx`
```typescript
export interface SectionPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  variant?: 'header' | 'footer';
  className?: string;
}
```

**Algoritmo de Páginas Visibles:**
- Si `totalPages <= 7`: Muestra todas las páginas `[1, 2, ..., totalPages]`.
- Si `totalPages > 7`:
  - En páginas iniciales (ej. actual <= 4): `[1, 2, 3, 4, '...', totalPages]`.
  - En páginas intermedias: `[1, '...', current - 1, current, current + 1, '...', totalPages]`.
  - En páginas finales: `[1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages]`.

### 3.2 Componente `CompactBusinessCard.tsx`
```typescript
export interface CompactBusinessCardProps {
  business: Business;
  zoneLogoUrl?: string;
  onUpgradeClick?: () => void;
}
```

### 3.3 Semilla Demo (`src/data/seed-catia.ts`)
- Se agregan comercios complementarios estándar con `is_verified: false` y plan `free` en Catia (y otras zonas) para sumar un total superior a 50 comercios, permitiendo probar la paginación de 50 en 50 de forma inmediata en modo demo.

---

## 4. Criterios de Aceptación (Checklist QA)

- [ ] **Scroll Horizontal Estados:** En el Splash, el carrusel de estados se desplaza suavemente tanto por arrastre táctil como mediante flechas de navegación lateral.
- [ ] **Directorio Comunitario Creado:** Aparece como tercera sección en `HomePage`, con título claro, sin usar "a la espera".
- [ ] **Fichas Compactas:** Imagen a la izquierda (o logo SVG de zona si no tiene imagen), datos a la derecha, sin botón de chat, con botón/llamada directa y texto de incentivo para verificar el local.
- [ ] **Paginación en Ofertas (10 por pág.):** Controles visibles arriba a la derecha y abajo a la derecha; salto fluido al inicio de ofertas al cambiar de página.
- [ ] **Paginación en Comercios Verificados (20 por pág.):** Controles arriba y abajo a la derecha; salto fluido al inicio de comercios.
- [ ] **Paginación en Directorio Comunitario (50 por pág.):** Controles arriba y abajo a la derecha; salto fluido al inicio de la sección.
- [ ] **Numeración Inteligente:** Formato `1 2 3 ... 16 17 18` según el total de páginas.
- [ ] **Tests y TypeScript:** Suite de tests unitarios y `tsc --noEmit` en verde sin regresiones.
