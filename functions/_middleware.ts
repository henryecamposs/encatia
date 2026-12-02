// Fecha y hora: 2026-12-02 09:45:00-04:00 (America/Caracas)
// Cloudflare Pages Middleware Edge: Inyección instantánea de Meta Tags SEO, Open Graph (WhatsApp/IG/FB/X),
// Geo-tags VE y Schema.org JSON-LD (@graph) usando HTMLRewriter sin penalizar latencia.

import geoLibrary from '../src/data/venezuela-geo-library/venezuela-library.json';

interface Env {
  ASSETS: { fetch: (req: Request | URL | string) => Promise<Response> };
  VITE_ESMASBARATO_API_URL?: string;
  VITE_ESMASBARATO_ANON_KEY?: string;
}

interface EdgeSeoPayload {
  title: string;
  description: string;
  canonicalUrl: string;
  ogImage: string;
  ogType: string;
  isoRegion: string;
  placename: string;
  lat: number;
  lng: number;
  noindex?: boolean;
  jsonLd: Record<string, unknown>;
}

const ROOT_URL = 'https://esmasbarato.com';
const DEFAULT_OG = `${ROOT_URL}/brand/encatia_oficial.png`;

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function fetchLiveBusinessSlug(slug: string, env: Env): Promise<{
  name?: string;
  tagline?: string;
  description?: string;
  landmark_reference?: string;
  cover_image_url?: string;
  zone_id?: string;
  latitude?: number;
  longitude?: number;
} | null> {
  const apiBase = env.VITE_ESMASBARATO_API_URL || 'https://api.esmasbarato.com';
  const anonKey = env.VITE_ESMASBARATO_ANON_KEY;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1400);
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (anonKey) {
      headers.apikey = anonKey;
      headers.Authorization = `Bearer ${anonKey}`;
    }
    const endpoint = `${apiBase.replace(/\/$/, '')}/rest/v1/businesses?slug=eq.${encodeURIComponent(slug)}&status=eq.active&select=name,tagline,description,landmark_reference,cover_image_url,zone_id,latitude,longitude&limit=1`;
    const res = await fetch(endpoint, { headers, signal: controller.signal });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    return (rows[0] as ReturnType<typeof fetchLiveBusinessSlug> extends Promise<infer T> ? T : never) ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveEdgeSeo(url: URL, env: Env): Promise<EdgeSeoPayload> {
  const host = url.hostname.toLowerCase();
  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  if (pathname === '/admin' || pathname === '/mi-negocio' || pathname === '/logos') {
    return {
      title: 'Panel Privado | esmasbarato.com',
      description: 'Acceso privado para gestión comercial en esmasbarato.com.',
      canonicalUrl: `${ROOT_URL}${pathname}`,
      ogImage: DEFAULT_OG,
      ogType: 'website',
      isoRegion: 'VE',
      placename: 'Venezuela',
      lat: 10.4806,
      lng: -66.9036,
      noindex: true,
      jsonLd: {},
    };
  }

  if (pathname === '/publicar') {
    return {
      title: 'Publica tu Comercio o Servicio en Venezuela | esmasbarato.com',
      description:
        'Registra tu comercio, taller o emprendimiento en esmasbarato.com (enCaracas, enCatia y los 24 estados). Activación inmediata, ofertas flash y contacto directo por WhatsApp.',
      canonicalUrl: `${ROOT_URL}/publicar`,
      ogImage: DEFAULT_OG,
      ogType: 'website',
      isoRegion: 'VE',
      placename: 'Venezuela',
      lat: 10.4806,
      lng: -66.9036,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Publicar Comercio en esmasbarato.com',
        url: `${ROOT_URL}/publicar`,
      },
    };
  }

  if (pathname === '/terminos') {
    return {
      title: 'Términos y Condiciones de Uso | esmasbarato.com',
      description:
        'Políticas de uso, verificación de comercios, períodos de gracia y moderación de ofertas en esmasbarato.com y su red de portales hiperlocales.',
      canonicalUrl: `${ROOT_URL}/terminos`,
      ogImage: DEFAULT_OG,
      ogType: 'website',
      isoRegion: 'VE',
      placename: 'Venezuela',
      lat: 10.4806,
      lng: -66.9036,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Términos y Condiciones · esmasbarato.com',
        url: `${ROOT_URL}/terminos`,
      },
    };
  }

  // 1. /comercio/:slug
  const bizMatch = /^\/comercio\/([^/]+)$/i.exec(pathname);
  if (bizMatch) {
    const slug = decodeURIComponent(bizMatch[1]!);
    const live = await fetchLiveBusinessSlug(slug, env);
    const zone =
      geoLibrary.zones.find((z) => z.id === (live?.zone_id || 'zone-catia')) ?? geoLibrary.zones[0]!;
    const name = live?.name ?? slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const desc =
      live?.tagline ||
      live?.description ||
      `Comercio y ofertas en ${zone.short_name}, ${zone.city} (${live?.landmark_reference || zone.state}).`;
    const canonicalUrl = `${ROOT_URL}/comercio/${slug}`;
    const ogImage =
      live?.cover_image_url && live.cover_image_url.startsWith('http')
        ? live.cover_image_url
        : DEFAULT_OG;

    return {
      title: `${name} en ${zone.short_name}, ${zone.city} | ${zone.name}`,
      description: desc.slice(0, 160),
      canonicalUrl,
      ogImage,
      ogType: 'business.business',
      isoRegion: zone.iso_region || 'VE-A',
      placename: `${zone.short_name}, ${zone.city}`,
      lat: live?.latitude ?? zone.center_lat,
      lng: live?.longitude ?? zone.center_lng,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        name,
        description: desc,
        url: canonicalUrl,
        image: ogImage,
        address: {
          '@type': 'PostalAddress',
          streetAddress: live?.landmark_reference || zone.short_name,
          addressLocality: zone.city,
          addressRegion: zone.state,
          addressCountry: 'VE',
        },
      },
    };
  }

  // 2. /referencia/:anchorSlug
  const refMatch = /^\/referencia\/([^/]+)$/i.exec(pathname);
  if (refMatch) {
    const slug = decodeURIComponent(refMatch[1]!).toLowerCase();
    const anc = geoLibrary.anchors.find((a) => a.slug?.toLowerCase() === slug);
    if (anc) {
      const z = geoLibrary.zones.find((item) => item.id === anc.zone_id);
      const cityLabel = z ? `${z.short_name}, ${z.city}` : 'Venezuela';
      const canonicalUrl = `${ROOT_URL}/referencia/${anc.slug}`;
      return {
        title: `Comercios y Ofertas cerca de ${anc.name} (${cityLabel}) | esmasbarato.com`,
        description: `Encuentra comercios verificados, talleres, Cashea y ofertas hoy cerca de ${anc.name} (${anc.address_short}, ${cityLabel}).`,
        canonicalUrl,
        ogImage: DEFAULT_OG,
        ogType: 'place',
        isoRegion: z?.iso_region || 'VE',
        placename: `${anc.name}, ${cityLabel}`,
        lat: anc.latitude,
        lng: anc.longitude,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Place',
          name: anc.name,
          address: anc.address_short,
          geo: { '@type': 'GeoCoordinates', latitude: anc.latitude, longitude: anc.longitude },
        },
      };
    }
  }

  // 3. /zona/:zoneSlug(/sector/:sectorSlug)
  const sectorMatch = /^\/zona\/([^/]+)\/sector\/([^/]+)$/i.exec(pathname);
  if (sectorMatch) {
    const zSlug = decodeURIComponent(sectorMatch[1]!).toLowerCase();
    const sSlug = decodeURIComponent(sectorMatch[2]!).toLowerCase();
    const z = geoLibrary.zones.find((item) => item.slug.toLowerCase() === zSlug);
    const sec = z
      ? geoLibrary.sectors.find((s) => s.zone_id === z.id && s.slug.toLowerCase() === sSlug)
      : null;
    if (z && sec) {
      const canonicalUrl = `${ROOT_URL}/zona/${z.slug}/sector/${sec.slug}`;
      return {
        title: `Comercios y Ofertas en ${sec.name}, ${z.short_name} (${z.city}) | ${z.name}`,
        description: sec.seo_description,
        canonicalUrl,
        ogImage: DEFAULT_OG,
        ogType: 'place',
        isoRegion: z.iso_region || 'VE',
        placename: `${sec.name}, ${z.short_name}, ${z.city}`,
        lat: sec.center_lat,
        lng: sec.center_lng,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Place',
          name: `${sec.name}, ${z.short_name}`,
          url: canonicalUrl,
        },
      };
    }
  }

  const zoneMatch = /^\/zona\/([^/]+)$/i.exec(pathname);
  const hostZone = geoLibrary.zones.find((z) => z.domain.toLowerCase() === host);
  const matchedZone = zoneMatch
    ? geoLibrary.zones.find((z) => z.slug.toLowerCase() === decodeURIComponent(zoneMatch[1]!).toLowerCase())
    : pathname === '/'
      ? hostZone
      : undefined;

  if (matchedZone) {
    const canonicalUrl =
      host === matchedZone.domain.toLowerCase()
        ? `https://${matchedZone.domain}/`
        : `${ROOT_URL}/zona/${matchedZone.slug}`;
    return {
      title: `${matchedZone.name} · Comercios, Talleres y Ofertas en ${matchedZone.short_name}, ${matchedZone.city}`,
      description: matchedZone.seo_description,
      canonicalUrl,
      ogImage: DEFAULT_OG,
      ogType: 'website',
      isoRegion: matchedZone.iso_region || 'VE',
      placename: `${matchedZone.short_name}, ${matchedZone.city}`,
      lat: matchedZone.center_lat,
      lng: matchedZone.center_lng,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: matchedZone.name,
        url: canonicalUrl,
      },
    };
  }

  // 4. /estado/:stateSlug o subdominio encaracas.esmasbarato.com
  const stateMatch = /^\/estado\/([^/]+)$/i.exec(pathname);
  const hostState = geoLibrary.states.find((s) => s.subdomain?.toLowerCase() === host);
  const matchedState = stateMatch
    ? geoLibrary.states.find((s) => s.slug.toLowerCase() === decodeURIComponent(stateMatch[1]!).toLowerCase())
    : pathname === '/'
      ? hostState
      : undefined;

  if (matchedState) {
    const enState = matchedState.subdomain?.split('.')[0] ?? `en${matchedState.slug}`;
    const canonicalUrl =
      host === matchedState.subdomain?.toLowerCase()
        ? `https://${matchedState.subdomain}/`
        : `${ROOT_URL}/estado/${matchedState.slug}`;
    return {
      title: `${enState} · Comercios, Talleres y Ofertas en ${matchedState.display_city} | esmasbarato.com`,
      description: matchedState.seo_description,
      canonicalUrl,
      ogImage: DEFAULT_OG,
      ogType: 'website',
      isoRegion: matchedState.iso_region || 'VE',
      placename: `${matchedState.display_city}, ${matchedState.name}`,
      lat: matchedState.center_lat,
      lng: matchedState.center_lng,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: `${enState} · esmasbarato.com`,
        url: canonicalUrl,
      },
    };
  }

  // 5. Fallback Nacional /explorar o /
  const canonicalUrl = pathname === '/explorar' ? `${ROOT_URL}/explorar` : `${ROOT_URL}/`;
  return {
    title:
      pathname === '/explorar'
        ? 'Directorio de los 24 Estados, Zonas, Sectores y Referencias de Venezuela | esmasbarato.com'
        : 'esmasbarato.com | Comercios, Ofertas Hoy y Cashea en Venezuela (enCaracas · enCatia)',
    description:
      'Encuentra comercios verificados, ofertas hoy, talleres, Cashea, Pago Móvil y delivery en los 24 estados de Venezuela organizados por zona, sector, cuadra y punto de referencia.',
    canonicalUrl,
    ogImage: DEFAULT_OG,
    ogType: 'website',
    isoRegion: 'VE',
    placename: 'Venezuela',
    lat: 10.4806,
    lng: -66.9036,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'esmasbarato.com',
      url: ROOT_URL,
      areaServed: 'VE',
    },
  };
}

export const onRequest = async (context: {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
}): Promise<Response> => {
  const { request, env, next } = context;
  const url = new URL(request.url);

  // Dejar pasar estáticos (.js, .css, .svg, .png, .xml, .txt, .webmanifest, .json)
  if (/\.(js|css|svg|png|jpg|jpeg|webp|ico|xml|txt|json|webmanifest|woff2?)$/i.test(url.pathname)) {
    return next();
  }

  const response = await next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  const seo = await resolveEdgeSeo(url, env);
  console.log(
    JSON.stringify({
      event: 'edge_seo_rewrite',
      host: url.hostname,
      path: url.pathname,
      canonical: seo.canonicalUrl,
      noindex: Boolean(seo.noindex),
    }),
  );

  const robotsContent = seo.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1';

  const injectedHeadHtml = [
    `<link rel="canonical" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`,
    `<meta name="robots" content="${robotsContent}" />`,
    `<meta name="geo.region" content="${escapeHtmlAttr(seo.isoRegion)}" />`,
    `<meta name="geo.placename" content="${escapeHtmlAttr(seo.placename)}" />`,
    `<meta name="geo.position" content="${seo.lat};${seo.lng}" />`,
    `<meta name="ICBM" content="${seo.lat}, ${seo.lng}" />`,
    `<meta property="og:locale" content="es_VE" />`,
    `<meta property="og:site_name" content="esmasbarato.com" />`,
    `<meta property="og:type" content="${escapeHtmlAttr(seo.ogType)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(seo.canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(seo.ogImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(seo.ogImage)}" />`,
    !seo.noindex && Object.keys(seo.jsonLd).length > 0
      ? `<script id="edge-seo-jsonld" type="application/ld+json">${JSON.stringify(seo.jsonLd)}</script>`
      : '',
  ].join('\n    ');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const RewriterCtor = (globalThis as any).HTMLRewriter;
  if (!RewriterCtor) {
    return response;
  }

  return new RewriterCtor()
    .on('title', {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      element(el: any) {
        el.setInnerContent(seo.title);
      },
    })
    .on('meta[name="description"]', {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      element(el: any) {
        el.setAttribute('content', seo.description);
      },
    })
    .on(
      'meta[name="robots"], meta[name="geo.region"], meta[name="geo.placename"], meta[name="geo.position"], meta[name="ICBM"], meta[property="og:locale"], meta[property="og:site_name"], meta[property="og:type"], meta[property="og:title"], meta[property="og:description"], meta[property="og:url"], meta[property="og:image"], meta[name="twitter:card"], meta[name="twitter:title"], meta[name="twitter:description"], meta[name="twitter:image"], link[rel="canonical"]',
      {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        element(el: any) {
          el.remove();
        },
      },
    )
    .on('head', {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      element(el: any) {
        el.append(injectedHeadHtml, { html: true });
      },
    })
    .transform(response);
};
