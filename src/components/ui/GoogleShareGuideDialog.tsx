// Fecha y hora: 2026-12-02 14:24:00-04:00 (America/Caracas)
import { useState } from 'react';
import { CheckCircle2, Copy, MapPin, Share2, Store } from 'lucide-react';
import { Button } from './Button';
import { Dialog } from './Dialog';

interface GoogleShareGuideDialogProps {
  open: boolean;
  onClose: () => void;
  onUseExampleUrl?: (url: string) => void;
}

export function GoogleShareGuideDialog({
  open,
  onClose,
  onUseExampleUrl,
}: GoogleShareGuideDialogProps) {
  const [tab, setTab] = useState<'business' | 'maps'>('business');

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="¿Cómo copiar el enlace de tu negocio en Google?"
      subtitle="Sigue estos 3 pasos desde tu teléfono o computadora para cargar tus datos automáticamente."
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
          <button
            type="button"
            onClick={() => setTab('business')}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold transition-colors ${
              tab === 'business'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Store className="h-3.5 w-3.5 text-primary" />
            Google Business (share.google)
          </button>
          <button
            type="button"
            onClick={() => setTab('maps')}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold transition-colors ${
              tab === 'maps'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <MapPin className="h-3.5 w-3.5 text-primary" />
            Google Maps (maps.app.goo.gl)
          </button>
        </div>

        {tab === 'business' ? (
          <div className="space-y-3">
            {/* Captura ilustrativa del Perfil de Empresa en Google */}
            <div className="overflow-hidden rounded-2xl border-2 border-border bg-card shadow-sm">
              <div className="flex items-center justify-between border-b border-border-subtle bg-muted/60 px-3 py-2 text-[11px] font-bold text-muted-foreground">
                <span>google.com — Tu Perfil de Empresa</span>
                <span className="rounded bg-success/15 px-1.5 py-0.5 text-[10px] font-extrabold text-success">
                  1. Busca el nombre de tu local
                </span>
              </div>
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-black text-foreground">Tu Comercio en Catia</p>
                    <p className="text-xs text-muted-foreground">
                      ★★★★★ 4.8 (42 opiniones) · Av. Sucre, Caracas
                    </p>
                  </div>
                  {/* Botón Compartir resaltado */}
                  <div className="relative">
                    <span className="inline-flex animate-pulse items-center gap-1.5 rounded-full border-2 border-primary bg-primary px-3 py-1.5 text-xs font-black text-primary-foreground shadow">
                      <Share2 className="h-3.5 w-3.5" />
                      Compartir
                    </span>
                    <span className="mt-1 block text-center text-[10px] font-black text-primary">
                      2. Clic aquí
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-primary/50 bg-primary/5 px-3 py-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Copy className="h-4 w-4 text-primary" />
                    <span className="font-mono text-[11px] font-bold text-foreground">
                      https://share.google/uzRosdv0ogKRZR6M2
                    </span>
                  </div>
                  <span className="text-[10px] font-black text-primary uppercase">
                    3. Copiar enlace y pegar
                  </span>
                </div>
              </div>
            </div>

            <ol className="space-y-1.5 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                <span>
                  En Google, busca el nombre de tu negocio o entra a tu <strong>Perfil de Empresa</strong>.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                <span>
                  Toca el botón <strong>Compartir</strong> y luego <strong>Copiar enlace</strong>.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                <span>
                  Pégalo en el recuadro y pulsa <strong>Cargar datos</strong>.
                </span>
              </li>
            </ol>

            {onUseExampleUrl && (
              <div className="flex justify-between gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onUseExampleUrl('https://share.google/uzRosdv0ogKRZR6M2');
                    onClose();
                  }}
                >
                  Probar enlace ejemplo
                </Button>
                <Button type="button" variant="primary" size="sm" onClick={onClose}>
                  Entendido
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Captura ilustrativa de Google Maps */}
            <div className="overflow-hidden rounded-2xl border-2 border-border bg-card shadow-sm">
              <div className="flex items-center justify-between border-b border-border-subtle bg-muted/60 px-3 py-2 text-[11px] font-bold text-muted-foreground">
                <span>Google Maps — Ficha del Local</span>
                <span className="rounded bg-success/15 px-1.5 py-0.5 text-[10px] font-extrabold text-success">
                  1. Abre tu ubicación en Maps
                </span>
              </div>
              <div className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-bold text-muted-foreground">
                    Cómo llegar
                  </span>
                  <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-bold text-muted-foreground">
                    Guardar
                  </span>
                  <span className="inline-flex animate-pulse items-center gap-1.5 rounded-full border-2 border-primary bg-primary px-3 py-1 text-[11px] font-black text-primary-foreground shadow">
                    <Share2 className="h-3 w-3" />
                    2. Compartir
                  </span>
                  <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-bold text-muted-foreground">
                    Llamar
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-primary/50 bg-primary/5 px-3 py-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Copy className="h-4 w-4 text-primary" />
                    <span className="font-mono text-[11px] font-bold text-foreground">
                      https://maps.app.goo.gl/EacaRRFgb1qAdQrB8
                    </span>
                  </div>
                  <span className="text-[10px] font-black text-primary uppercase">
                    3. Copiar enlace y pegar
                  </span>
                </div>
              </div>
            </div>

            <ol className="space-y-1.5 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                <span>
                  Abre <strong>Google Maps</strong> y selecciona el pin de tu local comercial.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                <span>
                  Pulsa <strong>Compartir</strong> → <strong>Copiar enlace</strong>.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                <span>
                  Pégalo arriba para importar ubicación exacta, nombre y teléfono.
                </span>
              </li>
            </ol>

            {onUseExampleUrl && (
              <div className="flex justify-between gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onUseExampleUrl('https://maps.app.goo.gl/EacaRRFgb1qAdQrB8');
                    onClose();
                  }}
                >
                  Probar enlace ejemplo
                </Button>
                <Button type="button" variant="primary" size="sm" onClick={onClose}>
                  Entendido
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
