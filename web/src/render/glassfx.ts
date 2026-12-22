// Breakable glass, the drawing side (the rules, the panes and the hits are play/glass.ts):
//
//  - the crack atlas: one 1024² canvas texture made the first time glass is damaged (until then a
//    1×1 placeholder sits in the samplers, so no shader changes and nothing loads at boot). Four
//    tiles, R crack lines, G hole, B crushed glass: 0 the spider web round a blunt blow on laminated
//    glass, 1 a bullet hole with its radial cracks and cone ring, 2 the few long running cracks of
//    ordinary (annealed) glass, 3 the straight cracks of wired glass;
//  - GLSL for the façade shader (world.ts FACADE): marks of damaged panes as uniform arrays, matched
//    to the pane a fragment belongs to by the same bay/storey maths the shader draws the windows
//    with (one call in each glazing branch), and the look of each failure: a web that stays in the
//    frame, a hole, jagged teeth left in the frame, a few crumbs round an empty frame, a sagging
//    crazed sheet;
//  - the same marks for free-standing glass panels (station screen doors and balustrades, subway
//    car windows): a material patch on their shared transparent material, rectangles in the mesh's
//    own space, broken panes discarded;
//  - falling glass: long shards, small cubes of tempered glass and crazed flakes of laminated glass
//    as three instanced meshes (made at the first break), thrown out of the frame, bouncing once
//    and lying on the ground for a while. Each has its own canvas texture.
import * as THREE from 'three';

/** Glass kinds (play/glass.ts KINDS, same order). */
export const GK = { ANNEALED: 0, TEMPERED: 1, LAMINATED: 2, WIRED: 3, SECURITY: 4 } as const;
export type GK = (typeof GK)[keyof typeof GK];
/** Mark states: crack from a blow, bullet hole, broken out, blast (area), laminated given way. */
export const GS = { CRACK: 0, BULLET: 1, BROKEN: 2, BLAST: 3, SAG: 4 } as const;
export type GS = (typeof GS)[keyof typeof GS];

// ---------------------------------------------------------------------------- crack atlas
const placeholder = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
placeholder.needsUpdate = true;
/** Shared by every glass shader: the crack atlas (a placeholder until the first damage). */
export const GLASS_TEX = { value: placeholder as THREE.Texture };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Draw one tile (512²) of the atlas into three grey canvases (lines, hole, crushed). */
function drawTile(tile: number, L: CanvasRenderingContext2D, H: CanvasRenderingContext2D, C: CanvasRenderingContext2D, ox: number, oy: number) {
  const S = 512, R = S / 2, r = rng(91 + tile * 7717);
  const P = (x: number, y: number): [number, number] => [ox + R + x * R, oy + R + y * R];
  const line = (pts: [number, number][], w: number, a = 1) => {
    L.strokeStyle = `rgba(255,255,255,${a})`;
    L.lineWidth = w;
    L.lineJoin = 'round';
    L.lineCap = 'round';
    L.beginPath();
    pts.forEach(([x, y], i) => (i ? L.lineTo(...P(x, y)) : L.moveTo(...P(x, y))));
    L.stroke();
  };
  const blob = (g: CanvasRenderingContext2D, rad: number, jag: number, a = 1) => {
    g.fillStyle = `rgba(255,255,255,${a})`;
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * Math.PI * 2, q = rad * (1 + (r() - 0.5) * jag);
      const [x, y] = P(Math.cos(t) * q, Math.sin(t) * q);
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.fill();
  };
  // A crack: a wandering polyline from (x, y) along angle a for length len.
  const run = (x: number, y: number, a: number, len: number, w: number, wob: number, alpha = 1): [number, number][] => {
    const pts: [number, number][] = [[x, y]];
    const n = Math.max(3, Math.round(len / 0.05));
    for (let i = 0; i < n; i++) {
      a += (r() - 0.5) * wob;
      x += (Math.cos(a) * len) / n;
      y += (Math.sin(a) * len) / n;
      if (Math.hypot(x, y) > 0.94) break;
      pts.push([x, y]);
    }
    line(pts, w, alpha);
    return pts;
  };
  if (tile === 0 || tile === 1) {
    // spokes, then rings as chords between neighbouring spokes (the web)
    const bullet = tile === 1;
    const ns = bullet ? 11 + Math.floor(r() * 5) : 16 + Math.floor(r() * 7);
    const spokes: [number, number][][] = [];
    for (let i = 0; i < ns; i++) {
      const a = ((i + r() * 0.6) / ns) * Math.PI * 2;
      const len = bullet ? 0.45 + r() * 0.45 : 0.7 + r() * 0.24;
      const pts: [number, number][] = [];
      let x = Math.cos(a) * (bullet ? 0.05 : 0.03), y = Math.sin(a) * (bullet ? 0.05 : 0.03), aa = a;
      pts.push([x, y]);
      for (let k = 0; k < 18; k++) {
        aa += (r() - 0.5) * 0.18;
        x += (Math.cos(aa) * len) / 18;
        y += (Math.sin(aa) * len) / 18;
        if (Math.hypot(x, y) > 0.94) break;
        pts.push([x, y]);
      }
      spokes.push(pts);
      line(pts, bullet ? 1.6 : 2.2 - (i % 3) * 0.4, 0.95);
      // short side branches
      if (!bullet && r() < 0.6) {
        const j = 4 + Math.floor(r() * (pts.length - 5));
        if (pts[j]) run(pts[j][0], pts[j][1], aa + (r() < 0.5 ? 0.6 : -0.6), 0.15 + r() * 0.2, 1.2, 0.4, 0.8);
      }
    }
    const rings = bullet ? [0.12, 0.24] : [0.09, 0.16, 0.26, 0.38, 0.52, 0.68];
    for (const rr of rings) {
      for (let i = 0; i < ns; i++) {
        if (r() < (bullet ? 0.45 : 0.18)) continue;
        const A = spokes[i], B = spokes[(i + 1) % ns];
        const pick = (s: [number, number][]) => s[Math.min(s.length - 1, Math.max(0, Math.round((rr / 0.94) * 18 * (0.85 + r() * 0.3))))];
        const a = pick(A), b = pick(B);
        if (!a || !b || Math.hypot(...a) < rr * 0.6 || Math.hypot(...b) < rr * 0.6) continue;
        // a chord that sags a little toward the centre
        const mx = (a[0] + b[0]) * 0.5 * (0.93 + r() * 0.05), my = (a[1] + b[1]) * 0.5 * (0.93 + r() * 0.05);
        line([a, [mx, my], b], 1.3 + r() * 0.6, 0.85);
      }
    }
    if (bullet) {
      // the cone: a frosted ring round a clean hole
      blob(C, 0.13, 0.25, 0.9);
      blob(H, 0.042, 0.35);
      C.globalCompositeOperation = 'destination-out';
      blob(C, 0.042, 0.35);
      C.globalCompositeOperation = 'source-over';
    } else {
      // crushed to powder at the blow
      blob(C, 0.075, 0.5, 1);
      blob(C, 0.13, 0.6, 0.45);
    }
  } else if (tile === 2) {
    // annealed: a few long cracks running from the blow to the edges, branching
    const n = 4 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.8;
      const pts = run(0, 0, a, 0.9, 2.4, 0.5);
      for (let k = 0; k < 2; k++) {
        const p = pts[2 + Math.floor(r() * Math.max(1, pts.length - 3))];
        if (p) run(p[0], p[1], a + (r() - 0.5) * 1.6, 0.25 + r() * 0.4, 1.5, 0.5, 0.85);
      }
    }
    for (let i = 0; i < 5; i++) {
      const a0 = r() * Math.PI * 2, rr = 0.06 + r() * 0.12;
      const pts: [number, number][] = [];
      for (let k = 0; k <= 4; k++) pts.push([Math.cos(a0 + k * 0.25) * rr, Math.sin(a0 + k * 0.25) * rr]);
      line(pts, 1.2, 0.7);
    }
    blob(C, 0.03, 0.6, 0.9);
  } else {
    // wired: cracks run straight between the wires, in short kinked steps
    const n = 7 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      let a = (i / n) * Math.PI * 2 + r() * 0.5, x = 0, y = 0;
      const pts: [number, number][] = [[0, 0]];
      for (let k = 0; k < 9; k++) {
        if (r() < 0.35) a += (r() < 0.5 ? 1 : -1) * Math.PI / 4;
        x += Math.cos(a) * 0.1;
        y += Math.sin(a) * 0.1;
        if (Math.hypot(x, y) > 0.92) break;
        pts.push([x, y]);
      }
      line(pts, 2, 0.95);
    }
    for (const rr of [0.2, 0.42, 0.66]) {
      const pts: [number, number][] = [];
      const k0 = Math.floor(r() * 8);
      for (let k = 0; k < 5; k++) {
        const t = ((k0 + k) / 8) * Math.PI * 2;
        pts.push([Math.cos(t) * rr, Math.sin(t) * rr]);
      }
      line(pts, 1.4, 0.8);
    }
    blob(C, 0.06, 0.5, 0.8);
  }
}

let atlasMade = false;
/** Make the crack atlas (once, the first time glass is damaged). */
export function ensureCrackAtlas() {
  if (atlasMade) return;
  atlasMade = true;
  const S = 1024;
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    g.fillStyle = '#000';
    g.fillRect(0, 0, S, S);
    return { c, g };
  };
  const l = mk(), h = mk(), cr = mk();
  for (let t = 0; t < 4; t++) {
    const ox = (t % 2) * 512, oy = Math.floor(t / 2) * 512;
    for (const x of [l, h, cr]) {
      x.g.save();
      x.g.beginPath();
      x.g.rect(ox + 4, oy + 4, 504, 504);
      x.g.clip();
    }
    drawTile(t, l.g, h.g, cr.g, ox, oy);
    for (const x of [l, h, cr]) x.g.restore();
  }
  const out = document.createElement('canvas');
  out.width = out.height = S;
  const og = out.getContext('2d')!;
  const img = og.createImageData(S, S);
  const dl = l.g.getImageData(0, 0, S, S).data, dh = h.g.getImageData(0, 0, S, S).data, dc = cr.g.getImageData(0, 0, S, S).data;
  for (let i = 0; i < S * S * 4; i += 4) {
    img.data[i] = dl[i];
    img.data[i + 1] = dh[i];
    img.data[i + 2] = dc[i];
    img.data[i + 3] = 255;
  }
  og.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(out);
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  GLASS_TEX.value = t;
}

// ---------------------------------------------------------------------------- GLSL
/**
 * One mark on one pane: (crack lines, hole, crushed, wire) at fragment `fuv` of a pane whose glass
 * is `gr` (u0, v0, u1, v1, metres), the mark at `mu`, state `st`, glass kind `kd`, size `sz` (m),
 * seed `sd`. Shared by the façade and the panel shaders.
 */
const MARK_GLSL = /* glsl */ `
uniform sampler2D tGlCrack;
vec3 kGlTex(vec2 q, vec2 gx, vec2 gy, float tile) {
  if (abs(q.x) > 0.98 || abs(q.y) > 0.98) return vec3(0.0);
  vec2 o = vec2(mod(tile, 2.0), floor(tile / 2.0)) * 0.5;
  return textureGrad(tGlCrack, o + (q * 0.5 + 0.5) * 0.5, gx * 0.25, gy * 0.25).rgb;
}
vec4 kGlMark(vec2 fuv, vec2 gx, vec2 gy, vec4 gr, vec2 mu, float st, float kd, float sz, float sd) {
  vec2 gc = 0.5 * (gr.xy + gr.zw), gh = max(0.5 * (gr.zw - gr.xy), vec2(0.05));
  vec2 e2 = gh - abs(fuv - gc);
  float edge = min(e2.x, e2.y);
  float along = e2.x < e2.y ? fuv.y : fuv.x;
  float a = sd * 6.2832;
  mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a));
  vec4 o = vec4(0.0);
  if (st < 1.5) {
    // a crack round a blow (the kind's own pattern) or a bullet hole
    float tile = st > 0.5 ? 1.0 : kd < 0.5 ? 2.0 : (kd > 2.5 && kd < 3.5) ? 3.0 : 0.0;
    vec3 t = kGlTex(R * (fuv - mu) / sz, R * gx / sz, R * gy / sz, tile);
    o = vec4(t.r, t.g, t.b, (kd > 2.5 && kd < 3.5) ? step(length(fuv - mu), sz * 0.9) : 0.0);
  } else if (st < 3.5) {
    if (kd < 0.5) {
      // annealed: long jagged teeth stay in the frame, the rest has fallen out
      float seg = along / 0.17 + sd * 17.0;
      float depth = (0.025 + 0.32 * pow(kH1(floor(seg) + 3.1), 2.0)) * min(1.0, min(gh.x, gh.y) * 1.5);
      float tooth = depth * (1.0 - abs(fract(seg) * 2.0 - 1.0));
      float keep = step(edge, tooth + 0.01);
      o = vec4(keep * 0.35 * step(edge, 0.006 + tooth * 0.08), 1.0 - keep, 0.0, 0.0);
      // a running crack or two across the teeth
      // (its width from gx, gy, not fwidth: a derivative inside the marks' loop makes ANGLE flatten
      // every if round the call, up to the whole wall and roof branches: tools/checks/flatcheck.mjs)
      vec2 ga = e2.x < e2.y ? vec2(gx.y, gy.y) : vec2(gx.x, gy.x);
      vec2 ge = e2.x < e2.y ? vec2(gx.x, gy.x) * -sign(fuv.x - gc.x) : vec2(gx.y, gy.y) * -sign(fuv.y - gc.y);
      vec2 gw = abs(ga * 3.1 + ge * 9.0);
      o.x = max(o.x, keep * kPulse(along * 3.1 + edge * 9.0 + sd * 5.0, 0.0, 0.05, gw.x + gw.y));
    } else if (kd < 1.5) {
      // tempered: the whole pane has gone to cubes; a few crumbs cling round the frame
      vec2 cc = floor(fuv / 0.012);
      float keep = step(edge, 0.006 + 0.018 * kH2(cc + sd * 13.0));
      o = vec4(keep * 0.6, 1.0 - keep, keep, 0.0);
    } else if (kd > 2.5 && kd < 3.5) {
      // wired: the wire holds the cracked pieces in place; through where it was struck
      vec3 t = kGlTex(R * (fuv - mu) / (max(gh.x, gh.y) * 1.3), R * gx / (max(gh.x, gh.y) * 1.3), R * gy / (max(gh.x, gh.y) * 1.3), 3.0);
      float h = step(length(fuv - mu), sz * (0.55 + 0.25 * kN(fuv * 11.0 + sd * 7.0)));
      o = vec4(max(t.r, 0.3), h, 0.25 + 0.5 * t.b, 1.0);
    } else {
      st = 4.0;
    }
  }
  if (st > 3.5) {
    // laminated given way: the sheet sags in the frame, crazed all over, torn through at the blows
    float s = max(gh.x, gh.y) * 1.35;
    vec3 t = kGlTex(R * (fuv - mu) / s, R * gx / s, R * gy / s, 0.0);
    float h = step(length((fuv - mu) / gh), 0.42 + 0.16 * kN(fuv * 7.0 + sd * 3.0));
    o = vec4(max(t.r, 0.4), h, 0.45 + 0.55 * t.b, 0.0);
  }
  return o;
}
`;

/** Marks on the façade (play/glass.ts fills them nearest the camera first). */
export const FACADE_GLASS_N = 16;
export const FACADE_GLASS = {
  /** Pane marks: building seed, facade u, v (+ the stair bay shift), code = kind + 8 * state.
   *  Blasts: world x, y, z, code. */
  uGlA: { value: Array.from({ length: FACADE_GLASS_N }, () => new THREE.Vector4()) },
  /** Pane marks: world x, z (to tell buildings of one seed apart), size (m), seed. Blasts: radius. */
  uGlB: { value: Array.from({ length: FACADE_GLASS_N }, () => new THREE.Vector4()) },
  uGlN: { value: 0 },
  tGlCrack: GLASS_TEX,
};

/** Façade shader: declarations (after the hashes). */
export const FACADE_GLASS_HEAD = /* glsl */ `
#define KGL_N ${FACADE_GLASS_N}
uniform vec4 uGlA[KGL_N];
uniform vec4 uGlB[KGL_N];
uniform int uGlN;
${MARK_GLSL}
// ---- [glass damage] on one pane of the façade (render/glassfx.ts, play/glass.ts) ----
// gm glass coverage; fuv the fragment on the glass plane (facade u, v in m); cs, oy the pane cells
// (size, height of the first); vAdd the shift the cell maths gives v (stair bays); gr this pane's
// glass (u0, v0, u1, v1); gk the branch's own glass kind (for blasts); open what an empty frame
// shows; seed the building's; tw the wall's tangent along +u; refl the sky reflection.
void kGlass(float gm, vec2 fuv, vec2 cs, float oy, float vAdd, vec4 gr, float gk, vec3 open, float seed, vec3 tw, vec3 refl, inout vec3 col, inout vec3 emis, inout float rough) {
  if (uGlN == 0 || gm < 0.001) return;
  vec2 cell = floor((fuv - vec2(0.0, oy)) / cs);
  vec2 gx = dFdx(fuv), gy = dFdy(fuv);
  vec2 gc = 0.5 * (gr.xy + gr.zw), gh = 0.5 * (gr.zw - gr.xy);
  vec4 acc = vec4(0.0);
  for (int i = 0; i < KGL_N; i++) {
    if (i >= uGlN) break;
    vec4 A = uGlA[i], B = uGlB[i];
    float st = floor(A.w / 8.0), kd = A.w - st * 8.0;
    vec2 mu = vec2(A.y, A.z + vAdd);
    if (st > 2.5 && st < 3.5) {
      // blast: every pane whose middle is in reach (some near the edge hold)
      vec3 cw = vWP + tw * (gc.x - fuv.x) + vec3(0.0, gc.y - fuv.y, 0.0);
      if (distance(cw, A.xyz) > B.x * (0.6 + 0.4 * kH2(cell + B.w))) continue;
      kd = gk;
      st = (kd > 1.5 && kd < 2.5) || kd > 3.5 ? 4.0 : 2.0;
      mu = gc + (vec2(kH2(cell * 1.3 + B.w), kH2(cell * 2.7 + B.w)) - 0.5) * gh;
      B.zw = vec2(0.3, kH2(cell + 7.7));
    } else {
      if (abs(A.x - seed) > 0.5 || distance(vWP.xz, B.xy) > 12.0) continue;
      if (floor((mu - vec2(0.0, oy)) / cs) != cell) continue;
    }
    acc = max(acc, kGlMark(fuv, gx, gy, gr, mu, st, kd, B.z, B.w));
  }
  float hole = acc.y, crack = acc.x * (1.0 - hole), frost = acc.z * (1.0 - hole);
  if (acc.w > 0.0) {
    // wired glass: the wire mesh shows where the glass has crazed
    vec2 w = fuv / 0.025;
    float wl = max(kPulse(w.x, 0.0, 0.08, fwidth(w.x)), kPulse(w.y, 0.0, 0.08, fwidth(w.y))) * acc.w;
    col = mix(col, vec3(0.2, 0.2, 0.21), wl * 0.85 * gm);
  }
  float k = gm;
  col = mix(col, vec3(0.6, 0.64, 0.64), frost * 0.6 * k);
  col = mix(col, vec3(0.8, 0.83, 0.83), crack * 0.85 * k);
  emis = emis * (1.0 - 0.6 * max(crack, frost) * k) + (refl * 0.45 + 0.025) * crack * k;
  rough = mix(rough, 0.45, max(crack, frost) * k);
  col = mix(col, vec3(0.012), hole * k);
  emis = mix(emis, open * gm, hole * k);
  rough = mix(rough, 0.95, hole * k);
}
`;

// ---------------------------------------------------------------------------- panels
export const PANEL_GLASS_N = 12;
/** One set of free-standing panels sharing a material (play/glass.ts fills the marks). */
export interface PanelUniforms {
  uPgA: { value: THREE.Vector4[] };
  uPgB: { value: THREE.Vector4[] };
  uPgC: { value: THREE.Vector4[] };
  uPgD: { value: THREE.Vector4[] };
  uPgN: { value: number };
}
export function panelUniforms(): PanelUniforms {
  const v = () => Array.from({ length: PANEL_GLASS_N }, () => new THREE.Vector4());
  return { uPgA: { value: v() }, uPgB: { value: v() }, uPgC: { value: v() }, uPgD: { value: v() }, uPgN: { value: 0 } };
}

/**
 * Let a transparent glass material show damage on its panels: per mark A = centre (mesh space) and
 * code, B = axis along the pane and half width, C = axis up and half height, D = hit (pane u, v),
 * size, seed. Broken glass is cut away; cracks and crushed glass are drawn opaque-white.
 */
export function breakableGlass(mat: THREE.MeshStandardMaterial, u: PanelUniforms) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    prev?.call(mat, s, r);
    Object.assign(s.uniforms, u, { tGlCrack: GLASS_TEX });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPgP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPgP = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vPgP;
#define PG_N ${PANEL_GLASS_N}
uniform vec4 uPgA[PG_N];
uniform vec4 uPgB[PG_N];
uniform vec4 uPgC[PG_N];
uniform vec4 uPgD[PG_N];
uniform int uPgN;
float kH1(float n) { n = fract(n * 0.1031); n *= n + 33.33; n *= n + n; return fract(n); }
float kH2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float kN(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(kH2(i), kH2(i + vec2(1.0, 0.0)), f.x), mix(kH2(i + vec2(0.0, 1.0)), kH2(i + vec2(1.0, 1.0)), f.x), f.y); }
float kPI(float x, float a, float b) { return floor(x) * (b - a) + clamp(fract(x), a, b) - a; }
float kPulse(float x, float a, float b, float w) { w = max(w, 1e-4); return clamp((kPI(x + 0.5 * w, a, b) - kPI(x - 0.5 * w, a, b)) / w, 0.0, 1.0); }
${MARK_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
if (uPgN > 0) {
  vec4 acc = vec4(0.0);
  vec3 pgx = dFdx(vPgP), pgy = dFdy(vPgP);
  for (int i = 0; i < PG_N; i++) {
    if (i >= uPgN) break;
    vec3 d = vPgP - uPgA[i].xyz;
    vec3 U = uPgB[i].xyz, V = uPgC[i].xyz;
    vec2 h = vec2(uPgB[i].w, uPgC[i].w);
    vec2 fuv = vec2(dot(d, U), dot(d, V));
    if (abs(dot(d, cross(U, V))) > 0.06 || abs(fuv.x) > h.x + 0.01 || abs(fuv.y) > h.y + 0.01) continue;
    float st = floor(uPgA[i].w / 8.0), kd = uPgA[i].w - st * 8.0;
    acc = max(acc, kGlMark(fuv, vec2(dot(pgx, U), dot(pgx, V)), vec2(dot(pgy, U), dot(pgy, V)), vec4(-h, h), uPgD[i].xy, st, kd, uPgD[i].z, uPgD[i].w));
  }
  if (acc.y > 0.5) discard;
  float wl = acc.w * 0.35 * (1.0 - acc.y); // wired glass: the wire mesh greys the crazed area
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.9), max(acc.x, acc.z * 0.8));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2), wl);
  diffuseColor.a = max(diffuseColor.a, max(max(acc.x * 0.9, acc.z * 0.75), wl));
}`,
      );
  };
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  // one program for every set (the uniforms are each material's own)
  mat.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|pglass-2`;
}

// ---------------------------------------------------------------------------- debris
function glassCanvas(kind: 'shard' | 'cube' | 'flake') {
  const S = 128, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const r = rng(kind === 'shard' ? 5 : kind === 'cube' ? 17 : 29);
  if (kind === 'shard') {
    // clear sheet glass: pale sea-green body, a darker green where the edge shows its thickness,
    // a few bright streaks of reflected sky
    const gr = g.createLinearGradient(0, 0, S, S);
    gr.addColorStop(0, '#9fc2bb');
    gr.addColorStop(0.5, '#c9e0da');
    gr.addColorStop(1, '#8cb3ac');
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
    g.strokeStyle = '#4f7d72';
    g.lineWidth = 7;
    g.strokeRect(2, 2, S - 4, S - 4);
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = `rgba(255,255,255,${0.35 + r() * 0.4})`;
      g.lineWidth = 1 + r() * 2.5;
      const x = r() * S;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + S * 0.6, S);
      g.stroke();
    }
  } else if (kind === 'cube') {
    // tempered dice: a bluish green body crazed into facets, frosted where they meet
    g.fillStyle = '#7fa8a4';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) {
      const x = r() * S, y = r() * S, s = 6 + r() * 18;
      g.fillStyle = `rgba(${200 + r() * 55},${225 + r() * 30},${220 + r() * 35},${0.15 + r() * 0.35})`;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + s, y + r() * s * 0.5);
      g.lineTo(x + r() * s * 0.4, y + s);
      g.fill();
    }
    g.strokeStyle = 'rgba(240,250,248,0.8)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) {
      g.beginPath();
      g.moveTo(r() * S, r() * S);
      g.lineTo(r() * S, r() * S);
      g.stroke();
    }
  } else {
    // laminated flake: tinted sheet with the plastic interlayer's milky haze and a web of cracks
    g.fillStyle = '#93b4b0';
    g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(235,240,236,0.35)';
    g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(S / 2, S / 2);
      g.lineTo(S / 2 + Math.cos(a) * S, S / 2 + Math.sin(a) * S);
      g.stroke();
    }
    for (const rr of [14, 30, 48]) {
      g.beginPath();
      g.arc(S / 2, S / 2, rr, 0, Math.PI * 2);
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function shardGeometry() {
  // A thin sliver: a long triangle 6 mm thick, uvs over its face.
  const g = new THREE.BufferGeometry();
  const T = 0.003;
  const p = [
    [-0.5, -0.5],
    [0.5, -0.38],
    [0.08, 0.5],
  ];
  const pos: number[] = [], uv: number[] = [], nrm: number[] = [];
  const tri = (a: number[], b: number[], c: number[], n: number[], ua: number[], ub: number[], uc: number[]) => {
    pos.push(...a, ...b, ...c);
    nrm.push(...n, ...n, ...n);
    uv.push(...ua, ...ub, ...uc);
  };
  const v = (i: number, z: number) => [p[i][0], p[i][1], z];
  const u = (i: number) => [p[i][0] + 0.5, p[i][1] + 0.5];
  tri(v(0, T), v(1, T), v(2, T), [0, 0, 1], u(0), u(1), u(2));
  tri(v(0, -T), v(2, -T), v(1, -T), [0, 0, -1], u(0), u(2), u(1));
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    const ex = p[j][0] - p[i][0], ey = p[j][1] - p[i][1], l = Math.hypot(ex, ey);
    const n = [ey / l, -ex / l, 0];
    tri(v(i, T), v(i, -T), v(j, -T), n, [0, 0], [0, 0.04], [1, 0.04]);
    tri(v(i, T), v(j, -T), v(j, T), n, [0, 0], [1, 0.04], [1, 0]);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

interface Piece {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  q: THREE.Quaternion;
  w: THREE.Vector3;
  s: THREE.Vector3;
  floor: number;
  rest: boolean;
  age: number;
  life: number;
}

const MAXP = { shard: 260, cube: 900, flake: 60 } as const;
type PK = keyof typeof MAXP;

/** Falling and lying glass (made at the first break). */
export class GlassDebris {
  private meshes = {} as Record<PK, THREE.InstancedMesh>;
  private pieces: Record<PK, Piece[]> = { shard: [], cube: [], flake: [] };
  private m = new THREE.Matrix4();
  private qq = new THREE.Quaternion();
  private e = new THREE.Euler();
  private ax = new THREE.Vector3();
  private pv = new THREE.Vector3();
  private sv = new THREE.Vector3();
  private made = false;
  /** Pieces that came to rest this frame (for the tinkle). */
  landed = 0;

  constructor(private scene: THREE.Scene) {}

  private make() {
    if (this.made) return;
    this.made = true;
    const mat = (kind: PK) => new THREE.MeshStandardMaterial({ map: glassCanvas(kind), roughness: kind === 'flake' ? 0.3 : 0.08, metalness: 0.35, envMapIntensity: 1.6 });
    const geo: Record<PK, THREE.BufferGeometry> = {
      shard: shardGeometry(),
      cube: new THREE.BoxGeometry(1, 1, 1),
      flake: new THREE.BoxGeometry(1, 0.012, 1),
    };
    for (const k of Object.keys(MAXP) as PK[]) {
      const im = new THREE.InstancedMesh(geo[k], mat(k), MAXP[k]);
      im.name = `glass ${k}s`;
      im.count = 0;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.scene.add(im);
      this.meshes[k] = im;
    }
  }

  get count() {
    return this.pieces.shard.length + this.pieces.cube.length + this.pieces.flake.length;
  }

  /**
   * Throw `n` pieces of kind `k` from the pane (centre c, along t, half sizes hw, hh, outward n̂),
   * out at `speed`, landing on `floor`. Sizes in metres.
   */
  spawn(k: PK, n: number, c: THREE.Vector3, t: THREE.Vector3, nrm: THREE.Vector3, hw: number, hh: number, floor: number, speed: number, size: [number, number]) {
    this.make();
    const list = this.pieces[k];
    for (let i = 0; i < n; i++) {
      if (list.length >= MAXP[k]) list.shift();
      const a = (Math.random() * 2 - 1) * hw, b = (Math.random() * 2 - 1) * hh;
      const s = size[0] + Math.random() * (size[1] - size[0]);
      const out = speed * (0.3 + Math.random());
      const p: Piece = {
        x: c.x + t.x * a + nrm.x * 0.05,
        y: c.y + b,
        z: c.z + t.z * a + nrm.z * 0.05,
        vx: nrm.x * out + t.x * (Math.random() - 0.5) * speed,
        vy: (Math.random() - 0.3) * speed * 0.6,
        vz: nrm.z * out + t.z * (Math.random() - 0.5) * speed,
        q: new THREE.Quaternion().setFromEuler(this.e.set(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3)),
        w: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(18),
        s: k === 'shard' ? new THREE.Vector3(s * (0.25 + Math.random() * 0.4), s, 1) : k === 'cube' ? new THREE.Vector3(s, s * 0.7, s * (0.8 + Math.random() * 0.4)) : new THREE.Vector3(s, 1, s * (0.6 + Math.random() * 0.5)),
        floor,
        rest: false,
        age: 0,
        life: 70 + Math.random() * 50,
      };
      list.push(p);
    }
  }

  /** Drop everything (debug, or the area left). */
  clear() {
    for (const k of Object.keys(this.pieces) as PK[]) this.pieces[k].length = 0;
    if (this.made) for (const k of Object.keys(MAXP) as PK[]) this.meshes[k].count = 0;
  }

  update(dt: number) {
    if (!this.made) return;
    this.landed = 0;
    for (const k of Object.keys(MAXP) as PK[]) {
      const list = this.pieces[k];
      const im = this.meshes[k];
      let n = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.age += dt;
        if (!p.rest) {
          p.vy -= 9.8 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          const wl = p.w.length();
          if (wl > 1e-3) p.q.premultiply(this.qq.setFromAxisAngle(this.ax.copy(p.w).divideScalar(wl), wl * dt));
          const lift = k === 'cube' ? p.s.y * 0.5 : 0.004;
          if (p.y <= p.floor + lift) {
            p.y = p.floor + lift;
            if (p.vy < -2.2) {
              // one bounce, most of the speed lost; then it skids and stops
              p.vy *= -0.22;
              p.vx *= 0.45;
              p.vz *= 0.45;
              p.w.multiplyScalar(0.4);
            } else {
              p.rest = true;
              this.landed++;
              // lie flat on a face, turned any way round
              const yaw = Math.random() * 6.3;
              if (k === 'cube') p.q.setFromEuler(this.e.set(0, yaw, 0));
              else if (k === 'flake') p.q.setFromEuler(this.e.set((Math.random() - 0.5) * 0.1, yaw, (Math.random() - 0.5) * 0.1));
              else p.q.setFromEuler(this.e.set(Math.PI / 2, 0, yaw));
              p.age = 0;
            }
          }
        }
        // swept away after a while (shrinks over its last 3 s)
        const fade = p.rest ? Math.max(0, Math.min(1, (p.life - p.age) / 3)) : 1;
        if (fade <= 0) {
          list[i] = list[list.length - 1];
          list.pop();
          i--;
          continue;
        }
        this.m.compose(this.pv.set(p.x, p.y, p.z), p.q, this.sv.set(p.s.x * fade, p.s.y * fade, p.s.z * fade));
        im.setMatrixAt(n++, this.m);
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = n > 0;
    }
  }
}
