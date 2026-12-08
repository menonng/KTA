// Voices: recorded human sounds (CC0 grunts and screams cut by tools/sfx/build.py) and short
// spoken Korean lines (tools/voice: machine-generated with Chatterbox on synthetic reference voices, disclosed in
// CREDITS.md). The protagonist grunts or says a line on game events; bystanders shout or scream
// when someone is hit, a gun goes off or their goods are snatched; police call out in a chase.
// Never browser speech synthesis.

/** Starts a clip; returns how long it lasts (seconds, 0 if it is not loaded). */
export type PlayFn = (name: string, o?: { vol?: number; rate?: number; delay?: number; pan?: number; lp?: number }) => number;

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

/** The last clip taken from each list, so no sound comes twice in a row. */
const lastOf = new WeakMap<object, unknown>();
const pick = <T>(a: T[]): T => {
  let v = a[Math.floor(Math.random() * a.length)];
  if (a.length > 1 && v === lastOf.get(a)) v = a[(a.indexOf(v) + 1 + Math.floor(Math.random() * (a.length - 1))) % a.length];
  lastOf.set(a, v);
  return v;
};

export class Voice {
  private last = -99;
  private lastCrowd = -99;
  private lastCop = -99;
  private stars = 0;
  /** When the hero's and the bystanders' spoken lines end: nobody talks over their own sentence. */
  private heroBusy = 0;
  private crowdBusy = 0;
  enabled = true;
  /** Line groups (filled when the voice bank has loaded). */
  lines: Record<string, string[]> = {};

  constructor(private play: PlayFn) {}

  private line(group: string) {
    const g = this.lines[group];
    return g && g.length ? pick(g) : null;
  }

  /** Say a line from `group` now (the black-market dealer, the hero at the counter). Returns its length. */
  say(group: string, o: { vol?: number; delay?: number; lp?: number } = {}) {
    if (!this.enabled) return 0;
    const n = this.line(group);
    if (!n) return 0;
    const now = performance.now() / 1000;
    const len = this.play(n, { vol: o.vol ?? 0.85, delay: o.delay ?? 0, lp: o.lp });
    if (group.startsWith('hero')) this.heroBusy = now + (o.delay ?? 0) + len;
    return len;
  }

  /**
   * Say one particular take by name (a bystander's line picked for its words). Returns its
   * length, 0 when the voice bank does not have it (the caller shows the words on screen anyway).
   */
  clip(name: string, o: { vol?: number; delay?: number; pan?: number; lp?: number } = {}) {
    if (!this.enabled || !Object.values(this.lines).some((g) => g.includes(name))) return 0;
    const now = performance.now() / 1000;
    if (now < this.crowdBusy && !name.startsWith('hero')) return 0;
    const len = this.play(name, { vol: o.vol ?? 0.55, delay: o.delay ?? 0, pan: o.pan, lp: o.lp });
    if (name.startsWith('hero')) this.heroBusy = now + (o.delay ?? 0) + len;
    else this.crowdBusy = now + (o.delay ?? 0) + len;
    return len;
  }

  event(k: string, v = 0) {
    if (!this.enabled) return;
    const now = performance.now() / 1000;
    // Wanted level going up: the hero notices, the police shout.
    if (k === 'crime') {
      if (v > this.stars) {
        if (now - this.last > 6 && now > this.heroBusy && Math.random() < 0.6) {
          const n = this.line('hero_wanted');
          if (n) (this.last = now), (this.heroBusy = now + 0.3 + this.play(n, { vol: 0.8, delay: 0.3 }));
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
      // Mid-sentence: only a grunt (pain cuts a sentence short in life too), never a second line on top.
      const talking = now < this.heroBusy;
      const spoken = l && !talking && Math.random() < (SPEAK[k] ?? 0) ? this.line(l) : null;
      const n = spoken ?? (g && (!talking || k === 'hitByCar' || k === 'taser' || k === 'wasted' || k === 'landHard') ? pick(g) : null);
      if (n) {
        this.last = now;
        // A slightly different take each time: ±4% pitch on grunts; lines keep their pitch.
        const len = this.play(n, { vol: spoken ? 0.85 : 0.75, rate: spoken ? 1 : 0.96 + Math.random() * 0.08, delay: 0.05 });
        if (spoken) this.heroBusy = now + 0.05 + len;
      }
    }
    const c = CROWD[k];
    if (c && now - this.lastCrowd > 2.5 && Math.random() < c[0]) {
      this.lastCrowd = now;
      const spoken = now > this.crowdBusy && Math.random() < c[2] ? this.line(pick(c[1])) : null;
      const n = spoken ?? pick(Math.random() < 0.5 ? FEMALE : MALE);
      // Somewhere off to one side and a few metres away: panned, and a little muffled with distance.
      const far = Math.random();
      const delay = 0.15 + Math.random() * 0.25;
      const len = this.play(n, { vol: (spoken ? 0.5 : 0.42) * (1 - far * 0.35), rate: spoken ? 1 : 0.94 + Math.random() * 0.12, delay, pan: (Math.random() * 2 - 1) * 0.7, lp: 9000 - far * 5200 });
      if (spoken) this.crowdBusy = now + delay + len;
    }
  }
}
