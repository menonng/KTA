// The weather's sounds, synthesised as sample buffers (2026-12-11): rain from a drizzle to a
// downpour, wind, thunder near and far, cicadas on summer days, crickets on late-summer nights,
// steps in snow and through puddles. Nothing is recorded and nothing is fetched: filtered noise,
// decaying clicks and pulsed tones, built the first time a sound is needed (audio/weather.ts).
// Pure functions of a sample rate and a seed (no Web Audio here), so a script can measure them
// (length, level, spectrum: scratchpad tools, see docs/implementation-plan.md).
//
// The insect calls are made to sound like their kind (참매미 phrases of "맴-맴-맴", 말매미's
// steady hiss, a field cricket's three-pulse chirp at about 4.5 kHz); they are drawn from what is
// written about the songs, not copied from recordings.

export interface Pcm {
  rate: number;
  /** One array per channel. */
  ch: Float32Array[];
}

/** A small seeded random source (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** RBJ biquad, run in place. */
type Kind = 'lp' | 'hp' | 'bp';
function biquad(x: Float32Array, rate: number, kind: Kind, f: number, q = 0.707) {
  const w = (2 * Math.PI * Math.min(f, rate * 0.45)) / rate, cw = Math.cos(w), sw = Math.sin(w), al = sw / (2 * q);
  let b0: number, b1: number, b2: number;
  if (kind === 'lp') [b0, b1, b2] = [(1 - cw) / 2, 1 - cw, (1 - cw) / 2];
  else if (kind === 'hp') [b0, b1, b2] = [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2];
  else [b0, b1, b2] = [al, 0, -al];
  const a0 = 1 + al, a1 = -2 * cw, a2 = 1 - al;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const xi = x[i];
    const y = (b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = xi;
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
  return x;
}

const white = (n: number, r: () => number) => {
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = r() * 2 - 1;
  return x;
};
/** Brown-ish noise (leaky integrated white), normalised. */
const brown = (n: number, r: () => number) => {
  const x = new Float32Array(n);
  let v = 0;
  for (let i = 0; i < n; i++) {
    v = v * 0.995 + (r() * 2 - 1) * 0.1;
    x[i] = v;
  }
  return norm(x, 0.5);
};
function norm(x: Float32Array, peak: number) {
  let m = 1e-9;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  const k = peak / m;
  for (let i = 0; i < x.length; i++) x[i] *= k;
  return x;
}
/** Scale to an RMS level. */
function rmsTo(x: Float32Array, rms: number) {
  let s = 0;
  for (let i = 0; i < x.length; i++) s += x[i] * x[i];
  const k = rms / Math.sqrt(s / x.length + 1e-12);
  for (let i = 0; i < x.length; i++) x[i] *= k;
  return x;
}
/** Make a buffer loop without a click: the last `fade` seconds cross-faded into the start. */
function seam(x: Float32Array, rate: number, fade = 0.25) {
  const n = Math.floor(fade * rate), L = x.length - n;
  const out = new Float32Array(L);
  out.set(x.subarray(0, L));
  for (let i = 0; i < n; i++) {
    const k = i / n;
    out[i] = x[i] * Math.sqrt(k) + x[L + i] * Math.sqrt(1 - k);
  }
  return out;
}
const add = (dst: Float32Array, src: Float32Array, at: number, g = 1) => {
  for (let i = 0; i < src.length && at + i < dst.length; i++) if (at + i >= 0) dst[at + i] += src[i] * g;
};

/** One drop on a hard surface: a short click ringing at `f` Hz. */
function drop(rate: number, f: number, r: () => number) {
  const n = Math.floor(rate * (0.008 + 0.02 * r()));
  const x = new Float32Array(n);
  const dec = 1 / (n * (0.18 + 0.2 * r()));
  let ph = r() * 6.28;
  for (let i = 0; i < n; i++) {
    ph += (2 * Math.PI * f * (1 - 0.25 * (i / n))) / rate;
    x[i] = Math.sin(ph) * Math.exp(-i * dec) + (r() * 2 - 1) * 0.35 * Math.exp(-i * dec * 3);
  }
  return x;
}

/**
 * Rain, one of two layers mixed by strength: `light` (a drizzle to steady rain: a soft hiss and
 * single drops ticking on paving, awnings and cars) or `heavy` (a downpour's roar: dense spray
 * and splashing). Stereo, `secs` long, seamless.
 */
export function rain(rate: number, kind: 'light' | 'heavy', secs = 6, seed = 1): Pcm {
  const ch: Float32Array[] = [];
  for (let c = 0; c < 2; c++) {
    const r = rng(seed * 31 + c * 7 + (kind === 'heavy' ? 1000 : 0));
    const n = Math.floor((secs + 0.25) * rate);
    // the bed: hiss, wider and lower for a downpour
    const bed = white(n, r);
    if (kind === 'light') {
      biquad(bed, rate, 'hp', 1800);
      biquad(bed, rate, 'lp', 9000);
      rmsTo(bed, 0.028);
    } else {
      biquad(bed, rate, 'hp', 350);
      biquad(bed, rate, 'lp', 7000);
      const low = brown(n, r);
      biquad(low, rate, 'lp', 400);
      rmsTo(bed, 0.12);
      rmsTo(low, 0.05);
      for (let i = 0; i < n; i++) bed[i] += low[i];
    }
    // drops: a few a second up close in light rain, hundreds in a downpour
    const per = kind === 'light' ? 70 : 420;
    const count = Math.floor(per * secs);
    for (let k = 0; k < count; k++) {
      const f = kind === 'light' ? 1800 + r() * 5200 : 900 + r() * 5000;
      const d = drop(rate, f, r);
      const g = (kind === 'light' ? 0.05 : 0.035) * (0.25 + r() * r() * 1.5);
      add(bed, d, Math.floor(r() * n), g);
    }
    // the strength breathes a little over the loop
    for (let i = 0; i < n; i++) bed[i] *= 0.88 + 0.12 * Math.sin((2 * Math.PI * i) / n * 2 + c);
    ch.push(seam(bed, rate));
  }
  return { rate, ch };
}

/** Wind: a low roar with slow gusts (its loudness and pitch follow the wind speed when played). */
export function wind(rate: number, secs = 9, seed = 2): Pcm {
  const ch: Float32Array[] = [];
  for (let c = 0; c < 2; c++) {
    const r = rng(seed * 17 + c);
    const n = Math.floor((secs + 0.3) * rate);
    const x = brown(n, r);
    const w = white(n, r);
    biquad(w, rate, 'bp', 500 + c * 90, 0.8);
    biquad(x, rate, 'lp', 700);
    rmsTo(x, 0.12);
    rmsTo(w, 0.03);
    // gusts: a smooth envelope of a few swells per loop
    const g0 = r() * 6.28, g1 = r() * 6.28;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const env = 0.6 + 0.25 * Math.sin(2 * Math.PI * t * 2 + g0) + 0.15 * Math.sin(2 * Math.PI * t * 5 + g1);
      x[i] = (x[i] + w[i] * (0.5 + env)) * env;
    }
    ch.push(seam(x, rate, 0.3));
  }
  return { rate, ch };
}

/**
 * Thunder `dist` metres off: up close a ripping crack and a heavy roll, far off only a low,
 * long grumble (the air takes the highs). Mono, 3 to 9 s.
 */
export function thunder(rate: number, dist: number, seed = 3): Pcm {
  const r = rng(seed);
  const near = Math.max(0, Math.min(1, 1 - (dist - 300) / 4000));
  const secs = 3.5 + 5 * (1 - near) + 2 * r();
  const n = Math.floor(secs * rate);
  const x = brown(n, r);
  const hiss = white(n, r);
  biquad(x, rate, 'lp', 120 + 900 * near * near);
  biquad(hiss, rate, 'lp', 400 + 3600 * near);
  rmsTo(x, 0.2);
  rmsTo(hiss, 0.05 * (0.3 + near));
  // the roll: a few bursts of different echoes, each swelling and fading
  const env = new Float32Array(n);
  const bursts = 3 + Math.floor(r() * 4);
  for (let b = 0; b < bursts; b++) {
    const at = b === 0 ? 0 : r() * 0.7 * secs;
    const rise = 0.05 + 0.4 * r() * (1 - near * 0.8);
    const fall = 0.6 + 2.2 * r();
    const amp = b === 0 ? 1 : 0.35 + 0.6 * r();
    for (let i = 0; i < n; i++) {
      const t = i / rate - at;
      if (t < 0) continue;
      env[i] += amp * (t < rise ? t / rise : Math.exp(-(t - rise) / fall));
    }
  }
  for (let i = 0; i < n; i++) x[i] = (x[i] + hiss[i]) * env[i];
  // a close strike starts with the crack
  if (near > 0.6) {
    const cn = Math.floor(rate * 0.25);
    const crack = white(cn, r);
    biquad(crack, rate, 'hp', 300);
    for (let i = 0; i < cn; i++) crack[i] *= Math.exp(-i / (rate * 0.05)) * (near - 0.6) * 2.2;
    add(x, crack, 0, 0.9);
  }
  // fade the tail to nothing
  const tail = Math.floor(rate * 0.4);
  for (let i = 0; i < tail; i++) x[n - 1 - i] *= i / tail;
  return { rate, ch: [norm(x, 0.85 * (0.45 + 0.55 * near))] };
}

/**
 * Cicadas on a summer day: several 참매미 singing their pulsed "맴맴맴…" phrases (a buzz near
 * 5-6 kHz switched on and off a few times a second, rising and falling) over a 말매미's steady
 * rasp; stereo, seamless.
 */
export function cicadas(rate: number, secs = 8, seed = 4): Pcm {
  const ch: Float32Array[] = [];
  for (let c = 0; c < 2; c++) {
    const r = rng(seed * 13 + c * 3);
    const n = Math.floor((secs + 0.3) * rate);
    const x = new Float32Array(n);
    // the steady rasp (말매미): noise band-passed high, amplitude-modulated fast
    const rasp = white(n, r);
    biquad(rasp, rate, 'bp', 6200 + c * 300, 3);
    biquad(rasp, rate, 'bp', 6200 + c * 300, 3);
    rmsTo(rasp, 0.02);
    for (let i = 0; i < n; i++) x[i] = rasp[i] * (0.7 + 0.3 * Math.sin((2 * Math.PI * 92 * i) / rate));
    // the phrase singers (참매미)
    const singers = 3;
    for (let s = 0; s < singers; s++) {
      const f0 = 4600 + r() * 1500;
      const gain = 0.035 * (0.5 + r() * 0.7);
      const beat = 4.2 + r() * 1.6; // "맴" a second
      let t = r() * 2;
      while (t < secs + 0.3) {
        const phrase = 2 + r() * 3;
        const end = Math.min(secs + 0.3, t + phrase);
        for (let i = Math.floor(t * rate); i < Math.floor(end * rate); i++) {
          const tt = i / rate - t;
          const k = (tt * beat) % 1;
          const on = k < 0.55 ? Math.sin((Math.PI * k) / 0.55) : 0;
          const swell = Math.sin((Math.PI * tt) / phrase);
          const f = f0 * (1 + 0.05 * Math.sin(Math.PI * k));
          // a pulse train of clicks at about 120 Hz under the tone: the buzz
          const tick = 0.6 + 0.4 * Math.sin((2 * Math.PI * 120 * i) / rate);
          x[i] += Math.sin((2 * Math.PI * f * i) / rate) * on * swell * tick * gain;
        }
        t = end + 0.6 + r() * 2.5;
      }
    }
    ch.push(seam(x, rate, 0.3));
  }
  return { rate, ch };
}

/**
 * Crickets on a late-summer night: field crickets' three-pulse chirps near 4.5 kHz, each insect
 * at its own pitch and pace, and a faint high trill behind; stereo, seamless.
 */
export function crickets(rate: number, secs = 7, seed = 5): Pcm {
  const ch: Float32Array[] = [];
  for (let c = 0; c < 2; c++) {
    const r = rng(seed * 19 + c * 5);
    const n = Math.floor((secs + 0.3) * rate);
    const x = new Float32Array(n);
    const bugs = 4;
    for (let b = 0; b < bugs; b++) {
      const f = 4200 + r() * 900;
      const gap = 0.45 + r() * 0.5;
      const gain = 0.03 * (0.4 + r());
      for (let t = r() * gap; t < secs + 0.3; t += gap * (0.92 + 0.16 * r())) {
        for (let p = 0; p < 3; p++) {
          const at = Math.floor((t + p * 0.032) * rate), len = Math.floor(0.02 * rate);
          for (let i = 0; i < len && at + i < n; i++) {
            const e = Math.sin((Math.PI * i) / len);
            x[at + i] += Math.sin((2 * Math.PI * f * (at + i)) / rate) * e * e * gain;
          }
        }
      }
    }
    const trill = white(n, r);
    biquad(trill, rate, 'bp', 7400, 4);
    rmsTo(trill, 0.006);
    for (let i = 0; i < n; i++) x[i] += trill[i] * (0.6 + 0.4 * Math.sin((2 * Math.PI * 38 * i) / rate));
    ch.push(seam(x, rate, 0.3));
  }
  return { rate, ch };
}

/** A step into snow: the squeak and crunch of packed crystals (0.2 s), variant `v`. */
export function snowStep(rate: number, v = 0): Pcm {
  const r = rng(700 + v);
  const n = Math.floor(rate * 0.22);
  const x = new Float32Array(n);
  // grains: many small clicks thick at first, thinning out
  const grains = 260 + Math.floor(r() * 120);
  for (let g = 0; g < grains; g++) {
    const t = Math.pow(r(), 1.7) * 0.18;
    const at = Math.floor(t * rate);
    const len = Math.floor(rate * (0.001 + 0.002 * r()));
    const a = (r() * 2 - 1) * (1 - t / 0.2);
    for (let i = 0; i < len && at + i < n; i++) x[at + i] += a * (1 - i / len);
  }
  biquad(x, rate, 'bp', 2400 + r() * 1200, 0.7);
  // the soft thud of the foot
  const thud = brown(n, r);
  biquad(thud, rate, 'lp', 260);
  for (let i = 0; i < n; i++) x[i] += thud[i] * 0.4 * Math.exp(-i / (rate * 0.03));
  return { rate, ch: [norm(x, 0.7)] };
}

/** A step through standing water: a short slap and splash (0.25 s), variant `v`. */
export function wetStep(rate: number, v = 0): Pcm {
  const r = rng(900 + v);
  const n = Math.floor(rate * 0.25);
  const x = white(n, r);
  biquad(x, rate, 'bp', 1300 + r() * 700, 0.9);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    x[i] *= Math.exp(-t / 0.05) + 0.25 * Math.exp(-Math.abs(t - 0.06) / 0.02);
  }
  for (let k = 0; k < 6; k++) add(x, drop(rate, 1500 + r() * 2500, r), Math.floor(rate * (0.04 + r() * 0.15)), 0.25);
  return { rate, ch: [norm(x, 0.6)] };
}
