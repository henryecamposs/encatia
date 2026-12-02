import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Flame } from 'lucide-react';
import { offerFormSchema, type OfferFormValues } from '@/domain/schemas';
import { useCreateOfferMutation } from '@/data/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { ImageUploadField } from '@/components/ui/ImageUploadField';

interface OfferFormModalProps {
  open: boolean;
  onClose: () => void;
  businessId: string;
  businessName: string;
  autoApprove?: boolean;
}

export function OfferFormModal({
  open,
  onClose,
  businessId,
  businessName,
  autoApprove = false,
}: OfferFormModalProps) {
  const createOffer = useCreateOfferMutation();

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

  const onSubmit = async (values: OfferFormValues) => {
    try {
      await createOffer.mutateAsync({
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
      onClose();
    } catch (err) {
      setError('root', {
        message: err instanceof Error ? err.message : 'No se pudo crear la oferta.',
      });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Crear nueva oferta"
      subtitle={
        autoApprove
          ? `Se publicará directamente en portada para ${businessName}.`
          : `Tu oferta para ${businessName} pasará a revisión rápida en /admin antes de salir en la portada.`
      }
    >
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
          <Button variant="outline" onClick={onClose}>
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
    </Dialog>
  );
}
