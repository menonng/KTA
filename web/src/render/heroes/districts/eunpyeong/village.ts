// 은평: the library of 구산동, three old houses tied together by yellow brick.
import { Face, rgb, shade, type Hole, type Kit, type Look, type V2, type V3 } from '../../kit';
import { cooler, L, rail, shapeGlass, windows } from './parts';

const sheet = (k: Kit, a: V3, b: V3, c: V3, d: V3, l: Look) => k.quad('metal', a, b, c, d, l);

/** Walls from the map's outline, heights from the listed 14.7 m, openings counted in four photographs (street, corner, air). */
export function village(k: Kit) {
  const white = rgb(156, 156, 153), W = L(white, 0, 0.1), WS = L(white), yel = rgb(143, 114, 74), Y = L(yel, 0.23, 0.075, 2), fr = L(rgb(136, 140, 138)), gr = rgb(104, 107, 107), GR = L(gr, 1.3, 0.75), pn = rgb(58, 74, 78), H = 12, zinc = rgb(82, 85, 89), Z = L(zinc, 0.42, 0);
  const ring: V2[] = [[-1096.95, -5783.05], [-1106.55, -5771.7], [-1106.85, -5771.15], [-1108.8, -5772.05], [-1110.25, -5769], [-1109.9, -5768.85], [-1111.05, -5766.35], [-1106.95, -5764.4], [-1107.65, -5762.95], [-1106.2, -5762.3], [-1106.35, -5761.9], [-1104.6, -5761.1], [-1103.65, -5761.55], [-1100.3, -5754.55], [-1100.8, -5753.45], [-1095.25, -5746.95], [-1093.8, -5746.3], [-1093.3, -5747.4], [-1086, -5763.3], [-1086.6, -5763.55], [-1084.75, -5767.7], [-1084.05, -5767.4], [-1081.7, -5772.9], [-1082.3, -5773.15], [-1080.25, -5777.75], [-1079.75, -5777.55], [-1077.45, -5782.85], [-1085.4, -5786.25], [-1088, -5791]];
  const wall = (a: number, b: number) => new Face(k, ring[a], ring[b]);
  // ---- yellow brick: deep square openings, narrower toward the top
  const yellow = (f: Face, n: number, big: { c: number; w: number; r: number; h: number }[], door: number) => {
    const s = f.len / n, hs: Hole[] = [];
    const over = (h: Hole) => big.some((b) => { const u = b.c * s; return h.u1 > u && h.u0 < u + b.w * s && h.y1 > 0.3 + b.r * 1.34 && h.y0 < 0.3 + (b.r + b.h) * 1.34; });
    for (let j = 0; j < 8; j++) for (let i = 0; i < n; i++) {
      const w = [0.92, 0.9, 0.86, 0.8, 0.72, 0.62, 0.52, 0.42][j], c = (i + 0.5) * s, h: Hole = { u0: c - w / 2, u1: c + w / 2, y0: 0.45 + j * 1.34, y1: 0.45 + j * 1.34 + (j ? 1.02 : 0.95) };
      if (i === door && j < 2) { if (!j) hs.push({ u0: c - 0.5, u1: c + 0.5, y0: 0.05, y1: 2.6 }); } else if (!over(h)) hs.push(h);
    }
    for (const b of big) hs.push({ u0: b.c * s + 0.18, u1: (b.c + b.w) * s - 0.18, y0: 0.45 + b.r * 1.34, y1: 0.12 + (b.r + b.h) * 1.34 });
    f.wall('brick', 0, f.len, 0, H, hs, Y);
    for (const h of hs) f.reveal('metal', h, 0.42, fr), f.glass(h.u0, h.u1, h.y0, h.y1, -0.4, { nu: h.u1 - h.u0 > 1.2 ? 2 : 1, nv: 1, col: pn, line: 0.05, use: 0 });
    k.detail(() => { for (const h of hs) f.frame({ u0: h.u0 - 0.07, u1: h.u1 + 0.07, y0: h.y0 - 0.07, y1: h.y1 + 0.07 }, 0, 0.04, 0.07, fr); });
    f.box('metal', 0, f.len, H, H + 0.14, -0.3, 0.05, WS);
    k.detail(() => rail(k, f, [[0, H + 0.1, -0.12], [f.len, H + 0.1, -0.12]], 0.95, L(rgb(148, 150, 150)), 3, 1.5));
  };
  yellow(wall(0, 1), 11, [{ c: 3, w: 1, r: 6, h: 2 }, { c: 7, w: 2, r: 5, h: 1 }, { c: 4, w: 2, r: 0, h: 2 }], -1);
  yellow(wall(12, 13), 5, [{ c: 2, w: 2, r: 0, h: 2 }], 1);
  // ---- the white house on the corner
  const white1 = (f: Face, y1: number, hs: Hole[], y0 = 0) => {
    f.wall('conc', 0, f.len, y0, y1, hs, W);
    for (const h of hs) f.reveal('metal', h, 0.16, WS), f.glass(h.u0, h.u1, h.y0, h.y1, -0.15, { nu: h.u1 - h.u0 > 1 ? 2 : 1, nv: 1, col: pn, line: 0.07, use: 1 });
    k.detail(() => { for (const h of hs) f.box('metal', h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.09, h.y0, 0, 0.09, WS); });
  };
  const sill = [0.55, 3.75, 6.75, 9.55], HW = 12, TW = 15.4;
  const a = wall(3, 4), t = wall(5, 6), r = wall(6, 7);
  white1(wall(1, 2), HW, []), white1(wall(2, 3), HW, []);
  white1(a, HW, sill.map((y, i): Hole => ({ u0: i ? 0.95 : 0.5, u1: i ? 2.75 : 2.2, y0: y, y1: y + (i ? 1.25 : 1) })).concat([{ u0: 2.6, u1: 3.05, y0: 0.75, y1: 1.3 }]));
  // its sloping white eaves, as on the old house, with railings above
  for (const f of [wall(2, 3), a]) sheet(k, f.at(-0.1, HW - 0.75, 0.55), f.at(f.len + 0.1, HW - 0.75, 0.55), f.at(f.len, HW + 0.35, 0), f.at(0, HW + 0.35, 0), WS), sheet(k, f.at(-0.1, HW - 0.75, 0), f.at(f.len + 0.1, HW - 0.75, 0), f.at(f.len + 0.1, HW - 0.75, 0.55), f.at(-0.1, HW - 0.75, 0.55), WS);
  { const g = new Face(k, ring[1], a.xz(0, 0)); g.box('conc', 0.2, g.len, 7.3, 8.6, -0.4, 0.9, W, true); }
  k.detail(() => rail(k, a, [[0, HW + 0.35, -0.1], [a.len, HW + 0.35, -0.1]], 0.95, L(rgb(148, 150, 150)), 3, 1.1));
  // the stair tower: a tall window with a pointed head, a flat roof thrown forward
  const tall: Hole = { u0: 1.0, u1: 1.85, y0: 4.9, y1: 12.6 }, door: Hole = { u0: 0.35, u1: 2.45, y0: 0.45, y1: 2.95 };
  t.wall('conc', 0, t.len, 0, TW, [tall, door], W), t.reveal('metal', tall, 0.18, WS), t.reveal('metal', door, 0.3, WS);
  t.glass(tall.u0, tall.u1, tall.y0, tall.y1, -0.15, { nu: 1, nv: 6, col: rgb(50, 72, 82), line: 0.05, use: 3 });
  shapeGlass(k, t, [[1.0, 12.6], [1.85, 12.6], [1.425, 13.15]], 0.012, rgb(50, 72, 82), 0.85, 3);
  t.glass(door.u0, door.u1, door.y0, door.y1, -0.28, { nu: 2, nv: 1, col: rgb(74, 88, 90), line: 0.1, use: 3 });
  t.box('metal', 0.05, 2.7, 3.2, 3.65, 0, 0.75, WS, true), t.box('stone', 0.1, t.len + 0.4, 0, 0.22, 0, 1.3, L(rgb(126, 124, 120), 0.9, 0)), t.box('stone', 0.1, t.len, 0.22, 0.44, 0, 0.9, L(rgb(126, 124, 120), 0.9, 0));
  r.rect('conc', 0, 1.15, 0, TW, 0, W);
  const tr: V2[] = [t.xz(0, 0), t.xz(t.len, 0), r.xz(4.4, 0), new Face(k, r.xz(4.4, 0), t.xz(0, -4.4)).xz(t.len, 0)];
  for (const f of [new Face(k, tr[1], tr[2]), new Face(k, tr[2], tr[3]), new Face(k, tr[3], tr[0])]) f.rect('conc', 0, f.len, HW - 0.5, TW, 0, W);
  k.cap('metal', tr, TW, WS);
  { const p = (i: number, d: number): V2 => { const c: V2 = [(tr[0][0] + tr[2][0]) / 2, (tr[0][1] + tr[2][1]) / 2], l = Math.hypot(tr[i][0] - c[0], tr[i][1] - c[1]); return [tr[i][0] + ((tr[i][0] - c[0]) / l) * d, tr[i][1] + ((tr[i][1] - c[1]) / l) * d]; }, q = [0, 1, 2, 3].map((i) => p(i, 0.5)); k.block('metal', q, TW - 0.05, TW + 0.35, WS, true); }
  // balconies in the round beside it, four of them, doors behind
  const b0 = r.xz(1.15, 0), rb = new Face(k, b0, r.xz(r.len, 0)), bk = new Face(k, r.xz(1.15, -1.1), r.xz(r.len, -1.1));
  bk.rect('conc', 0, bk.len, 0, HW, 0, W), new Face(k, b0, r.xz(1.15, -1.1)).rect('conc', 0, 1.1, 0, HW, 0, W), new Face(k, r.xz(1.15, -1.1), b0).rect('conc', 0, 1.1, 0, HW, 0, W);
  for (let i = 0; i < 4; i++) {
    const y = 0.3 + i * 3, m = 8, w = rb.len, q = Array.from({ length: m + 1 }, (_, j): V2 => rb.xz((w * j) / m, 0.75 * Math.sin((j / m) * Math.PI) ** 0.5)), pad = [...q, r.xz(r.len, -1.1), r.xz(1.15, -1.1)];
    for (let j = 0; j < m; j++) { const f = new Face(k, q[j], q[j + 1]), g = new Face(k, q[j + 1], q[j]); f.rect('conc', 0, f.len, i ? y - 0.2 : 0, y + (i ? 0.95 : 0.5), 0, W), g.rect('conc', 0, f.len, y, y + (i ? 0.95 : 0.5), 0.02, W); }
    k.cap('conc', pad, y, WS) , i ? k.cap('conc', pad, y - 0.2, WS, true) : 0;
    bk.glass(1.4, 2.3, y + 0.05, y + 2.1, 0.03, { nu: 1, nv: 1, col: pn, line: 0.1, use: 1 });
    k.detail(() => rail(k, rb, [[0.05, y + 0.95, 0.1], [w * 0.3, y + 0.95, 0.62], [w * 0.7, y + 0.95, 0.62], [w - 0.05, y + 0.95, 0.1]], 0.25, L(rgb(140, 142, 142)), 1, 1));
  }
  sheet(k, rb.at(-0.1, HW - 0.75, 0.9), rb.at(rb.len + 0.1, HW - 0.75, 0.9), rb.at(rb.len, HW + 0.35, 0), rb.at(0, HW + 0.35, 0), WS), sheet(k, rb.at(-0.1, HW - 0.75, -1.1), rb.at(rb.len, HW - 0.75, -1.1), rb.at(rb.len, HW - 0.75, 0.9), rb.at(-0.1, HW - 0.75, 0.9), WS);
  for (const [i, j] of [[7, 8], [8, 9], [9, 10], [10, 11], [11, 12]]) {
    const f = wall(i, j);
    white1(f, HW, f.len < 1.5 ? [] : [0.9, 3.9, 6.9, 9.6].map((y) => ({ u0: f.len / 2 - 0.45, u1: f.len / 2 + 0.45, y0: y, y1: y + 1.1 })));
  }
  k.detail(() => { const p = wall(8, 9).xz(0.1, 0.12); k.tube('metal', p[0], p[1], 0.06, 0, HW, L(rgb(120, 122, 124)), 8); });
  // ---- the grey house along the street: panels, white shutters pushed aside, an open ground floor
  for (const [i, j] of [[13, 14], [14, 15], [15, 16]]) {
    const f = wall(i, j), n = Math.round(f.len / 3.4), hs: Hole[] = [], sh: number[][] = [];
    if (n > 1) for (let q = 0; q < 3; q++) for (let p = 0; p < n; p++) { const c = ((p + 0.5) * f.len) / n; hs.push({ u0: c - 1, u1: c + 1, y0: 3.7 + q * 3, y1: 5.4 + q * 3 }); sh.push([c + (p % 2 ? -1 : 0.1), 3.6 + q * 3]); }
    const g: Hole[] = n > 1 ? [{ u0: 0.8, u1: f.len / 2 - 0.4, y0: 0, y1: 2.4 }, { u0: f.len / 2 + 0.4, u1: f.len - 0.6, y0: 0, y1: 2.4 }] : [];
    f.wall('stone', 0, f.len, 0, H, [...hs, ...g], GR);
    for (const h of hs) f.reveal('stone', h, 0.2, L(shade(gr, 0.7))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.18, { nu: 2, nv: 1, col: pn, line: 0.06, use: 1 });
    for (const h of g) f.reveal('stone', h, 0.5, L(shade(gr, 0.7))), f.rect('stone', h.u0, h.u1, 0, 2.4, -2.4, GR), f.glass(h.u0 + 0.3, h.u1 - 0.5, 0.9, 2.1, -2.38, { nu: 3, nv: 1, col: pn, line: 0.05, use: 0 }), k.quad('conc', f.at(h.u0, 2.4, -2.4), f.at(h.u1, 2.4, -2.4), f.at(h.u1, 2.4, -0.5), f.at(h.u0, 2.4, -0.5), WS);
    for (const [u, y] of sh) f.box('metal', u, u + 0.95, y, y + 1.9, 0.06, 0.2, L(rgb(156, 158, 164)));
    if (n > 1) for (const y of [2.75, 5.75, 8.75]) f.box('stone', 0, f.len, y, y + 0.1, 0, 0.08, GR);
  }
  // ---- sides nobody photographed: white render, a few windows
  for (let i = 16; i < 29; i++) {
    const f = new Face(k, ring[i], ring[(i + 1) % 29]), n = Math.floor(f.len / 3.5);
    windows(k, f, 'conc', 0, f.len, 0, H, Array.from({ length: n * 4 }, (_, j) => ({ u0: (((j % n) + 0.5) * f.len) / n - 0.6, u1: (((j % n) + 0.5) * f.len) / n + 0.6, y0: 1 + Math.floor(j / n) * 3, y1: 2.2 + Math.floor(j / n) * 3 })), WS, { r: 0.15, nu: 2, nv: 1, col: pn, use: 1 });
  }
  k.roof('conc', ring, H + 0.02, 0.25, 0.2, WS, L(rgb(122, 120, 114)));
  // ---- the zinc house on legs
  const A: V2 = [-1105.45, -5786.9], B: V2 = [-1100.9, -5796.9], C: V2 = [-1089.65, -5791.8], D: V2 = [-1094.4, -5781.9], f0 = new Face(k, B, A), f1 = new Face(k, A, D), f3 = new Face(k, C, B), Y0 = 3.5, E = 10.9, AP = 14.7, ap = f0.len * 0.36;
  f0.plate('metal', [[0, Y0], [f0.len, Y0], [f0.len, E], [ap, AP], [0, E + 0.4]], -0.05, 0, Z);
  const g2 = new Face(k, D, C); g2.plate('metal', [[0, Y0], [g2.len, Y0], [g2.len, E + 0.4], [g2.len - ap, AP], [0, E]], -0.05, 0, Z);
  f1.rect('metal', 0, f1.len, Y0, E, 0, Z), f3.rect('metal', 0, f3.len, Y0, E + 0.4, 0, Z);
  const R0 = f0.at(ap, AP), R1 = g2.at(g2.len - ap, AP), zr = L(shade(zinc, 1.35), 0.42, 0);
  k.quad('metal', f1.at(0, E), f1.at(f1.len, E), R1, R0, zr, [[0, 0], [f1.len, 0], [f1.len, 8], [0, 8]]), k.quad('metal', f3.at(0, E + 0.4), f3.at(f3.len, E + 0.4), R0, R1, zr, [[0, 0], [f3.len, 0], [f3.len, 6], [0, 6]]);
  k.cap('metal', [A, B, C, D], Y0, L(shade(zinc, 0.8), 0.5, 0), true);
  for (const [u, d] of [[1.6, -1.6], [6, -1.6], [1.6, -8.6], [6, -8.6]]) { const p = f1.xz(u, d); k.box('conc', p[0], 0, p[1], 0.35, Y0, 0.35, 0.86, L(rgb(134, 134, 130))); }
  k.detail(() => {
    const rib = L(shade(zinc, 0.7));
    for (const f of [f0, f1]) for (let u = 0.45; u < f.len - 0.1; u += 0.45) f.box('metal', u - 0.012, u + 0.012, Y0, f === f1 ? E : u < ap ? E + 0.4 + ((AP - E - 0.4) * u) / ap : AP - ((AP - E) * (u - ap)) / (f0.len - ap), 0, 0.03, rib);
  });
  // ---- on the roof: a gabled reading room, plant on a white box behind it
  const y0 = wall(0, 1), pv: V2[] = [y0.xz(4, -2.2), y0.xz(11, -2.2), y0.xz(11, -11), y0.xz(4, -11)], pf = k.faces(pv), front = pf.find((f) => f.n[0] * y0.n[0] + f.n[1] * y0.n[1] > 0.9)!, HP = 14.3, HE = 12.9 + 1.0;
  for (const f of pf) {
    const gable = Math.abs(f.n[0] * y0.n[0] + f.n[1] * y0.n[1]) > 0.9;
    f.rect('conc', 0, f.len, H - 0.3, HE, 0, WS);
    if (gable) f.plate('conc', [[0, HE], [f.len, HE], [f.len * 0.5, HP + 1.1]], -0.05, 0, WS);
  }
  shapeGlass(k, front, [[0.5, H + 0.5], [front.len - 0.5, H + 0.5], [front.len - 0.5, HE - 0.1], [front.len * 0.5, HP + 0.6], [0.5, HE - 0.1]], 0.02, rgb(64, 80, 82), 1.05, 0, 0.04, 1.3);
  k.detail(() => { for (let i = 1; i < 6; i++) { const u = 0.5 + ((front.len - 1) * i) / 6, m = Math.abs(u - front.len / 2) / (front.len / 2); front.box('metal', u - 0.03, u + 0.03, H + 0.5, HP + 0.6 - m * 1.35, 0.02, 0.08, WS); } front.box('metal', 0.5, front.len - 0.5, H + 0.98, H + 1.05, 0.02, 0.08, WS); });
  const e0 = front.at(0, HE, 0.3), e1 = front.at(front.len, HE, 0.3), h0 = front.at(0, HE, -8.9), h1 = front.at(front.len, HE, -8.9), m0 = front.at(front.len / 2, HP + 1.15, 0.3), m1 = front.at(front.len / 2, HP + 1.15, -8.9), sl = L(rgb(136, 139, 142), 0.45, 0);
  k.quad('metal', h0, e0, m0, m1, sl, [[0, 0], [9, 0], [9, 4], [0, 4]]), k.quad('metal', e1, h1, m1, m0, sl, [[0, 0], [9, 0], [9, 4], [0, 4]]);
  const s = wall(14, 15);
  s.box('conc', 0.5, 7, H - 0.2, 14.3, -8, -2.2, WS), s.glass(0.8, 6.7, H + 0.2, H + 2, -2.18, { nu: 5, nv: 1, col: pn, line: 0.05, use: 0 });
  k.detail(() => { for (let i = 0; i < 3; i++) cooler(s, 1.6 + i * 1.5, 14.3, -4.4, true); });
  // the name down the tower's edge, a notice case, the railing of the sunk entrance
  k.detail(() => {
    t.letters('eunpyeong_village', 0.5, 9.9, 0.52, { col: rgb(38, 44, 72), d: 0.04, t: 0.06, day: 0.02, night: 0.3, down: 1.12 });
    const y = wall(12, 13); rail(k, y, [[0.4, 0, 0.9], [4.6, 0, 0.9]], 1.1, L(rgb(52, 52, 54)), 1, 0.16);
  });
}
