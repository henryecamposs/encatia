import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Flame, Phone } from 'lucide-react';
import { ENCATIA_SALES_WHATSAPP } from '@/domain/constants';
import { offerFormSchema, type OfferFormValues } from '@/domain/schemas';
import type { Offer } from '@/domain/types';
import { useCreateOfferMutation } from '@/data/queries';
import { SocialShareBar } from '@/features/messaging/SocialShareBar';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { ImageUploadField } from '@/components/ui/ImageUploadField';

interface OfferFormModalProps {
  open: boolean;
  onClose: () => void;
  businessId: string;
  businessName: string;
  businessSlug?: string;
  sectorLabel?: string;
  zoneName?: string;
  autoApprove?: boolean;
  initialTitle?: string;
}

export function OfferFormModal({
  open,
  onClose,
  businessId,
  businessName,
  businessSlug,
  sectorLabel = 'Tu sector',
  zoneName = 'enCatia',
  autoApprove = false,
  initialTitle = '',
}: OfferFormModalProps) {
  const createOffer = useCreateOfferMutation();
  const { dispatchMessage } = useProgrammedMessenger();
  const [createdOffer, setCreatedOffer] = useState<Offer | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<OfferFormValues>({
    resolver: zodResolver(offerFormSchema),
    defaultValues: {
      title: '',
      description: '',
      badge_label: '2x1 HOY',
      price_label: '',
      image_url: '',
      duration_days: 7,
    },
  });

  const badgePreview = watch('badge_label') || 'OFERTA';

  useEffect(() => {
    if (open && initialTitle) {
      reset({
        title: initialTitle,
        description: '',
        badge_label: '2x1 HOY',
        price_label: '',
        image_url: '',
        duration_days: 7,
      });
    }
  }, [open, initialTitle, reset]);

  const onSubmit = async (values: OfferFormValues) => {
    try {
      const offer = await createOffer.mutateAsync({
        business_id: businessId,
        title: values.title,
        description: values.description,
        badge_label: values.badge_label,
        price_label: values.price_label,
        image_url: values.image_url,
        duration_days: values.duration_days,
        autoApprove,
      });
      reset();
      if (autoApprove) {
        onClose();
      } else {
        setCreatedOffer(offer);
      }
    } catch (err) {
      setError('root', {
        message: err instanceof Error ? err.message : 'No se pudo crear la oferta.',
      });
    }
  };

  const handleCloseModal = () => {
    setCreatedOffer(null);
    onClose();
  };

  const originUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://esmasbarato.com';
  const hubHost =
    typeof window !== 'undefined' ? window.location.hostname : 'esmasbarato.com';
  const publicUrl = businessSlug
    ? `${originUrl}/comercio/${businessSlug}`
    : originUrl;

  return (
    <Dialog
      open={open}
      onClose={handleCloseModal}
      title={createdOffer ? '¡Publicación registrada!' : 'Crear nueva oferta'}
      subtitle={
        createdOffer
          ? `Envía el aviso al sistema para aprobación rápida o compártela en tus redes sociales.`
          : autoApprove
            ? `Se publicará directamente en portada para ${businessName}.`
            : `Tu oferta para ${businessName} pasará a revisión rápida en /admin antes de salir en la portada.`
      }
    >
      {createdOffer ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-success/40 bg-success/10 p-3.5 text-xs">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
            <div>
              <p className="font-extrabold text-foreground">
                "{createdOffer.title}" · Cupón {createdOffer.coupon_code}
              </p>
              <p className="mt-0.5 text-muted-foreground">
                Estado actual: pendiente de moderación para salir en portada.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="success"
            size="md"
            className="w-full"
            onClick={() => {
              void dispatchMessage({
                templateKey: 'merchant_offer_created_to_system',
                recipientOverride: ENCATIA_SALES_WHATSAPP,
                recipientLabel: `Sistema (${businessName})`,
                businessId,
                offerId: createdOffer.id,
                sourceContext: 'merchant_offer_created_modal',
                variables: {
                  nombre_zona: zoneName,
                  dominio_hub: hubHost,
                  nombre_comercio: businessName,
                  nombre_sector: sectorLabel,
                  titulo_oferta: createdOffer.title,
                  codigo_cupon: createdOffer.coupon_code,
                  url_vitrina: publicUrl,
                },
              });
            }}
          >
            <Phone className="h-4 w-4" />
            Enviar mensaje al sistema por WhatsApp
          </Button>

          <SocialShareBar
            businessName={businessName}
            sectorLabel={sectorLabel}
            zoneName={zoneName}
            publicUrl={publicUrl}
            offerTitle={createdOffer.title}
            couponCode={createdOffer.coupon_code}
            businessId={businessId}
            offerId={createdOffer.id}
            sourceContext="merchant_offer_created_social"
            titleLabel="Compartir esta publicación ahora"
          />

          <div className="flex justify-end pt-1">
            <Button type="button" variant="outline" size="sm" onClick={handleCloseModal}>
              Listo, volver a Mis Ofertas
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-muted/60 px-3.5 py-2.5">
          <span className="text-xs font-bold text-muted-foreground">
            Vista previa de tu sello rojo:
          </span>
          <Badge variant="flash">{badgePreview.toUpperCase()}</Badge>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            Título de la promoción
          </label>
          <input
            {...register('title')}
            placeholder="Ej. Afeitado + Corte 2x1 hoy martes"
            className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          {errors.title && (
            <p className="mt-1 text-xs font-semibold text-accent-flash">
              {errors.title.message}
            </p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Sello corto
            </label>
            <input
              {...register('badge_label')}
              placeholder="2x1 HOY"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm font-bold uppercase text-foreground focus:border-primary focus:outline-none"
            />
            {errors.badge_label && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.badge_label.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Precio / Destaque
            </label>
            <input
              {...register('price_label')}
              placeholder="Ej. Hoy $6"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-foreground">
              Duración (días)
            </label>
            <input
              type="number"
              min={1}
              max={30}
              {...register('duration_days', { valueAsNumber: true })}
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-foreground">
            Condiciones / Detalle
          </label>
          <textarea
            {...register('description')}
            rows={3}
            placeholder="Ej. Vienen dos personas y pagan una sola. Muestra tu código enCatia al llegar."
            className="w-full rounded-xl border-2 border-border bg-card p-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          {errors.description && (
            <p className="mt-1 text-xs font-semibold text-accent-flash">
              {errors.description.message}
            </p>
          )}
        </div>

        <Controller
          control={control}
          name="image_url"
          render={({ field }) => (
            <ImageUploadField
              value={field.value ?? ''}
              onChange={field.onChange}
              folder="esmasbarato"
              entityId={businessId}
              label="Foto de la oferta (opcional; si la dejas vacía usa tu portada)"
            />
          )}
        />

        {errors.root && (
          <p className="text-xs font-bold text-accent-flash">{errors.root.message}</p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={handleCloseModal}>
            Cancelar
          </Button>
          <Button type="submit" variant="flash" disabled={isSubmitting}>
            <Flame className="h-4 w-4" />
            {isSubmitting
              ? 'Guardando...'
              : autoApprove
                ? 'Publicar en portada'
                : 'Enviar a aprobación'}
          </Button>
        </div>
      </form>
      )}
    </Dialog>
  );
}
