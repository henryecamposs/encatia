import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Headphones, Mail, Receipt } from 'lucide-react';
import { ENCATIA_SALES_WHATSAPP } from '@/domain/constants';
import { stripSystemGeoCodes } from '@/domain/geo-scanner';
import { OFFICIAL_SALES_EMAIL } from '@/domain/message-templates';
import { useGeoAnchors, useResolvedZone } from '@/data/queries';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { useAppStore } from '@/store/useAppStore';

const FEATURED_SEO_STATES = [
  { slug: 'caracas', label: 'enCaracas (Distrito Capital)' },
  { slug: 'la-guaira', label: 'enLaGuaira' },
  { slug: 'miranda', label: 'enMiranda' },
  { slug: 'zulia', label: 'enZulia (Maracaibo)' },
  { slug: 'carabobo', label: 'enCarabobo (Valencia)' },
  { slug: 'lara', label: 'enLara (Barquisimeto)' },
  { slug: 'aragua', label: 'enAragua (Maracay)' },
  { slug: 'nueva-esparta', label: 'enMargarita' },
];

const FEATURED_SEO_ZONES = [
  { slug: 'catia', label: 'enCatia' },
  { slug: 'el-silencio', label: 'enElSilencio' },
  { slug: 'sabana-grande', label: 'enSabanaGrande' },
  { slug: 'el-valle', label: 'enElValle' },
  { slug: 'chacao', label: 'enChacao' },
  { slug: 'petare', label: 'enPetare' },
  { slug: 'maiquetia', label: 'enMaiquetía' },
];

export function AiposFooterBanner() {
  const openAiposModal = useAppStore((s) => s.openAiposModal);
  const activeZoneSlug = useAppStore((s) => s.activeZoneSlug);
  const { data: activeZone } = useResolvedZone(activeZoneSlug);
  const { data: zoneAnchors = [] } = useGeoAnchors(
    activeZone?.id ? { zoneId: activeZone.id } : undefined,
  );
  const popularFooterAnchors = zoneAnchors.filter((a) => a.is_active).slice(0, 4);
  const { previewMessage, dispatchMessage } = useProgrammedMessenger();
  const hubHost =
    typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';

  const supportPreview = previewMessage({
    templateKey: 'footer_general_support_whatsapp',
    recipientOverride: ENCATIA_SALES_WHATSAPP,
    variables: {
      nombre_zona: 'esmasbarato.com',
      dominio_hub: hubHost,
    },
  });

  const salesEmailPreview = previewMessage({
    templateKey: 'footer_sales_email',
    recipientOverride: OFFICIAL_SALES_EMAIL,
    variables: {
      nombre_zona: 'esmasbarato.com',
      dominio_hub: hubHost,
      nombre_contacto: '',
      telefono_comercio: '',
    },
  });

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

      {/* Enlazado interno rastreable para Google Search (24 Estados, Zonas, Sectores y Referencias) */}
      <nav
        aria-label="Directorio territorial de Venezuela"
        className="mx-auto max-w-7xl border-t border-asphalt-foreground/15 px-4 py-4 text-[11px]"
      >
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-asphalt-foreground/80">
          <Link
            to="/explorar"
            className="inline-flex items-center gap-1 font-extrabold text-primary hover:underline"
          >
            <Compass className="h-3.5 w-3.5" />
            Explorar los 24 Estados y Puntos de Referencia de Venezuela
          </Link>
          <span className="opacity-40">|</span>
          {FEATURED_SEO_STATES.map((st) => (
            <Link
              key={st.slug}
              to={`/estado/${st.slug}`}
              className="hover:text-primary hover:underline"
            >
              {st.label}
            </Link>
          ))}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-asphalt-foreground/70">
          <span className="font-bold text-asphalt-foreground/85">Zonas populares:</span>
          {FEATURED_SEO_ZONES.map((z) => (
            <Link key={z.slug} to={`/zona/${z.slug}`} className="hover:text-primary hover:underline">
              {z.label}
            </Link>
          ))}
          {popularFooterAnchors.length > 0 && <span className="opacity-40">·</span>}
          {popularFooterAnchors.map((anchor) => (
            <Link
              key={anchor.id}
              to={`/referencia/${anchor.slug || anchor.id}`}
              className="hover:text-primary hover:underline"
            >
              Cerca de {stripSystemGeoCodes(anchor.name)}
            </Link>
          ))}
        </div>
      </nav>

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 border-t border-asphalt-foreground/15 px-4 py-3 text-center text-[11px] text-asphalt-foreground/75">
        <span>
          © {new Date().getFullYear()} esmasbarato.com ·{' '}
          <span className="font-bold text-primary">by dPana Soft</span>
        </span>
        <span className="opacity-50">·</span>
        <a
          href={supportPreview.targetUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            void dispatchMessage({
              templateKey: 'footer_general_support_whatsapp',
              recipientOverride: ENCATIA_SALES_WHATSAPP,
              recipientLabel: 'Soporte Oficial WhatsApp',
              sourceContext: 'footer_support_whatsapp',
              skipOpen: true,
              variables: {
                nombre_zona: 'esmasbarato.com',
                dominio_hub: hubHost,
              },
            });
          }}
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
          href={salesEmailPreview.targetUrl}
          onClick={() => {
            void dispatchMessage({
              templateKey: 'footer_sales_email',
              recipientOverride: OFFICIAL_SALES_EMAIL,
              recipientLabel: 'Correo Ventas (esmasbarato)',
              sourceContext: 'footer_sales_email',
              skipOpen: true,
              variables: {
                nombre_zona: 'esmasbarato.com',
                dominio_hub: hubHost,
                nombre_contacto: '',
                telefono_comercio: '',
              },
            });
          }}
          className="inline-flex items-center gap-1 font-mono font-bold text-primary underline-offset-2 hover:underline"
        >
          <Mail className="h-3 w-3" />
          ventas@esmasbarato.com
        </a>
        <span className="opacity-50">·</span>
        <Link
          to="/mi-negocio"
          className="font-bold text-asphalt-foreground/90 underline-offset-2 hover:text-primary hover:underline"
        >
          Portal de comercios
        </Link>
      </div>
    </footer>
  );
}
