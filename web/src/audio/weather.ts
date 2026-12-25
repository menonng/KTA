// The weather's sounds in play (2026-12-11): rain by its strength (a drizzle's ticking to a
// downpour's roar), wind by its speed, thunder after each flash (late by the distance at 340 m/s,
// lower and longer from far off), cicadas on summer days and crickets on late-summer nights, and
// steps crunching in snow or slapping through puddles. Indoors, underground and in a car the
// weather is quieter and muffled (a low-pass by cover).
//
// The insects' loops give way to recordings when audio/street.ts has them (`record`). The other
// buffers are synthesised (audio/weathergen.ts) the first time each is wanted, in a worker
// (audio/weatherWorker.ts; on the main thread one per frame if a worker cannot start), and nothing
// is downloaded for them. The insects' season and hours are estimates: cicadas from late July
// to early September on warm days (08-19 h), crickets from August to early October after dark.
import type { Audio } from './audio';
import type { WeatherHere } from '../sim/weatherlife';
import type { Pcm } from './weathergen';
import { makeWeatherPcm } from './weatherWorker';

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const sstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Loudness of each voice at full strength (0..1 of the effects bus) and the muffling by cover. Estimates. */
export const WEATHER_MIX = {
  rainLight: 0.5,
  rainHeavy: 0.75,
  wind: 0.55,
  cicadas: 0.4,
  crickets: 0.35,
  thunder: 0.9,
  snowStep: 0.42,
  wetStep: 0.3,
  /** Shut in (a station, a building): what is left and the low-pass cut-off. */
  inside: 0.1,
  insideLp: 500,
  /** In a car with the windows up. */
  car: 0.55,
  carLp: 1100,
};

type Voice = 'rainLight' | 'rainHeavy' | 'wind' | 'cicadas' | 'crickets';
interface Loop {
  src: AudioBufferSourceNode;
  f: BiquadFilterNode;
  g: GainNode;
}

/** Day-of-year window with soft edges (days). */
const inSeason = (doy: number, from: number, to: number, edge = 6) => sstep(from - edge, from + edge, doy) * (1 - sstep(to - edge, to + edge, doy));

export class WeatherAudio {
  private bufs = new Map<string, AudioBuffer>();
  private want: string[] = [];
  private loops: Partial<Record<Voice, Loop>> = {};
  private heard = new WeakSet<object>();
  private stepN = 0;
  private here: WeatherHere | null = null;
  private out: GainNode | null = null;
  private worker: Worker | null | undefined;
  private asked = new Set<string>();

  constructor(private audio: Audio) {
    // Steps: the protagonist's footfalls (audio.ts calls this on each one).
    audio.onStep = (speed, under) => this.step(speed, under);
  }

  private get ctx() {
    return this.audio.ctx;
  }

  private toBuffer(p: Pcm): AudioBuffer {
    const ctx = this.ctx!;
    const b = ctx.createBuffer(p.ch.length, p.ch[0].length, p.rate);
    p.ch.forEach((c, i) => b.getChannelData(i).set(c));
    return b;
  }

  /** The buffer `key`, or null while it is being made. */
  private buf(key: string): AudioBuffer | null {
    const b = this.bufs.get(key);
    if (b) return b;
    if (this.asked.has(key)) return null;
    const w = this.startWorker();
    if (w) {
      this.asked.add(key);
      w.postMessage({ key, rate: this.ctx!.sampleRate });
    } else if (!this.want.includes(key)) this.want.push(key);
    return null;
  }

  /** A recorded loop (between `a` and `b` s) takes the place of the synthesised one of voice `v`. */
  record(v: Voice, buf: AudioBuffer, a: number, b: number, gain: number) {
    this.bufs.set(v, buf);
    this.takes[v] = { a, b, gain };
    const L = this.loops[v], ctx = this.ctx;
    if (!L || !ctx) return;
    L.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    L.src.stop(ctx.currentTime + 2.5);
    this.loops[v] = undefined;
  }
  private takes: Partial<Record<Voice, { a: number; b: number; gain: number }>> = {};

  private startWorker(): Worker | null {
    if (this.worker !== undefined) return this.worker;
    try {
      const w = new Worker(new URL('./weatherWorker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (e: MessageEvent<{ key: string } & Pcm>) => {
        if (this.ctx && !this.takes[e.data.key as Voice]) this.bufs.set(e.data.key, this.toBuffer(e.data));
        this.ms.made++;
      };
      w.onerror = () => {
        // fall back to the main thread for whatever was asked
        w.terminate();
        this.worker = null;
        for (const k of this.asked) if (!this.bufs.has(k) && !this.want.includes(k)) this.want.push(k);
        this.asked.clear();
      };
      this.worker = w;
    } catch {
      this.worker = null;
    }
    return this.worker;
  }

  /** Debug: buffers made, and the longest made on the main thread (ms). */
  readonly ms = { made: 0, mainMax: 0 };

  private make(key: string) {
    const t = performance.now();
    this.bufs.set(key, this.toBuffer(makeWeatherPcm(key, this.ctx!.sampleRate)));
    this.ms.made++;
    this.ms.mainMax = Math.max(this.ms.mainMax, Math.round(performance.now() - t));
  }

  private loop(v: Voice): Loop | null {
    const have = this.loops[v];
    if (have) return have;
    const b = this.buf(v);
    const ctx = this.ctx;
    if (!b || !ctx) return null;
    if (!this.out) {
      this.out = ctx.createGain();
      this.out.connect(this.audio.sfx);
    }
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 18000;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(f).connect(g).connect(this.out);
    const k = this.takes[v];
    if (k) (src.loopStart = k.a), (src.loopEnd = k.b);
    src.start(ctx.currentTime, k ? k.a + Math.random() * (k.b - k.a) : Math.random() * b.duration);
    return (this.loops[v] = { src, f, g });
  }

  /** Every frame with where the player hears the weather from. */
  update(_dt: number, h: WeatherHere) {
    const ctx = this.ctx;
    if (!ctx) return;
    this.here = h;
    if (this.want.length) this.make(this.want.shift()!);
    const now = ctx.currentTime;
    const M = WEATHER_MIX;
    const a = h.air;
    // Cover: what reaches the player, and how dull.
    const shut = h.cover;
    const keep = (1 - shut) * (h.car ? M.car : 1) + shut * M.inside;
    const lp = shut > 0.5 ? M.insideLp : h.car ? M.carLp : 18000;
    const liquid = a.rate * (1 - a.snowShare);
    const target: Record<Voice, number> = {
      rainLight: M.rainLight * sstep(0.02, 0.8, liquid) * (1 - 0.55 * sstep(5, 20, liquid)),
      rainHeavy: M.rainHeavy * sstep(1.5, 18, liquid),
      wind: M.wind * sstep(2.5, 13, a.wind) * (h.car ? 0.6 : 1),
      cicadas: M.cicadas * inSeason(h.doy, 200, 250) * sstep(7, 8.5, h.hour) * (1 - sstep(18.5, 19.8, h.hour)) * sstep(22, 27, a.temp) * (1 - sstep(0.05, 1, a.rate)),
      crickets: M.crickets * inSeason(h.doy, 214, 282, 8) * (h.hour >= 12 ? sstep(19, 20.5, h.hour) : 1 - sstep(3.5, 5, h.hour)) * sstep(13, 18, a.temp) * (1 - sstep(0.5, 3, a.rate)),
    };
    for (const v of Object.keys(target) as Voice[]) {
      const want = target[v] * keep * (this.takes[v]?.gain ?? 1);
      const L = want > 0.002 ? this.loop(v) : this.loops[v];
      if (!L) continue;
      L.g.gain.setTargetAtTime(want, now, 0.6);
      L.f.frequency.setTargetAtTime(v === 'wind' ? Math.min(lp, 900 + 160 * a.wind) : lp, now, 0.4);
      if (v === 'wind') L.src.playbackRate.setTargetAtTime(0.75 + 0.035 * Math.min(18, a.wind), now, 1);
    }
    // Thunder: each flash heard once, distance / 340 m/s after it, unless that moment has passed.
    for (const f of h.flashes) {
      if (this.heard.has(f)) continue;
      const delay = f.dist / 340 - f.age;
      if (delay < -1) {
        this.heard.add(f);
        continue;
      }
      const key = `thunder:${f.dist < 1500 ? 600 : f.dist < 4000 ? 2500 : 7000}`;
      const b = this.buf(key);
      if (!b) continue; // made next frame; the flash waits
      this.heard.add(f);
      const vol = M.thunder * (1 - 0.6 * sstep(800, 9000, f.dist)) * keep;
      this.shot(b, vol, Math.max(0, delay), shut > 0.5 ? 300 : h.car ? 700 : 20000, 0.9 + Math.random() * 0.2);
    }
  }

  private shot(b: AudioBuffer, vol: number, delay: number, lp: number, rate = 1) {
    const ctx = this.ctx;
    if (!ctx || vol <= 0.001) return;
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = rate;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lp;
    const g = ctx.createGain();
    g.gain.value = vol;
    s.connect(f).connect(g).connect(this.audio.sfx);
    s.start(ctx.currentTime + delay);
  }

  /** A footfall of the protagonist: snow crunches under it, puddles splash. */
  private step(speed: number, under: boolean) {
    const h = this.here;
    if (!h || under || h.car || h.cover > 0.5) return;
    const g = h.ground;
    const k = Math.min(1, speed / 6);
    this.stepN = (this.stepN + 1 + Math.floor(Math.random() * 3)) % 4;
    if (g.snow > 0.4) {
      const b = this.buf(`snow:${this.stepN}`);
      if (b) this.shot(b, WEATHER_MIX.snowStep * sstep(0.4, 4, g.snow) * (0.6 + 0.5 * k), 0, 20000, 0.92 + Math.random() * 0.16);
    } else if (g.puddle > 0.25 || (g.wet > 0.7 && h.air.rate > 1)) {
      const b = this.buf(`wet:${this.stepN}`);
      if (b) this.shot(b, WEATHER_MIX.wetStep * Math.max(g.puddle, 0.5) * (0.6 + 0.5 * k), 0, 20000, 0.9 + Math.random() * 0.2);
    }
  }

  /** Debug: which voices play how loud, and the buffers made. */
  stats() {
    const out: Record<string, number> = {};
    for (const [k, L] of Object.entries(this.loops)) out[k] = Math.round((L?.g.gain.value ?? 0) * 1000) / 1000;
    return { loops: out, buffers: [...this.bufs.keys()], waiting: [...this.want, ...[...this.asked].filter((k) => !this.bufs.has(k))], worker: !!this.worker, made: this.ms.made, mainMaxMs: this.ms.mainMax };
  }
}
