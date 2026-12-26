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
            gbp_place_id: body.gbp_place_id ? String(body.gbp_place_id).trim() : existingBiz.gbp_place_id ?? null,
            gbp_review_url: body.gbp_review_url ? String(body.gbp_review_url).trim() : existingBiz.gbp_review_url ?? null,
            baseline_rating:
              typeof body.baseline_rating === 'number'
                ? body.baseline_rating
                : existingBiz.baseline_rating ?? null,
            baseline_reviews_count:
              typeof body.baseline_reviews_count === 'number'
                ? Math.max(Number(existingBiz.baseline_reviews_count ?? 0), body.baseline_reviews_count)
                : existingBiz.baseline_reviews_count ?? 0,
            google_reviews:
              Array.isArray(body.google_reviews) && body.google_reviews.length > 0
                ? body.google_reviews
                : existingBiz.google_reviews ?? [],
            google_reviews_per_rating:
              body.google_reviews_per_rating &&
              typeof body.google_reviews_per_rating === 'object' &&
              Object.keys(body.google_reviews_per_rating as Record<string, unknown>).length > 0
                ? body.google_reviews_per_rating
                : existingBiz.google_reviews_per_rating ?? {},
            google_maps_reviews_url: body.google_maps_reviews_url
              ? String(body.google_maps_reviews_url).trim()
              : existingBiz.google_maps_reviews_url ?? null,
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
        const qCoordMatch = u.match(/[?&](?:q|query)=[^&]*?(?:%20|\s|\+|,|%2C|=)(-?\d{1,2}\.\d+)(?:%2C|,)\s*(-?\d{1,3}\.\d+)/i);
        const m = exactMatch ?? atMatch ?? llMatch ?? qCoordMatch;
        if (m) {
          const latCand = Number(m[1]);
          const lngCand = Number(m[2]);
          if (Number.isFinite(latCand) && Number.isFinite(lngCand) && Math.abs(latCand) <= 90 && Math.abs(lngCand) <= 180) {
            latitude = latCand;
            longitude = lngCand;
          }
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
            enrichFullGbp: true,
            maxPhase2Places: 2,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('gosom_timeout')), 35_000),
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
            reviews_link:
              best.reviews_link ||
              (best.place_id || placeId
                ? `https://search.google.com/local/reviews?placeid=${encodeURIComponent(best.place_id || placeId!)}&hl=es`
                : undefined),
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

  // 6. Sincronizar ficha completa desde Google Business (reseñas, calificación, fotos, horarios y metadata)
  // Autorización estricta Opción A: solo Admin autenticado o Comerciante dueño del negocio.
  const isGenericFallbackImage = (url: unknown): boolean => {
    const clean = String(url ?? '').trim();
    if (!clean) return true;
    return /images\.unsplash\.com\/photo-(?:1556740738-b6a63e27c4df|1556742049-0cfed4f6a45d|1486262715619-67b85e0b08d3|1585747860715-2ba37e788b70|1555396273-367ea4eb4db5|1597872200969-2b65d56bd16b|1581092160607-ee22621dd758|1558002038-1055907df827|1587854692152-cbe660dbde88)/i.test(
      clean,
    );
  };

  const getCaracasIsoNow = (): string => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Caracas',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const map: Record<string, string> = {};
    for (const p of parts) map[p.type] = p.value;
    const hh = map.hour === '24' ? '00' : map.hour;
    return `${map.year}-${map.month}-${map.day}T${hh}:${map.minute}:${map.second}-04:00`;
  };

  const hasConfiguredSchedule = (schedule: unknown): boolean => {
    if (!schedule || typeof schedule !== 'object') return false;
    const s = schedule as Record<string, { open?: string; close?: string; closed?: boolean }>;
    return Object.values(s).some((slot) => Boolean(slot && !slot.closed && slot.open && slot.close));
  };

  const parseSpanishHoursToSchedule = (
    rawHours: Record<string, unknown> | undefined,
  ): Record<string, { open: string; close: string; closed: boolean }> | null => {
    if (!rawHours || typeof rawHours !== 'object' || Object.keys(rawHours).length === 0) {
      return null;
    }
    const dayMap: Record<string, string> = {
      lunes: 'mon',
      monday: 'mon',
      martes: 'tue',
      tuesday: 'tue',
      miercoles: 'wed',
      miércoles: 'wed',
      wednesday: 'wed',
      jueves: 'thu',
      thursday: 'thu',
      viernes: 'fri',
      friday: 'fri',
      sabado: 'sat',
      sábado: 'sat',
      saturday: 'sat',
      domingo: 'sun',
      sunday: 'sun',
    };
    const to24h = (token: string): string | null => {
      const m = token
        .replace(/[\u202f\u00a0]/g, ' ')
        .toLowerCase()
        .trim()
        .match(/^(\d{1,2})(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)?$/);
      if (!m) return null;
      let h = Number(m[1]);
      const min = m[2] ?? '00';
      const mer = (m[3] ?? '').replace(/[\s.]/g, '');
      if (mer === 'pm' && h < 12) h += 12;
      if (mer === 'am' && h === 12) h = 0;
      if (!Number.isFinite(h) || h < 0 || h > 23) return null;
      return `${String(h).padStart(2, '0')}:${min}`;
    };

    const result: Record<string, { open: string; close: string; closed: boolean }> = {};
    let parsedAny = false;
    for (const [k, v] of Object.entries(rawHours)) {
      const dayKey = dayMap[k.trim().toLowerCase()];
      if (!dayKey) continue;
      const firstVal = Array.isArray(v) ? String(v[0] ?? '') : String(v ?? '');
      const cleanVal = firstVal.replace(/[\u202f\u00a0]/g, ' ').trim();
      if (!cleanVal || /cerrado|closed/i.test(cleanVal)) {
        result[dayKey] = { open: '08:00', close: '18:00', closed: true };
        parsedAny = true;
        continue;
      }
      if (/24\s*horas|open 24 hours/i.test(cleanVal)) {
        result[dayKey] = { open: '00:00', close: '23:59', closed: false };
        parsedAny = true;
        continue;
      }
      const rangeParts = cleanVal.split(/\s*[–—-]\s*/);
      if (rangeParts.length >= 2) {
        const open = to24h(rangeParts[0]!);
        const close = to24h(rangeParts[1]!);
        if (open && close) {
          result[dayKey] = { open, close, closed: false };
          parsedAny = true;
        }
      }
    }
    return parsedAny ? result : null;
  };

  app.post('/public/businesses/:businessId/sync-google-reviews', async (req, reply) => {
    const { businessId } = req.params as { businessId: string };
    const body = (req.body ?? {}) as Record<string, unknown>;
    const cleanId = String(businessId ?? '').trim();
    if (!cleanId) {
      return reply.status(400).send({ error: 'ID de comercio inválido.' });
    }

    // Verificar autorización: Admin JWT o Merchant Phone+PIN dueño del comercio
    const authHeader = String(req.headers.authorization ?? '').trim();
    const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : String(body.admin_access_token ?? '').trim();
    const merchantPhone = normalizeVenezuelanPhone(String(body.merchant_phone ?? ''));
    const merchantPin = String(body.merchant_pin ?? '').trim();

    let authorizedRole: 'admin' | 'merchant' | null = null;
    if (bearerToken && bearerToken.length > 20) {
      try {
        const ADMIN_ROLES = new Set(['super_admin', 'admin', 'data_loader']);
        let authUser: {
          id?: string;
          email?: string;
          user_metadata?: Record<string, unknown>;
          app_metadata?: Record<string, unknown>;
        } | null = null;

        const { data: userRes, error: userErr } = await supabase.auth.getUser(bearerToken);
        if (!userErr && userRes?.user?.id) {
          authUser = {
            id: userRes.user.id,
            email: userRes.user.email,
            user_metadata: userRes.user.user_metadata as Record<string, unknown> | undefined,
            app_metadata: userRes.user.app_metadata as Record<string, unknown> | undefined,
          };
        } else {
          // Fallback directo a GoTrue interno
          const gotrueBase = (process.env.GOTRUE_URL ?? 'http://esmasbarato-auth:9999').replace(/\/+$/, '');
          const gtRes = await fetch(`${gotrueBase}/user`, {
            headers: {
              Authorization: `Bearer ${bearerToken}`,
              apikey: SCANNER_CONFIG.supabaseServiceRoleKey,
            },
            signal: AbortSignal.timeout(6_000),
          });
          if (gtRes.ok) {
            authUser = (await gtRes.json()) as {
              id?: string;
              email?: string;
              user_metadata?: Record<string, unknown>;
              app_metadata?: Record<string, unknown>;
            };
          }
        }

        if (authUser?.id) {
          const metaRole = String(authUser.user_metadata?.admin_role ?? '').trim();
          const appRole = String(authUser.app_metadata?.admin_role ?? '').trim();
          if (ADMIN_ROLES.has(metaRole) || ADMIN_ROLES.has(appRole)) {
            authorizedRole = 'admin';
          } else {
            const { data: profileRow } = await supabase
              .from('profiles')
              .select('role')
              .eq('id', authUser.id)
              .maybeSingle();
            const profileRole = String((profileRow as { role?: string } | null)?.role ?? '').trim();
            if (ADMIN_ROLES.has(profileRole)) {
              authorizedRole = 'admin';
            }
          }
        }
      } catch {
        // continuar validando como comerciante si aplica
      }
    }

    if (!authorizedRole && merchantPhone.length >= 10 && merchantPin.length >= 4) {
      const { data: matchedBizId } = await supabase.rpc('verify_merchant_pin_rpc', {
        p_phone: merchantPhone,
        p_pin: merchantPin,
      });
      if (matchedBizId && String(matchedBizId) === cleanId) {
        authorizedRole = 'merchant';
      }
    }

    if (!authorizedRole) {
      return reply.status(401).send({
        error: 'Solo el administrador o el comerciante dueño pueden actualizar la ficha desde Google.',
      });
    }

    const { data: biz, error: bizErr } = await supabase
      .from('businesses')
      .select('*, services:business_services(*)')
      .eq('id', cleanId)
      .maybeSingle();

    if (bizErr) {
      return reply.status(500).send({ error: bizErr.message });
    }
    if (!biz) {
      return reply.status(404).send({ error: 'Comercio no encontrado.' });
    }

    const bizName = String(biz.name ?? '').trim();
    const bizLat = typeof biz.latitude === 'number' ? biz.latitude : undefined;
    const bizLng = typeof biz.longitude === 'number' ? biz.longitude : undefined;
    const bizPlaceId = typeof biz.gbp_place_id === 'string' ? biz.gbp_place_id.trim() : '';
    const bizMapsUrl = typeof biz.maps_url === 'string' ? biz.maps_url.trim() : '';
    const requestedGoogleUrl = typeof body.google_url === 'string' ? body.google_url.trim() : '';
    const syncMode =
      body.sync_mode === 'sector' || body.sync_mode === 'block' ? body.sync_mode : 'single';
    const syncStructure = Boolean(requestedGoogleUrl || body.sync_structure === true);
    const fetchAllReviews = body.fetch_all_reviews !== false;

    const writeSyncLog = async (entry: {
      status: 'ok' | 'error';
      error_message?: string | null;
      rating?: number | null;
      reviews_count?: number;
      google_reviews_saved?: number;
      google_reviews_new?: number;
      photos_added?: number;
      structure_updated?: boolean;
    }) => {
      try {
        await supabase.from('google_sync_logs').insert({
          business_id: cleanId,
          zone_id: (biz.zone_id as string | null) ?? null,
          sector_id: (biz.sector_id as string | null) ?? null,
          block_id: (biz.block_id as string | null) ?? null,
          business_name: bizName || 'Comercio',
          sector_label: String(biz.custom_sector || biz.sector || ''),
          sync_mode: syncMode,
          status: entry.status,
          error_message: entry.error_message ?? null,
          rating: entry.rating ?? null,
          reviews_count: entry.reviews_count ?? 0,
          google_reviews_saved: entry.google_reviews_saved ?? 0,
          google_reviews_new: entry.google_reviews_new ?? 0,
          photos_added: entry.photos_added ?? 0,
          structure_updated: Boolean(entry.structure_updated),
          synced_at: getCaracasIsoNow(),
        });
      } catch {
        // No bloquear respuesta si falla el log
      }
    };

    // Cooldown suave (solo comerciante; admin puede forzar)
    const prevMeta =
      biz.metadata && typeof biz.metadata === 'object'
        ? (biz.metadata as Record<string, unknown>)
        : {};
    const prevReviewsSummary =
      prevMeta.reviews_summary && typeof prevMeta.reviews_summary === 'object'
        ? (prevMeta.reviews_summary as Record<string, unknown>)
        : {};
    if (authorizedRole === 'merchant' && body.force !== true && typeof prevReviewsSummary.last_synced_at === 'string') {
      const lastSyncMs = Date.parse(prevReviewsSummary.last_synced_at);
      if (Number.isFinite(lastSyncMs) && Date.now() - lastSyncMs < 30 * 60_000) {
        return reply.status(429).send({
          error: 'Esta ficha se actualizó hace menos de 30 minutos. Intenta más tarde.',
        });
      }
    }

    // Determinar URL/coordenadas de búsqueda
    let searchUrl = requestedGoogleUrl;
    if (!searchUrl) {
      if (bizMapsUrl && /\/maps\/place\//i.test(bizMapsUrl)) {
        searchUrl = bizMapsUrl;
      } else if (bizPlaceId && bizLat !== undefined && bizLng !== undefined) {
        searchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${bizName} ${bizLat},${bizLng}`,
        )}&query_place_id=${encodeURIComponent(bizPlaceId)}`;
      } else if (bizLat !== undefined && bizLng !== undefined && Number.isFinite(bizLat) && Number.isFinite(bizLng)) {
        searchUrl = `https://www.google.com/maps/place/${encodeURIComponent(bizName)}/@${bizLat},${bizLng},17z`;
      } else if (bizMapsUrl) {
        searchUrl = bizMapsUrl;
      }
    }

    if (!searchUrl) {
      const errMsg =
        'Este comercio no tiene coordenadas ni enlace de Google Maps. Pega un enlace share.google o maps.app.goo.gl.';
      await writeSyncLog({ status: 'error', error_message: errMsg });
      return reply.status(400).send({ error: errMsg });
    }

    // Resolver redirecciones si es un enlace corto
    let finalUrl = searchUrl;
    if (/share\.google|maps\.app\.goo\.gl|goo\.gl|g\.co/i.test(searchUrl)) {
      try {
        const redirRes = await fetch(searchUrl, {
          method: 'GET',
          redirect: 'follow',
          signal: AbortSignal.timeout(8_000),
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'Accept-Language': 'es-VE,es;q=0.9,en;q=0.8',
          },
        });
        if (redirRes.url) finalUrl = redirRes.url;
      } catch {
        // continuar con searchUrl original
      }
    }

    const extractCoords = (u: string): { lat?: number; lng?: number } => {
      const m =
        u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ??
        u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ??
        u.match(/[?&](?:ll|center)=(-?\d+\.\d+),(-?\d+\.\d+)/) ??
        u.match(/[?&](?:q|query)=[^&]*?(?:%20|\s|\+|,|%2C|=)(-?\d{1,2}\.\d+)(?:%2C|,)\s*(-?\d{1,3}\.\d+)/i);
      if (!m) return {};
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        return {};
      }
      return { lat, lng };
    };
    const urlCoords = extractCoords(finalUrl);
    const targetLat = Number.isFinite(urlCoords.lat) ? urlCoords.lat! : bizLat;
    const targetLng = Number.isFinite(urlCoords.lng) ? urlCoords.lng! : bizLng;
    const targetCid = finalUrl.match(/[?&](?:cid|ludocid)=(\d+)/)?.[1];
    const targetPlaceId = finalUrl.match(/(ChIJ[A-Za-z0-9_-]{10,})/)?.[1] || bizPlaceId || undefined;

    if (
      targetLat === undefined ||
      targetLng === undefined ||
      !Number.isFinite(targetLat) ||
      !Number.isFinite(targetLng) ||
      Math.abs(targetLat) > 90 ||
      Math.abs(targetLng) > 180
    ) {
      const errMsg = 'No se pudieron determinar coordenadas válidas para buscar este comercio en Google.';
      await writeSyncLog({ status: 'error', error_message: errMsg });
      return reply.status(400).send({ error: errMsg });
    }

    const placeQueryKeyword = /\/maps\/place\//i.test(finalUrl) ? finalUrl : bizName;
    let places: Awaited<ReturnType<typeof fetchBlockViaGosom>> = [];
    try {
      places = await Promise.race([
        fetchBlockViaGosom({
          lat: targetLat,
          lng: targetLng,
          radiusMeters: 200,
          categories: [placeQueryKeyword],
          jobLabel: `sync-biz-${cleanId.slice(0, 8)}-${Date.now()}`,
          enrichFullGbp: true,
          maxPhase2Places: 2,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('gosom_timeout')), 45_000),
        ),
      ]);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Error consultando Google Business.';
      const friendly =
        rawMsg === 'gosom_timeout'
          ? 'Google Business tardó demasiado en responder. Intenta nuevamente en unos segundos.'
          : rawMsg;
      await writeSyncLog({ status: 'error', error_message: friendly });
      return reply.status(502).send({ error: friendly });
    }

    const norm = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
    const targetNameNorm = norm(bizName);
    const best =
      places.find((p) => targetCid && p.cid === targetCid) ??
      places.find((p) => targetPlaceId && p.place_id === targetPlaceId) ??
      places.find((p) => {
        const pn = norm(p.name);
        return pn && targetNameNorm && (pn.includes(targetNameNorm.slice(0, 14)) || targetNameNorm.includes(pn.slice(0, 14)));
      }) ??
      places[0];

    if (!best) {
      const errMsg =
        'No encontramos coincidencia en Google Maps. Prueba pegando el enlace share.google del comercio.';
      await writeSyncLog({ status: 'error', error_message: errMsg });
      return reply.status(502).send({ error: errMsg });
    }

    // Scraping extendido (hasta 150 reseñas) vía Playwright en esmasbarato-enricher
    let playwrightReviews: Array<Record<string, unknown>> = [];
    const scrapePlaceUrl = best.google_maps_url || (/\/maps\/place\//i.test(finalUrl) ? finalUrl : '');
    if (fetchAllReviews && scrapePlaceUrl && (best.reviews_count ?? 0) > 5) {
      try {
        const scrRes = await fetch(`${SCANNER_CONFIG.enricherApiUrl}/scrape-reviews`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(40_000),
          body: JSON.stringify({
            place_url: scrapePlaceUrl,
            max_reviews: Math.min(200, Math.max(20, best.reviews_count || 150)),
          }),
        });
        if (scrRes.ok) {
          const scrJson = (await scrRes.json()) as {
            ok?: boolean;
            reviews?: Array<Record<string, unknown>>;
          };
          if (scrJson.ok && Array.isArray(scrJson.reviews)) {
            playwrightReviews = scrJson.reviews;
          }
        }
      } catch {
        // Degradación segura: conservar reseñas de Gosom
      }
    }

    // Fusionar reseñas deduplicando por review_id o author_name + comment
    const existingReviews = Array.isArray(biz.google_reviews)
      ? (biz.google_reviews as Array<Record<string, unknown>>)
      : [];
    const gosomReviews = Array.isArray(best.google_reviews)
      ? (best.google_reviews as unknown as Array<Record<string, unknown>>)
      : [];
    const incomingReviews = [...playwrightReviews, ...gosomReviews];
    const reviewKey = (r: Record<string, unknown>) => {
      const rid = String(r.review_id ?? '').trim();
      if (rid) return `id:${rid}`;
      return `txt:${norm(String(r.author_name ?? ''))}|${norm(String(r.comment ?? '')).slice(0, 80)}`;
    };
    const seenReviewKeys = new Set(existingReviews.map(reviewKey));
    let googleReviewsNew = 0;
    const mergedReviews = [...existingReviews];
    for (const rev of incomingReviews) {
      const k = reviewKey(rev);
      if (!seenReviewKeys.has(k)) {
        seenReviewKeys.add(k);
        mergedReviews.unshift(rev);
        googleReviewsNew += 1;
      }
    }

    // Fusionar fotos HD (preservar existentes reales y añadir nuevas de Google)
    const existingCover = typeof biz.cover_image_url === 'string' ? biz.cover_image_url.trim() : '';
    const existingGallery = Array.isArray(biz.gallery_urls)
      ? (biz.gallery_urls as string[]).filter((u) => typeof u === 'string' && u.trim().length > 0)
      : [];
    const existingRealSet = new Set(
      [existingCover, ...existingGallery].filter((u) => u && !isGenericFallbackImage(u)),
    );
    const incomingPhotos = (best.photos_urls ?? [])
      .map((u) => upgradeGoogleMediaUrl(u))
      .filter((u) => u.startsWith('http'));
    let photosAdded = 0;
    const nextGalleryList = existingGallery.filter((u) => !isGenericFallbackImage(u));
    for (const pUrl of incomingPhotos) {
      if (!existingRealSet.has(pUrl)) {
        existingRealSet.add(pUrl);
        nextGalleryList.push(pUrl);
        photosAdded += 1;
      }
    }

    let nextCoverUrl = existingCover;
    if (isGenericFallbackImage(nextCoverUrl) && incomingPhotos.length > 0) {
      nextCoverUrl = incomingPhotos[0]!;
    }
    const finalGalleryUrls = Array.from(new Set(nextGalleryList))
      .filter((u) => u !== nextCoverUrl)
      .slice(0, 20);

    const syncedAt = getCaracasIsoNow();
    const resolvedPlaceId = best.place_id || targetPlaceId || null;
    const resolvedReviewsLink =
      best.reviews_link ||
      (typeof biz.google_maps_reviews_url === 'string' ? biz.google_maps_reviews_url.trim() : '') ||
      (resolvedPlaceId
        ? `https://search.google.com/local/reviews?placeid=${encodeURIComponent(resolvedPlaceId)}&hl=es`
        : null);
    const nextReviewsCount = Math.max(
      Number(biz.baseline_reviews_count ?? 0),
      Number(best.reviews_count ?? 0),
      mergedReviews.length,
    );
    const nextRating =
      typeof best.rating === 'number' && Number.isFinite(best.rating) && best.rating > 0
        ? best.rating
        : typeof biz.baseline_rating === 'number'
          ? biz.baseline_rating
          : null;
    const incomingPerRating =
      best.reviews_per_rating && Object.keys(best.reviews_per_rating).length > 0
        ? best.reviews_per_rating
        : null;
    const nextPerRating =
      incomingPerRating ??
      (biz.google_reviews_per_rating && typeof biz.google_reviews_per_rating === 'object'
        ? biz.google_reviews_per_rating
        : {});

    const prevLocation =
      prevMeta.location && typeof prevMeta.location === 'object'
        ? (prevMeta.location as Record<string, unknown>)
        : {};
    const prevGoogleProfile =
      prevMeta.google_profile && typeof prevMeta.google_profile === 'object'
        ? (prevMeta.google_profile as Record<string, unknown>)
        : {};
    const prevAttrs =
      prevMeta.attributes && typeof prevMeta.attributes === 'object'
        ? (prevMeta.attributes as Record<string, unknown>)
        : {};
    const prevMedia =
      prevMeta.media && typeof prevMeta.media === 'object'
        ? (prevMeta.media as Record<string, unknown>)
        : {};
    const bestRawPayload =
      best.raw_payload && typeof best.raw_payload === 'object'
        ? (best.raw_payload as Record<string, unknown>)
        : {};
    const bestMedia =
      bestRawPayload.media && typeof bestRawPayload.media === 'object'
        ? (bestRawPayload.media as Record<string, unknown>)
        : {};

    const nextMetadata: Record<string, unknown> = {
      ...prevMeta,
      location: {
        ...prevLocation,
        ...(best.address_raw ? { address_raw: best.address_raw } : {}),
        ...(bestRawPayload.complete_address ? { complete_address: bestRawPayload.complete_address } : {}),
        ...(best.plus_code ? { plus_code: best.plus_code } : {}),
        ...(bestRawPayload.street_view_url ? { street_view_url: bestRawPayload.street_view_url } : {}),
        ...(bestRawPayload.timezone ? { timezone: bestRawPayload.timezone } : {}),
      },
      google_profile: {
        ...prevGoogleProfile,
        ...(resolvedPlaceId ? { place_id: resolvedPlaceId } : {}),
        ...(best.cid ? { cid: best.cid } : {}),
        ...(bestRawPayload.data_id ? { data_id: bestRawPayload.data_id } : {}),
        ...(best.google_maps_url ? { google_maps_url: best.google_maps_url } : {}),
        ...(resolvedReviewsLink ? { reviews_link: resolvedReviewsLink } : {}),
        ...(typeof best.is_gbp_claimed === 'boolean' ? { is_gbp_claimed: best.is_gbp_claimed } : {}),
        ...(bestRawPayload.owner ? { owner: bestRawPayload.owner } : {}),
        ...(best.category && best.category !== 'comercio-general' ? { category_raw: best.category } : {}),
        ...(best.secondary_categories && best.secondary_categories.length > 0
          ? { secondary_categories: best.secondary_categories }
          : {}),
        ...(best.description_raw ? { description_raw: best.description_raw } : {}),
        ...(best.price_range ? { price_range: best.price_range } : {}),
        ...(best.phone_raw ? { phone_raw: best.phone_raw } : {}),
      },
      attributes: {
        ...prevAttrs,
        ...(best.about_raw ? { about_raw: best.about_raw } : {}),
        ...(best.opening_hours_raw && Object.keys(best.opening_hours_raw).length > 0
          ? { opening_hours_raw: best.opening_hours_raw }
          : {}),
      },
      reviews_summary: {
        ...prevReviewsSummary,
        ...(nextRating !== null ? { rating: nextRating } : {}),
        reviews_count: nextReviewsCount,
        reviews_per_rating: nextPerRating,
        ...(resolvedReviewsLink ? { reviews_link: resolvedReviewsLink } : {}),
        ...(bestRawPayload.review_categories_summary
          ? { review_categories: bestRawPayload.review_categories_summary }
          : {}),
        last_synced_at: syncedAt,
        last_sync_source: 'gosom',
      },
      media: {
        ...prevMedia,
        ...(nextCoverUrl ? { cover_url: nextCoverUrl } : {}),
        ...(bestMedia.street_view_url ? { street_view_url: bestMedia.street_view_url } : {}),
        ...(bestMedia.google_photos_url ? { google_photos_url: bestMedia.google_photos_url } : {}),
        ...(Array.isArray(bestMedia.photos) && bestMedia.photos.length > 0
          ? { photos: bestMedia.photos }
          : {}),
        ...(Array.isArray(bestMedia.videos) && bestMedia.videos.length > 0
          ? { videos: bestMedia.videos }
          : {}),
      },
    };

    const patch: Record<string, unknown> = {
      gbp_place_id: resolvedPlaceId,
      gbp_review_url: resolvedReviewsLink,
      google_maps_reviews_url: resolvedReviewsLink,
      maps_url: best.google_maps_url || bizMapsUrl || finalUrl,
      baseline_rating: nextRating,
      baseline_reviews_count: nextReviewsCount,
      google_reviews: mergedReviews,
      google_reviews_per_rating: nextPerRating,
      cover_image_url: nextCoverUrl,
      gallery_urls: finalGalleryUrls,
      metadata: nextMetadata,
      updated_at: syncedAt,
    };

    let structureUpdated = false;
    if (syncStructure) {
      if (best.address_raw && best.address_raw.trim().length > 0) {
        patch.landmark_reference = best.address_raw.trim().slice(0, 180);
        structureUpdated = true;
      }
      if (Number.isFinite(best.latitude) && Number.isFinite(best.longitude)) {
        patch.latitude = best.latitude;
        patch.longitude = best.longitude;
        structureUpdated = true;
      }
      if (best.suggested_category && best.suggested_category !== 'comercio-general' && biz.category === 'comercio-general') {
        patch.category = best.suggested_category;
        structureUpdated = true;
      }
      if (best.phone_raw && (!biz.whatsapp_phone || String(biz.whatsapp_phone).replace(/\D/g, '').length < 7)) {
        const normPhone = normalizeVenezuelanPhone(best.phone_raw);
        if (normPhone.length >= 10) {
          patch.whatsapp_phone = normPhone;
          structureUpdated = true;
        }
      }
      if (best.website) {
        const prevSocials =
          biz.social_profiles && typeof biz.social_profiles === 'object'
            ? (biz.social_profiles as Record<string, unknown>)
            : {};
        if (!prevSocials.website_url) {
          patch.social_profiles = { ...prevSocials, website_url: best.website };
          structureUpdated = true;
        }
      }
    }

    if (best.description_raw && (!biz.description || syncStructure)) {
      patch.description = best.description_raw;
      structureUpdated = true;
    }
    if (!hasConfiguredSchedule(biz.schedule) || syncStructure) {
      const parsedSched = parseSpanishHoursToSchedule(best.opening_hours_raw);
      if (parsedSched) {
        patch.schedule = parsedSched;
        structureUpdated = true;
      }
    }

    const { data: updatedBiz, error: updErr } = await supabase
      .from('businesses')
      .update(patch)
      .eq('id', cleanId)
      .select('*, services:business_services(*)')
      .single();

    if (updErr || !updatedBiz) {
      const errMsg = updErr?.message || 'No se pudo guardar la sincronización.';
      await writeSyncLog({ status: 'error', error_message: errMsg });
      return reply.status(500).send({ error: errMsg });
    }

    await writeSyncLog({
      status: 'ok',
      rating: nextRating,
      reviews_count: nextReviewsCount,
      google_reviews_saved: mergedReviews.length,
      google_reviews_new: googleReviewsNew,
      photos_added: photosAdded,
      structure_updated: structureUpdated,
    });

    return reply.status(200).send({
      ok: true,
      business_id: cleanId,
      source: playwrightReviews.length > 0 ? 'gosom+playwright' : 'gosom',
      place_id: resolvedPlaceId,
      rating: nextRating,
      reviews_count: nextReviewsCount,
      google_reviews_saved: mergedReviews.length,
      google_reviews_new: googleReviewsNew,
      photos_added: photosAdded,
      structure_updated: structureUpdated,
      reviews_per_rating: nextPerRating,
      google_maps_reviews_url: resolvedReviewsLink,
      synced_at: syncedAt,
      business: updatedBiz,
    });
  });

  // 7. Paginación de reseñas de Google (10 en 10 para scroll infinito con React Query)
  app.get('/public/businesses/:businessId/google-reviews', async (req, reply) => {
    const { businessId } = req.params as { businessId: string };
    const q = (req.query ?? {}) as { offset?: string; limit?: string };
    const offset = Math.max(0, Number(q.offset ?? 0) || 0);
    const limit = Math.max(1, Math.min(50, Number(q.limit ?? 10) || 10));

    const { data, error } = await supabase
      .from('businesses')
      .select('id, google_reviews, baseline_reviews_count')
      .eq('id', String(businessId ?? '').trim())
      .maybeSingle();

    if (error) return reply.status(500).send({ error: error.message });
    if (!data) return reply.status(404).send({ error: 'Comercio no encontrado.' });

    const all = Array.isArray(data.google_reviews) ? data.google_reviews : [];
    const items = all.slice(offset, offset + limit);
    const nextOffset = offset + items.length;
    return reply.send({
      items,
      total: all.length,
      baseline_reviews_count: Number(data.baseline_reviews_count ?? all.length),
      offset,
      limit,
      next_offset: nextOffset < all.length ? nextOffset : null,
    });
  });
}
