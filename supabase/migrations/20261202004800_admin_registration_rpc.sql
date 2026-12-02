-- Fecha y hora: 2026-12-02 00:48:00-04:00 (America/Caracas)
-- Migración: Registro seguro de Administradores en PostgreSQL (auth.users + public.profiles)

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Tabla privada de configuración para validar Clave Maestra de alta de administradores
CREATE TABLE IF NOT EXISTS public.admin_registration_config (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  master_key_hash TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_registration_config ENABLE ROW LEVEL SECURITY;

-- Ningún rol cliente puede leer o escribir directamente esta tabla
DROP POLICY IF EXISTS admin_reg_config_deny_all ON public.admin_registration_config;
CREATE POLICY admin_reg_config_deny_all ON public.admin_registration_config
  FOR ALL USING (false) WITH CHECK (false);

INSERT INTO public.admin_registration_config (id, master_key_hash)
VALUES (1, crypt('esmasbarato-admin-2026', gen_salt('bf')))
ON CONFLICT (id) DO NOTHING;

-- 2. RPC SECURITY DEFINER para promover a 'admin' en public.profiles tras signUp en GoTrue
CREATE OR REPLACE FUNCTION public.promote_registered_admin_rpc(
  p_user_id UUID,
  p_full_name TEXT,
  p_phone TEXT DEFAULT NULL,
  p_setup_key TEXT DEFAULT NULL
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_exists BOOLEAN;
  v_has_any_admin BOOLEAN;
  v_master_hash TEXT;
  v_authorized BOOLEAN := FALSE;
  v_profile public.profiles;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'ID de usuario inválido.';
  END IF;

  SELECT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) INTO v_user_exists;
  IF NOT v_user_exists THEN
    RAISE EXCEPTION 'El usuario no existe en auth.users.';
  END IF;

  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE role = 'admin') INTO v_has_any_admin;

  IF public.is_encatia_admin() OR NOT v_has_any_admin THEN
    v_authorized := TRUE;
  ELSIF NULLIF(trim(COALESCE(p_setup_key, '')), '') IS NOT NULL THEN
    SELECT master_key_hash INTO v_master_hash
    FROM public.admin_registration_config
    WHERE id = 1;

    IF v_master_hash IS NOT NULL AND crypt(trim(p_setup_key), v_master_hash) = v_master_hash THEN
      v_authorized := TRUE;
    END IF;
  END IF;

  IF NOT v_authorized THEN
    RAISE EXCEPTION 'Clave maestra de autorización inválida para registrar administrador.';
  END IF;

  INSERT INTO public.profiles (id, role, full_name, phone)
  VALUES (
    p_user_id,
    'admin',
    COALESCE(NULLIF(trim(p_full_name), ''), 'Administrador esmasbarato'),
    NULLIF(trim(COALESCE(p_phone, '')), '')
  )
  ON CONFLICT (id) DO UPDATE SET
    role = 'admin',
    full_name = EXCLUDED.full_name,
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone)
  RETURNING * INTO v_profile;

  RETURN v_profile;
END;
$$;

-- 3. RPC para listar administradores registrados (solo accesible por un admin autenticado)
CREATE OR REPLACE FUNCTION public.list_admin_profiles_rpc()
RETURNS TABLE (
  id UUID,
  email TEXT,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.is_encatia_admin() THEN
    RAISE EXCEPTION 'Acceso restringido a administradores.';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    u.email::TEXT,
    p.full_name,
    p.phone,
    p.created_at
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  WHERE p.role = 'admin'
  ORDER BY p.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.promote_registered_admin_rpc(UUID, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.list_admin_profiles_rpc() TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
