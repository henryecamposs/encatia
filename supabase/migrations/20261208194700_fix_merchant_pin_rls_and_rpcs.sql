-- Fecha y hora: 2026-12-08 19:47:00-04:00 (America/Caracas)
-- Corrección definitiva de RLS para guardado de Vitrina, Productos/Servicios (business_services),
-- Ofertas (offers) desde /mi-negocio autenticado por PIN rápido, y actualización segura de coordenadas.

BEGIN;

-- 1. Ampliar merchant_update_business_pin_rpc para guardar TODOS los campos de vitrina + business_services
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
  v_svc jsonb;
  v_idx integer := 0;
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
    name = COALESCE(NULLIF(trim(p_patch ->> 'name'), ''), name),
    tagline = COALESCE(NULLIF(trim(p_patch ->> 'tagline'), ''), tagline),
    description = COALESCE(p_patch ->> 'description', description),
    category = COALESCE(NULLIF(trim(p_patch ->> 'category'), ''), category),
    sector = COALESCE(NULLIF(trim(p_patch ->> 'sector'), ''), sector),
    custom_sector = CASE
      WHEN p_patch ? 'custom_sector' THEN NULLIF(trim(p_patch ->> 'custom_sector'), '')
      ELSE custom_sector
    END,
    landmark_reference = COALESCE(NULLIF(trim(p_patch ->> 'landmark_reference'), ''), landmark_reference),
    maps_url = CASE
      WHEN p_patch ? 'maps_url' THEN NULLIF(trim(p_patch ->> 'maps_url'), '')
      ELSE maps_url
    END,
    latitude = CASE
      WHEN p_patch ? 'latitude' AND NULLIF(p_patch ->> 'latitude', '') IS NOT NULL
        THEN (p_patch ->> 'latitude')::double precision
      ELSE latitude
    END,
    longitude = CASE
      WHEN p_patch ? 'longitude' AND NULLIF(p_patch ->> 'longitude', '') IS NOT NULL
        THEN (p_patch ->> 'longitude')::double precision
      ELSE longitude
    END,
    cover_image_url = CASE
      WHEN p_patch ? 'cover_image_url' THEN COALESCE(trim(p_patch ->> 'cover_image_url'), '')
      ELSE cover_image_url
    END,
    gallery_urls = CASE
      WHEN p_patch ? 'gallery_urls' AND jsonb_typeof(p_patch -> 'gallery_urls') = 'array'
        THEN ARRAY(SELECT jsonb_array_elements_text(p_patch -> 'gallery_urls'))
      ELSE gallery_urls
    END,
    payment_methods = CASE
      WHEN p_patch ? 'payment_methods' AND jsonb_typeof(p_patch -> 'payment_methods') = 'array'
        THEN ARRAY(SELECT jsonb_array_elements_text(p_patch -> 'payment_methods'))
      ELSE payment_methods
    END,
    tags = CASE
      WHEN p_patch ? 'tags' AND jsonb_typeof(p_patch -> 'tags') = 'array'
        THEN ARRAY(SELECT jsonb_array_elements_text(p_patch -> 'tags'))
      ELSE tags
    END,
    welcome_message = COALESCE(p_patch ->> 'welcome_message', welcome_message),
    has_delivery = COALESCE((p_patch ->> 'has_delivery')::boolean, has_delivery),
    schedule = COALESCE(p_patch -> 'schedule', schedule),
    owner_info = COALESCE(p_patch -> 'owner_info', owner_info),
    social_profiles = COALESCE(p_patch -> 'social_profiles', social_profiles),
    public_visibility = COALESCE(p_patch -> 'public_visibility', public_visibility),
    metadata = CASE
      WHEN p_patch ? 'metadata' AND jsonb_typeof(p_patch -> 'metadata') = 'object'
        THEN COALESCE(metadata, '{}'::jsonb) || (p_patch -> 'metadata')
      ELSE metadata
    END,
    updated_at = NOW()
  WHERE id = p_business_id
  RETURNING * INTO v_row;

  -- Reemplazar atómicamente los productos/servicios de vitrina si vienen en el patch
  IF p_patch ? 'services' AND jsonb_typeof(p_patch -> 'services') = 'array' THEN
    DELETE FROM public.business_services WHERE business_id = p_business_id;
    FOR v_svc IN SELECT * FROM jsonb_array_elements(p_patch -> 'services')
    LOOP
      v_idx := v_idx + 1;
      INSERT INTO public.business_services (
        business_id,
        title,
        description,
        price_label,
        image_url,
        sort_order
      )
      VALUES (
        p_business_id,
        trim(COALESCE(v_svc ->> 'title', 'Servicio')),
        NULLIF(trim(COALESCE(v_svc ->> 'description', '')), ''),
        NULLIF(trim(COALESCE(v_svc ->> 'price_label', '')), ''),
        NULLIF(trim(COALESCE(v_svc ->> 'image_url', '')), ''),
        v_idx
      );
    END LOOP;
  END IF;

  RETURN v_row;
END;
$$;

-- 2. Asegurar permisos de ejecución sobre RPCs de comerciante y ofertas
GRANT EXECUTE ON FUNCTION public.merchant_update_business_pin_rpc(uuid, text, text, jsonb)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.merchant_create_offer_pin_rpc(uuid, text, text, text, text, text, text, text, text, timestamptz)
  TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
