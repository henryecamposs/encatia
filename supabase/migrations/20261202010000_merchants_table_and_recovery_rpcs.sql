-- Fecha y hora: 2026-12-02 01:00:00-04:00 (America/Caracas)
-- Migración: Tabla dedicada public.merchants (sin auth.users), enlace por zona y RPCs de recuperación PIN / Admin

BEGIN;

-- 1. Tabla de Comerciantes (sin auth.users, registro directo por zona y WhatsApp + PIN)
CREATE TABLE IF NOT EXISTS public.merchants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state_id TEXT REFERENCES public.geo_states(id) ON DELETE SET NULL,
  zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE RESTRICT,
  full_name TEXT NOT NULL,
  whatsapp_phone TEXT NOT NULL UNIQUE,
  email TEXT,
  merchant_pin TEXT NOT NULL DEFAULT LPAD(FLOOR(1000 + RANDOM() * 9000)::TEXT, 4, '0'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_merchants_zone ON public.merchants (zone_id);
CREATE INDEX IF NOT EXISTS idx_merchants_whatsapp ON public.merchants (whatsapp_phone);

ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS merchant_id UUID REFERENCES public.merchants(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_businesses_merchant_id ON public.businesses (merchant_id);

ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS merchants_admin_all ON public.merchants;
CREATE POLICY merchants_admin_all ON public.merchants
  FOR ALL USING (public.is_encatia_admin()) WITH CHECK (public.is_encatia_admin());

-- 2. RPC para recuperar / rotar PIN de comerciante por WhatsApp (usado tras verificar Turnstile)
CREATE OR REPLACE FUNCTION public.recover_merchant_pin_rpc(
  p_whatsapp_phone TEXT,
  p_new_pin TEXT DEFAULT NULL
)
RETURNS TABLE (
  merchant_id UUID,
  business_id UUID,
  business_name TEXT,
  zone_id TEXT,
  whatsapp_phone TEXT,
  merchant_pin TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pin TEXT := COALESCE(NULLIF(trim(COALESCE(p_new_pin, '')), ''), LPAD(FLOOR(1000 + RANDOM() * 9000)::TEXT, 4, '0'));
  v_biz public.businesses;
  v_merchant_id UUID;
BEGIN
  SELECT * INTO v_biz
  FROM public.businesses b
  WHERE b.whatsapp_phone = trim(p_whatsapp_phone)
    AND b.status <> 'paused'
  ORDER BY b.created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No encontramos ningún comercio registrado con ese WhatsApp.';
  END IF;

  UPDATE public.businesses
  SET merchant_pin = v_pin, updated_at = NOW()
  WHERE id = v_biz.id;

  IF v_biz.merchant_id IS NOT NULL THEN
    UPDATE public.merchants
    SET merchant_pin = v_pin, updated_at = NOW()
    WHERE id = v_biz.merchant_id;
    v_merchant_id := v_biz.merchant_id;
  ELSE
    INSERT INTO public.merchants (state_id, zone_id, full_name, whatsapp_phone, merchant_pin)
    VALUES (
      v_biz.state_id,
      COALESCE(v_biz.zone_id, 'zone-catia'),
      COALESCE(NULLIF(v_biz.owner_info->>'full_name', ''), v_biz.name),
      v_biz.whatsapp_phone,
      v_pin
    )
    ON CONFLICT (whatsapp_phone) DO UPDATE SET
      merchant_pin = EXCLUDED.merchant_pin,
      updated_at = NOW()
    RETURNING id INTO v_merchant_id;

    UPDATE public.businesses SET merchant_id = v_merchant_id WHERE id = v_biz.id;
  END IF;

  RETURN QUERY SELECT v_merchant_id, v_biz.id, v_biz.name, v_biz.zone_id, v_biz.whatsapp_phone, v_pin;
END;
$$;

-- 3. RPC para validar Clave Maestra y obtener UUID de Admin antes de resetear contraseña en GoTrue
CREATE OR REPLACE FUNCTION public.verify_admin_recovery_rpc(
  p_email TEXT,
  p_setup_key TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_master_hash TEXT;
  v_admin_id UUID;
BEGIN
  SELECT master_key_hash INTO v_master_hash
  FROM public.admin_registration_config
  WHERE id = 1;

  IF v_master_hash IS NULL OR crypt(trim(COALESCE(p_setup_key, '')), v_master_hash) <> v_master_hash THEN
    RAISE EXCEPTION 'Clave maestra de autorización inválida.';
  END IF;

  SELECT u.id INTO v_admin_id
  FROM auth.users u
  JOIN public.profiles p ON p.id = u.id
  WHERE lower(u.email) = lower(trim(p_email))
    AND p.role = 'admin'
  LIMIT 1;

  IF v_admin_id IS NULL THEN
    RAISE EXCEPTION 'No existe un administrador registrado con ese correo.';
  END IF;

  RETURN v_admin_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.recover_merchant_pin_rpc(TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.verify_admin_recovery_rpc(TEXT, TEXT) TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
