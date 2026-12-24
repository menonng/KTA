// Where people stand together on the street, by place, hour and weather: a ring round a street
// singer, a queue at a food cart, people waiting for somebody at a station exit. One table (PLACES);
// a street gets such company by a line in it. Laid out as places for one each and handed to the
// core's crowd (crates/kta-core/src/sim/gather.rs), whose pedestrians walk up, stay and go on;
// what they do meanwhile is picked in sim/streetlife.ts. The singer and the vendor are game-driven
// walkers, their things render/streetstage.ts.
//
// New places: `cargo run --release -p kta-core --example walkways -- <tiles> seoul <x> <z> <half>`
// draws the free ground round a point (a company belongs off the walkways' bands).
import type { Game } from '../wasm/kta_wasm';
import type { People, Walker } from '../render/humans';
import { feelsLike, type Air } from './climate';

export const LISTEN = 1, QUEUE = 2, WAIT = 3;

interface Place {
  id: string;
  kind: 'busk' | 'queue' | 'wait';
  x: number;
  z: number;
  /** Which way the singer or the vendor faces; for `wait`, where they mostly look. */
  yaw: number;
  /** Radius of the ground it takes up (m); passers-by keep out of it. */
  r: number;
  /** People at most, and the share of them by the hour (points between are joined). */
  n: number;
  hours: [number, number][];
  /** `busk`: who sings (a crowd body, else the first there is). `queue`: which way it runs. */
  who?: string;
  line?: number;
}

const EVENING: [number, number][] = [[13, 0], [14, 0.3], [17, 0.45], [19, 1], [21.8, 1], [22, 0]];
export const PLACES: Place[] = [
  // 걷고싶은거리: beside the lane on the wide part, and at the square's east end (evenings only).
  { id: 'busk-walk', kind: 'busk', x: -139, z: 177, yaw: 0.8, r: 3.1, n: 13, hours: EVENING, who: 'm_fringe' },
  { id: 'busk-square', kind: 'busk', x: -57.5, z: 127.8, yaw: 1.95, r: 4, n: 17, hours: [[17.5, 0], [18.5, 0.6], [20, 1], [21.8, 0.9], [22, 0]], who: 'f_long' },
  { id: 'cart-walk', kind: 'queue', x: -121.5, z: 159, yaw: -0.77, line: -0.77, r: 0, n: 6, hours: [[11, 0], [12, 0.6], [15, 0.4], [18, 0.8], [21, 1], [23.5, 0.5], [24, 0]] },
  // Exit 9 of 홍대입구: the usual place to meet.
  { id: 'exit9', kind: 'wait', x: -213.5, z: 145, yaw: -1.9, r: 3.6, n: 8, hours: [[0, 0.4], [1, 0], [8, 0.1], [11, 0.4], [14, 0.6], [18, 1], [21, 0.9], [24, 0.4]] },
  { id: 'exit9-lane', kind: 'wait', x: -198, z: 168.5, yaw: -2.4, r: 3, n: 5, hours: [[0, 0.3], [1, 0], [11, 0.3], [18, 1], [21, 0.8], [24, 0.3]] },
];

/** The rope of a queue starts this far before the vendor; people stand this far apart in it. */
const HEAD = 1.35, STEP = 0.78;
/** The singer stands back from the middle of their ground, the ring before them. */
const BACK = 1.5;
const REACH = 240;

const share = (h: [number, number][], hour: number) => {
  let k = 0;
  for (let i = 0; i + 1 < h.length; i++) {
    const [a, u] = h[i], [b, v] = h[i + 1];
    if (hour >= a && hour <= b) k = u + ((v - u) * (hour - a)) / Math.max(1e-3, b - a);
  }
  return k;
};
const hash = (a: number, b: number) => {
  let h = Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

type Spot = [x: number, z: number, yaw: number, ex: number, ez: number];

/** Everybody's place, the ones taken first at the front. */
function layout(p: Place, seed: number): Spot[] {
  const out: Spot[] = [];
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
  if (p.kind === 'busk') {
    const sx = p.x - s * BACK, sz = p.z - c * BACK;
    // Two loose rows, the middle of the front one first, a gap here and there.
    let k = 0;
    for (const [rad, wide] of [[p.r * 0.85 + 0.9, 0.95], [p.r * 0.85 + 1.75, 0.8]] as const) {
      const m = Math.floor((wide * 2 * rad) / 0.82);
      for (let i = 0; i <= m; i++) {
        const o = ((i + 1) >> 1) * (i & 1 ? 1 : -1);
        k++;
        if (hash(seed, k) < 0.14) continue;
        const a = p.yaw + (o * 0.82) / rad + (hash(seed, k + 50) - 0.5) * (0.12 / rad), r = rad + (hash(seed, k + 90) - 0.5) * 0.3;
        const at = (q: number): [number, number] => [sx + Math.sin(a) * q, sz + Math.cos(a) * q];
        out.push([...at(r), a + Math.PI + (hash(seed, k + 130) - 0.5) * 0.3, ...at(p.r * 0.85 + 2.9)]);
      }
    }
  } else if (p.kind === 'queue') {
    // Before the cart, then along `line` from it; each steps in from the side.
    const lx = Math.sin(p.line!), lz = Math.cos(p.line!);
    for (let i = 0; i < p.n; i++) {
      const d = HEAD + i * STEP, w = (hash(seed, i) - 0.5) * 0.14;
      const x = p.x + lx * d + lz * w, z = p.z + lz * d - lx * w;
      out.push([x, z, p.line! + Math.PI + (hash(seed, i + 40) - 0.5) * 0.25, x + lz * 0.85, z - lx * 0.85]);
    }
    return out;
  } else {
    // Scattered, nobody close to a stranger; most look towards the exit.
    for (let k = 0; k < 200 && out.length < p.n; k++) {
      const a = hash(seed, k) * Math.PI * 2, r = Math.sqrt(hash(seed, k + 300)) * p.r;
      const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      if (out.some((o) => Math.hypot(o[0] - x, o[1] - z) < 1.35)) continue;
      const y = p.yaw + (hash(seed, k + 600) - 0.5) * 3.2;
      out.push([x, z, y, x + Math.sin(y) * 0.7, z + Math.cos(y) * 0.7]);
    }
  }
  return out;
}

export interface Stage {
  id: string;
  kind: 'busk' | 'queue';
  x: number;
  z: number;
  y: number;
  yaw: number;
  /** Something is on (the singer is here, the cart is open). */
  on: boolean;
  /** Singing now (between songs: false), and seconds since the song began. */
  singing: boolean;
  t: number;
}

export interface GatherDeps {
  game: Game;
  people: People;
  air(): Air;
  hour(): number;
}

/** A song and the pause after it (s); the applause is in the pause's first CLAP seconds. */
const SONG = 185, PAUSE = 34, CLAP = 7;

export class Gather {
  private t = 0;
  private clock = 40;
  private last = '';
  private spots = new Map<string, Spot[]>();
  private cast = new Map<string, Walker>();
  readonly stages: Stage[];
  /** What pedestrian i stands there for (LISTEN, QUEUE, WAIT; 0: nothing) and its stage. */
  readonly kindOf: Uint8Array;
  private stageOf: Int8Array;
  private setIds: string[] = [];

  constructor(private d: GatherDeps) {
    this.kindOf = new Uint8Array(d.people.count);
    this.stageOf = new Int8Array(d.people.count).fill(-1);
    this.stages = PLACES.filter((p) => p.kind !== 'wait').map((p) => {
      const b = p.kind === 'busk' ? BACK : 0;
      return { id: p.id, kind: p.kind as 'busk' | 'queue', x: p.x - Math.sin(p.yaw) * b, z: p.z - Math.cos(p.yaw) * b, y: 0, yaw: p.yaw, on: false, singing: false, t: 0 };
    });
  }

  /** The places that are on now and how many people each wants. */
  private want(px: number, pz: number) {
    const a = this.d.air(), feel = feelsLike(a), hour = this.d.hour();
    // Rain and snow end it; the cold thins it out.
    const wx = a.rate > 0.1 ? 0 : feel < -6 ? 0.25 : feel < 0 ? 0.6 : 1;
    return PLACES.filter((p) => Math.hypot(p.x - px, p.z - pz) < REACH).map((p) => ({ p, k: share(p.hours, hour) * (p.kind === 'wait' && a.rate > 0.1 ? 0.3 : wx) }));
  }

  /** Every frame, after the core's step. */
  update(dt: number, px: number, pz: number) {
    const { game } = this.d;
    this.clock += dt;
    for (const [i, s] of this.stages.entries()) {
      const u = (this.clock + i * 71) % (SONG + PAUSE);
      s.singing = s.on && s.kind === 'busk' && u < SONG;
      s.t = u;
    }
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.4;
    const g = game.crowd_gathered();
    this.kindOf.fill(0);
    for (let i = 0; i + 3 < g.length; i += 4) {
      this.kindOf[g[i]] = g[i + 1];
      this.stageOf[g[i]] = this.stages.findIndex((s) => s.id === this.setIds[g[i + 3]]);
    }
    const now = this.want(px, pz);
    const key = now.map((w) => `${w.p.id}:${Math.round(w.k * w.p.n)}`).join();
    if (key === this.last) return;
    this.last = key;
    const out: number[] = [], circles: number[] = [];
    this.setIds = now.map((w) => w.p.id);
    for (const [set, { p, k }] of now.entries()) {
      const s = this.stages.find((q) => q.id === p.id);
      if (s) {
        s.on = k > 0.02;
        s.y = game.ground_y(s.x, s.z);
      }
      if (k <= 0.02) continue;
      let l = this.spots.get(p.id);
      if (!l) {
        // (not where something solid stands)
        const free = (x: number, z: number) => {
          const q = game.resolve_circle(x, z, 0.3);
          return Math.hypot(q[0] - Math.fround(x), q[1] - Math.fround(z)) < 0.01;
        };
        l = layout(p, PLACES.indexOf(p) + 1);
        const bad = l.findIndex((o) => !free(o[0], o[1]));
        l = p.kind === 'queue' && bad >= 0 ? l.slice(0, bad) : l.filter((o) => free(o[0], o[1]) && free(o[3], o[4]));
        this.spots.set(p.id, l);
      }
      const kind = p.kind === 'busk' ? LISTEN : p.kind === 'queue' ? QUEUE : WAIT;
      const stay = p.kind === 'busk' ? 150 : p.kind === 'queue' ? 26 : 130;
      for (const o of l.slice(0, Math.round(k * p.n))) out.push(...o, set, kind, stay);
      if (p.kind === 'busk') circles.push(p.x, p.z, p.r);
      else if (p.kind === 'queue') for (let i = -1; i < l.length; i += 2) circles.push(p.x + Math.sin(p.line!) * (HEAD + i * STEP), p.z + Math.cos(p.line!) * (HEAD + i * STEP), 0.75);
    }
    game.set_gather(new Float32Array(out), new Float32Array(circles));
  }

  /** For someone at a stage: is it applause time, is there a song. */
  scene(i: number): 'song' | 'clap' | 'pause' | null {
    const s = this.stages[this.stageOf[i]];
    if (this.kindOf[i] !== LISTEN || !s) return null;
    return s.singing ? 'song' : s.t < SONG + CLAP ? 'clap' : 'pause';
  }

  /** The singer and the vendor, while on and near (render/humans.ts draws them). */
  walkers(x: number, y: number, z: number): Walker[] {
    if (y < -2.5) return [];
    const out: Walker[] = [];
    for (const s of this.stages) {
      if (!s.on || Math.hypot(s.x - x, s.z - z) > 130) {
        // (cast again next time: the body meant for the part may be here by then)
        this.cast.delete(s.id);
        continue;
      }
      const p = PLACES.find((q) => q.id === s.id)!;
      let w = this.cast.get(s.id);
      if (!w) {
        const L = this.d.people.crowdLayers;
        const find = (v: string) => L.findIndex((l) => l.kind.variant === v && l.kind.ready);
        const i = [p.who ?? 'f_mid', p.kind === 'busk' ? 'm_young' : 'f_mid'].map(find).find((k) => k >= 0);
        if (i === undefined) continue;
        // (behind the cart, facing the queue)
        const b = p.kind === 'queue' ? 0.35 : 0;
        w = { x: s.x - Math.sin(s.yaw) * b, y: s.y, z: s.z - Math.cos(s.yaw) * b, yaw: s.yaw, v: 0, u: 0, seed: hash(PLACES.indexOf(p), 5), scale: 1, civ: true, kind: i, role: 'busker' };
        this.cast.set(s.id, w);
      }
      if (s.kind === 'busk') {
        const k = Math.min(1, Math.max(0, s.singing ? Math.min(s.t, SONG - s.t) / 0.8 : 0));
        w.upper = { clip: 'sing', u: (s.t / 6) % 1, w: 0.35 + 0.65 * k };
        w.prop = 'mic';
      } else w.upper = { clip: 'wipe', u: (this.clock / 3) % 1, w: 1 };
      out.push(w);
    }
    return out;
  }

  /** Debug: who stands where and what is on. */
  state() {
    const n = [0, 0, 0, 0];
    for (const k of this.kindOf) n[k]++;
    return { listening: n[LISTEN], queueing: n[QUEUE], waiting: n[WAIT], places: Object.fromEntries([...this.spots].map(([k, v]) => [k, v.length])), stages: this.stages, last: this.last };
  }
}
