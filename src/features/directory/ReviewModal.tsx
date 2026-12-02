// Fecha y hora: 2026-12-01 18:08:30-04:00
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Star } from 'lucide-react';
import { collectPermittedDeviceMetadata } from '@/domain/reputation';
import { businessReviewSchema, type BusinessReviewFormValues } from '@/domain/schemas';
import { useAddBusinessReviewMutation, useCaptureLeadMutation } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

const RATING_LABELS: Record<number, string> = {
  1: 'Mala experiencia',
  2: 'Regular',
  3: 'Buena atención',
  4: 'Muy recomendado',
  5: 'Excelente servicio',
};

export function ReviewModal() {
  const target = useAppStore((s) => s.reviewModalTarget);
  const closeModal = useAppStore((s) => s.closeReviewModal);
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const setVisitorIdentity = useAppStore((s) => s.setVisitorIdentity);
  const addReview = useAddBusinessReviewMutation();
  const captureLead = useCaptureLeadMutation();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BusinessReviewFormValues>({
    resolver: zodResolver(businessReviewSchema),
    defaultValues: {
      rating: 5,
      author_name: visitorIdentity.name,
      author_phone: visitorIdentity.phone,
      comment: '',
    },
  });

  useEffect(() => {
    if (target) {
      reset({
        rating: 5,
        author_name: visitorIdentity.name,
        author_phone: visitorIdentity.phone,
        comment: '',
      });
    }
  }, [target, visitorIdentity.name, visitorIdentity.phone, reset]);

  if (!target) return null;

  const currentRating = watch('rating') || 5;

  const onSubmit = async (values: BusinessReviewFormValues) => {
    const cleanPhone = values.author_phone?.trim() || visitorIdentity.phone;
    setVisitorIdentity(values.author_name, cleanPhone);

    await addReview.mutateAsync({
      businessId: target.businessId,
      deviceId: visitorIdentity.deviceId,
      authorName: values.author_name,
      authorPhone: cleanPhone || undefined,
      rating: values.rating as 1 | 2 | 3 | 4 | 5,
      comment: values.comment?.trim() || RATING_LABELS[values.rating] || 'Recomendado',
    });

    const deviceMeta = collectPermittedDeviceMetadata(visitorIdentity.deviceId);
    await captureLead.mutateAsync({
      device_id: visitorIdentity.deviceId,
      business_id: target.businessId,
      offer_id: null,
      action_type: 'review_submitted',
      visitor_name: values.author_name.trim(),
      visitor_phone: cleanPhone || undefined,
      skipped_identity: false,
      device_meta: deviceMeta,
    });

    closeModal();
  };

  return (
    <Dialog
      open={Boolean(target)}
      onClose={closeModal}
      title={`Calificar a ${target.businessName}`}
      subtitle="Tu puntuación suma al promedio global del comercio (1 a 5 estrellas)"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="flex flex-col items-center gap-1.5 rounded-xl border border-border-subtle bg-background-elevated p-3">
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Puntuación en estrellas">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= currentRating;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => setValue('rating', star, { shouldValidate: true })}
                  aria-label={`${star} estrellas`}
                  className="cursor-pointer rounded-lg p-1 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-7 w-7 ${
                      active
                        ? 'fill-warning text-warning'
                        : 'text-muted-foreground/40'
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <span className="text-xs font-extrabold text-primary">
            {currentRating}.0 ★ · {RATING_LABELS[currentRating]}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Tu nombre *
            </label>
            <input
              {...register('author_name')}
              placeholder="Nombre y apellido"
              className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
            {errors.author_name && (
              <p className="mt-1 text-[11px] font-semibold text-accent-flash">
                {errors.author_name.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-foreground uppercase">
              Teléfono (opcional)
            </label>
            <input
              {...register('author_phone')}
              placeholder="0414-1234567"
              className="h-10 w-full rounded-xl border-2 border-border-subtle bg-card px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-foreground uppercase">
            Tu opinión sobre el negocio
          </label>
          <textarea
            {...register('comment')}
            rows={3}
            placeholder="Cuéntale a otros vecinos cómo te atendieron, precios o rapidez..."
            className="w-full rounded-xl border-2 border-border bg-card p-3 text-xs text-foreground focus:border-primary focus:outline-none"
          />
          {errors.comment && (
            <p className="mt-1 text-[11px] font-semibold text-accent-flash">
              {errors.comment.message}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" size="sm" onClick={closeModal}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isSubmitting || addReview.isPending}
          >
            Publicar calificación
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
