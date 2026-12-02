import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ExternalLink,
  MapPin,
  MessageCircle,
  MessageSquareQuote,
  Phone,
  Send,
  Ticket,
  X,
} from 'lucide-react';
import { getSectorShortLabel } from '@/domain/constants';
import { collectPermittedDeviceMetadata } from '@/domain/reputation';
import { chatMessageSchema, type ChatMessageFormValues } from '@/domain/schemas';
import { formatCaracasShortDate, isBusinessOpenNow } from '@/domain/time-caracas';
import {
  useBusinessById,
  useBusinessOffers,
  useCaptureLeadMutation,
  useMessages,
  useRecordMetricMutation,
  useSendVisitorMessageMutation,
  useVisitorConversation,
} from '@/data/queries';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const QUICK_PROMPTS = [
  '¿Tienen disponibilidad ahorita?',
  '¿Aceptan Pago Móvil o Cashea?',
  '¿Cuál es el punto de referencia exacto?',
];

export function ChatDrawer() {
  const chatTarget = useAppStore((s) => s.chatTarget);
  const closeChat = useAppStore((s) => s.closeChat);
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const setVisitorIdentity = useAppStore((s) => s.setVisitorIdentity);
  const revealedOfferIds = useAppStore((s) => s.revealedOfferIds);
  const [promptsExpanded, setPromptsExpanded] = useState(true);
  const hasStoredUser = visitorIdentity.name.trim().length > 0;

  const { data: business } = useBusinessById(chatTarget?.businessId);
  const { data: offers = [] } = useBusinessOffers(chatTarget?.businessId);
  const { data: conversation } = useVisitorConversation(
    chatTarget?.businessId,
    visitorIdentity.token,
  );
  const { data: messages = [] } = useMessages(conversation?.id);

  const sendMessage = useSendVisitorMessageMutation();
  const recordMetric = useRecordMetricMutation();
  const captureLead = useCaptureLeadMutation();
  const { dispatchMessage } = useProgrammedMessenger();
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeOffer = chatTarget?.offerId
    ? offers.find((o) => o.id === chatTarget.offerId) ?? null
    : null;

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChatMessageFormValues>({
    resolver: zodResolver(chatMessageSchema),
    defaultValues: {
      visitor_name: visitorIdentity.name,
      visitor_phone: visitorIdentity.phone,
      body: '',
    },
  });

  useEffect(() => {
    if (chatTarget) {
      reset({
        visitor_name: visitorIdentity.name,
        visitor_phone: visitorIdentity.phone,
        body: '',
      });
    }
  }, [chatTarget, visitorIdentity.name, visitorIdentity.phone, reset]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, chatTarget]);

  if (!chatTarget || !business) return null;

  const isInternalInboxOnly = Boolean(chatTarget.internalOnly) || !business.is_verified;
  const openNow = isBusinessOpenNow(business.schedule);

  const onSubmit = async (values: ChatMessageFormValues) => {
    setVisitorIdentity(values.visitor_name, values.visitor_phone ?? '');
    await sendMessage.mutateAsync({
      businessId: business.id,
      offerId: activeOffer?.id ?? null,
      visitorToken: visitorIdentity.token,
      visitorName: values.visitor_name,
      visitorPhone: values.visitor_phone,
      body: values.body,
    });
    if (isInternalInboxOnly) {
      captureLead.mutate({
        device_id: visitorIdentity.deviceId,
        business_id: business.id,
        offer_id: activeOffer?.id ?? null,
        action_type: 'internal_chat',
        visitor_name: values.visitor_name.trim(),
        visitor_phone: values.visitor_phone?.trim() || undefined,
        skipped_identity: false,
        device_meta: collectPermittedDeviceMetadata(visitorIdentity.deviceId),
      });
    }
    setValue('body', '');
  };

  const handleWhatsAppHandoff = () => {
    recordMetric.mutate({
      businessId: business.id,
      eventType: 'whatsapp_click',
      offerId: activeOffer?.id ?? null,
    });

    const hubHost =
      typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';

    if (activeOffer) {
      void dispatchMessage({
        templateKey: 'visitor_to_business_chat_offer',
        recipientOverride: business.whatsapp_phone,
        recipientLabel: business.name,
        businessId: business.id,
        offerId: activeOffer.id,
        sourceContext: 'chat_drawer_whatsapp_offer',
        variables: {
          nombre_comercio: business.name,
          nombre_zona: 'enCatia',
          dominio_hub: hubHost,
          titulo_oferta: activeOffer.title,
          codigo_cupon: activeOffer.coupon_code,
        },
      });
      return;
    }

    void dispatchMessage({
      templateKey: 'visitor_to_business_whatsapp',
      recipientOverride: business.whatsapp_phone,
      recipientLabel: business.name,
      businessId: business.id,
      sourceContext: 'chat_drawer_whatsapp_general',
      variables: {
        nombre_comercio: business.name,
        nombre_zona: 'enCatia',
        dominio_hub: hubHost,
        nombre_sector: getSectorShortLabel(business.sector),
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-asphalt/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Chat directo con ${business.name}`}
      onClick={closeChat}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l-2 border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del chat (al dar click envía a la vitrina del comercio) */}
        <div className="flex items-start justify-between gap-2 border-b-2 border-border bg-asphalt p-4 text-asphalt-foreground">
          <Link
            to={`/comercio/${business.slug}`}
            onClick={closeChat}
            className="group min-w-0 flex-1 rounded-lg transition-colors hover:text-primary"
            title="Ir a la vitrina de este comercio"
          >
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 shrink-0 text-success" />
              <h2 className="truncate font-display text-xl font-black uppercase group-hover:underline">
                {business.name}
              </h2>
              <ExternalLink className="h-4 w-4 shrink-0 text-asphalt-foreground/75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-asphalt-foreground/80">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-primary" />
                {getSectorShortLabel(business.sector)}
              </span>
              <span>·</span>
              <span className={openNow ? 'font-bold text-success' : 'text-asphalt-foreground/60'}>
                {openNow ? '• Abierto ahorita' : 'Cerrado (te responden al abrir)'}
              </span>
              <span>·</span>
              <span className="font-bold text-primary group-hover:underline">
                Ver vitrina
              </span>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5">
            {!promptsExpanded && (
              <button
                type="button"
                onClick={() => setPromptsExpanded(true)}
                aria-label="Mostrar preguntas predefinidas"
                title="Mostrar preguntas predefinidas"
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-primary/50 bg-primary/20 px-2 text-[11px] font-bold text-primary hover:bg-primary hover:text-primary-foreground"
              >
                <MessageSquareQuote className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">Preguntas</span>
              </button>
            )}

            <button
              type="button"
              onClick={closeChat}
              aria-label="Cerrar chat"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-asphalt-foreground/25 text-asphalt-foreground hover:bg-primary"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Contexto de oferta si viene de una promo (enlace a la publicación) */}
        {activeOffer && (
          <div className="flex items-center justify-between gap-2 border-b-2 border-border bg-accent-flash/10 px-4 py-2.5">
            <Link
              to={`/comercio/${business.slug}`}
              onClick={closeChat}
              className="group min-w-0 flex-1 transition-colors"
              title="Ver publicación de esta oferta"
            >
              <div className="flex items-center gap-1.5">
                <p className="truncate text-xs font-extrabold text-foreground group-hover:text-primary group-hover:underline">
                  {activeOffer.title}
                </p>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
              </div>
              <p className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-accent-flash">
                <Ticket className="h-3 w-3" />
                {revealedOfferIds.includes(activeOffer.id)
                  ? `Código: ${activeOffer.coupon_code}`
                  : 'Código promocional activo'}
              </p>
            </Link>
            <Badge variant="flash" className="shrink-0 text-xs">
              {activeOffer.badge_label}
            </Badge>
          </div>
        )}

        {/* Hilo de mensajes */}
        <div
          ref={scrollRef}
          className="flex-1 space-y-3 overflow-y-auto bg-background-elevated p-4"
        >
          {/* Mensaje inicial de bienvenida si aún no hay historial */}
          {messages.length === 0 && (
            <div className="max-w-[85%] rounded-2xl rounded-tl-sm border-2 border-border bg-card p-3 text-xs text-foreground shadow-sm">
              <p className="mb-1 text-[10px] font-extrabold text-primary uppercase">
                {business.name}
              </p>
              <p className="leading-relaxed">{business.welcome_message}</p>
            </div>
          )}

          {messages.map((msg) => {
            if (msg.sender_type === 'system') {
              return (
                <div
                  key={msg.id}
                  className="mx-auto max-w-[90%] rounded-lg border border-border-subtle bg-muted px-3 py-1.5 text-center text-[11px] font-semibold text-muted-foreground"
                >
                  {msg.body}
                </div>
              );
            }

            const isVisitor = msg.sender_type === 'visitor';
            return (
              <div
                key={msg.id}
                className={`flex ${isVisitor ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl border-2 border-border px-3.5 py-2.5 text-xs ${
                    isVisitor
                      ? 'rounded-tr-sm bg-primary text-primary-foreground'
                      : 'rounded-tl-sm bg-card text-foreground'
                  }`}
                >
                  <p className="leading-relaxed font-medium">{msg.body}</p>
                  <span
                    className={`mt-1 block text-right text-[10px] ${
                      isVisitor ? 'text-primary-foreground/80' : 'text-muted-foreground'
                    }`}
                  >
                    {formatCaracasShortDate(msg.created_at)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Preguntas predefinidas en filas (estilo Facebook Chat) + Puente WhatsApp */}
        <div className="space-y-2 border-t border-border-subtle bg-card px-4 pt-2.5">
          {promptsExpanded && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Preguntas sugeridas:
                </span>
                <button
                  type="button"
                  onClick={() => setPromptsExpanded(false)}
                  aria-label="Minimizar preguntas predefinidas"
                  title="Minimizar preguntas predefinidas"
                  className="cursor-pointer rounded-md p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setValue('body', q, { shouldValidate: true })}
                  className="w-full cursor-pointer rounded-xl border border-border-subtle bg-muted/70 px-3 py-2 text-left text-xs font-semibold text-foreground transition-colors hover:border-primary hover:bg-muted"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {isInternalInboxOnly ? (
            <div className="rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-[11px] font-semibold text-foreground">
              Buzón interno de la plataforma: Tu consulta queda registrada para notificar al comercio apenas active su ficha verificada.
            </div>
          ) : (
            <button
              type="button"
              onClick={handleWhatsAppHandoff}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-success bg-success/10 px-3 py-2 text-xs font-extrabold text-foreground hover:bg-success hover:text-success-foreground"
            >
              <Phone className="h-3.5 w-3.5" />
              ¿Prefieres WhatsApp? Seguir chat directo por WhatsApp
            </button>
          )}
        </div>

        {/* Formulario de envío */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-2 border-t border-border-subtle bg-card p-4"
          noValidate
        >
          {!hasStoredUser && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <input
                  {...register('visitor_name')}
                  placeholder="Tu nombre *"
                  aria-label="Tu nombre"
                  className="h-9 w-full rounded-xl border border-border bg-background-elevated px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
                {errors.visitor_name && (
                  <p className="mt-0.5 text-[10px] font-bold text-accent-flash">
                    {errors.visitor_name.message}
                  </p>
                )}
              </div>
              <div>
                <input
                  {...register('visitor_phone')}
                  placeholder="Tu WhatsApp (opcional)"
                  aria-label="Tu WhatsApp opcional"
                  className="h-9 w-full rounded-xl border border-border-subtle bg-background-elevated px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              {...register('body')}
              placeholder="Escribe tu mensaje al negocio..."
              aria-label="Escribe tu mensaje"
              className="h-11 flex-1 rounded-xl border-2 border-border bg-background-elevated px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            <Button
              type="submit"
              variant="success"
              size="icon"
              className="h-11 w-11 shrink-0"
              disabled={isSubmitting}
              aria-label="Enviar mensaje"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          {errors.body && (
            <p className="text-[11px] font-bold text-accent-flash">{errors.body.message}</p>
          )}
        </form>
      </div>
    </div>
  );
}
