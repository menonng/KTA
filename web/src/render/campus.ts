// University campuses (docs (58), names in docs/brand-bible.md 3.10): 무악대학교's four campuses
// (연희·이화·서강·조양) and the other colleges of the map, from data/<region>.campus.json
// (tools/world/campus_osm.py).
//
//   - The core repaints every building inside a campus outline in its campus's look and hides the
//     tile buildings a landmark stands in for (`Game.set_campus`; their walls stay solid, the
//     landmark stands on the same footprint).
//   - The landmarks are built here, piece by piece near the player (BUILD) and let go far away
//     (DROP); no mesh spans the map. 연희캠: 무악관 (the stone hall with its tower), 솔숲관 and
//     느릅관 round the lawn quad, 은행나무길 (the avenue up from the gate). 이화캠: 하늘골 (the glass
//     valley with its roof gardens and grand stair), 정림관 (the old granite hall). 서강캠: 돛탑 (our
//     own spire), 노고관 (1950s concrete sun-breakers), 강마루관 (red brick). Every campus and
//     college: a name stone at its gate.
//   - Every surface has its own procedural texture (render/campustex.ts), painted when first seen.
//   - Halls stand on their footprint's pad (render/terrain.ts: lowest T at the corners), the ground
//     pieces and the valley bend with the land.
//   - Solid: the boxes from the data tool (tower, hedges, trunks, stones, the valley's wings) go to
//     the core once; the valley's garden ramps are the client's sloped solid surfaces (play/climb.ts).
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { padGeometry, padOf } from './terrain';
import type { ModelInst, ModelLayer } from './models';
import { polySurface, type Climb, type Surface } from '../play/climb';
import * as CT from './campustex';
import { forestClear } from './parks';
import { packed } from '../net';

const BUILD = 420, DROP = 620;
type V3 = [number, number, number];
type UV = [number, number];
type RGB = [number, number, number];

interface Hall {
  kind: 'gothic' | 'modern' | 'brick';
  name: string;
  pts: number[];
  c: [number, number];
  u: [number, number];
  L: number;
  D: number;
  th: number;
  floors: number;
  fh: number;
  stone?: CT.Masonry;
  front?: number;
  roof?: 'hip' | 'gable';
  tower?: { w: number; out: number; h: number };
  porch?: { w: number; out: number };
  gable?: { w: number; out: number; h: number };
  blocks?: [number, number, number, number, 'u' | 'v'][];
  ivy?: number;
}
interface Valley { a: [number, number]; u: [number, number]; len: number; vin: number; vw: number; ve: number; h: number; ramp: number; stair: number; land: number }
interface SiteDoc {
  id: string;
  name: string;
  campus: string;
  look: number;
  halls: Hall[];
  stones: { x: number; z: number; yaw: number; t: string; s: string }[];
  hedges: number[][];
  trees: number[][];
  obs: number[];
  lawns: number[][];
  paths: number[][];
  c: [number, number];
  r: number;
  avenue?: { pts: number[]; w: number; lawn: number };
  valley?: Valley;
  sail?: { x: number; z: number; h: number; yaw: number };
}

interface Piece {
  site: SiteDoc;
  si: number;
  key: string;
  kind: string;
  x: number;
  z: number;
  r: number;
  make: (b: Builder) => void;
  trees: ModelInst[];
  group: THREE.Group | null;
  tris: number;
  ms: number;
}

export interface CampusDeps {
  game: Game;
  scene: THREE.Scene;
  models: ModelLayer;
  climb?: Climb;
  refresh: (ids: Uint32Array) => void;
  reload: () => void;
  /** Compile a group's programs before it is shown (landmarks' lms.onModel). */
  compile?: (o: THREE.Object3D) => Promise<unknown>;
}

// ------------------------------------------------------------------------------ materials

/** Metres per texture repeat (u, v) of each material. */
const tileOf = new WeakMap<THREE.Material, UV>();
const WARM = new THREE.Color(0xffd9a6);

/** The materials of one site: made when its first piece is built, let go with its last. */
class SiteMats {
  private m = new Map<string, THREE.MeshStandardMaterial>();
  readonly lit: THREE.MeshStandardMaterial[] = [];
  constructor(readonly seed: number) {}
  get(key: string, tile: UV, make: () => THREE.MeshStandardMaterialParameters, lit = false) {
    let m = this.m.get(key);
    if (m) return m;
    m = new THREE.MeshStandardMaterial({ roughness: 0.85, ...make() });
    if (lit) {
      m.emissive = WARM.clone();
      m.emissiveIntensity = 0;
      this.lit.push(m);
    }
    tileOf.set(m, tile);
    this.m.set(key, m);
    return m;
  }
  dispose() {
    for (const m of this.m.values()) {
      m.map?.dispose();
      m.emissiveMap?.dispose();
      m.dispose();
    }
    this.m.clear();
    this.lit.length = 0;
  }
  // --- the kinds used by the builders
  bay(kind: CT.Masonry, bay: number, fh: number, o: CT.WinOpts | null, k = 0) {
    const s = this.seed + k * 101 + Math.round(fh * 10);
    return this.get(`bay:${kind}:${bay}:${fh}:${k}`, [bay, fh], () => ({ map: CT.bayTexture(kind, bay, fh, o, s), emissiveMap: o ? CT.bayTexture(kind, bay, fh, o, s, true) : null }), !!o);
  }
  masonry(kind: CT.Masonry, tint = 0xffffff) {
    return this.get(`mas:${kind}:${tint}`, [4, 4], () => ({ map: CT.masonryTexture(kind, this.seed + 7), color: tint }));
  }
  dressed(kind: CT.Masonry, tint = 0xffffff) {
    return this.get(`dr:${kind}:${tint}`, [2, 2], () => ({ map: CT.dressedTexture(kind, this.seed + 11), color: tint, roughness: 0.75 }));
  }
  door(kind: CT.Masonry, w: number, fh: number) {
    return this.get(`door:${kind}:${w}:${fh}`, [w, fh], () => ({ map: CT.doorTexture(kind, w, fh, this.seed + 13) }));
  }
  slate(rgb: RGB) {
    return this.get(`slate:${rgb}`, [4, 4], () => ({ map: CT.slateTexture(rgb, this.seed + 17), roughness: 0.7 }));
  }
  ivy() {
    return this.get('ivy', [2, 2], () => ({ map: CT.ivyTexture(this.seed + 19), alphaTest: 0.5, roughness: 0.9 }));
  }
  concrete(rgb: RGB) {
    return this.get(`conc:${rgb}`, [4, 4], () => ({ map: CT.concreteTexture(rgb, this.seed + 23), roughness: 0.9 }));
  }
  glassBand(fh: number) {
    return this.get(`gband:${fh}`, [1.6, fh], () => ({ map: CT.glassBandTexture(fh, this.seed + 29), emissiveMap: CT.glassBandTexture(fh, this.seed + 29, true), roughness: 0.35, metalness: 0.2 }), true);
  }
  valleyGlass() {
    return this.get('vglass', [1.2, 3], () => ({ map: CT.valleyGlassTexture(this.seed + 31), emissiveMap: CT.valleyGlassTexture(this.seed + 31, true), roughness: 0.2, metalness: 0.35 }), true);
  }
  steel(rgb: RGB) {
    return this.get(`steel:${rgb}`, [1, 4], () => ({ map: CT.steelTexture(rgb, this.seed + 37), roughness: 0.4, metalness: 0.6 }));
  }
  paving(rgb: RGB) {
    return this.get(`pave:${rgb}`, [4.8, 4.8], () => ({ map: CT.pavingTexture(rgb, this.seed + 41), roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  }
  lawn(rgb: RGB, beds = false) {
    return this.get(`lawn:${rgb}:${beds}`, [4, 4], () => ({ map: CT.lawnTexture(rgb, this.seed + 43, beds), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  }
  hedge() {
    return this.get('hedge', [2, 1], () => ({ map: CT.hedgeTexture(this.seed + 47), roughness: 0.95 }));
  }
  water() {
    return this.get('water', [2, 2], () => ({ map: CT.waterTexture(this.seed + 53), roughness: 0.08, metalness: 0.1 }));
  }
  bronze() {
    return this.get('bronze', [1, 1], () => ({ map: CT.bronzeTexture(this.seed + 59), roughness: 0.45, metalness: 0.7 }));
  }
  face(t: string, s: string) {
    return this.get(`face:${t}:${s}`, [1, 1], () => ({ map: CT.stoneFaceTexture(t, s, this.seed + 61), roughness: 0.5 }));
  }
}

// ------------------------------------------------------------------------------ geometry

class Bucket {
  p: number[] = [];
  n: number[] = [];
  t: number[] = [];
}

/** Triangles by material; a piece's meshes (one per material) at the end. */
class Builder {
  private b = new Map<THREE.Material, Bucket>();
  /** The pad the next meshes stand on (null: they bend with the land). */
  pad: number | null = null;
  private out: { m: THREE.Material; k: Bucket; pad: number | null; cast: boolean }[] = [];
  cast = false;

  private bucket(m: THREE.Material) {
    let k = this.b.get(m);
    if (!k) this.b.set(m, (k = new Bucket()));
    return k;
  }
  /** One triangle, turned to face `hint`. */
  tri(m: THREE.Material, A: V3, B: V3, C: V3, ua: UV, ub: UV, uc: UV, hint: V3) {
    const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) {
      [B, C, ub, uc] = [C, B, uc, ub];
      (nx = -nx), (ny = -ny), (nz = -nz);
    }
    const k = this.bucket(m);
    k.p.push(...A, ...B, ...C);
    for (let i = 0; i < 3; i++) k.n.push(nx / l, ny / l, nz / l);
    k.t.push(...ua, ...ub, ...uc);
  }
  quad(m: THREE.Material, A: V3, B: V3, C: V3, D: V3, ua: UV, ub: UV, uc: UV, ud: UV, hint: V3) {
    this.tri(m, A, B, C, ua, ub, uc, hint);
    this.tri(m, A, C, D, ua, uc, ud, hint);
  }
  /** An upright wall from (x0, z0) to (x1, z1); u from `u0`; facing `hint` (default: left of the run). Returns the u at its end. */
  wall(m: THREE.Material, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, u0 = 0, hint?: V3) {
    const [su, sv] = tileOf.get(m) ?? [1, 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const u1 = u0 + len / su;
    const h: V3 = hint ?? [-(z1 - z0), 0, x1 - x0];
    this.quad(m, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], [u0, y0 / sv], [u1, y0 / sv], [u1, y1 / sv], [u0, y1 / sv], h);
    return u1;
  }
  /** A wall whose top runs from y1a to y1b (a ramp's side). */
  wallSloped(m: THREE.Material, x0: number, z0: number, x1: number, z1: number, y0: number, y1a: number, y1b: number, u0: number, hint: V3) {
    const [su, sv] = tileOf.get(m) ?? [1, 1];
    const u1 = u0 + Math.hypot(x1 - x0, z1 - z0) / su;
    this.quad(m, [x0, y0, z0], [x1, y0, z1], [x1, y1b, z1], [x0, y1a, z0], [u0, y0 / sv], [u1, y0 / sv], [u1, y1b / sv], [u0, y1a / sv], hint);
  }
  /** A flat polygon (x, z pairs) at height y, its texture laid in plan; facing up unless `down`. */
  flat(m: THREE.Material, xz: number[], y: number | ((x: number, z: number) => number), down = false) {
    const [su, sv] = tileOf.get(m) ?? [1, 1];
    const n = xz.length >> 1;
    const pts = Array.from({ length: n }, (_, i) => new THREE.Vector2(xz[i * 2], xz[i * 2 + 1]));
    const tris = n === 3 ? [[0, 1, 2]] : n === 4 ? [[0, 1, 2], [0, 2, 3]] : THREE.ShapeUtils.triangulateShape(pts, []);
    const Y = typeof y === 'number' ? () => y : y;
    const hint: V3 = [0, down ? -1 : 1, 0];
    for (const [a, b, c] of tris) {
      const P = (i: number): V3 => [pts[i].x, Y(pts[i].x, pts[i].y), pts[i].y];
      const U = (i: number): UV => [pts[i].x / su, pts[i].y / sv];
      this.tri(m, P(a), P(b), P(c), U(a), U(b), U(c), hint);
    }
  }
  /** A box on axes (ux, uz) and its left (-uz, ux): half `ha` along, `hb` across, from y0 to y1. */
  obox(m: THREE.Material, cx: number, cz: number, ux: number, uz: number, ha: number, hb: number, y0: number, y1: number, top: THREE.Material | null = m, bottom = false) {
    const vx = -uz, vz = ux;
    const C = (a: number, b: number): [number, number] => [cx + ux * a + vx * b, cz + uz * a + vz * b];
    const ring = [C(-ha, -hb), C(ha, -hb), C(ha, hb), C(-ha, hb)];
    let u = 0;
    for (let i = 0; i < 4; i++) {
      const p = ring[i], q = ring[(i + 1) % 4];
      const mx = (p[0] + q[0]) / 2 - cx, mz = (p[1] + q[1]) / 2 - cz;
      u = this.wall(m, p[0], p[1], q[0], q[1], y0, y1, u, [mx, 0, mz]);
    }
    const flat = ring.flat();
    if (top) this.flat(top, flat, y1);
    if (bottom) this.flat(top ?? m, flat, y0, true);
  }
  /** Close the meshes made so far (they take the current pad and shadow flag). */
  seal() {
    for (const [m, k] of this.b) this.out.push({ m, k, pad: this.pad, cast: this.cast });
    this.b.clear();
  }
  finish(name: string) {
    this.seal();
    const g = new THREE.Group();
    g.name = name;
    let tris = 0;
    for (const { m, k, pad, cast } of this.out) {
      if (!k.p.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(k.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(k.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(k.t, 2));
      if (pad !== null) padGeometry(geo, pad);
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, m);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      g.add(mesh);
      tris += k.p.length / 9;
    }
    return { g, tris };
  }
}

const inPoly = (xz: number[], x: number, z: number) => {
  let inside = false;
  const n = xz.length >> 1;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = xz[i * 2], zi = xz[i * 2 + 1], xj = xz[j * 2], zj = xz[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi) inside = !inside;
  }
  return inside;
};

/** The outward normal of each edge of a footprint (either winding). */
function outward(xz: number[]) {
  const n = xz.length >> 1;
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const x0 = xz[i * 2], z0 = xz[i * 2 + 1], x1 = xz[((i + 1) % n) * 2], z1 = xz[((i + 1) % n) * 2 + 1];
    const l = Math.hypot(x1 - x0, z1 - z0) || 1;
    let nx = (z1 - z0) / l, nz = -(x1 - x0) / l;
    if (inPoly(xz, (x0 + x1) / 2 + nx * 0.05, (z0 + z1) / 2 + nz * 0.05)) (nx = -nx), (nz = -nz);
    out.push([nx, nz]);
  }
  return out;
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// ------------------------------------------------------------------------------ the halls

const SLATE: RGB = [92, 96, 102];
const SLATE_GREEN: RGB = [96, 112, 104];
/** White-framed sashes in three lights (연희캠's halls); pointed heads for 이화캠's hall. */
const SASH: CT.WinOpts = { w: 1.5, h: 2.3, sill: 0.95, lights: 3, transom: 0.24, frame: [232, 228, 216] };
const LANCET: CT.WinOpts = { w: 1.3, h: 2.6, sill: 0.9, lights: 2, transom: 0.2, arch: true, frame: [214, 210, 198] };
const BRICK_WIN: CT.WinOpts = { w: 1.9, h: 2.1, sill: 0.9, lights: 2, transom: 0.22, frame: [58, 62, 64] };

/** A pitched roof over block (a0..a1, b0..b1) in a hall's frame, ridge along `ridge`, eaves at E. */
function roof(B: Builder, P: (a: number, y: number, b: number) => V3, a0: number, a1: number, b0: number, b1: number, ridge: 'u' | 'v', E: number, kind: 'hip' | 'gable', pitch: number, slate: THREE.Material, gableMat: THREE.Material, over = 0.45) {
  // (p along the ridge, q across; Q maps back)
  const [p0, p1, q0, q1] = ridge === 'u' ? [a0, a1, b0, b1] : [b0, b1, a0, a1];
  const Q = (p: number, y: number, q: number) => (ridge === 'u' ? P(p, y, q) : P(q, y, p));
  const hq = (q1 - q0) / 2, qm = (q0 + q1) / 2, t = Math.tan(pitch);
  const rise = (hq + over) * t, top = E + rise;
  const [su, sv] = tileOf.get(slate) ?? [4, 4];
  const sl = 1 / Math.sin(Math.PI / 2 - pitch); // slope length per metre across
  const P0 = p0 - over, P1 = p1 + over;
  const inset = kind === 'hip' ? Math.min(hq + over, (P1 - P0) / 2) : 0;
  const r0 = P0 + inset, r1 = P1 - inset;
  const up = (q: number): V3 => (ridge === 'u' ? (P(0, 1, q) as V3) : (P(q, 1, 0) as V3));
  const o = P(0, 0, 0);
  const dir = (pp: V3): V3 => [pp[0] - o[0], 0.6, pp[2] - o[2]];
  // the two long slopes
  for (const side of [-1, 1]) {
    const qe = side < 0 ? q0 - over : q1 + over;
    const v1 = ((hq + over) * sl) / sv;
    B.quad(slate, Q(P0, E, qe), Q(P1, E, qe), Q(r1, top, qm), Q(r0, top, qm), [P0 / su, 0], [P1 / su, 0], [r1 / su, v1], [r0 / su, v1], dir(up(side * 10)));
  }
  if (kind === 'hip') {
    for (const end of [-1, 1]) {
      const pe = end < 0 ? P0 : P1, pr = end < 0 ? r0 : r1;
      const v1 = ((hq + over) * sl) / sv;
      const hint = ridge === 'u' ? P(end * 10, 1, 0) : P(0, 1, end * 10);
      B.tri(slate, Q(pe, E, q0 - over), Q(pe, E, q1 + over), Q(pr, top, qm), [(q0 - over) / su, 0], [(q1 + over) / su, 0], [qm / su, v1], dir(hint));
    }
  } else {
    // gable walls at the ends (in the wall plane)
    const [gu, gv] = tileOf.get(gableMat) ?? [4, 4];
    const gtop = E + hq * t;
    for (const end of [-1, 1]) {
      const pe = end < 0 ? p0 : p1;
      const hint = ridge === 'u' ? P(end * 10, 0, 0) : P(0, 0, end * 10);
      B.tri(gableMat, Q(pe, E, q0), Q(pe, E, q1), Q(pe, gtop, qm), [q0 / gu, E / gv], [q1 / gu, E / gv], [qm / gu, gtop / gv], dir(hint));
      // the verge: the slates' end over the gable
      for (const side of [-1, 1]) {
        const qe = side < 0 ? q0 - over : q1 + over;
        const a = Q(end < 0 ? P0 : P1, E, qe), b = Q(end < 0 ? P0 : P1, top, qm);
        B.tri(slate, a, b, [a[0], a[1] - 0.25, a[2]], [0, 0], [1, 1], [0, 0.1], dir(hint));
      }
    }
  }
  return top;
}

/** A stone hall of the gothic revival (무악관, 솔숲관, 느릅관, 정림관). */
function gothic(B: Builder, h: Hall, M: SiteMats, seed: number) {
  const [cx, cz] = h.c, [ux, uz] = h.u, vx = -uz, vz = ux;
  const P = (a: number, y: number, b: number): V3 => [cx + ux * a + vx * b, y, cz + uz * a + vz * b];
  const dirA = (a: number, b: number): V3 => [ux * a + vx * b, 0, uz * a + vz * b];
  const kind = h.stone ?? 'rubble';
  const E = h.floors * h.fh, f = h.front ?? 1;
  const bayM = h.L / Math.max(1, Math.round(h.L / 3.4));
  const win = kind === 'granite' ? LANCET : SASH;
  const wallM = M.bay(kind, +bayM.toFixed(2), h.fh, win);
  const mas = M.masonry(kind);
  const dr = M.dressed(kind);
  const slate = M.slate(kind === 'granite' ? SLATE_GREEN : SLATE);
  const r = rng(seed);
  const blocks = h.blocks ?? [[-h.L / 2, h.L / 2, -h.D / 2, h.D / 2, h.L >= h.D ? 'u' : 'v']];
  const pitch = kind === 'granite' ? 0.84 : 0.72;
  /** Walls of a block (a0..a1, b0..b1) from y0 to y1 in material m, outward. */
  const blockWalls = (m: THREE.Material, a0: number, a1: number, b0: number, b1: number, y0: number, y1: number) => {
    const ring: [number, number][] = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
    for (let i = 0; i < 4; i++) {
      const [pa, pb] = ring[i], [qa, qb] = ring[(i + 1) % 4];
      const p = P(pa, 0, pb), q = P(qa, 0, qb);
      B.wall(m, p[0], p[2], q[0], q[2], y0, y1, 0, dirA((pa + qa) / 2 - (a0 + a1) / 2, (pb + qb) / 2 - (b0 + b1) / 2));
    }
  };
  /** A band of dressed stone round a block. */
  const band = (a0: number, a1: number, b0: number, b1: number, y0: number, y1: number, out: number) => {
    const c = P((a0 + a1) / 2, 0, (b0 + b1) / 2);
    B.obox(dr, c[0], c[2], ux, uz, (a1 - a0) / 2 + out, (b1 - b0) / 2 + out, y0, y1);
  };
  for (const [a0, a1, b0, b1, ridge] of blocks) {
    blockWalls(wallM, a0, a1, b0, b1, 0, E);
    band(a0, a1, b0, b1, 0, 0.7, 0.08);
    for (let k = 1; k < h.floors; k++) band(a0, a1, b0, b1, k * h.fh - 0.12, k * h.fh + 0.12, 0.07);
    band(a0, a1, b0, b1, E - 0.35, E, 0.2);
    roof(B, P, a0, a1, b0, b1, ridge, E, h.roof ?? 'hip', pitch, slate, mas);
  }
  // the main front: the face on side `f` of the widest block
  const main = blocks.reduce((m, b) => (b[1] - b[0] > m[1] - m[0] ? b : m), blocks[0]);
  let bf = f > 0 ? main[3] : main[2];
  let doorB = bf, doorW = 4, doorH = h.fh;
  if (h.tower) {
    const { w, out, h: th } = h.tower;
    const t0 = Math.min(bf - f * 3, bf + f * out), t1 = Math.max(bf - f * 3, bf + f * out);
    blockWalls(wallM, -w / 2, w / 2, t0, t1, 0, th);
    band(-w / 2, w / 2, t0, t1, 0, 0.9, 0.12);
    for (let k = 1; k * h.fh < th - 2; k++) band(-w / 2, w / 2, t0, t1, k * h.fh - 0.12, k * h.fh + 0.12, 0.08);
    band(-w / 2, w / 2, t0, t1, th - 0.4, th, 0.25);
    B.flat(mas, ring2(P, -w / 2, w / 2, t0, t1), th);
    // merlons on the parapet, pinnacles at the corners
    const parapet = (a0: number, a1: number, b0: number, b1: number) => {
      const len = Math.hypot(a1 - a0, b1 - b0), n = Math.max(2, Math.round(len / 1.5));
      for (let k = 0; k <= n; k += 2) {
        const t = k / n, c = P(a0 + (a1 - a0) * t, 0, b0 + (b1 - b0) * t);
        B.obox(dr, c[0], c[2], ux, uz, 0.38, 0.38, th, th + 0.95);
      }
    };
    parapet(-w / 2, w / 2, t0, t0);
    parapet(-w / 2, w / 2, t1, t1);
    parapet(-w / 2, -w / 2, t0, t1);
    parapet(w / 2, w / 2, t0, t1);
    for (const [a, b] of [[-w / 2, t0], [w / 2, t0], [w / 2, t1], [-w / 2, t1]]) {
      const c = P(a, 0, b);
      B.obox(dr, c[0], c[2], ux, uz, 0.55, 0.55, th - 1, th + 2.6);
      const apex: V3 = [c[0], th + 4.2, c[2]];
      const q = [P(a - 0.55, th + 2.6, b - 0.55), P(a + 0.55, th + 2.6, b - 0.55), P(a + 0.55, th + 2.6, b + 0.55), P(a - 0.55, th + 2.6, b + 0.55)];
      for (let i = 0; i < 4; i++) {
        const p0 = q[i], p1 = q[(i + 1) % 4];
        B.tri(dr, p0, p1, apex, [0, 0], [1, 0], [0.5, 1], [(p0[0] + p1[0]) / 2 - c[0], 0.5, (p0[2] + p1[2]) / 2 - c[2]]);
      }
    }
    doorB = f > 0 ? t1 : t0;
    doorW = 4;
  }
  if (h.porch) {
    const { w, out } = h.porch;
    const b0 = Math.min(bf, bf + f * out), b1 = Math.max(bf, bf + f * out);
    const ph = h.fh + 1.2;
    blockWalls(dr, -w / 2, w / 2, b0, b1, 0, ph);
    roof(B, P, -w / 2, w / 2, b0 - (f > 0 ? 1.5 : 0), b1 + (f < 0 ? 1.5 : 0), 'v', ph, 'gable', 0.85, slate, dr, 0.25);
    doorB = f > 0 ? b1 : b0;
    doorW = Math.min(4, w - 1.2);
    doorH = h.fh;
  }
  if (h.gable) {
    const { w, out, h: gh } = h.gable;
    // (the gabled bay comes out of the range between the pavilions)
    const range = blocks.find((b) => b[4] === 'u') ?? main;
    bf = f > 0 ? range[3] : range[2];
    const b0 = Math.min(bf - f * 4, bf + f * out), b1 = Math.max(bf - f * 4, bf + f * out);
    const gp = 1.0;
    const Eg = gh - (w / 2) * Math.tan(gp);
    blockWalls(wallM, -w / 2, w / 2, b0, b1, 0, Eg);
    band(-w / 2, w / 2, b0, b1, 0, 0.8, 0.12);
    band(-w / 2, w / 2, b0, b1, Eg - 0.35, Eg, 0.2);
    roof(B, P, -w / 2, w / 2, b0, b1, 'v', Eg, 'gable', gp, slate, mas, 0.3);
    doorB = f > 0 ? b1 : b0;
    doorW = 4;
  }
  // the door, steps up to it
  {
    const dm = M.door(kind, doorW, doorH);
    const a = P(-doorW / 2, 0, doorB + f * 0.04), b = P(doorW / 2, 0, doorB + f * 0.04);
    B.wall(dm, a[0], a[2], b[0], b[2], 0, doorH, 0, dirA(0, f));
    for (let k = 0; k < 3; k++) {
      const c = P(0, 0, doorB + f * (0.25 + k * 0.4));
      B.obox(dr, c[0], c[2], ux, uz, doorW / 2 + 0.8 - k * 0.1, 0.25 + (2 - k) * 0.0, 0, 0.45 - k * 0.15);
    }
  }
  // ivy in runs up the walls of the main front and the ends
  if (h.ivy) {
    const ivy = M.ivy();
    const face = (a0: number, a1: number, b: number, nb: number, p: number, along: 'a' | 'b') => {
      let s = a0;
      while (s < a1 - 1) {
        const w = 3 + r() * 7, e = Math.min(a1, s + w);
        const skip = h.tower && along === 'a' && nb === f && e > -h.tower.w / 2 - 0.4 && s < h.tower.w / 2 + 0.4;
        if (!skip && r() < p) {
          const top = Math.min(E + 0.4, E * (0.45 + 0.7 * r()));
          const A = along === 'a' ? P(s, 0, b) : P(b, 0, s), Bp = along === 'a' ? P(e, 0, b) : P(b, 0, e);
          // (one run stretched over the texture: its ragged top and thinning sides)
          B.quad(ivy, [A[0], 0.1, A[2]], [Bp[0], 0.1, Bp[2]], [Bp[0], top, Bp[2]], [A[0], top, A[2]], [0, 0], [1, 0], [1, 1], [0, 1], along === 'a' ? dirA(0, nb) : dirA(nb, 0));
        }
        s = e - 0.8 + r() * 2.5;
      }
    };
    const [a0, a1, b0, b1] = main;
    face(a0, a1, f > 0 ? b1 + 0.06 : b0 - 0.06, f, h.ivy, 'a');
    face(a0, a1, f > 0 ? b0 - 0.06 : b1 + 0.06, -f, h.ivy * 0.6, 'a');
    face(b0, b1, a0 - 0.06, -1, h.ivy * 0.8, 'b');
    face(b0, b1, a1 + 0.06, 1, h.ivy * 0.8, 'b');
  }
}
/** A block's outline (x, z pairs) in a hall's frame. */
function ring2(P: (a: number, y: number, b: number) => V3, a0: number, a1: number, b0: number, b1: number) {
  return [P(a0, 0, b0), P(a1, 0, b0), P(a1, 0, b1), P(a0, 0, b1)].flatMap((p) => [p[0], p[2]]);
}

/** The walls of a footprint from y0 to y1, outward, in material m (u running on round it). */
function shell(B: Builder, m: THREE.Material, xz: number[], nrm: [number, number][], y0: number, y1: number, off = 0, inner = false) {
  const n = xz.length >> 1;
  let u = 0;
  for (let i = 0; i < n; i++) {
    const [nx, nz] = nrm[i];
    const x0 = xz[i * 2] + nx * off, z0 = xz[i * 2 + 1] + nz * off, x1 = xz[((i + 1) % n) * 2] + nx * off, z1 = xz[((i + 1) % n) * 2 + 1] + nz * off;
    if (Math.hypot(x1 - x0, z1 - z0) < 0.05) continue;
    u = B.wall(m, x0, z0, x1, z1, y0, y1, u, inner ? [-nx, 0, -nz] : [nx, 0, nz]);
  }
}

/** 노고관: a 1950s concrete hall, glass behind a deep grid of sun-breakers. */
function modern(B: Builder, h: Hall, M: SiteMats) {
  const xz = h.pts, nrm = outward(xz), n = xz.length >> 1;
  const E = h.floors * h.fh;
  const glass = M.glassBand(h.fh);
  const conc = M.concrete([226, 222, 212]);
  const roofM = M.concrete([150, 148, 142]);
  shell(B, glass, xz, nrm, 0, E);
  for (let i = 0; i < n; i++) {
    const x0 = xz[i * 2], z0 = xz[i * 2 + 1], x1 = xz[((i + 1) % n) * 2], z1 = xz[((i + 1) % n) * 2 + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 4) continue;
    const ux = (x1 - x0) / len, uz = (z1 - z0) / len, [nx, nz] = nrm[i];
    const D = 0.7;
    // the floor slabs run out as the horizontal blades, the fins every 1.6 m
    for (let k = 1; k <= h.floors; k++) {
      const y = k * h.fh;
      B.obox(conc, (x0 + x1) / 2 + nx * D * 0.5, (z0 + z1) / 2 + nz * D * 0.5, ux, uz, len / 2, D / 2, y - 0.28, y, conc, true);
    }
    if (len < 6) continue;
    const m = Math.max(1, Math.round(len / 1.6));
    for (let k = 1; k < m; k++) {
      const t = (k * len) / m;
      B.obox(conc, x0 + ux * t + nx * D * 0.5, z0 + uz * t + nz * D * 0.5, ux, uz, 0.09, D / 2, h.fh * 0.0 + 0.6, E - 0.28, null);
    }
  }
  // plinth, parapet, the roof
  shell(B, M.dressed('granite', 0xcfcac0), xz, nrm, 0, 0.6, 0.06);
  shell(B, conc, xz, nrm, E, E + 0.9);
  shell(B, conc, xz, nrm, E, E + 0.9, -0.25, true);
  B.flat(roofM, xz, E + 0.05);
}

/** 강마루관: red brick in bays, white concrete floor bands, a parapet with a coping. */
function brick(B: Builder, h: Hall, M: SiteMats) {
  const xz = h.pts, nrm = outward(xz);
  const E = h.floors * h.fh;
  const wallM = M.bay('brick', 3.0, h.fh, BRICK_WIN, 1);
  const band = M.concrete([232, 228, 218]);
  shell(B, wallM, xz, nrm, 0, E);
  for (let k = 1; k < h.floors; k++) shell(B, band, xz, nrm, k * h.fh - 0.16, k * h.fh + 0.16, 0.05);
  shell(B, M.dressed('granite', 0xc8c2b6), xz, nrm, 0, 0.7, 0.05);
  shell(B, M.masonry('brick'), xz, nrm, E, E + 0.9);
  shell(B, M.masonry('brick'), xz, nrm, E, E + 0.9, -0.3, true);
  B.flat(M.concrete([140, 138, 134]), xz, E + 0.05);
}

// ------------------------------------------------------------------------------ the grounds

/** A name stone: a dark granite slab with the name cut in it on a plinth. */
function nameStone(B: Builder, s: SiteDoc['stones'][0], M: SiteMats) {
  const ux = Math.cos(s.yaw), uz = -Math.sin(s.yaw); // across (the face runs along it)
  const nx = Math.sin(s.yaw), nz = Math.cos(s.yaw); // the face looks this way
  const dark = M.dressed('granite', 0x6a6864);
  B.obox(M.dressed('granite', 0xb8b2a8), s.x, s.z, ux, uz, 1.7, 0.6, 0, 0.35);
  B.obox(dark, s.x, s.z, ux, uz, 1.5, 0.24, 0.35, 1.7);
  const face = M.face(s.t, s.s);
  const k = 0.245;
  const a: V3 = [s.x - ux * 1.45 + nx * k, 0.42, s.z - uz * 1.45 + nz * k], b: V3 = [s.x + ux * 1.45 + nx * k, 0.42, s.z + uz * 1.45 + nz * k];
  B.quad(face, a, b, [b[0], 1.63, b[2]], [a[0], 1.63, a[2]], [0, 0], [1, 0], [1, 1], [0, 1], [nx, 0, nz]);
}

/** The quad: lawn panels, granite walks, clipped hedges. */
function quad(B: Builder, s: SiteDoc, M: SiteMats) {
  const lawn = M.lawn([100, 112, 74]);
  const pave = M.paving([196, 192, 184]);
  for (const q of s.lawns) B.flat(lawn, q, 0.04);
  for (const q of s.paths) B.flat(pave, q, 0.06);
  const hedge = M.hedge();
  for (const [x0, z0, x1, z1] of s.hedges) {
    const l = Math.hypot(x1 - x0, z1 - z0);
    if (l < 0.5) continue;
    B.obox(hedge, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / l, (z1 - z0) / l, l / 2 + 0.3, 0.4, 0, 0.9);
  }
}

/** 은행나무길: granite paving 16 m wide up from the gate, a strip of lawn down the middle. */
function avenue(B: Builder, av: NonNullable<SiteDoc['avenue']>, M: SiteMats) {
  const pave = M.paving([188, 184, 176]);
  const lawn = M.lawn([100, 112, 74]);
  const kerb = M.dressed('granite', 0xd0cbc0);
  const p = av.pts, n = p.length >> 1, hw = av.w / 2, hl = av.lawn / 2;
  const nrm: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    const dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1], l = Math.hypot(dx, dz) || 1;
    nrm.push([-dz / l, dx / l]);
  }
  const at = (i: number, o: number): [number, number] => [p[i * 2] + nrm[i][0] * o, p[i * 2 + 1] + nrm[i][1] * o];
  let s0 = 0;
  for (let i = 0; i + 1 < n; i++) {
    const seg = Math.hypot(p[i * 2 + 2] - p[i * 2], p[i * 2 + 3] - p[i * 2 + 1]);
    const strip = (m: THREE.Material, o0: number, o1: number, y: number) => {
      const [su, sv] = tileOf.get(m) ?? [4, 4];
      const a0 = at(i, o0), a1 = at(i, o1), b0 = at(i + 1, o0), b1 = at(i + 1, o1);
      B.quad(m, [a0[0], y, a0[1]], [a1[0], y, a1[1]], [b1[0], y, b1[1]], [b0[0], y, b0[1]], [o0 / su, s0 / sv], [o1 / su, s0 / sv], [o1 / su, (s0 + seg) / sv], [o0 / su, (s0 + seg) / sv], [0, 1, 0]);
    };
    strip(pave, -hw, -hl, 0.07);
    strip(pave, hl, hw, 0.07);
    strip(lawn, -hl, hl, 0.1);
    // the lawn's kerbs
    for (const o of [-hl, hl]) {
      const a = at(i, o), b = at(i + 1, o);
      B.wall(kerb, a[0], a[1], b[0], b[1], 0.0, 0.16, s0 / 2, [nrm[i][0] * Math.sign(o), 0, nrm[i][1] * Math.sign(o)]);
    }
    s0 += seg;
  }
}

/** 하늘골: the glass valley, its roof gardens, the grand stair and the landing at its head. */
function valley(B: Builder, v: Valley, M: SiteMats) {
  const [ax, az] = v.a, [ux, uz] = v.u, vx = -uz, vz = ux;
  const F = (a: number, b: number): [number, number] => [ax + ux * a + vx * b, az + uz * a + vz * b];
  const top = (a: number) => (a < v.ramp ? (v.h * Math.max(0, a)) / v.ramp : v.h);
  const glass = M.valleyGlass();
  const fin = M.steel([196, 198, 200]);
  const conc = M.concrete([196, 192, 184]);
  const pave = M.paving([200, 196, 188]);
  const garden = M.lawn([96, 108, 70], true);
  const walk = M.paving([176, 172, 164]);
  const step = M.dressed('granite', 0xd8d4cc);
  const L = v.len, aS = L - v.stair;
  // the valley floor (to the foot of the stair)
  for (let a = 0; a < aS; a += 6) {
    const a1 = Math.min(aS, a + 6);
    B.flat(pave, [...F(a, -v.vin), ...F(a1, -v.vin), ...F(a1, v.vin), ...F(a, v.vin)], 0.16);
  }
  // glass walls either side, the steel fins in front of them (up past the garden's edge as its railing)
  for (const side of [-1, 1]) {
    const b = side * v.vin, inward: V3 = [-vx * side, 0, -vz * side];
    let u = 0;
    for (let a = 0; a < L; a += 3) {
      const a1 = Math.min(L, a + 3);
      const p = F(a, b), q = F(a1, b);
      B.wallSloped(glass, p[0], p[1], q[0], q[1], 0, top(a), top(a1), u, inward);
      u += (a1 - a) / 1.2;
    }
    for (let a = 2.4; a < L; a += 2.4) {
      const c = F(a, b - side * 0.3);
      B.obox(fin, c[0], c[1], ux, uz, 0.06, 0.28, 0, top(a) + 1.1, fin);
    }
    // the handrail over the fins
    for (let a = 0; a < L; a += 6) {
      const a1 = Math.min(L, a + 6), c = F((a + a1) / 2, b - side * 0.3);
      const y0 = top(a) + 1.05, y1 = top(a1) + 1.05;
      if (Math.abs(y1 - y0) < 0.01) B.obox(fin, c[0], c[1], ux, uz, (a1 - a) / 2, 0.05, y0, y0 + 0.08, fin, true);
      else {
        const P0 = F(a, b - side * 0.3), P1 = F(a1, b - side * 0.3);
        B.quad(fin, [P0[0], y0, P0[1]], [P1[0], y1, P1[1]], [P1[0], y1 + 0.08, P1[1]], [P0[0], y0 + 0.08, P0[1]], [0, 0], [1, 0], [1, 0.1], [0, 0.1], inward);
        B.quad(fin, [P0[0], y0, P0[1]], [P1[0], y1, P1[1]], [P1[0], y1 + 0.08, P1[1]], [P0[0], y0 + 0.08, P0[1]], [0, 0], [1, 0], [1, 0.1], [0, 0.1], [-inward[0], 0, -inward[2]]);
      }
    }
  }
  // the roof gardens on the wings: lawn and planting, a walk down the middle; the outer walls
  for (const side of [-1, 1]) {
    const bIn = side * v.vin, bOut = side < 0 ? -v.vw : v.ve, bMid = (bIn + bOut) / 2;
    const out: V3 = [vx * side, 0, vz * side];
    let u = 0;
    for (let a = 0; a < L; a += a < v.ramp ? 3 : 12) {
      const a1 = Math.min(L, a + (a < v.ramp ? 3 : 12), a < v.ramp ? v.ramp : L);
      const ya = top(a), yb = top(a1);
      const quadTop = (m: THREE.Material, b0: number, b1: number, lift: number) => {
        const [su, sv] = tileOf.get(m) ?? [4, 4];
        const p0 = F(a, b0), p1 = F(a1, b0), p2 = F(a1, b1), p3 = F(a, b1);
        B.quad(m, [p0[0], ya + lift, p0[1]], [p1[0], yb + lift, p1[1]], [p2[0], yb + lift, p2[1]], [p3[0], ya + lift, p3[1]], [b0 / su, a / sv], [b0 / su, a1 / sv], [b1 / su, a1 / sv], [b1 / su, a / sv], [0, 1, 0]);
      };
      quadTop(garden, Math.min(bIn, bMid - side * 1.6), Math.max(bIn, bMid - side * 1.6), 0.02);
      quadTop(walk, Math.min(bMid - side * 1.6, bMid + side * 1.6), Math.max(bMid - side * 1.6, bMid + side * 1.6), 0.04);
      quadTop(garden, Math.min(bMid + side * 1.6, bOut), Math.max(bMid + side * 1.6, bOut), 0.02);
      const p = F(a, bOut), q = F(a1, bOut);
      B.wallSloped(conc, p[0], p[1], q[0], q[1], 0, ya, yb, u, out);
      u += (a1 - a) / 4;
      // the railing on the outer edge
      const P0 = F(a, bOut - side * 0.15), P1 = F(a1, bOut - side * 0.15);
      for (const s of [1, -1]) B.quad(fin, [P0[0], ya + 1.0, P0[1]], [P1[0], yb + 1.0, P1[1]], [P1[0], yb + 1.08, P1[1]], [P0[0], ya + 1.08, P0[1]], [0, 0], [1, 0], [1, 0.1], [0, 0.1], [out[0] * s, 0, out[2] * s]);
      for (let k = a; k < a1; k += 3) {
        const c = F(k, bOut - side * 0.15);
        B.obox(fin, c[0], c[1], ux, uz, 0.04, 0.04, top(k), top(k) + 1.04, null);
      }
    }
    // the inner face of the wing over the glass (the slab edge), the gardens' coping
    for (let a = 0; a < L; a += 6) {
      const a1 = Math.min(L, a + 6), p = F(a, bIn), q = F(a1, bIn);
      B.wallSloped(conc, p[0], p[1], q[0], q[1], Math.max(0, top(a) - 0.5), top(a) + 0.05, top(a1) + 0.05, 0, [-out[0], 0, -out[2]]);
    }
  }
  // the grand stair at the valley's head, the landing over it and its face to the north
  const n = Math.round(v.h / 0.15), rise = v.h / n, tread = v.stair / n;
  for (let k = 0; k < n; k++) {
    const a0 = aS + k * tread, a1 = a0 + tread, y0 = k * rise, y1 = y0 + rise;
    const p0 = F(a0, -v.vin), p1 = F(a0, v.vin), q0 = F(a1, -v.vin), q1 = F(a1, v.vin);
    B.quad(step, [p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], [-v.vin / 2, y0 / 2], [v.vin / 2, y0 / 2], [v.vin / 2, y1 / 2], [-v.vin / 2, y1 / 2], [-ux, 0, -uz]);
    B.quad(step, [p0[0], y1, p0[1]], [p1[0], y1, p1[1]], [q1[0], y1, q1[1]], [q0[0], y1, q0[1]], [-v.vin / 2, a0 / 2], [v.vin / 2, a0 / 2], [v.vin / 2, a1 / 2], [-v.vin / 2, a1 / 2], [0, 1, 0]);
  }
  // a rail down the middle of the stair
  {
    const c0 = F(aS, 0), c1 = F(L, 0);
    for (const s of [1, -1]) B.quad(fin, [c0[0], 0.95, c0[1]], [c1[0], v.h + 0.95, c1[1]], [c1[0], v.h + 1.03, c1[1]], [c0[0], 1.03, c0[1]], [0, 0], [1, 0], [1, 0.1], [0, 0.1], [vx * s, 0, vz * s]);
  }
  const l0 = F(L, -v.vw), l1 = F(L + v.land, -v.vw), l2 = F(L + v.land, v.ve), l3 = F(L, v.ve);
  B.flat(pave, [...l0, ...l1, ...l2, ...l3], v.h + 0.04);
  B.wall(conc, l2[0], l2[1], l1[0], l1[1], 0, v.h, 0, [ux, 0, uz]);
  B.wall(conc, l0[0], l0[1], l1[0], l1[1], 0, v.h, 0, [-vx, 0, -vz]);
  B.wall(conc, l3[0], l3[1], l2[0], l2[1], 0, v.h, 0, [vx, 0, vz]);
  // railings round the landing's open sides
  for (const [p, q, o] of [[l1, l2, [ux, 0, uz]], [l0, l1, [-vx, 0, -vz]], [l3, l2, [vx, 0, vz]]] as [[number, number], [number, number], V3][]) {
    for (const s of [1, -1]) B.quad(fin, [p[0], v.h + 1.0, p[1]], [q[0], v.h + 1.0, q[1]], [q[0], v.h + 1.08, q[1]], [p[0], v.h + 1.08, p[1]], [0, 0], [1, 0], [1, 0.1], [0, 0.1], [o[0] * s, 0, o[2] * s]);
  }
}

/** The valley's walkable tops: the garden ramps (solid sloped pieces), the gardens, the stair, the landing. */
function valleySurfaces(v: Valley): Surface[] {
  const [ax, az] = v.a, [ux, uz] = v.u, vx = -uz, vz = ux;
  const F = (a: number, b: number): [number, number] => [ax + ux * a + vx * b, az + uz * a + vz * b];
  const out: Surface[] = [];
  const L = v.len;
  const box = (a0: number, a1: number, b0: number, b1: number) => new Float32Array([...F(a0, b0), ...F(a1, b0), ...F(a1, b1), ...F(a0, b1)]);
  for (const [b0, b1] of [[-v.vw, -v.vin], [v.vin, v.ve]]) {
    const step = 3;
    for (let a = 0; a < v.ramp - 0.01; a += step) {
      const a1 = Math.min(v.ramp, a + step), o = F(a, 0);
      const y0 = (v.h * a) / v.ramp, y1 = (v.h * a1) / v.ramp;
      out.push(polySurface('stair', box(a, a1, b0, b1), y0, { slope: { ox: o[0], oz: o[1], ux, uz, len: a1 - a, rise: y1 - y0 }, solid: 50, stand: true, rails: [true, false, true, false], tag: -53 }));
    }
    out.push(polySurface('roof', box(v.ramp, L, b0, b1), v.h, { rails: [true, false, true, false], tag: -53 }));
  }
  const o = F(L - v.stair, 0);
  out.push(polySurface('stair', box(L - v.stair, L, -v.vin, v.vin), 0, { slope: { ox: o[0], oz: o[1], ux, uz, len: v.stair, rise: v.h }, rails: [true, false, true, false], tag: -53 }));
  out.push(polySurface('roof', box(L, L + v.land, -v.vw, v.ve), v.h, { rails: [true, true, true, false], tag: -53 }));
  return out;
}

/** 돛탑: two blades of white concrete leaning together over a round pool, a bronze spine between. */
function sail(B: Builder, s: NonNullable<SiteDoc['sail']>, M: SiteMats) {
  const conc = M.concrete([234, 232, 226]);
  const bronze = M.bronze();
  const rim = M.dressed('granite', 0xd2cdc2);
  const water = M.water();
  const ax = Math.cos(s.yaw), az = -Math.sin(s.yaw); // across: the blades stand either side
  const lx = Math.sin(s.yaw), lz = Math.cos(s.yaw); // along: their faces' width
  const P = (x: number, y: number, l: number): V3 => [s.x + ax * x + lx * l, y, s.z + az * x + lz * l];
  for (const side of [-1, 1]) {
    // bottom: centre 1.6 m out, 3.4 m wide, 0.7 thick; top: 0.25 m out, 0.7 wide, 0.3 thick
    const bx = side * 1.6, tx = side * 0.28, H = s.h;
    const b = [P(bx - 0.35, 0, -1.7), P(bx + 0.35, 0, -1.7), P(bx + 0.35, 0, 1.7), P(bx - 0.35, 0, 1.7)];
    const t = [P(tx - 0.15, H, -0.35), P(tx + 0.15, H, -0.35), P(tx + 0.15, H, 0.35), P(tx - 0.15, H, 0.35)];
    const c: V3 = [s.x + ax * side, H / 2, s.z + az * side];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const mid: V3 = [(b[i][0] + b[j][0] + t[i][0] + t[j][0]) / 4 - c[0], 0, (b[i][2] + b[j][2] + t[i][2] + t[j][2]) / 4 - c[2]];
      const w = Math.hypot(b[j][0] - b[i][0], b[j][2] - b[i][2]) / 4;
      B.quad(conc, b[i], b[j], t[j], t[i], [0, 0], [w, 0], [w * 0.3, H / 4], [0, H / 4], mid);
    }
    B.quad(conc, t[0], t[1], t[2], t[3], [0, 0], [0.1, 0], [0.1, 0.2], [0, 0.2], [0, 1, 0]);
  }
  // the bronze spine where they meet, and its rings down the blades
  const sp = [P(-0.12, s.h * 0.35, -0.12), P(0.12, s.h * 0.35, -0.12), P(0.12, s.h * 0.35, 0.12), P(-0.12, s.h * 0.35, 0.12)];
  const apex: V3 = [s.x, s.h + 3.2, s.z];
  for (let i = 0; i < 4; i++) {
    const p = sp[i], q = sp[(i + 1) % 4];
    B.tri(bronze, p, q, apex, [0, 0], [0.3, 0], [0.15, 4], [(p[0] + q[0]) / 2 - s.x, 0, (p[2] + q[2]) / 2 - s.z]);
  }
  // the pool: a granite rim, still water
  const R = 2.75, N = 28, ring: number[] = [];
  for (let k = 0; k < N; k++) {
    const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2;
    const p0: [number, number] = [s.x + Math.sin(a0) * R, s.z + Math.cos(a0) * R], p1: [number, number] = [s.x + Math.sin(a1) * R, s.z + Math.cos(a1) * R];
    const q0: [number, number] = [s.x + Math.sin(a0) * (R - 0.35), s.z + Math.cos(a0) * (R - 0.35)], q1: [number, number] = [s.x + Math.sin(a1) * (R - 0.35), s.z + Math.cos(a1) * (R - 0.35)];
    B.wall(rim, p0[0], p0[1], p1[0], p1[1], 0, 0.45, (k * 2 * Math.PI * R) / N / 2, [Math.sin(a0), 0, Math.cos(a0)]);
    B.wall(rim, q0[0], q0[1], q1[0], q1[1], 0.2, 0.45, 0, [-Math.sin(a0), 0, -Math.cos(a0)]);
    B.quad(rim, [p0[0], 0.45, p0[1]], [p1[0], 0.45, p1[1]], [q1[0], 0.45, q1[1]], [q0[0], 0.45, q0[1]], [p0[0] / 2, p0[1] / 2], [p1[0] / 2, p1[1] / 2], [q1[0] / 2, q1[1] / 2], [q0[0] / 2, q0[1] / 2], [0, 1, 0]);
    ring.push(...q0);
  }
  B.flat(water, ring, 0.3);
}

// ------------------------------------------------------------------------------ the loader

export class Campuses {
  sites: SiteDoc[] = [];
  /** The grounds' edges, x, z pairs (the maps draw them). */
  outlines: number[][] = [];
  pieces: Piece[] = [];
  private mats: (SiteMats | null)[] = [];
  private surf: Surface[] = [];
  private surfBox: [number, number, number, number] | null = null;
  private t = 0;
  private wait = 0;
  private night = -1;
  built = 0;
  lastMs = 0;
  setMs = 0;
  restyled = 0;

  constructor(private d: CampusDeps) {}

  static async load(region: string, d: CampusDeps): Promise<Campuses | null> {
    const r = await fetch(packed(`data/${region}.campus.json`)).catch(() => null);
    if (!r || !r.ok) return null;
    const doc = (await r.json()) as { v: number; flat: number[]; sites: SiteDoc[] };
    const c = new Campuses(d);
    c.init(doc);
    return c;
  }

  /** Each campus by name at its middle, for the maps. */
  pins() {
    return this.sites.map((s) => ({ x: s.c[0], z: s.c[1], name: [s.name, s.campus].filter(Boolean).join(' ') }));
  }

  private init(doc: { flat: number[]; sites: SiteDoc[] }) {
    const t0 = performance.now();
    const dirty = this.d.game.set_campus(new Float32Array(doc.flat));
    this.setMs = performance.now() - t0;
    this.restyled = dirty.length;
    if (dirty.length) {
      this.d.refresh(dirty);
      this.d.reload();
    }
    this.sites = doc.sites;
    // (campus.rs parse_flat: outlines, then look, points and x, z each)
    for (let k = 0, i = 1; k < doc.flat[0]; k++) {
      const n = doc.flat[i + 1] * 2;
      this.outlines.push(doc.flat.slice(i + 2, i + 2 + n));
      i += 2 + n;
    }
    this.mats = doc.sites.map(() => null);
    const obs = doc.sites.flatMap((s) => s.obs);
    if (obs.length) this.d.game.add_obstacles(new Float32Array(obs));
    doc.sites.forEach((s, si) => this.plan(s, si));
    // no wood trees on the spire's plaza or round the name stones (parks.ts is loaded after this)
    for (const s of doc.sites) {
      if (s.sail) forestClear.push({ x: s.sail.x, z: s.sail.z, r: 16 });
      for (const st of s.stones) forestClear.push({ x: st.x, z: st.z, r: 5 });
    }
    // the valley's ramps, gardens, stair and landing
    for (const s of doc.sites) if (s.valley) this.surf.push(...valleySurfaces(s.valley));
    if (this.surf.length) {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const s of this.surf) (x0 = Math.min(x0, s.x0)), (z0 = Math.min(z0, s.z0)), (x1 = Math.max(x1, s.x1)), (z1 = Math.max(z1, s.z1));
      this.surfBox = [x0 - 60, z0 - 60, x1 + 60, z1 + 60];
      this.d.climb?.providers.push((x, z) => this.surfaces(x, z));
    }
  }

  private surfaces(x: number, z: number): readonly Surface[] {
    const b = this.surfBox;
    return b && x > b[0] && x < b[2] && z > b[1] && z < b[3] ? this.surf : [];
  }

  /** Cut a site into pieces, each built on its own when the player comes near. */
  private plan(s: SiteDoc, si: number) {
    const add = (kind: string, xz: number[], make: (b: Builder) => void) => {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i + 1 < xz.length; i += 2) (x0 = Math.min(x0, xz[i])), (x1 = Math.max(x1, xz[i])), (z0 = Math.min(z0, xz[i + 1])), (z1 = Math.max(z1, xz[i + 1]));
      const p: Piece = { site: s, si, key: `campus:${s.id}:${this.pieces.length}`, kind, x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2 + 4, make, trees: [], group: null, tris: 0, ms: 0 };
      this.pieces.push(p);
      return p;
    };
    const seed = (s.id.length * 7919 + s.id.charCodeAt(0) * 104729) >>> 0;
    s.halls.forEach((h, k) => {
      add(`hall:${h.name}`, h.pts, (B) => {
        const M = this.matsOf(si);
        B.pad = padOf(h.pts);
        B.cast = true;
        if (h.kind === 'gothic') gothic(B, h, M, seed + k * 31);
        else if (h.kind === 'modern') modern(B, h, M);
        else brick(B, h, M);
      });
    });
    let quadP: Piece | null = null, avP: Piece | null = null;
    if (s.lawns.length || s.paths.length || s.hedges.length) quadP = add('quad', [...s.lawns.flat(), ...s.paths.flat(), ...s.hedges.flat()], (B) => quad(B, s, this.matsOf(si)));
    if (s.avenue) {
      const av = s.avenue;
      avP = add('avenue', av.pts, (B) => avenue(B, av, this.matsOf(si)));
    }
    if (s.valley) {
      const v = s.valley, [ax, az] = v.a, [ux, uz] = v.u;
      const e = [ax + ux * (v.len + v.land), az + uz * (v.len + v.land)];
      add('valley', [ax - 40, az - 40, ax + 40, az + 40, e[0] - 40, e[1] - 40, e[0] + 40, e[1] + 40], (B) => valley(B, v, this.matsOf(si)));
    }
    if (s.sail) {
      const sl = s.sail;
      add('sail', [sl.x - 4, sl.z - 4, sl.x + 4, sl.z + 4], (B) => {
        B.cast = true;
        sail(B, sl, this.matsOf(si));
      });
    }
    for (const st of s.stones) add('stone', [st.x - 2, st.z - 2, st.x + 2, st.z + 2], (B) => nameStone(B, st, this.matsOf(si)));
    // trees: with the quad near it, else the avenue
    for (const [m, x, z, sc] of s.trees) {
      const near = [quadP, avP].filter((p): p is Piece => !!p).sort((a, b) => Math.hypot(a.x - x, a.z - z) - a.r - (Math.hypot(b.x - x, b.z - z) - b.r))[0];
      const it: ModelInst = { m, x, y: 0, z, yaw: ((x * 7.3 + z * 3.1) % 6.28) as number, sx: sc, sy: sc, sz: sc };
      (near ?? this.pieces[this.pieces.length - 1]).trees.push(it);
    }
    // the valley's gardens: a few trees in tubs along the walks
    if (s.valley) {
      const v = s.valley, [ax, az] = v.a, [ux, uz] = v.u, vx = -uz, vz = ux;
      const p = this.pieces.find((q) => q.site === s && q.kind === 'valley')!;
      for (const side of [-1, 1]) {
        const bMid = side < 0 ? (-v.vw - v.vin) / 2 : (v.ve + v.vin) / 2;
        for (let a = v.ramp + 10; a < v.len - 4; a += 18) {
          for (const o of [-4.5, 4.5]) {
            const b = bMid + o;
            p.trees.push({ m: 9, x: ax + ux * a + vx * b, y: v.h, z: az + uz * a + vz * b, yaw: a, sx: 0.45, sy: 0.45, sz: 0.45 });
          }
        }
      }
    }
  }

  private matsOf(si: number) {
    return (this.mats[si] ??= new SiteMats(((si + 1) * 2654435761) >>> 0 || 1));
  }

  update(dt: number, px: number, pz: number, night = 0) {
    this.t += dt;
    if (Math.abs(night - this.night) > 0.01) {
      this.night = night;
      for (const m of this.mats) if (m) for (const l of m.lit) l.emissiveIntensity = night * 1.25;
    }
    if (this.t < this.wait) return;
    this.wait = this.t + 0.4;
    for (const p of this.pieces) if (p.group && Math.hypot(p.x - px, p.z - pz) - p.r > DROP) this.drop(p);
    let best: Piece | null = null, bd = BUILD;
    for (const p of this.pieces) {
      if (p.group) continue;
      const dd = Math.hypot(p.x - px, p.z - pz) - p.r;
      if (dd < bd) (bd = dd), (best = p);
    }
    if (best) this.build(best);
  }

  private drop(p: Piece) {
    if (!p.group) return;
    this.d.scene.remove(p.group);
    p.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    p.group = null;
    if (p.trees.length) this.d.models.remove(p.key);
    // the site's textures go with its last piece
    if (!this.pieces.some((q) => q.si === p.si && q.group)) {
      this.mats[p.si]?.dispose();
      this.mats[p.si] = null;
    }
  }

  /** Build one piece now. */
  build(p: Piece) {
    const t0 = performance.now();
    const B = new Builder();
    p.make(B);
    const { g, tris } = B.finish(p.key);
    p.group = g;
    p.tris = tris;
    if (this.night >= 0) for (const l of this.mats[p.si]?.lit ?? []) l.emissiveIntensity = this.night * 1.25;
    if (this.d.compile) {
      this.d.compile(g).catch(() => undefined).then(() => {
        if (p.group === g) this.d.scene.add(g);
      });
    } else this.d.scene.add(g);
    if (p.trees.length) this.d.models.set(p.key, p.trees);
    this.built++;
    p.ms = this.lastMs = performance.now() - t0;
  }

  /** Build everything within `r` of (x, z) now (debug, screenshots). */
  buildNear(x: number, z: number, r = BUILD) {
    let n = 0;
    for (const p of this.pieces) if (!p.group && Math.hypot(p.x - x, p.z - z) - p.r < r) this.build(p), n++;
    return n;
  }

  stats() {
    const on = this.pieces.filter((p) => p.group);
    return { sites: this.sites.length, pieces: this.pieces.length, built: on.length, tris: on.reduce((s, p) => s + p.tris, 0), lastMs: +this.lastMs.toFixed(1), setMs: +this.setMs.toFixed(1), restyledChunks: this.restyled, surfaces: this.surf.length };
  }

  /** Pieces nearest (x, z): kind, site, centre, built, triangles, build ms. */
  list(x = 0, z = 0, n = 12) {
    return this.pieces
      .map((p) => ({ key: p.key, kind: p.kind, site: p.site.id, x: Math.round(p.x), z: Math.round(p.z), d: Math.round(Math.hypot(p.x - x, p.z - z)), built: !!p.group, tris: p.tris, ms: +p.ms.toFixed(1) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, n);
  }
}
