// Fecha y hora: 2026-12-19 08:12:00-04:00 (America/Caracas)
import { useMemo, useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Columns2,
  DollarSign,
  Eye,
  GripVertical,
  ImagePlus,
  LayoutGrid,
  MapPin,
  Megaphone,
  MousePointerClick,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  ShieldCheck,
  Sparkles as SparklesIcon,
  Trash2,
} from 'lucide-react';
import { uploadOptimizedImage } from '@/data/media-upload';
import {
  useCreatePublicidadMutation,
  useDeletePublicidadMutation,
  usePublicidadAnalyticsSummary,
  usePublicidades,
  useSectionBanners,
  useUpdatePublicidadMutation,
  useUpsertSectionBannerMutation,
} from '@/data/queries';
import { createDefaultSectionBanners, SEED_AD_IMAGES } from '@/data/seed-ads';
import { BUSINESS_CATEGORIES } from '@/domain/constants';
import type {
  Business,
  PortalSectionBanner,
  PortalSectionKey,
  PublicidadAd,
  PublicidadBillingStatus,
  PublicidadColSpan,
  PublicidadPlacement,
  ZoneConfig,
} from '@/domain/types';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Sheet } from '@/components/ui/Sheet';
import { AdaptiveAdCard } from '@/features/directory/AdaptiveAdCard';
import { SectionHeaderBanner } from '@/features/directory/SectionHeaderBanner';

interface AdsManagerPanelProps {
  businesses: Business[];
  zones: ZoneConfig[];
  onNotify: (msg: string) => void;
}

interface AdFormState {
  id: string | null;
  business_id: string;
  business_name: string;
  business_slug: string;
  zone_id: string;
  title: string;
  subtitle: string;
  cta_label: string;
  badge_label: string;
  placement: PublicidadPlacement;
  col_span: PublicidadColSpan;
  show_in_hero_banner: boolean;
  show_in_extra_2col: boolean;
  show_in_verified: boolean;
  show_in_inline_feed: boolean;
  is_system_ad: boolean;
  mobile_banner_url: string;
  web_banner_url: string;
  display_duration_sec: number;
  duration_days: number;
  cost_usd: number;
  currency: string;
  billing_status: PublicidadBillingStatus;
  priority_weight: number;
  target_category: string;
  is_active: boolean;
  notes: string;
}

const EMPTY_FORM = (defaultZoneId: string): AdFormState => ({
  id: null,
  business_id: '',
  business_name: '',
  business_slug: '',
  zone_id: defaultZoneId,
  title: '',
  subtitle: '',
  cta_label: 'Ver oferta',
  badge_label: 'PATROCINADO',
  placement: 'both',
  col_span: 4,
  show_in_hero_banner: true,
  show_in_extra_2col: false,
  show_in_verified: false,
  show_in_inline_feed: true,
  is_system_ad: false,
  mobile_banner_url: SEED_AD_IMAGES.heroMobile,
  web_banner_url: SEED_AD_IMAGES.heroWeb,
  display_duration_sec: 6,
  duration_days: 30,
  cost_usd: 25,
  currency: 'USD',
  billing_status: 'paid',
  priority_weight: 50,
  target_category: '',
  is_active: true,
  notes: '',
});

const BILLING_LABELS: Record<PublicidadBillingStatus, string> = {
  paid: 'Pagada',
  pending: 'Por cobrar',
  courtesy: 'Cortesía',
  expired: 'Vencida',
};

const PLACEMENT_LABELS: Record<PublicidadPlacement, string> = {
  hero: 'Hero Carrusel',
  inline: 'Entre Otros Negocios',
  both: 'Hero + Inline',
};

export function AdsManagerPanel({ businesses, zones, onNotify }: AdsManagerPanelProps) {
  const { data: ads = [], isLoading } = usePublicidades();
  const { data: analyticsSummary } = usePublicidadAnalyticsSummary(30);
  const createAd = useCreatePublicidadMutation();
  const updateAd = useUpdatePublicidadMutation();
  const deleteAd = useDeletePublicidadMutation();
  const { data: sectionBannersData = [] } = useSectionBanners();
  const upsertSectionBanner = useUpsertSectionBannerMutation();

  const [sectionDrafts, setSectionDrafts] = useState<
    Partial<Record<PortalSectionKey, PortalSectionBanner>>
  >({});
  const [uploadingSectionKey, setUploadingSectionKey] = useState<PortalSectionKey | null>(null);

  const resolvedSectionBanners = useMemo(() => {
    const map = createDefaultSectionBanners();
    for (const item of sectionBannersData) {
      map[item.section_key] = item;
    }
    return map;
  }, [sectionBannersData]);

  const getSectionDraft = (key: PortalSectionKey): PortalSectionBanner =>
    sectionDrafts[key] ?? resolvedSectionBanners[key];

  const patchSectionDraft = (key: PortalSectionKey, patch: Partial<PortalSectionBanner>) => {
    setSectionDrafts((prev) => ({
      ...prev,
      [key]: { ...getSectionDraft(key), ...patch },
    }));
  };

  const handleSectionBgUpload = async (
    key: PortalSectionKey,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingSectionKey(key);
    try {
      const uploaded = await uploadOptimizedImage(file, {
        folder: 'portadas',
        entityId: `section-${key}`,
      });
      patchSectionDraft(key, { bg_image_url: uploaded.url });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo subir imagen del banner');
    } finally {
      setUploadingSectionKey(null);
      event.target.value = '';
    }
  };

  const defaultZoneId = zones[0]?.id ?? 'zone-catia';
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<AdFormState>(() => EMPTY_FORM(defaultZoneId));
  const [bizSearch, setBizSearch] = useState('');
  const [listSearch, setListSearch] = useState('');
  const [placementFilter, setPlacementFilter] = useState<PublicidadPlacement | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused' | 'pending_billing'>('all');
  const [uploadingSlot, setUploadingSlot] = useState<'mobile' | 'web' | null>(null);
  const [draggingAdId, setDraggingAdId] = useState<string | null>(null);
  const [dragOverAdId, setDragOverAdId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const zoneMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const z of zones) map.set(z.id, z.short_name || z.name);
    return map;
  }, [zones]);

  const matchingBusinesses = useMemo(() => {
    const q = bizSearch.trim().toLowerCase();
    const base = businesses.filter((b) => b.status === 'active');
    if (!q) return base.slice(0, 40);
    return base
      .filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.slug.toLowerCase().includes(q) ||
          b.sector.toLowerCase().includes(q),
      )
      .slice(0, 40);
  }, [businesses, bizSearch]);

  const stats = useMemo(() => {
    let activeCount = 0;
    let totalRevenueUsd = 0;
    let totalImpressions = 0;
    let totalClicks = 0;
    let totalViewSeconds = 0;
    for (const ad of ads) {
      if (ad.is_active) activeCount += 1;
      if (ad.billing_status === 'paid') totalRevenueUsd += Number(ad.cost_usd || 0);
      totalImpressions += ad.impressions_count;
      totalClicks += ad.clicks_count;
      totalViewSeconds += ad.total_view_seconds ?? 0;
    }
    const mergedViewSec = Math.max(
      totalViewSeconds,
      analyticsSummary?.total_view_seconds ?? 0,
    );
    const mergedImp = Math.max(totalImpressions, analyticsSummary?.total_impressions ?? 0);
    const ctr = mergedImp > 0 ? ((totalClicks / mergedImp) * 100).toFixed(1) : '0.0';
    return {
      activeCount,
      totalRevenueUsd,
      totalImpressions: mergedImp,
      totalClicks,
      totalViewSeconds: mergedViewSec,
      ctr,
    };
  }, [ads, analyticsSummary]);

  const filteredAds = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return ads
      .filter((ad) => {
      if (placementFilter !== 'all' && ad.placement !== placementFilter) return false;
      if (statusFilter === 'active' && !ad.is_active) return false;
      if (statusFilter === 'paused' && ad.is_active) return false;
      if (statusFilter === 'pending_billing' && ad.billing_status !== 'pending') return false;
      if (!q) return true;
      return (
        ad.title.toLowerCase().includes(q) ||
        ad.business_name.toLowerCase().includes(q) ||
        ad.subtitle.toLowerCase().includes(q) ||
        (ad.notes ?? '').toLowerCase().includes(q)
      );
    })
      .sort((a, b) => (a.priority_weight ?? 9999) - (b.priority_weight ?? 9999));
  }, [ads, placementFilter, statusFilter, listSearch]);

  const handleSelectBusiness = (bizId: string) => {
    const chosen = businesses.find((b) => b.id === bizId);
    if (!chosen) return;
    setForm((prev) => ({
      ...prev,
      business_id: chosen.id,
      business_name: chosen.name,
      business_slug: chosen.slug,
      zone_id: chosen.zone_id ?? prev.zone_id,
      target_category: chosen.category ?? prev.target_category,
    }));
  };

  const handleDropReorder = async (targetAdId: string) => {
    if (!draggingAdId || draggingAdId === targetAdId) {
      setDraggingAdId(null);
      setDragOverAdId(null);
      return;
    }
    const list = [...filteredAds];
    const fromIdx = list.findIndex((a) => a.id === draggingAdId);
    const toIdx = list.findIndex((a) => a.id === targetAdId);
    setDraggingAdId(null);
    setDragOverAdId(null);
    if (fromIdx < 0 || toIdx < 0) return;

    const [moved] = list.splice(fromIdx, 1);
    if (!moved) return;
    list.splice(toIdx, 0, moved);

    // Asignar prioridades en orden ascendente de 10 en 10 (10, 20, 30, ...)
    try {
      await Promise.all(
        list.map((item, idx) => {
          const nextWeight = (idx + 1) * 10;
          if (item.priority_weight === nextWeight) return Promise.resolve();
          return updateAd.mutateAsync({
            id: item.id,
            patch: { priority_weight: nextWeight },
          });
        }),
      );
      onNotify(`Orden actualizado (${moved.title} → posición #${toIdx + 1}, prioridad ${(toIdx + 1) * 10}).`);
    } catch {
      onNotify('No se pudo guardar el nuevo orden.');
    }
  };

  const handleBannerUpload = async (
    slot: 'mobile' | 'web',
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingSlot(slot);
    setFormError(null);
    try {
      const uploaded = await uploadOptimizedImage(file, {
        folder: 'portadas',
        entityId: form.business_slug || 'publicidad',
      });
      setForm((prev) => ({
        ...prev,
        [slot === 'mobile' ? 'mobile_banner_url' : 'web_banner_url']: uploaded.url,
      }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo subir la imagen.');
    } finally {
      setUploadingSlot(null);
      event.target.value = '';
    }
  };

  const openNewForm = () => {
    setForm(EMPTY_FORM(defaultZoneId));
    setBizSearch('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (ad: PublicidadAd) => {
    const daysLeft = Math.max(
      1,
      Math.round((Date.parse(ad.expires_at) - Date.parse(ad.starts_at)) / (24 * 3600 * 1000)) || 30,
    );
    setForm({
      id: ad.id,
      business_id: ad.business_id ?? '',
      business_name: ad.business_name,
      business_slug: ad.business_slug,
      zone_id: ad.zone_id,
      title: ad.title,
      subtitle: ad.subtitle,
      cta_label: ad.cta_label,
      badge_label: ad.badge_label,
      placement: ad.placement,
      col_span: ad.col_span ?? 4,
      show_in_hero_banner:
        ad.show_in_hero_banner ?? (ad.placement === 'hero' || ad.placement === 'both'),
      show_in_extra_2col:
        ad.show_in_extra_2col ??
        ((ad.col_span ?? 4) === 2 && (ad.placement === 'inline' || ad.placement === 'both')),
      show_in_verified: ad.show_in_verified ?? false,
      show_in_inline_feed: ad.placement === 'inline' || ad.placement === 'both',
      is_system_ad: ad.is_system_ad ?? false,
      mobile_banner_url: ad.mobile_banner_url,
      web_banner_url: ad.web_banner_url,
      display_duration_sec: ad.display_duration_sec,
      duration_days: daysLeft,
      cost_usd: ad.cost_usd,
      currency: ad.currency,
      billing_status: ad.billing_status,
      priority_weight: ad.priority_weight,
      target_category: ad.target_category ?? '',
      is_active: ad.is_active,
      notes: ad.notes ?? '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!form.business_name.trim() || !form.business_slug.trim()) {
      setFormError('Selecciona el comercio origen (o indica su nombre y slug).');
      return;
    }
    if (!form.title.trim()) {
      setFormError('Ingresa un título llamativo para la publicidad.');
      return;
    }
    setFormError(null);

    const hasHero = form.show_in_hero_banner;
    const hasInline =
      form.show_in_inline_feed || form.show_in_extra_2col || form.show_in_verified;
    const derivedPlacement: PublicidadPlacement =
      hasHero && hasInline ? 'both' : hasHero ? 'hero' : 'inline';

    if (!hasHero && !hasInline) {
      setFormError('Activa al menos una sección donde mostrar esta publicidad.');
      return;
    }

    try {
      if (form.id) {
        await updateAd.mutateAsync({
          id: form.id,
          patch: {
            business_id: form.business_id || null,
            business_name: form.business_name.trim(),
            business_slug: form.business_slug.trim(),
            zone_id: form.zone_id,
            title: form.title.trim(),
            subtitle: form.subtitle.trim(),
            cta_label: form.cta_label.trim() || 'Ver comercio',
            badge_label: form.badge_label.trim() || 'PATROCINADO',
            placement: derivedPlacement,
            col_span: form.col_span,
            show_in_hero_banner: form.show_in_hero_banner,
            show_in_extra_2col: form.show_in_extra_2col,
            show_in_verified: form.show_in_verified,
is_system_ad: form.is_system_ad,
            mobile_banner_url: form.mobile_banner_url.trim(),
            web_banner_url: form.web_banner_url.trim(),
            display_duration_sec: Number(form.display_duration_sec) || 6,
            cost_usd: Number(form.cost_usd) || 0,
            currency: form.currency,
            billing_status: form.billing_status,
            priority_weight: Number(form.priority_weight) || 10,
            target_category: form.target_category || null,
            is_active: form.is_active,
            notes: form.notes.trim() || null,
          },
        });
        onNotify(`Publicidad "${form.title}" actualizada.`);
      } else {
        await createAd.mutateAsync({
          business_id: form.business_id || null,
          business_name: form.business_name.trim(),
          business_slug: form.business_slug.trim(),
          zone_id: form.zone_id,
          title: form.title.trim(),
          subtitle: form.subtitle.trim(),
          cta_label: form.cta_label.trim() || 'Ver comercio',
          badge_label: form.badge_label.trim() || 'PATROCINADO',
          placement: derivedPlacement,
          col_span: form.col_span,
          show_in_hero_banner: form.show_in_hero_banner,
          show_in_extra_2col: form.show_in_extra_2col,
          show_in_verified: form.show_in_verified,
is_system_ad: form.is_system_ad,
          mobile_banner_url: form.mobile_banner_url.trim(),
          web_banner_url: form.web_banner_url.trim(),
          display_duration_sec: Number(form.display_duration_sec) || 6,
          duration_days: Number(form.duration_days) || 30,
          cost_usd: Number(form.cost_usd) || 0,
          currency: form.currency,
          billing_status: form.billing_status,
          priority_weight: Number(form.priority_weight) || 50,
          target_category: form.target_category || null,
          is_active: form.is_active,
          notes: form.notes.trim() || null,
        });
        onNotify(`Publicidad "${form.title}" creada.`);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error al guardar la publicidad.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Cabecera + KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        <div className="urban-card-sm bg-card p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
            <Megaphone className="h-3.5 w-3.5 text-primary" />
            Activas / Total
          </div>
          <p className="mt-1 font-mono text-xl font-extrabold text-foreground">
            {stats.activeCount} / {ads.length}
          </p>
        </div>
        <div className="urban-card-sm bg-card p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
            <DollarSign className="h-3.5 w-3.5 text-success" />
            Cobrado (USD)
          </div>
          <p className="mt-1 font-mono text-xl font-extrabold text-success">
            ${stats.totalRevenueUsd.toFixed(2)}
          </p>
        </div>
        <div className="urban-card-sm bg-card p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
            <Eye className="h-3.5 w-3.5 text-primary" />
            Veces Mostrada
          </div>
          <p className="mt-1 font-mono text-xl font-extrabold text-foreground">
            {stats.totalImpressions.toLocaleString('es-VE')}
          </p>
        </div>
        <div className="urban-card-sm bg-card p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
            <Clock className="h-3.5 w-3.5 text-primary" />
            Tiempo Mostrado
          </div>
          <p className="mt-1 font-mono text-xl font-extrabold text-foreground">
            {stats.totalViewSeconds >= 60
              ? `${Math.floor(stats.totalViewSeconds / 60)}m ${stats.totalViewSeconds % 60}s`
              : `${stats.totalViewSeconds}s`}
          </p>
        </div>
        <div className="urban-card-sm col-span-2 bg-card p-3 sm:col-span-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
            <MousePointerClick className="h-3.5 w-3.5 text-accent-flash" />
            Clics (CTR {stats.ctr}%)
          </div>
          <p className="mt-1 font-mono text-xl font-extrabold text-foreground">
            {stats.totalClicks.toLocaleString('es-VE')}
          </p>
        </div>
      </div>

      {/* Analíticas de Publicidades Vistas y Zonas donde se ven */}
      {analyticsSummary && (analyticsSummary.by_zone.length > 0 || analyticsSummary.by_ad.length > 0) && (
        <div className="urban-card-sm space-y-2.5 bg-card p-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-foreground uppercase">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              Analíticas de exposición por Zona (últimos 30 días)
            </h3>
            <span className="font-mono text-[11px] font-bold text-muted-foreground">
              {analyticsSummary.total_impressions} vistas · {analyticsSummary.total_view_seconds}s · {analyticsSummary.total_clicks} clics
            </span>
          </div>
          {analyticsSummary.by_zone.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {analyticsSummary.by_zone.map((zs) => {
                const zCtr =
                  zs.impressions_count > 0
                    ? ((zs.clicks_count / zs.impressions_count) * 100).toFixed(1)
                    : '0.0';
                return (
                  <div
                    key={zs.zone_id}
                    className="rounded-xl border border-border-subtle bg-background p-2.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-extrabold text-foreground">
                        {zs.zone_id === 'all' ? 'Portal General' : zoneMap.get(zs.zone_id) ?? zs.zone_id}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-primary">
                        {zCtr}% CTR
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] font-semibold text-muted-foreground">
                      {zs.impressions_count} vistas · {zs.view_seconds_total}s · {zs.clicks_count} clics
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Aún no hay eventos geolocalizados por zona registrados en esta sesión.
            </p>
          )}
        </div>
      )}

      {/* Barra de herramientas */}
      <div className="urban-card-sm flex flex-wrap items-center justify-between gap-2 bg-card p-3">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={listSearch}
              onChange={(e) => setListSearch(e.target.value)}
              placeholder="Buscar campaña, comercio o notas..."
              className="h-9 w-full rounded-xl border border-border-subtle bg-background pr-3 pl-8 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
            />
          </div>
          <select
            value={placementFilter}
            onChange={(e) => setPlacementFilter(e.target.value as PublicidadPlacement | 'all')}
            aria-label="Filtrar por ubicación de publicidad"
            className="h-9 rounded-xl border border-border-subtle bg-background px-2.5 text-xs font-bold text-foreground"
          >
            <option value="all">Todas las ubicaciones</option>
            <option value="both">Hero + Inline</option>
            <option value="hero">Solo Hero Carrusel</option>
            <option value="inline">Solo Entre Otros Negocios</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(
                e.target.value as 'all' | 'active' | 'paused' | 'pending_billing',
              )
            }
            aria-label="Filtrar por estado"
            className="h-9 rounded-xl border border-border-subtle bg-background px-2.5 text-xs font-bold text-foreground"
          >
            <option value="all">Todos los estados</option>
            <option value="active">Activas</option>
            <option value="paused">Pausadas</option>
            <option value="pending_billing">Por cobrar</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="primary" size="sm" onClick={openNewForm}>
            <Plus className="h-3.5 w-3.5" />
            Nueva publicidad
          </Button>
        </div>
      </div>

      {/* Formulario Crear / Editar Publicidad en Sheet lateral rediseñado */}
      <Sheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={form.id ? 'Editar campaña publicitaria' : 'Crear nueva publicidad'}
        subtitle="Configura comercio, destinos en el portal, formato adaptativo, prioridad y creativos."
        maxWidthClass="max-w-3xl"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
                  className="h-4 w-4 accent-primary"
                />
                Publicidad activa en el sitio
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
                <input
                  type="checkbox"
                  checked={form.is_system_ad}
                  onChange={(e) => setForm((p) => ({ ...p, is_system_ad: e.target.checked }))}
                  className="h-4 w-4 accent-primary"
                />
                Publicidad del sistema
              </label>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setFormOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={createAd.isPending || updateAd.isPending}
                onClick={() => void handleSave()}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {form.id ? 'Guardar cambios' : 'Publicar anuncio'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          {formError && (
            <div className="rounded-xl border border-accent-flash bg-red-tint px-3 py-2 text-xs font-bold text-accent-flash">
              {formError}
            </div>
          )}

          {/* 1. Comercio y Contenido */}
          <section className="space-y-2.5 rounded-2xl border border-border-subtle bg-background p-3.5">
            <h3 className="text-xs font-extrabold tracking-wide text-foreground uppercase">
              1. Comercio y contenido
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold text-foreground">
                  Comercio origen
                </label>
                <input
                  type="text"
                  value={bizSearch}
                  onChange={(e) => setBizSearch(e.target.value)}
                  placeholder="Filtrar comercio por nombre o sector..."
                  className="h-9 w-full rounded-xl border border-border-subtle bg-card px-3 text-xs"
                />
                <select
                  value={form.business_id}
                  onChange={(e) => handleSelectBusiness(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border-subtle bg-card px-3 text-xs font-semibold text-foreground"
                >
                  <option value="">-- Selecciona un comercio ({matchingBusinesses.length}) --</option>
                  {matchingBusinesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.sector})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={form.business_name}
                    onChange={(e) => setForm((p) => ({ ...p, business_name: e.target.value }))}
                    placeholder="Nombre visible"
                    className="h-9 rounded-xl border border-border-subtle bg-card px-2.5 text-xs font-semibold"
                  />
                  <select
                    aria-label="Zona de publicación"
                    value={form.zone_id}
                    onChange={(e) => setForm((p) => ({ ...p, zone_id: e.target.value }))}
                    className="h-9 w-full rounded-xl border border-border-subtle bg-card px-2.5 text-xs font-semibold text-foreground"
                  >
                    <option value="all">Todas las zonas</option>
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.short_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold text-foreground">
                  Título y gancho del anuncio
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Ej. Pollo Asado Familiar + Hallaquitas"
                  className="h-9 w-full rounded-xl border border-border-subtle bg-card px-3 text-xs font-semibold"
                />
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                  placeholder="Subtítulo o descripción corta..."
                  className="h-9 w-full rounded-xl border border-border-subtle bg-card px-3 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={form.cta_label}
                    onChange={(e) => setForm((p) => ({ ...p, cta_label: e.target.value }))}
                    placeholder="Botón CTA (Ver oferta)"
                    className="h-8 rounded-lg border border-border-subtle bg-card px-2.5 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={form.badge_label}
                    onChange={(e) => setForm((p) => ({ ...p, badge_label: e.target.value }))}
                    placeholder="Etiqueta (VIP TOP)"
                    className="h-8 rounded-lg border border-border-subtle bg-card px-2.5 text-xs font-bold"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 2. Destinos de exhibición */}
          <section className="space-y-2.5 rounded-2xl border border-border-subtle bg-background p-3.5">
            <h3 className="text-xs font-extrabold tracking-wide text-foreground uppercase">
              2. ¿Dónde se muestra?
            </h3>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                  form.show_in_hero_banner
                    ? 'border-primary bg-orange-tint/45'
                    : 'border-border-subtle bg-card hover:border-border'
                }`}
              >
                <input
                  type="checkbox"
                  checked={form.show_in_hero_banner}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, show_in_hero_banner: e.target.checked }))
                  }
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                  <SparklesIcon className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Banner Hero
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                  form.show_in_extra_2col
                    ? 'border-primary bg-orange-tint/45'
                    : 'border-border-subtle bg-card hover:border-border'
                }`}
              >
                <input
                  type="checkbox"
                  checked={form.show_in_extra_2col}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, show_in_extra_2col: e.target.checked }))
                  }
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                  <Columns2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Extra 2 Columnas
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                  form.show_in_verified
                    ? 'border-primary bg-orange-tint/45'
                    : 'border-border-subtle bg-card hover:border-border'
                }`}
              >
                <input
                  type="checkbox"
                  checked={form.show_in_verified}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, show_in_verified: e.target.checked }))
                  }
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Verificados
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                  form.show_in_inline_feed
                    ? 'border-primary bg-orange-tint/45'
                    : 'border-border-subtle bg-card hover:border-border'
                }`}
              >
                <input
                  type="checkbox"
                  checked={form.show_in_inline_feed}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, show_in_inline_feed: e.target.checked }))
                  }
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Inline y Ofertas
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                  form.is_system_ad
                    ? 'border-primary bg-orange-tint/45'
                    : 'border-border-subtle bg-card hover:border-border'
                }`}
              >
                <input
                  type="checkbox"
                  checked={form.is_system_ad}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, is_system_ad: e.target.checked }))
                  }
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                  <Megaphone className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Sistema
                </span>
              </label>
            </div>
          </section>

          {/* 3. Orden, Tiempo y Pauta (6 columnas compactas) */}
          <section className="space-y-2.5 rounded-2xl border border-border-subtle bg-background p-3.5">
            <h3 className="text-xs font-extrabold tracking-wide text-foreground uppercase">
              3. Orden, tiempo y pauta
            </h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <div>
                <label className="block truncate text-[10.5px] font-extrabold text-foreground">
                  Prioridad
                </label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={form.priority_weight}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, priority_weight: Number(e.target.value) }))
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-border-subtle bg-card px-2 font-mono text-xs font-bold"
                />
              </div>
              <div>
                <label className="block truncate text-[10.5px] font-extrabold text-foreground">
                  Tiempo (seg)
                </label>
                <input
                  type="number"
                  min={2}
                  max={60}
                  value={form.display_duration_sec}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, display_duration_sec: Number(e.target.value) }))
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-border-subtle bg-card px-2 font-mono text-xs font-bold"
                />
              </div>
              <div>
                <label className="block truncate text-[10.5px] font-extrabold text-foreground">
                  Días pauta
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={form.duration_days}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, duration_days: Number(e.target.value) }))
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-border-subtle bg-card px-2 font-mono text-xs font-bold"
                />
              </div>
              <div>
                <label className="block truncate text-[10.5px] font-extrabold text-foreground">
                  Costo ($)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={form.cost_usd}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, cost_usd: Number(e.target.value) }))
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-border-subtle bg-card px-2 font-mono text-xs font-bold"
                />
              </div>
              <div>
                <label className="block truncate text-[10.5px] font-extrabold text-foreground">
                  Cobro
                </label>
                <select
                  value={form.billing_status}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      billing_status: e.target.value as PublicidadBillingStatus,
                    }))
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-border-subtle bg-card px-2 text-xs font-bold"
                >
                  <option value="paid">Pagada</option>
                  <option value="pending">Por cobrar</option>
                  <option value="courtesy">Cortesía</option>
                  <option value="expired">Vencida</option>
                </select>
              </div>
              <div>
                <label className="block truncate text-[10.5px] font-extrabold text-foreground">
                  Rubro
                </label>
                <select
                  value={form.target_category}
                  onChange={(e) => setForm((p) => ({ ...p, target_category: e.target.value }))}
                  className="mt-1 h-8 w-full rounded-lg border border-border-subtle bg-card px-2 text-xs"
                >
                  <option value="">Cualquiera</option>
                  {BUSINESS_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.shortLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* 4. Creativos (Móvil / Web) y Vista Previa Adaptativa */}
          <section className="space-y-3 rounded-2xl border border-border-subtle bg-background p-4">
            <h3 className="text-xs font-extrabold tracking-wide text-foreground uppercase">
              4. Banners (Móvil y Web) + Vista previa adaptativa
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-extrabold text-foreground">
                    Banner para Móvil
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border-subtle bg-muted px-2 py-1 text-[10.5px] font-bold hover:border-primary">
                    <ImagePlus className="h-3 w-3 text-primary" />
                    {uploadingSlot === 'mobile' ? 'Subiendo...' : 'Subir imagen'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handleBannerUpload('mobile', e)}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={form.mobile_banner_url}
                  onChange={(e) => setForm((p) => ({ ...p, mobile_banner_url: e.target.value }))}
                  placeholder="/ads/hero-mobile-seed.jpg"
                  className="h-8 w-full rounded-lg border border-border-subtle bg-card px-2 font-mono text-[11px]"
                />
                {form.mobile_banner_url && (
                  <img
                    src={form.mobile_banner_url}
                    alt="Vista previa móvil"
                    className="h-24 w-full rounded-xl border border-border-subtle object-cover"
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-extrabold text-foreground">
                    Banner para Web
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border-subtle bg-muted px-2 py-1 text-[10.5px] font-bold hover:border-primary">
                    <ImagePlus className="h-3 w-3 text-primary" />
                    {uploadingSlot === 'web' ? 'Subiendo...' : 'Subir imagen'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handleBannerUpload('web', e)}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={form.web_banner_url}
                  onChange={(e) => setForm((p) => ({ ...p, web_banner_url: e.target.value }))}
                  placeholder="/ads/hero-web-seed.jpg"
                  className="h-8 w-full rounded-lg border border-border-subtle bg-card px-2 font-mono text-[11px]"
                />
                {form.web_banner_url && (
                  <img
                    src={form.web_banner_url}
                    alt="Vista previa web"
                    className="h-24 w-full rounded-xl border border-border-subtle object-cover"
                  />
                )}
              </div>
            </div>

            {form.title.trim() && (
              <div className="space-y-1.5 border-t border-border-subtle pt-3">
                <span className="text-[10.5px] font-extrabold tracking-wide text-muted-foreground uppercase">
                  Vista previa adaptativa ({form.show_in_extra_2col ? 'Extra 2 columnas' : form.show_in_verified ? 'Verificados' : 'Hero Banner'})
                </span>
                <div className="pointer-events-none">
                  <AdaptiveAdCard
                    ad={{
                      id: form.id ?? 'preview',
                      business_id: form.business_id || null,
                      business_name: form.business_name || 'Comercio',
                      business_slug: form.business_slug || 'comercio',
                      zone_id: form.zone_id,
                      title: form.title,
                      subtitle: form.subtitle,
                      cta_label: form.cta_label || 'Ver más',
                      badge_label: form.badge_label || 'PATROCINADO',
                      placement: form.show_in_hero_banner ? 'both' : 'inline',
                      col_span: form.col_span,
                      show_in_hero_banner: form.show_in_hero_banner,
                      show_in_extra_2col: form.show_in_extra_2col,
                      show_in_verified: form.show_in_verified,
is_system_ad: form.is_system_ad,
                      mobile_banner_url: form.mobile_banner_url,
                      web_banner_url: form.web_banner_url,
                      display_duration_sec: form.display_duration_sec,
                      starts_at: new Date().toISOString(),
                      expires_at: new Date().toISOString(),
                      cost_usd: form.cost_usd,
                      currency: form.currency,
                      billing_status: form.billing_status,
                      priority_weight: form.priority_weight,
                      target_category: form.target_category || null,
                      impressions_count: 0,
                      clicks_count: 0,
                      is_active: form.is_active,
                      notes: form.notes || null,
                      created_at: new Date().toISOString(),
                      updated_at: new Date().toISOString(),
                    }}
                    variant={
                      form.show_in_extra_2col
                        ? 'extra_2col'
                        : form.show_in_verified
                          ? 'verified_card'
                          : 'hero_banner'
                    }
                    businesses={businesses}
                  />
                </div>
              </div>
            )}
          </section>
        </div>
      </Sheet>

      {/* Listado de campañas */}
      {isLoading ? (
        <div className="urban-card p-6 text-center text-xs text-muted-foreground">
          Cargando campañas publicitarias...
        </div>
      ) : filteredAds.length === 0 ? (
        <div className="urban-card p-6 text-center text-xs text-muted-foreground">
          No hay publicidades con estos filtros.
        </div>
      ) : (
        <div className="grid gap-2.5">
          {filteredAds.map((ad, idx) => {
            const ctr =
              ad.impressions_count > 0
                ? ((ad.clicks_count / ad.impressions_count) * 100).toFixed(1)
                : '0.0';
            const isDragOver = dragOverAdId === ad.id && draggingAdId !== ad.id;
            return (
              <div key={ad.id} className="relative">
                {isDragOver && (
                  <div className="mb-1.5 h-1 w-full rounded-full bg-primary shadow-[0_0_8px_rgba(201,52,14,0.45)]" />
                )}
                <div
                  draggable
                  onDragStart={() => setDraggingAdId(ad.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverAdId !== ad.id) setDragOverAdId(ad.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverAdId === ad.id) setDragOverAdId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    void handleDropReorder(ad.id);
                  }}
                  onDragEnd={() => {
                    setDraggingAdId(null);
                    setDragOverAdId(null);
                  }}
                  className={`urban-card-sm flex flex-col gap-3 bg-card p-3 transition-all sm:flex-row sm:items-center sm:justify-between ${
                    draggingAdId === ad.id ? 'opacity-50' : ''
                  }`}
                >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="flex shrink-0 cursor-grab flex-col items-center gap-1 pt-1 text-muted-foreground active:cursor-grabbing">
                    <GripVertical className="h-4 w-4" />
                    <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-foreground">
                      #{idx + 1}
                    </span>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <img
                      src={ad.mobile_banner_url}
                      alt={`${ad.title} móvil`}
                      title="Banner móvil"
                      className="h-14 w-14 rounded-lg border border-border-subtle object-cover"
                    />
                    <img
                      src={ad.web_banner_url}
                      alt={`${ad.title} web`}
                      title="Banner web"
                      className="hidden h-14 w-24 rounded-lg border border-border-subtle object-cover sm:block"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-extrabold text-foreground">{ad.title}</span>
                      <Badge variant={ad.is_active ? 'verified' : 'muted'}>
                        {ad.is_active ? 'Activa' : 'Pausada'}
                      </Badge>
                      <Badge variant="warning">
                        {PLACEMENT_LABELS[ad.placement]} · {ad.col_span ?? 4} col
                      </Badge>
                      {ad.show_in_hero_banner && <Badge variant="muted">Hero</Badge>}
                      {ad.show_in_extra_2col && <Badge variant="muted">Extra 2 col</Badge>}
                      {ad.show_in_verified && <Badge variant="verified">Verificados</Badge>}
                      {ad.is_system_ad && <Badge variant="warning">Sistema</Badge>}
                      <Badge variant={ad.billing_status === 'paid' ? 'open' : 'muted'}>
                        ${Number(ad.cost_usd).toFixed(2)} · {BILLING_LABELS[ad.billing_status]}
                      </Badge>
                    </div>
                    <p className="text-xs font-bold text-primary">
                      {ad.business_name}{' '}
                      <span className="font-normal text-muted-foreground">
                        · {zoneMap.get(ad.zone_id) ?? ad.zone_id} · Prioridad {ad.priority_weight}
                      </span>
                    </p>
                    <p className="line-clamp-1 text-[11px] text-muted-foreground">{ad.subtitle}</p>
                    <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-semibold text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-primary" />
                        {ad.display_duration_sec}s/slide
                      </span>
                      <span>
                        Vence: {new Date(ad.expires_at).toLocaleDateString('es-VE')}
                      </span>
                      <span className="font-mono text-foreground">
                        {ad.impressions_count} vistas · {ad.total_view_seconds ?? 0}s tiempo · {ad.clicks_count} clics ({ctr}% CTR)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      updateAd.mutate(
                        { id: ad.id, patch: { is_active: !ad.is_active } },
                        {
                          onSuccess: () =>
                            onNotify(
                              `${ad.title} ${ad.is_active ? 'pausada' : 'activada'}.`,
                            ),
                        },
                      )
                    }
                    title={ad.is_active ? 'Pausar publicidad' : 'Activar publicidad'}
                  >
                    {ad.is_active ? (
                      <PauseCircle className="h-3.5 w-3.5 text-warning" />
                    ) : (
                      <PlayCircle className="h-3.5 w-3.5 text-success" />
                    )}
                    {ad.is_active ? 'Pausar' : 'Activar'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditForm(ad)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      deleteAd.mutate(ad.id, {
                        onSuccess: () => onNotify(`Publicidad "${ad.title}" eliminada.`),
                      })
                    }
                    title="Eliminar publicidad"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-accent-flash" />
                  </Button>
                </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Configurador de Banners Header por Sección (Ofertas, Comercios, Otros Comercios) */}
      <div className="urban-card space-y-4 bg-card p-4">
        <div>
          <h3 className="enc-display text-lg font-extrabold text-foreground">
            Banners de Encabezado por Sección (Portal Activo)
          </h3>
          <p className="text-xs text-muted-foreground">
            Personaliza el fondo, imagen, etiqueta, título y subtítulo de los encabezados de Ofertas Calientes, Comercios y Otros Comercios.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {(['ofertas', 'comercios', 'otros_comercios'] as PortalSectionKey[]).map((key) => {
            const draft = getSectionDraft(key);
            const labelMap: Record<PortalSectionKey, string> = {
              ofertas: 'Ofertas Calientes',
              comercios: 'Comercios Recomendados',
              otros_comercios: 'Otros Comercios',
            };
            return (
              <div
                key={key}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-border-subtle bg-background p-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-primary">
                      {labelMap[key]}
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-foreground">
                      <input
                        type="checkbox"
                        checked={draft.is_active}
                        onChange={(e) => patchSectionDraft(key, { is_active: e.target.checked })}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      Banner activo
                    </label>
                  </div>

                  <SectionHeaderBanner banner={draft} />

                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => patchSectionDraft(key, { title: e.target.value })}
                    placeholder="Título de la sección"
                    className="h-8 w-full rounded-lg border border-border-subtle bg-card px-2.5 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={draft.subtitle}
                    onChange={(e) => patchSectionDraft(key, { subtitle: e.target.value })}
                    placeholder="Subtítulo descriptivo"
                    className="h-8 w-full rounded-lg border border-border-subtle bg-card px-2.5 text-xs"
                  />

                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      value={draft.badge_text}
                      onChange={(e) => patchSectionDraft(key, { badge_text: e.target.value })}
                      placeholder="Badge"
                      className="h-8 rounded-lg border border-border-subtle bg-card px-2 text-[11px] font-bold"
                    />
                    <label className="flex h-8 items-center gap-1 rounded-lg border border-border-subtle bg-card px-2 text-[10.5px] font-semibold">
                      Fondo
                      <input
                        type="color"
                        value={draft.bg_color}
                        onChange={(e) => patchSectionDraft(key, { bg_color: e.target.value })}
                        className="ml-auto h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                      />
                    </label>
                    <label className="flex h-8 items-center gap-1 rounded-lg border border-border-subtle bg-card px-2 text-[10.5px] font-semibold">
                      Texto
                      <input
                        type="color"
                        value={draft.text_color}
                        onChange={(e) => patchSectionDraft(key, { text_color: e.target.value })}
                        className="ml-auto h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={draft.bg_image_url}
                      onChange={(e) => patchSectionDraft(key, { bg_image_url: e.target.value })}
                      placeholder="URL imagen de fondo"
                      className="h-8 min-w-0 flex-1 rounded-lg border border-border-subtle bg-card px-2 font-mono text-[10.5px]"
                    />
                    <label className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-border-subtle bg-muted px-2 text-[10.5px] font-bold hover:border-primary">
                      <ImagePlus className="h-3 w-3 text-primary" />
                      {uploadingSectionKey === key ? '...' : 'Subir'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void handleSectionBgUpload(key, e)}
                      />
                    </label>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={upsertSectionBanner.isPending}
                  onClick={() =>
                    upsertSectionBanner.mutate(draft, {
                      onSuccess: () => onNotify(`Banner de "${labelMap[key]}" guardado.`),
                      onError: (err) =>
                        onNotify(err instanceof Error ? err.message : 'Error al guardar banner'),
                    })
                  }
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Guardar banner
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
