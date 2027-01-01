// Vehicles in the street: parked cars (placed by the Rust core, solid for
// the player) and moving traffic on the main roads.
//
// Traffic drives on the right along lanes offset from the road centre lines
// (render/lanenet.ts), from lane to lane with a cubic curve through the junction. Each car keeps a
// gap to whatever is ahead in its path (other cars, the player, pedestrians), stops
// before a crossing somebody is on (sim/crossings.ts),
// with a tie-break so two cars blocking each other at a junction cannot both
// wait forever.

import { RIDER_LIT } from './acts';
import { BUS_FLOOR, BUS_SEATS, BUS_STAND } from './businterior';
import { Q } from '../settings';
import * as THREE from 'three';
import { bedOf, carParts, CAR_TYPES, CRANK, DOTORI_OLIVE, paintFor } from './cars';
import { BUS_ROUTES, pickRoute } from './busRoutes';
import { GREEN, RED, type Signals } from './signals';
import { damageAttributes, damageMaterial } from './damage';
import { curveTo, EASE, laneAt, layCurve, linkCurve, type Curve, type Lane, type Link } from './lanenet';

export { buildLanes, laneAt, type Lane } from './lanenet';

/** How many times more buses start on a transfer centre's lanes than on another busway. */
const HUB = 5;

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
const MAX_MOVING = 156;
const LIVE_RANGE = 300;
/** Nearer the player than this (m) no car is ever taken away or put down. */
const VIEW = 150;
/** Cars, people and obstacles further than this above or below a car (m) are on another road. */
const LEVEL = 2.5;
/** Lanes higher or lower than this (m) have nothing to do with the street's lights, stops and crossings. */
const STREET = 2;
/** Step of the points of the way ahead round a bend (m). */
const PATH_STEP = 5;
/** Spawn index: lane pieces of at most PIECE m, binned in SPAWN_CELL m cells. */
const PIECE = 24;
const SPAWN_CELL = 64;
const cellKey = (cx: number, cz: number) => (cx + 32768) * 65536 + (cz + 32768);
/** Lanes by GRID m cells, each lane in every cell some piece of it comes within `reach` of (lists in the lanes' order). */
const GRID = 32;
function lanesBy(lanes: Lane[], reach: number, busOnly: boolean): Map<number, Lane[]> {
  const cells = new Map<number, Lane[]>();
  for (const L of lanes) {
    if (L.busOnly !== busOnly) continue;
    const p = L.pts;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const x0 = Math.floor((Math.min(p[i], p[i + 2]) - reach) / GRID), x1 = Math.floor((Math.max(p[i], p[i + 2]) + reach) / GRID);
      const z0 = Math.floor((Math.min(p[i + 1], p[i + 3]) - reach) / GRID), z1 = Math.floor((Math.max(p[i + 1], p[i + 3]) + reach) / GRID);
      for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) {
        const k = cellKey(a, b), v = cells.get(k);
        if (!v) cells.set(k, [L]);
        else if (v[v.length - 1] !== L) v.push(L);
      }
    }
  }
  return cells;
}
/** Indices of points by cells of `size` m. */
function pointsBy(pts: { x: number; z: number }[], size: number): Map<number, number[]> {
  const cells = new Map<number, number[]>();
  pts.forEach((p, i) => {
    const k = cellKey(Math.floor(p.x / size), Math.floor(p.z / size)), v = cells.get(k);
    if (v) v.push(i);
    else cells.set(k, [i]);
  });
  return cells;
}
/** People by cells of CROWD m in a square of SIDE x SIDE of them round the player (those outside: in the cells at the edge). */
const CROWD = 16, SIDE = 48;
const crowdCell = (v: number) => (v > 0 ? (v < SIDE * CROWD ? (v / CROWD) | 0 : SIDE - 1) : 0);
/** Beyond this distance from the camera cars use the low-detail mesh. */
const NEAR_RANGE = 42;

interface Mover {
  t: number;
  color: number;
  lane: number;
  s: number;
  v: number;
  // Junction curve (when lane < 0 the car is on it).
  curve: Curve | null;
  cu: number;
  clen: number;
  nextLane: number;
  /** Where along the next lane the curve comes in. */
  into?: number;
  x: number;
  z: number;
  /** Height of the road under it (0 on the street) and its slope (nose up, rad). */
  y: number;
  pitch: number;
  /** The lanes know their heights: `y` is the traffic's own (else overpass.ts liftCars finds it). */
  leveled: boolean;
  /** The way on chosen for the end of its lane (null: none), for which lane and route it was chosen. */
  turn: Link | null;
  turnOf: number;
  turnPath?: number[];
  /** The next point of its lane's line. */
  seg: number;
  /** Lane it comes into next, metres to its start (past it: less than 0), standing at a red light (for those who merge with it). */
  goal: number;
  rem: number;
  held: boolean;
  /** Standing for a reason (the lights, a stop, people: 1) or in a queue behind such a car (one more
   * for each car between); 0: not. (Counted, so that a ring of cars does not vouch for itself.) */
  waits: number;
  /** Its way ahead, looked up every sixth step (points of the lanes: x, z, direction x, z; how
   * many, 0 straight on; metres driven since; the lane it was for). */
  way?: { p: Float32Array; n: number; gone: number; to: number };
  /** Held only to let the other car cross (nothing in the way yet). */
  lets?: boolean;
  /** Changing lanes: metres still to the right of the lane's middle. */
  side: number;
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
  /** A route to follow (sim/taxi.ts): the lanes to take at the next junctions, in order. Any lane
   * of the same road does on the way (the car changes lanes for its next turn); the last one is
   * the lane it is to end in, and stays in the list until the car is in it. */
  path?: number[];
  /** Stopping for people on a crossing. */
  yielding?: boolean;
  /** Seconds the player has been in its way, horns sounded for that, and when the next one is due. */
  heldUp?: number;
  horns?: number;
  hornAt?: number;
  /** Pull up with the car's middle at distance `s` of lane `lane` (a taxi at the kerb). */
  pull?: { lane: number; s: number };
}

/** A horn sounded: where, by what vehicle, and how (0 a tap, 1 two taps, 2 long, 3 twice as long). */
export interface Honk {
  x: number;
  z: number;
  y: number;
  t: number;
  /** Whose (its horn has its own pitch). */
  seed: number;
  kind: number;
}

/** Patience of a driver whose way the player blocks. Estimates, not measured. */
const HONK = {
  /** Seconds held up before the first tap; people on a crossing have the right of way. */
  first: 1.3,
  crossing: 5,
  /** Seconds from each horn to the next: two taps, long, longer, then now and again. */
  then: [2.6, 3.2, 4.5, 6.5],
  /** Times slower: a bus driver; and once he has sounded it `tired` times. */
  bus: 1.3,
  tired: 7,
};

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
  /** Buses: index into BUS_ROUTES (number signs, livery); sedans: 1 = police livery; trucks: 1 = a drop-side bed, 2 / 3 = ambulance / fire engine. */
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
  /** Two-wheelers: the front wheel lifted (radians), about the rear hub. */
  up?: number;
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
  { d: [0, 0.98, -0.3], p: [0, 0, 0] }, // 또롱이 (the same places of saddle, bars and cranks: the 'cycle' clip)
];
const RIDER_RANGE = 45;
export const RIDER_DRIVE = 0, RIDER_SIT = 1, RIDER_STAND = 2, RIDER_RIDE = 3, RIDER_CYCLE = 4;
/** A point (height, ahead) of a two-wheeler with its front wheel up by `u`: it turns about the rear hub. */
export function lifted(t: number, u: number, y: number, z: number): [number, number] {
  const r = WHEEL_R[t], c = Math.cos(u), s = Math.sin(u), dy = y - r, dz = z + 0.55;
  return [r + dy * c + dz * s, -0.55 + dz * c - dy * s];
}
/** How far round a bicycle's cranks are (0..1): with the wheels as drawn (render/cars.ts CRANK). */
export const crankOf = (c: CarInst) => {
  const u = (((c as CarInst & { roll?: number }).roll ?? 0) / WHEEL_R[c.t]) * (CRANK / (Math.PI * 2));
  return u - Math.floor(u);
};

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
    // (on a ramp or a deck: with the car)
    ly += (c.y ?? 0) + lz * Math.tan(c.pitch ?? 0);
    out.set([c.x + lx * cs + lz * sn, ly, c.z - lx * sn + lz * cs, c.yaw, seed, pose + (c.t === 5 ? RIDER_LIT : 0)], n * 6);
    n++;
  };
  for (const c of cars) {
    // (behind glass they are lost in 45 m; whoever sits on two wheels is most of what there is to see)
    const reach = c.t >= T.scooter ? 3 * RIDER_RANGE : RIDER_RANGE;
    if (Math.abs(c.x - cx) > reach || Math.abs(c.z - cz) > reach) continue;
    if (Math.hypot(c.x - cx, c.z - cz) > reach) continue;
    if (c.player || c.crew || c.empty) continue;
    const seed = (c.seed ??= Math.random());
    const st = SEATS[c.t];
    put(c, st.d[0], st.d[1], st.d[2], seed, c.t >= T.bicycle ? RIDER_CYCLE + 0.999 * crankOf(c) : c.t >= T.scooter ? RIDER_RIDE : RIDER_DRIVE);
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

/** Everyone but the driver as `riders` draws them: [x, hip, z, seed, standing] in the car's own frame. */
export function passengersOf(c: CarInst): [number, number, number, number, boolean][] {
  const out: [number, number, number, number, boolean][] = [];
  if (c.empty || c.t >= T.scooter) return out;
  const seed = c.seed ?? 0, st = SEATS[c.t], sc = sizeOf(c);
  if (c.t === 5) {
    BUS_SEATS.forEach((q, k) => busSeated(seed, k) && out.push([q.x * sc, q.hip * sc, q.z * sc, hh(seed, 40 + k), false]));
    BUS_STAND.forEach(([x, z], k) => busStanding(seed, k) && out.push([x * sc, BUS_FLOOR * sc, z * sc, hh(seed, 100 + k), true]));
    return out;
  }
  if (c.hire) return out;
  const taxi = c.t === 3;
  if (hh(seed, 1) < (taxi ? 0.12 : 0.28)) out.push([st.p[0], st.p[1], st.p[2], hh(seed, 2), false]);
  if (st.r) {
    if (hh(seed, 3) < (taxi ? 0.55 : 0.14)) out.push([-0.38, st.r[1], st.r[0], hh(seed, 4), false]);
    if (hh(seed, 5) < (taxi ? 0.2 : 0.07)) out.push([0.38, st.r[1], st.r[0], hh(seed, 6), false]);
  }
  return out;
}

/** A taxi with nobody in the back (the riders drawn for it, see riders): free to hail. */
export function taxiVacant(c: CarInst) {
  if (c.t !== 3 || c.empty) return false;
  const seed = (c.seed ??= Math.random());
  return hh(seed, 1) >= 0.12 && hh(seed, 3) >= 0.55 && hh(seed, 5) >= 0.2;
}

// ------------------------------------------------------------------ simulation
export class Traffic {
  readonly cars: Mover[] = [];
  private rnd = 1234567;
  private tmp = { x: 0, z: 0, dx: 0, dz: 0, y: 0, i: 0 };
  private near = new Float64Array(0);
  /** For each car the others round it (indices); all anew after a car was put somewhere else. */
  private around: number[][] = [];
  private aroundAt: number[] = [];
  private aroundN = -1;
  private leveled = false;
  private turnNo = 0;
  private moved = true;
  /** Where the player was, and his speed (x, z). */
  private was = { x: NaN, z: NaN, vx: 0, vz: 0 };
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
  obstacles: { x: number; z: number; hw: number; hl: number; y?: number }[] = [];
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
  private onBend = Array.from({ length: 12 }, () => ({ x: 0, z: 0, dx: 0, dz: 0 }));
  /** Horns sounded since audio/street.ts last emptied this (it holds the last few). */
  readonly honks: Honk[] = [];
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
          if (L.ys && Math.abs(L.ys[i >> 1] + (L.ys[(i >> 1) + 1] - L.ys[i >> 1]) * t) > STREET) continue;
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
  private crossingGap(c: Mover, px: number, pz: number, py: number): number {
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
      if (d > Math.max(7 + c.v * 2, 5 + (c.v * c.v) / (9 * this.brakeK))) break;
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
      if (!hold && this.playerBox[0] < 0.6 && !(Math.abs(py - c.y) > LEVEL)) {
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
    (this.moved = true), this.cars.splice(i, 1);
    for (const o of this.cars) o.blockedBy = -1;
  }

  /** Attach junction signals: lanes ending at a signalised junction get a stop line. */
  setSignals(sig: Signals) {
    this.signals = sig;
    // (each lane's end looks at what is near only: a junction within 26 m, a line within 60 m)
    const points = pointsBy(sig.points, 32), lines = pointsBy(sig.stopLines, 64);
    for (const L of this.lanes) {
      const m = L.pts.length;
      // (a deck over the junction, a road under it: not its traffic)
      if (L.ys && Math.abs(L.ys[L.ys.length - 1]) > STREET) continue;
      const ex = L.pts[m - 2];
      const ez = L.pts[m - 1];
      let hx = ex - L.pts[m - 4];
      let hz = ez - L.pts[m - 3];
      const hl = Math.hypot(hx, hz) || 1;
      hx /= hl;
      hz /= hl;
      let best = -1;
      let bd = 26;
      const pi = Math.floor(ex / 32), pj = Math.floor(ez / 32);
      for (let a = pi - 1; a <= pi + 1; a++) for (let b = pj - 1; b <= pj + 1; b++) for (const i of points.get(cellKey(a, b)) ?? []) {
        const p = sig.points[i], d = Math.hypot(p.x - ex, p.z - ez);
        // Ahead of the lane end (the lane runs into this junction). (Of two as near the first.)
        if ((d < bd || (d === bd && i < best)) && (p.x - ex) * hx + (p.z - ez) * hz > -1) {
          bd = d;
          best = i;
        }
      }
      if (best < 0) continue;
      const p = sig.points[best];
      // At the line painted across this lane (kta_core props, behind the crossing), the last one
      // before the junction; without one, where the crossing's would be.
      let s = L.len - Math.max(0, p.half + 7.8 - bd);
      let ds = 1e9, first = 1e9;
      const li = Math.floor(ex / 64), lj = Math.floor(ez / 64);
      for (let a = li - 1; a <= li + 1; a++) for (let b = lj - 1; b <= lj + 1; b++) for (const i of lines.get(cellKey(a, b)) ?? []) {
        const q = sig.stopLines[i];
        const dx = q.x - ex, dz = q.z - ez;
        if (dx * dx + dz * dz > 3600 || q.hx * hx + q.hz * hz < 0.8) continue;
        const back = -(dx * hx + dz * hz);
        const side = Math.abs(dx * hz - dz * hx);
        if (back > -8 && (back < ds || (back === ds && i < first)) && side < q.w * 0.5) (ds = back), (first = i), (s = L.len - Math.max(0, back));
      }
      if (s < 4) continue;
      L.stop = { s, site: p.site, group: sig.groupOf(p.site, hx, hz) };
    }
  }

  private atStreet(L: Lane, s: number) {
    if (!L.ys) return true;
    laneAt(L, s, this.tmp);
    return Math.abs(this.tmp.y) < STREET;
  }

  /** Median platforms (x, z) beside the busways: buses dwell there. `hub`: at a transfer centre, where bus follows bus. */
  setBusStops(stops: [number, number, boolean?][]) {
    const hub = new Set<number>();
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
    const ways = lanesBy(this.lanes, 7.1, true);
    for (const [x, z, big] of stops) {
      let bd = 7;
      let bl: Lane | null = null;
      let bs = 0;
      for (const L of ways.get(cellKey(Math.floor(x / GRID), Math.floor(z / GRID))) ?? []) {
        const [d, s] = near(L, x, z);
        if (d < bd) [bd, bl, bs] = [d, L, s];
      }
      // Not right at either end of the run (the bus would block the junction).
      if (!bl || bs < 8 || bs > bl.len - 8 || !this.atStreet(bl, bs)) continue;
      (bl.halts ??= []).push(bs);
      bl.halts.sort((a, b) => a - b);
      if (big) hub.add(this.lanes.indexOf(bl));
    }
    if (!hub.size) return;
    // (and on the busways that lead there)
    for (let k = 0; k < 2; k++) this.lanes.forEach((L, i) => void (L.busOnly && L.next.some((b) => hub.has(b)) && hub.add(i)));
    for (let i = 0; i < this.pieceLane.length; i++) if (hub.has(this.pieceLane[i])) this.pieceW[i] *= HUB;
  }

  /**
   * Kerb stops (pole, shelter, smart shelter: x, z): each on the outermost general lane running
   * past it on its right-hand side, a stop where the bus's front door comes to the pole.
   */
  setKerbStops(stops: [number, number][]) {
    const by = lanesBy(this.lanes, 7.6, false);
    for (const [x, z] of stops) {
      let bd = 7.5;
      let bl: Lane | null = null;
      let bs = 0;
      for (const L of by.get(cellKey(Math.floor(x / GRID), Math.floor(z / GRID))) ?? []) {
        for (let i = 0; i + 3 < L.pts.length; i += 2) {
          const ax = L.pts[i], az = L.pts[i + 1];
          const dx = L.pts[i + 2] - ax, dz = L.pts[i + 3] - az;
          const l2 = dx * dx + dz * dz || 1;
          const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
          const qx = ax + dx * u, qz = az + dz * u;
          const d = Math.hypot(qx - x, qz - z);
          // On the lane's right (kerb) side: (-dz, dx) is the right-hand normal here.
          if (d < bd && d > 0.8 && ((x - qx) * -dz + (z - qz) * dx) > 0 && (!L.ys || Math.abs(L.ys[i >> 1]) < STREET)) {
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
    this.leveled = lanes.some((l) => l.ys);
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
        // (few cars start on what leads off the map or under it: there are not many to spare)
        // (a busway that ends in a bay, no street in reach of it: no buses)
        // (the avenues carry the traffic, a 30 km/h street a third as much a lane)
        const big = Math.min(1, Math.max(0.25, (l.vmax - 6) / 7.5));
        w.push(piece * big * (l.busOnly ? (l.dead ? 0 : 0.35) : l.tunnel ? 0.2 : l.dead ? 0.3 : 1));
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
    // (no two-wheelers on the expressways: r past their share)
    const r = L.fast ? 0.12 + this.rand() * 0.08 + (this.rand() < 0.8 ? 1 : 0) : this.rand();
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

  /** Is there a car too near to put `car` at this.tmp, in lane `li`? */
  private taken(car: Mover | null, li: number, L: Lane) {
    const { x, z, y } = this.tmp;
    for (const c of this.cars) {
      const r = c.lane === li ? 14 + L.vmax * 1.6 : 14, dx = c.x - x, dz = c.z - z;
      if (dx < r && dx > -r && dz < r && dz > -r && c !== car && Math.abs(c.y - y) < LEVEL && Math.hypot(dx, dz) < r) return true;
    }
    return false;
  }

  /** People round the player by cell: where each cell's begin in `people` (offsets into the crowd). */
  private cellFrom = new Int32Array(SIDE * SIDE + 1);
  private people = new Int32Array(256);
  private crowdX = 0;
  private crowdZ = 0;
  private sortCrowd(crowd: Float32Array, px: number, pz: number) {
    const from = this.cellFrom, n = crowd.length >> 2, X = (this.crowdX = px - (SIDE * CROWD) / 2), Z = (this.crowdZ = pz - (SIDE * CROWD) / 2);
    if (this.people.length < n) this.people = new Int32Array(n * 2);
    from.fill(0);
    for (let k = 0; k < n * 4; k += 4) from[crowdCell(crowd[k + 1] - Z) * SIDE + crowdCell(crowd[k] - X)]++;
    let at = 0;
    for (let i = 0; i < from.length; i++) from[i] = at += from[i];
    // (from the back: each cell's keep their order, and its count ends as its beginning)
    for (let k = n * 4 - 4; k >= 0; k -= 4) this.people[--from[crowdCell(crowd[k + 1] - Z) * SIDE + crowdCell(crowd[k] - X)]] = k;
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
      if (this.taken(car, li, L)) continue;
      this.moved = true;
      const t = this.pickType(L);
      const c: Mover = car ?? ({} as Mover);
      // Buses run a real route: trunk (간선) and express (광역) on the median busways,
      // feeder (지선) and village (마을) buses in the kerb lanes; the route sets the livery.
      const route = t === T.bus ? pickRoute(L.busOnly, this.rand()) : undefined;
      const h = route === undefined ? this.rand() * 1000 : 0;
      Object.assign(c, {
        t,
        route: t === T.truck ? bedOf(h) : route,
        color: route !== undefined ? BUS_ROUTES[route].color : paintFor(CAR_TYPES[t], h),
        lane: li,
        s,
        v: L.vmax * 0.7,
        curve: null,
        cu: 0,
        clen: 0,
        nextLane: -1,
        turn: null,
        turnOf: -1,
        side: 0,
        seg: 1,
        goal: -1,
        rem: 0,
        held: false,
        waits: 0,
        path: undefined,
        pull: undefined,
        x: this.tmp.x,
        z: this.tmp.z,
        y: this.tmp.y,
        pitch: 0,
        leveled: this.leveled,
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

  /** `py`: the player's height (a deck, an underpass, a station); without it he counts as being on
   * the level of every car. */
  update(dt: number, px: number, pz: number, crowd: Float32Array | null, py = NaN) {
    if (!this.lanes.length) return;
    // Keep the population near the player. New cars appear in view only at start-up; later the
    // count follows the hour by adding cars 150 m+ away and letting surplus ones drive off.
    const want = Math.min(MAX_MOVING, Math.round(this.target));
    // (a jump, out of a station or a hospital, is a start too: the street there has its cars already)
    const jumped = Math.hypot(px - this.was.x, pz - this.was.z) > VIEW;
    const first = this.cars.length === 0 || jumped;
    for (let tries = first ? want * 3 : 1; tries > 0 && this.cars.length < want; tries--) {
      const c = this.spawn(null, px, pz, first ? (jumped ? 14 : 0) : VIEW, first ? LIVE_RANGE * 0.8 : 260);
      if (c) this.cars.push(c);
      else if (!first) break;
    }
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      if (Math.hypot(c.x - px, c.z - pz) <= LIVE_RANGE) continue;
      if (this.cars.length > want) (this.moved = true), this.cars.splice(i, 1);
      else this.spawn(c, px, pz, jumped ? 14 : VIEW, 260);
    }
    const cars = this.cars;
    const n = cars.length;
    const was = this.was;
    // (a jump is no speed)
    const moved = dt > 0 ? Math.hypot(px - was.x, pz - was.z) / dt : 0;
    was.vx = moved < 60 ? (px - was.x) / dt : 0;
    was.vz = moved < 60 ? (pz - was.z) / dt : 0;
    if (!(Math.abs(was.vx) < 60 && Math.abs(was.vz) < 60)) was.vx = was.vz = 0;
    was.x = px;
    was.z = pz;
    const brake = 2 * 4.5 * this.brakeK;
    for (const c of cars) {
      if (c.lane >= 0) {
        if (c.path?.length) this.change(c, this.lanes[c.lane]);
        this.choose(c);
        c.goal = c.turn ? c.turn.to : -1;
        const q = c.turn?.curve;
        c.rem = this.lanes[c.lane].len - c.s + (q ? q.len - q.into : 0);
      } else {
        c.goal = c.nextLane;
        c.rem = (1 - c.cu) * c.clen - (c.into ?? 0);
      }
    }
    // What the cars look at in each other, side by side in memory: x, z, height, heading (sin, cos),
    // the lane they are going to and the one they are in.
    if (this.moved || this.aroundN !== n) this.aroundAt.fill(-99);
    const all = this.moved || this.aroundN !== n || dt > 0.05;
    this.moved = false;
    this.aroundN = n;
    this.turnNo++;
    if (this.near.length < n * 7) this.near = new Float64Array(n * 7 + 70);
    const at = this.near;
    for (let i = 0, k = 0; i < n; i++, k += 7) {
      const o = cars[i];
      at[k] = o.x;
      at[k + 1] = o.z;
      at[k + 2] = o.y;
      at[k + 3] = Math.sin(o.yaw);
      at[k + 4] = Math.cos(o.yaw);
      at[k + 5] = o.goal;
      at[k + 6] = o.lane;
    }
    // Room ahead of each car, and the speed whoever is there leaves it.
    let c!: Mover, hx = 0, hz = 0, hwI = 0, hlI = 0, look = 0, bent = false, gap = 0, safe = 0, by = -1, lets = false;
    /** Something `g` metres off the nose that moves away at `v`: braking as hard as it may, the car
     * must not run into it (squared speed), and it keeps 0.7 s behind what moves. */
    const room = (g: number, v: number, id: number) => {
      const s2 = v * v + brake * (g - 2.2 - 0.7 * Math.min(v, c.v));
      if (s2 < safe) {
        safe = s2;
        gap = g;
        by = id;
        lets = false;
      }
    };
    const test = (x: number, z: number, hw: number, hl: number, id: number, vx = 0, vz = 0) => {
      const rx = x - c.x;
      const rz = z - c.z;
      if (bent) {
        // On a bend, or before one: along the way it will take, not where the nose points.
        const p = c.way!.p, n = c.way!.n;
        let k = -1, bd = 1e9;
        for (let i = 0; i < n; i++) {
          const d = (x - p[i * 4]) ** 2 + (z - p[i * 4 + 1]) ** 2;
          if (d < bd) (bd = d), (k = i);
        }
        const o = k * 4, dx = p[o + 2], dz = p[o + 3], ax = x - p[o], az = z - p[o + 1];
        const on = k * PATH_STEP + ax * dx + az * dz - c.way!.gone;
        if (on <= 0 || on > look + hl || Math.abs(ax * dz - az * dx) > hwI + hw + 0.4) return;
        room(on - hlI - hl, Math.max(0, vx * dx + vz * dz), id);
        return;
      }
      const along = rx * hx + rz * hz;
      if (along <= 0 || along > look + hl) return;
      if (Math.abs(rx * hz - rz * hx) > hwI + hw + 0.5) return;
      room(along - hlI - hl, Math.max(0, vx * hx + vz * hz), id);
    };
    if (crowd) this.sortCrowd(crowd, px, pz);
    for (let i = 0; i < n; i++) {
      c = cars[i];
      hx = at[i * 7 + 3];
      hz = at[i * 7 + 4];
      [hwI, hlI] = CAR_HALF[c.t];
      look = 10 + Math.max(c.v * 2.2, (c.v * c.v) / brake + c.v);
      const reach = look + 6;
      gap = safe = 1e9;
      by = -1;
      const way = (c.way ??= { p: new Float32Array(4 * 24), n: 0, gone: 0, to: -2 });
      if (way.to !== c.goal || (this.turnNo + i) % 6 === 0) {
        way.n = this.lookAhead(c, look, way.p);
        way.gone = 0;
        way.to = c.goal;
      }
      bent = way.n > 0;
      // (standing at the lights it needs no eyes)
      if (c.ghost <= 0 && !(c.held && c.v === 0)) {
        const cx = c.x, cz = c.z, cy = c.y, goal = c.goal, mine = c.lane >= 0 ? c.lane : -9;
        // Those within reach over the next eight steps (both at up to 25 m/s), looked up in turns.
        const list = (this.around[i] ??= []);
        if (all || (this.turnNo + i) % 8 === 0 || this.turnNo - (this.aroundAt[i] ?? -99) >= 8) {
          this.aroundAt[i] = this.turnNo;
          const far = reach + 8 * 50 * Math.min(dt, 0.1) + 3;
          list.length = 0;
          for (let j = 0, k = 0; j < n; j++, k += 7) {
            const dx = at[k] - cx, dz = at[k + 1] - cz;
            if (dx < far && dx > -far && dz < far && dz > -far && j !== i) list.push(j);
          }
        }
        for (const j of list) {
          const k = j * 7, dx = at[k] - cx, dz = at[k + 1] - cz;
          if (dx > reach || dx < -reach || dz > reach || dz < -reach || Math.abs(at[k + 2] - cy) > LEVEL) continue;
          // (behind: only one that comes into the same lane matters)
          const og = at[k + 5], ol = at[k + 6];
          if (dx * hx + dz * hz < -1 && og !== goal && ol !== goal && og !== mine && !bent) continue;
          const o = cars[j], H = CAR_HALF[o.t], sn = at[k + 3], cs = at[k + 4];
          // (one that stands or crosses at an angle is as wide as it is long)
          const cos = Math.abs(sn * hx + cs * hz), sin = Math.sqrt(Math.max(0, 1 - cos * cos));
          if (sin > 0.35) test(o.x, o.z, H[0] * cos + H[1] * sin, H[1] * cos + H[0] * sin, j, o.v * sn, o.v * cs);
          else test(o.x, o.z, H[0], H[1], j, o.v * sn, o.v * cs);
          // Two ways into one lane: behind whoever is further on (not those the lights hold).
          if (c.goal >= 0 && (o.goal === c.goal || o.lane === c.goal) && o.lane !== c.lane && c.rem < 90 && !(o.held && o.lane >= 0)) {
            const on = o.lane === c.goal ? -o.s : o.rem;
            if (on < c.rem || (on === c.rem && j < i)) this.follow(c, o, c.rem - on - hlI - H[1], room, j);
          } else if (c.lane >= 0 && o.goal === c.lane && o.lane !== c.lane && c.s < 70 && -o.rem > c.s) this.follow(c, o, -o.rem - c.s - hlI - H[1], room, j);
          // Paths that cross: whoever gets there second lets the other through.
          else if (sin > 0.35 && o.v > 0.5 && !(o.held && o.lane >= 0) && o.ghost <= 0) {
            const det = hx * cs - hz * sn, a = (dx * cs - dz * sn) / det, b = (dx * hz - dz * hx) / det;
            const wide = (H[0] + hwI * cos) / sin;
            if (a > 0 && a < look && b > -H[1] && b < 4 + o.v * 3.5 && a - hlI - wide > 0) {
              const v = Math.max(c.v, 2), own = a / v, his = b / o.v;
              // (gone by then: no matter)
              if ((his < own || (his === own && j < i)) && (b + H[1] + hwI + 1) / o.v > (a - hlI - wide - 1) / v) {
                room(a - hlI - wide, 0, j);
                if (by === j) lets = true;
              }
            }
          }
        }
      }
      if (c !== this.rider && !(Math.abs(py - c.y) > LEVEL)) {
        // The player's footprint as this car sees it (turned by the difference in heading): a car
        // waiting across the junction, or stopped at an angle, is long across this lane, and was
        // driven into when taken as only its width wide.
        if (Math.abs(px - c.x) < reach && Math.abs(pz - c.z) < reach) {
          const [bw, bl] = this.playerBox;
          const dy = this.playerYaw - c.yaw, cs = Math.abs(Math.cos(dy)), sn = Math.abs(Math.sin(dy));
          test(px, pz, bw * cs + bl * sn, bl * cs + bw * sn, -2, was.vx, was.vz);
        }
      }
      for (const o of this.obstacles) if (Math.abs(o.x - c.x) < reach && Math.abs(o.z - c.z) < reach && !(Math.abs((o.y ?? c.y) - c.y) > LEVEL)) test(o.x, o.z, o.hw, o.hl, -4);
      // (people walk at street level)
      if (crowd && Math.abs(c.y) < LEVEL) {
        // Turning, the car goes where its curve goes, not where the nose points: whoever is there.
        const bend = c.lane < 0 && c.curve ? c.curve : null;
        // (as far as it takes to stop, a point every 1.3 m from 0.9 m off the bumper)
        const halt = (c.v * c.v) / brake + c.v * 0.1, eyes = bend ? Math.min(this.onBend.length, 2 + Math.ceil(halt / 1.3)) : 0;
        for (let q = 0; q < eyes; q++) {
          const s = Math.min(1, c.cu) * c.clen + hlI + 0.9 + q * 1.3, over = s - bend!.len, p = this.onBend[q];
          if (over <= 0) laneAt(bend!, s, p);
          else laneAt(this.lanes[c.nextLane], (c.into ?? 0) + over, p);
        }
        // (on a straight way somebody in the road is seen from afar)
        const ahead = hlI + 2.6 + (way.n ? 0 : halt), far = Math.max(9, ahead + 0.5, hlI + 2 + eyes * 1.3);
        // (people are looked for off the nose, as before)
        bent = false;
        const from = this.cellFrom, i0 = crowdCell(c.x - far - this.crowdX), i1 = crowdCell(c.x + far - this.crowdX), j1 = crowdCell(c.z + far - this.crowdZ);
        for (let j = crowdCell(c.z - far - this.crowdZ); j <= j1; j++) for (let q = from[j * SIDE + i0], e = from[j * SIDE + i1 + 1]; q < e; q++) {
          const k = this.people[q];
          const x = crowd[k];
          const z = crowd[k + 1];
          // People walk the pavements and wait at the kerbs: only somebody right in front of the
          // nose stops a car there (those on the crossings: below, and crossingGap).
          const rx = x - c.x, rz = z - c.z;
          if (rx > far || rx < -far || rz > far || rz < -far) continue;
          if (bend) {
            const r = (hwI + 0.4) ** 2;
            for (let q = 0; q < eyes; q++) {
              const p = this.onBend[q], g = 0.4 + q * 1.3;
              if ((x - p.x) ** 2 + (z - p.z) ** 2 < r) room(g, 0, -3);
            }
          }
          const al = rx * hx + rz * hz;
          if (al > ahead || Math.abs(rx * hz - rz * hx) > hwI + 0.4) continue;
          test(x, z, 0.35, 0.35, -3);
        }
        const w = this.crossers;
        for (let k = 0; w && k < this.crosserCount * 5; k += 5) {
          if (Math.abs(w[k + 1] - c.x) > 30 || Math.abs(w[k + 2] - c.z) > 30) continue;
          test(w[k + 1], w[k + 2], 0.35, 0.35, -3);
        }
      }
      const q = c as Mover & { gap: number; safe: number };
      q.gap = gap;
      q.safe = safe;
      c.blockedBy = by;
      c.lets = by >= 0 && lets;
    }
    for (let i = 0; i < n; i++) {
      const c = cars[i] as Mover & { gap: number; safe: number };
      // (from here: what is to be stopped at)
      let stop = 1e9;
      // Mutual block (two cars nose to nose across a junction): the one with nothing in its way
      // yet goes, else the lower index.
      if (c.blockedBy >= 0) {
        const o = cars[c.blockedBy];
        if (o.blockedBy === i && (!!c.lets === !!o.lets ? i < c.blockedBy : c.lets)) c.safe = 1e9;
      }
      const L = c.lane >= 0 ? this.lanes[c.lane] : null;
      if (c !== this.rider || c.v > 0) {
        // People on a crossing ahead (turning into a street, or at a zebra): they go first.
        const g = this.crossingGap(c, px, pz, py);
        if (g < 1e8) {
          if (!c.yielding) this.yields++;
          c.yielding = true;
          stop = Math.min(stop, g + 2.2);
        } else c.yielding = false;
      }
      // Red (or a yellow there is room to stop for): the stop line is an obstacle.
      c.held = false;
      if (L?.stop && this.signals && c.s < L.stop.s + 0.3) {
        const st = this.signals.state(L.stop.site, L.stop.group);
        if (st !== GREEN) {
          const g = L.stop.s - c.s - CAR_HALF[c.t][1] + 2.2;
          if (st === RED || g > (c.v * c.v) / (2 * 4.5) + 1.0) {
            stop = Math.min(stop, g);
            c.held = true;
          }
        }
      }
      // Median stop: pull up with the bus centred on the platform, stand there, move on. Kerb
      // stops: only when someone rides or waits (front door at the pole), a shorter stand.
      if (L && c.t === T.bus && (L.halts || L.kerbHalts || (c.dwell ?? 0) > 0)) {
        if ((c.dwell ?? 0) > 0) {
          c.dwell! -= dt;
          stop = Math.min(stop, 0);
          if (c.dwell! <= 0) c.served = c.s;
        } else {
          const h = this.nextHalt(c, L);
          if (h) {
            stop = Math.min(stop, h.s - c.s + 2.2);
            if (h.s - c.s < 0.6 && c.v < 0.4) {
              c.kerb = h.kerb;
              c.dwell = h.kerb ? 7 + this.rand() * 5 : 9 + this.rand() * 12;
            }
          }
        }
      }
      // A taxi pulling up at the kerb (sim/taxi.ts): the spot is a stop line.
      // (in the lane beside it still: there it waits for room to come over)
      if (c.pull && L && (c.lane === c.pull.lane || (this.lanes[c.pull.lane].first === L.first && this.lanes[c.pull.lane].way === L.way && c.path?.[0] === c.pull.lane && c.s < c.pull.s + 1))) stop = Math.min(stop, c.pull.s - c.s + 2.2);
      const vGap = Math.sqrt(Math.max(0, Math.min(c.safe, brake * (stop - 2.2))));
      const target = Math.min(this.cruise(c, L), vGap);
      c.v += Math.max(-9 * this.brakeK * dt, Math.min(2.2 * dt, target - c.v));
      if (c.v < 0) c.v = 0;
      // Waiting for the lights, for people or behind a car that does is not being stuck: no driving
      // through it. Two cars in each other's way are, after 6 s; the tail of a queue only when the
      // whole queue has not moved for long (a ring of queues round a block).
      const by = c.blockedBy >= 0 ? cars[c.blockedBy] : null;
      const queue = by !== null && (c.lane >= 0 ? by.lane === c.lane || by.lane === c.goal : by.lane === c.goal || (by.lane < 0 && by.goal === c.goal));
      const cause = c.held || (c.dwell ?? 0) > 0 || !!c.yielding || !!c.terminus || c.blockedBy < -1 || (!!c.pull && c.lane === c.pull.lane);
      c.waits = c.v >= 0.2 ? 0 : cause ? 1 : queue && by!.waits && by!.waits < 24 ? by!.waits + 1 : 0;
      if (c.v < 0.2 && by && !c.waits && !((by.dwell ?? 0) > 0)) c.stuck += queue ? dt / 8 : dt;
      else c.stuck = Math.max(0, c.stuck - dt);
      if (c.stuck > 6) {
        c.ghost = 2.5;
        c.stuck = 0;
      }
      c.ghost -= dt;
      if (c.blockedBy === -2 || c.heldUp) this.horn(c, dt, i);
      (c as Mover & { roll?: number }).roll = (((c as Mover & { roll?: number }).roll ?? 0) + c.v * dt) % 1000;
      if (c.way) c.way.gone += c.v * dt;
      this.advance(c, c.v * dt, px, pz);
    }
  }

  /** A driver with the player in his way: brakes and waits (above), and sounds the horn, a tap first
   * and longer each time. Not while something else holds him, nor at a player who only follows
   * the traffic himself (a car driving on, or queueing behind another). */
  private horn(c: Mover, dt: number, i: number) {
    const was = this.was, calm = 0.75 + hh(i, 7) * 0.7;
    const waits = c.held || (c.dwell ?? 0) > 0 || !!c.terminus || !!c.pull || c === this.rider || c.t === T.bicycle || c.t === T.ttareungi;
    const slow = c.v < 2 && was.vx * was.vx + was.vz * was.vz < 9;
    if (c.blockedBy !== -2 || waits || !slow || (this.playerBox[0] > 0.6 && this.queues())) {
      // Stepped out right before it: a tap with the brakes.
      if (c.blockedBy === -2 && !waits && !c.horns && this.playerBox[0] < 0.6 && c.v > 5 && (c as Mover & { gap: number }).gap < (c.v * c.v) / 12) this.sound(c, i, 1);
      // Out of the way again: soon forgotten.
      else if (c.blockedBy !== -2 || waits) c.heldUp = Math.max(0, (c.heldUp ?? 0) - dt * 2);
      if (!c.heldUp) c.horns = c.hornAt = 0;
      return;
    }
    c.heldUp = (c.heldUp ?? 0) + dt;
    const n = c.horns ?? 0;
    if (!n && !c.hornAt) c.hornAt = (c.yielding ? HONK.crossing : HONK.first) * calm * (c.t === T.bus ? HONK.bus : 1);
    if (c.heldUp < c.hornAt!) return;
    this.sound(c, i, Math.min(n, 3));
  }

  private sound(c: Mover, i: number, kind: number) {
    const n = (c.horns = (c.horns ?? 0) + 1);
    c.heldUp ??= 0;
    c.heldUp = Math.max(c.heldUp, 0.01);
    c.hornAt = c.heldUp + HONK.then[Math.min(n, 4) - 1] * (0.8 + hh(i, n) * 0.5) * (n > HONK.tired ? 2 : 1);
    if (this.honks.length > 7) this.honks.shift();
    this.honks.push({ x: c.x, z: c.z, y: c.y, t: c.t, seed: i, kind });
  }

  /** Is the player's car itself behind one that stands? */
  private queues(): boolean {
    const { x, z } = this.was, sn = Math.sin(this.playerYaw), cs = Math.cos(this.playerYaw);
    return this.cars.some((o) => {
      const dx = o.x - x, dz = o.z - z, on = dx * sn + dz * cs;
      return on > 1 && on < 12 && Math.abs(dx * cs - dz * sn) < 1.8 && o.v < 1.5;
    });
  }

  /** How far (m, at most `reach`) from a point to the middle of the nearest lane on the street; Infinity: none so near. */
  laneNear(x: number, z: number, reach = 6): number {
    const cx = Math.floor(x / SPAWN_CELL), cz = Math.floor(z / SPAWN_CELL);
    let best = reach * reach;
    const seen = new Set<number>();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const id of this.cellPieces.get(cellKey(cx + i, cz + j)) ?? []) seen.add(this.pieceLane[id]);
    for (const li of seen) {
      const { pts: p, ys } = this.lanes[li];
      for (let k = 0; k + 3 < p.length; k += 2) {
        if (ys && Math.abs(ys[k >> 1]) > STREET) continue;
        const dx = p[k + 2] - p[k], dz = p[k + 3] - p[k + 1], rx = x - p[k], rz = z - p[k + 1];
        const t = Math.max(0, Math.min(1, (rx * dx + rz * dz) / (dx * dx + dz * dz || 1)));
        const d = (rx - dx * t) ** 2 + (rz - dz * t) ** 2;
        if (d < best) best = d;
      }
    }
    return best < reach * reach ? Math.sqrt(best) : Infinity;
  }

  /** Behind `o`, which comes into the same lane from another: a car's length and more by the time the
   * two ways meet, falling back gently before that. */
  private follow(c: Mover, o: Mover, g: number, room: (g: number, v: number, id: number) => void, id: number) {
    const v = Math.min(o.v, c.v), least = 2.2 + 0.7 * v;
    if (g >= least) return room(g, o.v, id);
    const A = c.lane >= 0 ? c.turn?.curve?.len ?? 0 : c.clen, B = o.lane >= 0 ? o.turn?.curve?.len ?? 0 : o.clen;
    // metres left before the ways touch: time to fall back at 1.5 m/s2
    const left = c.rem - Math.max(A, B) - 6;
    if (left <= 0 || g < -14) return g < -14 ? undefined : room(Math.max(g, 1), Math.max(0, o.v - 2), id);
    const ease = Math.max(2, o.v - Math.min(4, (least - g) / Math.max(1, left / Math.max(3, c.v))));
    room(least, ease, id);
  }

  /** The speed a car drives here with nobody in its way: the road's, and what the bends ahead allow. */
  private cruise(c: Mover, L: Lane | null): number {
    let v: number;
    if (L) {
      v = L.vmax;
      if (L.vs) {
        const i = Math.min(c.seg, L.cum.length - 1);
        v = Math.min(v, Math.sqrt(L.vs[i] ** 2 + 2 * EASE * Math.max(0, L.cum[i] - c.s)));
      }
      const left = L.len - c.s;
      if (left < 140) {
        // into the junction at what its curve and the next road take (a plain joint: no slower)
        const t = c.turn;
        let at = 1;
        if (t) {
          const N = this.lanes[t.to];
          at = Math.min(linkCurve(this.lanes, L, t).v, N.vs ? N.vs[0] : N.vmax);
        }
        v = Math.min(v, Math.sqrt(at * at + 2 * EASE * Math.max(0, left)));
      }
    } else v = Math.min(c.curve?.v ?? 5.5, this.lanes[c.nextLane].vmax);
    v *= this.speedK;
    return c.t >= T.scooter ? Math.min(v, TWO_VMAX[c.t]) : v;
  }

  /** The way a car will take over the next `look` metres into `p`, every PATH_STEP from its middle:
   * how many points, none if it is simply straight on. */
  private lookAhead(c: Mover, look: number, p: Float32Array): number {
    let L: Pick<Lane, 'pts' | 'cum' | 'ys' | 'len'>, s: number, then: number;
    if (c.lane >= 0) {
      const l = this.lanes[c.lane];
      if (!l.vs && l.len - c.s > look) return 0;
      // (a plain joint of a straight road)
      const t = c.turn;
      if (!l.vs && (!t || (t.curve && t.curve.v > 40 && !this.lanes[t.to].vs))) return 0;
      L = l;
      s = c.s;
      then = t ? 0 : 2;
    } else {
      if (!c.curve) return 0;
      L = c.curve;
      s = c.cu * c.clen;
      then = 1;
    }
    const n = Math.min(24, Math.ceil(look / PATH_STEP) + 1);
    for (let k = 0; k < n; k++) {
      while (s > L.len && then < 2) {
        s -= L.len;
        if (then === 0) L = linkCurve(this.lanes, this.lanes[c.lane], c.turn!);
        else {
          L = this.lanes[c.goal];
          s += c.lane < 0 ? c.into ?? 0 : c.turn!.curve!.into;
        }
        then++;
      }
      const over = Math.max(0, s - L.len);
      laneAt(L, s, this.tmp);
      const { x, z, dx, dz } = this.tmp;
      p[k * 4] = x + dx * over;
      p[k * 4 + 1] = z + dz * over;
      p[k * 4 + 2] = dx;
      p[k * 4 + 3] = dz;
      s += PATH_STEP;
    }
    return n;
  }

  private advance(c: Mover, ds: number, px: number, pz: number) {
    if (c.lane >= 0) {
      const L = this.lanes[c.lane];
      c.s += ds;
      if (c.s >= L.len) {
        const over = c.s - L.len;
        this.choose(c);
        const t = c.turn;
        if (!t) {
          this.leave(c, L, px, pz);
          return;
        }
        // (still between two lanes: from where it is)
        let curve = linkCurve(this.lanes, L, t);
        if (Math.abs(c.side) > 0.3) curve = layCurve(this.lanes, L, this.lanes[t.to], this.bent(curveTo(L, this.lanes[t.to], curve.into), c.side));
        c.curve = curve;
        c.clen = curve.len;
        c.cu = 0;
        c.into = curve.into;
        c.nextLane = t.to;
        c.lane = -1;
        c.side = 0;
        this.advance(c, over, px, pz);
        return;
      }
      laneAt(L, c.s, this.tmp);
      const { dx, dz } = this.tmp;
      if (c.side) {
        // over to the lane's middle at up to one metre in six, 1.2 m/s
        const step = Math.min(Math.abs(c.side), ds / 6, ds > 0 ? 1.2 * (ds / Math.max(0.1, c.v)) : 0);
        c.side -= Math.sign(c.side) * step;
        this.tmp.x -= dz * c.side;
        this.tmp.z += dx * c.side;
      }
      c.x = this.tmp.x;
      c.z = this.tmp.z;
      c.seg = this.tmp.i;
      this.rise(c, this.tmp.y, ds);
      this.steer(c, Math.atan2(dx, dz) + (Math.abs(c.side) > 0.3 && c.v > 0.5 ? Math.sign(c.side) * 0.1 : 0));
    } else if (c.curve) {
      c.cu += ds / Math.max(1, c.clen);
      if (c.cu >= 1) {
        const over = (c.cu - 1) * c.clen;
        c.lane = c.nextLane;
        c.s = c.into ?? 0;
        c.served = -1;
        c.curve = null;
        c.side = 0;
        this.advance(c, over, px, pz);
        return;
      }
      laneAt(c.curve, c.cu * c.clen, this.tmp);
      c.x = this.tmp.x;
      c.z = this.tmp.z;
      this.rise(c, this.tmp.y, ds);
      this.steer(c, Math.atan2(this.tmp.dx, this.tmp.dz));
    }
  }

  /** A curve begun `side` metres to the right of the lane's end. */
  private bent(q: Curve, side: number): Curve {
    const n = q.cum.length;
    const p = q.pts, dx = p[2] - p[0], dz = p[3] - p[1], l = Math.hypot(dx, dz) || 1;
    for (let i = 0; i < n; i++) {
      const f = 1 - q.cum[i] / (q.len || 1), k = side * f * f * (3 - 2 * f);
      p[i * 2] -= (dz / l) * k;
      p[i * 2 + 1] += (dx / l) * k;
    }
    for (let i = 1; i < n; i++) q.cum[i] = q.cum[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
    q.len = q.cum[n - 1];
    return q;
  }

  /**
   * The way on from the lane a car is in, chosen when it comes into the lane: along its route, or by
   * chance, the bigger roads more often and straight on more than a turn (estimates).
   */
  private choose(c: Mover) {
    const L = this.lanes[c.lane];
    const p = c.path;
    // the route's lanes on this road itself: here already (the last one: in that very lane only)
    while (p?.length && this.lanes[p[0]].first === L.first && this.lanes[p[0]].way === L.way && (p.length > 1 || p[0] === c.lane)) p.shift();
    if (c.turnOf === c.lane && c.turnPath === p && (!p?.length || c.turn?.to === p[0])) return;
    c.turnOf = c.lane;
    c.turnPath = p;
    c.turn = null;
    const want = p?.[0];
    if (want !== undefined && this.lanes[want].first !== L.first) {
      const W = this.lanes[want], own = L.out.find((o) => this.lanes[o.to].first === W.first);
      if (own) c.turn = own;
      // (not from this lane: `change` moves the car over; if it finds no room it crosses in the junction)
      else if (L.next.includes(want)) c.turn = { to: want, turn: 0 };
      // lost: sim/taxi.ts routes it again
      else c.path = [];
      if (c.turn) return;
    }
    // Buses stay on the busway while it goes on; everything else keeps off it.
    const bus = c.t === T.bus, way = bus && L.out.some((o) => this.lanes[o.to].busOnly);
    let sum = 0;
    for (let pass = 0; pass < 2 && !sum; pass++) {
      // (off the map only where there is no other way)
      const weight = (o: Link) => {
        const N = this.lanes[o.to];
        if (N.busOnly !== way || (!pass && (N.dead || (N.fast && c.t >= T.scooter)))) return 0;
        return (N.kind === 1 ? 4 : N.kind === 2 ? 2.5 : 1) * (o.turn ? 1 : 2);
      };
      for (const o of L.out) sum += weight(o);
      if (!sum) continue;
      let r = this.rand() * sum;
      for (const o of L.out) {
        const w = weight(o);
        if (!w) continue;
        c.turn = o;
        if ((r -= w) <= 0) break;
      }
    }
  }

  /** Which lane of its road the car's route needs next (its own when there is no route). */
  private wanted(c: Mover, L: Lane): number {
    const want = c.path?.[0];
    if (want === undefined || L.n < 2) return L.k;
    const W = this.lanes[want];
    if (W.first === L.first && W.way === L.way) return W.k;
    let best = L.k, bd = 1e9;
    for (let k = 0; k < L.n; k++) {
      const d = Math.abs(k - L.k);
      if (d < bd && this.lanes[L.first + k].out.some((o) => this.lanes[o.to].first === W.first)) (bd = d), (best = k);
    }
    return best;
  }

  /** One lane over towards the one the route needs, when there is room beside, ahead and behind. */
  private change(c: Mover, L: Lane) {
    if (c.side || c.dwell! > 0) return;
    const k = this.wanted(c, L);
    if (k === L.k) return;
    const to = c.lane + Math.sign(k - L.k), N = this.lanes[to];
    const s = (c.s / L.len) * N.len, hl = CAR_HALF[c.t][1];
    for (const o of this.cars) {
      if (o === c) continue;
      if (o.lane === to) {
        const d = o.s - s, room = hl + CAR_HALF[o.t][1] + 1.5;
        if (d > 0 ? d < room + c.v * 0.5 : -d < room + Math.max(0, o.v - c.v) * 2 + o.v * 0.3) return;
      } else if (Math.abs(o.x - c.x) < 6 && Math.abs(o.z - c.z) < 6 && o.lane !== c.lane && Math.abs(o.y - c.y) < LEVEL) return;
    }
    laneAt(N, s, this.tmp);
    c.side = -(c.x - this.tmp.x) * this.tmp.dz + (c.z - this.tmp.z) * this.tmp.dx;
    c.lane = to;
    c.s = s;
    c.served = -1;
  }

  /** The end of the last lane before the map's edge: gone once nobody is near, standing until then. */
  private leave(c: Mover, L: Lane, px: number, pz: number) {
    if (this.terminus(c, L)) return;
    if (Math.hypot(c.x - px, c.z - pz) > VIEW && this.spawn(c, px, pz, VIEW, 260)) return;
    c.s = L.len;
    c.v = 0;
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
    if (c.leveled) c.y = this.tmp.y;
    return true;
  }

  /** On to height `y` after `ds` metres, the nose following the slope. */
  private rise(c: Mover, y: number, ds: number) {
    if (!c.leveled) return;
    if (ds > 1e-3) {
      const p = Math.max(-0.25, Math.min(0.25, Math.atan2(y - c.y, ds)));
      c.pitch = Math.abs(p) < 1e-4 && Math.abs(c.pitch) < 1e-3 ? 0 : c.pitch + (p - c.pitch) * Math.min(1, ds * 0.4);
    }
    c.y = y;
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
  /** Per-instance number, livery and load (render/cartrim.ts). */
  tag: THREE.InstancedBufferAttribute[];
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

/** What aTag says of a car (render/cartrim.ts): its number (0..23) + 32 x its livery + 0.5 for a free taxi. */
function tagOf(c: CarInst) {
  const no = Math.floor(hh((c.seed ??= Math.random()), 17) * 24);
  if (c.t === T.truck) return no + 32 * ((c.route ?? 0) >= 2 ? 7 : (c.color & 255) > (c.color >> 16) + 20 ? 1 : 0);
  if (c.t !== T.taxi) return no;
  const r = c.color >> 16, b = c.color & 255;
  return no + 32 * (c.color === DOTORI_OLIVE ? 3 : r < 70 ? 2 : r - b < 60 ? 1 : 0) + (taxiVacant(c) ? 0.5 : 0);
}

export class CarLayer {
  readonly group = new THREE.Group();
  private types: TypeMeshes[] = [];
  /** Where the drop-side trucks' two sets begin. */
  private openAt = 0;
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
      this.parked.push({ x: parkedFlat[i], z: parkedFlat[i + 1], yaw: parkedFlat[i + 2], t, seed: (parkedFlat[i + 4] * 0.7236) % 1, route: t === T.truck ? bedOf(parkedFlat[i + 4]) : route, color: route !== undefined ? BUS_ROUTES[route].color : paintFor(CAR_TYPES[t], parkedFlat[i + 4]) });
    }
    const counts = CAR_TYPES.map((_, t) => this.parked.filter((p) => p.t === t).length);
    const parts = carParts(night);
    // Two meshes sets per type: index t * 2 (near detail) and t * 2 + 1 (far).
    // and, after them, the drop-side trucks.
    const open = parts.get('truck')!.open;
    this.openAt = open ? CAR_TYPES.length * 2 : T.truck * 2;
    [...CAR_TYPES.map((name, t) => [t, parts.get(name)!] as const), ...(open ? [[T.truck, open] as const] : [])].forEach(([t, set]) => [set.near, set.far].forEach((lodParts, lod) => {
      // (room for the cars the piloti car parks and the lanes' walls add near the player too)
      const cap = counts[t] + (t === T.bus ? 12 : MAX_MOVING) + 4 + (t < T.scooter && t !== T.bus && t !== T.taxi ? 60 : 0);
      const tm: TypeMeshes = { meshes: [], tinted: [], cap, route: [], tag: [], dmg: [] };
      for (const p of lodParts) {
        // Per-instance attributes live on the geometry: types sharing one (sedan / taxi wheels)
        // each need their own copy.
        const geo = p.spin || p.route || p.tag || p.geo.getAttribute('aDmg') ? p.geo.clone() : p.geo;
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
        if (p.tag) {
          const a = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
          a.setUsage(THREE.DynamicDrawUsage);
          geo.setAttribute('aTag', a);
          tm.tag.push(a);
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
        this.sphere.center.set(c.x, (c.y ?? 0) + 1.2, c.z);
        this.sphere.radius = hl + 2.5;
        if (!this.frustum.intersectsSphere(this.sphere)) return;
      }
      const far = Q.minLod >= 2 || Math.hypot(c.x - cx, c.z - cz) > NEAR_RANGE * Q.lod ? 1 : 0;
      const ti = (c.t === T.truck && c.route === 1 ? this.openAt : c.t * 2) + far;
      const tm = this.types[ti];
      const k = fill[ti];
      if (k >= tm.cap && !c.shell) return;
      if (c.lean || c.pitch || c.up) this.q.setFromEuler(this.eul.set(-(c.pitch ?? 0) - (c.up ?? 0), c.yaw, -(c.lean ?? 0), 'YXZ'));
      else this.q.setFromAxisAngle(this.up, c.yaw);
      this.v.set(c.x, c.y ?? 0, c.z);
      if (c.up) {
        const [oy, oz] = lifted(c.t, c.up, 0, 0);
        this.v.x += Math.sin(c.yaw) * oz;
        this.v.y += oy;
        this.v.z += Math.cos(c.yaw) * oz;
      }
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
        if (tm.tag.length) { const v = tagOf(c); for (const a of tm.tag) a.setX(k, v); }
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
        this.v.set(c.x + Math.sin(c.yaw) * hl, (c.y ?? 0) + Math.tan(c.pitch ?? 0) * hl, c.z + Math.cos(c.yaw) * hl);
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
      for (const a of tm.tag) uploadFirst(a, n);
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
