import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, CheckCircle2, Receipt, Store } from 'lucide-react';
import {
  BUSINESS_CATEGORIES,
  BUSINESS_PLANS,
  CATIA_SECTORS,
  ENCATIA_SALES_WHATSAPP,
  PAYMENT_METHODS,
} from '@/domain/constants';
import { buildWhatsAppUrl } from '@/domain/offer-ranking';
import {
  quickFieldBusinessSchema,
  type QuickFieldBusinessFormValues,
} from '@/domain/schemas';
import type { PaymentMethod } from '@/domain/types';
import { useCreateBusinessMutation } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ImageUploadField } from '@/components/ui/ImageUploadField';

export function PublishBusinessPage() {
  const createBusiness = useCreateBusinessMutation();
  const openAiposModal = useAppStore((s) => s.openAiposModal);
  const [createdName, setCreatedName] = useState<string | null>(null);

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
      landmark_reference: '',
      maps_url: '',
      whatsapp_phone: '',
      cover_image_url: '',
      payment_methods: ['pago-movil', 'efectivo-usd'],
      has_delivery: false,
      plan: 'free',
      is_verified: false,
      has_aipos_express: false,
      welcome_message: '¡Hola! Escríbenos por aquí y te atendemos enseguida.',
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
      await createBusiness.mutateAsync({
        ...values,
        // Postulaciones públicas entran pendientes hasta verificación/aprobación en /admin
        status: 'pending',
        is_verified: false,
        plan: 'free',
      });
      setCreatedName(values.name);
    } catch (err) {
      setError('root', {
        message: err instanceof Error ? err.message : 'No se pudo enviar tu registro.',
      });
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-8">
      <div className="urban-card rounded-2xl bg-asphalt p-6 text-asphalt-foreground sm:p-8">
        <Badge variant="primary" className="mb-3">
          Cero inventario obligatorio · Solo tu vitrina y tu chat
        </Badge>
        <h1 className="font-display text-4xl font-black uppercase sm:text-5xl">
          Pon tu negocio o taller <span className="text-primary">enCatia</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-asphalt-foreground/85">
          Miles de vecinos pasan a cuadras de tu local sin saber lo que haces. Regístrate en 2 minutos, recibe nuestro sticker QR verificado y conecta tu negocio con <strong>AIPOS Express</strong>.
        </p>
      </div>

      {/* Comparativa de Planes */}
      <section className="grid gap-4 md:grid-cols-3">
        {(['free', 'comercio', 'vip'] as const).map((planKey) => {
          const plan = BUSINESS_PLANS[planKey];
          const isVip = planKey === 'vip';
          return (
            <div
              key={planKey}
              className={`urban-card flex flex-col rounded-2xl p-5 ${
                isVip ? 'ring-2 ring-primary' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-black uppercase text-foreground">
                  Plan {plan.label}
                </h2>
                {isVip && <Badge variant="flash">Más vendido</Badge>}
              </div>
              <p className="mt-1 font-display text-3xl font-black text-primary">
                {plan.priceLabel}
              </p>
              <ul className="mt-4 flex-1 space-y-2 text-xs text-muted-foreground">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2 text-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <a
                href={buildWhatsAppUrl(
                  ENCATIA_SALES_WHATSAPP,
                  `Hola enCatia, me interesa activar el Plan ${plan.label} para mi negocio en Catia.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="urban-btn mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-muted px-3 text-xs font-extrabold text-foreground hover:bg-primary hover:text-primary-foreground"
              >
                Consultar Plan {plan.label} por WhatsApp
              </a>
            </div>
          );
        })}
      </section>

      {/* Formulario de Postulación */}
      <section className="urban-card rounded-2xl p-5 sm:p-6">
        {createdName ? (
          <div className="space-y-4 py-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-border bg-success/15 text-success">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="font-display text-3xl font-black uppercase text-foreground">
              ¡Recibimos a {createdName}!
            </h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Tu ficha quedó en cola de verificación presencial en <strong>/admin</strong>. Apenas nuestro equipo la apruebe, recibirás tu <strong>PIN rápido de acceso</strong> y tu sticker QR.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <a
                href={buildWhatsAppUrl(
                  ENCATIA_SALES_WHATSAPP,
                  `Hola enCatia, acabo de registrar "${createdName}" en la web y quiero coordinar verificación presencial.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="urban-btn inline-flex h-11 items-center justify-center rounded-xl bg-success px-4 text-sm font-bold text-success-foreground"
              >
                Acelerar verificación por WhatsApp
              </a>
              <Button variant="outline" onClick={() => openAiposModal(null)}>
                <Receipt className="h-4 w-4 text-primary" />
                También quiero AIPOS Express
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
              <Store className="h-5 w-5 text-primary" />
              <div>
                <h2 className="font-display text-2xl font-black uppercase text-foreground">
                  Postula tu local gratis ahora
                </h2>
                <p className="text-xs text-muted-foreground">
                  Sin cargar inventarios. Te visitamos para darte el sello Verificado en persona.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                  Nombre del local o taller
                </label>
                <input
                  {...register('name')}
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
                  WhatsApp del negocio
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
                  Categoría / Rubro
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
                  Sub-sector de Catia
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
                ¿Qué hacen? (Frase corta)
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
                Punto de referencia exacto en Catia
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

            <Controller
              control={control}
              name="cover_image_url"
              render={({ field }) => (
                <ImageUploadField
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  label="Foto de la fachada o trabajo (opcional, se optimiza a WebP)"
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

            {errors.root && (
              <p className="text-xs font-bold text-accent-flash">{errors.root.message}</p>
            )}

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>
                {isSubmitting ? 'Enviando solicitud...' : 'Enviar solicitud gratuita'}
              </Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
