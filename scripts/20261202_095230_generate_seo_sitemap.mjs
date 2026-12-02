// Fecha y hora: 2026-12-02 09:52:30-04:00 (America/Caracas)
// Generador de public/sitemap.xml con las 24 entidades, 48 zonas, 127 sectores y 399 puntos de referencia

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const LIB_PATH = path.join(ROOT, 'src/data/venezuela-geo-library/venezuela-library.json');
const SEED_CATIA_PATH = path.join(ROOT, 'src/data/seed-catia.ts');
const OUT_SITEMAP = path.join(ROOT, 'public/sitemap.xml');

const ROOT_URL = 'https://esmasbarato.com';
const today = new Date().toISOString().slice(0, 10);

function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const lib = JSON.parse(fs.readFileSync(LIB_PATH, 'utf8'));
const entries = [];
const seen = new Set();

function pushUrl(loc, priority = '0.7', changefreq = 'daily') {
  if (seen.has(loc)) return;
  seen.add(loc);
  entries.push({ loc, lastmod: today, priority, changefreq });
}

// 1. Rutas principales
pushUrl(`${ROOT_URL}/`, '1.0', 'hourly');
pushUrl(`${ROOT_URL}/explorar`, '0.95', 'daily');
pushUrl(`${ROOT_URL}/publicar`, '0.85', 'weekly');
pushUrl(`${ROOT_URL}/terminos`, '0.40', 'monthly');
pushUrl(`${ROOT_URL}/pricing.md`, '0.60', 'monthly');
pushUrl(`${ROOT_URL}/llms.txt`, '0.60', 'weekly');

// 2. Los 24 Estados
for (const st of lib.states) {
  pushUrl(
    `${ROOT_URL}/estado/${encodeURIComponent(st.slug)}`,
    st.status === 'active' ? '0.90' : '0.75',
    'daily',
  );
}

// 3. Zonas Populares
for (const z of lib.zones) {
  pushUrl(
    `${ROOT_URL}/zona/${encodeURIComponent(z.slug)}`,
    z.status === 'active' ? '0.90' : '0.80',
    'daily',
  );
}

// 4. Sectores Populares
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

// 5. Puntos de Referencia Multinivel
for (const anc of lib.anchors) {
  if (!anc.slug) continue;
  pushUrl(`${ROOT_URL}/referencia/${encodeURIComponent(anc.slug)}`, '0.70', 'weekly');
}

// 6. Comercios semilla iniciales en seed-catia.ts
if (fs.existsSync(SEED_CATIA_PATH)) {
  const seedRaw = fs.readFileSync(SEED_CATIA_PATH, 'utf8');
  for (const m of seedRaw.matchAll(/slug:\s*'([a-z0-9-]+)'/g)) {
    pushUrl(`${ROOT_URL}/comercio/${m[1]}`, '0.80', 'daily');
  }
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
console.log(`Sitemap XML generado: ${entries.length} URLs indexables -> public/sitemap.xml`);
