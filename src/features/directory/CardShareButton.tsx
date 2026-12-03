import { Share2 } from 'lucide-react';
import { EMPTY_ZONE_PLACEHOLDER, getSectorLabel } from '@/domain/constants';
import { appendUtmToUrl, buildZoneBaseUrl } from '@/domain/message-templates';
import type { Business } from '@/domain/types';
import { useResolvedZone } from '@/data/queries';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { useAppStore } from '@/store/useAppStore';

interface CardShareButtonProps {
  business: Pick<Business, 'id' | 'slug' | 'name' | 'sector' | 'custom_sector'>;
  offerId?: string;
  offerTitle?: string;
  couponCode?: string;
  sourceContext: string;
}

export function CardShareButton({
  business,
  offerId,
  offerTitle,
  couponCode,
  sourceContext,
}: CardShareButtonProps) {
  const activeZoneSlug = useAppStore((s) => s.activeZoneSlug);
  const { data: activeZone = EMPTY_ZONE_PLACEHOLDER } = useResolvedZone(activeZoneSlug);
  const { dispatchMessage } = useProgrammedMessenger();

  const handleShare = () => {
    const baseUrl = buildZoneBaseUrl(activeZone);
    const shareUrl = appendUtmToUrl(
      `${baseUrl}/comercio/${business.slug}`,
      'whatsapp',
      offerId ? 'compartir_oferta' : 'compartir_comercio',
    );
    const sectorLabel = getSectorLabel(business.sector, business.custom_sector);

    void dispatchMessage({
      templateKey: 'share_publication_whatsapp',
      recipientLabel: offerTitle ? `${business.name} — ${offerTitle}` : business.name,
      businessId: business.id,
      offerId,
      shareUrl,
      useNativeShare: true,
      sourceContext,
      variables: {
        nombre_comercio: business.name,
        nombre_sector: sectorLabel,
        nombre_zona: activeZone.name,
        dominio_zona: activeZone.domain,
        titulo_oferta: offerTitle ?? `Vitrina oficial de ${business.name}`,
        codigo_cupon: couponCode ?? 'VITRINA',
        url_publicacion: shareUrl,
      },
    });
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      title={offerTitle ? `Compartir oferta de ${business.name}` : `Compartir ${business.name}`}
      aria-label={offerTitle ? `Compartir oferta de ${business.name}` : `Compartir ${business.name}`}
      className="inline-flex cursor-pointer items-center justify-center bg-transparent p-0.5 text-muted-foreground transition-transform hover:scale-110 hover:text-success"
    >
      <Share2 className="h-3.5 w-3.5" />
    </button>
  );
}
