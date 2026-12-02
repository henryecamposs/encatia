---
title: 📖 Conocimientos Adicionales y Guías
project: enCatia
updated: "2026-12-01 21:23:03-04:00"
tags: [negocio, dominio, reglas, venezuela, pagos, aipos]
type: guía-negocio
---

# 📖 Dominio de Negocio, Guías e Integraciones Externas

## 📌 Información Extraída del Repositorio, Entorno (`.env`) y Cerebro (`.brain/`)

# Contexto de Dominio y Reglas de Negocio — `enCatia` / Hub `esmasbarato.com`

> **Última actualización:** `2026-12-01` (`America/Caracas`, `UTC-4`)

## 1. Propósito del Negocio
**enCatia** (nodo pionero del Hub Multi-Zona **`esmasbarato.com`** de dPana Soft) es un directorio comercial hiperlocal, vitrina de ofertas flash y embudo de digitalización para comercios, talleres y emprendedores populares de Venezuela (iniciando en Catia, Caracas), diseñado para operar sin fricción de inventario y servir como puente natural hacia **AIPOS Express**.

## 2. Entidades Principales y Vocabulario del Dominio
- **Jerarquía Geográfica (4 niveles):** `geo_states` (Estados, ej. Caracas, La Guaira) → `zones` (Zonas con subdominio, logo oficial, cerco geográfico N/S/E/O y datos de pago del Hub, ej. `enCatia`) → `geo_sectors` (Sectores, ej. Pérez Bonalde, Plaza Sucre) → `geo_blocks` (Cuadras/bloques de `200m` híbridos autogenerados o manuales) + `geo_anchors` (Puntos ancla de referencia `< 300m` y `LANDMARK` personalizados con pin en mapa).
- **Comercios (`businesses`):**
  - **Verificados / VIP:** Ficha completa con vitrina de productos/servicios con fotos, horarios semanales, métodos de pago venezolanos (`Cashea`, `Pago Móvil`, `Zelle`, `Efectivo USD/Bs`, `Biopago`), delivery, reputación `1.0–5.0 ★`, likes, redes sociales con `+seguidores`, interruptores de visibilidad y Chat Directo + WhatsApp.
  - **Directorio Comunitario (No Verificados):** Ficha reducida con ubicación, teléfono, fecha de inscripción, buzón interno sin salto a WhatsApp y botones *Verificar comercio* / *Reclamar comercio*.
  - **Planes y Monetización:** Plan Comercio (`$59/año` o mensual) y Plan VIP (`$159/año`), activación directa con gracia de **3 días** al registrarse en `/publicar` y control manual de planes VIP/Boost desde `/admin`.
- **Ofertas Calientes (`offers`):**
  - Promociones con vigencia en hora `America/Caracas` (`UTC-4`), cupón enmascarado (*Descubrir código*), ordenamiento ponderado (`Boost > VIP > estándar`) y **moderación obligatoria** (`pending` → `approved` en `/admin`).
- **Engagement & Leads (`business_reviews`, `business_likes`, `visitor_leads`, `business_metric_events`):**
  - Identificación persistente por dispositivo (`device_id`: `dev_...`), puntuación Bayesiana (`1.0–5.0 ★`), likes únicos por dispositivo, lista local de favoritos y leads de revelación de cupones visibles en `/mi-negocio`.
- **Escáner Comercial & Prospectos (`raw_businesses`, `geo_scan_jobs`):**
  - Pipeline desacoplado (`gosom/google-maps-scraper` + Google Business Profile + switch opcional `Google Places API (New)` + Enricher Python con diccionario VE `Cashea`, `Krece`, `Pago Móvil`, `Delivery`, `2x1` y Lead Scoring `Tier A/B/C`).
  - Deduplicación espacial en PostGIS (`place_id` o `< 15m` + similitud trigram `> 85%`) y migración en 1 clic hacia `businesses` + generación de **Sticker QR**.
- **Leads AIPOS Express (`aipos_leads`):** Captura directa de comercios interesados en el punto de venta/facturación fiscal AIPOS Express desde el banner y modal integrados.

### 🔗 Integraciones Comerciales y Externas
- **WhatsApp Business / Soporte Hub:** Handoff estructurado desde `ChatDrawer` (comercios verificados) y flujo de reclamo/soporte oficial (`VITE_ENCATIA_SALES_WHATSAPP`, `ventas@esmasbarato.com`).
- **Métodos de Pago Venezolanos (Filtros y Etiquetas de Vitrina):** `Cashea`, `Pago Móvil`, `Zelle`, `Efectivo USD/Bs`, `Biopago`, `Transferencia` y datos de cobro del Hub configurables por zona en `ZonesMasterPanel`.
- **Leaflet + OpenStreetMap:** Selección de coordenadas en `ZoneMapPicker`, trazado de cercos N/S/E/O por zona y captura de anclas `LANDMARK` por cuadra/sector.
- **Puente hacia AIPOS Express:** Banner destacado (`AiposFooterBanner`) y captura de leads (`AiposLeadModal` → tabla `aipos_leads`).

---

## 🤖 Análisis y Recomendaciones de la IA (Tech Lead Assessment)
- **Embudo de Conversión Comunitario → Verificado:** Retener mensajes en el buzón interno para locales del Directorio Comunitario y exponer el botón discreto *Reclamar comercio* crea un incentivo comercial real para que los dueños soliciten su verificación anual o mensual.
- **Control Operativo de Calidad:** La moderación obligatoria de ofertas (`pending` → `approved`) protege la portada de spam y asegura que los sellos flash (`2x1 HOY`, `-30%`) mantengan credibilidad frente a los compradores.
