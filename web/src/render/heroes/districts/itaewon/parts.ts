// 이태원·한남·녹사평: what several of its buildings have in common.
import * as THREE from 'three';
import { fitOut, type Trade } from '../../trades';
import { room } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const G = (col: RGB, day = 0.1, night = 0.9): Look => ({ col, aux: [day, night, 0] });
export const DARK = rgb(34, 35, 38), PALE = rgb(212, 211, 206), STEEL = rgb(158, 160, 162), GLASS = rgb(96, 112, 124);

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** A net of points (rows of the same length) as one smooth skin; `out` turns it over. `n0`: normals given for the first row. */
export function skin(k: Kit, m: Mat, P: V3[][], l: Look, o: { flip?: boolean; closed?: boolean; n0?: V3[]; uv?: V2[][] } = {}) {
  const R = P.length, C = P[0].length, w = (j: number) => (o.closed ? (j + C) % C : Math.min(C - 1, Math.max(0, j)));
  const N = P.map((r, i) =>
    r.map((_, j) => {
      if (i === 0 && o.n0) return o.n0[j];
      const a = sub(P[i][w(j + 1)], P[i][w(j - 1)]), b = sub(P[Math.min(R - 1, i + 1)][j], P[Math.max(0, i - 1)][j]), n = unit(cross(a, b));
      return (o.flip ? [-n[0], -n[1], -n[2]] : n) as V3;
    }),
  );
  for (let i = 0; i + 1 < R; i++)
    for (let j = 0; j < C - (o.closed ? 0 : 1); j++) {
      const q = w(j + 1), t = (a: [number, number], b: [number, number], c: [number, number]) => {
        const [p0, p1, p2] = [a, b, c].map(([x, y]) => P[x][y]);
        if (Math.hypot(...cross(sub(p1, p0), sub(p2, p0))) < 1e-7) return;
        k.tri(m, p0, p1, p2, l, o.uv ? [o.uv[a[0]][a[1]], o.uv[b[0]][b[1]], o.uv[c[0]][c[1]]] : undefined, [N[a[0]][a[1]], N[b[0]][b[1]], N[c[0]][c[1]]]);
      };
      if (o.flip) t([i, j], [i + 1, q], [i, q]), t([i, j], [i + 1, j], [i + 1, q]);
      else t([i, j], [i, q], [i + 1, q]), t([i, j], [i + 1, q], [i + 1, j]);
    }
}
/** A wall of any outline with holes of any outline (u, y each corner), and their reveals `deep` behind it. */
export function sheet(k: Kit, f: Face, m: Mat, ring: V2[], holes: V2[][], l: Look, o: { d?: number; deep?: number; inner?: Look; m2?: Mat } = {}) {
  const v = (r: V2[]) => r.map(([x, y]) => new THREE.Vector2(x, y)), d = o.d ?? 0, s = new THREE.Shape(v(ring));
  for (const h of holes) s.holes.push(new THREE.Path(v(h)));
  const e = s.extractPoints(1), all = [...e.shape, ...e.holes.flat()];
  for (const t of THREE.ShapeUtils.triangulateShape(e.shape, e.holes)) {
    const p = t.map((i) => all[i]), up = (p[1].x - p[0].x) * (p[2].y - p[0].y) - (p[1].y - p[0].y) * (p[2].x - p[0].x) > 0, q = up ? p : [p[0], p[2], p[1]];
    k.tri(m, f.at(q[0].x, q[0].y, d), f.at(q[1].x, q[1].y, d), f.at(q[2].x, q[2].y, d), l, q.map((c) => [c.x, c.y]) as [V2, V2, V2]);
  }
  if (o.deep) for (const h of holes) liner(k, f, o.m2 ?? m, h, d, d - o.deep, o.inner ?? l);
}
/** The inner sides of a hole from depth d0 back to d1. */
export function liner(k: Kit, f: Face, m: Mat, h: V2[], d0: number, d1: number, l: Look) {
  let a = 0;
  h.forEach((p, i) => (a += p[0] * h[(i + 1) % h.length][1] - h[(i + 1) % h.length][0] * p[1]));
  const r = a > 0 ? h : [...h].reverse();
  r.forEach((p, i) => {
    const q = r[(i + 1) % r.length];
    k.quad(m, f.at(...p, d0), f.at(...q, d0), f.at(...q, d1), f.at(...p, d1), l);
  });
}
/** Hand rail: posts and rails along points (u, y of the floor, d). */
export function rail(k: Kit, f: Face, p: V3[], h: number, l: Look, bars = 3, posts = 1.1) {
  k.detail(() => {
    for (let b = 0; b < bars; b++) f.wire('metal', p.map(([u, y, d]) => [u, y + h - (b * (h - 0.12)) / Math.max(1, bars), d] as V3), b ? 0.022 : 0.05, l);
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i], c = p[i + 1], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / posts));
      for (let j = i ? 1 : 0; j <= n; j++) {
        const t = j / n, u = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t, d = a[2] + (c[2] - a[2]) * t;
        f.box('metal', u - 0.02, u + 0.02, y, y + h, d - 0.02, d + 0.02, l);
      }
    }
  });
}
/** A glass balustrade: a clear sheet with a thin rail on it. */
export function glassRail(k: Kit, f: Face, p: V3[], h: number, l: Look, tint = 0.1) {
  for (let i = 0; i + 1 < p.length; i++) {
    const a = f.at(...p[i]), b = f.at(...p[i + 1]), up = (q: V3): V3 => [q[0], q[1] + h, q[2]];
    for (const [s, e] of [[a, b], [b, a]]) k.quad('pane', s, e, up(e), up(s), { col: [1, 1, 1], aux: [tint, 1, 0] });
  }
  f.wire('metal', p.map(([u, y, d]) => [u, y + h, d] as V3), 0.05, l);
}
/** An air conditioner's outdoor unit against the wall. */
export function cooler(f: Face, u: number, y: number, d = 0, big = false) {
  const w = big ? 0.95 : 0.78, h = big ? 1.25 : 0.56, col = L(rgb(196, 195, 188)), g = L(rgb(66, 68, 70));
  f.box('metal', u - w / 2, u + w / 2, y, y + h, d + 0.08, d + 0.4, col, true);
  for (const c of big ? [0.32, 0.92] : [0.28]) {
    const r = big ? 0.26 : 0.22;
    f.plate('metal', Array.from({ length: 10 }, (_, i) => [u - 0.08 + Math.cos(i * 0.6283) * r, y + c + Math.sin(i * 0.6283) * r] as V2), d + 0.4, d + 0.415, g, g);
  }
}
/** Gear on a flat roof: a stair head, coolers, a tank. */
export function roofGear(k: Kit, f: Face, u: number, d: number, y: number, seed: number, head = true) {
  const R = rng(seed);
  if (head) {
    f.box('conc', u - 2.2, u + 2.2, y, y + 2.7, d - 2, d + 2, L(rgb(168, 166, 160)), true);
    f.box('metal', u - 0.5, u + 0.5, y, y + 2.1, d + 2, d + 2.05, L(rgb(96, 104, 108)));
  }
  for (let i = 0; i < 3; i++) cooler(f, u + 3.4 + i * 1.1, y, d + R() * 0.6, true);
}
/** A plain white-ceilinged floor of offices seen through its glass: one long room, desks and people in it. */
export function officeFloor(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, deep: number, seed: number, trade: Trade = 'office', wall?: RGB) {
  fitOut(k, f, u0, u1, y0, y1, d, [trade], seed, wall);
  void deep;
}
/** An empty lit room with round lamps. */
export function hall(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, deep: number, o: { floor?: RGB; wall?: RGB; ceil?: RGB; lamps?: 'lines' | 'spots' | 'grid' | 'discs' | 'none' } = {}) {
  room(k, f, u0, u1, y0, y1, d, deep, { floor: o.floor ?? rgb(168, 160, 146), wall: o.wall ?? rgb(214, 210, 200), ceil: o.ceil ?? rgb(220, 218, 210), lamps: o.lamps ?? 'discs' });
}
/** Stairs up along the wall from u0 to u1 (either way), between depths d0 and d1. */
export function flight(f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, m: Mat, l: Look, solid = false) {
  const n = Math.max(2, Math.round(Math.abs(y1 - y0) / 0.17)), s = (u1 - u0) / n, h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * s, b = a + s, y = y0 + (i + 1) * h;
    f.box(m, Math.min(a, b), Math.max(a, b), solid ? y0 : y - Math.max(h, 0.2), y, d0, d1, l);
  }
}
/** A floor or deck of any outline: points given as (u, d) of the wall. */
export function slab(k: Kit, f: Face, m: Mat, pts: V2[], y: number, t: number, l: Look, top: Look = l) {
  k.block(m, pts.map(([u, d]) => f.xz(u, d)), y - t, y, l, true, top);
}
export { shade, fitOut };
