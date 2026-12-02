import { useState } from 'react';
import { ZoneCrosshairLogo } from '@/components/brand/ZoneCrosshairLogo';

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
      <div className="urban-card rounded-2xl p-5 sm:p-6">
        <p className="text-xs font-black tracking-widest text-primary uppercase">
          Identidad Visual SVG · ZoneCrosshairLogo
        </p>
        <h1 className="mt-1 font-display text-3xl font-black uppercase text-foreground">
          Ejemplos de Logos por Zona y Sector
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Componente SVG parametrizable con la mira original, palabra{' '}
          <strong className="text-foreground">en</strong> en{' '}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">Comic Sans MS Bold Italic</code> y
          nombre de zona en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">Impact</code>.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={customZone}
            onChange={(e) => setCustomZone(e.target.value)}
            placeholder="Escribe cualquier sector o zona..."
            className="h-10 w-full max-w-xs rounded-xl border-2 border-border bg-background-elevated px-3 text-sm font-bold text-foreground focus:border-primary focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-4">
            <div className="rounded-xl border border-border bg-[#E3E6EA] px-4 py-2">
              <ZoneCrosshairLogo zone={customZone} forceTheme="light" className="h-16 w-auto" />
            </div>
            <div className="rounded-xl border border-border bg-[#121417] px-4 py-2">
              <ZoneCrosshairLogo zone={customZone} forceTheme="dark" className="h-16 w-auto" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECTOR_EXAMPLES.map((sector) => (
          <div key={sector} className="urban-card overflow-hidden rounded-2xl">
            <div className="border-b border-border bg-[#E3E6EA] p-4 flex flex-col items-center justify-center">
              <ZoneCrosshairLogo zone={sector} forceTheme="light" className="h-20 w-auto" />
              <span className="mt-1 text-[10px] font-bold tracking-wider text-[#121417]/70 uppercase">
                Modo Claro · zone=&quot;{sector}&quot;
              </span>
            </div>
            <div className="bg-[#121417] p-4 flex flex-col items-center justify-center">
              <ZoneCrosshairLogo zone={sector} forceTheme="dark" className="h-20 w-auto" />
              <span className="mt-1 text-[10px] font-bold tracking-wider text-white/60 uppercase">
                Modo Oscuro · zone=&quot;{sector}&quot;
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
