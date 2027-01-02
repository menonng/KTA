// 라떼월드타워 (잠실, 555 m, 123 storeys), after the user's own photographs from the river (2027-01-02) and six more:
// a square with round corners, widest a little above its foot, that narrows in one long curve to a third of that; pale silvery
// glass under fine white upright fins; rows of dark panels where the plant floors are; a bright seam up the middle of two
// opposite sides that widens to the top, where the two halves stand on as a pair of flat-topped prongs of white lattice with
// the lantern low between them; at the foot a skin of quilted metal under a bright sloping band, washed blue after dark.
// Measures: the outline of the map (72 m across), 555 m and 123 storeys as published; the curve, the heights of the dark rows,
// the seam and the prongs taken off the photographs (docs/districts/jamsil.md).
import { Face, rgb, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';

const C: V2 = [15635.5, 4948.3], E: V2 = [0.909, -0.416], N: V2 = [0.416, 0.909];
/** u along the sides with the seams, v out of them. */
const W = (u: number, v: number, y: number): V3 => [C[0] + E[0] * u + N[0] * v, y, C[1] + E[1] * u + N[1] * v];
const H = 555, TOP = 500, FH = 4.22, POD = 40, LOBBY = 14;
/** Half the width at a height: 35 at the foot, 36 at 67 m, 14.6 where the prongs begin, 11 at their tops. */
export const half = (y: number) => { const t = y / H; return t < 0.12 ? 36 - ((0.12 - t) / 0.12) ** 2 : 36 - 25 * ((t - 0.12) / 0.88) ** 1.3; };
const seam = (y: number) => 4 + 5 * Math.min(1, y / TOP) ** 2;
const GLASS = rgb(160, 176, 188), WHITE = rgb(198, 200, 198), DARK = rgb(84, 94, 102), BRIGHT = rgb(204, 210, 212), QUILT = rgb(150, 154, 158);
/** Rows of dark panels (plant and refuge floors): from, to. */
const ROWS: V2[] = [[204, 213], [322, 331], [404, 412], [456, 464]];

type Pt = { u: number; v: number; k: 0 | 1 | 2 };
const P = 5.5, sq = (r: number, t: number): V2 => { const c = Math.cos(t), s = Math.sin(t), q = r / (Math.abs(c) ** P + Math.abs(s) ** P) ** (1 / P); return [q * c, q * s]; };
/** The outline at a height, so that walls built along it look out: the two flanks with their corners, each followed by a seam's
 *  side, back and side (k: what the piece from this point on is: 0 the wall, 1 a seam's side, 2 its back). */
function ring(y: number): Pt[] {
  const r = half(y), w = seam(y) / 2, d = 2.4, dl = Math.atan(w / r), out: Pt[] = [], n = 16;
  for (const sg of [1, -1]) {
    for (let i = 0; i <= n; i++) { const [u, v] = sq(r, (sg > 0 ? Math.PI / 2 - dl : -Math.PI / 2 - dl) - ((Math.PI - 2 * dl) * i) / n); out.push({ u, v, k: i < n ? 0 : 1 }); }
    out.push({ u: sg * w, v: -sg * (r - d), k: 2 }, { u: -sg * w, v: -sg * (r - d), k: 1 });
  }
  return out;
}
/** Glass in panes pw by ph, its upright lines lu wide and its level ones lv. */
const glass = (k: Kit, a: V3, b: V3, c: V3, d: V3, col: RGB, pw: number, ph: number, use: number, lu = 0.06, lv = lu) => {
  const nu = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / pw)), nv = Math.max(1, Math.round(Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / ph));
  k.quad('glass', a, b, c, d, { col, aux: [lu / pw, lv / ph, use] }, [[0, 0], [nu, 0], [nu, nv], [0, nv]]);
};
const metal = (c: RGB, a = 1.5, b = 0.42): Look => ({ col: c, aux: [a, b, 0] });

export function tower(k: Kit) {
  // heights where the wall is cut: the podium's head, the dark rows, a cut every six storeys
  const ys = new Set<number>([POD, TOP]);
  for (const [a, b] of ROWS) ys.add(a), ys.add(b);
  for (let y = POD + FH * 6; y < TOP - 8; y += FH * 6) if (!ROWS.some(([a, b]) => y > a - 8 && y < b + 8)) ys.add(+y.toFixed(2));
  const cut = [...ys].sort((a, b) => a - b);
  for (let j = 0; j + 1 < cut.length; j++) {
    const y0 = cut[j], y1 = cut[j + 1], A = ring(y0), B = ring(y1), row = ROWS.some(([a]) => a === y0);
    for (let i = 0; i < A.length; i++) {
      const q = (i + 1) % A.length, a = W(A[i].u, A[i].v, y0), b = W(A[q].u, A[q].v, y0), c = W(B[q].u, B[q].v, y1), d = W(B[i].u, B[i].v, y1);
      if (A[i].k === 1) k.quad('metal', a, b, c, d, metal(WHITE, 0, FH));
      // the seam's back: bright glass in short lengths, lit all night
      else if (A[i].k === 2) glass(k, a, b, c, d, BRIGHT, 2, FH * 3, 3, 0.12, 0.3);
      // (the dark rows are not over the whole side: two panels in three, as the photographs have them)
      else if (row && i % 3 !== 1) glass(k, a, b, c, d, DARK, 0.75, FH, -1, 0.1, 0.03);
      // (each length of wall a shade of its own, so that from the river it is not one sheet)
      else glass(k, a, b, c, d, GLASS.map((v) => v * (0.9 + 0.16 * (((i * 7 + j * 13) % 5) / 4))) as RGB, 0.75, FH, 0, 0.1, 0.03);
    }
  }
  // a white ledge round the tower at every cut
  for (const y of cut.slice(1, -1)) { const R = ring(y); for (let i = 0; i < R.length; i++) { if (R[i].k) continue; const q = (i + 1) % R.length, g = (p: Pt, out: number, yy: number) => { const l = Math.hypot(p.u, p.v); return W(p.u * (1 + out / l), p.v * (1 + out / l), yy); }; k.quad('metal', g(R[i], 0.22, y - 0.35), g(R[q], 0.22, y - 0.35), g(R[q], 0.22, y + 0.35), g(R[i], 0.22, y + 0.35), metal(WHITE, 0, 0)); } }
  // ---- the foot: a skin of quilted metal standing a little proud, a band of tall glass at the pavement, the bright slope over it
  const skin = (y: number, out: number) => Array.from({ length: 44 }, (_, i) => { const [u, v] = sq(half(y) + out, -(i / 44) * Math.PI * 2); return W(u, v, y); });
  const L = [skin(0, 3.2), skin(LOBBY, 3.1), skin(POD - 7, 2.4), skin(POD, 0.05)];
  for (let i = 0; i < 44; i++) {
    const q = (i + 1) % 44, door = i % 11 === 5 || i % 11 === 6;
    // (the lobby: three storeys of clear glass in a grid of pale mullions, warm light behind it all night)
    glass(k, L[0][i], L[0][q], L[1][q], L[1][i], rgb(176, 158, 120), door ? 1.1 : 1.6, LOBBY / 3, 3, 0.1, 0.16);
    k.quad('metal', L[1][i], L[1][q], L[2][q], L[2][i], metal(QUILT, 2.4, 2.4));
    k.quad('metal', L[2][i], L[2][q], L[3][q], L[3][i], { col: rgb(214, 218, 220), aux: [2.4, 0, 0] });
    // the quilt's seams, both ways across each piece: dull by day, blue light after dark (a colour of our own)
    for (let m = 0; m < 3; m++) { const f = (R0: V3[], R1: V3[], t: number, e: number): V3 => { const q0 = R0[e], q1 = R1[e]; return [q0[0] + (q1[0] - q0[0]) * t, q0[1] + (q1[1] - q0[1]) * t, q0[2] + (q1[2] - q0[2]) * t]; }, l: Look = { col: rgb(52, 56, 150), aux: [0.12, 2.4, 0] }; k.bar('face', f(L[1], L[2], m / 3, i), f(L[1], L[2], (m + 1) / 3, q), 0.22, 0.12, l), k.bar('face', f(L[1], L[2], m / 3, q), f(L[1], L[2], (m + 1) / 3, i), 0.22, 0.12, l); }
  }
  // over the doors on the two flanks: a ring of canopy whose coffered underside is one sheet of light, the name on its edge
  for (const sd of [-1, 1]) {
    const r0 = half(5) + 3.2, at = (o: number, v: number, y: number) => W(sd * (r0 + o), v, y), lit: Look = { col: rgb(250, 244, 226), aux: [0.75, 2.2, 0] };
    k.quad('metal', at(0, -sd * 15, 6.9), at(8, -sd * 15, 7.2), at(8, sd * 15, 7.2), at(0, sd * 15, 6.9), metal(WHITE, 2, 2));
    k.quad('face', at(0, sd * 15, 6.3), at(8, sd * 15, 6.5), at(8, -sd * 15, 6.5), at(0, -sd * 15, 6.3), lit);
    k.quad('metal', at(8, -sd * 15, 6.5), at(8, sd * 15, 6.5), at(8, sd * 15, 7.2), at(8, -sd * 15, 7.2), metal(rgb(168, 170, 168), 0, 0));
    for (let c = -6; c <= 6; c++) k.bar('metal', at(0.1, c * 2.5, 6.28), at(7.9, c * 2.5, 6.48), 0.16, 0.1, metal(rgb(150, 152, 150), 0, 0));
    for (const o of [2.7, 5.3]) k.bar('metal', at(o, -15, 6.36), at(o, 15, 6.36), 0.16, 0.1, metal(rgb(150, 152, 150), 0, 0));
    for (const v of [-13.5, -4.5, 4.5, 13.5]) k.bar('metal', at(7.2, v, 0), at(7.2, v, 6.4), 0.45, 0.45, metal(WHITE, 0, 0));
    const a = at(8.02, sd * 15, 0), b = at(8.02, -sd * 15, 0), f = new Face(k, [a[0], a[2]], [b[0], b[2]]);
    f.letters('jamsil_tower', f.len / 2, 6.62, 0.42, { col: rgb(40, 42, 46), d: 0.02, t: 0.02, day: 0, night: 0 });
  }
  // the warm line of light up each edge of the seams
  for (let j = 0; j + 1 < cut.length; j++) for (const sv of [1, -1]) for (const su of [1, -1]) { const a = cut[j], b = cut[j + 1]; k.bar('face', W(su * seam(a) / 2, sv * (half(a) + 0.05), a), W(su * seam(b) / 2, sv * (half(b) + 0.05), b), 0.35, 0.35, { col: rgb(250, 236, 200), aux: [0.5, 2, 0] }); }
  k.detail(() => {
    // the white upright fins that give the glass its fine grain, one every 2.25 m, to where they can be told apart
    for (let j = 0; j + 1 < cut.length && cut[j] < 300; j++) {
      const y0 = cut[j], y1 = cut[j + 1], A = ring(y0), B = ring(y1);
      for (let i = 0; i < A.length; i++) {
        if (A[i].k) continue;
        const q = (i + 1) % A.length, n = Math.max(1, Math.round(Math.hypot(A[q].u - A[i].u, A[q].v - A[i].v) / 2.25));
        for (let m = 0; m < n; m++) { const t = m / n, f = (R: Pt[], y: number, out: number) => { const u = R[i].u + (R[q].u - R[i].u) * t, v = R[i].v + (R[q].v - R[i].v) * t, l = Math.hypot(u, v); return W(u * (1 + out / l), v * (1 + out / l), y); }; k.quad('metal', f(A, y0, 0.02), f(A, y0, 0.3), f(B, y1, 0.3), f(B, y1, 0.02), metal(WHITE, 0, 0)), k.quad('metal', f(A, y0, 0.3), f(A, y0, 0.02), f(B, y1, 0.02), f(B, y1, 0.3), metal(WHITE, 0, 0)); }
      }
    }
  });
}

/** One prong's outline at a height: the flank on side s, from the seam round to the seam; seen from the side it is drawn in to
 *  a narrow head, seen from the seam's side it keeps its width (the two photographs from the river; the close view from the air). */
const thin = (y: number) => 1 - 0.8 * Math.max(0, (y - TOP) / (H - TOP)) ** 1.25;
const prong = (s: number, y: number): V3[] => ring(y).filter((p) => p.k !== 2 && p.u * s > 0).filter((p, i, a) => i === 0 || Math.hypot(p.u - a[i - 1].u, p.v - a[i - 1].v) > 0.01).map((p) => W(p.u, p.v * thin(y), y));
export function crown(k: Kit) {
  const n = 8, lat: Look = { col: rgb(210, 212, 210), aux: [0, 0, 0] }, ys = Array.from({ length: n + 1 }, (_, j) => TOP + ((H - TOP) * j) / n);
  for (const s of [1, -1]) {
    const L = ys.map((y) => prong(s, y));
    for (let j = 0; j < n; j++) {
      const A = L[j], B = L[j + 1], m = Math.min(A.length, B.length);
      for (let i = 0; i + 1 < m; i++) glass(k, A[i], A[i + 1], B[i + 1], B[i], rgb(188, 196, 200), 1.5, 3.25, 3, 0.11, 0.11);
      // the side towards the other prong: the same lattice over clear dark glass
      glass(k, A[m - 1], A[0], B[0], B[m - 1], rgb(120, 134, 142), 1.5, 3.25, 3, 0.11, 0.11);
      for (let i = 0; i + 1 < m; i += 2) { const e = Math.min(m - 1, i + 2); k.bar('metal', A[i], B[e], 0.36, 0.36, lat), k.bar('metal', A[e], B[i], 0.36, 0.36, lat), k.bar('metal', B[i], B[e], 0.32, 0.32, lat); }
      k.bar('metal', A[m - 1], B[0], 0.36, 0.36, lat), k.bar('metal', A[0], B[m - 1], 0.36, 0.36, lat), k.bar('metal', B[m - 1], B[0], 0.36, 0.36, lat);
      for (const i of [0, m - 1]) k.bar('face', A[i], B[i], 0.45, 0.45, { col: rgb(250, 250, 244), aux: [0.3, 2.2, 0] });
    }
    // flat on top, a rim of white, the light
    const T = L[n], mid: V3 = [T.reduce((a, p) => a + p[0], 0) / T.length, H, T.reduce((a, p) => a + p[2], 0) / T.length];
    for (let i = 0; i < T.length; i++) k.tri('metal', T[i], T[(i + 1) % T.length], mid, lat), k.bar('metal', T[i], T[(i + 1) % T.length], 0.5, 0.7, lat);
    k.bar('lamp', mid, [mid[0], H + 2.5, mid[2]], 0.3, 0.3, { col: rgb(255, 250, 240) });
  }
  // the shoulder between the prongs and the lantern standing low in the gap
  const r = half(TOP), g = seam(TOP) / 2, box = (u: number, v: number, y0: number, y1: number, col: RGB, lit: number) => {
    const Q = [[-u, -v], [u, -v], [u, v], [-u, v]].map(([a, b]) => W(a, b, 0));
    for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 3) % 4]; glass(k, [a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]], col, 1.5, 3.25, lit, 0.11, 0.11); }
    k.cap('metal', Q.map((p) => [p[0], p[2]] as V2), y1, metal(WHITE, 2, 2));
  };
  k.cap('metal', ring(TOP).map((p) => { const q = W(p.u, p.v, 0); return [q[0], q[2]] as V2; }), TOP, metal(rgb(150, 154, 156), 3, 3));
  // (the bridge of glass where one looks out, low between the prongs; a second, smaller, over it)
  box(g, (r - 2.4) * thin(TOP + 16), TOP, TOP + 16, BRIGHT, 3), box(g, (r - 2.4) * thin(TOP + 30) * 0.7, TOP + 22, TOP + 28, BRIGHT, 3);
}
