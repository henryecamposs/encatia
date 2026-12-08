import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckCircle2,
  KeyRound,
  Phone,
  QrCode,
  Smartphone,
  Zap,
} from 'lucide-react';
import {
  CATIA_SECTORS,
  PAYMENT_METHODS,
  getMergedBusinessCategories,
  getSectorLabel,
} from '@/domain/constants';
import {
  quickFieldBusinessSchema,
  type QuickFieldBusinessFormValues,
} from '@/domain/schemas';
import { buildMerchantLinks } from '@/domain/message-templates';
import type { Business, PaymentMethod } from '@/domain/types';
import { useBusinessCategories, useCreateBusinessMutation, useZones } from '@/data/queries';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { Button } from '@/components/ui/Button';
import { ImageUploadField } from '@/components/ui/ImageUploadField';

interface QuickFieldRegisterFormProps {
  onOpenQr: (businessId: string) => void;
}

export function QuickFieldRegisterForm({ onOpenQr }: QuickFieldRegisterFormProps) {
  const createBusiness = useCreateBusinessMutation();
  const { data: zones = [] } = useZones();
  const { data: dynamicCategories } = useBusinessCategories();
  const categories = getMergedBusinessCategories(dynamicCategories);
  const { dispatchMessage, enqueueMessage } = useProgrammedMessenger();
  const [createdBiz, setCreatedBiz] = useState<Business | null>(null);
  const [queuedFeedback, setQueuedFeedback] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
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
      landmark_reference: '',
      maps_url: '',
      whatsapp_phone: '',
      cover_image_url: '',
      payment_methods: ['pago-movil', 'efectivo-usd'],
      has_delivery: false,
      plan: 'free',
      is_verified: true,
      has_aipos_express: false,
      welcome_message: '¡Hola pana! Escríbenos por aquí y te atendemos directo.',
    },
  });

  const selectedPayments = watch('payment_methods');

  const togglePayment = (pm: PaymentMethod) => {
    const next = selectedPayments.includes(pm)
      ? selectedPayments.filter((item) => item !== pm)
      : [...selectedPayments, pm];
    setValue('payment_methods', next, { shouldValidate: true });
  };

  const onSubmit = async (values: QuickFieldBusinessFormValues) => {
    try {
      const created = await createBusiness.mutateAsync({
        ...values,
        status: 'active',
      });

      const hubHost =
        typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
      const bizZone = zones.find((z) => z.id === created.zone_id) ?? zones[0];
      const merchantLinks = buildMerchantLinks({
        slug: created.slug,
        zone: bizZone,
        includeAcceptTerms: true,
      });
      const sectorLabel = getSectorLabel(created.sector, created.custom_sector);

      try {
        await enqueueMessage({
          templateKey: 'field_quick_register_welcome',
          recipientPhone: created.whatsapp_phone,
          recipientName: created.name,
          sectorLabel,
          businessId: created.id,
          sourceContext: 'admin_quick_field_register_auto_queue',
          variables: {
            nombre_comercio: created.name,
            nombre_zona: bizZone?.name ?? 'enCatia',
            dominio_zona: merchantLinks.dominio_zona,
            dominio_hub: hubHost,
            nombre_sector: sectorLabel,
            url_vitrina: merchantLinks.url_vitrina,
            url_mi_negocio: merchantLinks.url_mi_negocio,
            telefono_comercio: created.whatsapp_phone,
            pin_acceso: created.merchant_pin ?? '1234',
          },
        });
        setQueuedFeedback(
          'Comercio registrado y mensaje de bienvenida + PIN encolado automáticamente en Cola de Envíos Móvil.',
        );
      } catch {
        setQueuedFeedback(null);
      }

      setCreatedBiz(created);
      reset();
    } catch (err) {
      setError('root', {
        message: err instanceof Error ? err.message : 'Error al registrar el local.',
      });
    }
  };

  if (createdBiz) {
    const hubHost =
      typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
    const bizZone = zones.find((z) => z.id === createdBiz.zone_id) ?? zones[0];
    const merchantLinks = buildMerchantLinks({
      slug: createdBiz.slug,
      zone: bizZone,
      includeAcceptTerms: true,
    });
    const profileUrl = merchantLinks.url_vitrina;
    const merchantUrl = merchantLinks.url_mi_negocio;
    const sectorLabel = getSectorLabel(createdBiz.sector, createdBiz.custom_sector);
    const welcomeVars = {
      nombre_comercio: createdBiz.name,
      nombre_zona: bizZone?.name ?? 'enCatia',
      dominio_zona: merchantLinks.dominio_zona,
      dominio_hub: hubHost,
      nombre_sector: sectorLabel,
      url_vitrina: profileUrl,
      url_mi_negocio: merchantUrl,
      telefono_comercio: createdBiz.whatsapp_phone,
      pin_acceso: createdBiz.merchant_pin ?? '1234',
    };

    return (
      <div className="urban-card space-y-5 rounded-2xl p-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-border bg-success/15 text-success">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div>
          <h2 className="font-display text-3xl font-black uppercase text-foreground">
            ¡{createdBiz.name} ya está en vivo enCatia!
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Enlace público: <span className="font-mono font-bold text-primary">{profileUrl}</span>
          </p>
        </div>

        <div className="mx-auto max-w-sm rounded-2xl border-2 border-border bg-asphalt p-4 text-asphalt-foreground">
          <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-primary uppercase">
            <KeyRound className="h-4 w-4" />
            Acceso rápido generado para el dueño
          </p>
          <p className="mt-1 font-mono text-2xl font-black tracking-widest text-warning">
            PIN: {createdBiz.merchant_pin}
          </p>
          <p className="mt-1 text-[11px] text-asphalt-foreground/75">
            Teléfono registrado: +{createdBiz.whatsapp_phone}
          </p>
        </div>

        {queuedFeedback && (
          <p className="text-xs font-bold text-success">{queuedFeedback}</p>
        )}

        <div className="flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            variant="success"
            onClick={() => {
              void dispatchMessage({
                templateKey: 'field_quick_register_welcome',
                recipientOverride: createdBiz.whatsapp_phone,
                recipientLabel: createdBiz.name,
                businessId: createdBiz.id,
                sourceContext: 'admin_quick_field_register_direct',
                variables: welcomeVars,
              });
            }}
          >
            <Phone className="h-4 w-4" />
            Enviar acceso + PIN por WhatsApp
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void enqueueMessage({
                templateKey: 'field_quick_register_welcome',
                recipientPhone: createdBiz.whatsapp_phone,
                recipientName: createdBiz.name,
                sectorLabel,
                businessId: createdBiz.id,
                sourceContext: 'admin_quick_field_register_queue',
                variables: welcomeVars,
              }).then(() => {
                setQueuedFeedback('Mensaje puesto en Cola de Envíos Móvil.');
              });
            }}
          >
            <Smartphone className="h-4 w-4 text-warning" />
            Poner en cola (Móvil)
          </Button>

          <Button variant="primary" onClick={() => onOpenQr(createdBiz.id)}>
            <QrCode className="h-4 w-4" />
            Abrir Sticker QR
          </Button>

          <Button
            variant="outline"
            onClick={() => {
              setQueuedFeedback(null);
              setCreatedBiz(null);
            }}
          >
            Registrar otro local
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="urban-card space-y-4 rounded-2xl p-5" noValidate>
      <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
        <Zap className="h-5 w-5 text-primary" />
        <div>
          <h2 className="font-display text-2xl font-black uppercase text-foreground">
            Alta Rápida en Calle (&lt; 2 min)
          </h2>
          <p className="text-xs text-muted-foreground">
            Pensado para registrar talleres y comercios desde el celular mientras recorres Catia. Genera slug único y PIN automáticamente.
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            Nombre del local / taller *
          </label>
          <input
            {...register('name')}
            placeholder="Ej. Latonería El Chamo"
            className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          {errors.name && (
            <p className="mt-1 text-xs font-semibold text-accent-flash">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            WhatsApp del dueño *
          </label>
          <input
            {...register('whatsapp_phone')}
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
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            Rubro / Categoría *
          </label>
          <select
            {...register('category')}
            className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            Sub-sector de Catia *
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
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold uppercase text-foreground">
          ¿Qué hacen? (Frase corta) *
        </label>
        <input
          {...register('tagline')}
          placeholder="Ej. Pulitura, latonería y pintura automotriz express"
          className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
        />
        {errors.tagline && (
          <p className="mt-1 text-xs font-semibold text-accent-flash">{errors.tagline.message}</p>
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold uppercase text-foreground">
          Referencia criolla exacta *
        </label>
        <input
          {...register('landmark_reference')}
          placeholder="Ej. Bajando por la esquina de la farmacia, 2da reja azul"
          className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
        />
        {errors.landmark_reference && (
          <p className="mt-1 text-xs font-semibold text-accent-flash">
            {errors.landmark_reference.message}
          </p>
        )}
      </div>

      <Controller
        control={control}
        name="cover_image_url"
        render={({ field }) => (
          <ImageUploadField value={field.value ?? ''} onChange={field.onChange} folder="portadas" />
        )}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            Plan asignado
          </label>
          <select
            {...register('plan')}
            className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          >
            <option value="free">Gratis ($0)</option>
            <option value="comercio">Comercio ($8/mes)</option>
            <option value="vip">VIP ($18/mes)</option>
          </select>
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border-subtle bg-muted/50 px-3 py-2 text-xs font-bold text-foreground sm:mt-5">
          <input type="checkbox" {...register('is_verified')} className="h-4 w-4 accent-success" />
          Verificado en persona
        </label>

        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border-subtle bg-muted/50 px-3 py-2 text-xs font-bold text-foreground sm:mt-5">
          <input
            type="checkbox"
            {...register('has_aipos_express')}
            className="h-4 w-4 accent-primary"
          />
          Usa AIPOS Express
        </label>
      </div>

      <div>
        <span className="mb-1.5 block text-xs font-bold uppercase text-foreground">
          Métodos de pago
        </span>
        <div className="flex flex-wrap gap-2">
          {PAYMENT_METHODS.map((pm) => {
            const checked = selectedPayments.includes(pm.value);
            return (
              <button
                key={pm.value}
                type="button"
                onClick={() => togglePayment(pm.value)}
                className={`h-8 cursor-pointer rounded-lg border px-2.5 text-xs font-bold ${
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

      {errors.root && (
        <p className="text-xs font-bold text-accent-flash">{errors.root.message}</p>
      )}

      <div className="flex justify-end pt-2">
        <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>
          <Zap className="h-4 w-4" />
          {isSubmitting ? 'Publicando local...' : 'Publicar local y generar PIN'}
        </Button>
      </div>
    </form>
  );
}
