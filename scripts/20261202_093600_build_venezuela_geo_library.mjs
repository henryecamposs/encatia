// Fecha y hora: 2026-12-02 09:36:00-04:00 (America/Caracas)
// Construye la Biblioteca Geográfica Precargable Nacional de Venezuela (24 Entidades)
// a partir de supabase/seeds/20261201234100_venezuela_geo_tree_seed.sql + Hitos SEO profundos.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SEED_SQL_PATH = path.join(ROOT, 'supabase/seeds/20261201234100_venezuela_geo_tree_seed.sql');
const OUT_DIR = path.join(ROOT, 'src/data/venezuela-geo-library');
const OUT_JSON = path.join(OUT_DIR, 'venezuela-library.json');
const OUT_SQL_EXTRA = path.join(
  ROOT,
  'supabase/seeds/20261202093600_venezuela_flagship_landmarks_seo_seed.sql',
);

const ISO_BY_STATE_ID = {
  'state-distrito-capital': 'VE-A',
  'state-la-guaira': 'VE-X',
  'state-miranda': 'VE-M',
  'state-zulia': 'VE-V',
  'state-carabobo': 'VE-G',
  'state-lara': 'VE-K',
  'state-aragua': 'VE-D',
  'state-anzoategui': 'VE-B',
  'state-bolivar': 'VE-F',
  'state-tachira': 'VE-S',
  'state-merida': 'VE-L',
  'state-nueva-esparta': 'VE-O',
  'state-falcon': 'VE-I',
  'state-monagas': 'VE-N',
  'state-sucre': 'VE-R',
  'state-portuguesa': 'VE-P',
  'state-barinas': 'VE-E',
  'state-guarico': 'VE-J',
  'state-trujillo': 'VE-T',
  'state-yaracuy': 'VE-U',
  'state-apure': 'VE-C',
  'state-cojedes': 'VE-H',
  'state-delta-amacuro': 'VE-Y',
  'state-amazonas': 'VE-Z',
};

function slugify(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function deterministicUuid(seed) {
  const hash = crypto.createHash('sha1').update(seed).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

function unescapeSql(str) {
  return str.replace(/''/g, "'");
}

function parseTextArray(raw) {
  const clean = raw.trim();
  if (clean.startsWith("'{}'")) return [];
  const matches = [...clean.matchAll(/'((?:''|[^'])*)'/g)];
  return matches.map((m) => unescapeSql(m[1]));
}

const sql = fs.readFileSync(SEED_SQL_PATH, 'utf8');

const states = [];
const zones = [];
const sectors = [];
const blocks = [];
const anchors = [];

// 1. Parse geo_states
const stateRegex =
  /INSERT INTO public\.geo_states\s*\([^)]+\)\s*VALUES\s*\(\s*'([^']+)',\s*'([^']+)',\s*'((?:''|[^'])*)',\s*'((?:''|[^'])*)',\s*'([^']+)',\s*(ARRAY\[[^\]]*\]::text\[\]|'\{\}'::text\[\]),\s*'([^']+)',\s*([-\d.]+),\s*([-\d.]+),\s*(\d+)\s*\)/g;

for (const m of sql.matchAll(stateRegex)) {
  const id = m[1];
  const slug = m[2];
  const name = unescapeSql(m[3]);
  const display_city = unescapeSql(m[4]);
  const subdomain = m[5];
  const alt_domains = parseTextArray(m[6]);
  const status = m[7];
  const center_lat = Number(m[8]);
  const center_lng = Number(m[9]);
  const sort_order = Number(m[10]);
  const iso_region = ISO_BY_STATE_ID[id] || 'VE';
  const enKey = subdomain.split('.')[0];
  states.push({
    id,
    slug,
    name,
    display_city,
    iso_region,
    subdomain,
    alt_domains,
    seo_keywords: [
      enKey,
      `comercios en ${display_city.toLowerCase()}`,
      `ofertas en ${name.toLowerCase()}`,
      `tiendas con cashea en ${display_city.toLowerCase()}`,
      `directorios comerciales ${name.toLowerCase()}`,
    ],
    seo_description: `Directorio hiperlocal de comercios, talleres, ofertas hoy, Cashea y Pago Móvil en ${display_city} (${name}) — ${enKey}.`,
    status,
    center_lat,
    center_lng,
    sort_order,
  });
}

// 2. Parse zones
const zoneRegex =
  /INSERT INTO public\.zones\s*\([^)]+\)\s*VALUES\s*\(\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*(ARRAY\[[^\]]*\]::text\[\]|'\{\}'::text\[\]),\s*'((?:''|[^'])*)',\s*'((?:''|[^'])*)',\s*'((?:''|[^'])*)',\s*'((?:''|[^'])*)',\s*(NULL|'[^']*'),\s*'([^']+)',\s*'([^']+)',\s*(TRUE|FALSE),\s*'((?:''|[^'])*)'::jsonb,\s*([-\d.]+),\s*([-\d.]+),\s*'([^']+)'::jsonb,\s*'((?:''|[^'])*)'::jsonb\s*\)/g;

for (const m of sql.matchAll(zoneRegex)) {
  const id = m[1];
  const state_id = m[2];
  const slug = m[3];
  const domain = m[4];
  const alt_domains = parseTextArray(m[5]);
  const name = unescapeSql(m[6]);
  const short_name = unescapeSql(m[7]);
  const city = unescapeSql(m[8]);
  const state = unescapeSql(m[9]);
  const logo_url = m[10] === 'NULL' ? undefined : m[10].slice(1, -1);
  const badge_count_label = m[11];
  const status = m[12];
  const is_state_active = m[13] === 'TRUE';
  const rawSectors = JSON.parse(unescapeSql(m[14]));
  const zoneSectors = rawSectors.map((s) => ({
    value: s.value || s.id,
    label: s.label,
    shortLabel: s.shortLabel || s.label,
  }));
  const center_lat = Number(m[15]);
  const center_lng = Number(m[16]);
  const bounds = JSON.parse(m[17]);
  const payment_info = JSON.parse(unescapeSql(m[18]));
  const iso_region = ISO_BY_STATE_ID[state_id] || 'VE';

  zones.push({
    id,
    state_id,
    slug,
    domain,
    alt_domains,
    name,
    short_name,
    city,
    state,
    iso_region,
    seo_keywords: [
      name.toLowerCase(),
      `comercios en ${short_name.toLowerCase()}`,
      `ofertas en ${short_name.toLowerCase()} ${city.toLowerCase()}`,
      `talleres en ${short_name.toLowerCase()}`,
      `cashea ${short_name.toLowerCase()}`,
    ],
    seo_description: `Explora comercios verificados, ofertas calientes, repuestos, talleres y delivery en ${short_name}, ${city} (${state}) a través de ${name}.`,
    ...(logo_url ? { logo_url } : {}),
    badge_count_label,
    status,
    is_state_active,
    sectors: zoneSectors,
    center_lat,
    center_lng,
    bounds,
    payment_info,
  });
}

// 3. Parse geo_sectors
const sectorRegex =
  /INSERT INTO public\.geo_sectors\s*\([^)]+\)\s*VALUES\s*\(\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'((?:''|[^'])*)',\s*'((?:''|[^'])*)',\s*([-\d.]+),\s*([-\d.]+),\s*'([^']+)'::jsonb,\s*ST_MakeEnvelope\([^)]+\),\s*(TRUE|FALSE)\s*\)/g;

const sectorByZoneSlug = new Map();
const zoneById = new Map(zones.map((z) => [z.id, z]));

for (const m of sql.matchAll(sectorRegex)) {
  const id = m[1];
  const zone_id = m[2];
  const slug = m[3];
  const name = unescapeSql(m[4]);
  const short_label = unescapeSql(m[5]);
  const center_lat = Number(m[6]);
  const center_lng = Number(m[7]);
  const bounds = JSON.parse(m[8]);
  const is_active = m[9] === 'TRUE';
  const parentZone = zoneById.get(zone_id);

  const secObj = {
    id,
    zone_id,
    slug,
    name,
    short_label,
    seo_keywords: [
      `${name.toLowerCase()} ${parentZone ? parentZone.short_name.toLowerCase() : ''}`.trim(),
      `tiendas en ${name.toLowerCase()}`,
      `ofertas en ${name.toLowerCase()}`,
    ],
    seo_description: `Comercios, servicios, puntos de referencia y cuadras comerciales en el sector ${name}${parentZone ? `, ${parentZone.short_name} (${parentZone.city})` : ''}.`,
    center_lat,
    center_lng,
    bounds,
    is_active,
  };
  sectors.push(secObj);
  sectorByZoneSlug.set(`${zone_id}::${slug}`, secObj);
}

// 4. Parse geo_blocks
const blockRegex =
  /INSERT INTO public\.geo_blocks\s*\([^)]+\)\s*VALUES\s*\(\s*'([^']+)',\s*\(SELECT id FROM public\.geo_sectors WHERE zone_id = '([^']+)' AND slug = '([^']+)' LIMIT 1\),\s*'([^']+)',\s*'([^']+)',\s*'((?:''|[^'])*)',\s*([-\d.]+),\s*([-\d.]+),\s*(\d+),\s*'([^']+)'::jsonb,\s*ST_SetSRID\(ST_MakePoint\([^)]+\),\s*4326\),\s*(TRUE|FALSE)\s*\)/g;

const blockByZoneSectorCode = new Map();

for (const m of sql.matchAll(blockRegex)) {
  const id = m[1];
  const secZoneId = m[2];
  const secSlug = m[3];
  const zone_id = m[4];
  const code = m[5];
  const label = unescapeSql(m[6]);
  const center_lat = Number(m[7]);
  const center_lng = Number(m[8]);
  const radius_m = Number(m[9]);
  const bounds = JSON.parse(m[10]);
  const is_manual = m[11] === 'TRUE';

  const sec = sectorByZoneSlug.get(`${secZoneId}::${secSlug}`);
  if (!sec) continue;
  const blk = {
    id,
    sector_id: sec.id,
    zone_id,
    code,
    label,
    center_lat,
    center_lng,
    radius_m,
    bounds,
    is_manual,
    raw_count: 0,
  };
  blocks.push(blk);
  blockByZoneSectorCode.set(`${zone_id}::${secSlug}::${code}`, blk);
}

// 5. Parse geo_anchors (both NULL block_id and subquery block_id)
const anchorRegex =
  /INSERT INTO public\.geo_anchors\s*\([^)]+\)\s*VALUES\s*\(\s*'([^']+)',\s*'([^']+)',\s*\(SELECT id FROM public\.geo_sectors WHERE zone_id = '([^']+)' AND slug = '([^']+)' LIMIT 1\),\s*(NULL|\(SELECT b\.id FROM public\.geo_blocks[\s\S]*?AND b\.code = '([^']+)' LIMIT 1\)),\s*'([^']+)',\s*'((?:''|[^'])*)',\s*'([^']+)',\s*'((?:''|[^'])*)',\s*([-\d.]+),\s*([-\d.]+),\s*ST_SetSRID\(ST_MakePoint\([^)]+\),\s*4326\),\s*(TRUE|FALSE)\s*\)/g;

const usedSlugs = new Set();
const createdAt = '2026-12-02T09:36:00-04:00';

function makeUniqueAnchorSlug(name, zoneSlug, idFallback) {
  let base = slugify(`${name}-${zoneSlug}`);
  if (!base) base = `referencia-${idFallback.slice(0, 6)}`;
  let candidate = base;
  if (usedSlugs.has(candidate)) {
    candidate = `${base}-${idFallback.slice(0, 6)}`;
  }
  usedSlugs.add(candidate);
  return candidate;
}

for (const m of sql.matchAll(anchorRegex)) {
  const id = m[1];
  const zone_id = m[2];
  const secZoneId = m[3];
  const secSlug = m[4];
  const blockCode = m[6] || null;
  const sector_slug = m[7];
  const name = unescapeSql(m[8]);
  const anchor_type = m[9];
  const address_short = unescapeSql(m[10]);
  const latitude = Number(m[11]);
  const longitude = Number(m[12]);
  const is_active = m[13] === 'TRUE';

  const zone = zoneById.get(zone_id);
  const sec = sectorByZoneSlug.get(`${secZoneId}::${secSlug}`);
  const blk = blockCode ? blockByZoneSectorCode.get(`${zone_id}::${secSlug}::${blockCode}`) : null;

  const slug = makeUniqueAnchorSlug(name, zone ? zone.slug : zone_id.replace(/^zone-/, ''), id);
  anchors.push({
    id,
    slug,
    state_id: zone?.state_id || 'state-distrito-capital',
    zone_id,
    ...(sec ? { sector_id: sec.id } : {}),
    ...(blk ? { block_id: blk.id } : {}),
    sector_slug,
    name,
    anchor_type,
    address_short,
    latitude,
    longitude,
    is_popular: true,
    seo_aliases: [
      `cerca de ${name.toLowerCase()}`,
      `${name.toLowerCase()} ${zone ? zone.short_name.toLowerCase() : ''}`.trim(),
    ],
    is_active,
    created_at: createdAt,
  });
}

// 6. Hitos Flagship adicionales (Hospitales, Universidades, Terminales, Mercados, Centros Comerciales)
// para enriquecer Gran Caracas, La Guaira y principales ciudades del país
const extraFlagshipLandmarks = [
  {
    zone_id: 'zone-catia',
    sector_slug: 'los-magallanes',
    name: 'Hospital General del Oeste Dr. José Gregorio Hernández',
    anchor_type: 'HOSPITAL',
    address_short: 'Av. Principal de Los Magallanes de Catia',
    latitude: 10.5152,
    longitude: -66.9541,
  },
  {
    zone_id: 'zone-catia',
    sector_slug: 'gato-negro',
    name: 'Parque del Oeste Alí Primera / Salida Metro Gato Negro',
    anchor_type: 'METRO',
    address_short: 'Av. Sucre, frente a Estación Gato Negro',
    latitude: 10.5128,
    longitude: -66.9351,
  },
  {
    zone_id: 'zone-el-silencio',
    sector_slug: 'capitolio',
    name: 'Plaza Bolívar de Caracas / Capitolio',
    anchor_type: 'PUBLIC_OFFICE',
    address_short: 'Esquina de Las Monjas a Principal, Centro de Caracas',
    latitude: 10.5061,
    longitude: -66.9146,
  },
  {
    zone_id: 'zone-el-silencio',
    sector_slug: 'hoyada',
    name: 'Terminal Nuevo Circo / Estación La Hoyada',
    anchor_type: 'TERMINAL',
    address_short: 'Av. Bolívar con Av. Lecuna, Caracas',
    latitude: 10.5026,
    longitude: -66.9098,
  },
  {
    zone_id: 'zone-sabana-grande',
    sector_slug: 'bulevar-sabana-grande',
    name: 'Centro Comercial El Recreo',
    anchor_type: 'MALL',
    address_short: 'Av. Casanova con Bulevar de Sabana Grande',
    latitude: 10.4941,
    longitude: -66.8768,
  },
  {
    zone_id: 'zone-sabana-grande',
    sector_slug: 'plaza-venezuela',
    name: 'Ciudad Universitaria UCV / Hospital Clínico Universitario',
    anchor_type: 'UNIVERSITY',
    address_short: 'Plaza Venezuela, Parroquia El Recreo',
    latitude: 10.4905,
    longitude: -66.8895,
  },
  {
    zone_id: 'zone-el-valle',
    sector_slug: 'coche',
    name: 'Mercado Mayorista de Coche',
    anchor_type: 'MARKET',
    address_short: 'Av. Intercomunal de El Valle - Coche',
    latitude: 10.4498,
    longitude: -66.9162,
  },
  {
    zone_id: 'zone-chacao',
    sector_slug: 'casco-chacao',
    name: 'Centro Sambil Caracas (Chacao)',
    anchor_type: 'MALL',
    address_short: 'Av. Libertador con Av. Francisco de Miranda, Chacao',
    latitude: 10.4896,
    longitude: -66.8548,
  },
  {
    zone_id: 'zone-petare',
    sector_slug: 'la-urbina',
    name: 'Terminal de Oriente Antonio José de Sucre',
    anchor_type: 'TERMINAL',
    address_short: 'Autopista Gran Mariscal de Ayacucho, Miranda',
    latitude: 10.4765,
    longitude: -66.7745,
  },
  {
    zone_id: 'zone-maiquetia',
    sector_slug: 'maiquetia-centro',
    name: 'Aeropuerto Internacional Simón Bolívar de Maiquetía',
    anchor_type: 'TERMINAL',
    address_short: 'Av. Intercomunal del Aeropuerto, Maiquetía, La Guaira',
    latitude: 10.6031,
    longitude: -66.9906,
  },
  {
    zone_id: 'zone-maracaibo',
    sector_slug: 'las-pulgas-centro',
    name: 'Basílica de Nuestra Señora de Chiquinquirá y Mercado Las Pulgas',
    anchor_type: 'MARKET',
    address_short: 'Casco Central de Maracaibo, Zulia',
    latitude: 10.6427,
    longitude: -71.6125,
  },
  {
    zone_id: 'zone-valencia',
    sector_slug: 'el-vinedo-norte',
    name: 'Sambil Valencia / Redoma de Guaparo',
    anchor_type: 'MALL',
    address_short: 'Av. Bolívar Norte / Mañongo, Carabobo',
    latitude: 10.2286,
    longitude: -68.0044,
  },
  {
    zone_id: 'zone-barquisimeto',
    sector_slug: 'este-las-trinitarias',
    name: 'Monumento El Obelisco / Mercado Mayorista Barquisimeto',
    anchor_type: 'LANDMARK',
    address_short: 'Av. Libertador con Av. Florencio Jiménez, Lara',
    latitude: 10.0642,
    longitude: -69.3578,
  },
  {
    zone_id: 'zone-maracay',
    sector_slug: 'centro-bolivar-maracay',
    name: 'Terminal Central de Pasajeros de Maracay',
    anchor_type: 'TERMINAL',
    address_short: 'Av. Constitución con Av. Fuerzas Aéreas, Aragua',
    latitude: 10.2412,
    longitude: -67.5892,
  },
];

const extraSqlStatements = [
  '-- Fecha y hora: 2026-12-02 09:36:00-04:00 (America/Caracas)',
  '-- Hitos Flagship SEO y enriquecimiento de metadatos nacionales (24 Entidades)',
  'BEGIN;',
];

for (const item of extraFlagshipLandmarks) {
  const zone = zoneById.get(item.zone_id);
  if (!zone) continue;
  const exists = anchors.some(
    (a) => a.zone_id === item.zone_id && a.name.toLowerCase() === item.name.toLowerCase(),
  );
  if (exists) continue;

  const sec =
    sectorByZoneSlug.get(`${item.zone_id}::${item.sector_slug}`) ||
    sectors.find((s) => s.zone_id === item.zone_id);
  const id = deterministicUuid(`flagship:${item.zone_id}:${item.name}`);
  const slug = makeUniqueAnchorSlug(item.name, zone.slug, id);

  anchors.push({
    id,
    slug,
    state_id: zone.state_id,
    zone_id: item.zone_id,
    ...(sec ? { sector_id: sec.id, sector_slug: sec.slug } : { sector_slug: item.sector_slug }),
    name: item.name,
    anchor_type: item.anchor_type,
    address_short: item.address_short,
    latitude: item.latitude,
    longitude: item.longitude,
    is_popular: true,
    seo_aliases: [
      `cerca de ${item.name.toLowerCase()}`,
      `comercios frente a ${item.name.toLowerCase()}`,
    ],
    is_active: true,
    created_at: createdAt,
  });

  const safeName = item.name.replace(/'/g, "''");
  const safeAddr = item.address_short.replace(/'/g, "''");
  const secSlugSql = sec ? sec.slug : item.sector_slug;
  extraSqlStatements.push(`
INSERT INTO public.geo_anchors (
  id, slug, state_id, zone_id, sector_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_popular, is_active
) VALUES (
  '${id}', '${slug}', '${zone.state_id}', '${item.zone_id}',
  (SELECT id FROM public.geo_sectors WHERE zone_id = '${item.zone_id}' AND slug = '${secSlugSql}' LIMIT 1),
  '${secSlugSql}', '${safeName}', '${item.anchor_type}', '${safeAddr}',
  ${item.latitude}, ${item.longitude}, ST_SetSRID(ST_MakePoint(${item.longitude}, ${item.latitude}), 4326), TRUE, TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  slug = EXCLUDED.slug,
  state_id = EXCLUDED.state_id,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  is_active = TRUE;`);
}

for (const st of states) {
  const kwSql = `ARRAY[${st.seo_keywords.map((k) => `'${k.replace(/'/g, "''")}'`).join(', ')}]::text[]`;
  const descSql = st.seo_description.replace(/'/g, "''");
  extraSqlStatements.push(
    `UPDATE public.geo_states SET iso_region = '${st.iso_region}', seo_keywords = ${kwSql}, seo_description = '${descSql}' WHERE id = '${st.id}';`,
  );
}

extraSqlStatements.push('COMMIT;\nNOTIFY pgrst, \'reload schema\';\n');

fs.mkdirSync(OUT_DIR, { recursive: true });
const payload = {
  version: '2026-12-02.1',
  generated_at: createdAt,
  counts: {
    states: states.length,
    zones: zones.length,
    sectors: sectors.length,
    blocks: blocks.length,
    anchors: anchors.length,
  },
  states,
  zones,
  sectors,
  blocks,
  anchors,
};

fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2) + '\n', 'utf8');
fs.writeFileSync(OUT_SQL_EXTRA, extraSqlStatements.join('\n'), 'utf8');

console.log('Biblioteca Nacional generada con éxito:', payload.counts);
