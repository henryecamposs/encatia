# Decision Log — `enCatia`

## 2026-11-29 (`America/Caracas`, `UTC-4`)

1. **Nombre e Identidad (`enCatia` + Logo v2):** Aprobado logotipo con `CATIA` condensada (`C` abierta), prefijo `en` cursivo en naranja dPana `#FF5C33` en la esquina inferior izquierda y mira de líneas rasgadas en segundo plano. Fondo Light Mode `#E3E6EA` derivado de la mira y acento alto contraste rojo rústico `#D90429`.
2. **Stack SPA Ligera:** React 19 + Vite 6 + Tailwind CSS v4 (no es Next.js, por lo que no aplica Edge Runtime). Code-splitting en chunks separados (`react`, `tanstack`, `supabase`, `forms`) para carga rápida en móviles de Caracas.
3. **Acceso de Comerciantes por WhatsApp + PIN rápido (`/grill-me`):** Pensado para dueños de talleres con baja fricción técnica; Admin usa Auth estándar (email + contraseña) y tiene rotación/envío de PIN por WhatsApp en 1 clic.
4. **Activación Manual de Planes VIP y Boost (`/grill-me`):** 100% controlada desde `/admin` tras coordinar cobro presencial o por WhatsApp; sin formulario de comprobantes en `/mi-negocio` durante el MVP.
5. **Moderación Obligatoria de Ofertas (`/grill-me`):** Toda oferta creada por comerciantes entra en estado `pending` y solo aparece en la portada tras aprobación manual en `/admin`.
6. **Compresión de Fotos en Campo (`/grill-me`):** Conversión automática client-side a WebP (`< 300 KB`, máx `1280px`) antes de persistir.
7. **Dualidad Semilla Demo ↔ Supabase:** Repositorio desacoplado que permite probar el 100% de la plataforma al instante y conectar Supabase configurando `.env` + migración SQL.
