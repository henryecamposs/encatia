import { useId } from 'react';

export type LocalNetworkLocality =
  | 'catia'
  | 'petare'
  | 'chacao'
  | 'elvalle'
  | 'maiquetia'
  | 'elsilencio';

export type LocalLogoStyle = 'mira-on-en' | 'mira-centered';

interface LocalNetworkLogoProps {
  locality?: LocalNetworkLocality;
  styleMode?: LocalLogoStyle;
  variant?: 'full' | 'compact';
  forceTheme?: 'light' | 'dark';
  className?: string;
}

const LOCALITY_NAMES: Record<LocalNetworkLocality, { name: string; label: string }> = {
  catia: { name: 'CATIA', label: 'enCatia' },
  petare: { name: 'PETARE', label: 'enPetare' },
  chacao: { name: 'CHACAO', label: 'enChacao' },
  elvalle: { name: 'EL VALLE', label: 'enElValle' },
  maiquetia: { name: 'MAIQUETIA', label: 'enMaiquetia' },
  elsilencio: { name: 'EL SILENCIO', label: 'enElsilencio' },
};

export function LocalNetworkLogo({
  locality = 'catia',
  styleMode = 'mira-on-en',
  variant = 'full',
  forceTheme,
  className = '',
}: LocalNetworkLogoProps) {
  const filterId = useId().replace(/:/g, '');
  const isCompact = variant === 'compact';
  const info = LOCALITY_NAMES[locality] ?? LOCALITY_NAMES.catia;

  const textFill =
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

  const primary = 'var(--primary, #FF5C33)';

  if (styleMode === 'mira-on-en') {
    // Opción 1: Mira centrada exactamente en "en"
    const cx = 76;
    const cy = 75;
    const textX = 122;
    const approxTextWidth = info.name.length * 32.5;
    const width = Math.max(240, Math.round(textX + approxTextWidth + 24));
    const r = 50;

    return (
      <svg
        viewBox={`0 0 ${width} 150`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`${info.label} — Directorio local de ${info.name}`}
        className={`${isCompact ? 'h-11 w-auto' : 'h-20 w-auto'} select-none ${className}`}
      >
        <defs>
          <filter id={`rough-${filterId}`} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.065" numOctaves="2" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>

        {/* Mira rústica de líneas rasgadas centrada en "en" */}
        <g stroke={crosshairColor} strokeLinecap="round" filter={`url(#rough-${filterId})`} opacity="0.9">
          <path d={`M ${cx} ${cy - r + 1} A ${r} ${r} 0 0 1 ${cx + 47} ${cy - 12}`} strokeWidth="4.2" strokeDasharray="64 8 16 5" />
          <path d={`M ${cx + 48} ${cy + 12} A ${r} ${r} 0 0 1 ${cx + 13} ${cy + 49}`} strokeWidth="3.8" strokeDasharray="42 7 22 6" />
          <path d={`M ${cx - 13} ${cy + 49} A ${r} ${r} 0 0 1 ${cx - 48} ${cy + 12}`} strokeWidth="4.0" strokeDasharray="48 6 15 4" />
          <path d={`M ${cx - 47} ${cy - 13} A ${r} ${r} 0 0 1 ${cx - 10} ${cy - 48}`} strokeWidth="4.4" strokeDasharray="52 5 14 5" />
          <line x1={cx} y1={cy - r - 12} x2={cx} y2={cy - r + 11} strokeWidth="4.5" />
          <line x1={cx} y1={cy + r - 11} x2={cx} y2={cy + r + 12} strokeWidth="4.5" />
          <line x1={cx - r - 18} y1={cy} x2={cx - r + 7} y2={cy} strokeWidth="4.2" />
          <line x1={cx + r - 7} y1={cy} x2={cx + r + 18} y2={cy} strokeWidth="4.2" />
        </g>

        {/* Nombre de la localidad */}
        <text
          x={textX}
          y="99"
          textAnchor="start"
          fill={textFill}
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 900,
            fontSize: '74px',
            letterSpacing: '-1.5px',
          }}
        >
          {info.name}
        </text>

        {/* Recorte detrás de "en" */}
        <text
          x={cx}
          y={cy + 18}
          textAnchor="middle"
          transform={`rotate(-9 ${cx} ${cy + 18})`}
          fill={cutoutStroke}
          stroke={cutoutStroke}
          strokeWidth="9"
          strokeLinejoin="round"
          style={{
            fontFamily: 'var(--font-script)',
            fontWeight: 700,
            fontSize: '62px',
          }}
        >
          en
        </text>

        {/* Prefijo "en" cursivo dPana */}
        <text
          x={cx}
          y={cy + 18}
          textAnchor="middle"
          transform={`rotate(-9 ${cx} ${cy + 18})`}
          fill={primary}
          style={{
            fontFamily: 'var(--font-script)',
            fontWeight: 700,
            fontSize: '62px',
          }}
        >
          en
        </text>
      </svg>
    );
  }

  // Opción 2: Mira centrada en el nombre de la localidad
  const charWidth = 33;
  const wordWidth = info.name.length * charWidth;
  const width = Math.max(220, Math.round(wordWidth + 90));
  const cx = width / 2;
  const cy = 75;
  const r = 54;

  const startX = cx - (wordWidth / 2);
  const enX = Math.round(startX + 18);
  const enY = cy + 37;

  return (
    <svg
      viewBox={`0 0 ${width} 150`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`${info.label} — Directorio local de ${info.name}`}
      className={`${isCompact ? 'h-11 w-auto' : 'h-20 w-auto'} select-none ${className}`}
    >
      <defs>
        <filter id={`rough-${filterId}`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.065" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>

      {/* Mira centrada en el nombre */}
      <g stroke={crosshairColor} strokeLinecap="round" filter={`url(#rough-${filterId})`} opacity="0.9">
        <path d={`M ${cx} ${cy - r + 1} A ${r} ${r} 0 0 1 ${cx + 51} ${cy - 13}`} strokeWidth="4.2" strokeDasharray="68 8 18 5" />
        <path d={`M ${cx + 52} ${cy + 13} A ${r} ${r} 0 0 1 ${cx + 14} ${cy + 53}`} strokeWidth="3.8" strokeDasharray="45 7 24 6" />
        <path d={`M ${cx - 14} ${cy + 53} A ${r} ${r} 0 0 1 ${cx - 52} ${cy + 13}`} strokeWidth="4.0" strokeDasharray="50 6 16 4" />
        <path d={`M ${cx - 51} ${cy - 14} A ${r} ${r} 0 0 1 ${cx - 10} ${cy - 52}`} strokeWidth="4.4" strokeDasharray="56 5 14 5" />
        <line x1={cx} y1={cy - r - 13} x2={cx} y2={cy - r + 12} strokeWidth="4.5" />
        <line x1={cx} y1={cy + r - 12} x2={cx} y2={cy + r + 13} strokeWidth="4.5" />
        <line x1={cx - r - 20} y1={cy} x2={cx - r + 8} y2={cy} strokeWidth="4.2" />
        <line x1={cx + r - 8} y1={cy} x2={cx + r + 20} y2={cy} strokeWidth="4.2" />
      </g>

      <text
        x={cx}
        y="99"
        textAnchor="middle"
        fill={textFill}
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 900,
          fontSize: '74px',
          letterSpacing: '-1.5px',
        }}
      >
        {info.name}
      </text>

      <text
        x={enX}
        y={enY}
        transform={`rotate(-9 ${enX} ${enY})`}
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

      <text
        x={enX}
        y={enY}
        transform={`rotate(-9 ${enX} ${enY})`}
        fill={primary}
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

// Aliases dedicados para máxima comodidad en imports
export const EnPetareLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="petare" {...props} />;
export const EnChacaoLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="chacao" {...props} />;
export const EnElValleLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="elvalle" {...props} />;
export const EnMaiquetiaLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="maiquetia" {...props} />;
export const EnElSilencioLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="elsilencio" {...props} />;
