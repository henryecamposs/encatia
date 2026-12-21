// Fecha y hora: 2026-12-20 10:42:00-04:00 (America/Caracas)
import { useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Headphones, MapPin, Receipt } from 'lucide-react';
import { ENCATIA_SALES_WHATSAPP } from '@/domain/constants';
import { haversineMeters, resolveZoneRedirectUrl } from '@/domain/geo-scanner';
import { useResolvedZone, useVerifiedBusinesses, useZones } from '@/data/queries';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { useAppStore } from '@/store/useAppStore';
import { ZoneLogo } from '@/components/brand/ZoneLogo';

const FALLBACK_ZONES = [
  { slug: 'catia', label: 'Catia' },
  { slug: 'petare', label: 'Petare' },
  { slug: 'chacao', label: 'Chacao' },
  { slug: 'el-valle', label: 'El Valle' },
  { slug: 'maiquetia', label: 'Maiquetía' },
  { slug: 'el-silencio', label: 'El Silencio' },
];

export function AiposFooterBanner() {
  const navigate = useNavigate();
  const location = useLocation();
  const openAiposModal = useAppStore((s) => s.openAiposModal);
  const openFavoritesDrawer = useAppStore((s) => s.openFavoritesDrawer);
  const setFilter = useAppStore((s) => s.setFilter);
  const activeZoneSlug = useAppStore((s) => s.activeZoneSlug);
  const setActiveZoneSlug = useAppStore((s) => s.setActiveZoneSlug);
  const { data: activeZone } = useResolvedZone(activeZoneSlug);
  const { data: allZones = [] } = useZones();
  const { data: verifiedBusinesses = [] } = useVerifiedBusinesses(activeZone?.id || undefined);
  const { previewMessage, dispatchMessage } = useProgrammedMessenger();
  const hubHost =
    typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';

  const zoneShort = activeZone?.short_name || 'Catia';
  const zoneSlug = activeZone?.slug || 'catia';
  const zoneSectors = (activeZone?.sectors ?? []).slice(0, 8);
  const nearbyLocals = verifiedBusinesses.slice(0, 4);

  // Calcula las 6 zonas más próximas por distancia Haversine a la zona actual
  const nearestZones = useMemo(() => {
    const activeLat = activeZone?.center_lat;
    const activeLng = activeZone?.center_lng;
    const candidates = allZones.filter((z) => z.slug && z.slug !== zoneSlug);

    if (
      candidates.length > 0 &&
      typeof activeLat === 'number' &&
      typeof activeLng === 'number'
    ) {
      return candidates
        .map((z) => {
          const dist =
            typeof z.center_lat === 'number' && typeof z.center_lng === 'number'
              ? haversineMeters(activeLat, activeLng, z.center_lat, z.center_lng)
              : Number.POSITIVE_INFINITY;
          return { slug: z.slug, label: z.short_name || z.name, dist };
        })
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 6);
    }

    return FALLBACK_ZONES.filter((z) => z.slug !== zoneSlug).slice(0, 6);
  }, [allZones, activeZone?.center_lat, activeZone?.center_lng, zoneSlug]);

  const supportPreview = previewMessage({
    templateKey: 'footer_general_support_whatsapp',
    recipientOverride: ENCATIA_SALES_WHATSAPP,
    variables: {
      nombre_zona: 'esmasbarato.com',
      dominio_hub: hubHost,
    },
  });

  return (
    <footer className="mt-10 bg-primary text-primary-foreground">
      <div className="mx-auto max-w-[1220px] px-4 pt-8 sm:px-5">
        <div className="grid grid-cols-1 gap-8 pb-7 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.75fr_0.85fr_0.9fr_1fr]">
          {/* Columna 1: Marca + descripción */}
          <div>
            <Link
              to="/"
              className="inline-flex items-center rounded-xl bg-white/95 px-3 py-1.5 shadow-sm"
            >
              <ZoneLogo zone={zoneShort} className="h-8 w-auto" />
            </Link>
            <p className="mt-3 max-w-[310px] text-xs leading-relaxed font-medium text-white/90">
              La guía de comercios y ofertas de {zoneShort}. Encuentra lo que necesitas cerca, decide
              con datos reales y compra en tu barrio.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-2.5 text-[10.5px] font-extrabold text-white">
                <MapPin className="h-3 w-3 text-white" />
                Hecho en {zoneShort} para {zoneShort}
              </span>
              <button
                type="button"
                onClick={() => openAiposModal(null)}
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-white/30 bg-white px-2.5 text-[10.5px] font-extrabold text-primary hover:bg-white/90"
              >
                <Receipt className="h-3 w-3" />
                AIPOS Express
              </button>
            </div>
          </div>

          {/* Columna 2: Explorar */}
          <div>
            <h4 className="mb-2.5 text-[10.5px] font-extrabold tracking-[0.09em] text-white/80 uppercase">
              Explorar
            </h4>
            <ul className="space-y-1 text-xs font-semibold text-white/95">
              <li>
                <a href="#ofertas-cerca" className="inline-flex py-0.5 hover:underline">
                  Ofertas de hoy
                </a>
              </li>
              <li>
                <Link to={`/zona/${zoneSlug}`} className="inline-flex py-0.5 hover:underline">
                  Mapa de {zoneShort}
                </Link>
              </li>
              <li>
                <a href="#comercios-verificados" className="inline-flex py-0.5 hover:underline">
                  Comercios verificados
                </a>
              </li>
              <li>
                <Link to="/explorar" className="inline-flex py-0.5 hover:underline">
                  Categorías y estados
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openFavoritesDrawer}
                  className="inline-flex cursor-pointer py-0.5 hover:underline"
                >
                  Mi lista
                </button>
              </li>
            </ul>
          </div>

          {/* Columna 3: 6 Zonas más cercanas por proximidad */}
          <div>
            <h4 className="mb-2.5 text-[10.5px] font-extrabold tracking-[0.09em] text-white/80 uppercase">
              Zonas cercanas
            </h4>
            <ul className="space-y-1 text-xs font-semibold text-white/95">
              {nearestZones.map((z) => (
                <li key={z.slug}>
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = allZones.find((az) => az.slug === z.slug);
                      if (chosen) {
                        const targetUrl = resolveZoneRedirectUrl(chosen);
                        if (targetUrl) {
                          window.location.assign(targetUrl);
                          return;
                        }
                      }
                      setFilter('sector', 'all');
                      setActiveZoneSlug(z.slug);
                      if (location.pathname !== '/') {
                        navigate('/');
                      }
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 py-0.5 text-left hover:underline"
                  >
                    {z.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Columna 4: Sectores de la zona actual */}
          <div>
            <h4 className="mb-2.5 text-[10.5px] font-extrabold tracking-[0.09em] text-white/80 uppercase">
              Sectores de {zoneShort}
            </h4>
            {zoneSectors.length === 0 ? (
              <p className="text-xs text-white/80">Todo {zoneShort}</p>
            ) : (
              <ul className="space-y-1 text-xs font-semibold text-white/95">
                {zoneSectors.map((s) => (
                  <li key={s.value}>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeZone?.slug && activeZoneSlug !== activeZone.slug) {
                          setActiveZoneSlug(activeZone.slug);
                        }
                        setFilter('sector', s.value);
                        if (location.pathname !== '/') {
                          navigate('/');
                        }
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex max-w-full cursor-pointer truncate py-0.5 text-left hover:underline"
                    >
                      {s.shortLabel || s.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Columna 5: Locales cerca */}
          <div>
            <h4 className="mb-2.5 text-[10.5px] font-extrabold tracking-[0.09em] text-white/80 uppercase">
              Locales cerca
            </h4>
            <ul className="space-y-1 text-xs font-semibold text-white/95">
              {nearbyLocals.map((biz) => (
                <li key={biz.id}>
                  <Link
                    to={`/comercio/${biz.slug}`}
                    className="inline-flex max-w-full truncate py-0.5 hover:underline"
                  >
                    {biz.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/publicar"
                  className="inline-flex items-center gap-1 py-0.5 font-extrabold text-white underline-offset-2 hover:underline"
                >
                  Publica tu negocio
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Pie legal inferior */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/20 py-4 text-[11px] font-semibold text-white/85">
          <span>
            © {new Date().getFullYear()} en{zoneShort} · esmasbarato.com · Todos los derechos
            reservados
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/terminos" className="hover:text-white">
              Términos
            </Link>
            <Link to="/terminos#privacidad" className="hover:text-white">
              Privacidad
            </Link>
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
              className="inline-flex items-center gap-1 hover:text-white"
            >
              <Headphones className="h-3 w-3 text-white" />
              Soporte
            </a>
            <Link to="/publicar" className="font-bold text-white hover:underline">
              Publica tu negocio
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
