-- Fecha y hora: 2026-12-02 20:11:00-04:00 (America/Caracas)
-- Corrige la codificación UTF-8 (acentos y emoticones) de las 4 plantillas actualizadas en 20261202193525.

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
  updated_at = now()
WHERE key = 'scanner_prospect_approved';

UPDATE public.message_templates
SET
  body_template = $tpl$🎉🏪 ¡Hola *{{nombre_comercio}}*! Tu negocio ya está EN VIVO en *{{dominio_zona}}* en el sector *{{nombre_sector}}*.

🛍️ *Tu vitrina pública:* {{url_vitrina}}
🔐 *Panel Mi Negocio (para editar fotos, responder chats o subir ofertas):* {{url_mi_negocio}}
📞 *Teléfono:* {{telefono_comercio}}
🔑 *PIN rápido:* *{{pin_acceso}}*

⚡ ¿Quieres facturar rápido y controlar tu caja en Bs/USD? Pregúntanos por *AIPOS Express* con tarifa preferencial de afiliado.
🎬 *Mira el demo aquí:* {{url_demo_aipos}}$tpl$,
  updated_at = now()
WHERE key = 'field_quick_register_welcome';

UPDATE public.message_templates
SET
  body_template = $tpl$👋⚡ Hola *{{nombre_contacto}}*, te escribimos del equipo *{{dominio_zona}} / AIPOS Express* por tu solicitud para *{{nombre_comercio}}*.

🧾 Te activamos el sistema de facturación rápida en menos de 3 segundos con tarifa preferencial de aliado. ¿A qué hora podemos hacerte una demo de 5 minutos?
🎬 *Mira el demo aquí:* {{url_demo_aipos}}$tpl$,
  updated_at = now()
WHERE key = 'aipos_lead_admin_followup';

UPDATE public.message_templates
SET
  body_template = $tpl$🧾⚡ ¡Hola equipo dPana / *{{dominio_zona}}*! Soy *{{nombre_contacto}}* de *{{nombre_comercio}}* ({{nombre_sector}}) y quiero activar *AIPOS Express* con la tarifa preferencial de aliado. 🚀
🎬 *Demo revisado:* {{url_demo_aipos}}$tpl$,
  updated_at = now()
WHERE key = 'aipos_lead_to_sales';

NOTIFY pgrst, 'reload schema';
