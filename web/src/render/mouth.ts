// Where a stream opens into the Han (안양천: kta_core::channel `mouths`): the channel and the
// river's bank are two excavations, each drawn only where it is the deeper one. Both are cut along
// the line where they meet by `cutTris`; the river keeps its whole bank to show while the stream's
// channel is not standing (render/hanriver.ts `mouths`, render/streams.ts `setRiver`).

/** What the streams need to know of the river: signed distance to its bank top (m, > 0 over the
 *  river) and the height of its bank and bed. */
export interface RiverShape {
  sdf(x: number, z: number): number;
  floor(x: number, z: number): number;
}

/**
 * Keeps the part of the triangles where `keep(x, y, z)` >= 0. `attrs`: the vertices' arrays with
 * their widths, position first; vertices are added at their ends. `sure(x, z, l)`: 1 or -1 where
 * every point within `l` m is certainly in or out; the rest is split to edges of `size` m, then cut
 * straight across. Returns the new index; stops for breath every 200 triangles.
 */
export function* cutTris(attrs: [number[], number][], idx: number[], keep: (x: number, y: number, z: number) => number, sure: (x: number, z: number, l: number) => number, size: number): Generator<void, number[]> {
  const pos = attrs[0][0], out: number[] = [];
  const memo = new Map<number, number>();
  const f = (i: number) => {
    let v = memo.get(i);
    if (v === undefined) memo.set(i, (v = keep(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])));
    return v;
  };
  const mids = new Map<string, number>();
  /** The vertex at `t` of the edge a-b (shared by the triangles on both sides). */
  const between = (a: number, b: number, t: number) => {
    if (a > b) [a, b, t] = [b, a, 1 - t];
    const key = `${a},${b},${t.toFixed(4)}`;
    let v = mids.get(key);
    if (v === undefined) {
      v = pos.length / 3;
      for (const [d, k] of attrs) for (let j = 0; j < k; j++) d.push(d[a * k + j] + (d[b * k + j] - d[a * k + j]) * t);
      mids.set(key, v);
    }
    return v;
  };
  const len = (a: number, b: number) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]);
  const todo: number[] = [];
  for (let i = idx.length - 1; i >= 0; i--) todo.push(idx[i]);
  for (let n = 1; todo.length; n++) {
    if (n % 200 === 0) yield;
    const a = todo.pop()!, b = todo.pop()!, c = todo.pop()!;
    const ab = len(a, b), bc = len(b, c), ca = len(c, a), l = Math.max(ab, bc, ca);
    const s = sure(pos[a * 3], pos[a * 3 + 2], l);
    if (s > 0) out.push(a, b, c);
    if (s) continue;
    if (l > size) {
      if (l === ab) { const m = between(a, b, 0.5); todo.push(c, m, a, c, b, m); }
      else if (l === bc) { const m = between(b, c, 0.5); todo.push(a, m, b, a, c, m); }
      else { const m = between(c, a, 0.5); todo.push(b, m, c, b, a, m); }
      continue;
    }
    const v = [a, b, c], q = v.map(f), m = q.filter((e) => e >= 0).length;
    if (m === 3) out.push(a, b, c);
    if (m === 0 || m === 3) continue;
    // (round the triangle: the corners in, and the points where its edges cross over)
    const poly: number[] = [];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      if (q[i] >= 0) poly.push(v[i]);
      if (q[i] >= 0 !== q[j] >= 0) poly.push(between(v[i], v[j], q[i] / (q[i] - q[j])));
    }
    for (let i = 1; i + 1 < poly.length; i++) out.push(poly[0], poly[i], poly[i + 1]);
  }
  return out;
}
