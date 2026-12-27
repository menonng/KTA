// The streams' channels (render/streams.ts) and the open stretches of the underpasses
// (render/overpass.ts) are open to the sky: ground layers laid over the street
// (parks, plains) leave their openings, and so does what stands on them.
import type { Game } from '../wasm/kta_wasm';

/** Metres past the opening's edge that are cleared too (the parapet and its verge lie there). */
const PAD = 0.7;

/** Which of these points (x, z, ..) lie over a channel. */
export function overStream(game: Game, xz: number[]): Uint8Array {
  return xz.length ? game.stream_over(new Float32Array(xz), PAD) : new Uint8Array(0);
}

/**
 * Takes the cells over a channel out of a block's ground classes (n x n cells of `cell` m from x0, z0),
 * a few rows a step. Returns whether any were.
 */
export function* clearOverStream(game: Game, cls: Uint8Array, n: number, cell: number, x0: number, z0: number): Generator<void, boolean> {
  // is there one near at all? (the narrowest is about 7 m across)
  const far: number[] = [];
  for (let z = 0; z <= n * cell; z += 5) for (let x = 0; x <= n * cell; x += 5) far.push(x0 + x, z0 + z);
  if (!overStream(game, far).some((v) => v)) return false;
  yield;
  const row = new Float32Array(n * 2);
  let any = false;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      row[i * 2] = x0 + (i + 0.5) * cell;
      row[i * 2 + 1] = z0 + (j + 0.5) * cell;
    }
    const o = game.stream_over(row, PAD);
    for (let i = 0; i < n; i++) if (o[i] && cls[j * n + i]) (cls[j * n + i] = 0), (any = true);
    if (j % 6 === 5) yield;
  }
  return any;
}

/** Flat records of `len` numbers (x at `at`, z after it) without those over a channel. */
export function offStream(game: Game, o: ArrayLike<number>, len: number, at: number): number[] {
  const p: number[] = [];
  for (let k = 0; k + len <= o.length; k += len) p.push(o[k + at], o[k + at + 1]);
  const over = overStream(game, p), out: number[] = [];
  for (let k = 0, i = 0; k + len <= o.length; k += len, i++) if (!over[i]) for (let j = 0; j < len; j++) out.push(o[k + j]);
  return out;
}
