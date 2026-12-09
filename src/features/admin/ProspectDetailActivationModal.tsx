// Fecha y hora: 2026-12-08 14:12:30-04:00
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightCircle,
  Check,
  ExternalLink,
  Flame,
  Image as ImageIcon,
  Layers,
  MapPin,
  MessageSquarePlus,
  Plus,
  Save,
  Sparkles,
  Star,
  Store,
  Trash2,
} from 'lucide-react';
import {
  BUSINESS_PLANS,
  PAYMENT_METHODS,
  SUGGESTED_EXTRA_FEATURES,
  getMergedBusinessCategories,
} from '@/domain/constants';
import { formatHumanAddress, resolveSmartBusinessCategory } from '@/domain/geo-scanner';
import type {
  Business,
  BusinessCategory,
  BusinessPlan,
  GoogleBusinessReview,
  PaymentMethod,
  RawBusiness,
} from '@/domain/types';
import {
  useBusinessCategories,
  useCreateOfferMutation,
  useMigrateRawBusinessMutation,
  useUpdateRawBusinessMutation,
} from '@/data/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { ImageUploadField } from '@/components/ui/ImageUploadField';
import { collectRawBusinessImageUrls } from '@/components/ui/SmartBusinessImage';
import { useAppStore } from '@/store/useAppStore';

interface QueuedOfferDraft {
  id: string;
  title: string;
  description: string;
  badge_label: string;
  price_label?: string;
  duration_days: number;
}

interface ProspectDetailActivationModalProps {
  prospect: RawBusiness | null;
  onClose: () => void;
  onDraftSaved: (updated: RawBusiness, message: string) => void;
  onPublished: (raw: RawBusiness, business: Business, offersCount: number) => Promise<void> | void;
}

type ModalTab = 'ficha' | 'imagenes' | 'maps' | 'ofertas';

export function ProspectDetailActivationModal({
  prospect,
  onClose,
  onDraftSaved,
  onPublished,
}: ProspectDetailActivationModalProps) {
  const { data: dynamicCategories } = useBusinessCategories();
  const categories = getMergedBusinessCategories(dynamicCategories);
  const updateRaw = useUpdateRawBusinessMutation();
  const migrateProspect = useMigrateRawBusinessMutation();
  const createOffer = useCreateOfferMutation();
  const openImageViewer = useAppStore((s) => s.openImageViewer);

  const [activeTab, setActiveTab] = useState<ModalTab>('ficha');

  // Campos de Ficha & Características
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [category, setCategory] = useState<BusinessCategory>('comercio-general');
  const [landmarkReference, setLandmarkReference] = useState('');
  const [description, setDescription] = useState('');
  const [plan, setPlan] = useState<BusinessPlan>('free');
  const [isVerified, setIsVerified] = useState(false);
  const [hasDelivery, setHasDelivery] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(['pago-movil']);
  const [extraFeatures, setExtraFeatures] = useState<string[]>([]);
  const [featureInput, setFeatureInput] = useState('');

  // Imágenes & Portada
  const [allImages, setAllImages] = useState<string[]>([]);
  const [selectedGalleryImages, setSelectedGalleryImages] = useState<string[]>([]);
  const [selectedCoverUrl, setSelectedCoverUrl] = useState<string>('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadedDraftUrl, setUploadedDraftUrl] = useState('');

  // Ofertas & Reseñas
  const [queuedOffers, setQueuedOffers] = useState<QueuedOfferDraft[]>([]);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerBadge, setOfferBadge] = useState('OFERTA');
  const [offerPrice, setOfferPrice] = useState('');
  const [offerDescription, setOfferDescription] = useState('');
  const [offerDurationDays, setOfferDurationDays] = useState('15');

  const [additionalReviews, setAdditionalReviews] = useState<GoogleBusinessReview[]>([]);
  const [revAuthor, setRevAuthor] = useState('');
  const [revRating, setRevRating] = useState('5');
  const [revComment, setRevComment] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!prospect) return;
    setActiveTab('ficha');
    setWhatsappPhone(prospect.whatsapp_e164 || prospect.phone_raw || '');
    setCategory(resolveSmartBusinessCategory(prospect.category, prospect.suggested_category));
    setLandmarkReference(
      formatHumanAddress(prospect.landmark_reference) || formatHumanAddress(prospect.address_raw),
    );
    setDescription(
      prospect.description_raw?.trim() || prospect.detected_promos[0]?.snippet || '',
    );
    setPlan('free');
    setIsVerified(false);

    const kws = new Set(prospect.detected_keywords ?? []);
    const inferredPayments: PaymentMethod[] = [];
    if (kws.has('pago-movil') || kws.has('bcv')) inferredPayments.push('pago-movil');
    if (kws.has('cashea')) inferredPayments.push('cashea');
    if (kws.has('punto')) inferredPayments.push('punto');
    if (kws.has('divisas')) inferredPayments.push('efectivo-usd');
    if (kws.has('zelle')) inferredPayments.push('zelle');
    if (kws.has('binance')) inferredPayments.push('binance');
    if (inferredPayments.length === 0) inferredPayments.push('pago-movil');
    setPaymentMethods(inferredPayments);
    setHasDelivery(kws.has('delivery') || kws.has('envios'));

    const payload =
      prospect.raw_payload && typeof prospect.raw_payload === 'object'
        ? (prospect.raw_payload as Record<string, unknown>)
        : {};
    const savedFeatures = Array.isArray(payload.extra_features)
      ? (payload.extra_features as string[])
      : [];
    setExtraFeatures(savedFeatures);
    setFeatureInput('');

    const imgs = collectRawBusinessImageUrls(prospect);
    setAllImages(imgs);
    setSelectedGalleryImages(imgs);
    setSelectedCoverUrl(imgs[0] ?? '');
    setNewImageUrl('');
    setUploadedDraftUrl('');

    setQueuedOffers([]);
    setOfferTitle('');
    setOfferBadge('OFERTA');
    setOfferPrice('');
    setOfferDescription('');
    setOfferDurationDays('15');

    setAdditionalReviews([]);
    setRevAuthor('');
    setRevRating('5');
    setRevComment('');
    setErrorMsg(null);
    setSubmitting(false);
  }, [prospect]);

  const mapsEmbedUrl = useMemo(() => {
    if (!prospect) return '';
    const query =
      prospect.name && Number.isFinite(prospect.latitude) && Number.isFinite(prospect.longitude)
        ? `${prospect.name} ${prospect.latitude},${prospect.longitude}`
        : `${prospect.name} ${prospect.address_raw || ''}`;
    return `https://maps.google.com/maps?q=${encodeURIComponent(query.trim())}&z=17&output=embed&hl=es`;
  }, [prospect]);

  const directMapsUrl = useMemo(() => {
    if (!prospect) return '';
    return (
      prospect.google_maps_url ||
      `https://www.google.com/maps/search/?api=1&query=${prospect.latitude},${prospect.longitude}`
    );
  }, [prospect]);

  const gbpProfileUrl = useMemo(() => {
    if (!prospect) return '';
    return prospect.cid
      ? `https://maps.google.com/?cid=${prospect.cid}`
      : `https://www.google.com/search?q=${encodeURIComponent(`${prospect.name} ${prospect.landmark_reference}`)}`;
  }, [prospect]);

  if (!prospect) return null;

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

  const handleAddImageUrl = (rawUrl: string) => {
    const clean = rawUrl.trim();
    if (!clean) return;
    setAllImages((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setSelectedGalleryImages((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    if (!selectedCoverUrl) setSelectedCoverUrl(clean);
    setNewImageUrl('');
    setUploadedDraftUrl('');
  };

  const toggleGallerySelection = (url: string) => {
    if (selectedGalleryImages.includes(url)) {
      const next = selectedGalleryImages.filter((u) => u !== url);
      setSelectedGalleryImages(next);
      if (selectedCoverUrl === url) {
        setSelectedCoverUrl(next[0] ?? '');
      }
    } else {
      setSelectedGalleryImages((prev) => [...prev, url]);
      if (!selectedCoverUrl) setSelectedCoverUrl(url);
    }
  };

  const handleSelectCover = (url: string) => {
    if (!selectedGalleryImages.includes(url)) {
      setSelectedGalleryImages((prev) => [...prev, url]);
    }
    setSelectedCoverUrl(url);
  };

  const handleUseDetectedPromo = (keyword: string, snippet: string) => {
    setOfferBadge(keyword.toUpperCase().slice(0, 16) || 'OFERTA');
    setOfferTitle(snippet.slice(0, 80));
    setOfferDescription(snippet);
    setActiveTab('ofertas');
  };

  const handleQueueOffer = () => {
    if (!offerTitle.trim()) return;
    const days = Math.max(1, Math.min(90, Number(offerDurationDays) || 15));
    setQueuedOffers((prev) => [
      ...prev,
      {
        id: `draft-offer-${Date.now()}-${prev.length}`,
        title: offerTitle.trim(),
        description: offerDescription.trim() || offerTitle.trim(),
        badge_label: offerBadge.trim().toUpperCase() || 'OFERTA',
        price_label: offerPrice.trim() || undefined,
        duration_days: days,
      },
    ]);
    setOfferTitle('');
    setOfferDescription('');
    setOfferPrice('');
  };

  const handleAddAdditionalReview = () => {
    if (!revAuthor.trim() || !revComment.trim()) return;
    const ratingVal = Math.max(1, Math.min(5, Number(revRating) || 5));
    setAdditionalReviews((prev) => [
      ...prev,
      {
        author_name: revAuthor.trim(),
        rating: ratingVal,
        comment: revComment.trim(),
        relative_time: 'Copiada de Google Business',
        source: 'google_business',
      },
    ]);
    setRevAuthor('');
    setRevComment('');
    setRevRating('5');
  };

  const handleSaveDraft = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const prevPayload =
        prospect.raw_payload && typeof prospect.raw_payload === 'object'
          ? (prospect.raw_payload as Record<string, unknown>)
          : {};
      const updated = await updateRaw.mutateAsync({
        rawId: prospect.id,
        input: {
          whatsapp_e164: whatsappPhone.trim() || null,
          suggested_category: category,
          landmark_reference: landmarkReference.trim(),
          description_raw: description.trim() || null,
          photos_urls: selectedGalleryImages,
          google_reviews: [...(prospect.google_reviews ?? []), ...additionalReviews],
          raw_payload: {
            ...prevPayload,
            extra_features: extraFeatures,
          },
        },
      });
      setAdditionalReviews([]);
      onDraftSaved(updated, `Borrador de "${prospect.name}" guardado.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar el borrador.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublish = async () => {
    setErrorMsg(null);
    const digits = whatsappPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      setActiveTab('ficha');
      setErrorMsg('Ingresa un número de WhatsApp o teléfono venezolano válido antes de publicar.');
      return;
    }

    setSubmitting(true);
    try {
      const finalOffers = [...queuedOffers];
      if (offerTitle.trim()) {
        const days = Math.max(1, Math.min(90, Number(offerDurationDays) || 15));
        finalOffers.push({
          id: `draft-offer-inline-${Date.now()}`,
          title: offerTitle.trim(),
          description: offerDescription.trim() || offerTitle.trim(),
          badge_label: offerBadge.trim().toUpperCase() || 'OFERTA',
          price_label: offerPrice.trim() || undefined,
          duration_days: days,
        });
      }

      const orderedCover = selectedCoverUrl || selectedGalleryImages[0] || undefined;
      const orderedGallery = selectedGalleryImages.filter((u) => u !== orderedCover);

      const { business } = await migrateProspect.mutateAsync({
        rawId: prospect.id,
        overrides: {
          whatsapp_phone: whatsappPhone.trim(),
          landmark_reference: landmarkReference.trim(),
          category,
          plan,
          is_verified: isVerified,
          description: description.trim() || undefined,
          cover_image_url: orderedCover,
          gallery_urls: orderedGallery,
          payment_methods: paymentMethods,
          has_delivery: hasDelivery,
          extra_features: extraFeatures,
          additional_reviews: additionalReviews,
        },
      });

      let offersCreated = 0;
      for (const draftOffer of finalOffers) {
        await createOffer.mutateAsync({
          business_id: business.id,
          title: draftOffer.title,
          description: draftOffer.description,
          badge_label: draftOffer.badge_label,
          price_label: draftOffer.price_label,
          image_url: orderedCover,
          duration_days: draftOffer.duration_days,
          autoApprove: true,
        });
        offersCreated += 1;
      }

      await onPublished(prospect, business, offersCreated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al publicar comercio.');
    } finally {
      setSubmitting(false);
    }
  };

  const combinedReviews = [...(prospect.google_reviews ?? []), ...additionalReviews];

  return (
    <Dialog
      open={Boolean(prospect)}
      onClose={onClose}
      title={prospect.name}
      subtitle={formatHumanAddress(prospect.landmark_reference) || formatHumanAddress(prospect.address_raw)}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-4 text-xs">
        {/* Badges y pestañas */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="primary">Nivel {prospect.lead_tier}</Badge>
            <Badge variant={prospect.is_gbp_claimed ? 'verified' : 'warning'}>
              {prospect.is_gbp_claimed
                ? 'Ficha con propietario registrado'
                : 'Ficha libre sin reclamar'}
            </Badge>
            {prospect.rating && (
              <Badge variant="muted">
                ★ {prospect.rating} ({prospect.reviews_count} reseñas)
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('ficha')}
              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border px-2.5 font-extrabold ${
                activeTab === 'ficha'
                  ? 'border-border bg-primary text-primary-foreground'
                  : 'border-border-subtle bg-card text-foreground hover:bg-muted'
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              Ficha y Características
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('imagenes')}
              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border px-2.5 font-extrabold ${
                activeTab === 'imagenes'
                  ? 'border-border bg-primary text-primary-foreground'
                  : 'border-border-subtle bg-card text-foreground hover:bg-muted'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Imágenes ({allImages.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('maps')}
              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border px-2.5 font-extrabold ${
                activeTab === 'maps'
                  ? 'border-border bg-primary text-primary-foreground'
                  : 'border-border-subtle bg-card text-foreground hover:bg-muted'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              Google Maps (Iframe)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ofertas')}
              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border px-2.5 font-extrabold ${
                activeTab === 'ofertas'
                  ? 'border-border bg-primary text-primary-foreground'
                  : 'border-border-subtle bg-card text-foreground hover:bg-muted'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Ofertas y Reseñas ({queuedOffers.length + prospect.detected_promos.length})
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-accent-flash bg-accent-flash/10 px-3 py-2 font-bold text-accent-flash">
            {errorMsg}
          </div>
        )}

        {/* TAB 1: FICHA Y CARACTERÍSTICAS */}
        {activeTab === 'ficha' && (
          <div className="space-y-4">
            <div className="space-y-1.5 rounded-xl border border-border-subtle bg-background-elevated p-3">
              <p className="font-black text-foreground uppercase">
                Puntos de referencia cercanos
              </p>
              {prospect.nearest_anchors.length === 0 ? (
                <p className="text-muted-foreground">Sin puntos cercanos registrados.</p>
              ) : (
                prospect.nearest_anchors.map((a) => (
                  <p key={a.anchor_id} className="font-mono text-foreground">
                    • {a.name} — <strong>a {a.distance_m} metros</strong>
                  </p>
                ))
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  WhatsApp / Teléfono *
                </label>
                <input
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                  placeholder="0414-1234567"
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs font-bold text-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">Categoría</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BusinessCategory)}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-2.5 text-xs font-bold text-foreground"
                >
                  {categories.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-bold text-foreground uppercase">
                Dirección o Punto de Referencia
              </label>
              <input
                value={landmarkReference}
                onChange={(e) => setLandmarkReference(e.target.value)}
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-foreground uppercase">
                Descripción completa del comercio
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe servicios, horarios destacados, promociones o especialidad del local..."
                className="w-full rounded-xl border-2 border-border bg-card p-3 text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div className="grid gap-3 rounded-xl border border-border-subtle bg-background-elevated p-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-bold text-foreground uppercase">
                  Plan Inicial
                </label>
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
              <div className="flex items-end pb-1.5">
                <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={isVerified}
                    onChange={(e) => setIsVerified(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  Marcar como Verificado en persona por el equipo
                </label>
              </div>
            </div>

            {/* Métodos de pago & Características adicionales */}
            <div className="space-y-2 rounded-xl border border-border-subtle bg-background-elevated p-3">
              <p className="inline-flex items-center gap-1.5 font-black text-foreground uppercase">
                <Layers className="h-3.5 w-3.5 text-primary" />
                Métodos de Pago y Características Adicionales
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_METHODS.map((pm) => {
                  const active = paymentMethods.includes(pm.value);
                  return (
                    <button
                      key={pm.value}
                      type="button"
                      onClick={() => togglePaymentMethod(pm.value)}
                      className={`h-7 cursor-pointer rounded-full border px-2.5 text-[11px] font-bold transition-colors ${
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
                  className={`h-7 cursor-pointer rounded-full border px-2.5 text-[11px] font-bold transition-colors ${
                    hasDelivery
                      ? 'border-border bg-asphalt text-asphalt-foreground'
                      : 'border-border-subtle bg-card text-foreground hover:bg-muted'
                  }`}
                >
                  {hasDelivery ? '✓ Con Delivery' : 'Sin Delivery'}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {Array.from(new Set([...SUGGESTED_EXTRA_FEATURES, ...extraFeatures])).map(
                  (feat) => {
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
                  },
                )}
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
                  placeholder="Agregar característica adicional (ej. Turno nocturno, Sala de espera, Zona Wi-Fi)..."
                  className="h-9 flex-1 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
                />
                <Button type="button" variant="outline" size="sm" onClick={handleAddCustomFeature}>
                  <Plus className="h-3.5 w-3.5" />
                  Añadir
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: IMÁGENES Y PORTADA */}
        {activeTab === 'imagenes' && (
          <div className="space-y-4">
            <div className="space-y-3 rounded-xl border border-border-subtle bg-background-elevated p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-foreground">
                  Selecciona la <span className="text-primary">Portada</span> y marca qué imágenes deseas publicar en el directorio:
                </p>
                <span className="font-mono text-[11px] font-bold text-muted-foreground">
                  {selectedGalleryImages.length} de {allImages.length} seleccionadas
                </span>
              </div>

              {allImages.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border-subtle bg-card p-6 text-center text-muted-foreground">
                  No se detectaron imágenes en el escaneo. Puedes abrir Google Maps en la pestaña siguiente para copiar URLs de fotos o subir una desde tu equipo.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {allImages.map((url, idx) => {
                    const isSelected = selectedGalleryImages.includes(url);
                    const isCover = selectedCoverUrl === url;
                    return (
                      <div
                        key={`${url}-${idx}`}
                        className={`relative overflow-hidden rounded-xl border-2 bg-card transition-opacity ${
                          isCover
                            ? 'border-primary shadow-md'
                            : isSelected
                              ? 'border-border-subtle'
                              : 'border-dashed border-border-subtle opacity-50'
                        }`}
                      >
                        <img
                          src={url}
                          alt={`${prospect.name} foto ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          onClick={() => openImageViewer(url, `${prospect.name} - Foto ${idx + 1}`)}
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
                            {isCover ? 'Portada' : 'Portada'}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleGallerySelection(url)}
                            className={`cursor-pointer rounded-lg px-2 py-1 text-[10px] font-bold ${
                              isSelected
                                ? 'bg-success/15 text-success'
                                : 'bg-muted text-muted-foreground'
                            }`}
                          >
                            {isSelected ? 'Incluida' : 'Omitida'}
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
                  Pegar URL de foto desde Google Maps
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
                  entityId={prospect.id}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: GOOGLE MAPS IFRAME + VENTANA AUXILIAR */}
        {activeTab === 'maps' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-background-elevated p-3">
              <div className="flex flex-wrap gap-2">
                <a
                  href={directMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  <MapPin className="h-3.5 w-3.5 text-accent-flash" />
                  Abrir en Google Maps
                  <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={() =>
                    window.open(
                      gbpProfileUrl,
                      'gbp_helper_window',
                      'width=540,height=780,noopener,noreferrer',
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Ver perfil Google Business (ventana auxiliar)
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Usa el mapa embebido o la ventana auxiliar para copiar ofertas, reseñas y fotos de Google Business.
              </p>
            </div>

            <div className="overflow-hidden rounded-2xl border-2 border-border bg-muted">
              <iframe
                title={`Mapa Google Maps de ${prospect.name}`}
                src={mapsEmbedUrl}
                className="h-[380px] w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        )}

        {/* TAB 4: OFERTAS Y RESEÑAS */}
        {activeTab === 'ofertas' && (
          <div className="space-y-4">
            {/* Ofertas detectadas automáticamente */}
            {prospect.detected_promos.length > 0 && (
              <div className="space-y-2 rounded-xl border border-border-subtle bg-background-elevated p-3">
                <p className="font-black text-foreground uppercase">
                  Ofertas y Servicios Detectados en Google
                </p>
                <div className="space-y-2">
                  {prospect.detected_promos.map((pr, idx) => (
                    <div
                      key={`${pr.keyword}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-card p-2.5"
                    >
                      <p className="min-w-0 flex-1 text-muted-foreground">
                        <strong className="text-accent-flash uppercase">[{pr.keyword}]</strong>{' '}
                        {pr.snippet}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleUseDetectedPromo(pr.keyword, pr.snippet)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Usar como oferta
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Crear o pegar ofertas antes de publicar (cualquier plan) */}
            <div className="space-y-3 rounded-xl border-2 border-primary/40 bg-primary/5 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 font-black text-foreground uppercase">
                  <Flame className="h-4 w-4 text-accent-flash" />
                  Ofertas a Publicar con la Ficha (Aplica a todos los planes, incluido Gratis)
                </p>
                {queuedOffers.length > 0 && (
                  <Badge variant="flash">{queuedOffers.length} listas para publicar</Badge>
                )}
              </div>

              {queuedOffers.length > 0 && (
                <div className="space-y-1.5">
                  {queuedOffers.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="flash">{item.badge_label}</Badge>
                          <span className="truncate font-extrabold text-foreground">
                            {item.title}
                          </span>
                          {item.price_label && (
                            <span className="font-mono font-bold text-primary">
                              {item.price_label}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {item.description} · {item.duration_days} días
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setQueuedOffers((prev) => prev.filter((o) => o.id !== item.id))
                        }
                        aria-label="Eliminar oferta"
                        className="cursor-pointer rounded p-1 text-muted-foreground hover:text-accent-flash"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid gap-2.5 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-bold text-foreground uppercase">
                    Título de la oferta
                  </label>
                  <input
                    value={offerTitle}
                    onChange={(e) => setOfferTitle(e.target.value)}
                    placeholder="Ej. Televisor LED 32'' en oferta o 20% en medicamentos"
                    className="h-9 w-full rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-foreground uppercase">
                    Etiqueta / Badge
                  </label>
                  <input
                    value={offerBadge}
                    onChange={(e) => setOfferBadge(e.target.value)}
                    placeholder="2x1 / 20% OFF"
                    className="h-9 w-full rounded-xl border border-border bg-card px-2.5 text-xs font-bold text-foreground"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-foreground uppercase">
                    Precio / Ref.
                  </label>
                  <input
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    placeholder="Ej. $99 o Bs. 3.500"
                    className="h-9 w-full rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
                  />
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-4">
                <div className="sm:col-span-3">
                  <label className="mb-1 block font-bold text-foreground uppercase">
                    Detalle / Condiciones (puedes pegar texto de Google Business)
                  </label>
                  <textarea
                    rows={2}
                    value={offerDescription}
                    onChange={(e) => setOfferDescription(e.target.value)}
                    placeholder="Pega aquí las condiciones, productos o detalles de la promoción..."
                    className="w-full rounded-xl border border-border bg-card p-2 text-xs text-foreground"
                  />
                </div>
                <div className="flex flex-col justify-between gap-2">
                  <div>
                    <label className="mb-1 block font-bold text-foreground uppercase">
                      Vigencia (días)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={offerDurationDays}
                      onChange={(e) => setOfferDurationDays(e.target.value)}
                      className="h-9 w-full rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleQueueOffer}
                    disabled={!offerTitle.trim()}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar oferta
                  </Button>
                </div>
              </div>
            </div>

            {/* Reseñas adicionales */}
            <div className="space-y-3 rounded-xl border border-border-subtle bg-background-elevated p-3">
              <p className="inline-flex items-center gap-1.5 font-black text-foreground uppercase">
                <MessageSquarePlus className="h-4 w-4 text-primary" />
                Reseñas de Google y Adicionales ({combinedReviews.length})
              </p>

              {combinedReviews.length > 0 && (
                <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                  {combinedReviews.map((rev, idx) => (
                    <div
                      key={`${rev.author_name}-${idx}`}
                      className="rounded-xl border border-border-subtle bg-card p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-foreground">{rev.author_name}</span>
                        <span className="inline-flex items-center gap-0.5 font-mono font-bold text-warning">
                          <Star className="h-3 w-3 fill-warning text-warning" />
                          {rev.rating}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid gap-2 sm:grid-cols-4">
                <input
                  value={revAuthor}
                  onChange={(e) => setRevAuthor(e.target.value)}
                  placeholder="Nombre del cliente..."
                  className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground"
                />
                <select
                  value={revRating}
                  onChange={(e) => setRevRating(e.target.value)}
                  className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs font-bold text-foreground"
                >
                  <option value="5">5 ★ Excelente</option>
                  <option value="4">4 ★ Muy bueno</option>
                  <option value="3">3 ★ Bueno</option>
                  <option value="2">2 ★ Regular</option>
                  <option value="1">1 ★ Bajo</option>
                </select>
                <input
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Pegar comentario / reseña adicional..."
                  className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs text-foreground sm:col-span-2"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddAdditionalReview}
                  disabled={!revAuthor.trim() || !revComment.trim()}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar reseña adicional
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cerrar
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={submitting}
              onClick={() => {
                void handleSaveDraft();
              }}
            >
              <Save className="h-3.5 w-3.5" />
              Guardar borrador
            </Button>
            {prospect.status !== 'MIGRATED' && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={submitting}
                onClick={() => {
                  void handlePublish();
                }}
              >
                <ArrowRightCircle className="h-3.5 w-3.5" />
                {submitting ? 'Publicando...' : 'Publicar en directorio'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
