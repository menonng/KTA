// Bodies heaved by a blast: the car that blows up is thrown up off its wheels, nose first (the
// front lifts more), drops back, bottoms out on its springs and rocks once or twice before it
// settles as a burnt shell, sitting low and a little askew on burst tyres. Cars standing near the
// blast rock on their springs and lean away from it.
//
// Purely visual: the offsets are added to the cars' height, pitch and lean just for drawing
// (apply() before the cars are drawn, restore() after), so driving, collisions and the play
// state never see them. Heave is a free fall above the rest height and a damped spring below it
// (the suspension); pitch and roll are damped springs towards the resting pose.
import type { CarInst } from './traffic';

interface Pose {
  y: number;
  vy: number;
  p: number;
  vp: number;
  r: number;
  vr: number;
  /** Resting pose (burnt shells keep theirs). */
  y0: number;
  p0: number;
  r0: number;
  /** Keep after settling (a burnt shell). */
  keep: boolean;
  seen: number;
}

interface Pending {
  x: number;
  z: number;
  r: number;
  car?: CarInst;
}

const K_HEAVE = 170, C_HEAVE = 8.5;
const K_PITCH = 70, C_PITCH = 5.2;
const K_ROLL = 95, C_ROLL = 6.5;

export class CarJolt {
  private poses = new Map<CarInst, Pose>();
  private pending: Pending[] = [];
  private saved: [CarInst, number | undefined, number | undefined, number | undefined][] = [];
  private clock = 0;

  /** A blast at (x, z) of radius r; `car`: the vehicle that blew up. Resolved on the next apply(). */
  blast(x: number, z: number, r: number, car?: CarInst) {
    this.pending.push({ x, z, r, car });
  }

  /** Bumped by a heavy piece of debris (small rock on the springs). */
  knock(c: CarInst, k: number) {
    const s = this.pose(c);
    s.vy += 0.4 * k;
    s.vr += (Math.random() - 0.5) * 0.5 * k;
  }

  private pose(c: CarInst): Pose {
    let s = this.poses.get(c);
    if (!s) {
      s = { y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, y0: 0, p0: 0, r0: 0, keep: false, seen: this.clock };
      this.poses.set(c, s);
    }
    return s;
  }

  /** Step the springs; then add the offsets to `cars` for drawing (undone by restore()). */
  apply(cars: readonly CarInst[], dt: number) {
    this.clock += dt;
    for (const b of this.pending) {
      if (b.car) {
        const s = this.pose(b.car);
        // Off the wheels, nose first; a twist to one side.
        s.vy += 2.6 + Math.random() * 0.6;
        s.vp += 1.7 + Math.random() * 0.5;
        s.vr += (Math.random() - 0.5) * 1.2;
        // The shell comes to rest low on burst tyres, nose down a touch, leaning a little.
        s.keep = true;
        s.y0 = -0.07;
        s.p0 = -0.025 + Math.random() * 0.015;
        s.r0 = (Math.random() < 0.5 ? -1 : 1) * (0.02 + Math.random() * 0.025);
      }
      const reach = b.r * 1.8;
      for (const c of cars) {
        if (c === b.car || c.t >= 12) continue;
        const dx = b.x - c.x, dz = b.z - c.z;
        const d = Math.hypot(dx, dz);
        if (d > reach || d < 1e-3) continue;
        const f = 1 - d / reach;
        const s = this.pose(c);
        const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
        // The side facing the blast is pushed up: blast ahead lifts the nose, blast on the right
        // lifts the right side (the car leans left, lean > 0).
        const ahead = (dx * fx + dz * fz) / d;
        const right = (dx * -fz + dz * fx) / d;
        const two = c.t >= 10 ? 0.4 : 1;
        s.vy += 1.5 * f * f * two;
        s.vp += 1.1 * f * ahead * two;
        s.vr += 1.4 * f * right * two;
      }
    }
    this.pending.length = 0;
    const h = Math.min(dt, 0.033);
    for (const [c, s] of this.poses) {
      // two half steps keep the stiff springs stable at low frame rates
      for (let i = 0; i < 2; i++) {
        const t = h / 2;
        const ay = s.y > s.y0 ? -9.8 : -K_HEAVE * (s.y - s.y0) - C_HEAVE * s.vy;
        s.vy += ay * t;
        s.y += s.vy * t;
        s.vp += (-K_PITCH * (s.p - s.p0) - C_PITCH * s.vp) * t;
        s.p += s.vp * t;
        s.vr += (-K_ROLL * (s.r - s.r0) - C_ROLL * s.vr) * t;
        s.r += s.vr * t;
      }
      const calm = Math.abs(s.y - s.y0) < 0.002 && Math.abs(s.vy) < 0.01 && Math.abs(s.p - s.p0) < 0.002 && Math.abs(s.vp) < 0.01 && Math.abs(s.r - s.r0) < 0.002 && Math.abs(s.vr) < 0.01;
      if (calm && !s.keep) this.poses.delete(c);
      else if (s.keep && this.clock - s.seen > 120) this.poses.delete(c); // long out of sight
    }
    this.saved.length = 0;
    if (!this.poses.size) return;
    for (const c of cars) {
      const s = this.poses.get(c);
      if (!s) continue;
      s.seen = this.clock;
      this.saved.push([c, c.y, c.pitch, c.lean]);
      c.y = (c.y ?? 0) + s.y;
      c.pitch = (c.pitch ?? 0) + s.p;
      c.lean = (c.lean ?? 0) + s.r;
    }
  }

  /** Put back the cars' own height, pitch and lean after drawing. */
  restore() {
    for (const [c, y, p, l] of this.saved) {
      c.y = y;
      c.pitch = p;
      c.lean = l;
    }
    this.saved.length = 0;
  }

  /** Bodies currently moving or posed (tests). */
  get active() {
    return this.poses.size;
  }

  /** Current offset of a car (tests): height, pitch, lean. */
  offset(c: CarInst): [number, number, number] | null {
    const s = this.poses.get(c);
    return s ? [s.y, s.p, s.r] : null;
  }
}
