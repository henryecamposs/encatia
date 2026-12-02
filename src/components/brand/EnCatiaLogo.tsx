import { ZoneCrosshairLogo } from './ZoneCrosshairLogo';

interface EnCatiaLogoProps {
  variant?: 'full' | 'compact' | 'navbar';
  forceTheme?: 'light' | 'dark';
  className?: string;
}

/**
 * Logotipo Oficial enCatia basado en ZoneCrosshairLogo (Impact + Comic Sans MS Bold Italic).
 */
export function EnCatiaLogo({
  variant = 'full',
  forceTheme,
  className = '',
}: EnCatiaLogoProps) {
  const sizeClass =
    variant === 'navbar'
      ? 'h-16 sm:h-20 w-auto'
      : variant === 'compact'
        ? 'h-11 w-auto'
        : 'h-20 w-auto';

  return (
    <ZoneCrosshairLogo
      zone="CATIA"
      forceTheme={forceTheme}
      className={`${sizeClass} ${className}`}
    />
  );
}
