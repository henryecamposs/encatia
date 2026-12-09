// Fecha y hora: 2026-12-02 01:02:00-04:00 (America/Caracas)
// Rutas públicas protegidas con Cloudflare Turnstile (sin auth.users para comerciantes)

import type { FastifyInstance } from 'fastify';
import type { SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import { SCANNER_CONFIG } from './config.js';
import { fetchBlockViaGosom, upgradeGoogleMediaUrl } from './providers/gosom-client.js';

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

async function enqueueWelcomeQueueItem(
  supabase: SupabaseClient,
  params: {
    businessId: string;
    businessName: string;
    slug: string;
    whatsappPhone: string;
    zoneId: string;
    sectorLabel: string;
    pin: string;
    sourceContext: string;
  },
): Promise<void> {
  try {
    const [{ data: zoneRow }, { data: tplRow }] = await Promise.all([
      supabase.from('zones').select('name, domain').eq('id', params.zoneId).maybeSingle(),
      supabase
        .from('message_templates')
        .select('body_template')
        .eq('key', 'field_quick_register_welcome')
        .maybeSingle(),
    ]);

    const zoneName = String((zoneRow as { name?: string } | null)?.name ?? 'enCatia');
    const zoneDomain = String(
      (zoneRow as { domain?: string } | null)?.domain || 'esmasbarato.com',
    );
    const originUrl = `https://${zoneDomain}`;
    const urlVitrina = `${originUrl}/comercio/${params.slug}?aceptar_terminos=1`;
    const urlMiNegocio = `${originUrl}/mi-negocio`;

    const defaultBody =
      `¡Hola {{nombre_comercio}}! Ya estás activo en *{{nombre_zona}}* ({{nombre_sector}}).\n` +
      `🔗 Tu vitrina pública: {{url_vitrina}}\n` +
      `🔑 Panel Mi Negocio: {{url_mi_negocio}}\n` +
      `📱 Teléfono: {{telefono_comercio}} · PIN: *{{pin_acceso}}*`;

    const templateText = String(
      (tplRow as { body_template?: string } | null)?.body_template ?? defaultBody,
    );

    const vars: Record<string, string> = {
      nombre_comercio: params.businessName,
      nombre_zona: zoneName,
      dominio_zona: zoneDomain,
      dominio_hub: 'esmasbarato.com',
      nombre_sector: params.sectorLabel,
      url_vitrina: urlVitrina,
      url_mi_negocio: urlMiNegocio,
      telefono_comercio: params.whatsappPhone,
      pin_acceso: params.pin,
    };

    const renderedBody = templateText.replace(/\{\{(\w+)\}\}/g, (_m, key: string) => vars[key] ?? '');

    await supabase.from('outbound_message_queue').insert({
      template_key: 'field_quick_register_welcome',
      channel: 'whatsapp',
      recipient_phone: normalizeVenezuelanPhone(params.whatsappPhone),
      recipient_name: params.businessName.trim(),
      sector_label: params.sectorLabel || null,
      business_id: params.businessId,
      rendered_body: renderedBody,
      status: 'queued',
      source_context: params.sourceContext,
      queued_by_role: 'super_admin',
      queued_by_email: 'sistema@esmasbarato.com',
    });
  } catch {
    // No interrumpir el registro público si falla el encolamiento
  }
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

    try {
      await supabase.rpc('upsert_business_category_rpc', {
        p_raw_name: category,
        p_source: 'manual',
      });
    } catch {
      // No bloquear registro público si el RPC aún no está disponible
    }

    const plan = body.plan === 'vip' || body.plan === 'comercio' ? body.plan : 'free';
    const billingCycle = body.billing_cycle === 'annual' ? 'annual' : 'monthly';
    const trialExpiresAt =
      plan === 'free' ? null : new Date(Date.now() + 72 * 3600_000).toISOString();
    const verifyBusinessId =
      typeof body.verify_business_id === 'string' && body.verify_business_id.trim()
        ? body.verify_business_id.trim()
        : null;
    const ownerPhone =
      normalizeVenezuelanPhone(String(body.owner_phone ?? whatsapp)) || whatsapp;
    const ownerDocId = body.owner_document_id ? String(body.owner_document_id).trim() : undefined;
    const ownerEmail = body.owner_email ? String(body.owner_email).trim() : undefined;
    const ownerRole = body.owner_role_title ? String(body.owner_role_title).trim() : undefined;
    const identityVerification =
      body.identity_verification && typeof body.identity_verification === 'object'
        ? (body.identity_verification as Record<string, unknown>)
        : undefined;

    const ownerInfoPayload = {
      full_name: ownerName || name,
      ...(ownerDocId ? { document_id: ownerDocId } : {}),
      owner_phone: ownerPhone,
      phone: whatsapp,
      ...(ownerEmail ? { owner_email: ownerEmail, email: ownerEmail } : {}),
      ...(ownerRole ? { role_title: ownerRole } : {}),
    };

    if (verifyBusinessId) {
      const { data: existingBiz } = await supabase
        .from('businesses')
        .select('*')
        .eq('id', verifyBusinessId)
        .maybeSingle();

      if (existingBiz) {
        const existingMeta =
          existingBiz.metadata && typeof existingBiz.metadata === 'object'
            ? (existingBiz.metadata as Record<string, unknown>)
            : {};
        const incomingMeta =
          body.metadata && typeof body.metadata === 'object'
            ? (body.metadata as Record<string, unknown>)
            : {};
        const mergedMeta = {
          ...existingMeta,
          ...incomingMeta,
          ...(identityVerification ? { identity_verification: identityVerification } : {}),
          verification_claim: {
            requested_at: new Date().toISOString(),
            source: 'publicar_verificar',
            identity_verified: Boolean(identityVerification?.verified),
          },
        };

        const { data: updatedRow, error: updErr } = await supabase
          .from('businesses')
          .update({
            merchant_id: (merchantRow as { id: string }).id,
            state_id: stateId,
            zone_id: zoneId,
            sector_id: body.sector_id ? String(body.sector_id) : existingBiz.sector_id ?? null,
            name,
            tagline,
            description: description || tagline,
            category,
            sector,
            custom_sector: customSector,
            tags: Array.isArray(body.tags) ? body.tags.slice(0, 10) : existingBiz.tags ?? [],
            landmark_reference: landmark,
            maps_url: body.maps_url ? String(body.maps_url).trim() : existingBiz.maps_url ?? null,
            latitude: typeof body.latitude === 'number' ? body.latitude : existingBiz.latitude ?? null,
            longitude: typeof body.longitude === 'number' ? body.longitude : existingBiz.longitude ?? null,
            whatsapp_phone: whatsapp,
            merchant_pin: pin,
            cover_image_url:
              String(body.cover_image_url ?? '').trim() || existingBiz.cover_image_url,
            gallery_urls:
              Array.isArray(body.gallery_urls) && body.gallery_urls.length > 0
                ? body.gallery_urls.slice(0, 15)
                : existingBiz.gallery_urls ?? [],
            payment_methods:
              Array.isArray(body.payment_methods) && body.payment_methods.length > 0
                ? body.payment_methods
                : existingBiz.payment_methods ?? ['pago-movil'],
            has_delivery: Boolean(body.has_delivery),
            welcome_message:
              String(body.welcome_message ?? '').trim() || existingBiz.welcome_message,
            plan,
            billing_cycle: billingCycle,
            trial_expires_at: trialExpiresAt,
            has_aipos_express: Boolean(body.has_aipos_express),
            status: plan === 'free' ? 'active' : 'pending',
            owner_info: ownerInfoPayload,
            metadata: mergedMeta,
            updated_at: new Date().toISOString(),
          })
          .eq('id', verifyBusinessId)
          .select('*, services:business_services(*)')
          .single();

        if (updErr || !updatedRow) {
          return reply.status(500).send({ error: updErr?.message || 'No se pudo actualizar el comercio.' });
        }

        await enqueueWelcomeQueueItem(supabase, {
          businessId: String((updatedRow as { id: string }).id),
          businessName: name,
          slug: String((updatedRow as { slug?: string }).slug || existingBiz.slug),
          whatsappPhone: whatsapp,
          zoneId,
          sectorLabel: customSector || sector,
          pin,
          sourceContext: 'public_verify_business_auto_queue',
        });

        return reply.status(200).send({
          merchant: merchantRow,
          business: updatedRow,
          pin,
          updated_existing: true,
        });
      }
    }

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
        gbp_place_id: body.gbp_place_id ? String(body.gbp_place_id).trim() : null,
        gbp_review_url: body.gbp_review_url ? String(body.gbp_review_url).trim() : null,
        latitude: typeof body.latitude === 'number' ? body.latitude : null,
        longitude: typeof body.longitude === 'number' ? body.longitude : null,
        whatsapp_phone: whatsapp,
        merchant_pin: pin,
        cover_image_url:
          String(body.cover_image_url ?? '').trim() ||
          'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=900&q=80',
        gallery_urls: Array.isArray(body.gallery_urls) ? body.gallery_urls.slice(0, 15) : [],
        payment_methods: Array.isArray(body.payment_methods) && body.payment_methods.length > 0
          ? body.payment_methods
          : ['pago-movil'],
        has_delivery: Boolean(body.has_delivery),
        ...(body.schedule && typeof body.schedule === 'object' ? { schedule: body.schedule } : {}),
        welcome_message:
          String(body.welcome_message ?? '').trim() ||
          '¡Hola! Escríbenos por aquí y te atendemos enseguida.',
        plan,
        billing_cycle: billingCycle,
        trial_expires_at: trialExpiresAt,
        is_verified: false,
        has_aipos_express: Boolean(body.has_aipos_express),
        status: plan === 'free' ? 'active' : 'pending',
        baseline_rating: typeof body.baseline_rating === 'number' ? body.baseline_rating : null,
        baseline_reviews_count:
          typeof body.baseline_reviews_count === 'number' ? body.baseline_reviews_count : 0,
        google_reviews: Array.isArray(body.google_reviews) ? body.google_reviews : [],
        google_reviews_per_rating:
          body.google_reviews_per_rating && typeof body.google_reviews_per_rating === 'object'
            ? body.google_reviews_per_rating
            : {},
        google_maps_reviews_url: body.google_maps_reviews_url
          ? String(body.google_maps_reviews_url).trim()
          : null,
        metadata: {
          ...(body.metadata && typeof body.metadata === 'object'
            ? (body.metadata as Record<string, unknown>)
            : {}),
          ...(identityVerification ? { identity_verification: identityVerification } : {}),
        },
        owner_info: ownerInfoPayload,
      })
      .select('*, services:business_services(*)')
      .single();

    if (bizErr || !bizRow) {
      return reply.status(500).send({ error: bizErr?.message || 'No se pudo crear la vitrina del comercio.' });
    }

    await enqueueWelcomeQueueItem(supabase, {
      businessId: String((bizRow as { id: string }).id),
      businessName: name,
      slug,
      whatsappPhone: whatsapp,
      zoneId,
      sectorLabel: customSector || sector,
      pin,
      sourceContext: 'public_publish_business_auto_queue',
    });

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

  // 4. Resolver enlace compartido de Google Business (share.google) o Google Maps (maps.app.goo.gl)
  app.post('/public/resolve-google-link', async (req, reply) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawUrl = String(body.url ?? '').trim();
    if (!rawUrl || rawUrl.length > 1000) {
      return reply.status(400).send({ error: 'Enlace de Google inválido.' });
    }

    let parsedInput: URL;
    try {
      parsedInput = new URL(rawUrl);
    } catch {
      return reply.status(400).send({ error: 'Formato de URL inválido.' });
    }

    const host = parsedInput.hostname.toLowerCase();
    const allowedHosts = new Set([
      'share.google',
      'maps.app.goo.gl',
      'goo.gl',
      'g.co',
      'google.com',
      'www.google.com',
      'maps.google.com',
      'google.co.ve',
      'www.google.co.ve',
    ]);
    if (
      (parsedInput.protocol !== 'https:' && parsedInput.protocol !== 'http:') ||
      (!allowedHosts.has(host) && !host.endsWith('.google.com'))
    ) {
      return reply.status(400).send({
        error: 'Solo se permiten enlaces oficiales de Google (share.google o maps.app.goo.gl).',
      });
    }

    let finalUrl = rawUrl;
    let html = '';
    try {
      const res = await fetch(rawUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(8_000),
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'es-VE,es;q=0.9,en;q=0.8',
        },
      });
      finalUrl = res.url || rawUrl;
      html = await res.text().catch(() => '');
    } catch {
      // Si falla el fetch directo, intentamos parsear el URL original
    }

    if (finalUrl.includes('share.google/error')) {
      return reply.status(422).send({
        error: 'Ese enlace share.google no es válido o expiró. Copia nuevamente el enlace desde Google.',
      });
    }

    const extractMeta = (prop: string): string => {
      const m1 = html.match(
        new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i'),
      );
      if (m1?.[1]) return m1[1].trim();
      const m2 = html.match(
        new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, 'i'),
      );
      return m2?.[1]?.trim() ?? '';
    };

    const ogUrl = extractMeta('og:url');
    const ogTitle = extractMeta('og:title');
    const rawOgDesc = extractMeta('og:description');
    const ogDesc = /find local businesses|view maps and get driving directions/i.test(rawOgDesc)
      ? ''
      : rawOgDesc;
    const titleTagMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const titleTag = titleTagMatch?.[1]?.trim() ?? '';

    const candidateUrls = [finalUrl, ogUrl, rawUrl].filter(Boolean);
    let latitude: number | undefined;
    let longitude: number | undefined;
    let cid: string | undefined;
    let placeId: string | undefined;
    let dataId: string | undefined;
    let nameFromUrl = '';
    const extractedPhotoRefs: string[] = [];

    for (const u of candidateUrls) {
      if (latitude === undefined || longitude === undefined) {
        const exactMatch = u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
        const atMatch = u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
        const llMatch = u.match(/[?&](?:ll|center)=(-?\d+\.\d+),(-?\d+\.\d+)/);
        const m = exactMatch ?? atMatch ?? llMatch;
        if (m) {
          latitude = Number(m[1]);
          longitude = Number(m[2]);
        }
      }
      if (!cid) {
        const cidMatch = u.match(/[?&](?:cid|ludocid)=(\d+)/);
        if (cidMatch?.[1]) cid = cidMatch[1];
      }
      if (!dataId) {
        const didMatch = u.match(/(0x[0-9a-f]+:0x[0-9a-f]+)/i);
        if (didMatch?.[1]) dataId = didMatch[1];
      }
      if (!placeId) {
        const pidMatch = u.match(/(ChIJ[A-Za-z0-9_-]{10,})/);
        if (pidMatch?.[1]) placeId = pidMatch[1];
      }
      // Extraer imagen HD referenciada en !6shttps%3A%2F%2Flh3.googleusercontent.com%2F...
      const s6Match = u.match(/!6s(https?(?::|%3A)[^!]+)/i);
      if (s6Match?.[1]) {
        try {
          const decodedImg = decodeURIComponent(s6Match[1]);
          if (/^https?:\/\//i.test(decodedImg)) {
            extractedPhotoRefs.push(upgradeGoogleMediaUrl(decodedImg));
          }
        } catch {
          // ignore malformed uri component
        }
      }
      if (!nameFromUrl) {
        const placeMatch = u.match(/\/maps\/place\/([^/?#]+)/i);
        if (placeMatch?.[1]) {
          nameFromUrl = decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
        } else {
          try {
            const parsedCand = new URL(u);
            const q = parsedCand.searchParams.get('q') ?? parsedCand.searchParams.get('query') ?? '';
            if (q && !/^-?\d+\.\d+\s*,\s*-?\d+\.\d+$/.test(q.trim())) {
              nameFromUrl = q.trim();
            }
          } catch {
            // ignore
          }
        }
      }
    }

    const cleanTitle = (raw: string) =>
      raw
        .replace(/\s*[-·|]\s*(Google Maps|Google Search|Buscar con Google|Google).*$/i, '')
        .replace(/&amp;/g, '&')
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .trim();

    const resolvedName =
      nameFromUrl || cleanTitle(ogTitle) || cleanTitle(titleTag) || 'Comercio desde Google';

    // 4.1 Buscar primero en caché de raw_businesses por cid o place_id
    if (cid || placeId) {
      let query = supabase
        .from('raw_businesses')
        .select('*')
        .limit(1);
      if (cid && placeId) {
        query = query.or(`cid.eq.${cid},place_id.eq.${placeId}`);
      } else if (cid) {
        query = query.eq('cid', cid);
      } else if (placeId) {
        query = query.eq('place_id', placeId);
      }
      const { data: cached } = await query;
      const hit = Array.isArray(cached) ? cached[0] : null;
      if (hit) {
        const rawPhotos = Array.isArray(hit.photos_urls) ? (hit.photos_urls as string[]) : [];
        const mergedPhotos = Array.from(new Set([...extractedPhotoRefs, ...rawPhotos])).slice(0, 15);
        return reply.send({
          resolved_url: finalUrl,
          source: 'cache',
          name: String(hit.name ?? resolvedName),
          category: hit.category ?? undefined,
          suggested_category: hit.suggested_category ?? undefined,
          address_short: hit.address_raw ?? undefined,
          landmark_reference: hit.landmark_reference ?? undefined,
          latitude: typeof hit.latitude === 'number' ? hit.latitude : latitude,
          longitude: typeof hit.longitude === 'number' ? hit.longitude : longitude,
          whatsapp_phone: hit.whatsapp_e164 ?? undefined,
          instagram_handle: hit.instagram_handle ?? undefined,
          website: hit.website ?? undefined,
          cid: hit.cid ?? cid,
          place_id: hit.place_id ?? placeId,
          data_id: dataId,
          rating: hit.rating ?? undefined,
          reviews_count: hit.reviews_count ?? undefined,
          reviews_link: hit.reviews_link ?? undefined,
          plus_code: hit.plus_code ?? undefined,
          price_range: hit.price_range ?? undefined,
          photos_urls: mergedPhotos,
          google_reviews: Array.isArray(hit.google_reviews) ? hit.google_reviews : undefined,
          reviews_per_rating: hit.reviews_per_rating ?? undefined,
          about_raw: hit.about_raw ?? undefined,
          raw_payload: hit.raw_payload ?? undefined,
        });
      }
    }

    // 4.2 Enriquecimiento puntual vía gosom si tenemos nombre y coordenadas
    if (
      resolvedName &&
      resolvedName !== 'Comercio desde Google' &&
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
    ) {
      try {
        const places = await Promise.race([
          fetchBlockViaGosom({
            lat: latitude,
            lng: longitude,
            radiusMeters: 150,
            categories: [resolvedName],
            jobLabel: `resolve-link-${Date.now()}`,
            enrichFullGbp: false,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('gosom_timeout')), 22_000),
          ),
        ]);

        const lowerTarget = resolvedName.toLowerCase();
        const best =
          places.find((p) => cid && p.cid === cid) ??
          places.find((p) => placeId && p.place_id === placeId) ??
          places.find((p) => p.name.toLowerCase().includes(lowerTarget.slice(0, 12))) ??
          places[0];

        if (best) {
          const digits = (best.phone_raw ?? '').replace(/\D/g, '');
          let veWhatsapp: string | undefined;
          if (digits.startsWith('58') && digits.length === 12) veWhatsapp = `0${digits.slice(2)}`;
          else if (digits.startsWith('04') && digits.length === 11) veWhatsapp = digits;
          else if (digits.startsWith('4') && digits.length === 10) veWhatsapp = `0${digits}`;

          const bestPhotos = Array.from(
            new Set([...extractedPhotoRefs, ...(best.photos_urls ?? [])]),
          ).slice(0, 15);
          return reply.send({
            resolved_url: best.google_maps_url || finalUrl,
            source: 'gosom',
            name: best.name || resolvedName,
            category: best.category,
            suggested_category: best.suggested_category,
            address_short: best.address_raw || ogDesc || undefined,
            landmark_reference: best.address_raw || undefined,
            latitude: Number.isFinite(best.latitude) ? best.latitude : latitude,
            longitude: Number.isFinite(best.longitude) ? best.longitude : longitude,
            whatsapp_phone: veWhatsapp,
            website: best.website || undefined,
            cid: best.cid || cid,
            place_id: best.place_id || placeId,
            data_id: dataId,
            rating: best.rating,
            reviews_count: best.reviews_count,
            reviews_link: best.reviews_link,
            plus_code: best.plus_code,
            price_range: best.price_range,
            photos_urls: bestPhotos,
            google_reviews: best.google_reviews,
            reviews_per_rating: best.reviews_per_rating,
            about_raw: best.about_raw,
            raw_payload: best.raw_payload,
          });
        }
      } catch {
        // Fallback inmediato a metadatos extraídos de la URL
      }
    }

    return reply.send({
      resolved_url: finalUrl,
      source: 'url_metadata',
      name: resolvedName,
      address_short: ogDesc || undefined,
      landmark_reference: ogDesc || undefined,
      latitude,
      longitude,
      cid,
      place_id: placeId,
      data_id: dataId,
      photos_urls: Array.from(new Set(extractedPhotoRefs)),
    });
  });

  // 5. Consulta segura de identidad venezolana (aipos-api CI-VE) con límite de tasa por IP (sin doble CAPTCHA en UI)
  const ciRateMap = new Map<string, { count: number; resetAt: number }>();
  app.post('/public/ci-ve', async (req, reply) => {
    const now = Date.now();
    const clientIp = req.ip || 'unknown';
    const currentRate = ciRateMap.get(clientIp);
    if (!currentRate || currentRate.resetAt < now) {
      ciRateMap.set(clientIp, { count: 1, resetAt: now + 60_000 });
    } else if (currentRate.count >= 10) {
      return reply.status(429).send({
        status: 429,
        error: 'Demasiadas consultas seguidas de cédula. Espera unos segundos e intenta de nuevo.',
      });
    } else {
      currentRate.count += 1;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    if (typeof body.turnstileToken === 'string' && body.turnstileToken.trim().length > 0) {
      const turnstile = await verifyTurnstileToken(body.turnstileToken, req.ip);
      if (!turnstile.ok) {
        return reply.status(403).send({
          status: 403,
          error: turnstile.error || 'No se pudo validar el token de seguridad.',
        });
      }
    }

    const cleanCedula = String(body.cedula ?? '').replace(/\D/g, '');
    if (cleanCedula.length < 6 || cleanCedula.length > 10) {
      return reply.status(400).send({
        status: 400,
        error: 'Ingresa un número de cédula venezolana válido (solo dígitos, 6 a 10 caracteres).',
      });
    }

    try {
      const apiRes = await fetch('https://aipos-api.vercel.app/api/endpoints/ci-ve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cedula: cleanCedula }),
        signal: AbortSignal.timeout(12_000),
      });
      const json = (await apiRes.json().catch(() => ({}))) as {
        status?: number;
        nombres?: string;
        apellidos?: string;
        rif?: string;
        cedula?: string;
        estado?: string;
        error?: string;
      };

      if (!apiRes.ok) {
        return reply.status(apiRes.status).send({
          status: json.status ?? apiRes.status,
          error:
            json.error ||
            (apiRes.status === 404
              ? 'Cédula no encontrada en el registro civil.'
              : apiRes.status === 429
                ? 'Límite de consultas alcanzado. Intente en 10 segundos.'
                : `Error consultando cédula (HTTP ${apiRes.status}).`),
        });
      }

      return reply.status(200).send({
        status: 200,
        nombres: String(json.nombres ?? '').trim(),
        apellidos: String(json.apellidos ?? '').trim(),
        rif: String(json.rif ?? '').trim(),
        cedula: String(json.cedula ?? cleanCedula).trim(),
        estado: String(json.estado ?? '').trim(),
      });
    } catch {
      return reply.status(502).send({
        status: 502,
        error: 'No se pudo conectar con el servicio de validación de cédula CI-VE.',
      });
    }
  });
}
