import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Receipt,
  Ticket,
  Truck,
} from 'lucide-react';
import {
  DAY_LABELS,
  DAY_ORDER,
  getCategoryLabel,
  getPaymentLabel,
  getSectorLabel,
} from '@/domain/constants';
import { buildWhatsAppUrl } from '@/domain/offer-ranking';
import { isBusinessOpenNow, isExpiredTimestamp } from '@/domain/time-caracas';
import {
  useBusinessBySlug,
  useBusinessOffers,
  useRecordMetricMutation,
} from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function BusinessDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: business, isLoading } = useBusinessBySlug(slug);
  const { data: offers = [] } = useBusinessOffers(business?.id);
  const openChat = useAppStore((s) => s.openChat);
  const openImageViewer = useAppStore((s) => s.openImageViewer);
  const recordMetric = useRecordMetricMutation();
  const trackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (business && trackedRef.current !== business.id) {
      trackedRef.current = business.id;
      recordMetric.mutate({
        businessId: business.id,
        eventType: 'profile_view',
      });
    }
  }, [business, recordMetric]);

  if (isLoading) {
    return <div className="urban-card h-96 animate-pulse rounded-2xl bg-card/70" />;
  }

  if (!business) {
    return (
      <div className="urban-card mx-auto max-w-xl rounded-2xl p-8 text-center">
        <h1 className="font-display text-3xl font-black uppercase text-foreground">
          Comercio no encontrado
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Este enlace puede haber cambiado o el local aún no está publicado enCatia.
        </p>
        <Link to="/" className="mt-4 inline-block">
          <Button variant="primary">Volver al directorio de Catia</Button>
        </Link>
      </div>
    );
  }

  const openNow = isBusinessOpenNow(business.schedule);
  const visibleOffers = offers.filter(
    (o) =>
      o.moderation_status === 'approved' &&
      o.is_active &&
      !isExpiredTimestamp(o.expires_at),
  );

  const handleWhatsAppDirect = () => {
    recordMetric.mutate({
      businessId: business.id,
      eventType: 'whatsapp_click',
    });
    const url = buildWhatsAppUrl(
      business.whatsapp_phone,
      `Hola ${business.name}, te vi en enCatia y quiero consultar por tus servicios.`,
    );
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-20 sm:pb-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a todos los comercios enCatia
      </Link>

      {/* Cabecera Showcase */}
      <div className="urban-card overflow-hidden rounded-2xl">
        <div
          role="button"
          tabIndex={0}
          onClick={() => openImageViewer(business.cover_image_url, business.name)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') openImageViewer(business.cover_image_url, business.name);
          }}
          title="Clic para ver foto completa"
          className="group relative h-56 w-full cursor-zoom-in border-b-2 border-border bg-muted sm:h-72"
        >
          <img
            src={business.cover_image_url}
            alt={business.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-asphalt/85 via-asphalt/25 to-transparent" />

          <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
            <Badge variant={openNow ? 'open' : 'closed'}>
              <span
                className={`h-2 w-2 rounded-full ${
                  openNow ? 'bg-success' : 'bg-muted-foreground'
                }`}
              />
              {openNow ? 'Abierto ahora (Caracas)' : 'Cerrado ahorita'}
            </Badge>
            {business.plan === 'vip' && <Badge variant="vip">Comercio VIP</Badge>}
            {business.is_verified && (
              <Badge variant="verified" className="bg-card/95">
                <BadgeCheck className="h-3.5 w-3.5 text-success" />
                Verificado en persona
              </Badge>
            )}
          </div>

          <div className="absolute right-4 bottom-4 left-4 text-asphalt-foreground">
            <p className="text-xs font-bold tracking-wider text-primary uppercase">
              {getCategoryLabel(business.category)} · {getSectorLabel(business.sector)}
            </p>
            <h1 className="font-display text-3xl font-black uppercase sm:text-5xl">
              {business.name}
            </h1>
            <p className="mt-1 text-sm text-asphalt-foreground/90">{business.tagline}</p>
          </div>
        </div>

        <div className="grid gap-6 p-5 lg:grid-cols-3">
          {/* Columna principal: Descripción, Ofertas y Servicios */}
          <div className="space-y-6 lg:col-span-2">
            <div>
              <h2 className="font-display text-xl font-black uppercase text-foreground">
                Sobre este local / taller
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {business.description}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {business.payment_methods.map((pm) => (
                  <Badge key={pm} variant="payment">
                    {getPaymentLabel(pm)}
                  </Badge>
                ))}
                {business.has_delivery && (
                  <Badge variant="verified">
                    <Truck className="h-3.5 w-3.5" />
                    Delivery / A domicilio
                  </Badge>
                )}
                {business.has_aipos_express && (
                  <Badge variant="primary">
                    <Receipt className="h-3.5 w-3.5 mr-1" />
                    Factura con AIPOS Express
                  </Badge>
                )}
              </div>
            </div>

            {/* Ofertas activas del negocio */}
            {visibleOffers.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-display text-xl font-black uppercase text-foreground">
                  Ofertas activas hoy
                </h2>
                <div className="space-y-3">
                  {visibleOffers.map((offer) => (
                    <div
                      key={offer.id}
                      className="urban-card-sm flex flex-col justify-between gap-3 rounded-xl p-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="flash">{offer.badge_label}</Badge>
                          {offer.price_label && (
                            <span className="font-display text-lg font-black text-primary">
                              {offer.price_label}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-extrabold text-foreground">
                          {offer.title}
                        </h3>
                        <p className="text-xs text-muted-foreground">{offer.description}</p>
                        <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-foreground">
                          <Ticket className="h-3.5 w-3.5 text-accent-flash" />
                          Código en tienda: {offer.coupon_code}
                        </p>
                      </div>
                      <Button
                        variant="success"
                        size="sm"
                        className="shrink-0"
                        onClick={() =>
                          openChat({ businessId: business.id, offerId: offer.id })
                        }
                      >
                        <MessageCircle className="h-4 w-4" />
                        Preguntar oferta
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Vitrina / Servicios sin inventario obligatorio */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-black uppercase text-foreground">
                  Servicios y Vitrina Referencial
                </h2>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  Consulta disponibilidad directa por chat
                </span>
              </div>

              {business.services.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-subtle bg-muted/40 p-4 text-xs text-muted-foreground">
                  Este comercio atiende presupuestos personalizados directo por chat o WhatsApp.
                </div>
              ) : (
                <div className="divide-y divide-border-subtle overflow-hidden rounded-xl border-2 border-border bg-background-elevated">
                  {business.services.map((srv) => (
                    <div
                      key={srv.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {srv.image_url && (
                          <img
                            src={srv.image_url}
                            alt={srv.title}
                            loading="lazy"
                            onClick={() => openImageViewer(srv.image_url!, srv.title)}
                            title="Clic para ampliar imagen"
                            className="h-12 w-12 shrink-0 cursor-zoom-in rounded-lg border border-border object-cover transition-transform hover:scale-105"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-foreground">{srv.title}</p>
                          {srv.description && (
                            <p className="text-xs text-muted-foreground">{srv.description}</p>
                          )}
                        </div>
                      </div>
                      {srv.price_label && (
                        <span className="shrink-0 rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-xs font-extrabold text-primary">
                          {srv.price_label}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

              {/* Galería */}
            {business.gallery_urls.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-display text-xl font-black uppercase text-foreground">
                  Trabajos y Fachada
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {business.gallery_urls.map((url, idx) => (
                    <img
                      key={`${url}-${idx}`}
                      src={url}
                      alt={`${business.name} muestra ${idx + 1}`}
                      loading="lazy"
                      onClick={() => openImageViewer(url, `${business.name} - Muestra ${idx + 1}`)}
                      title="Clic para ampliar imagen"
                      className="h-32 w-full cursor-zoom-in rounded-xl border-2 border-border object-cover transition-transform hover:scale-105"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Columna Lateral: Contacto Directo, Referencia Criolla y Horario */}
          <aside className="space-y-4">
            <div className="urban-card-sm space-y-3 rounded-2xl bg-background-elevated p-4">
              <h3 className="font-display text-lg font-black uppercase text-foreground">
                Contacto sin rodeos
              </h3>

              <Button
                variant="success"
                size="lg"
                className="w-full"
                onClick={() => openChat({ businessId: business.id })}
              >
                <MessageCircle className="h-5 w-5" />
                Abrir Chat Directo
              </Button>

              <Button
                variant="outline"
                size="md"
                className="w-full"
                onClick={handleWhatsAppDirect}
              >
                <Phone className="h-4 w-4 text-success" />
                Escribir por WhatsApp
              </Button>

              <div className="border-t border-border-subtle pt-3">
                <p className="flex items-start gap-2 text-xs font-semibold text-foreground">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-flash" />
                  <span>{business.landmark_reference}</span>
                </p>
                {business.maps_url && (
                  <a
                    href={business.maps_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold text-primary hover:underline"
                  >
                    Cómo llegar en Google Maps
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* Horario Caracas */}
            <div className="urban-card-sm space-y-2.5 rounded-2xl p-4">
              <h3 className="flex items-center gap-1.5 font-display text-lg font-black uppercase text-foreground">
                <Clock className="h-4 w-4 text-primary" />
                Horario (Hora Caracas)
              </h3>
              <ul className="space-y-1.5 text-xs">
                {DAY_ORDER.map((day) => {
                  const slot = business.schedule[day];
                  return (
                    <li
                      key={day}
                      className="flex items-center justify-between border-b border-border-subtle/60 pb-1 last:border-0"
                    >
                      <span className="font-semibold text-muted-foreground">
                        {DAY_LABELS[day]}
                      </span>
                      <span className="font-mono font-bold text-foreground">
                        {slot.closed ? 'Cerrado' : `${slot.open} – ${slot.close}`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </div>

      {/* Barra móvil pegada abajo para acción instantánea */}
      <div className="fixed right-0 bottom-0 left-0 z-30 flex items-center gap-2 border-t-2 border-border bg-card/95 p-3 backdrop-blur-sm sm:hidden">
        <Button
          variant="success"
          size="md"
          className="flex-1"
          onClick={() => openChat({ businessId: business.id })}
        >
          <MessageCircle className="h-4 w-4" />
          Chat directo
        </Button>
        <Button variant="outline" size="md" onClick={handleWhatsAppDirect}>
          <Phone className="h-4 w-4 text-success" />
          WhatsApp
        </Button>
      </div>
    </div>
  );
}
