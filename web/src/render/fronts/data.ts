// The survey of shop fronts (web/public/data/<region>.fronts.json): what stands on a street,
// building by building, written down in our own words from photographs, the registers or the trade.
// Read by render/fronts/ (which draws those buildings instead of the city's façade shader) and at
// start-up by main.ts (which leaves the map's own signs off them). Another street is added by
// adding its rows; the kinds of front (goods.ts KINDS) are the trades of the whole city.

/** One shop's front, listed from the end of the face nearest `from`. */
export interface Unit {
  /** Kind of front (goods.ts KINDS). */
  k: string;
  /** Width (m); a face's units are scaled to fill it. */
  w: number;
  /** The sign's words (made-up or plain names) and a second line. */
  n?: string;
  n2?: string;
  /** Sign: lit box, painted board under lamps, letters on the band, none. Its band and ink. */
  s?: 'box' | 'board' | 'letters' | 'none';
  c?: string;
  i?: string;
  /** Frame and joinery. */
  f?: string;
  /** Awning cloth, how far it stands out (m), bulbs along its edge. */
  a?: string;
  ad?: number;
  bulbs?: boolean;
  /** Stone steps up to the floor. */
  st?: number;
  /** Stands outside: rail, spinner, bin, mannequin, stool, board, bucket, plush, none (the kind's own if left out). */
  g?: string[];
  /** A freight container set before the wall as the shop: its paint, and how far it stands out (m). */
  box?: string;
  bd?: number;
  /** A folding canopy on four legs before the unit: its cloth. */
  tent?: string;
  /** Make of the glazing (joinery.ts), if not the trade's own. */
  j?: string;
  /** One of the city's shops (city.ts): it stands under the map's own sign with its door shut; the
   * height over the floor where its opening ends. */
  lid?: number;
}
/** A stretch of wall on an upper floor. */
export interface Upper {
  /** sash, win, ribbon, cafe, big (square openings in a frame), film, sign, slats, shutters, blank, open, corr. */
  k: string;
  w?: number;
  n?: string;
  n2?: string;
  c?: string;
  i?: string;
  /** Awning over the windows; tint of the glass. */
  a?: string;
  t?: string;
}
export interface Blade {
  /** Along the face (0..1), foot and height (m). */
  u: number;
  y: number;
  h: number;
  n: string;
  c: string;
  i: string;
  /** Round (a disc). */
  r?: boolean;
}
export interface Section {
  w: number;
  /** Height (m). */
  h: number;
  /** Cladding (plaster, brick, tile, stone, sheet, plank, panel, conc) and its colour. */
  body: [string, string];
  roof?: { k: 'flat' | 'gable' | 'sheet'; c: string; ac?: number; duct?: number; tank?: number };
  /** Steel fins in pairs from pavement to roof (their paint); a cornice (its paint) standing out 0.45 m. */
  fins?: string;
  crown?: string;
  u: Unit[];
  up?: (Upper | Upper[])[];
  blades?: Blade[];
  /** The other long side of a building one shop deep. */
  back?: { u: Unit[]; up?: (Upper | Upper[])[]; blades?: Blade[] };
}
export interface Face {
  to: [number, number];
  u?: Unit[];
  up?: (Upper | Upper[])[];
  blades?: Blade[];
  billboard?: { u: number; y: number; w: number; h: number; n: string; n2?: string; c: string; i: string };
  /** A side wall's foot: paint in two tones (upper, lower) to a height, outdoor units in a line. */
  foot?: { low?: [string, string, number]; ac?: number };
}
export interface Row {
  at: [number, number];
  /** What the row rests on: seen in photographs, partly, or not found (then by trade and register). */
  seen: 'seen' | 'partly' | 'not';
  src: string[];
  /** Height of the ground floor and of the others (m). */
  storey?: [number, number];
  /** Bends of the outline up to this many metres are straightened (0.55). */
  tol?: number;
  /** The point the main face looks to, and the end its sections and units are listed from. */
  to: [number, number];
  from: [number, number];
  sec: Section[];
  faces?: Face[];
}
export interface FrontsDoc {
  sources: Record<string, string>;
  rows: Row[];
}
/** A row and the building it is about. */
export interface Surveyed {
  row: Row;
  id: number;
  h: number;
  pts: [number, number][];
}

interface CellGame {
  ground_cell_size(): number;
  facade_cell(cx: number, cz: number): Float32Array | number[];
}
const HEAD = 14; // (render/storey.ts BLD_HEAD)

export function inPoly(P: readonly [number, number][], x: number, z: number, eps = 0): boolean {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[i], [bx, bz] = P[j];
    if (eps > 0) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / Math.max(1e-9, dx * dx + dz * dz)));
      if (Math.hypot(ax + dx * t - x, az + dz * t - z) < eps) return true;
    }
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
}

/** The surveyed buildings of this map, set once at start-up (main.ts): the map's signs, the façade
 * kit and the foundation walls leave them to render/fronts/. */
export const SURVEYED = {
  list: [] as Surveyed[],
  ids: new Set<number>(),
  set(l: Surveyed[]) {
    SURVEYED.list = l;
    SURVEYED.ids = new Set(l.map((s) => s.id));
  },
  /** Within `eps` m of the outline of one of them, or inside. */
  near(x: number, z: number, eps: number) {
    return SURVEYED.list.some((s) => Math.abs(s.pts[0][0] - x) < 60 && Math.abs(s.pts[0][1] - z) < 60 && inPoly(s.pts, x, z, eps));
  },
};

/** The rows with their buildings (a row whose building is not on this map is left out). */
export function matchRows(doc: FrontsDoc | null, game: CellGame): Surveyed[] {
  const out: Surveyed[] = [];
  if (!doc) return out;
  const cs = game.ground_cell_size();
  const cells = new Map<string, { id: number; h: number; pts: [number, number][] }[]>();
  const cell = (cx: number, cz: number) => {
    const key = `${cx},${cz}`;
    let l = cells.get(key);
    if (l) return l;
    l = [];
    const d = game.facade_cell(cx, cz);
    for (let o = 0; o < d.length; ) {
      const id = d[o], n = d[o + 1], h = d[o + 2], pts: [number, number][] = [];
      o += HEAD;
      for (let i = 0; i < n; i++, o += 3) pts.push([d[o], d[o + 1]]);
      l.push({ id, h, pts });
    }
    cells.set(key, l);
    return l;
  };
  for (const row of doc.rows) {
    const [x, z] = row.at;
    const cx = Math.floor(x / cs), cz = Math.floor(z / cs);
    find: for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const hit = cell(cx + a, cz + b).find((q) => inPoly(q.pts, x, z));
        if (hit) {
          out.push({ row, ...hit });
          break find;
        }
      }
  }
  return out;
}
