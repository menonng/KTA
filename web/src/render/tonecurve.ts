// How the daytime picture is exposed (quality field `tone`, 높음·최상; ?qo=tone:false for the old one):
//  - a weighted meter: the middle and the lower part of the picture count, the sky little, and the
//    correction is a partial one, so a lane stays darker than an avenue;
//  - local tone: a pixel in a bright neighbourhood is held back, one in a dark neighbourhood lifted,
//    by what lies round it and not by its own value, so the contrast of the small things stays.
//    Where the neighbourhood itself is mixed (a roof against the sky, a sign's edge) the pixel's
//    own value takes over (the guided filter's weighting), so no glow runs round the edges;
//  - a curve that is straight up to the middle and then rolls off to a white point well over 1,
//    partly along the brightest channel, so bright brick stays brick and does not turn yellow-white;
//  - the day's colour (tint, split tone, contrast, saturation) is not set here but in environment.ts
//    GRADE alone: two places multiplied into one another had each to undo part of the other's work.
// By night the old path runs as it was (uTone 0); at dusk the two are mixed.
import { Q } from '../settings';

export const TONE_ON = Q.tone && Q.bloom > 0;

/** The numbers, in one place. EV = stops (powers of two). */
export const TONE = {
  /** What the metered average should come to after exposure. */
  target: 0.33,
  /** Share of the way there the exposure goes, and its limits (EV). */
  follow: 0.56, evMin: -1.6, evMax: 2.7,
  /**
   * Under a high sun the eye gets used to a lane in the shade: once the average is under this (log2), the exposure
   * goes this much further per EV, up to so many EV (a lane at noon must not be darker than the same one at dusk).
   */
  shadeAt: -3.15, shadeFollow: 1.4, shadeMax: 1.3,
  /** EV taken from the streets while the sun is low in a clear sky. */
  dusk: 0.9,
  /** EV taken from all that stands under a clear sky while one looks towards the sun (a photograph against the light), by day and with it low. */
  against: 1.1, againstLow: 1.0,
  /** Seconds to get used to a darker place (the picture brightens) and to a brighter one. */
  brighten: 0.9, darken: 0.45,
  /** Weight of the meter at the picture's edge and on the sky (1 in the middle). */
  edge: 0.35, sky: 0.3,
  /**
   * The sky (and what fades into it) is exposed as if the picture's average were this (log2), whatever the street in
   * front is: its colours are those of photographs (render/skycolor.ts), where a dark street does not wash the
   * blue out. `skyHold`: how strictly.
   */
  skyAt: -0.2, skyHold: 0.92, skyExposure: 1.02, skyContrast: 1.32,
  /** EV the sky is given with the sun low, and its tint then: measured beside the table (tools/checks/skypage.entry.ts). */
  skyLow: 0.62, skyLowTint: [0.985, 1.03, 1.06],
  /** Local tone: EV held back per EV over the average, lifted per EV under it, and the limits. */
  hold: 0.16, lift: 0.14, localMin: -0.8, localMax: 1.4,
  /** Variance (EV squared) round a pixel at which half of its own value counts as surroundings. */
  mixed: 0.6,
  /** The curve: straight up to here, white at this many times white; share of the hue-keeping one. */
  knee: 0.25, white: 3, hue: 0.55, toe: 0.012,
  /** The value on the screen that the day's contrast (environment.ts GRADE) turns about. */
  pivot: 0.42,
};

const f = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v));

/**
 * The surroundings: 8 x 8 pixels (first pass), then 4 x 4 of those averaged into one: the log2 of
 * the luminance (+ 3, for half-float precision) and its square. Of logs, so that a strip of sky
 * over a roof does not outweigh the roof.
 */
export const wideFs = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uFirst;
varying vec2 vUv;
void main() {
  vec2 s = vec2(0.0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    vec3 c = textureLod(tSrc, vUv + (vec2(float(x), float(y)) - 1.5) * uTexel, 0.0).rgb;
    if (uFirst > 0.5) {
      float l = bad3(c) ? 0.0 : clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.0, 100.0);
      c.x = log2(l + 1e-4) + 3.0;
      c.y = c.x * c.x;
    }
    s += c.xy;
  }
  gl_FragColor = vec4(s / 16.0, 0.0, 1.0);
}`;

/** The weighted average (log2 luminance), read from the surroundings; sky by the depth there. */
export const meterGlsl = /* glsl */ `
uniform sampler2D tWide;
uniform sampler2D tDepth;
uniform float uToneDt;
float meter() {
  float s = 0.0, n = 0.0;
  for (int y = 0; y < 18; y++) for (int x = 0; x < 32; x++) {
    vec2 p = (vec2(float(x), float(y)) + 0.5) / vec2(32.0, 18.0);
    vec2 q = (p - vec2(0.5, 0.4)) / 0.33;
    float w = mix(${f(TONE.edge)}, 1.0, exp(-dot(q, q)));
    if (textureLod(tDepth, p, 0.0).x >= 0.99999) w *= ${f(TONE.sky)};
    s += (textureLod(tWide, p, 0.0).x - 3.0) * w;
    n += w;
  }
  return s / n;
}
float meterEase(float prev) {
  float t = meter();
  if (bad(t)) t = -3.0;
  if (bad(prev) || prev == 0.0) prev = t;
  return prev + (t - prev) * (1.0 - exp(-uToneDt / (t < prev ? ${f(TONE.brighten)} : ${f(TONE.darken)})));
}`;

/** For the composite: what turns the scene's light into the picture. */
export const toneGlsl = /* glsl */ `
uniform sampler2D tWide;
uniform vec2 uWideSize;
uniform float uTone;
uniform vec3 uDayTint, uDayShadow, uDayHigh;
uniform vec4 uDayGrade; // contrast, saturation, 1 under a high clear sun, 1 under a clear sky
// Cubic B-spline over a coarse grid in four bilinear lookups: no cell shows.
vec2 wideAt(vec2 uv) {
  vec2 p = uv * uWideSize - 0.5, i = floor(p), t = p - i, t2 = t * t, t3 = t2 * t;
  vec2 w0 = (1.0 - 3.0 * t + 3.0 * t2 - t3) / 6.0, w1 = (4.0 - 6.0 * t2 + 3.0 * t3) / 6.0, w3 = t3 / 6.0, w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 a = (i - 0.5 + w1 / g0) / uWideSize, b = (i + 1.5 + w3 / g1) / uWideSize;
  return (textureLod(tWide, a, 0.0).xy * g0.x + textureLod(tWide, vec2(b.x, a.y), 0.0).xy * g1.x) * g0.y
       + (textureLod(tWide, vec2(a.x, b.y), 0.0).xy * g0.x + textureLod(tWide, b, 0.0).xy * g1.x) * g1.y;
}
vec3 toneCurve(vec3 x) {
  const float A = ${f(TONE.knee)}, W = ${f((TONE.white - TONE.knee) / (1 - TONE.knee))}, T = ${f(TONE.toe)};
  vec3 t = max(x - A, 0.0) / (1.0 - A);
  vec3 hi = A + (1.0 - A) * t * (1.0 + t / (W * W)) / (1.0 + t);
  vec3 lo = x * x / (x + T) * ((A + T) / A);
  return min(mix(lo, hi, step(A, x)), 1.0);
}
/** Scene light to picture (sRGB, before the vignette's dither). metered: the average, log2; skyK: 1 on the sky, 0 in the street; against: 1 with the open sun before one. */
vec3 tonePicture(vec3 c, vec2 uv, float metered, float skyK, float against) {
  metered = mix(metered, ${f(TONE.skyAt)}, skyK * ${f(TONE.skyHold)} * uDayGrade.w);
  c = max(c, 0.0);
  vec2 wide = wideAt(uv);
  float own = log2(dot(c, vec3(0.2126, 0.7152, 0.0722)) + 1e-4) + 3.0;
  float var = max(wide.y - wide.x * wide.x, 0.0);
  float d = mix(wide.x, own, var / (var + ${f(TONE.mixed)})) - 3.0 - metered;
  // (what does not change over the sky: the exposure, tint and contrast its table was made with)
  float base = mix(uExposure, ${f(TONE.skyExposure)}, skyK * uDayGrade.w) / 0.6;
  float ev = clamp((log2(${f(TONE.target)} / base) - metered) * ${f(TONE.follow)}, ${f(TONE.evMin)}, ${f(TONE.evMax)});
  ev += uDayGrade.z * clamp((${f(TONE.shadeAt)} - metered) * ${f(TONE.shadeFollow)}, 0.0, ${f(TONE.shadeMax)});
  // (against a clear evening sky the city stands darker, towards a silhouette)
  ev -= ${f(TONE.dusk)} * (1.0 - uDayGrade.z) * uDayGrade.w * (1.0 - skyK);
  ev -= mix(${f(TONE.againstLow)}, ${f(TONE.against)}, uDayGrade.z) * against * uDayGrade.w * (1.0 - skyK);
  ev += clamp(-d * (d > 0.0 ? ${f(TONE.hold)} : ${f(TONE.lift)}), ${f(TONE.localMin)}, ${f(TONE.localMax)});
  float low = skyK * uDayGrade.w * min(1.4 * (1.0 - uDayGrade.z), 1.0);
  c *= base * exp2(ev + ${f(TONE.skyLow)} * low) * mix(vec3(1.0), vec3(${TONE.skyLowTint.map(f).join()}), low);
  vec3 tint = uDayTint * mix(uDayShadow, uDayHigh, smoothstep(0.02, 0.8, dot(c, vec3(0.2126, 0.7152, 0.0722))));
  // (the table's colours are for the noon's tint: the evening's would yellow them a second time)
  c *= mix(tint, vec3(1.025, 1.008, 0.92), skyK * uDayGrade.w);
  float m = max(max(c.r, c.g), max(c.b, 1e-6));
  c = mix(toneCurve(c), c / m * toneCurve(vec3(m)).x, ${f(TONE.hue)});
  float g = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return clamp(mix(vec3(g), c, uDayGrade.y), 0.0, 1.0);
}
/** Contrast on the screen's own scale, about its middle: neither end is cut off. */
vec3 toneContrast(vec3 s, float skyK) {
  const float P = ${f(TONE.pivot)};
  float k = mix(uDayGrade.x, ${f(TONE.skyContrast)}, skyK * uDayGrade.w);
  return mix(P * pow(s / P, vec3(k)), 1.0 - (1.0 - P) * pow((1.0 - s) / (1.0 - P), vec3(k)), step(P, s));
}`;
