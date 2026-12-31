// The glass front on 소월로20길 with a ribbed copper-coloured shell at its foot and a round window high up
// (docs/districts/itaewon.md 1-5). No drawings: measured on the frontal photograph, a door taken as 2.2 m.
import { Face, rgb, type Kit, type V2, type V3 } from '../../kit';
import { DARK, foot, L, skin } from './parts';

const A: V2 = [5192.4, 1492.4], B: V2 = [5190.7, 1503.7], SE: V2 = [5195.9, 1506.5], NE: V2 = [5201.6, 1496.9];
const H = 10.65, COP = L(rgb(164, 124, 101)), COP2 = L(rgb(148, 108, 86)), BLK = L(rgb(38, 39, 42)), GL = rgb(118, 142, 158), LIL = rgb(196, 184, 200);
// the shell: a quarter of a hollow, its rim an ellipse on the front
const U0 = -0.4, RA = 6.45, RB = 5.25, RC = 3, OUT = 0.45;
const rimY = (u: number) => RB * Math.sqrt(Math.max(0, 1 - ((u - U0) / RA) ** 2));
const deep = (u: number, y: number) => OUT - RC * Math.sqrt(Math.max(0, 1 - ((u - U0) / RA) ** 2 - (y / RB) ** 2));

export function burrow(k: Kit) {
  const f = new Face(k, A, B), W = f.len, FR = L(rgb(52, 54, 60));
  foot(k, [A, B, SE, NE]);
  // one pane, cut off where the shell stands before it
  const cell = (u0: number, u1: number, y0: number, y1: number, col: [number, number, number], use = 0) => {
    const free = (u: number) => (u > 6.05 ? 0 : rimY(u) - 0.1);
    if (free(u1) >= y1) return;
    if (free(u0) <= y0) f.glass(u0, u1, y0, y1, 0, { nu: 1, nv: 1, col, line: 0, use });
    else {
      const n = 5, low: V2[] = [];
      for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; low.push([u, Math.min(y1, Math.max(y0, free(u)))]); }
      for (let i = 0; i < n; i++) k.quad('glass', f.at(...low[i], 0), f.at(...low[i + 1], 0), f.at(low[i + 1][0], y1, 0), f.at(low[i][0], y1, 0), { col, aux: [0, 0, use] });
    }
    k.detail(() => {
      const g = Math.max(y0, free(u0));
      if (y1 - g > 0.05) f.box('metal', u0 - 0.025, u0 + 0.025, g, y1, -0.02, 0.05, FR);
    });
  };
  const rows: [number, number, number, boolean][] = [[9, H - 0.08, 1.35, false], [6.2, 9, 0.6, true], [3.06, 6.2, 1.35, true]];
  for (const [y0, y1, s, split] of rows) {
    let u = 0;
    for (let i = 0; ; i++) {
      const a = s + i * 1.67, b = a + 0.47;
      if (a > W - 0.05) { cell(u, W, y0, y1, GL); break; }
      cell(u, a, y0, y1, GL), cell(a, Math.min(W, b), y0, y1, LIL);
      if (split && i) k.detail(() => { const m = y0 + (y1 - y0) * 0.44; if (m > (a < 6.05 ? rimY(a) : 0)) f.box('metal', a, b, m - 0.025, m + 0.025, 0, 0.05, FR); });
      u = b;
      if (u >= W - 0.05) break;
    }
    k.detail(() => { for (const y of [y0, y1]) { const a = y < RB ? U0 + RA * Math.sqrt(1 - (y / RB) ** 2) : 0; f.box('metal', Math.max(0, a), W, y - 0.03, y + 0.03, -0.02, 0.06, FR); } });
  }
  // street level: empty white rooms behind glass, dark rose panes, the door
  const uu = [6.05, 6.35, 7.25, 7.7, 8.6, 9.05, 9.35, 10.3, 10.65, W];
  for (let i = 0; i + 1 < uu.length; i++) {
    const [a, b] = [uu[i], uu[i + 1]], rose = i === 0 || i === 2 || i === 4 || i === 7;
    if (rose) f.rect('glass', a, b, 0.12, 3.06, 0, { col: rgb(104, 72, 84), aux: [0, 0, -1] });
    k.detail(() => f.box('metal', a - 0.03, a + 0.03, 0.12, 3.06, -0.03, 0.05, BLK));
  }
  f.room(6.05, W, 0.12, 3.06, -0.05, 5.3, 2.94, 2, rgb(196, 194, 188));
  f.pane(6.05, W, 0.12, 3.06, -0.03, 0.3, 1.4);
  k.detail(() => {
    f.frame({ u0: 9.35, u1: 10.3, y0: 0.12, y1: 2.35 }, 0, 0.09, 0.07, BLK);
    f.box('metal', 9.35, 10.3, 2.35, 2.45, 0, 0.07, BLK);
    f.box('metal', 9.47, 9.5, 0.9, 1.6, 0.07, 0.11, L(rgb(190, 190, 190)));
  });

  // the shell, laid in courses: every course a riser, and the ledge over it seen from below
  const N = 30, M = 16, h = RB / N, left = (y: number) => (y < 3.1 ? 2.45 : y < 3.5 ? 2.45 - ((y - 3.1) / 0.4) * 2.45 : 0);
  const curve = (y: number): V3[] => {
    const r = U0 + RA * Math.sqrt(Math.max(0, 1 - (y / RB) ** 2)), l = Math.min(left(y), r - 0.05);
    return Array.from({ length: M + 1 }, (_, i) => { const t = i / M, u = l + (r - l) * Math.sin((t * Math.PI) / 2); return [u, y, i === M ? OUT : Math.min(OUT, deep(u, y))] as V3; });
  };
  const mouth = (u: number, y: number) => u > 3.85 && u < 4.8 && y > 0.4 && y < 2.45 && (y < 1.95 || Math.hypot(u - 4.325, y - 1.95) < 0.5);
  for (let i = 0; i < N; i++) {
    const y0 = i * h, y1 = y0 + h, c = curve(y0 + h * 0.4), e = curve(Math.min(RB - 0.02, y1 + h * 0.4));
    for (let j = 0; j < M; j++) {
      const p = c[j], q = c[j + 1], P = (s: V3, y: number) => f.at(s[0], y, s[2]);
      if (mouth((p[0] + q[0]) / 2, y0 + h / 2)) continue;
      const l = i % 2 ? COP : COP2;
      k.quad('stone', P(p, y0), P(q, y0), P(q, y1), P(p, y1), l);
      const a = e[j], b = e[j + 1];
      k.quad('stone', P(p, y1), P(q, y1), P(b, y1), P(a, y1), COP2);
    }
  }
  // its rim: a band as thick as a hand, and the side towards the glass
  const rim: V2[] = [], inn: V2[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = (i / 26) * (Math.PI / 2);
    rim.push([U0 + (RA + 0.08) * Math.sin(t), (RB + 0.06) * Math.cos(t)]);
    inn.push([U0 + (RA - 0.17) * Math.sin(t), Math.max(0, (RB - 0.17) * Math.cos(t))]);
  }
  for (let i = 0; i < 26; i++) {
    const a = rim[i], b = rim[i + 1], c = inn[i + 1], e = inn[i];
    k.quad('stone', f.at(...e, OUT + 0.2), f.at(...c, OUT + 0.2), f.at(...b, OUT + 0.2), f.at(...a, OUT + 0.2), COP);
    k.quad('stone', f.at(...a, OUT + 0.2), f.at(...b, OUT + 0.2), f.at(...b, -0.1), f.at(...a, -0.1), COP);
    k.quad('stone', f.at(...e, OUT - 0.1), f.at(...c, OUT - 0.1), f.at(...c, OUT + 0.2), f.at(...e, OUT + 0.2), COP2);
  }
  k.quad('stone', f.at(U0, 3.4, -2), f.at(U0, 3.4, OUT + 0.2), f.at(U0, RB + 0.06, OUT + 0.2), f.at(U0, RB + 0.06, -2), COP);
  // the way up inside it: black, steps climbing back into the house
  const T = L(rgb(24, 24, 26));
  for (const [a, b] of [[3.8, 3.8], [4.86, 4.86]]) k.quad('stone', f.at(a, 0.4, -3.6), f.at(b, 0.4, -0.5), f.at(b, 2.6, -0.5), f.at(a, 4.6, -3.6), T);
  f.part(3.7, 5, -3.6).rect('stone', 0, 1.3, 0.3, 4.6, 0, L(rgb(14, 14, 16)));
  k.quad('stone', f.at(3.8, 2.5, -0.9), f.at(4.86, 2.5, -0.9), f.at(4.86, 4.6, -3.6), f.at(3.8, 4.6, -3.6), T);
  for (let i = 0; i < 9; i++) f.box('stone', 3.8, 4.86, 0.2, 0.55 + i * 0.18, -1.45 - (i + 1) * 0.26, -1.45 - i * 0.26, L(rgb(52, 50, 48)));
  for (const [a, b, d, y] of [[3.35, 5.05, -0.75, 0.3], [3.55, 4.95, -1.05, 0.48]]) f.box('stone', a, b, 0.12, y, -2, d, COP);
  // the slab on two steel posts, the step before the house, the block wall along the neighbour
  for (const [a, b, y] of [[2, 4.35, 2.78], [2.02, 4.3, 2.96], [2.04, 4.25, 3.14]]) {
    k.quad('stone', f.at(a, y + 0.02, 0.5), f.at(b, y - 0.12, 0.35), f.at(b, y + 0.04, 0.35), f.at(a, y + 0.18, 0.5), COP);
    k.quad('stone', f.at(a, y + 0.02, -1), f.at(a, y + 0.02, 0.5), f.at(a, y + 0.18, 0.5), f.at(a, y + 0.18, -1), COP2);
    k.quad('stone', f.at(a, y + 0.02, -1), f.at(b, y - 0.12, -1), f.at(b, y - 0.12, 0.35), f.at(a, y + 0.02, 0.5), COP2);
  }
  for (const u of [2.62, 2.84]) { const q = f.at(u, 0, 0.1); k.tube('metal', q[0], q[2], 0.065, 0.1, 3.95, L(rgb(168, 168, 166)), 10); }
  k.block('stone', [f.xz(-0.4, 1.1), f.xz(W + 0.3, 0.75), f.xz(W + 0.3, -0.2), f.xz(6, -0.2), f.xz(3, -5), f.xz(-0.4, -5)], -0.3, 0.13, L(rgb(172, 172, 170)), false);
  const w = new Face(k, f.xz(0.07, 0.75), f.xz(0.07, -3.2));
  w.box('conc', 0, w.len, 0.13, 1.2, -0.12, 0, L(rgb(188, 184, 172)), true);
  k.detail(() => {
    for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) {
      const c: V2 = [0.16 + i * 0.28, 0.28 + j * 0.26], pt = Array.from({ length: 10 }, (_, s) => [c[0] + 0.095 * Math.cos(s * 0.6283), c[1] + 0.095 * Math.sin(s * 0.6283)] as V2);
      w.plate('conc', pt, 0.003, 0.005, L(rgb(112, 108, 100)));
    }
    for (const [u, y, d] of [[5.1, 0.2, 0.2], [2.3, 3.4, -0.4], [3.6, 3.3, -0.4]]) {
      const q = f.at(u, y, d);
      k.box('lamp', q[0], q[1], q[2], 0.12, 0.08, 0.06, Math.PI / 2, { col: rgb(255, 208, 150) }, true);
    }
    // the light they throw up the ribs
    for (let j = 3; j < M; j++) for (const y of [0.3, 1.6, 3.3]) {
      const a = curve(y)[j], b = curve(y)[j + 1], g = new Face(k, f.xz(a[0], a[2] + 0.12), f.xz(b[0], b[2] + 0.12));
      if (g.len > 0.1 && a[0] > 2.4 && !mouth((a[0] + b[0]) / 2, y + 0.6)) g.wash(0, g.len, y, y + 1.5, 0, rgb(92, 54, 26));
    }
  });
  // the passage under the glass on the left: dark steel, the sky at its far end
  f.part(0, 2.6, -4.8).rect('stone', 0, 2.6, 0, 6, 0, L(rgb(70, 74, 80)));
  new Face(k, f.xz(0.03, 0), f.xz(0.03, -4.8)).rect('metal', 0, 4.8, 1.2, 6, 0, L(rgb(58, 60, 64)));
  k.quad('metal', f.at(2.55, 0.1, -4.8), f.at(2.45, 0.1, -2.3), f.at(2.45, 3.2, -2.3), f.at(2.55, 3.2, -4.8), BLK);

  // the round window: a thick ring, the drum behind it with a balcony in it
  const c: V2 = [9.3, 7.2], S = 40, ring = (r: number, d: number): V3[] => Array.from({ length: S }, (_, i) => f.at(c[0] + r * Math.cos((i / S) * Math.PI * 2), c[1] + r * Math.sin((i / S) * Math.PI * 2), d));
  skin(k, 'stone', [ring(1.6, -0.02), ring(1.62, 0.78)], COP, { closed: true });
  skin(k, 'stone', [ring(1.62, 0.78), ring(1.2, 0.7)], L(rgb(174, 134, 111)), { closed: true });
  skin(k, 'stone', [ring(1.2, 0.7), ring(1.12, 0.1), ring(1.05, -0.05)], COP2, { closed: true });
  const dk = ring(1.06, 0.03), ce = f.at(...c, 0.03);
  for (let i = 0; i < S; i++) k.tri('stone', ce, dk[i], dk[(i + 1) % S], L(rgb(110, 74, 52)));
  f.plate('stone', Array.from({ length: 14 }, (_, i) => [c[0] + 0.05 + 0.52 * Math.cos((i / 13) * Math.PI), c[1] - 0.35 + 0.62 * Math.sin((i / 13) * Math.PI)] as V2).concat([[c[0] - 0.47, c[1] - 0.85], [c[0] + 0.57, c[1] - 0.85]]), 0.04, 0.05, L(rgb(30, 28, 28)));
  k.detail(() => {
    f.wire('metal', [[c[0] - 1.15, c[1] - 0.1, 0.62], [c[0] + 1.15, c[1] - 0.1, 0.62]], 0.05, BLK);
    f.pane(c[0] - 1.1, c[0] + 1.1, c[1] - 0.6, c[1] - 0.1, 0.6, 0.3, 1);
    f.wash(c[0] - 1, c[0] + 1, c[1] - 0.05, c[1] + 0.7, 0.06, rgb(140, 84, 36));
  });

  // the south side: one dark rendered wall; the coping
  const s = new Face(k, B, SE), e = new Face(k, SE, NE), n = new Face(k, NE, A), GREY = L(rgb(54, 54, 56));
  s.rect('stone', 0, s.len, 0, H, 0, GREY);
  k.detail(() => { s.wire('metal', [[1.2, 0.3, 0.1], [1.2, 5.4, 0.1], [0.9, 5.6, 0.3]], 0.07, BLK); s.box('metal', 0.7, 1.1, 1, 1.7, 0, 0.2, BLK); s.box('metal', 0.6, 1.1, 5.55, 5.7, 0.2, 0.5, BLK); });
  for (const g of [f, s, e, n]) g.box('metal', -0.06, g.len + 0.06, H - 0.08, H + 0.06, -0.14, 0.1, BLK, true);
  // the north side, glazed over the passage, and the back: black steel, panes and pale fins
  for (const [g, from] of [[n, 3.1], [e, 0]] as const) {
    if (from) g.rect('metal', 0, g.len, 0, from, -0.9, L(rgb(48, 48, 52)));
    const c2 = Math.round(g.len / 1.25);
    g.glass(0, g.len, from, 9, -0.08, { nu: c2, nv: from ? 2 : 3, col: rgb(74, 88, 96), line: 0.04 });
    g.glass(0, g.len, 9, H - 0.08, 0, { nu: c2, nv: 1, col: rgb(140, 158, 162), line: 0.02, use: -1 });
    for (const y of [3.06, 6.15, 9]) if (y >= from) g.box('metal', 0, g.len, y - 0.18, y + 0.1, -0.1, 0.06, BLK);
    k.detail(() => {
      for (let i = 0; i < c2; i++) for (const y of [3.2, 6.3]) if (y >= from) {
        const u = ((i + 0.72) * g.len) / c2;
        g.box('metal', u - 0.16, u + 0.16, y, y + 2.65, 0, 0.05, L(rgb(150, 160, 160)));
        if (!from) g.wire('metal', [[(i * g.len) / c2, y + 1.05, 0.1], [((i + 1) * g.len) / c2, y + 1.05, 0.1]], 0.035, BLK);
      }
    });
  }
  // the crescent on the back: a leaf of the same colour bent out at foot and head, a balcony in it
  const prof: V2[] = [[1.75, 3.3], [1.1, 3.75], [0.6, 4.4], [0.3, 5.3], [0.14, 6.4], [0.12, 7.5], [0.26, 8.7], [0.62, 9.8], [1.2, 10.8], [1.6, 11.3]];
  const leaf = (o: number, z: number) => prof.map(([d, y]) => { const g = 1 - ((y - 7.3) / 4) ** 2; return [e.at(0.1, y, d + o), e.at(1.3, y, d + o + 0.02 * z), e.at(2.7 + g * 0.35, y, d + o)] as V3[]; });
  skin(k, 'stone', leaf(0.12, 1), COP), skin(k, 'stone', leaf(0, 0), COP2, { flip: true });
  for (const j of [0, 2]) { const p = leaf(0.12, 1).map((r) => r[j]), q = leaf(0, 0).map((r) => r[j]); skin(k, 'stone', [p, q], COP2, { flip: j > 0 }); }
  k.detail(() => {
    e.box('metal', 0.2, 2.6, 6.05, 6.2, 0.1, 1.3, BLK);
    e.wire('metal', [[0.25, 7.2, 0.3], [0.25, 7.2, 1.28], [2.5, 7.2, 1.28], [2.8, 7.2, 0.3]], 0.04, BLK);
    for (const u of [0.25, 1, 1.75, 2.5]) e.box('metal', u - 0.015, u + 0.015, 6.2, 7.2, 1.27, 1.3, BLK);
    e.plate('stone', [[1.7, 6.2], [2.5, 6.2], [2.5, 7.6], [2.35, 7.95], [2.1, 8.05], [1.85, 7.95], [1.7, 7.6]], 0.27, 0.28, L(DARK));
    for (const u of [0.6, 1.3, 2]) e.box('lamp', u - 0.07, u + 0.07, 11.15, 11.25, 1.6, 1.72, { col: rgb(255, 214, 160) });
  });
  // the roof deck inside its parapet, and the head of the stair like a buried pipe
  k.cap('stone', [A, B, SE, NE], 9.05, L(rgb(168, 168, 164)));
  const hump = [0, 0.25, 0.5, 0.75, 1].map((t) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI, r = 0.95 * (1 - 0.25 * t); return f.at(8 + r * Math.cos(a), 9 + r * Math.sin(a) * (1.25 - t), -5.2 + t * 3.2) as V3; }));
  skin(k, 'stone', hump, COP);
}
