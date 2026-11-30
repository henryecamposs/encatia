// Fecha y hora: 2026-11-30 11:47:00-04:00
import { Link } from 'react-router-dom';
import { MapPin, Phone, Sparkles } from 'lucide-react';
import { getCategoryShortLabel, getSectorShortLabel } from '@/domain/constants';
import type { Business } from '@/domain/types';

interface CompactBusinessCardProps {
  business: Business;
  zoneLogoUrl?: string;
}

export function CompactBusinessCard({
  business,
  zoneLogoUrl,
}: CompactBusinessCardProps) {
  const displayImage = business.cover_image_url;
  const fallbackLogo = zoneLogoUrl || '/brand/encatia-light.svg';

  return (
    <article className="group relative flex overflow-hidden rounded-xl border border-border-subtle bg-card shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md">
      {/* Columna Izquierda: Imagen del local o Logotipo SVG de su localidad */}
      <div className="relative flex w-24 sm:w-28 shrink-0 items-center justify-center overflow-hidden border-r border-border-subtle bg-muted/40 p-1.5">
        <Link
          to={`/comercio/${business.slug}`}
          className="flex h-full w-full items-center justify-center focus:outline-none"
          tabIndex={-1}
        >
          {displayImage ? (
            <img
              src={displayImage}
              alt={business.name}
              loading="lazy"
              className="h-full w-full rounded-lg object-cover transition-transform duration-200 group-hover:scale-105"
            />
          ) : (
            <img
              src={fallbackLogo}
              alt={business.name}
              className="max-h-16 w-auto max-w-[85%] object-contain select-none opacity-85 transition-transform duration-200 group-hover:scale-105 drop-shadow-xs"
            />
          )}
        </Link>

        {/* Micro-etiqueta Estándar */}
        <span className="absolute top-1.5 left-1.5 rounded bg-muted/90 px-1 py-0.2 font-mono text-[8px] font-black tracking-wider text-muted-foreground uppercase shadow-xs">
          Estándar
        </span>
      </div>

      {/* Columna Derecha: Datos comerciales, contacto telefónico y botón para subir de nivel */}
      <div className="flex min-w-0 flex-1 flex-col justify-between p-2.5 sm:p-3 gap-1.5">
        {/* Cabecera: Categoría + Nombre */}
        <div>
          <div className="flex items-center justify-between gap-1 text-[10px] font-extrabold text-primary uppercase">
            <span className="truncate">{getCategoryShortLabel(business.category)}</span>
            <span className="shrink-0 text-muted-foreground">
              {getSectorShortLabel(business.sector)}
            </span>
          </div>

          <Link
            to={`/comercio/${business.slug}`}
            className="mt-0.5 block line-clamp-1 text-sm font-extrabold text-foreground hover:text-primary transition-colors"
          >
            {business.name}
          </Link>

          {/* Dirección física breve */}
          <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
            <MapPin className="h-3 w-3 shrink-0 text-muted-foreground/80" />
            <span className="line-clamp-1">{business.landmark_reference || 'Ubicación local'}</span>
          </div>
        </div>

        {/* Fila de Contacto Telefónico (Sin Chat Directo de la plataforma) */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-border-subtle/60">
          <a
            href={`tel:${business.whatsapp_phone}`}
            className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-background-elevated px-2 py-0.5 font-mono text-[11px] font-extrabold text-foreground hover:border-primary hover:text-primary transition-colors"
            title="Llamar directamente por teléfono"
          >
            <Phone className="h-3 w-3 text-primary" />
            <span>{business.whatsapp_phone}</span>
          </a>

          {/* Upsell / Gatillo psicológico para subir a Verificado */}
          <Link
            to="/publicar"
            className="inline-flex items-center gap-1 text-[10px] font-black text-warning hover:text-primary transition-colors underline-offset-2 hover:underline"
            title="Este negocio es de ficha estándar. Activa plan verificado para chat en vivo y catálogo."
          >
            <Sparkles className="h-3 w-3 shrink-0" />
            <span>Verificar comercio</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
