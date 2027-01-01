// The children's hospital on 성산로: a long box of glass over a stone base, panes of green, straw and grey-blue behind its outer skin,
// a wedge of a roof thrown out over it, a white frame that ends it and a terrace of bamboo beside that.
import { guest } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type RGB, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { door } from '../itaewon/extras';
import { T0 } from './hospland';
import { column, CREAM, DARK, foot, holes, L, louvres, PANE, PANEL, SHADE, STEEL } from './hosp';

const A: V2 = [1345.35, -425.1], B: V2 = [1405.3, -479.9], BASE = 8.6, GT = 20.4, ROOF = 23.6;
const STONE = L(rgb(164, 161, 151), 1.8, 0.6);
export function childrens(k: Kit) {
  const f = new Face(k, A, B), l = f.len, R = rng(21), g0 = 0.5;
  // ---- the stone base: shops behind dark glass at the pavement, a long band of windows, a porch two storeys high
  const win = [[3, 17], [18.2, 32], [33.2, 47]].map(([a, b]) => ({ u0: a, u1: b, y0: 5.2, y1: 7.1 })), porch = { u0: 50, u1: 62, y0: 1.3, y1: 7.4 }, shop = [{ u0: 2, u1: 15.5, y0: g0, y1: 3.7 }, { u0: 16.5, u1: 31, y0: g0, y1: 3.7 }, { u0: 32, u1: 48.6, y0: g0, y1: 3.7 }];
  f.wall('stone', 0, l, foot(f, T0) - 0.5, BASE, [...win, porch, ...shop], STONE), holes(k, f, 'stone', win, { nu: 9, deep: 0.35, s: L(rgb(128, 126, 118)) });
  for (const q of shop) f.reveal('stone', q, 0.5, L(rgb(120, 118, 110))); fitOut(k, f, 2, 15.5, g0, 3.7, -0.5, ['lobby', 'office'], 2), fitOut(k, f, 16.5, 31, g0, 3.7, -0.5, ['cafe', 'cafe'], 9), fitOut(k, f, 32, 48.6, g0, 3.7, -0.5, ['market', 'market', 'bakery'], 5);
  f.box('metal', 16.3, 48.8, 3.72, 4.5, 0, 0.22, L(rgb(40, 42, 44), 2, 0)), f.letters('hs_cafe2', 23.5, 3.9, 0.46, { col: rgb(226, 222, 212), d: 0.24, t: 0.06, day: 0.2, night: 1.6 }), f.letters('hs_pharm', 40, 3.9, 0.46, { col: rgb(196, 226, 200), d: 0.24, t: 0.06, day: 0.2, night: 1.6 });
  k.detail(() => { for (const q of shop) { for (let u = q.u0; u <= q.u1 + 0.01; u += (q.u1 - q.u0) / Math.round((q.u1 - q.u0) / 1.7)) f.box('metal', u - 0.03, u + 0.03, g0, 3.7, -0.5, -0.36, L(DARK)); f.box('metal', q.u0, q.u1, 2.95, 3.03, -0.5, -0.36, L(DARK)); } for (const u of [7, 24, 38.6]) door(k, f, u, u + 1.8, g0, 2.9, -0.42, { leaves: 2 }); });
  // the porch: glass far back, a round column, the name over the doors
  f.reveal('stone', porch, 5, L(rgb(140, 138, 130), 1.8, 0.6)); { const b = f.part(porch.u0, porch.u1, -5); b.glass(0, b.len, 4.4, 7.4, 0, { nu: 7, nv: 2, col: PANE, line: 0.05 }), fitOut(k, b, 0, b.len, 1.3, 4.3, 0, ['lobby', 'lobby'], 3), b.box('metal', 0, b.len, 4.2, 4.6, 0, 1.6, L(STEEL), true); const p = f.xz(56.4, -0.9); column(k, p[0], p[1], 0.45, -0.4, 7.4); k.detail(() => { for (const u of [3, 7]) door(k, b, u, u + 2, 1.3, 3.7, 0.06, { leaves: 2 }); for (let i = 0; i < 4; i++) { const q = b.at(1.5 + i * 2.6, 1.3, 1 + R() * 3); guest(k, q[0], q[1], q[2], R() * 6.3, false, rgb(90 + R() * 90, 90 + R() * 80, 90 + R() * 80), rgb(26, 24, 22), -1); } }); }
  f.letters('hs_child', 71.5, 5.6, 1.15, { col: rgb(70, 112, 82), d: 0.06, t: 0.16, day: 0.1, night: 1.4 });
  // ---- the glass box: three storeys, each a row of bluish windows over a shelf between fields of green and straw glass
  const e = 66, hue: RGB[] = [rgb(104, 142, 112), rgb(150, 160, 84), rgb(92, 138, 134), rgb(128, 152, 92), rgb(112, 150, 138), rgb(164, 166, 104)], n = 33, w = e / n, fl = (GT - BASE) / 3, out = (y: number) => 0.5 + (y - BASE) * 0.07;
  for (let j = 0; j < 3; j++) {
    const y = BASE + j * fl;
    f.glass(0, e, y + 1.15, y + 2.75, -0.35, { nu: n, nv: 1, col: rgb(92, 130, 142), line: 0.04, use: 0 });
    for (let i = 0; i < n; i++) { const c = (a: number): RGB => shade(hue[Math.floor(Math.abs(Math.sin(i * 0.31 + a * 1.7 + j) * 3 + Math.sin(i * 0.9 + a) * 1.4 + R() * 1.2)) % hue.length], 0.9 + R() * 0.16); f.glass(i * w, (i + 1) * w, y, y + 1.15, -0.3, { nu: 1, nv: 1, col: c(0), line: 0.02, use: 4 }), f.glass(i * w, (i + 1) * w, y + 2.75, y + fl, -0.3, { nu: 1, nv: 1, col: c(2), line: 0.02, use: 4 }); }
    // (the outer skin: clear panes leaning out, on steel shelves)
    k.quad('pane', f.at(0, y + 0.1, out(y)), f.at(e, y + 0.1, out(y)), f.at(e, y + fl - 0.1, out(y + fl)), f.at(0, y + fl - 0.1, out(y + fl)), { col: [1, 1, 1], aux: [0.04, 0.9, 0] });
    f.box('metal', 0, e, y - 0.06, y + 0.06, -0.3, out(y) + 0.3, L(rgb(150, 160, 156)), true);
    k.detail(() => { for (let i = 0; i <= n; i += 1) k.bar('metal', f.at(i * w, y, out(y) + 0.02), f.at(i * w, y + fl, out(y + fl) + 0.02), 0.05, 0.09, L(rgb(168, 176, 174)), [f.n[0], 0, f.n[1]]); });
  }
  f.wash(1, e - 1, BASE + 0.2, GT - 2, out(GT) + 0.05, rgb(46, 64, 52));
  // the white frame at its end, the roof: a dark wedge of a soffit 5 m out, a pale edge
  f.box('metal', e, e + 3.6, BASE, ROOF - 1, -12, 1.6, L(CREAM, 1.8, 1.9)); f.box('metal', -1.2, 0, BASE, ROOF - 1, -12, 1.6, L(CREAM, 1.8, 1.9));
  const o = 5.2, P3 = (u: number, d: number, y: number) => f.at(u, y, d); k.quad('metal', P3(-1.4, 0.2, GT), P3(e + 3.8, 0.2, GT), P3(e + 3.8, o, ROOF - 0.55), P3(-1.4, o, ROOF - 0.55), L(rgb(50, 54, 58), 2, 0)); f.box('metal', -1.4, e + 3.8, ROOF - 0.55, ROOF, -17, o, L(rgb(170, 174, 174), 4, 0));
  for (const u of [-1.4, e + 3.8]) { const q = [P3(u, 0.2, GT), P3(u, o, ROOF - 0.55), P3(u, 0.2, ROOF - 0.55)], r = u > 0 ? q : [q[0], q[2], q[1]]; k.tri('metal', r[0], r[1], r[2], L(SHADE)); }
  // ---- what is behind: the block's other sides, its roof with two long lights and its plant, the lift shaft
  const ring: V2[] = [f.xz(0, 0), f.xz(l, 0), [1366.5, -490.9], [1358.75, -481.4], [1354.05, -482.6], [1306.55, -439.3], [1321.35, -425.15], [1330.65, -412.75]];
  k.faces(ring).forEach((q) => { const c = q.xz(q.len / 2, 0.5); if (Math.abs((c[0] - A[0]) * f.n[0] + (c[1] - A[1]) * f.n[1]) < 1.5 && q.len > 60) return; const hi = q.len > 60 ? 19 : BASE + (q.len < 30 ? 9 : 10), lo = foot(q, T0) - 0.5, h = [3, 7, 11.2, 15.2].flatMap((y) => Array.from({ length: Math.max(0, Math.floor((q.len - 2) / 4.2)) }, (_, i) => ({ u0: 1.6 + i * 4.2, u1: 4.6 + i * 4.2, y0: y + 0.9, y1: y + 2.6 }))).filter((v) => v.y0 > lo + 2 && v.y1 < hi - 0.5); q.wall('metal', 0, q.len, lo, hi, h, PANEL), holes(k, q, 'metal', h, { nu: 2 }), q.box('metal', 0, q.len, hi, hi + 0.25, -0.4, 0.1, L(CREAM, 2, 0)); k.detail(() => { q.box('metal', 0.3, 0.44, lo, hi, 0, 0.14, L(SHADE)); }); });
  k.cap('conc', ring, BASE, L(rgb(120, 118, 110), 1.2, 1.2)); k.cap('conc', [f.xz(0, -17), f.xz(e + 3, -17), f.xz(66, -28), [1358, -482], [1309, -438.6], [1323, -424]], 18.9, L(rgb(132, 132, 126), 2, 2));
  { const q = (u: number, d: number) => f.xz(u, d), b = (u0: number, u1: number, d0: number, d1: number): V2[] => [q(u0, d0), q(u1, d0), q(u1, d1), q(u0, d1)]; for (const [u0, u1, d0, d1] of [[8, 46, -4, -8]]) { k.block('metal', b(u0 - 1, u1 + 1, d0 + 1, d1 - 1), ROOF, ROOF + 0.5, L(CREAM, 2, 0)); for (let u = u0; u < u1; u += 2) k.cap('glass', b(u, u + 1.8, d0, d1), ROOF + 0.55, { col: rgb(74, 98, 108), aux: [0, 0, -1] }); } const t = b(6, 54, -10, -16); for (const s of k.faces(t)) louvres(k, s, 0, s.len, ROOF, ROOF + 2.6, 0, 1.2), s.box('metal', 0, s.len, ROOF + 2.6, ROOF + 3, -0.3, 0.1, L(CREAM, 2, 0)); k.cap('metal', t, ROOF + 2.7, L(rgb(160, 162, 160), 1.5, 1.5));
    k.block('metal', [[1343.9, -474], [1338.3, -480.2], [1343.9, -485.5], [1349.9, -479.1]], -1, 25.5, L(CREAM, 1.5, 1.5)); k.detail(() => { for (let i = 0; i < 6; i++) { const p = q(10 + i * 8, -22); k.box('metal', p[0], 18.9, p[1], 1.5, 1.7, 0.9, 0.741, L(rgb(168, 172, 168))), k.tube('metal', p[0], p[1], 0.6, 20.6, 20.9, L(DARK), 12); } }); }
  // ---- the terrace beside the box: glass rail, bamboo, a small pavilion roof
  { const T0 = e + 4, t = f.part(T0, l, 0); k.detail(() => { t.pane(0, t.len, BASE + 0.1, BASE + 1.2, -0.3, 0.06, 0.8), t.box('metal', 0, t.len, BASE + 1.2, BASE + 1.26, -0.34, -0.26, L(STEEL)); for (let i = 0; i < 26; i++) { const p = t.at(0.6 + R() * (t.len - 1.2), BASE, -1.2 - R() * 3); k.shrub(p[0], BASE + 0.3 + R() * 2, p[2], 0.5 + R() * 0.5, 60 + i); k.bar('conc', p, [p[0], BASE + 2.6 + R(), p[2]], 0.04, 0.04, L(rgb(110, 120, 70))); } }); const a = t.xz(1, -7), b = t.xz(9, -7), c = t.xz(9, -13), d = t.xz(1, -13); k.block('metal', [a, b, c, d], BASE + 3.6, BASE + 4, L(STEEL, 2, 0), true); new Face(k, a, b).glass(0.5, 7.5, BASE, BASE + 3.6, -1, { nu: 5, nv: 1, col: PANE, line: 0.05 }); }
  // ---- the plant hall west of it, and before the front a bed with its hedge and seats
  { const r: V2[] = [[1307.45, -476.05], [1324.65, -456.95], [1305.85, -439.9], [1289.65, -459.85]], y = 15.4; for (const s of k.faces(r)) { const lo = foot(s, T0) - 0.5; s.rect('metal', 0, s.len, lo, y, 0, PANEL), s.box('metal', 0, s.len, y, y + 0.3, -0.3, 0.1, L(CREAM, 2, 0)); louvres(k, s, 2, s.len - 2, y - 3, y - 1, 0.03, 1.4); } k.cap('metal', r, y + 0.05, L(rgb(126, 132, 134), 0.5, 0)); }
  k.detail(() => { for (let i = 0; i < 14; i++) { const u = 3 + i * 3.3; if (u > 48) continue; if (i % 3 === 0) continue; const p = f.at(u, 0, 1.2); k.box('stone', p[0], -0.3, p[2], 1.2, 0.72, 0.35, 0.741, L(rgb(140, 138, 130), 1.2, 0)); for (let j = 0; j < 4; j++) { const q = f.at(u - 0.9 + j * 0.6, 0.38, 1.2); k.shrub(q[0], q[1], q[2], 0.38, 500 + i * 7 + j); } } for (let i = 0; i < 7; i++) { const p = f.at(4 + R() * 70, 0.05, 1.8 + R() * 1.6); guest(k, p[0], p[1], p[2], R() * 6.3, false, rgb(80 + R() * 110, 80 + R() * 100, 84 + R() * 90), rgb(26, 24, 22), -1); } });
}
