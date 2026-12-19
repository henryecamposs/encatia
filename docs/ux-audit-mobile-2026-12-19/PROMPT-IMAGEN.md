# Prompt listo para IA generadora de imágenes (mockup móvil enCatia)

> Copia y pega el bloque de abajo en Midjourney v7 / DALL·E / GPT-image / Ideogram / Stitch. Los mockups reales ya renderizados están en `imagenes/` (generados con HTML/CSS + Playwright, no con IA, para que respeten la marca exacta). Usa este prompt si quieres variantes ilustradas o presentaciones de pitch.

## Prompt principal (ES)

```
Mockup de aplicación móvil para iPhone 15 Pro (pantalla 390x844, vista frontal plana, sin perspectiva), app llamada "enCatia" — directorio hiperlocal de ofertas en Catia, Caracas, Venezuela. Estilo visual "urbano brutalista latino": fondo gris hormigón claro #E7EAEE con textura sutil de puntos, tarjetas blancas con borde negro de 1.5px y sombra dura desplazada 2px en negro, tipografía condensada Barlow Condensed en mayúsculas para títulos y precios, Plus Jakarta Sans para textos, acento naranja #C9340E, rojo oferta #D90429, verde WhatsApp #0B7A56, amarillo mostaza #F5E027.

Pantalla: INICIO. Barra superior blanca de 52px con logo "en Catia" con mira de francotirador táctica, píldora de ubicación "Plaza Sucre ▾" y campana de notificaciones con punto rojo. Debajo, buscador grande de 48px con icono de lupa y placeholder "¿Qué buscas? pollo, faros, peluquería…" y micrófono naranja. Fila horizontal de chips: "🔥 Ofertas cerca" activo en negro con texto blanco, "Cashea", "Abierto ahora", "Comida". Barra de contexto color crema con punto verde "Estás en Plaza Sucre · 12 ofertas a menos de 500 m" y botón naranja "Activar avisos". Título en mayúsculas condensadas "OFERTAS CERCA DE TI" con subtítulo "Ordenadas por distancia · actualizadas hoy" y enlace naranja "Ver mapa ›".

Tres tarjetas de oferta compactas (~130px): cada una con miniatura cuadrada redondeada de 58px (fondo amarillo con letra "C" / fondo rosa con "0%" / fondo azul con "100"), nombre del negocio y distancia ("El Campanario · a 180 m"), precio grande "$7.99" con precio anterior tachado, título de oferta en negrita ("Pollo asado solo"), etiquetas "● Abierto" en verde y "Cashea 0% inicial" en rojo suave, y a la derecha botón de chat cuadrado verde suave + botón naranja "Ver oferta". Grid de 6 categorías con iconos lineales en cuadros de color pastel: Comida, Belleza, Auto, Salud, Hogar, Tiendas.

Barra de navegación inferior blanca de 68px con 5 pestañas: Inicio (activo naranja), Buscar, botón circular central elevado "Cerca" con icono de radar, Avisos con badge rojo "2" y Mi lista con corazón. Estética limpia, legible, accesible, alta fidelidad, sombras nítidas, sin degradados, sin glassmorphism, sin texto de relleno ilegible. Render de UI real, no foto de manos. Fondo exterior neutro gris claro.
```

## Variantes sugeridas
- **Pantalla de búsqueda:** mismo estilo, campo activo con borde naranja y texto "pollo asado", chips "Cerca de mí" en verde, encabezado "RESULTADOS CERCA DE TI · 2 ofertas y 1 negocio · menos de 1 km", 3 tarjetas tipadas (OFERTA / NEGOCIO) y bloque punteado naranja "¿Buscabas otra cosa?" con sugerencias.
- **Vitrina del negocio:** cabecera con logo "C", título "El Campanario de Catia", "● Abierto hasta 9:00 p. m. · a 180 m de ti · ★ 4.5"; tarjeta hero "OFERTA HOY — POLLO ASADO SOLO — $7.99 (tachado $12.00) Ahorras $4" con chips de pago "Cashea 0% inicial", "Pago Móvil", "Efectivo $"; botones "Ver código" naranja y "Preguntar" verde suave; barra inferior sticky con corazón rojo y botón verde grande "Escribir por WhatsApp".
- **Chat:** header con avatar "C", "Abierto hasta 9:00 p. m."; strip crema de oferta "0% inicial · Pollo asado solo · $7.99"; burbujas blancas del negocio y negras del usuario; chips de preguntas rápidas; composer con campos "María" / "0414-123 45 67", input "Escribe tu mensaje…" y botón enviar naranja.
- **Sheet de avisos cerca:** hoja inferior con título "QUE TE AVISEMOS CUANDO HAYA OFERTAS CERCA", ilustración de radar con 3 pines de negocios, dos bullets de beneficio, botón naranja "Activar avisos cerca de mí" y enlace "Ahora no, prefiero buscar".

## Prompt en inglés (para Midjourney)
```
Flat front-facing mobile app UI mockup, iPhone 15 Pro 390x844, "enCatia" hyperlocal deals app for Catia, Caracas. Latin urban brutalist style: light concrete gray #E7EAEE dotted background, white cards with 1.5px black border and hard 2px offset black shadow, condensed uppercase display type for titles and prices, clean rounded sans body, accent orange #C9340E, offer red #D90429, WhatsApp green #0B7A56, mustard yellow #F5E027. Top bar 52px with tactical crosshair logo + "Plaza Sucre" location pill + bell with red dot. Large 48px search bar "¿Qué buscas? pollo, faros, peluquería…" with orange mic. Horizontal filter chips, first active black "Ofertas cerca". Cream context bar "Estás en Plaza Sucre · 12 ofertas a menos de 500 m" + orange "Activar avisos" button. Heading "OFERTAS CERCA DE TI". Three compact deal cards with 58px rounded square thumbnails, merchant + distance "a 180 m", big price $7.99 with struck $12, green "Abierto" dot, red-tint "Cashea 0% inicial" pill, soft green chat icon button + orange "Ver oferta" button. Six pastel icon category tiles. Bottom navigation 68px with 5 tabs, raised circular orange radar button in center, bell with red badge "2", heart tab. Crisp UI render, high fidelity, accessible, no gradients, no glassmorphism, flat, clean, no hands, neutral light gray backdrop. --ar 9:19.5 --style raw --v 7
```

## Cómo regenerar los mockups reales (HTML → PNG)
Los mockups de `imagenes/` se renderizaron con Playwright desde `mockups/*.html` + `mockups/base.css` (fuentes Barlow Condensed y Plus Jakarta Sans desde Google Fonts, logo real `public/brand/encatia-light.svg`). Para iterar:
1. Edita el HTML/CSS en `docs/ux-audit-mobile-2026-12-19/mockups/`.
2. Ejecuta un script Playwright con viewport 390×844, DPR 2, `deviceScaleFactor: 2`, `waitUntil: 'networkidle'` y `document.fonts.ready` antes de `screenshot`.
3. Sustituye los PNG correspondientes en `imagenes/`.
