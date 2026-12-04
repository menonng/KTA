// In-car radio: four stations of original music composed procedurally at run time. Drum patterns,
// chord progressions and seeded melodies (chord tones and scale steps, re-rolled every phrase) are
// written here from scratch: no samples, no existing songs. A lookahead scheduler queues notes a
// little ahead of the audio clock so timing stays tight at any frame rate.

type Chord = { root: number; tones: number[] };
interface Station {
  name: string;
  bpm: number;
  /** Swing: delay of every second 16th, as a fraction of a 16th. */
  swing: number;
  prog: Chord[];
  /** Scale (semitones from the key) for melodies. */
  scale: number[];
  key: number;
  play(r: Radio, step: number, t: number, ch: Chord, bar: number): void;
}

const m9 = [0, 3, 7, 10, 14];
const dom7 = [0, 4, 7, 10];
const maj9 = [0, 4, 7, 11, 14];
const min = [0, 3, 7];
const maj = [0, 4, 7];
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export class Radio {
  readonly stations: Station[];
  index = 0;
  on = false;
  private out: GainNode;
  private next = 0;
  private stepN = 0;
  private timer: number | null = null;
  private phraseSeed = 1;
  private melody: (number | null)[] = [];
  private crackle: AudioBufferSourceNode | null = null;
  private crackleG: GainNode;

  constructor(readonly ctx: AudioContext, dest: AudioNode, private noiseBuf: AudioBuffer) {
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    // A touch of "radio": band-limited and gently compressed.
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 9000;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    this.out.connect(lp).connect(comp).connect(dest);
    this.crackleG = ctx.createGain();
    this.crackleG.gain.value = 0;
    this.crackleG.connect(this.out);
    this.stations = [GFUNK, LOFI, HOUSE, TROT];
    this.index = Math.floor(Math.random() * this.stations.length);
  }

  get station() {
    return this.stations[this.index];
  }

  /** Next station (R). Returns its name. */
  cycle() {
    this.index = (this.index + 1) % (this.stations.length + 1);
    if (this.index === this.stations.length) return '라디오 끔';
    this.static();
    this.stepN = 0;
    this.newPhrase();
    return this.station.name;
  }

  private static() {
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    s.connect(f).connect(g).connect(this.out);
    s.start(t, Math.random(), 0.4);
  }

  update(inVehicle: boolean) {
    const want = inVehicle && this.index < this.stations.length;
    const t = this.ctx.currentTime;
    if (want && !this.on) {
      this.on = true;
      this.next = t + 0.1;
      this.stepN = 0;
      this.newPhrase();
      this.timer = window.setInterval(() => this.schedule(), 25);
    } else if (!want && this.on) {
      this.on = false;
      if (this.timer !== null) clearInterval(this.timer);
      this.timer = null;
    }
    this.out.gain.setTargetAtTime(want ? 1 : 0, t, want ? 0.3 : 0.15);
    // Vinyl crackle under the lo-fi station.
    const lofi = want && this.station === LOFI;
    if (lofi && !this.crackle) {
      const s = this.ctx.createBufferSource();
      s.buffer = this.noiseBuf;
      s.loop = true;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3000;
      s.connect(hp).connect(this.crackleG);
      s.start();
      this.crackle = s;
    }
    this.crackleG.gain.setTargetAtTime(lofi ? 0.012 : 0, t, 0.3);
  }

  private schedule() {
    const st = this.station;
    if (!st) return;
    const sixteenth = 60 / st.bpm / 4;
    while (this.next < this.ctx.currentTime + 0.12) {
      const step = this.stepN % 16;
      const bar = Math.floor(this.stepN / 16);
      if (step === 0 && bar % 4 === 0 && bar > 0) this.newPhrase();
      const t = this.next + (step % 2 === 1 ? st.swing * sixteenth : 0);
      st.play(this, step, t, st.prog[bar % st.prog.length], bar);
      this.next += sixteenth;
      this.stepN++;
    }
  }

  /** A new 4-bar melody: rhythm and notes from the scale, landing on chord tones on strong beats. */
  private newPhrase() {
    const st = this.station;
    if (!st) return;
    const r = rng(this.phraseSeed++ * 7919 + this.index * 104729);
    const mel: (number | null)[] = [];
    let deg = Math.floor(r() * st.scale.length);
    const density = st === TROT ? 0.62 : st === HOUSE ? 0.35 : st === LOFI ? 0.3 : 0.28;
    for (let i = 0; i < 64; i++) {
      const strong = i % 4 === 0;
      if (r() < (strong ? density + 0.25 : density * 0.6)) {
        deg += Math.round((r() - 0.5) * 4);
        deg = Math.max(0, Math.min(st.scale.length * 2 - 1, deg));
        let n = st.key + 12 + st.scale[deg % st.scale.length] + 12 * Math.floor(deg / st.scale.length);
        if (strong) {
          // Snap to the nearest chord tone on the beat.
          const ch = st.prog[Math.floor(i / 16) % st.prog.length];
          let best = n, bd = 99;
          for (const tn of ch.tones) for (const o of [-12, 0, 12, 24]) {
            const c = ch.root + tn + o;
            if (Math.abs(c - n) < bd && c > st.key + 6) (bd = Math.abs(c - n)), (best = c);
          }
          n = best;
        }
        mel.push(n);
      } else mel.push(null);
    }
    this.melody = mel;
  }

  melodyAt(bar: number, step: number) {
    return this.melody[(bar % 4) * 16 + step] ?? null;
  }

  // ---------------------------------------------------------------- instruments
  kick(t: number, v = 0.9, f0 = 120) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + 0.35);
  }

  noiseHit(t: number, freq: number, type: BiquadFilterType, v: number, dur: number, q = 1) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.out);
    s.start(t, Math.random() * 1.5, dur + 0.02);
  }

  snare(t: number, v = 0.5, tone = 190) {
    this.noiseHit(t, 1800, 'bandpass', v, 0.16, 0.8);
    this.tone(t, tone, 'triangle', v * 0.5, 0.08);
  }

  clap(t: number, v = 0.4) {
    for (let i = 0; i < 3; i++) this.noiseHit(t + i * 0.011, 1300, 'bandpass', v, 0.09 + i * 0.03, 1.5);
  }

  hat(t: number, v = 0.12, open = false) {
    this.noiseHit(t, 8000, 'highpass', v, open ? 0.22 : 0.035);
  }

  tone(t: number, freq: number, type: OscillatorType, v: number, dur: number, attack = 0.005, glideFrom?: number, vibrato = 0) {
    const o = this.ctx.createOscillator();
    o.type = type;
    if (glideFrom) {
      o.frequency.setValueAtTime(glideFrom, t);
      o.frequency.exponentialRampToValueAtTime(freq, t + 0.06);
    } else o.frequency.setValueAtTime(freq, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + attack);
    g.gain.setTargetAtTime(0, t + Math.max(attack, dur * 0.7), dur * 0.25);
    if (vibrato) {
      const l = this.ctx.createOscillator();
      const lg = this.ctx.createGain();
      l.frequency.value = 5.5;
      lg.gain.value = freq * vibrato;
      l.connect(lg).connect(o.frequency);
      l.start(t);
      l.stop(t + dur * 1.6);
    }
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur * 1.6 + 0.05);
  }

  bass(t: number, midi: number, dur: number, v = 0.45, type: OscillatorType = 'sawtooth', cutoff = 500, glideFrom?: number) {
    const o = this.ctx.createOscillator();
    o.type = type;
    const f = mtof(midi);
    if (glideFrom) {
      o.frequency.setValueAtTime(mtof(glideFrom), t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    } else o.frequency.value = f;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff * 2, t);
    lp.frequency.exponentialRampToValueAtTime(cutoff, t + 0.12);
    lp.Q.value = 3;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.01);
    g.gain.setTargetAtTime(0, t + dur * 0.8, 0.04);
    o.connect(lp).connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.3);
  }

  chord(t: number, ch: Chord, octave: number, dur: number, v: number, type: OscillatorType, attack = 0.01) {
    for (const tn of ch.tones) {
      const f = mtof(ch.root + tn + octave);
      this.tone(t, f, type, v / ch.tones.length, dur, attack);
      this.tone(t, f * 1.004, type, (v / ch.tones.length) * 0.6, dur, attack);
    }
  }
}

// ------------------------------------------------------------------ stations
/** FM 와우산: laid-back West-coast style funk, 92 BPM, F minor; whistle lead and sliding bass. */
const GFUNK: Station = {
  name: 'FM 와우산 · 웨스트코스트 펑크',
  bpm: 92,
  swing: 0.14,
  key: 53,
  scale: [0, 3, 5, 7, 10],
  prog: [
    { root: 41, tones: m9 },
    { root: 46, tones: m9 },
    { root: 41, tones: m9 },
    { root: 48, tones: dom7 },
  ],
  play(r, s, t, ch, bar) {
    if ([0, 6, 8, 11].includes(s) || (bar % 2 === 1 && s === 14)) r.kick(t, 0.85);
    if (s === 4 || s === 12) r.snare(t, 0.45);
    if (s % 2 === 0) r.hat(t, s % 4 === 2 ? 0.1 : 0.06);
    if (s === 14 && bar % 4 === 3) r.hat(t, 0.08, true);
    // Bass: root, octave pop, slide down into the next chord.
    if (s === 0) r.bass(t, ch.root, 0.45, 0.5, 'sawtooth', 380, ch.root + 12);
    if (s === 6) r.bass(t, ch.root + 12, 0.15, 0.35, 'sawtooth', 450);
    if (s === 8) r.bass(t, ch.root + 7, 0.3, 0.4, 'sawtooth', 400);
    if (s === 11) r.bass(t, ch.root + 10, 0.2, 0.35, 'sawtooth', 400);
    // Electric-piano chords: soft, off the beat.
    if (s === 2 || s === 10) r.chord(t, ch, 12, 0.5, 0.18, 'triangle', 0.02);
    // High portamento sine lead.
    const n = r.melodyAt(bar, s);
    if (n !== null) r.tone(t, mtof(n + 12), 'sine', 0.09, 0.5, 0.04, mtof(n + 11), 0.012);
  },
};

/** 망원 로파이: dusty boom-bap, 76 BPM, jazz chords and vinyl crackle. */
const LOFI: Station = {
  name: '망원 로파이 라디오',
  bpm: 76,
  swing: 0.22,
  key: 50,
  scale: [0, 2, 3, 5, 7, 9, 10],
  prog: [
    { root: 50, tones: m9 },
    { root: 43, tones: [0, 4, 10, 14, 21] },
    { root: 48, tones: maj9 },
    { root: 45, tones: [0, 4, 7, 10, 13] },
  ],
  play(r, s, t, ch, bar) {
    if (s === 0 || s === 7 || (s === 10 && bar % 2 === 0)) r.kick(t, 0.6, 90);
    if (s === 4 || s === 12) r.snare(t, 0.3, 160);
    if (s % 2 === 0) r.hat(t, 0.04 + (s % 4 === 2 ? 0.02 : 0));
    if (s === 0) r.chord(t, ch, 12, 1.6, 0.22, 'sine', 0.06);
    if (s === 0) r.bass(t, ch.root - 12, 0.9, 0.45, 'sine', 300);
    if (s === 10) r.bass(t, ch.root - 5, 0.3, 0.3, 'sine', 300);
    const n = r.melodyAt(bar, s);
    if (n !== null && s % 2 === 0) r.tone(t, mtof(n), 'triangle', 0.06, 0.35, 0.01);
  },
};

/** 합정 하우스: club house, 122 BPM, A minor; organ stabs and off-beat bass. */
const HOUSE: Station = {
  name: '합정 하우스 FM',
  bpm: 122,
  swing: 0,
  key: 57,
  scale: [0, 2, 3, 5, 7, 8, 10],
  prog: [
    { root: 45, tones: min },
    { root: 41, tones: maj },
    { root: 48, tones: maj },
    { root: 43, tones: maj },
  ],
  play(r, s, t, ch, bar) {
    if (s % 4 === 0) r.kick(t, 0.9, 140);
    if (s === 4 || s === 12) r.clap(t, 0.32);
    if (s % 4 === 2) r.hat(t, 0.09, true);
    else if (s % 2 === 1) r.hat(t, 0.04);
    if (s % 4 === 2) r.bass(t, ch.root - 12 + (s === 14 ? 12 : 0), 0.18, 0.45, 'square', 600);
    if ([3, 6, 10].includes(s) && bar % 2 === 0) r.chord(t, { root: ch.root, tones: [...ch.tones, 12] }, 12, 0.16, 0.25, 'square');
    const n = r.melodyAt(bar, s);
    if (n !== null && bar % 8 >= 4) r.tone(t, mtof(n + 12), 'sawtooth', 0.04, 0.12, 0.005);
  },
};

/** 뽕짝 메들리: two-beat trot, 128 BPM, A minor; oom-pah bass and a vibrato lead. */
const TROT: Station = {
  name: '뽕짝 메들리 방송',
  bpm: 128,
  swing: 0.05,
  key: 57,
  scale: [0, 3, 5, 7, 10],
  prog: [
    { root: 45, tones: min },
    { root: 50, tones: min },
    { root: 52, tones: dom7 },
    { root: 45, tones: min },
  ],
  play(r, s, t, ch, bar) {
    if (s === 0 || s === 8) r.kick(t, 0.85, 110);
    if (s === 4 || s === 12) r.snare(t, 0.4, 220);
    if (s % 4 === 2) r.hat(t, 0.07);
    // Oom-pah: root and fifth on the beats.
    if (s % 4 === 0) r.bass(t, ch.root - 12 + (s % 8 === 4 ? 7 : 0), 0.2, 0.45, 'triangle', 700);
    if (s % 4 === 2) r.chord(t, ch, 12, 0.12, 0.16, 'square');
    const n = r.melodyAt(bar, s);
    // Square lead with heavy vibrato and a scoop into every note.
    if (n !== null && s % 2 === 0) r.tone(t, mtof(n + 12), 'square', 0.05, 0.28, 0.01, mtof(n + 11), 0.02);
  },
};
