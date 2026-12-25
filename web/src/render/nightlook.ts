// Natural night (높음·최상, Q.nightLight): the street after dark is lit by its sources, not lifted
// evenly. The earlier night raised the sky fill (IBL x1.5, hemisphere 0.4) until every roof, tree
// and blank wall read like an overcast afternoon, and painted all street lamps one warm white
// with a wrap term that lit even the faces turned away. Here:
//  - the sky and bounce fill drop to what a city sky gives (forms still read, nothing glows);
//  - each lamp has its own source colour (LED white on the main roads, some old sodium, cool
//    and warm LED security lights in the alleys), lights only what faces it, and its cut-off
//    luminaire keeps the light under the head (walls lit at the foot, dark above);
//  - shop light on the pavement takes a colour per bay and follows the hour's open shops;
//  - the sky is a dark blue-grey with the city's warm glow kept low on the horizon.
// Day frames do not change: every factor here is blended by the night amount. 낮음·기본 keep
// the earlier night as it was.
import * as THREE from 'three';
import { Q } from '../settings';

export const NATURAL_NIGHT = Q.nightLight;

/** Sky (IBL) and hemisphere fill at full night, for the natural night. */
export const NIGHT_FILL = { ibl: 0.5, hemi: 0.12 };

/** City glow under the sky (night): the horizon keeps a little warmth, overhead is blue-grey. */
export const NIGHT_CITY = new THREE.Color(0.05, 0.042, 0.04);
/** The same under an open sky (nothing up there sends the lamps' colour back). */
export const NIGHT_CITY_FAIR = new THREE.Color(0.036, 0.038, 0.05);

// What the vault still sends down after sunset, by the sun's height (degrees; before the sky's own
// scale): grey-mauve a quarter of an hour after, when the first windows show; deep blue at forty
// minutes; gone when the sun is 18 degrees down. By eye from photographs of Seoul at those times.
const TWILIGHT: [number, number, number, number][] = [
  [0, 0, 0, 0],
  [-2, 0.1, 0.07, 0.1],
  [-4, 0.2, 0.155, 0.235],
  [-6, 0.115, 0.115, 0.23],
  [-9, 0.04, 0.056, 0.15],
  [-13, 0.013, 0.021, 0.064],
  [-18, 0, 0, 0],
];
export function vaultGlow(elDeg: number, out: THREE.Color): THREE.Color {
  let i = 0;
  while (i < TWILIGHT.length - 2 && TWILIGHT[i + 1][0] > elDeg) i++;
  const a = TWILIGHT[i], b = TWILIGHT[i + 1], k = THREE.MathUtils.clamp((elDeg - a[0]) / (b[0] - a[0]), 0, 1);
  return out.setRGB(a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k);
}

/** Facade reflection gradient at night (zenith, horizon). */
export const NIGHT_REFL_TOP = new THREE.Color(0.012, 0.014, 0.022);
export const NIGHT_REFL_HOR = new THREE.Color(0.06, 0.052, 0.05);

/**
 * Lamp kinds and their source colours (linear, roughly equal luminance):
 * 0 LED 4000 K (most main-road luminaires since the city's LED change-over),
 * 1 high-pressure sodium (the ones left on older roads and in some alleys),
 * 2 cool LED 5700 K (security lights on walls and poles in the alleys),
 * 3 warm LED 3000 K.
 */
export const LAMP_COLOURS: [number, number, number][] = [
  [1.0, 0.93, 0.84],
  [1.0, 0.63, 0.3],
  [0.84, 0.92, 1.06],
  [1.0, 0.83, 0.64],
];

/** Kind of the lamp at (x, z) with head height h (stable per position). */
export function lampKind(x: number, z: number, h: number): number {
  const r = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
  if (h > 7) return r < 0.78 ? 0 : 1; // main road
  if (h > 5) return r < 0.45 ? 0 : r < 0.7 ? 3 : 1;
  return r < 0.45 ? 2 : r < 0.75 ? 3 : r < 0.9 ? 1 : 0; // alley and security lights
}

/**
 * GLSL (inside the shop-spill shader's main, render/world.ts): light on the pavement in front of
 * the shop bays, a colour per bay (warm and neutral interiors, cool LED, and now and then the tint
 * of a sign), blended softly from bay to bay, and only in front of the bays open at this hour
 * (uNightMix.z); a shut one keeps a faint night light. Uses vA (falloff from the facade), vP and h().
 */
export const SPILL_NATURAL = /* glsl */ `
        vec2 sq = vP.xz / 3.2 - 0.5;
        vec2 sf = fract(sq);
        sf = sf * sf * (3.0 - 2.0 * sf);
        vec2 s0 = floor(sq);
        vec3 acc = vec3(0.0);
        for (int j = 0; j < 4; j++) {
          vec2 cc = s0 + vec2(float(j & 1), float(j >> 1));
          float a = h(cc), b = h(cc + 17.3), s = h(cc + 5.1);
          float open = mix(0.12, 1.0, step(b, uNightMix.z * 0.95 + 0.04));
          vec3 col = a < 0.36 ? vec3(1.0, 0.8, 0.58) : a < 0.6 ? vec3(1.0, 0.92, 0.8) : a < 0.8 ? vec3(0.86, 0.93, 1.04)
            : a < 0.88 ? vec3(1.0, 0.52, 0.44) : a < 0.95 ? vec3(0.58, 0.92, 0.94) : vec3(0.95, 0.6, 0.86);
          float w = (j & 1) == 1 ? sf.x : 1.0 - sf.x;
          w *= (j >> 1) == 1 ? sf.y : 1.0 - sf.y;
          acc += col * (2.0 + 4.6 * s * s) * open * w;
        }
        gl_FragColor = vec4(vA * vA * uNight * acc, 1.0);
`;

/** What the lit things of a street give off at night (scene light of a white surface). The night's
 * exposure is about 2.2 and its curve shows 0.3 as 200 of 255, 0.45 as 225, 1 as 243 with a glow
 * round it (post.ts: the bloom starts at 0.5 to 1). So boards, rooms and shops stay under that, with their letters
 * and goods to be read; only bare tubes, neon and lamps go over it. Low and basic keep the older,
 * brighter values, which were set for their own picture. */
export const NIGHT_GLOW = NATURAL_NIGHT
  ? { board: 0.42, letter: 0.8, tube: 1.7, shop: 0.46, shut: 0.055, home: 0.4, office: 0.32, city: 0.07, film: 0.3, lamp: 2.2, bay: 0.8 }
  : { board: 2.4, letter: 2.4, tube: 3.6, shop: 1.25, shut: 0.12, home: 0.85, office: 0.62, city: 0.5, film: 1.7, lamp: 4.5, bay: 1.9 };

/** GLSL: colour of a lamp kind (natural night lamp grid). */
export const LAMP_COLOUR_GLSL = /* glsl */ `
  vec3 ktaLampCol(float kind) {
    return kind < 0.5 ? vec3(${LAMP_COLOURS[0].join(', ')}) : kind < 1.5 ? vec3(${LAMP_COLOURS[1].join(', ')}) : kind < 2.5 ? vec3(${LAMP_COLOURS[2].join(', ')}) : vec3(${LAMP_COLOURS[3].join(', ')});
  }
`;
