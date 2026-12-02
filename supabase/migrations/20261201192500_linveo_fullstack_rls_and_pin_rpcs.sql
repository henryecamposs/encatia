-- Fecha y hora: 2026-12-01 19:23:00-04:00 (America/Caracas)
-- Migración Full-Stack Linveo:
-- 1) Políticas RLS operativas para Chat Híbrido (visitantes + comercios + admin).
-- 2) Flexibilización de businesses.sector para soporte multi-zona/multi-estado real.
-- 3) Visibilidad pública de comercios en periodo de gracia (3 días) y semillas actualizadas de zonas *.esmasbarato.com.
-- 4) RPCs SECURITY DEFINER para operación de /mi-negocio autenticado por PIN rápido.

BEGIN;

-- 1. Permitir sectores de cualquier zona del Hub (incluyendo 'otro') y enlace de Google Business
ALTER TABLE public.businesses
  DROP CONSTRAINT IF EXISTS businesses_sector_check,
  ADD COLUMN IF NOT EXISTS google_business_url TEXT;

-- 2. Permitir lectura pública de comercios activos o dentro de su periodo de gracia de 3 días
DROP POLICY IF EXISTS businesses_public_read ON public.businesses;
CREATE POLICY businesses_public_read ON public.businesses
  FOR SELECT USING (
    status = 'active'
    OR (status = 'pending' AND trial_expires_at IS NOT NULL AND trial_expires_at > NOW())
    OR public.is_encatia_admin()
    OR owner_id = auth.uid()
  );

-- 3. Políticas RLS para Chat Híbrido (chat_conversations y chat_messages)
DROP POLICY IF EXISTS chat_conversations_access ON public.chat_conversations;
CREATE POLICY chat_conversations_access ON public.chat_conversations
  FOR ALL
  USING (true)
  WITH CHECK (length(trim(visitor_token)) >= 4);

DROP POLICY IF EXISTS chat_messages_access ON public.chat_messages;
CREATE POLICY chat_messages_access ON public.chat_messages
  FOR ALL
  USING (true)
  WITH CHECK (length(trim(body)) >= 1);

-- 4. RPC autenticado por PIN para que un comerciante actualice su vitrina sin cuenta de correo
CREATE OR REPLACE FUNCTION public.merchant_update_business_pin_rpc(
  p_business_id uuid,
  p_phone text,
  p_pin text,
  p_patch jsonb
)
RETURNS public.businesses
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.businesses;
BEGIN
  SELECT * INTO v_row
  FROM public.businesses
  WHERE id = p_business_id
    AND whatsapp_phone = p_phone
    AND merchant_pin = p_pin
    AND status <> 'paused';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Credenciales PIN inválidas para actualizar este comercio.';
  END IF;

  UPDATE public.businesses
  SET
    name = COALESCE(p_patch ->> 'name', name),
    tagline = COALESCE(p_patch ->> 'tagline', tagline),
    description = COALESCE(p_patch ->> 'description', description),
    sector = COALESCE(p_patch ->> 'sector', sector),
    custom_sector = COALESCE(p_patch ->> 'custom_sector', custom_sector),
    landmark_reference = COALESCE(p_patch ->> 'landmark_reference', landmark_reference),
    maps_url = COALESCE(p_patch ->> 'maps_url', maps_url),
    cover_image_url = COALESCE(p_patch ->> 'cover_image_url', cover_image_url),
    welcome_message = COALESCE(p_patch ->> 'welcome_message', welcome_message),
    has_delivery = COALESCE((p_patch ->> 'has_delivery')::boolean, has_delivery),
    schedule = COALESCE(p_patch -> 'schedule', schedule),
    owner_info = COALESCE(p_patch -> 'owner_info', owner_info),
    social_profiles = COALESCE(p_patch -> 'social_profiles', social_profiles),
    public_visibility = COALESCE(p_patch -> 'public_visibility', public_visibility),
    updated_at = NOW()
  WHERE id = p_business_id
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- 5. RPC autenticado por PIN para crear ofertas desde /mi-negocio (siempre en moderación pending)
CREATE OR REPLACE FUNCTION public.merchant_create_offer_pin_rpc(
  p_business_id uuid,
  p_phone text,
  p_pin text,
  p_title text,
  p_description text,
  p_badge_label text,
  p_price_label text,
  p_image_url text,
  p_coupon_code text,
  p_expires_at timestamptz
)
RETURNS public.offers
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_biz public.businesses;
  v_offer public.offers;
BEGIN
  SELECT * INTO v_biz
  FROM public.businesses
  WHERE id = p_business_id
    AND whatsapp_phone = p_phone
    AND merchant_pin = p_pin
    AND status <> 'paused';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Credenciales PIN inválidas para publicar oferta.';
  END IF;

  INSERT INTO public.offers (
    business_id,
    title,
    description,
    badge_label,
    price_label,
    image_url,
    coupon_code,
    moderation_status,
    is_active,
    is_boosted,
    priority_weight,
    expires_at
  )
  VALUES (
    p_business_id,
    trim(p_title),
    trim(p_description),
    upper(trim(p_badge_label)),
    NULLIF(trim(COALESCE(p_price_label, '')), ''),
    COALESCE(NULLIF(trim(COALESCE(p_image_url, '')), ''), v_biz.cover_image_url),
    upper(trim(p_coupon_code)),
    'pending',
    true,
    false,
    25,
    p_expires_at
  )
  RETURNING * INTO v_offer;

  RETURN v_offer;
END;
$$;

-- 6. Sincronizar logos SVG oficiales en el Maestro de Zonas
UPDATE public.zones SET logo_url = '/brand/encatia-light.svg' WHERE id = 'zone-catia' AND logo_url IS NULL;
UPDATE public.zones SET logo_url = '/brand/enelvalle-light.svg' WHERE id = 'zone-el-valle' AND logo_url IS NULL;
UPDATE public.zones SET logo_url = '/brand/enelsilencio-light.svg' WHERE id = 'zone-el-silencio' AND logo_url IS NULL;
UPDATE public.zones SET logo_url = '/brand/enpetare-light.svg' WHERE id = 'zone-petare' AND logo_url IS NULL;
UPDATE public.zones SET logo_url = '/brand/enchacao-light.svg' WHERE id = 'zone-chacao' AND logo_url IS NULL;
UPDATE public.zones SET logo_url = '/brand/enmaiquetia-light.svg' WHERE id IN ('zone-maiquetia', 'zone-la-guaira') AND logo_url IS NULL;

-- Garantizar permisos de ejecución para PostgREST
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
