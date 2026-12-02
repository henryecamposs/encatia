import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Receipt, Sparkles } from 'lucide-react';
import { CATIA_SECTORS, ENCATIA_SALES_WHATSAPP, getSectorLabel } from '@/domain/constants';
import { aiposLeadSchema, type AiposLeadFormValues } from '@/domain/schemas';
import { useBusinessById, useCreateAiposLeadMutation } from '@/data/queries';
import { useProgrammedMessenger } from '@/features/messaging/useProgrammedMessenger';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

export function AiposLeadModal() {
  const open = useAppStore((s) => s.aiposModalOpen);
  const preselectedId = useAppStore((s) => s.aiposPreselectedBusinessId);
  const closeModal = useAppStore((s) => s.closeAiposModal);
  const { data: business } = useBusinessById(preselectedId);
  const createLead = useCreateAiposLeadMutation();
  const { dispatchMessage } = useProgrammedMessenger();
  const [submittedLead, setSubmittedLead] = useState<{
    businessName: string;
    contactName: string;
    sectorLabel: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AiposLeadFormValues>({
    resolver: zodResolver(aiposLeadSchema),
    defaultValues: {
      business_name: '',
      contact_name: '',
      whatsapp_phone: '',
      sector: 'bulevar-catia',
      billing_need: 'Emitir comprobantes rápidos, llevar caja diaria y tasa BCV.',
    },
  });

  useEffect(() => {
    if (open) {
      setSubmittedLead(null);
      reset({
        business_name: business?.name ?? '',
        contact_name: '',
        whatsapp_phone: business?.whatsapp_phone ?? '',
        sector: business?.sector ?? 'bulevar-catia',
        billing_need: 'Emitir comprobantes rápidos, llevar caja diaria y tasa BCV.',
      });
    }
  }, [open, business, reset]);

  const onSubmit = async (values: AiposLeadFormValues) => {
    try {
      await createLead.mutateAsync({
        ...values,
        business_id: business?.id ?? null,
      });
      setSubmittedLead({
        businessName: values.business_name,
        contactName: values.contact_name,
        sectorLabel: getSectorLabel(values.sector),
      });
    } catch (err) {
      setError('root', {
        message: err instanceof Error ? err.message : 'No se pudo registrar la solicitud.',
      });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={closeModal}
      title="Activa AIPOS Express por estar enCatia"
      subtitle="Tarifa preferencial mínima para negocios afiliados: factura en menos de 3 segundos, lleva caja en Bs/USD y controla tu cierre diario."
    >
      {submittedLead ? (
        <div className="space-y-4 py-3 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-border bg-success/15 text-success">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-2xl font-extrabold uppercase text-foreground">
              ¡Solicitud registrada para {submittedLead.businessName}!
            </h3>
            <p className="text-sm text-muted-foreground">
              Tu negocio ya aparece en nuestra lista prioritaria de <strong>AIPOS Express</strong>. Si quieres atención al instante, escríbenos directo por WhatsApp.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button
              type="button"
              variant="success"
              onClick={() => {
                void dispatchMessage({
                  templateKey: 'aipos_lead_to_sales',
                  recipientOverride: ENCATIA_SALES_WHATSAPP,
                  recipientLabel: `Ventas AIPOS (${submittedLead.businessName})`,
                  businessId: business?.id ?? null,
                  sourceContext: 'aipos_lead_modal_whatsapp',
                  variables: {
                    nombre_zona: 'enCatia',
                    nombre_contacto: submittedLead.contactName,
                    nombre_comercio: submittedLead.businessName,
                    nombre_sector: submittedLead.sectorLabel,
                  },
                });
              }}
            >
              Coordinar por WhatsApp ahora
            </Button>
            <Button variant="outline" onClick={closeModal}>
              Cerrar
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="flex items-start gap-3 rounded-xl border-2 border-border bg-asphalt p-3.5 text-asphalt-foreground">
            <Receipt className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <p className="text-xs leading-relaxed">
              <strong className="text-primary">Beneficio exclusivo de la zona:</strong> Muchos comercios en Catia pierden el control de caja o no tienen cómo entregar factura/comprobante. Por figurar en <strong>enCatia</strong> accedes a <strong>AIPOS Express</strong> por un cobro mínimo mensual.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Nombre del negocio
              </label>
              <input
                {...register('business_name')}
                placeholder="Ej. Taller Los Flores"
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
              {errors.business_name && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {errors.business_name.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                Tu nombre
              </label>
              <input
                {...register('contact_name')}
                placeholder="Ej. José Flores"
                className="h-10 w-full rounded-xl border-2 border-border bg-card px-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
              {errors.contact_name && (
                <p className="mt-1 text-xs font-semibold text-accent-flash">
                  {errors.contact_name.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-foreground">
                WhatsApp de contacto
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
                Sector en Catia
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
              ¿Qué necesitas facturar o controlar?
            </label>
            <textarea
              {...register('billing_need')}
              rows={3}
              className="w-full rounded-xl border-2 border-border bg-card p-3 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.billing_need && (
              <p className="mt-1 text-xs font-semibold text-accent-flash">
                {errors.billing_need.message}
              </p>
            )}
          </div>

          {errors.root && (
            <p className="text-xs font-bold text-accent-flash">{errors.root.message}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={closeModal}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              <Sparkles className="h-4 w-4" />
              {isSubmitting ? 'Enviando...' : 'Solicitar AIPOS Express'}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
