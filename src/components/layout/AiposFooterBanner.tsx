import { Link } from 'react-router-dom';
import { Receipt, ArrowRight } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

export function AiposFooterBanner() {
  const openAiposModal = useAppStore((s) => s.openAiposModal);

  return (
    <footer className="mt-12 border-t-2 border-border bg-asphalt text-asphalt-foreground">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-5 sm:flex-row">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary sm:inline-flex">
            <Receipt className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold sm:text-base">
              Activa <span className="text-primary">AIPOS Express</span> para facturar tu negocio
            </p>
            <p className="text-xs text-asphalt-foreground/80">
              Organiza tus ventas, inventario y contabilidad desde el móvil, sin complicaciones · Caja, tasa BCV y comprobantes al instante.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openAiposModal(null)}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl border-2 border-primary bg-primary px-4 text-xs font-extrabold tracking-wide text-primary-foreground uppercase transition-transform hover:-translate-y-0.5 hover:bg-primary-hover"
        >
          Activar AIPOS Express
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-asphalt-foreground/15 px-4 py-3 text-center text-[11px] text-asphalt-foreground/65">
        <span>
          © {new Date().getFullYear()} enCatia Hub · Un producto del ecosistema{' '}
          <span className="font-bold text-primary">dPana Soft</span>
        </span>
        <span>·</span>
        <Link to="/terminos" className="font-bold text-asphalt-foreground/85 underline-offset-2 hover:text-primary hover:underline">
          Términos y Condiciones
        </Link>
      </div>
    </footer>
  );
}
