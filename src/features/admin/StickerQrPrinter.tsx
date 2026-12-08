import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { BadgeCheck, Printer } from 'lucide-react';
import { getSectorLabel } from '@/domain/constants';
import type { Business } from '@/domain/types';
import { EnCatiaLogo } from '@/components/brand/EnCatiaLogo';
import { Button } from '@/components/ui/Button';

interface StickerQrPrinterProps {
  businesses: Business[];
  selectedBusinessId: string | null;
  onSelectBusinessId: (id: string) => void;
}

export function StickerQrPrinter({
  businesses,
  selectedBusinessId,
  onSelectBusinessId,
}: StickerQrPrinterProps) {
  const [stickerTheme, setStickerTheme] = useState<'dark' | 'light'>('dark');

  const selected =
    businesses.find((b) => b.id === selectedBusinessId) ?? businesses[0] ?? null;

  if (!selected) {
    return (
      <div className="urban-card rounded-2xl p-6 text-sm text-muted-foreground">
        Registra al menos un comercio para generar su Sticker QR imprimible.
      </div>
    );
  }

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://esmasbarato.com';
  const blockParam = selected.block_id ? `&block=${encodeURIComponent(selected.block_id)}` : '';
  const qrUrl = `${origin}/comercio/${selected.slug}?src=qr_fachada${blockParam}`;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Controles */}
      <div className="urban-card space-y-4 rounded-2xl p-5 lg:col-span-5">
        <h2 className="font-display text-2xl font-black uppercase text-foreground">
          Generador de Sticker QR de Calle
        </h2>
        <p className="text-xs text-muted-foreground">
          Pega este sticker en el vidrio o mostrador del local. Cada vecino que pasa escanea el QR, descubre las ofertas del negocio y conoce <strong>enCatia</strong> gratis.
        </p>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            Seleccionar comercio
          </label>
          <select
            value={selected.id}
            onChange={(e) => onSelectBusinessId(e.target.value)}
            className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          >
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({getSectorLabel(b.sector)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-bold uppercase text-foreground">
            Estilo del sticker impreso
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setStickerTheme('dark')}
              className={`h-10 cursor-pointer rounded-xl border-2 text-xs font-extrabold ${
                stickerTheme === 'dark'
                  ? 'border-primary bg-asphalt text-asphalt-foreground'
                  : 'border-border-subtle bg-muted text-foreground'
              }`}
            >
              Asfalto Oscuro (Recomendado)
            </button>
            <button
              type="button"
              onClick={() => setStickerTheme('light')}
              className={`h-10 cursor-pointer rounded-xl border-2 text-xs font-extrabold ${
                stickerTheme === 'light'
                  ? 'border-primary bg-card text-foreground'
                  : 'border-border-subtle bg-muted text-foreground'
              }`}
            >
              Concreto Claro
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-muted/60 p-3 text-xs">
          <p className="font-bold text-foreground">URL codificada en el QR:</p>
          <p className="mt-0.5 break-all font-mono text-[11px] text-primary">{qrUrl}</p>
        </div>

        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => window.print()}
        >
          <Printer className="h-4 w-4" />
          Imprimir / Guardar PDF Sticker
        </Button>
      </div>

      {/* Vista Previa Imprimible */}
      <div className="flex items-center justify-center lg:col-span-7">
        <div className="print-sticker-area">
          <div
            className={`w-full max-w-[320px] rounded-3xl border-4 border-primary p-6 text-center shadow-xl ${
              stickerTheme === 'dark'
                ? 'bg-asphalt text-asphalt-foreground'
                : 'bg-background text-foreground'
            }`}
          >
            <p className="font-display text-sm font-black tracking-[0.22em] text-primary uppercase">
              ★ ESTAMOS ★
            </p>

            <div className="my-1 flex justify-center">
              <EnCatiaLogo variant="full" forceTheme={stickerTheme} className="h-24" />
            </div>

            <div className="mx-auto my-3 inline-flex rounded-2xl border-4 border-border bg-card p-3">
              <QRCodeSVG
                value={qrUrl}
                size={168}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#121417"
              />
            </div>

            <h3 className="font-display text-2xl font-black uppercase leading-tight">
              {selected.name}
            </h3>
            <p className="mt-1 text-xs font-semibold opacity-80">
              {getSectorLabel(selected.sector)}
            </p>

            {selected.is_verified && (
              <div className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-success/20 px-3 py-1 text-[11px] font-extrabold text-success">
                <BadgeCheck className="h-3.5 w-3.5" />
                Local Verificado en Persona
              </div>
            )}

            <p className="mt-3 rounded-xl bg-accent-flash px-3 py-2 text-[11px] font-extrabold tracking-wide text-accent-flash-foreground uppercase">
              Escanea para ver ofertas hoy y escribirnos directo
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
