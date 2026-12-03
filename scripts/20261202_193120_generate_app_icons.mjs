// Fecha y hora: 2026-12-02 19:31:20-04:00 (America/Caracas)
// Generador de favicon (.ico + PNG) e íconos de app instalada (iOS apple-touch-icon y Android/PWA any + maskable)
// a partir de public/brand/esmasbarato-dark.svg, rasterizando con Chrome/Edge headless (fuentes del sistema: Impact + Comic Sans MS).
// Uso: node scripts/20261202_193120_generate_app_icons.mjs

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, 'public');
const ICONS_DIR = path.join(PUBLIC, 'icons');
const SRC_LOGO = path.join(PUBLIC, 'brand', 'esmasbarato-dark.svg');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'eb-icons-'));

const BG = '#121417';
const RED = '#EF4444';

const BROWSERS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const browser = BROWSERS.find((p) => fs.existsSync(p));
if (!browser) throw new Error('No se encontró Chrome/Edge para rasterizar los íconos.');

fs.mkdirSync(ICONS_DIR, { recursive: true });

// Contenido interno del logo (mira + E+B + "en")
const logoSvg = fs.readFileSync(SRC_LOGO, 'utf8');
const inner = logoSvg.slice(logoSvg.indexOf('>') + 1, logoSvg.lastIndexOf('</svg>'));

/** Logo centrado (cx=120, cy=85) en un cuadrado de lado `side` unidades del viewBox original */
function logoTileSvg(size, side, { rounded = false } = {}) {
  const minX = 120 - side / 2;
  const minY = 85 - side / 2;
  const rx = rounded ? side * 0.2 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${minX} ${minY} ${side} ${side}">
  <rect x="${minX}" y="${minY}" width="${side}" height="${side}" rx="${rx}" fill="${BG}" />
  ${inner}
</svg>`;
}

/** Favicon simplificado y legible a 16–48px: E+B sobre baldosa oscura redondeada */
function faviconSvg(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="13" fill="${BG}" />
  <text x="5" y="50" textLength="54" lengthAdjust="spacingAndGlyphs" fill="#FFFFFF"
    style="font-family: Impact, 'Arial Narrow', sans-serif; font-weight: 900; font-size: 44px;">E<tspan fill="${RED}" style="font-size: 52px;" dy="2">+</tspan><tspan dy="-2">B</tspan></text>
</svg>`;
}

function render(svg, size, outFile) {
  const htmlFile = path.join(TMP, `${path.basename(outFile)}.html`);
  fs.writeFileSync(
    htmlFile,
    `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}svg{display:block}</style></head><body>${svg}</body></html>`,
  );
  execFileSync(
    browser,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--default-background-color=00000000',
      `--window-size=${size},${size}`,
      `--screenshot=${outFile}`,
      pathToFileURL(htmlFile).href,
    ],
    { stdio: 'ignore' },
  );
  if (!fs.existsSync(outFile)) throw new Error(`No se generó ${outFile}`);
  console.log(`✓ ${path.relative(ROOT, outFile)} (${size}x${size})`);
}

/** Construye un .ico con PNGs embebidos (soportado por todos los navegadores modernos) */
function buildIco(pngFiles, outFile) {
  const images = pngFiles.map(({ file, size }) => ({ data: fs.readFileSync(file), size }));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + images.length * 16;
  const entries = images.map(({ data, size }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  fs.writeFileSync(outFile, Buffer.concat([header, ...entries, ...images.map((i) => i.data)]));
  console.log(`✓ ${path.relative(ROOT, outFile)} (${images.map((i) => i.size).join('/')})`);
}

// 1. Favicons
const fav16 = path.join(PUBLIC, 'favicon-16x16.png');
const fav32 = path.join(PUBLIC, 'favicon-32x32.png');
const fav48 = path.join(TMP, 'favicon-48x48.png');
render(faviconSvg(16), 16, fav16);
render(faviconSvg(32), 32, fav32);
render(faviconSvg(48), 48, fav48);
buildIco(
  [
    { file: fav16, size: 16 },
    { file: fav32, size: 32 },
    { file: fav48, size: 48 },
  ],
  path.join(PUBLIC, 'favicon.ico'),
);
// Nota: no se publica favicon.svg porque dependería de Impact (no disponible en Android/Linux).

// 2. iOS (iOS aplica su propio redondeo → baldosa a sangre completa, sin transparencia)
render(logoTileSvg(180, 200), 180, path.join(PUBLIC, 'apple-touch-icon.png'));

// 3. Android / PWA "any" (redondeado) y "maskable" (sangre completa, logo dentro de la zona segura del 80%)
render(logoTileSvg(192, 200, { rounded: true }), 192, path.join(ICONS_DIR, 'icon-192.png'));
render(logoTileSvg(512, 200, { rounded: true }), 512, path.join(ICONS_DIR, 'icon-512.png'));
render(logoTileSvg(192, 240), 192, path.join(ICONS_DIR, 'icon-maskable-192.png'));
render(logoTileSvg(512, 240), 512, path.join(ICONS_DIR, 'icon-maskable-512.png'));

fs.rmSync(TMP, { recursive: true, force: true });
console.log('Íconos generados correctamente.');
