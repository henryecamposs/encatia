// Fecha y hora: 2026-12-03 10:06:30-04:00 (America/Caracas)
// Endpoint Edge POST /api/indexnow — Notificación instantánea de nuevas URLs (comercios, zonas, referencias, categorías y #tags)

const HOST = 'esmasbarato.com';
const ROOT_URL = `https://${HOST}`;
const INDEXNOW_KEY = 'esmasbaratoindexnow2026ve';
const KEY_LOCATION = `${ROOT_URL}/${INDEXNOW_KEY}.txt`;

interface Env {
  VITE_ESMASBARATO_API_URL?: string;
}

export const onRequestPost = async (context: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  let body: { urls?: unknown } = {};
  try {
    body = (await context.request.json()) as { urls?: unknown };
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'invalid_json' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  const rawList = Array.isArray(body.urls) ? body.urls : [];
  const urlList = Array.from(
    new Set(
      rawList
        .filter((u): u is string => typeof u === 'string')
        .map((u) => u.trim())
        .filter((u) => u.startsWith(`${ROOT_URL}/`) || u === ROOT_URL),
    ),
  ).slice(0, 100);

  if (urlList.length === 0) {
    return new Response(JSON.stringify({ ok: false, error: 'no_valid_urls' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  let upstreamStatus = 0;
  const payloadJson = JSON.stringify({
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  });

  const apiBase = (context.env.VITE_ESMASBARATO_API_URL || 'https://api.esmasbarato.com').replace(
    /\/$/,
    '',
  );

  const endpoints = [
    `${apiBase}/seo/v1/indexnow`,
    'https://www.bing.com/indexnow',
    'https://api.indexnow.org/indexnow',
  ];

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: payloadJson,
      });
      upstreamStatus = res.status;
      if (res.status >= 200 && res.status < 300) {
        break;
      }
    } catch {
      upstreamStatus = 0;
    }
  }

  console.log(
    JSON.stringify({
      event: 'indexnow_submitted',
      count: urlList.length,
      upstreamStatus,
      sample: urlList.slice(0, 5),
    }),
  );

  return new Response(
    JSON.stringify({
      ok: upstreamStatus >= 200 && upstreamStatus < 300,
      submitted: urlList.length,
      upstreamStatus,
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    },
  );
};
