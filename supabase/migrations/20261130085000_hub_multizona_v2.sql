-- Fecha y hora: 2026-11-30 08:50:00-04:00
-- Migración: Maestro de Zonas del Hub (zones), coordenadas Leaflet, tags, imágenes en productos y planes anuales / periodo de gracia

BEGIN;

-- 1. Tabla Maestra de Zonas del Hub (filtrada por dominio)
CREATE TABLE IF NOT EXISTS public.zones (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  domain TEXT NOT NULL,
  alt_domains TEXT[] NOT NULL DEFAULT '{}',
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  logo_url TEXT,
  badge_count_label TEXT NOT NULL DEFAULT '+100',
  status TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('active', 'pending', 'inactive')),
  is_state_active BOOLEAN NOT NULL DEFAULT true,
  sectors JSONB NOT NULL DEFAULT '[]'::jsonb,
  center_lat DOUBLE PRECISION NOT NULL,
  center_lng DOUBLE PRECISION NOT NULL,
  bounds JSONB NOT NULL,
  payment_info JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.zones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lectura publica de zonas"
  ON public.zones FOR SELECT
  USING (true);

CREATE POLICY "Admin gestiona zonas"
  ON public.zones FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- 2. Ampliación de businesses para Multi-Zona, Mapa, Tags y Planes Anuales
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS zone_id TEXT REFERENCES public.zones(id) DEFAULT 'zone-catia',
  ADD COLUMN IF NOT EXISTS custom_sector TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS billing_cycle TEXT DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'annual')),
  ADD COLUMN IF NOT EXISTS trial_expires_at TIMESTAMPTZ;

-- 3. Ampliación de business_services para soportar imágenes en productos/servicios
ALTER TABLE public.business_services
  ADD COLUMN IF NOT EXISTS image_url TEXT;

-- 4. Seed inicial del Maestro de Zonas (Caracas + La Guaira)
INSERT INTO public.zones (id, slug, domain, alt_domains, name, short_name, city, state, badge_count_label, status, is_state_active, center_lat, center_lng, bounds, payment_info)
VALUES
  (
    'zone-catia',
    'catia',
    'encatia.dpana.com.ve',
    ARRAY['encatia.com', 'www.encatia.com', 'localhost'],
    'enCatia',
    'Catia',
    'Caracas',
    'Distrito Capital',
    '+100',
    'active',
    true,
    10.515,
    -66.942,
    '{"north": 10.534, "south": 10.494, "east": -66.918, "west": -66.972}'::jsonb,
    '{"holder_name": "dPana Soft / enCatia Hub", "holder_id": "J-50123456-0", "pago_movil_bank": "Banesco (0134)", "pago_movil_phone": "0414-3662876", "zelle_email": "pagos@dpana.com.ve", "binance_id": "dPanaPay-VE"}'::jsonb
  ),
  (
    'zone-el-valle',
    'el-valle',
    'enelvalle.dpana.com.ve',
    ARRAY['enelvalle.com'],
    'enElValle',
    'El Valle',
    'Caracas',
    'Distrito Capital',
    '+50',
    'pending',
    true,
    10.464,
    -66.906,
    '{"north": 10.482, "south": 10.442, "east": -66.885, "west": -66.932}'::jsonb,
    '{"holder_name": "dPana Soft / enCatia Hub", "holder_id": "J-50123456-0", "pago_movil_bank": "Banesco (0134)", "pago_movil_phone": "0414-3662876", "zelle_email": "pagos@dpana.com.ve", "binance_id": "dPanaPay-VE"}'::jsonb
  ),
  (
    'zone-la-guaira',
    'la-guaira',
    'enlaguaira.dpana.com.ve',
    ARRAY['enlaguaira.com'],
    'enLaGuaira',
    'La Guaira',
    'La Guaira',
    'La Guaira',
    '+100',
    'active',
    true,
    10.599,
    -66.933,
    '{"north": 10.625, "south": 10.575, "east": -66.84, "west": -67.04}'::jsonb,
    '{"holder_name": "dPana Soft / enCatia Hub", "holder_id": "J-50123456-0", "pago_movil_bank": "Banesco (0134)", "pago_movil_phone": "0414-3662876", "zelle_email": "pagos@dpana.com.ve", "binance_id": "dPanaPay-VE"}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

NOTIFY pgrst, 'reload schema';

COMMIT;
