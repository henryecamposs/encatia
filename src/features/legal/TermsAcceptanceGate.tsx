import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, FileCheck2, ShieldCheck } from 'lucide-react';
import { TERMS_ACCEPTANCE_CLAUSES, TERMS_VERSION } from '@/domain/constants';
import {
  useAcceptBusinessTermsMutation,
  useBusinessById,
  useBusinessBySlug,
} from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

const TERMS_ACCEPTED_STORAGE_PREFIX = 'encatia_terms_accepted_';

function readLocalTermsAccepted(businessId?: string | null): boolean {
  if (!businessId || typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`${TERMS_ACCEPTED_STORAGE_PREFIX}${businessId}`) === '1';
  } catch {
    return false;
  }
}

function writeLocalTermsAccepted(businessId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${TERMS_ACCEPTED_STORAGE_PREFIX}${businessId}`, '1');
  } catch {
    // Ignore storage quota errors
  }
}

export function TermsAcceptanceGate() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const merchantSession = useAppStore((s) => s.merchantSession);
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const acceptMutation = useAcceptBusinessTermsMutation();

  const [dismissedForView, setDismissedForView] = useState(false);
  const [acceptedChecked, setAcceptedChecked] = useState(false);

  const hasAcceptTermsParam =
    searchParams.get('aceptar_terminos') === '1' || searchParams.get('accept_terms') === '1';

  const slugFromPath = useMemo(() => {
    const match = location.pathname.match(/^\/comercio\/([^/]+)\/?$/);
    return match ? decodeURIComponent(match[1] ?? '') : '';
  }, [location.pathname]);

  const isMerchantPortal = location.pathname === '/mi-negocio';

  const { data: businessBySlug } = useBusinessBySlug(
    hasAcceptTermsParam && slugFromPath ? slugFromPath : undefined,
  );
  const { data: businessById } = useBusinessById(
    hasAcceptTermsParam && isMerchantPortal && !slugFromPath
      ? merchantSession?.businessId
      : undefined,
  );

  const targetBusiness = slugFromPath ? businessBySlug : businessById;

  const alreadyAccepted = Boolean(
    targetBusiness &&
      (targetBusiness.metadata?.terms_acceptance?.accepted_at ||
        readLocalTermsAccepted(targetBusiness.id)),
  );

  const stripTermsParam = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('aceptar_terminos');
    next.delete('accept_terms');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    if (hasAcceptTermsParam && targetBusiness && alreadyAccepted) {
      writeLocalTermsAccepted(targetBusiness.id);
      stripTermsParam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasAcceptTermsParam, targetBusiness?.id, alreadyAccepted]);

  const isOpen =
    hasAcceptTermsParam && Boolean(targetBusiness) && !alreadyAccepted && !dismissedForView;

  const handleAccept = async () => {
    if (!targetBusiness || !acceptedChecked) return;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://esmasbarato.com';

    await acceptMutation.mutateAsync({
      businessId: targetBusiness.id,
      termsVersion: TERMS_VERSION,
      termsSnapshot: TERMS_ACCEPTANCE_CLAUSES,
      termsUrl: `${origin}/terminos`,
      deviceId: visitorIdentity.deviceId,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    });

    writeLocalTermsAccepted(targetBusiness.id);
    stripTermsParam();
  };

  const handleDismiss = () => {
    setDismissedForView(true);
    stripTermsParam();
  };

  if (!targetBusiness) return null;

  return (
    <Dialog
      open={isOpen}
      onClose={handleDismiss}
      title="Aceptación de Términos y Condiciones"
      subtitle={`Vitrina oficial de ${targetBusiness.name} · Versión ${TERMS_VERSION}`}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 p-3 text-xs text-foreground">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <p className="font-extrabold">
              ¡Bienvenido al directorio oficial! Antes de continuar, confirma los términos de uso de tu vitrina.
            </p>
            <p className="mt-0.5 text-muted-foreground">
              Solo se solicita una vez. Al aceptar quedará registrada la fecha y hora exacta en el historial de tu comercio.
            </p>
          </div>
        </div>

        <ul className="space-y-2 rounded-xl border border-border-subtle bg-muted/40 p-3 text-xs leading-relaxed text-foreground">
          {TERMS_ACCEPTANCE_CLAUSES.map((clause) => (
            <li key={clause} className="flex items-start gap-2">
              <FileCheck2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
              <span>{clause}</span>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between text-xs">
          <Link
            to="/terminos"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-extrabold text-primary hover:underline"
          >
            Leer Términos y Condiciones completos
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border-2 border-border bg-card p-3 text-xs font-bold text-foreground">
          <input
            type="checkbox"
            checked={acceptedChecked}
            onChange={(e) => setAcceptedChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-primary"
          />
          <span>
            He leído y acepto los Términos y Condiciones de uso para la vitrina de{' '}
            <strong className="text-primary">{targetBusiness.name}</strong>.
          </span>
        </label>

        {acceptMutation.isError && (
          <p className="rounded-lg border border-accent-flash/40 bg-accent-flash/10 px-3 py-2 text-xs font-bold text-accent-flash">
            {acceptMutation.error instanceof Error
              ? acceptMutation.error.message
              : 'No se pudo registrar la aceptación. Intenta nuevamente.'}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={handleDismiss}>
            Ahora no
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={!acceptedChecked || acceptMutation.isPending}
            onClick={() => {
              void handleAccept();
            }}
          >
            <CheckCircle2 className="h-4 w-4" />
            {acceptMutation.isPending ? 'Registrando...' : 'Aceptar términos'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
