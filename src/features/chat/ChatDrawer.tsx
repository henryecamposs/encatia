// Fecha y hora: 2026-12-19 04:54:27-04:00 (America/Caracas)
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ChevronLeft,
  MessageCircle,
  MessageSquareQuote,
  Phone,
  Send,
  Store,
  X,
} from 'lucide-react';
import { getSectorShortLabel } from '@/domain/constants';
import { collectPermittedDeviceMetadata } from '@/domain/reputation';
import { chatMessageSchema, type ChatMessageFormValues } from '@/domain/schemas';
import { formatOfferPriceDisplay, offerHasNoInitial } from '@/domain/semantic-search';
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
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { useAppStore } from '@/store/useAppStore';
import {
  isGenericCategoryFallbackUrl,
} from '@/components/ui/SmartBusinessImage';

const QUICK_PROMPTS = [
  '¿Aceptan Cashea hoy?',
  '¿Están abiertos?',
  '¿Dónde quedan?',
  '¿Hacen delivery?',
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

  useEffect(() => {
    if (!chatTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeChat();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [chatTarget, closeChat]);

  if (!chatTarget || !business) return null;

  const isInternalInboxOnly = Boolean(chatTarget.internalOnly) || !business.is_verified;
  const hasSchedule = business.schedule
    ? Object.values(business.schedule).some((slot) => Boolean(slot && !slot.closed && slot.open && slot.close))
    : false;
  const openNow = hasSchedule && isBusinessOpenNow(business.schedule);
  const hasValidPhone = business.whatsapp_phone.trim().length >= 7;
  const realCover =
    business.cover_image_url && !isGenericCategoryFallbackUrl(business.cover_image_url)
      ? business.cover_image_url
      : null;
  const bizInitial = business.name.trim().slice(0, 1).toUpperCase() || 'C';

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
      className="fixed inset-0 z-50 flex justify-end bg-asphalt/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Chat directo con ${business.name}`}
      onClick={closeChat}
    >
      <div
        className="flex h-[100dvh] w-full flex-col bg-background sm:max-w-md sm:border-l sm:border-border sm:shadow-[var(--shadow-pop)]"

        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera blanca táctil estilo mockup 4 */}
        <header className="flex items-center gap-2.5 border-b border-border bg-card px-3.5 py-2.5">
          <button
            type="button"
            onClick={closeChat}
            aria-label="Cerrar chat"
            className="hard-icon-btn h-10 w-10"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={2.4} />
          </button>

          <Link
            to={`/comercio/${business.slug}`}
            onClick={closeChat}
            className="flex min-w-0 flex-1 items-center gap-2.5"
            title="Ir a la vitrina de este comercio"
          >
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-visible rounded-[12px] border border-border bg-soft-2">
              {realCover ? (
                <img
                  src={realCover}
                  alt={business.name}
                  className="h-full w-full rounded-[9px] object-cover"
                />
              ) : (
                <span className="font-display text-[22px] font-extrabold text-ink-2">
                  {bizInitial}
                </span>
              )}
              <span
                aria-hidden="true"
                className={`absolute -right-1 -bottom-1 h-3 w-3 rounded-full border border-card ${
                  !hasSchedule || openNow ? 'bg-success' : 'bg-muted-foreground'
                }`}
              />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-[14.5px] leading-tight font-extrabold text-foreground">
                {business.name}
              </h2>
              <p
                className={`truncate text-[11px] font-bold ${
                  openNow ? 'text-success' : 'text-muted-foreground'
                }`}
              >
                {openNow
                  ? 'Abierto ahora · responde rápido'
                  : hasSchedule
                    ? 'Cerrado · te responden al abrir'
                    : `${getSectorShortLabel(business.sector)} · responde rápido`}
              </p>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              to={`/comercio/${business.slug}`}
              onClick={closeChat}
              aria-label="Ver vitrina del negocio"
              title="Ver vitrina"
              className="hard-icon-btn h-10 w-10"
            >
              <Store className="h-[18px] w-[18px]" strokeWidth={2.1} />
            </Link>
            {hasValidPhone && !isInternalInboxOnly && (
              <>
                {/* En móvil: llamada telefónica directa */}
                <a
                  href={`tel:${business.whatsapp_phone}`}
                  aria-label={`Llamar a ${business.name}`}
                  title="Llamar por teléfono"
                  className="hard-icon-btn h-10 w-10 sm:hidden"
                >
                  <Phone className="h-[18px] w-[18px]" strokeWidth={2.1} />
                </a>
                {/* En PC / escritorio: abrir WhatsApp directamente */}
                <button
                  type="button"
                  onClick={handleWhatsAppHandoff}
                  aria-label={`Escribir por WhatsApp a ${business.name}`}
                  title="Abrir en WhatsApp"
                  className="hard-icon-btn hidden h-10 w-10 border-success bg-green-tint text-success sm:inline-flex"
                >
                  <MessageCircle className="h-[18px] w-[18px]" strokeWidth={2.2} />
                </button>
              </>
            )}
          </div>
        </header>

        {/* Strip de oferta anclada o portada del comercio */}
        {activeOffer ? (
          <div className="px-3.5 pt-2.5">
            <div className="flex items-center gap-2.5 rounded-[14px] border border-border bg-amber-tint p-2">
              {(activeOffer.image_url || realCover) && (
                <img
                  src={activeOffer.image_url || realCover!}
                  alt={activeOffer.title}
                  className="h-11 w-11 shrink-0 rounded-[10px] border border-border object-cover"
                />
              )}
              <span className="inline-flex shrink-0 items-center justify-center rounded-[8px] bg-accent-flash px-2 py-1.5 font-display text-[12px] font-extrabold tracking-wide text-white">
                {offerHasNoInitial(activeOffer) ? '0% inicial' : activeOffer.badge_label}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-extrabold text-foreground">
                  {activeOffer.title}
                  {(() => {
                    const pf = formatOfferPriceDisplay(activeOffer);
                    if (
                      pf.text.trim().toLowerCase() === activeOffer.title.trim().toLowerCase() ||
                      pf.text.trim().toLowerCase() === activeOffer.badge_label.trim().toLowerCase()
                    ) {
                      return null;
                    }
                    return ` · ${pf.text}`;
                  })()}
                </p>
                <p className="truncate text-[10.5px] font-semibold text-muted-foreground">
                  {revealedOfferIds.includes(activeOffer.id)
                    ? `Código: ${activeOffer.coupon_code}`
                    : offerHasNoInitial(activeOffer)
                      ? 'Cashea sin pago inicial · hoy'
                      : 'Promoción activa hoy'}
                </p>
              </div>

              <Link
                to={`/comercio/${business.slug}`}
                onClick={closeChat}
                className="inline-flex h-8 shrink-0 items-center rounded-[9px] border border-border bg-card px-2.5 text-[11px] font-extrabold text-foreground hover:bg-muted"
              >
                Ver oferta
              </Link>
            </div>
          </div>
        ) : realCover ? (
          <div className="px-3.5 pt-2.5">
            <Link
              to={`/comercio/${business.slug}`}
              onClick={closeChat}
              className="group relative block h-24 w-full overflow-hidden rounded-[14px] border border-border bg-soft-2"
            >
              <img
                src={realCover}
                alt={business.name}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute right-3 bottom-2 left-3 flex items-end justify-between gap-2 text-white">
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold">{business.name}</p>
                  <p className="truncate text-[10.5px] font-medium text-white/85">
                    {getSectorShortLabel(business.sector)}
                    {business.tagline ? ` · ${business.tagline}` : ''}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-white/95 px-2 py-1 text-[10px] font-extrabold text-foreground">
                  Ver vitrina
                </span>
              </div>
            </Link>
          </div>
        ) : null}

        {/* Hilo de mensajes */}
        <div
          ref={scrollRef}
          className="flex flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain px-3.5 py-3"
        >
          <span className="mx-auto rounded-full bg-muted/90 px-3 py-1 text-[10.5px] font-bold text-muted-foreground">
            Hoy · {formatCaracasShortDate(new Date().toISOString())}
          </span>

          {messages.length === 0 && (
            <div className="enc-bubble-biz">
              <p className="leading-relaxed">
                {business.welcome_message ||
                  `¡Hola! 👋 Bienvenido a ${business.name}. Pregúntanos por precios, Cashea o disponibilidad y te respondemos al momento.`}
              </p>
            </div>
          )}

          {messages.map((msg) => {
            if (msg.sender_type === 'system') {
              return (
                <div
                  key={msg.id}
                  className="mx-auto max-w-[90%] rounded-full border border-border-subtle bg-card px-3 py-1 text-center text-[11px] font-semibold text-muted-foreground"
                >
                  {msg.body}
                </div>
              );
            }

            const isVisitor = msg.sender_type === 'visitor';
            return (
              <div
                key={msg.id}
                className={isVisitor ? 'enc-bubble-me' : 'enc-bubble-biz'}
              >
                <p className="leading-snug">{msg.body}</p>
                <span
                  className={`mt-1 block text-right text-[9.5px] font-semibold ${
                    isVisitor ? 'text-primary-foreground/80' : 'text-muted-foreground'
                  }`}
                >
                  {formatCaracasShortDate(msg.created_at)}
                  {isVisitor ? ' · ✓✓' : ''}
                </span>
              </div>
            );
          })}
        </div>

        {/* Preguntas sugeridas compactas en chips + opción para colapsar */}
        <div className="px-3.5 pb-2">
          {promptsExpanded ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="sr-only">Preguntas sugeridas:</span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q, idx) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setValue('body', q, { shouldValidate: true })}
                      className={`hard-pill min-h-[34px] px-3 text-[11.5px] ${
                        idx === 0
                          ? 'hard-pill-active-green'
                          : 'bg-card text-foreground hover:bg-muted'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setPromptsExpanded(false)}
                  aria-label="Minimizar preguntas predefinidas"
                  title="Ocultar sugerencias"
                  className="ml-1 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPromptsExpanded(true)}
                aria-label="Mostrar preguntas predefinidas"
                className="hard-pill min-h-[30px] px-2.5 text-[11px]"
              >
                <MessageSquareQuote className="h-3.5 w-3.5 text-primary" />
                Sugerencias
              </button>
            </div>
          )}
        </div>

        {/* Composer compacto inferior */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-2 border-t border-border bg-card px-3.5 pt-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom))]"
          noValidate
        >
          {!hasStoredUser && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <input
                  {...register('visitor_name')}
                  placeholder="Tu nombre *"
                  aria-label="Tu nombre"
                  autoComplete="name"
                  className="h-10 w-full rounded-[11px] border border-line-soft bg-background-elevated px-3 text-base font-medium text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none sm:text-xs"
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
                  type="tel"
                  inputMode="tel"
                  placeholder="0414-123 45 67"
                  aria-label="Tu WhatsApp opcional"
                  autoComplete="tel"
                  className="h-10 w-full rounded-[11px] border border-line-soft bg-background-elevated px-3 text-base font-medium text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none sm:text-xs"
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              {...register('body')}
              placeholder="Escribe tu mensaje…"
              aria-label="Escribe tu mensaje"
              enterKeyHint="send"
              className="h-11 min-w-0 flex-1 rounded-[13px] border border-border bg-card px-3.5 text-base font-medium text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none sm:text-sm"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              aria-label="Enviar mensaje"
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-transparent bg-primary text-primary-foreground shadow-[0_4px_10px_rgba(201,52,14,0.22)] active:scale-[0.98] disabled:opacity-50"
            >
              <Send className="h-4.5 w-4.5" />
            </button>
          </div>
          {errors.body && (
            <p className="text-[11px] font-bold text-accent-flash">{errors.body.message}</p>
          )}

          {isInternalInboxOnly ? (
            <p className="text-center text-[11px] font-semibold text-muted-foreground">
              Buzón interno: tu consulta llega al negocio cuando verifique su ficha.
            </p>
          ) : (
            <button
              type="button"
              onClick={handleWhatsAppHandoff}
              className="mx-auto flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-success/15 px-3.5 text-[12px] font-extrabold text-success transition-colors hover:bg-success hover:text-success-foreground"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
              Prefiero seguir por WhatsApp
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
