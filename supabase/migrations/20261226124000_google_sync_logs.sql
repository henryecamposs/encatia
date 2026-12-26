-- Fecha y hora: 2026-12-26 12:40:00-04:00 (America/Caracas)
-- Registro de sincronizaciones desde Google Business (control de errores, última fecha y datos sincronizados)

BEGIN;

CREATE TABLE IF NOT EXISTS public.google_sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  zone_id TEXT,
  sector_id TEXT,
  block_id UUID,
  business_name TEXT NOT NULL,
  sector_label TEXT,
  sync_mode TEXT NOT NULL DEFAULT 'single' CHECK (sync_mode IN ('single', 'sector', 'block')),
  status TEXT NOT NULL CHECK (status IN ('ok', 'error')),
  error_message TEXT,
  rating NUMERIC(3,2),
  reviews_count INTEGER NOT NULL DEFAULT 0,
  google_reviews_saved INTEGER NOT NULL DEFAULT 0,
  google_reviews_new INTEGER NOT NULL DEFAULT 0,
  photos_added INTEGER NOT NULL DEFAULT 0,
  structure_updated BOOLEAN NOT NULL DEFAULT FALSE,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_google_sync_logs_synced_at
  ON public.google_sync_logs (synced_at DESC);

CREATE INDEX IF NOT EXISTS idx_google_sync_logs_business
  ON public.google_sync_logs (business_id, synced_at DESC);

CREATE INDEX IF NOT EXISTS idx_google_sync_logs_zone_sector
  ON public.google_sync_logs (zone_id, sector_id, synced_at DESC);

ALTER TABLE public.google_sync_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "google_sync_logs_admin_select" ON public.google_sync_logs;
CREATE POLICY "google_sync_logs_admin_select"
  ON public.google_sync_logs FOR SELECT
  USING (public.is_encatia_admin());

DROP POLICY IF EXISTS "google_sync_logs_admin_all" ON public.google_sync_logs;
CREATE POLICY "google_sync_logs_admin_all"
  ON public.google_sync_logs FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

GRANT SELECT ON public.google_sync_logs TO authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.google_sync_logs TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
