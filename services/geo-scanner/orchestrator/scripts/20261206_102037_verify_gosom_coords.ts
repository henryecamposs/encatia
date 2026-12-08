// Fecha y hora: 2026-12-06 10:20:37-04:00 (America/Caracas)
/**
 * Script de verificación y auditoría de coordenadas en GOSOM / Google Maps.
 * Uso:
 *   - Verificación local de límites y dataset reportado:
 *       npx tsx services/geo-scanner/orchestrator/scripts/20261206_102037_verify_gosom_coords.ts
 *   - Prueba en vivo contra una instancia GOSOM (/api/v1/jobs):
 *       GOSOM_API_URL=http://127.0.0.1:8080 npx tsx services/geo-scanner/orchestrator/scripts/20261206_102037_verify_gosom_coords.ts --live
 */

import { fetchBlockViaGosom } from '../src/providers/gosom-client.js';
import {
  GENERIC_DISCOVERY_KEYWORDS,
  computeGosomLimits,
  filterPlacesWithinRadius,
  haversineMeters,
} from '../src/providers/gosom-limits.js';

const CENTER_LAT = 10.5166;
const CENTER_LNG = -66.9445;
const REQUESTED_RADIUS_METERS = 150;

const EXPECTED_OUTSIDE = [
  ['Remoto 1 (Av. El Cuartel)', 10.510779899551187, -66.9503469067463],
  ['Remoto 2 (Gato Negro)', 10.510120358163038, -66.94030180681601],
  ['Remoto 3 (Plaza Sucre)', 10.513603894925131, -66.94624106626848],
  ['Remoto 4 (Plaza Sucre N)', 10.51410269194016, -66.94660446441789],
  ['Remoto 5 (Bulevar)', 10.512536798254835, -66.94321066259629],
  ['Remoto 6 (Av. El Cuartel)', 10.510748253112181, -66.95040055092528],
  ['Distribuidor Sucre 218m', 10.516845295095425, -66.94252032208949],
  ['Remoto 7 (Plaza Sucre)', 10.513624992356368, -66.94626252394009],
  ['Remoto 8 (Perez Bonalde)', 10.51123179682957, -66.95021114907472],
  ['Los Frailes 687m', 10.515659387894273, -66.9382904509253],
  ['Remoto 9 (Perez Bonalde)', 10.511189601638586, -66.9503077085969],
] as const;

const EXPECTED_INSIDE = [
  ['Valido 65m', 10.517182192051495, -66.94447868161168],
  ['Valido 137m', 10.51706264633037, -66.9456598644179],
  ['Valido 113m', 10.515612434441312, -66.9447297225863],
  ['Faltante M01 (47m)', 10.516693107167322, -66.94407717659014],
  ['Faltante M02 (20m)', 10.51668879828288, -66.94434012675104],
  ['Faltante M03 (10m)', 10.51660262058121, -66.94459212065524],
  ['Faltante M04 (13m)', 10.51654229617573, -66.9446085550403],
  ['Faltante M05 (43m)', 10.516431104963333, -66.94414776934858],
  ['Faltante M06 (38m)', 10.516339509364533, -66.94472377264968],
  ['Faltante M07 (40m)', 10.51624686822943, -66.94441261495926],
] as const;

async function main() {
  const isLive = process.argv.includes('--live');
  const limits = computeGosomLimits(REQUESTED_RADIUS_METERS);

  console.log('=== Auditoría de Límites GOSOM ===');
  console.log({
    center: [CENTER_LAT, CENTER_LNG],
    requestedRadiusMeters: limits.requestedRadiusMeters,
    effectiveRadiusMeters: limits.effectiveRadiusMeters,
    zoom: limits.zoom,
    depth: limits.depth,
    genericKeywords: GENERIC_DISCOVERY_KEYWORDS,
  });

  const sampleDataset = [
    ...EXPECTED_INSIDE.map(([name, latitude, longitude]) => ({ name, latitude, longitude })),
    ...EXPECTED_OUTSIDE.map(([name, latitude, longitude]) => ({ name, latitude, longitude })),
  ];
  const accepted = filterPlacesWithinRadius(
    sampleDataset,
    CENTER_LAT,
    CENTER_LNG,
    limits.effectiveRadiusMeters,
  );
  console.log(
    `\nFiltro estricto <= ${limits.effectiveRadiusMeters}m: aceptados ${accepted.length}/${sampleDataset.length} (esperado: ${EXPECTED_INSIDE.length}).`,
  );
  if (accepted.length !== EXPECTED_INSIDE.length) {
    throw new Error(
      `Discrepancia en filtro: esperaba ${EXPECTED_INSIDE.length}, obtuvo ${accepted.length}`,
    );
  }

  if (!isLive) {
    console.log('\nModo offline completado OK. Pasa --live con GOSOM_API_URL para probar en vivo.');
    return;
  }

  console.log(`\nEjecutando consulta en vivo contra GOSOM (${process.env.GOSOM_API_URL})...`);
  const livePlaces = await fetchBlockViaGosom({
    lat: CENTER_LAT,
    lng: CENTER_LNG,
    radiusMeters: REQUESTED_RADIUS_METERS,
    jobLabel: `verify-${Date.now()}`,
  });

  console.log(`Total devuelto tras modo híbrido + filtro <= ${limits.effectiveRadiusMeters}m: ${livePlaces.length}`);
  for (const p of livePlaces.slice(0, 25)) {
    const dist = Math.round(haversineMeters(CENTER_LAT, CENTER_LNG, p.latitude, p.longitude));
    console.log(`  - [${dist}m] ${p.name} (${p.latitude}, ${p.longitude}) · claimed=${String(p.is_gbp_claimed)}`);
  }

  const outOfBounds = livePlaces.filter(
    (p) => haversineMeters(CENTER_LAT, CENTER_LNG, p.latitude, p.longitude) > limits.effectiveRadiusMeters,
  );
  if (outOfBounds.length > 0) {
    throw new Error(`ERROR: ${outOfBounds.length} locales excedieron ${limits.effectiveRadiusMeters}m!`);
  }
  console.log('\nVerificación en vivo 100% dentro del límite.');
}

void main();
