// Motion blur that grows with speed (높음·최상, quality field `motionBlur`): the street streams past
// in a fast car, and nothing at all happens on foot.
//
//  - First a half-size picture of the motion: where each point stood on the screen a frame ago, from
//    the depth and the last view (the player's own vehicle with its own motion, so it stays sharp),
//    scaled from the frame's length to a shutter time, so 30 and 144 frames a second blur alike.
//  - Then TAPS samples along that line. A sample counts only if it lies as far off as the pixel or
//    further, or streams by itself: the sharp car does not smear into the road behind it.
//
// The amount follows the camera's speed over the ground (RAMP, m/s). A turn of the head on foot, a
// cut, a train's inside (carried history) and the photo cameras blur nothing, and at 0 both passes are
// skipped, so walking costs what it did.
import * as THREE from 'three';
import { Q } from '../settings';

export const BLUR_ON = Q.motionBlur > 0;
/** Camera speed (m/s) at which the blur begins and is full: 29 and 94 km/h. */
const RAMP = [8, 26];
/** Exposure (s) at full strength: about a 180 degree shutter at 48 frames a second. */
const SHUTTER = 1 / 96;
/** Longest streak, as a share of the picture's height. */
const LONGEST = 0.05;
const TAPS = Q.id === 'ultra' ? 14 : 9;

/** xy: motion over the shutter (uv), z: view depth (m), w: 1 on the player's vehicle. */
const velFs = /* glsl */ `
uniform sampler2D tDepth;
uniform mat4 uProjInv;
uniform mat4 uViewInv;
uniform mat4 uPrevVP;
uniform mat4 uCurVP;
uniform mat4 uMovInv;
uniform vec3 uMovHalf;
uniform float uMovOn;
uniform float uK;
uniform float uAspect;
varying vec2 vUv;
void main() {
  float d = textureLod(tDepth, vUv, 0.0).x;
  vec4 v = uProjInv * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  v /= v.w;
  bool sky = d >= 0.99999;
  vec4 w = sky ? vec4(mat3(uViewInv) * v.xyz, 0.0) : uViewInv * vec4(v.xyz, 1.0);
  float own = 0.0;
  if (!sky && uMovOn > 0.5) {
    vec3 l = (uMovInv * w).xyz;
    if (abs(l.x) < uMovHalf.x && abs(l.z) < uMovHalf.z && l.y > 0.12 && l.y < uMovHalf.y) own = 1.0;
  }
  vec4 a = uCurVP * w, b = uPrevVP * w;
  vec2 m = own > 0.5 || b.w <= 0.01 ? vec2(0.0) : (a.xy / a.w - b.xy / b.w) * 0.5 * uK;
  float len = length(m * vec2(uAspect, 1.0));
  m *= min(1.0, ${LONGEST.toFixed(3)} / max(len, 1e-5));
  gl_FragColor = vec4(m, sky ? 1e4 : -v.z, own);
}`;

const blurFs = /* glsl */ `
uniform sampler2D tSrc;
uniform sampler2D tVel;
uniform vec2 uSize;
uniform float uNoise;
varying vec2 vUv;
void main() {
  vec4 c = textureLod(tSrc, vUv, 0.0);
  vec4 v = textureLod(tVel, vUv, 0.0);
  float px = length(v.xy * uSize);
  if (v.w > 0.01 || px < 0.75) { gl_FragColor = c; return; }
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uNoise * 0.618034) - 0.5;
  vec3 s = c.rgb;
  float n = 1.0;
  for (int i = 0; i < ${TAPS}; i++) {
    float t = (float(i) + 0.5 + j) / ${TAPS.toFixed(1)} - 0.5;
    vec2 uv = vUv + v.xy * t;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) continue;
    vec4 q = textureLod(tVel, uv, 0.0);
    // (behind this point, or in front but streaming far enough to cover it)
    float behind = smoothstep(0.75, 0.95, q.z / max(v.z, 0.1));
    float covers = smoothstep(0.5, 1.0, length(q.xy * uSize) / max(abs(t) * px, 1.0));
    float w = (1.0 - q.w) * max(behind, covers);
    s += textureLod(tSrc, uv, 0.0).rgb * w;
    n += w;
  }
  gl_FragColor = vec4(s / n, c.a);
}`;

/** What a frame's blur needs of the post chain. */
export interface BlurView {
  cam: THREE.PerspectiveCamera;
  depth: THREE.Texture;
  /** This frame's and the last one's view-projection, without the anti-aliasing's jitter. */
  vp: THREE.Matrix4;
  prevVP: THREE.Matrix4;
  mover: { on: boolean; m: THREE.Matrix4; half: THREE.Vector3 };
  frame: number;
}

export class MotionBlur {
  readonly velMat: THREE.ShaderMaterial;
  readonly mat: THREE.ShaderMaterial;
  private vel: THREE.WebGLRenderTarget | null = null;
  private at = new THREE.Vector3(NaN, 0, 0);
  private speed = 0;
  private lastT = 0;
  /** This frame's strength, 0..1 (0: nothing is drawn). */
  amount = 0;
  private perFrame = 0;
  /** Debug and pictures: the length of a frame (s) in place of the clock's, and the ease skipped. */
  fixedDt = 0;

  constructor(vertexShader: string) {
    const plain = { vertexShader, depthTest: false, depthWrite: false };
    this.velMat = new THREE.ShaderMaterial({
      ...plain, fragmentShader: velFs,
      uniforms: {
        tDepth: { value: null }, uProjInv: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() }, uCurVP: { value: new THREE.Matrix4() },
        uMovInv: { value: new THREE.Matrix4() }, uMovHalf: { value: new THREE.Vector3() }, uMovOn: { value: 0 }, uK: { value: 0 }, uAspect: { value: 1 },
      },
    });
    this.mat = new THREE.ShaderMaterial({ ...plain, fragmentShader: blurFs, uniforms: { tSrc: { value: null }, tVel: { value: null }, uSize: { value: new THREE.Vector2() }, uNoise: { value: 0 } } });
  }

  setSize(w: number, h: number) {
    this.vel?.dispose();
    this.vel = new THREE.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  }

  /** Before the passes: how fast the camera goes. `cut`: the view jumped or is carried. */
  begin(cam: THREE.Camera, cut: boolean) {
    const now = performance.now() / 1000, dt = this.fixedDt || Math.min(0.25, Math.max(1 / 480, now - this.lastT));
    this.lastT = now;
    const e = cam.matrixWorld.elements, d = Math.hypot(e[12] - this.at.x, e[13] - this.at.y, e[14] - this.at.z);
    this.at.set(e[12], e[13], e[14]);
    if (cut || !(d < 6)) {
      this.speed = this.amount = 0;
      return false;
    }
    // (eased: one late frame must not flash a streak)
    this.speed += (d / dt - this.speed) * (this.fixedDt ? 1 : 1 - Math.exp(-dt * 6));
    this.amount = THREE.MathUtils.smoothstep(this.speed, RAMP[0], RAMP[1]) * Q.motionBlur;
    this.perFrame = (this.amount * SHUTTER) / dt;
    return this.amount > 0.01;
  }

  /** Draws `src` blurred into `out` (null: the screen). */
  draw(pass: (m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget | null) => void, src: THREE.WebGLRenderTarget, out: THREE.WebGLRenderTarget | null, v: BlurView) {
    const u = this.velMat.uniforms, b = this.mat.uniforms;
    u.tDepth.value = v.depth;
    u.uProjInv.value.copy(v.cam.projectionMatrixInverse);
    u.uViewInv.value.copy(v.cam.matrixWorld);
    u.uCurVP.value.copy(v.vp);
    u.uPrevVP.value.copy(v.prevVP);
    u.uMovOn.value = v.mover.on ? 1 : 0;
    if (v.mover.on) u.uMovInv.value.copy(v.mover.m).invert();
    u.uMovHalf.value.copy(v.mover.half);
    u.uK.value = this.perFrame;
    u.uAspect.value = src.width / src.height;
    pass(this.velMat, this.vel);
    b.tSrc.value = src.texture;
    b.tVel.value = this.vel!.texture;
    b.uSize.value.set(src.width, src.height);
    b.uNoise.value = v.frame % 64;
    pass(this.mat, out);
  }
}
