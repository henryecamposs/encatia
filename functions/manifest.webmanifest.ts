// Fecha y hora: 2026-12-06 12:35:00-04:00 (America/Caracas)
// Manifest PWA dinámico por subdominio de zona en Cloudflare Pages Edge.

interface Env {
  VITE_ESMASBARATO_API_URL?: string;
  VITE_ESMASBARATO_ANON_KEY?: string;
}

interface ZoneManifestRow {
  slug: string;
  name: string;
  short_name: string;
  city?: string;
  domain?: string;
}

const DEFAULT_MANIFEST = {
  name: 'esmasbarato.com · Comercios y Ofertas en Venezuela',
  short_name: 'esmasbarato',
  description:
    'Directorio hiperlocal de comercios verificados, talleres, ofertas hoy, Cashea y Pago Móvil en Venezuela.',
  lang: 'es-VE',
  id: '/',
  start_url: '/?utm_source=pwa_home',
  scope: '/',
  display: 'standalone',
  background_color: '#121417',
  theme_color: '#121417',
  icons: [
    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    {
      src: '/icons/icon-maskable-192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'maskable',
    },
    {
      src: '/icons/icon-maskable-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
};

export const onRequestGet = async (context: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  const host = new URL(context.request.url).hostname.toLowerCase();
  const parts = host.split('.');
  const subdomain = parts.length >= 3 ? parts[0] : '';

  let zoneMatch: ZoneManifestRow | null = null;
  const apiBase = context.env.VITE_ESMASBARATO_API_URL || 'https://api.esmasbarato.com';
  const anonKey = context.env.VITE_ESMASBARATO_ANON_KEY;

  if (subdomain && subdomain !== 'www' && anonKey) {
    try {
      const slugCandidate = subdomain.replace(/^en/, '');
      const res = await fetch(
        `${apiBase.replace(/\/$/, '')}/rest/v1/zones?select=slug,name,short_name,city,domain&or=(domain.eq.${encodeURIComponent(
          host,
        )},slug.eq.${encodeURIComponent(slugCandidate)})&limit=1`,
        {
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${anonKey}`,
          },
        },
      );
      if (res.ok) {
        const rows = (await res.json()) as ZoneManifestRow[];
        zoneMatch = rows[0] ?? null;
      }
    } catch {
      // fallback seguro al manifest por defecto
    }
  }

  const manifest = zoneMatch
    ? {
        ...DEFAULT_MANIFEST,
        name: `${zoneMatch.name} · Ofertas y Comercios | esmasbarato.com`,
        short_name: zoneMatch.name,
        description: `Ofertas calientes, cupones y comercios verificados en ${zoneMatch.short_name}${
          zoneMatch.city ? ` (${zoneMatch.city})` : ''
        }.`,
      }
    : DEFAULT_MANIFEST;

  return new Response(JSON.stringify(manifest, null, 2), {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'public, max-age=1800, s-maxage=3600',
    },
  });
};
