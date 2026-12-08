// Fecha y hora: 2026-12-01 18:08:00-04:00
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, Sparkles, Ticket } from 'lucide-react';
import { collectPermittedDeviceMetadata } from '@/domain/reputation';
import { couponLeadPromptSchema, type CouponLeadPromptValues } from '@/domain/schemas';
import { useCaptureLeadMutation } from '@/data/queries';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

export function CouponRevealModal() {
  const target = useAppStore((s) => s.couponLeadModalTarget);
  const closeModal = useAppStore((s) => s.closeCouponLeadModal);
  const visitorIdentity = useAppStore((s) => s.visitorIdentity);
  const setVisitorIdentity = useAppStore((s) => s.setVisitorIdentity);
  const markOfferRevealed = useAppStore((s) => s.markOfferRevealed);
  const saveWalletCoupon = useAppStore((s) => s.saveWalletCoupon);
  const addNotification = useAppStore((s) => s.addNotification);
  const captureLead = useCaptureLeadMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CouponLeadPromptValues>({
    resolver: zodResolver(couponLeadPromptSchema),
    defaultValues: {
      visitor_name: visitorIdentity.name,
      visitor_phone: visitorIdentity.phone,
    },
  });

  useEffect(() => {
    if (target) {
      reset({
        visitor_name: visitorIdentity.name,
        visitor_phone: visitorIdentity.phone,
      });
    }
  }, [target, visitorIdentity.name, visitorIdentity.phone, reset]);

  if (!target) return null;

  const finalizeReveal = async (opts: {
    name?: string;
    phone?: string;
    skipped: boolean;
  }) => {
    const deviceMeta = collectPermittedDeviceMetadata(visitorIdentity.deviceId);
    await captureLead.mutateAsync({
      device_id: visitorIdentity.deviceId,
      business_id: target.businessId,
      offer_id: target.offerId,
      action_type: 'coupon_reveal',
      visitor_name: opts.name?.trim() || visitorIdentity.name || undefined,
      visitor_phone: opts.phone?.trim() || visitorIdentity.phone || undefined,
      skipped_identity: opts.skipped,
      device_meta: deviceMeta,
    });

    markOfferRevealed(target.offerId);
    saveWalletCoupon({
      offer_id: target.offerId,
      business_id: target.businessId,
      business_name: target.businessName,
      business_slug: target.businessSlug ?? target.businessId,
      business_whatsapp: target.businessWhatsapp ?? '',
      sector_label: target.sectorLabel ?? 'Tu zona',
      offer_title: target.offerTitle,
      discount_label: target.discountLabel ?? 'OFERTA',
      coupon_code: target.couponCode,
      valid_until:
        target.validUntil ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });
    try {
      await navigator.clipboard.writeText(target.couponCode);
    } catch {
      // clipboard no disponible en entorno sin foco
    }

    addNotification({
      title: `Código guardado en Mi Billetera: ${target.couponCode}`,
      body: `Preséntalo en ${target.businessName} para "${target.offerTitle}".`,
      linkTo: '/mi-billetera',
    });

    closeModal();
  };

  const onSubmit = async (values: CouponLeadPromptValues) => {
    setVisitorIdentity(values.visitor_name, values.visitor_phone);
    await finalizeReveal({
      name: values.visitor_name,
      phone: values.visitor_phone,
      skipped: false,
    });
  };

  const handleSkip = async () => {
    await finalizeReveal({ skipped: true });
  };

  return (
    <Dialog
      open={Boolean(target)}
      onClose={closeModal}
      title="Descubrir código promocional"
      subtitle={`${target.businessName} · ${target.offerTitle}`}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
        <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-primary/50 bg-primary/5 px-3 py-2.5 text-xs text-foreground">
          <Ticket className="h-4 w-4 shrink-0 text-accent-flash" />
          <span>
            Déjanos tus datos una sola vez para apartar tu beneficio en tienda, o continúa directo para ver el código.
          </span>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-foreground uppercase">
            Tu nombre
          </label>
          <input
            {...register('visitor_name')}
            placeholder="Ej. María Rodríguez"
            className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          {errors.visitor_name && (
            <p className="mt-1 text-xs font-semibold text-accent-flash">
              {errors.visitor_name.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-foreground uppercase">
            Tu WhatsApp
          </label>
          <input
            {...register('visitor_phone')}
            placeholder="0414-1234567"
            className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          {errors.visitor_phone && (
            <p className="mt-1 text-xs font-semibold text-accent-flash">
              {errors.visitor_phone.message}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <button
            type="button"
            onClick={() => void handleSkip()}
            disabled={isSubmitting || captureLead.isPending}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            <Eye className="h-3.5 w-3.5" />
            Omitir y ver código
          </button>

          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isSubmitting || captureLead.isPending}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Guardar y ver código
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
