// 합정·상수·망원: what several of its buildings have in common.
import * as THREE from 'three';
import { Face, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const G = (col: RGB, day = 0.22, night = 0.9): Look => ({ col, aux: [day, night, 0] });
export const DARK = rgb(34, 35, 38), PALE = rgb(214, 213, 208), STEEL = rgb(158, 160, 162);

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
/** A sheet-metal case with a lit face. */
export function lightbox(f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, face: RGB, o: { rim?: RGB; day?: number; night?: number } = {}) {
  const r = L(o.rim ?? rgb(188, 190, 192));
  f.box('metal', u0, u1, y0, y1, d0, d1, r);
  f.rect('face', u0 + 0.03, u1 - 0.03, y0 + 0.03, y1 - 0.03, d1 + 0.006, G(face, o.day, o.night));
}
/** An air conditioner's outdoor unit against the wall. */
export function cooler(f: Face, u: number, y: number, d = 0, big = false) {
  const w = big ? 0.95 : 0.78, h = big ? 1.25 : 0.56, col = L(rgb(206, 205, 198)), g = L(rgb(66, 68, 70));
  f.box('metal', u - w / 2, u + w / 2, y, y + h, d + 0.08, d + 0.4, col, true);
  for (const c of big ? [0.32, 0.92] : [0.28]) {
    const r = big ? 0.26 : 0.22;
    f.plate('metal', Array.from({ length: 10 }, (_, i) => [u - 0.08 + Math.cos(i * 0.6283) * r, y + c + Math.sin(i * 0.6283) * r] as V2), d + 0.4, d + 0.415, g, g);
  }
}
/** Gear on a flat roof: a stair head, coolers, a tank. */
export function roofGear(k: Kit, f: Face, u: number, d: number, y: number, seed: number) {
  const R = rng(seed);
  f.box('conc', u - 2.2, u + 2.2, y, y + 2.7, d - 2, d + 2, L(rgb(168, 166, 160)), true);
  f.box('metal', u - 0.5, u + 0.5, y, y + 2.1, d + 2, d + 2.05, L(rgb(96, 104, 108)));
  for (let i = 0; i < 3; i++) cooler(f, u + 3.4 + i * 1.1, y, d + R() * 0.6, true);
  const p = f.xz(u - 3.6, d);
  k.tube('metal', p[0], p[1], 0.8, y + 0.3, y + 2.1, L(rgb(196, 188, 160)), 12);
}

const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const across = (a: V3, b: V3): V3 => {
  const c: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c) || 1;
  return [c[0] / l, c[1] / l, c[2] / l];
};
/** A curved skin: `at(i, j)` its points (i to the right, j up, seen from outside), smooth, `uv` in metres or panes. */
export function skin(k: Kit, m: Mat, nu: number, nv: number, at: (i: number, j: number) => V3, uv: (i: number, j: number) => V2, l: Look) {
  const n = (i: number, j: number): V3 => {
    const e = 0.02;
    return across(minus(at(i + e, j), at(i - e, j)), minus(at(i, j + e), at(i, j - e)));
  };
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const q: V2[] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], P = q.map((p) => at(...p)), flat = across(minus(P[2], P[0]), minus(P[3], P[1])), N = q.map((p) => { const v = n(...p); return Math.hypot(...v) > 0.5 ? v : flat; }), T = q.map((p) => uv(...p));
      k.tri(m, P[0], P[1], P[2], l, [T[0], T[1], T[2]], [N[0], N[1], N[2]]);
      k.tri(m, P[0], P[2], P[3], l, [T[0], T[2], T[3]], [N[0], N[2], N[3]]);
    }
}
/** A flat outline standing on a wall (u, y each corner) with holes, at depth d. */
export function sheet(k: Kit, f: Face, m: Mat, pts: V2[], holes: V2[][], d: number, l: Look) {
  const v = (r: V2[]) => r.map(([x, y]) => new THREE.Vector2(x, y)), c = v(pts), h = holes.map(v);
  if (THREE.ShapeUtils.isClockWise(c)) c.reverse();
  for (const r of h) if (!THREE.ShapeUtils.isClockWise(r)) r.reverse();
  const all = [...c, ...h.flat()];
  for (const t of THREE.ShapeUtils.triangulateShape(c, h)) {
    const p = t.map((i) => all[i]), up = (p[1].x - p[0].x) * (p[2].y - p[0].y) - (p[1].y - p[0].y) * (p[2].x - p[0].x) > 0, q = up ? p : [p[0], p[2], p[1]];
    k.tri(m, f.at(q[0].x, q[0].y, d), f.at(q[1].x, q[1].y, d), f.at(q[2].x, q[2].y, d), l, q.map((w) => [w.x, w.y]) as [V2, V2, V2]);
  }
}
/** A garden pine: a leaning trunk and flat cushions of needles. */
export function pine(k: Kit, x: number, z: number, h: number, seed: number, y = 0) {
  const R = rng(seed), bark = L(rgb(92, 70, 54)), a = R() * 6.28;
  let p: V3 = [x, y, z];
  for (let i = 1; i <= 4; i++) {
    const q: V3 = [x + Math.cos(a) * Math.sin(i * 1.3) * 0.35, y + (h * 0.8 * i) / 4, z + Math.sin(a) * Math.sin(i * 1.3) * 0.35];
    k.bar('conc', p, q, 0.26 - i * 0.035, 0.26 - i * 0.035, bark);
    p = q;
    if (i < 2) continue;
    for (let j = 0; j < 3; j++) {
      const b = R() * 6.28, r = (h * (0.3 - i * 0.03)) * (0.7 + R() * 0.5), e: V3 = [q[0] + Math.cos(b) * r, q[1] + 0.25 + R() * 0.3, q[2] + Math.sin(b) * r];
      k.bar('conc', q, e, 0.08, 0.08, bark);
      k.shrub(e[0], e[1] - 0.2, e[2], h * 0.13, seed * 7 + i * 5 + j);
    }
  }
  k.shrub(p[0], p[1] - 0.3, p[2], h * 0.16, seed + 91);
}
/** Mix of two numbers. */
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** A broken line through [x, y] points. */
export const line = (p: V2[], x: number) => {
  for (let i = 1; i < p.length; i++) if (x <= p[i][0] || i === p.length - 1) return mix(p[i - 1][1], p[i][1], Math.min(1, Math.max(0, (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]))));
  return p[0][1];
};
