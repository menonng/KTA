// The sound of the place and of speed, both made here and not downloaded.
//
// The effects are recordings (audio.ts), dry ones: a step or a shot in a 90 m road tunnel sounded as it
// did on an open square. What an echo is, though, is a decaying noise with a few early returns, so the
// rooms are worked out in the browser (`impulse`, as the loudspeakers' in announce.ts): a tunnel's, a
// station hall's and that of a street between houses, whose share follows how closed in the street is.
// And above some 40 km/h the wind and the tyres' roll belong over the engine; both are filtered noise,
// louder on two wheels, duller behind glass, with a hiss of water on a wet road.
import type { Audio } from './audio';
import { impulse } from './announce';

export interface SpaceHere {
  /** Where the ear is. */
  place: 'open' | 'tunnel' | 'hall' | 'cabin';
  /** How closed in the street is, 0 (a square) .. 1 (a lane between tall houses). */
  walls: number;
  /** The vehicle's speed (m/s), 0 on foot; `open`: on two wheels. */
  speed: number;
  open: boolean;
  /** Water on the road, 0..1. */
  wet: number;
}

type Room = { conv: ConvolverNode; wet: GainNode; level: number };
/** Seconds of tail, early returns (s), cut-off of the tail (Hz), share at full. */
const ROOMS: Record<'street' | 'tunnel' | 'hall', [number, number[], number, number]> = {
  street: [0.55, [0.018, 0.031, 0.047, 0.072], 2600, 0.2],
  tunnel: [2.6, [0.02, 0.041, 0.064, 0.09, 0.13], 2200, 0.42],
  hall: [1.5, [0.013, 0.024, 0.039, 0.058], 3600, 0.24],
};

export class SpaceAudio {
  private rooms: Partial<Record<keyof typeof ROOMS, Room>> = {};
  private noise: { wind: [GainNode, BiquadFilterNode]; roll: [GainNode, BiquadFilterNode]; hiss: [GainNode, BiquadFilterNode] } | null = null;
  private wait = 0;
  readonly state = { place: 'open', street: 0, wind: 0, roll: 0, hiss: 0 };
  constructor(private audio: Audio) {}

  private room(k: keyof typeof ROOMS) {
    const have = this.rooms[k];
    if (have) return have;
    const c = this.audio.ctx!, [sec, early, damp] = ROOMS[k];
    const conv = c.createConvolver(), wet = c.createGain();
    conv.buffer = impulse(c, sec, early, damp);
    wet.gain.value = 0;
    this.audio.sfx.connect(conv).connect(wet).connect(this.audio.master);
    return (this.rooms[k] = { conv, wet, level: 0 });
  }

  private noises() {
    const c = this.audio.ctx!, buf = this.audio.noise!;
    const make = (type: BiquadFilterType, f: number, q: number, at: number): [GainNode, BiquadFilterNode] => {
      const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
      s.buffer = buf;
      s.loop = true;
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      g.gain.value = 0;
      s.connect(b).connect(g).connect(this.audio.sfx);
      s.start(c.currentTime, at);
      return [g, b];
    };
    return (this.noise = { wind: make('bandpass', 420, 0.6, 0), roll: make('lowpass', 150, 0.8, 0.7), hiss: make('bandpass', 3800, 0.5, 1.3) });
  }

  update(dt: number, h: SpaceHere) {
    const c = this.audio.ctx;
    if (!c || !this.audio.noise || (this.wait -= dt) > 0) return;
    this.wait = 0.1; // (ten times a second: every value glides)
    const t = c.currentTime, S = this.state;
    S.place = h.place;
    const want = { street: h.place === 'open' ? h.walls : 0, tunnel: h.place === 'tunnel' ? 1 : 0, hall: h.place === 'hall' ? 1 : 0 };
    for (const k of ['street', 'tunnel', 'hall'] as const) {
      const v = want[k] * ROOMS[k][3];
      if (!v && !this.rooms[k]) continue;
      const r = this.room(k);
      if (Math.abs(r.level - v) < 0.004) continue;
      r.level = v;
      r.wet.gain.setTargetAtTime(v, t, 0.35);
    }
    S.street = want.street;
    const v = Math.max(0, h.speed - 4) / 30;
    if (!v && !this.noise) return;
    const n = this.noise ?? this.noises(), k = Math.min(1.4, v);
    // (gusts: the level wanders a little)
    const gust = 0.85 + 0.15 * Math.sin(t * 1.7) * Math.sin(t * 0.63 + 1);
    S.wind = (h.open ? 0.5 : 0.1) * k * k * gust;
    S.roll = (h.open ? 0.1 : 0.34) * k;
    S.hiss = 0.12 * h.wet * k * (h.open ? 1 : 0.55);
    n.wind[0].gain.setTargetAtTime(S.wind, t, 0.2);
    n.wind[1].frequency.setTargetAtTime((h.open ? 380 : 220) + 520 * k, t, 0.2);
    n.roll[0].gain.setTargetAtTime(S.roll, t, 0.2);
    n.roll[1].frequency.setTargetAtTime(90 + 130 * k, t, 0.2);
    n.hiss[0].gain.setTargetAtTime(S.hiss, t, 0.2);
  }
}
