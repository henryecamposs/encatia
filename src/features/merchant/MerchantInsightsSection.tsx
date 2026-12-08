// Fecha y hora: 2026-12-06 12:30:00-04:00 (America/Caracas)
import { useState } from 'react';
import {
  Clock,
  Compass,
  Lightbulb,
  MessageSquareReply,
  Phone,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import { buildWhatsAppUrl } from '@/domain/offer-ranking';
import { formatCaracasShortDate } from '@/domain/time-caracas';
import {
  useBusinessReviews,
  useCapturedLeads,
  useMerchantRecommendations,
  useMerchantTrafficBreakdown,
  useReplyBusinessReviewMutation,
} from '@/data/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface MerchantInsightsSectionProps {
  businessId: string;
  businessName: string;
  merchantPhone: string;
  merchantPin: string;
  onCreateRecommendedOffer: (suggestedTitle?: string) => void;
}

export function MerchantInsightsSection({
  businessId,
  businessName,
  merchantPhone,
  merchantPin,
  onCreateRecommendedOffer,
}: MerchantInsightsSectionProps) {
  const { data: recommendations = [] } = useMerchantRecommendations(businessId);
  const { data: trafficBreakdown = [] } = useMerchantTrafficBreakdown(businessId, 30);
  const { data: capturedLeads = [] } = useCapturedLeads(businessId);
  const { data: reviews = [] } = useBusinessReviews(businessId);
  const replyReview = useReplyBusinessReviewMutation();

  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);

  const totalBreakdownViews = trafficBreakdown.reduce((acc, item) => acc + item.count, 0);
  const identifiedLeads = capturedLeads.filter(
    (l) => !l.skipped_identity && (l.visitor_name || l.visitor_phone),
  );

  const handleSaveReply = async (reviewId: string) => {
    setReplyError(null);
    if (!merchantPin) {
      setReplyError('Cierra sesión e inicia de nuevo con tu PIN para responder reseñas.');
      return;
    }
    try {
      await replyReview.mutateAsync({
        businessId,
        phone: merchantPhone,
        pin: merchantPin,
        reviewId,
        reply: replyDraft,
      });
      setReplyingReviewId(null);
      setReplyDraft('');
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'No se pudo guardar la respuesta.');
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Recomendaciones Inteligentes de Demanda */}
      {recommendations.length > 0 && (
        <section className="urban-card rounded-2xl p-4">
          <div className="mb-3 flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-warning" />
            <h3 className="font-display text-xl font-black uppercase text-foreground">
              Recomendaciones para Vender Más
            </h3>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-muted/40 p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase text-primary">
                      {rec.kind === 'peak_window' ? (
                        <Clock className="h-3.5 w-3.5" />
                      ) : (
                        <TrendingUp className="h-3.5 w-3.5" />
                      )}
                      {rec.title}
                    </span>
                    <Badge variant="muted">{rec.metric_badge}</Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">{rec.description}</p>
                </div>
                {rec.suggested_offer_title && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => onCreateRecommendedOffer(rec.suggested_offer_title)}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Publicar oferta sugerida
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2. Origen de Visitas + Leads Identificados */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="urban-card rounded-2xl p-4">
          <div className="mb-3 flex items-center gap-2">
            <Compass className="h-5 w-5 text-primary" />
            <h3 className="font-display text-xl font-black uppercase text-foreground">
              ¿De dónde llegan tus visitas? (30d)
            </h3>
          </div>
          {trafficBreakdown.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Aún no hay suficientes visitas registradas por canal. Pega tu Sticker QR en la puerta para medir escaneos presenciales.
            </p>
          ) : (
            <div className="space-y-2.5">
              {trafficBreakdown.map((item) => {
                const pct =
                  totalBreakdownViews > 0
                    ? Math.round((item.count / totalBreakdownViews) * 100)
                    : 0;
                return (
                  <div key={item.source} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-foreground">{item.label}</span>
                      <span className="font-mono text-muted-foreground">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.max(pct, 4)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="urban-card rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-success" />
              <h3 className="font-display text-xl font-black uppercase text-foreground">
                Clientes que Descubrieron Cupones
              </h3>
            </div>
            <Badge variant="verified">{identifiedLeads.length}</Badge>
          </div>
          {identifiedLeads.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Cuando un vecino deje su nombre y WhatsApp al descubrir un cupón en tu vitrina, aparecerá aquí listo para contactarlo.
            </p>
          ) : (
            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {identifiedLeads.slice(0, 12).map((lead) => (
                <div
                  key={lead.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-muted/40 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-extrabold text-foreground">
                      {lead.visitor_name || 'Visitante'}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {lead.visitor_phone || 'Sin teléfono'} ·{' '}
                      {formatCaracasShortDate(lead.created_at)}
                    </p>
                  </div>
                  {lead.visitor_phone && (
                    <a
                      href={buildWhatsAppUrl(
                        lead.visitor_phone,
                        `Hola ${lead.visitor_name || ''}, te escribimos de ${businessName} (en esmasbarato.com). Vimos que apartaste nuestro cupón, ¿en qué te ayudamos hoy?`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-success px-2.5 text-[11px] font-bold text-white"
                    >
                      <Phone className="h-3 w-3" />
                      WhatsApp
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 3. Opiniones y Respuesta Pública */}
      <section className="urban-card rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-warning" />
            <h3 className="font-display text-xl font-black uppercase text-foreground">
              Opiniones de Clientes ({reviews.length})
            </h3>
          </div>
        </div>

        {reviews.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Aún no tienes opiniones en plataforma. Invita a tus clientes a escanear tu QR y calificarte.
          </p>
        ) : (
          <div className="space-y-3">
            {reviews.slice(0, 10).map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-border-subtle bg-muted/30 p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-foreground">{rev.author_name}</span>
                    <span className="font-mono font-bold text-warning">
                      {'★'.repeat(rev.rating)}
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {formatCaracasShortDate(rev.created_at)}
                  </span>
                </div>
                {rev.comment && <p className="mt-1 text-muted-foreground">{rev.comment}</p>}

                {rev.merchant_reply && replyingReviewId !== rev.id && (
                  <div className="mt-2 rounded-lg border-l-2 border-primary bg-card px-2.5 py-1.5">
                    <p className="text-[10px] font-extrabold uppercase text-primary">
                      Tu respuesta pública
                    </p>
                    <p className="mt-0.5 text-foreground">{rev.merchant_reply}</p>
                  </div>
                )}

                {replyingReviewId === rev.id ? (
                  <div className="mt-2 space-y-2">
                    <textarea
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      maxLength={400}
                      rows={2}
                      placeholder="Agradece o responde públicamente al cliente..."
                      className="w-full rounded-xl border border-border bg-card p-2 text-xs text-foreground focus:border-primary focus:outline-none"
                    />
                    {replyError && (
                      <p className="text-[11px] font-bold text-accent-flash">{replyError}</p>
                    )}
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={replyReview.isPending || replyDraft.trim().length < 2}
                        onClick={() => void handleSaveReply(rev.id)}
                      >
                        Publicar respuesta
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setReplyingReviewId(null);
                          setReplyDraft('');
                          setReplyError(null);
                        }}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setReplyingReviewId(rev.id);
                      setReplyDraft(rev.merchant_reply ?? '');
                      setReplyError(null);
                    }}
                    className="mt-2 inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                  >
                    <MessageSquareReply className="h-3.5 w-3.5" />
                    {rev.merchant_reply ? 'Editar respuesta' : 'Responder públicamente'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
