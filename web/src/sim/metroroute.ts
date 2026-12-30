// Where a train really runs between two stations: the line's own track (the OSM railway=subway
// ways the core hands over with `rails()`), joined to the platform tracks of the two station
// boxes. A path is resampled every STEP m along the train's centre line at the car floor's height
// (the platform floor of each box, the rails' level where the line runs in the open on its
// viaducts and bridges, eased between them over the tunnel), with the side the other
// track lies on and how far off it is (the double-track tunnel's shape), and where a platform
// stands beside the track (the tunnel is left open there for the platform outside the car).
//
// Coordinates: world x, z (metres east / south of the map origin as the core has them), y up.
// Car frame: +z the way the train runs, +x its left-hand side; heading yaw as everywhere in the
// game (forward = (sin yaw, cos yaw)), so the left-hand side is (cos yaw, -sin yaw).
import type { StopBox } from '../render/station';
import { RailLevels } from '../render/raillevel';
import { BOGIE, boxToWorld, boxYaw, doorLz } from './boxline';
import { doorX } from './platform';
import { RAIL_CLEAR, RAIL_STRAIGHT } from './railclear';

export const STEP = 2;
/** Platform track straight beyond each box end before the path leaves for the real track. */
const LEAD = 15;
const leadOf = (b: StopBox, end: number) => RAIL_STRAIGHT.find((r) => r[0] === b.line && r[1] === b.name && r[2] === end)?.[3] ?? LEAD;
/** Straight run kept behind and beyond the stops at either end of a path (tunnel drawn there). */
const TAIL = 200;
/** Track centres of a double-track tunnel (m). */
export const TUNNEL_GAP = 4.0;

export interface Path {
  n: number;
  /** Spacing of the samples (about STEP m: the path's length split evenly). */
  step: number;
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
  yaw: Float64Array;
  /** Signed lateral place of the other track (car frame x, + left). */
  ut: Float32Array;
  /** Side a platform stands on here (car frame: +1 left, -1 right, 0 none). */
  cut: Int8Array;
  /** 1 where the height is given: beside the platforms, and on the line's track in the open. */
  held: Uint8Array;
  /** Length (m). */
  len: number;
  /** The real track was not found between the boxes (a smooth curve stands in). */
  fallback: boolean;
}

export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Grade (rise per metre run). */
  grade: number;
}

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const angLerp = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

/** Track i's centre line across the box (local x). */
export const trackX = (b: StopBox, i: number) => (i === 0 ? 1 : -1) * b.track;
/** Heading of a train on track i of box b (at local z, where the platform is curved). */
export const trackYaw = (b: StopBox, i: number, lz = 0) => boxYaw(b, lz) + (b.run[i] > 0 ? 0 : Math.PI);
/** Points along box b, `lx` off its middle line, from local z z0 to z1: the two ends of a straight platform, a point every 2 m of a curved one. */
function boxRun(b: StopBox, lx: number, z0: number, z1: number): P2[] {
  const n = b.axis ? Math.ceil(Math.abs(z1 - z0) / 2) : 1;
  return Array.from({ length: n + 1 }, (_, k) => boxToWorld(b, lx, z0 + ((z1 - z0) * k) / n));
}
/** How far along track i of box b car c's middle stands past the train's, stopped, the way +z (cars are spaced along the doors: on a curve the track beside them is a little longer or shorter). */
export function carArc(b: StopBox, i: number, c: number): number {
  const o = (c + 0.5) * 20 - b.ncar * 10;
  if (!b.axis) return o;
  const D = doorX(b, i);
  return Math.sign(o) * arc(boxRun(b, trackX(b, i), doorLz(b, D, b.stopZ), doorLz(b, D, b.stopZ + o)));
}
/** How far along track i lies the stop of box b from local z z0. */
const stopS = (b: StopBox, i: number, z0: number) => arc(boxRun(b, trackX(b, i), z0, doorLz(b, doorX(b, i), b.stopZ)));
/** Side box b's platform lies on from track i, car frame (+1 left). */
export const platSideOf = (b: StopBox, i: number) => -(i === 0 ? 1 : -1) * (b.side ? -1 : 1) * b.run[i];

/** A car with its middle at s on a path: held to it by its bogies. */
export function carPoseAt(p: Path, s: number, o?: Pose): Pose {
  const r = poseAt(p, s + BOGIE, o), x = r.x, y = r.y, z = r.z;
  poseAt(p, s - BOGIE, r);
  const dx = x - r.x, dz = z - r.z;
  if (Math.hypot(dx, dz) < BOGIE) return poseAt(p, s, r);
  r.yaw = Math.atan2(dx, dz);
  r.grade = (y - r.y) / Math.hypot(dx, dz);
  r.x += dx / 2;
  r.y = (r.y + y) / 2;
  r.z += dz / 2;
  return r;
}

/** Pose on a path at s (m from its start), clamped to its ends. */
export function poseAt(p: Path, s: number, o?: Pose): Pose {
  const f = Math.max(0, Math.min(p.n - 1.0001, s / p.step));
  const i = Math.floor(f), t = f - i;
  const r = o ?? { x: 0, y: 0, z: 0, yaw: 0, grade: 0 };
  r.x = p.x[i] + (p.x[i + 1] - p.x[i]) * t;
  r.y = p.y[i] + (p.y[i + 1] - p.y[i]) * t;
  r.z = p.z[i] + (p.z[i + 1] - p.z[i]) * t;
  r.yaw = angLerp(p.yaw[i], p.yaw[i + 1], t);
  r.grade = (p.y[i + 1] - p.y[i]) / p.step;
  return r;
}

// ------------------------------------------------------------------ the track network

interface Graph {
  x: number[];
  z: number[];
  adj: number[][];
}

/** The rail ways of the loaded map, a graph per line, built when first asked for. */
export class RailNet {
  private ways: { line: number; pts: number[] }[] = [];
  private graphs = new Map<number, Graph>();

  /** Rail levels where the line is in the open. */
  readonly levels: RailLevels | null;

  /** Where the tunnels give way (sim/railclear.ts). */
  clear = RAIL_CLEAR;

  /** `flat`: Game.rails(); `tracks`: Game.rail_tracks(). */
  constructor(flat: Float32Array, tracks?: Float32Array | null) {
    this.levels = tracks?.length ? new RailLevels(tracks) : null;
    let o = 0;
    while (o + 2 <= flat.length) {
      const line = flat[o], n = flat[o + 1];
      o += 2;
      this.ways.push({ line, pts: Array.from(flat.subarray(o, o + 2 * n)) });
      o += 2 * n;
    }
  }

  get count() {
    return this.ways.length;
  }

  /** Vertices of line `line`'s ways merged where they meet (tile cuts, switches). */
  graph(line: number): Graph {
    let g = this.graphs.get(line);
    if (g) return g;
    g = { x: [], z: [], adj: [] };
    const cell = new Map<string, number[]>();
    const key = (x: number, z: number) => `${Math.floor(x)},${Math.floor(z)}`;
    const node = (x: number, z: number) => {
      const cx = Math.floor(x), cz = Math.floor(z);
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          for (const k of cell.get(`${cx + a},${cz + b}`) ?? []) if (Math.hypot(g!.x[k] - x, g!.z[k] - z) < 0.6) return k;
        }
      const k = g!.x.length;
      g!.x.push(x);
      g!.z.push(z);
      g!.adj.push([]);
      const kk = key(x, z);
      const l = cell.get(kk);
      if (l) l.push(k);
      else cell.set(kk, [k]);
      return k;
    };
    for (const w of this.ways) {
      if (w.line !== line) continue;
      let prev = -1;
      for (let j = 0; j < w.pts.length; j += 2) {
        const k = node(w.pts[j], w.pts[j + 1]);
        if (prev >= 0 && prev !== k) {
          if (!g.adj[prev].includes(k)) g.adj[prev].push(k);
          if (!g.adj[k].includes(prev)) g.adj[k].push(prev);
        }
        prev = k;
      }
    }
    this.graphs.set(line, g);
    return g;
  }

  /**
   * The track of `line` from point a (heading ha) to point b (heading hb): a polyline from the
   * point on the track nearest a (running the way ha points) to the one nearest b, never turning
   * back nor through a sharper bend than a switch. null where no such run is on the map.
   */
  route(line: number, ax: number, az: number, ha: number, bx: number, bz: number, hb: number): [number, number][] | null {
    const g = this.graph(line);
    if (!g.x.length) return null;
    const snap = (px: number, pz: number, h: number) => {
      const hx = Math.sin(h), hz = Math.cos(h);
      let best: { u: number; v: number; x: number; z: number; t: number; d: number } | null = null;
      for (let u = 0; u < g.x.length; u++) {
        for (const v of g.adj[u]) {
          const dx = g.x[v] - g.x[u], dz = g.z[v] - g.z[u], l = Math.hypot(dx, dz);
          if (l < 1e-3 || (dx * hx + dz * hz) / l < 0.7) continue; // oriented u -> v along h only
          const t = Math.max(0, Math.min(1, ((px - g.x[u]) * dx + (pz - g.z[u]) * dz) / (l * l)));
          const qx = g.x[u] + dx * t, qz = g.z[u] + dz * t;
          const d = Math.hypot(px - qx, pz - qz);
          if (d < 45 && (!best || d < best.d)) best = { u, v, x: qx, z: qz, t, d };
        }
      }
      return best;
    };
    const S = snap(ax, az, ha), T = snap(bx, bz, hb);
    if (!S || !T) return null;
    if (S.u === T.u && S.v === T.v && T.t >= S.t) return [[S.x, S.z], [T.x, T.z]];
    // A* over directed edges (u -> v), the turn at each node no sharper than ~40 degrees.
    const N = g.x.length;
    const id = (u: number, v: number) => u * N + v;
    const cost = new Map<number, number>();
    const from = new Map<number, number>();
    const heap: [number, number, number, number][] = []; // f, g, u, v
    const push = (e: [number, number, number, number]) => {
      heap.push(e);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    };
    const hdist = (k: number) => Math.hypot(g.x[k] - T.x, g.z[k] - T.z);
    const g0 = Math.hypot(g.x[S.v] - S.x, g.z[S.v] - S.z);
    cost.set(id(S.u, S.v), g0);
    from.set(id(S.u, S.v), -1);
    push([g0 + hdist(S.v), g0, S.u, S.v]);
    let found = -1;
    for (let it = 0; heap.length && it < 400000; it++) {
      const [, gc, u, v] = pop();
      const e = id(u, v);
      if (gc > (cost.get(e) ?? Infinity) + 1e-6) continue;
      if (u === T.u && v === T.v) {
        found = e;
        break;
      }
      const ix = g.x[v] - g.x[u], iz = g.z[v] - g.z[u], il = Math.hypot(ix, iz) || 1;
      for (const w of g.adj[v]) {
        if (w === u) continue;
        const ox = g.x[w] - g.x[v], oz = g.z[w] - g.z[v], ol = Math.hypot(ox, oz) || 1;
        if ((ix * ox + iz * oz) / (il * ol) < 0.766) continue;
        const nc = gc + ol, ne = id(v, w);
        if (nc < (cost.get(ne) ?? Infinity)) {
          cost.set(ne, nc);
          from.set(ne, e);
          push([nc + hdist(w), nc, v, w]);
        }
      }
    }
    if (found < 0) return null;
    // The head node of each edge from S's to T's; T's own head lies past T.
    const nodes: number[] = [];
    for (let e = found; e >= 0; e = from.get(e) ?? -1) nodes.push(e % N);
    nodes.reverse();
    nodes.pop();
    const out: [number, number][] = [[S.x, S.z]];
    for (const k of nodes) out.push([g.x[k], g.z[k]]);
    out.push([T.x, T.z]);
    return out;
  }
}


// ------------------------------------------------------------------ building a path

type P2 = [number, number];

/** Points of a cubic Hermite curve from a (heading ha) to b (heading hb), about every metre (a itself left out). */
function hermite(a: P2, ha: number, b: P2, hb: number, out: P2[]) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const t0x = Math.sin(ha) * d, t0z = Math.cos(ha) * d, t1x = Math.sin(hb) * d, t1z = Math.cos(hb) * d;
  const n = Math.max(2, Math.ceil(d));
  for (let k = 1; k <= n; k++) {
    const t = k / n, t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
    out.push([h00 * a[0] + h10 * t0x + h01 * b[0] + h11 * t1x, h00 * a[1] + h10 * t0z + h01 * b[1] + h11 * t1z]);
  }
}

/** Arc length of a polyline. */
function arc(pts: P2[]) {
  let l = 0;
  for (let k = 1; k < pts.length; k++) l += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  return l;
}

/** The point `d` m along a polyline, the index of the vertex after it, and the heading there. */
function along(pts: P2[], d: number): { p: P2; i: number; h: number } {
  let acc = 0;
  for (let k = 1; k < pts.length; k++) {
    const [ax, az] = pts[k - 1], [bx, bz] = pts[k];
    const l = Math.hypot(bx - ax, bz - az);
    if (acc + l >= d && l > 1e-6) {
      const t = (d - acc) / l;
      return { p: [ax + (bx - ax) * t, az + (bz - az) * t], i: k, h: Math.atan2(bx - ax, bz - az) };
    }
    acc += l;
  }
  const n = pts.length;
  return { p: pts[n - 1], i: n - 1, h: Math.atan2(pts[n - 1][0] - pts[n - 2][0], pts[n - 1][1] - pts[n - 2][1]) };
}

/** The polyline resampled evenly, about every STEP m; the spacing. */
function resample(pts: P2[]): { pts: P2[]; step: number } {
  const L = arc(pts);
  const n = Math.max(1, Math.round(L / STEP));
  const step = L / n;
  const out: P2[] = [pts[0]];
  let k = 1, acc = 0;
  for (let j = 1; j < n; j++) {
    const want = j * step;
    for (;;) {
      const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      if (acc + l >= want || k === pts.length - 1) {
        const t = l > 1e-9 ? (want - acc) / l : 0;
        out.push([pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * t, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * t]);
        break;
      }
      acc += l;
      k++;
    }
  }
  out.push(pts[pts.length - 1]);
  return { pts: out, step };
}

/**
 * Light smoothing between two indices: takes the corners off the OSM polyline. Its strength fades
 * in over `fade` samples from either end, so the curve leaves the straight platform tracks
 * without a kink.
 */
function relax(pts: P2[], i0: number, i1: number, passes: number, fade = 25) {
  for (let it = 0; it < passes; it++) {
    let px = pts[i0][0], pz = pts[i0][1];
    for (let k = i0 + 1; k < i1; k++) {
      const cx = pts[k][0], cz = pts[k][1];
      const w = 0.25 * Math.min(1, (k - i0) / fade, (i1 - k) / fade);
      pts[k] = [w * px + (1 - 2 * w) * cx + w * pts[k + 1][0], w * pz + (1 - 2 * w) * cz + w * pts[k + 1][1]];
      px = cx;
      pz = cz;
    }
  }
}

/** Other track's side (car frame, +1 left) for a train on track i running `dir` along its box. */
const otherSide = (i: number, dir: number) => -(i === 0 ? 1 : -1) * dir;

/**
 * A stretch of a path along one box's track: s range, floor height, where the other track is,
 * and the s range beside the platform (with the side it is on, or 0 to leave the tunnel closed).
 */
interface Stretch {
  sIn: number;
  sOut: number;
  y: number;
  ut: number;
  cutA: number;
  cutB: number;
  cut: number;
}

/** A box stretch: the path runs `dir` along track i of b, local z0 at s0. */
function stretch(b: StopBox, i: number, dir: number, s0: number, z0: number, sIn: number, sOut: number, platform: boolean): Stretch {
  const sa = s0 + (-b.hz - z0) * dir, sb = s0 + (b.hz - z0) * dir;
  return {
    sIn, sOut, y: b.y0, ut: otherSide(i, dir) * 2 * b.track,
    cutA: Math.min(sa, sb), cutB: Math.max(sa, sb),
    cut: platform ? -(i === 0 ? 1 : -1) * (b.side ? -1 : 1) * dir : 0,
  };
}

/** Rail heads over the core's rail level (render/railway.ts), and the car floor over them, are the
 *  platforms' of the elevated stations (kta-core subway.rs RAIL_BELOW). */
const FLOOR_OVER = 1.365;
/** A path has to follow a track in the open this far for it to be the line's own (m). */
const OPEN_MIN = 80;

/** The car floor's height where the path runs along the line's track in the open, else NaN. */
function openFloor(p: Path, levels: RailLevels): Float64Array {
  const y = new Float64Array(p.n);
  for (let k = 0; k < p.n; k++) y[k] = levels.at(p.x[k], p.z[k], Math.sin(p.yaw[k]), Math.cos(p.yaw[k])) + FLOOR_OVER;
  for (let k = 0; k < p.n; ) {
    let e = k;
    while (e < p.n && !Number.isNaN(y[e])) e++;
    if (e > k && (e - k) * p.step < OPEN_MIN) y.fill(NaN, k, e);
    k = Math.max(e, k + 1);
  }
  return y;
}

/** The path from its plan view and its box stretches: heights and tunnel shape eased between them. */
function finish(pts: P2[], step: number, st: Stretch[], fallback: boolean, levels: RailLevels | null = null, clear: number[][] = []): Path {
  const n = pts.length;
  const p: Path = {
    n, step, x: new Float64Array(n), y: new Float64Array(n), z: new Float64Array(n), yaw: new Float64Array(n),
    ut: new Float32Array(n), cut: new Int8Array(n), held: new Uint8Array(n), len: (n - 1) * step, fallback,
  };
  for (let k = 0; k < n; k++) {
    p.x[k] = pts[k][0];
    p.z[k] = pts[k][1];
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
    p.yaw[k] = Math.atan2(b[0] - a[0], b[1] - a[1]);
  }
  const ms = [...st].sort((a, b) => a.sIn - b.sIn);
  const open = levels ? openFloor(p, levels) : null;
  // the next sample with a level at or past each, for the easing between
  const next = new Int32Array(n).fill(-1);
  for (let k = n - 1, j = -1; open && k >= 0; k--) {
    if (!Number.isNaN(open[k])) j = k;
    next[k] = j;
  }
  let last = -1;
  for (let k = 0; k < n; k++) {
    if (open && !Number.isNaN(open[k])) last = k;
    const s = k * step;
    let y = ms[0].y, ut = ms[0].ut;
    for (let j = 0; j < ms.length; j++) {
      const m = ms[j], nx = ms[j + 1];
      if (s <= m.sOut || !nx) {
        y = m.y;
        ut = m.ut;
        break;
      }
      if (s < nx.sIn) {
        // In the tunnel between two boxes: the floor eases from one to the other; the tube
        // narrows to the double-track section 120 m out of each box.
        const L = nx.sIn - m.sOut, u = (s - m.sOut) / L;
        y = m.y + (nx.y - m.y) * smooth(u);
        // in the open between them: the rails' level; before, after and between such stretches
        // eased from one to the other
        if (open) {
          const a = last >= 0 && last * step > m.sOut ? last : -1;
          const b = next[k] >= 0 && next[k] * step < nx.sIn ? next[k] : -1;
          if (a === k) y = open[k];
          else if (a >= 0 || b >= 0) {
            const s0 = a >= 0 ? a * step : m.sOut, s1 = b >= 0 ? b * step : nx.sIn;
            const y0 = a >= 0 ? open[a] : m.y, y1 = b >= 0 ? open[b] : nx.y;
            y = y0 + (y1 - y0) * smooth((s - s0) / (s1 - s0));
          }
        }
        const sa = Math.sign(m.ut) || 1, sb = Math.sign(nx.ut) || 1;
        if (sa === sb && L > 240) {
          const mid = sa * TUNNEL_GAP;
          ut = s - m.sOut < L / 2 ? m.ut + (mid - m.ut) * smooth((s - m.sOut) / 120) : mid + (nx.ut - mid) * smooth((s - (nx.sIn - 120)) / 120);
        } else ut = m.ut + (nx.ut - m.ut) * smooth(u);
        break;
      }
    }
    p.y[k] = y;
    p.ut[k] = ut;
    p.held[k] = ms.some((m) => s >= m.sIn && s <= m.sOut) || (open && open[k] === y) ? 1 : 0;
    for (const q of ms) if (q.cut && s >= q.cutA && s <= q.cutB) p.cut[k] = q.cut;
  }
  if (clear.length) giveWay(p, clear);
  return p;
}

/** The steepest a tunnel goes to keep clear of something: the lines' own limit where that is enough (rise per metre run). */
const GRADES = [0.035, 0.045, 0.06, 0.08, 0.1];

/** Takes the path under (or over) what crosses its way: `rows` as in sim/railclear.ts, its line's. */
function giveWay(p: Path, rows: number[][]) {
  for (const sense of [-1, 1]) {
    // (as if everything were to pass under: heights are turned over for what is passed over)
    const cap = new Float64Array(p.n).fill(Infinity);
    let any = false;
    for (const [, x, z, r, way, y] of rows) {
      if (way !== sense) continue;
      for (let k = 0; k < p.n; k++) if (Math.hypot(p.x[k] - x, p.z[k] - z) <= r) (cap[k] = Math.min(cap[k], -y * sense)), (any = true);
    }
    if (!any) continue;
    let lim = cap;
    for (const g of GRADES) {
      lim = cap.slice();
      for (let k = 1; k < p.n; k++) lim[k] = Math.min(lim[k], lim[k - 1] + g * p.step);
      for (let k = p.n - 2; k >= 0; k--) lim[k] = Math.min(lim[k], lim[k + 1] + g * p.step);
      if (!p.held.some((h, k) => h && lim[k] < -p.y[k] * sense - 0.02)) break;
    }
    // (no steeper than that out of a platform, whatever is left in the way)
    const top = GRADES[GRADES.length - 1], reach = p.y.map((v, k) => (p.held[k] ? -v * sense : -Infinity));
    for (let k = 1; k < p.n; k++) reach[k] = Math.max(reach[k], reach[k - 1] - top * p.step);
    for (let k = p.n - 2; k >= 0; k--) reach[k] = Math.max(reach[k], reach[k + 1] - top * p.step);
    const y = p.y.map((v, k) => (p.held[k] ? -v * sense : Math.min(-v * sense, Math.max(lim[k], reach[k]))));
    // the corners rounded off, over 24 m
    const R = Math.max(1, Math.round(12 / p.step));
    for (let k = 0; k < p.n; k++) {
      if (p.held[k]) continue;
      let s = 0, w = 0;
      for (let j = Math.max(0, k - R); j <= Math.min(p.n - 1, k + R); j++) {
        const q = R + 1 - Math.abs(j - k);
        s += y[j] * q;
        w += q;
      }
      p.y[k] = -(s / w) * sense;
    }
  }
}

export interface HopPath {
  path: Path;
  /** s of the train's middle where it stands at the start of the leg and at its end. */
  sA: number;
  sB: number;
}

/**
 * From track i of box A to track j of box B along the line's track: straight along A's platform
 * track from TAIL m behind the stop to LEAD m past the box end, over to the real track, along it,
 * and in along B's platform track to TAIL m past B's stop.
 */
export function hopPath(net: RailNet | null, A: StopBox, i: number, B: StopBox, j: number): HopPath {
  const dA = A.run[i], dB = B.run[j];
  const xA = trackX(A, i), xB = trackX(B, j);
  const z0A = A.stopZ - dA * (A.hz + TAIL);
  const lA = leadOf(A, dA), lB = leadOf(B, -dB);
  const zXA = dA * (A.hz + lA);
  const zXB = -dB * (B.hz + lB);
  const z1B = B.stopZ + dB * (B.hz + TAIL);
  const hA = trackYaw(A, i, zXA), hB = trackYaw(B, j, zXB);
  const pts: P2[] = boxRun(A, xA, z0A, zXA), inB = boxRun(B, xB, zXB, z1B);
  const XA = pts[pts.length - 1], XB = inB[0];
  const lenA = arc(pts), lenB = arc(inB);
  let fallback = false;
  // The real track is looked for well inside each box, where it surely runs alongside the
  // platform (a station's mapped axis can be some degrees off the track, which bends away soon
  // after some platforms: 신촌).
  const IN = 0.8;
  const QA = boxToWorld(A, xA, dA * A.hz * IN), QB = boxToWorld(B, xB, -dB * B.hz * IN);
  const r = net ? net.route(A.line, QA[0], QA[1], trackYaw(A, i, dA * A.hz * IN), QB[0], QB[1], trackYaw(B, j, -dB * B.hz * IN)) : null;
  if (r && r.length >= 2 && arc(r) > 20) {
    // Off the platform track onto the real one some way past the box end, and back the same
    // way at B (the part of the found track beside the platforms is the platform track itself).
    const L = arc(r);
    let cutA = A.hz * (1 - IN) + lA + 110, cutB = B.hz * (1 - IN) + lB + 110;
    const k = Math.min(1, (L * 0.9) / (cutA + cutB));
    cutA *= k;
    cutB *= k;
    const a = along(r, cutA), b = along(r, L - cutB);
    hermite(XA, hA, a.p, a.h, pts);
    for (let k = a.i; k < b.i; k++) pts.push(r[k]);
    pts.push(b.p);
    hermite(b.p, b.h, XB, hB, pts);
  } else {
    fallback = true;
    hermite(XA, hA, XB, hB, pts);
  }
  for (let k = 1; k < inB.length; k++) pts.push(inB[k]);
  const { pts: rs, step } = resample(pts);
  const len = (rs.length - 1) * step;
  const sXA = lenA, tailB = lenB;
  // The straight parts stay exact; only the curve between them is smoothed.
  const iA = Math.round(sXA / step), iB = rs.length - 1 - Math.round(tailB / step);
  if (iB - iA > 6) relax(rs, iA + 1, iB - 1, 24);
  const path = finish(rs, step, [stretch(A, i, dA, 0, z0A, 0, sXA, true), stretch(B, j, dB, len - tailB, zXB, len - tailB, len, true)], fallback, net?.levels, net?.clear.filter((r) => r[0] === A.line));
  // (the stops along the curve of their platforms)
  return { path, sA: stopS(A, i, z0A), sB: len - stopS(B, j, z1B) };
}

/** Straight along track i of box b, from `back` m behind its stop to `ahead` m past it. */
export function straightPath(b: StopBox, i: number, back: number, ahead: number): HopPath {
  const d = b.run[i], x = trackX(b, i);
  const z0 = b.stopZ - d * back;
  const { pts: rs, step } = resample(boxRun(b, x, z0, b.stopZ + d * ahead));
  const len = (rs.length - 1) * step;
  return { path: finish(rs, step, [stretch(b, i, d, 0, z0, 0, len, true)], false), sA: stopS(b, i, z0), sB: stopS(b, i, z0) };
}

/**
 * Back into box b on track j after turning back `turn` m past its stop on track i (j's trains
 * run the other way): from `out` m past the stop on track i, over a crossover to track j outside
 * the box, and in along track j to TAIL m past the stop. sA: the turn-back point.
 */
export function crossBackPath(b: StopBox, i: number, j: number, turn: number, out: number): HopPath {
  const d = b.run[i], xi = trackX(b, i), xj = trackX(b, j);
  // box-local z along the path, which runs -d
  const zStart = b.stopZ + d * out;
  const c0 = d * (b.hz + 130), c1 = d * (b.hz + 35);
  const zEnd = b.stopZ - d * (b.hz + TAIL);
  const pts: P2[] = [boxToWorld(b, xi, zStart), boxToWorld(b, xi, c0)];
  for (let k = 1, n = 60; k <= n; k++) pts.push(boxToWorld(b, xi + (xj - xi) * smooth(k / n), c0 + ((c1 - c0) * k) / n));
  const inn = boxRun(b, xj, c1, zEnd);
  for (let k = 1; k < inn.length; k++) pts.push(inn[k]);
  const { pts: rs, step } = resample(pts);
  const len = (rs.length - 1) * step;
  const s1 = (zStart - c0) * d;
  const s2 = len - arc(inn);
  const path = finish(rs, step, [stretch(b, i, -d, 0, zStart, 0, s1, false), stretch(b, j, -d, s2, c1, s2, len, true)], false);
  return { path, sA: (zStart - (b.stopZ + d * turn)) * d, sB: len - stopS(b, j, zEnd) };
}
