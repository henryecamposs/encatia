import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Check,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Loader2,
  Plus,
  Receipt,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  UserCheck,
} from 'lucide-react';
import {
  BUSINESS_PLANS,
  CATIA_SECTORS,
  EMPTY_ZONE_PLACEHOLDER,
  ENCATIA_SALES_WHATSAPP,
  PAYMENT_METHODS,
  getMergedBusinessCategories,
  getSectorLabel,
} from '@/domain/constants';
import { SocialShareBar } from '@/features/messaging/SocialShareBar';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import {
  quickFieldBusinessSchema,
  type QuickFieldBusinessFormValues,
} from '@/domain/schemas';
import { addHoursCaracasIso } from '@/domain/time-caracas';
import type {
  Business,
  BusinessPlan,
  PaymentMethod,
  ResolvedGoogleBusinessData,
} from '@/domain/types';
import {
  lookupVenezuelanCedula,
  normalizeCedulaDigits,
  type CedulaVeRecord,
} from '@/domain/ci-ve';
import { normalizeVenezuelanPhone } from '@/domain/offer-ranking';
import {
  getRepository,
  useBusinessCategories,
  useCreateBusinessMutation,
  useGeoSectors,
  useResolvedZone,
  useUpdateBusinessMutation,
  useZones,
} from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import {
  buildBreadcrumbsSchema,
  buildOrganizationSchema,
  CANONICAL_ROOT_DOMAIN,
  DEFAULT_OG_IMAGE,
} from '@/domain/seo';
import { SeoHead } from '@/components/seo/SeoHead';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { GoogleBusinessImportBox } from '@/components/ui/GoogleBusinessImportBox';
import { ImageUploadField } from '@/components/ui/ImageUploadField';
import { SearchableCategorySelect } from '@/components/ui/SearchableCategorySelect';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { ZoneMapPicker } from '@/components/ui/ZoneMapPicker';

const PUBLISH_SEO = {
  title: 'Publica tu Comercio o Servicio en Venezuela | esmasbarato.com',
  description:
    'Registra tu comercio, taller o emprendimiento en esmasbarato.com (enCaracas, enCatia y los 24 estados). Activación inmediata, ofertas flash y contacto directo por WhatsApp.',
  canonicalUrl: `${CANONICAL_ROOT_DOMAIN}/publicar`,
  h1: 'Publica tu comercio en esmasbarato.com',
  answerSummary:
    'Registra tu negocio en el directorio hiperlocal de Venezuela con activación inmediata y contacto directo por WhatsApp.',
  keywords: ['publicar comercio venezuela', 'anunciar tienda catia', 'esmasbarato publicar'],
  isoRegion: 'VE',
  placename: 'Venezuela',
  latitude: 10.4806,
  longitude: -66.9036,
  ogImage: DEFAULT_OG_IMAGE,
  jsonLdGraph: [
    buildOrganizationSchema(),
    buildBreadcrumbsSchema([
      { name: 'Inicio', url: `${CANONICAL_ROOT_DOMAIN}/` },
      { name: 'Publicar Comercio', url: `${CANONICAL_ROOT_DOMAIN}/publicar` },
    ]),
  ],
};

export function PublishBusinessPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const verifyTargetSlug = searchParams.get('verificar')?.trim() ?? '';
  const repo = getRepository();
  const createBusiness = useCreateBusinessMutation();
  const updateBusiness = useUpdateBusinessMutation();
  const { dispatchMessage, enqueueMessage } = useProgrammedMessenger();
  const openAiposModal = useAppStore((s) => s.openAiposModal);
  const logoutMerchant = useAppStore((s) => s.logoutMerchant);
  const activeZoneSlug = useAppStore((s) => s.activeZoneSlug);
  const { data: activeZone = EMPTY_ZONE_PLACEHOLDER } = useResolvedZone(activeZoneSlug);
  const { data: allZones = [] } = useZones();
  const { data: dynamicCategories } = useBusinessCategories();
  const availableCategories = getMergedBusinessCategories(dynamicCategories);
  const [importedGoogleData, setImportedGoogleData] = useState<ResolvedGoogleBusinessData | null>(
    null,
  );
  const [verifyingBusiness, setVerifyingBusiness] = useState<Business | null>(null);
  const [loadingVerifyTarget, setLoadingVerifyTarget] = useState(false);

  const [selectedZoneId, setSelectedZoneId] = useState<string>(activeZone.id);
  const { data: zoneSectors = [] } = useGeoSectors(selectedZoneId);
  const selectedZone = allZones.find((z) => z.id === selectedZoneId) ?? activeZone;

  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerRoleTitle, setOwnerRoleTitle] = useState('');
  const [cedulaInput, setCedulaInput] = useState('');
  const [ciLookupLoading, setCiLookupLoading] = useState(false);
  const [ciLookupError, setCiLookupError] = useState<string | null>(null);
  const [verifiedIdentity, setVerifiedIdentity] = useState<CedulaVeRecord | null>(null);

  const [turnstileToken, setTurnstileToken] = useState('');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [createdBiz, setCreatedBiz] = useState<Business | null>(null);
  const [customTagInput, setCustomTagInput] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const formSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setSelectedZoneId(activeZone.id);
  }, [activeZone.id]);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<QuickFieldBusinessFormValues>({
    resolver: zodResolver(quickFieldBusinessSchema),
    defaultValues: {
      name: '',
      tagline: '',
      description: '',
      category: 'talleres',
      sector: 'bulevar-catia',
      custom_sector: '',
      tags: [],
      landmark_reference: '',
      maps_url: '',
      whatsapp_phone: '',
      merchant_pin: '',
      cover_image_url: '',
      payment_methods: ['pago-movil', 'efectivo-usd'],
      has_delivery: false,
      plan: 'comercio',
      billing_cycle: 'monthly',
      is_verified: false,
      has_aipos_express: false,
      welcome_message: '¡Hola! Escríbenos por aquí y te atendemos enseguida.',
    },
  });

  const globalTags = useAppStore((s) => s.globalTags);
  const addGlobalTag = useAppStore((s) => s.addGlobalTag);

  const selectedPlan = watch('plan');
  const selectedSector = watch('sector');
  const selectedPayments = watch('payment_methods');
  const selectedTags = watch('tags') ?? [];
  const currentLat = watch('latitude');
  const currentLng = watch('longitude');

  const allDisplayTags = Array.from(new Set([...globalTags, ...selectedTags]));

  const togglePayment = (pm: PaymentMethod) => {
    const next = selectedPayments.includes(pm)
      ? selectedPayments.filter((item) => item !== pm)
      : [...selectedPayments, pm];
    setValue('payment_methods', next, { shouldValidate: true });
  };

  const toggleTag = (tag: string) => {
    const clean = tag.trim();
    if (!clean) return;
    if (selectedTags.includes(clean)) {
      setValue('tags', selectedTags.filter((t) => t !== clean));
    } else if (selectedTags.length < 10) {
      addGlobalTag(clean);
      setValue('tags', [...selectedTags, clean]);
    }
  };

  const handleGoogleImport = (data: ResolvedGoogleBusinessData) => {
    setImportedGoogleData(data);
    if (data.name && data.name !== 'Comercio desde Google') {
      setValue('name', data.name, { shouldValidate: true });
    }
    if (data.suggested_category) {
      setValue('category', data.suggested_category, { shouldValidate: true });
    } else if (data.category) {
      setValue('category', data.category, { shouldValidate: true });
    }
    const refText = data.landmark_reference || data.address_short;
    if (refText) {
      setValue('landmark_reference', refText.slice(0, 120), { shouldValidate: true });
    }
    if (data.resolved_url) {
      setValue('maps_url', data.resolved_url, { shouldValidate: true });
    }
    if (data.whatsapp_phone) {
      setValue('whatsapp_phone', data.whatsapp_phone, { shouldValidate: true });
    }
    if (data.photos_urls?.[0]) {
      setValue('cover_image_url', data.photos_urls[0], { shouldValidate: false });
    }
    if (
      typeof data.latitude === 'number' &&
      typeof data.longitude === 'number' &&
      Number.isFinite(data.latitude) &&
      Number.isFinite(data.longitude)
    ) {
      setValue('latitude', data.latitude, { shouldValidate: true });
      setValue('longitude', data.longitude, { shouldValidate: true });
      const matchingZone = allZones.find(
        (z) =>
          z.bounds &&
          data.latitude! >= z.bounds.south &&
          data.latitude! <= z.bounds.north &&
          data.longitude! >= z.bounds.west &&
          data.longitude! <= z.bounds.east,
      );
      if (matchingZone) {
        setSelectedZoneId(matchingZone.id);
      }
    }
  };

  useEffect(() => {
    if (!verifyTargetSlug) {
      setVerifyingBusiness(null);
      return;
    }
    let cancelled = false;
    setLoadingVerifyTarget(true);
    void (async () => {
      try {
        const found =
          (await repo.getBusinessBySlug(verifyTargetSlug)) ??
          (await repo.getBusinessById(verifyTargetSlug));
        if (!found || cancelled) return;

        setVerifyingBusiness(found);
        if (found.zone_id) setSelectedZoneId(found.zone_id);
        setValue('name', found.name, { shouldValidate: false });
        setValue('tagline', found.tagline, { shouldValidate: false });
        setValue('description', found.description || '', { shouldValidate: false });
        setValue('category', found.category, { shouldValidate: false });
        setValue('sector', found.sector || 'otro', { shouldValidate: false });
        setValue('custom_sector', found.custom_sector ?? '', { shouldValidate: false });
        setValue('tags', found.tags ?? [], { shouldValidate: false });
        setValue('landmark_reference', found.landmark_reference, { shouldValidate: false });
        setValue('maps_url', found.maps_url ?? '', { shouldValidate: false });
        if (typeof found.latitude === 'number') setValue('latitude', found.latitude);
        if (typeof found.longitude === 'number') setValue('longitude', found.longitude);
        setValue('whatsapp_phone', found.whatsapp_phone || '', { shouldValidate: false });
        setValue('cover_image_url', found.cover_image_url || '', { shouldValidate: false });
        setValue(
          'payment_methods',
          found.payment_methods.length > 0 ? found.payment_methods : ['pago-movil'],
          { shouldValidate: false },
        );
        setValue('has_delivery', Boolean(found.has_delivery), { shouldValidate: false });
        setValue('welcome_message', found.welcome_message || '¡Hola! Escríbenos por aquí.', {
          shouldValidate: false,
        });
        setValue('plan', found.plan || 'comercio', { shouldValidate: false });
        if (found.owner_info?.full_name) setOwnerName(found.owner_info.full_name);
        if (found.owner_info?.owner_phone) setOwnerPhone(found.owner_info.owner_phone);
        if (found.owner_info?.owner_email) setOwnerEmail(found.owner_info.owner_email);
        if (found.owner_info?.role_title) setOwnerRoleTitle(found.owner_info.role_title);
        if (found.owner_info?.document_id) {
          setCedulaInput(normalizeCedulaDigits(found.owner_info.document_id));
        }
        setTimeout(() => {
          if (typeof formSectionRef.current?.scrollIntoView === 'function') {
            formSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 120);
      } finally {
        if (!cancelled) setLoadingVerifyTarget(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [verifyTargetSlug, repo, setValue]);

  const handleValidateCedula = async () => {
    setCiLookupError(null);
    if (normalizeCedulaDigits(cedulaInput).length < 6) {
      setCiLookupError('Ingresa al menos 6 dígitos de cédula antes de validar.');
      return;
    }
    setCiLookupLoading(true);
    try {
      const result = await lookupVenezuelanCedula({
        cedula: cedulaInput,
        turnstileToken: '',
      });
      setVerifiedIdentity(result);
      const fullName = `${result.nombres} ${result.apellidos}`.replace(/\s+/g, ' ').trim();
      if (fullName) setOwnerName(fullName);
    } catch (err) {
      setVerifiedIdentity(null);
      setCiLookupError(
        err instanceof Error ? err.message : 'No se pudo validar el número de cédula.',
      );
    } finally {
      setCiLookupLoading(false);
    }
  };

  const handleSelectPlanDirect = (planKey: BusinessPlan) => {
    setValue('plan', planKey);
    setValue('billing_cycle', billingCycle);
    if (typeof formSectionRef.current?.scrollIntoView === 'function') {
      formSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const onSubmit = async (values: QuickFieldBusinessFormValues) => {
    if (!acceptedTerms) {
      setError('root', { message: 'Debes aceptar los Términos y Condiciones para continuar.' });
      return;
    }
    if (values.sector === 'otro' && !values.custom_sector?.trim()) {
      setError('custom_sector', { message: 'Indica el nombre de tu sector.' });
      return;
    }

    if (verifyingBusiness) {
      if (!verifiedIdentity) {
        setError('root', {
          message:
            'Para verificar este comercio debes consultar y validar la cédula de la persona contacto.',
        });
        return;
      }
      const normOwnerPhone = normalizeVenezuelanPhone(ownerPhone || values.whatsapp_phone);
      if (!normOwnerPhone.startsWith('58') || normOwnerPhone.length !== 12) {
        setError('root', {
          message: 'Ingresa un teléfono directo venezolano válido del titular o encargado.',
        });
        return;
      }
      if (!ownerEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail.trim())) {
        setError('root', {
          message: 'Ingresa un correo electrónico real de la persona de contacto para verificar.',
        });
        return;
      }
    }

    const identityPayload = verifiedIdentity
      ? {
          verified: true,
          source: 'aipos-api-ci-ve',
          cedula: verifiedIdentity.cedula,
          rif: verifiedIdentity.rif,
          nombres: verifiedIdentity.nombres,
          apellidos: verifiedIdentity.apellidos,
          estado: verifiedIdentity.estado,
          verified_at: new Date().toISOString(),
        }
      : undefined;

    const scannerApi =
      repo.mode === 'supabase'
        ? (import.meta.env.VITE_SCANNER_API_URL as string | undefined)?.trim() ||
          'https://api.esmasbarato.com/scanner/v1'
        : '';

    if (scannerApi && !turnstileToken) {
      setError('root', { message: 'Completa la verificación anti-bot de Cloudflare para continuar.' });
      return;
    }

    try {
      const trialExpiresAt = addHoursCaracasIso(72);
      const matchedSectorObj = zoneSectors.find((s) => s.slug === values.sector);
      let created: Business;

      const importedExtra = importedGoogleData
        ? {
            gbp_place_id: importedGoogleData.place_id,
            gbp_review_url: importedGoogleData.reviews_link,
            google_maps_reviews_url: importedGoogleData.reviews_link,
            gallery_urls: importedGoogleData.photos_urls?.slice(1) ?? [],
            baseline_rating: importedGoogleData.rating,
            baseline_reviews_count: importedGoogleData.reviews_count ?? 0,
            google_reviews: importedGoogleData.google_reviews ?? [],
            google_reviews_per_rating: importedGoogleData.reviews_per_rating ?? {},
            schedule: importedGoogleData.weekly_schedule,
            metadata: {
              location: {
                landmark_reference: values.landmark_reference,
                address_raw: importedGoogleData.address_short,
                plus_code: importedGoogleData.plus_code,
                latitude: values.latitude ?? importedGoogleData.latitude,
                longitude: values.longitude ?? importedGoogleData.longitude,
              },
              google_profile: {
                place_id: importedGoogleData.place_id,
                cid: importedGoogleData.cid,
                data_id: importedGoogleData.data_id,
                google_maps_url: importedGoogleData.resolved_url,
                reviews_link: importedGoogleData.reviews_link,
                category_raw: importedGoogleData.category,
                price_range: importedGoogleData.price_range,
                source_engine: importedGoogleData.source,
              },
              attributes: importedGoogleData.about_raw
                ? { about_raw: importedGoogleData.about_raw }
                : undefined,
              media: importedGoogleData.photos_urls?.length
                ? {
                    cover_url: importedGoogleData.photos_urls[0],
                    google_photos_url: importedGoogleData.resolved_url,
                    photos: importedGoogleData.photos_urls.map((u) => ({
                      url: u,
                      high_res_url: u,
                      source: 'google_link',
                    })),
                    videos: [],
                  }
                : undefined,
            },
          }
        : {};

      if (scannerApi) {
        const res = await fetch(`${scannerApi.replace(/\/$/, '')}/public/merchants/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...values,
            ...importedExtra,
            ...(verifyingBusiness ? { verify_business_id: verifyingBusiness.id } : {}),
            ...(identityPayload ? { identity_verification: identityPayload } : {}),
            owner_name: ownerName.trim() || values.name,
            owner_document_id: verifiedIdentity
              ? `V-${verifiedIdentity.cedula}`
              : cedulaInput
                ? `V-${normalizeCedulaDigits(cedulaInput)}`
                : undefined,
            owner_phone: ownerPhone.trim() || values.whatsapp_phone,
            owner_email: ownerEmail.trim() || undefined,
            owner_role_title: ownerRoleTitle.trim() || undefined,
            state_id: selectedZone.state_id ?? 'state-distrito-capital',
            zone_id: selectedZone.id,
            sector_id: matchedSectorObj?.id ?? null,
            billing_cycle: billingCycle,
            turnstileToken,
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          error?: string;
          business?: Business;
        };
        if (!res.ok || !json.business) {
          throw new Error(json.error || 'No se pudo registrar el comercio.');
        }
        created = json.business;
      } else if (verifyingBusiness) {
        created = await updateBusiness.mutateAsync({
          id: verifyingBusiness.id,
          input: {
            ...values,
            ...importedExtra,
            state_id: selectedZone.state_id ?? 'state-distrito-capital',
            zone_id: selectedZone.id,
            sector_id: matchedSectorObj?.id,
            billing_cycle: billingCycle,
            status: values.plan === 'free' ? 'active' : 'pending',
            owner_info: {
              full_name: ownerName.trim() || values.name,
              document_id: verifiedIdentity ? `V-${verifiedIdentity.cedula}` : undefined,
              owner_phone: ownerPhone.trim() || values.whatsapp_phone,
              owner_email: ownerEmail.trim() || undefined,
              role_title: ownerRoleTitle.trim() || undefined,
            },
            metadata: {
              ...verifyingBusiness.metadata,
              ...(identityPayload ? { identity_verification: identityPayload } : {}),
              verification_claim: {
                requested_at: new Date().toISOString(),
                source: 'publicar_verificar',
                identity_verified: Boolean(identityPayload?.verified),
              },
            },
          },
        });
      } else {
        created = await createBusiness.mutateAsync({
          ...values,
          ...importedExtra,
          state_id: selectedZone.state_id ?? 'state-distrito-capital',
          zone_id: selectedZone.id,
          sector_id: matchedSectorObj?.id,
          billing_cycle: billingCycle,
          status: 'pending',
          trial_expires_at: trialExpiresAt,
          is_verified: false,
          owner_info: ownerName.trim()
            ? {
                full_name: ownerName.trim(),
                document_id: verifiedIdentity ? `V-${verifiedIdentity.cedula}` : undefined,
                owner_phone: ownerPhone.trim() || values.whatsapp_phone,
                owner_email: ownerEmail.trim() || undefined,
                role_title: ownerRoleTitle.trim() || undefined,
              }
            : undefined,
          ...(identityPayload
            ? {
                metadata: {
                  ...('metadata' in importedExtra && importedExtra.metadata
                    ? importedExtra.metadata
                    : {}),
                  identity_verification: identityPayload,
                },
              }
            : {}),
        });
      }

      // En modo demo (sin orchestrator), encolar obligatoriamente el mensaje de bienvenida/verificación
      if (!scannerApi) {
        const originUrl =
          typeof window !== 'undefined' ? window.location.origin : CANONICAL_ROOT_DOMAIN;
        const hubHost =
          typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
        const sectorLabel = getSectorLabel(created.sector, created.custom_sector);
        const zoneDomain = selectedZone.domain || hubHost;
        try {
          await enqueueMessage({
            templateKey: 'field_quick_register_welcome',
            recipientPhone: created.whatsapp_phone,
            recipientName: created.name,
            sectorLabel,
            businessId: created.id,
            sourceContext: verifyingBusiness
              ? 'public_verify_business_auto_queue'
              : 'public_publish_business_auto_queue',
            variables: {
              nombre_comercio: created.name,
              nombre_zona: selectedZone.name,
              dominio_zona: zoneDomain,
              dominio_hub: hubHost,
              nombre_sector: sectorLabel,
              url_vitrina: `${originUrl}/comercio/${created.slug}?aceptar_terminos=1`,
              url_mi_negocio: `${originUrl}/mi-negocio`,
              telefono_comercio: created.whatsapp_phone,
              pin_acceso: created.merchant_pin ?? 'Consultar',
            },
          });
        } catch {
          // No bloquear el alta si la cola falla en entorno local
        }
      }

      // Por seguridad, no iniciar sesión automática: exigir autenticación con WhatsApp y PIN en /mi-negocio
      logoutMerchant();
      setCreatedBiz(created);
    } catch (err) {
      setError('root', {
        message: err instanceof Error ? err.message : 'No se pudo activar tu cuenta.',
      });
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-8">
      <SeoHead seo={PUBLISH_SEO} />
      {/* Banner Principal */}
      <div className="urban-card rounded-2xl bg-asphalt p-6 text-asphalt-foreground sm:p-8">
        <Badge variant="primary" className="mb-3">
          Cero inventario obligatorio · Activa y publica hoy por 3 días
        </Badge>
        <h1 className="font-display text-4xl font-black uppercase sm:text-5xl">
          Pon tu negocio o taller en <span className="text-primary">{activeZone.name}</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-asphalt-foreground/85">
          Elige tu plan, crea tu PIN de acceso y empieza a publicar tus ofertas de inmediato mientras validamos tu cuenta.
        </p>
      </div>

      {/* Publicidad Resaltada AIPOS Express */}
      <section className="urban-card relative overflow-hidden rounded-2xl border-primary bg-gradient-to-r from-asphalt via-asphalt to-primary/25 p-5 text-asphalt-foreground sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-black tracking-wider text-primary-foreground uppercase">
              <Sparkles className="h-3 w-3" />
              Impulsa tu negocio con AIPOS Express
            </span>
            <h2 className="font-display text-2xl font-black uppercase sm:text-3xl">
              Factura tu negocio, organiza ventas, inventario y contabilidad desde el móvil
            </h2>
            <p className="max-w-2xl text-xs text-asphalt-foreground/85 sm:text-sm">
              <strong>Sin complicaciones:</strong> emite comprobantes, lleva caja diaria con tasa BCV automática y controla tu stock desde tu celular con tarifa preferencial por estar en {activeZone.name}.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={() => openAiposModal(null)}
            className="shrink-0"
          >
            <Receipt className="h-4 w-4" />
            Activar AIPOS Express
          </Button>
        </div>
      </section>

      {/* Selector Mensual / Anual + Comparativa de Planes */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-black uppercase text-foreground">
              Elige y activa tu plan
            </h2>
            <p className="text-xs text-muted-foreground">
              Desde $3.90/mes y $7.90/mes por 3 meses (luego $5 y $15/mes) o ahorra pagando anual. Activas hoy mismo y publicas al instante.
            </p>
          </div>

          <div className="inline-flex rounded-xl border-2 border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                billingCycle === 'monthly'
                  ? 'bg-asphalt text-asphalt-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Mensual
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                billingCycle === 'annual'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Anual (Ahorra)
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {(['free', 'comercio', 'vip'] as const).map((planKey) => {
            const plan = BUSINESS_PLANS[planKey];
            const isVip = planKey === 'vip';
            const isSelected = selectedPlan === planKey;
            const displayPrice =
              billingCycle === 'annual' ? plan.annualPriceLabel : plan.priceLabel;

            return (
              <div
                key={planKey}
                className={`urban-card flex flex-col rounded-2xl p-5 transition-all ${
                  isSelected
                    ? 'ring-2 ring-primary'
                    : isVip
                      ? 'border-primary'
                      : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl font-black uppercase text-foreground">
                    Plan {plan.label}
                  </h3>
                  {isVip && <Badge variant="flash">Más vendido</Badge>}
                </div>

                <div className="mt-1 flex items-baseline gap-2">
                  <p className="font-display text-3xl font-black text-primary">{displayPrice}</p>
                  {billingCycle === 'monthly' && plan.strikePriceLabel && (
                    <span className="text-xs font-bold text-muted-foreground line-through">
                      {plan.strikePriceLabel}
                    </span>
                  )}
                  {billingCycle === 'annual' && plan.annualStrikeLabel && (
                    <span className="text-xs font-bold text-muted-foreground line-through">
                      {plan.annualStrikeLabel}
                    </span>
                  )}
                </div>
                {billingCycle === 'monthly' && plan.promoNote && (
                  <p className="mt-1 text-[11px] font-extrabold text-primary">{plan.promoNote}</p>
                )}
                {billingCycle === 'annual' && plan.annualPromoNote && (
                  <p className="mt-1 text-[11px] font-extrabold text-success">
                    {plan.annualPromoNote}
                  </p>
                )}

                <ul className="mt-4 flex-1 space-y-2 text-xs text-muted-foreground">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  type="button"
                  variant={isSelected ? 'primary' : 'outline'}
                  size="md"
                  className="mt-5 w-full"
                  onClick={() => handleSelectPlanDirect(planKey)}
                >
                  {isSelected ? `Plan ${plan.label} seleccionado` : `Activar Plan ${plan.label}`}
                </Button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Importador 1-clic desde Google (solo para comercios nuevos fuera del directorio, encima del formulario) */}
      {!createdBiz && !verifyingBusiness && !loadingVerifyTarget && (
        <GoogleBusinessImportBox onImported={handleGoogleImport} />
      )}

      {/* Formulario Directo de Activación */}
      <section ref={formSectionRef} className="urban-card min-w-0 w-full overflow-hidden rounded-2xl p-5 sm:p-6">
        {createdBiz ? (
          <div className="space-y-4 py-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-border bg-success/15 text-success">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="font-display text-3xl font-black uppercase text-foreground">
              {verifyingBusiness
                ? `¡Verificación registrada para ${createdBiz.name}!`
                : `¡Cuenta activada para ${createdBiz.name}!`}
            </h2>
            <p className="mx-auto max-w-lg text-sm text-muted-foreground">
              {verifyingBusiness ? (
                <>
                  Tu solicitud quedó registrada para validación del equipo.{' '}
                  <strong className="text-foreground">
                    Por seguridad, para configurar la vitrina o publicar ofertas debes iniciar sesión en Mi Negocio
                  </strong>{' '}
                  con el WhatsApp y PIN del titular.
                </>
              ) : (
                <>
                  Tu cuenta quedó <strong>en observación para aprobar el plan</strong>, pero{' '}
                  <strong className="text-foreground">ya puedes publicar durante 3 días</strong>. Tu PIN de acceso es{' '}
                  <strong className="font-mono text-primary">{createdBiz.merchant_pin}</strong>. Úsalo junto a tu WhatsApp para iniciar sesión.
                </>
              )}
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Button variant="primary" size="lg" onClick={() => navigate('/mi-negocio')}>
                Ir a Mi Negocio e iniciar sesión
              </Button>
              <Button
                type="button"
                variant="success"
                size="lg"
                onClick={() => {
                  const originUrl =
                    typeof window !== 'undefined' ? window.location.origin : CANONICAL_ROOT_DOMAIN;
                  const hubHost =
                    typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
                  const sectorLabel = getSectorLabel(createdBiz.sector, createdBiz.custom_sector);
                  void dispatchMessage({
                    templateKey: 'merchant_business_created_to_system',
                    recipientOverride: ENCATIA_SALES_WHATSAPP,
                    recipientLabel: `Sistema (${createdBiz.name})`,
                    businessId: createdBiz.id,
                    sourceContext: 'publish_business_created_to_system',
                    variables: {
                      nombre_zona: selectedZone.name,
                      dominio_zona: selectedZone.domain || hubHost,
                      dominio_hub: hubHost,
                      nombre_comercio: createdBiz.name,
                      nombre_sector: sectorLabel,
                      plan_comercial: BUSINESS_PLANS[createdBiz.plan].label,
                      ciclo_plan: billingCycle === 'annual' ? 'Anual' : 'Mensual',
                      url_vitrina: `${originUrl}/comercio/${createdBiz.slug}?aceptar_terminos=1`,
                    },
                  });
                }}
              >
                Enviar comprobante al sistema por WhatsApp
              </Button>
            </div>

            <div className="mx-auto max-w-xl pt-2 text-left">
              <SocialShareBar
                businessName={createdBiz.name}
                sectorLabel={getSectorLabel(createdBiz.sector, createdBiz.custom_sector)}
                zoneName={selectedZone.name}
                publicUrl={`${typeof window !== 'undefined' ? window.location.origin : CANONICAL_ROOT_DOMAIN}/comercio/${createdBiz.slug}`}
                businessId={createdBiz.id}
                sourceContext="publish_business_created_social"
                titleLabel="¡Anuncia tu nueva vitrina en tus redes sociales!"
              />
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="min-w-0 w-full space-y-5" autoComplete="off" noValidate>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div className="flex items-center gap-2">
                <Store className="h-5 w-5 text-primary" />
                <div>
                  <h2 className="font-display text-2xl font-black uppercase text-foreground">
                    {verifyingBusiness
                      ? `Reclamar como dueño: ${verifyingBusiness.name}`
                      : `Activa tu cuenta · Plan ${BUSINESS_PLANS[selectedPlan].label}`}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {verifyingBusiness
                      ? 'Estás reclamando este comercio como su dueño. Valida tu cédula de identidad al final y confirma tu teléfono y correo reales.'
                      : 'Crea tu usuario, define tu PIN de 4 dígitos y publica de inmediato por 3 días mientras aprobamos tu registro.'}
                  </p>
                </div>
              </div>
              <Badge variant="primary">
                {billingCycle === 'annual'
                  ? BUSINESS_PLANS[selectedPlan].annualPriceLabel
                  : BUSINESS_PLANS[selectedPlan].priceLabel}
              </Badge>
            </div>

            {loadingVerifyTarget && (
              <div className="space-y-3 rounded-2xl border-2 border-primary/30 bg-card p-4" aria-busy="true">
                <div className="flex items-center gap-2 text-xs font-bold text-primary">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Cargando datos del comercio comunitario...
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="h-10 animate-pulse rounded-xl bg-muted" />
                  <div className="h-10 animate-pulse rounded-xl bg-muted" />
                  <div className="h-10 animate-pulse rounded-xl bg-muted" />
                  <div className="h-10 animate-pulse rounded-xl bg-muted" />
                </div>
                <div className="h-24 animate-pulse rounded-xl bg-muted" />
              </div>
            )}

            <fieldset
              disabled={loadingVerifyTarget}
              className="min-w-0 w-full max-w-full space-y-5 disabled:pointer-events-none disabled:opacity-50"
            >

            {verifyingBusiness && (
              <div className="rounded-xl border-2 border-warning/40 bg-warning/10 px-4 py-3 text-xs text-foreground">
                <p className="font-extrabold uppercase">
                  Modo Verificación de Ficha Existente ({verifyingBusiness.slug})
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  Al completar el formulario se actualizará esta ficha conservando su historial y reseñas, y podrás enviar la confirmación al WhatsApp oficial de verificaciones (+58 414-7462136).
                </p>
              </div>
            )}

            {/* Datos de Pago del Hub (si elige Comercio o VIP) */}
            {selectedPlan !== 'free' && (
              <div className="rounded-2xl border-2 border-primary/50 bg-primary/5 p-4">
                <div className="flex items-center gap-2 text-xs font-black uppercase text-primary">
                  <CreditCard className="h-4 w-4" />
                  Datos de pago oficiales ({activeZone.name})
                </div>
                <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                  <p>
                    <strong>Pago Móvil:</strong> {activeZone.payment_info.pago_movil_bank} ·{' '}
                    <span className="font-mono font-bold">{activeZone.payment_info.pago_movil_phone}</span>
                  </p>
                  <p>
                    <strong>Titular / RIF:</strong> {activeZone.payment_info.holder_name} ({activeZone.payment_info.holder_id})
                  </p>
                  {activeZone.payment_info.zelle_email && (
                    <p>
                      <strong>Zelle:</strong>{' '}
                      <span className="font-mono">{activeZone.payment_info.zelle_email}</span>
                    </p>
                  )}
                  {activeZone.payment_info.binance_id && (
                    <p>
                      <strong>Binance Pay:</strong>{' '}
                      <span className="font-mono">{activeZone.payment_info.binance_id}</span>
                    </p>
                  )}
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Tu cuenta se activa en observación al instante para que publiques hoy durante 3 días mientras validamos tu pago.
                </p>
              </div>
            )}

            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Nombre del local o taller *
                </label>
                <input
                  {...register('name')}
                  autoComplete="new-password"
                  readOnly
                  onFocus={(e) => e.currentTarget.removeAttribute('readOnly')}
                  placeholder="Ej. Taller El Chamo"
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
                {errors.name && (
                  <p className="mt-1 text-xs font-semibold text-accent-flash">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  WhatsApp de contacto (será tu usuario y para recuperar PIN) *
                </label>
                <input
                  {...register('whatsapp_phone')}
                  autoComplete="new-password"
                  readOnly
                  onFocus={(e) => e.currentTarget.removeAttribute('readOnly')}
                  placeholder="0414-1234567"
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
                {errors.whatsapp_phone && (
                  <p className="mt-1 text-xs font-semibold text-accent-flash">
                    {errors.whatsapp_phone.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 inline-flex items-center gap-1 text-xs font-bold uppercase text-foreground">
                  <KeyRound className="h-3.5 w-3.5 text-primary" />
                  PIN de acceso rápido
                </label>
                <input type="hidden" {...register('merchant_pin')} value="" />
                <div className="flex h-10 w-full items-center rounded-xl border-2 border-border bg-muted px-3 text-xs font-bold text-muted-foreground">
                  Generado automáticamente por el sistema al publicar
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Categoría / Rubro *
                </label>
                <Controller
                  name="category"
                  control={control}
                  render={({ field }) => (
                    <SearchableCategorySelect
                      value={field.value}
                      onChange={field.onChange}
                      options={availableCategories.map((c) => ({ value: c.value, label: c.label }))}
                      placeholder="Escribe para buscar categoría..."
                    />
                  )}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Tu nombre (propietario / encargado) {verifyingBusiness ? '*' : ''}
                </label>
                <input
                  type="text"
                  name="biz_owner_contact_person"
                  autoComplete="new-password"
                  readOnly
                  onFocus={(e) => e.currentTarget.removeAttribute('readOnly')}
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Ej. Carlos Pérez (autocompletado al validar cédula)"
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Teléfono directo de contacto {verifyingBusiness ? '*' : '(opcional)'}
                </label>
                <input
                  type="text"
                  name="biz_owner_direct_phone"
                  autoComplete="new-password"
                  readOnly
                  onFocus={(e) => e.currentTarget.removeAttribute('readOnly')}
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  placeholder="0414-1234567"
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Correo electrónico de contacto {verifyingBusiness ? '*' : '(opcional)'}
                </label>
                <input
                  type="text"
                  inputMode="email"
                  name="biz_contact_mailbox"
                  autoComplete="new-password"
                  readOnly
                  onFocus={(e) => e.currentTarget.removeAttribute('readOnly')}
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  placeholder="contacto@negocio.com"
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Cargo en el comercio (opcional)
                </label>
                <input
                  type="text"
                  value={ownerRoleTitle}
                  onChange={(e) => setOwnerRoleTitle(e.target.value)}
                  placeholder="Ej. Propietario / Gerente"
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Zona del local *
                </label>
                <select
                  value={selectedZoneId}
                  onChange={(e) => {
                    const nextZoneId = e.target.value;
                    setSelectedZoneId(nextZoneId);
                    setValue('sector', 'otro');
                  }}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                >
                  {allZones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.short_name} ({z.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Sector en {selectedZone.short_name} *
                </label>
                <select
                  {...register('sector')}
                  className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                >
                  {(zoneSectors.length > 0
                    ? zoneSectors.map((s) => ({ value: s.slug, label: s.name }))
                    : CATIA_SECTORS.filter((s) => s.value !== 'otro')
                  ).map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                  <option value="otro">Otro sector / especificar...</option>
                </select>
              </div>

              {selectedSector === 'otro' && (
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                    Indica tu sector *
                  </label>
                  <input
                    {...register('custom_sector')}
                    placeholder="Ej. Calle Real, Esquina El Cristo..."
                    className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                  {errors.custom_sector && (
                    <p className="mt-1 text-xs font-semibold text-accent-flash">
                      {errors.custom_sector.message}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                ¿Qué hacen? (Frase corta) *
              </label>
              <input
                {...register('tagline')}
                placeholder="Ej. Reparación de frenos, tren delantero y cambio de aceite"
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
              {errors.tagline && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {errors.tagline.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Punto de referencia exacto en {activeZone.short_name} *
              </label>
              <input
                {...register('landmark_reference')}
                placeholder="Ej. A 1 cuadra de la salida del Metro Pérez Bonalde, portón naranja"
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
              {errors.landmark_reference && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {errors.landmark_reference.message}
                </p>
              )}
            </div>

            {/* Selector de ubicación en Mapa Leaflet contraíble con referencias globales */}
            <ZoneMapPicker
              zone={activeZone}
              latitude={currentLat}
              longitude={currentLng}
              collapsible
              defaultExpanded={false}
              showGlobalAnchors
              onChange={({ latitude, longitude, mapsUrl }) => {
                setValue('latitude', latitude);
                setValue('longitude', longitude);
                setValue('maps_url', mapsUrl);
              }}
            />

            {/* Tags de tipo de negocio en Grid deslizable de 2 filas */}
            <div className="min-w-0 max-w-full space-y-2">
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-foreground">
                  <Tag className="h-3.5 w-3.5 text-primary" />
                  Etiquetas / Tags del negocio ({selectedTags.length}/10)
                </label>
                <span className="text-[11px] text-muted-foreground">
                  Desliza horizontalmente para ver más
                </span>
              </div>

              <div className="grid grid-rows-2 grid-flow-col auto-cols-max gap-2 overflow-x-auto rounded-xl border border-border-subtle bg-background-elevated p-2.5 no-scrollbar scroll-smooth">
                {allDisplayTags.map((tg) => {
                  const active = selectedTags.includes(tg);
                  return (
                    <button
                      key={tg}
                      type="button"
                      onClick={() => toggleTag(tg)}
                      className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-all ${
                        active
                          ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                          : 'border-border-subtle bg-card text-foreground hover:border-primary/50'
                      }`}
                    >
                      <span>#{tg}</span>
                      {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customTagInput}
                  onChange={(e) => setCustomTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (customTagInput.trim()) {
                        addGlobalTag(customTagInput.trim());
                        toggleTag(customTagInput);
                        setCustomTagInput('');
                      }
                    }
                  }}
                  placeholder="Agregar tag personalizado (se añade a globales)..."
                  className="h-9 flex-1 rounded-xl border-2 border-border-subtle bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (customTagInput.trim()) {
                      addGlobalTag(customTagInput.trim());
                      toggleTag(customTagInput);
                      setCustomTagInput('');
                    }
                  }}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Añadir
                </Button>
              </div>
            </div>

            <Controller
              control={control}
              name="cover_image_url"
              render={({ field }) => (
                <ImageUploadField
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  folder="portadas"
                  label="Foto de la fachada o negocio (opcional)"
                />
              )}
            />

            <div>
              <span className="mb-1.5 block text-xs font-bold uppercase text-foreground">
                Métodos de pago aceptados
              </span>
              <div className="flex flex-wrap gap-2">
                {PAYMENT_METHODS.map((pm) => {
                  const checked = selectedPayments.includes(pm.value);
                  return (
                    <button
                      key={pm.value}
                      type="button"
                      onClick={() => togglePayment(pm.value)}
                      className={`h-9 cursor-pointer rounded-xl border-2 px-3 text-xs font-bold transition-colors ${
                        checked
                          ? 'border-border bg-primary text-primary-foreground'
                          : 'border-border-subtle bg-muted text-foreground'
                      }`}
                    >
                      {pm.label}
                    </button>
                  );
                })}
              </div>
              {errors.payment_methods && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {errors.payment_methods.message}
                </p>
              )}
            </div>

            {/* Bloque unificado de Validación de Titular + CAPTCHA único de envío */}
            <div className="space-y-4 rounded-2xl border-2 border-primary/35 bg-background-elevated p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-primary" />
                  <h3 className="text-xs font-black uppercase text-foreground">
                    Validación de Persona de Contacto por Cédula {verifyingBusiness ? '*' : '(Recomendado)'}
                  </h3>
                </div>
                {verifiedIdentity ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-0.5 text-[11px] font-extrabold text-success">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Identidad verificada ({verifiedIdentity.rif})
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    Paso rápido sin CAPTCHA adicional
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="w-full sm:w-56">
                  <label className="mb-1 block text-[11px] font-bold uppercase text-foreground">
                    Número de Cédula (V- / solo dígitos)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    name="biz_contact_ci_digits"
                    autoComplete="new-password"
                    value={cedulaInput}
                    onChange={(e) => {
                      setCedulaInput(e.target.value);
                      setVerifiedIdentity(null);
                    }}
                    placeholder="Ej. 12764716"
                    className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-sm font-bold text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={ciLookupLoading || normalizeCedulaDigits(cedulaInput).length < 6}
                  onClick={() => void handleValidateCedula()}
                  className="shrink-0"
                >
                  {ciLookupLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Validando cédula...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      Validar Cédula
                    </>
                  )}
                </Button>

                {verifiedIdentity && (
                  <div className="flex-1 rounded-xl border border-success/40 bg-success/10 px-3 py-2 text-xs font-bold text-foreground">
                    {verifiedIdentity.nombres} {verifiedIdentity.apellidos} ·{' '}
                    <span className="font-mono text-success">{verifiedIdentity.rif}</span> ·{' '}
                    {verifiedIdentity.estado}
                  </div>
                )}
              </div>

              {ciLookupError && (
                <p className="text-xs font-bold text-accent-flash">{ciLookupError}</p>
              )}

              <div className="border-t border-border-subtle pt-3">
                <p className="mb-2 text-[11px] font-bold uppercase text-muted-foreground">
                  Verificación única de seguridad (para enviar el formulario)
                </p>
                <TurnstileWidget action="merchant_register" onVerify={setTurnstileToken} />
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-muted-foreground">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              <span>
                Acepto los{' '}
                <Link to="/terminos" className="font-bold text-primary underline">
                  Términos y Condiciones
                </Link>{' '}
                de {activeZone.name} Hub.
              </span>
            </label>

            {errors.root && (
              <p className="text-xs font-bold text-accent-flash">{errors.root.message}</p>
            )}

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" size="lg" disabled={isSubmitting || loadingVerifyTarget}>
                {isSubmitting
                  ? 'Activando cuenta...'
                  : verifyingBusiness
                    ? `Reclamar como dueño (${BUSINESS_PLANS[selectedPlan].label})`
                    : `Activar Plan ${BUSINESS_PLANS[selectedPlan].label} y publicar`}
              </Button>
            </div>
            </fieldset>
          </form>
        )}
      </section>
    </div>
  );
}
