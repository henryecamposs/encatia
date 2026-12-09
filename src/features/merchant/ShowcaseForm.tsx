import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckCircle2,
  Clock,
  Eye,
  Image as ImageIcon,
  Pencil,
  Plus,
  Save,
  Share2,
  Tag,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CATIA_SECTORS,
  DAY_LABELS,
  DAY_ORDER,
  DEFAULT_WEEKLY_SCHEDULE,
  EMPTY_ZONE_PLACEHOLDER,
  PAYMENT_METHODS,
} from '@/domain/constants';
import { DEFAULT_PUBLIC_VISIBILITY, formatFollowersWithPlus } from '@/domain/reputation';
import {
  serviceItemSchema,
  showcaseBusinessSchema,
  type ShowcaseBusinessFormValues,
} from '@/domain/schemas';
import type { Business, BusinessServiceItem, DayKey, PaymentMethod, WeeklySchedule } from '@/domain/types';
import { useUpdateBusinessMutation, useZones } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { ImageUploadField } from '@/components/ui/ImageUploadField';
import { ZoneMapPicker } from '@/components/ui/ZoneMapPicker';

interface ShowcaseFormProps {
  business: Business;
}

export function ShowcaseForm({ business }: ShowcaseFormProps) {
  const updateBusiness = useUpdateBusinessMutation();
  const openImageViewer = useAppStore((s) => s.openImageViewer);
  const globalTags = useAppStore((s) => s.globalTags);
  const addGlobalTag = useAppStore((s) => s.addGlobalTag);
  const { data: zones = [] } = useZones();
  const activeZone =
    zones.find((z) => z.id === (business.zone_id ?? 'zone-catia')) ?? zones[0] ?? EMPTY_ZONE_PLACEHOLDER;

  const [services, setServices] = useState<Array<Omit<BusinessServiceItem, 'id' | 'business_id'>>>(
    business.services.map((s) => ({
      title: s.title,
      description: s.description,
      price_label: s.price_label,
      image_url: s.image_url,
      sort_order: s.sort_order,
    })),
  );
  const [newTitle, setNewTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [customTagInput, setCustomTagInput] = useState('');
  const [serviceErr, setServiceErr] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const [schedule, setSchedule] = useState<WeeklySchedule>(() => ({
    ...DEFAULT_WEEKLY_SCHEDULE,
    ...(business.schedule && typeof business.schedule === 'object' ? business.schedule : {}),
  }));

  const updateDaySchedule = (day: DayKey, patch: Partial<WeeklySchedule[DayKey]>) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: {
        ...(prev[day] ?? DEFAULT_WEEKLY_SCHEDULE[day]),
        ...patch,
      },
    }));
  };

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ShowcaseBusinessFormValues>({
    resolver: zodResolver(showcaseBusinessSchema),
    defaultValues: {
      name: business.name,
      tagline: business.tagline,
      description: business.description,
      sector: business.sector,
      custom_sector: business.custom_sector ?? '',
      tags: business.tags ?? [],
      landmark_reference: business.landmark_reference,
      maps_url: business.maps_url ?? '',
      latitude: business.latitude,
      longitude: business.longitude,
      whatsapp_phone: business.whatsapp_phone,
      cover_image_url: business.cover_image_url,
      payment_methods: business.payment_methods,
      has_delivery: business.has_delivery,
      welcome_message: business.welcome_message,
      owner_full_name: business.owner_info?.full_name ?? '',
      owner_document_id: business.owner_info?.document_id ?? '',
      owner_phone: business.owner_info?.owner_phone ?? business.whatsapp_phone,
      owner_email: business.owner_info?.owner_email ?? '',
      owner_role_title: business.owner_info?.role_title ?? 'Propietario',
      instagram_handle: business.social_profiles?.instagram_handle ?? '',
      instagram_followers: business.social_profiles?.instagram_followers ?? 0,
      tiktok_handle: business.social_profiles?.tiktok_handle ?? '',
      tiktok_followers: business.social_profiles?.tiktok_followers ?? 0,
      facebook_url: business.social_profiles?.facebook_url ?? '',
      facebook_followers: business.social_profiles?.facebook_followers ?? 0,
      website_url: business.social_profiles?.website_url ?? '',
      show_likes:
        business.public_visibility?.show_likes ?? DEFAULT_PUBLIC_VISIBILITY.show_likes,
      show_reviews:
        business.public_visibility?.show_reviews ?? DEFAULT_PUBLIC_VISIBILITY.show_reviews,
      show_socials:
        business.public_visibility?.show_socials ?? DEFAULT_PUBLIC_VISIBILITY.show_socials,
      show_registration_date:
        business.public_visibility?.show_registration_date ??
        DEFAULT_PUBLIC_VISIBILITY.show_registration_date,
    },
  });

  const selectedPayments = watch('payment_methods');
  const selectedSector = watch('sector');
  const selectedTags = watch('tags') ?? [];
  const currentLat = watch('latitude');
  const currentLng = watch('longitude');

  const allDisplayTags = Array.from(new Set([...globalTags, ...selectedTags]));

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

  const togglePayment = (pm: PaymentMethod) => {
    const next = selectedPayments.includes(pm)
      ? selectedPayments.filter((item) => item !== pm)
      : [...selectedPayments, pm];
    setValue('payment_methods', next, { shouldValidate: true });
  };

  const handleAddService = () => {
    const parsed = serviceItemSchema.safeParse({
      title: newTitle,
      price_label: newPrice,
      description: newDesc,
      image_url: newImageUrl,
    });
    if (!parsed.success) {
      setServiceErr(parsed.error.issues[0]?.message ?? 'Verifica el producto o servicio.');
      return;
    }
    setServiceErr(null);
    setServices((prev) => [
      ...prev,
      {
        title: parsed.data.title,
        price_label: parsed.data.price_label || undefined,
        description: parsed.data.description || undefined,
        image_url: parsed.data.image_url || undefined,
        sort_order: prev.length + 1,
      },
    ]);
    setNewTitle('');
    setNewPrice('');
    setNewDesc('');
    setNewImageUrl('');
  };

  const startEditService = (idx: number) => {
    const srv = services[idx];
    if (!srv) return;
    setEditingIdx(idx);
    setEditTitle(srv.title);
    setEditPrice(srv.price_label ?? '');
    setEditDesc(srv.description ?? '');
    setEditImageUrl(srv.image_url ?? '');
    setServiceErr(null);
  };

  const saveEditService = (idx: number) => {
    const parsed = serviceItemSchema.safeParse({
      title: editTitle,
      price_label: editPrice,
      description: editDesc,
      image_url: editImageUrl,
    });
    if (!parsed.success) {
      setServiceErr(parsed.error.issues[0]?.message ?? 'Verifica los datos del producto.');
      return;
    }
    setServiceErr(null);
    setServices((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
            ...item,
            title: parsed.data.title,
            price_label: parsed.data.price_label || undefined,
            description: parsed.data.description || undefined,
            image_url: parsed.data.image_url || undefined,
          }
          : item,
      ),
    );
    setEditingIdx(null);
  };

  const onSubmit = async (values: ShowcaseBusinessFormValues) => {
    setSavedBanner(false);
    try {
      const {
        owner_full_name,
        owner_document_id,
        owner_phone,
        owner_email,
        owner_role_title,
        instagram_handle,
        instagram_followers,
        tiktok_handle,
        tiktok_followers,
        facebook_url,
        facebook_followers,
        website_url,
        show_likes,
        show_reviews,
        show_socials,
        show_registration_date,
        ...coreValues
      } = values;

      await updateBusiness.mutateAsync({
        id: business.id,
        input: {
          ...coreValues,
          schedule,
          services,
          owner_info:
            owner_full_name || owner_phone || owner_document_id || owner_email
              ? {
                full_name: owner_full_name?.trim() || '',
                document_id: owner_document_id?.trim() || undefined,
                owner_phone: owner_phone?.trim() || coreValues.whatsapp_phone,
                owner_email: owner_email?.trim() || undefined,
                role_title: owner_role_title?.trim() || 'Propietario',
              }
              : undefined,
          social_profiles: {
            instagram_handle: instagram_handle?.trim().replace(/^@/, '') || undefined,
            instagram_followers:
              instagram_followers && instagram_followers > 0 ? instagram_followers : undefined,
            tiktok_handle: tiktok_handle?.trim().replace(/^@/, '') || undefined,
            tiktok_followers:
              tiktok_followers && tiktok_followers > 0 ? tiktok_followers : undefined,
            facebook_url: facebook_url?.trim() || undefined,
            facebook_followers:
              facebook_followers && facebook_followers > 0 ? facebook_followers : undefined,
            website_url: website_url?.trim() || undefined,
          },
          public_visibility: {
            show_likes: Boolean(show_likes),
            show_reviews: Boolean(show_reviews),
            show_socials: Boolean(show_socials),
            show_registration_date: Boolean(show_registration_date),
          },
        },
      });
      setSavedBanner(true);
      window.setTimeout(() => setSavedBanner(false), 3000);
    } catch (err) {
      setError('root', {
        message: err instanceof Error ? err.message : 'Error al guardar tu vitrina.',
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="urban-card space-y-4 rounded-2xl p-5">
        <h2 className="font-display text-2xl font-black uppercase text-foreground">
          Datos de tu vitrina (sin inventario)
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Nombre del local
            </label>
            <input
              {...register('name')}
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
              WhatsApp de atención
            </label>
            <input
              {...register('whatsapp_phone')}
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.whatsapp_phone && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.whatsapp_phone.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Sector de Catia
            </label>
            <select
              {...register('sector')}
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            >
              {CATIA_SECTORS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Enlace Google Maps (opcional)
            </label>
            <input
              {...register('maps_url')}
              placeholder="https://maps.google.com/..."
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.maps_url && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.maps_url.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            Frase corta / Especialidad
          </label>
          <input
            {...register('tagline')}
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
            Descripción completa
          </label>
          <textarea
            {...register('description')}
            rows={3}
            className="w-full rounded-xl border-2 border-border bg-card p-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          {errors.description && (
            <p className="mt-1 text-xs font-semibold text-accent-flash">
              {errors.description.message}
            </p>
          )}
        </div>

        {selectedSector === 'otro' && (
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Especifica tu sector *
            </label>
            <input
              {...register('custom_sector')}
              placeholder="Ej. Calle Colombia, Esquina El Cristo..."
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            Referencia criolla exacta en {activeZone.short_name}
          </label>
          <input
            {...register('landmark_reference')}
            className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          {errors.landmark_reference && (
            <p className="mt-1 text-xs font-semibold text-accent-flash">
              {errors.landmark_reference.message}
            </p>
          )}
        </div>

        {/* Mapa Leaflet contraíble con puntos de referencia globales */}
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
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-foreground">
              <Tag className="h-3.5 w-3.5 text-primary" />
              Etiquetas / Tags del negocio ({selectedTags.length}/10)
            </label>
            <span className="text-[11px] text-muted-foreground">
              Desliza horizontalmente para explorar más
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
                  className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-all ${active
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

        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            Mensaje automático de bienvenida en el Chat Directo
          </label>
          <input
            {...register('welcome_message')}
            className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          {errors.welcome_message && (
            <p className="mt-1 text-xs font-semibold text-accent-flash">
              {errors.welcome_message.message}
            </p>
          )}
        </div>

        <Controller
          control={control}
          name="cover_image_url"
          render={({ field }) => (
            <ImageUploadField
              value={field.value ?? ''}
              onChange={field.onChange}
              folder="portadas"
              entityId={business.slug}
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
                  className={`h-9 cursor-pointer rounded-xl border-2 px-3 text-xs font-bold ${checked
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

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
          <input
            type="checkbox"
            {...register('has_delivery')}
            className="h-4 w-4 accent-primary"
          />
          Ofrecemos servicio Delivery o atención a domicilio en Catia
        </label>
      </div>

      {/* Horario de Atención Semanal */}
      <div className="urban-card space-y-4 rounded-2xl p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="inline-flex items-center gap-2 font-display text-2xl font-black uppercase text-foreground">
              <Clock className="h-5 w-5 text-primary" />
              Horario de Atención Semanal
            </h3>
            <p className="text-xs text-muted-foreground">
              Configura los días y horas en que tu local atiende para indicar automáticamente si estás "Abierto ahora" o "Cerrado" a los clientes en Caracas.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const mon = schedule.mon;
                setSchedule((prev) => ({
                  ...prev,
                  tue: { ...mon },
                  wed: { ...mon },
                  thu: { ...mon },
                  fri: { ...mon },
                }));
              }}
              className="inline-flex cursor-pointer items-center rounded-lg border border-border-subtle bg-muted px-2.5 py-1 text-[11px] font-bold text-foreground hover:bg-card"
            >
              Copiar Lunes a Lun-Vie
            </button>
            <button
              type="button"
              onClick={() => {
                setSchedule((prev) => {
                  const sunSched = prev.sun ?? DEFAULT_WEEKLY_SCHEDULE.sun;
                  return {
                    ...prev,
                    sun: { ...sunSched, closed: !sunSched.closed },
                  };
                });
              }}
              className="inline-flex cursor-pointer items-center rounded-lg border border-border-subtle bg-muted px-2.5 py-1 text-[11px] font-bold text-foreground hover:bg-card"
            >
              {(schedule.sun ?? DEFAULT_WEEKLY_SCHEDULE.sun).closed
                ? 'Abrir Domingos'
                : 'Cerrar Domingos'}
            </button>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {DAY_ORDER.map((day) => {
            const daySched = schedule[day] ?? { open: '08:00', close: '18:00', closed: false };
            const isClosed = Boolean(daySched.closed);

            return (
              <div
                key={day}
                className={`rounded-xl border p-3 transition-colors ${isClosed
                  ? 'border-border-subtle bg-muted/60 opacity-80'
                  : 'border-border bg-card shadow-sm'
                  }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-foreground">
                    {DAY_LABELS[day]}
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={isClosed}
                      onChange={(e) => updateDaySchedule(day, { closed: e.target.checked })}
                      className="h-3.5 w-3.5 accent-primary"
                    />
                    Cerrado
                  </label>
                </div>

                {!isClosed ? (
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                        Abre
                      </span>
                      <input
                        type="time"
                        value={daySched.open}
                        onChange={(e) => updateDaySchedule(day, { open: e.target.value })}
                        className="mt-0.5 h-8 w-full rounded-lg border border-border-subtle bg-background-elevated px-2 text-xs font-mono font-bold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                        Cierra
                      </span>
                      <input
                        type="time"
                        value={daySched.close}
                        onChange={(e) => updateDaySchedule(day, { close: e.target.value })}
                        className="mt-0.5 h-8 w-full rounded-lg border border-border-subtle bg-background-elevated px-2 text-xs font-mono font-bold text-foreground focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-2.5 flex h-11 items-center justify-center rounded-lg border border-dashed border-border-subtle bg-muted text-[11px] font-bold text-muted-foreground">
                    No abre este día
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Lista de Productos / Servicios con imágenes, miniatura y edición al dar clic en el nombre */}
      <div className="urban-card space-y-4 rounded-2xl p-5">
        <div>
          <h3 className="font-display text-2xl font-black uppercase text-foreground">
            Productos y servicios (con foto y precio)
          </h3>
          <p className="text-xs text-muted-foreground">
            Toca el <strong>nombre</strong> de cualquier producto o servicio para editarlo, cambiar su imagen o eliminarlo.
          </p>
        </div>

        {services.length > 0 && (
          <div className="divide-y divide-border-subtle overflow-hidden rounded-xl border-2 border-border bg-background-elevated">
            {services.map((srv, idx) => (
              <div key={`${srv.title}-${idx}`} className="p-3">
                {editingIdx === idx ? (
                  <div className="space-y-3 rounded-xl border border-primary/40 bg-card p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase text-primary">
                        Editando producto / servicio
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingIdx(null)}
                        className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
                        aria-label="Cancelar edición"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Nombre del producto o servicio"
                        className="h-9 rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                      />
                      <input
                        type="text"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        placeholder="Precio (ej. $10 o A consultar)"
                        className="h-9 rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                      />
                    </div>
                    <input
                      type="text"
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      placeholder="Descripción corta (opcional)"
                      className="h-9 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground"
                    />
                    <ImageUploadField
                      value={editImageUrl}
                      onChange={setEditImageUrl}
                      folder="productos"
                      entityId={business.slug}
                      label="Imagen del producto o servicio"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setServices((prev) => prev.filter((_, i) => i !== idx));
                          setEditingIdx(null);
                        }}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-accent-flash hover:bg-accent-flash/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar producto
                      </button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => saveEditService(idx)}
                      >
                        <Save className="h-3.5 w-3.5" />
                        Guardar producto
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {srv.image_url ? (
                        <img
                          src={srv.image_url}
                          alt={srv.title}
                          onClick={() => openImageViewer(srv.image_url!, srv.title)}
                          title="Clic para ver foto ampliada"
                          className="h-11 w-11 shrink-0 cursor-zoom-in rounded-lg border border-border object-cover transition-transform hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-muted text-muted-foreground">
                          <ImageIcon className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => startEditService(idx)}
                          className="inline-flex cursor-pointer items-center gap-1.5 text-left text-sm font-extrabold text-primary underline-offset-2 hover:underline"
                          title="Clic para editar, cambiar imagen o eliminar"
                        >
                          <span className="truncate">{srv.title}</span>
                          <Pencil className="h-3 w-3 shrink-0 opacity-70" />
                        </button>
                        {srv.description && (
                          <p className="truncate text-xs text-muted-foreground">{srv.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {srv.price_label && (
                        <span className="rounded-lg border border-border bg-card px-2 py-0.5 font-mono text-xs font-bold text-primary">
                          {srv.price_label}
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label={`Quitar ${srv.title}`}
                        onClick={() =>
                          setServices((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-accent-flash hover:bg-accent-flash/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="space-y-3 rounded-xl border border-border-subtle bg-muted/30 p-3">
          <div className="grid gap-2 sm:grid-cols-12">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Producto o servicio (ej. Cambio de aceite)"
              className="h-10 rounded-xl border-2 border-border-subtle bg-card px-3 text-xs text-foreground sm:col-span-5"
            />
            <input
              type="text"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="Precio (ej. $10 o A consultar)"
              className="h-10 rounded-xl border-2 border-border-subtle bg-card px-3 text-xs text-foreground sm:col-span-3"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Nota corta (opcional)"
              className="h-10 rounded-xl border-2 border-border-subtle bg-card px-3 text-xs text-foreground sm:col-span-4"
            />
          </div>
          <ImageUploadField
            value={newImageUrl}
            onChange={setNewImageUrl}
            folder="productos"
            entityId={business.slug}
            label="Imagen del producto o servicio (opcional)"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddService}
            className="w-full sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Agregar producto / servicio
          </Button>
        </div>
        {serviceErr && <p className="text-xs font-bold text-accent-flash">{serviceErr}</p>}
      </div>

      {/* Redes Sociales y Seguidores (mostrados con signo +) */}
      <div className="urban-card space-y-4 rounded-2xl p-5">
        <div className="flex items-center gap-2">
          <Share2 className="h-5 w-5 text-primary" />
          <div>
            <h2 className="font-display text-2xl font-black text-foreground uppercase">
              Redes Sociales y Comunidad (+)
            </h2>
            <p className="text-xs text-muted-foreground">
              Los seguidores se mostrarán con el signo + delante en tu ficha pública (ej.{' '}
              {formatFollowersWithPlus(watch('instagram_followers') || 12500)} seg.).
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Usuario de Instagram
            </label>
            <input
              {...register('instagram_handle')}
              placeholder="@mitaller.catia"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Seguidores en Instagram
            </label>
            <input
              type="number"
              min={0}
              {...register('instagram_followers', { valueAsNumber: true })}
              placeholder="Ej. 18400"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Usuario de TikTok
            </label>
            <input
              {...register('tiktok_handle')}
              placeholder="@mitallercatia"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Seguidores en TikTok
            </label>
            <input
              type="number"
              min={0}
              {...register('tiktok_followers', { valueAsNumber: true })}
              placeholder="Ej. 5200"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Página de Facebook (enlace)
            </label>
            <input
              {...register('facebook_url')}
              placeholder="https://facebook.com/..."
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Seguidores en Facebook
            </label>
            <input
              type="number"
              min={0}
              {...register('facebook_followers', { valueAsNumber: true })}
              placeholder="Ej. 3100"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Sitio Web Oficial (opcional)
            </label>
            <input
              {...register('website_url')}
              placeholder="https://..."
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
            {errors.website_url && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.website_url.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Configuración de Visibilidad en Ficha Pública */}
      <div className="urban-card space-y-3 rounded-2xl p-5">
        <div className="flex items-center gap-2">
          <Eye className="h-5 w-5 text-primary" />
          <div>
            <h2 className="font-display text-2xl font-black text-foreground uppercase">
              Qué Mostrar en tu Ficha Pública
            </h2>
            <p className="text-xs text-muted-foreground">
              Elige qué indicadores sociales y de confianza deseas mostrar a los clientes que visiten tu vitrina.
            </p>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border-subtle bg-background-elevated p-3 text-xs font-bold text-foreground">
            <input
              type="checkbox"
              {...register('show_reviews')}
              className="h-4 w-4 rounded accent-primary"
            />
            <span>Mostrar puntuación en estrellas (1 a 5 ★) y comentarios</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border-subtle bg-background-elevated p-3 text-xs font-bold text-foreground">
            <input
              type="checkbox"
              {...register('show_likes')}
              className="h-4 w-4 rounded accent-primary"
            />
            <span>Mostrar contador de Me gusta (👍)</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border-subtle bg-background-elevated p-3 text-xs font-bold text-foreground">
            <input
              type="checkbox"
              {...register('show_socials')}
              className="h-4 w-4 rounded accent-primary"
            />
            <span>Mostrar redes sociales y seguidores (+seguidores)</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border-subtle bg-background-elevated p-3 text-xs font-bold text-foreground">
            <input
              type="checkbox"
              {...register('show_registration_date')}
              className="h-4 w-4 rounded accent-primary"
            />
            <span>Mostrar fecha de inscripción en la plataforma</span>
          </label>
        </div>
      </div>

      {/* Datos del Propietario (Resguardo administrativo) */}
      <div className="urban-card space-y-4 rounded-2xl p-5">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-success" />
          <div>
            <h2 className="font-display text-2xl font-black text-foreground uppercase">
              Datos del Propietario / Titular
            </h2>
            <p className="text-xs text-muted-foreground">
              Información interna de titularidad del negocio (no se publica en la vitrina abierta).
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Nombre completo del titular
            </label>
            <input
              {...register('owner_full_name')}
              placeholder="Ej. José Gregorio Flores"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Cédula o RIF
            </label>
            <input
              {...register('owner_document_id')}
              placeholder="Ej. V-14555666 o J-40123456-7"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Cargo / Rol
            </label>
            <input
              {...register('owner_role_title')}
              placeholder="Propietario / Encargado"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Teléfono directo del titular
            </label>
            <input
              {...register('owner_phone')}
              placeholder="0414-0000000"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Correo electrónico del titular
            </label>
            <input
              type="email"
              {...register('owner_email')}
              placeholder="propietario@correo.com"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
            {errors.owner_email && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.owner_email.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {errors.root && (
        <p className="text-xs font-bold text-accent-flash">{errors.root.message}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {savedBanner ? (
          <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-success">
            <CheckCircle2 className="h-4 w-4" />
            ¡Vitrina actualizada en vivo!
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">
            Los cambios en tu vitrina se reflejan inmediatamente en tu enlace público.
          </span>
        )}
        <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>
          <Save className="h-4 w-4" />
          {isSubmitting ? 'Guardando...' : 'Guardar vitrina'}
        </Button>
      </div>
    </form>
  );
}
