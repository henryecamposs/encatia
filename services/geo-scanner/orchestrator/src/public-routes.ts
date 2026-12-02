// Fecha y hora: 2026-12-02 01:02:00-04:00 (America/Caracas)
// Rutas públicas protegidas con Cloudflare Turnstile (sin auth.users para comerciantes)

import type { FastifyInstance } from 'fastify';
import type { SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import { SCANNER_CONFIG } from './config.js';

const ALLOWED_HOSTNAMES = new Set([
  'esmasbarato.com',
  'www.esmasbarato.com',
  'encatia.pages.dev',
  'localhost',
  '127.0.0.1',
]);

function isAllowedTurnstileHost(hostname?: string): boolean {
  if (!hostname) return false;
  const clean = hostname.toLowerCase().trim();
  if (ALLOWED_HOSTNAMES.has(clean)) return true;
  return (
    clean.endsWith('.esmasbarato.com') ||
    clean.endsWith('.dpana.com.ve') ||
    clean.endsWith('.encatia.pages.dev')
  );
}

async function verifyTurnstileToken(
  token: unknown,
  remoteIp: string | undefined,
): Promise<{ ok: boolean; error?: string }> {
  const secret = (process.env.TURNSTILE_SECRET_KEY ?? '').trim();
  if (!secret) {
    // Si no hay secreto configurado en desarrollo local, permitir pruebas
    return { ok: true };
  }
  if (typeof token !== 'string' || token.trim().length === 0 || token.length > 2048) {
    return { ok: false, error: 'Completa la verificación anti-bot de Cloudflare.' };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token.trim(),
    });
    if (remoteIp) body.set('remoteip', remoteIp);

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body,
    });
    if (!res.ok) {
      return { ok: false, error: `Error validando Cloudflare Turnstile (HTTP ${res.status}).` };
    }
    const json = (await res.json()) as {
      success?: boolean;
      hostname?: string;
      'error-codes'?: string[];
    };
    if (!json.success || !isAllowedTurnstileHost(json.hostname)) {
      return {
        ok: false,
        error: 'Verificación anti-bot inválida o expirada. Intenta nuevamente.',
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'No se pudo conectar con Cloudflare Turnstile.' };
  }
}

function normalizeVenezuelanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('58') && digits.length >= 12) return digits.slice(0, 12);
  if (digits.startsWith('0') && digits.length >= 11) return `58${digits.slice(1, 11)}`;
  if (digits.length === 10) return `58${digits}`;
  return digits;
}

function slugifyName(name: string, existingSlugs: Set<string>): string {
  const base =
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'comercio';
  if (!existingSlugs.has(base)) return base;
  let counter = 2;
  while (existingSlugs.has(`${base}-${counter}`)) counter++;
  return `${base}-${counter}`;
}

export function registerPublicMerchantRoutes(app: FastifyInstance, supabase: SupabaseClient) {
  // 1. Registro directo de comerciante por zona (sin auth.users) + Turnstile
  app.post('/public/merchants/register', async (req, reply) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const turnstile = await verifyTurnstileToken(body.turnstileToken, req.ip);
    if (!turnstile.ok) {
      return reply.status(403).send({ error: turnstile.error });
    }

    const name = String(body.name ?? '').trim();
    const ownerName = String(body.owner_name ?? name).trim();
    const tagline = String(body.tagline ?? '').trim();
    const description = String(body.description ?? tagline).trim();
    const category = String(body.category ?? 'comercio-general').trim();
    const zoneId = String(body.zone_id ?? 'zone-catia').trim();
    const stateId = String(body.state_id ?? 'state-distrito-capital').trim();
    const sector = String(body.sector ?? 'otro').trim();
    const customSector = body.custom_sector ? String(body.custom_sector).trim() : null;
    const landmark = String(body.landmark_reference ?? '').trim();
    const whatsapp = normalizeVenezuelanPhone(String(body.whatsapp_phone ?? ''));

    if (name.length < 3 || tagline.length < 4 || landmark.length < 6) {
      return reply.status(400).send({ error: 'Completa el nombre, descripción corta y referencia del local.' });
    }
    if (!whatsapp.startsWith('58') || whatsapp.length !== 12) {
      return reply.status(400).send({ error: 'Ingresa un número WhatsApp venezolano válido (ej. 0414-1234567).' });
    }

    const rawPin = String(body.merchant_pin ?? '').trim();
    const pin = /^\d{4}$/.test(rawPin)
      ? rawPin
      : String(crypto.randomInt(1000, 10000));

    // Upsert en public.merchants (sin auth.users)
    const { data: merchantRow, error: merchantErr } = await supabase
      .from('merchants')
      .upsert(
        {
          state_id: stateId,
          zone_id: zoneId,
          full_name: ownerName || name,
          whatsapp_phone: whatsapp,
          email: body.owner_email ? String(body.owner_email).trim().toLowerCase() : null,
          merchant_pin: pin,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'whatsapp_phone' },
      )
      .select('*')
      .single();

    if (merchantErr || !merchantRow) {
      return reply.status(500).send({ error: merchantErr?.message || 'No se pudo registrar el comerciante.' });
    }

    const { data: slugRows } = await supabase.from('businesses').select('slug');
    const existingSlugs = new Set((slugRows ?? []).map((r: { slug: string }) => r.slug));
    const slug = slugifyName(name, existingSlugs);

    const plan = body.plan === 'vip' || body.plan === 'comercio' ? body.plan : 'free';
    const billingCycle = body.billing_cycle === 'annual' ? 'annual' : 'monthly';
    const trialExpiresAt =
      plan === 'free' ? null : new Date(Date.now() + 72 * 3600_000).toISOString();

    const { data: bizRow, error: bizErr } = await supabase
      .from('businesses')
      .insert({
        slug,
        merchant_id: (merchantRow as { id: string }).id,
        state_id: stateId,
        zone_id: zoneId,
        sector_id: body.sector_id ? String(body.sector_id) : null,
        name,
        tagline,
        description: description || tagline,
        category,
        sector,
        custom_sector: customSector,
        tags: Array.isArray(body.tags) ? body.tags.slice(0, 10) : [],
        landmark_reference: landmark,
        maps_url: body.maps_url ? String(body.maps_url).trim() : null,
        latitude: typeof body.latitude === 'number' ? body.latitude : null,
        longitude: typeof body.longitude === 'number' ? body.longitude : null,
        whatsapp_phone: whatsapp,
        merchant_pin: pin,
        cover_image_url:
          String(body.cover_image_url ?? '').trim() ||
          'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=900&q=80',
        gallery_urls: [],
        payment_methods: Array.isArray(body.payment_methods) && body.payment_methods.length > 0
          ? body.payment_methods
          : ['pago-movil'],
        has_delivery: Boolean(body.has_delivery),
        welcome_message:
          String(body.welcome_message ?? '').trim() ||
          '¡Hola! Escríbenos por aquí y te atendemos enseguida.',
        plan,
        billing_cycle: billingCycle,
        trial_expires_at: trialExpiresAt,
        is_verified: false,
        has_aipos_express: Boolean(body.has_aipos_express),
        status: plan === 'free' ? 'active' : 'pending',
        owner_info: {
          full_name: ownerName || name,
          phone: whatsapp,
          email: body.owner_email ? String(body.owner_email).trim() : undefined,
        },
      })
      .select('*, services:business_services(*)')
      .single();

    if (bizErr || !bizRow) {
      return reply.status(500).send({ error: bizErr?.message || 'No se pudo crear la vitrina del comercio.' });
    }

    return reply.status(201).send({
      merchant: merchantRow,
      business: bizRow,
      pin,
    });
  });

  // 2. Recuperar / rotar PIN de comerciante por WhatsApp + Turnstile
  app.post('/public/merchants/recover-pin', async (req, reply) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const turnstile = await verifyTurnstileToken(body.turnstileToken, req.ip);
    if (!turnstile.ok) {
      return reply.status(403).send({ error: turnstile.error });
    }

    const whatsapp = normalizeVenezuelanPhone(String(body.whatsapp_phone ?? ''));
    if (!whatsapp.startsWith('58') || whatsapp.length !== 12) {
      return reply.status(400).send({ error: 'Ingresa un número WhatsApp venezolano válido.' });
    }

    const { data, error } = await supabase.rpc('recover_merchant_pin_rpc', {
      p_whatsapp_phone: whatsapp,
    });

    if (error || !data || (Array.isArray(data) && data.length === 0)) {
      return reply.status(404).send({
        error: error?.message || 'No encontramos ningún comercio registrado con ese WhatsApp.',
      });
    }

    const row = Array.isArray(data) ? data[0] : data;
    return reply.send(row);
  });

  // 3. Recuperar contraseña de Usuario Admin (GoTrue Admin API) + Clave Maestra + Turnstile
  app.post('/public/admin/recover', async (req, reply) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const turnstile = await verifyTurnstileToken(body.turnstileToken, req.ip);
    if (!turnstile.ok) {
      return reply.status(403).send({ error: turnstile.error });
    }

    const email = String(body.email ?? '').trim().toLowerCase();
    const setupKey = String(body.setup_key ?? '').trim();
    const newPassword = String(body.new_password ?? '');

    if (!email || !setupKey || newPassword.length < 8) {
      return reply.status(400).send({
        error: 'Indica el correo admin, la clave maestra y una nueva contraseña (mínimo 8 caracteres).',
      });
    }

    const { data: adminUserId, error: verifyErr } = await supabase.rpc(
      'verify_admin_recovery_rpc',
      {
        p_email: email,
        p_setup_key: setupKey,
      },
    );

    if (verifyErr || !adminUserId) {
      return reply.status(403).send({
        error: verifyErr?.message || 'No se pudo verificar la cuenta de administrador.',
      });
    }

    const gotrueBase = (process.env.GOTRUE_URL ?? 'http://esmasbarato-auth:9999').replace(/\/+$/, '');
    const updateRes = await fetch(`${gotrueBase}/admin/users/${adminUserId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SCANNER_CONFIG.supabaseServiceRoleKey}`,
        apikey: SCANNER_CONFIG.supabaseServiceRoleKey,
      },
      body: JSON.stringify({ password: newPassword }),
    });

    if (!updateRes.ok) {
      const errText = await updateRes.text().catch(() => '');
      return reply.status(502).send({
        error: `No se pudo actualizar la contraseña en GoTrue (${updateRes.status}): ${errText}`,
      });
    }

    return reply.send({ ok: true, email });
  });
}
