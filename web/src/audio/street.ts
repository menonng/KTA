// What the street sounds like to somebody on foot (2026-12-24): recorded traffic far off by day and
// by night, a crowd's murmur where there is a crowd, the vehicles that go by one by one (tyres and
// engine, by distance, side and speed), buses letting off air and opening their doors, the horns
// of drivers the player holds up (render/traffic.ts `honks`), sparrows by day, rain on the
// canopies along the shop fronts, the shop door's bell, and shoes on paving or on asphalt.
//
// The clips (web/public/audio/street, cut by tools/sfx/street.py from public-domain and CC0
// recordings; docs/licenses.md) are fetched after the sound has started, a group at a time: the
// night's, summer's and the rain's only once they are wanted. Until they are there, or if they
// never come, the old city loop and the synthesised insects (audio/weather.ts) play as before.
// Levels were set by measured loudness (LUFS), not by ear.
import { ENGINES, type Audio } from './audio';
import type { WeatherAudio } from './weather';
import type { Traffic, TrafficCar } from '../render/traffic';

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const sstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Gains on clips that all stand at about -23 LUFS (one-shots: at their own peak). Estimates. */
export const STREET_MIX = {
  /** The traffic far off: on an empty street, and what a busy road adds. */
  bed: 0.17,
  bedBusy: 0.33,
  murmur: 0.5,
  /** A vehicle at 3 m: its tyres at 40 km/h, its engine. */
  roll: 0.85,
  engine: 0.55,
  horn: 0.75,
  air: 0.5,
  door: 0.45,
  bird: 0.2,
  awning: 0.45,
  bell: 0.4,
  /** The one cicada singing near by (the chorus is WEATHER_MIX.cicadas). */
  aemaemi: 0.28,
  /** Shoes on paving, against the plain step. */
  pave: 1.25,
  /** Heard through a car's windows; in a shop's room. */
  car: 0.5,
  carLp: 1500,
  room: 0.35,
  roomLp: 1800,
};
/** Vehicles are heard this far (m), and at most so many at once. */
const REACH = 60, VOICES = 5;
const T_BUS = 5, T_BICYCLE = 12;

interface Clip {
  g: string;
  a?: number;
  b?: number;
}
interface Loop {
  src: AudioBufferSourceNode;
  f: BiquadFilterNode;
  p: StereoPannerNode;
  g: GainNode;
}
/** One vehicle going by: tyres and engine through one filter, pan and gain. */
interface Voice {
  car: TrafficCar;
  roll: Loop;
  eng: Loop | null;
  clip: string;
  v: number;
  d: number;
}
interface BusState {
  v: number;
  dwell: number;
  top: number;
}

export interface StreetHere {
  /** The player, and the camera's heading (rad; + to the left, as the siren's pan in main.ts). */
  x: number;
  y: number;
  z: number;
  cam: number;
  hour: number;
  doy: number;
  temp: number;
  /** mm/h of rain (no snow), and whether a roof is over the player. */
  rain: number;
  roofed: boolean;
  under: boolean;
  car: boolean;
  /** In the room of a shop (1) or of a convenience store (2); 0: not. */
  room: number;
  /** x, z, .. of the people on the street (4 numbers each), and how many are out. */
  crowd: Float32Array;
  people: number;
}

export interface StreetDeps {
  traffic: Traffic;
  /** Is there a wall within `r` m of (x, z)? */
  wall(x: number, z: number, r: number): boolean;
  weather(): WeatherAudio | null;
}

export class StreetAudio {
  private index: Record<string, Clip> | null = null;
  private bufs = new Map<string, AudioBuffer>();
  private asked = new Set<string>();
  private beds: Record<string, Loop | null> = {};
  private voices: Voice[] = [];
  private buses = new Map<TrafficCar, BusState>();
  private t = 0;
  private slow = 0;
  private busy = 0.3;
  private crowdK = 0;
  private byWall = false;
  private birdT = 6;
  private cicadaT = 20;
  private stepN = 0;
  private room = 0;
  private here: StreetHere | null = null;
  /** Debug: what was sounded how often. */
  readonly count: Record<string, number> = {};

  constructor(private audio: Audio, private d: StreetDeps) {
    void fetch('audio/street/index.json').then((r) => r.json()).then((j: Record<string, Clip>) => {
      this.index = j;
      return this.load('base');
    }).then(() => {
      audio.footing = (speed, under) => this.footing(speed, under);
    }).catch((e) => console.warn('[street sound]', e));
  }

  /** Fetch a group's clips (once), three at a time. */
  private async load(group: string) {
    if (!this.index || this.asked.has(group)) return;
    this.asked.add(group);
    const names = Object.keys(this.index).filter((k) => this.index![k].g === group);
    const one = async () => {
      for (let k = names.shift(); k; k = names.shift()) {
        try {
          const r = await fetch(`audio/street/${k}.mp3`);
          if (r.ok) this.bufs.set(k, await this.audio.ctx!.decodeAudioData(await r.arrayBuffer()));
        } catch {
          /* that sound stays as it was without it */
        }
      }
    };
    await Promise.all([one(), one(), one()]);
    // The insects' synthesised loops give way to the recorded ones.
    for (const [k, v, gain] of [['cicada', 'cicadas', 1], ['cricket', 'crickets', 0.4]] as const) {
      const b = this.bufs.get(k), c = this.index[k];
      if (b && c) this.recorded.push([v, b, c.a!, c.b!, gain]);
    }
  }
  private recorded: ['cicadas' | 'crickets', AudioBuffer, number, number, number][] = [];

  private loop(name: string, buf = this.bufs.get(name)): Loop | null {
    const ctx = this.audio.ctx;
    if (!ctx || !buf) return null;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const c = this.index![name];
    const a = c?.a ?? 0, b = c?.b ?? buf.duration;
    if (c?.b) (src.loopStart = a), (src.loopEnd = b);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 18000;
    const p = ctx.createStereoPanner(), g = ctx.createGain();
    g.gain.value = 0;
    src.connect(f).connect(p).connect(g).connect(this.audio.sfx);
    src.start(ctx.currentTime, a + Math.random() * (b - a));
    return { src, f, p, g };
  }

  private stop(l: Loop | null) {
    if (!l) return;
    const now = this.audio.ctx!.currentTime;
    l.g.gain.setTargetAtTime(0, now, 0.08);
    l.src.stop(now + 0.5);
    l.src.onended = () => l.g.disconnect();
  }

  /** A one-shot, `at` a place (louder than `ref` m away it does not get), or in the player's ears. */
  private shot(name: string, vol: number, o: { rate?: number; delay?: number; pan?: number; at?: { x: number; y?: number; z: number }; ref?: number; lp?: number; dry?: boolean } = {}) {
    const ctx = this.audio.ctx, buf = this.bufs.get(name), h = this.here;
    if (!ctx || !buf || !h) return;
    let pan = o.pan ?? 0, lp = o.lp ?? 18000;
    if (o.at) {
      const d = Math.hypot(o.at.x - h.x, (o.at.y ?? 0) - h.y, o.at.z - h.z), ref = o.ref ?? 5;
      vol *= ref / Math.max(ref, d);
      pan = this.pan(o.at.x, o.at.z, d);
      lp = Math.min(lp, 17000 / (1 + d / 25));
    }
    const [k, cut] = o.dry ? [1, 18000] : this.muffle(h);
    if (vol * k < 0.004) return;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner(), g = ctx.createGain();
    s.buffer = buf;
    s.playbackRate.value = o.rate ?? 1;
    f.type = 'lowpass';
    f.frequency.value = Math.min(lp, cut);
    p.pan.value = pan;
    g.gain.value = vol * k;
    s.connect(f).connect(p).connect(g).connect(this.audio.sfx);
    s.start(ctx.currentTime + (o.delay ?? 0));
    this.count[name] = (this.count[name] ?? 0) + 1;
  }

  private pan(x: number, z: number, d: number) {
    const h = this.here!;
    // (right beside the player it is on both sides)
    return -Math.sin(Math.atan2(x - h.x, z - h.z) - h.cam) * Math.min(0.85, d / 6);
  }

  /** What is left of the street, and the low-pass, where the player is. */
  private muffle(h: StreetHere): [number, number] {
    const M = STREET_MIX;
    return h.under ? [0, 400] : h.car ? [M.car, M.carLp] : h.room ? [M.room, M.roomLp] : [1, 18000];
  }

  /** The clip for a footfall: shoes on paving, off the roads; null: the plain step (asphalt, floors). */
  private footing(speed: number, under: boolean): { buf: AudioBuffer; vol: number; rate: number } | null {
    const h = this.here;
    if (!h || under || h.room || h.y > 2 || this.d.traffic.laneNear(h.x, h.z, 6) < 1.7) return null;
    this.stepN = (this.stepN + 1 + Math.floor(Math.random() * 8)) % 10;
    const buf = this.bufs.get(`pave${this.stepN}`);
    if (!buf) return null;
    this.count.pave = (this.count.pave ?? 0) + 1;
    return { buf, vol: STREET_MIX.pave, rate: speed > 4.2 ? rnd(1.05, 1.16) : rnd(0.94, 1.05) };
  }

  update(dt: number, h: StreetHere) {
    const ctx = this.audio.ctx;
    this.here = h;
    const honks = this.d.traffic.honks;
    if (!ctx || !this.index) {
      honks.length = 0;
      return;
    }
    const now = ctx.currentTime, M = STREET_MIX;
    this.t += dt;
    if ((this.slow -= dt) < 0) {
      this.slow = 0.4;
      this.look(h);
    }
    const [keep, cut] = this.muffle(h);
    // The beds: day and night cross over at dusk and dawn.
    const night = h.hour > 12 ? sstep(18.5, 21, h.hour) : 1 - sstep(5.5, 7.5, h.hour);
    if (night > 0) void this.load('night');
    if (h.rain > 0.2) void this.load('rain');
    if (h.doy > 192 && h.doy < 292 && h.temp > 12) void this.load('summer');
    const has = (k: string) => (this.beds[k] ??= this.loop(k));
    const level = M.bed + M.bedBusy * this.busy;
    const dayB = has('bed_day'), nightB = night > 0 ? has('bed_night') : null;
    // (without the night's yet: the day's goes on)
    const nk = nightB ? night : 0;
    this.set(dayB, level * Math.cos((nk * Math.PI) / 2) * keep, Math.min(12000, cut));
    this.set(nightB, level * Math.sin((nk * Math.PI) / 2) * keep, Math.min(12000, cut));
    this.audio.cityBed = !dayB;
    const crowd = this.crowdK > 0.01 ? has('murmur') : this.beds.murmur ?? null;
    this.set(crowd, M.murmur * this.crowdK * keep, cut);
    const rain = h.rain > 0.2 && this.byWall && !h.car && !h.room ? sstep(0.2, 6, h.rain) : 0;
    this.set(rain ? has('awning') : this.beds.awning ?? null, M.awning * rain * keep, cut);

    this.vehicles(dt, h, now, keep, cut);
    this.stops();
    for (const o of honks) {
      // A bus sounds a third lower, a scooter higher; no two cars the same.
      const two = o.t === 10 || o.t === 11, own = 1 + (((o.seed * 37) % 11) - 5) * 0.012;
      const rate = (o.t === T_BUS ? 0.8 : o.t === 4 || o.t === 8 ? 0.9 : two ? 1.32 : 1) * own;
      const at = { x: o.x, y: o.y, z: o.z }, vol = M.horn * (two ? 0.6 : 1);
      const name = o.kind === 0 ? 'horn_tap' : o.kind === 1 ? 'horn_two' : 'horn_long';
      this.shot(name, vol, { rate, at, ref: 6 });
      if (o.kind === 3) this.shot(name, vol, { rate, at, ref: 6, delay: 1.5 / rate });
    }
    honks.length = 0;

    // Sparrows by day, a few chirps at a time; fewer where the traffic roars.
    if ((this.birdT -= dt) < 0) {
      this.birdT = rnd(5, 16) * (1 + this.busy);
      const light = sstep(6, 7.5, h.hour) * (1 - sstep(17, 18.5, h.hour));
      if (light > 0.5 && h.rain < 0.5 && h.temp > -8 && h.y > -1) {
        const pan = rnd(-0.8, 0.8), vol = M.bird * rnd(0.35, 1), rate = rnd(0.94, 1.08);
        for (let k = 0, at = 0, n = 2 + Math.floor(Math.random() * 5); k < n; k++, at += rnd(0.25, 1.3)) this.shot(`chirp${Math.floor(Math.random() * 8)}`, vol * rnd(0.7, 1), { pan, rate: rate * rnd(0.97, 1.03), delay: at, lp: 9000 });
      }
    }
    if (this.bufs.has('aemaemi') && (this.cicadaT -= dt) < 0) {
      this.cicadaT = rnd(35, 90);
      if (h.temp > 23 && h.doy > 200 && h.doy < 262 && h.hour > 7.5 && h.hour < 19 && h.rain < 0.1) this.shot('aemaemi', M.aemaemi * rnd(0.5, 1), { pan: rnd(-0.7, 0.7), rate: rnd(0.97, 1.03) });
    }
    const w = this.d.weather();
    if (w) for (const r of this.recorded.splice(0)) w.record(...r);
    // The bell over the shop's door, in and out.
    if (h.room !== this.room) {
      this.bell(h.room || this.room, h.room > 0);
      this.room = h.room;
    }
  }

  /** The bell on a shop's door, the chime of a convenience store's. */
  bell(room: number, into: boolean) {
    this.shot(room === 2 ? 'cvs_chime' : into ? 'shop_bell' : 'shop_bell_shut', STREET_MIX.bell, { rate: room === 2 ? 1 : rnd(0.96, 1.04), dry: true });
  }

  private set(l: Loop | null, vol: number, lp: number) {
    if (!l) return;
    const now = this.audio.ctx!.currentTime;
    l.g.gain.setTargetAtTime(vol, now, 0.8);
    l.f.frequency.setTargetAtTime(lp, now, 0.2);
  }

  /** What changes slowly: how busy the roads are, how many people are about, a wall near by. */
  private look(h: StreetHere) {
    let n = 0;
    for (const c of this.d.traffic.cars) {
      const d = Math.hypot(c.x - h.x, c.z - h.z);
      if (d < 180) n += (1 - d / 180) * (c.v > 1 ? 1 : 0.4);
    }
    this.busy += (clamp01(n / 9) - this.busy) * 0.15;
    let p = 0;
    if (Math.abs(h.y) < 3) for (let i = 0, k = 0; i < h.people && k + 1 < h.crowd.length; i++, k += 4) {
      const dx = h.crowd[k] - h.x, dz = h.crowd[k + 1] - h.z, q = dx * dx + dz * dz;
      if (q < 1600) p += 1 / (1 + q / 100);
    }
    // (two passers-by are not a crowd)
    this.crowdK += (sstep(0.8, 12, p) ** 0.7 - this.crowdK) * 0.2;
    this.byWall = !h.under && h.rain > 0.2 && (h.roofed || this.d.wall(h.x, h.z, 2.4));
  }

  /** The nearest vehicles, each with its own tyres and engine. */
  private vehicles(dt: number, h: StreetHere, now: number, keep: number, cut: number) {
    const M = STREET_MIX;
    const near: { c: TrafficCar; d: number }[] = [];
    if (keep > 0) for (const c of this.d.traffic.cars) {
      if (c.t >= T_BICYCLE || Math.abs(c.x - h.x) > REACH || Math.abs(c.z - h.z) > REACH) continue;
      const d = Math.hypot(c.x - h.x, c.y - h.y, c.z - h.z);
      if (d < REACH) near.push({ c, d });
    }
    // (one already heard keeps its voice against another about as near)
    const held = new Set(this.voices.map((v) => v.car));
    near.sort((a, b) => a.d - (held.has(a.c) ? 5 : 0) - (b.d - (held.has(b.c) ? 5 : 0)));
    near.length = Math.min(near.length, VOICES);
    this.voices = this.voices.filter((v) => {
      if (near.some((n) => n.c === v.car) && ENGINES[v.car.t]?.clip === v.clip) return true;
      this.stop(v.roll);
      this.stop(v.eng);
      return false;
    });
    for (const { c, d } of near) {
      let v = this.voices.find((q) => q.car === c);
      const E = ENGINES[c.t] ?? ENGINES[0];
      if (!v) {
        const roll = this.loop('roll');
        if (!roll) return;
        v = { car: c, roll, eng: this.loop(E.clip, this.audio.clip(E.clip)), clip: E.clip, v: c.v, d };
        this.voices.push(v);
      }
      // (moved elsewhere by the traffic: no swoop)
      const jump = Math.abs(d - v.d) > 6;
      const closing = jump || dt <= 0 ? 0 : (v.d - d) / dt;
      const pull = dt > 0 ? clamp01((c.v - v.v) / dt / 2) : 0;
      v.d = d;
      v.v = c.v;
      const dop = 1 / (1 - Math.max(-30, Math.min(30, closing)) / 340);
      const far = (3 / Math.max(3, d)) ** 1.15 * (1 - sstep(REACH * 0.7, REACH, d)) * keep;
      const pan = this.pan(c.x, c.z, d), lp = Math.min(cut, 16000 / (1 + d / 18));
      const big = c.t === T_BUS ? 1.35 : c.t === 4 || c.t === 8 ? 1.12 : c.t >= 10 ? 0.45 : 1;
      const inGear = E.gears > 1 ? (c.v % E.span) / E.span : Math.min(1, c.v / E.span);
      const parts: [Loop | null, number, number][] = [
        [v.roll, M.roll * big * Math.min(1.5, (c.v / 11) ** 1.4), (0.82 + (0.25 * c.v) / 12) * (c.t === T_BUS ? 0.85 : 1)],
        [v.eng, M.engine * E.vol * (0.4 + 0.25 * clamp01(c.v / 8) + 0.5 * pull), E.idle + (E.top - E.idle) * (c.v < 0.5 ? 0 : 0.2 + 0.4 * inGear)],
      ];
      for (const [l, vol, rate] of parts) {
        if (!l) continue;
        l.g.gain.setTargetAtTime(vol * far, now, 0.1);
        l.src.playbackRate.setTargetAtTime(rate * dop, now, 0.12);
        l.p.pan.setTargetAtTime(pan, now, 0.08);
        l.f.frequency.setTargetAtTime(lp, now, 0.1);
      }
    }
  }

  /** Buses near by: air let off as they come to a stand, the doors at the stop. */
  private stops() {
    const h = this.here!, M = STREET_MIX;
    for (const [c] of this.buses) if (Math.hypot(c.x - h.x, c.z - h.z) > 80 || !this.d.traffic.cars.includes(c)) this.buses.delete(c);
    for (const c of this.d.traffic.cars) {
      if (c.t !== T_BUS || Math.abs(c.x - h.x) > 50 || Math.abs(c.z - h.z) > 50) continue;
      const dwell = Math.max(0, c.dwell ?? 0);
      let b = this.buses.get(c);
      if (!b) this.buses.set(c, (b = { v: c.v, dwell, top: c.v }));
      b.top = Math.max(b.top, c.v);
      const at = { x: c.x, y: c.y, z: c.z };
      // (a bus creeping up in a queue brakes with its feet, so to speak: only after a real run)
      if (c.v < 0.1 && b.v >= 0.1 && b.top > 3) {
        this.shot('bus_air', M.air, { at, ref: 5 });
        b.top = 0;
      }
      if (dwell > 0 && !b.dwell) {
        this.shot('bus_door', M.door, { at, ref: 5, delay: 0.7 });
        this.shot('bus_kneel', M.door * 0.7, { at, ref: 5, delay: 1.5 });
      } else if (dwell < 1.1 && b.dwell >= 1.1) this.shot('bus_door', M.door, { at, ref: 5, rate: 0.92 });
      b.v = c.v;
      b.dwell = dwell;
    }
  }

  /** Debug (`__kta.streetSound()`): what plays how loud, and what was sounded. */
  stats() {
    const r = (x: number) => Math.round(x * 1000) / 1000;
    const loops: Record<string, number> = {};
    for (const [k, l] of Object.entries(this.beds)) if (l) loops[k] = r(l.g.gain.value);
    return {
      loaded: this.bufs.size, groups: [...this.asked], loops, busy: r(this.busy), crowd: r(this.crowdK), wall: this.byWall, city: this.audio.cityBed,
      vehicles: this.voices.map((v) => ({ t: v.car.t, d: r(v.d), kmh: Math.round(v.car.v * 3.6), roll: r(v.roll.g.gain.value), engine: r(v.eng?.g.gain.value ?? 0), pan: r(v.roll.p.pan.value) })),
      count: { ...this.count },
    };
  }
}
