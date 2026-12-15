// Fecha y hora: 2026-12-01 18:10:00-04:00
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, ShieldAlert, Sparkles } from 'lucide-react';
import { ENCATIA_SALES_WHATSAPP, getCategoryShortLabel, getSectorShortLabel } from '@/domain/constants';
import { stripSystemGeoCodes } from '@/domain/geo-scanner';
import { collectPermittedDeviceMetadata } from '@/domain/reputation';
import type { Business } from '@/domain/types';
import { useCaptureLeadMutation, useZones } from '@/data/queries';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { LocalNetworkLogo } from '@/components/brand/LocalNetworkLogo';
import {
  collectBusinessImageUrls,
  isGenericCategoryFallbackUrl,
  SmartBusinessImage,
} from '@/components/ui/SmartBusinessImage';
import { useAppStore } from '@/store/useAppStore';

interface CompactBusinessCardProps {
  business: Business;
  zoneLogoUrl?: string;
}

export function CompactBusinessCard({
  business,
  zoneLogoUrl,
}: CompactBusinessCardProps) {
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const captureLead = useCaptureLeadMutation();
  const { dispatchMessage } = useProgrammedMessenger();
  const { data: zones = [] } = useZones();
  const bizZone = zones.find((z) => z.id === (business.zone_id ?? 'zone-catia'));
  const fallbackLogo = zoneLogoUrl || '/brand/default-cover-1x1.png';
  const realImageUrls = useMemo(
    () => collectBusinessImageUrls(business).filter((url) => !isGenericCategoryFallbackUrl(url)),
    [business],
  );

  const handleClaimBusiness = () => {
    captureLead.mutate({
      device_id: visitorIdentity.deviceId,
      business_id: business.id,
      offer_id: null,
      action_type: 'claim_click',
      visitor_name: visitorIdentity.name || undefined,
      visitor_phone: visitorIdentity.phone || undefined,
      skipped_identity: !visitorIdentity.name,
      device_meta: collectPermittedDeviceMetadata(visitorIdentity.deviceId),
    });
    const originUrl =
      typeof window !== 'undefined' ? window.location.origin : 'https://esmasbarato.com';
    const hubHost =
      typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
    void dispatchMessage({
      templateKey: 'claim_business_to_support',
      recipientOverride: ENCATIA_SALES_WHATSAPP,
      recipientLabel: `Reclamo: ${business.name}`,
      businessId: business.id,
      sourceContext: 'compact_card_claim',
      variables: {
        nombre_zona: 'enCatia',
        dominio_hub: hubHost,
        nombre_comercio: business.name,
        url_vitrina: `${originUrl}/comercio/${business.slug}`,
      },
    });
  };

  return (
    <article className="group relative flex overflow-hidden rounded-xl border border-border-subtle bg-card shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md">
      {/* Columna Izquierda: Imagen del local o Logotipo SVG de su localidad */}
      <div className="relative flex w-24 sm:w-28 shrink-0 items-center justify-center overflow-hidden border-r border-border-subtle bg-muted/40 p-1.5">
        <Link
          to={`/comercio/${business.slug}`}
          className="flex h-full w-full items-center justify-center focus:outline-none"
          tabIndex={-1}
        >
          <SmartBusinessImage
            urls={realImageUrls}
            alt={business.name}
            fallbackLogoUrl={fallbackLogo}
            className="h-full w-full rounded-lg object-cover transition-transform duration-200 group-hover:scale-105"
            fallbackClassName="max-h-16 w-auto max-w-[85%] object-contain select-none opacity-85 transition-transform duration-200 group-hover:scale-105 drop-shadow-xs"
          />
        </Link>

        {/* Micro-etiqueta Estándar */}
        <span className="absolute top-1.5 left-1.5 rounded bg-muted/90 px-1 py-0.2 font-mono text-[8px] font-black tracking-wider text-muted-foreground uppercase shadow-xs">
          Estándar
        </span>

        {/* Logo de zona inferior derecha sobre fondo transparente */}
        <div className="pointer-events-none absolute right-1 bottom-0.5">
          <LocalNetworkLogo
            locality={bizZone?.slug ?? 'catia'}
            zoneName={bizZone?.short_name}
            variant="compact"
            forceTheme="dark"
            className="h-12 w-auto drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]"
          />
        </div>
      </div>

      {/* Columna Derecha: Datos comerciales, teléfono, verificar y reclamar */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5 p-2.5 sm:p-3">
        <div>
          <div className="flex items-center justify-between gap-1 text-[10px] font-extrabold text-primary uppercase">
            <span className="truncate">{getCategoryShortLabel(business.category)}</span>
            <span className="shrink-0 text-muted-foreground">
              {getSectorShortLabel(business.sector)}
            </span>
          </div>

          <Link
            to={`/comercio/${business.slug}`}
            className="mt-0.5 block line-clamp-1 text-sm font-extrabold text-foreground transition-colors hover:text-primary"
          >
            {business.name}
          </Link>

          <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
            <MapPin className="h-3 w-3 shrink-0 text-muted-foreground/80" />
            <span className="line-clamp-1">{stripSystemGeoCodes(business.landmark_reference) || 'Ubicación local'}</span>
          </div>
        </div>

        <div className="space-y-1 border-t border-border-subtle/60 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            {business.whatsapp_phone.trim().length >= 7 ? (
              <a
                href={`tel:${business.whatsapp_phone}`}
                className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-background-elevated px-2 py-0.5 font-mono text-[11px] font-extrabold text-foreground transition-colors hover:border-primary hover:text-primary"
                title="Llamar directamente por teléfono"
              >
                <Phone className="h-3 w-3 text-primary" />
                <span>{business.whatsapp_phone}</span>
              </a>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-muted/60 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                <Phone className="h-3 w-3 text-muted-foreground" />
                <span>Por verificar</span>
              </span>
            )}

            <Link
              to={`/publicar?verificar=${encodeURIComponent(business.slug)}`}
              className="inline-flex items-center gap-1 text-[10px] font-black text-warning underline-offset-2 transition-colors hover:text-primary hover:underline"
              title="Carga los datos del local en /publicar para verificar titularidad y contacto real."
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>Verificar comercio</span>
            </Link>
          </div>

          <div className="flex items-center justify-between text-[9.5px] text-muted-foreground/75">
            <Link
              to={`/comercio/${business.slug}`}
              className="font-semibold hover:text-foreground hover:underline"
            >
              Ver detalle
            </Link>
            <button
              type="button"
              onClick={handleClaimBusiness}
              className="inline-flex cursor-pointer items-center gap-0.5 font-medium underline-offset-2 transition-colors hover:text-primary hover:underline"
              title="Reclamar titularidad de este comercio con soporte"
            >
              <ShieldAlert className="h-2.5 w-2.5" />
              Reclamar comercio
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
