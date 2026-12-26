import { useEffect, useMemo, useRef, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Activity,
  BadgeCheck,
  BarChart3,
  Check,
  Crosshair,
  Crown,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Flame,
  Globe,
  KeyRound,
  LogOut,
  Mail,
  Megaphone,
  MessageSquareText,
  Pause,
  Phone,
  Play,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  Rocket,
  RotateCcw,
  Send,
  Smartphone,
  Store,
  Tag,
  Trash2,
  UserPlus,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  AIPOS_LEAD_STATUS_LABELS,
  BUSINESS_PLANS,
  SUGGESTED_BUSINESS_TAGS,
  getCategoryShortLabel,
  getSectorLabel,
  getSectorShortLabel,
} from '@/domain/constants';
import { buildMerchantLinks } from '@/domain/message-templates';
import {
  downloadBusinessesCsv,
  exportBusinessesPdf,
  mapBusinessToExportRow,
} from '@/domain/business-export';
import { stripSystemGeoCodes } from '@/domain/geo-scanner';
import { formatCaracasShortDate, isExpiredTimestamp } from '@/domain/time-caracas';
import type {
  AiposLead,
  AiposLeadStatus,
  Business,
  Offer,
} from '@/domain/types';
import { getSupabaseClient } from '@/data/supabase-client';
import {
  getRepository,
  useAiposLeads,
  useAllOffers,
  useBusinesses,
  useBusinessMetrics,
  useGeoBlocks,
  useGeoSectors,
  useMessageQueue,
  useRawBusinesses,
  useRotatePinMutation,
  useSyncGoogleBusinessMutation,
  useUpdateAiposLeadStatusMutation,
  useUpdateBusinessMutation,
  useUpdateOfferMutation,
  useZones,
} from '@/data/queries';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { BusinessStatsCards } from '@/components/ui/BusinessStatsCards';
import { Button } from '@/components/ui/Button';
import { DataTable, type RowActionItem } from '@/components/ui/DataTable';
import { Dialog } from '@/components/ui/Dialog';
import { OfferFormModal } from '@/features/merchant/OfferFormModal';
import { SeoHead } from '@/components/seo/SeoHead';
import { CANONICAL_ROOT_DOMAIN, DEFAULT_OG_IMAGE } from '@/domain/seo';
import { AdminAccessGate, RegisterAdminForm } from './AdminAccessGate';
import { AdminBusinessDetailModal } from './AdminBusinessDetailModal';
import { AdsManagerPanel } from './AdsManagerPanel';
import { ContactsNewsletterPanel } from './ContactsNewsletterPanel';
import { GeoScannerPanel } from './GeoScannerPanel';
import { GoogleSyncPanel } from './GoogleSyncPanel';
import { LocationHygienePanel } from './LocationHygienePanel';
import { MessagingTemplatesPanel } from './MessagingTemplatesPanel';
import { PushMonitoringCenter } from './PushMonitoringCenter';
import { QuickFieldRegisterForm } from './QuickFieldRegisterForm';
import { SearchKpisPanel } from './SearchKpisPanel';
import { SeoAndGbpPanel } from './SeoAndGbpPanel';
import { StickerQrPrinter } from './StickerQrPrinter';
import { AdminDashboardPanel } from './AdminDashboardPanel';
import { ZonesMasterPanel } from './ZonesMasterPanel';

type AdminTab =
  | 'dashboard'
  | 'businesses'
  | 'ads'
  | 'contacts-newsletter'
  | 'kpis'
  | 'hygiene'
  | 'google-sync'
  | 'scanner'
  | 'quick-add'
  | 'offers'
  | 'qr'
  | 'aipos'
  | 'messaging'
  | 'push-monitor'
  | 'zones'
  | 'seo-gbp'
  | 'tags';

export function AdminPage() {
  const adminAuthenticated = useAppStore((s) => s.adminAuthenticated);
  const adminSession = useAppStore((s) => s.adminSession);
  const logoutAdmin = useAppStore((s) => s.logoutAdmin);

  const [tab, setTab] = useState<AdminTab>('businesses');
  const [showRegisterAdminModal, setShowRegisterAdminModal] = useState(false);
  const [qrBusinessId, setQrBusinessId] = useState<string | null>(null);
  const [offerFilter, setOfferFilter] = useState<
    'all' | 'pending' | 'approved' | 'paused' | 'expiring' | 'expired'
  >('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'paused'>('all');
  const [vipFilter, setVipFilter] = useState(false);
  const [verifiedFilter, setVerifiedFilter] = useState(false);
  const [aiposFilter, setAiposFilter] = useState(false);
  const [bizZoneFilter, setBizZoneFilter] = useState<string>('all');
  const [bizSectorFilter, setBizSectorFilter] = useState<string>('all');
  const [bizBlockFilter, setBizBlockFilter] = useState<string>('all');
  const [exportingBizPdf, setExportingBizPdf] = useState(false);
  const [sectorSyncState, setSectorSyncState] = useState<{
    running: boolean;
    done: number;
    total: number;
    updated: number;
    errors: number;
    currentName: string;
    scopeLabel: string;
  } | null>(null);
  const sectorSyncCancelRef = useRef(false);
  const [offerCreateBiz, setOfferCreateBiz] = useState<Business | null>(null);
  const [statsBiz, setStatsBiz] = useState<Business | null>(null);
  const [detailBiz, setDetailBiz] = useState<Business | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const globalTags = useAppStore((s) => s.globalTags);
  const addGlobalTag = useAppStore((s) => s.addGlobalTag);
  const removeGlobalTag = useAppStore((s) => s.removeGlobalTag);
  const [adminNewTagInput, setAdminNewTagInput] = useState('');

  const { data: businesses = [] } = useBusinesses(true);
  const { data: statsBizMetrics, isLoading: statsLoading } = useBusinessMetrics(statsBiz?.id);
  const { data: offers = [] } = useAllOffers();
  const { data: leads = [] } = useAiposLeads();
  const { data: rawProspects = [] } = useRawBusinesses();
  const { data: pendingQueueItems = [] } = useMessageQueue('queued');
  const { data: zones = [] } = useZones();
  const { data: allSectors = [] } = useGeoSectors(bizZoneFilter !== 'all' ? bizZoneFilter : undefined);
  const { data: allBlocks = [] } = useGeoBlocks(
    bizSectorFilter !== 'all' ? bizSectorFilter : undefined,
    bizZoneFilter !== 'all' ? bizZoneFilter : undefined,
  );

  const { dispatchMessage, enqueueMessage, dispatchOrEnqueueAdminMessage } =
    useProgrammedMessenger();

  const updateBusiness = useUpdateBusinessMutation();
  const rotatePin = useRotatePinMutation();
  const updateOffer = useUpdateOfferMutation();
  const updateLeadStatus = useUpdateAiposLeadStatusMutation();
  const syncGoogleBusiness = useSyncGoogleBusinessMutation();

  const handleSyncBusinessesFromGoogle = async (rows: Business[], scopeLabel: string) => {
    if (rows.length === 0 || sectorSyncState?.running) return;
    sectorSyncCancelRef.current = false;

    const prioritized = [...rows].sort((a, b) => {
      const aMissing = !a.google_reviews || a.google_reviews.length === 0 ? 0 : 1;
      const bMissing = !b.google_reviews || b.google_reviews.length === 0 ? 0 : 1;
      if (aMissing !== bMissing) return aMissing - bMissing;
      return (b.baseline_reviews_count ?? 0) - (a.baseline_reviews_count ?? 0);
    });

    let adminAccessToken: string | undefined;
    const supa = getSupabaseClient();
    if (supa) {
      const { data } = await supa.auth.getSession();
      adminAccessToken = data.session?.access_token;
    }

    let done = 0;
    let updated = 0;
    let errors = 0;
    setSectorSyncState({
      running: true,
      done: 0,
      total: prioritized.length,
      updated: 0,
      errors: 0,
      currentName: prioritized[0]?.name ?? '',
      scopeLabel,
    });

    for (const biz of prioritized) {
      if (sectorSyncCancelRef.current) break;
      setSectorSyncState({
        running: true,
        done,
        total: prioritized.length,
        updated,
        errors,
        currentName: biz.name,
        scopeLabel,
      });
      try {
        await syncGoogleBusiness.mutateAsync({
          businessId: biz.id,
          slug: biz.slug,
          payload: {
            force: true,
            admin_access_token: adminAccessToken,
          },
        });
        updated += 1;
      } catch {
        errors += 1;
      }
      done += 1;
      setSectorSyncState({
        running: true,
        done,
        total: prioritized.length,
        updated,
        errors,
        currentName: biz.name,
        scopeLabel,
      });
    }

    const cancelled = sectorSyncCancelRef.current;
    setSectorSyncState(null);
    showToast(
      cancelled
        ? `Sincronización detenida (${scopeLabel}): ${updated} actualizados, ${errors} errores (${done}/${prioritized.length}).`
        : `Sincronización completa (${scopeLabel}): ${updated} actualizados, ${errors} errores.`,
    );
  };

  const hubHost =
    typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';

  const getBizLinks = (b: Business) => {
    const zone = zones.find((z) => z.id === b.zone_id) ?? zones[0];
    return {
      zone,
      ...buildMerchantLinks({ slug: b.slug, zone, includeAcceptTerms: true }),
    };
  };

  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!adminAuthenticated) return;
    if (getRepository().mode !== 'supabase') return;
    const supa = getSupabaseClient();
    if (!supa) return;
    void supa.auth.getSession().then(({ data }) => {
      if (!data.session?.access_token) {
        logoutAdmin();
      }
    });
  }, [adminAuthenticated, logoutAdmin]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3500);
  };

  const bizMap = useMemo(() => {
    const map = new Map<string, Business>();
    for (const b of businesses) map.set(b.id, b);
    return map;
  }, [businesses]);

  const zoneNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const z of zones) map.set(z.id, z.short_name || z.name);
    return map;
  }, [zones]);

  const blockLabelById = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of allBlocks) map.set(b.id, stripSystemGeoCodes(b.label) || b.label);
    return map;
  }, [allBlocks]);

  const selectedBizSectorObj = useMemo(
    () => allSectors.find((s) => s.id === bizSectorFilter || s.slug === bizSectorFilter) ?? null,
    [allSectors, bizSectorFilter],
  );

  const filteredBusinesses = useMemo(() => {
    return businesses.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (bizZoneFilter !== 'all' && (b.zone_id ?? 'zone-catia') !== bizZoneFilter) return false;
      if (bizSectorFilter !== 'all') {
        const matchesId = b.sector_id === bizSectorFilter;
        const matchesSlug = selectedBizSectorObj
          ? b.sector === selectedBizSectorObj.slug
          : b.sector === bizSectorFilter;
        if (!matchesId && !matchesSlug) return false;
      }
      if (bizBlockFilter !== 'all' && b.block_id !== bizBlockFilter) return false;
      if (vipFilter && b.plan !== 'vip') return false;
      if (verifiedFilter && !b.is_verified) return false;
      if (aiposFilter && !b.has_aipos_express) return false;
      return true;
    });
  }, [
    businesses,
    statusFilter,
    bizZoneFilter,
    bizSectorFilter,
    bizBlockFilter,
    selectedBizSectorObj,
    vipFilter,
    verifiedFilter,
    aiposFilter,
  ]);

  const isExpiringSoon = (iso: string) => {
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) return false;
    const diff = ms - Date.now();
    return diff > 0 && diff <= 48 * 3_600_000;
  };

  const expiringOffersCount = useMemo(
    () =>
      offers.filter(
        (o) => o.is_active && o.moderation_status === 'approved' && isExpiringSoon(o.expires_at),
      ).length,
    [offers],
  );

  const filteredOffers = useMemo(() => {
    switch (offerFilter) {
      case 'pending':
        return offers.filter((o) => o.moderation_status === 'pending');
      case 'approved':
        return offers.filter((o) => o.moderation_status === 'approved' && o.is_active);
      case 'paused':
        return offers.filter((o) => !o.is_active);
      case 'expiring':
        return offers.filter(
          (o) => o.is_active && o.moderation_status === 'approved' && isExpiringSoon(o.expires_at),
        );
      case 'expired':
        return offers.filter((o) => isExpiredTimestamp(o.expires_at));
      default:
        return offers;
    }
  }, [offers, offerFilter]);

  const adminNoIndexSeo = {
    title: 'Consola Admin | esmasbarato.com',
    description: 'Panel administrativo interno de esmasbarato.com.',
    canonicalUrl: `${CANONICAL_ROOT_DOMAIN}/admin`,
    h1: 'Consola Admin',
    answerSummary: 'Acceso administrativo restringido.',
    keywords: [],
    isoRegion: 'VE',
    placename: 'Venezuela',
    latitude: 10.4806,
    longitude: -66.9036,
    ogImage: DEFAULT_OG_IMAGE,
    noindex: true,
  };

  if (!adminAuthenticated) {
    return (
      <>
        <SeoHead seo={adminNoIndexSeo} />
        <AdminAccessGate />
      </>
    );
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
      label: 'Detalles',
      icon: <Eye className="h-3.5 w-3.5 text-primary" />,
      onClick: (b) => setDetailBiz(b),
    },
    {
      label: 'Ver estadísticas',
      icon: <BarChart3 className="h-3.5 w-3.5 text-primary" />,
      onClick: (b) => setStatsBiz(b),
    },
    {
      label: 'Planes y Verificación',
      icon: <Crown className="h-3.5 w-3.5 text-warning" />,
      children: [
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
      ],
    },
    {
      label: 'Ofertas y Sticker QR',
      icon: <QrCode className="h-3.5 w-3.5 text-primary" />,
      children: [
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
      ],
    },
    {
      label: 'PIN y Mensajería',
      icon: <KeyRound className="h-3.5 w-3.5 text-primary" />,
      children: [
        {
          label: 'Rotar PIN y abrir WhatsApp',
          icon: <KeyRound className="h-3.5 w-3.5 text-primary" />,
          onClick: (b) => {
            void rotatePin.mutateAsync(b.id).then(({ pin }) => {
              showToast(`Nuevo PIN para ${b.name}: ${pin}`);
              const links = getBizLinks(b);
              void dispatchMessage({
                templateKey: 'merchant_pin_recovery_delivery',
                recipientOverride: b.whatsapp_phone,
                recipientLabel: b.name,
                businessId: b.id,
                sourceContext: 'admin_rotate_pin_direct',
                variables: {
                  nombre_zona: links.zone?.name ?? 'enCatia',
                  dominio_zona: links.dominio_zona,
                  dominio_hub: hubHost,
                  nombre_comercio: b.name,
                  pin_acceso: pin,
                  telefono_comercio: b.whatsapp_phone,
                  url_mi_negocio: links.url_mi_negocio,
                },
              });
            });
          },
        },
        {
          label: 'Rotar PIN y poner en cola (Móvil)',
          icon: <Smartphone className="h-3.5 w-3.5 text-warning" />,
          onClick: (b) => {
            void rotatePin.mutateAsync(b.id).then(async ({ pin }) => {
              const links = getBizLinks(b);
              await enqueueMessage({
                templateKey: 'merchant_pin_recovery_delivery',
                recipientPhone: b.whatsapp_phone,
                recipientName: b.name,
                sectorLabel: getSectorLabel(b.sector, b.custom_sector),
                businessId: b.id,
                sourceContext: 'admin_rotate_pin_queue',
                variables: {
                  nombre_zona: links.zone?.name ?? 'enCatia',
                  dominio_zona: links.dominio_zona,
                  dominio_hub: hubHost,
                  nombre_comercio: b.name,
                  pin_acceso: pin,
                  telefono_comercio: b.whatsapp_phone,
                  url_mi_negocio: links.url_mi_negocio,
                },
              });
              showToast(`Nuevo PIN (${pin}) para ${b.name} puesto en Cola de Envíos Móvil.`);
            });
          },
        },
        {
          label: 'Enviar bienvenida + AIPOS (WhatsApp / Cola)',
          icon: <Send className="h-3.5 w-3.5 text-success" />,
          onClick: (b) => {
            const sectorLabel = getSectorLabel(b.sector, b.custom_sector);
            const links = getBizLinks(b);
            void dispatchOrEnqueueAdminMessage({
              templateKey: 'scanner_prospect_approved',
              recipientPhone: b.whatsapp_phone,
              recipientName: b.name,
              sectorLabel,
              businessId: b.id,
              sourceContext: 'admin_business_welcome',
              variables: {
                nombre_comercio: b.name,
                nombre_sector: sectorLabel,
                nombre_zona: links.zone?.name ?? 'enCatia',
                dominio_zona: links.dominio_zona,
                dominio_hub: hubHost,
                punto_referencia: b.landmark_reference,
                url_vitrina: links.url_vitrina,
                url_mi_negocio: links.url_mi_negocio,
                telefono_comercio: b.whatsapp_phone,
                pin_acceso: b.merchant_pin ?? 'Consultar',
              },
            }).then((res) => {
              showToast(
                res.queued
                  ? `Bienvenida de ${b.name} agregada a la Cola de Envíos Móvil.`
                  : `Abriendo WhatsApp de bienvenida para ${b.name}.`,
              );
            });
          },
        },
      ],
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
      label: 'Notificar aprobación al comercio (WhatsApp)',
      icon: <Phone className="h-3.5 w-3.5 text-success" />,
      hidden: (o) => o.moderation_status !== 'approved',
      onClick: (o) => {
        const biz = bizMap.get(o.business_id);
        if (!biz) return;
        const links = getBizLinks(biz);
        void dispatchMessage({
          templateKey: 'offer_approved_notify_merchant',
          recipientOverride: biz.whatsapp_phone,
          recipientLabel: biz.name,
          businessId: biz.id,
          offerId: o.id,
          sourceContext: 'admin_offer_approved_direct',
          variables: {
            nombre_comercio: biz.name,
            titulo_oferta: o.title,
            codigo_cupon: o.coupon_code,
            nombre_zona: links.zone?.name ?? 'enCatia',
            dominio_zona: links.dominio_zona,
            dominio_hub: hubHost,
            url_vitrina: links.url_vitrina,
          },
        });
      },
    },
    {
      label: 'Encolar aviso de aprobación (Móvil)',
      icon: <Smartphone className="h-3.5 w-3.5 text-warning" />,
      hidden: (o) => o.moderation_status !== 'approved',
      onClick: (o) => {
        const biz = bizMap.get(o.business_id);
        if (!biz) return;
        const links = getBizLinks(biz);
        void enqueueMessage({
          templateKey: 'offer_approved_notify_merchant',
          recipientPhone: biz.whatsapp_phone,
          recipientName: biz.name,
          sectorLabel: getSectorLabel(biz.sector, biz.custom_sector),
          businessId: biz.id,
          offerId: o.id,
          sourceContext: 'admin_offer_approved_queue',
          variables: {
            nombre_comercio: biz.name,
            titulo_oferta: o.title,
            codigo_cupon: o.coupon_code,
            nombre_zona: links.zone?.name ?? 'enCatia',
            dominio_zona: links.dominio_zona,
            dominio_hub: hubHost,
            url_vitrina: links.url_vitrina,
          },
        }).then(() => {
          showToast(`Aviso de "${o.title}" puesto en Cola de Envíos Móvil.`);
        });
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
        void dispatchMessage({
          templateKey: 'aipos_lead_admin_followup',
          recipientOverride: l.whatsapp_phone,
          recipientLabel: l.business_name,
          businessId: l.business_id ?? null,
          sourceContext: 'admin_aipos_lead_direct',
          variables: {
            nombre_contacto: l.contact_name,
            nombre_zona: 'enCatia',
            nombre_comercio: l.business_name,
          },
        });
      },
    },
    {
      label: 'Poner seguimiento en cola (Móvil)',
      icon: <Smartphone className="h-3.5 w-3.5 text-warning" />,
      onClick: (l) => {
        void enqueueMessage({
          templateKey: 'aipos_lead_admin_followup',
          recipientPhone: l.whatsapp_phone,
          recipientName: `${l.business_name} (${l.contact_name})`,
          sectorLabel: getSectorLabel(l.sector),
          businessId: l.business_id ?? null,
          sourceContext: 'admin_aipos_lead_queue',
          variables: {
            nombre_contacto: l.contact_name,
            nombre_zona: 'enCatia',
            nombre_comercio: l.business_name,
          },
        }).then(() => {
          showToast(`Seguimiento AIPOS para ${l.business_name} puesto en Cola Móvil.`);
        });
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
      <SeoHead seo={adminNoIndexSeo} />
      {/* Cabecera limpia estilo Dashboard */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-border bg-card p-4 shadow-[var(--shadow-card)] sm:p-5">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-0.5 text-[10px] font-extrabold tracking-[0.06em] text-brand-strong uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            enCatia Ops ·{' '}
            {adminSession.role === 'data_loader'
              ? 'Cargador de Datos'
              : 'Administrador Maestro'}
          </div>
          <h1 className="font-display mt-1.5 text-2xl font-extrabold tracking-[-0.02em] text-foreground sm:text-3xl">
            Consola Admin y Fuerza de Ventas
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-muted-foreground">
            <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2.5 py-0.5 text-ink-2">
              <strong className="font-bold text-foreground">{businesses.length}</strong> comercios
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2.5 py-0.5 text-ink-2">
              <strong className="font-bold text-foreground">{pendingOffersCount}</strong> ofertas por aprobar
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2.5 py-0.5 text-ink-2">
              <strong className="font-bold text-foreground">{newLeadsCount}</strong> leads AIPOS
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {adminSession.role !== 'data_loader' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowRegisterAdminModal(true)}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Registrar Admin / Cargador
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => logoutAdmin()}
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </Button>
        </div>
      </div>

      {showRegisterAdminModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-asphalt/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Registrar nuevo administrador"
        >
          <div className="urban-card w-full max-w-md space-y-4 rounded-2xl bg-card p-5">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-foreground">
                  Registrar Administrador
                </h2>
                <p className="text-xs text-muted-foreground">
                  Guarda el nuevo acceso en base de datos y descarga el respaldo para tu PC.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterAdminModal(false)}
                aria-label="Cerrar modal"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border text-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <RegisterAdminForm
              requireSetupKey={false}
              onSuccess={(payload) => {
                showToast(`Administrador ${payload.email} registrado en base de datos.`);
              }}
            />
          </div>
        </div>
      )}

      {toastMsg && (
        <div
          role="status"
          className="urban-card-sm flex items-center gap-2 rounded-xl border-success bg-success/15 px-4 py-2.5 text-xs font-extrabold text-foreground"
        >
          <Check className="h-4 w-4 text-success" />
          {toastMsg}
        </div>
      )}

      {/* Layout Dashboard con Sidebar lateral elegante y limpia */}
      <div className="grid w-full max-w-full grid-cols-1 items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside
          aria-label="Navegación del panel de administración"
          className="rounded-[20px] border border-border bg-card p-2.5 shadow-[var(--shadow-card)] lg:sticky lg:top-[88px] lg:p-3"
        >
          {/* Vista móvil: tira horizontal scrollable */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar lg:hidden">
            {[
              { id: 'businesses', label: 'Comercios', count: businesses.length, icon: Store },
              { id: 'offers', label: 'Ofertas', count: offers.length, icon: Flame },
              { id: 'hygiene', label: 'Limpieza', icon: EyeOff },
              { id: 'scanner', label: 'Prospectos', count: readyProspectsCount, icon: Crosshair },
              { id: 'quick-add', label: 'Alta Rápida', icon: Zap },
              { id: 'kpis', label: 'KPIs', icon: BarChart3 },
              { id: 'ads', label: 'Publicidad', icon: Megaphone },
              { id: 'contacts-newsletter', label: 'Boletines', icon: Mail },
              { id: 'aipos', label: 'AIPOS', count: leads.length, icon: Receipt },
              { id: 'messaging', label: 'Plantillas', count: pendingQueueItems.length, icon: MessageSquareText },
              { id: 'push-monitor', label: 'Push', icon: Activity },
              { id: 'qr', label: 'QR', icon: QrCode },
              { id: 'zones', label: 'Zonas', icon: Globe },
              { id: 'seo-gbp', label: 'SEO', icon: Rocket },
              { id: 'tags', label: 'Etiquetas', count: globalTags.length, icon: Tag },
            ]
              .filter((item) =>
                adminSession.role === 'data_loader'
                  ? ['businesses', 'scanner', 'quick-add', 'offers', 'qr', 'messaging'].includes(
                      item.id,
                    )
                  : true,
              )
              .map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={`mob-adm-${item.id}`}
                    type="button"
                    onClick={() => setTab(item.id as AdminTab)}
                    className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] px-3 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-brand-soft text-brand-strong'
                        : 'bg-soft text-ink-2 hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
          </div>

          {/* Vista escritorio: Sidebar vertical agrupado */}
          <nav className="hidden space-y-4 lg:block">
            {[
              {
                group: 'Directorio',
                items: [
                  {
                    id: 'dashboard' as AdminTab,
                    label: 'Dashboard',
                    icon: BarChart3,
                  },
                  {
                    id: 'businesses' as AdminTab,
                    label: 'Comercios',
                    count: businesses.length,
                    alert: pendingBizCount > 0 ? pendingBizCount : 0,
                    icon: Store,
                  },
                  {
                    id: 'offers' as AdminTab,
                    label: 'Ofertas & Destacados',
                    count: offers.length,
                    alert: pendingOffersCount > 0 ? pendingOffersCount : 0,
                    icon: Flame,
                  },
                  { id: 'hygiene' as AdminTab, label: 'Limpieza Inteligente', icon: EyeOff },
                  { id: 'google-sync' as AdminTab, label: 'Sincronización Google', icon: RefreshCw },
                  {
                    id: 'scanner' as AdminTab,
                    label: 'Búsqueda & Prospectos',
                    count: readyProspectsCount,
                    icon: Crosshair,
                  },
                  { id: 'quick-add' as AdminTab, label: 'Alta Rápida en Calle', icon: Zap },
                ],
              },
              {
                group: 'Crecimiento & KPIs',
                items: [
                  { id: 'kpis' as AdminTab, label: 'Búsquedas & KPIs', icon: BarChart3 },
                  { id: 'ads' as AdminTab, label: 'Publicidad & Ads', icon: Megaphone },
                  { id: 'contacts-newsletter' as AdminTab, label: 'Boletines & Contacto', icon: Mail },
                  {
                    id: 'aipos' as AdminTab,
                    label: 'Solicitudes AIPOS',
                    count: leads.length,
                    icon: Receipt,
                  },
                ],
              },
              {
                group: 'Operación & Push',
                items: [
                  {
                    id: 'messaging' as AdminTab,
                    label: 'Cola & Plantillas',
                    alert: pendingQueueItems.length > 0 ? pendingQueueItems.length : 0,
                    icon: MessageSquareText,
                  },
                  { id: 'push-monitor' as AdminTab, label: 'Monitoreo & Push', icon: Activity },
                  { id: 'qr' as AdminTab, label: 'Sticker QR Imprimible', icon: QrCode },
                ],
              },
              {
                group: 'Configuración',
                items: [
                  { id: 'zones' as AdminTab, label: 'Maestro de Zonas', icon: Globe },
                  { id: 'seo-gbp' as AdminTab, label: 'SEO & Google Business', icon: Rocket },
                  {
                    id: 'tags' as AdminTab,
                    label: 'Etiquetas Globales',
                    count: globalTags.length,
                    icon: Tag,
                  },
                ],
              },
            ]
              .map((section) => ({
                ...section,
                items: section.items.filter((item) =>
                  adminSession.role === 'data_loader'
                    ? ['businesses', 'scanner', 'quick-add', 'offers', 'qr', 'messaging'].includes(
                        item.id,
                      )
                    : true,
                ),
              }))
              .filter((section) => section.items.length > 0)
              .map((section) => (
                <div key={section.group} className="space-y-1">
                  <p className="px-2.5 text-[10px] font-extrabold tracking-[0.08em] text-muted-2 uppercase">
                    {section.group}
                  </p>
                  <div className="space-y-0.5">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const active = tab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTab(item.id)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] px-2.5 py-2 text-left text-[12.5px] font-bold transition-colors ${
                            active
                              ? 'bg-brand-soft text-brand-strong'
                              : 'text-ink-2 hover:bg-soft hover:text-foreground'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon
                              className={`h-4 w-4 shrink-0 ${
                                active ? 'text-brand-strong' : 'text-muted-foreground'
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {('alert' in item && item.alert && item.alert > 0) ? (
                            <span className="shrink-0 rounded-full bg-primary px-1.5 py-0.5 font-mono text-[10px] leading-none font-extrabold text-primary-foreground">
                              {item.alert}
                            </span>
                          ) : ('count' in item && typeof item.count === 'number') ? (
                            <span
                              className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold ${
                                active
                                  ? 'bg-card text-brand-strong'
                                  : 'bg-soft-2 text-muted-foreground'
                              }`}
                            >
                              {item.count}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
          </nav>
        </aside>

        {/* Columna principal de contenido */}
        <div className="min-w-0 space-y-4">

      {tab === 'dashboard' && (
        <AdminDashboardPanel
          businesses={businesses}
          offers={offers}
          zones={zones}
          sectors={allSectors}
          blocks={allBlocks}
        />
      )}

      {tab === 'businesses' && (
        <DataTable
          data={filteredBusinesses}
          columns={businessColumns}
          actions={businessActions}
          searchPlaceholder="Buscar por nombre, sector, WhatsApp..."
          filterSlot={
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                aria-label="Filtrar comercios por zona"
                value={bizZoneFilter}
                onChange={(e) => {
                  setBizZoneFilter(e.target.value);
                  setBizSectorFilter('all');
                  setBizBlockFilter('all');
                }}
                className="h-8 rounded-lg border border-border-subtle bg-card px-2 text-xs font-bold text-foreground"
              >
                <option value="all">Todas las zonas</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.short_name} ({z.city})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrar comercios por sector"
                value={bizSectorFilter}
                onChange={(e) => {
                  setBizSectorFilter(e.target.value);
                  setBizBlockFilter('all');
                }}
                className="h-8 rounded-lg border border-border-subtle bg-card px-2 text-xs font-bold text-foreground"
              >
                <option value="all">Todos los sectores</option>
                {allSectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrar comercios por cuadra"
                value={bizBlockFilter}
                onChange={(e) => setBizBlockFilter(e.target.value)}
                className="h-8 max-w-[200px] truncate rounded-lg border border-border-subtle bg-card px-2 text-xs font-bold text-foreground"
              >
                <option value="all">Todas las cuadras</option>
                {allBlocks.map((blk) => (
                  <option key={blk.id} value={blk.id}>
                    {stripSystemGeoCodes(blk.label) || blk.code}
                  </option>
                ))}
              </select>

              {(['all', 'active', 'pending', 'paused'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`h-8 cursor-pointer rounded-lg border px-2.5 text-xs font-bold ${
                    statusFilter === st
                      ? 'border-transparent bg-primary text-primary-foreground'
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

              <button
                type="button"
                onClick={() => setVipFilter((prev) => !prev)}
                className={`h-8 cursor-pointer rounded-lg border px-2.5 text-xs font-bold ${
                  vipFilter
                    ? 'border-transparent bg-warning text-warning-foreground'
                    : 'border-border-subtle bg-card text-foreground'
                }`}
              >
                VIP
              </button>
              <button
                type="button"
                onClick={() => setVerifiedFilter((prev) => !prev)}
                className={`h-8 cursor-pointer rounded-lg border px-2.5 text-xs font-bold ${
                  verifiedFilter
                    ? 'border-transparent bg-blue text-white'
                    : 'border-border-subtle bg-card text-foreground'
                }`}
              >
                Verificados
              </button>
              <button
                type="button"
                onClick={() => setAiposFilter((prev) => !prev)}
                className={`h-8 cursor-pointer rounded-lg border px-2.5 text-xs font-bold ${
                  aiposFilter
                    ? 'border-transparent bg-primary text-primary-foreground'
                    : 'border-border-subtle bg-card text-foreground'
                }`}
              >
                AIPOS Express
              </button>
            </div>
          }
          renderFooterActions={(rows) => {
            const scope = {
              sourceLabel: 'Comercios' as const,
              zoneLabel:
                bizZoneFilter !== 'all' ? zoneNameById.get(bizZoneFilter) : undefined,
              sectorLabel: selectedBizSectorObj?.name,
              blockLabel:
                bizBlockFilter !== 'all' ? blockLabelById.get(bizBlockFilter) : undefined,
            };
            const exportRows = rows.map((b) =>
              mapBusinessToExportRow(b, { zoneNameById, blockLabelById }),
            );
            return (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={exportRows.length === 0 || Boolean(sectorSyncState?.running)}
                  onClick={() => {
                    const label =
                      selectedBizSectorObj?.name ||
                      (bizZoneFilter !== 'all' ? zoneNameById.get(bizZoneFilter) : undefined) ||
                      'Todos los comercios';
                    void handleSyncBusinessesFromGoogle(rows, label);
                  }}
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-primary ${
                      sectorSyncState?.running ? 'animate-spin' : ''
                    }`}
                  />
                  {sectorSyncState?.running
                    ? `Actualizando ${sectorSyncState.done}/${sectorSyncState.total}...`
                    : selectedBizSectorObj
                      ? `Actualizar sector (${exportRows.length})`
                      : `Actualizar desde Google (${exportRows.length})`}
                </Button>
                {sectorSyncState?.running && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      sectorSyncCancelRef.current = true;
                    }}
                  >
                    Detener
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={exportRows.length === 0}
                  onClick={() => {
                    const fileName = downloadBusinessesCsv(exportRows, scope);
                    showToast(`CSV exportado (${exportRows.length} comercios): ${fileName}`);
                  }}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-success" />
                  Exportar CSV
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={exportRows.length === 0 || exportingBizPdf}
                  onClick={() => {
                    setExportingBizPdf(true);
                    void exportBusinessesPdf(exportRows, scope)
                      .then((fileName) => {
                        showToast(`PDF exportado (${exportRows.length} comercios): ${fileName}`);
                      })
                      .catch((err) => {
                        showToast(
                          err instanceof Error ? err.message : 'Error generando el PDF.',
                        );
                      })
                      .finally(() => setExportingBizPdf(false));
                  }}
                >
                  <FileText className="h-3.5 w-3.5 text-primary" />
                  {exportingBizPdf ? 'Generando PDF...' : 'Exportar PDF'}
                </Button>
                {sectorSyncState?.running && (
                  <span className="w-full text-[11px] font-semibold text-muted-foreground">
                    Sincronizando <strong className="text-foreground">{sectorSyncState.currentName}</strong> ·{' '}
                    {sectorSyncState.updated} OK · {sectorSyncState.errors} errores
                  </span>
                )}
              </div>
            );
          }}
        />
      )}

      {tab === 'hygiene' && (
        <LocationHygienePanel
          businesses={businesses}
          zones={zones}
          onNotify={showToast}
        />
      )}

      {tab === 'ads' && (
        <AdsManagerPanel
          businesses={businesses}
          zones={zones}
          onNotify={showToast}
        />
      )}

      {tab === 'contacts-newsletter' && (
        <ContactsNewsletterPanel zones={zones} onNotify={showToast} />
      )}

      {tab === 'kpis' && <SearchKpisPanel zones={zones} />}

      {tab === 'google-sync' && (
        <GoogleSyncPanel
          businesses={businesses}
          zones={zones}
          onNotify={showToast}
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
        <div className="space-y-3">
          {(pendingOffersCount > 0 || expiringOffersCount > 0) && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {pendingOffersCount > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-warning/50 bg-warning/10 px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-extrabold text-foreground">
                      🔔 {pendingOffersCount}{' '}
                      {pendingOffersCount === 1
                        ? 'nueva oferta por aprobar'
                        : 'nuevas ofertas por aprobar'}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Revisa y aprueba las promociones enviadas por los comercios.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setOfferFilter('pending')}
                  >
                    Ver pendientes
                  </Button>
                </div>
              )}

              {expiringOffersCount > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-accent-flash/40 bg-accent-flash/10 px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-extrabold text-foreground">
                      ⏳ {expiringOffersCount}{' '}
                      {expiringOffersCount === 1
                        ? 'oferta por vencer (< 48h)'
                        : 'ofertas por vencer (< 48h)'}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Avisa al comercio para renovarla antes de que salga de portada.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setOfferFilter('expiring')}
                  >
                    Ver por vencer
                  </Button>
                </div>
              )}
            </div>
          )}

          <DataTable
            data={filteredOffers}
            columns={offerColumns}
            actions={offerActions}
            searchPlaceholder="Buscar oferta o código ENCATIA-..."
            filterSlot={
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `Todas (${offers.length})` },
                    { id: 'pending', label: `Pendientes (${pendingOffersCount})` },
                    {
                      id: 'approved',
                      label: `Aprobadas (${offers.filter((o) => o.moderation_status === 'approved' && o.is_active).length})`,
                    },
                    {
                      id: 'paused',
                      label: `Pausadas (${offers.filter((o) => !o.is_active).length})`,
                    },
                    { id: 'expiring', label: `Por vencer (${expiringOffersCount})` },
                    {
                      id: 'expired',
                      label: `Vencidas (${offers.filter((o) => isExpiredTimestamp(o.expires_at)).length})`,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOfferFilter(item.id)}
                    className={`h-8 cursor-pointer rounded-lg border px-2.5 text-xs font-bold ${
                      offerFilter === item.id
                        ? 'border-transparent bg-primary text-primary-foreground'
                        : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            }
          />
        </div>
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

      {tab === 'messaging' && (
        <MessagingTemplatesPanel
          onToast={showToast}
          canManageTemplates={adminSession.role !== 'data_loader'}
        />
      )}

      {tab === 'push-monitor' && <PushMonitoringCenter onToast={showToast} />}

      {tab === 'zones' && <ZonesMasterPanel onSaved={showToast} />}

      {tab === 'tags' && (
        <div className="urban-card space-y-6 rounded-2xl p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-foreground">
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
              className="h-10 flex-1 rounded-xl border border-border-subtle bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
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
                  className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 shadow-sm transition-all hover:border-primary"
                >
                  <span className="font-mono text-xs font-extrabold text-primary">#{t}</span>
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

      {tab === 'seo-gbp' && (
        <SeoAndGbpPanel businesses={businesses} onNotify={showToast} />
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

      <Dialog
        open={Boolean(statsBiz)}
        onClose={() => setStatsBiz(null)}
        title={`Estadísticas · ${statsBiz?.name ?? ''}`}
        subtitle={
          statsBiz
            ? `${getSectorLabel(statsBiz.sector, statsBiz.custom_sector)} · Plan ${BUSINESS_PLANS[statsBiz.plan].label}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {statsBiz && (
          <div className="space-y-4">
            <BusinessStatsCards
              metrics={statsBizMetrics}
              isLoading={statsLoading}
              likesCount={statsBiz.likes_count ?? 0}
              compact
            />
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              <span>
                Estado:{' '}
                <strong className="text-foreground">
                  {statsBiz.is_verified ? 'Verificado en persona' : 'Directorio Comunitario'}
                </strong>
              </span>
              <span>
                WhatsApp: <strong className="font-mono text-foreground">{statsBiz.whatsapp_phone}</strong>
              </span>
            </div>
          </div>
        )}
      </Dialog>

      <AdminBusinessDetailModal
        business={detailBiz}
        onClose={() => setDetailBiz(null)}
        onSaved={(msg) => {
          setDetailBiz(null);
          showToast(msg);
        }}
      />
        </div>
      </div>
    </div>
  );
}
