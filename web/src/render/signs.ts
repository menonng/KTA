// Korean street signs v2: pre-rendered artwork (tools/signgen) in a
// compressed texture array, drawn as lit instanced quads with emission from
// the alpha channel, plus light boxes / brackets for depth.
//
// Atlas alpha: a < 0.5 -> coverage (cut-out styles), a >= 0.5 -> opaque with
// emission (a - 0.5) * 2. Horizontal artwork is trimmed to its content width
// and the shader stretches the edge columns to the full sign width.

import { SURVEYED } from './fronts/data';
import { levelInstance, terrainOn, terrainT, wallBase } from './terrain';
import * as THREE from 'three';
import { detail } from './detail';
import { snowTop } from './topsnow';
import { ktx2Loader } from './ktx2';
import type { SignHd } from './signhd';
import { kHs } from './kit/facade';
import { HD_FRAGMENT, HD_VERTEX, HD_VERTEX_MAIN, type NearSign } from './signhdglsl';
import { NIGHT_GLOW } from './nightlook';
import { RELIEF } from './relief';
import { Q } from '../settings';
import { coverOf, makeSignFill, signBuildings, type CoverWalls, type FillBld, type FillSign, type SurveyedLook } from './signfill';

export interface SignBox {
  color: string;
  depth: number;
  legs?: boolean;
  /** Storefront cladding colour: pilasters and kick plate around the glass. */
  frame?: string | null;
  disc?: boolean;
  awning?: boolean;
}

export interface SignMeta {
  t: string;
  /** Business category (sign request), e.g. cafe, bar, hair; 'brand' for franchises. */
  c?: string;
  st: string;
  l: number;
  r: [number, number, number, number];
  iw: number;
  px: [number, number];
  off: number;
  box: SignBox | null;
  g: string;
}

export interface SignAtlas {
  attribution: string;
  pages: number;
  size: number;
  /** File name prefix of the atlas pages (textures/<prefix><n>.ktx2); `signs_` when absent. */
  prefix?: string;
  signs: SignMeta[];
}

export interface SignInst {
  x: number;
  y: number;
  z: number;
  yaw: number;
  w: number;
  h: number;
  label: number;
  vertical: boolean;
  /** 0 wall, 1 window decal, 2 awning, 3 standing light box, 4 round blade sign, 5 rooftop cross. */
  mount: number;
}

/**
 * The signs as views on the core's own array (8 floats a sign): a plain object for each of a
 * full map's 460,000 signs, with six boxed numbers apiece, was about 65 MB of heap.
 */
export class SignView implements SignInst {
  static data: Float32Array = new Float32Array(0);
  constructor(private readonly o: number) {}
  get x() { return SignView.data[this.o]; }
  get y() { return SignView.data[this.o + 1]; }
  get z() { return SignView.data[this.o + 2]; }
  get yaw() { return SignView.data[this.o + 3]; }
  get w() { return SignView.data[this.o + 4]; }
  get h() { return SignView.data[this.o + 5]; }
  get label() { return SignView.data[this.o + 6]; }
  get vertical() { return (Math.round(SignView.data[this.o + 7]) & 1) !== 0; }
  get mount() { return Math.round(SignView.data[this.o + 7]) >> 1; }
  static all(data: Float32Array): SignInst[] {
    SignView.data = data;
    const out: SignInst[] = new Array(data.length >> 3);
    for (let i = 0; i < out.length; i++) out[i] = new SignView(i * 8);
    return out;
  }
}
/** A sign as a plain object (a view's fields live on its prototype, so `{ ...s }` copies nothing). */
const own = (s: SignInst): FillSign => ({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, w: s.w, h: s.h, label: s.label, vertical: s.vertical, mount: s.mount, iw: (s as FillSign).iw, fill: (s as FillSign).fill, base: (s as FillSign).base });

export const MOUNT = { wall: 0, decal: 1, awning: 2, stand: 3, disc: 4, cross: 5 } as const;

/** Load the per-page KTX2 files and merge them into one array texture. */
function dropArray(this: THREE.BufferAttribute) {
  (this as unknown as { array: unknown }).array = null;
}

export async function loadSignTexture(renderer: THREE.WebGLRenderer, pages: number, prefix = 'signs_'): Promise<{ tex: THREE.CompressedArrayTexture; bytes: number }> {
  const loader = ktx2Loader(renderer);
  const parts = (await Promise.all(Array.from({ length: pages }, (_, i) => loader.loadAsync(`textures/${prefix}${i}.ktx2`)))) as THREE.CompressedTexture[];
  const first = parts[0];
  // The retro tiers draw the signs one mip level down (texdetail caps their skip at 1): leave the
  // top level out of the upload altogether, a quarter of the memory (about 50 MB instead of 200).
  const drop = Q.texSkip > 0 && first.mipmaps!.length > 1 && first.image.width >= 1024 ? 1 : 0;
  let bytes = 0;
  const mipmaps = first.mipmaps!.slice(drop).map((m0, k) => {
    const level = k + drop;
    const len = (m0.data as Uint8Array).byteLength;
    const data = new Uint8Array(len * pages);
    parts.forEach((p, i) => data.set(p.mipmaps![level].data as Uint8Array, i * len));
    bytes += data.byteLength;
    return { data, width: m0.width, height: m0.height };
  });
  // The per-page textures stay referenced by the loader's internal cache:
  // drop their pixel data explicitly so only the merged copy (freed after
  // upload) remains.
  for (const p of parts) {
    for (const m of p.mipmaps as unknown as { data: Uint8Array }[]) m.data = new Uint8Array(0);
    p.dispose();
  }
  const tex = new THREE.CompressedArrayTexture(mipmaps as unknown as THREE.CompressedTextureMipmap[], mipmaps[0].width, mipmaps[0].height, pages, first.format as THREE.CompressedPixelFormat, first.type);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.userData.texSkipMax = drop ? 0 : 1; // shop names stay readable on the retro tiers
  // A few pages per frame: the whole atlas in one call stalls that frame (4.4 s under the
  // software renderer, a visible hitch on integrated graphics). The next batch is queued for the
  // next frame, not from inside the upload: other draws in the same frame would upload it at once.
  let next = 0;
  const batch = () => {
    for (let k = 0; k < SIGN_PAGES_PER_FRAME && next < pages; k++) tex.addLayerUpdate(next++);
    tex.needsUpdate = true;
  };
  batch();
  tex.onUpdate = () => {
    if (next < pages) requestAnimationFrame(batch);
    // Drop the CPU copy once every page is up: nothing reads it back.
    else for (const m of tex.mipmaps as unknown as { data: Uint8Array | null }[]) m.data = new Uint8Array(0);
  };
  return { tex, bytes };
}

/** Atlas pages sent to the GPU per frame while the signs come in. */
const SIGN_PAGES_PER_FRAME = 2;

const HASH = /* glsl */ `
float sH2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float sN(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sH2(i), sH2(i + vec2(1.0, 0.0)), f.x), mix(sH2(i + vec2(0.0, 1.0)), sH2(i + vec2(1.0, 1.0)), f.x), f.y);
}`;

/** Pages to a label in the instance's first number. */
const LABEL = 64;
/** How a wall sign is lit besides its own face, by the make (docs (117), photographs of 2019-2026):
 * a tube of LEDs run round a light box or a panel, or lamps on arms over a panel that has no light
 * of its own. From the place alone, so a sign keeps it. */
const TUBE_P: Record<string, number> = { flex: 0.3, galva: 0.26, vflex: 0.3 };
const LAMP_P = 0.6;
const lightOf = (s: FillSign, m: SignMeta): 0 | 1 | 2 | 3 | 4 => {
  if (m.st === 'neon') return 4;
  if (m.g === 'letters') return 3;
  if (s.mount !== MOUNT.wall || !m.box || s.fill === 2) return 0;
  const h = kHs((Math.imul(Math.round(s.x * 4), 73856093) ^ Math.imul(Math.round(s.z * 4), 19349663) ^ Math.round(s.y * 8)) >>> 0, 851);
  if (m.st === 'galva' && m.g === 'none' && !s.vertical) return h < LAMP_P ? 2 : 0;
  return h > 1 - (TUBE_P[m.st as string] ?? 0) ? 1 : 0;
};
/** Metres of sign to a lamp over it. */
const LAMP_STEP = 1.3;

function signMaterial(night: { value: number }, atlasSize: number) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.0 });
  const tSigns = { value: null as THREE.Texture | null };
  const tHd = { value: null as THREE.Texture | null }, tHdAt = { value: null as THREE.Texture | null };
  const hd = Q.signHd > 0;
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = night;
    s.uniforms.tSigns = tSigns;
    if (hd) (s.uniforms.tHd = tHd), (s.uniforms.tHdAt = tHdAt);
    s.uniforms.uSize = { value: atlasSize };
    s.uniforms.uSunL = RELIEF.uSunL;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRect;\nattribute vec4 aInfo;\nattribute float aLit;\nvarying vec2 vSUv;\nflat varying vec4 vRect;\nflat varying vec4 vInfo;\nflat varying float vSeed;\nflat varying float vLit;' + (hd ? HD_VERTEX : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSUv = uv;\nvRect = aRect;\n// (aInfo.x: the page and the label)\nfloat iN = aInfo.x;\nvLit = aLit;\nvInfo = vec4(mod(iN, ' + LABEL + '.0), aInfo.yzw);\nvSeed = float(gl_InstanceID);' + (hd ? HD_VERTEX_MAIN.replace('LABEL', String(LABEL)) : ''));
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray tSigns;\n${hd ? 'uniform sampler2DArray tHd;' : ''}\nuniform float uNight;\nuniform float uSize;\nvarying vec2 vSUv;\nflat varying vec4 vRect;\nflat varying vec4 vInfo;\nflat varying float vSeed;\nflat varying float vLit;\n${HASH}\n${hd ? 'uniform vec3 uSunL;' + HD_FRAGMENT : ''}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // vInfo: layer, sign width (m), sign height (m), artwork width (m)
        float xm = (vSUv.x - 0.5) * vInfo.y;
        float pxW = (vRect.z - vRect.x) * uSize;
        float e = 1.5 / pxW;
        // Wider sign: stretch the edge columns; narrower: condense the artwork.
        // Negative artwork width = horizontal tile period (awning fabric).
        float txr = vInfo.w < 0.0 ? xm / -vInfo.w + 0.5 : xm / min(vInfo.w, vInfo.y) + 0.5;
        float tx = clamp(vInfo.w < 0.0 ? fract(txr) : txr, e, 1.0 - e);
        vec2 auv = vec2(mix(vRect.x, vRect.z, tx), mix(vRect.y, vRect.w, vSUv.y));
        // Mip selection from the unwrapped coordinate: no seams where the tile wraps.
        vec2 auvR = vec2(mix(vRect.x, vRect.z, txr), auv.y);
        vec2 gdx = dFdx(auvR);
        vec2 gdy = dFdy(auvR);
        // Awning fabric is constant along v and seen at grazing angles: pick the
        // mip from u alone so the stripes stay crisp without anisotropic filtering.
        if (vInfo.w < 0.0) { gdx.y *= 0.1; gdy.y *= 0.1; }
        vec4 sc = ${hd ? 'vInfo.x < 0.0 ? textureGrad(tHd, vec3(auv, -vInfo.x - 1.0), gdx, gdy) : ' : ''}textureGrad(tSigns, vec3(auv, vInfo.x), gdx, gdy);
        ${hd ? `if (vRel > 0.5) {
          vec2 rk = vec2(min(vInfo.w, vInfo.y), vInfo.z);
          sc = kRelief(vec2(xm, (vSUv.y - 0.5) * vInfo.z), rk, gdx, gdy, uSunL * vRelT);
        }` : ''}
        float op = min(sc.a * 2.0, 1.0);
        float em = max(sc.a * 2.0 - 1.0, 0.0);
        vec2 tp = auvR * uSize;
        float lod = 0.5 * log2(max(max(dot(dFdx(tp), dFdx(tp)), dot(dFdy(tp), dFdy(tp))), 1e-6));
        if (op < mix(0.5, 0.28, clamp(lod / 3.0, 0.0, 1.0))) discard;
        // Weathering in sign space (consistent across the stretched edges).
        float age = sH2(vec2(vSeed, 7.1));
        vec2 sp = vec2(xm, vSUv.y * vInfo.z);
        float grime = (smoothstep(0.45, 0.0, vSUv.y) * 0.6 + sN(sp * 2.3 + vSeed) * 0.5 + sN(sp * vec2(1.0, 0.25) * 6.0 + vSeed * 3.0) * 0.4) * age;
        vec3 sCol = sc.rgb * (1.0 - 0.2 * grime);
        ${hd ? `float rGlow = 0.0;
        if (vRel > 0.5) {
          // light from the letters on what is round them, and the corner's shade at their foot
          float bl = textureGrad(tHd, vec3(auv, -vInfo.x - 1.0), gdx * 0.0 + vec2(0.012, 0.0), gdy * 0.0 + vec2(0.0, 0.012)).a * 2.0 - 1.0;
          bl = clamp(bl, 0.0, 1.0) * (1.0 - step(0.5, em));
          if (vRel > 1.5) sCol *= 1.0 - 0.3 * bl;
          rGlow = bl * (1.0 - gRelSide);
          em = vRel > 4.5 ? mix(1.0, 0.25, gRelSide) : vRel > 2.5 ? 0.0 : gRelSide > 0.5 ? 0.12 : em;
        }` : ''}
        diffuseColor.rgb = sCol;
        // (the tubes in a light box stop short of its frame: the light falls off towards the edge)
        vec2 rim = vec2(vInfo.y * 0.5 - abs(xm), vInfo.z * (0.5 - abs(vSUv.y - 0.5)));
        vec3 sEm = sCol * em * mix(0.62, 1.0, smoothstep(0.0, 0.2 * vInfo.z, rim.y)) * mix(0.75, 1.0, smoothstep(0.0, 0.35, rim.x));
        ${hd ? `if (vRel > 3.5 && vRel < 4.5) sEm += vec3(1.0, 0.93, 0.8) * rGlow * 0.6 * uNight;
        else if (vRel > 1.5 && vRel < 2.5) sEm += sCol * rGlow * 0.5 * uNight;` : ''}
        if (vLit > 2.5) sEm *= ${(NIGHT_GLOW.letter / NIGHT_GLOW.board).toFixed(3)} * (vLit > 3.5 ? 2.0 : 1.0); // open letters; neon
        else if (vLit > 1.5) {
          // lamps on arms over the panel: a pool of warm light under each, fading down the face
          float n = max(1.0, floor(vInfo.y / ${LAMP_STEP.toFixed(1)}));
          float pool = 0.55 + 0.45 * cos(6.2832 * (vSUv.x * n - 0.5));
          sEm += sCol * vec3(1.0, 0.8, 0.56) * uNight * (0.2 + 0.8 * vSUv.y * vSUv.y) * pool * 0.9;
        } else if (vLit > 0.5) {
          // the tube round the edge: opal by day, lit at night
          float e2 = min(rim.x, rim.y) - 0.045, aa = max(fwidth(e2), 0.002);
          float tube = 1.0 - smoothstep(0.011 - aa * 0.5, 0.011 + aa, abs(e2));
          vec3 tc = vSeed - 3.0 * floor(vSeed / 3.0) < 1.5 ? vec3(1.0, 0.78, 0.5) : vec3(0.82, 0.92, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78), tube * 0.8);
          sEm = mix(sEm, tc * ${(NIGHT_GLOW.tube / NIGHT_GLOW.board).toFixed(3)}, tube) + tc * uNight * 0.1 * exp(-abs(e2) * 14.0);
        }`,
      )
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>' + (hd ? '\nif (vRel > 0.5 && gRelSide > 0.5) normal = normalize((viewMatrix * vec4(vRelT * gRelN, 0.0)).xyz);' : ''))
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + (hd ? '\nreflectedLight.directDiffuse *= gRelLit;\nreflectedLight.directSpecular *= gRelLit;' : ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += sEm * mix(0.3, ' + NIGHT_GLOW.board.toFixed(3) + ', uNight);');
  };
  m.customProgramCacheKey = () => `kta-signs-9${hd ? 'h' : ''}`;
  return { m, tSigns, tHd, tHdAt };
}

/**
 * Sign artwork and its hardware, streamed in square cells (CELL) around the camera: a cell's
 * instanced meshes are built when it comes within `radius` and disposed again beyond it, so the
 * GPU holds the signs in view, not the map's (plan 3.4.4: the Seoul map has ~470,000 signs).
 */
export function buildSigns(atlas: SignAtlas, all: SignInst[], night: { value: number }) {
  // Spatial cells (128 m): each cell is its own instanced mesh so the main
  // and shadow cameras cull far signage instead of drawing all of it.
  const CELL = 128;
  const keyOf = (x: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  const group = new THREE.Group();
  const hdOn = Q.signHd > 0;
  const { m: mat, tSigns, tHd, tHdAt } = signMaterial(night, atlas.size);
  const boxMat = snowTop(detail(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.15 }), { kind: 'paint', amount: 0.7 }));
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 28).rotateX(Math.PI / 2);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const xAxis = new THREE.Vector3(1, 0, 0);
  const qp = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  // Mount 6 (roller shutters) are models, not artwork.
  const cells = new Map<string, { x: number; z: number; list: SignInst[]; meshes: THREE.Object3D[] | null; faces: number; boxes: number; at?: Float32Array }>();
  for (const s of all) {
    if (s.mount === 6) continue;
    const k = keyOf(s.x, s.z);
    let c = cells.get(k);
    if (!c) cells.set(k, (c = { x: (Math.floor(s.x / CELL) + 0.5) * CELL, z: (Math.floor(s.z / CELL) + 0.5) * CELL, list: [], meshes: null, faces: 0, boxes: 0 }));
    c.list.push(s);
  }
  let faceCount = 0;
  let boxCount = 0;

  // What hangs on the buildings is planned building by building (render/signfill.ts): the map's
  // signs put in order on their walls, the upper floors' and roofs' added. A cell draws the signs
  // that stand in it, whichever building they are of.
  const filler = makeSignFill(atlas);
  type Game = Parameters<typeof signBuildings>[0] & { looks_rev?(): number };
  let blds: ReturnType<typeof signBuildings> | null = null;
  let bGame: Game | null = null;
  let surveyed: SurveyedLook[] = [];
  // the game's looks revision when its buildings were read, unless it settled the signs for all of
  // its overlays beforehand (World::settle_signs): then nothing that comes later moves a sign
  let bRev = 0, settled = false;
  const stale = new Set<string>();
  /** Exits, billboards on legs, light boxes on the pavement: what stands on its own. */
  const alone = (s: SignInst) => {
    const st = atlas.signs[s.label]?.st;
    return s.mount === MOUNT.stand || st === 'exit' || st === 'board';
  };
  // the map's signs on buildings by 16 m squares, of the cells asked for last
  const squares = new Map<string, Map<number, SignInst[]>>();
  const SQ = 16, sqKey = (x: number, z: number) => Math.floor(x / SQ) * 65536 + Math.floor(z / SQ);
  function squaresOf(key: string) {
    let m = squares.get(key);
    if (m) squares.delete(key);
    else {
      m = new Map();
      for (const v of cells.get(key)?.list ?? []) {
        if (alone(v)) continue;
        const s = own(v), k = sqKey(s.x, s.z);
        (m.get(k) ?? m.set(k, []).get(k)!).push(s);
      }
    }
    squares.set(key, m);
    if (squares.size > 24) squares.delete(squares.keys().next().value!);
    return m;
  }
  /** The map's signs round a building. */
  function mapSigns(b: FillBld): SignInst[] {
    const out: SignInst[] = [];
    for (let gx = Math.floor((b.x0 - 2) / SQ); gx <= Math.floor((b.x1 + 2) / SQ); gx++)
      for (let gz = Math.floor((b.z0 - 2) / SQ); gz <= Math.floor((b.z1 + 2) / SQ); gz++) {
        const k = `${Math.floor((gx * SQ) / CELL)},${Math.floor((gz * SQ) / CELL)}`;
        const v = cells.has(k) ? squaresOf(k).get(gx * 65536 + gz) : undefined;
        if (v) for (const s of v) out.push(s);
      }
    return out;
  }
  let plans = new WeakMap<FillBld, FillSign[]>();
  /** Plan the buildings of cell `key`, until `until` (performance.now()); true: all are planned. */
  function prepare(key: string, until: number) {
    if (!blds) return true;
    const [ix, iz] = key.split(',').map(Number);
    for (const b of blds.touching(ix, iz)) {
      if (plans.has(b)) continue;
      if (performance.now() > until) return false;
      plans.set(b, SURVEYED.ids.has(b.id) ? [] : filler.plan(b, mapSigns(b), blds.around));
    }
    return true;
  }
  /** Every sign cell `key` draws. */
  function signsOf(key: string, cellSigns: SignInst[]): SignInst[] {
    if (!blds) return cellSigns;
    const [ix, iz] = key.split(',').map(Number);
    const out: SignInst[] = cellSigns.filter(alone);
    prepare(key, Infinity);
    for (const b of blds.touching(ix, iz)) for (const s of plans.get(b)!) if (Math.floor(s.x / CELL) === ix && Math.floor(s.z / CELL) === iz) out.push(s);
    return out;
  }

  /** The meshes of one cell's signs. */
  function buildCell(cellSigns: SignInst[], key: string) {
    // a building stands level on its pad where the land slopes: its signs hang by it, level too
    const input = signsOf(key, cellSigns).map((s) => {
      if (s.mount === MOUNT.stand || !terrainOn()) return s;
      if ((s as FillSign).fill === 2) return { ...own(s), base: terrainT(s.x, s.z) }; // (lifted already)
      const across = s.vertical || s.mount === MOUNT.disc;
      const bx = across ? Math.cos(s.yaw) : Math.sin(s.yaw), bz = across ? -Math.sin(s.yaw) : Math.cos(s.yaw);
      const back = s.mount === MOUNT.cross ? 0 : across ? s.w * 0.5 + 1.3 : 0.9;
      return { ...own(s), base: wallBase(s.x - bx * back, s.z - bz * back, s.y, s.x, s.z) };
    });
    // each face and box of them: the matrix at the sign's own level, whatever slopes under it
    const place = (o: { x: number; y: number; z: number; yaw: number; pitch?: number; base?: number }, w: number) => {
      m4.compose(pos.set(o.x, o.base === undefined ? o.y : o.y + o.base - terrainT(o.x, o.z), o.z), q, scl);
      if (o.base !== undefined) levelInstance(m4.elements, 0, Math.cos(o.yaw), -Math.sin(o.yaw), Math.max(0.2, w / 2), !!o.pitch);
      return m4;
    };
    const out: THREE.Object3D[] = [];
    let faceCount = 0;
    let boxCount = 0;
    // Vertical signs are boxes seen from both sides: a face on each side.
    type Face = FillSign & { meta: SignMeta; light?: number; pitch?: number; rect?: [number, number, number, number] };
    const faces: Face[] = [];
    const AWN_TILT = 0.36; // awning slope below horizontal (rad)
    const AWN_VAL = 0.26; // valance drop (m)
    for (const s of input) {
      const meta = atlas.signs[s.label];
      if (!meta) continue;
      const nx = Math.sin(s.yaw);
      const nz = Math.cos(s.yaw);
      if (s.mount === MOUNT.awning) {
        // Tile rows 0-70 % are the slope, the rest the valance (see signgen).
        const [u0, vb, u1, vt] = meta.r;
        const vs = vt + 0.7 * (vb - vt);
        const L = s.h;
        const out = Math.cos(AWN_TILT) * L;
        const drop = Math.sin(AWN_TILT) * L;
        faces.push({ ...own(s), x: s.x + nx * out * 0.5, z: s.z + nz * out * 0.5, y: s.y - drop * 0.5, h: L, meta, pitch: -(Math.PI / 2 - AWN_TILT), rect: [u0, vs, u1, vt] });
        faces.push({ ...own(s), x: s.x + nx * (out + 0.004), z: s.z + nz * (out + 0.004), y: s.y - drop - AWN_VAL * 0.5, h: AWN_VAL, meta, rect: [u0, vb, u1, vs] });
        // Underside: the same fabric seen from the pavement (stripes show through).
        const lo = 0.026;
        faces.push({ ...own(s), x: s.x + nx * (out * 0.5 - Math.sin(AWN_TILT) * lo), z: s.z + nz * (out * 0.5 - Math.sin(AWN_TILT) * lo), y: s.y - drop * 0.5 - Math.cos(AWN_TILT) * lo, h: L, meta, pitch: Math.PI / 2 + AWN_TILT, rect: [u0, vs, u1, vt] });
        continue;
      }
      if (s.vertical) {
        const half = (meta.box?.depth ?? 0.3) * 0.5 + 0.006;
        const light = lightOf(own(s), meta);
        faces.push({ ...own(s), x: s.x + nx * half, z: s.z + nz * half, meta, light });
        faces.push({ ...own(s), x: s.x - nx * half, z: s.z - nz * half, yaw: s.yaw + Math.PI, meta, light });
      } else {
        faces.push({ ...own(s), x: s.x - nx * meta.off, z: s.z - nz * meta.off, meta, light: lightOf(own(s), meta) });
      }
    }

    // A plane of the cell's own: disposing the cell frees all of its buffers.
    const plane = new THREE.PlaneGeometry(1, 1);
    const faceCells = new Map<string, Face[]>();
    for (const f of faces) {
      const k = keyOf(f.x, f.z);
      (faceCells.get(k) ?? faceCells.set(k, []).get(k)!).push(f);
    }
    for (const list of faceCells.values()) {
      const geo = new THREE.InstancedBufferGeometry();
      geo.index = plane.index;
      geo.setAttribute('position', plane.getAttribute('position'));
      geo.setAttribute('normal', plane.getAttribute('normal'));
      geo.setAttribute('uv', plane.getAttribute('uv'));
      const rect = new Float32Array(list.length * 4);
      const info = new Float32Array(list.length * 4), lit = new Uint8Array(list.length);
      list.forEach((f, i) => {
        rect.set(f.rect ?? f.meta.r, i * 4);
        lit[i] = f.light ?? 0;
        info.set([f.meta.l + f.label * LABEL, f.w, f.h, f.iw ?? f.meta.iw], i * 4);
      });
      geo.setAttribute('aRect', new THREE.InstancedBufferAttribute(rect, 4).onUpload(dropArray));
      geo.setAttribute('aLit', new THREE.InstancedBufferAttribute(lit, 1).onUpload(dropArray));
      geo.setAttribute('aInfo', new THREE.InstancedBufferAttribute(info, 4).onUpload(dropArray));
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((f, i) => {
        q.setFromAxisAngle(up, f.yaw);
        if (f.pitch) q.multiply(qp.setFromAxisAngle(xAxis, f.pitch));
        scl.set(f.w, f.h, 1);
        mesh.setMatrixAt(i, place(f, f.w));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.instanceMatrix.onUpload(dropArray); // static: no CPU copy needed after upload
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      out.push(mesh);
      faceCount += list.length;
    }

    // Light boxes, panels, brackets and billboard legs.
    type BoxI = { x: number; y: number; z: number; yaw: number; sx: number; sy: number; sz: number; col: THREE.Color; pitch?: number; base?: number };
    const boxCells = new Map<string, BoxI[]>();
    let base: number | undefined; // of the sign whose boxes are being added
    const add = (x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, col: THREE.Color, pitch?: number) => {
      const k = keyOf(x, z);
      (boxCells.get(k) ?? boxCells.set(k, []).get(k)!).push({ x, y, z, yaw, sx, sy, sz, col, pitch, base });
    };
    const discs: BoxI[] = [];
    const dark = new THREE.Color(0x2a2c30);
    const steel = new THREE.Color(0x4a4d52);
    const panelC = new THREE.Color(0xd6d4cc);
    for (const s of input) {
      const meta = atlas.signs[s.label];
      if (!meta) continue;
      const nx = Math.sin(s.yaw);
      const nz = Math.cos(s.yaw);
      const b = meta.box;
      base = (s as FillSign).base;
      // Tangent along the wall for wall-mounted signs.
      const tx = Math.cos(s.yaw);
      const tz = -Math.sin(s.yaw);
      if (s.mount === MOUNT.awning) {
        // Fabric underside (casts the shadow) just below the printed slope.
        const L = s.h;
        const out = Math.cos(AWN_TILT) * L;
        const drop = Math.sin(AWN_TILT) * L;
        const lift = 0.013;
        add(s.x + nx * (out * 0.5 - Math.sin(AWN_TILT) * lift), s.y - drop * 0.5 - Math.cos(AWN_TILT) * lift, s.z + nz * (out * 0.5 - Math.sin(AWN_TILT) * lift), s.yaw, s.w - 0.01, L - 0.01, 0.008, new THREE.Color(b?.color ?? '#555555'), -(Math.PI / 2 - AWN_TILT));
        // Two thin arms from the wall to the front bar.
        for (const side of [-0.5, 0.5]) {
          const ax = s.x + tx * (s.w * side - Math.sign(side) * 0.05);
          const az = s.z + tz * (s.w * side - Math.sign(side) * 0.05);
          add(ax + nx * out * 0.5, s.y - drop - 0.03, az + nz * out * 0.5, s.yaw, 0.03, 0.03, out, steel);
        }
        continue;
      }
      if (s.mount === MOUNT.disc) {
        discs.push({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, sx: s.w + 0.05, sy: s.h + 0.05, sz: b?.depth ?? 0.1, col: new THREE.Color(b?.color ?? '#2a2f33'), base });
        const gap = Math.max(0.06, 0.62 - s.w * 0.5);
        const wx = Math.cos(s.yaw);
        const wz = -Math.sin(s.yaw);
        const bx = s.x - wx * (s.w * 0.5 + gap * 0.5);
        const bz = s.z - wz * (s.w * 0.5 + gap * 0.5);
        add(bx, s.y + s.h * 0.5 + 0.04, bz, s.yaw + Math.PI / 2, gap + s.w * 0.5, 0.05, 0.05, steel);
        continue;
      }
      if (s.mount === MOUNT.cross) {
        // Cut-out neon cross on a short mast standing on the roof.
        add(s.x, s.y - s.h * 0.5 - 0.25, s.z, s.yaw, 0.1, 0.5, 0.1, dark);
        continue;
      }
      if (s.mount === MOUNT.stand) {
        const depth = b?.depth ?? 0.2;
        add(s.x, s.y, s.z, s.yaw, s.w + 0.06, s.h + 0.06, depth, new THREE.Color(b?.color ?? '#a7abb0'));
        // Weighted base.
        add(s.x, s.y - s.h * 0.5 - 0.03, s.z, s.yaw, s.w + 0.14, 0.06, depth + 0.22, dark);
        continue;
      }
      if (s.vertical) {
        const depth = b?.depth ?? 0.3;
        add(s.x, s.y, s.z, s.yaw, s.w + 0.06, s.h + 0.06, depth, new THREE.Color(b?.color ?? '#a7abb0'));
        // Brackets from the inner edge back to the wall (wall normal = (cos, -sin)).
        const wx = Math.cos(s.yaw);
        const wz = -Math.sin(s.yaw);
        const gap = Math.max(0.06, (meta.st === 'stack' ? 0.75 : 0.6) - s.w * 0.5);
        const cx = s.x - wx * (s.w * 0.5 + gap * 0.5);
        const cz = s.z - wz * (s.w * 0.5 + gap * 0.5);
        for (const k of [-0.42, 0.42]) add(cx, s.y + s.h * k, cz, s.yaw + Math.PI / 2, gap + 0.04, 0.05, 0.05, steel);
        continue;
      }
      const fill = (s as FillSign).fill;
      if (fill === 2) {
        // A framed rooftop sign: a sheet-steel back, two posts down to the roof, a raking strut
        // behind each, a rail along the top.
        const foot = s.y - s.h * 0.5 - 1.1;
        add(s.x - nx * 0.06, s.y, s.z - nz * 0.06, s.yaw, s.w + 0.12, s.h + 0.12, 0.08, b ? new THREE.Color(b.color) : panelC);
        for (const side of [-0.38, 0.38]) {
          const px = s.x + tx * s.w * side - nx * 0.16, pz = s.z + tz * s.w * side - nz * 0.16;
          const top = s.y + s.h * 0.5;
          add(px, (foot + top) * 0.5, pz, s.yaw, 0.1, top - foot, 0.1, steel);
          const run = 1.3, rise = s.h * 0.5 + 1.1;
          add(px - nx * run * 0.5, foot + rise * 0.5, pz - nz * run * 0.5, s.yaw, 0.06, Math.hypot(run, rise), 0.06, steel, -Math.atan2(run, rise));
        }
        add(s.x - nx * 0.16, s.y + s.h * 0.5 + 0.05, s.z - nz * 0.16, s.yaw, s.w + 0.2, 0.06, 0.06, steel);
        continue;
      }
      if (!b) continue;
      const off = meta.off + b.depth * 0.5 + 0.008;
      add(s.x - nx * off, s.y, s.z - nz * off, s.yaw, s.w + 0.07, s.h + 0.07, b.depth, new THREE.Color(b.color));
      if (lightOf(own(s), meta) === 2 && Q.kit > 0) {
        // the arms the lamps hang on, out from the top of the panel, and their shades
        const n = Math.max(1, Math.floor(s.w / LAMP_STEP));
        for (let k = 0; k < n; k++) {
          const u = ((k + 0.5) / n - 0.5) * s.w, ax = s.x + tx * u, az = s.z + tz * u, y = s.y + s.h * 0.5 + 0.14;
          add(ax + nx * 0.13, y, az + nz * 0.13, s.yaw, 0.018, 0.018, 0.42, dark);
          add(ax + nx * 0.34, y - 0.04, az + nz * 0.34, s.yaw, 0.11, 0.09, 0.13, dark, 0.5);
        }
      }
      if (b.frame && s.mount === MOUNT.wall && s.y < 6 && !fill) {
        // Storefront cladding: pilasters from the pavement to the fascia and a
        // kick plate under the glass (the face sits 0.25 m off the wall).
        const fc = new THREE.Color(b.frame);
        const pw = 0.3;
        const ph = s.y - s.h * 0.5 - 0.035;
        if (ph > 1.5) {
          for (const side of [-1, 1]) {
            const lat = side * (s.w * 0.5 + 0.035 - pw * 0.5);
            add(s.x + tx * lat - nx * 0.125, ph * 0.5, s.z + tz * lat - nz * 0.125, s.yaw, pw, ph, 0.25, fc);
          }
          add(s.x - nx * 0.21, 0.15, s.z - nz * 0.21, s.yaw, Math.max(0.2, s.w - 2 * pw + 0.07), 0.3, 0.08, fc);
        }
      }
      if (b.legs) {
        const legH = 1.6;
        const base = s.y - s.h / 2 - legH;
        for (const side of [-0.35, 0.35]) {
          const lx = Math.cos(s.yaw) * s.w * side;
          const lz = -Math.sin(s.yaw) * s.w * side;
          add(s.x + lx - nx * 0.3, base + legH / 2, s.z + lz - nz * 0.3, s.yaw, 0.18, legH, 0.18, dark);
        }
      }
    }
    for (const list of boxCells.values()) {
      const boxes = new THREE.InstancedMesh(cube, boxMat, list.length);
      list.forEach((o, i) => {
        q.setFromAxisAngle(up, o.yaw);
        if (o.pitch) q.multiply(qp.setFromAxisAngle(xAxis, o.pitch));
        scl.set(o.sx, o.sy, o.sz);
        boxes.setMatrixAt(i, place(o, o.sx));
        boxes.setColorAt(i, o.col);
      });
      boxes.castShadow = true;
      boxes.receiveShadow = true;
      boxes.instanceMatrix.needsUpdate = true;
      boxes.computeBoundingSphere();
      boxes.instanceMatrix.onUpload(dropArray);
      boxes.instanceColor?.onUpload(dropArray);
      boxes.matrixAutoUpdate = false;
      out.push(boxes);
      boxCount += list.length;
    }
    if (discs.length) {
      // Round blade signs: a short cylinder with its axis across the sign.
      const dm = new THREE.InstancedMesh(cyl, boxMat, discs.length);
      discs.forEach((o, i) => {
        q.setFromAxisAngle(up, o.yaw);
        scl.set(o.sx, o.sy, o.sz);
        dm.setMatrixAt(i, place(o, o.sx));
        dm.setColorAt(i, o.col);
      });
      dm.castShadow = true;
      dm.receiveShadow = true;
      dm.computeBoundingSphere();
      dm.matrixAutoUpdate = false;
      out.push(dm);
      boxCount += discs.length;
    }
    const at = new Float32Array(hdOn ? input.length * 4 : 0);
    if (hdOn) input.forEach((s, i) => at.set([s.x, s.y + ((s as FillSign).base === undefined ? 0 : (s as FillSign).base! - terrainT(s.x, s.z)), s.z, s.label], i * 4));
    return { out, faceCount, boxCount, at };
  }
  group.matrixAutoUpdate = false;

  const layer = {
    group,
    count: all.length,
    faces: 0,
    boxes: 0,
    /** Cells held now, and built and dropped so far. */
    cellsLoaded: 0,
    cellsTotal: cells.size,
    built: 0,
    dropped: 0,
    /** Signs come in within this distance of the camera (m, to the cell centre). */
    radius: 700,
    setTexture(tex: THREE.Texture) {
      tSigns.value = tex;
    },
    /** The signs near the camera at full size (render/signhd.ts). */
    setHd(h: SignHd) {
      tHd.value = h.tex;
      tHdAt.value = h.at;
    },
    /** The signs built within r of a place, with their distance. */
    near(x: number, y: number, z: number, r: number): NearSign[] {
      const out: NearSign[] = [];
      for (const c of cells.values()) {
        if (!c.meshes || !c.at || Math.abs(c.x - x) > r + CELL / 2 + 2 || Math.abs(c.z - z) > r + CELL / 2 + 2) continue;
        for (let i = 0; i < c.at.length; i += 4) {
          const d = Math.hypot(c.at[i] - x, c.at[i + 1] - y, c.at[i + 2] - z);
          if (d < r) out.push({ label: c.at[i + 3], d });
        }
      }
      return out;
    },
    /** The core's buildings, which the signs are planned by (render/signfill.ts): before the first
     * cells are built. `all`: the game has settled the signs for every overlay that comes after
     * loading, and these are the surveyed facades: no cell is ever built differently again. */
    setBuildings(game: Game, all?: SurveyedLook[]) {
      if (all) (settled = true), (surveyed = all);
      bGame = game;
      bRev = game.looks_rev ? game.looks_rev() : 0;
      blds = signBuildings(game, CELL, surveyed);
      plans = new WeakMap();
      for (const [key, c] of cells) if (c.meshes) stale.add(key);
    },
    /** Buildings in [x0, z0, x1, z1] have other pads (render/hillside.ts): their cells again. */
    rehang([x0, z0, x1, z1]: readonly number[]) {
      plans = new WeakMap(); // (roof signs stand on the pad)
      for (const [key, c] of cells) if (c.meshes && c.x + CELL > x0 && c.x - CELL < x1 && c.z + CELL > z0 && c.z - CELL < z1) stale.add(key);
    },
    /** The artwork has come (debug: screenshots wait for it). */
    get textured() {
      return tSigns.value !== null;
    },
    /** The signs the fill adds within r of (x, z) (debug). */
    added(x: number, z: number, r = 40) {
      if (!blds) return null;
      const out: object[] = [];
      for (let gz = Math.floor((z - r) / CELL); gz <= Math.floor((z + r) / CELL); gz++)
        for (let gx = Math.floor((x - r) / CELL); gx <= Math.floor((x + r) / CELL); gx++) {
          const k = `${gx},${gz}`, c = cells.get(k);
          for (const s of signsOf(k, c ? c.list : [])) {
            const f = s as FillSign;
            if (f.fill && Math.hypot(f.x - x, f.z - z) < r) out.push({ x: +f.x.toFixed(1), y: +f.y.toFixed(1), z: +f.z.toFixed(1), yaw: +f.yaw.toFixed(2), w: +f.w.toFixed(1), h: +f.h.toFixed(1), fill: f.fill, st: atlas.signs[f.label]?.st, t: atlas.signs[f.label]?.t, built: !!c?.meshes, stale: stale.has(k) });
          }
        }
      return out;
    },
    /** Every sign of cell (ix, iz) as it is built now, the map's and the added ones, and the keys of
     * all the cells (debug: tools/checks/signcheck.mjs). */
    placed(key: string): FillSign[] {
      const c = cells.get(key);
      return signsOf(key, c ? c.list : []).map(own);
    },
    keys: () => [...cells.keys()],
    /** Cells still waiting to be rebuilt with the fill (debug). */
    get stale() {
      return stale.size;
    },
    /** Rebuild now the waiting cells within r of (x, z) (debug: screenshots). */
    flush(x: number, z: number, r = 400) {
      let n = 0;
      for (const key of [...stale]) {
        const c = cells.get(key)!;
        if (Math.hypot(c.x - x, c.z - z) > r) continue;
        stale.delete(key);
        if (!c.meshes) continue;
        const old = c.meshes;
        const b = buildCell(c.list, key);
        for (const m of old) {
          m.removeFromParent();
          (m as THREE.InstancedMesh).dispose();
          const g = (m as THREE.Mesh).geometry;
          if (g !== cube && g !== cyl) g.dispose();
        }
        faceCount += b.faceCount - c.faces;
        boxCount += b.boxCount - c.boxes;
        c.meshes = b.out;
        c.faces = b.faceCount;
        c.boxes = b.boxCount;
        c.at = b.at;
        for (const m of b.out) group.add(m);
        n++;
      }
      layer.faces = faceCount;
      layer.boxes = boxCount;
      return n;
    },
    /** Signs added so far by the fill (debug). */
    get fill() {
      return filler.stats;
    },
    /** Shop-wall sign cover around (x, z) (examples/signcover.rs measured in the page): the
     * map's signs alone and with the fill and the blades (debug). `which` picks other walls
     * (signfill.ts CoverWalls; 'all' lists every kind). */
    cover(x: number, z: number, r = 100, which: CoverWalls | 'all' = 'shop'): object | null {
      if (which === 'all') {
        const o: Record<string, object | null> = {};
        for (const k of ['shop', 'shopMain', 'plainMain', 'plainBack', 'street'] as CoverWalls[]) o[k] = this.cover(x, z, r, k);
        return o;
      }
      if (!blds) return null;
      const keys = new Set<string>();
      for (let gz = Math.floor((z - r) / CELL); gz <= Math.floor((z + r) / CELL); gz++)
        for (let gx = Math.floor((x - r) / CELL); gx <= Math.floor((x + r) / CELL); gx++) keys.add(`${gx},${gz}`);
      const near = new Set<FillBld>();
      let base: SignInst[] = [], all: SignInst[] = [];
      for (const k of keys) {
        const [ix, iz] = k.split(',').map(Number);
        for (const b of blds.touching(ix, iz)) if (Math.abs(b.pts[0] - x) < r && Math.abs(b.pts[1] - z) < r) near.add(b);
        const c = cells.get(k);
        const list = c ? c.list : [];
        base = base.concat(list);
        all = all.concat(signsOf(k, list));
      }
      return { before: coverOf(base, [...near], which), after: coverOf(all, [...near], which) };
    },
    /** Build the cells now in range (at most `budget`, nearest first) and drop the far ones. */
    update(x: number, z: number, budget = 2) {
      if (!settled && bGame?.looks_rev && bGame.looks_rev() !== bRev) this.setBuildings(bGame);
      const todo: [number, typeof cells extends Map<string, infer C> ? C : never, string][] = [];
      const r = layer.radius, drop = r * 1.2 + 100;
      type C = typeof cells extends Map<string, infer C> ? C : never;
      const unload = (c: C) => {
        for (const m of c.meshes!) {
          m.removeFromParent();
          (m as THREE.InstancedMesh).dispose();
          // The face meshes own their geometry; the boxes and discs share cube and cyl.
          const g = (m as THREE.Mesh).geometry;
          if (g !== cube && g !== cyl) g.dispose();
        }
        c.meshes = null;
        faceCount -= c.faces;
        boxCount -= c.boxes;
        layer.cellsLoaded--;
      };
      // Cells built before the buildings came (setBuildings): one again a call, nearest first.
      let again = false; // (a cell in sight is taken down: it comes back within the call)
      if (stale.size) {
        let best: [number, string] | null = null;
        for (const key of stale) {
          const c = cells.get(key)!;
          if (!c.meshes) {
            stale.delete(key);
            continue;
          }
          const d = Math.hypot(c.x - x, c.z - z);
          if (!best || d < best[0]) best = [d, key];
        }
        if (best) {
          stale.delete(best[1]);
          unload(cells.get(best[1])!);
          again = true;
        }
      }
      for (const [key, c] of cells) {
        const d = Math.hypot(c.x - x, c.z - z);
        if (!c.meshes && d < r) todo.push([d, c, key]);
        else if (c.meshes && d > drop) {
          unload(c);
          layer.dropped++;
        }
      }
      todo.sort((a, b) => a[0] - b[0]);
      // (planning goes on over the frames: far cells come at the edge of sight, no frame waits)
      const until = budget === Infinity || again ? Infinity : performance.now() + 1.5;
      for (let i = 0; i < Math.min(budget, todo.length); i++) {
        const [, c, key] = todo[i];
        if (!prepare(key, until)) break;
        const b = buildCell(c.list, key);
        c.meshes = b.out;
        c.faces = b.faceCount;
        c.boxes = b.boxCount;
        c.at = b.at;
        for (const m of b.out) group.add(m);
        faceCount += b.faceCount;
        boxCount += b.boxCount;
        layer.cellsLoaded++;
        layer.built++;
      }
      layer.faces = faceCount;
      layer.boxes = boxCount;
      return Math.max(0, todo.length - budget);
    },
  };
  return layer;
}
