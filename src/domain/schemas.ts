import { z } from 'zod';
import { normalizeVenezuelanPhone } from './offer-ranking';

const businessCategoryEnum = z.enum([
  'talleres',
  'barberias-estetica',
  'comida',
  'tecnicos-reparacion',
  'repuestos',
  'hogar-servicios',
  'salud-farmacia',
  'comercio-general',
]);

const paymentMethodEnum = z.enum([
  'pago-movil',
  'cashea',
  'punto',
  'efectivo-usd',
  'efectivo-bs',
  'zelle',
  'binance',
]);

const businessPlanEnum = z.enum(['free', 'comercio', 'vip']);

const venPhoneField = z
  .string()
  .trim()
  .min(10, 'Ingresa un número venezolano válido (ej. 0414-1234567)')
  .refine((val) => {
    const norm = normalizeVenezuelanPhone(val);
    return norm.startsWith('58') && norm.length === 12;
  }, 'Formato inválido. Usa 0414/0412/0424/0416 + 7 dígitos');

export const quickFieldBusinessSchema = z.object({
  name: z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres').max(80),
  tagline: z.string().trim().min(4, 'Agrega una frase corta de qué hacen').max(120),
  description: z.string().trim().max(600),
  category: businessCategoryEnum,
  sector: z.string().trim().min(1, 'Selecciona un sector'),
  custom_sector: z.string().trim().max(60).optional().or(z.literal('')),
  tags: z.array(z.string().trim().min(1).max(32)).max(10).optional(),
  landmark_reference: z
    .string()
    .trim()
    .min(6, 'Indica una referencia criolla clara (ej. A 1 cuadra del Metro...)')
    .max(180),
  maps_url: z
    .string()
    .trim()
    .url('Debe ser un enlace válido de Google Maps')
    .optional()
    .or(z.literal('')),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  whatsapp_phone: venPhoneField,
  merchant_pin: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'El PIN debe ser de 4 dígitos')
    .optional()
    .or(z.literal('')),
  cover_image_url: z.string().trim().optional().or(z.literal('')),
  payment_methods: z
    .array(paymentMethodEnum)
    .min(1, 'Selecciona al menos un método de pago'),
  has_delivery: z.boolean(),
  plan: businessPlanEnum,
  billing_cycle: z.enum(['monthly', 'annual']).optional(),
  is_verified: z.boolean(),
  has_aipos_express: z.boolean(),
  welcome_message: z
    .string()
    .trim()
    .min(5, 'Agrega un saludo automático corto para el chat')
    .max(240),
});

export type QuickFieldBusinessFormValues = z.infer<typeof quickFieldBusinessSchema>;

export const showcaseBusinessSchema = z.object({
  name: z.string().trim().min(3, 'Mínimo 3 caracteres').max(80),
  tagline: z.string().trim().min(4, 'Describe brevemente tu servicio').max(120),
  description: z.string().trim().min(10, 'Cuéntale al vecino qué ofrecen').max(600),
  sector: z.string().trim().min(1, 'Selecciona un sector'),
  custom_sector: z.string().trim().max(60).optional().or(z.literal('')),
  tags: z.array(z.string().trim().min(1).max(32)).max(10).optional(),
  landmark_reference: z.string().trim().min(6, 'Indica un punto de referencia').max(180),
  maps_url: z.string().trim().url('Enlace inválido').optional().or(z.literal('')),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  whatsapp_phone: venPhoneField,
  cover_image_url: z.string().trim().optional().or(z.literal('')),
  payment_methods: z.array(paymentMethodEnum).min(1, 'Elige al menos un método de pago'),
  has_delivery: z.boolean(),
  welcome_message: z.string().trim().min(5, 'Saludo muy corto').max(240),
  // Datos del propietario (guardados en la ficha)
  owner_full_name: z.string().trim().max(90).optional().or(z.literal('')),
  owner_document_id: z.string().trim().max(28).optional().or(z.literal('')),
  owner_phone: z.string().trim().max(25).optional().or(z.literal('')),
  owner_email: z.string().trim().email('Correo inválido').optional().or(z.literal('')),
  owner_role_title: z.string().trim().max(50).optional().or(z.literal('')),
  // Redes sociales y seguidores
  instagram_handle: z.string().trim().max(60).optional().or(z.literal('')),
  instagram_followers: z.number().int().min(0).optional(),
  tiktok_handle: z.string().trim().max(60).optional().or(z.literal('')),
  tiktok_followers: z.number().int().min(0).optional(),
  facebook_url: z.string().trim().max(160).optional().or(z.literal('')),
  facebook_followers: z.number().int().min(0).optional(),
  website_url: z.string().trim().url('URL inválida').optional().or(z.literal('')),
  // Visibilidad pública elegida por el propietario
  show_likes: z.boolean().optional(),
  show_reviews: z.boolean().optional(),
  show_socials: z.boolean().optional(),
  show_registration_date: z.boolean().optional(),
});

export type ShowcaseBusinessFormValues = z.infer<typeof showcaseBusinessSchema>;

export const businessReviewSchema = z.object({
  rating: z.number().int().min(1, 'Selecciona de 1 a 5 estrellas').max(5),
  author_name: z.string().trim().min(2, 'Tu nombre es obligatorio para publicar la opinión').max(70),
  author_phone: z.string().trim().max(25).optional().or(z.literal('')),
  comment: z.string().trim().max(400).optional().or(z.literal('')),
});

export type BusinessReviewFormValues = z.infer<typeof businessReviewSchema>;

export const couponLeadPromptSchema = z.object({
  visitor_name: z.string().trim().min(2, 'Ingresa tu nombre (o pulsa Omitir)').max(70),
  visitor_phone: venPhoneField,
});

export type CouponLeadPromptValues = z.infer<typeof couponLeadPromptSchema>;

export const serviceItemSchema = z.object({
  title: z.string().trim().min(2, 'Nombre del servicio requerido').max(80),
  description: z.string().trim().max(160).optional().or(z.literal('')),
  price_label: z.string().trim().max(32).optional().or(z.literal('')),
  image_url: z.string().trim().optional().or(z.literal('')),
});

export type ServiceItemFormValues = z.infer<typeof serviceItemSchema>;

export const offerFormSchema = z.object({
  title: z.string().trim().min(4, 'Ej: Afeitado + Corte 2x1 Hoy').max(80),
  description: z.string().trim().min(8, 'Detalla brevemente condiciones de la oferta').max(320),
  badge_label: z.string().trim().min(2, 'Ej: 2x1 HOY').max(18),
  price_label: z.string().trim().max(28).optional().or(z.literal('')),
  image_url: z.string().trim().optional().or(z.literal('')),
  duration_days: z.number().int().min(1).max(30),
});

export type OfferFormValues = z.infer<typeof offerFormSchema>;

export const aiposLeadSchema = z.object({
  business_name: z.string().trim().min(2, 'Nombre del negocio requerido').max(90),
  contact_name: z.string().trim().min(2, 'Tu nombre es requerido').max(80),
  whatsapp_phone: venPhoneField,
  sector: z.string().trim().min(1, 'Selecciona un sector'),
  billing_need: z
    .string()
    .trim()
    .min(6, 'Cuéntanos qué necesitas facturar o controlar')
    .max(300),
});

export type AiposLeadFormValues = z.infer<typeof aiposLeadSchema>;

export const merchantPinLoginSchema = z.object({
  whatsapp_phone: venPhoneField,
  pin: z
    .string()
    .trim()
    .regex(/^\d{4,6}$/, 'El PIN debe tener entre 4 y 6 dígitos numéricos'),
});

export type MerchantPinLoginValues = z.infer<typeof merchantPinLoginSchema>;

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Correo inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});

export type AdminLoginValues = z.infer<typeof adminLoginSchema>;

export const adminRegisterSchema = z.object({
  full_name: z.string().trim().min(3, 'Ingresa nombre y apellido').max(80),
  email: z.string().trim().email('Correo electrónico inválido'),
  phone: z.string().trim().max(25).optional().or(z.literal('')),
  password: z.string().min(8, 'Mínimo 8 caracteres para seguridad'),
  setup_key: z.string().trim().optional().or(z.literal('')),
  save_to_pc: z.boolean().optional(),
});

export type AdminRegisterValues = z.infer<typeof adminRegisterSchema>;

export const chatMessageSchema = z.object({
  visitor_name: z.string().trim().min(2, 'Dinos tu nombre para atenderte').max(60),
  visitor_phone: z.string().trim().max(25).optional().or(z.literal('')),
  body: z.string().trim().min(1, 'Escribe tu consulta').max(500),
});

export type ChatMessageFormValues = z.infer<typeof chatMessageSchema>;

export const migrateProspectPhoneSchema = z.object({
  whatsapp_phone: venPhoneField,
  landmark_reference: z
    .string()
    .trim()
    .min(6, 'Confirma o ajusta la referencia del punto ancla')
    .max(180),
  category: businessCategoryEnum,
  plan: businessPlanEnum,
  is_verified: z.boolean(),
});

export type MigrateProspectPhoneFormValues = z.infer<typeof migrateProspectPhoneSchema>;

export const geoBlockFormSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Ej: PB-B05')
    .max(24)
    .regex(/^[A-Za-z0-9_-]+$/, 'Usa letras, números o guiones'),
  label: z.string().trim().max(90),
  center_lat: z.number().min(-90).max(90),
  center_lng: z.number().min(-180).max(180),
  radius_m: z.number().int().min(50).max(1000),
});

export type GeoBlockFormValues = z.infer<typeof geoBlockFormSchema>;

export const geoSectorFormSchema = z.object({
  name: z.string().trim().min(2, 'Nombre del sector requerido').max(80),
  short_label: z.string().trim().min(2, 'Etiqueta corta requerida').max(40),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug requerido')
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Usa minúsculas, números y guiones'),
  is_active: z.boolean(),
});

export type GeoSectorFormValues = z.infer<typeof geoSectorFormSchema>;


export const merchantRecoverPinSchema = z.object({
  whatsapp_phone: venPhoneField,
});

export type MerchantRecoverPinValues = z.infer<typeof merchantRecoverPinSchema>;

export const adminRecoverSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido'),
  setup_key: z.string().trim().min(4, 'Ingresa la clave maestra de autorización'),
  new_password: z.string().min(8, 'Mínimo 8 caracteres para seguridad'),
  save_to_pc: z.boolean().optional(),
});

export type AdminRecoverValues = z.infer<typeof adminRecoverSchema>;

export const messageTemplateEditSchema = z.object({
  name: z.string().trim().min(3, 'Nombre de plantilla requerido').max(120),
  description: z.string().trim().min(4, 'Agrega una breve descripción').max(300),
  subject_template: z.string().trim().max(180).optional().or(z.literal('')),
  body_template: z.string().trim().min(10, 'El texto de la plantilla es muy corto').max(3500),
  default_recipient: z.string().trim().max(120).optional().or(z.literal('')),
  is_active: z.boolean(),
});

export type MessageTemplateEditValues = z.infer<typeof messageTemplateEditSchema>;

export const templateTestSendSchema = z.object({
  whatsapp_phone: venPhoneField,
});

export type TemplateTestSendValues = z.infer<typeof templateTestSendSchema>;
