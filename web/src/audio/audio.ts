// Sound: everything is synthesised with Web Audio at run time (no recorded or third-party audio):
// footsteps, jumps and landings, engines per vehicle kind, tyre squeal, crashes, the Korean police
// siren, the horn, the city's background rumble, the in-car radio (radio.ts) and the protagonist's
// voice (voice.ts). The context starts on the first key press or click (browser autoplay rules).
import { Radio } from './radio';
import { Voice } from './voice';

/** Engine character per vehicle type (traffic.ts T): base pitch (Hz), gears, roughness, cylinders' buzz. */
interface EngineSpec {
  idle: number;
  top: number;
  gears: number;
  /** m/s per gear span. */
  span: number;
  buzz: number;
  vol: number;
  wave: OscillatorType;
}
const CAR: EngineSpec = { idle: 34, top: 120, gears: 5, span: 9, buzz: 0.25, vol: 0.5, wave: 'sawtooth' };
const ENGINES: Record<number, EngineSpec> = {
  0: CAR,
  1: { ...CAR, idle: 40, top: 140, buzz: 0.35, vol: 0.45 }, // compact: thrashier small engine
  2: { ...CAR, idle: 30, top: 105, vol: 0.55 },
  3: { ...CAR, idle: 33, top: 115 }, // taxi (LPG sedan)
  4: { idle: 24, top: 70, gears: 6, span: 6, buzz: 0.6, vol: 0.65, wave: 'sawtooth' }, // 1-ton truck diesel clatter
  5: { idle: 20, top: 55, gears: 6, span: 5, buzz: 0.7, vol: 0.75, wave: 'sawtooth' }, // bus
  6: { ...CAR, idle: 28, top: 100, buzz: 0.15, vol: 0.45 }, // large sedan: smooth V6
  7: { ...CAR, idle: 36, top: 125 },
  8: { ...CAR, idle: 26, top: 80, buzz: 0.5, vol: 0.6 }, // van (diesel)
  9: { ...CAR, idle: 38, top: 130, buzz: 0.3 },
  10: { idle: 70, top: 260, gears: 1, span: 14, buzz: 0.55, vol: 0.4, wave: 'square' }, // scooter CVT drone
  11: { idle: 55, top: 230, gears: 5, span: 6, buzz: 0.45, vol: 0.55, wave: 'square' }, // motorbike
};

export class Audio {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfx!: GainNode;
  music!: GainNode;
  radio: Radio | null = null;
  voice = new Voice();
  private noiseBuf: AudioBuffer | null = null;
  // Continuous voices
  private eng: { o1: OscillatorNode; o2: OscillatorNode; sub: OscillatorNode; f: BiquadFilterNode; g: GainNode; am: OscillatorNode; amG: GainNode } | null = null;
  private tyre: { g: GainNode; f: BiquadFilterNode } | null = null;
  private siren: { o: OscillatorNode; g: GainNode; p: StereoPannerNode } | null = null;
  private city: { g: GainNode; f: BiquadFilterNode } | null = null;
  private horn: { g: GainNode } | null = null;
  private rotor: { g: GainNode } | null = null;
  private lastPhase = 0;
  private sirenT = 0;
  private gear = 1;
  muted = false;

  constructor() {
    const start = () => {
      if (this.ctx) return;
      this.init();
      window.removeEventListener('keydown', start);
      window.removeEventListener('pointerdown', start);
    };
    window.addEventListener('keydown', start);
    window.addEventListener('pointerdown', start);
  }

  private init() {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = (this.ctx = new Ctx());
    this.master = ctx.createGain();
    this.master.gain.value = 0.8;
    // A gentle limiter so crashes on top of the radio never clip.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.ratio.value = 6;
    this.master.connect(comp).connect(ctx.destination);
    this.sfx = ctx.createGain();
    this.sfx.connect(this.master);
    this.music = ctx.createGain();
    this.music.gain.value = 0.55;
    this.music.connect(this.master);
    const n = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.radio = new Radio(ctx, this.music, this.noiseBuf);
    this.buildContinuous();
  }

  private noise(loop = true) {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = loop;
    s.loopStart = Math.random();
    return s;
  }

  private buildContinuous() {
    const ctx = this.ctx!;
    // Engine: two detuned oscillators + a sub, through a low-pass; amplitude modulated at the firing rate.
    const g = ctx.createGain();
    g.gain.value = 0;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 600;
    f.Q.value = 2;
    const amG = ctx.createGain();
    amG.gain.value = 0.5;
    const pre = ctx.createGain();
    pre.gain.value = 0.5;
    amG.connect(pre.gain);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), sub = ctx.createOscillator(), am = ctx.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'square';
    sub.type = 'sine';
    am.type = 'sine';
    const subG = ctx.createGain();
    subG.gain.value = 0.8;
    o1.connect(pre);
    o2.connect(pre);
    sub.connect(subG).connect(pre);
    am.connect(amG);
    pre.connect(f).connect(g).connect(this.sfx);
    for (const o of [o1, o2, sub, am]) o.start();
    this.eng = { o1, o2, sub, f, g, am, amG };
    // Tyre squeal: band-passed noise.
    {
      const s = this.noise();
      const bf = ctx.createBiquadFilter();
      bf.type = 'bandpass';
      bf.frequency.value = 1400;
      bf.Q.value = 6;
      const tg = ctx.createGain();
      tg.gain.value = 0;
      s.connect(bf).connect(tg).connect(this.sfx);
      s.start();
      this.tyre = { g: tg, f: bf };
    }
    // Siren: one voice for the nearest police car, panned to where it is.
    {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      const sg = ctx.createGain();
      sg.gain.value = 0;
      const p = ctx.createStereoPanner();
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 400;
      o.connect(hp).connect(sg).connect(p).connect(this.sfx);
      o.start();
      this.siren = { o, g: sg, p };
    }
    // City: brown-ish rumble of distant traffic.
    {
      const s = this.noise();
      const lf = ctx.createBiquadFilter();
      lf.type = 'lowpass';
      lf.frequency.value = 280;
      const cg = ctx.createGain();
      cg.gain.value = 0;
      s.connect(lf).connect(cg).connect(this.sfx);
      s.start();
      this.city = { g: cg, f: lf };
    }
    // Helicopter: low noise chopped by the blade passes (about 18 per second).
    {
      const s = this.noise();
      const lf = ctx.createBiquadFilter();
      lf.type = 'lowpass';
      lf.frequency.value = 220;
      const chop = ctx.createGain();
      chop.gain.value = 0.5;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 18;
      const lg = ctx.createGain();
      lg.gain.value = 0.5;
      lfo.connect(lg).connect(chop.gain);
      lfo.start();
      const rg = ctx.createGain();
      rg.gain.value = 0;
      s.connect(lf).connect(chop).connect(rg).connect(this.sfx);
      s.start();
      this.rotor = { g: rg };
    }
    // Horn: two square tones a minor third apart (a typical car's dual horn).
    {
      const hg = ctx.createGain();
      hg.gain.value = 0;
      const lf = ctx.createBiquadFilter();
      lf.type = 'lowpass';
      lf.frequency.value = 2200;
      for (const fr of [415, 494]) {
        const o = ctx.createOscillator();
        o.type = 'square';
        o.frequency.value = fr;
        o.connect(lf);
        o.start();
      }
      lf.connect(hg).connect(this.sfx);
      this.horn = { g: hg };
    }
  }

  /** A short burst: noise through a filter with an envelope (footsteps, thuds, crashes). */
  private burst(freq: number, q: number, vol: number, dur: number, type: BiquadFilterType = 'bandpass', delay = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const s = this.noise(false);
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f).connect(g).connect(this.sfx);
    s.start(t, Math.random() * 1.5, dur + 0.05);
  }

  /** A pitched thump (body hitting the ground, car impact). */
  private thump(f0: number, f1: number, vol: number, dur: number, delay = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** A long swelling rumble (a train running in or out of the tunnel): looped noise through a
   * low-pass, rising to `vol` at `peak` seconds and dying away by `dur`; the filter opens with it. */
  private rumble(vol: number, dur: number, peak: number, f0: number, f1: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const s = this.noise(true);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 0.9;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.linearRampToValueAtTime(f1, t + peak);
    f.frequency.linearRampToValueAtTime(f0, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + peak);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.sfx);
    s.start(t);
    s.stop(t + dur + 0.1);
  }

  /** A sliding tone (traction motor whine, brake squeal). */
  private glide(f0: number, f1: number, vol: number, dur: number, delay = 0, type: OscillatorType = 'sawtooth') {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private beep(freq: number, vol: number, dur: number, delay = 0, type: OscillatorType = 'sine') {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  step(speed: number, under: boolean) {
    // Heel strike: a dull low knock plus the grit of the sole; heavier and louder when sprinting.
    const k = Math.min(1, speed / 6);
    this.thump(140 + 40 * k, 60, 0.12 + 0.25 * k, 0.08);
    this.burst(under ? 2400 : 1800, 1.2, 0.05 + 0.12 * k, 0.06 + 0.04 * k);
  }

  /** One-shot game events (play.events, moves.events, market). */
  event(k: string, v = 0) {
    if (!this.ctx) return;
    switch (k) {
      case 'jump':
        this.burst(900, 0.8, 0.12, 0.08);
        break;
      case 'land':
        this.thump(110, 45, 0.45, 0.14);
        this.burst(1200, 1, 0.15, 0.1);
        break;
      case 'landHard':
        this.thump(90, 35, 0.7, 0.25);
        this.burst(700, 0.8, 0.3, 0.2);
        break;
      case 'roll':
        for (let i = 0; i < 3; i++) this.burst(600 + i * 200, 0.7, 0.12, 0.12, 'bandpass', i * 0.14);
        this.thump(100, 50, 0.3, 0.12, 0.15);
        break;
      case 'vault':
      case 'clamber':
        this.burst(1500, 1.5, 0.12, 0.07);
        this.thump(160, 70, 0.2, 0.08, 0.05);
        break;
      case 'crash': {
        // Bodywork crunch, a deep thud and, for hard hits, glass.
        const s = Math.min(1, v / 20);
        this.thump(80, 30, 0.5 + 0.5 * s, 0.35);
        this.burst(500, 0.6, 0.4 + 0.5 * s, 0.35 + 0.3 * s);
        this.burst(2500, 2, 0.15 + 0.3 * s, 0.25);
        if (v > 10) for (let i = 0; i < 6; i++) this.beep(3000 + Math.random() * 3000, 0.05, 0.12, 0.05 + Math.random() * 0.3, 'triangle');
        break;
      }
      case 'pedHit':
        this.thump(120, 50, 0.6, 0.18);
        this.burst(800, 0.8, 0.3, 0.15);
        break;
      case 'hitByCar':
        this.thump(100, 40, 0.8, 0.25);
        this.burst(600, 0.7, 0.4, 0.25);
        break;
      case 'enter':
      case 'exit':
        // Door: latch click and the slam.
        this.burst(3000, 3, 0.1, 0.03);
        this.thump(90, 50, 0.35, 0.12, 0.25);
        this.burst(400, 1, 0.2, 0.1, 'bandpass', 0.25);
        break;
      case 'crime':
        // The wanted-level sting: two short alarm tones.
        this.beep(880, 0.12, 0.18, 0, 'square');
        this.beep(660, 0.12, 0.25, 0.18, 'square');
        break;
      case 'wasted':
      case 'busted':
        this.thump(60, 30, 0.6, 1.2);
        this.beep(110, 0.25, 1.4, 0, 'sawtooth');
        this.beep(104, 0.2, 1.4, 0.05, 'sawtooth');
        break;
      case 'blank':
      case 'shot': {
        // .38 revolver: sharp crack, body and a short slap back off the buildings.
        this.burst(3000, 0.7, 0.9, 0.05, 'highpass');
        this.thump(180, 60, 0.8, 0.12);
        this.burst(1200, 0.6, 0.5, 0.35, 'lowpass', 0.02);
        this.burst(900, 0.6, 0.18, 0.25, 'lowpass', 0.18);
        if (k === 'shot' && v) this.thump(130, 50, 0.5, 0.15, 0.03);
        break;
      }
      case 'pshot':
        // The player's .38, close by: louder crack than the police shots heard from afar.
        this.burst(3200, 0.6, 1.1, 0.05, 'highpass');
        this.thump(200, 55, 1.0, 0.14);
        this.burst(1000, 0.5, 0.6, 0.45, 'lowpass', 0.03);
        break;
      case 'gas':
        // Gas pistol: a flat pop and the hiss of the spray.
        this.thump(260, 120, 0.5, 0.06);
        this.burst(5000, 0.7, 0.35, 0.5, 'highpass', 0.02);
        break;
      case 'zap':
        for (let i = 0; i < 10; i++) this.burst(4000 + Math.random() * 2500, 4, 0.14, 0.02, 'bandpass', i * 0.05);
        break;
      case 'swing':
        this.burst(900, 1.5, 0.12, 0.12, 'bandpass');
        break;
      case 'punchHit':
        this.thump(140, 60, 0.7, 0.09);
        this.burst(700, 1, 0.3, 0.06);
        break;
      case 'dry':
        this.burst(3500, 6, 0.25, 0.02);
        break;
      // Line 2 trains at the platform (v: 0..1 loudness by distance).
      case 'trainIn':
        this.rumble(0.55 * (v ?? 1), 21, 12, 90, 420);
        this.glide(1400, 620, 0.025 * (v ?? 1), 16, 2);
        // brake squeal in the last metres
        this.glide(2900, 2700, 0.03 * (v ?? 1), 3.5, 16.5, 'sine');
        break;
      case 'trainOut':
        this.rumble(0.5 * (v ?? 1), 22, 8, 90, 380);
        this.glide(380, 1500, 0.03 * (v ?? 1), 14, 0.5);
        break;
      case 'doorOpen':
        // door chime then the air of the door engines
        for (const [f, d] of [[1046, 0], [784, 0.32]] as const) this.beep(f, 0.12 * (v ?? 1), 0.5, d);
        this.burst(500, 0.5, 0.18 * (v ?? 1), 1.2, 'bandpass', 0.6);
        break;
      case 'doorClose':
        for (let i = 0; i < 6; i++) this.beep(i % 2 ? 659 : 880, 0.1 * (v ?? 1), 0.22, i * 0.26);
        this.burst(500, 0.5, 0.18 * (v ?? 1), 1.2, 'bandpass', 1.8);
        this.thump(120, 60, 0.2 * (v ?? 1), 0.2, 3.0);
        break;
      case 'reload':
        // Cylinder out, rounds in, cylinder shut.
        this.burst(2800, 5, 0.2, 0.03);
        for (let i = 0; i < 5; i++) this.burst(4200, 8, 0.12, 0.015, 'bandpass', 0.4 + i * 0.25);
        this.burst(2400, 5, 0.3, 0.04, 'bandpass', 2.0);
        break;
      case 'taser':
        // Pop of the cartridge, then the clicking crackle of the charge.
        this.burst(2500, 1, 0.4, 0.05);
        for (let i = 0; i < (v ? 24 : 4); i++) this.burst(4000 + Math.random() * 2000, 4, 0.12, 0.02, 'bandpass', 0.06 + i * 0.08);
        break;
      case 'baton':
        this.burst(600, 0.8, 0.25, 0.08);
        this.thump(150, 60, 0.6, 0.1, 0.02);
        break;
      case 'armor':
        this.burst(800, 1, 0.2, 0.12);
        this.beep(660, 0.08, 0.15, 0.1);
        break;
      case 'cash':
        this.beep(1320, 0.12, 0.12);
        this.beep(1760, 0.12, 0.3, 0.08);
        break;
    }
    this.voice.event(k, v);
  }

  /**
   * Each frame. `car`: the player's vehicle (type, speed, throttle, handbrake, steer), or null on
   * foot; `siren`: nearest police car (distance, bearing relative to the camera) or null.
   */
  update(dt: number, s: {
    car: { t: number; v: number; throttle: number; brake: boolean; steer: number; slip: number } | null;
    onFoot: { speed: number; phase: number; under: boolean } | null;
    siren: { d: number; pan: number } | null;
    traffic: number;
    under: boolean;
    horn: boolean;
    /** Distance to the police helicopter, or null. */
    heli: number | null;
  }) {
    const ctx = this.ctx;
    if (!ctx || !this.eng) return;
    const now = ctx.currentTime;
    const tc = 0.06;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, now, 0.1);
    // Footsteps on the beat of the stride (two per gait cycle).
    if (s.onFoot) {
      const ph = s.onFoot.phase;
      const crossed = (this.lastPhase < 0.5 && ph >= 0.5) || ph < this.lastPhase;
      if (crossed && s.onFoot.speed > 0.4) this.step(s.onFoot.speed, s.onFoot.under);
      this.lastPhase = ph;
    }
    // Engine.
    const c = s.car;
    const spec = c ? ENGINES[c.t] : undefined;
    const e = this.eng;
    if (c && spec) {
      const v = Math.abs(c.v);
      // Gearbox: rpm climbs through each gear span and drops on the shift.
      let rpm: number;
      if (spec.gears <= 1) rpm = Math.min(1, v / spec.span) * 0.85 + 0.15 * Math.max(0, c.throttle);
      else {
        const g = Math.min(spec.gears, 1 + Math.floor(v / spec.span));
        if (g !== this.gear) this.gear = g;
        const inGear = (v - (g - 1) * spec.span) / spec.span;
        rpm = 0.25 + 0.75 * Math.min(1, inGear * (g === spec.gears ? 0.6 : 1)) * (0.8 + 0.2 / g);
        if (v < 0.5) rpm = 0.12 + 0.3 * Math.max(0, c.throttle);
      }
      const f = spec.idle + (spec.top - spec.idle) * rpm;
      e.o1.type = spec.wave;
      e.o1.frequency.setTargetAtTime(f, now, tc);
      e.o2.frequency.setTargetAtTime(f * 1.007, now, tc);
      e.sub.frequency.setTargetAtTime(f * 0.5, now, tc);
      e.am.frequency.setTargetAtTime(f * 0.5, now, tc);
      e.amG.gain.setTargetAtTime(spec.buzz, now, tc);
      const load = Math.max(0, c.throttle);
      e.f.frequency.setTargetAtTime(300 + 1400 * rpm * (0.6 + 0.4 * load), now, tc);
      e.g.gain.setTargetAtTime(spec.vol * (0.25 + 0.35 * rpm + 0.25 * load) * 0.5, now, tc);
      // Tyres: handbrake slides and hard cornering at speed.
      const slip = (c.brake && v > 5 ? 1 : 0) + Math.max(0, (c.slip - 1.5) / 3);
      this.tyre!.g.gain.setTargetAtTime(c.t >= 12 ? 0 : Math.min(0.35, slip * 0.25), now, 0.05);
      this.tyre!.f.frequency.setTargetAtTime(1100 + 400 * Math.min(1, v / 25), now, 0.1);
    } else {
      e.g.gain.setTargetAtTime(0, now, 0.15);
      this.tyre!.g.gain.setTargetAtTime(0, now, 0.05);
    }
    this.rotor!.g.gain.setTargetAtTime(s.heli !== null ? Math.min(0.6, 25 / Math.max(25, s.heli)) : 0, now, 0.3);
    this.horn!.g.gain.setTargetAtTime(s.horn && c && c.t < 12 ? 0.12 : 0, now, 0.02);
    // Korean police siren: a slow wail rising and falling every 2.6 s, loud when near.
    if (s.siren) {
      this.sirenT += dt;
      const u = (this.sirenT % 2.6) / 2.6;
      const fr = 700 + 650 * (u < 0.5 ? u * 2 : 2 - u * 2);
      this.siren!.o.frequency.setTargetAtTime(fr, now, 0.03);
      this.siren!.g.gain.setTargetAtTime(Math.min(0.22, 6 / Math.max(6, s.siren.d)) * 0.9, now, 0.1);
      this.siren!.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, s.siren.pan)), now, 0.1);
    } else this.siren!.g.gain.setTargetAtTime(0, now, 0.2);
    // City rumble with the traffic; underground a low hum of ventilation instead.
    this.city!.g.gain.setTargetAtTime(s.under ? 0.05 : 0.04 + 0.08 * Math.min(1, s.traffic), now, 0.5);
    this.city!.f.frequency.setTargetAtTime(s.under ? 140 : 280, now, 0.5);
    // Radio plays inside vehicles with an engine (GTA style); fades out on foot.
    this.radio?.update(!!c && c.t !== 12 && c.t !== 13);
  }
}
