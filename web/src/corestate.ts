// The core set up ahead of time: a build holds the memory the set-up of the whole map leaves
// (scripts/bakecore.mjs), and the start copies it into the fresh wasm instance instead of laying the
// map out again (10-15 s). index.html starts fetching it before this script is in
// (scripts/packfiles.mjs); a build without it, a lighter map or a failed fetch sets up as ever.
import { Game } from './wasm/kta_wasm';

interface Coming {
  ptr: number;
  bytes: number;
  people: number;
  /** Left out of it, to be written again (kta_core::sim::SegGrid::fold). */
  folded?: boolean;
  pieces: number;
  /** What has come in so far, and who to tell of more. */
  got: ([number, ArrayBuffer] | string)[];
  tell?: () => void;
}
const coming = (globalThis as { __core?: Coming }).__core;

/** Is a baked state on its way that `people` can be taken from? */
export const coreBaked = (people: number) => !!coming && people <= coming.people;

/** The game out of the baked state, with the first `people` of its crowd; null if it did not come whole. */
export async function bakedGame(memory: WebAssembly.Memory, people: number, said: (done: number, of: number) => void): Promise<Game | null> {
  const c = coming!;
  const more = Math.ceil((c.bytes - memory.buffer.byteLength) / 65536);
  if (more > 0) memory.grow(more);
  let n = 0;
  while (n < c.pieces) {
    while (!c.got.length) await new Promise<void>((r) => (c.tell = r));
    const p = c.got.shift()!;
    if (typeof p === 'string') {
      console.warn('baked core:', p);
      return null;
    }
    new Uint8Array(memory.buffer, p[0], p[1].byteLength).set(new Uint8Array(p[1]));
    said(++n, c.pieces);
  }
  const game = (Game as unknown as { __wrap(ptr: number): Game }).__wrap(c.ptr);
  if (c.folded) game.unfold();
  game.keep_crowd(people);
  return game;
}
