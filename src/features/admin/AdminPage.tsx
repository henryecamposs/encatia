import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ColumnDef } from '@tanstack/react-table';
import {
  BadgeCheck,
  Check,
  Crosshair,
  Crown,
  Flame,
  Globe,
  KeyRound,
  LogOut,
  Pause,
  Phone,
  Play,
  Plus,
  QrCode,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Store,
  Tag,
  Trash2,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  AIPOS_LEAD_STATUS_LABELS,
  BUSINESS_PLANS,
  SUGGESTED_BUSINESS_TAGS,
  getCategoryShortLabel,
  getSectorShortLabel,
} from '@/domain/constants';
import { buildWhatsAppUrl } from '@/domain/offer-ranking';
import { adminLoginSchema, type AdminLoginValues } from '@/domain/schemas';
import { formatCaracasShortDate, isExpiredTimestamp } from '@/domain/time-caracas';
import type {
  AiposLead,
  AiposLeadStatus,
  Business,
  Offer,
} from '@/domain/types';
import {
  getRepository,
  useAiposLeads,
  useAllOffers,
  useBusinesses,
  useRawBusinesses,
  useRotatePinMutation,
  useUpdateAiposLeadStatusMutation,
  useUpdateBusinessMutation,
  useUpdateOfferMutation,
} from '@/data/queries';
import { getSupabaseClient } from '@/data/supabase-client';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable, type RowActionItem } from '@/components/ui/DataTable';
import { OfferFormModal } from '@/features/merchant/OfferFormModal';
import { GeoScannerPanel } from './GeoScannerPanel';
import { QuickFieldRegisterForm } from './QuickFieldRegisterForm';
import { StickerQrPrinter } from './StickerQrPrinter';
import { ZonesMasterPanel } from './ZonesMasterPanel';

type AdminTab =
  | 'businesses'
  | 'scanner'
  | 'quick-add'
  | 'offers'
  | 'qr'
  | 'aipos'
  | 'zones'
  | 'tags';

function AdminLoginGate() {
  const setAdminAuthenticated = useAppStore((s) => s.setAdminAuthenticated);
  const repo = getRepository();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: 'admin@esmasbarato.com',
      password: '',
    },
  });

  const onSubmit = async (values: AdminLoginValues) => {
    const supa = getSupabaseClient();
    if (supa) {
      const { error } = await supa.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (error) {
        setError('password', { message: 'Correo o contraseña inválidos.' });
        return;
      }
      setAdminAuthenticated(true);
      return;
    }

    // Modo semilla Demo
    if (
      (values.email.toLowerCase() === 'admin@encatia.com' ||
        values.email.toLowerCase() === 'admin@esmasbarato.com') &&
      values.password === 'encatia2026'
    ) {
      setAdminAuthenticated(true);
      return;
    }
    setError('password', {
      message: 'En modo demo usa admin@encatia.com / encatia2026 o el botón de entrada rápida.',
    });
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="urban-card space-y-5 rounded-2xl p-6">
        <div className="space-y-1 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-border bg-asphalt text-primary">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display text-3xl font-black uppercase text-foreground">
            Admin de Campo enCatia
          </h1>
          <p className="text-xs text-muted-foreground">
            Control de comercios, aprobación manual de ofertas, Boosts Flash, Stickers QR y Leads AIPOS Express.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Correo Admin
            </label>
            <input
              {...register('email')}
              type="email"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.email && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Contraseña
            </label>
            <input
              {...register('password')}
              type="password"
              placeholder="••••••••"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.password && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.password.message}
              </p>
            )}
          </div>

          <Button type="submit" variant="asphalt" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Ingresando...' : 'Ingresar a Consola Admin'}
          </Button>
        </form>

        {repo.mode === 'demo' && (
          <div className="border-t border-border-subtle pt-4">
            <Button
              variant="primary"
              size="md"
              className="w-full"
              onClick={() => setAdminAuthenticated(true)}
            >
              <Zap className="h-4 w-4" />
              Entrar directo como Admin Demo (1 clic)
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminPage() {
  const adminAuthenticated = useAppStore((s) => s.adminAuthenticated);
  const setAdminAuthenticated = useAppStore((s) => s.setAdminAuthenticated);

  const [tab, setTab] = useState<AdminTab>('businesses');
  const [qrBusinessId, setQrBusinessId] = useState<string | null>(null);
  const [onlyPendingOffers, setOnlyPendingOffers] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'paused'>('all');
  const [offerCreateBiz, setOfferCreateBiz] = useState<Business | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const globalTags = useAppStore((s) => s.globalTags);
  const addGlobalTag = useAppStore((s) => s.addGlobalTag);
  const removeGlobalTag = useAppStore((s) => s.removeGlobalTag);
  const [adminNewTagInput, setAdminNewTagInput] = useState('');

  const { data: businesses = [] } = useBusinesses(true);
  const { data: offers = [] } = useAllOffers();
  const { data: leads = [] } = useAiposLeads();
  const { data: rawProspects = [] } = useRawBusinesses();

  const updateBusiness = useUpdateBusinessMutation();
  const rotatePin = useRotatePinMutation();
  const updateOffer = useUpdateOfferMutation();
  const updateLeadStatus = useUpdateAiposLeadStatusMutation();

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3500);
  };

  const bizMap = useMemo(() => {
    const map = new Map<string, Business>();
    for (const b of businesses) map.set(b.id, b);
    return map;
  }, [businesses]);

  const filteredBusinesses = useMemo(() => {
    if (statusFilter === 'all') return businesses;
    return businesses.filter((b) => b.status === statusFilter);
  }, [businesses, statusFilter]);

  const filteredOffers = useMemo(() => {
    if (!onlyPendingOffers) return offers;
    return offers.filter((o) => o.moderation_status === 'pending');
  }, [offers, onlyPendingOffers]);

  if (!adminAuthenticated) {
    return <AdminLoginGate />;
  }

  const pendingOffersCount = offers.filter((o) => o.moderation_status === 'pending').length;
  const pendingBizCount = businesses.filter((b) => b.status === 'pending').length;
  const newLeadsCount = leads.filter((l) => l.status === 'nuevo').length;
  const readyProspectsCount = rawProspects.filter(
    (r) => r.status === 'ENRICHED' || r.status === 'RAW',
  ).length;

  const businessColumns: ColumnDef<Business, unknown>[] = [
    {
      accessorKey: 'name',
      header: 'Comercio / Sector',
      cell: ({ row }) => {
        const b = row.original;
        return (
          <div>
            <p className="font-extrabold text-foreground">{b.name}</p>
            <p className="text-[11px] text-muted-foreground">
              {getCategoryShortLabel(b.category)} · {getSectorShortLabel(b.sector)}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: 'plan',
      header: 'Plan',
      cell: ({ row }) => (
        <Badge variant={row.original.plan === 'vip' ? 'vip' : 'primary'}>
          {BUSINESS_PLANS[row.original.plan].label}
        </Badge>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Estado',
      cell: ({ row }) => {
        const b = row.original;
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {b.status === 'active' && <Badge variant="open">Activo</Badge>}
            {b.status === 'pending' && <Badge variant="warning">Pendiente</Badge>}
            {b.status === 'paused' && <Badge variant="closed">Pausado</Badge>}
            {b.is_verified && <Badge variant="verified">Verificado</Badge>}
          </div>
        );
      },
    },
    {
      accessorKey: 'merchant_pin',
      header: 'Acceso PIN',
      cell: ({ row }) => (
        <div className="font-mono text-xs">
          <p className="font-bold text-foreground">PIN: {row.original.merchant_pin ?? '—'}</p>
          <p className="text-[10px] text-muted-foreground">+{row.original.whatsapp_phone}</p>
        </div>
      ),
    },
    {
      accessorKey: 'has_aipos_express',
      header: 'AIPOS Express',
      cell: ({ row }) =>
        row.original.has_aipos_express ? (
          <Badge variant="primary">Activo</Badge>
        ) : (
          <span className="text-xs text-muted-foreground">No activo</span>
        ),
    },
  ];

  const businessActions: RowActionItem<Business>[] = [
    {
      label: 'Aprobar y activar ficha',
      icon: <Check className="h-3.5 w-3.5 text-success" />,
      hidden: (b) => b.status === 'active',
      onClick: (b) => {
        updateBusiness.mutate({ id: b.id, input: { status: 'active' } });
        showToast(`${b.name} activado en el directorio.`);
      },
    },
    {
      label: 'Alternar Verificado en persona',
      icon: <BadgeCheck className="h-3.5 w-3.5 text-success" />,
      onClick: (b) => {
        updateBusiness.mutate({ id: b.id, input: { is_verified: !b.is_verified } });
        showToast(
          !b.is_verified
            ? `${b.name} marcado como Verificado en persona.`
            : `Se quitó el sello verificado a ${b.name}.`,
        );
      },
    },
    {
      label: 'Subir a Plan VIP',
      icon: <Crown className="h-3.5 w-3.5 text-warning" />,
      hidden: (b) => b.plan === 'vip',
      onClick: (b) => {
        updateBusiness.mutate({ id: b.id, input: { plan: 'vip' } });
        showToast(`${b.name} ahora es VIP.`);
      },
    },
    {
      label: 'Asignar Plan Comercio',
      icon: <Store className="h-3.5 w-3.5 text-primary" />,
      hidden: (b) => b.plan === 'comercio',
      onClick: (b) => {
        updateBusiness.mutate({ id: b.id, input: { plan: 'comercio' } });
        showToast(`${b.name} cambiado a Plan Comercio.`);
      },
    },
    {
      label: 'Cambiar a Plan Gratis',
      icon: <Store className="h-3.5 w-3.5" />,
      hidden: (b) => b.plan === 'free',
      onClick: (b) => {
        updateBusiness.mutate({ id: b.id, input: { plan: 'free' } });
        showToast(`${b.name} cambiado a Plan Gratis.`);
      },
    },
    {
      label: 'Crear oferta aprobada',
      icon: <Plus className="h-3.5 w-3.5 text-accent-flash" />,
      onClick: (b) => setOfferCreateBiz(b),
    },
    {
      label: 'Generar Sticker QR',
      icon: <QrCode className="h-3.5 w-3.5 text-primary" />,
      onClick: (b) => {
        setQrBusinessId(b.id);
        setTab('qr');
      },
    },
    {
      label: 'Rotar PIN y abrir WhatsApp',
      icon: <KeyRound className="h-3.5 w-3.5 text-primary" />,
      onClick: (b) => {
        void rotatePin.mutateAsync(b.id).then(({ pin }) => {
          showToast(`Nuevo PIN para ${b.name}: ${pin}`);
          const url = buildWhatsAppUrl(
            b.whatsapp_phone,
            `Hola ${b.name}, tu nuevo PIN rápido de acceso a Mi Negocio enCatia es: ${pin}`,
          );
          window.open(url, '_blank', 'noopener,noreferrer');
        });
      },
    },
    {
      label: 'Alternar AIPOS Express',
      icon: <Receipt className="h-3.5 w-3.5 text-primary" />,
      onClick: (b) => {
        updateBusiness.mutate({
          id: b.id,
          input: { has_aipos_express: !b.has_aipos_express },
        });
        showToast(`Estado AIPOS Express actualizado para ${b.name}.`);
      },
    },
    {
      label: 'Pausar comercio',
      icon: <Pause className="h-3.5 w-3.5" />,
      danger: true,
      hidden: (b) => b.status === 'paused',
      onClick: (b) => {
        updateBusiness.mutate({ id: b.id, input: { status: 'paused' } });
        showToast(`${b.name} pausado.`);
      },
    },
  ];

  const offerColumns: ColumnDef<Offer, unknown>[] = [
    {
      accessorKey: 'title',
      header: 'Oferta / Comercio',
      cell: ({ row }) => {
        const o = row.original;
        const biz = bizMap.get(o.business_id);
        return (
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="flash" className="text-[11px]">
                {o.badge_label}
              </Badge>
              <span className="font-extrabold text-foreground">{o.title}</span>
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {biz?.name ?? 'Comercio'} · Código{' '}
              <span className="font-mono font-bold text-foreground">{o.coupon_code}</span>
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: 'moderation_status',
      header: 'Moderación',
      cell: ({ row }) => {
        const status = row.original.moderation_status;
        if (status === 'pending') return <Badge variant="warning">Pendiente aprobación</Badge>;
        if (status === 'approved') return <Badge variant="verified">Aprobada</Badge>;
        return <Badge variant="closed">Rechazada</Badge>;
      },
    },
    {
      accessorKey: 'is_boosted',
      header: 'Boost Flash',
      cell: ({ row }) => {
        const o = row.original;
        const activeBoost = o.is_boosted && !isExpiredTimestamp(o.boost_expires_at);
        return activeBoost ? (
          <div>
            <Badge variant="primary">BOOST ACTIVO</Badge>
            <p className="mt-0.5 text-[10px] text-muted-foreground">
              Hasta {formatCaracasShortDate(o.boost_expires_at!)}
            </p>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">Sin boost</span>
        );
      },
    },
    {
      accessorKey: 'is_active',
      header: 'Visible',
      cell: ({ row }) =>
        row.original.is_active ? (
          <Badge variant="open">Activa</Badge>
        ) : (
          <Badge variant="closed">Pausada</Badge>
        ),
    },
  ];

  const offerActions: RowActionItem<Offer>[] = [
    {
      label: 'Aprobar para portada',
      icon: <Check className="h-3.5 w-3.5 text-success" />,
      hidden: (o) => o.moderation_status === 'approved',
      onClick: (o) => {
        updateOffer.mutate({ id: o.id, input: { moderation_status: 'approved' } });
        showToast(`Oferta "${o.title}" aprobada y visible en portada.`);
      },
    },
    {
      label: 'Aprobar + Boost Flash 24h',
      icon: <Flame className="h-3.5 w-3.5 text-accent-flash" />,
      onClick: (o) => {
        updateOffer.mutate({
          id: o.id,
          input: { moderation_status: 'approved', is_active: true, boost_hours: 24 },
        });
        showToast(`Boost 24h activado para "${o.title}".`);
      },
    },
    {
      label: 'Activar Boost Flash 72h',
      icon: <Flame className="h-3.5 w-3.5 text-primary" />,
      onClick: (o) => {
        updateOffer.mutate({
          id: o.id,
          input: { moderation_status: 'approved', is_active: true, boost_hours: 72 },
        });
        showToast(`Boost 72h activado para "${o.title}".`);
      },
    },
    {
      label: 'Quitar Boost',
      icon: <XCircle className="h-3.5 w-3.5" />,
      hidden: (o) => !o.is_boosted,
      onClick: (o) => {
        updateOffer.mutate({ id: o.id, input: { boost_hours: null } });
        showToast(`Boost removido de "${o.title}".`);
      },
    },
    {
      label: 'Alternar Pausar / Reactivar',
      icon: <Play className="h-3.5 w-3.5" />,
      onClick: (o) => {
        updateOffer.mutate({ id: o.id, input: { is_active: !o.is_active } });
      },
    },
    {
      label: 'Rechazar oferta',
      icon: <XCircle className="h-3.5 w-3.5" />,
      danger: true,
      hidden: (o) => o.moderation_status === 'rejected',
      onClick: (o) => {
        updateOffer.mutate({ id: o.id, input: { moderation_status: 'rejected' } });
        showToast(`Oferta "${o.title}" rechazada.`);
      },
    },
  ];

  const leadColumns: ColumnDef<AiposLead, unknown>[] = [
    {
      accessorKey: 'business_name',
      header: 'Negocio / Contacto',
      cell: ({ row }) => {
        const l = row.original;
        return (
          <div>
            <p className="font-extrabold text-foreground">{l.business_name}</p>
            <p className="text-[11px] text-muted-foreground">
              {l.contact_name} · {getSectorShortLabel(l.sector)}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: 'billing_need',
      header: 'Necesidad de Facturación',
      cell: ({ row }) => (
        <p className="max-w-xs text-xs text-foreground">{row.original.billing_need}</p>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Seguimiento',
      cell: ({ row }) => {
        const s = row.original.status;
        const variant =
          s === 'activo'
            ? 'verified'
            : s === 'nuevo'
              ? 'flash'
              : s === 'demo_agendada'
                ? 'primary'
                : 'muted';
        return <Badge variant={variant}>{AIPOS_LEAD_STATUS_LABELS[s]}</Badge>;
      },
    },
    {
      accessorKey: 'created_at',
      header: 'Fecha',
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {formatCaracasShortDate(row.original.created_at)}
        </span>
      ),
    },
  ];

  const makeLeadStatusAction = (
    status: AiposLeadStatus,
    label: string,
  ): RowActionItem<AiposLead> => ({
    label,
    hidden: (l) => l.status === status,
    onClick: (l) => {
      updateLeadStatus.mutate({ id: l.id, status });
      showToast(`Lead ${l.business_name} → ${AIPOS_LEAD_STATUS_LABELS[status]}.`);
    },
  });

  const leadActions: RowActionItem<AiposLead>[] = [
    {
      label: 'Escribir por WhatsApp',
      icon: <Phone className="h-3.5 w-3.5 text-success" />,
      onClick: (l) => {
        const url = buildWhatsAppUrl(
          l.whatsapp_phone,
          `Hola ${l.contact_name}, te escribimos del equipo enCatia / AIPOS Express por tu solicitud para ${l.business_name}.`,
        );
        window.open(url, '_blank', 'noopener,noreferrer');
      },
    },
    makeLeadStatusAction('contactado', 'Marcar Contactado'),
    makeLeadStatusAction('demo_agendada', 'Marcar Demo agendada'),
    makeLeadStatusAction('activo', 'Marcar Activo en AIPOS Express'),
    {
      ...makeLeadStatusAction('descartado', 'Descartar lead'),
      danger: true,
    },
  ];

  return (
    <div className="w-full max-w-full min-w-0 space-y-6">
      <div className="urban-card flex w-full max-w-full min-w-0 flex-col justify-between gap-3 rounded-2xl bg-asphalt p-5 text-asphalt-foreground sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-extrabold tracking-wider text-primary uppercase">
            enCatia Ops · Operación en Catia
          </p>
          <h1 className="font-display text-3xl font-black uppercase">
            Consola Admin y Fuerza de Ventas
          </h1>
          <p className="text-xs text-asphalt-foreground/80">
            {businesses.length} comercios · {pendingOffersCount} ofertas por aprobar · {newLeadsCount} leads nuevos de AIPOS Express
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setAdminAuthenticated(false)}
          className="self-start sm:self-auto"
        >
          <LogOut className="h-3.5 w-3.5" />
          Cerrar sesión Admin
        </Button>
      </div>

      {toastMsg && (
        <div
          role="status"
          className="urban-card-sm flex items-center gap-2 rounded-xl border-success bg-success/15 px-4 py-2.5 text-xs font-extrabold text-foreground"
        >
          <Check className="h-4 w-4 text-success" />
          {toastMsg}
        </div>
      )}

      {/* Pestañas Admin en 2 filas sin scroll horizontal (img2) */}
      <div className="grid w-full max-w-full grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          {
            id: 'businesses',
            label:
              pendingBizCount > 0
                ? `Comercios (${businesses.length} · ${pendingBizCount} pend.)`
                : `Comercios (${businesses.length})`,
            icon: Store,
          },
          {
            id: 'scanner',
            label: `Búsqueda & Prospectos (${readyProspectsCount})`,
            icon: Crosshair,
          },
          { id: 'quick-add', label: 'Alta Rápida en Calle', icon: Zap },
          {
            id: 'offers',
            label:
              pendingOffersCount > 0
                ? `Ofertas & Destacados (${pendingOffersCount} pend.)`
                : `Ofertas & Destacados (${offers.length})`,
            icon: Flame,
          },
          { id: 'qr', label: 'Sticker QR Imprimible', icon: QrCode },
          {
            id: 'aipos',
            label: `Solicitudes AIPOS (${leads.length})`,
            icon: Receipt,
          },
          {
            id: 'zones',
            label: 'Maestro de Zonas',
            icon: Globe,
          },
          {
            id: 'tags',
            label: `Etiquetas Globales (${globalTags.length})`,
            icon: Tag,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as AdminTab)}
              className={`urban-btn inline-flex h-10 w-full min-w-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-2.5 text-xs font-extrabold ${
                active
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card text-foreground hover:bg-muted'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'businesses' && (
        <DataTable
          data={filteredBusinesses}
          columns={businessColumns}
          actions={businessActions}
          searchPlaceholder="Buscar por nombre, sector, WhatsApp..."
          filterSlot={
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'active', 'pending', 'paused'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`h-8 cursor-pointer rounded-lg border px-2.5 text-xs font-bold ${
                    statusFilter === st
                      ? 'border-border bg-asphalt text-asphalt-foreground'
                      : 'border-border-subtle bg-card text-foreground'
                  }`}
                >
                  {st === 'all'
                    ? 'Todos'
                    : st === 'active'
                      ? 'Activos'
                      : st === 'pending'
                        ? 'Pendientes'
                        : 'Pausados'}
                </button>
              ))}
            </div>
          }
        />
      )}

      {tab === 'scanner' && (
        <GeoScannerPanel
          onOpenQr={(bizId) => {
            setQrBusinessId(bizId);
            setTab('qr');
          }}
          onToast={showToast}
        />
      )}

      {tab === 'quick-add' && (
        <QuickFieldRegisterForm
          onOpenQr={(bizId) => {
            setQrBusinessId(bizId);
            setTab('qr');
          }}
        />
      )}

      {tab === 'offers' && (
        <DataTable
          data={filteredOffers}
          columns={offerColumns}
          actions={offerActions}
          searchPlaceholder="Buscar oferta o código ENCATIA-..."
          filterSlot={
            <button
              type="button"
              onClick={() => setOnlyPendingOffers((v) => !v)}
              className={`h-9 cursor-pointer rounded-xl border-2 px-3 text-xs font-extrabold ${
                onlyPendingOffers
                  ? 'border-border bg-warning text-warning-foreground'
                  : 'border-border-subtle bg-card text-foreground'
              }`}
            >
              {onlyPendingOffers
                ? `Mostrando solo pendientes (${pendingOffersCount})`
                : `Ver solo pendientes (${pendingOffersCount})`}
            </button>
          }
        />
      )}

      {tab === 'qr' && (
        <StickerQrPrinter
          businesses={businesses}
          selectedBusinessId={qrBusinessId}
          onSelectBusinessId={setQrBusinessId}
        />
      )}

      {tab === 'aipos' && (
        <DataTable
          data={leads}
          columns={leadColumns}
          actions={leadActions}
          searchPlaceholder="Buscar prospecto AIPOS Express..."
        />
      )}

      {tab === 'zones' && <ZonesMasterPanel onSaved={showToast} />}

      {tab === 'tags' && (
        <div className="urban-card space-y-6 rounded-2xl p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-black uppercase text-foreground">
                Gestión de Tags Globales ({globalTags.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Controla los tags y especialidades disponibles para todos los comercios del hub. Cada empresa se identifica con los tags que selecciona y los nuevos tags creados se integran aquí automáticamente.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                for (const t of SUGGESTED_BUSINESS_TAGS) addGlobalTag(t);
                showToast('Tags sugeridos por defecto restaurados.');
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar predeterminados
            </button>
          </div>

          {/* Formulario rápido para agregar tag */}
          <div className="flex gap-2">
            <input
              type="text"
              value={adminNewTagInput}
              onChange={(e) => setAdminNewTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const clean = adminNewTagInput.trim();
                  if (clean) {
                    addGlobalTag(clean);
                    setAdminNewTagInput('');
                    showToast(`Tag #${clean} añadido a los tags globales.`);
                  }
                }
              }}
              placeholder="Escribe un nuevo tag global (ej. Pulitura 3M, Cauchera 24h)..."
              className="h-10 flex-1 rounded-xl border-2 border-border-subtle bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                const clean = adminNewTagInput.trim();
                if (clean) {
                  addGlobalTag(clean);
                  setAdminNewTagInput('');
                  showToast(`Tag #${clean} añadido a los tags globales.`);
                }
              }}
            >
              <Plus className="mr-1 h-4 w-4" />
              Agregar Tag
            </Button>
          </div>

          {/* Listado de tags globales */}
          <div className="flex flex-wrap gap-2.5">
            {globalTags.map((t) => {
              const countInBiz = businesses.filter((b) => b.tags?.includes(t)).length;
              return (
                <div
                  key={t}
                  className="flex items-center gap-2 rounded-xl border-2 border-border bg-card px-3 py-1.5 shadow-sm transition-all hover:border-primary"
                >
                  <span className="font-mono text-xs font-black text-primary">#{t}</span>
                  {countInBiz > 0 && (
                    <span
                      className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground"
                      title={`${countInBiz} comercios usan este tag`}
                    >
                      {countInBiz} {countInBiz === 1 ? 'local' : 'locales'}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      removeGlobalTag(t);
                      showToast(`Tag #${t} eliminado de los tags globales.`);
                    }}
                    title={`Eliminar #${t}`}
                    className="cursor-pointer rounded p-1 text-muted-foreground hover:bg-accent-flash/10 hover:text-accent-flash"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {offerCreateBiz && (
        <OfferFormModal
          open={Boolean(offerCreateBiz)}
          onClose={() => setOfferCreateBiz(null)}
          businessId={offerCreateBiz.id}
          businessName={offerCreateBiz.name}
          autoApprove
        />
      )}
    </div>
  );
}
