// Fecha y hora: 2026-12-02 09:42:00-04:00 (America/Caracas)
import {
  BUSINESS_CATEGORIES,
  DAY_ORDER,
  ENCATIA_SALES_WHATSAPP,
  GEO_ANCHOR_TYPE_LABELS,
  getCategoryLabel,
  getMergedBusinessCategories,
  getPaymentLabel,
  getSectorLabel,
} from './constants';
import { stripAccentsLower, stripSystemGeoCodes } from './geo-scanner';
import type {
  Business,
  BusinessCategory,
  DayKey,
  GeoAnchor,
  GeoBlock,
  GeoSector,
  GeoSeoMetadata,
  GeoState,
  GlobalRatingSummary,
  Offer,
  ZoneConfig,
} from './types';

export const CANONICAL_ROOT_DOMAIN = 'https://esmasbarato.com';
export const DEFAULT_OG_IMAGE = `${CANONICAL_ROOT_DOMAIN}/brand/encatia_oficial.png`;
export const INDEXNOW_PUBLIC_KEY = 'esmasbaratoindexnow2026ve';

export interface SeoTagSummary {
  slug: string;
  label: string;
  businessCount: number;
  updatedAt?: string;
}

export interface SeoCategorySummary {
  slug: BusinessCategory;
  label: string;
  shortLabel: string;
  businessCount: number;
  updatedAt?: string;
}

/**
 * Normalizador determinístico de slugs para tags comerciales (100% compatible con public.seo_slugify_tag en PostgreSQL).
 */
export function slugifySeoTag(rawTag: string): string {
  const withoutHash = rawTag.trim().replace(/^#+/, '');
  const normalized = stripAccentsLower(withoutHash)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized.slice(0, 64).replace(/^-+|-+$/g, '');
}

export function humanizeTagSlug(tagSlug: string): string {
  const clean = tagSlug.replace(/^#+/, '').replace(/-/g, ' ').trim();
  if (!clean) return 'Comercio Local';
  return clean.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function isValidBusinessCategory(slug: string | undefined | null): slug is BusinessCategory {
  if (!slug) return false;
  return getMergedBusinessCategories().some((c) => c.value === slug.toLowerCase());
}

export function extractActiveTagSummaries(businesses: Business[]): SeoTagSummary[] {
  const map = new Map<string, { label: string; ids: Set<string>; updatedAt?: string }>();
  for (const biz of businesses) {
    if (biz.status !== 'active') continue;
    for (const rawTag of biz.tags ?? []) {
      const slug = slugifySeoTag(rawTag);
      if (!slug) continue;
      const cleanLabel = rawTag.trim().replace(/^#+/, '') || humanizeTagSlug(slug);
      const entry = map.get(slug);
      if (!entry) {
        map.set(slug, {
          label: cleanLabel,
          ids: new Set([biz.id]),
          updatedAt: biz.updated_at,
        });
      } else {
        entry.ids.add(biz.id);
        if (biz.updated_at && (!entry.updatedAt || biz.updated_at > entry.updatedAt)) {
          entry.updatedAt = biz.updated_at;
        }
      }
    }
  }
  return Array.from(map.entries())
    .map(([slug, data]) => ({
      slug,
      label: data.label,
      businessCount: data.ids.size,
      updatedAt: data.updatedAt,
    }))
    .sort((a, b) => b.businessCount - a.businessCount || a.slug.localeCompare(b.slug));
}

export function extractCategorySummaries(businesses: Business[]): SeoCategorySummary[] {
  const active = businesses.filter((b) => b.status === 'active');
  const merged = getMergedBusinessCategories();
  const knownSlugs = new Set(merged.map((c) => c.value));
  const extraSlugs = active
    .map((b) => b.category)
    .filter((cat) => cat && !knownSlugs.has(cat));
  const allCats = [
    ...merged,
    ...Array.from(new Set(extraSlugs)).map((slug) => ({
      value: slug,
      label: getCategoryLabel(slug),
      shortLabel: getCategoryLabel(slug),
      fallbackImage: BUSINESS_CATEGORIES[7]!.fallbackImage,
    })),
  ];

  return allCats.map((cat) => {
    const matching = active.filter((b) => b.category === cat.value);
    let maxUpdated: string | undefined;
    for (const m of matching) {
      if (m.updated_at && (!maxUpdated || m.updated_at > maxUpdated)) {
        maxUpdated = m.updated_at;
      }
    }
    return {
      slug: cat.value,
      label: cat.label,
      shortLabel: cat.shortLabel,
      businessCount: matching.length,
      updatedAt: maxUpdated,
    };
  });
}

const SCHEMA_TYPE_BY_CATEGORY: Record<string, string> = {
  talleres: 'AutoRepair',
  'barberias-estetica': 'HairSalon',
  comida: 'FoodEstablishment',
  'tecnicos-reparacion': 'Store',
  repuestos: 'AutoPartsStore',
  'hogar-servicios': 'HomeAndConstructionBusiness',
  'salud-farmacia': 'Pharmacy',
  'comercio-general': 'Store',
  'centro-comercial': 'ShoppingCenter',
  carniceria: 'Store',
  supermercado: 'GroceryStore',
};

const SCHEMA_DAY_MAP: Record<DayKey, string> = {
  mon: 'https://schema.org/Monday',
  tue: 'https://schema.org/Tuesday',
  wed: 'https://schema.org/Wednesday',
  thu: 'https://schema.org/Thursday',
  fri: 'https://schema.org/Friday',
  sat: 'https://schema.org/Saturday',
  sun: 'https://schema.org/Sunday',
};

export function toAbsoluteMediaUrl(url?: string | null): string {
  if (!url || !url.trim()) return DEFAULT_OG_IMAGE;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('data:')) return DEFAULT_OG_IMAGE;
  return `${CANONICAL_ROOT_DOMAIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function buildOrganizationSchema(): Record<string, unknown> {
  return {
    '@type': 'Organization',
    '@id': `${CANONICAL_ROOT_DOMAIN}/#organization`,
    name: 'esmasbarato.com',
    alternateName: ['enCatia', 'enCaracas', 'Hub Comercial esmasbarato.com Venezuela'],
    url: CANONICAL_ROOT_DOMAIN,
    logo: {
      '@type': 'ImageObject',
      url: DEFAULT_OG_IMAGE,
    },
    areaServed: {
      '@type': 'Country',
      name: 'Venezuela',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: `+${ENCATIA_SALES_WHATSAPP.replace(/\D/g, '')}`,
      email: 'ventas@esmasbarato.com',
      contactType: 'customer service',
      areaServed: 'VE',
      availableLanguage: ['es'],
    },
  };
}

export function buildWebSiteSchema(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': `${CANONICAL_ROOT_DOMAIN}/#website`,
    name: 'esmasbarato.com · Comercios, Talleres y Ofertas en Venezuela',
    alternateName: 'esmasbarato.com',
    url: CANONICAL_ROOT_DOMAIN,
    inLanguage: 'es-VE',
    publisher: {
      '@id': `${CANONICAL_ROOT_DOMAIN}/#organization`,
    },
  };
}

export function buildBreadcrumbsSchema(
  items: Array<{ name: string; url: string }>,
): Record<string, unknown> {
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

export function buildHomeSeo(params: {
  mode: 'national' | 'state' | 'zone';
  activeState: GeoState | null;
  activeZone: ZoneConfig | null;
  verifiedCount?: number;
  offersCount?: number;
}): GeoSeoMetadata {
  const { mode, activeState, activeZone, verifiedCount = 12, offersCount = 8 } = params;

  if (mode === 'national') {
    const canonicalUrl = `${CANONICAL_ROOT_DOMAIN}/`;
    return {
      title: 'esmasbarato.com | Comercios, Ofertas Hoy y Cashea en Venezuela',
      description:
        'Encuentra comercios verificados, ofertas calientes, talleres, Cashea y Pago Móvil en Caracas (enCaracas, enCatia), La Guaira, Miranda y los 24 estados de Venezuela.',
      canonicalUrl,
      h1: 'Comercios Verificados y Ofertas Hoy en Toda Venezuela',
      answerSummary:
        'esmasbarato.com es el directorio comercial hiperlocal de Venezuela que conecta compradores con tiendas verificadas, talleres, ofertas del día, Cashea, Pago Móvil y delivery en los 24 estados del país, organizados por zona, sector, cuadra y punto de referencia.',
      keywords: [
        'esmasbarato',
        'encaracas',
        'encatia',
        'comercios en venezuela',
        'ofertas hoy caracas',
        'tiendas con cashea',
        'pago movil delivery',
      ],
      isoRegion: 'VE',
      placename: 'Venezuela',
      latitude: 10.4806,
      longitude: -66.9036,
      ogImage: DEFAULT_OG_IMAGE,
      ogType: 'website',
      jsonLdGraph: [
        buildOrganizationSchema(),
        buildWebSiteSchema(),
        buildBreadcrumbsSchema([{ name: 'Venezuela', url: canonicalUrl }]),
      ],
    };
  }

  if (mode === 'state' && activeState) {
    const enState = activeState.subdomain?.split('.')[0] ?? `en${activeState.slug}`;
    const canonicalUrl = activeState.subdomain
      ? `https://${activeState.subdomain}/`
      : `${CANONICAL_ROOT_DOMAIN}/estado/${activeState.slug}`;
    return {
      title: `${enState} · Comercios, Talleres y Ofertas en ${activeState.display_city} | esmasbarato.com`,
      description:
        activeState.seo_description ??
        `Directorio comercial de ${activeState.display_city} (${activeState.name}): ${verifiedCount}+ comercios, ofertas hoy, Cashea, Pago Móvil y delivery por zonas y puntos de referencia.`,
      canonicalUrl,
      h1: `Comercios, Talleres y Ofertas en ${activeState.display_city} (${enState})`,
      answerSummary: `${enState} reúne los comercios verificados, talleres, farmacias y ofertas activas de ${activeState.display_city} (${activeState.name}), organizados por zonas populares, sectores, cuadras comerciales y puntos de referencia cercanos con contacto directo y precios actualizados.`,
      keywords: activeState.seo_keywords ?? [enState, activeState.display_city.toLowerCase()],
      isoRegion: activeState.iso_region ?? 'VE',
      placename: `${activeState.display_city}, ${activeState.name}, Venezuela`,
      latitude: activeState.center_lat,
      longitude: activeState.center_lng,
      ogImage: DEFAULT_OG_IMAGE,
      ogType: 'website',
      jsonLdGraph: [
        buildOrganizationSchema(),
        buildWebSiteSchema(),
        buildBreadcrumbsSchema([
          { name: 'Venezuela', url: `${CANONICAL_ROOT_DOMAIN}/explorar` },
          { name: `${activeState.name} (${enState})`, url: canonicalUrl },
        ]),
      ],
    };
  }

  const zone = activeZone!;
  const canonicalUrl = zone.domain?.includes('.esmasbarato.com')
    ? `https://${zone.domain}/`
    : `${CANONICAL_ROOT_DOMAIN}/zona/${zone.slug}`;
  const sectorSample = zone.sectors
    .filter((s) => s.value !== 'otro')
    .slice(0, 4)
    .map((s) => s.shortLabel)
    .join(', ');

  return {
    title: `${zone.name} · Comercios, Talleres y Ofertas en ${zone.short_name}, ${zone.city}`,
    description: `Descubre ${offersCount}+ ofertas calientes y comercios verificados en ${zone.short_name} (${sectorSample || zone.city}). Filtra por Cashea, Pago Móvil, delivery y puntos de referencia.`,
    canonicalUrl,
    h1: `Comercios, Talleres y Ofertas Hoy en ${zone.short_name} (${zone.name})`,
    answerSummary: `${zone.name} es el portal hiperlocal de ${zone.short_name} en ${zone.city} (${zone.state}), donde vecinos y compradores consultan ofertas verificadas del día, talleres, repuestos, comercios con Cashea o Pago Móvil y ubicaciones exactas por punto de referencia.`,
    keywords: [
      zone.name.toLowerCase(),
      `encaracas`,
      `comercios en ${zone.short_name.toLowerCase()}`,
      `ofertas en ${zone.short_name.toLowerCase()}`,
      ...(zone.seo_keywords ?? []),
    ],
    isoRegion: zone.iso_region ?? activeState?.iso_region ?? 'VE-A',
    placename: `${zone.short_name}, ${zone.city}, ${zone.state}`,
    latitude: zone.center_lat,
    longitude: zone.center_lng,
    ogImage: toAbsoluteMediaUrl(zone.logo_url?.replace('.svg', '_oficial.png') ?? DEFAULT_OG_IMAGE),
    ogType: 'website',
    jsonLdGraph: [
      buildOrganizationSchema(),
      buildWebSiteSchema(),
      buildBreadcrumbsSchema([
        { name: 'Venezuela', url: `${CANONICAL_ROOT_DOMAIN}/explorar` },
        ...(activeState
          ? [
              {
                name: activeState.name,
                url: `${CANONICAL_ROOT_DOMAIN}/estado/${activeState.slug}`,
              },
            ]
          : []),
        { name: `${zone.short_name} (${zone.name})`, url: canonicalUrl },
      ]),
    ],
  };
}

export function buildExploreVenezuelaSeo(counts: {
  states: number;
  zones: number;
  sectors: number;
  anchors: number;
}): GeoSeoMetadata {
  const canonicalUrl = `${CANONICAL_ROOT_DOMAIN}/explorar`;
  return {
    title: 'Directorio de Estados, Zonas, Sectores y Referencias de Venezuela | esmasbarato.com',
    description: `Explora los ${counts.states} estados, ${counts.zones} zonas populares, ${counts.sectors} sectores y ${counts.anchors}+ puntos de referencia comerciales de Venezuela en esmasbarato.com.`,
    canonicalUrl,
    h1: 'Mapa Comercial de Venezuela: Estados, Zonas, Sectores y Puntos de Referencia',
    answerSummary: `Índice territorial completo de esmasbarato.com con cobertura en las ${counts.states} entidades federales de Venezuela, incluyendo enCaracas, enCatia, enLaGuaira, enMiranda, Zulia, Carabobo, Lara, Aragua y cientos de sectores, cuadras comerciales y puntos de referencia.`,
    keywords: [
      'directorio comercial venezuela',
      'encaracas',
      'encatia',
      'enmiranda',
      'enlaguaira',
      'enzulia',
      'encarabobo',
      'puntos de referencia caracas',
    ],
    isoRegion: 'VE',
    placename: 'Venezuela',
    latitude: 10.4806,
    longitude: -66.9036,
    ogImage: DEFAULT_OG_IMAGE,
    ogType: 'website',
    jsonLdGraph: [
      buildOrganizationSchema(),
      buildWebSiteSchema(),
      buildBreadcrumbsSchema([
        { name: 'esmasbarato.com', url: `${CANONICAL_ROOT_DOMAIN}/` },
        { name: 'Explorar Venezuela', url: canonicalUrl },
      ]),
    ],
  };
}

export function buildSectorSeo(params: {
  state?: GeoState | null;
  zone: ZoneConfig;
  sector: GeoSector;
  blocks: GeoBlock[];
  anchors: GeoAnchor[];
}): GeoSeoMetadata {
  const { state, zone, sector, blocks, anchors } = params;
  const canonicalUrl = `${CANONICAL_ROOT_DOMAIN}/zona/${zone.slug}/sector/${sector.slug}`;
  const anchorNames = anchors
    .slice(0, 3)
    .map((a) => a.name)
    .join(', ');
  return {
    title: `Comercios y Ofertas en ${sector.name}, ${zone.short_name} (${zone.city}) | ${zone.name}`,
    description: `Guía comercial del sector ${sector.name} en ${zone.short_name}, ${zone.city}${anchorNames ? ` cerca de ${anchorNames}` : ''}. ${blocks.length} cuadras activas, Cashea, Pago Móvil y chat directo.`,
    canonicalUrl,
    h1: `Comercios, Cuadras y Ofertas en ${sector.name} (${zone.short_name})`,
    answerSummary: `El sector ${sector.name} en ${zone.short_name}, ${zone.city} (${zone.state}) cuenta con ${blocks.length} cuadras comerciales y ${anchors.length} puntos de referencia registrados en ${zone.name} (${CANONICAL_ROOT_DOMAIN}), facilitando ubicar talleres, tiendas, repuestos y ofertas verificadas a pocos metros.`,
    keywords: [
      `${sector.name.toLowerCase()} ${zone.short_name.toLowerCase()}`,
      `comercios en ${sector.name.toLowerCase()}`,
      zone.name.toLowerCase(),
      ...(sector.seo_keywords ?? []),
    ],
    isoRegion: zone.iso_region ?? state?.iso_region ?? 'VE-A',
    placename: `${sector.name}, ${zone.short_name}, ${zone.city}`,
    latitude: sector.center_lat,
    longitude: sector.center_lng,
    ogImage: DEFAULT_OG_IMAGE,
    ogType: 'place',
    jsonLdGraph: [
      buildOrganizationSchema(),
      buildBreadcrumbsSchema([
        { name: 'Venezuela', url: `${CANONICAL_ROOT_DOMAIN}/explorar` },
        ...(state ? [{ name: state.name, url: `${CANONICAL_ROOT_DOMAIN}/estado/${state.slug}` }] : []),
        { name: zone.short_name, url: `${CANONICAL_ROOT_DOMAIN}/zona/${zone.slug}` },
        { name: sector.name, url: canonicalUrl },
      ]),
    ],
  };
}

export function buildAnchorSeo(params: {
  anchor: GeoAnchor;
  state?: GeoState | null;
  zone?: ZoneConfig | null;
  sector?: GeoSector | null;
  nearbyBusinessesCount: number;
}): GeoSeoMetadata {
  const { anchor, state, zone, sector, nearbyBusinessesCount } = params;
  const cleanAnchorName = stripSystemGeoCodes(anchor.name) || anchor.name;
  const slug = anchor.slug ?? anchor.id;
  const canonicalUrl = `${CANONICAL_ROOT_DOMAIN}/referencia/${slug}`;
  const cityLabel = zone ? `${zone.short_name}, ${zone.city}` : state?.display_city ?? 'Venezuela';
  const typeLabel = GEO_ANCHOR_TYPE_LABELS[anchor.anchor_type] ?? 'Punto de Referencia';

  return {
    title: `Comercios y Ofertas cerca de ${cleanAnchorName} (${cityLabel}) | esmasbarato.com`,
    description: `Ubica ${nearbyBusinessesCount}+ comercios, talleres, tiendas con Cashea y ofertas hoy cerca de ${cleanAnchorName} (${anchor.address_short}, ${cityLabel}).`,
    canonicalUrl,
    h1: `Comercios y Ofertas cerca de ${cleanAnchorName}`,
    answerSummary: `${cleanAnchorName} (${typeLabel} en ${anchor.address_short}, ${cityLabel}) es un punto de referencia comercial registrado en esmasbarato.com para encontrar locales verificados, talleres, farmacias y promociones del día a menos de 300 metros.`,
    keywords: [
      `cerca de ${cleanAnchorName.toLowerCase()}`,
      cleanAnchorName.toLowerCase(),
      ...(anchor.seo_aliases ?? []),
      zone?.name.toLowerCase() ?? 'esmasbarato',
    ],
    isoRegion: zone?.iso_region ?? state?.iso_region ?? 'VE',
    placename: `${cleanAnchorName}, ${cityLabel}`,
    latitude: anchor.latitude,
    longitude: anchor.longitude,
    ogImage: DEFAULT_OG_IMAGE,
    ogType: 'place',
    jsonLdGraph: [
      buildOrganizationSchema(),
      {
        '@type': 'Place',
        '@id': `${canonicalUrl}#place`,
        name: cleanAnchorName,
        description: `${typeLabel} ubicado en ${anchor.address_short}, ${cityLabel}.`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: anchor.address_short,
          addressLocality: zone?.city ?? state?.display_city ?? 'Caracas',
          addressRegion: zone?.state ?? state?.name ?? 'Distrito Capital',
          addressCountry: 'VE',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: anchor.latitude,
          longitude: anchor.longitude,
        },
      },
      buildBreadcrumbsSchema([
        { name: 'Venezuela', url: `${CANONICAL_ROOT_DOMAIN}/explorar` },
        ...(state ? [{ name: state.name, url: `${CANONICAL_ROOT_DOMAIN}/estado/${state.slug}` }] : []),
        ...(zone ? [{ name: zone.short_name, url: `${CANONICAL_ROOT_DOMAIN}/zona/${zone.slug}` }] : []),
        ...(zone && sector
          ? [{ name: sector.name, url: `${CANONICAL_ROOT_DOMAIN}/zona/${zone.slug}/sector/${sector.slug}` }]
          : []),
        { name: cleanAnchorName, url: canonicalUrl },
      ]),
    ],
  };
}

export function buildBusinessSeo(params: {
  business: Business;
  zone: ZoneConfig;
  offers: Offer[];
  ratingSummary: GlobalRatingSummary;
}): GeoSeoMetadata {
  const { business, zone, offers, ratingSummary } = params;
  const canonicalUrl = `${CANONICAL_ROOT_DOMAIN}/comercio/${business.slug}`;
  const sectorLabel = getSectorLabel(business.sector, business.custom_sector);
  const categoryLabel = getCategoryLabel(business.category);
  const paymentsText = (business.payment_methods ?? []).slice(0, 3).map(getPaymentLabel).join(', ');

  const cleanLandmark = stripSystemGeoCodes(business.landmark_reference) || sectorLabel;

  const schedule = business.schedule ?? {};
  const openingHoursSpecification = DAY_ORDER.filter((d) => schedule[d] && !schedule[d].closed).map(
    (d) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: SCHEMA_DAY_MAP[d],
      opens: schedule[d]?.open ?? '08:00',
      closes: schedule[d]?.close ?? '18:00',
    }),
  );

  const sameAs = [
    business.social_profiles?.website_url,
    business.social_profiles?.instagram_handle
      ? `https://instagram.com/${business.social_profiles.instagram_handle.replace(/^@/, '')}`
      : undefined,
    business.social_profiles?.tiktok_handle
      ? `https://tiktok.com/@${business.social_profiles.tiktok_handle.replace(/^@/, '')}`
      : undefined,
    business.social_profiles?.facebook_url,
    business.maps_url,
  ].filter((x): x is string => Boolean(x && x.trim()));

  const activeApprovedOffers = offers.filter((o) => o.is_active && o.moderation_status === 'approved');

  const localBusinessSchema: Record<string, unknown> = {
    '@type': SCHEMA_TYPE_BY_CATEGORY[business.category] ?? 'LocalBusiness',
    '@id': `${canonicalUrl}#business`,
    name: business.name,
    description: business.description || business.tagline,
    url: canonicalUrl,
    image: [toAbsoluteMediaUrl(business.cover_image_url)],
    telephone: `+${(business.whatsapp_phone ?? '').replace(/\D/g, '')}`,
    priceRange: '$$',
    paymentAccepted: (business.payment_methods ?? []).map(getPaymentLabel).join(', '),
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${sectorLabel} — ${cleanLandmark}`,
      addressLocality: zone.city,
      addressRegion: zone.state,
      addressCountry: 'VE',
    },
    ...(business.latitude && business.longitude
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: business.latitude,
            longitude: business.longitude,
          },
        }
      : {}),
    ...(business.maps_url ? { hasMap: business.maps_url } : {}),
    ...(openingHoursSpecification.length > 0 ? { openingHoursSpecification } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(ratingSummary.has_ratings && ratingSummary.total_reviews > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(ratingSummary.score.toFixed(1)),
            reviewCount: ratingSummary.total_reviews,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(business.tags && business.tags.length > 0
      ? {
          knowsAbout: business.tags.map((t) => t.trim().replace(/^#+/, '')).filter(Boolean),
          keywords: [
            business.name,
            categoryLabel,
            sectorLabel,
            zone.short_name,
            ...business.tags.map((t) => t.trim().replace(/^#+/, '')),
          ]
            .filter(Boolean)
            .join(', '),
        }
      : {}),
    ...(activeApprovedOffers.length > 0
      ? {
          makesOffer: activeApprovedOffers.slice(0, 6).map((offer) => ({
            '@type': 'Offer',
            name: offer.title,
            description: offer.description,
            availability: 'https://schema.org/InStock',
            validThrough: offer.expires_at,
            url: canonicalUrl,
          })),
        }
      : {}),
  };

  return {
    title: `${business.name} en ${sectorLabel}, ${zone.short_name} | ${zone.name}`,
    description: `${business.tagline || categoryLabel} en ${sectorLabel} (${cleanLandmark}). ${paymentsText ? `Acepta ${paymentsText}. ` : ''}${business.has_delivery ? 'Con delivery. ' : ''}Contacto directo en ${zone.name}.`.slice(
      0,
      160,
    ),
    canonicalUrl,
    h1: business.name,
    answerSummary: `${business.name} (${categoryLabel}) está ubicado en ${sectorLabel}, ${zone.short_name}, ${zone.city} (${cleanLandmark}). ${business.tagline}`,
    keywords: [
      business.name.toLowerCase(),
      `${categoryLabel.toLowerCase()} en ${sectorLabel.toLowerCase()}`,
      `${categoryLabel.toLowerCase()} en ${zone.short_name.toLowerCase()}`,
      ...(business.tags ?? []).map((t) => t.toLowerCase()),
      zone.name.toLowerCase(),
    ],
    isoRegion: zone.iso_region ?? 'VE-A',
    placename: `${sectorLabel}, ${zone.short_name}, ${zone.city}`,
    latitude: business.latitude ?? zone.center_lat,
    longitude: business.longitude ?? zone.center_lng,
    ogImage: toAbsoluteMediaUrl(business.cover_image_url),
    ogType: 'business.business',
    jsonLdGraph: [
      buildOrganizationSchema(),
      localBusinessSchema,
      buildBreadcrumbsSchema([
        { name: 'esmasbarato.com', url: `${CANONICAL_ROOT_DOMAIN}/` },
        { name: zone.short_name, url: `${CANONICAL_ROOT_DOMAIN}/zona/${zone.slug}` },
        { name: categoryLabel, url: `${CANONICAL_ROOT_DOMAIN}/categoria/${business.category}` },
        { name: business.name, url: canonicalUrl },
      ]),
    ],
  };
}

export function buildCategorySeo(params: {
  category: BusinessCategory;
  businessesCount: number;
  offersCount: number;
  topTags?: SeoTagSummary[];
  sampleBusinesses?: Business[];
}): GeoSeoMetadata {
  const { category, businessesCount, offersCount, topTags = [], sampleBusinesses = [] } = params;
  const catLabel = getCategoryLabel(category);
  const canonicalUrl = `${CANONICAL_ROOT_DOMAIN}/categoria/${category}`;
  const tagLabels = topTags.slice(0, 5).map((t) => t.label);

  return {
    title: `${catLabel} en Venezuela · Comercios Verificados y Ofertas | esmasbarato.com`,
    description: `Directorio de ${catLabel.toLowerCase()} en Caracas, Catia, La Guaira, Miranda y toda Venezuela (${businessesCount} comercios registrados${offersCount > 0 ? `, ${offersCount} ofertas hoy` : ''}). Cashea, Pago Móvil y contacto directo.`.slice(
      0,
      160,
    ),
    canonicalUrl,
    h1: `${catLabel} en Venezuela`,
    answerSummary: `Encuentra ${businessesCount > 0 ? `${businessesCount} comercios activos de ` : 'locales verificados de '}${catLabel.toLowerCase()} en esmasbarato.com distribuidos por estado, zona, sector y punto de referencia en Venezuela${tagLabels.length > 0 ? `, destacando especialidades como ${tagLabels.join(', ')}` : ''}, con contacto directo por WhatsApp y ofertas del día.`,
    keywords: [
      `${catLabel.toLowerCase()} en venezuela`,
      `${catLabel.toLowerCase()} en caracas`,
      `${catLabel.toLowerCase()} en catia`,
      ...tagLabels.map((t) => t.toLowerCase()),
      'esmasbarato',
    ],
    isoRegion: 'VE',
    placename: 'Venezuela',
    latitude: 10.4806,
    longitude: -66.9036,
    ogImage: DEFAULT_OG_IMAGE,
    ogType: 'website',
    jsonLdGraph: [
      buildOrganizationSchema(),
      {
        '@type': 'CollectionPage',
        '@id': `${canonicalUrl}#collection`,
        name: `${catLabel} en Venezuela`,
        description: `Comercios verificados, precios y ofertas de ${catLabel.toLowerCase()} en esmasbarato.com.`,
        url: canonicalUrl,
        ...(sampleBusinesses.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: businessesCount,
                itemListElement: sampleBusinesses.slice(0, 12).map((b, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: b.name,
                  url: `${CANONICAL_ROOT_DOMAIN}/comercio/${b.slug}`,
                })),
              },
            }
          : {}),
      },
      buildBreadcrumbsSchema([
        { name: 'esmasbarato.com', url: `${CANONICAL_ROOT_DOMAIN}/` },
        { name: 'Explorar Venezuela', url: `${CANONICAL_ROOT_DOMAIN}/explorar` },
        { name: catLabel, url: canonicalUrl },
      ]),
    ],
  };
}

export function buildTagSeo(params: {
  tagSlug: string;
  tagLabel?: string;
  businessesCount: number;
  offersCount: number;
  relatedCategories?: BusinessCategory[];
  sampleBusinesses?: Business[];
}): GeoSeoMetadata {
  const {
    tagSlug,
    tagLabel,
    businessesCount,
    offersCount,
    relatedCategories = [],
    sampleBusinesses = [],
  } = params;
  const cleanSlug = slugifySeoTag(tagSlug) || 'comercio-local';
  const displayLabel = tagLabel?.trim().replace(/^#+/, '') || humanizeTagSlug(cleanSlug);
  const canonicalUrl = `${CANONICAL_ROOT_DOMAIN}/tag/${cleanSlug}`;
  const catNames = relatedCategories.slice(0, 3).map((cat) => getCategoryLabel(cat));

  return {
    title: `${displayLabel} · Comercios, Talleres y Ofertas en Venezuela | esmasbarato.com`,
    description: `Ubica ${businessesCount > 0 ? `${businessesCount} ` : ''}comercios y servicios con #${displayLabel} en Venezuela${catNames.length > 0 ? ` (${catNames.join(', ')})` : ''}. Contacto directo, precios hoy, Cashea y Pago Móvil en esmasbarato.com.`.slice(
      0,
      160,
    ),
    canonicalUrl,
    h1: `#${displayLabel} — Comercios y Servicios en Venezuela`,
    answerSummary: `Explora los comercios, talleres y tiendas etiquetadas con "${displayLabel}" en esmasbarato.com${businessesCount > 0 ? ` (${businessesCount} locales activos${offersCount > 0 ? ` y ${offersCount} promociones vigentes` : ''})` : ''}${catNames.length > 0 ? ` dentro de ${catNames.join(', ')}` : ''}, con ubicación exacta por punto de referencia y atención directa.`,
    keywords: [
      displayLabel.toLowerCase(),
      `${displayLabel.toLowerCase()} venezuela`,
      `${displayLabel.toLowerCase()} caracas`,
      ...catNames.map((c) => c.toLowerCase()),
      'esmasbarato',
    ],
    isoRegion: 'VE',
    placename: 'Venezuela',
    latitude: 10.4806,
    longitude: -66.9036,
    ogImage: DEFAULT_OG_IMAGE,
    ogType: 'website',
    jsonLdGraph: [
      buildOrganizationSchema(),
      {
        '@type': 'CollectionPage',
        '@id': `${canonicalUrl}#collection`,
        name: `Comercios con #${displayLabel} en Venezuela`,
        description: `Listado indexado de negocios y ofertas con la especialidad ${displayLabel} en esmasbarato.com.`,
        url: canonicalUrl,
        ...(sampleBusinesses.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: businessesCount,
                itemListElement: sampleBusinesses.slice(0, 12).map((b, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: b.name,
                  url: `${CANONICAL_ROOT_DOMAIN}/comercio/${b.slug}`,
                })),
              },
            }
          : {}),
      },
      buildBreadcrumbsSchema([
        { name: 'esmasbarato.com', url: `${CANONICAL_ROOT_DOMAIN}/` },
        { name: 'Explorar Venezuela', url: `${CANONICAL_ROOT_DOMAIN}/explorar` },
        { name: `#${displayLabel}`, url: canonicalUrl },
      ]),
    ],
  };
}

export function buildBusinessIndexNowUrls(business: Pick<Business, 'slug' | 'category' | 'tags'> & { zoneSlug?: string }): string[] {
  const urls = new Set<string>([
    `${CANONICAL_ROOT_DOMAIN}/`,
    `${CANONICAL_ROOT_DOMAIN}/explorar`,
    `${CANONICAL_ROOT_DOMAIN}/comercio/${encodeURIComponent(business.slug)}`,
    `${CANONICAL_ROOT_DOMAIN}/categoria/${encodeURIComponent(business.category)}`,
  ]);
  if (business.zoneSlug) {
    urls.add(`${CANONICAL_ROOT_DOMAIN}/zona/${encodeURIComponent(business.zoneSlug)}`);
  }
  for (const rawTag of business.tags ?? []) {
    const tagSlug = slugifySeoTag(rawTag);
    if (tagSlug) {
      urls.add(`${CANONICAL_ROOT_DOMAIN}/tag/${encodeURIComponent(tagSlug)}`);
    }
  }
  return Array.from(urls);
}

/**
 * Envía en segundo plano (no bloqueante) las URLs nuevas/actualizadas al endpoint Edge /api/indexnow.
 */
export async function triggerIndexNowPing(urls: string[]): Promise<boolean> {
  if (typeof fetch === 'undefined' || urls.length === 0) return false;
  if (typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test') return false;
  try {
    const uniqueUrls = Array.from(new Set(urls.filter((u) => u.startsWith('https://esmasbarato.com'))));
    if (uniqueUrls.length === 0) return false;
    const res = await fetch('/api/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: uniqueUrls.slice(0, 100) }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Kit Oficial de Ficha Nacional Única en Google Business Profile ("esmasbarato.com")
 * configurada como Negocio de Área de Servicio (SAB) para toda Venezuela.
 */
export interface NationalGbpKit {
  businessName: string;
  storeCode: string;
  businessMode: 'SERVICE_AREA_BUSINESS';
  serviceArea: string;
  primaryCategory: string;
  additionalCategories: string[];
  shortDescription750: string;
  websiteWithUtm: string;
  appointmentOrPublishUrlWithUtm: string;
  phoneE164: string;
  supportEmail: string;
  openingHoursGbp: string;
  attributes: string[];
  servicesCatalog: string[];
}

export function buildNationalGbpKit(): NationalGbpKit {
  const description =
    'esmasbarato.com es el directorio comercial hiperlocal y buscador de ofertas verificadas en toda Venezuela (incluyendo enCaracas, enCatia, La Guaira, Miranda, Zulia, Carabobo, Lara, Aragua y los 24 estados). Conectamos a compradores con tiendas físicas, talleres mecánicos, barberías, repuestos, técnicos, farmacias y emprendedores cercanos ubicados por estado, zona, sector, cuadra y punto de referencia. Filtra locales abiertos hoy, promociones 2x1, descuentos flash, delivery, Cashea y Pago Móvil con chat directo sin intermediarios.';

  return {
    businessName: 'esmasbarato.com',
    storeCode: 'ESMASBARATO-VE-NACIONAL',
    businessMode: 'SERVICE_AREA_BUSINESS',
    serviceArea: 'Venezuela (24 entidades federales: Caracas, La Guaira, Miranda, Zulia, Carabobo, Lara, Aragua y todo el país)',
    primaryCategory: 'Servicio de directorio de empresas',
    additionalCategories: [
      'Servicio de comercio electrónico',
      'Agencia de publicidad',
      'Servicio de marketing por Internet',
    ],
    shortDescription750: description.slice(0, 748),
    websiteWithUtm:
      'https://esmasbarato.com/?utm_source=google&utm_medium=gbp&utm_campaign=ficha_nacional_ve',
    appointmentOrPublishUrlWithUtm:
      'https://esmasbarato.com/publicar?utm_source=google&utm_medium=gbp&utm_campaign=registro_comercios_ve',
    phoneE164: `+${ENCATIA_SALES_WHATSAPP.replace(/\D/g, '')}`,
    supportEmail: 'ventas@esmasbarato.com',
    openingHoursGbp: 'Lunes a Domingo: 00:00–24:00 (Plataforma online 24h · Soporte Lun-Sáb 08:00–18:00)',
    attributes: [
      'Servicios online disponibles',
      'Citas / Registro online',
      'Atención en español (Venezuela)',
      'Pagos móviles NFC / Pago Móvil / Transferencia',
    ],
    servicesCatalog: [
      'Directorio de comercios verificados por estado, zona, sector y punto de referencia',
      'Publicación de ofertas calientes y cupones de descuento hoy',
      'Vitrina digital con catálogo de productos, horarios y enlace directo a WhatsApp',
      'Reclamo y verificación oficial de fichas comerciales en Venezuela',
    ],
  };
}

/**
 * Genera CSV compatible con la plantilla oficial de Importación Masiva de Google Business Profile
 * (incluyendo la ficha nacional de esmasbarato.com + comercios verificados seleccionados).
 */
export function buildGoogleBusinessBulkCsv(
  businesses: Business[],
  zones: ZoneConfig[],
  includeNationalHub = true,
): string {
  const headers = [
    'Store code',
    'Business name',
    'Address line 1',
    'Address line 2',
    'Locality',
    'Administrative area',
    'Country / Region',
    'Postal code',
    'Latitude',
    'Longitude',
    'Primary phone',
    'Website',
    'Primary category',
    'Description',
    'Monday hours',
    'Tuesday hours',
    'Wednesday hours',
    'Thursday hours',
    'Friday hours',
    'Saturday hours',
    'Sunday hours',
  ];

  const esc = (v: string | number | undefined | null) => {
    const str = String(v ?? '').replace(/\r?\n/g, ' ').trim();
    if (str.includes(',') || str.includes('"')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows: string[][] = [headers];

  if (includeNationalHub) {
    const kit = buildNationalGbpKit();
    rows.push([
      kit.storeCode,
      kit.businessName,
      'Área de servicio: Venezuela',
      '',
      'Caracas',
      'Distrito Capital',
      'VE',
      '1010',
      '10.4806',
      '-66.9036',
      kit.phoneE164,
      kit.websiteWithUtm,
      kit.primaryCategory,
      kit.shortDescription750,
      '00:00-24:00',
      '00:00-24:00',
      '00:00-24:00',
      '00:00-24:00',
      '00:00-24:00',
      '00:00-24:00',
      '00:00-24:00',
    ]);
  }

  const zoneMap = new Map(zones.map((z) => [z.id, z]));
  const gbpCategoryMap: Record<BusinessCategory, string> = {
    talleres: 'Taller de automóviles',
    'barberias-estetica': 'Barbería',
    comida: 'Restaurante',
    'tecnicos-reparacion': 'Servicio de reparación de teléfonos móviles',
    repuestos: 'Tienda de repuestos para automóviles',
    'hogar-servicios': 'Contratista general',
    'salud-farmacia': 'Farmacia',
    'comercio-general': 'Tienda general',
  };

  const fmtDay = (b: Business, day: DayKey) =>
    b.schedule[day]?.closed ? 'Closed' : `${b.schedule[day].open}-${b.schedule[day].close}`;

  for (const b of businesses) {
    const z = zoneMap.get(b.zone_id ?? 'zone-catia') ?? zones[0];
    const sectorName = getSectorLabel(b.sector, b.custom_sector);
    const cleanLandmark = stripSystemGeoCodes(b.landmark_reference) || sectorName;
    const webUrl = `${CANONICAL_ROOT_DOMAIN}/comercio/${b.slug}?utm_source=google&utm_medium=gbp&utm_campaign=${b.slug}`;
    rows.push([
      `EMB-${b.slug.slice(0, 28).toUpperCase()}`,
      b.name,
      `${sectorName}, ${cleanLandmark}`,
      z?.short_name ?? 'Catia',
      z?.city ?? 'Caracas',
      z?.state ?? 'Distrito Capital',
      'VE',
      '1030',
      String(b.latitude ?? z?.center_lat ?? 10.515),
      String(b.longitude ?? z?.center_lng ?? -66.942),
      `+${b.whatsapp_phone.replace(/\D/g, '')}`,
      webUrl,
      gbpCategoryMap[b.category] ?? 'Tienda',
      `${b.tagline}. ${b.description}`.slice(0, 748),
      fmtDay(b, 'mon'),
      fmtDay(b, 'tue'),
      fmtDay(b, 'wed'),
      fmtDay(b, 'thu'),
      fmtDay(b, 'fri'),
      fmtDay(b, 'sat'),
      fmtDay(b, 'sun'),
    ]);
  }

  return rows.map((r) => r.map(esc).join(',')).join('\n') + '\n';
}

export function buildSocialShareKit(params: {
  url: string;
  title: string;
  summary: string;
  campaign?: string;
}) {
  const sep = params.url.includes('?') ? '&' : '?';
  const utmBase = `utm_campaign=${encodeURIComponent(params.campaign ?? 'difusion_organica')}`;
  const waUrl = `${params.url}${sep}utm_source=whatsapp&utm_medium=social&${utmBase}`;
  const igUrl = `${params.url}${sep}utm_source=instagram&utm_medium=bio_story&${utmBase}`;
  const ttUrl = `${params.url}${sep}utm_source=tiktok&utm_medium=bio&${utmBase}`;
  const fbUrl = `${params.url}${sep}utm_source=facebook&utm_medium=social&${utmBase}`;
  const xUrl = `${params.url}${sep}utm_source=x&utm_medium=social&${utmBase}`;

  const shareText = `${params.title} — ${params.summary}`;
  return {
    whatsappShareHref: `https://wa.me/?text=${encodeURIComponent(`${shareText}\n👉 ${waUrl}`)}`,
    telegramShareHref: `https://t.me/share/url?url=${encodeURIComponent(waUrl)}&text=${encodeURIComponent(shareText)}`,
    facebookShareHref: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(fbUrl)}`,
    xShareHref: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(xUrl)}`,
    instagramBioLink: igUrl,
    tiktokBioLink: ttUrl,
    whatsappDirectLink: waUrl,
  };
}
