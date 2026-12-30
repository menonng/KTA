// The sky's clouds: four kinds drawn far to near in the sky shader (render/environment.ts), in
// place of the one noise layer that came with three.js' Sky.
//  - cirrus: thin fibres high up, drawn out along the wind;
//  - a sheet at mid height: rolls of stratocumulus, or the small cells of altocumulus, in banks
//    with clear lanes between them; thick and grey it is the overcast of the cloudy and wet days;
//  - towers of distant cumulus standing along the horizon;
//  - cumulus low overhead: white where the sun reaches it, grey flat bases seen from below.
// Each drifts at its own height's pace: the low layer about one cloud-base height in four
// minutes (some 10 m/s at 2 km), the high ones slower across the sky. Which kinds are out and
// how much of each is set by the weather and wanders slowly through a fair day (`cloudState`).
// After the skies in the photographs of 양화로 the user sent in December 2026 (looked at only):
// heavy grey-based cumulus and stratocumulus in banks with blue lanes and bright rims.
//
// `noise`, `Fex`, `Lin`, `vSunE`, `vSunDirection`, `cosTheta`, `direction` and `texColor` are the
// three.js sky shader's own.

import { HUE_KEYS, type Hue } from './skycolor';

/** Outside main(). `rich`: the cumulus is shaded by a second sample towards the sun. */
export const CLOUD_HEAD = (rich: boolean) => /* glsl */ `
${rich ? '#define KTA_CLOUD_RICH' : ''}
uniform vec4 uCloud;  // cover: x cumulus, y sheet, z cirrus, w horizon towers
uniform vec4 uCloudK; // x thickness, y how dark the bases are, z sheet kind (0 rolls .. 1 small cells)
uniform vec2 uWind;   // drift of the low layer, cloud-base heights per second
const mat2 KROT = mat2(0.8, -0.6, 0.6, 0.8);
float kfbm3(vec2 p) {
  float a = noise(p);
  p = KROT * p * 2.03 + 11.7;
  a += 0.5 * noise(p);
  p = KROT * p * 2.01 + 5.3;
  return a + 0.25 * noise(p);
}
float kfine(vec2 p) {
  return 0.125 * noise(p * 8.1 + 3.1) + 0.0625 * noise(KROT * p * 16.3);
}
// round puffs, one to a grid cell and a little off its middle: 1 at a puff's centre, 0 between
float kpuff(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float m = 1.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 r = g + gradient(i + g) * 0.32 + 0.5 - f;
    m = min(m, dot(r, r));
  }
  return clamp(1.0 - sqrt(m) * 1.2, 0.0, 1.0);
}
`;

/** Inside main(), where three.js' own cloud block stood. */
export const CLOUD_BODY = /* glsl */ `
if (direction.y > 0.0) {
  float kDay = max(smoothstep(-0.08, 0.3, vSunDirection.y), 0.03);
  vec3 kSun = vSunE * Fex * 0.22 * 0.04; // 0.22 ~ albedo / pi, 0.04 = the sky's exposure
  vec3 kAmb = Lin * 0.04 + vec3(0.0, 0.0003, 0.00075);
  // lit from every side by sky and ground, a cloud is nearer grey-white than the blue behind it
  kAmb = mix(kAmb, vec3(dot(kAmb, vec3(0.3, 0.5, 0.2))), 0.72);
  // white under a high sun; the red of the low sun is kept for dawn and dusk
  kSun = mix(kSun, vec3(dot(kSun, vec3(0.3, 0.5, 0.2))) * vec3(1.0, 0.99, 0.96), 0.85 * smoothstep(0.05, 0.4, vSunDirection.y)) * 1.7;
  float kSilver = clamp(0.51 / pow(1.49 - cosTheta * 1.4, 1.5), 0.0, 3.0); // forward lobe towards the sun
  vec2 kSunXZ = normalize(vSunDirection.xz + 1e-4);
  float kHz = smoothstep(0.0, 0.07, direction.y);
  // haze between here and the cloud, one figure for all three channels: channel by channel the
  // blue of the sky leaks into the grey of a base and turns it violet
  float kAir = Fex.r;
  vec3 kGlow = uCity * uNight * 0.9; // the city under the clouds by night
#ifdef KTA_SKY_OWN
  // 1 under a high sun. With a low one the clouds show their shaded undersides, lit at the edges and in patches alone.
  float kHigh = smoothstep(0.1, 0.4, vSunDirection.y), kLow = (1.0 - kHigh) * uSkyOwn;
  // (towards the sun the rims shine, but no more than a photograph can hold)
  kSilver = mix(kSilver, min(kSilver, 1.15), uSkyOwn);
  // a fair sky's clouds: their light and their shade from the table (render/skycolor.ts)
  kSun = mix(kSun, max(uCloudLit - uCloudShade, 0.0) * uSkyUnit * mix(1.1, 1.9, kHigh), uSkyOwn);
  kAmb = mix(kAmb, uCloudShade * uSkyUnit, uSkyOwn);
  kDay = mix(kDay, 1.0, uSkyOwn);
#endif

  // cirrus
  if (uCloud.z > 0.0) {
    vec2 r = direction.xz / (direction.y + 0.16) * 1.7 + uWind * time * 0.22 + vec2(90.0, 37.0);
    r = mat2(0.94, 0.34, -0.34, 0.94) * r;
    float wv = noise(r * vec2(0.45, 0.8));
    float wu = noise(r * 0.9 + 21.0);
    // fibres: fine across the wind and a few times longer along it, bent by two slow waves so
    // that they curl into hooks and tufts instead of running straight to a vanishing point
    float f = kfbm3(vec2(r.x * 0.62 + wv * 1.7, r.y * 2.0 - wv * 1.1 + wu * 0.5)) + 0.35 * noise(vec2(r.x * 1.7 + wv * 3.0, r.y * 7.0 + wu * 1.5));
    float banks = noise(r * 0.13 + 5.0) * 0.5 + 0.5;
    float d = f * 0.36 + 0.5 - (1.0 - uCloud.z * (0.2 + 1.1 * banks));
    float a = smoothstep(0.0, 0.5, d) * mix(0.42, 0.62, smoothstep(0.35, 0.65, uCloud.z)) * kHz;
    vec3 col = (kAmb * 0.8 + kSun * (1.1 + 0.4 * kSilver)) * kDay + kGlow * 0.4;
#ifdef KTA_SKY_OWN
    // (the highest cloud keeps the sun longest: cream tufts on the evening's blue)
    col = mix(col, vec3(1.0, 0.95, 0.88) * dot(col, vec3(0.3, 0.6, 0.1)) * 1.45, 0.55 * kLow);
    a = min(a * (1.0 + 0.7 * kLow), 0.92);
#endif
    texColor = mix(texColor, mix(texColor, col, kAir), a);
  }

#ifdef KTA_SKY_OWN
  // an airliner's trail, 10 km up: a bright thread at its head, wider and broken towards its end
  if (uTrail.w > 0.0 && direction.y > 0.05) {
    vec2 q = direction.xz / direction.y - uTrail.xy;
    vec2 td = vec2(cos(uTrail.z), sin(uTrail.z));
    float back = -dot(q, td) / uTrail.w, off = abs(dot(q, vec2(-td.y, td.x)));
    if (back > 0.0 && back < 1.0) {
      float wd = 0.0035 + 0.02 * back + 0.006 * back * noise(q * 14.0);
      float a = clamp(smoothstep(wd, wd * 0.25, off) * smoothstep(0.0, 0.01, back) * (1.0 - back) * (0.75 + 0.35 * noise(q * 9.0)) * 0.85, 0.0, 1.0);
      vec3 col = kAmb + kSun * 1.1;
      texColor = mix(texColor, mix(texColor, col, kAir), a);
    }
  }
#endif

  // the sheet: stratocumulus rolls or altocumulus cells
  if (uCloud.y > 0.0) {
    vec2 q = direction.xz / (direction.y + 0.1) * 1.9 + uWind * time * 0.6 + vec2(40.0, 17.0);
    float rolls = kfbm3(q * 0.9);
    // small puffs in clumps and rows, frayed, each with a lit side towards the sun
    float cells = 0.0, toSun = 0.55;
    if (uCloudK.z > 0.02) {
      vec2 qw = q + 0.16 * vec2(noise(q * 2.1 + 5.0), noise(q * 2.1 + 19.0));
      vec2 qs = qw + kSunXZ * 0.07;
      float rows = noise(KROT * q * vec2(0.7, 2.4)) * 0.22;
      cells = kpuff(qw * vec2(3.6, 5.0)) * 0.72 + kpuff(qw * 11.0) * 0.26 + rows + 0.1 * noise(q * 21.0);
      float there = kpuff(qs * vec2(3.6, 5.0)) * 0.72 + kpuff(qs * 11.0) * 0.26;
      toSun = clamp((cells - rows - there) * 1.5 + 0.5, 0.0, 1.0);
    }
    float n = mix(rolls * 0.5 + 0.5, (rolls * 0.5 + 0.5) * 0.62 + cells * 0.5, uCloudK.z);
    float banks = noise(q * 0.16 + 3.0) * 0.5 + 0.5;
    float d = n - (1.0 - uCloud.y * (0.4 + 1.2 * banks));
    float a = (1.0 - exp(-max(d, 0.0) * 9.0 * uCloudK.x)) * kHz;
    float core = smoothstep(0.05, 0.5, d);
    float lit = mix(1.0, 0.46 - 0.3 * uCloudK.y, core) * mix(1.0, 0.25 + 1.15 * toSun, uCloudK.z);
#ifdef KTA_SKY_OWN
    a = mix(a, (1.0 - exp(-max(d, 0.0) * 18.0 * uCloudK.x)) * kHz, kLow);
    lit = mix(lit, (0.55 * pow(1.0 - core, 2.0) + 1.1 * smoothstep(0.28, 0.6, noise(q * 0.55 + 11.0))) * smoothstep(0.35, 0.95, toSun), kLow);
    core *= 1.0 - 0.7 * uSkyOwn; // (the table's shade is as dark as it gets)
#endif
    vec3 col = (kAmb * (1.0 - 0.65 * core * uCloudK.y) + kSun * lit + kSun * kSilver * (1.0 - core) * 0.3) * kDay + kGlow * (0.5 + 0.8 * lit);
    texColor = mix(texColor, mix(texColor, col, kAir), a);
  }

  // towers of cumulus along the horizon
  if (uCloud.w > 0.0) {
    vec2 c = normalize(direction.xz + 1e-5);
    vec2 cb = c * 2.2 + uWind * time * 0.03;
    float h = uCloud.w * (0.11 * max(0.0, noise(cb) + 0.2) + 0.05 * max(0.0, noise(cb * 2.7 + 9.0)));
    float bl = noise(c * 13.0 + direction.y * vec2(31.0, 17.0)) * 0.5 + 0.25 * noise(c * 29.0 + direction.y * vec2(53.0, 71.0));
    float top = 0.025 + h * (1.0 + 0.3 * bl);
    float a = smoothstep(top, top * 0.7, direction.y) * smoothstep(0.004, 0.03, h);
    float up = clamp(direction.y / top, 0.0, 1.0);
    vec3 col = (kAmb * 0.9 + kSun * (0.4 + 0.6 * up) * (0.82 + 0.3 * bl) * (0.78 + 0.22 * dot(c, kSunXZ))) * kDay + kGlow * 0.6;
    texColor = mix(texColor, mix(texColor, col, clamp(kAir + 0.3, 0.0, 1.0)), a * 0.94);
  }

  // cumulus
  if (uCloud.x > 0.0) {
    vec2 p = direction.xz / (direction.y + 0.08) * 1.6 + uWind * time;
    float ev = time * 0.0035;
    vec2 pw = p + 0.12 * vec2(noise(p * 0.6 + ev), noise(p * 0.6 + 17.0 - ev));
    // heaps: the big shape, with the absolute value of the next octaves bulging its edge outwards
    float f3 = noise(pw * 0.8 + ev * 0.6) * 1.25 + 0.55 * abs(noise(KROT * pw * 1.9 + 4.0)) + 0.3 * abs(noise(pw * 3.7 + 9.0)) - 0.25;
    float banks = noise(p * 0.22 + 31.0) * 0.5 + 0.5;
    float d = (f3 + kfine(pw)) * 0.5 + 0.5 - (1.0 - uCloud.x * (0.35 + 1.3 * banks));
    float a = (1.0 - exp(-max(d, 0.0) * 22.0 * uCloudK.x)) * kHz;
#ifdef KTA_CLOUD_RICH
    // less cloud towards the sun than here: this side is lit
    vec2 ps = pw + kSunXZ * 0.14;
    float toSun = clamp((f3 - (noise(ps * 0.8 + ev * 0.6) * 1.25 + 0.55 * abs(noise(KROT * ps * 1.9 + 4.0)) + 0.05)) * 1.5 + 0.5, 0.0, 1.0);
#else
    float toSun = 0.6;
#endif
    float core = smoothstep(0.03, 0.34, d);
    float lit = mix(1.0, 0.42 - 0.3 * uCloudK.y, core) * (0.55 + 0.45 * toSun) + 0.3 * toSun * (1.0 - core);
    float rim = a * (1.0 - a) * 4.0;
    // under a closed sheet no sun reaches the low cloud: grey scud against the overcast
    float shade = smoothstep(0.75, 1.15, uCloud.y);
    vec3 col = (kAmb * (1.0 - 0.5 * core * uCloudK.y) * (1.0 - 0.4 * shade) + (kSun * lit + kSun * kSilver * rim * 0.6) * (1.0 - shade)) * kDay + kGlow * (0.5 + 0.8 * lit);
    texColor = mix(texColor, mix(texColor, col, kAir), a);
  }
}
`;

export interface CloudState {
  /** Cover of the cumulus, the sheet, the cirrus and the horizon towers. */
  cover: [number, number, number, number];
  /** Thickness, darkness of the bases, kind of sheet (0 rolls .. 1 small cells). */
  k: [number, number, number];
  /** The colours of the clear sky (render/skycolor.ts); missing: azure by day, half fire half pastel low. */
  hue?: Hue;
}

/** The air as the sky needs it: cloud cover 0..1, what falls (0..1), its snow share, how heavy, the season's warmth 0..1, and the date and hour. */
export interface CloudAir {
  cloud: number;
  fall: number;
  snow: number;
  heavy: number;
  warm: number;
  /** Day of the year (fractional) and clock hours. */
  doy: number;
  hours: number;
}

/**
 * The fair skies, each after a photograph the user sent (docs/implementation-plan.md (138)):
 *  heaps     big cumulus overhead, blue-grey underneath with white rims, deep azure in the gaps
 *  steel     next to no cloud, muted dry blue over a pale horizon, a few low streaks
 *  glare     cumulus against the light in milky air
 *  mackerel  rows of small altocumulus over half the sky; at sunset lit from below
 *  feather   wisps of cirrus high up over a pastel sky
 *  banks     broken banks of cloud with gold edges and blue lanes
 *  veil      (cloudy days) a thin sheet the low sun shines through
 */
export type Mood = 'heaps' | 'steel' | 'glare' | 'mackerel' | 'feather' | 'banks' | 'veil';
interface Fair {
  cover: number[]; k: number[]; hue: Hue;
  /** How likely by day and with a low sun, in the cold and in the warm half of the year. */
  day: [number, number]; low: [number, number];
}
const hue = (azure: number, steel: number, pale: number, fire: number, pastel: number, veil = 0): Hue => ({ azure, steel, pale, fire, pastel, veil });
export const MOODS: Record<Mood, Fair> = {
  heaps: { cover: [0.6, 0, 0.12, 0.8], k: [1.25, 0.8, 0.5], hue: hue(1, 0, 0, 0.6, 0.4), day: [3.4, 4], low: [0.5, 1] },
  steel: { cover: [0, 0, 0.22, 0.75], k: [0.9, 0.5, 0.5], hue: hue(0.25, 0.75, 0, 0.25, 0.75), day: [1.1, 0.3], low: [1, 0.4] },
  glare: { cover: [0.44, 0, 0.4, 0.85], k: [1.1, 0.75, 0.5], hue: hue(0.15, 0, 0.85, 0.5, 0.5), day: [1, 2], low: [0.4, 0.8] },
  mackerel: { cover: [0.1, 0.5, 0.2, 0.4], k: [0.8, 0.7, 1], hue: hue(0.7, 0.1, 0.2, 0.35, 0.65), day: [1.4, 1], low: [2, 1.6] },
  feather: { cover: [0.06, 0.4, 0.5, 0.4], k: [0.8, 0.5, 1], hue: hue(0.7, 0.3, 0, 0.3, 0.7), day: [1.6, 0.8], low: [1.6, 1.4] },
  banks: { cover: [0.36, 0.48, 0.24, 0.5], k: [1.05, 0.75, 0.9], hue: hue(0.85, 0, 0.15, 1, 0), day: [1.6, 1.6], low: [2, 2] },
  veil: { cover: [0.25, 0.72, 0.4, 0.5], k: [0.6, 0.8, 0.45], hue: hue(0, 0.3, 0.7, 0, 0, 1), day: [0, 0], low: [0, 0] },
};
const FAIR: Mood[] = ['heaps', 'steel', 'glare', 'mackerel', 'feather', 'banks'];

/** Where one stretch of the day gives way to the next: night, morning, midday, evening. */
const TURN = [5.2, 10.2, 15.3, 20.6];
function pick(day: number, part: number, warm: number, amount: number): Mood {
  let h = Math.imul((day * 4 + part) ^ 0x2b7e1516, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  const r = ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  const low = part !== 2;
  const w = FAIR.map((m) => {
    const p = low ? MOODS[m].low : MOODS[m].day;
    // (little cloud about: the emptier skies are likelier, never certain)
    const full = (MOODS[m].cover[0] + MOODS[m].cover[1]) / 0.76;
    return (p[0] + (p[1] - p[0]) * warm) * (0.7 + 0.3 * (1 - Math.abs(full - amount)));
  });
  let x = r * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) if ((x -= w[i]) <= 0) return FAIR[i];
  return 'heaps';
}
/** The fair sky of an hour of a day: the one of its stretch, and how far the next has come in. */
export function moodAt(doy: number, hours: number, warm: number, amount: number): { a: Mood; b: Mood; mix: number } {
  const day = Math.floor(doy);
  let part = 0;
  while (part < 4 && hours >= TURN[part]) part++;
  // part 0: before dawn (the night of the day before), 1 morning, 2 midday, 3 evening, 4 night
  const id = (p: number): Mood => (p === 4 ? pick(day, 3, warm, amount) : p === 0 ? pick(day - 1, 3, warm, amount) : pick(day, p, warm, amount));
  const a = id(part), next = part < 4 ? TURN[part] : 99;
  const m = Math.min(1, Math.max(0, (hours - (next - 1.1)) / 1.1));
  return { a, b: part < 4 ? id(part + 1) : a, mix: m * m * (3 - 2 * m) };
}

/**
 * What is in the sky. A fair stretch of day has one of the skies above and flows into the next; the
 * overcast, rain and snow decks come over it with the weather. `t` in seconds, `seed` 0..1 (slow
 * swelling and thinning, a little different each calendar day). `held`: one sky whatever the hour (debug).
 */
export function cloudState(air: CloudAir, t: number, seed: number, held: Mood | null = null): CloudState {
  const w = (period: number, phase: number) => 0.5 + 0.5 * Math.sin((t / period + seed * phase) * Math.PI * 2);
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  const step = (a: number, b: number, x: number) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  const amount = step(0.0, 0.5, air.cloud);
  const m = held ? { a: held, b: held, mix: 0 } : moodAt(air.doy, air.hours, air.warm, amount);
  const A = MOODS[m.a], B = MOODS[m.b];
  const cover = A.cover.map((v, i) => lerp(v, B.cover[i], m.mix)), k = A.k.map((v, i) => lerp(v, B.k[i], m.mix));
  const h: Hue = { azure: 0, steel: 0, pale: 0, fire: 0, pastel: 0, veil: 0 };
  for (const q of HUE_KEYS) h[q] = lerp(A.hue[q], B.hue[q], m.mix);
  if (!held) {
    // more of it as the cover grows, and slowly in and out
    const grow = 0.86 + 0.24 * amount;
    cover[0] *= grow * (0.94 + 0.12 * w(1700, 3));
    cover[1] *= grow * (0.92 + 0.16 * w(2900, 7));
    cover[2] *= 0.85 + 0.3 * w(2300, 5);
  }
  const to = (c: number[], kk: number[], f: number) => {
    for (let i = 0; i < 4; i++) cover[i] = lerp(cover[i], c[i], f);
    for (let i = 0; i < 3; i++) k[i] = lerp(k[i], kk[i], f);
  };
  // Overcast, then the rain's or the snow's own deck; a cloudburst is thicker and darker still.
  const grey = held ? 0 : step(0.58, 0.92, air.cloud);
  to([0.42 + 0.1 * w(500, 3), 0.86, 0, 1], [1.3, 0.9, 0.15], grey);
  // (towards evening the dry overcast thins to a veil)
  const V = MOODS.veil, late = grey * (1 - air.fall) * step(15.2, 17, air.hours) * (1 - step(20.5, 21.5, air.hours));
  to(V.cover, V.k, late * 0.85);
  for (const q of HUE_KEYS) h[q] = lerp(h[q], V.hue[q], grey);
  to([lerp(0.5, 0.2, air.snow), lerp(1.25, 1.2, air.snow), 0, 0], [lerp(1.8, 1.5, air.snow), lerp(1.0, 0.6, air.snow), 0], air.fall);
  k[0] += 0.5 * air.heavy * (1 - air.snow);
  return { cover: cover as CloudState['cover'], k: k as CloudState['k'], hue: h };
}
