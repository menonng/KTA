import type { GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DefaultLoadingManager } from 'three';

/** public/ name -> its hashed copy, written into index.html by a build (none in the dev server and the check pages). */
const PACKED = (globalThis as { __packed?: Record<string, string> }).__packed ?? {};

/** Where a file under public/ is to be fetched from: its hashed copy in a build (scripts/packfiles.mjs), else itself. */
export const packed = (name: string) => PACKED[name] ?? name;
/** Whether the build holds a copy of `name` (some, like a region's joined tiles, exist nowhere else). */
export const isPacked = (name: string) => name in PACKED;

// Binary assets stored gzip-compressed (*.binz): the static host serves them as they are,
// the browser inflates them. A server that already sent them decoded (Content-Encoding)
// hands over plain bytes, recognised by the missing gzip magic number.
export async function fetchBinz(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const buf = await r.arrayBuffer();
  const b = new Uint8Array(buf, 0, 2);
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf;
  const ds = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(ds).arrayBuffer();
}

/** A glTF binary under public/ (its gzipped copy where the build made one), counted on the loading screen like the loader's own files. */
export async function loadGlb(loader: GLTFLoader, name: string): Promise<GLTF> {
  DefaultLoadingManager.itemStart(name);
  try {
    return await loader.parseAsync(await fetchBinz(packed(name)), 'models/');
  } finally {
    DefaultLoadingManager.itemEnd(name);
  }
}
