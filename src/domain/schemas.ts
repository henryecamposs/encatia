import { z } from 'zod';
import { normalizeVenezuelanPhone } from './offer-ranking';

const catiaSectorEnum = z.enum([
  'bulevar-catia',
  'perez-bonalde',
  'propatria',
  'plaza-sucre',
  'los-flores',
  'alta-vista',
  'los-magallanes',
  'la-silsa',
  'casalta',
  'gramoven',
  'gato-negro',
  'ruperto-lugo',
  'otro',
]);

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
  sector: catiaSectorEnum,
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
  sector: catiaSectorEnum,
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
});

export type ShowcaseBusinessFormValues = z.infer<typeof showcaseBusinessSchema>;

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
  sector: catiaSectorEnum,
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

export const chatMessageSchema = z.object({
  visitor_name: z.string().trim().min(2, 'Dinos tu nombre para atenderte').max(60),
  visitor_phone: z.string().trim().max(25).optional().or(z.literal('')),
  body: z.string().trim().min(1, 'Escribe tu consulta').max(500),
});

export type ChatMessageFormValues = z.infer<typeof chatMessageSchema>;
