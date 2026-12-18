import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ColumnDef } from '@tanstack/react-table';
import {
  AlertTriangle,
  ArrowRightCircle,
  Bot,
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  History,
  MapPin,
  Phone,
  QrCode,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  BUSINESS_PLANS,
  getCategoryShortLabel,
  getMergedBusinessCategories,
  getSectorLabel,
} from '@/domain/constants';
import {
  computeBoundsRadiusMeters,
  computeEffectiveSearchRadius,
  formatHumanAddress,
  haversineMeters,
  isCoordinateWithinRadius,
  resolveSmartBusinessCategory,
  stripSystemGeoCodes,
} from '@/domain/geo-scanner';
import {
  downloadBusinessesCsv,
  exportBusinessesPdf,
  mapRawBusinessToExportRow,
} from '@/domain/business-export';
import { buildMerchantLinks } from '@/domain/message-templates';
import { formatFollowersWithPlus } from '@/domain/reputation';
import {
  migrateProspectPhoneSchema,
  type MigrateProspectPhoneFormValues,
} from '@/domain/schemas';
import { formatCaracasShortDate } from '@/domain/time-caracas';
import type {
  LeadTier,
  OutboundMessageQueueItem,
  RawBusiness,
  RawBusinessStatus,
  ScanEngine,
  ScanJobRecord,
  ScanScope,
} from '@/domain/types';
import {
  useBusinessCategories,
  useBusinesses,
  useClearRawProspectsMutation,
  useGeoAnchors,
  useGeoBlocks,
  useGeoSectors,
  useGeoStates,
  useMigrateRawBusinessMutation,
  useRawBusinesses,
  useRunGridScanMutation,
  useScanJobs,
  useUpdateRawBusinessStatusMutation,
  useZones,
} from '@/data/queries';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTable, type RowActionItem } from '@/components/ui/DataTable';
import { Dialog } from '@/components/ui/Dialog';
import { GeoTreeSelector } from './GeoTreeSelector';
import { ProspectDetailActivationModal } from './ProspectDetailActivationModal';
import { ProspectEditDialog } from './ProspectEditDialog';
import { ScanByRubroModal } from './ScanByRubroModal';

interface GeoScannerPanelProps {
  onOpenQr: (businessId: string) => void;
  onToast: (msg: string) => void;
}

const PROSPECT_STATUS_LABELS: Record<RawBusinessStatus, string> = {
  RAW: 'Por revisar',
  ENRICHED: 'Listo',
  MIGRATED: 'Publicado',
  DISCARDED: 'Descartado',
};

export function GeoScannerPanel({ onOpenQr, onToast }: GeoScannerPanelProps) {
  const queryClient = useQueryClient();
  const { data: states = [] } = useGeoStates();
  const { data: zones = [] } = useZones();
  const { data: allSectors = [] } = useGeoSectors();

  const [selectedStateId, setSelectedStateId] = useState<string>('state-distrito-capital');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('zone-catia');
  const [selectedSectorId, setSelectedSectorId] = useState<string>('sec-catia-perez-bonalde');
  const [selectedBlockId, setSelectedBlockId] = useState<string>('all');

  const [engine, setEngine] = useState<ScanEngine>('gosom_maps');
  const [areaScope, setAreaScope] = useState<'sector' | 'zone'>('sector');
  const [tierFilter, setTierFilter] = useState<LeadTier | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<RawBusinessStatus | 'all'>('all');
  const [keywordFilter, setKeywordFilter] = useState<string>('all');
  const [onlyUnclaimedGbp, setOnlyUnclaimedGbp] = useState<boolean>(false);
  const [columnsMenuOpen, setColumnsMenuOpen] = useState<boolean>(false);
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    name: true,
    lead_tier: true,
    whatsapp_e164: true,
    status: true,
  });

  const [detailTarget, setDetailTarget] = useState<RawBusiness | null>(null);
  const [rubroScanOpen, setRubroScanOpen] = useState(false);
  const [migrateModalTarget, setMigrateModalTarget] = useState<RawBusiness | null>(null);
  const [enrichNotice, setEnrichNotice] = useState<string | null>(null);
  const [duplicateJobPrompt, setDuplicateJobPrompt] = useState<ScanJobRecord | null>(null);
  const [pollingJobId, setPollingJobId] = useState<string | null>(null);
  const [lastMigratedBiz, setLastMigratedBiz] = useState<{
    id: string;
    name: string;
    slug: string;
    whatsappPhone: string;
    sectorLabel: string;
    landmark: string;
    pin: string;
    queuedItem?: OutboundMessageQueueItem;
  } | null>(null);
  const [bulkPublishConfirmOpen, setBulkPublishConfirmOpen] = useState(false);
  const [exportingProspectsPdf, setExportingProspectsPdf] = useState(false);
  const [bulkPublishProgress, setBulkPublishProgress] = useState<{
    running: boolean;
    done: number;
    total: number;
  } | null>(null);

  const adminQueueMode = useAppStore((s) => s.adminQueueMode);
  const setAdminQueueMode = useAppStore((s) => s.setAdminQueueMode);
  const outboundDeliveryChannel = useAppStore((s) => s.outboundDeliveryChannel);
  const setOutboundDeliveryChannel = useAppStore((s) => s.setOutboundDeliveryChannel);
  const {
    dispatchMessage,
    enqueueMessage,
    dispatchOrEnqueueAdminMessage,
    sendQueuedMessageNow,
  } = useProgrammedMessenger();

  const { data: blocks = [] } = useGeoBlocks(undefined, selectedZoneId);
  const { data: anchors = [] } = useGeoAnchors(selectedZoneId);
  const { data: businesses = [] } = useBusinesses(true, selectedZoneId);
  const { data: scanJobs = [] } = useScanJobs(selectedZoneId, selectedSectorId);

  const activeSector = useMemo(
    () => allSectors.find((s) => s.id === selectedSectorId),
    [allSectors, selectedSectorId],
  );

  // Mantener coherencia en cascada Estado -> Zona -> Sector -> Cuadra
  useEffect(() => {
    const stateZones = zones.filter(
      (z) => (z.state_id ?? 'state-distrito-capital') === selectedStateId,
    );
    if (stateZones.length > 0 && !stateZones.some((z) => z.id === selectedZoneId)) {
      setSelectedZoneId(stateZones[0]!.id);
    }
  }, [selectedStateId, zones, selectedZoneId]);

  useEffect(() => {
    const zoneSectors = allSectors.filter((s) => s.zone_id === selectedZoneId);
    if (zoneSectors.length > 0 && !zoneSectors.some((s) => s.id === selectedSectorId)) {
      setSelectedSectorId(zoneSectors[0]!.id);
      setSelectedBlockId('all');
    }
  }, [selectedZoneId, allSectors, selectedSectorId]);

  const { data: sectorProspects = [] } = useRawBusinesses({
    stateId: selectedStateId,
    zoneId: selectedZoneId,
    sectorId: selectedSectorId,
    leadTier: tierFilter,
    status: statusFilter,
    keyword: keywordFilter,
    onlyUnclaimedGbp,
  });

  const { data: zoneProspects = [] } = useRawBusinesses({
    stateId: selectedStateId,
    zoneId: selectedZoneId,
    leadTier: tierFilter,
    status: statusFilter,
    keyword: keywordFilter,
    onlyUnclaimedGbp,
  });

  const { data: dynamicCategories } = useBusinessCategories();
  const mergedCategories = getMergedBusinessCategories(dynamicCategories);

  const runScan = useRunGridScanMutation();
  const migrateProspect = useMigrateRawBusinessMutation();
  const updateRawStatus = useUpdateRawBusinessStatusMutation();
  const clearProspects = useClearRawProspectsMutation();
  const [editTarget, setEditTarget] = useState<RawBusiness | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MigrateProspectPhoneFormValues>({
    resolver: zodResolver(migrateProspectPhoneSchema),
    defaultValues: {
      whatsapp_phone: '',
      landmark_reference: '',
      category: 'comercio-general',
      plan: 'free',
      is_verified: false,
    },
  });

  const openMigrateModal = (raw: RawBusiness) => {
    reset({
      whatsapp_phone: raw.phone_raw || raw.whatsapp_e164 || '',
      landmark_reference: raw.landmark_reference || raw.address_raw,
      category: resolveSmartBusinessCategory(raw.category, raw.suggested_category),
      plan: 'free',
      is_verified: false,
    });
    setMigrateModalTarget(raw);
  };

  const notifyApprovedBusiness = async (
    raw: RawBusiness,
    business: {
      id: string;
      name: string;
      slug: string;
      whatsapp_phone: string;
      landmark_reference: string;
      merchant_pin?: string;
      sector: string;
      custom_sector?: string;
    },
  ) => {
    const activeZone = zones.find((z) => z.id === selectedZoneId);
    const sectorLabel =
      activeSector?.name || getSectorLabel(business.sector, business.custom_sector);
    const hubHost =
      typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
    const merchantLinks = buildMerchantLinks({
      slug: business.slug,
      zone: activeZone,
      includeAcceptTerms: true,
    });

    const outcome = await dispatchOrEnqueueAdminMessage({
      templateKey: 'scanner_prospect_approved',
      recipientPhone: business.whatsapp_phone,
      recipientName: business.name,
      sectorLabel,
      businessId: business.id,
      rawBusinessId: raw.id,
      sourceContext: 'admin_scanner_approve_migrate',
      forceMode: 'queue',
      variables: {
        nombre_comercio: business.name,
        nombre_sector: sectorLabel,
        nombre_zona: activeZone?.name ?? 'enCatia',
        dominio_zona: merchantLinks.dominio_zona,
        dominio_hub: hubHost,
        punto_referencia: business.landmark_reference || raw.landmark_reference,
        url_vitrina: merchantLinks.url_vitrina,
        url_mi_negocio: merchantLinks.url_mi_negocio,
        telefono_comercio: business.whatsapp_phone,
        pin_acceso: business.merchant_pin ?? '1234',
      },
    });

    setLastMigratedBiz({
      id: business.id,
      name: business.name,
      slug: business.slug,
      whatsappPhone: business.whatsapp_phone,
      sectorLabel,
      landmark: business.landmark_reference || raw.landmark_reference,
      pin: business.merchant_pin ?? '1234',
      queuedItem: outcome.queued ? outcome.queueItem : undefined,
    });

    onToast(
      outcome.queued
        ? `"${business.name}" publicado (PIN ${business.merchant_pin ?? '—'}) y bienvenida puesta en Cola Móvil.`
        : `"${business.name}" publicado en /${business.slug} (PIN ${business.merchant_pin ?? '—'}) y WhatsApp abierto.`,
    );
  };

  const handleQuickMigrate = async (raw: RawBusiness) => {
    if (!raw.whatsapp_e164 || raw.whatsapp_e164.length < 12) {
      openMigrateModal(raw);
      return;
    }
    try {
      const { business } = await migrateProspect.mutateAsync({ rawId: raw.id });
      await notifyApprovedBusiness(raw, business);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error al publicar comercio.');
    }
  };

  const onSubmitMigrateModal = async (values: MigrateProspectPhoneFormValues) => {
    if (!migrateModalTarget) return;
    const rawTarget = migrateModalTarget;
    try {
      const { business } = await migrateProspect.mutateAsync({
        rawId: rawTarget.id,
        overrides: {
          whatsapp_phone: values.whatsapp_phone,
          landmark_reference: values.landmark_reference,
          category: values.category,
          plan: values.plan,
          is_verified: values.is_verified,
        },
      });
      setMigrateModalTarget(null);
      await notifyApprovedBusiness(rawTarget, business);
    } catch (err) {
      setError('whatsapp_phone', {
        message: err instanceof Error ? err.message : 'No se pudo completar el registro.',
      });
    }
  };

  const activeZone = useMemo(
    () => zones.find((z) => z.id === selectedZoneId),
    [zones, selectedZoneId],
  );

  const activeBlock = useMemo(
    () => (selectedBlockId !== 'all' ? blocks.find((b) => b.id === selectedBlockId) : undefined),
    [blocks, selectedBlockId],
  );

  const targetCoords = useMemo(() => {
    const scope: ScanScope = activeBlock ? 'block' : areaScope;
    if (scope === 'block' && activeBlock) {
      const radius_m = activeBlock.radius_m || 100;
      return {
        scope,
        lat: activeBlock.center_lat,
        lng: activeBlock.center_lng,
        radius_m,
        effective_m: computeEffectiveSearchRadius(radius_m),
      };
    }
    if (scope === 'zone' && activeZone) {
      const radius_m = computeBoundsRadiusMeters(
        activeZone.bounds,
        activeZone.center_lat,
        activeZone.center_lng,
        1200,
      );
      return {
        scope,
        lat: activeZone.center_lat,
        lng: activeZone.center_lng,
        radius_m,
        effective_m: computeEffectiveSearchRadius(radius_m),
      };
    }
    const radius_m = activeSector
      ? computeBoundsRadiusMeters(
          activeSector.bounds,
          activeSector.center_lat,
          activeSector.center_lng,
          400,
        )
      : 400;
    return {
      scope: 'sector' as ScanScope,
      lat: activeSector?.center_lat ?? null,
      lng: activeSector?.center_lng ?? null,
      radius_m,
      effective_m: computeEffectiveSearchRadius(radius_m),
    };
  }, [activeBlock, activeSector, activeZone, areaScope]);

  const prospects = useMemo(() => {
    if (activeBlock) {
      const maxRadius = computeEffectiveSearchRadius(activeBlock.radius_m || 100);
      return zoneProspects.filter((r) => {
        const check = isCoordinateWithinRadius(
          activeBlock.center_lat,
          activeBlock.center_lng,
          r.latitude,
          r.longitude,
          maxRadius,
        );
        return check.valid;
      });
    }
    if (areaScope === 'zone') {
      return zoneProspects;
    }
    return sectorProspects;
  }, [activeBlock, areaScope, zoneProspects, sectorProspects]);

  // Polling en vivo cuando hay una búsqueda asíncrona en curso
  useEffect(() => {
    if (!pollingJobId) return;
    const timer = window.setInterval(() => {
      void queryClient.invalidateQueries({ queryKey: ['scan-jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['raw-businesses'] });
      void queryClient.invalidateQueries({ queryKey: ['geo-blocks'] });
    }, 3000);
    return () => window.clearInterval(timer);
  }, [pollingJobId, queryClient]);

  const readyProspects = useMemo(
    () => prospects.filter((p) => p.status === 'ENRICHED'),
    [prospects],
  );

  const handleBulkPublishReady = async () => {
    if (readyProspects.length === 0) return;
    setBulkPublishConfirmOpen(false);
    setBulkPublishProgress({ running: true, done: 0, total: readyProspects.length });

    let publishedCount = 0;
    let errorCount = 0;

    for (let i = 0; i < readyProspects.length; i += 1) {
      const raw = readyProspects[i]!;
      try {
        const { business } = await migrateProspect.mutateAsync({
          rawId: raw.id,
          overrides: { allowWithoutPhone: true },
        });
        if (business.whatsapp_phone && business.whatsapp_phone.length >= 12) {
          await notifyApprovedBusiness(raw, business);
        }
        publishedCount += 1;
      } catch {
        errorCount += 1;
      }
      setBulkPublishProgress({
        running: true,
        done: i + 1,
        total: readyProspects.length,
      });
    }

    setBulkPublishProgress(null);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['raw-businesses'] }),
      queryClient.invalidateQueries({ queryKey: ['businesses'] }),
    ]);

    onToast(
      errorCount > 0
        ? `Publicación masiva completada: ${publishedCount} publicados en directorio, ${errorCount} con error.`
        : `✓ ${publishedCount} comercio(s) publicados en el directorio.`,
    );
  };

  useEffect(() => {
    if (!pollingJobId) return;
    const activeJob = scanJobs.find((j) => j.id === pollingJobId);
    if (!activeJob) return;
    if (activeJob.status === 'COMPLETED') {
      setPollingJobId(null);
      onToast(
        `Búsqueda completada (${activeJob.engine === 'google_places' ? 'Google Places' : 'Google Maps'}): +${activeJob.raw_found} comercios encontrados · ${activeJob.dedup_skipped} duplicados filtrados.`,
      );
    } else if (activeJob.status === 'FAILED') {
      setPollingJobId(null);
      onToast(
        `La búsqueda finalizó con error: ${activeJob.error_message || 'Revisa la conexión del motor de mapas.'}`,
      );
    }
  }, [pollingJobId, scanJobs, onToast]);

  // Limpiar aviso de búsqueda repetida al cambiar bloque/sector/motor
  useEffect(() => {
    setDuplicateJobPrompt(null);
  }, [selectedBlockId, selectedSectorId, engine]);

  const findMatchingPreviousJob = (): ScanJobRecord | undefined => {
    if (targetCoords.lat === null || targetCoords.lng === null) return undefined;
    return scanJobs.find((job) => {
      if (job.status !== 'COMPLETED') return false;
      if (job.engine !== engine) return false;
      if (selectedBlockId !== 'all' && job.block_ids.includes(selectedBlockId)) {
        return true;
      }
      if (job.center_lat != null && job.center_lng != null) {
        const dist = haversineMeters(
          targetCoords.lat!,
          targetCoords.lng!,
          job.center_lat,
          job.center_lng,
        );
        const sameRadius = Math.abs((job.radius_m ?? 150) - targetCoords.effective_m) <= 25;
        return dist <= 50 && sameRadius;
      }
      return false;
    });
  };

  const handleExecuteScan = async (forceRescan = false) => {
    if (!activeSector) return;

    if (!forceRescan) {
      const previous = findMatchingPreviousJob();
      if (previous) {
        setDuplicateJobPrompt(previous);
        return;
      }
    }

    setDuplicateJobPrompt(null);
    try {
      const res = await runScan.mutateAsync({
        state_id: selectedStateId,
        zone_id: selectedZoneId,
        sector_id: activeSector.id,
        sector_slug: activeSector.slug,
        scope: targetCoords.scope,
        block_ids:
          targetCoords.scope === 'block' && selectedBlockId !== 'all'
            ? [selectedBlockId]
            : undefined,
        engine,
        center_lat: targetCoords.lat ?? undefined,
        center_lng: targetCoords.lng ?? undefined,
        radius_m: targetCoords.radius_m,
        force_rescan: forceRescan,
      });

      const scopeTitle =
        targetCoords.scope === 'block' && activeBlock
          ? activeBlock.code
          : targetCoords.scope === 'zone'
            ? (activeZone?.short_name ?? 'Zona')
            : activeSector.name;

      if (res.async_pending) {
        setPollingJobId(res.job_id);
        onToast(
          `Búsqueda iniciada en ${scopeTitle} (${targetCoords.radius_m}m + 50m = ${targetCoords.effective_m}m máx.). Cargando comercios en tiempo real...`,
        );
      } else {
        onToast(
          `Búsqueda completada: +${res.added_count} comercios nuevos · ${res.deduplicated_count} duplicados filtrados · ${res.anchored_under_300m_count} con referencia cercana.`,
        );
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo iniciar la búsqueda.');
    }
  };

  const handleRunRubroScan = async (params: {
    sectorId: string;
    categories: string[];
    extraTags: string[];
  }) => {
    const sector = allSectors.find((s) => s.id === params.sectorId) ?? activeSector;
    if (!sector) return;
    if (sector.id !== selectedSectorId) {
      setSelectedSectorId(sector.id);
      setSelectedBlockId('all');
    }
    const radius_m = computeBoundsRadiusMeters(
      sector.bounds,
      sector.center_lat,
      sector.center_lng,
      450,
    );
    const effective_m = computeEffectiveSearchRadius(radius_m);
    try {
      const res = await runScan.mutateAsync({
        state_id: selectedStateId,
        zone_id: selectedZoneId,
        sector_id: sector.id,
        sector_slug: sector.slug,
        scope: 'sector',
        engine: 'gosom_maps',
        center_lat: sector.center_lat,
        center_lng: sector.center_lng,
        radius_m,
        categories: params.categories,
        extra_tags: params.extraTags,
        force_rescan: true,
      });
      setRubroScanOpen(false);
      const termsCount = params.categories.length + params.extraTags.length;
      if (res.async_pending) {
        setPollingJobId(res.job_id);
        onToast(
          `Escaneo por rubro (${termsCount} criterios) iniciado en ${sector.name} (${effective_m}m máx.)...`,
        );
      } else {
        onToast(
          `Escaneo por rubro completado en ${sector.name}: +${res.added_count} comercios nuevos.`,
        );
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo iniciar el escaneo por rubro.');
    }
  };

  const stats = useMemo(() => {
    const total = prospects.length;
    const tierA = prospects.filter((p) => p.lead_tier === 'A').length;
    const tierB = prospects.filter((p) => p.lead_tier === 'B').length;
    const tierC = prospects.filter((p) => p.lead_tier === 'C').length;
    const withWa = prospects.filter((p) => Boolean(p.whatsapp_e164)).length;
    const withIg = prospects.filter((p) => Boolean(p.instagram_handle)).length;
    const withAnchors = prospects.filter((p) => p.nearest_anchors.length > 0).length;
    const unclaimedGbp = prospects.filter((p) => p.is_gbp_claimed === false).length;
    return {
      total,
      tierA,
      tierB,
      tierC,
      waPct: total > 0 ? Math.round((withWa / total) * 100) : 0,
      igPct: total > 0 ? Math.round((withIg / total) * 100) : 0,
      anchorPct: total > 0 ? Math.round((withAnchors / total) * 100) : 100,
      unclaimedGbp,
    };
  }, [prospects]);

  const columns: ColumnDef<RawBusiness, unknown>[] = [
    {
      accessorKey: 'name',
      header: 'Comercio y Referencias Cercanas',
      cell: ({ row }) => {
        const r = row.original;
        const distFromTarget =
          targetCoords.lat !== null &&
          targetCoords.lng !== null &&
          Number.isFinite(r.latitude) &&
          Number.isFinite(r.longitude)
            ? Math.round(haversineMeters(targetCoords.lat, targetCoords.lng, r.latitude, r.longitude))
            : null;
        return (
          <div className="max-w-xs space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-extrabold text-foreground">{r.name}</span>
              {distFromTarget !== null && (
                <Badge variant="muted" className="font-mono text-[10px]">
                  {distFromTarget}m
                </Badge>
              )}
              {r.is_gbp_claimed === false && (
                <Badge variant="warning" className="text-[10px]">
                  Sin reclamar
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {getCategoryShortLabel(r.suggested_category)} ·{' '}
              {formatHumanAddress(r.landmark_reference) || formatHumanAddress(r.address_raw)}
            </p>
            {r.nearest_anchors.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {r.nearest_anchors.map((a) => (
                  <span
                    key={a.anchor_id}
                    className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold text-foreground"
                  >
                    <MapPin className="h-2.5 w-2.5 text-primary" />
                    {a.name} ({a.distance_m}m)
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'lead_tier',
      header: 'Potencial y Medios de Pago',
      cell: ({ row }) => {
        const r = row.original;
        const badgeVariant =
          r.lead_tier === 'A' ? 'vip' : r.lead_tier === 'B' ? 'primary' : 'muted';
        const planHint =
          r.lead_tier === 'A'
            ? 'Ideal Plan VIP'
            : r.lead_tier === 'B'
              ? 'Plan Comercio'
              : 'Ficha Estándar';
        return (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Badge variant={badgeVariant}>Nivel {r.lead_tier}</Badge>
              <span className="font-mono text-[11px] font-bold text-muted-foreground">
                {r.lead_score} pts · {planHint}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {r.detected_keywords.slice(0, 5).map((kw) => (
                <Badge
                  key={kw}
                  variant={kw === 'cashea' || kw === '2x1' ? 'flash' : 'payment'}
                  className="text-[10px]"
                >
                  {kw}
                </Badge>
              ))}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'whatsapp_e164',
      header: 'Teléfono y Redes',
      cell: ({ row }) => {
        const r = row.original;
        const igFollowers = formatFollowersWithPlus(r.instagram_followers);
        return (
          <div className="space-y-0.5 text-xs">
            {r.whatsapp_e164 ? (
              <p className="font-mono font-bold text-success">+{r.whatsapp_e164}</p>
            ) : (
              <p className="font-semibold text-accent-flash">Sin móvil (consultar en local)</p>
            )}
            <p className="text-[11px] text-muted-foreground">
              {r.instagram_handle
                ? `@${r.instagram_handle}${igFollowers ? ` (${igFollowers} seg.)` : ''}`
                : 'Sin cuenta de Instagram'}
            </p>
            <p className="text-[10px] text-muted-foreground">
              Valoración Google Business: {r.rating ?? '—'} ★ ({r.reviews_count} opiniones
              {r.google_reviews && r.google_reviews.length > 0
                ? ` · ${r.google_reviews.length} comentarios`
                : ''}
              )
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: 'status',
      header: 'Estado',
      cell: ({ row }) => {
        const s = row.original.status;
        if (s === 'MIGRATED') return <Badge variant="verified">{PROSPECT_STATUS_LABELS[s]}</Badge>;
        if (s === 'ENRICHED') return <Badge variant="primary">{PROSPECT_STATUS_LABELS[s]}</Badge>;
        if (s === 'DISCARDED') return <Badge variant="closed">{PROSPECT_STATUS_LABELS[s]}</Badge>;
        return <Badge variant="warning">{PROSPECT_STATUS_LABELS[s]}</Badge>;
      },
    },
  ];

  const filteredColumns = useMemo(
    () =>
      columns.filter((col) => {
        const key = (col as { accessorKey?: string }).accessorKey;
        return !key || visibleColumns[key] !== false;
      }),
    [columns, visibleColumns],
  );

  const toggleColumnVisibility = (key: string) => {
    setVisibleColumns((prev) => {
      const nextValue = !prev[key];
      const activeCount = Object.values(prev).filter(Boolean).length;
      if (!nextValue && activeCount <= 1) return prev;
      return { ...prev, [key]: nextValue };
    });
  };

  const actions: RowActionItem<RawBusiness>[] = [
    {
      label: 'Publicar en directorio (1 clic)',
      icon: <ArrowRightCircle className="h-3.5 w-3.5 text-success" />,
      hidden: (r) => r.status === 'MIGRATED' || r.status === 'DISCARDED',
      onClick: (r) => {
        void handleQuickMigrate(r);
      },
    },
    {
      label: 'Abrir Sticker QR del comercio',
      icon: <QrCode className="h-3.5 w-3.5 text-primary" />,
      hidden: (r) => r.status !== 'MIGRATED' || !r.migrated_business_id,
      onClick: (r) => {
        if (r.migrated_business_id) onOpenQr(r.migrated_business_id);
      },
    },
    {
      label: 'Completar datos comerciales',
      icon: <RefreshCw className="h-3.5 w-3.5 text-primary" />,
      hidden: (r) => r.status === 'MIGRATED' || r.status === 'DISCARDED',
      onClick: (r) => setEditTarget(r),
    },
    {
      label: 'Ver detalle, promociones y referencias',
      icon: <Eye className="h-3.5 w-3.5" />,
      onClick: (r) => setDetailTarget(r),
    },
    {
      label: 'Escribir por WhatsApp',
      icon: <Phone className="h-3.5 w-3.5 text-success" />,
      hidden: (r) => !r.whatsapp_e164,
      onClick: (r) => {
        if (!r.whatsapp_e164) return;
        const activeZone = zones.find((z) => z.id === selectedZoneId);
        const sectorLabel = activeSector?.name ?? 'tu sector';
        const hubHost =
          typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
        void dispatchMessage({
          templateKey: 'scanner_prospect_precontact',
          recipientOverride: r.whatsapp_e164,
          recipientLabel: r.name,
          rawBusinessId: r.id,
          sourceContext: 'admin_scanner_precontact_direct',
          variables: {
            nombre_comercio: r.name,
            nombre_zona: activeZone?.name ?? 'enCatia',
            dominio_hub: hubHost,
            nombre_sector: sectorLabel,
            punto_referencia: r.landmark_reference,
          },
        });
      },
    },
    {
      label: 'Poner en cola de envíos (Móvil)',
      icon: <Smartphone className="h-3.5 w-3.5 text-warning" />,
      hidden: (r) => !r.whatsapp_e164,
      onClick: (r) => {
        if (!r.whatsapp_e164) return;
        const activeZone = zones.find((z) => z.id === selectedZoneId);
        const sectorLabel = activeSector?.name ?? 'tu sector';
        const originUrl =
          typeof window !== 'undefined' ? window.location.origin : 'https://esmasbarato.com';
        const hubHost =
          typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
        const isMigrated = r.status === 'MIGRATED' && Boolean(r.migrated_business_id);
        const migratedBiz = isMigrated
          ? businesses.find((b) => b.id === r.migrated_business_id)
          : undefined;

        void enqueueMessage({
          templateKey: isMigrated ? 'scanner_prospect_approved' : 'scanner_prospect_precontact',
          recipientPhone: r.whatsapp_e164,
          recipientName: r.name,
          sectorLabel,
          businessId: migratedBiz?.id ?? null,
          rawBusinessId: r.id,
          sourceContext: isMigrated
            ? 'admin_scanner_migrated_queue'
            : 'admin_scanner_precontact_queue',
          variables: {
            nombre_comercio: r.name,
            nombre_zona: activeZone?.name ?? 'enCatia',
            dominio_hub: hubHost,
            nombre_sector: sectorLabel,
            punto_referencia: r.landmark_reference,
            url_vitrina: migratedBiz
              ? `${originUrl}/comercio/${migratedBiz.slug}`
              : originUrl,
            url_mi_negocio: `${originUrl}/mi-negocio`,
            telefono_comercio: r.whatsapp_e164,
            pin_acceso: migratedBiz?.merchant_pin ?? 'Consultar',
          },
        }).then(() => {
          onToast(`Mensaje para "${r.name}" puesto en Cola de Envíos Móvil.`);
        });
      },
    },
    {
      label: 'Abrir Instagram',
      icon: <ExternalLink className="h-3.5 w-3.5" />,
      hidden: (r) => !r.instagram_handle,
      onClick: (r) => {
        if (!r.instagram_handle) return;
        window.open(
          `https://instagram.com/${r.instagram_handle}`,
          '_blank',
          'noopener,noreferrer',
        );
      },
    },
    {
      label: 'Descartar registro',
      icon: <XCircle className="h-3.5 w-3.5" />,
      danger: true,
      hidden: (r) => r.status === 'DISCARDED' || r.status === 'MIGRATED',
      onClick: (r) => {
        updateRawStatus.mutate({ rawId: r.id, status: 'DISCARDED' });
        onToast(`Comercio "${r.name}" marcado como descartado.`);
      },
    },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Selector Estado -> Zona -> Sector -> Cuadra */}
      <GeoTreeSelector
        states={states}
        zones={zones}
        sectors={allSectors}
        blocks={blocks}
        anchors={anchors}
        businesses={businesses}
        rawBusinesses={zoneProspects}
        selectedStateId={selectedStateId}
        selectedZoneId={selectedZoneId}
        selectedSectorId={selectedSectorId}
        selectedBlockId={selectedBlockId}
        onSelectState={setSelectedStateId}
        onSelectZone={setSelectedZoneId}
        onSelectSector={(secId) => {
          setSelectedSectorId(secId);
          setSelectedBlockId('all');
        }}
        onSelectBlock={setSelectedBlockId}
        onOpenRubroScan={() => setRubroScanOpen(true)}
        onToast={onToast}
      />

      {/* 2. Barra de Búsqueda Comercial + Indicadores (Contraste corregido img5) */}
      <div className="urban-card flex flex-col gap-4 rounded-2xl bg-asphalt p-4 text-asphalt-foreground sm:p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-black text-asphalt-foreground uppercase">
              Explorador Comercial por Cuadras
            </h2>
            <p className="text-xs text-asphalt-foreground/80">
              Descubre comercios activos en el sector o cuadra seleccionada, ubica sus puntos de referencia cercanos y evita duplicados.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">
            {selectedBlockId === 'all' && (
              <select
                aria-label="Alcance de búsqueda"
                value={areaScope}
                onChange={(e) => setAreaScope(e.target.value as 'sector' | 'zone')}
                className="h-10 rounded-xl border-2 border-border bg-card px-2.5 text-xs font-extrabold text-foreground"
              >
                <option value="sector">Sector ({targetCoords.effective_m}m máx.)</option>
                <option value="zone">Toda la zona</option>
              </select>
            )}
            <select
              aria-label="Seleccionar modo de búsqueda"
              value={engine}
              onChange={(e) => setEngine(e.target.value as ScanEngine)}
              className="h-10 rounded-xl border-2 border-border bg-card px-3 text-xs font-extrabold text-foreground"
            >
              <option value="gosom_maps">Búsqueda estándar</option>
              <option value="google_places">Búsqueda Google Places</option>
            </select>

            <Button
              type="button"
              variant="primary"
              size="md"
              aria-label="Buscar comercios aquí"
              onClick={() => void handleExecuteScan(false)}
              disabled={runScan.isPending || Boolean(pollingJobId)}
            >
              <Crosshair className="h-4 w-4" />
              {runScan.isPending || pollingJobId ? 'Buscando...' : 'Buscar'}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="md"
              title="Vaciar prospectos del sector"
              aria-label="Vaciar prospectos"
              disabled={clearProspects.isPending || Boolean(pollingJobId)}
              onClick={async () => {
                setEnrichNotice(null);
                try {
                  const res = await clearProspects.mutateAsync({
                    zoneId: selectedZoneId,
                    sectorId: selectedSectorId,
                  });
                  setDuplicateJobPrompt(null);
                  const msg = `Prospectos limpiados en ${activeSector?.name ?? 'la zona'} (${res.deleted_raw} registros eliminados). Listo para buscar desde cero.`;
                  setEnrichNotice(msg);
                  onToast(msg);
                } catch (err) {
                  onToast(
                    err instanceof Error ? err.message : 'No se pudieron vaciar los prospectos.',
                  );
                }
              }}
              className="border-accent-flash/40 text-accent-flash hover:bg-accent-flash/10"
            >
              <Trash2 className="h-4 w-4" />
              {clearProspects.isPending ? 'Vaciando...' : 'Vaciar'}
            </Button>

            <label
              title="Si está activo, al aprobar un prospecto el mensaje se guarda en Cola de Envíos para enviarlo luego desde tu móvil"
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-asphalt-foreground/25 bg-white/10 px-2.5 text-[11px] font-bold text-asphalt-foreground"
            >
              <input
                type="checkbox"
                checked={adminQueueMode}
                onChange={(e) => setAdminQueueMode(e.target.checked)}
                className="h-3.5 w-3.5 accent-primary"
              />
              <Smartphone className="h-3.5 w-3.5 text-warning" />
              <span>Cola móvil</span>
            </label>
            <button
              type="button"
              onClick={() => {
                const next =
                  outboundDeliveryChannel === 'botdpanasoft' ? 'whatsapp_web' : 'botdpanasoft';
                setOutboundDeliveryChannel(next);
                onToast(
                  next === 'botdpanasoft'
                    ? 'Canal activo: Bot dPanaSoft (Cloud API · sistema EsMasBarato).'
                    : 'Canal activo: WhatsApp Web (wa.me).',
                );
              }}
              className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-bold transition ${
                outboundDeliveryChannel === 'botdpanasoft'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-asphalt-foreground/25 bg-white/10 text-asphalt-foreground hover:bg-white/15'
              }`}
              title="Alternar canal de envío entre Bot dPanaSoft API y WhatsApp Web"
            >
              <Bot className="h-3.5 w-3.5" />
              <span>
                {outboundDeliveryChannel === 'botdpanasoft'
                  ? 'Canal: Bot dPanaSoft'
                  : 'Canal: WhatsApp Web'}
              </span>
            </button>
          </div>
        </div>

        {duplicateJobPrompt && (
          <div className="flex flex-col justify-between gap-3 rounded-xl border-2 border-warning bg-warning/15 p-3.5 text-xs sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <div className="space-y-0.5">
                <p className="font-black text-asphalt-foreground uppercase">
                  Ya existe una búsqueda anterior en estas coordenadas
                </p>
                <p className="text-asphalt-foreground/85">
                  Consultado el <strong>{formatCaracasShortDate(duplicateJobPrompt.created_at)}</strong> con{' '}
                  <strong>
                    {duplicateJobPrompt.engine === 'google_places'
                      ? 'Google Places'
                      : 'Google Maps'}
                  </strong>{' '}
                  ({duplicateJobPrompt.raw_found} comercios encontrados). ¿Deseas regenerar la búsqueda?
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDuplicateJobPrompt(null)}
              >
                Usar guardados
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => void handleExecuteScan(true)}
                disabled={runScan.isPending || Boolean(pollingJobId)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerar búsqueda
              </Button>
            </div>
          </div>
        )}

        {pollingJobId && (
          <div className="flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/15 px-3 py-2 text-xs font-bold text-asphalt-foreground">
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-primary" />
            <span>
              Extrayendo comercios en vivo para{' '}
              {activeBlock
                ? activeBlock.code
                : targetCoords.scope === 'zone'
                  ? (activeZone?.short_name ?? 'la zona')
                  : activeSector?.name}{' '}
              ({targetCoords.radius_m}m + 50m = {targetCoords.effective_m}m máx.)... Los locales aparecerán automáticamente aquí abajo.
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 border-t border-asphalt-foreground/15 pt-3 text-xs sm:grid-cols-4">
          <div className="rounded-xl bg-white/10 px-3 py-2">
            <span className="block text-[10px] font-bold text-asphalt-foreground/75 uppercase">
              Comercios en zona
            </span>
            <strong className="font-mono text-lg font-black text-primary">
              {stats.total}
            </strong>
            <span className="ml-1.5 text-[11px] text-asphalt-foreground/85">
              (A:{stats.tierA} · B:{stats.tierB} · C:{stats.tierC})
            </span>
          </div>
          <div className="rounded-xl bg-white/10 px-3 py-2">
            <span className="block text-[10px] font-bold text-asphalt-foreground/75 uppercase">
              Con referencia cercana
            </span>
            <strong className="font-mono text-lg font-black text-success">
              {stats.anchorPct}%
            </strong>
            <span className="ml-1.5 text-[11px] text-asphalt-foreground/85">ubicados</span>
          </div>
          <div className="rounded-xl bg-white/10 px-3 py-2">
            <span className="block text-[10px] font-bold text-asphalt-foreground/75 uppercase">
              Con WhatsApp / Redes
            </span>
            <strong className="font-mono text-lg font-black text-asphalt-foreground">
              {stats.waPct}% / {stats.igPct}%
            </strong>
          </div>
          <div className="rounded-xl bg-white/10 px-3 py-2">
            <span className="block text-[10px] font-bold text-asphalt-foreground/75 uppercase">
              Fichas sin reclamar
            </span>
            <strong className="font-mono text-lg font-black text-warning">
              {stats.unclaimedGbp}
            </strong>
            <span className="ml-1.5 text-[11px] text-asphalt-foreground/85">disponibles</span>
          </div>
        </div>

        {scanJobs.length > 0 && (
          <div className="space-y-1.5 border-t border-asphalt-foreground/15 pt-3">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-asphalt-foreground/80 uppercase">
              <History className="h-3.5 w-3.5 text-primary" />
              <span>Registro de búsquedas en {activeSector?.name ?? 'este sector'}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {scanJobs.slice(0, 6).map((j) => (
                <div
                  key={j.id}
                  className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] text-asphalt-foreground"
                >
                  <span className="font-bold text-primary">
                    {j.engine === 'google_places' ? 'Google Places' : 'Google Maps'}
                  </span>
                  <span className="font-mono text-[10px] text-asphalt-foreground/75">
                    {j.center_lat != null && j.center_lng != null
                      ? `${j.center_lat.toFixed(4)}, ${j.center_lng.toFixed(4)} (${j.radius_m ?? 100}m)`
                      : `Radio ${j.radius_m ?? 100}m`}
                  </span>
                  <span className="font-bold">
                    {j.status === 'COMPLETED'
                      ? `+${j.raw_found} enc.`
                      : j.status === 'FAILED'
                        ? 'Error'
                        : 'En curso'}
                  </span>
                  <span className="text-[10px] text-asphalt-foreground/70">
                    {formatCaracasShortDate(j.created_at)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Banner de completado comercial (img4) */}
      {enrichNotice && (
        <div className="urban-card-sm flex flex-wrap items-center justify-between gap-3 rounded-2xl border-primary bg-primary/10 px-4 py-3 text-xs font-bold text-foreground">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
            <span>{enrichNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setEnrichNotice(null)}
            className="cursor-pointer text-[11px] font-extrabold text-primary hover:underline"
          >
            Ocultar
          </button>
        </div>
      )}

      {/* Banner de publicación recién completada con atajo a Cola/WhatsApp y Sticker QR */}
      {lastMigratedBiz && (
        <div className="urban-card-sm flex flex-wrap items-center justify-between gap-3 rounded-2xl border-success bg-success/15 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
            <span>
              <strong>{lastMigratedBiz.name}</strong> ya está publicado en el directorio (`/comercio/
              {lastMigratedBiz.slug}`)
              {lastMigratedBiz.queuedItem
                ? ' · Bienvenida + AIPOS + referidos puesta en Cola de Envíos Móvil.'
                : '.'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {lastMigratedBiz.queuedItem && (
              <Button
                type="button"
                variant="success"
                size="sm"
                onClick={() => {
                  const qItem = lastMigratedBiz.queuedItem!;
                  void sendQueuedMessageNow(qItem, qItem.rendered_body, true).then(() => {
                    onToast(`Mensaje enviado por WhatsApp a ${lastMigratedBiz.name}.`);
                    setLastMigratedBiz((prev) =>
                      prev ? { ...prev, queuedItem: undefined } : prev,
                    );
                  });
                }}
              >
                <Send className="h-3.5 w-3.5" />
                Enviar WhatsApp ahora
              </Button>
            )}
            <Button
              type="button"
              variant="asphalt"
              size="sm"
              onClick={() => onOpenQr(lastMigratedBiz.id)}
            >
              <QrCode className="h-3.5 w-3.5" />
              Generar Sticker QR ahora
            </Button>
          </div>
        </div>
      )}

      {/* 3. Listado de Comercios por Incorporar */}
      <DataTable
        data={prospects}
        columns={filteredColumns}
        actions={actions}
        searchPlaceholder="Buscar por nombre, @usuario, punto de referencia o calle..."
        emptyMessage="No hay comercios en esta cuadra o filtro. Pulsa 'Buscar comercios aquí' para explorar el sector."
        filterSlot={
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              aria-label="Filtrar por nivel comercial"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as LeadTier | 'all')}
              className="h-9 rounded-xl border-2 border-border bg-card px-2.5 text-xs font-bold text-foreground"
            >
              <option value="all">Todos los niveles</option>
              <option value="A">Nivel A (Alto movimiento)</option>
              <option value="B">Nivel B (Comercio activo)</option>
              <option value="C">Nivel C (Estándar)</option>
            </select>

            <select
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as RawBusinessStatus | 'all')}
              className="h-9 rounded-xl border-2 border-border bg-card px-2.5 text-xs font-bold text-foreground"
            >
              <option value="all">Todos los estados</option>
              <option value="ENRICHED">Listos</option>
              <option value="RAW">Por revisar</option>
              <option value="MIGRATED">Publicados</option>
              <option value="DISCARDED">Descartados</option>
            </select>

            {[
              { id: 'cashea', label: 'Cashea' },
              { id: 'delivery', label: 'Delivery' },
              { id: '2x1', label: '2x1' },
            ].map((chip) => {
              const active = keywordFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setKeywordFilter(active ? 'all' : chip.id)}
                  className={`h-9 cursor-pointer rounded-xl border-2 px-2.5 text-xs font-extrabold transition-colors ${active
                    ? 'border-border bg-primary text-primary-foreground'
                    : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                    }`}
                >
                  {chip.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setOnlyUnclaimedGbp((v) => !v)}
              className={`inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border-2 px-2.5 text-xs font-extrabold ${onlyUnclaimedGbp
                ? 'border-border bg-warning text-warning-foreground'
                : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Sin reclamar
            </button>

            {readyProspects.length > 0 && (
              <Button
                type="button"
                variant="success"
                size="sm"
                disabled={Boolean(bulkPublishProgress?.running)}
                onClick={() => setBulkPublishConfirmOpen(true)}
                title={`Publicar en directorio todos los comercios en estado Listo de ${selectedBlockId ? 'esta cuadra' : 'este sector'}`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {bulkPublishProgress?.running
                  ? `Publicando ${bulkPublishProgress.done}/${bulkPublishProgress.total}...`
                  : `Publicar todos los listos (${readyProspects.length})`}
              </Button>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setColumnsMenuOpen((v) => !v)}
                aria-expanded={columnsMenuOpen}
                aria-label="Filtrar columnas visibles"
                className={`inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border-2 px-2.5 text-xs font-extrabold ${columnsMenuOpen
                  ? 'border-border bg-primary text-primary-foreground'
                  : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                  }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Columnas
              </button>
              {columnsMenuOpen && (
                <div className="absolute right-0 z-[9990] mt-1.5 w-56 rounded-xl border-2 border-border bg-card p-2 shadow-xl">
                  <p className="mb-1.5 px-1.5 text-[10px] font-black text-muted-foreground uppercase">
                    Columnas visibles
                  </p>
                  {[
                    { key: 'name', label: 'Comercio y Referencias' },
                    { key: 'lead_tier', label: 'Potencial y Medios de Pago' },
                    { key: 'whatsapp_e164', label: 'Teléfono y Redes' },
                    { key: 'status', label: 'Estado' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-xs font-bold text-foreground hover:bg-muted"
                    >
                      <input
                        type="checkbox"
                        checked={visibleColumns[item.key] !== false}
                        onChange={() => toggleColumnVisibility(item.key)}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        }
        renderFooterActions={(rows) => {
          const zoneNameById = new Map(zones.map((z) => [z.id, z.short_name || z.name]));
          const sectorNameById = new Map(allSectors.map((s) => [s.id, s.name]));
          const blockLabelById = new Map(
            blocks.map((b) => [b.id, stripSystemGeoCodes(b.label) || b.label]),
          );
          const scope = {
            sourceLabel: 'Prospectos' as const,
            zoneLabel: zoneNameById.get(selectedZoneId),
            sectorLabel: activeSector?.name,
            blockLabel:
              selectedBlockId !== 'all' ? blockLabelById.get(selectedBlockId) : undefined,
          };
          const exportRows = rows.map((r) =>
            mapRawBusinessToExportRow(r, { zoneNameById, sectorNameById, blockLabelById }),
          );
          return (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={exportRows.length === 0}
                onClick={() => {
                  const fileName = downloadBusinessesCsv(exportRows, scope);
                  onToast(`CSV exportado (${exportRows.length} registros): ${fileName}`);
                }}
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-success" />
                Exportar CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={exportRows.length === 0 || exportingProspectsPdf}
                onClick={() => {
                  setExportingProspectsPdf(true);
                  void exportBusinessesPdf(exportRows, scope)
                    .then((fileName) => {
                      onToast(`PDF exportado (${exportRows.length} registros): ${fileName}`);
                    })
                    .catch((err) => {
                      onToast(err instanceof Error ? err.message : 'Error generando el PDF.');
                    })
                    .finally(() => setExportingProspectsPdf(false));
                }}
              >
                <FileText className="h-3.5 w-3.5 text-primary" />
                {exportingProspectsPdf ? 'Generando PDF...' : 'Exportar PDF'}
              </Button>
            </>
          );
        }}
      />

      {/* Modal Edición Completa en Área de Escaneo + Mapa con Puntos de Referencia */}
      <ProspectEditDialog
        prospect={editTarget}
        onClose={() => setEditTarget(null)}
        onSaved={(_, msg) => {
          setEnrichNotice(msg);
          onToast(msg);
        }}
      />

      {/* Modal Detalle Comercial Enriquecido + Iframe Maps + Ofertas & Reseñas */}
      <ProspectDetailActivationModal
        prospect={detailTarget}
        onClose={() => setDetailTarget(null)}
        onDraftSaved={(_, msg) => {
          setEnrichNotice(msg);
          onToast(msg);
        }}
        onPublished={async (raw, business, offersCount) => {
          setDetailTarget(null);
          await notifyApprovedBusiness(raw, business);
          if (offersCount > 0) {
            onToast(
              `"${business.name}" publicado con ${offersCount} ${offersCount === 1 ? 'oferta aprobada' : 'ofertas aprobadas'}.`,
            );
          }
        }}
      />

      {/* Modal Escaneo por Rubro (Multi-categorías + Tags adicionales) */}
      <ScanByRubroModal
        open={rubroScanOpen}
        onClose={() => setRubroScanOpen(false)}
        sectors={allSectors.filter((s) => s.zone_id === selectedZoneId)}
        activeSectorId={selectedSectorId}
        isScanning={runScan.isPending || Boolean(pollingJobId)}
        onRunScan={handleRunRubroScan}
      />

      {/* Modal de Completado Rápido cuando el comercio no tiene teléfono registrado */}
      <Dialog
        open={Boolean(migrateModalTarget)}
        onClose={() => setMigrateModalTarget(null)}
        title="Confirmar Teléfono del Comercio"
        subtitle={
          migrateModalTarget
            ? `Ingresa el número de contacto de ${migrateModalTarget.name} para activar su ficha y generar su clave PIN.`
            : undefined
        }
      >
        <form onSubmit={handleSubmit(onSubmitMigrateModal)} className="space-y-3.5" noValidate>
          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              WhatsApp / Teléfono del Comercio *
            </label>
            <input
              {...register('whatsapp_phone')}
              placeholder="0414-1234567"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.whatsapp_phone && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.whatsapp_phone.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Dirección o Punto de Referencia
            </label>
            <input
              {...register('landmark_reference')}
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
            />
            {errors.landmark_reference && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.landmark_reference.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                Categoría
              </label>
              <select
                {...register('category')}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-2.5 text-xs text-foreground"
              >
                {mergedCategories.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.shortLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                Plan Inicial
              </label>
              <select
                {...register('plan')}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-2.5 text-xs text-foreground"
              >
                {(['free', 'comercio', 'vip'] as const).map((pl) => (
                  <option key={pl} value={pl}>
                    {BUSINESS_PLANS[pl].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
            <input
              type="checkbox"
              {...register('is_verified')}
              className="h-4 w-4 rounded accent-primary"
            />
            Marcar como Verificado en persona por el equipo
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setMigrateModalTarget(null)}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={isSubmitting}>
              Publicar y generar PIN
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Confirmación de Publicación Masiva en Directorio */}
      <Dialog
        open={bulkPublishConfirmOpen}
        onClose={() => setBulkPublishConfirmOpen(false)}
        title="Publicar todos los prospectos listos"
        subtitle={
          selectedBlockId
            ? `Cuadra activa: ${activeBlock?.label ?? 'Seleccionada'}`
            : `Sector activo: ${activeSector?.name ?? 'Seleccionado'}`
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-foreground">
            Se publicarán en el directorio{' '}
            <strong className="text-primary">{readyProspects.length} comercio(s)</strong>{' '}
            que están en estado <strong>Listo</strong> dentro del filtro actual.
          </p>
          <p className="rounded-xl border border-border-subtle bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
            Los locales que aún no tienen WhatsApp registrado se publicarán como fichas
            comunitarias para que sus dueños puedan verificarlos y reclamarlos desde la vitrina.
          </p>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setBulkPublishConfirmOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => void handleBulkPublishReady()}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Publicar {readyProspects.length} ahora
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
