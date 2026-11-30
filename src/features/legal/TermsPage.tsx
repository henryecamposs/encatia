import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver al directorio
      </Link>

      <article className="urban-card space-y-5 rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-border-subtle pb-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-border bg-primary text-primary-foreground">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-black uppercase text-foreground">
              Términos y Condiciones de Uso
            </h1>
            <p className="text-xs text-muted-foreground">
              enCatia Hub · Ecosistema dPana Soft · Última actualización: Noviembre 2026
            </p>
          </div>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-foreground">
          <h2 className="font-display text-xl font-black uppercase text-primary">
            1. Naturaleza del Servicio
          </h2>
          <p className="text-muted-foreground">
            enCatia Hub es un directorio hiperlocal y canal de contacto directo que conecta a vecinos y clientes con comercios, talleres y prestadores de servicios de su zona. No actuamos como intermediarios de pago en transacciones entre clientes y comercios.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-foreground">
          <h2 className="font-display text-xl font-black uppercase text-primary">
            2. Registro de Comercios, Verificación y Período de Gracia
          </h2>
          <p className="text-muted-foreground">
            Los comercios que activen un plan de pago (Comercio o VIP, mensual o anual) reciben acceso inmediato para publicar durante un período de observación de 3 días (72 horas) mientras el equipo valida el comprobante de pago. El sello de <strong>Local Verificado</strong> se otorga exclusivamente tras verificación en persona o documental por el equipo de campo.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-foreground">
          <h2 className="font-display text-xl font-black uppercase text-primary">
            3. Contenido, Ofertas y Propiedad Intelectual
          </h2>
          <p className="text-muted-foreground">
            Cada comercio es responsable de la veracidad de sus precios, ofertas, disponibilidad, imágenes y atención por WhatsApp o chat directo. Queda prohibida la publicación de contenido ilegal, engañoso o que infrinja derechos de terceros. Todas las marcas, logotipos y software del Hub pertenecen a dPana Soft.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-foreground">
          <h2 className="font-display text-xl font-black uppercase text-primary">
            4. Privacidad y Ubicación
          </h2>
          <p className="text-muted-foreground">
            La función <em>Ubícame</em> utiliza la geolocalización del navegador o ubicación aproximada por red únicamente para sugerir la zona comercial más cercana y no almacena rastreos continuos del usuario.
          </p>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-success">
            <ShieldCheck className="h-4 w-4" />
            Operación transparente en Venezuela
          </span>
          <Link to="/publicar">
            <Button variant="primary" size="sm">
              Registrar mi negocio
            </Button>
          </Link>
        </div>
      </article>
    </div>
  );
}
