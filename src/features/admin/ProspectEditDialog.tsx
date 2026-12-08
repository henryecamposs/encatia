// Fecha y hora: 2026-12-02 09:56:00-04:00
import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CircleMarker,
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  Check,
  Globe,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { getMergedBusinessCategories } from '@/domain/constants';
import {
  buildLandmarkReferenceFromAnchors,
  formatHumanAddress,
  haversineMeters,
} from '@/domain/geo-scanner';
import {
  useBusinessCategories,
  useBusinesses,
  useEnrichWithGooglePlacesMutation,
  useGeoAnchors,
  useRawBusinesses,
  useUpdateRawBusinessMutation,
  useUpsertGeoAnchorMutation,
} from '@/data/queries';
import type {
  BusinessCategory,
  GeoAnchor,
  GeoAnchorType,
  NearestAnchorRef,
  RawBusiness,
  RawBusinessStatus,
} from '@/domain/types';

interface ProspectEditDialogProps {
  prospect: RawBusiness | null;
  onClose: () => void;
  onSaved: (updated: RawBusiness, message: string) => void;
}

const BUSINESS_PIN_ICON = L.divIcon({
  className: 'encatia-prospect-pin',
  html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#FF5C33;border:3px solid #121417;transform:rotate(-45deg);box-shadow:2px 2px 0 #121417;display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#FFFFFF;transform:rotate(45deg);"></div></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

const ANCHOR_PIN_ICON = L.divIcon({
  className: 'encatia-anchor-pin',
  html: `<div style="width:20px;height:20px;border-radius:9999px;background:#0F766E;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const SELECTED_ANCHOR_PIN_ICON = L.divIcon({
  className: 'encatia-anchor-pin-selected',
  html: `<div style="width:22px;height:22px;border-radius:9999px;background:#16A34A;border:3px solid #121417;box-shadow:0 2px 8px rgba(0,0,0,0.45);"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const DRAFT_ANCHOR_PIN_ICON = L.divIcon({
  className: 'encatia-anchor-pin-draft',
  html: `<div style="width:22px;height:22px;border-radius:9999px;background:#EAB308;border:3px solid #121417;box-shadow:0 2px 8px rgba(0,0,0,0.45);"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const ANCHOR_TYPES: Array<{ value: GeoAnchorType; label: string }> = [
  { value: 'LANDMARK', label: 'Punto de referencia' },
  { value: 'PLAZA', label: 'Plaza / Esquina' },
  { value: 'METRO', label: 'Estación Metro' },
  { value: 'BANK', label: 'Banco' },
  { value: 'MALL', label: 'Centro Comercial' },
  { value: 'HOSPITAL', label: 'Clínica / Hospital' },
  { value: 'UNIVERSITY', label: 'Universidad / Liceo' },
  { value: 'MARKET', label: 'Mercado' },
  { value: 'TERMINAL', label: 'Terminal / Parada' },
  { value: 'PUBLIC_OFFICE', label: 'Ente Público' },
  { value: 'RETAIL_CHAIN', label: 'Comercio Ancla' },
];

function MapClickListener({
  onMapClick,
}: {
  onMapClick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onMapClick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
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

export function ProspectEditDialog({ prospect, onClose, onSaved }: ProspectEditDialogProps) {
  const updateRaw = useUpdateRawBusinessMutation();
  const enrichPlaces = useEnrichWithGooglePlacesMutation();
  const upsertAnchor = useUpsertGeoAnchorMutation();
  const { data: dynamicCategories } = useBusinessCategories();
  const availableCategories = getMergedBusinessCategories(dynamicCategories);

  const { data: zoneAnchors = [] } = useGeoAnchors(
    prospect ? { zoneId: prospect.zone_id } : undefined,
  );
  const { data: zoneBusinesses = [] } = useBusinesses(true, prospect?.zone_id);
  const { data: zoneRawBusinesses = [] } = useRawBusinesses(
    prospect ? { zoneId: prospect.zone_id } : undefined,
  );

  // Campos editables del prospecto
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [suggestedCategory, setSuggestedCategory] = useState<BusinessCategory>('comercio-general');
  const [status, setStatus] = useState<RawBusinessStatus>('RAW');
  const [phoneRaw, setPhoneRaw] = useState('');
  const [whatsappE164, setWhatsappE164] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [instagramFollowers, setInstagramFollowers] = useState('');
  const [tiktokUrl, setTiktokUrl] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [isGbpClaimed, setIsGbpClaimed] = useState(false);
  const [addressRaw, setAddressRaw] = useState('');
  const [descriptionRaw, setDescriptionRaw] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [rating, setRating] = useState('');
  const [reviewsCount, setReviewsCount] = useState('0');
  const [latitude, setLatitude] = useState(10.5125);
  const [longitude, setLongitude] = useState(-66.9462);
  const [nearestAnchors, setNearestAnchors] = useState<NearestAnchorRef[]>([]);
  const [landmarkReference, setLandmarkReference] = useState('');

  // Modo de interacción en el mapa: mover local vs agregar puntos de referencia
  const [mapMode, setMapMode] = useState<'business' | 'anchor'>('anchor');
  const [draftAnchorCoords, setDraftAnchorCoords] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [newAnchorName, setNewAnchorName] = useState('');
  const [newAnchorType, setNewAnchorType] = useState<GeoAnchorType>('LANDMARK');
  const [localError, setLocalError] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!prospect) return;
    setName(prospect.name || '');
    setCategory(prospect.category || '');
    setSuggestedCategory(prospect.suggested_category || 'comercio-general');
    setStatus(prospect.status);
    setPhoneRaw(prospect.phone_raw || '');
    setWhatsappE164(prospect.whatsapp_e164 || '');
    setEmail(prospect.email || '');
    setWebsite(prospect.website || '');
    setInstagramHandle(prospect.instagram_handle || '');
    setInstagramFollowers(
      prospect.instagram_followers ? String(prospect.instagram_followers) : '',
    );
    setTiktokUrl(prospect.tiktok_url || '');
    setGoogleMapsUrl(prospect.google_maps_url || '');
    setIsGbpClaimed(Boolean(prospect.is_gbp_claimed));
    setAddressRaw(formatHumanAddress(prospect.address_raw));
    setDescriptionRaw(prospect.description_raw || '');
    setPriceRange(prospect.price_range || '');
    setKeywordsText((prospect.detected_keywords ?? []).join(', '));
    setRating(prospect.rating !== undefined && prospect.rating !== null ? String(prospect.rating) : '');
    setReviewsCount(String(prospect.reviews_count ?? 0));
    setLatitude(prospect.latitude || 10.5125);
    setLongitude(prospect.longitude || -66.9462);
    setNearestAnchors(prospect.nearest_anchors ?? []);
    setLandmarkReference(formatHumanAddress(prospect.landmark_reference));
    setDraftAnchorCoords(null);
    setNewAnchorName('');
    setLocalError(null);
    setLocalNotice(null);
  }, [prospect]);

  const selectedAnchorIds = useMemo(
    () => new Set(nearestAnchors.map((a) => a.anchor_id)),
    [nearestAnchors],
  );

  const nearbyLocalPlaces = useMemo(() => {
    if (!prospect) return [];
    const seen = new Set<string>();
    const list: Array<{ id: string; name: string; latitude: number; longitude: number }> = [];
    for (const r of zoneRawBusinesses) {
      if (r.id === prospect.id || !r.latitude || !r.longitude) continue;
      const key = `${r.name.toLowerCase()}-${r.latitude.toFixed(4)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({ id: r.id, name: r.name, latitude: r.latitude, longitude: r.longitude });
    }
    for (const b of zoneBusinesses) {
      if (!b.latitude || !b.longitude) continue;
      const key = `${b.name.toLowerCase()}-${b.latitude.toFixed(4)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({ id: b.id, name: b.name, latitude: b.latitude, longitude: b.longitude });
    }
    return list;
  }, [prospect, zoneRawBusinesses, zoneBusinesses]);

  if (!prospect) return null;

  const syncLandmarkFromAnchors = (nextAnchors: NearestAnchorRef[]) => {
    setNearestAnchors(nextAnchors);
    const computed = buildLandmarkReferenceFromAnchors(
      nextAnchors,
      prospect.sector_slug,
      addressRaw,
    );
    if (computed) setLandmarkReference(computed);
  };

  const toggleAnchorAssociation = (anchor: GeoAnchor) => {
    if (selectedAnchorIds.has(anchor.id)) {
      const next = nearestAnchors.filter((a) => a.anchor_id !== anchor.id);
      syncLandmarkFromAnchors(next);
      return;
    }
    const distance = Math.round(
      haversineMeters(latitude, longitude, anchor.latitude, anchor.longitude),
    );
    const next: NearestAnchorRef[] = [
      ...nearestAnchors,
      {
        anchor_id: anchor.id,
        name: anchor.name,
        anchor_type: anchor.anchor_type,
        distance_m: distance,
      },
    ].sort((a, b) => a.distance_m - b.distance_m);
    syncLandmarkFromAnchors(next);
  };

  const handleMapClick = (lat: number, lng: number) => {
    setLocalError(null);
    if (mapMode === 'business') {
      setLatitude(lat);
      setLongitude(lng);
      // Recalcular distancias de puntos asociados
      const recalculated = nearestAnchors
        .map((ref) => {
          const match = zoneAnchors.find((a) => a.id === ref.anchor_id);
          if (!match) return ref;
          return {
            ...ref,
            distance_m: Math.round(haversineMeters(lat, lng, match.latitude, match.longitude)),
          };
        })
        .sort((a, b) => a.distance_m - b.distance_m);
      syncLandmarkFromAnchors(recalculated);
      setLocalNotice(`Ubicación del local actualizada (${lat}, ${lng}).`);
    } else {
      setDraftAnchorCoords({ lat, lng });
      setLocalNotice(
        `Coordenada marcada (${lat}, ${lng}). Escribe el nombre del punto de referencia y pulsa "Agregar punto".`,
      );
    }
  };

  const handleCreateAnchorOnMap = async () => {
    setLocalError(null);
    const trimmed = newAnchorName.trim();
    if (trimmed.length < 2) {
      setLocalError('Escribe un nombre válido para el punto de referencia.');
      return;
    }
    const targetCoords = draftAnchorCoords ?? { lat: latitude, lng: longitude };
    try {
      const created = await upsertAnchor.mutateAsync({
        state_id: prospect.state_id,
        zone_id: prospect.zone_id,
        sector_id: prospect.sector_id,
        block_id: prospect.block_id,
        sector_slug: prospect.sector_slug,
        name: trimmed,
        anchor_type: newAnchorType,
        address_short: addressRaw.trim() || prospect.sector_slug,
        latitude: targetCoords.lat,
        longitude: targetCoords.lng,
        is_popular: true,
        is_active: true,
      });

      const distance = Math.round(
        haversineMeters(latitude, longitude, created.latitude, created.longitude),
      );
      const nextAnchors: NearestAnchorRef[] = [
        ...nearestAnchors.filter((a) => a.anchor_id !== created.id),
        {
          anchor_id: created.id,
          name: created.name,
          anchor_type: created.anchor_type,
          distance_m: distance,
        },
      ].sort((a, b) => a.distance_m - b.distance_m);
      syncLandmarkFromAnchors(nextAnchors);
      setNewAnchorName('');
      setDraftAnchorCoords(null);
      setLocalNotice(`Punto de referencia "${created.name}" agregado y asociado al local.`);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'No se pudo crear el punto de referencia.',
      );
    }
  };

  const handleAutoEnrich = async () => {
    setLocalError(null);
    try {
      const updated = await enrichPlaces.mutateAsync(prospect.id);
      setWhatsappE164(updated.whatsapp_e164 || '');
      setPhoneRaw(updated.phone_raw || '');
      setWebsite(updated.website || '');
      setInstagramHandle(updated.instagram_handle || '');
      setInstagramFollowers(
        updated.instagram_followers ? String(updated.instagram_followers) : '',
      );
      setGoogleMapsUrl(updated.google_maps_url || '');
      if (updated.rating !== undefined && updated.rating !== null) {
        setRating(String(updated.rating));
      }
      setReviewsCount(String(updated.reviews_count ?? 0));
      setStatus(updated.status);
      setLocalNotice('Datos enriquecidos automáticamente. Revisa y guarda los cambios.');
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'No se pudo auto-completar desde Google Places.',
      );
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (name.trim().length < 2) {
      setLocalError('El nombre del comercio es obligatorio.');
      return;
    }

    const parsedKeywords = keywordsText
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    const parsedRating = rating.trim() ? Number(rating) : null;
    const parsedReviews = Number(reviewsCount) || 0;
    const parsedFollowers = instagramFollowers.trim() ? Number(instagramFollowers) : null;

    try {
      const updated = await updateRaw.mutateAsync({
        rawId: prospect.id,
        input: {
          name: name.trim(),
          category: category.trim() || 'comercio-general',
          suggested_category: suggestedCategory,
          status,
          phone_raw: phoneRaw.trim() || null,
          whatsapp_e164: whatsappE164.trim() || null,
          whatsapp_verified: Boolean(whatsappE164.trim()),
          email: email.trim() || null,
          website: website.trim() || null,
          instagram_handle: instagramHandle.trim().replace(/^@/, '') || null,
          instagram_followers:
            parsedFollowers !== null && Number.isFinite(parsedFollowers) ? parsedFollowers : null,
          tiktok_url: tiktokUrl.trim() || null,
          google_maps_url: googleMapsUrl.trim() || null,
          is_gbp_claimed: isGbpClaimed,
          address_raw: addressRaw.trim(),
          description_raw: descriptionRaw.trim() || null,
          price_range: priceRange.trim() || null,
          detected_keywords: parsedKeywords,
          rating: parsedRating !== null && Number.isFinite(parsedRating) ? parsedRating : null,
          reviews_count: parsedReviews,
          latitude,
          longitude,
          nearest_anchors: nearestAnchors,
          landmark_reference: landmarkReference.trim() || addressRaw.trim(),
        },
      });
      onSaved(
        updated,
        `Cambios guardados en área de escaneo para "${updated.name}".`,
      );
      onClose();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'No se pudieron guardar los cambios.');
    }
  };

  return (
    <Dialog
      open={Boolean(prospect)}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
      title={`Editar Prospecto: ${prospect.name}`}
      subtitle="Todos los cambios permanecen en el área de escaneo hasta que apruebes y publiques el comercio en el directorio."
    >
      <form onSubmit={handleSave} className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="warning">Área de Escaneo (Sin publicar)</Badge>
            <span className="font-mono text-[11px] text-muted-foreground">
              Sector: {prospect.sector_slug} · Motor: {prospect.source_engine}
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={enrichPlaces.isPending}
            onClick={() => void handleAutoEnrich()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Auto-completar datos
          </Button>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          {/* Columna Izquierda: Todos los datos editables del local */}
          <div className="space-y-3 lg:col-span-6">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Nombre del Local *
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Categoría en Mapa
                </label>
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Categoría Directorio
                </label>
                <select
                  value={suggestedCategory}
                  onChange={(e) => setSuggestedCategory(e.target.value as BusinessCategory)}
                  className="h-9 w-full rounded-xl border border-border bg-card px-2.5 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                >
                  {availableCategories.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Teléfono Local
                </label>
                <input
                  value={phoneRaw}
                  onChange={(e) => setPhoneRaw(e.target.value)}
                  placeholder="0212-0000000"
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  WhatsApp (E.164 / VE)
                </label>
                <input
                  value={whatsappE164}
                  onChange={(e) => setWhatsappE164(e.target.value)}
                  placeholder="0414-1234567"
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Página Web del Local
                </label>
                <div className="relative">
                  <Globe className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://milocal.com"
                    className="h-9 w-full rounded-xl border border-border bg-card pr-3 pl-8 text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Correo Electrónico
                </label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contacto@local.com"
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Instagram (@usuario)
                </label>
                <input
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value)}
                  placeholder="usuario_ig"
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Seguidores Instagram
                </label>
                <input
                  type="number"
                  value={instagramFollowers}
                  onChange={(e) => setInstagramFollowers(e.target.value)}
                  placeholder="1200"
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  TikTok URL
                </label>
                <input
                  value={tiktokUrl}
                  onChange={(e) => setTiktokUrl(e.target.value)}
                  placeholder="https://tiktok.com/@..."
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Estado en Escaneo
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as RawBusinessStatus)}
                  className="h-9 w-full rounded-xl border border-border bg-card px-2.5 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="RAW">Por revisar (RAW)</option>
                  <option value="ENRICHED">Listo para publicar (ENRICHED)</option>
                  <option value="DISCARDED">Descartado</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Dirección Exacta
                </label>
                <input
                  value={addressRaw}
                  onChange={(e) => setAddressRaw(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Descripción del Comercio
                </label>
                <textarea
                  rows={2}
                  value={descriptionRaw}
                  onChange={(e) => setDescriptionRaw(e.target.value)}
                  placeholder="Descripción breve o servicios destacados..."
                  className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Google Business Rating
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Opiniones Google
                </label>
                <input
                  type="number"
                  min="0"
                  value={reviewsCount}
                  onChange={(e) => setReviewsCount(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Rango de Precios
                </label>
                <input
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value)}
                  placeholder="$$ / Económico"
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-2 font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={isGbpClaimed}
                    onChange={(e) => setIsGbpClaimed(e.target.checked)}
                    className="h-4 w-4 rounded border-border"
                  />
                  Ficha Google reclamada
                </label>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Palabras Clave / Promos (separadas por coma)
                </label>
                <input
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="cashea, delivery, pago-movil, 24-horas"
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-foreground uppercase">
                  URL Google Maps
                </label>
                <input
                  value={googleMapsUrl}
                  onChange={(e) => setGoogleMapsUrl(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Columna Derecha: Mapa interactivo del local + Puntos de Referencia con nombres */}
          <div className="space-y-3 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-black text-foreground uppercase">
                Ubicación y Puntos de Referencia
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMapMode('anchor')}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                    mapMode === 'anchor'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground'
                  }`}
                >
                  + Agregar referencia en mapa
                </button>
                <button
                  type="button"
                  onClick={() => setMapMode('business')}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                    mapMode === 'business'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground'
                  }`}
                >
                  Mover pin del local
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border-2 border-border bg-card">
              <MapContainer
                center={[latitude, longitude]}
                zoom={17}
                scrollWheelZoom={true}
                className="h-72 w-full"
              >
                <TileLayer
                  attribution="&copy; OpenStreetMap"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapRecenter lat={latitude} lng={longitude} />
                <MapClickListener onMapClick={handleMapClick} />

                {/* Pin del comercio */}
                <Marker position={[latitude, longitude]} icon={BUSINESS_PIN_ICON}>
                  <Tooltip permanent direction="top" offset={[0, -24]}>
                    <span className="font-bold text-foreground">{name || prospect.name}</span>
                  </Tooltip>
                </Marker>

                {/* Locales comerciales registrados/prospectos (nombre visible al pasar el mouse; clic coloca el nombre en el input de referencia) */}
                {nearbyLocalPlaces.map((place) => (
                  <CircleMarker
                    key={`edit-local-${place.id}`}
                    center={[place.latitude, place.longitude]}
                    radius={6}
                    pathOptions={{
                      color: '#121417',
                      weight: 1.5,
                      fillColor: '#3B82F6',
                      fillOpacity: 0.9,
                    }}
                    eventHandlers={{
                      click: (e) => {
                        e.originalEvent?.stopPropagation?.();
                        setMapMode('anchor');
                        setNewAnchorName(place.name);
                        setDraftAnchorCoords({ lat: place.latitude, lng: place.longitude });
                        setLocalNotice(
                          `Local "${place.name}" colocado en el campo de referencia. Pulsa "Agregar" para guardarlo.`,
                        );
                      },
                    }}
                  >
                    <Tooltip direction="top">{place.name}</Tooltip>
                  </CircleMarker>
                ))}

                {/* Puntos de referencia existentes con nombre visible */}
                {zoneAnchors.map((anchor) => {
                  const isSelected = selectedAnchorIds.has(anchor.id);
                  return (
                    <Marker
                      key={anchor.id}
                      position={[anchor.latitude, anchor.longitude]}
                      icon={isSelected ? SELECTED_ANCHOR_PIN_ICON : ANCHOR_PIN_ICON}
                      eventHandlers={{
                        click: () => toggleAnchorAssociation(anchor),
                      }}
                    >
                      <Tooltip permanent direction="bottom" offset={[0, 8]}>
                        <span className="text-[11px] font-semibold">
                          {isSelected ? '✓ ' : ''}
                          {anchor.name}
                        </span>
                      </Tooltip>
                    </Marker>
                  );
                })}

                {/* Borrador de nuevo punto de referencia */}
                {draftAnchorCoords && (
                  <Marker
                    position={[draftAnchorCoords.lat, draftAnchorCoords.lng]}
                    icon={DRAFT_ANCHOR_PIN_ICON}
                  >
                    <Tooltip permanent direction="top" offset={[0, -10]}>
                      <span className="text-[11px] font-bold">Nuevo punto aquí</span>
                    </Tooltip>
                  </Marker>
                )}
              </MapContainer>
            </div>

            {/* Formulario rápido para agregar múltiples puntos de referencia en el mapa */}
            <div className="space-y-2 rounded-xl border border-border-subtle bg-background-elevated p-3">
              <p className="flex items-center gap-1.5 font-black text-foreground uppercase">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Agregar nuevo punto de referencia
              </p>
              <div className="grid gap-2 sm:grid-cols-12">
                <input
                  value={newAnchorName}
                  onChange={(e) => setNewAnchorName(e.target.value)}
                  placeholder="Ej. Farmatodo Catia / Esquina El Cristo"
                  className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground sm:col-span-6 focus:border-primary focus:outline-none"
                />
                <select
                  value={newAnchorType}
                  onChange={(e) => setNewAnchorType(e.target.value as GeoAnchorType)}
                  className="h-9 rounded-xl border border-border bg-card px-2 text-xs text-foreground sm:col-span-3 focus:border-primary focus:outline-none"
                >
                  {ANCHOR_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  className="sm:col-span-3"
                  disabled={upsertAnchor.isPending}
                  onClick={() => void handleCreateAnchorOnMap()}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Haz clic en el mapa para fijar la coordenada de cada punto de referencia y puedes agregar varios seguidos.
              </p>
            </div>

            {/* Lista de puntos de referencia asociados (múltiples) */}
            <div className="space-y-2 rounded-xl border border-border-subtle bg-background-elevated p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-black text-foreground uppercase">
                  Puntos asociados al local ({nearestAnchors.length})
                </p>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {latitude.toFixed(5)}, {longitude.toFixed(5)}
                </span>
              </div>

              {nearestAnchors.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">
                  Haz clic sobre cualquier punto verde/azulado del mapa o agrega uno nuevo para asociarlo.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {nearestAnchors.map((ref) => (
                    <span
                      key={ref.anchor_id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-success/40 bg-success/10 px-2 py-1 text-[11px] font-bold text-foreground"
                    >
                      <Check className="h-3 w-3 text-success" />
                      {ref.name} ({ref.distance_m}m)
                      <button
                        type="button"
                        onClick={() =>
                          syncLandmarkFromAnchors(
                            nearestAnchors.filter((a) => a.anchor_id !== ref.anchor_id),
                          )
                        }
                        className="ml-0.5 cursor-pointer text-muted-foreground hover:text-accent-flash"
                        aria-label={`Quitar ${ref.name}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div>
                <label className="mb-1 block text-[10px] font-bold text-muted-foreground uppercase">
                  Referencia Criolla Resultante
                </label>
                <input
                  value={landmarkReference}
                  onChange={(e) => setLandmarkReference(e.target.value)}
                  className="h-8 w-full rounded-lg border border-border bg-card px-2.5 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              {(prospect.plus_code ||
                prospect.reviews_link ||
                (prospect.photos_urls?.length ?? 0) > 0 ||
                (prospect.google_reviews?.length ?? 0) > 0) && (
                <div className="space-y-1.5 rounded-lg border border-border-subtle bg-card p-2.5 text-[11px] text-muted-foreground">
                  <p className="font-bold text-foreground uppercase">
                    Metadata Google Capturada
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {prospect.plus_code && <span>Plus Code: {prospect.plus_code}</span>}
                    {prospect.price_range && <span>Rango: {prospect.price_range}</span>}
                    <span>Fotos: {prospect.photos_urls?.length ?? 0}</span>
                    <span>Reseñas: {prospect.google_reviews?.length ?? 0}</span>
                  </div>
                  {prospect.reviews_link && (
                    <a
                      href={prospect.reviews_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block font-semibold text-primary hover:underline"
                    >
                      Ver enlace directo de reseñas Google
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {localNotice && (
          <p className="rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 font-semibold text-primary">
            <MapPin className="mr-1 inline h-3.5 w-3.5" />
            {localNotice}
          </p>
        )}

        {localError && (
          <p className="rounded-xl border border-accent-flash/40 bg-accent-flash/10 px-3 py-2 font-semibold text-accent-flash">
            {localError}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 border-t border-border-subtle pt-3">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={updateRaw.isPending}>
            <Save className="h-3.5 w-3.5" />
            Guardar cambios (área de escaneo)
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
