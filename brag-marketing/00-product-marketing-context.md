# Contexto Maestro de Producto, Marca y Marketing — `esmasbarato.com` / Red `en[Zona]` (`enCatia`)

> **Fecha de creación:** `2026-12-04 11:59:00-04:00` (`America/Caracas`, `UTC-4`)  
> **Proyecto:** `enCatia` / Hub Nacional `esmasbarato.com` (Ecosistema **dPana Soft** + **AIPOS Suite**)  
> **Propósito de este documento:** Fuente única de verdad (*Product Marketing Context*) que alimentará los brochures, campañas publicitarias, guiones de videos `/brag`, piezas visuales y futuras especificaciones técnicas del subproyecto `brag-marketing/`.

---

## 1. Identidad del Producto y Posicionamiento Central

- **Marca Madre (Hub Nacional):** **`esmasbarato.com`** — Red comercial hiperlocal de Venezuela organizada por Estado → Zona Popular → Sector → Cuadra (`100m × 100m`) → Punto de Referencia.
- **Marca Pionera / Nodo Bandera:** **`enCatia`** (`encatia.esmasbarato.com`), escalable bajo arquitectura multi-tenant por subdominio (`encaracas.esmasbarato.com`, `enpetare.esmasbarato.com`, `enelvalle.esmasbarato.com`, `enchacao.esmasbarato.com`, `enmaiquetia.esmasbarato.com`, `enelsilencio.esmasbarato.com` y las **48 zonas populares** en los **24 estados** de Venezuela).
- **Respaldo Corporativo:** Desarrollado por **dPana Soft** (`dpana.com.ve`), creadores de **AIPOS Suite** (`aipossuite.com`), ecosistema venezolano de facturación fiscal SENIAT, inventario multimoneda (`Bs.` / `$` BCV) y punto de venta que opera incluso sin internet.
- **Declaración de Posicionamiento (1 frase):**  
  `esmasbarato.com` conecta en tiempo real a los compradores de a pie con las ofertas calientes, vitrinas verificadas, cupones y tarjetas digitales de los comercios de su misma cuadra y sector, sin intermediarios ni comisiones por venta.

### Diferenciadores Reales Comprobados (Base Productiva Actual `v0.9.12`)
1. **Hiperlocalidad real hasta la cuadra (`100m × 100m`):** No es un directorio genérico por ciudad; la plataforma ya cuenta en PostgreSQL/PostGIS con **24 estados, 48 zonas comerciales, 127 sectores, 255+ cuadras configurables y 399+ puntos de referencia reales** (estaciones de Metro, plazas, centros comerciales, mercados, bancos y esquinas emblemáticas).
2. **Adaptado 100% a la economía comercial venezolana:** Filtros nativos por **Cashea**, **Pago Móvil**, **Punto de Venta**, **Efectivo USD/Bs**, **Zelle**, **Binance**, **Delivery** y horario en vivo en hora legal de Venezuela (`America/Caracas`, `UTC-4`).
3. **Cero fricción para el comerciante de calle:** Publica vitrina, fotos WebP ultrarrápidas y ofertas flash desde el teléfono con acceso por **WhatsApp + PIN rápido** (sin obligar a cargar inventarios complejos ni pagar comisiones por transacción).
4. **Motor SEO + AI-SEO en Edge (Cloudflare Pages):** Cada comercio nuevo, categoría, `#tag`, sector y punto de referencia se pre-renderiza en el primer byte con JSON-LD `LocalBusiness`, Sitemaps vivos, `llms.txt` dinámico para ChatGPT/Gemini/Perplexity y ping inmediato vía **IndexNow**.
5. **Puente directo entre calle, vitrina y punto de venta:** Combina **Sticker QR físico en fachada**, alertas geolocalizadas en cuadras y sectores, **Billetera Offline de Cupones** y escalamiento sin fricción hacia **AIPOS Express / Starter / Pro / Enterprise**.

---

## 2. Portafolio Oficial de Planes y Escalera de Valor

### 2.1. Suscripciones en `esmasbarato.com` (Moneda USD · Pagadero en Bs a Tasa BCV, Pago Móvil, Zelle, Binance o Efectivo)

| Plan | Precio Promo (3 primeros meses) | Precio Regular | Precio Anual Promo | Ofertas Activas | Enfoque Principal |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **Gratis (Comunitario)** | **$0 / mes** | $0 / mes | $0 / año | 1 (moderada) | Presencia inicial por sector/referencia + buzón interno en plataforma |
| **Comercio (Verificado)** | **$2.50 / mes** | $5 / mes | **$49 / año** *(antes $60)* | Hasta 4 simultáneas | Sello Verificado, vitrina completa, WhatsApp directo, métricas 30d, alertas de vencimiento/recomendaciones y tarifa preferencial AIPOS |
| **VIP (Máxima Visibilidad)** | **$5 / mes** | $15 / mes | **$149 / año** *(antes $180)* | Hasta 25 simultáneas | Prioridad en portada y tope de categoría, sello VIP, difusión prioritaria en redes, analíticas avanzadas y onboarding asistido |

> **Anclaje psicológico (`Mental Accounting`):** El Plan Comercio en lanzamiento equivale a **$0.08 al día** (menos que un pasaje de transporte urbano o un café en todo el mes) para aparecer frente a los compradores de la cuadra las 24 horas.

### 2.2. Ecosistema AIPOS Integrable con Tarjetas Digitales Automáticas (`aipossuite.com`)

Todos los planes anuales/mensuales de AIPOS Retail y Food cuentan con el modelo único de **Amortización Progresiva** (`Año 1: 100%` → `Año 2: -50%` → `Año 3: -65%` → **`Año 4: $0 / Software 100% de tu propiedad`**) más **1 Mes Demo Gratis**:

- **AIPOS Express:** Puerta de entrada ultrarrápida (`https://aipossuite.com/aipos-express`) para microcomercios y emprendedores que dan el salto desde libreta/WhatsApp a facturación rápida en `< 3 segundos` y control de caja `Bs / USD`.
- **Línea Retail:**
  - **AIPOS Starter Retail** (`$30/mes` · `$300/año` + IVA · 3 estaciones) — Tiendas, boutiques, repuestos, bodegones.
  - **AIPOS Pro Retail** (`$45/mes` · `$450/año` + IVA · 7 estaciones) — Negocios en crecimiento con pantallas de ofertas, tallas/colores y contabilidad automática.
  - **AIPOS Enterprise Retail** (`$59/mes` · `$590/año` + IVA · 15 terminales) — Supermercados, minimarts, farmacias, balanzas, lotes/vencimientos y nómina.
- **Línea Food / Gastronomía:**
  - **AIPOS Starter Food** (`$35/mes` · `$350/año` + IVA · 3 estaciones) — Comida rápida, cafeterías, panaderías.
  - **AIPOS Pro Food** (`$55/mes` · `$550/año` + IVA · 5 estaciones) — Restaurantes, pizzerías, bares (salón, comanderas móviles, KDS cocina y recetas).
  - **AIPOS Enterprise Food** (`$69/mes` · `$690/año` + IVA · 12 terminales) — Cadenas gastronómicas y hoteles (kioskos, multi-sucursal, billetera de saldo y fidelización).

---

## 3. Identidad Visual Extraída del Producto (`src/index.css` e `index.html`)

Estética oficial: **"Concreto Callejero + Alto Contraste Urbano"** — diseñada para leerse con nitidez bajo luz solar en la calle y destacar en pantallas móviles nocturnas.

| Token / Propiedad | Modo Claro (*Concreto Mira*) | Modo Oscuro (*Asfalto Nocturno*) | Uso en Brochures, Ads y Videos `/brag` |
| :--- | :--- | :--- | :--- |
| Fondo principal (`--background`) | `#E3E6EA` | `#121417` | Lienzo base de slides, pantallas y fondos editoriales |
| Superficie tarjetas (`--card`) | `#FFFFFF` | `#1C2026` | Fichas de comercios, cupones y tarjetas digitales |
| Texto principal (`--foreground`) | `#121417` | `#F4F5F7` | Titulares y cuerpo de máxima legibilidad |
| **Primario ADN dPana (`--primary`)** | **`#FF5C33`** | **`#FF5C33`** | CTAs, prefijo cursivo *`en`*, pines de mapa, acentos clave |
| **Oferta Flash / VIP (`--accent-flash`)** | **`#D90429`** | **`#E61938`** | Sellos `2x1 HOY`, ofertas calientes, badges urgentes |
| Éxito / Verificado / WhatsApp (`--success`) | `#10B981` | `#10B981` | Sello Verificado, "Abierto ahora", botones WhatsApp |
| Reputación / Estrellas (`--warning`) | `#FFB800` | `#FFB800` | Calificación `1.0–5.0 ★`, puntos de tarjeta digital |
| Bloque contraste (`--asphalt`) | `#121417` | `#0B0D10` | Banners VIP, Stickers QR de calle, franja AIPOS |

### Sistema Tipográfico
- **Display / Titulares de impacto:** `Barlow Condensed` (`700`, `800`, `900`) — energía urbana, cartelera comercial y titulares cortos.
- **Cuerpo / UI legible:** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`, `800`) — claridad en móvil y brochures.
- **Acento manuscrito / prefijo de zona:** `Caveat` (`700`) — calidez popular venezolana (*en*Catia, *en*Chacao, *en*Petare).
- **Códigos, cupones, precios y GPS:** `JetBrains Mono` (`500`, `700`) — códigos de cupón, precios exactos y datos técnicos.

### Activos Gráficos Oficiales Ya Disponibles en el Repositorio (`public/brand/`)
- **Logotipos vectoriales y PNG:** `esmasbarato-light/dark.svg`, `encatia-light/dark.svg`, `enchacao`, `enpetare`, `enelvalle`, `enmaiquetia`, `enelsilencio` y planchas `logotipos_red_dpana_oficiales.png`.
- **Capturas reales móviles (11 pantallas):** `public/brand/captures/` (home, comercio, oferta, vitrina, chat, dashboard, publicar, sticker QR, filtros Cashea y Delivery).
- **Piezas de estados/publicidad base (11 artes):** `public/brand/estados/`.

---

## 4. Voz de Marca, Tono y Reglas de Redacción (Cero "AI Slop")

- **Personalidad:** Cercana, callejera pero ordenada, numérica, rápida y confiable. Habla como un aliado comercial venezolano que conoce el ritmo de la avenida, la quincena y el mostrador.
- **Vocabulario que SÍ usamos:** *cuadra, bulevar, a metros del Metro, oferta caliente, cupón en el teléfono, vitrina digital, Cashea, Pago Móvil, radar de cuadra, sello verificado, sin comisiones, directo a tu WhatsApp*.
- **Vocabulario PROHIBIDO:** Clichés corporativos vacíos (*"optimiza tu ecosistema"*, *"solución disruptiva"*, *"lleva tu negocio al siguiente nivel"*, *"no es solo un directorio, es una revolución"*).
- **Regla de veracidad:** Ninguna pieza publicitaria ni brochure puede inventar cifras de comercios o testimonios inexistentes. Mientras una zona esté en despliegue inicial, los anuncios destacan **cobertura territorial real construida (24 estados, 48 zonas, 399+ referencias)**, **beneficios verificables de la herramienta** y **precios reales de lanzamiento**.

---

## 5. Canales Oficiales de Conversión y Contacto

- **Portal Nacional:** `https://esmasbarato.com`
- **Nodo Piloto Catia:** `https://encatia.esmasbarato.com`
- **Alta Comercial Self-Service:** `https://esmasbarato.com/publicar`
- **Panel de Comerciante:** `https://esmasbarato.com/mi-negocio`
- **Demo AIPOS Express:** `https://aipossuite.com/aipos-express`
- **WhatsApp Comercial / Soporte Oficial:** `+58 414-3662876` (`https://wa.me/584143662876`)
- **Correo Comercial:** `ventas@esmasbarato.com`
