// People: Microsoft Rocketbox avatars (MIT) rendered with GPU skinning from
// baked animation textures.
//
// Bodies, texture atlases and motion clips (walks and runs: people/gait.mjs) come from
// tools/asset-pipeline/people/build_people.mjs. At load time each clip frame
// is turned into 20 bone matrices (forward kinematics from the variant's rest
// joints) and stored in a float texture: one row per frame, three texels
// (matrix rows) per bone. Every person is an instance; the vertex shader
// fetches the two frames it needs and blends them, so each variant/LOD is one
// draw call. Atlases: colour (sRGB, hair alpha) and normal (RG) + specular (B).

import * as THREE from 'three';
import { Q } from '../settings';
import { skinLight, SSS_ON } from './subsurface';
import { blobTexture } from './traffic';
import { ktx2Loader } from './ktx2';
import { fetchBinz, packed } from '../net';
import { crowdWeights, pickDecade, DECADES, type Decade } from '../sim/regions';
import { styleFits, visitorShare } from '../sim/regions';
import { buildOf, reshape } from './bodyshape';
import { ACT, ACT_CLIP, ACT_PROP, RIDER_LIT, RIDER_LOOK, type Prop } from './acts';
import type { Kick, RagRest, RagView } from '../play/ragdoll';

/** Clip names: idle, run, walk0..walkN. */
export type Clip = string;

interface VariantInfo {
  verts: number;
  sex: 'm' | 'f';
  /** Age / build: adult, young, old, heavy, child. */
  style?: string;
  /** 'ea' East Asian (the default crowd), 'other' (kept for foreign-visitor districts). */
  eth?: string;
  pivots: number[];
  /** Per bone: rest start and end points (6 numbers), giving each bone's direction. */
  defs?: number[];
  pos: number;
  nrm: number;
  uv: number;
  skin: number;
  weight: number;
  /** Its build is done (render/bodyshape.ts). */
  built?: boolean;
  lods: { count: number; idx: number }[];
  colour: string;
  normal: string;
  /** Half-size pair to start with (the protagonist). */
  colourLo?: string;
  normalLo?: string;
}
interface Header {
  bones: string[];
  parents: number[];
  fps: number;
  anim: string;
  /** 'i16': root offset in 1/8192 m, quaternions x 32767 (older files: float32). */
  animFormat?: string;
  variants: Record<string, VariantInfo>;
  clips: Record<Clip, { frames: number; fps?: number; variants: Record<string, { data: number; speed: number }> }>;
}

/** Animation texture rows kept free for ragdolls per body (more are added 8 at a time when needed). */
const RAG_ROWS = 8;

/**
 * A geometry on the same vertex data as `g`: the attribute objects themselves, so one copy in
 * memory and one buffer on the GPU however many LODs and layers draw the body (a clone per LOD
 * and per layer was about 30 MB of copies). Each takes its own index and per-instance attributes.
 * None of these is ever disposed (that would drop the buffers the others draw from).
 */
function sharing(g: THREE.BufferGeometry) {
  const o = new THREE.BufferGeometry();
  for (const name of Object.keys(g.attributes)) o.setAttribute(name, g.getAttribute(name));
  o.setIndex(g.getIndex());
  if (g.boundingSphere) o.boundingSphere = g.boundingSphere.clone();
  return o;
}

/** Per-variant GPU data: geometry per LOD, textures, animation texture, clip offsets. */
export class HumanKind {
  readonly lods: THREE.BufferGeometry[] = [];
  anim: THREE.DataTexture;
  /** The animation texture as a uniform shared by every material of this body (swapped by addClips). */
  readonly animU: { value: THREE.DataTexture | null } = { value: null };
  private parents: number[];
  private piv: number[];
  readonly clipRow: Record<Clip, number> = {};
  readonly clipFrames: Record<Clip, number> = {};
  /** Length of one loop of each clip (s). */
  readonly clipSecs: Record<Clip, number> = {};
  /** Natural travel speed (m/s) and stride length (m per cycle) of each clip. */
  readonly speed: Record<Clip, number> = {};
  readonly stride: Record<Clip, number> = {};
  readonly walks: Clip[];
  readonly sex: 'm' | 'f';
  readonly style: string;
  readonly eth: string;
  /** Rest position of the neck joint (head turns pivot here). */
  readonly neckPivot: THREE.Vector3;
  /** Bones per animation frame (three texels each). */
  readonly nb: number;
  /**
   * Where a hand holds things, in the rest pose: per hand (left, right) the wrist bone, the grip
   * point (palm, a little along the fingers), the fingers' and the palm's directions. The phone
   * clips (tools/asset-pipeline/humans/motion.mjs designedPhone) place the hands by the same points.
   */
  readonly hold: { bone: number; grip: THREE.Vector3; fingers: THREE.Vector3; palm: THREE.Vector3 }[] = [];
  /** Between the eyes, in the rest pose, and the head bone. */
  readonly eye: { bone: number; p: THREE.Vector3 };

  /** False until the real textures are in (crowd textures stream in after the first frames). */
  ready = true;
  private texListeners: (() => void)[] = [];

  constructor(h: Header, bin: ArrayBuffer, anim: ArrayBuffer, readonly variant: string, public colour: THREE.Texture, public normal: THREE.Texture) {
    const v = h.variants[variant];
    this.sex = v.sex;
    this.style = v.style ?? 'adult';
    this.eth = v.eth ?? 'ea';
    const nv = v.verts;
    // The crowd's bodies brought in to the build of people here (render/bodyshape.ts), once each.
    const pos = new Float32Array(bin, v.pos, nv * 3), build = buildOf(variant, v.sex, this.style);
    if (build && !v.built) {
      v.built = true;
      reshape(build, pos, new Uint8Array(bin, v.skin, nv * 4), new Uint8Array(bin, v.weight, nv * 4), v.pivots, v.defs);
    }
    const g0 = new THREE.BufferGeometry();
    g0.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g0.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, v.nrm, nv * 4), 4, true));
    g0.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, v.uv, nv * 2), 2, true));
    g0.setAttribute('aBones', new THREE.BufferAttribute(new Uint8Array(bin, v.skin, nv * 4), 4, false));
    g0.setAttribute('aWeights', new THREE.BufferAttribute(new Uint8Array(bin, v.weight, nv * 4), 4, true));
    for (const l of v.lods) {
      const g = sharing(g0);
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, l.idx, l.count), 1));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.2);
      this.lods.push(g);
    }
    const nb = h.bones.length;
    this.nb = nb;
    // Bone end points (rest): the ragdoll's head, hand and toe points (play/ragdoll.ts).
    this.ends = new Float32Array(nb * 3);
    for (let b = 0; b < nb; b++) {
      const kid = h.parents.indexOf(b);
      for (let c = 0; c < 3; c++) this.ends[b * 3 + c] = v.defs ? v.defs[b * 6 + 3 + c] : kid >= 0 ? v.pivots[kid * 3 + c] : v.pivots[b * 3 + c] + (c === 1 ? 0.1 : 0);
    }
    const ni = h.bones.indexOf('neck');
    this.neckPivot = new THREE.Vector3(v.pivots[ni * 3], v.pivots[ni * 3 + 1], v.pivots[ni * 3 + 2]);
    const pv = (b: number) => new THREE.Vector3(v.pivots[b * 3], v.pivots[b * 3 + 1], v.pivots[b * 3 + 2]);
    for (const [name, side] of [['wrist.L', 1], ['wrist.R', -1]] as const) {
      const b = h.bones.indexOf(name);
      const d = v.defs;
      const fingers = d ? new THREE.Vector3(d[b * 6 + 3] - d[b * 6], d[b * 6 + 4] - d[b * 6 + 1], d[b * 6 + 5] - d[b * 6 + 2]).normalize() : new THREE.Vector3(side * 0.3, -0.9, 0.3).normalize();
      // Hands hang at rest with the palms to the thighs and the thumbs forward.
      const thumb = new THREE.Vector3(-side * 0.45, 0.15, 0.88).normalize();
      thumb.addScaledVector(fingers, -thumb.dot(fingers)).normalize();
      const palm = new THREE.Vector3().crossVectors(fingers, thumb).normalize().multiplyScalar(side);
      this.hold.push({ bone: b, grip: pv(b).addScaledVector(fingers, 0.07).addScaledVector(palm, 0.02), fingers, palm });
    }
    const hi = h.bones.indexOf('head');
    this.eye = { bone: hi, p: pv(hi).add(new THREE.Vector3(0, 0.077, 0.095)) };
    this.parents = h.parents;
    this.piv = v.pivots;
    const clips = Object.keys(h.clips) as Clip[];
    this.walks = clips.filter((c) => c.startsWith('walk'));
    const rows = clips.reduce((s, c) => s + h.clips[c].frames, 0);
    // A few rows past the clips are kept for ragdolls (their own bone matrices; see ragAlloc).
    const tex = new Float32Array((rows + RAG_ROWS) * nb * 3 * 4);
    this.bake(h.clips, h.animFormat, h.fps, anim, clips, 0, tex);
    for (let r = rows + RAG_ROWS - 1; r >= rows; r--) this.ragFree.push(r);
    this.anim = this.animTex(tex, rows + RAG_ROWS);
  }

  /** Rest bone end points (model space, x, y, z per bone). */
  readonly ends: Float32Array;
  /** Rest joints (model space, x, y, z per bone). */
  get pivots(): ArrayLike<number> {
    return this.piv;
  }
  /** Animation texture rows free for ragdolls. */
  private ragFree: number[] = [];
  /** The animation texture last uploaded (only then can a ragdoll row go up on its own). */
  private animUp: THREE.Texture | null = null;

  private animTex(data: Float32Array, rows: number) {
    const t = new THREE.DataTexture(data, this.nb * 3, rows, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    t.onUpdate = () => {
      this.animUp = t;
    };
    this.animU.value = t;
    return t;
  }

  /** A row of the animation texture for one ragdoll's bone matrices (the texture grows when they run out). */
  ragAlloc(): number {
    if (!this.ragFree.length) {
      const old = this.anim.image.data as Float32Array;
      const rows0 = this.anim.image.height;
      const tex = new Float32Array((rows0 + RAG_ROWS) * this.nb * 12);
      tex.set(old);
      for (let r = rows0 + RAG_ROWS - 1; r >= rows0; r--) this.ragFree.push(r);
      const prev = this.anim;
      this.anim = this.animTex(tex, rows0 + RAG_ROWS);
      prev.dispose();
    }
    return this.ragFree.pop()!;
  }

  ragRelease(row: number) {
    if (!this.ragFree.includes(row)) this.ragFree.push(row);
  }

  /** Write one ragdoll's bone matrices (12 floats a bone, as baked) into its row; only that row is uploaded. */
  ragWrite(row: number, bones: Float32Array) {
    const n = this.nb * 12, at = row * n;
    const data = this.anim.image.data as Float32Array;
    data.set(bones.length > n ? bones.subarray(0, n) : bones, at);
    if (this.animUp === this.anim) this.anim.addUpdateRange(at, n);
    this.anim.needsUpdate = true;
  }

  private mixA = new Float32Array(12);
  /**
   * Several clip poses blended into one row of their own (`row` from ragAlloc): `parts` holds
   * [row A, row B, blend, weight] each, weights adding up to 1. The shader mixes two rows only, so
   * between two gaits it could not also blend between their frames (they moved in 1/30 s steps)
   * and a limb bent far differently in the two came out short; here bones stay rigid and joints joined.
   */
  mixRow(row: number, parts: readonly (readonly number[])[], out: Float32Array) {
    const nb = this.nb, data = this.anim.image.data as Float32Array, m = this.mixA, piv = this.piv;
    for (let b = 0; b < nb; b++) {
      m.fill(0);
      for (const [ra, rb, f, w] of parts) {
        const ia = (ra * nb + b) * 12, ib = (rb * nb + b) * 12, wa = w * (1 - f), wb = w * f;
        for (let i = 0; i < 12; i++) m[i] += data[ia + i] * wa + data[ib + i] * wb;
      }
      const rx = piv[b * 3], ry = piv[b * 3 + 1], rz = piv[b * 3 + 2], p = this.parents[b], o = b * 12;
      // Where the joint is: on the parent bone (the root's own blend for the root).
      const s = p < 0 ? m : out, so = p < 0 ? 0 : p * 12;
      const jx = s[so] * rx + s[so + 1] * ry + s[so + 2] * rz + s[so + 3];
      const jy = s[so + 4] * rx + s[so + 5] * ry + s[so + 6] * rz + s[so + 7];
      const jz = s[so + 8] * rx + s[so + 9] * ry + s[so + 10] * rz + s[so + 11];
      // The columns made square again (y, the length of most limbs, first).
      let [xx, yx, zx] = [m[0], m[4], m[8]], [xy, yy, zy] = [m[1], m[5], m[9]];
      let l = Math.hypot(xy, yy, zy) || 1;
      (xy /= l), (yy /= l), (zy /= l);
      const d = xx * xy + yx * yy + zx * zy;
      (xx -= d * xy), (yx -= d * yy), (zx -= d * zy);
      l = Math.hypot(xx, yx, zx) || 1;
      (xx /= l), (yx /= l), (zx /= l);
      const xz = yx * zy - zx * yy, yz = zx * xy - xx * zy, zz = xx * yy - yx * xy;
      out[o] = xx; out[o + 1] = xy; out[o + 2] = xz; out[o + 3] = jx - (xx * rx + xy * ry + xz * rz);
      out[o + 4] = yx; out[o + 5] = yy; out[o + 6] = yz; out[o + 7] = jy - (yx * rx + yy * ry + yz * rz);
      out[o + 8] = zx; out[o + 9] = zy; out[o + 10] = zz; out[o + 11] = jz - (zx * rx + zy * ry + zz * rz);
    }
    this.ragWrite(row, out);
  }

  /** The gaits a body has, slowest first after `walk`: [clip, its own speed]. */
  gaits(walk: Clip): [Clip, number][] {
    return [walk, 'jog', 'run', 'sprint'].filter((c) => this.clipFrames[c]).map((c) => [c, this.speed[c]]);
  }

  /** Bake clips (frames of root offset + bone quaternions) into bone matrices from texture row `row0`. */
  private bake(all: Header['clips'], fmt: string | undefined, fps0: number, anim: ArrayBuffer, clips: Clip[], row0: number, tex: Float32Array) {
    const nb = this.nb, piv = this.piv, parents = this.parents, variant = this.variant;
    const W: THREE.Matrix4[] = new Array(nb);
    const P: THREE.Vector3[] = new Array(nb);
    const q = new THREE.Quaternion();
    let row = row0;
    for (const c of clips) {
      const cl = all[c];
      const cv = cl.variants[variant];
      if (!cv) continue;
      this.clipRow[c] = row;
      this.clipFrames[c] = cl.frames;
      this.clipSecs[c] = cl.frames / (cl.fps ?? fps0);
      this.speed[c] = cv.speed;
      this.stride[c] = Math.max(0.1, cv.speed * this.clipSecs[c]);
      const n = cl.frames * (3 + nb * 4);
      let data: Float32Array;
      if (fmt === 'i16') {
        const raw = new Int16Array(anim, cv.data, n);
        data = new Float32Array(n);
        for (let i = 0; i < n; i++) data[i] = raw[i] / (i % (3 + nb * 4) < 3 ? 8192 : 32767);
      } else data = new Float32Array(anim, cv.data, n);
      for (let f = 0; f < cl.frames; f++, row++) {
        const o = f * (3 + nb * 4);
        for (let b = 0; b < nb; b++) {
          q.set(data[o + 3 + b * 4], data[o + 4 + b * 4], data[o + 5 + b * 4], data[o + 6 + b * 4]);
          W[b] = new THREE.Matrix4().makeRotationFromQuaternion(q);
          const p = parents[b];
          const rest = new THREE.Vector3(piv[b * 3], piv[b * 3 + 1], piv[b * 3 + 2]);
          if (p < 0) P[b] = rest.clone().add(new THREE.Vector3(data[o], data[o + 1], data[o + 2]));
          else P[b] = rest.clone().sub(new THREE.Vector3(piv[p * 3], piv[p * 3 + 1], piv[p * 3 + 2])).applyMatrix4(W[p]).add(P[p]);
          // M = [W | P - W * rest]
          const t = rest.clone().applyMatrix4(W[b]);
          const e = W[b].elements; // column-major
          const k = (row * nb * 3 + b * 3) * 4;
          tex.set([e[0], e[4], e[8], P[b].x - t.x], k);
          tex.set([e[1], e[5], e[9], P[b].y - t.y], k + 4);
          tex.set([e[2], e[6], e[10], P[b].z - t.z], k + 8);
        }
      }
    }
    return row;
  }

  /**
   * More clips after the start (people_more.json): appended to the animation texture, which is
   * swapped for a taller one (every material of this body reads it through animU).
   */
  addClips(more: { animFormat?: string; clips: Header['clips'] }, anim: ArrayBuffer) {
    const names = (Object.keys(more.clips) as Clip[]).filter((c) => more.clips[c].variants[this.variant] && this.clipFrames[c] === undefined);
    if (!names.length) return;
    const old = this.anim.image.data as Float32Array;
    const rows0 = this.anim.image.height;
    const rows = rows0 + names.reduce((s, c) => s + more.clips[c].frames, 0);
    const tex = new Float32Array(rows * this.nb * 3 * 4);
    tex.set(old);
    this.bake(more.clips, more.animFormat, 10, anim, names, rows0, tex);
    const prev = this.anim;
    this.anim = this.animTex(tex, rows);
    prev.dispose();
  }

  /** Bone `b`'s joint in the rest pose (model space). */
  pivot(b: number): THREE.Vector3 {
    return new THREE.Vector3(this.piv[b * 3], this.piv[b * 3 + 1], this.piv[b * 3 + 2]);
  }

  onTextures(fn: () => void) {
    this.texListeners.push(fn);
  }

  setTextures(colour: THREE.Texture, normal: THREE.Texture) {
    this.colour = colour;
    this.normal = normal;
    this.ready = true;
    for (const fn of this.texListeners) fn();
  }
}

export const SKIN_VS_PARS = /* glsl */ `
uniform sampler2D uAnim;
attribute vec4 aBones;
attribute vec4 aWeights;
attribute vec4 aAnimI;   // frame A row, frame B row, blend, brightness
attribute vec2 aLook;    // head yaw, pitch relative to the body (radians)
uniform vec3 uNeckPivot;
// 1 for the crowd (the protagonist 0).
uniform float uYouth;
varying float vShade;
varying float vSaloon;
uniform float uSaloon;
varying float vGrey;
varying float vVest;
varying vec3 vRest;
#ifdef KTA_SSS
varying float vSkinK;
#endif
varying float vHair;
varying float vFace;
mat4 kBone(float row, float bone) {
  ivec2 c = ivec2(int(bone) * 3, int(row));
  vec4 r0 = texelFetch(uAnim, c, 0);
  vec4 r1 = texelFetch(uAnim, c + ivec2(1, 0), 0);
  vec4 r2 = texelFetch(uAnim, c + ivec2(2, 0), 0);
  return mat4(vec4(r0.x, r1.x, r2.x, 0.0), vec4(r0.y, r1.y, r2.y, 0.0), vec4(r0.z, r1.z, r2.z, 0.0), vec4(r0.w, r1.w, r2.w, 1.0));
}
mat4 kBlend(float bone) { return (1.0 - aAnimI.z) * kBone(aAnimI.x, bone) + aAnimI.z * kBone(aAnimI.y, bone); }
#ifdef KTA_UPPER
// The protagonist using something in his hands over any gait: the upper body (spineMid up to the
// hands) from a second clip pair, re-seated on the gait's lower spine.
attribute vec4 aUpI;     // rows A, B, blend, weight
// Clothes (render/garment/*): per vertex, how deep it lies under each of the body's eight
// wardrobe slots (> 0 covered; x 10 m), and per person which slots are worn, the colourway of
// each (4 bits a slot) and whether they are drawn far off (colour only, no cloth meshes).
attribute vec4 aCov;
attribute vec4 aCov2;
attribute vec4 aWear;    // slot mask, picks of slots 0-3, picks of slots 4-7, far
varying float vHide;
float kBit(float m, float i) { return mod(floor(m / exp2(i) + 0.001), 2.0); }
float kCov(int i) { return i < 4 ? aCov[i] : aCov2[i - 4]; }
// Deepest cover by a worn slot above \`slot\` (the body is -1: under everything).
float kHideAbove(float slot) {
  float h = -1.0;
  if (aWear.x < 0.5) return h;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    if (fi > slot && kBit(aWear.x, fi) > 0.5) h = max(h, kCov(i));
  }
  return h;
}
float kPick(float slot) { return mod(floor((slot < 3.5 ? aWear.y : aWear.z) / exp2(4.0 * mod(slot, 4.0)) + 0.001), 16.0); }
// Bare skin where the model's own trousers would show under shorts (> 0), and the far colours.
attribute float aBare;
varying float vBare;
// uYouth: crowd bare skin is gated per person by wear bits 8 (legs) and 9 (arms).
varying vec3 vWearCol;
float kPuff;
uniform sampler2D uWearPal;
mat4 kBlendU(float bone) { return (1.0 - aUpI.z) * kBone(aUpI.x, bone) + aUpI.z * kBone(aUpI.y, bone); }
mat4 kRe;
mat4 kPose(float bone) {
  mat4 m = kBlend(bone);
  if (aUpI.w > 0.001 && bone > 1.5 && bone < 13.5) m = (1.0 - aUpI.w) * m + aUpI.w * (kRe * kBlendU(bone));
  return m;
}
#else
mat4 kPose(float bone) { return kBlend(bone); }
#endif
// Rotation about a point: yaw about Y, then pitch about X (positive = look down).
mat4 kTurn(vec3 p, float yaw, float pitch) {
  float cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch);
  mat4 R = mat4(vec4(cy, 0.0, -sy, 0.0), vec4(0.0, 1.0, 0.0, 0.0), vec4(sy, 0.0, cy, 0.0), vec4(0.0, 0.0, 0.0, 1.0))
         * mat4(vec4(1.0, 0.0, 0.0, 0.0), vec4(0.0, cp, sp, 0.0), vec4(0.0, -sp, cp, 0.0), vec4(0.0, 0.0, 0.0, 1.0));
  mat4 T = mat4(1.0);
  T[3] = vec4(p, 1.0);
  mat4 Ti = mat4(1.0);
  Ti[3] = vec4(-p, 1.0);
  return T * R * Ti;
}
// One person's face from another's on the same head: a little wider or narrower, longer or
// rounder, the jaw fuller or finer (the crowd only: the shade is a number of each one's own).
vec3 kFace(vec3 p, float shade) {
  if (uYouth < 0.5) return p;
  float w = 0.0;
  for (int i = 0; i < 4; i++) w += aBones[i] > 4.5 && aBones[i] < 5.5 ? aWeights[i] : 0.0;
  if (w <= 0.0) return p;
  float s = shade - 2.0 * floor(shade * 0.5);
  vec3 r = fract(s * vec3(83.0, 151.0, 211.0)) - 0.5;
  vec3 d = p - uNeckPivot;
  float jaw = smoothstep(0.16, 0.05, d.y);
  d.x *= 1.0 + w * (0.07 * r.x + 0.12 * r.y * jaw);
  d.y *= 1.0 + w * 0.05 * r.z;
  return uNeckPivot + d;
}
mat4 kSkin() {
  mat4 m = mat4(0.0);
#ifdef KTA_UPPER
  kRe = aUpI.w > 0.001 ? kBlend(1.0) * inverse(kBlendU(1.0)) : mat4(1.0);
#endif
  bool look = abs(aLook.x) + abs(aLook.y) > 0.002;
  vec3 np = look ? (kPose(4.0) * vec4(uNeckPivot, 1.0)).xyz : vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float w = aWeights[i];
    if (w <= 0.0) continue;
    float b = aBones[i];
    mat4 bm = kPose(b);
    // Head (5) turns fully, neck (4) by part of it, about the animated neck joint.
    if (look && b > 3.5 && b < 5.5) {
      float k = b > 4.5 ? 1.0 : 0.45;
      bm = kTurn(np, aLook.x * k, aLook.y * k) * bm;
    }
    m += w * bm;
  }
  return m;
}
`;

/** Added to a person's brightness: draws them as a police officer (vest). */
export const POLICE_FLAG = 32;
/** Added to the shade of who rides in a bus: its lamps light him by night (`SALOON`, set each frame). */
export const SALOON_FLAG = 64;
export const SALOON = { value: 0 };

/** Grey hair is sent to the shader with the shade: shade (0.8..1.2) + 2 * level (0..7). */
const GREY_LEVELS = 7;
// Grey hair: vGrey = share of grey strands, only on scalp hair (the head above the brow and
// the back of the skull, from the rest pose), only on dark, unsaturated texels.
const GREY_VS = /* glsl */ `
// Police officers: brightness + ${POLICE_FLAG}; their torso (spine, chest, clavicles) wears the vest.
float kSal = aAnimI.w > ${(SALOON_FLAG - 1).toFixed(1)} ? 1.0 : 0.0, kAn = aAnimI.w - ${SALOON_FLAG.toFixed(1)} * kSal;
vSaloon = kSal * uSaloon;
float kPol = kAn > ${(POLICE_FLAG - 1).toFixed(1)} ? 1.0 : 0.0;
float kAw = kAn - ${POLICE_FLAG.toFixed(1)} * kPol;
float kGq = floor(kAw * 0.5);
vShade = kAw - 2.0 * kGq;
float kTorso = 0.0;
for (int i = 0; i < 4; i++) { float b = aBones[i]; kTorso += (b > 0.5 && b < 3.5) || abs(b - 6.0) < 0.5 || abs(b - 10.0) < 0.5 ? aWeights[i] : 0.0; }
#ifdef KTA_SSS
// skin may show on the head, the neck and the hands
vSkinK = 0.0;
for (int i = 0; i < 4; i++) { float b = aBones[i]; vSkinK += (b > 3.5 && b < 5.5) || abs(b - 9.0) < 0.5 || abs(b - 13.0) < 0.5 || abs(b - 8.0) < 0.5 || abs(b - 12.0) < 0.5 ? aWeights[i] : 0.0; }
#endif
vVest = kPol * (kTorso > 0.55 && position.y > 0.97 && position.y < 1.46 ? 1.0 : 0.0);
vRest = position;
float kHead = 0.0;
for (int i = 0; i < 4; i++) kHead += aBones[i] > 4.5 && aBones[i] < 5.5 ? aWeights[i] : 0.0;
vec3 kRel = position - uNeckPivot;
bool kScalp = (kHead > 0.5 && (kRel.y > 0.15 || (kRel.y > 0.09 && kRel.z < -0.01))) || (kHead > 0.3 && kRel.y > -0.05 && kRel.z < -0.04);
vGrey = kGq / ${GREY_LEVELS.toFixed(1)} * (kScalp ? 1.0 : 0.0);
// Not greying (under forty): the scalp hair and the face's skin, for the young look (GREY_FS).
float kYoung = kGq < 0.5 ? 1.0 : 0.0;
vHair = kYoung * (kScalp ? 1.0 : 0.0);
// (0.7 on the forehead above that: tall heads end their face well over the brow)
vFace = kYoung * (kHead > 0.5 && kRel.z > 0.015 && kRel.y > -0.03 && kRel.y < 0.24 ? (kRel.y < 0.16 ? 1.0 : 0.7) : 0.0);
#ifdef KTA_UPPER
// Under clothes: hidden (the cloth mesh is drawn over it), or far off painted in the colour of the
// outermost piece over it. Interpolated, so the edge runs where the cloth mesh is cut.
vHide = kHideAbove(-1.0);
vBare = aBare;
if (uYouth > 0.5 && aBare > 0.0) {
  // The crowd's bare skin (render/garment/crowd.ts, warm wardrobe): legs under shorts with bit 8,
  // arms below a short sleeve with bit 9; anyone else keeps the model's own trousers and sleeves.
  float kLegs = 0.0;
  for (int i = 0; i < 4; i++) kLegs += aBones[i] > 13.5 ? aWeights[i] : 0.0;
  if (kBit(aWear.x, kLegs > 0.5 ? 8.0 : 9.0) < 0.5) vBare = -1.0;
}
// (bit 11: gloves, on the hands: below -2 to CLOTH_FS)
if (uYouth > 0.5 && kBit(aWear.x, 11.0) > 0.5) {
  float kHd = 0.0;
  for (int i = 0; i < 4; i++) kHd += abs(aBones[i] - 9.0) < 0.5 || abs(aBones[i] - 13.0) < 0.5 ? aWeights[i] : 0.0;
  if (kHd > 0.5) vBare = -3.0;
}
// (bit 10: legs under a skirt in dark tights: r < 0 says so to CLOTH_FS)
vWearCol = vec3(kBit(aWear.x, 10.0) > 0.5 ? -1.0 : 0.0, 0.0, 0.0);
// (far off: the colour, and the piece's thickness on the body: garment/crowd.ts palette)
kPuff = 0.0;
if (aWear.w > 0.5 && vHide > -0.99) {
  for (int i = 7; i >= 0; i--) {
    float fi = float(i);
    if (kBit(aWear.x, fi) > 0.5 && kCov(i) > -0.05) { vec4 kp = texelFetch(uWearPal, ivec2(int(kPick(fi)), i), 0); vWearCol = kp.rgb; kPuff = kp.a * 0.064; break; }
  }
}
#endif`;
const GREY_FS = /* glsl */ `
if (uYouth > 0.5 && vHair + vFace > 0.0) {
  // The crowd's avatars were made with mid-grey hair and deep-shaded faces (sunken eye sockets,
  // creases), which reads as old at street distance. Under forty: the hair near black (a warm
  // dark brown now and then), the skin's dark creases lifted towards the face's own tone.
  vec3 kc = diffuseColor.rgb;
  float kl = dot(kc, vec3(0.3, 0.59, 0.11));
  float ksat = max(kc.r, max(kc.g, kc.b)) - min(kc.r, min(kc.g, kc.b));
  if (vHair > 0.5 && kl < 0.34 && ksat < 0.14) {
    // (and dyed: ash brown, milk tea, now and then a deep red or a blue black; HAIR in hairlook.ts)
    float kb = fract(vShade * 37.0);
    vec3 kd = kb < 0.5 ? vec3(0.035, 0.03, 0.028) : kb < 0.76 ? vec3(0.1, 0.06, 0.037) : kb < 0.88 ? vec3(0.17, 0.115, 0.08) : kb < 0.94 ? vec3(0.36, 0.25, 0.16) : kb < 0.97 ? vec3(0.14, 0.03, 0.03) : vec3(0.03, 0.035, 0.06);
    diffuseColor.rgb = kd * (0.55 + kl * 2.2);
  } else if (vFace > 0.0 && kc.r > kc.g && kc.g > kc.b * 0.9 && kc.r - kc.b > 0.04 && kl > 0.05) {
    // (fading out down the neck and round the sides; on the forehead only skin, not brown hair)
    float ku = clamp((1.0 - vFace) / 0.3, 0.0, 1.0);
    float kw = smoothstep(0.1, 0.65, vFace) * mix(1.0, smoothstep(0.08, 0.15, kl), ku);
    float kt = mix(kl, max(kl, 0.4), kw);
    vec3 kn = kc * mix(1.0, kt / kl, 0.6);
    // Red-shaded lids and creases: towards the skin's own hue.
    kn = mix(kn, vec3(kt) * vec3(1.18, 0.98, 0.84), 0.25 * kw * clamp((kc.r - kc.g) * 4.0 - 0.4, 0.0, 1.0));
    diffuseColor.rgb = kn;
  }
}
{
  // A body's own magenta shirt: nobody on these streets wears a pure one. Dusty rose, burgundy, navy or grey instead.
  float km = min(diffuseColor.r, diffuseColor.b) - diffuseColor.g;
  if (km > 0.1) {
    float ks = fract(vShade * 53.0), kl = max(diffuseColor.r, diffuseColor.b);
    vec3 kd = ks < 0.3 ? vec3(0.46, 0.27, 0.28) : ks < 0.5 ? vec3(0.2, 0.05, 0.07) : ks < 0.75 ? vec3(0.06, 0.08, 0.14) : vec3(0.3, 0.29, 0.28);
    diffuseColor.rgb = mix(diffuseColor.rgb, kd * kl * 1.3, smoothstep(0.1, 0.2, km));
  }
}
if (vVest > 0.5) {
  // Neon patrol vest with two reflective bands; POLICE across the back.
  vec3 kv = vec3(0.74, 0.9, 0.14);
  if ((vRest.y > 1.07 && vRest.y < 1.105) || (vRest.y > 1.15 && vRest.y < 1.185)) kv = vec3(0.72, 0.74, 0.75);
  if (vRest.z < 0.0) {
    vec2 kt = vec2((0.16 - vRest.x) / 0.32, (vRest.y - 1.25) / 0.11);
    if (kt.x > 0.0 && kt.x < 1.0 && kt.y > 0.0 && kt.y < 1.0) kv = mix(kv, vec3(0.06, 0.1, 0.2), texture2D(uVestTxt, kt).a);
  }
  diffuseColor.rgb = kv * 0.8;
}
if (vGrey > 0.0) {
  vec3 kc = diffuseColor.rgb;
  float kl = dot(kc, vec3(0.3, 0.59, 0.11));
  float ksat = max(kc.r, max(kc.g, kc.b)) - min(kc.r, min(kc.g, kc.b));
  if (kl < 0.22 && ksat < 0.12) {
    // Salt and pepper: fine per-texel variation on an even greying; the hair texture's own
    // strand shading stays (the grey is scaled by its lightness).
    float kn = fract(sin(dot(floor(vMapUv * 1400.0), vec2(12.9898, 78.233))) * 43758.5453);
    float kg = pow(vGrey, 1.6) * (0.5 + 0.5 * kn);
    diffuseColor.rgb = mix(kc, vec3(0.52, 0.51, 0.49) * (0.5 + kl * 2.6), clamp(kg, 0.0, 1.0));
  }
}`;

/**
 * Clothes (render/garment/*). Body shader side: the per-vertex cover of the wardrobe slots
 * (aCov, aCov2) and bare skin (aBare) start as "nothing covered" in one shared buffer; a body whose
 * clothes are built gets its own. aWear (per person) says what is worn. CLOTH_U is shared by every
 * body material: the far-off colour table (16 colourways x 8 slots) and the protagonist's skin
 * tone for bare legs.
 */
let noCover: THREE.BufferAttribute | null = null;
let noBare: THREE.BufferAttribute | null = null;
function coverAttrs(n: number) {
  if (!noCover || noCover.count < n) {
    const c = Math.max(n, 16384);
    noCover = new THREE.BufferAttribute(new Int8Array(c * 4).fill(-127), 4, true);
    noBare = new THREE.BufferAttribute(new Int8Array(c).fill(-127), 1, true);
  }
  return { cov: noCover, bare: noBare! };
}
const palData = new Uint8Array(16 * 8 * 4).fill(128);
const wearPal = new THREE.DataTexture(palData, 16, 8);
wearPal.colorSpace = THREE.SRGBColorSpace;
wearPal.needsUpdate = true;
export const CLOTH_U = {
  uWearPal: { value: wearPal as THREE.Texture },
  uSkin: { value: new THREE.Color(0.62, 0.43, 0.32) },
};
// Covered body: hidden, or far off painted as the cloth (keeping the folds' light); bare legs in
// the skin tone, with a little of the texture's shading.
const CLOTH_FS = /* glsl */ `
#ifdef KTA_UPPER
if (vHide > 0.0) {
  if (vWearCol.r + vWearCol.g + vWearCol.b <= 0.0) discard;
  diffuseColor.rgb = vWearCol * (0.6 + 0.8 * dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)));
} else if (vBare < -2.0) {
  // Gloves: knit in black, charcoal, oatmeal or brown leather, by the person.
  float kg = fract(vShade * 53.0), kL = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
  diffuseColor.rgb = (kg < 0.5 ? vec3(0.013, 0.013, 0.015) : kg < 0.7 ? vec3(0.055, 0.057, 0.062) : kg < 0.86 ? vec3(0.4, 0.35, 0.27) : vec3(0.085, 0.045, 0.025)) * (0.55 + 1.3 * kL);
} else if (vBare > 0.0 && vWearCol.r < -0.5) {
  // Tights: only where the leg's own texture is skin (not the skirt, not the shoes).
  vec3 kc = diffuseColor.rgb;
  float kSkin = smoothstep(0.03, 0.07, kc.r - kc.b) * smoothstep(0.08, 0.16, kc.r) * step(kc.g, kc.r) * step(kc.b, kc.g);
  diffuseColor.rgb = mix(kc, vec3(0.02, 0.02, 0.023) + kc * 0.05, kSkin);
} else if (vBare > 0.0) {
  // (the crowd: an East Asian mid skin tone, little of the cloth texture's shade left in it)
  float kL = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
  diffuseColor.rgb = uYouth > 0.5 ? vec3(0.6, 0.43, 0.33) * (0.9 + 0.2 * kL) : uSkin * (0.82 + 0.36 * kL);
}
#endif`;

const lookUniforms = (kind: HumanKind) => ({ uAnim: kind.animU, uNeckPivot: { value: kind.neckPivot } });

/** Where the body's picture is skin (render/subsurface.ts): on the parts that may be bare, texels of a skin's hue; bare arms and legs. */
const SKIN_AT = /* glsl */ `
{
  vec3 kc = diffuseColor.rgb;
  float kl = dot(kc, vec3(0.3, 0.59, 0.11));
  float hue = step(kc.g, kc.r) * step(kc.b * 0.95, kc.g) * smoothstep(0.02, 0.07, (kc.r - kc.b) / max(kc.r, 0.02) * 0.35) * smoothstep(0.03, 0.1, kl);
  kSkinK = clamp(vSkinK * 1.2 - 0.1, 0.0, 1.0) * hue * (1.0 - step(0.5, vVest));
  #ifdef KTA_UPPER
  if (vHide > 0.0) kSkinK = 0.0;
  else if (vBare > 0.0) kSkinK = 1.0;
  #endif
}`;

let vestTxt: THREE.CanvasTexture | null = null;
/** POLICE lettering for the back of the vest (alpha only). */
function vestLetters() {
  if (vestTxt) return vestTxt;
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 64;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '800 46px "Arial Black", Arial, sans-serif';
  c.fillText('POLICE', 128, 34);
  vestTxt = new THREE.CanvasTexture(cv);
  return vestTxt;
}

/**
 * Skinned material. `upper`: can play an upper-body clip over the gait (KTA_UPPER). `hero`: the
 * protagonist (his worn top; no young-look adjustment, his model has its own textures).
 */
function skinnedMaterial(kind: HumanKind, upper = false, hero = upper): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ map: kind.colour, normalMap: kind.normal, roughness: 1, metalness: 0, alphaTest: 0.45, alphaToCoverage: Q.msaa > 0, side: THREE.DoubleSide });
  mat.normalScale.set(1, 1);
  mat.defines = { USE_PACKED_NORMALMAP: '', ...(upper ? { KTA_UPPER: '' } : {}), ...(SSS_ON ? { KTA_SSS: '' } : {}) };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, lookUniforms(kind), { uVestTxt: { value: vestLetters() }, uYouth: { value: hero ? 0 : 1 }, uSaloon: SALOON });
    if (upper) Object.assign(s.uniforms, CLOTH_U);
    if (mat.userData.wearPal) s.uniforms.uWearPal = { value: mat.userData.wearPal };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + SKIN_VS_PARS)
      .replace('#include <beginnormal_vertex>', 'mat4 kM = kSkin();\n' + GREY_VS + '\nvec3 objectNormal = normalize(mat3(kM) * normal.xyz);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = (kM * vec4(kFace(position, vShade), 1.0)).xyz;\n#ifdef KTA_UPPER\n// Bare legs: the trouser surface drawn a little inside, as a leg.\nif (vBare > 0.0 && vWearCol.r > -0.5) transformed -= objectNormal * 0.012;\ntransformed += objectNormal * kPuff;\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vShade;\nvarying float vSaloon;\nvarying float vGrey;\nvarying float vVest;\nvarying vec3 vRest;\nvarying float vHair;\nvarying float vFace;\nuniform float uYouth;\n#ifdef KTA_SSS\nvarying float vSkinK;\n#endif\nuniform sampler2D uVestTxt;\n#ifdef KTA_UPPER\nvarying float vHide;\nvarying float vBare;\nvarying vec3 vWearCol;\nuniform vec3 uSkin;\n#endif')
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + CLOTH_FS + GREY_FS + '\ndiffuseColor.rgb *= vShade;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vSaloon * (0.35 + 0.3 * max(0.0, dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));')
      // Specular map (normal atlas blue) -> roughness.
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.9, 0.38, texture2D(normalMap, vNormalMapUv).b);')
      // Hair cards: their quarter of the shipped normal atlases is blank (0, not the flat 0.5),
      // which turned the strands into grey plates. Blank reads as flat.
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('#if defined( USE_PACKED_NORMALMAP )', 'if (mapN.x + mapN.y < -1.5) mapN.xy = vec2(0.0);\n#if defined( USE_PACKED_NORMALMAP )'));
    skinLight(s, SKIN_AT);
  };
  mat.customProgramCacheKey = () => (upper ? 'kta-person-9u' : 'kta-person-9') + (SSS_ON ? 's' : '');
  return mat;
}

function skinnedDepth(kind: HumanKind, upper = false, hero = upper): THREE.MeshDepthMaterial {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: kind.colour, alphaTest: 0.45 });
  if (upper) mat.defines = { KTA_UPPER: '' };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, lookUniforms(kind), { uYouth: { value: hero ? 0 : 1 } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + SKIN_VS_PARS)
      .replace('#include <begin_vertex>', 'mat4 kM = kSkin();\nvShade = aAnimI.w;\nvSaloon = 0.0;\nvGrey = 0.0;\nvVest = 0.0;\nvRest = position;\nvHair = 0.0;\nvFace = 0.0;\nvec3 transformed = (kM * vec4(kFace(position, vShade), 1.0)).xyz;');
  };
  mat.customProgramCacheKey = () => (upper ? 'kta-person-depth-3u' : 'kta-person-depth-3');
  return mat;
}

/** One InstancedMesh per LOD for a variant; instances are written each frame. */
export class HumanLayer {
  readonly meshes: THREE.InstancedMesh[] = [];
  private anim: THREE.InstancedBufferAttribute[] = [];
  private look: THREE.InstancedBufferAttribute[] = [];
  private upA: THREE.InstancedBufferAttribute[] = [];
  private wearA: THREE.InstancedBufferAttribute[] = [];
  /** Cloth meshes drawn with each LOD's people (children of its mesh, same instances). */
  readonly cloth: THREE.InstancedMesh[][] = [];
  /** A wardrobe of its own whatever the season (hanbok at the palace). */
  costume: 'hanbok' | null = null;
  private n: number[];
  /** LOD and index of the last person added, and their instance matrix. */
  private lastL = 0;
  private lastI = -1;
  readonly lastM = new THREE.Matrix4();
  private qr = new THREE.Quaternion();
  private fwd = new THREE.Vector3(0, 0, 1);
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3(1, 1, 1);
  private up = new THREE.Vector3(0, 1, 0);
  private side = new THREE.Vector3(1, 0, 0);
  private piv = new THREE.Vector3();

  constructor(readonly kind: HumanKind, readonly cap: number, shadowLods = 2, readonly upper = false, hero = upper) {
    const mat = skinnedMaterial(kind, upper, hero);
    const depth = skinnedDepth(kind, upper, hero);
    kind.onTextures(() => {
      mat.map = kind.colour;
      mat.normalMap = kind.normal;
      depth.map = kind.colour;
    });
    kind.lods.forEach((g, li) => {
      const geo = sharing(g);
      const anim = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aAnimI', anim);
      const look = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aLook', look);
      this.look.push(look);
      if (upper) {
        const up = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('aUpI', up);
        this.upA.push(up);
        // Clothes: nothing covered until this body's wardrobe is built (render/garment/*).
        const { cov, bare } = coverAttrs(geo.getAttribute('position').count);
        geo.setAttribute('aCov', cov);
        geo.setAttribute('aCov2', cov);
        geo.setAttribute('aBare', bare);
        const wear = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('aWear', wear);
        this.wearA.push(wear);
      }
      const mesh = new THREE.InstancedMesh(geo, mat, cap);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.castShadow = li < shadowLods;
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = depth;
      this.meshes.push(mesh);
      this.anim.push(anim);
    });
    this.n = kind.lods.map(() => 0);
  }

  /** Slim or broad: breadth against height of the next one added. */
  girth = 1;
  begin() {
    this.n.fill(0);
    this.lastI = -1;
  }

  /** Add one person. rowA/rowB are animation texture rows, blend between them; scale = body size, shade = colour multiplier. */
  add(lod: number, x: number, y: number, z: number, yaw: number, rowA: number, rowB: number, blend: number, scale = 1, shade = 1, lookYaw = 0, lookPitch = 0, lean = 0, pitch = 0, pivotY = 0.6) {
    // Lower quality tiers never use the detailed meshes.
    lod = Math.min(this.meshes.length - 1, Math.max(lod, Q.minLod));
    const i = this.n[lod];
    if (i >= this.cap) return;
    this.n[lod] = i + 1;
    this.q.setFromAxisAngle(this.up, yaw);
    if (lean) this.q.multiply(this.qr.setFromAxisAngle(this.fwd, lean));
    this.v.set(x, y, z);
    if (pitch) {
      // Whole-body pitch (forward lean, roll) about a point pivotY above the feet.
      this.q.multiply(this.qr.setFromAxisAngle(this.side, pitch));
      this.piv.set(0, 0, 0);
      this.qr.setFromAxisAngle(this.up, yaw);
      const p0 = imP0.set(0, pivotY * scale, 0);
      const p1 = imP1.copy(p0).applyQuaternion(imQ2.copy(this.qr).invert().multiply(this.q));
      this.v.add(this.piv.copy(p0).sub(p1).applyQuaternion(this.qr));
    }
    if (Q.gaze) this.look[lod].setXY(i, lookYaw, lookPitch);
    this.s.set(scale * this.girth, scale, scale * this.girth);
    this.m.compose(this.v, this.q, this.s);
    this.meshes[lod].setMatrixAt(i, this.m);
    this.anim[lod].setXYZW(i, rowA, rowB, blend, shade);
    this.lastL = lod;
    this.lastI = i;
    this.lastM.copy(this.m);
    if (this.upper) {
      this.upA[lod].setXYZW(i, 0, 0, 0, 0);
      this.wearA[lod].setXYZW(i, 0, 0, 0, 0);
    }
  }

  /** What the person just added wears (slot mask, colourway picks of slots 0-3 and 4-7); far: colour only. */
  setWear(mask: number, picks: number, picks2: number) {
    if (this.upper && this.lastI >= 0 && mask) this.wearA[this.lastL].setXYZW(this.lastI, mask, picks, picks2, this.cloth[this.lastL]?.length ? 0 : 1);
  }

  /** The upper body of the person just added from rows a / b (blend bl) at weight w (upper layers only). */
  setUpper(a: number, b: number, bl: number, w: number) {
    if (this.upper && this.lastI >= 0) this.upA[this.lastL].setXYZW(this.lastI, a, b, bl, w);
  }

  end() {
    this.meshes.forEach((mesh, l) => {
      mesh.count = this.n[l];
      mesh.visible = this.n[l] > 0 && this.kind.ready;
      mesh.instanceMatrix.needsUpdate = true;
      this.anim[l].needsUpdate = true;
      this.look[l].needsUpdate = true;
      if (this.upper) {
        this.upA[l].needsUpdate = true;
        this.wearA[l].needsUpdate = true;
      }
      const cl = this.cloth[l];
      if (cl) for (const c of cl) c.count = c.userData.worn ? this.gather(c.userData.worn, l) : this.n[l];
    });
  }

  /** Those of a LOD who wear a slot, copied together into its mesh's own instances; how many. */
  private gather(w: { slot: number; from: THREE.BufferAttribute[]; to: THREE.InstancedBufferAttribute[] }, l: number) {
    const wear = this.wearA[l].array, bit = 1 << w.slot;
    let k = 0;
    for (let i = 0; i < this.n[l]; i++) {
      if (!(wear[i * 4] & bit)) continue;
      for (let a = 0; a < w.from.length; a++) {
        const src = w.from[a].array, dst = w.to[a].array, z = w.to[a].itemSize;
        for (let j = 0; j < z; j++) dst[k * z + j] = src[i * z + j];
      }
      k++;
    }
    if (k)
      for (const a of w.to) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, k * a.itemSize);
        a.needsUpdate = true;
      }
    return k;
  }

  /** Texture row of one held frame of a clip (the sprawled poses). */
  frame(clip: Clip, f: number) {
    const n = this.kind.clipFrames[clip] ?? 0;
    return n ? this.kind.clipRow[clip] + (((f % n) + n) % n) : this.rows('idle', 0)[0];
  }

  /** Texture rows and blend for a looping clip at cycle position `u` (0..1). */
  rows(clip: Clip, u: number): [number, number, number] {
    const n = this.kind.clipFrames[clip];
    const f = (((u % 1) + 1) % 1) * n;
    if (Q.animFps > 0) {
      // Retro tiers: the clip is sampled at a few poses per second and held (no in-between blend).
      const secs = this.kind.clipSecs[clip] ?? n / 30;
      const step = Math.max(1, Math.round(n / secs / Q.animFps));
      const row = this.kind.clipRow[clip] + ((Math.floor(f / step) * step) % n);
      return [row, row, 0];
    }
    const a = Math.floor(f) % n;
    return [this.kind.clipRow[clip] + a, this.kind.clipRow[clip] + ((a + 1) % n), f - Math.floor(f)];
  }
}

export interface PeopleKinds {
  hero: HumanKind;
  crowd: HumanKind[];
  /** Resolves when every crowd variant has its textures (they draw from then on). */
  texturesReady: Promise<void>;
}

/** `line`: resolves once the files the start cannot do without are in; the crowd's textures wait for it. */
export async function loadHumans(renderer: THREE.WebGLRenderer, line: Promise<unknown> = Promise.resolve(), go: Promise<unknown> = line): Promise<PeopleKinds> {
  const ktx2 = ktx2Loader(renderer);
  const h = await fetch(packed('models/people.json')).then((r) => r.json() as Promise<Header>);
  const [bin, anim] = await Promise.all([fetchBinz(packed('models/people.binz')), fetchBinz(packed('models/' + h.anim))]);
  await go; // (the street first: half a second of work on the bodies)
  const load = async (file: string) => {
    const t = await ktx2.loadAsync(packed('textures/' + file));
    t.anisotropy = 4;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  };
  // Only the protagonist's textures hold up the start; each crowd variant appears once its
  // pair has arrived (about 25 MB in all, streamed behind the first frames).
  const names = Object.keys(h.variants);
  const heroName = names.includes('hero') ? 'hero' : names[0];
  const hv = h.variants[heroName];
  // (a plain grey for the moment they take: the start does not stand still for them)
  const heroTex = Promise.all([load(hv.colourLo ?? hv.colour), load(hv.normalLo ?? hv.normal)]);
  const blank = (srgb: boolean) => {
    const t = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.needsUpdate = true;
    return t;
  };
  const kinds = names.map((n) => new HumanKind(h, bin, anim, n, blank(true), blank(false)));
  const hero = kinds.find((k) => k.variant === heroName)!;
  const crowd = kinds.filter((k) => k !== hero);
  for (const k of crowd) k.ready = false;
  const heroIn = heroTex.then(([c, nm]) => hero.setTextures(c, nm));
  const texturesReady = (async () => {
    await heroIn;
    await line; // (25 MB sharing the line with the map held the start up)
    // A few at a time so the first variants show up early.
    let next = 0;
    const worker = async () => {
      while (next < crowd.length) {
        const k = crowd[next++];
        const v = h.variants[k.variant];
        const [c, nm] = await Promise.all([load(v.colour), load(v.normal)]);
        k.setTextures(c, nm);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    // Then the protagonist's full-size pair.
    if (hv.colourLo) {
      const [c, nm] = await Promise.all([load(hv.colour), load(hv.normal)]);
      hero.setTextures(c, nm);
    }
  })();
  return { hero, crowd, texturesReady };
}

/**
 * The second set of crowd bodies (people_b.*: more faces and builds, some visitors from abroad),
 * fetched well after the first frames. One body at a time, each handed over with its textures in.
 */
export async function loadMoreKinds(renderer: THREE.WebGLRenderer, onKind: (k: HumanKind) => void): Promise<void> {
  const ktx2 = ktx2Loader(renderer);
  const h = await fetch('models/people_b.json').then((r) => r.json() as Promise<Header>);
  const more = await fetch('models/people_b_more.json').then((r) => r.json() as Promise<Header>);
  const [bin, anim, extra] = await Promise.all([fetchBinz('models/people_b.binz'), fetchBinz('models/' + h.anim), fetchBinz('models/' + more.anim)]);
  for (const n of Object.keys(h.variants)) {
    const [c, nm] = await Promise.all(
      [h.variants[n].colour, h.variants[n].normal].map(async (f) => {
        const t = await ktx2.loadAsync('textures/' + f);
        t.anisotropy = 4;
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
        return t;
      }),
    );
    const k = new HumanKind(h, bin, anim, n, c, nm);
    k.addClips(more, extra);
    onKind(k);
    await new Promise((r) => setTimeout(r, 60));
  }
}

/**
 * Whose head a body wears, where several share one (tools/asset-pipeline/people/build_people.mjs):
 * two of them side by side look like twins whatever they have on.
 */
const FACE: Record<string, string> = {
  m_suit1: 'm09', m_hood1: 'm09', m_casual: 'm09', m_padding: 'm09', m_suit2: 'mb2', m_knit: 'mb2',
  m_shirt: 'mb6', m_heavy2: 'mb6', m_blazer: 'm07', m_heavy1: 'm07', m_young: 'm10', m_tee: 'm10',
  f_jacket: 'fs2', f_hood: 'fs2', f_suit: 'fs2', f_padding: 'fs2', f_padding2: 'fs2',
  f_coat1: 'fb3', f_cardigan: 'fb3', f_heavy1: 'fb3', f_mid: 'fb3', f_old3: 'fb3', f_coat2: 'f11', f_knot: 'f11',
};

// ------------------------------------------------------------------ scene layer
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const wrap = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
const ease = (cur: number, want: number, rate: number, dt: number) => cur + (want - cur) * Math.min(1, rate * dt);

/** The protagonist plus the crowd (pedestrians from the Rust core), with distance LODs. */
/**
 * Per age group (ten-year bands): walking pace relative to people in their 30s (gait studies:
 * comfortable speed holds to about 50, then falls ~1 % a year; children shorter-legged),
 * height relative to people in their 20s (Size Korea 8th survey: men 174 -> 165 cm and women
 * 161 -> 151 cm from the 20s to the 70s) and share of grey hair.
 */
const DECADE: Record<Decade, { speed: number; height: [number, number]; grey: number }> = {
  child: { speed: 0.95, height: [1, 1], grey: 0 },
  '10s': { speed: 1.05, height: [0.98, 0.985], grey: 0 },
  '20s': { speed: 1.05, height: [1, 1], grey: 0 },
  '30s': { speed: 1, height: [1, 1], grey: 0 },
  '40s': { speed: 0.98, height: [0.99, 0.988], grey: 0.12 },
  '50s': { speed: 0.94, height: [0.977, 0.975], grey: 0.35 },
  '60s': { speed: 0.86, height: [0.965, 0.963], grey: 0.65 },
  '70up': { speed: 0.74, height: [0.948, 0.938], grey: 0.9 },
};
/** `People.poseOf`: on a bench; a child skipping along. */
export const SEATED = 1, SKIPS = 2;
/** The hips of someone on a street bench over the ground (its top at 0.455-0.485 m). */
const BENCH_HIP = 0.54;

/** Pace of the build on top of the age (heavy people walk a little slower). */
const STYLE_SPEED: Record<string, number> = { adult: 1, young: 1, heavy: 0.93, old: 1, child: 1 };


/** A person on foot driven by game code (see People.addWalkers). */
export interface Walker {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Speed, m/s. */
  v: number;
  /** Gait phase 0..1 (advanced by People). */
  u: number;
  seed: number;
  scale: number;
  /** A civilian (가지마켓 trader) rather than a police officer. */
  civ?: boolean;
  /** Lying on the ground (knocked out, stunned). */
  down?: boolean;
  /** The body to draw (a crowd kind; see People.lookOf) and its colour multiplier. */
  kind?: number;
  shade?: number;
  /**
   * Clothes (render/garment/crowd.ts): the crowd index they came from (same clothes as there), a
   * role for the pick ('clerk', 'passenger'), or the picks themselves.
   */
  crowdI?: number;
  role?: string;
  wear?: readonly [number, number, number];
  /**
   * Reaction pose, each 0..1: `fall` toppled over towards `side` (+1 / -1), `flinch` jolted back
   * by a blow, `cower` crouched with the head down.
   */
  fall?: number;
  side?: number;
  flinch?: number;
  cower?: number;
  /**
   * Thrown through the air (a car, a blast): the feet origin `air` m above the ground, the body
   * tumbling about its hips, `spin` head over heels (+ = forward) and `roll` sideways (radians),
   * limbs flailing. Undefined on the ground.
   */
  air?: number;
  spin?: number;
  roll?: number;
  /** Going over (`fall`) face down rather than onto the back; `pose` picks the sprawled pose. */
  prone?: boolean;
  pose?: number;
  /**
   * An upper-body action over the gait (clip, phase 0..1, weight): a jab with a cane, a phone
   * held up to film. Ignored while falling, cowering or flinching.
   */
  act?: { clip: string; u: number; w: number; once?: boolean };
  /**
   * An upper-body clip over whatever the legs do (walking, standing, crouched): a phone, a guard
   * against blows, grabbing hold. Unlike `act` the gait goes on underneath.
   */
  upper?: { clip: string; u: number; w: number };
  /** The thing in their hands to draw (render/carried.ts). */
  prop?: Prop;
  /** Head turned (yaw, pitch; radians) relative to the body. */
  look?: [number, number];
  /**
   * Lying as a ragdoll (play/ragdoll.ts): drawn from its own bone matrices, relative to x, y, z
   * and yaw (which the ragdoll keeps under the pelvis while it lasts).
   */
  rag?: RagView;
  /** Pushes not yet passed to the ragdoll (a round, a fist, a bumper): consumed every frame. */
  kicks?: Kick[];
  /** The protagonist's stand-in for the ragdolls (People.heroBody). */
  hero?: boolean;
}

/** Instance matrix as HumanLayer.add builds it (heading, lean, whole-body pitch about pivotY). */
const imQ = new THREE.Quaternion(), imQ2 = new THREE.Quaternion(), imQ3 = new THREE.Quaternion(), imP0 = new THREE.Vector3(), imP1 = new THREE.Vector3(), imV = new THREE.Vector3(), imS = new THREE.Vector3();
function instanceMatrix(out: THREE.Matrix4, x: number, y: number, z: number, yaw: number, scale: number, lean = 0, pitch = 0, pivotY = 0.9) {
  imQ.setFromAxisAngle(imS.set(0, 1, 0), yaw);
  if (lean) imQ.multiply(imQ2.setFromAxisAngle(imS.set(0, 0, 1), lean));
  imV.set(x, y, z);
  if (pitch) {
    imQ.multiply(imQ2.setFromAxisAngle(imS.set(1, 0, 0), pitch));
    imQ2.setFromAxisAngle(imS.set(0, 1, 0), yaw);
    const p0 = imP0.set(0, pivotY * scale, 0);
    const p1 = imP1.copy(p0).applyQuaternion(imQ3.copy(imQ2).invert().multiply(imQ));
    imV.add(p0.sub(p1).applyQuaternion(imQ2));
  }
  return out.compose(imV, imQ, imS.set(scale, scale, scale));
}

/** Someone drawn this frame holding something (render/carried.ts places it in their hands). */
export interface Hold {
  prop: Exclude<Prop, null>;
  kind: HumanKind;
  /** Gait rows and blend, upper-body rows, blend and weight. */
  a: number;
  b: number;
  bl: number;
  ua: number;
  ub: number;
  ubl: number;
  w: number;
  /** Instance matrix (model -> world). */
  m: THREE.Matrix4;
  seed: number;
}

/** Below this (°C, the street's felt temperature) nobody shows summer clothes. */
export const COOL = 15;
/** Bodies whose own clothes have long sleeves and a closed neck. */
export const WARM_BODY = /^m_suit|blazer|padding|coat|f_jacket|^[mf]_hood|^m_fringe$|^m_knit$/;

/** Someone of the street's crowd near the camera this frame (render/extras.ts: hair, glasses, bags). */
export interface NearBy {
  i: number;
  h: Hold;
  /** The head's turn (yaw, pitch), a hat worn, greying, and how thick the coat is (m). */
  yaw: number;
  pitch: number;
  hat: boolean;
  costume: boolean;
  grey: boolean;
  thick: number;
}

export class People {
  /** The nearest of the crowd as drawn this frame, `nearMax` at most within `nearR` m. */
  readonly near: NearBy[] = [];
  private nearPool: NearBy[] = [];
  nearMax = 0;
  nearR = 30;
  readonly group = new THREE.Group();
  /** Walking pace factor per pedestrian (sent to the core once). */
  speedOf: Float32Array;
  /** Age group of each pedestrian (index into DECADES). */
  ageOf: Uint8Array;
  /** Drawn this frame walking a bicycle along (sim/streetlife.ts `pushed`). */
  readonly pushers: { i: number; x: number; y: number; z: number; yaw: number }[] = [];
  /** What each pedestrian is doing with their hands (render/acts.ts ACT; set by sim/streetlife.ts). */
  actOf: Uint8Array;
  /** What the whole body does (sim/streetlife.ts): 0 stands or walks, SEATED, SKIPS; how far down onto the seat. */
  poseOf: Uint8Array;
  sitW: Float32Array;
  private canSit: Uint8Array;
  /** Looks at the protagonist whatever they are doing (sim/regard.ts): 1. */
  heed: Uint8Array;
  /** Head turn each pedestrian wants on top of the act (yaw, pitch), e.g. a photo of a landmark. */
  private upAct: Uint8Array;
  private upW: Float32Array;
  /** Sideways sway (radians) of a drunk walk, per pedestrian (sim/streetlife.ts; 0 sober). */
  sway: Float32Array;
  /** People drawn holding something this frame (close ones only), for render/carried.ts. */
  readonly holds: Hold[] = [];
  private holdPool: Hold[] = [];
  private hero: HumanLayer;
  private layers: HumanLayer[];
  private kindOf: Uint8Array;
  private walkOf: string[];
  private scaleOf: Float32Array;
  private shadeOf: Float32Array;
  private lookY: Float32Array;
  private lookP: Float32Array;
  private heroU = 0;
  /** How long he has stood still (s), his speed last frame, his lean into a start or a stop, and his own row of blended gaits. */
  private heroStill = 1;
  private lastSpeed = 0;
  private surge = 0;
  private heroRow = -1;
  private heroMix = new Float32Array(20 * 12);
  private idleU = 0;
  private heroLookY = 0;
  private heroLookP = 0;
  private lastYaw = 0;
  private lean = 0;
  /** On-foot moves (play/moves.ts): lift, tuck, frozen phase, pitch. */
  heroPose: { lift: number; tuck: number; freeze: number | null; pitch: number } | null = null;
  /** Gait cycle position of the protagonist (camera bob follows the footfalls). */
  /** Hide the hero for this frame (the camera is inside his head in a tight space); call after update(). */
  set heroHidden(v: boolean) {
    if (v) for (const m of this.hero.meshes) m.visible = false;
  }

  get heroPhase() {
    return this.heroU;
  }
  private frustum = new THREE.Frustum();
  private pm = new THREE.Matrix4();
  private sphere = new THREE.Sphere();
  private camDir = new THREE.Vector3();
  visible = 0;
  /** Pedestrians out on the street right now (the first `active` of the crowd). */
  active = Infinity;
  /** Crowd kinds that can sit in a vehicle (no long coats: their skirts do not fold), drivers adults only. */
  private seatable: number[] = [];
  private drivers: number[] = [];
  /** Kinds dressed dark enough to pass for police officers under a vest (suits). */
  private uniformed: number[] = [];
  private seatT = 0;
  private gazeT = 0;
  /**
   * Things worth a look this frame (set by the game): a landmark towering over the street, a
   * car on fire, flashing lamps. `r` is how far it draws eyes, `up` tilts the head back, `duty`
   * is the share of the time any one passer-by spends looking (0..1).
   */
  interests: { x: number; z: number; r: number; up?: boolean; duty: number }[] = [];
  /** The protagonist at the wheel: seat position (hip) and heading; null on foot. */
  heroSeat: { x: number; y: number; z: number; yaw: number; ride?: boolean; lean?: number; pitch?: number; sit?: boolean; crank?: number } | null = null;
  /**
   * Getting in or out of a vehicle: body origin and heading, walking speed (m/s) and how far into
   * the seated pose (0 standing … 1 seated). Takes precedence over heroSeat while set.
   */
  heroAct: { x: number; y: number; z: number; yaw: number; v: number; seat: number; ride: boolean; lean?: number; yank?: { u: number; high: number; w: number } } | null = null;
  private actU = 0;
  /** A fighting move over the current pose: clip, phase 0..1, weight. */
  heroAction: { clip: string; u: number; w: number } | null = null;
  /** The protagonist lying on the ground (wasted). */
  heroDown = false;
  /**
   * Something used in the hands (eating, drinking: play/use.ts) over whatever the legs do: the
   * upper body plays `clip` at phase u (0..1; `once`: first to last frame) with weight w.
   */
  heroUse: { clip: string; u: number; w: number; once?: boolean } | null = null;
  /** The protagonist's rows this frame (gait and upper body), for heroGrip. */
  private hu = { a: 0, b: 0, bl: 0, ua: 0, ub: 0, ubl: 0, w: 0, ly: 0, lp: 0, frame: -1 };
  private moreP: Promise<void> | null = null;
  /** Pedestrians knocked down by vehicles: drawn lying where they fell for a while. */
  /** Crowd running (frightened): speed measured from the positions, and the run cycle's phase. */
  private prevX: Float32Array;
  private prevZ: Float32Array;
  private paceOf: Float32Array;
  private runU: Float32Array;
  /** Walkers lying down without a fall of their own (officers): how far over they are. */
  private fallOf = new WeakMap<Walker, number>();
  /**
   * The protagonist as a walker for the ragdolls (play/ragdoll.ts; main.ts keeps it at his place
   * and says when he is down): while it has a ragdoll he is drawn from it.
   */
  readonly heroBody: Walker = { x: 0, y: 0, z: 0, yaw: 0, v: 0, u: 0, seed: 0.5, scale: 1, hero: true };
  /** How each walker, and each crowd pedestrian (8 numbers), was drawn last: the pose a ragdoll starts from. */
  private rec = new WeakMap<Walker, { layer: HumanLayer; a: number; b: number; bl: number; ua: number; ub: number; ubl: number; uw: number; m: THREE.Matrix4; frame: number }>();
  private crowdRec: Float32Array;
  private crowdFrame: Uint32Array;
  /** Ragdoll rows in use: its body, row, the matrices' version uploaded, the frame it was last drawn. */
  private ragRows = new Map<RagView, { kind: HumanKind; row: number; ver: number; seen: number }>();
  private ragBuf = new Float32Array(20 * 12);
  /** Walkers drawn in an action pose this frame: their layer and the two rows blended (phoneOf). */
  private drawn = new WeakMap<Walker, { layer: HumanLayer; a: number; b: number; bl: number; clip: string; frame: number }>();
  private frameNo = 0;
  private mA = new Float32Array(12);
  private hv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  private hm = new THREE.Matrix4();

  /** Soft dark discs under people on the tiers without a shadow map. */
  private blob: THREE.InstancedMesh | null = null;
  private nBlob = 0;
  private bm = new THREE.Matrix4();
  private shade(x: number, y: number, z: number, s = 1) {
    const b = this.blob;
    if (!b || this.nBlob >= b.instanceMatrix.count) return;
    this.bm.makeScale(0.95 * s, 1, 0.95 * s).setPosition(x, y + 0.03, z);
    b.setMatrixAt(this.nBlob++, this.bm);
  }

  constructor(kinds: PeopleKinds, readonly count: number, region = 'hongdae') {
    if (Q.shadow === 0) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: blobTexture(), transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      this.blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, count + 64);
      this.blob.count = 0;
      this.blob.frustumCulled = false;
      this.blob.renderOrder = 1;
      this.group.add(this.blob);
    }
    this.hero = new HumanLayer(kinds.hero, 1, 3, true);
    // Room for vehicle occupants on top of the crowd.
    // Upper-body capable (an act over the walk), sharing the protagonist's program.
    this.layers = kinds.crowd.map((k) => new HumanLayer(k, count + 48, 2, true, false));
    for (const l of [this.hero, ...this.layers]) for (const m of l.meshes) this.group.add(m);
    this.kindOf = new Uint8Array(count);
    this.walkOf = new Array(count);
    this.scaleOf = new Float32Array(count);
    this.shadeOf = new Float32Array(count);
    this.lookY = new Float32Array(count);
    this.prevX = new Float32Array(count);
    this.prevZ = new Float32Array(count);
    this.paceOf = new Float32Array(count);
    this.runU = new Float32Array(count);
    this.lookP = new Float32Array(count);
    this.actOf = new Uint8Array(count);
    this.upAct = new Uint8Array(count);
    this.upW = new Float32Array(count);
    this.sway = new Float32Array(count);
    this.poseOf = new Uint8Array(count);
    this.sitW = new Float32Array(count);
    this.canSit = new Uint8Array(count);
    this.heed = new Uint8Array(count);
    this.crowdRec = new Float32Array(count * 8);
    this.crowdFrame = new Uint32Array(count);
    // Age and sex mix from the region's living population (data/regions.json).
    kinds.crowd.forEach((k, i) => {
      if (/padding|coat/.test(k.variant)) return;
      this.seatable.push(i);
      if (k.style !== 'child') this.drivers.push(i);
      if (/^m_suit/.test(k.variant)) this.uniformed.push(i);
    });
    if (!this.uniformed.length) this.uniformed = this.drivers.slice(0, 1);
    const weights = crowdWeights(region, kinds.crowd);
    const totalW = weights.reduce((a, b) => a + b, 0) || 1;
    this.speedOf = new Float32Array(count);
    this.ageOf = new Uint8Array(count);
    const mix = (i: number, k: number) => {
      let t = Math.imul(i + 1 + k * 7919, 0x9e3779b1);
      t = Math.imul(t ^ (t >>> 16), 0x85ebca6b);
      t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35);
      return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
    };
    const hh = (i: number, k: number) => (Math.imul(i + 1 + k * 7919, 2654435761) >>> 0) / 4294967296;
    const picks: { pick: number; key: number }[] = [];
    for (let i = 0; i < count; i++) {
      const r = hh(i, 0) * totalW;
      let acc = 0;
      let pick = 0;
      for (let k = 0; k < weights.length; k++) {
        acc += weights[k];
        if (r < acc) {
          pick = k;
          break;
        }
      }
      // The core keeps only the first N pedestrians out when the street is quiet: children and
      // older people sort towards the end, so they are the first to go home at night.
      const st = kinds.crowd[pick].style;
      // More than half the children keep the middle of the list: out by day with a grown-up
      // (sim/families.ts), and still gone at night.
      // (`mix`, not `hh`: hh(i, 5) follows hh(i, 0), which chose the body, so that a quiet street
      // was peopled by the first few kinds of the list only.)
      const key = st === 'child' && mix(i, 1) < 0.6 ? 0.25 + 0.4 * mix(i, 0) : mix(i, 0) * (st === 'child' ? 3 : st === 'old' ? 2 : 1);
      picks.push({ pick, key });
    }
    picks.sort((a, b) => a.key - b.key);
    for (let i = 0; i < count; i++) {
      const h = (k: number) => hh(i, k);
      this.kindOf[i] = picks[i].pick;
      const kind = kinds.crowd[this.kindOf[i]];
      const dec = pickDecade(region, kind.sex, kind.style, h(6));
      const age = DECADE[dec];
      this.ageOf[i] = DECADES.indexOf(dec);
      this.speedOf[i] = age.speed * (STYLE_SPEED[kind.style] ?? 1) * (0.94 + 0.12 * h(7));
      this.walkOf[i] = kind.walks[Math.floor(h(3) * kind.walks.length) % kind.walks.length];
      // Korean adults are a little shorter than the source avatars (1.80 m men, 1.74 m women),
      // and shorter again with age.
      this.scaleOf[i] = kind.style === 'child' ? 0.97 + 0.08 * h(1) : (kind.sex === 'f' ? 0.93 : 0.95) * age.height[kind.sex === 'f' ? 1 : 0] * (0.96 + 0.08 * h(1));
      const grey = Math.min(GREY_LEVELS, Math.round((age.grey * (0.7 + 0.6 * h(8))) * GREY_LEVELS));
      this.shadeOf[i] = 0.9 + 0.2 * h(2) + 2 * grey;
    }
  }

  update(dt: number, px: number, py: number, pz: number, yaw: number, speed: number, crowd: Float32Array, crowdY: Float32Array, camera: THREE.Camera) {
    this.frameNo++;
    // Protagonist: idle / walk / run blended by speed, gait cycles kept in step.
    const k = this.hero.kind;
    // The walk whose own pace is closest to the player's walking speed (1.55 m/s).
    const walk = k.walks.reduce((a, b) => (Math.abs(k.stride[b] / k.clipSecs[b] - 1.55) < Math.abs(k.stride[a] / k.clipSecs[a] - 1.55) ? b : a));
    const wMove = smooth(0.05, 0.7, speed);
    const wRun = smooth(1.75, 2.4, speed);
    const pose = this.heroPose;
    // Between the two gaits on either side of the speed (walk, jog, run, sprint), all in step.
    const gaits = k.gaits(walk);
    let gi = 0;
    while (gi < gaits.length - 2 && speed > gaits[gi + 1][1]) gi++;
    const [g0, v0] = gaits[gi], [g1, v1] = gaits[gi + 1] ?? gaits[gi];
    // (a walk is walked faster up to 1.75 m/s, then broken into a jog)
    const mix = gi === 0 ? wRun : THREE.MathUtils.clamp((speed - v0) / Math.max(0.1, v1 - v0), 0, 1);
    const stride = k.stride[g0] + (k.stride[g1] - k.stride[g0]) * mix;
    // Setting off: from the standing leg, the other foot already on its way through (left and right in turn).
    if (speed > 0.05 && this.heroStill > 0.15) this.heroU = this.heroU < 0.5 ? 0.78 : 0.28;
    this.heroStill = speed > 0.05 ? 0 : this.heroStill + dt;
    // In the air the stride hangs (legs held where they left the ground), never snapping to a phase.
    const rate = !pose || pose.freeze === null ? (speed * dt) / stride : dt * 0.3;
    this.heroU = (this.heroU + rate) % 1;
    this.idleU = (this.idleU + dt / k.clipSecs.idle) % 1;
    let a: number, b: number, bl: number;
    {
      const parts = [
        [...this.hero.rows('idle', this.idleU), 1 - wMove],
        [...this.hero.rows(g0, this.heroU), wMove * (1 - mix)],
        [...this.hero.rows(g1, this.heroU), wMove * mix],
      ].filter((q) => q[3] > 1e-3);
      if (parts.length === 1) [a, b, bl] = parts[0];
      else {
        if (this.heroRow < 0) this.heroRow = k.ragAlloc();
        k.mixRow(this.heroRow, parts, this.heroMix);
        [a, b, bl] = [this.heroRow, this.heroRow, 0];
      }
    }
    // Aiming / punching: the action pose over the gait (whole body; the hero stands to aim).
    const act = this.heroAction;
    if (act && act.w > 0.005 && k.clipFrames[act.clip]) {
      const one = bl > 0.5 ? b : a;
      const [ra] = this.hero.rows(act.clip, act.u);
      a = one;
      b = ra;
      bl = Math.min(1, act.w);
    }
    // Jumps, vaults, rolls and landings: blend towards the crouched pose.
    if (pose && pose.tuck > 0.005 && k.clipFrames.sit) {
      const one = bl > 0.5 ? b : a;
      const [sa] = this.hero.rows('sit', 0.25);
      a = one;
      b = sa;
      bl = Math.min(1, pose.tuck);
    }
    // Lean into turns (centripetal), stronger when running.
    const yawRate = dt > 0 ? wrap(yaw - this.lastYaw) / dt : 0;
    this.lastYaw = yaw;
    // Running, the body banks into the turn as the turn asks (tan = v w / g); walking hardly at all.
    this.lean = Q.lean ? ease(this.lean, THREE.MathUtils.clamp(-yawRate * speed * 0.05 * wRun, -0.2, 0.2), 6, dt) : 0;
    // Into it when setting off, back when pulling up.
    const gain = dt > 1e-4 ? THREE.MathUtils.clamp((speed - this.lastSpeed) / dt, -14, 8) : 0;
    this.lastSpeed = speed;
    this.surge = Q.lean && !(pose && pose.freeze !== null) ? ease(this.surge, gain > 0 ? gain * 0.016 : gain * 0.011, 7, dt) : 0;
    // Gaze follows the camera's view direction (looking where the player looks), within neck limits.
    camera.getWorldDirection(this.camDir);
    const camYaw = Math.atan2(this.camDir.x, this.camDir.z);
    let rel = wrap(camYaw - yaw);
    const facingCam = Math.abs(rel) > 2.3; // camera looks at his face: keep the head straight
    rel = facingCam ? 0 : THREE.MathUtils.clamp(rel, -1.2, 1.2) * 0.75;
    const pitch = facingCam ? 0 : THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(-this.camDir.y, -1, 1)) * 0.5 + 0.05, -0.35, 0.4);
    this.heroLookY = ease(this.heroLookY, rel * (1 - 0.5 * wRun), 5, dt);
    this.heroLookP = ease(this.heroLookP, pitch * (1 - 0.6 * wMove), 5, dt);
    this.nBlob = 0;
    this.hero.begin();
    if (this.heroAct) {
      const h = this.heroAct;
      const run = h.v > 2.6;
      this.actU = (this.actU + (h.v * dt) / (run ? k.stride.run : k.stride[walk])) % 1;
      let [wa] = h.v > 0.05 ? this.hero.rows(run ? 'run' : walk, this.actU) : this.hero.rows('idle', this.idleU);
      if (h.yank && k.clipFrames.yank) {
        // Hauling a driver out (play/oust.ts): the low and the high clip mixed for the seat's height.
        const { high, w } = h.yank, u = h.yank.u * (1 - 1 / k.clipFrames.yank);
        if (this.heroRow < 0) this.heroRow = k.ragAlloc();
        k.mixRow(this.heroRow, [[wa, wa, 0, 1 - w], [...this.hero.rows('yank', u), w * (1 - high)], [...this.hero.rows('yankh', u), w * high]], this.heroMix);
        wa = this.heroRow;
      }
      const [sa] = this.hero.rows(h.ride ? 'ride' : 'drive', this.idleU);
      this.hero.add(0, h.x, h.y, h.z, h.yaw, wa, sa, h.seat, 1, 1, 0, 0, h.lean ?? 0);
    } else if (this.heroSeat) {
      const st = this.heroSeat;
      const clip = st.sit && this.hero.kind.clipFrames.sit !== undefined ? 'sit' : st.crank !== undefined && this.hero.kind.clipFrames.cycle ? 'cycle' : st.ride ? 'ride' : 'drive';
      const [ra, rb, f] = this.hero.rows(clip, clip === 'cycle' ? st.crank! : this.idleU);
      this.hero.add(0, st.x, st.y - 0.5, st.z, st.yaw, ra, rb, f, 1, 1, 0, 0, st.lean ?? 0, st.ride ? -(st.pitch ?? 0) : 0, 0.5);
    } else if (this.heroBody.rag && this.heroBody.rag.ver > 0) {
      // Down as a ragdoll (or getting up from it).
      const hb = this.heroBody;
      const row = this.ragRow(hb.rag!, this.hero, a, b, bl);
      this.hero.add(0, hb.x, hb.y, hb.z, hb.yaw, row, row, 0, 1, 1);
      this.shade(hb.x, hb.y, hb.z, 1.25);
    } else if (this.heroDown) {
      const [ra] = this.hero.rows('idle', 0);
      this.hero.add(0, px, py + 0.14, pz, yaw, ra, ra, 0, 1, 1, 0, 0, Math.PI / 2);
    } else {
      // Moves add their own pitch (a roll turns right over).
      const pitch = this.surge + (pose?.pitch ?? 0);
      const use = this.heroUse;
      const uw = use && k.clipFrames[use.clip] ? Math.min(1, use.w) : 0;
      this.hero.add(0, px, py + (pose?.lift ?? 0), pz, yaw, a, b, bl, 1, 1, this.heroLookY * (1 - uw), this.heroLookP * (1 - uw), this.lean, pitch, pose && Math.abs(pose.pitch) > 0.5 ? 0.72 : 0.9);
      const hu = this.hu;
      hu.a = a;
      hu.b = b;
      hu.bl = bl;
      hu.w = uw;
      hu.ly = this.heroLookY * (1 - uw);
      hu.lp = this.heroLookP * (1 - uw);
      hu.frame = this.frameNo;
      if (use && uw > 0.001) {
        const n = k.clipFrames[use.clip];
        const u = use.once ? (Math.min(1, Math.max(0, use.u)) * (n - 1)) / n : use.u;
        [hu.ua, hu.ub, hu.ubl] = this.hero.rows(use.clip, u);
        this.hero.setUpper(hu.ua, hu.ub, hu.ubl, uw);
      }
      this.shade(px, py, pz);
    }
    const hw = this.heroWear;
    if (hw) this.hero.setWear(hw[0], hw[1], hw[2]);
    this.hero.end();

    // Crowd.
    this.gazeT += dt;
    this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.pm);
    const cx = camera.position.x;
    const cz = camera.position.z;
    for (const l of this.layers) l.begin();
    this.holdPool.push(...this.holds);
    this.holds.length = 0;
    this.nearPool.push(...this.near);
    this.near.length = 0;
    this.pushers.length = 0;
    let vis = 0;
    for (let i = 0; i < Math.min(this.count, this.active); i++) {
      const o = i * 4;
      const x = crowd[o];
      const z = crowd[o + 1];
      const pyaw = crowd[o + 2];
      // Glance at the protagonist when passing close by (within neck limits, ahead or beside):
      // about half of those not busy with something in their hands.
      const dxp = px - x, dzp = pz - z;
      const dp = Math.hypot(dxp, dzp);
      let wantY = 0, wantP = 0;
      const busy = this.actOf[i] !== 0 && this.actOf[i] !== 19 && this.actOf[i] !== 20;
      const heed = this.heed[i] !== 0;
      if (heed || (dp < 5.5 && dp > 0.4 && !busy && ((i * 0.754877) % 1) < 0.5)) {
        const relp = wrap(Math.atan2(dxp, dzp) - pyaw);
        if (Math.abs(relp) < (heed ? 2.4 : 1.9)) {
          wantY = THREE.MathUtils.clamp(relp, -1.1, 1.1);
          wantP = 0.08;
        }
      }
      if (!wantY && !busy) {
        // Otherwise the street itself: whatever nearby is worth a look, each person in turn.
        for (const s of this.interests) {
          const dxs = s.x - x, dzs = s.z - z;
          const ds = dxs * dxs + dzs * dzs;
          if (ds > s.r * s.r || ds < 4) continue;
          if ((i * 0.6180339 + this.gazeT * 0.07) % 1 > s.duty) continue;
          const rel = wrap(Math.atan2(dxs, dzs) - pyaw);
          if (Math.abs(rel) > 1.9) continue;
          wantY = THREE.MathUtils.clamp(rel, -1.1, 1.1);
          wantP = s.up ? -0.22 - 0.1 * Math.min(1, 30 / Math.sqrt(ds)) : 0.04;
          break;
        }
      }
      if (!wantY && !busy) {
        // Nothing in particular: now and then a glance to one side (a window, a sign) — rare, so
        // the street does not look like a crowd of people scanning about.
        const beat = this.gazeT * 0.09 + i * 0.37;
        const ph = beat % 1, n = Math.floor(beat) * 12.9898 + i * 78.233;
        const h = Math.abs(Math.sin(n) * 43758.5453) % 1;
        if (ph < 0.08 && h > 0.6) {
          wantY = (h > 0.675 ? 1 : -1) * (0.3 + 0.5 * ((h * 7.31) % 1));
          wantP = h > 0.86 ? 0.32 : 0.05;
        }
      }
      this.lookY[i] = ease(this.lookY[i], wantY, 3, dt);
      this.lookP[i] = ease(this.lookP[i], wantP, 3, dt);
      // Pace from the distance covered (a jump is a respawn, not a sprint).
      const moved = Math.hypot(x - this.prevX[i], z - this.prevZ[i]);
      this.prevX[i] = x;
      this.prevZ[i] = z;
      if (dt > 1e-4 && moved < 1.5) this.paceOf[i] = ease(this.paceOf[i], moved / dt, 8, dt);
      // (sitting down and getting up go on unseen: nobody lowers himself anew as the camera turns)
      const seated = this.poseOf[i] === SEATED;
      if (seated || this.sitW[i] > 0) this.sitW[i] = Math.min(1, Math.max(0, this.sitW[i] + (seated ? dt : -dt) / 0.9));
      this.sphere.center.set(x, 0.9, z);
      this.sphere.radius = 1.1;
      if (!this.frustum.intersectsSphere(this.sphere)) continue;
      const d = Math.hypot(x - cx, z - cz);
      if (d > 160 * Math.min(1.25, Q.lod + 0.3)) continue;
      const lod = d < 14 * Q.lod ? 0 : d < 40 * Q.lod ? 1 : 2;
      const layer = this.layers[this.kindOf[i]];
      const wc = this.walkOf[i];
      const u = crowd[o + 3] / (1.9 * layer.kind.stride[wc]);
      let [ra, rb, f] = layer.rows(wc, u);
      let y = crowdY[i] ?? 0;
      // Standing: weight on both feet, not frozen in mid-stride.
      const wMove = smooth(0.08, 0.6, this.paceOf[i]);
      if (wMove < 0.999) {
        const ui = this.gazeT / layer.kind.clipSecs.idle + ((i * 0.618) % 1);
        if (wMove < 0.001) [ra, rb, f] = layer.rows('idle', ui);
        else [rb, f] = [layer.rows('idle', ui)[0], 1 - wMove];
      }
      const pose = this.poseOf[i];
      if (this.sitW[i] > 0) {
        // Down onto a bench and up again (the core moves the hips over the seat meanwhile).
        const w = this.sitW[i];
        const e = w * w * (3 - 2 * w), us = this.gazeT / 10 + ((i * 0.618) % 1);
        if (e > 0.999) [ra, rb, f] = layer.rows('sit', us);
        else [rb, f] = [layer.rows('sit', us)[0], e];
        y += e * (BENCH_HIP - 0.5 * this.scaleOf[i]);
      }
      // A skip: off the ground at every step.
      if (pose === SKIPS) y += 0.07 * Math.abs(Math.sin(u * 2 * Math.PI));
      // Running for their lives: the run cycle at their pace, chest forward.
      const wRun = smooth(1.75, 2.3, this.paceOf[i]);
      let pitch = 0;
      if (wRun > 0.001) {
        const kd = layer.kind, pace = this.paceOf[i], fast = kd.clipFrames.jog ? (pace < (kd.speed.jog + kd.speed.run) / 2 ? 'jog' : pace < (kd.speed.run + kd.speed.sprint) / 2 ? 'run' : 'sprint') : 'run';
        // (in step with the walk it grows out of)
        if (this.runU[i] < 0) this.runU[i] = ((u % 1) + 1) % 1;
        this.runU[i] = (this.runU[i] + (pace * dt) / kd.stride[fast]) % 1;
        const r = layer.rows(fast, this.runU[i]);
        if (wRun > 0.999) [ra, rb, f] = r;
        else [rb, f] = [r[0], wRun];
        // Frightened, not out for a run: a little lower over the legs.
        pitch = 0.05 * wRun * (pace > 2.6 ? 1 : 0);
      } else this.runU[i] = -1;
      // What they do with their hands: an upper-body clip eased in and out (one act at a time; a
      // new one waits for the old to be put away). Not while running, not far off.
      const want = wRun > 0.05 ? 0 : this.actOf[i];
      if (this.upAct[i] !== want) {
        this.upW[i] = Math.max(0, this.upW[i] - dt * 3);
        if (this.upW[i] <= 0) this.upAct[i] = want;
      } else this.upW[i] = Math.min(1, this.upW[i] + dt * 2.5);
      // (a bicycle walked along is there from the first)
      if (want === ACT.push || want === ACT.roll) [this.upAct[i], this.upW[i]] = [want, 1];
      const act = this.upAct[i], uclip = ACT_CLIP[act];
      if (act === ACT.push && want === act) this.pushers.push({ i, x, y, z, yaw: pyaw });
      const uw = uclip && lod < 2 && layer.kind.clipFrames[uclip] ? this.upW[i] : 0;
      const kLook = heed ? 1 : 1 - uw * 0.85;
      // A drunk walk home sways from side to side (sim/streetlife.ts sets `sway`).
      layer.girth = 0.94 + 0.1 * ((i * 0.7548776662) % 1);
      layer.add(lod, x, y, z, pyaw, ra, rb, f, this.scaleOf[i], this.shadeOf[i], lod < 2 ? this.lookY[i] * (1 - wRun) * kLook : 0, lod < 2 ? this.lookP[i] * kLook : 0, this.sway[i] ? this.sway[i] * Math.sin(this.gazeT * 1.7 + i) : 0, pitch, 0.9);
      layer.girth = 1;
      if (this.wearFn) this.wearCrowd(layer, i);
      const cr = this.crowdRec, co = i * 8;
      cr[co] = ra;
      cr[co + 1] = rb;
      cr[co + 2] = f;
      cr[co + 6] = 0;
      cr[co + 7] = pitch;
      this.crowdFrame[i] = this.frameNo;
      if (uw > 0.001) {
        const [ua, ub, ubl] = layer.rows(uclip!, this.gazeT / (layer.kind.clipSecs[uclip!] || 3) + ((i * 0.618) % 1));
        layer.setUpper(ua, ub, ubl, uw);
        cr[co + 3] = ua;
        cr[co + 4] = ub;
        cr[co + 5] = ubl;
        cr[co + 6] = uw;
        if (lod === 0 && d < 16) this.hold(ACT_PROP[act], layer, ra, rb, f, ua, ub, ubl, uw, i * 0.618);
      } else if (lod === 0 && d < 16 && (act === 19 || act === 20)) this.hold(ACT_PROP[act], layer, ra, rb, f, 0, 0, 0, 0, i * 0.618);
      // (a body whose pictures are still on their way is not drawn: nor is its hair or its bag)
      if (layer.kind.ready && d < this.nearR && this.near.length < this.nearMax && lod < 2) {
        const p = this.nearPool.pop() ?? ({ h: { m: new THREE.Matrix4() } as Hold } as NearBy), wo = this.wearOf;
        const h = p.h, mask = wo ? wo[i * 3] : 0;
        h.kind = layer.kind;
        h.a = ra;
        h.b = rb;
        h.bl = f;
        h.ua = cr[co + 3];
        h.ub = cr[co + 4];
        h.ubl = cr[co + 5];
        h.w = uw;
        h.m.copy(layer.lastM);
        p.i = i;
        p.yaw = this.lookY[i] * (1 - wRun) * kLook;
        p.pitch = this.lookP[i] * kLook;
        p.grey = this.shadeOf[i] > 1.5;
        p.costume = !!layer.costume;
        [p.hat, p.thick] = this.wornOver?.(mask) ?? [false, 0];
        this.near.push(p);
      }
      if (d < 60) this.shade(x, crowdY[i] ?? 0, z, this.scaleOf[i]);
      vis++;
    }
    for (const l of this.layers) l.end();
    this.visible = vis;
  }

  /**
   * Vehicle occupants, after update() and after the cars moved this frame: (x, hip y, z, yaw,
   * seed, pose) with pose 0 drive, 1 sit, 2 stand (bus aisle; y is then the floor).
   */
  /**
   * The body a seated or standing vehicle occupant with this seed is drawn in (addRiders), so a
   * walker who sits down, or gets up, keeps the same person's looks.
   */
  riderLook(seed: number): { kind: number; scale: number; shade: number } | null {
    const pool = this.seatable;
    if (!pool.length) return null;
    const kind = pool[Math.floor(seed * 9973) % pool.length];
    const k = this.layers[kind].kind;
    const scale = (k.style === 'child' ? 0.95 : k.sex === 'f' ? 0.93 : 0.95) * (0.97 + 0.06 * ((seed * 7.31) % 1));
    return { kind, scale, shade: 0.9 + 0.2 * ((seed * 3.7) % 1) + (k.style === 'old' ? 2 * (GREY_LEVELS - 1) : 0) };
  }

  /** The same for whoever is at the wheel (or astride), with the clothes they are drawn in. */
  driverLook(seed: number): { kind: number; scale: number; shade: number; wear?: readonly [number, number, number] } | null {
    const pool = this.drivers;
    if (!pool.length) return null;
    const kind = pool[Math.floor(seed * 9973) % pool.length];
    const k = this.layers[kind].kind;
    const scale = (k.sex === 'f' ? 0.93 : 0.95) * (0.97 + 0.06 * ((seed * 7.31) % 1));
    return { kind, scale, shade: 0.9 + 0.2 * ((seed * 3.7) % 1), wear: this.wearFn?.(kind, seed, 'driver') ?? undefined };
  }

  /** Who can be drawn on a bench: 1 each (the bulky winter coats have no seated shape). */
  sitters(): Uint8Array {
    for (let i = 0; i < this.count; i++) this.canSit[i] = (this.seatable.includes(this.kindOf[i]) || this.sitsToo.has(this.kindOf[i])) && this.layers[this.kindOf[i]].kind.clipFrames.sit !== undefined ? 1 : 0;
    return this.canSit;
  }

  /** Sex, build and age group of crowd pedestrian `i` (who is elderly, who is a middle-aged man). */
  profileOf(i: number): { sex: 'm' | 'f'; style: string; age: Decade } {
    const k = this.layers[this.kindOf[i]]?.kind;
    return { sex: k?.sex ?? 'm', style: k?.style ?? 'adult', age: DECADES[this.ageOf[i]] ?? '30s' };
  }

  /**
   * A body of the given build for someone who was never in the crowd (a passenger in the train
   * car), grey-haired when old. Null until such a body has its textures.
   */
  lookFor(style: string, seed: number, sex?: 'm' | 'f'): { kind: number; scale: number; shade: number } | null {
    const pool: number[] = [];
    this.layers.forEach((l, i) => {
      if (l.kind.style === style && (!sex || l.kind.sex === sex) && l.kind.ready) pool.push(i);
    });
    if (!pool.length) return null;
    const kind = pool[Math.floor(seed * 9973) % pool.length];
    const k = this.layers[kind].kind;
    const old = style === 'old';
    const scale = (k.sex === 'f' ? 0.93 : 0.95) * (old ? 0.95 : 1) * (0.97 + 0.06 * ((seed * 7.31) % 1));
    const grey = old ? GREY_LEVELS - 1 : 0;
    return { kind, scale, shade: 0.9 + 0.2 * ((seed * 3.7) % 1) + 2 * grey };
  }

  /** The body pedestrian `i` wears, for a walker that takes their place (hit, running away). */
  lookOf(i: number) {
    return { kind: this.kindOf[i], scale: this.scaleOf[i], shade: this.shadeOf[i], crowdI: i };
  }

  /**
   * People on foot outside the crowd (police officers chasing the player): idle / walk / run
   * blended by speed like the protagonist. `u` (gait phase) is advanced here. Call after
   * update() and before addRiders(), which closes the layers.
   */
  /** The body a walker is drawn in (null: not yet, its textures are still coming). */
  private walkerLayer(w: Walker): HumanLayer | null {
    if (w.kind !== undefined && this.layers[w.kind]) {
      // The same body they wore in the crowd (not drawn until its textures are in, like the crowd).
      const layer = this.layers[w.kind];
      return layer.kind.ready ? layer : null;
    }
    if (w.civ) {
      const civs = this.layers.filter((l, i) => !this.uniformed.includes(i) && l.kind.ready && l.kind.style !== 'child');
      return civs.length ? civs[Math.floor(w.seed * 9973) % civs.length] : null;
    }
    return this.uniformed.length ? this.layers[this.uniformed[Math.floor(w.seed * 9973) % this.uniformed.length]] : null;
  }

  /** Note how a walker was just drawn on `layer` (the pose a ragdoll would start from). */
  private note(w: Walker, layer: HumanLayer, a: number, b: number, bl: number, ua = 0, ub = 0, ubl = 0, uw = 0) {
    let r = this.rec.get(w);
    if (!r) this.rec.set(w, (r = { layer, a, b, bl, ua, ub, ubl, uw, m: new THREE.Matrix4(), frame: 0 }));
    Object.assign(r, { layer, a, b, bl, ua, ub, ubl, uw, frame: this.frameNo });
    r.m.copy(layer.lastM);
  }

  private poseHold = { m: new THREE.Matrix4() } as Hold;
  private poseM = new THREE.Matrix4();
  /**
   * A walker's bones as drawn last frame (rest model space -> world, 3 x 4 row-major, 12 floats
   * a bone, scale included) into `out`, for a ragdoll starting from them; null when its body is
   * not drawn yet. Pedestrians just taken from the crowd start from their crowd pose.
   */
  pose(w: Walker, out: Float32Array): RagRest | null {
    const H = this.poseHold, M = this.poseM;
    let layer: HumanLayer | null = null;
    let speed = w.v || 0;
    H.ua = H.ub = H.ubl = H.w = 0;
    const recent = (f: number) => f > 0 && f >= this.frameNo - 2;
    const ci = (w as { i?: number }).i ?? w.crowdI ?? -1;
    const r = w.hero ? null : this.rec.get(w);
    if (w.hero) {
      layer = this.hero;
      const h = this.hu;
      if (recent(h.frame)) {
        Object.assign(H, { a: h.a, b: h.b, bl: h.bl, ua: h.ua, ub: h.ub, ubl: h.ubl, w: h.w });
        M.copy(this.hero.lastM);
      } else {
        const [ra] = layer.rows('idle', 0);
        Object.assign(H, { a: ra, b: ra, bl: 0 });
        instanceMatrix(M, w.x, w.y, w.z, w.yaw, 1);
      }
    } else if (r && recent(r.frame)) {
      layer = r.layer;
      Object.assign(H, { a: r.a, b: r.b, bl: r.bl, ua: r.ua, ub: r.ub, ubl: r.ubl, w: r.uw });
      M.copy(r.m);
    } else if (ci >= 0 && ci < this.count && recent(this.crowdFrame[ci])) {
      layer = this.layers[this.kindOf[ci]];
      const cr = this.crowdRec, o = ci * 8;
      Object.assign(H, { a: cr[o], b: cr[o + 1], bl: cr[o + 2], ua: cr[o + 3], ub: cr[o + 4], ubl: cr[o + 5], w: cr[o + 6] });
      instanceMatrix(M, w.x, w.y, w.z, w.yaw, w.scale, 0, cr[o + 7], 0.9);
      speed = Math.max(speed, this.paceOf[ci]);
    } else {
      layer = this.walkerLayer(w);
      if (!layer) return null;
      const [ra] = layer.rows('idle', 0);
      Object.assign(H, { a: ra, b: ra, bl: 0 });
      instanceMatrix(M, w.x, w.y, w.z, w.yaw, w.scale);
    }
    if (!layer || !layer.kind.ready) return null;
    const k = layer.kind;
    H.kind = k;
    H.m.copy(M);
    const B = this.gm[0];
    for (let b = 0; b < k.nb && b < 20; b++) {
      this.holdBone(H, b, B);
      const e = B.elements, o = b * 12;
      out[o] = e[0];
      out[o + 1] = e[4];
      out[o + 2] = e[8];
      out[o + 3] = e[12];
      out[o + 4] = e[1];
      out[o + 5] = e[5];
      out[o + 6] = e[9];
      out[o + 7] = e[13];
      out[o + 8] = e[2];
      out[o + 9] = e[6];
      out[o + 10] = e[10];
      out[o + 11] = e[14];
    }
    return { nb: k.nb, piv: k.pivots, ends: k.ends, speed };
  }

  /**
   * The animation texture row a ragdoll is drawn from on `layer` (its matrices uploaded when they
   * changed). Getting up, the row is blended here from the ragdoll's pose through a crouch to the
   * standing rows (a, b, bl) the walker would otherwise be drawn in.
   */
  private ragRow(rag: RagView, layer: HumanLayer, a: number, b: number, bl: number): number {
    const k = layer.kind;
    let e = this.ragRows.get(rag);
    if (e && e.kind !== k) {
      e.kind.ragRelease(e.row);
      e = undefined;
    }
    if (!e) this.ragRows.set(rag, (e = { kind: k, row: k.ragAlloc(), ver: -1, seen: 0 }));
    e.seen = this.frameNo;
    if (rag.rise >= 0) {
      this.riseBones(rag, layer, a, b, bl, this.ragBuf);
      k.ragWrite(e.row, this.ragBuf);
      e.ver = -1;
    } else if (e.ver !== rag.ver) {
      k.ragWrite(e.row, rag.bones);
      e.ver = rag.ver;
    }
    return e.row;
  }

  private rbM = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
  private rbQ = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
  private rbV = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  /**
   * Getting up: per bone, from the ragdoll's pose (rotation slerped, joint moved in a line) to a
   * crouch (on the back: sitting up into a squat; face down: deeper, onto the knees and hands)
   * in the first half, then to standing.
   */
  private riseBones(rag: RagView, layer: HumanLayer, a: number, b: number, bl: number, out: Float32Array) {
    const k = layer.kind, t = k.anim.image.data as Float32Array, n = k.nb * 3 * 4, piv = k.pivots;
    const u = Math.min(1, Math.max(0, rag.rise));
    const [Mc, Ma, Mb, Rel] = this.rbM;
    const [qa, qb] = this.rbQ;
    const [pa, pb, rest] = this.rbV;
    // The crouch: idle and sit blended as drawn for someone cowering, pitched forward about the knees.
    const [ia] = layer.rows('idle', 0);
    const sa = k.clipFrames.sit ? layer.frame('sit', 0) : ia;
    const pitch = rag.prone ? 0.95 : 0.5, low = rag.prone ? 0.2 : 0.1, pv = 0.45;
    Rel.makeTranslation(0, pv - low, 0).multiply(Mc.makeRotationX(pitch)).multiply(Ma.makeTranslation(0, -pv, 0));
    const first = u < 0.5;
    const s0 = first ? u / 0.5 : (u - 0.5) / 0.5;
    const s = s0 * s0 * (3 - 2 * s0);
    const row = (r0: number, r1: number, f: number, bone: number, M: THREE.Matrix4) => {
      const i0 = r0 * n + bone * 12, i1 = r1 * n + bone * 12;
      const g = (j: number) => t[i0 + j] * (1 - f) + t[i1 + j] * f;
      return M.set(g(0), g(1), g(2), g(3), g(4), g(5), g(6), g(7), g(8), g(9), g(10), g(11), 0, 0, 0, 1);
    };
    for (let bone = 0; bone < k.nb && bone < 20; bone++) {
      rest.set(piv[bone * 3], piv[bone * 3 + 1], piv[bone * 3 + 2]);
      const crouch = (M: THREE.Matrix4) => row(ia, sa, 0.72, bone, M).premultiply(Rel);
      if (first) {
        const o = bone * 12, B = rag.bones;
        Ma.set(B[o], B[o + 1], B[o + 2], B[o + 3], B[o + 4], B[o + 5], B[o + 6], B[o + 7], B[o + 8], B[o + 9], B[o + 10], B[o + 11], 0, 0, 0, 1);
        crouch(Mb);
      } else {
        crouch(Ma);
        row(a, b, bl, bone, Mb);
      }
      qa.setFromRotationMatrix(Ma);
      qb.setFromRotationMatrix(Mb);
      pa.copy(rest).applyMatrix4(Ma);
      pb.copy(rest).applyMatrix4(Mb);
      qa.slerp(qb, s);
      pa.lerp(pb, s);
      Mc.makeRotationFromQuaternion(qa);
      const e = Mc.elements;
      const o = bone * 12;
      out[o] = e[0];
      out[o + 1] = e[4];
      out[o + 2] = e[8];
      out[o + 3] = pa.x - (e[0] * rest.x + e[4] * rest.y + e[8] * rest.z);
      out[o + 4] = e[1];
      out[o + 5] = e[5];
      out[o + 6] = e[9];
      out[o + 7] = pa.y - (e[1] * rest.x + e[5] * rest.y + e[9] * rest.z);
      out[o + 8] = e[2];
      out[o + 9] = e[6];
      out[o + 10] = e[10];
      out[o + 11] = pa.z - (e[2] * rest.x + e[6] * rest.y + e[10] * rest.z);
    }
  }

  addWalkers(dt: number, list: readonly Walker[], camera: THREE.Camera) {
    for (const w of list) {
      const layer = this.walkerLayer(w);
      if (!layer) continue;
      const k = layer.kind;
      const walk = k.walks[0];
      const wMove = smooth(0.08, 0.6, w.v);
      const wRun = smooth(1.75, 2.3, w.v);
      const fast = !k.clipFrames.jog ? 'run' : w.v < (k.speed.jog + k.speed.run) / 2 ? 'jog' : w.v < (k.speed.run + k.speed.sprint) / 2 ? 'run' : 'sprint';
      const stride = k.stride[walk] + (k.stride[fast] - k.stride[walk]) * wRun;
      w.u = (w.u + (w.v * dt) / stride) % 1;
      let a: number, b: number, bl: number;
      if (wRun > 0.999) [a, b, bl] = layer.rows(fast, w.u);
      else if (wRun > 0.001) {
        [a] = layer.rows(walk, w.u);
        [b] = layer.rows(fast, w.u);
        bl = wRun;
      } else if (wMove < 0.999) {
        [a] = layer.rows('idle', (this.seatT / k.clipSecs.idle + w.seed) % 1);
        [b] = layer.rows(walk, w.u);
        bl = wMove;
      } else [a, b, bl] = layer.rows(walk, w.u);
      const d = Math.hypot(w.x - camera.position.x, w.z - camera.position.z);
      const lod = d < 14 * Q.lod ? 0 : d < 40 * Q.lod ? 1 : 2;
      const shade = (w.shade ?? 1) + (w.civ ? 0 : POLICE_FLAG);
      // Going over: an explicit fall, or eased here for walkers that only say `down`.
      let fall = w.fall;
      if (fall === undefined) {
        const p = THREE.MathUtils.clamp((this.fallOf.get(w) ?? 0) + (w.down ? dt * 2.2 : -dt * 1.4), 0, 1);
        this.fallOf.set(w, p);
        // Gathering speed as it goes over (gravity), and slow to start getting up.
        fall = p * p;
      }
      const sit = k.clipFrames.sit ? layer.rows('sit', 0)[0] : a;
      if (w.rag && w.rag.ver > 0) {
        // A ragdoll (play/ragdoll.ts): its own bone matrices from a row of the animation texture.
        this.fallOf.set(w, 0);
        const row = this.ragRow(w.rag, layer, a, b, bl);
        layer.add(lod, w.x, w.y, w.z, w.yaw, row, row, 0, w.scale, shade);
        this.wearWalker(layer, w);
        this.shade(w.x, w.y, w.z, w.scale * 1.25);
        this.visible++;
        continue;
      }
      if (w.air !== undefined && k.clipFrames.flail) {
        // In the air: limbs flailing, the whole body tumbling about the hips.
        w.u = (w.u + dt / k.clipSecs.flail) % 1;
        const [fa, fb, fbl] = layer.rows('flail', w.u + w.seed);
        layer.add(lod, w.x, w.y + w.air, w.z, w.yaw, fa, fb, fbl, w.scale, shade, 0, 0, w.roll ?? 0, w.spin || 1e-4, 0.95);
        this.wearWalker(layer, w);
        this.shade(w.x, w.y, w.z, w.scale * 1.2);
        this.visible++;
        continue;
      }
      if (fall > 0.001) {
        // Going over about the feet, onto the back or the front (`fall` is the angle, 0 standing,
        // 1 flat), the limbs going limp into one of the sprawled poses as the body comes down.
        const prone = w.prone ?? (w.seed * 13.1) % 1 < 0.5;
        const pose = w.pose ?? (prone ? 2 : 0) + ((w.seed * 7.7) % 1 < 0.5 ? 1 : 0);
        const lie = k.clipFrames.sprawl ? layer.frame('sprawl', pose) : sit;
        const [ra] = layer.rows('idle', 0);
        const limp = smooth(0.05, 0.75, fall);
        const ang = (prone ? 1 : -1) * (Math.PI / 2) * fall;
        // Lying a little over on one side; the body's thickness lifts it off the floor.
        const roll = (((w.seed * 31.7) % 1) - 0.5) * 0.24 * fall;
        layer.add(lod, w.x, w.y + 0.12 * w.scale * Math.sin((Math.PI / 2) * fall), w.z, w.yaw, fall < 0.3 ? a : ra, lie, limp, w.scale, shade, 0, 0, roll, ang || 1e-4, 0);
        this.wearWalker(layer, w);
        this.visible++;
        continue;
      }
      const flinch = w.flinch ?? 0, cower = w.cower ?? 0;
      const up = w.upper && w.upper.w > 0.005 && k.clipFrames[w.upper.clip] ? w.upper : null;
      if (cower > 0.001) {
        // Crouched small with the head tucked down (or crouched over someone, pinning them).
        const [ra] = layer.rows('idle', (this.seatT / k.clipSecs.idle + w.seed) % 1);
        layer.add(lod, w.x, w.y - 0.1 * cower * w.scale, w.z, w.yaw, ra, sit, 0.72 * cower, w.scale, shade, 0, up ? 0 : 0.7 * cower, 0, up ? 0.15 * cower : 0.5 * cower, 0.45);
        this.wearWalker(layer, w);
        if (up) {
          const [ua, ub, ubl] = layer.rows(up.clip, up.u);
          layer.setUpper(ua, ub, ubl, Math.min(1, up.w));
          this.note(w, layer, ra, sit, 0.72 * cower, ua, ub, ubl, Math.min(1, up.w));
        } else this.note(w, layer, ra, sit, 0.72 * cower);
      } else if (up && flinch < 0.3) {
        // Walking or standing with something going on in the hands (a phone, a guard, a grab).
        layer.add(lod, w.x, w.y, w.z, w.yaw, a, b, bl, w.scale, shade, w.look?.[0] ?? 0, w.look?.[1] ?? 0, 0, 0.14 * wRun, 0.9);
        this.wearWalker(layer, w);
        const [ua, ub, ubl] = layer.rows(up.clip, up.u);
        layer.setUpper(ua, ub, ubl, Math.min(1, up.w));
        this.note(w, layer, a, b, bl, ua, ub, ubl, Math.min(1, up.w));
        if (w.prop && lod === 0) this.hold(w.prop, layer, a, b, bl, ua, ub, ubl, Math.min(1, up.w), w.seed);
      } else if (flinch > 0.001) {
        // Jolted back from the blow: chest and head thrown back, the stride broken.
        const [ra] = layer.rows('idle', 0);
        layer.add(lod, w.x, w.y, w.z, w.yaw, a, ra, Math.min(1, bl + flinch), w.scale, shade, 0, -0.4 * flinch, 0.08 * flinch * (w.side ?? 1), -0.24 * flinch, 0.9);
        this.wearWalker(layer, w);
        this.note(w, layer, a, ra, Math.min(1, bl + flinch));
      } else if (w.act && w.act.w > 0.005 && k.clipFrames[w.act.clip]) {
        // An action over the gait, as the protagonist's (see heroAction). `once`: played through
        // a single time (u 0..1 from the first frame to the last, no wrap back to the start).
        const n = k.clipFrames[w.act.clip];
        const u = w.act.once ? (Math.min(1, Math.max(0, w.act.u)) * (n - 1)) / n : w.act.u;
        const [ra, rb, rf] = layer.rows(w.act.clip, u);
        const ar = rf > 0.5 ? rb : ra;
        const g = bl > 0.5 ? b : a, wt = Math.min(1, w.act.w);
        layer.add(lod, w.x, w.y, w.z, w.yaw, g, ar, wt, w.scale, shade, 0, 0, 0, 0.14 * wRun, 0.9);
        this.wearWalker(layer, w);
        this.drawn.set(w, { layer, a: g, b: ar, bl: wt, clip: w.act.clip, frame: this.frameNo });
        this.note(w, layer, g, ar, wt);
      } else {
        layer.add(lod, w.x, w.y, w.z, w.yaw, a, b, bl, w.scale, shade, w.look?.[0] ?? 0, w.look?.[1] ?? 0, 0, 0.14 * wRun, 0.9);
        this.wearWalker(layer, w);
        this.note(w, layer, a, b, bl);
      }
      this.shade(w.x, w.y, w.z, w.scale);
      this.visible++;
    }
  }

  /** Note someone just drawn on `layer` as holding `prop` (rows as drawn). */
  private hold(prop: Prop, layer: HumanLayer, a: number, b: number, bl: number, ua: number, ub: number, ubl: number, w: number, seed: number) {
    if (!prop || this.holds.length >= 48 || !layer.kind.ready) return;
    const h = this.holdPool.pop() ?? ({ m: new THREE.Matrix4() } as Hold);
    h.prop = prop;
    h.kind = layer.kind;
    h.a = a;
    h.b = b;
    h.bl = bl;
    h.ua = ua;
    h.ub = ub;
    h.ubl = ubl;
    h.w = w;
    h.seed = seed;
    h.m.copy(layer.lastM);
    this.holds.push(h);
  }

  private hm2 = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
  /**
   * Bone `bone` of someone noted in `holds` as drawn (the gait with the upper-body clip
   * re-seated on it, as the vertex shader does), model -> world, into `out`.
   */
  holdBone(h: Hold, bone: number, out: THREE.Matrix4): THREE.Matrix4 {
    return this.poseBone(h, bone, out).premultiply(h.m);
  }
  /** The same in the body's own space. */
  private poseBone(h: Hold, bone: number, out: THREE.Matrix4): THREE.Matrix4 {
    const k = h.kind;
    this.rowsM(k, h.a, h.b, h.bl, bone, out);
    if (h.w > 0.001 && bone > 1.5 && bone < 13.5) {
      const [G1, C1, C] = this.hm2;
      this.rowsM(k, h.a, h.b, h.bl, 1, G1);
      this.rowsM(k, h.ua, h.ub, h.ubl, 1, C1);
      this.rowsM(k, h.ua, h.ub, h.ubl, bone, C);
      G1.multiply(C1.invert()).multiply(C);
      const g = out.elements, u = G1.elements;
      for (let i = 0; i < 16; i++) g[i] = g[i] * (1 - h.w) + u[i] * h.w;
    }
    return out;
  }

  /** Hand `side` (0 left, 1 right) of someone in `holds`: grip point, fingers and palm directions (world). */
  holdHand(h: Hold, side: number, p: THREE.Vector3, f: THREE.Vector3, palm: THREE.Vector3) {
    const hold = h.kind.hold[side];
    const G = this.holdBone(h, hold.bone, this.gm[2]);
    p.copy(hold.grip).applyMatrix4(G);
    f.copy(hold.fingers).transformDirection(G);
    palm.copy(hold.palm).transformDirection(G);
  }

  /** What a wear mask puts on the head and how thick it is on the back (render/garment/crowd.ts). */
  wornOver: ((mask: number) => [hat: boolean, thick: number]) | null = null;

  /** The head of someone in `near` as drawn, turned as they look, rest model space -> world. */
  headOf(p: NearBy, out: THREE.Matrix4): THREE.Matrix4 {
    const k = p.h.kind;
    this.poseBone(p.h, k.eye.bone, out);
    if (Math.abs(p.yaw) + Math.abs(p.pitch) > 0.002) {
      const [T, N] = this.npM, np = this.npV.copy(k.neckPivot).applyMatrix4(this.poseBone(p.h, 4, N));
      T.makeRotationFromEuler(this.npE.set(p.pitch, p.yaw, 0, 'YXZ'));
      N.makeTranslation(-np.x, -np.y, -np.z);
      out.premultiply(N).premultiply(T).premultiply(N.makeTranslation(np.x, np.y, np.z));
    }
    return out.premultiply(p.h.m);
  }
  private npV = new THREE.Vector3();
  private npE = new THREE.Euler();
  private npM = [new THREE.Matrix4(), new THREE.Matrix4()];

  /** What the protagonist wears (render/outfit.ts): slot mask and colourway picks; null: the model's own. */
  heroWear: [number, number, number] | null = null;
  /**
   * The crowd's clothes (render/garment/crowd.ts, once its wardrobe meshes are built): what a body
   * of crowd kind `kind` wears for a person with this seed (and role), the same every time.
   */
  wearFn: ((kind: number, seed: number, role?: string) => readonly [number, number, number] | null) | null = null;
  private wearOf: Float32Array | null = null;
  /** Forget the crowd's picks (the wardrobe changed). */
  resetWear() {
    this.wearOf?.fill(-1);
  }
  /**
   * Forget the picks of everyone not drawn last frame (what people wear changed with the weather):
   * the ones in view keep their clothes until they are out of sight, so nobody changes on screen.
   */
  /** Whether crowd person `i` was drawn last frame (debug shots). */
  crowdDrawn(i: number): boolean {
    return this.crowdFrame[i] === this.frameNo;
  }
  resetWearHidden() {
    const wo = this.wearOf;
    if (!wo) return;
    for (let i = 0; i < this.count; i++) if (this.crowdFrame[i] !== this.frameNo) wo[i * 3] = -1;
  }

  // Bulky winter bodies (the models made in padded and wool coats) and the substitute each person
  // in one takes as it warms: same sex and age group, seeded per person (render/garment/crowd.ts
  // dresses the rest by the weather).
  private baseKind: Uint8Array | null = null;
  private subKind: Int16Array | null = null;
  /** Debug: how many people now wear a substitute body. */
  swapped = 0;
  /**
   * The weather (sim/weatherlife.ts): at a felt `temp` (°C) above each person's own threshold
   * (9..19 °C) someone in a padded or wool-coat body walks in another body of the same sex and age
   * group, and back as it cools. Only people out of view change.
   */
  seasonSwap(temp: number) {
    const n = Math.min(this.count, this.kindOf.length);
    if (!this.baseKind) {
      this.waitWarm(temp, n);
      this.baseKind = this.kindOf.slice();
      this.subKind = new Int16Array(n).fill(-1);
      const bulky = this.layers.map((l) => /padding|coat/.test(l.kind.variant));
      for (let i = 0; i < n; i++) {
        const k = this.baseKind[i];
        if (!bulky[k]) continue;
        const me = this.layers[k].kind;
        const alt = this.layers.map((l, j) => j).filter((j) => !bulky[j] && this.layers[j].kind.sex === me.sex && this.layers[j].kind.style === me.style);
        if (alt.length) this.subKind[i] = alt[Math.floor(((Math.imul(i + 17, 2654435761) >>> 0) / 4294967296) * alt.length) % alt.length];
      }
    }
    this.felt = temp;
    const sub = this.subKind!, base = this.baseKind;
    let on = 0;
    for (let i = 0; i < n; i++) {
      if (sub[i] < 0) continue;
      const thr = 9 + 10 * ((Math.imul(i + 911, 2246822519) >>> 0) / 4294967296);
      const want = temp > thr ? sub[i] : base[i];
      if (want !== base[i]) on++;
      if (this.kindOf[i] === want || this.crowdFrame[i] === this.frameNo) continue;
      this.setKind(i, want);
    }
    this.swapped = on;
  }

  /**
   * On a cool day nobody is out in the summer clothes a body was made in: until its wardrobe is
   * built (render/garment/crowd.ts, a body at a time after the start) whoever has such a body goes
   * about in one with warm clothes of its own, and takes theirs, out of view, when it is dressed.
   */
  private waitWarm(temp: number, n: number) {
    if (temp >= COOL) return;
    const L = this.layers, ok = L.map((l) => WARM_BODY.test(l.kind.variant));
    for (let i = 0; i < n; i++) {
      const k = this.kindOf[i], me = L[k].kind;
      if (ok[k] || this.dressed?.has(k)) continue;
      const as = (f: (o: HumanKind) => boolean) => L.map((_, j) => j).filter((j) => ok[j] && f(L[j].kind));
      let to = as((o) => o.sex === me.sex && o.style === me.style);
      if (!to.length && me.style !== 'child') to = as((o) => o.sex === me.sex && o.style !== 'child');
      if (!to.length) continue;
      (this.waiting ??= new Int16Array(this.count).fill(-1))[i] = k;
      this.setKind(i, to[(Math.imul(i + 29, 0x9e3779b1) >>> 0) % to.length]);
    }
  }
  private waiting: Int16Array | null = null;

  /** Bodies with a wardrobe (render/garment/crowd.ts); null while nobody has clothes of their own. */
  dressed: Set<number> | null = null;
  private felt = 5;
  private sitsToo = new Set<number>();
  private spreadAt = 0;
  private faces: string[] = [];

  /** One more crowd body (loadMoreKinds): drawn once `spread` gives it to people out of view. */
  addKind(k: HumanKind) {
    const i = this.layers.length;
    const l = new HumanLayer(k, 96, 2, true, false);
    this.layers.push(l);
    for (const m of l.meshes) this.group.add(m);
    // (not in the pools riders are picked from by seed: every rider would change at once)
    if (k.clipFrames.sit !== undefined) this.sitsToo.add(i);
  }

  /** Bodies again in a costume (`pal`: its far-off colours); given to nobody but where `costumeAt` says. Their numbers. */
  addCostume(what: 'hanbok', pal: THREE.Texture): number[] {
    const out: number[] = [];
    for (const v of ['f_tied', 'f_bun', 'f_knot', 'f_long', 'm_fringe', 'm_oxford', 'm_young']) {
      const of = this.layers.find((l) => l.kind.variant === v && !l.costume);
      if (!of) continue;
      this.addKind(of.kind);
      const l = this.layers[this.layers.length - 1];
      l.costume = what;
      for (const m of l.meshes) ((m.material as THREE.Material).userData.wearPal = pal), ((m.material as THREE.Material).needsUpdate = true);
      out.push(this.layers.length - 1);
    }
    return out;
  }
  /** What share of the young and grown-up go about in costume at a place (0 nearly everywhere). */
  costumeAt: ((x: number, z: number) => number) | null = null;

  /**
   * No twins in one view: a few people out of view at a time are given the body (of their sex and
   * age) least seen about them, faces shared by several bodies counted too, and a share of them
   * a visitor's by the place (sim/regions.ts). `cv` is the crowd: x, z, yaw, phase each.
   */
  spread(cv: Float32Array) {
    const n = Math.min(this.count, this.active, cv.length >> 2), L = this.layers;
    if (this.faces.length !== L.length) this.faces = L.map((l) => FACE[l.kind.variant] ?? l.kind.variant);
    const F = this.faces, seen = new Float32Array(L.length);
    this.used ??= new Uint16Array(256);
    this.used.fill(0);
    for (let i = 0; i < n; i++) this.used[this.kindOf[i]]++;
    for (let q = 0; q < Math.min(n, 6); q++) {
      const i = this.spreadAt++ % n;
      const x = cv[i * 4], z = cv[i * 4 + 1];
      const w0 = this.waiting ? this.waiting[i] : -1;
      if (w0 >= 0 && this.dressed?.has(w0) && this.crowdFrame[i] !== this.frameNo) {
        this.waiting![i] = -1;
        this.setKind(i, w0);
        if (this.baseKind) this.baseKind[i] = w0;
        continue;
      }
      if (!(x < 1e5) || this.crowdFrame[i] === this.frameNo) continue;
      const me = L[this.kindOf[i]].kind;
      if (me.style !== 'young' && me.style !== 'adult') continue;
      seen.fill(0);
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const d = Math.hypot(cv[j * 4] - x, cv[j * 4 + 1] - z);
        if (d > 32) continue;
        const kj = this.kindOf[j], w = 1 / (1 + d / 10);
        seen[kj] += w;
        for (let k = 0; k < L.length; k++) if (k !== kj && F[k] === F[kj]) seen[k] += w * 0.7;
      }
      const u = (Math.imul(i + 71, 2654435761) >>> 0) / 4294967296;
      const eth = u < visitorShare(x, z) ? 'other' : 'ea', age = DECADES[this.ageOf[i]];
      const warm = this.felt > 9 + 10 * ((Math.imul(i + 911, 2246822519) >>> 0) / 4294967296);
      const inHan = eth === 'ea' && (Math.imul(i + 577, 0x85ebca6b) >>> 0) / 4294967296 < (this.costumeAt?.(x, z) ?? 0) && L.some((l, k) => l.costume && this.dressed?.has(k));
      let best = -1, least = Infinity;
      for (let k = 0; k < L.length; k++) {
        const o = L[k].kind;
        if (!!L[k].costume !== inHan) continue;
        if (o.sex !== me.sex || o.eth !== eth || !o.ready || (o.style !== 'young' && o.style !== 'adult') || !styleFits(age, o.style)) continue;
        if (!this.dressed?.has(k) && (this.felt < COOL ? !WARM_BODY.test(o.variant) : this.dressed && k !== this.kindOf[i])) continue;
        if (warm && /padding|coat/.test(o.variant) || this.used[k] >= L[k].cap - 48) continue;
        // (theirs already unless another is clearly rarer here)
        const s = seen[k] + (k === this.kindOf[i] ? 0 : 0.12) + 0.25 * ((Math.imul(i * 97 + k + 5, 0x9e3779b1) >>> 0) / 4294967296);
        if (s < least) (least = s), (best = k);
      }
      if (best < 0 || best === this.kindOf[i]) continue;
      this.used[best]++;
      this.setKind(i, best);
      if (this.baseKind) (this.baseKind[i] = best), (this.subKind![i] = -1);
    }
  }
  private used: Uint16Array | null = null;

  private setKind(i: number, k: number) {
    this.kindOf[i] = k;
    const ws = this.layers[k].kind.walks;
    if (ws.length) this.walkOf[i] = ws[(Math.imul(i + 3, 2654435761) >>> 0) % ws.length];
    if (this.wearOf) this.wearOf[i * 3] = -1;
  }

  /**
   * How alike the people within `r` m of a point are: people, bodies, faces, and the most who
   * share one face.
   */
  likeness(cv: Float32Array, x: number, z: number, r = 25) {
    const b = new Map<string, number>(), f = new Map<string, number>();
    let n = 0;
    for (let i = 0; i < Math.min(this.count, this.active, cv.length >> 2); i++) {
      if (Math.hypot(cv[i * 4] - x, cv[i * 4 + 1] - z) > r) continue;
      const v = this.layers[this.kindOf[i]].kind.variant, w = FACE[v] ?? v;
      n++;
      b.set(v, (b.get(v) ?? 0) + 1);
      f.set(w, (f.get(w) ?? 0) + 1);
    }
    return { n, bodies: b.size, faces: f.size, mostBody: Math.max(0, ...b.values()), mostFace: Math.max(0, ...f.values()), of: Object.fromEntries(b) };
  }

  private wearCrowd(layer: HumanLayer, i: number) {
    const wo = (this.wearOf ??= new Float32Array(this.count * 3).fill(-1));
    if (wo[i * 3] < 0) {
      const r = this.wearFn!(this.kindOf[i], i * 0.6180339 + 0.137, undefined);
      wo[i * 3] = r ? r[0] : 0;
      wo[i * 3 + 1] = r ? r[1] : 0;
      wo[i * 3 + 2] = r ? r[2] : 0;
    }
    if (wo[i * 3] > 0) layer.setWear(wo[i * 3], wo[i * 3 + 1], wo[i * 3 + 2]);
  }
  private wearWalker(layer: HumanLayer, w: Walker) {
    if (!this.wearFn || !w.civ) return;
    // The same clothes as in the crowd (a pedestrian who became a walker keeps their index's seed).
    const ki = w.kind ?? this.layers.indexOf(layer);
    const r = w.wear ?? this.wearFn(ki, w.crowdI !== undefined ? w.crowdI * 0.6180339 + 0.137 : w.seed, w.role);
    if (r) layer.setWear(r[0], r[1], r[2]);
  }
  /** The protagonist's body (render/outfit.ts dresses it) and the crowd's bodies, by kind index. */
  get heroLayer(): HumanLayer {
    return this.hero;
  }
  get crowdLayers(): readonly HumanLayer[] {
    return this.layers;
  }

  /** Length (s) of one of the protagonist's clips, undefined until it is loaded. */
  heroClipSecs(clip: string): number | undefined {
    return this.hero.kind.clipSecs[clip];
  }

  /** The protagonist's eye point and neck joint in his rest pose (model space; the head bone is 5). */
  heroRest(): { eye: THREE.Vector3; neck: THREE.Vector3 } {
    const k = this.hero.kind;
    return { eye: k.eye.p.clone(), neck: k.neckPivot.clone() };
  }

  /** The protagonist's materials (render/outfit.ts recolours his top through them). */
  heroMaterials(): THREE.Material[] {
    return [...new Set(this.hero.meshes.map((m) => m.material as THREE.Material))];
  }

  /** The extra clips (people_more.json: eating, drinking, shop work), loaded once on first call. */
  more(): Promise<void> {
    this.moreP ??= (async () => {
      const h = (await fetch('models/people_more.json').then((r) => r.json())) as { animFormat?: string; anim: string; clips: Header['clips'] };
      const anim = await fetchBinz('models/' + h.anim);
      for (const l of [this.hero, ...this.layers]) l.kind.addClips(h, anim);
    })().catch((e) => console.warn('people_more', e));
    return this.moreP;
  }

  private gm = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
  private rowsM(k: HumanKind, a: number, b: number, bl: number, bone: number, out: THREE.Matrix4) {
    const m = this.boneAt(k, a, b, bl, bone);
    return out.set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], 0, 0, 0, 1);
  }

  /**
   * The protagonist's hand `side` (0 left, 1 right) as drawn this frame, in the world: the grip
   * point, the fingers' and the palm's directions. False when he was not drawn on foot.
   */
  heroGrip(side: number, p: THREE.Vector3, f: THREE.Vector3, palm: THREE.Vector3): boolean {
    const hold = this.hero.kind.hold[side];
    const G = this.gm[3];
    if (!this.heroBone(hold.bone, G)) return false;
    p.copy(hold.grip).applyMatrix4(G);
    f.copy(hold.fingers).transformDirection(G);
    palm.copy(hold.palm).transformDirection(G);
    return true;
  }

  private gt = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3()] as const;
  /**
   * The protagonist's bone `bone` as drawn this frame (the gait, the upper-body clip over it and,
   * for the neck and head, the look turn), rest model space -> world. False when he was not drawn
   * on foot.
   */
  heroBone(bone: number, out: THREE.Matrix4): boolean {
    const h = this.hu;
    if (h.frame !== this.frameNo || this.heroSeat || this.heroAct || this.heroDown || this.heroBody.rag) return false;
    const k = this.hero.kind;
    const [G, G1, C1] = this.gm;
    const pose = (b: number, o: THREE.Matrix4) => {
      this.rowsM(k, h.a, h.b, h.bl, b, o);
      if (h.w > 0.001 && b > 1.5 && b < 13.5) {
        this.rowsM(k, h.a, h.b, h.bl, 1, G1);
        this.rowsM(k, h.ua, h.ub, h.ubl, 1, C1);
        const C = this.gt[1];
        this.rowsM(k, h.ua, h.ub, h.ubl, b, C);
        C1.invert();
        G1.multiply(C1).multiply(C);
        const g = o.elements, u = G1.elements;
        for (let i = 0; i < 16; i++) g[i] = g[i] * (1 - h.w) + u[i] * h.w;
      }
      return o;
    };
    pose(bone, out);
    if ((bone === 4 || bone === 5) && Math.abs(h.ly) + Math.abs(h.lp) > 0.002) {
      // The look turn about the posed neck joint (kTurn in the vertex shader).
      const np = this.gt[2].copy(k.neckPivot).applyMatrix4(pose(4, G));
      const kk = bone === 5 ? 1 : 0.45;
      const R = this.gt[0].makeRotationY(h.ly * kk).multiply(G.makeRotationX(h.lp * kk));
      R.setPosition(np.clone().sub(np.clone().applyMatrix3(new THREE.Matrix3().setFromMatrix4(R))));
      out.premultiply(R);
    }
    out.premultiply(this.hero.lastM);
    return true;
  }

  /** Bone `bone` of the pose blended from rows a and b (as the vertex shader does), into mA (3 x 4, row-major). */
  private boneAt(k: HumanKind, a: number, b: number, bl: number, bone: number) {
    const t = k.anim.image.data as Float32Array;
    const ia = (a * k.nb * 3 + bone * 3) * 4, ib = (b * k.nb * 3 + bone * 3) * 4;
    for (let j = 0; j < 12; j++) this.mA[j] = t[ia + j] * (1 - bl) + t[ib + j] * bl;
    return this.mA;
  }

  private static apply(m: Float32Array, p: THREE.Vector3, out: THREE.Vector3, dir = false) {
    const w = dir ? 0 : 1;
    return out.set(m[0] * p.x + m[1] * p.y + m[2] * p.z + m[3] * w, m[4] * p.x + m[5] * p.y + m[6] * p.z + m[7] * w, m[8] * p.x + m[9] * p.y + m[10] * p.z + m[11] * w);
  }

  /**
   * The phone in a walker's hands this frame (drawn in a phone clip: phone / phone1, raised or
   * lowered with phoneup / phoneup1): its centre and orientation in the world, screen (+z) to the
   * eyes, long side (+y) up. False when they were not drawn holding one.
   */
  phoneOf(w: Walker, pos: THREE.Vector3, quat: THREE.Quaternion): boolean {
    const d = this.drawn.get(w);
    if (!d || d.frame !== this.frameNo || !d.clip.startsWith('phone')) return false;
    const k = d.layer.kind;
    const [gL, gR, up, fR, eye, n] = this.hv;
    const one = d.clip.endsWith('1');
    // Both hands' grips (or the right one) and the fingers, posed.
    let m = this.boneAt(k, d.a, d.b, d.bl, k.hold[1].bone);
    People.apply(m, k.hold[1].grip, gR);
    People.apply(m, k.hold[1].fingers, fR, true);
    if (one) {
      pos.copy(gR);
      up.copy(fR);
    } else {
      m = this.boneAt(k, d.a, d.b, d.bl, k.hold[0].bone);
      People.apply(m, k.hold[0].grip, gL);
      People.apply(m, k.hold[0].fingers, up, true);
      up.add(fR).normalize();
      // The grips are on the long sides 3 cm under the middle.
      pos.copy(gL).add(gR).multiplyScalar(0.5).addScaledVector(up, 0.03);
    }
    m = this.boneAt(k, d.a, d.b, d.bl, k.eye.bone);
    People.apply(m, k.eye.p, eye);
    n.copy(eye).sub(pos).normalize();
    up.addScaledVector(n, -up.dot(n)).normalize();
    const x = eye.crossVectors(up, n);
    this.hm.makeBasis(x, up, n);
    quat.setFromRotationMatrix(this.hm);
    // Model space to the world: body scale, heading, position.
    const q = this.q2.setFromAxisAngle(this.up2, w.yaw);
    pos.multiplyScalar(w.scale).applyQuaternion(q).add(this.v2.set(w.x, w.y, w.z));
    quat.premultiply(q);
    return true;
  }
  private q2 = new THREE.Quaternion();
  private up2 = new THREE.Vector3(0, 1, 0);
  private v2 = new THREE.Vector3();

  /** Build and sex of a crowd body (a kind index from lookFor / riderLook). */
  kindInfo(kind: number): { sex: 'm' | 'f'; style: string } | null {
    const k = this.layers[kind]?.kind;
    return k ? { sex: k.sex, style: k.style } : null;
  }

  addRiders(dt: number, riders: Float32Array, nRiders: number, camera: THREE.Camera) {
    // Vehicle occupants (the seated loops put the pelvis at y = 0.5 model units).
    this.seatT += dt;
    for (let i = 0; i < nRiders && riders; i++) {
      const o = i * 6;
      const x = riders[o], y = riders[o + 1], z = riders[o + 2], seed = riders[o + 4], lit = riders[o + 5] >= RIDER_LIT, code = lit ? riders[o + 5] - RIDER_LIT : riders[o + 5];
      // Pose, what the hands do and a glance, packed (render/acts.ts riderPose).
      // (a cyclist's: 4 and how far round the cranks are)
      const turn = code % 1, pose = Math.floor(code) % 8, act = Math.floor(code / 8) % 32, look = RIDER_LOOK[Math.floor(code / 256)] ?? RIDER_LOOK[0];
      this.sphere.center.set(x, y + 0.4, z);
      this.sphere.radius = 0.9;
      if (!this.frustum.intersectsSphere(this.sphere)) continue;
      const d = Math.hypot(x - camera.position.x, z - camera.position.z);
      const pool = pose === 0 || pose >= 3 ? this.drivers : this.seatable;
      if (!pool.length) break;
      const ki = pool[Math.floor(seed * 9973) % pool.length];
      const layer = this.layers[ki];
      const kind = layer.kind;
      const scale = (kind.style === 'child' ? 0.95 : kind.sex === 'f' ? 0.93 : 0.95) * (0.97 + 0.06 * ((seed * 7.31) % 1));
      const clip = pose === 0 ? 'drive' : pose === 1 ? 'sit' : pose === 4 && kind.clipFrames.cycle ? 'cycle' : pose >= 3 ? 'ride' : 'idle';
      if (kind.clipFrames[clip] === undefined) continue;
      const secs = clip === 'drive' ? 8 : clip === 'sit' ? 10 : clip === 'ride' ? 6 : kind.clipSecs.idle;
      const [ra, rb, f] = layer.rows(clip, clip === 'cycle' ? turn : this.seatT / secs + seed);
      // Grey-haired when old (as riderLook, so a passenger who gets up keeps the same hair).
      const shade = 0.9 + 0.2 * ((seed * 3.7) % 1) + (kind.style === 'old' && pose !== 0 && pose < 3 ? 2 * (GREY_LEVELS - 1) : 0) + (lit ? SALOON_FLAG : 0);
      const lod = d < 14 * Q.lod ? 0 : 1;
      layer.add(lod, x, pose === 2 ? y : y - 0.5 * scale, z, riders[o + 3], ra, rb, f, scale, shade, look[0], look[1]);
      if (this.wearFn) {
        const wr = this.wearFn(ki, seed, pose === 0 || pose >= 3 ? 'driver' : 'rider');
        if (wr) layer.setWear(wr[0], wr[1], wr[2]);
      }
      const uclip = ACT_CLIP[act];
      if (uclip && kind.clipFrames[uclip]) {
        const [ua, ub, ubl] = layer.rows(uclip, this.seatT / (kind.clipSecs[uclip] || 3) + ((seed * 7.7) % 1));
        layer.setUpper(ua, ub, ubl, 1);
        if (lod === 0 && d < 12) this.hold(ACT_PROP[act], layer, ra, rb, f, ua, ub, ubl, 1, seed);
      } else if (lod === 0 && d < 12 && act === 20) this.hold('buds', layer, ra, rb, f, 0, 0, 0, 0, seed);
      this.visible++;
    }
    for (const l of this.layers) l.end();
    // Ragdoll rows not drawn for a while go back to their body's free list.
    for (const [rag, e] of this.ragRows) {
      if (e.seen >= this.frameNo - 2) continue;
      e.kind.ragRelease(e.row);
      this.ragRows.delete(rag);
    }
    if (this.blob) {
      this.blob.count = this.nBlob;
      this.blob.instanceMatrix.needsUpdate = true;
    }
  }
}
