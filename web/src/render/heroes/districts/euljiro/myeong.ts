// The crossing of 명동길 and 명동중앙로: the old theatre, the bank with the round tower, the bank behind a pleated curtain.
// Measured on a 360° photograph of a June evening (docs/districts/euljiro.md), levelled by the theatre's own cornice.
import * as THREE from 'three';
import { Face, rgb, rng, type Hole, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { along, arc, column, G, hall, L, put, sunk } from './parts';

/** From a to c round the corner b with radius r, d outside of it (left to right seen from outside). */
function round(a: V2, b: V2, c: V2, r: number, n: number, d = 0): V2[] {
  const u = (p: V2, q: V2): V2 => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  };
  const s = u(a, b), t = u(b, c), n0: V2 = [-s[1], s[0]], n1: V2 = [-t[1], t[0]], half = Math.acos(s[0] * t[0] + s[1] * t[1]) / 2, k = r * Math.tan(half);
  const m: V2 = [b[0] - s[0] * k - n0[0] * r, b[1] - s[1] * k - n0[1] * r], a0 = Math.atan2(n0[1], n0[0]);
  return [[a[0] + n0[0] * d, a[1] + n0[1] * d], ...arc(m, r + d, a0, a0 - half * 2, n), [c[0] + n1[0] * d, c[1] + n1[1] * d]];
}

/** A wall with holes of any outline and their reveals. */
function pierced(k: Kit, f: Face, m: 'stone' | 'conc', u0: number, u1: number, y0: number, y1: number, holes: V2[][], l: Look, deep: number, d = 0) {
  const o = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([x, y]) => new THREE.Vector2(x, y)), h = holes.map((r) => r.map(([x, y]) => new THREE.Vector2(x, y)).reverse()), all = [...o, ...h.flat()];
  for (const t of THREE.ShapeUtils.triangulateShape(o, h)) {
    const [a, b, c] = t.map((i) => all[i]), up = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0, q = up ? [a, b, c] : [a, c, b];
    k.tri(m, f.at(q[0].x, q[0].y, d), f.at(q[1].x, q[1].y, d), f.at(q[2].x, q[2].y, d), l, q.map((v) => [v.x, v.y]) as [V2, V2, V2]);
  }
  for (const r of holes) r.forEach((p, i) => {
    const q = r[(i + 1) % r.length];
    k.quad(m, f.at(...p, d), f.at(...q, d), f.at(...q, d - deep), f.at(...p, d - deep), l);
  });
}
/** A window with a pointed head: foot, springing, top. */
const lancet = (u: number, w: number, y0: number, spring: number, top: number): V2[] => {
  const n = 5, R = (e: number): V2[] => Array.from({ length: n }, (_, i) => {
    const t = (i + 1) / (n + 1);
    return [u + (e * w * Math.cos((t * Math.PI) / 2.35)) / 2 * (1 - 0.12 * t), spring + (top - spring) * Math.sin((t * Math.PI) / 2) ** 1.15] as V2;
  });
  return [[u - w / 2, y0], [u + w / 2, y0], [u + w / 2, spring], ...R(1), [u, top], ...R(-1).reverse(), [u - w / 2, spring]];
};

/** One picture of the page laid along several faces, lit from within. */
function wrap(k: Kit, id: string, fs: [Face, number, number][], y0: number, y1: number, d: number, glow: number) {
  const s = k.page.at(id), all = fs.reduce((q, [, a, b]) => q + b - a, 0);
  let at = 0;
  for (const [f, a, b] of fs) {
    const g = (x: number) => s.u0 + ((s.u1 - s.u0) * x) / all, l = { col: [1, 1, 1] as RGB, aux: [glow, 0, 0] as V3 };
    k.quad('sign', f.at(a, y0, d), f.at(b, y0, d), f.at(b, y1, d), f.at(a, y1, d), l, [[g(at), s.v0], [g(at + b - a), s.v0], [g(at + b - a), s.v1], [g(at), s.v1]]);
    at += b - a;
  }
}

/**
 * The theatre of 1936: a wall of pale tiles with tall recessed windows, a storey of small pointed ones over a string course, a
 * cornice on blocks; at the corner a round tower with plaited pilasters and round windows under a lit disc, the doors at its foot;
 * over the roof the oval drum of the auditorium in dull green metal with a belt of glass.
 */
export function theatre(k: Kit) {
  const tile = L(rgb(122, 111, 98), 0.62, 0.17, 2), stone = L(rgb(128, 117, 103)), dressed = L(rgb(122, 110, 96), 1.4, 0.5), frame = L(rgb(66, 58, 50)), glass = rgb(40, 38, 34), night = rgb(255, 190, 90);
  const LEDGE = 5.1, STR = 13.1, TOP = 17.2;
  const sw: V2 = [5172.8, -725.05], se: V2 = [5196.4, -729.8], ne: V2 = [5194.9, -768.35], e0: V2 = [5200.1, -737.4];
  /** One street front, its rounded end to the tower at u = turn (`side` 1 right, -1 left). */
  const front = (f: Face, u0: number, u1: number, side: 1 | -1, banner: boolean) => {
    const n = Math.floor((u1 - u0 - 1.2) / 3.72), flip = (u: number) => (side === 1 ? u1 - u : u0 + u), small = Math.floor((u1 - u0 - 1.4) / 1.88);
    const bay = Array.from({ length: n }, (_, i) => flip(1.55 + i * 3.72)).filter((_, i) => !(banner && i === 0));
    const slots = bay.map((u) => lancet(u, 1.24, LEDGE + 0.3, 10.3, 11.75)), tops = Array.from({ length: small }, (_, i) => lancet(flip(1.75 + i * 1.88), 0.78, STR + 0.3, 14.2, 14.85));
    pierced(k, f, 'stone', u0, u1, LEDGE, TOP - 1.2, [...slots, ...tops], tile, 0.26);
    for (const u of bay) {
      f.rect('stone', u - 0.62, u + 0.62, LEDGE + 0.3, 11.75, -0.24, stone);
      for (const [a, b] of [[LEDGE + 0.5, 7.7], [9.2, 11.1]]) f.glass(u - 0.5, u + 0.5, a, b, -0.22, { nu: 2, nv: 2, col: glass, line: 0.035, use: 3 });
      f.plate('glass', [[u - 0.5, 11.1], [u + 0.5, 11.1], [u, 11.62]], -0.22, -0.22, { col: glass, aux: [-0.02, 0.02, 3] });
      k.detail(() => {
        f.frame({ u0: u - 0.52, u1: u + 0.52, y0: LEDGE + 0.45, y1: 7.75 }, -0.23, 0.08, 0.08, frame, { y: [6.4] }), f.frame({ u0: u - 0.52, u1: u + 0.52, y0: 9.15, y1: 11.15 }, -0.23, 0.08, 0.08, frame, { y: [9.75] });
        f.box('stone', u - 0.24, u + 0.24, 8.2, 8.68, -0.23, -0.16, dressed), f.box('stone', u - 0.12, u + 0.12, 8.32, 8.56, -0.16, -0.1, dressed);
        // the pale band round the head
        const r = lancet(u, 1.24, LEDGE + 0.3, 10.3, 11.75).slice(2, -1), o = lancet(u, 1.5, LEDGE + 0.3, 10.3, 11.98).slice(2, -1);
        for (let i = 0; i + 1 < r.length; i++) f.plate('stone', [r[i], o[i], o[i + 1], r[i + 1]], 0, 0.05, L(rgb(160, 151, 138)), L(rgb(160, 151, 138)), 'stone');
      });
    }
    for (let i = 0; i < small; i++) {
      const u = flip(1.75 + i * 1.88);
      f.rect('glass', u - 0.39, u + 0.39, STR + 0.3, 14.85, -0.25, { col: glass, aux: [-0.03, 0.03, 3] });
      k.detail(() => {
        f.box('metal', u - 0.4, u + 0.4, 13.75, 13.8, -0.25, -0.18, frame), f.box('metal', u - 0.02, u + 0.02, 13.8, 14.7, -0.25, -0.18, frame);
        f.box('stone', u + 0.86, u + 1.0, 14.95, TOP - 1.2, 0, 0.12, stone), f.box('stone', u + 0.8, u + 1.06, 14.85, 14.97, 0, 0.16, stone);
      });
      f.wash(u + 0.5, u + 1.36, STR + 0.14, 14.6, 0.02, rgb(96, 84, 50));
    }
    for (let i = 0; i <= n; i++) {
      const u = flip(3.4 + (i - 1) * 3.72);
      if (u > u0 + 0.8 && u < u1 - 0.8) for (const [e, v] of [[1.15, 40], [0.85, 42], [0.5, 44], [0.22, 40]]) f.wash(Math.max(u0, u - e), Math.min(u1, u + e), LEDGE + 0.1, 7.4 + (1.2 - e) * 1.6, 0.02, rgb(v * 1.15, v, v * 0.62));
    }
    f.wash(u0, u1, LEDGE, 13, 0.015, rgb(66, 56, 44)), f.wash(u0, u1, STR + 0.14, TOP, 0.015, rgb(70, 60, 34));
    trim(f, u0, u1);
    // blocks under the cornice
    k.detail(() => {
      for (let u = u0 + 0.2; u < u1; u += 0.42) f.box('stone', u - 0.1, u + 0.1, TOP - 1.0, TOP - 0.62, 0, 0.42, stone);
    });
  };
  /** String course, cornice and base mouldings, on the flat and round the ends. */
  const trim = (f: Face, u0: number, u1: number, lo = true) => {
    for (const [a, b, d] of [[STR - 0.14, STR + 0.12, 0.13], [TOP - 1.22, TOP - 1.0, 0.16], [TOP - 0.62, TOP - 0.34, 0.5], [TOP - 0.34, TOP, 0.68]]) f.box('stone', u0, u1, a, b, -0.05, d, stone);
    if (lo) f.box('stone', u0, u1, LEDGE - 0.42, LEDGE, -0.05, 0.24, dressed), f.box('stone', u0, u1, LEDGE - 0.8, LEDGE - 0.42, -0.05, 0.12, dressed);
    f.wash(u0, u1, TOP - 0.7, TOP - 1.6, 0.17, night);
  };
  const S = new Face(k, sw, se), E = new Face(k, e0, ne);
  front(S, 0, 21.2, 1, true), front(E, 3, E.len, -1, false);
  // the ends rolling in to the tower
  const turn = (f: Face, u: number, s: 1 | -1) => {
    const c = f.xz(u, -2.3), a = Math.atan2(f.n[1], f.n[0]);
    for (const g of along(k, s === 1 ? arc(c, 2.3, a, a - 1.5, 7) : arc(c, 2.3, a + 1.5, a, 7))) g.rect('stone', 0, g.len, LEDGE, TOP - 1.2, 0, tile), trim(g, 0, g.len);
  };
  turn(S, 21.2, 1), turn(E, 3, -1);
  // the tower
  const c: V2 = [5195.6, -734.9], R = 4.9, ring = (r: number, n = 30) => along(k, arc(c, r, 2.75, -1.05, n)), H = 17.9;
  const bays = [2.02, 1.5, 0.98, 0.46, -0.06], w = 0.155;
  for (const a of [2.75, ...bays, -1.05].slice(0, -1).map((v, i, q) => [v, q[i + 1] ?? -1.05] as V2)) {
    const [p, q] = a, wall = along(k, arc(c, R, p - (p === 2.75 ? 0 : w), q + (q === -1.05 ? 0 : w), 3));
    for (const f of wall) f.rect('stone', 0, f.len, LEDGE, H, 0, dressed);
    if (p !== 2.75 && q !== -1.05)
      for (const e of [0.27, 0.73]) {
        // a pair of plaited pilasters between two rows of windows: rings one on another
        const t = p + (q - p) * e, x = c[0] + Math.cos(t) * R, z = c[1] + Math.sin(t) * R;
        k.tube('stone', x, z, 0.19, LEDGE, H - 0.4, stone, 7);
        k.detail(() => {
          for (let y = LEDGE + 0.3; y < H - 0.6; y += 0.66) k.tube('stone', x, z, 0.29, y, y + 0.34, stone, 8);
        });
      }
  }
  for (const a of bays) {
    const f = new Face(k, [c[0] + Math.cos(a + w) * R, c[1] + Math.sin(a + w) * R], [c[0] + Math.cos(a - w) * R, c[1] + Math.sin(a - w) * R]), l = f.len, m = l / 2, h: Hole[] = [[LEDGE + 0.3, 6.7], [8.3, 10.5], [11.9, 14.3]].map(([y0, y1]) => ({ u0: 0.06, u1: l - 0.06, y0, y1 }));
    const oval = Array.from({ length: 14 }, (_, i) => [m + Math.cos((i / 14) * Math.PI * 2) * 0.44, 15.9 + Math.sin((i / 14) * Math.PI * 2) * 0.74] as V2);
    f.wall('stone', 0, l, LEDGE, 14.9, h, dressed), pierced(k, f, 'stone', 0, l, 14.9, H, [oval], dressed, 0.2);
    f.plate('glass', oval, -0.2, -0.2, { col: glass, aux: [-0.02, 0.02, 3] });
    for (const q of h) f.glass(q.u0, q.u1, q.y0, q.y1, -0.16, { nu: 2, nv: 2, col: glass, line: 0.035, use: 3 });
    k.detail(() => {
      for (const q of h) f.reveal('stone', q, 0.16, dressed), f.frame(q, -0.16, 0.07, 0.07, frame);
      f.box('stone', 0.14, l - 0.14, 6.95, 8.05, 0, 0.06, L(rgb(160, 152, 140))), f.box('stone', m - 0.24, m + 0.24, 10.95, 11.45, 0, 0.08, L(rgb(160, 152, 140)));
    });
  }
  // base of the tower with the theatre's name on it, the lit disc on its head
  for (const f of ring(R + 0.75)) f.box('stone', 0, f.len, LEDGE - 0.9, LEDGE + 0.05, -0.9, 0, dressed), f.box('stone', 0, f.len, LEDGE + 0.05, LEDGE + 0.2, -0.9, 0.08, stone);
  const head = ring(R + 0.55);
  for (const f of head) f.box('stone', 0, f.len, H, H + 0.45, -0.7, 0, stone), f.box('face', 0, f.len, H + 0.45, H + 1.1, -0.8, 0.06, G(rgb(84, 156, 170), 0.02, 1));
  k.cap('metal', arc(c, R + 0.55, 0, Math.PI * 2 - 0.2, 30), H + 1.1, L(rgb(104, 108, 108)));
  for (const f of ring(R + 0.03)) f.wash(0, f.len, LEDGE + 0.2, 15, 0, rgb(84, 68, 50));
  k.cap('stone', arc(c, R + 0.5, 0, Math.PI * 2 - 0.2, 24), H, stone, true);
  // the name: letters one by one round the ring
  const q0 = new Face(k, [c[0] + Math.cos(1.92) * (R + 0.85), c[1] + Math.sin(1.92) * (R + 0.85)], [c[0] + Math.cos(1.05) * (R + 0.85), c[1] + Math.sin(1.05) * (R + 0.85)]);
  put(q0, 'theatre', q0.len / 2, LEDGE + 0.25, 0.62, { d: 0.45, t: 0.07, day: 0.12 });
  const q1 = new Face(k, [c[0] + Math.cos(0.98) * (R + 0.85), c[1] + Math.sin(0.98) * (R + 0.85)], [c[0] + Math.cos(0.1) * (R + 0.85), c[1] + Math.sin(0.1) * (R + 0.85)]);
  put(q1, 'theatreEn', q1.len / 2, LEDGE + 0.25, 0.5, { d: 0.45, t: 0.07, day: 0.12 });
  // its canopy of glass and the doors under it, warm light in the soffit
  for (const [r0, r1, y] of [[R - 0.6, R + 2.2, 3.72]] as const) {
    for (const f of ring(r1, 20)) f.box('metal', 0, f.len, y, y + 0.2, -0.12, 0, L(rgb(128, 130, 130)));
    const o = arc(c, r1, 2.6, -0.95, 20), i = arc(c, r0, 2.6, -0.95, 20);
    k.cap('metal', [...o, ...[...i].reverse()], y + 0.12, L(rgb(120, 126, 128), 0.6, 0));
    k.cap('stone', [...o, ...[...i].reverse()], y + 0.02, L(rgb(150, 122, 78), 0.6, 0), true);
    k.detail(() => {
      for (const [x, z] of arc(c, R + 1, 2.3, -0.7, 14)) k.box('lamp', x, y - 0.04, z, 0.12, 0.05, 0.12, 0, L(rgb(255, 226, 170)), true);
    });
  }
  const door = along(k, arc(c, R - 1, 2.45, -0.8, 9));
  door.forEach((f, i) => hall(k, f, 0, f.len, 0.05, 3.7, 0, ['lobby'], 131 + i, rgb(150, 112, 60), { fill: i > 1 && i < 7 ? 9 : 0, bay: 1, bar: 2.5, col: rgb(112, 84, 46) }));
  for (const a of [2.4, 1.76, 1.24, 0.72, 0.2, -0.4]) column(k, [c[0] + Math.cos(a) * (R - 0.35), c[1] + Math.sin(a) * (R - 0.35)], 0.3, 0, LEDGE - 0.9, L(rgb(140, 118, 84)), 'stone');
  k.cap('stone', arc(c, R + 0.6, 0, Math.PI * 2 - 0.2, 24), 0.05, L(rgb(124, 118, 110), 0.6, 0.6));
  // shops along both streets under a run of light boxes
  for (const [f, u0, u1] of [[S, 0, 22.4], [E, 1.6, E.len]] as [Face, number, number][]) {
    const n = Math.round((u1 - u0) / 3.72), wd = (u1 - u0) / n;
    f.rect('stone', u0, u1, 3.4, LEDGE - 0.7, 0, dressed);
    hall(k, f, u0, u1, 0.05, 3.4, -0.3, f === S ? ['bakery', 'cafe', 'books'] : ['cafe', 'books', 'lobby'], f === S ? 141 : 147, rgb(128, 116, 98), { fill: f === S ? 14 : 7, bay: 1.24, bar: 2.6 });
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(u0, u0 + i * wd - 0.28), Math.min(u1, u0 + i * wd + 0.28), 0, 3.4, -0.32, 0.05, dressed);
    f.box('metal', u0, u1, 3.32, 4.34, 0, 1.0, L(rgb(106, 106, 104)));
    f.box('metal', u0, u1, 4.34, 4.46, 0, 1.2, L(rgb(120, 118, 114)));
    for (let i = 0; i < n; i++) for (const e of [0.06, 0.53]) f.box('face', u0 + (i + e) * wd, u0 + (i + e + 0.41) * wd, 3.6, 3.98, 1.0, 1.05, G(rgb(206, 208, 206), 0.02, 0.9));
  }
  // the play's banner by the tower
  const bu = 19.65;
  S.box('metal', bu - 0.86, bu + 0.86, LEDGE + 0.5, 12.1, 0.02, 0.14, L(rgb(196, 196, 192)));
  S.pic('euljiro_play', bu - 0.78, bu + 0.78, LEDGE + 0.6, 12, 0.15, 0.1, 0, 'sign');
  S.box('face', bu - 0.8, bu + 0.8, LEDGE + 0.12, LEDGE + 0.36, 0.1, 0.5, G(rgb(210, 208, 196), 0.02, 0.9));
  // the back, plain
  const back: V2[] = [ne, [5167.2, -762.75], [5168, -751], [5161.6, -747.9], [5164, -735.05], [5171.9, -735], sw];
  for (const f of along(k, back)) f.rect('stone', 0, f.len, 0, TOP - 0.6, 0, L(rgb(128, 120, 110), 1.6, 0.8)), f.box('stone', 0, f.len, TOP - 0.6, TOP, -0.3, 0.1, stone);
  k.cap('conc', [sw, S.xz(23), [5197, -733], [5198, -738], ne, ...back.slice(1, -1)], TOP - 0.5, L(rgb(106, 104, 100)));
  // the stone attic and the glass boxes at the west end, the drum of the auditorium
  k.block('stone', [[5173.6, -728], [5181, -729.6], [5179.4, -738.6], [5172, -737]], TOP - 0.5, 19.6, L(rgb(128, 118, 105), 1.2, 0.6));
  for (const f of k.faces([[5174.2, -733.6], [5181.4, -735], [5180, -742.4], [5172.8, -741]])) f.glass(0, f.len, TOP, 22.8, 0, { nu: 5, nv: 3, col: rgb(58, 74, 74), line: 0.03 });
  k.cap('metal', [[5174.2, -733.6], [5181.4, -735], [5180, -742.4], [5172.8, -741]], 22.8, L(rgb(110, 118, 118)));
  const m: V2 = [5181, -741.5], ax = 8.6, az = 9.4, th = 0.2, N = 40;
  const oval = (g: number): V2[] => Array.from({ length: N }, (_, i) => {
    const a = -(i / N) * Math.PI * 2, x = Math.cos(a) * (ax + g), z = Math.sin(a) * (az + g);
    return [m[0] + x * Math.cos(th) + z * Math.sin(th), m[1] - x * Math.sin(th) + z * Math.cos(th)];
  });
  const sheet = L(rgb(82, 94, 90), 1.35, 0);
  for (const f of along(k, [...oval(0), oval(0)[0]])) {
    f.rect('metal', 0, f.len, TOP - 0.5, 24.2, 0, sheet);
    f.glass(0, f.len, 24.2, 27.6, 0.02, { nu: 1, nv: 2, col: rgb(120, 134, 134), line: 0.05, use: 3 });
    f.box('metal', 0, f.len, 24, 24.25, 0, 0.12, L(rgb(110, 120, 116)));
  }
  for (const f of along(k, [...oval(0.9), oval(0.9)[0]])) f.box('metal', 0, f.len, 27.6, 28.1, -0.95, 0, L(rgb(100, 112, 110)));
  const lid = oval(0.9), mid = oval(-5);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    k.quad('metal', [lid[i][0], 28.1, lid[i][1]], [lid[j][0], 28.1, lid[j][1]], [mid[j][0], 29.8, mid[j][1]], [mid[i][0], 29.8, mid[i][1]], sheet);
  }
  k.cap('metal', mid, 29.8, sheet);
}

/**
 * A bank at the crossing: dark blue glass on two streets parted by a round tower of ribbed grey stone with the bank's name; below the
 * tower a screen bent round the corner; under it three storeys of pale panels with a toy shop's pictures between two lines of light.
 */
export function drumBank(k: Kit) {
  const w: V2 = [5208.55, -745.5], c: V2 = [5212.1, -723.9], e: V2 = [5239.9, -728.95], GL = rgb(22, 48, 82), TOP = 29.2, POD = 10.3, white = L(rgb(168, 164, 163), 1.6, 0), pale = L(rgb(178, 170, 170));
  const back: V2[] = [e, [5238.75, -738.3], [5254.1, -743.85], [5251.3, -752.95], [5242.65, -750.1], [5239.15, -761.15], [5234.9, -759.85], [5235.8, -756.1], [5225.9, -754.35], [5226.3, -749.3], w];
  const W = new Face(k, w, c), S = new Face(k, c, e);
  // glass of the upper storeys, a hand inside the podium, parted at the corner
  for (const [f, u0, u1] of [[W, 0, W.len - 4.6], [S, 4.6, S.len]] as [Face, number, number][]) {
    f.glass(u0, u1, POD, TOP, -0.35, { nu: Math.round((u1 - u0) / 1.45), nv: 10, col: GL, line: 0.03, use: -1 });
    f.glass(u0, u1, TOP, TOP + 1.5, -0.35, { nu: Math.round((u1 - u0) / 1.45), nv: 1, col: rgb(60, 82, 98), line: 0.05, use: -1 });
    for (let j = 1; j <= 10; j++) if (j % 2) f.box('metal', u0, u1, POD + j * 1.89 - 0.05, POD + j * 1.89 + 0.05, -0.35, -0.22, L(rgb(54, 66, 78)));
    f.box('metal', u0, u1, TOP + 1.45, TOP + 1.6, -0.5, -0.2, L(rgb(92, 106, 116)));
    const g = new Face(k, f === W ? f.xz(u1, -0.35) : f.xz(u0, -3.4), f === W ? f.xz(u1, -3.4) : f.xz(u0, -0.35));
    g.rect('metal', 0, g.len, POD, TOP + 1.5, 0, L(rgb(46, 54, 62)));
  }
  k.detail(() => {
    // a few windows tipped open
    const R = rng(9);
    for (const f of [W, S]) for (let i = 0; i < 9; i++) {
      const u = 5 + R() * (f.len - 11), y = 17.8 + Math.floor(R() * 5) * 1.89;
      f.box('metal', u, u + 1.35, y, y + 0.7, -0.33, -0.1, L(rgb(28, 40, 54)));
      const v = 5 + R() * (f.len - 11), z = 17.86 + Math.floor(R() * 5) * 1.89;
      f.glass(v, v + 1.4, z, z + 1.75, -0.33, { nu: 1, nv: 1, col: GL, line: 0.03, use: 3 });
    }
  });
  for (const f of along(k, back)) f.rect('stone', 0, f.len, 0, TOP, 0, L(rgb(112, 108, 104), 1.4, 0.7)), f.box('stone', 0, f.len, TOP - 0.1, TOP + 1.2, -0.25, 0, L(rgb(112, 108, 104)));
  k.cap('conc', [w, W.xz(W.len - 4, -0.4), S.xz(4, -0.4), ...back.slice(0, -1)], TOP - 0.1, L(rgb(108, 108, 106)));
  // the round tower
  const t: V2 = [S.xz(3.5, -3.4)[0], S.xz(3.5, -3.4)[1]], rib = L(rgb(104, 98, 95), 0, 1.02);
  for (const f of along(k, arc(t, 2.5, Math.PI * 2, 0, 28))) {
    f.rect('stone', 0, f.len, POD, 32, 0, rib);
    k.detail(() => {
      for (let y = 11.2; y < 31.5; y += 1.02) f.box('stone', 0, f.len, y, y + 0.09, 0, 0.045, L(rgb(84, 79, 77)));
    });
    f.box('metal', 0, f.len, 31.3, 32.1, -0.1, 0.07, L(rgb(72, 70, 70)));
  }
  k.cap('metal', arc(t, 2.5, 0, Math.PI * 1.93, 28), 32, L(rgb(90, 88, 88)));
  const a = Math.atan2(c[1] - t[1], c[0] - t[0]), N = new Face(k, [t[0] + Math.cos(a + 0.62) * 2.5, t[1] + Math.sin(a + 0.62) * 2.5], [t[0] + Math.cos(a - 0.62) * 2.5, t[1] + Math.sin(a - 0.62) * 2.5]);
  put(N, 'sbank', N.len / 2, 26, 1.0, { d: 0.5, t: 0.12, fit: 2.7 });
  // the mark over it: a leaf in a ring
  const disc = (u: number, y: number, r: number, n = 20): V2[] => Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r]);
  N.plate('face', disc(N.len / 2, 28.5, 0.95), 0.48, 0.6, G(rgb(212, 214, 214), 0.05, 1)), N.plate('metal', [[N.len / 2 - 0.5, 28], [N.len / 2 + 0.1, 28.05], [N.len / 2 + 0.55, 29], [N.len / 2 - 0.15, 28.95]], 0.6, 0.63, L(rgb(58, 66, 74)));
  // podium: pale panels round the corner
  const path = (d: number, r = 3.2) => along(k, round(w, c, e, r, 8, d)), P = path(0.35), last = P.length - 1;
  for (const f of P) {
    f.rect('metal', 0, f.len, 3.9, 9.3, 0, white);
    f.rect('stone', 0, f.len, 3.05, 3.9, 0, pale);
  }
  for (const f of path(0.95)) f.box('metal', 0, f.len, 9.35, POD, -1, 0, L(rgb(152, 150, 150))), f.box('face', 0, f.len, 9.5, 10.15, 0, 0.03, G(rgb(214, 214, 214), 0.04, 1.1));
  for (const f of path(0.6)) f.box('metal', 0, f.len, 3.55, 3.95, -0.5, 0, L(rgb(140, 138, 138))), f.box('face', 0, f.len, 3.62, 3.86, 0, 0.03, G(rgb(214, 212, 208), 0.03, 1));
  k.cap('metal', round(w, c, e, 3.2, 8, 0.95).concat([[5226, -742]]), POD, L(rgb(120, 120, 120)));
  // the shop's pictures on the flat parts, between pilasters
  const fw = P[0], fs = P[last];
  for (const [f, u0, u1, ids] of [[fw, fw.len - 14.6, fw.len - 0.4, ['pal2', 'pal1', 'pal3']], [fs, 0.4, fs.len - 0.5, ['pal3', 'pal2', 'pal1', 'pal3', 'pal2']]] as [Face, number, number, string[]][]) {
    const n = ids.length, s = (u1 - u0) / n;
    ids.forEach((id, i) => f.pic('euljiro_' + id, u0 + i * s + 0.55, u0 + (i + 1) * s - 0.55, 4.15, 9.2, 0.03, 0.1, 0, 'sign'));
    for (let i = 0; i <= n; i++) f.box('metal', u0 + i * s - 0.34, u0 + i * s + 0.34, 3.95, 9.35, 0, 0.12, pale);
    k.detail(() => {
      for (let i = 0; i <= n; i++) for (const y of [5.2, 7]) f.box('metal', u0 + i * s - 0.2, u0 + i * s + 0.2, y, y + 1.4, 0.12, 0.15, L(rgb(150, 142, 142)));
    });
    f.wash(u0, u1, 9.3, 5, 0.17, rgb(150, 120, 126)), f.wash(u0, u1, 3.96, 6, 0.17, rgb(110, 92, 92));
  }
  // the middle picture bent round the corner in a frame of light
  const bend = P.slice(1, last).map((f) => [f, 0, f.len] as [Face, number, number]);
  wrap(k, 'euljiro_palbig', bend, 4.2, 9.1, 0.06, 0.1);
  const lit = G(rgb(214, 210, 214), 0.05, 1.2);
  for (const [f] of bend) f.box('face', 0, f.len, 4.05, 4.2, 0.02, 0.2, lit), f.box('face', 0, f.len, 9.08, 9.24, 0.02, 0.2, lit);
  bend[0][0].box('face', 0, 0.16, 4.1, 9.2, 0.02, 0.2, lit), bend[bend.length - 1][0].box('face', bend[bend.length - 1][0].len - 0.16, bend[bend.length - 1][0].len, 4.1, 9.2, 0.02, 0.2, lit);
  // the screen above, wider: two flat wings and the bend
  const Q = path(0.75), q0 = Q[0], q1 = Q[Q.length - 1], scr: [Face, number, number][] = [[q0, q0.len - 3.6, q0.len], ...Q.slice(1, -1).map((f) => [f, 0, f.len] as [Face, number, number]), [q1, 0, 4]];
  wrap(k, 'euljiro_screen', scr, 10.75, 16.9, 0.06, 0.16);
  for (const [f, u0, u1] of scr) f.box('metal', u0, u1, 10.6, 17.05, -0.9, 0.03, L(rgb(44, 46, 50)), true);
  // white boards on the glass beside it
  W.box('face', W.len - 14.6, W.len - 8.2, 12.2, 13.9, -0.35, -0.05, G(rgb(198, 200, 200), 0.05, 0.9));
  S.box('metal', 8, S.len - 1.2, 10.7, 17.4, -0.35, -0.05, L(rgb(166, 160, 157), 0, 0)), S.pic('euljiro_soft', 8.1, S.len - 1.3, 10.8, 17.3, -0.03, 0.08, 0, 'sign');
  // ground floor: the bank to the west, the toy shop at the corner
  for (const [i, f] of path(-0.4, 2.8).entries()) hall(k, f, 0, f.len, 0.05, 3.05, 0, i === 0 ? ['bank', 'bank', 'cafe'] : ['clothes', 'shoes', 'books'], 151 + i, rgb(166, 150, 146), { fill: i === 0 || i === last ? 14 : f.len, bay: 1.5, bar: 2.45, col: rgb(150, 146, 144), door: i === last ? 4 : undefined });
  for (const f of [fw, fs]) for (let u = 0.3; u < f.len; u += 5.6) f.box('stone', u, u + 0.7, 0, 3.1, -0.75, 0, pale, true);
  k.cap('metal', round(w, c, e, 3.2, 8, 0.35).concat([[5226, -742]]), 3.05, pale, true);
  const mid = P[Math.round(last / 2)];
  mid.box('metal', -1.6, mid.len + 1.6, 2.5, 3.1, 0.25, 0.4, L(rgb(28, 28, 30)), true), put(mid, 'pals', mid.len / 2, 2.62, 0.36, { d: 0.41, t: 0.05 });
  fw.box('metal', fw.len - 5.4, fw.len - 4.2, 0.4, 3, 0.05, 0.3, L(rgb(178, 172, 170)), true), fw.box('face', fw.len - 5.25, fw.len - 4.35, 0.8, 2.8, 0.3, 0.32, G(rgb(150, 44, 40), 0.05, 0.9));
  put(fw, 'sbank', 3.6, 3.12, 0.38, { d: 0.12, t: 0.05, col: rgb(44, 66, 110) });
}

/**
 * A bank's branch behind a curtain: folded translucent sheets hang in four tiers from the roof, round the corner in a wide bow,
 * a line of light under each tier; at the crossing the lowest one is cut away for the entrance.
 */
export function curtainBank(k: Kit) {
  const e: V2 = [5238.55, -712.4], c: V2 = [5216.3, -708.45], s: V2 = [5218.55, -694.8], ne: V2 = [5240.15, -697.1], TOP = 24.7, tiers = [4.05, 8.4, 14.5, 20.45, 24.5];
  const line = (d: number) => round(e, c, s, 4.6, 14, d), len = (p: V2[]) => p.slice(1).reduce((q, v, i) => q + Math.hypot(v[0] - p[i][0], v[1] - p[i][1]), 0);
  /** The point t metres along a line of points, d out of it. */
  const at = (p: V2[], t: number, d: number): V2 => {
    for (let i = 0; i + 1 < p.length; i++) {
      const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
      if (t <= l || i + 2 === p.length) {
        const u = [(p[i + 1][0] - p[i][0]) / l, (p[i + 1][1] - p[i][1]) / l];
        return [p[i][0] + u[0] * t - u[1] * d, p[i][1] + u[1] * t + u[0] * d];
      }
      t -= l;
    }
    return p[0];
  };
  const O = line(0), full = len(O), n = Math.round(full / 0.25), open0 = 15.4, open1 = 26.4;
  const tone: RGB[] = [rgb(118, 108, 116), rgb(116, 104, 118), rgb(110, 104, 122), rgb(106, 104, 126)], hue: RGB[] = [rgb(120, 26, 92), rgb(150, 24, 120), rgb(104, 34, 150), rgb(60, 40, 150)];
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < n; i++) {
      const a = (full * i) / n, b = (full * (i + 1)) / n, d = (q: number) => (q % 2 ? 0.13 : 0.02), p = at(O, a, d(i)), q = at(O, b, d(i + 1)), cut = a > open0 && b < open1;
      const y0 = j ? tiers[j] : cut ? tiers[0] : 0.5, y1 = tiers[j + 1] - 0.1, v = i % 3 === 0 ? 0.94 : i % 2 ? 1 : 0.88, l: Look = { col: [tone[j][0] * v, tone[j][1] * v, tone[j][2] * v], aux: [0.02, 0.2 + 0.05 * ((i * 7) % 3), 0] };
      k.quad('face', [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], l);
    }
  for (const f of along(k, line(0.24))) for (const y of [...tiers.slice(1), tiers[0] + 0.04]) f.box('metal', 0, f.len, y - 0.14, y + 0.12, -0.25, 0, L(rgb(140, 136, 142))), y > 5 && f.box('face', 0, f.len, y - 0.1, y + 0.05, 0, 0.05, G(rgb(206, 192, 214), 0.05, 1.25));
  // the coloured light behind the sheets, strongest under each line; shapes cut out of the lower tiers
  for (const [i, f] of along(k, line(0.16)).entries()) for (let j = 0; j < 4; j++) {
    const lo = j ? tiers[j] : i ? tiers[0] : 1;
    f.wash(0, f.len, tiers[j + 1] - 0.15, lo + (j ? 0.4 : 1.2), 0, hue[j]);
    if (j) f.wash(0, f.len, lo + 0.15, lo + 2.6, 0, hue[j]);
  }
  k.detail(() => {
    const white = G(rgb(186, 186, 190), 0.02, 0.7), R = rng(23);
    for (const [t0, t1] of [[2, 14], [28, 34]]) for (let i = 0; i < 6; i++) {
      const t = t0 + (t1 - t0) * R(), f = new Face(k, at(O, t, 0.2), at(O, t + 1, 0.2)), y = 5 + R() * 8, a = R() * 6, q = 0.4 + R() * 0.5;
      const P = (e: number, g: number): V2 => [Math.cos(a + e) * (q + g), y + Math.sin(a + e) * (q + g)];
      for (let j = 0; j < 7; j++) f.plate('face', [P(j * 0.3, 0), P(j * 0.3, 0.17 * Math.sin((j / 7) * 3.1)), P(j * 0.3 + 0.3, 0.17 * Math.sin(((j + 1) / 7) * 3.1)), P(j * 0.3 + 0.3, 0)], 0, 0.02, white, white);
    }
    const b = new Face(k, at(O, 12.9, 0.2), at(O, 13.9, 0.2));
    b.box('metal', 0, 0.42, 5.4, 9, 0, 0.03, L(rgb(168, 150, 70)));
  });
  // the house behind, and its other two sides
  for (const f of along(k, line(-0.9))) f.glass(0, f.len, 4.4, TOP - 0.4, 0, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 6, col: rgb(48, 50, 56), line: 0.03 });
  for (const f of along(k, [s, ne, e])) f.rect('stone', 0, f.len, 0, TOP, 0, L(rgb(124, 122, 120), 1.5, 0.8));
  sunk(k, new Face(k, s, ne), 'stone', 5, 23, [0, 1, 2, 3].flatMap((j) => [4, 9.6, 15.2].map((u) => ({ u0: u, u1: u + 2.6, y0: 6.3 + j * 4.2, y1: 8 + j * 4.2 }))), L(rgb(124, 122, 120), 1.5, 0.8), { col: rgb(46, 54, 60), d: 0.02, deep: 0.15 });
  k.cap('conc', [...line(-0.4), ne], TOP - 0.5, L(rgb(112, 112, 112)));
  for (const f of along(k, line(0.1))) f.box('metal', 0, f.len, TOP - 0.2, TOP, -0.35, 0.1, L(rgb(132, 130, 136)));
  k.box('metal', 5230, TOP - 0.5, -703.5, 5, 2.6, 3.4, 0.17, L(rgb(134, 134, 134), 1.2, 0));
  // ground floor: at the bow a white hall set back under a coffered ceiling, shops along the rest
  const cutF = (t0: number, t1: number, d: number, m: number) => along(k, Array.from({ length: m + 1 }, (_, i) => at(O, t0 + ((t1 - t0) * i) / m, d)));
  const [north] = cutF(0.2, open0, -0.8, 1), [west] = cutF(open1, full - 0.2, -0.8, 1);
  hall(k, north, 0, north.len, 0.05, 4, 0, ['beauty', 'clothes'], 161, rgb(158, 152, 150), { fill: 14, bay: 1.6, bar: 2.8 });
  hall(k, west, 0, west.len, 0.05, 4, 0, ['beauty', 'shoes'], 167, rgb(158, 152, 150), { fill: 7, bay: 1.6, bar: 2.8 });
  const p0 = at(O, open0 + 0.2, -2.3), p1 = at(O, open1 - 0.2, -2.3), hallF = new Face(k, p0, p1);
  hall(k, hallF, 0, hallF.len, 0.05, 3.5, 0, ['bank'], 171, rgb(170, 172, 166), { fill: hallF.len, bay: 1.45, bar: 2.6, col: rgb(120, 98, 66), door: hallF.len / 2 - 1.8 });
  hallF.box('metal', 0, hallF.len, 3.5, 3.86, -0.2, 0.05, L(rgb(118, 96, 62)));
  const bow = Array.from({ length: 9 }, (_, i) => at(O, open0 + ((open1 - open0) * i) / 8, 0.05));
  k.cap('stone', [...bow, p1, p0], 3.86, L(rgb(172, 168, 158)), true), k.cap('stone', [...bow, p1, p0], 0.05, L(rgb(140, 137, 132), 0.8, 0.8));
  k.detail(() => {
    // coffers in the ceiling
    const R = rng(3);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) if (R() > 0.25) {
      const u = 0.9 + j * ((hallF.len - 1.4) / 9) + (i % 2) * 0.3, p = hallF.xz(u, 0.5 + i * 0.5);
      k.box('stone', p[0], 3.74, p[1], 0.2, 0.12, 0.2, Math.atan2(-hallF.t[1], hallF.t[0]), L(rgb(146, 141, 130)), true);
    }
  });
  for (const [a, b] of [[at(O, open0, 0), p0], [p1, at(O, open1, 0)]] as [V2, V2][]) {
    const f = new Face(k, a, b);
    f.box('stone', 0, f.len, 0, 3.9, -0.12, 0.12, L(rgb(160, 156, 150), 1.4, 1.3), true);
  }
  put(hallF, 'wbank', hallF.len / 2, 3.55, 0.26, { d: 0.06, t: 0.04 });
  // the branch's sign upright at the east end, small names on the west side
  const nf = new Face(k, O[0], O[1]), up = new Face(k, nf.xz(2.2, 0.3), nf.xz(2.2, 1.35)), down = new Face(k, nf.xz(2.42, 1.35), nf.xz(2.42, 0.3));
  for (const f of [up, down]) f.rect('metal', 0, f.len, 9.4, 15.6, 0, L(rgb(44, 58, 92))), put(f, 'wbank', f.len / 2, 14.5, 0.8, { down: 1.25, d: 0.01, t: 0.05 });
  nf.box('metal', 2.2, 2.42, 9.4, 15.6, 0.28, 1.37, L(rgb(44, 58, 92)));
  const wf = new Face(k, O[O.length - 2], O[O.length - 1]);
  wf.box('face', wf.len - 1.9, wf.len - 0.9, 3.2, 4.4, 0.3, 0.36, G(rgb(176, 66, 104), 0.05, 1)), put(wf, 'glow', wf.len - 1.5, 2.3, 0.4, { d: 0.3, t: 0.04 }), put(wf, 'floor', wf.len - 3.6, 2.35, 0.32, { d: 0.3, t: 0.04 });
}
