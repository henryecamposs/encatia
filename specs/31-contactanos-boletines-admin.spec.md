# Spec 31: Sección Contáctanos (Móvil WhatsApp / Web Notificación), Boletines por Email y Módulo Admin

- **Fecha y hora:** 2026-12-19 09:05:00-04:00 (America/Caracas)
- **Estado:** Aprobado para implementación inmediata

## 1. Reglas de Negocio
1. **Ubicación en Portada (`HomePage.tsx`):**
   - Entre **Negocios recomendados** y la sección de **Publicidad de 2 columnas**, se muestra una tarjeta compacta horizontal dividida en dos bloques: **Contáctanos** y **Suscríbete para recibir noticias (Email)**.
2. **Contáctanos (Responsive Móvil vs Web):**
   - **En modo móvil (`sm:hidden`):** Botón directo para escribir por WhatsApp al número oficial (`ENCATIA_SALES_WHATSAPP`), registrando el evento de contacto en `contact_messages` (`channel = 'whatsapp_mobile'`).
   - **En modo web (`hidden sm:block`):** Formulario rápido para enviar una consulta/notificación al sistema (nombre, teléfono/email opcional y mensaje) que se persiste en `contact_messages` (`channel = 'web_notification'`) y genera una notificación inmediata en el sistema (`addNotification`).
3. **Suscríbete para recibir noticias (Email):**
   - Campo de correo electrónico con validación básica + botón `Suscribirme` en `newsletter_subscribers` (`zone_id`, `email`, `device_id`, `is_active`).
4. **Módulo Administrativo (`Boletines & Contacto`):**
   - Nueva pestaña en `/admin` (`ContactsNewsletterPanel.tsx`) con KPIs, listado de usuarios suscritos al boletín (con exportación CSV / copiar correos) y bandeja de mensajes/contactos recibidos con cambio de estado (`new`, `contacted`, `resolved`) y acceso rápido a WhatsApp.
