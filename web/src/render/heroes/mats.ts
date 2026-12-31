// What the hand-built buildings are drawn with: the page of their signs, painted once, and their
// materials (kit.ts says what each vertex carries for them).
import * as THREE from 'three';
import { bmMaterialGrey } from '../bmtex';
import { NIGHT_MIX } from '../nightlight';
import type { Arrays, Mat, SignRect } from './kit';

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

const VERT_DECL = '#include <common>\nattribute vec3 aux;\nvarying vec3 vAux;\nvarying vec3 vHkP;\nvarying vec3 vHkN;\nvarying vec2 vHkT;';
const VERT_BODY = `#include <worldpos_vertex>
vAux = aux;
vHkT = uv;
vHkP = (modelMatrix * vec4(transformed, 1.0)).xyz;
vHkN = normalize(mat3(modelMatrix) * objectNormal);`;
const FRAG_DECL = `#include <common>\nvarying vec3 vAux;\nvarying vec3 vHkP;\nvarying vec3 vHkN;\nvarying vec2 vHkT;\nuniform float uHeroNight;\nuniform vec4 uNightMix;\n${NOISE}`;

function patch(m: THREE.MeshStandardMaterial, key: string, edit: (f: string) => string) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uHeroNight = HERO_U.uHeroNight;
    s.uniforms.uNightMix = NIGHT_MIX;
    s.vertexShader = s.vertexShader.replace('#include <common>', VERT_DECL).replace('#include <worldpos_vertex>', VERT_BODY);
    s.fragmentShader = edit(s.fragmentShader.replace('#include <common>', FRAG_DECL));
  };
  m.customProgramCacheKey = () => `kta-hero-${key}`;
  return m;
}

/** Joints between slabs or panels, runs under ledges, a splash of dirt at the foot, open mesh. */
const OPAQUE = `#include <color_fragment>
{
  if (vAux.x > 0.0) {
    vec2 q = vHkT / max(vAux.xy, vec2(0.01));
    vec2 w = fwidth(q) + 1e-5;
    if (vAux.z > 1.5) q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 hw = max(0.007 / max(vAux.xy, vec2(0.01)), w * 0.5);
    vec2 e = abs(fract(q + 0.5) - 0.5);
    vec2 jn = (1.0 - smoothstep(hw, hw + w, e)) * clamp((0.007 / max(vAux.xy, vec2(0.01))) / (w * 0.5), 0.0, 1.0);
    if (vAux.z > 0.5 && vAux.z < 1.5) {
      vec2 f = fract(q);
      float keep = max(step(f.x, 0.16), step(f.y, 0.2));
      if (keep < 0.5 && max(w.x, w.y) < 0.6) discard;
    }
    float jt = max(jn.x, vAux.y > 0.0 ? jn.y : 0.0);
    diffuseColor.rgb *= 1.0 - 0.42 * jt;
    // slab by slab a shade lighter or darker
    diffuseColor.rgb *= 0.965 + 0.07 * hkH(floor(q));
  }
  float vert = 1.0 - abs(vHkN.y);
  float run = smoothstep(0.55, 0.95, hkN(vec2(dot(vHkP.xz, vec2(0.71, 0.70)) * 3.1, vHkP.y * 0.09))) * vert;
  diffuseColor.rgb *= 1.0 - 0.13 * run;
  diffuseColor.rgb *= 0.93 + 0.12 * hkN(vHkP.xz * 0.35 + vHkP.y * 0.22);
}`;

/** The edges of slabs and tiles turn away into their joints. */
const JOINTS = `
if (vAux.x > 0.0 && (vAux.z < 0.5 || vAux.z > 1.5)) {
  vec2 sz = max(vAux.xy, vec2(0.01)), q = vHkT / sz;
  vec2 w = fwidth(q) * sz + 1e-5;
  if (vAux.z > 1.5) q.x += 0.5 * mod(floor(q.y), 2.0);
  vec2 e = (fract(q + 0.5) - 0.5) * sz;
  vec2 hw = vec2(min(0.012, sz.x * 0.06), vAux.y > 0.0 ? min(0.012, sz.y * 0.1) : 0.0);
  vec2 tilt = sign(e) * (1.0 - smoothstep(hw * 0.5, hw + 1e-5, abs(e))) * clamp(hw / w, 0.0, 1.0);
  vec3 jT = normalize(vec3(vHkN.z, 0.0, -vHkN.x) + vec3(1e-5, 0.0, 0.0)), jB = cross(vHkN, jT);
  normal = normalize(normal - mat3(viewMatrix) * (jT * tilt.x + jB * tilt.y) * 0.7);
}`;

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
    f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vAux.x * mix(0.16, 1.25, uHeroNight);'),
  );
  const out = { sign, pic: indoors('pic', page.tex) };
  for (const m of Object.values(out)) m.userData.hero = true;
  return out;
}
export type HeroMats = Record<Mat, THREE.MeshStandardMaterial>;

// Things indoors: lit by the shop's own ceiling and by what day comes in through the glass, not by
// the sun and sky outside (nothing stands over them that would keep those out).
const indoors = (key: string, map: THREE.Texture | null) =>
  patch(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.8, alphaTest: map ? 0.4 : 0, side: THREE.DoubleSide }), key, (f) =>
    f.replace(
      '#include <opaque_fragment>',
      `{
        vec3 n = normalize(vHkN);
        if (dot(n, ktaCam - vHkP) < 0.0) n = -n;
        float lit = n.y > 0.4 ? 1.0 : n.y < -0.4 ? 0.5 : 0.7 + 0.1 * n.x;
        float shop = max(uNightMix.z, 0.35);
        if (vAux.z < 0.0 && !gl_FrontFacing) discard; // (a wall of the next room, from behind)
        float own = mix(0.3, 0.4 * shop, uHeroNight) * abs(vAux.z);
        float day = 0.5 * exp(-max(vAux.y, 0.0) / 1.8) * (1.0 - uHeroNight) * clamp(0.55 + 0.45 * n.y, 0.2, 1.0);
        outgoingLight = diffuseColor.rgb * (own * lit + day + vAux.x * mix(0.62, 0.5 * shop + 0.1, uHeroNight));
      }
      #include <opaque_fragment>`,
    ),
  );

export function heroMaterials(): Omit<HeroMats, 'sign' | 'pic'> {
  // The colour is the vertex's: the photo, divided by its own mean, only varies it (by `vary`).
  const photo = (id: 'plastered_wall_04' | 'brushed_concrete' | 'brick_wall_001', tile: number, key: string, mean: number, vary: number) => {
    const m = bmMaterialGrey(id, 1, 1, 0xffffff, { vertexColors: true, envMapIntensity: 0.5 });
    return patch(m, key, (f) =>
      f
        .replace('#include <map_fragment>', `vec4 hkTx = texture2D(map, vHkT / ${tile.toFixed(1)});\ndiffuseColor.rgb *= mix(vec3(1.0), hkTx.rgb / ${mean.toFixed(3)}, ${vary.toFixed(2)});`)
        .replace('#include <normal_fragment_maps>', `vec3 mapN = texture2D(normalMap, vHkT / ${tile.toFixed(1)}).xyz * 2.0 - 1.0;\nmapN.xy *= normalScale;\nnormal = normalize(tbn * mapN);\n${JOINTS}`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness * texture2D(roughnessMap, vHkT / ${tile.toFixed(1)}).g;`)
        .replace('#include <color_fragment>', OPAQUE),
    );
  };
  const metal = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.12, envMapIntensity: 0.8 }), 'metal', (f) => f.replace('#include <color_fragment>', OPAQUE).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${JOINTS}`));
  metal.side = THREE.DoubleSide;
  const glass = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.07, metalness: 0.62, envMapIntensity: 1.35 }), 'glass', (f) =>
    f
      .replace('void main() {', `${MASK}\nvoid main() {\nfloat hkLine = 0.0, hkFrit = 0.0; vec2 hkCell = vec2(0.0); vec3 hkBehind = vec3(0.0);`)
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
          hkFrit = step(3.5, vAux.z);
          float j = hkH(hkCell + 3.7);
          // a blind part way down, a room a shade lighter
          float bl = step(0.72, j) * step(1.0 - fract(j * 37.0) * 0.8, fract(vHkT.y));
          diffuseColor.rgb = mix(diffuseColor.rgb * (0.86 + 0.28 * fract(j * 13.0)), diffuseColor.rgb * 0.5 + vec3(0.2, 0.2, 0.19), bl * 0.45 * (1.0 - hkFrit));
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
          normal = normalize(normal + (vec3(j - 0.5, j2 - 0.5, 0.0) * 0.035 + vec3(wv, 0.0) * 0.02) * (1.0 - hkLine));
        }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          float h = hkH(floor(hkCell / vec2(2.0, 1.0)) + 41.0), h2 = fract(h * 57.31);
          float share = vAux.z < -0.5 ? 0.0 : vAux.z < 0.5 ? uNightMix.x : vAux.z < 1.5 ? uNightMix.y : vAux.z < 2.5 ? uNightMix.z : 0.96;
          // offices go dark and stay lit by the tenancy, a stretch of a storey at a time, with a room or two
          // left on elsewhere; homes one by one; shops as they are
          bool work = vAux.z > -0.5 && vAux.z < 0.5;
          float zone = hkH(vec2(floor((hkCell.x + 5.0 * hkH(vec2(hkCell.y, 8.0))) / 9.0), hkCell.y) + 71.0);
          share = work ? (zone < share * 0.5 ? 0.88 : 0.05) : vAux.z < 1.5 ? share * 0.42 : share * 0.8;
          if (work) h2 = mix(h2, 0.35 + fract(zone * 91.7) * 0.65, 0.75);
          else if (vAux.z < 1.5) h2 *= h2 * 0.8; // (warm, most of them dim behind their curtains)
          float on = step(h, share) * uHeroNight;
          vec2 f = fract(vHkT);
          float sh = 0.55 + 0.45 * smoothstep(0.0, 0.9, f.y) * (0.8 + 0.2 * sin(f.x * 6.283 + h2 * 6.0));
          totalEmissiveRadiance += mix(vec3(1.0, 0.72, 0.42), vec3(0.94, 0.95, 0.9), h2) * (vAux.z < 1.5 ? 0.05 + 0.16 * h2 : 0.14 + 0.24 * h2) * sh * on * (1.0 - hkLine);
        }`,
      )
      .replace('#include <opaque_fragment>', `{
          float k = hkMask(normalize(vHkN), roughnessFactor);
          outgoingLight = totalDiffuse + (reflectedLight.directSpecular + reflectedLight.indirectSpecular * k * (1.0 + 1.7 * hkFrit)) + totalEmissiveRadiance + hkBehind * (1.0 - hkLine) * mix(1.0, 0.35, uHeroNight);
        }
        #include <opaque_fragment>`),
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
  const out = { pit, face, inn: indoors('inn', null), pane, wash, stone: photo('plastered_wall_04', 3.4, 'stone', 0.62, 0.9), conc: photo('brushed_concrete', 3.0, 'conc', 0.33, 0.55), brick: photo('brick_wall_001', 1.7, 'brick', 0.23, 0.5), metal, glass, room, lamp };
  for (const m of Object.values(out)) m.userData.hero = true;
  return out;
}
