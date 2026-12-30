// The colours of a fair sky on the tiers with the painted panorama (높음·최상), after nine photographs
// the user sent in December 2026 (looked at only; docs/implementation-plan.md (138) says what each
// shows). A physical model of one clean atmosphere (three.js' Sky, Preetham) gives every fair day the
// same pale cyan; real ones differ: deep azure between heaps of cumulus after rain, the muted steel
// blue of a dry winter noon, the milky glare of humid air with the sun in it, and evenings that burn
// or go pastel. So the clear sky is a gradient over the elevation, one towards the sun and one away
// from it, set by the sun's height and the day's kind of sky (`Hue`), and the clouds get their light
// and their shade from the same table. Overcast, rain and snow keep the model they had.
import * as THREE from 'three';

/** How much of each colouring: the first three by day (they sum to 1), the last three with a low sun (likewise). */
export interface Hue {
  azure: number; steel: number; pale: number;
  fire: number; pastel: number; veil: number;
}
export const HUE_KEYS = ['azure', 'steel', 'pale', 'fire', 'pastel', 'veil'] as const;

/** Elevations (degrees) of the five stops of a gradient. */
const STOPS = [0, 6, 16, 36, 90];
interface Look {
  /** Towards the sun and away from it, horizon to zenith, as they come out on the screen. */
  sun: string[]; away: string[];
  /** A cloud in the light (with its strength) and in the shade. */
  lit: string; litK: number; shade: string;
  /** The glow round the sun: colour, strength wide and close. */
  glow: string; wide: number; close: number;
}
const DAY_GLOW = { glow: '#fff4e2', wide: 0.1, close: 0.7 };
const DAYS: Record<'azure' | 'steel' | 'pale', Look> = {
  azure: { sun: ['#cfdfec', '#b0cfee', '#86b6f0', '#5596e6', '#2c69c4'], away: ['#b4cfe8', '#94beec', '#6ca6ec', '#4487de', '#255fb8'], lit: '#fffdf9', litK: 1.2, shade: '#7a8fb0', ...DAY_GLOW },
  steel: { sun: ['#c3d3de', '#abc4da', '#88abce', '#608cbf', '#40699f'], away: ['#a8c2d8', '#93b2d1', '#769cc6', '#5482b7', '#386096'], lit: '#fbf8f2', litK: 1.05, shade: '#8a9cb4', ...DAY_GLOW },
  pale: { sun: ['#cdd6da', '#bccad4', '#a6bacd', '#8ba9c9', '#5f86b8'], away: ['#adc0d0', '#9cb6d0', '#85a7d0', '#6993c6', '#4877b2'], lit: '#fffaf0', litK: 1.15, shade: '#8b98aa', glow: '#fff6e6', wide: 0.3, close: 1.5 },
};
/** With the sun low, by its height in degrees. */
const LOW: Record<'fire' | 'pastel' | 'veil', { at: number; look: Look }[]> = {
  fire: [
    { at: 9, look: { sun: ['#f3d6a8', '#ecdcba', '#c0d2da', '#78a4d4', '#386aae'], away: ['#b8b8ca', '#b7c3d8', '#94b2da', '#5c8ecc', '#3363a8'], lit: '#ffe6c6', litK: 1.1, shade: '#7f8cab', glow: '#ffe2b0', wide: 0.3, close: 1.6 } },
    { at: 3, look: { sun: ['#f4b266', '#efc988', '#c6cdb8', '#7399bf', '#355a92'], away: ['#a79bb2', '#bba9b8', '#9ba9c4', '#5f86b4', '#30558c'], lit: '#ffca92', litK: 1.0, shade: '#656d92', glow: '#ffc070', wide: 0.42, close: 1.8 } },
    { at: -0.6, look: { sun: ['#ee7f36', '#eeae5e', '#b9bfa8', '#5d82a8', '#2d4672'], away: ['#8d84a2', '#b094a6', '#8d94b0', '#53719c', '#2a426e'], lit: '#ffb274', litK: 0.95, shade: '#545c80', glow: '#ff9c48', wide: 0.42, close: 1.4 } },
    { at: -4, look: { sun: ['#b9502c', '#b87a50', '#787f92', '#40598a', '#1c2f5c'], away: ['#485274', '#606486', '#52628a', '#344b7a', '#192c5a'], lit: '#d0705c', litK: 0.8, shade: '#3e4669', glow: '#e06838', wide: 0.25, close: 0.3 } },
    { at: -8, look: { sun: ['#573c46', '#3e3d56', '#293654', '#192644', '#0d1630'], away: ['#1f263f', '#212a46', '#1d2745', '#15203b', '#0b132b'], lit: '#33344b', litK: 0.5, shade: '#1a2239', glow: '#5a3a3a', wide: 0.05, close: 0 } },
  ],
  pastel: [
    { at: 9, look: { sun: ['#f0ddc2', '#e8ddce', '#ccd7e0', '#9fbcda', '#6a95c6'], away: ['#c9c5d1', '#c2cadb', '#a9c0dd', '#82a9d6', '#5b89c1'], lit: '#ffecd0', litK: 1.12, shade: '#98a2b8', glow: '#ffeccb', wide: 0.3, close: 1.4 } },
    { at: 3, look: { sun: ['#f2cba4', '#efd3b6', '#dcd3cb', '#b1c5d6', '#80a4c8'], away: ['#c7b6c3', '#cfc0ca', '#bbc1d2', '#97b3d2', '#6d95c0'], lit: '#ffd3a8', litK: 1.08, shade: '#949ab0', glow: '#ffd2a0', wide: 0.34, close: 1.3 } },
    { at: -0.6, look: { sun: ['#efae8c', '#f0c0a2', '#dfc7bd', '#b2c2d0', '#7f9fc0'], away: ['#b8a4b8', '#cbb2c0', '#b9b6c8', '#93a9c6', '#6687b0'], lit: '#fab594', litK: 1.02, shade: '#8a90a8', glow: '#ffb088', wide: 0.3, close: 0.9 } },
    { at: -4, look: { sun: ['#c97e6a', '#c69687', '#9d97a8', '#667ca4', '#365284'], away: ['#626488', '#78749a', '#6a789e', '#4c6897', '#2e497b'], lit: '#cf8579', litK: 0.8, shade: '#545d80', glow: '#d8806a', wide: 0.2, close: 0.2 } },
    { at: -8, look: { sun: ['#573c46', '#3e3d56', '#293654', '#192644', '#0d1630'], away: ['#1f263f', '#212a46', '#1d2745', '#15203b', '#0b132b'], lit: '#33344b', litK: 0.5, shade: '#1a2239', glow: '#5a3a3a', wide: 0.05, close: 0 } },
  ],
  // a thin sheet over the whole sky, yellow where the sun stands behind it
  veil: [
    { at: 9, look: { sun: ['#e6d3a8', '#dccfae', '#c4c0b2', '#a8aaac', '#8f959c'], away: ['#a9abb0', '#adafb2', '#a2a6ab', '#9499a1', '#858c96'], lit: '#e9dcbc', litK: 1, shade: '#7e838b', glow: '#ffe6ac', wide: 0.5, close: 0.8 } },
    { at: 2, look: { sun: ['#e4ad62', '#d8b582', '#bbae98', '#9a9896', '#80848b'], away: ['#97969c', '#a09d9f', '#94969b', '#868a92', '#777d87'], lit: '#e6c48a', litK: 0.95, shade: '#70747e', glow: '#ffd07c', wide: 0.55, close: 0.6 } },
    { at: -4, look: { sun: ['#8f5f46', '#84694f', '#656068', '#4b5062', '#363d50'], away: ['#474b5c', '#4d5060', '#474c5e', '#3b4256', '#2e3548'], lit: '#8a6a5c', litK: 0.7, shade: '#3c4254', glow: '#a06a48', wide: 0.2, close: 0 } },
    { at: -8, look: { sun: ['#3a3038', '#302f3d', '#262b3b', '#1c2232', '#131927'], away: ['#1e2230', '#1f2433', '#1c2131', '#171c2b', '#111624'], lit: '#2c2c38', litK: 0.5, shade: '#1a1e2c', glow: '#5a3a3a', wide: 0.03, close: 0 } },
  ],
};

/**
 * From a colour on the screen to the light that gives it (the day's exposure, tint and curve undone):
 * measured with tools/checks/skypage.entry.ts, where the sky is put beside its own table.
 */
const GAIN = [0.74, 0.7, 0.78], SAT = 1 / 1.18;

/** A look as numbers: 5 x sun, 5 x away, lit, shade, glow (linear light), then wide, close. */
const N = 5 * 3 * 2 + 9 + 2;
const tmp = new THREE.Color();
const flat = (l: Look): Float32Array => {
  const o = new Float32Array(N);
  let i = 0;
  const put = (hex: string, k = 1) => {
    tmp.set(hex);
    const y = 0.2126 * tmp.r + 0.7152 * tmp.g + 0.0722 * tmp.b;
    [tmp.r, tmp.g, tmp.b].forEach((c, j) => { o[i++] = Math.max(0, y + (c - y) * SAT) * k * GAIN[j]; });
  };
  l.sun.forEach((h) => put(h)); l.away.forEach((h) => put(h));
  put(l.lit, l.litK); put(l.shade); put(l.glow);
  o[i++] = l.wide; o[i] = l.close;
  return o;
};
const DAY_N = { azure: flat(DAYS.azure), steel: flat(DAYS.steel), pale: flat(DAYS.pale) };
const LOW_N = { fire: LOW.fire.map((k) => ({ at: k.at, v: flat(k.look) })), pastel: LOW.pastel.map((k) => ({ at: k.at, v: flat(k.look) })), veil: LOW.veil.map((k) => ({ at: k.at, v: flat(k.look) })) };

const WIDE = 128;
export class SkyColor {
  /** Row 0 away from the sun, row 1 towards it; across: the square root of the elevation over 90 degrees. */
  readonly tex: THREE.DataTexture;
  readonly lit = new THREE.Vector3();
  readonly shade = new THREE.Vector3();
  /** xyz: the glow's colour; the wide and the close strength. */
  readonly glow = new THREE.Vector3();
  readonly glowK = new THREE.Vector2();
  private v = new Float32Array(N);
  private key = '';
  private data = new Uint16Array(WIDE * 2 * 4);

  constructor() {
    this.tex = new THREE.DataTexture(this.data, WIDE, 2, THREE.RGBAFormat, THREE.HalfFloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter;
    this.tex.needsUpdate = true;
  }

  /** `el`: the sun's height in degrees. True when the picture changed. */
  set(el: number, hue: Hue): boolean {
    let key = String(Math.round(el * 12));
    for (const k of HUE_KEYS) key += `,${Math.round(hue[k] * 60)}`;
    if (key === this.key) return false;
    this.key = key;
    const v = this.v.fill(0);
    const add = (o: Float32Array, k: number) => { if (k > 0) for (let i = 0; i < N; i++) v[i] += o[i] * k; };
    const high = THREE.MathUtils.smoothstep(el, 8, 24);
    for (const k of ['azure', 'steel', 'pale'] as const) add(DAY_N[k], hue[k] * high);
    for (const k of ['fire', 'pastel', 'veil'] as const) {
      const row = LOW_N[k], w = hue[k] * (1 - high);
      if (w <= 0) continue;
      let i = 0;
      while (i < row.length - 1 && el < row[i + 1].at) i++;
      const a = row[i], b = row[Math.min(i + 1, row.length - 1)];
      const t = a === b ? 0 : THREE.MathUtils.clamp((a.at - el) / (a.at - b.at), 0, 1);
      add(a.v, w * (1 - t)); add(b.v, w * t);
    }
    this.lit.set(v[30], v[31], v[32]); this.shade.set(v[33], v[34], v[35]); this.glow.set(v[36], v[37], v[38]);
    this.glowK.set(v[39], v[40]);
    // A smooth curve through the stops (monotone cubic, over the square root of the elevation).
    const x = STOPS.map((e) => Math.sqrt(e / 90));
    for (let row = 0; row < 2; row++) {
      const o = row ? 0 : 15;
      for (let c = 0; c < 3; c++) {
        const y = x.map((_, i) => v[o + i * 3 + c]), d = x.slice(1).map((q, i) => (y[i + 1] - y[i]) / (q - x[i]));
        const m = x.map((_, i) => (i === 0 ? d[0] : i === x.length - 1 ? d[i - 1] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
        for (let i = 0, s = 0; i < WIDE; i++) {
          const q = i / (WIDE - 1);
          while (s < x.length - 2 && q > x[s + 1]) s++;
          const h = x[s + 1] - x[s], t = (q - x[s]) / h, t2 = t * t, t3 = t2 * t;
          const r = (2 * t3 - 3 * t2 + 1) * y[s] + (t3 - 2 * t2 + t) * h * m[s] + (3 * t2 - 2 * t3) * y[s + 1] + (t3 - t2) * h * m[s + 1];
          this.data[(row * WIDE + i) * 4 + c] = THREE.DataUtils.toHalfFloat(Math.max(0, r));
        }
      }
    }
    this.tex.needsUpdate = true;
    return true;
  }
}

export const SKYCOLOR_HEAD = /* glsl */ `
uniform sampler2D tSkyRow;
uniform float uSkyOwn;   // how much of the sky is this table's (1 fair, 0 overcast and wet)
uniform float uSkyUnit;  // over the sky's own scale, which is put on at the end
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
uniform vec3 uSunGlow;
uniform vec3 uSunGlowK;  // wide, close, and what of it is drawn (less as light: see updateEnvironment)
vec3 kSkyRow(vec3 d, vec3 s) {
  float q = sqrt(asin(clamp(d.y, 0.0, 1.0)) / 1.5707963);
  // towards the sun: all round it high up, a sector of the horizon low down
  float az = dot(d.xz, s.xz) / max(length(d.xz) * length(s.xz), 1e-4) * 0.5 + 0.5;
  float w = mix(az * az, 0.45, smoothstep(0.35, 1.0, d.y));
  float u = (q * ${(WIDE - 1).toFixed(1)} + 0.5) / ${WIDE.toFixed(1)};
  return mix(textureLod(tSkyRow, vec2(u, 0.25), 0.0).rgb, textureLod(tSkyRow, vec2(u, 0.75), 0.0).rgb, w);
}
vec3 kSunGlow(float c) {
  float a = acos(clamp(c, -1.0, 1.0));
  return uSunGlow * uSunGlowK.z * (uSunGlowK.x * exp(-a * 3.4) + uSunGlowK.y * (0.3 * exp(-a * 9.0) + exp(-a * 34.0)));
}
`;
/** Where the model's own light (`Lin`) is known: the table's takes its place. */
export const SKYCOLOR_LIN = /* glsl */ `
vec3 kOwnSky = vec3(0.0);
if (uSkyOwn > 0.0) {
  kOwnSky = kSkyRow(direction, vSunDirection) * uSkyUnit;
  Lin = mix(Lin, kOwnSky / 0.04, uSkyOwn);
}
`;
export const SKYCOLOR_GLOW = /* glsl */ `
texColor += (kSunGlow(cosTheta) * uSkyUnit + uSunGlow * uSkyUnit * 45.0 * sundisc - sundiscColor) * uSkyOwn;
`;
