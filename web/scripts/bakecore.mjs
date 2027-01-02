// The core's state after its set-up, made at build time.
//
// Every start used to lay the whole map out again in the browser (kta_core::WorldBoot: levels, props,
// stations, walking grids; 10-15 s), and always came to the same bytes. So the build runs that set-up
// once in Node with the same wasm file and keeps the memory it leaves: the game copies it into its own
// fresh instance (src/corestate.ts). Only valid for exactly this wasm binary and these data files.
//
// What is kept: the memory as pieces of PIECE bytes, gzipped; pieces of nothing but zeros are left out. Before that,
// in every BLOCK of words each word is replaced by its difference from the one `step` before it (the points of an
// outline, the fields of a record repeat at a fixed step; the step that packs best is kept, one byte a block, 0: as
// it is), and the piece is split into its four byte planes. About a fifth smaller than the planes alone.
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

/** Words a step is chosen for (scripts/coreworker.js knows it too). */
const BLOCK = 16384;
const STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 20, 24];

/** The step for each block: the fewest bits by how often each byte comes in each plane. */
function stepsOf(words) {
  const n = new Uint32Array(1024), out = new Uint8Array(Math.ceil(words.length / BLOCK));
  for (let b = 0; b < out.length; b++) {
    const a = b * BLOCK, e = Math.min(words.length, a + BLOCK);
    let best = Infinity;
    for (const d of STEPS) {
      n.fill(0);
      for (let i = a; i < e; i++) {
        const w = d && i - a >= d ? words[i] - words[i - d] : words[i];
        n[w & 255]++, n[256 + ((w >>> 8) & 255)]++, n[512 + ((w >>> 16) & 255)]++, n[768 + (w >>> 24)]++;
      }
      let bits = 0;
      for (let i = 0; i < 1024; i++) if (n[i]) bits -= n[i] * Math.log2(n[i] / (e - a));
      if (!d) bits *= 0.97; // (repeats, which this does not see, are lost in the differences)
      if (bits < best) (best = bits), (out[b] = d);
    }
  }
  return out;
}

/** The steps (one byte a block), then the four byte planes. */
function planes(words, steps) {
  const q = words.length, h = Math.ceil(q / BLOCK), to = new Uint8Array(h + q * 4);
  if (steps) to.set(steps);
  for (let b = 0; b < h; b++) {
    const a = b * BLOCK, e = Math.min(q, a + BLOCK), d = to[b];
    for (let i = a; i < e; i++) {
      const w = d && i - a >= d ? words[i] - words[i - d] : words[i];
      to[h + i] = w, to[h + q + i] = w >>> 8, to[h + 2 * q + i] = w >>> 16, to[h + 3 * q + i] = w >>> 24;
    }
  }
  return to;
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
  const folded = game.fold(); // (walls the game writes again itself: src/corestate.ts)
  wipe(wasm);
  const mem = new Uint8Array(wasm.memory.buffer), jobs = [];
  for (let at = 0; at < mem.length; at += PIECE) {
    const from = mem.subarray(at, Math.min(mem.length, at + PIECE)), q = from.length >> 2;
    const words = new Uint32Array(from.buffer, from.byteOffset, q);
    if (words.every((w) => w === 0)) continue;
    const plain = planes(words, null), steps = stepsOf(words);
    jobs.push(Promise.all([squeeze(plain, { level: 9 }), squeeze(planes(words, steps), { level: 9 })]).then(([p, z]) => [at / PIECE, p.length < z.length ? p : z]));
  }
  return { ptr: game.__wbg_ptr >>> 0, bytes: mem.length, people: PEOPLE, folded, pieces: await Promise.all(jobs) };
}
