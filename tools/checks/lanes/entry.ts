// The traffic's lanes held against the map's own roads (never against what buildLanes says of
// itself, so old and new versions are measured alike), and the real Traffic class stepped at
// 60 Hz. Bundled and run by ../lanes.mjs.
import { initSync, Game } from '../../../web/src/wasm/kta_wasm';
import { Traffic, buildLanes, laneAt, CAR_HALF, type Lane } from '../../../web/src/render/traffic';
import { Signals } from '../../../web/src/render/signals';

const ONEWAY = 0x80, PRIMARY = 1, SECONDARY = 2, TERTIARY = 3, LINK = 8;
const MOTORROAD = 8, RAMP = 64;
const DRIVEN = [PRIMARY, SECONDARY, TERTIARY, LINK];
/** cos of the sharpest turn taken as a way on (the old proximity search's limit). */
const TURN = -0.3;
/** Two roads belong to one another when their heights at a joint differ by less than this (m). */
const STEP = 1.5;

interface Way {
  kind: number;
  oneway: boolean;
  width: number;
  pts: Float32Array;
  flags: number;
  tunnel: boolean;
  /** Height profile (x, y, z) when off the ground. */
  prof?: Float32Array;
  plan: Float32Array;
  lanes: number;
}
/** What a lane is in the map: its way, against the point order, which lane from the middle, of how many. */
interface Id {
  w: number;
  rev: boolean;
  k: number;
  n: number;
}
type Out = { to: number }[];

const vkey = (x: number, z: number) => Math.round(x * 4) * 1e6 + Math.round(z * 4);

export function open(wasm: BufferSource, tiles: Uint8Array) {
  const ex = initSync({ module: wasm });
  const game = new Game(tiles, 20261127, 8);
  game.release_boot?.();
  const roads = new Float32Array(game.minimap_roads()), plan = new Float32Array(game.lane_plan());
  const ext = new Uint8Array(game.road_ext()), levels = new Float32Array(game.road_levels()), tunnels = new Float32Array(game.tunnels());
  const ways: Way[] = [];
  for (let i = 0, r = 0; i < roads.length; r++) {
    const n = roads[i];
    ways.push({ kind: roads[i + 1] & ~ONEWAY, oneway: (roads[i + 1] & ONEWAY) !== 0, width: roads[i + 2], pts: roads.subarray(i + 3, i + 3 + n * 2), flags: ext[r * 4], tunnel: false, plan: plan.subarray(r * 5, r * 5 + 5), lanes: 0 });
    i += 3 + n * 2;
  }
  for (let i = 0; i < tunnels.length; ) {
    const n = tunnels[i + 3];
    ways.push({ kind: tunnels[i] & ~ONEWAY, oneway: (tunnels[i] & ONEWAY) !== 0, width: tunnels[i + 1], pts: tunnels.subarray(i + 4, i + 4 + n * 2), flags: 0, tunnel: true, plan: new Float32Array(5), lanes: 0 });
    i += 4 + n * 2;
  }
  for (let i = 0; i < levels.length; ) {
    const n = levels[i + 2];
    ways[levels[i]].prof = levels.subarray(i + 3, i + 3 + n * 3);
    i += 3 + n * 3;
  }
  const t0 = performance.now();
  // (the old version takes the first two arguments only)
  const lanes: Lane[] = (buildLanes as (...a: unknown[]) => Lane[])(roads, plan, ext, levels, tunnels);
  const buildMs = performance.now() - t0;
  const traffic = new Traffic(lanes);
  const signals = new Signals(new Float32Array(game.signal_sites()), new Float32Array(game.signal_points()), new Float32Array(0), new Float32Array(0), () => 0);
  traffic.setSignals(signals);
  const st = game.stops(), med: [number, number, boolean?][] = [], kerb: [number, number][] = [];
  for (let i = 0; i < st.length; i += 4) (st[i + 3] === 3 || st[i + 3] === 4 || st[i + 3] === 6 ? med : st[i + 3] <= 2 ? kerb : []).push([st[i], st[i + 1], st[i + 3] === 6] as never);
  traffic.setBusStops(med);
  traffic.setKerbStops(kerb);
  (traffic as unknown as { setCrossings?: (d: Float32Array) => void }).setCrossings?.(new Float32Array(game.crossings()));
  void ex;
  const S = { game, ways, lanes, traffic, signals, buildMs, med: med.length, kerb: kerb.length, ids: [] as (Id | null)[] };
  S.ids = identify(ways, lanes);
  return S;
}
type Sim = ReturnType<typeof open>;

/** Height of way `w` where it passes closest to (x, z). */
function heightOn(w: Way, x: number, z: number) {
  const p = w.prof;
  if (!p) return 0;
  let bd = 1e18, y = 0;
  for (let i = 0; i + 5 < p.length; i += 3) {
    const dx = p[i + 3] - p[i], dz = p[i + 5] - p[i + 2], l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 2]) * dz) / l2));
    const d = (p[i] + dx * t - x) ** 2 + (p[i + 2] + dz * t - z) ** 2;
    if (d < bd) (bd = d), (y = p[i + 1] + (p[i + 4] - p[i + 1]) * t);
  }
  return y;
}

/** The road each lane lies on, by where its middle runs. */
function identify(ways: Way[], lanes: Lane[]): (Id | null)[] {
  const C = 32, grid = new Map<number, [number, number][]>();
  const key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096;
  ways.forEach((w, wi) => {
    if (!DRIVEN.includes(w.kind)) return;
    for (let i = 0; i + 3 < w.pts.length; i += 2) {
      const [ax, az, bx, bz] = w.pts.subarray(i, i + 4);
      for (let a = Math.floor(Math.min(ax, bx) / C) - 1; a <= Math.floor(Math.max(ax, bx) / C) + 1; a++)
        for (let b = Math.floor(Math.min(az, bz) / C) - 1; b <= Math.floor(Math.max(az, bz) / C) + 1; b++) {
          const v = grid.get(key(a, b));
          if (v) v.push([wi, i]);
          else grid.set(key(a, b), [[wi, i]]);
        }
    }
  });
  const o = { x: 0, z: 0, dx: 0, dz: 0 };
  return lanes.map((L) => {
    if (L.busOnly) return null;
    laneAt(L, L.len * 0.5, o);
    const ly = (L as { ys?: Float32Array }).ys;
    let best: Id | null = null, be = 1.2;
    for (const [wi, i] of grid.get(key(Math.floor(o.x / C), Math.floor(o.z / C))) ?? []) {
      const w = ways[wi];
      const ax = w.pts[i], az = w.pts[i + 1], dx = w.pts[i + 2] - ax, dz = w.pts[i + 3] - az, l = Math.hypot(dx, dz);
      if (l < 0.01) continue;
      const u = ((o.x - ax) * dx + (o.z - az) * dz) / l, over = Math.max(0, -u, u - l);
      if (over > 2) continue;
      const cos = (o.dx * dx + o.dz * dz) / l;
      if (Math.abs(cos) < 0.93 || (w.oneway && cos < 0)) continue;
      const rev = cos < 0;
      const off = ((o.x - ax) * -dz + (o.z - az) * dx) / l * (rev ? -1 : 1); // to the right of the way it goes
      const p = w.plan, half = w.width / 2;
      const n = w.tunnel ? 0 : rev ? p[1] : p[0];
      const at: number[] = [];
      if (n) for (let k = 0; k < n; k++) at.push(w.oneway ? -half + p[4] + (k + 0.5) * p[2] : p[3] / 2 + (k + 0.5) * p[2]);
      else {
        // (no plan for tunnels: any place in the right half of the carriageway)
        const nl = Math.max(1, Math.round((w.oneway ? w.width : half) / 3.3));
        for (let k = 0; k < nl; k++) at.push(w.oneway ? -half + ((k + 0.5) * w.width) / nl : ((k + 0.5) * half) / nl);
      }
      at.forEach((q, k) => {
        let e = Math.abs(off - q) + over + (w.tunnel ? 0.05 : 0);
        if (ly) e += Math.min(1, 0.2 * Math.abs(heightOn(w, o.x, o.z) - ly[ly.length >> 1]));
        if (e < be) (be = e), (best = { w: wi, rev, k, n: at.length });
      });
    }
    if (best) ways[(best as Id).w].lanes++;
    return best;
  });
}

const heading = (L: Lane, end: boolean): [number, number, number, number] => {
  const p = L.pts, m = p.length, i = end ? m - 4 : 0;
  const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz) || 1;
  return end ? [p[m - 2], p[m - 1], dx / l, dz / l] : [p[0], p[1], dx / l, dz / l];
};
/** The links cars drive from lane i (`out`), or all there are (the old version). */
const linksOf = (L: Lane): Out => (L as { out?: Out }).out ?? L.next.map((to) => ({ to }));
/** -1 left, 0 ahead, 1 right (35 degrees and more is a turn; 2: right back, at a road's end). */
function turnOf(A: Lane, B: Lane) {
  const a = heading(A, true), b = heading(B, false);
  const cr = a[2] * b[3] - a[3] * b[2], co = a[2] * b[2] + a[3] * b[3];
  const an = Math.atan2(cr, co);
  return Math.abs(an) > 2.6 ? 2 : Math.abs(an) < (35 * Math.PI) / 180 ? 0 : an > 0 ? 1 : -1;
}

/** The map's own word on every lane end, link and signal. */
export function check(S: Sim) {
  const { ways, lanes, ids } = S;
  const at = new Map<number, [number, number][]>();
  ways.forEach((w, wi) => {
    if (!DRIVEN.includes(w.kind) || w.pts.length < 4) return;
    for (let i = 0; i < w.pts.length; i += 2) {
      const k = vkey(w.pts[i], w.pts[i + 1]), v = at.get(k);
      if (v) v.push([wi, i]);
      else at.set(k, [[wi, i]]);
    }
  });
  // legal ways out of vertex (wi, i) for somebody heading (hx, hz) at height y; `seen` roads are not taken again
  const outs = (wi: number, i: number, hx: number, hz: number, y: number) => {
    const w = ways[wi], r: { w: number; i: number; dir: number }[] = [];
    for (const [v, j] of at.get(vkey(w.pts[i], w.pts[i + 1])) ?? []) {
      const q = ways[v];
      if (Math.abs(heightOn(q, q.pts[j], q.pts[j + 1]) - y) > STEP) continue;
      for (const dir of q.oneway ? [1] : [1, -1]) {
        const e = j + dir * 2;
        if (e < 0 || e >= q.pts.length) continue;
        const dx = q.pts[e] - q.pts[j], dz = q.pts[e + 1] - q.pts[j + 1], l = Math.hypot(dx, dz) || 1;
        if ((dx * hx + dz * hz) / l < TURN) continue;
        r.push({ w: v, i: j, dir });
      }
    }
    return r;
  };
  /** The vertex of its road (index into pts) where a lane's junction is. */
  const jointAhead = (id: Id, L: Lane) => {
    const w = ways[id.w], [ex, ez, hx, hz] = heading(L, true), n = w.pts.length / 2;
    let bi = -1, bd = 1e9;
    for (let k = 0; k < n; k++) {
      const i = k * 2, along = (w.pts[i] - ex) * hx + (w.pts[i + 1] - ez) * hz;
      if (k !== (id.rev ? 0 : n - 1) && (at.get(vkey(w.pts[i], w.pts[i + 1]))?.length ?? 0) < 2) continue;
      const d = Math.hypot(w.pts[i] - ex, w.pts[i + 1] - ez);
      if (along > -1 && d < bd) (bd = d), (bi = i);
    }
    return bi < 0 ? (id.rev ? 0 : w.pts.length - 2) : bi;
  };
  const tunnelsDriven = lanes.some((_, i) => ids[i] && ways[ids[i]!.w].tunnel);
  let dead = 0, deadLegal = 0, deadTunnel = 0, deadBus = 0, busways = 0, unknown = 0;
  const legal: number[][] = [];
  lanes.forEach((L, li) => {
    if (L.busOnly) busways++;
    if (L.next.length) return;
    if (L.busOnly) return void deadBus++;
    dead++;
    const id = ids[li];
    if (!id) return void unknown++;
    const w = ways[id.w], [ex, ez, hx, hz] = heading(L, true);
    // the first joint on along the road from where the lane ends
    const bi = jointAhead(id, L), bd = Math.hypot(w.pts[bi] - ex, w.pts[bi + 1] - ez);
    const all = outs(id.w, bi, hx, hz, heightOn(w, ex, ez));
    // (a stub that ends in nothing itself is no way on: some road with a lane has to be reached)
    const leads = (o: { w: number; i: number; dir: number }, far: number, been: Set<string>): boolean => {
      const q = ways[o.w];
      if (q.tunnel && !tunnelsDriven) return false;
      if (q.lanes) return true;
      let d = far, p = o.i;
      for (;;) {
        const e = p + o.dir * 2;
        if (e < 0 || e >= q.pts.length || d > 90) return false;
        d += Math.hypot(q.pts[e] - q.pts[p], q.pts[e + 1] - q.pts[p + 1]);
        const key = `${o.w}|${e}|${o.dir}`;
        if (been.has(key)) return false;
        been.add(key);
        const l = Math.hypot(q.pts[e] - q.pts[p], q.pts[e + 1] - q.pts[p + 1]) || 1;
        for (const n of outs(o.w, e, (q.pts[e] - q.pts[p]) / l, (q.pts[e + 1] - q.pts[p + 1]) / l, heightOn(q, q.pts[e], q.pts[e + 1]))) if (n.w !== o.w && leads(n, d, been)) return true;
        p = e;
      }
    };
    if (all.some((o) => leads(o, 0, new Set()))) {
      deadLegal++;
      if (legal.length < 400) legal.push([li, id.w, Math.round(ex), Math.round(ez), all[0].w, +bd.toFixed(1)]);
    } else if (all.length) deadTunnel++;
  });
  // links
  const high: number[][] = [], byAp = new Map<string, number[][]>(), wrong: number[][][] = [];
  let links = 0, jump15 = 0, jump3 = 0, nodrive = 0, leftKerb = 0, rightInner = 0, lefts = 0, rights = 0, longest = 0;
  const seen = new Map<string, number[]>();
  lanes.forEach((A, a) => {
    const ia = ids[a];
    if (!ia) return;
    const [ex, ez] = heading(A, true), ya = heightOn(ways[ia.w], ex, ez);
    const ap = `${ia.w}|${ia.rev}|${jointAhead(ia, A)}`;
    if (!A.next.length !== !linksOf(A).length) nodrive++;
    for (const { to } of linksOf(A)) {
      const ib = ids[to];
      if (!ib) continue;
      links++;
      const [sx, sz] = heading(lanes[to], false), dy = Math.abs(heightOn(ways[ib.w], sx, sz) - ya);
      if (dy > 1.5) jump15++;
      if (dy > 3) jump3++, high.length < 400 && high.push([a, to, ia.w, ib.w, Math.round(ex), Math.round(ez), +ya.toFixed(1), +heightOn(ways[ib.w], sx, sz).toFixed(1)]);
      longest = Math.max(longest, Math.hypot(sx - ex, sz - ez));
      const t = turnOf(A, lanes[to]);
      const v = seen.get(ap);
      if (v) v.push(ia.k, ia.n, t);
      else seen.set(ap, [ia.k, ia.n, t]);
      (byAp.get(ap) ?? byAp.set(ap, []).get(ap)!).push([a, to, ia.k, ia.n, t, Math.round(ex), Math.round(ez)]);
    }
  });
  for (const [ap, v] of seen) {
    // (a plain bend is no turn: every lane goes round it)
    const choice = new Set<number>();
    for (let i = 0; i < v.length; i += 3) choice.add(v[i + 2]);
    if (choice.size < 2) continue;
    for (let i = 0; i < v.length; i += 3) {
      const [k, n, t] = [v[i], v[i + 1], v[i + 2]];
      if (n < 2) continue;
      if (n > 1 && ((t < 0 && k === n - 1) || (t === 1 && k === 0))) wrong.push(byAp.get(ap)!);
      if (t < 0) lefts++, (leftKerb += k === n - 1 ? 1 : 0);
      if (t === 1) rights++, (rightInner += k === 0 ? 1 : 0);
    }
  }
  // signals
  let stops = 0, high3 = 0, high2 = 0;
  const approach = new Set<string>();
  lanes.forEach((L, li) => {
    if (!L.stop) return;
    stops++;
    const id = ids[li];
    if (!id) return;
    const o = { x: 0, z: 0, dx: 0, dz: 0 };
    laneAt(L, L.stop.s, o);
    const y = Math.abs(heightOn(ways[id.w], o.x, o.z));
    if (y > 3) high3++;
    if (y > 2) high2++;
    else approach.add(`${id.w}|${id.rev}|${L.stop.site}`);
  });
  const ends = (w: Way) => [0, w.pts.length - 2].every((i) => (at.get(vkey(w.pts[i], w.pts[i + 1])) ?? []).some(([v]) => !ways[v].tunnel));
  const tun = ways.filter((w) => w.tunnel && DRIVEN.includes(w.kind) && ends(w));
  const cars = ways.filter((w) => !w.tunnel && DRIVEN.includes(w.kind) && w.pts.length >= 4);
  let next = 0, km = 0, halts = 0, kerbHalts = 0, zebras = 0;
  for (const L of lanes) (next += L.next.length), (km += L.len / 1000), (halts += L.halts?.length ?? 0), (kerbHalts += L.kerbHalts?.length ?? 0), (zebras += (L as { zebras?: unknown[] }).zebras?.length ?? 0);
  return {
    lanes: lanes.length, km: +km.toFixed(1), unidentified: ids.filter((x, i) => !x && !lanes[i].busOnly).length, buildMs: Math.round(S.buildMs),
    roads: cars.length, roadsNoLane: cars.filter((w) => !w.lanes).length, tunnelsJoined: tun.length, tunnelsNoLane: tun.filter((w) => !w.lanes).length,
    deadEnds: dead, deadLegal, deadNowhere: deadTunnel, deadUnknown: unknown, busways, deadBusways: deadBus,
    next, links, jump15, jump3, nodrive, longestLink: +longest.toFixed(1), lefts, leftFromKerb: leftKerb, rights, rightFromInner: rightInner,
    stopLines: stops, stopsOver3m: high3, stopsOver2m: high2, signalApproaches: approach.size, halts: `${halts}/${S.med}`, kerbHalts: `${kerbHalts}/${S.kerb}`, zebras,
    sampleDead: legal.slice(0, 6), sampleJump: high.filter((h, i) => !i || h[2] !== high[i - 1][2]).slice(0, 6),
    sampleWrong: wrong.slice(0, 12),
    longestRoadNoLane: +Math.max(0, ...cars.filter((w) => !w.lanes).map((w) => lengthAll(w.pts))).toFixed(1),
  };
}

const lengthAll = (p: Float32Array) => {
  let l = 0;
  for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return l;
};

const VIEW = 150;
type Car = Traffic['cars'][number] & { y?: number };

/** Outlines of two cars laid over one another (a hand's breadth allowed). */
function overlap(a: Car, b: Car) {
  if (Math.abs(a.x - b.x) > 12 || Math.abs(a.z - b.z) > 12) return false;
  const A = CAR_HALF[a.t], B = CAR_HALF[b.t], dx = b.x - a.x, dz = b.z - a.z;
  for (const [q, h, o, k] of [[a, A, b, B], [b, B, a, A]] as const) {
    const s = Math.sin(q.yaw), c = Math.cos(q.yaw), d = o.yaw - q.yaw, cs = Math.abs(Math.cos(d)), sn = Math.abs(Math.sin(d));
    if (Math.abs(dx * s + dz * c) > h[1] + k[1] * cs + k[0] * sn - 0.15) return false;
    if (Math.abs(dx * c - dz * s) > h[0] + k[0] * cs + k[1] * sn - 0.15) return false;
  }
  return true;
}

/**
 * The traffic round (x, z) for `minutes` (half a minute to settle first). `signals` false: the
 * lights are left out (the lanes keep their stop lines, always green).
 */
export function drive(S: Sim, x: number, z: number, minutes: number, signals = true) {
  const { game, traffic, ways, ids, lanes } = S, dt = 1 / 60, own = lanes.some((l) => (l as { ys?: unknown }).ys);
  const T = traffic as unknown as { signals: Signals | null };
  T.signals = signals ? S.signals : null;
  traffic.cars.length = 0;
  traffic.target = 72;
  const was = new Map<Car, { x: number; z: number; lane: number; nl: number }>();
  const touching = new Set<string>();
  const r = { vanished: 0, appeared: 0, leftKerb: 0, rightInner: 0, turns: 0, overlapsMoving: 0, overlapsStanding: 0 };
  let v = 0, n = 0, xv = 0, xn = 0, off = 0, ms = 0, frames = 0, still = 0, tunnel = 0, raised = 0;
  const where: unknown[] = [];
  const all = Math.round((minutes * 60 + 30) / dt), from = Math.round(30 / dt);
  for (let f = 0; f < all; f++) {
    S.signals.update(dt);
    const a = performance.now();
    traffic.update(dt, x, z, null);
    const b = performance.now();
    // (the old lanes hold no heights: the cars were lifted afterwards, overpass.ts liftCars)
    if (!own) for (const c of traffic.cars as Car[]) {
      const y = game.level_y(c.x, c.z, c.y ?? 0, 1.0);
      c.y = Number.isNaN(y) ? 0 : y;
    }
    const cars = traffic.cars as Car[], live = new Set(cars), count = f >= from;
    if (count) (ms += b - a), frames++;
    for (const [c, q] of was) if (!live.has(c)) {
      if (count && Math.hypot(q.x - x, q.z - z) < VIEW) r.vanished++;
      was.delete(c);
    }
    cars.forEach((c, i) => {
      const q = was.get(c);
      if (q && count) {
        // moved further than its speed carries it: taken away and put somewhere else
        if (Math.hypot(c.x - q.x, c.z - q.z) > c.v * dt + 1.2) {
          if (Math.hypot(q.x - x, q.z - z) < VIEW) r.vanished++, where.length < 6 && where.push([Math.round(q.x), Math.round(q.z), q.lane, q.nl]);
          if (Math.hypot(c.x - x, c.z - z) < VIEW - 2) r.appeared++;
        } else if (q.lane >= 0 && c.lane < 0) {
          const A = ids[q.lane], B = lanes[c.nextLane];
          if (A && A.n > 1 && B) {
            const t = turnOf(lanes[q.lane], B), choice = new Set(linksOf(lanes[q.lane]).map((l) => turnOf(lanes[q.lane], lanes[l.to]))).size > 1;
            if (t) r.turns++;
            if (choice && t < 0 && A.k === A.n - 1) r.leftKerb++;
            if (choice && t === 1 && A.k === 0) r.rightInner++;
          }
        }
      } else if (!q && count && Math.hypot(c.x - x, c.z - z) < VIEW - 2) r.appeared++;
      was.set(c, { x: c.x, z: c.z, lane: c.lane, nl: c.nextLane });
      if (!count) return;
      (v += c.v), n++;
      if (c.v < 0.2) still++;
      const id = c.lane >= 0 ? ids[c.lane] : null, w = id ? ways[id.w] : null;
      if (w) {
        if (w.flags & MOTORROAD && !(w.flags & RAMP)) (xv += c.v), xn++;
        if (w.tunnel) tunnel++;
        const y = heightOn(w, c.x, c.z);
        if (Math.abs(y) > 2) raised++;
        if (Math.abs(y - (c.y ?? 0)) > 0.5) off++;
      }
      for (let j = i + 1; j < cars.length; j++) {
        const o = cars[j], key = `${i}|${j}`;
        const ya = w ? heightOn(w, c.x, c.z) : c.y ?? 0, io = o.lane >= 0 ? ids[o.lane] : null, yb = io ? heightOn(ways[io.w], o.x, o.z) : o.y ?? ya;
        if (Math.abs(ya - yb) < 2 && overlap(c, o)) {
          if (!touching.has(key)) touching.add(key), c.v > 1 || o.v > 1 ? r.overlapsMoving++ : r.overlapsStanding++;
        } else touching.delete(key);
      }
    });
  }
  const pc = (k: number) => +((100 * k) / Math.max(1, n)).toFixed(1);
  return { at: [x, z], minutes, signals, ...r, meanKmh: +((3.6 * v) / Math.max(1, n)).toFixed(1), expresswayKmh: +((3.6 * xv) / Math.max(1, xn)).toFixed(1), onExpressway: pc(xn), standing: pc(still), inTunnel: pc(tunnel), raised: pc(raised), wrongHeight: pc(off), cars: +(n / frames).toFixed(1), usPerStep: +((1000 * ms) / frames).toFixed(1), where };
}

/** The buses on the busways within 130 m of (x, z): how many passed each lane, stopped at its platforms, stood still for how long. */
export function buses(S: Sim, x: number, z: number, minutes: number) {
  const { traffic, lanes } = S, dt = 1 / 60, by = new Map<number, { in: number; dwells: number; still: number }>(), was = new Map<Car, { lane: number; dwell: boolean; still: number }>();
  const mine = lanes.map((L, i) => i).filter((i) => lanes[i].busOnly && Math.hypot(lanes[i].pts[lanes[i].pts.length >> 2 << 1] - x, lanes[i].pts[(lanes[i].pts.length >> 2 << 1) + 1] - z) < 130);
  for (const i of mine) by.set(i, { in: 0, dwells: 0, still: 0 });
  const stood = new Map<number, string>();
  traffic.cars.length = 0;
  traffic.target = 72;
  for (let f = 0; f < (minutes * 60) / dt; f++) {
    S.signals.update(dt);
    traffic.update(dt, x, z, null);
    for (const c of traffic.cars as (Car & { dwell?: number })[]) {
      const q = was.get(c) ?? { lane: -1, dwell: false, still: 0 }, b = by.get(c.lane), d = (c.dwell ?? 0) > 0;
      if (b && c.lane !== q.lane) b.in++;
      if (b && d && !q.dwell) b.dwells++;
      const still = b && !d && c.v < 0.2 ? q.still + dt : 0;
      if (b && still > b.still) (b.still = still), stood.set(c.lane, `${Math.round(c.x)},${Math.round(c.z)} at ${Math.round(c.s)} ${JSON.stringify({ held: (c as never as { held: unknown }).held, by: (c as never as { blockedBy: number }).blockedBy, other: ((o) => o && [Math.round(o.x), Math.round(o.z), o.lane, o.nextLane, +o.v.toFixed(1)])((traffic.cars as Car[])[(c as never as { blockedBy: number }).blockedBy]) })}`);
      was.set(c, { lane: c.lane, dwell: d, still });
    }
  }
  if (process.env.ENDS) { const [a, b] = process.env.ENDS.split(',').map(Number); lanes.forEach((L, i) => { const h = heading(L, true); if (Math.hypot(h[0] - a, h[1] - b) < 16) console.log('ends', i, h.map((v) => +v.toFixed(2)).join(' '), 'kind', L.kind, 'len', Math.round(L.len), 'out', L.out.map((o) => o.to)); }); }
  return mine.map((i) => { const L = lanes[i], p = L.pts, into = lanes.flatMap((q, j) => (q.out.some((o) => o.to === i) ? [j] : [])); return { lane: i, from: [Math.round(p[0]), Math.round(p[1])], to: [Math.round(p[p.length - 2]), Math.round(p[p.length - 1])], halts: L.halts?.map(Math.round), next: L.out.map((o) => `${o.to}${lanes[o.to].busOnly ? 'b' : ''}`), into, ...by.get(i)!, still: Math.round(by.get(i)!.still), where: by.get(i)!.still > 20 ? stood.get(i) : undefined }; });
}

export { buildLanes };
/** For ../lanesame.mjs: what the map gives the traffic, once for both versions. */
export function inputs(wasm: BufferSource, tiles: Uint8Array) {
  initSync({ module: wasm });
  const g = new Game(tiles, 20261127, 8);
  g.release_boot?.();
  const st = g.stops(), med: [number, number, boolean?][] = [], kerb: [number, number][] = [];
  for (let i = 0; i < st.length; i += 4) (st[i + 3] === 3 || st[i + 3] === 4 || st[i + 3] === 6 ? med : st[i + 3] <= 2 ? kerb : []).push([st[i], st[i + 1], st[i + 3] === 6] as never);
  const f = (a: ArrayLike<number>) => new Float32Array(a);
  return { roads: f(g.minimap_roads()), plan: f(g.lane_plan()), ext: new Uint8Array(g.road_ext()), levels: f(g.road_levels()), tunnels: f(g.tunnels()), sites: f(g.signal_sites()), points: f(g.signal_points()), lines: f(g.stop_lines()), crossings: f(g.crossings()), med, kerb };
}
/** ...and the traffic of one version on its lanes, with lights, stops and crossings. */
export function traffic(m: ReturnType<typeof inputs>, lanes: Lane[]) {
  const t = new Traffic(lanes), sig = new Signals(m.sites, m.points, new Float32Array(0), m.lines, () => 0);
  t.setSignals(sig);
  t.setBusStops(m.med);
  t.setKerbStops(m.kerb);
  t.setCrossings(m.crossings);
  return { traffic: t, setTime: (s: number) => void ((sig as unknown as { t: number }).t = s) };
}
