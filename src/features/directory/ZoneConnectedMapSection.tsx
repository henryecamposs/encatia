// Fecha y hora: 2026-12-20 10:15:00-04:00 (America/Caracas)
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowRight, BadgeCheck, LocateFixed, Map as MapIcon, Minus, Plus } from 'lucide-react';
import { formatOfferPriceDisplay } from '@/domain/semantic-search';
import { isBusinessOpenNow } from '@/domain/time-caracas';
import { saveDeviceLocationIfStale } from '@/domain/location-storage';
import type { Business, RankedOffer } from '@/domain/types';
import { isGenericCategoryFallbackUrl } from '@/components/ui/SmartBusinessImage';

interface ZoneConnectedMapSectionProps {
  zoneShortName: string;
  centerLat: number;
  centerLng: number;
  exploreMapUrl: string;
  offers: RankedOffer[];
  businesses: Business[];
  userCoords?: { lat: number; lng: number } | null;
  onUserCoordsChange?: (coords: { lat: number; lng: number }) => void;
  formatDistanceFor: (lat?: number, lng?: number) => string | undefined;
}

type MapTab = 'offers' | 'open' | 'cashea' | 'businesses';

const DEFAULT_MAP_ZOOM = 17;

interface ConnectedMapItem {
  id: string;
  slug: string;
  businessName: string;
  isVerified: boolean;
  title: string;
  priceText: string;
  openNow: boolean;
  distance?: string;
  paymentHint: string;
  imageUrl: string;
  lat: number;
  lng: number;
}

function createPricePinIcon(label: string, isActive: boolean): L.DivIcon {
  const safeLabel = label.replace(/[<>&"']/g, '');
  const bg = isActive ? '#C9340E' : '#FFFFFF';
  const color = isActive ? '#FFFFFF' : '#111827';
  const shadow = isActive
    ? '0 8px 18px rgba(201,52,14,0.34)'
    : '0 4px 12px rgba(16,24,40,0.2)';
  return L.divIcon({
    className: 'enc-leaflet-price-pin',
    html: `<div style="display:inline-flex;align-items:center;justify-content:center;height:30px;padding:0 10px;border-radius:999px 999px 999px 5px;background:${bg};color:${color};font-family:Outfit,Plus Jakarta Sans,sans-serif;font-weight:800;font-size:12px;white-space:nowrap;border:2px solid #FFFFFF;box-shadow:${shadow};transform:translate(-50%,-100%);cursor:pointer;">${safeLabel}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function createUserLocationIcon(): L.DivIcon {
  return L.divIcon({
    className: 'enc-leaflet-user-pin',
    html: `<div style="position:relative;width:18px;height:18px;border-radius:999px;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 0 0 6px rgba(37,99,235,0.22),0 4px 10px rgba(16,24,40,0.25);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function MapViewportController({
  zoneShortName,
  centerLat,
  centerLng,
  selectedLat,
  selectedLng,
  selectionSeq,
  onMapReady,
}: {
  zoneShortName: string;
  centerLat: number;
  centerLng: number;
  selectedLat?: number;
  selectedLng?: number;
  selectionSeq: number;
  onMapReady: (map: L.Map) => void;
}) {
  const map = useMap();
  const lastZoneRef = useRef<string>(zoneShortName);
  const lastSeqRef = useRef<number>(0);

  useEffect(() => {
    onMapReady(map);
  }, [map, onMapReady]);

  // Solo centra en la zona cuando cambia la zona activa (no en cada re-render)
  useEffect(() => {
    if (lastZoneRef.current !== zoneShortName) {
      lastZoneRef.current = zoneShortName;
      map.setView([centerLat, centerLng], DEFAULT_MAP_ZOOM, { animate: false });
    }
  }, [map, zoneShortName, centerLat, centerLng]);

  // Solo mueve el mapa cuando el usuario selecciona explícitamente un comercio/oferta
  useEffect(() => {
    if (
      selectionSeq > 0 &&
      selectionSeq !== lastSeqRef.current &&
      typeof selectedLat === 'number' &&
      typeof selectedLng === 'number'
    ) {
      lastSeqRef.current = selectionSeq;
      map.setView([selectedLat, selectedLng], Math.max(map.getZoom(), DEFAULT_MAP_ZOOM), {
        animate: true,
      });
    }
  }, [map, selectionSeq, selectedLat, selectedLng]);

  return null;
}

export function ZoneConnectedMapSection({
  zoneShortName,
  centerLat,
  centerLng,
  exploreMapUrl,
  offers,
  businesses,
  userCoords,
  onUserCoordsChange,
  formatDistanceFor,
}: ZoneConnectedMapSectionProps) {
  const [mapTab, setMapTab] = useState<MapTab>('offers');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectionSeq, setSelectionSeq] = useState(0);
  const [leafletMap, setLeafletMap] = useState<L.Map | null>(null);
  const [userPinCoords, setUserPinCoords] = useState<{ lat: number; lng: number } | null>(
    userCoords ?? null,
  );
  const [locatingUser, setLocatingUser] = useState(false);
  const [mobileMapUnlocked, setMobileMapUnlocked] = useState(false);
  const lastTapTimeRef = useRef<number>(0);
  const mapBoxRef = useRef<HTMLDivElement>(null);

  const handleMobileShieldTap = () => {
    const now = Date.now();
    if (now - lastTapTimeRef.current <= 400) {
      setMobileMapUnlocked(true);
      lastTapTimeRef.current = 0;
    } else {
      lastTapTimeRef.current = now;
    }
  };

  useEffect(() => {
    if (userCoords) {
      setUserPinCoords(userCoords);
    }
  }, [userCoords]);

  const items = useMemo<ConnectedMapItem[]>(() => {
    if (mapTab === 'businesses') {
      return businesses
        .filter((b) => typeof b.latitude === 'number' && typeof b.longitude === 'number')
        .slice(0, 18)
        .map((biz) => {
          const rawImg = (biz.cover_image_url || biz.gallery_urls?.[0] || '').trim();
          const openNow = biz.schedule ? isBusinessOpenNow(biz.schedule) : false;
          const dist = formatDistanceFor(biz.latitude, biz.longitude);
          return {
            id: `biz-${biz.id}`,
            slug: biz.slug,
            businessName: biz.name,
            isVerified: biz.is_verified,
            title: biz.tagline || biz.name,
            priceText: biz.payment_methods.includes('cashea') ? 'Cashea' : biz.name.slice(0, 12),
            openNow,
            distance: dist,
            paymentHint: biz.payment_methods.includes('cashea') ? 'Cashea' : 'Pago Móvil',
            imageUrl: rawImg && !isGenericCategoryFallbackUrl(rawImg) ? rawImg : '',
            lat: biz.latitude!,
            lng: biz.longitude!,
          };
        });
    }

    const filtered = offers.filter((o) => {
      if (typeof o.business.latitude !== 'number' || typeof o.business.longitude !== 'number') {
        return false;
      }
      if (mapTab === 'open') return o.business.schedule ? isBusinessOpenNow(o.business.schedule) : true;
      if (mapTab === 'cashea') return o.business.payment_methods.includes('cashea');
      return true;
    });

    const offerPool =
      filtered.length > 0
        ? filtered
        : offers.filter(
          (o) => typeof o.business.latitude === 'number' && typeof o.business.longitude === 'number',
        );

    const mappedOffers = offerPool.slice(0, 15).map((offer) => {
      const rawImg = (offer.image_url || offer.business.cover_image_url || '').trim();
      const openNow = offer.business.schedule ? isBusinessOpenNow(offer.business.schedule) : false;
      const dist = formatDistanceFor(offer.business.latitude, offer.business.longitude);
      const price = formatOfferPriceDisplay(offer);
      return {
        id: `off-${offer.id}`,
        slug: offer.business.slug,
        businessName: offer.business.name,
        isVerified: offer.business.is_verified,
        title: offer.title,
        priceText: price.text,
        openNow,
        distance: dist,
        paymentHint: offer.business.payment_methods.includes('cashea') ? 'Cashea' : 'Efectivo $',
        imageUrl: rawImg && !isGenericCategoryFallbackUrl(rawImg) ? rawImg : '',
        lat: offer.business.latitude!,
        lng: offer.business.longitude!,
      };
    });

    // Añadimos comercios con coordenadas si hay pocas ofertas geolocalizadas
    if (mappedOffers.length < 4) {
      const existingSlugs = new Set(mappedOffers.map((m) => m.slug));
      for (const biz of businesses) {
        if (mappedOffers.length >= 12) break;
        if (existingSlugs.has(biz.slug)) continue;
        if (typeof biz.latitude !== 'number' || typeof biz.longitude !== 'number') continue;
        const rawImg = (biz.cover_image_url || biz.gallery_urls?.[0] || '').trim();
        mappedOffers.push({
          id: `biz-${biz.id}`,
          slug: biz.slug,
          businessName: biz.name,
          isVerified: biz.is_verified,
          title: biz.tagline || biz.name,
          priceText: biz.payment_methods.includes('cashea') ? 'Cashea' : 'Local',
          openNow: biz.schedule ? isBusinessOpenNow(biz.schedule) : false,
          distance: formatDistanceFor(biz.latitude, biz.longitude),
          paymentHint: biz.payment_methods.includes('cashea') ? 'Cashea' : 'Pago Móvil',
          imageUrl: rawImg && !isGenericCategoryFallbackUrl(rawImg) ? rawImg : '',
          lat: biz.latitude,
          lng: biz.longitude,
        });
      }
    }

    return mappedOffers;
  }, [mapTab, offers, businesses, formatDistanceFor]);

  const activeItem = items.find((i) => i.id === selectedId) ?? items[0] ?? null;

  const handleSelectItem = (id: string) => {
    setSelectedId(id);
    setSelectionSeq((n) => n + 1);
    mapBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleCenterOnMyLocation = () => {
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      setLocatingUser(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserPinCoords(coords);
          onUserCoordsChange?.(coords);
          saveDeviceLocationIfStale(coords.lat, coords.lng, true);
          leafletMap?.setView([coords.lat, coords.lng], DEFAULT_MAP_ZOOM, { animate: true });
          setLocatingUser(false);
        },
        () => {
          setLocatingUser(false);
          const fallback = userPinCoords ?? { lat: centerLat, lng: centerLng };
          leafletMap?.setView([fallback.lat, fallback.lng], DEFAULT_MAP_ZOOM, { animate: true });
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
      );
      return;
    }
    const fallback = userPinCoords ?? { lat: centerLat, lng: centerLng };
    leafletMap?.setView([fallback.lat, fallback.lng], DEFAULT_MAP_ZOOM, { animate: true });
  };

  if (items.length === 0) return null;

  return (
    <section id="mapa-zona" aria-labelledby="map-section-heading" className="scroll-mt-20">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2
            id="map-section-heading"
            className="font-display text-[22px] leading-[1.06] font-bold tracking-[-0.028em] text-foreground sm:text-[30px]"
          >
            Mapa de {zoneShortName}
          </h2>
        </div>
        <Link
          to={exploreMapUrl}
          className="inline-flex shrink-0 items-center gap-1 pb-0.5 text-xs font-extrabold whitespace-nowrap text-brand-strong hover:underline"
        >
          Mapa
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Tarjeta blanca unificada (100% sitio-web.html & sitio-movil.html) con Leaflet real */}
      <div className="grid grid-cols-1 gap-4 rounded-[24px] border border-border bg-card p-3 shadow-[var(--shadow-card)] sm:p-5 lg:grid-cols-[398px_minmax(0,1fr)] lg:gap-5">
        {/* Lista lateral */}
        <div className="order-2 flex flex-col lg:order-1">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'offers', label: 'Ofertas' },
                { id: 'open', label: 'Abierto ahora' },
                { id: 'cashea', label: 'Cashea' },
                { id: 'businesses', label: 'Comercios' },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  setMapTab(chip.id);
                  setSelectedId(null);
                }}
                className={`inline-flex h-7 cursor-pointer items-center rounded-full border px-2.5 text-[10.5px] font-bold transition-colors ${mapTab === chip.id
                  ? 'border-foreground bg-foreground text-background'
                  : 'border-border bg-card text-ink-2 hover:border-[var(--line-2)]'
                  }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-row gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory no-scrollbar lg:max-h-[372px] lg:flex-col lg:gap-2 lg:overflow-y-auto lg:pr-1">
            {items.map((item) => {
              const isSelected = activeItem?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectItem(item.id)}
                  className={`flex w-[260px] shrink-0 snap-start cursor-pointer items-center gap-2.5 rounded-[14px] border p-2 text-left transition-all lg:w-full ${isSelected
                    ? 'border-[#FFC9B6] bg-[#FFF8F5] shadow-[0_0_0_3px_rgba(255,92,51,0.08)] dark:border-brand/50 dark:bg-brand-soft/40'
                    : 'border-border bg-card hover:border-[var(--line-2)]'
                    }`}
                >
                  <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[11px] bg-soft-2">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        width={52}
                        height={52}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="font-display text-lg font-extrabold text-brand-strong">
                        {item.businessName.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-[10px] font-bold text-muted-foreground">
                      {item.businessName}
                    </span>
                    <b className="mt-0.5 block truncate text-[12px] font-extrabold text-foreground">
                      {item.title}
                    </b>
                    <em className="mt-0.5 flex items-center gap-1 truncate text-[9.5px] font-bold text-muted-foreground not-italic">
                      <span className={item.openNow ? 'font-extrabold text-success' : ''}>
                        ● {item.openNow ? 'Abierto' : 'Disponible'}
                      </span>
                      {item.distance && <span>· {item.distance}</span>}
                      <span>· {item.paymentHint}</span>
                    </em>
                  </div>
                  <span className="font-display shrink-0 text-[16px] font-extrabold text-brand-strong tabular-nums">
                    {item.priceText}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mapa Leaflet interactivo con marcadores de comercios/ofertas y ficha inferior clicable */}
        <div
          ref={mapBoxRef}
          className="relative isolate order-1 h-[400px] overflow-hidden rounded-[20px] border border-border bg-soft-2 sm:h-[410px] lg:order-2 lg:h-[430px]"
        >
          <MapContainer
            center={[activeItem?.lat ?? centerLat, activeItem?.lng ?? centerLng]}
            zoom={DEFAULT_MAP_ZOOM}
            scrollWheelZoom={false}
            zoomControl={false}
            className="z-0 h-full w-full"
          >
            <TileLayer
              attribution="&copy; OpenStreetMap"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapViewportController
              zoneShortName={zoneShortName}
              centerLat={centerLat}
              centerLng={centerLng}
              selectedLat={activeItem?.lat}
              selectedLng={activeItem?.lng}
              selectionSeq={selectionSeq}
              onMapReady={setLeafletMap}
            />
            {userPinCoords && (
              <Marker
                position={[userPinCoords.lat, userPinCoords.lng]}
                icon={createUserLocationIcon()}
                zIndexOffset={900}
              />
            )}
            {items.map((item) => {
              const isSelected = activeItem?.id === item.id;
              return (
                <Marker
                  key={`leaflet-pin-${item.id}`}
                  position={[item.lat, item.lng]}
                  icon={createPricePinIcon(item.priceText, isSelected)}
                  zIndexOffset={isSelected ? 500 : 10}
                  eventHandlers={{
                    click: () => {
                      setSelectedId(item.id);
                      setSelectionSeq((n) => n + 1);
                    },
                  }}
                />
              );
            })}
          </MapContainer>

          {/* Capa invisible móvil: permite fluir el scroll de la página hasta que el usuario dé doble toque */}
          {!mobileMapUnlocked && (
            <div
              aria-hidden="true"
              onClick={handleMobileShieldTap}
              className="absolute inset-0 z-[350] touch-pan-y bg-transparent sm:hidden"
            />
          )}

          {/* Botón Ver mapa completo flotante arriba izquierda del mapa */}
          <Link
            to={exploreMapUrl}
            className="absolute top-3.5 left-3.5 z-[400] inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-white/95 px-3 text-[11.5px] font-extrabold text-[#111827] shadow-[0_3px_10px_rgba(16,24,40,0.16)] backdrop-blur-xs transition-colors hover:border-primary hover:text-primary"
          >
            <MapIcon className="h-3.5 w-3.5 text-primary" />
            Mapa completo
          </Link>

          {/* Controles de zoom + centrar arriba derecha */}
          <div className="absolute top-3.5 right-3.5 z-[400] flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => leafletMap?.zoomIn()}
              aria-label="Acercar mapa"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] bg-white text-[#344054] shadow-[0_3px_10px_rgba(16,24,40,0.16)] hover:text-primary"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => leafletMap?.zoomOut()}
              aria-label="Alejar mapa"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] bg-white text-[#344054] shadow-[0_3px_10px_rgba(16,24,40,0.16)] hover:text-primary"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleCenterOnMyLocation}
              aria-label="Mi ubicación"
              title="Centrar en mi ubicación"
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] bg-white shadow-[0_3px_10px_rgba(16,24,40,0.16)] hover:text-primary ${
                locatingUser ? 'animate-pulse text-primary' : 'text-[#344054]'
              }`}
            >
              <LocateFixed className="h-4 w-4" />
            </button>
          </div>

          {/* Ficha inferior clicable del comercio seleccionado */}
          {activeItem && (
            <Link
              to={`/comercio/${activeItem.slug}`}
              className="absolute right-3 bottom-3 left-3 z-[400] flex max-w-[360px] items-center gap-2.5 rounded-[16px] border border-border bg-card/96 p-2.5 shadow-[0_10px_26px_rgba(16,24,40,0.18)] backdrop-blur-xs transition-transform hover:-translate-y-0.5"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[11px] bg-soft-2">
                {activeItem.imageUrl ? (
                  <img
                    src={activeItem.imageUrl}
                    alt={activeItem.title}
                    width={48}
                    height={48}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-display text-lg font-extrabold text-brand-strong">
                    {activeItem.businessName.slice(0, 1).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <b className="flex items-center gap-1 truncate text-[12px] font-extrabold text-foreground">
                  <span className="truncate">{activeItem.businessName}</span>
                  {activeItem.isVerified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-blue" />}
                </b>
                <span className="mt-0.5 block truncate text-[10px] font-semibold text-muted-foreground">
                  {activeItem.title} ·{' '}
                  <em className="font-display text-[12px] font-extrabold text-brand-strong not-italic">
                    {activeItem.priceText}
                  </em>
                  {activeItem.distance ? ` · ${activeItem.distance}` : ''}
                </span>
              </div>
              <span className="inline-flex h-8 shrink-0 items-center rounded-[10px] bg-brand-soft px-2.5 text-[10.5px] font-extrabold whitespace-nowrap text-brand-strong">
                Ver detalle
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
