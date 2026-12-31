// 영등포·문래·당산·대림: what several of its buildings have in common.
import * as THREE from 'three';
import { Face, outward, rng, rgb, type Hole, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const G = (col: RGB, day = 0.14, night = 0.9): Look => ({ col, aux: [day, night, 0] });
export const DARK = rgb(34, 35, 38), PALE = rgb(210, 210, 206), STEEL = rgb(158, 160, 162), ROOF = L(rgb(118, 118, 114));

/** A hole with a round or flattened head: straight up to `spring`, `rise` more in its middle. */
export interface Arch extends Hole {
  spring: number;
}
const rim = (a: Arch, n = 12): V2[] => {
  const c = (a.u0 + a.u1) / 2, r = (a.u1 - a.u0) / 2, q = a.y1 - a.spring;
  return [[a.u0, a.y0], [a.u1, a.y0], ...Array.from({ length: n + 1 }, (_, i) => [c + Math.cos((Math.PI * i) / n) * r, a.spring + Math.sin((Math.PI * i) / n) * q] as V2)];
};
/** A strip of wall cut for arches, their reveals with it. */
export function archWall(k: Kit, f: Face, m: 'stone' | 'brick' | 'conc', u0: number, u1: number, y0: number, y1: number, arches: Arch[], l: Look, deep: number, inner: Look = l, d = 0) {
  const s = new THREE.Shape([[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const a of arches) s.holes.push(new THREE.Path(rim(a).map(([x, y]) => new THREE.Vector2(x, y)).reverse()));
  const { shape, holes } = s.extractPoints(1), all = [...shape, ...holes.flat()];
  for (const t of THREE.ShapeUtils.triangulateShape(shape, holes)) {
    const p = t.map((i) => all[i]), up = (p[1].x - p[0].x) * (p[2].y - p[0].y) - (p[1].y - p[0].y) * (p[2].x - p[0].x) > 0, q = up ? p : [p[0], p[2], p[1]];
    k.tri(m, f.at(q[0].x, q[0].y, d), f.at(q[1].x, q[1].y, d), f.at(q[2].x, q[2].y, d), l, q.map((v) => [v.x, v.y]) as [V2, V2, V2]);
  }
  for (const a of arches) {
    const r = rim(a);
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length];
      k.quad(m, f.at(...p, d), f.at(...q, d), f.at(...q, d - deep), f.at(...p, d - deep), inner);
    });
  }
}
/** The head of an arch filled in: glass above its spring. */
export function archHead(k: Kit, f: Face, a: Arch, d: number, col: RGB, use = 0) {
  const r = rim(a).slice(2), c: V2 = [(a.u0 + a.u1) / 2, a.spring], o = Math.floor(Math.abs(f.a[0] * 7 + a.u0 * 3)) % 900;
  for (let i = 0; i + 1 < r.length; i++) k.tri('glass', f.at(...c, d), f.at(...r[i], d), f.at(...r[i + 1], d), { col, aux: [-0.002, 0.002, use] }, [[o + 0.5, 3.4], [o + 0.6, 3.5], [o + 0.6, 3.6]]);
}
/** A raised band round an arch's head. */
export function archBand(f: Face, a: Arch, w: number, t: number, m: 'stone' | 'metal' | 'conc', l: Look, legs = 0) {
  const n = 12, c = (a.u0 + a.u1) / 2, r = (a.u1 - a.u0) / 2, q = a.y1 - a.spring, P = (i: number, e: number): V2 => [c + Math.cos((Math.PI * i) / n) * (r + e), a.spring + Math.sin((Math.PI * i) / n) * (q + e)];
  for (let i = 0; i < n; i++) f.plate(m, [P(i, 0), P(i, w), P(i + 1, w), P(i + 1, 0)], 0, t, l, l, m);
  if (legs) for (const [a0, a1] of [[a.u0 - w, a.u0], [a.u1, a.u1 + w]]) f.box(m, a0, a1, a.spring - legs, a.spring, 0, t, l);
}
/** A corner of the plan rounded off: `n` steps from a to b, bending round c. */
export const bend = (a: V2, c: V2, b: V2, n = 8): V2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, s = 1 - t;
    return [s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]] as V2;
  });
/** Narrow upright pieces strewn over a stone wall, a storey apart and staggered. */
export function flecks(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, seed: number, o: { du?: number; dy?: number; w?: number; h?: number; cols?: RGB[]; not?: Hole[]; d?: number } = {}) {
  const R = rng(seed), du = o.du ?? 2.5, dy = o.dy ?? 2.5, w = o.w ?? 0.28, h = o.h ?? 1.3, C = o.cols ?? [rgb(196, 194, 190), rgb(62, 66, 70)];
  k.detail(() => {
    for (let j = 0, y = y0 + 0.8; y + h < y1; j++, y += dy)
      for (let u = u0 + (j % 2 ? du * 0.6 : 0.4) + R() * 0.5; u + w < u1; u += du * (0.82 + R() * 0.36)) {
        const v = y + (R() - 0.5) * 0.9;
        if (o.not?.some((q) => u + w > q.u0 && u < q.u1 && v + h > q.y0 && v < q.y1)) continue;
        f.rect('metal', u, u + w, v, v + h, (o.d ?? 0) + 0.02, L(C[R() < 0.5 ? 0 : C.length - 1]));
      }
  });
}
/** Windows cut in a wall: reveals and glass behind. */
export function panes(k: Kit, f: Face, m: Mat, holes: Hole[], deep: number, side: Look, g: { nu: number; nv: number; col: RGB; line?: number; dark?: boolean; use?: number }, d = 0) {
  for (const h of holes) f.reveal(m, h, deep, side, d), f.glass(h.u0, h.u1, h.y0, h.y1, d - deep, g);
}
/** Level bars before a field of glass. */
export function louvres(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, step: number, l: Look, h = 0.1, out = 0.12) {
  for (let y = y0; y < y1; y += step) f.box('metal', u0, u1, y, y + h, d, d + out, l);
}
/** A picture from the page hung on a wall in a thin frame, lit from the front after dark. */
export function banner(f: Face, id: string, u0: number, u1: number, y0: number, y1: number, d: number) {
  f.box('metal', u0 - 0.12, u1 + 0.12, y0 - 0.12, y1 + 0.12, 0, d, L(rgb(150, 152, 154)));
  const s = f.k.page.at(id);
  f.k.quad('sign', f.at(u0, y0, d + 0.02), f.at(u1, y0, d + 0.02), f.at(u1, y1, d + 0.02), f.at(u0, y1, d + 0.02), { col: [0.82, 0.82, 0.82], aux: [0.35, 0, 0] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
}
/** A moulding along a wall: each step [height, how far out]. */
export function moulding(f: Face, u0: number, u1: number, y: number, steps: V2[], m: Mat, l: Look) {
  let h = y;
  for (const [dy, out] of steps) f.box(m, u0 - out, u1 + out, h, (h += dy), -0.1, out, l);
}
/** A sheet-metal case with a lit face. */
export function lightbox(f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, face: RGB, o: { rim?: RGB; day?: number; night?: number } = {}) {
  f.box('metal', u0, u1, y0, y1, d0, d1, L(o.rim ?? rgb(188, 190, 192)), true);
  f.rect('face', u0 + 0.03, u1 - 0.03, y0 + 0.03, y1 - 0.03, d1 + 0.006, G(face, o.day, o.night));
}
/** A sign standing out from the wall, read from both sides: `put` writes on each. */
export function blade(k: Kit, f: Face, u: number, y0: number, y1: number, d0: number, w: number, col: RGB, put: (s: Face) => void, t = 0.18) {
  f.box('metal', u - t / 2, u + t / 2, y0, y1, d0, d0 + w, L(rgb(186, 188, 190)), true);
  for (const y of [y0 + 0.2, y1 - 0.25]) f.box('metal', u - 0.03, u + 0.03, y, y + 0.05, 0, d0, L(DARK));
  for (const s of [new Face(k, f.xz(u - t / 2 - 0.004, d0), f.xz(u - t / 2 - 0.004, d0 + w)), new Face(k, f.xz(u + t / 2 + 0.004, d0 + w), f.xz(u + t / 2 + 0.004, d0))]) {
    s.rect('face', 0.03, s.len - 0.03, y0 + 0.03, y1 - 0.03, 0, G(col, 0.14, 0.75));
    put(s);
  }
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
/** Faces of an open line of points, seen from outside with the first on the left. */
export const run = (k: Kit, p: V2[]): Face[] => p.slice(1).map((q, i) => new Face(k, p[i], q));
export const turn = outward;
/** Heaps of small lit squares, the mall's own sign over its doors. */
export function cloud(k: Kit, f: Face, u: number, y: number, w: number, h: number, d: number, seed: number) {
  const R = rng(seed), C = [rgb(58, 104, 176), rgb(92, 132, 198), rgb(118, 92, 168), rgb(64, 78, 150)], s = 0.42;
  k.detail(() => {
    for (let i = -Math.floor(w / s / 2); i <= w / s / 2; i++)
      for (let j = -Math.floor(h / s / 2); j <= h / s / 2; j++) {
        const e = ((i * s) / (w / 2)) ** 2 + ((j * s) / (h / 2)) ** 2;
        if (e > 1 || R() < 0.2 + e * 0.45) continue;
        f.box('face', u + i * s - s * 0.46, u + i * s + s * 0.46, y + j * s - s * 0.46, y + j * s + s * 0.46, d, d + 0.1 + R() * 0.15, G(C[Math.floor(R() * C.length)], 0.12, 1));
      }
  });
}
export type { V3 };
