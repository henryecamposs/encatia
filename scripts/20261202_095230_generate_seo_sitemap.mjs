// Fecha y hora: 2026-12-03 10:04:30-04:00 (America/Caracas)
// Generador de public/sitemap-base.xml con las 24 entidades, zonas, sectores, referencias, categorías y tags sugeridos.
// Nota: /sitemap.xml y /sitemap-live.xml se sirven dinámicamente desde Cloudflare Edge (functions/).

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const LIB_PATH = path.join(ROOT, 'src/data/venezuela-geo-library/venezuela-library.json');
const OUT_SITEMAP = path.join(ROOT, 'public/sitemap-base.xml');
const LEGACY_STATIC_SITEMAP = path.join(ROOT, 'public/sitemap.xml');

const ROOT_URL = 'https://esmasbarato.com';
const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Caracas',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date());

const OFFICIAL_CATEGORIES = [
  'talleres',
  'barberias-estetica',
  'comida',
  'tecnicos-reparacion',
  'repuestos',
  'hogar-servicios',
  'salud-farmacia',
  'comercio-general',
];

const SUGGESTED_TAG_SLUGS = [
  '24-horas',
  'atencion-inmediata',
  'precios-al-mayor',
  'repuestos-originales',
  'servicio-a-domicilio',
  'garantia-escrita',
  'escaneo-computarizado',
  'recien-horneado',
  'corte-clasico-degradado',
  'reparacion-express',
];

function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

if (fs.existsSync(LEGACY_STATIC_SITEMAP)) {
  fs.unlinkSync(LEGACY_STATIC_SITEMAP);
}

const lib = JSON.parse(fs.readFileSync(LIB_PATH, 'utf8'));
const entries = [];
const seen = new Set();

function pushUrl(loc, priority = '0.7', changefreq = 'daily') {
  if (seen.has(loc)) return;
  seen.add(loc);
  entries.push({ loc, lastmod: today, priority, changefreq });
}

// 1. Rutas principales y recursos legibles por IA
pushUrl(`${ROOT_URL}/`, '1.0', 'hourly');
pushUrl(`${ROOT_URL}/explorar`, '0.95', 'daily');
pushUrl(`${ROOT_URL}/publicar`, '0.85', 'weekly');
pushUrl(`${ROOT_URL}/terminos`, '0.40', 'monthly');
pushUrl(`${ROOT_URL}/pricing.md`, '0.60', 'monthly');
pushUrl(`${ROOT_URL}/llms.txt`, '0.70', 'daily');
pushUrl(`${ROOT_URL}/llms-full.txt`, '0.70', 'daily');

// 2. Categorías Comerciales Oficiales
for (const cat of OFFICIAL_CATEGORIES) {
  pushUrl(`${ROOT_URL}/categoria/${encodeURIComponent(cat)}`, '0.88', 'daily');
}

// 3. Tags Comerciales Base
for (const tagSlug of SUGGESTED_TAG_SLUGS) {
  pushUrl(`${ROOT_URL}/tag/${encodeURIComponent(tagSlug)}`, '0.78', 'daily');
}

// 4. Los 24 Estados
for (const st of lib.states) {
  pushUrl(
    `${ROOT_URL}/estado/${encodeURIComponent(st.slug)}`,
    st.status === 'active' ? '0.90' : '0.75',
    'daily',
  );
}

// 5. Zonas Populares
for (const z of lib.zones) {
  pushUrl(
    `${ROOT_URL}/zona/${encodeURIComponent(z.slug)}`,
    z.status === 'active' ? '0.90' : '0.80',
    'daily',
  );
}

// 6. Sectores Populares
const zoneMap = new Map(lib.zones.map((z) => [z.id, z]));
for (const sec of lib.sectors) {
  const z = zoneMap.get(sec.zone_id);
  if (!z) continue;
  pushUrl(
    `${ROOT_URL}/zona/${encodeURIComponent(z.slug)}/sector/${encodeURIComponent(sec.slug)}`,
    '0.75',
    'daily',
  );
}

// 7. Puntos de Referencia Multinivel
for (const anc of lib.anchors) {
  if (!anc.slug) continue;
  pushUrl(`${ROOT_URL}/referencia/${encodeURIComponent(anc.slug)}`, '0.72', 'weekly');
}

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries.map(
    (u) =>
      `  <url>\n    <loc>${escXml(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
  ),
  '</urlset>',
  '',
].join('\n');

fs.writeFileSync(OUT_SITEMAP, xml, 'utf8');
console.log(`Sitemap Base XML generado: ${entries.length} URLs indexables -> public/sitemap-base.xml`);
