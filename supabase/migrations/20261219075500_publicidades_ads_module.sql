-- Fecha y hora: 2026-12-19 07:55:00-04:00 (America/Caracas)
-- Spec 30: Tabla public.publicidades, políticas RLS, RPC de métricas (impresiones/clics)
-- y 20 campañas publicitarias semilla para Hero Carrusel (móvil/web) e inserción aleatoria inline.

BEGIN;

CREATE TABLE IF NOT EXISTS public.publicidades (
  id text PRIMARY KEY,
  business_id uuid DEFAULT NULL REFERENCES public.businesses(id) ON DELETE SET NULL,
  business_name text NOT NULL,
  business_slug text NOT NULL,
  zone_id text NOT NULL DEFAULT 'zone-catia',
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  cta_label text NOT NULL DEFAULT 'Ver comercio',
  badge_label text NOT NULL DEFAULT 'PATROCINADO',
  placement text NOT NULL DEFAULT 'both' CHECK (placement IN ('hero', 'inline', 'both')),
  mobile_banner_url text NOT NULL,
  web_banner_url text NOT NULL,
  display_duration_sec integer NOT NULL DEFAULT 6 CHECK (display_duration_sec >= 2 AND display_duration_sec <= 60),
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  cost_usd numeric(10, 2) NOT NULL DEFAULT 0 CHECK (cost_usd >= 0),
  currency text NOT NULL DEFAULT 'USD',
  billing_status text NOT NULL DEFAULT 'paid' CHECK (billing_status IN ('pending', 'paid', 'courtesy', 'expired')),
  priority_weight integer NOT NULL DEFAULT 10,
  target_category text DEFAULT NULL,
  impressions_count integer NOT NULL DEFAULT 0 CHECK (impressions_count >= 0),
  clicks_count integer NOT NULL DEFAULT 0 CHECK (clicks_count >= 0),
  is_active boolean NOT NULL DEFAULT true,
  notes text DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_publicidades_active_zone
  ON public.publicidades (zone_id, is_active, placement, expires_at DESC, priority_weight DESC);

CREATE INDEX IF NOT EXISTS idx_publicidades_business
  ON public.publicidades (business_id)
  WHERE business_id IS NOT NULL;

ALTER TABLE public.publicidades ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS publicidades_public_read ON public.publicidades;
CREATE POLICY publicidades_public_read ON public.publicidades
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS publicidades_admin_all ON public.publicidades;
CREATE POLICY publicidades_admin_all ON public.publicidades
  FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

CREATE OR REPLACE FUNCTION public.record_publicidad_event_rpc(
  p_ad_id text,
  p_event text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_event = 'impression' THEN
    UPDATE public.publicidades
    SET impressions_count = impressions_count + 1,
        updated_at = now()
    WHERE id = p_ad_id;
  ELSIF p_event = 'click' THEN
    UPDATE public.publicidades
    SET clicks_count = clicks_count + 1,
        updated_at = now()
    WHERE id = p_ad_id;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_publicidad_event_rpc(text, text) TO anon, authenticated;

-- 20 Publicidades semilla en Catia (enlazadas automáticamente por slug si el negocio existe)
WITH seed_rows (
  id, business_name, business_slug, zone_id, title, subtitle, cta_label, badge_label,
  placement, mobile_banner_url, web_banner_url, display_duration_sec, cost_usd,
  billing_status, priority_weight, target_category, notes
) AS (
  VALUES
    ('ad-seed-01', 'El Campanario de Catia', 'el-campanario-de-catia', 'zone-catia', 'Pollo Asado Familiar + Hallaquitas', 'Pide hoy con Cashea sin inicial en Plaza Sucre. Entrega rápida.', 'Pedir oferta', 'VIP TOP', 'both', '/ads/hero-mobile-seed.jpg', '/ads/hero-web-seed.jpg', 6, 45.00, 'paid', 100, 'comida', 'Campaña destacada Plaza Sucre'),
    ('ad-seed-02', 'Farmatodo Plaza Sucre', 'farmatodo-plaza-sucre', 'zone-catia', '2x1 en Vitaminas y Cuidado Personal', 'Abierto hasta tarde en Plaza Sucre con delivery expreso.', 'Ver farmacia', 'OFERTA FLASH', 'both', '/ads/inline-ad-seed.jpg', '/ads/hero-web-seed.jpg', 7, 60.00, 'paid', 95, 'salud-farmacia', 'Banner farmacéutico horario extendido'),
    ('ad-seed-03', 'Barbería El Bulevar', 'barberia-el-bulevar', 'zone-catia', 'Corte + Barba con Toalla Caliente $7', 'Reserva tu silla sin hacer cola en pleno Bulevar de Catia.', 'Agendar turno', 'BULEVAR', 'both', '/ads/hero-mobile-seed.jpg', '/ads/inline-ad-seed.jpg', 5, 30.00, 'paid', 90, 'barberias-estetica', 'Pauta semanal barbería'),
    ('ad-seed-04', 'dPana Soft', 'dpana-soft', 'zone-catia', 'Sistemas POS y Páginas Web con Cashea', 'Digitaliza tu comercio en Catia desde cuota inicial mínima.', 'Cotizar ahora', 'TECNOLOGÍA', 'both', '/ads/hero-web-seed.jpg', '/ads/hero-web-seed.jpg', 8, 50.00, 'paid', 88, 'comercio-general', 'Pauta institucional AIPOS / Web'),
    ('ad-seed-05', 'Repuestos Propatria Express', 'repuestos-propatria-express', 'zone-catia', 'Kit de Frenos y Tren Delantero al Mayor', 'Envíos directos al taller o retiro en Av. Bolívar de Propatria.', 'Ver repuestos', 'AUTO PRO', 'inline', '/ads/inline-ad-seed.jpg', '/ads/inline-ad-seed.jpg', 6, 25.00, 'paid', 84, 'repuestos', 'Banner inline repuestos'),
    ('ad-seed-06', 'Cauchos y Alineación Pérez Bonalde', 'cauchos-y-alineacion-perez-bonalde', 'zone-catia', 'Alineación + Balanceo + Rotación Gratis', 'Montura al instante diagonal a la estación Pérez Bonalde.', 'Ir al taller', 'TALLER', 'hero', '/ads/hero-mobile-seed.jpg', '/ads/inline-ad-seed.jpg', 6, 35.00, 'paid', 82, 'talleres', 'Carrusel automotriz'),
    ('ad-seed-07', 'Panadería La Flor de Catia', 'panaderia-la-flor-de-catia', 'zone-catia', 'Desayunos Criollos y Pan Caliente desde 6AM', 'Cachitos, café con leche y pastelería fresca en la esquina.', 'Ver menú', 'MAÑANA', 'both', '/ads/hero-web-seed.jpg', '/ads/hero-web-seed.jpg', 5, 28.00, 'paid', 80, 'comida', 'Horario matutino'),
    ('ad-seed-08', 'Ferretería El Amparo Total', 'ferreteria-el-amparo-total', 'zone-catia', 'Pinturas, Bombillos y Herramientas en Cuotas', 'Aceptamos Cashea, Pago Móvil y divisas con descuento.', 'Ver catálogo', 'HOGAR', 'inline', '/ads/inline-ad-seed.jpg', '/ads/inline-ad-seed.jpg', 6, 22.00, 'paid', 78, 'hogar-servicios', 'Pauta quincenal ferretería'),
    ('ad-seed-09', 'Clínica Dental Sucre', 'clinica-dental-sucre', 'zone-catia', 'Limpieza Dental + Diagnóstico Digital', 'Atención lunes a sábado con planes financiados sin recargo.', 'Pedir cita', 'SALUD', 'hero', '/ads/hero-mobile-seed.jpg', '/ads/hero-web-seed.jpg', 7, 40.00, 'paid', 76, 'salud-farmacia', 'Campaña odontología'),
    ('ad-seed-10', 'ElectroMóvil Catia', 'electromovil-catia', 'zone-catia', 'Cambio de Pantalla y Batería en 45 Minutos', 'Garantía escrita y forros protectores en Galería Sucre.', 'Reparar hoy', 'TÉCNICO', 'inline', '/ads/inline-ad-seed.jpg', '/ads/inline-ad-seed.jpg', 5, 20.00, 'paid', 74, 'tecnicos-reparacion', 'Banner inline técnicos'),
    ('ad-seed-11', 'Pollera Los Magallanes', 'pollera-los-magallanes', 'zone-catia', 'Combo 2 Pollos + Papas + Refresco 2L', 'Delivery sin costo cerca del Hospital de Los Magallanes.', 'Pedir combo', 'DELIVERY', 'both', '/ads/hero-web-seed.jpg', '/ads/hero-web-seed.jpg', 6, 32.00, 'paid', 72, 'comida', 'Pauta comida familiar'),
    ('ad-seed-12', 'Moda Urbana Gato Negro', 'moda-urbana-gato-negro', 'zone-catia', 'Zapatos y Jeans Importados con Cashea', 'Estrena hoy y paga en cuotas quincenales sin complicaciones.', 'Ver tienda', 'MODA', 'inline', '/ads/hero-mobile-seed.jpg', '/ads/inline-ad-seed.jpg', 6, 24.00, 'paid', 70, 'comercio-general', 'Banner moda inline'),
    ('ad-seed-13', 'Autolavado Brillo Express', 'autolavado-brillo-express', 'zone-catia', 'Lavado Motor + Tapicería + Pulitura', 'Promoción martes y miércoles en Casalta II con espera techada.', 'Reservar lavado', 'AUTO', 'inline', '/ads/inline-ad-seed.jpg', '/ads/inline-ad-seed.jpg', 5, 18.00, 'paid', 68, 'talleres', 'Promo autolavado'),
    ('ad-seed-14', 'Óptica Visión Catia', 'optica-vision-catia', 'zone-catia', 'Examen de la Vista Gratis por Compra de Montura', 'Cristales antirreflejo listos en 24 horas en el Bulevar.', 'Consultar', 'SALUD', 'hero', '/ads/hero-mobile-seed.jpg', '/ads/hero-web-seed.jpg', 6, 35.00, 'paid', 66, 'salud-farmacia', 'Hero salud visual'),
    ('ad-seed-15', 'Pizzería Don Sucre', 'pizzeria-don-sucre', 'zone-catia', 'Pizza Familiar Doble Queso + 6 Tequeños', 'Horno de piedra abierto hasta las 11PM viernes y sábado.', 'Ver promos', 'NOCHE', 'inline', '/ads/hero-web-seed.jpg', '/ads/hero-web-seed.jpg', 6, 26.00, 'paid', 64, 'comida', 'Pauta nocturna'),
    ('ad-seed-16', 'Studio Nails & Cejas Bella', 'studio-nails-y-cejas-bella', 'zone-catia', 'Manicure Semipermanente + Laminado de Cejas', 'A 2 cuadras del Metro Agua Salud. Pide tu cita directa.', 'Ver estilos', 'BELLEZA', 'inline', '/ads/hero-mobile-seed.jpg', '/ads/inline-ad-seed.jpg', 5, 19.00, 'paid', 62, 'barberias-estetica', 'Banner belleza inline'),
    ('ad-seed-17', 'Lubricantes Av. Sucre', 'lubricantes-av-sucre', 'zone-catia', 'Cambio de Aceite + Filtro Incluido', 'Aceites minerales y sintéticos originales con revisión gratis.', 'Cotizar aceite', 'MOTOR', 'inline', '/ads/inline-ad-seed.jpg', '/ads/inline-ad-seed.jpg', 5, 21.00, 'paid', 60, 'repuestos', 'Inline mantenimiento'),
    ('ad-seed-18', 'Papelería y Copias Metro', 'papeleria-y-copias-metro', 'zone-catia', 'Útiles Escolares, Plastificado y Planos', 'Descuentos por lista completa a metros de Pérez Bonalde.', 'Ver precios', 'ESCOLAR', 'inline', '/ads/inline-ad-seed.jpg', '/ads/inline-ad-seed.jpg', 5, 15.00, 'paid', 58, 'comercio-general', 'Inline escolar'),
    ('ad-seed-19', 'Gym Fuerza Catia', 'gym-fuerza-catia', 'zone-catia', 'Inscripción Gratis + 1era Semana de Prueba', 'Máquinas nuevas, aire acondicionado y coach personalizado.', 'Entrenar hoy', 'FITNESS', 'hero', '/ads/hero-mobile-seed.jpg', '/ads/hero-web-seed.jpg', 6, 30.00, 'courtesy', 56, 'otros', 'Cortesía lanzamiento'),
    ('ad-seed-20', 'Heladería Artesanal Parque Oeste', 'heladeria-artesanal-parque-oeste', 'zone-catia', 'Barquillas Dobles 2x1 Tardes de Catia', 'Frente al Parque Alí Primera. Sabores tropicales naturales.', 'Ir a probar', 'POSTRES', 'both', '/ads/hero-web-seed.jpg', '/ads/inline-ad-seed.jpg', 5, 22.00, 'paid', 55, 'comida', 'Cierre bloque semilla')
)
INSERT INTO public.publicidades (
  id, business_id, business_name, business_slug, zone_id, title, subtitle, cta_label, badge_label,
  placement, mobile_banner_url, web_banner_url, display_duration_sec, cost_usd,
  billing_status, priority_weight, target_category, notes
)
SELECT
  s.id,
  (SELECT b.id FROM public.businesses b WHERE b.slug = s.business_slug LIMIT 1),
  s.business_name,
  s.business_slug,
  s.zone_id,
  s.title,
  s.subtitle,
  s.cta_label,
  s.badge_label,
  s.placement,
  s.mobile_banner_url,
  s.web_banner_url,
  s.display_duration_sec,
  s.cost_usd,
  s.billing_status,
  s.priority_weight,
  s.target_category,
  s.notes
FROM seed_rows s
ON CONFLICT (id) DO NOTHING;

NOTIFY pgrst, 'reload schema';

COMMIT;
