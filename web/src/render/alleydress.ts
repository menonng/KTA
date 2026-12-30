// What photographs of back alleys (서교동, 연남동) show and the boxes of alleyprops.ts did not:
// modelled props (outdoor units, jerrycans on the kerb line, crates, kegs, refuse, meters, plants,
// bicycles; CC BY models, web/public/data/credits.json) and the layers on the walls and the ground
// (ducts with their grease, conduits, stained feet, patched render, tiled dados, steel back doors,
// notices, wires; concrete aprons, patches, covers, litter, weeds).
//
// alleyprops.ts calls `wall()` for each wall along an alley while it works out a 48 m cell. What
// stands where comes from hashes of the place, so the same alley always looks the same. The
// models are instanced (two levels each); the rest is one mesh a cell for the opaque things and
// one each for the marks on walls and on the ground, all from one painted sheet
// (tools/asset-pipeline/alley/paint.py; places in alleysheet.json).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ktx2Loader } from './ktx2';
import { SURFACE } from './surface';
import { snowTop } from './topsnow';
import { levelInstance, padOf, PAD_ON, terrainT } from './terrain';
import { walls, look, kHs, homeWin, type Bld, type Look, type Wall } from './kit/facade';
import { kHsAt } from './kit/place';
import { groundClass, groundClear } from './groundfloor';
import { storeyY } from './storey';
import type { KitProp } from './kit/alley';
import { CAR_HALF } from './traffic';
import SHEET from './alleysheet.json';

type Reg = keyof typeof SHEET;
type V3 = [number, number, number];
type C3 = readonly [number, number, number];

/** The models: names as in tools/asset-pipeline/alley/alley.json. r: half width kept clear and solid (0: not solid), far: metres seen. */
const MODELS = {
  acwall: { r: 0, far: 95 }, can: { r: 0.17, far: 60 }, crate: { r: 0.2, far: 70 }, keg: { r: 0.2, far: 60 }, chair: { r: 0.28, far: 55 },
  baga: { r: 0.22, far: 60 }, bagb: { r: 0.25, far: 60 }, bin: { r: 0.34, far: 80 }, cone: { r: 0.2, far: 70 }, boxes: { r: 0.5, far: 80 },
  lpg: { r: 0.23, far: 75 }, bucket: { r: 0, far: 40 }, dish: { r: 0, far: 80 }, dracena: { r: 0.18, far: 65 },
  shrub: { r: 0.3, far: 65 }, flowers: { r: 0.3, far: 55 }, truck: { r: 0.25, far: 60 }, ladder: { r: 0.2, far: 60 }, kick: { r: 0.2, far: 60 },
  ext: { r: 0, far: 35 }, bike: { r: 0.3, far: 70 }, metera: { r: 0, far: 45 }, meterb: { r: 0, far: 45 }, meterc: { r: 0, far: 45 }, meterd: { r: 0, far: 45 }, gas: { r: 0, far: 45 },
} as const;
export type ModelName = keyof typeof MODELS;
/** model, x, z, yaw, scale, height off the ground (stacks: 0.302 a crate), colour index */
export type Thing = readonly [ModelName, number, number, number, number?, number?, number?];
const NAMES = Object.keys(MODELS) as ModelName[];
const IX = Object.fromEntries(NAMES.map((n, i) => [n, i])) as Record<ModelName, number>;
/** Metres within which the full model is drawn. */
const NEAR = 15;
/** Record: x y z yaw scale r g b lean(z turn) hw(level across this half width, 0: none) */
const REC = 10;

/** What one 48 m cell holds. */
export interface Dress {
  recs: number[][];
  solid: Geo;
  wall: Geo;
  ground: Geo;
  /** what shines after dark: bulbs and lamp glasses (colour: the light's) */
  bulb: Geo;
  /** back-door lamps, as alleyprops.ts setLamps takes them (x y z yaw parts state) */
  lamps: number[];
  meshes?: THREE.Mesh[];
}
export const newDress = (): Dress => ({ recs: NAMES.map(() => []), solid: new Geo(), wall: new Geo(), ground: new Geo(), bulb: new Geo(), lamps: [] });

/** What the walls need of the cell's own work (alleyprops.ts build). */
export interface Ctx {
  groundY: (x: number, z: number) => number;
  /** clear of the traffic, of things placed before and of the core's own, for a circle */
  room: (x: number, z: number, r: number) => boolean;
  /** taken from now on, and solid (height 0: only taken) */
  solid: (x: number, z: number, yaw: number, hw: number, hd: number, h: number) => void;
  hash: (x: number, z: number, salt: number) => number;
  /** metres from the wall to the carriageway */
  gap: number;
  /** half width of the alley */
  half: number;
  winter: boolean;
  /** cones may stand in this cell: one, in every other cell */
  cone: { left: number };
  /** a car against the wall (render/cars.ts type; its nose along yaw) */
  car: (x: number, z: number, yaw: number, t: number) => void;
}

/**
 * The far form of a leafy model: whole leaves (connected pieces) dropped, the rest made larger, so
 * the plant keeps its outline. (Edge collapse does nothing for loose leaves: the far shrub had
 * more triangles than the near one.)
 */
function thin(g: THREE.BufferGeometry, keep: number, grow: number) {
  const ix = g.index!, n = g.getAttribute('position').count, up = new Int32Array(n).map((_, i) => i);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let k = 0; k < ix.count; k += 3) {
    const a = root(ix.getX(k));
    up[root(ix.getX(k + 1))] = a;
    up[root(ix.getX(k + 2))] = root(a);
  }
  const mid = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < n; i++) {
    const r = root(i), m = mid.get(r) ?? [0, 0, 0, 0];
    m[0] += p.getX(i), m[1] += p.getY(i), m[2] += p.getZ(i), m[3]++;
    mid.set(r, m);
  }
  // (few large pieces, a pot and its stem, stay whole)
  const small = (r: number) => mid.get(r)![3] < n * 0.02;
  const gone = (r: number) => small(r) && (Math.imul(r + 1, 0x9e3779b1) >>> 0) / 4294967296 > keep;
  const out: number[] = [];
  for (let k = 0; k < ix.count; k += 3) if (!gone(root(ix.getX(k)))) out.push(ix.getX(k), ix.getX(k + 1), ix.getX(k + 2));
  for (let i = 0; i < n; i++) {
    const r = root(i), m = mid.get(r)!;
    if (small(r)) p.setXYZ(i, m[0] / m[3] + (p.getX(i) - m[0] / m[3]) * grow, m[1] / m[3] + (p.getY(i) - m[1] / m[3]) * grow, m[2] / m[3] + (p.getZ(i) - m[2] / m[3]) * grow);
  }
  g.setIndex(out);
}

const N = 2048;
/** Triangles from the sheet. */
class Geo {
  private p = new Float32Array(0);
  private n = new Int8Array(0);
  private t = new Uint16Array(0);
  private c = new Uint8Array(0);
  private pad = new Float32Array(0);
  /** quads so far */
  q = 0;
  /** the pad the vertices from now on stand on (null: they bend with the land) */
  on: number | null = null;
  private grow() {
    const m = Math.max(64, this.p.length / 6);
    const up = <T extends Float32Array | Int8Array | Uint16Array | Uint8Array>(a: T, k: number): T => {
      const b = new (a.constructor as new (n: number) => T)(m * 4 * k);
      b.set(a);
      return b;
    };
    this.p = up(this.p, 3);
    this.n = up(this.n, 3);
    this.t = up(this.t, 2);
    this.c = up(this.c, 3);
    this.pad = up(this.pad, 2);
  }
  private vert(o: number, p: V3, n: V3, u: number, v: number, c: C3) {
    for (let k = 0; k < 3; k++) {
      this.p[o * 3 + k] = p[k];
      this.n[o * 3 + k] = Math.round(n[k] * 127);
      this.c[o * 3 + k] = Math.round(Math.min(1, c[k]) * 255);
    }
    this.t[o * 2] = Math.round(u * 65535);
    this.t[o * 2 + 1] = Math.round(v * 65535);
    this.pad[o * 2] = this.on ?? 0;
    this.pad[o * 2 + 1] = this.on === null ? 0 : PAD_ON;
  }
  /** Corners from the lower left round, a normal and the picture's part (u0 v0 at its upper left). */
  quad(a: V3, b: V3, c: V3, d: V3, nn: V3, uv: readonly [number, number, number, number], col: C3, na = nn, nb = nn) {
    if (this.q * 12 >= this.p.length) this.grow();
    const o = this.q++ * 4;
    this.vert(o, a, na, uv[0], uv[3], col);
    this.vert(o + 1, b, nb, uv[2], uv[3], col);
    this.vert(o + 2, c, nb, uv[2], uv[1], col);
    this.vert(o + 3, d, na, uv[0], uv[1], col);
  }
  build(): THREE.BufferGeometry | null {
    if (!this.q) return null;
    const g = new THREE.BufferGeometry(), v = this.q * 4;
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, v * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.n.slice(0, v * 3), 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.t.slice(0, v * 2), 2, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, v * 3), 3, true));
    g.setAttribute('ktaPad', new THREE.BufferAttribute(this.pad.slice(0, v * 2), 2));
    const ix = v > 65535 ? new Uint32Array(this.q * 6) : new Uint16Array(this.q * 6);
    for (let k = 0, o = 0; k < ix.length; k += 6, o += 4) {
      ix[k] = ix[k + 3] = o;
      ix[k + 1] = o + 1;
      ix[k + 2] = ix[k + 4] = o + 2;
      ix[k + 5] = o + 3;
    }
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    g.computeBoundingSphere();
    this.p = this.pad = new Float32Array(0);
    this.n = new Int8Array(0);
    this.t = new Uint16Array(0);
    this.c = new Uint8Array(0);
    return g;
  }
}

/** Part [fx0..fx1] x [fy0..fy1] of a picture on the sheet, a texel in from its edge. */
function uvOf(r: Reg, fx0 = 0, fy0 = 0, fx1 = 1, fy1 = 1): [number, number, number, number] {
  const [x, y, w, h] = SHEET[r];
  return [(x + 1 + fx0 * (w - 2)) / N, (y + 1 + fy0 * (h - 2)) / N, (x + 1 + fx1 * (w - 2)) / N, (y + 1 + fy1 * (h - 2)) / N];
}

const W1: C3 = [1, 1, 1];
const GREY = (k: number): C3 => [k, k, k];

/**
 * A place on a wall: x to the right as one faces it, y up from the street, z out of it.
 * `Frame.p` gives the world point.
 */
class Frame {
  readonly rx: number;
  readonly rz: number;
  readonly yaw: number;
  constructor(readonly x: number, readonly y: number, readonly z: number, readonly nx: number, readonly nz: number) {
    this.rx = nz;
    this.rz = -nx;
    this.yaw = Math.atan2(nx, nz);
  }
  p(x: number, y: number, z: number): V3 {
    return [this.x + this.rx * x + this.nx * z, this.y + y, this.z + this.rz * x + this.nz * z];
  }
  d(x: number, y: number, z: number): V3 {
    return [this.rx * x + this.nx * z, y, this.rz * x + this.nz * z];
  }
}

/** A picture flat on the wall, its middle at (x, y), z out. */
function face(g: Geo, f: Frame, r: Reg, x: number, y: number, w: number, h: number, z: number, c: C3 = W1, turn = 0, flip = false, uv = uvOf(r)) {
  const cs = Math.cos(turn), sn = Math.sin(turn);
  const q = (a: number, b: number) => f.p(x + a * cs - b * sn, y + a * sn + b * cs, z);
  g.quad(q(-w / 2, -h / 2), q(w / 2, -h / 2), q(w / 2, h / 2), q(-w / 2, h / 2), f.d(0, 0, 1), flip ? [uv[2], uv[1], uv[0], uv[3]] : uv, c);
}

/** A box on the wall from its corner (x0, y0, z0), showing every side but its back. */
function box(g: Geo, f: Frame, r: Reg, x0: number, y0: number, z0: number, w: number, h: number, d: number, c: C3 = W1, sc = 0.6) {
  const u = (a: number, b: number) => uvOf(r, 0, 0, Math.min(1, a / sc), Math.min(1, b / sc));
  const x1 = x0 + w, y1 = y0 + h, z1 = z0 + d;
  g.quad(f.p(x0, y0, z1), f.p(x1, y0, z1), f.p(x1, y1, z1), f.p(x0, y1, z1), f.d(0, 0, 1), u(w, h), c);
  g.quad(f.p(x1, y0, z1), f.p(x1, y0, z0), f.p(x1, y1, z0), f.p(x1, y1, z1), f.d(1, 0, 0), u(d, h), c);
  g.quad(f.p(x0, y0, z0), f.p(x0, y0, z1), f.p(x0, y1, z1), f.p(x0, y1, z0), f.d(-1, 0, 0), u(d, h), c);
  g.quad(f.p(x0, y1, z1), f.p(x1, y1, z1), f.p(x1, y1, z0), f.p(x0, y1, z0), [0, 1, 0], u(w, d), c);
  g.quad(f.p(x0, y0, z0), f.p(x1, y0, z0), f.p(x1, y0, z1), f.p(x0, y0, z1), [0, -1, 0], u(w, d), c);
}

/** A round pipe through points in the frame, mitred at the bends. */
function tube(g: Geo, f: Frame, r: Reg, pts: V3[], rad: number, sides: number, c: C3 = W1, tile = 0.55) {
  const n = pts.length;
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const nrm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // rings: at each point, square to the mean of the two directions
  const ring: V3[][] = [], dir: V3[][] = [];
  let e: V3 = [0, 0, 1];
  for (let i = 0; i < n; i++) {
    const a = nrm(sub(pts[Math.min(i + 1, n - 1)], pts[Math.min(i, n - 2)])), b = nrm(sub(pts[Math.max(i, 1)], pts[Math.max(i - 1, 0)]));
    const t = nrm([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
    if (Math.abs(t[0] * e[0] + t[1] * e[1] + t[2] * e[2]) > 0.9) e = Math.abs(t[1]) > 0.7 ? [1, 0, 0] : [0, 1, 0];
    const s = nrm(cross(t, e)), q = cross(s, t);
    e = q;
    const k = 1 / Math.max(0.6, a[0] * t[0] + a[1] * t[1] + a[2] * t[2]);
    const R: V3[] = [], D: V3[] = [];
    for (let j = 0; j <= sides; j++) {
      const w = (j / sides) * Math.PI * 2, cs = Math.cos(w), sn = Math.sin(w);
      const d: V3 = [s[0] * cs + q[0] * sn, s[1] * cs + q[1] * sn, s[2] * cs + q[2] * sn];
      D.push(d);
      R.push([pts[i][0] + d[0] * rad * k, pts[i][1] + d[1] * rad * k, pts[i][2] + d[2] * rad * k]);
    }
    ring.push(R);
    dir.push(D);
  }
  for (let i = 0; i + 1 < n; i++) {
    const L = Math.hypot(...sub(pts[i + 1], pts[i]));
    const m = Math.max(1, Math.round(L / tile));
    for (let k = 0; k < m; k++) {
      const a = k / m, b = (k + 1) / m;
      const l = (A: V3, B: V3, t: number): V3 => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
      for (let j = 0; j < sides; j++) {
        const uv = uvOf(r, j / sides, 0, (j + 1) / sides, Math.min(1, L / m / tile));
        const q = (A: V3, B: V3, t: number) => f.p(...l(A, B, t));
        const na = f.d(...dir[i][j + 1]), nb = f.d(...dir[i][j]);
        // (the corners go from ring j + 1 to j: outward, with the picture's v along the pipe)
        g.quad(q(ring[i][j + 1], ring[i + 1][j + 1], a), q(ring[i][j], ring[i + 1][j], a), q(ring[i][j], ring[i + 1][j], b), q(ring[i][j + 1], ring[i + 1][j + 1], b), na, [uv[2], uv[1], uv[0], uv[3]], c, na, nb);
      }
    }
  }
}

/** A small glass bulb. */
function bulb(g: Geo, f: Frame, x: number, y: number, z: number, r: number, c: C3) {
  const uv = uvOf('lens', 0.4, 0.4, 0.6, 0.6), pr: [number, number][] = [[1.15, 0.4], [0, 1], [-1, 0.15]];
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 5; j++) {
      const a = (j / 5) * Math.PI * 2, b = ((j + 1) / 5) * Math.PI * 2;
      const q = (k: number, t: number) => f.p(x + Math.cos(t) * pr[k][1] * r, y + pr[k][0] * r, z + Math.sin(t) * pr[k][1] * r);
      g.quad(q(i + 1, b), q(i + 1, a), q(i, a), q(i, b), f.d(Math.cos(a), 0, Math.sin(a)), uv, c);
    }
}

/** Paint colours of doors, crates, chairs seen in the photographs. */
const DOORS: C3[] = [[0.52, 0.55, 0.56], [0.3, 0.25, 0.22], [0.24, 0.36, 0.33], [0.62, 0.58, 0.5], [0.34, 0.4, 0.47], [0.48, 0.2, 0.16]];
const CRATES: C3[] = [[0.07, 0.13, 0.42], [0.06, 0.13, 0.4], [0.03, 0.24, 0.17], [0.55, 0.1, 0.05], [0.6, 0.42, 0.06], [0.2, 0.09, 0.05], [0.06, 0.16, 0.45]];
const CHAIRS: C3[] = [[0.06, 0.14, 0.4], [0.5, 0.07, 0.05], [0.78, 0.78, 0.74], [0.05, 0.25, 0.16]];
const BAGS: C3[] = [[0.95, 0.94, 0.92], [0.92, 0.9, 0.88], [0.88, 0.74, 0.72], [0.09, 0.09, 0.1], [0.62, 0.72, 0.78]];

export class AlleyDress {
  readonly group = new THREE.Group();
  private geo: THREE.BufferGeometry[][] = [];
  private inst: (THREE.InstancedMesh | null)[][] = NAMES.map(() => [null, null]);
  private pages: THREE.MeshStandardMaterial[] = [];
  private page: number[] = [];
  private solidMat!: THREE.MeshStandardMaterial;
  private wallMat!: THREE.MeshStandardMaterial;
  private groundMat!: THREE.MeshStandardMaterial;
  private bulbMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  private shown: Dress[] = [];
  private at: [number, number] = [Infinity, Infinity];
  private turn = 0;
  private stale = new Set<number>();
  private recs: Float32Array[] = NAMES.map(() => new Float32Array(0));
  stats = { bytes: 0, texBytes: 0, props: 0, tris: 0, maxCullMs: 0, meshMs: 0, scenes: {} as Record<string, number> };

  private constructor(private shadows: boolean) {
    this.group.name = 'surface:alley-dress';
    this.group.matrixAutoUpdate = false;
  }

  static async load(renderer: THREE.WebGLRenderer, scene: THREE.Scene, shadows: boolean, compile?: (o: THREE.Object3D) => Promise<unknown> | void): Promise<AlleyDress> {
    const a = new AlleyDress(shadows);
    const ktx = ktx2Loader(renderer);
    const tex = async (n: string, srgb = false) => {
      const t = await ktx.loadAsync(`textures/alley/${n}.ktx2`);
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = 8;
      const mm = (t as THREE.CompressedTexture).mipmaps as unknown as { data: Uint8Array }[] | undefined;
      if (mm) a.stats.texBytes += mm.reduce((s, m) => s + (m.data?.byteLength ?? 0), 0);
      t.onUpdate = () => { if (mm) for (const m of mm) m.data = new Uint8Array(0); };
      return t;
    };
    const set = async (n: string, more: THREE.MeshStandardMaterialParameters) => {
      const [c, nn, o] = await Promise.all([tex(`${n}_a`, true), tex(`${n}_n`), tex(`${n}_o`)]);
      return new THREE.MeshStandardMaterial({ map: c, normalMap: nn, roughnessMap: o, metalnessMap: o, aoMap: o, roughness: 1, metalness: 1, ...more });
    };
    const [gltf, p0, p1, p2, sheet] = await Promise.all([
      new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/alley.glb'),
      set('props0', {}), set('props1', {}), set('props2', {}),
      set('sheet', { vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide }),
    ]);
    a.pages = [p0, p1, p2];
    a.solidMat = sheet;
    for (const m of a.pages) snowTop(m);
    snowTop(sheet);
    // the marks: the same maps, blended; those on the ground go under the snow
    const marks = (ground: boolean) => {
      const m = sheet.clone();
      m.alphaTest = 0;
      m.transparent = true;
      m.depthWrite = false;
      m.side = THREE.FrontSide;
      m.polygonOffset = true;
      m.polygonOffsetFactor = -2;
      m.polygonOffsetUnits = -4;
      m.onBeforeCompile = (s) => {
        s.uniforms.uSnowK = ground ? SURFACE.uSnow : { value: 0 };
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uSnowK;')
          .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= 1.0 - min(uSnowK * 2.5, 1.0);');
      };
      m.customProgramCacheKey = () => 'alley-marks';
      return m;
    };
    a.wallMat = marks(false);
    a.groundMat = marks(true);
    for (const n of NAMES) a.geo.push([]);
    gltf.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      // (GLTFLoader drops the points of a node's name: "crate.0.1" is "crate01")
      const m = /^([a-z]+)\.?(\d)\.?(\d)$/.exec(mesh.name);
      if (!m) return;
      const i = IX[m[1] as ModelName];
      if (i === undefined) return;
      const g = mesh.geometry, src = g.getAttribute('position'), k = mesh.scale.x || 1;
      const pos = new Float32Array(src.count * 3);
      for (let v = 0; v < src.count; v++) (pos[v * 3] = src.getX(v) * k), (pos[v * 3 + 1] = src.getY(v) * k), (pos[v * 3 + 2] = src.getZ(v) * k);
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      if (+m[2] === 1 && (m[1] === 'shrub' || m[1] === 'dracena')) thin(g, m[1] === 'shrub' ? 0.1 : 0.3, m[1] === 'shrub' ? 2.6 : 1.7);
      g.computeBoundingSphere();
      a.geo[i][+m[2]] = g;
      a.page[i] = +m[3];
    });
    // the programs, before anything is shown
    const tmp = new THREE.Group();
    const im = new THREE.InstancedMesh(a.geo[0][0], a.pages[0], 1);
    im.setColorAt(0, new THREE.Color(1, 1, 1));
    im.castShadow = shadows;
    im.receiveShadow = true;
    const q = new Geo();
    q.on = 0;
    q.quad([0, -50, 0], [1, -50, 0], [1, -49, 0], [0, -49, 0], [0, 0, 1], uvOf('zinc'), W1);
    const qg = q.build()!;
    for (const m of [a.solidMat, a.wallMat, a.groundMat, a.bulbMat]) {
      const x = new THREE.Mesh(qg, m);
      x.receiveShadow = true;
      tmp.add(x);
    }
    tmp.add(im);
    for (const o of tmp.children) await compile?.(o);
    im.dispose();
    a.group.updateMatrix();
    scene.add(a.group);
    return a;
  }

  private note(k: string) {
    this.stats.scenes[k] = (this.stats.scenes[k] ?? 0) + 1;
  }

  /** One wall along an alley: everything on it, at its foot and on the ground before it. */
  *wall(out: Dress, b: Bld, w: Wall, lk: Look, c: Ctx): Generator<void, void, void> {
    const { hash } = c;
    const s = b.seed;
    const cls = groundClass(b.gf, w.i, w.shop);
    const eatery = w.shop || b.kind > 1 || b.shop.some((v) => v === 1);
    const old = kHs(s, 901) < 0.7; // the rest are new or well kept: fewer marks, no patches
    const pad = padOf(b.pts);
    const pt = (u: number): [number, number] => {
      const t = (u - w.u0) / Math.max(w.u1 - w.u0, 1e-4);
      return [w.ax + (w.bx - w.ax) * t, w.az + (w.bz - w.az) * t];
    };
    /** The wall's frame at u, its y at the street there, kept level with the building. */
    const frame = (u: number) => {
      const [x, z] = pt(u);
      const gx = x + w.nx * 0.35, gz = z + w.nz * 0.35;
      return new Frame(x, c.groundY(gx, gz) + terrainT(gx, gz) - pad, z, w.nx, w.nz);
    };
    out.solid.on = out.wall.on = out.bulb.on = pad;
    out.ground.on = null;
    const blank = (u: number, r: number) => u - r > w.u0 + 0.1 && u + r < w.u1 - 0.1 && !w.shop && groundClear(b, lk, w, u, r);
    /** A model hung on the wall at (u, y). */
    const hang = (n: ModelName, u: number, y: number, z = 0, sc = 1, col: C3 = W1, hw = 0.3) => {
      const [x, zz] = pt(u);
      const px = x + w.nx * (z + 0.005), pz = zz + w.nz * (z + 0.005);
      const gx = x + w.nx * 0.35, gz = zz + w.nz * 0.35;
      out.recs[IX[n]].push(px, c.groundY(gx, gz) + terrainT(gx, gz) - terrainT(px, pz) + y, pz, Math.atan2(w.nx, w.nz), sc, ...col, 0, hw);
    };
    /** A model on the ground, its middle `d` out from the wall. Returns whether there was room. */
    const stand = (n: ModelName, u: number, d: number, yaw = 0, sc = 1, col: C3 = W1, h = 0.6, lift = 0, lean = 0) => {
      const [x0, z0] = pt(u);
      const x = x0 + w.nx * d, z = z0 + w.nz * d;
      const r = MODELS[n].r * sc;
      if (!lift && r > 0) {
        if (u - r < w.u0 || u + r > w.u1 || !c.room(x, z, r)) return false;
        c.solid(x, z, Math.atan2(w.nx, w.nz) + yaw, r, r, h);
      }
      out.recs[IX[n]].push(x, c.groundY(x, z) + lift, z, Math.atan2(w.nx, w.nz) + yaw, sc, ...col, lean, 0);
      return true;
    };
    const H = (u: number, salt: number) => { const [x, z] = pt(u); return hash(x, z, salt); };
    const jit = (u: number, salt: number, a: number) => (H(u, salt) - 0.5) * 2 * a;
    /** A picture on the ground: middle `d` out from the wall, `w` along it, `h` across. */
    const lay = (r: Reg, u: number, d: number, ww: number, hh: number, col: C3 = W1, turn = 0, up = 0.012, uv = uvOf(r)) => {
      const [x0, z0] = pt(u);
      const x = x0 + w.nx * d, z = z0 + w.nz * d;
      const cs = Math.cos(turn), sn = Math.sin(turn);
      const q = (a: number, e: number): V3 => {
        const al = a * cs - e * sn, o = a * sn + e * cs;
        const px = x + w.nz * al + w.nx * o, pz = z - w.nx * al + w.nz * o;
        return [px, c.groundY(px, pz) + up, pz];
      };
      const P = [q(-ww / 2, hh / 2), q(ww / 2, hh / 2), q(ww / 2, -hh / 2), q(-ww / 2, -hh / 2)];
      // not over a step (a kerb): the four corners within 3 cm of the middle's height
      const y = c.groundY(x, z) + up;
      if (P.some((v) => Math.abs(v[1] - y) > 0.03)) return false;
      out.ground.quad(P[0], P[1], P[2], P[3], [0, 1, 0], uv, col);
      return true;
    };
    const len = w.u1 - w.u0;
    const strip = c.gap; // metres of ground between the wall and the carriageway

    // ---- the ground before the wall: a poured apron to the road's edge on many lots, broken up
    const apron = strip > 0.7 && strip < 5 && kHs(s, 903) < 0.45;
    if (apron) {
      // (old, dirty concrete, a strip by the wall: the lane's asphalt has the rest)
      const d = Math.min(strip - 0.1, 0.7 + 0.8 * kHs(s, 904)), k = 0.26 + 0.14 * kHs(s, 905);
      const n = Math.max(1, Math.round(len / 2.2)), L = len / n;
      for (let i = 0; i < n; i++) {
        const u = w.u0 + (i + 0.5) * L;
        const one = H(u, 907) < 0.5;
        const m = k * (0.94 + 0.12 * H(u, 909));
        // (the picture's own inside: slabs cast side by side, their joint left dark)
        const f0 = 0.14 + 0.05 * H(u, 911);
        // (deep strips in two pours)
        const rows = d > 2.4 ? 2 : 1;
        for (let r = 0; r < rows; r++) lay(one !== (r > 0) ? 'conc0' : 'conc1', u, ((r + 0.5) * d) / rows + 0.02, L - 0.02, d / rows - 0.02, [m, m, m * 0.98], H(u, 913) < 0.5 ? 0 : Math.PI, 0.008, uvOf(one !== (r > 0) ? 'conc0' : 'conc1', f0, f0, 1 - f0, 1 - f0));
        if (H(u, 915) < 0.7) lay(H(u, 916) < 0.5 ? 'crack0' : 'crack1', u + jit(u, 917, 0.4), d / 2, 0.85, Math.min(d - 0.1, 2.1), W1, H(u, 918) < 0.5 ? 0 : Math.PI, 0.013);
      }
      this.note('apron');
    }
    for (let u = w.u0 + 0.8 + H(w.u0, 921) * 1.6; u < w.u1 - 0.6; u += 1.7 + 2.2 * H(u, 923)) {
      const q = H(u, 925), e = Math.max(0.35, Math.min(strip, 2.4));
      if (q < 0.2) lay('wet', u, 0.45 + e * 0.35, 1.7, 1.0, W1, jit(u, 926, 0.5), 0.014);
      else if (q < 0.34) lay('mud', u, 0.5, 1.6, 0.9, W1, jit(u, 926, 0.4), 0.014);
      else if (q < 0.46) lay('oil', u, strip + 0.7, 0.8, 0.8, W1, q * 60, 0.014);
      else if (q < 0.54 && !apron) lay('conc1', u, Math.max(0.55, strip * 0.5), 1.1, 0.9, GREY(0.9), jit(u, 926, 0.1), 0.01);
      if (H(u, 927) < (eatery ? 0.6 : 0.34)) lay(H(u, 928) < 0.5 ? 'litter0' : 'litter1', u, 0.42, 1.5, 0.75, W1, Math.PI, 0.016);
      if (H(u, 929) < 0.13 && strip > 0.5) lay('cover', u + 0.4, Math.min(strip, 1.6) * 0.55, 0.42, 0.42, W1, 0, 0.018);
      // a trench cut across the lane for a pipe
      if (H(u, 931) < 0.07 && c.half > 1.4) {
        const n = 3, L = (c.half * 2 - 0.5) / n;
        for (let i = 0; i < n; i++) lay('trench', u, strip + 0.25 + (i + 0.5) * L, L, 0.62, GREY(0.92 + 0.1 * H(u, 933)), Math.PI / 2, 0.011);
      }
    }
    // a grating across the lane, as where the water of a side runs over it
    if (hash(w.ax, w.az, 1131) < 0.12 && c.half > 1.4 && len > 5) {
      const u = w.u0 + len * (0.3 + 0.4 * hash(w.ax, w.az, 1133)), n = Math.ceil((c.half * 2) / 0.62), L = (c.half * 2) / n;
      for (let i = 0; i < n; i++) lay('grate', u, strip + (i + 0.5) * L, L - 0.01, 0.3, GREY(0.62), Math.PI / 2, 0.02);
      this.note('grating');
    }
    yield;
    this.cars(w, c, strip, pt, H);
    yield;
    // weeds in the joint at the wall's foot and along the kerb
    for (let u = w.u0 + H(w.u1, 935) * 2; u < w.u1 - 0.3; u += 0.8 + 3.4 * H(u, 937)) {
      if (w.shop || !old) break;
      const f = frame(u), k = 0.6 + 0.7 * H(u, 938);
      const r: Reg = c.winter ? 'weed1' : H(u, 939) < 0.4 ? 'weed0' : H(u, 939) < 0.6 ? 'weed1' : 'weed2';
      const ww = (r === 'weed2' ? 0.36 : 0.24) * k, hh = (r === 'weed2' ? 0.17 : 0.24) * k;
      const col: C3 = c.winter ? [0.9, 0.78, 0.6] : [0.85, 0.9, 0.8];
      face(out.solid, f, r, 0, hh / 2 - 0.01, ww, hh, 0.045, col, 0, H(u, 940) < 0.5);
      const t = new Frame(f.x + w.nx * 0.05, f.y, f.z + w.nz * 0.05, w.nx * 0.5 + w.nz * 0.87, w.nz * 0.5 - w.nx * 0.87);
      face(out.solid, t, r, 0, hh / 2 - 0.01, ww * 0.8, hh * 0.9, 0, col);
    }

    yield;
    yield* this.dressWall(out, b, w, lk, cls, old, eatery, frame, blank, H, hang);
    yield;
    yield* this.stage(out, b, w, lk, eatery, old, strip, frame, blank, H, hang, stand, lay, c);
  }

  /** Cars and one-ton trucks pulled up along the wall, wheels off the carriageway. */
  private cars(w: Wall, c: Ctx, strip: number, pt: (u: number) => [number, number], H: (u: number, salt: number) => number) {
    if (strip < 2.15 || w.u1 - w.u0 < 5.4) return;
    for (let u = w.u0 + 2.75 + H(w.u0, 1171) * 2.5; u < w.u1 - 2.7; u += 5.6 + 3 * H(u, 1173)) {
      if (H(u, 1175) > (w.shop ? 0.3 : 0.62)) continue;
      const q = H(u, 1177), t = q < 0.34 ? 4 : q < 0.6 ? 0 : q < 0.72 ? 1 : q < 0.84 ? 2 : 8;
      const [hw, hl] = CAR_HALF[t];
      // by the lane before a shop (a way past to its door), else by the wall
      const d = w.shop ? strip - hw - 0.12 : 0.3 + hw + 0.25 * H(u, 1179);
      if (d + hw > strip || (w.shop && d - hw < 0.95) || u + hl > w.u1 || u - hl < w.u0) continue;
      const [x0, z0] = pt(u), x = x0 + w.nx * d, z = z0 + w.nz * d, rx = w.nz, rz = -w.nx;
      let ok = true;
      for (const a of [-1, -0.5, 0, 0.5, 1]) if (!c.room(x + rx * a * (hl - hw), z + rz * a * (hl - hw), hw + 0.1)) ok = false;
      if (!ok) continue;
      const way = H(u, 1181) < 0.5 ? 1 : -1, yaw = Math.atan2(rx * way, rz * way) + (H(u, 1183) - 0.5) * 0.03;
      c.solid(x, z, yaw, hw, hl, 1.5);
      c.car(x, z, yaw, t);
      this.note('car');
    }
  }

  /** The skin of the wall: stained foot, tiled dado, runs, patches, cracks, wires, meters, notices. */
  private *dressWall(out: Dress, b: Bld, w: Wall, lk: Look, cls: number, old: boolean, eatery: boolean, frame: (u: number) => Frame, blank: (u: number, r: number) => boolean, H: (u: number, salt: number) => number, hang: (n: ModelName, u: number, y: number, z?: number, sc?: number, col?: C3, hw?: number) => void): Generator<void, void, void> {
    const s = b.seed, g = out.wall, len = w.u1 - w.u0;
    const top = Math.min(lk.groundH, lk.fH - 0.3);
    /** pieces of `step` metres along the wall, from u0 to u1 */
    const run = (step: number, fn: (u: number, L: number, i: number) => void) => {
      const n = Math.max(1, Math.round(len / step)), L = len / n;
      for (let i = 0; i < n; i++) fn(w.u0 + (i + 0.5) * L, L, i);
    };
    const dado = !w.shop && b.gf.on !== 0 && kHs(s, 941) < (eatery ? 0.3 : 0.14);
    if (dado) {
      const r: Reg = kHs(s, 943) < 0.6 ? 'dado0' : 'dado1', h = 0.95;
      run(1.9, (u, L) => { if (blank(u, L / 2 - 0.15)) face(out.solid, frame(u), r, 0, h / 2, L, h, 0.012); });
    }
    run(3.6, (u, L) => {
      const k = old ? 1 : 0.55, m = 0.85 + 0.3 * H(u, 945);
      const wide = blank(u, L / 2 - 0.2);
      // (across a doorway or a shutter only the lowest part shows: a splash line)
      face(g, frame(u), 'foot0', 0, (wide ? 0.55 : 0.2) * k * 0.5, L, (wide ? 0.55 : 0.2) * k, 0.016, GREY(m), 0, H(u, 946) < 0.5);
    });
    // runs of dirty water under the sills and from the parapet, rust under brackets
    for (let k = Math.ceil(w.u0 / lk.colW); (k + 0.5) * lk.colW < w.u1; k++) {
      if (k % 3 === 2) yield;
      const uc = (k + 0.5) * lk.colW;
      if (uc < w.u0 + 0.6) continue;
      const hw = lk.home ? homeWin(s, lk, cls === 1, k) : null;
      for (let j = 1; j <= 3 && storeyY(lk, j) < lk.fH - 1.5; j++) {
        const q = H(uc, 950 + j);
        if (q > (old ? 0.6 : 0.25) || (lk.home && !hw)) continue;
        const sill = storeyY(lk, j) + (hw ? hw.sill : 0.3 * lk.floorH), hh = 0.7 + 1.1 * q;
        const half = ((hw ? hw.w : lk.winW) * lk.colW) / 2;
        face(g, frame(uc), q < 0.12 ? 'rust0' : q < 0.4 ? 'rain0' : 'rain1', (q * 37 % 1 < 0.5 ? -1 : 1) * half * 0.75, sill - hh / 2 - 0.05, q < 0.12 ? 0.22 : 0.55, hh, 0.008);
      }
      if (!blank(uc, 0.45)) continue;
      const q = H(uc, 957), f = frame(uc);
      if (old && q < 0.24) face(g, f, q < 0.09 ? 'lost' : q < 0.17 ? 'plaster0' : 'plaster1', (q * 91 % 1 - 0.5) * 0.7, 0.6 + (q * 53 % 1) * 1.1, 0.8 + (q * 17 % 1) * 0.7, 0.55 + (q * 29 % 1) * 0.5, 0.01, GREY(0.88 + 0.2 * (q * 71 % 1)), q < 0.12 ? 0 : Math.PI);
      if (old && H(uc, 959) < 0.3) face(g, f, H(uc, 960) < 0.5 ? 'crack0' : 'crack1', 0.3, top - 0.85, 0.6, 1.4, 0.011);
      // paper and paint
      const n = H(uc, 961), y = 1.35 + 0.3 * H(uc, 962), tl = (H(uc, 963) - 0.5) * 0.09;
      if (n < 0.1) face(g, f, 'n_trash', -0.2, y + 0.1, 0.42, 0.55, 0.014, W1, tl);
      else if (n < 0.17) face(g, f, 'n_smoke', 0.1, y + 0.1, 0.34, 0.24, 0.014, W1, tl);
      else if (n < 0.24) face(g, f, 'n_hand', 0, y - 0.1, 0.4, 0.28, 0.014, W1, tl);
      else if (n < 0.33) { face(g, f, 'n_flyer', -0.25, y, 0.21, 0.29, 0.014, W1, tl); face(g, f, 'n_flyer', 0.02, y + 0.05, 0.21, 0.29, 0.015, GREY(0.93), -tl * 2); }
      else if (n < 0.42) face(g, f, n < 0.36 ? 'stick0' : n < 0.39 ? 'stick1' : 'stick2', 0.1, y, 0.62, 0.55, 0.014);
      else if (n < 0.46) face(g, f, 'n_cctv', 0, 2.05, 0.3, 0.13, 0.014);
      // the meter boxes with their conduit
      const e = H(uc, 965);
      if (e < 0.26) {
        const m: ModelName = e < 0.07 ? 'metera' : e < 0.13 ? 'meterb' : e < 0.19 ? 'meterc' : e < 0.23 ? 'meterd' : 'gas';
        const um = uc + 0.62;
        if (blank(um, 0.3)) {
          hang(m, um, m === 'gas' ? 0.95 : 1.45, 0, 1, W1, 0.3);
          const f2 = frame(um);
          if (m !== 'gas') {
            tube(out.solid, f2, 'paint', [[-0.06, 1.7, 0.03], [-0.06, top + 0.1, 0.03]], 0.014, 5, [0.6, 0.6, 0.58]);
            tube(out.solid, f2, 'paint', [[0.05, 1.7, 0.03], [0.05, top - 0.35, 0.03], [0.5, top - 0.35, 0.03]], 0.011, 5, [0.75, 0.74, 0.7]);
          } else face(g, f2, 'gasnote', 0.32, 1.5, 0.16, 0.11, 0.014);
          this.note('meter');
        }
      }
      if (H(uc, 967) < 0.09 && lk.groundH > 2.7) { 
        // a bullet camera on its bracket, hood forward, looking along the wall
        const f = frame(uc - 0.5), way = H(uc, 968) < 0.5 ? -1 : 1, at = (t: number, y: number): V3 => [way * t, y, 0.13 + t * 0.35];
        box(out.solid, f, 'paint', -0.045, 2.61, 0, 0.09, 0.09, 0.025, GREY(0.85));
        tube(out.solid, f, 'paint', [[0, 2.655, 0.02], [0, 2.655, 0.1], at(0.03, 2.7)], 0.012, 5, GREY(0.85));
        tube(out.solid, f, 'paint', [at(-0.05, 2.735), at(0.13, 2.705)], 0.034, 8, GREY(0.92));
        tube(out.solid, f, 'rubber', [at(0.128, 2.705), at(0.136, 2.704)], 0.027, 8);
        tube(out.solid, frame(uc - 0.5), 'rubber', [[0, 2.7, 0.012], [0, top + 0.2, 0.012]], 0.008, 4); }
    }
    // telephone and coaxial wires tacked along under the first floor
    if (!w.shop && kHs(s, 971) < 0.65 && lk.fH > 3.4) {
      const y = top - 0.12 - 0.25 * kHs(s, 973), r: Reg = kHs(s, 975) < 0.6 ? 'wires0' : 'wires1';
      run(r === 'wires0' ? 3.4 : 1.7, (u, L) => face(g, frame(u), r, 0, y, L + 0.01, r === 'wires0' ? 0.36 : 0.34, 0.02));
    }
    // a PVC rain pipe at a bay's edge, with its shoe over the ground
    if (kHs(s, 977) < 0.5 && len > 3) {
      const k = Math.ceil((w.u0 + 0.6) / lk.colW), u = k * lk.colW;
      if (u < w.u1 - 0.4 && blank(u, 0.12)) {
        const f = frame(u), t = lk.fH - 0.15;
        const col: C3 = kHs(s, 979) < 0.6 ? [0.95, 0.94, 0.9] : [0.55, 0.42, 0.34];
        tube(out.solid, f, 'pvc', [[0, t, 0.07], [0, 0.32, 0.07], [0, 0.17, 0.2]], 0.045, 8, col);
        for (let y = 0.9; y < t; y += 1.8) box(out.solid, f, 'zinc', -0.065, y, 0.0, 0.13, 0.03, 0.125, W1);
        face(g, f, 'rain1', 0.12, 0.55, 0.3, 0.9, 0.012);
      }
    }
  }

  /** The things a lot keeps by its wall, one scene every few metres. */
  private *stage(out: Dress, b: Bld, w: Wall, lk: Look, eatery: boolean, old: boolean, strip: number, frame: (u: number) => Frame, blank: (u: number, r: number) => boolean, H: (u: number, salt: number) => number, hang: (n: ModelName, u: number, y: number, z?: number, sc?: number, col?: C3, hw?: number) => void, stand: (n: ModelName, u: number, d: number, yaw?: number, sc?: number, col?: C3, h?: number, lift?: number, lean?: number) => boolean, lay: (r: Reg, u: number, d: number, ww: number, hh: number, col?: C3, turn?: number, up?: number) => boolean, c: Ctx): Generator<void, void, void> {
    const s = b.seed;
    const g = out.solid;
    const top = Math.min(lk.groundH, lk.fH - 0.3);
    const crates = (u: number, d: number, soft = false) => {
      const n = 2 + Math.floor(H(u, 1001) * 5), col = CRATES[Math.floor(H(u, 1003) * CRATES.length)];
      if (!stand('crate', u, d, Math.PI / 2 + (H(u, 1002) - 0.5) * 0.15, 1, col, soft ? 0 : n * 0.3)) return false;
      for (let i = 1; i < n; i++) stand('crate', u, d, Math.PI / 2 + (H(u + i, 1004) - 0.5) * 0.16, 1, i === n - 1 && H(u, 1005) < 0.3 ? CRATES[Math.floor(H(u, 1006) * CRATES.length)] : col, 0, i * 0.302);
      return true;
    };
    const refuse = (u: number) => {
      const n = 3 + Math.floor(H(u, 1011) * 4), main = BAGS[Math.floor(H(u, 1012) * 3)];
      let any = false;
      for (let i = 0; i < n; i++) {
        const du = (i % 3) * 0.5 - 0.5 + (H(u + i, 1013) - 0.5) * 0.18, up = i > 2;
        const col = H(u + i, 1014) < 0.2 ? BAGS[3 + Math.floor(H(u + i, 1015) * 2)] : main;
        any = stand(H(u + i, 1016) < 0.5 ? 'baga' : 'bagb', u + du, up ? 0.34 : 0.32 + H(u + i, 1017) * 0.12, H(u + i, 1018) * 6.3, 0.72 + 0.4 * H(u + i, 1019), col, 0.5, up && any ? 0.34 : 0, up ? 0.25 : 0) || any;
      }
      if (H(u, 1021) < 0.6) stand('boxes', u + 1.25, 0.5, H(u, 1022) < 0.5 ? 0 : Math.PI, 0.66 + 0.2 * H(u, 1023), W1, 0.6);
      if (any) lay('wet', u, 0.6, 1.8, 1.0, W1, 0, 0.015);
      this.note('refuse');
      return any;
    };

    /** A lean-to of sheet metal or panels against the wall: a store, a meter closet, a boiler. */
    const shed = (u: number) => {
      const ww = 1.0 + 0.8 * H(u, 1161), dd = 0.62 + 0.3 * H(u, 1162), hh = 1.75 + 0.4 * H(u, 1163);
      if (strip < dd + 0.35 || hh > top - 0.1 || u - ww / 2 < w.u0 || u + ww / 2 > w.u1) return false;
      const f = frame(u), yaw = Math.atan2(w.nx, w.nz);
      for (const a of [-0.36, 0, 0.36]) { const q = f.p(a * ww, 0, dd / 2); if (!c.room(q[0], q[2], dd / 2)) return false; }
      const m = f.p(0, 0, dd / 2 + 0.02);
      c.solid(m[0], m[2], yaw, ww / 2, dd / 2, hh);
      const t = H(u, 1164), col: C3 = t < 0.3 ? [0.5, 0.56, 0.54] : t < 0.55 ? [0.62, 0.6, 0.55] : t < 0.75 ? [0.3, 0.38, 0.36] : [0.42, 0.33, 0.27];
      const r: Reg = t < 0.75 ? 'zinc' : 'boards';
      box(g, f, r, -ww / 2, -0.05, 0.01, ww, hh + 0.05, dd, col, 0.9);
      // the roof: a sheet with a fall to the lane, over the front and sides
      const e = 0.09, y1 = hh + 0.2, y0 = hh + 0.02, uv = uvOf('zinc');
      g.quad(f.p(-ww / 2 - e, y0, dd + 0.16), f.p(ww / 2 + e, y0, dd + 0.16), f.p(ww / 2 + e, y1, 0.01), f.p(-ww / 2 - e, y1, 0.01), f.d(0, 0.97, 0.2), uv, GREY(0.62));
      g.quad(f.p(-ww / 2 - e, y0 - 0.03, dd + 0.16), f.p(ww / 2 + e, y0 - 0.03, dd + 0.16), f.p(ww / 2 + e, y0, dd + 0.16), f.p(-ww / 2 - e, y0, dd + 0.16), f.d(0, 0, 1), uv, GREY(0.5));
      face(g, f, 'door', -0.05 * ww, hh * 0.47, Math.min(0.74, ww - 0.2), hh * 0.9, dd + 0.02, [col[0] * 0.85, col[1] * 0.85, col[2] * 0.85]);
      face(out.wall, f, 'rust0', ww * 0.3, hh * 0.35, 0.3, hh * 0.65, dd + 0.024);
      face(out.wall, f, H(u, 1165) < 0.5 ? 'stick0' : 'stick2', -ww * 0.05, hh * 0.72, 0.55, 0.45, dd + 0.028);
      // what ends up on such a roof
      if (H(u, 1166) < 0.6) box(g, f, 'boards', -0.3, hh + 0.12, 0.1, 0.6, 0.16, 0.36, [0.55, 0.5, 0.44]);
      this.note('shed');
      return true;
    };
    // ---- the kerb line: jerrycans, crates and cones that keep cars off the frontage
    const guard = H(w.u0, 1031), deep = strip >= 2;
    if (guard < 0.6 && w.u1 - w.u0 > 3) {
      // on the edge of the owner's ground: the gutter line of an alley, the kerb of a deep footway
      const d = strip < 2 ? Math.max(0.55, strip + 0.15) : strip - 0.3;
      const n = Math.min(5, 1 + Math.floor((w.u1 - w.u0) / 2.4));
      const kind = guard < 0.38 ? 0 : 1;
      for (let i = 0; i < n; i++) {
        const u = w.u0 + 0.9 + ((w.u1 - w.u0 - 1.8) * (i + 0.5)) / n + (H(w.u0 + i, 1033) - 0.5) * 0.5;
        const yaw = (H(u, 1035) - 0.5) * 0.9;
        const k = c.cone.left > 0 && H(u, 1037) < 0.3 ? 2 : H(u, 1036) < 0.2 ? 1 - kind : kind;
        if (k === 0) {
          if (!stand('can', u, d, yaw + Math.PI / 2, 1, GREY(0.9 + 0.1 * H(u, 1038)), 0.4)) continue;
          // the owner's lettering on the side to the lane
          if (H(u, 1039) < 0.7) {
            const f = frame(u), q = new Frame(f.x + w.nx * d, f.y, f.z + w.nz * d, w.nx * Math.cos(yaw) + w.nz * Math.sin(yaw), w.nz * Math.cos(yaw) - w.nx * Math.sin(yaw));
            face(out.wall, q, 'canlabel', 0, 0.17, 0.2, 0.17, 0.1235);
          }
        } else if (k === 1) {
          if (stand('crate', u, d, yaw, 1, CRATES[Math.floor(H(u, 1041) * CRATES.length)], 0.5) && H(u, 1042) < 0.6) stand('bucket', u, d, yaw * 5, 1.05, H(u, 1043) < 0.5 ? W1 : [0.6, 0.6, 0.62], 0, 0.3);
        } else if (stand('cone', u, d, yaw * 7, 0.95 + 0.1 * H(u, 1045), W1, 0.7)) c.cone.left--;
      }
      this.note('guard');
    }
    if (w.shop) {
      // before a shop front: things at the piers between the bays, clear of the middles where the
      // doors are, and not solid (a door may open beside one); more at the front's two ends
      for (let k = Math.ceil((w.u0 + 0.2) / lk.colW); k * lk.colW < w.u1 - 0.2; k++) {
        if (k % 2) yield;
        const u = k * lk.colW, q = H(u, 1141);
        if (q < 0.17) crates(u, 0.29, true);
        else if (q < 0.42) { const n = H(u, 1143); for (const d of H(u, 1142) < 0.5 ? [-0.24, 0.24] : [-0.46, 0, 0.46]) stand(n < 0.4 ? 'dracena' : n < 0.7 ? 'shrub' : 'flowers', u + d, 0.3, H(u + d, 1144) * (n < 0.7 ? 6 : 0.2), 0.6 + 0.35 * H(u + d, 1145), GREY(0.88 + 0.12 * H(u + d, 1146)), 0); }
        else if (q < 0.52) stand('boxes', u, 0.42, H(u, 1147) < 0.5 ? 0 : Math.PI, 0.55 + 0.15 * H(u, 1148), W1, 0);
        else if (q < 0.6) stand('chair', u, 0.4, (H(u, 1149) - 0.5) * 0.9, 1, CHAIRS[Math.floor(H(u, 1150) * CHAIRS.length)], 0);
        else if (q < 0.68) stand('acwall', u, 0.3, 0, 0.95, GREY(0.95), 0, 0.37);
        else if (q < 0.76) stand('bucket', u, 0.25, q * 40, 1);
        else if (q < 0.82) stand('keg', u, 0.25, q * 40, 1, GREY(0.9), 0);
      }
      if (H(w.u0, 1057) < 0.3) shed(w.u0 + 0.95);
      else if (eatery && H(w.u0, 1058) < 0.4) { stand('lpg', w.u0 + 0.32, 0.3, 0, 0.96, W1, 1.1); stand('lpg', w.u0 + 0.8, 0.31, 1, 0.96, GREY(0.86), 1.1); }
      else if (H(w.u0, 1051) < 0.6) crates(w.u0 + 0.35, 0.27);
      if (H(w.u1, 1053) < 0.4) stand('bin', w.u1 - 0.45, 0.42, 0, 0.8 + 0.2 * H(w.u1, 1054), H(w.u1, 1055) < 0.5 ? W1 : [0.7, 0.78, 0.72], 0.95);
      else if (H(w.u1, 1056) < 0.65) refuse(w.u1 - 1.0);
      return;
    }
    yield;
    for (let k = Math.ceil(w.u0 / lk.colW); (k + 0.5) * lk.colW < w.u1 - 0.7; k++) {
      if (k % 2) yield;
      const u = (k + 0.5) * lk.colW;
      if (u < w.u0 + 0.8 || !blank(u, 0.55)) continue;
      const q = H(u, 1061), f = frame(u);
      const side = H(u, 1063) < 0.5 ? -1 : 1;
      if (H(u, 1064) < 0.14 && shed(u)) continue;
      if (eatery && q < 0.3) {
        // the kitchen's wall: a zinc duct from the hood up past the eaves, its grease, outdoor units
        // below with a keg or a drum on top, meters, gas bottles, the food waste bin
        const y0 = Math.min(2.25, top - 0.55), x = side * 0.12;
        const yt = Math.min(lk.fH + 0.5, y0 + 4 + 5 * H(u, 1065)), rad = 0.13 + 0.05 * H(u, 1066);
        box(g, f, 'zinc', x - 0.3, y0 - 0.28, 0, 0.6, 0.56, 0.34);
        // (over to the bay's edge, where the floors above have wall and not window)
        const xb = side * (lk.colW / 2 - 0.22);
        tube(g, f, 'duct', [[x, y0 + 0.1, 0.3], [x, y0 + 0.1, 0.42], [x, y0 + 0.55, 0.42 - 0.18], [xb, y0 + 0.95, 0.24], [xb, yt, 0.24], [xb, yt + 0.18, 0.42]], rad, 10);
        for (let y = y0 + 1.5; y < yt; y += 1.7) box(g, f, 'zinc', xb - rad - 0.05, y, 0, rad * 2 + 0.1, 0.045, 0.24 + rad + 0.015);
        face(out.wall, f, H(u, 1067) < 0.5 ? 'grease0' : 'grease1', x, y0 - 1.05, 0.95, 1.75, 0.018);
        face(out.wall, f, 'grease1', xb + 0.05, y0 + 0.4, 0.55, 1.1, 0.018);
        const ac = stand('acwall', u - side * 0.75, 0.3, 0, 1, W1, 0, 0.39);
        if (ac) {
          hang('acwall', u - side * 0.75, 1.33, 0.02, 1, GREY(0.93), 0.4);
          tube(g, f, 'rubber', [[-side * 0.35 * -1 - side * 1.5, 1.2, 0.05], [-side * 1.5 + side * 0.35, 1.95, 0.05], [x - side * 0.3, y0, 0.05]], 0.018, 5);
        }
        stand('lpg', u + side * 0.55, 0.3, H(u, 1069) * 6, 0.96, W1, 1.1);
        if (H(u, 1070) < 0.6) stand('lpg', u + side * 1.02, 0.31, H(u, 1071) * 6, 0.96, GREY(0.86), 1.1);
        stand('bin', u + side * 1.55, 0.42, 0.1 * side, 0.92, H(u, 1072) < 0.5 ? W1 : [0.72, 0.8, 0.74], 0.95);
        lay('oil', u, 0.6, 1.3, 1.0, W1, 0, 0.016);
        this.note('kitchen');
      } else if (q < (eatery ? 0.5 : 0.2)) {
        // a steel back door on its sill, a lamp over it, a plate, a mat, a chair to smoke on
        const col = DOORS[Math.floor(H(u, 1073) * DOORS.length)];
        const hh = Math.min(2.06, top - 0.35);
        box(g, f, 'paint', -0.52, 0, 0, 0.07, hh + 0.12, 0.09, [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8]);
        box(g, f, 'paint', 0.45, 0, 0, 0.07, hh + 0.12, 0.09, [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8]);
        box(g, f, 'paint', -0.45, hh + 0.05, 0, 0.9, 0.07, 0.09, [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8]);
        face(g, f, 'door', 0, hh / 2 + 0.05, 0.9, hh, 0.03, col, 0, side < 0);
        box(g, f, 'zinc', -0.55, 0, 0, 1.1, 0.055, 0.2, GREY(0.7));
        if (lk.groundH > 2.75) {
          box(g, f, 'zinc', -0.65, hh + 0.42, 0, 1.3, 0.03, 0.6, GREY(0.8));
          box(g, f, 'paint', -0.06, hh + 0.24, 0, 0.12, 0.09, 0.09, [0.3, 0.3, 0.3]);
          const warm = H(u, 1075) < 0.7;
          box(out.bulb, f, 'lens', -0.05, hh + 0.17, 0.02, 0.1, 0.07, 0.06, warm ? [1, 0.8, 0.52] : [0.86, 0.93, 1]);
          out.lamps.push(f.x, f.y + pad0(f, b), f.z, f.yaw, 256, warm ? 1 : 2);
        }
        face(out.wall, f, H(u, 1076) < 0.5 ? 'p_no' : 'gasnote', side * 0.72, 1.75, H(u, 1076) < 0.5 ? 0.2 : 0.17, H(u, 1076) < 0.5 ? 0.2 : 0.11, 0.014);
        face(out.wall, f, 'stick1', 0, 1.45, 0.4, 0.36, 0.034);
        if (H(u, 1077) < 0.6) lay('mat', u, 0.5, 0.8, 0.42, GREY(0.9), 0, 0.018);
        if (H(u, 1078) < 0.6) stand('chair', u + side * 0.95, 0.38, (H(u, 1079) - 0.5) * 1.2, 1, CHAIRS[Math.floor(H(u, 1080) * CHAIRS.length)], 0.8);
        lay('litter0', u + side * 0.7, 0.55, 1.2, 0.6, W1, Math.PI, 0.017);
        if (H(u, 1081) < 0.4) crates(u - side * 0.95, 0.27);
        if (H(u, 1082) < 0.4) hang('ext', u - side * 0.72, 0.02, 0.09, 1, W1, 0.1);
        this.note('door');
      } else if (q < (eatery ? 0.66 : 0.32)) {
        if (refuse(u)) face(out.wall, f, 'n_trash', 0.15, 1.55, 0.42, 0.55, 0.0145, W1, (H(u, 1083) - 0.5) * 0.08);
      } else if (q < (eatery ? 0.8 : 0.4)) {
        // the store of empties: crates, kegs, a hand truck, boards leaning
        crates(u - 0.5, 0.27);
        if (H(u, 1085) < 0.6) crates(u - 0.04, 0.27);
        if (stand('keg', u + 0.48, 0.25, H(u, 1086) * 6, 1, GREY(0.9), 0.6) && H(u, 1087) < 0.5) stand('keg', u + 0.48, 0.25, H(u, 1088) * 6, 1, GREY(0.82), 0, 0.6);
        if (H(u, 1089) < 0.45) stand('truck', u + 1.0, 0.27, 0, 1, W1, 1.1);
        this.note('empties');
      } else if (!eatery && q < 0.72) {
        // a home's own things: pots in a row, a bicycle, a dish and an outdoor unit
        const n = 2 + Math.floor(H(u, 1091) * 4);
        for (let i = 0; i < n; i++) {
          const ui = u + (i - (n - 1) / 2) * 0.55, t = H(ui, 1092);
          stand(t < 0.36 ? 'dracena' : t < 0.7 ? 'shrub' : 'flowers', ui, 0.28, t < 0.7 ? H(ui, 1093) * 6 : 0, 0.65 + 0.4 * H(ui, 1094), GREY(0.86 + 0.14 * H(ui, 1095)), 0.6);
        }
        if (H(u, 1096) < 0.5) hang('dish', u + 0.6, 2.35, 0, 1, W1, 0.3);
        this.note('pots');
      } else if (q < 0.9) {
        const t = H(u, 1097);
        if (t < 0.3) stand('bike', u, 0.36, Math.PI / 2 + 0.06, 1, W1, 1);
        else if (t < 0.5) { stand('acwall', u, 0.3, 0, 1, W1, 0, 0.39); if (H(u, 1098) < 0.4) stand('bucket', u + 0.65, 0.25, 1); }
        else if (t < 0.62) stand('ladder', u, 0.27, 0.1, 1.05, W1, 1.6);
        else if (t < 0.75) stand('kick', u, 0.34, 0.25, 1, H(u, 1099) < 0.5 ? W1 : [0.55, 0.8, 0.66], 1.1);
        else if (t < 0.9) { box(g, f, 'boards', -0.45, 0.02, 0.04, 0.9, 1.25, 0.05, GREY(0.85)); box(g, f, 'boards', -0.2, 0.02, 0.1, 0.85, 0.9, 0.04, [0.7, 0.68, 0.64]); }
        else { tube(g, f, 'paint', [[-0.8, 1.95, 0], [-0.8, 1.95, 0.42], [0.8, 1.95, 0.42], [0.8, 1.95, 0]], 0.014, 5, [0.7, 0.7, 0.68]); (['towel0', 'shirt0', 'towel1', 'shirt1', 'towel2'] as Reg[]).forEach((r, i) => { if (H(u + i, 1100) < 0.75) face(g, f, r, -0.62 + i * 0.31, 1.95 - 0.27, 0.29, 0.52, 0.42 + 0.01 * (i % 2)); }); }
        this.note('things');
      }
    }
    // a string of bulbs along a café's or a bar's side wall, on hooks, sagging between them
    if (eatery && kHs(s, 1121) < 0.3 && w.u1 - w.u0 > 4 && top > 2.7) {
      const n = Math.round((w.u1 - w.u0 - 0.6) / 2.2), L = (w.u1 - w.u0 - 0.6) / n, y = top - 0.45;
      for (let i = 0; i < n; i++) {
        const f = frame(w.u0 + 0.3 + (i + 0.5) * L);
        const at = (t: number): V3 => [t * L, y - 0.2 + 0.8 * t * t, 0.16];
        tube(g, f, 'rubber', [-0.5, -0.25, 0, 0.25, 0.5].map(at), 0.007, 3, W1, 2);
        box(g, f, 'zinc', -L / 2 - 0.01, y - 0.01, 0, 0.02, 0.02, 0.17);
        for (let k = 0; k < 4; k++) {
          const [x, yy, z] = at((k + 0.5) / 4 - 0.5);
          tube(g, f, 'rubber', [[x, yy, z], [x, yy - 0.05, z]], 0.014, 4);
          bulb(out.bulb, f, x, yy - 0.085, z, 0.034, [1, 0.72, 0.38]);
        }
      }
      this.note('bulbs');
    }
    // an outdoor unit or two hung at the first floor's edge of the bays
    if (eatery && old && lk.fH > lk.groundH + 1.5) {
      for (let k = Math.ceil((w.u0 + 0.6) / lk.colW); k * lk.colW < w.u1 - 0.6; k++) {
        const u = k * lk.colW;
        if (H(u, 1111) < 0.3 && (1 - lk.winW) * lk.colW > 0.95) { hang('acwall', u, storeyY(lk, 1) + 0.75, 0.02, 1, GREY(0.9), 0.4); face(out.wall, frame(u), 'rust0', 0, storeyY(lk, 1) - 0.1, 0.3, 0.9, 0.009); }
      }
    }
  }

  /** The cell's own meshes, once (a slice each). */
  *finish(d: Dress): Generator<void, void, void> {
    if (d.meshes) return;
    const done: THREE.Mesh[] = [];
    for (const [k, m, o] of [['solid', this.solidMat, 0], ['wall', this.wallMat, 1], ['ground', this.groundMat, -1], ['bulb', this.bulbMat, 0]] as const) {
      yield;
      const t0 = performance.now();
      const g = d[k].build();
      if (!g) continue;
      const mesh = new THREE.Mesh(g, m);
      mesh.name = `surface:alley-${k}`;
      mesh.matrixAutoUpdate = false;
      mesh.receiveShadow = true;
      mesh.castShadow = k === 'solid' && this.shadows;
      mesh.renderOrder = o;
      done.push(mesh);
      this.stats.meshMs = Math.max(this.stats.meshMs, +(performance.now() - t0).toFixed(2));
    }
    d.meshes = done;
  }

  /** The kit's own small props (kit/alley.ts setModels), as models where it had put them. */
  setKit(list: KitProp[]) {
    this.kit = NAMES.map(() => []);
    for (const p of list) {
      const h = (k: number) => kHsAt(p.x, p.z, k);
      let n: ModelName = p.kind === 'bag' ? (h(1) < 0.5 ? 'baga' : 'bagb') : p.kind === 'pot' ? (h(1) < 0.4 ? 'dracena' : h(1) < 0.72 ? 'shrub' : 'flowers') : p.kind;
      let yaw = p.yaw, s = p.size, c: C3 = p.tint;
      if (n === 'cone' && h(5) > 0.2) { if (h(5) > 0.65) continue; n = 'can'; s = 1; c = GREY(0.95); }
      if (n === 'crate') (c = CRATES[Math.floor(kHsAt(Math.round(p.x * 2) / 2, Math.round(p.z * 2) / 2, 2) * CRATES.length)]), (yaw += Math.PI / 2 + (h(3) - 0.5) * 0.12);
      else if (n === 'bike') (yaw += Math.PI / 2), (c = GREY(0.8 + 0.3 * h(3)));
      else if (n === 'chair') c = CHAIRS[Math.floor(h(3) * CHAIRS.length)];
      else if (n === 'bin') c = h(3) < 0.5 ? W1 : [0.72, 0.8, 0.74];
      else if (n === 'flowers') s *= 1.1;
      else if (n === 'baga') s *= 0.9;
      if (p.kind === 'pot' || n === 'cone') yaw = p.kind === 'pot' && n === 'flowers' ? p.yaw : h(4) * 6.28;
      this.kit[IX[n]].push(p.x, p.y, p.z, yaw, s, c[0], c[1], c[2], p.lean, 0);
    }
    this.gather();
  }
  private kit: number[][] = NAMES.map(() => []);
  private fixed: number[][] = NAMES.map(() => []);

  /** The things of render/streetsites.ts THINGS; gives back the solid boxes of those that are. */
  place(rows: readonly Thing[], ground: (x: number, z: number) => number): number[] {
    const solid: number[] = [];
    this.fixed = NAMES.map(() => []);
    for (const [n, x, z, yaw, s = 1, up = 0, tint = 0] of rows) {
      const c = n === 'crate' ? CRATES[tint % CRATES.length] : n === 'chair' ? CHAIRS[tint % CHAIRS.length] : W1;
      this.fixed[IX[n]].push(x, ground(x, z) + up, z, yaw, s, c[0], c[1], c[2], 0, 0);
      const r = MODELS[n].r * s;
      if (r > 0 && up < 0.3) solid.push(x, z, yaw, r, r, 0.8 * s);
    }
    this.gather();
    return solid;
  }

  /** The cells shown now. */
  show(cells: Dress[]) {
    const was = new Set(this.shown), now = new Set(cells);
    for (const d of this.shown) if (!now.has(d)) for (const m of d.meshes ?? []) this.group.remove(m);
    for (const d of cells) if (!was.has(d)) for (const m of d.meshes ?? []) this.group.add(m);
    this.shown = cells;
    this.gather();
  }

  /** All that is shown, by kind. */
  private gather() {
    const cells = this.shown;
    this.stats.props = 0;
    for (let i = 0; i < NAMES.length; i++) {
      let n = this.kit[i].length + this.fixed[i].length;
      for (const d of cells) n += d.recs[i].length;
      const a = new Float32Array(n);
      let o = 0;
      for (const d of cells) a.set(d.recs[i], o), (o += d.recs[i].length);
      a.set(this.kit[i], o);
      a.set(this.fixed[i], o + this.kit[i].length);
      this.recs[i] = a;
      this.stats.props += n / REC;
      this.stale.add(i);
    }
  }

  /** After dark: 0..1. */
  setNight(v: number) {
    this.bulbMat.color.setScalar(0.75 + 3.4 * v);
  }

  /** Refill the instances of the kinds that are due: a few kinds a frame. */
  update(x: number, z: number, all = false) {
    if (Math.hypot(x - this.at[0], z - this.at[1]) > 4) {
      this.at = [x, z];
      for (let i = 0; i < NAMES.length; i++) this.stale.add(i);
    }
    const t0 = performance.now();
    for (let q = 0; q < NAMES.length && this.stale.size; q++) {
      const i = (this.turn = (this.turn + 1) % NAMES.length);
      if (!this.stale.delete(i)) continue;
      this.fill(i);
      if (!all && performance.now() - t0 > 0.4) break;
    }
    this.stats.maxCullMs = Math.max(this.stats.maxCullMs, +(performance.now() - t0).toFixed(2));
  }

  private fill(i: number) {
    const a = this.recs[i], [px, pz] = this.at, far = MODELS[NAMES[i]].far;
    const put: number[][] = [[], []];
    for (let o = 0; o < a.length; o += REC) {
      const d = Math.hypot(a[o] - px, a[o + 2] - pz);
      if (d < far) put[d < NEAR ? 0 : 1].push(o);
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (let l = 0; l < 2; l++) {
      let im = this.inst[i][l];
      const n = put[l].length;
      if (!im || im.instanceMatrix.count < n) {
        if (!n) continue;
        if (im) {
          this.group.remove(im);
          im.dispose();
        }
        im = new THREE.InstancedMesh(this.geo[i][l], this.pages[this.page[i]], Math.max(8, 1 << Math.ceil(Math.log2(n * 1.4))));
        im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count * 3), 3);
        im.name = `surface:alley-${NAMES[i]}${l}`;
        im.matrixAutoUpdate = false;
        im.castShadow = l === 0 && this.shadows;
        im.receiveShadow = true;
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.group.add(im);
        this.inst[i][l] = im;
      }
      const M = im.instanceMatrix.array as Float32Array, C = im.instanceColor!.array as Float32Array;
      put[l].forEach((o, k) => {
        q.setFromEuler(e.set(0, a[o + 3], a[o + 8]));
        m.compose(v.set(a[o], a[o + 1], a[o + 2]), q, s.setScalar(a[o + 4])).toArray(M, k * 16);
        if (a[o + 9] > 0) levelInstance(M, k * 16, Math.cos(a[o + 3]), -Math.sin(a[o + 3]), a[o + 9], false);
        C[k * 3] = a[o + 5];
        C[k * 3 + 1] = a[o + 6];
        C[k * 3 + 2] = a[o + 7];
      });
      im.count = n;
      im.visible = n > 0;
      im.instanceMatrix.needsUpdate = true;
      im.instanceColor!.needsUpdate = true;
      if (n) im.computeBoundingSphere();
    }
  }

  info() {
    let tris = 0;
    this.group.traverse((o) => {
      const m = o as THREE.InstancedMesh;
      if (!m.isMesh) return;
      const n = (m.geometry.index?.count ?? 0) / 3;
      tris += m.isInstancedMesh ? n * m.count : n;
    });
    return { ...this.stats, tris, meshes: this.group.children.length };
  }
}

/** Height of a frame's y (level with the building's pad) back over the land at its place. */
function pad0(f: Frame, b: Bld) {
  return padOf(b.pts) - terrainT(f.x, f.z);
}

export { walls, look };
export type { Bld };
