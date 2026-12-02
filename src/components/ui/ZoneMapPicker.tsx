import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Rectangle, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Crosshair, MapPin } from 'lucide-react';
import type { ZoneConfig } from '@/domain/types';

interface ZoneMapPickerProps {
  zone: ZoneConfig;
  latitude?: number;
  longitude?: number;
  onChange: (coords: { latitude: number; longitude: number; mapsUrl: string }) => void;
}

const URBAN_PIN_ICON = L.divIcon({
  className: 'encatia-map-pin',
  html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#FF5C33;border:3px solid #121417;transform:rotate(-45deg);box-shadow:2px 2px 0 #121417;display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#FFFFFF;transform:rotate(45deg);"></div></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

function clampToZone(lat: number, lng: number, zone: ZoneConfig): { lat: number; lng: number; clamped: boolean } {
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
  onChange,
}: ZoneMapPickerProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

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
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-foreground">
          <MapPin className="h-3.5 w-3.5 text-primary" />
          Ubicación exacta en mapa ({zone.short_name})
        </label>
        <button
          type="button"
          onClick={handleUseGps}
          disabled={locating}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-muted px-2.5 text-[11px] font-bold text-foreground hover:bg-primary hover:text-primary-foreground"
        >
          <Crosshair className="h-3.5 w-3.5" />
          {locating ? 'Ubicando...' : 'Usar mi GPS'}
        </button>
      </div>

      <div className="relative h-80 min-h-[300px] w-full overflow-hidden rounded-xl border-2 border-border bg-muted">
        <MapContainer
          center={[currentLat, currentLng]}
          zoom={14}
          scrollWheelZoom={true}
          maxBounds={zoneRectangle}
          maxBoundsViscosity={0.8}
          className="z-10 h-full w-full"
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
              dashArray: '6 6',
              fillOpacity: 0.04,
            }}
          />
          <Marker position={[currentLat, currentLng]} icon={URBAN_PIN_ICON} />
          <MapClickHandler zone={zone} onPick={handlePick} />
          <MapRecenter lat={currentLat} lng={currentLng} />
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>Toca dentro del recuadro naranja para marcar tu local en {zone.short_name}.</span>
        {latitude !== undefined && longitude !== undefined && (
          <span className="font-mono font-bold text-primary">
            {latitude.toFixed(5)}, {longitude.toFixed(5)}
          </span>
        )}
      </div>

      {notice && <p className="text-xs font-semibold text-success">{notice}</p>}
    </div>
  );
}
