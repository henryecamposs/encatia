// Fecha y hora: 2026-12-03 10:07:30-04:00 (America/Caracas)
// Cloudflare Pages Middleware Edge (Spec 14):
// - Pre-renderizado semántico instantáneo en <head> y <div id="root"> (<body>) con HTMLRewriter.
// - Soporta comercios (/comercio/:slug), categorías (/categoria/:slug), #tags (/tag/:slug),
//   puntos de referencia dinámicos (/referencia/:slug), zonas, sectores y estados en vivo desde PostgreSQL Linveo.
// - Protección Anti Soft-404 (HTTP 404 + noindex cuando una entidad no existe).

import geoLibrary from '../src/data/venezuela-geo-library/venezuela-library.json';

interface Env {
  ASSETS: { fetch: (req: Request | URL | string) => Promise<Response> };
  VITE_ESMASBARATO_API_URL?: string;
  VITE_ESMASBARATO_ANON_KEY?: string;
}

interface EdgeSeoPayload {
  statusCode?: number;
  title: string;
  description: string;
  keywords?: string[];
  canonicalUrl: string;
  ogImage: string;
  ogType: string;
  isoRegion: string;
  placename: string;
  lat: number;
  lng: number;
  noindex?: boolean;
  jsonLd: Record<string, unknown>;
  ssrBodyHtml?: string;
}

interface RpcBusinessDetail {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  sector: string;
  custom_sector?: string | null;
  landmark_reference: string;
  maps_url?: string | null;
  whatsapp_phone: string;
  cover_image_url?: string | null;
  payment_methods?: string[];
  has_delivery?: boolean;
  schedule?: Record<string, { open?: string; close?: string; closed?: boolean }>;
  tags?: string[];
  social_profiles?: {
    website_url?: string;
    instagram_handle?: string;
    tiktok_handle?: string;
    facebook_url?: string;
  } | null;
  is_verified?: boolean;
  baseline_rating?: number | null;
  baseline_reviews_count?: number;
  latitude?: number | null;
  longitude?: number | null;
}

const ROOT_URL = 'https://esmasbarato.com';
const DEFAULT_OG = `${ROOT_URL}/brand/encatia_oficial.png`;

const CATEGORY_LABELS: Record<string, string> = {
  talleres: 'Talleres y Automotriz',
  'barberias-estetica': 'Barberías y Estética',
  comida: 'Comida y Panaderías',
  'tecnicos-reparacion': 'Técnicos y Reparación',
  repuestos: 'Repuestos y Ferretería',
  'hogar-servicios': 'Servicios del Hogar y Oficios',
  'salud-farmacia': 'Salud y Farmacia',
  'comercio-general': 'Comercio y Tiendas',
};

const SCHEMA_TYPE_BY_CATEGORY: Record<string, string> = {
  talleres: 'AutoRepair',
  'barberias-estetica': 'HairSalon',
  comida: 'FoodEstablishment',
  'tecnicos-reparacion': 'Store',
  repuestos: 'AutoPartsStore',
  'hogar-servicios': 'HomeAndConstructionBusiness',
  'salud-farmacia': 'Pharmacy',
  'comercio-general': 'Store',
};

const SCHEMA_DAY_MAP: Record<string, string> = {
  mon: 'https://schema.org/Monday',
  tue: 'https://schema.org/Tuesday',
  wed: 'https://schema.org/Wednesday',
  thu: 'https://schema.org/Thursday',
  fri: 'https://schema.org/Friday',
  sat: 'https://schema.org/Saturday',
  sun: 'https://schema.org/Sunday',
};

const SUGGESTED_TAG_LABELS: Record<string, string> = {
  '24-horas': '24 horas',
  'atencion-inmediata': 'Atención inmediata',
  'precios-al-mayor': 'Precios al mayor',
  'repuestos-originales': 'Repuestos originales',
  'servicio-a-domicilio': 'Servicio a domicilio',
  'garantia-escrita': 'Garantía escrita',
  'escaneo-computarizado': 'Escaneo computarizado',
  'recien-horneado': 'Recién horneado',
  'corte-clasico-degradado': 'Corte clásico / degradado',
  'reparacion-express': 'Reparación express',
};

function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function safeJsonLdString(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/<\/script/gi, '<\\/script');
}

function slugifyTagEdge(raw: string): string {
  const clean = String(raw || '')
    .trim()
    .replace(/^#+/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean.slice(0, 64).replace(/^-+|-+$/g, '');
}

function humanizeSlug(slug: string): string {
  return slug
    .replace(/-/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function stripSystemGeoCodesEdge(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/\s*\([A-Z]{1,6}(?:-[A-Z0-9]+)+\)/g, '')
    .replace(/\s*\[[A-Z]{1,6}(?:-[A-Z0-9]+)+\]/g, '')
    .replace(/(?:^|·\s*)(?:Cuadra\s+)?[A-Z]{1,5}-[A-Z0-9]{2,6}\s*·\s*/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function buildOrgGraphNode(): Record<string, unknown> {
  return {
    '@type': 'Organization',
    '@id': `${ROOT_URL}/#organization`,
    name: 'esmasbarato.com',
    alternateName: ['enCatia', 'enCaracas', 'Hub Comercial esmasbarato.com Venezuela'],
    url: ROOT_URL,
    logo: { '@type': 'ImageObject', url: DEFAULT_OG },
    areaServed: { '@type': 'Country', name: 'Venezuela' },
  };
}

function buildBreadcrumbsNode(items: Array<{ name: string; url: string }>): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

async function fetchSeoEntityRpc(
  kind: string,
  slug: string,
  env: Env,
  parentSlug?: string,
): Promise<Record<string, unknown> | null> {
  const apiBase = env.VITE_ESMASBARATO_API_URL || 'https://api.esmasbarato.com';
  const anonKey = env.VITE_ESMASBARATO_ANON_KEY;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2200);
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
      `${apiBase.replace(/\/$/, '')}/rest/v1/rpc/get_public_seo_entity_rpc`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          p_kind: kind,
          p_slug: slug,
          p_parent_slug: parentSlug ?? null,
        }),
        signal: controller.signal,
      },
    );
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function renderBusinessListHtml(
  items: Array<{
    slug?: string;
    name?: string;
    tagline?: string;
    category?: string;
    landmark_reference?: string;
    zone_short_name?: string;
    city?: string;
    tags?: string[];
  }>,
): string {
  if (!items || items.length === 0) return '';
  const lis = items.slice(0, 20).map((b) => {
    const bSlug = b.slug ? encodeURIComponent(b.slug) : '';
    const catLabel = b.category ? (CATEGORY_LABELS[b.category] ?? b.category) : '';
    const cleanLandmark = stripSystemGeoCodesEdge(b.landmark_reference);
    const locTxt = [b.zone_short_name, b.city, cleanLandmark].filter(Boolean).join(' · ');
    const tagLinks = (b.tags ?? [])
      .slice(0, 4)
      .map((t) => {
        const ts = slugifyTagEdge(t);
        return ts
          ? `<a href="${ROOT_URL}/tag/${encodeURIComponent(ts)}">#${escapeHtml(t.replace(/^#+/, ''))}</a>`
          : '';
      })
      .filter(Boolean)
      .join(' ');
    return `<li><a href="${ROOT_URL}/comercio/${bSlug}"><strong>${escapeHtml(b.name ?? '')}</strong></a>${catLabel ? ` (${escapeHtml(catLabel)})` : ''} — ${escapeHtml(b.tagline ?? '')}${locTxt ? ` · <em>${escapeHtml(locTxt)}</em>` : ''}${tagLinks ? ` · ${tagLinks}` : ''}</li>`;
  });
  return `<section><h2>Comercios Registrados</h2><ul>${lis.join('')}</ul></section>`;
}

function renderCategoryLinksHtml(): string {
  const links = Object.entries(CATEGORY_LABELS)
    .map(
      ([slug, label]) =>
        `<li><a href="${ROOT_URL}/categoria/${encodeURIComponent(slug)}">${escapeHtml(label)}</a></li>`,
    )
    .join('');
  return `<nav aria-label="Categorías comerciales"><h2>Categorías de Negocios en Venezuela</h2><ul>${links}</ul></nav>`;
}

async function resolveEdgeSeo(url: URL, env: Env): Promise<EdgeSeoPayload> {
  const host = url.hostname.toLowerCase();
  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  // 0. Rutas privadas no indexables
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
        '@graph': [
          buildOrgGraphNode(),
          {
            '@type': 'WebPage',
            name: 'Publicar Comercio en esmasbarato.com',
            url: `${ROOT_URL}/publicar`,
          },
        ],
      },
      ssrBodyHtml: `<main data-edge-ssr="publicar" class="mx-auto max-w-4xl px-4 py-8"><h1>Publica tu Comercio o Servicio en Venezuela</h1><p>Inscribe tu tienda, taller o emprendimiento en esmasbarato.com con vitrina propia, posicionamiento por zona, punto de referencia, categoría y #tags.</p>${renderCategoryLinksHtml()}</main>`,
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

  // 1. Vitrina de Comercio (/comercio/:slug) — Prioridad máxima de marca comercial
  const bizMatch = /^\/comercio\/([^/]+)$/i.exec(pathname);
  if (bizMatch) {
    const rawSlug = decodeURIComponent(bizMatch[1]!).toLowerCase();
    const rpc = await fetchSeoEntityRpc('business', rawSlug, env);

    if (!rpc || rpc.found !== true || !rpc.business) {
      return {
        statusCode: 404,
        noindex: true,
        title: 'Comercio no encontrado | esmasbarato.com',
        description: 'Este comercio no está disponible o cambió de dirección en esmasbarato.com.',
        canonicalUrl: `${ROOT_URL}/comercio/${encodeURIComponent(rawSlug)}`,
        ogImage: DEFAULT_OG,
        ogType: 'website',
        isoRegion: 'VE',
        placename: 'Venezuela',
        lat: 10.4806,
        lng: -66.9036,
        jsonLd: {},
        ssrBodyHtml: `<main data-edge-ssr="404" class="mx-auto max-w-2xl px-4 py-10"><h1>Comercio no encontrado</h1><p>Explora todos los comercios activos en <a href="${ROOT_URL}/explorar">esmasbarato.com/explorar</a>.</p></main>`,
      };
    }

    const biz = rpc.business as RpcBusinessDetail;
    const rpcZone = rpc.zone as
      | {
          id: string;
          slug: string;
          name: string;
          short_name: string;
          city: string;
          state: string;
          iso_region?: string;
          center_lat: number;
          center_lng: number;
        }
      | undefined;
    const zone =
      rpcZone ??
      geoLibrary.zones.find((z) => z.id === 'zone-catia') ??
      geoLibrary.zones[0]!;

    const catLabel = CATEGORY_LABELS[biz.category] ?? humanizeSlug(biz.category);
    const sectorText = biz.custom_sector?.trim() || humanizeSlug(biz.sector);
    const canonicalUrl = `${ROOT_URL}/comercio/${encodeURIComponent(biz.slug)}`;
    const ogImage =
      biz.cover_image_url && biz.cover_image_url.startsWith('http')
        ? biz.cover_image_url
        : DEFAULT_OG;

    const cleanTags = (biz.tags ?? []).map((t) => t.trim().replace(/^#+/, '')).filter(Boolean);
    const paymentsList = (biz.payment_methods ?? []).map((p) => humanizeSlug(p));
    const cleanLandmark = stripSystemGeoCodesEdge(biz.landmark_reference) || sectorText;
    const descBase =
      biz.tagline ||
      biz.description ||
      `${catLabel} en ${sectorText}, ${zone.short_name} (${cleanLandmark}).`;
    const metaDesc = `${biz.name} — ${descBase} Ubicado en ${sectorText}, ${zone.short_name}, ${zone.city} (${cleanLandmark}). Contacto directo en esmasbarato.com.`.slice(
      0,
      160,
    );

    const reviewsSummary = rpc.reviews_summary as
      | { local_count?: number; local_avg?: number | null }
      | undefined;
    const localCount = reviewsSummary?.local_count ?? 0;
    const baseCount = biz.baseline_reviews_count ?? 0;
    const totalReviews = localCount + baseCount;
    const ratingVal =
      localCount > 0 && reviewsSummary?.local_avg
        ? Number(reviewsSummary.local_avg)
        : biz.baseline_rating
          ? Number(biz.baseline_rating)
          : null;

    const openingHoursSpecification = Object.entries(SCHEMA_DAY_MAP)
      .filter(([dayKey]) => {
        const d = biz.schedule?.[dayKey];
        return d && !d.closed && d.open && d.close;
      })
      .map(([dayKey, schemaDay]) => ({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: schemaDay,
        opens: biz.schedule![dayKey]!.open,
        closes: biz.schedule![dayKey]!.close,
      }));

    const sameAs = [
      biz.social_profiles?.website_url,
      biz.social_profiles?.instagram_handle
        ? `https://instagram.com/${biz.social_profiles.instagram_handle.replace(/^@/, '')}`
        : undefined,
      biz.social_profiles?.tiktok_handle
        ? `https://tiktok.com/@${biz.social_profiles.tiktok_handle.replace(/^@/, '')}`
        : undefined,
      biz.social_profiles?.facebook_url,
      biz.maps_url ?? undefined,
    ].filter((v): v is string => Boolean(v && v.trim()));

    const offers = (rpc.offers as Array<{
      title?: string;
      description?: string;
      price_label?: string;
      expires_at?: string;
    }>) ?? [];

    const services = (rpc.services as Array<{
      title?: string;
      description?: string;
      price_label?: string;
    }>) ?? [];

    const localBusinessNode: Record<string, unknown> = {
      '@type': SCHEMA_TYPE_BY_CATEGORY[biz.category] ?? 'LocalBusiness',
      '@id': `${canonicalUrl}#business`,
      name: biz.name,
      description: biz.description || biz.tagline,
      url: canonicalUrl,
      image: [ogImage],
      telephone: `+${String(biz.whatsapp_phone || '').replace(/\D/g, '')}`,
      priceRange: '$$',
      address: {
        '@type': 'PostalAddress',
        streetAddress: `${sectorText} — ${cleanLandmark}`,
        addressLocality: zone.city,
        addressRegion: zone.state,
        addressCountry: 'VE',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: biz.latitude ?? zone.center_lat,
        longitude: biz.longitude ?? zone.center_lng,
      },
      ...(paymentsList.length > 0 ? { paymentAccepted: paymentsList.join(', ') } : {}),
      ...(cleanTags.length > 0
        ? {
            knowsAbout: cleanTags,
            keywords: [biz.name, catLabel, sectorText, zone.short_name, ...cleanTags].join(', '),
          }
        : {}),
      ...(openingHoursSpecification.length > 0 ? { openingHoursSpecification } : {}),
      ...(sameAs.length > 0 ? { sameAs } : {}),
      ...(ratingVal && totalReviews > 0
        ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: Number(ratingVal.toFixed(1)),
              reviewCount: totalReviews,
              bestRating: 5,
              worstRating: 1,
            },
          }
        : {}),
      ...(offers.length > 0
        ? {
            makesOffer: offers.map((o) => ({
              '@type': 'Offer',
              name: o.title,
              description: o.description,
              availability: 'https://schema.org/InStock',
              validThrough: o.expires_at,
              url: canonicalUrl,
            })),
          }
        : {}),
    };

    const tagLinksHtml =
      cleanTags.length > 0
        ? `<p>Especialidades: ${cleanTags
            .map((t) => {
              const ts = slugifyTagEdge(t);
              return ts
                ? `<a href="${ROOT_URL}/tag/${encodeURIComponent(ts)}">#${escapeHtml(t)}</a>`
                : `#${escapeHtml(t)}`;
            })
            .join(' · ')}</p>`
        : '';

    const servicesHtml =
      services.length > 0
        ? `<section><h2>Productos y Servicios de ${escapeHtml(biz.name)}</h2><ul>${services
            .map(
              (s) =>
                `<li><strong>${escapeHtml(s.title ?? '')}</strong>${s.price_label ? ` (${escapeHtml(s.price_label)})` : ''}${s.description ? `: ${escapeHtml(s.description)}` : ''}</li>`,
            )
            .join('')}</ul></section>`
        : '';

    const offersHtml =
      offers.length > 0
        ? `<section><h2>Ofertas Activas</h2><ul>${offers
            .map(
              (o) =>
                `<li><strong>${escapeHtml(o.title ?? '')}</strong>${o.price_label ? ` — ${escapeHtml(o.price_label)}` : ''}: ${escapeHtml(o.description ?? '')}</li>`,
            )
            .join('')}</ul></section>`
        : '';

    const ssrBodyHtml = [
      '<main data-edge-ssr="business" class="mx-auto max-w-4xl px-4 py-8">',
      `<nav aria-label="Ruta comercial"><a href="${ROOT_URL}/">esmasbarato.com</a> › <a href="${ROOT_URL}/zona/${encodeURIComponent(zone.slug)}">${escapeHtml(zone.short_name)}</a> › <a href="${ROOT_URL}/categoria/${encodeURIComponent(biz.category)}">${escapeHtml(catLabel)}</a> › <span>${escapeHtml(biz.name)}</span></nav>`,
      '<article>',
      `<h1>${escapeHtml(biz.name)}</h1>`,
      `<p><strong>${escapeHtml(biz.tagline)}</strong></p>`,
      biz.description ? `<p>${escapeHtml(biz.description)}</p>` : '',
      `<p>Categoría: <a href="${ROOT_URL}/categoria/${encodeURIComponent(biz.category)}">${escapeHtml(catLabel)}</a> · Ubicación: ${escapeHtml(sectorText)}, ${escapeHtml(zone.short_name)}, ${escapeHtml(zone.city)} (${escapeHtml(cleanLandmark)})${biz.has_delivery ? ' · Con servicio de delivery' : ''}.</p>`,
      paymentsList.length > 0 ? `<p>Métodos de pago: ${escapeHtml(paymentsList.join(', '))}.</p>` : '',
      tagLinksHtml,
      servicesHtml,
      offersHtml,
      '</article>',
      '</main>',
    ]
      .filter(Boolean)
      .join('');

    return {
      title: `${biz.name} en ${sectorText}, ${zone.short_name} (${zone.city}) | esmasbarato.com`,
      description: metaDesc,
      keywords: [
        biz.name.toLowerCase(),
        `${catLabel.toLowerCase()} en ${zone.short_name.toLowerCase()}`,
        ...cleanTags.map((t) => t.toLowerCase()),
        'esmasbarato',
      ],
      canonicalUrl,
      ogImage,
      ogType: 'business.business',
      isoRegion: zone.iso_region || 'VE-A',
      placename: `${sectorText}, ${zone.short_name}, ${zone.city}`,
      lat: biz.latitude ?? zone.center_lat,
      lng: biz.longitude ?? zone.center_lng,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          buildOrgGraphNode(),
          localBusinessNode,
          buildBreadcrumbsNode([
            { name: 'esmasbarato.com', url: `${ROOT_URL}/` },
            { name: zone.short_name, url: `${ROOT_URL}/zona/${zone.slug}` },
            { name: catLabel, url: `${ROOT_URL}/categoria/${biz.category}` },
            { name: biz.name, url: canonicalUrl },
          ]),
        ],
      },
      ssrBodyHtml,
    };
  }

  // 2. Categoría de Negocios (/categoria/:categorySlug)
  const catMatch = /^\/categoria\/([^/]+)$/i.exec(pathname);
  if (catMatch) {
    const cSlug = decodeURIComponent(catMatch[1]!).toLowerCase();
    const catLabel = CATEGORY_LABELS[cSlug];
    if (!catLabel) {
      return {
        statusCode: 404,
        noindex: true,
        title: 'Categoría no encontrada | esmasbarato.com',
        description: 'Explora las categorías comerciales oficiales en esmasbarato.com.',
        canonicalUrl: `${ROOT_URL}/explorar`,
        ogImage: DEFAULT_OG,
        ogType: 'website',
        isoRegion: 'VE',
        placename: 'Venezuela',
        lat: 10.4806,
        lng: -66.9036,
        jsonLd: {},
      };
    }

    const rpc = await fetchSeoEntityRpc('category', cSlug, env);
    const bizCount = Number(rpc?.business_count ?? 0);
    const bizList = (rpc?.businesses as Array<Record<string, unknown>>) ?? [];
    const topTags = (rpc?.top_tags as Array<{ slug: string; label: string; count: number }>) ?? [];
    const canonicalUrl = `${ROOT_URL}/categoria/${encodeURIComponent(cSlug)}`;

    const tagsHtml =
      topTags.length > 0
        ? `<section><h2>Especialidades frecuentes en ${escapeHtml(catLabel)}</h2><p>${topTags
            .map(
              (t) =>
                `<a href="${ROOT_URL}/tag/${encodeURIComponent(t.slug)}">#${escapeHtml(t.label)} (${t.count})</a>`,
            )
            .join(' · ')}</p></section>`
        : '';

    return {
      title: `${catLabel} en Venezuela · Comercios Verificados y Ofertas | esmasbarato.com`,
      description: `Directorio de ${catLabel.toLowerCase()} en Caracas, Catia, La Guaira, Miranda y toda Venezuela (${bizCount} comercios registrados). Cashea, Pago Móvil y contacto directo.`.slice(
        0,
        160,
      ),
      keywords: [
        `${catLabel.toLowerCase()} en venezuela`,
        `${catLabel.toLowerCase()} en caracas`,
        ...topTags.slice(0, 8).map((t) => t.label.toLowerCase()),
      ],
      canonicalUrl,
      ogImage: DEFAULT_OG,
      ogType: 'website',
      isoRegion: 'VE',
      placename: 'Venezuela',
      lat: 10.4806,
      lng: -66.9036,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          buildOrgGraphNode(),
          {
            '@type': 'CollectionPage',
            '@id': `${canonicalUrl}#collection`,
            name: `${catLabel} en Venezuela`,
            url: canonicalUrl,
            ...(bizList.length > 0
              ? {
                  mainEntity: {
                    '@type': 'ItemList',
                    numberOfItems: bizCount,
                    itemListElement: bizList.slice(0, 12).map((b, i) => ({
                      '@type': 'ListItem',
                      position: i + 1,
                      name: String(b.name ?? ''),
                      url: `${ROOT_URL}/comercio/${encodeURIComponent(String(b.slug ?? ''))}`,
                    })),
                  },
                }
              : {}),
          },
          buildBreadcrumbsNode([
            { name: 'esmasbarato.com', url: `${ROOT_URL}/` },
            { name: 'Explorar Venezuela', url: `${ROOT_URL}/explorar` },
            { name: catLabel, url: canonicalUrl },
          ]),
        ],
      },
      ssrBodyHtml: `<main data-edge-ssr="category" class="mx-auto max-w-4xl px-4 py-8"><nav aria-label="Ruta"><a href="${ROOT_URL}/">esmasbarato.com</a> › <a href="${ROOT_URL}/explorar">Explorar</a> › <span>${escapeHtml(catLabel)}</span></nav><h1>${escapeHtml(catLabel)} en Venezuela</h1><p>Directorio comercial hiperlocal de ${escapeHtml(catLabel.toLowerCase())} verificados por estado, zona, sector y punto de referencia en esmasbarato.com.</p>${tagsHtml}${renderBusinessListHtml(bizList as Array<{ slug?: string; name?: string; tagline?: string; category?: string; landmark_reference?: string; zone_short_name?: string; city?: string; tags?: string[] }>)}${renderCategoryLinksHtml()}</main>`,
    };
  }

  // 3. Especialidad / #Tag Comercial (/tag/:tagSlug)
  const tagMatch = /^\/tag\/([^/]+)$/i.exec(pathname);
  if (tagMatch) {
    const normalizedTag = slugifyTagEdge(decodeURIComponent(tagMatch[1]!));
    const rpc = normalizedTag ? await fetchSeoEntityRpc('tag', normalizedTag, env) : null;
    const isSuggested = Boolean(normalizedTag && SUGGESTED_TAG_LABELS[normalizedTag]);
    const foundInDb = rpc?.found === true;

    if (!normalizedTag || (!foundInDb && !isSuggested)) {
      return {
        statusCode: 404,
        noindex: true,
        title: 'Especialidad no encontrada | esmasbarato.com',
        description: 'Explora las especialidades y categorías activas en esmasbarato.com.',
        canonicalUrl: `${ROOT_URL}/explorar`,
        ogImage: DEFAULT_OG,
        ogType: 'website',
        isoRegion: 'VE',
        placename: 'Venezuela',
        lat: 10.4806,
        lng: -66.9036,
        jsonLd: {},
      };
    }

    const tagLabel =
      (typeof rpc?.tag_label === 'string' && rpc.tag_label.trim()) ||
      SUGGESTED_TAG_LABELS[normalizedTag] ||
      humanizeSlug(normalizedTag);
    const bizCount = Number(rpc?.business_count ?? 0);
    const bizList = (rpc?.businesses as Array<Record<string, unknown>>) ?? [];
    const canonicalUrl = `${ROOT_URL}/tag/${encodeURIComponent(normalizedTag)}`;

    return {
      title: `${tagLabel} · Comercios, Talleres y Ofertas en Venezuela | esmasbarato.com`,
      description: `Ubica ${bizCount > 0 ? `${bizCount} ` : ''}comercios y servicios con #${tagLabel} en Venezuela. Contacto directo, precios hoy, Cashea y Pago Móvil en esmasbarato.com.`.slice(
        0,
        160,
      ),
      keywords: [
        tagLabel.toLowerCase(),
        `${tagLabel.toLowerCase()} venezuela`,
        `${tagLabel.toLowerCase()} caracas`,
        'esmasbarato',
      ],
      canonicalUrl,
      ogImage: DEFAULT_OG,
      ogType: 'website',
      isoRegion: 'VE',
      placename: 'Venezuela',
      lat: 10.4806,
      lng: -66.9036,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          buildOrgGraphNode(),
          {
            '@type': 'CollectionPage',
            '@id': `${canonicalUrl}#collection`,
            name: `Comercios con #${tagLabel} en Venezuela`,
            url: canonicalUrl,
            ...(bizList.length > 0
              ? {
                  mainEntity: {
                    '@type': 'ItemList',
                    numberOfItems: bizCount,
                    itemListElement: bizList.slice(0, 12).map((b, i) => ({
                      '@type': 'ListItem',
                      position: i + 1,
                      name: String(b.name ?? ''),
                      url: `${ROOT_URL}/comercio/${encodeURIComponent(String(b.slug ?? ''))}`,
                    })),
                  },
                }
              : {}),
          },
          buildBreadcrumbsNode([
            { name: 'esmasbarato.com', url: `${ROOT_URL}/` },
            { name: 'Explorar Venezuela', url: `${ROOT_URL}/explorar` },
            { name: `#${tagLabel}`, url: canonicalUrl },
          ]),
        ],
      },
      ssrBodyHtml: `<main data-edge-ssr="tag" class="mx-auto max-w-4xl px-4 py-8"><nav aria-label="Ruta"><a href="${ROOT_URL}/">esmasbarato.com</a> › <a href="${ROOT_URL}/explorar">Explorar</a> › <span>#${escapeHtml(tagLabel)}</span></nav><h1>#${escapeHtml(tagLabel)} — Comercios y Servicios en Venezuela</h1><p>Negocios, talleres y tiendas verificadas con la especialidad "${escapeHtml(tagLabel)}" registradas en esmasbarato.com.</p>${renderBusinessListHtml(bizList as Array<{ slug?: string; name?: string; tagline?: string; category?: string; landmark_reference?: string; zone_short_name?: string; city?: string; tags?: string[] }>)}${renderCategoryLinksHtml()}</main>`,
    };
  }

  // 4. Punto de Referencia Dinámico o Semilla (/referencia/:anchorSlug)
  const refMatch = /^\/referencia\/([^/]+)$/i.exec(pathname);
  if (refMatch) {
    const slug = decodeURIComponent(refMatch[1]!).toLowerCase();
    const rpc = await fetchSeoEntityRpc('anchor', slug, env);
    const liveAnc =
      rpc?.found === true
        ? (rpc.anchor as {
            slug: string;
            name: string;
            anchor_type: string;
            address_short: string;
            latitude: number;
            longitude: number;
            seo_aliases?: string[];
          })
        : null;
    const staticAnc = geoLibrary.anchors.find((a) => a.slug?.toLowerCase() === slug);
    const anc = liveAnc ?? staticAnc;

    if (!anc) {
      return {
        statusCode: 404,
        noindex: true,
        title: 'Punto de referencia no encontrado | esmasbarato.com',
        description: 'Explora los puntos de referencia comerciales de Venezuela en esmasbarato.com.',
        canonicalUrl: `${ROOT_URL}/explorar`,
        ogImage: DEFAULT_OG,
        ogType: 'website',
        isoRegion: 'VE',
        placename: 'Venezuela',
        lat: 10.4806,
        lng: -66.9036,
        jsonLd: {},
      };
    }

    const rpcZone = rpc?.zone as
      | { slug: string; short_name: string; city: string; state: string; iso_region?: string }
      | undefined;
    const z =
      rpcZone ??
      (staticAnc ? geoLibrary.zones.find((item) => item.id === staticAnc.zone_id) : undefined);
    const cityLabel = z ? `${z.short_name}, ${z.city}` : 'Venezuela';
    const cleanAncName = stripSystemGeoCodesEdge(anc.name) || anc.name;
    const canonicalUrl = `${ROOT_URL}/referencia/${encodeURIComponent(anc.slug ?? slug)}`;
    const nearbyBiz = (rpc?.businesses as Array<Record<string, unknown>>) ?? [];

    return {
      title: `Comercios y Ofertas cerca de ${cleanAncName} (${cityLabel}) | esmasbarato.com`,
      description: `Encuentra comercios verificados, talleres, Cashea y ofertas hoy cerca de ${cleanAncName} (${anc.address_short}, ${cityLabel}).`.slice(
        0,
        160,
      ),
      keywords: [
        `cerca de ${cleanAncName.toLowerCase()}`,
        cleanAncName.toLowerCase(),
        ...(anc.seo_aliases ?? []).map((a) => a.toLowerCase()),
      ],
      canonicalUrl,
      ogImage: DEFAULT_OG,
      ogType: 'place',
      isoRegion: z?.iso_region || 'VE',
      placename: `${cleanAncName}, ${cityLabel}`,
      lat: anc.latitude,
      lng: anc.longitude,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          buildOrgGraphNode(),
          {
            '@type': 'Place',
            '@id': `${canonicalUrl}#place`,
            name: cleanAncName,
            address: anc.address_short,
            geo: { '@type': 'GeoCoordinates', latitude: anc.latitude, longitude: anc.longitude },
          },
          buildBreadcrumbsNode([
            { name: 'esmasbarato.com', url: `${ROOT_URL}/` },
            { name: 'Explorar Venezuela', url: `${ROOT_URL}/explorar` },
            ...(z ? [{ name: z.short_name, url: `${ROOT_URL}/zona/${z.slug}` }] : []),
            { name: cleanAncName, url: canonicalUrl },
          ]),
        ],
      },
      ssrBodyHtml: `<main data-edge-ssr="anchor" class="mx-auto max-w-4xl px-4 py-8"><h1>Comercios y Ofertas cerca de ${escapeHtml(cleanAncName)}</h1><p>Ubicación: ${escapeHtml(anc.address_short)}, ${escapeHtml(cityLabel)}. Directorio hiperlocal de locales verificados a pocos metros en esmasbarato.com.</p>${renderBusinessListHtml(nearbyBiz as Array<{ slug?: string; name?: string; tagline?: string; category?: string; landmark_reference?: string }>)}${renderCategoryLinksHtml()}</main>`,
    };
  }

  // 5. Sector Dinámico o Semilla (/zona/:zoneSlug/sector/:sectorSlug)
  const sectorMatch = /^\/zona\/([^/]+)\/sector\/([^/]+)$/i.exec(pathname);
  if (sectorMatch) {
    const zSlug = decodeURIComponent(sectorMatch[1]!).toLowerCase();
    const sSlug = decodeURIComponent(sectorMatch[2]!).toLowerCase();
    const rpc = await fetchSeoEntityRpc('sector', sSlug, env, zSlug);
    const staticZ = geoLibrary.zones.find((item) => item.slug.toLowerCase() === zSlug);
    const staticSec = staticZ
      ? geoLibrary.sectors.find((s) => s.zone_id === staticZ.id && s.slug.toLowerCase() === sSlug)
      : null;

    const z =
      (rpc?.found === true
        ? (rpc.zone as {
            slug: string;
            name: string;
            short_name: string;
            city: string;
            state: string;
            iso_region?: string;
          })
        : null) ?? staticZ;
    const sec =
      (rpc?.found === true
        ? (rpc.sector as {
            slug: string;
            name: string;
            seo_description?: string;
            center_lat: number;
            center_lng: number;
          })
        : null) ?? staticSec;

    if (z && sec) {
      const canonicalUrl = `${ROOT_URL}/zona/${encodeURIComponent(z.slug)}/sector/${encodeURIComponent(sec.slug)}`;
      const secBiz = (rpc?.businesses as Array<Record<string, unknown>>) ?? [];
      const desc =
        sec.seo_description ||
        `Comercios verificados, talleres, tiendas y ofertas del día en el sector ${sec.name}, ${z.short_name} (${z.city}).`;
      return {
        title: `Comercios y Ofertas en ${sec.name}, ${z.short_name} (${z.city}) | ${z.name}`,
        description: desc.slice(0, 160),
        canonicalUrl,
        ogImage: DEFAULT_OG,
        ogType: 'place',
        isoRegion: z.iso_region || 'VE',
        placename: `${sec.name}, ${z.short_name}, ${z.city}`,
        lat: sec.center_lat,
        lng: sec.center_lng,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            buildOrgGraphNode(),
            { '@type': 'Place', name: `${sec.name}, ${z.short_name}`, url: canonicalUrl },
            buildBreadcrumbsNode([
              { name: 'esmasbarato.com', url: `${ROOT_URL}/` },
              { name: z.short_name, url: `${ROOT_URL}/zona/${z.slug}` },
              { name: sec.name, url: canonicalUrl },
            ]),
          ],
        },
        ssrBodyHtml: `<main data-edge-ssr="sector" class="mx-auto max-w-4xl px-4 py-8"><h1>Comercios y Ofertas en ${escapeHtml(sec.name)} (${escapeHtml(z.short_name)})</h1><p>${escapeHtml(desc)}</p>${renderBusinessListHtml(secBiz as Array<{ slug?: string; name?: string; tagline?: string; category?: string; landmark_reference?: string }>)}${renderCategoryLinksHtml()}</main>`,
      };
    }
  }

  // 6. Zona Dinámica o Subdominio de Zona (/zona/:zoneSlug o encatia.esmasbarato.com/)
  const zoneMatch = /^\/zona\/([^/]+)$/i.exec(pathname);
  const zoneLookupKey = zoneMatch
    ? decodeURIComponent(zoneMatch[1]!).toLowerCase()
    : pathname === '/' && host !== 'esmasbarato.com' && host !== 'www.esmasbarato.com'
      ? host
      : '';

  if (zoneLookupKey) {
    const staticZone = zoneMatch
      ? geoLibrary.zones.find((z) => z.slug.toLowerCase() === zoneLookupKey)
      : geoLibrary.zones.find((z) => z.domain.toLowerCase() === host);
    const rpc = await fetchSeoEntityRpc('zone', zoneLookupKey, env);
    const liveZone =
      rpc?.found === true
        ? (rpc.zone as {
            slug: string;
            domain: string;
            name: string;
            short_name: string;
            city: string;
            state: string;
            iso_region?: string;
            seo_description?: string;
            center_lat: number;
            center_lng: number;
          })
        : null;
    const matchedZone = liveZone ?? staticZone;

    if (matchedZone) {
      const canonicalUrl =
        host === matchedZone.domain.toLowerCase()
          ? `https://${matchedZone.domain}/`
          : `${ROOT_URL}/zona/${encodeURIComponent(matchedZone.slug)}`;
      const desc =
        matchedZone.seo_description ||
        `Comercios verificados, talleres, repuestos, Cashea y ofertas hoy en ${matchedZone.short_name}, ${matchedZone.city} (${matchedZone.state}).`;
      const zBiz = (rpc?.businesses as Array<Record<string, unknown>>) ?? [];
      return {
        title: `${matchedZone.name} · Comercios, Talleres y Ofertas en ${matchedZone.short_name}, ${matchedZone.city}`,
        description: desc.slice(0, 160),
        canonicalUrl,
        ogImage: DEFAULT_OG,
        ogType: 'website',
        isoRegion: matchedZone.iso_region || 'VE',
        placename: `${matchedZone.short_name}, ${matchedZone.city}`,
        lat: matchedZone.center_lat,
        lng: matchedZone.center_lng,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            buildOrgGraphNode(),
            { '@type': 'WebSite', name: matchedZone.name, url: canonicalUrl },
          ],
        },
        ssrBodyHtml: `<main data-edge-ssr="zone" class="mx-auto max-w-4xl px-4 py-8"><h1>Comercios y Ofertas en ${escapeHtml(matchedZone.short_name)}, ${escapeHtml(matchedZone.city)}</h1><p>${escapeHtml(desc)}</p>${renderBusinessListHtml(zBiz as Array<{ slug?: string; name?: string; tagline?: string; category?: string; landmark_reference?: string }>)}${renderCategoryLinksHtml()}</main>`,
      };
    }
  }

  // 7. Estado (/estado/:stateSlug o subdominio encaracas.esmasbarato.com)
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
        : `${ROOT_URL}/estado/${encodeURIComponent(matchedState.slug)}`;
    return {
      title: `${enState} · Comercios, Talleres y Ofertas en ${matchedState.display_city} | esmasbarato.com`,
      description: matchedState.seo_description.slice(0, 160),
      canonicalUrl,
      ogImage: DEFAULT_OG,
      ogType: 'website',
      isoRegion: matchedState.iso_region || 'VE',
      placename: `${matchedState.display_city}, ${matchedState.name}`,
      lat: matchedState.center_lat,
      lng: matchedState.center_lng,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          buildOrgGraphNode(),
          { '@type': 'WebSite', name: `${enState} · esmasbarato.com`, url: canonicalUrl },
        ],
      },
      ssrBodyHtml: `<main data-edge-ssr="state" class="mx-auto max-w-4xl px-4 py-8"><h1>Comercios y Zonas Populares en ${escapeHtml(matchedState.name)} (${escapeHtml(matchedState.display_city)})</h1><p>${escapeHtml(matchedState.seo_description)}</p>${renderCategoryLinksHtml()}</main>`,
    };
  }

  // 8. Portada Nacional (/) o Explorador (/explorar)
  const canonicalUrl = pathname === '/explorar' ? `${ROOT_URL}/explorar` : `${ROOT_URL}/`;
  const statesNav = geoLibrary.states
    .map(
      (s) =>
        `<li><a href="${ROOT_URL}/estado/${encodeURIComponent(s.slug)}">${escapeHtml(s.name)} (${escapeHtml(s.display_city)})</a></li>`,
    )
    .join('');

  return {
    title:
      pathname === '/explorar'
        ? 'Directorio de los 24 Estados, Zonas, Categorías, #Tags y Referencias de Venezuela | esmasbarato.com'
        : 'esmasbarato.com | Comercios, Ofertas Hoy y Cashea en Venezuela (enCaracas · enCatia)',
    description:
      'Encuentra comercios verificados, ofertas hoy, talleres, Cashea, Pago Móvil y delivery en los 24 estados de Venezuela organizados por zona, sector, referencia, categoría y #tag.',
    canonicalUrl,
    ogImage: DEFAULT_OG,
    ogType: 'website',
    isoRegion: 'VE',
    placename: 'Venezuela',
    lat: 10.4806,
    lng: -66.9036,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        buildOrgGraphNode(),
        {
          '@type': 'WebSite',
          '@id': `${ROOT_URL}/#website`,
          name: 'esmasbarato.com',
          url: ROOT_URL,
          inLanguage: 'es-VE',
        },
      ],
    },
    ssrBodyHtml: `<main data-edge-ssr="hub" class="mx-auto max-w-4xl px-4 py-8"><h1>esmasbarato.com — Directorio Comercial Hiperlocal de Venezuela</h1><p>Ubica comercios verificados, talleres, tiendas, ofertas del día, Cashea y Pago Móvil en los 24 estados de Venezuela.</p>${renderCategoryLinksHtml()}<section><h2>24 Estados de Venezuela</h2><ul>${statesNav}</ul></section></main>`,
  };
}

function isBotOrCrawlerUserAgent(uaRaw: string | null): boolean {
  if (!uaRaw) return false;
  return /googlebot|bingbot|yandex|baiduspider|duckduckbot|slurp|applebot|facebookexternalhit|facebot|whatsapp|telegrambot|twitterbot|linkedinbot|slackbot|discordbot|pinterest|gptbot|oai-searchbot|chatgpt-user|claudebot|anthropic-ai|perplexitybot|bytespider|ahrefsbot|semrushbot|mj12bot|lighthouse|chrome-lighthouse/i.test(
    uaRaw,
  );
}

export const onRequest = async (context: {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
}): Promise<Response> => {
  const { request, env, next } = context;
  const url = new URL(request.url);

  // Evitar que un asset JS/CSS inexistente (hash de deploy anterior) devuelva index.html con MIME text/html
  if (url.pathname.startsWith('/assets/')) {
    const assetRes = await next();
    const assetType = (assetRes.headers.get('content-type') || '').toLowerCase();
    if (assetType.includes('text/html')) {
      return new Response('Chunk desactualizado', {
        status: 404,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }
    return assetRes;
  }

  // Dejar pasar endpoints API y recursos no-HTML (.js, .css, .xml, .txt, .md, .json, imágenes, etc.)
  if (
    url.pathname.startsWith('/api/') ||
    /\.(js|css|svg|png|jpg|jpeg|webp|ico|xml|txt|md|json|webmanifest|woff2?)$/i.test(url.pathname)
  ) {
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
      status: seo.statusCode ?? response.status,
      noindex: Boolean(seo.noindex),
    }),
  );

  const robotsContent = seo.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  const injectedHeadHtml = [
    `<link rel="canonical" href="${escapeHtml(seo.canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="es-VE" href="${escapeHtml(seo.canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="es" href="${escapeHtml(seo.canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(seo.canonicalUrl)}" />`,
    `<meta name="robots" content="${robotsContent}" />`,
    seo.keywords && seo.keywords.length > 0
      ? `<meta name="keywords" content="${escapeHtml(seo.keywords.join(', '))}" />`
      : '',
    `<meta name="geo.region" content="${escapeHtml(seo.isoRegion)}" />`,
    `<meta name="geo.placename" content="${escapeHtml(seo.placename)}" />`,
    `<meta name="geo.position" content="${seo.lat};${seo.lng}" />`,
    `<meta name="ICBM" content="${seo.lat}, ${seo.lng}" />`,
    `<meta property="og:locale" content="es_VE" />`,
    `<meta property="og:site_name" content="esmasbarato.com" />`,
    `<meta property="og:type" content="${escapeHtml(seo.ogType)}" />`,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
    `<meta property="og:url" content="${escapeHtml(seo.canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(seo.ogImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(seo.ogImage)}" />`,
    !seo.noindex && Object.keys(seo.jsonLd).length > 0
      ? `<script id="edge-seo-jsonld" type="application/ld+json">${safeJsonLdString(seo.jsonLd)}</script>`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const RewriterCtor = (globalThis as any).HTMLRewriter;
  if (!RewriterCtor) {
    return response;
  }

  let rewriter = new RewriterCtor()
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
      'meta[name="robots"], meta[name="keywords"], meta[name="geo.region"], meta[name="geo.placename"], meta[name="geo.position"], meta[name="ICBM"], meta[property="og:locale"], meta[property="og:site_name"], meta[property="og:type"], meta[property="og:title"], meta[property="og:description"], meta[property="og:url"], meta[property="og:image"], meta[name="twitter:card"], meta[name="twitter:title"], meta[name="twitter:description"], meta[name="twitter:image"], link[rel="canonical"], link[rel="alternate"]',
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
    });

  const isBot = isBotOrCrawlerUserAgent(request.headers.get('user-agent'));
  if (seo.ssrBodyHtml && isBot) {
    rewriter = rewriter.on('div#root', {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      element(el: any) {
        el.setInnerContent(seo.ssrBodyHtml, { html: true });
      },
    });
  }

  const transformed = rewriter.transform(response);
  const outHeaders = new Headers(transformed.headers);
  outHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  return new Response(transformed.body, {
    status: seo.statusCode && seo.statusCode !== response.status ? seo.statusCode : response.status,
    headers: outHeaders,
  });
};
