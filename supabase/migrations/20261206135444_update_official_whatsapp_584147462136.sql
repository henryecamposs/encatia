-- Fecha y hora: 2026-12-06 13:54:44-04:00 (America/Caracas)
-- Spec 19: Actualización del número oficial de verificaciones y mensajería web a +58 4147462136 (584147462136 / 0414-7462136)

BEGIN;

-- 1. Actualizar destinatario por defecto en plantillas del sistema que usaban el número anterior
UPDATE public.message_templates
SET
  default_recipient = '584147462136',
  updated_at = NOW()
WHERE default_recipient IN ('584143662876', '+584143662876', '04143662876', '0414-3662876');

-- 2. Reemplazar en el cuerpo de plantillas cualquier mención literal del número anterior
UPDATE public.message_templates
SET
  body_template = replace(
    replace(body_template, '584143662876', '584147462136'),
    '0414-3662876',
    '0414-7462136'
  ),
  updated_at = NOW()
WHERE body_template LIKE '%584143662876%' OR body_template LIKE '%0414-3662876%';

-- 3. Actualizar teléfono de contacto/Pago Móvil del Hub en zonas que conservaban el anterior
UPDATE public.zones
SET
  payment_info = jsonb_set(payment_info, '{pago_movil_phone}', '"0414-7462136"'::jsonb),
  updated_at = NOW()
WHERE payment_info->>'pago_movil_phone' IN ('0414-3662876', '584143662876', '+584147462136');

NOTIFY pgrst, 'reload schema';

COMMIT;
