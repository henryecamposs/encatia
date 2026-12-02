// Fecha y hora: 2026-12-01 23:41:00-04:00 (America/Caracas)
// Generador determinístico de la Semilla Geográfica Nacional de Venezuela (24 Entidades Federales)
// Incluye: geo_states (24) -> zones (55) -> geo_sectors (160+) -> geo_blocks (330+) -> geo_anchors de sector y de bloque (500+)
// Uso: npx tsx --tsconfig tsconfig.json scripts/20261201_234100_generate_venezuela_geo_seed.mts

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

type AnchorType = 'BANK' | 'RETAIL_CHAIN' | 'METRO' | 'PLAZA' | 'MALL' | 'LANDMARK';

interface SeedSectorDef {
  slug: string;
  name: string;
  short?: string;
  lat: number;
  lng: number;
  sectorAnchor: { name: string; type: AnchorType; address: string; dLat?: number; dLng?: number };
  extraAnchors?: Array<{ name: string; type: AnchorType; address: string; dLat: number; dLng: number }>;
  blocks?: Array<{
    code: string;
    label: string;
    dLat: number;
    dLng: number;
    refName: string;
    refAddress: string;
  }>;
}

interface SeedZoneDef {
  id: string;
  slug: string;
  domain: string;
  altDomains?: string[];
  name: string;
  shortName: string;
  city: string;
  logoUrl?: string;
  status: 'active' | 'pending' | 'inactive';
  lat: number;
  lng: number;
  spanDeg?: number;
  sectors: SeedSectorDef[];
}

interface SeedStateDef {
  id: string;
  slug: string;
  name: string;
  displayCity: string;
  subdomain: string;
  altDomains?: string[];
  status: 'active' | 'pending' | 'inactive';
  lat: number;
  lng: number;
  sortOrder: number;
  zones: SeedZoneDef[];
}

function deterministicUuid(namespaceKey: string): string {
  const hex = crypto.createHash('sha256').update(`esmasbarato-geo:${namespaceKey}`).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function makeBounds(lat: number, lng: number, halfSpanDeg: number) {
  return {
    north: Number((lat + halfSpanDeg).toFixed(5)),
    south: Number((lat - halfSpanDeg).toFixed(5)),
    east: Number((lng + halfSpanDeg).toFixed(5)),
    west: Number((lng - halfSpanDeg).toFixed(5)),
  };
}

function makeCodePrefix(slug: string): string {
  const parts = slug.split('-').filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0]![0]! + parts[1]![0]! + (parts[2]?.[0] ?? '')).toUpperCase();
  }
  return slug.replace(/[^a-z0-9]/gi, '').slice(0, 3).toUpperCase() || 'BLK';
}

const DEFAULT_PAYMENT_INFO = {
  holder_name: 'dPana Soft / esmasbarato Hub',
  holder_id: 'J-50123456-0',
  pago_movil_bank: 'Banesco (0134)',
  pago_movil_phone: '0414-3662876',
  zelle_email: 'ventas@esmasbarato.com',
  binance_id: 'esmasbarato-VE',
};

const VENEZUELA_GEO_TREE: SeedStateDef[] = [
  // =========================================================================
  // 1. DISTRITO CAPITAL (CARACAS)
  // =========================================================================
  {
    id: 'state-distrito-capital',
    slug: 'caracas',
    name: 'Distrito Capital',
    displayCity: 'Caracas',
    subdomain: 'encaracas.esmasbarato.com',
    altDomains: ['encaracas.dpana.com.ve'],
    status: 'active',
    lat: 10.5000,
    lng: -66.9167,
    sortOrder: 10,
    zones: [
      {
        id: 'zone-catia',
        slug: 'catia',
        domain: 'encatia.esmasbarato.com',
        altDomains: ['encatia.dpana.com.ve', 'encatia.com', 'www.encatia.com', 'localhost', '127.0.0.1'],
        name: 'enCatia',
        shortName: 'Catia',
        city: 'Caracas',
        logoUrl: '/brand/encatia-light.svg',
        status: 'active',
        lat: 10.5150,
        lng: -66.9420,
        spanDeg: 0.025,
        sectors: [
          {
            slug: 'perez-bonalde',
            name: 'Pérez Bonalde',
            lat: 10.5119,
            lng: -66.9445,
            sectorAnchor: { name: 'Estación Metro Pérez Bonalde', type: 'METRO', address: 'Bulevar España con Av. Sucre' },
            extraAnchors: [
              { name: 'Farmatodo Pérez Bonalde', type: 'RETAIL_CHAIN', address: 'Av. Sucre con Calle Panamericana', dLat: -0.0007, dLng: -0.0004 },
              { name: 'Mercado Municipal de Catia', type: 'MALL', address: 'Av. Atlántico con Calle Colombia', dLat: -0.0014, dLng: -0.0011 },
            ],
            blocks: [
              { code: 'PB-C01', label: 'Salida Metro Pérez Bonalde / Bulevar España', dLat: 0.0, dLng: 0.0, refName: 'Esquina Banesco Bulevar España', refAddress: 'Av. España frente a salida norte del Metro' },
              { code: 'PB-C02', label: 'Corredor Av. Atlántico / Mercado de Catia', dLat: -0.0012, dLng: -0.0009, refName: 'Entrada Principal Mercado de Catia', refAddress: 'Calle Colombia con Av. Atlántico' },
              { code: 'PB-C03', label: 'Calle Colombia / Clínica Panamericana', dLat: 0.0011, dLng: -0.0008, refName: 'Esquina Clínica Panamericana', refAddress: 'Calle Colombia No. 15, Nueva Caracas' },
            ],
          },
          {
            slug: 'plaza-sucre',
            name: 'Plaza Sucre',
            lat: 10.5144,
            lng: -66.9422,
            sectorAnchor: { name: 'Plaza Sucre de Catia', type: 'PLAZA', address: 'Av. Sucre frente a Iglesia El Carmen' },
            extraAnchors: [
              { name: 'Estación Metro Plaza Sucre', type: 'METRO', address: 'Av. Sucre, acceso Plaza Sucre', dLat: 0.0003, dLng: 0.0004 },
            ],
            blocks: [
              { code: 'PS-C01', label: 'Entorno Plaza Sucre / Iglesia El Carmen', dLat: 0.0, dLng: 0.0, refName: 'Parada Av. Sucre frente a Iglesia El Carmen', refAddress: 'Av. Sucre, acera norte de Plaza Sucre' },
              { code: 'PS-C02', label: 'Av. Sucre tramo Los Robles - Teatros', dLat: 0.0012, dLng: -0.0010, refName: 'Esquina Los Robles Av. Sucre', refAddress: 'Av. Sucre con Esq. Los Robles' },
            ],
          },
          {
            slug: 'bulevar-catia',
            name: 'Bulevar de Catia',
            short: 'Bulevar',
            lat: 10.5132,
            lng: -66.9433,
            sectorAnchor: { name: 'Traki Bulevar de Catia', type: 'RETAIL_CHAIN', address: 'Bulevar de Catia tramo central' },
            extraAnchors: [
              { name: 'Mango Bajito Bulevar de Catia', type: 'RETAIL_CHAIN', address: 'Av. Argentina / Bulevar de Catia', dLat: -0.0007, dLng: -0.0005 },
              { name: 'Banco de Venezuela Bulevar de Catia', type: 'BANK', address: 'Bulevar de Catia con Calle Argentina', dLat: 0.0004, dLng: 0.0005 },
            ],
          },
          {
            slug: 'propatria',
            name: 'Propatria',
            lat: 10.5067,
            lng: -66.9522,
            sectorAnchor: { name: 'Centro Comercial Propatria', type: 'MALL', address: 'Av. Simón Bolívar frente a Metro Propatria' },
            extraAnchors: [
              { name: 'Estación Metro Propatria', type: 'METRO', address: 'Terminal Línea 1 Metro Propatria', dLat: 0.0004, dLng: -0.0004 },
            ],
          },
          {
            slug: 'los-flores',
            name: 'Los Flores de Catia',
            short: 'Los Flores',
            lat: 10.5175,
            lng: -66.9390,
            sectorAnchor: { name: 'Puente Los Flores de Catia', type: 'LANDMARK', address: 'Calle Real de Los Flores con Av. Sucre' },
          },
          {
            slug: 'alta-vista',
            name: 'Alta Vista',
            lat: 10.5192,
            lng: -66.9450,
            sectorAnchor: { name: 'Plaza de Alta Vista', type: 'PLAZA', address: 'Calle Principal de Alta Vista' },
          },
          {
            slug: 'los-magallanes',
            name: 'Los Magallanes',
            short: 'Magallanes',
            lat: 10.5148,
            lng: -66.9535,
            sectorAnchor: { name: 'Hospital General del Oeste Dr. José Gregorio Hernández', type: 'LANDMARK', address: 'Calle Real de Los Magallanes' },
          },
          {
            slug: 'la-silsa',
            name: 'La Silsa',
            lat: 10.5055,
            lng: -66.9380,
            sectorAnchor: { name: 'Redoma de La Silsa', type: 'LANDMARK', address: 'Av. Principal de La Silsa' },
          },
          {
            slug: 'casalta',
            name: 'Casalta',
            lat: 10.5020,
            lng: -66.9560,
            sectorAnchor: { name: 'Redoma de Casalta III', type: 'LANDMARK', address: 'Av. Principal de Casalta' },
          },
          {
            slug: 'gramoven',
            name: 'Gramovén',
            lat: 10.5220,
            lng: -66.9565,
            sectorAnchor: { name: 'Cortada de Catia / Gramovén', type: 'LANDMARK', address: 'Vía Principal de Gramovén' },
          },
          {
            slug: 'gato-negro',
            name: 'Gato Negro',
            lat: 10.5125,
            lng: -66.9345,
            sectorAnchor: { name: 'Estación Metro Gato Negro', type: 'METRO', address: 'Av. Sucre frente al Parque del Oeste Alí Primera' },
          },
          {
            slug: 'ruperto-lugo',
            name: 'Ruperto Lugo',
            lat: 10.5165,
            lng: -66.9320,
            sectorAnchor: { name: 'Av. Principal de Ruperto Lugo', type: 'LANDMARK', address: 'Acceso desde Av. Sucre / Agua Salud' },
          },
        ],
      },
      {
        id: 'zone-sabana-grande',
        slug: 'sabana-grande',
        domain: 'ensabanagrande.esmasbarato.com',
        name: 'enSabanaGrande',
        shortName: 'Sabana Grande',
        city: 'Caracas',
        status: 'active',
        lat: 10.4945,
        lng: -66.8780,
        sectors: [
          { slug: 'bulevar-sabana-grande', name: 'Bulevar de Sabana Grande', short: 'Bulevar SG', lat: 10.4946, lng: -66.8778, sectorAnchor: { name: 'Centro Comercial City Market', type: 'MALL', address: 'Bulevar de Sabana Grande entre Calle Unión y Villaflor' } },
          { slug: 'plaza-venezuela', name: 'Plaza Venezuela', lat: 10.4969, lng: -66.8856, sectorAnchor: { name: 'Torre Phelps / Fuente Plaza Venezuela', type: 'PLAZA', address: 'Redoma Plaza Venezuela' } },
          { slug: 'chacaito-oeste', name: 'Chacaíto Comercial', short: 'Chacaíto', lat: 10.4922, lng: -66.8685, sectorAnchor: { name: 'C.C. Chacaíto / Plaza Brión', type: 'MALL', address: 'Bulevar Plaza Brión de Chacaíto' } },
          { slug: 'el-recreo-florida', name: 'El Recreo / La Florida', short: 'El Recreo', lat: 10.4928, lng: -66.8758, sectorAnchor: { name: 'Centro Comercial El Recreo', type: 'MALL', address: 'Av. Casanova con Calle El Recreo' } },
          { slug: 'san-bernardino', name: 'San Bernardino', lat: 10.5082, lng: -66.8975, sectorAnchor: { name: 'Centro Médico de Caracas / C.C. Galerías Ávila', type: 'MALL', address: 'Av. Andrés Bello / San Bernardino' } },
        ],
      },
      {
        id: 'zone-el-silencio',
        slug: 'el-silencio',
        domain: 'enelsilencio.esmasbarato.com',
        altDomains: ['enelsilencio.dpana.com.ve'],
        name: 'enElSilencio',
        shortName: 'El Silencio / Centro',
        city: 'Caracas',
        logoUrl: '/brand/enelsilencio-light.svg',
        status: 'active',
        lat: 10.5050,
        lng: -66.9180,
        sectors: [
          { slug: 'capitolio-centro', name: 'Capitolio / Plaza Bolívar', short: 'Capitolio', lat: 10.5058, lng: -66.9146, sectorAnchor: { name: 'Estación Metro Capitolio', type: 'METRO', address: 'Av. Universidad con Esquina La Bolsa' } },
          { slug: 'la-hoyada', name: 'La Hoyada / Av. Bolívar', short: 'La Hoyada', lat: 10.5032, lng: -66.9098, sectorAnchor: { name: 'Mercado La Hoyada / Terminal Nuevo Circo', type: 'METRO', address: 'Av. Lecuna con Av. Fuerzas Armadas' } },
          { slug: 'la-candelaria', name: 'La Candelaria', lat: 10.5052, lng: -66.9022, sectorAnchor: { name: 'Centro Comercial Sambil La Candelaria', type: 'MALL', address: 'Av. Urdaneta / Cruz de Candelaria' } },
          { slug: 'quinta-crespo', name: 'Quinta Crespo', lat: 10.4962, lng: -66.9178, sectorAnchor: { name: 'Mercado Municipal de Quinta Crespo', type: 'MALL', address: 'Av. Baralt Sur, Quinta Crespo' } },
        ],
      },
      {
        id: 'zone-el-valle',
        slug: 'el-valle',
        domain: 'enelvalle.esmasbarato.com',
        altDomains: ['enelvalle.dpana.com.ve'],
        name: 'enElValle',
        shortName: 'El Valle',
        city: 'Caracas',
        logoUrl: '/brand/enelvalle-light.svg',
        status: 'active',
        lat: 10.4640,
        lng: -66.9060,
        sectors: [
          { slug: 'los-jardines', name: 'Los Jardines del Valle', short: 'Los Jardines', lat: 10.4605, lng: -66.9102, sectorAnchor: { name: 'Estación Metro Los Jardines', type: 'METRO', address: 'Av. Intercomunal de El Valle' } },
          { slug: 'centro-el-valle', name: 'Centro Comercial El Valle', short: 'El Valle Centro', lat: 10.4678, lng: -66.9048, sectorAnchor: { name: 'C.C. El Valle / Estación Metro El Valle', type: 'MALL', address: 'Av. Intercomunal con Calle Cajigal' } },
          { slug: 'coche', name: 'Coche / Mercado Mayor', short: 'Coche', lat: 10.4512, lng: -66.9165, sectorAnchor: { name: 'Mercado Mayorista de Coche', type: 'MALL', address: 'Av. Intercomunal de Coche' } },
        ],
      },
      {
        id: 'zone-el-paraiso',
        slug: 'el-paraiso',
        domain: 'enelparaiso.esmasbarato.com',
        name: 'enElParaiso',
        shortName: 'El Paraíso',
        city: 'Caracas',
        status: 'active',
        lat: 10.4845,
        lng: -66.9380,
        sectors: [
          { slug: 'plaza-madariaga', name: 'Plaza Madariaga / Av. Páez', short: 'Madariaga', lat: 10.4865, lng: -66.9355, sectorAnchor: { name: 'C.C. Multiplaza Paraíso', type: 'MALL', address: 'Av. Páez de El Paraíso' } },
          { slug: 'montalban', name: 'Montalbán / La India', short: 'Montalbán', lat: 10.4748, lng: -66.9562, sectorAnchor: { name: 'C.C. Galerías Paraíso / Redoma La India', type: 'MALL', address: 'Redoma de La India, Av. O’Higgins' } },
          { slug: 'san-martin', name: 'San Martín / Artigas', short: 'San Martín', lat: 10.4955, lng: -66.9332, sectorAnchor: { name: 'C.C. Los Molinos / Metro Artigas', type: 'MALL', address: 'Av. San Martín, Caracas' } },
        ],
      },
      {
        id: 'zone-caricuao',
        slug: 'caricuao',
        domain: 'encaricuao.esmasbarato.com',
        name: 'enCaricuao',
        shortName: 'Caricuao',
        city: 'Caracas',
        status: 'pending',
        lat: 10.4360,
        lng: -66.9790,
        sectors: [
          { slug: 'ruiz-pineda', name: 'Ruiz Pineda / UD7', short: 'Ruiz Pineda', lat: 10.4335, lng: -66.9862, sectorAnchor: { name: 'Estación Metro Ruiz Pineda', type: 'METRO', address: 'Av. Principal de Ruiz Pineda' } },
          { slug: 'ud3-zoologico', name: 'UD3 - UD5 / Zoológico', short: 'UD3-UD5', lat: 10.4388, lng: -66.9715, sectorAnchor: { name: 'Estación Metro Zoológico', type: 'METRO', address: 'Redoma UD3 de Caricuao' } },
          { slug: 'antimano', name: 'Antímano / Mamera', short: 'Antímano', lat: 10.4622, lng: -66.9765, sectorAnchor: { name: 'Estación Metro Antímano', type: 'METRO', address: 'Carretera Vieja / Intercomunal de Antímano' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 2. MIRANDA
  // =========================================================================
  {
    id: 'state-miranda',
    slug: 'miranda',
    name: 'Miranda',
    displayCity: 'Gran Caracas / Miranda',
    subdomain: 'enmiranda.esmasbarato.com',
    status: 'active',
    lat: 10.4806,
    lng: -66.8036,
    sortOrder: 20,
    zones: [
      {
        id: 'zone-chacao',
        slug: 'chacao',
        domain: 'enchacao.esmasbarato.com',
        altDomains: ['enchacao.dpana.com.ve'],
        name: 'enChacao',
        shortName: 'Chacao',
        city: 'Caracas',
        logoUrl: '/brand/enchacao-light.svg',
        status: 'active',
        lat: 10.4960,
        lng: -66.8530,
        sectors: [
          { slug: 'casco-chacao', name: 'Casco de Chacao / Sambil', short: 'Chacao Centro', lat: 10.4925, lng: -66.8552, sectorAnchor: { name: 'Centro Sambil Caracas', type: 'MALL', address: 'Av. Libertador con Calle Elice, Chacao' } },
          { slug: 'altamira', name: 'Altamira', lat: 10.4968, lng: -66.8488, sectorAnchor: { name: 'Plaza Francia de Altamira', type: 'PLAZA', address: 'Av. Francisco de Miranda, Altamira' } },
          { slug: 'los-palos-grandes', name: 'Los Palos Grandes', short: 'Palos Grandes', lat: 10.4995, lng: -66.8422, sectorAnchor: { name: 'Plaza Los Palos Grandes / Parque Cristal', type: 'MALL', address: 'Av. Francisco de Miranda con 3ra Av. LPG' } },
          { slug: 'chuao-ccct', name: 'Chuao / CCCT', short: 'CCCT', lat: 10.4848, lng: -66.8548, sectorAnchor: { name: 'Centro Ciudad Comercial Tamanaco (CCCT)', type: 'MALL', address: 'Av. La Estancia, Chuao' } },
        ],
      },
      {
        id: 'zone-petare',
        slug: 'petare',
        domain: 'enpetare.esmasbarato.com',
        altDomains: ['enpetare.dpana.com.ve'],
        name: 'enPetare',
        shortName: 'Petare / Sucre',
        city: 'Caracas',
        logoUrl: '/brand/enpetare-light.svg',
        status: 'active',
        lat: 10.4780,
        lng: -66.8090,
        sectors: [
          { slug: 'redoma-petare', name: 'Redoma de Petare', short: 'Redoma Petare', lat: 10.4765, lng: -66.8038, sectorAnchor: { name: 'Estación Metro Petare / Redoma', type: 'METRO', address: 'Av. Francisco de Miranda, Redoma de Petare' } },
          { slug: 'la-urbina', name: 'La Urbina', lat: 10.4882, lng: -66.8065, sectorAnchor: { name: 'Calle Principal de La Urbina', type: 'LANDMARK', address: 'Av. Principal de La Urbina con Calle 4' } },
          { slug: 'los-dos-caminos', name: 'Los Dos Caminos / Millennium', short: 'Dos Caminos', lat: 10.4945, lng: -66.8318, sectorAnchor: { name: 'Millennium Mall', type: 'MALL', address: 'Av. Rómulo Gallegos, Los Dos Caminos' } },
          { slug: 'boleita-cortijos', name: 'Boleíta / Los Cortijos', short: 'Boleíta', lat: 10.4918, lng: -66.8215, sectorAnchor: { name: 'Boleíta Center / Metro Los Cortijos', type: 'MALL', address: 'Av. Principal de Boleíta Norte' } },
        ],
      },
      {
        id: 'zone-baruta',
        slug: 'baruta',
        domain: 'enbaruta.esmasbarato.com',
        name: 'enBaruta',
        shortName: 'Baruta',
        city: 'Caracas',
        status: 'active',
        lat: 10.4540,
        lng: -66.8660,
        sectors: [
          { slug: 'las-mercedes', name: 'Las Mercedes', lat: 10.4805, lng: -66.8608, sectorAnchor: { name: 'Paseo El Hatillo / Tolón Fashion Mall', type: 'MALL', address: 'Av. Principal de Las Mercedes' } },
          { slug: 'la-trinidad', name: 'La Trinidad / Casco Baruta', short: 'La Trinidad', lat: 10.4328, lng: -66.8752, sectorAnchor: { name: 'Zona Comercial La Trinidad', type: 'LANDMARK', address: 'Av. González Rincones, La Trinidad' } },
          { slug: 'prados-concresa', name: 'Prados del Este / Concresa', short: 'Concresa', lat: 10.4525, lng: -66.8720, sectorAnchor: { name: 'Centro Comercial Concresa', type: 'MALL', address: 'Av. Río Caura, Prados del Este' } },
        ],
      },
      {
        id: 'zone-los-teques',
        slug: 'los-teques',
        domain: 'enlosteques.esmasbarato.com',
        name: 'enLosTeques',
        shortName: 'Altos Mirandinos',
        city: 'Los Teques',
        status: 'active',
        lat: 10.3445,
        lng: -67.0432,
        sectors: [
          { slug: 'centro-los-teques', name: 'Av. Bermúdez / Centro Los Teques', short: 'Centro LTQ', lat: 10.3452, lng: -67.0428, sectorAnchor: { name: 'Estación Metro Guaicaipuro / Av. Bermúdez', type: 'METRO', address: 'Av. Bermúdez, Los Teques' } },
          { slug: 'san-antonio-altos', name: 'San Antonio de los Altos', short: 'San Antonio', lat: 10.3742, lng: -66.9518, sectorAnchor: { name: 'C.C. La Casona / Galerías Las Américas', type: 'MALL', address: 'Carretera Panamericana Km 15, San Antonio' } },
          { slug: 'carrizal', name: 'Carrizal / La Cascada', short: 'La Cascada', lat: 10.3568, lng: -66.9885, sectorAnchor: { name: 'Centro Comercial La Cascada', type: 'MALL', address: 'Carretera Panamericana Km 21, Carrizal' } },
        ],
      },
      {
        id: 'zone-guarenas-guatire',
        slug: 'guarenas-guatire',
        domain: 'enguarenas.esmasbarato.com',
        name: 'enGuarenas',
        shortName: 'Guarenas-Guatire',
        city: 'Guarenas / Guatire',
        status: 'active',
        lat: 10.4702,
        lng: -66.5820,
        sectors: [
          { slug: 'intercomunal-guarenas', name: 'Av. Intercomunal / Nueva Casarapa', short: 'Guarenas', lat: 10.4718, lng: -66.6085, sectorAnchor: { name: 'C.C. Miranda / Makro Guarenas', type: 'MALL', address: 'Av. Intercomunal Guarenas-Guatire' } },
          { slug: 'buenaventura-guatire', name: 'Castillejo / Buenaventura Guatire', short: 'Guatire', lat: 10.4712, lng: -66.5540, sectorAnchor: { name: 'C.C. Buenaventura Vista Place', type: 'MALL', address: 'Av. Intercomunal Guarenas-Guatire, Guatire' } },
        ],
      },
      {
        id: 'zone-charallave',
        slug: 'charallave',
        domain: 'encharallave.esmasbarato.com',
        name: 'enCharallave',
        shortName: 'Valles del Tuy',
        city: 'Charallave',
        status: 'pending',
        lat: 10.2425,
        lng: -66.8572,
        sectors: [
          { slug: 'centro-charallave', name: 'Av. Bolívar de Charallave', short: 'Charallave', lat: 10.2432, lng: -66.8568, sectorAnchor: { name: 'Estación Ferrocarril Charallave Norte', type: 'METRO', address: 'Av. Tosta García / Av. Bolívar, Charallave' } },
          { slug: 'cua-ocumare', name: 'Cúa / Ocumare del Tuy', short: 'Cúa', lat: 10.1585, lng: -66.8858, sectorAnchor: { name: 'Estación Ferrocarril Ezequiel Zamora Cúa', type: 'METRO', address: 'Centro de Cúa, Valles del Tuy' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 3. LA GUAIRA
  // =========================================================================
  {
    id: 'state-la-guaira',
    slug: 'la-guaira',
    name: 'La Guaira',
    displayCity: 'La Guaira',
    subdomain: 'enlaguaira.esmasbarato.com',
    altDomains: ['enlaguaira.dpana.com.ve'],
    status: 'active',
    lat: 10.5990,
    lng: -66.9330,
    sortOrder: 30,
    zones: [
      {
        id: 'zone-maiquetia',
        slug: 'maiquetia',
        domain: 'enmaiquetia.esmasbarato.com',
        altDomains: ['enmaiquetia.dpana.com.ve'],
        name: 'enMaiquetia',
        shortName: 'Maiquetía',
        city: 'La Guaira',
        logoUrl: '/brand/enmaiquetia-light.svg',
        status: 'active',
        lat: 10.5990,
        lng: -66.9530,
        sectors: [
          { slug: 'maiquetia-centro', name: 'Calle Los Baños / Plaza El Cónsul', short: 'El Cónsul', lat: 10.5968, lng: -66.9542, sectorAnchor: { name: 'Plaza El Cónsul de Maiquetía', type: 'PLAZA', address: 'Av. Soublette con Calle Los Baños, Maiquetía' } },
          { slug: 'casco-la-guaira', name: 'Casco Histórico La Guaira / Cinta Costera', short: 'La Guaira', lat: 10.6018, lng: -66.9328, sectorAnchor: { name: 'Cinta Costera / Terminal La Guaira', type: 'PLAZA', address: 'Av. Soublette, La Guaira' } },
        ],
      },
      {
        id: 'zone-catia-la-mar',
        slug: 'catia-la-mar',
        domain: 'encatialamar.esmasbarato.com',
        name: 'enCatiaLaMar',
        shortName: 'Catia La Mar',
        city: 'Catia La Mar',
        status: 'active',
        lat: 10.6042,
        lng: -67.0304,
        sectors: [
          { slug: 'atlantida', name: 'Av. Atlántida / La Lucha', short: 'Atlántida', lat: 10.6038, lng: -67.0245, sectorAnchor: { name: 'C.C. Costa del Sol / Av. Atlántida', type: 'MALL', address: 'Av. Atlántida, Catia La Mar' } },
          { slug: 'playa-grande', name: 'Playa Grande / Urimare', short: 'Playa Grande', lat: 10.6088, lng: -67.0112, sectorAnchor: { name: 'Bulevar de Playa Grande', type: 'PLAZA', address: 'Av. Principal de Playa Grande' } },
        ],
      },
      {
        id: 'zone-caraballeda',
        slug: 'caraballeda',
        domain: 'encaraballeda.esmasbarato.com',
        name: 'enCaraballeda',
        shortName: 'Caraballeda / Macuto',
        city: 'Caraballeda',
        status: 'pending',
        lat: 10.6122,
        lng: -66.8522,
        sectors: [
          { slug: 'macuto-paseo', name: 'Macuto / El Álamo', short: 'Macuto', lat: 10.6062, lng: -66.8915, sectorAnchor: { name: 'Paseo de Macuto', type: 'PLAZA', address: 'Av. La Playa, Macuto' } },
          { slug: 'caribe-tanaguarena', name: 'Caribe / Los Corales', short: 'Caribe', lat: 10.6138, lng: -66.8485, sectorAnchor: { name: 'C.C. Costa Mall / Av. Naiguatá', type: 'MALL', address: 'Urb. Caribe, Caraballeda' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 4. ZULIA
  // =========================================================================
  {
    id: 'state-zulia',
    slug: 'zulia',
    name: 'Zulia',
    displayCity: 'Maracaibo',
    subdomain: 'enzulia.esmasbarato.com',
    status: 'active',
    lat: 10.6545,
    lng: -71.6406,
    sortOrder: 40,
    zones: [
      {
        id: 'zone-maracaibo',
        slug: 'maracaibo',
        domain: 'enmaracaibo.esmasbarato.com',
        name: 'enMaracaibo',
        shortName: 'Maracaibo',
        city: 'Maracaibo',
        status: 'active',
        lat: 10.6666,
        lng: -71.6125,
        sectors: [
          { slug: 'cinco-de-julio', name: 'Av. 5 de Julio / Tierra Negra', short: '5 de Julio', lat: 10.6692, lng: -71.6085, sectorAnchor: { name: 'Plaza de la República / Av. 5 de Julio', type: 'PLAZA', address: 'Av. 5 de Julio con Av. Bella Vista, Maracaibo' } },
          { slug: 'delicias-norte', name: 'Delicias Norte / Sambil Maracaibo', short: 'Delicias Norte', lat: 10.7185, lng: -71.6295, sectorAnchor: { name: 'Centro Sambil Maracaibo', type: 'MALL', address: 'Av. Guajira, Zona Industrial Norte, Maracaibo' } },
          { slug: 'bella-vista-mcbo', name: 'Av. Bella Vista / Milagro', short: 'Bella Vista', lat: 10.6582, lng: -71.6042, sectorAnchor: { name: 'Parque La Marina / Av. Bella Vista', type: 'PLAZA', address: 'Av. 4 Bella Vista, Maracaibo' } },
          { slug: 'la-limpia-curva', name: 'Av. La Limpia / Curva de Molina', short: 'La Limpia', lat: 10.6698, lng: -71.6785, sectorAnchor: { name: 'Galerías Mall Maracaibo', type: 'MALL', address: 'Av. La Limpia, Maracaibo Oeste' } },
          { slug: 'casco-central-mcbo', name: 'Casco Central / Las Pulgas', short: 'Centro Mcbo', lat: 10.6415, lng: -71.6075, sectorAnchor: { name: 'Basílica de Nuestra Señora de Chiquinquirá', type: 'PLAZA', address: 'Paseo Ciencias, Casco Central de Maracaibo' } },
        ],
      },
      {
        id: 'zone-san-francisco',
        slug: 'san-francisco',
        domain: 'ensanfrancisco.esmasbarato.com',
        name: 'enSanFrancisco',
        shortName: 'San Francisco',
        city: 'San Francisco',
        status: 'active',
        lat: 10.5542,
        lng: -71.6485,
        sectors: [
          { slug: 'la-coromoto', name: 'Urb. La Coromoto / Sierra Maestra', short: 'La Coromoto', lat: 10.5785, lng: -71.6382, sectorAnchor: { name: 'Redoma La Coromoto / Mall Paseo San Francisco', type: 'MALL', address: 'Av. 40 La Coromoto, San Francisco' } },
          { slug: 'zona-sur-soler', name: 'El Soler / Los Cortijos', short: 'El Soler', lat: 10.5382, lng: -71.6765, sectorAnchor: { name: 'Corredor Vial Urbano El Soler', type: 'LANDMARK', address: 'Vía a Perijá / El Soler' } },
        ],
      },
      {
        id: 'zone-costa-oriental',
        slug: 'cabimas',
        domain: 'encabimas.esmasbarato.com',
        name: 'enCabimas',
        shortName: 'Cabimas / Ojeda',
        city: 'Cabimas / Ciudad Ojeda',
        status: 'pending',
        lat: 10.3982,
        lng: -71.4455,
        sectors: [
          { slug: 'centro-cabimas', name: 'Casco Central Cabimas / Ambrosio', short: 'Cabimas', lat: 10.3995, lng: -71.4525, sectorAnchor: { name: 'Centro Cívico de Cabimas', type: 'MALL', address: 'Av. Independencia, Casco Central Cabimas' } },
          { slug: 'centro-ojeda', name: 'Centro Ciudad Ojeda / Av. Bolívar', short: 'Ciudad Ojeda', lat: 10.1985, lng: -71.3095, sectorAnchor: { name: 'Plaza Alonso de Ojeda', type: 'PLAZA', address: 'Av. Bolívar de Ciudad Ojeda' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 5. CARABOBO
  // =========================================================================
  {
    id: 'state-carabobo',
    slug: 'carabobo',
    name: 'Carabobo',
    displayCity: 'Valencia',
    subdomain: 'encarabobo.esmasbarato.com',
    status: 'active',
    lat: 10.1620,
    lng: -68.0077,
    sortOrder: 50,
    zones: [
      {
        id: 'zone-valencia',
        slug: 'valencia',
        domain: 'envalencia.esmasbarato.com',
        name: 'enValencia',
        shortName: 'Valencia',
        city: 'Valencia',
        status: 'active',
        lat: 10.1806,
        lng: -68.0039,
        sectors: [
          { slug: 'el-vinedo-bolivar', name: 'El Viñedo / Av. Bolívar Norte', short: 'El Viñedo', lat: 10.2145, lng: -68.0092, sectorAnchor: { name: ' Plaza Drácula / Av. Bolívar Norte', type: 'PLAZA', address: 'Av. Bolívar Norte, Urb. El Viñedo, Valencia' } },
          { slug: 'naguanagua', name: 'Naguanagua / Mañongo', short: 'Naguanagua', lat: 10.2542, lng: -68.0068, sectorAnchor: { name: 'Centro Sambil Valencia', type: 'MALL', address: 'Urb. Mañongo, Naguanagua' } },
          { slug: 'san-diego-valencia', name: 'San Diego / Metrópolis', short: 'San Diego', lat: 10.2298, lng: -67.9612, sectorAnchor: { name: 'C.C. Metrópolis Valencia', type: 'MALL', address: 'Autopista Regional del Centro, San Diego' } },
          { slug: 'la-isabelica', name: 'La Isabelica / Zona Industrial', short: 'La Isabelica', lat: 10.1518, lng: -67.9635, sectorAnchor: { name: 'Plaza Los Mangos La Isabelica', type: 'PLAZA', address: 'Av. Henry Ford, La Isabelica, Valencia' } },
          { slug: 'centro-valencia', name: 'Centro Histórico / Av. Lara', short: 'Centro Valencia', lat: 10.1782, lng: -68.0005, sectorAnchor: { name: 'Plaza Bolívar de Valencia', type: 'PLAZA', address: 'Calle Colombia con Av. Constitución, Valencia' } },
        ],
      },
      {
        id: 'zone-puerto-cabello',
        slug: 'puerto-cabello',
        domain: 'enpuertocabello.esmasbarato.com',
        name: 'enPuertoCabello',
        shortName: 'Puerto Cabello',
        city: 'Puerto Cabello',
        status: 'pending',
        lat: 10.4731,
        lng: -68.0125,
        sectors: [
          { slug: 'centro-pto-cabello', name: 'Malecón / Centro Puerto Cabello', short: 'Malecón PC', lat: 10.4768, lng: -68.0112, sectorAnchor: { name: 'Paseo El Malecón de Puerto Cabello', type: 'PLAZA', address: 'Calle Municipio / Malecón, Puerto Cabello' } },
          { slug: 'rancho-grande', name: 'Rancho Grande / Av. La Paz', short: 'Rancho Grande', lat: 10.4652, lng: -68.0218, sectorAnchor: { name: 'C.C. Las Valentinas / Av. La Paz', type: 'MALL', address: 'Urb. Rancho Grande, Puerto Cabello' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 6. LARA
  // =========================================================================
  {
    id: 'state-lara',
    slug: 'lara',
    name: 'Lara',
    displayCity: 'Barquisimeto',
    subdomain: 'enlara.esmasbarato.com',
    status: 'active',
    lat: 10.0678,
    lng: -69.3474,
    sortOrder: 60,
    zones: [
      {
        id: 'zone-barquisimeto',
        slug: 'barquisimeto',
        domain: 'enbarquisimeto.esmasbarato.com',
        name: 'enBarquisimeto',
        shortName: 'Barquisimeto',
        city: 'Barquisimeto',
        status: 'active',
        lat: 10.0678,
        lng: -69.3228,
        sectors: [
          { slug: 'este-trinitarias', name: 'Este / Las Trinitarias / Los Leones', short: 'Este Bqto', lat: 10.0725, lng: -69.2885, sectorAnchor: { name: 'C.C. Las Trinitarias / Sambil Barquisimeto', type: 'MALL', address: 'Av. Los Leones con Av. Libertador, Barquisimeto' } },
          { slug: 'av-20-centro', name: 'Av. 20 / Centro Barquisimeto', short: 'Av. 20 Centro', lat: 10.0662, lng: -69.3188, sectorAnchor: { name: 'Bulevar de la Avenida 20', type: 'PLAZA', address: 'Av. 20 entre Calles 25 y 32, Barquisimeto' } },
          { slug: 'oeste-obelisco', name: 'El Obelisco / Metrópolis Oeste', short: 'Oeste Bqto', lat: 10.0628, lng: -69.3642, sectorAnchor: { name: 'Monumento El Obelisco / C.C. Metrópolis', type: 'PLAZA', address: 'Av. Florencio Jiménez con Av. La Salle' } },
        ],
      },
      {
        id: 'zone-cabudare',
        slug: 'cabudare',
        domain: 'encabudare.esmasbarato.com',
        name: 'enCabudare',
        shortName: 'Cabudare',
        city: 'Cabudare',
        status: 'active',
        lat: 10.0292,
        lng: -69.2618,
        sectors: [
          { slug: 'valle-hondo', name: 'Av. Intercomunal / Valle Hondo', short: 'Valle Hondo', lat: 10.0365, lng: -69.2672, sectorAnchor: { name: 'Farmatodo Valle Hondo Cabudare', type: 'RETAIL_CHAIN', address: 'Av. Intercomunal Barquisimeto-Acarigua' } },
          { slug: 'centro-cabudare', name: 'Casco Central de Cabudare', short: 'Cabudare Centro', lat: 10.0278, lng: -69.2595, sectorAnchor: { name: 'Plaza Bolívar de Cabudare', type: 'PLAZA', address: 'Av. Libertador de Cabudare' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 7. ARAGUA
  // =========================================================================
  {
    id: 'state-aragua',
    slug: 'aragua',
    name: 'Aragua',
    displayCity: 'Maracay',
    subdomain: 'enaragua.esmasbarato.com',
    status: 'active',
    lat: 10.2469,
    lng: -67.5958,
    sortOrder: 70,
    zones: [
      {
        id: 'zone-maracay',
        slug: 'maracay',
        domain: 'enmaracay.esmasbarato.com',
        name: 'enMaracay',
        shortName: 'Maracay',
        city: 'Maracay',
        status: 'active',
        lat: 10.2469,
        lng: -67.5958,
        sectors: [
          { slug: 'las-delicias', name: 'Las Delicias / Parque Aragua', short: 'Las Delicias', lat: 10.2652, lng: -67.5892, sectorAnchor: { name: 'C.C. Las Américas / Hyper Jumbo Maracay', type: 'MALL', address: 'Av. Las Delicias, Maracay' } },
          { slug: 'av-bolivar-mcy', name: 'Av. Bolívar / Calicanto', short: 'Centro Maracay', lat: 10.2478, lng: -67.5965, sectorAnchor: { name: 'C.C. Parque Aragua / Plaza Girardot', type: 'MALL', address: 'Av. Bolívar Este, Maracay' } },
          { slug: 'el-limon-cana', name: 'El Limón / Caña de Azúcar', short: 'El Limón', lat: 10.2895, lng: -67.6322, sectorAnchor: { name: 'Av. Universidad de El Limón', type: 'LANDMARK', address: 'Municipio Mario Briceño Iragorry, Maracay' } },
        ],
      },
      {
        id: 'zone-turmero-cagua',
        slug: 'turmero',
        domain: 'enturmero.esmasbarato.com',
        name: 'enTurmero',
        shortName: 'Turmero / Cagua',
        city: 'Turmero / Cagua',
        status: 'active',
        lat: 10.2285,
        lng: -67.4742,
        sectors: [
          { slug: 'encrucijada-turmero', name: 'La Encrucijada / Centro Turmero', short: 'Turmero', lat: 10.2195, lng: -67.4685, sectorAnchor: { name: 'Redoma La Encrucijada de Turmero', type: 'LANDMARK', address: 'Intercomunal Santiago Mariño, Turmero' } },
          { slug: 'centro-cagua', name: 'Centro de Cagua / Star Center', short: 'Cagua', lat: 10.1865, lng: -67.4592, sectorAnchor: { name: 'C.C. Star Center Cagua', type: 'MALL', address: 'Carretera Nacional de Cagua' } },
        ],
      },
      {
        id: 'zone-la-victoria',
        slug: 'la-victoria',
        domain: 'enlavictoria.esmasbarato.com',
        name: 'enLaVictoria',
        shortName: 'La Victoria',
        city: 'La Victoria',
        status: 'pending',
        lat: 10.2278,
        lng: -67.3325,
        sectors: [
          { slug: 'centro-la-victoria', name: 'Av. Francisco de Loreto / Palma Center', short: 'La Victoria', lat: 10.2282, lng: -67.3332, sectorAnchor: { name: 'Plaza José Félix Ribas / Palma Center', type: 'PLAZA', address: 'Centro de La Victoria, Aragua' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 8. ANZOÁTEGUI
  // =========================================================================
  {
    id: 'state-anzoategui',
    slug: 'anzoategui',
    name: 'Anzoátegui',
    displayCity: 'Lechería / PLC / Barcelona',
    subdomain: 'enanzoategui.esmasbarato.com',
    status: 'active',
    lat: 10.1885,
    lng: -64.6825,
    sortOrder: 80,
    zones: [
      {
        id: 'zone-lecheria',
        slug: 'lecheria',
        domain: 'enlecheria.esmasbarato.com',
        name: 'enLecheria',
        shortName: 'Lechería / PLC',
        city: 'Lechería / Puerto La Cruz',
        status: 'active',
        lat: 10.1965,
        lng: -64.6915,
        sectors: [
          { slug: 'principal-lecheria', name: 'Av. Principal de Lechería / Plaza Mayor', short: 'Lechería', lat: 10.1942, lng: -64.6918, sectorAnchor: { name: 'C.C. Plaza Mayor Lechería', type: 'MALL', address: 'Complejo Turístico El Morro, Lechería' } },
          { slug: 'puerto-la-cruz', name: 'Paseo de la Cruz y el Mar / Centro PLC', short: 'Puerto La Cruz', lat: 10.2192, lng: -64.6328, sectorAnchor: { name: 'Paseo de la Cruz y el Mar (Paseo Colón)', type: 'PLAZA', address: 'Bulevar Paseo Colón, Puerto La Cruz' } },
          { slug: 'barcelona-centro', name: 'Av. Fuerzas Armadas / Nueva Barcelona', short: 'Barcelona', lat: 10.1452, lng: -64.6828, sectorAnchor: { name: 'C.C. Puente Real Nueva Barcelona', type: 'MALL', address: 'Av. Costanera / Nueva Barcelona' } },
        ],
      },
      {
        id: 'zone-el-tigre',
        slug: 'el-tigre',
        domain: 'eneltigre.esmasbarato.com',
        name: 'enElTigre',
        shortName: 'El Tigre',
        city: 'El Tigre',
        status: 'pending',
        lat: 8.8875,
        lng: -64.2455,
        sectors: [
          { slug: 'av-miranda-tigre', name: 'Av. Francisco de Miranda / San Remo', short: 'El Tigre', lat: 8.8892, lng: -64.2485, sectorAnchor: { name: 'C.C. San Remo Mall El Tigre', type: 'MALL', address: 'Av. Francisco de Miranda, El Tigre' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 9. BOLÍVAR
  // =========================================================================
  {
    id: 'state-bolivar',
    slug: 'bolivar',
    name: 'Bolívar',
    displayCity: 'Puerto Ordaz / Ciudad Guayana',
    subdomain: 'enbolivar.esmasbarato.com',
    status: 'active',
    lat: 8.2965,
    lng: -62.7355,
    sortOrder: 90,
    zones: [
      {
        id: 'zone-puerto-ordaz',
        slug: 'puerto-ordaz',
        domain: 'enpuertoordaz.esmasbarato.com',
        name: 'enPuertoOrdaz',
        shortName: 'Puerto Ordaz',
        city: 'Ciudad Guayana',
        status: 'active',
        lat: 8.2968,
        lng: -62.7312,
        sectors: [
          { slug: 'alta-vista-pzo', name: 'Alta Vista / Orinokia Mall', short: 'Alta Vista PZO', lat: 8.2975, lng: -62.7295, sectorAnchor: { name: 'Orinokia Mall Puerto Ordaz', type: 'MALL', address: 'Av. Guayana, Alta Vista, Puerto Ordaz' } },
          { slug: 'unare', name: 'Unare II / Av. Atlántico', short: 'Unare', lat: 8.2768, lng: -62.7685, sectorAnchor: { name: 'Zona Comercial Unare II', type: 'LANDMARK', address: 'Av. Paseo Caroní con Av. Atlántico, Puerto Ordaz' } },
          { slug: 'san-felix', name: 'Centro de San Félix / El Roble', short: 'San Félix', lat: 8.3585, lng: -62.6562, sectorAnchor: { name: 'Redoma El Dorado / Centro San Félix', type: 'PLAZA', address: 'Av. Guayana, San Félix' } },
        ],
      },
      {
        id: 'zone-ciudad-bolivar',
        slug: 'ciudad-bolivar',
        domain: 'enciudadbolivar.esmasbarato.com',
        name: 'enCiudadBolivar',
        shortName: 'Ciudad Bolívar',
        city: 'Ciudad Bolívar',
        status: 'pending',
        lat: 8.1222,
        lng: -63.5498,
        sectors: [
          { slug: 'paseo-meneses', name: 'Paseo Meneses / Paseo Orinoco', short: 'Paseo Meneses', lat: 8.1285, lng: -63.5462, sectorAnchor: { name: 'Mirador Angostura / Paseo Orinoco', type: 'PLAZA', address: 'Paseo Orinoco, Ciudad Bolívar' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 10. NUEVA ESPARTA (MARGARITA)
  // =========================================================================
  {
    id: 'state-nueva-esparta',
    slug: 'nueva-esparta',
    name: 'Nueva Esparta',
    displayCity: 'Isla de Margarita',
    subdomain: 'ennuevaesparta.esmasbarato.com',
    altDomains: ['enmargarita.esmasbarato.com'],
    status: 'active',
    lat: 10.9971,
    lng: -63.8613,
    sortOrder: 100,
    zones: [
      {
        id: 'zone-margarita',
        slug: 'porlamar',
        domain: 'enporlamar.esmasbarato.com',
        name: 'enPorlamar',
        shortName: 'Porlamar / Pampatar',
        city: 'Porlamar / Pampatar',
        status: 'active',
        lat: 10.9785,
        lng: -63.8352,
        sectors: [
          { slug: 'pampatar-sambil', name: 'Pampatar / Jorge Coll / Sambil', short: 'Pampatar', lat: 10.9968, lng: -63.8135, sectorAnchor: { name: 'Centro Sambil Margarita', type: 'MALL', address: 'Av. Jóvito Villalba, Pampatar' } },
          { slug: 'cuatro-de-mayo', name: 'Av. 4 de Mayo / Santiago Mariño', short: 'Porlamar', lat: 10.9612, lng: -63.8482, sectorAnchor: { name: 'Bulevar Av. Santiago Mariño / 4 de Mayo', type: 'PLAZA', address: 'Av. 4 de Mayo, Porlamar' } },
          { slug: 'juan-griego', name: 'Juan Griego Centro', short: 'Juan Griego', lat: 11.0815, lng: -63.9655, sectorAnchor: { name: 'Bahía y Bulevar Comercial de Juan Griego', type: 'PLAZA', address: 'Calle La Marina, Juan Griego' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 11. TÁCHIRA
  // =========================================================================
  {
    id: 'state-tachira',
    slug: 'tachira',
    name: 'Táchira',
    displayCity: 'San Cristóbal',
    subdomain: 'entachira.esmasbarato.com',
    status: 'active',
    lat: 7.7669,
    lng: -72.2250,
    sortOrder: 110,
    zones: [
      {
        id: 'zone-san-cristobal',
        slug: 'san-cristobal',
        domain: 'ensancristobal.esmasbarato.com',
        name: 'enSanCristobal',
        shortName: 'San Cristóbal',
        city: 'San Cristóbal',
        status: 'active',
        lat: 7.7682,
        lng: -72.2225,
        sectors: [
          { slug: 'barrio-obrero', name: 'Barrio Obrero / Plaza Los Mangos', short: 'Barrio Obrero', lat: 7.7715, lng: -72.2168, sectorAnchor: { name: 'Plaza Los Mangos de Barrio Obrero', type: 'PLAZA', address: 'Carrera 22 con Calle 11, Barrio Obrero, San Cristóbal' } },
          { slug: 'la-concordia-sambil', name: 'La Concordia / Sambil San Cristóbal', short: 'La Concordia', lat: 7.7568, lng: -72.2315, sectorAnchor: { name: 'Centro Sambil San Cristóbal', type: 'MALL', address: 'Autopista San Cristóbal - La Fría, Táchira' } },
          { slug: 'septima-avenida-sc', name: 'Séptima Avenida / Centro SC', short: 'Centro SC', lat: 7.7665, lng: -72.2288, sectorAnchor: { name: 'Plaza Bolívar / Séptima Avenida', type: 'PLAZA', address: '7ma Avenida, Centro de San Cristóbal' } },
        ],
      },
      {
        id: 'zone-frontera-tachira',
        slug: 'san-antonio-tachira',
        domain: 'ensanantoniotachira.esmasbarato.com',
        name: 'enSanAntonio',
        shortName: 'San Antonio / Táriba',
        city: 'San Antonio del Táchira',
        status: 'pending',
        lat: 7.8145,
        lng: -72.4430,
        sectors: [
          { slug: 'av-venezuela-frontera', name: 'Av. Venezuela / Aduana Principal', short: 'San Antonio', lat: 7.8162, lng: -72.4452, sectorAnchor: { name: 'Av. Venezuela de San Antonio del Táchira', type: 'LANDMARK', address: 'Corredor Comercial Fronterizo, San Antonio' } },
          { slug: 'tariba-centro', name: 'Basílica y Centro de Táriba', short: 'Táriba', lat: 7.8188, lng: -72.2242, sectorAnchor: { name: 'Basílica de Nuestra Señora de la Consolación', type: 'PLAZA', address: 'Carrera 5, Táriba' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 12. MÉRIDA
  // =========================================================================
  {
    id: 'state-merida',
    slug: 'merida',
    name: 'Mérida',
    displayCity: 'Mérida',
    subdomain: 'enmerida.esmasbarato.com',
    status: 'active',
    lat: 8.5897,
    lng: -71.1561,
    sortOrder: 120,
    zones: [
      {
        id: 'zone-merida-ciudad',
        slug: 'merida-ciudad',
        domain: 'enmeridaciudad.esmasbarato.com',
        name: 'enMerida',
        shortName: 'Mérida / Ejido',
        city: 'Mérida',
        status: 'active',
        lat: 8.5897,
        lng: -71.1561,
        sectors: [
          { slug: 'las-americas-merida', name: 'Av. Las Américas / Rodeo Plaza', short: 'Las Américas', lat: 8.5795, lng: -71.1682, sectorAnchor: { name: 'C.C. Rodeo Plaza / Mercado Principal de Mérida', type: 'MALL', address: 'Av. Las Américas, Mérida' } },
          { slug: 'centro-merida', name: 'Plaza Bolívar / Teleférico Mukumbarí', short: 'Centro Mérida', lat: 8.5978, lng: -71.1442, sectorAnchor: { name: 'Estación Barinitas Teleférico Mukumbarí', type: 'PLAZA', address: 'Plaza Las Heroínas, Mérida' } },
          { slug: 'ejido-merida', name: 'Ejido / Av. Centenario', short: 'Ejido', lat: 8.5465, lng: -71.2408, sectorAnchor: { name: 'C.C. Centenario de Ejido', type: 'MALL', address: 'Av. Centenario, Ejido' } },
        ],
      },
      {
        id: 'zone-el-vigia',
        slug: 'el-vigia',
        domain: 'enelvigia.esmasbarato.com',
        name: 'enElVigia',
        shortName: 'El Vigía',
        city: 'El Vigía',
        status: 'pending',
        lat: 8.6185,
        lng: -71.6528,
        sectors: [
          { slug: 'av-bolivar-vigia', name: 'Av. Bolívar / Junior Mall El Vigía', short: 'El Vigía', lat: 8.6192, lng: -71.6512, sectorAnchor: { name: 'Junior Mall El Vigía', type: 'MALL', address: 'Av. Don Pepe Rojas / Av. Bolívar, El Vigía' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 13. MONAGAS
  // =========================================================================
  {
    id: 'state-monagas',
    slug: 'monagas',
    name: 'Monagas',
    displayCity: 'Maturín',
    subdomain: 'enmonagas.esmasbarato.com',
    status: 'active',
    lat: 9.7457,
    lng: -63.1832,
    sortOrder: 130,
    zones: [
      {
        id: 'zone-maturin',
        slug: 'maturin',
        domain: 'enmaturin.esmasbarato.com',
        name: 'enMaturin',
        shortName: 'Maturín',
        city: 'Maturín',
        status: 'active',
        lat: 9.7457,
        lng: -63.1832,
        sectors: [
          { slug: 'tipuro', name: 'Tipuro / Palma Real / Monagas Plaza', short: 'Tipuro', lat: 9.7842, lng: -63.1685, sectorAnchor: { name: 'C.C. Monagas Plaza', type: 'MALL', address: 'Av. Alirio Ugarte Pelayo, Tipuro, Maturín' } },
          { slug: 'centro-maturin', name: 'Av. Bolívar / Av. Bicentenario', short: 'Centro Maturín', lat: 9.7462, lng: -63.1815, sectorAnchor: { name: 'Catedral de Maturín / Av. Bolívar', type: 'PLAZA', address: 'Av. Bolívar de Maturín' } },
          { slug: 'la-floresta-maturin', name: 'La Floresta / Juanico', short: 'Juanico', lat: 9.7365, lng: -63.1695, sectorAnchor: { name: 'C.C. Petroriente / Paseo Aeróbico Juanico', type: 'MALL', address: 'Sector Juanico, Maturín' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 14. FALCÓN
  // =========================================================================
  {
    id: 'state-falcon',
    slug: 'falcon',
    name: 'Falcón',
    displayCity: 'Punto Fijo / Coro',
    subdomain: 'enfalcon.esmasbarato.com',
    status: 'active',
    lat: 11.6955,
    lng: -70.1995,
    sortOrder: 140,
    zones: [
      {
        id: 'zone-punto-fijo',
        slug: 'punto-fijo',
        domain: 'enpuntofijo.esmasbarato.com',
        name: 'enPuntoFijo',
        shortName: 'Punto Fijo',
        city: 'Punto Fijo',
        status: 'active',
        lat: 11.6955,
        lng: -70.1995,
        sectors: [
          { slug: 'centro-punto-fijo', name: 'Zona Libre / Sambil Paraguaná', short: 'Paraguaná', lat: 11.7082, lng: -70.1845, sectorAnchor: { name: 'Centro Sambil Paraguaná', type: 'MALL', address: 'Av. Intercomunal Alí Primera, Punto Fijo' } },
          { slug: 'puerta-maraven', name: 'Puerta Maraven / Av. Ollarvides', short: 'Puerta Maraven', lat: 11.6625, lng: -70.1955, sectorAnchor: { name: 'C.C. Las Virtudes', type: 'MALL', address: 'Urb. Puerta Maraven, Punto Fijo' } },
        ],
      },
      {
        id: 'zone-coro',
        slug: 'coro',
        domain: 'encoro.esmasbarato.com',
        name: 'enCoro',
        shortName: 'Coro',
        city: 'Santa Ana de Coro',
        status: 'pending',
        lat: 11.4045,
        lng: -69.6734,
        sectors: [
          { slug: 'manaure-coro', name: 'Av. Manaure / Independencia Coro', short: 'Av. Manaure', lat: 11.4068, lng: -69.6712, sectorAnchor: { name: 'C.C. Costa Azul / Av. Manaure', type: 'MALL', address: 'Av. Manaure, Santa Ana de Coro' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 15. PORTUGUESA
  // =========================================================================
  {
    id: 'state-portuguesa',
    slug: 'portuguesa',
    name: 'Portuguesa',
    displayCity: 'Acarigua - Araure',
    subdomain: 'enportuguesa.esmasbarato.com',
    status: 'active',
    lat: 9.5597,
    lng: -69.2017,
    sortOrder: 150,
    zones: [
      {
        id: 'zone-acarigua',
        slug: 'acarigua',
        domain: 'enacarigua.esmasbarato.com',
        name: 'enAcarigua',
        shortName: 'Acarigua-Araure',
        city: 'Acarigua / Araure',
        status: 'active',
        lat: 9.5597,
        lng: -69.2017,
        sectors: [
          { slug: 'llano-mall-acarigua', name: 'Av. Libertador / Llano Mall', short: 'Acarigua Centro', lat: 9.5568, lng: -69.2028, sectorAnchor: { name: 'Llano Mall Ciudad Comercial', type: 'MALL', address: 'Av. Páez con Av. Libertador, Acarigua' } },
          { slug: 'araure-las-villas', name: 'Araure / Av. Las Lágrimas', short: 'Araure', lat: 9.5752, lng: -69.2145, sectorAnchor: { name: 'C.C. Buenaventura Araure', type: 'MALL', address: 'Av. Las Lágrimas, Araure' } },
        ],
      },
      {
        id: 'zone-guanare',
        slug: 'guanare',
        domain: 'enguanare.esmasbarato.com',
        name: 'enGuanare',
        shortName: 'Guanare',
        city: 'Guanare',
        status: 'pending',
        lat: 9.0418,
        lng: -69.7422,
        sectors: [
          { slug: 'centro-guanare', name: 'Carrera Quinta / Plaza Bolívar Guanare', short: 'Guanare Centro', lat: 9.0432, lng: -69.7445, sectorAnchor: { name: 'Basílica Catedral de Guanare', type: 'PLAZA', address: 'Carrera 5ta, Guanare' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 16. BARINAS
  // =========================================================================
  {
    id: 'state-barinas',
    slug: 'barinas',
    name: 'Barinas',
    displayCity: 'Barinas',
    subdomain: 'enbarinas.esmasbarato.com',
    status: 'active',
    lat: 8.6226,
    lng: -70.2075,
    sortOrder: 160,
    zones: [
      {
        id: 'zone-barinas-ciudad',
        slug: 'barinas-ciudad',
        domain: 'enbarinasciudad.esmasbarato.com',
        name: 'enBarinas',
        shortName: 'Barinas',
        city: 'Barinas',
        status: 'active',
        lat: 8.6226,
        lng: -70.2075,
        sectors: [
          { slug: 'alto-barinas', name: 'Alto Barinas / Cima', short: 'Alto Barinas', lat: 8.6048, lng: -70.2365, sectorAnchor: { name: 'C.C. Cima Barinas / El Dorado', type: 'MALL', address: 'Av. Andrés Varela, Alto Barinas' } },
          { slug: 'av-23-enero-barinas', name: 'Av. 23 de Enero / Centro Barinas', short: '23 de Enero', lat: 8.6245, lng: -70.2085, sectorAnchor: { name: 'C.C. Forum / Av. 23 de Enero', type: 'MALL', address: 'Av. 23 de Enero, Barinas' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 17. SUCRE
  // =========================================================================
  {
    id: 'state-sucre',
    slug: 'sucre',
    name: 'Sucre',
    displayCity: 'Cumaná / Carúpano',
    subdomain: 'ensucre.esmasbarato.com',
    status: 'active',
    lat: 10.4539,
    lng: -64.1825,
    sortOrder: 170,
    zones: [
      {
        id: 'zone-cumana',
        slug: 'cumana',
        domain: 'encumana.esmasbarato.com',
        name: 'enCumana',
        shortName: 'Cumaná',
        city: 'Cumaná',
        status: 'active',
        lat: 10.4539,
        lng: -64.1825,
        sectors: [
          { slug: 'bermudez-cumana', name: 'Av. Bermúdez / Marina Plaza', short: 'Cumaná Centro', lat: 10.4612, lng: -64.1812, sectorAnchor: { name: 'C.C. Marina Plaza Cumaná', type: 'MALL', address: 'Av. Perimetral / Calle Mariño, Cumaná' } },
          { slug: 'carupano-centro', name: 'Calle Independencia Carúpano', short: 'Carúpano', lat: 10.6678, lng: -63.2585, sectorAnchor: { name: 'Bulevar Comercial Calle Independencia', type: 'PLAZA', address: 'Centro de Carúpano, Sucre' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 18. TRUJILLO
  // =========================================================================
  {
    id: 'state-trujillo',
    slug: 'trujillo',
    name: 'Trujillo',
    displayCity: 'Valera',
    subdomain: 'entrujillo.esmasbarato.com',
    status: 'active',
    lat: 9.3178,
    lng: -70.6036,
    sortOrder: 180,
    zones: [
      {
        id: 'zone-valera',
        slug: 'valera',
        domain: 'envalera.esmasbarato.com',
        name: 'enValera',
        shortName: 'Valera / Trujillo',
        city: 'Valera',
        status: 'active',
        lat: 9.3178,
        lng: -70.6036,
        sectors: [
          { slug: 'av-bolivar-valera', name: 'Av. Bolívar de Valera / Las Acacias', short: 'Valera Centro', lat: 9.3168, lng: -70.6042, sectorAnchor: { name: 'C.C. Plaza Valera / Av. Bolívar', type: 'MALL', address: 'Av. Bolívar con Calle 10, Valera' } },
          { slug: 'trujillo-capital', name: 'Casco Central de Trujillo', short: 'Trujillo Cap.', lat: 9.3662, lng: -70.4365, sectorAnchor: { name: 'Plaza Bolívar de Trujillo', type: 'PLAZA', address: 'Av. Independencia, Trujillo' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 19. YARACUY
  // =========================================================================
  {
    id: 'state-yaracuy',
    slug: 'yaracuy',
    name: 'Yaracuy',
    displayCity: 'San Felipe',
    subdomain: 'enyaracuy.esmasbarato.com',
    status: 'active',
    lat: 10.3398,
    lng: -68.7425,
    sortOrder: 190,
    zones: [
      {
        id: 'zone-san-felipe',
        slug: 'san-felipe',
        domain: 'ensanfelipe.esmasbarato.com',
        name: 'enSanFelipe',
        shortName: 'San Felipe',
        city: 'San Felipe',
        status: 'active',
        lat: 10.3398,
        lng: -68.7425,
        sectors: [
          { slug: 'independencia-sf', name: 'Av. Libertador / Independencia', short: 'San Felipe', lat: 10.3385, lng: -68.7442, sectorAnchor: { name: 'Quinta Avenida / Av. Libertador San Felipe', type: 'PLAZA', address: 'Centro Comercial de San Felipe, Yaracuy' } },
          { slug: 'yaritagua', name: 'Centro Comercial de Yaritagua', short: 'Yaritagua', lat: 10.0802, lng: -69.1262, sectorAnchor: { name: 'Plaza Bolívar de Yaritagua', type: 'PLAZA', address: 'Carrera 7, Yaritagua' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 20. GUÁRICO
  // =========================================================================
  {
    id: 'state-guarico',
    slug: 'guarico',
    name: 'Guárico',
    displayCity: 'San Juan / Valle de la Pascua',
    subdomain: 'enguarico.esmasbarato.com',
    status: 'active',
    lat: 9.9115,
    lng: -67.3538,
    sortOrder: 200,
    zones: [
      {
        id: 'zone-san-juan-morros',
        slug: 'san-juan-morros',
        domain: 'ensanjuandelosmorros.esmasbarato.com',
        name: 'enSanJuan',
        shortName: 'San Juan / Guárico',
        city: 'San Juan de los Morros',
        status: 'active',
        lat: 9.9115,
        lng: -67.3538,
        sectors: [
          { slug: 'bolivar-san-juan', name: 'Av. Bolívar San Juan de los Morros', short: 'San Juan', lat: 9.9118, lng: -67.3542, sectorAnchor: { name: 'Monumento San Juanote / Plaza Los Morros', type: 'PLAZA', address: 'Av. Bolívar, San Juan de los Morros' } },
          { slug: 'valle-la-pascua', name: 'Centro Valle de la Pascua', short: 'Valle Pascua', lat: 9.2155, lng: -66.0078, sectorAnchor: { name: 'C.C. Hiper Galerías Valle de la Pascua', type: 'MALL', address: 'Av. Rómulo Gallegos, Valle de la Pascua' } },
          { slug: 'calabozo-centro', name: 'Casco Comercial de Calabozo', short: 'Calabozo', lat: 8.9242, lng: -67.4292, sectorAnchor: { name: 'Catedral y Plaza Bolívar de Calabozo', type: 'PLAZA', address: 'Carrera 12, Calabozo' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 21. COJEDES
  // =========================================================================
  {
    id: 'state-cojedes',
    slug: 'cojedes',
    name: 'Cojedes',
    displayCity: 'San Carlos / Tinaquillo',
    subdomain: 'encojedes.esmasbarato.com',
    status: 'active',
    lat: 9.6612,
    lng: -68.5827,
    sortOrder: 210,
    zones: [
      {
        id: 'zone-san-carlos',
        slug: 'san-carlos',
        domain: 'ensancarlos.esmasbarato.com',
        name: 'enSanCarlos',
        shortName: 'San Carlos',
        city: 'San Carlos',
        status: 'active',
        lat: 9.6612,
        lng: -68.5827,
        sectors: [
          { slug: 'bolivar-san-carlos', name: 'Av. Bolívar de San Carlos', short: 'San Carlos', lat: 9.6625, lng: -68.5842, sectorAnchor: { name: 'Redoma El Mango / Av. Bolívar San Carlos', type: 'PLAZA', address: 'Av. Bolívar, San Carlos, Cojedes' } },
          { slug: 'tinaquillo-centro', name: 'Av. Miranda de Tinaquillo', short: 'Tinaquillo', lat: 9.9188, lng: -68.3048, sectorAnchor: { name: 'Arco de Taguanes / Centro Tinaquillo', type: 'PLAZA', address: 'Av. Miranda, Tinaquillo' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 22. APURE
  // =========================================================================
  {
    id: 'state-apure',
    slug: 'apure',
    name: 'Apure',
    displayCity: 'San Fernando de Apure',
    subdomain: 'enapure.esmasbarato.com',
    status: 'active',
    lat: 7.8878,
    lng: -67.4724,
    sortOrder: 220,
    zones: [
      {
        id: 'zone-san-fernando',
        slug: 'san-fernando',
        domain: 'ensanfernando.esmasbarato.com',
        name: 'enSanFernando',
        shortName: 'San Fernando',
        city: 'San Fernando de Apure',
        status: 'active',
        lat: 7.8878,
        lng: -67.4724,
        sectors: [
          { slug: 'paseo-libertador-sf', name: 'Paseo Libertador / Av. Carabobo', short: 'San Fernando', lat: 7.8892, lng: -67.4718, sectorAnchor: { name: 'Monumento a San Fernando / Paseo Libertador', type: 'PLAZA', address: 'Paseo Libertador, San Fernando de Apure' } },
          { slug: 'biruaca', name: 'Corredor Comercial Biruaca', short: 'Biruaca', lat: 7.8448, lng: -67.5168, sectorAnchor: { name: 'Redoma de Biruaca', type: 'LANDMARK', address: 'Troncal 2, Biruaca, Apure' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 23. DELTA AMACURO
  // =========================================================================
  {
    id: 'state-delta-amacuro',
    slug: 'delta-amacuro',
    name: 'Delta Amacuro',
    displayCity: 'Tucupita',
    subdomain: 'endeltaamacuro.esmasbarato.com',
    status: 'active',
    lat: 9.0580,
    lng: -62.0500,
    sortOrder: 230,
    zones: [
      {
        id: 'zone-tucupita',
        slug: 'tucupita',
        domain: 'entucupita.esmasbarato.com',
        name: 'enTucupita',
        shortName: 'Tucupita',
        city: 'Tucupita',
        status: 'active',
        lat: 9.0580,
        lng: -62.0500,
        sectors: [
          { slug: 'paseo-manamo', name: 'Paseo Manamo / Centro Tucupita', short: 'Tucupita', lat: 9.0588, lng: -62.0512, sectorAnchor: { name: 'Catedral Divina Pastora / Paseo Manamo', type: 'PLAZA', address: 'Calle Centurión con Paseo Manamo, Tucupita' } },
        ],
      },
    ],
  },

  // =========================================================================
  // 24. AMAZONAS
  // =========================================================================
  {
    id: 'state-amazonas',
    slug: 'amazonas',
    name: 'Amazonas',
    displayCity: 'Puerto Ayacucho',
    subdomain: 'enamazonas.esmasbarato.com',
    status: 'active',
    lat: 5.6639,
    lng: -67.6236,
    sortOrder: 240,
    zones: [
      {
        id: 'zone-puerto-ayacucho',
        slug: 'puerto-ayacucho',
        domain: 'enpuertoayacucho.esmasbarato.com',
        name: 'enPuertoAyacucho',
        shortName: 'Puerto Ayacucho',
        city: 'Puerto Ayacucho',
        status: 'active',
        lat: 5.6639,
        lng: -67.6236,
        sectors: [
          { slug: 'av-orinoco-ayacucho', name: 'Av. Orinoco / Av. 23 de Enero', short: 'Pto. Ayacucho', lat: 5.6645, lng: -67.6248, sectorAnchor: { name: 'Mercado Indígena / Plaza Bolívar Puerto Ayacucho', type: 'PLAZA', address: 'Av. Orinoco, Puerto Ayacucho' } },
        ],
      },
    ],
  },
];

function sqlStr(val: string | null | undefined): string {
  if (val === null || val === undefined) return 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

function sqlTextArr(arr: string[] | undefined): string {
  if (!arr || arr.length === 0) return `'{}'::text[]`;
  return `ARRAY[${arr.map((x) => sqlStr(x)).join(', ')}]::text[]`;
}

function sqlJson(val: unknown): string {
  return `${sqlStr(JSON.stringify(val))}::jsonb`;
}

const sqlLines: string[] = [
  '-- Fecha y hora: 2026-12-01 23:41:00-04:00 (America/Caracas)',
  '-- Semilla Geográfica Nacional de Venezuela (24 Entidades Federales)',
  '-- Pobla: geo_states -> zones -> geo_sectors -> geo_blocks -> geo_anchors (nivel Sector y nivel Bloque)',
  '',
  'BEGIN;',
  '',
  '-- Asegurar lectura pública de bloques para selectores y mapas en cliente/admin',
  'DROP POLICY IF EXISTS geo_blocks_public_read ON public.geo_blocks;',
  'CREATE POLICY geo_blocks_public_read ON public.geo_blocks FOR SELECT USING (true);',
  '',
];

let statesCount = 0;
let zonesCount = 0;
let sectorsCount = 0;
let blocksCount = 0;
let sectorAnchorsCount = 0;
let blockAnchorsCount = 0;

const usedZoneSlugs = new Set<string>();
const usedZoneAnchorNames = new Set<string>();

for (const st of VENEZUELA_GEO_TREE) {
  statesCount++;
  sqlLines.push(`INSERT INTO public.geo_states (
  id, slug, name, display_city, subdomain, alt_domains, status, center_lat, center_lng, sort_order
) VALUES (
  ${sqlStr(st.id)}, ${sqlStr(st.slug)}, ${sqlStr(st.name)}, ${sqlStr(st.displayCity)},
  ${sqlStr(st.subdomain)}, ${sqlTextArr(st.altDomains)}, ${sqlStr(st.status)},
  ${st.lat}, ${st.lng}, ${st.sortOrder}
) ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  display_city = EXCLUDED.display_city,
  subdomain = EXCLUDED.subdomain,
  alt_domains = EXCLUDED.alt_domains,
  status = EXCLUDED.status,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  sort_order = EXCLUDED.sort_order,
  updated_at = NOW();`);

  for (const zn of st.zones) {
    if (usedZoneSlugs.has(zn.slug)) {
      throw new Error(`Slug de zona duplicado: ${zn.slug}`);
    }
    usedZoneSlugs.add(zn.slug);
    zonesCount++;

    const zBounds = makeBounds(zn.lat, zn.lng, zn.spanDeg ?? 0.035);
    const zoneSectorsSummary = zn.sectors.map((s) => ({
      id: s.slug,
      label: s.name,
      shortLabel: s.short ?? s.name,
    }));

    sqlLines.push(`INSERT INTO public.zones (
  id, state_id, slug, domain, alt_domains, name, short_name, city, state,
  logo_url, badge_count_label, status, is_state_active, sectors, center_lat, center_lng, bounds, payment_info
) VALUES (
  ${sqlStr(zn.id)}, ${sqlStr(st.id)}, ${sqlStr(zn.slug)}, ${sqlStr(zn.domain)}, ${sqlTextArr(zn.altDomains)},
  ${sqlStr(zn.name)}, ${sqlStr(zn.shortName)}, ${sqlStr(zn.city)}, ${sqlStr(st.name)},
  ${sqlStr(zn.logoUrl ?? null)}, '+100', ${sqlStr(zn.status)}, ${st.status === 'active' ? 'TRUE' : 'FALSE'},
  ${sqlJson(zoneSectorsSummary)}, ${zn.lat}, ${zn.lng}, ${sqlJson(zBounds)}, ${sqlJson(DEFAULT_PAYMENT_INFO)}
) ON CONFLICT (id) DO UPDATE SET
  state_id = EXCLUDED.state_id,
  slug = EXCLUDED.slug,
  domain = EXCLUDED.domain,
  alt_domains = EXCLUDED.alt_domains,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  logo_url = COALESCE(EXCLUDED.logo_url, public.zones.logo_url),
  status = EXCLUDED.status,
  is_state_active = EXCLUDED.is_state_active,
  sectors = EXCLUDED.sectors,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  updated_at = NOW();`);

    for (const sec of zn.sectors) {
      sectorsCount++;
      const sectorId = `sec-${zn.slug}-${sec.slug}`;
      const sBounds = makeBounds(sec.lat, sec.lng, 0.0065);

      sqlLines.push(`INSERT INTO public.geo_sectors (
  id, zone_id, slug, name, short_label, center_lat, center_lng, bounds, geom, is_active
) VALUES (
  ${sqlStr(sectorId)}, ${sqlStr(zn.id)}, ${sqlStr(sec.slug)}, ${sqlStr(sec.name)},
  ${sqlStr(sec.short ?? sec.name)}, ${sec.lat}, ${sec.lng}, ${sqlJson(sBounds)},
  ST_MakeEnvelope(${sBounds.west}, ${sBounds.south}, ${sBounds.east}, ${sBounds.north}, 4326), TRUE
) ON CONFLICT (zone_id, slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_label = EXCLUDED.short_label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom,
  is_active = TRUE;`);

      // 1) Anclas de referencia a nivel de SECTOR (block_id = NULL)
      const secAnchors = [
        {
          name: sec.sectorAnchor.name.trim(),
          type: sec.sectorAnchor.type,
          address: sec.sectorAnchor.address,
          lat: Number((sec.lat + (sec.sectorAnchor.dLat ?? 0)).toFixed(6)),
          lng: Number((sec.lng + (sec.sectorAnchor.dLng ?? 0)).toFixed(6)),
        },
        ...(sec.extraAnchors ?? []).map((ea) => ({
          name: ea.name.trim(),
          type: ea.type,
          address: ea.address,
          lat: Number((sec.lat + ea.dLat).toFixed(6)),
          lng: Number((sec.lng + ea.dLng).toFixed(6)),
        })),
      ];

      for (const sa of secAnchors) {
        const uniqueKey = `${zn.id}::${sa.name.toLowerCase()}`;
        if (usedZoneAnchorNames.has(uniqueKey)) continue;
        usedZoneAnchorNames.add(uniqueKey);
        sectorAnchorsCount++;
        const anchorUuid = deterministicUuid(`sector-anchor:${zn.id}:${sa.name}`);

        sqlLines.push(`INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  ${sqlStr(anchorUuid)}, ${sqlStr(zn.id)},
  (SELECT id FROM public.geo_sectors WHERE zone_id = ${sqlStr(zn.id)} AND slug = ${sqlStr(sec.slug)} LIMIT 1),
  NULL, ${sqlStr(sec.slug)}, ${sqlStr(sa.name)}, ${sqlStr(sa.type)}, ${sqlStr(sa.address)},
  ${sa.lat}, ${sa.lng}, ST_SetSRID(ST_MakePoint(${sa.lng}, ${sa.lat}), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  sector_slug = EXCLUDED.sector_slug,
  anchor_type = EXCLUDED.anchor_type,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;`);
      }

      // 2) Bloques / Cuadras de 200m del sector + Lugar de referencia propio por cada Bloque
      const prefix = makeCodePrefix(sec.slug);
      const blockDefs =
        sec.blocks && sec.blocks.length > 0
          ? sec.blocks
          : [
              {
                code: `${prefix}-C01`,
                label: `Casco Central / Eje Principal ${sec.short ?? sec.name}`,
                dLat: 0.0,
                dLng: 0.0,
                refName: `Punto Central ${sec.name} (${prefix}-C01)`,
                refAddress: `Frente a ${sec.sectorAnchor.name}, ${zn.city}`,
              },
              {
                code: `${prefix}-C02`,
                label: `Corredor Comercial Norte ${sec.short ?? sec.name}`,
                dLat: 0.0016,
                dLng: 0.0012,
                refName: `Esquina Comercial Norte ${sec.name} (${prefix}-C02)`,
                refAddress: `A 200m al norte de ${sec.sectorAnchor.name}`,
              },
            ];

      for (const blk of blockDefs) {
        blocksCount++;
        const bLat = Number((sec.lat + blk.dLat).toFixed(6));
        const bLng = Number((sec.lng + blk.dLng).toFixed(6));
        const bBounds = makeBounds(bLat, bLng, 0.0009); // ~100m radio
        const blockUuid = deterministicUuid(`block:${sectorId}:${blk.code}`);

        sqlLines.push(`INSERT INTO public.geo_blocks (
  id, sector_id, zone_id, code, label, center_lat, center_lng, radius_m, bounds, geom, is_manual
) VALUES (
  ${sqlStr(blockUuid)},
  (SELECT id FROM public.geo_sectors WHERE zone_id = ${sqlStr(zn.id)} AND slug = ${sqlStr(sec.slug)} LIMIT 1),
  ${sqlStr(zn.id)}, ${sqlStr(blk.code)}, ${sqlStr(blk.label)},
  ${bLat}, ${bLng}, 100, ${sqlJson(bBounds)},
  ST_SetSRID(ST_MakePoint(${bLng}, ${bLat}), 4326), FALSE
) ON CONFLICT (sector_id, code) DO UPDATE SET
  label = EXCLUDED.label,
  center_lat = EXCLUDED.center_lat,
  center_lng = EXCLUDED.center_lng,
  radius_m = EXCLUDED.radius_m,
  bounds = EXCLUDED.bounds,
  geom = EXCLUDED.geom;`);

        // Lugar de referencia específico del bloque (block_id poblado)
        const blkAnchorKey = `${zn.id}::${blk.refName.toLowerCase()}`;
        if (!usedZoneAnchorNames.has(blkAnchorKey)) {
          usedZoneAnchorNames.add(blkAnchorKey);
          blockAnchorsCount++;
          const blkAnchorUuid = deterministicUuid(`block-anchor:${sectorId}:${blk.code}`);

          sqlLines.push(`INSERT INTO public.geo_anchors (
  id, zone_id, sector_id, block_id, sector_slug, name, anchor_type, address_short, latitude, longitude, geom, is_active
) VALUES (
  ${sqlStr(blkAnchorUuid)}, ${sqlStr(zn.id)},
  (SELECT id FROM public.geo_sectors WHERE zone_id = ${sqlStr(zn.id)} AND slug = ${sqlStr(sec.slug)} LIMIT 1),
  (SELECT b.id FROM public.geo_blocks b JOIN public.geo_sectors s ON s.id = b.sector_id WHERE s.zone_id = ${sqlStr(zn.id)} AND s.slug = ${sqlStr(sec.slug)} AND b.code = ${sqlStr(blk.code)} LIMIT 1),
  ${sqlStr(sec.slug)}, ${sqlStr(blk.refName)}, 'LANDMARK', ${sqlStr(blk.refAddress)},
  ${bLat}, ${bLng}, ST_SetSRID(ST_MakePoint(${bLng}, ${bLat}), 4326), TRUE
) ON CONFLICT (zone_id, name) DO UPDATE SET
  sector_id = EXCLUDED.sector_id,
  block_id = EXCLUDED.block_id,
  sector_slug = EXCLUDED.sector_slug,
  address_short = EXCLUDED.address_short,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  geom = EXCLUDED.geom,
  is_active = TRUE;`);
        }
      }
    }
  }
}

// Eliminar zona legacy duplicada 'zone-la-guaira' si no tiene negocios atados (consolidada en zone-maiquetia / zone-catia-la-mar / zone-caraballeda)
sqlLines.push(`
DELETE FROM public.geo_blocks
WHERE code IN ('PB-R01-C01', 'PB-R01-C02', 'PS-R01-C01', 'BC-R01-C01')
  AND raw_count = 0;

DELETE FROM public.zones
WHERE id = 'zone-la-guaira'
  AND NOT EXISTS (SELECT 1 FROM public.businesses WHERE zone_id = 'zone-la-guaira');

COMMIT;
NOTIFY pgrst, 'reload schema';
`);

const outDir = path.resolve('supabase/seeds');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, '20261201234100_venezuela_geo_tree_seed.sql');
fs.writeFileSync(outFile, sqlLines.join('\n'), 'utf8');

console.log(
  `Semilla geográfica nacional generada en ${outFile}:\n` +
    `  - Estados:            ${statesCount}\n` +
    `  - Zonas:              ${zonesCount}\n` +
    `  - Sectores:           ${sectorsCount}\n` +
    `  - Bloques (200m):     ${blocksCount}\n` +
    `  - Anclas de Sector:   ${sectorAnchorsCount}\n` +
    `  - Anclas de Bloque:   ${blockAnchorsCount}\n` +
    `  - Total Referencias:  ${sectorAnchorsCount + blockAnchorsCount}`,
);
