-- Fecha y hora: 2026-12-02 15:43:46-04:00 (America/Caracas)
-- Migración: Sistema de Plantillas de Mensajería Programables, Bitácora del Navegador
-- y Cola de Envíos Diferidos (PC -> Móvil Uno por Uno).

BEGIN;

-- =========================================================================
-- 1. Tabla de Plantillas de Mensajería Programables (WhatsApp, Email y RRSS)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.message_templates (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email', 'instagram', 'tiktok', 'facebook', 'web_share')),
  direction TEXT NOT NULL CHECK (direction IN ('system_to_merchant', 'merchant_to_system', 'visitor_to_merchant', 'visitor_to_system', 'social_share')),
  subject_template TEXT DEFAULT NULL,
  body_template TEXT NOT NULL,
  default_recipient TEXT DEFAULT NULL,
  available_variables TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_message_templates_channel_direction
  ON public.message_templates (channel, direction);

-- =========================================================================
-- 2. Tabla de Bitácora de Todos los Intentos de Envío desde el Navegador
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.outbound_message_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email', 'instagram', 'tiktok', 'facebook', 'web_share')),
  direction TEXT NOT NULL CHECK (direction IN ('system_to_merchant', 'merchant_to_system', 'visitor_to_merchant', 'visitor_to_system', 'social_share')),
  recipient_target TEXT NOT NULL DEFAULT '',
  recipient_label TEXT DEFAULT NULL,
  business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,
  offer_id UUID REFERENCES public.offers(id) ON DELETE SET NULL,
  raw_business_id UUID REFERENCES public.raw_businesses(id) ON DELETE SET NULL,
  rendered_subject TEXT DEFAULT NULL,
  rendered_body TEXT NOT NULL,
  target_url TEXT NOT NULL DEFAULT '',
  source_context TEXT NOT NULL DEFAULT 'web',
  actor_role TEXT NOT NULL DEFAULT 'visitor' CHECK (actor_role IN ('visitor', 'merchant', 'super_admin', 'data_loader')),
  device_id TEXT NOT NULL DEFAULT 'unknown',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_outbound_logs_created_at
  ON public.outbound_message_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_outbound_logs_template_channel
  ON public.outbound_message_logs (template_key, channel, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_outbound_logs_business
  ON public.outbound_message_logs (business_id) WHERE business_id IS NOT NULL;

-- =========================================================================
-- 3. Tabla de Cola de Envíos Diferidos (PC -> Móvil Uno por Uno)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.outbound_message_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'whatsapp' CHECK (channel IN ('whatsapp')),
  recipient_phone TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  sector_label TEXT DEFAULT NULL,
  business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,
  offer_id UUID REFERENCES public.offers(id) ON DELETE SET NULL,
  raw_business_id UUID REFERENCES public.raw_businesses(id) ON DELETE SET NULL,
  rendered_body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'cancelled')),
  source_context TEXT NOT NULL DEFAULT 'admin',
  queued_by_role TEXT NOT NULL DEFAULT 'super_admin' CHECK (queued_by_role IN ('super_admin', 'data_loader')),
  queued_by_email TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_outbound_queue_status_created
  ON public.outbound_message_queue (status, created_at ASC);

-- =========================================================================
-- 4. Helper de Rol Admin Maestro + Políticas RLS
-- =========================================================================
CREATE OR REPLACE FUNCTION public.is_encatia_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_encatia_admin()
    AND COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'super_admin') <> 'data_loader';
$$;

ALTER TABLE public.message_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outbound_message_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outbound_message_queue ENABLE ROW LEVEL SECURITY;

-- Plantillas: lectura pública para renderizado; escritura exclusiva Administrador Maestro
DROP POLICY IF EXISTS message_templates_public_read ON public.message_templates;
CREATE POLICY message_templates_public_read ON public.message_templates
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS message_templates_super_admin_write ON public.message_templates;
CREATE POLICY message_templates_super_admin_write ON public.message_templates
  FOR ALL
  USING (public.is_encatia_super_admin())
  WITH CHECK (public.is_encatia_super_admin());

-- Bitácora: lectura exclusiva Administrador Maestro (escritura controlada vía RPC)
DROP POLICY IF EXISTS outbound_logs_super_admin_read ON public.outbound_message_logs;
CREATE POLICY outbound_logs_super_admin_read ON public.outbound_message_logs
  FOR SELECT
  USING (public.is_encatia_super_admin());

-- Cola de envíos: lectura y gestión por administradores (super_admin y data_loader)
DROP POLICY IF EXISTS outbound_queue_admin_all ON public.outbound_message_queue;
CREATE POLICY outbound_queue_admin_all ON public.outbound_message_queue
  FOR ALL
  USING (public.is_encatia_admin())
  WITH CHECK (public.is_encatia_admin());

-- =========================================================================
-- 5. RPC Atómico para Registrar Intentos de Envío desde Cualquier Navegador
-- =========================================================================
CREATE OR REPLACE FUNCTION public.log_outbound_message_rpc(
  p_template_key TEXT,
  p_channel TEXT,
  p_direction TEXT,
  p_recipient_target TEXT,
  p_recipient_label TEXT DEFAULT NULL,
  p_business_id UUID DEFAULT NULL,
  p_offer_id UUID DEFAULT NULL,
  p_raw_business_id UUID DEFAULT NULL,
  p_rendered_subject TEXT DEFAULT NULL,
  p_rendered_body TEXT DEFAULT '',
  p_target_url TEXT DEFAULT '',
  p_source_context TEXT DEFAULT 'web',
  p_actor_role TEXT DEFAULT 'visitor',
  p_device_id TEXT DEFAULT 'unknown'
)
RETURNS public.outbound_message_logs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.outbound_message_logs;
BEGIN
  IF length(trim(COALESCE(p_rendered_body, ''))) < 1 THEN
    RAISE EXCEPTION 'El cuerpo del mensaje a registrar no puede estar vacío.';
  END IF;

  INSERT INTO public.outbound_message_logs (
    template_key,
    channel,
    direction,
    recipient_target,
    recipient_label,
    business_id,
    offer_id,
    raw_business_id,
    rendered_subject,
    rendered_body,
    target_url,
    source_context,
    actor_role,
    device_id
  )
  VALUES (
    LEFT(trim(COALESCE(p_template_key, 'unknown')), 80),
    CASE WHEN p_channel IN ('whatsapp', 'email', 'instagram', 'tiktok', 'facebook', 'web_share') THEN p_channel ELSE 'whatsapp' END,
    CASE WHEN p_direction IN ('system_to_merchant', 'merchant_to_system', 'visitor_to_merchant', 'visitor_to_system', 'social_share') THEN p_direction ELSE 'visitor_to_system' END,
    LEFT(trim(COALESCE(p_recipient_target, '')), 180),
    NULLIF(LEFT(trim(COALESCE(p_recipient_label, '')), 180), ''),
    p_business_id,
    p_offer_id,
    p_raw_business_id,
    NULLIF(LEFT(trim(COALESCE(p_rendered_subject, '')), 240), ''),
    LEFT(trim(p_rendered_body), 5000),
    LEFT(trim(COALESCE(p_target_url, '')), 2000),
    LEFT(trim(COALESCE(p_source_context, 'web')), 120),
    CASE WHEN p_actor_role IN ('visitor', 'merchant', 'super_admin', 'data_loader') THEN p_actor_role ELSE 'visitor' END,
    LEFT(trim(COALESCE(p_device_id, 'unknown')), 120)
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

GRANT EXECUTE ON FUNCTION public.log_outbound_message_rpc(
  TEXT, TEXT, TEXT, TEXT, TEXT, UUID, UUID, UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT
) TO anon, authenticated, service_role;

-- =========================================================================
-- 6. Semilla Idempotente de las 21 Plantillas Oficiales
-- =========================================================================
INSERT INTO public.message_templates (
  key, name, description, channel, direction, subject_template, body_template, default_recipient, available_variables, is_active
) VALUES
(
  'scanner_prospect_approved',
  'Escáner Aprobado → Bienvenida + AIPOS + Referidos',
  'Se prepara o envía por WhatsApp al dueño cuando un pronóstico del escáner es aprobado y publicado en el directorio web.',
  'whatsapp',
  'system_to_merchant',
  NULL,
  E'🏆🔥 *¡FELICITACIONES, {{nombre_comercio}}!* 🚀✨\n\nTenemos el *HONOR* de hacerte parte oficial de *{{nombre_zona}} ({{dominio_hub}})*, el *Gran Directorio Comercial Sectorial #1 mejor posicionado* en Google y buscadores IA 📍🔝.\n\n💥 Por pertenecer a un sector tan popular, movido y buscado como *{{nombre_sector}}* ({{punto_referencia}}), queremos que exhibas tu vitrina aquí para que miles de clientes te localicen *MÁS RÁPIDO Y SIN INTERMEDIARIOS* 📲💸.\n\n🛍️ *¡Tu vitrina digital YA ESTÁ ACTIVA!*\n👉 *Mira tu local en vivo:* {{url_vitrina}}\n🔐 *Entra a editar fotos, horarios y ofertas:* {{url_mi_negocio}}\n📞 *Usuario WhatsApp:* {{telefono_comercio}}\n🔑 *Tu PIN de acceso:* *{{pin_acceso}}*\n\n⚡🧾 *¡FACTURA A VELOCIDAD EXTREMA CON AIPOS EXPRESS!*\nPor formar parte de nuestro directorio tienes *tarifa preferencial exclusiva* en *AIPOS Express*: factura en menos de 3 segundos, controla tu caja en Bs y USD al instante y dispara tus ventas sin perder dinero. ¡Respóndenos para activarlo HOY! 🚀💰\n\n🤝🔥 *¡INVITA A TUS AMIGOS COMERCIANTES Y DOMINA {{nombre_sector}}!*\n¿Tienes colegas o amigos con negocio que quieran vender más y aparecer en los primeros resultados? *¡Envíanos por aquí el número de teléfono y nombre de su negocio (o solo el nombre del negocio)!* y los sumamos gratis a la plataforma. ¡Crezcamos juntos! 🙌🇻🇪',
  NULL,
  ARRAY['nombre_comercio','nombre_sector','nombre_zona','dominio_hub','punto_referencia','url_vitrina','url_mi_negocio','telefono_comercio','pin_acceso'],
  TRUE
),
(
  'scanner_prospect_precontact',
  'Escáner → Primer Contacto Prospecto',
  'Mensaje rápido de WhatsApp para contactar a un comercio prospecto antes de publicarlo.',
  'whatsapp',
  'system_to_merchant',
  NULL,
  E'👋🚀 ¡Hola *{{nombre_comercio}}*! Te saludamos del equipo de *{{nombre_zona}} ({{dominio_hub}})*.\n\n📍 Vimos tu local en el popular sector *{{nombre_sector}}* ({{punto_referencia}}) y preparamos una vitrina digital destacada para que los vecinos y clientes te encuentren rápido.\n\n📲 ¿Nos confirmas si este es el WhatsApp oficial para activar tu ficha y enviarte tu acceso?',
  NULL,
  ARRAY['nombre_comercio','nombre_zona','dominio_hub','nombre_sector','punto_referencia'],
  TRUE
),
(
  'field_quick_register_welcome',
  'Alta Rápida en Calle → Bienvenida + PIN',
  'Mensaje enviado al dueño cuando un operador lo registra desde Alta Rápida en Calle.',
  'whatsapp',
  'system_to_merchant',
  NULL,
  E'🎉🏪 ¡Hola *{{nombre_comercio}}*! Tu negocio ya está EN VIVO en *{{nombre_zona}} ({{dominio_hub}})* en el sector *{{nombre_sector}}*.\n\n🛍️ *Tu vitrina pública:* {{url_vitrina}}\n🔐 *Panel Mi Negocio (para editar fotos, responder chats o subir ofertas):* {{url_mi_negocio}}\n📞 *Teléfono:* {{telefono_comercio}}\n🔑 *PIN rápido:* *{{pin_acceso}}*\n\n⚡ ¿Quieres facturar rápido y controlar tu caja en Bs/USD? Pregúntanos por *AIPOS Express* con tarifa preferencial de afiliado.',
  NULL,
  ARRAY['nombre_comercio','nombre_zona','dominio_hub','nombre_sector','url_vitrina','url_mi_negocio','telefono_comercio','pin_acceso'],
  TRUE
),
(
  'offer_approved_notify_merchant',
  'Moderación → Aviso de Publicación/Oferta Aprobada',
  'Se envía al comerciante cuando el administrador aprueba su oferta o activa un Boost Flash.',
  'whatsapp',
  'system_to_merchant',
  NULL,
  E'🔥✅ ¡Buenas noticias, *{{nombre_comercio}}*!\n\nTu publicación *"{{titulo_oferta}}"* (Cupón: *{{codigo_cupon}}*) acaba de ser *APROBADA* y ya brilla en la portada de *{{nombre_zona}} ({{dominio_hub}})* 🚀.\n\n👉 *Mírala y compártela ahora en tus estados:* {{url_vitrina}}\n📲 ¡Prepárate para recibir clientes!',
  NULL,
  ARRAY['nombre_comercio','titulo_oferta','codigo_cupon','nombre_zona','dominio_hub','url_vitrina'],
  TRUE
),
(
  'aipos_lead_admin_followup',
  'Admin → Seguimiento Solicitud AIPOS Express',
  'Mensaje de seguimiento desde Consola Admin a un negocio interesado en AIPOS Express.',
  'whatsapp',
  'system_to_merchant',
  NULL,
  E'👋⚡ Hola *{{nombre_contacto}}*, te escribimos del equipo *{{nombre_zona}} / AIPOS Express* por tu solicitud para *{{nombre_comercio}}*.\n\n🧾 Te activamos el sistema de facturación rápida en menos de 3 segundos con tarifa preferencial de aliado. ¿A qué hora podemos hacerte una demo de 5 minutos?',
  NULL,
  ARRAY['nombre_contacto','nombre_zona','nombre_comercio'],
  TRUE
),
(
  'merchant_pin_recovery_delivery',
  'Recuperación / Rotación de Clave PIN → WhatsApp',
  'Entrega el nuevo PIN de 4 dígitos al WhatsApp del comercio (desde Admin o recuperación en /mi-negocio).',
  'whatsapp',
  'system_to_merchant',
  NULL,
  E'🔐📲 *Recuperación de Acceso — {{nombre_zona}} ({{dominio_hub}})*\n\nHola *{{nombre_comercio}}*, aquí tienes tu clave PIN rápida actualizada para entrar a *Mi Negocio*:\n\n🔑 *Nuevo PIN:* *{{pin_acceso}}*\n📞 *Teléfono:* {{telefono_comercio}}\n👉 *Ingresa aquí:* {{url_mi_negocio}}\n\n⚠️ Por seguridad, no compartas este PIN con terceros.',
  NULL,
  ARRAY['nombre_zona','dominio_hub','nombre_comercio','pin_acceso','telefono_comercio','url_mi_negocio'],
  TRUE
),
(
  'merchant_pin_recovery_request',
  'Comerciante → Solicitar Recuperación de Clave al Sistema',
  'Permite al comerciante pedir asistencia o recuperación de su clave PIN al equipo de soporte por WhatsApp.',
  'whatsapp',
  'merchant_to_system',
  NULL,
  E'🔑🆘 Hola Soporte *{{nombre_zona}} ({{dominio_hub}})*, necesito recuperar el acceso / clave PIN de mi comercio.\n\n🏪 *Negocio:* {{nombre_comercio}}\n📞 *WhatsApp registrado:* {{telefono_comercio}}\n\nPor favor ayúdenme a restablecer mi PIN rápido para entrar a Mi Negocio.',
  '584143662876',
  ARRAY['nombre_zona','dominio_hub','nombre_comercio','telefono_comercio'],
  TRUE
),
(
  'merchant_business_created_to_system',
  'Registro de Vitrina (/publicar) → Mensaje al Sistema',
  'Cuando un usuario crea la publicación de su comercio en /publicar, notifica al sistema y envía su comprobante.',
  'whatsapp',
  'merchant_to_system',
  NULL,
  E'🏪🚀 ¡Hola equipo *{{nombre_zona}} ({{dominio_hub}})*! Acabo de publicar mi negocio en la plataforma y quiero confirmar su activación:\n\n🏷️ *Comercio:* {{nombre_comercio}}\n📍 *Sector:* {{nombre_sector}}\n💼 *Plan elegido:* {{plan_comercial}} ({{ciclo_plan}})\n🔗 *Vitrina:* {{url_vitrina}}\n\nAdjunto mi comprobante / datos para verificación rápida. ¡Gracias! 🙌',
  '584143662876',
  ARRAY['nombre_zona','dominio_hub','nombre_comercio','nombre_sector','plan_comercial','ciclo_plan','url_vitrina'],
  TRUE
),
(
  'merchant_offer_created_to_system',
  'Nueva Publicación / Oferta → Mensaje al Sistema',
  'Cuando el usuario crea una publicación/oferta en Mi Negocio, permite avisar al sistema por WhatsApp para aprobación inmediata o Boost.',
  'whatsapp',
  'merchant_to_system',
  NULL,
  E'🔥📣 ¡Hola equipo *{{nombre_zona}} ({{dominio_hub}})*! Acabo de crear una nueva publicación en el sistema:\n\n🏪 *Comercio:* {{nombre_comercio}}\n📍 *Sector:* {{nombre_sector}}\n🎯 *Publicación:* "{{titulo_oferta}}"\n🎟️ *Cupón:* {{codigo_cupon}}\n🔗 *Mi vitrina:* {{url_vitrina}}\n\nPor favor revísenla para aprobarla y publicarla en portada (o indíquenme opciones de Boost Flash). 🚀',
  '584143662876',
  ARRAY['nombre_zona','dominio_hub','nombre_comercio','nombre_sector','titulo_oferta','codigo_cupon','url_vitrina'],
  TRUE
),
(
  'merchant_vip_boost_request',
  'Comerciante → Solicitud de Plan VIP / Boost Flash',
  'Botón desde /mi-negocio para activar Plan VIP o Boost Flash 24h/72h con ventas.',
  'whatsapp',
  'merchant_to_system',
  NULL,
  E'👑🔥 Hola equipo *{{nombre_zona}} ({{dominio_hub}})*, soy *{{nombre_comercio}}* ({{nombre_sector}}) y quiero activar un *Boost Flash* o subir a *Plan VIP* para aparecer de primero en portada. 🚀',
  '584143662876',
  ARRAY['nombre_zona','dominio_hub','nombre_comercio','nombre_sector'],
  TRUE
),
(
  'visitor_to_business_whatsapp',
  'Cliente → WhatsApp Directo al Comercio',
  'Cuando un comprador pulsa Escribir por WhatsApp desde la ficha pública verificada del negocio.',
  'whatsapp',
  'visitor_to_merchant',
  NULL,
  E'👋 ¡Hola *{{nombre_comercio}}*! Te vi en *{{nombre_zona}} ({{dominio_hub}})* en el sector *{{nombre_sector}}* y quiero consultar por tus productos y servicios. 📲',
  NULL,
  ARRAY['nombre_comercio','nombre_zona','dominio_hub','nombre_sector'],
  TRUE
),
(
  'visitor_to_business_chat_offer',
  'Cliente → Chat / Canje de Oferta por WhatsApp',
  'Cuando un comprador salta del Chat Híbrido hacia el WhatsApp del comercio con o sin oferta seleccionada.',
  'whatsapp',
  'visitor_to_merchant',
  NULL,
  E'🔥👋 ¡Hola *{{nombre_comercio}}*! Te vi en *{{nombre_zona}} ({{dominio_hub}})* y me interesa tu publicación *"{{titulo_oferta}}"* (Código: *{{codigo_cupon}}*). ¿Me das más información?',
  NULL,
  ARRAY['nombre_comercio','nombre_zona','dominio_hub','titulo_oferta','codigo_cupon'],
  TRUE
),
(
  'claim_business_to_support',
  'Reclamar Comercio → Soporte del Sistema',
  'Cuando un propietario pulsa Reclamar comercio en una tarjeta o ficha de negocio.',
  'whatsapp',
  'merchant_to_system',
  NULL,
  E'🛡️🏪 Hola Soporte *{{nombre_zona}} ({{dominio_hub}})*, soy el propietario/encargado de *"{{nombre_comercio}}"* ({{url_vitrina}}) y deseo reclamar, verificar y administrar la ficha oficial de mi comercio.',
  '584143662876',
  ARRAY['nombre_zona','dominio_hub','nombre_comercio','url_vitrina'],
  TRUE
),
(
  'aipos_lead_to_sales',
  'Modal AIPOS Express → Solicitud a Ventas',
  'Mensaje directo por WhatsApp tras registrar una solicitud de AIPOS Express.',
  'whatsapp',
  'merchant_to_system',
  NULL,
  E'🧾⚡ ¡Hola equipo dPana / *{{nombre_zona}}*! Soy *{{nombre_contacto}}* de *{{nombre_comercio}}* ({{nombre_sector}}) y quiero activar *AIPOS Express* con la tarifa preferencial de aliado. 🚀',
  '584143662876',
  ARRAY['nombre_zona','nombre_contacto','nombre_comercio','nombre_sector'],
  TRUE
),
(
  'footer_general_support_whatsapp',
  'Footer → Soporte Oficial WhatsApp',
  'Enlace de Soporte Técnico y Comercial en el pie de página global.',
  'whatsapp',
  'visitor_to_system',
  NULL,
  E'👋 Hola Soporte *{{nombre_zona}} ({{dominio_hub}})*, necesito ayuda con el directorio comercial.',
  '584143662876',
  ARRAY['nombre_zona','dominio_hub'],
  TRUE
),
(
  'footer_sales_email',
  'Footer → Correo Comercial (ventas@esmasbarato.com)',
  'Plantilla de asunto y cuerpo pre-cargado al pulsar el correo oficial en el pie de página.',
  'email',
  'visitor_to_system',
  'Consulta comercial / Alianzas en {{nombre_zona}} ({{dominio_hub}})',
  E'Hola equipo de {{dominio_hub}},\n\nLes escribo desde {{nombre_zona}} para consultar sobre registro de comercios, planes destacados o activación de AIPOS Express.\n\nNombre / Comercio: {{nombre_contacto}}\nTeléfono WhatsApp: {{telefono_comercio}}\nMensaje:',
  'ventas@esmasbarato.com',
  ARRAY['nombre_zona','dominio_hub','nombre_contacto','telefono_comercio'],
  TRUE
),
(
  'share_site_with_users',
  'Compartir Sitio Web con Otros Usuarios',
  'Plantilla viral para recomendar el portal / directorio hiperlocal con vecinos, amigos y otros comerciantes.',
  'whatsapp',
  'social_share',
  NULL,
  E'📍🔥 *¡Mira este directorio comercial brutal en {{nombre_zona}}!* 🚀\n\nEn *{{dominio_hub}}* consigues al instante talleres, tiendas, repuestos, barberías, comida y *ofertas calientes 2x1 HOY* en *{{nombre_sector}}* con ubicación exacta y WhatsApp directo sin intermediarios 📲💸.\n\n👉 *Explóralo aquí:* {{url_sitio}}\n\n🏪 *¿Tienes un negocio?* ¡Publica tu vitrina y haz que todo el sector te encuentre más rápido! 🙌✨',
  NULL,
  ARRAY['nombre_zona','dominio_hub','nombre_sector','url_sitio'],
  TRUE
),
(
  'share_publication_instagram',
  'Compartir Publicación en Instagram',
  'Copy optimizado con emoticones, hashtags locales y enlace UTM para copiar y pegar en Historias, Reels o Bio de Instagram.',
  'instagram',
  'social_share',
  NULL,
  E'🔥✨ ¡ATENCIÓN {{nombre_zona}}! ✨🔥\n\nYa estamos en vivo en el directorio #1 de *{{nombre_sector}}* 📍🚀\n👉 *{{nombre_comercio}}* — {{titulo_oferta}}\n🎟️ Código/Cupón: {{codigo_cupon}}\n\n📲 Encuéntranos súper rápido, mira nuestro catálogo, horarios y escríbenos directo aquí:\n🔗 {{url_publicacion}}\n\n#{{hashtag_zona}} #{{hashtag_sector}} #esmasbarato #ofertasvenezuela #comerciolocal',
  NULL,
  ARRAY['nombre_zona','nombre_sector','nombre_comercio','titulo_oferta','codigo_cupon','url_publicacion','hashtag_zona','hashtag_sector'],
  TRUE
),
(
  'share_publication_tiktok',
  'Compartir Publicación en TikTok',
  'Gancho viral corto para descripción de video / TikTok con hashtags locales y enlace rastreable.',
  'tiktok',
  'social_share',
  NULL,
  E'🚨 ¡Si estás por {{nombre_sector}} ({{nombre_zona}}), NO TE PIERDAS ESTO! 🔥👇\n\nEn *{{nombre_comercio}}* activamos: *{{titulo_oferta}}* 💥📲\n\n📍 Ubícanos rapidito, mira promociones y contáctanos en 1 clic aquí: {{url_publicacion}} 🚀\n\n#{{hashtag_zona}} #{{hashtag_sector}} #caracas #esmasbarato #emprendedoresvenezuela',
  NULL,
  ARRAY['nombre_sector','nombre_zona','nombre_comercio','titulo_oferta','url_publicacion','hashtag_zona','hashtag_sector'],
  TRUE
),
(
  'share_publication_facebook',
  'Compartir Publicación en Facebook',
  'Texto comercial con enlace directo para compartir ficha u oferta en Facebook (Grupos, Marketplace o Biografía).',
  'facebook',
  'social_share',
  NULL,
  E'📣🔥 *¡Disponible en {{nombre_sector}}, {{nombre_zona}}!* 📍\n\nVisita la vitrina oficial de *{{nombre_comercio}}*: *{{titulo_oferta}}* 🛍️✨.\n📲 Ubicación exacta, horarios, reseñas y chat directo sin rodeos:\n👉 {{url_publicacion}}\n\n¡Comparte con tus vecinos de {{nombre_zona}}! 🙌',
  NULL,
  ARRAY['nombre_sector','nombre_zona','nombre_comercio','titulo_oferta','url_publicacion'],
  TRUE
),
(
  'share_publication_whatsapp',
  'Compartir Publicación en Estados / Grupos WhatsApp',
  'Mensaje listo para reenviar una vitrina o promoción en grupos vecinales y estados de WhatsApp.',
  'whatsapp',
  'social_share',
  NULL,
  E'🔥📲 *¡Mira esta promo en {{nombre_sector}} ({{nombre_zona}})!*\n\n🏪 *{{nombre_comercio}}* presenta: *{{titulo_oferta}}*\n🎟️ Cupón: *{{codigo_cupon}}*\n📍 Mira la ubicación, fotos y escríbeles directo aquí:\n👉 {{url_publicacion}}',
  NULL,
  ARRAY['nombre_sector','nombre_zona','nombre_comercio','titulo_oferta','codigo_cupon','url_publicacion'],
  TRUE
)
ON CONFLICT (key) DO NOTHING;

NOTIFY pgrst, 'reload schema';

COMMIT;
