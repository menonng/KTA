// World manifest (public/data/world.json): the regions of the game world, which are playable,
// and the subway links between them. Each region keeps its own local metre frame around its
// origin and is built 1.4 km out from it. Neighbouring regions overlap: walking or driving
// past the middle of the overlap hands the player over to the neighbour at the same place
// (crossTo), so the streets run on from one region into the next. Far regions are reached by
// subway. Design notes: docs/implementation-plan.md 3.4.2.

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
  default: 'hongdae',
  regions: [{ id: 'hongdae', name: '홍대', gu: ['마포구'], state: 'open', center: [37.5563, 126.9236], tiles: 'hongdae.tiles.json', signs: 'hongdae.signs.json', stations: [] }],
  links: [],
};

export async function loadWorld(): Promise<World> {
  try {
    const w = (await fetch('data/world.json').then((r) => r.json())) as World;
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
  return [lat0 - z / 111320, lon0 + x / (111320 * Math.cos((lat0 * Math.PI) / 180))];
}

/** WGS84 to a region's local metres (x east, z south). */
export function fromLatLon(r: Region, lat: number, lon: number): [number, number] {
  const [lat0, lon0] = r.origin ?? r.center;
  return [(lon - lon0) * 111320 * Math.cos((lat0 * Math.PI) / 180), (lat0 - lat) * 111320];
}

/** How far out from its origin a region is built (kta-datatool LIMIT). */
export const REGION_HALF = 1400;

/**
 * The neighbour that should take over at (x, z) of region `here`: an open region in which this
 * place lies deeper inside than it does here (by 90 m, so that turning back at the seam does not
 * flip straight back). Null in the middle of a region and at the world's outer edges.
 */
export function crossTo(w: World, here: Region, x: number, z: number): { to: Region; x: number; z: number } | null {
  const mine = REGION_HALF - Math.max(Math.abs(x), Math.abs(z));
  if (mine > REGION_HALF * 0.5) return null;
  const [lat, lon] = toLatLon(here, x, z);
  let best: { to: Region; x: number; z: number } | null = null, bm = mine + 90;
  for (const r of w.regions) {
    if (r.id === here.id || r.state !== 'open' || !r.origin) continue;
    const [rx, rz] = fromLatLon(r, lat, lon);
    const m = REGION_HALF - Math.max(Math.abs(rx), Math.abs(rz));
    if (m > bm) (bm = m), (best = { to: r, x: rx, z: rz });
  }
  return best;
}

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
