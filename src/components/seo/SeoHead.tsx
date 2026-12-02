// Fecha y hora: 2026-12-02 09:43:00-04:00 (America/Caracas)
import { useEffect } from 'react';
import type { GeoSeoMetadata } from '@/domain/types';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, extraAttrs?: Record<string, string>): void {
  if (typeof document === 'undefined') return;
  const selector = extraAttrs?.hreflang
    ? `link[rel="${rel}"][hreflang="${extraAttrs.hreflang}"]`
    : `link[rel="${rel}"]`;
  let el = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (extraAttrs) {
      for (const [k, v] of Object.entries(extraAttrs)) {
        el.setAttribute(k, v);
      }
    }
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Sincroniza en tiempo real <title>, <meta name="description">, Open Graph (WhatsApp/FB/IG),
 * Twitter/X Cards, Geo-tags regionales VE, <link rel="canonical"> y Schema.org JSON-LD (@graph).
 */
export function SeoHead({ seo }: { seo: GeoSeoMetadata }) {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    document.documentElement.lang = 'es-VE';
    document.title = seo.title;

    upsertMeta('name', 'description', seo.description);
    upsertMeta(
      'name',
      'robots',
      seo.noindex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    );

    if (seo.keywords.length > 0) {
      upsertMeta('name', 'keywords', seo.keywords.join(', '));
    }

    // Etiquetas Geográficas Hiperlocales (ISO 3166-2:VE + coordenadas)
    upsertMeta('name', 'geo.region', seo.isoRegion || 'VE');
    upsertMeta('name', 'geo.placename', seo.placename);
    upsertMeta('name', 'geo.position', `${seo.latitude};${seo.longitude}`);
    upsertMeta('name', 'ICBM', `${seo.latitude}, ${seo.longitude}`);

    // Canonical + Hreflang es-VE
    upsertLink('canonical', seo.canonicalUrl);
    upsertLink('alternate', seo.canonicalUrl, { hreflang: 'es-VE' });
    upsertLink('alternate', seo.canonicalUrl, { hreflang: 'es' });
    upsertLink('alternate', seo.canonicalUrl, { hreflang: 'x-default' });

    // Open Graph (WhatsApp, Instagram, Facebook, Telegram, LinkedIn)
    upsertMeta('property', 'og:locale', 'es_VE');
    upsertMeta('property', 'og:site_name', 'esmasbarato.com');
    upsertMeta('property', 'og:type', seo.ogType ?? 'website');
    upsertMeta('property', 'og:title', seo.title);
    upsertMeta('property', 'og:description', seo.description);
    upsertMeta('property', 'og:url', seo.canonicalUrl);
    upsertMeta('property', 'og:image', seo.ogImage);
    upsertMeta('property', 'og:image:alt', seo.h1);

    // Twitter / X Card
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', seo.title);
    upsertMeta('name', 'twitter:description', seo.description);
    upsertMeta('name', 'twitter:image', seo.ogImage);

    // Verificaciones opcionales de motores de búsqueda desde variables de entorno
    const gsc = import.meta.env.VITE_GOOGLE_SITE_VERIFICATION as string | undefined;
    if (gsc?.trim()) upsertMeta('name', 'google-site-verification', gsc.trim());
    const bing = import.meta.env.VITE_BING_SITE_VERIFICATION as string | undefined;
    if (bing?.trim()) upsertMeta('name', 'msvalidate.01', bing.trim());
    const metaDomain = import.meta.env.VITE_META_DOMAIN_VERIFICATION as string | undefined;
    if (metaDomain?.trim()) upsertMeta('name', 'facebook-domain-verification', metaDomain.trim());

    // Datos estructurados Schema.org JSON-LD (@graph)
    const scriptId = 'esmasbarato-jsonld-graph';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (seo.jsonLdGraph && seo.jsonLdGraph.length > 0 && !seo.noindex) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = scriptId;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': seo.jsonLdGraph,
      });
    } else if (scriptEl) {
      scriptEl.remove();
    }
  }, [seo]);

  return null;
}
