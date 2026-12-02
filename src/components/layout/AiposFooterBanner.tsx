import { Link } from 'react-router-dom';
import { ArrowRight, Headphones, Mail, Receipt } from 'lucide-react';
import { buildSupportWhatsAppUrl } from '@/domain/reputation';
import { useAppStore } from '@/store/useAppStore';

export function AiposFooterBanner() {
  const openAiposModal = useAppStore((s) => s.openAiposModal);
  const supportUrl = buildSupportWhatsAppUrl();

  return (
    <footer className="mt-12 border-t-2 border-border bg-asphalt text-asphalt-foreground">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-5 sm:flex-row">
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

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 border-t border-asphalt-foreground/15 px-4 py-3 text-center text-[11px] text-asphalt-foreground/75">
        <span>
          © {new Date().getFullYear()} esmasbarato.com · Un producto del ecosistema{' '}
          <span className="font-bold text-primary">dPana Soft</span>
        </span>
        <span className="opacity-50">·</span>
        <a
          href={supportUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-bold text-asphalt-foreground/90 underline-offset-2 hover:text-primary hover:underline"
        >
          <Headphones className="h-3 w-3 text-success" />
          Soporte
        </a>
        <span className="opacity-50">·</span>
        <Link
          to="/terminos"
          className="font-bold text-asphalt-foreground/90 underline-offset-2 hover:text-primary hover:underline"
        >
          Términos y Condiciones
        </Link>
        <span className="opacity-50">·</span>
        <a
          href="mailto:ventas@esmasbarato.com"
          className="inline-flex items-center gap-1 font-mono font-bold text-primary underline-offset-2 hover:underline"
        >
          <Mail className="h-3 w-3" />
          ventas@esmasbarato.com
        </a>
      </div>
    </footer>
  );
}
