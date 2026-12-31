// 은평: what several of its buildings have in common (after ../yeonnam/parts.ts).
import * as THREE from 'three';
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const G = (col: RGB, day = 0.14, night = 0.9): Look => ({ col, aux: [day, night, 0] });
export const DARK = rgb(34, 35, 38), PALE = rgb(206, 205, 200), STEEL = rgb(158, 160, 162), ALU = rgb(184, 187, 189);

/** A strip of wall with holes of any outline (u, y each corner), their reveals with it. */
export function cutWall(k: Kit, f: Face, m: Mat, u0: number, u1: number, y0: number, y1: number, holes: V2[][], l: Look, deep: number, inner: Look = l, d = 0) {
  const area = (r: V2[]) => r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0);
  const H = holes.map((r) => (area(r) > 0 ? r : [...r].reverse()));
  const c = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([x, y]) => new THREE.Vector2(x, y)), h = H.map((r) => [...r].reverse().map(([x, y]) => new THREE.Vector2(x, y)));
  const all = [...c, ...h.flat()];
  for (const t of THREE.ShapeUtils.triangulateShape(c, h)) {
    const p = t.map((i) => all[i]), up = (p[1].x - p[0].x) * (p[2].y - p[0].y) - (p[1].y - p[0].y) * (p[2].x - p[0].x) > 0, q = up ? p : [p[0], p[2], p[1]];
    k.tri(m, f.at(q[0].x, q[0].y, d), f.at(q[1].x, q[1].y, d), f.at(q[2].x, q[2].y, d), l, q.map((v) => [v.x, v.y]) as [V2, V2, V2]);
  }
  for (const r of H)
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length];
      k.quad(m, f.at(...p, d), f.at(...q, d), f.at(...q, d - deep), f.at(...p, d - deep), inner);
    });
}
/** A box as an outline for `cutWall`. */
export const box4 = (u0: number, u1: number, y0: number, y1: number): V2[] => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
/** Glass of any outline, frame lines every pw along. */
export function shapeGlass(k: Kit, f: Face, r: V2[], d: number, col: RGB, pw: number, use = 0, line = 0.03, ph = 9) {
  const o = Math.floor(Math.abs(f.a[0] * 7 + r[0][0] * 3)) % 900;
  for (const t of THREE.ShapeUtils.triangulateShape(r.map(([x, y]) => new THREE.Vector2(x, y)), [])) {
    const p = t.map((i) => r[i]), up = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) > 0, q = up ? p : [p[0], p[2], p[1]];
    k.tri('glass', f.at(...q[0], d), f.at(...q[1], d), f.at(...q[2], d), { col, aux: [-line / pw, line / ph, use] }, q.map(([u, y]) => [o + u / pw, 3 + y / ph]) as [V2, V2, V2]);
  }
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
/** An air conditioner's outdoor unit against the wall. */
export function cooler(f: Face, u: number, y: number, d = 0, big = false) {
  const w = big ? 0.95 : 0.78, h = big ? 1.25 : 0.56, col = L(rgb(206, 205, 198)), g = L(rgb(66, 68, 70));
  f.box('metal', u - w / 2, u + w / 2, y, y + h, d + 0.08, d + 0.4, col, true);
  for (const c of big ? [0.32, 0.92] : [0.28]) {
    const r = big ? 0.26 : 0.22;
    f.plate('metal', Array.from({ length: 10 }, (_, i) => [u - 0.08 + Math.cos(i * 0.6283) * r, y + c + Math.sin(i * 0.6283) * r] as V2), d + 0.4, d + 0.415, g, g);
  }
}
/** Gear on a flat roof, `y` its deck: a stair head and outdoor units in a row. */
export function roofGear(k: Kit, f: Face, u: number, d: number, y: number, n = 4) {
  f.box('conc', u - 2.2, u + 2.2, y, y + 2.7, d - 2, d + 2, L(rgb(160, 158, 152)), true);
  f.box('metal', u - 0.5, u + 0.5, y, y + 2.1, d + 2, d + 2.05, L(rgb(96, 104, 108)));
  k.detail(() => {
    for (let i = 0; i < n; i++) cooler(f, u + 3.4 + i * 1.1, y, d + (i % 2) * 0.5, true);
  });
}
/** Holes left in the bond of a brick wall, rows of them within u0..u1, y0..y1 where `on` says. */
export function pierced(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, on: (u: number, y: number) => boolean = () => true, d = 0.004, step = 0.2, rise = 0.134) {
  const l = L(rgb(24, 14, 12));
  k.detail(() => {
    const nr = Math.floor((y1 - y0) / rise), nu = Math.floor((u1 - u0) / step);
    for (let j = 0; j < nr; j++)
      for (let i = 0; i < nu; i++) {
        const u = u0 + (i + (j % 2 ? 0.75 : 0.25)) * step, y = y0 + (j + 0.5) * rise;
        if (u < u1 - 0.05 && on(u, y)) f.rect('conc', u - 0.066, u + 0.066, y - 0.05, y + 0.05, d, l);
      }
  });
}
/** Holes in even rows of a wall: n windows w wide between u0 and u1. */
export function row(u0: number, u1: number, n: number, w: number, y0: number, y1: number): Hole[] {
  const s = (u1 - u0) / n;
  return Array.from({ length: n }, (_, i) => ({ u0: u0 + (i + 0.5) * s - w / 2, u1: u0 + (i + 0.5) * s + w / 2, y0, y1 }));
}
/** Wall and windows together: every hole glazed `r` deep, `nu` panes each. */
export function windows(k: Kit, f: Face, m: Mat, u0: number, u1: number, y0: number, y1: number, holes: Hole[], l: Look, o: { r?: number; nu?: number; nv?: number; col?: RGB; use?: number; line?: number; inner?: Look; d?: number; dark?: boolean }) {
  const r = o.r ?? 0.16, d = o.d ?? 0;
  f.wall(m, u0, u1, y0, y1, holes, l, d);
  for (const h of holes) {
    f.glass(h.u0, h.u1, h.y0, h.y1, d - r, { nu: o.nu ?? 2, nv: o.nv ?? 1, col: o.col ?? rgb(70, 84, 94), line: o.line ?? 0.035, dark: o.dark ?? true, use: o.use ?? 0 });
    f.reveal(m, h, r, o.inner ?? L(shade(l.col, 0.75)), d);
  }
}
/** A small tree in a planter: trunk and a head of shrubs. */
export function tree(k: Kit, x: number, y: number, z: number, h: number, seed: number) {
  const R = rng(seed);
  k.tube('conc', x, z, 0.05, y, y + h * 0.6, L(rgb(84, 70, 58)), 5);
  for (let i = 0; i < 3; i++) k.shrub(x + (R() - 0.5) * h * 0.3, y + h * (0.35 + i * 0.16), z + (R() - 0.5) * h * 0.3, h * (0.26 - i * 0.04), seed + i);
}
/** Made-up names for the boards of the shopping blocks (docs/districts/eunpyeong.md, 새 이름). */
const BOARDS = ['ortho', 'skin', 'ent', 'kids', 'dent', 'orient', 'pila', 'edu', 'land', 'coffee', 'taek', 'eng', 'hair', 'eye', 'nail', 'pc', 'study', 'golf', 'rice', 'phar'] as const;
const INKS: RGB[] = [rgb(46, 49, 54), rgb(46, 49, 54), rgb(58, 60, 64), rgb(42, 60, 88), rgb(128, 52, 46), rgb(52, 82, 64), rgb(142, 92, 52), rgb(150, 122, 62)];
/** A row of name boards along a band: letters straight on it, now and then a coloured board. */
export function nameRow(k: Kit, f: Face, u0: number, u1: number, y: number, h: number, seed: number, o: { d?: number; every?: number; pale?: boolean; flat?: boolean } = {}) {
  const R = rng(seed * 7 + 3), d = o.d ?? 0, step = o.every ?? 6.5, turn = Math.floor(R() * 20);
  k.detail(() => {
    for (let u = u0 + step * 0.5, i = 0; u < u1 - step * 0.35; u += step * (0.85 + R() * 0.35), i++) {
      const id = `eunpyeong_b_${BOARDS[(i * 7 + turn) % BOARDS.length]}` as never, ink = INKS[Math.floor(R() * INKS.length)], hh = h * (0.82 + R() * 0.3), boxed = R() < 0.3;
      if (boxed) f.box('metal', u - hh * 2.9, u + hh * 2.9, y - hh * 0.32, y + hh * 1.3, d, d + 0.12, L(ink));
      f.letters(id, u, y, hh, { col: boxed || o.pale ? rgb(212, 210, 202) : ink, d: d + (boxed ? 0.135 : 0.03), t: o.flat || y > 5 ? 0 : 0.05, day: 0.06, night: 0.95, ...(hh * 5.4 < step ? {} : { fit: step * 0.8 }) });
    }
  });
}
