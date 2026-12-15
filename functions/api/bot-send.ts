// Fecha y hora: 2026-12-15 00:05:00-04:00 (America/Caracas)
// Cloudflare Pages Function proxy seguro: enCatia (*.esmasbarato.com) -> botdpanasoft (/api/outbound/send y /api/outbound/status)

interface Env {
  BOTDPANASOFT_URL?: string;
  BOTDPANASOFT_API_KEY?: string;
}

const DEFAULT_WORKER_URL = 'https://botdpanasoft.dpana.workers.dev';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export const onRequestGet = async (context: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  const url = new URL(context.request.url);
  const system = (url.searchParams.get('system') || 'esmasbarato').trim().toLowerCase();
  const baseUrl = (context.env.BOTDPANASOFT_URL || DEFAULT_WORKER_URL).replace(/\/$/, '');
  const apiKey = (context.env.BOTDPANASOFT_API_KEY || '').trim();

  if (!apiKey) {
    return json({
      ok: true,
      configured: false,
      systemKey: system,
      dailySentCount: 0,
      dailyLimit: 200,
      hasMetaTemplate: false,
      metaTemplateName: null,
      error: 'BOTDPANASOFT_API_KEY no configurada en Cloudflare Pages.',
    });
  }

  try {
    const upstream = await fetch(
      `${baseUrl}/api/outbound/status?system=${encodeURIComponent(system)}`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      },
    );
    const data = await upstream.json().catch(() => ({ ok: false, error: 'invalid_upstream_json' }));
    return json(data, upstream.status);
  } catch (err) {
    return json(
      {
        ok: false,
        configured: false,
        error: err instanceof Error ? err.message : 'No se pudo consultar botdpanasoft.',
      },
      502,
    );
  }
};

export const onRequestPost = async (context: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  const baseUrl = (context.env.BOTDPANASOFT_URL || DEFAULT_WORKER_URL).replace(/\/$/, '');
  const apiKey = (context.env.BOTDPANASOFT_API_KEY || '').trim();

  if (!apiKey) {
    return json(
      {
        ok: false,
        code: 'PROXY_NOT_CONFIGURED',
        error:
          'Falta configurar el secreto BOTDPANASOFT_API_KEY en Cloudflare Pages para enviar por Bot dPanaSoft.',
        canFallbackToWaMe: true,
      },
      503,
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await context.request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, code: 'INVALID_JSON', error: 'JSON inválido' }, 400);
  }

  const reqHost = new URL(context.request.url).hostname;
  const payload = {
    recipientPhone: String(body.recipientPhone ?? '').trim(),
    recipientName: body.recipientName ? String(body.recipientName).trim() : undefined,
    text: String(body.text ?? '').trim(),
    sourceSystem: String(body.sourceSystem || 'esmasbarato').trim().toLowerCase(),
    sourceDomain: String(body.sourceDomain || reqHost || 'encatia.esmasbarato.com').trim(),
    sourceContext: body.sourceContext ? String(body.sourceContext) : 'encatia_admin',
    templateKey: body.templateKey ? String(body.templateKey) : undefined,
    metaTemplateName: body.metaTemplateName ? String(body.metaTemplateName).trim() : undefined,
    metaTemplateLang: body.metaTemplateLang ? String(body.metaTemplateLang).trim() : undefined,
    metaTemplateParams: Array.isArray(body.metaTemplateParams)
      ? body.metaTemplateParams.map(String)
      : undefined,
    preferTemplateIfOutside24h: body.preferTemplateIfOutside24h !== false,
    idempotencyKey: body.idempotencyKey ? String(body.idempotencyKey) : undefined,
  };

  if (!payload.recipientPhone || !payload.text) {
    return json(
      { ok: false, code: 'INVALID_PAYLOAD', error: 'recipientPhone y text son obligatorios.' },
      400,
    );
  }

  try {
    const upstream = await fetch(`${baseUrl}/api/outbound/send`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await upstream
      .json()
      .catch(() => ({ ok: false, code: 'UPSTREAM_ERROR', error: 'Respuesta inválida del bot.' }));
    return json(data, upstream.status);
  } catch (err) {
    return json(
      {
        ok: false,
        code: 'NETWORK_ERROR',
        error: err instanceof Error ? err.message : 'Error de red contactando botdpanasoft.',
        canFallbackToWaMe: true,
      },
      502,
    );
  }
};
