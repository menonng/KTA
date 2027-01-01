// The core's state after its set-up, made at build time.
//
// Every start used to lay the whole map out again in the browser (kta_core::WorldBoot: levels, props,
// stations, walking grids; 10-15 s), and always came to the same bytes. So the build runs that set-up
// once in Node with the same wasm file and keeps the memory it leaves: the game copies it into its own
// fresh instance (src/corestate.ts). Only valid for exactly this wasm binary and these data files.
//
// What is kept: the memory as pieces of PIECE bytes, each split into its four byte planes (numbers of
// the same kind lie next to each other then) and gzipped; pieces of nothing but zeros are left out.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

export const PIECE = 8 << 20;
/** As many people as any tier or custom setting asks for (src/main.ts CROWD_POOL); the game keeps the first ones. */
const PEOPLE = 4096;
const SEED = 20261127;
const squeeze = promisify(gzip);

/** As loadTerrain and terrainForCore (src/render/terrain.ts) hand the land to the core. */
function land(file) {
  const b = readFileSync(file), dv = new DataView(b.buffer, b.byteOffset, b.length);
  if (dv.getUint32(0, true) !== 0x5441544b) throw new Error('terrain: not a KTAT file');
  const nx = dv.getUint32(20, true), nz = dv.getUint32(24, true), n = nx * nz, unit = dv.getFloat32(28, true);
  const head = new Float32Array([dv.getFloat32(8, true), dv.getFloat32(12, true), dv.getFloat32(16, true), nx, nz]);
  let at = 36 + n * 2;
  const bits = (n + 7) >> 3;
  if (b.length >= at + 4 + bits && dv.getUint32(at, true) === 0x52564952) at += 4 + bits;
  const deep = b.length >= at + 8 && dv.getUint32(at, true) === 0x50454544 ? Math.min(dv.getUint32(at + 4, true), Math.floor((b.length - at - 8) / 6)) : 0;
  const t = new Float32Array(n + deep * 2);
  for (let i = 0; i < n; i++) t[i] = dv.getUint16(36 + i * 2, true) * unit;
  for (let i = 0; i < deep; i++) {
    t[n + i * 2] = dv.getUint32(at + 8 + i * 6, true);
    t[n + i * 2 + 1] = dv.getInt16(at + 12 + i * 6, true) * unit;
  }
  return [head, t];
}

/** What the heap holds free is full of what was there before: zeros pack to nothing. */
function wipe(wasm) {
  const held = [];
  for (let size = 4 << 20; size >= 64; size >>= 1)
    for (let more = true; more; ) {
      const was = wasm.memory.buffer.byteLength, p = wasm.__wbindgen_malloc(size, 8) >>> 0;
      held.push(p, size);
      new Uint8Array(wasm.memory.buffer, p, size).fill(0);
      more = wasm.memory.buffer.byteLength === was;
    }
  for (let i = 0; i < held.length; i += 2) wasm.__wbindgen_free(held[i], held[i + 1], 8);
}

/**
 * Set the map `id` up and return { ptr, bytes, people, pieces: [[index, Buffer]] }.
 * `map`: its joined tiles (packfiles.mjs `container`); `plans`: the ready stations' plans as one JSON array.
 */
export async function bakeCore({ web, id, map, plans }) {
  const data = (f) => join(web, 'public/data', `${id}.${f}`), json = (f) => JSON.parse(readFileSync(data(f), 'utf8'));
  const core = await import(pathToFileURL(join(web, 'src/wasm/kta_wasm.js')).href);
  const wasm = core.initSync({ module: readFileSync(join(web, 'src/wasm/kta_wasm_bg.wasm')) });
  const boot = new core.GameBoot(new Uint8Array(map), SEED, PEOPLE);
  const [head, t] = land(data('terrain.bin'));
  boot.set_land(head, t);
  const bad = plans && boot.set_stations(plans);
  if (bad) console.warn('station plans left out:', bad);
  boot.set_streams(new Float32Array(json('streams.json').flat));
  const real = json('realuse.json');
  boot.set_real_uses(new Float32Array(real.flat));
  boot.set_grounds(new Float32Array(real.grounds ?? []));
  while (!boot.step());
  const game = boot.finish();
  game.set_terrain(head, t);
  game.settle_signs(new Float32Array(json('complexes.json').flat ?? []), new Float32Array(json('uses.json').restyle ?? []), new Float32Array(json('campus.json').flat ?? []));
  wipe(wasm);
  const mem = new Uint8Array(wasm.memory.buffer), jobs = [];
  for (let at = 0; at < mem.length; at += PIECE) {
    const from = mem.subarray(at, Math.min(mem.length, at + PIECE)), q = from.length >> 2;
    const words = new Uint32Array(from.buffer, from.byteOffset, q);
    if (words.every((w) => w === 0)) continue;
    const to = new Uint8Array(from.length);
    for (let i = 0; i < q; i++) {
      const w = words[i];
      to[i] = w;
      to[q + i] = w >>> 8;
      to[2 * q + i] = w >>> 16;
      to[3 * q + i] = w >>> 24;
    }
    jobs.push(squeeze(to, { level: 7 }).then((z) => [at / PIECE, z]));
  }
  return { ptr: game.__wbg_ptr >>> 0, bytes: mem.length, people: PEOPLE, pieces: await Promise.all(jobs) };
}
