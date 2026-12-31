// The geometry of a planned station made at build time (tools/checks/stationbake.mjs) instead of on
// the spot: the same meshes render/station.ts planRun makes (one per material and 64 m cell, by
// name), indexed and packed with meshopt. Materials, painted signs, gates, screen doors and trains
// stay the page's own. Behind ?baked while it is tried out.
//
// File: 'KSB1', u32 length of the head, the head as JSON (`Head`), then the packed streams; the whole gzipped.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export interface BakedMesh {
  /** The material's key, and its draw order. */
  n: string;
  o: number;
  /** Over the street (stations with platforms in the open). */
  u: number;
  /** Vertices, indices, the corner its positions are counted from. */
  v: number;
  i: number;
  c: [number, number, number];
  /** Streams [offset, length]: position, normal, uv, aRef (0 bytes: none), index. */
  s: [number, number][];
}
interface Head { meshes: BakedMesh[] }
export interface Baked { head: Head; data: Uint8Array; bytes: number }

export async function loadBaked(url: string): Promise<Baked | null> {
  const [r] = await Promise.all([fetch(url), MeshoptDecoder.ready]);
  if (!r.ok) return null;
  // (the file is gzip as well: meshopt leaves it well packed, and hosts send .bin as it is)
  const open = new Response(r.body!.pipeThrough(new DecompressionStream('gzip')));
  return readBaked(new Uint8Array(await open.arrayBuffer()));
}

export function readBaked(b: Uint8Array): Baked | null {
  if (b.length < 8 || String.fromCharCode(...b.subarray(0, 4)) !== 'KSB1') return null;
  const n = new DataView(b.buffer, b.byteOffset).getUint32(4, true);
  return { head: JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))) as Head, data: b.subarray(8 + n), bytes: b.length };
}

/** Mesh m of the file as a geometry in map metres. */
export function bakedGeometry(b: Baked, m: BakedMesh): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const get = (k: number, size: number, mode: string, filter?: string) => {
    const to = new Uint8Array(m.v * size), [o, l] = m.s[k];
    MeshoptDecoder.decodeGltfBuffer(to, m.v, size, b.data.subarray(o, o + l), mode, filter);
    return to.buffer;
  };
  const p = new Float32Array(get(0, 12, 'ATTRIBUTES', 'EXPONENTIAL')), [x, y, z] = m.c;
  for (let i = 0; i < p.length; i += 3) {
    p[i] += x;
    p[i + 1] += y;
    p[i + 2] += z;
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  // (three of the four numbers of a stride of 8 bytes)
  g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(get(1, 8, 'ATTRIBUTES', 'OCTAHEDRAL')), 4, true));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(get(2, 8, 'ATTRIBUTES', 'EXPONENTIAL')), 2));
  if (m.s[3][1]) g.setAttribute('aRef', new THREE.BufferAttribute(new Float32Array(get(3, 16, 'ATTRIBUTES')), 4));
  const w = m.v > 65535 ? 4 : 2, idx = new Uint8Array(m.i * w), [o, l] = m.s[4];
  MeshoptDecoder.decodeGltfBuffer(idx, m.i, w, b.data.subarray(o, o + l), 'TRIANGLES');
  g.setIndex(new THREE.BufferAttribute(w === 4 ? new Uint32Array(idx.buffer) : new Uint16Array(idx.buffer), 1));
  return g;
}
