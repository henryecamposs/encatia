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
      className="hard-card grid grid-cols-1 gap-4 bg-card p-3.5 sm:p-4 lg:grid-cols-2 lg:gap-6"
    >
      {/* Bloque 1: Contáctanos (Móvil -> WhatsApp | Web -> Notificación al sistema) */}
      <div className="flex flex-col justify-between gap-2.5">
        <div>
          <h3 className="enc-display text-xl font-black text-foreground">Contáctanos</h3>
          <p className="text-xs font-medium text-muted-foreground">
            ¿Quieres publicar, reportar un comercio o consultar sobre {zoneName}?
          </p>
        </div>

        {/* Modo Móvil: Escribir directo por WhatsApp */}
        <div className="sm:hidden">
          <button
            type="button"
            onClick={handleMobileWhatsApp}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-border bg-success px-4 text-sm font-black text-white shadow-[2px_2px_0_var(--border)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
          >
            <MessageCircle className="h-4.5 w-4.5" />
            Escribir al WhatsApp
          </button>
        </div>

        {/* Modo Web: Crear notificación al sistema para Admin */}
        <form onSubmit={(e) => void handleWebContactSubmit(e)} className="hidden space-y-2 sm:block">
          {contactSent ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-success bg-green-tint px-3 py-2.5 text-xs font-bold text-success">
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
                  className="h-8 rounded-lg border border-border-subtle bg-background px-2.5 text-xs text-foreground focus:border-primary focus:outline-none"
                />
                <input
                  type="text"
                  value={senderContact}
                  onChange={(e) => setSenderContact(e.target.value)}
                  placeholder="Teléfono o correo (opc.)"
                  className="h-8 rounded-lg border border-border-subtle bg-background px-2.5 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Escribe tu mensaje o solicitud para el equipo..."
                  className="h-9 min-w-0 flex-1 rounded-xl border border-border-subtle bg-background px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={createContact.isPending}
                  className="enc-cta h-9 shrink-0 px-3.5 text-xs"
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
      <div className="flex flex-col justify-between gap-2.5 border-t border-border-subtle pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
        <div>
          <h3 className="enc-display text-xl font-black text-foreground">
            Suscríbete para recibir noticias
          </h3>
          <p className="text-xs font-medium text-muted-foreground">
            Recibe boletines semanales con nuevas ofertas, estrenos de comercios y promos en{' '}
            {zoneName}.
          </p>
        </div>

        {subscribedEmail ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-success bg-green-tint px-3 py-2.5 text-xs font-bold text-success">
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
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tucorreo@ejemplo.com"
                  aria-label="Correo electrónico para suscribirse al boletín"
                  className="h-10 w-full rounded-xl border border-border-subtle bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none sm:h-9 sm:text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={subscribeNewsletter.isPending}
                className="enc-cta h-10 shrink-0 justify-center px-4 text-xs sm:h-9"
              >
                <Send className="h-3.5 w-3.5" />
                {subscribeNewsletter.isPending ? 'Suscribiendo...' : 'Suscribirme'}
              </button>
            </div>
            {emailError && <p className="text-[11px] font-bold text-accent-flash">{emailError}</p>}
          </form>
        )}
      </div>
    </section>
  );
}
