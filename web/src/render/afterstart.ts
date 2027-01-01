// What the start need not wait for: a layer builds what stands near the player at once and leaves the
// rest of the map here, a cell at a time; the frames after the first take the jobs up, oldest first.
/** (a generator is taken up where it stopped: render/slices.ts) */
type Job = (() => void) | Generator<void, void>;
const jobs: Job[] = [];
let at = 0;

/** Side of the squares the map's layers are cut into for this (m; the same as render/lean.ts CELL, so no mesh is cut twice). */
export const CUT = 512;
/** What stands this near the start is built before the first frame (m). */
export const FIRST = 420;

export const afterStart = (f: Job) => void jobs.push(f);
/** What stands near the start: at once before the first frame, ahead of the line after it. */
let running = false;
const soon = (f: () => void) => (running ? void jobs.splice(at + 1, 0, f) : f());

/** Jobs for about `ms` (at least one; Infinity: all of them, for tools that look at far places at once). */
export function pumpStart(ms: number): number {
  const t0 = performance.now();
  running = true;
  while (at < jobs.length) {
    const j = jobs[at];
    if (typeof j === 'function') (at++, j());
    else if (j.next().done) at++;
    if (performance.now() - t0 > ms) break;
  }
  running = false;
  if (at >= jobs.length) jobs.length = at = 0;
  return jobs.length - at;
}

/**
 * Things by where they stand: `now` are the numbers of those within FIRST of `from`, the rest goes to
 * `later` square by square, nearest first.
 */
export function nearFirst(n: number, x: (i: number) => number, z: (i: number) => number, from: readonly [number, number], build: (ids: number[]) => void, done?: () => void) {
  const now: number[] = [], cells = new Map<number, { d: number; ids: number[] }>();
  for (let i = 0; i < n; i++) {
    const a = x(i), b = z(i), d = Math.hypot(a - from[0], b - from[1]);
    if (d < FIRST) {
      now.push(i);
      continue;
    }
    const k = Math.floor(a / CUT) * 65536 + Math.floor(b / CUT), c = cells.get(k);
    if (!c) cells.set(k, { d, ids: [i] });
    else (c.ids.push(i), (c.d = Math.min(c.d, d)));
  }
  if (now.length) soon(() => build(now));
  for (const c of [...cells.values()].sort((p, q) => p.d - q.d)) afterStart(() => build(c.ids));
  if (done) afterStart(done);
}
