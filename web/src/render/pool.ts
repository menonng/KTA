// Many still meshes of one material, drawn as one.
//
// The city's building chunks are 1,300 meshes, 350 of them in the picture at a time, all of the same
// material and none of them turned or moved; each cost a full round of three.js's draw (program,
// uniforms, vertex arrays) and one of the driver's. Here their vertices live in shared buffers
// ("pages"), each mesh a range of one. The meshes stay in the scene, tested against the view, the
// walls and the stair wells one by one as before; when three.js comes to the first of a page, all
// those that passed the test go to the graphics card, a page and a ring of distance in one call (WEBGL_multi_draw; one
// by one with nothing set in between where a browser lacks it), nearest first. What is drawn is the
// same. The sun's shadows draw them one at a time (three.js tests and draws them in one go there).
// Off: ?nopool.
import * as THREE from 'three';

/** Rings round the eye (m, squared): each is drawn before the next, or far walls would be shaded and then painted over. */
const RINGS = [70, 160, 380, Infinity].map((d) => d * d);

/** A vertex attribute: numbers per vertex, and the kind of array. */
export interface Attr { size: number; array: 'f32' | 'i8' | 'u8' | 'u16'; norm?: boolean }
const BYTES = { f32: 4, i8: 1, u8: 1, u16: 2 } as const;

/** Free room of a page: [start, length], in order. */
class Room {
  private free: [number, number][];
  constructor(readonly size: number) {
    this.free = [[0, size]];
  }
  take(n: number): number {
    for (let i = 0; i < this.free.length; i++) {
      const f = this.free[i];
      if (f[1] < n) continue;
      const at = f[0];
      f[0] += n;
      f[1] -= n;
      if (!f[1]) this.free.splice(i, 1);
      return at;
    }
    return -1;
  }
  give(at: number, n: number) {
    if (!n) return;
    let i = 0;
    while (i < this.free.length && this.free[i][0] < at) i++;
    this.free.splice(i, 0, [at, n]);
    if (i + 1 < this.free.length && at + n === this.free[i + 1][0]) this.free[i][1] += this.free.splice(i + 1, 1)[0][1];
    if (i > 0 && this.free[i - 1][0] + this.free[i - 1][1] === at) this.free[i - 1][1] += this.free.splice(i, 1)[0][1];
  }
}

interface Page {
  geo: THREE.BufferGeometry;
  verts: Room;
  inds: Room;
  /** This draw's meshes. */
  list: Part[];
  /** ...and how many of them are out. */
  done: number;
  pool: Pool;
}
interface Part {
  page: Page;
  v: number;
  nv: number;
  i: number;
  ni: number;
  /** Middle of its bounds. */
  at: THREE.Vector3;
  d: number;
}
const partOf = new WeakMap<THREE.Object3D, Part>();

type Direct = (camera: THREE.Camera, scene: THREE.Scene | null, geometry: THREE.BufferGeometry, material: THREE.Material, object: THREE.Object3D, group: { start: number; count: number } | null) => void;
type Multi = { multiDrawElementsWEBGL(mode: number, counts: Int32Array, co: number, type: number, offsets: Int32Array, oo: number, n: number): void };

let gl: WebGL2RenderingContext | null = null;
let multi: Multi | null = null;
/** The parts the next drawElements stands for. */
let run: Part[] | null = null;
const part: Part[] = [];
let counts = new Int32Array(512), offsets = new Int32Array(512);
const pages = new Set<Page>();
/** The picture being drawn: its frustum (the first one three.js tests with), its camera. */
let view: THREE.Frustum | null = null, open = false, eye: THREE.Camera | null = null;
/** (`on`: debug, off draws them one by one) */
export const poolStats = { on: true, parts: 0, pages: 0, calls: 0, joined: 0 };

/** Set up once: `scene`'s draws by `renderer`. After the culls that hang on Frustum.intersectsObject. */
export function installPool(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  if (new URLSearchParams(location.search).has('nopool')) return;
  gl = renderer.getContext() as WebGL2RenderingContext;
  multi = gl.getExtension('WEBGL_multi_draw') as Multi | null;
  const before = scene.onBeforeRender, after = scene.onAfterRender;
  scene.onBeforeRender = (...a) => {
    before.apply(scene, a);
    for (const p of pages) (p.list.length = 0), (p.pool.drawn = false);
    view = null;
    open = true;
    eye = a[2] as THREE.Camera;
  };
  scene.onAfterRender = (...a) => {
    open = false;
    after.apply(scene, a);
  };
  const was = THREE.Frustum.prototype.intersectsObject;
  THREE.Frustum.prototype.intersectsObject = function (this: THREE.Frustum, o: THREE.Object3D) {
    if (open) view ??= this;
    if (!was.call(this, o as THREE.Mesh)) return false;
    if (open && view === this) {
      const p = partOf.get(o);
      if (p) p.page.list.push(p);
    }
    return true;
  };
  const one = gl.drawElements;
  gl.drawElements = function (this: WebGL2RenderingContext, mode: number, count: number, type: number, offset: number) {
    if (!run) return one.call(this, mode, count, type, offset);
    const n = run.length;
    if (n > counts.length) (counts = new Int32Array(n * 2)), (offsets = new Int32Array(n * 2));
    for (let i = 0; i < n; i++) (counts[i] = run[i].ni), (offsets[i] = run[i].i * 4);
    if (multi) multi.multiDrawElementsWEBGL(mode, counts, 0, type, offsets, 0, n);
    else for (let i = 0; i < n; i++) one.call(this, mode, counts[i], type, offsets[i]);
  };
  const r = renderer as unknown as { renderBufferDirect: Direct };
  const direct = r.renderBufferDirect;
  r.renderBufferDirect = function (camera, sc, geometry, material, object, group) {
    const p = partOf.get(object);
    // (a draw by itself, the shadow pass or a tool's: its own range of the page)
    if (!p || !open || !poolStats.on || sc !== scene || camera !== eye || p.page.geo === geometry) return direct.call(this, camera, sc, geometry, material, object, group);
    const pool = p.page.pool;
    if (pool.drawn) return;
    pool.drawn = true;
    const e = camera.matrixWorld.elements;
    for (const g of pool.pages) {
      for (const q of g.list) q.d = (q.at.x - e[12]) ** 2 + (q.at.y - e[13]) ** 2 + (q.at.z - e[14]) ** 2;
      g.list.sort((a, b) => a.d - b.d);
      g.done = 0;
    }
    try {
      for (const ring of RINGS)
        for (const g of pool.pages) {
          const l = g.list;
          let ni = 0;
          part.length = 0;
          while (g.done < l.length && l[g.done].d < ring) (ni += l[g.done].ni), part.push(l[g.done++]);
          if (!ni) continue;
          g.geo.setDrawRange(0, ni);
          run = part;
          poolStats.calls++;
          poolStats.joined += part.length;
          direct.call(this, camera, sc, g.geo, material, object, null);
          run = null;
        }
    } finally {
      run = null;
    }
  };
}

/** One kind of mesh kept in pages. */
export class Pool {
  readonly pages: Page[] = [];
  drawn = false;
  /** `verts`: vertices a page holds (and twice as many indices). */
  constructor(private readonly layout: Record<string, Attr>, private readonly verts = 1 << 17) {}

  private page(): Page {
    const VERTS = this.verts, INDS = VERTS * 2, c = gl!, geo = new THREE.BufferGeometry();
    // (written through a target three.js does not keep track of)
    const make = (bytes: number) => {
      const b = c.createBuffer()!;
      c.bindBuffer(c.COPY_WRITE_BUFFER, b);
      c.bufferData(c.COPY_WRITE_BUFFER, bytes, c.STATIC_DRAW);
      return b;
    };
    const kind = { f32: c.FLOAT, i8: c.BYTE, u8: c.UNSIGNED_BYTE, u16: c.UNSIGNED_SHORT };
    for (const k in this.layout) {
      const a = this.layout[k], n = BYTES[a.array];
      geo.setAttribute(k, new THREE.GLBufferAttribute(make(VERTS * a.size * n), kind[a.array] as THREE.AttributeGPUType, a.size, n as 1 | 2 | 4, VERTS, a.norm) as unknown as THREE.BufferAttribute);
    }
    // (the target a buffer is first bound to is what it may be for good: one begun as anything but an index is
    // refused as one by the browser, and every wall drawn from it is missing. Out of three.js's vertex array.)
    const was = c.getParameter(c.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null, ib = c.createBuffer()!;
    c.bindVertexArray(null);
    c.bindBuffer(c.ELEMENT_ARRAY_BUFFER, ib);
    c.bufferData(c.ELEMENT_ARRAY_BUFFER, INDS * 4, c.STATIC_DRAW);
    c.bindBuffer(c.ELEMENT_ARRAY_BUFFER, null);
    c.bindVertexArray(was);
    geo.setIndex(new THREE.GLBufferAttribute(ib, c.UNSIGNED_INT, 1, 4, INDS) as unknown as THREE.BufferAttribute);
    c.bindBuffer(c.COPY_WRITE_BUFFER, null);
    const p: Page = { geo, verts: new Room(VERTS), inds: new Room(INDS), list: [], done: 0, pool: this };
    this.pages.push(p);
    pages.add(p);
    poolStats.pages++;
    return p;
  }

  /** Put a mesh's vertices in a page: its geometry (bounds are the caller's), or null when there is no pool. */
  put(arrays: Record<string, ArrayBufferView>, index: ArrayLike<number>): THREE.BufferGeometry | null {
    if (!gl) return null;
    const first = Object.keys(this.layout)[0], a0 = this.layout[first];
    const nv = arrays[first].byteLength / (a0.size * BYTES[a0.array]), ni = index.length;
    if (nv > this.verts || ni > this.verts * 2 || !ni) return null;
    let page: Page | null = null, v = -1, i = -1;
    for (const p of this.pages) {
      v = p.verts.take(nv);
      if (v < 0) continue;
      i = p.inds.take(ni);
      if (i >= 0) {
        page = p;
        break;
      }
      p.verts.give(v, nv);
    }
    if (!page) {
      page = this.page();
      v = page.verts.take(nv);
      i = page.inds.take(ni);
    }
    const c = gl, geo = new THREE.BufferGeometry();
    for (const k in this.layout) {
      const a = this.layout[k], at = page.geo.getAttribute(k);
      c.bindBuffer(c.COPY_WRITE_BUFFER, (at as unknown as THREE.GLBufferAttribute).buffer);
      c.bufferSubData(c.COPY_WRITE_BUFFER, v * a.size * BYTES[a.array], arrays[k] as ArrayBufferView<ArrayBuffer>);
      geo.setAttribute(k, at);
    }
    const idx = new Uint32Array(ni);
    for (let j = 0; j < ni; j++) idx[j] = index[j] + v;
    c.bindBuffer(c.COPY_WRITE_BUFFER, (page.geo.index as unknown as THREE.GLBufferAttribute).buffer);
    c.bufferSubData(c.COPY_WRITE_BUFFER, i * 4, idx);
    c.bindBuffer(c.COPY_WRITE_BUFFER, null);
    geo.setIndex(page.geo.index);
    geo.setDrawRange(i, ni);
    geo.userData.noSplit = true;
    geo.userData.part = { page, v, nv, i, ni, at: new THREE.Vector3(), d: 0 } satisfies Part;
    return geo;
  }

  /** `mesh` is drawn from its page (its geometry is one of `put`'s, with its bounds set; no turn or shift). */
  join(mesh: THREE.Mesh) {
    const p = mesh.geometry.userData.part as Part | undefined;
    if (!p) return;
    p.at.copy(mesh.geometry.boundingSphere!.center);
    partOf.set(mesh, p);
    poolStats.parts++;
  }

  /** Give a mesh's room back (true), or say it was never in a page. */
  drop(mesh: THREE.Mesh): boolean {
    const g = mesh.geometry, p = g.userData.part as Part | undefined;
    if (!p) return false;
    p.page.verts.give(p.v, p.nv);
    p.page.inds.give(p.i, p.ni);
    partOf.delete(mesh);
    // (three.js would delete the shared buffers with the geometry)
    for (const k of Object.keys(g.attributes)) g.deleteAttribute(k);
    g.setIndex(null);
    g.dispose();
    poolStats.parts--;
    return true;
  }
}
