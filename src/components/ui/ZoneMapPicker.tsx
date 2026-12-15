import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CircleMarker,
  MapContainer,
  Marker,
  Rectangle,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { ChevronDown, ChevronUp, Crosshair, MapPin } from 'lucide-react';
import { stripSystemGeoCodes } from '@/domain/geo-scanner';
import type { GeoAnchor, ZoneConfig } from '@/domain/types';
import { useGeoAnchors } from '@/data/queries';

interface ZoneMapPickerProps {
  zone: ZoneConfig;
  latitude?: number;
  longitude?: number;
  collapsible?: boolean;
  defaultExpanded?: boolean;
  showGlobalAnchors?: boolean;
  onChange: (coords: { latitude: number; longitude: number; mapsUrl: string }) => void;
}

const URBAN_PIN_ICON = L.divIcon({
  className: 'encatia-map-pin',
  html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#FF5C33;border:3px solid #121417;transform:rotate(-45deg);box-shadow:2px 2px 0 #121417;display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#FFFFFF;transform:rotate(45deg);"></div></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

function clampToZone(
  lat: number,
  lng: number,
  zone: ZoneConfig,
): { lat: number; lng: number; clamped: boolean } {
  const { north, south, east, west } = zone.bounds;
  const clampedLat = Math.min(north, Math.max(south, lat));
  const clampedLng = Math.min(east, Math.max(west, lng));
  return {
    lat: Number(clampedLat.toFixed(6)),
    lng: Number(clampedLng.toFixed(6)),
    clamped: clampedLat !== lat || clampedLng !== lng,
  };
}

function MapClickHandler({
  zone,
  onPick,
}: {
  zone: ZoneConfig;
  onPick: (lat: number, lng: number, wasClamped: boolean) => void;
}) {
  useMapEvents({
    click(e) {
      const { lat, lng, clamped } = clampToZone(e.latlng.lat, e.latlng.lng, zone);
      onPick(lat, lng, clamped);
    },
  });
  return null;
}

function MapRecenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);
  return null;
}

export function ZoneMapPicker({
  zone,
  latitude,
  longitude,
  collapsible = true,
  defaultExpanded = false,
  showGlobalAnchors = true,
  onChange,
}: ZoneMapPickerProps) {
  const [expanded, setExpanded] = useState(!collapsible || defaultExpanded);
  const [notice, setNotice] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const { data: anchors = [] } = useGeoAnchors(
    showGlobalAnchors && expanded && zone.id ? { zoneId: zone.id } : undefined,
  );
  const visibleAnchors = useMemo<GeoAnchor[]>(
    () => (showGlobalAnchors ? anchors.filter((a) => a.is_active).slice(0, 60) : []),
    [anchors, showGlobalAnchors],
  );

  const currentLat = latitude ?? zone.center_lat;
  const currentLng = longitude ?? zone.center_lng;

  const zoneRectangle: [[number, number], [number, number]] = useMemo(
    () => [
      [zone.bounds.south, zone.bounds.west],
      [zone.bounds.north, zone.bounds.east],
    ],
    [zone.bounds],
  );

  const handlePick = (lat: number, lng: number, wasClamped: boolean) => {
    setNotice(
      wasClamped
        ? `Ubicación ajustada al cerco permitido de ${zone.short_name}.`
        : `Pin fijado en ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    );
    onChange({
      latitude: lat,
      longitude: lng,
      mapsUrl: `https://maps.google.com/?q=${lat},${lng}`,
    });
  };

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setNotice('Tu navegador no soporta GPS; haz clic directo en el mapa.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { lat, lng, clamped } = clampToZone(
          pos.coords.latitude,
          pos.coords.longitude,
          zone,
        );
        handlePick(lat, lng, clamped);
      },
      () => {
        setLocating(false);
        setNotice('No se pudo obtener GPS. Toca directamente el punto en el mapa.');
      },
      { timeout: 6000, enableHighAccuracy: true },
    );
  };

  return (
    <div className="space-y-2 rounded-xl border border-border-subtle bg-background-elevated/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-foreground">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            Ubicación exacta en mapa ({zone.short_name})
          </label>
          <span className="font-mono text-[10px] font-bold text-muted-foreground">
            {currentLat.toFixed(5)}, {currentLng.toFixed(5)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {expanded && (
            <button
              type="button"
              onClick={handleUseGps}
              disabled={locating}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
            >
              <Crosshair className="h-3.5 w-3.5 text-primary" />
              {locating ? 'Buscando GPS...' : 'Usar mi GPS actual'}
            </button>
          )}
          {collapsible && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-extrabold text-primary transition-colors hover:bg-primary/20"
            >
              {expanded ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  Contraer mapa
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  Expandir mapa para reubicar
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <>
          <div className="relative h-64 w-full overflow-hidden rounded-xl border-2 border-border">
            <MapContainer
              center={[currentLat, currentLng]}
              zoom={15}
              scrollWheelZoom={false}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution="&copy; OpenStreetMap"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Rectangle
                bounds={zoneRectangle}
                pathOptions={{
                  color: '#FF5C33',
                  weight: 2,
                  dashArray: '6 4',
                  fillOpacity: 0.04,
                }}
              />
              {visibleAnchors.map((anchor) => (
                <CircleMarker
                  key={anchor.id}
                  center={[anchor.latitude, anchor.longitude]}
                  radius={anchor.is_popular ? 6 : 4}
                  pathOptions={{
                    color: '#FFB800',
                    fillColor: '#121417',
                    fillOpacity: 0.9,
                    weight: 2,
                  }}
                >
                  <Tooltip direction="top" offset={[0, -4]}>
                    <span className="text-[11px] font-bold">
                      {stripSystemGeoCodes(anchor.name)}
                      {anchor.is_popular ? ' ★' : ''}
                    </span>
                  </Tooltip>
                </CircleMarker>
              ))}
              <Marker
                position={[currentLat, currentLng]}
                icon={URBAN_PIN_ICON}
                draggable
                eventHandlers={{
                  dragend(e) {
                    const marker = e.target as L.Marker;
                    const pos = marker.getLatLng();
                    const { lat, lng, clamped } = clampToZone(pos.lat, pos.lng, zone);
                    handlePick(lat, lng, clamped);
                  },
                }}
              />
              <MapClickHandler zone={zone} onPick={handlePick} />
              <MapRecenter lat={currentLat} lng={currentLng} />
            </MapContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span>
              Toca el mapa o arrastra el pin para reubicar. Puntos dorados = referencias globales (
              {visibleAnchors.length}).
            </span>
          </div>
          {notice && <p className="text-[11px] font-semibold text-primary">{notice}</p>}
        </>
      )}
    </div>
  );
}
