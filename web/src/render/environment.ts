// Atmosphere: Preetham sky with clouds (three.js SkyShader, MIT) extended
// with a Seoul night (stars, moon, orange city glow under the clouds), the
// sun's path over Seoul for the day of the year, the weather as the climate
// gives it (sim/climate.ts: cloud, rain or snow and how hard, fog, fine dust,
// lightning: all continuous, blended between the four looks tuned by hand),
// and one small equirect sky LUT that feeds three things so they agree:
// the image-based lighting (PMREM), the aerial-perspective fog in the post
// pass, and the facade reflection colours.

import * as THREE from 'three';
import { standFor } from './drawskip';
import { leanShadowMap } from './depthonly';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import type { Grade } from './post';
import { SURFACE } from './surface';
import { TERRAIN_U } from './terrain';
import { FAR_SKY, FAR_SKY_DECL, FAR_U } from './farview';
import { Q } from '../settings';
import { NATURAL_NIGHT, NIGHT_CITY, NIGHT_FILL, NIGHT_REFL_HOR, NIGHT_REFL_TOP } from './nightlook';
import { CLOUD_BODY, CLOUD_HEAD, cloudState, type CloudState, type Mood } from './clouds';
import { CLOUD_BASE, cloudShade } from './cloudshade';
import { PANO_BODY, PANO_HEAD, PANO_ON, SkyPano } from './skypano';
import { SkyColor, SKYCOLOR_GLOW, SKYCOLOR_HEAD, SKYCOLOR_LIN } from './skycolor';
import { kindOf, sunOf, type Air, type Ground } from '../sim/climate';

export type Weather = 'clear' | 'cloudy' | 'rain' | 'snow';
export const WEATHERS: Weather[] = ['clear', 'cloudy', 'rain', 'snow'];

/**
 * What the city sends back as light: mean colours of the ground (asphalt, brick and block paving)
 * and of the walls, the share of the ground and of the walls facing the sun that stand in it between
 * buildings, how high the houses opposite reach (sine of the elevation: all of the view up to the
 * first, none over the second) and how closely they stand.
 */
const LAND = {
  ground: new THREE.Vector3(0.2, 0.178, 0.152), houses: new THREE.Vector3(0.34, 0.31, 0.27),
  sunlit: 0.4, sunlitWalls: 0.6, skyline: [0.22, 0.55], built: 0.8,
  /** How much of the drawn sky's blue the light keeps (the picture's sky is richer than daylight measures). */
  skyHue: PANO_ON ? 0.58 : 0.45,
};

const NIGHT_UNIFORMS = /* glsl */ `
uniform float uNight;
uniform vec3 uMoonDir;
uniform vec3 uCity;
uniform float uSkyScale;
uniform vec3 uSkyTint;
uniform float uStars;
uniform float uDust;
uniform float uMurk;
uniform float uFlash;
uniform vec4 uBounce; // rgb: sunlight the ground returns, w: 1 while the sky is drawn as light
uniform vec3 uGround;
uniform vec3 uHouses;
float h21s(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

// Stars: many faint ones, few bright, blue-white to amber, each a point of its own size a little off
// its cell's middle; the bright ones waver. A band of denser, bluer sky runs across (the photograph of
// the starry night has its glow in the middle of the frame).
const STARS = PANO_ON ? /* glsl */ `
    vec3 sP = direction.xzy / (direction.y + 0.4);
    float band = exp(-pow(dot(direction, normalize(vec3(0.62, 0.28, -0.73))) * 3.2, 2.0));
    texColor += vec3(0.0009, 0.0016, 0.0042) * (0.35 + band) * uStars * smoothstep(0.05, 0.6, direction.y);
    for (int k = 0; k < 2; k++) {
      vec2 q = sP.xy * (k == 0 ? 95.0 : 210.0) + float(k) * 17.3, g = floor(q), f = fract(q) - 0.5;
      float a = h21s(g), b = h21s(g + 31.7), m = h21s(g + 7.9);
      if (a > (k == 0 ? 0.9 : 0.86 - 0.14 * band)) {
        float mag = pow(b, k == 0 ? 7.0 : 3.0);
        vec2 o = (vec2(m, fract(m * 57.0)) - 0.5) * 0.6;
        float r = k == 0 ? mix(0.05, 0.13, mag) : 0.12;
        float tw = 1.0 - 0.35 * mag * sin(time * (3.0 + 5.0 * m) + a * 90.0);
        vec3 tone = mix(vec3(1.0, 0.78, 0.55), vec3(0.72, 0.84, 1.0), smoothstep(0.1, 0.45, fract(m * 13.0)));
        texColor += tone * exp(-dot(f - o, f - o) / (r * r)) * (k == 0 ? 0.012 + 0.22 * mag : 0.004 + 0.018 * mag) * tw * uStars * uNight * smoothstep(0.03, 0.4, direction.y);
      }
    }
` : /* glsl */ `
    vec2 g = floor(direction.xz / (direction.y + 0.4) * 300.0);
    float st = step(0.9982, h21s(g)) * smoothstep(0.02, 0.25, direction.y);
    texColor += vec3(0.02) * st * uStars;
`;

// Inserted before the cloud block: night sky base, stars, moon, city glow.
const NIGHT_SKY = /* glsl */ `
{
  float up = max(direction.y, 0.0);
  // A big city's night sky is never black: scattered street light fills it, dull grey-brown overhead.
  texColor += ${NATURAL_NIGHT ? 'mix(vec3(0.0105, 0.0115, 0.017), vec3(0.0038, 0.0046, 0.0095), sqrt(up))' : 'mix(vec3(0.016, 0.0145, 0.016), vec3(0.007, 0.0072, 0.0098), sqrt(up))'} * uNight;
  // Light pollution: warm glow hugging the horizon.
  texColor += uCity * (pow(1.0 - up, 5.0) + 0.55 * pow(1.0 - up, 1.8)) * uNight;
  if (direction.y > 0.02 && uStars > 0.0) {
    ${STARS}
  }
  float md = dot(direction, normalize(uMoonDir));
  texColor += vec3(0.05, 0.052, 0.058) * smoothstep(0.99985, 0.99992, md) * uNight;
  texColor += vec3(0.0016, 0.0018, 0.0024) * pow(max(md, 0.0), 60.0) * uNight;
}
`;

// After the clouds: yellow dust (황사) turns the whole sky a flat tan, lightning lights the cloud
// deck from within for an instant (brightest low down, where the deck is seen edge-on).
const SKY_AIR = /* glsl */ `
{
  // Fog, a cloudburst or a blizzard: seen from inside, the sky is one even grey-white, as
  // bright overhead as at the horizon, with no blue and no sun's place in it.
  float up = max(direction.y, 0.0);
  float lum = dot(texColor, vec3(0.3, 0.5, 0.2));
  float sunward = pow(max(dot(direction, vSunDirection), 0.0), 6.0);
  texColor = mix(texColor, vec3(lum) * (1.0 + 1.6 * up) * (1.0 - 0.72 * sunward) * vec3(0.98, 1.0, 1.03), uMurk);
}
texColor = mix(texColor, vec3(dot(texColor, vec3(0.3, 0.5, 0.2))) * vec3(1.2, 1.0, 0.68), uDust);
texColor += vec3(0.055, 0.06, 0.08) * uFlash * (0.45 + 0.55 * pow(1.0 - max(direction.y, 0.0), 2.0));
`;

// Below the horizon the shader repeats the horizon's own brightness, and the lowest sky, the brightest
// of it, stands behind houses in a city: as light both shone into every shaded wall. Drawn as light
// (uBounce.w) the lower half is the ground and the lowest sky the houses opposite: each returns its
// share of the sky overhead and of the sun. The houses away from the sun are the ones it lights, so a
// wall in the shade is lit blue from above and warm from across the street, as in the photographs.
// By night the old glow stays: the lit street does send light up.
const GROUND_DIR = `vec3 lookAt = direction;
float solid = uBounce.w * (1.0 - smoothstep(${LAND.skyline[0].toFixed(3)}, ${LAND.skyline[1].toFixed(3)}, direction.y)) * mix(${LAND.built.toFixed(3)}, 1.0, step(direction.y, 0.0));
bool asGround = direction.y < 0.0 && uBounce.w > 0.5;
if (asGround) direction = normalize(vec3(-vSunDirection.x * 0.5, 0.8, -vSunDirection.z * 0.5));`;
const GROUND_LIGHT = /* glsl */ `
if (uBounce.w > 0.5) texColor = mix(vec3(dot(texColor, vec3(0.2126, 0.7152, 0.0722))), texColor, mix(${LAND.skyHue.toFixed(3)}, 1.0, uNight));
if (solid > 0.0) {
  // (the low sky is about twice as bright as the whole of it, and the houses opposite see half)
  float face = max(0.0, -dot(normalize(lookAt.xz + vec2(1e-5)), vSunDirection.xz)); // how square the sun stands on the houses there
  vec3 sunlit = uBounce.rgb / uSkyScale;
  vec3 ground = uGround * (texColor + sunlit * max(vSunDirection.y, 0.0) * ${LAND.sunlit.toFixed(3)});
  vec3 houses = uHouses * (texColor * 0.3 + sunlit * face * ${LAND.sunlitWalls.toFixed(3)});
  vec3 land = asGround ? ground : houses;
  vec3 glow = ${NATURAL_NIGHT ? 'vec3(0.0105, 0.0115, 0.017)' : 'vec3(0.016, 0.0145, 0.016)'} + uCity * 1.55;
  texColor = mix(texColor, mix(land, glow, uNight), asGround ? 1.0 : solid * (1.0 - uNight));
}
`;

// What is left open in the ground (a hairline between two walls below the street) shows the sky under the
// horizon, which is as bright as the horizon: a white hole. From where the camera stands the land reaches a
// kilometre past the map, so what looks steeper down than that sees no sky at all: it is as dark as the
// shade between two walls.
const UNDER = /* glsl */ `
if (uBounce.w < 0.5) {
  float down = clamp(max(cameraPosition.y, 0.0) / 800.0 + 0.012, 0.012, 0.4);
  texColor = mix(texColor, vec3(dot(texColor, vec3(0.3, 0.5, 0.2))) * vec3(0.13, 0.125, 0.115), smoothstep(down, down + 0.01, -lookAt.y));
}
`;

// three.js' own cloud block (one noise layer) goes; ours (render/clouds.ts) takes its place.
const SKY_PATCH = (frag: string) => {
  const a = frag.indexOf('// Clouds'), b = frag.indexOf('gl_FragColor = vec4( texColor, 1.0 );');
  if (a < 0 || b < a) throw new Error('sky shader: cloud block not found');
  return ((PANO_ON ? frag.slice(0, a).replace('// nightsky', `${SKYCOLOR_LIN}\n// nightsky`) + SKYCOLOR_GLOW : frag.slice(0, a)) + NIGHT_SKY + (PANO_ON ? PANO_BODY : CLOUD_BODY) + SKY_AIR + GROUND_LIGHT + UNDER + 'gl_FragColor = vec4( texColor * uSkyTint * uSkyScale, 1.0 );' + frag.slice(b + 'gl_FragColor = vec4( texColor, 1.0 );'.length))
    .replace('void main() {', `${PANO_ON ? SKYCOLOR_HEAD + PANO_HEAD : CLOUD_HEAD(Q.shader >= 2)}\nvoid main() {`)
    .replace('uniform float time;', `uniform float time;\n${NIGHT_UNIFORMS}`);
};

const c = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
const PAL = {
  dayTop: c(0.22, 0.45, 0.85),
  dayHorizon: c(0.72, 0.83, 0.95),
  goldTop: c(0.3, 0.36, 0.62),
  goldHorizon: c(1.0, 0.6, 0.36),
  nightTop: c(0.018, 0.018, 0.024),
  nightHorizon: c(0.12, 0.088, 0.064),
  sunDay: c(1.0, 0.94, 0.84),
  sunGold: c(1.0, 0.6, 0.34),
  moon: c(0.62, 0.68, 0.85),
};

interface WeatherLook {
  turbidity: number;
  rayleigh: number;
  sun: number;
  fog: number;
  shadow: number;
  sat: number;
}
/** What the `fog` numbers below are counted in: light lost per metre near the ground. */
const FOG_UNIT = 0.0006;
/**
 * Light lost per metre (1/m) in dry air of this much fine dust (PM10, µg/m³) and relative humidity
 * (0..1): what dust scatters, more once damp swells it, and a little for the air itself. The visual
 * range is 3.9 over it: 45 µg/m³ at 55 % gives 23 km, 100 at 70 % 9 km, 150 at 85 % 4 km. (An
 * estimate: about 3 m²/g dry. Seoul counted 21 days of 24 with 20 km or more in October 2013.)
 */
function extinction(pm10: number, humidity: number): number {
  return 1.2e-5 + 3e-6 * pm10 * Math.sqrt(0.6 / (1 - Math.min(Math.max(humidity, 0.4), 0.95)));
}
const CLEAN = 1.7e-4;
const LOOK: Record<Weather, WeatherLook> = {
  clear: { turbidity: 3.0, rayleigh: 3.0, sun: 1.0, fog: 1.0, shadow: 1.0, sat: 1.0 },
  cloudy: { turbidity: 11, rayleigh: 1.4, sun: 0.42, fog: 1.6, shadow: 0.55, sat: 0.9 },
  rain: { turbidity: 16, rayleigh: 0.8, sun: 0.16, fog: 3.6, shadow: 0.25, sat: 0.78 },
  snow: { turbidity: 18, rayleigh: 0.9, sun: 0.2, fog: 4.4, shadow: 0.3, sat: 0.72 },
};

/**
 * The daytime picture of the high and ultra tiers: brighter, fuller in colour and with more
 * light in the shade than the muted late-autumn look the lighter tiers keep (the player found
 * the day drab, December 2026). Night values are not touched.
 */
const VIVID = Q.shader >= 2;
const DAY = VIVID
  ? { exposure: 1.02, exposureGold: 1.08, sat: 1.22, contrast: 1.1, sun: 4.7, sunGold: 3.4, hemi: 0, ibl: 0.74, iblGold: 0.9, aureole: 0.35, shadeBlue: 1.02 }
  : { exposure: 0.66, exposureGold: 0.82, sat: 1.08, contrast: 1.06, sun: 2.6, sunGold: 1.9, hemi: 0, ibl: 0.6, iblGold: 0.9, aureole: 0.35, shadeBlue: 1.07 };

/**
 * The colour of a day outdoors on the tiers with the metered picture (render/tonecurve.ts), the one
 * place it is set: `noon` and `gold` (the sun low: before sunset, after sunrise) are tuned apart, the
 * picture in between is their mix. shadow / high: the split tone of the dark and of the bright parts.
 * The light itself carries most of the colour now (blue sky, warm sun), so the tint is a light hand.
 */
const GRADE = {
  noon: { tint: [1.0, 1.004, 0.97], shadow: [0.965, 1.0, 1.03], high: [1.025, 1.004, 0.95], contrast: 1.32, sat: 1.18 },
  gold: { tint: [1.02, 0.99, 0.95], shadow: [0.96, 0.98, 1.1], high: [1.07, 0.99, 0.9], contrast: 1.16, sat: 1.18 },
};

/** Without a kind of sky given (the debug console's own clouds). */
const HUE_PLAIN = { azure: 1, steel: 0, pale: 0, fire: 0.5, pastel: 0.5, veil: 0 };
const TINT_OVERCAST = new THREE.Color(0.97, 1.0, 1.05);
const GREY_DAY = new THREE.Color(0.55, 0.58, 0.62), GREY_NIGHT = new THREE.Color(0.08, 0.07, 0.08);
const BOUNCE_NIGHT = new THREE.Color(0x3d352d);
const TINT_DUST = new THREE.Color(1.1, 1.0, 0.8);
/** Falling snow by day: the blue-grey of photographs of snowy Seoul streets. */
const TINT_SNOW = new THREE.Color(0.93, 0.98, 1.08);

/**
 * Snow cover as the surface shaders take it, from the depth lying (cm): a dusting shows as
 * patches, 2.5 cm covers pavements and roofs (1), deeper snow closes the last gaps (up to 1.5).
 */
export function snowCover(cm: number): number {
  return cm <= 0 ? 0 : Math.min(1.5, 0.18 + 0.82 * THREE.MathUtils.smoothstep(cm, 0, 2.5) + 0.5 * THREE.MathUtils.smoothstep(cm, 2.5, 9));
}

/**
 * Sun direction for Seoul (37.56 N, 126.98 E) at KST `hours`, for the day's declination
 * (radians) and clock hour of solar noon (sim/climate.ts `sunOf`; 28 November: -21.3 degrees, 12.33).
 */
function seoulSun(hours: number, out: THREE.Vector3, decl: number, noon: number) {
  const lat = THREE.MathUtils.degToRad(37.56);
  const H = THREE.MathUtils.degToRad(15 * (hours - noon));
  const sinEl = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(H);
  const el = Math.asin(sinEl);
  const az = Math.atan2(-Math.sin(H), Math.tan(decl) * Math.cos(lat) - Math.sin(lat) * Math.cos(H)); // from north, clockwise
  // World: +x east, -z north.
  out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  return el;
}

export class Environment {
  readonly sky: THREE.Mesh;
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  /** 0 = day, 1 = night. Shared with materials. */
  readonly night = { value: 0 };
  /** Wet / snow coverage shared with ground, road and facade shaders. */
  readonly surface = SURFACE;
  readonly grade: Grade = {
    exposure: 1,
    tint: new THREE.Color(1, 1, 1),
    shadow: new THREE.Color(1, 1, 1),
    high: new THREE.Color(1, 1, 1),
    contrast: 1,
    saturation: 1,
    vignette: 0.35,
    tone: 1,
    bloom: 0.3,
    day: { tint: new THREE.Color(1, 1, 1), shadow: new THREE.Color(1, 1, 1), high: new THREE.Color(1, 1, 1), contrast: 1, saturation: 1, adapt: 0, clear: 1 },
  };
  /** Facade reflection colours (zenith / horizon). */
  readonly uniforms: Record<string, THREE.IUniform>;
  /** Equirect sky (no sun disc) for fog colour and IBL. */
  readonly lut: THREE.WebGLRenderTarget;
  /** The same sky as light: the ground below the horizon, the glow round the sun left out. */
  private light: THREE.WebGLRenderTarget;
  /** Height-fog parameters read by the post pass. */
  readonly fog = { density: 0.0028, falloff: 0.011, sunGlow: 0.5, beams: 0.5 };
  /** The coarse state of the air now (older code asks for it; the full state is `air`). */
  weather: Weather = 'clear';
  /** The air and the ground as the climate has them (main.ts hands them over each frame). */
  air: Air | null = null;
  ground: Ground | null = null;
  /** Light of a lightning stroke just now, 0..1. */
  flash = 0;
  /** Day of the year (fractional) the sun's path is drawn for; 331 = 28 November. */
  doy = 331;
  /**
   * The air as the picture uses it, eased over a few seconds so a forced change comes over
   * rather than cuts: cloud (how overcast the light is), fall (rain or snow, by how hard), snow
   * (its share), heavy (a cloudburst or a blizzard), fog, haze (humid or dusty air), dust (황사).
   */
  readonly now = { cloud: 0, fall: 0, snow: 0, heavy: 0, fog: 0, haze: 0, air: CLEAN, dust: 0, cover: 0.3, set: false };
  private skyMat: THREE.ShaderMaterial;
  private lutMat: THREE.ShaderMaterial;
  private lutScene = new THREE.Scene();
  private lutCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLCubeRenderTarget | null = null;
  private envKey = '';
  private sunDir = new THREE.Vector3();
  /** Where the sun itself stands, under the horizon too (`sunDirection` is the light's: held up, the moon's by night). */
  readonly sunAt = new THREE.Vector3(0, 1, 0);
  private snapR = new THREE.Vector3();
  private snapU = new THREE.Vector3();
  private snapT = new THREE.Vector3();
  private time = 0;
  private lastSet = 0;
  /** The day's sky: which clouds a fair day starts with (a different sky each calendar day). */
  private skySeed = (Math.floor(Date.now() / 86400000) * 0.6180339887) % 1;
  private cloudSet = false;
  /** 높음·최상: the clouds, painted a piece a frame (render/skypano.ts). */
  readonly pano: SkyPano | null = null;
  private panoHours = NaN;
  /** 높음·최상: the clear sky's colours and the clouds' light (render/skycolor.ts). */
  private colors = new SkyColor();
  /** Debug: one of the fair skies whatever the hour (window.__kta.sky, `?sky=`). */
  mood: Mood | null = null;
  /** How much of the picture is a fair sky's (0 under rain, snow and fog). */
  own = 0;
  /** Debug: a fixed sky in place of the weather's (window.__kta.clouds). */
  cloudOverride: CloudState | null = null;
  private tmp4 = new THREE.Vector4();
  // per-frame scratch colours (setTime runs every frame: no garbage)
  private cTop = new THREE.Color();
  private cHor = new THREE.Color();
  private cGrey = new THREE.Color();
  private cSun = new THREE.Color();

  constructor(private scene: THREE.Scene, private renderer: THREE.WebGLRenderer) {
    this.uniforms = { uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uNight: this.night };
    const base = Sky.SkyShader as unknown as { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string };
    const skyUniforms = THREE.UniformsUtils.merge([
      base.uniforms,
      {
        uNight: { value: 0 },
        uMoonDir: { value: new THREE.Vector3(0.3, 0.6, 0.5) },
        uCity: { value: new THREE.Color(0.0075, 0.0042, 0.0022) },
        uSkyScale: { value: 0.5 },
        uSkyTint: { value: new THREE.Vector3(1, 1, 1) },
        uStars: { value: 1 },
        uDust: { value: 0 },
        uMurk: { value: 0 },
        uFlash: { value: 0 },
        uBounce: { value: new THREE.Vector4() },
        uGround: { value: LAND.ground },
        uHouses: { value: LAND.houses },
        uCloud: { value: new THREE.Vector4(0.3, 0, 0.3, 0.5) },
        uCloudK: { value: new THREE.Vector4(1, 0.6, 0.5, 0) },
        uWind: { value: new THREE.Vector2(0.0036, 0.0021) },
        uCloudAt: { value: new THREE.Vector2() },
        uTrail: { value: new THREE.Vector4() },
        uSkyOwn: { value: 0 },
        uSkyUnit: { value: 1 },
        uSunGlowK: { value: new THREE.Vector3() },
      },
    ]);
    if (PANO_ON) {
      const sc = this.colors;
      Object.assign(skyUniforms, { tSkyRow: { value: sc.tex }, uCloudLit: { value: sc.lit }, uCloudShade: { value: sc.shade }, uSunGlow: { value: sc.glow } });
      this.pano = new SkyPano(renderer, skyUniforms, base, CLOUD_HEAD(true), CLOUD_BODY, NIGHT_UNIFORMS);
      Object.assign(skyUniforms, this.pano.u);
    }
    this.skyMat = new THREE.ShaderMaterial({
      name: 'KtaSky',
      uniforms: skyUniforms,
      vertexShader: base.vertexShader,
      fragmentShader: SKY_PATCH(base.fragmentShader).replace('vec3 direction = normalize( vWorldPosition - cameraPosition );', 'vec3 direction = normalize( vWorldPosition - cameraPosition );\nconst bool asGround = false; const float solid = 0.0; vec3 lookAt = direction;'),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    if (Q.farView) {
      // The far city and mountains stand before the sky where nothing nearer does (render/farview.ts).
      Object.assign(this.skyMat.uniforms, FAR_U);
      const f = this.skyMat.fragmentShader, end = f.lastIndexOf('}');
      this.skyMat.fragmentShader = FAR_SKY_DECL + f.slice(0, end) + FAR_SKY + f.slice(end);
    }
    // (until its program is done the two colours the sky is made of, not black: render/drawskip.ts)
    standFor(this.skyMat, new THREE.ShaderMaterial({
      uniforms: { uTop: this.uniforms.uTop, uHorizon: this.uniforms.uHorizon },
      vertexShader: 'varying vec3 vAt;\nvoid main() {\n  vAt = position;\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n}',
      fragmentShader: 'uniform vec3 uTop, uHorizon;\nvarying vec3 vAt;\nvoid main() { gl_FragColor = vec4(mix(uHorizon, uTop, smoothstep(0.0, 0.5, normalize(vAt).y)), 1.0); }',
      depthWrite: this.skyMat.depthWrite, depthTest: this.skyMat.depthTest,
    }));
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), this.skyMat);
    this.sky.scale.setScalar(1500);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = 1000; // after everything solid: only the sky one sees is shaded
    scene.add(this.sky);

    // The same sky rendered into an equirect target (direction from uv).
    this.lutMat = new THREE.ShaderMaterial({
      uniforms: this.skyMat.uniforms,
      vertexShader: base.vertexShader
        .replace('varying vec3 vWorldPosition;', 'varying vec3 vWorldPosition;\nvarying vec2 vUvL;')
        .replace('gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );', 'vUvL = uv;\ngl_Position = vec4( position.xy, 0.0, 1.0 );')
        .replace('gl_Position.z = gl_Position.w; // set z to camera.far', ''),
      fragmentShader: SKY_PATCH(base.fragmentShader)
        .replace('varying vec3 vWorldPosition;', 'varying vec3 vWorldPosition;\nvarying vec2 vUvL;')
        .replace(
          'vec3 direction = normalize( vWorldPosition - cameraPosition );',
          `float phiL = (vUvL.x - 0.5) * 6.2831853; float thL = (vUvL.y - 0.5) * 3.1415926;\nvec3 direction = vec3(cos(thL) * cos(phiL), sin(thL), cos(thL) * sin(phiL));\n${GROUND_DIR}`,
        ),
      depthTest: false,
      depthWrite: false,
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.lutMat);
    q.frustumCulled = false;
    this.lutScene.add(q);
    this.lut = new THREE.WebGLRenderTarget(256, 128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.lut.texture.mapping = THREE.EquirectangularReflectionMapping;
    // wrap round the seam (due west): clamped, the fog's coarse mips leave a hard line on the Han
    this.lut.texture.wrapS = THREE.RepeatWrapping;
    this.light = this.lut.clone();
    // (as reflections it is seen sharp: the clouds in the glass and on the car bonnets)
    if (PANO_ON) this.light.setSize(Q.skyHdr >= 2 ? 1024 : 512, Q.skyHdr >= 2 ? 512 : 256);
    this.light.texture.mapping = THREE.EquirectangularReflectionMapping;
    this.pmrem = new THREE.PMREMGenerator(renderer);
    // (its box is never out of view, whatever height the culling takes the ground to have)
    const box = (this.pmrem as unknown as { _boxMesh?: THREE.Mesh })._boxMesh;
    if (box) box.frustumCulled = false;

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xffffff, 2.5);
    this.sun.castShadow = Q.shadow > 0;
    leanShadowMap(this.sun);
    this.sun.shadow.mapSize.set(Q.shadow || 512, Q.shadow || 512);
    // Sharp enough for thin casters (legs, poles): a wide filter or large biases erase them.
    this.sun.shadow.radius = 1;
    const sc = this.sun.shadow.camera;
    sc.left = -Q.shadowBox;
    sc.right = Q.shadowBox;
    sc.top = Q.shadowBox;
    sc.bottom = -Q.shadowBox;
    sc.near = 1;
    sc.far = 320;
    this.sun.shadow.bias = -0.00012;
    this.sun.shadow.normalBias = 0.015;
    scene.add(this.sun, this.sun.target);
    scene.fog = null; // aerial perspective is applied in the post pass
  }

  /** Without a climate (tools, tests): one of the four coarse states, held. */
  setWeather(w: Weather) {
    this.weather = w;
    this.air = null;
    this.envKey = '';
  }

  /** The air, the ground, the lightning and the (fractional) day of the year, each frame before `setTime`. */
  setAir(air: Air, ground: Ground, flash: number, doy: number) {
    this.air = air;
    this.ground = ground;
    this.flash = flash;
    this.doy = doy;
    this.weather = kindOf(air);
  }

  /** Take the air as it is on the next frame instead of easing towards it (a jump in the date, the debug console). */
  snap() {
    this.now.set = false;
    this.cloudSet = false;
    this.envKey = '';
  }

  /** The start: the light of `hours` set up for compiling the programs, before the first frame. The
   *  sky is then as if this had not been called (its clock, its eased air, its light still to be
   *  made), so the first frame is the same picture. */
  prime(hours: number) {
    const { time, lastSet } = this;
    this.setTime(hours);
    this.time = time;
    this.lastSet = lastSet;
    this.snap();
  }

  /** Where the picture's air is heading, from the climate's air (or the held coarse state). */
  private aim(out: { cloud: number; fall: number; snow: number; heavy: number; fog: number; haze: number; air: number; dust: number; cover: number }) {
    const a = this.air;
    const ss = THREE.MathUtils.smoothstep;
    if (!a) {
      const w = this.weather;
      out.cloud = w === 'clear' ? 0 : 1;
      out.fall = w === 'rain' || w === 'snow' ? 1 : 0;
      out.snow = w === 'snow' ? 1 : 0;
      out.heavy = out.fog = out.haze = out.dust = 0;
      out.air = CLEAN;
      out.cover = w === 'clear' ? 0.35 : 1;
      return;
    }
    out.air = extinction(a.pm10, a.humidity);
    out.cover = a.cloud;
    out.cloud = ss(a.cloud, 0.42, 0.92);
    out.fall = a.rate > 0 ? Math.pow(ss(a.rate, 0, 3), 0.6) : 0;
    out.snow = a.snowShare;
    out.heavy = Math.max(ss(a.rate, 8, 30) * (1 - a.snowShare), ss(a.rate, 2, 6) * a.snowShare);
    out.fog = a.fog;
    out.dust = Math.min(1, a.yellow * 0.8 + ss(a.pm10, 110, 320) * 0.25);
    out.haze = a.rate > 0 ? 0 : Math.min(1, ss(a.pm10, 45, 150) * 0.8 + ss(a.humidity, 0.66, 0.92) * 0.4);
  }
  private aimed = { cloud: 0, fall: 0, snow: 0, heavy: 0, fog: 0, haze: 0, air: CLEAN, dust: 0, cover: 0.3 };
  private look: WeatherLook = { ...LOOK.clear };

  /** hours in [0, 24). */
  setTime(hours: number) {
    const now = performance.now() / 1000;
    const dt = Math.min(0.1, Math.max(0, now - this.lastSet));
    this.time += dt;
    this.lastSet = now;
    // The picture's air eases towards the climate's.
    const n = this.now, to = this.aimed;
    this.aim(to);
    const ease = n.set ? Math.min(1, dt * 0.45) : 1;
    n.set = true;
    n.cloud += (to.cloud - n.cloud) * ease;
    n.fall += (to.fall - n.fall) * ease;
    n.snow += (to.snow - n.snow) * (to.fall > 0 && n.fall < 0.02 ? 1 : ease);
    n.heavy += (to.heavy - n.heavy) * ease;
    n.fog += (to.fog - n.fog) * ease;
    n.haze += (to.haze - n.haze) * ease;
    n.dust += (to.dust - n.dust) * ease;
    n.air += (to.air - n.air) * ease;
    n.cover += (to.cover - n.cover) * ease;
    // The look: fair to overcast by the cloud, on to rain or snow by what falls, then the
    // extremes the four presets do not reach (cloudburst, blizzard, fog, dust).
    const look = this.look;
    const L = THREE.MathUtils.lerp;
    for (const key of ['turbidity', 'rayleigh', 'sun', 'fog', 'shadow', 'sat'] as const) {
      look[key] = L(L(LOOK.clear[key], LOOK.cloudy[key], n.cloud), L(LOOK.rain[key], LOOK.snow[key], n.snow), n.fall);
    }
    look.sun *= (1 - 0.4 * n.heavy) * (1 - 0.72 * n.fog) * (1 - 0.3 * n.dust);
    look.shadow *= (1 - 0.6 * n.heavy) * (1 - 0.85 * n.fog) * (1 - 0.35 * n.dust) * (1 - 0.2 * n.haze);
    const thick = n.fog * n.fog * 26 + n.dust * 5, heavier = 1 + L(0.7, 1.3, n.snow) * n.heavy;
    const nightFog = look.fog * heavier + thick + n.haze * 2.4;
    // By day dry air is as clear as its dust and damp make it; rain, snow, fog and yellow dust keep their looks.
    look.fog = L((n.air / FOG_UNIT) * (1 + 0.5 * n.cloud), L(LOOK.rain.fog, LOOK.snow.fog, n.snow), n.fall) * heavier + thick + n.dust * 2.4;
    look.turbidity = Math.min(20, look.turbidity + n.fog * 8 + n.haze * 5 + n.dust * 8);
    look.sat *= (1 - 0.22 * n.fog) * (1 - 0.06 * n.haze) * (1 - 0.1 * n.dust);
    const fair = 1 - Math.max(n.cloud, n.fall); // 1 under an open sky
    const sunDay = sunOf(this.doy);
    const el = seoulSun(hours, this.sunDir, sunDay.decl, sunDay.noon);
    const elDeg = THREE.MathUtils.radToDeg(el);
    const day = THREE.MathUtils.smoothstep(elDeg, -7, 5);
    const gold = day * (1 - THREE.MathUtils.smoothstep(elDeg, 3, 22));
    const night = 1 - day;
    this.night.value = night;

    const u = this.skyMat.uniforms;
    u.sunPosition.value.copy(this.sunDir);
    u.turbidity.value = look.turbidity;
    u.rayleigh.value = look.rayleigh;
    // (no aureole round a sun that thick cloud, fog or a blizzard hides)
    u.mieCoefficient.value = L(0.002, 0.0018, fair) * (1 - 0.8 * Math.max(n.fog, n.heavy, 0.5 * n.fall));
    u.mieDirectionalG.value = 0.76;
    // The sky's own clock in real seconds: the low clouds cross at about wind speed (render/clouds.ts).
    u.time.value = this.time;
    // (warm: 0 in the cold of the year, 1 in high summer: towering cumulus then, cirrus and sheets in winter)
    const warm = 0.5 - 0.5 * Math.cos(((this.doy - 20) / 365) * Math.PI * 2);
    const cs = this.cloudOverride ?? cloudState({ cloud: n.cover, fall: n.fall, snow: n.snow, heavy: n.heavy, warm, doy: this.doy, hours }, this.time, this.skySeed, this.mood);
    const jump = !this.cloudSet;
    const k = this.cloudSet && !this.cloudOverride ? Math.min(1, dt * 0.25) : 1; // a change of weather comes over in a few seconds
    this.cloudSet = true;
    (u.uCloud.value as THREE.Vector4).lerp(this.tmp4.set(cs.cover[0], cs.cover[1], cs.cover[2], cs.cover[3]), k);
    (u.uCloudK.value as THREE.Vector4).lerp(this.tmp4.set(cs.k[0], cs.k[1], cs.k[2], 0), k);
    u.uNight.value = night;
    // The fair sky's own colours; the wet and the overcast ones keep the model's (a dry overcast lets them in towards evening).
    const lowSun = 1 - THREE.MathUtils.smoothstep(elDeg, 5, 16);
    this.own = PANO_ON ? (1 - n.fall) * (1 - n.cloud * (this.mood ? 0 : 1 - 0.85 * lowSun)) * (1 - n.fog) * (1 - 0.7 * n.dust) : 0;
    if (PANO_ON) {
      u.uSkyOwn.value = this.own;
      this.colors.set(elDeg, cs.hue ?? HUE_PLAIN);
      (u.uSunGlowK.value as THREE.Vector3).set(this.colors.glowK.x, this.colors.glowK.y, 1);
      this.fly(dt, cs.cover[1] < 0.7 && this.own > 0.6);
    }
    u.uStars.value = (1 - THREE.MathUtils.smoothstep(n.cover, 0.2, 0.7)) * (1 - n.fog) * (1 - n.dust);
    u.uDust.value = n.dust * 0.8;
    u.uMurk.value = Math.min(0.92, Math.max(n.fog, 0.75 * n.heavy));
    u.uFlash.value = this.flash * (0.25 + 0.75 * night);
    u.uMoonDir.value.set(-this.sunDir.x * 0.6 + 0.2, Math.abs(this.sunDir.y) * 0.5 + 0.35, -this.sunDir.z * 0.6 + 0.3).normalize();
    // Overcast night: the cloud deck glows brighter orange over the city.
    const lit = L(1.6, 1, fair) + 0.5 * n.fog; // cloud, fog and dust hand the city's light back
    (u.uCity.value as THREE.Color).setRGB(0.08, 0.053, 0.034).multiplyScalar(lit);
    if (NATURAL_NIGHT) (u.uCity.value as THREE.Color).copy(NIGHT_CITY).multiplyScalar(lit);
    // Preetham radiance grows fast with sun height while our sun light does
    // not: scale the sky down at midday and under overcast to keep them in balance.
    const overcastK = 1 - look.sun;
    u.uSkyScale.value = THREE.MathUtils.lerp(0.5, 0.24, THREE.MathUtils.smoothstep(elDeg, 4, 28)) * THREE.MathUtils.lerp(1, 0.55, overcastK);
    // The sun low over a clear horizon: the model's sky falls off faster than the eye's and turns olive
    // between the blue and the orange. Brighter, and its green taken back: rose over the houses, blue above.
    const low = gold * (1 - THREE.MathUtils.smoothstep(elDeg, 3, 15)) * fair * (1 - this.own);
    u.uSkyScale.value *= 1 + 1.6 * low;
    (u.uSkyTint.value as THREE.Vector3).set(1 + 0.13 * low, 1 - 0.08 * low, 1 + 0.16 * low);

    u.uSkyUnit.value = L(1, 0.12, THREE.MathUtils.smoothstep(-elDeg, 7, 13)) / u.uSkyScale.value;
    if (PANO_ON) cloudShade((u.uCloud.value as THREE.Vector4).x, this.own * day * L(0.74, 0.55, gold), this.sunDir, u.uWind.value, this.time);
    if (this.pano) {
      // A whole sky at once at the start and when the clock or the weather was set by hand; else a tile a frame.
      const h = Math.abs(hours - this.panoHours);
      this.pano.update(jump || !!this.cloudOverride || Math.min(h, 24 - h) > 0.2);
      this.panoHours = hours;
    }

    // Facade reflection gradient (approximation of the sky above).
    const top = this.cTop.copy(PAL.dayTop).lerp(PAL.goldTop, gold).lerp(NATURAL_NIGHT ? NIGHT_REFL_TOP : PAL.nightTop, night);
    const hor = this.cHor.copy(PAL.dayHorizon).lerp(PAL.goldHorizon, gold).lerp(NATURAL_NIGHT ? NIGHT_REFL_HOR : PAL.nightHorizon, night);
    const grey = this.cGrey.copy(GREY_DAY).lerp(GREY_NIGHT, night);
    const overcast = 1 - look.sun;
    top.lerp(grey, overcast * 0.8);
    hor.lerp(grey, overcast * 0.7);
    (this.uniforms.uTop.value as THREE.Color).copy(top);
    (this.uniforms.uHorizon.value as THREE.Color).copy(hor);

    // Sun / moon light. A low winter sun: warm most of the day.
    const sunC = this.cSun.copy(PAL.sunDay).lerp(PAL.sunGold, gold).lerp(PAL.moon, night);
    this.sun.color.copy(sunC);
    // Daylight balance: a moderate sun with a strong blue sky fill (shadows stay readable, nothing glares).
    this.sun.intensity = THREE.MathUtils.lerp(L(DAY.sun, DAY.sunGold, gold) * look.sun, 0.1, THREE.MathUtils.smoothstep(night, 0.12, 0.5)); // (down to the moon's before the light changes sides)
    this.sun.shadow.intensity = THREE.MathUtils.lerp(look.shadow, 0.6, night);
    this.sunAt.copy(this.sunDir);
    if (night > 0.5) this.sunDir.copy(u.uMoonDir.value);
    if (this.sunDir.y < 0.12) this.sunDir.y = 0.12;
    this.sunDir.normalize();
    // Sky light comes from the IBL; the hemisphere light only adds a warm bounce.
    this.hemi.color.set(0xfff2e2);
    this.hemi.groundColor.set(0x6e6458).lerp(BOUNCE_NIGHT, night); // by night: light bounced off lit streets
    // (a lightning stroke lights the street from the whole sky for an instant)
    this.hemi.intensity = THREE.MathUtils.lerp(DAY.hemi * (0.7 + 0.3 * look.sun), NATURAL_NIGHT ? NIGHT_FILL.hemi : 0.4, night) + this.flash * L(0.5, 2.2, night);
    // (the light tiers take a larger share of the sky glow by night, or their streets go black;
    // the natural night keeps the fill low and lets the lamps, signs and shops do the lighting)
    this.scene.environmentIntensity = THREE.MathUtils.lerp(L(DAY.ibl, DAY.iblGold, gold) * Q.ibl, NATURAL_NIGHT ? NIGHT_FILL.ibl : 1.5 * Math.max(Q.ibl, 0.75), night) * (1 + overcast * L(0.75, 0.25, night)); // (under cloud the sky is all the light there is)

    // Thicker air at dawn and dusk (the low sun lights it, which is where the depth comes from) and by night.
    const fogScale = THREE.MathUtils.lerp(look.fog * (1 + L(0.6, -0.62, this.own) * gold), nightFog * 1.4, night);
    // (rain hangs a curtain: some 4 km in a steady one)
    this.fog.density = FOG_UNIT * fogScale * (1 + 1.5 * n.fall * (1 - n.snow)) * Q.fog;
    this.fog.falloff = L(L(0.011, 0.006, n.fall), 0.0045, Math.max(n.fog, n.dust));
    this.fog.sunGlow = look.sun;
    // (beams of sunlight show by the dust in the air: faint on a clear day)
    this.fog.beams = look.sun * Math.min(1, Math.max(0.3, look.fog));

    // Wet / snowy surfaces: what the ground holds (it stays wet after the rain, the snow lies
    // until it melts), and what is falling on it now.
    const sw = this.surface;
    const gr = this.ground;
    let cover: number; // snow cover 0..1 as the eye takes it
    if (gr) {
      sw.uWet.value = gr.wet;
      sw.uPuddle.value = gr.puddle;
      sw.uSnow.value = snowCover(gr.snow);
      sw.uSnowRoad.value = gr.snow > 0.05 ? Math.min(1, 0.12 + 0.88 * (gr.roadSnow / gr.snow)) : 0.12;
      sw.uRain.value = this.air ? THREE.MathUtils.smoothstep(this.air.rate * (1 - this.air.snowShare), 0, 6) : 0;
      sw.uIce.value = gr.ice;
      cover = Math.min(1, sw.uSnow.value);
    } else {
      sw.uWet.value = sw.uPuddle.value = sw.uRain.value = this.weather === 'rain' ? 1 : 0;
      sw.uSnow.value = this.weather === 'snow' ? 1 : 0;
      sw.uSnowRoad.value = 0.3;
      sw.uIce.value = 0;
      cover = sw.uSnow.value;
    }

    const g = this.grade;
    // (snow on the ground is the brightest thing in the picture; so is a high summer sun on
    // pale roofs and paving: the exposure comes down for both, as an eye or a camera would)
    const high = THREE.MathUtils.smoothstep(elDeg, 38, 74);
    g.exposure = L(L(DAY.exposure, DAY.exposureGold, gold), 1.34, night) * (1 - 0.18 * Math.max(n.fall * n.snow, cover * 0.85)) * (1 - overcast * 0.06) * (1 - 0.16 * high * (1 - overcast)) * (1 + 0.3 * this.flash * night);
    // (the warm cast of the low sun belongs to the cold half of the year; under a high summer sun the day is whiter)
    g.tint.setRGB(L(L(L(1.08, 1.04, warm), 1.12, gold), 1.0, night), L(L(1.0, 0.96, gold), 0.98, night), L(L(L(0.8, 0.88, warm), 0.76, gold), 1.04, night));
    if (overcast > 0.3) g.tint.lerp(TINT_OVERCAST, overcast * 0.6);
    if (n.dust > 0.01) g.tint.lerp(TINT_DUST, n.dust * 0.55 * (1 - night));
    // Split tone: sunlit highlights warm, sky-lit shade cool by day; lamp-lit highlights warm, shade blue by night.
    g.shadow.setRGB(L(L(0.95, 0.98, gold), 0.88, night), L(0.99, 0.96, night), L(L(DAY.shadeBlue, 1.1, gold), 1.12, night));
    g.high.setRGB(L(L(1.06, 1.14, gold), 1.12, night), L(L(1.0, 0.98, gold), 1.0, night), L(L(0.9, 0.8, gold), 0.86, night));
    g.contrast = L(DAY.contrast, 1.06, night) * (1 - overcast * 0.04);
    g.saturation = L(L(DAY.sat, DAY.sat - 0.02, gold), 1.04, night) * look.sat;
    g.vignette = L(0.26, 0.4, night);
    // (under a clear sky the day's metering lasts into the dusk, so that the city can stand dark before it)
    g.tone = 1 - L(night, THREE.MathUtils.smoothstep(night, 0.35, 1), this.own);
    g.bloom = L(L(0.06, L(0.18, 0.08, this.own), gold), 0.72, night) * (1 + 0.25 * Math.max(n.fall * (1 - n.snow), n.fog));
    // While snow falls by day: bluer and softer (lower contrast and colour), the lit signs and
    // windows glowing a little more against the grey (the bloom).
    const snowing = n.fall * n.snow * (1 - night);
    if (snowing > 0.01) {
      g.tint.lerp(TINT_SNOW, snowing * 0.55);
      g.contrast *= 1 - 0.08 * snowing;
      g.saturation *= 1 - 0.1 * snowing;
      g.bloom *= 1 + 0.8 * snowing;
    }
    const dg = g.day, A = GRADE.noon, B = GRADE.gold;
    for (const k of ['tint', 'shadow', 'high'] as const) dg[k].setRGB(L(A[k][0], B[k][0], gold), L(A[k][1], B[k][1], gold), L(A[k][2], B[k][2], gold));
    if (overcast > 0.3) dg.tint.lerp(TINT_OVERCAST, overcast * 0.6);
    if (n.dust > 0.01) dg.tint.lerp(TINT_DUST, n.dust * 0.55);
    if (snowing > 0.01) dg.tint.lerp(TINT_SNOW, snowing * 0.55);
    dg.adapt = THREE.MathUtils.smoothstep(elDeg, 3, 22) * (1 - overcast);
    dg.clear = 1 - overcast;
    dg.contrast = (L(A.contrast, B.contrast, gold) - 0.14 * overcast * (1 - gold)) * (1 - overcast * 0.04) * (1 - 0.08 * snowing);
    dg.saturation = L(A.sat, B.sat, gold) * look.sat * (1 - 0.1 * snowing);
    if (Q.retro > 0) {
      // Retro tiers: a warm, hazy, slightly over-saturated picture with no vignette.
      g.tint.r *= 1 + 0.05 * Q.retro;
      g.tint.b *= 1 - 0.08 * Q.retro;
      g.saturation *= 1 + 0.1 * Q.retro;
      g.contrast *= 1 + 0.04 * Q.retro;
      g.vignette *= 1 - 0.8 * Q.retro;
    }

    // Rebuild the LUT + IBL when the light has changed noticeably.
    // Every 5 game minutes around dawn and dusk, every 20 otherwise (the prefilter is a visible hitch on slow GPUs).
    const twilight = (hours > 4.5 && hours < 8.5) || (hours > 16.5 && hours < 20.5);
    // (and as the air changes: each of its strengths in a few steps, so a front coming over
    // costs a handful of rebuilds, not one a frame)
    const key = `${Math.round(u.uMurk.value * 4)}${Math.round(n.cloud * 5)}${Math.round(n.fall * 4)}${Math.round(n.snow * 2)}${Math.round(n.heavy * 2)}${Math.round(n.fog * 5)}${Math.round(n.haze * 3)}${Math.round(n.dust * 4)}${Math.round(n.cover * 6)}${this.mood ?? ''}${Math.round((cs.cover[0] + cs.cover[1]) * 6)}|${Math.round(hours * (twilight ? 12 : 3))}`;
    if (key !== this.envKey) {
      this.envKey = key;
      this.updateEnvironment();
    }
  }

  /** An airliner's trail every few minutes (`uTrail`: its head over the plane 10 km up, heading, length). */
  private trailT = -20;
  private fly(dt: number, on: boolean) {
    const v = this.skyMat.uniforms.uTrail.value as THREE.Vector4;
    this.trailT += dt;
    if (this.trailT > 200) this.trailT = 0;
    if (this.trailT < 0 || this.trailT > 130 || !on) { v.w = 0; return; }
    if (v.w === 0) {
      this.trailA = Math.random() * Math.PI * 2;
      this.trailO = (Math.random() - 0.5) * 2.4;
    }
    const s = -1.6 + this.trailT * 0.025, ca = Math.cos(this.trailA), sa = Math.sin(this.trailA);
    v.set(ca * s - sa * this.trailO, sa * s + ca * this.trailO, this.trailA, 0.7);
  }
  private trailA = 0;
  private trailO = 0;

  /** Render the sky into the equirect LUT and prefilter it for IBL. */
  private updateEnvironment() {
    const r = this.renderer;
    const u = this.skyMat.uniforms;
    const disc = u.showSunDisc.value;
    u.showSunDisc.value = 0;
    const prev = r.getRenderTarget();
    r.setRenderTarget(this.lut);
    r.render(this.lutScene, this.lutCam);
    // Sunlight as the ground and the walls return it (per unit of colour), in the units of this image,
    // whose strength as light is environmentIntensity.
    const sun = this.sun, k = (sun.intensity * (1 - this.night.value)) / Math.PI / Math.max(this.scene.environmentIntensity, 0.05);
    const mie = u.mieCoefficient.value;
    (u.uBounce.value as THREE.Vector4).set(sun.color.r * k, sun.color.g * k, sun.color.b * k, 1);
    // (the glow round the sun is the sun's own light: as sky light no building would shade it)
    u.mieCoefficient.value = mie * DAY.aureole;
    if (u.uSunGlowK) u.uSunGlowK.value.z = DAY.aureole;
    r.setRenderTarget(this.light);
    r.render(this.lutScene, this.lutCam);
    u.mieCoefficient.value = mie;
    if (u.uSunGlowK) u.uSunGlowK.value.z = 1;
    (u.uBounce.value as THREE.Vector4).w = 0;
    r.setRenderTarget(prev);
    u.showSunDisc.value = disc;
    // Prefiltered into the same target each time: the environment texture stays the same object,
    // so the materials keep their programs (a new texture made three.js look every material's
    // program up again on that frame) and no new GPU memory is allocated.
    // The prefilter draws a box round the origin with three.js' own vertex chunks, which the land
    // bends (render/terrain.ts): lifted by the ground's height there the box left five of the six
    // faces black, and no wall, car or pane got any light or reflection from the side. Flat meanwhile.
    const land = TERRAIN_U.ktaTerrR.value, bent = land.w;
    land.w = 0;
    const env = this.pmrem.fromEquirectangular(this.light.texture, this.envRT ?? null);
    land.w = bent;
    if (env !== this.envRT) {
      this.envRT?.dispose();
      this.envRT = env;
      this.scene.environment = env.texture;
    }
  }

  /** Keep the shadow frustum around the player. */
  follow(x: number, z: number) {
    if (PANO_ON) (this.skyMat.uniforms.uCloudAt.value as THREE.Vector2).set(x / CLOUD_BASE, z / CLOUD_BASE);
    // Move the frustum in whole shadow-map texels (in the light's own frame): a frustum sliding
    // by fractions of a texel resamples every shadow edge each frame, and the edges crawl and
    // sparkle as the player walks. Snapped, the texel grid stays fixed to the world.
    const sc = this.sun.shadow.camera;
    const texel = (sc.right - sc.left) / this.sun.shadow.mapSize.x;
    const d = this.sunDir;
    const r = this.snapR.set(d.z, 0, -d.x); // cross(up, d): the shadow camera's right axis
    const rl = r.length();
    const t = this.snapT.set(x, 0, z);
    if (rl > 1e-3) {
      r.multiplyScalar(1 / rl);
      const u = this.snapU.crossVectors(d, r); // its up axis
      const a = t.dot(r), b = t.dot(u);
      t.addScaledVector(r, Math.round(a / texel) * texel - a).addScaledVector(u, Math.round(b / texel) * texel - b);
    }
    this.sun.target.position.copy(t);
    this.sun.position.set(t.x + d.x * 140, t.y + d.y * 140, t.z + d.z * 140);
    this.sun.target.updateMatrixWorld();
    this.sky.position.set(x, 0, z);
  }

  get sunDirection() {
    return this.sunDir;
  }
}
