// 신촌·이대·충정로·독립문: what several of its buildings have in common.
import * as THREE from 'three';
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const G = (col: RGB, day = 0.22, night = 0.9): Look => ({ col, aux: [day, night, 0] });
export const DARK = rgb(34, 35, 38), PALE = rgb(214, 213, 208), STEEL = rgb(158, 160, 162);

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
/** A moulding along a wall: each step [height, how far out]. */
export function moulding(f: Face, u0: number, u1: number, y: number, steps: V2[], m: Mat, l: Look) {
  let h = y;
  for (const [dy, out] of steps) f.box(m, u0 - out, u1 + out, h, (h += dy), -0.1, out, l);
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
/** A sheet-metal case with a lit face. */
export function lightbox(f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, face: RGB, o: { rim?: RGB; day?: number; night?: number } = {}) {
  const r = L(o.rim ?? rgb(188, 190, 192));
  f.box('metal', u0, u1, y0, y1, d0, d1, r);
  f.rect('face', u0 + 0.03, u1 - 0.03, y0 + 0.03, y1 - 0.03, d1 + 0.006, G(face, o.day, o.night));
}
/** A sign standing out from the wall, read from both sides: `put` writes on each. */
export function blade(k: Kit, f: Face, u: number, y0: number, y1: number, d0: number, w: number, col: RGB, put: (s: Face) => void, t = 0.18) {
  f.box('metal', u - t / 2, u + t / 2, y0, y1, d0, d0 + w, L(rgb(186, 188, 190)), true);
  for (const y of [y0 + 0.2, y1 - 0.25]) f.box('metal', u - 0.03, u + 0.03, y, y + 0.05, 0, d0, L(DARK));
  for (const s of [new Face(k, f.xz(u - t / 2 - 0.004, d0), f.xz(u - t / 2 - 0.004, d0 + w)), new Face(k, f.xz(u + t / 2 + 0.004, d0 + w), f.xz(u + t / 2 + 0.004, d0))]) {
    s.rect('face', 0.03, s.len - 0.03, y0 + 0.03, y1 - 0.03, 0, G(col, 0.2, 0.75));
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
/** Crates of fruit and greens on a stepped stall, `n` across and `rows` deep. */
export function stall(f: Face, u0: number, u1: number, d0: number, rows: number, seed: number, y = 0.35) {
  const R = rng(seed), goods = [rgb(214, 96, 40), rgb(196, 52, 44), rgb(226, 182, 60), rgb(86, 130, 58), rgb(150, 176, 82), rgb(168, 62, 76), rgb(232, 210, 150), rgb(120, 76, 50)], crates = [rgb(46, 110, 84), rgb(226, 222, 214), rgb(196, 154, 104), rgb(54, 84, 140), rgb(200, 66, 56)];
  const n = Math.round((u1 - u0) / 0.46), w = (u1 - u0) / n;
  for (let r = 0; r < rows; r++) {
    const h = y + (rows - 1 - r) * 0.2, e = d0 + r * 0.42;
    f.box('metal', u0, u1, 0, h, e, e + 0.42, L(rgb(52, 56, 58)));
    for (let i = 0; i < n; i++) {
      const a = u0 + i * w, c = goods[Math.floor(R() * goods.length)];
      f.box('conc', a + 0.02, a + w - 0.02, h, h + 0.17, e + 0.02, e + 0.4, L(crates[Math.floor(R() * crates.length)]));
      for (let j = 0; j < 6; j++) {
        const p = a + 0.09 + (j % 3) * (w - 0.18) * 0.5, q = e + 0.12 + Math.floor(j / 3) * 0.18, v = 0.055 + R() * 0.02;
        f.box('conc', p - v, p + v, h + 0.15, h + 0.17 + v * 1.4, q - v, q + v, L(shade(c, 0.85 + R() * 0.3)));
      }
    }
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
