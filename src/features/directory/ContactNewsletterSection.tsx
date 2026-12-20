// Fecha y hora: 2026-12-19 09:08:00-04:00 (America/Caracas)
import { useState, type FormEvent } from 'react';
import { BellRing, CheckCircle2, Mail, MessageCircle, Send } from 'lucide-react';
import {
  useCreateContactMessageMutation,
  useSubscribeNewsletterMutation,
} from '@/data/queries';
import { ENCATIA_SALES_WHATSAPP } from '@/domain/constants';
import { getOrCreateDeviceId } from '@/domain/reputation';
import { useAppStore } from '@/store/useAppStore';

interface ContactNewsletterSectionProps {
  zoneId: string;
  zoneName: string;
}

export function ContactNewsletterSection({ zoneId, zoneName }: ContactNewsletterSectionProps) {
  const addNotification = useAppStore((s) => s.addNotification);
  const createContact = useCreateContactMessageMutation();
  const subscribeNewsletter = useSubscribeNewsletterMutation();

  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [message, setMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);

  const handleMobileWhatsApp = () => {
    const deviceId = getOrCreateDeviceId();
    createContact.mutate({
      zone_id: zoneId,
      channel: 'whatsapp_mobile',
      sender_name: 'Visitante móvil',
      sender_contact: 'WhatsApp',
      message: `Contacto directo desde ${zoneName} (móvil)`,
      device_id: deviceId,
    });
    const text = encodeURIComponent(
      `Hola equipo enCatia (${zoneName}), quiero comunicarme con ustedes.`,
    );
    window.open(`https://wa.me/${ENCATIA_SALES_WHATSAPP}?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const handleWebContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    const deviceId = getOrCreateDeviceId();
    await createContact.mutateAsync({
      zone_id: zoneId,
      channel: 'web_notification',
      sender_name: senderName.trim() || 'Visitante Web',
      sender_contact: senderContact.trim(),
      message: message.trim(),
      device_id: deviceId,
    });
    addNotification({
      title: '📩 Consulta enviada al equipo',
      body: `Recibimos tu mensaje en ${zoneName}. Nuestro equipo lo revisará pronto.`,
      linkTo: '/',
    });
    setContactSent(true);
    setSenderName('');
    setSenderContact('');
    setMessage('');
  };

  const handleNewsletterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setEmailError('Ingresa un correo electrónico válido.');
      return;
    }
    setEmailError(null);
    const deviceId = getOrCreateDeviceId();
    await subscribeNewsletter.mutateAsync({
      zone_id: zoneId,
      email: cleaned,
      device_id: deviceId,
      source: 'home_banner',
    });
    setSubscribedEmail(cleaned);
    setEmail('');
  };

  return (
    <section
      aria-label="Contáctanos y suscripción al boletín"
      className="grid grid-cols-1 gap-5 rounded-[22px] border border-primary/20 bg-gradient-to-br from-primary via-primary to-[#B02D0B] p-5 text-primary-foreground shadow-[0_12px_28px_rgba(201,52,14,0.2)] sm:p-6 lg:grid-cols-2 lg:gap-8 dark:border-brand-border dark:from-[#2E1912] dark:via-[#261510] dark:to-[#1E110D] dark:text-foreground"
    >
      {/* Bloque 1: Contáctanos (Móvil -> WhatsApp | Web -> Notificación al sistema) */}
      <div className="flex flex-col justify-between gap-2.5">
        <div>
          <h3 className="font-display text-2xl font-extrabold text-white dark:text-foreground">
            Contáctanos
          </h3>
          <p className="mt-0.5 text-xs font-medium text-white/85 dark:text-muted-foreground">
            ¿Quieres publicar, reportar un comercio o consultar sobre {zoneName}?
          </p>
        </div>

        {/* Modo Móvil: Escribir directo por WhatsApp */}
        <div className="sm:hidden">
          <button
            type="button"
            onClick={handleMobileWhatsApp}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-transparent bg-success px-4 text-sm font-extrabold text-white shadow-[0_5px_12px_rgba(11,122,86,0.25)] active:scale-[0.98]"
          >
            <MessageCircle className="h-4.5 w-4.5" />
            Escribir al WhatsApp
          </button>
        </div>

        {/* Modo Web: Crear notificación al sistema para Admin */}
        <form onSubmit={(e) => void handleWebContactSubmit(e)} className="hidden space-y-2 sm:block">
          {contactSent ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/30 bg-white/15 px-3 py-2.5 text-xs font-bold text-white dark:border-success dark:bg-green-tint dark:text-success">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Notificación enviada al sistema. El equipo la verá en Admin.
              </span>
              <button
                type="button"
                onClick={() => setContactSent(false)}
                className="cursor-pointer underline"
              >
                Enviar otro
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Tu nombre"
                  className="h-9 rounded-xl border border-white/25 bg-white/95 px-3 text-xs font-semibold text-[#111827] placeholder:text-[#667085] focus:border-white focus:outline-none dark:border-border dark:bg-card dark:text-foreground dark:placeholder:text-muted-foreground"
                />
                <input
                  type="text"
                  value={senderContact}
                  onChange={(e) => setSenderContact(e.target.value)}
                  placeholder="Teléfono o correo (opc.)"
                  className="h-9 rounded-xl border border-white/25 bg-white/95 px-3 text-xs font-semibold text-[#111827] placeholder:text-[#667085] focus:border-white focus:outline-none dark:border-border dark:bg-card dark:text-foreground dark:placeholder:text-muted-foreground"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Escribe tu mensaje o solicitud para el equipo..."
                  className="h-10 min-w-0 flex-1 rounded-xl border border-white/25 bg-white/95 px-3 text-xs font-semibold text-[#111827] placeholder:text-[#667085] focus:border-white focus:outline-none dark:border-border dark:bg-card dark:text-foreground dark:placeholder:text-muted-foreground"
                />
                <button
                  type="submit"
                  disabled={createContact.isPending}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#111827] px-4 text-xs font-extrabold text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-primary dark:text-primary-foreground"
                >
                  <BellRing className="h-3.5 w-3.5" />
                  {createContact.isPending ? 'Enviando...' : 'Enviar aviso'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>

      {/* Bloque 2: Suscríbete para recibir noticias (Email) */}
      <div className="flex flex-col justify-between gap-2.5 border-t border-white/20 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8 dark:border-border-subtle">
        <div>
          <h3 className="font-display text-2xl font-extrabold text-white dark:text-foreground">
            Suscríbete para recibir noticias
          </h3>
          <p className="mt-0.5 text-xs font-medium text-white/85 dark:text-muted-foreground">
            Recibe boletines semanales con nuevas ofertas, estrenos de comercios y promos en{' '}
            {zoneName}.
          </p>
        </div>

        {subscribedEmail ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/30 bg-white/15 px-3 py-2.5 text-xs font-bold text-white dark:border-success dark:bg-green-tint dark:text-success">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              ¡Listo! {subscribedEmail} quedó suscrito al boletín.
            </span>
            <button
              type="button"
              onClick={() => setSubscribedEmail(null)}
              className="cursor-pointer underline"
            >
              Otro correo
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleNewsletterSubmit(e)} className="space-y-1.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1">
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#667085] dark:text-muted-foreground" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tucorreo@ejemplo.com"
                  aria-label="Correo electrónico para suscribirse al boletín"
                  className="h-10 w-full rounded-xl border border-white/25 bg-white/95 pr-3 pl-9 text-sm font-semibold text-[#111827] placeholder:text-[#667085] focus:border-white focus:outline-none sm:text-xs dark:border-border dark:bg-card dark:text-foreground dark:placeholder:text-muted-foreground"
                />
              </div>
              <button
                type="submit"
                disabled={subscribeNewsletter.isPending}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#111827] px-4 text-xs font-extrabold text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-primary dark:text-primary-foreground"
              >
                <Send className="h-3.5 w-3.5" />
                {subscribeNewsletter.isPending ? 'Suscribiendo...' : 'Suscribirme'}
              </button>
            </div>
            {emailError && <p className="text-[11px] font-bold text-white underline dark:text-accent-flash">{emailError}</p>}
          </form>
        )}
      </div>
    </section>
  );
}
