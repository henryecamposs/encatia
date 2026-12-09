// Fecha y hora: 2026-12-08 14:11:00-04:00
import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Clock,
  Flame,
  Image as ImageIcon,
  Layers,
  MapPin,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Save,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  BUSINESS_PLANS,
  CATIA_SECTORS,
  DAY_LABELS,
  DAY_ORDER,
  DEFAULT_WEEKLY_SCHEDULE,
  EMPTY_ZONE_PLACEHOLDER,
  PAYMENT_METHODS,
  SUGGESTED_EXTRA_FEATURES,
  getMergedBusinessCategories,
} from '@/domain/constants';
import type {
  Business,
  BusinessCategory,
  BusinessPlan,
  BusinessServiceItem,
  BusinessStatus,
  CatiaSector,
  PaymentMethod,
  WeeklySchedule,
} from '@/domain/types';
import { formatCaracasShortDate, isExpiredTimestamp } from '@/domain/time-caracas';
import {
  useBusinessCategories,
  useBusinessOffers,
  useUpdateBusinessMutation,
  useUpdateOfferMutation,
  useZones,
} from '@/data/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { ImageUploadField } from '@/components/ui/ImageUploadField';
import { SearchableCategorySelect } from '@/components/ui/SearchableCategorySelect';
import { ZoneMapPicker } from '@/components/ui/ZoneMapPicker';
import { OfferFormModal } from '@/features/merchant/OfferFormModal';
import {
  collectBusinessImageUrls,
  isGenericCategoryFallbackUrl,
} from '@/components/ui/SmartBusinessImage';
import { useAppStore } from '@/store/useAppStore';

interface AdminBusinessDetailModalProps {
  business: Business | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

type DetailTab = 'general' | 'images' | 'features' | 'showcase' | 'offers';

export function AdminBusinessDetailModal({
  business,
  onClose,
  onSaved,
}: AdminBusinessDetailModalProps) {
  const { data: dynamicCategories } = useBusinessCategories();
  const categories = getMergedBusinessCategories(dynamicCategories);
  const { data: zones = [] } = useZones();
  const modalZone =
    zones.find((z) => z.id === (business?.zone_id ?? 'zone-catia')) ??
    zones[0] ??
    EMPTY_ZONE_PLACEHOLDER;
  const updateBusiness = useUpdateBusinessMutation();
  const updateOffer = useUpdateOfferMutation();
  const { data: businessOffers = [], isLoading: loadingOffers } = useBusinessOffers(business?.id);
  const openImageViewer = useAppStore((s) => s.openImageViewer);

  const [activeTab, setActiveTab] = useState<DetailTab>('general');
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<BusinessCategory>('comercio-general');
  const [sector, setSector] = useState<CatiaSector>('bulevar-catia');
  const [customSector, setCustomSector] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [landmarkReference, setLandmarkReference] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [plan, setPlan] = useState<BusinessPlan>('free');
  const [status, setStatus] = useState<BusinessStatus>('active');
  const [isVerified, setIsVerified] = useState(false);
  const [hasAiposExpress, setHasAiposExpress] = useState(false);
  const [hasDelivery, setHasDelivery] = useState(false);
  const [welcomeMessage, setWelcomeMessage] = useState('');

  const [instagramHandle, setInstagramHandle] = useState('');
  const [instagramFollowers, setInstagramFollowers] = useState('');
  const [tiktokHandle, setTiktokHandle] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');

  const [coverUrl, setCoverUrl] = useState('');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadedDraftUrl, setUploadedDraftUrl] = useState('');

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(['pago-movil']);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [extraFeatures, setExtraFeatures] = useState<string[]>([]);
  const [featureInput, setFeatureInput] = useState('');
  const [schedule, setSchedule] = useState<WeeklySchedule>(DEFAULT_WEEKLY_SCHEDULE);
  const [services, setServices] = useState<Array<Omit<BusinessServiceItem, 'id' | 'business_id'>>>([]);
  const [newSvcTitle, setNewSvcTitle] = useState('');
  const [newSvcPrice, setNewSvcPrice] = useState('');
  const [newSvcDesc, setNewSvcDesc] = useState('');
  const [newSvcImage, setNewSvcImage] = useState('');
  const [editingSvcIdx, setEditingSvcIdx] = useState<number | null>(null);
  const [svcError, setSvcError] = useState<string | null>(null);
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!business) return;
    setActiveTab('general');
    setName(business.name || '');
    setTagline(business.tagline || '');
    setDescription(business.description || '');
    setCategory(business.category || 'comercio-general');
    setSector(business.sector || 'bulevar-catia');
    setCustomSector(business.custom_sector || '');
    setWhatsappPhone(business.whatsapp_phone || '');
    setLandmarkReference(business.landmark_reference || '');
    setMapsUrl(business.maps_url || '');
    setLatitude(business.latitude !== undefined ? String(business.latitude) : '');
    setLongitude(business.longitude !== undefined ? String(business.longitude) : '');
    setPlan(business.plan || 'free');
    setStatus(business.status || 'active');
    setIsVerified(Boolean(business.is_verified));
    setHasAiposExpress(Boolean(business.has_aipos_express));
    setHasDelivery(Boolean(business.has_delivery));
    setWelcomeMessage(business.welcome_message || '');

    setInstagramHandle(business.social_profiles?.instagram_handle || '');
    setInstagramFollowers(
      business.social_profiles?.instagram_followers
        ? String(business.social_profiles.instagram_followers)
        : '',
    );
    setTiktokHandle(business.social_profiles?.tiktok_handle || '');
    setFacebookUrl(business.social_profiles?.facebook_url || '');
    setWebsiteUrl(business.social_profiles?.website_url || '');

    const allPhotos = collectBusinessImageUrls(business).filter(
      (u) => !isGenericCategoryFallbackUrl(u),
    );
    const initialCover =
      business.cover_image_url && !isGenericCategoryFallbackUrl(business.cover_image_url)
        ? business.cover_image_url
        : allPhotos[0] ?? '';
    setCoverUrl(initialCover);
    setGalleryUrls(allPhotos.filter((u) => u !== initialCover));
    setNewImageUrl('');
    setUploadedDraftUrl('');

    setPaymentMethods(
      business.payment_methods && business.payment_methods.length > 0
        ? business.payment_methods
        : ['pago-movil'],
    );
    setTags(business.tags ?? []);
    setTagInput('');
    setExtraFeatures(business.metadata?.attributes?.extra_features ?? []);
    setFeatureInput('');
    setSchedule(business.schedule ?? DEFAULT_WEEKLY_SCHEDULE);
    setServices(
      (business.services ?? []).map((s, idx) => ({
        title: s.title,
        description: s.description,
        price_label: s.price_label,
        image_url: s.image_url,
        sort_order: s.sort_order ?? idx + 1,
      })),
    );
    setNewSvcTitle('');
    setNewSvcPrice('');
    setNewSvcDesc('');
    setNewSvcImage('');
    setEditingSvcIdx(null);
    setSvcError(null);
    setOfferModalOpen(false);
    setSaveError(null);
  }, [business]);

  if (!business) return null;

  const allManagedImages = Array.from(
    new Set([coverUrl, ...galleryUrls].map((u) => u.trim()).filter(Boolean)),
  );

  const handleAddImageUrl = (urlToAdd: string) => {
    const clean = urlToAdd.trim();
    if (!clean) return;
    if (!coverUrl) {
      setCoverUrl(clean);
    } else if (!allManagedImages.includes(clean)) {
      setGalleryUrls((prev) => [...prev, clean]);
    }
    setNewImageUrl('');
    setUploadedDraftUrl('');
  };

  const handleSelectCover = (targetUrl: string) => {
    const nextGallery = allManagedImages.filter((u) => u !== targetUrl);
    setCoverUrl(targetUrl);
    setGalleryUrls(nextGallery);
  };

  const handleRemoveImage = (targetUrl: string) => {
    const remaining = allManagedImages.filter((u) => u !== targetUrl);
    if (coverUrl === targetUrl) {
      setCoverUrl(remaining[0] ?? '');
      setGalleryUrls(remaining.slice(1));
    } else {
      setGalleryUrls(remaining.filter((u) => u !== coverUrl));
    }
  };

  const togglePaymentMethod = (method: PaymentMethod) => {
    setPaymentMethods((prev) => {
      if (prev.includes(method)) {
        return prev.length > 1 ? prev.filter((m) => m !== method) : prev;
      }
      return [...prev, method];
    });
  };

  const toggleExtraFeature = (feat: string) => {
    setExtraFeatures((prev) =>
      prev.includes(feat) ? prev.filter((f) => f !== feat) : [...prev, feat],
    );
  };

  const handleAddCustomFeature = () => {
    const clean = featureInput.trim();
    if (!clean) return;
    if (!extraFeatures.some((f) => f.toLowerCase() === clean.toLowerCase())) {
      setExtraFeatures((prev) => [...prev, clean]);
    }
    setFeatureInput('');
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/^#+/, '');
    if (!clean) return;
    if (!tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTags((prev) => [...prev, clean]);
    }
    setTagInput('');
  };

  const handleSave = async () => {
    setSaveError(null);
    if (!name.trim()) {
      setSaveError('El nombre del comercio es obligatorio.');
      return;
    }
    if (!whatsappPhone.trim()) {
      setSaveError('El teléfono / WhatsApp es obligatorio.');
      return;
    }

    const parsedLat = Number(latitude);
    const parsedLng = Number(longitude);
    const parsedFollowers = Number(instagramFollowers);

    try {
      await updateBusiness.mutateAsync({
        id: business.id,
        input: {
          name: name.trim(),
          tagline: tagline.trim() || `${name.trim()} en ${landmarkReference.trim()}`,
          description: description.trim(),
          category,
          sector,
          custom_sector: sector === 'otro' ? customSector.trim() || undefined : undefined,
          whatsapp_phone: whatsappPhone.trim(),
          landmark_reference: landmarkReference.trim(),
          maps_url: mapsUrl.trim() || undefined,
          latitude: Number.isFinite(parsedLat) && parsedLat !== 0 ? parsedLat : undefined,
          longitude: Number.isFinite(parsedLng) && parsedLng !== 0 ? parsedLng : undefined,
          plan,
          status,
          is_verified: isVerified,
          has_aipos_express: hasAiposExpress,
          has_delivery: hasDelivery,
          welcome_message: welcomeMessage.trim() || business.welcome_message,
          cover_image_url: coverUrl.trim(),
          gallery_urls: galleryUrls.filter((u) => u && u !== coverUrl.trim()),
          payment_methods: paymentMethods,
          tags,
          schedule,
          services: services.map((s, idx) => ({ ...s, sort_order: idx + 1 })),
          social_profiles: {
            instagram_handle: instagramHandle.trim().replace(/^@/, '') || undefined,
            instagram_followers:
              Number.isFinite(parsedFollowers) && parsedFollowers > 0
                ? parsedFollowers
                : undefined,
            tiktok_handle: tiktokHandle.trim() || undefined,
            facebook_url: facebookUrl.trim() || undefined,
            website_url: websiteUrl.trim() || undefined,
          },
          metadata: {
            ...business.metadata,
            attributes: {
              ...business.metadata?.attributes,
              extra_features: extraFeatures,
            },
            media: {
              ...business.metadata?.media,
              ...(coverUrl.trim() ? { cover_url: coverUrl.trim() } : {}),
              photos: allManagedImages.map((u) => ({
                url: u,
                high_res_url: u,
                source: 'manual',
              })),
            },
          },
        },
      });
      onSaved(`Detalles de "${name.trim()}" actualizados correctamente.`);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'No se pudieron guardar los cambios.');
    }
  };

  return (
    <Dialog
      open={Boolean(business)}
      onClose={onClose}
      title={`Detalles · ${business.name}`}
      subtitle={`Slug: /comercio/${business.slug} · PIN: ${business.merchant_pin ?? '—'}`}
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-4 text-xs">
        {/* Navegación por pestañas */}
        <div className="flex flex-wrap gap-2 border-b border-border-subtle pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 font-extrabold transition-colors ${
              activeTab === 'general'
                ? 'border-border bg-primary text-primary-foreground'
                : 'border-border-subtle bg-card text-foreground hover:bg-muted'
            }`}
          >
            <Store className="h-3.5 w-3.5" />
            General y Contacto
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('images')}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 font-extrabold transition-colors ${
              activeTab === 'images'
                ? 'border-border bg-primary text-primary-foreground'
                : 'border-border-subtle bg-card text-foreground hover:bg-muted'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Imágenes y Portada ({allManagedImages.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('features')}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 font-extrabold transition-colors ${
              activeTab === 'features'
                ? 'border-border bg-primary text-primary-foreground'
                : 'border-border-subtle bg-card text-foreground hover:bg-muted'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Características, Pagos y Horario
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('showcase')}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 font-extrabold transition-colors ${
              activeTab === 'showcase'
                ? 'border-border bg-primary text-primary-foreground'
                : 'border-border-subtle bg-card text-foreground hover:bg-muted'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Vitrina ({services.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('offers')}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 font-extrabold transition-colors ${
              activeTab === 'offers'
                ? 'border-border bg-primary text-primary-foreground'
                : 'border-border-subtle bg-card text-foreground hover:bg-muted'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Ofertas ({businessOffers.length})
          </button>
        </div>

        {saveError && (
          <div className="rounded-xl border border-accent-flash bg-accent-flash/10 px-3 py-2 font-bold text-accent-flash">
            {saveError}
          </div>
        )}

        {/* TAB 1: GENERAL Y CONTACTO */}
        {activeTab === 'general' && (
          <div className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Nombre del comercio *
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  WhatsApp / Teléfono *
                </label>
                <input
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs font-bold text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">Categoría</label>
                <SearchableCategorySelect
                  value={category}
                  onChange={(val) => setCategory(val as BusinessCategory)}
                  options={categories.map((c) => ({ value: c.value, label: c.label }))}
                  placeholder="Buscar categoría (orden alfabético)..."
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">Sector</label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value as CatiaSector)}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-2.5 text-xs font-bold text-foreground"
                >
                  {CATIA_SECTORS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {sector === 'otro' && (
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Nombre de sector personalizado
                </label>
                <input
                  value={customSector}
                  onChange={(e) => setCustomSector(e.target.value)}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block font-bold text-foreground uppercase">Slogan corto</label>
              <input
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-foreground uppercase">Descripción</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border-2 border-border bg-card p-3 text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-foreground uppercase">
                Punto de referencia / Dirección
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-primary" />
                <input
                  value={landmarkReference}
                  onChange={(e) => setLandmarkReference(e.target.value)}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card pr-3 pl-8 text-xs text-foreground"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">Latitud</label>
                <input
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border-subtle bg-card px-2.5 font-mono text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">Longitud</label>
                <input
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border-subtle bg-card px-2.5 font-mono text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Enlace Google Maps
                </label>
                <input
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  placeholder="https://maps.google.com/..."
                  className="h-9 w-full rounded-xl border border-border-subtle bg-card px-2.5 text-xs text-foreground"
                />
              </div>
            </div>

            <ZoneMapPicker
              zone={modalZone}
              latitude={Number.isFinite(Number(latitude)) && Number(latitude) !== 0 ? Number(latitude) : undefined}
              longitude={Number.isFinite(Number(longitude)) && Number(longitude) !== 0 ? Number(longitude) : undefined}
              collapsible
              defaultExpanded={false}
              showGlobalAnchors
              onChange={({ latitude: lat, longitude: lng, mapsUrl: nextUrl }) => {
                setLatitude(String(lat));
                setLongitude(String(lng));
                setMapsUrl(nextUrl);
              }}
            />

            <div className="grid gap-3 rounded-xl border border-border-subtle bg-background-elevated p-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">Plan</label>
                <select
                  value={plan}
                  onChange={(e) => setPlan(e.target.value as BusinessPlan)}
                  className="h-9 w-full rounded-xl border border-border bg-card px-2.5 text-xs font-bold text-foreground"
                >
                  {(['free', 'comercio', 'vip'] as const).map((pl) => (
                    <option key={pl} value={pl}>
                      {BUSINESS_PLANS[pl].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">Estado</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as BusinessStatus)}
                  className="h-9 w-full rounded-xl border border-border bg-card px-2.5 text-xs font-bold text-foreground"
                >
                  <option value="active">Activo</option>
                  <option value="pending">Pendiente</option>
                  <option value="paused">Pausado</option>
                </select>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-foreground">
                <input
                  type="checkbox"
                  checked={isVerified}
                  onChange={(e) => setIsVerified(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                <BadgeCheck className="h-4 w-4 text-success" />
                Verificado en persona
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-foreground">
                <input
                  type="checkbox"
                  checked={hasAiposExpress}
                  onChange={(e) => setHasAiposExpress(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                <Sparkles className="h-4 w-4 text-primary" />
                AIPOS Express activo
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Instagram (@usuario)
                </label>
                <input
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value)}
                  placeholder="negocio.ve"
                  className="h-9 w-full rounded-xl border border-border-subtle bg-card px-2.5 text-xs text-foreground"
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
                  placeholder="1500"
                  className="h-9 w-full rounded-xl border border-border-subtle bg-card px-2.5 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">TikTok</label>
                <input
                  value={tiktokHandle}
                  onChange={(e) => setTiktokHandle(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border-subtle bg-card px-2.5 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Sitio Web / Facebook
                </label>
                <input
                  value={websiteUrl || facebookUrl}
                  onChange={(e) => {
                    setWebsiteUrl(e.target.value);
                    if (!e.target.value) setFacebookUrl('');
                  }}
                  placeholder="https://..."
                  className="h-9 w-full rounded-xl border border-border-subtle bg-card px-2.5 text-xs text-foreground"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-bold text-foreground uppercase">
                Mensaje de bienvenida WhatsApp
              </label>
              <input
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                className="h-9 w-full rounded-xl border border-border-subtle bg-card px-2.5 text-xs text-foreground"
              />
            </div>
          </div>
        )}

        {/* TAB 2: IMÁGENES Y PORTADA */}
        {activeTab === 'images' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-border-subtle bg-background-elevated p-3 space-y-3">
              <p className="font-bold text-foreground">
                Haz clic en <span className="text-primary">"Usar como portada"</span> sobre cualquier foto para establecerla como imagen principal del comercio.
              </p>

              {allManagedImages.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border-subtle bg-card p-6 text-center text-muted-foreground">
                  Este comercio aún no tiene imágenes reales cargadas. Agrega una URL o sube una foto abajo.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {allManagedImages.map((url, idx) => {
                    const isCover = coverUrl === url;
                    return (
                      <div
                        key={`${url}-${idx}`}
                        className={`relative overflow-hidden rounded-xl border-2 bg-card ${
                          isCover ? 'border-primary shadow-md' : 'border-border-subtle'
                        }`}
                      >
                        <img
                          src={url}
                          alt={`${business.name} imagen ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          onClick={() => openImageViewer(url, `${business.name} - Foto ${idx + 1}`)}
                          className="h-28 w-full cursor-zoom-in object-cover"
                        />
                        <div className="flex items-center justify-between gap-1 p-1.5">
                          <button
                            type="button"
                            onClick={() => handleSelectCover(url)}
                            className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1 text-[10px] font-black uppercase ${
                              isCover
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted text-foreground hover:bg-primary hover:text-primary-foreground'
                            }`}
                          >
                            {isCover && <Check className="h-3 w-3" />}
                            {isCover ? 'Portada' : 'Usar portada'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(url)}
                            aria-label="Quitar imagen"
                            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-accent-flash/10 hover:text-accent-flash"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2 rounded-xl border border-border-subtle bg-card p-3">
                <label className="block font-bold text-foreground uppercase">
                  Pegar URL de imagen externa
                </label>
                <div className="flex gap-2">
                  <input
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="https://lh3.googleusercontent.com/..."
                    className="h-9 flex-1 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddImageUrl(newImageUrl)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-border-subtle bg-card p-3">
                <ImageUploadField
                  value={uploadedDraftUrl}
                  onChange={(url) => {
                    setUploadedDraftUrl(url);
                    if (url) handleAddImageUrl(url);
                  }}
                  label="Subir foto desde dispositivo"
                  folder="portadas"
                  entityId={business.id}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CARACTERÍSTICAS, PAGOS Y HORARIO */}
        {activeTab === 'features' && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl border border-border-subtle bg-background-elevated p-3">
              <p className="font-bold text-foreground uppercase">Métodos de Pago y Delivery</p>
              <div className="flex flex-wrap gap-2">
                {PAYMENT_METHODS.map((pm) => {
                  const active = paymentMethods.includes(pm.value);
                  return (
                    <button
                      key={pm.value}
                      type="button"
                      onClick={() => togglePaymentMethod(pm.value)}
                      className={`h-8 cursor-pointer rounded-full border px-3 text-xs font-bold transition-colors ${
                        active
                          ? 'border-border bg-primary text-primary-foreground'
                          : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                      }`}
                    >
                      {pm.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setHasDelivery((v) => !v)}
                  className={`h-8 cursor-pointer rounded-full border px-3 text-xs font-bold transition-colors ${
                    hasDelivery
                      ? 'border-border bg-asphalt text-asphalt-foreground'
                      : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                  }`}
                >
                  {hasDelivery ? '✓ Con Delivery' : 'Sin Delivery'}
                </button>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-border-subtle bg-background-elevated p-3">
              <p className="font-bold text-foreground uppercase">Características Adicionales</p>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set([...SUGGESTED_EXTRA_FEATURES, ...extraFeatures])).map((feat) => {
                  const active = extraFeatures.includes(feat);
                  return (
                    <button
                      key={feat}
                      type="button"
                      onClick={() => toggleExtraFeature(feat)}
                      className={`h-7 cursor-pointer rounded-full border px-2.5 text-[11px] font-bold transition-colors ${
                        active
                          ? 'border-border bg-primary text-primary-foreground'
                          : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                      }`}
                    >
                      {feat}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 pt-1">
                <input
                  value={featureInput}
                  onChange={(e) => setFeatureInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomFeature();
                    }
                  }}
                  placeholder="Agregar característica adicional (ej. Laboratorio propio, Planta eléctrica)..."
                  className="h-9 flex-1 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
                />
                <Button type="button" variant="outline" size="sm" onClick={handleAddCustomFeature}>
                  <Plus className="h-3.5 w-3.5" />
                  Añadir
                </Button>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-border-subtle bg-background-elevated p-3">
              <p className="font-bold text-foreground uppercase">Tags / Especialidades</p>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => setTags((prev) => prev.filter((item) => item !== t))}
                      className="cursor-pointer text-muted-foreground hover:text-accent-flash"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder="Nuevo tag..."
                  className="h-9 flex-1 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
                />
                <Button type="button" variant="outline" size="sm" onClick={handleAddTag}>
                  <Plus className="h-3.5 w-3.5" />
                  Agregar tag
                </Button>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-border-subtle bg-background-elevated p-3">
              <p className="inline-flex items-center gap-1.5 font-bold text-foreground uppercase">
                <Clock className="h-3.5 w-3.5 text-primary" />
                Horario Semanal
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {DAY_ORDER.map((day) => {
                  const slot = schedule[day] ?? DEFAULT_WEEKLY_SCHEDULE[day];
                  return (
                    <div
                      key={day}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-card px-2.5 py-1.5"
                    >
                      <span className="w-20 font-bold text-foreground">{DAY_LABELS[day]}</span>
                      <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold">
                        <input
                          type="checkbox"
                          checked={Boolean(slot.closed)}
                          onChange={(e) =>
                            setSchedule((prev) => ({
                              ...prev,
                              [day]: { ...slot, closed: e.target.checked },
                            }))
                          }
                          className="accent-primary"
                        />
                        Cerrado
                      </label>
                      {!slot.closed && (
                        <div className="flex items-center gap-1">
                          <input
                            type="time"
                            value={slot.open}
                            onChange={(e) =>
                              setSchedule((prev) => ({
                                ...prev,
                                [day]: { ...slot, open: e.target.value },
                              }))
                            }
                            className="h-7 rounded border border-border-subtle bg-background px-1 text-[11px]"
                          />
                          <span>-</span>
                          <input
                            type="time"
                            value={slot.close}
                            onChange={(e) =>
                              setSchedule((prev) => ({
                                ...prev,
                                [day]: { ...slot, close: e.target.value },
                              }))
                            }
                            className="h-7 rounded border border-border-subtle bg-background px-1 text-[11px]"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: VITRINA (PRODUCTOS Y SERVICIOS) */}
        {activeTab === 'showcase' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-border-subtle bg-background-elevated p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-foreground uppercase">
                  {editingSvcIdx !== null
                    ? `Editando producto / servicio #${editingSvcIdx + 1}`
                    : 'Agregar producto o servicio a la vitrina'}
                </p>
                <span className="text-[11px] text-muted-foreground">
                  Se guarda al pulsar &quot;Guardar cambios&quot;
                </span>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-foreground">
                    Nombre del producto / servicio *
                  </label>
                  <input
                    value={newSvcTitle}
                    onChange={(e) => {
                      setNewSvcTitle(e.target.value);
                      setSvcError(null);
                    }}
                    placeholder="Ej. Pollo entero en brasas + yuca"
                    className="h-9 w-full rounded-xl border border-border-subtle bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-foreground">
                    Precio / Referencia (opcional)
                  </label>
                  <input
                    value={newSvcPrice}
                    onChange={(e) => setNewSvcPrice(e.target.value)}
                    placeholder="Ej. $12 o Consultar"
                    className="h-9 w-full rounded-xl border border-border-subtle bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-foreground">
                  Descripción breve (opcional)
                </label>
                <input
                  value={newSvcDesc}
                  onChange={(e) => setNewSvcDesc(e.target.value)}
                  placeholder="Detalle, porciones o garantía..."
                  className="h-9 w-full rounded-xl border border-border-subtle bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <ImageUploadField
                value={newSvcImage}
                onChange={setNewSvcImage}
                folder="productos"
                label="Imagen del producto (opcional)"
              />

              {svcError && (
                <p className="text-xs font-bold text-accent-flash">{svcError}</p>
              )}

              <div className="flex flex-wrap justify-end gap-2">
                {editingSvcIdx !== null && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingSvcIdx(null);
                      setNewSvcTitle('');
                      setNewSvcPrice('');
                      setNewSvcDesc('');
                      setNewSvcImage('');
                      setSvcError(null);
                    }}
                  >
                    Cancelar edición
                  </Button>
                )}
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    if (newSvcTitle.trim().length < 2) {
                      setSvcError('Ingresa al menos 2 caracteres para el título del producto o servicio.');
                      return;
                    }
                    const nextItem: Omit<BusinessServiceItem, 'id' | 'business_id'> = {
                      title: newSvcTitle.trim(),
                      price_label: newSvcPrice.trim() || undefined,
                      description: newSvcDesc.trim() || undefined,
                      image_url: newSvcImage.trim() || undefined,
                      sort_order:
                        editingSvcIdx !== null ? editingSvcIdx + 1 : services.length + 1,
                    };
                    if (editingSvcIdx !== null) {
                      setServices((prev) =>
                        prev.map((item, i) => (i === editingSvcIdx ? nextItem : item)),
                      );
                    } else {
                      setServices((prev) => [...prev, nextItem]);
                    }
                    setEditingSvcIdx(null);
                    setNewSvcTitle('');
                    setNewSvcPrice('');
                    setNewSvcDesc('');
                    setNewSvcImage('');
                    setSvcError(null);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingSvcIdx !== null ? 'Actualizar en lista' : 'Agregar a vitrina'}
                </Button>
              </div>
            </div>

            {services.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border-subtle bg-card p-6 text-center text-xs text-muted-foreground">
                Este comercio aún no tiene productos o servicios cargados en su vitrina.
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {services.map((svc, idx) => (
                  <div
                    key={`${svc.title}-${idx}`}
                    className="flex items-start gap-3 rounded-xl border border-border-subtle bg-card p-3"
                  >
                    {svc.image_url ? (
                      <img
                        src={svc.image_url}
                        alt={svc.title}
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 shrink-0 rounded-lg border border-border-subtle object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-muted text-muted-foreground">
                        <ShoppingBag className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-extrabold text-foreground">{svc.title}</p>
                        {svc.price_label && (
                          <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 font-mono text-[11px] font-black text-primary">
                            {svc.price_label}
                          </span>
                        )}
                      </div>
                      {svc.description && (
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                          {svc.description}
                        </p>
                      )}
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSvcIdx(idx);
                            setNewSvcTitle(svc.title);
                            setNewSvcPrice(svc.price_label ?? '');
                            setNewSvcDesc(svc.description ?? '');
                            setNewSvcImage(svc.image_url ?? '');
                            setSvcError(null);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                        >
                          <Pencil className="h-3 w-3" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setServices((prev) => prev.filter((_, i) => i !== idx));
                            if (editingSvcIdx === idx) setEditingSvcIdx(null);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-accent-flash hover:underline"
                        >
                          <Trash2 className="h-3 w-3" />
                          Quitar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: OFERTAS CALIENTES */}
        {activeTab === 'offers' && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-background-elevated p-3">
              <div>
                <p className="font-bold text-foreground uppercase">
                  Ofertas Calientes de {business.name}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Crea ofertas aprobadas al instante o administra la moderación y vigencia de las existentes.
                </p>
              </div>
              <Button
                type="button"
                variant="flash"
                size="sm"
                onClick={() => setOfferModalOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                Crear oferta aprobada
              </Button>
            </div>

            {loadingOffers ? (
              <div className="h-24 animate-pulse rounded-xl bg-muted" />
            ) : businessOffers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border-subtle bg-card p-6 text-center text-xs text-muted-foreground">
                Este comercio no tiene ofertas registradas todavía.
              </div>
            ) : (
              <div className="space-y-2.5">
                {businessOffers.map((offer) => {
                  const expired = isExpiredTimestamp(offer.expires_at);
                  return (
                    <div
                      key={offer.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-card p-3 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="flash">{offer.badge_label}</Badge>
                          <Badge
                            variant={
                              offer.moderation_status === 'approved'
                                ? 'verified'
                                : offer.moderation_status === 'rejected'
                                  ? 'closed'
                                  : 'primary'
                            }
                          >
                            {offer.moderation_status === 'approved'
                              ? 'Aprobada'
                              : offer.moderation_status === 'rejected'
                                ? 'Rechazada'
                                : 'Pendiente'}
                          </Badge>
                          {offer.is_boosted && <Badge variant="vip">Boost</Badge>}
                          {(!offer.is_active || expired) && (
                            <Badge variant="muted">{expired ? 'Vencida' : 'Pausada'}</Badge>
                          )}
                          <span className="font-mono text-[10px] font-bold text-muted-foreground">
                            Cupón: {offer.coupon_code}
                          </span>
                        </div>
                        <p className="font-extrabold text-foreground">
                          {offer.title}
                          {offer.price_label ? (
                            <span className="ml-2 text-primary">· {offer.price_label}</span>
                          ) : null}
                        </p>
                        <p className="line-clamp-2 text-[11px] text-muted-foreground">
                          {offer.description}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          Vence: {formatCaracasShortDate(offer.expires_at)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {offer.moderation_status !== 'approved' && (
                          <Button
                            type="button"
                            variant="success"
                            size="sm"
                            disabled={updateOffer.isPending}
                            onClick={() =>
                              void updateOffer.mutateAsync({
                                id: offer.id,
                                input: { moderation_status: 'approved', is_active: true },
                              })
                            }
                          >
                            <Check className="h-3.5 w-3.5" />
                            Aprobar
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={updateOffer.isPending}
                          onClick={() =>
                            void updateOffer.mutateAsync({
                              id: offer.id,
                              input: { is_active: !offer.is_active },
                            })
                          }
                        >
                          {offer.is_active ? (
                            <>
                              <PauseCircle className="h-3.5 w-3.5" />
                              Pausar
                            </>
                          ) : (
                            <>
                              <PlayCircle className="h-3.5 w-3.5" />
                              Activar
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant={offer.is_boosted ? 'asphalt' : 'outline'}
                          size="sm"
                          disabled={updateOffer.isPending}
                          onClick={() =>
                            void updateOffer.mutateAsync({
                              id: offer.id,
                              input: { boost_hours: offer.is_boosted ? null : 24 },
                            })
                          }
                        >
                          <Zap className="h-3.5 w-3.5" />
                          {offer.is_boosted ? 'Quitar Boost' : 'Boost 24h'}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-border-subtle pt-3">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={updateBusiness.isPending}
            onClick={() => {
              void handleSave();
            }}
          >
            <Save className="h-3.5 w-3.5" />
            {updateBusiness.isPending ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </div>
      </div>

      <OfferFormModal
        open={offerModalOpen}
        onClose={() => setOfferModalOpen(false)}
        businessId={business.id}
        businessName={business.name}
        businessSlug={business.slug}
        zoneName={modalZone.name}
        autoApprove
      />
    </Dialog>
  );
}
