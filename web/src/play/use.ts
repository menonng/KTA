// Using what was bought (play/goods.ts, play/bag.ts): the protagonist takes it out and eats,
// drinks or puts it on, each good with its own motion (humans/use.mjs clips, played over the
// legs' gait by People.heroUse) and the object itself in his hands (render/handheld.ts):
//
//   take   the hands come up with it (0.35 s)
//   open   a can's tab pulled, a wrapper torn (goods marked `open`)
//   eat    bites / sips: each cycle of the motion is one, health comes back a little each time
//   done   what is left (wrapper, empty cup, can) held a moment
//   toss   thrown away: it flies a short arc and lies on the floor for a while
//
// Some can be had walking (a gimbap roll, a coffee), some only slowly (a bun in both hands: no
// running), some only standing (tteokbokki with a pick out of the cup): moving off then puts it
// away again, uneaten if it was hardly started. A punch, a gun, a car or a blow stops it at once.
// Moves and props load on first use, never at the start.
import type { People } from '../render/humans';
import type { Handheld, HoldMode } from '../render/handheld';
import type * as THREE from 'three';
import { BIT } from '../platform/input';
import { GOODS, eul, type Good, type Motion } from './goods';
import type { Bag } from './bag';

type Phase = 'load' | 'take' | 'open' | 'eat' | 'done' | 'toss' | 'end';

export interface UseDeps {
  people: People;
  scene: THREE.Scene;
  bag: Bag;
  heal(n: number): void;
  addMoney(n: number): void;
  toast(text: string, ms?: number): void;
  /** Put a good on or take it off (render/outfit.ts); returns the line. */
  wear(g: Good): string;
  sound(k: string): void;
}

export interface UseCtx {
  /** On foot and in control (not driving, seated, stunned, aiming). */
  free: boolean;
  yaw: number;
  floor: number;
}

export class Use {
  private cur: { g: Good; phase: Phase; t: number; bites: number; healed: number; w: number; clip: string; u: number; once: boolean; thrown: boolean } | null = null;
  private hands: Handheld | null = null;
  private loading: Promise<void> | null = null;
  private wantMove = false;
  private moveT = 0;
  /** The good held in the hands right now (for the debug hook). */
  get busy() {
    return this.cur !== null;
  }

  constructor(private d: UseDeps) {}

  private load() {
    this.loading ??= Promise.all([import('../render/handheld'), this.d.people.more()]).then(([m]) => {
      this.hands = new m.Handheld(this.d.scene);
    });
    return this.loading;
  }

  /** From the bag: use, put on or take off, hold or put away. */
  start(id: string): { line: string; close?: boolean } {
    const g = GOODS[id];
    const bag = this.d.bag;
    if (!g || bag.count(id) <= 0) return { line: '' };
    if (g.kind === 'wear') return { line: this.d.wear(g) };
    if (g.kind === 'hold') {
      bag.hold = bag.hold === id ? null : id;
      bag.onChange?.();
      void this.load();
      return { line: bag.hold ? `${eul(g.name)} 손에 들었습니다` : `${eul(g.name)} 가방에 넣었습니다`, close: !!bag.hold };
    }
    if (this.cur) return { line: '지금 다른 걸 쓰는 중입니다' };
    const usable = g.motion || g.kind === 'med' || g.kind === 'lotto' || g.id === 'handcream' || g.id === 'lipbalm';
    if (!usable) return { line: g.kind === 'misc' ? `${g.name}: 지금은 쓸 데가 없습니다` : '' };
    // Hand cream and lip balm are used, not used up.
    if (g.id !== 'handcream' && g.id !== 'lipbalm') bag.take(id);
    this.cur = { g, phase: 'load', t: 0, bites: 0, healed: 0, w: 0, clip: '', u: 0, once: false, thrown: false };
    this.moveT = 0;
    void this.load();
    const verb = g.kind === 'drink' ? '마십니다' : g.kind === 'food' ? '먹습니다' : g.kind === 'lotto' ? '긁습니다' : '씁니다';
    const how = g.pace === 'stop' ? ' · 서서' : g.pace === 'slow' ? ' · 천천히 걸으며' : '';
    return { line: `${eul(g.name)} ${verb}${how}`, close: true };
  }

  /** Stopped by the game (a punch, a car, a blow). Hardly started: it goes back in the bag. */
  cancel(why = '') {
    const c = this.cur;
    if (!c) return;
    if ((c.phase === 'load' || c.phase === 'take' || c.phase === 'open' || (c.phase === 'eat' && c.bites < (c.g.bites ?? 1) / 2)) && c.g.id !== 'handcream' && c.g.id !== 'lipbalm') {
      this.d.bag.add(c.g.id);
      if (why) this.d.toast(`${eul(c.g.name)} 다시 넣었습니다${why ? ` · ${why}` : ''}`, 1600);
    }
    this.cur = null;
    this.d.people.heroUse = null;
    this.hands?.hide();
  }

  /** Movement bits through the hands: standing-only goods hold the player still, two-handed ones walk. */
  bits(b: number) {
    const c = this.cur;
    this.wantMove = (b & (BIT.FWD | BIT.BACK | BIT.LEFT | BIT.RIGHT)) !== 0;
    if (!c || c.phase === 'done' || c.phase === 'toss' || c.phase === 'end') return b;
    const pace = c.g.pace ?? 'free';
    if (pace === 'stop') return 0;
    if (pace === 'slow' || c.phase === 'open') return b & ~BIT.RUN;
    return b;
  }

  update(dt: number, ctx: UseCtx) {
    const c = this.cur;
    const people = this.d.people;
    if (!c) {
      people.heroUse = null;
      return;
    }
    if (!ctx.free) return this.cancel('');
    const g = c.g;
    // Moving off with a standing-only good: put it away (after a moment, not on a twitch).
    if (g.pace === 'stop' && (c.phase === 'eat' || c.phase === 'take')) {
      this.moveT = this.wantMove ? this.moveT + dt : 0;
      if (this.moveT > 0.45) return this.cancel('서서 먹어야 합니다');
    }
    c.t += dt;
    const secs = (clip: string) => people.heroClipSecs(clip) ?? 3;
    const first = g.open || !g.motion ? 'open' : g.motion;
    switch (c.phase) {
      case 'load':
        if (this.hands && people.heroClipSecs(first) !== undefined) {
          c.phase = 'take';
          c.t = 0;
        }
        break;
      case 'take':
        c.w = Math.min(1, c.t / 0.35);
        c.clip = first;
        c.u = 0;
        c.once = first === 'open';
        if (c.t >= 0.35) {
          c.phase = first === 'open' ? 'open' : 'eat';
          c.t = 0;
          if (first === 'open') this.d.sound('open');
        }
        break;
      case 'open': {
        // Scratching a ticket takes two goes; a can or a wrapper one.
        const n = g.kind === 'lotto' ? 2 : 1;
        const s = secs('open');
        c.clip = 'open';
        c.once = true;
        c.u = Math.min(1, (c.t % s) / s);
        if (c.t >= s * n) {
          c.t = 0;
          if (g.motion && (g.bites ?? 1) > 0) c.phase = 'eat';
          else {
            this.effect(g, 1);
            c.phase = g.trash && g.id !== 'handcream' && g.id !== 'lipbalm' ? 'done' : 'end';
          }
        }
        break;
      }
      case 'eat': {
        const m = g.motion as Motion;
        const s = secs(m);
        c.clip = m;
        c.once = false;
        const total = c.t / s;
        c.u = total % 1;
        // A bite or a sip at the middle of each cycle.
        const n = g.bites ?? 1;
        while (c.bites < n && total >= c.bites + 0.5) {
          c.bites++;
          this.effect(g, 1 / n);
          this.d.sound(g.kind === 'drink' || m === 'sip' || m === 'straw' || m === 'swig' ? 'sip' : 'bite');
        }
        if (total >= n) {
          c.phase = g.trash ? 'done' : 'end';
          c.t = 0;
          c.u = 0;
        }
        break;
      }
      case 'done':
        // Holding what is left, back at the resting point of the motion.
        c.u = 0;
        c.once = c.clip === 'open';
        if (c.t >= 0.6) {
          c.t = 0;
          if (g.motion === 'pick') {
            // The cup is in the left hand (the toss clip throws with the right): let it go from there.
            c.thrown = true;
            this.hands?.throw(g, ctx.yaw, ctx.floor);
            this.d.sound('toss');
            c.phase = 'end';
          } else c.phase = 'toss';
        }
        break;
      case 'toss': {
        const s = secs('toss');
        c.clip = 'toss';
        c.once = true;
        c.u = Math.min(1, c.t / s);
        if (!c.thrown && c.u >= 0.5) {
          c.thrown = true;
          this.hands?.throw(g, ctx.yaw, ctx.floor);
          this.d.sound('toss');
        }
        if (c.t >= s) {
          c.phase = 'end';
          c.t = 0;
        }
        break;
      }
      case 'end':
        c.w = Math.max(0, 1 - c.t / 0.3);
        if (c.t >= 0.3) {
          this.cur = null;
          people.heroUse = null;
          this.hands?.hide();
          return;
        }
        break;
    }
    people.heroUse = c.phase === 'load' ? null : { clip: c.clip, u: c.u, w: c.w, once: c.once };
  }

  /** What a good does (a share `k` of it per bite). */
  private effect(g: Good, k: number) {
    if (g.heal) {
      const h = g.heal * k;
      this.cur!.healed += h;
      this.d.heal(h);
    }
    if (k < 1) return;
    if (g.kind === 'lotto') {
      const r = Math.random();
      const win = r < 0.0005 ? 1000000 : r < 0.005 ? 50000 : r < 0.04 ? 5000 : r < 0.24 ? 1000 : 0;
      if (win) this.d.addMoney(win);
      this.d.toast(win ? `즉석복권 당첨! +₩${win.toLocaleString('ko-KR')}` : '즉석복권: 꽝 · 다음 기회에', 2600);
    } else if (g.id === 'handcream') this.d.toast('손에 핸드크림을 발랐습니다 · 은은한 향', 1800);
    else if (g.id === 'lipbalm') this.d.toast('입술에 립밤을 발랐습니다', 1600);
    else if (g.id === 'hotpack') this.d.toast('핫팩을 흔들어 손을 녹였습니다', 1600);
    else if (g.id === 'bandage') this.d.toast('상처에 밴드를 붙였습니다', 1600);
  }

  /** Per frame after people.update(): the things in his hands where the pose has them. */
  draw(dt: number) {
    const c = this.cur;
    const h = this.hands;
    const hold = this.d.bag.hold ? GOODS[this.d.bag.hold] : null;
    if (!h) {
      if (hold) void this.load();
      return;
    }
    h.update(dt);
    if (!c || c.phase === 'load') {
      h.place(this.d.people, null, 'rest', false, hold, 0);
      return;
    }
    const trash = c.phase === 'done' || c.phase === 'toss' || c.phase === 'end';
    if (c.thrown || (c.phase === 'end' && !c.g.trash)) {
      h.place(this.d.people, null, 'rest', false, null, 0);
      return;
    }
    const mode: HoldMode = c.clip === 'open' ? 'open' : c.clip === 'toss' ? 'toss' : (c.g.motion ?? 'open');
    // The pick's rice cake is eaten at each bite (gone from the middle of the cycle to its end).
    h.place(this.d.people, c.g, trash && c.phase !== 'toss' && c.clip !== 'open' ? (c.g.motion ?? 'eat1') : mode, trash, null, c.phase === 'eat' ? c.u : 0);
  }

  /** Debug. */
  state() {
    const c = this.cur;
    return c ? { id: c.g.id, phase: c.phase, clip: c.clip, u: +c.u.toFixed(2), w: +c.w.toFixed(2), bites: c.bites } : null;
  }
}
