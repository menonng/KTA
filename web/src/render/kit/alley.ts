// Alley kit: the core's kit records (kta_core::props K_POLE .. K_ROOFROOM, ids 64 and up) of the
// streamed prop cells turned into instances of the part types, and the overhead cables near the
// camera drawn as sagging tubes (wires.ts) while the one-pixel lines take over further out.
//
// The core decides where everything stands (off the roads, the doors and the stair openings, on
// the collision grid); here only the look is chosen: which parts, colours, the shift that centres
// a row of pots or a stack of crates on its record.
//
// Street furniture that follows from what the core placed is put here (deterministically, from
// hashes of the positions; not solid): refuse bags by the poles, tree guards, corner mirrors and
// clothing bins, growing through the evening and gone after the dawn collection; plastic chairs,
// a stool, an old office chair or a wooden platform in front of some shops; delivery scooters in
// front of the restaurants. Free spots are checked against the core's walls and obstacles
// (resolve_circle) and the raised pavement (ground_y).

import { T } from './parts';
import { STRIDE, type KitLayer } from './layer';
import type { WireTubes } from './wires';
import { districtAt, areaAt } from '../../world/areas';

export const K = {
  POLE: 64,
  SPAN: 65,
  MIRROR: 66,
  CCTV: 67,
  HYDRANT: 68,
  FOODBIN: 69,
  CRATES: 70,
  POTS: 71,
  STYRO: 72,
  BIKE: 73,
  CLOTHBIN: 74,
  CONE: 75,
  TYRES: 76,
  TOWER: 77,
  TANK: 78,
  ROOFROOM: 79,
  BOLLARD: 80,
  // (not the core's: render/props.ts K_HEAP, K_SCOOTER)
  HEAP: 100,
  SCOOTER: 101,
} as const;

/** Height above ground the pole part is built for (the 16 m equipment pole, parts.ts). */
const POLE_H = 13.5;
/** Street-tree models in the prop cells (kta_core::props M_TREE .. M_TREE + 8). */
const isTree = (m: number) => m >= 7 && m <= 15;

/** Is this core model id one of the kit's records? */
export const isKit = (m: number) => m >= 64 && m < 96;

/** A shop front (main.ts: the ground-floor fascia signs and their category). */
export interface ShopFront {
  x: number;
  z: number;
  yaw: number;
  w: number;
  cat: string;
}
/** What the alley kit asks of the core. */
export interface AlleyWorld {
  ground_y(x: number, z: number): number;
  resolve_circle(x: number, z: number, r: number): Float32Array;
}

// beer crates: plain colours, no brand (green, brown, blue, a few yellow)
const CRATE_TINT: [number, number, number][] = [
  [0.45, 0.78, 0.5],
  [0.62, 0.42, 0.28],
  [0.45, 0.6, 0.92],
  [0.4, 0.72, 0.45],
  [0.95, 0.8, 0.35],
];
const BIKE_TINT: [number, number, number][] = [
  [0.92, 0.92, 0.9],
  [0.25, 0.27, 0.3],
  [0.55, 0.7, 0.9],
  [0.85, 0.35, 0.35],
];
// rooftop render: off-white, grey, cream, pale green, pale blue
const RENDER_TINT: [number, number, number][] = [
  [1, 1, 0.98],
  [0.84, 0.85, 0.85],
  [1, 0.95, 0.84],
  [0.86, 0.95, 0.88],
  [0.86, 0.92, 1],
];
// tanks: [part, r, g, b] per core variant
const TANK: [number, number, number, number][] = [
  [1, 1, 1, 1], // stainless
  [2, 0.45, 0.62, 0.95], // blue PE
  [2, 0.5, 0.78, 0.55], // green PE
  [3, 1, 0.97, 0.88], // ivory FRP panels
  [2, 1, 0.82, 0.3], // yellow PE
  [2, 0.55, 0.75, 1], // sky blue PE
  [2, 0.7, 0.72, 0.72], // grey PE
];
// Linear tints over the near-white bag film (#e9ecec): general waste stays white; reuse bags
// sky blue (#5eb3d2; purple #8e6bb0 in Yeongdeungpo); food-waste bags yellow (#f2e99a).
const BAG_WHITE: [number, number, number] = [1, 1, 1];
const BAG_REUSE: [number, number, number] = [0.14, 0.54, 0.77];
const BAG_REUSE_YDP: [number, number, number] = [0.33, 0.18, 0.51];
const BAG_FOOD: [number, number, number] = [1.05, 0.97, 0.39];
// Moulded plastic chairs over the plastic layer (#e2e0da), faded: red, blue, green, chalky red,
// white.
const CHAIR_TINT: [number, number, number][] = [
  [0.58, 0.06, 0.05],
  [0.04, 0.15, 0.4],
  [0.07, 0.26, 0.11],
  [0.77, 0.26, 0.2],
  [0.88, 0.88, 0.84],
];
// Scooter plastics: white, dark grey, black, silver.
const SCOOTER_TINT: [number, number, number][] = [
  [0.95, 0.95, 0.92],
  [0.1, 0.105, 0.115],
  [0.035, 0.035, 0.04],
  [0.45, 0.46, 0.47],
];
// Shop categories with delivery riders waiting outside (hours.json categories); the first group
// nearly always has some.
const DELIVERY_HIGH = new Set(['chinese', 'chicken', 'pizza', 'burger']);
const DELIVERY = new Set(['tteokbokki', 'snack', 'korean', 'baekban', 'restaurant', 'food', 'gukbap', 'bbq', 'japanese', 'sushi', 'western', 'ramen', 'mala', 'vietnamese', 'thai', 'mexican', 'pocha']);
const CHAIRS_OUT = new Set(['convenience', 'pocha', 'liquor', 'snack', 'tteokbokki', 'hof', 'izakaya']);

const frac = (x: number) => x - Math.floor(x);
const bits = (from: number, n: number) => (n <= 0 ? 0 : ((1 << n) - 1) << (from - 1));
/** Stable hash 0..1 of a position and a salt. */
const hash = (x: number, z: number, s: number) => frac(Math.sin(x * 12.9898 + z * 78.233 + s * 37.719) * 43758.5453);

/** Which end of a shop's front its scooters or chairs keep (`shopFront` below): 1 or -1 along
 * (cos, -sin) of the street's direction, 0 none. render/frontage.ts leaves that end free. */
export function frontEnd(x: number, z: number, cat: string, density: number): number {
  const h = (k: number) => hash(x, z, 60 + k);
  if (h(0) >= density) return 0;
  if (h(1) < scooterShare(cat)) return h(3) < 0.5 ? 1 : -1;
  return h(4) < chairShare(cat) ? (h(5) < 0.5 ? 1 : -1) : 0;
}
const scooterShare = (cat: string) => (DELIVERY_HIGH.has(cat) ? 0.5 : DELIVERY.has(cat) ? 0.18 : 0);
const chairShare = (cat: string) => (cat === 'convenience' ? 0.4 : CHAIRS_OUT.has(cat) ? 0.25 : cat === 'retail' || cat === 'stationery' ? 0.08 : 0);

/**
 * Share of the refuse piles out at game hour `h`: bags go out from 18:00 (the bags print
 * 18-24 h; some districts 20-04 h), the pile grows to about 22:00, and the dawn round collects
 * them between about 4:30 and 7; by day only a few piles put out early or out of hours.
 */
export function bagAmount(h: number): number {
  h = ((h % 24) + 24) % 24;
  if (h >= 18) return 0.35 + 0.65 * Math.min(1, (h - 18) / 4);
  if (h < 4.5) return 1;
  if (h < 7) return 1 - (0.82 * (h - 4.5)) / 2.5;
  return 0.18;
}

type Out = Map<number, number[]>;
const scooterKey = (x: number, z: number) => `${x.toFixed(2)},${z.toFixed(2)}`;
function put(o: Out, t: number, x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, parts: number, r: number, g: number, b: number, lo: number, pitch = 0, roll = 0) {
  let a = o.get(t);
  if (!a) o.set(t, (a = []));
  a.push(x, y, z, yaw, pitch, roll, sx, sy, sz, parts, r, g, b, lo);
}
/** Shift a ground record along its local x (rows centred on the record). */
function shift(x: number, z: number, yaw: number, dx: number): [number, number] {
  return [x + Math.cos(yaw) * dx, z - Math.sin(yaw) * dx];
}

/** A refuse pile: where, facing (+z away from what it leans on), and its draws. */
interface Pile {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** most bags it gets (3..8), which slots are reuse / food bags, cartons */
  max: number;
  reuse: number;
  food: number;
  boxes: number;
  /** order in which the piles come out through the evening */
  rank: number;
  tint: [number, number, number];
}

/** A prop handed to the models: `size` against the model's own, `lean` about its own z. */
export interface KitProp {
  kind: 'bin' | 'crate' | 'pot' | 'cone' | 'bike' | 'chair' | 'bag';
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
  lean: number;
  tint: [number, number, number];
}
export type KitTake = KitProp[];
/** The bags of a pile (kit/parts.ts bags): x y z, size, turn, lean. */
const BAG_SLOT = [
  [-0.3, 0, -0.12, 1.1, 0.3, 0],
  [0.12, 0, -0.16, 0.92, -0.4, 0.05],
  [-0.08, 0, 0.22, 0.88, 1.2, -0.06],
  [0.44, 0, -0.02, 0.86, 0.8, 0.12],
  [0.3, 0, 0.32, 0.7, -0.9, 0],
  [-0.16, 0.42, -0.1, 0.8, 2.2, 0.2],
  [-0.62, 0.16, 0.28, 0.72, 0.4, 1.35],
  [0.22, 0.36, 0.04, 0.66, -1.7, -0.25],
];

export class AlleyKit {
  private cells = new Map<string, Out>();
  private extra = new Map<string, Out>();
  private piles = new Map<string, Pile[]>();
  private raw = new Map<string, { recs: Float32Array | number[]; models: Float32Array | null }>();
  private spans = new Map<string, Float32Array>();
  private shops = new Map<string, ShopFront[]>();
  private dirty = false;
  private timer = 0;
  private ver = 0;
  private amount = -1;
  private winter = (() => {
    const m = new Date().getMonth();
    return m >= 10 || m <= 2;
  })();

  /**
   * `density`: share of the wall clutter shown (the core's rank below it; the same cut makes the
   * shown ones solid). `low`: poles and rooftop items only.
   */
  constructor(private layer: KitLayer, private wires: WireTubes | null, private density: number, private low: boolean, private world: AlleyWorld | null = null) {
    // (on the roofs: level as they are)
    layer.level.set(T.TOWER, true);
    layer.level.set(T.TANK, true);
  }

  /** The shop fronts (once, after the signs are in): chairs and scooters follow them. */
  setShops(list: ShopFront[]) {
    this.shops.clear();
    for (const s of list) {
      const key = `${Math.floor(s.x / 128)},${Math.floor(s.z / 128)}`;
      let a = this.shops.get(key);
      if (!a) this.shops.set(key, (a = []));
      a.push(s);
    }
    for (const [key, r] of this.raw) this.derive(key, r.recs, r.models);
    this.dirty = true;
  }

  /** The delivery scooters shown near (x, z) (sim/twowheel.ts BikeSource: near the player they
   * become rideable parked scooters, and are hidden here meanwhile). */
  scootersNear(x: number, z: number, r: number) {
    const out: { x: number; z: number; yaw: number; key: string; color: number }[] = [];
    for (const o of this.extra.values()) {
      const a = o.get(T.SCOOTER);
      if (!a) continue;
      for (let i = 0; i + STRIDE <= a.length; i += STRIDE) {
        const sx = a[i], sz = a[i + 2];
        if (Math.hypot(sx - x, sz - z) > r) continue;
        const c = (v: number) => Math.round(Math.min(1, v) * 255);
        out.push({ x: sx, z: sz, yaw: a[i + 3], key: scooterKey(sx, sz), color: (c(a[i + 10]) << 16) | (c(a[i + 11]) << 8) | c(a[i + 12]) });
      }
    }
    return out;
  }
  setTaken(keys: ReadonlySet<string>) {
    this.taken = keys;
    this.dirty = true;
  }
  private taken: ReadonlySet<string> = new Set();

  /**
   * Modelled props in place of the assembled ones (render/alleydress.ts, once its models are in):
   * the crates, pots, cones, food-waste bins, bicycles, chairs and refuse bags go to `fn` as
   * they are put together, the rest stays with the kit.
   */
  setModels(fn: ((take: KitTake) => void) | null) {
    this.take = fn;
    this.dirty = true;
  }
  private take: ((take: KitTake) => void) | null = null;

  /** The parts of `a`'s records that have a model, handed over; what is left for the kit. */
  private give(t: number, a: Float32Array | number[], out: KitProp[]): Float32Array {
    const o = new Float32Array(a.length);
    let k = 0;
    for (let i = 0; i + STRIDE <= a.length; i += STRIDE) {
      const x = a[i], y = a[i + 1], z = a[i + 2], yaw = a[i + 3], p = a[i + 9];
      const tint: [number, number, number] = [a[i + 10], a[i + 11], a[i + 12]];
      const add = (kind: KitProp['kind'], lx: number, ly: number, lz: number, turn = 0, size = 1, lean = 0) => {
        const c = Math.cos(yaw), s = Math.sin(yaw);
        out.push({ kind, x: x + c * lx + s * lz, y: y + ly, z: z - s * lx + c * lz, yaw: yaw + turn, size, lean, tint });
      };
      let rest = p;
      if (t === T.CLUTTER) {
        if (p & 2) add('bin', 0, 0, 0);
        for (let q = 0; q < 6; q++) if (p & (1 << (2 + q))) add('crate', (Math.floor(q / 2) - 1) * 0.5, (q % 2) * 0.302, 0);
        for (let q = 0; q < 6; q++) if (p & (1 << (8 + q))) add('pot', -1.05 + 0.42 * q, 0, 0, q, [0.75, 0.6, 0.85, 0.65, 0.8, 0.55][q]);
        for (let q = 0; q < 2; q++) if (p & (1 << (21 + q))) add('cone', q * 0.42 - 0.21, 0, 0, q);
        rest = p & ~(2 | bits(3, 12) | bits(22, 2));
      } else if (t === T.BIKE) {
        add('bike', 0, 0, 0);
        rest = 0;
      } else if (t === T.SEATS) {
        for (let q = 0; q < 3; q++) if (p & (1 << q)) add('chair', (q - 1) * 0.6, 0, 0, [0.08, -0.05, 0.12][q]);
        rest = p & ~7;
      } else if (t === T.BAGS) {
        for (let q = 0; q < 8; q++) if (p & (1 << q)) add('bag', BAG_SLOT[q][0], BAG_SLOT[q][1], BAG_SLOT[q][2], BAG_SLOT[q][4], BAG_SLOT[q][3], BAG_SLOT[q][5]);
        rest = p & ~255;
      }
      if (!rest) continue;
      o.set(a.slice(i, i + STRIDE), k);
      o[k + 9] = rest;
      k += STRIDE;
    }
    return o.subarray(0, k);
  }

  /** Game hour: the refuse piles follow it. */
  setHour(h: number) {
    const a = Math.round(bagAmount(h) * 20) / 20;
    if (a !== this.amount) {
      this.amount = a;
      this.dirty = true;
    }
  }

  /** A prop cell came in: its kit records (8 floats each: id, x, y, z, yaw, s0, s1, s2) and its
   * model instances (same layout; the street trees are read from them). */
  load(key: string, recs: Float32Array | number[], models: Float32Array | null = null) {
    const o: Out = new Map();
    const sp: number[] = [];
    for (let i = 0; i + 7 < recs.length; i += 8) {
      const m = recs[i], x = recs[i + 1], y = recs[i + 2], z = recs[i + 3], yaw = recs[i + 4];
      const s0 = recs[i + 5], s1 = recs[i + 6], s2 = recs[i + 7];
      if (m === K.SPAN) {
        // a, b, sag
        sp.push(x, y, z, yaw, s0, s1, s2);
        continue;
      }
      this.record(o, m, x, y, z, yaw, s0, s1, s2);
    }
    this.cells.set(key, o);
    this.spans.set(key, new Float32Array(sp));
    if (!this.low && this.world) {
      this.raw.set(key, { recs, models });
      this.derive(key, recs, models);
    }
    this.ver++;
    this.dirty = true;
  }
  drop(key: string) {
    if (this.cells.delete(key)) this.dirty = true;
    this.extra.delete(key);
    this.piles.delete(key);
    this.raw.delete(key);
    if (this.spans.delete(key)) this.ver++;
  }

  /** More cables hung off a pole by render/lanelife.ts (7 floats each, as SPAN), or none. */
  hang(key: string, spans: Float32Array | null) {
    if (spans?.length) this.spans.set(`+${key}`, spans);
    else if (!this.spans.delete(`+${key}`)) return;
    this.ver++;
  }

  private record(o: Out, m: number, x: number, y: number, z: number, yaw: number, s0: number, s1: number, s2: number) {
    const low = this.low;
    if (m === K.POLE) {
      const fl = Math.round(s0);
      const nt = fl & 3;
      let parts = bits(1, nt);
      if (fl & 4) parts |= 8;
      if (fl & 8) parts |= 16;
      if (fl & 16) parts |= 32; // security light
      // +z of the part faces the road: the record's yaw looks along `across`
      const yw = fl & 32 ? yaw : yaw + Math.PI;
      const g = 0.92 + 0.12 * s1;
      // s2: height above ground (13.5 equipment pole, 11.6 line pole); the part's upper
      // fittings follow the instance's size y
      const top = s2 > 1 ? s2 : POLE_H;
      put(o, T.POLE, x, y, z, yw, 0, top - POLE_H, 0, parts, g, g, g * 0.98, 0);
      return;
    }
    if (m === K.TOWER || m === K.ROOFROOM) {
      const room = m === K.ROOFROOM;
      const col = room ? Math.round(s1) : Math.floor(s1 / 10);
      const h = room ? 2.45 : s1 - col * 10;
      const t = RENDER_TINT[((col % 5) + 5) % 5];
      const hsh = frac(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453);
      const parts = (room || hsh < 0.6 ? 1 : 0) | (room || hsh > 0.3 ? 2 : 0);
      put(o, T.TOWER, x, y, z, yaw, s0, h, s2, parts, t[0], t[1], t[2], 0);
      return;
    }
    if (m === K.TANK) {
      const v = TANK[Math.max(0, Math.min(TANK.length - 1, Math.round(yaw)))];
      const tw = frac(Math.sin(x * 4.1 + z * 7.3) * 9137.5) * Math.PI * 2;
      put(o, T.TANK, x, y, z, tw, s0, s1, s0, 1 << (v[0] - 1), v[1], v[2], v[3], 0);
      return;
    }
    if (low) return;
    if (m === K.MIRROR || m === K.CCTV) {
      put(o, T.CORNER, x, y, z, yaw, 0, 0, 0, m === K.MIRROR ? 1 : 2, 1, 1, 1, 0);
      return;
    }
    if (m === K.BOLLARD) {
      // s0: 0 black steel with a yellow band, 1 low round granite post (kta_core::props K_BOLLARD)
      if (s0 > 0.5) put(o, T.CORNER, x, y, z, yaw, 0, 0, 0, 8, 1, 1, 1, 0);
      else put(o, T.CORNER, x, y, z, yaw, 0, 0, 0, 4, 0.13, 0.13, 0.14, 0);
      return;
    }
    if (m === K.HYDRANT) {
      put(o, T.CLUTTER, x, y, z, yaw, 0, 0, 0, 1, 1, 1, 1, 0);
      return;
    }
    // wall clutter: s0 variant or count, s1 seed, s2 rank
    if (s2 >= this.density) return;
    const seed = s1;
    switch (m) {
      case K.FOODBIN: {
        const t = s0 < 0.5 ? [1, 1, 1] : [0.75, 0.78, 0.8];
        put(o, T.CLUTTER, x, y, z, yaw, 0, 0, 0, 2, t[0], t[1], t[2], 0);
        break;
      }
      case K.CRATES: {
        const n = Math.max(1, Math.min(6, Math.round(s0)));
        const ncol = Math.ceil(n / 2);
        const [px, pz] = shift(x, z, yaw, -((ncol - 1) * 0.5 - 1) * 0.5);
        const t = CRATE_TINT[Math.floor(seed * CRATE_TINT.length) % CRATE_TINT.length];
        put(o, T.CLUTTER, px, y, pz, yaw, 0, 0, 0, bits(3, n), t[0], t[1], t[2], 0);
        break;
      }
      case K.POTS: {
        const n = Math.max(1, Math.min(6, Math.round(s0)));
        const [px, pz] = shift(x, z, yaw, -(-1.05 + 0.42 * (n - 1) * 0.5));
        const g = 0.9 + 0.15 * seed;
        put(o, T.CLUTTER, px, y, pz, yaw, 0, 0, 0, bits(9, n), g, g, g, 0);
        break;
      }
      case K.STYRO: {
        const n = Math.max(1, Math.min(3, Math.round(s0)));
        const [px, pz] = shift(x, z, yaw, -((n - 1) * 0.5 * 0.62 - 0.62));
        put(o, T.CLUTTER, px, y, pz, yaw, 0, 0, 0, bits(15, n), 1, 1, 1, 0);
        break;
      }
      case K.TYRES: {
        const n = Math.max(1, Math.min(4, Math.round(s0)));
        put(o, T.CLUTTER, x, y, z, yaw + seed * 0.8, 0, 0, 0, bits(18, n), 1, 1, 1, 0);
        break;
      }
      case K.CONE: {
        const n = Math.max(1, Math.min(2, Math.round(s0)));
        const [px, pz] = shift(x, z, yaw, n === 1 ? 0.21 : 0);
        put(o, T.CLUTTER, px, y, pz, yaw, 0, 0, 0, bits(22, n), 1, 1, 1, 0);
        break;
      }
      case K.CLOTHBIN: {
        // the district's bin: Mapo's blue ones; in Yongsan mostly the newer purple cabinets with
        // a hipped lid and a solar panel (후암동 photographs, docs (76)), some navy and gilt;
        // elsewhere mostly the older grey bins with a green roof (the core's footprint is deeper:
        // set it back)
        const gu = districtAt(x, z) || areaAt(x, z).gu;
        const h = hash(x, z, 5);
        const px = x - Math.sin(yaw) * 0.08, pz = z - Math.cos(yaw) * 0.08;
        if (gu === '용산구' && h < 0.65) {
          put(o, T.CLUTTER, px, y, pz, yaw, 0, 0, 0, 1 << 24, 1, 1, 1, 0);
          break;
        }
        const v = gu === '마포구' ? (h < 0.85 ? 0 : 2) : gu === '용산구' ? (h < 0.9 ? 1 : 2) : h < 0.25 ? 0 : 2;
        put(o, T.CLUTTER, px, y, pz, yaw, 0, 0, 0, 1 << 23, 1, 1, 1, v);
        break;
      }
      case K.BIKE: {
        const v = Math.round(s0) & 3;
        const t = BIKE_TINT[Math.floor(seed * BIKE_TINT.length) % BIKE_TINT.length];
        // parked a little askew, against the wall
        put(o, T.BIKE, x, y, z, yaw + (seed - 0.5) * 0.3, 0, 0, 0, (v & 1 ? 1 : 0) | (v & 2 || v === 0 ? 2 : 0), t[0], t[1], t[2], 0, 0, -0.06);
        break;
      }
    }
  }

  /** Is a circle at (x, z) clear of the core's walls and obstacles? */
  private free(x: number, z: number, r: number) {
    const p = this.world!.resolve_circle(x, z, r);
    return Math.abs(p[0] - x) + Math.abs(p[1] - z) < 0.02;
  }

  /** Piles, seats and scooters that follow from a cell's records and its shops. */
  private derive(key: string, recs: Float32Array | number[], models: Float32Array | null) {
    const w = this.world;
    if (!w) return;
    const ex: Out = new Map();
    const piles: Pile[] = [];
    const dens = this.density;
    const reuseTint = (x: number, z: number) => ((districtAt(x, z) || areaAt(x, z).gu) === '영등포구' ? BAG_REUSE_YDP : BAG_REUSE);
    const pile = (x: number, z: number, yaw: number, salt: number, big: boolean) => {
      const h = (k: number) => hash(x, z, salt + k);
      if (h(0) >= dens) return false;
      const max = big ? 4 + Math.floor(h(1) * 5) : 2 + Math.floor(h(1) * 3);
      piles.push({
        x, y: w.ground_y(x, z), z, yaw,
        max,
        reuse: h(2) < 0.45 ? (h(3) < 0.5 ? 1 << 2 : (1 << 1) | (1 << 4)) : 0,
        food: h(4) < 0.3 ? 1 << 4 : 0,
        // cartons, and the woven recycling sacks (재활용 마대) the photographs show among the bags
        boxes: (h(5) < 0.35 ? 1 << 8 : 0) | (h(6) < 0.15 ? 1 << 9 : 0) | (h(8) < (big ? 0.4 : 0.2) ? 1 << 10 : 0) | (big && h(9) < 0.15 ? 1 << 11 : 0),
        rank: h(7),
        tint: reuseTint(x, z),
      });
      return true;
    };
    for (let i = 0; i + 7 < recs.length; i += 8) {
      const m = recs[i], x = recs[i + 1], z = recs[i + 3], yaw = recs[i + 4];
      if (m === K.POLE) {
        // at the foot of the pole, beside it along the street
        if (hash(x, z, 11) > 0.5) continue;
        const fl = Math.round(recs[i + 5]);
        const yw = fl & 32 ? yaw : yaw + Math.PI;
        const ax = Math.cos(yw), az = -Math.sin(yw);
        const rx = Math.sin(yw), rz = Math.cos(yw);
        for (const sd of hash(x, z, 12) < 0.5 ? [1, -1] : [-1, 1]) {
          const px = x + ax * sd * 0.7 - rx * 0.12, pz = z + az * sd * 0.7 - rz * 0.12;
          if (this.free(px, pz, 0.42)) {
            pile(px, pz, yw, 20, true);
            break;
          }
        }
      } else if (m === K.MIRROR || m === K.CCTV) {
        if (hash(x, z, 13) > 0.3) continue;
        const ax = Math.cos(yaw), az = -Math.sin(yaw);
        const px = x + ax * 0.65, pz = z + az * 0.65;
        if (this.free(px, pz, 0.42)) pile(px, pz, yaw, 30, true);
      } else if (m === K.HEAP) {
        // its back to whatever wall is nearest
        let yw = 0;
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          if (!this.free(x - Math.sin(a) * 0.5, z - Math.cos(a) * 0.5, 0.25)) {
            yw = a;
            if (this.free(x + Math.sin(a) * 0.5, z + Math.cos(a) * 0.5, 0.25)) break;
          }
        }
        pile(x, z, yw, 60, false);
      } else if (m === K.SCOOTER) {
        const k = (q: number) => hash(x, z, 80 + q);
        const t = SCOOTER_TINT[Math.floor(k(1) * SCOOTER_TINT.length) % SCOOTER_TINT.length];
        let parts = k(2) < 0.45 ? 1 : k(2) < 0.6 ? 32 : 0;
        if (k(3) < 0.4) parts |= 2;
        if (this.winter && k(4) < 0.4) parts |= 4;
        if (this.winter && k(5) < 0.25) parts |= 8;
        if (k(6) < 0.6) parts |= 16;
        put(ex, T.SCOOTER, x, w.ground_y(x, z), z, yaw + (k(0) < 0.5 ? Math.PI : 0), 0, 0, 0, parts, t[0], t[1], t[2], 0, 0, 0.09);
      } else if (m === K.CLOTHBIN) {
        if (recs[i + 7] >= dens || hash(x, z, 14) > 0.35) continue;
        const ax = Math.cos(yaw), az = -Math.sin(yaw);
        for (const sd of [1, -1]) {
          const px = x + ax * sd * 0.85, pz = z + az * sd * 0.85;
          if (this.free(px, pz, 0.38)) {
            pile(px, pz, yaw, 40, false);
            break;
          }
        }
      }
    }
    // beside the street trees' guards on the raised pavements
    if (models) {
      for (let i = 0; i + 7 < models.length; i += 8) {
        if (!isTree(models[i])) continue;
        const x = models[i + 1], z = models[i + 3];
        if (hash(x, z, 15) > 0.22 || w.ground_y(x, z) < 0.12) continue;
        const a0 = hash(x, z, 16) * Math.PI * 2;
        for (let k = 0; k < 4; k++) {
          const a = a0 + (k * Math.PI) / 2;
          const px = x + Math.sin(a) * 0.95, pz = z + Math.cos(a) * 0.95;
          if (w.ground_y(px, pz) > 0.12 && this.free(px, pz, 0.42)) {
            pile(px, pz, a, 50, true);
            break;
          }
        }
      }
    }
    // in front of the shops of this cell
    for (const s of this.shops.get(key) ?? []) this.shopFront(ex, s);
    this.extra.set(key, ex);
    this.piles.set(key, piles);
  }

  private shopFront(ex: Out, s: ShopFront) {
    const w = this.world!;
    const h = (k: number) => hash(s.x, s.z, 60 + k);
    if (h(0) >= this.density) return;
    // which side of the sign is the street: the one that is free a little out from the wall
    let nx = Math.sin(s.yaw), nz = Math.cos(s.yaw);
    if (!this.free(s.x + nx * 0.7, s.z + nz * 0.7, 0.3)) {
      nx = -nx;
      nz = -nz;
      if (!this.free(s.x + nx * 0.7, s.z + nz * 0.7, 0.3)) return;
    }
    const tx = nz, tz = -nx; // along the wall
    const out = Math.atan2(nx, nz);
    const raised = w.ground_y(s.x + nx * 0.7, s.z + nz * 0.7) > 0.12;
    const half = Math.max(0.6, s.w / 2 - 0.45);
    const cat = s.cat;
    // delivery scooters: 1-3, kept to one end of the front (the door is usually mid-front)
    // (tuned down in docs (76), the first time these were shown: 328 within 400 m at 0.65 / 0.3)
    const pScoot = scooterShare(cat);
    if (h(1) < pScoot) {
      const n = 1 + Math.floor(h(2) * 3);
      const end = h(3) < 0.5 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        // side by side with the nose to the wall, or in an alley one behind the other (1.9 m each)
        const u = end * (raised ? half - i * 0.95 : half - 0.5 - i * 2.15);
        if (i > 0 && (raised ? Math.abs(u) < 0.5 : u * end < -half + 0.5)) break;
        const bx = s.x + tx * u, bz = s.z + tz * u;
        const k = (q: number) => hash(bx, bz, 80 + q);
        let cx: number, cz: number, yaw: number;
        if (raised) {
          // nose to the wall, across the pavement
          cx = bx + nx * 1.08;
          cz = bz + nz * 1.08;
          yaw = out + Math.PI + (k(0) - 0.5) * 0.25;
          if (!this.free(bx + nx * 0.3, bz + nz * 0.3, 0.3) || !this.free(bx + nx * 1.9, bz + nz * 1.9, 0.3) || w.ground_y(bx + nx * 2.05, bz + nz * 2.05) < 0.12) continue;
        } else {
          // along the wall in an alley
          cx = bx + nx * 0.5;
          cz = bz + nz * 0.5;
          yaw = out + (end > 0 ? Math.PI / 2 : -Math.PI / 2) + (k(0) - 0.5) * 0.15;
          if (!this.free(cx + tx * 0.6, cz + tz * 0.6, 0.3) || !this.free(cx - tx * 0.6, cz - tz * 0.6, 0.3)) continue;
        }
        // what it carries: a top box (some with an app's sticker), a soft insulated bag, or at a
        // Chinese restaurant often the yellow crate (then a white scooter, as photographed)
        const crate = cat === 'chinese' && k(7) < 0.6;
        const t = crate ? SCOOTER_TINT[0] : SCOOTER_TINT[Math.floor(k(1) * SCOOTER_TINT.length) % SCOOTER_TINT.length];
        let parts = crate ? 64 : k(2) < 0.8 ? 1 : 32;
        if (parts === 1 && k(8) < 0.55) parts |= k(9) < 0.6 ? 128 : 256;
        if (k(3) < 0.55) parts |= 2;
        if (this.winter && k(4) < 0.75) parts |= 4;
        if (this.winter && k(5) < 0.4) parts |= 8;
        if (k(6) < 0.7) parts |= 16;
        put(ex, T.SCOOTER, cx, w.ground_y(cx, cz), cz, yaw, 0, 0, 0, parts, t[0], t[1], t[2], 0, 0, 0.09);
      }
      return;
    }
    // chairs out in front: a row of moulded chairs (convenience stores, bars, snack bars), a
    // stool, an old office chair or a platform in front of a small shop
    const pChairs = chairShare(cat);
    if (h(4) >= pChairs) return;
    const end = h(5) < 0.5 ? 1 : -1;
    const u = end * Math.max(0.5, half - 0.6);
    const bx = s.x + tx * u + nx * 0.36, bz = s.z + tz * u + nz * 0.36;
    const pick = h(6);
    if (cat === 'retail' || cat === 'stationery') {
      if (pick < 0.35 && this.free(bx + tx * 0.6, bz + tz * 0.6, 0.35) && this.free(bx - tx * 0.6, bz - tz * 0.6, 0.35) && this.free(bx + nx * 0.25, bz + nz * 0.25, 0.35)) {
        // platform, its long side along the wall
        put(ex, T.SEATS, bx + nx * 0.15, w.ground_y(bx, bz), bz + nz * 0.15, out, 0, 0, 0, 32, 1, 1, 1, 0);
      } else if (this.free(bx, bz, 0.3)) {
        const t = CHAIR_TINT[Math.floor(h(7) * CHAIR_TINT.length) % CHAIR_TINT.length];
        put(ex, T.SEATS, bx, w.ground_y(bx, bz), bz, out + (h(8) - 0.5) * 0.8, 0, 0, 0, pick < 0.7 ? 16 : 8, pick < 0.7 ? 1 : t[0], pick < 0.7 ? 1 : t[1], pick < 0.7 ? 1 : t[2], 0);
      }
      return;
    }
    if (!this.free(bx, bz, 0.35)) return;
    const t = CHAIR_TINT[Math.floor(h(7) * CHAIR_TINT.length) % CHAIR_TINT.length];
    const n = 2 + Math.floor(h(9) * 2);
    const mask = n === 3 ? 7 : h(10) < 0.5 ? 3 : 6;
    if (n === 3 && !this.free(bx + tx * 0.6, bz + tz * 0.6, 0.3)) return;
    put(ex, T.SEATS, bx, w.ground_y(bx, bz), bz, out + (h(8) - 0.5) * 0.2, 0, 0, 0, mask, t[0], t[1], t[2], 0);
  }

  /** Hand the changed lists to the layer (at most every 0.25 s) and keep the cables current. */
  update(cx: number, cz: number, dt: number) {
    this.timer -= dt;
    if (this.dirty && this.timer <= 0) {
      this.assemble();
      this.timer = 0.25;
    }
    this.wires?.update(cx, cz, this.spans, this.ver);
  }
  flush(cx: number, cz: number) {
    this.assemble();
    this.wires?.update(cx, cz, this.spans, this.ver, true);
  }

  /** The bag instances of the piles out now. */
  private bagList(): number[] {
    const a = this.amount < 0 ? bagAmount(12) : this.amount;
    const out: number[] = [];
    const o: Out = new Map([[T.BAGS, out]]);
    for (const list of this.piles.values()) {
      for (const p of list) {
        if (p.rank >= a) continue;
        // more bags as the evening goes on
        const n = Math.max(1, Math.min(8, Math.round(p.max * (0.45 + 0.55 * a))));
        const shown = bits(1, n);
        const reuse = shown & p.reuse;
        const food = shown & p.food & ~reuse;
        const white = (shown & ~reuse & ~food) | p.boxes;
        put(o, T.BAGS, p.x, p.y, p.z, p.yaw, 0, 0, 0, white, BAG_WHITE[0], BAG_WHITE[1], BAG_WHITE[2], 0);
        if (reuse) put(o, T.BAGS, p.x, p.y, p.z, p.yaw, 0, 0, 0, reuse, p.tint[0], p.tint[1], p.tint[2], 0);
        if (food) put(o, T.BAGS, p.x, p.y, p.z, p.yaw, 0, 0, 0, food, BAG_FOOD[0], BAG_FOOD[1], BAG_FOOD[2], 0);
      }
    }
    return out;
  }

  private assemble() {
    const given: KitProp[] = [];
    const types = this.low ? [T.POLE, T.TANK, T.TOWER] : [T.POLE, T.TANK, T.TOWER, T.CORNER, T.CLUTTER, T.BIKE, T.SEATS, T.SCOOTER];
    for (const t of types) {
      let n = 0;
      for (const o of this.cells.values()) n += o.get(t)?.length ?? 0;
      for (const o of this.extra.values()) n += o.get(t)?.length ?? 0;
      const out = new Float32Array(n);
      let k = 0;
      for (const m of [this.cells, this.extra]) {
        for (const o of m.values()) {
          const a = o.get(t);
          if (!a) continue;
          if (t === T.SCOOTER && this.taken.size) {
            // (the ones the two-wheeler layer shows as rideable for now)
            for (let i = 0; i + STRIDE <= a.length; i += STRIDE) {
              if (this.taken.has(scooterKey(a[i], a[i + 2]))) continue;
              out.set(a.slice(i, i + STRIDE), k);
              k += STRIDE;
            }
            continue;
          }
          out.set(a, k);
          k += a.length;
        }
      }
      const kept = this.take && (t === T.CLUTTER || t === T.BIKE || t === T.SEATS) ? this.give(t, out.subarray(0, k), given) : out.subarray(0, k);
      this.layer.set(t, kept, kept.length / STRIDE);
    }
    if (!this.low) {
      const b = this.bagList();
      const kept = this.take ? this.give(T.BAGS, b, given) : new Float32Array(b);
      this.layer.set(T.BAGS, kept, kept.length / STRIDE);
    }
    this.take?.(given);
    this.dirty = false;
  }

  /** Records per family (debug). */
  stats() {
    let spans = 0, piles = 0;
    for (const s of this.spans.values()) spans += s.length / 7;
    for (const p of this.piles.values()) piles += p.length;
    return { cells: this.cells.size, spans, piles, bagAmount: this.amount };
  }
}
