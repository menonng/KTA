// Sitting down (loaded a few seconds in, play/acts.ts): E beside a seat sits the hero on it, facing
// the way the seat faces. Seats: park benches and the benches of pergolas (render/parks.ts), the
// edge of a pavilion's raised floor (정자), the benches of roadside bus shelters and the median
// smart shelters (render/streetkit.ts), low things to perch on (a planter, a low wall, a step:
// play/climb.ts boxes 0.3-0.75 m high) and the stair flight he stands on. While seated the clock
// runs ten times as fast (a short rest passes an hour in about six real minutes) and health comes
// back slowly; any move key, E, Space or a click gets him up.
import type { Game } from '../wasm/kta_wasm.js';
import type { Play } from './play';
import type { Climb, Surface } from './climb';
import type { Parks } from '../render/parks';

export interface SitDeps {
  game: Game;
  play: Play;
  climb: Climb;
  parks: () => Parks | null;
  /** Shelter instances (render/models.ts list): roadside and median (smart). */
  shelters: () => { x: number; y: number; z: number; yaw: number; smart: boolean }[];
  toast: (t: string, ms?: number) => void;
}

/** A place to sit: the hips (world), the way the seat faces, where the feet are (the core's player). */
export interface Seat {
  x: number;
  y: number;
  z: number;
  yaw: number;
  fx: number;
  fz: number;
  what: string;
}

/** Hip height over a seat's top (as the train's seats: render/humans.ts 'sit' at u 0). */
const HIP = 0.07;
/** How far from the hero a seat is taken (m). */
const REACH = 1.6;
/** The clock's pace while seated, once settled. */
const FAST = 10;

/** (lx, lz) in a frame at (x, z) turned by yaw (the models' and parks' convention). */
const at = (x: number, z: number, yaw: number, lx: number, lz: number): [number, number] => {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return [x + c * lx + s * lz, z - s * lx + c * lz];
};

export class Sit {
  seat: Seat | null = null;
  private t = 0;
  private hp0 = 0;
  readonly count = { sat: 0, stood: 0, gameHours: 0 };

  constructor(private d: SitDeps) {}

  /** The nearest seat within reach of the hero, if any. */
  find(pv: ArrayLike<number>): Seat | null {
    const { game } = this.d;
    const px = pv[0], pz = pv[2];
    let best: Seat | null = null, bd = REACH;
    const offer = (x: number, z: number, top: number, yaw: number, what: string, base?: number) => {
      const d = Math.hypot(x - px, z - pz);
      if (d >= bd) return;
      const gy = base ?? game.ground_y(x, z);
      if (Math.abs(gy - pv[1]) > 0.9) return;
      // (not on somebody's lap: sim/seats.ts)
      const taken = game.underground() ? [] : game.crowd_seated();
      for (let k = 0; k + 4 < taken.length; k += 5) if (Math.hypot(taken[k + 1] - x, taken[k + 2] - z) < 0.5) return;
      bd = d;
      const [fx, fz] = [x + Math.sin(yaw) * 0.42, z + Math.cos(yaw) * 0.42];
      best = { x, y: gy + top + HIP, z, yaw, fx, fz, what };
    };
    // a seat line from u0 to u1 along local x at local z `lz` (the spot nearest the hero)
    const line = (x: number, z: number, yaw: number, u0: number, u1: number, lz: number, top: number, what: string, base?: number) => {
      const s = Math.sin(yaw), c = Math.cos(yaw);
      const u = Math.max(u0, Math.min(u1, (px - x) * c - (pz - z) * s));
      const [sx, sz] = at(x, z, yaw, u, lz);
      offer(sx, sz, top, yaw, what, base);
    };
    if (!game.underground()) {
      const parks = this.d.parks();
      if (parks) {
        for (const b of parks.find('BENCH', px, pz, 4)) if (b.d < 4) line(b.x, b.z, b.yaw, -0.62, 0.62, 0.03, 0.455, '벤치');
        for (const p of parks.find('PERGOLA', px, pz, 2))
          if (p.d < 6)
            for (const v of [-1.1, 1.1]) {
              const [bx, bz] = at(p.x, p.z, p.yaw, 0, v);
              line(bx, bz, p.yaw + (v < 0 ? 0 : Math.PI), -0.62, 0.62, 0.03, 0.455, '퍼걸러 벤치');
            }
        for (const p of parks.find('PAVILION', px, pz, 2))
          if (p.d < 6) {
            // the floor's edge nearest the hero (a 4.4 m square), facing out of it
            const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
            const lx = (px - p.x) * c - (pz - p.z) * s, lz = (px - p.x) * s + (pz - p.z) * c;
            // facing local +x is yaw + pi/2, -x yaw - pi/2, +z yaw, -z yaw + pi
            const side = Math.abs(lx) > Math.abs(lz) ? (lx > 0 ? Math.PI / 2 : -Math.PI / 2) : lz > 0 ? 0 : Math.PI;
            const yaw = p.yaw + side;
            const [ex, ez] = at(p.x, p.z, yaw, 0, 2.02);
            line(ex, ez, yaw, -1.8, 1.8, 0, 0.45, '정자 마루');
          }
      }
      for (const sh of this.d.shelters()) {
        if (Math.abs(sh.x - px) > 8 || Math.abs(sh.z - pz) > 8) continue;
        if (sh.smart) for (const bx of [-3.8, 0, 3.8]) line(...at(sh.x, sh.z, sh.yaw, bx, 0), sh.yaw, -1.1, 1.1, -0.85, 0.49, '정류장 의자', sh.y);
        else line(sh.x, sh.z, sh.yaw, -2.1, 0.9, -0.43, 0.485, '정류장 의자', sh.y);
      }
    }
    // low things to perch on: the edge nearest the hero, facing out
    for (const s of this.d.climb.surfaces()) {
      if (s.kind !== 'box' || s.tag === 3 || s.top < 0.3 || s.top > 0.75 || s.solid !== undefined) continue;
      if (px < s.x0 - 1.2 || px > s.x1 + 1.2 || pz < s.z0 - 1.2 || pz > s.z1 + 1.2) continue;
      const e = edge(s, px, pz);
      if (!e || e.d > 1.0) continue;
      // the hips a little in from the edge, the seat facing out along the edge's normal
      offer(e.x - e.nx * 0.16, e.z - e.nz * 0.16, s.top, Math.atan2(e.nx, e.nz), '걸터앉기');
    }
    // the stair flight he stands on: sit on the step, facing down
    const on = this.d.climb.on;
    if (on?.slope && !best) {
      const sl = on.slope;
      const yaw = Math.atan2(-sl.ux, -sl.uz);
      // the hips a step up the flight from the feet
      const u = Math.max(0, Math.min(sl.len, (px - sl.ox) * sl.ux + (pz - sl.oz) * sl.uz + 0.24));
      const top = on.top + (sl.rise * u) / sl.len;
      const x = sl.ox + sl.ux * u, z = sl.oz + sl.uz * u;
      const lat = (px - sl.ox) * -sl.uz + (pz - sl.oz) * sl.ux;
      best = { x: x - sl.uz * lat, y: game.ground_y(px, pz) + top + HIP, z: z + sl.ux * lat, yaw, fx: px, fz: pz, what: '계단' };
    }
    return best;
  }

  /** E: sit on the nearest seat (false: none in reach). */
  sitDown(pv: ArrayLike<number>): boolean {
    const { play, game } = this.d;
    if (this.seat || play.driving || play.riding || play.state !== 'play') return false;
    const s = this.find(pv);
    if (!s) return false;
    this.seat = s;
    this.t = 0;
    this.hp0 = play.hp;
    this.count.sat++;
    game.set_driving(true);
    game.place_player(s.fx, s.fz, s.yaw, 0);
    this.d.toast(`${s.what}에 앉았습니다 · 시간이 빨리 흐릅니다 · 움직이거나 E로 일어나기`, 2600);
    return true;
  }

  stand() {
    const s = this.seat;
    if (!s) return;
    this.seat = null;
    this.count.stood++;
    const { game } = this.d;
    game.set_driving(false);
    const r = game.resolve_circle(s.fx, s.fz, 0.3);
    game.place_player(r[0], r[1], s.yaw, 0);
  }

  /** Each frame (before the core's step): up on a move key, a blow, anything that takes over. */
  update(dt: number, bits: number) {
    const s = this.seat;
    if (!s) return;
    const { play } = this.d;
    this.t += dt;
    if (bits !== 0 || play.driving || play.state !== 'play' || play.stunT > 0 || play.staggerT > 0 || play.hp < this.hp0 - 0.5) {
      this.stand();
      return;
    }
    // resting: health back a little at a time
    play.hp = Math.min(100, play.hp + dt * 1.5);
    this.hp0 = play.hp;
    this.d.game.place_player(s.fx, s.fz, s.yaw, 0);
  }

  /** The clock's pace (eased in over the first two seconds seated). */
  get clockK() {
    return this.seat ? 1 + (FAST - 1) * Math.min(1, Math.max(0, this.t - 0.5) / 1.5) : 1;
  }

  pose(): { x: number; y: number; z: number; yaw: number } | null {
    const s = this.seat;
    return s ? { x: s.x, y: s.y, z: s.z, yaw: s.yaw } : null;
  }

  state() {
    return { seated: !!this.seat, what: this.seat?.what ?? null, t: +this.t.toFixed(2), clockK: +this.clockK.toFixed(2), seat: this.seat ? { x: +this.seat.x.toFixed(2), y: +this.seat.y.toFixed(2), z: +this.seat.z.toFixed(2), yaw: +this.seat.yaw.toFixed(2) } : null, ...this.count };
  }
}

/** The point of a surface's outline nearest (x, z), its distance and the outward normal there. */
function edge(s: Surface, x: number, z: number) {
  const p = s.pts, n = p.length / 2;
  let best: { x: number; z: number; d: number; nx: number; nz: number } | null = null;
  // winding: the outward normal is on the side away from the centroid
  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) {
    cx += p[i * 2] / n;
    cz += p[i * 2 + 1] / n;
  }
  for (let i = 0; i < n; i++) {
    const ax = p[i * 2], az = p[i * 2 + 1], bx = p[((i + 1) % n) * 2], bz = p[((i + 1) % n) * 2 + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    if (l2 < 0.04) continue;
    const u = Math.max(0.1, Math.min(0.9, ((x - ax) * dx + (z - az) * dz) / l2));
    const qx = ax + dx * u, qz = az + dz * u;
    const d = Math.hypot(qx - x, qz - z);
    if (best && d >= best.d) continue;
    const l = Math.sqrt(l2);
    let nx = dz / l, nz = -dx / l;
    if ((qx - cx) * nx + (qz - cz) * nz < 0) [nx, nz] = [-nx, -nz];
    best = { x: qx, z: qz, d, nx, nz };
  }
  return best;
}
