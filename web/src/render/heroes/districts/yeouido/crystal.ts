// Towers cut like crystals: an upright block, slices taken off it, a net of panes on every face that is left.
import { cap3, L } from './parts';
import { outward, type Kit, type Pane, type V2, type V3 } from '../../kit';

/** What is kept lies on the side of the plane its normal does not point to. */
export interface Slice {
  n: V3;
  d: number;
}
export interface Facet {
  pts: V3[];
  n: V3;
  /** Number of the slice that made it, -1 a wall, -2 the top. */
  of: number;
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** The slice through three points that takes `off` away. */
export function slice(a: V3, b: V3, c: V3, off: V3): Slice {
  let n = unit(cross(sub(b, a), sub(c, a)));
  if (dot(n, sub(off, a)) < 0) n = [-n[0], -n[1], -n[2]];
  return { n, d: dot(n, a) };
}

/** The faces of the block on `ring` from y0 to y1 once the slices are off, each seen from outside anticlockwise. */
export function cutBlock(ring: V2[], y0: number, y1: number, cuts: Slice[]): Facet[] {
  const r = outward(ring);
  let F: Facet[] = r.map((a, i) => {
    const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { pts: [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], n: [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l], of: -1 };
  });
  F.push({ pts: r.map(([x, z]) => [x, y1, z] as V3), n: [0, 1, 0], of: -2 });
  cuts.forEach((s, id) => {
    const rim: V3[] = [], next: Facet[] = [];
    for (const f of F) {
      const out: V3[] = [];
      f.pts.forEach((p, i) => {
        const q = f.pts[(i + 1) % f.pts.length], a = dot(s.n, p) - s.d, b = dot(s.n, q) - s.d;
        if (a <= 1e-6) out.push(p);
        if ((a < -1e-6 && b > 1e-6) || (a > 1e-6 && b < -1e-6)) {
          const t = a / (a - b), m: V3 = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
          out.push(m), rim.push(m);
        } else if (Math.abs(a) <= 1e-6) rim.push(p);
      });
      if (out.length > 2) next.push({ ...f, pts: out });
    }
    if (rim.length > 2) {
      const c = rim.reduce((a, p) => [a[0] + p[0] / rim.length, a[1] + p[1] / rim.length, a[2] + p[2] / rim.length] as V3, [0, 0, 0] as V3);
      const e = unit(sub(rim[0], c)), g = cross(s.n, e), an = (p: V3) => Math.atan2(dot(sub(p, c), g), dot(sub(p, c), e));
      const pts = rim.sort((p, q) => an(p) - an(q)).filter((p, i, a) => i === 0 || Math.hypot(...sub(p, a[i - 1])) > 1e-3);
      next.push({ pts, n: s.n, of: id });
    }
    F = next;
  });
  return F;
}

/** A net of panes w x h over a facet, its lines level. */
export function net(k: Kit, f: Facet, w: number, h: number, p: Omit<Pane, 'nu' | 'nv'>, y0 = 0) {
  const t = unit([f.n[2], 0, -f.n[0]]), up = 1 / Math.max(0.2, Math.hypot(f.n[0], f.n[2])), o = Math.floor(Math.abs(f.n[0] * 71 + f.n[2] * 37 + f.of * 5)) + 11, s = p.dark === false ? 1 : -1, lw = p.line ?? 0.04;
  const base = Math.min(...f.pts.map((q) => dot(q, t)));
  const uv = (q: V3): V2 => [o + (dot(q, t) - base) / w, ((q[1] - y0) * 1) / h];
  void up;
  // (a fan is right for these: every facet is convex)
  for (let i = 1; i + 1 < f.pts.length; i++) {
    let a = f.pts[0], b = f.pts[i], c = f.pts[i + 1];
    if (dot(cross(sub(b, a), sub(c, a)), f.n) < 0) [b, c] = [c, b];
    k.tri('glass', a, b, c, { col: p.col, aux: [(s * lw) / w, lw / h, p.use ?? 0] }, [uv(a), uv(b), uv(c)]);
  }
}
/** The flat or sloping lid. */
export function lid(k: Kit, f: Facet) {
  cap3(k, 'metal', f.pts, f.n, L([0.32, 0.33, 0.33], 2, 2));
}
/** Is this facet a roof? */
export const isLid = (f: Facet) => f.n[1] > 0.75;

/** Tubes laid criss-cross over a facet, `n` each way, that glow after dark. */
export function lattice(k: Kit, f: Facet, n: number, w: number, day: [number, number, number], night: number) {
  const ys = f.pts.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), t = unit([f.n[2], 0, -f.n[0]]);
  // the facet's two ends at a height
  const at = (y: number): [V3, V3] | null => {
    const x: V3[] = [];
    f.pts.forEach((p, i) => {
      const q = f.pts[(i + 1) % f.pts.length];
      if ((p[1] - y) * (q[1] - y) <= 0 && Math.abs(p[1] - q[1]) > 1e-6) x.push([p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y, p[2] + ((q[2] - p[2]) * (y - p[1])) / (q[1] - p[1])]);
    });
    if (x.length < 2) return null;
    x.sort((a, b) => dot(a, t) - dot(b, t));
    return [x[0], x[x.length - 1]];
  };
  const N = 12;
  for (let i = 0; i < n; i++)
    for (const way of [0, 1]) {
      let last: V3 | null = null;
      for (let j = 0; j <= N; j++) {
        const y = lo + 0.5 + ((hi - lo - 1) * j) / N, e = at(y);
        if (!e) continue;
        let s = (i + 0.5) / n + ((way ? 1 : -1) * (j / N) * 1.2) / n;
        s = Math.min(1, Math.max(0, s));
        const p: V3 = [e[0][0] + (e[1][0] - e[0][0]) * s + f.n[0] * 0.3, y + f.n[1] * 0.3, e[0][2] + (e[1][2] - e[0][2]) * s + f.n[2] * 0.3];
        if (last) k.bar('face', last, p, w, w, { col: day, aux: [0, night, 0] }, f.n);
        last = p;
      }
    }
}
