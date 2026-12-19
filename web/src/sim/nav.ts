// Route finding (길찾기): a destination picked on the full map (or set by a phone app) and the
// way there on foot, by car or by subway.
//
// - On foot: A* over the road centre lines the minimap draws (every class but the expressways
//   and the median busways), their shared OSM vertices joined, loose ends snapped to the
//   nearest vertex within a few metres (tile cuts, T-junctions drawn without a shared node).
// - By car: A* over the traffic lanes (sim/taxi.ts `route`), so one-way streets and turns
//   follow the same lane graph the traffic drives.
// - By subway: walk to the nearest exit of a station near the start, ride the lines in
//   LINE_SEQ (a stop about two minutes, a change about four), walk from the arrival
//   station's exit nearest the destination.
//
// The route is a polyline in game metres with legs; `update` follows the player along it
// (forward only, so a subway ride that jumps across the map lands on the next leg), works
// out the next turn, and finds the way again when the player leaves it.

import { laneAt, type Lane } from '../render/traffic';
import { route as laneRoute } from './taxi';
import { LINES, LINE_SEQ, LINE_BRANCH } from './stations';

export type NavMode = 'auto' | 'walk' | 'car' | 'subway';

export interface NavLeg {
  kind: 'walk' | 'car' | 'metro';
  /** Index range into the route's points (pairs). */
  i0: number;
  i1: number;
  /** Metro: line number, board and alight station names, stops ridden, direction words. */
  line?: number;
  from?: string;
  to?: string;
  stops?: number;
  toward?: string;
  /** Walk leg into or out of a station: the exit number. */
  exit?: number;
}

export interface NavRoute {
  mode: Exclude<NavMode, 'auto'>;
  pts: Float32Array;
  /** Distance along the route at each point (m). */
  cum: Float32Array;
  legs: NavLeg[];
  /** Expected time (s). */
  secs: number;
}

export interface NavStop {
  name: string;
  line: number;
  concourse: { x: number; z: number };
}

export interface NavDeps {
  /** minimap_roads: n, kind, width, then n (x, z) per road. */
  roads: Float32Array;
  /** road_ext: flags, layer, lanes, edge per road. */
  ext: Uint8Array;
  lanes: () => readonly Lane[];
  stops: () => readonly NavStop[];
  entrances: readonly { x: number; z: number; no: number }[];
}

const WALK_V = 1.3;
const CAR_V = 6.9;
const STOP_S = 120;
const CHANGE_S = 240;
const MOTORROAD = 8;
const KIND_BUS = 10;

/** Binary min-heap of (priority, id) on parallel arrays. */
class Heap {
  private f: number[] = [];
  private v: number[] = [];
  get size() {
    return this.f.length;
  }
  push(f: number, v: number) {
    const F = this.f, V = this.v;
    let i = F.length;
    F.push(f);
    V.push(v);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (F[p] <= f) break;
      F[i] = F[p];
      V[i] = V[p];
      i = p;
    }
    F[i] = f;
    V[i] = v;
  }
  pop(): number {
    const F = this.f, V = this.v;
    const top = V[0];
    const lf = F.pop()!, lv = V.pop()!;
    const n = F.length;
    if (n) {
      let i = 0;
      for (;;) {
        const a = i * 2 + 1, b = a + 1;
        let m = -1, mf = lf;
        if (a < n && F[a] < mf) (m = a), (mf = F[a]);
        if (b < n && F[b] < mf) (m = b), (mf = F[b]);
        if (m < 0) break;
        F[i] = F[m];
        V[i] = V[m];
        i = m;
      }
      F[i] = lf;
      V[i] = lv;
    }
    return top;
  }
}

/** The walking graph: nodes (x, z) and CSR adjacency with edge lengths. */
interface WalkGraph {
  x: Float32Array;
  z: Float32Array;
  off: Int32Array;
  to: Int32Array;
  len: Float32Array;
  /** Nodes bucketed in 32 m cells for the nearest-node search. */
  cells: Map<number, number[]>;
  comp: Int32Array;
}

const CELL = 32;
const ckey = (cx: number, cz: number) => (cx + 32768) * 65536 + (cz + 32768);

function buildWalk(roads: Float32Array, ext: Uint8Array): WalkGraph {
  const ids = new Map<number, number>();
  const xs: number[] = [], zs: number[] = [];
  const ea: number[] = [], eb: number[] = [];
  const node = (x: number, z: number) => {
    const k = (Math.round(x * 2) + 131072) * 262144 + (Math.round(z * 2) + 131072);
    let id = ids.get(k);
    if (id === undefined) {
      id = xs.length;
      ids.set(k, id);
      xs.push(x);
      zs.push(z);
    }
    return id;
  };
  const deg: number[] = [];
  let ri = 0;
  for (let i = 0; i < roads.length; ri++) {
    const n = roads[i++], kind = roads[i++];
    i++; // width
    const flags = ext.length ? ext[ri * 4] : 0;
    const skip = kind === KIND_BUS || (flags & MOTORROAD) !== 0;
    let prev = -1;
    for (let k = 0; k < n; k++, i += 2) {
      if (skip) continue;
      const id = node(roads[i], roads[i + 1]);
      if (prev >= 0 && prev !== id) {
        ea.push(prev);
        eb.push(id);
        deg[prev] = (deg[prev] ?? 0) + 1;
        deg[id] = (deg[id] ?? 0) + 1;
      }
      prev = id;
    }
  }
  const N = xs.length;
  const cells = new Map<number, number[]>();
  for (let v = 0; v < N; v++) {
    const k = ckey(Math.floor(xs[v] / CELL), Math.floor(zs[v] / CELL));
    let c = cells.get(k);
    if (!c) cells.set(k, (c = []));
    c.push(v);
  }
  // Loose ends (degree 1): join to the nearest other node within 6 m that is not already a
  // neighbour (ways cut at tile edges, a lane ending beside a street's vertex).
  const SNAP = 6;
  const loose: number[] = [];
  for (let v = 0; v < N; v++) if ((deg[v] ?? 0) === 1) loose.push(v);
  // neighbour lists for the loose ends only (one pass over the edges)
  const nb = new Map<number, number>();
  for (const v of loose) nb.set(v, -1);
  for (let e = 0; e < ea.length; e++) {
    if (nb.has(ea[e])) nb.set(ea[e], eb[e]);
    if (nb.has(eb[e])) nb.set(eb[e], ea[e]);
  }
  for (const v of loose) {
    const cx = Math.floor(xs[v] / CELL), cz = Math.floor(zs[v] / CELL);
    let best = -1, bd = SNAP;
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const c = cells.get(ckey(cx + dx, cz + dz));
        if (!c) continue;
        for (const u of c) {
          if (u === v || u === nb.get(v)) continue;
          const d = Math.hypot(xs[u] - xs[v], zs[u] - zs[v]);
          if (d < bd) (bd = d), (best = u);
        }
      }
    if (best >= 0) {
      ea.push(v);
      eb.push(best);
    }
  }
  // CSR
  const cnt = new Int32Array(N + 1);
  for (let e = 0; e < ea.length; e++) {
    cnt[ea[e] + 1]++;
    cnt[eb[e] + 1]++;
  }
  for (let v = 0; v < N; v++) cnt[v + 1] += cnt[v];
  const off = cnt.slice();
  const fill = cnt.slice(0, N);
  const to = new Int32Array(ea.length * 2), len = new Float32Array(ea.length * 2);
  for (let e = 0; e < ea.length; e++) {
    const a = ea[e], b = eb[e], l = Math.hypot(xs[a] - xs[b], zs[a] - zs[b]);
    to[fill[a]] = b;
    len[fill[a]++] = l;
    to[fill[b]] = a;
    len[fill[b]++] = l;
  }
  // connected components (to pick start and end nodes that can reach each other)
  const comp = new Int32Array(N).fill(-1);
  const stack: number[] = [];
  let nc = 0;
  for (let s = 0; s < N; s++) {
    if (comp[s] >= 0) continue;
    comp[s] = nc;
    stack.push(s);
    while (stack.length) {
      const v = stack.pop()!;
      for (let e = off[v]; e < off[v + 1]; e++) if (comp[to[e]] < 0) (comp[to[e]] = nc), stack.push(to[e]);
    }
    nc++;
  }
  return { x: Float32Array.from(xs), z: Float32Array.from(zs), off, to, len, cells, comp };
}

export class Nav {
  mode: NavMode = 'auto';
  dest: { x: number; z: number; label: string } | null = null;
  route: NavRoute | null = null;
  /** Index (point pair) the player has got to along the route. */
  at = 0;
  /** The next instruction ("80 m 앞 오른쪽"), and a short summary ("도보 1.2 km · 15분"). */
  say = '';
  sum = '';
  /** Bumped whenever the route changes (the map and the markers redraw). */
  rev = 0;
  /** Set once the destination is reached (cleared on the next destination). */
  arrived = false;
  private walk: WalkGraph | null = null;
  private off = 0;
  private lastFind = -1e9;
  private compSize: Int32Array | null = null;
  /** The destination the current route was found for. */
  private routeFor: { x: number; z: number } | null = null;

  constructor(private d: NavDeps) {}

  private graph(): WalkGraph {
    if (!this.walk) {
      this.walk = buildWalk(this.d.roads, this.d.ext);
      const sz = new Int32Array(this.walk.x.length);
      for (const c of this.walk.comp) sz[c]++;
      this.compSize = sz;
    }
    return this.walk;
  }

  /** Graph size and connectivity (debug). */
  stats() {
    const g = this.graph();
    const big = this.compSize ? Math.max(...this.compSize) : 0;
    return { nodes: g.x.length, edges: g.to.length / 2, largestShare: +(big / g.x.length).toFixed(3) };
  }

  /**
   * The node nearest (x, z) within `r` m: in component `comp` when given (the start's, so the
   * end can always be reached), else in a big enough one. The search widens up to `r`.
   */
  private nearNode(x: number, z: number, r = 160, comp = -1): number {
    const g = this.graph();
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let rr = Math.min(r, 160); ; rr = Math.min(r, rr * 2)) {
      const k = Math.ceil(rr / CELL);
      let best = -1, bd = rr;
      for (let dz = -k; dz <= k; dz++)
        for (let dx = -k; dx <= k; dx++) {
          const c = g.cells.get(ckey(cx + dx, cz + dz));
          if (!c) continue;
          for (const u of c) {
            if (comp >= 0 ? g.comp[u] !== comp : this.compSize![g.comp[u]] < 200) continue;
            const d = Math.hypot(g.x[u] - x, g.z[u] - z);
            if (d < bd) (bd = d), (best = u);
          }
        }
      if (best >= 0 || rr >= r) return best;
    }
  }

  /** On-foot path from (x0, z0) to (x1, z1): x, z pairs (ends included), or null. */
  walkPath(x0: number, z0: number, x1: number, z1: number): number[] | null {
    const g = this.graph();
    const a = this.nearNode(x0, z0, 400);
    // the end in the start's own piece of the network (a footpath island near the destination
    // would otherwise leave no way at all)
    const b = a < 0 ? -1 : this.nearNode(x1, z1, 1200, g.comp[a]);
    if (a < 0 || b < 0) return Math.hypot(x1 - x0, z1 - z0) < 250 ? [x0, z0, x1, z1] : null;
    const N = g.x.length;
    const gs = new Float64Array(N).fill(Infinity);
    const prev = new Int32Array(N).fill(-1);
    const h = new Heap();
    gs[a] = 0;
    h.push(0, a);
    const bx = g.x[b], bz = g.z[b];
    let n = 0;
    while (h.size && n++ < 2_000_000) {
      const v = h.pop();
      if (v === b) break;
      const gv = gs[v];
      for (let e = g.off[v]; e < g.off[v + 1]; e++) {
        const u = g.to[e], ng = gv + g.len[e];
        if (ng < gs[u]) {
          gs[u] = ng;
          prev[u] = v;
          h.push(ng + Math.hypot(g.x[u] - bx, g.z[u] - bz), u);
        }
      }
    }
    if (gs[b] === Infinity) return null;
    const out: number[] = [];
    for (let v = b; v >= 0; v = prev[v]) out.push(g.z[v], g.x[v]);
    out.push(z0, x0);
    out.reverse();
    out.push(x1, z1);
    return out;
  }

  /** By car from (x0, z0) heading (hx, hz) (0, 0: any) to near (x1, z1): x, z pairs, or null. */
  carPath(x0: number, z0: number, hx: number, hz: number, x1: number, z1: number): number[] | null {
    const ls = this.d.lanes();
    if (!ls.length) return null;
    const pick = (x: number, z: number, hx: number, hz: number, maxD: number) => {
      let best: { lane: number; s: number; f: number } | null = null;
      for (let li = 0; li < ls.length; li++) {
        const L = ls[li];
        if (L.busOnly) continue;
        if (Math.abs(L.pts[0] - x) > L.len + maxD || Math.abs(L.pts[1] - z) > L.len + maxD) continue;
        for (let i = 0; i + 3 < L.pts.length; i += 2) {
          const ax = L.pts[i], az = L.pts[i + 1], dx = L.pts[i + 2] - ax, dz = L.pts[i + 3] - az;
          const l2 = dx * dx + dz * dz || 1;
          const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
          const d = Math.hypot(ax + dx * u - x, az + dz * u - z);
          if (d > maxD) continue;
          // facing the other way costs as much as 12 m off
          const l = Math.sqrt(l2);
          const turn = hx || hz ? (1 - (dx * hx + dz * hz) / l) * 6 : 0;
          const f = d + turn;
          if (!best || f < best.f) best = { lane: li, s: L.cum[i >> 1] + u * l, f };
        }
      }
      return best;
    };
    const a = pick(x0, z0, hx, hz, 40), b = pick(x1, z1, 0, 0, 120);
    if (!a || !b) return null;
    const tmp = { x: 0, z: 0, dx: 0, dz: 0 };
    const out: number[] = [x0, z0];
    const along = (li: number, s0: number, s1: number) => {
      const L = ls[li];
      laneAt(L, s0, tmp);
      out.push(tmp.x, tmp.z);
      for (let k = 0; k < L.cum.length; k++) if (L.cum[k] > s0 && L.cum[k] < s1) out.push(L.pts[k * 2], L.pts[k * 2 + 1]);
      laneAt(L, s1, tmp);
      out.push(tmp.x, tmp.z);
    };
    if (a.lane === b.lane && b.s > a.s + 5) {
      along(a.lane, a.s, b.s);
    } else {
      const r = laneRoute(ls, a.lane, b.lane);
      if (!r) return null;
      along(a.lane, a.s, ls[a.lane].len);
      for (let k = 0; k < r.length - 1; k++) along(r[k], 0, ls[r[k]].len);
      along(b.lane, 0, b.s);
    }
    out.push(x1, z1);
    return out;
  }

  /** Stations near (x, z) with an exit: name, line, the exit nearest the point, metres to it. */
  private stationsNear(x: number, z: number, r: number) {
    const out: { name: string; line: number; ex: number; ez: number; no: number; d: number }[] = [];
    for (const s of this.d.stops()) {
      if (Math.hypot(s.concourse.x - x, s.concourse.z - z) > r + 300) continue;
      let best: { x: number; z: number; no: number } | null = null, bd = Infinity;
      for (const e of this.d.entrances) {
        if (Math.hypot(e.x - s.concourse.x, e.z - s.concourse.z) > 320) continue;
        const d = Math.hypot(e.x - x, e.z - z);
        if (d < bd) (bd = d), (best = e);
      }
      if (best && bd < r) out.push({ name: s.name.replace(/역$/, ''), line: s.line, ex: best.x, ez: best.z, no: best.no, d: bd });
    }
    return out.sort((a, b) => a.d - b.d);
  }

  /** Fewest-time ride between two stations over LINE_SEQ: legs of [line, from, to, stops, toward]. */
  private ride(from: string, to: string) {
    // nodes "line|name"; edges along each run, changes between lines at one name
    const adj = new Map<string, [string, number][]>();
    const add = (a: string, b: string, w: number) => {
      let l = adj.get(a);
      if (!l) adj.set(a, (l = []));
      l.push([b, w]);
    };
    const byName = new Map<string, string[]>();
    const runs: [number, string[]][] = [];
    for (const [k, seq] of Object.entries(LINE_SEQ)) runs.push([+k, seq]);
    for (const [k, bs] of Object.entries(LINE_BRANCH)) for (const b of bs) runs.push([+k, b]);
    for (const [ln, seq] of runs)
      for (let i = 0; i < seq.length; i++) {
        const id = `${ln}|${seq[i]}`;
        const l = byName.get(seq[i]) ?? [];
        if (!l.includes(id)) l.push(id);
        byName.set(seq[i], l);
        if (i) {
          add(`${ln}|${seq[i - 1]}`, id, STOP_S);
          add(id, `${ln}|${seq[i - 1]}`, STOP_S);
        }
      }
    for (const ids of byName.values()) for (const a of ids) for (const b of ids) if (a !== b) add(a, b, CHANGE_S);
    const starts = byName.get(from) ?? [], ends = new Set(byName.get(to) ?? []);
    if (!starts.length || !ends.size) return null;
    const dist = new Map<string, number>(), prev = new Map<string, string>();
    const open: [number, string][] = starts.map((s) => [0, s]);
    for (const s of starts) dist.set(s, 0);
    let end = '';
    while (open.length) {
      open.sort((a, b) => a[0] - b[0]);
      const [dv, v] = open.shift()!;
      if (dv > (dist.get(v) ?? Infinity)) continue;
      if (ends.has(v)) {
        end = v;
        break;
      }
      for (const [u, w] of adj.get(v) ?? []) {
        const nd = dv + w;
        if (nd < (dist.get(u) ?? Infinity)) {
          dist.set(u, nd);
          prev.set(u, v);
          open.push([nd, u]);
        }
      }
    }
    if (!end) return null;
    const path: string[] = [];
    for (let v: string | undefined = end; v; v = prev.get(v)) path.push(v);
    path.reverse();
    // fold into one leg per line
    const legs: { line: number; names: string[] }[] = [];
    for (const id of path) {
      const [l, name] = id.split('|');
      const ln = +l;
      const last = legs[legs.length - 1];
      if (last && last.line === ln) last.names.push(name);
      else if (last && last.names[last.names.length - 1] === name) legs.push({ line: ln, names: [name] });
      else legs.push({ line: ln, names: [name] });
    }
    const out = legs.filter((g) => g.names.length > 1).map((g) => {
      const seq = runs.find(([ln, s]) => ln === g.line && s.includes(g.names[0]) && s.includes(g.names[g.names.length - 1]))?.[1] ?? [];
      const up = seq.indexOf(g.names[g.names.length - 1]) > seq.indexOf(g.names[0]);
      const toward = (up ? seq[seq.length - 1] : seq[0]) ?? g.names[g.names.length - 1];
      return { line: g.line, names: g.names, toward };
    });
    return { legs: out, secs: dist.get(end) ?? 0 };
  }

  /** Subway itinerary: walk to an exit, ride, walk from the arrival exit. */
  private subwayRoute(x0: number, z0: number, x1: number, z1: number): NavRoute | null {
    const A = this.stationsNear(x0, z0, 1100).slice(0, 4), B = this.stationsNear(x1, z1, 1100).slice(0, 4);
    let best: { secs: number; a: (typeof A)[0]; b: (typeof B)[0]; ride: NonNullable<ReturnType<Nav['ride']>> } | null = null;
    for (const a of A)
      for (const b of B) {
        if (a.name === b.name) continue;
        const r = this.ride(a.name, b.name);
        if (!r || !r.legs.length) continue;
        const secs = (a.d * 1.3) / WALK_V + 150 + r.secs + (b.d * 1.3) / WALK_V + 90;
        if (!best || secs < best.secs) best = { secs, a, b, ride: r };
      }
    if (!best) return null;
    const w0 = this.walkPath(x0, z0, best.a.ex, best.a.ez) ?? [x0, z0, best.a.ex, best.a.ez];
    const w1 = this.walkPath(best.b.ex, best.b.ez, x1, z1) ?? [best.b.ex, best.b.ez, x1, z1];
    const pts: number[] = [];
    const legs: NavLeg[] = [];
    const leg = (kind: NavLeg['kind'], p: number[], extra: Partial<NavLeg> = {}) => {
      const i0 = pts.length / 2;
      pts.push(...p);
      legs.push({ kind, i0, i1: pts.length / 2 - 1, ...extra });
    };
    leg('walk', w0, { exit: best.a.no, to: best.a.name });
    const stopsOf = this.d.stops();
    const posOf = (name: string, line: number) => {
      const s = stopsOf.find((q) => q.name.replace(/역$/, '') === name && q.line === line) ?? stopsOf.find((q) => q.name.replace(/역$/, '') === name);
      return s ? [s.concourse.x, s.concourse.z] : null;
    };
    for (const r of best.ride.legs) {
      const p: number[] = [];
      for (const n of r.names) {
        const q = posOf(n, r.line);
        if (q) p.push(q[0], q[1]);
      }
      if (p.length < 4) {
        const a = posOf(r.names[0], r.line) ?? [best.a.ex, best.a.ez];
        const b = posOf(r.names[r.names.length - 1], r.line) ?? [best.b.ex, best.b.ez];
        p.splice(0, p.length, a[0], a[1], b[0], b[1]);
      }
      leg('metro', p, { line: r.line, from: r.names[0], to: r.names[r.names.length - 1], stops: r.names.length - 1, toward: r.toward });
    }
    leg('walk', w1, { exit: best.b.no, from: best.b.name });
    return this.make('subway', pts, legs, best.secs);
  }

  private make(mode: NavRoute['mode'], p: number[], legs: NavLeg[], secs: number): NavRoute {
    const pts = Float32Array.from(p);
    const n = pts.length / 2;
    const cum = new Float32Array(n);
    for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
    return { mode, pts, cum, legs, secs };
  }

  /** Work out the route from (x, z) (heading hx, hz when driving). */
  find(x: number, z: number, driving: boolean, hx = 0, hz = 0): boolean {
    const t = this.dest;
    if (!t) return false;
    this.lastFind = performance.now();
    const mode = this.mode === 'auto' ? (driving ? 'car' : 'walk') : this.mode;
    let r: NavRoute | null = null;
    if (mode === 'car') {
      const p = this.carPath(x, z, hx, hz, t.x, t.z);
      if (p) {
        const m = this.make('car', p, [], 0);
        m.legs = [{ kind: 'car', i0: 0, i1: p.length / 2 - 1 }];
        m.secs = m.cum[m.cum.length - 1] / CAR_V;
        r = m;
      }
    } else if (mode === 'subway') {
      r = this.subwayRoute(x, z, t.x, t.z);
    }
    let note = '';
    if (!r && mode === 'car') note = '차로 가는 길을 찾지 못해 걷는 길로 안내합니다';
    if (!r) {
      const p = this.walkPath(x, z, t.x, t.z);
      if (p) {
        const m = this.make('walk', p, [], 0);
        m.legs = [{ kind: 'walk', i0: 0, i1: p.length / 2 - 1 }];
        m.secs = m.cum[m.cum.length - 1] / WALK_V;
        r = m;
        // on foot a long way: offer the subway when it is quicker (auto mode)
        if (this.mode === 'auto' && m.cum[m.cum.length - 1] > 1800) {
          const s = this.subwayRoute(x, z, t.x, t.z);
          if (s && s.secs < m.secs * 0.8) r = s;
        }
      }
    }
    if (!r && this.route && this.routeFor === t) {
      // a re-route that found nothing: keep following the old one
      this.lastFind = performance.now() + 5000;
      return true;
    }
    let straight = false;
    if (!r) {
      // no way through the network: a straight line, so there is always something on the map
      const m = this.make('walk', [x, z, t.x, t.z], [], 0);
      m.legs = [{ kind: 'walk', i0: 0, i1: 1 }];
      m.secs = m.cum[1] / WALK_V;
      r = m;
      straight = true;
    }
    this.route = r;
    this.routeFor = t;
    this.at = 0;
    this.rev++;
    this.summarise();
    this.say = straight ? '길을 찾지 못해 직선 방향으로 안내합니다' : note || this.instruction(0, 0, x, z, false);
    return !straight;
  }

  setDest(x: number, z: number, label = '목적지') {
    this.dest = { x, z, label };
    this.arrived = false;
    this.route = null;
    this.rev++;
  }

  clear() {
    this.dest = null;
    this.route = null;
    this.say = this.sum = '';
    this.arrived = false;
    this.rev++;
  }

  private summarise() {
    const r = this.route!;
    const total = r.cum[r.cum.length - 1] - r.cum[this.at];
    const km = total >= 1000 ? `${(total / 1000).toFixed(1)} km` : `${Math.round(total / 10) * 10} m`;
    const frac = r.cum[r.cum.length - 1] > 0 ? total / r.cum[r.cum.length - 1] : 0;
    const min = Math.max(1, Math.round((r.secs * frac) / 60));
    const how = r.mode === 'car' ? '차' : r.mode === 'subway' ? '지하철' : '도보';
    this.sum = `${how} · ${km} · 약 ${min}분`;
  }

  /** The leg holding point `i`. */
  legAt(i: number): NavLeg | null {
    const r = this.route;
    if (!r) return null;
    for (const l of r.legs) if (i >= l.i0 && i <= l.i1) return l;
    return r.legs[r.legs.length - 1] ?? null;
  }

  /**
   * Follow the player: progress along the route, arrival, a new route when off it. `inside`:
   * underground or riding a train (no re-routing, the subway leg carries on).
   */
  update(x: number, z: number, driving: boolean, hx: number, hz: number, inside: boolean) {
    const t = this.dest;
    if (!t) return;
    if (Math.hypot(t.x - x, t.z - z) < (driving ? 22 : 12)) {
      if (!this.arrived) {
        this.arrived = true;
        this.route = null;
        this.rev++;
        this.say = `${t.label}에 도착했습니다`;
        this.sum = '';
      }
      return;
    }
    if (this.arrived) return;
    const now = performance.now();
    if (!this.route) {
      if (now - this.lastFind > 3000) this.find(x, z, driving, hx, hz);
      return;
    }
    // switch to the car route on getting into a car (auto), back to walking on getting out
    if (this.mode === 'auto' && ((driving && this.route.mode === 'walk') || (!driving && this.route.mode === 'car')) && now - this.lastFind > 1500) {
      this.find(x, z, driving, hx, hz);
      return;
    }
    const r = this.route;
    const P = r.pts, n = P.length / 2;
    // nearest point on the route from where the player has got to on (forward only)
    let bi = this.at, bd = Infinity, bu = 0;
    for (let i = this.at; i < n - 1; i++) {
      const ax = P[i * 2], az = P[i * 2 + 1], dx = P[i * 2 + 2] - ax, dz = P[i * 2 + 3] - az;
      const l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const d = Math.hypot(ax + dx * u - x, az + dz * u - z);
      if (d < bd - 0.01) (bd = d), (bi = i), (bu = u);
    }
    const leg = this.legAt(bi);
    const onTrain = leg?.kind === 'metro';
    if (bd < 45 || inside) {
      if (bd < 45) this.at = bi;
      this.off = 0;
    } else if (!onTrain) {
      this.off += 1;
      if (this.off > 6 && now - this.lastFind > 2500) {
        this.find(x, z, driving, hx, hz);
        return;
      }
    }
    this.summarise();
    this.say = this.instruction(bi, bu, x, z, inside);
  }

  private instruction(i: number, u: number, x: number, z: number, inside: boolean): string {
    const r = this.route!;
    const leg = this.legAt(i);
    const P = r.pts, n = P.length / 2, cum = r.cum;
    const here = cum[i] + u * (cum[Math.min(n - 1, i + 1)] - cum[i]);
    if (leg?.kind === 'metro' || (inside && r.mode === 'subway')) {
      const m = leg?.kind === 'metro' ? leg : r.legs.find((l) => l.kind === 'metro' && l.i1 >= i);
      if (m) return `${LINES[m.line!]?.ko ?? m.line + '호선'} ${m.toward} 방면 · ${m.to}에서 내리기 (${m.stops}개 역)`;
    }
    if (leg?.kind === 'walk' && r.mode === 'subway' && leg.to) {
      const m = r.legs.find((l) => l.kind === 'metro');
      const left = cum[leg.i1] - here;
      const ride = m ? ` → ${LINES[m.line!]?.ko ?? ''} ${m.toward} 방면` : '';
      if (left < 25) return `${leg.to}역 ${leg.exit ?? ''}번 출구로 내려가기${ride}`;
      return `${this.turnAhead(i, here, leg.i1)} · ${leg.to}역 ${leg.exit ?? ''}번 출구까지 ${Math.round(left / 10) * 10} m`;
    }
    void x;
    void z;
    return this.turnAhead(i, here, n - 1);
  }

  /** The next turn of more than ~35° within 300 m: "120 m 앞 오른쪽", else "직진". */
  private turnAhead(i: number, here: number, end: number): string {
    const r = this.route!;
    const P = r.pts, cum = r.cum;
    const dirAt = (k: number, back: boolean) => {
      // heading over about 8 m before / after point k (smooths kinks in the polyline)
      let j = k;
      if (back) while (j > 0 && cum[k] - cum[j] < 8) j--;
      else while (j < end && cum[j] - cum[k] < 8) j++;
      const ax = back ? P[j * 2] : P[k * 2], az = back ? P[j * 2 + 1] : P[k * 2 + 1];
      const bx = back ? P[k * 2] : P[j * 2], bz = back ? P[k * 2 + 1] : P[j * 2 + 1];
      return Math.atan2(bz - az, bx - ax);
    };
    // (the first and last points join the player and the destination to the graph: their kinks are no turns)
    for (let k = Math.max(i + 1, 2); k < end - 1; k++) {
      const ahead = cum[k] - here;
      if (ahead > 300) break;
      if (cum[k] - cum[Math.max(0, k - 1)] < 0.5) continue;
      let da = dirAt(k, false) - dirAt(k, true);
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) < 0.6) continue;
      // x east, z south: a positive change of atan2(dz, dx) turns clockwise seen from above = right
      const side = Math.abs(da) > 2.6 ? '유턴' : da > 0 ? '오른쪽' : '왼쪽';
      const d = Math.max(0, Math.round(ahead / 10) * 10);
      return d < 15 ? `지금 ${side}` : `${d} m 앞 ${side}`;
    }
    const left = cum[end] - here;
    return left < 300 ? `${Math.round(left / 10) * 10} m 앞 목적지` : '직진';
  }
}
