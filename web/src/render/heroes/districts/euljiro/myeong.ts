// The crossing of 명동길 and 명동중앙로: the old theatre and the bank with the round tower (the bank behind the curtain: curtain.ts).
// Measured on a 360° photograph of a June evening (docs/districts/euljiro.md), levelled by the theatre's own cornice.
import * as THREE from 'three';
import { ball, I, room } from '../../indoors';
import { fitOut } from '../../trades';
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { bankHall, camera, condenser, doors, drain, inside, meters } from '../ydp/fittings';
import { along, arc, column, DARK, G, hall, L, nameOf, put, roofGear } from './parts';

/** From a to c round the corner b with radius r, d outside of it (left to right seen from outside). */
export function round(a: V2, b: V2, c: V2, r: number, n: number, d = 0): V2[] {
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
  k.cap('metal', arc(c, R + 0.55, 0, Math.PI * 2 - 0.2, 30), H + 1.13, L(rgb(104, 108, 108)));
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
  // ---- the foyer: one room behind the round of doors, a box office of dark wood, lit bills, a lamp of many drops, people with their tickets
  const pt = (a: number, q: number): V2 => [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q], A0 = 2.25, A1 = -0.55, Q = new Face(k, pt(A0, R - 1), pt(A1, R - 1)), FH = 3.7, bend = arc(c, R - 1, A0, A1, 10), warm = rgb(150, 118, 76);
  room(k, Q, 0.02, Q.len - 0.02, 0.06, FH, 0, 8.5, { floor: rgb(140, 120, 98), wall: warm, ceil: rgb(190, 170, 136), lamps: 'none' });
  k.cap('inn', bend, 0.06, I(rgb(140, 120, 98), 0.6)), k.cap('inn', bend, FH, I(rgb(190, 170, 136), 0.8), true);
  const q9 = inside(k, Q, 0.06, 0, 436), dark9 = rgb(74, 52, 38);
  for (const f of along(k, arc(c, R - 1, 2.5, A0, 1)).concat(along(k, arc(c, R - 1, A1, -0.85, 1)))) f.rect('stone', 0, f.len, 0, FH, 0, dressed);
  for (const [n9, f] of along(k, bend).entries()) {
    f.pane(0, f.len, 0.06, FH, 0, 0.06, 1);
    k.detail(() => {
      const br = L(rgb(138, 106, 62));
      for (const u of [0, f.len]) f.box('metal', u - 0.035, u + 0.035, 0.06, FH, -0.05, 0.07, br);
      for (const y of [0.12, 2.5, FH - 0.05]) f.box('metal', 0, f.len, y - 0.045, y + 0.045, -0.04, 0.06, br);
      if (n9 > 1 && n9 < 8) { const h = n9 % 2 ? 0.16 : f.len - 0.16; f.box('metal', h - 0.018, h + 0.018, 0.75, 1.6, 0.05, 0.11, L(rgb(190, 150, 88))), f.rect('face', 0.2, f.len - 0.2, 1.68, 1.74, 0.01, G(rgb(206, 190, 150), 0.03, 0.3)); }
    });
  }
  k.detail(() => {
    const m = Q.len / 2;
    q9.box(m - 2.6, m + 2.6, 0, 1.05, 6.2, 6.9, dark9), q9.box(m - 2.7, m + 2.7, 1.05, 1.1, 6.1, 7, rgb(206, 190, 160)), q9.box(m - 2.6, m + 2.6, 2.5, 3, 6.3, 6.5, dark9), Q.letters(nameOf('theatre'), m, 2.68, 0.24, { col: rgb(236, 206, 140), d: -6.28, t: 0.03, day: 0.6, night: 6.3, m: 'inn', ms: 'inn' });
    for (const u of [m - 1.3, m + 1.3]) q9.who(u, 7.5), q9.box(u - 0.04 - 0.5, u - 0.5, 1.1, 2.1, 6.2, 6.9, rgb(190, 200, 196), 0.1);
    for (const [u, v, t] of [[m - 1.2, 5, 3.1], [m + 0.9, 4.6, 2.8], [m + 2.4, 2.4, 0.6], [m - 2.6, 2, 1.2]]) q9.who(u, v, false, t);
    for (const s9 of [-1, 1]) for (const v of [2.2, 4.4]) { const u = s9 < 0 ? 0.06 : Q.len - 0.06; q9.box(Math.min(u, u - s9 * 0.05), Math.max(u, u - s9 * 0.05), 0.9, 2.5, v - 0.55, v + 0.55, v < 3 ? rgb(186, 170, 70) : rgb(96, 112, 128), 0.7); }
    for (let i = 0; i < 30; i++) { const a = i * 2.4, e = 0.9 * Math.sqrt(i / 30), h = 2.75 - 0.5 * (1 - e) + (i % 3) * 0.12; ball(k, 'inn', q9.at(m + Math.cos(a) * e, h, 3.2 + Math.sin(a) * e), 0.06, I(rgb(255, 222, 160), 3, 3.4), 4), q9.bar([m + Math.cos(a) * e, h, 3.2 + Math.sin(a) * e], [m + Math.cos(a) * e, 3.6, 3.2 + Math.sin(a) * e], 0.006, DARK); }
    k.cap('conc', [pt(1.5, R + 0.2), pt(0.3, R + 0.2), pt(0.3, R - 0.8), pt(1.5, R - 0.8)], 0.065, L(rgb(86, 44, 40), 0.06, 0));
  });
  for (const a of [2.4, 1.76, 1.24, 0.72, 0.2, -0.4]) column(k, [c[0] + Math.cos(a) * (R - 0.35), c[1] + Math.sin(a) * (R - 0.35)], 0.3, 0, LEDGE - 0.9, L(rgb(140, 118, 84)), 'stone');
  k.cap('stone', arc(c, R + 0.6, 0, Math.PI * 2 - 0.2, 24), 0.05, L(rgb(124, 118, 110), 0.6, 0.6));
  // shops along both streets under a run of light boxes
  for (const [f, u0, u1] of [[S, 0, 22.4], [E, 1.6, E.len]] as [Face, number, number][]) {
    const n = Math.round((u1 - u0) / 3.72), wd = (u1 - u0) / n;
    f.rect('stone', u0, u1, 3.4, LEDGE - 0.7, 0, dressed);
    // (the programme shop, the café, the box for groups; offices and the actors' door along the side street)
    fitOut(k, f, f === S ? 0.3 : 3.4, f === S ? 20.6 : u1 - 0.3, 0.05, 3.4, -0.3, f === S ? ['books', 'cafe', 'cafe'] : ['cafe', 'lobby', 'books', 'office', 'office'], f === S ? 141 : 145, rgb(150, 134, 112));
    for (let i = 0; i < n; i++) {
      const a = u0 + i * wd + 0.28, b = a + wd - 0.56, kind = f === S ? [1, 0, 0, 2, 0, 1][i % 6] : [0, 0, 1, 0, 2, 0, 1, 2][i % 8], br = L(rgb(84, 62, 44));
      if (kind !== 1) f.box('stone', a, b, 0, 0.55, -0.32, -0.04, dressed);
      else f.box('stone', a, a + 0.5, 0, 3.4, -0.32, -0.02, dressed), f.box('stone', b - 0.5, b, 0, 3.4, -0.32, -0.02, dressed), doors(f, a + 0.55, b - 0.55, 0.07, 2.4, -0.28, br);
      if (kind === 2) f.box('stone', a, b, 0.55, 3.4, -0.3, -0.05, dressed), k.detail(() => {
        // a case of bills: two of them behind glass in a bronze frame under a lamp
        f.box('metal', a + 0.2, b - 0.2, 0.8, 2.75, -0.05, 0.05, br, true), f.rect('face', a + 0.28, b - 0.28, 0.88, 2.67, 0.052, G(rgb(150, 142, 126), 0.02, 0.5));
        for (const [u, id] of [[a + 0.45, 'play'], [(a + b) / 2 + 0.12, 'play']] as const) f.pic('euljiro_' + id, u, u + 0.95, 0.98, 2.58, 0.056, 0.04, 0, 'sign');
        f.pane(a + 0.26, b - 0.26, 0.86, 2.69, 0.07, 0.04, 0.8), f.box('metal', a + 0.3, b - 0.3, 2.85, 2.92, 0.05, 0.28, br, true), f.rect('lamp', a + 0.4, b - 0.4, 2.845, 2.85, 0.2, L(rgb(255, 232, 190)));
      });
      k.detail(() => { if (kind !== 2) { const m = kind ? 1 : 3, x0 = kind ? a + 0.5 : a, x1 = kind ? b - 0.5 : b; for (let t = 0; t <= m; t++) f.box('metal', x0 + ((x1 - x0) * t) / m - 0.035, x0 + ((x1 - x0) * t) / m + 0.035, kind ? 0.06 : 0.55, 3.4, -0.3, -0.18, br); f.box('metal', x0, x1, 2.5, 2.57, -0.3, -0.18, br); } });
    }
    for (const u of [u0 + 0.4, u1 - 0.5]) camera(f, u, 3.1, 0.05);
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
  // gutters' pipes at the ends of both fronts; on the walls behind a few windows, units, doors of the stage and its loading bay
  drain(S, 0.3, 0, TOP - 1.2, 0, rgb(112, 102, 90)), drain(E, E.len - 0.3, 0, TOP - 1.2, 0, rgb(112, 102, 90));
  const back: V2[] = [ne, [5167.2, -762.75], [5168, -751], [5161.6, -747.9], [5164, -735.05], [5171.9, -735], sw];
  for (const f of along(k, back)) f.rect('stone', 0, f.len, 0, TOP - 0.6, 0, L(rgb(128, 120, 110), 1.6, 0.8)), f.box('stone', 0, f.len, TOP - 0.6, TOP, -0.3, 0.1, stone);
  k.cap('conc', [sw, S.xz(23), [5197, -733], [5198, -738], ne, ...back.slice(1, -1)], TOP - 0.5, L(rgb(106, 104, 100)));
  const bw = along(k, back), bar9 = L(rgb(120, 112, 102));
  for (const [f, us] of [[bw[0], [5, 9.5, 14, 22]], [bw[1], [3, 7]], [bw[3], [3, 7, 10.5]]] as [Face, number[]][]) for (const u of us) if (u + 1.5 < f.len) for (const y of [5.6, 9.2, 12.8]) { const h: Hole = { u0: u, u1: u + 1.4, y0: y, y1: y + 1.5 }; f.glass(h.u0, h.u1, h.y0, h.y1, 0.02, { nu: 2, nv: 1, col: glass, line: 0.035 }), k.detail(() => { f.frame(h, 0, 0.07, 0.09, bar9), f.box('stone', u - 0.1, u + 1.5, y - 0.12, y, 0, 0.1, bar9); }), y > 6 && y < 12 && condenser(f, u + 2.1 < f.len ? u + 2 : u - 0.6, y - 0.3); }
  drain(bw[0], 2, 0, TOP - 0.6, 0, rgb(120, 114, 104)), drain(bw[3], 1.2, 0, TOP - 0.6, 0, rgb(120, 114, 104)), meters(bw[3], 5, 1.3, 5), camera(bw[0], 12, 4.6);
  k.detail(() => { bw[0].box('metal', 16, 20, 0.04, 3.8, 0, 0.08, L(rgb(104, 104, 100), 0, 0.1)), bw[0].box('metal', 15.9, 20.1, 3.8, 4, 0, 0.3, L(rgb(84, 82, 78)), true), bw[0].box('metal', 11.4, 12.4, 0.04, 2.15, 0, 0.06, L(rgb(92, 88, 82))); });
  roofGear(k, new Face(k, sw, se), TOP - 0.5, { units: [7.5, -33, 6], vents: [[5, -33], [20, -30]], duct: [8, 17, -35.5], house: [18, 22, -27, -22] });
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
    f.glass(u0, u1, POD, TOP, -0.35, { nu: Math.round((u1 - u0) / 1.45), nv: 10, col: GL, line: 0.03, use: 0 });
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
  k.detail(() => { for (const g of [-0.42, 0.42]) N.box('metal', N.len / 2 + g - 0.02, N.len / 2 + g + 0.02, 25.6, 26.9, 0.05, 0.5, L(rgb(70, 68, 68))); });
  put(N, 'sbank', N.len / 2, 26, 1.0, { d: 0.5, t: 0.12, fit: 2.7 });
  // the mark over it: a leaf in a ring
  const disc = (u: number, y: number, r: number, n = 20): V2[] => Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r]);
  N.plate('face', disc(N.len / 2, 28.5, 0.95), 0.48, 0.6, G(rgb(212, 214, 214), 0.05, 1)), N.plate('metal', [[N.len / 2 - 0.5, 28], [N.len / 2 + 0.1, 28.05], [N.len / 2 + 0.55, 29], [N.len / 2 - 0.15, 28.95]], 0.6, 0.63, L(rgb(58, 66, 74)));
  // podium: pale panels round the corner
  const END = S.len - 6.2, e2 = S.xz(END), path = (d: number, r = 3.2) => along(k, round(w, c, e2, r, 8, d)), P = path(0.35), last = P.length - 1;
  for (const f of P) {
    f.rect('metal', 0, f.len, 3.9, 9.3, 0, white);
    f.rect('stone', 0, f.len, 3.05, 3.9, 0, pale);
  }
  for (const f of path(0.95)) f.box('metal', 0, f.len, 9.35, POD, -1, 0, L(rgb(152, 150, 150))), f.box('face', 0, f.len, 9.5, 10.15, 0, 0.03, G(rgb(214, 214, 214), 0.04, 1.1));
  for (const f of path(0.6)) f.box('metal', 0, f.len, 3.55, 3.95, -0.5, 0, L(rgb(140, 138, 138))), f.box('face', 0, f.len, 3.62, 3.86, 0, 0.03, G(rgb(214, 212, 208), 0.03, 1));
  k.cap('metal', round(w, c, e2, 3.2, 8, 0.95).concat([[5226, -742]]), POD, L(rgb(120, 120, 120)));
  // the shop's pictures on the flat parts, between pilasters
  const fw = P[0], fs = P[last];
  for (const [f, u0, u1, ids] of [[fw, fw.len - 14.6, fw.len - 0.4, ['pal2', 'pal1', 'pal3']], [fs, 0.4, fs.len - 0.5, ['pal3', 'pal2', 'pal1']]] as [Face, number, number, string[]][]) {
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
  // ---- ground floor: the toy shop round the corner, a shop for the face at its far west end; the bank under its blue board at the east end
  const G0 = path(-0.4, 2.8), gw = G0[0], gs = G0[last], tint = rgb(214, 196, 190), frame = L(rgb(150, 146, 144)), FL = 0.06, HD = 3.05;
  const q0g = G0[1].a, q1g = G0[last - 1].b, mid0 = new Face(k, q0g, q1g), shop = { floor: rgb(176, 158, 138), wall: tint, ceil: rgb(216, 212, 206), lamps: 'spots' as const };
  hall(k, gw, 0, 7.4, FL, HD, 0, ['beauty', 'cafe'], 151, rgb(190, 176, 170), { fill: 7.4, bay: 1.5, bar: 2.45, col: rgb(150, 146, 144), door: 1.9 });
  toys(k, gw, 7.5, gw.len - 0.05, FL, HD, 1), toys(k, mid0, 0.02, mid0.len - 0.02, FL, HD, 2), toys(k, gs, 0.05, gs.len - 0.1, FL, HD, 3);
  // (between the chord of the corner's room and its bent front)
  for (const [y, down] of [[FL, false], [HD, true]] as const) k.cap('inn', [q0g, ...G0.slice(1, last).map((f) => f.b)], y, I(down ? shop.ceil : shop.floor, 0.5), down);
  for (const [f, a, b] of [[gw, 7.5, gw.len], ...G0.slice(1, last).map((f) => [f, 0, f.len] as [Face, number, number]), [gs, 0, gs.len]] as [Face, number, number][]) {
    f.pane(a, b, FL, HD, 0, 0.06, 1);
    k.detail(() => { const m = Math.max(1, Math.round((b - a) / 1.5)); for (let i = 0; i <= m; i++) f.box('metal', a + ((b - a) * i) / m - 0.03, a + ((b - a) * i) / m + 0.03, FL, HD, 0, 0.1, frame); for (const y of [FL + 0.05, 2.45, HD - 0.04]) f.box('metal', a, b, y - 0.04, y + 0.04, 0, 0.09, frame); });
  }
  doors(gw, 9.8, 11.7, FL, 2.4, 0.02, frame), doors(gs, 3.9, 5.8, FL, 2.4, 0.02, frame);
  for (const [f, us] of [[fw, [0.3, 7.6, fw.len - 0.9]], [fs, [0.2, 7.2, fs.len - 0.9]]] as [Face, number[]][]) for (const u of us) f.box('stone', u, u + 0.7, 0, HD + 0.05, -0.75, 0, L(rgb(178, 170, 170), 0.9, 1.05), true);
  k.cap('metal', round(w, c, e2, 3.2, 8, 0.35).concat([[5226, -742]]), HD, pale, true), k.cap('stone', round(w, c, e2, 3.2, 8, 0.5).concat([[5226, -742]]), 0.05, L(rgb(132, 126, 120), 0.6, 0.6));
  const mid = P[Math.round(last / 2)];
  mid.box('metal', -1.6, mid.len + 1.6, 2.5, 3.1, 0.25, 0.4, L(rgb(28, 28, 30)), true), put(mid, 'pals', mid.len / 2, 2.62, 0.36, { d: 0.41, t: 0.05 });
  k.detail(() => {
    // small boards on the pale band, the lamps that wash it, cameras at the ends of the front
    for (const [f, u] of [[fs, 5.2], [fs, 11.4]] as const) f.box('metal', u, u + 2.5, 3.14, 3.5, 0, 0.12, L(rgb(30, 30, 32)), true), put(f, 'pals', u + 1.25, 3.22, 0.2, { d: 0.12, t: 0.03 });
    for (const f of P) for (let u = 0.5; u < f.len; u += 1.1) f.box('metal', u - 0.12, u + 0.12, 9.3, 9.36, 0.35, 0.5, L(rgb(70, 70, 72)), true), f.box('metal', u - 0.05, u + 0.05, 3.02, 3.06, 0.1, 0.24, L(rgb(70, 70, 72)), true);
    for (let u = 1.4; u < fs.len; u += 1.9) { const p = fs.xz(u, -0.35); k.box('lamp', p[0], HD - 0.03, p[1], 0.07, 0.03, 0.07, 0, L(rgb(255, 236, 206)), true); }
    fw.box('metal', fw.len - 1.5, fw.len - 1.05, 1.2, 1.9, 0, 0.05, L(rgb(44, 46, 50))), fw.box('face', fw.len - 1.47, fw.len - 1.08, 1.23, 1.87, 0.05, 0.055, G(rgb(190, 180, 168), 0.05, 0.6));
  });
  camera(fw, 1.2, 3.4), camera(fs, 1.1, 3.4), camera(fs, fs.len - 0.5, 3.4);
  fw.box('metal', fw.len - 5.4, fw.len - 4.2, 0.4, 3, 0.05, 0.3, L(rgb(178, 172, 170)), true), fw.box('face', fw.len - 5.25, fw.len - 4.35, 0.8, 2.8, 0.3, 0.32, G(rgb(104, 42, 42), 0.02, 0.8)), put(fw, 'glow', fw.len - 4.8, 2.15, 0.3, { d: 0.32, t: 0.02 });
  for (let i = 0; i < 5; i++) fw.rect('face', fw.len - 5.1, fw.len - 4.5 - (i % 2) * 0.15, 1.8 - i * 0.16, 1.87 - i * 0.16, 0.325, G(rgb(206, 190, 184), 0.05, 0.8));
  // the bay at the east end, dark glass down to the bank
  const blue = rgb(44, 66, 116), u0 = END + 0.1, u1 = S.len - 0.05;
  S.glass(END, S.len, 4.5, POD, -0.35, { nu: 4, nv: 3, col: GL, line: 0.03, use: 0 });
  for (const y of [6.4, 8.35]) S.box('metal', END, S.len, y - 0.06, y + 0.06, -0.35, -0.2, L(rgb(54, 66, 78)));
  new Face(k, S.xz(END, 0.95), S.xz(END, -0.6)).rect('metal', 0, 1.55, 0, POD, 0, white);
  S.box('metal', u0, u1, 3.5, 4.5, -0.4, 0.35, L(blue), true), put(S, 'sbank', (u0 + u1) / 2 + 0.5, 3.74, 0.52, { d: 0.35, t: 0.06 }), S.plate('face', disc(u0 + 1.15, 4, 0.3, 16), 0.35, 0.4, G(rgb(212, 214, 216), 0.08, 1.1));
  S.box('face', u0, u1, 3.44, 3.5, 0.1, 0.35, G(rgb(212, 214, 212), 0.05, 1.1));
  bankHall(k, S, u0, u1, FL, 3.45, -0.5, { deep: 6.2, col: blue, name: nameOf('sbank'), atm: 1.9, seed: 15 }), S.pane(u0, u1, FL, 3.45, -0.48, 0.1, 1.1);
  doors(S, u0 + 2.6, u0 + 4.5, 0.08, 2.5, -0.46);
  k.detail(() => { for (const u of [u0, u0 + 1.9, u0 + 2.55, u0 + 4.55, u1]) S.box('metal', u - 0.035, u + 0.035, FL, 3.45, -0.5, -0.38, L(rgb(70, 74, 80))); S.box('metal', u0, u1, 2.5, 2.57, -0.5, -0.38, L(rgb(70, 74, 80))); for (let i = 0; i < 4; i++) S.rect('face', u0 + 4.8, u0 + 5.2 - (i % 2) * 0.1, 1.9 - i * 0.09, 1.94 - i * 0.09, -0.47, G(rgb(200, 204, 206), 0.03, 0.3)); });
  camera(S, u1 - 0.4, 3.3, -0.3);
  // ---- an open rail of slats round the head of the glass, what stands on the roof, pipes and units on the walls behind
  k.detail(() => { for (const [f, a, b] of [[W, 0, W.len - 4.6], [S, 4.6, S.len]] as [Face, number, number][]) for (let u = a + 0.7; u < b; u += 0.72) f.box('metal', u - 0.03, u + 0.03, TOP + 0.05, TOP + 1.45, -0.33, -0.24, L(rgb(46, 60, 72))); });
  const RD = TOP - 0.1;
  roofGear(k, S, RD, { house: [14, 19, -14, -9], units: [7, -9.4, 5], tank: [23.5, -8], vents: [[21, -4], [22.4, -4], [12, -16]], duct: [6.5, 13, -12.4] });
  const bf = along(k, back);
  for (const [f, us] of [[bf[0], [2, 5.4]], [bf[1], [3, 8, 13]], [bf[2], [2.5, 6]], [bf[8], [2, 6]]] as [Face, number[]][]) for (const u of us) if (u + 1.6 < f.len) for (let j = 0; j < 7; j++) {
    const H: Hole = { u0: u, u1: u + 1.5, y0: 4.9 + j * 3.4, y1: 6.5 + j * 3.4 };
    f.glass(H.u0, H.u1, H.y0, H.y1, 0.02, { nu: 2, nv: 1, col: rgb(44, 54, 62), line: 0.035 }), k.detail(() => f.frame(H, 0.0, 0.07, 0.08, L(rgb(140, 140, 136)))), j % 3 === 1 && condenser(f, u + 2.1 < f.len ? u + 2.1 : u - 0.6, H.y0 - 0.2);
  }
  drain(bf[1], 1.2, 0, TOP, 0, rgb(130, 128, 124)), drain(bf[2], 1.4, 0, TOP, 0, rgb(130, 128, 124)), meters(bf[1], 5, 1.2, 4);
  k.detail(() => { bf[1].box('metal', 10, 11, 0.04, 2.15, 0, 0.06, L(rgb(92, 98, 100))), bf[1].box('metal', 10.82, 10.87, 1, 1.14, 0.06, 0.12, L(rgb(180, 182, 182))); });
}

/** A shop of soft toys behind glass: stepped boards along the walls full of them, a tiered table, a big one in the window, a till. */
function toys(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, seed: number) {
  const D = 6, w = u1 - u0, q = inside(k, f, y0, -0.04, 400 + seed), R = q.R, C: RGB[] = [rgb(196, 176, 150), rgb(150, 166, 178), rgb(190, 160, 96), rgb(172, 128, 126), rgb(206, 202, 192), rgb(136, 152, 116), rgb(150, 118, 88)];
  room(k, f, u0, u1, y0, y1, -0.04, D, { floor: rgb(176, 158, 138), wall: rgb(206, 184, 180), ceil: rgb(216, 212, 206), lamps: 'spots' });
  const one = (u: number, h: number, v: number, r: number, c: RGB, n = 6) => {
    const l = q.l(c, v, 0.03), e = Math.floor(R() * 3);
    ball(k, 'inn', q.at(u, h + r * 0.9, v), r * 0.9, l, n), ball(k, 'inn', q.at(u, h + r * 2.35, v - r * 0.1), r * 0.82, l, n);
    for (const s of [-1, 1]) e === 1 ? q.bar([u + s * r * 0.35, h + r * 2.9, v], [u + s * r * 0.5, h + r * 4.1, v], r * 0.4, c, 0.03) : ball(k, 'inn', q.at(u + s * r * 0.66, h + r * (e ? 2.3 : 3.05), v), r * 0.32, l, 4), n > 4 && ball(k, 'inn', q.at(u + s * r * 0.3, h + r * 2.45, v - r * 0.88), r * 0.09, q.l(rgb(40, 34, 34), v), 4);
  };
  k.detail(() => {
    const pale = rgb(214, 196, 176), shelf = rgb(178, 142, 104);
    for (let j = 0; j < 5; j++) { const h = 0.3 + j * 0.48; q.box(u0 + 0.15, u1 - 0.15, h, h + 0.04, D - 0.45, D - 0.05, shelf); for (let u = u0 + 0.35; u < u1 - 0.3; u += 0.46 + R() * 0.16) one(u, h + 0.04, D - 0.25, 0.085 + R() * 0.03, C[(Math.floor(u * 1.3) + j) % 7], 4); }
    q.box(u0 + 0.1, u1 - 0.1, 2.68, 2.72, D - 0.5, D - 0.1, rgb(255, 232, 206), 1.5);
    for (let c = 0; c < Math.max(1, Math.floor(w / 3.4)); c++) {
      const m = u0 + ((c + 0.5) * w) / Math.max(1, Math.floor(w / 3.4));
      q.box(m - 0.9, m + 0.9, 0, 0.5, 2.3, 3.7, pale), q.box(m - 0.55, m + 0.55, 0.5, 0.86, 2.6, 3.4, pale);
      for (let i = 0; i < 9; i++) one(m - 0.75 + (i % 5) * 0.37, i < 5 ? 0.5 : 0.86, i < 5 ? 2.44 : 2.85, 0.1 + R() * 0.03, C[(i + c + seed) % 7]);
      if (R() < 0.6) q.who(m + 1.15, 2.2, false, -1.3);
    }
    one(u0 + 0.75, 0.16, 0.75, 0.34, C[seed % 7], 10), q.box(u0 + 0.25, u0 + 1.25, 0, 0.16, 0.3, 1.2, rgb(206, 196, 188)), one(u1 - 0.7, 0.16, 0.8, 0.28, C[(seed + 3) % 7], 10), q.box(u1 - 1.15, u1 - 0.25, 0, 0.16, 0.35, 1.25, rgb(206, 196, 188));
    q.box(u1 - 1.9, u1 - 0.5, 0, 1, 4.4, 4.9, rgb(186, 150, 146)), q.box(u1 - 1.95, u1 - 0.45, 1, 1.05, 4.35, 4.95, rgb(224, 216, 208)), q.box(u1 - 1.3, u1 - 1, 1.05, 1.32, 4.6, 4.64, DARK), q.who(u1 - 1.1, 5.25);
  });
}
