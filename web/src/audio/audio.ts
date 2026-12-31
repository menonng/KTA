// Sound: recorded effects only. Every one-shot and loop is cut from CC0 field and foley recordings
// (tools/sfx/build.py → public/audio/sfx, sources in public/audio/CREDITS.md): footsteps, landings,
// punches, the revolver, car crashes and doors, engines per vehicle kind (one recorded loop each,
// pitched with the revs), tyre squeal, the police siren, the horn, the city's traffic, the station's
// ventilation and Line 2 trains and platform doors. Nothing is synthesised as a tone; the echo of the
// place and the noise of wind and tyres at speed are made in the browser (space.ts). The in-car radio
// (radio.ts) and the voices (voice.ts) sit on top. The context starts on the first key press or
// click (browser autoplay rules); the clips load right after.
import { settings } from '../settings';
import { Radio } from './radio';
import { Voice } from './voice';
import { Announcer } from './announce';

/** Engine per vehicle type (traffic.ts T): recorded loop, playback rate at idle and at the top, gears, level. */
interface EngineSpec {
  clip: string;
  idle: number;
  top: number;
  gears: number;
  /** m/s per gear span. */
  span: number;
  vol: number;
}
const CAR: EngineSpec = { clip: 'eng_car', idle: 0.85, top: 2.1, gears: 5, span: 9, vol: 0.55 };
export const ENGINES: Record<number, EngineSpec> = {
  0: CAR,
  1: { ...CAR, clip: 'eng_small', idle: 0.95, top: 2.3 }, // compact: thrashier small engine
  2: { ...CAR, idle: 0.8, top: 1.9 },
  3: CAR, // taxi (LPG sedan)
  4: { clip: 'eng_diesel', idle: 0.9, top: 1.9, gears: 6, span: 6, vol: 0.65 }, // 1-ton truck
  5: { clip: 'eng_bus', idle: 0.9, top: 1.7, gears: 6, span: 5, vol: 0.7 }, // bus
  6: { ...CAR, idle: 0.75, top: 1.8, vol: 0.5 }, // large sedan
  7: CAR,
  8: { clip: 'eng_diesel', idle: 1.0, top: 2.1, gears: 5, span: 8, vol: 0.6 }, // van (diesel)
  9: { ...CAR, clip: 'eng_small' },
  10: { clip: 'eng_scooter', idle: 0.7, top: 1.6, gears: 1, span: 14, vol: 0.45 }, // scooter CVT
  11: { clip: 'eng_moto', idle: 0.9, top: 2.6, gears: 5, span: 6, vol: 0.6 }, // motorbike
};

interface PlayOpts {
  vol?: number;
  rate?: number;
  delay?: number;
  pan?: number;
  /** Low-pass cut-off (Hz): muffles a sound heard through walls or from far away. */
  lp?: number;
}

/** A looping clip with its own gain (and rate) for the continuous voices. */
interface Loop {
  src: AudioBufferSourceNode;
  g: GainNode;
  f: BiquadFilterNode;
  p: StereoPannerNode;
  clip: string;
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export class Audio {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfx!: GainNode;
  music!: GainNode;
  radio: Radio | null = null;
  voice = new Voice((n, o) => this.play(n, { ...o, vol: (o?.vol ?? 1) * settings.voice }));
  /** Subway announcements (loaded the first time the player is underground or on a train). */
  announce = new Announcer(() => (this.ctx ? { ctx: this.ctx, out: this.master } : null));
  private noiseBuf: AudioBuffer | null = null;
  private clips = new Map<string, AudioBuffer>();
  private loops: Record<string, Loop | null> = {};
  private lastPhase = 0;
  private stepN = 0;
  private gear = 1;
  muted = false;
  /** The street's recordings (audio/street.ts): the clip of a footfall by what is underfoot (null: the plain step). */
  footing: ((speed: number, under: boolean) => { buf: AudioBuffer; vol: number; rate: number } | null) | null = null;
  /** The one city loop plays (until the street's own beds do). */
  cityBed = true;
  /** Called on each of the protagonist's footfalls (audio/weather.ts: snow crunch, puddle splash). */
  onStep: ((speed: number, under: boolean) => void) | null = null;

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
    // Radio static between stations.
    const n = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.radio = new Radio(ctx, this.music, this.noiseBuf);
    void this.load();
  }

  /** Fetch and decode every clip listed in sfx/index.json (about 3 MB). */
  private async load() {
    const ctx = this.ctx!;
    const index = (await fetch('audio/sfx/index.json').then((r) => r.json())) as Record<string, { len: number; loop: boolean }>;
    await Promise.all(
      Object.keys(index).map(async (k) => {
        try {
          const b = await fetch(`audio/sfx/${k}.mp3`).then((r) => r.arrayBuffer());
          this.clips.set(k, await ctx.decodeAudioData(b));
        } catch {
          /* a missing clip only silences that sound */
        }
      }),
    );
    for (const k of ['tyre', 'siren', 'horn', 'city', 'vent', 'heli', 'freewheel']) this.loops[k] = this.loop(k);    // Spoken lines (tools/voice, machine-generated Korean speech): decoded after the effects.
    try {
      const groups = (await fetch('audio/voice/index.json').then((r) => r.json())) as Record<string, string[]>;
      await Promise.all(
        Object.values(groups).flat().map(async (k) => {
          try {
            const b = await fetch(`audio/voice/${k}.mp3`).then((r) => r.arrayBuffer());
            this.clips.set(k, await ctx.decodeAudioData(b));
          } catch {
            /* missing line: that line stays silent */
          }
        }),
      );
      this.voice.lines = groups;
    } catch {
      /* no voice bank: grunts and screams only */
    }
  }

  /** Two seconds of white noise, once the sound runs. */
  get noise() {
    return this.noiseBuf;
  }

  /** A loaded clip of the effects bank. */
  clip(name: string) {
    return this.clips.get(name);
  }

  /** One-shot clip. */
  play(name: string, o: PlayOpts = {}, buf = this.clips.get(name)) {
    const ctx = this.ctx;
    if (!ctx || !buf) return 0;
    const t = ctx.currentTime + (o.delay ?? 0);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = o.rate ?? 1;
    const g = ctx.createGain();
    g.gain.value = o.vol ?? 1;
    let node: AudioNode = s;
    if (o.lp) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = o.lp;
      node = node.connect(f);
    }
    if (o.pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = o.pan;
      node = node.connect(p);
    }
    node.connect(g).connect(this.sfx);
    s.start(t);
    return buf.duration / (o.rate ?? 1);
  }

  /** A looping clip, started silent; the caller drives gain and rate. */
  private loop(name: string): Loop | null {
    const ctx = this.ctx;
    const buf = this.clips.get(name);
    if (!ctx || !buf) return null;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 20000;
    const p = ctx.createStereoPanner();
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(f).connect(p).connect(g).connect(this.sfx);
    src.start(ctx.currentTime, Math.random() * buf.duration);
    return { src, g, f, p, clip: name };
  }

  step(speed: number, under: boolean) {
    // Sneakers on paving: a walking take, or a running take when sprinting; never the same twice running.
    const run = speed > 4.2;
    this.stepN = (this.stepN + 1 + Math.floor(Math.random() * 6)) % 8;
    const k = Math.min(1, speed / 6);
    const on = this.footing?.(speed, under);
    if (on) this.play('', { vol: (0.28 + 0.4 * k) * on.vol, rate: on.rate }, on.buf);
    else this.play(`${run ? 'run' : 'step'}${this.stepN}`, { vol: 0.28 + 0.4 * k, rate: 0.93 + Math.random() * 0.12, lp: under ? 5000 : undefined });
    this.onStep?.(speed, under);
  }

  /** One-shot game events (play.events, moves.events, market, station). `v`: strength or loudness. */
  event(k: string, v = 0) {
    if (!this.ctx) return;
    const r = () => 0.95 + Math.random() * 0.1;
    switch (k) {
      case 'jump':
        this.play('cloth', { vol: 0.35, rate: r() });
        break;
      case 'land':
        this.play(pick(['land', 'land2']), { vol: 0.55, rate: r() });
        break;
      case 'landHard':
        this.play('fall', { vol: 0.9, rate: r() });
        break;
      case 'roll':
        this.play('cloth_roll', { vol: 0.6 });
        this.play('land2', { vol: 0.35, delay: 0.15 });
        break;
      case 'vault':
      case 'clamber':
        this.play('cloth', { vol: 0.4, rate: r() });
        this.play('land2', { vol: 0.3, delay: 0.1, rate: 1.1 });
        break;
      case 'crash': {
        // By impact speed: a knock, a bodywork crunch, or a full smash with glass.
        const s = Math.min(1, v / 20);
        this.play(v > 14 ? 'crash_big' : v > 6 ? 'crash_mid' : 'crash_light', { vol: 0.55 + 0.45 * s, rate: r() });
        break;
      }
      case 'scrape':
        // A glance along a wall or a parked car (play.ts): a short, thin grind, quiet.
        this.play('crash_light', { vol: 0.1 + 0.05 * Math.min(3, v), rate: 1.55 + Math.random() * 0.2, lp: 2600 });
        break;
      case 'pedHit':
        this.play('bodyhit', { vol: 0.9, rate: r() });
        this.play('crash_light', { vol: 0.35, rate: 0.8 });
        break;
      case 'pedDown':
        // A body going down: the thud a moment after the blow.
        this.play(pick(['fall', 'fall_heavy']), { vol: 0.55, delay: 0.45, rate: r() });
        break;
      case 'pedThud':
        // A thrown body hitting the ground (or a wall), louder the faster it came down.
        this.play(v > 6 ? 'fall_heavy' : 'fall', { vol: Math.min(0.9, 0.3 + v * 0.07), rate: r() });
        break;
      case 'hitByCar':
        this.play('bodyhit', { vol: 1, rate: 0.9 });
        this.play('crash_light', { vol: 0.5, rate: 0.85 });
        this.play('fall', { vol: 0.6, delay: 0.35 });
        break;
      case 'enter':
      case 'exit':
        this.play('door_open', { vol: 0.6 });
        this.play('door_close', { vol: 0.8, delay: 0.75, rate: r() });
        break;
      case 'crime':
        // The wanted sting: a police siren's short whoop.
        this.play('siren_chirp', { vol: 0.45, lp: 6000 });
        break;
      case 'wasted':
        this.play('fall_heavy', { vol: 1 });
        break;
      case 'busted':
        this.play('cuffs', { vol: 0.9 });
        break;
      case 'blank':
      case 'shot':
        // Police fire heard down the street: distant cracks with the echo off the buildings.
        this.play(pick(['gun_far', 'gun_far2']), { vol: v ? 0.9 : 0.7, rate: r() });
        break;
      case 'pshot':
        // The player's gun, close: the crack (by weapon class), then the tail rolling off the buildings.
        if (v === 1) {
          this.play('smg', { vol: 0.8, rate: r() });
          if (Math.random() < 0.3) this.play('gun_tail', { vol: 0.2, delay: 0.02, lp: 2200 });
        } else if (v === 2) {
          this.play('shotgun', { vol: 1, rate: r() });
          this.play('gun_tail', { vol: 0.45, delay: 0.03, lp: 1800, rate: 0.85 });
        } else if (v === 3) {
          this.play('rifle', { vol: 0.95, rate: r() });
          this.play('gun_tail', { vol: 0.3, delay: 0.02, lp: 2600 });
        } else {
          this.play('gun', { vol: 1, rate: r() });
          this.play('gun_tail', { vol: 0.35, delay: 0.02, lp: 2500 });
        }
        break;
      case 'boom':
        // A blast: the sharp crack close by, the long rumble always (muffled with distance).
        if (v > 0.5) this.play('boom_near', { vol: v, rate: 0.9 + Math.random() * 0.1 });
        this.play('boom', { vol: 0.5 + 0.5 * v, lp: 1200 + 9000 * v, rate: 0.92 + Math.random() * 0.08 });
        break;
      case 'c4place':
        this.play('velcro', { vol: 0.5, rate: 1.2 });
        this.play('land2', { vol: 0.25, delay: 0.15, rate: 1.4 });
        break;
      case 'c4beep':
        this.play('dry', { vol: 0.7, rate: 1.3 });
        break;
      case 'knock':
        this.play('knock', { vol: 0.8 });
        break;
      case 'bmDoor':
        // A heavy steel door: the car door recordings slowed right down.
        this.play('door_open', { vol: 0.7, rate: 0.62 });
        this.play('door_close', { vol: 0.9, delay: 0.55, rate: 0.6 });
        break;
      case 'gas':
        this.play('dry', { vol: 0.8 });
        this.play('spray', { vol: 0.7, delay: 0.03 });
        break;
      case 'zap':
        this.play('zap_short', { vol: 0.8, rate: r() });
        break;
      case 'swing':
        this.play(pick(['swing', 'swing2']), { vol: 0.5, rate: r() });
        break;
      case 'poke':
        // A cane, an umbrella or a drunk's loose fist landing on the protagonist: a dull tap.
        this.play('bodyhit', { vol: 0.4, rate: 1.25 + Math.random() * 0.15 });
        break;
      case 'punchHit':
        this.play(pick(['punch', 'punch2']), { vol: 0.85, rate: r() });
        break;
      case 'dry':
        this.play('dry', { vol: 0.8 });
        break;
      // Line 2 trains at the platform (v: 0..1 loudness by distance; muffled from the concourse).
      case 'trainIn':
        this.play('train_in', { vol: 0.9 * v, lp: v < 1 ? 1200 : undefined });
        break;
      case 'trainOut':
        this.play('train_out', { vol: 0.9 * v, lp: v < 1 ? 1200 : undefined });
        break;
      case 'doorOpen':
        this.play('psd_open', { vol: 0.7 * v });
        break;
      case 'doorClose':
        this.play('psd_close', { vol: 0.75 * v, delay: 2.2 });
        break;
      case 'reload':
        this.play('reload', { vol: 0.7 });
        break;
      case 'taser':
        this.play(v ? 'taser' : 'zap_short', { vol: 0.8 });
        if (v) this.play('zap', { vol: 0.6, delay: 0.6 });
        break;
      case 'baton':
        this.play('bodyhit', { vol: 0.8, rate: 1.1 });
        this.play('punch2', { vol: 0.5 });
        break;
      case 'armor':
        this.play('velcro', { vol: 0.7 });
        break;
      case 'cash':
        this.play('cash', { vol: 0.6 });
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
    /** How fast that rotor turns (1: at flying speed). */
    heliSpin?: number;
  }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const tc = 0.06;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8 * settings.master, now, 0.1);
    this.music.gain.setTargetAtTime(0.55 * settings.music, now, 0.1);
    // Footsteps on the beat of the stride (two per gait cycle).
    if (s.onFoot) {
      const ph = s.onFoot.phase;
      const crossed = (this.lastPhase < 0.5 && ph >= 0.5) || ph < this.lastPhase;
      if (crossed && s.onFoot.speed > 0.4) this.step(s.onFoot.speed, s.onFoot.under);
      this.lastPhase = ph;
    }
    const L = this.loops;
    // Engine: the recorded loop of this vehicle kind, its rate following the revs.
    const c = s.car;
    const spec = c ? ENGINES[c.t] : undefined;
    if (spec && (!L.engine || L.engine.clip !== spec.clip)) {
      if (L.engine) {
        L.engine.g.gain.setTargetAtTime(0, now, 0.05);
        L.engine.src.stop(now + 0.3);
      }
      L.engine = this.loop(spec.clip);
    }
    if (c && spec && L.engine) {
      const v = Math.abs(c.v);
      // Gearbox: revs climb through each gear span and drop on the shift.
      let rpm: number;
      if (spec.gears <= 1) rpm = Math.min(1, v / spec.span) * 0.85 + 0.15 * Math.max(0, c.throttle);
      else {
        const g = Math.min(spec.gears, 1 + Math.floor(v / spec.span));
        if (g !== this.gear) this.gear = g;
        const inGear = (v - (g - 1) * spec.span) / spec.span;
        rpm = 0.25 + 0.75 * Math.min(1, inGear * (g === spec.gears ? 0.6 : 1)) * (0.8 + 0.2 / g);
        if (v < 0.5) rpm = 0.12 + 0.3 * Math.max(0, c.throttle);
      }
      const load = Math.max(0, c.throttle);
      L.engine.src.playbackRate.setTargetAtTime(spec.idle + (spec.top - spec.idle) * rpm, now, tc);
      L.engine.f.frequency.setTargetAtTime(1500 + 9000 * rpm * (0.5 + 0.5 * load), now, tc);
      L.engine.g.gain.setTargetAtTime(spec.vol * (0.45 + 0.35 * rpm + 0.2 * load), now, tc);
    } else if (L.engine) L.engine.g.gain.setTargetAtTime(0, now, 0.15);
    // Tyres: handbrake slides and hard cornering at speed (not on two wheels).
    if (L.tyre) {
      const v = c ? Math.abs(c.v) : 0;
      const slip = c ? (c.brake && v > 5 ? 1 : 0) + Math.max(0, (c.slip - 1.5) / 3) : 0;
      L.tyre.g.gain.setTargetAtTime(c && c.t < 10 ? Math.min(0.5, slip * 0.35) : 0, now, 0.05);
      L.tyre.src.playbackRate.setTargetAtTime(0.9 + 0.2 * Math.min(1, v / 25), now, 0.1);
    }
    // Bicycles: the freewheel ticking with the wheel speed.
    if (L.freewheel) {
      const bike = c && (c.t === 12 || c.t === 13) ? Math.abs(c.v) : 0;
      L.freewheel.g.gain.setTargetAtTime(bike > 0.5 ? Math.min(0.35, bike / 20) : 0, now, 0.1);
      L.freewheel.src.playbackRate.setTargetAtTime(0.6 + Math.min(1.2, bike / 8), now, 0.1);
    }
    if (L.heli) {
      const spin = s.heliSpin ?? 1;
      L.heli.g.gain.setTargetAtTime(s.heli !== null ? Math.min(0.7, 25 / Math.max(25, s.heli)) * Math.min(1, spin * 1.1) : 0, now, 0.3);
      L.heli.src.playbackRate.setTargetAtTime(0.35 + 0.65 * spin, now, 0.2);
    }
    if (L.horn) L.horn.g.gain.setTargetAtTime(s.horn && c && c.t < 12 ? 0.45 : 0, now, 0.02);
    // The nearest police car's siren, panned to where it is and dulled with distance.
    if (L.siren) {
      if (s.siren) {
        L.siren.g.gain.setTargetAtTime(Math.min(0.5, 8 / Math.max(8, s.siren.d)), now, 0.1);
        L.siren.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, s.siren.pan)), now, 0.1);
        L.siren.f.frequency.setTargetAtTime(Math.max(1500, 16000 - s.siren.d * 90), now, 0.2);
      } else L.siren.g.gain.setTargetAtTime(0, now, 0.2);
    }
    // City traffic with the street's busyness; underground the station's ventilation instead.
    if (L.city) {
      L.city.g.gain.setTargetAtTime(s.under || !this.cityBed ? 0 : 0.12 + 0.2 * Math.min(1, s.traffic), now, 0.5);
      L.city.f.frequency.setTargetAtTime(c && c.t < 10 ? 2500 : 12000, now, 0.5);
    }
    if (L.vent) L.vent.g.gain.setTargetAtTime(s.under ? 0.3 : 0, now, 0.5);
    // Radio plays inside vehicles with an engine (GTA style); fades out on foot.
    this.radio?.update(!!c && c.t !== 12 && c.t !== 13);
  }
}
