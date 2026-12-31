// 은평: the public library on the hill of 불광공원, terraces of bare concrete facing the evening sun.
import { Face, rgb, shade, type Hole, type Kit, type V2 } from '../../kit';
import { DARK, L, rail, row, windows } from './parts';

/**
 * Three terraces of framed concrete bays to either side of a leaning glass hall, two towers over them, five posts before the court.
 * Plan from the map; the steps, bays and heights are measured against the map's length and height in a frontal picture from the air.
 * The hill it is built into is not in the outline: the terraces stand on the level, the back is plain.
 */
export function library(k: Kit) {
  const con = rgb(150, 149, 144), C = L(con, 2.4, 1.2), CI = L(shade(con, 0.62)), pn = rgb(48, 60, 64), W = 43.1;
  const o: V2 = [215.85, -6834.7], ux: V2 = [0.38, 0.925], tx: V2 = [0.929, -0.371], P = (u: number, t: number): V2 => [o[0] + ux[0] * u + tx[0] * t, o[1] + ux[1] * u + tx[1] * t];
  /** A wall facing the front at depth t. */
  const F = (u0: number, u1: number, t: number) => new Face(k, P(u0, t), P(u1, t));
  const back: V2[] = [[280.3, -6814.2], [275.75, -6826.3], [268.7, -6823.4], [268.65, -6826.75], [268.1, -6830.6], [266.8, -6834], [264.5, -6837.4], [262.2, -6839.7], [268.4, -6842], [263.6, -6853.75]];
  const H = [6.0, 11.4, 16.6], T = [0, 10.4, 20.6], roof = L(rgb(116, 114, 108), 1.2, 1.2), HT = 23.3;
  // ---- four framed bays in a row: a slab hung before the wall, an opening at its head, windows at its foot
  const bays = (u0: number, t: number, y0: number, y1: number) => {
    const n = 4, s = 13.1 / n, top = y1 + 1.5, f = F(u0, u0 + 13.1, t), b = F(u0, u0 + 13.1, t + 1.5);
    for (let i = 0; i < n; i++) {
      const a = i * s + 0.12, c = a + s - 0.75, hole: Hole = { u0: a + 0.35, u1: c - 0.35, y0: top - 1.95, y1: top - 0.45 };
      f.wall('conc', a, c, y0 + 2.3, top, [hole], C), f.reveal('conc', hole, 0.4, CI);
      // inner side of the head frame, seen from the terrace behind
      const r = new Face(k, f.xz(c, -0.4), f.xz(a, -0.4)), w = c - a;
      r.wall('conc', 0, w, y1 - 0.4, top, [{ u0: 0.35, u1: w - 0.35, y0: hole.y0, y1: hole.y1 }], C);
      for (const [p, q] of [[a, a + 0.35], [c - 0.35, c]] as const) f.box('conc', p, q, top - 0.45, top, -1.5, -0.4, C, true);
      const l = new Face(k, f.xz(a, -1.5), f.xz(a, 0)), m = new Face(k, f.xz(c, 0), f.xz(c, -1.5));
      for (const x of [l, m]) x.rect('conc', 0, 1.5, y0 + 2.3, y1 + 0.2, 0, C);
      k.quad('conc', f.at(a, y0 + 2.3, -1.5), f.at(c, y0 + 2.3, -1.5), f.at(c, y0 + 2.3, 0), f.at(a, y0 + 2.3, 0), CI);
      b.rect('conc', c, c + 0.75, y0, y1, 0.02, L(shade(con, 0.45)));
      b.box('conc', c + 0.2, c + 0.42, y0, y0 + 2.3, 0, 0.6, C);
      b.glass(a, c, y0 + 0.35, y0 + 2.3, 0.03, { nu: 2, nv: 1, col: pn, line: 0.06, use: 0 });
    }
    b.rect('conc', 0, 13.1, y0, y1, 0, C);
    k.quad('conc', f.at(0, y1, -1.5), f.at(13.1, y1, -1.5), f.at(13.1, y1, 0), f.at(0, y1, 0), CI);
    for (let i = 0; i < n; i++) k.quad('conc', f.at(i * s + 0.12, y1 + 0.02, 0), f.at((i + 1) * s - 0.63, y1 + 0.02, 0), f.at((i + 1) * s - 0.63, y1 + 0.02, -1.5), f.at(i * s + 0.12, y1 + 0.02, -1.5), roof);
  };
  for (const u of [0, W - 13.1]) H.forEach((h, i) => bays(u, T[i], i ? H[i - 1] : 0, h));
  // ---- the bodies behind them
  const side = (f: Face, y0: number, y1: number, kind: number) => {
    const n = Math.max(1, Math.round((f.len - 2) / (kind === 2 ? 1.5 : 2.5))), hs = f.len < 3 ? [] : kind === 2 ? row(1, f.len - 1, n, 0.45, y0 + 2, y0 + 4.2) : row(1.4, f.len - 1.4, n, 1.15, y0 + 1.7, y0 + 3.1);
    windows(k, f, 'conc', 0, f.len, y0, y1, hs, C, { r: 0.35, nu: 1, nv: 1, col: pn, inner: CI });
  };
  for (let i = 0; i < 3; i++) {
    const y0 = i ? H[i - 1] : 0, t = T[i] + 1.5, ring: V2[] = [P(0, t), P(W, t), ...back];
    k.faces(ring).forEach((f) => { if (f.n[0] * tx[0] + f.n[1] * tx[1] > -0.95) side(f, y0, H[i] + (i < 2 ? 1 : 1.2), Math.abs(f.n[0] * ux[0] + f.n[1] * ux[1]) > 0.95 ? (i === 2 ? 2 : 1) : 0); });
  }
  k.cap('conc', [P(0, 1.5), P(13.1, 1.5), P(13.1, 4.2), P(17.1, 4.2), P(17.1, 20.6), P(25.7, 20.6), P(25.7, 4.2), P(30, 4.2), P(30, 1.5), P(W, 1.5), P(W, 22), P(0, 22)], H[0], roof);
  k.cap('conc', [P(0, 11.9), P(13.1, 11.9), P(13.1, 20.6), P(30, 20.6), P(30, 11.9), P(W, 11.9), P(W, 24), P(0, 24)], H[1], roof);
  k.cap('conc', [P(0, 22.1), P(W, 22.1), ...back], H[2], roof);
  // low walls between bays and court, stairs on their backs
  for (const [a, b] of [[13.1, 17.1], [25.7, 30]]) {
    F(a, b, 4.2).wall('conc', 0, b - a, 0, H[0] + 1, [{ u0: 0.8, u1: 1.8, y0: 0.1, y1: 2.3 }], C), F(a, b, 4.2).rect('metal', 0.8, 1.8, 0.1, 2.3, -0.2, L(DARK));
    F(a, b, 13).rect('conc', 0, b - a, H[0], H[1] + 0.9, 0, C), k.cap('conc', [P(a, 13), P(b, 13), P(b, 21), P(a, 21)], H[1], roof);
  }
  const inL = new Face(k, P(13.1, 1.5), P(13.1, 4.2)), inR = new Face(k, P(30, 4.2), P(30, 1.5));
  for (const f of [inL, inR]) f.rect('conc', 0, f.len, 0, H[0] + 1, 0, C);
  for (const [a, b, c, d] of [[17.1, 4.2, 17.1, 20.6], [25.7, 20.6, 25.7, 4.2], [13.1, 11.9, 13.1, 13], [30, 13, 30, 11.9]]) { const f = new Face(k, P(a, b), P(c, d)); f.rect('conc', 0, f.len, 0, f.len > 5 ? H[0] + 1 : H[1] + 0.9, 0, C); }
  for (const [a, b, c, d] of [[17.1, 13, 17.1, 20.6], [25.7, 20.6, 25.7, 13]]) { const f = new Face(k, P(a, b), P(c, d)); f.rect('conc', 0, f.len, H[0] + 1, H[1] + 0.9, 0, C); }
  F(17.1, 25.7, 16.4).rect('conc', 0, 8.6, 7.8, H[1] - 0.6, 0, C), k.cap('conc', [P(17.1, 16.4), P(25.7, 16.4), P(25.7, 21), P(17.1, 21)], H[1] - 0.6, roof);
  // ---- the leaning glass over the hall, its glazed foot and the door
  const s0 = F(17.1, 25.7, 6.4), q = (u: number, v: number, d = 0): [number, number, number] => { const p = P(17.1 + u, 6.4 + 10.2 * v); return [p[0] - tx[0] * d, 0.9 + 7.8 * v + d, p[1] - tx[1] * d]; };
  k.quad('metal', q(0, 0), q(8.6, 0), q(8.6, 1), q(0, 1), L(rgb(46, 56, 62)));
  k.quad('pane', q(0.1, 0.01, 0.06), q(8.5, 0.01, 0.06), q(8.5, 0.99, 0.06), q(0.1, 0.99, 0.06), { col: [1, 1, 1], aux: [0.35, 1, 0] });
  for (let i = 0; i <= 6; i++) k.bar('metal', q(i * 1.433, 0, 0.1), q(i * 1.433, 1, 0.1), 0.09, 0.12, L(rgb(66, 88, 92)));
  k.detail(() => { for (let j = 0; j <= 8; j++) k.bar('metal', q(0, j / 8, 0.1), q(8.6, j / 8, 0.1), 0.07, 0.1, L(rgb(66, 88, 92))); });
  s0.box('conc', 0, 8.6, 0, 0.9, -0.3, 0.05, C);
  const d = F(19.2, 23.6, 4.9);
  d.box('metal', 0, 4.4, 2.9, 3.2, -3, 0.4, L(rgb(58, 72, 76)), true), d.glass(0, 4.4, 0.05, 2.9, 0, { nu: 4, nv: 1, col: rgb(60, 72, 74), line: 0.07, use: 3 });
  // ---- the towers and the slit between them, green glass sheds at their feet
  for (const u of [13.4, 23.5]) {
    const r: V2[] = [P(u, 20.6), P(u + 6.3, 20.6), P(u + 6.3, 29), P(u, 29)];
    for (const f of k.faces(r)) {
      const fr = f.n[0] * tx[0] + f.n[1] * tx[1] < -0.9, hs: Hole[] = [];
      if (fr) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) hs.push({ u0: 2.05 + i * 0.85, u1: 2.55 + i * 0.85, y0: 19.2 + j * 0.85, y1: 19.7 + j * 0.85 });
      else hs.push({ u0: f.len / 2 - 1.3, u1: f.len / 2 - 0.4, y0: 19, y1: 21.6 }, { u0: f.len / 2 + 0.4, u1: f.len / 2 + 1.3, y0: 19, y1: 21.6 });
      f.wall('conc', 0, f.len, H[1] - 0.6, HT, hs, C);
      for (const h of hs) f.reveal('conc', h, 0.4, CI), f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.4, L(rgb(44, 50, 54)));
    }
    k.roof('conc', r, HT, 0.4, 0.3, C);
    k.tube('metal', P(u + 5, 24)[0], P(u + 5, 24)[1], 0.05, HT, HT + 6, L(rgb(120, 122, 124)), 6);
    const g = F(u, u + 6.3, 17.2);
    k.quad('metal', g.at(0, H[1] + 0.3, 0), g.at(6.3, H[1] + 0.3, 0), g.at(6.3, H[1] + 2, -3.3), g.at(0, H[1] + 2, -3.3), L(rgb(58, 92, 86), 0.8, 0));
  }
  const gap = F(19.7, 23.5, 24);
  gap.rect('conc', 0, 3.8, H[1] - 0.6, 19.6, 0, L(shade(con, 0.55))), gap.box('conc', 0, 3.8, 18.2, 19.1, 0, 2.6, C, true);
  // ---- five posts before the court, benches of concrete, a low wall with the name
  for (let i = 0; i < 5; i++) { const p = P(12.5 + i * 3.2, -4.6); k.box('conc', p[0], 0, p[1], 0.34, 5.6, 0.34, 0.39, L(shade(con, 0.94), 0, 0.7)); }
  k.detail(() => {
    F(17.1, 25.7, 16.4).letters('eunpyeong_lib', 4.3, 9.1, 0.9, { col: rgb(70, 74, 78), d: 0.06, t: 0, day: 0.02, night: 0.6 });
    for (const [u, t, y] of [[0, 1.6, H[0]], [30, 1.6, H[0]], [0, 12, H[1]], [30, 12, H[1]]]) rail(k, F(u, u + 13.1, t + 7.6), [[0, y, 0], [13.1, y, 0]], 1, L(rgb(120, 124, 124)), 2, 2.2);
  });
}
