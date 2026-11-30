import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Image as ImageIcon, Pencil, Plus, Save, Tag, Trash2, X } from 'lucide-react';
import { CATIA_SECTORS, DEFAULT_ZONES, PAYMENT_METHODS, SUGGESTED_BUSINESS_TAGS } from '@/domain/constants';
import {
  serviceItemSchema,
  showcaseBusinessSchema,
  type ShowcaseBusinessFormValues,
} from '@/domain/schemas';
import type { Business, BusinessServiceItem, PaymentMethod } from '@/domain/types';
import { useUpdateBusinessMutation, useZones } from '@/data/queries';
import { Button } from '@/components/ui/Button';
import { ImageUploadField } from '@/components/ui/ImageUploadField';
import { ZoneMapPicker } from '@/components/ui/ZoneMapPicker';

interface ShowcaseFormProps {
  business: Business;
}

export function ShowcaseForm({ business }: ShowcaseFormProps) {
  const updateBusiness = useUpdateBusinessMutation();
  const { data: zones = DEFAULT_ZONES } = useZones();
  const activeZone =
    zones.find((z) => z.id === (business.zone_id ?? 'zone-catia')) ?? zones[0] ?? DEFAULT_ZONES[0]!;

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
    },
  });

  const selectedPayments = watch('payment_methods');
  const selectedSector = watch('sector');
  const selectedTags = watch('tags') ?? [];
  const currentLat = watch('latitude');
  const currentLng = watch('longitude');

  const toggleTag = (tag: string) => {
    const clean = tag.trim();
    if (!clean) return;
    if (selectedTags.includes(clean)) {
      setValue('tags', selectedTags.filter((t) => t !== clean));
    } else if (selectedTags.length < 10) {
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
      await updateBusiness.mutateAsync({
        id: business.id,
        input: {
          ...values,
          services,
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

        {/* Mapa Leaflet restringido al cerco de la zona */}
        <ZoneMapPicker
          zone={activeZone}
          latitude={currentLat}
          longitude={currentLng}
          onChange={({ latitude, longitude, mapsUrl }) => {
            setValue('latitude', latitude);
            setValue('longitude', longitude);
            setValue('maps_url', mapsUrl);
          }}
        />

        {/* Tags de tipo de negocio */}
        <div className="space-y-2">
          <label className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-foreground">
            <Tag className="h-3.5 w-3.5 text-primary" />
            Etiquetas / Tags del negocio ({selectedTags.length}/10)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_BUSINESS_TAGS.map((tg) => {
              const active = selectedTags.includes(tg);
              return (
                <button
                  key={tg}
                  type="button"
                  onClick={() => toggleTag(tg)}
                  className={`h-7 cursor-pointer rounded-full border px-2.5 text-[11px] font-bold transition-colors ${
                    active
                      ? 'border-border bg-primary text-primary-foreground'
                      : 'border-border-subtle bg-muted text-foreground hover:border-border'
                  }`}
                >
                  #{tg}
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
                  toggleTag(customTagInput);
                  setCustomTagInput('');
                }
              }}
              placeholder="Agregar tag personalizado (ej. Frenos ABS)"
              className="h-9 flex-1 rounded-xl border-2 border-border-subtle bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                toggleTag(customTagInput);
                setCustomTagInput('');
              }}
            >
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
            <ImageUploadField value={field.value ?? ''} onChange={field.onChange} />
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
                  className={`h-9 cursor-pointer rounded-xl border-2 px-3 text-xs font-bold ${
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

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
          <input
            type="checkbox"
            {...register('has_delivery')}
            className="h-4 w-4 accent-primary"
          />
          Ofrecemos servicio Delivery o atención a domicilio en Catia
        </label>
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
                          className="h-11 w-11 shrink-0 rounded-lg border border-border object-cover"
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
