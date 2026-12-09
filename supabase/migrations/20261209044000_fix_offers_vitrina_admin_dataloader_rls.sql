-- Fecha y hora: 2026-12-09 04:40:00-04:00 (America/Caracas)
-- Corrección RLS integral para Admin Maestro y Cargadores de Datos/Vendedores (super_admin + data_loader)
-- en offers, business_services y businesses, más RPC SECURITY DEFINER para listar ofertas del comerciante por PIN.

BEGIN;

-- 1. Ampliar CHECK de public.profiles.role y sincronizar usuarios admin/data_loader existentes en auth.users
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('visitor', 'merchant', 'admin', 'super_admin', 'data_loader'));

INSERT INTO public.profiles (id, role, full_name, phone)
SELECT
  u.id,
  CASE
    WHEN (u.raw_user_meta_data ->> 'admin_role') = 'data_loader' THEN 'data_loader'
    ELSE 'admin'
  END,
  COALESCE(NULLIF(trim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(COALESCE(u.email, 'admin'), '@', 1)),
  NULLIF(trim(COALESCE(u.phone, '')), '')
FROM auth.users u
WHERE (u.raw_user_meta_data ->> 'admin_role') IN ('super_admin', 'admin', 'data_loader')
ON CONFLICT (id) DO UPDATE SET
  role = CASE
    WHEN public.profiles.role IN ('admin', 'super_admin', 'data_loader') THEN public.profiles.role
    ELSE EXCLUDED.role
  END;

-- 2. Helper RLS unificado: autoriza super_admin, admin y data_loader (vendedores/cargadores)
CREATE OR REPLACE FUNCTION public.is_encatia_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    auth.role() = 'service_role'
    OR (auth.jwt() -> 'user_metadata' ->> 'admin_role') IN ('super_admin', 'admin', 'data_loader')
    OR (auth.jwt() -> 'app_metadata' ->> 'admin_role') IN ('super_admin', 'admin', 'data_loader')
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
        AND role IN ('admin', 'super_admin', 'data_loader')
    );
$$;

-- 3. Políticas explícitas USING + WITH CHECK para offers, business_services y businesses
DROP POLICY IF EXISTS offers_admin_all ON public.offers;
CREATE POLICY offers_admin_all ON public.offers
  FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

DROP POLICY IF EXISTS services_admin_write ON public.business_services;
CREATE POLICY services_admin_write ON public.business_services
  FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

DROP POLICY IF EXISTS businesses_admin_all ON public.businesses;
CREATE POLICY businesses_admin_all ON public.businesses
  FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

-- 4. RPC autenticado por PIN para que el comerciante liste TODAS sus ofertas en /mi-negocio
--    (incluyendo pending, paused o rejected que RLS oculta del catálogo público)
CREATE OR REPLACE FUNCTION public.merchant_list_offers_pin_rpc(
  p_business_id uuid,
  p_phone text,
  p_pin text
)
RETURNS SETOF public.offers
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.businesses
    WHERE id = p_business_id
      AND whatsapp_phone = p_phone
      AND merchant_pin = p_pin
      AND status <> 'paused'
  ) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT o.*
  FROM public.offers o
  WHERE o.business_id = p_business_id
  ORDER BY o.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_encatia_admin() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.merchant_list_offers_pin_rpc(uuid, text, text)
  TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
