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

export class AlleyBikes {
  /** Placed by this module and still standing where they were put. */
  private mine: { c: CarInst; key: string }[] = [];
  private keys = new Set<string>();
  private at = [Infinity, Infinity];
  stats = { placed: 0, removed: 0, tried: 0 };

  constructor(private game: Game, private cars: ParkedLayer) {}

  update(px: number, pz: number) {
    if (Math.hypot(px - this.at[0], pz - this.at[1]) < 25) return;
    this.at = [px, pz];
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
    for (let i = 0; i < a.length; ) {
      const w = a[i + 1], n = a[i + 2];
      const pts = a.slice(i + 3, i + 3 + n * 2);
      i += 3 + n * 2;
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
