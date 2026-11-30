import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Plus, Save, Trash2 } from 'lucide-react';
import { CATIA_SECTORS, PAYMENT_METHODS } from '@/domain/constants';
import {
  serviceItemSchema,
  showcaseBusinessSchema,
  type ShowcaseBusinessFormValues,
} from '@/domain/schemas';
import type { Business, BusinessServiceItem, PaymentMethod } from '@/domain/types';
import { useUpdateBusinessMutation } from '@/data/queries';
import { Button } from '@/components/ui/Button';
import { ImageUploadField } from '@/components/ui/ImageUploadField';

interface ShowcaseFormProps {
  business: Business;
}

export function ShowcaseForm({ business }: ShowcaseFormProps) {
  const updateBusiness = useUpdateBusinessMutation();
  const [services, setServices] = useState<Array<Omit<BusinessServiceItem, 'id' | 'business_id'>>>(
    business.services.map((s) => ({
      title: s.title,
      description: s.description,
      price_label: s.price_label,
      sort_order: s.sort_order,
    })),
  );
  const [newTitle, setNewTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newDesc, setNewDesc] = useState('');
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
      landmark_reference: business.landmark_reference,
      maps_url: business.maps_url ?? '',
      whatsapp_phone: business.whatsapp_phone,
      cover_image_url: business.cover_image_url,
      payment_methods: business.payment_methods,
      has_delivery: business.has_delivery,
      welcome_message: business.welcome_message,
    },
  });

  const selectedPayments = watch('payment_methods');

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
    });
    if (!parsed.success) {
      setServiceErr(parsed.error.issues[0]?.message ?? 'Verifica el servicio.');
      return;
    }
    setServiceErr(null);
    setServices((prev) => [
      ...prev,
      {
        title: parsed.data.title,
        price_label: parsed.data.price_label || undefined,
        description: parsed.data.description || undefined,
        sort_order: prev.length + 1,
      },
    ]);
    setNewTitle('');
    setNewPrice('');
    setNewDesc('');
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

        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            Referencia criolla exacta en Catia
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

      {/* Lista de Servicios / Precios opcionales */}
      <div className="urban-card space-y-4 rounded-2xl p-5">
        <div>
          <h3 className="font-display text-2xl font-black uppercase text-foreground">
            Lista de servicios y precios referenciales (Opcional)
          </h3>
          <p className="text-xs text-muted-foreground">
            No necesitas llevar stock ni cantidades. Muestra tus servicios estrella para atraer consultas.
          </p>
        </div>

        {services.length > 0 && (
          <div className="divide-y divide-border-subtle overflow-hidden rounded-xl border-2 border-border bg-background-elevated">
            {services.map((srv, idx) => (
              <div
                key={`${srv.title}-${idx}`}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <div>
                  <p className="text-sm font-bold text-foreground">{srv.title}</p>
                  {srv.description && (
                    <p className="text-xs text-muted-foreground">{srv.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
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
            ))}
          </div>
        )}

        <div className="grid gap-2 sm:grid-cols-12">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Servicio (ej. Cambio de aceite)"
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
            className="h-10 rounded-xl border-2 border-border-subtle bg-card px-3 text-xs text-foreground sm:col-span-3"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddService}
            className="h-10 sm:col-span-1"
            aria-label="Agregar servicio"
          >
            <Plus className="h-4 w-4" />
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
