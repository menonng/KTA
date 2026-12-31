// World manifest (public/data/world.json): the game world. The playable part is ONE map in one
// metre frame (x east, z south, origin at 홍대입구): its `areas` (홍대, 신촌·아현, 명동·시청) are
// neighbourhoods of that map, loaded together and never switched between. Regions listed as
// planned are places not built yet. Design notes: docs/implementation-plan.md 3.4.2.

import { packed } from '../net';

export type RegionState = 'open' | 'next' | 'planned';

export interface Region {
  id: string;
  name: string;
  gu: string[];
  state: RegionState;
  /** Display centre (WGS84). */
  center: [number, number];
  /** Local frame origin (open regions). */
  origin?: [number, number];
  /** [south, west, north, east] (WGS84). */
  bbox?: [number, number, number, number];
  tiles?: string;
  signs?: string;
  stations: string[];
  /** Areas inside the region (the one world): parts of the same map, never loaded separately. */
  areas?: { id: string; name: string; origin: [number, number]; center: [number, number]; gu?: string; square?: boolean }[];
  /** 구 outlines (WGS84 rings) that decide the area of a place beyond the area squares (areas.ts). */
  districts?: { gu: string; ring: [number, number][] }[];
}

export interface Link {
  from: string;
  to: string;
  line: string;
  via: string[];
}

export interface World {
  default: string;
  regions: Region[];
  links: Link[];
}

/** Built-in copy of the playable region, used when world.json cannot be fetched. */
const FALLBACK: World = {
  default: 'seoul',
  regions: [{ id: 'seoul', name: '서울', gu: ['마포구', '서대문구', '중구'], state: 'open', center: [37.56, 126.9507], origin: [37.5572933, 126.9254895], tiles: 'seoul.tiles.json', signs: 'seoul.signs.json', stations: [] }],
  links: [],
};

export async function loadWorld(): Promise<World> {
  try {
    const w = (await fetch(packed('data/world.json')).then((r) => r.json())) as World;
    return w.regions?.length ? w : FALLBACK;
  } catch {
    return FALLBACK;
  }
}

/** The playable region to load: ?map=<id> when that region is open, else the default. */
export function pickRegion(w: World, wanted: string | null): Region {
  const open = w.regions.filter((r) => r.state === 'open');
  return open.find((r) => r.id === wanted) ?? open.find((r) => r.id === w.default) ?? open[0] ?? FALLBACK.regions[0];
}

/** Region containing a WGS84 point (bbox first, then the nearest centre within 4 km). */
export function regionAt(w: World, lat: number, lon: number): Region | null {
  const inBox = w.regions.find((r) => r.bbox && lat >= r.bbox[0] && lat <= r.bbox[2] && lon >= r.bbox[1] && lon <= r.bbox[3]);
  if (inBox) return inBox;
  let best: Region | null = null, bd = 4000;
  for (const r of w.regions) {
    const dy = (r.center[0] - lat) * 111320, dx = (r.center[1] - lon) * 111320 * Math.cos((lat * Math.PI) / 180);
    const d = Math.hypot(dx, dy);
    if (d < bd) (bd = d), (best = r);
  }
  return best;
}

/** Local metres (x east, z south) of a region to WGS84. */
export function toLatLon(r: Region, x: number, z: number): [number, number] {
  const [lat0, lon0] = r.origin ?? r.center;
  return [lat0 - z / 110574, lon0 + x / (111320 * Math.cos((lat0 * Math.PI) / 180))];
}

/** WGS84 to a region's local metres (x east, z south). */
export function fromLatLon(r: Region, lat: number, lon: number): [number, number] {
  const [lat0, lon0] = r.origin ?? r.center;
  return [(lon - lon0) * 111320 * Math.cos((lat0 * Math.PI) / 180), (lat0 - lat) * 110574];
}

/** How far out from its origin a region is built (kta-datatool LIMIT). */
export const REGION_HALF = 1400;

/** Subway routes out of a region: where each line leads and through which stations. */
export function routesFrom(w: World, id: string): { to: Region; line: string; via: string[] }[] {
  const out: { to: Region; line: string; via: string[] }[] = [];
  for (const l of w.links) {
    const back = l.to === id;
    if (l.from !== id && !back) continue;
    const to = w.regions.find((r) => r.id === (back ? l.from : l.to));
    if (to) out.push({ to, line: l.line, via: back ? [...l.via].reverse() : l.via });
  }
  return out;
}
