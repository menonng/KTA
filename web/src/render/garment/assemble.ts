// Pieces (shell.ts) into buffer geometry for the cloth material (material.ts), and the body's
// cover attributes: shared by the protagonist (render/outfit.ts) and the crowd (crowd.ts).
import * as THREE from 'three';
import { COV_SCALE, type Piece } from './shell';
import type { Body } from './body';
import type { Spot } from './loft';

const toI8 = (f: number) => Math.round(Math.max(-1, Math.min(1, f * COV_SCALE)) * 127);

/**
 * One geometry from pieces of one slot. `cov(a, b, t, out)` fills the cover by the slots over it
 * at a body point (8 values, m; -1 none). `uvMap` moves texture coordinates (an atlas row).
 */
export function pieceGeometry(pieces: Piece[], slot: number, cov: (a: number, b: number, t: number, out: Float32Array, spot?: Spot) => void, uvMap?: (u: number, v: number) => [number, number]): THREE.BufferGeometry {
  let nv = 0, ni = 0;
  for (const p of pieces) {
    nv += p.pos.length / 3;
    ni += p.index.length;
  }
  const pos = new Float32Array(nv * 3), nrm = new Int8Array(nv * 3), uv = new Float32Array(nv * 2);
  const bones = new Uint8Array(nv * 4), wts = new Uint8Array(nv * 4);
  const c1 = new Int8Array(nv * 4), c2 = new Int8Array(nv * 4);
  const index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const tmp = new Float32Array(8);
  let o = 0, oi = 0;
  for (const p of pieces) {
    const n = p.pos.length / 3;
    for (let i = 0; i < n; i++) {
      const k = o + i;
      pos.set([p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]], k * 3);
      for (let j = 0; j < 3; j++) nrm[k * 3 + j] = Math.round(p.nrm[i * 3 + j] * 127);
      const [u, v] = uvMap ? uvMap(p.uv[i * 2], p.uv[i * 2 + 1]) : [p.uv[i * 2], p.uv[i * 2 + 1]];
      uv[k * 2] = u;
      uv[k * 2 + 1] = v;
      // Three bones; the fourth index carries the slot (weight 0).
      const ws = p.wts[i * 4] + p.wts[i * 4 + 1] + p.wts[i * 4 + 2] || 1;
      for (let j = 0; j < 3; j++) {
        bones[k * 4 + j] = p.bones[i * 4 + j];
        wts[k * 4 + j] = Math.round((p.wts[i * 4 + j] / ws) * 255);
      }
      bones[k * 4 + 3] = slot;
      wts[k * 4 + 3] = 0;
      cov(p.ia[i], p.ib[i], p.t[i], tmp, p.spots?.[i]);
      for (let j = 0; j < 4; j++) {
        c1[k * 4 + j] = toI8(tmp[j]);
        c2[k * 4 + j] = toI8(tmp[4 + j]);
      }
    }
    for (const x of p.index) index[oi++] = x + o;
    o += n;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aBones', new THREE.BufferAttribute(bones, 4, false));
  g.setAttribute('aWeights', new THREE.BufferAttribute(wts, 4, true));
  g.setAttribute('aCov', new THREE.BufferAttribute(c1, 4, true));
  g.setAttribute('aCov2', new THREE.BufferAttribute(c2, 4, true));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);
  return g;
}

/** A welded-body field at a point on an edge (a, b, t). */
export const at = (f: Float32Array, a: number, b: number, t: number) => f[a] * (1 - t) + f[b] * t;

/** Per original vertex of the body's LOD geometry: 8 cover values (from welded fields) as int8 attributes. */
export function bodyCover(body: Body, slots: (Float32Array | null)[], bare: Float32Array | null): { c1: THREE.BufferAttribute; c2: THREE.BufferAttribute; bare: THREE.BufferAttribute } {
  const n = body.nv;
  const c1 = new Int8Array(n * 4).fill(-127), c2 = new Int8Array(n * 4).fill(-127), b = new Int8Array(n).fill(-127);
  for (let i = 0; i < n; i++) {
    const w = body.vmap[i];
    for (let s = 0; s < 8; s++) {
      const f = slots[s];
      if (!f) continue;
      (s < 4 ? c1 : c2)[i * 4 + (s & 3)] = toI8(f[w]);
    }
    if (bare) b[i] = toI8(bare[w]);
  }
  return { c1: new THREE.BufferAttribute(c1, 4, true), c2: new THREE.BufferAttribute(c2, 4, true), bare: new THREE.BufferAttribute(b, 1, true) };
}

/** Attach cloth meshes as children of a people mesh, drawing the same instances (shared instance attributes). */
export function attach(parent: THREE.InstancedMesh, geo: THREE.BufferGeometry, mat: THREE.Material, depth: THREE.Material): THREE.InstancedMesh {
  const pg = parent.geometry;
  for (const k of ['aAnimI', 'aLook', 'aUpI', 'aWear']) {
    const a = pg.getAttribute(k);
    if (a) geo.setAttribute(k, a);
  }
  const m = new THREE.InstancedMesh(geo, mat, parent.instanceMatrix.count);
  m.instanceMatrix = parent.instanceMatrix;
  m.count = parent.count;
  m.frustumCulled = false;
  m.castShadow = parent.castShadow;
  m.receiveShadow = true;
  m.customDepthMaterial = depth;
  m.matrixAutoUpdate = false;
  parent.add(m);
  return m;
}

const EACH = ['aAnimI', 'aLook', 'aUpI', 'aWear'];

/**
 * One slot of a crowd's wardrobe as a child of a people mesh, drawn only for those who wear it: with
 * the whole wardrobe in one mesh everybody carried all eight pieces through the vertex shader (13,500
 * triangles a person), most of them folded away. `gather` copies the wearers' instances out each frame.
 */
export function attachWorn(parent: THREE.InstancedMesh, geo: THREE.BufferGeometry, mat: THREE.Material, depth: THREE.Material, slot: number): THREE.InstancedMesh {
  const m = attach(parent, geo, mat, depth), n = parent.instanceMatrix.count;
  const own = (k: number) => new THREE.InstancedBufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
  const from: THREE.BufferAttribute[] = [parent.instanceMatrix], to: THREE.InstancedBufferAttribute[] = [own(16)];
  for (const k of EACH) {
    const a = parent.geometry.getAttribute(k) as THREE.BufferAttribute | undefined;
    if (!a) continue;
    from.push(a);
    to.push(own(a.itemSize));
    geo.setAttribute(k, to[to.length - 1]);
  }
  m.instanceMatrix = to[0];
  m.count = 0;
  m.userData.worn = { slot, from, to } satisfies Worn;
  return m;
}

export interface Worn {
  slot: number;
  from: THREE.BufferAttribute[];
  to: THREE.InstancedBufferAttribute[];
}
