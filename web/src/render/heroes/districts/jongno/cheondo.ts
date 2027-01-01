// The red brick church of 1921 on 삼일대로 and the slab of 1970 behind it (docs/districts/jongno.md).
import { ball, guest } from '../../indoors';
import { Face, inset, rgb, shade, type Hole, type Kit, type V2, type V3 } from '../../kit';
import { plant } from '../../station';
import { fitOut } from '../../trades';
import { archBand, archHead, archWall, L, steps, type Arch } from './parts';

const BR = L(rgb(118, 78, 68)), ST = L(rgb(190, 181, 164), 1.1, 0.5), CREAM = L(rgb(194, 184, 164)), WHITE = L(rgb(206, 205, 200)), GL = rgb(52, 58, 62);

/** Blocks of stone and brick by turns round an arch's head. */
function voussoirs(f: Face, a: Arch, w: number, n = 7) {
  const c = (a.u0 + a.u1) / 2, r = (a.u1 - a.u0) / 2;
  for (let i = 0; i < n; i++) {
    const p = Math.PI * ((i + 0.2) / n), q = Math.PI * ((i + 0.8) / n), P = (t: number, e: number): V2 => [c + Math.cos(t) * (r + e), a.spring + Math.sin(t) * (r + e)];
    f.plate('stone', [P(p, 0.02), P(p, w), P(q, w), P(q, 0.02)], 0, 0.05, CREAM, CREAM, 'stone');
  }
}
/** Sash bars in an arched opening: a cross, a rail at the spring, a half ring in the head. */
function arched(k: Kit, f: Face, a: Arch, d: number, rows: number, cols = 2) {
  const w = a.u1 - a.u0, c = (a.u0 + a.u1) / 2;
  f.glass(a.u0, a.u1, a.y0, a.spring, d, { nu: cols, nv: 1, col: GL, line: 0.02, use: 0 });
  archHead(k, f, a, d, GL);
  f.box('conc', a.u0, a.u0 + 0.08, a.y0, a.spring, d, d + 0.08, WHITE);
  f.box('conc', a.u1 - 0.08, a.u1, a.y0, a.spring, d, d + 0.08, WHITE);
  f.box('conc', a.u0, a.u1, a.spring - 0.05, a.spring + 0.05, d, d + 0.1, WHITE);
  k.detail(() => {
    for (let i = 1; i < cols; i++) f.box('conc', a.u0 + (w * i) / cols - 0.035, a.u0 + (w * i) / cols + 0.035, a.y0, a.spring, d, d + 0.07, WHITE);
    for (let i = 1; i < rows; i++) f.box('conc', a.u0, a.u1, a.y0 + ((a.spring - a.y0) * i) / rows - 0.02, a.y0 + ((a.spring - a.y0) * i) / rows + 0.02, d, d + 0.05, WHITE);
    f.box('conc', c - 0.03, c + 0.03, a.spring, a.y1 - 0.03, d, d + 0.06, WHITE);
    for (const s of [0.5, 0.96]) f.wire('conc', Array.from({ length: 11 }, (_, i) => [c + Math.cos((Math.PI * i) / 10) * (w / 2) * s, a.spring + Math.sin((Math.PI * i) / 10) * (a.y1 - a.spring) * s, d + 0.03] as V3), 0.06, WHITE);
  });
}
/** A square-headed window in its reveal, with white bars. */
function square(k: Kit, f: Face, h: Hole, d: number, cols: number, rows: number[]) {
  f.reveal('brick', h, -d, BR);
  f.glass(h.u0, h.u1, h.y0, h.y1, d, { nu: cols, nv: 1, col: GL, line: 0.02, use: 0 });
  f.frame(h, d, 0.08, 0.08, WHITE, {}, 'conc');
  k.detail(() => {
    for (let i = 1; i < cols; i++) f.box('conc', h.u0 + ((h.u1 - h.u0) * i) / cols - 0.03, h.u0 + ((h.u1 - h.u0) * i) / cols + 0.03, h.y0, h.y1, d, d + 0.07, WHITE);
    for (const y of rows) f.box('conc', h.u0, h.u1, y - 0.03, y + 0.03, d, d + 0.06, WHITE);
  });
}
const A = (c: number, w: number, y0: number, y1: number): Arch => ({ u0: c - w / 2, u1: c + w / 2, y0, y1, spring: y1 - w / 2 });
/** The cornice: a row of brick teeth under a stone cap. */
function cornice(k: Kit, f: Face, u0: number, u1: number, y: number) {
  f.box('brick', u0, u1, y - 0.2, y, 0, 0.16, BR);
  k.detail(() => { for (let u = u0 + 0.1; u < u1 - 0.1; u += 0.36) f.box('brick', u, u + 0.18, y - 0.42, y - 0.2, 0, 0.13, L(shade(BR.col, 1.1))); });
}

/**
 * 천도교 중앙대교당 (1921). The plan is the map's; everything on the front is read off a picture square to it (20.8 m wide), the sides
 * from two taken from the car park. The spire's height, the back and the roofs are estimates.
 */
export function brickChurch(k: Kit) {
  const [A0, B0, C0, D0, E0, F0, G0, H0, I0, J0]: V2[] = [[5323.8, -2000.1], [5324.5, -1995.8], [5326.75, -1996.15], [5332.85, -1964.3], [5312.3, -1960.95], [5310.9, -1967.95], [5312.35, -1968.25], [5308.3, -1993.15], [5310, -1993.45], [5309.3, -1997.75]];
  const f = new Face(k, E0, D0), m = f.len / 2, base = (g: Face, u0: number, u1: number) => {
    g.box('stone', u0, u1, 0, 0.75, 0, 0.3, ST);
    g.box('stone', u0, u1, 0.75, 1.5, 0, 0.22, ST);
    g.box('stone', u0, u1, 1.5, 1.66, 0, 0.12, ST);
  };
  // ---- the front's two wings
  const lo: Hole[] = [], hi: Arch[] = [];
  for (const s of [-1, 1]) for (const u of [5.45, 7.85]) lo.push({ u0: m + s * u - 0.53, u1: m + s * u + 0.53, y0: 1.95, y1: 3.65 }), hi.push(A(m + s * u, 1.05, 5.88, 8.25));
  f.wall('brick', 0, f.len, 0, 5.4, [...lo, { u0: m - 1.6, u1: m + 1.6, y0: 0, y1: 5 }], BR);
  archWall(k, f, 'brick', 0, f.len, 5.4, 10.4, hi, BR, 0.32);
  for (const h of lo) {
    square(k, f, h, -0.3, 2, [2.5, 3.1]);
    f.box('stone', h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.14, h.y0, -0.05, 0.1, CREAM);
    k.detail(() => { for (const e of [-0.52, -0.26, 0, 0.26, 0.52]) f.box('stone', (h.u0 + h.u1) / 2 + e - 0.08, (h.u0 + h.u1) / 2 + e + 0.08, h.y1, h.y1 + 0.34 - Math.abs(e) * 0.2, 0, 0.05, CREAM); });
  }
  for (const a of hi) arched(k, f, a, -0.28, 3), voussoirs(f, a, 0.34);
  for (const [a, b] of [[0, m - 3.9], [m + 3.9, f.len]] as V2[]) {
    base(f, a, b);
    f.box('stone', a ? a : 1.2, a ? b - 1.2 : b, 5.55, 5.78, 0, 0.16, CREAM);
    k.detail(() => { for (let u = a + 0.2; u < b - 0.2; u += 0.3) f.box('brick', u, u + 0.15, 5.4, 5.55, 0, 0.1, BR); });
    cornice(k, f, a ? a : 1.2, a ? b - 1.2 : b, 10.1);
    // the corner pier, two bands of stone on it, its own cap
    const [p, q] = a ? [b - 1.25, b] : [0, 1.25];
    f.box('brick', p, q, 1.6, 10.7, -1.2, 0.18, BR);
    for (const y of [9.35, 9.95]) f.box('stone', p - 0.01, q + 0.01, y, y + 0.22, -1.2, 0.2, CREAM);
    f.box('stone', p - 0.1, q + 0.1, 10.7, 10.95, -1.35, 0.32, CREAM);
    f.box('metal', a ? a : 1.2, a ? b - 1.2 : b, 10.4, 10.62, -0.6, 0.24, L(rgb(96, 102, 104)));
  }
  // ---- the pylons on both sides of the door: stone below, brick above with a panel of cream tiles, round heads
  for (const s of [-1, 1]) {
    const c = m + s * 3.4, r = 0.84;
    f.box('stone', c - 0.9, c + 0.9, 0, 6.1, 0, 1.75, ST);
    f.box('stone', c - 1.05, c + 1.05, 0, 2.3, 0, 2.05, ST);
    f.box('stone', c - 1.05, c + 1.05, 0, 1.1, 2.05, 3.0, ST);
    f.box('stone', c - 0.96, c + 0.96, 5.9, 6.15, 0, 1.85, ST);
    const head = (e: number, y0: number): V2[] => [[c - e, y0], [c + e, y0], ...Array.from({ length: 11 }, (_, i) => [c + Math.cos((Math.PI * i) / 10) * e, 12.05 + Math.sin((Math.PI * i) / 10) * e] as V2)];
    f.plate('brick', head(r, 6.1), 0, 1.6, BR, L(rgb(110, 72, 62)), 'brick');
    f.plate('stone', head(0.55, 6.4), 1.6, 1.68, CREAM, CREAM, 'stone');
    k.detail(() => {
      for (let i = 0; i < 12; i++) ball(k, 'conc', f.at(c, 6.75 + i * 0.47, 1.68), 0.15, CREAM, 6);
      for (let i = 0; i < 6; i++) f.box('stone', c - 0.8 + i * 0.29, c - 0.68 + i * 0.29, 5.55, 5.85, 1.75, 1.8, L(rgb(120, 114, 102)));
      // the iron lantern on its bracket
      const I = L(rgb(38, 42, 44));
      f.box('metal', c - 0.2, c + 0.2, 5.0, 5.45, 1.75, 1.85, I);
      f.box('metal', c - 0.05, c + 0.05, 5.0, 5.1, 1.8, 2.25, I);
      f.box('metal', c - 0.27, c + 0.27, 4.75, 4.9, 1.95, 2.5, I);
      f.box('metal', c - 0.3, c + 0.3, 3.95, 4.08, 1.92, 2.52, I);
      f.box('face', c - 0.18, c + 0.18, 4.08, 4.75, 2.02, 2.4, { col: rgb(170, 146, 108), aux: [0.02, 1.5, 0] });
      for (const [u, d] of [[-0.24, 1.98], [0.24, 1.98], [-0.24, 2.46], [0.24, 2.46]]) f.box('metal', c + u - 0.03, c + u + 0.03, 4.08, 4.75, d - 0.03, d + 0.03, I);
      f.box('metal', c - 0.12, c + 0.12, 3.6, 3.95, 2.1, 2.34, I);
    });
  }
  // ---- the portal: a stone wall 0.9 m before the wings, a door under four stepped rings
  const P = f.part(m - 2.52, m + 2.52, 0.9), c = 2.52;
  for (let i = 0; i < 4; i++) {
    const r = 2.02 - i * 0.27, a: Arch = { u0: c - r, u1: c + r, y0: 0.62, y1: 2.45 + r, spring: 2.45 };
    archWall(k, P, 'stone', i ? c - r - 0.28 : 0, i ? c + r + 0.28 : 5.04, i ? 0.62 : 0, i ? 2.45 + r + 0.28 : 6.1, [a], i % 2 ? L(rgb(176, 167, 150)) : ST, 0.3, ST, -0.3 * i);
    if (!i) archBand(P, a, 0.14, 0.05, 'stone', ST);
  }
  P.rect('stone', 1.2, 3.84, 0.62, 3.7, -1.9, L(rgb(44, 38, 34)));
  P.box('conc', c - 1.0, c + 1.0, 0.62, 3.0, -1.9, -1.8, L(rgb(58, 44, 36), 1, 0));
  P.rect('face', c - 0.55, c + 0.55, 0.7, 2.9, -1.78, { col: rgb(150, 116, 82), aux: [0.03, 0.5, 0] });
  P.box('stone', 0, 5.04, 5.85, 6.12, -0.1, 0.08, ST);
  P.box('conc', c - 1.35, c + 1.35, 4.78, 5.1, 0, 0.05, L(rgb(78, 88, 96)));
  P.letters('jongno_church', c, 4.84, 0.2, { col: rgb(214, 212, 204), d: 0.055, t: 0.02, day: 0.02, night: 0.1, fit: 2.4 });
  k.detail(() => { for (const u of [-1.05, -0.35, 0.35, 1.05]) P.box('stone', c + u - 0.22, c + u + 0.22, 5.2, 5.36, 0, 0.1, ST); });
  steps(f, m - 2.35, m + 2.35, 0.9, 2.3, 0, 0.62, L(rgb(176, 170, 158), 1.4, 0), 'stone');
  P.box('stone', 0.2, 4.84, 0.5, 0.62, -1.9, 0, L(rgb(168, 162, 150)));
  // ---- the tower: a square shaft over the door, a round-headed window in a ring of stone on each side, two steps back, a bell of copper
  const sq = (r: number, d0: number, dep: number): V2[] => [f.xz(m - r, d0), f.xz(m + r, d0), f.xz(m + r, d0 - dep), f.xz(m - r, d0 - dep)];
  const shaft = k.faces(sq(3.25, 0.55, 6.5));
  for (const g of shaft) {
    const c = g.len / 2, front = g.n[0] * f.n[0] + g.n[1] * f.n[1] > 0.9, big = A(c, 2.4, 13.05, 16.2), low: Arch[] = front ? [A(c - 0.56, 0.72, 10.35, 11.95), A(c + 0.56, 0.72, 10.35, 11.95)] : [];
    archWall(k, g, 'brick', 0, g.len, front ? 8.4 : 8, 19.1, [big, ...low], BR, 0.35);
    if (front) {
      const h: Hole = { u0: c - 1.2, u1: c + 1.2, y0: 6.1, y1: 8.2 };
      g.wall('brick', 0, g.len, 6.0, 8.4, [h], BR);
      square(k, g, h, -0.3, 5, [7.55]);
      for (const y of [8.25, 8.95, 9.5]) g.box('stone', c - 1.25, c + 1.25, y, y + 0.17, 0, 0.06, CREAM);
      for (const a of low) arched(k, g, a, -0.28, 3), voussoirs(g, a, 0.26, 5);
      g.box('stone', c - 1.25, c + 1.25, 10.18, 10.35, 0, 0.12, CREAM);
      k.detail(() => { for (let e = -1.15; e < 1.1; e += 0.3) g.box('stone', c + e, c + e + 0.14, 12.3, 12.75, 0, 0.1, CREAM); });
    }
    arched(k, g, big, -0.3, 4, 4);
    archBand(g, big, 0.5, 0.2, 'stone', L(rgb(176, 178, 160)), 1.7);
    k.detail(() => archBand(g, { ...big, u0: big.u0 - 0.5, u1: big.u1 + 0.5, y1: big.y1 + 0.5 }, 0.12, 0.28, 'stone', L(rgb(168, 172, 156)), 1.7));
    g.box('stone', c - 1.9, c + 1.9, 12.85, 13.08, 0, 0.32, CREAM);
    // stone on the shoulders
    for (const s of [0, 1]) {
      const u0 = s ? g.len - 0.55 : 0;
      g.box('stone', u0 - 0.06, u0 + 0.61, 16.75, 16.95, -0.4, 0.08, CREAM);
      g.box('stone', u0 - 0.03, u0 + 0.75, 18.95, 19.15, -0.75, 0.05, CREAM);
      g.box('stone', u0 + (s ? -0.12 : 0.3), u0 + (s ? 0.25 : 0.67), 19.15, 19.4, -0.6, -0.1, CREAM);
    }
  }
  k.cap('stone', sq(3.25, 0.55, 6.5), 19.1, CREAM);
  const top = sq(2.4, -0.3, 4.8);
  for (const g of k.faces(top)) {
    const c = g.len / 2, w = [-1.02, 0, 1.02].map((e) => A(c + e, 0.66, e ? 19.2 : 19.4, 20.5));
    archWall(k, g, 'brick', 0, g.len, 18.3, 22.7, w, BR, 0.25);
    for (const a of w) arched(k, g, a, -0.22, 2), voussoirs(g, a, 0.2, 5);
    for (const [y, h] of [[21.0, 0.16], [21.75, 0.2]]) g.box('stone', c - 1.7, c + 1.7, y, y + h, 0, 0.08, CREAM);
    k.detail(() => { for (const e of [-1.6, -0.55, 0.55, 1.6]) g.box('stone', c + e - 0.08, c + e + 0.08, 21.1, 21.8, 0, 0.07, CREAM); });
    for (const s of [0, 1]) {
      const u0 = s ? g.len - 0.7 : 0;
      g.box('brick', u0 - 0.04, u0 + 0.74, 18.5, 22.3, -0.7, 0.14, BR);
      for (const y of [19.7, 21.3]) g.box('stone', u0 - 0.06, u0 + 0.76, y, y + 0.2, -0.72, 0.17, CREAM);
      g.box('stone', u0 - 0.1, u0 + 0.8, 22.25, 22.45, -0.8, 0.22, CREAM);
    }
  }
  // the copper hood: square with rounded corners, bulging; the lantern and its spire
  const CU = L(rgb(82, 88, 88), 0.6, 0), GRN = L(rgb(96, 124, 114)), q0 = f.xz(m, -2.7), N = 24, yaw0 = Math.atan2(f.t[1], f.t[0]);
  const hood = (r: number, y: number): V3[] => Array.from({ length: N }, (_, i) => {
    const t = (i / N) * Math.PI * 2, e = 1 / (Math.abs(Math.cos(t)) ** 5 + Math.abs(Math.sin(t)) ** 5) ** 0.2, a = Math.cos(t) * e * r, b = Math.sin(t) * e * r;
    return [q0[0] + a * Math.cos(yaw0) - b * Math.sin(yaw0), y, q0[1] + a * Math.sin(yaw0) + b * Math.cos(yaw0)];
  });
  const shell = (pts: V2[], round: boolean, l: typeof CU) => {
    const R = pts.map(([r, y]) => (round ? Array.from({ length: N }, (_, i) => [q0[0] + Math.cos((i / N) * 6.28319) * r, y, q0[1] + Math.sin((i / N) * 6.28319) * r] as V3) : hood(r, y)));
    for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < N; i++) k.quad('metal', R[j][(i + 1) % N], R[j][i], R[j + 1][i], R[j + 1][(i + 1) % N], l);
  };
  shell([[2.15, 22.4], [2.2, 22.95], [2.1, 23.5], [1.8, 24.05], [1.3, 24.4], [0.6, 24.55], [0.05, 24.6]], false, CU);
  shell([[0.75, 24.45], [0.78, 24.6], [0.62, 24.65], [0.6, 25.4], [0.8, 25.45], [0.78, 25.6], [0.45, 26.0], [0.28, 26.3], [0.24, 27.7], [0.34, 27.8], [0.22, 27.95], [0.34, 28.1], [0.22, 28.25], [0.3, 28.4], [0.1, 28.7], [0.02, 30]], true, GRN);
  // ---- the wing's sides, its roof; the hall behind with five tall windows a side; the low sanctuary at the back
  const side = (g: Face, deep: number, u: number[]) => {
    const w = u.map((x) => A(x, 1.05, 5.4, 7.8));
    archWall(k, g, 'brick', 0, g.len, 4.2, 10.4, w, BR, 0.3);
    for (const a of w) arched(k, g, a, -0.27, 3), voussoirs(g, a, 0.32), g.box('stone', a.u0 - 0.12, a.u1 + 0.12, 5.25, 5.4, 0, 0.12, CREAM);
    const h = u.map((x) => ({ u0: x - 0.5, u1: x + 0.5, y0: 1.95, y1: 3.5 }));
    g.wall('brick', 0, g.len, 0, 4.2, h, BR);
    for (const x of h) square(k, g, x, -0.3, 2, [2.5, 3.0]);
    base(g, 0, g.len);
    g.plate('brick', [[0, 10.4], [g.len, 10.4], [g.len / 2, 12.1]], -deep, 0, BR, CREAM, 'brick');
    for (const [a, b] of [[[-0.15, 10.35], [g.len / 2, 12.15]], [[g.len + 0.15, 10.35], [g.len / 2, 12.15]]] as [V2, V2][]) k.bar('stone', g.at(a[0], a[1], -0.1), g.at(b[0], b[1], -0.1), 0.45, 0.16, CREAM);
    for (const x of [0.1, g.len - 0.1]) g.box('stone', x - 0.3, x + 0.3, 10.0, 10.4, -0.3, 0.12, CREAM);
  };
  const eW = f.xz(f.len, -7.1), wF = new Face(k, F0, E0), eF = new Face(k, D0, eW);
  side(wF, 0.35, [wF.len / 2 - 1.05, wF.len / 2 + 1.05]);
  side(eF, 0.35, [eF.len / 2 - 1.05, eF.len / 2 + 1.05]);
  const RF = L(rgb(84, 88, 90), 0.55, 0), r0 = f.at(0.3, 12.0, -3.5), r1 = f.at(f.len - 0.3, 12.0, -3.5);
  k.quad('metal', f.at(0.3, 10.45, -0.3), f.at(f.len - 0.3, 10.45, -0.3), r1, r0, RF);
  k.quad('metal', f.at(f.len - 0.3, 10.45, -7.1), f.at(0.3, 10.45, -7.1), r0, r1, RF);
  const wb = new Face(k, eW, F0);
  wb.wall('brick', 0, wb.len, 7.5, 10.45, [], BR);
  const hall = (g: Face, first: number, last: number) => {
    // (the narrow bay is the one by the wing)
    const n = 5, from = first || 0.5, w = (g.len - from - (last || 0.5)) / n, hs = Array.from({ length: n }, (_, i) => A(from + (i + 0.5) * w, 1.75, 2.1, 6.0)), small = A(first ? first / 2 : g.len - last / 2, 0.95, 2.1, 3.9);
    archWall(k, g, 'brick', 0, g.len, 0, 8.1, [...hs, small], BR, 0.35);
    arched(k, g, small, -0.3, 3);
    base(g, 0, g.len);
    for (const a of hs) {
      arched(k, g, a, -0.32, 4, 3);
      voussoirs(g, a, 0.42, 9);
      archBand(g, a, 0.14, 0.09, 'stone', CREAM);
      g.box('stone', a.u0 - 0.2, a.u1 + 0.2, 1.9, 2.1, 0, 0.16, CREAM);
      for (const u of [a.u0 - 0.24, a.u1 + 0.24]) k.detail(() => { for (const y of [2.6, 3.4, 4.2, 4.9]) g.box('stone', u - 0.16, u + 0.16, y, y + 0.22, 0, 0.05, CREAM); });
    }
    for (let i = 0; i <= n; i++) {
      const u = from + i * w;
      g.box('brick', u - 0.38, u + 0.38, 1.6, 7.9, 0, 0.3, BR);
      g.box('stone', u - 0.44, u + 0.44, 7.75, 7.95, 0, 0.38, CREAM);
      g.box('stone', u - 0.4, u + 0.4, 6.4, 6.6, 0, 0.32, CREAM);
    }
    cornice(k, g, 0, g.len, 7.85);
    g.box('stone', 0, g.len, 8.1, 8.3, -0.35, 0.24, CREAM);
  };
  const hw = new Face(k, H0, G0), he = new Face(k, eW, C0);
  hall(hw, 0, 3.6);
  hall(he, 3.6, 0);
  const hb = new Face(k, C0, H0);
  hb.wall('brick', 0, hb.len, 0, 8.1, [], BR);
  hb.plate('brick', [[0.3, 8.1], [hb.len - 0.3, 8.1], [hb.len / 2, 10.3]], -0.35, 0, BR, CREAM, 'brick');
  const v0 = wb.at(wb.len / 2, 10.2, 0), v1 = hb.at(hb.len / 2, 10.2, -0.2);
  k.quad('metal', wb.at(wb.len - 1.6, 8.15, 0), hw.at(0, 8.15, -0.3), v1, v0, RF);
  k.quad('metal', he.at(he.len, 8.15, -0.3), he.at(0, 8.15, -0.3), v0, v1, RF);
  for (const [p, q] of [[B0, A0], [A0, J0], [J0, I0]] as [V2, V2][]) {
    const g = new Face(k, p, q), n = Math.max(1, Math.floor(g.len / 4.5)), h = Array.from({ length: n }, (_, i) => ({ u0: (g.len * (i + 0.5)) / n - 0.5, u1: (g.len * (i + 0.5)) / n + 0.5, y0: 2.2, y1: 4 }));
    g.wall('brick', 0, g.len, 0, 6, h, BR);
    for (const x of h) square(k, g, x, -0.28, 2, [3.4]);
    base(g, 0, g.len);
    g.box('stone', 0, g.len, 6, 6.2, -0.3, 0.16, CREAM);
  }
  k.cap('stone', [I0, J0, A0, B0], 6.1, L(rgb(110, 110, 106), 1, 1));
  // two chimneys on the wing, azaleas at the foot of the front
  for (const u of [0.55, f.len - 0.55]) k.box('metal', ...f.at(u, 11.5, -0.6), 0.08, 0.55, 0.08, 0, L(rgb(52, 54, 56)));
  for (const [u, col] of [[2.4, 0], [5.1, 1], [16.9, 0], [18.6, 1]]) { const p = f.xz(u, 0.75); k.shrub(p[0], 0, p[1], 0.42 + col * 0.05, 7 + u); }
}

/**
 * 수운회관 (1970): fifteen storeys of deep pale parapets with bands of glass set back between them, two pairs of round columns up the front
 * and a drum at each end, that to the west green. Plan and height are the map's; the rhythm of the front is read off two pictures.
 */
export function slabHall(k: Kit) {
  const SW: V2 = [5341.45, -1981.85], SE: V2 = [5372.6, -1988.9], NE: V2 = [5367.75, -2011.3], NW: V2 = [5336.3, -2004.65], ring = [SW, SE, NE, NW];
  const P = L(rgb(188, 184, 172), 2.4, 0), PD = L(rgb(170, 166, 154)), G1 = rgb(48, 58, 60), GR = L(rgb(48, 100, 84), 0.9, 0), y1 = 9.3, n = 13, H = 54.0, fh = (H - y1) / n;
  const core = inset(ring, 1.25), DKM = L(rgb(52, 54, 56));
  const F = [new Face(k, SW, SE), new Face(k, SE, NE), new Face(k, NE, NW), new Face(k, NW, SW)], I = [0, 1, 2, 3].map((i) => new Face(k, core[i], core[(i + 1) % 4]));
  for (let s = 0; s < n; s++) {
    const y = y1 + s * fh;
    // the parapet of the floor: 1.5 m deep, its foot 0.35 under the slab
    for (const g of F) g.rect('conc', 0, g.len, y - 0.45, y + 1.1, 0, P);
    k.cap('conc', ring, y - 0.45, PD, true, [core]);
    k.cap('conc', ring, y + 1.1, PD, false, [inset(ring, 0.18)]);
    for (const g of k.faces(inset(ring, 0.18))) g.rect('conc', 0, g.len, y, y + 1.1, 0, PD);
    for (const g of I) g.glass(0, g.len, y + 0.1, y + fh - 0.45, 0, { nu: Math.round(g.len / 1.3), nv: 1, col: G1, line: 0.05, use: 0 });
    k.detail(() => {
      for (const g of F) g.box('conc', 0, g.len, y + 0.28, y + 0.33, 0, 0.012, L(rgb(150, 146, 136)));
      I.forEach((g, i) => {
        g.box('metal', 0, g.len, y + 1.75, y + 1.81, 0, 0.05, L(rgb(190, 192, 192)));
        // blinds let down to different heights; here and there a cooler's box on the ledge, its pipe into the sash
        const m = Math.round(g.len / 1.3), w = g.len / m;
        for (let j = 0; j < m; j++) if ((j * 7 + s * 5 + i * 3) % 4 === 0) g.rect('inn', j * w + 0.06, (j + 1) * w - 0.06, y + fh - 0.6 - ((j * 3 + s) % 4) * 0.42, y + fh - 0.45, 0.012, { col: rgb(138, 136, 128), aux: [0.1, 0.25, 0] });
        for (let j = 1; j < m - 1; j++) if ((j * 11 + s * 7 + i) % 17 === 0) g.box('metal', j * w, j * w + 0.85, y + 1.12, y + 1.7, 0.32, 0.64, L(rgb(168, 168, 162)), true), g.rect('metal', j * w + 0.12, j * w + 0.56, y + 1.2, y + 1.62, 0.65, L(rgb(70, 72, 72), 0, 0.04)), g.box('metal', j * w + 0.7, j * w + 0.74, y + 1.5, y + 1.55, 0, 0.34, L(rgb(150, 148, 142)));
      });
      // drips below the parapet's edge
      for (const g of F) for (let u = 2.1 + (s % 3); u < g.len; u += 5.3) g.rect('conc', u, u + 0.05, y - 0.42, y + 0.1, 0.006, L(rgb(140, 134, 122)));
    });
  }
  // piers of the frame behind the parapets: at the corners and every other bay
  for (const g of I) { const m = Math.max(2, Math.round(g.len / 7.4)); for (let i = 0; i <= m; i++) { const u = (g.len * i) / m; g.box('conc', Math.max(-0.1, u - 0.4), Math.min(g.len + 0.1, u + 0.4), y1, H - 0.4, -0.1, 0.34, L(rgb(178, 174, 162), 0, 3.4)); } }
  // the head: a plain band, over the middle of the front a bowed box with letters
  for (const g of F) g.rect('conc', 0, g.len, H - 0.45, H + 1.1, 0, P);
  k.cap('conc', ring, H - 0.45, PD, true, [core]);
  k.cap('conc', ring, H + 1.1, PD, false, [inset(ring, 0.25)]);
  for (const g of k.faces(inset(ring, 0.25))) g.rect('conc', 0, g.len, H + 0.2, H + 1.1, 0, PD);
  k.cap('conc', inset(ring, 0.25), H + 0.2, L(rgb(128, 128, 122), 1.2, 1.2));
  const f = F[0], m = f.len / 2, bow = Array.from({ length: 9 }, (_, i) => [m - 10.4 + i * 2.6, 1.35 + 0.9 * (1 - ((i - 4) / 4) ** 2)] as V2);
  for (let i = 0; i < 8; i++) {
    const [u0, d0] = bow[i], [u1, d1] = bow[i + 1];
    k.quad('conc', f.at(u0, H - 1.1, d0), f.at(u1, H - 1.1, d1), f.at(u1, H + 1.9, d1), f.at(u0, H + 1.9, d0), P);
    k.quad('conc', f.at(u0, H - 1.1, -1), f.at(u1, H - 1.1, -1), f.at(u1, H - 1.1, d1), f.at(u0, H - 1.1, d0), PD);
    k.quad('conc', f.at(u0, H + 1.9, d0), f.at(u1, H + 1.9, d1), f.at(u1, H + 1.9, -2), f.at(u0, H + 1.9, -2), PD);
  }
  for (const [u, e] of [[bow[0][0], 0], [bow[8][0], 1]]) {
    const q = [f.at(u, H - 1.1, -2), f.at(u, H - 1.1, 1.35), f.at(u, H + 1.9, 1.35), f.at(u, H + 1.9, -2)] as [V3, V3, V3, V3];
    if (e) q.reverse();
    k.quad('conc', ...q, P);
  }
  k.quad('conc', f.at(bow[8][0], H + 0.2, -2), f.at(bow[0][0], H + 0.2, -2), f.at(bow[0][0], H + 1.9, -2), f.at(bow[8][0], H + 1.9, -2), PD);
  f.letters('jongno_suun', m, H - 0.1, 1.15, { col: rgb(38, 110, 84), d: 2.3, t: 0.16, day: 0.1, night: 0.9, fit: 7 });
  // the four columns, on their own feet before the entrance floor
  for (const u of [m - 8, m - 4.5, m + 4.5, m + 8]) {
    const p = f.xz(u, 0.62);
    k.tube('conc', p[0], p[1], 0.78, 0, H - 1.1, L(rgb(194, 190, 178), 0, 3.4), 16);
    k.tube('conc', p[0], p[1], 0.95, 0, 0.5, PD, 16);
  }
  // the drums: green sheet to the west, the same pale concrete to the east, small windows to the back
  for (const [x, z, l] of [[5338.9, -1993.6, GR], [5370.1, -2000.1, P]] as const) k.tube('metal', x, z, 3.95, 0, H + 3.4, l, 28);
  // ---- the lower floors: tall glass over a base of dark stone, the entrance between the inner columns
  const lower = inset(ring, 0.7);
  for (const g of k.faces(lower)) {
    const front = g.n[1] > 0.7;
    g.glass(0, g.len, 5.1, y1 - 0.45, 0, { nu: Math.round(g.len / 1.6), nv: 1, col: rgb(92, 102, 104), line: 0.06, use: 0 });
    // pale blinds let down behind most of the tall panes
    k.detail(() => { const m = Math.round(g.len / 1.6), w = g.len / m; for (let j = 0; j < m; j++) if (j % 5 !== 3) g.rect('inn', j * w + 0.08, (j + 1) * w - 0.08, 5.9 + ((j * 7) % 4) * 0.35, y1 - 0.5, 0.012, { col: rgb(150, 150, 142), aux: [0.1, 0.25, 0] }); });
    g.box('stone', -0.4, g.len + 0.4, 4.2, 5.1, -0.4, 0.5, L(rgb(88, 84, 78), 0.5, 0.22, 2));
    const c = g.len / 2, hs: Hole[] = front ? [{ u0: c - 3.4, u1: c + 3.4, y0: 0.35, y1: 3.8 }, ...[2, 3.15, 4.3, g.len - 4.9, g.len - 3.75, g.len - 2.6].map((u) => ({ u0: u, u1: u + 0.6, y0: 1.5, y1: 3.3 }))] : Array.from({ length: Math.floor(g.len / 5) }, (_, j) => ({ u0: 1.4 + j * 5, u1: 4.2 + j * 5, y0: 1.3, y1: 3.3 }));
    g.wall('stone', 0, g.len, 0, 4.5, hs, L(rgb(140, 134, 122), 0.9, 0.42, 2));
    for (const [j, h] of hs.entries()) {
      g.reveal('stone', h, 0.4, PD);
      if (front && !j) k.detail(() => fitOut(k, g, h.u0, h.u1, h.y0, h.y1, -0.4, ['lobby'], 310));
      else g.glass(h.u0, h.u1, h.y0, h.y1, -0.4, { nu: front ? 1 : 3, nv: 1, col: G1, line: 0.03, use: 0 });
      g.frame(h, -0.38, 0.07, 0.06, L(rgb(70, 72, 72)), { u: (front && j ? [] : [0.25, 0.5, 0.75]).map((t) => h.u0 + (h.u1 - h.u0) * t), y: front && !j ? [2.7] : [] });
    }
    if (front) {
      g.box('stone', c - 4, c + 4, 0, 0.35, 0, 2.2, L(rgb(150, 144, 132), 1.2, 0));
      g.box('stone', c - 4, c + 4, 0, 0.17, 2.2, 2.6, L(rgb(150, 144, 132), 1.2, 0));
      // the way in: two pairs of steel doors, a flat roof of concrete between the columns, rails, mats
      g.box('conc', c - 3.9, c + 3.9, 3.85, 4.2, 0, 2.5, L(rgb(168, 163, 150), 2.4, 0), true);
      const S = L(rgb(150, 152, 152));
      k.detail(() => {
        for (const e of [c - 1.1, c + 1.1]) {
          for (const u of [e - 0.9, e, e + 0.9]) g.box('metal', u - 0.045, u + 0.045, 0.35, 2.7, -0.4, -0.26, S);
          for (const u of [e - 0.13, e + 0.13]) g.box('metal', u - 0.018, u + 0.018, 1.1, 2.1, -0.24, -0.2, L(rgb(196, 198, 196)), true);
          g.box('metal', e - 0.9, e + 0.9, 0.35, 0.5, -0.4, -0.25, S), g.box('inn', e - 0.8, e + 0.8, 0.35, 0.37, 0.1, 1, { col: rgb(58, 62, 60), aux: [0, 0.1, 0] });
        }
        for (const u of [c - 2.6, c, c + 2.6]) g.box('lamp', u - 0.16, u + 0.16, 3.81, 3.86, 1, 1.32, { col: rgb(255, 236, 206) });
        for (const u of [c - 3.9, c + 3.9]) for (const [y0, h, d0, d1] of [[0.35, 0.9, 0.3, 0.34], [0, 0.9, 2.56, 2.6]]) g.box('metal', u - 0.02, u + 0.02, y0, y0 + h, d0, d1, S, true);
        for (const u of [c - 3.9, c + 3.9]) k.bar('metal', g.at(u, 1.25, 0.3), g.at(u, 0.9, 2.6), 0.05, 0.05, S);
        // navy boards on the stone to the right of it, a board of the floors to the left; what they say is not read
        for (let i = 0; i < 3; i++) g.box('metal', c + 4.3 + i * 1.05, c + 5.25 + i * 1.05, 3.55, 4.15, 0, 0.1, L(rgb(44, 54, 92)), true), g.rect('inn', c + 4.45 + i * 1.05, c + 5.1 + i * 1.05, 3.8, 3.88, 0.105, { col: rgb(176, 178, 180), aux: [0.1, 0.4, 0] });
        g.box('metal', c - 4.9, c - 4.1, 1.3, 3, 0, 0.06, L(rgb(70, 62, 52)));
        for (let i = 0; i < 13; i++) g.rect('metal', c - 4.8, c - 4.45 + ((i * 5) % 4) * 0.06, 1.42 + i * 0.115, 1.46 + i * 0.115, 0.066, L(rgb(186, 180, 164)));
        // wall lamps of round glass, a hydrant's two heads, coolers under the tall glass
        for (const u of [1.1, g.len - 1.1]) g.box('metal', u - 0.03, u + 0.03, 2.5, 2.56, 0, 0.3, DKM), ball(k, 'lamp', g.at(u, 2.72, 0.3), 0.17, { col: rgb(244, 236, 216) });
        for (const u of [6.6, 7]) { const p = g.xz(u, 0.16); k.tube('metal', p[0], p[1], 0.06, 0.2, 0.75, L(rgb(146, 56, 46)), 8), k.tube('metal', p[0], p[1], 0.085, 0.75, 0.9, L(rgb(156, 130, 72)), 8); }
        for (const [x, z, t] of [[c - 1.8, 3.2, 0.4], [c - 1, 3.5, -2.2], [c + 5, 2.4, 1.6]]) { const p = g.xz(x, z); guest(k, p[0], 0.02, p[1], t, false, rgb(70, 74, 82), rgb(28, 24, 22), 0.4); }
      });
      // a bed with a pine and clipped bushes to either side
      for (const [a, b, e] of [[1.2, 5.4, 320], [g.len - 5.6, g.len - 1.2, 330]] as const) {
        const q = [g.xz(a, 1.5), g.xz(b, 1.5), g.xz(b, 3), g.xz(a, 3)];
        k.block('stone', q, 0, 0.36, L(rgb(128, 124, 114), 0.9, 0), false, L(rgb(128, 124, 114)));
        k.cap('pic', inset(q, 0.15), 0.37, L(rgb(70, 62, 48)));
        const t = g.xz(a + 1, 2.2);
        k.pine(t[0], 0.3, t[1], 4.6 + (e % 3), e);
        k.detail(() => { for (let i = 0; i < 4; i++) { const p = g.xz(a + 1.7 + i * 0.75, 2.25 + (i % 2) * 0.2); k.shrub(p[0], 0.32, p[1], 0.42, e + i); } });
      }
      g.wash(0, g.len, 0.1, 4.4, 0.03, rgb(74, 64, 48));
    }
  }
  k.cap('conc', ring, y1 - 0.44, PD, true, [inset(ring, 0.7)]);
  plant(k, inset(ring, 5.5), H + 0.2, 61);
  k.detail(() => {
    for (const [x, z, h] of [[5346, -1999, 5.5], [5350, -2002.5, 4]]) k.tube('metal', x, z, 0.05, H + 0.2, H + h, L(rgb(170, 172, 172)), 6), k.box('metal', x, H + h - 1.4, z, 0.16, 1.1, 0.1, 0.5, L(rgb(188, 188, 184)));
    // condensers of the coolers in a row along the back
    const g = new Face(k, NE, NW);
    for (let i = 0; i < 9; i++) g.box('metal', 4 + i * 2.4, 5.1 + i * 2.4, H + 0.3, H + 1.5, -2.1, -1.5, L(rgb(160, 160, 154)), true), g.rect('metal', 4.15 + i * 2.4, 4.95 + i * 2.4, H + 0.5, H + 1.35, -1.49, L(rgb(66, 68, 68), 0, 0.05));
  });
}
