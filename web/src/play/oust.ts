// Taking a vehicle from whoever drives it: the protagonist gets a grip on the driver's collar,
// drags them out of the seat and flings them on the ground (play.ts animStep for everything with
// wheels, sim/drivecab.ts for a train's cab). The driver sits as they were drawn at the wheel, is a
// ragdoll from the moment the hands close (play/ragdoll.ts `grip`: the collar follows the hands,
// the rest of the body trails after), and is let go with the swing's speed. They lie, get up and
// run. Whoever else was in it gets out on their own feet by the nearest door.
//
// The hero's part is one designed clip in two heights ('yank' for a car's low seat, 'yankh' for a
// rider or a cab: tools/asset-pipeline/humans/use.mjs), mixed by how high the collar is.
import type { CarInst } from '../render/traffic';
import type { Walker } from '../render/humans';
import type { Victim, Victims } from './victims';

/** Seconds of the clip, and where in it (0..1) the hands close and open again. */
export const YANK = { secs: 1.35, grip: 0.36, let: 0.76 };
/** Collar height the two clips are made for (m above the hero's floor; use.mjs has the same). */
const LOW = 1.02, HIGH = 1.45;
/** Between the hands along the clip, in the hero's frame: [u, side (+ left), rise, ahead]. The same keys as use.mjs `yank`. */
const PATH: [number, number, number, number][] = [
  [0, 0, -0.1, 0.35],
  [0.3, 0, 0, 0.7],
  [0.4, 0, 0, 0.7],
  [0.6, -0.02, 0.14, 0.32],
  [0.8, -0.42, -0.1, 0.44],
  [1, -0.2, -0.25, 0.3],
];

/** Someone being thrown: a victim, or an officer (they get up on their own rules). */
export type Thrown = Walker & {
  held?: boolean;
  st?: string;
  t?: number;
  life?: number;
  stun?: number;
  /** Where the ragdoll's collar is pulled to (play/ragdoll.ts), and the vehicle it passes through meanwhile. */
  grip?: { x: number; y: number; z: number } | null;
  through?: object | null;
};

export interface OustPlan {
  who: Thrown;
  /** The seat now: hip (x, y, z) and heading. */
  seat(): [number, number, number, number];
  /** Where the hero stands to it: feet, and which way he faces. */
  stand(): [number, number, number, number];
  /** Heading they are thrown along. */
  fling(): number;
  /** Speed they are let go with (m/s; default 1.8, on top of the swing's own). */
  speed?: number;
  /** The pose at the wheel. */
  clip: 'drive' | 'ride' | 'cycle' | 'sit';
  through?: object;
}

const ss = (a: number, b: number, x: number) => {
  const q = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return q * q * (3 - 2 * q);
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** How the hero is drawn while at it (People.heroAct). */
export interface OustPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  yank: { u: number; high: number; w: number };
}

export class Oust {
  t = 0;
  gripped = false;
  /** The hero's heading as last drawn. */
  yaw = 0;
  flung = false;

  constructor(private victims: Victims, readonly p: OustPlan) {
    p.who.held = true;
    this.sit();
  }

  /** They sit as they did, until the hands close. */
  private sit() {
    const w = this.p.who, [x, y, z, yaw] = this.p.seat();
    w.x = x;
    w.y = y - 0.5 * w.scale;
    w.z = z;
    w.yaw = yaw;
    w.v = 0;
    w.act = { clip: this.p.clip, u: w.seed % 1, w: 1 };
  }

  /** Before he has reached them: they stay in the seat (the vehicle may still roll). */
  wait() {
    if (!this.gripped) this.sit();
  }

  /** Advance; the hero's pose for this frame. */
  step(dt: number): OustPose {
    this.t += dt;
    const { p } = this, w = p.who;
    const u = Math.min(1, this.t / YANK.secs);
    const [hx, hy, hz, face] = p.stand();
    const fling = p.fling();
    // Turning right (as the clip throws, across to the right) until the throw's way is before him.
    let turn = wrap(fling + 0.75 - face);
    if (turn > 0.35) turn -= 2 * Math.PI;
    const yaw = face + turn * ss(YANK.grip + 0.12, YANK.let + 0.04, u);
    this.yaw = yaw;
    const collar = p.seat()[1] + 0.5 * w.scale - hy;
    const high = Math.min(1, Math.max(0, (collar - LOW) / (HIGH - LOW)));
    if (!this.gripped) this.sit();
    if (!this.gripped && u >= YANK.grip) {
      this.gripped = true;
      w.act = undefined;
      w.through = p.through;
      if (w.st !== undefined) {
        w.st = 'fall';
        w.t = 0;
      } else {
        w.down = true;
        w.stun = 4;
      }
      this.victims.events.push({ k: 'scream', x: w.x, z: w.z });
    }
    if (this.gripped && !this.flung) {
      // The hands along their path (over the collar's real height at first, up as he straightens).
      let i = 1;
      while (i < PATH.length - 1 && u > PATH[i][0]) i++;
      const A = PATH[i - 1], B = PATH[i], k = ss(A[0], B[0], u);
      const at = (n: number) => A[n] + (B[n] - A[n]) * k;
      const c = Math.cos(yaw), s = Math.sin(yaw), side = at(1), ahead = at(3);
      w.grip = { x: hx + side * c + ahead * s, y: hy + Math.max(collar, LOW) + at(2), z: hz - side * s + ahead * c };
      if (u >= YANK.let) this.letGo(fling);
    }
    return { x: hx, y: hy, z: hz, yaw, yank: { u, high, w: Math.min(1, this.t / 0.12) * (1 - ss(0.86, 1, u)) } };
  }

  private letGo(way: number) {
    this.flung = true;
    const w = this.p.who, v = this.p.speed ?? 1.8;
    w.grip = null;
    w.held = false;
    (w.kicks ??= []).push({ x: w.x, y: w.y + 0.9, z: w.z, vx: Math.sin(way) * v, vy: 1.1, vz: Math.cos(way) * v, r: 0.8, all: 0.9 });
    if (w.st !== undefined) {
      w.t = 0;
      w.life = 2 + ((w.seed * 57.1) % 1) * 2.2;
    }
  }

  get done() {
    return this.t >= YANK.secs * 0.92;
  }

  /** Broken off (he was knocked down, arrested, the game starts anew): they are let go as they are. */
  abort() {
    const w = this.p.who;
    w.grip = null;
    w.held = false;
    if (this.flung) return;
    if (!this.gripped) {
      w.act = undefined;
      w.y = this.p.stand()[1];
      if (w.st !== undefined) {
        w.st = 'flee';
        w.t = 0;
      }
    } else if (w.life !== undefined) w.life = 2.5;
    this.flung = true;
  }
}

/** Someone else in it: up from the seat, out by a door at (ox, oz) and away. */
export interface Leaver {
  v: Victim;
  delay: number;
  t: number;
  secs: number;
  from: () => [number, number, number, number];
  /** On the way (down a bus's aisle, inside the door), at the seat's floor. */
  via?: () => [number, number, number];
  to: () => [number, number, number];
  c: CarInst;
}

export function stepLeavers(list: Leaver[], dt: number) {
  for (let i = list.length - 1; i >= 0; i--) {
    const l = list[i], v = l.v;
    l.t += dt;
    const u = Math.min(1, Math.max(0, (l.t - l.delay) / l.secs));
    const [x, y, z, yaw] = l.from(), [ox, oy, oz] = l.to();
    if (!v.held || v.dead) {
      list.splice(i, 1);
      continue;
    }
    const half = l.via?.();
    // (two legs, the second out of the door)
    const [x0, y0, z0, x1, y1, z1, q] = !half ? [x, y - 0.5 * v.scale, z, ox, oy, oz, u] : u < 0.6 ? [x, y - 0.5 * v.scale, z, ...half, u / 0.6] : [...half, ox, oy, oz, (u - 0.6) / 0.4];
    const k = half ? q : ss(0, 1, q), out = Math.atan2(x1 - x0, z1 - z0);
    v.x = x0 + (x1 - x0) * k;
    v.z = z0 + (z1 - z0) * k;
    v.y = y0 + (y1 - y0) * k;
    v.yaw = yaw + wrap(out - yaw) * ss(0, 0.35, u);
    v.v = u > 0.3 && u < 1 ? 1.2 : 0;
    v.act = u < 1 ? { clip: 'sit', u: v.seed % 1, w: 1 - ss(0.25, 0.9, u) } : undefined;
    if (u < 1) continue;
    v.held = false;
    v.act = undefined;
    v.st = 'flee';
    v.t = 0;
    v.v = 2;
    v.tx = l.c.x;
    v.tz = l.c.z;
    list.splice(i, 1);
  }
}
