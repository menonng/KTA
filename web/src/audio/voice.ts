// Voices: recorded human sounds only (CC0 recordings cut by tools/sfx/build.py), never speech
// synthesis. The protagonist grunts, gasps and cries out on game events; bystanders scream when
// someone is hit or a gun goes off nearby. Spoken lines need recorded or high-quality synthesised
// dialogue and are left out until then.

export type PlayFn = (name: string, o?: { vol?: number; rate?: number; delay?: number }) => void;

const HERO: Record<string, string[]> = {
  landHard: ['pain_m1', 'grunt4'],
  hitByCar: ['pain_m2', 'pain_m3', 'scream_m2'],
  taser: ['scream_m2', 'scream_m1'],
  punchHit: ['grunt1', 'grunt2', 'grunt3'],
  jack: ['effort', 'grunt2'],
  clamber: ['grunt1', 'grunt3'],
  crash: ['pain_m1', 'grunt4'],
  busted: ['grunt3'],
  wasted: ['scream_m1'],
  roll: ['grunt1'],
};
/** How often each event gets a sound (the hero should not grunt at everything). */
const CHANCE: Record<string, number> = { landHard: 0.8, hitByCar: 1, taser: 1, punchHit: 0.35, jack: 0.7, clamber: 0.25, crash: 0.45, busted: 1, wasted: 1, roll: 0.3 };

/** Bystanders: a woman's or a man's scream, a little away from the camera. */
const FEMALE = ['scream_f1', 'scream_f2', 'scream_f3'];
const MALE = ['scream_m1', 'scream_m2', 'scream_m3'];
const CROWD: Record<string, number> = { pedHit: 0.8, pshot: 0.5, shot: 0.25, snatch: 0.9, gas: 0.6 };

const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];

export class Voice {
  private last = -99;
  private lastCrowd = -99;
  enabled = true;

  constructor(private play: PlayFn) {}

  event(k: string, _v = 0) {
    if (!this.enabled) return;
    const now = performance.now() / 1000;
    const h = HERO[k];
    if (h && (now - this.last > 1.2 || k === 'wasted' || k === 'busted') && Math.random() < (CHANCE[k] ?? 0.5)) {
      this.last = now;
      // A slightly different take each time: ±4% pitch.
      this.play(pick(h), { vol: 0.75, rate: 0.96 + Math.random() * 0.08, delay: 0.05 });
    }
    const c = CROWD[k];
    if (c && now - this.lastCrowd > 2.5 && Math.random() < c) {
      this.lastCrowd = now;
      const female = Math.random() < 0.5;
      this.play(pick(female ? FEMALE : MALE), { vol: 0.42, rate: 0.94 + Math.random() * 0.12, delay: 0.15 + Math.random() * 0.25 });
    }
  }
}
