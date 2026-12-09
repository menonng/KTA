// House rules of the black markets (render/blackmarket.ts), kept by the dealer:
//
// - A weapon out in his basement (drawn, aimed, a fist squared up or thrown) gets a warning, counted
//   "(n/3)". Fists and stun guns get "지금 해보자는 겐가" and his fists up; after the third the shop is
//   shut for the visit. A gun or C4 after the third warning, or a shot fired or a charge set at any
//   time, and he pulls a submachine gun from under the counter and empties it into the player:
//   WASTED, the normal death and hospital. His prices are then half again as high on the player's
//   next visit to that market, once (kept with the save).
// - Coming down with a wanted level brings the police down the stair behind the player: an arrest
//   on the spot (the normal busted screen), and the market moves to another of its 동's doors
//   (the old one stays locked) and drops off the map.
//
// The lines are text (a speech bubble over the dealer); there is no generated voice for them yet.
import * as THREE from 'three';
import type { BlackMarket } from '../render/blackmarket';
import { lit } from '../render/blackmarket';
import { weaponModel } from '../render/handgun';
import type { Walker } from '../render/humans';
import { WEAPONS, type WeaponId } from './arsenal';

export interface GuardDeps {
  bm: BlackMarket;
  play: {
    state: 'play' | 'wasted' | 'busted';
    stars: number;
    arsenal: { cur: WeaponId; reloadT: number };
    gear: { shot(from: THREE.Vector3, to: THREE.Vector3, live: boolean): void };
    events: { k: string; v?: number }[];
    shake: number;
    staggerT: number;
    bust(note: string): void;
    execute(): void;
  };
  toast: (t: string, ms?: number) => void;
  scene: THREE.Scene;
  sayVoice: (group: string) => void;
}

const isGun = (w: WeaponId) => w === 'c4' || WEAPONS[w].ranged;
const GUN_LINES = ['총 내려놔.', '두 번 말 안 한다. 총 치워.', '마지막 경고다. 한 번만 더 꺼내 봐.'];

export class BmGuard {
  /** The 동s whose dealer charges half again on the next visit (once). */
  markup: string[] = [];
  /** This visit: the door, warnings given, the last offence (ms), shop shut, price factor. */
  private visit: { dong: string; warned: number; last: number; shut: boolean; k: number; inRoom: boolean } | null = null;
  private exec: { t: number; next: number; done: boolean } | null = null;
  private raid: { t: number; cops: Walker[]; dong: string; done: boolean } | null = null;
  /** A raided market moves once the busted screen is over. */
  private moveAfter: string | null = null;
  private stanceT = 0;
  private lastCur: WeaponId = 'fist';
  private lastAim = false;
  private smg: THREE.Group | null = null;
  private bubble: { el: HTMLDivElement; t: number; life: number } | null = null;
  private layer: HTMLDivElement;
  private v3 = new THREE.Vector3();
  /** Debug and tests: what happened, in order. */
  readonly log: string[] = [];

  constructor(private d: GuardDeps) {
    this.layer = document.createElement('div');
    this.layer.className = 'say-layer';
    (document.getElementById('hud') ?? document.body).appendChild(this.layer);
  }

  /** Price factor for the counter now. */
  get priceK() {
    return this.visit?.k ?? 1;
  }

  /** The dealer will not sell now (and says why), or null. */
  refusal(): string | null {
    if (this.exec || this.raid) return '…';
    if (this.visit?.shut) return '사장: "오늘 장사 끝났다. 나가."';
    return null;
  }

  /** The visit's warning count (debug). */
  get warned() {
    return this.visit?.warned ?? 0;
  }

  private say(text: string, ms = 2600) {
    this.bubble?.el.remove();
    const el = document.createElement('div');
    el.className = 'say say-agg';
    el.textContent = text;
    this.layer.appendChild(el);
    this.bubble = { el, t: 0, life: ms / 1000 };
    this.log.push(text);
  }

  /** A click with a weapon down there (from play.attack). */
  offense(how: 'swing' | 'fire' | 'place' | 'aim' | 'draw') {
    const v = this.visit;
    if (!v || this.exec || this.raid || this.d.play.state !== 'play') return;
    const w = this.d.play.arsenal.cur;
    if (how === 'fire' || how === 'place') return this.shoot();
    const now = performance.now();
    if (now - v.last < 1200) return;
    v.last = now;
    if (isGun(w) && how !== 'swing') {
      if (v.warned >= 3) return this.shoot();
      v.warned++;
      this.say(`${GUN_LINES[v.warned - 1]} (${v.warned}/3)`);
      this.d.toast(`사장의 경고 (${v.warned}/3) · 총을 넣으세요`, 2000);
    } else {
      v.warned = Math.min(3, v.warned + 1);
      this.say(`지금 해보자는 겐가 (${v.warned}/3)`);
      this.stanceT = 2.6;
      if (v.warned >= 3 && !v.shut) {
        v.shut = true;
        setTimeout(() => this.visit === v && this.say('오늘 장사 끝이다. 나가.'), 2700);
      }
    }
  }

  /** He has had enough: the submachine gun. */
  private shoot() {
    const v = this.visit!;
    this.exec = { t: 0, next: 0.45, done: false };
    if (!this.markup.includes(v.dong)) this.markup.push(v.dong);
    this.say('죽고 싶어 환장했구만.', 2200);
  }

  update(dt: number, aiming: boolean, camera: THREE.Camera, w: number, h: number) {
    const { bm, play } = this.d;
    const now = performance.now();
    // After the busted screen: the raided market has moved.
    if (this.moveAfter && play.state === 'play') {
      const dong = this.moveAfter;
      this.moveAfter = null;
      bm.relocate(dong);
      this.toast2(`${dong} 암시장이 단속 뒤 자리를 옮겼습니다 · 지도에서 지워졌습니다`);
      this.log.push(`moved ${dong}`);
    }
    const s = bm.inside;
    if (s && !this.visit && play.state === 'play') {
      this.visit = { dong: s.dong, warned: 0, last: 0, shut: false, k: 1, inRoom: false };
      this.lastCur = play.arsenal.cur;
      this.lastAim = aiming;
      if (play.stars > 0) {
        // The police came down behind.
        const cops: Walker[] = [];
        for (const u of [-0.25, 0.25]) {
          const p = bm.stairPoint(0.2, u);
          if (p) cops.push({ x: p[0], y: p[1], z: p[2], yaw: bm.roomYaw, v: 3.6, u: Math.random(), seed: 5100 + Math.floor(Math.random() * 400), scale: 1.0 });
        }
        this.raid = { t: 0, cops, dong: s.dong, done: false };
        this.say('짭새 달고 왔어?!', 2400);
        this.d.toast('경찰이 계단으로 따라 내려옵니다', 2000);
        this.log.push('raid');
      } else {
        if (this.markup.includes(s.dong)) {
          this.visit.k = 1.5;
          this.markup = this.markup.filter((q) => q !== s.dong);
          this.log.push('markup');
        }
        if (isGun(play.arsenal.cur)) {
          play.arsenal.cur = 'fist';
          play.arsenal.reloadT = 0;
          this.lastCur = 'fist';
          this.d.toast('사장: "연장은 집어넣고 들어와." · 무기를 넣었습니다', 2400);
        }
      }
    }
    const v = this.visit;
    if (v && !v.inRoom && bm.inRoom && !this.raid) {
      v.inRoom = true;
      if (v.k > 1) this.say('지난번 일 잊었어? 오늘은 50% 더 받는다.', 3200);
      else this.d.sayVoice('dealer_hi');
    }
    if (!s && v && !this.exec && !this.raid && play.state === 'play') this.visit = null;
    // Weapons drawn or aimed down there.
    if (v && !this.exec && !this.raid && play.state === 'play') {
      const cur = play.arsenal.cur;
      if (cur !== this.lastCur && isGun(cur) && !isGun(this.lastCur)) this.offense('draw');
      if (aiming && !this.lastAim) this.offense(isGun(cur) ? 'aim' : 'swing');
      this.lastCur = cur;
      this.lastAim = aiming;
    }
    // The dealer: watching, fists up, or the gun.
    const dl = bm.dealer;
    {
      const pp = this.playerAt();
      if (pp) {
        const want = Math.atan2(pp.x - dl.x, pp.z - dl.z);
        let e = want - dl.yaw;
        e = Math.atan2(Math.sin(e), Math.cos(e));
        dl.yaw += Math.max(-1, Math.min(1, e)) * Math.min(1, dt * (this.exec ? 8 : 2));
      }
    }
    this.stanceT = Math.max(0, this.stanceT - dt);
    dl.act = this.exec ? { clip: 'aim', u: (now / 2000) % 1, w: 1 } : this.stanceT > 0 ? { clip: 'punch', u: 0.14, w: Math.min(1, this.stanceT * 3) } : undefined;
    if (this.exec) this.stepExec(dt);
    else if (this.smg) this.smg.visible = false;
    if (this.raid) this.stepRaid(dt);
    bm.extras = this.raid ? this.raid.cops : [];
    // The bubble over his head.
    const b = this.bubble;
    if (b) {
      b.t += dt;
      this.v3.set(dl.x, dl.y + 2.05, dl.z).project(camera);
      const vis = bm.walkers().length > 0 && this.v3.z < 1 && Math.abs(this.v3.x) < 1.05 && Math.abs(this.v3.y) < 1.05;
      b.el.style.display = vis ? '' : 'none';
      b.el.style.transform = `translate(${((this.v3.x + 1) / 2) * w}px, ${((1 - this.v3.y) / 2) * h}px) translate(-50%, -100%)`;
      b.el.style.opacity = String(Math.min(1, (b.life - b.t) * 3, b.t * 6 + 0.1));
      if (b.t > b.life) {
        b.el.remove();
        this.bubble = null;
      }
    }
  }

  private playerAt() {
    return this.d.bm.inside ? this.pp : null;
  }
  /** The player's position this frame (set by the game before update). */
  pp = { x: 0, y: 0, z: 0 };

  private stepExec(dt: number) {
    const ex = this.exec!;
    const { bm, play } = this.d;
    const dl = bm.dealer;
    ex.t += dt;
    // The gun in his hands, levelled at the player.
    if (!this.smg) {
      this.smg = weaponModel('smg')!;
      this.smg.traverse((o) => {
        const me = o as THREE.Mesh;
        if (me.isMesh) me.material = lit((me.material as THREE.Material).clone(), 0.3);
      });
      this.smg.scale.setScalar(1.1);
      this.d.scene.add(this.smg);
    }
    const p = this.pp;
    const fx = Math.sin(dl.yaw), fz = Math.cos(dl.yaw);
    const muzzle = new THREE.Vector3(dl.x + fx * 0.55 + fz * 0.12, dl.y + 1.3, dl.z + fz * 0.55 - fx * 0.12);
    this.smg.visible = true;
    this.smg.position.set(dl.x + fx * 0.32 + fz * 0.12, dl.y + 1.3, dl.z + fz * 0.32 - fx * 0.12);
    this.smg.lookAt(p.x, p.y + 1.1, p.z);
    if (ex.t > 0.45 && ex.t < 2.3) {
      ex.next -= dt;
      while (ex.next <= 0) {
        ex.next += 0.075;
        const to = new THREE.Vector3(p.x + (Math.random() - 0.5) * 0.5, p.y + 0.8 + Math.random() * 0.8, p.z + (Math.random() - 0.5) * 0.5);
        play.gear.shot(muzzle, to, true);
        play.events.push({ k: 'pshot', v: 1 });
        play.shake = Math.max(play.shake, 0.08);
        play.staggerT = Math.max(play.staggerT, 0.3);
      }
    }
    if (ex.t > 1.35 && !ex.done) {
      ex.done = true;
      this.log.push('wasted');
      play.execute();
    }
    // Over once the player is back on the street (after the hospital).
    if (ex.done && play.state === 'play') {
      this.exec = null;
      this.visit = null;
    }
  }

  private stepRaid(dt: number) {
    const r = this.raid!;
    const { bm, play } = this.d;
    r.t += dt;
    const p = this.pp;
    for (const c of r.cops) {
      // Down the stair and across to the player (on the stair's line until the foot).
      const dx = p.x - c.x, dz = p.z - c.z, dd = Math.hypot(dx, dz);
      if (dd > 0.9) {
        const step = Math.min(dd - 0.9, 3.6 * dt);
        c.x += (dx / dd) * step;
        c.z += (dz / dd) * step;
        c.yaw = Math.atan2(dx, dz);
        c.v = 3.6;
      } else c.v = 0;
      c.y += (p.y - c.y) * Math.min(1, dt * 4);
    }
    if (!r.done && r.t > 1.4) {
      r.done = true;
      this.moveAfter = r.dong;
      this.log.push('busted');
      play.bust('암시장까지 따라 내려온 경찰에게 붙잡혔습니다');
    }
    if (r.done && play.state === 'play') {
      this.raid = null;
      this.visit = null;
    }
  }

  private toast2(t: string) {
    setTimeout(() => this.d.toast(t, 3600), 600);
  }
}
