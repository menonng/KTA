// Voices: recorded human sounds (CC0 grunts and screams cut by tools/sfx/build.py) and short
// spoken Korean lines (tools/voice: machine-generated with Supertonic-3, disclosed in
// CREDITS.md). The protagonist grunts or says a line on game events; bystanders shout or scream
// when someone is hit, a gun goes off or their goods are snatched; police call out in a chase.
// Never browser speech synthesis.

export type PlayFn = (name: string, o?: { vol?: number; rate?: number; delay?: number }) => void;

/** Non-verbal hero sounds per event. */
const GRUNT: Record<string, string[]> = {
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
/** Spoken hero lines per event (voice groups in public/audio/voice/index.json). */
const LINE: Record<string, string> = { jack: 'hero_jack', crash: 'hero_crash', hitByCar: 'hero_hit', punchHit: 'hero_punch', busted: 'hero_busted', lost: 'hero_lost', snatch: 'hero_snatch' };
/** How often each event gets a sound, and how often that sound is a line rather than a grunt. */
const CHANCE: Record<string, number> = { landHard: 0.8, hitByCar: 1, taser: 1, punchHit: 0.35, jack: 0.8, clamber: 0.25, crash: 0.5, busted: 1, wasted: 1, roll: 0.3, lost: 1, snatch: 0.6 };
const SPEAK: Record<string, number> = { jack: 0.75, crash: 0.6, hitByCar: 0.5, punchHit: 0.4, busted: 1, lost: 1, snatch: 1 };

/** Bystanders: a shout (line) or a scream, a little away from the camera. */
const FEMALE = ['scream_f1', 'scream_f2', 'scream_f3'];
const MALE = ['scream_m1', 'scream_m2', 'scream_m3'];
const CROWD: Record<string, [number, string[], number]> = {
  // event: [chance, line groups, share spoken]
  pedHit: [0.85, ['ped_hit', 'ped_car'], 0.7],
  pshot: [0.6, ['ped_shot'], 0.6],
  shot: [0.35, ['ped_shot'], 0.5],
  snatch: [0.95, ['ped_snatch'], 0.85],
  gas: [0.7, ['ped_gas'], 0.6],
};

const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export class Voice {
  private last = -99;
  private lastCrowd = -99;
  private lastCop = -99;
  private stars = 0;
  enabled = true;
  /** Line groups (filled when the voice bank has loaded). */
  lines: Record<string, string[]> = {};

  constructor(private play: PlayFn) {}

  private line(group: string) {
    const g = this.lines[group];
    return g && g.length ? pick(g) : null;
  }

  event(k: string, v = 0) {
    if (!this.enabled) return;
    const now = performance.now() / 1000;
    // Wanted level going up: the hero notices, the police shout.
    if (k === 'crime') {
      if (v > this.stars) {
        if (now - this.last > 6 && Math.random() < 0.6) {
          const n = this.line('hero_wanted');
          if (n) (this.last = now), this.play(n, { vol: 0.8, delay: 0.3 });
        }
        if (v >= 2 && now - this.lastCop > 8) {
          const n = this.line('cop_stop');
          if (n) (this.lastCop = now), this.play(n, { vol: 0.55, delay: 1.2 });
        }
      }
      this.stars = v;
      return;
    }
    if (k === 'lost') this.stars = 0;
    if (k === 'blank' && now - this.lastCop > 3) {
      const n = this.line('cop_warn');
      if (n) (this.lastCop = now), this.play(n, { vol: 0.6, delay: 0.1 });
    }
    const g = GRUNT[k], l = LINE[k];
    if ((g || l) && (now - this.last > 1.2 || k === 'wasted' || k === 'busted') && Math.random() < (CHANCE[k] ?? 0.5)) {
      const spoken = l && Math.random() < (SPEAK[k] ?? 0) ? this.line(l) : null;
      const n = spoken ?? (g ? pick(g) : null);
      if (n) {
        this.last = now;
        // A slightly different take each time: ±4% pitch on grunts; lines keep their pitch.
        this.play(n, { vol: spoken ? 0.85 : 0.75, rate: spoken ? 1 : 0.96 + Math.random() * 0.08, delay: 0.05 });
      }
    }
    const c = CROWD[k];
    if (c && now - this.lastCrowd > 2.5 && Math.random() < c[0]) {
      this.lastCrowd = now;
      const spoken = Math.random() < c[2] ? this.line(pick(c[1])) : null;
      const n = spoken ?? pick(Math.random() < 0.5 ? FEMALE : MALE);
      this.play(n, { vol: spoken ? 0.5 : 0.42, rate: spoken ? 1 : 0.94 + Math.random() * 0.12, delay: 0.15 + Math.random() * 0.25 });
    }
  }
}
