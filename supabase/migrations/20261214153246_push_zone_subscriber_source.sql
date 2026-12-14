-- Fecha y hora: 2026-12-14 15:32:46-04:00 (America/Caracas)
-- Spec 22: Habilitar source = 'zone_subscriber' en push_delivery_queue para entregar ofertas aprobadas
-- a dispositivos que aceptaron notificaciones en la PWA sin requerir GPS ni favoritos previos,
-- e índice parcial para recuperación atómica de trabajos en 'processing' y barrido programado.

BEGIN;

ALTER TABLE public.push_delivery_queue
  DROP CONSTRAINT IF EXISTS push_delivery_queue_source_check;

ALTER TABLE public.push_delivery_queue
  ADD CONSTRAINT push_delivery_queue_source_check
  CHECK (source IN (
    'favorite_business',
    'block_visit',
    'offer_approved',
    'zone_subscriber',
    'sector_manual',
    'device_manual',
    'resend'
  ));

CREATE INDEX IF NOT EXISTS idx_push_delivery_queue_sweeper_due
  ON public.push_delivery_queue (scheduled_after ASC, priority DESC, created_at ASC)
  WHERE status IN (
    'queued',
    'processing',
    'deferred_quiet_hours',
    'deferred_business_cap',
    'deferred_business_cooldown',
    'deferred_daily_cap'
  );

NOTIFY pgrst, 'reload schema';

COMMIT;
