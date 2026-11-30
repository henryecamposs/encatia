---
name: escaner-comercial-venezuela
description: Guia para arquitectar, especificar (SDD) y construir aplicaciones de escaneo comercial hiperlocal en Venezuela por estados, zonas, sectores y cuadriculas (Grid Scanning), con puntos ancla PostGIS, enriquecimiento de redes sociales/WhatsApp y Lead Scoring. Usalo cuando el usuario pida escanear comercios, crear directorios hiperlocales, mapear zonas comerciales de Venezuela, extraer datos de Google Maps o redes sociales de negocios locales, o generar specs SDD para prospeccion comercial.
---
# Escaner Comercial Venezuela (SDD & Grid Intelligence)

Guia operativa para disenar, especificar y ejecutar plataformas de escaneo comercial hiperlocal en Venezuela. Combina division geografica por cuadriculas, referenciacion espacial con puntos ancla en PostGIS, enriquecimiento de redes sociales/WhatsApp y clasificacion de prospectos (Lead Scoring) bajo Spec-Driven Development (SDD).

## Cuando Usar Este Skill

- Al iniciar o expandir un proyecto de escaneo de comercios locales en cualquier estado o zona de Venezuela.
- Al disenar la arquitectura de base de datos geoespacial (`estado -> zona -> sector -> cuadra`) y el motor de Puntos Ancla.
- Al configurar pipelines de extraccion con Google Places API, scrapers en modo cuadricula (Grid Mode) y enriquecimiento de Instagram/WhatsApp.
- Al redactar archivos `.spec.md` (SDD) o pruebas piloto para nuevas zonas comerciales (ej. Catia, Petare, Maracaibo, Valencia, Barquisimeto).

## Flujo de Trabajo (Paso a Paso)

### 1. Definir la Jerarquia Geografica y Matriz de Zona
Estructura siempre el territorio en 4 niveles jerarquicos (`STATE -> ZONE -> SECTOR -> BLOCK`) usando PostgreSQL + PostGIS.

Prioriza las zonas de mayor densidad comercial popular en Venezuela:

- **Distrito Capital:** Catia (Perez Bonalde, Plaza Sucre, Propatria, Gato Negro), El Silencio, Sabana Grande, El Valle.
- **Miranda:** Petare (Redoma, Palo Verde), Chacao, Guarenas-Guatire, Los Teques, Charallave.
- **Zulia:** Maracaibo (Las Pulgas, Casco Central, La Curva de Molina, Delicias), Cabimas, Ciudad Ojeda.
- **Carabobo:** Valencia (Av. Lara, La Candelaria, Bulevar Constitucion, Isabelica), Guacara, Puerto Cabello.
- **Lara:** Barquisimeto (Carrera 19 y 21, Mercado Terepaima, El Manteco), Cabudare.
- **Aragua:** Maracay (Casco Central, Bulevar Perez Almarza, Mercado Libre), Turmero, Cagua.
- **Anzoategui:** Puerto La Cruz (Casco Central, Paseo Colon), Barcelona, El Tigre.
- **Bolivar:** San Felix (Centro, Chirica), Puerto Ordaz (Unare, Alta Vista), Ciudad Bolivar.
- **Tachira:** San Cristobal (La Concordia, 5ta y 7ma Av.), San Antonio, Tariba.
- **La Guaira:** Maiquetia (Plaza El Consul, Calle Los Banos), Catia La Mar.

### 2. Implementar el Motor de Puntos Ancla (PostGIS)
Antes de perfilar comercios pequenos, indexa en la tabla `geo_anchors` los hitos comerciales de alto reconocimiento de la zona para generar referencias automaticas (ej. "Cerca de Mango Bajito a 45m").

Incluye siempre estas 3 categorias de anclas:

- **Bancos:** Banco de Venezuela, Banesco, Mercantil, Provincial.
- **Cadenas Retail:** Mango Bajito, Traki, Farmatodo, Locatel, Forum, Gama, Multimax, Damasco, EPA.
- **Hitos Urbanos:** Estaciones de Metro, Plazas principales, Mercados Municipales, Centros Comerciales.

Usa esta consulta PostGIS al insertar cada comercio para guardar los 2 anclas mas cercanos en un radio de 300m:

```sql
SELECT name, ROUND(ST_Distance(geom::geography, ST_MakePoint($lng, $lat)::geography)) AS metros
FROM geo_anchors
WHERE ST_DWithin(geom::geography, ST_MakePoint($lng, $lat)::geography, 300)
ORDER BY geom <-> ST_SetSRID(ST_MakePoint($lng, $lat), 4326)
LIMIT 2;
```

### 3. Configurar el Escaneo por Cuadricula (Grid Scanning)
Google Places API y Google Maps limitan los resultados por consulta (~60 a 120 lugares). Para evitar perder comercios en zonas densas, divide cada poligono de sector en nodos cada **150m a 250m** (usando Uber H3 resolucion 9/10 o una grilla lat/lng) y consulta por categoria (`clothing_store`, `restaurant`, `pharmacy`, `hardware_store`, `electronics_store`, `beauty_salon`).

Selecciona el motor de extraccion segun el presupuesto y fase:

- **Default (Escaneo rapido y economico en produccion):** `gosom/google-maps-scraper` (Go, con Web UI, REST API y extraccion de emails) o `sonagara-vashram/google-maps-scraper` (Python HTTP puro con `curl_cffi` y Grid Mode nativo).
- **Alternativa oficial (Precision legal y datos estructurados):** Google Places API (New) - Nearby Search con cache en Redis de 30 dias por `place_id`.
- **Alternativa modular con tests:** `ScraperHub/how-to-scrape-local-business-listings` (Python + pytest) o `data-scrape/google-business-scraper`.

### 4. Orquestar Enriquecimiento Social y Detector de Promociones
Procesa cada comercio crudo de forma asincrona con **BullMQ + Redis** en 3 jobs encadenados:

1. **Normalizacion de WhatsApp:** Convierte telefonos venezolanos a formato E.164 (+58 412/414/424/416/426) y valida presencia en WhatsApp Business.
2. **Descubrimiento de Redes y Web:** Extrae enlaces (`instagram.com`, `tiktok.com`, `wa.me`, `linktr.ee`) desde el sitio web del local con `unclecode/crawl4ai` o, si no tiene web, mediante Search API (`site:instagram.com "Nombre Local" "Zona"`).
3. **Extraccion de Ofertas:** Usa `instaloader/instaloader` (respetando rate limits) o un LLM ligero para analizar bio y ultimos posts buscando senales comerciales clave en Venezuela: `cashea`, `krece`, `delivery`, `bcv`, `divisas`, `2x1`, `combo`, `oferta`, `%`.

### 5. Clasificar Leads (Lead Scoring)
Asigna un nivel automatico a cada perfil generado:

- **Tier A (Ancla / Alto Trafico):** > 10,000 seguidores o > 100 resenas en Maps. Perfil para planes VIP, banners o sistemas POS.
- **Tier B (Comercio Activo):** 1,000 a 10,000 seguidores, publica promos pero sin web propia. Perfil para plan destacado.
- **Tier C (Invisible Digital):** < 1,000 seguidores o solo presente en Maps/calle. Perfil para captacion gratuita en campo + sticker QR.

### 6. Ejecutar Bajo Spec-Driven Development (SDD)
Antes de escribir codigo de aplicacion, genera siempre los specs en `/specs` y valida con un piloto acotado (1 km cuadrado, ej. Perez Bonalde):

- `specs/01-geo-hierarchy-and-anchors.spec.md`: Tablas PostGIS (`geo_locations`, `geo_anchors`, `raw_businesses`), deduplicacion por `place_id` o proximidad (< 15m + similitud de nombre > 85%) y trigger de anclas.
- `specs/02-grid-scanner-and-enricher.spec.md`: Contratos de colas BullMQ (`generate-grid`, `fetch-places`, `enrich-social`, `score-lead`), limites de tasa y cache en Redis.
- **Criterio de validacion del piloto:** Al menos 150 comercios extraidos en 1 km cuadrado, 0 duplicados por `place_id`, 100% con referencia a 2 puntos ancla (< 300m) y reporte de tasa de cruce exitoso con Instagram/WhatsApp.

## Gotchas y Errores Comunes

- **No escanear por nombre de ciudad completa:** Consultar "tiendas en Catia" omite mas del 80% de los locales por el tope de resultados de Maps. Usa siempre Grid Mode (150m-250m).
- **Evitar bloqueos en Instagram:** Nunca hagas scraping sincrono ni sin colas. Aplica rate limiting estricto en BullMQ y cachea resultados por 30 dias en Redis.
- **Deduplicacion obligatoria:** El escaneo por cuadricula solapada devolvera el mismo negocio en nodos vecinos. Deduplica siempre por `place_id` antes de encolar el enriquecimiento para no gastar creditos de API dos veces.
- **Separar UI de escaneo del directorio publico:** Manten los datos crudos en `raw_businesses` (`RAW | ENRICHED | VERIFIED`) y promueve a la tabla publica solo los comercios verificados o reclamados.
