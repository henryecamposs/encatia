import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckCircle2,
  KeyRound,
  Phone,
  QrCode,
  Zap,
} from 'lucide-react';
import {
  BUSINESS_CATEGORIES,
  CATIA_SECTORS,
  PAYMENT_METHODS,
} from '@/domain/constants';
import { buildWhatsAppUrl } from '@/domain/offer-ranking';
import {
  quickFieldBusinessSchema,
  type QuickFieldBusinessFormValues,
} from '@/domain/schemas';
import type { Business, PaymentMethod } from '@/domain/types';
import { useCreateBusinessMutation } from '@/data/queries';
import { Button } from '@/components/ui/Button';
import { ImageUploadField } from '@/components/ui/ImageUploadField';

interface QuickFieldRegisterFormProps {
  onOpenQr: (businessId: string) => void;
}

export function QuickFieldRegisterForm({ onOpenQr }: QuickFieldRegisterFormProps) {
  const createBusiness = useCreateBusinessMutation();
  const [createdBiz, setCreatedBiz] = useState<Business | null>(null);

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
      setCreatedBiz(created);
      reset();
    } catch (err) {
      setError('root', {
        message: err instanceof Error ? err.message : 'Error al registrar el local.',
      });
    }
  };

  if (createdBiz) {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://encatia.com';
    const profileUrl = `${origin}/comercio/${createdBiz.slug}`;
    const merchantUrl = `${origin}/mi-negocio`;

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

        <div className="flex flex-wrap justify-center gap-2">
          <a
            href={buildWhatsAppUrl(
              createdBiz.whatsapp_phone,
              `¡Hola! Tu negocio *${createdBiz.name}* ya está publicado en *enCatia*.\n\nTu vitrina pública: ${profileUrl}\n\nPara editar fotos, responder chats o subir ofertas entra en: ${merchantUrl}\nTeléfono: ${createdBiz.whatsapp_phone}\nPIN rápido: ${createdBiz.merchant_pin}`,
            )}
            target="_blank"
            rel="noreferrer"
            className="urban-btn inline-flex h-11 items-center gap-2 rounded-xl bg-success px-4 text-xs font-extrabold text-success-foreground"
          >
            <Phone className="h-4 w-4" />
            Enviar acceso + PIN por WhatsApp
          </a>

          <Button variant="primary" onClick={() => onOpenQr(createdBiz.id)}>
            <QrCode className="h-4 w-4" />
            Abrir Sticker QR
          </Button>

          <Button variant="outline" onClick={() => setCreatedBiz(null)}>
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
            {BUSINESS_CATEGORIES.map((c) => (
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
