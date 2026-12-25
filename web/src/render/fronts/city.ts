// The shops of the whole map with a front of their own near the player: every ground-floor shop
// sign of the map gets the stretch of wall under it, and there stand the parts the surveyed streets
// are built of: joinery (joinery.ts), a furnished room for its trade (rooms.ts), papers and words on
// the glass (dress.ts). What it is comes from the sign's trade, its make, colours and layout from
// numbers drawn at its place, so no two neighbours are alike and a shop is always the same one.
//
// The façade shader leaves the ground floor undrawn where a front stands (render/frontmask.ts) and
// paints its own further off. The map's sign, the kit's awnings and what stands before the shop
// (render/frontage.ts) stay. A shop one walks into (play/walkin.ts, stores.ts) takes the place of
// its front. High and ultra; `?nocityfronts`: off.
import * as THREE from 'three';
import type { Game } from '../../wasm/kta_wasm';
import { polySurface, type Climb, type Surface } from '../../play/climb';
import { BLD_HEAD, storeysAt } from '../storey';
import { padOf, terrainOn } from '../terrain';
import { openingsNow, openingsRev } from '../openings';
import { PLAIN, setFrontMask, type Marked } from '../frontmask';
import { bannerStand, plainBay, unit, type Edge, type Solid } from './build';
import { assemble, parts, site, type Cell } from './cell';
import { SURVEYED, inPoly, type Unit } from './data';
import { KINDS, seedOf } from './goods';
import type { SignSheet } from './signs';
import { frontTexture, rng } from './tex';

const CELL = 40, STEP_MS = 1.5;
type XZ = [number, number];

export interface CityShop {
  g: { x: number; z: number; yaw: number; w: number; y: number; h: number };
  cat: string;
  /** The front that stands for it now: middle at the wall, width, clear height (its shutter fits it). */
  front?: { x: number; z: number; w: number; h: number };
}
/** Trade of the sign -> kind of front; several: one of them by the shop's own number. */
const TRADE: Record<string, string[]> = {
  cafe: ['cafe'], dessert: ['cafe', 'bakery'], icecream: ['cafe'], tea: ['cafe'], brunch: ['cafe'], roomcafe: ['cafe'], boardgame: ['cafe', 'books'], bakery: ['bakery'],
  snack: ['snack', 'food', 'food'], tteokbokki: ['snack', 'food'], bar: ['pub'], hof: ['pub'], pocha: ['pub'], izakaya: ['pub'], club: ['stair', 'pub'], livehall: ['stair'], chicken: ['pub', 'food'], liquor: ['pub'],
  hair: ['salon'], nail: ['salon'], massage: ['salon'], tattoo: ['piercing'],
  clothes: ['wear'], vintage: ['wear'], shoes: ['wear'], bag: ['wear'], fabric: ['wear'], costume: ['photo'],
  cosmetics: ['cosmetics'], optician: ['cosmetics'], jewelry: ['cosmetics'], pharmacy: ['pharmacy'],
  mart: ['grocer'], convenience: ['cvs'], cvs: ['cvs'], laundry: ['laundry'],
  books: ['books'], manga: ['books'], stationery: ['stationery', 'books'], record: ['books'], music: ['books'], artshop: ['books'], gift: ['souvenir'], souvenir: ['souvenir'], toy: ['souvenir', 'claw'],
  phone: ['phone'], photobooth: ['photo'], arcade: ['claw'], flower: ['flowers'], tarot: ['tarot'], pet: ['pet'], tools: ['stationery'], lighting: ['souvenir'],
  karaoke: ['stair'], coinkaraoke: ['stair'], pc: ['stair'], billiards: ['stair'], dance: ['stair'], escape: ['stair'], guesthouse: ['stair', 'office'], hotel: ['office'],
};
const FOOD = /restaurant|baekban|korean|gukbap|chinese|western|sushi|mala|food|kitchen|pizza|italian|vietnamese|ramen|japanese|mexican|thai|indian|burger|bbq|noodle/;
const kindOf = (cat: string, k: number) => {
  const l = TRADE[cat] ?? (FOOD.test(cat) ? ['food'] : ['office']);
  return l[Math.floor(k * l.length) % l.length];
};
/** Paints of the joinery by its make. */
const PAINT: Record<string, string[]> = {
  timber: ['#7a4a2b', '#5a3520', '#8f5f38', '#3f4a3a', '#2f3c4a', '#6a2f26', '#a77b4e', '#d9d2c2', '#4a2c1c'],
  steel: ['#1d1e20', '#26282b', '#3a3d40', '#eceae4', '#2c3b34', '#4a3328'],
  alu: ['#c4c8ca', '#e2e4e4', '#55585c', '#8a8e91'],
  bare: ['#2a2b2e', '#cfd2d4', '#6e6256'],
  fold: ['#4a3022', '#222326', '#7a5a3a', '#e4dfd2'],
};

interface Plan { s: CityShop | null; q: Unit; e: Edge; hg: number; depth: number; pts: XZ[]; mark: Marked; bay: [number, number, number]; seed: number; walk: boolean; /** A stretch of plain wall: its building's own number. */ plain?: number }
interface Slot {
  key: string;
  x: number;
  z: number;
  shops: CityShop[];
  state: 'none' | 'building' | 'compiling' | 'in';
  cell?: Cell;
  plans?: Plan[];
  stands?: { x: number; z: number; s: Surface }[];
  /** What of the gaps and solids belongs to which plan. */
  own?: { gaps: number[]; surfs: { x: number; z: number; s: Surface }[] }[];
}
interface Bld { id: number; pts: XZ[]; flag: number[]; road: number[]; ground: number; kind: number }
export interface CityHooks {
  game: Game;
  scene: THREE.Scene;
  climb: Climb;
  gaps(g: number[]): void;
  compile?: (g: THREE.Group) => Promise<unknown> | undefined;
  px: number;
  /** Fronts out to this far (m), the small things in them to this far. */
  reach: number;
  near: number;
  /** Fronts came or went. */
  changed?: () => void;
}

export class CityFronts {
  private slots = new Map<string, Slot>();
  private live = new Set<Slot>();
  private work: Generator<void, void> | null = null;
  private blds = new Map<string, Bld[]>();
  private rev = -1;
  private at: XZ = [Infinity, Infinity];
  private stale = false;
  readonly stats = { cells: 0, fronts: 0, skipped: 0, between: 0, tris: 0, farTris: 0, buildMs: 0, longest: 0, over2: 0, steps: 0, kinds: {} as Record<string, number>, why: {} as Record<string, number> };

  constructor(private d: CityHooks, shops: readonly CityShop[]) {
    for (const s of shops) {
      const cx = Math.floor(s.g.x / CELL), cz = Math.floor(s.g.z / CELL), key = `${cx},${cz}`;
      const q = this.slots.get(key) ?? { key, x: (cx + 0.5) * CELL, z: (cz + 0.5) * CELL, shops: [], state: 'none' as const };
      q.shops.push(s);
      this.slots.set(key, q);
    }
    d.climb.providers.push((x, z) => {
      const out: Surface[] = [];
      for (const q of this.live) if (q.own && Math.abs(q.x - x) < CELL && Math.abs(q.z - z) < CELL) q.stands?.forEach((s) => Math.hypot(s.x - x, s.z - z) < 8 && out.push(s.s)), q.own.forEach((o, i) => {
        if (o.surfs.length && !this.yields(q.plans![i])) for (const s of o.surfs) if (Math.abs(s.x - x) < 8 && Math.abs(s.z - z) < 8) out.push(s.s);
      });
      return out;
    });
  }

  update(cam: { x: number; z: number }) {
    const R = this.d.reach, moved = Math.hypot(cam.x - this.at[0], cam.z - this.at[1]);
    if (openingsRev.n !== this.rev) (this.rev = openingsRev.n), (this.stale = true);
    // (the raster is 256 m wide: painted again once the player is 20 m from its middle)
    if (this.stale || moved > 20) (this.at = [cam.x, cam.z]), this.mark();
    let next: Slot | null = null, best = R;
    const k = Math.ceil((R + CELL) / CELL), cx = Math.floor(cam.x / CELL), cz = Math.floor(cam.z / CELL);
    if (!this.work) for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) {
      const q = this.slots.get(`${cx + a},${cz + b}`);
      if (!q || q.state !== 'none') continue;
      const r = Math.hypot(q.x - cam.x, q.z - cam.z) - CELL * 0.6;
      if (r < best) (best = r), (next = q);
    }
    for (const q of this.live) {
      const r = Math.hypot(q.x - cam.x, q.z - cam.z) - CELL * 0.6;
      q.cell?.near(r < this.d.near);
      if (r > R + 25) this.drop(q);
    }
    if (next) this.work = this.make(next);
    if (!this.work) return;
    const t0 = performance.now();
    let t = t0;
    do {
      if (this.work.next().done) this.work = null;
      const n = performance.now();
      this.stats.steps++;
      this.stats.longest = Math.max(this.stats.longest, n - t);
      if (n - t > 2) this.stats.over2++;
      t = n;
    } while (this.work && t - t0 < STEP_MS);
    this.stats.buildMs += t - t0;
  }

  // ---- which stretch of which wall
  private around(x: number, z: number): Bld[] {
    const g = this.d.game, cs = g.ground_cell_size(), cx = Math.floor(x / cs), cz = Math.floor(z / cs), out: Bld[] = [];
    if (this.blds.size > 64) this.blds.clear();
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const key = `${cx + a},${cz + b}`;
      // (only the cells whose edge is near)
      if ((a < 0 && x - cx * cs > 25) || (a > 0 && (cx + 1) * cs - x > 25) || (b < 0 && z - cz * cs > 25) || (b > 0 && (cz + 1) * cs - z > 25)) continue;
      let l = this.blds.get(key);
      if (!l) {
        l = [];
        const d = g.facade_cell(cx + a, cz + b), rd = g.wall_roads(cx + a, cz + b);
        let w = 0;
        for (let o = 0; o < d.length; ) {
          const n = d[o + 1], q: Bld = { id: d[o], pts: [], flag: [], road: [], ground: storeysAt(d, o).ground, kind: d[o + 4] };
          o += BLD_HEAD;
          for (let i = 0; i < n; i++, o += 3) q.pts.push([d[o], d[o + 1]]), q.flag.push(d[o + 2]), q.road.push(rd[w++] & 7);
          l.push(q);
        }
        this.blds.set(key, l);
      }
      out.push(...l);
    }
    return out;
  }
  /** The wall a sign hangs on: the building, its wall's index, how far along. */
  private wall(s: CityShop, B: readonly Bld[]) {
    const { x, z, yaw } = s.g, sx = Math.sin(yaw), sz = Math.cos(yaw);
    let hit: { b: Bld; k: number; u: number } | null = null, best = 1.1;
    for (const b of B) for (let k = 0; k < b.pts.length; k++) {
      if (b.flag[k] !== 1 || b.kind === 5) continue;
      const [ax, az] = b.pts[k], [bx, bz] = b.pts[(k + 1) % b.pts.length], L = Math.hypot(bx - ax, bz - az);
      if (L < 2.2) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      if (Math.abs(tz * sx - tx * sz) < 0.9) continue;
      const u = (x - ax) * tx + (z - az) * tz, v = Math.abs((x - ax) * tz - (z - az) * tx);
      if (u > -0.3 && u < L + 0.3 && v < best) (best = v), (hit = { b, k, u });
    }
    return hit;
  }

  /** No front there, and why (counted for the check). */
  private no(why: string): null {
    this.stats.why[why] = (this.stats.why[why] ?? 0) + 1;
    return null;
  }
  private plan(s: CityShop, B: readonly Bld[], on: Map<string, { s: CityShop; u: number }[]>): Plan | null {
    const h = this.wall(s, B);
    if (!h) return this.no('no shop wall behind the sign');
    if (SURVEYED.ids.has(h.b.id)) return this.no('surveyed');
    const { b, k } = h, p = b.pts[k], q = b.pts[(k + 1) % b.pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const list = on.get(`${b.id},${k}`)!, i = list.findIndex((e) => e.s === s);
    if (i < 0) return this.no('second sign of one shop');
    const [u0, u1] = this.share(list, i, L, b.road[k]);
    if (u1 - u0 < 1.7) return this.no('narrow');
    const under = s.g.y - s.g.h / 2 - 0.04, hg = Math.min(b.ground - 0.02, Math.max(2.8, Math.min(3.2, under + 0.12))), lid = Math.min(hg - 0.1, Math.max(2.2, under));
    const f = this.place(b, k, u0, u1, lid);
    if (!f) return null;
    const seed = seedOf(s.g.x, s.g.z), r = rng(seed || 7);
    for (let j = 0; j < 3; j++) r();
    const kind = kindOf(s.cat, r()), K = KINDS[kind], j = K.open === 'glass' ? K.make?.[Math.floor(r() * K.make.length)] ?? 'alu' : undefined;
    const paint = j ? PAINT[j] : null;
    return { ...f, s, q: { k: kind, w: u1 - u0, s: 'none', g: [], j, f: paint ? paint[Math.floor(r() * paint.length)] : undefined, lid }, hg, seed, walk: K.open === 'open', mark: { a: f.e.a, b: f.e.b, nx: f.e.nx, nz: f.e.nz, h: hg } };
  }
  /** A shop's share of its wall: half way to its neighbours, or as far as a shop goes (in a lane
   * they are small, and there is wall between them). */
  private share(list: readonly { s: CityShop; u: number }[], i: number, L: number, road: number): XZ {
    const { s, u } = list[i], half = road === 4 ? Math.max(1.7, Math.min(3.1, s.g.w / 2 + 0.5)) : Math.max(2.2, Math.min(4.6, s.g.w / 2 + 1));
    let u0 = Math.max(0.22, i ? (list[i - 1].u + u) / 2 : 0, u - half), u1 = Math.min(L - 0.22, i + 1 < list.length ? (list[i + 1].u + u) / 2 : L, u + half);
    if (!i && u0 < 1.8) u0 = 0.22;
    if (i === list.length - 1 && L - u1 < 1.8) u1 = L - 0.22;
    return [u0, u1];
  }
  /** What fills a shop wall between its signed shops: a front without a board, a stair door, a
   * shutter or plain wall; more of the last in the lanes. */
  private between(b: Bld, k: number, u0: number, u1: number): Plan | null {
    const hg = Math.min(b.ground - 0.02, 3.2), lid = Math.min(hg - 0.1, 2.75), f = this.place(b, k, u0, u1, lid);
    if (!f) return null;
    const seed = seedOf(f.bay[0], f.bay[1]), r = rng(seed || 7), lane = b.road[k] === 4, W = u1 - u0;
    for (let j = 0; j < 3; j++) r();
    const t = r(), mark = { a: f.e.a, b: f.e.b, nx: f.e.nx, nz: f.e.nz, h: hg };
    const kind = W < 1.7 ? 'wall' : t < (lane ? 0.44 : 0.18) ? 'wall' : t < (lane ? 0.6 : 0.26) ? 'door' : t < (lane ? 0.74 : 0.36) ? 'shutter' : t < (lane ? 0.84 : 0.52) ? 'stair' : 'glass';
    if (kind !== 'glass' && kind !== 'stair') return { ...f, s: null, q: { k: kind, w: W, lid }, hg, seed, walk: false, mark, plain: seedOf(b.pts[0][0], b.pts[0][1]) };
    const k2 = kind === 'stair' ? 'stair' : ['office', 'office', 'cafe', 'food', 'books', 'wear', 'salon'][Math.floor(r() * 7)], K = KINDS[k2], j = K.open === 'glass' ? K.make?.[Math.floor(r() * K.make.length)] ?? 'alu' : undefined;
    return { ...f, s: null, q: { k: k2, w: W, s: 'none', g: [], j, f: j ? PAINT[j][Math.floor(r() * PAINT[j].length)] : undefined, lid }, hg, seed, walk: false, mark };
  }
  /** The stretch u0..u1 of a wall as a frame for a front: its ends, depth behind, the land along it. */
  private place(b: Bld, k: number, u0: number, u1: number, lid: number): Pick<Plan, 'e' | 'depth' | 'pts' | 'bay'> | null {
    const P = b.pts, [p, q] = [P[k], P[(k + 1) % P.length]], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const t: XZ = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], at = (u: number): XZ => [p[0] + t[0] * u, p[1] + t[1] * u];
    let A = at(u0), C = at(u1);
    const mid = at((u0 + u1) / 2);
    let nx = t[1], nz = -t[0];
    if (inPoly(P, mid[0] + nx * 0.4, mid[1] + nz * 0.4)) (nx = -nx), (nz = -nz);
    // the frame runs along (nz, -nx)
    if ((C[0] - A[0]) * nz - (C[1] - A[1]) * nx < 0) [A, C] = [C, A];
    // the room is as deep as the building lets it
    let depth = 0;
    for (let d = 0.5; d <= 3.5; d += 0.25) {
      if (![A, mid, C].every((c, j) => inPoly(P, c[0] - nx * d + (mid[0] - c[0]) * (j === 1 ? 0 : 0.06), c[1] - nz * d + (mid[1] - c[1]) * (j === 1 ? 0 : 0.06)))) break;
      depth = d;
    }
    if (depth < 1.2) return this.no('shallow building');
    // the land along it against the building's foot
    const pad = terrainOn() ? padOf(P.flat()) : 0, w = site(parts(), pad, null as unknown as SignSheet, [], [], this.world);
    const G = [A, mid, C].map((c) => w.ground(c[0] + nx * 0.4, c[1] + nz * 0.4)), y = Math.max(G[1] + 0.03, 0.05);
    if (Math.max(...G) - Math.min(...G) > 0.5 || Math.max(...G) > y + 0.3 || Math.min(...G) < -1.4) return this.no('sloping street');
    if (lid - y < 1.9) return this.no('low');
    return { e: { a: A, b: C, nx, nz, len: u1 - u0 }, depth, pts: P, bay: [mid[0], mid[1], (u1 - u0) / 2] };
  }
  private world = {
    pave: (x: number, z: number) => this.d.game.ground_y(x, z),
    free: (x: number, z: number, r: number) => this.d.game.contact_at(x, z, r)[0] === 0,
  };

  private *make(q: Slot): Generator<void, void> {
    q.state = 'building';
    this.live.add(q);
    const T = frontTexture(this.d.px);
    yield* T.steps();
    const B = this.around(q.x, q.z);
    yield;
    // every sign on the walls of these buildings, in order along each, one a shop
    const on = new Map<string, { s: CityShop; u: number }[]>(), cx = Math.floor(q.x / CELL), cz = Math.floor(q.z / CELL);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      for (const s of this.slots.get(`${cx + a},${cz + b}`)?.shops ?? []) {
        const h = this.wall(s, B);
        if (!h) continue;
        const key = `${h.b.id},${h.k}`, l = on.get(key) ?? [];
        l.push({ s, u: h.u });
        on.set(key, l);
      }
      yield;
    }
    for (const [key, l] of on) {
      l.sort((a, b) => a.u - b.u || b.s.g.w - a.s.g.w);
      on.set(key, l.filter((e, i) => !l.some((o, j) => j !== i && Math.abs(o.u - e.u) < 1.7 && (o.s.g.w > e.s.g.w || (o.s.g.w === e.s.g.w && j < i)))));
    }
    const P = parts(), plans: Plan[] = [], own: NonNullable<Slot['own']> = [], all: Plan[] = [];
    for (const s of q.shops) {
      const p = this.plan(s, B, on);
      if (p) all.push(p);
      else this.stats.skipped++;
    }
    yield;
    // the rest of the shop walls, cut into stretches; each is the cell's its middle is in
    for (const b of B) if (b.kind !== 5 && !SURVEYED.ids.has(b.id)) for (let k = 0; k < b.pts.length; k++) {
      if (b.flag[k] !== 1) continue;
      const [ax, az] = b.pts[k], [bx, bz] = b.pts[(k + 1) % b.pts.length], L = Math.hypot(bx - ax, bz - az);
      if (L < 2.2) continue;
      const list = on.get(`${b.id},${k}`) ?? [];
      let from = 0.22;
      for (let i = 0; i <= list.length; i++) {
        const [s0, s1] = i < list.length ? this.share(list, i, L, b.road[k]) : [L - 0.22, L];
        const len = s0 - from, n = Math.max(1, Math.round(len / 3.6));
        if (len > 0.9) for (let j = 0; j < n; j++) {
          const u0 = from + (len * j) / n, u1 = from + (len * (j + 1)) / n, m = (u0 + u1) / 2 / L;
          if (Math.floor((ax + (bx - ax) * m) / CELL) !== cx || Math.floor((az + (bz - az) * m) / CELL) !== cz) continue;
          const p = this.between(b, k, u0, u1);
          // (two outlines may share a wall: the first keeps it)
          if (p && !all.some((o) => { const dx = o.bay[0] - p.bay[0], dz = o.bay[1] - p.bay[1]; return p.e.nx * o.e.nx + p.e.nz * o.e.nz > 0.9 && Math.abs(dx * p.e.nx + dz * p.e.nz) < 0.4 && Math.abs(dx * p.e.nz - dz * p.e.nx) < p.bay[2] + o.bay[2] - 0.05; })) all.push(p), this.stats.between++;
        }
        from = Math.max(from, s1);
      }
      yield;
    }
    for (const p of all) {
      const pad = terrainOn() ? padOf(p.pts.flat()) : 0, gaps: number[] = [], solids: Solid[] = [];
      const S = site(P, pad, null as unknown as SignSheet, gaps, solids, this.world);
      for (const m of Object.values(P)) m.bay = p.bay;
      if (p.plain !== undefined) plainBay(S, p.e, p.q.k, p.hg, p.q.lid!, p.plain, rng(p.seed || 3));
      else yield* unit(S, p.e, { w: p.e.len, h: p.hg, body: ['stone', '#b9b5ad'], u: [] }, p.q, 0, p.e.len, p.hg, p.depth, rng(p.seed || 3));
      plans.push(p);
      own.push({
        gaps: p.walk ? gaps : [],
        surfs: p.walk ? solids.map((o) => ({ x: o.pts[0], z: o.pts[1], s: polySurface('prop', new Float32Array(o.pts), o.top, { solid: o.tall ? 3 : 1.2, tag: -62, level: o.top + pad, stand: !o.tall }) })) : [],
      });
      this.stats.kinds[p.q.k] = (this.stats.kinds[p.q.k] ?? 0) + 1;
      yield;
    }
    const stands = yield* this.stands(q, B, P);
    if (!plans.length && !stands.length) {
      (q.state = 'in'), (q.plans = []), (q.own = []);
      return;
    }
    q.cell = yield* assemble(P, null, T.tex, 'surface:cityfronts', { gaps: [], solids: [], x: q.x, z: q.z }, true);
    q.plans = plans;
    q.own = own;
    q.stands = stands;
    q.state = 'compiling';
    void Promise.resolve(this.d.compile?.(q.cell.group)).catch(() => undefined).then(() => {
      if (q.state !== 'compiling') return;
      q.state = 'in';
      this.d.scene.add(q.cell!.group);
      for (const p of q.plans!) if (p.s) p.s.front = { x: p.bay[0] + p.e.nx * 0.07, z: p.bay[1] + p.e.nz * 0.07, w: p.e.len - 0.2, h: p.q.lid! };
      this.stale = true;
      this.d.changed?.();
    });
  }
  /** Banner stands: before some of the long walls without shops on the main roads, where the
   * pavement leaves room to pass. */
  private *stands(q: Slot, B: readonly Bld[], P: ReturnType<typeof parts>): Generator<void, { x: number; z: number; s: Surface }[]> {
    const out: { x: number; z: number; s: Surface }[] = [], free = this.world.free;
    for (const m of Object.values(P)) m.bay = null;
    for (const b of B) for (let k = 0; k < b.pts.length; k++) {
      if (b.flag[k] !== 3 || SURVEYED.ids.has(b.id)) continue;
      const [ax, az] = b.pts[k], [bx, bz] = b.pts[(k + 1) % b.pts.length], L = Math.hypot(bx - ax, bz - az), x = (ax + bx) / 2, z = (az + bz) / 2;
      if (L < 9 || Math.floor(x / CELL) !== Math.floor(q.x / CELL) || Math.floor(z / CELL) !== Math.floor(q.z / CELL)) continue;
      const r = rng(seedOf(x, z) || 11);
      if (r() > 0.14) continue;
      let nx = (bz - az) / L, nz = -(bx - ax) / L;
      if (inPoly(b.pts, x + nx * 0.4, z + nz * 0.4)) (nx = -nx), (nz = -nz);
      const w = Math.min(5.4, L - 2), tx = nz, tz = -nx, at = (u: number, o: number): XZ => [x + tx * u + nx * o, z + tz * u + nz * o];
      // clear all along, and two metres of pavement left before it
      if (![-0.5, -0.25, 0, 0.25, 0.5].every((f) => free(...at(w * f, 0.75), 0.25) && this.d.game.ground_y(...at(w * f, 2.6)) > 0.05)) continue;
      const S = site(P, terrainOn() ? padOf(b.pts.flat()) : 0, null as unknown as SignSheet, [], [], this.world), g = [-w / 2, w / 2].map((u) => S.ground(...at(u, 0.75)));
      if (Math.abs(g[0] - g[1]) > 0.35) continue;
      for (const m of Object.values(P)) m.frame(x, z, nx, nz, 0);
      bannerStand(S, 0, 0.75, Math.min(...g), w, r);
      out.push({ x, z, s: polySurface('prop', new Float32Array([...at(-w / 2, 0.68), ...at(w / 2, 0.68), ...at(w / 2, 0.82), ...at(-w / 2, 0.82)]), 4.3, { solid: 3, tag: -62, level: Math.min(...g) + 4.3, stand: false }) });
      this.stats.kinds.stand = (this.stats.kinds.stand ?? 0) + 1;
      yield;
    }
    return out;
  }
  private drop(q: Slot) {
    if (q.state === 'building') return; // (let it finish)
    for (const p of q.plans ?? []) if (p.s) p.s.front = undefined;
    if (q.plans?.length) this.d.changed?.();
    q.cell?.dispose();
    q.cell = q.plans = q.own = q.stands = undefined;
    q.state = 'none';
    this.live.delete(q);
    this.stale = true;
  }
  /** A room one walks into stands where this front would. */
  private yields(p: Plan) {
    return openingsNow().some((o) => {
      const dx = p.bay[0] - o.x, dz = p.bay[1] - o.z;
      return Math.abs(dx * o.tx + dz * o.tz) < o.hw + p.bay[2] * 0.8 && Math.abs(dx * o.tz - dz * o.tx) < 0.6;
    });
  }
  private mark() {
    this.stale = false;
    PLAIN.list = [];
    PLAIN.rev++;
    const list: Marked[] = [], gaps: number[] = [];
    let fronts = 0, tris = 0, farTris = 0;
    for (const q of this.live) {
      if (q.state !== 'in' || !q.plans) continue;
      q.plans.forEach((p, i) => {
        fronts++;
        if (this.yields(p)) return;
        list.push(p.mark);
        if (p.plain !== undefined) PLAIN.list.push({ x: p.bay[0], z: p.bay[1], nx: p.e.nx, nz: p.e.nz, hw: p.bay[2], door: p.q.k !== 'wall' });
        gaps.push(...q.own![i].gaps);
      });
      if (q.cell) (tris += q.cell.tris.all), (farTris += q.cell.tris.far);
    }
    setFrontMask(this.at[0], this.at[1], list);
    this.d.gaps(gaps);
    Object.assign(this.stats, { cells: this.live.size, fronts, tris, farTris });
  }
  /** The cell at (x, z) built at once, and what stands there (tools/checks/cityfronts.entry.ts). */
  probe(x: number, z: number) {
    const q = this.slots.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`);
    if (!q) return null;
    if (q.state === 'none') for (const g = this.make(q); ; ) {
      const t = performance.now(), end = g.next().done, d = performance.now() - t;
      this.stats.steps++;
      this.stats.longest = Math.max(this.stats.longest, d);
      if (d > 2) this.stats.over2++;
      if (end) break;
    }
    return { plans: q.plans ?? [], tris: q.cell?.tris ?? { all: 0, far: 0 } };
  }
  /** Debug: everything within reach at once. */
  async flush(cam: { x: number; z: number }) {
    const wait = () => new Promise((r) => setTimeout(r, 30));
    for (let i = 0; i < 400; i++) {
      while (this.work && !this.work.next().done);
      this.work = null;
      this.update(cam);
      if (!this.work && ![...this.live].some((q) => q.state !== 'in')) break;
      if (!this.work) await wait();
    }
    this.mark();
    return this.stats;
  }
}
