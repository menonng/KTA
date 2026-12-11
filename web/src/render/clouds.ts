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
    float a = smoothstep(0.0, 0.5, d) * 0.42 * kHz;
    vec3 col = (kAmb * 0.8 + kSun * (1.1 + 0.4 * kSilver)) * kDay + kGlow * 0.4;
    texColor = mix(texColor, mix(texColor, col, kAir), a);
  }

  // the sheet: stratocumulus rolls or altocumulus cells
  if (uCloud.y > 0.0) {
    vec2 q = direction.xz / (direction.y + 0.1) * 1.9 + uWind * time * 0.6 + vec2(40.0, 17.0);
    float rolls = kfbm3(q * 0.9);
    // small round puffs in rows: two blob fields a little out of step
    float cells = uCloudK.z > 0.02 ? kpuff(q * 2.3 + rolls * 0.35) * 0.9 + 0.12 * noise(q * 9.0) : 0.0;
    float n = mix(rolls * 0.5 + 0.5, (rolls * 0.4 + 0.5) * 0.5 + cells * 0.62, uCloudK.z);
    float banks = noise(q * 0.16 + 3.0) * 0.5 + 0.5;
    float d = n - (1.0 - uCloud.y * (0.4 + 1.2 * banks));
    float a = (1.0 - exp(-max(d, 0.0) * 9.0 * uCloudK.x)) * kHz;
    float core = smoothstep(0.05, 0.5, d);
    float lit = mix(1.0, 0.46 - 0.3 * uCloudK.y, core);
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
}

/** The air as the sky needs it: cloud cover 0..1, what falls (0..1), its snow share, how heavy, and the season's warmth 0..1. */
export interface CloudAir {
  cloud: number;
  fall: number;
  snow: number;
  heavy: number;
  warm: number;
}

/**
 * What is in the sky: the weather sets it, and a fair day wanders between a few scattered
 * cumulus, a sky of altocumulus, cirrus alone and heavy banks with blue lanes. `t` in seconds,
 * `seed` 0..1 (the day's sky: a different one each calendar day). The sky follows the air
 * (render/environment.ts hands it over, eased): the fair states scale with the cloud cover and
 * blend into the overcast, rain and snow decks.
 */
export function cloudState(air: CloudAir, t: number, seed: number): CloudState {
  const w = (period: number, phase: number) => 0.5 + 0.5 * Math.sin((t / period + seed * phase) * Math.PI * 2);
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  const step = (a: number, b: number, x: number) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  // The fair sky, by how much cloud there is: from a few puffs to broken banks. Summer builds
  // cumulus and towers on the horizon, the cold half of the year keeps more cirrus.
  const amount = step(0.02, 0.6, air.cloud);
  const cover = [
    (0.2 + 0.3 * w(1700, 3)) * (0.25 + 1.1 * amount) * lerp(0.8, 1.12, air.warm),
    Math.max(0, w(2900, 7) - 0.42) * 0.95 * Math.min(1, amount * 1.3),
    (0.12 + 0.5 * w(2300, 5)) * lerp(0.3, 1.1, amount) * lerp(1.15, 0.85, air.warm),
    (0.35 + 0.65 * w(3100, 11)) * amount * lerp(0.6, 1.15, air.warm),
  ];
  const k = [1, 0.55 + 0.3 * w(1900, 13), w(4100, 17)];
  const to = (c: number[], kk: number[], f: number) => {
    for (let i = 0; i < 4; i++) cover[i] = lerp(cover[i], c[i], f);
    for (let i = 0; i < 3; i++) k[i] = lerp(k[i], kk[i], f);
  };
  // Overcast, then the rain's or the snow's own deck; a cloudburst is thicker and darker still.
  to([0.42 + 0.1 * w(500, 3), 0.86, 0, 1], [1.3, 0.9, 0.15], step(0.58, 0.92, air.cloud));
  to([lerp(0.5, 0.2, air.snow), lerp(1.25, 1.2, air.snow), 0, 0], [lerp(1.8, 1.5, air.snow), lerp(1.0, 0.6, air.snow), 0], air.fall);
  k[0] += 0.5 * air.heavy * (1 - air.snow);
  return { cover: cover as CloudState['cover'], k: k as CloudState['k'] };
}
