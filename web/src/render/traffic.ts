// Vehicles in the street: parked cars (placed by the Rust core, solid for
// the player) and moving traffic on the main roads.
//
// Traffic drives on the right along lanes offset from the road centre lines
// (minimap_roads). Lanes are trimmed short of their ends and joined to a
// following lane with a cubic curve through the junction. Each car keeps a
// gap to whatever is ahead in its path (other cars, the player, pedestrians), stops
// before a crossing somebody is on (sim/crossings.ts),
// with a tie-break so two cars blocking each other at a junction cannot both
// wait forever.

import { BUS_FLOOR, BUS_SEATS, BUS_STAND } from './businterior';
import { Q } from '../settings';
import * as THREE from 'three';
import { carParts, CAR_TYPES, paintFor } from './cars';
import { BUS_ROUTES, pickRoute } from './busRoutes';
import { GREEN, RED, type Signals } from './signals';
import { damageAttributes, damageMaterial } from './damage';

/** Footprint half-extents (width, length); same as CAR_HALF in props.rs. */
export const CAR_HALF: [number, number][] = [
  [0.93, 2.42],
  [0.81, 1.82],
  [0.95, 2.34],
  [0.93, 2.42],
  [0.88, 2.56],
  [1.26, 5.5],
  [0.94, 2.5],
  [0.9, 2.12],
  [0.99, 2.58],
  [0.8, 1.8],
  // Two-wheelers (JS only: none come from the core's parked list).
  [0.38, 0.98],
  [0.4, 1.06],
  [0.3, 0.9],
  [0.32, 0.92],
];

const T = { sedan: 0, compact: 1, suv: 2, taxi: 3, truck: 4, bus: 5, large: 6, smallsuv: 7, van: 8, boxy: 9, scooter: 10, motorbike: 11, bicycle: 12, ttareungi: 13 };
/** Top speed in traffic for two-wheelers (m/s): delivery scooters keep up, bicycles do not. */
const TWO_VMAX: Record<number, number> = { 10: 12, 11: 13, 12: 5.5, 13: 4.5 };
const PARK_RANGE = 175 * Math.min(1.3, Math.max(0.6, Q.lod));
const MAX_MOVING = 72;
const LIVE_RANGE = 300;
/** Spawn index: lane pieces of at most PIECE m, binned in SPAWN_CELL m cells. */
const PIECE = 24;
const SPAWN_CELL = 64;
const cellKey = (cx: number, cz: number) => (cx + 32768) * 65536 + (cz + 32768);
/** Beyond this distance from the camera cars use the low-detail mesh. */
const NEAR_RANGE = 42;

export interface Lane {
  pts: Float32Array; // x, z
  cum: Float32Array;
  len: number;
  vmax: number;
  next: number[];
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
}

interface Mover {
  t: number;
  color: number;
  lane: number;
  s: number;
  v: number;
  // Junction curve (when lane < 0 the car is on it).
  curve: THREE.CubicBezierCurve | null;
  cu: number;
  clen: number;
  nextLane: number;
  x: number;
  z: number;
  yaw: number;
  stuck: number;
  ghost: number;
  blockedBy: number;
  /** Seconds left standing at a median stop; lane distance of the last stop served. */
  dwell?: number;
  served?: number;
  /** Buses: index into BUS_ROUTES. */
  route?: number;
  /** Buses: the kerb stop being served is one the bus stops at only on request (sim/busride.ts). */
  kerb?: boolean;
  /** Buses: held at the end of a lane with nowhere to go while the player rides (종점). */
  terminus?: boolean;
  /** A route to follow (sim/taxi.ts): the lanes to take at the next junctions, in order. */
  path?: number[];
  /** Stopping for people on a crossing. */
  yielding?: boolean;
  /** Pull up with the car's middle at distance `s` of lane `lane` (a taxi at the kerb). */
  pull?: { lane: number; s: number };
}

/** A moving car of the traffic simulation (buses carry their stop state). */
export type TrafficCar = Mover;

export interface CarInst {
  t: number;
  x: number;
  z: number;
  yaw: number;
  color: number;
  /** Distance rolled (m), turns the wheels. */
  roll?: number;
  /** Stable random number per vehicle (who sits inside). */
  seed?: number;
  /** Buses: index into BUS_ROUTES (number signs, livery); sedans: 1 = police livery. */
  route?: number;
  /** Police: officers out of the car on foot (no one drawn inside). */
  crew?: number;
  /** Driven by the player (the protagonist sits at the wheel; no generated driver). */
  player?: boolean;
  /** Parked and drawn by another layer for now (render/kit/alley.ts delivery scooters, through
   * sim/twowheel.ts): not drawn here until taken. */
  elsewhere?: boolean;
  /** Two-wheelers: lean into the turn (radians, + = to the left). */
  lean?: number;
  /** Height of the wheels' contact (subway stairs and halls; 0 / unset on the street). */
  y?: number;
  /** Nose-up pitch (radians) on stairs. */
  pitch?: number;
  /** In the subway station (player's vehicle, or one left there). */
  under?: boolean;
  /** Crush per face and dent centres (render/damage.ts). */
  dmg?: Float32Array;
  /** Windows (play/glass.ts): broken tempered panes (1 +x side, 2 -x side, 4 rear) and the
   * laminated windscreen's crack, hits + (across position + 1) / 2.01 (0: whole). */
  glassBits?: number;
  glassWeb?: number;
  /** No one inside any more (burnt out, abandoned): no occupants drawn. */
  empty?: boolean;
  /** Drawn by someone else (the bus the player walks into: render/busshell.ts): CarLayer draws
   * only its ground shadow and headlamp pool. */
  shell?: boolean;
  /** Buses: standing riders moved aside (x, z per BUS_STAND entry, model metres). */
  standOff?: Float32Array;
  /** A taxi hired by the player (sim/taxi.ts): only its driver drawn. */
  hire?: boolean;
}

/** Wheel radius per type (sedan, compact, SUV, taxi, truck, bus). */
const WHEEL_R = [0.33, 0.26, 0.37, 0.33, 0.33, 0.5, 0.34, 0.33, 0.36, 0.28, 0.27, 0.3, 0.34, 0.31];

// ------------------------------------------------------------------ occupants
/**
 * Seats per type in the car frame (x left, y = hip height above the road, z forward):
 * driver on the left (Korea drives on the right), front passenger, rear bench.
 */
export const SEATS: { d: [number, number, number]; p: [number, number, number]; r?: [number, number] }[] = [
  { d: [0.37, 0.52, 0.12], p: [-0.37, 0.52, 0.12], r: [-0.74, 0.55] }, // sedan
  { d: [0.34, 0.55, 0.0], p: [-0.34, 0.55, 0.0], r: [-0.78, 0.58] }, // compact
  { d: [0.4, 0.7, 0.18], p: [-0.4, 0.7, 0.18], r: [-0.66, 0.73] }, // suv
  { d: [0.37, 0.52, 0.12], p: [-0.37, 0.52, 0.12], r: [-0.74, 0.55] }, // taxi
  { d: [0.4, 1.08, 1.42], p: [-0.4, 1.08, 1.42] }, // 1-ton truck (cab-over)
  { d: [0.72, 1.12, 4.42], p: [0, 0, 0] }, // bus (passengers: see busRiders)
  { d: [0.38, 0.53, 0.1], p: [-0.38, 0.53, 0.1], r: [-0.8, 0.56] }, // large
  { d: [0.38, 0.64, 0.1], p: [-0.38, 0.64, 0.1], r: [-0.72, 0.67] }, // small SUV
  { d: [0.4, 0.72, 0.9], p: [-0.4, 0.72, 0.9], r: [-0.1, 0.75] }, // van
  { d: [0.34, 0.6, 0.05], p: [-0.34, 0.6, 0.05], r: [-0.75, 0.63] }, // boxy
  { d: [0, 0.84, -0.22], p: [0, 0, 0] }, // scooter (riders sit astride: no passengers)
  { d: [0, 0.92, -0.26], p: [0, 0, 0] }, // motorbike
  { d: [0, 0.98, -0.3], p: [0, 0, 0] }, // bicycle
  { d: [0, 0.92, -0.28], p: [0, 0, 0] }, // 또롱이
];
const RIDER_RANGE = 45;
export const RIDER_DRIVE = 0, RIDER_SIT = 1, RIDER_STAND = 2, RIDER_RIDE = 3;

/**
 * Drivers and passengers of the moving cars near the camera, written as
 * (x, hip y, z, yaw, seed, pose) into `out`; returns the count.
 */
/**
 * Drawn size of a vehicle: village buses (마을버스) use the city bus model scaled down to a
 * 9 m midibus. Collision keeps the full box.
 */
export function sizeOf(c: CarInst): number {
  return c.t === T.bus && c.route !== undefined && BUS_ROUTES[c.route].kind === 'village' ? 0.84 : 1;
}

const hh = (a: number, k: number) => {
  const x = Math.sin(a * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Is seat k of the city bus with this seed taken by a seated rider? (window seats fill first) */
export function busSeated(seed: number, k: number): boolean {
  return hh(seed, k) < (Math.abs(BUS_SEATS[k].x) > 0.6 ? 0.5 : 0.22);
}

/** Does someone stand at BUS_STAND entry k in the city bus with this seed? */
export function busStanding(seed: number, k: number): boolean {
  return hh(seed, 80 + k) < 0.3;
}

export function riders(cars: CarInst[], cx: number, cz: number, out: Float32Array): number {
  let n = 0;
  const cap = out.length / 6;
  const put = (c: CarInst, lx: number, ly: number, lz: number, seed: number, pose: number) => {
    if (n >= cap) return;
    const sc = sizeOf(c);
    lx *= sc;
    ly *= sc;
    lz *= sc;
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    out.set([c.x + lx * cs + lz * sn, ly, c.z - lx * sn + lz * cs, c.yaw, seed, pose], n * 6);
    n++;
  };
  for (const c of cars) {
    if (Math.abs(c.x - cx) > RIDER_RANGE || Math.abs(c.z - cz) > RIDER_RANGE) continue;
    if (Math.hypot(c.x - cx, c.z - cz) > RIDER_RANGE) continue;
    if (c.player || c.crew || c.empty) continue;
    const seed = (c.seed ??= Math.random());
    const st = SEATS[c.t];
    put(c, st.d[0], st.d[1], st.d[2], seed, c.t >= T.scooter ? RIDER_RIDE : RIDER_DRIVE);
    if (c.t === 5) {
      // City bus: window seats (low floor up front, raised rear section) and a few standing.
      // On the seats of the bus interior (render/businterior.ts), window seats first.
      BUS_SEATS.forEach((q, k) => {
        if (busSeated(seed, k)) put(c, q.x, q.hip, q.z, hh(seed, 40 + k), RIDER_SIT);
      });
      const off = c.standOff;
      BUS_STAND.forEach(([x, z], k) => {
        if (busStanding(seed, k)) put(c, x + (off ? off[k * 2] : 0), BUS_FLOOR, z + (off ? off[k * 2 + 1] : 0), hh(seed, 100 + k), RIDER_STAND);
      });
      continue;
    }
    if (c.t >= T.scooter || c.hire) continue;
    const taxi = c.t === 3;
    if (hh(seed, 1) < (taxi ? 0.12 : 0.28)) put(c, st.p[0], st.p[1], st.p[2], hh(seed, 2), RIDER_SIT);
    if (st.r) {
      if (hh(seed, 3) < (taxi ? 0.55 : 0.14)) put(c, -0.38, st.r[1], st.r[0], hh(seed, 4), RIDER_SIT);
      if (hh(seed, 5) < (taxi ? 0.2 : 0.07)) put(c, 0.38, st.r[1], st.r[0], hh(seed, 6), RIDER_SIT);
    }
  }
  return n;
}

/** A taxi with nobody in the back (the riders drawn for it, see riders): free to hail. */
export function taxiVacant(c: CarInst) {
  if (c.t !== 3 || c.empty) return false;
  const seed = (c.seed ??= Math.random());
  return hh(seed, 1) >= 0.12 && hh(seed, 3) >= 0.55 && hh(seed, 5) >= 0.2;
}

// ------------------------------------------------------------------ lanes
const KIND_PRIMARY = 1;
const KIND_SECONDARY = 2;
const KIND_TERTIARY = 3;
const KIND_LINK = 8;
const KIND_BUS = 10;
const ONEWAY = 0x80;

function offsetLine(src: number[], off: number, reverse: boolean): number[] {
  const p = reverse ? reversePts(src) : src;
  const n = p.length / 2;
  const out: number[] = [];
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
    const k = off / Math.max(0.5, mx * nax + mz * naz);
    out.push(p[i * 2] + mx * k, p[i * 2 + 1] + mz * k);
  }
  return out;
}

function reversePts(p: number[]): number[] {
  const o: number[] = [];
  for (let i = p.length / 2 - 1; i >= 0; i--) o.push(p[i * 2], p[i * 2 + 1]);
  return o;
}

/** Cut `a` meters from the start and `b` from the end of a polyline. */
function trim(p: number[], a: number, b: number): number[] | null {
  const n = p.length / 2;
  let len = 0;
  for (let i = 1; i < n; i++) len += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
  if (len < a + b + 6) return null;
  const at = (s: number) => {
    let acc = 0;
    for (let i = 1; i < n; i++) {
      const l = Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
      if (acc + l >= s) {
        const t = (s - acc) / (l || 1);
        return { i, x: p[i * 2 - 2] + (p[i * 2] - p[i * 2 - 2]) * t, z: p[i * 2 - 1] + (p[i * 2 + 1] - p[i * 2 - 1]) * t };
      }
      acc += l;
    }
    return { i: n - 1, x: p[n * 2 - 2], z: p[n * 2 - 1] };
  };
  const s0 = at(a);
  const s1 = at(len - b);
  const out = [s0.x, s0.z];
  for (let i = s0.i; i < s1.i; i++) out.push(p[i * 2], p[i * 2 + 1]);
  out.push(s1.x, s1.z);
  return out;
}

function makeLane(p: number[], vmax: number, bus: boolean, busOnly = false): Lane {
  const n = p.length / 2;
  const cum = new Float32Array(n);
  for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
  return { pts: new Float32Array(p), cum, len: cum[n - 1], vmax, next: [], bus, busOnly };
}

/** `plan`: the core's lane plan (kta_core::lanes, 5 floats a road: forward, backward, lane
 *  width, centre gap, margin), the lanes painted on the road; without it the width decides. */
export function buildLanes(roads: Float32Array, plan?: Float32Array): Lane[] {
  const lanes: Lane[] = [];
  for (let i = 0, ri = 0; i < roads.length; ri++) {
    const pl = plan && plan[ri * 5] > 0 ? plan.subarray(ri * 5, ri * 5 + 5) : null;
    const n = roads[i];
    const kind = roads[i + 1];
    const width = roads[i + 2];
    const pts = Array.from(roads.subarray(i + 3, i + 3 + n * 2));
    i += 3 + n * 2;
    const base = kind & ~ONEWAY;
    // Median busway runs (one lane in the direction of travel, already broken at junctions).
    if (base === KIND_BUS) {
      const t = n >= 2 ? trim(pts, 1, 1) : null;
      if (t) lanes.push(makeLane(t, 11, true, true));
      continue;
    }
    if (![KIND_PRIMARY, KIND_SECONDARY, KIND_TERTIARY, KIND_LINK].includes(base) || n < 2) continue;
    const oneway = (kind & ONEWAY) !== 0;
    // Free-flow speeds under Seoul's 안전속도 5030 (50 km/h main roads), a little under the limit for Hongdae's busy streets.
    const vmax = base === KIND_PRIMARY ? 11.5 : base === KIND_SECONDARY ? 9.5 : base === KIND_LINK ? 7.5 : 7.5;
    const end = Math.min(9, 3 + width * 0.45);
    if (oneway) {
      const nl = pl ? pl[0] : Math.max(1, Math.round(width / 3.3));
      for (let k = 0; k < nl; k++) {
        const off = pl ? -width / 2 + pl[4] + (k + 0.5) * pl[2] : -width / 2 + ((k + 0.5) * width) / nl;
        const t = trim(offsetLine(pts, off, false), end, end);
        if (t) lanes.push(makeLane(t, vmax, k === nl - 1 && base === KIND_PRIMARY));
      }
    } else {
      const nl = pl ? pl[0] : Math.max(1, Math.round(width / 2 / 3.3));
      for (const rev of [false, true]) {
        for (let k = 0; k < nl; k++) {
          const off = pl ? pl[3] / 2 + (k + 0.5) * pl[2] : ((k + 0.5) * width) / 2 / nl;
          const t = trim(offsetLine(pts, off, rev), end, end);
          if (t) lanes.push(makeLane(t, vmax, k === nl - 1 && base !== KIND_TERTIARY));
        }
      }
    }
  }
  // Join lane ends to nearby lane starts heading roughly the same way (no U-turns).
  // (lane starts by 32 m cell: a start within 30 m of an end is in the 3 x 3 cells round it;
  // trying every pair took seconds for the whole map)
  const SC = 32;
  const cellKey = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);
  const starts = new Map<number, number[]>();
  lanes.forEach((L, b) => {
    const k = cellKey(Math.floor(L.pts[0] / SC), Math.floor(L.pts[1] / SC));
    const v = starts.get(k);
    if (v) v.push(b);
    else starts.set(k, [b]);
  });
  const near: number[] = [];
  for (let a = 0; a < lanes.length; a++) {
    const A = lanes[a];
    const m = A.pts.length;
    const ex = A.pts[m - 2];
    const ez = A.pts[m - 1];
    let dx = ex - A.pts[m - 4];
    let dz = ez - A.pts[m - 3];
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl;
    dz /= dl;
    near.length = 0;
    const ci = Math.floor(ex / SC), cj = Math.floor(ez / SC);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const b of starts.get(cellKey(i, j)) ?? []) near.push(b);
    near.sort((p, q) => p - q); // (in lane order, as before)
    for (const b of near) {
      if (a === b) continue;
      const B = lanes[b];
      const sx = B.pts[0];
      const sz = B.pts[1];
      const d = Math.hypot(sx - ex, sz - ez);
      if (d > 30 || d < 1) continue;
      let bx = B.pts[2] - sx;
      let bz = B.pts[3] - sz;
      const bl = Math.hypot(bx, bz) || 1;
      bx /= bl;
      bz /= bl;
      const turn = dx * bx + dz * bz;
      if (turn < -0.3) continue;
      // Nothing turns into a busway from a general lane; a busway carries on along the
      // corridor, or leaves it straight ahead where it ends.
      if (B.busOnly && !A.busOnly) continue;
      if (A.busOnly && !B.busOnly && turn < 0.8) continue;
      // The start must lie ahead of the end, not behind it.
      if ((sx - ex) * dx + (sz - ez) * dz < 0.5) continue;
      A.next.push(b);
    }
  }
  // General lanes alongside a busway (same heading, within the carriageway).
  const ways = lanes.filter((l) => l.busOnly);
  // (busway points by 32 m cell: a point within 16 m is in the 3 x 3 cells round the lane's middle)
  const wayPts = new Map<number, Lane[]>();
  for (const W of ways) {
    for (let i = 0; i + 3 < W.pts.length; i += 2) {
      const k = cellKey(Math.floor(W.pts[i] / SC), Math.floor(W.pts[i + 1] / SC));
      const v = wayPts.get(k);
      if (!v) wayPts.set(k, [W]);
      else if (v[v.length - 1] !== W) v.push(W);
    }
  }
  for (const L of lanes) {
    if (L.busOnly || !ways.length) continue;
    const m = (L.pts.length >> 2) << 1;
    const mx = L.pts[m];
    const mz = L.pts[m + 1];
    const hx = L.pts[m + 2] - L.pts[m - 2] || L.pts[2] - L.pts[0];
    const hz = L.pts[m + 3] - L.pts[m - 1] || L.pts[3] - L.pts[1];
    const hl = Math.hypot(hx, hz) || 1;
    const cand = new Set<Lane>();
    const ci = Math.floor(mx / SC), cj = Math.floor(mz / SC);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const W of wayPts.get(cellKey(i, j)) ?? []) cand.add(W);
    L.besideBusway = [...cand].some((W) => {
      for (let i = 0; i + 3 < W.pts.length; i += 2) {
        const wx = W.pts[i + 2] - W.pts[i];
        const wz = W.pts[i + 3] - W.pts[i + 1];
        if (Math.hypot(W.pts[i] - mx, W.pts[i + 1] - mz) < 16 && (wx * hx + wz * hz) / (Math.hypot(wx, wz) * hl || 1) > 0.8) return true;
      }
      return false;
    });
  }
  return lanes;
}

export function laneAt(L: Lane, s: number, out: { x: number; z: number; dx: number; dz: number }) {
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
}

// ------------------------------------------------------------------ simulation
export class Traffic {
  readonly cars: Mover[] = [];
  private rnd = 1234567;
  private tmp = { x: 0, z: 0, dx: 0, dz: 0 };
  /**
   * Lane pieces (at most PIECE m of a lane each) binned in SPAWN_CELL grid cells, for placing cars
   * near the player: a pick over the whole map's lanes (the old way) almost never lands in the
   * 150-260 m ring on the full map, so every car left behind at speed retried 24 picks, each a
   * walk over all lanes, every frame.
   */
  private pieceLane: Int32Array;
  private pieceS: Float32Array;
  private pieceW: Float32Array;
  private cellPieces = new Map<number, number[]>();
  /** Pieces in the ring round the player and their running weights (rebuilt as the player moves). */
  private ring: { x: number; z: number; minD: number; maxD: number; ids: number[]; acc: Float32Array; total: number } | null = null;

  private signals: Signals | null = null;
  /** Cars wanted on the roads around the player (time of day sets it, up to MAX_MOVING). */
  target = MAX_MOVING;
  /**
   * Weather (sim/weatherlife.ts): free-flow speed factor (snow, heavy rain, fog) and how hard the
   * drivers dare brake on the road as it is (grip: wet, snow, ice), so they keep longer gaps.
   */
  speedK = 1;
  brakeK = 1;
  /** Half extents of the player's footprint (a person, or the car they drive). */
  playerBox: [number, number] = [0.4, 0.4];
  /** Heading of the player's car (rad): a car across a lane is as wide there as it is long. */
  playerYaw = 0;
  /** Other vehicles outside the traffic (police, the player's parked cars): cars stop for them. */
  obstacles: { x: number; z: number; hw: number; hl: number }[] = [];
  /** The bus the player rides inside (sim/busride.ts): it does not stop for the player, and is
   * never taken away (held at a dead end instead of being moved elsewhere). */
  rider: Mover | null = null;
  /** Does this bus stop at this kerb stop? (someone rides it, or waits at the pole). Kerb buses
   * pass kerb stops otherwise, as before. */
  wantsKerb: (c: Mover, x: number, z: number) => boolean = () => false;

  /** The crossings (sim/crossings.ts; 9 numbers each), and the people on them now (5 each). */
  private crossings: Float32Array | null = null;
  crossers: Float32Array | null = null;
  crosserCount = 0;
  private onBend = [new THREE.Vector2(), new THREE.Vector2()];
  /** Debug: how often a car began to stop for people on a crossing. */
  yields = 0;

  /** Attach the painted crossings: where each lane runs over one. */
  setCrossings(data: Float32Array) {
    this.crossings = data;
    for (let c = 0; c * 9 < data.length; c++) {
      const [ax, az, bx, bz, hl] = data.subarray(c * 9, c * 9 + 5);
      const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      const seen = new Set<number>();
      // (lane pieces are filed by their middle: the cells round the crossing's ends and middle)
      for (const f of [0, 0.5, 1]) {
        const cx = Math.floor((ax + (bx - ax) * f) / SPAWN_CELL), cz = Math.floor((az + (bz - az) * f) / SPAWN_CELL);
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const id of this.cellPieces.get(cellKey(cx + i, cz + j)) ?? []) seen.add(this.pieceLane[id]);
      }
      for (const li of seen) {
        const L = this.lanes[li];
        for (let i = 0; i + 3 < L.pts.length; i += 2) {
          // the lane segment p + d t against the crossing's centre line
          const px = L.pts[i] - ax, pz = L.pts[i + 1] - az;
          const dx = L.pts[i + 2] - L.pts[i], dz = L.pts[i + 3] - L.pts[i + 1];
          const side = px * uz - pz * ux, step = dx * uz - dz * ux;
          if (Math.abs(step) < 1e-4) continue;
          const t = -side / step;
          if (t < 0 || t >= 1) continue;
          const at = (px + dx * t) * ux + (pz + dz * t) * uz;
          if (at < 0 || at > len) continue;
          const seg = Math.hypot(dx, dz);
          (L.zebras ??= []).push({ s: L.cum[i >> 1] + seg * t, c, at, hl: Math.min(4, hl * (seg / Math.abs(step))) });
        }
      }
    }
    for (const L of this.lanes) L.zebras?.sort((a, b) => a.s - b.s);
  }

  /**
   * Room ahead of a car's nose up to the next crossing it has to stop at for people (1 m short of
   * the paint): somebody in its way there, or who will be before it is past. 1e9: none.
   */
  private crossingGap(c: Mover, px: number, pz: number): number {
    const data = this.crossings;
    if (!data) return 1e9;
    const on = c.lane >= 0;
    const zs = this.lanes[on ? c.lane : c.nextLane]?.zebras;
    if (!zs) return 1e9;
    const [hw, hl] = CAR_HALF[c.t];
    const from = on ? c.s : -(1 - c.cu) * c.clen;
    const v = Math.max(c.v, 2.5);
    for (const z of zs) {
      const d = z.s - z.hl - from - hl;
      if (d < -0.6) continue; // on it already, or past
      if (d > 7 + c.v * 2) break;
      const time = (d + 2 * z.hl + 2 * hl) / v + 0.6, reach = hw + 0.8;
      const o = z.c * 9;
      const ax = data[o], az = data[o + 1], len = Math.hypot(data[o + 2] - ax, data[o + 3] - az);
      const ux = (data[o + 2] - ax) / len, uz = (data[o + 3] - az) / len;
      let hold = false;
      const w = this.crossers;
      for (let k = 0; w && !hold && k < this.crosserCount * 5; k += 5) {
        if (w[k] !== z.c) continue;
        const at = (w[k + 1] - ax) * ux + (w[k + 2] - az) * uz - z.at;
        const go = w[k + 3] * ux + w[k + 4] * uz;
        hold = Math.abs(at) < reach || (at * go < 0 && Math.abs(at) - reach < Math.max(Math.abs(go), 0.8) * time);
      }
      if (!hold && this.playerBox[0] < 0.6) {
        // the player on foot counts as anybody else
        const x = px - ax, zz = pz - az, at = x * ux + zz * uz;
        hold = Math.abs(x * uz - zz * ux) < z.hl + 0.4 && at > 0.3 && at < len - 0.3 && Math.abs(at - z.at) < reach + 2.2;
      }
      if (hold) return d - 1;
    }
    return 1e9;
  }

  /** Take a car out of the traffic (the player carjacks it). */
  take(c: Mover) {
    const i = this.cars.indexOf(c);
    if (i < 0) return;
    this.cars.splice(i, 1);
    for (const o of this.cars) o.blockedBy = -1;
  }

  /** Attach junction signals: lanes ending at a signalised junction get a stop line. */
  setSignals(sig: Signals) {
    this.signals = sig;
    for (const L of this.lanes) {
      const m = L.pts.length;
      const ex = L.pts[m - 2];
      const ez = L.pts[m - 1];
      let hx = ex - L.pts[m - 4];
      let hz = ez - L.pts[m - 3];
      const hl = Math.hypot(hx, hz) || 1;
      hx /= hl;
      hz /= hl;
      let best = -1;
      let bd = 26;
      sig.points.forEach((p, i) => {
        const d = Math.hypot(p.x - ex, p.z - ez);
        // Ahead of the lane end (the lane runs into this junction).
        if (d < bd && (p.x - ex) * hx + (p.z - ez) * hz > -1) {
          bd = d;
          best = i;
        }
      });
      if (best < 0) continue;
      const p = sig.points[best];
      // At the line painted across this lane (kta_core props, behind the crossing), the last one
      // before the junction; without one, where the crossing's would be.
      let s = L.len - Math.max(0, p.half + 7.8 - bd);
      let ds = 1e9;
      for (const q of sig.stopLines) {
        const dx = q.x - ex, dz = q.z - ez;
        if (dx * dx + dz * dz > 3600 || q.hx * hx + q.hz * hz < 0.8) continue;
        const back = -(dx * hx + dz * hz);
        const side = Math.abs(dx * hz - dz * hx);
        if (back > -8 && back < ds && side < q.w * 0.5) [ds, s] = [back, L.len - Math.max(0, back)];
      }
      if (s < 4) continue;
      L.stop = { s, site: p.site, group: sig.groupOf(p.site, hx, hz) };
    }
  }

  /** Median platforms (x, z) beside the busways: buses dwell there. */
  setBusStops(stops: [number, number][]) {
    // Each platform serves the nearest busway (one direction): distance and lane position.
    const near = (L: Lane, x: number, z: number) => {
      let best = 1e9;
      let bs = -1;
      for (let i = 0; i + 3 < L.pts.length; i += 2) {
        const ax = L.pts[i], az = L.pts[i + 1];
        const dx = L.pts[i + 2] - ax, dz = L.pts[i + 3] - az;
        const l2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        const d = Math.hypot(ax + dx * u - x, az + dz * u - z);
        if (d < best) {
          best = d;
          bs = L.cum[i >> 1] + u * Math.sqrt(l2);
        }
      }
      return [best, bs];
    };
    const ways = this.lanes.filter((l) => l.busOnly);
    for (const [x, z] of stops) {
      let bd = 7;
      let bl: Lane | null = null;
      let bs = 0;
      for (const L of ways) {
        const [d, s] = near(L, x, z);
        if (d < bd) [bd, bl, bs] = [d, L, s];
      }
      // Not right at either end of the run (the bus would block the junction).
      if (!bl || bs < 8 || bs > bl.len - 8) continue;
      (bl.halts ??= []).push(bs);
      bl.halts.sort((a, b) => a - b);
    }
  }

  /**
   * Kerb stops (pole, shelter, smart shelter: x, z): each on the outermost general lane running
   * past it on its right-hand side, a stop where the bus's front door comes to the pole.
   */
  setKerbStops(stops: [number, number][]) {
    for (const [x, z] of stops) {
      let bd = 7.5;
      let bl: Lane | null = null;
      let bs = 0;
      for (const L of this.lanes) {
        if (L.busOnly) continue;
        if (Math.abs(L.pts[0] - x) > L.len + 10 && Math.abs(L.pts[1] - z) > L.len + 10) continue;
        for (let i = 0; i + 3 < L.pts.length; i += 2) {
          const ax = L.pts[i], az = L.pts[i + 1];
          const dx = L.pts[i + 2] - ax, dz = L.pts[i + 3] - az;
          const l2 = dx * dx + dz * dz || 1;
          const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
          const qx = ax + dx * u, qz = az + dz * u;
          const d = Math.hypot(qx - x, qz - z);
          // On the lane's right (kerb) side: (-dz, dx) is the right-hand normal here.
          if (d < bd && d > 0.8 && ((x - qx) * -dz + (z - qz) * dx) > 0) {
            bd = d;
            bl = L;
            bs = L.cum[i >> 1] + u * Math.sqrt(l2);
          }
        }
      }
      if (!bl) continue;
      // The bus's middle 3.6 m short of the pole (its front door there); clear of the lane's ends.
      const s = bs - 3.6;
      if (s < 8 || s > bl.len - 6) continue;
      (bl.kerbHalts ??= []).push({ s, x, z });
      bl.kerbHalts.sort((a, b) => a.s - b.s);
    }
  }

  /** The next stop ahead of bus c on lane L (distance along it), or null. */
  private nextHalt(c: Mover, L: Lane): { s: number; kerb: boolean } | null {
    let best: { s: number; kerb: boolean } | null = null;
    const ok = (h: number) => h > (c.served ?? -1) + 1 && h >= c.s - 0.5;
    for (const h of L.halts ?? []) {
      if (!ok(h)) continue;
      best = { s: h, kerb: false };
      break;
    }
    for (const k of L.kerbHalts ?? []) {
      if (best && k.s >= best.s) break;
      if (!ok(k.s) || !this.wantsKerb(c, k.x, k.z)) continue;
      best = { s: k.s, kerb: true };
      break;
    }
    return best;
  }

  constructor(readonly lanes: Lane[]) {
    const lane: number[] = [], s0: number[] = [], w: number[] = [];
    const at = { x: 0, z: 0, dx: 0, dz: 0 };
    lanes.forEach((l, i) => {
      const n = Math.max(1, Math.ceil(l.len / PIECE));
      const piece = l.len / n;
      for (let k = 0; k < n; k++) {
        laneAt(l, (k + 0.5) * piece, at);
        const id = lane.length;
        lane.push(i);
        s0.push(k * piece);
        // Busways carry only buses: a share of the traffic close to their real headways.
        w.push(l.busOnly ? piece * 0.35 : piece);
        const key = cellKey(Math.floor(at.x / SPAWN_CELL), Math.floor(at.z / SPAWN_CELL));
        const c = this.cellPieces.get(key);
        if (c) c.push(id);
        else this.cellPieces.set(key, [id]);
      }
    });
    this.pieceLane = Int32Array.from(lane);
    this.pieceS = Float32Array.from(s0);
    this.pieceW = Float32Array.from(w);
  }

  /** The lane pieces whose cell may hold points minD..maxD from (px, pz), weighted by length. */
  private ringAt(px: number, pz: number, minD: number, maxD: number) {
    const r = this.ring;
    if (r && r.minD === minD && r.maxD === maxD && Math.abs(r.x - px) < SPAWN_CELL * 0.5 && Math.abs(r.z - pz) < SPAWN_CELL * 0.5) return r;
    const ids: number[] = [];
    const half = SPAWN_CELL * Math.SQRT1_2 + SPAWN_CELL * 0.5; // the cell's reach plus the slack before a rebuild
    const c0x = Math.floor((px - maxD - half) / SPAWN_CELL), c1x = Math.floor((px + maxD + half) / SPAWN_CELL);
    const c0z = Math.floor((pz - maxD - half) / SPAWN_CELL), c1z = Math.floor((pz + maxD + half) / SPAWN_CELL);
    for (let cz = c0z; cz <= c1z; cz++)
      for (let cx = c0x; cx <= c1x; cx++) {
        const list = this.cellPieces.get(cellKey(cx, cz));
        if (!list) continue;
        const d = Math.hypot((cx + 0.5) * SPAWN_CELL - px, (cz + 0.5) * SPAWN_CELL - pz);
        if (d > maxD + half || d < minD - half) continue;
        for (const id of list) ids.push(id);
      }
    const acc = r && r.acc.length >= ids.length ? r.acc : new Float32Array(Math.max(64, ids.length * 2));
    let t = 0;
    for (let i = 0; i < ids.length; i++) acc[i] = t += this.pieceW[ids[i]];
    return (this.ring = { x: px, z: pz, minD, maxD, ids, acc, total: t });
  }

  private rand() {
    this.rnd = (this.rnd * 1664525 + 1013904223) >>> 0;
    return this.rnd / 4294967296;
  }

  private pickType(L: Lane): number {
    if (L.busOnly) return T.bus;
    const r = this.rand();
    if (L.bus && !L.besideBusway && r < 0.16) return T.bus;
    // Taxis are common on Hongdae's main roads; the rest follows Mapo-gu's registrations
    // (서울시 신규 자동차 등록 정보 2016-2021, 39,324 cars): mid SUV 22%, large sedan 22%,
    // midsize 15%, 1-ton truck 9%, compact 9%, small SUV 8.5%, minivan 8%, kei 5%, boxy kei 2%.
    if (r < 0.2) return T.taxi;
    // Two-wheelers: delivery scooters are everywhere in Hongdae; a few motorbikes and bicycles
    // (the public 또롱이 among them) ride in the outer lanes.
    if (r < 0.27) return T.scooter;
    if (r < 0.285) return T.motorbike;
    if (r < 0.3) return this.rand() < 0.5 ? T.ttareungi : T.bicycle;
    const q = this.rand() * 100;
    const W: [number, number][] = [[T.suv, 21.8], [T.large, 21.7], [T.sedan, 14.9], [T.truck, 9.1], [T.compact, 13.7], [T.smallsuv, 8.5], [T.van, 8.2], [T.boxy, 2.1]];
    let acc = 0;
    for (const [t, w] of W) {
      acc += w;
      if (q < acc) return t;
    }
    return T.sedan;
  }

  /** Place a car on a random lane point, `minD`..`maxD` from (px, pz). */
  private spawn(car: Mover | null, px: number, pz: number, minD: number, maxD: number): Mover | null {
    const ring = this.ringAt(px, pz, minD, maxD);
    if (!ring.ids.length) return null;
    for (let tries = 0; tries < 24; tries++) {
      // A piece by length (binary search of the running weights), then a point along it.
      const r = this.rand() * ring.total;
      let lo = 0, hi = ring.ids.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (ring.acc[mid] < r) lo = mid + 1;
        else hi = mid;
      }
      const id = ring.ids[lo];
      const li = this.pieceLane[id];
      const L = this.lanes[li];
      const s = Math.min(L.len, this.pieceS[id] + this.rand() * Math.min(PIECE, L.len - this.pieceS[id]));
      laneAt(L, s, this.tmp);
      const d = Math.hypot(this.tmp.x - px, this.tmp.z - pz);
      if (d < minD || d > maxD) continue;
      if (this.cars.some((c) => c !== car && Math.hypot(c.x - this.tmp.x, c.z - this.tmp.z) < 14)) continue;
      const t = this.pickType(L);
      const c: Mover = car ?? ({} as Mover);
      // Buses run a real route: trunk (간선) and express (광역) on the median busways,
      // feeder (지선) and village (마을) buses in the kerb lanes; the route sets the livery.
      const route = t === T.bus ? pickRoute(L.busOnly, this.rand()) : undefined;
      Object.assign(c, {
        t,
        route,
        color: route !== undefined ? BUS_ROUTES[route].color : paintFor(CAR_TYPES[t], this.rand() * 1000),
        lane: li,
        s,
        v: L.vmax * 0.7,
        curve: null,
        cu: 0,
        clen: 0,
        nextLane: -1,
        x: this.tmp.x,
        z: this.tmp.z,
        yaw: Math.atan2(this.tmp.dx, this.tmp.dz),
        stuck: 0,
        ghost: 0,
        blockedBy: -1,
        dwell: 0,
        served: -1,
      });
      return c;
    }
    return null;
  }

  update(dt: number, px: number, pz: number, crowd: Float32Array | null) {
    if (!this.lanes.length) return;
    // Keep the population near the player. New cars appear in view only at start-up; later the
    // count follows the hour by adding cars 150 m+ away and letting surplus ones drive off.
    const want = Math.min(MAX_MOVING, Math.round(this.target));
    const first = this.cars.length === 0;
    for (let tries = first ? want * 3 : 1; tries > 0 && this.cars.length < want; tries--) {
      const c = this.spawn(null, px, pz, first ? 0 : 150, first ? LIVE_RANGE * 0.8 : 260);
      if (c) this.cars.push(c);
      else if (!first) break;
    }
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      if (Math.hypot(c.x - px, c.z - pz) <= LIVE_RANGE) continue;
      if (this.cars.length > want) this.cars.splice(i, 1);
      else this.spawn(c, px, pz, 150, 260);
    }
    const cars = this.cars;
    const n = cars.length;
    // Gap ahead of each car.
    for (let i = 0; i < n; i++) {
      const c = cars[i];
      const hx = Math.sin(c.yaw);
      const hz = Math.cos(c.yaw);
      const [hwI, hlI] = CAR_HALF[c.t];
      const look = 10 + c.v * 2.2;
      let gap = 1e9;
      let by = -1;
      const test = (x: number, z: number, hw: number, hl: number, id: number) => {
        const rx = x - c.x;
        const rz = z - c.z;
        const along = rx * hx + rz * hz;
        if (along <= 0 || along > look + hl) return;
        const lat = Math.abs(rx * hz - rz * hx);
        if (lat > hwI + hw + 0.5) return;
        const g = along - hlI - hl;
        if (g < gap) {
          gap = g;
          by = id;
        }
      };
      if (c.ghost <= 0) {
        for (let j = 0; j < n; j++) {
          if (j === i) continue;
          const o = cars[j];
          if (Math.abs(o.x - c.x) > 40 || Math.abs(o.z - c.z) > 40) continue;
          test(o.x, o.z, CAR_HALF[o.t][0], CAR_HALF[o.t][1], j);
        }
      }
      if (c !== this.rider) {
        // The player's footprint as this car sees it (turned by the difference in heading): a car
        // waiting across the junction, or stopped at an angle, is long across this lane, and was
        // driven into when taken as only its width wide.
        const [bw, bl] = this.playerBox;
        const dy = this.playerYaw - c.yaw, cs = Math.abs(Math.cos(dy)), sn = Math.abs(Math.sin(dy));
        test(px, pz, bw * cs + bl * sn, bl * cs + bw * sn, -2);
      }
      for (const o of this.obstacles) if (Math.abs(o.x - c.x) < 40 && Math.abs(o.z - c.z) < 40) test(o.x, o.z, o.hw, o.hl, -4);
      if (crowd) {
        // Turning, the car goes where its curve goes, not where the nose points: whoever is there.
        const bend = c.lane < 0 && c.curve ? c.curve : null;
        if (bend) {
          bend.getPointAt(Math.min(1, c.cu + (hlI + 0.9) / c.clen), this.onBend[0]);
          bend.getPointAt(Math.min(1, c.cu + (hlI + 2.2) / c.clen), this.onBend[1]);
        }
        for (let k = 0; k < crowd.length; k += 4) {
          const x = crowd[k];
          const z = crowd[k + 1];
          // People walk the pavements and wait at the kerbs: only somebody right in front of the
          // nose stops a car there (those on the crossings: below, and crossingGap).
          if (Math.abs(x - c.x) > 9 || Math.abs(z - c.z) > 9) continue;
          if (bend) {
            const r = (hwI + 0.4) ** 2;
            for (let q = 0; q < 2; q++) {
              const p = this.onBend[q], g = q ? 1.6 : 0.4;
              if ((x - p.x) ** 2 + (z - p.y) ** 2 < r && g < gap) {
                gap = g;
                by = -3;
              }
            }
          }
          const rx = x - c.x, rz = z - c.z, al = rx * hx + rz * hz;
          if (al > hlI + 2.6 || Math.abs(rx * hz - rz * hx) > hwI + 0.4) continue;
          test(x, z, 0.35, 0.35, -3);
        }
        const w = this.crossers;
        for (let k = 0; w && k < this.crosserCount * 5; k += 5) {
          if (Math.abs(w[k + 1] - c.x) > 30 || Math.abs(w[k + 2] - c.z) > 30) continue;
          test(w[k + 1], w[k + 2], 0.35, 0.35, -3);
        }
      }
      (c as Mover & { gap: number }).gap = gap;
      c.blockedBy = by;
    }
    for (let i = 0; i < n; i++) {
      const c = cars[i] as Mover & { gap: number };
      let gap = c.gap;
      // Mutual block (two cars nose to nose across a junction): the lower index goes.
      if (c.blockedBy >= 0 && cars[c.blockedBy].blockedBy === i && i < c.blockedBy) gap = 1e9;
      const L = c.lane >= 0 ? this.lanes[c.lane] : null;
      if (c !== this.rider || c.v > 0) {
        // People on a crossing ahead (turning into a street, or at a zebra): they go first.
        const g = this.crossingGap(c, px, pz);
        if (g < 1e8) {
          if (!c.yielding) this.yields++;
          c.yielding = true;
          gap = Math.min(gap, g + 2.2);
        } else c.yielding = false;
      }
      // Red (or a yellow there is room to stop for): the stop line is an obstacle.
      if (L?.stop && this.signals && c.s < L.stop.s + 0.3) {
        const st = this.signals.state(L.stop.site, L.stop.group);
        if (st !== GREEN) {
          const g = L.stop.s - c.s - CAR_HALF[c.t][1] + 2.2;
          if (st === RED || g > (c.v * c.v) / (2 * 4.5) + 1.0) gap = Math.min(gap, g);
        }
      }
      // Median stop: pull up with the bus centred on the platform, stand there, move on. Kerb
      // stops: only when someone rides or waits (front door at the pole), a shorter stand.
      if (L && c.t === T.bus && (L.halts || L.kerbHalts || (c.dwell ?? 0) > 0)) {
        if ((c.dwell ?? 0) > 0) {
          c.dwell! -= dt;
          gap = Math.min(gap, 0);
          if (c.dwell! <= 0) c.served = c.s;
        } else {
          const h = this.nextHalt(c, L);
          if (h) {
            gap = Math.min(gap, h.s - c.s + 2.2);
            if (h.s - c.s < 0.6 && c.v < 0.4) {
              c.kerb = h.kerb;
              c.dwell = h.kerb ? 7 + this.rand() * 5 : 9 + this.rand() * 12;
            }
          }
        }
      }
      // A taxi pulling up at the kerb (sim/taxi.ts): the spot is a stop line.
      if (c.pull && c.lane === c.pull.lane) gap = Math.min(gap, c.pull.s - c.s + 2.2);
      let vmax = (L ? L.vmax : 5.5) * this.speedK;
      if (c.t >= T.scooter) vmax = Math.min(vmax, TWO_VMAX[c.t]);
      // Slow down for the junction curve ahead.
      if (L && L.len - c.s < 18) vmax = Math.min(vmax, 5.5 + (L.len - c.s) * 0.4);
      const vGap = Math.sqrt(Math.max(0, 2 * 4.5 * this.brakeK * (gap - 2.2)));
      const target = Math.min(vmax, vGap);
      c.v += Math.max(-9 * this.brakeK * dt, Math.min(2.2 * dt, target - c.v));
      if (c.v < 0) c.v = 0;
      // (waiting behind a bus at its stop is not being stuck: no driving through it)
      if (c.v < 0.2 && c.blockedBy >= 0 && !((cars[c.blockedBy]?.dwell ?? 0) > 0)) c.stuck += dt;
      else c.stuck = Math.max(0, c.stuck - dt);
      if (c.stuck > 6) {
        c.ghost = 2.5;
        c.stuck = 0;
      }
      c.ghost -= dt;
      (c as Mover & { roll?: number }).roll = (((c as Mover & { roll?: number }).roll ?? 0) + c.v * dt) % 1000;
      this.advance(c, c.v * dt, px, pz);
    }
  }

  private advance(c: Mover, ds: number, px: number, pz: number) {
    if (c.lane >= 0) {
      const L = this.lanes[c.lane];
      c.s += ds;
      if (c.s >= L.len) {
        const over = c.s - L.len;
        if (!L.next.length) {
          if (this.terminus(c, L)) return;
          this.spawn(c, px, pz, 150, 260);
          return;
        }
        // Buses stay on the busway while it goes on; everything else keeps off it.
        const bus = c.t === T.bus;
        let opts = L.next.filter((i) => !this.lanes[i].busOnly || bus);
        if (bus && opts.some((i) => this.lanes[i].busOnly)) opts = opts.filter((i) => this.lanes[i].busOnly);
        if (!opts.length) {
          if (this.terminus(c, L)) return;
          this.spawn(c, px, pz, 150, 260);
          return;
        }
        // A car on a route takes its next lane when that is one of the ways on (else it is lost: sim/taxi.ts routes it again).
        const want = c.path?.[0];
        const nl = want !== undefined && opts.includes(want) ? (c.path!.shift(), want) : opts[Math.floor(this.rand() * opts.length)];
        if (want !== undefined && nl !== want) c.path = [];
        const N = this.lanes[nl];
        const m = L.pts.length;
        const ex = L.pts[m - 2];
        const ez = L.pts[m - 1];
        let dx = ex - L.pts[m - 4];
        let dz = ez - L.pts[m - 3];
        const dl = Math.hypot(dx, dz) || 1;
        dx /= dl;
        dz /= dl;
        const sx = N.pts[0];
        const sz = N.pts[1];
        let bx = N.pts[2] - sx;
        let bz = N.pts[3] - sz;
        const bl = Math.hypot(bx, bz) || 1;
        bx /= bl;
        bz /= bl;
        const k = Math.hypot(sx - ex, sz - ez) * 0.42;
        c.curve = new THREE.CubicBezierCurve(
          new THREE.Vector2(ex, ez),
          new THREE.Vector2(ex + dx * k, ez + dz * k),
          new THREE.Vector2(sx - bx * k, sz - bz * k),
          new THREE.Vector2(sx, sz),
        );
        c.clen = c.curve.getLength();
        c.cu = 0;
        c.nextLane = nl;
        c.lane = -1;
        this.advance(c, over, px, pz);
        return;
      }
      laneAt(L, c.s, this.tmp);
      c.x = this.tmp.x;
      c.z = this.tmp.z;
      this.steer(c, Math.atan2(this.tmp.dx, this.tmp.dz));
    } else if (c.curve) {
      c.cu += ds / Math.max(1, c.clen);
      if (c.cu >= 1) {
        const over = (c.cu - 1) * c.clen;
        c.lane = c.nextLane;
        c.s = 0;
        c.served = -1;
        c.curve = null;
        this.advance(c, over, px, pz);
        return;
      }
      const p = c.curve.getPointAt(c.cu);
      const tg = c.curve.getTangentAt(c.cu);
      c.x = p.x;
      c.z = p.y;
      this.steer(c, Math.atan2(tg.x, tg.y));
    }
  }

  /** The bus the player rides has nowhere to go: it stands at the lane's end with its doors open. */
  private terminus(c: Mover, L: Lane) {
    if (c !== this.rider) return false;
    c.s = L.len;
    c.v = 0;
    c.terminus = true;
    if ((c.dwell ?? 0) < 20) c.dwell = 30;
    laneAt(L, c.s, this.tmp);
    c.x = this.tmp.x;
    c.z = this.tmp.z;
    return true;
  }

  private steer(c: Mover, yaw: number) {
    let d = yaw - c.yaw;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    c.yaw += d * Math.min(1, 0.35 + c.v * 0.05);
  }
}

// ------------------------------------------------------------------ rendering
export function blobTexture(): THREE.Texture {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 128;
  const g = cv.getContext('2d')!;
  const img = g.createImageData(64, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 64; x++) {
      const u = (x + 0.5) / 32 - 1;
      const v = (y + 0.5) / 64 - 1;
      // Rounded-rectangle falloff.
      const d = Math.pow(Math.pow(Math.abs(u), 4) + Math.pow(Math.abs(v), 4), 0.25);
      const a = Math.max(0, Math.min(1, (1 - d) / 0.35));
      img.data[(y * 64 + x) * 4 + 3] = Math.round(a * a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

function beamTexture(): THREE.Texture {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 128;
  const g = cv.getContext('2d')!;
  const img = g.createImageData(64, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 64; x++) {
      const v = (y + 0.5) / 128; // 0 at the car, 1 far
      const u = ((x + 0.5) / 64 - 0.5) * 2;
      // Two soft lamp pools merging into one cone; gaussian edges, no hard outline.
      const spread = 0.28 + v * 0.7;
      const lat = Math.exp(-Math.pow(u / spread, 2) * 2.2);
      const pools = 0.55 + 0.45 * Math.exp(-Math.pow((Math.abs(u) - 0.35 * (1 - v)) / 0.18, 2));
      const a = lat * pools * Math.pow(1 - v, 2.2) * Math.min(1, v * 5);
      const o = (y * 64 + x) * 4;
      img.data[o] = 255;
      img.data[o + 1] = 236;
      img.data[o + 2] = 200;
      img.data[o + 3] = Math.round(a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface TypeMeshes {
  meshes: THREE.InstancedMesh[];
  tinted: THREE.InstancedMesh[];
  cap: number;
  spin?: THREE.InstancedBufferAttribute;
  /** Per-instance route index of the bus parts that show it. */
  route: THREE.InstancedBufferAttribute[];
  /** Crush attributes of every deformable part (render/damage.ts). */
  dmg: ReturnType<typeof damageAttributes>[];
}

/**
 * Mark the first n instances of a per-instance attribute for upload. The buffers are sized for
 * every parked car of a type on the whole map (tens of thousands on the full map) while only the
 * few hundred in range are drawn: a plain needsUpdate re-sent all of them every frame.
 */
function uploadFirst(a: THREE.BufferAttribute, n: number) {
  if (n <= 0) return;
  a.clearUpdateRanges();
  a.addUpdateRange(0, n * a.itemSize);
  a.needsUpdate = true;
}

export class CarLayer {
  readonly group = new THREE.Group();
  private types: TypeMeshes[] = [];
  private blob: THREE.InstancedMesh;
  private beam: THREE.InstancedMesh;
  private beamMat: THREE.MeshBasicMaterial;
  private parked: CarInst[] = [];
  private parkedVis: CarInst[][] = CAR_TYPES.map(() => []);
  private cullAt = { x: 1e9, z: 1e9 };
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3(1, 1, 1);
  private col = new THREE.Color();
  private up = new THREE.Vector3(0, 1, 0);
  private eul = new THREE.Euler();
  private frustum = new THREE.Frustum();
  private pm = new THREE.Matrix4();
  private sphere = new THREE.Sphere();
  visible = 0;

  constructor(night: { value: number }, parkedFlat: Float32Array, extra: CarInst[] = []) {
    this.group.matrixAutoUpdate = false;
    this.parked.push(...extra);
    for (let i = 0; i + 4 < parkedFlat.length; i += 5) {
      const t = parkedFlat[i + 3];
      const route = t === T.bus ? pickRoute(false, (parkedFlat[i + 4] * 0.618) % 1) : undefined;
      this.parked.push({ x: parkedFlat[i], z: parkedFlat[i + 1], yaw: parkedFlat[i + 2], t, route, color: route !== undefined ? BUS_ROUTES[route].color : paintFor(CAR_TYPES[t], parkedFlat[i + 4]) });
    }
    const counts = CAR_TYPES.map((_, t) => this.parked.filter((p) => p.t === t).length);
    const parts = carParts(night);
    // Two meshes sets per type: index t * 2 (near detail) and t * 2 + 1 (far).
    CAR_TYPES.forEach((name, t) => [parts.get(name)!.near, parts.get(name)!.far].forEach((lodParts, lod) => {
      // (cars: room for the piloti car parks' cars near the player too, render/piloti.ts)
      const cap = counts[t] + (t === T.bus ? 12 : MAX_MOVING) + 4 + (t < T.scooter && t !== T.bus && t !== T.taxi && t !== T.truck ? 40 : 0);
      const tm: TypeMeshes = { meshes: [], tinted: [], cap, route: [], dmg: [] };
      for (const p of lodParts) {
        // Per-instance attributes live on the geometry: types sharing one (sedan / taxi wheels)
        // each need their own copy.
        const geo = p.spin || p.route || p.geo.getAttribute('aDmg') ? p.geo.clone() : p.geo;
        const mesh = new THREE.InstancedMesh(geo, p.mat, cap);
        if (!p.spin) {
          damageMaterial(p.mat);
          tm.dmg.push(damageAttributes(geo, cap));
        }
        mesh.count = 0;
        mesh.frustumCulled = false;
        // Far cars are beyond the sun's shadow cascade anyway.
        mesh.castShadow = p.shadow && lod === 0;
        mesh.receiveShadow = true;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        if (p.spin) {
          const a = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
          a.setUsage(THREE.DynamicDrawUsage);
          geo.setAttribute('aSpin', a);
          tm.spin = a;
        }
        if (p.route) {
          const a = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
          a.setUsage(THREE.DynamicDrawUsage);
          geo.setAttribute('aRoute', a);
          tm.route.push(a);
        }
        if (p.tint) {
          mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
          mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
          tm.tinted.push(mesh);
        }
        tm.meshes.push(mesh);
        this.group.add(mesh);
      }
      this.types.push(tm);
    }));
    const total = this.parked.length + MAX_MOVING + 12;
    const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, map: blobTexture(), transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // Alpha only: the texture's colour is ignored by using it as alphaMap.
    blobMat.alphaMap = blobMat.map;
    blobMat.map = null;
    this.blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobMat, total);
    this.blob.count = 0;
    this.blob.frustumCulled = false;
    this.blob.renderOrder = 1;
    this.group.add(this.blob);
    // Headlight pools light the road in proportion to its albedo (dst + dst * src).
    this.beamMat = new THREE.MeshBasicMaterial({ map: beamTexture(), transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.beamMat.color.setRGB(2.6, 2.5, 2.3);
    const beamGeo = new THREE.PlaneGeometry(4.2, 14).rotateX(-Math.PI / 2).translate(0, 0.03, 7);
    // Flip v so the texture's near edge (v = 0) sits at the car.
    const uv = beamGeo.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    this.beam = new THREE.InstancedMesh(beamGeo, this.beamMat, MAX_MOVING);
    this.beam.count = 0;
    this.beam.frustumCulled = false;
    this.beam.renderOrder = 2;
    this.group.add(this.beam);
  }

  get parkedCars(): readonly CarInst[] {
    return this.parked;
  }

  /** Remove a parked car (the player drives it away). */
  takeParked(c: CarInst) {
    const i = this.parked.indexOf(c);
    if (i >= 0) this.parked.splice(i, 1);
    this.cullAt = { x: 1e9, z: 1e9 };
  }

  /** Park a car (the player leaves it). Capacity per type is fixed, so a few spares are kept. */
  addParked(c: CarInst) {
    this.parked.push(c);
    this.cullAt = { x: 1e9, z: 1e9 };
  }

  update(px: number, pz: number, moving: readonly CarInst[], night: number, camera?: THREE.Camera) {
    if (Math.hypot(px - this.cullAt.x, pz - this.cullAt.z) > 12) {
      this.cullAt = { x: px, z: pz };
      for (const l of this.parkedVis) l.length = 0;
      for (const p of this.parked) {
        if (p.elsewhere) continue;
        if (Math.abs(p.x - px) < PARK_RANGE && Math.abs(p.z - pz) < PARK_RANGE && Math.hypot(p.x - px, p.z - pz) < PARK_RANGE) this.parkedVis[p.t].push(p);
      }
    }
    if (camera) {
      this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      this.frustum.setFromProjectionMatrix(this.pm);
    }
    const cx = camera ? camera.position.x : px;
    const cz = camera ? camera.position.z : pz;
    let blobs = 0;
    let beams = 0;
    this.visible = 0;
    this.beamMat.opacity = Math.min(1, night * 1.2);
    this.beam.visible = night > 0.05;
    const fill = new Array(this.types.length).fill(0);
    const put = (c: CarInst, isMoving: boolean) => {
      const sc = sizeOf(c);
      const hw = CAR_HALF[c.t][0] * sc, hl = CAR_HALF[c.t][1] * sc;
      if (camera) {
        this.sphere.center.set(c.x, 1.2, c.z);
        this.sphere.radius = hl + 2.5;
        if (!this.frustum.intersectsSphere(this.sphere)) return;
      }
      const far = Q.minLod >= 2 || Math.hypot(c.x - cx, c.z - cz) > NEAR_RANGE * Q.lod ? 1 : 0;
      const ti = c.t * 2 + far;
      const tm = this.types[ti];
      const k = fill[ti];
      if (k >= tm.cap && !c.shell) return;
      if (c.lean || c.pitch) this.q.setFromEuler(this.eul.set(-(c.pitch ?? 0), c.yaw, -(c.lean ?? 0), 'YXZ'));
      else this.q.setFromAxisAngle(this.up, c.yaw);
      this.v.set(c.x, c.y ?? 0, c.z);
      if (!c.shell) {
        this.s.setScalar(sc);
        this.m.compose(this.v, this.q, this.s);
        for (const mesh of tm.meshes) mesh.setMatrixAt(k, this.m);
        this.col.setHex(c.color);
        for (const mesh of tm.tinted) mesh.setColorAt(k, this.col);
        if (tm.spin) tm.spin.setX(k, (c.roll ?? 0) / (WHEEL_R[c.t] * sc));
        // Service trucks flash their roof lamps while the player drives them.
        const liv = (c.route ?? 0) + (c.player && c.t === T.truck && (c.route ?? 0) >= 2 ? 0.25 : 0);
        for (const a of tm.route) a.setX(k, liv);
        const d = c.dmg;
        for (const a of tm.dmg) {
          if (d) {
            a.dmg.setXYZW(k, d[0], d[1], d[2], d[3]);
            a.pos.setXYZW(k, d[4], d[5], d[6], d[7]);
          } else a.dmg.setXYZW(k, 0, 0, 0, 0);
          a.box.setXYZW(k, CAR_HALF[c.t][0], CAR_HALF[c.t][1], c.glassBits ?? 0, c.glassWeb ?? 0);
        }
        fill[ti] = k + 1;
      }
      const two = c.t >= T.scooter;
      this.s.set(hw * 2 + (two ? 0.2 : 0.5), 1, hl * 2 + (two ? 0.3 : 0.6));
      this.m.compose(this.v, this.q, this.s);
      this.blob.setMatrixAt(blobs++, this.m);
      if (isMoving && beams < MAX_MOVING) {
        this.v.set(c.x + Math.sin(c.yaw) * hl, 0, c.z + Math.cos(c.yaw) * hl);
        this.s.set(two ? 0.45 : 1, 1, two ? 0.6 : 1);
        this.m.compose(this.v, this.q, this.s);
        this.beam.setMatrixAt(beams++, this.m);
      }
    };
    for (let t = 0; t < CAR_TYPES.length; t++) for (const c of this.parkedVis[t]) put(c, false);
    for (const c of moving) put(c, true);
    for (let ti = 0; ti < this.types.length; ti++) {
      const n = fill[ti], tm = this.types[ti];
      for (const mesh of tm.meshes) {
        mesh.count = n;
        uploadFirst(mesh.instanceMatrix, n);
        if (mesh.instanceColor) uploadFirst(mesh.instanceColor, n);
      }
      if (tm.spin) uploadFirst(tm.spin, n);
      for (const a of tm.route) uploadFirst(a, n);
      for (const a of tm.dmg) {
        uploadFirst(a.dmg, n);
        uploadFirst(a.pos, n);
        uploadFirst(a.box, n);
      }
      this.visible += n;
    }
    this.blob.count = blobs;
    uploadFirst(this.blob.instanceMatrix, blobs);
    this.beam.count = beams;
    uploadFirst(this.beam.instanceMatrix, beams);
  }
}
