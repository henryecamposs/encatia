import { useState } from 'react';
import { ZoneLogo } from '@/components/brand/ZoneLogo';

const SECTOR_EXAMPLES = [
  'Catia',
  'Propatria',
  'Los Flores',
  'Plaza Sucre',
  'Pérez Bonalde',
  'La Silsa',
  'El Valle',
  'Petare',
  'Chacao',
  'El Silencio',
  'Maiquetía',
  'Altamira',
];

export function LogoShowcasePage() {
  const [customZone, setCustomZone] = useState('Catia');

  return (
    <div className="space-y-8 py-4">
      <div className="urban-card rounded-[20px] p-5 sm:p-6">
        <p className="text-xs font-extrabold tracking-widest text-primary">
          Identidad visual · ZoneLogo
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-foreground">
          Ejemplos de Logos por Zona y Sector
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Componente SVG parametrizable: pin naranja con la palabra{' '}
          <strong className="text-foreground">en</strong> en blanco y nombre de zona en{' '}
          <strong className="text-foreground">Outfit ExtraBold</strong>.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={customZone}
            onChange={(e) => setCustomZone(e.target.value)}
            placeholder="Escribe cualquier sector o zona..."
            className="h-10 w-full max-w-xs rounded-xl border border-border bg-background-elevated px-3 text-sm font-bold text-foreground focus:border-primary focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-4">
            <div className="rounded-[14px] border border-border bg-soft-2 px-4 py-2">
              <ZoneLogo zone={customZone} forceTheme="light" className="h-12 w-auto max-w-[220px]" />
            </div>
            <div className="rounded-[14px] border border-border bg-asphalt px-4 py-2">
              <ZoneLogo zone={customZone} forceTheme="dark" className="h-12 w-auto max-w-[220px]" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECTOR_EXAMPLES.map((sector) => (
          <div key={sector} className="urban-card overflow-hidden rounded-[18px]">
            <div className="flex flex-col items-center justify-center border-b border-border bg-soft-2 p-4">
              <ZoneLogo zone={sector} forceTheme="light" className="h-auto max-h-16 w-full max-w-[230px]" />
              <span className="mt-1 text-[10px] font-bold tracking-[0.01em] text-muted-foreground">
                Modo Claro · zone=&quot;{sector}&quot;
              </span>
            </div>
            <div className="flex flex-col items-center justify-center bg-asphalt p-4">
              <ZoneLogo zone={sector} forceTheme="dark" className="h-auto max-h-16 w-full max-w-[230px]" />
              <span className="mt-1 text-[10px] font-bold tracking-[0.01em] text-white/60">
                Modo Oscuro · zone=&quot;{sector}&quot;
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
