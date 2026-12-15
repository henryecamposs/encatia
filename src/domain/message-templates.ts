// Fecha y hora: 2026-12-02 15:44:15-04:00 (America/Caracas)
import { AIPOS_EXPRESS_DEMO_URL, ENCATIA_SALES_WHATSAPP } from './constants';
import { buildWhatsAppUrl, normalizeVenezuelanPhone } from './offer-ranking';
import type {
  MessageChannel,
  MessageDirection,
  MessageTemplate,
  MessageTemplateKey,
  ZoneConfig,
} from './types';

export const OFFICIAL_SALES_EMAIL = 'ventas@esmasbarato.com';

export const MESSAGE_CHANNEL_LABELS: Record<MessageChannel, string> = {
  whatsapp: 'WhatsApp',
  email: 'Correo Email',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  facebook: 'Facebook',
  web_share: 'Compartir Web',
};

export const MESSAGE_DIRECTION_LABELS: Record<MessageDirection, string> = {
  system_to_merchant: 'Sistema → Comercio',
  merchant_to_system: 'Comercio → Sistema',
  visitor_to_merchant: 'Cliente → Comercio',
  visitor_to_system: 'Usuario → Sistema',
  social_share: 'Difusión / Redes',
};

export const MESSAGE_VARIABLE_DESCRIPTIONS: Record<string, string> = {
  nombre_comercio: 'Nombre oficial del negocio',
  nombre_sector: 'Sector comercial donde está ubicado (ej. Pérez Bonalde)',
  nombre_zona: 'Nombre de la zona o portal (ej. enCatia)',
  dominio_zona: 'Dominio corrido de la zona del negocio (ej. encatia.esmasbarato.com)',
  dominio_hub: 'Dominio activo (ej. esmasbarato.com)',
  url_demo_aipos: 'Enlace oficial al demo de AIPOS Express (https://aipossuite.com/aipos-express)',
  punto_referencia: 'Punto de referencia cercano',
  url_vitrina: 'Enlace público a la vitrina del comercio',
  url_mi_negocio: 'Enlace al panel de gestión /mi-negocio',
  pin_acceso: 'PIN numérico rápido de 4 dígitos',
  telefono_comercio: 'WhatsApp del comercio',
  telefono_soporte: 'WhatsApp oficial de soporte/ventas del sistema',
  titulo_oferta: 'Título de la publicación / oferta',
  codigo_cupon: 'Código promocional generado (ej. ENCATIA-2X1B)',
  nombre_contacto: 'Nombre del visitante, dueño o encargado',
  plan_comercial: 'Plan contratado (Gratis, Comercio, VIP)',
  ciclo_plan: 'Ciclo de facturación (Mensual o Anual)',
  url_sitio: 'URL pública del directorio / portal a compartir',
  url_publicacion: 'URL pública de la ficha u oferta con UTM',
  hashtag_zona: 'Hashtag de zona sin espacios (ej. enCatia)',
  hashtag_sector: 'Hashtag de sector sin espacios (ej. PerezBonalde)',
  correo_ventas: 'Correo comercial del sistema (ventas@esmasbarato.com)',
};

const SEED_UPDATED_AT = '2026-12-02T15:44:15-04:00';

export const DEFAULT_MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    key: 'scanner_prospect_approved',
    name: 'Escáner Aprobado → Bienvenida + AIPOS + Referidos',
    description:
      'Se prepara o envía por WhatsApp al dueño cuando un pronóstico del escáner es aprobado y publicado en el directorio web.',
    channel: 'whatsapp',
    direction: 'system_to_merchant',
    body_template: `🏆🔥 *¡FELICITACIONES, {{nombre_comercio}}!* 🚀✨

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
¿Tienes colegas o amigos con negocio que quieran vender más y aparecer en los primeros resultados? *¡Envíanos por aquí el número de teléfono y nombre de su negocio (o solo el nombre del negocio)!* y los sumamos gratis a la plataforma. ¡Crezcamos juntos! 🙌🇻🇪`,
    available_variables: [
      'nombre_comercio',
      'nombre_sector',
      'nombre_zona',
      'dominio_zona',
      'dominio_hub',
      'punto_referencia',
      'url_vitrina',
      'url_mi_negocio',
      'telefono_comercio',
      'pin_acceso',
      'url_demo_aipos',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'scanner_prospect_precontact',
    name: 'Escáner → Primer Contacto Prospecto',
    description:
      'Mensaje rápido de WhatsApp para contactar a un comercio prospecto antes de publicarlo.',
    channel: 'whatsapp',
    direction: 'system_to_merchant',
    body_template: `👋🚀 ¡Hola *{{nombre_comercio}}*! Te saludamos del equipo de *{{dominio_zona}}*.\n\n📍 Vimos tu local en el popular sector *{{nombre_sector}}* ({{punto_referencia}}) y preparamos una vitrina digital destacada para que los vecinos y clientes te encuentren rápido.\n\n📲 ¿Nos confirmas si este es el WhatsApp oficial para activar tu ficha y enviarte tu acceso?`,
    available_variables: [
      'nombre_comercio',
      'nombre_zona',
      'dominio_zona',
      'dominio_hub',
      'nombre_sector',
      'punto_referencia',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'field_quick_register_welcome',
    name: 'Alta Rápida en Calle → Bienvenida + PIN',
    description:
      'Mensaje enviado al dueño cuando un operador lo registra desde Alta Rápida en Calle.',
    channel: 'whatsapp',
    direction: 'system_to_merchant',
    body_template: `🎉🏪 ¡Hola *{{nombre_comercio}}*! Tu negocio ya está EN VIVO en *{{dominio_zona}}* en el sector *{{nombre_sector}}*.\n\n🛍️ *Tu vitrina pública:* {{url_vitrina}}\n🔐 *Panel Mi Negocio (para editar fotos, responder chats o subir ofertas):* {{url_mi_negocio}}\n📞 *Teléfono:* {{telefono_comercio}}\n🔑 *PIN rápido:* *{{pin_acceso}}*\n\n⚡ ¿Quieres facturar rápido y controlar tu caja en Bs/USD? Pregúntanos por *AIPOS Express* con tarifa preferencial de afiliado.\n🎬 *Mira el demo aquí:* {{url_demo_aipos}}`,
    available_variables: [
      'nombre_comercio',
      'nombre_zona',
      'dominio_zona',
      'dominio_hub',
      'nombre_sector',
      'url_vitrina',
      'url_mi_negocio',
      'telefono_comercio',
      'pin_acceso',
      'url_demo_aipos',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'offer_approved_notify_merchant',
    name: 'Moderación → Aviso de Publicación/Oferta Aprobada',
    description:
      'Se envía al comerciante cuando el administrador aprueba su oferta o activa un Boost Flash.',
    channel: 'whatsapp',
    direction: 'system_to_merchant',
    body_template: `🔥✅ ¡Buenas noticias, *{{nombre_comercio}}*!\n\nTu publicación *"{{titulo_oferta}}"* (Cupón: *{{codigo_cupon}}*) acaba de ser *APROBADA* y ya brilla en la portada de *{{dominio_zona}}* 🚀.\n\n👉 *Mírala y compártela ahora en tus estados:* {{url_vitrina}}\n📲 ¡Prepárate para recibir clientes!`,
    available_variables: [
      'nombre_comercio',
      'titulo_oferta',
      'codigo_cupon',
      'nombre_zona',
      'dominio_zona',
      'dominio_hub',
      'url_vitrina',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'aipos_lead_admin_followup',
    name: 'Admin → Seguimiento Solicitud AIPOS Express',
    description:
      'Mensaje de seguimiento desde Consola Admin a un negocio interesado en AIPOS Express.',
    channel: 'whatsapp',
    direction: 'system_to_merchant',
    body_template: `👋⚡ Hola *{{nombre_contacto}}*, te escribimos del equipo *{{dominio_zona}} / AIPOS Express* por tu solicitud para *{{nombre_comercio}}*.\n\n🧾 Te activamos el sistema de facturación rápida en menos de 3 segundos con tarifa preferencial de aliado. ¿A qué hora podemos hacerte una demo de 5 minutos?\n🎬 *Mira el demo aquí:* {{url_demo_aipos}}`,
    available_variables: [
      'nombre_contacto',
      'nombre_zona',
      'dominio_zona',
      'nombre_comercio',
      'url_demo_aipos',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'merchant_pin_recovery_delivery',
    name: 'Recuperación / Rotación de Clave PIN → WhatsApp',
    description:
      'Entrega el nuevo PIN de 4 dígitos al WhatsApp del comercio (desde Admin o recuperación en /mi-negocio).',
    channel: 'whatsapp',
    direction: 'system_to_merchant',
    body_template: `🔐📲 *Recuperación de Acceso — {{dominio_zona}}*\n\nHola *{{nombre_comercio}}*, aquí tienes tu clave PIN rápida actualizada para entrar a *Mi Negocio*:\n\n🔑 *Nuevo PIN:* *{{pin_acceso}}*\n📞 *Teléfono:* {{telefono_comercio}}\n👉 *Ingresa aquí:* {{url_mi_negocio}}\n\n⚠️ Por seguridad, no compartas este PIN con terceros.`,
    available_variables: [
      'nombre_zona',
      'dominio_zona',
      'dominio_hub',
      'nombre_comercio',
      'pin_acceso',
      'telefono_comercio',
      'url_mi_negocio',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'merchant_pin_recovery_request',
    name: 'Comerciante → Solicitar Recuperación de Clave al Sistema',
    description:
      'Permite al comerciante pedir asistencia o recuperación de su clave PIN al equipo de soporte por WhatsApp.',
    channel: 'whatsapp',
    direction: 'merchant_to_system',
    default_recipient: ENCATIA_SALES_WHATSAPP,
    body_template: `🔑🆘 Hola Soporte *{{dominio_zona}}*, necesito recuperar el acceso / clave PIN de mi comercio.\n\n🏪 *Negocio:* {{nombre_comercio}}\n📞 *WhatsApp registrado:* {{telefono_comercio}}\n\nPor favor ayúdenme a restablecer mi PIN rápido para entrar a Mi Negocio.`,
    available_variables: [
      'nombre_zona',
      'dominio_zona',
      'dominio_hub',
      'nombre_comercio',
      'telefono_comercio',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'merchant_business_created_to_system',
    name: 'Registro de Vitrina (/publicar) → Mensaje al Sistema',
    description:
      'Cuando un usuario crea la publicación de su comercio en /publicar, notifica al sistema y envía su comprobante.',
    channel: 'whatsapp',
    direction: 'merchant_to_system',
    default_recipient: ENCATIA_SALES_WHATSAPP,
    body_template: `🏪🚀 ¡Hola equipo *{{dominio_zona}}*! Acabo de publicar mi negocio en la plataforma y quiero confirmar su activación:\n\n🏷️ *Comercio:* {{nombre_comercio}}\n📍 *Sector:* {{nombre_sector}}\n💼 *Plan elegido:* {{plan_comercial}} ({{ciclo_plan}})\n🔗 *Vitrina:* {{url_vitrina}}\n\nAdjunto mi comprobante / datos para verificación rápida. ¡Gracias! 🙌`,
    available_variables: [
      'nombre_zona',
      'dominio_zona',
      'dominio_hub',
      'nombre_comercio',
      'nombre_sector',
      'plan_comercial',
      'ciclo_plan',
      'url_vitrina',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'merchant_offer_created_to_system',
    name: 'Nueva Publicación / Oferta → Mensaje al Sistema',
    description:
      'Cuando el usuario crea una publicación/oferta en Mi Negocio, permite avisar al sistema por WhatsApp para aprobación inmediata o Boost.',
    channel: 'whatsapp',
    direction: 'merchant_to_system',
    default_recipient: ENCATIA_SALES_WHATSAPP,
    body_template: `🔥📣 ¡Hola equipo *{{dominio_zona}}*! Acabo de crear una nueva publicación en el sistema:\n\n🏪 *Comercio:* {{nombre_comercio}}\n📍 *Sector:* {{nombre_sector}}\n🎯 *Publicación:* "{{titulo_oferta}}"\n🎟️ *Cupón:* {{codigo_cupon}}\n🔗 *Mi vitrina:* {{url_vitrina}}\n\nPor favor revísenla para aprobarla y publicarla en portada (o indíquenme opciones de Boost Flash). 🚀`,
    available_variables: [
      'nombre_zona',
      'dominio_zona',
      'dominio_hub',
      'nombre_comercio',
      'nombre_sector',
      'titulo_oferta',
      'codigo_cupon',
      'url_vitrina',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'merchant_vip_boost_request',
    name: 'Comerciante → Solicitud de Plan VIP / Boost Flash',
    description:
      'Botón desde /mi-negocio para activar Plan VIP o Boost Flash 24h/72h con ventas.',
    channel: 'whatsapp',
    direction: 'merchant_to_system',
    default_recipient: ENCATIA_SALES_WHATSAPP,
    body_template: `👑🔥 Hola equipo *{{dominio_zona}}*, soy *{{nombre_comercio}}* ({{nombre_sector}}) y quiero activar un *Boost Flash* o subir a *Plan VIP* para aparecer de primero en portada. 🚀`,
    available_variables: ['nombre_zona', 'dominio_zona', 'dominio_hub', 'nombre_comercio', 'nombre_sector'],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'visitor_to_business_whatsapp',
    name: 'Cliente → WhatsApp Directo al Comercio',
    description:
      'Cuando un comprador pulsa Escribir por WhatsApp desde la ficha pública verificada del negocio.',
    channel: 'whatsapp',
    direction: 'visitor_to_merchant',
    body_template: `👋 ¡Hola *{{nombre_comercio}}*! Te vi en *{{dominio_zona}}* en el sector *{{nombre_sector}}* y quiero consultar por tus productos y servicios. 📲`,
    available_variables: ['nombre_comercio', 'nombre_zona', 'dominio_zona', 'dominio_hub', 'nombre_sector'],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'visitor_to_business_chat_offer',
    name: 'Cliente → Chat / Canje de Oferta por WhatsApp',
    description:
      'Cuando un comprador salta del Chat Híbrido hacia el WhatsApp del comercio con o sin oferta seleccionada.',
    channel: 'whatsapp',
    direction: 'visitor_to_merchant',
    body_template: `🔥👋 ¡Hola *{{nombre_comercio}}*! Te vi en *{{dominio_zona}}* y me interesa tu publicación *"{{titulo_oferta}}"* (Código: *{{codigo_cupon}}*). ¿Me das más información?`,
    available_variables: [
      'nombre_comercio',
      'nombre_zona',
      'dominio_zona',
      'dominio_hub',
      'titulo_oferta',
      'codigo_cupon',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'claim_business_to_support',
    name: 'Reclamar Comercio → Soporte del Sistema',
    description:
      'Cuando un propietario pulsa Reclamar comercio en una tarjeta o ficha de negocio.',
    channel: 'whatsapp',
    direction: 'merchant_to_system',
    default_recipient: ENCATIA_SALES_WHATSAPP,
    body_template: `🛡️🏪 Hola Soporte *{{dominio_zona}}*, soy el propietario/encargado de *"{{nombre_comercio}}"* ({{url_vitrina}}) y deseo reclamar, verificar y administrar la ficha oficial de mi comercio.`,
    available_variables: ['nombre_zona', 'dominio_zona', 'dominio_hub', 'nombre_comercio', 'url_vitrina'],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'aipos_lead_to_sales',
    name: 'Modal AIPOS Express → Solicitud a Ventas',
    description:
      'Mensaje directo por WhatsApp tras registrar una solicitud de AIPOS Express.',
    channel: 'whatsapp',
    direction: 'merchant_to_system',
    default_recipient: ENCATIA_SALES_WHATSAPP,
    body_template: `🧾⚡ ¡Hola equipo dPana / *{{dominio_zona}}*! Soy *{{nombre_contacto}}* de *{{nombre_comercio}}* ({{nombre_sector}}) y quiero activar *AIPOS Express* con la tarifa preferencial de aliado. 🚀\n🎬 *Demo revisado:* {{url_demo_aipos}}`,
    available_variables: [
      'nombre_zona',
      'dominio_zona',
      'nombre_contacto',
      'nombre_comercio',
      'nombre_sector',
      'url_demo_aipos',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'footer_general_support_whatsapp',
    name: 'Footer → Soporte Oficial WhatsApp',
    description:
      'Enlace de Soporte Técnico y Comercial en el pie de página global.',
    channel: 'whatsapp',
    direction: 'visitor_to_system',
    default_recipient: ENCATIA_SALES_WHATSAPP,
    body_template: `👋 Hola Soporte *{{dominio_zona}}*, necesito ayuda con el directorio comercial.`,
    available_variables: ['nombre_zona', 'dominio_zona', 'dominio_hub'],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'footer_sales_email',
    name: 'Footer → Correo Comercial (ventas@esmasbarato.com)',
    description:
      'Plantilla de asunto y cuerpo pre-cargado al pulsar el correo oficial en el pie de página.',
    channel: 'email',
    direction: 'visitor_to_system',
    default_recipient: OFFICIAL_SALES_EMAIL,
    subject_template: `Consulta comercial / Alianzas en {{nombre_zona}} ({{dominio_hub}})`,
    body_template: `Hola equipo de {{dominio_hub}},\n\nLes escribo desde {{nombre_zona}} para consultar sobre registro de comercios, planes destacados o activación de AIPOS Express.\n\nNombre / Comercio: {{nombre_contacto}}\nTeléfono WhatsApp: {{telefono_comercio}}\nMensaje:`,
    available_variables: [
      'nombre_zona',
      'dominio_hub',
      'nombre_contacto',
      'telefono_comercio',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'share_site_with_users',
    name: 'Compartir Sitio Web con Otros Usuarios',
    description:
      'Plantilla viral para recomendar el portal / directorio hiperlocal con vecinos, amigos y otros comerciantes.',
    channel: 'whatsapp',
    direction: 'social_share',
    body_template: `📍🔥 *¡Mira este directorio comercial brutal en {{nombre_zona}}!* 🚀\n\nEn *{{dominio_hub}}* consigues al instante talleres, tiendas, repuestos, barberías, comida y *ofertas calientes 2x1 HOY* en *{{nombre_sector}}* con ubicación exacta y WhatsApp directo sin intermediarios 📲💸.\n\n👉 *Explóralo aquí:* {{url_sitio}}\n\n🏪 *¿Tienes un negocio?* ¡Publica tu vitrina y haz que todo el sector te encuentre más rápido! 🙌✨`,
    available_variables: ['nombre_zona', 'dominio_hub', 'nombre_sector', 'url_sitio'],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'share_publication_instagram',
    name: 'Compartir Publicación en Instagram',
    description:
      'Copy optimizado con emoticones, hashtags locales y enlace UTM para copiar y pegar en Historias, Reels o Bio de Instagram.',
    channel: 'instagram',
    direction: 'social_share',
    body_template: `🔥✨ ¡ATENCIÓN {{nombre_zona}}! ✨🔥\n\nYa estamos en vivo en el directorio #1 de *{{nombre_sector}}* 📍🚀\n👉 *{{nombre_comercio}}* — {{titulo_oferta}}\n🎟️ Código/Cupón: {{codigo_cupon}}\n\n📲 Encuéntranos súper rápido, mira nuestro catálogo, horarios y escríbenos directo aquí:\n🔗 {{url_publicacion}}\n\n#{{hashtag_zona}} #{{hashtag_sector}} #esmasbarato #ofertasvenezuela #comerciolocal`,
    available_variables: [
      'nombre_zona',
      'nombre_sector',
      'nombre_comercio',
      'titulo_oferta',
      'codigo_cupon',
      'url_publicacion',
      'hashtag_zona',
      'hashtag_sector',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'share_publication_tiktok',
    name: 'Compartir Publicación en TikTok',
    description:
      'Gancho viral corto para descripción de video / TikTok con hashtags locales y enlace rastreable.',
    channel: 'tiktok',
    direction: 'social_share',
    body_template: `🚨 ¡Si estás por {{nombre_sector}} ({{nombre_zona}}), NO TE PIERDAS ESTO! 🔥👇\n\nEn *{{nombre_comercio}}* activamos: *{{titulo_oferta}}* 💥📲\n\n📍 Ubícanos rapidito, mira promociones y contáctanos en 1 clic aquí: {{url_publicacion}} 🚀\n\n#{{hashtag_zona}} #{{hashtag_sector}} #caracas #esmasbarato #emprendedoresvenezuela`,
    available_variables: [
      'nombre_sector',
      'nombre_zona',
      'nombre_comercio',
      'titulo_oferta',
      'url_publicacion',
      'hashtag_zona',
      'hashtag_sector',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'share_publication_facebook',
    name: 'Compartir Publicación en Facebook',
    description:
      'Texto comercial con enlace directo para compartir ficha u oferta en Facebook (Grupos, Marketplace o Biografía).',
    channel: 'facebook',
    direction: 'social_share',
    body_template: `📣🔥 *¡Disponible en {{nombre_sector}}, {{nombre_zona}}!* 📍\n\nVisita la vitrina oficial de *{{nombre_comercio}}*: *{{titulo_oferta}}* 🛍️✨.\n📲 Ubicación exacta, horarios, reseñas y chat directo sin rodeos:\n👉 {{url_publicacion}}\n\n¡Comparte con tus vecinos de {{nombre_zona}}! 🙌`,
    available_variables: [
      'nombre_sector',
      'nombre_zona',
      'nombre_comercio',
      'titulo_oferta',
      'url_publicacion',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
  {
    key: 'share_publication_whatsapp',
    name: 'Compartir Publicación en Estados / Grupos WhatsApp',
    description:
      'Mensaje listo para reenviar una vitrina o promoción en grupos vecinales y estados de WhatsApp.',
    channel: 'whatsapp',
    direction: 'social_share',
    body_template: `🔥📲 *¡Mira esta promo en {{nombre_sector}} ({{nombre_zona}})!*\n\n🏪 *{{nombre_comercio}}* presenta: *{{titulo_oferta}}*\n🎫 Cupón: *{{codigo_cupon}}*\n📍 Mira la ubicación, fotos y escríbeles directo aquí:\n👉 {{url_publicacion}}`,
    available_variables: [
      'nombre_sector',
      'nombre_zona',
      'nombre_comercio',
      'titulo_oferta',
      'codigo_cupon',
      'url_publicacion',
    ],
    is_active: true,
    updated_at: SEED_UPDATED_AT,
  },
];

export const DEFAULT_MESSAGE_TEMPLATE_MAP = new Map<MessageTemplateKey, MessageTemplate>(
  DEFAULT_MESSAGE_TEMPLATES.map((tpl) => [tpl.key, tpl]),
);

export function getDefaultMessageTemplate(key: MessageTemplateKey): MessageTemplate {
  return DEFAULT_MESSAGE_TEMPLATE_MAP.get(key) ?? DEFAULT_MESSAGE_TEMPLATES[0]!;
}

export function mergeWithDefaultTemplates(stored: MessageTemplate[]): MessageTemplate[] {
  const byKey = new Map<MessageTemplateKey, MessageTemplate>();
  for (const def of DEFAULT_MESSAGE_TEMPLATES) {
    byKey.set(def.key, def);
  }
  for (const item of stored) {
    const def = byKey.get(item.key);
    byKey.set(
      item.key,
      def
        ? {
            ...def,
            ...item,
            available_variables:
              item.available_variables && item.available_variables.length > 0
                ? item.available_variables
                : def.available_variables,
          }
        : item,
    );
  }
  return DEFAULT_MESSAGE_TEMPLATES.map((def) => byKey.get(def.key) ?? def);
}

export function sanitizeHashtag(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '')
    .slice(0, 32);
}

export function interpolateTemplateText(
  template: string,
  variables: Record<string, string | number | undefined | null>,
): string {
  const normalizedVars: Record<string, string> = {};
  for (const [rawKey, rawVal] of Object.entries(variables)) {
    const strVal = rawVal === undefined || rawVal === null ? '' : String(rawVal).trim();
    normalizedVars[rawKey] = strVal;
  }
  // Alias amigable en caso de que el administrador escriba {{nombas_el_sector}} o {{nombas el sector}}
  if (normalizedVars.nombre_sector) {
    normalizedVars.nombas_el_sector = normalizedVars.nombas_el_sector || normalizedVars.nombre_sector;
    normalizedVars['nombas el sector'] =
      normalizedVars['nombas el sector'] || normalizedVars.nombre_sector;
  }

  return template
    .replace(/\{\{\s*([a-zA-Z0-9_ ]+)\s*\}\}/g, (_full, key: string) => {
      const k = key.trim();
      return normalizedVars[k] ?? '';
    })
    .replace(/\uFFFD/g, '')
    .replace(/\uFE0F/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function appendUtmToUrl(
  baseUrl: string,
  source: string,
  campaign = 'difusion_organica',
): string {
  const cleanUrl = baseUrl.trim() || 'https://esmasbarato.com';
  const sep = cleanUrl.includes('?') ? '&' : '?';
  return `${cleanUrl}${sep}utm_source=${encodeURIComponent(source)}&utm_medium=social&utm_campaign=${encodeURIComponent(campaign)}`;
}

export function buildChannelTargetUrl(params: {
  channel: MessageChannel;
  recipient?: string | null;
  body: string;
  subject?: string | null;
  shareUrl?: string;
}): string {
  const cleanRecipient = (params.recipient ?? '').trim();
  const cleanShareUrl = (params.shareUrl ?? 'https://esmasbarato.com').trim();

  switch (params.channel) {
    case 'whatsapp': {
      const normalized = cleanRecipient ? normalizeVenezuelanPhone(cleanRecipient) : '';
      if (!normalized) {
        return `https://wa.me/?text=${encodeURIComponent(params.body.trim())}`;
      }
      return buildWhatsAppUrl(normalized, params.body);
    }
    case 'email': {
      const email = cleanRecipient || OFFICIAL_SALES_EMAIL;
      const qp = new URLSearchParams();
      if (params.subject?.trim()) qp.set('subject', params.subject.trim());
      if (params.body.trim()) qp.set('body', params.body.trim());
      const query = qp.toString().replace(/\+/g, '%20');
      return `mailto:${email}${query ? `?${query}` : ''}`;
    }
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(cleanShareUrl)}&quote=${encodeURIComponent(params.body)}`;
    case 'instagram':
      return 'https://www.instagram.com/';
    case 'tiktok':
      return 'https://www.tiktok.com/upload';
    case 'web_share':
      return cleanShareUrl;
    default:
      return cleanShareUrl;
  }
}

export interface RenderedProgrammedMessage {
  templateKey: MessageTemplateKey;
  channel: MessageChannel;
  direction: MessageDirection;
  recipientTarget: string;
  renderedSubject: string | null;
  renderedBody: string;
  targetUrl: string;
}

export function resolveZoneDomain(zone?: Pick<ZoneConfig, 'domain' | 'slug'> | null): string {
  const domain = zone?.domain?.trim();
  if (domain) return domain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const slug = zone?.slug?.trim();
  if (slug) {
    const clean = slug.replace(/^en/i, '').toLowerCase();
    return `en${clean}.esmasbarato.com`;
  }
  return 'esmasbarato.com';
}

export function buildZoneBaseUrl(zone?: Pick<ZoneConfig, 'domain' | 'slug'> | null): string {
  return `https://${resolveZoneDomain(zone)}`;
}

export function appendAcceptTermsParam(url: string): string {
  const cleanUrl = url.trim();
  if (!cleanUrl) return cleanUrl;
  if (/[?&]aceptar_terminos=/i.test(cleanUrl)) return cleanUrl;
  const sep = cleanUrl.includes('?') ? '&' : '?';
  return `${cleanUrl}${sep}aceptar_terminos=1`;
}

export function buildMerchantLinks(params: {
  slug: string;
  zone?: Pick<ZoneConfig, 'domain' | 'slug'> | null;
  includeAcceptTerms?: boolean;
}): {
  dominio_zona: string;
  url_zona: string;
  url_vitrina: string;
  url_mi_negocio: string;
} {
  const dominio_zona = resolveZoneDomain(params.zone);
  const url_zona = `https://${dominio_zona}`;
  const rawVitrina = `${url_zona}/comercio/${params.slug}`;
  const rawMiNegocio = `${url_zona}/mi-negocio`;
  const withTerms = params.includeAcceptTerms ?? true;

  return {
    dominio_zona,
    url_zona,
    url_vitrina: withTerms ? appendAcceptTermsParam(rawVitrina) : rawVitrina,
    url_mi_negocio: withTerms ? appendAcceptTermsParam(rawMiNegocio) : rawMiNegocio,
  };
}

function inferDomainFromUrl(raw?: string | number | null): string {
  if (!raw) return '';
  try {
    return new URL(String(raw)).hostname;
  } catch {
    return '';
  }
}

export function renderProgrammedMessage(params: {
  template: MessageTemplate;
  variables: Record<string, string | number | undefined | null>;
  recipientOverride?: string | null;
  shareUrl?: string;
}): RenderedProgrammedMessage {
  const inferredZoneDomain =
    String(params.variables.dominio_zona ?? '').trim() ||
    inferDomainFromUrl(params.variables.url_vitrina) ||
    inferDomainFromUrl(params.variables.url_sitio) ||
    String(params.variables.dominio_hub ?? '').trim() ||
    'esmasbarato.com';

  const resolvedVariables: Record<string, string | number | undefined | null> = {
    dominio_zona: inferredZoneDomain,
    url_demo_aipos: AIPOS_EXPRESS_DEMO_URL,
    ...params.variables,
  };

  const renderedBody = interpolateTemplateText(params.template.body_template, resolvedVariables);
  const renderedSubject = params.template.subject_template
    ? interpolateTemplateText(params.template.subject_template, resolvedVariables)
    : null;

  const rawRecipient =
    params.recipientOverride?.trim() || params.template.default_recipient?.trim() || '';

  const recipientTarget =
    params.template.channel === 'whatsapp'
      ? rawRecipient
        ? normalizeVenezuelanPhone(rawRecipient)
        : 'compartir-whatsapp'
      : params.template.channel === 'email'
        ? rawRecipient || OFFICIAL_SALES_EMAIL
        : rawRecipient || params.template.channel;

  const targetUrl = buildChannelTargetUrl({
    channel: params.template.channel,
    recipient: rawRecipient,
    body: renderedBody,
    subject: renderedSubject,
    shareUrl:
      params.shareUrl ||
      String(params.variables.url_publicacion || params.variables.url_sitio || params.variables.url_vitrina || 'https://esmasbarato.com'),
  });

  return {
    templateKey: params.template.key,
    channel: params.template.channel,
    direction: params.template.direction,
    recipientTarget,
    renderedSubject,
    renderedBody,
    targetUrl,
  };
}

export const SAMPLE_TEMPLATE_PREVIEW_VARIABLES: Record<string, string> = {
  nombre_comercio: 'Barbería El Bulevar',
  nombre_sector: 'Pérez Bonalde',
  nombre_zona: 'enCatia',
  dominio_zona: 'encatia.esmasbarato.com',
  dominio_hub: 'esmasbarato.com',
  url_demo_aipos: AIPOS_EXPRESS_DEMO_URL,
  punto_referencia: 'A 100m del Metro Pérez Bonalde',
  url_vitrina: 'https://encatia.esmasbarato.com/comercio/barberia-el-bulevar?aceptar_terminos=1',
  url_mi_negocio: 'https://encatia.esmasbarato.com/mi-negocio?aceptar_terminos=1',
  pin_acceso: '4829',
  telefono_comercio: '584142101001',
  telefono_soporte: ENCATIA_SALES_WHATSAPP,
  titulo_oferta: 'Corte + Barba 2x1 Hoy Martes',
  codigo_cupon: 'ENCATIA-2X1B',
  nombre_contacto: 'Carlos Mendoza',
  plan_comercial: 'Plan Comercio',
  ciclo_plan: 'Mensual',
  url_sitio: 'https://encatia.esmasbarato.com',
  url_publicacion: 'https://encatia.esmasbarato.com/comercio/barberia-el-bulevar?utm_source=social',
  hashtag_zona: 'enCatia',
  hashtag_sector: 'PerezBonalde',
  correo_ventas: OFFICIAL_SALES_EMAIL,
};
