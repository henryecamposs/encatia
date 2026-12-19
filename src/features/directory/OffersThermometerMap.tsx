// Fecha y hora: 2026-12-19 05:58:34-04:00 (America/Caracas)
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Business, RankedOffer } from '@/domain/types';

export interface OfferMapPoint {
  businessId: string;
  slug: string;
  name: string;
  lat: number;
  lng: number;
  offerCount: number;
  ratio: number; // 0 (mínimo = amarillo) .. 1 (máximo = rojo)
  color: string;
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

/**
 * Escala termómetro relativa: Amarillo (#F5E027) -> Naranja (#FF6B1A) -> Rojo (#D90429).
 * `ratio` va de 0 (menor cantidad de ofertas en el mapa) a 1 (mayor cantidad).
 */
export function getOfferHeatColor(ratio: number): string {
  const clamped = Math.max(0, Math.min(1, ratio));
  if (clamped <= 0.5) {
    const t = clamped / 0.5;
    const r = lerpChannel(245, 255, t);
    const g = lerpChannel(224, 107, t);
    const b = lerpChannel(39, 26, t);
    return `rgb(${r}, ${g}, ${b})`;
  }
  const t = (clamped - 0.5) / 0.5;
  const r = lerpChannel(255, 217, t);
  const g = lerpChannel(107, 4, t);
  const b = lerpChannel(26, 41, t);
  return `rgb(${r}, ${g}, ${b})`;
}

/** Calcula los puntos y el color relativo tipo termómetro para cada negocio con ofertas activas. */
export function buildOfferHeatPoints(
  businesses: Business[],
  offers: RankedOffer[],
): OfferMapPoint[] {
  const counts = new Map<string, number>();
  for (const offer of offers) {
    counts.set(offer.business_id, (counts.get(offer.business_id) ?? 0) + 1);
  }

  const candidates: Array<{ biz: Business; count: number }> = [];
  for (const biz of businesses) {
    const count = counts.get(biz.id) ?? 0;
    if (count <= 0) continue;
    if (typeof biz.latitude !== 'number' || typeof biz.longitude !== 'number') continue;
    candidates.push({ biz, count });
  }

  if (candidates.length === 0) return [];

  const minCount = Math.min(...candidates.map((c) => c.count));
  const maxCount = Math.max(...candidates.map((c) => c.count));
  const span = maxCount - minCount;

  return candidates
    .map(({ biz, count }) => {
      const ratio = span === 0 ? 0.5 : (count - minCount) / span;
      return {
        businessId: biz.id,
        slug: biz.slug,
        name: biz.name,
        lat: biz.latitude!,
        lng: biz.longitude!,
        offerCount: count,
        ratio,
        color: getOfferHeatColor(ratio),
      };
    })
    .sort((a, b) => a.offerCount - b.offerCount); // los más rojos quedan encima
}

interface OffersThermometerMapProps {
  centerLat: number;
  centerLng: number;
  businesses: Business[];
  offers: RankedOffer[];
}

export function OffersThermometerMap({
  centerLat,
  centerLng,
  businesses,
  offers,
}: OffersThermometerMapProps) {
  const points = useMemo(
    () => buildOfferHeatPoints(businesses, offers),
    [businesses, offers],
  );

  const mapCenter = useMemo<[number, number]>(() => {
    if (points.length === 0) return [centerLat, centerLng];
    const avgLat = points.reduce((sum, p) => sum + p.lat, 0) / points.length;
    const avgLng = points.reduce((sum, p) => sum + p.lng, 0) / points.length;
    return [avgLat, avgLng];
  }, [points, centerLat, centerLng]);

  if (typeof window === 'undefined') return null;

  return (
    <div className="hard-card-hero overflow-hidden">
      <div className="relative h-[260px] w-full sm:h-[320px]">
        <MapContainer
          center={mapCenter}
          zoom={14}
          scrollWheelZoom={true}
          className="h-full w-full z-0"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {points.map((pt) => (
            <CircleMarker
              key={pt.businessId}
              center={[pt.lat, pt.lng]}
              radius={7 + Math.round(pt.ratio * 6)}
              pathOptions={{
                color: '#121417',
                weight: 1.5,
                fillColor: pt.color,
                fillOpacity: 0.7,
              }}
            >
              <Popup>
                <div className="min-w-[140px] space-y-1.5 text-xs">
                  <p className="font-extrabold text-[#121417]">{pt.name}</p>
                  <p className="inline-flex items-center gap-1 rounded-full bg-[#fde8ec] px-2 py-0.5 text-[11px] font-black text-[#a1021f]">
                    {pt.offerCount} {pt.offerCount === 1 ? 'oferta' : 'ofertas'}
                  </p>
                  <div>
                    <Link
                      to={`/comercio/${pt.slug}`}
                      className="inline-block font-extrabold text-[#c4330c] underline"
                    >
                      Ver vitrina
                    </Link>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>

        {/* Termómetro visual con etiqueta compacta Ofertas calientes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 z-[400] flex flex-col items-end gap-1 rounded-xl border-2 border-[#121417] bg-white/95 px-2.5 py-1.5 shadow-[2px_2px_0_#121417]"
        >
          <span className="text-[10px] leading-none font-black tracking-wide text-[#121417] uppercase">
            Ofertas calientes
          </span>
          <div className="flex h-3 w-32 items-center overflow-hidden rounded-full border-[1.5px] border-[#121417] bg-white p-[1px]">
            <div
              className="h-full w-full rounded-full"
              style={{
                background: 'linear-gradient(90deg, #F5E027 0%, #FF6B1A 50%, #D90429 100%)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
