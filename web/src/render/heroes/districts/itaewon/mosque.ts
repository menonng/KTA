// The white mosque on the ridge of 우사단로: two minarets, lattice walls, a dome over the hall
// (docs/districts/itaewon.md 1-12). Plan from the map, proportions off the photographs. The Arabic lettering
// over the porch is left out: there is no Arabic among the letter shapes, and it is not to be got wrong.
import { Face, rgb, type Kit, type Look, type Mat, type V2, type V3 } from '../../kit';
import { foot, L, liner, sheet, skin } from './parts';

const WH = L(rgb(198, 199, 197)), WS = L(rgb(178, 180, 180)), GR = L(rgb(126, 119, 110), 0.95, 0.5), GD = L(rgb(104, 98, 92), 0.95, 0.5), TILE = L(rgb(92, 96, 110), 0.12, 0.12), HOLE = L(rgb(40, 42, 46));

/** Pointed arch as corners, from its left foot over the top. */
const arch = (u: number, w: number, y0: number, y1: number, n = 6): V2[] => {
  const r = w * 0.8, p: V2[] = [], q: V2[] = [], top = Math.acos((r - w / 2) / r), s = y1 - Math.sin(top) * r;
  for (let i = 0; i <= n; i++) { const a = (top * i) / n; p.push([u - w / 2 + r - r * Math.cos(a), s + r * Math.sin(a)]); if (i < n) q.unshift([u + w / 2 - r + r * Math.cos(a), s + r * Math.sin(a)]); }
  return [[u - w / 2, y0], ...p, ...q, [u + w / 2, y0]];
};

export function mosque(k: Kit) {
  const f = new Face(k, [6235.7, 2761.1], [6255.2, 2756.7]), W = f.len, F = (a: V2, b: V2) => new Face(k, f.xz(...a), f.xz(...b));
  const P = 4.2, D = -7.4, B = -41.4, T = P + 9.2;
  foot(k, ([[0, B], [0, 0.1], [W, 0.1], [W, -33], [11.5, B]] as V2[]).map((p) => f.xz(...p)), 1.5);

  // eight-sided shafts: half width and corner cut, from one height to the next
  const oct = (c: V2, w: number, q: number, y: number): V3[] => ([[-w, w - q], [-w + q, w], [w - q, w], [w, w - q], [w, -w + q], [w - q, -w], [-w + q, -w], [-w, -w + q]] as V2[]).map(([a, b]) => f.at(c[0] + a, y, c[1] + b));
  const shaft = (c: V2, m: Mat, l: Look, a: [number, number, number], b: [number, number, number]) => {
    const p = oct(c, ...a), q = oct(c, ...b);
    p.forEach((_, i) => { const j = (i + 1) % 8; k.quad(m, p[i], p[j], q[j], q[i], l); });
  };
  const lid = (c: V2, w: number, q: number, y: number, l: Look, down = false) => k.cap('stone', oct(c, w, q, y).map((p) => [p[0], p[2]] as V2), y, l, down);
  const spike = (c: V2, y: number, h: number) => {
    const o = f.xz(...c), M = L(rgb(150, 142, 118));
    k.tube('metal', o[0], o[1], 0.035, y, y + h, M, 6);
    k.detail(() => { const n = 10, p = (i: number, r: number): V3 => { const a = -0.9 + (i / n) * 4.94; return f.at(c[0] + Math.cos(a) * r, y + h + 0.2 + Math.sin(a) * r, c[1]); }; for (let i = 0; i < n; i++) k.bar('metal', p(i, 0.2), p(i + 1, 0.2), 0.05, 0.05, M); });
  };
  for (const u of [1.65, W - 1.65]) {
    const c: V2 = [u, D - 1.5];
    shaft(c, 'stone', GR, [1.65, 0.62, 0], [1.36, 0.55, 17.4]);
    k.detail(() => {
      for (let y = 0.7; y < 17; y += 0.62) { const w = 1.65 - (0.29 * y) / 17.4; shaft(c, 'stone', GD, [w + 0.012, 0.62, y], [w + 0.012, 0.62, y + 0.035]); }
      // slits with round heads
      for (const y of [6.6, 13.2]) for (const s of [new Face(k, f.xz(u - 1.6, D), f.xz(u + 1.6, D)), F([u - 1.6, D - 3], [u - 1.6, D]), F([u + 1.6, D], [u + 1.6, D - 3])]) {
        const m = s.len / 2, d = -0.05 - y * 0.017 + (s.len < 3.1 ? 0.02 : 0);
        s.plate('stone', arch(m, 0.62, y - 0.1, y + 1.5), d - 0.1, d + 0.1, GD, GD), s.plate('stone', arch(m, 0.36, y, y + 1.36), d, d + 0.12, HOLE, HOLE);
      }
    });
    // balcony, white shaft, lantern
    shaft(c, 'stone', WS, [1.36, 0.55, 17.2], [2.1, 0.86, 18.3]), shaft(c, 'stone', WH, [2.1, 0.86, 18.3], [2.1, 0.86, 19.4]), lid(c, 2.1, 0.86, 19.4, WS);
    shaft(c, 'stone', WH, [1.05, 0.44, 19.3], [0.95, 0.4, 26.6]);
    shaft(c, 'stone', WS, [0.95, 0.4, 26.5], [1.5, 0.62, 27.5]), shaft(c, 'stone', WH, [1.5, 0.62, 27.5], [1.5, 0.62, 28.5]), lid(c, 1.5, 0.62, 28.5, WS);
    shaft(c, 'lamp', { col: rgb(150, 148, 138) }, [0.7, 0.28, 28.5], [0.7, 0.28, 30]);
    for (const p of oct(c, 1.34, 0.55, 0)) k.box('stone', p[0], 28.4, p[2], 0.17, 1.7, 0.17, 0, WH, true);
    shaft(c, 'metal', L(rgb(62, 60, 60)), [1.72, 0.71, 30.05], [0.05, 0.02, 31.2]), lid(c, 1.72, 0.71, 30.05, WS, true);
    spike(c, 31.1, 0.8);
    k.detail(() => {
      for (const [w, q, y, h] of [[2.1, 0.86, 18.4, 0.9], [1.5, 0.62, 27.6, 0.8]]) { const p = oct(c, w, q, y); p.forEach((a, i) => { const s = new Face(k, [a[0], a[2]], [p[(i + 1) % 8][0], p[(i + 1) % 8][2]]), m = s.len / 2; for (const [x, z] of [[0, 0.2], [0.17, 0], [-0.17, 0], [0, -0.2]]) s.plate('stone', Array.from({ length: 6 }, (_, j) => [m + x + Math.cos(j * 1.047) * 0.12, y + h / 2 + z + Math.sin(j * 1.047) * 0.12] as V2), 0.005, 0.01, HOLE, HOLE); }); }
      for (const [y0, y1, w] of [[4.4, 13.5, 1.66], [19.5, 26, 1.07]]) for (const s of [F([u - w, D - 1.5 + w], [u + w, D - 1.5 + w]), F([u - w, D - 1.5 - w], [u - w, D - 1.5 + w]), F([u + w, D - 1.5 + w], [u + w, D - 1.5 - w])]) s.wash(0.45, s.len - 0.45, y0, y1, 0.02, w > 1.5 ? rgb(78, 58, 38) : rgb(74, 78, 82));
    });
  }

  // a wall of small arches below and a lattice of four-leaved holes above
  const lattice = (s: Face, u0: number, u1: number) => {
    const n = Math.max(1, Math.round((u1 - u0) / 0.92)), a = (u1 - u0) / n, y0 = P + 3.1, y1 = P + 7.7;
    sheet(k, s, 'stone', [[u0, 0], [u1, 0], [u1, y0], [u0, y0]], Array.from({ length: n }, (_, i) => arch(u0 + (i + 0.5) * a, a * 0.66, P + 0.2, P + 2.6, 4)), WH, { deep: 0.4, inner: WS });
    s.rect('glass', u0, u1, P, P + 2.8, -0.4, { col: rgb(58, 46, 42), aux: [0.02, 0.02, -1] });
    s.rect('stone', u0, u1, y0, y1, -0.1, WS), s.box('stone', u0, u1, y1, T, -0.3, 0.12, WH, true), s.rect('stone', u0, u1, y0 - 0.02, y0 + 0.02, 0, WH);
    const p = 0.7, nu = Math.max(2, Math.round((u1 - u0) / p)), du = (u1 - u0) / nu, nv = 7, dv = (y1 - y0) / nv;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) for (const h of [0, 0.5]) {
      const u = u0 + (i + 0.5 + h) * du, y = y0 + (j + 0.5 + h) * dv;
      if (u > u1 - 0.1 || y > y1 - 0.1) continue;
      k.quad('stone', s.at(u, y - 0.17, -0.09), s.at(u + 0.17, y, -0.09), s.at(u, y + 0.17, -0.09), s.at(u - 0.17, y, -0.09), HOLE);
    }
    k.detail(() => {
      const h = y1 - y0, e = (h / dv) * du;
      for (let i = -nv; i <= nu; i++) for (const g of [1, -1]) {
        // each slanting rib, cut at the panel's edges
        const x0 = g > 0 ? u0 + i * du : u0 + i * du + e, at = (t: number) => x0 + g * t * e, lo = Math.max(0, Math.min(...[u0, u1].map((v) => (v - x0) / (g * e)))), hi = Math.min(1, Math.max(...[u0, u1].map((v) => (v - x0) / (g * e))));
        if (hi - lo < 0.02) continue;
        k.bar('stone', s.at(at(lo), y0 + lo * h, -0.06), s.at(at(hi), y0 + hi * h, -0.06), 0.13, 0.12, WH);
      }
      for (let u = u0 + 0.2; u < u1; u += 0.42) s.box('stone', u, u + 0.2, T - 0.3, T + 0.06, 0.1, 0.18, WS, true);
      s.wash(u0, u1, P + 0.2, P + 7.5, 0.05, rgb(62, 46, 30));
    });
  };
  const fr = F([0, D], [W, D]);
  lattice(fr, 3.1, 6.5), lattice(fr, W - 6.5, W - 3.1);
  for (const [a, b] of [[[0.3, B], [0.3, D - 2.8]], [[W - 0.3, D - 2.8], [W - 0.3, -33]]] as [V2, V2][]) {
    const s = F(a, b), n = 4, w = s.len / n;
    for (let i = 0; i < n; i++) lattice(s, i * w + 0.35, (i + 1) * w - 0.35);
    for (let i = 0; i <= n; i++) s.box('stone', i * w - 0.35, i * w + 0.35, 0, T + 0.1, -0.4, 0.2, WH, true);
  }
  const bk = F([W - 0.3, -33], [11.5, B]), bk2 = F([11.5, B], [0.3, B]);
  for (const s of [bk, bk2]) s.rect('stone', 0, s.len, 0, T, 0, WH), s.box('stone', 0, s.len, P + 7.7, T, -0.2, 0.12, WH, true);
  k.cap('conc', ([[0.3, B], [0.3, D - 1], [W - 0.3, D - 1], [W - 0.3, -33], [11.5, B]] as V2[]).map((p) => f.xz(...p)), T - 0.6, L(rgb(158, 158, 152), 1.2, 1.2));
  for (const c of [[0.5, B + 0.4], [0.5, -23.5], [W - 0.5, -32.6], [W - 0.5, -21]] as V2[]) {
    shaft(c, 'stone', WH, [0.5, 0.2, T - 0.5], [0.5, 0.2, T + 1.9]), shaft(c, 'stone', WS, [0.68, 0.28, T + 1.9], [0.68, 0.28, T + 2.2]), shaft(c, 'stone', WH, [0.5, 0.2, T + 2.2], [0.04, 0.02, T + 3.3]), lid(c, 0.68, 0.28, T + 2.2, WS);
    spike(c, T + 3.2, 0.3);
  }

  // the porch: three arches in blue tile between granite, barred windows over them, a rounded crest
  const c0 = 6.5, c1 = W - 6.5, m = W / 2, g = F([0, D + 0.7], [W, D + 0.7]), top = P + 10.6, bay = (c1 - c0 - 1.3) / 3, mid = [m - bay, m, m + bay];
  for (const [a, b] of [[c0, c0 + 0.65], [c1 - 0.65, c1]]) g.box('stone', a, b, 0, top, -1.4, 0.15, GR, true);
  g.box('stone', c0, c1, P + 8.6, top, -2, 0.12, GR, true);
  g.plate('stone', [[c0 + 0.4, top], ...Array.from({ length: 15 }, (_, i) => [m - Math.cos((i / 14) * 3.1416) * (m - c0 - 0.4), top + Math.sin((i / 14) * 3.1416) * 1.35] as V2)], -0.5, -0.1, L(rgb(112, 116, 118)), L(rgb(112, 116, 118)));
  const holes = mid.map((u) => arch(u, bay - 0.42, P + 3.3, P + 5.35));
  g.rect('stone', c0 + 0.65, c1 - 0.65, P + 5.6, P + 8.6, -0.32, TILE);
  for (const h of holes) liner(k, g, 'stone', h, 0.02, -2.4, WS);
  sheet(k, g, 'stone', [[c0 + 0.65, P + 3.3], [c1 - 0.65, P + 3.3], [c1 - 0.65, P + 5.7], [c0 + 0.65, P + 5.7]], holes, TILE, { d: 0 });
  for (const h of holes) k.detail(() => { for (let i = 1; i + 2 < h.length; i++) k.bar('stone', g.at(...h[i], 0.03), g.at(...h[i + 1], 0.03), 0.16, 0.14, WH); });
  for (let i = 0; i < 4; i++) {
    const q = g.xz(m + (i - 1.5) * bay, -0.25);
    k.tube('stone', q[0], q[1], 0.2, P, P + 3, L(rgb(84, 92, 112), 0.1, 0.1), 12), k.tube('stone', q[0], q[1], 0.3, P + 2.95, P + 3.32, WH, 12), k.tube('stone', q[0], q[1], 0.28, P, P + 0.2, GD, 12);
  }
  g.box('stone', c0 + 0.65, c1 - 0.65, P + 5.66, P + 5.86, -0.3, 0.06, WH, true);
  for (const u of mid) {
    g.glass(u - 0.72, u + 0.72, P + 6.4, P + 8, -0.28, { nu: 2, nv: 1, col: rgb(50, 54, 60), line: 0.05, use: 0 });
    k.detail(() => { for (let i = 0; i <= 8; i++) g.box('metal', u - 0.72 + i * 0.18 - 0.012, u - 0.72 + i * 0.18 + 0.012, P + 6.35, P + 8.05, -0.27, -0.24, L(rgb(30, 32, 34))); g.frame({ u0: u - 0.75, u1: u + 0.75, y0: P + 6.37, y1: P + 8.03 }, -0.3, 0.09, 0.12, GD); });
  }
  // inside the porch: warm stone, three wooden doors under fanlights
  const inn = (col: [number, number, number], deep: number) => ({ col, aux: [0.02, deep, 1.25] as V3 });
  k.quad('inn', g.at(c0 + 0.6, P, -4), g.at(c1 - 0.6, P, -4), g.at(c1 - 0.6, P + 5.6, -4), g.at(c0 + 0.6, P + 5.6, -4), inn(rgb(176, 136, 84), 2.5));
  for (const [u, s] of [[c0 + 0.65, 1], [c1 - 0.65, -1]]) { const q: [V3, V3, V3, V3] = [g.at(u, P, s > 0 ? 0 : -4), g.at(u, P, s > 0 ? -4 : 0), g.at(u, P + 5.6, s > 0 ? -4 : 0), g.at(u, P + 5.6, s > 0 ? 0 : -4)]; k.quad('inn', ...q, inn(rgb(166, 128, 80), 1.5)); }
  k.quad('inn', g.at(c0, P + 5.6, -4), g.at(c1, P + 5.6, -4), g.at(c1, P + 5.6, -0.3), g.at(c0, P + 5.6, -0.3), inn(rgb(190, 170, 130), 2));
  k.quad('stone', g.at(c0, P + 0.02, 0.2), g.at(c1, P + 0.02, 0.2), g.at(c1, P + 0.02, -4), g.at(c0, P + 0.02, -4), L(rgb(140, 134, 124), 0.6, 0.6));
  for (const u of mid) {
    g.plate('inn', arch(u, 1.7, P, P + 3.2, 5), -4, -3.95, inn(rgb(196, 178, 140), 2), inn(rgb(120, 90, 56), 2));
    for (const s of [-1, 1]) g.box('inn', u + s * 0.36 - 0.34, u + s * 0.36 + 0.34, P, P + 2.1, -3.95, -3.88, inn(rgb(112, 66, 38), 2));
  }

  // the podium: small arches at the pavement, the wide stair beside them
  const s0 = 7.2, st = L(rgb(116, 108, 98), 1.6, 0.6), pw = F([0, 0], [s0, 0]);
  const ar = Array.from({ length: 4 }, (_, i) => arch(1.05 + i * 1.72, 1.36, 0.15, 3.05));
  sheet(k, pw, 'stone', [[0, 0], [s0, 0], [s0, P], [0, P]], ar, WH, { deep: 1.4, inner: WS });
  pw.rect('glass', 0.1, s0 - 0.1, 0, 3.4, -1.4, { col: rgb(54, 60, 62), aux: [0.02, 0.02, 2] });
  pw.box('stone', 0, s0, 3.45, 3.6, -0.1, 0.08, WS, true), pw.box('stone', 0, s0, P - 0.15, P + 0.75, -0.25, 0.06, WH, true);
  F([0, D - 1], [0, 0]).rect('stone', 0, -D + 1, 0, P + 0.7, 0, WH);
  k.quad('stone', f.at(0, P, 0), f.at(s0, P, 0), f.at(s0, P, D), f.at(0, P, D), L(rgb(150, 144, 134), 0.6, 0.6));
  const N = 25;
  for (let i = 0; i < N; i++) f.box('stone', s0, W, i ? (P * i) / N - 0.02 : 0, (P * (i + 1)) / N, -8, (D * i) / N, st);
  k.quad('stone', f.at(s0, P, D + 0.3), f.at(W, P, D + 0.3), f.at(W, P, D - 1), f.at(s0, P, D - 1), L(rgb(150, 144, 134), 0.6, 0.6));
  for (const u of [s0, W - 0.3]) {
    const pl = (d: number, y: number): V3 => f.at(u, y, d), pr = (d: number, y: number): V3 => f.at(u + 0.3, y, d), z = [[0.1, 0], [0.1, 1], [D, P + 1], [D, 0]] as V2[], BL = L(rgb(112, 140, 156));
    k.quad('stone', pl(z[3][0], 0), pl(z[0][0], 0), pl(z[1][0], 1), pl(z[2][0], P + 1), WH), k.quad('stone', pr(z[0][0], 0), pr(z[3][0], 0), pr(z[2][0], P + 1), pr(z[1][0], 1), WH);
    k.quad('stone', pl(0.1, 0), pr(0.1, 0), pr(0.1, 1), pl(0.1, 1), WH), k.quad('metal', pl(0.1, 1), pr(0.1, 1), pr(D, P + 1), pl(D, P + 1), BL);
    k.detail(() => k.bar('metal', f.at(u + 0.15, 1.06, 0.12), f.at(u + 0.15, P + 1.06, D), 0.42, 0.1, BL));
  }
  k.detail(() => pw.wash(0, s0, 0.2, 3.4, 0.03, rgb(24, 24, 22)));

  // the dome on its low drum, a little fuller than half a ball, drawn up to a point
  const o = f.xz(m, -26), ring = (r: number, y: number): V3[] => Array.from({ length: 28 }, (_, j) => [o[0] + Math.sin((j / 28) * 6.2832) * r, y, o[1] + Math.cos((j / 28) * 6.2832) * r]);
  skin(k, 'stone', [ring(4.9, T - 0.6), ring(4.9, T + 1.5)], WS, { closed: true }), skin(k, 'stone', [ring(5.1, T + 1.5), ring(5.1, T + 1.75)], WH, { closed: true });
  const pr: [number, number][] = [[4.7, 1.7], [5.3, 2.9], [5.55, 4.2], [5.4, 5.6], [4.85, 7], [3.9, 8.3], [2.7, 9.3], [1.4, 10.1], [0.45, 10.8], [0.05, 11.6]];
  skin(k, 'stone', pr.map(([r, y]) => ring(r, T + y)), L(rgb(200, 200, 196), 3, 3), { closed: true });
  spike([m, -26], T + 11.4, 1.1);
}
