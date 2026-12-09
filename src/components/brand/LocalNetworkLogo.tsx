import { ZoneCrosshairLogo } from './ZoneCrosshairLogo';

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
  const isCompact = variant === 'compact';
  const info = resolveDynamicLocalityInfo(locality, zoneName, zoneLabel);
  const hasHeightClass = /\bh-/.test(className);
  const defaultSizeClass = hasHeightClass ? '' : isCompact ? 'h-11 w-auto' : 'h-20 w-auto';

  return (
    <ZoneCrosshairLogo
      zone={info.name}
      forceTheme={forceTheme}
      className={`${defaultSizeClass} ${className}`.trim()}
    />
  );
}

// Aliases dedicados para máxima conveniencia en imports
export const EnPetareLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="petare" {...props} />;
export const EnChacaoLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="chacao" {...props} />;
export const EnElValleLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="elvalle" {...props} />;
export const EnMaiquetiaLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="maiquetia" {...props} />;
export const EnElSilencioLogo = (props: Omit<LocalNetworkLogoProps, 'locality'>) => <LocalNetworkLogo locality="elsilencio" {...props} />;
