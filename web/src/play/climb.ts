// Climbing and standing on things: walls, kiosks, parked cars, the roofs of moving cars, buses and
// trucks, low roofs, and the outside stairs and roofs of play/../render/rooftops.ts.
//
// How (the core keeps the player on the pavement; see kta_core::climb):
//   - Surfaces: footprints with a top height. The static ones (building outlines up to 30 m,
//     the prop generator's boxes: parked cars, cabinets, kiosks, shelters) come from the core near
//     the player (`surfaces_near`), refreshed as he moves; vehicles in traffic are added every frame
//     from their pose; other modules add their own (`providers`: the roof stairs, a roof's
//     furniture), which may be sloped (a stair flight) or solid at the player's level.
//   - `floor` is the top the feet stand on. It goes to the core (`set_player_floor`: the drawn
//     height, camera, rounds and the police all follow) and to the jump layer (moves.base: walls up
//     to the feet are passed over, so one walks off an edge, and a taller wall still stops him).
//   - Every frame the highest top under the feet within a step is what he stands on. Walked off
//     an edge he falls (the jump layer's flight, from rest); a flight ending on something higher
//     (a car roof, the next roof) lands on it. Falls hurt by play/durable.ts (from 4 m, fatal past
//     30 m); a long one is taken over in the air by play/tumble.ts (the body goes limp).
//   - Space with a top 0.5-2.6 m above the feet within arm's reach ahead: hauled up onto it (a
//     hand on it and a swing over below 1.5 m, a hang and a pull-up above). The player stays on a
//     moving vehicle he stands on (carried with it each frame like the bus floor, sim/busride.ts).
import { padOf, terrainOn, terrainT } from '../render/terrain';
import type { Game } from '../wasm/kta_wasm.js';
import type { Moves } from './moves';
import { CAR_HALF, type CarInst } from '../render/traffic';
import { bedOf } from '../render/cars';
import { DURABLE, fallDamage } from './durable';

/** Highest ledge (above the feet) the player hauls himself up onto; reach of the hands. */
export const CLIMB_MAX = 2.6;
/** A bus's or truck's roof edge is caught with a jump (its flank gives a foothold on the wheel arch). */
const CLIMB_MAX_CAR = 3.25;
const CLIMB_MIN = 0.5;
/** A top this much above the feet is stepped onto while walking (a kerb, a stair's next tread). */
const STEP = 0.45;
/** Static surfaces are fetched for this radius, again once the player is REFRESH m from the last fetch. */
const FETCH_R = 40;
const REFRESH = 12;
/** Roofs higher than this are not fetched (nobody climbs onto them and nothing lands there). */
const MAX_TOP = 32;
/** Falls: counted from this drop (m); the damage is play/durable.ts's. */
const HURT_FROM = DURABLE.fall.curve[0][0];
/** Body radius against walls the client adds (the roof room, a water tank, the stair's rails). */
const BODY = 0.27;

/** Roof height of each vehicle type (m; the same order as CAR_HALF): standing on its roof. */
export const CAR_TOP = [1.45, 1.5, 1.75, 1.5, 2.05, 3.15, 1.47, 1.65, 1.98, 1.62, 0, 0, 0, 0];

/** The height one stands at on a vehicle: a drop-side truck's load. */
export const carTop = (c: { t: number; route?: number }) => (c.t === 4 && c.route === 1 ? 1.3 : CAR_TOP[c.t]);

export interface Surface {
  kind: 'roof' | 'box' | 'car' | 'stair' | 'prop';
  /** Top height above the pavement (for a sloped one, at its start). */
  top: number;
  /** Outline, x, z pairs (convex or not). */
  pts: Float32Array;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** A moving vehicle stood on is carried with. */
  car?: CarInst;
  /** Sloped (a stair flight): height `top` at u = 0 rising by `rise` over `len` along (ux, uz) from (ox, oz). */
  slope?: { ox: number; oz: number; ux: number; uz: number; len: number; rise: number };
  /** Solid at the player's level from `top - height` up to `top` (the client pushes him out). */
  solid?: number;
  /** While standing on it: kept within its outline but for these edges (index i: pts[i] -> pts[i+1]). */
  rails?: boolean[];
  /** Walls up to this much above the feet are passed while on it (a parapet under a stair's top landing). */
  gate?: number;
  /** A polished floor indoors (render/heroes/walk.ts). */
  shiny?: boolean;
  /** A moving stair: metres a second along `slope`'s u. */
  move?: number;
  /** Who made it (a building's index, a debug label). */
  tag?: number;
  /** Solid, but its top can be stood on (a counter, a ledge: got up onto with Space). */
  stand?: boolean;
  /**
   * On the land's heights (render/terrain.ts): a roof (and what stands on it) is drawn lifted by
   * its building's pad, the player by T under him; the top he stands on is `top + pad - T`.
   */
  pad?: number;
  /**
   * A floor at this height in world y whatever the pavement under it (a shop or lobby floor over a
   * kerb that reaches in under the building): its top is `level - ground(x, z)`.
   */
  level?: number;
}

/** The core's walking-surface height (set by Climb). */
let groundAt: (x: number, z: number) => number = () => 0;

export interface ClimbHooks {
  /** The player is walking about (not driving, riding, in a menu or knocked down). */
  free(): boolean;
  /** Traffic cars (moving): their roofs can be stood on. */
  cars(): readonly CarInst[];
  /** Hurt by a fall (`n` health), or killed by one. */
  hurt(n: number): void;
  kill(): void;
  /** The drawn height jumped by `dy` (sim/busride.ts eases it otherwise). */
  shift(dy: number): void;
  /** One-shot sound / voice events. */
  event(k: string): void;
  /** A long fall that came down here (m): true when taken over (play/tumble.ts throws the body). */
  fall?(drop: number): boolean;
}

const inPoly = (pts: Float32Array, x: number, z: number) => {
  let inside = false;
  const n = pts.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = pts[i * 2], zi = pts[i * 2 + 1], xj = pts[j * 2], zj = pts[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi) inside = !inside;
  }
  return inside;
};

function bounds(s: Surface) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < s.pts.length; i += 2) {
    x0 = Math.min(x0, s.pts[i]);
    x1 = Math.max(x1, s.pts[i]);
    z0 = Math.min(z0, s.pts[i + 1]);
    z1 = Math.max(z1, s.pts[i + 1]);
  }
  s.x0 = x0;
  s.z0 = z0;
  s.x1 = x1;
  s.z1 = z1;
  return s;
}

/** A box surface (centre, yaw as headings grow, half width across, half length along). */
export function boxSurface(kind: Surface['kind'], x: number, z: number, yaw: number, hw: number, hl: number, top: number, extra: Partial<Surface> = {}): Surface {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const pts = new Float32Array(8);
  const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < 4; i++) {
    const [a, b] = k[i];
    // across: (c, -s); along: (s, c)
    pts[i * 2] = x + c * hw * a + s * hl * b;
    pts[i * 2 + 1] = z - s * hw * a + c * hl * b;
  }
  return bounds({ kind, top, pts, x0: 0, z0: 0, x1: 0, z1: 0, ...extra });
}

export function polySurface(kind: Surface['kind'], pts: Float32Array, top: number, extra: Partial<Surface> = {}): Surface {
  return bounds({ kind, top, pts, x0: 0, z0: 0, x1: 0, z1: 0, ...extra });
}

/** Height of surface `s` at (x, z) (its top, or along its slope). */
export function topAt(s: Surface, x: number, z: number) {
  const sl = s.slope;
  if (s.level !== undefined) return s.level - groundAt(x, z);
  // (a flight may be on a building's pad too: 애겸타워's escalators)
  const top = s.pad !== undefined ? s.top + s.pad - terrainT(x, z) : s.top;
  if (!sl) return top;
  const u = Math.max(0, Math.min(sl.len, (x - sl.ox) * sl.ux + (z - sl.oz) * sl.uz));
  return top + (sl.rise * u) / sl.len;
}

const contains = (s: Surface, x: number, z: number) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && inPoly(s.pts, x, z);

/** Half a foot to each side. */
const CRACK = [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]] as const;

type Haul = { t: number; dur: number; from: number; to: number; wall: number; sx: number; sz: number; ex: number; ez: number; hang: boolean; target: Surface };

export class Climb {
  /** Standing height above the pavement (the top under the feet). */
  floor = 0;
  /** What the feet stand on (null: the pavement). */
  on: Surface | null = null;
  /** Other modules' surfaces near (x, z) (render/rooftops.ts). */
  /** Points in the buildings a hand-built one stands in for (x, z, x, z ...): no stairs, huts or lobbies of the old ones. */
  bare: number[] = [];

  isBare(pts: Float32Array): boolean {
    const p = this.bare;
    for (let i = 0; i < p.length; i += 2) if (inPoly(pts, p[i], p[i + 1])) return true;
    return false;
  }

  /** The points out of the campus file's flat list (crates/kta-core/src/campus.rs `parse_flat`). */
  setBare(flat: readonly number[]) {
    let i = 1;
    for (let k = 0; k < (flat[0] ?? 0); k++) i += 2 + flat[i + 1] * 2;
    this.bare = flat.slice(i + 1, i + 1 + (flat[i] ?? 0) * 2);
  }

  readonly providers: ((x: number, z: number) => readonly Surface[])[] = [];
  private stat: Surface[] = [];
  private dyn: Surface[] = [];
  private all: Surface[] = [];
  private fetchedAt = [Infinity, Infinity];
  private last = [NaN, NaN];
  /** Pose of the vehicle stood on, last frame (to carry the player with it). */
  private carPose: { c: CarInst; x: number; z: number; yaw: number } | null = null;
  /** Highest point of the current flight (absolute feet height). */
  private peak = 0;
  private wasAir = false;
  private haul: Haul | null = null;
  /** Parked vehicles' types by rough position (the core's boxes are all 1.4 m high). */
  /** Where a vehicle was parked from the start: the height one stands at on it. */
  private parked = new Map<number, number>();
  /** Debug: the last fall (drop, damage). */
  lastFall: { drop: number; dmg: number } | null = null;
  falls = 0;
  climbs = 0;

  constructor(private game: Game, private moves: Moves, private hooks: ClimbHooks, parked: Float32Array) {
    groundAt = (x, z) => game.ground_y(x, z);
    for (let i = 0; i + 4 < parked.length; i += 5) this.parked.set(Math.round(parked[i] * 2) * 100003 + Math.round(parked[i + 1] * 2), carTop({ t: parked[i + 3], route: parked[i + 3] === 4 ? bedOf(parked[i + 4]) : undefined }));
    moves.onSpace = (px, py, pz, yaw, speed) => this.space(px, py, pz, yaw, speed);
  }

  /** Feet height above the pavement (standing height plus any jump). */
  get feet() {
    return this.floor + Math.max(0, this.moves.lift);
  }

  /** The player is up on something (or hauling himself up): street vehicles under him are not in the way. */
  above(c: CarInst) {
    if (this.haul?.target.car === c || this.on?.car === c) return true;
    return this.feet > (carTop(c) || 1.5) - 0.1 || this.feet < -2;
  }

  /** The roofs fetched from the core near the player (render/rooftops.ts picks from them). */
  roofs() {
    return this.stat.filter((s) => s.kind === 'roof');
  }

  /** Everything that can be stood on near the player this frame. */
  surfaces() {
    return this.all;
  }

  private fetch(x: number, z: number) {
    this.fetchedAt = [x, z];
    const a = this.game.surfaces_near(x, z, FETCH_R, MAX_TOP);
    const out: Surface[] = [];
    for (let i = 0; i < a.length; ) {
      const kind = a[i], tag = a[i + 1], n = a[i + 3];
      let top = a[i + 2];
      const pts = a.slice(i + 4, i + 4 + n * 2);
      i += 4 + n * 2;
      if (kind === 1) {
        // Thin things (poles, rails, a shelter's back wall) are vaulted, not stood on.
        const w = Math.hypot(pts[2] - pts[0], pts[3] - pts[1]), d = Math.hypot(pts[4] - pts[2], pts[5] - pts[3]);
        if (Math.min(w, d) < 0.3 || top < 0.3) continue;
        if (tag === 3) {
          // A parked vehicle: the roof of its own type.
          const cx = (pts[0] + pts[4]) / 2, cz = (pts[1] + pts[5]) / 2;
          const t = this.parked.get(Math.round(cx * 2) * 100003 + Math.round(cz * 2));
          if (t) top = t;
        }
        out.push(polySurface('box', pts, top, { tag }));
      } else if (terrainOn()) {
        // Lifted by the building's pad: the walls of its uphill side are passed up to the most
        // the land rises under the roof (the roof's own walls stand that much over his feet there).
        const pad = padOf(pts);
        let rise = 0;
        for (let k = 0; k < pts.length; k += 2) rise = Math.max(rise, terrainT(pts[k], pts[k + 1]) - pad);
        out.push(polySurface('roof', pts, top, { tag: -1, pad, gate: rise > 0.05 ? rise + 0.1 : undefined }));
      } else out.push(polySurface('roof', pts, top, { tag: -1 }));
    }
    this.stat = out;
  }

  /** The highest top under (x, z) at most `reach` above `feet` (0: the pavement), and what it is. */
  support(x: number, z: number, feet: number, reach = STEP): { top: number; s: Surface | null } {
    // (under the street, or over a well that leads down there, the pavement does not carry him)
    const open = feet + reach < 0 || this.pits.some((p) => p(x, z));
    let best = open ? -Infinity : 0, bs: Surface | null = null;
    const cand = this.cand;
    cand.length = 0;
    for (const s of this.all) {
      if ((s.solid !== undefined && !s.stand) || !contains(s, x, z)) continue;
      const t = topAt(s, x, z);
      if (t > feet + reach) continue;
      cand.push(s);
      if (t > best) {
        best = t;
        bs = s;
      }
    }
    const on = this.on;
    // A stair flight under the feet is followed up and down however fast he goes, until a
    // landing takes over at its end (another flight stacked over it does not).
    if (on?.slope && contains(on, x, z)) {
      const t = topAt(on, x, z);
      if (t >= best - 0.05 || bs?.slope) return { top: t, s: on };
    }
    // Two flights meet at a landing: the one not just come along (up the next, or down the last).
    if (bs?.slope && bs === this.prevSlope)
      for (const s of cand) if (s !== bs && s.slope && topAt(s, x, z) > best - 0.12) return { top: topAt(s, x, z), s };
    // (nothing at all down there: he stays where he is)
    return best === -Infinity ? { top: this.floor, s: this.on } : { top: best, s: bs };
  }
  /** Wells in the ground (play/herowalk.ts). */
  readonly pits: ((x: number, z: number) => boolean)[] = [];
  private cand: Surface[] = [];
  /** The stair flight stood on last (at a landing, the other flight is the way on). */
  private prevSlope: Surface | null = null;

  private reset() {
    if (this.floor !== 0) this.hooks.shift(-this.floor);
    this.floor = 0;
    this.on = null;
    this.haul = null;
    this.carPose = null;
    this.moves.base = 0;
    this.moves.pass = 0;
    this.moves.ext = null;
    if (this.moves.act === 'climb') this.moves.act = 'none';
    this.game.set_player_floor(0);
  }

  /** Move the standing height to `f`, keeping the feet where they are (the jump height takes the difference). */
  private rebase(f: number) {
    const d = f - this.floor;
    if (!d) return;
    this.floor = f;
    this.moves.lift -= d;
    this.hooks.shift(d);
  }

  /** Before the jump layer and the core step: carried by a vehicle, what is under the feet, falls. */
  pre(dt: number, pv: Float32Array) {
    const x = pv[0], z = pv[2];
    const jumped = Number.isNaN(this.last[0]) || Math.hypot(x - this.last[0], z - this.last[1]) > 8;
    this.last = [x, z];
    if (!this.hooks.free() || this.game.underground() || (pv[1] < -1 && this.floor > -0.5)) {
      if (this.floor || this.on || this.haul) this.reset();
      return;
    }
    if (jumped && (this.floor || this.on)) this.reset();
    if (Math.hypot(x - this.fetchedAt[0], z - this.fetchedAt[1]) > REFRESH) this.fetch(x, z);
    // Vehicles near: their roofs this frame.
    this.dyn.length = 0;
    for (const c of this.hooks.cars()) {
      const top = carTop(c);
      if (!top || Math.abs(c.x - x) > 14 || Math.abs(c.z - z) > 14) continue;
      const [hw, hl] = CAR_HALF[c.t];
      this.dyn.push(boxSurface('car', c.x, c.z, c.yaw, hw * 0.92, hl * 0.95, top, { car: c }));
    }
    this.all = this.stat.concat(this.dyn);
    for (const p of this.providers) for (const s of p(x, z)) this.all.push(s);

    if (this.wish) {
      const w = this.wish;
      const sup = Math.hypot(w[0] - x, w[1] - z) < 1.5 ? this.support(x, z, w[2] + 0.5, 0) : null;
      if (sup && sup.top > w[2] - 1) this.settle(x, z, w[2] + 0.5);
      if (!sup || sup.top > w[2] - 1 || --w[3] < 0) this.wish = null;
    }

    // Carried by the vehicle stood on (or being climbed): moved and turned with it since last frame.
    const carried = this.haul?.target.car ?? this.on?.car ?? null;
    if (carried && this.carPose?.c === carried) {
      const cp = this.carPose;
      const dyaw = Math.atan2(Math.sin(carried.yaw - cp.yaw), Math.cos(carried.yaw - cp.yaw));
      if (Math.hypot(carried.x - cp.x, carried.z - cp.z) < 6) {
        // the player's offset from the vehicle, in its frame, then back out in its new pose
        const dx = x - cp.x, dz = z - cp.z, s = Math.sin(dyaw), c = Math.cos(dyaw);
        const nx = carried.x + dx * c + dz * s, nz = carried.z - dx * s + dz * c;
        this.game.place_player(nx, nz, pv[3] + dyaw, pv[4]);
        if (dyaw) this.game.turn_player(dyaw);
        if (this.haul) {
          const h = this.haul;
          for (const k of ['s', 'e'] as const) {
            const ox = h[`${k}x`] - cp.x, oz = h[`${k}z`] - cp.z;
            h[`${k}x`] = carried.x + ox * c + oz * s;
            h[`${k}z`] = carried.z - ox * s + oz * c;
          }
        }
      }
    }
    // A moving stair takes along whoever stands on it.
    const belt = this.on?.move;
    if (belt && this.on!.slope && !this.haul && this.moves.act !== 'air') this.game.place_player(x + this.on!.slope.ux * belt * dt, z + this.on!.slope.uz * belt * dt, pv[3], pv[4]);
    this.carPose = carried ? { c: carried, x: carried.x, z: carried.z, yaw: carried.yaw } : null;

    if (this.haul) {
      this.stepHaul(dt, pv);
      return;
    }
    const m = this.moves;
    const air = m.act === 'air' || m.act === 'vault' || m.act === 'crouch';
    const feet = this.floor + Math.max(0, m.lift);
    let sup = this.support(x, z, feet, air ? 0.05 : STEP);
    // (a crack between two pieces of an indoor floor is stepped over, not fallen through)
    if (!air && this.on?.shiny && sup.top < this.floor - STEP)
      for (const [a, b] of CRACK) {
        const s = this.support(x + a, z + b, feet, STEP);
        if (s.top > this.floor - STEP) { sup = s; break; }
      }
    if (air) {
      if (m.act === 'air') {
        if (!this.wasAir) this.peak = feet;
        this.peak = Math.max(this.peak, feet);
      }
      // Over something else: measure the flight from it (landing on it when the feet get there).
      if (Math.abs(sup.top - this.floor) > 1e-3) this.rebase(sup.top);
      this.on = sup.s;
    } else {
      if (this.wasAir) this.landed();
      if (sup.top < this.floor - STEP) {
        // Off the edge: falling from rest (the way he was going carries on).
        this.rebase(sup.top);
        if (m.act === 'none' || m.act === 'land') {
          m.act = 'air';
          m.vy = 0;
          m.t = 0;
          this.peak = this.floor + m.lift;
          this.wasAir = true;
        }
      } else if (sup.top !== this.floor) {
        // A step up or down (eased in the drawn height, not taken up by the jump height).
        this.floor = sup.top;
        if (m.act === 'roll') m.lift = Math.min(m.lift, 0);
      }
      this.on = sup.s;
    }
    if (this.on?.slope) this.prevSlope = this.on;
    else if (!this.on || this.on.kind !== 'stair') this.prevSlope = null;
    this.wasAir = m.act === 'air';
    m.base = this.floor;
    m.gate = this.on?.gate ?? 0;
    if (m.act !== 'air') m.pass = 0;
    this.game.set_player_floor(this.floor);
  }

  /** After the core step: kept on a railed stair, out of solid things at the player's level. */
  post(pv: Float32Array) {
    if (!this.hooks.free() || this.game.underground()) return;
    let x = pv[0], z = pv[2];
    const ox = x, oz = z;
    const feet = this.feet;
    for (const s of this.all) {
      if (s.solid === undefined || s === this.haul?.target) continue;
      if (x < s.x0 - BODY || x > s.x1 + BODY || z < s.z0 - BODY || z > s.z1 + BODY) continue;
      // (a platform on the land's heights is as high as its pad over the ground right here)
      const top = s.pad !== undefined ? topAt(s, x, z) : s.top;
      if (top <= feet + STEP || top - s.solid > feet + 1.7) continue;
      [x, z] = pushOut(s.pts, x, z, BODY);
    }
    const on = this.on;
    if (on?.rails && !this.haul && this.moves.act !== 'air') [x, z] = keepIn(on.pts, on.rails, x, z, 0.22);
    if (x !== ox || z !== oz) this.game.place_player(x, z, pv[3], pv[4]);
  }

  private landed() {
    const drop = this.peak - this.floor;
    this.peak = this.floor;
    if (drop < HURT_FROM) return;
    this.falls++;
    if (drop >= DURABLE.fall.ragFrom && this.hooks.fall?.(drop)) {
      this.lastFall = { drop, dmg: -1 };
      return;
    }
    const dmg = fallDamage(drop);
    this.lastFall = { drop, dmg };
    if (dmg >= 999) {
      this.hooks.event('landHard');
      this.hooks.kill();
      return;
    }
    this.hooks.hurt(dmg);
  }

  /** The flight so far is forgotten (play/tumble.ts took the fall over and hurts where the body lands). */
  clearFall() {
    this.peak = this.floor;
    this.wasAir = false;
  }

  /** Put at (x, z) by a save or a ride, `y` above the pavement: onto the deck or roof that is there (the core knows its own floors only), once it is known. */
  arrive(x: number, z: number, y: number) {
    this.wish = y > 1.2 || y < -1.2 ? [x, z, y, 90] : null;
  }
  private wish: [number, number, number, number] | null = null;

  /** Stood up again at (x, z) on the top there at most `y` above the pavement (play/tumble.ts: getting up on a roof). */
  settle(x: number, z: number, y: number) {
    const sup = this.support(x, z, y, 0);
    this.floor = sup.top;
    this.on = sup.s;
    this.clearFall();
    this.last = [x, z];
    this.moves.base = this.floor;
    this.game.set_player_floor(this.floor);
  }

  /** Space on foot: a ledge ahead within reach is climbed ('leap' from a roof's edge at a sprint). */
  private space(px: number, _py: number, pz: number, yaw: number, speed: number): boolean | 'leap' {
    if (!this.hooks.free() || this.game.underground()) return this.why('busy');
    const feet = this.floor;
    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    // Up on a roof at a run, its edge ahead: a running leap over the parapet (to the next roof).
    if (this.on?.kind === 'roof' && speed > 3.8) {
      const e = this.support(px + dx * 1.6, pz + dz * 1.6, feet, 0.05);
      if (e.s !== this.on) {
        this.moves.pass = 1.0;
        this.why('leap');
        return 'leap';
      }
    }
    // The nearest top within reach ahead: the first point (0.35-1.1 m out) standing on something
    // 0.5-2.6 m above the feet, with room above it for the body.
    // (furniture one stands against, a counter or a window ledge, from right in front of it)
    for (let d = 0.05; d <= 1.1; d += 0.15) {
      const x = px + dx * (BODY + d), z = pz + dz * (BODY + d);
      let best: Surface | null = null, top = -1;
      for (const s of this.all) {
        if ((s.solid !== undefined && !s.stand) || s.slope || !contains(s, x, z)) continue;
        if (d < 0.3 && !s.stand) continue;
        const t = topAt(s, x, z);
        // (a roof over 5 m has a parapet 0.9 m above it to get over)
        const wall = s.kind === 'roof' && t > 5 ? t + 0.9 : t;
        if (t - feet >= CLIMB_MIN && wall - feet <= (s.kind === 'car' ? CLIMB_MAX_CAR : CLIMB_MAX) && t > top) {
          best = s;
          top = t;
        }
      }
      if (!best) continue;
      // Something higher still right there (a wall over the ledge): not this way.
      if (this.support(x, z, top + 1.6, 0).top > top + 0.05) return this.why('higher');
      // A thin ledge (a wall's coping) at a run is vaulted, not climbed onto.
      const deep = contains(best, x + dx * 0.45, z + dz * 0.45);
      // (the client's own furniture has no core box for the jump layer's vault: stepped onto)
      if (!deep && top - feet <= 1.65 && !best.stand) return this.why('thin');
      // Land 0.45 m in from the edge, or as far as it goes.
      const lx = deep ? x + dx * 0.45 : x, lz = deep ? z + dz * 0.45 : z;
      const y = _py - feet;
      // (the core's walls: nothing taller between him and the ledge at chest and head height)
      const g = this.game;
      if (g.camera_clear(px, y + top + 0.35, pz, lx, y + top + 0.35, lz) < 0.98) return this.why('wall');
      // (over low furniture under a shop's ceiling he goes stooped: no headroom asked)
      if (!best.stand && g.camera_clear(px, y + top + 1.5, pz, lx, y + top + 1.5, lz) < 0.98) return this.why('head');
      const wall = best.kind === 'roof' && top > 5 ? top + 0.9 : top;
      const hang = wall - feet > 1.5;
      this.haul = { t: 0, dur: hang ? 1.15 : 0.6, from: feet, to: top, wall, sx: px, sz: pz, ex: lx, ez: lz, hang, target: best };
      this.moves.act = 'climb';
      this.moves.ext = { lift: 0, tuck: 0, pitch: 0, freeze: 0.2, vx: 0, vz: 0 };
      this.moves.t = 0;
      this.climbs++;
      this.hooks.event(hang ? 'clamber' : 'vault');
      this.why(hang ? 'hang' : 'hop');
      return true;
    }
    return this.why('none');
  }

  /** Debug: why the last Space did what it did. */
  lastSpace = '';
  private why(w: string) {
    this.lastSpace = w;
    return false;
  }

  private stepHaul(dt: number, pv: Float32Array) {
    const h = this.haul!;
    const e = this.moves.ext!;
    h.t += dt;
    const u = Math.min(1, h.t / h.dur);
    const rise = h.wall - h.from;
    // Hands on the edge: up first (a pull-up when hanging, a hop and a hand when low), over it, onto the feet.
    const up = h.hang ? (u < 0.15 ? u * 1.2 : u < 0.7 ? 0.18 + ((u - 0.15) / 0.55) * 0.84 : 1.02) : Math.min(1.04, u * 1.9);
    const over = h.hang ? Math.max(0, (u - 0.55) / 0.45) : Math.max(0, (u - 0.3) / 0.7);
    e.lift = Math.min(rise + 0.04, rise * up + (h.hang && u < 0.15 ? 0.4 * (u / 0.15) : 0));
    e.tuck = h.hang ? (u < 0.55 ? 0.15 + 0.3 * u : 0.6 * (1 - over) + 0.1) : 0.55 * Math.sin(u * Math.PI);
    e.pitch = h.hang ? (u < 0.5 ? -0.08 : 0.35 * Math.sin(over * Math.PI)) : 0.3 * Math.sin(u * Math.PI);
    e.freeze = 0.2;
    // Forward only once the feet are over the edge (the core's wall below the ledge stops him before).
    const left = Math.hypot(h.ex - pv[0], h.ez - pv[2]);
    if (over > 0 && left > 0.02 && e.lift > rise - 0.15) {
      const remain = Math.max(0.05, (1 - over) * h.dur);
      const v = Math.min(4, left / remain);
      e.vx = ((h.ex - pv[0]) / left) * v;
      e.vz = ((h.ez - pv[2]) / left) * v;
    } else e.vx = e.vz = 0;
    if (u >= 1) {
      this.haul = null;
      // Onto the top: it becomes the floor, the feet on it.
      this.moves.lift = e.lift;
      this.rebase(h.to);
      // (over a parapet: the last drop onto the roof is a short fall)
      if (this.moves.lift > 0.1) {
        this.moves.act = 'air';
        this.moves.vy = 0;
      } else {
        this.moves.lift = 0;
        this.moves.act = 'land';
      }
      this.moves.t = 0;
      this.moves.ext = null;
      this.on = h.target;
      this.peak = this.floor;
      this.wasAir = false;
      this.hooks.event('land');
    }
    this.moves.base = this.floor;
    this.game.set_player_floor(this.floor);
  }

  /** Debug: the player put at (x, z) on the highest thing there (a roof, a car, the pavement). */
  put(x: number, z: number) {
    this.reset();
    this.fetch(x, z);
    this.all = this.stat.concat(this.dyn);
    for (const p of this.providers) for (const s of p(x, z)) this.all.push(s);
    this.game.place_player(x, z, 0, 0);
    this.last = [x, z];
    const sup = this.support(x, z, 999, 0);
    this.floor = sup.top;
    this.on = sup.s;
    this.moves.base = this.floor;
    this.game.set_player_floor(this.floor);
    return this.state();
  }

  /** Debug: state for the test scripts. */
  state() {
    return {
      floor: +this.floor.toFixed(3),
      feet: +this.feet.toFixed(3),
      on: this.on ? { kind: this.on.kind, top: +this.on.top.toFixed(2), tag: this.on.tag ?? null, car: this.on.car ? this.on.car.t : null } : null,
      act: this.moves.act,
      lift: +this.moves.lift.toFixed(3),
      haul: this.haul ? { u: +(this.haul.t / this.haul.dur).toFixed(2), to: this.haul.to, hang: this.haul.hang } : null,
      surfaces: this.all.length,
      climbs: this.climbs,
      lastSpace: this.lastSpace,
      falls: this.falls,
      lastFall: this.lastFall,
    };
  }
}

/** Out of polygon `pts` (by the nearest edge) by `r`, if inside or within `r` of it. */
function pushOut(pts: Float32Array, x: number, z: number, r: number): [number, number] {
  const n = pts.length / 2;
  const inside = inPoly(pts, x, z);
  let bd = Infinity, bx = x, bz = z, nx = 0, nz = 0;
  for (let i = 0; i < n; i++) {
    const ax = pts[i * 2], az = pts[i * 2 + 1], cx = pts[((i + 1) % n) * 2], cz = pts[((i + 1) % n) * 2 + 1];
    const ex = cx - ax, ez = cz - az, l2 = ex * ex + ez * ez || 1;
    const u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2));
    const qx = ax + ex * u, qz = az + ez * u;
    const d = Math.hypot(x - qx, z - qz);
    if (d < bd) {
      bd = d;
      bx = qx;
      bz = qz;
      const l = Math.sqrt(l2);
      // outward normal for a polygon of either winding: away from the inside
      nx = ez / l;
      nz = -ex / l;
      if (inPoly(pts, qx + nx * 0.01, qz + nz * 0.01)) (nx = -nx), (nz = -nz);
    }
  }
  if (!inside && bd >= r) return [x, z];
  return [bx + nx * r, bz + nz * r];
}

/** Inside polygon `pts` by `r` from its railed edges (the open ones let him through). */
function keepIn(pts: Float32Array, rails: boolean[], x: number, z: number, r: number): [number, number] {
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    if (!rails[i]) continue;
    const ax = pts[i * 2], az = pts[i * 2 + 1], cx = pts[((i + 1) % n) * 2], cz = pts[((i + 1) % n) * 2 + 1];
    const ex = cx - ax, ez = cz - az, l = Math.hypot(ex, ez) || 1;
    // inward normal
    let nx = -ez / l, nz = ex / l;
    const mx = (ax + cx) / 2, mz = (az + cz) / 2;
    if (!inPoly(pts, mx + nx * 0.01, mz + nz * 0.01)) (nx = -nx), (nz = -nz);
    const along = ((x - ax) * ex + (z - az) * ez) / l;
    if (along < -0.3 || along > l + 0.3) continue;
    const d = (x - ax) * nx + (z - az) * nz;
    if (d < r) {
      x += nx * (r - d);
      z += nz * (r - d);
    }
  }
  return [x, z];
}
