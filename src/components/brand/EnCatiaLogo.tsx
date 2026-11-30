import { useId } from 'react';

interface EnCatiaLogoProps {
  variant?: 'full' | 'compact' | 'navbar';
  forceTheme?: 'light' | 'dark';
  className?: string;
}

/**
 * Logotipo Oficial enCatia Versión 2:
 * - Mira circular con líneas rasgadas en segundo plano
 * - Palabra CATIA condensada de alto impacto (C abierta y clara)
 * - Prefijo "en" cursivo naranja dPana (#FF5C33) en la parte inferior izquierda con recorte limpio
 */
export function EnCatiaLogo({
  variant = 'full',
  forceTheme,
  className = '',
}: EnCatiaLogoProps) {
  const filterId = useId().replace(/:/g, '');
  const sizeClass =
    variant === 'navbar'
      ? 'h-16 sm:h-20 w-auto'
      : variant === 'compact'
        ? 'h-11 w-auto'
        : 'h-20 w-auto';

  const catiaFill =
    forceTheme === 'dark'
      ? '#F4F5F7'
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
      ? '#4B5563'
      : forceTheme === 'light'
        ? '#9CA3AF'
        : 'var(--crosshair)';

  return (
    <svg
      viewBox="0 0 220 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="enCatia — Directorio local de Catia, Caracas"
      className={`${sizeClass} select-none ${className}`}
    >
      <defs>
        <filter id={`rough-${filterId}`} x="-10%" y="-10%" width="120%" height="120%">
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
            scale="2.4"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>

      {/* Mira rústica de líneas rasgadas en segundo plano */}
      <g
        stroke={crosshairColor}
        strokeLinecap="round"
        filter={`url(#rough-${filterId})`}
        opacity="0.9"
      >
        <path
          d="M 110 22 A 54 54 0 0 1 161 62"
          strokeWidth="4.2"
          strokeDasharray="68 8 18 5"
        />
        <path
          d="M 162 88 A 54 54 0 0 1 124 128"
          strokeWidth="3.8"
          strokeDasharray="45 7 24 6"
        />
        <path
          d="M 96 128 A 54 54 0 0 1 58 88"
          strokeWidth="4"
          strokeDasharray="50 6 16 4"
        />
        <path
          d="M 59 61 A 54 54 0 0 1 100 23"
          strokeWidth="4.4"
          strokeDasharray="56 5 14 5"
        />
        {/* Marcas N / S / E / O */}
        <line x1="110" y1="8" x2="110" y2="33" strokeWidth="4.5" />
        <line x1="110" y1="117" x2="110" y2="142" strokeWidth="4.5" />
        <line x1="36" y1="75" x2="62" y2="75" strokeWidth="4.2" />
        <line x1="158" y1="75" x2="184" y2="75" strokeWidth="4.2" />
      </g>

      {/* Palabra CATIA condensada de alto impacto */}
      <text
        x="112"
        y="99"
        textAnchor="middle"
        fill={catiaFill}
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 900,
          fontSize: '74px',
          letterSpacing: '-1.5px',
        }}
      >
        CATIA
      </text>

      {/* Recorte limpio detrás de "en" para alto contraste */}
      <text
        x="52"
        y="112"
        transform="rotate(-9 52 112)"
        fill={cutoutStroke}
        stroke={cutoutStroke}
        strokeWidth="9"
        strokeLinejoin="round"
        style={{
          fontFamily: 'var(--font-script)',
          fontWeight: 700,
          fontSize: '58px',
        }}
      >
        en
      </text>

      {/* Prefijo "en" cursivo naranja dPana en la esquina inferior izquierda de CATIA */}
      <text
        x="52"
        y="112"
        transform="rotate(-9 52 112)"
        fill="var(--primary)"
        style={{
          fontFamily: 'var(--font-script)',
          fontWeight: 700,
          fontSize: '58px',
        }}
      >
        en
      </text>
    </svg>
  );
}
