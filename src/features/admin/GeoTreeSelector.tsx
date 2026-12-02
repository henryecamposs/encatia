import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import 'leaflet/dist/leaflet.css';
import { Circle, CircleMarker, MapContainer, TileLayer, Tooltip, useMapEvents } from 'react-leaflet';
import {
  ChevronRight,
  Grid,
  Layers,
  Map as MapIcon,
  MapPin,
  MapPinned,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { haversineMeters } from '@/domain/geo-scanner';
import { geoBlockFormSchema, type GeoBlockFormValues } from '@/domain/schemas';
import type { GeoAnchor, GeoBlock, GeoSector, GeoState, ZoneConfig } from '@/domain/types';
import {
  useDeleteGeoAnchorMutation,
  useDeleteGeoBlockMutation,
  useGenerateSectorBlocksMutation,
  useUpsertGeoAnchorMutation,
  useUpsertGeoBlockMutation,
} from '@/data/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

interface GeoTreeSelectorProps {
  states: GeoState[];
  zones: ZoneConfig[];
  sectors: GeoSector[];
  blocks: GeoBlock[];
  anchors: GeoAnchor[];
  selectedStateId: string;
  selectedZoneId: string;
  selectedSectorId: string;
  selectedBlockId: string; // 'all' o GeoBlock.id
  onSelectState: (stateId: string) => void;
  onSelectZone: (zoneId: string) => void;
  onSelectSector: (sectorId: string) => void;
  onSelectBlock: (blockId: string) => void;
  onToast?: (msg: string) => void;
}

function MapCoordinatePicker({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

type LatLngTuple = [number, number];

/**
 * Mapa compacto reutilizable para sectores y cuadras: muestra (opcionalmente) el círculo de la cuadra
 * y el pin del punto de referencia. Cada clic en el mapa se delega a `onMapClick`.
 */
function ReferenceMap({
  center,
  circle,
  pin,
  onMapClick,
}: {
  center: LatLngTuple;
  circle?: { lat: number; lng: number; radius: number } | null;
  pin: LatLngTuple | null;
  onMapClick: (lat: number, lng: number) => void;
}) {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return null;
  return (
    <div className="h-52 w-full overflow-hidden rounded-xl border border-border">
      <MapContainer center={center} zoom={16} scrollWheelZoom className="h-full w-full">
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {circle && Number.isFinite(circle.lat) && Number.isFinite(circle.lng) && (
          <Circle
            center={[circle.lat, circle.lng]}
            radius={circle.radius >= 50 ? circle.radius : 100}
            pathOptions={{
              color: '#FF5C33',
              weight: 2.5,
              fillColor: '#FF5C33',
              fillOpacity: 0.2,
            }}
          />
        )}
        {pin && (
          <CircleMarker
            center={pin}
            radius={8}
            pathOptions={{ color: '#121417', weight: 2, fillColor: '#10B981', fillOpacity: 1 }}
          >
            <Tooltip direction="top" permanent>
              Punto de referencia
            </Tooltip>
          </CircleMarker>
        )}
        <MapCoordinatePicker onPick={onMapClick} />
      </MapContainer>
    </div>
  );
}

/** Lista de referencias propias (tipo LANDMARK) ya guardadas, con opción de quitarlas. */
function SavedLandmarksList({
  landmarks,
  onDelete,
}: {
  landmarks: GeoAnchor[];
  onDelete: (anchor: GeoAnchor) => void;
}) {
  if (landmarks.length === 0) return null;
  return (
    <div className="space-y-1.5 rounded-xl border border-border-subtle bg-background-elevated p-2.5">
      <p className="text-[11px] font-black text-muted-foreground uppercase">
        Referencias ya guardadas
      </p>
      <div className="flex flex-wrap gap-1.5">
        {landmarks.map((a) => (
          <span
            key={a.id}
            className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-card px-2 py-0.5 text-[11px] font-bold text-foreground"
          >
            <MapPinned className="h-3 w-3 text-success" />
            {a.name}
            <button
              type="button"
              onClick={() => onDelete(a)}
              aria-label={`Quitar referencia ${a.name}`}
              className="cursor-pointer text-muted-foreground hover:text-accent-flash"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

export function GeoTreeSelector({
  states,
  zones,
  sectors,
  blocks,
  anchors,
  selectedStateId,
  selectedZoneId,
  selectedSectorId,
  selectedBlockId,
  onSelectState,
  onSelectZone,
  onSelectSector,
  onSelectBlock,
  onToast,
}: GeoTreeSelectorProps) {
  const [showMap, setShowMap] = useState(false);
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);

  // Punto de referencia (texto + pin) para cuadras
  const [blockRefName, setBlockRefName] = useState('');
  const [blockRefPin, setBlockRefPin] = useState<LatLngTuple | null>(null);
  const [blockPickMode, setBlockPickMode] = useState<'center' | 'pin'>('center');

  // Punto de referencia (texto + pin) para sectores
  const [sectorRefOpen, setSectorRefOpen] = useState(false);
  const [sectorRefName, setSectorRefName] = useState('');
  const [sectorRefPin, setSectorRefPin] = useState<LatLngTuple | null>(null);

  const generateBlocks = useGenerateSectorBlocksMutation();
  const upsertBlock = useUpsertGeoBlockMutation();
  const deleteBlock = useDeleteGeoBlockMutation();
  const upsertAnchor = useUpsertGeoAnchorMutation();
  const deleteAnchor = useDeleteGeoAnchorMutation();

  const activeState = states.find((s) => s.id === selectedStateId) ?? states[0];
  const stateZones = zones.filter(
    (z) => (z.state_id ?? 'state-distrito-capital') === (activeState?.id ?? selectedStateId),
  );
  const activeZone = stateZones.find((z) => z.id === selectedZoneId) ?? stateZones[0];
  const zoneSectors = sectors.filter((s) => s.zone_id === (activeZone?.id ?? selectedZoneId));
  const activeSector = zoneSectors.find((s) => s.id === selectedSectorId) ?? zoneSectors[0];
  const sectorBlocks = blocks.filter((b) => b.sector_id === (activeSector?.id ?? selectedSectorId));
  const activeBlock =
    selectedBlockId === 'all'
      ? null
      : sectorBlocks.find((b) => b.id === selectedBlockId) ?? null;

  // Anclas filtradas estrictamente al bloque seleccionado (o al sector si es "Todo el sector")
  const relevantAnchors = useMemo(() => {
    if (activeBlock) {
      const maxDist = activeBlock.radius_m + 300;
      return anchors.filter(
        (a) =>
          a.block_id === activeBlock.id ||
          (!a.block_id &&
            haversineMeters(
              activeBlock.center_lat,
              activeBlock.center_lng,
              a.latitude,
              a.longitude,
            ) <= maxDist),
      );
    }

    if (activeSector) {
      const bySector = anchors.filter(
        (a) =>
          a.sector_id === activeSector.id ||
          a.sector_slug === activeSector.slug ||
          haversineMeters(
            activeSector.center_lat,
            activeSector.center_lng,
            a.latitude,
            a.longitude,
          ) <= 550,
      );
      return bySector;
    }

    return anchors;
  }, [anchors, activeBlock, activeSector]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<GeoBlockFormValues>({
    resolver: zodResolver(geoBlockFormSchema),
    defaultValues: {
      code: 'PB-MAN-01',
      label: '',
      center_lat: activeSector?.center_lat ?? 10.5119,
      center_lng: activeSector?.center_lng ?? -66.9445,
      radius_m: 100,
    },
  });

  const modalCenterLat = watch('center_lat');
  const modalCenterLng = watch('center_lng');
  const modalRadiusM = watch('radius_m');

  const blockLandmarks = useMemo(
    () =>
      editingBlockId
        ? anchors.filter((a) => a.anchor_type === 'LANDMARK' && a.block_id === editingBlockId)
        : [],
    [anchors, editingBlockId],
  );
  const sectorLandmarks = useMemo(
    () =>
      activeSector
        ? anchors.filter(
            (a) =>
              a.anchor_type === 'LANDMARK' && a.sector_id === activeSector.id && !a.block_id,
          )
        : [],
    [anchors, activeSector],
  );

  const resetBlockReference = () => {
    setBlockRefName('');
    setBlockRefPin(null);
    setBlockPickMode('center');
  };

  const openCreateManualBlock = () => {
    setEditingBlockId(null);
    resetBlockReference();
    const prefix = (activeSector?.slug ?? 'blk')
      .split('-')
      .map((p) => p[0]?.toUpperCase() ?? 'B')
      .join('')
      .slice(0, 3);
    reset({
      code: `${prefix}-M${String(sectorBlocks.length + 1).padStart(2, '0')}`,
      label: '',
      center_lat: activeSector?.center_lat ?? 10.5119,
      center_lng: activeSector?.center_lng ?? -66.9445,
      radius_m: 100,
    });
    setBlockDialogOpen(true);
  };

  const openEditBlock = (blk: GeoBlock) => {
    setEditingBlockId(blk.id);
    resetBlockReference();
    reset({
      code: blk.code,
      label: blk.label,
      center_lat: blk.center_lat,
      center_lng: blk.center_lng,
      radius_m: blk.radius_m,
    });
    setBlockDialogOpen(true);
  };

  const handleDeleteBlock = async (blk: GeoBlock) => {
    await deleteBlock.mutateAsync(blk.id);
    onSelectBlock('all');
    onToast?.(`Cuadra / bloque "${blk.label}" eliminado del sector.`);
  };

  const handleDeleteLandmark = async (anchor: GeoAnchor) => {
    await deleteAnchor.mutateAsync(anchor.id);
    onToast?.(`Referencia "${anchor.name}" eliminada.`);
  };

  const openSectorReference = () => {
    setSectorRefName('');
    setSectorRefPin(null);
    setSectorRefOpen(true);
  };

  const handleSaveSectorReference = async () => {
    const name = sectorRefName.trim();
    if (!name || !activeSector || !activeZone) return;
    const [refLat, refLng] = sectorRefPin ?? [activeSector.center_lat, activeSector.center_lng];
    await upsertAnchor.mutateAsync({
      zone_id: activeZone.id,
      sector_id: activeSector.id,
      sector_slug: activeSector.slug,
      name,
      anchor_type: 'LANDMARK',
      address_short: activeSector.name,
      latitude: refLat,
      longitude: refLng,
      is_active: true,
    });
    setSectorRefOpen(false);
    onToast?.(`Referencia "${name}" guardada en el sector ${activeSector.name}.`);
  };

  const onSaveBlock = async (values: GeoBlockFormValues) => {
    if (!activeSector || !activeZone) return;
    try {
      const latOffset = values.radius_m / 110_574;
      const lngOffset = values.radius_m / 109_000;
      const saved = await upsertBlock.mutateAsync({
        id: editingBlockId ?? undefined,
        sector_id: activeSector.id,
        zone_id: activeZone.id,
        code: values.code.toUpperCase(),
        label: values.label,
        center_lat: values.center_lat,
        center_lng: values.center_lng,
        radius_m: values.radius_m,
        bounds: {
          north: Number((values.center_lat + latOffset).toFixed(6)),
          south: Number((values.center_lat - latOffset).toFixed(6)),
          east: Number((values.center_lng + lngOffset).toFixed(6)),
          west: Number((values.center_lng - lngOffset).toFixed(6)),
        },
        is_manual: true,
        last_scanned_at: null,
      });
      onSelectBlock(saved.id);

      // Punto de referencia escrito + pin guardado como ancla de la cuadra
      const refName = blockRefName.trim();
      if (refName) {
        const [refLat, refLng] = blockRefPin ?? [values.center_lat, values.center_lng];
        await upsertAnchor.mutateAsync({
          zone_id: activeZone.id,
          sector_id: activeSector.id,
          block_id: saved.id,
          sector_slug: activeSector.slug,
          name: refName,
          anchor_type: 'LANDMARK',
          address_short: values.label,
          latitude: refLat,
          longitude: refLng,
          is_active: true,
        });
      }
      resetBlockReference();

      setBlockDialogOpen(false);
      onToast?.(
        `Cuadra "${saved.label}" guardada en ${activeSector.name}${refName ? ` con referencia "${refName}"` : ''}.`,
      );
    } catch (err) {
      setError('code', {
        message: err instanceof Error ? err.message : 'No se pudo guardar el bloque.',
      });
    }
  };

  const handleGenerateGrid100m = async () => {
    if (!activeSector) return;
    const updated = await generateBlocks.mutateAsync({
      sectorId: activeSector.id,
      stepMeters: 100,
    });
    onToast?.(
      `Cuadras de 100m generadas para ${activeSector.name}: ${updated.length} bloques listos.`,
    );
  };

  return (
    <div className="urban-card w-full max-w-full min-w-0 space-y-4 overflow-hidden rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle pb-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-primary uppercase">
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span>Ubicación de Búsqueda</span>
            <ChevronRight className="h-3 w-3 text-muted-foreground" />
            <span className="text-foreground">{activeState?.name ?? 'Estado'}</span>
            <ChevronRight className="h-3 w-3 text-muted-foreground" />
            <span className="text-foreground">{activeZone?.short_name ?? 'Zona'}</span>
            <ChevronRight className="h-3 w-3 text-muted-foreground" />
            <span className="text-foreground">{activeSector?.name ?? 'Sector'}</span>
            <ChevronRight className="h-3 w-3 text-muted-foreground" />
            <span className="font-mono text-primary">
              {activeBlock ? activeBlock.code : 'Todo el sector'}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Elige el Estado, Zona, Sector y Cuadra donde organizarás los comercios y sus puntos de referencia cercanos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleGenerateGrid100m()}
            disabled={!activeSector || generateBlocks.isPending}
          >
            <Grid className="h-3.5 w-3.5" />
            {generateBlocks.isPending ? 'Generando...' : 'Dividir en cuadras'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openCreateManualBlock}
            disabled={!activeSector}
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva cuadra
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openSectorReference}
            disabled={!activeSector}
          >
            <MapPinned className="h-3.5 w-3.5" />
            Referencia del sector
          </Button>
          <Button
            type="button"
            variant={showMap ? 'asphalt' : 'outline'}
            size="sm"
            onClick={() => setShowMap((prev) => !prev)}
          >
            <MapIcon className="h-3.5 w-3.5" />
            {showMap ? 'Contraer mapa' : 'Mostrar mapa'}
          </Button>
        </div>
      </div>

      {/* Selectores contenidos sin expandir la columna (img3) */}
      <div className="grid w-full max-w-full gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0">
          <label
            htmlFor="tree-state-select"
            className="mb-1 block text-[11px] font-black text-muted-foreground uppercase"
          >
            1. Estado
          </label>
          <select
            id="tree-state-select"
            aria-label="Seleccionar Estado"
            value={activeState?.id ?? ''}
            onChange={(e) => onSelectState(e.target.value)}
            className="h-10 w-full max-w-full min-w-0 truncate rounded-xl border-2 border-border bg-card px-3 pr-7 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
          >
            {states.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name} ({st.display_city})
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label
            htmlFor="tree-zone-select"
            className="mb-1 block text-[11px] font-black text-muted-foreground uppercase"
          >
            2. Zona
          </label>
          <select
            id="tree-zone-select"
            aria-label="Seleccionar Zona"
            value={activeZone?.id ?? ''}
            onChange={(e) => onSelectZone(e.target.value)}
            className="h-10 w-full max-w-full min-w-0 truncate rounded-xl border-2 border-border bg-card px-3 pr-7 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
          >
            {stateZones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.short_name} ({z.domain})
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label
            htmlFor="tree-sector-select"
            className="mb-1 block text-[11px] font-black text-muted-foreground uppercase"
          >
            3. Sector
          </label>
          <select
            id="tree-sector-select"
            aria-label="Seleccionar Sector"
            value={activeSector?.id ?? ''}
            onChange={(e) => onSelectSector(e.target.value)}
            className="h-10 w-full max-w-full min-w-0 truncate rounded-xl border-2 border-border bg-card px-3 pr-7 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
          >
            {zoneSectors.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.name}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label
            htmlFor="tree-block-select"
            className="mb-1 block text-[11px] font-black text-muted-foreground uppercase"
          >
            4. Cuadra o Bloque
          </label>
          <div className="flex w-full max-w-full min-w-0 items-center gap-1.5">
            <select
              id="tree-block-select"
              aria-label="Seleccionar Bloque"
              value={selectedBlockId}
              onChange={(e) => onSelectBlock(e.target.value)}
              className="h-10 min-w-0 flex-1 truncate rounded-xl border-2 border-border bg-card px-2.5 pr-7 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
            >
              <option value="all">
                Todo el sector ({sectorBlocks.length}{' '}
                {sectorBlocks.length === 1 ? 'bloque' : 'bloques'})
              </option>
              {sectorBlocks.map((blk) => (
                <option key={blk.id} value={blk.id}>
                  {blk.code} — {blk.label}
                </option>
              ))}
            </select>

            {activeBlock && (
              <>
                <button
                  type="button"
                  onClick={() => openEditBlock(activeBlock)}
                  title="Editar nombre o ubicación del bloque"
                  aria-label="Editar bloque seleccionado"
                  className="inline-flex h-10 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-border bg-muted text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteBlock(activeBlock)}
                  title="Eliminar bloque seleccionado"
                  aria-label="Eliminar bloque seleccionado"
                  className="inline-flex h-10 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-border bg-muted text-accent-flash transition-colors hover:bg-accent-flash hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Puntos de referencia (anclas) exclusivos del bloque o sector seleccionado (img5) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-background-elevated px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-extrabold text-foreground">
            {activeBlock
              ? `Referencias del bloque (${activeBlock.code}):`
              : `Referencias en ${activeSector?.name ?? 'el sector'}:`}
          </span>
          <Badge variant="verified">
            {relevantAnchors.length}{' '}
            {relevantAnchors.length === 1 ? 'punto conocido' : 'puntos conocidos'}
          </Badge>
          {relevantAnchors.length === 0 ? (
            <span className="text-[11px] text-muted-foreground">
              Sin referencias registradas en el radio de esta cuadra.
            </span>
          ) : (
            relevantAnchors.slice(0, 5).map((a) =>
              a.anchor_type === 'LANDMARK' ? (
                <span
                  key={a.id}
                  className="inline-flex items-center gap-1 rounded-md border border-success/50 bg-success/10 px-1.5 py-0.5 text-[10px] font-bold text-foreground"
                >
                  <MapPinned className="h-2.5 w-2.5 text-success" />
                  {a.name}
                  <button
                    type="button"
                    onClick={() => void handleDeleteLandmark(a)}
                    aria-label={`Quitar referencia ${a.name}`}
                    className="cursor-pointer text-muted-foreground hover:text-accent-flash"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ) : (
                <Badge key={a.id} variant="muted" className="text-[10px]">
                  {a.name}
                </Badge>
              ),
            )
          )}
          {relevantAnchors.length > 5 && (
            <span className="text-[11px] font-semibold text-muted-foreground">
              +{relevantAnchors.length - 5} más
            </span>
          )}
        </div>

        {activeBlock && (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-primary">
            <MapPin className="h-3.5 w-3.5" />
            Radio {activeBlock.radius_m}m · {activeBlock.center_lat.toFixed(4)},{' '}
            {activeBlock.center_lng.toFixed(4)}
          </span>
        )}
      </div>

      {/* Mapa interactivo opcional */}
      {showMap && activeSector && (
        <div className="space-y-2">
          <div className="h-64 w-full overflow-hidden rounded-xl border-2 border-border bg-muted">
            <MapContainer
              center={[
                activeBlock?.center_lat ?? activeSector.center_lat,
                activeBlock?.center_lng ?? activeSector.center_lng,
              ]}
              zoom={16}
              scrollWheelZoom
              className="z-10 h-full w-full"
            >
              <TileLayer
                attribution="&copy; OpenStreetMap"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {sectorBlocks.map((blk) => {
                const isSelected = blk.id === selectedBlockId;
                return (
                  <Circle
                    key={blk.id}
                    center={[blk.center_lat, blk.center_lng]}
                    radius={blk.radius_m}
                    pathOptions={{
                      color: isSelected ? 'var(--accent-flash)' : 'var(--primary)',
                      weight: isSelected ? 3 : 1.5,
                      fillOpacity: isSelected ? 0.2 : 0.07,
                    }}
                    eventHandlers={{
                      click: () => onSelectBlock(blk.id),
                    }}
                  >
                    <Tooltip direction="top">{blk.code} · {blk.label}</Tooltip>
                  </Circle>
                );
              })}

              {relevantAnchors.map((anc) => (
                <CircleMarker
                  key={anc.id}
                  center={[anc.latitude, anc.longitude]}
                  radius={6}
                  pathOptions={{
                    color: '#10B981',
                    fillColor: '#10B981',
                    fillOpacity: 0.9,
                  }}
                >
                  <Tooltip direction="top">Referencia: {anc.name}</Tooltip>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Haz clic sobre cualquier círculo para seleccionar esa cuadra y ver únicamente sus puntos de referencia cercanos.
          </p>
        </div>
      )}

      {/* Modal para crear / editar cuadra manual */}
      <Dialog
        open={blockDialogOpen}
        onClose={() => setBlockDialogOpen(false)}
        title={editingBlockId ? 'Editar Cuadra o Bloque' : 'Nueva Cuadra de Búsqueda'}
        subtitle={`Sector: ${activeSector?.name ?? 'Catia'}`}
      >
        <form onSubmit={handleSubmit(onSaveBlock)} className="space-y-3.5" noValidate>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                Código Corto
              </label>
              <input
                {...register('code')}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs text-foreground"
              />
              {errors.code && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {errors.code.message}
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                Radio (metros)
              </label>
              <input
                type="number"
                {...register('radius_m', { valueAsNumber: true })}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs text-foreground"
              />
              {errors.radius_m && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {errors.radius_m.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Nombre o Calle de Referencia
            </label>
            <input
              {...register('label')}
              placeholder="Ej: Av. Sucre frente a Metro Pérez Bonalde"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
            />
            {errors.label && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.label.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                Latitud Centro
              </label>
              <input
                type="number"
                step="0.0001"
                {...register('center_lat', { valueAsNumber: true })}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs text-foreground"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                Longitud Centro
              </label>
              <input
                type="number"
                step="0.0001"
                {...register('center_lng', { valueAsNumber: true })}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs text-foreground"
              />
            </div>
          </div>

          {/* Punto de referencia escrito + pin en el mapa (se guarda como referencia de la cuadra) */}
          <div className="space-y-2.5 rounded-xl border border-border-subtle bg-background-elevated p-3">
            <div className="flex items-center gap-1.5 text-xs font-black text-foreground uppercase">
              <MapPinned className="h-4 w-4 text-success" />
              Punto de referencia de la cuadra
            </div>

            <input
              type="text"
              value={blockRefName}
              onChange={(e) => setBlockRefName(e.target.value)}
              aria-label="Punto de referencia escrito"
              placeholder="Ej: Frente a la Panadería Plaza Sucre / Esquina del Banesco"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setBlockPickMode('center')}
                className={`h-8 cursor-pointer rounded-lg border px-2.5 text-[11px] font-extrabold ${
                  blockPickMode === 'center'
                    ? 'border-border bg-primary text-primary-foreground'
                    : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                }`}
              >
                Mover centro del círculo
              </button>
              <button
                type="button"
                onClick={() => setBlockPickMode('pin')}
                className={`h-8 cursor-pointer rounded-lg border px-2.5 text-[11px] font-extrabold ${
                  blockPickMode === 'pin'
                    ? 'border-border bg-success text-success-foreground'
                    : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                }`}
              >
                Marcar pin de referencia
              </button>
              {blockRefPin && (
                <span className="font-mono text-[11px] font-bold text-success">
                  Pin: {blockRefPin[0].toFixed(5)}, {blockRefPin[1].toFixed(5)}
                </span>
              )}
            </div>

            {activeSector && (
              <ReferenceMap
                center={[
                  Number.isFinite(modalCenterLat) ? modalCenterLat : activeSector.center_lat,
                  Number.isFinite(modalCenterLng) ? modalCenterLng : activeSector.center_lng,
                ]}
                circle={{ lat: modalCenterLat, lng: modalCenterLng, radius: modalRadiusM }}
                pin={blockRefPin}
                onMapClick={(lat, lng) => {
                  if (blockPickMode === 'pin') {
                    setBlockRefPin([lat, lng]);
                  } else {
                    setValue('center_lat', lat);
                    setValue('center_lng', lng);
                  }
                }}
              />
            )}

            <p className="text-[11px] text-muted-foreground">
              Si no marcas el pin, la referencia se guarda en el centro de la cuadra.
            </p>

            <SavedLandmarksList
              landmarks={blockLandmarks}
              onDelete={(a) => void handleDeleteLandmark(a)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setBlockDialogOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={isSubmitting}>
              Guardar cuadra
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal de punto de referencia del sector (texto + pin) */}
      <Dialog
        open={sectorRefOpen}
        onClose={() => setSectorRefOpen(false)}
        title="Referencia del Sector"
        subtitle={`Sector: ${activeSector?.name ?? ''}`}
      >
        <div className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Punto de referencia escrito
            </label>
            <input
              type="text"
              value={sectorRefName}
              onChange={(e) => setSectorRefName(e.target.value)}
              aria-label="Referencia escrita del sector"
              placeholder="Ej: Plaza principal del sector / Frente al Metro"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          {activeSector && (
            <ReferenceMap
              center={[activeSector.center_lat, activeSector.center_lng]}
              pin={sectorRefPin}
              onMapClick={(lat, lng) => setSectorRefPin([lat, lng])}
            />
          )}

          <p className="text-[11px] text-muted-foreground">
            Haz clic en el mapa para marcar el pin. Si no lo marcas, se guarda en el centro del sector.
            {sectorRefPin && (
              <span className="ml-1 font-mono font-bold text-success">
                Pin: {sectorRefPin[0].toFixed(5)}, {sectorRefPin[1].toFixed(5)}
              </span>
            )}
          </p>

          <SavedLandmarksList
            landmarks={sectorLandmarks}
            onDelete={(a) => void handleDeleteLandmark(a)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setSectorRefOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={!sectorRefName.trim() || upsertAnchor.isPending}
              onClick={() => void handleSaveSectorReference()}
            >
              Guardar referencia
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
