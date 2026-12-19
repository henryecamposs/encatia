-- Fecha y hora: 2026-12-19 09:05:00-04:00 (America/Caracas)
-- Spec 31: Tablas contact_messages y newsletter_subscribers con políticas RLS
-- para recepción pública y gestión administrativa en /admin.

BEGIN;

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id text PRIMARY KEY,
  zone_id text NOT NULL DEFAULT 'zone-catia',
  channel text NOT NULL DEFAULT 'web_notification' CHECK (channel IN ('whatsapp_mobile', 'web_notification')),
  sender_name text NOT NULL DEFAULT '',
  sender_contact text NOT NULL DEFAULT '',
  message text NOT NULL DEFAULT '',
  device_id text DEFAULT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'resolved')),
  admin_notes text DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created
  ON public.contact_messages (status, created_at DESC);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS contact_messages_public_insert ON public.contact_messages;
CREATE POLICY contact_messages_public_insert ON public.contact_messages
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS contact_messages_admin_all ON public.contact_messages;
CREATE POLICY contact_messages_admin_all ON public.contact_messages
  FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id text PRIMARY KEY,
  zone_id text NOT NULL DEFAULT 'zone-catia',
  email text NOT NULL,
  device_id text DEFAULT NULL,
  source text NOT NULL DEFAULT 'home_banner',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_newsletter_subscribers_email
  ON public.newsletter_subscribers (lower(email));

ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS newsletter_subscribers_public_insert ON public.newsletter_subscribers;
CREATE POLICY newsletter_subscribers_public_insert ON public.newsletter_subscribers
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS newsletter_subscribers_admin_all ON public.newsletter_subscribers;
CREATE POLICY newsletter_subscribers_admin_all ON public.newsletter_subscribers
  FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

NOTIFY pgrst, 'reload schema';

COMMIT;
