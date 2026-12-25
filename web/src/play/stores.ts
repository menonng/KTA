// The street convenience stores as the player meets them (render/storefront.ts builds them):
// walked into by the real doorway, the clerk behind the counter greets him, E at the counter
// opens the same goods panel as the station shops (play/shopping.ts), and the bag fills the same.
//
// A gun pointed at the clerk is a robbery: hands up, a moment, then the till's cash handed over
// and a 112 call (wanted level); after that the clerk ducks behind the counter and is like any
// other bystander (play/victims.ts: they can be struck or shot). Violence near the store (the
// wanted level rising) sends the clerk down too. A store whose clerk is gone sells nothing until
// the player has been away long enough for the store to be built again (the next shift).
//
// The glass front breaks like any shop window (play/glass.ts, the building's façade panes): a
// broken pane in front of a store opens the front there, and one can step in through it.
import type * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { Walker } from '../render/humans';
import type { Play } from './play';
import type { Shopping } from './shopping';
import type { Climb } from './climb';
import type { Victim } from './victims';
import { level } from './level';
import { won } from './goods';
import { Storefronts, type StoreSite, type StreetCvs } from '../render/storefront';

export interface StoreDeps {
  game: Game;
  scene: THREE.Scene;
  play: Play;
  shopping: Shopping;
  climb: Climb;
  list: readonly StreetCvs[];
  /** Aiming a gun (right mouse with a ranged weapon). */
  aiming(): boolean;
  /** The broken glass (play/glass.ts), once made. */
  panes(): { key: string; broken: boolean; x: number; y: number; z: number; hw: number }[];
  toast(text: string, ms?: number): void;
  sound(name: string, vol?: number): void;
  /** The doorways' list (play/gaps.ts). */
  gaps?: (g: number[]) => void;
}

/** What one store's clerk is up to. */
interface Clerk {
  w: Walker;
  /** Handed to play/victims.ts (struck, shot, ducked): no longer this module's. */
  gone: boolean;
  robT: number;
  robbed: boolean;
  bowT: number;
  greetT: number;
  jobT: number;
  said: boolean;
}

const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Stores {
  readonly fronts: Storefronts;
  private clerks = new Map<StoreSite, Clerk>();
  private atCounter: StoreSite | null = null;
  private inside: StoreSite | null = null;
  /** Is the player in a store? */
  get entered() {
    return !!this.inside;
  }
  private paneT = 0;
  private stars = 0;
  private forceAim = 0;
  /** Debug counters. */
  stats = { entered: 0, bought: 0, robbed: 0, brokenIn: 0, lastCash: 0 };

  constructor(private d: StoreDeps) {
    this.fronts = new Storefronts(d.scene, d.game, d.list, d.gaps);
    d.climb.providers.push((x, z) => this.fronts.solidsNear(x, z));
  }

  private clerkOf(s: StoreSite): Clerk | null {
    if (!s.clerk) return null;
    let c = this.clerks.get(s);
    if (!c || c.w !== s.clerk) {
      c = { w: s.clerk, gone: false, robT: 0, robbed: false, bowT: 0, greetT: 0, jobT: Math.random() * 20, said: false };
      this.clerks.set(s, c);
    }
    return c;
  }

  /** The clerk let go to play/victims.ts: ducked behind the counter (they may get up and run later). */
  private release(c: Clerk) {
    if (c.gone) return;
    c.gone = true;
    c.w.act = undefined;
    c.w.upper = undefined;
    const v = this.d.play.victims.adopt(c.w as unknown as Victim, false);
    v.stay = true;
    v.st = 'cower';
    v.t = 0;
    v.life = 60;
  }

  /** Each frame (after the climb layer). */
  update(dt: number, pv: Float32Array, camera: THREE.Camera) {
    const { play } = this.d;
    const px = pv[0], pz = pv[2], yaw = pv[3];
    this.fronts.update(dt, px, pz, camera);
    for (const [s] of this.clerks) if (!s.group) this.clerks.delete(s);

    // in a store's room
    const inside = this.fronts.at(px, pz, 0.05);
    if (inside !== this.inside && inside) this.stats.entered++;
    this.inside = inside;

    // violence nearby (the wanted level went up): the clerks there duck
    const stars = play.stars;
    if (stars > this.stars && level.with(0)) for (const [s, c] of this.clerks) if (!c.gone && !c.robbed && Math.hypot(s.x - px, s.z - pz) < 25) this.release(c);
    this.stars = stars;
    this.forceAim = Math.max(0, this.forceAim - dt);

    for (const s of this.fronts.sites) {
      const c = s.group ? this.clerkOf(s) : null;
      if (!c || c.gone) continue;
      const w = c.w;
      const dx = px - w.x, dz = pz - w.z, dist = Math.hypot(dx, dz);
      const near = level.room() && (this.fronts.inside(s, px, pz, -0.4) || (dist < 6 && this.fronts.local(s, px, pz)[1] > -3));
      // a gun on the clerk: hands up, then the till
      const toClerk = Math.atan2(-dx, -dz);
      const aimed = near && dist < 9 && (this.forceAim > 0 || (this.d.aiming() && Math.abs(wrap(yaw - toClerk)) < 0.45));
      if (aimed && !c.robbed) {
        if (c.robT === 0) this.d.toast(`점원: ${pick(['사, 살려 주세요! 다 드릴게요!', '자, 잠깐만요! 쏘지 마세요!', '드릴게요, 드릴게요…!'])}`, 2600);
        c.robT += dt;
        if (c.robT > 2.2) {
          c.robbed = true;
          const cash = Math.round((60000 + Math.random() * 190000) / 1000) * 1000;
          play.money += cash;
          this.stats.robbed++;
          this.stats.lastCash = cash;
          this.d.sound('cash', 0.7);
          this.d.toast(`계산대 현금 ${won(cash)}을 받았습니다`, 2800);
          play.report(2, '편의점 강도');
          this.stars = play.stars;
        }
      } else if (!c.robbed) c.robT = Math.max(0, c.robT - dt * 0.5);
      if (c.robbed && !aimed && c.robT > 2.2) {
        // the gun lowered: down behind the counter
        c.robT += dt;
        if (c.robT > 3.4) this.release(c);
      } else if (c.robbed) c.robT = Math.max(c.robT, 2.21);

      // what the body does
      let want = Math.atan2(-s.tx, -s.tz); // towards the door side (-u), the counter's front
      if (c.robT > 0) {
        w.upper = { clip: 'guard', u: 0.5, w: Math.min(1, c.robT * 3) };
        w.act = undefined;
        want = toClerk + Math.PI;
      } else {
        w.upper = undefined;
        if (c.bowT > 0) {
          c.bowT -= dt;
          w.act = { clip: 'bow', u: 1 - Math.max(0, c.bowT) / 1.6, w: 1, once: true };
          if (c.bowT <= 0) w.act = undefined;
          want = toClerk + Math.PI;
        } else if (near && dist < 5) {
          w.act = undefined;
          want = toClerk + Math.PI;
        } else {
          // between customers: the counter wiped, the phone
          c.jobT += dt;
          const ph = c.jobT % 26;
          w.act = ph < 9 ? { clip: 'wipe', u: (c.jobT / 3) % 1, w: Math.min(1, ph * 2, (9 - ph) * 2) } : undefined;
        }
      }
      w.yaw += Math.max(-3 * dt, Math.min(3 * dt, wrap(want - w.yaw)));
      // the greeting as he comes in
      c.greetT -= dt;
      if (inside === s && c.greetT <= 0 && !c.robbed && c.robT === 0) {
        c.greetT = 25;
        c.bowT = 1.6;
        this.d.toast(`점원: ${pick(['어서 오세요~', '어서 오세요!', '네, 어서 오세요~'])}`, 1800);
      }
      if (inside !== s && dist > 12) c.greetT = Math.min(c.greetT, 0);
    }

    // at a counter (the customer's place): the goods on E
    let at: StoreSite | null = null;
    for (const s of level.room() ? this.fronts.sites : []) {
      if (!s.point) continue;
      if (Math.hypot(s.point.x - px, s.point.z - pz) < 1.5 && Math.abs(pv[1] - (s.y - 0.03)) < 1.2) at = s;
    }
    if (at && at !== this.atCounter) this.d.toast(`${at.name} · E: 물건 보기`, 2200);
    if (!at && this.atCounter) this.d.shopping.closeAt();
    this.atCounter = at;

    // broken panes in front of a store: the front open there
    this.paneT -= dt;
    if (this.paneT <= 0) {
      this.paneT = 0.4;
      const built = this.fronts.sites.filter((s) => s.group && Math.hypot(s.x - px, s.z - pz) < 30);
      if (built.length) {
        for (const p of this.d.panes()) {
          if (!p.broken) continue;
          for (const s of built) {
            const [u, v] = this.fronts.local(s, p.x, p.z);
            if (Math.abs(v) > 0.6 || Math.abs(u) > s.hw + 0.6 || p.y - s.y > 3.2 || p.y < s.y - 0.3) continue;
            if (this.fronts.breakFront(s, u - p.hw, u + p.hw)) {
              this.stats.brokenIn++;
              const c = this.clerks.get(s);
              if (c && !c.gone) this.release(c);
            }
          }
        }
      }
    }
  }

  /** E on foot: a store's counter. False when not at one. */
  interact(): boolean {
    const s = this.atCounter;
    if (!s) return false;
    const c = this.clerkOf(s);
    if (!c || c.gone || c.robbed) {
      this.d.toast(`${s.name} · 계산대에 아무도 없습니다`, 2000);
      return true;
    }
    this.d.shopping.openAt(
      s.name,
      'cvs',
      '편의점 · 24시간',
      () => {
        this.stats.bought++;
        c.bowT = 1.6;
        this.d.toast(`점원: ${pick(['감사합니다~ 안녕히 가세요.', '봉투 필요하세요? 감사합니다!', '감사합니다!'])}`, 1800);
      },
      () => (c.gone || c.robbed ? '계산대에 아무도 없습니다' : ''),
    );
    return true;
  }

  /** The clerks still behind their counters, for the people layer. */
  walkers(px: number, pz: number): Walker[] {
    const out: Walker[] = [];
    for (const [s, c] of this.clerks) if (!c.gone && s.group && Math.abs(s.x - px) < 60 && Math.abs(s.z - pz) < 60) out.push(c.w);
    return out;
  }

  cameraClamp(cam: THREE.Vector3, target: THREE.Vector3) {
    return this.fronts.cameraClamp(cam, target);
  }

  // ------------------------------------------------------------------ debug
  near(px: number, pz: number) {
    return this.fronts.near(px, pz).map((q) => {
      const s = this.fronts.sites[q.k];
      const c = this.clerks.get(s);
      return { ...q, clerk: c ? (c.gone ? 'gone' : c.robbed ? 'robbed' : 'in') : null };
    });
  }

  /** Debug: into store k (built at once), standing inside the door facing in. */
  enter(k: number) {
    const s = this.fronts.sites[k];
    if (!s) return null;
    if (!s.group) this.fronts.ensure(s);
    const [x, z] = this.fronts.world(s, s.du, 1.4);
    this.d.game.place_player(x, z, Math.atan2(s.nx, s.nz), 0);
    return { k, name: s.name, x: +x.toFixed(2), z: +z.toFixed(2), door: this.fronts.world(s, s.du, -1.5).map((v) => +v.toFixed(2)), counter: s.point ? [+s.point.x.toFixed(2), +s.point.z.toFixed(2)] : null };
  }

  /** Debug: hold up the store the player is in or at for a few seconds (as if aiming). */
  rob() {
    this.forceAim = 3;
    return true;
  }

  state() {
    const s = this.inside ?? this.atCounter;
    const c = s ? this.clerks.get(s) : null;
    return { inside: this.inside?.name ?? null, counter: this.atCounter?.name ?? null, clerk: c ? { gone: c.gone, robbed: c.robbed, robT: +c.robT.toFixed(2) } : null, open: s ? s.open.map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)]) : null, ...this.stats, fronts: this.fronts.stats };
  }
}
