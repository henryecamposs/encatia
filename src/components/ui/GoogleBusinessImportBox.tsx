// Fecha y hora: 2026-12-02 14:24:00-04:00 (America/Caracas)
import { useState } from 'react';
import { CheckCircle2, HelpCircle, Link2, Loader2, Sparkles } from 'lucide-react';
import { resolveGoogleBusinessLink } from '@/domain/google-link';
import type { ResolvedGoogleBusinessData } from '@/domain/types';
import { Button } from './Button';
import { GoogleShareGuideDialog } from './GoogleShareGuideDialog';

interface GoogleBusinessImportBoxProps {
  onImported: (data: ResolvedGoogleBusinessData) => void;
}

export function GoogleBusinessImportBox({ onImported }: GoogleBusinessImportBoxProps) {
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  const handleResolve = async (targetUrl?: string) => {
    const clean = (targetUrl ?? urlInput).trim();
    if (!clean) {
      setErrorMsg('Pega un enlace compartido de Google Business o Google Maps.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const resolved = await resolveGoogleBusinessLink(clean);
      onImported(resolved);
      const sourceLabel =
        resolved.source === 'gosom' || resolved.source === 'cache'
          ? 'ficha completa de Google'
          : 'enlace de Google';
      setSuccessMsg(
        `Datos cargados desde ${sourceLabel}: "${resolved.name}". Revisa y ajusta si lo necesitas.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudieron cargar los datos desde Google.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <p className="text-xs font-black uppercase text-foreground">
            ¿Ya estás en Google Business o Google Maps? Importa tus datos en 1 clic
          </p>
        </div>
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="inline-flex cursor-pointer items-center gap-1 text-xs font-extrabold text-primary hover:underline"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          ¿Cómo copiar el enlace?
        </button>
      </div>

      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Pega aquí: https://share.google/... o https://maps.app.goo.gl/..."
            aria-label="Enlace de Google Business o Google Maps"
            className="h-10 w-full rounded-xl border-2 border-border bg-card pr-3 pl-9 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
          />
        </div>
        <Button
          type="button"
          variant="primary"
          size="md"
          disabled={loading}
          onClick={() => void handleResolve()}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando...
            </>
          ) : (
            'Cargar datos'
          )}
        </Button>
      </div>

      {errorMsg && <p className="mt-2 text-xs font-semibold text-accent-flash">{errorMsg}</p>}
      {successMsg && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-success">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          {successMsg}
        </p>
      )}

      <GoogleShareGuideDialog
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onUseExampleUrl={(example) => {
          setUrlInput(example);
          void handleResolve(example);
        }}
      />
    </div>
  );
}
