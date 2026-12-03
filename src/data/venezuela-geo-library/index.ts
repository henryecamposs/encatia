// Fecha y hora: 2026-12-02 09:39:30-04:00 (America/Caracas)
import { stripAccentsLower } from '@/domain/geo-scanner';
import type {
  GeoAnchor,
  GeoAnchorFilters,
  GeoBlock,
  GeoSector,
  GeoState,
  PreloadGeoLibrarySelection,
  ZoneConfig,
} from '@/domain/types';

export interface VenezuelaGeoLibraryData {
  version: string;
  generated_at: string;
  counts: {
    states: number;
    zones: number;
    sectors: number;
    blocks: number;
    anchors: number;
  };
  states: GeoState[];
  zones: ZoneConfig[];
  sectors: GeoSector[];
  blocks: GeoBlock[];
  anchors: GeoAnchor[];
}

let cachedLibrary: VenezuelaGeoLibraryData | null = null;

/**
 * Carga bajo demanda (code-splitting) la Biblioteca Geográfica Nacional de Venezuela (24 entidades,
 * zonas populares, sectores, cuadras comerciales y puntos de referencia multinivel).
 */
export async function loadVenezuelaGeoLibrary(): Promise<VenezuelaGeoLibraryData> {
  if (cachedLibrary) return cachedLibrary;
  const mod = await import('./venezuela-library.json');
  cachedLibrary = (mod.default ?? mod) as unknown as VenezuelaGeoLibraryData;
  return cachedLibrary;
}

export function makeAnchorSlug(name: string, zoneSlugOrId = 've', fallbackId = ''): string {
  const cleanZone = zoneSlugOrId.replace(/^zone-/, '');
  const base = stripAccentsLower(`${name}-${cleanZone}`)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (base) return base;
  return `referencia-${fallbackId.slice(0, 6) || 'local'}`;
}

/**
 * Filtra puntos de referencia de forma combinada por Estado, Zona, Sector, Cuadra (Bloque),
 * Tipo de Referencia (METRO, PLAZA, MALL, HOSPITAL, BANK, etc.) y consulta libre.
 */
export function filterGeoAnchorsMultilevel(
  anchors: GeoAnchor[],
  filters?: GeoAnchorFilters,
  zones?: ZoneConfig[],
): GeoAnchor[] {
  if (!filters) return anchors;
  const zoneStateMap = zones
    ? new Map(zones.map((z) => [z.id, z.state_id ?? 'state-distrito-capital']))
    : null;

  const q = filters.query ? stripAccentsLower(filters.query.trim()) : '';

  return anchors.filter((a) => {
    if (!a.is_active) return false;

    if (filters.stateId && filters.stateId !== 'all') {
      const resolvedState = a.state_id ?? zoneStateMap?.get(a.zone_id);
      if (resolvedState !== filters.stateId) return false;
    }

    if (filters.zoneId && filters.zoneId !== 'all' && a.zone_id !== filters.zoneId) {
      return false;
    }

    if (filters.sectorId && filters.sectorId !== 'all' && a.sector_id !== filters.sectorId) {
      return false;
    }

    if (filters.blockId && filters.blockId !== 'all' && a.block_id !== filters.blockId) {
      return false;
    }

    if (filters.anchorType && filters.anchorType !== 'all' && a.anchor_type !== filters.anchorType) {
      return false;
    }

    if (q) {
      const haystack = stripAccentsLower(
        `${a.name} ${a.address_short} ${a.sector_slug ?? ''} ${(a.seo_aliases ?? []).join(' ')}`,
      );
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

/**
 * Extrae el subconjunto exacto de Estados, Zonas, Sectores, Cuadras y Puntos de Referencia
 * según el alcance elegido en el Precargador de 1 clic de /admin.
 */
export function selectGeoLibrarySlice(
  lib: VenezuelaGeoLibraryData,
  selection: PreloadGeoLibrarySelection,
): Pick<VenezuelaGeoLibraryData, 'states' | 'zones' | 'sectors' | 'blocks' | 'anchors'> {
  let states = lib.states;
  let zones = lib.zones;

  if (selection.scope === 'state' && selection.state_id) {
    states = lib.states.filter((s) => s.id === selection.state_id);
    zones = lib.zones.filter((z) => z.state_id === selection.state_id);
  } else if (selection.scope === 'zone' && selection.zone_id) {
    zones = lib.zones.filter((z) => z.id === selection.zone_id);
    const parentStateIds = new Set(zones.map((z) => z.state_id).filter(Boolean));
    states = lib.states.filter((s) => parentStateIds.has(s.id));
  }

  const zoneIds = new Set(zones.map((z) => z.id));
  const sectors = lib.sectors.filter((sec) => zoneIds.has(sec.zone_id));
  const blocks = selection.include_blocks
    ? lib.blocks.filter((blk) => zoneIds.has(blk.zone_id))
    : [];
  const anchors = selection.include_anchors
    ? lib.anchors.filter((anc) => zoneIds.has(anc.zone_id))
    : [];

  return { states, zones, sectors, blocks, anchors };
}

function mergeByIdAndSlug<T extends { id: string; slug?: string }>(
  baseItems: T[],
  liveItems?: T[],
  slugKey?: (item: T) => string | undefined,
): T[] {
  if (!liveItems || liveItems.length === 0) return baseItems;
  const byId = new Map<string, T>();
  const slugToId = new Map<string, string>();
  const getKey = slugKey ?? ((it: T) => it.slug?.toLowerCase());

  for (const item of baseItems) {
    byId.set(item.id, item);
    const sk = getKey(item);
    if (sk) slugToId.set(sk, item.id);
  }

  for (const live of liveItems) {
    const sk = getKey(live);
    const existingIdBySlug = sk ? slugToId.get(sk) : undefined;
    const targetId = byId.has(live.id) ? live.id : (existingIdBySlug ?? live.id);
    const prev = byId.get(targetId);
    const merged = prev ? { ...prev, ...live } : live;
    if (existingIdBySlug && existingIdBySlug !== targetId) {
      byId.delete(existingIdBySlug);
    }
    byId.set(targetId, merged);
    if (sk) slugToId.set(sk, targetId);
  }

  return Array.from(byId.values());
}

/**
 * Fusiona la Biblioteca Geográfica base (JSON code-splitted) con los registros vivos
 * creados o editados dinámicamente en PostgreSQL (estados, zonas, sectores, bloques y referencias).
 */
export function mergeGeoLibraryWithLiveDb(
  base: VenezuelaGeoLibraryData,
  live: {
    states?: GeoState[];
    zones?: ZoneConfig[];
    sectors?: GeoSector[];
    blocks?: GeoBlock[];
    anchors?: GeoAnchor[];
  },
): VenezuelaGeoLibraryData {
  const states = mergeByIdAndSlug(base.states, live.states);
  const zones = mergeByIdAndSlug(base.zones, live.zones);
  const sectors = mergeByIdAndSlug(
    base.sectors,
    live.sectors,
    (s) => `${s.zone_id}::${s.slug.toLowerCase()}`,
  );
  const blocks = mergeByIdAndSlug(
    base.blocks,
    live.blocks,
    (b) => `${b.sector_id}::${b.code.toLowerCase()}`,
  );
  const anchors = mergeByIdAndSlug(
    base.anchors,
    live.anchors,
    (a) => (a.slug ? a.slug.toLowerCase() : `${a.zone_id}::${a.name.toLowerCase()}`),
  );

  return {
    ...base,
    states,
    zones,
    sectors,
    blocks,
    anchors,
    counts: {
      states: states.length,
      zones: zones.length,
      sectors: sectors.length,
      blocks: blocks.length,
      anchors: anchors.length,
    },
  };
}
