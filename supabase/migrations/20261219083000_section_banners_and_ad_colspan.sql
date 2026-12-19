-- Fecha y hora: 2026-12-19 08:30:00-04:00 (America/Caracas)
-- Ampliación Spec 30: Soporte de columnas (1, 2, 4) en publicidades y tabla portal_section_banners
-- para configurar títulos, subtítulos, fondos e imágenes de encabezado de Ofertas, Comercios y Otros Comercios.

BEGIN;

ALTER TABLE public.publicidades
  ADD COLUMN IF NOT EXISTS col_span integer NOT NULL DEFAULT 4
  CHECK (col_span IN (1, 2, 4));

UPDATE public.publicidades SET col_span = 2 WHERE id IN ('ad-seed-03', 'ad-seed-06', 'ad-seed-12', 'ad-seed-15');
UPDATE public.publicidades SET col_span = 1 WHERE id IN ('ad-seed-05', 'ad-seed-10', 'ad-seed-13', 'ad-seed-17', 'ad-seed-18');

CREATE TABLE IF NOT EXISTS public.portal_section_banners (
  section_key text PRIMARY KEY CHECK (section_key IN ('ofertas', 'comercios', 'otros_comercios')),
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  badge_text text NOT NULL DEFAULT '',
  bg_image_url text NOT NULL DEFAULT '',
  bg_color text NOT NULL DEFAULT '#121417',
  text_color text NOT NULL DEFAULT '#ffffff',
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.portal_section_banners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS portal_section_banners_read ON public.portal_section_banners;
CREATE POLICY portal_section_banners_read ON public.portal_section_banners
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS portal_section_banners_admin_all ON public.portal_section_banners;
CREATE POLICY portal_section_banners_admin_all ON public.portal_section_banners
  FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

INSERT INTO public.portal_section_banners (
  section_key, title, subtitle, badge_text, bg_image_url, bg_color, text_color, is_active
)
VALUES
  (
    'ofertas',
    'OFERTAS CALIENTES HOY',
    'Promociones reales en tu zona · actualizadas hoy',
    'FLASH HOY',
    '/ads/hero-web-seed.jpg',
    '#c9340e',
    '#ffffff',
    true
  ),
  (
    'comercios',
    'NEGOCIOS RECOMENDADOS',
    'Locales verificados, con atención rápida y promos activas',
    'VERIFICADOS',
    '/ads/hero-mobile-seed.jpg',
    '#121417',
    '#ffffff',
    true
  ),
  (
    'otros_comercios',
    'OTROS COMERCIOS EN LA ZONA',
    'Directorio comunitario por sector · verifica tu negocio para destacar',
    'DIRECTORIO',
    '/ads/inline-ad-seed.jpg',
    '#2a2f38',
    '#ffffff',
    true
  )
ON CONFLICT (section_key) DO NOTHING;

NOTIFY pgrst, 'reload schema';

COMMIT;
