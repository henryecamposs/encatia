// Fecha y hora: 2026-12-02 14:33:00-04:00 (America/Caracas)
import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, Link2, Loader2, MapPin, Sparkles } from 'lucide-react';
import {
  isValidGoogleBusinessOrMapsUrl,
  resolveGoogleBusinessLink,
} from '@/domain/google-link';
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
  const [resolvedResult, setResolvedResult] = useState<ResolvedGoogleBusinessData | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  const lastResolvedUrlRef = useRef<string>('');
  const onImportedRef = useRef(onImported);
  onImportedRef.current = onImported;

  const handleResolve = useCallback(async (targetUrl: string) => {
    const clean = targetUrl.trim();
    if (!clean) {
      setErrorMsg('Pega un enlace compartido de Google Business o Google Maps.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const resolved = await resolveGoogleBusinessLink(clean);
      lastResolvedUrlRef.current = clean;
      setResolvedResult(resolved);
      onImportedRef.current(resolved);
    } catch (err) {
      setResolvedResult(null);
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudieron cargar los datos desde Google.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-resolución tras ingresar o pegar un enlace válido (debounce ~1s)
  useEffect(() => {
    const clean = urlInput.trim();
    if (!clean || !isValidGoogleBusinessOrMapsUrl(clean)) return;
    if (clean === lastResolvedUrlRef.current) return;

    const timer = window.setTimeout(() => {
      void handleResolve(clean);
    }, 950);

    return () => window.clearTimeout(timer);
  }, [urlInput, handleResolve]);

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
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (!e.target.value.trim()) {
                setErrorMsg(null);
                setResolvedResult(null);
                lastResolvedUrlRef.current = '';
              }
            }}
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
          onClick={() => void handleResolve(urlInput)}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Buscando...
            </>
          ) : (
            'Cargar datos'
          )}
        </Button>
      </div>

      {loading && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Consultando ficha en Google...
        </p>
      )}

      {errorMsg && <p className="mt-2 text-xs font-semibold text-accent-flash">{errorMsg}</p>}

      {!loading && resolvedResult && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-success/40 bg-success/10 px-3 py-2 text-xs">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            <div>
              <p className="font-extrabold text-foreground">
                Negocio encontrado: <span className="text-primary">{resolvedResult.name}</span>
              </p>
              {(resolvedResult.address_short || resolvedResult.whatsapp_phone) && (
                <p className="mt-0.5 inline-flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  {resolvedResult.address_short && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-success" />
                      {resolvedResult.address_short}
                    </span>
                  )}
                  {resolvedResult.whatsapp_phone && (
                    <span className="font-mono font-bold text-foreground">
                      · {resolvedResult.whatsapp_phone}
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
          <span className="rounded-md bg-card px-2 py-0.5 text-[10px] font-black text-success uppercase">
            {resolvedResult.source === 'gosom' || resolvedResult.source === 'cache'
              ? 'Ficha completa Google'
              : 'Enlace resuelto'}
          </span>
        </div>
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
