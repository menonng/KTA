// Citizens who do something when the player attacks people near them. Each bystander takes one
// role, chosen by the core (kta_core::folk::resist_role) from who they are (sex, age, build), how
// far and on which side of the attacker they stand, how many able adults are about, how many have
// already stepped in, the weapon, whether he is reloading or already on the ground, and whether
// there is anywhere to run (a train car between stations):
//
//   flee     get away (on the street the crowd already runs; in the car, to the far end)
//   freeze   crouch where they are
//   film     phone up, keeping their distance
//   call     on the phone to 112: the wanted level rises at once and the police hurry
//   fight    rush him, grab and punch; two or more at him pin him to the ground until the police
//            come (on the street) or the doors open at the next station (in the car)
//   tackle   against a gun: from behind, or while he reloads, someone goes for him
//
// People who are hit may hit back (the same decision, from where they stand). Calm again, those
// taken from the car go back to it and those from the street walk on.
import { resist_role } from '../wasm/kta_wasm';
import type { People, Walker } from '../render/humans';
import type { Play } from './play';
import type { Victim } from './victims';
import { level } from './level';
import type { WeaponId } from './arsenal';

export const ROLE_NAME = ['flee', 'freeze', 'film', 'call', 'fight', 'tackle'] as const;
const FLEE = 0, FREEZE = 1, FILM = 2, CALL = 3, FIGHT = 4, TACKLE = 5;
type Role = 0 | 1 | 2 | 3 | 4 | 5;

/** Weapon classes of the core's decision (folk::W_*). */
// (a bat or a pipe is taken like a stun gun: fewer step in; a bottle or a stone like fists)
const WEAPON: Record<WeaponId, number> = { fist: 0, stungun: 1, gasgun: 2, revolver: 3, pistol: 3, smg: 3, shotgun: 3, rifle: 3, c4: 4, bat: 1, pipe: 1, umbrella: 0, grenade: 4, molotov: 4, bottle: 0, brick: 0 };
const DECADE: Record<string, number> = { child: 1, '10s': 1, '20s': 2, '30s': 3, '40s': 4, '50s': 5, '60s': 6, '70up': 7 };
const BUILD: Record<string, number> = { adult: 0, young: 1, heavy: 2, old: 3, child: 4 };

/** The train car's passengers as play.ts and this module see them (sim/metro.ts Ride). */
export interface TrainFolk {
  readonly inside: boolean;
  targets(): { id: number; x: number; y: number; z: number; seed: number; seated: boolean }[];
  takeOut(id: number): (Walker & { seat: number }) | null;
  keepIn(x: number, z: number): [number, number];
  readonly floorY: number;
  readonly doorsOpen: boolean;
  givePassenger(x: number, z: number, yaw: number, seed: number, seat: number): void;
}

export interface ResistDeps {
  play: Play;
  people: People;
  game: { resolve_circle(x: number, z: number, r: number): Float32Array | number[]; ground_y(x: number, z: number): number };
  train: TrainFolk;
  /** Another scene is running its own bystanders (play/provoke.ts): stay out of it. */
  busy(): boolean;
}

interface Part {
  v: Victim;
  role: Role;
  /** Seconds in the role; reaction delay left; next punch; the place they head for. */
  t: number;
  wait: number;
  punch: number;
  car: boolean;
  seat: number;
  spot?: [number, number];
  /** Touching the attacker this long (s). */
  touch: number;
  rang?: boolean;
  /** Health when they took the role (struck since: out of it, unless a fighter). */
  hp0: number;
}

export class Resist {
  private parts: Part[] = [];
  private seen = new WeakSet<Victim>();
  /** Seconds since the last violence (the scene calms down when long enough), recruiting pause. */
  private quiet = 99;
  private cd = 0;
  private weapon = 0;
  private reported = false;
  private pinT = 0;
  private told = false;
  private pv = new Float32Array(6);
  /** Per scene: how many took each role (debug, the acceptance runs). */
  counts = [0, 0, 0, 0, 0, 0];
  /** Last scene's numbers (kept after it ends). */
  last: { counts: number[]; pinned: number; arrested: boolean; car: boolean } | null = null;
  private inCar = false;
  private arrested = false;

  constructor(private d: ResistDeps) {}

  /** Play reports violence by the player at (x, y, z) with weapon `w` (a blow landed, a shot). */
  violence(x: number, z: number, w: WeaponId) {
    this.quiet = 0;
    this.weapon = WEAPON[w] ?? 0;
    if (this.d.busy() || this.cd > 0) return;
    this.cd = 1.2;
    this.recruit(x, z);
  }

  /** Who is about: candidates with their profile and distance (car passengers or the street). */
  private recruit(ax: number, az: number) {
    const { play, people, train } = this.d;
    const { cv, y: cy } = play.crowdNow;
    const face = this.pv[3];
    type Cand = { x: number; z: number; d: number; male: boolean; decade: number; build: number; car?: number; ped?: number; vic?: Victim; seed: number };
    const cands: Cand[] = [];
    const prof = (kind: number | undefined, seed: number) => {
      const k = kind !== undefined ? people.kindInfo(kind) : null;
      const style = k?.style ?? 'adult';
      const decade = style === 'young' ? 2 : style === 'heavy' ? 4 : style === 'old' ? 7 : style === 'child' ? 1 : 3 + Math.floor(((seed * 13.7) % 1) * 2);
      return { male: (k?.sex ?? 'm') === 'm', decade, build: BUILD[style] ?? 0 };
    };
    if (train.inside) {
      this.inCar = true;
      for (const t of train.targets()) {
        const d = Math.hypot(t.x - ax, t.z - az);
        if (d > 13) continue;
        const look = people.riderLook(t.seed);
        cands.push({ x: t.x, z: t.z, d, ...prof(look?.kind, t.seed), car: t.id, seed: t.seed });
      }
    } else {
      this.inCar = false;
      for (let i = 0, k = 0; k < cv.length; i++, k += 4) {
        if (!(cv[k] < 1e5)) continue;
        const dx = cv[k] - ax, dz = cv[k + 1] - az;
        if (Math.abs(dx) > 16 || Math.abs(dz) > 16) continue;
        const d = Math.hypot(dx, dz);
        if (d > 16 || Math.abs((cy[i] ?? this.pv[1]) - this.pv[1]) > 2.5 || play.victims.of(i) || people.sitW[i] > 0) continue;
        const p = people.profileOf(i);
        cands.push({ x: cv[k], z: cv[k + 1], d, male: p.sex === 'm', decade: DECADE[p.age] ?? 3, build: BUILD[p.style] ?? 0, ped: i, seed: (i * 0.618) % 1 });
      }
    }
    // Those already frightened or hurt nearby (not held by someone else, not on the ground).
    for (const v of play.victims.list) {
      if (v.held || v.dead || v.st === 'stagger' || this.parts.some((p) => p.v === v) || v.st === 'down' || v.st === 'fall' || v.st === 'fly' || v.st === 'up') continue;
      const d = Math.hypot(v.x - ax, v.z - az);
      if (d > 12 || this.seen.has(v)) continue;
      cands.push({ x: v.x, z: v.z, d, ...prof(v.kind, v.seed), vic: v, seed: v.seed });
    }
    cands.sort((a, b) => a.d - b.d);
    const pick = cands.slice(0, train.inside ? 24 : 14);
    if (!pick.length) return;
    const allies = pick.filter((c) => c.build !== 3 && c.build !== 4 && c.decade >= 1 && c.decade <= 6).length;
    let fighters = this.parts.filter((p) => p.role === FIGHT || p.role === TACKLE).length;
    const down = play.stunT > 0 || play.heldT > 0;
    const reloading = play.arsenal.reloadT > 0;
    const fx = Math.sin(face), fz = Math.cos(face);
    const decided: { c: Cand; role: Role }[] = [];
    for (const c of pick) {
      const dx = c.x - ax, dz = c.z - az, dd = Math.hypot(dx, dz) || 1;
      const behind = (dx * fx + dz * fz) / dd < -0.2;
      // Once he is held down the gun no longer points anywhere: more join in.
      const w = down && this.weapon === 3 ? 0 : this.weapon;
      const role = resist_role(c.male, c.decade, c.build, c.d, behind, allies, fighters, w, reloading, down, train.inside, Math.random(), Math.random()) as Role;
      if (role === FIGHT || role === TACKLE) fighters++;
      decided.push({ c, role });
    }
    // Car places shift as people leave them (indices): take the highest ids first.
    decided.sort((a, b) => (b.c.car ?? -1) - (a.c.car ?? -1));
    for (const { c, role } of decided) {
      this.counts[role]++;
      let v: Victim | null = null, seat = -1;
      if (c.car !== undefined) {
        const w = train.takeOut(c.car);
        if (!w) continue;
        seat = w.seat;
        v = play.victims.adopt(w, true);
        v.stay = true;
        v.keep = (x, z) => train.keepIn(x, z);
        v.y = train.floorY;
        v.cash = 0;
      } else if (c.ped !== undefined) {
        // On the street those getting away are already running with the crowd.
        if (role === FLEE) continue;
        const k = c.ped * 4;
        v = play.victims.take(c.ped, cv[k], cy[c.ped] ?? this.pv[1], cv[k + 1], cv[k + 2]);
        cv[k] = cv[k + 1] = 1e6;
      } else v = c.vic ?? null;
      if (!v) continue;
      this.seen.add(v);
      this.join(v, role, c.car !== undefined, seat, c.d);
    }
  }

  private join(v: Victim, role: Role, car: boolean, seat: number, d: number) {
    const px = this.pv[0], pz = this.pv[2];
    v.tx = px;
    v.tz = pz;
    v.life = Math.max(v.life, 20);
    const p: Part = { v, role, t: 0, wait: 0, punch: 0.4, car, seat, touch: 0, hp0: v.hp };
    if (role === FREEZE) {
      v.held = false;
      v.st = 'cower';
      v.t = 0;
    } else if (role === FLEE && !car) {
      v.held = false;
      v.st = 'flee';
      v.t = 0;
    } else {
      v.held = true;
      v.st = 'flee';
      v.v = 0;
      v.cower = 0;
      v.flinch = 0;
      // A moment to take it in: those close react first.
      p.wait = role === FIGHT ? 0.3 + d * 0.12 + Math.random() * 0.8 : role === TACKLE ? 0.2 : 0.2 + Math.random() * 1.2;
      if (role === FLEE) {
        // To the far end of the car, away from him.
        const s = v.z >= pz ? 1 : -1;
        p.spot = this.d.train.keepIn(v.x * 0.3 + px * 0.7 + (Math.random() - 0.5), v.z + s * 30);
      }
    }
    this.parts.push(p);
  }

  /** Hit back: someone struck, still on their feet and up for it, goes for the attacker. */
  private struck() {
    const { play, people } = this.d;
    for (const v of play.victims.list) {
      if (v.st !== 'stagger' || v.held || v.dead || this.seen.has(v) || this.parts.some((p) => p.v === v)) continue;
      this.seen.add(v);
      if (v.hp < 45) continue;
      const k = v.kind !== undefined ? people.kindInfo(v.kind) : null;
      const style = k?.style ?? 'adult';
      const decade = style === 'young' ? 2 : style === 'old' ? 7 : style === 'child' ? 1 : 3;
      const others = this.parts.filter((p) => p.role === FIGHT).length;
      const role = resist_role((k?.sex ?? 'm') === 'm', decade, BUILD[style] ?? 0, 0, false, 1 + others, others, this.weapon, false, false, !!v.stay, Math.random(), Math.random());
      if (role !== FIGHT) continue;
      this.counts[FIGHT]++;
      const p: Part = { v, role: FIGHT, t: 0, wait: 0.7, punch: 0.3, car: !!v.keep, seat: (v as Victim & { seat?: number }).seat ?? -1, touch: 0, hp0: v.hp };
      this.parts.push(p);
    }
  }

  private move(v: Victim, car: boolean, dx: number, dz: number) {
    if (car || v.under) {
      v.x += dx;
      v.z += dz;
      if (v.keep) [v.x, v.z] = v.keep(v.x, v.z);
      return;
    }
    [v.x, v.z, v.y] = level.put(v.x + dx, v.z + dz, v.y, 0.3);
  }

  private turnTo(v: Victim, yaw: number, dt: number, rate = 8) {
    const e = Math.atan2(Math.sin(yaw - v.yaw), Math.cos(yaw - v.yaw));
    v.yaw += Math.max(-rate * dt, Math.min(rate * dt, e));
  }

  update(dt: number, pv: Float32Array) {
    this.pv.set(pv.subarray(0, 6));
    const { play, train } = this.d;
    this.cd = Math.max(0, this.cd - dt);
    this.quiet += dt;
    // Off the train: everyone of the car stays behind with it.
    if (!train.inside) {
      for (const v of [...play.victims.list]) if (v.keep) play.victims.drop(v);
      this.parts = this.parts.filter((p) => !p.car);
    }
    if (this.parts.length === 0 && this.quiet > 3) {
      this.pinT = 0;
      this.told = false;
      return;
    }
    // Behind a wheel or a stick: out of their hands (those going for him run).
    if (play.driving || play.aloft) {
      this.pinT = 0;
      this.parts = this.parts.filter((p) => {
        if (p.role !== FIGHT && p.role !== TACKLE) return true;
        if (p.v.held) {
          p.v.held = false;
          p.v.upper = undefined;
          p.v.prop = undefined;
          p.v.st = 'flee';
          p.v.t = 0;
        }
        return false;
      });
    }
    if (!this.d.busy()) this.struck();
    const px = pv[0], pz = pv[2];
    const down = play.stunT > 0;
    // Those at him right now (for pinning him down).
    let atHim = 0;
    for (const p of this.parts) if ((p.role === FIGHT || p.role === TACKLE) && p.touch > 1.2 && p.v.held) atHim++;
    for (let n = this.parts.length - 1; n >= 0; n--) {
      const p = this.parts[n], v = p.v;
      if (!play.victims.list.includes(v) || v.dead) {
        this.parts.splice(n, 1);
        continue;
      }
      if (!v.held) {
        // Struck or frightened (victims.ts drives them meanwhile). Fighters still able come back at him.
        const fighter = p.role === FIGHT || p.role === TACKLE;
        const scared = v.hp >= p.hp0 - 0.5 && (v.st === 'flee' || v.st === 'cower');
        if (fighter && v.hp > 35 && (v.st === 'flee' || v.st === 'cower') && v.t > 0.3) {
          v.held = true;
          v.cower = 0;
          v.flinch = 0;
          p.wait = 0.4;
          p.touch = 0;
        } else if (scared && (p.role === CALL || p.role === FILM || (p.role === FLEE && p.car))) {
          // Startled by another shot but not hurt: they carry on (the caller crouched lower).
          v.held = true;
          v.flinch = 0;
          v.st = 'flee';
        } else if (p.role !== FREEZE && !(p.role === FLEE && !p.car)) {
          v.upper = undefined;
          v.prop = undefined;
          if (!fighter || v.st === 'down' || v.st === 'fall' || v.st === 'fly' || v.hp <= 35) {
            // Out of it: victims.ts has them (they get away, or lie there).
            if (v.st !== 'stagger') this.parts.splice(n, 1);
          }
          continue;
        } else continue;
      }
      p.t += dt;
      const dx = px - v.x, dz = pz - v.z, d = Math.hypot(dx, dz) || 1e-3;
      const toHim = Math.atan2(dx, dz);
      v.flinch = 0;
      if (p.wait > 0) {
        p.wait -= dt;
        v.v = 0;
        this.turnTo(v, toHim, dt, 5);
        continue;
      }
      switch (p.role) {
        case FIGHT:
        case TACKLE: {
          // A tackler waits for his back or the reload; then goes like a fighter.
          if (p.role === TACKLE && !down) {
            const fx = Math.sin(pv[3]), fz = Math.cos(pv[3]);
            const behind = (-dx * fx - dz * fz) / d < -0.1;
            if (!behind && play.arsenal.reloadT <= 0 && p.t < 20) {
              v.v = 0;
              v.cower = 0.5;
              this.turnTo(v, toHim, dt);
              break;
            }
            v.cower = 0;
          }
          if (d > 0.72) {
            p.touch = Math.max(0, p.touch - dt);
            v.v = Math.min(p.role === TACKLE ? 5 : 4.2, v.v + dt * 7);
            this.turnTo(v, toHim, dt, 10);
            const s = Math.min(d - 0.6, v.v * dt);
            this.move(v, p.car, (dx / d) * s, (dz / d) * s);
            // Keep clear of the others going for him.
            for (const o of this.parts) {
              if (o === p || !o.v.held) continue;
              const ex = v.x - o.v.x, ez = v.z - o.v.z, e = Math.hypot(ex, ez);
              if (e < 0.5 && e > 1e-3) this.move(v, p.car, (ex / e) * (0.5 - e) * 0.5, (ez / e) * (0.5 - e) * 0.5);
            }
            v.upper = d < 2.5 ? { clip: 'guard', u: 0.5, w: Math.min(1, (2.5 - d) / 1.5) } : undefined;
            break;
          }
          // At him: grab and punch, or (with others) pin him down.
          v.v = 0;
          p.touch += dt;
          this.turnTo(v, toHim, dt, 10);
          if (p.role === TACKLE && p.touch < dt * 1.5) {
            play.pin(3);
            play.jolt(4, toHim, 0.2);
            this.rang(p, '시민이 제압');
          }
          if (down || atHim >= 2) {
            v.upper = { clip: 'press', u: (p.t * 0.6) % 1, w: 1 };
            v.cower = 0.6;
            if (atHim >= 2 || p.role === TACKLE) {
              play.pin(1.2);
              this.pinT += dt / Math.max(1, atHim);
              if (!this.told) {
                this.told = true;
                this.rang(p, '시민들이 제압');
                play.toast(this.inCar ? '승객들이 붙잡아 눌렀습니다 · 다음 역에서 경찰에 넘깁니다' : '시민들이 붙잡아 눌렀습니다 · 경찰이 오고 있습니다');
              }
            }
          } else {
            v.cower = 0;
            v.upper = { clip: 'grab', u: (p.t * 1.1) % 1, w: 1 };
            play.heldT = Math.max(play.heldT, 0.5);
            p.punch -= dt;
            if (p.punch <= 0) {
              p.punch = 0.8 + Math.random() * 0.7;
              play.jolt(4, toHim, 0.12);
            }
          }
          break;
        }
        case CALL: {
          v.v = 0;
          v.upper = { clip: 'call', u: (p.t / 4) % 1, w: Math.min(1, p.t * 2) };
          v.prop = 'ear';
          // Against a gun, crouched behind what cover there is.
          v.cower = this.weapon >= 3 ? 0.55 : 0;
          // Turned half away, a hand over the other ear.
          this.turnTo(v, toHim + 2.2, dt, 3);
          if (d < 4) this.move(v, p.car, (-dx / d) * dt * 0.8, (-dz / d) * dt * 0.8);
          if (!p.rang && p.t > 3 + ((v.seed * 31.7) % 1) * 3) this.rang(p, '시민 112 신고');
          break;
        }
        case FILM: {
          v.v = d < 3.5 ? 0.8 : 0;
          v.upper = { clip: 'phone', u: 0.5, w: Math.min(1, p.t * 1.5) };
          v.prop = 'phone';
          this.turnTo(v, toHim, dt, 4);
          if (d < 3.5) this.move(v, p.car, (-dx / d) * dt * 0.8, (-dz / d) * dt * 0.8);
          break;
        }
        case FLEE: {
          // In the car: to the far end, then crouch there.
          const [sx, sz] = p.spot ?? [v.x, v.z];
          const ex = sx - v.x, ez = sz - v.z, e = Math.hypot(ex, ez);
          if (e < 0.3 || p.t > 8) {
            v.held = false;
            v.st = 'cower';
            v.t = 0;
            v.v = 0;
            break;
          }
          v.v = Math.min(3.2, v.v + dt * 6);
          this.turnTo(v, Math.atan2(ex, ez), dt, 9);
          const s = Math.min(e, v.v * dt);
          this.move(v, p.car, (ex / e) * s, (ez / e) * s);
          break;
        }
      }
    }
    // Held down in the car when the doors open: handed to the police on the platform.
    if (this.inCar && down && this.pinT > 0.5 && train.doorsOpen && !this.arrested) {
      this.arrested = true;
      play.citizenArrest('승객들에게 제압되어 역에서 경찰에 인계되었습니다');
    }
    // Calm again: nobody hurt for a while and he is not held.
    if ((this.quiet > 25 && !down) || this.pinT > (this.inCar ? 240 : 45)) this.end();
  }

  /** Someone gets through to 112: the wanted level rises at once (the first call), the police hurry. */
  private rang(p: Part, why: string) {
    p.rang = true;
    const { play } = this.d;
    if (!this.reported) play.report(Math.max(2, play.stars), why);
    else play.report(play.stars, why);
    this.reported = true;
  }

  /** The scene is over: the car's people go back to their places, the street's walk on. */
  end() {
    const { play, train } = this.d;
    this.last = { counts: [...this.counts], pinned: +this.pinT.toFixed(1), arrested: this.arrested, car: this.inCar };
    for (const p of this.parts) {
      const v = p.v;
      v.upper = undefined;
      v.prop = undefined;
      if (p.car && train.inside && !v.dead && v.st !== 'down' && v.st !== 'fall') {
        play.victims.drop(v);
        train.givePassenger(v.x, v.z, v.yaw, v.seed, p.seat);
        continue;
      }
      if (v.held) {
        v.held = false;
        v.st = 'flee';
        v.t = 0;
        v.life = 6;
      }
    }
    // Those of the car crouching where they were: back up and to their places too.
    if (train.inside) {
      for (const v of [...play.victims.list]) {
        if (!v.keep || v.dead || v.st !== 'cower' || v.held) continue;
        play.victims.drop(v);
        train.givePassenger(v.x, v.z, v.yaw, v.seed, (v as Victim & { seat?: number }).seat ?? -1);
      }
    }
    this.parts = [];
    this.counts = [0, 0, 0, 0, 0, 0];
    this.reported = false;
    this.arrested = false;
    this.pinT = 0;
    this.told = false;
  }

  /** Debug: the scene now (roles taken, who is where). */
  state() {
    const by = [0, 0, 0, 0, 0, 0];
    for (const p of this.parts) by[p.role]++;
    return {
      counts: Object.fromEntries(ROLE_NAME.map((n, k) => [n, this.counts[k]])),
      active: Object.fromEntries(ROLE_NAME.map((n, k) => [n, by[k]])),
      pinned: +this.pinT.toFixed(1),
      quiet: +this.quiet.toFixed(1),
      car: this.inCar,
      last: this.last ? { ...this.last, counts: Object.fromEntries(ROLE_NAME.map((n, k) => [n, this.last!.counts[k]])) } : null,
    };
  }
}
