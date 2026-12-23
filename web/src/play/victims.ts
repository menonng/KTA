// Civilians who have been hit, threatened or dragged out of a car. The street crowd is walked by
// the core along its walkways and cannot react; the moment someone is struck they are taken out
// of the crowd (the core parks the agent) and driven here instead, wearing the same body:
//
//   stagger  jolted back by the blow, shoved a step along it
//   flee     running from where it came from, sliding along walls
//   cower    crouched with the head down (some people freeze instead of running)
//   fly      thrown through the air by a car or a blast: a ballistic arc with the body tumbling
//            about its hips and the limbs loose, bouncing once or twice where it lands
//   fall     going over about the feet (an inverted pendulum: slow to start, fast at the end),
//            onto the face if pushed from behind, onto the back if from the front
//   down     on the ground: knocked out (gets up after a while) or dead (stays)
//   up       getting back to their feet, then limping away
//
// Everyone has 100 health. A punch takes a fifth of it, a pistol round under half; a head shot is
// worth 2.5 rounds. People drop the cash they carry when they go down.
import type { Walker } from '../render/humans';
import { RAG, type Kick } from './ragdoll';
import { level } from './level';

export type Victim = Walker & {
  /** Crowd index this person was taken from (-1: a driver, a commuter, a trader). */
  i: number;
  /** The last blow was not the player's (someone else's blast): their death is no crime of the player's. */
  world?: boolean;
  hp: number;
  st: 'stagger' | 'flee' | 'cower' | 'fly' | 'fall' | 'down' | 'up';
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
  /** In the air: upward speed (m/s), tumble rates (rad/s), bounces so far. */
  vy?: number;
  spinV?: number;
  rollV?: number;
  bounces?: number;
  /** Going over: angular speed about the feet (rad/s). */
  fallV?: number;
  /**
   * Driven by other game code (play/provoke.ts: someone picking a fight, a bystander filming or
   * stepping in): no reaction of their own until they are struck or frightened, which lets go.
   */
  held?: boolean;
  /** In the train car: cower in place instead of running off (there is nowhere to run). */
  stay?: boolean;
  /** Kept inside a space (the train car): every move is passed through this. */
  keep?: (x: number, z: number) => [number, number];
};

/** Height of the hips (the tumbling pivot) and the body's half thickness, in body units. */
const HIP = 0.95;
const THICK = 0.12;
const G = 9.8;

export interface Cash { x: number; y: number; z: number; amt: number; t: number }

/**
 * A blow (see Victims.hit). For the ragdoll: `at` / `dir` where a round struck and its path,
 * `blast` when a blast pushes the body part by part (Victims.onBlast) rather than at one point.
 */
export interface HitOpts {
  shove?: number;
  drop?: boolean;
  lethal?: boolean;
  wound?: boolean;
  stun?: number;
  lift?: number;
  spin?: number;
  tx: number;
  tz: number;
  world?: boolean;
  at?: [number, number, number];
  dir?: [number, number, number];
  blast?: boolean;
}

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
  /** `world`: the blow that did it was not the player's (someone else's blast). */
  events: { k: 'down' | 'dead' | 'scream' | 'thud'; x: number; z: number; air?: boolean; v?: number; world?: boolean }[] = [];
  /** Station commuters back on their feet: the station walks them out again. */
  released: Victim[] = [];
  /** Held people let go because they were struck ('hit') or frightened ('scare'); drained by provoke.ts. */
  unheld: { v: Victim; k: 'hit' | 'scare' }[] = [];
  /** Falls are ragdolls (play/ragdoll.ts, set by main): no pendulum or tumble of our own. */
  ragdoll = false;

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
   * whether someone at zero is dead or only out cold (fists and stun weapons knock out);
   * `wound` (a bullet) puts anyone left at half or less on the ground, alive.
   */
  hit(v: Victim, dmg: number, from: number, o: HitOpts) {
    if (v.dead) return;
    v.world = !!o.world;
    if (v.held) {
      v.held = false;
      v.act = undefined;
      this.unheld.push({ v, k: 'hit' });
    }
    v.hp -= dmg;
    v.tx = o.tx;
    v.tz = o.tz;
    const sh = o.shove ?? 1.6;
    v.vx += Math.sin(from) * sh;
    v.vz += Math.cos(from) * sh;
    v.life = Math.max(v.life, 14);
    this.kick(v, dmg, from, sh, o);
    if (v.hp <= 0 || o.drop || o.stun || (o.wound && v.hp <= 50)) {
      if (v.hp <= 0 && o.lethal) v.dead = true;
      const lift = v.under ? 0 : o.lift ?? 0;
      if (this.ragdoll) {
        // The ragdoll takes it from here (play/ragdoll.ts): the pushes above throw the body.
        if (v.st !== 'down' && v.st !== 'fall' && v.st !== 'fly') {
          v.st = lift > 1.5 ? 'fly' : 'fall';
          v.t = 0;
          v.pose = undefined;
        }
      } else if (lift > 1.5 && (v.st !== 'fly' || (v.vy ?? 0) < lift)) this.launch(v, from, lift, o.spin);
      else if (v.st !== 'down' && v.st !== 'fall' && v.st !== 'fly') {
        v.st = 'fall';
        v.t = 0;
        // Pushed from behind they go over forwards, onto the face; from the front onto the back.
        const fwd = Math.cos(from - v.yaw);
        v.prone = fwd > 0.15 ? true : fwd < -0.15 ? false : (v.seed * 91.7) % 1 < 0.5;
        v.pose = undefined;
        v.fall = 0.02;
        v.fallV = 0.5 + Math.abs(fwd) * sh * 0.45;
      }
      // Out cold for longer the harder they were hit.
      v.life = v.dead ? 75 : Math.max(o.stun ?? 0, 6 + ((v.seed * 57.1) % 1) * 5 + Math.min(8, Math.max(0, -v.hp) * 0.1));
      if (!v.went) {
        v.went = true;
        this.events.push({ k: v.dead ? 'dead' : 'down', x: v.x, z: v.z, air: v.st === 'fly', world: v.world });
        if (v.cash > 0) {
          this.cash.push({ x: v.x + Math.sin(from) * 0.7, y: v.y, z: v.z + Math.cos(from) * 0.7, amt: v.cash, t: 0 });
          v.cash = 0;
        }
      } else if (v.dead) this.events.push({ k: 'dead', x: v.x, z: v.z, world: v.world });
      return;
    }
    if (v.st === 'down' || v.st === 'fall' || v.st === 'fly') return;
    v.st = 'stagger';
    v.t = 0;
    v.side = (v.seed * 31.3) % 1 < 0.5 ? 1 : -1;
    this.events.push({ k: 'scream', x: v.x, z: v.z });
  }

  /**
   * Where a blow lands, for the ragdoll (play/ragdoll.ts; dropped while the person stays on their
   * feet): a round at the point it struck along its path (`at`, `dir`); a car's bumper low on the
   * legs, lifting the body over (`lift`); a fist or shove at the chest. Blasts push every part
   * from their centre instead (Victims.onBlast).
   */
  /** The push of a round of `dmg` landing at `at` going along `dir` (on the parts near it). */
  roundKick(at: readonly number[], dir: readonly number[], dmg: number): Kick {
    const k = (2.2 + Math.min(80, dmg) * 0.055) * RAG.shot;
    return { x: at[0], y: at[1], z: at[2], vx: dir[0] * k, vy: dir[1] * k, vz: dir[2] * k, r: 0.2, all: 0.15 };
  }

  private kick(v: Victim, dmg: number, from: number, sh: number, o: HitOpts) {
    if (o.blast) return;
    const s = v.scale, fx = Math.sin(from), fz = Math.cos(from);
    const ks = (v.kicks ??= []);
    if (o.at && o.dir) ks.push(this.roundKick(o.at, o.dir, dmg));
    else if ((o.lift ?? 0) > 0) {
      const k = sh * RAG.car;
      ks.push({ x: v.x - fx * 0.2, y: v.y + 0.5 * s, z: v.z - fz * 0.2, vx: fx * k * 1.1, vy: (o.lift ?? 0) * 0.4, vz: fz * k * 1.1, r: 0.5, all: 0.3 });
      ks.push({ x: v.x, y: v.y + 1.0 * s, z: v.z, vx: fx * k * 0.25, vy: (o.lift ?? 0) * 0.75, vz: fz * k * 0.25, r: 0.6, all: 0.6 });
    } else {
      const k = sh * 0.85 * RAG.blow;
      ks.push({ x: v.x - fx * 0.25, y: v.y + 1.3 * s, z: v.z - fz * 0.25, vx: fx * k, vy: 0.3, vz: fz * k, r: 0.45, all: 0.35 });
    }
  }

  /** A blast at (x, y, z) of radius R (play.ts explode): set by main to the ragdolls. */
  onBlast?: (x: number, y: number, z: number, R: number) => void;

  /** Frightened without being touched (a gun pointed their way, shots close by). */
  scare(v: Victim, tx: number, tz: number) {
    if (v.held) {
      v.held = false;
      v.act = undefined;
      this.unheld.push({ v, k: 'scare' });
      if (v.st === 'stagger') v.st = 'cower';
    }
    v.tx = tx;
    v.tz = tz;
    if (v.st === 'stagger' || v.st === 'fly' || v.st === 'fall' || v.st === 'down' || v.st === 'up') return;
    v.st = (v.seed * 17.9) % 1 < 0.22 ? 'cower' : 'flee';
    v.t = 0;
    v.life = Math.max(v.life, 10);
  }

  /**
   * Into the air at `lift` m/s. A car takes the legs out from under the body, so it tumbles head
   * back towards the car (`spin` overrides that, e.g. a blast). Someone already lying is picked up
   * from where they lie: the tumble starts from their angle, about their hips.
   */
  private launch(v: Victim, from: number, lift: number, spin?: number) {
    const s = v.scale;
    if (v.st === 'fall' || v.st === 'down' || v.st === 'up') {
      const a = (v.fall ?? 0) * (Math.PI / 2), dir = v.prone ? 1 : -1;
      v.x += Math.sin(v.yaw) * dir * Math.sin(a) * HIP * s;
      v.z += Math.cos(v.yaw) * dir * Math.sin(a) * HIP * s;
      v.air = HIP * s * (Math.cos(a) - 1) + THICK * s * Math.sin(a);
      v.spin = dir * a;
      v.roll = 0;
    } else if (v.st !== 'fly') {
      v.air = 0;
      v.spin = 0;
      v.roll = 0;
    }
    const fwd = Math.cos(from - v.yaw), r = ((v.seed * 71.3 + v.t * 3.1) % 1) - 0.5;
    v.vy = lift;
    v.spinV = (spin ?? -fwd * (1 + lift * 0.3)) + r * 1.6;
    v.rollV = Math.sin(from - v.yaw) * lift * 0.45 + r * 1.2;
    v.bounces = 0;
    v.fall = 0;
    v.st = 'fly';
    v.t = 0;
  }

  /** Lowest point of a tumbling body below its hips (m): feet, head, or its side when flat. */
  private reach(v: Victim) {
    const up = Math.cos(v.spin ?? 0) * Math.cos(v.roll ?? 0);
    return Math.max(HIP * up, -0.85 * up, 0) * v.scale + THICK * v.scale * (1 - Math.abs(up));
  }

  /**
   * Down from the air: the tumble is turned into a fall about the feet that carries on from the
   * angle the body landed at (face down or up as it came), with the hips where they were.
   */
  private land(v: Victim) {
    const sp = v.spin ?? 0, rl = v.roll ?? 0, s = v.scale;
    // Body axis (feet to head) in the world, and which way the face points.
    const ax = -Math.cos(sp) * Math.sin(rl), ay = Math.cos(sp) * Math.cos(rl), az = Math.sin(sp);
    const X = ax * Math.cos(v.yaw) + az * Math.sin(v.yaw), Z = -ax * Math.sin(v.yaw) + az * Math.cos(v.yaw);
    const h = Math.hypot(X, Z);
    v.prone = Math.sin(sp) * Math.cos(rl) > 0;
    if (h > 0.05) {
      v.x -= X * HIP * s;
      v.z -= Z * HIP * s;
      v.yaw = v.prone ? Math.atan2(X, Z) : Math.atan2(-X, -Z);
    }
    v.fall = Math.min(1, Math.max(0.02, Math.atan2(h, ay) / (Math.PI / 2)));
    v.fallV = Math.min(5, Math.max(1, Math.abs(v.spinV ?? 0) * 0.6));
    v.pose = undefined;
    v.air = v.spin = v.roll = undefined;
    v.st = 'fall';
    v.t = 0;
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
      if (v.keep) {
        const ox = v.x, oz = v.z;
        [v.x, v.z] = v.keep(v.x, v.z);
        // Against the car's side: stopped, as against a wall.
        if (Math.abs(ox - v.x) + Math.abs(oz - v.z) > 1e-3) return 0.2;
      }
      return 1;
    }
    // On whatever they stand on: the street, a deck, a station's floor (play/level.ts).
    const r = level.put(v.x + dx, v.z + dz, v.y, 0.3);
    const want = Math.hypot(dx, dz) || 1e-6;
    const got = Math.hypot(r[0] - v.x, r[1] - v.z);
    [v.x, v.z, v.y] = r;
    return got / want;
  }

  update(dt: number, px: number, pz: number) {
    for (let n = this.cash.length - 1; n >= 0; n--) if ((this.cash[n].t += dt) > 180) this.cash.splice(n, 1);
    for (let n = this.list.length - 1; n >= 0; n--) {
      const v = this.list[n];
      v.t += dt;
      if (v.held) {
        // Someone else moves them; only keep the crowd agent parked.
        if (v.i >= 0) this.d.game.park_pedestrian(v.i, HOLD);
        continue;
      }
      // The blow's velocity carries them a little and dies away.
      const sp = Math.hypot(v.vx, v.vz);
      if (v.rag) v.vx = v.vz = 0;
      else if (sp > 0.05) {
        const got = this.move(v, v.vx * dt, v.vz * dt);
        // In the air only drag slows them; against a wall they stop dead and drop.
        if (v.st === 'fly' && got < 0.5 && sp > 2) {
          v.vx *= -0.2;
          v.vz *= -0.2;
          v.spinV = (v.spinV ?? 0) * -0.5;
          this.events.push({ k: 'thud', x: v.x, z: v.z, v: sp });
        }
        const k = Math.max(0, 1 - dt * (v.st === 'fly' ? 0.25 : v.st === 'down' ? 9 : 5));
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
          if (v.stay) {
            v.st = 'cower';
            v.t = 0;
            break;
          }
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
        case 'fly':
        case 'fall':
          if (v.rag) {
            // The ragdoll moves the body; lying once it has come to rest.
            v.v = 0;
            if ((v.rag as { still?: boolean }).still || v.t > 3) {
              v.st = 'down';
              v.t = 0;
            }
            break;
          }
          if (v.st === 'fall') this.pendulum(v, dt);
          else this.tumble(v, dt);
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
            v.prone = undefined;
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

  /** Going over without a ragdoll: an inverted pendulum about the feet, faster and faster. */
  private pendulum(v: Victim, dt: number) {
    let a = (v.fall ?? 0) * (Math.PI / 2);
    v.fallV = (v.fallV ?? 0.5) + 8.4 * Math.sin(Math.max(0.03, a)) * dt;
    a += v.fallV * dt;
    v.fall = Math.min(1, a / (Math.PI / 2));
    v.v = 0;
    if (v.fall >= 1) {
      v.st = 'down';
      v.t = 0;
    }
  }

  /** In the air without a ragdoll: a ballistic arc, tumbling about the hips, bouncing on landing. */
  private tumble(v: Victim, dt: number) {
    v.v = 0;
    v.fall = 0;
    v.vy = (v.vy ?? 0) - G * dt;
    v.air = (v.air ?? 0) + v.vy * dt;
    v.spin = (v.spin ?? 0) + (v.spinV ?? 0) * dt;
    v.roll = (v.roll ?? 0) + (v.rollV ?? 0) * dt;
    // Hips this far up need this much room below them: touching down?
    const gap = v.air + HIP * v.scale - this.reach(v);
    if (gap <= 0 && v.vy < 0) {
      v.air -= gap;
      this.events.push({ k: 'thud', x: v.x, z: v.z, v: -v.vy });
      if (v.vy < -4 && (v.bounces ?? 0) < 2) {
        // Bounce: most of the energy goes into the ground, the tumble slows and skews.
        v.bounces = (v.bounces ?? 0) + 1;
        v.vy *= -0.3;
        v.spinV = (v.spinV ?? 0) * 0.45 + (((v.seed * 13.7 + v.bounces) % 1) - 0.5) * 3;
        v.rollV = (v.rollV ?? 0) * 0.5;
        v.vx *= 0.6;
        v.vz *= 0.6;
      } else {
        v.vx *= 0.5;
        v.vz *= 0.5;
        this.land(v);
      }
    }
    if (v.t > 6) this.land(v);
  }

  /** Let someone go at once (back to the crowd, or simply gone). */
  drop(v: Victim) {
    const n = this.list.indexOf(v);
    if (n >= 0) this.list.splice(n, 1);
    if (v.i >= 0 && this.by.get(v.i) === v) {
      this.d.game.park_pedestrian(v.i, 0.1);
      this.by.delete(v.i);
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
