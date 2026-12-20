import type { CSSProperties } from 'react';

export interface ZoneLogoProps {
  /** Nombre de la zona o sector a mostrar (ej. "Catia", "Propatria", "Los Flores") */
  zone?: string;
  /** Fuerza tema claro u oscuro; si se omite, usa las variables CSS del tema activo */
  forceTheme?: 'light' | 'dark';
  /** Clases CSS adicionales para controlar tamaño y espaciado */
  className?: string;
  /** `full` = pin + nombre de la zona; `mark` = solo el pin */
  variant?: 'full' | 'mark';
}

function formatZoneWordmark(zone: string): string {
  const cleaned = (zone || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'Catia';
  return cleaned
    .toLocaleLowerCase('es-VE')
    .split(' ')
    .map((part) => (part ? part.charAt(0).toLocaleUpperCase('es-VE') + part.slice(1) : part))
    .join(' ');
}

/**
 * Logotipo oficial en[Zona]: pin naranja con «en» en blanco + nombre de la zona
 * en Outfit ExtraBold (tracking negativo). Un solo componente para todas las zonas,
 * cabeceras, footer, favicon y redes.
 */
export function ZoneLogo({
  zone = 'Catia',
  forceTheme,
  className = 'h-10 w-auto',
  variant = 'full',
}: ZoneLogoProps) {
  const displayZone = formatZoneWordmark(zone);
  const zoneText = displayZone.toLocaleUpperCase('es-VE');

  const textFill =
    forceTheme === 'dark' ? '#F3F4F6' : forceTheme === 'light' ? '#111827' : 'var(--foreground)';

  const pin = (
    <>
      {/* Base 3D oscura del isotipo pin */}
      <path
        d="M32 6.5C19.6 6.5 9.5 16.4 9.5 28.8c0 15.2 17.8 29.7 21.1 32.1a2.3 2.3 0 0 0 2.8 0C36.7 58.5 54.5 44 54.5 28.8 54.5 16.4 44.4 6.5 32 6.5Z"
        fill="#C9340E"
      />
      {/* Cara principal naranja vibrante (#FF5C33) */}
      <path
        d="M32 3.5C19.6 3.5 9.5 13.4 9.5 25.8c0 14.5 17.8 28.4 21.1 30.8a2.3 2.3 0 0 0 2.8 0C36.7 54.2 54.5 40.3 54.5 25.8 54.5 13.4 44.4 3.5 32 3.5Z"
        fill="#FF5C33"
      />
      <text
        x="32"
        y="32.2"
        textAnchor="middle"
        fill="#FFFFFF"
        style={{
          fontFamily: "'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif",
          fontWeight: 800,
          fontSize: '23px',
          letterSpacing: '-0.9px',
        }}
      >
        en
      </text>
    </>
  );

  if (variant === 'mark') {
    return (
      <svg
        viewBox="0 0 64 64"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`en${zoneText} — Directorio local de ${zoneText}`}
        className={`block select-none ${className}`}
      >
        {pin}
      </svg>
    );
  }

  const fontSize = 42;
  const textStart = 73;
  const trackWidth = -0.04 * fontSize;
  // Ancho aproximado del wordmark para un viewBox ajustado (Outfit ExtraBold)
  const approxCharWidth = fontSize * 0.56 + trackWidth;
  const viewBoxWidth = Math.max(190, Math.round(textStart + Math.max(displayZone.length, 4) * approxCharWidth + 6));

  const wordmarkStyle: CSSProperties = {
    fontFamily: "'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif",
    fontWeight: 800,
    fontSize: `${fontSize}px`,
    letterSpacing: '-0.04em',
  };

  return (
    <svg
      viewBox={`0 0 ${viewBoxWidth} 64`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`en${zoneText} — Directorio local de ${zoneText}`}
      className={`block select-none ${className}`}
    >
      {pin}
      <text x={textStart} y="47.5" fill={textFill} style={wordmarkStyle}>
        {displayZone}
      </text>
    </svg>
  );
}
