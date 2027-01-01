// The sky's clouds as a high-dynamic-range panorama (quality field `skyHdr`, 높음·최상), painted by the
// game itself: a photographed HDRI has one sun, one weather and one hour, and here all three move.
//
// Before, every pixel of sky worked out four flat layers of noise every frame, and the light of the
// surroundings (render/environment.ts) did so again for itself. Now a panorama of the upper half of the
// sky (W x H, half float) holds what the clouds give (rgb) and what they let through (a). It is painted
// a tile a frame, so that a whole sky costs about what one layer of noise did, and that pays for real
// volume: the low cumulus is marched through a slab of 3D noise, with the sun marched through it from
// every step, a flat dark base, bulging lit heads and bright rims. Cirrus, the mid sheet and the towers on the horizon
// are render/clouds.ts's as before. Two finished skies are always at hand and one fades into the other
// while the third is painted, so nothing jumps.
//
// The sky dome, the fog's colours, the light on every surface and the reflections all read this one
// picture, so a bank of cloud is in the river and on the car bonnets too.
import { packed } from '../net';
import * as THREE from 'three';
import { Q } from '../settings';
import { SKYCOLOR_HEAD, SKYCOLOR_LIN } from './skycolor';

export const PANO_ON = Q.skyHdr > 0 && Q.shader >= 2;
const [W, H] = Q.skyHdr >= 2 ? [3072, 640] : [1536, 320];
/** Tiles across and down: one a frame. */
const TX = 12, TY = 5;
const NOISE = 48;
/** Steps through the slab at most (a tile a frame, so they are cheap). */
const STEPS = Q.skyHdr >= 2 ? 96 : 64;

/** Elevation over the height of the picture: finer towards the horizon, where one looks. */
const UV_DIR = /* glsl */ `
vec3 kPanoDir(vec2 uv) {
  float el = 1.5707963 * uv.y * (0.35 + 0.65 * uv.y);
  float az = (uv.x - 0.5) * 6.2831853;
  return vec3(cos(el) * cos(az), sin(el), cos(el) * sin(az));
}
`;

/** For the shaders that show it: `texColor` gets the clouds over it. */
export const PANO_HEAD = /* glsl */ `
uniform sampler2D tPanoA;
uniform sampler2D tPanoB;
uniform float uPanoMix;
vec4 kPano(vec3 d) {
  float e = asin(clamp(d.y, 0.0, 1.0)) / 1.5707963;
  float v = (sqrt(0.1225 + 2.6 * e) - 0.35) / 1.3;
  vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, clamp(v, ${(0.5 / H).toFixed(6)}, ${(1 - 0.5 / H).toFixed(6)}));
  return mix(textureLod(tPanoA, uv, 0.0), textureLod(tPanoB, uv, 0.0), uPanoMix);
}
`;
export const PANO_BODY = /* glsl */ `
if (direction.y > 0.0) {
  // fine wisps under the panorama's own pixel: the edge of a cloud frays instead of blurring
  vec3 kD = direction;
  vec2 kq = direction.xz / (direction.y + 0.12) * 26.0;
  kD.xz += vec2(noise(kq), noise(kq + 37.0)) * 0.0022;
  vec4 kP = kPano(normalize(kD));
  texColor = texColor * kP.a + kP.rgb;
}
`;

/** Cumulus with volume, in place of the flat layer: a slab over a round earth, in cloud-base heights. */
const VOLUME = /* glsl */ `
if (uCloud.x > 0.0) {
  const float RE = 4800.0;           // the earth, for a base at 1.3 km
  const float THICK = 0.95;          // the tallest heads, over the base
  float hb = 1.0, ht = 1.0 + THICK, Ry = RE * direction.y;
  float t0 = (2.0 * RE * hb + hb * hb) / (Ry + sqrt(Ry * Ry + 2.0 * RE * hb + hb * hb));
  float t1 = (2.0 * RE * ht + ht * ht) / (Ry + sqrt(Ry * Ry + 2.0 * RE * ht + ht * ht));
  t1 = min(t1, t0 + 9.0);
  float n = floor(mix(${(Q.skyHdr >= 2 ? 64 : 44).toFixed(1)}, ${STEPS.toFixed(1)}, clamp((t1 - t0) / 6.0, 0.0, 1.0)));
  float dt = (t1 - t0) / n;
  float t = t0 + dt * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  // (a sun on the horizon lights the heaps from the side and, through the gap under them, from below)
  vec3 L = normalize(vec3(vSunDirection.x, max(vSunDirection.y, mix(0.06, mix(-0.05, 0.02, smoothstep(-0.05, 0.02, vSunDirection.y)), uSkyOwn)), vSunDirection.z));
  float T = 1.0;
  vec3 S = vec3(0.0);
  float shade = smoothstep(0.75, 1.15, uCloud.y); // (under a closed sheet no sun)
  float fwd = 0.72 + 0.5 * kSilver;
  for (int i = 0; i < ${STEPS}; i++) {
    if (float(i) >= n || T < 0.015) break;
    vec3 P = direction * t;
    P.y += dot(P.xz, P.xz) / (2.0 * RE);
    float d = kCumulus(P, true);
    if (d > 0.004) {
      float tau = 0.0;
      for (int j = 0; j < 5; j++) tau += kCumulus(P + L * (j == 0 ? 0.03 : j == 1 ? 0.08 : j == 2 ? 0.17 : j == 3 ? 0.34 : 0.66), j < 2) * (j == 0 ? 0.045 : j == 1 ? 0.07 : j == 2 ? 0.13 : j == 3 ? 0.25 : 0.36);
      tau *= 17.0 * uCloudK.x;
      // light that is scattered many times goes deeper than Beer's law lets it: three orders of it
      float sun = 0.62 * exp(-tau) + 0.3 * exp(-tau * 0.3) + 0.13 * exp(-tau * 0.07);
#ifdef KTA_SKY_OWN
      // (a low sun gilds the edges and leaves the bodies slate)
      sun = mix(sun, 0.8 * exp(-tau * 0.9) + 0.12 * exp(-tau * 0.25), kLow);
#endif
      float up = clamp((P.y - 1.0) / THICK, 0.0, 1.0);
      vec3 amb = kAmb * mix(0.62 - 0.3 * uCloudK.y, 1.12, smoothstep(0.0, 0.55, up)) * (1.0 - 0.25 * shade);
      vec3 c = (amb + kSun * sun * fwd * 1.12 * (1.0 - shade)) * kDay + kGlow * (0.9 - 0.5 * up);
      float a = 1.0 - exp(-d * dt * 26.0 * uCloudK.x);
      S += T * a * c;
      T *= 1.0 - a;
    }
    t += dt;
  }
  float a = min((1.0 - T) * 1.03, 1.0) * kHz; // (what the last step left open would let the sun's disc shine through a thick cloud)
  vec3 col = S / max(1.0 - T, 1e-4);
  kPaint
}
`;
const VOLUME_HEAD = /* glsl */ `
uniform highp sampler3D tPuff;
uniform vec2 uCloudAt; // where the eye stands over the ground, in cloud-base heights: the clouds stay over their streets
float kCumulus(vec3 P, bool fine) {
  float h = (P.y - 1.0) / 0.95;
  if (h <= 0.0 || h >= 1.0) return 0.0;
  // the plan of the clouds: the flat layer's own heaps and banks, so the weather's cover means the same
  vec2 p = (P.xz + uCloudAt) * 1.35 + uWind * time;
  float ev = time * 0.0035;
  float f = noise(p * 0.8 + ev * 0.6) * 1.25 + 0.42 * noise(KROT * p * 1.9 + 4.0);
  float banks = noise(p * 0.22 + 31.0) * 0.5 + 0.5;
  float plan = f * 0.5 + 0.44 - (1.0 - uCloud.x * (0.35 + 1.3 * banks));
  if (plan <= 0.0) return 0.0;
  // a heap: as high as its middle is thick, flat below
  // (the root makes shoulders and round heads of it: straight up from the plan they were tents)
  float body = sqrt(min(plan * 2.4, 1.0)) - 0.12 - h * h * 0.62 - h * 0.3;
  if (body <= 0.0) return 0.0;
  vec3 q = (P + vec3(uCloudAt.x, 0.0, uCloudAt.y)) * vec3(1.0, 1.25, 1.0) + vec3(uWind.x, 0.0, uWind.y) * time * 0.74;
  float puff = textureLod(tPuff, q * 1.15, 0.0).r;
  float e = (1.0 - puff) * (0.36 + 0.3 * h);
  if (fine) e += (1.0 - textureLod(tPuff, q * 4.3 + 0.37, 0.0).r) * 0.17;
  return smoothstep(0.0, 0.3, body - e) * smoothstep(0.0, 0.06, h);
}
`;

/** The numbers below worked out ahead (80 ms at the start): `node tools/checks/puffs.mjs` writes the file, and says if it is not these. */
let puffFile: Uint8Array<ArrayBuffer> | null = null;
export const loadPuffs = () => fetch(packed('data/puffs.bin')).then(async (r) => void (r.ok && (puffFile = new Uint8Array(await r.arrayBuffer())))).catch(() => undefined);

/** Round puffs at three sizes in one another (inverted cellular noise), the same on opposite faces. */
export function* puffs(): Generator<void, THREE.Data3DTexture> {
  const n = NOISE, data = puffFile?.length === n * n * n ? puffFile : new Uint8Array(n * n * n);
  let seed = 20261230;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const cells = [4, 8, 16].map((c) => ({ c, p: Float32Array.from({ length: c * c * c * 3 }, rnd) }));
  const near = (o: { c: number; p: Float32Array }, x: number, y: number, z: number) => {
    const c = o.c, fx = x * c, fy = y * c, fz = z * c, ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
    let m = 9;
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const a = (((iz + k + c) % c) * c + ((iy + j + c) % c)) * c + ((ix + i + c) % c);
      const dx = ix + i + o.p[a * 3] - fx, dy = iy + j + o.p[a * 3 + 1] - fy, dz = iz + k + o.p[a * 3 + 2] - fz;
      m = Math.min(m, dx * dx + dy * dy + dz * dz);
    }
    return Math.max(0, 1 - Math.sqrt(m));
  };
  if (data !== puffFile) for (let z = 0, q = 0; z < n; z++) {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, q++) {
      const u = (x + 0.5) / n, v = (y + 0.5) / n, w = (z + 0.5) / n;
      data[q] = Math.min(255, (near(cells[0], u, v, w) * 0.6 + near(cells[1], u, v, w) * 0.27 + near(cells[2], u, v, w) * 0.13) * 1.45 * 255);
    }
    yield;
  }
  const t = new THREE.Data3DTexture(data, n, n, n);
  t.format = THREE.RedFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

export class SkyPano {
  /** For the shaders that show it. Until the first sky is done there are no clouds in it. */
  readonly u = { tPanoA: { value: null as THREE.Texture | null }, tPanoB: { value: null as THREE.Texture | null }, uPanoMix: { value: 0 } };
  /** At least one whole sky is painted. */
  ready = false;
  readonly stats = { skies: 0, tile: 0, mb: +((W * H * 8 * 3) / 1048576).toFixed(1) };
  private rt: THREE.WebGLRenderTarget[];
  private mat: THREE.ShaderMaterial;
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private keys: string[];
  private making: Generator<void, THREE.Data3DTexture> | null = puffs();
  /** Which target is painted now, and how many tiles of it are done. */
  private at = 0;
  private tile = 0;

  /** `base`: three.js' sky shader; `head`, `body`: the clouds' (render/clouds.ts); `night`: the night's uniforms. */
  constructor(private renderer: THREE.WebGLRenderer, private from: Record<string, THREE.IUniform>, base: { vertexShader: string; fragmentShader: string }, head: string, body: string, night: string) {
    this.rt = [0, 1, 2].map(() => {
      const t = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
      t.texture.wrapS = THREE.RepeatWrapping;
      t.scissorTest = true;
      return t;
    });
    const uniforms: Record<string, THREE.IUniform> = { tPuff: { value: null } };
    this.keys = Object.keys(from);
    for (const k of this.keys) uniforms[k] = { value: from[k].value?.clone && !from[k].value.isTexture ? from[k].value.clone() : from[k].value };
    // The layers painted as light given and light let through, in place of over a colour.
    const paint = (k: string, a: string) => `{ float kA = (${a}) * (${k}); kC = mix(kC, col, kA); kT *= 1.0 - kA; }`;
    const at = body.indexOf('  // cumulus\n');
    if (at < 0) throw new Error('clouds: no cumulus block');
    const flat = body.slice(0, at).replace(/texColor = mix\(texColor, mix\(texColor, col, (.+?)\), ([^,]+?)\);/g, (_, k, a) => paint(k, a));
    const f = base.fragmentShader, lin = f.indexOf('// nightsky');
    if (lin < 0 || flat.includes('texColor')) throw new Error('sky shader changed');
    this.mat = new THREE.ShaderMaterial({
      name: 'KtaSkyPano', uniforms, depthTest: false, depthWrite: false,
      vertexShader: base.vertexShader.replace('varying vec3 vWorldPosition;', 'varying vec3 vWorldPosition;\nvarying vec2 vUvL;').replace('gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );', 'vUvL = uv;\ngl_Position = vec4( position.xy, 0.0, 1.0 );').replace(/gl_Position\.z = gl_Position\.w;.*/, ''),
      fragmentShader:
        f.slice(0, lin).replace('varying vec3 vWorldPosition;', 'varying vec3 vWorldPosition;\nvarying vec2 vUvL;').replace('uniform float time;', `uniform float time;\n${night}`).replace('void main() {', `#define KTA_SKY_OWN\nuniform vec4 uTrail;\n${SKYCOLOR_HEAD}\n${head}\n${VOLUME_HEAD}\n${UV_DIR}\nvoid main() {`).replace('vec3 direction = normalize( vWorldPosition - cameraPosition );', 'vec3 direction = kPanoDir(vUvL);') +
        `${SKYCOLOR_LIN}\nvec3 kC = vec3(0.0); float kT = 1.0;\n${flat}${VOLUME.replace('kPaint', paint('kAir', 'a'))}}\ngl_FragColor = vec4(kC, kT);\n}`,
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    q.frustumCulled = false;
    this.scene.add(q);
    this.u.tPanoA.value = this.rt[1].texture;
    this.u.tPanoB.value = this.rt[2].texture;
  }

  /** Each frame, after the sky's uniforms are set. `now`: a whole sky at once (the start, a jump in the weather). */
  update(now: boolean) {
    if (this.making) {
      let r = this.making.next();
      while (now && !r.done) r = this.making.next();
      if (!r.done) return;
      this.mat.uniforms.tPuff.value = r.value;
      this.making = null;
      this.tile = 0;
    }
    if (now) this.tile = 0;
    if (this.tile === 0) {
      // (one sky is painted for one moment)
      for (const k of this.keys) {
        const a = this.mat.uniforms[k], v = this.from[k].value;
        if (v?.copy && a.value?.copy && !v.isTexture) a.value.copy(v);
        else a.value = v;
      }
    }
    const r = this.renderer, t = this.rt[this.at], prev = r.getRenderTarget();
    const w = W / TX, h = H / TY;
    if (now) t.scissor.set(0, 0, W, H);
    else t.scissor.set((this.tile % TX) * w, Math.floor(this.tile / TX) * h, w, h);
    const auto = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(t);
    r.render(this.scene, this.cam);
    r.setRenderTarget(prev);
    r.autoClear = auto;
    this.tile = now ? TX * TY : this.tile + 1;
    if (this.tile >= TX * TY) {
      // what was fading in is there; the new one fades in while the oldest is painted over
      const b = this.at, a = now || !this.ready ? b : (b + 2) % 3;
      this.u.tPanoA.value = this.rt[a].texture;
      this.u.tPanoB.value = this.rt[b].texture;
      this.at = (b + 1) % 3;
      this.tile = 0;
      this.ready = true;
      this.stats.skies++;
    }
    this.stats.tile = this.tile;
    this.u.uPanoMix.value = this.tile / (TX * TY);
  }

  /** The bake's program, for compiling ahead. */
  get mesh() {
    return this.scene;
  }
}
