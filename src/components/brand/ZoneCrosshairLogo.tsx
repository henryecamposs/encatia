import { ZoneLogo, type ZoneLogoProps } from './ZoneLogo';

/** @deprecated Usa `ZoneLogo`. Se mantiene como alias de compatibilidad. */
export type ZoneCrosshairLogoProps = ZoneLogoProps;

/**
 * Alias histórico de `ZoneLogo`. El logotipo vigente es el pin naranja con «en»
 * + nombre de la zona en Outfit ExtraBold.
 */
export function ZoneCrosshairLogo(props: ZoneCrosshairLogoProps) {
  return <ZoneLogo {...props} />;
}
