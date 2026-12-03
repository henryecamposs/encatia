-- Fecha y hora: 2026-12-02 19:35:25-04:00 (America/Caracas)
-- Spec 12: Metadata de aceptación de términos en businesses + RPC idempotente + plantillas con {{dominio_zona}} y {{url_demo_aipos}}

ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_businesses_terms_accepted
  ON public.businesses ((metadata->'terms_acceptance'->>'accepted_at'))
  WHERE (metadata->'terms_acceptance'->>'accepted_at') IS NOT NULL;

CREATE OR REPLACE FUNCTION public.accept_business_terms_rpc(
  p_business_id uuid,
  p_terms_version text,
  p_terms_snapshot jsonb DEFAULT '[]'::jsonb,
  p_terms_url text DEFAULT 'https://esmasbarato.com/terminos',
  p_device_id text DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_meta jsonb;
  v_existing_acceptance jsonb;
  v_acceptance jsonb;
BEGIN
  SELECT metadata
  INTO v_existing_meta
  FROM public.businesses
  WHERE id = p_business_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Comercio no encontrado: %', p_business_id;
  END IF;

  v_existing_acceptance := COALESCE(v_existing_meta, '{}'::jsonb)->'terms_acceptance';

  IF v_existing_acceptance IS NOT NULL
     AND COALESCE(v_existing_acceptance->>'accepted_at', '') <> '' THEN
    RETURN v_existing_acceptance;
  END IF;

  v_acceptance := jsonb_build_object(
    'accepted', true,
    'accepted_at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'accepted_at_caracas', to_char(now() AT TIME ZONE 'America/Caracas', 'YYYY-MM-DD HH24:MI:SS-04:00'),
    'terms_version', COALESCE(NULLIF(trim(p_terms_version), ''), '2026-11'),
    'terms_url', COALESCE(NULLIF(trim(p_terms_url), ''), 'https://esmasbarato.com/terminos'),
    'terms_snapshot', COALESCE(p_terms_snapshot, '[]'::jsonb),
    'device_id', p_device_id,
    'user_agent', p_user_agent,
    'source', 'whatsapp_link'
  );

  UPDATE public.businesses
  SET
    metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object('terms_acceptance', v_acceptance),
    updated_at = now()
  WHERE id = p_business_id;

  RETURN v_acceptance;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_business_terms_rpc(uuid, text, jsonb, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_business_terms_rpc(uuid, text, jsonb, text, text, text) TO anon, authenticated;

-- Actualizar plantillas con {{dominio_zona}} y {{url_demo_aipos}} (sin duplicar si ya tienen {{url_demo_aipos}})
UPDATE public.message_templates
SET
  body_template = $tpl$🏆🔥 *¡FELICITACIONES, {{nombre_comercio}}!* 🚀✨

Tenemos el *HONOR* de hacerte parte oficial de *{{dominio_zona}}*, el *Gran Directorio Comercial Sectorial #1 mejor posicionado* en Google y buscadores IA 📍🔝.

💥 Por pertenecer a un sector tan popular, movido y buscado como *{{nombre_sector}}* ({{punto_referencia}}), queremos que exhibas tu vitrina aquí para que miles de clientes te localicen *MÁS RÁPIDO Y SIN INTERMEDIARIOS* 📲💸.

🛍️ *¡Tu vitrina digital YA ESTÁ ACTIVA!*
👉 *Mira tu local en vivo:* {{url_vitrina}}
🔐 *Entra a editar fotos, horarios y ofertas:* {{url_mi_negocio}}
📞 *Usuario WhatsApp:* {{telefono_comercio}}
🔑 *Tu PIN de acceso:* *{{pin_acceso}}*

⚡🧾 *¡FACTURA A VELOCIDAD EXTREMA CON AIPOS EXPRESS!*
Por formar parte de nuestro directorio tienes *tarifa preferencial exclusiva* en *AIPOS Express*: factura en menos de 3 segundos, controla tu caja en Bs y USD al instante y dispara tus ventas sin perder dinero. ¡Respóndenos para activarlo HOY! 🚀💰
🎬 *Mira el demo aquí:* {{url_demo_aipos}}

🤝🔥 *¡INVITA A TUS AMIGOS COMERCIANTES Y DOMINA {{nombre_sector}}!*
¿Tienes colegas o amigos con negocio que quieran vender más y aparecer en los primeros resultados? *¡Envíanos por aquí el número de teléfono y nombre de su negocio (o solo el nombre del negocio)!* y los sumamos gratis a la plataforma. ¡Crezcamos juntos! 🙌🇻🇪$tpl$,
  available_variables = ARRAY['nombre_comercio','nombre_sector','nombre_zona','dominio_zona','dominio_hub','punto_referencia','url_vitrina','url_mi_negocio','telefono_comercio','pin_acceso','url_demo_aipos']::text[],
  updated_at = now()
WHERE key = 'scanner_prospect_approved' AND body_template NOT LIKE '%{{url_demo_aipos}}%';

UPDATE public.message_templates
SET
  body_template = $tpl$🎉🏪 ¡Hola *{{nombre_comercio}}*! Tu negocio ya está EN VIVO en *{{dominio_zona}}* en el sector *{{nombre_sector}}*.

🛍️ *Tu vitrina pública:* {{url_vitrina}}
🔐 *Panel Mi Negocio (para editar fotos, responder chats o subir ofertas):* {{url_mi_negocio}}
📞 *Teléfono:* {{telefono_comercio}}
🔑 *PIN rápido:* *{{pin_acceso}}*

⚡ ¿Quieres facturar rápido y controlar tu caja en Bs/USD? Pregúntanos por *AIPOS Express* con tarifa preferencial de afiliado.
🎬 *Mira el demo aquí:* {{url_demo_aipos}}$tpl$,
  available_variables = ARRAY['nombre_comercio','nombre_zona','dominio_zona','dominio_hub','nombre_sector','url_vitrina','url_mi_negocio','telefono_comercio','pin_acceso','url_demo_aipos']::text[],
  updated_at = now()
WHERE key = 'field_quick_register_welcome' AND body_template NOT LIKE '%{{url_demo_aipos}}%';

UPDATE public.message_templates
SET
  body_template = $tpl$👋⚡ Hola *{{nombre_contacto}}*, te escribimos del equipo *{{dominio_zona}} / AIPOS Express* por tu solicitud para *{{nombre_comercio}}*.

🧾 Te activamos el sistema de facturación rápida en menos de 3 segundos con tarifa preferencial de aliado. ¿A qué hora podemos hacerte una demo de 5 minutos?
🎬 *Mira el demo aquí:* {{url_demo_aipos}}$tpl$,
  available_variables = ARRAY['nombre_contacto','nombre_zona','dominio_zona','nombre_comercio','url_demo_aipos']::text[],
  updated_at = now()
WHERE key = 'aipos_lead_admin_followup' AND body_template NOT LIKE '%{{url_demo_aipos}}%';

UPDATE public.message_templates
SET
  body_template = $tpl$🧾⚡ ¡Hola equipo dPana / *{{dominio_zona}}*! Soy *{{nombre_contacto}}* de *{{nombre_comercio}}* ({{nombre_sector}}) y quiero activar *AIPOS Express* con la tarifa preferencial de aliado. 🚀
🎬 *Demo revisado:* {{url_demo_aipos}}$tpl$,
  available_variables = ARRAY['nombre_zona','dominio_zona','nombre_contacto','nombre_comercio','nombre_sector','url_demo_aipos']::text[],
  updated_at = now()
WHERE key = 'aipos_lead_to_sales' AND body_template NOT LIKE '%{{url_demo_aipos}}%';

UPDATE public.message_templates
SET
  body_template = replace(
    replace(body_template, '*{{nombre_zona}} ({{dominio_hub}})*', '*{{dominio_zona}}*'),
    '{{nombre_zona}} ({{dominio_hub}})',
    '{{dominio_zona}}'
  ),
  available_variables = CASE
    WHEN NOT ('dominio_zona' = ANY(available_variables))
    THEN array_append(available_variables, 'dominio_zona')
    ELSE available_variables
  END,
  updated_at = now()
WHERE body_template LIKE '%{{nombre_zona}} ({{dominio_hub}})%';

NOTIFY pgrst, 'reload schema';
