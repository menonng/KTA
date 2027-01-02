// 라떼월드타워 (잠실, 554.5 m, 123 storeys). Its shape is not drawn by eye: the outlines at eight heights, the heads of the two
// prongs, the lantern between them and the crescent hall at its foot are the building parts of OpenStreetMap (towershape.ts), and
// the wall between the heights follows a curve through them (towerplan.ts). So: a square standing on its corner as seen from the
// old city, two opposite corners round, the other two pointed and slit by the seam from the pavement to the top; widest a little
// over the foot; the halves stand on as two prongs of white lattice. The look of it after some sixty photographs, four of them the
// user's own (docs/districts/jamsil.md): pale silvery glass under fine white upright lines, rows of dark panels at the plant floors.
import { Face, outward, rgb, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { isDoor } from './inplan';
import { BAY, FH, H, LAN, LOBBY, ring, slot, TOP, uv, type Pt } from './towerplan';
import { HALL, HEADS, LANTERN } from './towershape';

const W = (a: number, b: number, y: number): V3 => { const p = uv(a, b); return [p[0], y, p[1]]; };
const GLASS = rgb(160, 176, 188), WHITE = rgb(198, 200, 198), DARK = rgb(84, 94, 102), BRIGHT = rgb(204, 210, 212);
/** Rows of dark panels (plant and refuge floors): from, to. */
const ROWS: V2[] = [[204, 213], [322, 331], [404, 412], [446, 454]];
/** Glass in panes pw by ph, its upright lines lu wide and its level ones lv. */
const glass = (k: Kit, a: V3, b: V3, c: V3, d: V3, col: RGB, pw: number, ph: number, use: number, lu = 0.06, lv = lu) => {
  const nu = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / pw)), nv = Math.max(1, Math.round(Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / ph));
  k.quad('glass', a, b, c, d, { col, aux: [lu / pw, lv / ph, use] }, [[0, 0], [nu, 0], [nu, nv], [0, nv]]);
};
const metal = (c: RGB, a = 1.5, b = 0.42): Look => ({ col: c, aux: [a, b, 0] });
/** Two outlines of different heights, piece for piece (the seam's slot closes and opens: there the pieces are matched by kind). */
function pairs(A: Pt[], B: Pt[]): [Pt, Pt, Pt, Pt][] {
  if (A.length === B.length) return A.map((p, i) => [p, A[(i + 1) % A.length], B[(i + 1) % B.length], B[i]]);
  // (a bay of glass over a slit corner: each wall piece of the one to the nearest point of the other)
  const near = (p: Pt) => B.reduce((m, q) => (Math.hypot(q.a - p.a, q.b - p.b) < Math.hypot(m.a - p.a, m.b - p.b) ? q : m), B[0]);
  return A.map((p, i) => { const q = A[(i + 1) % A.length]; return [p, q, near(q), near(p)]; });
}

export function tower(k: Kit) {
  // heights where the wall is cut: the lobby's head, the dark rows, the bay, a cut every five storeys (the curve is in the cuts)
  const ys = new Set<number>([0, LOBBY, TOP, ...BAY]);
  for (const [a, b] of ROWS) ys.add(a), ys.add(b);
  for (let y = LOBBY + FH * 5; y < TOP - 6; y += FH * 5) if (!ROWS.some(([a, b]) => y > a - 7 && y < b + 7) && Math.abs(y - BAY[0]) > 7 && Math.abs(y - BAY[1]) > 7) ys.add(+y.toFixed(2));
  const cut = [...ys].sort((a, b) => a - b);
  for (let j = 0; j + 1 < cut.length; j++) {
    const y0 = cut[j], y1 = cut[j + 1], row = ROWS.some(([a]) => a === y0), lobby = y0 === 0, Q = pairs(ring(y0 + 1e-3), ring(y1 - 1e-3));
    Q.forEach(([p, q, r, s], i) => {
      const a = W(p.a, p.b, y0), b = W(q.a, q.b, y0), c = W(r.a, r.b, y1), d = W(s.a, s.b, y1);
      if (p.k === 1) k.quad('metal', a, b, c, d, metal(WHITE, 0, FH));
      // the seam's back: bright glass in short lengths, lit all night
      else if (p.k === 2) glass(k, a, b, c, d, BRIGHT, 2, FH * 3, 3, 0.12, 0.3);
      // the lobby: three storeys of clear glass in pale mullions, warm light behind it
      else if (lobby && isDoor(p, q)) {
        // a pair of doors: clear glass in a dark portal 3.1 m high (inside.ts has its leaves), the wall's glass over it
        const t = 3.1 / LOBBY, e = [0, 1, 2].map((n) => a[n] + (d[n] - a[n]) * t) as V3, f = [0, 1, 2].map((n) => b[n] + (c[n] - b[n]) * t) as V3;
        k.quad('pane', a, b, f, e, { col: [1, 1, 1], aux: [0.1, 1, 0] }), glass(k, e, f, c, d, rgb(176, 158, 120), 1.5, LOBBY / 3, 3, 0.1, 0.16);
      }
      else if (lobby) glass(k, a, b, c, d, rgb(176, 158, 120), 1.5, LOBBY / 3, 3, 0.1, 0.16);
      // (the dark rows are not over the whole side: two panels in three, as the photographs have them)
      else if (row && i % 3 !== 1) glass(k, a, b, c, d, DARK, 0.75, FH, -1, 0.1, 0.03);
      // (each length of wall a shade of its own, so that from the river it is not one sheet)
      else glass(k, a, b, c, d, GLASS.map((v) => v * (0.9 + 0.16 * (((i * 7 + j * 13) % 5) / 4))) as RGB, 0.75, FH, y0 > BAY[0] - 1 && y1 < BAY[1] + 1 ? 3 : 0, 0.1, 0.03);
    });
  }
  const out = (p: Pt, o: number, y: number) => { const l = Math.hypot(p.a, p.b); return W(p.a * (1 + o / l), p.b * (1 + o / l), y); };
  // a stone foot; a fine white ledge only over the lobby and at the dark rows (the wall between is one smooth sweep)
  for (const y of cut.slice(0, -1)) { if (y && y !== LOBBY && !ROWS.some(([a, b]) => a === y || b === y)) continue; const R = ring(y + 1e-3), h = y ? 0.22 : 0.9; for (let i = 0; i < R.length; i++) { if (R[i].k) continue; const q = R[(i + 1) % R.length]; k.quad(y ? 'metal' : 'stone', out(R[i], 0.22, y ? y - h : 0), out(q, 0.22, y ? y - h : 0), out(q, 0.22, y + h), out(R[i], 0.22, y + h), metal(y ? WHITE : rgb(118, 116, 112), y ? 0 : 3, 0)); } }
  // the warm line of light up each edge of the seams
  for (let j = 0; j + 1 < cut.length; j++) { const y0 = cut[j] + 1e-3, y1 = cut[j + 1] - 1e-3; if (y0 > BAY[0] && y1 < BAY[1]) continue; const A = ring(y0), B = ring(y1); A.forEach((p, i) => { if (p.k === 1 && B[i]?.k === 1) k.bar('face', W(p.a, p.b, y0), W(B[i].a, B[i].b, y1), 0.35, 0.35, { col: rgb(250, 236, 200), aux: [0.5, 2, 0] }); }); }
  // ---- the crescent hall along the foot: its roof a ring whose coffered underside is one sheet of light, posts, the name on its rim
  const hall = outward(HALL.map(([a, b]) => uv(a, b)));
  k.block('metal', hall, 6.5, 7.3, metal(WHITE, 2, 0), false);
  k.cap('face', hall, 6.48, { col: rgb(250, 244, 226), aux: [0.75, 2.2, 0] }, true);
  for (let i = 0; i < HALL.length; i += 1) { const [a, b] = HALL[i], l = Math.hypot(a, b); if (l > 42) k.bar('metal', W(a * (1 - 0.6 / l), b * (1 - 0.6 / l), 0), W(a * (1 - 0.6 / l), b * (1 - 0.6 / l), 6.5), 0.45, 0.45, metal(WHITE, 0, 0)); }
  { const p = uv(...HALL[6]), q = uv(...HALL[7]); let f = new Face(k, p, q); const m = uv((HALL[6][0] + HALL[7][0]) / 2, (HALL[6][1] + HALL[7][1]) / 2), c = uv(0, 0); if (f.n[0] * (m[0] - c[0]) + f.n[1] * (m[1] - c[1]) < 0) f = new Face(k, q, p); f.letters('jamsil_tower', f.len / 2, 6.72, 0.42, { col: rgb(40, 42, 46), d: 0.03, t: 0.02, day: 0, night: 0 }); }
  k.detail(() => {
    // the white upright fins that give the glass its fine grain, one every 2.25 m, to where they can be told apart
    for (let j = 1; j + 1 < cut.length && cut[j] < 300; j++) {
      const y0 = cut[j], y1 = cut[j + 1], A = ring(y0 + 1e-3), B = ring(y1 - 1e-3);
      for (let i = 0; i < A.length; i++) {
        if (A[i].k || A.length !== B.length) continue;
        const q = (i + 1) % A.length, n = Math.max(1, Math.round(Math.hypot(A[q].a - A[i].a, A[q].b - A[i].b) / 2.25));
        for (let m = 0; m < n; m++) { const t = m / n, f = (R: Pt[], y: number, o: number) => { const a = R[i].a + (R[q].a - R[i].a) * t, b = R[i].b + (R[q].b - R[i].b) * t, l = Math.hypot(a, b); return W(a * (1 + o / l), b * (1 + o / l), y); }; k.quad('metal', f(A, y0, 0.02), f(A, y0, 0.3), f(B, y1, 0.3), f(B, y1, 0.02), metal(WHITE, 0, 0)), k.quad('metal', f(A, y0, 0.3), f(A, y0, 0.02), f(B, y1, 0.02), f(B, y1, 0.3), metal(WHITE, 0, 0)); }
      }
    }
  });
}

/** A convex half outline (a, b) on side s of the seam as points in the order walls look out along: `n1` along its outer bow from
 *  one end on the seam to the other, `n2` back along the side that faces the other prong. Corners at the ends are kept. */
function bow(P: V2[], s: number, n1: number, n2: number): V2[] {
  const hi = P.reduce((m, p, i) => (p[0] > P[m][0] ? i : m), 0), lo = P.reduce((m, p, i) => (p[0] < P[m][0] ? i : m), 0), n = P.length;
  const walk = (from: number, to: number, d: number) => { const o: V2[] = []; for (let i = from; ; i = (i + d + n) % n) { o.push(P[i]); if (i === to) break; } return o; };
  const A = walk(hi, lo, 1), B = walk(hi, lo, -1), mean = (q: V2[]) => q.reduce((t, p) => t + p[1] * s, 0) / q.length, [outer, inner] = mean(A) > mean(B) ? [A, B] : [B, A];
  const even = (q: V2[], m: number) => { const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); return Array.from({ length: m }, (_, j) => { const t = (L[L.length - 1] * j) / m; let i = 0; while (i < q.length - 2 && L[i + 1] < t) i++; const f = (t - L[i]) / Math.max(1e-6, L[i + 1] - L[i]); return [q[i][0] + (q[i + 1][0] - q[i][0]) * f, q[i][1] + (q[i + 1][1] - q[i][1]) * f] as V2; }); };
  // (with b below 0 the walls look out going from the east end round to the west; on the other side the other way)
  return s < 0 ? [...even(outer, n1), ...even([...inner].reverse(), n2)] : [...even([...outer].reverse(), n1), ...even(inner, n2)];
}
export function crown(k: Kit) {
  // The prongs are the tower's own taper carried on to slim tips, not blocks set on it: each head is the mapped one drawn in to about
  // half its size, the glass stops two fifths short of the top and only the white lattice goes on, and the top is cut aslant (its
  // outer bow lower than the side on the seam), as the photographs from the lake and the river have it.
  const n = 10, m = 28, lat: Look = { col: rgb(210, 212, 210), aux: [0, 0, 0] }, foot = ring(TOP - 1e-3), hw = slot(TOP)[0], GL = 6;
  for (const s of [-1, 1]) {
    const lo = bow(foot.filter((p) => p.k !== 2 && p.b * s > hw - 0.01).map((p) => [p.a, p.b] as V2), s, m - 8, 8);
    const head = HEADS[s < 0 ? 0 : 1], ca = head.reduce((t, p) => t + p[0], 0) / head.length, cb = head.reduce((t, p) => t + p[1], 0) / head.length;
    const hi = bow(head.map(([a, b]) => [ca * 0.8 + (a - ca) * 0.5, cb * 0.72 + (b - cb) * 0.5] as V2), s, m - 8, 8);
    // (how much lower each point of the head is than the tip: the outer bow dips, the side on the seam does not)
    const dip = (i: number) => (i < m - 8 ? 9 * Math.sin((Math.PI * i) / (m - 8)) : 0);
    const L = Array.from({ length: n + 1 }, (_, j) => { const t = j / n, e = t * (0.78 + 0.22 * t); return lo.map((p, i) => W(p[0] + (hi[i][0] - p[0]) * e, p[1] + (hi[i][1] - p[1]) * e, TOP + (H - dip(i) - TOP) * t)); });
    for (let j = 0; j < n; j++) {
      const A = L[j], B = L[j + 1];
      if (j < GL) for (let i = 0; i < m; i++) { const q = (i + 1) % m; glass(k, A[i], A[q], B[q], B[i], rgb(188, 196, 200), 1.5, 3.5, 3, 0.11, 0.11); }
      // the lattice: diagonals both ways and a ring at each level; over the glass it stands alone, and finer
      const st = j < GL ? 2 : 1, w = j < GL ? 0.34 : 0.22;
      // (on the glass one diagonal a piece, leaning one way and the other in turn: a zigzag)
      for (let i = 0; i < m; i += st) { const e = (i + st) % m, z = j < GL && (i / st + j) % 2; if (!z) k.bar('metal', A[i], B[e], w, w, lat); if (j >= GL || z) k.bar('metal', A[e], B[i], w, w, lat); k.bar('metal', B[i], B[e], w, w, lat); }
      if (j < GL) for (let i = 0; i < m; i += 7) k.bar('face', A[i], B[i], 0.4, 0.4, { col: rgb(250, 250, 244), aux: [0.3, 2.2, 0] });
    }
    // where the glass stops: a deck inside the lattice; at the tip the light
    k.cap('metal', outward(L[GL].map((p) => [p[0], p[2]] as V2)), L[GL][m - 1][1], metal(rgb(150, 154, 156), 2, 2));
    const T = L[n], tip = T[m - 4];
    k.bar('lamp', tip, [tip[0], H + 3, tip[2]], 0.3, 0.3, { col: rgb(255, 250, 240) });
  }
  // the body's roof, and the lantern between the prongs: it narrows as they do, to 520 m
  k.cap('metal', outward(foot.map((p) => uv(p.a, p.b))), TOP, metal(rgb(150, 154, 156), 3, 3));
  const l0 = LANTERN.map(([a, b]) => uv(a, b * 0.6)), l1 = LANTERN.map(([a, b]) => uv(a * 0.55, b * 0.4)), area = (q: V2[]) => q.reduce((t, p, i) => t + p[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * p[1], 0), flip = area(l0) * area(outward(l0)) < 0;
  for (let i = 0; i < l0.length; i++) { const q = (i + 1) % l0.length, [a, b, c, d] = flip ? [l0[q], l0[i], l1[i], l1[q]] : [l0[i], l0[q], l1[q], l1[i]]; glass(k, [a[0], TOP, a[1]], [b[0], TOP, b[1]], [c[0], LAN, c[1]], [d[0], LAN, d[1]], BRIGHT, 1.5, 3.5, 3, 0.11, 0.11); }
  k.cap('metal', outward(l1), LAN, metal(WHITE, 2, 2));
}
