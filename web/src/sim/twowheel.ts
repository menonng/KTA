// Two-wheelers in the back streets: delivery scooters, bicycles and the odd motorbike left
// against the walls of the narrow streets near the player (Mapo's alleys in the street photos
// have one every few houses), taken with F like any parked vehicle (play/play.ts rides them:
// lean, pedals, the scooter's engine). Placed by a hash of the spot so the same street shows the
// same bikes, only near the player (they join the car layer's parked list and leave it when far).
//
// A hard crash on any two-wheeler throws the rider (play.ts `thrown`, `throwOff`): the bike left
// lying on its side, the rider ahead on the road, hurt and down for a moment.
import type { Game } from '../wasm/kta_wasm.js';
import type { CarInst } from '../render/traffic';
import { paintFor } from '../render/cars';

interface ParkedLayer {
  readonly parkedCars: readonly CarInst[];
  addParked(c: CarInst): void;
  takeParked(c: CarInst): void;
}

const T_SCOOTER = 10, T_MOTORBIKE = 11, T_BICYCLE = 12;
/** Narrow streets only (m, the road's full width). */
const ALLEY_W = 7.5;
const STEP = 16;
const NEAR = 90;
const FAR = 150;
const MAX = 12;

const hash = (x: number, z: number) => {
  let h = (Math.imul(Math.round(x) | 0, 73856093) ^ Math.imul(Math.round(z) | 0, 19349663)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/**
 * Two-wheelers another layer draws (render/kit/alley.ts: the delivery scooters in front of the
 * restaurants). Near the player each becomes a real parked scooter here, rideable like the rest;
 * the source hides its own copy meanwhile, and for good once the scooter has been ridden away.
 */
export interface BikeSource {
  /** Scooters within r of (x, z): place, heading (+z of the scooter is its front), body colour, a key. */
  scootersNear(x: number, z: number, r: number): { x: number; z: number; yaw: number; key: string; color: number }[];
  /** The keys of the ones taken away (ridden off, blown up): no longer drawn by the source. */
  setTaken(keys: ReadonlySet<string>): void;
}

export class AlleyBikes {
  private src: BikeSource | null = null;
  private fromSrc = new Map<string, CarInst>();
  private gone = new Set<string>();
  /** Placed by this module and still standing where they were put. */
  private mine: { c: CarInst; key: string }[] = [];
  private keys = new Set<string>();
  private at = [Infinity, Infinity];
  /** Ground where none is left (a layer's own: render/assembly.ts). */
  keepOff: ((x: number, z: number) => boolean)[] = [];
  stats = { placed: 0, removed: 0, tried: 0, sourced: 0 };

  constructor(private game: Game, private cars: ParkedLayer) {}

  /** Take over the scooters another layer draws (see BikeSource). */
  addSource(s: BikeSource) {
    this.src = s;
    this.at = [Infinity, Infinity];
  }

  /** The source's scooters near the player in, far ones back to the source. */
  private sourced(px: number, pz: number) {
    const s = this.src;
    if (!s) return;
    const parked = this.cars.parkedCars;
    // (the source's cell may have gone: then its scooter goes too, as it is drawn there)
    const there = new Set(s.scootersNear(px, pz, FAR).map((q) => q.key));
    for (const [key, c] of this.fromSrc) {
      if (Math.hypot(c.x - px, c.z - pz) > FAR || !there.has(key)) {
        this.cars.takeParked(c);
        this.fromSrc.delete(key);
      }
    }
    for (const q of s.scootersNear(px, pz, NEAR)) {
      if (this.fromSrc.has(q.key) || this.gone.has(q.key) || this.fromSrc.size >= 16) continue;
      if (parked.some((o) => Math.abs(o.x - q.x) < 1.0 && Math.abs(o.z - q.z) < 1.0)) continue;
      const c: CarInst = { t: T_SCOOTER, x: q.x, z: q.z, yaw: q.yaw, color: q.color, seed: hash(q.x * 3.1, q.z * 2.7), elsewhere: true };
      this.cars.addParked(c);
      this.fromSrc.set(q.key, c);
      this.stats.sourced++;
    }
  }

  /** Every frame: a sourced scooter taken off the parked list (ridden off, blown up) is drawn by
   * the car layer from now on and its spot stays empty in the source. */
  private watch() {
    if (!this.fromSrc.size) return;
    const parked = this.cars.parkedCars;
    let changed = false;
    for (const [key, c] of this.fromSrc) {
      if (parked.includes(c)) continue;
      c.elsewhere = false;
      this.gone.add(key);
      this.fromSrc.delete(key);
      changed = true;
    }
    if (changed) this.src?.setTaken(new Set(this.gone));
  }

  update(px: number, pz: number) {
    this.watch();
    if (Math.hypot(px - this.at[0], pz - this.at[1]) < 25) return;
    this.at = [px, pz];
    this.sourced(px, pz);
    // far ones (or ones taken away) out of the list
    const parked = this.cars.parkedCars;
    this.mine = this.mine.filter((m) => {
      const still = parked.includes(m.c);
      const far = Math.hypot(m.c.x - px, m.c.z - pz) > FAR;
      if (still && far) {
        this.cars.takeParked(m.c);
        this.stats.removed++;
      }
      if (!still || far) this.keys.delete(m.key);
      return still && !far;
    });
    if (this.mine.length >= MAX) return;
    const a = this.game.roads_near(px, pz, NEAR);
    const spots: { x: number; z: number; yaw: number; key: string; r: number; d: number }[] = [];
    const wide: [number, number, number, number, number][] = [];
    for (let i = 0; i < a.length; ) {
      // (one carriageway of an avenue is as narrow as an alley: its kind tells)
      const w = (a[i] & 127) < 4 ? Math.max(a[i + 1], ALLEY_W + 0.1) : a[i + 1], n = a[i + 2];
      const pts = a.slice(i + 3, i + 3 + n * 2);
      i += 3 + n * 2;
      // (an alley's line runs on into the middle of the street it meets: not to stand in its lanes)
      if (w > ALLEY_W) for (let k = 0; k + 1 < n; k++) wide.push([pts[k * 2], pts[k * 2 + 1], pts[k * 2 + 2], pts[k * 2 + 3], w / 2 + 0.7]);
      if (w > ALLEY_W || w < 2.5) continue;
      for (let k = 0; k + 1 < n; k++) {
        const ax = pts[k * 2], az = pts[k * 2 + 1], bx = pts[k * 2 + 2], bz = pts[k * 2 + 3];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 4) continue;
        const tx = (bx - ax) / len, tz = (bz - az) / len;
        for (let s = 2; s < len - 2; s += STEP) {
          const cx = ax + tx * s, cz = az + tz * s;
          const r = hash(cx, cz);
          if (r > 0.42) continue;
          const side = r < 0.21 ? 1 : -1;
          const off = w / 2 - 0.5;
          const x = cx - tz * off * side, z = cz + tx * off * side;
          const d = Math.hypot(x - px, z - pz);
          if (d > NEAR || d < 6) continue;
          spots.push({ x, z, yaw: Math.atan2(tx, tz) + (r * 97 % 1 < 0.5 ? 0 : Math.PI) + (r * 31 % 1 - 0.5) * 0.3, key: `${Math.round(x)},${Math.round(z)}`, r, d });
        }
      }
    }
    spots.sort((p, q) => p.d - q.d);
    for (const s of spots) {
      if (this.mine.length >= MAX) break;
      if (this.keys.has(s.key)) continue;
      this.stats.tried++;
      if (this.keepOff.some((f) => f(s.x, s.z))) continue;
      if (
        wide.some(([ax, az, bx, bz, r]) => {
          const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((s.x - ax) * dx + (s.z - az) * dz) / (dx * dx + dz * dz || 1)));
          return Math.hypot(ax + dx * t - s.x, az + dz * t - s.z) < r;
        })
      )
        continue;
      // (not on a path or street a bridge carries: they stand on the ground)
      if (!Number.isNaN(this.game.level_y(s.x, s.z, 8, 7.7))) continue;
      // (nor over a road in a cutting)
      if (!Number.isNaN(this.game.level_y(s.x, s.z, -7, 6.5))) continue;
      const q = this.game.resolve_circle(s.x, s.z, 0.55);
      if (Math.hypot(q[0] - s.x, q[1] - s.z) > 0.02) continue;
      if (parked.some((o) => Math.abs(o.x - s.x) < 2.5 && Math.abs(o.z - s.z) < 2.5)) continue;
      const u = (s.r * 7.13) % 1;
      const t = u < 0.5 ? T_SCOOTER : u < 0.85 ? T_BICYCLE : T_MOTORBIKE;
      const c: CarInst = { t, x: s.x, z: s.z, yaw: s.yaw, color: paintFor(t === T_SCOOTER ? 'scooter' : t === T_BICYCLE ? 'bicycle' : 'motorbike', s.r * 13.7), seed: s.r };
      this.cars.addParked(c);
      this.mine.push({ c, key: s.key });
      this.keys.add(s.key);
      this.stats.placed++;
    }
  }

  /** Debug: two-wheelers parked near (x, z), nearest first. */
  near(x: number, z: number, r = 60) {
    return this.cars.parkedCars
      .map((c, i) => ({ i, t: c.t, x: +c.x.toFixed(2), z: +c.z.toFixed(2), yaw: +c.yaw.toFixed(2), lean: +(c.lean ?? 0).toFixed(2), alley: this.mine.some((m) => m.c === c), dist: Math.hypot(c.x - x, c.z - z) }))
      .filter((q) => q.t >= T_SCOOTER && q.dist < r)
      .sort((a, b) => a.dist - b.dist)
      .map((q) => ({ ...q, dist: Math.round(q.dist * 10) / 10 }));
  }
}
