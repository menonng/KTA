// Alley kit: the core's kit records (kta_core::props K_POLE .. K_ROOFROOM, ids 64 and up) of the
// streamed prop cells turned into instances of the part types, and the overhead cables near the
// camera drawn as sagging tubes (wires.ts) while the one-pixel lines take over further out.
//
// The core decides where everything stands (off the roads, the doors and the stair openings, on
// the collision grid); here only the look is chosen: which parts, colours, the shift that centres
// a row of pots or a stack of crates on its record.

import { T } from './parts';
import { STRIDE, type KitLayer } from './layer';
import type { WireTubes } from './wires';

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
} as const;

/** Is this core model id one of the kit's records? */
export const isKit = (m: number) => m >= 64 && m < 96;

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

const frac = (x: number) => x - Math.floor(x);
const bits = (from: number, n: number) => (n <= 0 ? 0 : ((1 << n) - 1) << (from - 1));

type Out = Map<number, number[]>;
function put(o: Out, t: number, x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, parts: number, r: number, g: number, b: number, lo: number, pitch = 0, roll = 0) {
  let a = o.get(t);
  if (!a) o.set(t, (a = []));
  a.push(x, y, z, yaw, pitch, roll, sx, sy, sz, parts, r, g, b, lo);
}
/** Shift a ground record along its local x (rows centred on the record). */
function shift(x: number, z: number, yaw: number, dx: number): [number, number] {
  return [x + Math.cos(yaw) * dx, z - Math.sin(yaw) * dx];
}

export class AlleyKit {
  private cells = new Map<string, Out>();
  private spans = new Map<string, Float32Array>();
  private dirty = false;
  private timer = 0;
  private ver = 0;

  /**
   * `density`: share of the wall clutter shown (the core's rank below it; the same cut makes the
   * shown ones solid). `low`: poles and rooftop items only.
   */
  constructor(private layer: KitLayer, private wires: WireTubes | null, private density: number, private low: boolean) {}

  /** A prop cell came in: its kit records (8 floats each: id, x, y, z, yaw, s0, s1, s2). */
  load(key: string, recs: Float32Array | number[]) {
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
    this.ver++;
    this.dirty = true;
  }
  drop(key: string) {
    if (this.cells.delete(key)) this.dirty = true;
    if (this.spans.delete(key)) this.ver++;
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
      put(o, T.POLE, x, y, z, yw, 0, 0, 0, parts, g, g, g * 0.98, 0);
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
        put(o, T.CLUTTER, x, y, z, yaw, 0, 0, 0, 1 << 23, 1, 1, 1, Math.max(0, Math.min(2, Math.round(s0))));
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

  private assemble() {
    const types = this.low ? [T.POLE, T.TANK, T.TOWER] : [T.POLE, T.TANK, T.TOWER, T.CORNER, T.CLUTTER, T.BIKE];
    for (const t of types) {
      let n = 0;
      for (const o of this.cells.values()) n += o.get(t)?.length ?? 0;
      const out = new Float32Array(n);
      let k = 0;
      for (const o of this.cells.values()) {
        const a = o.get(t);
        if (!a) continue;
        out.set(a, k);
        k += a.length;
      }
      this.layer.set(t, out, n / STRIDE);
    }
    this.dirty = false;
  }

  /** Records per family (debug). */
  stats() {
    let spans = 0;
    for (const s of this.spans.values()) spans += s.length / 7;
    return { cells: this.cells.size, spans };
  }
}
