// Water and track sounds, synthesised in the browser (Web Audio: filtered noise, sine chirps,
// detuned saws). Nothing is fetched: the voices are built the first time one is needed.
//
//   splash   a body or a car going in: a burst of band-passed noise, bigger and lower for more
//   stroke   one arm stroke at the surface: a short soft swish
//   bubbles  under water: a few rising sine chirps
//   gasp     surfacing after a dive (breath noise)
//   motor    a small boat's outboard: two detuned saws through a low-pass, pitch by throttle (loop)
//   horn     a train's two-tone warning horn in the tunnel
import type { Audio } from './audio';

export class WaterAudio {
  private noise: AudioBuffer | null = null;
  private motor: { o1: OscillatorNode; o2: OscillatorNode; f: BiquadFilterNode; g: GainNode } | null = null;
  private hornUntil = 0;

  constructor(private audio: Audio) {}

  private get ctx() {
    return this.audio.ctx && !this.audio.muted ? this.audio.ctx : null;
  }

  private noiseBuf(ctx: AudioContext) {
    if (!this.noise) {
      const n = ctx.sampleRate;
      this.noise = ctx.createBuffer(1, n, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }

  /** A burst of filtered noise: centre frequency, Q, attack and decay (s), gain. */
  private burst(f: number, q: number, att: number, dec: number, vol: number, sweep = 1, delay = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf(ctx);
    s.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = q;
    bp.frequency.setValueAtTime(f, t);
    bp.frequency.exponentialRampToValueAtTime(Math.max(40, f * sweep), t + att + dec);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + att + dec);
    s.connect(bp).connect(g).connect(this.audio.sfx);
    s.start(t, Math.random() * 0.5);
    s.stop(t + att + dec + 0.05);
  }

  /** `k` 0..1: a toe dipped to a car or a fall from a bridge. */
  splash(k: number) {
    const v = 0.25 + 0.75 * Math.min(1, k);
    this.burst(1400 - 700 * k, 0.8, 0.008, 0.25 + 0.6 * k, 0.5 * v, 0.5);
    this.burst(380 - 150 * k, 1.2, 0.02, 0.4 + 0.9 * k, 0.6 * v, 0.6, 0.02);
    // the water falling back
    for (let i = 0; i < 3 + 6 * k; i++) this.burst(1800 + Math.random() * 1600, 2.5, 0.005, 0.08, 0.08 * v, 0.8, 0.25 + Math.random() * (0.4 + 0.6 * k));
  }

  stroke(k = 1) {
    this.burst(900 + Math.random() * 400, 0.9, 0.04, 0.22, 0.12 * k, 0.6);
  }

  bubbles(n = 4) {
    const ctx = this.ctx;
    if (!ctx) return;
    for (let i = 0; i < n; i++) {
      const t = ctx.currentTime + Math.random() * 0.6;
      const o = ctx.createOscillator();
      o.type = 'sine';
      const f = 300 + Math.random() * 500;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.06);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g).connect(this.audio.sfx);
      o.start(t);
      o.stop(t + 0.09);
    }
  }

  gasp() {
    this.burst(1600, 0.7, 0.05, 0.35, 0.18, 0.7);
  }

  /** The outboard: on while `on`, pitch and level from the throttle (0..1) and speed (0..1). */
  setMotor(on: boolean, throttle = 0, speed = 0) {
    const ctx = this.ctx;
    if (!on || !ctx) {
      if (this.motor) {
        const m = this.motor;
        const t = this.audio.ctx!.currentTime;
        m.g.gain.setTargetAtTime(0, t, 0.08);
        m.o1.stop(t + 0.5);
        m.o2.stop(t + 0.5);
        this.motor = null;
      }
      return;
    }
    if (!this.motor) {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
      o1.type = 'sawtooth';
      o2.type = 'square';
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = 2;
      const g = ctx.createGain();
      g.gain.value = 0;
      o1.connect(f);
      o2.connect(f);
      f.connect(g).connect(this.audio.sfx);
      o1.start();
      o2.start();
      this.motor = { o1, o2, f, g };
    }
    const m = this.motor, t = ctx.currentTime;
    const hz = 38 + 70 * throttle + 25 * speed;
    m.o1.frequency.setTargetAtTime(hz, t, 0.1);
    m.o2.frequency.setTargetAtTime(hz * 0.502, t, 0.1);
    m.f.frequency.setTargetAtTime(380 + 900 * throttle, t, 0.1);
    m.g.gain.setTargetAtTime(0.05 + 0.1 * throttle, t, 0.1);
  }

  /** A train's warning horn (two tones, about 1.2 s); not again for a few seconds. */
  horn(vol = 1) {
    const ctx = this.ctx;
    if (!ctx || ctx.currentTime < this.hornUntil) return;
    this.hornUntil = ctx.currentTime + 3;
    const t = ctx.currentTime;
    for (const [f, d] of [[311, 0], [370, 0.0]] as const) {
      for (const det of [-3, 3]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.detune.value = det;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1800;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t + d);
        g.gain.exponentialRampToValueAtTime(0.07 * vol, t + d + 0.05);
        g.gain.setValueAtTime(0.07 * vol, t + d + 1.0);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.3);
        o.connect(lp).connect(g).connect(this.audio.sfx);
        o.start(t + d);
        o.stop(t + d + 1.35);
      }
    }
  }

  /** A train in the tunnel: low rumble of wheels on rail, level 0..1 (0 stops it). */
  setRumble(k: number) {
    const ctx = this.ctx;
    if (k <= 0.01 || !ctx) {
      if (this.rumble) {
        const r = this.rumble;
        const t = this.audio.ctx!.currentTime;
        r.g.gain.setTargetAtTime(0, t, 0.15);
        r.s.stop(t + 0.8);
        this.rumble = null;
      }
      return;
    }
    if (!this.rumble) {
      const s = ctx.createBufferSource();
      s.buffer = this.noiseBuf(ctx);
      s.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = 0.8;
      const g = ctx.createGain();
      g.gain.value = 0;
      s.connect(f).connect(g).connect(this.audio.sfx);
      s.start();
      this.rumble = { s, f, g };
    }
    const t = ctx.currentTime;
    this.rumble.f.frequency.setTargetAtTime(120 + 520 * k, t, 0.1);
    this.rumble.g.gain.setTargetAtTime(0.32 * k * k, t, 0.1);
  }
  private rumble: { s: AudioBufferSourceNode; f: BiquadFilterNode; g: GainNode } | null = null;

  /** A heavy blow (struck by a train). */
  thud() {
    this.burst(90, 0.6, 0.005, 0.5, 0.9, 0.6);
    this.burst(900, 0.8, 0.002, 0.2, 0.35, 0.5);
  }
}
