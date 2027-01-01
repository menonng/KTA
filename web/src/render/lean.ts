// Vertex data that is only ever drawn does not need its copy in page memory once it is on the
// GPU: the copy is let go at upload. (A lost WebGL context reloads the page: platform/glcontext.ts.)
import * as THREE from 'three';

type Attr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;

const EMPTY = new Float32Array(0);

function drop(this: { array: unknown }) {
  // (an empty array, not null: three reads `array.length` in a few places)
  this.array = EMPTY;
}

/**
 * Lets the geometry's arrays go once each is uploaded. Only for static geometry nothing reads
 * again: no raycasts, no merging, no edits, no clone. Its bounds are worked out here, while the
 * positions are still there.
 */
export function dropAfterUpload(g: THREE.BufferGeometry) {
  if (!g.boundingSphere) g.computeBoundingSphere();
  if (!g.boundingBox) g.computeBoundingBox();
  const seen = new Set<object>();
  const one = (a: Attr | null | undefined) => {
    if (!a) return;
    const holder = (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data : (a as THREE.BufferAttribute);
    if (seen.has(holder)) return;
    seen.add(holder);
    (holder as unknown as { onUploadCallback: () => void }).onUploadCallback = drop;
  };
  for (const name of Object.keys(g.attributes)) one(g.attributes[name] as Attr);
  one(g.index);
}

/** `dropAfterUpload` for every mesh under `root`. */
export function dropTreeAfterUpload(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.geometry) dropAfterUpload(m.geometry);
  });
}

/**
 * Side of a map cell for cut-up static geometry, m. Large enough that a view to the far plane
 * (1.6 km on 높음) meets about a dozen pieces of a layer, not fifty: in WebGL each piece is a
 * draw call, and those cost more than the vertices saved by a finer cut.
 */
const CELL = 512;

type TA = Float32Array | Uint32Array | Uint16Array | Uint8Array | Int32Array | Int16Array | Int8Array;

/**
 * A map-wide static geometry cut into square cells of `cell` m (each triangle by its centroid),
 * so the view culls each piece on its own and only the pieces that are ever seen go to the GPU.
 * One mesh over the whole map is drawn whole every frame and in every shadow pass, wherever
 * the camera is. Indexed input stays indexed; every attribute keeps its type. Groups and morph
 * targets are not carried. A geometry within one cell is returned as it is.
 */
export function splitByCell(g: THREE.BufferGeometry, cell = CELL): THREE.BufferGeometry[] {
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  if (!pos || (pos as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) return [g];
  const index = g.getIndex();
  const ia = index ? (index.array as TA) : null;
  const pa = pos.array as TA;
  const nt = Math.floor((ia ? ia.length : pos.count) / 3);
  if (!nt) return [g];
  // each triangle's cell
  const slotOf = new Map<number, number>();
  const triSlot = new Int32Array(nt);
  const counts: number[] = [];
  for (let t = 0; t < nt; t++) {
    const a = (ia ? ia[t * 3] : t * 3) * 3, b = (ia ? ia[t * 3 + 1] : t * 3 + 1) * 3, c = (ia ? ia[t * 3 + 2] : t * 3 + 2) * 3;
    const kx = Math.floor((pa[a] + pa[b] + pa[c]) / 3 / cell), kz = Math.floor((pa[a + 2] + pa[b + 2] + pa[c + 2]) / 3 / cell);
    const key = (kx + 32768) * 65536 + (kz + 32768);
    let s = slotOf.get(key);
    if (s === undefined) {
      s = counts.length;
      slotOf.set(key, s);
      counts.push(0);
    }
    triSlot[t] = s;
    counts[s]++;
  }
  if (counts.length === 1) return [g];
  // triangles listed by cell
  const start = new Int32Array(counts.length + 1);
  for (let s = 0; s < counts.length; s++) start[s + 1] = start[s] + counts[s];
  const fill = start.slice(0, counts.length);
  const order = new Int32Array(nt);
  for (let t = 0; t < nt; t++) order[fill[triSlot[t]]++] = t;
  const names = Object.keys(g.attributes);
  const remap = ia ? new Int32Array(pos.count).fill(-1) : null;
  const out: THREE.BufferGeometry[] = [];
  for (let s = 0; s < counts.length; s++) {
    const n = counts[s];
    const o = new THREE.BufferGeometry();
    // the piece's vertices, in the order its triangles use them
    let verts: Int32Array;
    if (ia && remap) {
      const used: number[] = [];
      const idx = new Uint32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const t = order[start[s] + i];
        for (let k = 0; k < 3; k++) {
          const v = ia[t * 3 + k];
          let w = remap[v];
          if (w < 0) {
            w = used.length;
            remap[v] = w;
            used.push(v);
          }
          idx[i * 3 + k] = w;
        }
      }
      for (const v of used) remap[v] = -1;
      verts = Int32Array.from(used);
      o.setIndex(new THREE.BufferAttribute(used.length < 65536 ? Uint16Array.from(idx) : idx, 1));
    } else {
      verts = new Int32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const t = order[start[s] + i];
        verts[i * 3] = t * 3;
        verts[i * 3 + 1] = t * 3 + 1;
        verts[i * 3 + 2] = t * 3 + 2;
      }
    }
    for (const name of names) {
      const a = g.getAttribute(name) as THREE.BufferAttribute;
      const from = a.array as TA, sz = a.itemSize;
      const to = new (from.constructor as new (n: number) => TA)(verts.length * sz);
      for (let i = 0; i < verts.length; i++) {
        const f = verts[i] * sz;
        for (let k = 0; k < sz; k++) to[i * sz + k] = from[f + k];
      }
      o.setAttribute(name, new THREE.BufferAttribute(to, sz, a.normalized));
    }
    o.computeBoundingSphere();
    out.push(o);
  }
  return out;
}

/**
 * Line segments (x, y, z per end, two ends per segment) listed by square cells of `cell` m, each
 * segment by its mid-point: one array per cell, for one culled `LineSegments` each.
 */
export function splitSegmentsByCell(seg: Float32Array, cell = CELL): Float32Array[] {
  const n = Math.floor(seg.length / 6);
  const slotOf = new Map<number, number>();
  const slot = new Int32Array(n);
  const counts: number[] = [];
  for (let i = 0; i < n; i++) {
    const kx = Math.floor((seg[i * 6] + seg[i * 6 + 3]) / 2 / cell), kz = Math.floor((seg[i * 6 + 2] + seg[i * 6 + 5]) / 2 / cell);
    const key = (kx + 32768) * 65536 + (kz + 32768);
    let s = slotOf.get(key);
    if (s === undefined) {
      s = counts.length;
      slotOf.set(key, s);
      counts.push(0);
    }
    slot[i] = s;
    counts[s]++;
  }
  if (counts.length <= 1) return [seg];
  const out = counts.map((c) => new Float32Array(c * 6));
  const fill = new Int32Array(counts.length);
  for (let i = 0; i < n; i++) {
    const s = slot[i];
    out[s].set(seg.subarray(i * 6, i * 6 + 6), fill[s]);
    fill[s] += 6;
  }
  return out;
}

/**
 * Instances of one geometry as one `InstancedMesh` per square map cell (each instance by its
 * translation), each with its own bounds: an instanced mesh over the whole map is drawn whole
 * wherever the camera is.
 */
export function instancedByCell(geo: THREE.BufferGeometry, mat: THREE.Material, items: { m: THREE.Matrix4; c?: THREE.Color }[], cell = CELL * 2): THREE.InstancedMesh[] {
  const by = new Map<number, { m: THREE.Matrix4; c?: THREE.Color }[]>();
  for (const it of items) {
    const e = it.m.elements;
    const key = (Math.floor(e[12] / cell) + 32768) * 65536 + (Math.floor(e[14] / cell) + 32768);
    const v = by.get(key);
    if (v) v.push(it);
    else by.set(key, [it]);
  }
  const out: THREE.InstancedMesh[] = [];
  for (const list of by.values()) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => {
      im.setMatrixAt(i, it.m);
      if (it.c) im.setColorAt(i, it.c);
    });
    im.computeBoundingSphere();
    im.computeBoundingBox();
    out.push(im);
  }
  return out;
}
