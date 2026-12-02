import { useId } from 'react';

export interface ZoneCrosshairLogoProps {
  /** Nombre de la zona o sector a mostrar dentro de la mira (ej. "Catia", "Propatria", "Los Flores") */
  zone?: string;
  /** Fuerza tema claro u oscuro; si se omite, usa las variables CSS del tema activo */
  forceTheme?: 'light' | 'dark';
  /** Clases CSS adicionales para controlar tamaño y espaciado */
  className?: string;
}

/**
 * Componente SVG oficial en[Zona] basado en encatia-dark.svg / encatia-light.svg:
 * - Mantiene intacto el diseño original de la mira táctica rasgada (cx=120, cy=85, r=62).
 * - Mantiene intacto el diseño y ubicación original de "en" (x=68, y=119, rotate(-9)) en Comic Sans MS Bold Italic.
 * - Cambia únicamente el nombre de la zona mediante la prop `zone` usando tipografía Impact condensada.
 */
export function ZoneCrosshairLogo({
  zone = 'CATIA',
  forceTheme,
  className = 'h-20 w-auto',
}: ZoneCrosshairLogoProps) {
  const rawId = useId().replace(/:/g, '');
  const filterId = `rough-zone-${rawId}`;

  const zoneText = (zone || 'CATIA').trim().toUpperCase();
  const len = Math.max(4, zoneText.length);

  // Escala tipográfica sutil solo para nombres largos para que no pierdan legibilidad
  const fontSize = len <= 7 ? 76 : len <= 11 ? 68 : 60;

  // Mantiene el centro exacto en x=120: para nombres cortos el viewBox es exactamente "0 0 240 170"
  const viewBoxWidth = len <= 6 ? 240 : Math.max(240, Math.round(len * (fontSize * 0.48) + 68));
  const minX = 120 - viewBoxWidth / 2;

  const textFill =
    forceTheme === 'dark'
      ? '#FFFFFF'
      : forceTheme === 'light'
        ? '#121417'
        : 'var(--foreground)';

  const cutoutStroke =
    forceTheme === 'dark'
      ? '#121417'
      : forceTheme === 'light'
        ? '#E3E6EA'
        : 'var(--background)';

  const crosshairColor =
    forceTheme === 'dark'
      ? '#505967'
      : forceTheme === 'light'
        ? '#9CA3AF'
        : 'var(--crosshair)';

  return (
    <svg
      viewBox={`${minX} 0 ${viewBoxWidth} 170`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`en${zoneText} — Directorio local de ${zoneText}`}
      className={`select-none ${className}`}
    >
      <defs>
        <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.065"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="2.2"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>

      {/* Diseño original de la mira */}
      <g
        stroke={crosshairColor}
        strokeLinecap="round"
        filter={`url(#${filterId})`}
        opacity="0.88"
      >
        <path d="M 120 24 A 62 62 0 0 1 178 70" strokeWidth="4.0" strokeDasharray="70 8 18 5" />
        <path d="M 180 100 A 62 62 0 0 1 136 146" strokeWidth="3.8" strokeDasharray="46 7 24 6" />
        <path d="M 104 146 A 62 62 0 0 1 60 100" strokeWidth="4.0" strokeDasharray="50 6 16 4" />
        <path d="M 62 69 A 62 62 0 0 1 108 25" strokeWidth="4.2" strokeDasharray="56 5 15 5" />
        <line x1="120" y1="7" x2="120" y2="36" strokeWidth="4.6" />
        <line x1="120" y1="134" x2="120" y2="163" strokeWidth="4.6" />
        <line x1="36" y1="85" x2="67" y2="85" strokeWidth="4.2" />
        <line x1="173" y1="85" x2="204" y2="85" strokeWidth="4.2" />
      </g>

      {/* Nombre de la zona con Impact */}
      <text
        x="120"
        y="110"
        textAnchor="middle"
        fill={textFill}
        style={{
          fontFamily: "Impact, 'Arial Narrow', 'Barlow Condensed', sans-serif",
          fontWeight: 900,
          fontSize: `${fontSize}px`,
          letterSpacing: '-1.5px',
          textTransform: 'uppercase',
        }}
      >
        {zoneText}
      </text>

      {/* Recorte limpio detrás de "en" en su ubicación original */}
      <text
        x="68"
        y="119"
        transform="rotate(-9 68 119)"
        fill={cutoutStroke}
        stroke={cutoutStroke}
        strokeWidth="8.5"
        strokeLinejoin="round"
        style={{
          fontFamily: "'Comic Sans MS', 'Comic Sans', cursive, sans-serif",
          fontWeight: 700,
          fontStyle: 'italic',
          fontSize: '60px',
        }}
      >
        en
      </text>

      {/* Palabra "en" original en Comic Sans MS Bold Italic */}
      <text
        x="68"
        y="119"
        transform="rotate(-9 68 119)"
        fill="#FF5C33"
        style={{
          fontFamily: "'Comic Sans MS', 'Comic Sans', cursive, sans-serif",
          fontWeight: 700,
          fontStyle: 'italic',
          fontSize: '60px',
        }}
      >
        en
      </text>
    </svg>
  );
}
