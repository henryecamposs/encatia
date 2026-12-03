// Fecha y hora: 2026-12-03 10:06:00-04:00 (America/Caracas)
import { useAppStore } from '@/store/useAppStore';

interface EsMasBaratoLogoProps {
  forceTheme?: 'light' | 'dark';
  className?: string;
}

/**
 * Logotipo oficial de esmasbarato.com (`/brand/esmasbarato-light.svg` y `/brand/esmasbarato-dark.svg`).
 */
export function EsMasBaratoLogo({ forceTheme, className = 'h-16 sm:h-20 w-auto' }: EsMasBaratoLogoProps) {
  const theme = useAppStore((s) => s.theme);
  const resolvedTheme = forceTheme ?? theme;
  const src =
    resolvedTheme === 'dark'
      ? '/brand/esmasbarato-dark.svg'
      : '/brand/esmasbarato-light.svg';

  return (
    <img
      src={src}
      alt="esmasbarato.com"
      className={className}
      decoding="async"
    />
  );
}
