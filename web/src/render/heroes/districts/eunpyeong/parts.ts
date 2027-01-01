// 은평: what several of its buildings have in common (after ../yeonnam/parts.ts).
import * as THREE from 'three';
import { guest } from '../../indoors';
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

// ---------------------------------------------------------------- what the library on the slope and the offices need besides

/** The game's land over a building's floor, from its grid of 20 m (x0, z0 the grid's first corner, a row a z). */
export const landOf = (x0: number, z0: number, g: number[][]) => (x: number, z: number) => {
  const a = Math.max(0, Math.min(g[0].length - 1.001, (x - x0) / 20)), b = Math.max(0, Math.min(g.length - 1.001, (z - z0) / 20)), i = Math.floor(a), j = Math.floor(b), f = a - i, t = b - j;
  return (g[j][i] * (1 - f) + g[j][i + 1] * f) * (1 - t) + (g[j + 1][i] * (1 - f) + g[j + 1][i + 1] * f) * t;
};
const unit3 = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** A cut-out card of leaves standing on p, turned by a, leaning; lit as part of a round crown about c. `cast`: it throws a shadow. */
export function card(k: Kit, pic: string, p: V3, a: number, w: number, h: number, lean: number, sh: number, c: V3, cast = true) {
  const s = k.page.at(pic), C = Math.cos(a), S = Math.sin(a), at = (e: number, q: number): V3 => [p[0] + C * w * e - S * q * h * lean, p[1] + q * h, p[2] + S * w * e + C * q * h * lean], l: Look = { col: [sh, sh, sh], aux: [0, cast ? -2 : -1, 0] };
  const N = (v: V3): V3 => { const n = unit3([v[0] - c[0], v[1] - c[1], v[2] - c[2]]); return unit3([n[0] * 0.8, n[1] * 0.6 + 0.75, n[2] * 0.8]); };
  for (const e of [1, -1]) {
    const A = at(-e, 0), B = at(e, 0), D = at(e, 1), E = at(-e, 1);
    k.tri('sign', A, B, D, l, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1]], [N(A), N(B), N(D)]), k.tri('sign', A, D, E, l, [[s.u0, s.v0], [s.u1, s.v1], [s.u0, s.v1]], [N(A), N(D), N(E)]);
  }
}
/** A young street or courtyard tree: a slim bent stem, boughs that fork, leaves in loose clusters with sky between. `full` its leaf. */
export function slimTree(k: Kit, x: number, y: number, z: number, h: number, seed: number, full = 1) {
  const R = rng(seed * 13 + 5), bark = L(rgb(94, 84, 72)), lean = R() * 6.28, off = h * 0.05, mid: V3 = [x, y + h * 0.68, z];
  const at = (t: number): V3 => [x + Math.cos(lean) * off * Math.sin(t * 2.4), y + h * t, z + Math.sin(lean) * off * Math.sin(t * 3.1)];
  for (let i = 0; i < 7; i++) { const w = h * 0.02 * (1.15 - i * 0.14); k.bar('conc', at((i * 0.95) / 7), at(((i + 1) * 0.95) / 7 + 0.006), w, w, bark); }
  const tuft = (p: V3, r: number) => { const a = R() * 3.14; for (let j = 0; j < (full > 0.8 ? 3 : 2); j++) card(k, 'eunpyeong_twig', [p[0] + (R() - 0.5) * r * 0.5, p[1] - r * 0.35, p[2] + (R() - 0.5) * r * 0.5], a + j * 1.1 + R() * 0.4, r * (0.75 + 0.3 * R()), r * (1.25 + 0.4 * R()), (R() - 0.5) * 0.8, 0.62 + 0.45 * R(), mid); };
  const n = Math.round(11 + h * 0.5);
  for (let i = 0; i < n; i++) {
    const t = 0.34 + (0.58 * (i + R() * 0.5)) / n, o = at(t), a = i * 2.4 + R() * 0.7, l = h * (0.27 * Math.sin(Math.min(1, (1.08 - t) * 1.5) * 1.5) + 0.03), up = 0.55 + 0.5 * R(), e: V3 = [o[0] + Math.cos(a) * l, o[1] + l * up, o[2] + Math.sin(a) * l], m: V3 = [(o[0] * 1 + e[0]) / 2, (o[1] + e[1]) / 2 - l * 0.06, (o[2] + e[2]) / 2];
    k.bar('conc', o, m, h * 0.008, h * 0.008, bark), k.bar('conc', m, e, h * 0.005, h * 0.005, bark);
    tuft(e, h * (0.1 + 0.04 * R()) * full);
    if (i % 2 || full > 0.9) { const b = a + (R() < 0.5 ? 0.7 : -0.7), q: V3 = [m[0] + Math.cos(b) * l * 0.45, m[1] + l * 0.4, m[2] + Math.sin(b) * l * 0.45]; k.bar('conc', m, q, h * 0.004, h * 0.004, bark), tuft(q, h * (0.085 + 0.04 * R()) * full); }
  }
  tuft(at(0.95), h * 0.12 * full);
}
/** Grass left to grow on a flat or tilted piece: cards of blades scattered over the outline (x, z), `y` its height. */
export function meadow(k: Kit, ring: V2[], y: (x: number, z: number) => number, per: number, seed: number, h = 0.26) {
  const R = rng(seed), xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), n = Math.round((x1 - x0) * (z1 - z0) * per);
  const inside = (x: number, z: number) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ((ring[j][0] - ring[i][0]) * (z - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c; return c; };
  for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), a = R() * 3.14; if (inside(x, z) && inside(x + Math.cos(a) * 0.4, z + Math.sin(a) * 0.4) && inside(x - Math.cos(a) * 0.4, z - Math.sin(a) * 0.4)) card(k, 'eunpyeong_grass', [x, y(x, z) - 0.02, z], a, 0.5 + 0.2 * R(), h * (0.7 + 0.6 * R()), (R() - 0.5) * 0.7, 0.8 + 0.35 * R(), [x, y(x, z) - 3, z], false); }
}
/** A rail of thin upright bars between points of the ground. */
export function picket(k: Kit, p: V3[], h: number, l: Look, step = 0.13) {
  k.detail(() => {
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i], b = p[i + 1], m = (t: number, y: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t], len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(len / step)), d: V2 = [(b[0] - a[0]) / len, (b[2] - a[2]) / len];
      k.bar('metal', m(0, h), m(1, h), 0.045, 0.035, l), k.bar('metal', m(0, 0.1), m(1, 0.1), 0.03, 0.03, l);
      for (let j = 0; j <= n; j++) {
        const post = j % 12 === 0 || j === n, w = post ? 0.022 : 0.008, q = m(j / n, post ? 0 : 0.1), y1 = q[1] + h - (post ? 0 : 0.1);
        for (const [x, z] of [[d[0] * w, d[1] * w], [-d[1] * w, d[0] * w]]) k.quad('metal', [q[0] - x, q[1], q[2] - z], [q[0] + x, q[1], q[2] + z], [q[0] + x, y1, q[2] + z], [q[0] - x, y1, q[2] - z], l);
      }
    }
  });
}
/** A parapet of frosted glass: pale sheets a metre and a bit wide on a shoe, small steel posts, a rail on top. */
export function frosted(k: Kit, p: V3[], h: number, col: RGB, l: Look, pane = 1.2) {
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i], b = p[i + 1], m = (t: number, y: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / pane));
    for (let j = 0; j < n; j++) {
      const s = j / n + 0.008 / n, e = (j + 1) / n - 0.008 / n, g = { col: shade(col, 0.94 + ((j * 7) % 5) * 0.03), aux: [0.05, 0.02, 0] as V3 };
      k.quad('face', m(s, 0.06), m(e, 0.06), m(e, h), m(s, h), g), k.quad('face', m(e, 0.06), m(s, 0.06), m(s, h), m(e, h), g);
    }
    k.bar('metal', m(0, h + 0.02), m(1, h + 0.02), 0.06, 0.04, l), k.bar('metal', m(0, 0.04), m(1, 0.04), 0.09, 0.1, l);
    k.detail(() => { for (let j = 0; j <= n; j++) k.bar('metal', m(j / n, 0), m(j / n, h), 0.035, 0.05, l); });
  }
}
/** Something indoors. */
export const In = (col: RGB, deep = 3, glow = 0.03): Look => ({ col, aux: [glow, deep, 1] });
/** A wall of a room, its skirting and sheen with it (mats.ts `indoors`). */
export const inWall = (k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, col: RGB, deep = 5) => k.quad('inn', f.at(u0, y0, d), f.at(u1, y0, d), f.at(u1, y1, d), f.at(u0, y1, d), { col, aux: [0, deep, -1] }, [[2000 + u0, 0], [2000 + u1, 0], [2000 + u1, y1 - y0], [2000 + u0, y1 - y0]]);
/** A bookcase with its back at d: boards that are there, a row of books on each from the page of signs. */
export function books(k: Kit, f: Face, u0: number, u1: number, y0: number, rows: number, d: number, deep: number, seed: number, wood: RGB = rgb(222, 218, 208), rh = 0.36, t = 0.3) {
  const R = rng(seed), s = k.page.at('eunpyeong_books'), w = u1 - u0, top = y0 + 0.08 + rows * rh, n = Math.max(1, Math.round(w / 1.0));
  f.rect('inn', u0, u1, y0, top, d, In(shade(wood, 0.82), deep));
  for (let i = 0; i <= n; i++) { const u = u0 + (w * i) / n; f.box('inn', u - 0.014, u + 0.014, y0, top + 0.02, d, d + t, In(shade(wood, 0.88), deep)); }
  for (let i = 0; i <= rows; i++) f.box('inn', u0, u1, y0 + 0.07 + i * rh - 0.014, y0 + 0.07 + i * rh + 0.014, d, d + t, In(wood, deep));
  for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) {
    if (R() < 0.06) continue;
    const a = u0 + (w * j) / n + 0.02, b = u0 + (w * (j + 1)) / n - 0.02, v = Math.floor(R() * 4), q = (b - a) / 2.4, e = R() * (1 - q), y = y0 + 0.085 + i * rh, U = (x: number) => s.u0 + (s.u1 - s.u0) * x, V = (x: number) => s.v0 + (s.v1 - s.v0) * x;
    k.quad('pic', f.at(a, y, d + t * 0.72), f.at(b, y, d + t * 0.72), f.at(b, y + rh * 0.86, d + t * 0.72), f.at(a, y + rh * 0.86, d + t * 0.72), { col: [1, 1, 1], aux: [0.05, deep, 1] }, [[U(e), V(v / 4 + 0.004)], [U(e + q), V(v / 4 + 0.004)], [U(e + q), V((v + 0.94) / 4)], [U(e), V((v + 0.94) / 4)]]);
  }
}
const COATS: RGB[] = [rgb(52, 58, 72), rgb(128, 112, 94), rgb(76, 92, 80), rgb(186, 180, 168), rgb(104, 56, 54), rgb(64, 82, 116)];
/** Somebody of the crowd at u along the wall, d out of it; `turn` 0 looks out of it. */
export function who(k: Kit, f: Face, u: number, y: number, d: number, turn: number, sits = false, deep = 3) {
  const p = f.at(u, y + (sits ? 0.45 : 0), d), i = Math.abs(Math.floor(p[0] * 13 + p[2] * 7));
  guest(k, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]) + turn, sits, COATS[i % COATS.length], rgb(26, 23, 21), deep);
}
/** A chair with a shell of one colour on thin steel legs; `turn` as `who`. */
export function chair(k: Kit, f: Face, u: number, y: number, d: number, turn: number, col: RGB, deep = 2) {
  const p = f.at(u, y, d), a = Math.atan2(f.n[0], f.n[1]) + turn, c = Math.cos(a), s = Math.sin(a), at = (i: number, h: number, j: number): V3 => [p[0] + i * c + j * s, p[1] + h, p[2] - i * s + j * c];
  k.bar('inn', at(0, 0.44, -0.2), at(0, 0.44, 0.22), 0.42, 0.035, In(col, deep)), k.bar('inn', at(0, 0.5, -0.21), at(0, 0.86, -0.27), 0.4, 0.03, In(shade(col, 0.9), deep), [s, 0, c]);
  for (const i of [-0.18, 0.18]) k.quad('inn', at(i, 0, -0.26), at(i + 0.02, 0, -0.26), at(i + 0.02, 0.44, -0.12), at(i, 0.44, -0.12), In(rgb(170, 172, 172), deep)), k.quad('inn', at(i, 0, 0.24), at(i + 0.02, 0, 0.24), at(i + 0.02, 0.44, 0.14), at(i, 0.44, 0.14), In(rgb(170, 172, 172), deep));
}
/** A lamp hung along a ceiling between two points. */
export const strip = (k: Kit, a: V3, b: V3, w = 0.07) => k.bar('inn', a, b, w, 0.05, { col: rgb(255, 248, 234), aux: [3, 9, 1] });
/** A printed sheet or board on an outer wall, `w` wide, in a thin frame; `glow` lit from behind. */
export function notice(k: Kit, f: Face, id: string, u: number, y: number, w: number, d = 0.03, glow = 0, frame: RGB = rgb(60, 62, 64)) {
  const s = k.page.at(id), h = w / s.w;
  f.box('metal', u - w / 2 - 0.03, u + w / 2 + 0.03, y - 0.03, y + h + 0.03, 0, d, L(frame));
  k.quad('sign', f.at(u - w / 2, y, d + 0.008), f.at(u + w / 2, y, d + 0.008), f.at(u + w / 2, y + h, d + 0.008), f.at(u - w / 2, y + h, d + 0.008), { col: [0.8, 0.8, 0.8], aux: [glow, 0, 0] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
  return h;
}
/** A camera on an arm. */
export function cctv(f: Face, u: number, y: number, d = 0) {
  const w = L(rgb(190, 191, 189));
  f.box('metal', u - 0.05, u + 0.05, y - 0.05, y + 0.07, d, d + 0.05, w), f.box('metal', u - 0.018, u + 0.018, y, y + 0.03, d + 0.05, d + 0.3, w), f.box('metal', u - 0.05, u + 0.05, y - 0.07, y + 0.05, d + 0.2, d + 0.5, w), f.rect('metal', u - 0.032, u + 0.032, y - 0.05, y + 0.03, d + 0.504, L(rgb(22, 23, 25)));
}
/** A downpipe with its clips. */
export function pipe(k: Kit, f: Face, u: number, y0: number, y1: number, l: Look, d = 0.09, r = 0.05) {
  const p = f.xz(u, d);
  k.tube('metal', p[0], p[1], r, y0, y1, l, 7);
  for (let y = y0 + 0.5; y < y1; y += 2.2) f.box('metal', u - r - 0.02, u + r + 0.02, y, y + 0.05, 0, d + r + 0.01, l);
}
/** A louvred grille in a frame. */
export function louvre(f: Face, u0: number, u1: number, y0: number, y1: number, l: Look, d = 0) {
  f.box('metal', u0, u1, y0, y1, d, d + 0.03, L(rgb(34, 36, 38)));
  for (let y = y0 + 0.05; y < y1 - 0.03; y += 0.09) f.box('metal', u0 + 0.03, u1 - 0.03, y, y + 0.045, d + 0.03, d + 0.07, l);
  for (const u of [u0, u1 - 0.04]) f.box('metal', u, u + 0.04, y0, y1, d, d + 0.08, l);
}
/** Somebody's bicycles in a rack of bent pipes: n stands along the wall from u. */
export function rack(k: Kit, f: Face, u: number, d: number, n: number, y = 0, full = 0.6, seed = 3) {
  const R = rng(seed), st = L(rgb(172, 175, 176)), inks = [rgb(60, 78, 96), rgb(118, 54, 48), rgb(50, 52, 54), rgb(150, 150, 142)];
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      const a = u + i * 0.62;
      f.wire('metal', [[a, y, d - 0.35], [a, y + 0.75, d - 0.35], [a, y + 0.75, d + 0.35], [a, y, d + 0.35]], 0.04, st);
      if (R() > full) continue;
      const b = a + 0.14, c = L(inks[Math.floor(R() * 4)]), ty = L(rgb(30, 30, 31)), wheel = (o: number) => f.wire('metal', Array.from({ length: 12 }, (_, j) => [b, y + 0.34 + Math.sin((j / 12) * 6.283) * 0.33, o + Math.cos((j / 12) * 6.283) * 0.33] as V3), 0.035, ty, true);
      wheel(d - 0.52), wheel(d + 0.52);
      for (const q of [[[b, y + 0.34, d - 0.52], [b, y + 0.78, d - 0.24]], [[b, y + 0.34, d - 0.52], [b, y + 0.34, d - 0.06]], [[b, y + 0.34, d - 0.06], [b, y + 0.86, d - 0.26]], [[b, y + 0.34, d - 0.06], [b, y + 0.74, d + 0.36]], [[b, y + 0.76, d - 0.22], [b, y + 0.76, d + 0.36]], [[b, y + 0.34, d + 0.52], [b, y + 0.95, d + 0.32]], [[b - 0.24, y + 0.97, d + 0.3], [b + 0.24, y + 0.97, d + 0.3]]] as V3[][]) f.wire('metal', q, 0.032, c);
      f.box('metal', b - 0.06, b + 0.06, y + 0.86, y + 0.92, d - 0.38, d - 0.14, ty);
    }
  });
}
/** A garden bench of boards on steel feet. */
export function bench(k: Kit, f: Face, u: number, d: number, y = 0, w = 1.7) {
  k.detail(() => {
    const wd = L(rgb(124, 94, 66), 0.9, 0.1), st = L(rgb(64, 66, 68));
    for (let i = 0; i < 4; i++) f.box('metal', u - w / 2, u + w / 2, y + 0.42, y + 0.46, d - 0.2 + i * 0.115, d - 0.1 + i * 0.115, wd, true);
    for (const q of [-w / 2 + 0.2, w / 2 - 0.2]) f.box('metal', u + q - 0.03, u + q + 0.03, y, y + 0.42, d - 0.17, d + 0.2, st, true);
  });
}
/** A pole with a flag hanging in folds, its cloth `cols` from the top down the hoist. */
export function flag(k: Kit, x: number, z: number, h: number, col: RGB, mark: RGB, yaw: number, y = 0) {
  k.tube('metal', x, z, 0.055, y, y + h, L(rgb(190, 193, 194)), 8), k.tube('metal', x, z, 0.1, y + h, y + h + 0.16, L(rgb(170, 146, 84)), 8), k.tube('conc', x, z, 0.3, y, y + 0.35, L(rgb(148, 146, 140)), 12);
  k.detail(() => {
    const n = 9, W = 1.5, P = (i: number, v: number): V3 => { const t = i / n, a = yaw + Math.sin(t * 7) * 0.5; return [x + Math.cos(a) * W * t * 0.72, y + h - 0.25 - v * 1.15 - t * t * 0.55, z + Math.sin(a) * W * t * 0.72]; };
    for (let i = 0; i < n; i++) for (const [v0, v1, c] of i > 2 && i < 6 ? [[0, 0.3, col], [0.3, 0.7, mark], [0.7, 1, col]] as const : [[0, 1, col]] as const) { const l = L(shade(c as RGB, 0.86 + 0.14 * Math.cos(i * 1.4))); k.quad('metal', P(i, v1), P(i + 1, v1), P(i + 1, v0), P(i, v0), l); }
  });
}
/** Creepers trailing over the head of a wall (top at y): strands that hang before it, sprays that stand up. */
export function hanging(k: Kit, f: Face, u0: number, u1: number, y: number, full: number, seed: number) {
  const R = rng(seed), s = k.page.at('eunpyeong_vine');
  const dens = (u: number) => 0.55 + 0.45 * Math.sin(u * 0.9 + seed) + 0.25 * Math.sin(u * 2.3);
  for (let u = u0; u < u1; u += 0.34) {
    if (R() > full * (0.55 + 0.6 * dens(u))) continue;
    const w = 0.9 + 0.6 * R(), h = (0.5 + 0.75 * R()) * (0.5 + 0.6 * dens(u)), t = 0.46 + 0.3 * R(), l: Look = { col: [t * 0.96, t, t], aux: [0, -2, 0] }, d = 0.05 + 0.14 * R(), e = R() < 0.5, a = e ? s.u0 : s.u1, b = e ? s.u1 : s.u0, n: V3 = [f.n[0] * 0.7, 0.7, f.n[1] * 0.7];
    const q: V3[] = [f.at(u - w / 2, y - h + 0.16, d + 0.1), f.at(u + w / 2, y - h + 0.16, d + 0.06), f.at(u + w / 2, y + 0.16, d - 0.2), f.at(u - w / 2, y + 0.16, d - 0.2)];
    k.tri('sign', q[0], q[1], q[2], l, [[a, s.v0], [b, s.v0], [b, s.v1]], [n, n, n]), k.tri('sign', q[0], q[2], q[3], l, [[a, s.v0], [b, s.v1], [a, s.v1]], [n, n, n]);
    // (and its mat on the frame behind)
    const v: V3[] = [f.at(u - w, y + 0.2, -0.1), f.at(u + w, y + 0.2, -0.1), f.at(u + w, y + 0.55, -2.6 - R()), f.at(u - w, y + 0.55, -2.6 - R())];
    k.tri('sign', v[0], v[1], v[2], l, [[a, s.v0], [b, s.v0], [b, s.v1]], [[0, 1, 0], [0, 1, 0], [0, 1, 0]]), k.tri('sign', v[0], v[2], v[3], l, [[a, s.v0], [b, s.v1], [a, s.v1]], [[0, 1, 0], [0, 1, 0], [0, 1, 0]]);
    const c = f.at(u, y - 2, -1);
    if (R() < 0.6) card(k, 'eunpyeong_twig', f.at(u + R() * 0.3, y, -0.25 - R() * 0.8), R() * 3, 0.45 + 0.2 * R(), 0.55 + 0.45 * R(), (R() - 0.5) * 1.1, 0.6 + 0.3 * R(), c);
  }
}
/** A post grown over with ivy: a ragged round of leaves with tufts standing out of it. */
export function ivyPost(k: Kit, x: number, z: number, y: number, h: number, r: number, seed: number) {
  const R = rng(seed), n = 10, m = 5, s = k.page.at('eunpyeong_ivy'), rad = (i: number, j: number) => r * (0.88 + 0.1 * Math.sin(i * 2.1 + seed) + 0.04 * Math.sin(j * 1.7 + i) + (j === m ? -0.3 : 0)), P = (i: number, j: number): V3 => { const a = ((i % n) / n) * 6.2832; return [x + Math.cos(a) * rad(i % n, j), y + (h * j) / m, z + Math.sin(a) * rad(i % n, j)]; }, N = (i: number, j: number): V3 => unit3([Math.cos((i / n) * 6.2832), j === m ? 0.9 : 0.25, Math.sin((i / n) * 6.2832)]);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const t = 0.5, l: Look = { col: [t * 0.96, t, t], aux: [0, -2, 0] }, a = s.u0 + (s.u1 - s.u0) * (((i + j) % 2) / 2), b = a + (s.u1 - s.u0) / 2;
    k.tri('sign', P(i + 1, j), P(i, j), P(i, j + 1), l, [[a, s.v0], [b, s.v0], [b, s.v1]], [N(i + 1, j), N(i, j), N(i, j + 1)]), k.tri('sign', P(i + 1, j), P(i, j + 1), P(i + 1, j + 1), l, [[a, s.v0], [b, s.v1], [a, s.v1]], [N(i + 1, j), N(i, j + 1), N(i + 1, j + 1)]);
  }
  for (let i = 0; i < n; i++) k.tri('sign', P(i + 1, m), P(i, m), [x, y + h + 0.2, z], { col: [0.5, 0.5, 0.5], aux: [0, -2, 0] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1]], [[0, 1, 0], [0, 1, 0], [0, 1, 0]]);
  k.detail(() => {
    const v = k.page.at('eunpyeong_vine');
    for (let i = 0; i < 120; i++) {
      const a = R() * 6.283, yy = y + 0.3 + R() * (h - 0.2), w = 0.35 + 0.25 * R(), q = 0.45 + 0.35 * R(), t = 0.42 + 0.3 * R(), c = Math.cos(a), g = Math.sin(a), d0 = r * 1.0 + 0.14 * R(), d1 = r * 0.92, L1: Look = { col: [t, t, t], aux: [0, -2, 0] }, nn: V3 = unit3([c, 0.4, g]), at = (e: number, hh: number, d: number): V3 => [x + c * d + g * w * e, yy + hh, z + g * d - c * w * e];
      const A = at(-1, -q, d0 + 0.1), B = at(1, -q, d0 + 0.1), C = at(1, 0, d1), D = at(-1, 0, d1);
      k.tri('sign', A, B, C, L1, [[v.u0, v.v0], [v.u1, v.v0], [v.u1, v.v1]], [nn, nn, nn]), k.tri('sign', A, C, D, L1, [[v.u0, v.v0], [v.u1, v.v1], [v.u0, v.v1]], [nn, nn, nn]);
    }
  });
}
/** The inside of a room behind a front: floor, ceiling and three walls between d0 and d1 (both negative). */
export function chamber(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, wall: RGB, floor: RGB, ceil: RGB) {
  const D = (d0 - d1) / 2;
  k.quad('inn', f.at(u0, y0, d0), f.at(u1, y0, d0), f.at(u1, y0, d1), f.at(u0, y0, d1), In(floor, D), [[1000, 0], [1000 + u1 - u0, 0], [1000 + u1 - u0, d0 - d1], [1000, d0 - d1]]);
  k.quad('inn', f.at(u0, y1, d1), f.at(u1, y1, d1), f.at(u1, y1, d0), f.at(u0, y1, d0), In(ceil, D));
  inWall(k, f, u0, u1, y0, y1, d1, wall, D + 1), inWall(k, new Face(k, f.xz(u0, d0), f.xz(u0, d1)), 0, d0 - d1, y0, y1, 0, wall, D), inWall(k, new Face(k, f.xz(u1, d1), f.xz(u1, d0)), 0, d0 - d1, y0, y1, 0, wall, D);
}
/** A plant of leaf cards in a pot or a bed, for indoors and out. */
export function plant(k: Kit, p: V3, h: number, seed: number, n = 9, lit = 1) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) { const a = R() * 6.283, t = R(); card(k, 'eunpyeong_twig', [p[0] + Math.cos(a) * 0.16 * h * t, p[1] + h * 0.25 * t, p[2] + Math.sin(a) * 0.16 * h * t], a, h * (0.3 + 0.16 * R()), h * (0.5 + 0.45 * R()), (R() - 0.5) * 1.3, (0.55 + 0.35 * R()) * lit, [p[0], p[1] + h * 0.3, p[2]], false); }
}
