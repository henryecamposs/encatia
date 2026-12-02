// Fecha y hora: 2026-12-02 09:52:00-04:00 (America/Caracas)
// Endpoint Edge en vivo /sitemap-live.xml que consulta comercios y referencias activas en PostgreSQL Linveo

interface Env {
  VITE_ESMASBARATO_API_URL?: string;
  VITE_ESMASBARATO_ANON_KEY?: string;
}

const ROOT_URL = 'https://esmasbarato.com';

function escXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const onRequestGet = async (context: { env: Env }): Promise<Response> => {
  const apiBase = context.env.VITE_ESMASBARATO_API_URL || 'https://api.esmasbarato.com';
  const anonKey = context.env.VITE_ESMASBARATO_ANON_KEY;
  const today = new Date().toISOString().slice(0, 10);

  const urls: Array<{ loc: string; lastmod: string; priority: string; changefreq: string }> = [
    { loc: `${ROOT_URL}/`, lastmod: today, priority: '1.0', changefreq: 'hourly' },
    { loc: `${ROOT_URL}/explorar`, lastmod: today, priority: '0.9', changefreq: 'daily' },
    { loc: `${ROOT_URL}/publicar`, lastmod: today, priority: '0.8', changefreq: 'weekly' },
  ];

  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    };
    if (anonKey) {
      headers.apikey = anonKey;
      headers.Authorization = `Bearer ${anonKey}`;
    }
    const res = await fetch(`${apiBase.replace(/\/$/, '')}/rest/v1/rpc/get_public_seo_sitemap_entries_rpc`, {
      method: 'POST',
      headers,
      body: '{}',
    });
    if (res.ok) {
      const payload = (await res.json()) as {
        businesses?: Array<{ slug: string; updated_at?: string; is_verified?: boolean }>;
      };
      for (const b of payload.businesses ?? []) {
        if (!b.slug) continue;
        urls.push({
          loc: `${ROOT_URL}/comercio/${encodeURIComponent(b.slug)}`,
          lastmod: (b.updated_at ?? today).slice(0, 10),
          priority: b.is_verified ? '0.85' : '0.65',
          changefreq: 'daily',
        });
      }
    }
  } catch {
    // Si el API aún no responde, entrega las URLs base válidas sin fallar
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) =>
        `  <url><loc>${escXml(u.loc)}</loc><lastmod>${escXml(u.lastmod)}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
    ),
    '</urlset>',
  ].join('\n');

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800',
    },
  });
};
