// What the hand-built buildings are drawn with: the page of their signs, painted once, and their
// materials (kit.ts says what each vertex carries for them).
import * as THREE from 'three';
import { NIGHT_MIX } from '../nightlight';
import { RELIEF, reliefHead, reliefKey } from '../relief';
import { ROOM_HQ, roomHQHead, roomHQKey } from '../interiors-ultra';
import { SURFACE } from '../surface';
import type { TextureSet } from '../textures';
import { snowTop } from '../topsnow';
import type { Arrays, Mat, SignRect } from './kit';
import { HERO_IN } from './walk';

export function geometryOf(a: Arrays) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(a.p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(a.n, 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(a.t, 2));
  g.setAttribute('color', new THREE.BufferAttribute(a.c, 3, true));
  g.setAttribute('aux', new THREE.BufferAttribute(a.x, 3));
  const b = a.box;
  g.boundingBox = new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5]));
  g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
  return g;
}

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/** All the buildings' signs, posters and screens on one canvas. */
export class SignPage {
  readonly tex: THREE.CanvasTexture;
  private c = document.createElement('canvas');
  private g: CanvasRenderingContext2D;
  readonly rects = new Map<string, SignRect>();
  private x = 0;
  private y = 0;
  private row = 0;
  constructor(readonly size = 2048, readonly tall = 3072) {
    this.c.width = size;
    this.c.height = tall;
    this.g = this.c.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(this.c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
  }
  private jobs: { id: string; w: number; h: number; draw: Draw }[] = [];
  put(id: string, w: number, h: number, draw: Draw) {
    if (!this.jobs.some((j) => j.id === id)) this.jobs.push({ id, w, h, draw });
  }
  /** Set in rows, the tallest first (`done`). */
  private place({ id, w, h, draw }: { id: string; w: number; h: number; draw: Draw }) {
    if (this.x + w + 4 > this.size) (this.x = 0), (this.y += this.row + 4), (this.row = 0);
    if (this.y + h > this.tall) throw new Error(`sign page full at ${id}`);
    const g = this.g;
    g.save();
    g.translate(this.x, this.y);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    draw(g, w, h);
    g.restore();
    const S = this.size, T = this.tall;
    this.rects.set(id, { u0: (this.x + 0.5) / S, u1: (this.x + w - 0.5) / S, v0: 1 - (this.y + h - 0.5) / T, v1: 1 - (this.y + 0.5) / T, w: w / h });
    this.x += w + 4;
    this.row = Math.max(this.row, h);
  }
  /** Letters on nothing (or on a board), as wide as they come out. */
  text(id: string, text: string, px: number, fill: string, o: { font?: string; weight?: number; bg?: string; pad?: number; track?: number; vertical?: boolean } = {}) {
    const g = this.g, font = `${o.weight ?? 800} ${px}px ${o.font ?? 'Pretendard, "Noto Sans KR", sans-serif'}`;
    const pad = o.pad ?? px * 0.18, tr = (o.track ?? 0) * px;
    g.save();
    g.font = font;
    const ch = [...text], ws = ch.map((c) => g.measureText(c).width + tr);
    g.restore();
    if (o.vertical) {
      const w = Math.ceil(px + pad * 2), h = Math.ceil(ch.length * px * 1.08 + pad * 2);
      return this.put(id, w, h, (q) => {
        if (o.bg) (q.fillStyle = o.bg), q.fillRect(0, 0, w, h);
        q.font = font;
        q.fillStyle = fill;
        q.textAlign = 'center';
        q.textBaseline = 'middle';
        ch.forEach((c, i) => q.fillText(c, w / 2, pad + px * 1.08 * (i + 0.54)));
      });
    }
    const w = Math.ceil(ws.reduce((a, b) => a + b, 0) - tr + pad * 2), h = Math.ceil(px * 1.16 + pad * 2);
    return this.put(id, w, h, (q) => {
      if (o.bg) (q.fillStyle = o.bg), q.fillRect(0, 0, w, h);
      q.font = font;
      q.fillStyle = fill;
      q.textBaseline = 'middle';
      let x = pad;
      ch.forEach((c, i) => {
        q.fillText(c, x, h / 2 + px * 0.05);
        x += ws[i];
      });
    });
  }
  /** Paint them, a millisecond or so at a time (`rest` waits for the next turn). */
  async done(rest: () => Promise<void>) {
    let t = performance.now();
    for (const j of this.jobs.sort((a, b) => b.h - a.h)) {
      this.place(j);
      if (performance.now() - t > 1.2) await rest(), (t = performance.now());
    }
    this.jobs = [];
    this.tex.needsUpdate = true;
    this.tex.onUpdate = () => queueMicrotask(() => (this.c.width = this.c.height = 0));
  }
}

// ---------------------------------------------------------------- materials

const NOISE = /* glsl */ `
float hkH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hkN(vec2 x) {
  vec2 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hkH(i), hkH(i + vec2(1.0, 0.0)), f.x), mix(hkH(i + vec2(0.0, 1.0)), hkH(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

/** Shared uniforms: x the night (0..1). */
export const HERO_U = { uHeroNight: { value: 0 } };

const VERT_DECL = '#include <common>\nattribute vec3 aux;\nvarying vec3 vAux;\nflat varying vec3 vAuxF;\nvarying vec3 vHkP;\nvarying vec3 vHkN;\nvarying vec2 vHkT;';
const VERT_BODY = `#include <worldpos_vertex>
vAux = aux;
vAuxF = aux;
vHkT = uv;
vHkP = (modelMatrix * vec4(transformed, 1.0)).xyz;
vHkN = normalize(mat3(modelMatrix) * objectNormal);`;
const FRAG_DECL = `#include <common>\nvarying vec3 vAux;\nflat varying vec3 vAuxF;\nvarying vec3 vHkP;\nvarying vec3 vHkN;\nvarying vec2 vHkT;\nuniform float uHeroNight;\nuniform float uHeroIn;\nuniform vec4 uNightMix;\n${NOISE}`;

function patch(m: THREE.MeshStandardMaterial, key: string, edit: (f: string) => string, more: Record<string, THREE.IUniform> = {}) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uHeroNight = HERO_U.uHeroNight;
    s.uniforms.uHeroIn = HERO_IN;
    s.uniforms.uNightMix = NIGHT_MIX;
    Object.assign(s.uniforms, more);
    s.vertexShader = s.vertexShader.replace('#include <common>', VERT_DECL).replace('#include <worldpos_vertex>', VERT_BODY);
    s.fragmentShader = edit(s.fragmentShader.replace('#include <common>', FRAG_DECL));
  };
  m.customProgramCacheKey = () => `kta-hero-${key}${reliefKey()}${roomHQKey()}`;
  return m;
}

/** The city's own wall photos (render/textures.ts: 2K at 높음 and up), their relief, and the hashes both libraries ask for. */
const HASHES = `
float kH1(float n) { return fract(sin(n) * 43758.5453); }
float kH2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`;
const wallHead = () => /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray tWallA;
uniform sampler2DArray tWallN;
uniform float uWet;
${HASHES}
${reliefHead(false)}
float hkRough = 0.0, hkSun = 1.0, hkDamp = 0.0;
vec3 hkNt = vec3(0.0, 0.0, 1.0);
// The middle of one stone in a photo of several, folded back at its edges (speckled stone hides the fold).
float hkFold(float x, float a, float b) { float l = b - a; return a + l * (1.0 - abs(fract(x / (2.0 * l)) * 2.0 - 1.0)); }
// 0 the face of a piece, 1 the bottom of the joint round it: at p (m), pieces of sz laid in bond, joints hw to each side.
float hkJ(vec2 p, vec2 sz, float bond, float hw) {
  vec2 q = p / sz;
  q.x += bond * mod(floor(q.y), 2.0);
  vec2 e = (0.5 - abs(fract(q) - 0.5)) * sz;
  return 1.0 - smoothstep(hw * 0.75, hw * 1.5, min(e.x, e.y));
}
vec3 hkT() { return abs(vHkN.y) > 0.94 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(vHkN.z, 0.0, -vHkN.x)); }
vec3 hkB() { return abs(vHkN.y) > 0.94 ? vec3(0.0, 0.0, 1.0) : cross(normalize(vHkN), hkT()); }
`;

/** What a wall is made of: which photo (layer), metres it covers, how much of it shows, depth and half width of its joints. */
interface Stuff {
  layer: number;
  scale: number;
  vary: number;
  deep: number;
  half: number;
  /** Laid pieces show this photo instead (layer, metres). */
  laid?: [number, number];
}

/**
 * The surface of an opaque part: pieces (slabs, bricks, panels) with real joints, traced in depth near
 * by and in the sun's shade, each from its own patch of the photo and hung a hair off its neighbours;
 * runs of rain and the splash of the street over them, dark and glossy when it has rained.
 */
const surface = (q: Stuff, key: string) => /* glsl */ `
{
  vec3 N = normalize(vHkN), T = hkT(), B = hkB();
  bool mesh = vAux.z > 0.5 && vAux.z < 1.5, laid = max(vAux.x, vAux.y) > 0.0;
  vec2 sz = vec2(vAux.x > 0.0 ? vAux.x : 1e4, vAux.y > 0.0 ? vAux.y : 1e4);
  float bond = vAux.z > 1.5 ? 0.5 : vAux.z > 0.2 && !mesh ? vAux.z : 0.0;
  float small = 1.0 - smoothstep(0.15, 0.35, min(sz.x, sz.y));
  float hw = min(${q.half.toFixed(4)}, 0.14 * min(sz.x, sz.y)), deep = mix(${q.deep.toFixed(4)}, 0.008, small);
  vec2 p = vHkT, dx = dFdx(vHkT), dy = dFdy(vHkT);
  float px = max(max(length(dx), length(dy)), 1e-6);
  vec3 rd = normalize(vHkP - ktaCam);
  vec3 r = vec3(dot(rd, T), dot(rd, B), max(-dot(rd, N), 0.2));
  float dep = 0.0;
  float layer = ${q.layer.toFixed(1)}, sc = ${q.scale.toFixed(2)};
  ${q.laid ? `if (laid) { layer = ${q.laid[0].toFixed(1)}; sc = ${q.laid[1].toFixed(2)}; }` : ''}
#if KTA_RELIEF >= 2
  if (laid && !mesh) {
    vec2 dv = r.xy / r.z * deep;
    int n = kReliefSteps(length(dv) / px);
    if (n > 0) {
      float at = 0.0;
      for (int i = 1; i <= 16; i++) {
        if (i > n) break;
        float d = float(i) / float(n);
        if (hkJ(vHkT + dv * d, sz, bond, hw) <= d) break;
        at = d;
      }
      p = vHkT + dv * at;
      dep = min(hkJ(p, sz, bond, hw), at + 1.0 / float(n));
#if KTA_RELIEF >= 3
      float ln = dot(uSunL, N);
      if (dep > 0.2 && ln > 0.05) {
        vec2 ds = vec2(dot(uSunL, T), dot(uSunL, B)) / ln * deep;
        for (int i = 1; i <= 3; i++) {
          float t = dep * float(i) / 3.0;
          hkSun = min(hkSun, 1.0 - clamp((dep - t - hkJ(p + ds * t, sz, bond, hw)) * 6.0, 0.0, 1.0));
        }
      }
#endif
    }
  }
#endif
  vec2 q = p / sz;
  q.x += bond * mod(floor(q.y), 2.0);
  vec2 id = floor(q), w = vec2(length(vec2(dx.x, dy.x)), length(vec2(dx.y, dy.y))) / sz + 1e-6, h2 = laid ? vec2(kH2(id + 3.1), kH2(id * 1.7 + 9.4)) : vec2(0.0);
  float calm = 1.0 - smoothstep(0.12, 0.5, max(w.x, w.y));
  if (mesh) {
    vec2 f = fract(q);
    if (max(step(f.x, 0.16), step(f.y, 0.2)) < 0.5 && max(w.x, w.y) < 0.6) discard;
  }
  // the photo, round its own mean (the colour is the building's)
  vec2 wuv = p / sc + h2 * 7.0, gx = dx / sc, gy = dy / sc;
  ${
    key === 'brick'
      ? `#if KTA_RELIEF >= 2
  if (!laid) {
    vec2 du = r.xy / r.z * (0.014 / sc);
    int n = kReliefSteps(length(du) * sc / px);
    if (n > 0) {
      vec3 ph = kPomArr(tWallH, layer, wuv, du, gx, gy, n);
      wuv = ph.xy;
      dep = ph.z * 0.8;
#if KTA_RELIEF >= 3
      float ln = dot(uSunL, N);
      if (dep > 0.04 && ln > 0.05) hkSun = kPomShadow(tWallH, layer, wuv, ph.z, vec2(dot(uSunL, T), dot(uSunL, B)) / ln * (0.014 / sc), gx, gy);
#endif
    }
  }
#endif`
      : ''
  }
  ${q.laid && key === 'stone' ? 'if (laid) wuv = vec2(hkFold(wuv.x, 0.02, 0.31), hkFold(wuv.y, 0.02, 0.48));' : ''}
  vec3 ph = textureGrad(tWallA, vec3(wuv, layer), gx, gy).rgb / max(textureLod(tWallA, vec3(0.5, 0.5, layer), 12.0).rgb, vec3(0.02));
  ${key === 'brick' ? '' : 'ph = mix(vec3(dot(ph, vec3(0.3, 0.59, 0.11))), ph, 0.5);'}
  diffuseColor.rgb *= mix(vec3(1.0), ph, ${key === 'brick' ? `laid ? 0.7 : ${q.vary.toFixed(2)}` : q.vary.toFixed(2)});
  hkNt = textureGrad(tWallN, vec3(wuv, layer), gx, gy).xyz * 2.0 - 1.0;
  hkNt.xy *= ${key === 'metal' ? '0.25' : '0.9'};
  hkRough = (dot(ph, vec3(0.333)) - 1.0) * ${key === 'metal' ? '0.1' : '0.2'};
  if (laid) {
    // joints: where the trace went down, and beyond its reach a line as wide as it covers of the pixel
    vec2 e = abs(fract(q + 0.5) - 0.5), hq = vec2(hw) / sz, hv = max(hq, w * 0.5);
    vec2 jn = (1.0 - smoothstep(hv, hv + w, e)) * clamp(hq / (w * 0.5), 0.0, 1.0);
    float jt = max(jn.x, jn.y);
    diffuseColor.rgb *= 1.0 - ${key === 'brick' ? '0.3' : '0.55'} * max(jt, dep);
    ${key === 'brick' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.19, 0.175), 0.55 * max(jt, dep));' : ''}
    // piece by piece a shade lighter or darker, warmer or cooler
    float tone = mix(${key === 'metal' ? '0.07' : key === 'stone' ? '0.13' : '0.1'}, 0.42, small * ${key === 'metal' ? '0.0' : '1.0'}) * calm;
    diffuseColor.rgb *= 1.0 + tone * (h2.x - 0.5);
    diffuseColor.rgb *= 1.0 + tone * 0.35 * (h2.y - 0.5) * vec3(1.0, 0.0, -1.0);
    // the arrises turn into the joints, no piece hangs quite flat, and sheet metal swells between its edges
    vec2 m = (fract(q + 0.5) - 0.5) * sz, wm = w * sz;
    vec2 ar = sign(m) * (1.0 - smoothstep(hw, hw * 2.2, abs(m))) * clamp(hw * 2.0 / wm, 0.0, 1.0);
    hkNt.xy += ar * 0.7 + (h2 - 0.5) * ${key === 'metal' ? '0.05' : '0.03'} * calm;
    ${key === 'metal' ? 'vec2 c = fract(q) - 0.5; hkNt.xy += c * 0.05 * calm * step(max(sz.x, sz.y), 9.0);' : ''}
  }
  ${
    key === 'conc'
      ? `if (laid && !mesh && min(sz.x, sz.y) > 0.8 && max(sz.x, sz.y) < 4.5 && abs(N.y) < 0.5) {
    // the holes the forms were tied through
    vec2 h = (abs(fract(q) - 0.5) - 0.25) * sz;
    float d = length(h), k = (1.0 - smoothstep(0.012, 0.017, d)) * (1.0 - smoothstep(0.006, 0.016, px));
    diffuseColor.rgb *= 1.0 - 0.65 * k;
  }`
      : ''
  }
  diffuseColor.rgb *= 1.0 - 0.35 * dep;
  // weather: runs below ledges in two widths, soot in broad patches, the street's splash at the foot
  float vert = 1.0 - abs(N.y), al = dot(vHkP.xz, T.xz);
  float run = smoothstep(0.5, 0.95, hkN(vec2(al * 3.1, vHkP.y * 0.09))) * 0.6 + smoothstep(0.62, 0.95, hkN(vec2(al * 11.0 + 7.0, vHkP.y * 0.22))) * 0.4;
  diffuseColor.rgb *= 1.0 - ${key === 'metal' ? '0.09' : '0.17'} * run * vert;
  diffuseColor.rgb *= 0.92 + 0.14 * hkN(vHkP.xz * 0.35 + vHkP.y * 0.22);
  float foot = vert * (1.0 - smoothstep(0.05, 0.75, vHkP.y + 0.35 * hkN(vec2(al * 2.3, 3.0)))) * step(-0.5, vHkP.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.66, 0.62, 0.57), 0.6 * foot);
  hkRough += 0.12 * run * vert + 0.15 * foot;
  // rain: level tops hold a film of it, walls take it in from the top down in streaks
  diffuseColor.rgb *= 1.0 - uHeroIn * (0.14 + 0.34 * smoothstep(0.4, 0.8, N.y));
  hkDamp = (1.0 - uHeroIn) * uWet * mix(0.35 * run + 0.4 * foot, 1.0, smoothstep(0.4, 0.8, N.y));
  diffuseColor.rgb *= 1.0 - 0.42 * hkDamp;
}`;

const SURFACE_NORMAL = `
{
  vec3 T = hkT(), B = hkB(), N = normalize(vHkN);
  vec3 n = normalize(hkNt * vec3(1.0, 1.0, 1.0));
  vec3 d = mat3(viewMatrix) * (T * n.x + B * n.y) * (1.0 - 0.6 * hkDamp);
  normal = normalize(normal + d);
}`;

/** Behind a pane: whose room it is, how wide and high, and the baked picture of it (최상) or a plain one. */
const ROOMS = /* glsl */ `
struct HkRoom { vec2 id; vec2 cell; vec2 size; float mpp; };
float hkUse() { return vAuxF.z > 12.0 ? mod(vAuxF.z, 16.0) - 1.0 : vAuxF.z; }
// The panes' size in metres is packed over the use (kit.ts glass: 4 cm steps); older faces give none.
vec2 hkPane() {
  if (vAuxF.z < 12.0) return vec2(1.4, 3.6);
  float k = floor(vAuxF.z / 16.0);
  return vec2(mod(k, 256.0), floor(k / 256.0)) * 0.04;
}
HkRoom hkRoomAt(float use) {
  HkRoom o;
  vec2 pn = max(hkPane(), vec2(0.2));
  float wide = use < 0.5 ? 6.4 : use < 1.5 ? 3.6 : 5.5;
  vec2 n = vec2(max(1.0, floor(wide / pn.x + 0.5)), pn.y > 2.4 ? 1.0 : max(1.0, floor(3.7 / pn.y + 0.5)));
  float sub = pn.y > 6.0 ? floor(pn.y / 3.9 + 0.5) : 1.0; // (one pane over several storeys)
  vec2 q = vHkT / n;
  q.y *= sub;
  o.id = floor(q);
  o.cell = fract(q);
  o.size = pn * n / vec2(1.0, sub);
  vec2 fw = fwidth(vHkT) * pn;
  o.mpp = max(fw.x, fw.y);
  return o;
}
vec3 hkInside(HkRoom o, float use, float seed) {
  vec3 N = normalize(vHkN), T = normalize(vec3(N.z, 1e-5, -N.x)), rd = normalize(vHkP - ktaCam);
  vec3 r = vec3(dot(rd, T), rd.y, max(-dot(rd, N), 0.03));
  // (seen along the wall a baked picture smears: held to 45 degrees, where the glass mostly mirrors anyway)
  float up = max(abs(r.x), r.y) / r.z;
  vec3 r0 = r;
  r.xy *= min(1.0, r.z / max(length(r.xy), 1e-4));
  float deep = use < 0.5 ? 7.0 : use < 1.5 ? 4.2 : 6.5;
#if KTA_INTERIOR >= 1
  if (uRoomHQ > 0.5 && up < 1.0) {
    kIZone = use < 0.5 ? 3.0 : 1.0;
    kIMpp = o.mpp;
    float back;
    return kRoomHQ(o.cell, r, vec3(o.size, deep), seed, use < 0.5 ? 1.0 : use < 1.5 ? 0.0 : use < 2.5 ? 2.0 : vHkP.y < 5.0 && kH1(seed * 3.3) < 0.4 ? 1.25 : 1.0, -1.0, back);
  }
#endif
  // (steeply: looked up at, one sees the ceiling and the tops of the walls: these stay sharp drawn plain)
  r = r0;
  vec3 p = vec3(o.cell * o.size, 0.0), sz = vec3(o.size, deep);
  float tx = r.x > 0.0 ? (sz.x - p.x) / r.x : -p.x / min(r.x, -1e-4), ty = r.y > 0.0 ? (sz.y - p.y) / r.y : -p.y / min(r.y, -1e-4), tz = deep / r.z;
  float t = min(min(tx, ty), tz);
  vec3 h = p + r * t;
  float a = kH1(seed * 1.3);
  vec3 wall = a < 0.4 ? vec3(0.62, 0.6, 0.55) : a < 0.7 ? vec3(0.5, 0.53, 0.55) : vec3(0.6, 0.52, 0.42), c;
  if (t == tz) {
    float u = h.x / sz.x * 3.0, k = kH1(floor(u) + seed);
    c = h.y < 1.4 && k > 0.35 ? vec3(0.22, 0.17, 0.12) * (0.6 + k) : wall * 0.8;
  } else if (t == ty) c = r.y > 0.0 ? mix(vec3(0.4), vec3(2.6, 2.5, 2.3), step(abs(fract(h.z / 1.8) - 0.5), 0.07) * step(abs(fract(h.x / 1.6) - 0.5), 0.38)) : vec3(0.26, 0.23, 0.2);
  else c = wall * 0.5;
  return c * mix(1.0, 0.55, h.z / deep);
}
`;

/** The street in a mirror: dark below the horizon, a jagged row of roofs, the sky over them. */
const MASK = `
float hkMask(vec3 n, float r) {
  float soft = max(0.0, -r);
  r = max(r, 0.0);
  vec3 rd = normalize(vHkP - ktaCam), rr = reflect(rd, n);
  float az = atan(rr.x, rr.z);
  float sky = 0.05 + 0.30 * hkN(vec2(az * 5.0, 1.0)) + 0.12 * step(0.66, hkN(vec2(az * 17.0, 4.0))) - clamp(vHkP.y / 260.0, 0.0, 0.2);
  vec2 wg = vec2(az * 40.0, rr.y * 62.0);
  if (soft > 0.0) {
    // seen close by, the houses over the road: each with its own storeys and bays
    float hs = floor(az * 7.0 + 2.0 * hkN(vec2(az * 3.0, 9.0))), hh = hkH(vec2(hs, 3.0));
    wg = vec2(az * mix(16.0, 34.0, hh), rr.y * mix(16.0, 30.0, fract(hh * 7.0)));
  }
  float win = step(0.3, fract(wg.x)) * step(0.42, fract(wg.y)) * (0.4 + 0.6 * hkH(floor(wg)));
  if (soft > 0.0) win *= 0.35;
  float k = rr.y < 0.0 ? 0.13 + 0.07 * hkN(vHkP.xz * 0.3) : mix(0.2 + 0.2 * win, 1.0, smoothstep(sky - 0.012, sky + 0.012, rr.y));
  return mix(k, 0.6, clamp(r * 1.5, 0.0, 1.0));
}`;

/** Those that show the page of signs: every district has its own of these. */
export function signMaterials(page: SignPage): Pick<HeroMats, 'sign' | 'pic'> {
  const sign = patch(new THREE.MeshStandardMaterial({ map: page.tex, vertexColors: true, alphaTest: 0.42, roughness: 0.5, metalness: 0.05 }), 'sign', (f) =>
    f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vAux.x * mix(0.16, 1.25, uHeroNight);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif (vAux.y < -0.5) reflectedLight.directSpecular *= 0.1, reflectedLight.indirectSpecular *= 0.1;'),
  );
  const out = { sign, pic: indoors('pic', page.tex) };
  for (const m of Object.values(out)) m.userData.hero = true;
  return out;
}
export type HeroMats = Record<Mat, THREE.MeshStandardMaterial>;

// Things indoors: lit by the shop's own ceiling and by what day comes in through the glass, not by
// the sun and sky outside (nothing stands over them that would keep those out).
const STUFF = /* glsl */ `
// What a plain face indoors is made of, told by its paint: timber with boards and grain, brushed metal, woven cloth, grained leather,
// polished stone underfoot, stippled plaster on walls, pinholed boards overhead. Each has a grain for the hand's distance (under a
// centimetre), one for a room's (centimetres to a hand's breadth) and one for a hall's (a metre), so that it is not one tone from anywhere.
// q: metres on the face; returns what the paint is multiplied by.
// (no screen derivative in here: it is called under a condition, and Direct3D's compiler then unrolls every branch, which can
// take it so long that the browser gives the graphics card up. The caller measures q and its width before any condition.)
vec2 hkStuffQ(vec3 p, vec3 n) {
  vec2 h = normalize(n.xz + vec2(1e-4, 0.0));
  return abs(n.y) > 0.5 ? p.xz : vec2(p.x * h.y - p.z * h.x, p.y);
}
vec3 hkStuff(vec3 c, vec2 q, vec2 w, vec3 n, float seams, out float shine) {
  float px = max(w.x, w.y), fine = 1.0 - smoothstep(0.002, 0.012, px), mid = 1.0 - smoothstep(0.02, 0.14, px);
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, 0.02), lum = dot(c, vec3(0.3, 0.55, 0.15));
  float big = hkN(q * 0.9 + 11.0) * 0.6 + hkN(q * 2.7 + 5.0) * 0.4;
  // (paint near white burns out under the lamps and shows nothing: taken down to a white that still has tones)
  float knee = min(1.0, 0.62 / max(lum, 0.3));
  shine = 0.3;
  // (underfoot a brown is a band of stone or a strip of studs: timber floors are a room's own, with boards laid)
  if (n.y < 0.5 && c.r > c.g * 1.05 && c.g > c.b * 1.08 && sat > 0.26 && sat < 0.82 && lum > 0.02 && lum < 0.5) {
    // timber: boards 12 cm wide, each its own tone, rings drawn out along them, a dark joint
    float v = q.y / 0.12, row = floor(v), ro = hkH(vec2(row, 7.0)), u = q.x + ro * 3.0;
    float rings = hkN(vec2(u * 1.6, q.y * 42.0 + ro * 40.0)), streak = hkN(vec2(u * 11.0, q.y * 300.0));
    float e = (0.5 - abs(fract(v) - 0.5)) * 0.12, jn = (1.0 - smoothstep(0.0015, 0.0015 + px, e)) * min(1.0, 0.006 / px);
    shine = 0.24;
    return vec3((0.74 + 0.5 * mix(0.5, ro, mid)) * (0.72 + 0.56 * mix(0.5, rings, mid)) * (0.9 + 0.2 * mix(0.5, streak, fine)) * (1.0 - 0.55 * jn) * (0.88 + 0.24 * big)) * vec3(1.0, 0.96 + 0.08 * rings, 0.88 + 0.2 * rings);
  }
  if (lum <= 0.03) {
    // dark leather or moulded plastic: a pebbled grain that catches the light
    float g = hkN(q * 210.0), g2 = hkN(q * 24.0);
    shine = 0.5;
    return vec3(0.7 + 0.6 * mix(0.5, g, fine) + 0.7 * mix(0.5, g2, mid) + 0.5 * big);
  }
  if (sat < 0.14 && lum < 0.42) {
    // metal or grey laminate: brushed along its length, soft bands of wear
    float br = hkN(vec2(q.x * 5.0, q.y * 520.0)), band = hkN(vec2(q.x * 0.7, q.y * 22.0));
    shine = 0.62;
    return vec3((0.88 + 0.24 * mix(0.5, br, fine)) * (0.86 + 0.28 * mix(0.5, band, mid)) * (0.9 + 0.2 * big));
  }
  if (sat >= 0.14 && n.y < 0.5) {
    // cloth or a painted board: threads 3 mm apart both ways, ribs a finger apart, nap in patches
    float wv = sin(q.x * 2094.0) * sin(q.y * 2094.0), rib = sin(q.y * 314.0) * 0.5 + 0.5, nap = hkN(q * 21.0), slub = hkN(vec2(q.x * 5.0, q.y * 160.0));
    shine = 0.12;
    return vec3(knee * (1.0 + 0.2 * wv * (1.0 - smoothstep(0.0007, 0.0022, px))) * (0.94 + 0.12 * rib * mid) * (0.78 + 0.44 * mix(0.5, nap, mid)) * (0.9 + 0.2 * mix(0.5, slub, mid)) * (0.86 + 0.28 * big));
  }
  if (n.y > 0.5) {
    // polished stone: grains, clouds, veins
    float sp = hkN(q * 300.0), sp2 = hkN(q * 34.0), cl = hkN(q * 4.0), vn = 1.0 - smoothstep(0.0, 0.03, abs(hkN(q * 1.1 + 3.0) - 0.5)), vn2 = 1.0 - smoothstep(0.0, 0.02, abs(hkN(q * 3.3 + 9.0) - 0.5));
    shine = 0.5;
    return vec3(knee * (0.92 + 0.16 * mix(0.5, sp, fine)) * (0.91 + 0.18 * mix(0.5, sp2, mid)) * (0.92 + 0.15 * cl) * (1.0 - 0.2 * vn) * (1.0 - 0.12 * vn2 * mid) * (0.94 + 0.12 * big)) * vec3(1.0, 0.99, 0.96 + 0.06 * cl);
  }
  if (n.y < -0.5) {
    // ceiling board: boards of 60 cm, rows of pinholes, a soft unevenness
    vec2 cell = q / 0.014, f = fract(cell) - 0.5, bd = (0.5 - abs(fract(q / 0.6) - 0.5)) * 0.6;
    float pin = (1.0 - smoothstep(0.1, 0.22, length(f))) * step(0.35, hkH(floor(cell)));
    float seam = (1.0 - smoothstep(0.003, 0.003 + px, min(bd.x, bd.y))) * min(1.0, 0.01 / px), tone = hkH(floor(q / 0.6));
    return vec3(knee * (1.0 - 0.3 * pin * fine) * (1.0 - 0.3 * seam * seams) * (0.93 + 0.1 * tone * mid) * (0.86 + 0.26 * big) * (0.9 + 0.2 * mix(0.5, hkN(q * 30.0), mid)));
  }
  // plaster and paint: the roller's stipple, the trowel's broad strokes, the sheets' joints showing through
  float peel = hkN(q * 120.0), tr = hkN(vec2(q.x * 2.2, q.y * 6.0)), tr2 = hkN(q * 19.0);
  shine = 0.2;
  return vec3(knee * (0.9 + 0.2 * mix(0.5, peel, fine)) * (0.87 + 0.24 * tr) * (0.9 + 0.2 * mix(0.5, tr2, mid)) * (0.92 + 0.16 * big));
}
`;
const indoors = (key: string, map: THREE.Texture | null) =>
  patch(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.8, alphaTest: map ? 0.4 : 0, side: THREE.DoubleSide }), key, (f) =>
    (map ? f : f.replace('void main() {', `${STUFF}\nvoid main() {`)).replace(
      '#include <opaque_fragment>',
      `{
        vec3 n = normalize(vHkN);
        if (dot(n, ktaCam - vHkP) < 0.0) n = -n;
        float lit = n.y > 0.4 ? 1.0 : n.y < -0.4 ? 0.5 : 0.7 + 0.1 * n.x;
        float shop = max(uNightMix.z, 0.35);
        if (vAux.z < 0.0 && !gl_FrontFacing) discard; // (a wall of the next room, from behind)
        float own = mix(0.3, 0.33 * shop, uHeroNight) * abs(vAux.z);
        // floors and table tops shine a little, everything has a grain, corners of the room fall off
        float graze = pow(1.0 - clamp(abs(dot(normalize(ktaCam - vHkP), n)), 0.0, 1.0), 4.0);
        diffuseColor.rgb *= 0.93 + 0.09 * hkN(vHkP.xz * 2.3 + vHkP.y * 1.9) + 0.05 * hkN(vHkP.xz * 37.0 + vHkP.y * 41.0);
        // what the room is made of (indoors.ts room): boards or tiles underfoot, a skirting, a laid ceiling
        float part = floor(vHkT.x / 1000.0 + 0.5), shine = 0.35;
        vec2 iq = vHkT - vec2(part * 1000.0, 0.0), iw = fwidth(iq) + 1e-5;
        ${map ? '' : 'vec2 skQ = hkStuffQ(vHkP, n), skW = fwidth(skQ) + 1e-5;'}
        if (part == 1.0) {
          bool wood = diffuseColor.b < diffuseColor.r * 0.7;
          vec2 sz = wood ? vec2(1.3, 0.14) : vec2(0.6), g = iq / sz;
          if (wood) g.x += hkH(vec2(floor(g.y), 3.0));
          vec2 id = floor(g), e = (0.5 - abs(fract(g) - 0.5)) * sz, hw = max(vec2(wood ? 0.0012 : 0.002), iw * 0.5);
          float jn = max((1.0 - smoothstep(hw.x, hw.x + iw.x, e.x)) * min(1.0, (wood ? 0.0024 : 0.004) / iw.x), (1.0 - smoothstep(hw.y, hw.y + iw.y, e.y)) * min(1.0, (wood ? 0.0024 : 0.004) / iw.y));
          float far = clamp(max(iw.x, iw.y) * 8.0, 0.0, 1.0);
          diffuseColor.rgb *= mix(1.0, (wood ? 0.74 + 0.5 * hkH(id) : 0.95 + 0.1 * hkH(id)), 1.0 - 0.5 * far) * (wood ? 0.86 + 0.28 * mix(hkN(vec2(iq.x * 3.0, iq.y * 90.0) + id * 7.0), 0.5, far) : 0.94 + 0.12 * hkN(iq * 4.0 + id * 5.0));
          diffuseColor.rgb *= 1.0 - (wood ? 0.6 : 0.4) * jn;
          shine = wood ? 0.22 : 0.42;
        } else if (part == 2.0) {
          float sk = 1.0 - smoothstep(0.09, 0.09 + iw.y, iq.y), pv = 0.5 - abs(fract(iq.x / 1.2) - 0.5), pw = iw.x / 1.2;
          diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.18 * (1.0 - smoothstep(0.002, 0.002 + pw, pv)) * min(1.0, 0.004 / pw)), diffuseColor.rgb * 0.38, sk);
          // darker towards the floor, a wash of the lamps under the ceiling
          lit *= (0.78 + 0.22 * smoothstep(0.0, 1.1, iq.y)) * (1.0 + 0.22 * smoothstep(1.4, 2.6, iq.y) * (0.6 + 0.4 * cos(iq.x * 4.19)));
        } else if (part == 3.0) {
          vec2 e = (0.5 - abs(fract(iq / 0.6) - 0.5)) * 0.6, l = (1.0 - smoothstep(vec2(0.008), 0.008 + iw, e)) * clamp(0.016 / iw, 0.0, 1.0);
          diffuseColor.rgb *= 1.0 - 0.2 * max(l.x, l.y);
        }
        vec3 stuff = vec3(1.0);
        ${map ? '' : 'if (vAux.x < 1.25 && !(part == 1.0 && diffuseColor.b < diffuseColor.r * 0.7)) { float sh; stuff = hkStuff(diffuseColor.rgb, skQ, skW, n, part == 0.0 ? 1.0 : 0.0, sh); if (part == 0.0) shine = sh; }'}
        lit *= n.y > 0.4 ? 0.8 + 0.2 * hkN(vHkP.xz * 0.9) : 1.0;
        diffuseColor.rgb += step(0.4, n.y) * graze * shine;
        float day = 0.5 * exp(-max(vAux.y, 0.0) / 1.8) * (1.0 - uHeroNight) * clamp(0.55 + 0.45 * n.y, 0.2, 1.0);
        outgoingLight = diffuseColor.rgb * (own * lit + day + vAux.x * mix(0.62, 0.5 * shop + 0.1, uHeroNight));
        ${map ? '' : '{ float L = dot(outgoingLight, vec3(0.3, 0.55, 0.15)), t = 0.42; if (L > t) outgoingLight *= (t + (L - t) / (1.0 + (L - t) * 1.5)) / L; outgoingLight *= stuff; }'}
      }
      #include <opaque_fragment>`,
    ),
  );

export function heroMaterials(tex: TextureSet['u']): Omit<HeroMats, 'sign' | 'pic'> {
  const walls = { tWallA: tex.tWallA, tWallN: tex.tWallN, tWallH: RELIEF.tWallH, uRelief: RELIEF.uRelief, uSunL: RELIEF.uSunL, uWet: SURFACE.uWet };
  const solid = (key: 'stone' | 'conc' | 'brick' | 'metal', q: Stuff, o: THREE.MeshStandardMaterialParameters) =>
    snowTop(
      patch(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, envMapIntensity: 0.5, ...o }), key, (f) =>
        f
          .replace('void main() {', `${wallHead()}\nvoid main() {`)
          .replace('#include <color_fragment>', `#include <color_fragment>${surface(q, key)}`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(clamp(roughnessFactor + hkRough, 0.12, 1.0), 0.16, 0.85 * hkDamp);')
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${SURFACE_NORMAL}`)
          // (the sun only: the sky still reaches into a joint)
          .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= hkSun;\nreflectedLight.directSpecular *= hkSun;'),
        walls),
    );
  const metal = solid('metal', { layer: 8, scale: 2.4, vary: 0.16, deep: 0.018, half: 0.006 }, { roughness: 0.42, metalness: 0.18, envMapIntensity: 0.85 });
  metal.side = THREE.DoubleSide;
  const glass = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.07, metalness: 0.62, envMapIntensity: 1.35 }), 'glass', (f) =>
    f
      .replace('void main() {', `${MASK}\n${HASHES}\n${roomHQHead()}\n${ROOMS}\nvoid main() {\nfloat hkU = hkUse(), hkFar = 0.0, hkLine = 0.0, hkOn = 0.0, hkWarm = 0.0, hkFrit = 0.0; vec2 hkCell = vec2(0.0); vec3 hkBehind = vec3(0.0);`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          vec2 w = fwidth(vHkT) + 1e-5, hw = vec2(abs(vAux.x), vAux.y);
          vec2 e = abs(fract(vHkT + 0.5) - 0.5);
          vec2 hv = max(hw, w * 0.5);
          vec2 ln = (1.0 - smoothstep(hv, hv + w, e)) * clamp(hw / (w * 0.5), 0.0, 1.0);
          hkLine = max(ln.x, ln.y);
          hkCell = floor(vHkT);
          hkFrit = step(3.5, hkU);
          float j = hkH(hkCell + 3.7), bl = 0.0;
          // (from far off, where a pane is a few pixels, a tower is one sheet of sky and not a wall of bricks)
          hkFar = smoothstep(0.07, 0.3, max(w.x, w.y));
          vec3 own = diffuseColor.rgb;
          diffuseColor.rgb *= mix(0.86 + 0.28 * fract(j * 13.0), 1.0, hkFar * 0.8);
          if (hkU > -0.5 && hkFrit < 0.5 && vAuxF.z < 12.0) {
            // (a pane of no known size: a round window, a skylight; no room is put behind it)
            hkWarm = hkH(hkCell + 41.0);
            hkBehind = diffuseColor.rgb * mix(0.1, 0.0, uHeroNight) + mix(vec3(1.0, 0.72, 0.42), vec3(0.94, 0.95, 0.9), hkWarm) * 0.2 * uHeroNight * step(hkWarm, hkU < 0.5 ? uNightMix.x : hkU < 1.5 ? uNightMix.y * 0.5 : uNightMix.z);
          } else if (hkU > -0.5 && hkFrit < 0.5) {
            HkRoom rm = hkRoomAt(hkU);
            float seed = floor(hkH(rm.id + 17.0) * 997.0) + 3.0, h = hkH(rm.id + 41.0);
            // offices go dark and stay lit by the tenancy, a stretch of a storey at a time, with a room or two
            // left on elsewhere; homes one by one; shops as they are
            float share = hkU < 0.5 ? uNightMix.x : hkU < 1.5 ? uNightMix.y : hkU < 2.5 ? uNightMix.z : 0.96;
            float zone = hkH(vec2(floor((rm.id.x + 3.0 * hkH(vec2(rm.id.y, 8.0))) / 3.0), rm.id.y) + 71.0);
            share = hkU < 0.5 ? (zone < share * 0.5 ? 0.88 : 0.05) : hkU < 1.5 ? share * 0.5 : share * 0.85;
            hkOn = step(h, share);
            hkWarm = hkU < 0.5 ? 0.35 + fract(zone * 91.7) * 0.65 : fract(h * 57.31) * (hkU < 1.5 ? 0.5 : 1.0);
            vec3 c = hkInside(rm, hkU, seed);
            // blinds let part way down (slats), curtains drawn to the side at home
            vec2 f = fract(vHkT), pn = hkPane();
            float drop = step(0.62, j) * step(1.0 - fract(j * 37.0) * 0.85, f.y);
            if (hkU > 0.5 && hkU < 1.5) drop = step(0.4, j) * step(abs(f.x - step(0.7, j)), 0.18 + 0.5 * fract(j * 23.0));
            bl = drop * step(hkU, 1.5);
            float y = f.y * pn.y / 0.05, sl = mix(0.72 + 0.28 * smoothstep(0.1, 0.9, fract(y)), 0.86, clamp(fwidth(y) * 1.6, 0.0, 1.0));
            if (hkU > 0.5) sl = 0.8 + 0.2 * sin(f.x * pn.x * 38.0 + 3.0 * hkN(vec2(f.x * pn.x * 6.0, seed)));
            vec3 cloth = mix(vec3(0.5, 0.49, 0.46), vec3(0.42, 0.37, 0.31), fract(j * 71.0)) * sl;
            vec3 tint = mix(vec3(1.0), own / max(max(own.r, own.g), max(own.b, 0.02)), 0.7);
            vec3 warm = mix(vec3(1.0, 0.76, 0.5), vec3(0.98, 1.0, 0.98), hkWarm);
            float away = smoothstep(0.015, 0.08, rm.mpp), day = mix(0.13, 0.32, step(0.5, h)) * mix(1.0, 0.5, away), dusk = hkOn * (hkU < 1.5 && hkU > 0.5 ? 0.2 + 0.3 * hkWarm : 0.3 + 0.3 * hkWarm) + 0.012;
            vec3 seen = mix(c * mix(vec3(day), warm * dusk, uHeroNight), cloth * mix(vec3(mix(0.34, 0.17, away)), warm * dusk * 0.75, uHeroNight), bl);
            seen = mix(seen, vec3(0.055, 0.058, 0.06), hkFar * 0.85 * (1.0 - uHeroNight));
            hkBehind = seen * tint;
            diffuseColor.rgb *= mix(0.5, 0.95, away);
          }
          if (hkFrit > 0.5) {
            // white dots printed on the glass, closer together towards the edges of a pane
            vec2 q = fract(vHkT), d = fract(vHkT * vec2(34.0, 46.0)) - 0.5;
            float rim = min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y)), big = mix(0.44, 0.3, smoothstep(0.0, 0.16, rim)), dt = max(w.x * 34.0, w.y * 46.0);
            float veil = mix(smoothstep(big + dt * 0.5, big - dt * 0.5, length(d)), 3.14 * big * big, clamp(dt * 1.5, 0.0, 1.0));
            // the storey behind them: its ceiling with rows of lamps, a wall seven metres in
            vec3 n = normalize(vHkN), rd = normalize(vHkP - ktaCam);
            vec3 b = vec3(dot(rd, vec3(n.z, 0.0, -n.x)), rd.y, max(dot(rd, -n), 0.03));
            float up = (1.0 - q.y) * 4.9 / max(b.y, 1e-3), back = 7.0 / b.z, m = min(up, back);
            vec3 p = vec3(vHkT.x * 3.5, 0.0, 0.0) + b * m;
            vec2 lq = fract(vec2(p.x, p.z) / 1.25) - 0.5;
            float lw = fwidth(p.z) + fwidth(p.x) + 0.02;
            float spot = up < back ? mix(1.0 - smoothstep(0.05, 0.05 + lw, length(lq)), 0.02, clamp(lw * 1.2, 0.0, 1.0)) : 0.0;
            vec3 room = vec3(0.075, 0.08, 0.068) * (up < back ? 1.25 : 0.75 + 0.35 * hkH(vec2(floor(p.x / 2.3), hkCell.y))) * mix(1.0, 0.6, m * b.z / 7.0);
            hkBehind = (room + spot * vec3(0.2, 0.175, 0.12)) * (1.0 - veil * 0.72);
            diffuseColor.rgb *= 0.25 + 1.3 * veil;
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, vAux.x < 0.0 ? vec3(0.018, 0.02, 0.022) : vec3(0.5, 0.52, 0.53), hkLine);
        }`,
      )
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor * (1.0 - 0.6 * hkFrit), 0.2, hkLine);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor + 0.05 * hkFrit, 0.5, hkLine);')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          // every pane hangs a hair off its neighbours, and float glass is not quite flat
          float j = hkH(hkCell), j2 = hkH(hkCell + 19.0);
          vec2 wv = vec2(hkN(vHkT * vec2(1.6, 0.7)) - 0.5, hkN(vHkT * vec2(0.6, 1.5) + 5.0) - 0.5);
          normal = normalize(normal + (vec3(j - 0.5, j2 - 0.5, 0.0) * 0.035 + vec3(wv, 0.0) * 0.02) * (1.0 - hkLine) * (1.0 - 0.8 * hkFar));
        }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          // (what the lamps inside leave on the glass itself)
          totalEmissiveRadiance += mix(vec3(1.0, 0.72, 0.42), vec3(0.94, 0.95, 0.9), hkWarm) * 0.02 * hkOn * uHeroNight * (1.0 - hkLine);
        }`,
      )
      .replace('#include <opaque_fragment>', `{
          float k = hkMask(normalize(vHkN), roughnessFactor);
          outgoingLight = totalDiffuse + (reflectedLight.directSpecular + reflectedLight.indirectSpecular * k * (1.0 + 1.7 * hkFrit)) + totalEmissiveRadiance + hkBehind * (1.0 - hkLine) * (hkFrit > 0.5 ? mix(1.0, 0.35, uHeroNight) : mix(0.35, 1.0, smoothstep(0.15, 0.75, abs(dot(normalize(vHkP - ktaCam), normalize(vHkN))))));
        }
        #include <opaque_fragment>`),
    ROOM_HQ as unknown as Record<string, THREE.IUniform>,
  );
  // Rooms behind clear glass: the ray from the eye goes on into a box a room wide, a storey high and
  // seven metres deep, and meets its back wall, a side, the floor or the lamps in the ceiling.
  const room = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0, envMapIntensity: 1.0 }), 'room', (f) =>
    f
      .replace(
        'void main() {',
        `${MASK}
        vec3 hkRoom(vec3 wall, out float lit) {
          vec3 n = normalize(vHkN), T = vec3(n.z, 0.0, -n.x);
          vec3 rd = normalize(vHkP - ktaCam);
          vec3 d = vec3(dot(rd, T), rd.y, max(dot(rd, -n), 0.02));
          float W = vAux.x, H = vAux.y, D = 7.5;
          vec2 cell = floor(vHkT / vec2(W, H));
          vec3 o = vec3(vHkT.x - cell.x * W, vHkT.y - cell.y * H, 0.0);
          vec3 t = vec3((d.x > 0.0 ? W - o.x : -o.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), (d.y > 0.0 ? H - o.y : -o.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y), D / d.z);
          float m = min(t.x, min(t.y, t.z));
          vec3 p = o + d * m;
          float h = hkH(cell + 9.0), kind = vAux.z;
          vec3 c;
          lit = 1.0;
          if (m == t.y) {
            if (d.y > 0.0) {
              // ceiling: rows of tubes or a grid of downlights
              vec2 g = kind < 1.5 ? vec2(fract(p.x / 2.4), fract(p.z / 1.5)) : vec2(fract(p.x / 1.5), fract(p.z / 1.5));
              float lamp = kind < 1.5 ? step(abs(g.y - 0.5), 0.04) * step(abs(g.x - 0.5), 0.36) : step(length(g - 0.5), 0.09);
              c = wall * 0.62 + lamp * vec3(2.2, 2.1, 1.9);
            } else {
              c = wall * vec3(0.40, 0.37, 0.33) * (0.9 + 0.2 * hkH(floor(p.xz / 0.6)));
              // stands and tables on the floor
              vec2 s = floor(p.xz / vec2(1.7, 1.5));
              vec2 q = fract(p.xz / vec2(1.7, 1.5));
              c = mix(c, vec3(0.5, 0.42, 0.34) * (0.5 + hkH(s + cell)), step(0.55, hkH(s + 3.0 + cell)) * step(0.2, q.x) * step(q.x, 0.8) * step(0.25, q.y) * step(q.y, 0.8));
            }
          } else {
            vec2 q = m == t.x ? p.zy : p.xy;
            c = wall * (m == t.x ? 0.62 : 0.8);
            // shelves of goods up to two metres and a half, a picture over them
            vec2 g = vec2(q.x / 0.21, q.y / 0.36), id = floor(g);
            float r = hkH(id + cell * 7.0);
            vec3 tone = vec3(fract(r * 7.1), fract(r * 13.7), fract(r * 5.3));
            // (mostly pale boxes and dark ones, a strong colour here and there)
            vec3 good = mix(vec3(0.2 + 0.6 * tone.x), tone * 0.7 + 0.08, 0.22 + 0.5 * step(0.86, r));
            float on = step(q.y, 2.5) * step(0.35, q.y) * step(0.12, fract(g.x)) * step(0.28, fract(g.y)) * step(0.16, fract(q.x / 1.9));
            float shop = kind < 1.5 ? step(hkH(cell + 21.0), kind < 0.5 ? 0.8 : 0.5) : 0.0;
            c = mix(c, good * 0.75, on * shop);
            vec2 pic = abs(vec2(fract(q.x / 3.4) - 0.5, (q.y - H * 0.72) / (H * 0.36)));
            if (H > 4.0 && kind < 1.5 && pic.x < 0.36 && pic.y < 0.5) c = mix(vec3(0.9, 0.86, 0.8), vec3(fract(h * 9.0), fract(h * 23.0), fract(h * 31.0)) * 0.7 + 0.2, smoothstep(0.0, 0.5, pic.y)) * 1.1;
          }
          // falls off towards the back
          c *= mix(1.0, 0.55, clamp(p.z / D, 0.0, 1.0));
          return c;
        }
        void main() {`,
      )
      .replace('#include <color_fragment>', 'vec3 hkWall = vColor.rgb; diffuseColor.rgb = vec3(0.02);')
      .replace(
        '#include <opaque_fragment>',
        `{
          float lit;
          vec3 c = hkRoom(hkWall, lit);
          float shop = max(uNightMix.z, 0.35);
          c *= mix(0.3, 0.4 * shop, uHeroNight);
          vec3 n = normalize(vHkN);
          float fr = 0.12 + 0.84 * pow(1.0 - clamp(abs(dot(normalize(vHkP - ktaCam), n)), 0.0, 1.0), 5.0);
          float k = hkMask(n, 0.0);
          outgoingLight = c * (1.0 - fr) + reflectedLight.directSpecular * 0.4 + reflectedLight.indirectSpecular * k * 3.0;
        }
        #include <opaque_fragment>`,
      ),
  );
  const lamp = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), 'lamp', (f) =>
    f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(0.7, 2.2, uHeroNight);'),
  );
  lamp.side = THREE.DoubleSide;
  const face = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34 }), 'face', (f) =>
    f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(vAux.x, vAux.y, uHeroNight);'),
  );
  // Clear glass: what it mirrors goes over what is behind it.
  const pane = patch(new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.04, metalness: 0, transparent: true, depthWrite: false }), 'pane', (f) =>
    f.replace('void main() {', `${MASK}\nvoid main() {`).replace(
      '#include <opaque_fragment>',
      `{
        vec3 n = normalize(vHkN);
        float fr = min(0.92, 0.13 * vAux.y + 0.85 * pow(1.0 - clamp(abs(dot(normalize(vHkP - ktaCam), n)), 0.0, 1.0), 5.0));
        float k = hkMask(n, -1.0);
        outgoingLight = reflectedLight.directSpecular * 0.5 + reflectedLight.indirectSpecular * k * 3.0 * vAux.y;
        diffuseColor.a = 1.0 - (1.0 - fr) * (1.0 - vAux.x);
      }
      #include <opaque_fragment>`,
    ),
  );
  pane.blending = THREE.CustomBlending;
  pane.blendSrc = THREE.OneFactor;
  pane.blendDst = THREE.OneMinusSrcAlphaFactor;
  pane.blendSrcAlpha = THREE.ZeroFactor;
  pane.blendDstAlpha = THREE.OneFactor;
  const wash = patch(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 'wash', (f) =>
    f.replace('#include <opaque_fragment>', 'outgoingLight = vColor.rgb * mix(0.3, 0.9, uHeroNight); diffuseColor.a = 0.0;\n#include <opaque_fragment>'),
  );
  wash.blending = THREE.CustomBlending;
  wash.blendSrc = THREE.OneFactor;
  wash.blendDst = THREE.OneFactor;
  wash.blendSrcAlpha = THREE.ZeroFactor;
  wash.blendDstAlpha = THREE.OneFactor;
  // A stair well that goes down: the ground of the map cannot be cut open, so its lid is drawn with
  // what the eye would see through it, treads and tiled walls, met one after another.
  const pit = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), 'pit', (f) =>
    f.replace(
      '#include <opaque_fragment>',
      `{
        vec3 N = normalize(vHkN), rd = normalize(vHkP - ktaCam);
        vec3 d = vec3(dot(rd, vec3(N.z, 0.0, -N.x)), min(rd.y, -0.004), dot(rd, -N));
        vec3 o = vec3(vHkT.x, 0.0, vHkT.y);
        float W = vAux.x, L = vAux.y, run = 0.29, rise = 0.17;
        float tx = d.x > 0.0 ? (W - o.x) / d.x : d.x < 0.0 ? -o.x / d.x : 1e4;
        float tz = d.z > 0.0 ? (L - o.z) / d.z : d.z < 0.0 ? -o.z / d.z : 1e4;
        float t = min(tx, tz), hit = tx < tz ? 1.0 : 2.0;
        for (int i = 0; i < 16; i++) {
          float y = -rise * float(i + 1), a = y / d.y, z = o.z + d.z * a;
          float z0 = run * float(i), z1 = i == 15 ? 1e3 : z0 + run;
          if (a < t && z >= z0 && z < z1) { t = a; hit = 0.0; }
        }
        vec3 p = o + d * t;
        vec3 c = vColor.rgb;
        float shade = 1.0;
        if (hit < 0.5) {
          c = vec3(0.13, 0.13, 0.135) * (0.85 + 0.3 * hkH(floor(p.xz * 90.0)));
          c *= 1.0 - 0.5 * step(fract(p.z / run), 0.12);
          shade = 1.0;
        } else {
          vec2 q = (hit < 1.5 ? p.zy : p.xy) / 0.3, e = abs(fract(q + 0.5) - 0.5), w = fwidth(q) + 1e-4;
          c *= 1.0 - 0.4 * max(1.0 - smoothstep(0.02, 0.02 + w.x, e.x), 1.0 - smoothstep(0.02, 0.02 + w.y, e.y));
          shade = 0.72;
          float line = p.y + 0.62 * min(p.z, 3.4) + (hit < 1.5 ? -0.55 : 0.0);
          c += vec3(1.0, 0.16, 0.1) * (0.25 * exp(-abs(line) * 4.0) + 3.0 * step(abs(line), 0.05)) * (hit < 1.5 ? 1.0 : 0.3);
        }
        float shop = max(uNightMix.z, 0.35);
        outgoingLight = c * shade * (0.42 * exp(p.y * 0.7) * (1.0 - uHeroNight) + mix(0.2, 0.34 * shop, uHeroNight));
      }
      #include <opaque_fragment>`,
    ),
  );
  const out = { pit, face, inn: indoors('inn', null), pane, wash, stone: solid('stone', { layer: 2, scale: 2.5, vary: 0.85, deep: 0.01, half: 0.004, laid: [5, 2.2] }, { roughness: 0.72 }), conc: solid('conc', { layer: 8, scale: 2.6, vary: 0.42, deep: 0.005, half: 0.005 }, { roughness: 0.86 }), brick: solid('brick', { layer: 0, scale: 1.8, vary: 0.8, deep: 0.009, half: 0.005, laid: [6, 1.1] }, { roughness: 0.88 }), metal, glass, room, lamp };
  for (const m of Object.values(out)) m.userData.hero = true;
  return out;
}
