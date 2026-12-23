// The street crossings, between the core's crowd and the client's lamps and cars. The core walks
// people over the painted crossings by the pedestrian signals (crates/kta-core/src/sim/cross.rs);
// this hands it, every frame, the clock the lamps are drawn by (render/signals.ts) and where the
// vehicles go, and hands the traffic (render/traffic.ts) the people who are on a crossing, so that
// cars turning into a street stop for them. Views into the core's memory are kept and taken again
// only when that memory has moved: nothing is allocated per frame.
import type { Game } from '../wasm/kta_wasm';
import type { Signals } from '../render/signals';
import { CAR_HALF, type Traffic } from '../render/traffic';

/** Numbers per crossing in `game.crossings()`, per vehicle and per person on a crossing (sim/cross.rs). */
export const CROSSING = 9, CAR = 7, USER = 5;
const MAX_CARS = 96, MAX_USERS = 128;

interface Body {
  t: number;
  x: number;
  z: number;
  yaw: number;
  v?: number;
}

/** The vehicles outside the traffic: the player's car, the police, wrecks. */
export interface OtherCars {
  car: Body | null;
  police: Body[];
  wrecks: Body[];
}

export class Crossings {
  /** Both ends (x, z), half the painted length, signal site (-1 none), group, road kind, width. */
  readonly data: Float32Array;
  private cars = new Float32Array(0);
  private users = new Float32Array(0);
  private carsAt = 0;
  private usersAt = 0;

  constructor(private game: Game, private memory: WebAssembly.Memory, private signals: Signals, private traffic: Traffic, private other: OtherCars) {
    this.data = game.crossings();
    traffic.setCrossings(this.data);
  }

  /** Before the core's step. */
  pre() {
    const g = this.game;
    g.set_signal_clock(this.signals.clock);
    this.carsAt ||= g.crowd_cars_ptr();
    this.usersAt ||= g.crossing_users_ptr();
    if (this.cars.buffer !== this.memory.buffer) {
      this.cars = new Float32Array(this.memory.buffer, this.carsAt, MAX_CARS * CAR);
      this.users = new Float32Array(this.memory.buffer, this.usersAt, MAX_USERS * USER);
    }
    let n = 0;
    for (const c of this.traffic.cars) if (c.y > -2 && c.y < 4) n = this.put(n, c); // (not in tunnels or on decks well overhead; a low ramp counts)
    const o = this.other;
    if (o.car) n = this.put(n, o.car);
    for (const c of o.police) n = this.put(n, c);
    for (const c of o.wrecks) n = this.put(n, c);
    g.set_crowd_cars(n);
  }

  /** After it: who is on the crossings now, for the traffic. */
  post() {
    if (this.users.buffer !== this.memory.buffer) this.users = new Float32Array(this.memory.buffer, this.usersAt, MAX_USERS * USER);
    this.traffic.crossers = this.users;
    this.traffic.crosserCount = this.game.crossing_users();
  }

  private put(n: number, c: Body) {
    if (n >= MAX_CARS) return n;
    const a = this.cars, o = n * CAR, h = CAR_HALF[c.t];
    a[o] = c.x;
    a[o + 1] = c.z;
    a[o + 2] = Math.sin(c.yaw);
    a[o + 3] = Math.cos(c.yaw);
    a[o + 4] = Math.abs(c.v ?? 0);
    a[o + 5] = h[0];
    a[o + 6] = h[1];
    return n + 1;
  }

  // ---------------------------------------------------------------- debug (__kta.crossings)
  /** Tallies since the start: how crossings were begun, waits, trips. */
  tally() {
    const t = this.game.crossing_tally();
    const [green, flash, red, jay, zebra, late, trips, back, waits, s] = t;
    return { green, flash, red, jay, zebra, late, trips, back, waits, meanWait: +(s / Math.max(1, waits)).toFixed(1), yields: this.traffic.yields };
  }

  /** The lamps' walk time against the core's, for every site and group: the largest difference (s,
   * but for a hundredth of a second about the moment a figure changes). */
  clock() {
    const t = this.signals.clock;
    let d = 0;
    this.signals.sites.forEach((_, i) => {
      for (const g of [0, 1]) {
        let e = 1e9;
        for (const k of [0, 0.01, -0.01]) {
          this.game.set_signal_clock(t + k);
          e = Math.min(e, Math.abs(this.signals.walkLeft(i, g) - this.game.walk_left(i, g)));
        }
        d = Math.max(d, e);
      }
    });
    this.game.set_signal_clock(t);
    return d;
  }

  /** People waiting at the crossing ends: [crossing * 2 + side, x, z]. */
  waiting() {
    const w = this.game.crossing_waiting(), out: [number, number, number][] = [];
    for (let i = 0; i + 2 < w.length; i += 3) out.push([w[i], w[i + 1], w[i + 2]]);
    return out;
  }

  /** The crossings within `r` m of (x, z): number, ends, signal, seconds of walk time left. */
  near(x: number, z: number, r = 80) {
    const out = [];
    for (let i = 0; i < this.data.length / CROSSING; i++) {
      const [ax, az, bx, bz, , site, group, kind, width] = this.data.subarray(i * CROSSING, (i + 1) * CROSSING);
      const d = Math.hypot((ax + bx) / 2 - x, (az + bz) / 2 - z);
      if (d < r) out.push({ i, d: Math.round(d), a: [ax, az], b: [bx, bz], site, group, kind, width: +width.toFixed(1), left: site >= 0 ? +this.signals.walkLeft(site, group).toFixed(1) : null });
    }
    return out.sort((p, q) => p.d - q.d);
  }
}
