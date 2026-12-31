// 은평: the museum of the district and of the 한옥, at the foot of the 한옥 village.
import { Face, rgb, type Hole, type Kit, type V2 } from '../../kit';
import { L, rail, row } from './parts';

/** The ring with its corners rounded, r metres each. */
const round = (ring: V2[], r: number[], n = 8): V2[] => ring.flatMap((p, i) => {
  if (!r[i]) return [p];
  const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], to = (q: V2): V2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) / l) * r[i], p[1] + ((q[1] - p[1]) / l) * r[i]]; }, s = to(a), e = to(b);
  return Array.from({ length: n + 1 }, (_, j): V2 => { const t = j / n, u = 1 - t; return [u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]; });
});

/**
 * A long box of split black slate with round ends floating on white posts over a balcony of the same stone, the way in beneath it.
 * Two photographs show the north-west front and its north corner; which wall of the map's outline that is follows from the lane and
 * the row of five-storey houses behind it. The other sides are unseen and plain. Height from the map, its division from the photograph.
 */
export function museum(k: Kit) {
  /** A wall by its ends, given so that the inside is on the left going from one to the other. */
  const F = (a: V2, b: V2) => new Face(k, b, a);
  const O: V2[] = [[1079.6, -9178.95], [1092.9, -9203.5], [1109.65, -9211.2], [1129.1, -9195.75], [1134.7, -9182.1], [1129.5, -9161.3], [1121.6, -9163.3], [1116.6, -9149.9], [1093, -9156.7]];
  const slate = rgb(78, 79, 80), S = L(slate, 0.75, 0.13, 2), pale = L(rgb(122, 118, 110), 0.75, 0.13, 2), cope = L(rgb(40, 41, 43)), post = L(rgb(150, 151, 150)), wood = L(rgb(112, 86, 64), 0.16, 0);
  const Y1 = 3.7, Y2 = 6.4, Y3 = 8.9, H = 17.1;
  const fw = F(O[0], O[1]), fn = F(O[1], O[2]), cut = fw.xz(fw.len - 11, 0);
  // walls of the lower floors; the front is open from 11 m on
  const lower = [F(O[0], cut), ...[[O[2], O[3]], [O[3], O[4]], [O[4], O[5]], [O[5], O[6]], [O[6], O[7]], [O[7], O[8]], [O[8], O[0]]].map(([a, b]) => F(a as V2, b as V2))];
  lower.forEach((f, i) => {
    const hs: Hole[] = i === 0 ? [{ u0: 2, u1: 3.2, y0: 1, y1: 2.6 }, { u0: 4.8, u1: 6, y0: 1, y1: 2.6 }, { u0: 7.6, u1: 8.8, y0: 1, y1: 2.6 }] : i === 1 ? [] : row(1.5, f.len - 1.5, Math.max(1, Math.round(f.len / 5)), 1.6, 1.2, 2.8);
    f.wall('brick', 0, f.len, 0, Y2, hs, S);
    for (const h of hs) f.reveal('brick', h, 0.3, cope), f.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: 1, nv: 2, col: rgb(58, 66, 68), line: 0.05, use: 0 });
    f.box('metal', 0, f.len, Y2, Y2 + 0.09, -0.3, 0.06, cope);
  });
  // the ticket window beside the way in
  const tk = lower[1];
  k.detail(() => {
    tk.box('metal', tk.len - 5.4, tk.len - 1.2, 1, 2.5, 0, 0.06, cope), tk.glass(tk.len - 5.25, tk.len - 1.35, 1.1, 2.4, 0.07, { nu: 3, nv: 1, col: rgb(86, 92, 86), line: 0.05, use: 3 });
    tk.letters('eunpyeong_ticket', tk.len - 3.3, 2.75, 0.42, { col: rgb(176, 176, 170), d: 0.02, t: 0.05, day: 0.03, night: 0.8 });
  });
  // the open floor under the balcony
  const I: V2[] = [[1089.6, -9185.4], [1101.5, -9191.5], [1111.5, -9205.5]], glassIn = [F(I[0], I[1]), F(I[1], I[2])];
  for (const f of glassIn) {
    f.rect('brick', 0, f.len, 2.9, Y1, 0, S);
    f.glass(0.3, f.len - 0.2, 0.1, 2.9, -0.05, { nu: Math.round(f.len / 1.3), nv: 1, col: rgb(48, 54, 54), line: 0.07, use: 3 });
  }
  k.detail(() => {
    glassIn[0].letters('eunpyeong_gate', 7, 3.05, 0.42, { col: rgb(176, 176, 170), d: 0.02, t: 0.05, day: 0.03, night: 0.8 });
    glassIn[0].box('metal', 5.4, 8.8, 0, 2.7, -0.05, 0.12, cope), glassIn[0].glass(5.6, 8.6, 0.05, 2.5, 0.13, { nu: 4, nv: 1, col: rgb(74, 82, 80), line: 0.06, use: 3 });
  });
  for (const [a, b] of [[cut, I[0]], [I[2], O[2]]] as [V2, V2][]) F(a, b).rect('brick', 0, Math.hypot(a[0] - b[0], a[1] - b[1]), 0, Y1, 0, S), F(b, a).rect('brick', 0, Math.hypot(a[0] - b[0], a[1] - b[1]), 0, Y1, 0, S);
  const front: V2[] = round([cut, O[1], O[2]], [0, 3, 0], 6), under: V2[] = [...front, I[2], I[1], I[0]];
  k.cap('metal', under, Y1, L(rgb(126, 122, 114), 1.2, 1.2), true);
  k.cap('stone', under, Y2 - 1.1, L(rgb(108, 106, 100), 0.6, 0.6));
  for (let i = 0; i + 1 < front.length; i++) {
    const f = F(front[i], front[i + 1]), l = f.n[1] < -0.8 || i > 3 ? pale : S;
    f.box('brick', 0, f.len, Y1, Y2, -0.35, 0, l, true), f.box('metal', 0, f.len, Y2, Y2 + 0.09, -0.4, 0.06, cope);
  }
  k.detail(() => { for (let i = 0; i < 9; i++) { const f = fw, u = f.len - 13 - (i % 5) * 3, d = -1.6 - Math.floor(i / 5) * 3; const p = f.xz(u, d); k.tube('lamp', p[0], p[1], 0.12, Y1 - 0.03, Y1 - 0.01, { col: rgb(255, 226, 180), aux: [0.05, 1.8, 0] }, 8); } });
  // posts, some of them running on through the balcony
  for (const [u, d, y1] of [[14, -1.4, Y1], [20.5, -1.4, Y1], [26, -1.6, Y1]] as const) { const p = fw.xz(fw.len - u, d); k.tube('conc', p[0], p[1], 0.42, 0, y1, post, 20); }
  { const p = fn.xz(fn.len - 7.5, -1.2), q = fn.xz(fn.len - 15.5, -1.2); k.tube('conc', p[0], p[1], 0.42, 0, Y1, post, 20), k.tube('conc', q[0], q[1], 0.42, 0, Y1, post, 20); }
  // the box
  const bx = round([[1083.2, -9178.2], [1109.2, -9206.6], [1126.2, -9192.4], [1101.4, -9161.6]], [2.6, 5.4, 4.2, 3], 8);
  for (let i = 0; i < bx.length; i++) {
    const f = F(bx[i], bx[(i + 1) % bx.length]);
    f.rect('brick', 0, f.len, Y3, H, 0, f.n[0] > 0.1 ? pale : S);
    f.box('metal', -0.05, f.len + 0.05, H, H + 0.16, -0.5, 0.1, cope);
  }
  k.cap('metal', bx, Y3, wood, true), k.cap('metal', bx, H - 0.5, L(rgb(118, 116, 110)));
  k.cap('stone', O, Y2 - 0.2, L(rgb(104, 104, 100), 0.6, 0.6), false, [under]);
  // glass set far back under it, posts
  const core: V2[] = [[1091.6, -9177.4], [1108.4, -9196.2], [1118.6, -9187.4], [1102.6, -9168]];
  for (const f of k.faces(core)) f.glass(0, f.len, Y2 - 0.6, Y3, 0, { nu: Math.round(f.len / 1.5), nv: 1, col: rgb(56, 62, 62), line: 0.06, use: 0 });
  const g = F([1083.2, -9178.2], [1109.2, -9206.6]);
  for (const u of [4, 13, 22, 31]) { const p = g.xz(u, -1.5); k.tube('conc', p[0], p[1], 0.36, Y2 - 1.1, Y3, post, 18); }
  { const h = F([1109.2, -9206.6], [1126.2, -9192.4]), p = h.xz(12, -1.4); k.tube('conc', p[0], p[1], 0.36, Y2 - 0.2, Y3, post, 18); }
  // rust running down the slate from the coping, faint
  k.detail(() => { for (const [u, w, y] of [[7, 0.9, 12.4], [10.2, 1.5, 13.6], [13, 0.5, 13], [26, 0.8, 14.8], [30.5, 0.6, 15]]) g.plate('brick', [[u, y], [u + w * 0.6, y + 0.4], [u + w, H], [u - w * 0.2, H]], 0.004, 0.012, L(rgb(84, 68, 58), 0.75, 0.13, 2)); });
  // the name in pale letters
  g.letters('eunpyeong_museum', 16, 14, 1.15, { col: rgb(182, 180, 172), d: 0.05, t: 0.1, day: 0.05, night: 0.9 });
  g.letters('eunpyeong_museum_en', 16, 13.3, 0.46, { col: rgb(182, 180, 172), d: 0.05, t: 0.05, day: 0.05, night: 0.8 });
  k.detail(() => rail(k, g, [[4, H, -3], [g.len - 6, H, -3]], 0.9, L(rgb(104, 66, 46)), 3, 1.8));
}
