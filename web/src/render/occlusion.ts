// What the walls hide.
//
// In a street nearly everything in the view's cone stands behind the houses on either side: the
// next blocks, their signs, the river, the fences of a school 300 m off. It was all handed to the
// graphics card, transformed, and most of it shaded and painted over: about six layers a pixel in
// an alley. Here an object is passed over when walls that are drawn themselves cover every line
// of sight from the eye to it. Only certain cover counts, so the picture stays the same.
//
// The walls are those of the building meshes as drawn (render/world.ts hands over each chunk's
// vertices): upright rectangles, seen from their front. Before a draw they go into a panorama
// round the eye: COLS columns, and in each the span of slopes (height over distance) the walls
// cover, with the distance by which they have all been met; further walls that overlap the span
// widen it. A wall counts in a column only if it crosses the whole of it. An object is hidden when
// in every column its box takes up (within the view) the walls met before it cover its slopes.
//
// Left out: the ground-floor part of a wall that is cut open for a shop one walks into
// (render/openings.ts) or a car park on columns built in 3D (render/pilotimask.ts), walls nearer
// than NEAR (the near plane may cut them), objects drawn without the depth test, and every layer
// not named in HIDEABLE. The sun's shadow map is not touched: what is out of sight still casts.
// Off: ?nosaving=hidden, __kta.saving.hidden = false. tools/checks/samepicture.mjs compares.
import * as THREE from 'three';
import { SAVING } from './savings';
import { drawSkip } from './drawskip';
import { liftedSphere, terrainOn, terrainRange } from './terrain';
import { OPENINGS } from './openings';
import { PILOTI_MASK } from './pilotimask';

const COLS = 512;
/** Spans kept per column: cover met further and further off. */
const STEPS = 8;
/** Walls further than this from the eye hide nothing (m). */
const REACH = 320;
const NEAR = 1;
/** Room left round an object's box (m): leaves and flags that move in the wind. */
const SWAY = 0.25;
/** Layers (names of the scene's children) whose meshes stay where their bounds say. */
const HIDEABLE = ['surface:', 'hanriver', 'heroes', 'hillside', 'railway', 'roadside', 'facilities', 'landmarks', 'park', 'complex', 'rooftop', 'plinths', 'entrances', 'towerRoof', 'tower:'];
/** ...but not these: they move, or bend out of their bounds. */
const MOVING = ['surface:cars', 'surface:breath', 'surface:models', 'surface:decals'];

/** Numbers per wall: ax, az, bx, bz, foot, top (as drawn), the wall before it on the same outline (-1: none). */
const W = 7;
interface Chunk { mesh: THREE.Object3D; walls: Float32Array; n: number; x: number; z: number; r: number; cut: Float32Array; cutAt: number }
const chunks = new Map<THREE.Object3D, Chunk>();

/**
 * Take the walls out of a building chunk's arrays (kta_core::mesh::build_chunk: a wall is four
 * vertices, foot, head, head, foot, and two triangles). `pad`: each vertex's lift, or null.
 */
export function addWalls(mesh: THREE.Object3D, pos: Float32Array, nrm: Int8Array, idx: Uint16Array, pad: Float32Array | null) {
  if (terrainOn() && !pad) return; // (bent with the land, not lifted level: not upright rectangles)
  const out: number[] = [];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, first = -1, prev = -1;
  for (let i = 0; i + 5 < idx.length; i++) {
    const v = idx[i];
    if (idx[i + 1] !== v + 1 || idx[i + 2] !== v + 2 || idx[i + 3] !== v || idx[i + 4] !== v + 2 || idx[i + 5] !== v + 3) continue;
    if (nrm[v * 3 + 1] !== 0) continue;
    const p = v * 3;
    const ax = pos[p], y0 = pos[p + 1], az = pos[p + 2], y1 = pos[p + 4], bx = pos[p + 9], bz = pos[p + 11];
    // foot a, head a, head b, foot b
    if (pos[p + 3] !== ax || pos[p + 5] !== az || pos[p + 6] !== bx || pos[p + 8] !== bz || pos[p + 7] !== y1 || pos[p + 10] !== y0 || !(y1 > y0 + 0.5)) continue;
    // the side it shows (the winding's) is the one its normal says
    if ((bz - az) * nrm[p] - (bx - ax) * nrm[p + 2] <= 0) continue;
    const l = pad ? pad[v] : 0;
    if (pad && (pad[v + 1] !== l || pad[v + 2] !== l || pad[v + 3] !== l)) continue;
    const k = out.length / W;
    if (y0 === 0) {
      // the outline's walls follow each other; the last one meets the first
      const joined = prev >= 0 && out[prev * W + 2] === ax && out[prev * W + 3] === az && out[prev * W + 5] === y1 + l;
      if (!joined) first = k;
      out.push(ax, az, bx, bz, y0 + l, y1 + l, joined ? prev : -1);
      prev = k;
      if (first !== k && out[first * W] === bx && out[first * W + 1] === bz) out[first * W + 6] = k;
    } else out.push(ax, az, bx, bz, y0 + l, y1 + l, -1);
    x0 = Math.min(x0, ax, bx); x1 = Math.max(x1, ax, bx);
    z0 = Math.min(z0, az, bz); z1 = Math.max(z1, az, bz);
    i += 5;
  }
  if (!out.length) return;
  chunks.set(mesh, { mesh, walls: new Float32Array(out), n: out.length / W, x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2, cut: new Float32Array(out.length / W), cutAt: -1 });
}
export function dropWalls(mesh: THREE.Object3D) {
  chunks.delete(mesh);
}

/** The chunk's exact box as drawn, for the test (its own bounds are a loose sphere's). */
export function boxOf(pos: Float32Array, pad: Float32Array | null): Float64Array {
  const b = new Float64Array([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
  for (let i = 0; i < pos.length; i += 3) {
    const y = pos[i + 1] + (pad ? pad[i / 3] : 0);
    if (pos[i] < b[0]) b[0] = pos[i];
    if (pos[i] > b[3]) b[3] = pos[i];
    if (y < b[1]) b[1] = y;
    if (y > b[4]) b[4] = y;
    if (pos[i + 2] < b[2]) b[2] = pos[i + 2];
    if (pos[i + 2] > b[5]) b[5] = pos[i + 2];
  }
  return b;
}

const TAU = Math.PI * 2;
const ex = new Float64Array(COLS + 1), ez = new Float64Array(COLS + 1);
/** One over them, for where a direction enters a box (a direction along an axis: a huge number, no division by 0). */
const ix = new Float64Array(COLS + 1), iz = new Float64Array(COLS + 1);
for (let i = 0; i <= COLS; i++) {
  ex[i] = Math.cos((i / COLS) * TAU);
  ez[i] = Math.sin((i / COLS) * TAU);
  ix[i] = 1 / (Math.abs(ex[i]) < 1e-9 ? 1e-9 : ex[i]);
  iz[i] = 1 / (Math.abs(ez[i]) < 1e-9 ? 1e-9 : ez[i]);
}
const colOf = (x: number, z: number) => {
  const c = (Math.atan2(z, x) / TAU) * COLS;
  return c < 0 ? c + COLS : c;
};

interface Known { occKey?: Float64Array }
/** Box (6), lifted sphere and field it was made for (5), geometry, vertices' and instances' versions, times made. */
const KEY = 15;
/** An object whose vertices or instances changed this often is boxed round its sphere from then on. */
const OFTEN = 6;

export class Occlusion {
  /** The last draw: objects tested and hidden, walls laid, the time laying them took (ms). */
  readonly stats = { tested: 0, hidden: 0, walls: 0, ms: 0 };
  private readonly cnt = new Uint8Array(COLS);
  private readonly dist = new Float64Array(COLS * STEPS);
  private readonly lo = new Float64Array(COLS * STEPS);
  private readonly hi = new Float64Array(COLS * STEPS);
  private readonly heads = new Int32Array(REACH + 2);
  private next = new Int32Array(4096);
  private owner: Chunk[] = [];
  private wall = new Int32Array(4096);
  private cols = new Float64Array(8192);
  private armed = false;
  private view: THREE.Frustum | null = null;
  private X = 0; private Y = 0; private Z = 0;
  /** The view: first column and how many, and its lowest and highest slope. */
  private c0 = 0; private cn = COLS; private v0 = -Infinity; private v1 = Infinity;
  private readonly tops = new WeakMap<THREE.Object3D, boolean>();
  private readonly box = new Float64Array(6);
  private readonly rng: [number, number] = [0, 0];
  private readonly tmp = new THREE.Box3();
  private readonly tmp2 = new THREE.Box3();
  private readonly tmp3 = new THREE.Box3();
  private readonly tmpV = new THREE.Vector3();
  private readonly tmpM = new THREE.Matrix4();
  private pilAt = -1;
  /** Debug: set to a list, it takes the hidden objects of the next draw. */
  log: THREE.Object3D[] | null = null;

  constructor(private scene: THREE.Scene) {
    const before = scene.onBeforeRender, after = scene.onAfterRender;
    scene.onBeforeRender = (...a) => {
      before.apply(scene, a);
      this.begin(a[2] as THREE.PerspectiveCamera);
    };
    scene.onAfterRender = (...a) => {
      this.armed = false;
      after.apply(scene, a);
    };
    const self = this, was = THREE.Frustum.prototype.intersectsObject;
    THREE.Frustum.prototype.intersectsObject = function (this: THREE.Frustum, o: THREE.Object3D) {
      if (!was.call(this, o as THREE.Mesh)) return false;
      if (!self.armed) return true;
      // (three.js tests the whole view first, then the shadow lights, each with its own frustum)
      self.view ??= this;
      return self.view !== this || !self.hides(o);
    };
  }

  private begin(cam: THREE.PerspectiveCamera) {
    const s = this.stats;
    s.tested = s.hidden = s.walls = s.ms = 0;
    this.view = null;
    this.armed = SAVING.hidden && !drawSkip.paused && cam.isPerspectiveCamera === true && !cam.view?.enabled;
    if (!this.armed) return;
    const t0 = performance.now();
    this.look(cam);
    this.lay();
    s.ms = performance.now() - t0;
  }

  /** The eye, and the part of the panorama the view takes up. */
  private look(cam: THREE.PerspectiveCamera) {
    const e = cam.matrixWorld.elements, P = cam.projectionMatrixInverse.elements;
    this.X = e[12]; this.Y = e[13]; this.Z = e[14];
    let c = Infinity, d = -Infinity, lo = Infinity, hi = -Infinity;
    const mid = colOf(-e[8], -e[10]);
    this.c0 = 0; this.cn = COLS; this.v0 = -Infinity; this.v1 = Infinity;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        // (a hundredth wider than the view: the temporal pass shifts it by part of a pixel)
        const x = 1.01 * i * P[0] + P[12], y = 1.01 * j * P[5] + P[13], z = P[14];
        const wx = e[0] * x + e[4] * y + e[8] * z, wy = e[1] * x + e[5] * y + e[9] * z, wz = e[2] * x + e[6] * y + e[10] * z;
        const h = Math.hypot(wx, wz);
        if (h < 0.35 * Math.hypot(wx, wy, wz)) return; // nearly straight up or down: the whole round
        let q = colOf(wx, wz) - mid;
        if (q > COLS / 2) q -= COLS;
        else if (q < -COLS / 2) q += COLS;
        c = Math.min(c, q); d = Math.max(d, q);
        lo = Math.min(lo, wy / h); hi = Math.max(hi, wy / h);
      }
    if (d - c > COLS * 0.45) return;
    this.c0 = Math.floor(mid + c) - 1;
    this.cn = Math.ceil(mid + d) + 1 - this.c0;
    this.c0 = (this.c0 + COLS) % COLS;
    this.v0 = lo; this.v1 = hi;
  }

  /** Lay the walls round the eye into the panorama, the nearest first. */
  private lay() {
    this.cnt.fill(0);
    this.heads.fill(-1);
    const { X, Y, Z } = this;
    const pil = (PILOTI_MASK.uPilMask.value.version << 1) | (PILOTI_MASK.uPilRect.value.w > 0 ? 1 : 0);
    if (pil !== this.pilAt) {
      this.pilAt = pil;
      for (const c of chunks.values()) c.cutAt = -1;
    }
    const { c0, cn } = this;
    let n = 0;
    for (const c of chunks.values()) {
      if (Math.hypot(c.x - X, c.z - Z) - c.r > REACH || !c.mesh.visible || c.mesh.parent !== this.scene) continue;
      if (cn < COLS && !this.inView(c)) continue;
      if (c.cutAt !== pil) this.columns3d(c, pil);
      const w = c.walls;
      for (let i = 0; i < c.n; i++) {
        const o = i * W, ax = w[o] - X, az = w[o + 1] - Z, bx = w[o + 2] - X, bz = w[o + 3] - Z;
        if (ax * bz - az * bx >= 0) continue; // its back
        const d = Math.min(Math.hypot(ax, az), Math.hypot(bx, bz));
        if (d >= REACH) continue;
        if (n === this.next.length) this.grow();
        this.owner[n] = c; // (kept from frame to frame: emptied and refilled it cost 0.8 MB of garbage a frame)
        this.wall[n] = i;
        this.cols[n * 2] = colOf(ax, az);
        this.cols[n * 2 + 1] = colOf(bx, bz);
        const k = d | 0;
        this.next[n] = this.heads[k];
        this.heads[k] = n++;
      }
    }
    this.stats.walls = n;
    for (let k = 0; k <= REACH; k++)
      for (let q = this.heads[k]; q >= 0; q = this.next[q]) {
        const c = this.owner[q], w = c.walls, i = this.wall[q], o = i * W;
        // from b's end round to a's
        const cb = this.cols[q * 2 + 1];
        let ca = this.cols[q * 2];
        if (ca < cb) ca += COLS;
        if (ca - cb > COLS / 2) continue; // (its line runs through the eye)
        const ax = w[o] - X, az = w[o + 1] - Z, bx = w[o + 2] - X, bz = w[o + 3] - Z;
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
        const nx = dz / len, nz = -dx / len, h = -(ax * nx + az * nz);
        const y0 = this.foot(c, i) - Y, y1 = w[o + 5] - Y;
        if (y1 - y0 < 0.3) continue;
        let i0 = Math.ceil(cb), i1 = Math.floor(ca);
        // the column its a end stands in, when the wall before it on the outline carries on across it
        const p = w[o + 6];
        if (p >= 0) {
          const po = p * W, px = w[po] - X, pz = w[po + 1] - Z;
          const pl = Math.hypot(ax - px, az - pz), qx = (az - pz) / pl, qz = -(ax - px) / pl, ph = -(px * qx + pz * qz);
          let pc = colOf(px, pz);
          if (pc < ca) pc += COLS;
          if (ph > 0 && pc - ca < COLS / 2 && pc >= i1 + 1 && i1 >= cb) {
            const g = i1 % COLS, f = g + 1;
            const da = h / -(ex[g] * nx + ez[g] * nz), db = ph / -(ex[f] * qx + ez[f] * qz), dc = Math.hypot(ax, az);
            if (da > 0 && db > 0) this.cover(g, Math.min(da, db, dc) * 0.999, Math.max(da, db, dc), Math.max(y0, this.foot(c, p) - Y), y1);
          }
        }
        // only the columns in view
        const s = (((i0 - c0) % COLS) + COLS) % COLS;
        if (cn < COLS) {
          if (s >= cn) {
            const skip = COLS - s;
            i0 += skip;
          } else i1 = Math.min(i1, i0 + cn - s);
          i1 = Math.min(i1, i0 + cn);
        }
        if (i1 <= i0) continue;
        let da = h / -(ex[i0 % COLS] * nx + ez[i0 % COLS] * nz);
        for (let g = i0; g < i1; g++) {
          const f = (g % COLS) + 1;
          const db = h / -(ex[f] * nx + ez[f] * nz);
          this.cover(f - 1, Math.min(da, db) * 0.9999, Math.max(da, db), y0, y1);
          da = db;
        }
      }
  }

  /** Does a chunk's circle reach into the view's columns? */
  private inView(c: Chunk) {
    const x = c.x - this.X, z = c.z - this.Z, d = Math.hypot(x, z);
    if (d <= c.r * 1.05) return true;
    const half = (Math.asin(c.r / d) / TAU) * COLS + 1;
    const from = (((colOf(x, z) - half - this.c0) % COLS) + COLS) % COLS;
    return from < this.cn || from + 2 * half >= COLS;
  }

  /** The height a wall is whole from: over its foot where it is cut open for a shop or a car park. */
  private foot(c: Chunk, i: number) {
    const w = c.walls, o = i * W;
    let foot = w[o + 4] + c.cut[i];
    const n = OPENINGS.uOpenC.value.w;
    if (n > 0) {
      const dx = w[o + 2] - w[o], dz = w[o + 3] - w[o + 1], l2 = dx * dx + dz * dz;
      for (let j = 0; j < n; j++) {
        const A = OPENINGS.uOpenA.value[j], B = OPENINGS.uOpenB.value[j];
        const t = Math.min(1, Math.max(0, ((A.x - w[o]) * dx + (A.y - w[o + 1]) * dz) / l2));
        if (Math.hypot(w[o] + dx * t - A.x, w[o + 1] + dz * t - A.y) < B.w + 1) foot = Math.max(foot, B.x + Math.abs(B.y) + B.z);
      }
    }
    return foot;
  }

  /** A wall from height y0 to y1 (over the eye) crosses column g between the distances d0 and d1. */
  private cover(g: number, d0: number, d1: number, y0: number, y1: number) {
    if (!(d0 > NEAR) || !(d1 < 1e4)) return;
    const lo = y0 > 0 ? y0 / d0 : y0 / d1, hi = y1 > 0 ? y1 / d1 : y1 / d0;
    if (!(hi > lo)) return;
    const n = this.cnt[g], o = g * STEPS;
    if (!n) {
      this.cnt[g] = 1;
      this.dist[o] = d1; this.lo[o] = lo; this.hi[o] = hi;
      return;
    }
    const k = o + n - 1, l0 = this.lo[k], h0 = this.hi[k];
    if (lo > h0 || hi < l0 || (lo >= l0 && hi <= h0)) return;
    const j = n < STEPS ? k + 1 : k;
    this.dist[j] = Math.max(d1, this.dist[k]);
    this.lo[j] = Math.min(lo, l0);
    this.hi[j] = Math.max(hi, h0);
    if (n < STEPS) this.cnt[g] = n + 1;
  }

  private grow() {
    const g = <T extends Int32Array | Float64Array>(a: T): T => {
      const b = new (a.constructor as { new (n: number): T })(a.length * 2);
      b.set(a);
      return b;
    };
    this.next = g(this.next);
    this.wall = g(this.wall);
    this.cols = g(this.cols);
  }

  /**
   * Walls whose ground floor may be left undrawn for a car park built in 3D: the façade shader
   * reads the mask 0.6 m inside the wall, and draws the building from 2.7 m up. Any texel set
   * near that line counts.
   */
  private columns3d(c: Chunk, at: number) {
    c.cutAt = at;
    c.cut.fill(0);
    const R = PILOTI_MASK.uPilRect.value;
    if (R.w <= 0 || c.x + c.r < R.x || c.z + c.r < R.y || c.x - c.r > R.x + R.z * R.w || c.z - c.r > R.y + R.z * R.w) return;
    const d = (PILOTI_MASK.uPilMask.value.image as { data: Uint8Array }).data, w = c.walls;
    for (let i = 0; i < c.n; i++) {
      const o = i * W, dx = w[o + 2] - w[o], dz = w[o + 3] - w[o + 1], len = Math.hypot(dx, dz) || 1;
      const m = Math.ceil(len / (R.z * 0.8));
      for (let k = 0; k <= m && !c.cut[i]; k++) {
        const x = w[o] + (dx * k) / m - (dz / len) * 0.6, z = w[o + 1] + (dz * k) / m + (dx / len) * 0.6;
        const u = Math.floor((x - R.x) / R.z), v = Math.floor((z - R.y) / R.z);
        for (let b = Math.max(0, v - 1); b <= Math.min(R.w - 1, v + 1); b++) for (let a = Math.max(0, u - 1); a <= Math.min(R.w - 1, u + 1); a++) if (d[b * R.w + a]) c.cut[i] = 2.8;
      }
    }
  }

  private hideable(o: THREE.Object3D): boolean {
    let k = this.tops.get(o);
    if (k === undefined) {
      let t = o;
      while (t.parent && t.parent !== this.scene) t = t.parent;
      const mats = [(o as THREE.Mesh).material].flat() as THREE.Material[];
      k = !!t.parent && HIDEABLE.some((n) => t.name.startsWith(n)) && !MOVING.some((n) => t.name.startsWith(n)) && !(o as THREE.SkinnedMesh).isSkinnedMesh && mats.every((m) => m && m.depthTest)
        // (on pads of their own, and nobody says how high: their bounds are only a guess)
        && (!(o as THREE.Mesh).geometry.attributes.ktaPad || !!o.userData.drawnBox);
      this.tops.set(o, k);
    }
    return k;
  }

  /**
   * The box of an object as drawn. Kept until its matrix or bounds change; worked out from the
   * vertices while they are still in memory (most arrays are let go once uploaded, and the first
   * test comes before that), else round its sphere.
   */
  private boxFor(o: THREE.Object3D): Float64Array {
    const s = liftedSphere(o);
    let k = (o as Known).occKey;
    const m = o as THREE.InstancedMesh, g = m.geometry, id = g.id;
    const ver = ((g.attributes.position as THREE.BufferAttribute | undefined)?.version ?? 0) + (m.isInstancedMesh ? m.instanceMatrix.version * 4096 : 0), num = m.isInstancedMesh ? m.count : 0;
    if (k && k[6] === s[17] && k[7] === s[18] && k[8] === s[19] && k[9] === s[20] && k[10] === s[16] && k[11] === id && k[12] === ver && k[13] === num) return k;
    k ??= (o as Known).occKey = new Float64Array(KEY);
    k[6] = s[17]; k[7] = s[18]; k[8] = s[19]; k[9] = s[20]; k[10] = s[16]; k[11] = id; k[12] = ver; k[13] = num; k[14]++;
    const r = s[20];
    k[0] = s[17] - r; k[1] = s[18] - r; k[2] = s[19] - r; k[3] = s[17] + r; k[4] = s[18] + r; k[5] = s[19] + r;
    const given = o.userData.drawnBox as Float64Array | undefined;
    if (given) {
      k.set(given);
      return k;
    }
    const b = k[14] > OFTEN ? null : this.exact(m);
    if (b) {
      b.applyMatrix4(o.matrixWorld);
      terrainRange((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2, this.rng);
      k[0] = Math.max(k[0], b.min.x); k[3] = Math.min(k[3], b.max.x);
      k[1] = Math.max(k[1], b.min.y + this.rng[0]); k[4] = Math.min(k[4], b.max.y + this.rng[1]);
      k[2] = Math.max(k[2], b.min.z); k[5] = Math.min(k[5], b.max.z);
    }
    return k;
  }

  /**
   * The local box from the vertices, or null: they are gone, or they do not say where the thing is
   * drawn (bounds set by hand round what a shader moves; vertices lifted by a pad of their own).
   */
  private exact(o: THREE.InstancedMesh): THREE.Box3 | null {
    const g = o.geometry, p = g.attributes.position as THREE.BufferAttribute | undefined;
    if (!p?.array || !p.count || p.array.length < p.count * 3 || g.attributes.ktaPad || !g.boundingSphere) return null;
    const b = this.tmp.makeEmpty(), v = this.tmpV;
    for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i));
    const s = g.boundingSphere;
    b.getCenter(v);
    if (!(v.distanceTo(s.center) < 0.01) || !(s.radius < b.getSize(v).length() / 2 + 0.01)) return null;
    if (o.isInstancedMesh) {
      const m = o.instanceMatrix.array as Float32Array | null;
      if (!m || m.length < o.count * 16 || !o.count) return null;
      const one = this.tmp2.copy(b), r1 = s.radius;
      b.makeEmpty();
      for (let i = 0; i < o.count; i++) b.union(this.tmp3.copy(one).applyMatrix4(this.tmpM.fromArray(m, i * 16)));
      // (a sphere far wider than the instances was set by hand too)
      if (!o.boundingSphere || o.boundingSphere.radius > b.getSize(v).length() / 2 + 2 * r1 + 1) return null;
    }
    return Number.isFinite(b.min.x + b.max.x + b.min.y + b.max.y + b.min.z + b.max.z) ? b : null;
  }

  /** Is every line of sight from the eye to the object, within the view, stopped by a wall before it? */
  private hides(o: THREE.Object3D): boolean {
    if (!this.hideable(o)) return false;
    this.stats.tested++;
    if (!this.behind(this.boxFor(o))) return false;
    this.stats.hidden++;
    this.log?.push(o);
    return true;
  }

  private behind(k: Float64Array): boolean {
    const x0 = k[0] - this.X - SWAY, y0 = k[1] - this.Y - SWAY, z0 = k[2] - this.Z - SWAY, x1 = k[3] - this.X + SWAY, y1 = k[4] - this.Y + SWAY, z1 = k[5] - this.Z + SWAY;
    if (!(x1 >= x0 && z1 >= z0)) return false;
    const qx = Math.max(x0, 0, -x1), qz = Math.max(z0, 0, -z1), near = Math.hypot(qx, qz);
    if (near < 2) return false;
    const far = Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1));
    // its columns, from the direction of its middle
    const mid = colOf((x0 + x1) / 2, (z0 + z1) / 2);
    let lo = Infinity, hi = -Infinity;
    const at = this.box;
    for (let i = 0; i < 4; i++) {
      let c = colOf(i & 1 ? x1 : x0, i & 2 ? z1 : z0) - mid;
      if (c > COLS / 2) c -= COLS;
      else if (c < -COLS / 2) c += COLS;
      at[i] = Math.floor(mid + c);
      lo = Math.min(lo, c); hi = Math.max(hi, c);
    }
    const i0 = Math.floor(mid + lo), i1 = Math.floor(mid + hi);
    let any = false;
    const { cnt, dist, lo: los, hi: his, c0, cn, v0, v1 } = this;
    const a0 = at[0], a1 = at[1], a2 = at[2], a3 = at[3];
    // where a direction enters the box: past the side of each pair that faces the eye
    const nx = x0 > 0 ? x0 : x1 < 0 ? x1 : 0, nz = z0 > 0 ? z0 : z1 < 0 ? z1 : 0;
    for (let i = i0; i <= i1; i++) {
      const g = i < 0 ? i + COLS : i >= COLS ? i - COLS : i;
      let v = g - c0;
      if (v < 0) v += COLS;
      if (v >= cn) continue; // out of the view
      any = true;
      const n = cnt[g];
      if (!n) return false;
      // where the box starts in this column: along its two edges, or its nearest point where a corner stands in it
      let d = near;
      if (i > i0 && i < i1 && i !== a0 && i !== a1 && i !== a2 && i !== a3) {
        const p = Math.max(nx * ix[g], nz * iz[g]), q = Math.max(nx * ix[g + 1], nz * iz[g + 1]);
        d = Math.max(near, Math.min(p, q) * 0.9999);
      }
      const m = d - 0.3 - d * d * 1e-6;
      let j = g * STEPS + n - 1;
      const o = g * STEPS;
      while (j >= o && dist[j] > m) j--;
      if (j < o) return false;
      const s0 = Math.max(y0 < 0 ? y0 / d : y0 / far, v0) - 1e-4, s1 = Math.min(y1 > 0 ? y1 / d : y1 / far, v1) + 1e-4;
      if (s0 > s1) continue; // over or under the view here
      if (los[j] > s0 || his[j] < s1) return false;
    }
    return any;
  }
}
