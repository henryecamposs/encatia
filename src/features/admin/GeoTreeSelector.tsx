import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Rectangle,
  TileLayer,
  Tooltip,
  useMapEvents,
} from 'react-leaflet';
import {
  ArrowRightLeft,
  ChevronRight,
  Crosshair,
  Grid,
  Layers,
  Lock,
  Map as MapIcon,
  MapPin,
  MapPinned,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { verifyMasterPin } from '@/domain/constants';
import {
  buildSquare100x100Bounds,
  buildSquareBounds,
  computeBoundsRadiusMeters,
  computeEffectiveSearchRadius,
  findAnchorInsideBounds,
  generateSectorGridBlocks,
  haversineMeters,
  isCoordinateWithinRadius,
} from '@/domain/geo-scanner';
import {
  geoBlockFormSchema,
  geoSectorFormSchema,
  type GeoBlockFormValues,
  type GeoSectorFormValues,
} from '@/domain/schemas';
import type {
  Business,
  GeoAnchor,
  GeoBlock,
  GeoSector,
  GeoState,
  RawBusiness,
  ZoneBounds,
  ZoneConfig,
} from '@/domain/types';
import {
  useDeleteGeoAnchorMutation,
  useDeleteGeoBlockMutation,
  useDeleteGeoSectorMutation,
  useGenerateSectorBlocksMutation,
  useUpsertGeoAnchorMutation,
  useUpsertGeoBlockMutation,
  useUpsertGeoSectorMutation,
} from '@/data/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { PasswordInput } from '@/components/ui/PasswordInput';

interface GeoTreeSelectorProps {
  states: GeoState[];
  zones: ZoneConfig[];
  sectors: GeoSector[];
  blocks: GeoBlock[];
  anchors: GeoAnchor[];
  businesses?: Business[];
  rawBusinesses?: RawBusiness[];
  selectedStateId: string;
  selectedZoneId: string;
  selectedSectorId: string;
  selectedBlockId: string; // 'all' o GeoBlock.id
  onSelectState: (stateId: string) => void;
  onSelectZone: (zoneId: string) => void;
  onSelectSector: (sectorId: string) => void;
  onSelectBlock: (blockId: string) => void;
  onOpenRubroScan?: () => void;
  onToast?: (msg: string) => void;
}

function toSectorSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function resolveSectorNameAtCoords(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=17&accept-language=es`,
      { headers: { Accept: 'application/json' } },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        name?: string;
        address?: Record<string, string | undefined>;
      };
      const addr = data.address ?? {};
      const candidate =
        addr.neighbourhood ??
        addr.suburb ??
        addr.quarter ??
        addr.residential ??
        addr.hamlet ??
        addr.road ??
        data.name;
      if (candidate && candidate.trim()) {
        return candidate.trim();
      }
    }
  } catch {
    // Fallback to coordinate label when offline or rate-limited
  }
  return `Sector ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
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

interface PendingLandmarkDraft {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

interface MapLocalPlace {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

function createSectorCornerIcon(label: string) {
  return L.divIcon({
    className: 'encatia-sector-corner-handle',
    html: `<div style="width:22px;height:22px;border-radius:6px;background:#10B981;color:#FFFFFF;border:2px solid #121417;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.35);cursor:grab;">${label}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function SectorFenceEvents({
  twoClickMode,
  onFirstCorner,
  onCompleteFence,
  onDoubleClickCenter,
}: {
  twoClickMode: boolean;
  onFirstCorner: (coords: LatLngTuple | null) => void;
  onCompleteFence: (bounds: ZoneBounds) => void;
  onDoubleClickCenter: (lat: number, lng: number) => void;
}) {
  const [first, setFirst] = useState<LatLngTuple | null>(null);

  useEffect(() => {
    if (!twoClickMode) setFirst(null);
  }, [twoClickMode]);

  useMapEvents({
    click(e) {
      if (!twoClickMode) return;
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      if (!first) {
        setFirst([lat, lng]);
        onFirstCorner([lat, lng]);
      } else {
        onCompleteFence({
          north: Number(Math.max(first[0], lat).toFixed(6)),
          south: Number(Math.min(first[0], lat).toFixed(6)),
          east: Number(Math.max(first[1], lng).toFixed(6)),
          west: Number(Math.min(first[1], lng).toFixed(6)),
        });
        setFirst(null);
        onFirstCorner(null);
      }
    },
    dblclick(e) {
      onDoubleClickCenter(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6)),
      );
    },
  });

  return null;
}

function buildGridGuideLines(
  bounds: ZoneBounds,
  stepMeters: number,
  maxLinesPerAxis = 80,
): LatLngTuple[][] {
  if (!bounds || stepMeters <= 0) return [];
  const midLatRad = (((bounds.north + bounds.south) / 2) * Math.PI) / 180;
  const latStep = stepMeters / 110_574;
  const lngStep = stepMeters / (111_320 * Math.max(0.25, Math.cos(midLatRad)));
  if (latStep <= 0 || lngStep <= 0) return [];

  const lines: LatLngTuple[][] = [];
  let countLat = 0;
  for (
    let lat = bounds.south + latStep;
    lat < bounds.north && countLat < maxLinesPerAxis;
    lat += latStep, countLat += 1
  ) {
    const roundedLat = Number(lat.toFixed(6));
    lines.push([
      [roundedLat, bounds.west],
      [roundedLat, bounds.east],
    ]);
  }

  let countLng = 0;
  for (
    let lng = bounds.west + lngStep;
    lng < bounds.east && countLng < maxLinesPerAxis;
    lng += lngStep, countLng += 1
  ) {
    const roundedLng = Number(lng.toFixed(6));
    lines.push([
      [bounds.south, roundedLng],
      [bounds.north, roundedLng],
    ]);
  }
  return lines;
}

function ReferenceGridOverlay({
  bounds,
  stepMeters,
  color,
  keyPrefix,
}: {
  bounds: ZoneBounds;
  stepMeters: number;
  color: string;
  keyPrefix: string;
}) {
  const lines = useMemo(() => buildGridGuideLines(bounds, stepMeters), [bounds, stepMeters]);
  return (
    <>
      {lines.map((positions, idx) => (
        <Polyline
          key={`${keyPrefix}-${idx}`}
          positions={positions}
          interactive={false}
          pathOptions={{
            color,
            weight: 1,
            opacity: 0.65,
            dashArray: '3 5',
          }}
        />
      ))}
    </>
  );
}

function SectorFenceMap({
  center,
  bounds,
  zoneBounds,
  zoneName,
  ghostSectors,
  twoClickMode,
  onBoundsChange,
  onCenterDoubleClick,
}: {
  center: LatLngTuple;
  bounds: ZoneBounds;
  zoneBounds?: ZoneBounds | null;
  zoneName?: string;
  ghostSectors: GeoSector[];
  twoClickMode: boolean;
  onBoundsChange: (next: ZoneBounds) => void;
  onCenterDoubleClick: (lat: number, lng: number) => void;
}) {
  const [firstCorner, setFirstCorner] = useState<LatLngTuple | null>(null);
  const nwIcon = useMemo(() => createSectorCornerIcon('NO'), []);
  const seIcon = useMemo(() => createSectorCornerIcon('SE'), []);
  const firstIcon = useMemo(() => createSectorCornerIcon('1'), []);

  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return null;

  return (
    <div className="h-[300px] w-full overflow-hidden rounded-xl border-2 border-border">
      <MapContainer
        center={center}
        zoom={15}
        scrollWheelZoom
        doubleClickZoom={false}
        className="h-full w-full"
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <SectorFenceEvents
          twoClickMode={twoClickMode}
          onFirstCorner={setFirstCorner}
          onCompleteFence={onBoundsChange}
          onDoubleClickCenter={onCenterDoubleClick}
        />

        {/* Límites de la zona activa como referencia + cuadrícula guía 500m x 500m */}
        {zoneBounds && (
          <>
            <Rectangle
              bounds={[
                [zoneBounds.south, zoneBounds.west],
                [zoneBounds.north, zoneBounds.east],
              ]}
              pathOptions={{
                color: '#7C3AED',
                weight: 2,
                dashArray: '8 5',
                fillColor: '#7C3AED',
                fillOpacity: 0.03,
              }}
            >
              <Tooltip direction="top">Límites de la zona: {zoneName ?? 'Zona'}</Tooltip>
            </Rectangle>
            <ReferenceGridOverlay
              bounds={zoneBounds}
              stepMeters={500}
              color="#7C3AED"
              keyPrefix="zone-grid-500"
            />
          </>
        )}

        {/* Resto de sectores de la zona en modo fantasma (celeste) */}
        {ghostSectors.map((sec) =>
          sec.bounds ? (
            <Rectangle
              key={`sector-modal-ghost-${sec.id}`}
              bounds={[
                [sec.bounds.south, sec.bounds.west],
                [sec.bounds.north, sec.bounds.east],
              ]}
              pathOptions={{
                color: '#0284C7',
                weight: 1.5,
                dashArray: '5 4',
                fillColor: '#0284C7',
                fillOpacity: 0.08,
              }}
            >
              <Tooltip direction="top">Sector existente: {sec.name}</Tooltip>
            </Rectangle>
          ) : null,
        )}

        {/* Área actual del sector */}
        <Rectangle
          bounds={[
            [bounds.south, bounds.west],
            [bounds.north, bounds.east],
          ]}
          pathOptions={{
            color: '#10B981',
            weight: 2.5,
            fillColor: '#10B981',
            fillOpacity: 0.14,
          }}
        />

        {/* Esquina Noroeste arrastrable */}
        <Marker
          position={[bounds.north, bounds.west]}
          icon={nwIcon}
          draggable
          eventHandlers={{
            dragend(e) {
              const pos = e.target.getLatLng();
              onBoundsChange({
                north: Number(Math.max(pos.lat, bounds.south).toFixed(6)),
                south: Number(Math.min(pos.lat, bounds.south).toFixed(6)),
                east: Number(Math.max(bounds.east, pos.lng).toFixed(6)),
                west: Number(Math.min(bounds.east, pos.lng).toFixed(6)),
              });
            },
          }}
        />

        {/* Esquina Sureste arrastrable */}
        <Marker
          position={[bounds.south, bounds.east]}
          icon={seIcon}
          draggable
          eventHandlers={{
            dragend(e) {
              const pos = e.target.getLatLng();
              onBoundsChange({
                north: Number(Math.max(bounds.north, pos.lat).toFixed(6)),
                south: Number(Math.min(bounds.north, pos.lat).toFixed(6)),
                east: Number(Math.max(pos.lng, bounds.west).toFixed(6)),
                west: Number(Math.min(pos.lng, bounds.west).toFixed(6)),
              });
            },
          }}
        />

        {/* Pin central (doble clic) */}
        <CircleMarker
          center={center}
          radius={7}
          pathOptions={{ color: '#121417', weight: 2, fillColor: '#FF5C33', fillOpacity: 1 }}
        >
          <Tooltip direction="top">Centro del sector (doble clic para mover)</Tooltip>
        </CircleMarker>

        {twoClickMode && firstCorner && (
          <Marker position={firstCorner} icon={firstIcon} />
        )}
      </MapContainer>
    </div>
  );
}

/**
 * Mapa compacto reutilizable para sectores y cuadras: muestra área del sector, círculo de cuadra,
 * locales comerciales (nombre visible solo al pasar el mouse; clic coloca su nombre en el input)
 * y referencias existentes/pendientes.
 */
function ReferenceMap({
  center,
  activeZone,
  sectorBounds,
  sectorGridMeters,
  ghostZones = [],
  ghostSectors = [],
  ghostBlocks = [],
  circle,
  pin,
  existingAnchors = [],
  pendingLandmarks = [],
  localPlaces = [],
  onMapClick,
  onSelectAnchor,
  onSelectLocalPlace,
  heightClass = 'h-52',
}: {
  center: LatLngTuple;
  activeZone?: ZoneConfig | null;
  sectorBounds?: ZoneBounds | null;
  sectorGridMeters?: number;
  ghostZones?: ZoneConfig[];
  ghostSectors?: GeoSector[];
  ghostBlocks?: GeoBlock[];
  circle?: { lat: number; lng: number; radius: number } | null;
  pin: LatLngTuple | null;
  existingAnchors?: GeoAnchor[];
  pendingLandmarks?: PendingLandmarkDraft[];
  localPlaces?: MapLocalPlace[];
  onMapClick: (lat: number, lng: number) => void;
  onSelectAnchor?: (anchor: GeoAnchor) => void;
  onSelectLocalPlace?: (place: MapLocalPlace) => void;
  heightClass?: string;
}) {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return null;
  return (
    <div className={`${heightClass} w-full overflow-hidden rounded-xl border border-border`}>
      <MapContainer center={center} zoom={16} scrollWheelZoom className="h-full w-full">
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {/* Zona activa (borde destacado del dominio/subdominio actual) */}
        {activeZone?.bounds && (
          <Rectangle
            bounds={[
              [activeZone.bounds.south, activeZone.bounds.west],
              [activeZone.bounds.north, activeZone.bounds.east],
            ]}
            interactive={false}
            pathOptions={{
              color: '#F59E0B',
              weight: 3,
              fillColor: '#F59E0B',
              fillOpacity: 0.04,
            }}
          >
            <Tooltip direction="top">
              Zona activa ({activeZone.domain}): {activeZone.short_name}
            </Tooltip>
          </Rectangle>
        )}
        {/* Zonas vecinas en modo fantasma (violeta) */}
        {ghostZones.map((z) =>
          z.bounds ? (
            <Rectangle
              key={`ghost-zone-${z.id}`}
              bounds={[
                [z.bounds.south, z.bounds.west],
                [z.bounds.north, z.bounds.east],
              ]}
              pathOptions={{
                color: '#7C3AED',
                weight: 1.5,
                dashArray: '8 5',
                fillColor: '#7C3AED',
                fillOpacity: 0.05,
              }}
            >
              <Tooltip direction="top">Otra zona: {z.short_name}</Tooltip>
            </Rectangle>
          ) : null,
        )}
        {/* Sectores vecinos en modo fantasma (celeste) */}
        {ghostSectors.map((sec) =>
          sec.bounds ? (
            <Rectangle
              key={`ghost-sec-${sec.id}`}
              bounds={[
                [sec.bounds.south, sec.bounds.west],
                [sec.bounds.north, sec.bounds.east],
              ]}
              pathOptions={{
                color: '#0284C7',
                weight: 1.5,
                dashArray: '4 4',
                fillColor: '#0284C7',
                fillOpacity: 0.06,
              }}
            >
              <Tooltip direction="top">Otro sector: {sec.name}</Tooltip>
            </Rectangle>
          ) : null,
        )}
        {sectorBounds && (
          <>
            <Rectangle
              bounds={[
                [sectorBounds.south, sectorBounds.west],
                [sectorBounds.north, sectorBounds.east],
              ]}
              pathOptions={{
                color: '#10B981',
                weight: 2,
                fillColor: '#10B981',
                fillOpacity: 0.06,
              }}
            />
            {sectorGridMeters && sectorGridMeters > 0 && (
              <ReferenceGridOverlay
                bounds={sectorBounds}
                stepMeters={sectorGridMeters}
                color="#059669"
                keyPrefix="sector-grid"
              />
            )}
          </>
        )}
        {/* Otras cuadras 100x100 en modo fantasma para evitar solapamientos */}
        {ghostBlocks.map((blk) => {
          const sq = blk.bounds ?? buildSquare100x100Bounds(blk.center_lat, blk.center_lng);
          return (
            <Rectangle
              key={`ghost-blk-${blk.id}`}
              bounds={[
                [sq.south, sq.west],
                [sq.north, sq.east],
              ]}
              pathOptions={{
                color: '#475569',
                weight: 1.2,
                dashArray: '4 4',
                fillColor: '#64748B',
                fillOpacity: 0.09,
              }}
            >
              <Tooltip direction="top">
                {blk.code} · {blk.label} (cuadra existente)
              </Tooltip>
            </Rectangle>
          );
        })}
        {circle && Number.isFinite(circle.lat) && Number.isFinite(circle.lng) && (() => {
          const sq = buildSquareBounds(circle.lat, circle.lng, circle.radius);
          return (
            <Rectangle
              bounds={[
                [sq.south, sq.west],
                [sq.north, sq.east],
              ]}
              pathOptions={{
                color: '#FF5C33',
                weight: 2.5,
                fillColor: '#FF5C33',
                fillOpacity: 0.2,
              }}
            />
          );
        })()}
        {localPlaces.map((place) => (
          <CircleMarker
            key={`map-local-${place.id}`}
            center={[place.latitude, place.longitude]}
            radius={6}
            pathOptions={{ color: '#121417', weight: 1.5, fillColor: '#FF5C33', fillOpacity: 0.92 }}
            eventHandlers={{
              click: (e) => {
                e.originalEvent?.stopPropagation?.();
                onSelectLocalPlace?.(place);
              },
            }}
          >
            <Tooltip direction="top">{place.name}</Tooltip>
          </CircleMarker>
        ))}
        {existingAnchors.map((anc) => (
          <CircleMarker
            key={`map-anc-${anc.id}`}
            center={[anc.latitude, anc.longitude]}
            radius={6}
            pathOptions={{ color: '#121417', weight: 1.5, fillColor: '#FFB800', fillOpacity: 0.9 }}
            eventHandlers={{
              click: (e) => {
                e.originalEvent?.stopPropagation?.();
                onSelectAnchor?.(anc);
              },
            }}
          >
            <Tooltip direction="top">Referencia: {anc.name}</Tooltip>
          </CircleMarker>
        ))}
        {pendingLandmarks.map((item) => (
          <CircleMarker
            key={`map-pend-${item.id}`}
            center={[item.latitude, item.longitude]}
            radius={7}
            pathOptions={{ color: '#121417', weight: 2, fillColor: '#3B82F6', fillOpacity: 0.95 }}
          >
            <Tooltip direction="top">Por guardar: {item.name}</Tooltip>
          </CircleMarker>
        ))}
        {pin && (
          <CircleMarker
            center={pin}
            radius={8}
            pathOptions={{ color: '#121417', weight: 2, fillColor: '#10B981', fillOpacity: 1 }}
          >
            <Tooltip direction="top" permanent>
              Punto de referencia activo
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
  businesses = [],
  rawBusinesses = [],
  selectedStateId,
  selectedZoneId,
  selectedSectorId,
  selectedBlockId,
  onSelectState,
  onSelectZone,
  onSelectSector,
  onSelectBlock,
  onOpenRubroScan,
  onToast,
}: GeoTreeSelectorProps) {
  const [showMap, setShowMap] = useState(false);
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);

  // Punto de referencia (texto + pin + múltiples en lote) para cuadras
  const [blockRefEnabled, setBlockRefEnabled] = useState(true);
  const [blockRefName, setBlockRefName] = useState('');
  const [blockRefPin, setBlockRefPin] = useState<LatLngTuple | null>(null);
  const [blockPendingRefs, setBlockPendingRefs] = useState<PendingLandmarkDraft[]>([]);
  const [blockPickMode, setBlockPickMode] = useState<'center' | 'pin'>('center');

  // Punto de referencia (texto + pin + múltiples en lote + reubicación en mapa) para sectores
  const [sectorRefOpen, setSectorRefOpen] = useState(false);
  const [sectorRefName, setSectorRefName] = useState('');
  const [sectorRefPin, setSectorRefPin] = useState<LatLngTuple | null>(null);
  const [sectorPendingRefs, setSectorPendingRefs] = useState<PendingLandmarkDraft[]>([]);
  const [sectorActiveAnchor, setSectorActiveAnchor] = useState<GeoAnchor | null>(null);
  const [sectorRelocateMode, setSectorRelocateMode] = useState(false);

  // Modal previsualización Dividir en cuadras (tamaño seleccionable, por defecto 100m × 100m)
  const [splitDialogOpen, setSplitDialogOpen] = useState(false);
  const [splitStepMeters, setSplitStepMeters] = useState<number>(100);
  const [excludedSplitCodes, setExcludedSplitCodes] = useState<string[]>([]);

  const generateBlocks = useGenerateSectorBlocksMutation();
  const upsertBlock = useUpsertGeoBlockMutation();
  const deleteBlock = useDeleteGeoBlockMutation();
  const upsertSector = useUpsertGeoSectorMutation();
  const deleteSector = useDeleteGeoSectorMutation();
  const upsertAnchor = useUpsertGeoAnchorMutation();
  const deleteAnchor = useDeleteGeoAnchorMutation();

  const [sectorEditOpen, setSectorEditOpen] = useState(false);
  const [editingSector, setEditingSector] = useState<GeoSector | null>(null);
  const [sectorCenterDraft, setSectorCenterDraft] = useState<LatLngTuple>([10.5125, -66.9462]);
  const [sectorBoundsDraft, setSectorBoundsDraft] = useState<ZoneBounds | null>(null);
  const [twoClickSectorMode, setTwoClickSectorMode] = useState(false);
  const [pendingDeleteTarget, setPendingDeleteTarget] = useState<
    { kind: 'sector'; sector: GeoSector } | { kind: 'block'; block: GeoBlock } | null
  >(null);
  const [masterPinInput, setMasterPinInput] = useState('');
  const [masterPinError, setMasterPinError] = useState('');
  const [isDeletingWithPin, setIsDeletingWithPin] = useState(false);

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

  // Locales comerciales / prospectos con coordenadas válidas dentro del área activa (cuadra o sector + 50m)
  const activeSearchArea = useMemo(() => {
    if (activeBlock) {
      return {
        lat: activeBlock.center_lat,
        lng: activeBlock.center_lng,
        requestedRadius: activeBlock.radius_m || 100,
        effectiveRadius: computeEffectiveSearchRadius(activeBlock.radius_m || 100),
      };
    }
    if (activeSector) {
      const baseRadius = computeBoundsRadiusMeters(
        activeSector.bounds,
        activeSector.center_lat,
        activeSector.center_lng,
        400,
      );
      return {
        lat: activeSector.center_lat,
        lng: activeSector.center_lng,
        requestedRadius: baseRadius,
        effectiveRadius: computeEffectiveSearchRadius(baseRadius),
      };
    }
    return null;
  }, [activeBlock, activeSector]);

  const mapLocalPlaces = useMemo<MapLocalPlace[]>(() => {
    const items: MapLocalPlace[] = [];
    const seenIds = new Set<string>();
    const activeZoneId = activeZone?.id ?? selectedZoneId;

    const pushIfInArea = (id: string, name: string, lat?: number | null, lng?: number | null) => {
      if (typeof lat !== 'number' || typeof lng !== 'number') return;
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return;
      if (seenIds.has(id)) return;
      if (
        activeSearchArea &&
        !isCoordinateWithinRadius(
          activeSearchArea.lat,
          activeSearchArea.lng,
          lat,
          lng,
          activeSearchArea.effectiveRadius,
        ).valid
      ) {
        return;
      }
      seenIds.add(id);
      items.push({ id, name, latitude: lat, longitude: lng });
    };

    for (const b of businesses) {
      if ((b.zone_id ?? 'zone-catia') !== activeZoneId) continue;
      pushIfInArea(`biz:${b.id}`, b.name, b.latitude, b.longitude);
    }
    for (const r of rawBusinesses) {
      if (r.zone_id !== activeZoneId) continue;
      if (r.migrated_business_id && seenIds.has(`biz:${r.migrated_business_id}`)) continue;
      pushIfInArea(`raw:${r.id}`, r.name, r.latitude, r.longitude);
    }
    return items;
  }, [rawBusinesses, businesses, activeZone?.id, selectedZoneId, activeSearchArea]);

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
  const previewSideMeters = Number.isFinite(modalRadiusM)
    ? Math.min(1000, Math.max(50, Math.round(modalRadiusM)))
    : 100;

  const sectorForm = useForm<GeoSectorFormValues>({
    resolver: zodResolver(geoSectorFormSchema),
    defaultValues: {
      name: '',
      short_label: '',
      slug: '',
      is_active: true,
    },
  });

  const [resolvingSectorName, setResolvingSectorName] = useState(false);
  const watchedSectorSlug = sectorForm.watch('slug');
  const sectorSlugPreview = toSectorSlug(watchedSectorSlug || 'nuevo-sector') || 'nuevo-sector';
  const sectorDomainPreview = activeZone
    ? `https://${activeZone.domain}/zona/${activeZone.slug}/sector/${sectorSlugPreview}`
    : `https://esmasbarato.com/sector/${sectorSlugPreview}`;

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
    setBlockRefEnabled(true);
    setBlockRefName('');
    setBlockRefPin(null);
    setBlockPendingRefs([]);
    setBlockPickMode('center');
  };

  const handleAddBlockPendingRef = () => {
    const clean = blockRefName.trim();
    if (!clean) return;
    const fallbackLat = Number.isFinite(modalCenterLat)
      ? modalCenterLat
      : (activeSector?.center_lat ?? 10.5119);
    const fallbackLng = Number.isFinite(modalCenterLng)
      ? modalCenterLng
      : (activeSector?.center_lng ?? -66.9445);
    const [lat, lng] = blockRefPin ?? [fallbackLat, fallbackLng];
    setBlockPendingRefs((prev) => [
      ...prev,
      {
        id: `pend-blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        name: clean,
        latitude: lat,
        longitude: lng,
      },
    ]);
    setBlockRefName('');
    setBlockRefPin(null);
    setBlockPickMode('pin');
  };

  const handleAddSectorPendingRef = () => {
    const clean = sectorRefName.trim();
    if (!clean || !activeSector) return;
    const [lat, lng] = sectorRefPin ?? [activeSector.center_lat, activeSector.center_lng];
    setSectorPendingRefs((prev) => [
      ...prev,
      {
        id: `pend-sec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        name: clean,
        latitude: lat,
        longitude: lng,
      },
    ]);
    setSectorRefName('');
    setSectorRefPin(null);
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

  const handleDeleteBlock = (blk: GeoBlock) => {
    setMasterPinInput('');
    setMasterPinError('');
    setPendingDeleteTarget({ kind: 'block', block: blk });
  };

  const openNewSector = () => {
    if (!activeZone) return;
    const lat = activeZone.center_lat;
    const lng = activeZone.center_lng;
    setEditingSector(null);
    setSectorCenterDraft([lat, lng]);
    setSectorBoundsDraft({
      north: Number((lat + 0.0025).toFixed(6)),
      south: Number((lat - 0.0025).toFixed(6)),
      east: Number((lng + 0.0025).toFixed(6)),
      west: Number((lng - 0.0025).toFixed(6)),
    });
    setTwoClickSectorMode(false);
    sectorForm.reset({
      name: '',
      short_label: '',
      slug: '',
      is_active: true,
    });
    setSectorEditOpen(true);
  };

  const openEditSector = (sec: GeoSector) => {
    setEditingSector(sec);
    setSectorCenterDraft([sec.center_lat, sec.center_lng]);
    setSectorBoundsDraft(
      sec.bounds ?? {
        north: Number((sec.center_lat + 0.0025).toFixed(6)),
        south: Number((sec.center_lat - 0.0025).toFixed(6)),
        east: Number((sec.center_lng + 0.0025).toFixed(6)),
        west: Number((sec.center_lng - 0.0025).toFixed(6)),
      },
    );
    setTwoClickSectorMode(false);
    sectorForm.reset({
      name: sec.name,
      short_label: sec.short_label,
      slug: sec.slug,
      is_active: sec.is_active,
    });
    setSectorEditOpen(true);
  };

  const onSaveSector = async (values: GeoSectorFormValues) => {
    if (!activeZone) return;
    const cleanSlug = values.slug.trim().toLowerCase();
    const resolvedBounds = sectorBoundsDraft ?? {
      north: Number((sectorCenterDraft[0] + 0.0025).toFixed(6)),
      south: Number((sectorCenterDraft[0] - 0.0025).toFixed(6)),
      east: Number((sectorCenterDraft[1] + 0.0025).toFixed(6)),
      west: Number((sectorCenterDraft[1] - 0.0025).toFixed(6)),
    };
    try {
      const saved = await upsertSector.mutateAsync({
        ...editingSector,
        id: editingSector?.id ?? `sec-${activeZone.slug}-${cleanSlug}`,
        zone_id: editingSector?.zone_id ?? activeZone.id,
        name: values.name.trim(),
        short_label: values.short_label.trim(),
        slug: cleanSlug,
        is_active: values.is_active,
        center_lat: sectorCenterDraft[0],
        center_lng: sectorCenterDraft[1],
        bounds: resolvedBounds,
      });
      setSectorEditOpen(false);
      onSelectSector(saved.id);
      onToast?.(
        editingSector
          ? `Sector "${saved.name}" actualizado.`
          : `Sector "${saved.name}" creado en ${activeZone.short_name}.`,
      );
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'No se pudo guardar el sector.');
    }
  };

  const handleDeleteSector = (sec: GeoSector) => {
    setMasterPinInput('');
    setMasterPinError('');
    setPendingDeleteTarget({ kind: 'sector', sector: sec });
  };

  const handleConfirmDeleteWithMasterPin = async () => {
    if (!pendingDeleteTarget) return;
    if (!verifyMasterPin(masterPinInput)) {
      setMasterPinError('PIN maestro incorrecto. Verifica la clave configurada en .env.');
      return;
    }

    setIsDeletingWithPin(true);
    setMasterPinError('');
    try {
      if (pendingDeleteTarget.kind === 'block') {
        const blk = pendingDeleteTarget.block;
        await deleteBlock.mutateAsync(blk.id);
        onSelectBlock('all');
        onToast?.(`Cuadra / bloque "${blk.label}" eliminado del sector.`);
      } else {
        const sec = pendingDeleteTarget.sector;
        await deleteSector.mutateAsync(sec.id);
        const remaining = zoneSectors.filter((s) => s.id !== sec.id);
        onSelectSector(remaining[0]?.id ?? '');
        onSelectBlock('all');
        onToast?.(`Sector "${sec.name}" eliminado junto con sus bloques asociados.`);
      }
      setPendingDeleteTarget(null);
      setMasterPinInput('');
    } catch (err) {
      setMasterPinError(err instanceof Error ? err.message : 'No se pudo completar la eliminación.');
    } finally {
      setIsDeletingWithPin(false);
    }
  };

  const handleDeleteLandmark = async (anchor: GeoAnchor) => {
    await deleteAnchor.mutateAsync(anchor.id);
    onToast?.(`Referencia "${anchor.name}" eliminada.`);
  };

  const openSectorReference = () => {
    setSectorRefName('');
    setSectorRefPin(null);
    setSectorPendingRefs([]);
    setSectorActiveAnchor(null);
    setSectorRelocateMode(false);
    setSectorRefOpen(true);
  };

  const handleRelocateSectorAnchorOnMap = async (lat: number, lng: number) => {
    if (!sectorActiveAnchor || !activeZone) return;
    const updated = await upsertAnchor.mutateAsync({
      id: sectorActiveAnchor.id,
      state_id: sectorActiveAnchor.state_id ?? activeZone.state_id,
      zone_id: sectorActiveAnchor.zone_id || activeZone.id,
      sector_id: sectorActiveAnchor.sector_id ?? activeSector?.id,
      block_id: sectorActiveAnchor.block_id,
      sector_slug: sectorActiveAnchor.sector_slug ?? activeSector?.slug,
      name: sectorActiveAnchor.name,
      anchor_type: sectorActiveAnchor.anchor_type,
      address_short: sectorActiveAnchor.address_short,
      latitude: lat,
      longitude: lng,
      is_active: true,
    });
    setSectorActiveAnchor(updated);
    setSectorRefPin([lat, lng]);
    setSectorRelocateMode(false);
    onToast?.(
      `Referencia "${updated.name}" reubicada a (${lat.toFixed(5)}, ${lng.toFixed(5)}).`,
    );
  };

  const handleSaveSectorReference = async () => {
    if (!activeSector || !activeZone) return;
    const itemsToSave: PendingLandmarkDraft[] = [...sectorPendingRefs];
    const currentName = sectorRefName.trim();
    if (currentName) {
      const [refLat, refLng] = sectorRefPin ?? [activeSector.center_lat, activeSector.center_lng];
      itemsToSave.push({
        id: `pend-sec-last`,
        name: currentName,
        latitude: refLat,
        longitude: refLng,
      });
    }
    if (itemsToSave.length === 0) return;

    for (const item of itemsToSave) {
      await upsertAnchor.mutateAsync({
        state_id: activeZone.state_id,
        zone_id: activeZone.id,
        sector_id: activeSector.id,
        sector_slug: activeSector.slug,
        name: item.name,
        anchor_type: 'LANDMARK',
        address_short: activeSector.name,
        latitude: item.latitude,
        longitude: item.longitude,
        is_active: true,
      });
    }
    setSectorPendingRefs([]);
    setSectorRefName('');
    setSectorRefPin(null);
    setSectorRefOpen(false);
    onToast?.(
      itemsToSave.length === 1
        ? `Referencia "${itemsToSave[0]!.name}" guardada en el sector ${activeSector.name}.`
        : `${itemsToSave.length} referencias guardadas en el sector ${activeSector.name}.`,
    );
  };

  const onSaveBlock = async (values: GeoBlockFormValues) => {
    if (!activeSector || !activeZone) return;
    try {
      const sideMeters = Number.isFinite(values.radius_m)
        ? Math.min(1000, Math.max(50, Math.round(values.radius_m)))
        : 100;
      const squareBounds = buildSquareBounds(values.center_lat, values.center_lng, sideMeters);
      const upperCode = values.code.toUpperCase();
      const insideAnchor = findAnchorInsideBounds(squareBounds, anchors);
      const resolvedLabel =
        values.label.trim() ||
        (insideAnchor
          ? `${upperCode} · ${insideAnchor.name}`
          : `Cuadra ${upperCode} · ${activeSector.short_label}`);
      const saved = await upsertBlock.mutateAsync({
        id: editingBlockId ?? undefined,
        sector_id: activeSector.id,
        zone_id: activeZone.id,
        code: upperCode,
        label: resolvedLabel,
        center_lat: values.center_lat,
        center_lng: values.center_lng,
        radius_m: sideMeters,
        bounds: squareBounds,
        is_manual: true,
        last_scanned_at: null,
      });
      onSelectBlock(saved.id);

      // Puntos de referencia escritos + pines (múltiples en lote) guardados como anclas de la cuadra
      const blockRefsToSave: PendingLandmarkDraft[] = blockRefEnabled ? [...blockPendingRefs] : [];
      const refName = blockRefEnabled ? blockRefName.trim() : '';
      if (refName) {
        const [refLat, refLng] = blockRefPin ?? [values.center_lat, values.center_lng];
        blockRefsToSave.push({
          id: 'pend-blk-last',
          name: refName,
          latitude: refLat,
          longitude: refLng,
        });
      }
      for (const item of blockRefsToSave) {
        await upsertAnchor.mutateAsync({
          state_id: activeZone.state_id,
          zone_id: activeZone.id,
          sector_id: activeSector.id,
          block_id: saved.id,
          sector_slug: activeSector.slug,
          name: item.name,
          anchor_type: 'LANDMARK',
          address_short: values.label,
          latitude: item.latitude,
          longitude: item.longitude,
          is_active: true,
        });
      }
      resetBlockReference();

      setBlockDialogOpen(false);
      onToast?.(
        `Cuadra "${saved.label}" guardada en ${activeSector.name}${
          blockRefsToSave.length === 1
            ? ` con referencia "${blockRefsToSave[0]!.name}"`
            : blockRefsToSave.length > 1
              ? ` con ${blockRefsToSave.length} referencias`
              : ''
        }.`,
      );
    } catch (err) {
      setError('code', {
        message: err instanceof Error ? err.message : 'No se pudo guardar el bloque.',
      });
    }
  };

  const existingBlockCodes = useMemo(
    () => new Set(sectorBlocks.map((b) => b.code)),
    [sectorBlocks],
  );

  const proposedSplitBlocks = useMemo(() => {
    if (!activeSector || !splitDialogOpen) return [];
    return generateSectorGridBlocks(activeSector, splitStepMeters, anchors).filter(
      (b) => !existingBlockCodes.has(b.code),
    );
  }, [activeSector, splitDialogOpen, splitStepMeters, anchors, existingBlockCodes]);

  const includedSplitBlocks = useMemo(() => {
    const excludedSet = new Set(excludedSplitCodes);
    return proposedSplitBlocks.filter((b) => !excludedSet.has(b.code));
  }, [proposedSplitBlocks, excludedSplitCodes]);

  const handleOpenSplitPreview = () => {
    if (!activeSector) return;
    setExcludedSplitCodes([]);
    setSplitDialogOpen(true);
  };

  const handleConfirmSplitBlocks = async () => {
    if (!activeSector) return;
    const allExcluded = Array.from(new Set(excludedSplitCodes));
    const updated = await generateBlocks.mutateAsync({
      sectorId: activeSector.id,
      stepMeters: splitStepMeters,
      excludeCodes: allExcluded,
    });
    setSplitDialogOpen(false);
    onToast?.(
      `Cuadras de ${splitStepMeters}m × ${splitStepMeters}m actualizadas para ${activeSector.name}: ${includedSplitBlocks.length} nuevas agregadas (${updated.length} bloques en total).`,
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
            onClick={handleOpenSplitPreview}
            disabled={!activeSector || generateBlocks.isPending}
          >
            <Grid className="h-3.5 w-3.5" />
            {generateBlocks.isPending ? 'Generando...' : 'Dividir en cuadras'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openNewSector}
            disabled={!activeZone}
          >
            <Plus className="h-3.5 w-3.5" />
            Nuevo sector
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
          {onOpenRubroScan && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onOpenRubroScan}
              disabled={!activeSector}
            >
              <Crosshair className="h-3.5 w-3.5" />
              Escanear por rubro
            </Button>
          )}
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
          <div className="flex w-full max-w-full min-w-0 items-center gap-1.5">
            <select
              id="tree-sector-select"
              aria-label="Seleccionar Sector"
              value={activeSector?.id ?? ''}
              onChange={(e) => onSelectSector(e.target.value)}
              className="h-10 min-w-0 flex-1 truncate rounded-xl border-2 border-border bg-card px-3 pr-7 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
            >
              {zoneSectors.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.name}
                </option>
              ))}
            </select>
            {activeSector && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEditSector(activeSector)}
                  title={`Editar sector ${activeSector.name}`}
                  aria-label="Editar sector seleccionado"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border-2 border-border bg-card text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleDeleteSector(activeSector);
                  }}
                  title={`Eliminar sector ${activeSector.name} (requiere PIN maestro)`}
                  aria-label="Eliminar sector seleccionado"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border-2 border-border bg-card text-accent-flash transition-colors hover:bg-accent-flash hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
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
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleDeleteBlock(activeBlock);
                  }}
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

        <div className="flex flex-wrap items-center gap-2">
          {activeBlock ? (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-primary">
              <MapPin className="h-3.5 w-3.5" />
              Cuadro {activeBlock.radius_m}m × {activeBlock.radius_m}m · Búsqueda máx.{' '}
              {computeEffectiveSearchRadius(activeBlock.radius_m)}m ·{' '}
              {activeBlock.center_lat.toFixed(4)}, {activeBlock.center_lng.toFixed(4)}
            </span>
          ) : (
            activeSearchArea && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-primary">
                <MapPin className="h-3.5 w-3.5" />
                Sector radio {activeSearchArea.requestedRadius}m (+50m ={' '}
                {activeSearchArea.effectiveRadius}m máx.) ·{' '}
                {activeSearchArea.lat.toFixed(4)}, {activeSearchArea.lng.toFixed(4)}
              </span>
            )
          )}
        </div>
      </div>

      {/* Mapa interactivo opcional */}
      {showMap && activeSector && (
        <div className="space-y-2">
          <div className="h-[400px] w-full overflow-hidden rounded-xl border-2 border-border bg-muted">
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
              {/* Zona activa del dominio/subdominio actual (borde destacado ámbar/naranja) */}
              {activeZone?.bounds && (
                <Rectangle
                  bounds={[
                    [activeZone.bounds.south, activeZone.bounds.west],
                    [activeZone.bounds.north, activeZone.bounds.east],
                  ]}
                  interactive={false}
                  pathOptions={{
                    color: '#F59E0B',
                    weight: 3,
                    fillColor: '#F59E0B',
                    fillOpacity: 0.04,
                  }}
                >
                  <Tooltip direction="top">
                    Zona activa ({activeZone.domain}): {activeZone.short_name}
                  </Tooltip>
                </Rectangle>
              )}
              {/* Otras zonas (violeta) y sectores (celeste) en modo fantasma para evitar solapamientos (img3) */}
              {zones
                .filter((z) => z.id !== activeZone?.id && z.bounds)
                .map((z) => (
                  <Rectangle
                    key={`main-ghost-zone-${z.id}`}
                    bounds={[
                      [z.bounds!.south, z.bounds!.west],
                      [z.bounds!.north, z.bounds!.east],
                    ]}
                    pathOptions={{
                      color: '#7C3AED',
                      weight: 1.5,
                      dashArray: '8 5',
                      fillColor: '#7C3AED',
                      fillOpacity: 0.05,
                    }}
                  >
                    <Tooltip direction="top">Otra zona: {z.short_name}</Tooltip>
                  </Rectangle>
                ))}
              {sectors
                .filter((s) => s.id !== activeSector.id && s.bounds)
                .map((s) => (
                  <Rectangle
                    key={`main-ghost-sec-${s.id}`}
                    bounds={[
                      [s.bounds!.south, s.bounds!.west],
                      [s.bounds!.north, s.bounds!.east],
                    ]}
                    pathOptions={{
                      color: '#0284C7',
                      weight: 1.5,
                      dashArray: '4 4',
                      fillColor: '#0284C7',
                      fillOpacity: 0.06,
                    }}
                  >
                    <Tooltip direction="top">Otro sector: {s.name}</Tooltip>
                  </Rectangle>
                ))}
              {blocks
                .filter((b) => b.sector_id !== activeSector.id && b.zone_id === activeZone?.id)
                .map((b) => {
                  const sq = b.bounds ?? buildSquare100x100Bounds(b.center_lat, b.center_lng);
                  return (
                    <Rectangle
                      key={`main-ghost-blk-${b.id}`}
                      bounds={[
                        [sq.south, sq.west],
                        [sq.north, sq.east],
                      ]}
                      pathOptions={{
                        color: '#94A3B8',
                        weight: 1,
                        dashArray: '3 4',
                        fillColor: '#64748B',
                        fillOpacity: 0.04,
                      }}
                    >
                      <Tooltip direction="top">
                        Cuadra de otro sector: {b.code} · {b.label}
                      </Tooltip>
                    </Rectangle>
                  );
                })}
              {/* Área del sector activo (img2) */}
              {activeSector.bounds && (
                <Rectangle
                  bounds={[
                    [activeSector.bounds.south, activeSector.bounds.west],
                    [activeSector.bounds.north, activeSector.bounds.east],
                  ]}
                  pathOptions={{
                    color: '#10B981',
                    weight: 2.5,
                    fillColor: '#10B981',
                    fillOpacity: 0.08,
                  }}
                >
                  <Tooltip direction="top">Área del sector: {activeSector.name}</Tooltip>
                </Rectangle>
              )}
              {sectorBlocks.map((blk) => {
                const isSelected = blk.id === selectedBlockId;
                const sq = blk.bounds ?? buildSquare100x100Bounds(blk.center_lat, blk.center_lng);
                return (
                  <Rectangle
                    key={blk.id}
                    bounds={[
                      [sq.south, sq.west],
                      [sq.north, sq.east],
                    ]}
                    pathOptions={{
                      color: isSelected ? 'var(--accent-flash)' : 'var(--primary)',
                      weight: isSelected ? 3 : 1.5,
                      fillOpacity: isSelected ? 0.22 : 0.08,
                    }}
                    eventHandlers={{
                      click: () => onSelectBlock(blk.id),
                    }}
                  >
                    <Tooltip direction="top">{blk.code} · {blk.label}</Tooltip>
                  </Rectangle>
                );
              })}

              {/* Límite circular exacto de búsqueda (radio solicitado + 50m) */}
              {activeSearchArea && (
                <Circle
                  center={[activeSearchArea.lat, activeSearchArea.lng]}
                  radius={activeSearchArea.effectiveRadius}
                  interactive={false}
                  pathOptions={{
                    color: '#FF5C33',
                    weight: 1.75,
                    dashArray: '6 5',
                    fillColor: '#FF5C33',
                    fillOpacity: 0.04,
                  }}
                >
                  <Tooltip direction="top">
                    Límite de búsqueda GOSOM: {activeSearchArea.requestedRadius}m + 50m ={' '}
                    {activeSearchArea.effectiveRadius}m a la redonda
                  </Tooltip>
                </Circle>
              )}

              {mapLocalPlaces.map((place) => (
                <CircleMarker
                  key={`main-local-${place.id}`}
                  center={[place.latitude, place.longitude]}
                  radius={5}
                  pathOptions={{
                    color: '#121417',
                    weight: 1.5,
                    fillColor: '#FF5C33',
                    fillOpacity: 0.9,
                  }}
                >
                  <Tooltip direction="top">{place.name}</Tooltip>
                </CircleMarker>
              ))}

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
            Haz clic sobre cualquier cuadra para seleccionarla, ver el radio máximo de búsqueda (+50m) y los locales registrados dentro de su área.
          </p>
        </div>
      )}

      {/* Modal para crear / editar cuadra manual */}
      <Dialog
        open={blockDialogOpen}
        onClose={() => setBlockDialogOpen(false)}
        maxWidthClass="w-[90vw] sm:w-full sm:max-w-3xl"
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
              <label
                htmlFor="block-dimension-meters"
                className="mb-1 block text-xs font-bold text-foreground uppercase"
              >
                Metros de Área ({previewSideMeters}m × {previewSideMeters}m)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="block-dimension-meters"
                  type="number"
                  min={50}
                  max={1000}
                  step={10}
                  {...register('radius_m', { valueAsNumber: true })}
                  className="h-10 w-28 rounded-xl border-2 border-border bg-card px-3 font-mono text-xs font-bold text-foreground"
                />
                <span className="flex h-10 flex-1 items-center rounded-xl border-2 border-border bg-muted px-3 font-mono text-xs font-bold text-foreground">
                  Cuadrado {previewSideMeters}m × {previewSideMeters}m
                </span>
              </div>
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

          {/* Punto de referencia escrito + pin en el mapa (soporta múltiples referencias por cuadra con +) */}
          <div className="space-y-2.5 rounded-xl border border-border-subtle bg-background-elevated p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-black text-foreground uppercase">
                <input
                  type="checkbox"
                  checked={blockRefEnabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setBlockRefEnabled(checked);
                    if (checked) {
                      setBlockPickMode('pin');
                    }
                  }}
                  className="h-4 w-4 accent-primary"
                />
                <MapPinned className="h-4 w-4 text-success" />
                Agregar referencia(s) de la cuadra
              </label>
              {blockPendingRefs.length > 0 && (
                <Badge variant="verified">{blockPendingRefs.length} por guardar</Badge>
              )}
            </div>

            {blockRefEnabled && (
              <>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={blockRefName}
                    onChange={(e) => setBlockRefName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddBlockPendingRef();
                      }
                    }}
                    aria-label="Punto de referencia escrito"
                    placeholder="Ej: Frente a la Panadería Plaza Sucre / Haz clic en un pin del mapa"
                    className="h-10 min-w-0 flex-1 rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddBlockPendingRef}
                    disabled={!blockRefName.trim()}
                    title="Agregar otra referencia a esta cuadra"
                    aria-label="Agregar referencia a la lista"
                    className="urban-btn inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {blockPendingRefs.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {blockPendingRefs.map((item) => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-foreground"
                      >
                        <MapPin className="h-3 w-3 text-primary" />
                        {item.name}
                        <button
                          type="button"
                          onClick={() =>
                            setBlockPendingRefs((prev) => prev.filter((p) => p.id !== item.id))
                          }
                          aria-label={`Quitar referencia pendiente ${item.name}`}
                          className="cursor-pointer text-muted-foreground hover:text-accent-flash"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}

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
                Mover centro de la cuadra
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
                sectorBounds={activeSector.bounds}
                sectorGridMeters={100}
                ghostZones={[]}
                ghostSectors={[]}
                ghostBlocks={
                  editingBlockId
                    ? sectorBlocks.filter((b) => b.id !== editingBlockId)
                    : sectorBlocks
                }
                heightClass="h-[400px]"
                circle={{ lat: modalCenterLat, lng: modalCenterLng, radius: modalRadiusM }}
                pin={blockRefPin}
                existingAnchors={relevantAnchors}
                pendingLandmarks={blockPendingRefs}
                localPlaces={mapLocalPlaces}
                onSelectLocalPlace={(place) => {
                  setBlockRefEnabled(true);
                  setBlockPickMode('pin');
                  setBlockRefName(place.name);
                  setBlockRefPin([place.latitude, place.longitude]);
                }}
                onSelectAnchor={(anc) => {
                  setBlockRefEnabled(true);
                  setBlockPickMode('pin');
                  setBlockRefName(anc.name);
                  setBlockRefPin([anc.latitude, anc.longitude]);
                }}
                onMapClick={(lat, lng) => {
                  if (blockPickMode === 'pin') {
                    setBlockRefEnabled(true);
                    setBlockRefPin([lat, lng]);
                  } else {
                    setValue('center_lat', lat);
                    setValue('center_lng', lng);
                  }
                }}
              />
            )}

            <p className="text-[11px] text-muted-foreground">
              Haz clic en un punto amarillo en Leaflet para autocompletar su nombre, o marca tu propio pin y pulsa <strong>+</strong> para añadir varias referencias.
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
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="block text-xs font-bold text-foreground uppercase">
                Punto(s) de referencia escritos
              </label>
              {sectorPendingRefs.length > 0 && (
                <Badge variant="verified">{sectorPendingRefs.length} por guardar</Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={sectorRefName}
                onChange={(e) => setSectorRefName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSectorPendingRef();
                  }
                }}
                aria-label="Referencia escrita del sector"
                placeholder="Ej: Plaza principal del sector / Clic en pin del mapa"
                className="h-10 min-w-0 flex-1 rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddSectorPendingRef}
                disabled={!sectorRefName.trim()}
                title="Agregar otra referencia al sector"
                aria-label="Agregar referencia de sector a la lista"
                className="urban-btn inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {sectorPendingRefs.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {sectorPendingRefs.map((item) => (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-foreground"
                  >
                    <MapPin className="h-3 w-3 text-primary" />
                    {item.name}
                    <button
                      type="button"
                      onClick={() =>
                        setSectorPendingRefs((prev) => prev.filter((p) => p.id !== item.id))
                      }
                      aria-label={`Quitar referencia pendiente ${item.name}`}
                      className="cursor-pointer text-muted-foreground hover:text-accent-flash"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Barra de reubicación directa encima del mapa al seleccionar una referencia */}
          {sectorActiveAnchor && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warning/60 bg-warning/10 px-3 py-2 text-xs">
              <div className="min-w-0">
                <span className="font-extrabold text-foreground">
                  {sectorRelocateMode
                    ? `Haz clic en el mapa para mover "${sectorActiveAnchor.name}" al sitio destino`
                    : `Referencia seleccionada: ${sectorActiveAnchor.name}`}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  variant={sectorRelocateMode ? 'flash' : 'asphalt'}
                  size="sm"
                  disabled={upsertAnchor.isPending}
                  onClick={() => setSectorRelocateMode((prev) => !prev)}
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                  {sectorRelocateMode ? 'Cancelar reubicación' : 'Reubicar'}
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setSectorActiveAnchor(null);
                    setSectorRelocateMode(false);
                  }}
                  aria-label="Deseleccionar referencia"
                  className="cursor-pointer rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {activeSector && (
            <ReferenceMap
              center={[activeSector.center_lat, activeSector.center_lng]}
              activeZone={activeZone}
              sectorBounds={activeSector.bounds}
              ghostZones={zones.filter((z) => z.id !== activeZone?.id)}
              ghostSectors={sectors.filter((s) => s.id !== activeSector.id)}
              ghostBlocks={sectorBlocks}
              pin={sectorRefPin}
              existingAnchors={relevantAnchors}
              pendingLandmarks={sectorPendingRefs}
              localPlaces={mapLocalPlaces}
              onSelectLocalPlace={(place) => {
                if (sectorRelocateMode && sectorActiveAnchor) {
                  void handleRelocateSectorAnchorOnMap(place.latitude, place.longitude);
                  return;
                }
                setSectorRefName(place.name);
                setSectorRefPin([place.latitude, place.longitude]);
              }}
              onSelectAnchor={(anc) => {
                if (sectorRelocateMode && sectorActiveAnchor && anc.id !== sectorActiveAnchor.id) {
                  void handleRelocateSectorAnchorOnMap(anc.latitude, anc.longitude);
                  return;
                }
                setSectorActiveAnchor(anc);
                setSectorRelocateMode(false);
                setSectorRefName(anc.name);
                setSectorRefPin([anc.latitude, anc.longitude]);
              }}
              onMapClick={(lat, lng) => {
                if (sectorRelocateMode && sectorActiveAnchor) {
                  void handleRelocateSectorAnchorOnMap(lat, lng);
                  return;
                }
                setSectorRefPin([lat, lng]);
              }}
            />
          )}

          <p className="text-[11px] text-muted-foreground">
            {sectorRelocateMode
              ? 'Modo reubicación activo: haz clic en cualquier punto o local del mapa para mover la referencia seleccionada.'
              : 'Haz clic en un pin amarillo para seleccionarlo (y poder reubicarlo) o en el mapa/local y pulsa + para añadir varias referencias.'}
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
              disabled={(!sectorRefName.trim() && sectorPendingRefs.length === 0) || upsertAnchor.isPending}
              onClick={() => void handleSaveSectorReference()}
            >
              {sectorPendingRefs.length > 0 ? 'Guardar referencias' : 'Guardar referencia'}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Modal Previsualización: Dividir sector en cuadras con área configurable */}
      <Dialog
        open={splitDialogOpen}
        onClose={() => setSplitDialogOpen(false)}
        title={`Dividir ${activeSector?.name ?? 'sector'} en cuadras (${splitStepMeters}m × ${splitStepMeters}m)`}
        subtitle="Elige el tamaño de cada cuadra y haz clic sobre cualquier cuadra naranja en el mapa para quitarla antes de guardar."
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-background-elevated px-3 py-2 text-xs">
            <span className="font-bold text-foreground">Área de cada cuadra:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[100, 150, 200, 250, 300, 500].map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    setSplitStepMeters(size);
                    setExcludedSplitCodes([]);
                  }}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                    splitStepMeters === size
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground hover:border-primary'
                  }`}
                >
                  {size}m × {size}m
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-background-elevated px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{includedSplitBlocks.length} nuevas por crear</Badge>
              {excludedSplitCodes.length > 0 && (
                <Badge variant="warning">{excludedSplitCodes.length} quitadas</Badge>
              )}
              <span className="text-[11px] text-muted-foreground">
                ({sectorBlocks.length} ya existentes)
              </span>
            </div>
            {excludedSplitCodes.length > 0 && (
              <button
                type="button"
                onClick={() => setExcludedSplitCodes([])}
                className="cursor-pointer text-[11px] font-extrabold text-primary hover:underline"
              >
                Restaurar todas
              </button>
            )}
          </div>

          {activeSector && typeof window !== 'undefined' && import.meta.env.MODE !== 'test' && (
            <div className="h-72 w-full overflow-hidden rounded-xl border-2 border-border">
              <MapContainer
                center={[activeSector.center_lat, activeSector.center_lng]}
                zoom={16}
                scrollWheelZoom
                className="h-full w-full"
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {zones
                  .filter((z) => z.id !== activeZone?.id && z.bounds)
                  .map((z) => (
                    <Rectangle
                      key={`split-ghost-zone-${z.id}`}
                      bounds={[
                        [z.bounds!.south, z.bounds!.west],
                        [z.bounds!.north, z.bounds!.east],
                      ]}
                      pathOptions={{
                        color: '#7C3AED',
                        weight: 1.5,
                        dashArray: '8 5',
                        fillColor: '#7C3AED',
                        fillOpacity: 0.05,
                      }}
                    >
                      <Tooltip direction="top">Otra zona: {z.short_name}</Tooltip>
                    </Rectangle>
                  ))}
                {sectors
                  .filter((s) => s.id !== activeSector.id && s.bounds)
                  .map((s) => (
                    <Rectangle
                      key={`split-ghost-sec-${s.id}`}
                      bounds={[
                        [s.bounds!.south, s.bounds!.west],
                        [s.bounds!.north, s.bounds!.east],
                      ]}
                      pathOptions={{
                        color: '#0284C7',
                        weight: 1.5,
                        dashArray: '4 4',
                        fillColor: '#0284C7',
                        fillOpacity: 0.06,
                      }}
                    >
                      <Tooltip direction="top">Otro sector: {s.name}</Tooltip>
                    </Rectangle>
                  ))}
                {activeSector.bounds && (
                  <Rectangle
                    bounds={[
                      [activeSector.bounds.south, activeSector.bounds.west],
                      [activeSector.bounds.north, activeSector.bounds.east],
                    ]}
                    pathOptions={{
                      color: '#10B981',
                      weight: 2,
                      fillColor: '#10B981',
                      fillOpacity: 0.05,
                    }}
                  />
                )}
                {sectorBlocks.map((blk) => {
                  const sq = blk.bounds ?? buildSquare100x100Bounds(blk.center_lat, blk.center_lng);
                  return (
                    <Rectangle
                      key={`split-existing-${blk.id}`}
                      bounds={[
                        [sq.south, sq.west],
                        [sq.north, sq.east],
                      ]}
                      pathOptions={{
                        color: '#64748B',
                        weight: 1,
                        dashArray: '3 4',
                        fillColor: '#64748B',
                        fillOpacity: 0.1,
                      }}
                    >
                      <Tooltip direction="top">{blk.code} · Ya existente</Tooltip>
                    </Rectangle>
                  );
                })}
                {proposedSplitBlocks.map((blk) => {
                  const isExcluded = excludedSplitCodes.includes(blk.code);
                  const sq = blk.bounds ?? buildSquare100x100Bounds(blk.center_lat, blk.center_lng);
                  return (
                    <Rectangle
                      key={`split-new-${blk.code}`}
                      bounds={[
                        [sq.south, sq.west],
                        [sq.north, sq.east],
                      ]}
                      pathOptions={
                        isExcluded
                          ? {
                              color: '#EF4444',
                              weight: 1,
                              dashArray: '2 4',
                              fillColor: '#EF4444',
                              fillOpacity: 0.04,
                            }
                          : {
                              color: '#FF5C33',
                              weight: 2,
                              fillColor: '#FF5C33',
                              fillOpacity: 0.28,
                            }
                      }
                      eventHandlers={{
                        click: () => {
                          setExcludedSplitCodes((prev) =>
                            prev.includes(blk.code)
                              ? prev.filter((c) => c !== blk.code)
                              : [...prev, blk.code],
                          );
                        },
                      }}
                    >
                      <Tooltip direction="top">
                        {isExcluded
                          ? `${blk.code} quitada (clic para restaurar)`
                          : `${blk.code} · ${blk.label} (clic para quitar)`}
                      </Tooltip>
                    </Rectangle>
                  );
                })}
              </MapContainer>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#FF5C33]" /> Nuevas (clic para quitar)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#64748B]" /> Existentes
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#0284C7]" /> Sectores fantasma
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#7C3AED]" /> Zonas fantasma
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setSplitDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={includedSplitBlocks.length === 0 || generateBlocks.isPending}
              onClick={() => void handleConfirmSplitBlocks()}
            >
              <Grid className="h-3.5 w-3.5" />
              {generateBlocks.isPending
                ? 'Creando...'
                : `Crear ${includedSplitBlocks.length} cuadras`}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Modal para editar Sector */}
      <Dialog
        open={sectorEditOpen}
        onClose={() => setSectorEditOpen(false)}
        maxWidthClass="w-[92vw] sm:w-full sm:max-w-4xl"
        title={editingSector ? 'Editar Sector' : 'Nuevo Sector'}
        subtitle={activeZone ? `${activeZone.short_name} (${activeZone.city})` : undefined}
      >
        <form
          onSubmit={sectorForm.handleSubmit(onSaveSector)}
          className="space-y-3.5"
          noValidate
        >
          <div>
            <label
              htmlFor="edit-sector-name"
              className="mb-1 block text-xs font-bold text-foreground uppercase"
            >
              Nombre del Sector
            </label>
            <input
              id="edit-sector-name"
              {...sectorForm.register('name', {
                onChange: (e: { target: { value: string } }) => {
                  if (!editingSector) {
                    const val = e.target.value;
                    sectorForm.setValue('slug', toSectorSlug(val), { shouldValidate: true });
                    if (!sectorForm.getFieldState('short_label').isDirty) {
                      sectorForm.setValue('short_label', val.trim(), { shouldValidate: true });
                    }
                  }
                },
              })}
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs font-semibold text-foreground"
            />
            {sectorForm.formState.errors.name && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {sectorForm.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="edit-sector-short-label"
                className="mb-1 block text-xs font-bold text-foreground uppercase"
              >
                Etiqueta Corta
              </label>
              <input
                id="edit-sector-short-label"
                {...sectorForm.register('short_label')}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs font-semibold text-foreground"
              />
              {sectorForm.formState.errors.short_label && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {sectorForm.formState.errors.short_label.message}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="edit-sector-slug"
                className="mb-1 block text-xs font-bold text-foreground uppercase"
              >
                Slug URL
              </label>
              <input
                id="edit-sector-slug"
                {...sectorForm.register('slug')}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs text-foreground"
              />
              {sectorForm.formState.errors.slug && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {sectorForm.formState.errors.slug.message}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border-subtle bg-muted/60 px-3 py-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-muted-foreground uppercase">
                Dominio / URL del sector
              </span>
              {resolvingSectorName && (
                <span className="text-[11px] font-semibold text-primary">
                  Detectando nombre del mapa...
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate font-mono font-semibold text-foreground">
              {sectorDomainPreview}
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
            <input
              type="checkbox"
              {...sectorForm.register('is_active')}
              className="h-4 w-4 accent-primary"
            />
            Sector activo para búsquedas e indexación
          </label>

          {sectorBoundsDraft && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-foreground uppercase">
                  Área del sector y sectores vecinos en {activeZone?.short_name ?? 'la zona'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTwoClickSectorMode((v) => !v)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-extrabold ${
                      twoClickSectorMode
                        ? 'border-border bg-primary text-primary-foreground'
                        : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                    }`}
                  >
                    {twoClickSectorMode
                      ? 'Haz 2 clics en el mapa...'
                      : 'Trazar área con 2 clics'}
                  </button>
                  <span className="font-mono text-muted-foreground">
                    {sectorCenterDraft[0].toFixed(5)}, {sectorCenterDraft[1].toFixed(5)}
                  </span>
                </div>
              </div>
              <SectorFenceMap
                center={sectorCenterDraft}
                bounds={sectorBoundsDraft}
                zoneBounds={activeZone?.bounds}
                zoneName={activeZone?.short_name}
                ghostSectors={zoneSectors.filter((s) => s.id !== editingSector?.id)}
                twoClickMode={twoClickSectorMode}
                onBoundsChange={(nextBounds) => {
                  setSectorBoundsDraft(nextBounds);
                  setSectorCenterDraft([
                    Number(((nextBounds.north + nextBounds.south) / 2).toFixed(6)),
                    Number(((nextBounds.east + nextBounds.west) / 2).toFixed(6)),
                  ]);
                  setTwoClickSectorMode(false);
                }}
                onCenterDoubleClick={(lat, lng) => {
                  const dLat = lat - sectorCenterDraft[0];
                  const dLng = lng - sectorCenterDraft[1];
                  setSectorCenterDraft([lat, lng]);
                  setSectorBoundsDraft((prev) =>
                    prev
                      ? {
                          north: Number((prev.north + dLat).toFixed(6)),
                          south: Number((prev.south + dLat).toFixed(6)),
                          east: Number((prev.east + dLng).toFixed(6)),
                          west: Number((prev.west + dLng).toFixed(6)),
                        }
                      : prev,
                  );
                  void (async () => {
                    setResolvingSectorName(true);
                    try {
                      const resolvedName = await resolveSectorNameAtCoords(lat, lng);
                      const resolvedSlug =
                        toSectorSlug(resolvedName) || `sector-${lat.toFixed(3).replace('.', '')}`;
                      sectorForm.setValue('name', resolvedName, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                      sectorForm.setValue('short_label', resolvedName, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                      sectorForm.setValue('slug', resolvedSlug, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                    } finally {
                      setResolvingSectorName(false);
                    }
                  })();
                }}
              />
              <p className="text-[11px] text-muted-foreground">
                Usa <strong>Trazar área con 2 clics</strong> o arrastra las esquinas <strong>NO</strong>/<strong>SE</strong> para definir el área. Haz <strong>doble clic</strong> en el mapa para fijar el centro y cargar automáticamente el nombre, slug y dominio del sector. Los sectores en celeste evitan solapamientos.
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setSectorEditOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={upsertSector.isPending}
            >
              {upsertSector.isPending ? 'Guardando...' : 'Guardar cambios'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal de confirmación con PIN Maestro para eliminar Sector o Cuadra */}
      <Dialog
        open={Boolean(pendingDeleteTarget)}
        onClose={() => {
          if (isDeletingWithPin) return;
          setPendingDeleteTarget(null);
          setMasterPinInput('');
          setMasterPinError('');
        }}
        maxWidthClass="w-[90vw] sm:w-full sm:max-w-md"
        title="Confirmar Eliminación"
        subtitle={
          pendingDeleteTarget?.kind === 'sector'
            ? `Sector: ${pendingDeleteTarget.sector.name}`
            : pendingDeleteTarget?.kind === 'block'
              ? `Cuadra: ${pendingDeleteTarget.block.code} · ${pendingDeleteTarget.block.label}`
              : undefined
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleConfirmDeleteWithMasterPin();
          }}
          className="space-y-3.5"
          noValidate
        >
          <div className="rounded-xl border border-accent-flash/40 bg-accent-flash/10 p-3 text-xs text-foreground">
            {pendingDeleteTarget?.kind === 'sector'
              ? 'Eliminar este sector borrará sus cuadras asociadas y desvinculará prospectos/comercios de este sector.'
              : 'Eliminar esta cuadra desvinculará los prospectos asociados a ella.'}
          </div>

          <div>
            <label
              htmlFor="master-pin-delete-input"
              className="mb-1 flex items-center gap-1.5 text-xs font-bold text-foreground uppercase"
            >
              <Lock className="h-3.5 w-3.5 text-primary" />
              PIN Maestro (.env)
            </label>
            <PasswordInput
              id="master-pin-delete-input"
              value={masterPinInput}
              onChange={(e) => {
                setMasterPinInput(e.target.value);
                if (masterPinError) setMasterPinError('');
              }}
              placeholder="Ingresa el PIN maestro"
              autoFocus
            />
            {masterPinError && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">{masterPinError}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isDeletingWithPin}
              onClick={() => {
                setPendingDeleteTarget(null);
                setMasterPinInput('');
                setMasterPinError('');
              }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isDeletingWithPin || !masterPinInput.trim()}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {isDeletingWithPin ? 'Eliminando...' : 'Confirmar y eliminar'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
