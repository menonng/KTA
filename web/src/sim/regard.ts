// How people on the street take the protagonist: somebody he stands right in front of, or stares at
// for a while, looks back at him whatever they are doing (the passing glance of render/humans.ts is
// only for the unoccupied), and once in a while says a word; so does one who has just had to jump
// out of his way (crates/kta-core/src/sim/aside.rs). Quarrels are play/provoke.ts's business: the
// elderly and the drunk he bumps into are left to it. Lines are text only, no recorded voice.
import type { People } from '../render/humans';
import { level } from '../play/level';

export interface RegardDeps {
  people: People;
  /** A speech bubble over somebody (play/provoke.ts). */
  say(who: Spot, text: string): void;
  /** Nobody makes small talk now: a quarrel, a chase, underground, at the wheel. */
  busy(): boolean;
}

export interface Spot {
  x: number;
  y: number;
  z: number;
  scale: number;
}

const STARED = ['왜 그러세요?', '저 아세요?', '뭐 도와드릴까요?', '네? 저요?', '길 찾으세요?', '제 얼굴에 뭐 묻었어요?'];
const STARED_KID = ['누구세요?', '아저씨 뭐 해요?', '안녕하세요!'];
const BARGED = ['아, 깜짝이야!', '앞 좀 보고 다니세요!', '어머!', '어어, 조심하세요!', '뭐가 그렇게 급해요?', '에이, 참…'];
const BARGED_KID = ['우와, 빠르다!', '앗!'];

/** Standing this close draws a look (m); so does being stared at from this far, after a moment (s). */
const CLOSE = 1.25, STARE = 4.5, STARE_S = 1.6;
/** Seconds of being looked at before a word may fall, how likely it is, the pause between any two. */
const WORD_S = 4, WORD_P = 0.3, PAUSE = 40;
const BARGE_P = 0.18;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Regard {
  /** Seconds each one has been stood close to or stared at. */
  private since: Float32Array;
  private asked: Uint8Array;
  private pause = 12;
  private said: { i: number; s: Spot; t: number } | null = null;
  readonly count = { looks: 0, words: 0, aside: 0 };

  constructor(private d: RegardDeps) {
    this.since = new Float32Array(d.people.count);
    this.asked = new Uint8Array(d.people.count);
  }

  /** Per frame, before people.update. `pv`: the player (x, y, z, heading, speed); `look`: the camera's heading. */
  update(dt: number, pv: ArrayLike<number>, look: number, cv: Float32Array, crowdY: Float32Array) {
    const P = this.d.people, px = pv[0], pz = pv[2];
    this.pause -= dt;
    // The bubble stays over its speaker.
    if (this.said) {
      const { i, s } = this.said;
      if ((this.said.t -= dt) < 0 || !(cv[i * 4] < 1e5)) this.said = null;
      else (s.x = cv[i * 4]), (s.z = cv[i * 4 + 1]), (s.y = crowdY[i] ?? s.y);
    }
    const calm = !this.d.busy(), still = pv[4] < 0.5;
    for (let i = 0; i < P.count && i < P.active; i++) {
      const dx = cv[i * 4] - px, dz = cv[i * 4 + 1] - pz;
      let on = false;
      if (calm && still && dx < 5 && dx > -5 && dz < 5 && dz > -5 && level.with(crowdY[i], 2)) {
        const d = Math.hypot(dx, dz);
        const way = Math.atan2(dx, dz), front = Math.abs(wrap(way - pv[3])) < 0.9;
        on = (d < CLOSE && front) || (d < STARE && Math.abs(wrap(way - look)) < 0.24);
      }
      if (!on) {
        if (this.since[i] > 0) this.since[i] = Math.max(0, this.since[i] - dt * 1.5);
        P.heed[i] = this.since[i] > STARE_S ? 1 : 0;
        continue;
      }
      const near = dx * dx + dz * dz < CLOSE * CLOSE;
      const was = this.since[i];
      this.since[i] = Math.min(8, was + dt);
      const from = near ? 0.35 : STARE_S;
      if (was < from && this.since[i] >= from) this.count.looks++;
      P.heed[i] = this.since[i] >= from ? 1 : 0;
      if (was < WORD_S && this.since[i] >= WORD_S && !this.asked[i]) {
        this.asked[i] = 1;
        if (this.pause <= 0 && Math.random() < WORD_P) this.word(i, cv, crowdY, STARED, STARED_KID);
      }
    }
  }

  /** The core moved `i` out of the running player's way. */
  aside(i: number, cv: Float32Array, crowdY: Float32Array) {
    this.count.aside++;
    if (i < this.d.people.active && this.pause <= 0 && !this.d.busy() && Math.random() < BARGE_P) this.word(i, cv, crowdY, BARGED, BARGED_KID);
  }

  private word(i: number, cv: Float32Array, crowdY: Float32Array, lines: string[], kids: string[]) {
    const P = this.d.people, p = P.profileOf(i);
    if (p.style === 'old' || p.age === '70up') return;
    const l = p.style === 'child' ? kids : lines;
    const s = { x: cv[i * 4], y: crowdY[i] ?? 0, z: cv[i * 4 + 1], scale: p.style === 'child' ? 0.75 : 1 };
    this.d.say(s, l[Math.floor(Math.random() * l.length)]);
    this.said = { i, s, t: 6 };
    this.pause = PAUSE;
    this.count.words++;
  }
}
