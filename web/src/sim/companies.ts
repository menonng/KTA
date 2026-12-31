// Where people stand by rule, anywhere on the map (sim/gather.ts's PLACES are the few set by hand):
//
//   stop   at a kerb bus stop: under the shelter, by the pole, along the kerb, looking out for the bus
//   rack   before a shop that puts its goods out, or a counter on the street, facing it
//   door   the shop's own, a moment at the door with folded arms
//   rail   at a railing over a stream or its walks, forearms on it, looking at the water
//
// How many comes from the table by the hour; who stands where is drawn from the place itself, so
// the same stop has the same places every time. The core's pedestrians fill them (sim/gather.rs).
import type { Game } from '../wasm/kta_wasm';
import { RAILINGS } from './railings';

export const STOP = 4, RACK = 5, DOOR = 6, RAIL = 7;
export type CompanyKind = 'stop' | 'rack' | 'door' | 'rail';

/** x, z, facing, and the point it is stepped into from. */
export type Spot = [x: number, z: number, yaw: number, ex: number, ez: number];

export interface Company {
  id: string;
  kind: CompanyKind;
  x: number;
  z: number;
  spots: Spot[];
}

interface Rule {
  /** What they are to the core and to streetlife.ts. */
  code: number;
  /** Places looked at within this far of the player (m). */
  reach: number;
  /** Share of the places taken by the hour (points between are joined), and how long people stay (s). */
  hours: [number, number][];
  stay: number;
  /** Share left in rain or snow, and in hard frost. */
  wet: number;
  frost: number;
}
/**
 * The shares are estimates from street photographs by day and evening (docs/implementation-plan.md,
 * '홍대 거리의 사람들'), not counts by the hour.
 */
export const RULES: Record<CompanyKind, Rule> = {
  stop: { code: STOP, reach: 150, stay: 110, wet: 0.7, frost: 0.8, hours: [[0, 0.1], [1, 0], [5, 0], [6, 0.35], [8, 0.9], [10, 0.5], [16, 0.6], [18, 1], [20, 0.7], [23, 0.35], [24, 0.1]] },
  rack: { code: RACK, reach: 110, stay: 28, wet: 0.35, frost: 0.6, hours: [[10, 0], [11, 0.3], [13, 0.6], [16, 0.75], [19, 1], [21, 0.8], [22.5, 0.2], [23, 0]] },
  door: { code: DOOR, reach: 110, stay: 90, wet: 0.2, frost: 0.5, hours: [[10, 0], [11, 0.5], [15, 0.8], [21, 0.9], [23, 0]] },
  rail: { code: RAIL, reach: 130, stay: 60, wet: 0, frost: 0.25, hours: [[5, 0], [7, 0.3], [12, 0.6], [16, 0.9], [19, 1], [22, 0.5], [24, 0.1]] },
};
/** How many browse before a shop of this trade at most, and how often such a shop has any. */
const BROWSE: Record<string, [n: number, p: number]> = {
  clothes: [3, 0.85], vintage: [3, 0.85], shoes: [2, 0.75], bag: [2, 0.8], cosmetics: [2, 0.6], gift: [3, 0.85],
  stationery: [2, 0.6], books: [2, 0.6], manga: [2, 0.7], phone: [1, 0.4], optician: [1, 0.3], retail: [2, 0.5], flower: [2, 0.6],
  mart: [2, 0.6], photobooth: [3, 0.9], photo: [2, 0.6], arcade: [2, 0.6],
  snack: [4, 0.9], tteokbokki: [4, 0.95], dessert: [3, 0.7], icecream: [3, 0.7], bakery: [2, 0.5], tea: [2, 0.5], cafe: [1, 0.35], burger: [2, 0.4],
  // (reading the menu board)
  restaurant: [2, 0.35], korean: [2, 0.35], bbq: [2, 0.4], ramen: [2, 0.6], japanese: [2, 0.4], izakaya: [2, 0.35], hof: [1, 0.3], pocha: [2, 0.4],
};
const ATTENDED = new Set(['clothes', 'vintage', 'shoes', 'cosmetics', 'gift', 'phone', 'bbq', 'pocha', 'izakaya', 'hof', 'mart', 'hair', 'club', 'bar', 'restaurant', 'korean']);

export const share = (h: [number, number][], hour: number) => {
  let k = 0;
  for (let i = 0; i + 1 < h.length; i++) {
    const [a, u] = h[i], [b, v] = h[i + 1];
    if (hour >= a && hour <= b) k = u + ((v - u) * (hour - a)) / Math.max(1e-3, b - a);
  }
  return k;
};
export const hash = (a: number, b: number) => {
  let h = Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
const keyOf = (x: number, z: number) => (Math.round(x * 10) * 7919 + Math.round(z * 10) * 104729) | 0;

export interface Front {
  x: number;
  z: number;
  yaw: number;
  w: number;
  cat: string;
}

/** Nobody stands where something solid does. */
export const freeAt = (game: Game, x: number, z: number, r = 0.28) => {
  const q = game.resolve_circle(x, z, r);
  return Math.hypot(q[0] - Math.fround(x), q[1] - Math.fround(z)) < 0.01;
};

export class Companies {
  private made = new Map<string, Company>();
  private stops: Float32Array;
  /** Stretches of railing over water: x, z, unit along (x, z), length, the way to the water (x, z). */
  private rails: number[][] = [];
  private railsRead = false;

  constructor(private game: Game, private fronts: () => readonly Front[]) {
    this.stops = game.stops();
  }

  /** The streams come a while after the start; their railings are read then. */
  private readRails() {
    if (this.railsRead) return;
    const pr = this.game.stream_parapets();
    if (!pr.length) return;
    this.railsRead = true;
    for (let i = 0; i < pr.length; i += 2 + pr[i + 1] * 2) {
      for (let j = 0; j + 1 < pr[i + 1]; j++) {
        const [x0, z0, x1, z1] = pr.subarray(i + 2 + j * 2, i + 6 + j * 2), l = Math.hypot(x1 - x0, z1 - z0);
        if (l < 0.5) continue;
        // (which side the ground falls to is asked when somebody is near: `rail`)
        this.rails.push([(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / l, (z1 - z0) / l, l]);
      }
    }
  }

  /** Everywhere people may stand by rule near (px, pz). */
  near(px: number, pz: number): Company[] {
    this.readRails();
    const out: Company[] = [];
    const take = (id: string, kind: CompanyKind, x: number, z: number, make: () => Spot[]) => {
      let c = this.made.get(id);
      if (!c) this.made.set(id, (c = { id, kind, x, z, spots: make() }));
      if (c.spots.length) out.push(c);
    };
    if (this.made.size > 3000) this.made.clear();
    const S = this.stops, close = (x: number, z: number, r: number) => Math.abs(x - px) < r && Math.abs(z - pz) < r && Math.hypot(x - px, z - pz) < r;
    for (let i = 0; i < S.length; i += 4) {
      if (S[i + 3] > 2 || !close(S[i], S[i + 1], RULES.stop.reach)) continue;
      take(`stop${i / 4}`, 'stop', S[i], S[i + 1], () => this.stop(S[i], S[i + 1], S[i + 2], S[i + 3] > 0));
    }
    for (const f of this.fronts()) {
      if (!close(f.x, f.z, RULES.rack.reach)) continue;
      const k = keyOf(f.x, f.z), b = BROWSE[f.cat];
      if (b && hash(k, 1) < b[1]) take(`rack${k}`, 'rack', f.x, f.z, () => this.rack(f, k, b[0]));
      if (ATTENDED.has(f.cat) && hash(k, 2) < 0.22) take(`door${k}`, 'door', f.x, f.z, () => this.door(f, k));
    }
    for (const r of [...this.rails, ...RAILINGS]) {
      if (!close(r[0], r[1], RULES.rail.reach)) continue;
      const k = keyOf(r[0], r[1]);
      if (hash(k, 3) < 0.09 * Math.min(4, r[4] / 2.5)) take(`rail${k}`, 'rail', r[0], r[1], () => this.rail(r, k));
    }
    return out;
  }

  private stop(x: number, z: number, yaw: number, shelter: boolean): Spot[] {
    const k = keyOf(x, z), n = shelter ? 9 : 5, out: Spot[] = [];
    const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)], [ax, az] = [fz, -fx];
    for (let t = 0; t < 60 && out.length < n; t++) {
      // (more to the side the bus comes from: its front door stops there; traffic keeps right)
      const u = (hash(k, t) - 0.42) * (shelter ? 9 : 6), v = shelter ? (hash(k, t + 100) - 0.32) * 1.5 : (hash(k, t + 100) - 0.75) * 1.4;
      const px = x + ax * u + fx * v, pz = z + az * u + fz * v;
      if (out.some((o) => Math.hypot(o[0] - px, o[1] - pz) < 0.85) || !freeAt(this.game, px, pz)) continue;
      const side = hash(k, t + 200) < 0.5 ? 0.9 : 0.1, y = yaw - side + (hash(k, t + 300) - 0.5) * 0.7;
      const e = v > 0 || !shelter ? 0.9 : 1.4;
      out.push([px, pz, y, px + fx * (shelter ? e : -e) * 0.9, pz + fz * (shelter ? e : -e) * 0.9]);
    }
    return out;
  }

  private rack(f: Front, k: number, most: number): Spot[] {
    const n = 1 + Math.floor(hash(k, 4) * most), out: Spot[] = [];
    const [nx, nz] = [Math.sin(f.yaw), Math.cos(f.yaw)], [tx, tz] = [nz, -nx], half = Math.max(0.5, Math.min(3.5, f.w / 2 - 0.4));
    // Side by side, as near to the wall as the stands before it let them.
    const u0 = (hash(k, 5) - 0.5) * 2 * Math.max(0, half - n * 0.35);
    for (let i = 0; i < n; i++) {
      const u = u0 + (i - (n - 1) / 2) * (0.72 + 0.2 * hash(k, i + 10));
      if (Math.abs(u) > half + 0.3) continue;
      for (let v = 0.75; v < 2; v += 0.18) {
        const x = f.x + tx * u + nx * v, z = f.z + tz * u + nz * v;
        if (!freeAt(this.game, x, z, 0.24)) continue;
        out.push([x, z, f.yaw + Math.PI + (hash(k, i + 20) - 0.5) * 0.7, x + nx * 0.7, z + nz * 0.7]);
        break;
      }
    }
    return out.filter((o, i) => out.every((q, j) => j >= i || Math.hypot(q[0] - o[0], q[1] - o[1]) > 0.55));
  }

  private door(f: Front, k: number): Spot[] {
    const [nx, nz] = [Math.sin(f.yaw), Math.cos(f.yaw)], e = hash(k, 6) < 0.5 ? -1 : 1;
    for (const u of [e, -e].map((s) => s * Math.max(0.4, f.w / 2 - 0.55))) {
      const x = f.x + nz * u + nx * 0.55, z = f.z - nx * u + nz * 0.55;
      if (freeAt(this.game, x, z)) return [[x, z, f.yaw + (hash(k, 7) - 0.5) * 1.1, x + nx * 0.8, z + nz * 0.8]];
    }
    return [];
  }

  private rail(r: number[], k: number): Spot[] {
    const [x, z, ax, az, l] = r, g = this.game;
    let s = -az * r[5] + ax * r[6];
    if (r.length < 7) {
      const l0 = g.ground_y(x - az * 1.6, z + ax * 1.6), l1 = g.ground_y(x + az * 1.6, z - ax * 1.6);
      if (Math.abs(l0 - l1) < 0.8) return [];
      s = l0 < l1 ? 1 : -1;
    }
    const [wx, wz] = [-az * s, ax * s], pair = hash(k, 8) < 0.45 && l > 1.2;
    const out: Spot[] = [];
    for (const u of pair ? [-0.38, 0.38] : [(hash(k, 9) - 0.5) * Math.max(0, l - 0.6)]) {
      // (the feet stand 0.42 m before the bar the arms lie on: the 'lean' clip)
      const px = x + ax * u - wx * 0.5, pz = z + az * u - wz * 0.5;
      if (freeAt(g, px, pz, 0.24)) out.push([px, pz, Math.atan2(wx, wz), px - wx * 0.8, pz - wz * 0.8]);
    }
    return out;
  }
}
