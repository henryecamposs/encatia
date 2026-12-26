// Fecha y hora: 2026-12-02 15:48:10-04:00 (America/Caracas)
import { useState } from 'react';
import { Check, Copy, ExternalLink, Instagram, Share2 } from 'lucide-react';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { appendUtmToUrl, sanitizeHashtag } from '@/domain/message-templates';
import { useProgrammedMessenger } from './useProgrammedMessenger';

interface SocialShareBarProps {
  businessName: string;
  sectorLabel: string;
  zoneName: string;
  publicUrl: string;
  offerTitle?: string;
  couponCode?: string;
  businessId?: string;
  offerId?: string;
  sourceContext: string;
  compact?: boolean;
  titleLabel?: string;
}

export function SocialShareBar({
  businessName,
  sectorLabel,
  zoneName,
  publicUrl,
  offerTitle,
  couponCode,
  businessId,
  offerId,
  sourceContext,
  compact = false,
  titleLabel = 'Compartir en redes sociales',
}: SocialShareBarProps) {
  const { dispatchMessage } = useProgrammedMessenger();
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const baseVars = {
    nombre_comercio: businessName,
    nombre_sector: sectorLabel,
    nombre_zona: zoneName,
    titulo_oferta: offerTitle || `Vitrina Oficial de ${businessName}`,
    codigo_cupon: couponCode || 'DIRECTO',
    hashtag_zona: sanitizeHashtag(zoneName) || 'enCatia',
    hashtag_sector: sanitizeHashtag(sectorLabel) || 'Venezuela',
  };

  const handleChannelShare = async (
    channel: 'instagram' | 'tiktok' | 'facebook' | 'whatsapp',
  ) => {
    const templateMap = {
      instagram: 'share_publication_instagram',
      tiktok: 'share_publication_tiktok',
      facebook: 'share_publication_facebook',
      whatsapp: 'share_publication_whatsapp',
    } as const;

    const urlWithUtm = appendUtmToUrl(publicUrl, channel, offerId ? 'promo_oferta' : 'vitrina_comercio');
    const res = await dispatchMessage({
      templateKey: templateMap[channel],
      variables: {
        ...baseVars,
        url_publicacion: urlWithUtm,
      },
      recipientLabel: `${businessName} (${channel})`,
      shareUrl: urlWithUtm,
      businessId: businessId ?? null,
      offerId: offerId ?? null,
      sourceContext,
      copyToClipboard: channel !== 'whatsapp',
    });

    if (channel === 'instagram') {
      showFeedback(
        res.copiedToClipboard
          ? 'Texto + enlace UTM copiados para Instagram. Pégalo en tu Historia, Reel o Bio.'
          : 'Instagram abierto. Copia el enlace de tu vitrina para compartirlo.',
      );
    } else if (channel === 'tiktok') {
      showFeedback(
        res.copiedToClipboard
          ? 'Guion + hashtags + enlace copiados para TikTok. Pégalo en la descripción de tu video.'
          : 'TikTok abierto para publicar.',
      );
    } else if (channel === 'facebook') {
      showFeedback(
        res.copiedToClipboard
          ? 'Texto promocional copiado y Facebook Sharer abierto.'
          : 'Abriendo ventana para compartir en Facebook.',
      );
    } else {
      showFeedback('Mensaje de difusión enviado a WhatsApp.');
    }
  };

  return (
    <div className={compact ? 'space-y-2' : 'rounded-xl border border-border-subtle bg-background-elevated p-3.5 space-y-2.5'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-foreground">
          <Share2 className="h-3.5 w-3.5 text-primary" />
          {titleLabel}
        </span>
        {feedback && (
          <span className="inline-flex items-center gap-1 rounded-md bg-success/15 px-2 py-0.5 text-[11px] font-bold text-success">
            <Check className="h-3 w-3" />
            {feedback}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void handleChannelShare('instagram')}
          className="urban-btn inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-extrabold text-foreground hover:border-accent-flash hover:text-accent-flash"
        >
          <Instagram className="h-3.5 w-3.5 text-accent-flash" />
          Instagram
        </button>

        <button
          type="button"
          onClick={() => void handleChannelShare('tiktok')}
          className="urban-btn inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-extrabold text-foreground hover:border-primary hover:text-primary"
        >
          <Copy className="h-3.5 w-3.5 text-primary" />
          TikTok
        </button>

        <button
          type="button"
          onClick={() => void handleChannelShare('facebook')}
          className="urban-btn inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-extrabold text-foreground hover:border-primary hover:text-primary"
        >
          <ExternalLink className="h-3.5 w-3.5 text-primary" />
          Facebook
        </button>

        <button
          type="button"
          onClick={() => void handleChannelShare('whatsapp')}
          className="urban-btn inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-success/15 px-2.5 text-[11px] font-extrabold text-success hover:bg-success hover:text-success-foreground"
        >
          <WhatsAppIcon className="h-3.5 w-3.5" />
          WhatsApp
        </button>

        <button
          type="button"
          onClick={async () => {
            const urlWithUtm = appendUtmToUrl(publicUrl, 'share', offerId ? 'promo_oferta' : 'vitrina_comercio');
            const res = await dispatchMessage({
              templateKey: 'share_publication_whatsapp',
              variables: {
                ...baseVars,
                url_publicacion: urlWithUtm,
              },
              recipientLabel: `Compartir ${businessName}`,
              shareUrl: urlWithUtm,
              useNativeShare: true,
              businessId: businessId ?? null,
              offerId: offerId ?? null,
              sourceContext: `${sourceContext}_native_share`,
              copyToClipboard: true,
            });
            showFeedback(
              res.copiedToClipboard
                ? 'Enlace de vitrina copiado para compartir.'
                : 'Compartiendo vitrina...',
            );
          }}
          className="urban-btn inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-extrabold text-foreground hover:border-primary hover:text-primary"
        >
          <Share2 className="h-3.5 w-3.5 text-primary" />
          Compartir
        </button>
      </div>
    </div>
  );
}
