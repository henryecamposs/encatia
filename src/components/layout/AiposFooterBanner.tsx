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
              ¿Tienes negocio en Catia?{' '}
              <span className="text-primary">Factura fácil con AIPOS Express</span>
            </p>
            <p className="text-xs text-asphalt-foreground/75">
              Tarifa mínima preferencial por aparecer en el directorio · Caja, tasa BCV y comprobantes en segundos.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openAiposModal(null)}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl border-2 border-primary bg-primary px-4 text-xs font-extrabold tracking-wide text-primary-foreground uppercase transition-transform hover:-translate-y-0.5 hover:bg-primary-hover"
        >
          Quiero AIPOS Express
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <div className="border-t border-asphalt-foreground/15 px-4 py-3 text-center text-[11px] text-asphalt-foreground/60">
        enCatia · Parroquia Sucre, Caracas, Venezuela · Un producto del ecosistema{' '}
        <span className="font-bold text-primary">dPana Soft</span>
      </div>
    </footer>
  );
}
