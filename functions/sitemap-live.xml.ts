// Fecha y hora: 2026-12-03 10:05:45-04:00 (America/Caracas)
// Endpoint Edge en vivo /sitemap-live.xml que consulta comercios, categorías, #tags, zonas, sectores y referencias dinámicas en PostgreSQL Linveo

interface Env {
  VITE_ESMASBARATO_API_URL?: string;
  VITE_ESMASBARATO_ANON_KEY?: string;
}

interface SitemapRpcPayload {
  states?: Array<{ slug: string; status?: string; updated_at?: string }>;
  zones?: Array<{ slug: string; status?: string; updated_at?: string }>;
  sectors?: Array<{ slug: string; zone_slug: string; updated_at?: string }>;
  anchors?: Array<{ slug: string; updated_at?: string }>;
  businesses?: Array<{ slug: string; updated_at?: string; is_verified?: boolean }>;
  categories?: Array<{ slug: string; business_count?: number; updated_at?: string }>;
  tags?: Array<{ slug: string; business_count?: number; updated_at?: string }>;
}

const ROOT_URL = 'https://esmasbarato.com';
const FALLBACK_CATEGORIES = [
  'talleres',
  'barberias-estetica',
  'comida',
  'tecnicos-reparacion',
  'repuestos',
  'hogar-servicios',
  'salud-farmacia',
  'comercio-general',
];

function escXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toIsoDate(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const sliced = raw.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(sliced) ? sliced : fallback;
}

export const onRequestGet = async (context: { env: Env }): Promise<Response> => {
  const apiBase = context.env.VITE_ESMASBARATO_API_URL || 'https://api.esmasbarato.com';
  const anonKey = context.env.VITE_ESMASBARATO_ANON_KEY;
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const seen = new Set<string>();
  const urls: Array<{ loc: string; lastmod: string; priority: string; changefreq: string }> = [];

  const pushUrl = (loc: string, lastmod: string, priority: string, changefreq: string) => {
    if (seen.has(loc)) return;
    seen.add(loc);
    urls.push({ loc, lastmod, priority, changefreq });
  };

  pushUrl(`${ROOT_URL}/`, today, '1.0', 'hourly');
  pushUrl(`${ROOT_URL}/explorar`, today, '0.95', 'daily');
  pushUrl(`${ROOT_URL}/publicar`, today, '0.85', 'weekly');
  pushUrl(`${ROOT_URL}/llms.txt`, today, '0.75', 'daily');
  pushUrl(`${ROOT_URL}/llms-full.txt`, today, '0.75', 'daily');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);

  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    };
    if (anonKey) {
      headers.apikey = anonKey;
      headers.Authorization = `Bearer ${anonKey}`;
    }
    const res = await fetch(
      `${apiBase.replace(/\/$/, '')}/rest/v1/rpc/get_public_seo_sitemap_entries_rpc`,
      {
        method: 'POST',
        headers,
        body: '{}',
        signal: controller.signal,
      },
    );

    if (res.ok) {
      const payload = (await res.json()) as SitemapRpcPayload;

      // 1. Comercios Activos (máxima prioridad de indexación diaria)
      for (const b of payload.businesses ?? []) {
        if (!b.slug) continue;
        pushUrl(
          `${ROOT_URL}/comercio/${encodeURIComponent(b.slug)}`,
          toIsoDate(b.updated_at, today),
          b.is_verified ? '0.92' : '0.78',
          'daily',
        );
      }

      // 2. Categorías Comerciales Oficiales
      for (const c of payload.categories ?? []) {
        if (!c.slug) continue;
        pushUrl(
          `${ROOT_URL}/categoria/${encodeURIComponent(c.slug)}`,
          toIsoDate(c.updated_at, today),
          '0.88',
          'daily',
        );
      }

      // 3. Especialidades y #Tags Comerciales creados por los negocios
      for (const t of payload.tags ?? []) {
        if (!t.slug) continue;
        pushUrl(
          `${ROOT_URL}/tag/${encodeURIComponent(t.slug)}`,
          toIsoDate(t.updated_at, today),
          '0.84',
          'daily',
        );
      }

      // 4. Estados, Zonas, Sectores y Puntos de Referencia vivos en PostgreSQL
      for (const st of payload.states ?? []) {
        if (!st.slug) continue;
        pushUrl(
          `${ROOT_URL}/estado/${encodeURIComponent(st.slug)}`,
          toIsoDate(st.updated_at, today),
          st.status === 'active' ? '0.88' : '0.75',
          'daily',
        );
      }

      for (const z of payload.zones ?? []) {
        if (!z.slug) continue;
        pushUrl(
          `${ROOT_URL}/zona/${encodeURIComponent(z.slug)}`,
          toIsoDate(z.updated_at, today),
          z.status === 'active' ? '0.90' : '0.80',
          'daily',
        );
      }

      for (const sec of payload.sectors ?? []) {
        if (!sec.slug || !sec.zone_slug) continue;
        pushUrl(
          `${ROOT_URL}/zona/${encodeURIComponent(sec.zone_slug)}/sector/${encodeURIComponent(sec.slug)}`,
          toIsoDate(sec.updated_at, today),
          '0.78',
          'daily',
        );
      }

      for (const anc of payload.anchors ?? []) {
        if (!anc.slug) continue;
        pushUrl(
          `${ROOT_URL}/referencia/${encodeURIComponent(anc.slug)}`,
          toIsoDate(anc.updated_at, today),
          '0.75',
          'weekly',
        );
      }

      console.log(
        JSON.stringify({
          event: 'sitemap_live_generated',
          totalUrls: urls.length,
          businesses: payload.businesses?.length ?? 0,
          tags: payload.tags?.length ?? 0,
          anchors: payload.anchors?.length ?? 0,
        }),
      );
    }
  } catch {
    // Fallback limpio con las 8 categorías oficiales si el API está temporalmente lento
  } finally {
    clearTimeout(timer);
  }

  for (const cat of FALLBACK_CATEGORIES) {
    pushUrl(`${ROOT_URL}/categoria/${encodeURIComponent(cat)}`, today, '0.88', 'daily');
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) =>
        `  <url><loc>${escXml(u.loc)}</loc><lastmod>${escXml(u.lastmod)}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800, s-maxage=3600',
    },
  });
};
