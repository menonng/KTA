// 라떼월드타워 (잠실, 555 m, 123 storeys): a square with round corners that narrows all the way up in a slow curve, pale silvery
// glass in white lines, three belts of louvres, and a seam down the middle of two opposite sides (towards the old city and away
// from it) that opens at the top into two shells of white lattice with the lantern between them.
// Measures: the outline of the map (72 m across at the foot), 555 m and 123 storeys as published; the narrowing, the belts'
// heights, the width of the seams and the shape of the shells by eye from photographs (docs/districts/jamsil.md).
import { rgb, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';

const C: V2 = [15635.5, 4948.3], E: V2 = [0.909, -0.416], N: V2 = [0.416, 0.909];
/** u along the sides with the seams, v out of them. */
const W = (u: number, v: number, y: number): V3 => [C[0] + E[0] * u + N[0] * v, y, C[1] + E[1] * u + N[1] * v];
const TOP = 498, TIP = [555, 545], FH = 4.22;
/** Half the width at a height. */
export const half = (y: number) => 36 - 20.5 * Math.min(1, y / TOP) ** 1.25;
const seam = (y: number) => 2.2 + 5.2 * (y / TOP) ** 1.6;
const GLASS = rgb(178, 194, 202), WHITE = rgb(196, 199, 198), LOUVRE = rgb(128, 134, 138), DEEP = rgb(84, 108, 124);
const BELTS: V2[] = [[160, 173], [292, 305], [420, 433]];

type Pt = { u: number; v: number; k: 0 | 1 | 2 };
/** The outline at a height, so that walls built along it look out: the two flanks with their corners, each followed by a seam's
 *  side, back and side (k: what the piece from this point on is: 0 the wall, 1 a seam's side, 2 its back). */
function ring(y: number): Pt[] {
  const r = half(y), w = seam(y) / 2, d = Math.min(3.2, 1.2 + y / 260), p = 5.5, dl = Math.atan(w / r), out: Pt[] = [], n = 16;
  const at = (t: number): V2 => { const c = Math.cos(t), s = Math.sin(t), q = r / (Math.abs(c) ** p + Math.abs(s) ** p) ** (1 / p); return [q * c, q * s]; };
  for (const sg of [1, -1]) {
    for (let i = 0; i <= n; i++) { const t = (sg > 0 ? Math.PI / 2 - dl : -Math.PI / 2 - dl) - ((Math.PI - 2 * dl) * i) / n, [u, v] = at(t); out.push({ u, v, k: i < n ? 0 : 1 }); }
    out.push({ u: sg * w, v: -sg * (r - d), k: 2 }, { u: -sg * w, v: -sg * (r - d), k: 1 });
  }
  return out;
}
const glass = (k: Kit, a: V3, b: V3, c: V3, d: V3, col: RGB, pw: number, ph: number, use: number, lw = 0.06) => {
  const nu = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / pw)), nv = Math.max(1, Math.round(Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / ph));
  k.quad('glass', a, b, c, d, { col, aux: [lw / pw, lw / ph, use] }, [[0, 0], [nu, 0], [nu, nv], [0, nv]]);
};

export function tower(k: Kit) {
  // heights where the wall is cut: the lobby, the belts, a cut every six storeys
  const ys = new Set<number>([0, 13, TOP]);
  for (const [a, b] of BELTS) ys.add(a), ys.add(b);
  for (let y = 13 + FH * 6; y < TOP - 8; y += FH * 6) if (!BELTS.some(([a, b]) => y > a - 6 && y < b + 6)) ys.add(+y.toFixed(2));
  const cut = [...ys].sort((a, b) => a - b), metal = (c: RGB, a = 1.5, b = 0.42): Look => ({ col: c, aux: [a, b, 0] });
  for (let j = 0; j + 1 < cut.length; j++) {
    const y0 = cut[j], y1 = cut[j + 1], A = ring(y0), B = ring(y1), belt = BELTS.some(([a]) => a === y0), lobby = y0 === 0;
    for (let i = 0; i < A.length; i++) {
      const q = (i + 1) % A.length, a = W(A[i].u, A[i].v, y0), b = W(A[q].u, A[q].v, y0), c = W(B[q].u, B[q].v, y1), d = W(B[i].u, B[i].v, y1);
      if (A[i].k === 1) k.quad('metal', a, b, c, d, metal(WHITE, 0, FH));
      else if (A[i].k === 2) glass(k, a, b, c, d, DEEP, 1.4, FH, 3, 0.09);
      else if (belt) k.quad('metal', a, b, c, d, metal(LOUVRE, 1.5, 0.45));
      else if (lobby) glass(k, a, b, c, d, rgb(112, 140, 150), 3, 6.5, 2, 0.1);
      else glass(k, a, b, c, d, GLASS, 1.5, FH, 0, 0.085);
    }
  }
  k.cap('metal', ring(TOP).map((p) => { const q = W(p.u, p.v, 0); return [q[0], q[2]] as V2; }), TOP, metal(rgb(120, 124, 126), 3, 3));
  // a white ledge under and over each belt, the stone foot, canopies over the doors on the flanks
  for (const y of [0.0, 13, ...BELTS.flat()]) {
    const R = ring(y), o = y === 0 ? 0.25 : 0.55, h = y === 0 ? 0.9 : 0.5;
    for (let i = 0; i < R.length; i++) {
      if (R[i].k) continue;
      const q = (i + 1) % R.length, g = (p: Pt, out: number, yy: number) => { const l = Math.hypot(p.u, p.v); return W(p.u * (1 + out / l), p.v * (1 + out / l), yy); };
      const yb = y === 0 ? 0 : y - h / 2, l = metal(y === 0 ? rgb(118, 116, 112) : WHITE, 3, 0);
      k.quad(y === 0 ? 'stone' : 'metal', g(R[i], o, yb), g(R[q], o, yb), g(R[q], o, yb + h), g(R[i], o, yb + h), l), k.quad(y === 0 ? 'stone' : 'metal', g(R[i], o, yb + h), g(R[q], o, yb + h), g(R[q], 0, yb + h), g(R[i], 0, yb + h), l);
      if (y) k.quad('metal', g(R[q], o, yb), g(R[i], o, yb), g(R[i], 0, yb), g(R[q], 0, yb), l);
    }
  }
  for (const s of [-1, 1]) { const r = half(5); k.quad('metal', W(s * r, -s * 12, 5.6), W(s * (r + 7), -s * 12, 6), W(s * (r + 7), s * 12, 6), W(s * r, s * 12, 5.6), metal(WHITE, 2, 2)), k.quad('metal', W(s * r, s * 12, 5.3), W(s * (r + 7), s * 12, 5.7), W(s * (r + 7), -s * 12, 5.7), W(s * r, -s * 12, 5.3), metal(rgb(150, 152, 150), 2, 2)); for (const v of [-11, 11]) k.bar('metal', W(s * (r + 6.4), v, 0), W(s * (r + 6.4), v, 5.7), 0.5, 0.5, metal(WHITE, 0, 0)); }
  k.detail(() => {
    // fine white fins up the glass on every third line of panes, lamps in the seams
    for (let j = 1; j + 1 < cut.length; j++) {
      const y0 = cut[j], y1 = cut[j + 1]; if (BELTS.some(([a]) => a === y0)) continue;
      const A = ring(y0), B = ring(y1);
      for (let i = 0; i < A.length; i++) {
        if (A[i].k) continue;
        const q = (i + 1) % A.length, n = Math.max(1, Math.round(Math.hypot(A[q].u - A[i].u, A[q].v - A[i].v) / 4.5));
        for (let m = 0; m < n; m++) { const t = m / n, f = (R: Pt[], y: number, out: number) => { const u = R[i].u + (R[q].u - R[i].u) * t, v = R[i].v + (R[q].v - R[i].v) * t, l = Math.hypot(u, v); return W(u * (1 + out / l), v * (1 + out / l), y); }; k.quad('metal', f(A, y0, 0.02), f(A, y0, 0.32), f(B, y1, 0.32), f(B, y1, 0.02), metal(WHITE, 0, 0)), k.quad('metal', f(A, y0, 0.32), f(A, y0, 0.02), f(B, y1, 0.02), f(B, y1, 0.32), metal(WHITE, 0, 0)); }
      }
    }
  });
}

/** One shell's outline at the tower's top: side s, lofted towards its tip by t. */
function shell(s: number, t: number): V3[] {
  const R = ring(TOP), tip = TIP[s > 0 ? 0 : 1], y = TOP + (tip - TOP) * t, m = 0.95 * t ** 1.55, pts = R.filter((p) => !p.k || p.k === 1).filter((p) => p.u * s > 0);
  return pts.map((p) => W(p.u + (s * 6.5 - p.u) * m, p.v * (1 - m), y));
}
export function crown(k: Kit) {
  const n = 8, lat: Look = { col: rgb(206, 208, 206), aux: [0, 0, 0] };
  for (const s of [1, -1]) {
    const L = Array.from({ length: n + 1 }, (_, j) => shell(s, j / n));
    for (let j = 0; j < n; j++) {
      const A = L[j], B = L[j + 1], m = A.length;
      for (let i = 0; i + 1 < m; i++) glass(k, A[i], A[i + 1], B[i + 1], B[i], rgb(176, 194, 204), 1.6, 3.6, 3, 0.1);
      // the side towards the other shell: open, a sheet of darker glass set back a little
      glass(k, A[m - 1], A[0], B[0], B[m - 1], DEEP, 2.2, 3.6, 3, 0.12);
      // the lattice over it: diagonals both ways on every other piece, a ring at each level
      for (let i = 0; i + 1 < m; i += 2) { const e = Math.min(m - 1, i + 2); k.bar('metal', A[i], B[e], 0.42, 0.42, lat), k.bar('metal', A[e], B[i], 0.42, 0.42, lat); }
      for (let i = 0; i + 1 < m; i += 2) k.bar('metal', B[i], B[Math.min(m - 1, i + 2)], 0.36, 0.36, lat);
      k.bar('metal', B[m - 1], B[0], 0.4, 0.4, lat);
    }
    const T = L[n], mid: V3 = [T.reduce((a, p) => a + p[0], 0) / T.length, T[0][1], T.reduce((a, p) => a + p[2], 0) / T.length];
    for (let i = 0; i < T.length; i++) k.tri('metal', T[i], T[(i + 1) % T.length], [mid[0], mid[1] + 1.2, mid[2]], lat);
    // the light at each tip, the rim of light down the shell's inner edges
    k.bar('lamp', [mid[0], mid[1] + 1.2, mid[2]], [mid[0], mid[1] + 4, mid[2]], 0.3, 0.3, { col: rgb(255, 250, 240) });
    for (let j = 0; j < n; j++) for (const i of [0, L[j].length - 1]) k.bar('face', L[j][i], L[j + 1][i], 0.5, 0.5, { col: rgb(250, 250, 246), aux: [0.25, 2.2, 0] });
  }
  // the lantern between the shells: a glass room two levels high, the bridge over it
  const r = half(TOP) - 5, g = seam(TOP) / 2 + 1.5;
  const P = [[-g, -r], [g, -r], [g, r], [-g, r]].map(([u, v]) => W(u, v, 0));
  k.block('metal', P.map((p) => [p[0], p[2]] as V2).reverse(), TOP, TOP + 1, { col: rgb(150, 154, 156), aux: [2, 0, 0] });
  for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 3) % 4]; glass(k, [a[0], TOP + 1, a[2]], [b[0], TOP + 1, b[2]], [b[0], TOP + 15, b[2]], [a[0], TOP + 15, a[2]], rgb(120, 146, 160), 2, 7, 3, 0.1); }
  k.cap('metal', P.map((p) => [p[0], p[2]] as V2), TOP + 15, { col: rgb(196, 199, 198), aux: [2, 2, 0] });
}
