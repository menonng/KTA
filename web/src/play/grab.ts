// Holding someone (loaded a few seconds in, play/acts.ts): E held down for 0.4 s behind or beside
// a person on their feet takes them by the arms. Walking drags them along in front, E lets go (they
// run), a left click with no gun shoves them away to the ground. With a gun out the person held is
// a shield: the police hold their fire and shout (play.ts `shielded`), and a hostage seen by
// anyone is reported at three stars. The person held struggles (the flail clip over their stance)
// and now and then twists free; a blow to them, to the player, or getting into anything lets go.
// Nothing graphic: no strangling, no blows while held.
import type { Game } from '../wasm/kta_wasm.js';
import type { Play } from './play';
import type { Victim } from './victims';
import { level } from './level';

export interface GrabDeps {
  game: Game;
  play: Play;
  toast: (t: string, ms?: number) => void;
}

/** Reach (m) and the cone ahead (cos) within which someone can be taken hold of. */
const REACH = 1.15;
const CONE = 0.45;
/** Held at this distance in front of the hero's hips (m). */
const HOLD_AT = 0.5;

export class Grab {
  v: Victim | null = null;
  private t = 0;
  private reported = false;
  private struggle = 0;
  readonly count = { grabs: 0, released: 0, shoved: 0, escaped: 0, refused: 0 };

  constructor(private d: GrabDeps) {}

  /** Someone on their feet within reach ahead of the hero (taking a crowd pedestrian out of the crowd). */
  private target(pv: ArrayLike<number>): { v: Victim | null; ped: number; facing: boolean } | null {
    const { play } = this.d;
    const px = pv[0], py = pv[1], pz = pv[2], fx = Math.sin(pv[3]), fz = Math.cos(pv[3]);
    let best: { v: Victim | null; ped: number; d: number; yaw: number } | null = null;
    const look = (x: number, y: number, z: number, yaw: number, v: Victim | null, ped: number) => {
      if (Math.abs(y - py) > 0.8) return;
      const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
      if (d > REACH || d < 0.05 || (dx * fx + dz * fz) / d < CONE) return;
      if (!best || d < best.d) best = { v, ped, d, yaw };
    };
    for (const v of play.victims.list) {
      if (v.dead || v.held || v.rag || v.st === 'down' || v.st === 'fly' || v.st === 'fall' || v.under) continue;
      look(v.x, v.y, v.z, v.yaw, v, -1);
    }
    const { cv, y } = play.crowdNow;
    for (let i = 0, k = 0; k < cv.length; i++, k += 4) {
      if (!(cv[k] < 1e5) || Math.abs(cv[k] - px) > 2 || Math.abs(cv[k + 1] - pz) > 2) continue;
      if (play.victims.of(i)) continue;
      look(cv[k], y[i] ?? py, cv[k + 1], cv[k + 2], null, i);
    }
    if (!best) return null;
    const b = best as { v: Victim | null; ped: number; d: number; yaw: number };
    // face to face: they see it coming and step back (from behind or the side only)
    const facing = Math.cos(b.yaw - pv[3]) < -0.55;
    return { v: b.v, ped: b.ped, facing };
  }

  /** Is there someone to take hold of (for the hint, and so a tap of E does not hail a taxi past them)? */
  near(pv: ArrayLike<number>) {
    return !this.v && !!this.target(pv);
  }

  /** E held long enough: take hold of whoever is in reach. */
  take(pv: ArrayLike<number>): boolean {
    const { play, game } = this.d;
    if (this.v || play.driving || play.riding || play.inMarket) return false;
    const t = this.target(pv);
    if (!t) return false;
    let v = t.v;
    if (t.facing) {
      this.count.refused++;
      this.d.toast('마주 보고 있어 뿌리칩니다 · 뒤나 옆에서 붙잡으세요', 1600);
      if (v) play.victims.scare(v, pv[0], pv[2]);
      else if (level.with(0)) game.scare_pedestrians(pv[0], pv[2], 3, 2);
      return true;
    }
    if (!v) {
      const { cv, y } = play.crowdNow;
      const k = t.ped * 4;
      v = play.victims.take(t.ped, cv[k], y[t.ped] ?? pv[1], cv[k + 1], cv[k + 2]);
      cv[k] = cv[k + 1] = 1e6;
    }
    v.held = true;
    v.st = 'cower';
    v.t = 0;
    v.life = Math.max(v.life, 30);
    v.vx = v.vz = 0;
    this.v = v;
    this.t = 0;
    this.reported = false;
    this.struggle = 1.5 + ((v.seed * 7.3) % 1) * 2.5;
    this.count.grabs++;
    // seen: an assault (with a gun out, the bystanders read it as a hostage taking and step back)
    play.onViolence?.(pv[0], pv[2], play.arsenal.cur);
    if (play.watchers(pv[0], pv[2]) >= 1) play.crime(1, '폭행 (붙잡기)');
    if (level.with(0)) game.scare_pedestrians(pv[0], pv[2], 8, 4);
    play.events.push({ k: 'swing' });
    this.d.toast('붙잡았습니다 · 걸으면 끌고 갑니다 · E 놓아주기 · 좌클릭 밀치기 · 총을 들면 방패', 3200);
    return true;
  }

  /** Let go: they run off. */
  release(why = '') {
    const v = this.v;
    if (!v) return;
    this.v = null;
    v.held = false;
    v.act = undefined;
    // (they run from the hero, just behind them)
    this.d.play.victims.scare(v, v.x - Math.sin(v.yaw), v.z - Math.cos(v.yaw));
    this.count.released++;
    if (why) this.d.toast(why, 1600);
  }

  /** Left click (no gun): shoved away to the ground. */
  shove(pv: ArrayLike<number>) {
    const v = this.v;
    const { play } = this.d;
    if (!v) return;
    this.v = null;
    v.held = false;
    v.act = undefined;
    play.victims.hit(v, 3, pv[3], { shove: 4.2, drop: true, lethal: false, tx: pv[0], tz: pv[2] });
    play.events.push({ k: 'swing' });
    play.onViolence?.(pv[0], pv[2], 'fist');
    this.count.shoved++;
  }

  /** The person held follows in front of the hero (after the core's step). */
  update(dt: number, pv: ArrayLike<number>) {
    const v = this.v;
    if (!v) return;
    const { play, game } = this.d;
    // let go by something else: struck, frightened (Victims.hit / scare clear `held`), dead
    if (!v.held || v.dead || !play.victims.list.includes(v)) {
      this.v = null;
      v.act = undefined;
      return;
    }
    if (play.driving || play.riding || play.state !== 'play' || play.stunT > 0 || play.staggerT > 0.3 || play.heldT > 0) {
      this.release();
      return;
    }
    this.t += dt;
    const fx = Math.sin(pv[3]), fz = Math.cos(pv[3]);
    const r = level.put(pv[0] + fx * HOLD_AT, pv[2] + fz * HOLD_AT, pv[1], 0.25);
    v.x = r[0];
    v.z = r[1];
    v.y = pv[1];
    v.yaw = pv[3];
    v.v = Math.min(1.4, pv[4]);
    // struggling: arms thrown about, harder in bursts
    const burst = 0.5 + 0.5 * Math.sin(this.t * 2.3 + v.seed * 9);
    v.act = { clip: 'flail', u: (this.t * 0.55 + v.seed) % 1, w: 0.25 + 0.3 * burst };
    // twisting free now and then (sooner when dragged at a run)
    this.struggle -= dt * (pv[4] > 3 ? 1.6 : 1) * (0.6 + burst);
    if (this.struggle <= 0) {
      if (Math.random() < 0.35) {
        this.count.escaped++;
        this.release('붙잡힌 사람이 몸을 비틀어 빠져나갔습니다');
        return;
      }
      this.struggle = 2 + Math.random() * 3;
    }
    // a gun at a hostage's head, seen: 112 at three stars
    if (this.shield && !this.reported && play.watchers(pv[0], pv[2], 25) >= 1) {
      this.reported = true;
      play.report(3, '인질극 신고');
    }
  }

  /** A gun out while holding someone: the police hold their fire. */
  get shield() {
    return !!this.v && this.d.play.arsenal.spec.ranged;
  }

  state() {
    const v = this.v;
    return { holding: !!v, t: +this.t.toFixed(2), shield: this.shield, at: v ? [+v.x.toFixed(2), +v.z.toFixed(2)] : null, ...this.count };
  }
}
