// Tracks in lying snow: a print for every step of the protagonist and the passers-by round him, left
// and right, and an unbroken line for every wheel (the user, December 2026: "눈와도 자국이 안남음").
//
// Seen in photographs (docs/implementation-plan.md (140)): 2-4 cm of snow on a Seoul pavement is trodden
// through to the pavers in every print, wet and dark in the middle, with a low rim round it and a faint
// scuff behind the heel; a bicycle leaves one soft grey ribbon; on the carriageway the wheels keep two dark
// lanes open with grey-brown slush between; on hills it is packed to grey ice. In deep snow a print
// stays white and only its shadow shows.
//
// Two small maps lie flat over the ground and wrap round as the player moves (a torus: nothing is copied,
// only the strip that comes into reach is wiped, out of sight): NEAR, about 2.5 cm a texel for 25 m
// round, holds the prints themselves; FAR, 20 cm for 100 m round, how much of the snow is gone,
// so a track does not end where the near map does. R: how deep it is pressed, G: how dirty. Marks
// are drawn into them as instanced quads (one draw call a map, only in frames that make marks), kept by
// a MAX blend; what falls afterwards fills them a step at a time. What was trodden before the player came
// is drawn by the ground shader itself (kTrod): the same shape of print, thicker where people walk.
import * as THREE from 'three';
import { SURFACE } from './surface';
import { Q } from '../settings';
import { CAR_HALF } from './traffic';
import { snowTop } from './topsnow';

const NEAR = Q.shader >= 3 ? { n: 2048, m: 51.2 } : Q.shader >= 2 ? { n: 1024, m: 38.4 } : { n: 512, m: 25.6 };
const FAR = { n: Q.shader >= 2 ? 1024 : 512, m: 204.8 };

/** Shared by the ground's programs. uTrack: centre x, z, 1 / near metres, 1 / far metres. uTrod: how trodden (0..1), the height the marks lie at, 1 when there are marks, 0. */
export const TRACKS = {
  tTrackN: { value: null as THREE.Texture | null },
  tTrackF: { value: null as THREE.Texture | null },
  uTrack: { value: new THREE.Vector4(0, 0, 1 / NEAR.m, 1 / FAR.m) },
  uTrod: { value: new THREE.Vector4(0, 0, 0, 0) },
};

/** After kN and kH2. */
export const TRACKS_LIB = /* glsl */ `
uniform sampler2D tTrackN;
uniform sampler2D tTrackF;
uniform vec4 uTrack;
uniform vec4 uTrod;
// A sole seen from above, q in metres, toe at +y: 0 outside, 1 inside, a soft edge 3 cm wide.
float kSole(vec2 q) {
  float fore = length((q - vec2(0.0, 0.055)) / vec2(0.052, 0.095)) - 1.0;
  float heel = length((q + vec2(0.0, 0.092)) / vec2(0.038, 0.05)) - 1.0;
  float d = min(fore * 0.06, heel * 0.042);
  d = min(d, max(abs(q.x) - 0.03, abs(q.y + 0.03) - 0.06));
  return 1.0 - smoothstep(-0.012, 0.022, d);
}
// Prints from before: q in metres, x along the way people walk; k how many (0..1).
float kTrod(vec2 q, float k) {
  float r = 0.0;
  for (int i = 0; i < 3; i++) {
    vec2 p = q + float(i) * vec2(0.31, 0.17);
    p = i == 1 ? vec2(p.x * 0.98 - p.y * 0.19, p.x * 0.19 + p.y * 0.98) : p;
    vec2 g = vec2(0.62, 0.4), c = floor(p / g);
    float h = kH2(c + float(i) * 17.3), h2 = fract(h * 57.31), h3 = fract(h * 91.7);
    if (h > k) continue;
    vec2 f = p - (c + 0.5) * g - (vec2(h2, h3) - 0.5) * vec2(0.26, 0.2);
    float a = (h3 - 0.5) * 0.9, s = sin(a), o = cos(a);
    f = vec2(o * f.x - s * f.y, s * f.x + o * f.y) * (h2 > 0.5 ? 1.0 : -1.0);
    r = max(r, kSole(vec2(f.y, f.x)) * (0.62 + 0.38 * h2));
  }
  return r;
}
`;

/**
 * In the ground's fragment shader once snowC is known (render/world.ts SURFACE_WEATHER): opens the
 * snow where it is trodden. trodQ: metres along and across the way people walk; trodK: 1 pavement, 0 none;
 * laneT: the wheel lanes of a carriageway (0..1).
 */
export const TRACKS_BODY = /* glsl */ `
{
  float px = max(length(dFdx(vGP.xz)), length(dFdy(vGP.xz)));
  vec2 td = abs(vGP.xz - uTrack.xy);
  float reach = max(td.x, td.y);
  float here = uTrod.z * step(abs(vGP.y - uTrod.y), 2.5);
  vec2 tn = texture(tTrackN, vGP.xz * uTrack.z).rg * here * (1.0 - smoothstep(0.42, 0.49, reach * uTrack.z));
  vec2 tf = texture(tTrackF, vGP.xz * uTrack.w).rg * here * (1.0 - smoothstep(0.42, 0.49, reach * uTrack.w)) * smoothstep(0.38, 0.47, reach * uTrack.z);
  // (where many walk: ribbons along the way, wandering)
  float way = trodK > 0.0 ? smoothstep(0.38, 0.72, kN(vec2(trodQ.x * 0.09, trodQ.y * 0.55) + 5.3) * 0.75 + kN(trodQ * 0.5) * 0.25) : 0.0;
  float busy = uTrod.x * trodK * (0.5 + 0.5 * way);
  float far = smoothstep(0.03, 0.12, px);
  float old = busy > 0.02 ? mix(far < 1.0 ? kTrod(trodQ, busy * 0.85) : 0.0, busy * 0.42, far) : 0.0;
  // (trodden to slush where the ribbons are busiest)
  float slush = smoothstep(0.62, 0.95, busy + 0.35 * (kN(vGP.xz * 3.1) - 0.5) + 0.2 * (kN(vGP.xz * 11.0) - 0.5));
  float grit = kN(vGP.xz * 23.0), lump = kN(vGP.xz * 7.7);
  float lane = laneT * (0.25 + 0.95 * smoothstep(0.1, 0.65, 0.65 * kN(vec2(trodQ.x * 0.33, trodQ.y * 1.3)) + 0.35 * kN(trodQ * vec2(2.1, 5.0))));
  float press = max(max(tn.r, tf.r), max(old, max(slush * 0.75, lane)));
  float dirt = max(max(tn.g, tf.g), max(old * 0.35, max(slush * 0.8, lane)));
  float thin = 1.0 - smoothstep(0.9, 1.45, uSnow);
  // pressed through to the ground: in thin snow nearly all of a print, in deep snow the odd patch
  float bare = smoothstep(mix(0.72, 0.3, thin), mix(1.15, 0.72, thin), press * (0.72 + 0.5 * lump));
  float was = snowC;
  // (snow that people have been over is no longer blue-white)
  diffuseColor.rgb *= 1.0 - snowC * (0.05 + 0.16 * busy * (0.5 + 0.5 * lump)) * vec3(0.9, 0.95, 1.0);
  // (packed snow is grey and dense, what wheels threw up brown-grey and granular)
  vec3 trodCol = mix(vec3(0.62, 0.64, 0.68), vec3(0.4, 0.385, 0.37) * (0.75 + 0.5 * grit), dirt);
  diffuseColor.rgb = mix(diffuseColor.rgb, trodCol, was * smoothstep(0.12, 0.7, press) * mix(0.55, 0.9, dirt));
  diffuseColor.rgb = mix(diffuseColor.rgb, bareGround * 0.45, was * bare * mix(0.75, 0.96, thin));
  snowC = was * (1.0 - bare);
  trackWet = was * bare;
  // the print's own relief: down in the middle, a low rim where the snow gave way (the soft edge of the mark)
  float dep = 0.034 * min(uSnow, 1.4) * was;
  trackH = dep * (0.32 * smoothstep(0.0, 0.1, press) * (1.0 - smoothstep(0.14, 0.32, press)) - smoothstep(0.16, 0.75, press) * (0.8 + 0.4 * lump)) + dep * 0.12 * (lump + 0.6 * grit) * max(dirt, 0.25)
    // (the snow's own surface: drifted a little, and crumbs that people kick about)
    + was * (0.03 * kN(vGP.xz * 1.7 + 4.0) + 0.008 * kN(vGP.xz * 11.0) + 0.0035 * kN(vGP.xz * 34.0) + 0.006 * smoothstep(0.78, 0.92, kN(vGP.xz * 19.0 + 7.0)) * busy);
  trackH *= 1.0 - smoothstep(0.04, 0.14, px);
}
`;

/** After the ground's normal is made: leans it by the relief of the tracks (three's bump mapping, on our height). */
export const TRACKS_NORMAL = /* glsl */ `
if (uSnow > 0.0) {
  vec3 kSx = dFdx(-vViewPosition), kSy = dFdy(-vViewPosition);
  vec3 kR1 = cross(kSy, normal), kR2 = cross(normal, kSx);
  float kDet = dot(kSx, kR1);
  vec3 kG = sign(kDet) * (dFdx(trackH) * kR1 + dFdy(trackH) * kR2);
  if (abs(kDet) > 1e-12) normal = normalize(abs(kDet) * normal - kG);
}
`;

const FOOT = 0, TYRE = 1, WIPE = 2;
const CAP = 1024;

const VERT = /* glsl */ `
attribute vec4 aA;
attribute vec4 aB;
varying vec2 vQ;
varying vec4 vB;
varying vec2 vM;
void main() {
  vQ = position.xy;
  vB = aB;
  vM = aB.xy;
  vec2 q = position.xy * aB.xy;
  gl_Position = vec4(aA.xy + vec2(q.x * aA.z + q.y * aA.w, -q.x * aA.w + q.y * aA.z), 0.0, 1.0);
}`;
const FRAG = /* glsl */ `
varying vec2 vQ;
varying vec4 vB;
varying vec2 vM;
uniform float uM;
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  float kind = floor(vB.w), seed = fract(vB.w) * 40.0;
  vec2 m = vQ * vM * 0.5 * uM; // metres from the middle
  if (kind > 1.5) { gl_FragColor = vec4(0.0); return; }
  if (kind > 0.5) {
    float half_ = vM.x * 0.5 * uM - 0.03;
    float e = 1.0 - smoothstep(half_ - 0.02, half_ + 0.03, abs(m.x) + 0.02 * (n2(m * 14.0 + seed) - 0.5));
    // (the ribs of the tread: two shallow lines along it)
    float rib = 0.86 + 0.14 * smoothstep(0.1, 0.3, abs(fract(m.x / max(half_, 0.03) * 1.5) - 0.5) * 2.0);
    gl_FragColor = vec4(e * vB.z * rib, e * 0.75, 0.0, 1.0);
    return;
  }
  // A foot (in the far map only its share of the texel): the sole is in the front 0.3 m of the quad, the scuff behind it.
  vec2 q = vec2(m.x, m.y - 0.09) + 0.018 * (vec2(n2(m * 26.0 + seed), n2(m * 26.0 + seed + 9.0)) - 0.5);
  float fore = length((q - vec2(0.0, 0.055)) / vec2(0.052, 0.095)) - 1.0;
  float heel = length((q + vec2(0.0, 0.092)) / vec2(0.038, 0.05)) - 1.0;
  float d = min(min(fore * 0.06, heel * 0.042), max(abs(q.x) - 0.03, abs(q.y + 0.03) - 0.06));
  float sole = 1.0 - smoothstep(-0.012, 0.022, d);
  float tail = smoothstep(-0.27, -0.1, q.y) * step(q.y, -0.08) * (1.0 - smoothstep(0.012, 0.05, abs(q.x))) * 0.42 * step(0.45, fract(seed * 3.7)) * (0.6 + 0.6 * n2(q * vec2(60.0, 12.0) + seed));
  gl_FragColor = vec4(max(sole, tail) * vB.z, max(sole * 0.4, tail * 0.3), 0.0, 1.0);
}`;

class Map2 {
  readonly rt: THREE.WebGLRenderTarget;
  readonly scene = new THREE.Scene();
  private marks: THREE.Mesh;
  private wipes: THREE.Mesh;
  private fillQ: THREE.Mesh;
  private a = [new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4), new THREE.InstancedBufferAttribute(new Float32Array(64 * 4), 4)];
  private b = [new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4), new THREE.InstancedBufferAttribute(new Float32Array(64 * 4), 4)];
  private n = [0, 0];
  private cx = NaN;
  private cz = NaN;
  private fillK = { value: 0 };
  /** Cells the window moves in (m). */
  private readonly cell: number;
  /** There may be marks in it. */
  used = false;
  private blank = true;

  constructor(readonly size: number, readonly m: number) {
    this.cell = m / 32;
    this.rt = new THREE.WebGLRenderTarget(size, size, {
      format: THREE.RGFormat, type: THREE.UnsignedByteType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: Q.shader >= 2 ? 8 : 2,
    });
    const quad = (i: number) => {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      this.a[i].setUsage(THREE.DynamicDrawUsage);
      this.b[i].setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('aA', this.a[i]);
      g.setAttribute('aB', this.b[i]);
      g.instanceCount = 0;
      return g;
    };
    const base = { vertexShader: VERT, fragmentShader: FRAG, uniforms: { uM: { value: m } }, depthTest: false, depthWrite: false, side: THREE.DoubleSide };
    this.marks = new THREE.Mesh(quad(0), new THREE.ShaderMaterial({ ...base, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
    this.wipes = new THREE.Mesh(quad(1), new THREE.ShaderMaterial({ ...base, blending: THREE.NoBlending }));
    this.fillQ = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform float uK; void main() { gl_FragColor = vec4(uK, uK, 0.0, 0.0); }',
      uniforms: { uK: this.fillK }, depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    }));
    this.wipes.renderOrder = 0;
    this.fillQ.renderOrder = 1;
    this.marks.renderOrder = 2;
    for (const o of [this.wipes, this.fillQ, this.marks]) {
      o.frustumCulled = false;
      o.matrixAutoUpdate = false;
      this.scene.add(o);
    }
    this.scene.matrixAutoUpdate = false;
  }

  private put(i: number, x: number, z: number, yaw: number, hw: number, hl: number, depth: number, kind: number) {
    const m = this.m, u = x / m, v = z / m, fu = u - Math.floor(u), fv = v - Math.floor(v), r = (hw + hl) / m;
    const s = Math.sin(yaw), c = Math.cos(yaw), cap = i ? 64 : CAP;
    // (a mark over the seam of the torus is drawn on both sides of it)
    for (let ox = fu < r ? 1 : 0; ox >= (fu > 1 - r ? -1 : 0); ox--)
      for (let oz = fv < r ? 1 : 0; oz >= (fv > 1 - r ? -1 : 0); oz--) {
        if (this.n[i] >= cap) return;
        const k = this.n[i]++ * 4, A = this.a[i].array as Float32Array, B = this.b[i].array as Float32Array;
        A[k] = (fu + ox) * 2 - 1;
        A[k + 1] = (fv + oz) * 2 - 1;
        A[k + 2] = c;
        A[k + 3] = s;
        B[k] = (hw * 2) / m;
        B[k + 1] = (hl * 2) / m;
        B[k + 2] = depth;
        B[k + 3] = kind;
      }
  }

  mark(x: number, z: number, yaw: number, hw: number, hl: number, depth: number, kind: number) {
    this.put(0, x, z, yaw, hw, hl, depth, kind);
    this.used = true;
  }

  /** The window follows (x, z): what comes into it is wiped. */
  follow(x: number, z: number) {
    const c = this.cell, nx = Math.round(x / c) * c, nz = Math.round(z / c) * c, h = this.m / 2;
    if (nx === this.cx && nz === this.cz) return;
    const dx = nx - this.cx, dz = nz - this.cz;
    if (!(Math.abs(dx) < h && Math.abs(dz) < h)) this.clear();
    else if (this.used) {
      if (dx) this.put(1, (dx > 0 ? this.cx + h : this.cx - h) + dx / 2, nz, 0, Math.abs(dx) / 2, h, 0, WIPE);
      if (dz) this.put(1, nx, (dz > 0 ? this.cz + h : this.cz - h) + dz / 2, 0, h, Math.abs(dz) / 2, 0, WIPE);
    }
    this.cx = nx;
    this.cz = nz;
  }

  clear() {
    this.blank = this.blank || this.used;
    this.used = false;
    this.n[0] = this.n[1] = 0;
  }

  /** New snow fills everything by `k` (of 1). */
  flush(r: THREE.WebGLRenderer, cam: THREE.Camera, k: number) {
    if (!this.n[0] && !this.n[1] && !(k > 0 && this.used) && !this.blank) return;
    this.fillK.value = k;
    this.fillQ.visible = k > 0;
    for (const [i, o] of [this.marks, this.wipes].entries()) {
      const n = this.n[i];
      (o.geometry as THREE.InstancedBufferGeometry).instanceCount = n;
      o.visible = n > 0;
      if (!n) continue;
      for (const at of [this.a[i], this.b[i]]) {
        at.clearUpdateRanges();
        at.addUpdateRange(0, n * 4);
        at.needsUpdate = true;
      }
    }
    r.setRenderTarget(this.rt);
    if (this.blank) r.clear(true, false, false);
    this.blank = false;
    r.render(this.scene, cam);
    this.n[0] = this.n[1] = 0;
  }
}

interface Car { t: number; x: number; y?: number; z: number; yaw: number }

export class SnowTracks {
  private near = new Map2(NEAR.n, NEAR.m);
  private far = new Map2(FAR.n, FAR.m);
  private cam = new THREE.Camera();
  private was = new WeakMap<Car, { x: number; z: number; yaw: number }>();
  private stepOf: Int32Array;
  private heroPh = 0;
  private lastSnow = 0;
  private fill = 0;
  private hue = new THREE.Color();
  /** Marks made so far (debug). */
  made = 0;

  constructor(private renderer: THREE.WebGLRenderer, people: number) {
    this.stepOf = new Int32Array(people).fill(-1);
    TRACKS.tTrackN.value = this.near.rt.texture;
    TRACKS.tTrackF.value = this.far.rt.texture;
  }

  private foot(x: number, z: number, yaw: number, left: boolean, d: number) {
    // (the foot comes down ahead of the body and a hand's breadth to its side, turned out a little)
    const s = Math.sin(yaw), c = Math.cos(yaw), o = left ? 0.085 : -0.085, seed = Math.random() * 0.98;
    const fx = x + s * 0.24 + c * o, fz = z + c * 0.24 - s * o, turn = yaw + (left ? 0.12 : -0.12);
    this.made++;
    if (d < NEAR.m * 0.5) this.near.mark(fx, fz, turn, 0.1, 0.3, 0.86 + 0.14 * Math.random(), FOOT + seed);
    this.far.mark(fx, fz, turn, 0.13, 0.2, 0.42, TYRE + seed);
  }

  private wheels(c: Car, px: number, pz: number) {
    const p = this.was.get(c);
    if (!p) return void this.was.set(c, { x: c.x, z: c.z, yaw: c.yaw });
    const dx = c.x - p.x, dz = c.z - p.z, d2 = dx * dx + dz * dz;
    if (d2 < 0.0225) return;
    if (d2 < 36) {
      const [hw, hl] = CAR_HALF[c.t] ?? CAR_HALF[0], two = c.t >= 10, big = hl > 3.4, w = two ? 0.045 : big ? 0.24 : 0.105, sides = two ? [0] : [hw - w - 0.05, -(hw - w - 0.05)];
      const d = Math.max(Math.abs(c.x - px), Math.abs(c.z - pz)), near = d < NEAR.m * 0.5 + 4;
      for (const ax of [hl * 0.6, -hl * 0.58])
        for (const o of sides) {
          const at = (q: { x: number; z: number; yaw: number }): [number, number] => {
            const s = Math.sin(q.yaw), k = Math.cos(q.yaw);
            return [q.x + s * ax + k * o, q.z + k * ax - s * o];
          };
          const [x0, z0] = at(p), [x1, z1] = at(c), lx = x1 - x0, lz = z1 - z0, len = Math.hypot(lx, lz);
          if (len < 0.02) continue;
          const yaw = Math.atan2(lx, lz), seed = Math.random() * 0.98;
          this.made++;
          if (near) this.near.mark((x0 + x1) / 2, (z0 + z1) / 2, yaw, w + 0.03, len / 2 + 0.03, two ? 0.8 : 1, TYRE + seed);
          this.far.mark((x0 + x1) / 2, (z0 + z1) / 2, yaw, Math.max(w, 0.1) + 0.03, len / 2 + 0.06, two ? 0.5 : 0.95, TYRE + seed);
        }
    }
    p.x = c.x;
    p.z = c.z;
    p.yaw = c.yaw;
  }

  /**
   * Once a frame, before the picture. `on`: the player is out under the sky; `snow`: centimetres lying;
   * `crowd`: 4 numbers each (x, z, heading, metres walked), `feet` their heights; `hero`: his gait (null: not walking).
   */
  update(on: boolean, snow: number, x: number, y: number, z: number, crowd: Float32Array, feet: Float32Array, active: number, cars: readonly Iterable<Car>[], hero: { yaw: number; phase: number; v: number } | null) {
    const tr = TRACKS.uTrod.value;
    // How trodden it was before he came: a fresh fall is walked in at once on a street like these, and a
    // heavy one covers it again.
    const fresh = snow - this.lastSnow;
    if (snow < 0.05) {
      if (this.near.used || this.far.used) this.near.clear(), this.far.clear();
      tr.x = tr.z = 0;
      this.fill = 0;
      this.lastSnow = snow;
      if (SURFACE.uSnow.value <= 0) return;
    } else {
      if (tr.x === 0 || fresh > 1.5) tr.x = 0.8;
      else tr.x = THREE.MathUtils.clamp(tr.x + (0.9 - tr.x) * 0.0004 - Math.max(0, fresh) * 0.22, 0.35, 0.9);
      // (3 cm of new snow close a print)
      if (fresh > 0 && fresh < 1.5) this.fill += fresh / 3;
      this.lastSnow = snow;
    }
    if (!on || snow < 0.05) return;
    TRACKS.uTrack.value.x = x;
    TRACKS.uTrack.value.y = z;
    tr.y = y;
    tr.z = 1;
    this.near.follow(x, z);
    this.far.follow(x, z);
    const R = FAR.m * 0.46;
    for (const list of cars)
      for (const c of list) {
        if (Math.abs(c.x - x) > R || Math.abs(c.z - z) > R || Math.abs((c.y ?? 0) - y) > 2.5) continue;
        this.wheels(c, x, z);
      }
    const n = Math.min(active, crowd.length >> 2, this.stepOf.length);
    for (let i = 0; i < n; i++) {
      const o = i * 4, cx = crowd[o], cz = crowd[o + 1], d = Math.max(Math.abs(cx - x), Math.abs(cz - z));
      if (!(d < R)) continue;
      const step = Math.floor(crowd[o + 3] / 0.66);
      if (step === this.stepOf[i]) continue;
      const first = this.stepOf[i] < 0 || Math.abs(step - this.stepOf[i]) > 3;
      this.stepOf[i] = step;
      if (!first && Math.abs(feet[i] - y) < 2.5) this.foot(cx, cz, crowd[o + 2], (step & 1) === 0, d);
    }
    if (hero) {
      const ph = hero.phase;
      const mid = this.heroPh < 0.5 && ph >= 0.5, end = ph < this.heroPh;
      if ((mid || end) && hero.v > 0.3) this.foot(x, z, hero.yaw, end, 0);
      this.heroPh = ph;
    }
    const k = this.fill >= 0.016 ? Math.floor(this.fill * 255) / 255 : 0;
    this.fill -= k;
    const r = this.renderer, rt = r.getRenderTarget(), ac = r.autoClear, ca = r.getClearAlpha();
    r.getClearColor(this.hue);
    r.setClearColor(0x000000, 0);
    r.autoClear = false;
    this.near.flush(r, this.cam, k);
    this.far.flush(r, this.cam, k);
    r.setRenderTarget(rt);
    r.setClearColor(this.hue, ca);
    r.autoClear = ac;
  }
}

const OVER = /* glsl */ `
uniform vec4 uSo;
float soH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float soN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(soH(i), soH(i + vec2(1.0, 0.0)), f.x), mix(soH(i + vec2(0.0, 1.0)), soH(i + vec2(1.0, 1.0)), f.x), f.y); }
`;

/**
 * Markings that lie on the ground as a layer of their own (tactile blocks, crossings, lane lines): the snow of
 * the ground under them covers them (the same noise as render/world.ts SURFACE_WEATHER), and a print or a wheel opens it.
 */
export function snowOver<T extends THREE.MeshStandardMaterial>(m: T, road: boolean): T {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    s.uniforms.soSnow = SURFACE.uSnow;
    s.uniforms.soRoad = SURFACE.uSnowRoad;
    s.uniforms.soN0 = TRACKS.tTrackN;
    s.uniforms.soF0 = TRACKS.tTrackF;
    s.uniforms.soT = TRACKS.uTrack;
    s.uniforms.soK = TRACKS.uTrod;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float soSnow, soRoad;\nuniform sampler2D soN0, soF0;\nuniform vec4 soT, soK;${OVER.replace('uniform vec4 uSo;', '')}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
if (soSnow > 0.0) {
  vec2 p = ((vec4(-vViewPosition, 0.0) * viewMatrix).xyz + cameraPosition).xz;
  float k = ${road ? 'soRoad' : '1.0'};
  float c = min(soSnow * 2.0, 1.0) * smoothstep(0.8 - 0.5 * soSnow, 1.0 - 0.5 * soSnow, (soN(p * 0.35) * 0.5 + soN(p * 1.9) * 0.32 + soN(p * 7.3) * 0.18) * k + 0.2 * k);
  vec2 d = abs(p - soT.xy);
  float far = max(d.x, d.y);
  float t = mix(texture2D(soN0, p * soT.z).r * (1.0 - smoothstep(0.42, 0.49, far * soT.z)), texture2D(soF0, p * soT.w).r * (1.0 - smoothstep(0.42, 0.49, far * soT.w)), smoothstep(0.38, 0.47, far * soT.z)) * soK.z;
  c *= 1.0 - smoothstep(0.35, 0.75, t * (0.72 + 0.5 * soN(p * 7.7))) * (1.0 - 0.8 * smoothstep(0.9, 1.45, soSnow));
  ${m.transparent ? 'diffuseColor.a *= 1.0 - c;' : 'if (c > 0.5) discard;\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.86, 0.9), c);'}
}`);
  };
  m.customProgramCacheKey = () => `${key}-snow${road ? 1 : 0}`;
  return m;
}

/**
 * A floor that is not the ground shader's (a square's paving, a palace court, the steps before a hall, a square's
 * lawn): the snow of `snowTop` with everything that is trodden into it, as the pavements have it. `trod`:
 * how much is walked there (1 a pavement, 0 nobody but those one sees).
 */
export function snowFloor<T extends THREE.MeshStandardMaterial>(m: T, trod = 0.6): T {
  if (Q.shader < 1) return snowTop(m);
  if (m.userData.ktaSnowTop) return m;
  // (the lawns' own snow, render/seasonveg.ts, is not used together with this one)
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey(), k = trod.toFixed(2);
  const own = (g: string) => g.replace(/\bkN\b/g, 'ktsN').replace(/\bkH2\b/g, 'ktsH').replace(/\bkSole\b/g, 'ktfSole').replace(/\bkTrod\b/g, 'ktfTrod');
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    Object.assign(s.uniforms, TRACKS, { ktfSnow: SURFACE.uSnow });
    s.fragmentShader = s.fragmentShader
      .replace('#include <emissivemap_pars_fragment>', `#include <emissivemap_pars_fragment>\nuniform float ktfSnow;\n${own(TRACKS_LIB)}`)
      .replace('#include <emissivemap_fragment>', `vec3 bareGround = diffuseColor.rgb;
#include <emissivemap_fragment>
if (ktfSnow > 0.0) {
  float uSnow = ktfSnow, snowC = ktsM, trackWet = 0.0, trackH = 0.0, trodK = ${k}, laneT = 0.0;
  vec3 vGP = (vec4(-vViewPosition, 0.0) * viewMatrix).xyz + cameraPosition;
  vec2 trodQ = vec2(vGP.z * 0.96 + vGP.x * 0.28, vGP.x * 0.96 - vGP.z * 0.28); // (courts and squares are crossed from south to north)
${own(TRACKS_BODY)}
${TRACKS_NORMAL}
  roughnessFactor = mix(roughnessFactor, 0.34, trackWet * 0.7);
}`);
  };
  m.customProgramCacheKey = () => `${key}-floor${k}`;
  return snowTop(m);
}
