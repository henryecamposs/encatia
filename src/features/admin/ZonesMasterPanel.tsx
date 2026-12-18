import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapContainer,
  Marker,
  Rectangle,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  Crosshair,
  Globe,
  Map as MapIcon,
  MapPin,
  Plus,
  Save,
  Search,
  X,
} from 'lucide-react';
import { DEFAULT_HUB_PAYMENT_INFO, EMPTY_STATE_PLACEHOLDER } from '@/domain/constants';
import { filterZonesByQuery, findDuplicateZone } from '@/domain/geo-scanner';
import type { ZoneBounds, ZoneConfig } from '@/domain/types';
import { useGeoStates, useUpsertZoneMutation, useZones } from '@/data/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface NominatimPlaceResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  boundingbox?: [string, string, string, string]; // [south, north, west, east]
}

const PRESET_VENEZUELA_PLACES: NominatimPlaceResult[] = [
  {
    place_id: 1,
    display_name: 'Catia, Parroquia Sucre, Caracas, Distrito Capital',
    lat: '10.5150',
    lon: '-66.9420',
    boundingbox: ['10.4940', '10.5340', '-66.9720', '-66.9180'],
  },
  {
    place_id: 2,
    display_name: 'El Valle, Caracas, Distrito Capital',
    lat: '10.4640',
    lon: '-66.9060',
    boundingbox: ['10.4420', '10.4820', '-66.9320', '-66.8850'],
  },
  {
    place_id: 3,
    display_name: 'Petare, Municipio Sucre, Miranda',
    lat: '10.4780',
    lon: '-66.8090',
    boundingbox: ['10.4600', '10.4950', '-66.8350', '-66.7800'],
  },
  {
    place_id: 4,
    display_name: 'Chacao, Caracas, Miranda',
    lat: '10.4960',
    lon: '-66.8530',
    boundingbox: ['10.4800', '10.5120', '-66.8720', '-66.8350'],
  },
  {
    place_id: 5,
    display_name: 'El Silencio, Centro de Caracas, Distrito Capital',
    lat: '10.5050',
    lon: '-66.9180',
    boundingbox: ['10.4900', '10.5200', '-66.9350', '-66.9000'],
  },
  {
    place_id: 6,
    display_name: 'Maiquetía / Catia La Mar, Estado La Guaira',
    lat: '10.5990',
    lon: '-66.9330',
    boundingbox: ['10.5750', '10.6250', '-67.0400', '-66.8400'],
  },
];

function createCornerHandleIcon(label: string) {
  return L.divIcon({
    className: 'encatia-fence-handle',
    html: `<div style="width:22px;height:22px;border-radius:6px;background:#FF5C33;border:2px solid #121417;color:#fff;font-size:9px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:2px 2px 0 #121417;cursor:grab;">${label}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function MapBoundsRecenter({ bounds }: { bounds: ZoneBounds }) {
  const map = useMap();
  useEffect(() => {
    if (
      Number.isFinite(bounds.north) &&
      Number.isFinite(bounds.south) &&
      Number.isFinite(bounds.east) &&
      Number.isFinite(bounds.west) &&
      bounds.north > bounds.south &&
      bounds.east > bounds.west
    ) {
      map.fitBounds(
        [
          [bounds.south, bounds.west],
          [bounds.north, bounds.east],
        ],
        { padding: [24, 24], maxZoom: 15 },
      );
    }
  }, [map, bounds.north, bounds.south, bounds.east, bounds.west]);
  return null;
}

function TwoClickFenceDrawer({
  enabled,
  onCompleteFence,
}: {
  enabled: boolean;
  onCompleteFence: (bounds: ZoneBounds) => void;
}) {
  const [firstCorner, setFirstCorner] = useState<[number, number] | null>(null);

  useEffect(() => {
    if (!enabled) setFirstCorner(null);
  }, [enabled]);

  useMapEvents({
    click(e) {
      if (!enabled) return;
      const lat = Number(e.latlng.lat.toFixed(5));
      const lng = Number(e.latlng.lng.toFixed(5));
      if (!firstCorner) {
        setFirstCorner([lat, lng]);
      } else {
        const [lat1, lng1] = firstCorner;
        onCompleteFence({
          north: Number(Math.max(lat1, lat).toFixed(5)),
          south: Number(Math.min(lat1, lat).toFixed(5)),
          east: Number(Math.max(lng1, lng).toFixed(5)),
          west: Number(Math.min(lng1, lng).toFixed(5)),
        });
        setFirstCorner(null);
      }
    },
  });

  if (!enabled || !firstCorner) return null;
  return (
    <Marker
      position={firstCorner}
      icon={createCornerHandleIcon('1')}
    />
  );
}

export function ZonesMasterPanel({ onSaved }: { onSaved?: (msg: string) => void }) {
  const { data: states = [] } = useGeoStates();
  const { data: zones = [] } = useZones();
  const upsertZone = useUpsertZoneMutation();

  const [selectedStateFilter, setSelectedStateFilter] = useState<string>('all');
  const [zoneListSearch, setZoneListSearch] = useState<string>('');
  const [editingZone, setEditingZone] = useState<ZoneConfig | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showFenceMap, setShowFenceMap] = useState<boolean>(true);
  const [twoClickMode, setTwoClickMode] = useState<boolean>(false);
  const [zoneSearchQuery, setZoneSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<NominatimPlaceResult[]>([]);
  const [isSearchingPlace, setIsSearchingPlace] = useState<boolean>(false);

  const configuratorRef = useRef<HTMLDivElement>(null);

  const scrollToConfigurator = () => {
    requestAnimationFrame(() => {
      configuratorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const nwIcon = useMemo(() => createCornerHandleIcon('NO'), []);
  const seIcon = useMemo(() => createCornerHandleIcon('SE'), []);

  const visibleZones = useMemo(() => {
    const byState =
      selectedStateFilter === 'all'
        ? zones
        : zones.filter(
            (z) => (z.state_id ?? 'state-distrito-capital') === selectedStateFilter,
          );
    return filterZonesByQuery(byState, zoneListSearch);
  }, [zones, selectedStateFilter, zoneListSearch]);

  const duplicateZoneMatch = useMemo(() => {
    if (!editingZone) return null;
    return findDuplicateZone(editingZone, zones);
  }, [editingZone, zones]);

  const applyBoundsToEditingZone = (nextBounds: ZoneBounds) => {
    setEditingZone((prev) => {
      if (!prev) return prev;
      const north = Number(Math.max(nextBounds.north, nextBounds.south).toFixed(5));
      const south = Number(Math.min(nextBounds.north, nextBounds.south).toFixed(5));
      const east = Number(Math.max(nextBounds.east, nextBounds.west).toFixed(5));
      const west = Number(Math.min(nextBounds.east, nextBounds.west).toFixed(5));
      return {
        ...prev,
        center_lat: Number(((north + south) / 2).toFixed(5)),
        center_lng: Number(((east + west) / 2).toFixed(5)),
        bounds: { north, south, east, west },
      };
    });
  };

  const handleSearchGeographicZone = async () => {
    const q = zoneSearchQuery.trim();
    if (!q) return;

    const lower = q.toLowerCase();
    const localMatches = PRESET_VENEZUELA_PLACES.filter((p) =>
      p.display_name.toLowerCase().includes(lower),
    );

    setIsSearchingPlace(true);
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=ve&limit=5&q=${encodeURIComponent(q)}`,
        { headers: { 'Accept-Language': 'es' } },
      );
      if (resp.ok) {
        const remote = (await resp.json()) as NominatimPlaceResult[];
        setSearchResults(remote.length > 0 ? remote : localMatches);
      } else {
        setSearchResults(localMatches);
      }
    } catch {
      setSearchResults(localMatches);
    } finally {
      setIsSearchingPlace(false);
    }
  };

  const handleSelectPlaceResult = (place: NominatimPlaceResult) => {
    const lat = Number(place.lat);
    const lng = Number(place.lon);
    if (place.boundingbox && place.boundingbox.length === 4) {
      const south = Number(place.boundingbox[0]);
      const north = Number(place.boundingbox[1]);
      const west = Number(place.boundingbox[2]);
      const east = Number(place.boundingbox[3]);
      applyBoundsToEditingZone({ north, south, east, west });
    } else {
      applyBoundsToEditingZone({
        north: lat + 0.018,
        south: lat - 0.018,
        east: lng + 0.018,
        west: lng - 0.018,
      });
    }
    setSearchResults([]);
    setShowFenceMap(true);
  };

  const handleCreateNewZone = () => {
    const parentState =
      states.find((s) => s.id === selectedStateFilter) ?? states[0] ?? EMPTY_STATE_PLACEHOLDER;
    setSaveError(null);
    setEditingZone({
      id: `zone-${Date.now().toString(36)}`,
      state_id: parentState.id,
      slug: 'nueva-zona',
      domain: 'ennuevazona.esmasbarato.com',
      alt_domains: [],
      name: 'enNuevaZona',
      short_name: 'Nueva Zona',
      city: parentState.display_city,
      state: parentState.name,
      badge_count_label: '+50',
      status: 'pending',
      is_state_active: true,
      sectors: [{ value: 'centro', label: 'Casco Central', shortLabel: 'Centro' }],
      center_lat: parentState.center_lat,
      center_lng: parentState.center_lng,
      bounds: {
        north: Number((parentState.center_lat + 0.02).toFixed(4)),
        south: Number((parentState.center_lat - 0.02).toFixed(4)),
        east: Number((parentState.center_lng + 0.02).toFixed(4)),
        west: Number((parentState.center_lng - 0.02).toFixed(4)),
      },
      payment_info: { ...DEFAULT_HUB_PAYMENT_INFO },
    });
    setShowFenceMap(true);
    scrollToConfigurator();
  };

  const handleSave = async () => {
    if (!editingZone) return;
    setSaveError(null);
    const trimmedShort = editingZone.short_name.trim();
    if (!trimmedShort) {
      setSaveError('Debes ingresar un nombre para la zona.');
      return;
    }
    if (duplicateZoneMatch) {
      setSaveError(
        `Ya existe una zona llamada "${duplicateZoneMatch.short_name}" (${duplicateZoneMatch.name}, ${duplicateZoneMatch.city}). Usa otro nombre.`,
      );
      return;
    }
    try {
      await upsertZone.mutateAsync(editingZone);
      onSaved?.(`Zona "${editingZone.name}" actualizada correctamente.`);
      setEditingZone(null);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'No se pudo guardar la zona.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="urban-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
          <div>
            <h2 className="font-display text-2xl font-black text-foreground uppercase">
              Maestro de Zonas Comerciales
            </h2>
            <p className="text-xs text-muted-foreground">
              Administra cada localidad, su dirección web, perímetro geográfico en el mapa y cuentas de cobro.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[230px] flex-1 sm:w-72 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                aria-label="Buscar zonas creadas"
                value={zoneListSearch}
                onChange={(e) => setZoneListSearch(e.target.value)}
                placeholder="Buscar por nombre, dominio, descripción..."
                className="h-9 w-full rounded-xl border-2 border-border bg-card pr-8 pl-8 text-xs font-medium text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
              {zoneListSearch && (
                <button
                  type="button"
                  aria-label="Limpiar búsqueda de zonas"
                  onClick={() => setZoneListSearch('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <select
              aria-label="Filtrar zonas por Estado"
              value={selectedStateFilter}
              onChange={(e) => setSelectedStateFilter(e.target.value)}
              className="h-9 rounded-xl border-2 border-border bg-card px-2.5 text-xs font-bold text-foreground"
            >
              <option value="all">Todos los Estados ({states.length})</option>
              {states.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.display_city})
                </option>
              ))}
            </select>
            <Button type="button" variant="primary" size="sm" onClick={handleCreateNewZone}>
              <Plus className="h-3.5 w-3.5" />
              Nueva Zona
            </Button>
          </div>
        </div>

        <div className="mt-4 grid max-h-[400px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {visibleZones.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-background-elevated p-6 text-center">
              <p className="text-xs font-bold text-foreground">
                No se encontraron zonas que coincidan con "{zoneListSearch || 'el filtro seleccionado'}".
              </p>
              {(zoneListSearch || selectedStateFilter !== 'all') && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setZoneListSearch('');
                    setSelectedStateFilter('all');
                  }}
                >
                  Limpiar filtros
                </Button>
              )}
            </div>
          ) : (
            visibleZones.map((z) => (
            <div
              key={z.id}
              className="urban-card-sm flex flex-col justify-between gap-3 rounded-2xl bg-background-elevated p-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xl font-black text-foreground uppercase">
                    {z.name}
                  </span>
                  <Badge
                    variant={
                      z.status === 'active'
                        ? 'verified'
                        : z.status === 'pending'
                          ? 'warning'
                          : 'closed'
                    }
                  >
                    {z.status === 'active'
                      ? 'Activa'
                      : z.status === 'pending'
                        ? 'En espera'
                        : 'Inactiva'}
                  </Badge>
                </div>
                <p className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                  <Globe className="h-3.5 w-3.5" />
                  {z.domain}
                </p>
                <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {z.city}, {z.state} · Etiqueta {z.badge_count_label}
                </p>
                <p className="font-mono text-[10px] text-muted-foreground">
                  Cerco N:{z.bounds.north} S:{z.bounds.south} E:{z.bounds.east} O:{z.bounds.west}
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSaveError(null);
                  setEditingZone(structuredClone(z));
                  setZoneSearchQuery(`${z.short_name}, ${z.city}`);
                  setShowFenceMap(true);
                  scrollToConfigurator();
                }}
              >
                Configurar zona, cerco y pagos
              </Button>
            </div>
          ))
          )}
        </div>
      </div>

      {editingZone && (
        <div
          ref={configuratorRef}
          id="zone-configurator-anchor"
          className="urban-card space-y-5 scroll-mt-4 rounded-2xl border-primary p-5"
        >
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <h3 className="font-display text-2xl font-black text-primary uppercase">
              Configurando {editingZone.name}
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setEditingZone(null)}>
              Cancelar
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                Estado / Región
              </label>
              <select
                value={editingZone.state_id ?? 'state-distrito-capital'}
                onChange={(e) => {
                  const st = states.find((s) => s.id === e.target.value);
                  setEditingZone({
                    ...editingZone,
                    state_id: e.target.value,
                    state: st?.name ?? editingZone.state,
                    city: st?.display_city ?? editingZone.city,
                  });
                }}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
              >
                {states.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.display_city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                Nombre de la Zona
              </label>
              <input
                type="text"
                value={editingZone.short_name}
                onChange={(e) => {
                  const shortName = e.target.value;
                  const cleanSlug = shortName
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '')
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-+|-+$/g, '');
                  setSaveError(null);
                  setEditingZone({
                    ...editingZone,
                    short_name: shortName,
                    name: `en${shortName.replace(/\s+/g, '')}`,
                    slug: cleanSlug || editingZone.slug,
                  });
                }}
                className={`h-10 w-full rounded-xl border-2 bg-card px-3 text-xs text-foreground ${
                  duplicateZoneMatch ? 'border-destructive' : 'border-border'
                }`}
              />
              {duplicateZoneMatch && (
                <p className="mt-1 text-[11px] font-bold text-destructive">
                  Ya existe la zona "{duplicateZoneMatch.short_name}" ({duplicateZoneMatch.name},{' '}
                  {duplicateZoneMatch.city}). Usa otro nombre.
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                Dirección Web (Subdominio)
              </label>
              <input
                type="text"
                value={editingZone.domain}
                onChange={(e) =>
                  setEditingZone({ ...editingZone, domain: e.target.value })
                }
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-foreground uppercase">
                Disponibilidad
              </label>
              <select
                value={editingZone.status}
                onChange={(e) =>
                  setEditingZone({
                    ...editingZone,
                    status: e.target.value as ZoneConfig['status'],
                  })
                }
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
              >
                <option value="active">Activa</option>
                <option value="pending">En espera</option>
                <option value="inactive">Inactiva</option>
              </select>
            </div>
          </div>

          {/* Cerco Geográfico con Buscador de Zonas + Selector Manual en Leaflet + Mostrar/Contraer */}
          <div className="space-y-3 rounded-2xl border border-border-subtle bg-background-elevated p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-black text-foreground uppercase">
                  Cerco Geográfico de la Zona (Norte / Sur / Este / Oeste)
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Busca una localidad o ajusta las esquinas en el mapa para rellenar automáticamente las coordenadas.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {showFenceMap && (
                  <Button
                    type="button"
                    variant={twoClickMode ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setTwoClickMode((v) => !v)}
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    {twoClickMode ? 'Haz 2 clics en el mapa...' : 'Trazar cerco con 2 clics'}
                  </Button>
                )}

                <Button
                  type="button"
                  variant={showFenceMap ? 'asphalt' : 'outline'}
                  size="sm"
                  onClick={() => setShowFenceMap((v) => !v)}
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  {showFenceMap ? 'Contraer mapa' : 'Mostrar mapa'}
                </Button>
              </div>
            </div>

            {/* Buscador geográfico de zonas */}
            <div className="space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={zoneSearchQuery}
                    onChange={(e) => setZoneSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleSearchGeographicZone();
                      }
                    }}
                    placeholder="Buscar zona, parroquia o ciudad en Venezuela (ej. Catia, El Valle, Sabana Grande...)"
                    className="h-10 w-full rounded-xl border-2 border-border bg-card pr-3 pl-9 text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSearchGeographicZone()}
                  disabled={isSearchingPlace}
                >
                  <Search className="h-3.5 w-3.5" />
                  {isSearchingPlace ? 'Buscando...' : 'Buscar zona'}
                </Button>
              </div>

              {searchResults.length > 0 && (
                <div className="divide-y divide-border-subtle overflow-hidden rounded-xl border border-border bg-card text-xs">
                  {searchResults.map((place) => (
                    <button
                      key={place.place_id}
                      type="button"
                      onClick={() => handleSelectPlaceResult(place)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left hover:bg-muted"
                    >
                      <span className="truncate font-semibold text-foreground">
                        {place.display_name}
                      </span>
                      <span className="shrink-0 font-bold text-primary">Usar cerco →</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Mapa Leaflet interactivo para trazar / arrastrar el cerco */}
            {showFenceMap && typeof window !== 'undefined' && import.meta.env.MODE !== 'test' && (
              <div className="space-y-1.5">
                <div className="h-80 min-h-[400px] w-full overflow-hidden rounded-xl border-2 border-border bg-muted">
                  <MapContainer
                    center={[editingZone.center_lat, editingZone.center_lng]}
                    zoom={14}
                    scrollWheelZoom
                    className="z-10 h-full w-full"
                  >
                    <TileLayer
                      attribution="&copy; OpenStreetMap"
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <MapBoundsRecenter bounds={editingZone.bounds} />
                    {/* Zonas fantasma vecinas para configurar límites sin solapamiento */}
                    {zones
                      .filter((z) => z.id !== editingZone.id && z.bounds)
                      .map((z) => (
                        <Rectangle
                          key={`fence-ghost-zone-${z.id}`}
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
                          <Tooltip direction="top">
                            Zona existente: {z.short_name} ({z.domain})
                          </Tooltip>
                        </Rectangle>
                      ))}
                    <TwoClickFenceDrawer
                      enabled={twoClickMode}
                      onCompleteFence={(b) => {
                        applyBoundsToEditingZone(b);
                        setTwoClickMode(false);
                      }}
                    />
                    <Rectangle
                      bounds={[
                        [editingZone.bounds.south, editingZone.bounds.west],
                        [editingZone.bounds.north, editingZone.bounds.east],
                      ]}
                      pathOptions={{
                        color: '#FF5C33',
                        weight: 2.5,
                        fillOpacity: 0.16,
                      }}
                    />
                    {/* Esquina Noroeste arrastrable */}
                    <Marker
                      position={[editingZone.bounds.north, editingZone.bounds.west]}
                      draggable
                      icon={nwIcon}
                      eventHandlers={{
                        dragend(e) {
                          const pos = e.target.getLatLng();
                          applyBoundsToEditingZone({
                            ...editingZone.bounds,
                            north: Number(pos.lat.toFixed(5)),
                            west: Number(pos.lng.toFixed(5)),
                          });
                        },
                      }}
                    />
                    {/* Esquina Sureste arrastrable */}
                    <Marker
                      position={[editingZone.bounds.south, editingZone.bounds.east]}
                      draggable
                      icon={seIcon}
                      eventHandlers={{
                        dragend(e) {
                          const pos = e.target.getLatLng();
                          applyBoundsToEditingZone({
                            ...editingZone.bounds,
                            south: Number(pos.lat.toFixed(5)),
                            east: Number(pos.lng.toFixed(5)),
                          });
                        },
                      }}
                    />
                  </MapContainer>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Arrastra los cuadros <strong>NO</strong> (Noroeste) y <strong>SE</strong> (Sureste) o usa <em>Trazar cerco con 2 clics</em> para ajustar los límites automáticamente.
                </p>
              </div>
            )}

            {/* Inputs rellenados automáticamente desde Leaflet */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['north', 'south', 'east', 'west'] as const).map((dir) => (
                <div key={dir}>
                  <label className="mb-1 block text-[11px] font-bold text-muted-foreground uppercase">
                    Tope{' '}
                    {dir === 'north'
                      ? 'Norte'
                      : dir === 'south'
                        ? 'Sur'
                        : dir === 'east'
                          ? 'Este'
                          : 'Oeste'}
                  </label>
                  <input
                    type="number"
                    step="0.0005"
                    value={editingZone.bounds[dir]}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      const nextBounds = {
                        ...editingZone.bounds,
                        [dir]: val,
                      };
                      setEditingZone({
                        ...editingZone,
                        center_lat: Number(
                          ((nextBounds.north + nextBounds.south) / 2).toFixed(5),
                        ),
                        center_lng: Number(
                          ((nextBounds.east + nextBounds.west) / 2).toFixed(5),
                        ),
                        bounds: nextBounds,
                      });
                    }}
                    className="h-9 w-full rounded-xl border-2 border-border bg-card px-2.5 font-mono text-xs text-foreground"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Datos de Pago */}
          <div>
            <p className="mb-2 text-xs font-black text-foreground uppercase">
              Datos de Cobro de la Zona (mostrados al activar plan)
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-muted-foreground uppercase">
                  Titular
                </label>
                <input
                  type="text"
                  value={editingZone.payment_info.holder_name}
                  onChange={(e) =>
                    setEditingZone({
                      ...editingZone,
                      payment_info: {
                        ...editingZone.payment_info,
                        holder_name: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-muted-foreground uppercase">
                  CI / RIF
                </label>
                <input
                  type="text"
                  value={editingZone.payment_info.holder_id}
                  onChange={(e) =>
                    setEditingZone({
                      ...editingZone,
                      payment_info: {
                        ...editingZone.payment_info,
                        holder_id: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-muted-foreground uppercase">
                  Banco Pago Móvil
                </label>
                <input
                  type="text"
                  value={editingZone.payment_info.pago_movil_bank}
                  onChange={(e) =>
                    setEditingZone({
                      ...editingZone,
                      payment_info: {
                        ...editingZone.payment_info,
                        pago_movil_bank: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-muted-foreground uppercase">
                  Teléfono Pago Móvil
                </label>
                <input
                  type="text"
                  value={editingZone.payment_info.pago_movil_phone}
                  onChange={(e) =>
                    setEditingZone({
                      ...editingZone,
                      payment_info: {
                        ...editingZone.payment_info,
                        pago_movil_phone: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-muted-foreground uppercase">
                  Zelle
                </label>
                <input
                  type="text"
                  value={editingZone.payment_info.zelle_email ?? ''}
                  onChange={(e) =>
                    setEditingZone({
                      ...editingZone,
                      payment_info: {
                        ...editingZone.payment_info,
                        zelle_email: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-muted-foreground uppercase">
                  Binance Pay
                </label>
                <input
                  type="text"
                  value={editingZone.payment_info.binance_id ?? ''}
                  onChange={(e) =>
                    setEditingZone({
                      ...editingZone,
                      payment_info: {
                        ...editingZone.payment_info,
                        binance_id: e.target.value,
                      },
                    })
                  }
                  className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
            </div>
          </div>

          {saveError && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-bold text-destructive">
              {saveError}
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={Boolean(duplicateZoneMatch) || upsertZone.isPending}
              onClick={() => void handleSave()}
            >
              <Save className="h-4 w-4" />
              {upsertZone.isPending ? 'Guardando...' : 'Guardar configuración de zona'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
