// Long builds spread over frames: a build written as a generator that yields between its parts,
// run a little at a time. What it builds is the same as in one go, a few frames later.

/** Time a frame gives to such a build (ms): the part under way always finishes. */
export const SLICE_MS = 1.5;

/** Run `g` for about `ms`; the value it returns once it is done, undefined while it is not. */
export function slice<T>(g: Generator<void, T>, ms = SLICE_MS): { value: T } | undefined {
  const t0 = performance.now();
  do {
    const r = g.next();
    if (r.done) return { value: r.value };
  } while (performance.now() - t0 < ms);
  return undefined;
}

/** Run `g` to its end now. */
export function atOnce<T>(g: Generator<void, T>): T {
  return slice(g, Infinity)!.value;
}
