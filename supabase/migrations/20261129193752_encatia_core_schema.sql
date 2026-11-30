-- Fecha y hora: 2026-11-29 19:37:52-04:00 (America/Caracas)
-- Migración Core MVP enCatia: Directorio hiperlocal, Ofertas Flash con moderación,
-- Chat Híbrido Realtime, Acceso por PIN rápido, Métricas y Pipeline AIPOS Express.

BEGIN;

-- Extensiones requeridas
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Perfiles de usuarios (Admin usa Supabase Auth estándar)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'visitor' CHECK (role IN ('visitor', 'merchant', 'admin')),
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper RLS para validar administrador
CREATE OR REPLACE FUNCTION public.is_encatia_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- 2. Comercios y Talleres de Catia
CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (
    category IN (
      'talleres', 'barberias-estetica', 'comida', 'tecnicos-reparacion',
      'repuestos', 'hogar-servicios', 'salud-farmacia', 'comercio-general'
    )
  ),
  sector TEXT NOT NULL CHECK (
    sector IN (
      'bulevar-catia', 'perez-bonalde', 'propatria', 'plaza-sucre',
      'los-flores', 'alta-vista', 'los-magallanes', 'la-silsa',
      'casalta', 'gramoven', 'gato-negro', 'ruperto-lugo'
    )
  ),
  landmark_reference TEXT NOT NULL,
  maps_url TEXT,
  whatsapp_phone TEXT NOT NULL,
  merchant_pin TEXT NOT NULL DEFAULT LPAD(FLOOR(1000 + RANDOM() * 9000)::TEXT, 4, '0'),
  cover_image_url TEXT NOT NULL,
  gallery_urls TEXT[] NOT NULL DEFAULT '{}',
  payment_methods TEXT[] NOT NULL DEFAULT ARRAY['pago-movil'],
  has_delivery BOOLEAN NOT NULL DEFAULT FALSE,
  schedule JSONB NOT NULL DEFAULT '{}'::JSONB,
  welcome_message TEXT NOT NULL DEFAULT '¡Hola! Cuéntanos en qué podemos ayudarte enCatia.',
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'comercio', 'vip')),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  has_aipos_express BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('active', 'paused', 'pending')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_businesses_status_sector_cat
  ON public.businesses (status, sector, category);
CREATE INDEX IF NOT EXISTS idx_businesses_plan_verified
  ON public.businesses (plan, is_verified);
CREATE INDEX IF NOT EXISTS idx_businesses_whatsapp_phone
  ON public.businesses (whatsapp_phone);

-- 3. Servicios / Vitrina opcional (sin inventario obligatorio)
CREATE TABLE IF NOT EXISTS public.business_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  price_label TEXT,
  sort_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_business_services_biz
  ON public.business_services (business_id, sort_order);

-- 4. Ofertas Flash (con moderación obligatoria en /admin y prioridad Boost > VIP > Comercio > Free)
CREATE TABLE IF NOT EXISTS public.offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  badge_label TEXT NOT NULL DEFAULT 'OFERTA',
  price_label TEXT,
  image_url TEXT NOT NULL,
  coupon_code TEXT NOT NULL,
  moderation_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_boosted BOOLEAN NOT NULL DEFAULT FALSE,
  boost_expires_at TIMESTAMPTZ,
  priority_weight INTEGER NOT NULL DEFAULT 25 CHECK (priority_weight BETWEEN 0 AND 100),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_offers_public_ranking
  ON public.offers (moderation_status, is_active, expires_at);
CREATE INDEX IF NOT EXISTS idx_offers_boost
  ON public.offers (is_boosted, boost_expires_at);

-- 5. Chat Directo Híbrido (Conversaciones y Mensajes Realtime)
CREATE TABLE IF NOT EXISTS public.chat_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  offer_id UUID REFERENCES public.offers(id) ON DELETE SET NULL,
  visitor_token TEXT NOT NULL,
  visitor_name TEXT NOT NULL,
  visitor_phone TEXT,
  last_message_preview TEXT NOT NULL DEFAULT '',
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unread_by_merchant INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (business_id, visitor_token)
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('visitor', 'merchant', 'system')),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_conv
  ON public.chat_messages (conversation_id, created_at);

-- 6. Métricas de Retorno por Comercio
CREATE TABLE IF NOT EXISTS public.business_metric_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  offer_id UUID REFERENCES public.offers(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (
    event_type IN ('profile_view', 'offer_view', 'whatsapp_click', 'chat_started')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_metric_events_biz_date
  ON public.business_metric_events (business_id, created_at DESC);

-- 7. Pipeline Comercial de Leads AIPOS Express
CREATE TABLE IF NOT EXISTS public.aipos_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,
  business_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  whatsapp_phone TEXT NOT NULL,
  sector TEXT NOT NULL,
  billing_need TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'nuevo'
    CHECK (status IN ('nuevo', 'contactado', 'demo_agendada', 'activo', 'descartado')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================================
-- RPCs Atómicos (PIN rápido de comerciante, Métricas y Resumen 30 días)
-- =========================================================================

CREATE OR REPLACE FUNCTION public.verify_merchant_pin_rpc(p_phone TEXT, p_pin TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_business_id UUID;
BEGIN
  SELECT id INTO v_business_id
  FROM public.businesses
  WHERE whatsapp_phone = p_phone
    AND merchant_pin = p_pin
    AND status <> 'paused'
  LIMIT 1;

  RETURN v_business_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_business_metric_rpc(
  p_business_id UUID,
  p_event_type TEXT,
  p_offer_id UUID DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.business_metric_events (business_id, offer_id, event_type)
  VALUES (p_business_id, p_offer_id, p_event_type);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_business_metrics_summary_rpc(
  p_business_id UUID,
  p_days INTEGER DEFAULT 30
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'business_id', p_business_id,
    'period_days', p_days,
    'profile_views', COUNT(*) FILTER (WHERE event_type = 'profile_view'),
    'offer_views', COUNT(*) FILTER (WHERE event_type = 'offer_view'),
    'whatsapp_clicks', COUNT(*) FILTER (WHERE event_type = 'whatsapp_click'),
    'chats_started', COUNT(*) FILTER (WHERE event_type = 'chat_started')
  )
  FROM public.business_metric_events
  WHERE business_id = p_business_id
    AND created_at >= NOW() - MAKE_INTERVAL(days => GREATEST(1, p_days));
$$;

-- Trigger: impedir que usuarios no admin se auto-asignen plan/verificado/boost
CREATE OR REPLACE FUNCTION public.guard_business_admin_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT public.is_encatia_admin() THEN
    NEW.plan := OLD.plan;
    NEW.is_verified := OLD.is_verified;
    NEW.has_aipos_express := OLD.has_aipos_express;
    NEW.status := OLD.status;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_business_admin_fields ON public.businesses;
CREATE TRIGGER trg_guard_business_admin_fields
  BEFORE UPDATE ON public.businesses
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_business_admin_fields();

-- =========================================================================
-- Políticas RLS (Row-Level Security)
-- =========================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_metric_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aipos_leads ENABLE ROW LEVEL SECURITY;

-- Lectura pública de comercios activos y servicios
CREATE POLICY businesses_public_read ON public.businesses
  FOR SELECT USING (status = 'active' OR public.is_encatia_admin() OR owner_id = auth.uid());

CREATE POLICY businesses_public_submit ON public.businesses
  FOR INSERT WITH CHECK (status = 'pending' OR public.is_encatia_admin());

CREATE POLICY businesses_owner_or_admin_update ON public.businesses
  FOR UPDATE USING (public.is_encatia_admin() OR owner_id = auth.uid());

CREATE POLICY services_public_read ON public.business_services
  FOR SELECT USING (TRUE);

CREATE POLICY services_admin_write ON public.business_services
  FOR ALL USING (public.is_encatia_admin());

-- Ofertas: públicas solo si aprobadas y activas
CREATE POLICY offers_public_read ON public.offers
  FOR SELECT USING (
    (moderation_status = 'approved' AND is_active = TRUE)
    OR public.is_encatia_admin()
  );

CREATE POLICY offers_admin_all ON public.offers
  FOR ALL USING (public.is_encatia_admin());

-- Leads AIPOS Express: inserción abierta, gestión exclusiva admin
CREATE POLICY aipos_leads_insert ON public.aipos_leads
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY aipos_leads_admin_manage ON public.aipos_leads
  FOR ALL USING (public.is_encatia_admin());

-- Publicar tablas de chat en Supabase Realtime
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_conversations;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
  END IF;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;

COMMIT;

NOTIFY pgrst, 'reload schema';
