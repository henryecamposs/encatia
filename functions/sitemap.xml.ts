// Fecha y hora: 2026-12-03 10:05:30-04:00 (America/Caracas)
// Sitemap Index dinámico en Cloudflare Edge: conecta /sitemap-base.xml y /sitemap-live.xml en Google Search Console

const ROOT_URL = 'https://esmasbarato.com';

function caracasDateIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export const onRequestGet = async (): Promise<Response> => {
  const today = caracasDateIso();
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `  <sitemap><loc>${ROOT_URL}/sitemap-live.xml</loc><lastmod>${today}</lastmod></sitemap>`,
    `  <sitemap><loc>${ROOT_URL}/sitemap-base.xml</loc><lastmod>${today}</lastmod></sitemap>`,
    '</sitemapindex>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800, s-maxage=3600',
    },
  });
};
