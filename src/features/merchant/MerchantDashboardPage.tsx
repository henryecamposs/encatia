import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  BarChart3,
  BellRing,
  CheckCircle2,
  ExternalLink,
  Eye,
  Flame,
  KeyRound,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  Receipt,
  RefreshCw,
  Send,
  Store,
  Ticket,
} from 'lucide-react';
import { BUSINESS_PLANS, ENCATIA_SALES_WHATSAPP, getSectorLabel } from '@/domain/constants';
import { normalizeVenezuelanPhone } from '@/domain/offer-ranking';
import { SocialShareBar } from '@/features/messaging/SocialShareBar';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import {
  merchantPinLoginSchema,
  merchantRecoverPinSchema,
  type MerchantPinLoginValues,
  type MerchantRecoverPinValues,
} from '@/domain/schemas';
import { formatCaracasShortDate, isExpiredTimestamp } from '@/domain/time-caracas';
import {
  getRepository,
  useBusinessById,
  useBusinessMetrics,
  useBusinessOffers,
  useConversations,
  useExtendMerchantOfferMutation,
  useMessages,
  useSendMerchantReplyMutation,
  useUpdateOfferMutation,
} from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { SeoHead } from '@/components/seo/SeoHead';
import { CANONICAL_ROOT_DOMAIN, DEFAULT_OG_IMAGE } from '@/domain/seo';
import { activateSiteNotifications } from '@/domain/user-analytics';
import { OfferFormModal } from './OfferFormModal';
import { ShowcaseForm } from './ShowcaseForm';
import { MerchantInsightsSection } from './MerchantInsightsSection';

type MerchantTab = 'overview' | 'showcase' | 'offers' | 'chat' | 'aipos';

function MerchantPinLoginGate() {
  const setMerchantSession = useAppStore((s) => s.setMerchantSession);
  const { dispatchMessage } = useProgrammedMessenger();
  const repo = getRepository();
  const [mode, setMode] = useState<'login' | 'recover'>('login');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [recoverError, setRecoverError] = useState<string | null>(null);
  const [recoveredResult, setRecoveredResult] = useState<{
    businessId: string;
    businessName: string;
    whatsappPhone: string;
    pin: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MerchantPinLoginValues>({
    resolver: zodResolver(merchantPinLoginSchema),
    defaultValues: {
      whatsapp_phone: '',
      pin: '',
    },
  });

  const recoverForm = useForm<MerchantRecoverPinValues>({
    resolver: zodResolver(merchantRecoverPinSchema),
    defaultValues: { whatsapp_phone: '' },
  });

  const doPinLogin = async (phone: string, pin: string) => {
    const auth = await repo.authenticateMerchantByPin(phone, pin);
    if (!auth) {
      setError('pin', {
        message: 'Teléfono o PIN incorrecto. Pídele tu PIN al equipo enCatia.',
      });
      return;
    }
    setMerchantSession({
      businessId: auth.business.id,
      businessName: auth.business.name,
      phone: auth.business.whatsapp_phone,
      pin: pin.trim(),
    });
  };

  const onSubmit = async (values: MerchantPinLoginValues) => {
    await doPinLogin(values.whatsapp_phone, values.pin);
  };

  const onRecoverPin = async (values: MerchantRecoverPinValues) => {
    setRecoverError(null);
    if (!turnstileToken) {
      setRecoverError('Completa la verificación anti-bot de Cloudflare.');
      return;
    }

    const scannerApi =
      (import.meta.env.VITE_SCANNER_API_URL as string | undefined)?.trim() ||
      (repo.mode === 'supabase' ? 'https://api.esmasbarato.com/scanner/v1' : '');

    if (scannerApi) {
      const res = await fetch(`${scannerApi.replace(/\/$/, '')}/public/merchants/recover-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          whatsapp_phone: values.whatsapp_phone,
          turnstileToken,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        business_id?: string;
        business_name?: string;
        whatsapp_phone?: string;
        merchant_pin?: string;
      };
      if (!res.ok || !json.merchant_pin) {
        setRecoverError(json.error || 'No encontramos un comercio con ese WhatsApp.');
        return;
      }
      setRecoveredResult({
        businessId: json.business_id!,
        businessName: json.business_name || 'Tu comercio',
        whatsappPhone: json.whatsapp_phone || normalizeVenezuelanPhone(values.whatsapp_phone),
        pin: json.merchant_pin,
      });
      return;
    }

    // Modo Demo
    const normalized = normalizeVenezuelanPhone(values.whatsapp_phone);
    const list = await repo.listBusinesses(true);
    const found = list.find((b) => normalizeVenezuelanPhone(b.whatsapp_phone) === normalized);
    if (!found) {
      setRecoverError('No encontramos ningún comercio registrado con ese WhatsApp.');
      return;
    }
    const rotated = await repo.rotateMerchantPin(found.id);
    setRecoveredResult({
      businessId: found.id,
      businessName: found.name,
      whatsappPhone: found.whatsapp_phone,
      pin: rotated.pin,
    });
  };

  return (
    <div className="mx-auto max-w-md space-y-5 py-6">
      <div className="urban-card space-y-5 rounded-2xl p-6">
        <div className="space-y-1 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-border bg-primary text-primary-foreground">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="font-display text-3xl font-black uppercase text-foreground">
            Acceso Comerciantes
          </h1>
          <p className="text-xs text-muted-foreground">
            Sin correos ni contraseñas complicadas: entra con el <strong>WhatsApp de tu local</strong> y tu <strong>PIN rápido</strong>.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              WhatsApp registrado del local
            </label>
            <input
              {...register('whatsapp_phone')}
              placeholder="Ej. 0414-2101001"
              className="h-11 w-full rounded-xl border-2 border-border bg-card px-3.5 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.whatsapp_phone && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.whatsapp_phone.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              PIN numérico rápido (4 dígitos)
            </label>
            <PasswordInput
              {...register('pin')}
              inputMode="numeric"
              placeholder="••••"
              inputClassName="h-11 px-3.5 font-mono text-base tracking-widest"
            />
            {errors.pin && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.pin.message}
              </p>
            )}
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Verificando PIN...' : 'Entrar a Mi Negocio'}
          </Button>

          <button
            type="button"
            onClick={() => {
              setRecoveredResult(null);
              setRecoverError(null);
              setMode('recover');
            }}
            className="w-full cursor-pointer text-center text-xs font-bold text-primary underline-offset-2 hover:underline"
          >
            ¿Olvidaste tu PIN? Recuperar aquí
          </button>
        </form>

        {mode === 'recover' && (
          <div className="space-y-3 rounded-2xl border-2 border-border-subtle bg-muted/30 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black uppercase text-foreground">
                Recuperar PIN de Comerciante
              </p>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="cursor-pointer text-[11px] font-bold text-muted-foreground hover:text-foreground"
              >
                Volver
              </button>
            </div>

            {recoveredResult ? (
              <div className="space-y-3 rounded-xl border border-success/40 bg-success/10 p-3 text-xs">
                <p className="font-black text-success uppercase">
                  PIN recuperado para {recoveredResult.businessName}
                </p>
                <p className="font-mono text-lg font-black tracking-widest text-foreground">
                  PIN: {recoveredResult.pin}
                </p>
                <div className="flex flex-col gap-2">
                  <Button
                    type="button"
                    variant="success"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      const originUrl =
                        typeof window !== 'undefined'
                          ? window.location.origin
                          : 'https://esmasbarato.com';
                      const hubHost =
                        typeof window !== 'undefined'
                          ? window.location.hostname
                          : 'esmasbarato.com';
                      void dispatchMessage({
                        templateKey: 'merchant_pin_recovery_delivery',
                        recipientOverride: recoveredResult.whatsappPhone,
                        recipientLabel: recoveredResult.businessName,
                        businessId: recoveredResult.businessId,
                        sourceContext: 'merchant_pin_recovery_whatsapp_delivery',
                        variables: {
                          nombre_zona: 'enCatia',
                          dominio_hub: hubHost,
                          nombre_comercio: recoveredResult.businessName,
                          pin_acceso: recoveredResult.pin,
                          telefono_comercio: recoveredResult.whatsappPhone,
                          url_mi_negocio: `${originUrl}/mi-negocio`,
                        },
                      });
                    }}
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Enviar mi PIN por WhatsApp
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    className="w-full"
                    onClick={() =>
                      setMerchantSession({
                        businessId: recoveredResult.businessId,
                        businessName: recoveredResult.businessName,
                        phone: recoveredResult.whatsappPhone,
                      })
                    }
                  >
                    Entrar ahora a Mi Negocio
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={recoverForm.handleSubmit(onRecoverPin)}
                className="space-y-3"
                noValidate
              >
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                    WhatsApp registrado del local
                  </label>
                  <input
                    {...recoverForm.register('whatsapp_phone')}
                    placeholder="Ej. 0414-2101001"
                    className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                  {recoverForm.formState.errors.whatsapp_phone && (
                    <p className="mt-1 text-xs font-semibold text-accent-flash">
                      {recoverForm.formState.errors.whatsapp_phone.message}
                    </p>
                  )}
                </div>

                <TurnstileWidget action="recover_pin" onVerify={setTurnstileToken} />

                {recoverError && (
                  <p className="text-xs font-semibold text-accent-flash">{recoverError}</p>
                )}

                <Button
                  type="submit"
                  variant="asphalt"
                  size="md"
                  className="w-full"
                  disabled={recoverForm.formState.isSubmitting}
                >
                  {recoverForm.formState.isSubmitting
                    ? 'Generando nuevo PIN...'
                    : 'Recuperar PIN'}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full text-success"
                  onClick={() => {
                    const phoneVal = recoverForm.getValues('whatsapp_phone') || 'Por confirmar';
                    const hubHost =
                      typeof window !== 'undefined'
                        ? window.location.hostname
                        : 'esmasbarato.com';
                    void dispatchMessage({
                      templateKey: 'merchant_pin_recovery_request',
                      recipientOverride: ENCATIA_SALES_WHATSAPP,
                      recipientLabel: `Soporte Recuperación (${phoneVal})`,
                      sourceContext: 'merchant_pin_recovery_request_whatsapp',
                      variables: {
                        nombre_zona: 'enCatia',
                        dominio_hub: hubHost,
                        nombre_comercio: 'Mi Comercio',
                        telefono_comercio: phoneVal,
                      },
                    });
                  }}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Pedir recuperación de clave con Soporte WhatsApp
                </Button>
              </form>
            )}
          </div>
        )}

        {import.meta.env.MODE === 'test' && repo.mode === 'demo' && (
          <div className="space-y-2 border-t border-border-subtle pt-4">
            <p className="text-[11px] font-extrabold tracking-wide text-muted-foreground uppercase">
              Acceso rápido de demostración (1 clic):
            </p>
            <div className="grid gap-2">
              <Button
                variant="outline"
                size="sm"
                className="justify-between"
                onClick={() => void doPinLogin('04142101001', '1234')}
              >
                <span>Barbería El Bulevar (VIP)</span>
                <span className="font-mono text-primary">PIN 1234</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="justify-between"
                onClick={() => void doPinLogin('04122101002', '2345')}
              >
                <span>Taller Los Flores (VIP)</span>
                <span className="font-mono text-primary">PIN 2345</span>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function MerchantDashboardPage() {
  const merchantSession = useAppStore((s) => s.merchantSession);
  const setMerchantSession = useAppStore((s) => s.setMerchantSession);
  const openAiposModal = useAppStore((s) => s.openAiposModal);

  const [tab, setTab] = useState<MerchantTab>('overview');
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [suggestedOfferTitle, setSuggestedOfferTitle] = useState('');
  const [merchantPushNotice, setMerchantPushNotice] = useState<string | null>(null);
  const [activatingMerchantPush, setActivatingMerchantPush] = useState(false);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const extendOffer = useExtendMerchantOfferMutation();

  const { data: business, isLoading } = useBusinessById(merchantSession?.businessId);
  const { data: metrics } = useBusinessMetrics(merchantSession?.businessId);
  const { data: offers = [] } = useBusinessOffers(merchantSession?.businessId);
  const { data: conversations = [] } = useConversations(merchantSession?.businessId);
  const activeConvId = selectedConvId ?? conversations[0]?.id ?? null;
  const { data: messages = [] } = useMessages(activeConvId);

  const sendReply = useSendMerchantReplyMutation(merchantSession?.businessId ?? '');
  const updateOffer = useUpdateOfferMutation();
  const { dispatchMessage } = useProgrammedMessenger();

  const repo = getRepository();

  if (!merchantSession || (!merchantSession.pin && repo.mode === 'supabase')) {
    return (
      <>
        <SeoHead
          seo={{
            title: 'Acceso Mi Negocio | esmasbarato.com',
            description: 'Panel privado para propietarios de comercios registrados en esmasbarato.com.',
            canonicalUrl: `${CANONICAL_ROOT_DOMAIN}/mi-negocio`,
            h1: 'Acceso Mi Negocio',
            answerSummary: 'Panel privado de autogestión comercial.',
            keywords: [],
            isoRegion: 'VE',
            placename: 'Venezuela',
            latitude: 10.4806,
            longitude: -66.9036,
            ogImage: DEFAULT_OG_IMAGE,
            noindex: true,
          }}
        />
        <MerchantPinLoginGate />
      </>
    );
  }

  if (isLoading || !business) {
    return <div className="urban-card h-72 animate-pulse rounded-2xl bg-card/70" />;
  }

  const unreadTotal = conversations.reduce((acc, c) => acc + c.unread_by_merchant, 0);
  const planInfo = BUSINESS_PLANS[business.plan];
  const sectorLabel = getSectorLabel(business.sector, business.custom_sector);
  const originUrl =
    typeof window !== 'undefined' ? window.location.origin : CANONICAL_ROOT_DOMAIN;
  const hubHost =
    typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
  const publicVitrinaUrl = `${originUrl}/comercio/${business.slug}`;

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !replyBody.trim()) return;
    await sendReply.mutateAsync({ conversationId: activeConvId, body: replyBody.trim() });
    setReplyBody('');
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
      {/* Cabecera de comercio autenticado */}
      <div className="urban-card flex w-full max-w-full min-w-0 flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={business.plan === 'vip' ? 'vip' : 'primary'}>
              Plan {planInfo.label}
            </Badge>
            {business.is_verified && <Badge variant="verified">Verificado en persona</Badge>}
            {business.has_aipos_express && (
              <Badge variant="primary">AIPOS Express Activo</Badge>
            )}
          </div>
          <h1 className="mt-1 font-display text-3xl font-black uppercase text-foreground">
            {business.name}
          </h1>
          <p className="text-xs text-muted-foreground">
            Panel de autogestión rápido · Sin inventarios ni papeleo
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/comercio/${business.slug}`}>
            <Button variant="outline" size="sm">
              <ExternalLink className="h-3.5 w-3.5" />
              Ver mi ficha pública
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMerchantSession(null)}
            className="text-accent-flash"
          >
            <LogOut className="h-3.5 w-3.5" />
            Salir
          </Button>
        </div>
      </div>

      {/* Pestañas Mobile-First */}
      <div className="no-scrollbar flex w-full max-w-full min-w-0 gap-2 overflow-x-auto pb-1">
        {[
          { id: 'overview', label: 'Resumen & Métricas', icon: BarChart3 },
          { id: 'showcase', label: 'Mi Vitrina', icon: Store },
          { id: 'offers', label: `Mis Ofertas (${offers.length})`, icon: Flame },
          {
            id: 'chat',
            label: unreadTotal > 0 ? `Chat en Vivo (${unreadTotal})` : 'Chat en Vivo',
            icon: MessageCircle,
          },
          { id: 'aipos', label: 'AIPOS Express', icon: Receipt },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as MerchantTab)}
              className={`urban-btn inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 text-xs font-extrabold ${
                active
                  ? 'bg-asphalt text-asphalt-foreground'
                  : 'bg-card text-foreground hover:bg-muted'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: RESUMEN & MÉTRICAS */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Vistas a tu ficha (30d)',
                value: metrics?.profile_views ?? 0,
                icon: Eye,
                accent: 'text-foreground',
              },
              {
                label: 'Códigos descubiertos (Leads)',
                value: metrics?.coupon_leads ?? 0,
                icon: Flame,
                accent: 'text-accent-flash',
              },
              {
                label: 'Clics a tu WhatsApp',
                value: metrics?.whatsapp_clicks ?? 0,
                icon: Phone,
                accent: 'text-success',
              },
              {
                label: 'Chats iniciados',
                value: metrics?.chats_started ?? 0,
                icon: MessageCircle,
                accent: 'text-primary',
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div key={kpi.label} className="urban-card rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-muted-foreground">
                      {kpi.label}
                    </span>
                    <Icon className={`h-5 w-5 ${kpi.accent}`} />
                  </div>
                  <p className={`mt-2 font-display text-4xl font-black ${kpi.accent}`}>
                    {kpi.value}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Indicadores de Reputación, Me gusta y Favoritos */}
          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border-subtle bg-card p-3.5 text-center text-xs">
            <div>
              <span className="block font-bold text-muted-foreground">Calificación Global</span>
              <strong className="mt-0.5 block font-display text-2xl font-black text-warning">
                {metrics?.average_rating ? `${metrics.average_rating.toFixed(1)} ★` : '—'}
              </strong>
              <span className="text-[10px] text-muted-foreground">
                {metrics?.reviews_count ?? 0} opiniones
              </span>
            </div>
            <div className="border-x border-border-subtle">
              <span className="block font-bold text-muted-foreground">Me gusta recibidos</span>
              <strong className="mt-0.5 block font-display text-2xl font-black text-primary">
                {metrics?.likes_count ?? business.likes_count ?? 0}
              </strong>
              <span className="text-[10px] text-muted-foreground">clientes satisfechos</span>
            </div>
            <div>
              <span className="block font-bold text-muted-foreground">En Favoritos</span>
              <strong className="mt-0.5 block font-display text-2xl font-black text-accent-flash">
                {metrics?.favorites_count ?? 0}
              </strong>
              <span className="text-[10px] text-muted-foreground">guardados recientes</span>
            </div>
          </div>

          {/* Activador de avisos en móvil para el Comerciante */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-primary/40 bg-primary/5 p-3.5 text-xs">
            <div className="flex items-center gap-2.5">
              <BellRing className="h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="font-extrabold text-foreground">
                  Entérate al instante cuando un cliente interactúe con tu negocio
                </p>
                <p className="text-muted-foreground">
                  Te avisamos directo en este teléfono cuando te dejen una reseña, guarden un cupón o esté por vencer una oferta.
                </p>
                {merchantPushNotice && (
                  <p className="mt-1 font-bold text-success">{merchantPushNotice}</p>
                )}
              </div>
            </div>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={activatingMerchantPush}
              onClick={async () => {
                setActivatingMerchantPush(true);
                try {
                  const res = await activateSiteNotifications({
                    preferredZoneId: business.zone_id ?? null,
                    preferredSectorSlug: business.sector,
                    subscriberRole: 'merchant',
                    merchantBusinessId: business.id,
                    zoneName: business.name,
                  });
                  setMerchantPushNotice(
                    res.optedIn
                      ? '✓ ¡Listo! Te avisaremos aquí mismo sobre tus clientes y promociones.'
                      : 'Permiso bloqueado en tu navegador. Habilítalo en la configuración del sitio.',
                  );
                } finally {
                  setActivatingMerchantPush(false);
                }
              }}
            >
              <BellRing className="h-3.5 w-3.5" />
              {activatingMerchantPush ? 'Activando...' : 'Avisarme en este teléfono'}
            </Button>
          </div>

          <MerchantInsightsSection
            businessId={business.id}
            businessName={business.name}
            merchantPhone={business.whatsapp_phone}
            merchantPin={merchantSession.pin ?? business.merchant_pin ?? ''}
            onCreateRecommendedOffer={(title) => {
              setSuggestedOfferTitle(title ?? '');
              setTab('offers');
              setOfferModalOpen(true);
            }}
          />

          {/* Difusión social de la vitrina del comerciante */}
          <SocialShareBar
            businessName={business.name}
            sectorLabel={sectorLabel}
            zoneName="enCatia"
            publicUrl={publicVitrinaUrl}
            businessId={business.id}
            sourceContext="merchant_dashboard_overview_social"
            titleLabel="Comparte tu vitrina en Instagram, TikTok, Facebook y WhatsApp"
          />

          {/* Activación manual VIP / Boost por WhatsApp (decisión /grill-me) */}
          <div className="urban-card flex flex-col justify-between gap-4 rounded-2xl bg-asphalt p-5 text-asphalt-foreground sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-extrabold tracking-wider text-primary uppercase">
                Destaca en la portada de Catia
              </p>
              <h2 className="font-display text-2xl font-black uppercase">
                ¿Quieres activar Plan VIP o un Boost Flash de 24h / 72h?
              </h2>
              <p className="mt-1 text-xs text-asphalt-foreground/80">
                Coordina directo con nuestro equipo en Catia por WhatsApp o pago presencial y activamos tu prioridad en minutos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void dispatchMessage({
                  templateKey: 'merchant_vip_boost_request',
                  recipientOverride: ENCATIA_SALES_WHATSAPP,
                  recipientLabel: `Sistema (VIP/Boost ${business.name})`,
                  businessId: business.id,
                  sourceContext: 'merchant_dashboard_vip_boost',
                  variables: {
                    nombre_zona: 'enCatia',
                    dominio_hub: hubHost,
                    nombre_comercio: business.name,
                    nombre_sector: sectorLabel,
                  },
                });
              }}
              className="urban-btn inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground uppercase"
            >
              <Flame className="h-4 w-4" />
              Pedir VIP / Boost por WhatsApp
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: MI VITRINA */}
      {tab === 'showcase' && <ShowcaseForm business={business} />}

      {/* TAB 3: MIS OFERTAS */}
      {tab === 'offers' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-black uppercase text-foreground">
                Tus Ofertas y Promociones
              </h2>
              <p className="text-xs text-muted-foreground">
                Toda oferta nueva pasa a revisión rápida por el equipo <strong>enCatia</strong> antes de salir en la portada.
              </p>
            </div>
            <Button variant="flash" onClick={() => setOfferModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Crear oferta nueva
            </Button>
          </div>

          {offers.length === 0 ? (
            <div className="urban-card rounded-2xl p-8 text-center">
              <p className="text-sm font-semibold text-muted-foreground">
                Aún no tienes ofertas creadas. ¡Publica tu primer 2x1 o promo del día!
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {offers.map((offer) => {
                const expired = isExpiredTimestamp(offer.expires_at);
                const msLeft = Date.parse(offer.expires_at) - Date.now();
                const expiringSoon = !expired && msLeft <= 24 * 60 * 60 * 1000;
                const resolvedPin = merchantSession.pin ?? business.merchant_pin ?? '';
                return (
                <div
                  key={offer.id}
                  className="urban-card flex flex-col justify-between gap-3 rounded-2xl p-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="flash">{offer.badge_label}</Badge>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {expired ? (
                          <Badge variant="closed">Expirada</Badge>
                        ) : expiringSoon ? (
                          <Badge variant="warning">Vence &lt; 24h</Badge>
                        ) : (
                          <Badge variant="open">Vigente</Badge>
                        )}
                        {offer.moderation_status === 'pending' && (
                          <Badge variant="warning">En revisión por enCatia</Badge>
                        )}
                        {offer.moderation_status === 'approved' && (
                          <Badge variant="verified">Aprobada en portada</Badge>
                        )}
                        {offer.moderation_status === 'rejected' && (
                          <Badge variant="closed">Rechazada</Badge>
                        )}
                      </div>
                    </div>
                    <h3 className="text-base font-extrabold text-foreground">
                      {offer.title}
                    </h3>
                    <p className="text-xs text-muted-foreground">{offer.description}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <p className="inline-flex items-center gap-1.5 font-mono font-bold text-foreground">
                        <Ticket className="h-3.5 w-3.5 text-accent-flash" />
                        Cupón: {offer.coupon_code}
                      </p>
                      <span className="text-[11px] text-muted-foreground">
                        Hasta: {formatCaracasShortDate(offer.expires_at)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-border-subtle pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            updateOffer.mutate({
                              id: offer.id,
                              input: { is_active: !offer.is_active },
                            })
                          }
                        >
                          {offer.is_active ? 'Pausar oferta' : 'Reactivar'}
                        </Button>
                        {(expired || expiringSoon) && resolvedPin && (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={extendOffer.isPending}
                            onClick={() =>
                              extendOffer.mutate({
                                businessId: business.id,
                                phone: business.whatsapp_phone,
                                pin: resolvedPin,
                                offerId: offer.id,
                                days: 7,
                              })
                            }
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Renovar +7 días
                          </Button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          void dispatchMessage({
                            templateKey: 'merchant_offer_created_to_system',
                            recipientOverride: ENCATIA_SALES_WHATSAPP,
                            recipientLabel: `Sistema (${business.name})`,
                            businessId: business.id,
                            offerId: offer.id,
                            sourceContext: 'merchant_offer_card_notify_system',
                            variables: {
                              nombre_zona: 'enCatia',
                              dominio_hub: hubHost,
                              nombre_comercio: business.name,
                              nombre_sector: sectorLabel,
                              titulo_oferta: offer.title,
                              codigo_cupon: offer.coupon_code,
                              url_vitrina: publicVitrinaUrl,
                            },
                          });
                        }}
                        className="cursor-pointer text-xs font-extrabold text-primary hover:underline"
                      >
                        Avisar por WhatsApp / Pedir Boost →
                      </button>
                    </div>

                    <SocialShareBar
                      compact
                      businessName={business.name}
                      sectorLabel={sectorLabel}
                      zoneName="enCatia"
                      publicUrl={publicVitrinaUrl}
                      offerTitle={offer.title}
                      couponCode={offer.coupon_code}
                      businessId={business.id}
                      offerId={offer.id}
                      sourceContext="merchant_offer_card_social_share"
                      titleLabel="Compartir oferta"
                    />
                  </div>
                </div>
                );
              })}
            </div>
          )}

          <OfferFormModal
            open={offerModalOpen}
            onClose={() => {
              setOfferModalOpen(false);
              setSuggestedOfferTitle('');
            }}
            businessId={business.id}
            businessName={business.name}
            businessSlug={business.slug}
            sectorLabel={sectorLabel}
            zoneName="enCatia"
            initialTitle={suggestedOfferTitle}
          />
        </div>
      )}

      {/* TAB 4: CHAT EN VIVO */}
      {tab === 'chat' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="urban-card overflow-hidden rounded-2xl">
            <div className="border-b-2 border-border bg-muted/60 px-4 py-3">
              <h2 className="font-display text-lg font-black uppercase text-foreground">
                Conversaciones ({conversations.length})
              </h2>
            </div>
            {conversations.length === 0 ? (
              <p className="p-5 text-xs text-muted-foreground">
                Todavía no tienes chats recibidos. Cuando un vecino escriba desde tu ficha aparecerá aquí.
              </p>
            ) : (
              <div className="divide-y divide-border-subtle">
                {conversations.map((conv) => {
                  const selected = conv.id === activeConvId;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => {
                        setSelectedConvId(conv.id);
                        void getRepository().markConversationRead(conv.id);
                      }}
                      className={`flex w-full cursor-pointer flex-col gap-1 px-4 py-3 text-left transition-colors ${
                        selected ? 'bg-primary/15' : 'hover:bg-muted/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-foreground">
                          {conv.visitor_name}
                        </span>
                        {conv.unread_by_merchant > 0 && (
                          <span className="rounded-full bg-accent-flash px-2 py-0.5 text-[10px] font-extrabold text-accent-flash-foreground">
                            {conv.unread_by_merchant}
                          </span>
                        )}
                      </div>
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {conv.last_message_preview}
                      </p>
                      <span className="text-[10px] text-muted-foreground">
                        {formatCaracasShortDate(conv.last_message_at)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="urban-card flex min-h-[420px] flex-col overflow-hidden rounded-2xl lg:col-span-2">
            {!activeConvId ? (
              <div className="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
                Selecciona una conversación para responder en vivo.
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto bg-background-elevated p-4">
                  {messages.map((m) => {
                    if (m.sender_type === 'system') {
                      return (
                        <p
                          key={m.id}
                          className="mx-auto rounded-lg bg-muted px-3 py-1 text-center text-[11px] font-semibold text-muted-foreground"
                        >
                          {m.body}
                        </p>
                      );
                    }
                    const isMerchant = m.sender_type === 'merchant';
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isMerchant ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl border-2 border-border px-3.5 py-2 text-xs ${
                            isMerchant
                              ? 'rounded-tr-sm bg-asphalt text-asphalt-foreground'
                              : 'rounded-tl-sm bg-card text-foreground'
                          }`}
                        >
                          <p className="font-medium">{m.body}</p>
                          <span className="mt-1 block text-right text-[10px] opacity-70">
                            {formatCaracasShortDate(m.created_at)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={(e) => void handleSendReply(e)}
                  className="flex items-center gap-2 border-t-2 border-border bg-card p-3"
                >
                  <input
                    type="text"
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder="Responde directo al vecino..."
                    aria-label="Respuesta del comercio"
                    className="h-11 flex-1 rounded-xl border-2 border-border bg-background-elevated px-3.5 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                  <Button type="submit" variant="success" disabled={sendReply.isPending}>
                    <Send className="h-4 w-4" />
                    Responder
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: AIPOS EXPRESS */}
      {tab === 'aipos' && (
        <div className="urban-card space-y-4 rounded-2xl p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-border bg-primary text-primary-foreground">
              <Receipt className="h-6 w-6" />
            </span>
            <div>
              <h2 className="font-display text-3xl font-black uppercase text-foreground">
                AIPOS Express para afiliados enCatia
              </h2>
              <p className="text-xs text-muted-foreground">
                Software de facturación rápida, control de caja, Pago Móvil y tasa BCV oficial por una tarifa mínima preferencial.
              </p>
            </div>
          </div>

          {business.has_aipos_express ? (
            <div className="flex items-center gap-3 rounded-xl border-2 border-success bg-success/10 p-4 text-sm font-bold text-foreground">
              <CheckCircle2 className="h-5 w-5 text-success" />
              Tu comercio ya tiene el sello activo de AIPOS Express enCatia.
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-border bg-asphalt p-5 text-asphalt-foreground">
              <div className="max-w-lg space-y-1">
                <p className="font-bold text-primary">Beneficio de tu membresía enCatia</p>
                <p className="text-xs text-asphalt-foreground/85">
                  Activa comprobantes rápidos, cierres de caja diarios y control de ventas en tu teléfono o PC sin pagar licencias costosas.
                </p>
              </div>
              <Button variant="primary" onClick={() => openAiposModal(business.id)}>
                Solicitar activación AIPOS Express
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
