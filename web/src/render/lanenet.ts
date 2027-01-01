// The lanes the traffic drives (render/traffic.ts) and how they join, from the map's roads.
//
// Roads that share a vertex at the same height meet there (a deck over a street does not, though
// their points may coincide on the map). Every road is cut into pieces at such joints; a piece
// carries the lanes the core's lane plan paints on it, offset from its centre line, driving on the
// right. Lanes stop short of a junction (three or more pieces) as the paint does, and run up to a
// plain joint between two pieces of one road. A piece too short to hold a lane between its two
// cuts is part of the junction: the ways on from an approach are looked for through such pieces,
// in their legal direction. Nothing is joined because it is merely near, but for the median
// busways, whose centre lines share no vertices with the streets they cross.
//
// Tunnels are roads whose both ends join others. Where the map ends, lanes turn back where there
// is a lane to turn back on.
import { leanAt, type RiverDecks } from './riverdecks';

const KIND_PRIMARY = 1;
const KIND_SECONDARY = 2;
const KIND_TERTIARY = 3;
const KIND_LINK = 8;
const KIND_BUS = 10;
const ONEWAY = 0x80;
/** Roads whose heights at a shared vertex differ by more than this (m) pass over one another. */
const STEP = 1.5;
/**
 * Free-flow speeds (m/s; estimates). Seoul's 안전속도 5030 allows 50 km/h on main roads and 30 on
 * back streets, the urban expressways 80 and their ramps about 40; the streets are kept a little
 * under their limits.
 */
const SPEED = { expressway: 22, ramp: 11, primary: 13, secondary: 11.5, tertiary: 8.5, link: 9 };
/** Sideways acceleration taken in a bend, and braking before one (m/s2; estimates of easy driving). */
const LATERAL = 2.2;
export const EASE = 1.8;
/** Road flags (kta_core::data::ext). A ramp of an expressway has both. */
const MOTORROAD = 8, RAMP = 64;
/** The carriageway lies this much over its profile (kta_core World::level_y). */
const ROAD_TOP = 0.07;
/** A lane is at least this long (m); shorter pieces belong to the junction. */
const MIN_LANE = 4;
/** Farthest way on through short pieces (m of their centre lines). */
const REACH = 90;
/** Cosine of the sharpest ordinary turn; sharper ones only where there is no other way on. */
const TURN = -0.3;
/** From this angle (rad) on a way on is a turn, not straight ahead. */
const TURNED = (35 * Math.PI) / 180;

export interface Lane {
  pts: Float32Array; // x, z
  cum: Float32Array;
  /** Height of the road surface at each point, off the ground (missing: a street at grade, 0). */
  ys?: Float32Array;
  len: number;
  vmax: number;
  /** Speed at each point (m/s) that the bends from there on allow, braking for them in comfort
   * (missing: none slows a car down). */
  vs?: Float32Array;
  /** 자동차전용도로 and its ramps: no two-wheelers, no street buses. */
  fast?: boolean;
  /** Every lane its road leads to, for route planning (sim/taxi.ts, sim/nav.ts): cars change lanes
   * on the way to get there. */
  next: number[];
  /** The ways on from this very lane, each to the lane that belongs to it. */
  out: Link[];
  bus: boolean;
  /** Median bus-only carriageway (중앙버스전용차로): buses only. */
  busOnly: boolean;
  /** General lane running beside a median busway (its buses use the busway instead). */
  besideBusway?: boolean;
  /** Median stops along a busway: distances along the lane where buses dwell. */
  halts?: number[];
  /** Kerb stops along a general lane: distance along it (the bus's middle when it stands with its
   * front door at the pole) and the pole. Served only on request (Traffic.wantsKerb). */
  kerbHalts?: { s: number; x: number; z: number }[];
  /** Signal-controlled stop line on this lane: distance along it, site, group. */
  stop?: { s: number; site: number; group: number };
  /** Crossings painted over this lane, in order: distance along it, which one, where along the
   * crossing (from its first end) the lane runs, half its extent along the lane. */
  zebras?: { s: number; c: number; at: number; hl: number }[];
  /** The road it lies on (the order of `minimap_roads`, tunnels after them). */
  way: number;
  /** Which lane of its direction from the middle of the road, of how many (`first` + k is its index). */
  k: number;
  n: number;
  first: number;
  /** Road class (1 primary, 2 secondary, 3 tertiary, 8 link, 10 busway). */
  kind: number;
  /** In a road tunnel: under other streets (not a place to put things or people). */
  tunnel?: boolean;
  /** A busway that ends beside a street: how far along its next lane it joins it (m). */
  into?: number;
  /** Leads only off the map. */
  dead?: boolean;
}

/** The way a car takes through a junction, to a lane: points with heights, as a lane has. */
export interface Curve {
  pts: Float32Array;
  cum: Float32Array;
  ys: Float32Array;
  len: number;
  /** Speed its tightest bend allows (m/s). */
  v: number;
  /** How far along the next lane it ends. */
  into: number;
}

/** A lane's way on: the lane, -1 left, 0 ahead, 1 right (2: back), and the curve once it is needed. */
export interface Link {
  to: number;
  turn: number;
  curve?: Curve;
}

interface Way {
  kind: number;
  oneway: boolean;
  width: number;
  /** Centre line and, off the ground, its heights. */
  pts: number[];
  ys: number[] | null;
  plan: Float32Array | null;
  tunnel: boolean;
  flags: number;
}

/** A piece of road between two joints. */
interface Edge {
  way: number;
  pts: number[];
  ys: number[] | null;
  len: number;
  node: [number, number];
  /** Lanes with and against the point order: offsets from the centre to the right of travel. */
  off: [number[], number[]];
  /** Index of the first lane each way, -1 when it has none. */
  base: [number, number];
  cut: [number, number];
  stub: boolean;
}

function reversePts(p: number[]): number[] {
  const o: number[] = [];
  for (let i = p.length / 2 - 1; i >= 0; i--) o.push(p[i * 2], p[i * 2 + 1]);
  return o;
}

/** The way right of a line at each point: the mean normal of the two segments there (x, z), and how
 * much of a sideways step it makes (its share along the segments' own normals, 0.5 at least). */
function sideways(p: number[]): Float64Array {
  const n = p.length / 2;
  const out = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) {
    const ax = i > 0 ? p[i * 2] - p[i * 2 - 2] : p[i * 2 + 2] - p[i * 2];
    const az = i > 0 ? p[i * 2 + 1] - p[i * 2 - 1] : p[i * 2 + 3] - p[i * 2 + 1];
    const bx = i < n - 1 ? p[i * 2 + 2] - p[i * 2] : ax;
    const bz = i < n - 1 ? p[i * 2 + 3] - p[i * 2 + 1] : az;
    const la = Math.hypot(ax, az) || 1;
    const lb = Math.hypot(bx, bz) || 1;
    // Right-hand normal of each segment: (-dz, dx).
    const nax = -az / la;
    const naz = ax / la;
    const nbx = -bz / lb;
    const nbz = bx / lb;
    let mx = nax + nbx;
    let mz = naz + nbz;
    const ml = Math.hypot(mx, mz) || 1;
    mx /= ml;
    mz /= ml;
    out[i * 3] = mx;
    out[i * 3 + 1] = mz;
    out[i * 3 + 2] = Math.max(0.5, mx * nax + mz * naz);
  }
  return out;
}

/** `p` moved `off` metres to the right of its direction (`side`: its `sideways`). */
function offsetLine(p: number[], side: Float64Array, off: number): number[] {
  const n = p.length / 2, out = new Array<number>(n * 2);
  for (let i = 0; i < n; i++) {
    const k = off / side[i * 3 + 2];
    out[i * 2] = p[i * 2] + side[i * 3] * k;
    out[i * 2 + 1] = p[i * 2 + 1] + side[i * 3 + 1] * k;
  }
  return out;
}

const lengthOf = (p: number[]) => {
  let l = 0;
  for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return l;
};

/** Cut `a` metres from the start and `b` from the end of a polyline (less where it is too short:
 *  the inside lane of a bend). */
function trim(p: number[], a: number, b: number): number[] {
  const n = p.length / 2, len = lengthOf(p);
  if (len < a + b + 2) {
    const f = Math.max(0, len - 2) / (a + b || 1);
    a *= f;
    b *= f;
  }
  const at = (s: number): [number, number, number] => {
    let acc = 0;
    for (let i = 1; i < n; i++) {
      const l = Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
      if (acc + l >= s) {
        const t = (s - acc) / (l || 1);
        return [i, p[i * 2 - 2] + (p[i * 2] - p[i * 2 - 2]) * t, p[i * 2 - 1] + (p[i * 2 + 1] - p[i * 2 - 1]) * t];
      }
      acc += l;
    }
    return [n - 1, p[n * 2 - 2], p[n * 2 - 1]];
  };
  const [i0, x0, z0] = at(a), [i1, x1, z1] = at(len - b);
  const out = [x0, z0];
  const put = (x: number, z: number) => {
    if (Math.hypot(x - out[out.length - 2], z - out[out.length - 1]) > 0.02) out.push(x, z);
  };
  for (let i = i0; i < i1; i++) put(p[i * 2], p[i * 2 + 1]);
  put(x1, z1);
  if (out.length < 4) out.push(x1, z1);
  return out;
}

/** Offsets of the lanes of a road (right of travel), with and against its point order: the core's
 *  plan (kta_core::lanes, 5 floats a road: forward, backward, lane width, centre gap, margin) or,
 *  without one, as many as the width holds. */
function offsets(w: Way): [number[], number[]] {
  const p = w.plan, half = w.width / 2;
  if (w.oneway) {
    const n = p ? p[0] : Math.max(1, Math.round(w.width / 3.3));
    return [Array.from({ length: n }, (_, k) => (p ? -half + p[4] + (k + 0.5) * p[2] : -half + ((k + 0.5) * w.width) / n)), []];
  }
  const n = p ? p[0] : Math.max(1, Math.round(half / 3.3));
  const o = Array.from({ length: n }, (_, k) => (p ? p[3] / 2 + (k + 0.5) * p[2] : ((k + 0.5) * half) / n));
  return [o, o];
}

/** The numbers of `a` from `i` to `j` in a list. */
function listOf(a: Float32Array, i: number, j: number): number[] {
  const o = new Array<number>(j - i);
  for (let k = i; k < j; k++) o[k - i] = a[k];
  return o;
}

/** Numbers by map point (to a quarter metre): a table with room for `n` of them. */
class PointMap {
  private readonly mask: number;
  private readonly kx: Int32Array;
  private readonly kz: Int32Array;
  readonly val: Int32Array;
  constructor(n: number) {
    let size = 16;
    while (size < n * 2) size *= 2;
    this.mask = size - 1;
    this.kx = new Int32Array(size);
    this.kz = new Int32Array(size);
    this.val = new Int32Array(size).fill(-1);
  }
  /** Where in `val` the point's number is, or goes (-1 there: none yet). */
  slot(x: number, z: number): number {
    const a = Math.round(x * 4), b = Math.round(z * 4);
    let i = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 0;
    i = (i ^ (i >>> 15)) & this.mask;
    while (this.val[i] >= 0 && (this.kx[i] !== a || this.kz[i] !== b)) i = (i + 1) & this.mask;
    this.kx[i] = a;
    this.kz[i] = b;
    return i;
  }
}

function readWays(roads: Float32Array, plan?: Float32Array, levels?: Float32Array, tunnels?: Float32Array, ext?: Uint8Array): Way[] {
  const ways: Way[] = [];
  for (let i = 0, r = 0; i < roads.length; r++) {
    const n = roads[i], kind = roads[i + 1];
    ways.push({ kind: kind & ~ONEWAY, oneway: (kind & ONEWAY) !== 0, width: roads[i + 2], pts: listOf(roads, i + 3, i + 3 + n * 2), ys: null, plan: plan && plan[r * 5] > 0 ? plan.subarray(r * 5, r * 5 + 5) : null, tunnel: false, flags: ext ? ext[r * 4] : 0 });
    i += 3 + n * 2;
  }
  for (let i = 0; tunnels && i < tunnels.length; ) {
    const n = tunnels[i + 3];
    ways.push({ kind: tunnels[i] & ~ONEWAY, oneway: (tunnels[i] & ONEWAY) !== 0, width: tunnels[i + 1], pts: listOf(tunnels, i + 4, i + 4 + n * 2), ys: null, plan: null, tunnel: true, flags: 0 });
    i += 4 + n * 2;
  }
  // Heights: the core's profile runs along the same line with points between; those that say
  // nothing new (on the straight line of height between their neighbours) are left out.
  /** How far each profile point lies from the last one kept (filled in as the look ahead goes on). */
  let dist = new Float64Array(256);
  for (let i = 0; levels && i < levels.length; ) {
    const w = ways[levels[i]], n = levels[i + 2], p = levels.subarray(i + 3, i + 3 + n * 3);
    i += 3 + n * 3;
    if (!w || n < 2) continue;
    if (dist.length < n) dist = new Float64Array(n * 2);
    // (the way's own points, met in their order: looked for from the last one met)
    const v = w.pts;
    let met = 0;
    const own = (x: number, z: number) => {
      const a = Math.round(x * 4), b = Math.round(z * 4);
      for (let q = 0, k = met; q < v.length; q += 2, k = k + 2 < v.length ? k + 2 : 0) if (Math.round(v[k] * 4) === a && Math.round(v[k + 1] * 4) === b) {
        met = k;
        return true;
      }
      return false;
    };
    const pts = [p[0], p[2]], ys = [p[1]];
    let from = 0, x0 = p[0], y0 = p[1], z0 = p[2];
    for (let k = 1; k < n; k++) {
      let keep = k === n - 1 || own(p[k * 3], p[k * 3 + 2]);
      if (!keep) {
        // would the line from the last kept point to the next one miss any height between?
        if (k === from + 1) dist[k] = Math.hypot(p[k * 3] - x0, p[k * 3 + 2] - z0);
        const l0 = (dist[k + 1] = Math.hypot(p[k * 3 + 3] - x0, p[k * 3 + 5] - z0)), l = l0 || 1, rise = p[k * 3 + 4] - y0;
        for (let q = from + 1; q <= k; q++) if (Math.abs(y0 + rise * (dist[q] / l) - p[q * 3 + 1]) > 0.03) {
          keep = true;
          break;
        }
      }
      if (!keep) continue;
      pts.push(p[k * 3], p[k * 3 + 2]);
      ys.push(p[k * 3 + 1]);
      from = k;
      (x0 = p[k * 3]), (y0 = p[k * 3 + 1]), (z0 = p[k * 3 + 2]);
    }
    w.pts = pts;
    w.ys = ys;
  }
  return ways;
}

/** The same line with a point at least every `d` metres. */
function closer(p: number[], d: number): number[] {
  const out = [p[0], p[1]];
  for (let i = 2; i < p.length; i += 2) {
    const n = Math.max(1, Math.ceil(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / d));
    for (let k = 1; k <= n; k++) out.push(p[i - 2] + ((p[i] - p[i - 2]) * k) / n, p[i - 1] + ((p[i + 1] - p[i - 1]) * k) / n);
  }
  return out;
}

function makeLane(p: number[], vmax: number, bus: boolean, busOnly: boolean, way: number, kind: number): Lane {
  const n = p.length / 2;
  const cum = new Float32Array(n);
  for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
  return { pts: new Float32Array(p), cum, len: cum[n - 1], vmax, next: [], out: [], bus, busOnly, way, k: 0, n: 1, first: 0, kind };
}

/** What the bends of a lane allow, from its end back. A bend is how far the lane turns within a window
 *  about each point (drawn lines have short steps in them that no driver follows). */
function bends(L: Lane) {
  const c = L.cum, n = c.length, w = L.fast ? 18 : 8;
  const p = { x: 0, z: 0, dx: 0, dz: 0 }, q = { x: 0, z: 0, dx: 0, dz: 0 };
  let vs: Float32Array | null = null;
  for (let i = 1; i < n - 1; i++) {
    laneAt(L, Math.max(0, c[i] - w), p);
    laneAt(L, Math.min(L.len, c[i] + w), q);
    const turn = Math.acos(Math.max(-1, Math.min(1, p.dx * q.dx + p.dz * q.dz)));
    const v = Math.max(3, Math.sqrt((LATERAL * 2 * w) / Math.max(1e-3, turn)));
    if (v < L.vmax) (vs ??= new Float32Array(n).fill(L.vmax))[i] = v;
  }
  if (!vs) return;
  for (let i = n - 2; i >= 0; i--) vs[i] = Math.min(vs[i], Math.sqrt(vs[i + 1] ** 2 + 2 * EASE * (c[i + 1] - c[i])));
  L.vs = vs;
}

/** Ends a lane `s` metres along it. */
function cutEnd(L: Lane, s: number) {
  const p = { x: 0, z: 0, dx: 0, dz: 0, y: 0, i: 0 };
  laneAt(L, s, p);
  const n = p.i + 1;
  L.pts = L.pts.slice(0, n * 2);
  L.pts[n * 2 - 2] = p.x;
  L.pts[n * 2 - 1] = p.z;
  L.cum = L.cum.slice(0, n);
  L.cum[n - 1] = L.len = s;
  if (L.ys) (L.ys = L.ys.slice(0, n))[n - 1] = p.y;
  if (L.vs) L.vs = L.vs.slice(0, n);
}

const SC = 32;
const cellKey = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);

/**
 * All from the core: `roads` (minimap_roads), `plan` (lane_plan), `ext` (road_ext, four bytes a
 * road), `levels` (road_levels), `tunnels`. The last three may be missing: every road is then
 * taken for a street at grade, and tunnels carry no traffic. `river`: the bridges over the Han,
 * level across. `hollow`: is an open channel (a stream) under this point of the street?
 */
export function buildLanes(roads: Float32Array, plan?: Float32Array, ext?: Uint8Array, levels?: Float32Array, tunnels?: Float32Array, river?: RiverDecks, hollow?: (x: number, z: number) => boolean): Lane[] {
  const lanes: Lane[] = [];
  const ways = readWays(roads, plan, levels, tunnels, ext);
  const driven = ways.map((w) => (w.kind === KIND_PRIMARY || w.kind === KIND_SECONDARY || w.kind === KIND_TERTIARY || w.kind === KIND_LINK) && w.pts.length >= 4);

  // ---- joints: a node for every vertex, one for each level
  const at = new PointMap(ways.reduce((n, w, wi) => (driven[wi] ? n + w.pts.length / 2 : n), 0));
  const nodeY: number[] = [], deg: number[] = [];
  /** The next node at the same point, on another level (-1: none). */
  const over: number[] = [];
  const nodesOf = ways.map((w, wi) => {
    if (!driven[wi]) return [];
    const n = w.pts.length / 2, ids = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const y = w.ys ? w.ys[i] : 0, slot = at.slot(w.pts[i * 2], w.pts[i * 2 + 1]);
      let id = at.val[slot], last = -1;
      while (id >= 0 && !(Math.abs(nodeY[id] - y) <= STEP)) (last = id), (id = over[id]);
      if (id < 0) {
        id = nodeY.length;
        nodeY.push(y);
        deg.push(0);
        over.push(-1);
        if (last < 0) at.val[slot] = id;
        else over[last] = id;
      }
      ids[i] = id;
    }
    return ids;
  });
  const count = (wi: number, by: number) => nodesOf[wi].forEach((id, i, a) => (deg[id] += i === 0 || i === a.length - 1 ? by : 2 * by));
  ways.forEach((_, wi) => count(wi, 1));
  // Tunnels with an end that joins nothing carry nobody (nor those only they lead to).
  for (let again = true; again; ) {
    again = false;
    ways.forEach((w, wi) => {
      const a = nodesOf[wi];
      if (!w.tunnel || !driven[wi] || (deg[a[0]] > 1 && deg[a[a.length - 1]] > 1)) return;
      count(wi, -1);
      driven[wi] = false;
      again = true;
    });
  }

  // ---- pieces between joints
  const edges: Edge[] = [];
  const ends: [number, 0 | 1][][] = nodeY.map(() => []);
  ways.forEach((w, wi) => {
    if (!driven[wi]) return;
    const nodes = nodesOf[wi], off = offsets(w);
    let from = 0;
    for (let i = 1; i < nodes.length; i++) {
      if (i < nodes.length - 1 && deg[nodes[i]] < 3) continue;
      const pts = w.pts.slice(from * 2, i * 2 + 2), len = lengthOf(pts);
      if (len > 0.05) {
        const e = edges.push({ way: wi, pts, ys: w.ys && w.ys.slice(from, i + 1), len, node: [nodes[from], nodes[i]], off, base: [-1, -1], cut: [0, 0], stub: false }) - 1;
        ends[nodes[from]].push([e, 0]);
        ends[nodes[i]].push([e, 1]);
      }
      from = i;
    }
  });
  // (tunnels have no flags of their own: one that carries an expressway on is part of it)
  edges.forEach((e) => {
    if (ways[e.way].tunnel && e.node.every((q) => ends[q].some(([o]) => ways[edges[o].way].flags & MOTORROAD))) ways[e.way].flags = MOTORROAD;
  });
  /** Unit direction out of piece `e` at its end `s` (away from the piece). */
  const away = (e: Edge, s: 0 | 1): [number, number] => {
    const p = e.pts, m = p.length;
    let i = s ? m - 4 : 2;
    while (Math.hypot(p[i] - p[s ? m - 2 : 0], p[i + 1] - p[s ? m - 1 : 1]) < 0.3 && (s ? i >= 2 : i < m - 2)) i += s ? -2 : 2;
    const dx = (s ? p[m - 2] : p[0]) - p[i], dz = (s ? p[m - 1] : p[1]) - p[i + 1], l = Math.hypot(dx, dz) || 1;
    return [dx / l, dz / l];
  };
  /** How far from its end `s` piece `e` keeps the joint's height (within 0.6 m; 0.5 m at least). */
  const level = (e: Edge, s: 0 | 1): number => {
    const ys = e.ys!, p = e.pts, n = ys.length, y0 = s ? ys[n - 1] : ys[0];
    let d = 0;
    for (let k = 1; k < n; k++) {
      const i = s ? n - 1 - k : k, j = s ? i + 1 : i - 1, l = Math.hypot(p[i * 2] - p[j * 2], p[i * 2 + 1] - p[j * 2 + 1]);
      if (Math.abs(ys[i] - y0) > 0.6) return Math.max(0.5, d + (l * (0.6 - Math.abs(ys[j] - y0))) / (Math.abs(ys[i] - y0) - Math.abs(ys[j] - y0) || 1));
      d += l;
    }
    return 1e9;
  };
  // How far short of each end the lanes stop.
  edges.forEach((e) => {
    const w = ways[e.way], plain = [false, false];
    const junction = Math.min(9, 3 + w.width * 0.45);
    for (const s of [0, 1] as const) {
      const l = ends[e.node[s]];
      e.cut[s] = junction;
      const o = l.length === 2 ? l.find(([q]) => edges[q] !== e) : undefined;
      if (!o) continue;
      const E = edges[o[0]], a = away(e, s), b = away(E, o[1]);
      // the bend, and how far the lanes move sideways from one piece to the other
      const cos = -(a[0] * b[0] + a[1] * b[1]);
      if (cos < 0.5) continue;
      let shift = 0;
      for (const d of [0, 1]) {
        const A = e.off[d ^ s ^ 1], B = E.off[d ^ o[1]];
        if (A.length && B.length) for (let k = 0; k < Math.max(A.length, B.length); k++) shift = Math.max(shift, Math.abs(A[Math.min(k, A.length - 1)] - B[Math.min(k, B.length - 1)]));
      }
      plain[s] = true;
      e.cut[s] = Math.min(12, 0.5 + (Math.max(w.width, ways[E.way].width) / 2) * Math.sqrt((1 - cos) / (1 + cos)) + 4 * shift);
    }
    const spare = e.len - MIN_LANE;
    const least = [plain[0] ? 0.5 : e.cut[0], plain[1] ? 0.5 : e.cut[1]];
    // Where the road climbs or falls at the joint the lanes follow it closer up, and a short steep
    // piece is a lane of its own: a curve through the junction would leap from level to level.
    if (e.ys) {
      for (const s of [0, 1] as const) {
        const f = level(e, s);
        e.cut[s] = Math.min(e.cut[s], f);
        least[s] = Math.min(least[s], f);
      }
      if (Math.abs(e.ys[0] - e.ys[e.ys.length - 1]) > 0.7) {
        const f = Math.min(1, Math.max(0, e.len - 1) / (e.cut[0] + e.cut[1] + MIN_LANE));
        if (f < 1) {
          e.cut = [e.cut[0] * f, e.cut[1] * f];
          return;
        }
      }
    }
    if (least[0] + least[1] > spare) e.stub = true;
    else if (e.cut[0] + e.cut[1] > spare) {
      const f = (spare - least[0] - least[1]) / (e.cut[0] + e.cut[1] - least[0] - least[1]);
      for (const s of [0, 1]) e.cut[s] = least[s] + (e.cut[s] - least[s]) * f;
    }
  });
  edges.forEach((e) => {
    if (e.stub) return;
    const w = ways[e.way];
    // (ramps first: they carry the expressway's flag too)
    const fast = (w.flags & (RAMP | MOTORROAD)) !== 0;
    const vmax = w.flags & RAMP ? SPEED.ramp : fast ? SPEED.expressway : w.kind === KIND_PRIMARY ? SPEED.primary : w.kind === KIND_SECONDARY ? SPEED.secondary : w.kind === KIND_LINK ? SPEED.link : SPEED.tertiary;
    for (const d of [0, 1]) {
      const off = e.off[d], first = lanes.length;
      if (!off.length) continue;
      e.base[d] = first;
      const mid = d ? reversePts(e.pts) : e.pts, side = sideways(mid);
      off.forEach((o, k) => {
        const line = trim(offsetLine(mid, side, o), e.cut[d], e.cut[1 - d]);
        // (a bridge level across lies at another height every few metres)
        const p = river?.ways.has(e.way) ? closer(line, 4) : line;
        const kerb = k === off.length - 1 && !w.tunnel && !fast && (w.oneway ? w.kind === KIND_PRIMARY : w.kind !== KIND_TERTIARY);
        const L = makeLane(p, vmax, kerb, false, e.way, w.kind);
        Object.assign(L, { k, n: off.length, first });
        if (w.tunnel) L.tunnel = true;
        if (fast) L.fast = true;
        bends(L);
        if (e.ys) {
          L.ys = new Float32Array(L.cum.length);
          for (let i = 0; i < L.ys.length; i++) L.ys[i] = heightOn(e.pts, e.ys, p[i * 2], p[i * 2 + 1], river?.ways.has(e.way)) + ROAD_TOP;
        }
        lanes.push(L);
      });
    }
  });

  // ---- the ways on
  const head = (L: Lane, end: boolean): [number, number, number, number] => {
    const p = L.pts, i = end ? p.length - 4 : 0, j = end ? p.length - 2 : 0;
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz) || 1;
    return [p[j], p[j + 1], dx / l, dz / l];
  };
  interface Conn {
    a: number;
    b: number;
    na: number;
    nb: number;
    /** Angle turned (right +), and where b's middle begins seen from a's middle end: ahead, to the right. */
    ang: number;
    fwd: number;
    lat: number;
    turn: number;
    score: number;
  }
  /** Middle of a carriageway's lanes at one end, and its direction (kept: each start is asked for from every way in). */
  const middles: [number, number, number, number][] = [];
  const middle = (base: number, n: number, end: boolean): [number, number, number, number] => {
    if (end) return middleOf(base, n, true);
    return (middles[base] ??= middleOf(base, n, false));
  };
  const middleOf = (base: number, n: number, end: boolean): [number, number, number, number] => {
    const p = head(lanes[base], end), q = head(lanes[base + n - 1], end);
    return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2], p[3]];
  };
  const dangling: { base: number; n: number; h: [number, number, number, number]; e: number; d: number }[] = [];
  const exits = new Map<number, Conn[]>(), entries = new Map<number, Conn[]>();
  edges.forEach((e, ei) => {
    for (const d of [0, 1]) {
      const base = e.base[d];
      if (base < 0) continue;
      const nA = e.off[d].length, a = middle(base, nA, true);
      // out through the joint and the short pieces beyond it, in their legal direction
      const found: Conn[] = [];
      const queue: [number, number][] = [[e.node[1 - d], 0]], been = new Set<number>(), taken = new Set<number>();
      for (let q = 0; q < queue.length; q++) {
        const [node, far] = queue[q];
        if (been.has(node)) continue;
        been.add(node);
        for (const [oi, s] of ends[node]) {
          const o = edges[oi];
          if (oi === ei || !o.off[s].length) continue; // (s 0: entered at its start, driven with the point order)
          if (o.stub) {
            if (far + o.len <= REACH) queue.push([o.node[1 - s], far + o.len]);
            continue;
          }
          if (taken.has(o.base[s])) continue;
          taken.add(o.base[s]);
          const nb = o.off[s].length, b = middle(o.base[s], nb, false), x = b[0] - a[0], z = b[1] - a[1];
          const ang = Math.atan2(a[2] * b[3] - a[3] * b[2], a[2] * b[2] + a[3] * b[3]);
          const fwd = x * a[2] + z * a[3], lat = -x * a[3] + z * a[2];
          // (a parallel street reached by a jog is a turn too)
          const turn = Math.abs(ang) >= TURNED ? Math.sign(ang) : Math.abs(lat) > 8 && Math.abs(lat) > 0.7 * fwd ? Math.sign(lat) : 0;
          const wa = ways[e.way], wb = ways[o.way];
          found.push({ a: base, b: o.base[s], na: nA, nb, ang, fwd, lat, turn, score: Math.cos(ang) + (wa.kind === wb.kind ? 0.12 : 0) + Math.min(nA, nb) * 0.03 - Math.min(0.3, Math.abs(lat) * 0.01) });
        }
      }
      const ahead = found.filter((f) => Math.cos(f.ang) >= TURN);
      // (nobody turns back on a deck or in a tunnel: the way ends there, off the map)
      const on = ahead.length || Math.abs(nodeY[e.node[1 - d]]) > 0.3 ? ahead : found;
      if (!on.length) dangling.push({ base, n: nA, h: head(lanes[base], true), e: ei, d });
      else exits.set(base, on);
      for (const f of on) {
        const v = entries.get(f.b);
        if (v) v.push(f);
        else entries.set(f.b, [f]);
      }
    }
  });
  const merging: [Conn, Conn][] = [];
  for (const [base, on] of exits) {
    const n = on[0].na;
    const link = (k: number, f: Conn, j: number, turn = f.turn) => {
      const L = lanes[base + k], to = f.b + Math.max(0, Math.min(f.nb - 1, j));
      if (!L.out.some((o) => o.to === to)) L.out.push({ to, turn });
    };
    const ahead = on.filter((f) => !f.turn).sort((p, q) => q.score - p.score);
    const main = ahead[0], rights = on.filter((f) => f.turn > 0), lefts = on.filter((f) => f.turn < 0);
    // off the main way on at a small angle (a ramp, a fork): from the lanes on its side
    let fromKerb = rights.length ? 1 : 0, fromMid = 0;
    for (const f of ahead.slice(1)) {
      const right = Math.abs(f.ang - main.ang) > 0.05 ? f.ang > main.ang : f.lat > main.lat;
      const m = Math.min(f.nb, Math.max(1, n - 1));
      for (let j = 0; j < m; j++) right ? link(n - 1 - j, f, f.nb - 1 - j) : link(j, f, j);
      if (right) fromKerb = Math.max(fromKerb, m);
      else fromMid = Math.max(fromMid, m);
    }
    if (main) {
      const rival = entries.get(main.b)!.filter((f) => !f.turn).sort((p, q) => q.score - p.score)[0];
      if (rival !== main) {
        // joining a road that comes straight on: into the lane on the side it comes from
        const right = Math.abs(main.ang - rival.ang) > 0.05 ? main.ang > rival.ang : main.lat < rival.lat;
        for (let k = 0; k < n; k++) right ? link(k, main, main.nb - n + k) : link(k, main, k);
        if (lanes[base].fast || lanes[base].kind === KIND_LINK) merging.push([main, rival]);
      } else {
        // Straight on in its own lane. Where the numbers differ the lanes go on where they lie (a lane
        // is lost or gained on either side), those lost merging into their neighbour or, where
        // they are the turning lanes, only turning.
        const more = main.nb - n;
        let shift = 0, bd = 1e9;
        for (let q = Math.min(0, more); q <= Math.max(0, more); q++) {
          let off = 0;
          for (let k = 0; k < n; k++) {
            const h = head(lanes[base + k], true), t = head(lanes[main.b + Math.max(0, Math.min(main.nb - 1, k + q))], false);
            off += Math.abs(-(t[0] - h[0]) * h[3] + (t[1] - h[1]) * h[2]);
          }
          if (off < bd - 0.5) (bd = off), (shift = q);
        }
        let lostKerb = Math.max(0, n - 1 + shift - (main.nb - 1)), lostMid = Math.max(0, -shift);
        lostKerb = Math.min(lostKerb, fromKerb);
        lostMid = Math.min(lostMid, fromMid || (lefts.length ? 1 : 0));
        for (let k = lostMid; k < n - lostKerb; k++) link(k, main, k + shift);
        for (let j = 0; j < shift; j++) link(0, main, j);
        for (let j = n + shift; j < main.nb; j++) link(n - 1, main, j);
      }
    }
    // Turns: left from the innermost lane to the innermost, right from the kerb to the kerb. Without a
    // way straight on the lanes are shared out between the two sides.
    const half = lefts.length && rights.length ? Math.ceil(n / 2) : lefts.length ? n : 0;
    // (several ways to the one side and none to the other: only the straightest for every lane)
    const least = main || (lefts.length && rights.length) ? undefined : on.reduce((p, q) => (Math.abs(q.ang) < Math.abs(p.ang) ? q : p));
    for (const f of lefts) for (let k = 0; k < (main || (least && f !== least) ? 1 : Math.max(1, half)); k++) link(k, f, k);
    for (const f of rights) for (let k = main || (least && f !== least) ? n - 1 : Math.min(n - 1, half); k < n; k++) link(k, f, f.nb - n + k);
    const all = on.flatMap((f) => Array.from({ length: f.nb }, (_, j) => f.b + j));
    for (let k = 0; k < n; k++) lanes[base + k].next = all;
  }
  // The map draws a ramp up to the middle of the road it joins, across that road's outer lanes: its
  // own lanes end where they come within a car's width of those.
  for (const [ramp, road] of merging) {
    const p = { x: 0, z: 0, dx: 0, dz: 0, y: 0 };
    const clear = (x: number, z: number) => {
      for (let k = 0; k < road.na; k++) {
        const q = lanes[road.a + k].pts;
        for (let i = q.length - 4, far = 0; i >= 0 && far < 160; i -= 2) {
          const dx = q[i + 2] - q[i], dz = q[i + 3] - q[i + 1], l2 = dx * dx + dz * dz || 1;
          far += Math.sqrt(l2);
          const t = Math.max(0, Math.min(1, ((x - q[i]) * dx + (z - q[i + 1]) * dz) / l2));
          if (Math.hypot(x - q[i] - dx * t, z - q[i + 1] - dz * t) < 2.9) return false;
        }
      }
      return true;
    };
    for (let k = 0; k < ramp.na; k++) {
      const L = lanes[ramp.a + k];
      let end = L.len, met = false;
      for (let s = L.len; s > 12 && s > L.len - 90; s -= 3) {
        laneAt(L, s, p);
        // (up on its slope still: not in anybody's way, and the way down is its own lane)
        if (L.ys && Math.abs(p.y - heightAt(L, true)) > 1.2) break;
        const free = clear(p.x, p.z);
        if (free && (met || L.len - s > 24)) break;
        if (!free) (met = true), (end = s - 3);
      }
      if (end < L.len) cutEnd(L, Math.max(Math.min(L.len, 10), end));
    }
  }
  // Where the road ends (the edge of the map, a cul-de-sac): back on its own other side, or on the
  // other carriageway that begins there out of nothing.
  const begins = edges.flatMap((e) => [0, 1].filter((d) => e.base[d] >= 0 && !entries.has(e.base[d])).map((d) => ({ base: e.base[d], n: e.off[d].length, h: head(lanes[e.base[d]], false) })));
  for (const q of dangling) {
    // (no turning back up on a deck or down in a tunnel either)
    if (Math.abs(heightAt(lanes[q.base], true)) > 0.3) continue;
    const own = edges[q.e].base[1 - q.d];
    let to = own >= 0 ? { base: own, n: edges[q.e].off[1 - q.d].length } : null;
    let bd = 45;
    if (!to) for (const b of begins) {
      const dx = b.h[0] - q.h[0], dz = b.h[1] - q.h[1], dist = Math.hypot(dx, dz);
      if (dist < bd && Math.abs(heightAt(lanes[b.base], false) - heightAt(lanes[q.base], true)) <= STEP && b.h[2] * q.h[2] + b.h[3] * q.h[3] < -0.8 && dx * q.h[3] - dz * q.h[2] > 0) (bd = dist), (to = b);
    }
    for (let k = 0; k < q.n; k++) {
      if (!to) continue;
      const b = to.base + Math.min(k, to.n - 1);
      lanes[q.base + k].next = [b];
      lanes[q.base + k].out = [{ to: b, turn: 2 }];
    }
  }

  // ---- median busways: runs of one lane in the direction of travel, broken at the junctions
  const ways0 = lanes.length;
  ways.forEach((w, wi) => {
    if (w.kind !== KIND_BUS || w.pts.length < 4 || lengthOf(w.pts) < 8) return;
    const L = makeLane(trim(w.pts, 1, 1), SPEED.primary, true, true, wi, KIND_BUS);
    L.first = lanes.length;
    bends(L);
    lanes.push(L);
  });
  // Their ends are joined to what begins within 30 m ahead: a busway goes on along the corridor (or
  // round the corner), or leaves it straight ahead for a general lane where it ends. (Lane starts
  // by 32 m cell: a start within 30 m is in the 3 x 3 cells round the end.)
  const starts = new Map<number, number[]>();
  lanes.forEach((L, b) => {
    const k = cellKey(Math.floor(L.pts[0] / SC), Math.floor(L.pts[1] / SC));
    const v = starts.get(k);
    if (v) v.push(b);
    else starts.set(k, [b]);
  });
  for (let i = ways0; i < lanes.length; i++) {
    const [ex, ez, dx, dz] = head(lanes[i], true);
    const ci = Math.floor(ex / SC), cj = Math.floor(ez / SC);
    for (let q = ci - 1; q <= ci + 1; q++) for (let r = cj - 1; r <= cj + 1; r++) for (const b of starts.get(cellKey(q, r)) ?? []) {
      if (b === i) continue;
      const [sx, sz, bx, bz] = head(lanes[b], false);
      const d = Math.hypot(sx - ex, sz - ez), cos = dx * bx + dz * bz;
      if (d > 30 || (sx - ex) * dx + (sz - ez) * dz < 0.5 || cos < (lanes[b].busOnly ? TURN : 0.8)) continue;
      if (Math.abs(heightAt(lanes[b], false) - heightAt(lanes[i], true)) > STEP) continue;
      lanes[i].next.push(b);
    }
    lanes[i].next.sort((p, q) => p - q);
  }
  // One that ends in the middle of a block merges into the general lane beside it (the innermost).
  const run = { x: 0, z: 0, dx: 0, dz: 0, y: 0 };
  const grid = new Map<number, Set<number>>();
  // (only the cells round such an end are looked into)
  for (let i = ways0; i < lanes.length; i++) if (!lanes[i].next.length) {
    const [ex, ez] = head(lanes[i], true), ci = Math.floor(ex / SC), cj = Math.floor(ez / SC);
    for (let q = ci - 1; q <= ci + 1; q++) for (let r = cj - 1; r <= cj + 1; r++) grid.set(cellKey(q, r), new Set());
  }
  if (grid.size) for (let l = 0; l < ways0; l++) {
    const L = lanes[l];
    if (L.k) continue;
    for (let s = 0; s <= L.len; s += 16) {
      laneAt(L, s, run);
      grid.get(cellKey(Math.floor(run.x / SC), Math.floor(run.z / SC)))?.add(l);
    }
  }
  for (let i = ways0; i < lanes.length; i++) {
    const W = lanes[i];
    if (W.next.length) continue;
    const [ex, ez, dx, dz] = head(W, true), ci = Math.floor(ex / SC), cj = Math.floor(ez / SC);
    let best = 1e9;
    // (a gentle slant: three metres on for every one across; if nothing lies so, across the street
    // to a lane further over, as a bus leaving a transfer centre does)
    for (const [far, on0, slant, on1, dot] of [[14, 8, 3, 60, 0.85], [32, 6, 0.5, 90, 0.3]]) if (best > 1e8)
    for (let q = ci - 1; q <= ci + 1; q++) for (let r = cj - 1; r <= cj + 1; r++) for (const b of grid.get(cellKey(q, r)) ?? []) {
      const L = lanes[b];
      for (let s = 0; s <= L.len; s += 4) {
        laneAt(L, s, run);
        const on = (run.x - ex) * dx + (run.z - ez) * dz, side = Math.abs((run.x - ex) * dz - (run.z - ez) * dx);
        if (side > far || on < on0 + side * slant || on > on1 || run.dx * dx + run.dz * dz < dot) continue;
        if (on + side * 2 < best && Math.abs(run.y - heightAt(W, true)) <= STEP) {
          best = on + side * 2;
          W.next = [b];
          W.into = s;
        }
        break;
      }
    }
  }
  for (let i = ways0; i < lanes.length; i++) lanes[i].out = lanes[i].next.map((to) => ({ to, turn: 0 }));
  // One nothing leads into is entered from the general lane that ends where it begins (only `out`, and so
  // only buses: they take a busway wherever their lane offers one).
  const fed = new Set<number>();
  for (const L of lanes) for (const b of L.next) fed.add(b);
  const open = new Map<number, number[]>(), best = new Map<number, [number, number]>();
  for (let i = ways0; i < lanes.length; i++) if (!fed.has(i)) {
    const c = cellKey(Math.floor(lanes[i].pts[0] / SC), Math.floor(lanes[i].pts[1] / SC)), v = open.get(c);
    if (v) v.push(i);
    else open.set(c, [i]);
  }
  for (let l = 0; l < ways0 && open.size; l++) {
    const p = lanes[l].pts, ci = Math.floor(p[p.length - 2] / SC), cj = Math.floor(p[p.length - 1] / SC);
    for (let q = ci - 1; q <= ci + 1; q++) for (let r = cj - 1; r <= cj + 1; r++) for (const i of open.get(cellKey(q, r)) ?? []) {
      const [sx, sz, dx, dz] = head(lanes[i], false), [ex, ez, bx, bz] = head(lanes[l], true), d = Math.hypot(ex - sx, ez - sz);
      if (d > 16 || d >= (best.get(i)?.[1] ?? 99) || dx * bx + dz * bz < 0.3 || (sx - ex) * bx + (sz - ez) * bz < -4) continue;
      if (Math.abs(heightAt(lanes[l], true) - heightAt(lanes[i], false)) <= STEP) best.set(i, [l, d]);
    }
  }
  for (const [i, [l]] of best) lanes[l].out.push({ to: i, turn: 0 });
  // General lanes alongside a busway (same heading, within the carriageway).
  // (busway points by 32 m cell: a point within 16 m is in the 3 x 3 cells round the lane's middle)
  // (x, z and the step to the next point, four numbers a point)
  const wayPts = new Map<number, number[]>();
  for (let w = ways0; w < lanes.length; w++) {
    const p = lanes[w].pts;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const k = cellKey(Math.floor(p[i] / SC), Math.floor(p[i + 1] / SC)), wx = p[i + 2] - p[i], wz = p[i + 3] - p[i + 1];
      let v = wayPts.get(k);
      if (!v) wayPts.set(k, (v = []));
      v.push(p[i], p[i + 1], wx, wz);
    }
  }
  const mid = { x: 0, z: 0, dx: 0, dz: 0 };
  for (let l = 0; l < ways0 && wayPts.size; l++) {
    const L = lanes[l];
    laneAt(L, L.len / 2, mid);
    const ci = Math.floor(mid.x / SC), cj = Math.floor(mid.z / SC);
    let beside = false;
    for (let i = ci - 1; i <= ci + 1 && !beside; i++) for (let j = cj - 1; j <= cj + 1 && !beside; j++) {
      const v = wayPts.get(cellKey(i, j));
      if (v) for (let q = 0; q < v.length && !beside; q += 4)
        beside = Math.hypot(v[q] - mid.x, v[q + 1] - mid.z) < 16 && (v[q + 2] * mid.dx + v[q + 3] * mid.dz) / (Math.hypot(v[q + 2], v[q + 3]) || 1) > 0.8;
    }
    L.besideBusway = beside;
  }
  // Lanes that lead nowhere but off the map: peeled back from the ends.
  // (those that lead into lane b: from[into[b]] up to from[into[b + 1]])
  const left = Int32Array.from(lanes, (L) => L.next.length), into = new Int32Array(lanes.length + 1);
  for (const L of lanes) for (const b of L.next) into[b]++;
  for (let b = 0, n = 0; b < into.length; b++) into[b] = n += into[b];
  const from = new Int32Array(into[lanes.length]);
  lanes.forEach((L, i) => {
    for (const b of L.next) from[--into[b]] = i;
  });
  const peel: number[] = [];
  left.forEach((n, i) => n || peel.push(i));
  for (let q = 0; q < peel.length; q++) {
    lanes[peel[q]].dead = true;
    for (let k = into[peel[q]]; k < into[peel[q] + 1]; k++) if (--left[from[k]] === 0) peel.push(from[k]);
  }
  waysOf.set(lanes, new Raised(ways, river, hollow));
  return lanes;
}

/** Side of a square of `Raised` (m). */
const RC = 16;
/** How far off a road's edge a way on through a junction may cut its corner (m). */
const CUT_MOST = 8;
/** A corner cut over nothing is drawn in this far inside the road's edge (m), by this much at most,
 *  the points within `SPREAD` m on either side following. */
const EDGE = 0.4, PULL = 4, SPREAD = 9;

/** The roads off the ground, by place: how high they lie at a point. */
class Raised {
  private own: number[] = [];
  private grid: Map<number, number[]> | null = null;
  constructor(readonly ways: Way[], private river?: RiverDecks, readonly hollow?: (x: number, z: number) => boolean) {}
  /** The roads at (x, z), five numbers each into `out`: height there, how far (m) the point is past
   *  the road's edge (up to `CUT_MOST`; less than nothing: inside), the way to its middle, its half width. */
  at(x: number, z: number, out: number[]) {
    out.length = 0;
    const own = this.own;
    own.length = 0;
    const g = (this.grid ??= this.fill());
    for (const q of g.get(cellKey(Math.floor(x / RC), Math.floor(z / RC))) ?? []) {
      const wi = q >> 12, i = q & 4095, w = this.ways[wi], p = w.pts, ys = w.ys!;
      const ax = p[i * 2], az = p[i * 2 + 1], dx = p[i * 2 + 2] - ax, dz = p[i * 2 + 3] - az;
      const l = Math.hypot(dx, dz) || 1, u = ((x - ax) * dx + (z - az) * dz) / (l * l), t = Math.max(0, Math.min(1, u));
      // (the road ends square: beyond its end is off it)
      const over = (i === 0 && u < 0) || (i === ys.length - 2 && u > 1) ? Math.abs(u - t) * l : 0;
      const cx = ax + dx * t, cz = az + dz * t, past = Math.max(Math.hypot(cx - x, cz - z) - w.width / 2, over);
      if (past > CUT_MOST) continue;
      // (of a road's pieces the nearest one tells: a wide road's others reach here too)
      const d = Math.hypot(cx - x, cz - z);
      let k = own.indexOf(wi);
      if (k >= 0 && Math.hypot(out[k * 5 + 2], out[k * 5 + 3]) <= d) continue;
      if (k < 0) k = own.push(wi) - 1;
      const y = ys[i] + (ys[i + 1] - ys[i]) * t;
      out[k * 5] = (this.river?.ways.has(wi) ? y + leanAt(cx, cz, x, z, y) : y) + ROAD_TOP;
      out[k * 5 + 1] = past;
      out[k * 5 + 2] = cx - x;
      out[k * 5 + 3] = cz - z;
      out[k * 5 + 4] = w.width / 2;
    }
  }
  /** The same of the streets `own` alone, as if at the street's height all along. */
  streets(x: number, z: number, own: number[], out: number[]) {
    out.length = 0;
    for (const wi of own) {
      const w = this.ways[wi], p = w.pts;
      let bd = Infinity, bx = 0, bz = 0;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
        const cx = p[i] + dx * t - x, cz = p[i + 1] + dz * t - z, d = Math.hypot(cx, cz);
        if (d < bd) (bd = d), (bx = cx), (bz = cz);
      }
      out.push(0, bd - w.width / 2, bx, bz, w.width / 2);
    }
  }
  /** An open cutting at (x, z): no street there. (`found`: from `at`) */
  cut(found: number[]) {
    for (let k = 0; k < found.length; k += 5) if (found[k] < -0.3 && found[k + 1] < -0.3 && !this.ways[this.own[k / 5]].tunnel) return true;
    return false;
  }
  private fill() {
    const g = new Map<number, number[]>();
    this.ways.forEach((w, wi) => {
      if (!w.ys) return;
      const p = w.pts, r = w.width / 2 + CUT_MOST;
      for (let i = 0; i + 1 < w.ys.length; i++)
        for (let a = Math.floor((Math.min(p[i * 2], p[i * 2 + 2]) - r) / RC); a <= Math.floor((Math.max(p[i * 2], p[i * 2 + 2]) + r) / RC); a++)
          for (let b = Math.floor((Math.min(p[i * 2 + 1], p[i * 2 + 3]) - r) / RC); b <= Math.floor((Math.max(p[i * 2 + 1], p[i * 2 + 3]) + r) / RC); b++) {
            const k = cellKey(a, b), l = g.get(k);
            if (l) l.push(wi * 4096 + i);
            else g.set(k, [wi * 4096 + i]);
          }
    });
    return g;
  }
}
const waysOf = new WeakMap<Lane[], Raised>();

/**
 * Lays a way on between two lanes on the roads it crosses, where any of them is off the ground (a
 * straight line of height between its ends runs through a deck that arches or a ramp that starts
 * late), and keeps it on them (a curve cuts the corner: over nothing, up there).
 */
export function layCurve(lanes: Lane[], A: Lane, B: Lane, c: Curve): Curve {
  const R = waysOf.get(lanes);
  if (!R) return c;
  if (!A.ys && !B.ys) {
    // (in the street: only where it crosses an open channel and the corner is cut over the water)
    let over = false;
    for (let i = 1; R.hollow && !over && i < c.cum.length - 1; i++) over = R.hollow(c.pts[i * 2], c.pts[i * 2 + 1]);
    if (!over) return c;
  }
  // the same line with a point every 1.5 m at least
  const xs: number[] = [], line: number[] = [], n = c.cum.length;
  for (let i = 0; i < n; i++) {
    const m = i ? Math.max(1, Math.ceil((c.cum[i] - c.cum[i - 1]) / 1.5)) : 1;
    for (let k = i ? 1 : m; k <= m; k++) {
      const t = k / m, j = Math.max(0, i - 1), mix = (v: Float32Array, s = 1, o = 0) => v[j * s + o] + (v[i * s + o] - v[j * s + o]) * t;
      xs.push(mix(c.pts, 2), mix(c.pts, 2, 1));
      line.push(mix(c.ys));
    }
  }
  let ys = heights(R, xs, line);
  for (let k = 0; k < 3 && pullIn(R, xs, ys, [A.way, B.way]); k++) ys = heights(R, xs, line);
  c.pts = new Float32Array(xs);
  c.ys = new Float32Array(ys);
  c.cum = new Float32Array(ys.length);
  for (let i = 1; i < ys.length; i++) c.cum[i] = c.cum[i - 1] + Math.hypot(xs[i * 2] - xs[i * 2 - 2], xs[i * 2 + 1] - xs[i * 2 - 1]);
  c.len = c.cum[ys.length - 1];
  return c;
}

/** Draws the points of a line that lie past the edge of the road they are at the height of back on to
 *  it, up on a deck or down in a cutting; the ends stay. False: nothing to do. */
function pullIn(R: Raised, xs: number[], ys: number[], own: number[]): boolean {
  const n = ys.length, dx = new Float64Array(n), dz = new Float64Array(n), s = new Float64Array(n), found: number[] = [];
  for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(xs[i * 2] - xs[i * 2 - 2], xs[i * 2 + 1] - xs[i * 2 - 1]);
  let any = false;
  for (let i = 1; i < n - 1; i++) {
    if (Math.abs(ys[i]) > 0.2) R.at(xs[i * 2], xs[i * 2 + 1], found);
    else if (R.hollow?.(xs[i * 2], xs[i * 2 + 1])) R.streets(xs[i * 2], xs[i * 2 + 1], own, found);
    else continue;
    let b = -1;
    for (let k = 0; k < found.length; k += 5) if (Math.abs(found[k] - ys[i]) < 2 && (b < 0 || found[k + 1] < found[b + 1])) b = k;
    if (b < 0 || found[b + 1] <= 0) continue;
    const l = Math.hypot(found[b + 2], found[b + 3]) || 1, m = Math.min(PULL, found[b + 1] + EDGE) / l;
    any = true;
    // (the largest pull that reaches a point holds, so that they do not add up)
    for (let j = 1; j < n - 1; j++) {
      const f = m * Math.max(0, 1 - Math.abs(s[j] - s[i]) / SPREAD) * Math.min(1, Math.min(s[j], s[n - 1] - s[j]) / Math.max(1e-3, Math.min(s[i], s[n - 1] - s[i])));
      const x = found[b + 2] * f, z = found[b + 3] * f;
      if (x * x + z * z > dx[j] * dx[j] + dz[j] * dz[j]) (dx[j] = x), (dz[j] = z);
    }
  }
  // (evened out where one road's pull goes over into another's)
  for (let k = 0; any && k < 3; k++) for (const v of [dx, dz]) for (let j = 1, a = 0; j < n - 1; j++) {
    const o = v[j];
    v[j] = (a + 2 * o + v[j + 1]) / 4;
    a = o;
  }
  if (any) for (let j = 1; j < n - 1; j++) (xs[j * 2] += dx[j]), (xs[j * 2 + 1] += dz[j]);
  return any;
}

/** Heights for the points of a line from the one given at its start to the one at its end: at each
 *  the road that makes the whole way smoothest, as decks lie over streets. */
function heights(R: Raised, xs: number[], line: number[]): number[] {
  const last = line.length - 1, hs: number[][] = [], cost: number[][] = [], back: number[][] = [], on: boolean[][] = [], found: number[] = [];
  for (let i = 0; i <= last; i++) {
    // the heights to choose from: the ends are given; the roads; the street; failing them the line
    const h = [line[i]], w = [0], b = [0], o = [!i || i === last];
    if (i && i < last) {
      R.at(xs[i * 2], xs[i * 2 + 1], found);
      w[0] = 20;
      for (let k = 0; k < found.length; k += 5) h.push(found[k]), w.push(found[k + 1] > 0.05 ? 3 + 2 * found[k + 1] : 0), o.push(found[k + 1] <= 0.05);
      h.push(0);
      w.push(R.cut(found) ? 0.5 : 0.02);
      o.push(true);
    }
    if (i) {
      const ds = Math.max(0.3, Math.hypot(xs[i * 2] - xs[i * 2 - 2], xs[i * 2 + 1] - xs[i * 2 - 1])), H = hs[i - 1], W = cost[i - 1];
      for (let k = 0; k < h.length; k++) {
        let best = Infinity;
        for (let q = 0; q < H.length; q++) {
          // (steeper than a ramp: a jump)
          const up = Math.abs(h[k] - H[q]), v = W[q] + (up * up) / ds + 40 * Math.max(0, up - 0.25 * ds);
          if (v < best) (best = v), (b[k] = q);
        }
        w[k] += best;
      }
    }
    hs.push(h);
    cost.push(w);
    back.push(b);
    on.push(o);
  }
  const ys = new Array<number>(last + 1), held = new Array<boolean>(last + 1);
  for (let i = last, k = 0; i >= 0; k = back[i--][k]) (ys[i] = hs[i][k]), (held[i] = on[i][k]);
  // between the ends of roads the joint is drawn straight from one to the other
  for (let i = 1, a = 0; i <= last; i++) {
    if (!held[i]) continue;
    const d = [0];
    for (let j = a + 1; j <= i; j++) d.push(d[j - a - 1] + Math.hypot(xs[j * 2] - xs[j * 2 - 2], xs[j * 2 + 1] - xs[j * 2 - 1]));
    for (let j = a + 1; j < i; j++) ys[j] = ys[a] + ((ys[i] - ys[a]) * d[j - a]) / (d[i - a] || 1);
    a = i;
  }
  // where two roads do not meet at one height the step is rolled over, not leapt (the ends stay)
  for (let k = 0, any = true; any && k < 40; k++) {
    any = false;
    for (let i = 1; i <= last; i++) {
      const up = ys[i] - ys[i - 1], more = Math.abs(up) - 0.4 * Math.hypot(xs[i * 2] - xs[i * 2 - 2], xs[i * 2 + 1] - xs[i * 2 - 1]);
      if (more < 0.02) continue;
      const d = Math.sign(up) * more, first = i === 1, end = i === last;
      if (first && end) break;
      any = true;
      if (!first) ys[i - 1] += end ? d : d / 2;
      if (!end) ys[i] -= first ? d : d / 2;
    }
  }
  return ys;
}

/** Height of the road at a lane's start or end. */
const heightAt = (L: Lane, end: boolean) => (L.ys ? L.ys[end ? L.ys.length - 1 : 0] : 0);

/** Height of a line with heights where it passes closest to (x, z) (`flat`: of a deck level across). */
function heightOn(p: number[], ys: number[], x: number, z: number, flat = false): number {
  let bd = 1e18, y = 0, cx = x, cz = z;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / l2));
    const d = (p[i] + dx * t - x) ** 2 + (p[i + 1] + dz * t - z) ** 2;
    if (d < bd) (bd = d), (y = ys[i >> 1] + (ys[(i >> 1) + 1] - ys[i >> 1]) * t), (cx = p[i] + dx * t), (cz = p[i + 1] + dz * t);
  }
  return flat ? y + leanAt(cx, cz, x, z, y) : y;
}

/** The point `s` metres along a lane, its direction, the height of the road there and the next point of the line. */
export function laneAt(L: Pick<Lane, 'pts' | 'cum' | 'ys'>, s: number, out: { x: number; z: number; dx: number; dz: number; y?: number; i?: number }) {
  const cum = L.cum;
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= s) lo = mid;
    else hi = mid;
  }
  const seg = cum[hi] - cum[lo] || 1;
  const t = Math.min(1, Math.max(0, (s - cum[lo]) / seg));
  const x0 = L.pts[lo * 2];
  const z0 = L.pts[lo * 2 + 1];
  const x1 = L.pts[hi * 2];
  const z1 = L.pts[hi * 2 + 1];
  out.x = x0 + (x1 - x0) * t;
  out.z = z0 + (z1 - z0) * t;
  out.dx = (x1 - x0) / seg;
  out.dz = (z1 - z0) / seg;
  out.i = hi;
  out.y = L.ys ? L.ys[lo] + (L.ys[hi] - L.ys[lo]) * t : 0;
}

/** The way from the end of lane `A` (or `from` metres along it) on to lane `B`, `into` metres along it. */
export function curveTo(A: Lane, B: Lane, into = 0, from = A.len): Curve {
  const p = { x: 0, z: 0, dx: 0, dz: 0, y: 0 }, q = { x: 0, z: 0, dx: 0, dz: 0, y: 0 };
  laneAt(A, from, p);
  laneAt(B, into, q);
  const d = Math.hypot(q.x - p.x, q.z - p.z);
  const bend = Math.acos(Math.max(-1, Math.min(1, p.dx * q.dx + p.dz * q.dz)));
  // handles as an arc of that angle has them (0.39 of the chord for a right angle, 2/3 for a U-turn)
  const k = d * Math.max(0.36, ((2 / 3) * Math.tan(bend / 4)) / (Math.sin(bend / 2) || 1e9));
  const n = Math.max(2, Math.min(24, Math.ceil(d / 6) + Math.ceil(bend / 0.12) + (d > 3 && bend < 0.12 ? 3 : 0)));
  const pts = new Float32Array((n + 1) * 2), cum = new Float32Array(n + 1), ys = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
    pts[i * 2] = a * p.x + b * (p.x + p.dx * k) + c * (q.x - q.dx * k) + e * q.x;
    pts[i * 2 + 1] = a * p.z + b * (p.z + p.dz * k) + c * (q.z - q.dz * k) + e * q.z;
    ys[i] = p.y + (q.y - p.y) * t;
    if (i) cum[i] = cum[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
  }
  // the tightest bend: over any two steps of the curve
  let v = 1e9;
  for (let i = 1; i < n; i++) {
    const l1 = cum[i] - cum[i - 1] || 1e-3, l2 = cum[i + 1] - cum[i] || 1e-3;
    const cr = ((pts[i * 2] - pts[i * 2 - 2]) * (pts[i * 2 + 3] - pts[i * 2 + 1]) - (pts[i * 2 + 1] - pts[i * 2 - 1]) * (pts[i * 2 + 2] - pts[i * 2])) / (l1 * l2);
    v = Math.min(v, Math.sqrt((LATERAL * (l1 + l2)) / 2 / Math.max(1e-6, Math.abs(Math.asin(Math.max(-1, Math.min(1, cr)))))));
  }
  // (alongside the start of B: at B's height)
  if (into && B.ys) for (let i = 1; i < n; i++) if (cum[n] - cum[i] < into) {
    laneAt(B, into - (cum[n] - cum[i]), q);
    ys[i] = q.y;
  }
  return { pts, cum, ys, len: cum[n], v: Math.max(2.5, v), into };
}

/** The curve of link `t` from the end of lane `A`, made the first time it is asked for. Straight on
 *  over a sideways step (a ramp leaving, a lane gained) it runs along beside the next lane for as
 *  long as the step takes at speed, up to 60 m on an expressway and 16 m in a street. */
export function linkCurve(lanes: Lane[], A: Lane, t: Link): Curve {
  if (t.curve) return t.curve;
  const B = lanes[t.to];
  let q = curveTo(A, B, A.into);
  if (!t.turn && !A.into) {
    const fast = A.fast || B.fast, want = Math.min(A.vmax, B.vmax) * (fast ? 1 : 0.7), most = Math.min(fast ? 60 : 16, B.len * 0.6);
    for (let s = 8; q.v < want && s <= most; s += 8) {
      const r = curveTo(A, B, s);
      if (r.v > q.v) q = r;
    }
  }
  return (t.curve = layCurve(lanes, A, B, q));
}
