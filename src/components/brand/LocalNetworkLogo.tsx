import { useId } from 'react';

export type LocalNetworkLocality = string;

interface LocalNetworkLogoProps {
  locality?: LocalNetworkLocality;
  zoneName?: string;
  zoneLabel?: string;
  variant?: 'full' | 'compact';
  forceTheme?: 'light' | 'dark';
  className?: string;
}

const LOCALITY_CONFIG: Record<
  string,
  { name: string; label: string; fontSize: number; letterSpacing: string; w: number }
> = {
  petare: { name: 'PETARE', label: 'enPetare', fontSize: 72, letterSpacing: '-1.2px', w: 260 },
  chacao: { name: 'CHACAO', label: 'enChacao', fontSize: 72, letterSpacing: '-1.2px', w: 260 },
  elvalle: { name: 'EL VALLE', label: 'enElValle', fontSize: 68, letterSpacing: '-1.0px', w: 290 },
  'el-valle': { name: 'EL VALLE', label: 'enElValle', fontSize: 68, letterSpacing: '-1.0px', w: 290 },
  maiquetia: { name: 'MAIQUETÍA', label: 'enMaiquetía', fontSize: 66, letterSpacing: '-1.2px', w: 320 },
  elsilencio: { name: 'EL SILENCIO', label: 'enElSilencio', fontSize: 62, letterSpacing: '-1.0px', w: 360 },
  'el-silencio': { name: 'EL SILENCIO', label: 'enElSilencio', fontSize: 62, letterSpacing: '-1.0px', w: 360 },
  catia: { name: 'CATIA', label: 'enCatia', fontSize: 76, letterSpacing: '-1.5px', w: 240 },
};

function resolveDynamicLocalityInfo(
  locality: string,
  zoneName?: string,
  zoneLabel?: string,
): { name: string; label: string; fontSize: number; letterSpacing: string; w: number } {
  const preset = LOCALITY_CONFIG[locality];
  if (preset && !zoneName) return preset;
  const rawName = (zoneName || preset?.name || locality).split('/')[0]!.trim().toUpperCase();
  const len = Math.max(4, rawName.length);
  const fontSize = len <= 6 ? 74 : len <= 9 ? 66 : len <= 12 ? 56 : 48;
  const w = Math.max(240, Math.round(len * (fontSize * 0.56) + 84));
  const label = zoneLabel || preset?.label || `en${rawName.replace(/\s+/g, '')}`;
  return {
    name: rawName,
    label,
    fontSize,
    letterSpacing: len > 10 ? '-0.8px' : '-1.2px',
    w,
  };
}

export function LocalNetworkLogo({
  locality = 'catia',
  zoneName,
  zoneLabel,
  variant = 'full',
  forceTheme,
  className = '',
}: LocalNetworkLogoProps) {
  const filterId = useId().replace(/:/g, '');
  const isCompact = variant === 'compact';
  const info = resolveDynamicLocalityInfo(locality, zoneName, zoneLabel);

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

  const primary = 'var(--primary, #FF5C33)';

  const viewBoxW = info.w;
  const viewBoxH = 170;
  const cx = viewBoxW / 2;
  const cy = viewBoxH / 2;
  const r = 62;

  // Zona centrada en la mira
  const textX = cx;
  const textY = cy + 25;

  // "en" en la esquina inferior izquierda de la mira
  const enX = cx - 52;
  const enY = cy + 34;

  return (
    <svg
      viewBox={`0 0 ${viewBoxW} ${viewBoxH}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`${info.label} — Directorio local de ${info.name}`}
      className={`${isCompact ? 'h-11 w-auto' : 'h-20 w-auto'} select-none ${className}`}
    >
      <defs>
        <filter id={`rough-${filterId}`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.065" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>

      {/* Mira táctica rasgada centrada */}
      <g stroke={crosshairColor} strokeLinecap="round" filter={`url(#rough-${filterId})`} opacity="0.88">
        <path d={`M ${cx} ${cy - r + 1} A ${r} ${r} 0 0 1 ${cx + 58} ${cy - 15}`} strokeWidth="4.0" strokeDasharray="70 8 18 5" />
        <path d={`M ${cx + 60} ${cy + 15} A ${r} ${r} 0 0 1 ${cx + 16} ${cy + 61}`} strokeWidth="3.8" strokeDasharray="46 7 24 6" />
        <path d={`M ${cx - 16} ${cy + 61} A ${r} ${r} 0 0 1 ${cx - 60} ${cy + 15}`} strokeWidth="4.0" strokeDasharray="50 6 16 4" />
        <path d={`M ${cx - 58} ${cy - 16} A ${r} ${r} 0 0 1 ${cx - 12} ${cy - 60}`} strokeWidth="4.2" strokeDasharray="56 5 15 5" />
        <line x1={cx} y1={cy - r - 16} x2={cx} y2={cy - r + 13} strokeWidth="4.6" />
        <line x1={cx} y1={cy + r - 13} x2={cx} y2={cy + r + 16} strokeWidth="4.6" />
        <line x1={cx - r - 22} y1={cy} x2={cx - r + 9} y2={cy} strokeWidth="4.2" />
        <line x1={cx + r - 9} y1={cy} x2={cx + r + 22} y2={cy} strokeWidth="4.2" />
      </g>

      {/* Nombre de la zona centrado exactamente en la mira */}
      <text
        x={textX}
        y={textY}
        textAnchor="middle"
        fill={textFill}
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 900,
          fontSize: `${info.fontSize}px`,
          letterSpacing: info.letterSpacing,
          textTransform: 'uppercase',
        }}
      >
        {info.name}
      </text>

      {/* Recorte protector detrás de 'en' */}
      <text
        x={enX}
        y={enY}
        transform={`rotate(-9 ${enX} ${enY})`}
        fill={cutoutStroke}
        stroke={cutoutStroke}
        strokeWidth="8.5"
        strokeLinejoin="round"
        style={{
          fontFamily: 'var(--font-script)',
          fontWeight: 700,
          fontSize: '60px',
        }}
      >
        en
      </text>

      {/* Prefijo 'en' en la esquina de la mira */}
      <text
        x={enX}
        y={enY}
        transform={`rotate(-9 ${enX} ${enY})`}
        fill={primary}
        style={{
          fontFamily: 'var(--font-script)',
          fontWeight: 700,
          fontSize: '60px',
        }}
      >
        en
      </text>
    </svg>
  );
}

// Aliases dedicados para máxima conveniencia en imports
export const EnPetareLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="petare" {...props} />;
export const EnChacaoLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="chacao" {...props} />;
export const EnElValleLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="elvalle" {...props} />;
export const EnMaiquetiaLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="maiquetia" {...props} />;
export const EnElSilencioLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="elsilencio" {...props} />;
