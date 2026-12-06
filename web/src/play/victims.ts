// Civilians who have been hit, threatened or dragged out of a car. The street crowd is walked by
// the core along its walkways and cannot react; the moment someone is struck they are taken out
// of the crowd (the core parks the agent) and driven here instead, wearing the same body:
//
//   stagger  jolted back by the blow, shoved a step along it
//   flee     running from where it came from, sliding along walls
//   cower    crouched with the head down (some people freeze instead of running)
//   fall     going over, thrown along the blow
//   down     on the ground: knocked out (gets up after a while) or dead (stays)
//   up       getting back to their feet, then limping away
//
// Everyone has 100 health. A punch takes a fifth of it, a pistol round under half; a head shot is
// worth 2.5 rounds. People drop the cash they carry when they go down.
import type { Walker } from '../render/humans';

export type Victim = Walker & {
  /** Crowd index this person was taken from (-1: a driver, a commuter, a trader). */
  i: number;
  hp: number;
  st: 'stagger' | 'flee' | 'cower' | 'fall' | 'down' | 'up';
  /** Seconds in the current state, and seconds left before they leave the scene. */
  t: number;
  life: number;
  /** Velocity from the blow (m/s, dies away). */
  vx: number;
  vz: number;
  /** What they are running from. */
  tx: number;
  tz: number;
  dead?: boolean;
  /** Cash carried (won); 0 once dropped. */
  cash: number;
  /** Turn kept while sliding round an obstacle. */
  veer: number;
  /** Underground (a station): no street collision, floor height kept. */
  under?: boolean;
  limp?: boolean;
  /** Called once when they go down (for the first time). */
  went?: boolean;
};

export interface Cash { x: number; y: number; z: number; amt: number; t: number }

interface Deps {
  game: { park_pedestrian(i: number, secs: number): void; resolve_circle(x: number, z: number, r: number): Float32Array | number[]; ground_y(x: number, z: number): number };
  lookOf(i: number): { kind: number; scale: number; shade: number };
}

/** How long a parked crowd agent stays out before the core lets it back (refreshed while held). */
const HOLD = 30;

export class Victims {
  readonly list: Victim[] = [];
  readonly cash: Cash[] = [];
  private by = new Map<number, Victim>();
  /** One-shot happenings: someone went down ('down', dead or not), someone screamed ('scream'). */
  events: { k: 'down' | 'dead' | 'scream'; x: number; z: number }[] = [];
  /** Station commuters back on their feet: the station walks them out again. */
  released: Victim[] = [];

  constructor(private d: Deps) {}

  /** The victim standing in for crowd pedestrian `i`, if they were already taken. */
  of(i: number) {
    return this.by.get(i);
  }

  /** Take pedestrian `i` (at x, y, z facing yaw) out of the crowd. */
  take(i: number, x: number, y: number, z: number, yaw: number): Victim {
    const had = this.by.get(i);
    if (had) return had;
    const look = this.d.lookOf(i);
    const v = this.make(x, y, z, yaw, (i * 0.6180339887) % 1, look.scale);
    v.i = i;
    v.kind = look.kind;
    v.shade = look.shade;
    this.by.set(i, v);
    this.d.game.park_pedestrian(i, HOLD);
    this.list.push(v);
    return v;
  }

  /** Someone who was never in the crowd (a driver pulled out, a commuter). */
  adopt(w: Walker, under = false): Victim {
    const v = Object.assign(w as Victim, { i: -1, hp: (w as Victim).hp ?? 100, st: 'flee' as const, t: 0, life: 12, vx: 0, vz: 0, tx: w.x, tz: w.z, cash: this.pocket(w.seed), veer: 0, under });
    v.civ = true;
    if (!this.list.includes(v)) this.list.push(v);
    return v;
  }

  private make(x: number, y: number, z: number, yaw: number, seed: number, scale: number): Victim {
    return { x, y, z, yaw, v: 0, u: seed, seed, scale, civ: true, i: -1, hp: 100, st: 'stagger', t: 0, life: 14, vx: 0, vz: 0, tx: x, tz: z, cash: this.pocket(seed), veer: 0 };
  }

  /** What someone has on them: mostly a few ten-thousand-won notes, now and then a fat wallet. */
  private pocket(seed: number) {
    const r = (seed * 9301.7) % 1, big = (seed * 421.3) % 1 < 0.08;
    return Math.round(((big ? 180000 : 8000) + r * (big ? 420000 : 62000)) / 1000) * 1000;
  }

  /**
   * A blow: `dmg` health, from direction `from` (the way the force travels, radians), `shove`
   * m/s along it. `drop` throws them down whatever is left (a car, a blast); `lethal` decides
   * whether someone at zero is dead or only out cold (fists and stun weapons knock out).
   */
  hit(v: Victim, dmg: number, from: number, o: { shove?: number; drop?: boolean; lethal?: boolean; stun?: number; tx: number; tz: number }) {
    if (v.dead) return;
    v.hp -= dmg;
    v.tx = o.tx;
    v.tz = o.tz;
    const sh = o.shove ?? 1.6;
    v.vx += Math.sin(from) * sh;
    v.vz += Math.cos(from) * sh;
    v.life = Math.max(v.life, 14);
    if (v.hp <= 0 || o.drop || o.stun) {
      if (v.hp <= 0 && o.lethal) v.dead = true;
      if (v.st !== 'down' && v.st !== 'fall') {
        v.st = 'fall';
        v.t = 0;
        // Thrown the way the blow goes: fall to whichever side that is.
        const rel = Math.sin(from - v.yaw);
        v.side = Math.abs(rel) > 0.2 ? Math.sign(rel) : (v.seed * 91.7) % 1 < 0.5 ? 1 : -1;
      }
      // Out cold for longer the harder they were hit.
      v.life = v.dead ? 75 : Math.max(o.stun ?? 0, 6 + ((v.seed * 57.1) % 1) * 5 + Math.min(8, Math.max(0, -v.hp) * 0.1));
      if (!v.went) {
        v.went = true;
        this.events.push({ k: v.dead ? 'dead' : 'down', x: v.x, z: v.z });
        if (v.cash > 0) {
          this.cash.push({ x: v.x + Math.sin(from) * 0.7, y: v.y, z: v.z + Math.cos(from) * 0.7, amt: v.cash, t: 0 });
          v.cash = 0;
        }
      } else if (v.dead) this.events.push({ k: 'dead', x: v.x, z: v.z });
      return;
    }
    if (v.st === 'down' || v.st === 'fall') return;
    v.st = 'stagger';
    v.t = 0;
    v.side = (v.seed * 31.3) % 1 < 0.5 ? 1 : -1;
    this.events.push({ k: 'scream', x: v.x, z: v.z });
  }

  /** Frightened without being touched (a gun pointed their way, shots close by). */
  scare(v: Victim, tx: number, tz: number) {
    v.tx = tx;
    v.tz = tz;
    if (v.st === 'stagger' || v.st === 'fall' || v.st === 'down' || v.st === 'up') return;
    v.st = (v.seed * 17.9) % 1 < 0.22 ? 'cower' : 'flee';
    v.t = 0;
    v.life = Math.max(v.life, 10);
  }

  /** Cash picked up within reach of (x, y, z): the amount. */
  collect(x: number, y: number, z: number) {
    let got = 0;
    for (let i = this.cash.length - 1; i >= 0; i--) {
      const c = this.cash[i];
      if (c.t > 0.5 && Math.abs(c.y - y) < 1.5 && Math.hypot(c.x - x, c.z - z) < 0.9) {
        got += c.amt;
        this.cash.splice(i, 1);
      }
    }
    return got;
  }

  private move(v: Victim, dx: number, dz: number) {
    if (v.under) {
      v.x += dx * 0.3;
      v.z += dz * 0.3;
      return 1;
    }
    const nx = v.x + dx, nz = v.z + dz;
    const r = this.d.game.resolve_circle(nx, nz, 0.3);
    const want = Math.hypot(dx, dz) || 1e-6;
    const got = Math.hypot(r[0] - v.x, r[1] - v.z);
    v.x = r[0];
    v.z = r[1];
    v.y = this.d.game.ground_y(v.x, v.z);
    return got / want;
  }

  update(dt: number, px: number, pz: number) {
    for (let n = this.cash.length - 1; n >= 0; n--) if ((this.cash[n].t += dt) > 180) this.cash.splice(n, 1);
    for (let n = this.list.length - 1; n >= 0; n--) {
      const v = this.list[n];
      v.t += dt;
      // The blow's velocity carries them a little and dies away.
      const sp = Math.hypot(v.vx, v.vz);
      if (sp > 0.05) {
        this.move(v, v.vx * dt, v.vz * dt);
        const k = Math.max(0, 1 - dt * (v.st === 'down' ? 9 : 5));
        v.vx *= k;
        v.vz *= k;
      }
      v.flinch = 0;
      v.cower = 0;
      const far = Math.hypot(v.x - px, v.z - pz);
      switch (v.st) {
        case 'stagger': {
          // A sharp jolt that eases off over half a second.
          const u = v.t / 0.55;
          v.flinch = u < 0.18 ? u / 0.18 : Math.max(0, 1 - (u - 0.18) / 0.82);
          v.v = Math.max(0, v.v - dt * 8);
          if (u >= 1) {
            v.st = (v.seed * 17.9) % 1 < 0.18 ? 'cower' : 'flee';
            v.t = 0;
          }
          break;
        }
        case 'cower':
          v.cower = Math.min(1, v.t * 4);
          v.v = Math.max(0, v.v - dt * 8);
          // Up and away when it has been quiet for a while, or the threat has gone.
          if (v.t > 5 + ((v.seed * 77.7) % 1) * 5 || (v.t > 2 && Math.hypot(v.tx - v.x, v.tz - v.z) > 30)) {
            v.st = 'flee';
            v.t = 0;
          }
          break;
        case 'flee': {
          if (v.under) {
            this.released.push(v);
            this.list.splice(n, 1);
            continue;
          }
          const top = v.limp ? 1.5 : 4.3 + ((v.seed * 13.7) % 1) * 1.1;
          v.v = Math.min(top, v.v + dt * 7);
          let want = Math.atan2(v.x - v.tx, v.z - v.tz) + v.veer;
          if (!Number.isFinite(want)) want = v.yaw;
          let e = want - v.yaw;
          e = Math.atan2(Math.sin(e), Math.cos(e));
          v.yaw += Math.max(-7 * dt, Math.min(7 * dt, e));
          const got = this.move(v, Math.sin(v.yaw) * v.v * dt, Math.cos(v.yaw) * v.v * dt);
          // Blocked: turn along the wall, and keep that turn for a moment.
          if (got < 0.5) v.veer = (v.veer || ((v.seed * 5.3) % 1 < 0.5 ? 1 : -1) * 0.2) * 1.35;
          else v.veer *= Math.max(0, 1 - dt * 0.8);
          if (Math.abs(v.veer) > 2.6) v.veer = -Math.sign(v.veer) * 0.4;
          v.life -= dt;
          break;
        }
        case 'fall':
          v.fall = Math.min(1, v.t / 0.6);
          v.v = 0;
          if (v.t >= 0.6) {
            v.st = 'down';
            v.t = 0;
          }
          break;
        case 'down':
          v.fall = 1;
          v.v = 0;
          v.life -= dt;
          if (!v.dead && v.life <= 0) {
            v.st = 'up';
            v.t = 0;
          }
          break;
        case 'up':
          v.fall = Math.max(0, 1 - v.t / 1.3);
          if (v.t >= 1.3) {
            v.fall = 0;
            v.st = 'flee';
            v.t = 0;
            v.limp = true;
            v.hp = Math.max(v.hp, 30);
            v.life = 25;
          }
          break;
      }
      if (v.i >= 0) this.d.game.park_pedestrian(v.i, HOLD);
      // Gone: run out of sight, or lain there long enough with nobody near.
      const gone = (v.st === 'flee' && (v.life <= 0 || far > 85)) || (v.dead && v.life <= 0 && far > 30) || (v.dead && v.life < -120);
      if (gone) {
        if (v.i >= 0) {
          this.d.game.park_pedestrian(v.i, 0.1);
          this.by.delete(v.i);
        }
        this.list.splice(n, 1);
      }
    }
  }

  /** Everyone back to the crowd (a new game). */
  clear() {
    for (const v of this.list) if (v.i >= 0) this.d.game.park_pedestrian(v.i, 0.1);
    this.list.length = 0;
    this.by.clear();
    this.cash.length = 0;
  }
}
