// The city and the mountains beyond the drawn distance (Q.farView).
//
// The streets are drawn out to Q.far (1.6 km on 높음). Past that there used to be the sky, though
// from a roof in Seoul one sees houses to the horizon, 북한산 behind them, 관악산 across the river.
// Here everything past Q.far is a second, light scene of its own:
//   land       the real heights: the game's own land (render/terrain.ts) under the map, GEDTM30
//              over 52 km round it (web/public/data/seoul.far.png, tools/world/far_geo.py);
//              woods, roofs and water after ESA WorldCover;
//   buildings  a box per building of the map (its longest side, its height); outside the map
//              blocks made up by rule where the land cover says built (ESTIMATE: only how much of
//              a square is built is known there, not what stands on it);
//   lights     windows lit by the hour (nightlight.ts), each building its own share and colour of
//              light; the lamps of the main roads and the cars on them.
//
// It is drawn before the frame into a picture of its own, with the frame's camera but its near
// plane at Q.far (so the two scenes meet without a gap or an overlap and the depth buffer of the
// street loses nothing), and the sky shader lays that picture over the sky where nothing nearer
// covers it. The haze is the composite's own up to Q.far and goes on from there.
import * as THREE from 'three';
import { Q } from '../settings';
import { NIGHT_MIX } from './nightlight';
import { terrainOn, terrainT } from './terrain';

/** Read by the sky shader (render/environment.ts). */
export const FAR_U = {
  tFar: { value: null as THREE.Texture | null },
  /** 1 while the picture is this frame's. */
  uFarOn: { value: 0 },
};
export const FAR_SKY_DECL = 'uniform sampler2D tFar;\nuniform float uFarOn;\n';
export const FAR_SKY = `
if (uFarOn > 0.5) {
  vec4 farP = texelFetch(tFar, ivec2(gl_FragCoord.xy), 0);
  gl_FragColor.rgb = gl_FragColor.rgb * (1.0 - farP.a) + farP.rgb;
}
`;

const X0 = -21000, Z0 = -27000, STEP = 100, N = 520;
/** The land's grid under the map (web/public/data/seoul.terrain.bin). */
const LAND = [-5000, -12000, 17020, 9020];
const FAR = 45000;
const CHUNK = 5200;
const CELL = 1000;
/** Blocks are made up out to here from the eye; farther the land's own lights and roofs do. */
const REACH = 13000;
const WATER = -8.5;
/** The map's main roads and the Han as a picture (red, green), 7 m a pixel. */
const MASK = [3072, 3072];

const h01 = (a: number, b: number, s: number) => {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const COMMON = /* glsl */ `
uniform sampler2D tLut;
uniform vec3 uCam;
uniform float uFarD, uDen, uFall, uFogScale, uNight, uPx, uEnv, uSnow, uLeaf, uTurn;
uniform vec3 uGlow, uSunD, uSunC, uHemi;
vec3 skyAt(vec3 dir, float lod) {
  vec3 d = normalize(vec3(dir.x, max(dir.y, 0.015), dir.z));
  vec2 luv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
  return textureLod(tLut, luv, lod).rgb;
}
float hI(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return float(v.x >> 8u) * (1.0 / 16777216.0);
}
float h3(vec3 p) { return hI(uvec3(ivec3(floor(p)) + 32768)); }
vec3 lightAt(vec3 alb, vec3 n) {
  vec3 amb = skyAt(vec3(n.x * 0.6, max(n.y, 0.0) + 0.35, n.z * 0.6), 5.0) * uEnv + uHemi * (0.6 + 0.4 * n.y);
  return alb * (uSunC * max(dot(n, uSunD), 0.0) * 0.3183 + amb);
}
// The composite's haze (render/post.ts) as far as the street is drawn, clear air's own beyond.
vec3 haze(vec3 c, vec3 p) {
  vec3 rd = p - uCam;
  float d = length(rd);
  float at = min(d, uFarD), k = uFall, h0 = max(uCam.y, 0.0), ky = k * rd.y * at / d;
  float integ = abs(ky) > 1e-4 ? (1.0 - exp(-ky)) / ky : 1.0;
  float a = 1.0 - exp(-uDen * exp(-k * h0) * max(at - 25.0, 0.0) * integ);
  a = 1.0 - (1.0 - min(a, 0.82)) * exp(-max(d - uFarD, 0.0) * uDen * 0.13);
  vec3 dir = rd / d;
  vec3 air = skyAt(dir, 4.5) * 0.85 * uFogScale + uGlow * mix(0.55, 1.0, exp(-max(p.y, 0.0) * 0.03));
  return mix(c, air, a);
}
vec3 lampCol(float h) { return h < 0.5 ? vec3(1.0, 0.8, 0.55) : h < 0.82 ? vec3(1.0, 0.94, 0.84) : vec3(0.82, 0.92, 1.06); }
`;

const LAND_V = /* glsl */ `
attribute vec3 aN;
attribute vec3 aC;
varying vec3 vP, vN, vC;
void main() { vP = position; vN = aN; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
const LAND_F = /* glsl */ `
varying vec3 vP, vN, vC;
uniform sampler2D tMap;
${COMMON}
// (patches with soft edges: whole cells of h3 show as squares on a hillside)
float blend3(vec2 p, float k) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h3(vec3(i, k)), h3(vec3(i + vec2(1.0, 0.0), k)), f.x), mix(h3(vec3(i + vec2(0.0, 1.0), k)), h3(vec3(i + 1.0, k)), f.x), f.y);
}
void main() {
  float dist = length(vP - uCam);
  // a square of the ground never smaller than the pixels it is seen by (flat ground: seen edge-on)
  vec3 vd = (uCam - vP) / dist;
  float s = exp2(ceil(log2(max(1.0, dist * uPx / 9.0 * 2.2))));
  vec2 g = vP.xz / (14.0 * s);
  float r1 = h3(vec3(g, 3.0 + s)), r2 = h3(vec3(g, 7.0 + s));
  float rr = blend3(vP.xz / 90.0, 11.0), rq = blend3(vP.xz / 34.0, 19.0);
  // the woods in the cold months: bare oak grey-brown with stands of pine; green in summer
  vec3 bare = mix(vec3(0.085, 0.072, 0.055), vec3(0.06, 0.054, 0.044), rq);
  vec3 pine = vec3(0.028, 0.04, 0.024), summer = mix(vec3(0.04, 0.066, 0.022), vec3(0.03, 0.052, 0.02), rq);
  // (autumn: oaks rust and ochre, a maple here and there, some still green; pines stay)
  vec3 fall = mix(vec3(0.15, 0.085, 0.03), vec3(0.17, 0.125, 0.035), rr);
  fall = mix(fall, vec3(0.17, 0.05, 0.022), step(0.86, r2) * 0.8);
  summer = mix(summer, fall, uTurn * smoothstep(0.0, 0.35, 0.25 + 0.6 * r1 + 0.3 * rq - 0.5 * (1.0 - uTurn)));
  summer = mix(summer, pine, 0.85 * min(1.0, uTurn * 2.0) * smoothstep(0.5, 0.72, 0.55 * rr + 0.45 * rq));
  vec3 wood = mix(mix(bare, pine, smoothstep(0.45, 0.7, 0.55 * rr + 0.45 * rq)), summer, uLeaf);
  // crags where the slope is steep and high (화강암)
  wood = mix(wood, vec3(0.2, 0.19, 0.175), smoothstep(0.8, 0.62, vN.y) * smoothstep(120.0, 380.0, vP.y) * (0.45 + 0.4 * rq));
  // roofs: grey slabs, the green of waterproof paint, tiles; streets between them
  vec3 roof = r2 < 0.2 ? vec3(0.1, 0.17, 0.13) : r2 < 0.28 ? vec3(0.2, 0.1, 0.07) : vec3(0.13 + 0.16 * fract(r2 * 7.0));
  vec3 town = mix(vec3(0.085), roof, step(0.35, r1));
  vec3 field = mix(vec3(0.15, 0.13, 0.08), vec3(0.07, 0.1, 0.035), uLeaf);
  float built = smoothstep(0.25, 0.55, vC.x + (r1 - 0.5) * 0.3), tree = smoothstep(0.3, 0.6, vC.y + (rq - 0.5) * 0.3);
  vec3 alb = mix(field, town, built);
  alb = mix(alb, wood, tree * (1.0 - built * 0.6));
  // the streets and the river's own banks where the map knows them
  vec2 mu = (vP.xz - vec2(${LAND[0].toFixed(1)}, ${LAND[1].toFixed(1)})) / vec2(${(LAND[2] - LAND[0]).toFixed(1)}, ${(LAND[3] - LAND[1]).toFixed(1)});
  vec2 mk = texture2D(tMap, mu).rg * step(0.0, min(min(mu.x, mu.y), min(1.0 - mu.x, 1.0 - mu.y)));
  alb = mix(alb, vec3(0.095, 0.095, 0.1), mk.x);
  alb = mix(alb, vec3(0.6, 0.62, 0.65), min(uSnow, 1.0) * mix(0.85, 0.45, tree) * smoothstep(0.55, 0.8, vN.y));
  vec3 n = normalize(vN);
  vec3 c = lightAt(alb, n);
  // by night: windows and lamps as points, as dense as the ground is built
  if (uNight > 0.01) {
    vec2 f = fract(g) - 0.5;
    float on = step(1.0 - (0.1 + 0.5 * built * uNightMix.y), r2) * step(0.12, vC.x) * (1.0 - mk.x) * (1.0 - mk.y);
    float dotK = smoothstep(0.46, 0.16, length(f));
    c += lampCol(r1) * on * dotK * (0.35 + 0.9 * fract(r1 * 13.0)) * 0.55 * uNight;
    c += vec3(1.0, 0.8, 0.58) * (0.022 * built + 0.07 * mk.x) * uNight;
  }
  float w = max(mk.y, smoothstep(0.4, 0.6, vC.z));
  if (w > 0.0) {
    vec3 rf = reflect(-vd, vec3(0.0, 1.0, 0.0));
    float fr = 0.04 + 0.96 * pow(1.0 - max(vd.y, 0.0), 5.0);
    c = mix(c, vec3(0.012, 0.02, 0.022) * (1.0 - 0.8 * uNight) + skyAt(rf, 3.0) * fr, w);
  }
  gl_FragColor = vec4(haze(c, vP), 1.0);
}
`;

const BOX_V = /* glsl */ `
attribute vec4 iA; // x, base, z, yaw
attribute vec4 iB; // width, height, depth, seed (0..1) + kind (0 low, 1 flats, 2 offices)
varying vec3 vP, vN, vL;
varying vec4 vB;
void main() {
  float c = cos(iA.w), s = sin(iA.w);
  vec3 l = position * iB.xyz;
  vL = vec3(abs(normal.x) > 0.5 ? l.z : l.x, l.y, abs(normal.x) > 0.5 ? iB.z : iB.x);
  vP = vec3(iA.x + l.x * c - l.z * s, iA.y + l.y, iA.z + l.x * s + l.z * c);
  vN = vec3(normal.x * c - normal.z * s, normal.y, normal.x * s + normal.z * c);
  vB = vec4(iB.y, fract(iB.w), floor(iB.w), normal.x * 2.0 + normal.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}
`;
const BOX_F = /* glsl */ `
varying vec3 vP, vN, vL;
varying vec4 vB;
${COMMON}
void main() {
  float dist = length(vP - uCam), sd = vB.y, kind = vB.z;
  float a = fract(sd * 57.31), b = fract(sd * 113.7), e = fract(sd * 211.9);
  // walls: flats in pale paint, low houses in brick, stone and tile, offices in glass and stone
  vec3 wall = kind > 1.5 ? mix(vec3(0.1, 0.12, 0.14), vec3(0.36, 0.34, 0.31), step(0.45, a)) * (0.7 + 0.5 * b)
    : kind > 0.5 ? mix(vec3(0.5, 0.49, 0.46), vec3(0.42, 0.4, 0.37), a) * (0.8 + 0.3 * b)
    : a < 0.4 ? mix(vec3(0.24, 0.13, 0.09), vec3(0.3, 0.2, 0.15), b) : mix(vec3(0.4, 0.38, 0.35), vec3(0.22, 0.21, 0.2), b);
  vec3 emit = vec3(0.0), alb = wall;
  if (vN.y > 0.5) {
    alb = b < 0.28 && kind < 1.5 ? vec3(0.1, 0.18, 0.13) : vec3(0.15 + 0.13 * a);
    alb = mix(alb, vec3(0.62, 0.64, 0.67), min(uSnow, 1.0) * 0.9);
  } else {
    // a window never smaller than two pixels: farther off one stands for four, sixteen, ...
    float fw = kind > 1.5 ? 2.6 : kind > 0.5 ? 4.2 : 3.4, fh = kind > 1.5 ? 3.9 : 2.9;
    float s = exp2(ceil(log2(max(1.0, dist * uPx * 2.4 / fh))));
    vec2 g = vec2(vL.x / (fw * s) + 64.0, vL.y / (fh * s));
    vec2 f = fract(g);
    float wide = kind > 1.5 ? 0.44 : 0.33;
    float win = step(abs(f.x - 0.5), wide) * step(0.22, f.y) * step(f.y, 0.8) * step(vL.y, vB.x - 0.6);
    alb = mix(wall, vec3(0.045, 0.055, 0.065), win * (s > 1.5 ? 0.45 : 0.8));
    if (uNight > 0.01) {
      float r = h3(vec3(g, sd * 8191.0 + vB.w * 3.0 + s * 17.0));
      // each building keeps its own hours: a few nearly dark, a few lit through
      float share = (kind > 1.5 ? uNightMix.x : uNightMix.y) * mix(0.25, 1.15, e);
      // offices light whole stretches of a floor
      float fl = h3(vec3(floor(g.y), floor(g.x / 5.0), sd * 4093.0));
      if (kind > 1.5) r = mix(r, fl, 0.6);
      float on = step(1.0 - share * 0.72, r);
      float tone = fract(r * 91.7);
      vec3 lc = kind > 1.5 ? mix(vec3(0.86, 0.95, 1.04), vec3(1.0, 0.86, 0.66), step(0.6, b)) : lampCol(fract(tone + b * 0.35));
      emit = lc * win * on * (0.3 + 0.75 * fract(r * 37.3)) * 0.8 * uNight;
      // shop fronts along the foot
      emit += lampCol(a) * step(vL.y, 4.0) * step(0.35, e) * step(0.3, f.x) * 0.55 * uNight * uNightMix.z * step(kind, 1.9);
    }
  }
  vec3 c = lightAt(alb, normalize(vN)) + emit;
  gl_FragColor = vec4(haze(c, vP), 1.0);
}
`;

const DOT_V = /* glsl */ `
attribute vec4 aD; // along the road: dx, dz over its run; kind (0 lamp, 1 tail, 2 head); phase
varying vec3 vP;
varying float vK, vS;
uniform float uT, uRes, uPx;
uniform vec3 uCam;
void main() {
  vec3 p = position;
  if (aD.z > 0.5) p.xz += aD.xy * fract(aD.w + uT);
  vP = p; vK = aD.z; vS = aD.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  gl_PointSize = clamp((aD.z > 0.5 ? 2.2 : 3.0) / (length(p - uCam) * uPx), 1.0, 3.0) * uRes;
}
`;
const DOT_F = /* glsl */ `
varying vec3 vP;
varying float vK, vS;
${COMMON}
void main() {
  vec3 c = vK < 0.5 ? (vS < 0.22 ? vec3(1.0, 0.66, 0.32) : vec3(1.0, 0.92, 0.8)) * 1.1 : vK < 1.5 ? vec3(0.9, 0.1, 0.05) * 0.8 : vec3(1.0, 0.95, 0.85) * 1.2;
  float d = length(vP - uCam);
  gl_FragColor = vec4(c * uNight * exp(-max(d - uFarD, 0.0) * uDen * 0.16), 0.0);
}
`;

export interface FarSrc {
  minimap_buildings(): Float32Array | number[];
  building_heights(): Float32Array | number[];
}

/** What the frame's air and light are (main.ts, once a frame). */
export interface FarAir {
  lut: THREE.Texture | null;
  density: number;
  falloff: number;
  fogScale: number;
  glow: THREE.Color;
}

interface Tile {
  mesh: THREE.Mesh | THREE.Points;
  x: number;
  y: number;
  z: number;
  r: number;
  n: number;
}

export class FarView {
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera();
  private rt: THREE.WebGLRenderTarget;
  private px: Uint8ClampedArray | null = null;
  private u: Record<string, THREE.IUniform>;
  private landMat: THREE.ShaderMaterial;
  private boxMat: THREE.ShaderMaterial;
  private dotMat: THREE.ShaderMaterial;
  private box: THREE.BufferGeometry;
  private land: Tile[] = [];
  private real = new Map<number, Tile>();
  private made = new Map<number, Tile | null>();
  private dots: Tile[] = [];
  private occ = new Set<number>();
  private job: Generator<void> | null = null;
  private frustum = new THREE.Frustum();
  private pm = new THREE.Matrix4();
  private sph = new THREE.Sphere();
  /** Set each frame by main.ts; false underground and in thick weather. */
  on = false;
  readonly stats = { land: 0, real: 0, made: 0, cells: 0, dots: 0, drawn: 0, tris: 0, ready: false };

  constructor(private renderer: THREE.WebGLRenderer, private env: { night: { value: number }; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; surface: { uSnow: { value: number } } }) {
    this.scene.matrixWorldAutoUpdate = false;
    this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Q.taa ? 0 : Q.msaa, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.u = {
      tLut: { value: null }, uCam: { value: new THREE.Vector3() }, uFarD: { value: Q.far }, uDen: { value: 0 }, uFall: { value: 0.01 }, uFogScale: { value: 1 },
      uNight: env.night, uPx: { value: 0.001 }, uEnv: { value: 1 }, uSnow: env.surface.uSnow, uLeaf: { value: 0 }, uTurn: { value: 0 }, uGlow: { value: new THREE.Color() },
      uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uHemi: { value: new THREE.Color() }, uNightMix: NIGHT_MIX, uT: { value: 0 }, tMap: { value: null }, uRes: { value: 1 },
    };
    const mat = (name: string, v: string, f: string, extra: Partial<THREE.ShaderMaterialParameters> = {}) =>
      new THREE.ShaderMaterial({ name, uniforms: this.u, vertexShader: v, fragmentShader: `uniform vec4 uNightMix;\n${f}`, ...extra });
    this.landMat = mat('KtaFarLand', LAND_V, LAND_F);
    this.boxMat = mat('KtaFarBox', BOX_V, BOX_F);
    this.dotMat = mat('KtaFarDot', DOT_V, DOT_F, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, depthWrite: false });
    this.box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    this.box.setIndex([...(this.box.index!.array as Uint16Array)].filter((_, i) => i < 18 || i >= 24)); // (no underside)
  }

  /** Fetch the land and start building: `step` then takes a slice a frame. */
  async load(url: string, game: FarSrc, roads: Float32Array) {
    const im = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const c2 = cv.getContext('2d', { willReadFrequently: true })!;
    c2.drawImage(im, 0, 0);
    this.px = c2.getImageData(0, 0, N, N).data;
    im.close();
    const river = await fetch(url.replace(/far\.png/, 'river.json')).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    this.job = this.build(game, roads, river);
    // (its three programs ahead of the first look at it)
    const warm = new THREE.Scene();
    for (const m of [this.landMat, this.boxMat]) warm.children.push(new THREE.Mesh(this.box, m));
    warm.children.push(new THREE.Points(this.box, this.dotMat));
    void this.renderer.compileAsync(warm, this.cam).catch(() => undefined);
  }

  /** Building work for at most `ms`. */
  step(ms: number, x: number, z: number) {
    if (!this.px) return;
    const t = performance.now();
    this.eye[0] = x, this.eye[1] = z;
    if (this.job) {
      while (performance.now() - t < ms) if (this.job.next().done) {
        this.job = null;
        this.stats.ready = true;
        break;
      }
    } else this.grow(ms);
  }
  private eye = [0, 0];

  private raw(i: number, j: number) {
    i = Math.max(0, Math.min(N - 1, i)), j = Math.max(0, Math.min(N - 1, j));
    return (j * N + i) * 4;
  }
  /** Height and cover (built, trees, water 0..1) of the wide picture. */
  private wide(x: number, z: number, out: number[]) {
    const p = this.px!, fx = (x - X0) / STEP - 0.5, fz = (z - Z0) / STEP - 0.5, i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j;
    out[0] = out[1] = out[2] = out[3] = 0;
    for (let k = 0; k < 4; k++) {
      const o = this.raw(i + (k & 1), j + (k >> 1)), w = (k & 1 ? a : 1 - a) * (k >> 1 ? b : 1 - b), q = p[o + 2];
      out[0] += w * ((p[o] * 256 + p[o + 1] - 100) / 2);
      out[1] += (w * (q >> 5)) / 7;
      out[2] += (w * ((q >> 2) & 7)) / 7;
      out[3] += (w * (q & 3)) / 3;
    }
    return out;
  }
  private tmp = [0, 0, 0, 0];
  /** The height the far land is drawn at. */
  height(x: number, z: number, c = this.tmp) {
    this.wide(x, z, c);
    const m = Math.min(x - LAND[0], z - LAND[1], LAND[2] - x, LAND[3] - z) / 400;
    if (m > 0 && terrainOn()) c[0] += (terrainT(x, z) - c[0]) * Math.min(1, m);
    else if (!terrainOn()) c[0] = 0;
    if (c[3] > 0.55) c[0] = Math.min(c[0], WATER);
    return c[0];
  }

  /** Main roads and the river for the land's shader. */
  private *paintMap(R: Float32Array, river: { water: number[][]; islands: number[][][] } | null): Generator<void> {
    const [w, h] = MASK, cv = document.createElement('canvas');
    cv.width = w, cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.setTransform(w / (LAND[2] - LAND[0]), 0, 0, h / (LAND[3] - LAND[1]), (-LAND[0] * w) / (LAND[2] - LAND[0]), (-LAND[1] * h) / (LAND[3] - LAND[1]));
    g.globalCompositeOperation = 'lighter';
    if (river) {
      g.fillStyle = '#0f0';
      g.beginPath();
      for (const r of [river.water, ...river.islands]) r.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
      g.fill('evenodd');
    }
    g.lineCap = 'round';
    g.strokeStyle = '#f00';
    let c = 0;
    for (let i = 0; i < R.length; i += 3 + R[i] * 2) {
      if (R[i + 2] < 7) continue;
      g.lineWidth = R[i + 2] + 3;
      g.beginPath();
      for (let k = 0; k < R[i]; k++) k ? g.lineTo(R[i + 3 + k * 2], R[i + 4 + k * 2]) : g.moveTo(R[i + 3], R[i + 4]);
      g.stroke();
      if (++c % 200 === 0) yield;
    }
    yield;
    const out = new Uint8Array(w * h * 2);
    for (let y = 0; y < h; y += 64) {
      const p = g.getImageData(0, y, w, 64).data;
      for (let k = 0, o = y * w * 2; k < p.length; k += 4) out[o++] = p[k], out[o++] = p[k + 1];
      yield;
    }
    cv.width = cv.height = 0;
    const t = new THREE.DataTexture(out, w, h, THREE.RGFormat);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = Q.aniso;
    t.needsUpdate = true;
    this.u.tMap.value = t;
  }

  private *build(game: FarSrc, roads: Float32Array, river: { water: number[][]; islands: number[][][] } | null): Generator<void> {
    yield* this.paintMap(roads, river);
    // The land: tiles of 5.2 km, 50 m squares under and round the map, 130 m farther out.
    const c = [0, 0, 0, 0];
    for (let cz = 0; cz < 10; cz++) for (let cx = 0; cx < 10; cx++) {
      const x0 = X0 + cx * CHUNK, z0 = Z0 + cz * CHUNK;
      const near = x0 + CHUNK > LAND[0] - 3000 && x0 < LAND[2] + 3000 && z0 + CHUNK > LAND[1] && z0 < LAND[3] + 5200;
      const n = near ? 104 : 40, st = CHUNK / n, w = n + 3;
      // (one vertex round the edge hangs down as a skirt: tiles of two grids leave no crack)
      const pos = new Float32Array(w * w * 3), nor = new Int8Array(w * w * 4), cov = new Uint8Array(w * w * 4), H = new Float32Array((n + 3) * (n + 3));
      let lo = Infinity, hi = -Infinity;
      for (let j = 0; j < w; j++) {
        for (let i = 0; i < w; i++) {
          const x = x0 + (i - 1) * st, z = z0 + (j - 1) * st, k = j * w + i, h = this.height(x, z, c);
          H[k] = h;
          lo = Math.min(lo, h), hi = Math.max(hi, h);
          cov[k * 4] = c[1] * 255, cov[k * 4 + 1] = c[2] * 255, cov[k * 4 + 2] = c[3] * 255;
          const cxx = Math.max(x0, Math.min(x0 + CHUNK, x)), czz = Math.max(z0, Math.min(z0 + CHUNK, z));
          pos[k * 3] = cxx, pos[k * 3 + 1] = h, pos[k * 3 + 2] = czz;
        }
        if (j % 8 === 7) yield;
      }
      for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
        const k = j * w + i, at = (a: number, b: number) => H[Math.max(0, Math.min(w - 1, b)) * w + Math.max(0, Math.min(w - 1, a))];
        const dx = (at(i + 1, j) - at(i - 1, j)) / (2 * st), dz = (at(i, j + 1) - at(i, j - 1)) / (2 * st), l = Math.hypot(dx, 1, dz);
        nor[k * 4] = (-dx / l) * 127, nor[k * 4 + 1] = 127 / l, nor[k * 4 + 2] = (-dz / l) * 127;
      }
      for (let k = 0; k < w; k++) for (const [i, j, ii, jj] of [[k, 0, k, 1], [k, w - 1, k, w - 2], [0, k, 1, k], [w - 1, k, w - 2, k]])
        pos[(j * w + i) * 3 + 1] = H[Math.max(1, Math.min(w - 2, jj)) * w + Math.max(1, Math.min(w - 2, ii))] - 60;
      const ix = new Uint16Array((w - 1) * (w - 1) * 6);
      let o = 0;
      for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) {
        const a = j * w + i;
        ix[o++] = a, ix[o++] = a + w, ix[o++] = a + 1, ix[o++] = a + 1, ix[o++] = a + w, ix[o++] = a + w + 1;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('aN', new THREE.BufferAttribute(nor, 4, true));
      g.setAttribute('aC', new THREE.BufferAttribute(cov, 4, true));
      g.setIndex(new THREE.BufferAttribute(ix, 1));
      this.land.push(this.put(new THREE.Mesh(g, this.landMat), x0 + CHUNK / 2, (lo + hi) / 2, z0 + CHUNK / 2, CHUNK * 0.71 + (hi - lo) / 2 + 60, 0));
      this.stats.land += o / 3;
      yield;
    }
    // The map's own buildings: along the longest side, as wide and deep as they are.
    const bb = game.minimap_buildings(), hh = game.building_heights(), by = new Map<number, number[]>();
    yield;
    for (let i = 0, b = 0; i < bb.length; b++) {
      const n = bb[i];
      let best = 0, ux = 1, uz = 0;
      for (let k = 0, j = n - 1; k < n; j = k++) {
        const dx = bb[i + 1 + k * 2] - bb[i + 1 + j * 2], dz = bb[i + 2 + k * 2] - bb[i + 2 + j * 2], l = Math.hypot(dx, dz);
        if (l > best) best = l, ux = dx / l, uz = dz / l;
      }
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (let k = 0; k < n; k++) {
        const x = bb[i + 1 + k * 2], z = bb[i + 2 + k * 2], a = x * ux + z * uz, d = z * ux - x * uz;
        a0 = Math.min(a0, a), a1 = Math.max(a1, a), b0 = Math.min(b0, d), b1 = Math.max(b1, d);
      }
      i += 1 + n * 2;
      const w = a1 - a0, d = b1 - b0, h = hh[b], ca = (a0 + a1) / 2, cb = (b0 + b1) / 2, x = ca * ux - cb * uz, z = ca * uz + cb * ux;
      this.occ.add(Math.floor(x / 200) * 4096 + Math.floor(z / 200));
      if (w * d >= 40 && h >= 4) {
        const kind = h > 34 && w > 2.6 * d ? 1 : h > 30 && w * d < 900 && h01(Math.round(x), Math.round(z), 5) < 0.5 ? 1 : h > 22 ? 2 : 0;
        const key = Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
        let l = by.get(key);
        if (!l) by.set(key, (l = []));
        l.push(x, terrainT(x, z), z, Math.atan2(uz, ux), w, h, d, kind + 0.02 + 0.96 * h01(Math.round(x * 4), Math.round(z * 4), 9));
      }
      if (b % 400 === 399) yield;
    }
    for (const [key, l] of by) {
      const t = this.blocks(l, Math.floor(key / 4096), ((key % 4096) + 4096) % 4096);
      this.real.set(key, t);
      this.stats.real += t.n;
      yield;
    }
    yield* this.lights(roads);
  }

  /** A cell's boxes, the biggest first (far off only the first of them are drawn). */
  private blocks(l: number[], cx: number, cz: number): Tile {
    const n = l.length / 8, o = Array.from({ length: n }, (_, i) => i), sz = (i: number) => Math.sqrt(l[i * 8 + 4] * l[i * 8 + 6]) * (8 + l[i * 8 + 5]) * (0.5 + h01(i, cx, cz));
    const key = o.map(sz);
    o.sort((a, b) => key[b] - key[a]);
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4);
    let lo = Infinity, hi = -Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    o.forEach((s, k) => {
      for (let q = 0; q < 4; q++) A[k * 4 + q] = l[s * 8 + q], B[k * 4 + q] = l[s * 8 + 4 + q];
      lo = Math.min(lo, l[s * 8 + 1]), hi = Math.max(hi, l[s * 8 + 1] + l[s * 8 + 5]);
      x0 = Math.min(x0, l[s * 8]), x1 = Math.max(x1, l[s * 8]), z0 = Math.min(z0, l[s * 8 + 2]), z1 = Math.max(z1, l[s * 8 + 2]);
    });
    const g = new THREE.InstancedBufferGeometry();
    g.index = this.box.index;
    g.setAttribute('position', this.box.attributes.position);
    g.setAttribute('normal', this.box.attributes.normal);
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4));
    g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4));
    g.instanceCount = n;
    return this.put(new THREE.Mesh(g, this.boxMat), (x0 + x1) / 2, (lo + hi) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, hi - lo, z1 - z0) / 2 + 60, n);
  }

  private put(mesh: THREE.Mesh | THREE.Points, x: number, y: number, z: number, r: number, n: number): Tile {
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false;
    mesh.userData.noSplit = mesh.geometry.userData.noSplit = true;
    mesh.visible = false;
    this.scene.children.push(mesh); // (not `add`: render/terrain.ts looks through what is added to split it)
    mesh.parent = this.scene;
    return { mesh, x, y, z, r, n };
  }

  /** Blocks outside the map round the eye: one cell a call, dropped far behind. */
  private grow(ms: number) {
    const t = performance.now(), [ex, ez] = this.eye, R = Math.ceil(REACH / CELL), cx = Math.floor(ex / CELL), cz = Math.floor(ez / CELL);
    for (const [key, v] of this.made) {
      const kx = Math.floor(key / 4096), kz = ((key + 2048) % 4096) - 2048;
      if (Math.max(Math.abs(kx - cx), Math.abs(((kz + 2048 + 4096) % 4096) - 2048 - cz)) > R + 3) {
        if (v) {
          this.scene.children.splice(this.scene.children.indexOf(v.mesh), 1);
          v.mesh.geometry.dispose();
          this.stats.made -= v.n;
        }
        this.made.delete(key);
        break;
      }
    }
    if (this.grown[0] === cx && this.grown[1] === cz) return;
    for (let r = 0; r <= R; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b += Math.abs(a) === r ? 1 : 2 * r || 1) {
      const key = (cx + a) * 4096 + cz + b;
      if (this.made.has(key) || a * a + b * b > R * R) continue;
      const l = this.invent(cx + a, cz + b), v = l.length ? this.blocks(l, cx + a, cz + b) : null;
      this.made.set(key, v);
      if (v) this.stats.made += v.n;
      if (performance.now() - t > ms) return;
    }
    this.grown = [cx, cz];
  }
  private grown: number[] = [];

  /**
   * What stands on a square kilometre outside the map, by its land cover: blocks of flats in rows,
   * low houses, or offices, a district of one kind some 600 m across (ESTIMATE).
   */
  private invent(cx: number, cz: number): number[] {
    const l: number[] = [], c = this.tmp;
    for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) {
      const x = cx * CELL + (i + 0.5) * 100, z = cz * CELL + (j + 0.5) * 100;
      const ox = Math.floor(x / 200), oz = Math.floor(z / 200);
      let own = false;
      for (let a = -1; a <= 1 && !own; a++) for (let b = -1; b <= 1; b++) if (this.occ.has((ox + a) * 4096 + oz + b)) own = true;
      if (own) continue;
      const y = this.height(x, z, c), built = c[1], a = Math.round(x / 100), b = Math.round(z / 100);
      if (built < 0.35 || c[3] > 0.2) continue;
      const slope = Math.max(Math.abs(this.height(x + 50, z) - this.height(x - 50, z)), Math.abs(this.height(x, z + 50) - this.height(x, z - 50)));
      if (slope > 14) continue;
      const gx = Math.floor(x / 600 + h01(b >> 3, 1, 1) * 0.5), gz = Math.floor(z / 600), dk = h01(gx, gz, 3), yaw = (h01(gx, gz, 4) - 0.5) * 1.4;
      const u = h01(a, b, 6);
      if (dk < 0.42 && slope < 8) {
        // flats: two slabs or towers a hectare, one height to the estate
        const H = 36 + 45 * h01(gx, gz, 8), slab = h01(gx, gz, 12) < 0.6;
        if (u < built * 0.9) for (let k = 0; k < 2; k++) {
          const dx = slab ? (h01(a, b, 20 + k) - 0.5) * 20 : (k - 0.5) * 48, dz = slab ? (k - 0.5) * 50 : (h01(a, b, 22 + k) - 0.5) * 40, s = Math.sin(yaw), q = Math.cos(yaw);
          l.push(x + dx * q - dz * s, y, z + dx * s + dz * q, yaw, slab ? 46 + 24 * h01(a, b, 24 + k) : 27, H * (0.85 + 0.2 * h01(a, b, 26 + k)), slab ? 12 : 22, 1.02 + 0.96 * h01(a, b, 28 + k));
        }
      } else {
        const office = dk > 0.86, m = office ? 3 : 7;
        for (let k = 0; k < m; k++) if (h01(a, b, 30 + k) < built + 0.1) {
          const w = office ? 22 + 20 * h01(a, b, 40 + k) : 11 + 15 * h01(a, b, 40 + k), d = w * (0.6 + 0.5 * h01(a, b, 50 + k)), t = h01(a, b, 60 + k);
          l.push(x + (((k % 3) - 1) * 33 + 10 * (t - 0.5)), y, z + ((Math.floor(k / 3) - (office ? 0 : 1)) * 33 + 10 * (h01(a, b, 70 + k) - 0.5)), yaw, w, office ? 20 + 60 * t * t : 8 + 9 * t + (t > 0.93 ? 18 : 0), d, (office ? 2 : 0) + 0.02 + 0.96 * h01(a, b, 80 + k));
        }
      }
    }
    return l;
  }

  /** The main roads by night: lamps on both sides, cars on both ways. */
  private *lights(R: Float32Array): Generator<void> {
    const by = new Map<number, number[]>();
    let c = 0;
    for (let i = 0; i < R.length; ) {
      const n = R[i], wd = R[i + 2];
      // (roads of 12 m and wider: the ones that read as lines of light from above)
      if (wd >= 12) for (let k = 0; k < n - 1; k++) {
        const x = R[i + 3 + k * 2], z = R[i + 4 + k * 2], dx = R[i + 5 + k * 2] - x, dz = R[i + 6 + k * 2] - z, L = Math.hypot(dx, dz);
        if (L < 1) continue;
        const nx = -dz / L, nz = dx / L, key = Math.floor(x / 2000) * 4096 + Math.floor(z / 2000);
        let l = by.get(key);
        if (!l) by.set(key, (l = []));
        const lit = Math.max(1, Math.round(L / 36));
        for (let q = 0; q < lit; q++) {
          const t = (q + 0.5) / lit, s = q & 1 ? 1 : -1, px = x + dx * t + nx * s * (wd / 2 + 1), pz = z + dz * t + nz * s * (wd / 2 + 1);
          l.push(px, terrainT(px, pz) + 9, pz, 0, 0, 0, h01(Math.floor(x / 500), Math.floor(z / 500), 77));
        }
        const cars = L / 45, m = Math.floor(cars) + (h01(Math.round(x), Math.round(z), 78) < cars % 1 ? 1 : 0);
        for (let q = 0; q < m; q++) {
          const s = q & 1 ? 1 : -1, off = wd * (0.12 + 0.24 * h01(Math.round(x), q, 79));
          // seen from behind on one half, from ahead on the other: by direction only (no view test)
          const px = x + nx * s * off + (s < 0 ? dx : 0), pz = z + nz * s * off + (s < 0 ? dz : 0);
          l.push(px, terrainT(px, pz) + 1.2, pz, dx * s, dz * s, s > 0 ? 1 : 2, h01(Math.round(x), Math.round(z), 90 + q));
        }
      }
      i += 3 + n * 2;
      if (++c % 300 === 0) yield;
    }
    for (const l of by.values()) {
      const n = l.length / 7, p = new Float32Array(n * 3), d = new Float32Array(n * 4);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 0; k < n; k++) {
        for (let q = 0; q < 3; q++) p[k * 3 + q] = l[k * 7 + q];
        for (let q = 0; q < 4; q++) d[k * 4 + q] = l[k * 7 + 3 + q];
        x0 = Math.min(x0, p[k * 3]), x1 = Math.max(x1, p[k * 3]), z0 = Math.min(z0, p[k * 3 + 2]), z1 = Math.max(z1, p[k * 3 + 2]);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('aD', new THREE.BufferAttribute(d, 4));
      const m = new THREE.Points(g, this.dotMat);
      m.renderOrder = 5;
      this.dots.push(this.put(m, (x0 + x1) / 2, 40, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + 200, n));
      this.stats.dots += n;
      yield;
    }
  }

  /** Build everything now (pictures and checks). */
  finish(x: number, z: number) {
    this.grown = [];
    for (let k = 0; k < 4000 && (this.job || this.grown[0] !== Math.floor(x / CELL)); k++) this.step(200, x, z);
    return this.stats;
  }

  /** Draw the picture for this frame's camera (called with the camera lifted by the land). */
  draw(camera: THREE.PerspectiveCamera, w: number, h: number, air: FarAir, leaf: number, turn = 0) {
    FAR_U.uFarOn.value = 0;
    if (!this.on || !this.land.length || !air.lut) return;
    const r = this.renderer, u = this.u, cam = this.cam;
    if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    camera.updateMatrixWorld();
    cam.matrixWorld.copy(camera.matrixWorld);
    cam.matrixWorldInverse.copy(camera.matrixWorld).invert();
    // The frame's own projection, from just short of its far plane to the horizon.
    const near = camera.far * 0.995, e = cam.projectionMatrix.copy(camera.projectionMatrix).elements;
    e[10] = -(FAR + near) / (FAR - near);
    e[14] = (-2 * FAR * near) / (FAR - near);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.pm);
    const p = (u.uCam.value as THREE.Vector3).setFromMatrixPosition(cam.matrixWorld);
    u.tLut.value = air.lut;
    u.uFarD.value = camera.far;
    u.uDen.value = air.density;
    u.uFall.value = air.falloff;
    u.uFogScale.value = air.fogScale;
    (u.uGlow.value as THREE.Color).copy(air.glow);
    u.uPx.value = 2 / (e[5] * h);
    u.uLeaf.value = leaf;
    u.uTurn.value = turn;
    u.uT.value = (performance.now() / 9000) % 1;
    u.uRes.value = Math.max(1, h / 1080);
    const sun = this.env.sun, hemi = this.env.hemi;
    (u.uSunD.value as THREE.Vector3).copy(sun.position).sub(sun.target.position).normalize();
    (u.uSunC.value as THREE.Color).copy(sun.color).multiplyScalar(sun.intensity);
    (u.uHemi.value as THREE.Color).copy(hemi.color).multiplyScalar(hemi.intensity * 0.3183);
    let drawn = 0, tris = 0;
    const show = (t: Tile, many: (d: number) => number) => {
      this.sph.center.set(t.x, t.y, t.z);
      this.sph.radius = t.r;
      const v = (t.mesh.visible = this.frustum.intersectsSphere(this.sph));
      if (!v) return;
      drawn++;
      if (!t.n) tris += t.mesh.geometry.index!.count / 3;
      else if ((t.mesh as THREE.Mesh).isMesh) tris += 10 * ((t.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.max(1, Math.round(t.n * many(Math.hypot(t.x - p.x, t.z - p.z)))));
    };
    const L = Q.farView > 1 ? 1.6 : 1, share = (d: number) => Math.min(1, Math.max(0.14, Math.pow((2600 * L) / d, 0.9)));
    for (const t of this.land) show(t, share);
    for (const t of this.real.values()) show(t, share);
    for (const t of this.made.values()) if (t) show(t, share);
    for (const t of this.dots) this.env.night.value > 0.02 ? show(t, share) : (t.mesh.visible = false);
    this.stats.drawn = drawn;
    this.stats.tris = tris;
    const target = r.getRenderTarget(), shadow = r.shadowMap.autoUpdate, need = r.shadowMap.needsUpdate, col = r.getClearColor(this.cc), al = r.getClearAlpha();
    r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false;
    r.setClearColor(0x000000, 0);
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(this.scene, cam);
    r.setRenderTarget(target);
    r.setClearColor(col, al);
    r.shadowMap.autoUpdate = shadow;
    r.shadowMap.needsUpdate = need;
    FAR_U.tFar.value = this.rt.texture;
    FAR_U.uFarOn.value = 1;
  }
  private cc = new THREE.Color();
}
