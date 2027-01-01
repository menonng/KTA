// 구파발역: what stands before the big houses by the station: the twin-topped office block over its dark arcade, the forecourts of the hospital and of the shopping
// mall (docs/districts/eunpyeong.md, 8; photographs of 2016, 2019, 2025 and the builder's picture of the offices, whose roof frame a photograph of 2026 shows).
import { fitOut, type Trade } from '../../trades';
import { disc, guest, I, room } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2 } from '../../kit';
import { bollard, door, notice } from '../itaewon/extras';
import { bench, cctv, DARK, G, L, lightbox, rack, rail, roofGear, slimTree } from './parts';
import { leaf } from './hanok';
import { sheet } from '../sangam/parts';

const PALE = rgb(168, 169, 166), CHAMP = rgb(134, 129, 118), IRON = rgb(50, 50, 52), FOOT = rgb(132, 130, 124);
const face = (k: Kit, a: V2, b: V2) => new Face(k, a, b);
/** A wall of deep square cells: dark glass behind pale posts and beams. */
function cells(k: Kit, f: Face, y0: number, y1: number, bay: number, fh: number, o: { col?: RGB; w?: number; h?: number; out?: number; gl?: RGB; u0?: number; u1?: number } = {}) {
  const a = o.u0 ?? 0, b = o.u1 ?? f.len, n = Math.max(1, Math.round((b - a) / bay)), m = Math.round((y1 - y0) / fh), s = (b - a) / n, h = (y1 - y0) / m, c = L(o.col ?? PALE), w = (o.w ?? 0.5) / 2, e = o.h ?? 0.7, out = o.out ?? 0.45;
  f.k.quad('glass', f.at(a, y0), f.at(b, y0), f.at(b, y1), f.at(a, y1), { col: o.gl ?? rgb(52, 62, 72), aux: [-0.03, 0.03, 0] }, [[40, 3], [40 + n * 2, 3], [40 + n * 2, 3 + m], [40, 3 + m]]);
  for (let i = 0; i <= n; i++) { const u = a + i * s, p = Math.max(a, u - w), q = Math.min(b, u + w); f.rect('metal', p, q, y0, y1, out, c); k.quad('metal', f.at(p, y0, 0), f.at(p, y0, out), f.at(p, y1, out), f.at(p, y1, 0), L(shade(c.col, 0.9))), k.quad('metal', f.at(q, y0, out), f.at(q, y0, 0), f.at(q, y1, 0), f.at(q, y1, out), L(shade(c.col, 0.9))); }
  for (let j = 0; j <= m; j++) { const y = y0 + j * h, p = Math.max(y0, y - e * 0.5), q = Math.min(y1, y + e * 0.5); f.rect('metal', a, b, p, q, out * 0.94, c); k.quad('metal', f.at(a, q, out * 0.94), f.at(b, q, out * 0.94), f.at(b, q, 0), f.at(a, q, 0), c), k.quad('metal', f.at(a, p, 0), f.at(b, p, 0), f.at(b, p, out * 0.94), f.at(a, p, out * 0.94), L(shade(c.col, 0.75))); }
}
/** A shop seen from across the road: the room, its back wall of shelves, a counter, lamps. */
export function plainShop(k: Kit, f: Face, a: number, b: number, y0: number, y1: number, d: number, seed: number) {
  const R = rng(seed * 7 + 3), q = ([[rgb(128, 108, 88), rgb(176, 160, 138)], [rgb(146, 142, 134), rgb(190, 186, 178)], [rgb(96, 88, 80), rgb(134, 92, 74)], [rgb(160, 156, 150), rgb(120, 134, 138)]] as const)[Math.floor(R() * 4)];
  room(k, f, a, b, y0, y1, d, 6, { floor: q[0], wall: q[1], ceil: rgb(198, 196, 190), lamps: 'lines' }), f.pane(a, b, y0, y1, d + 0.05, 0.1, 1.15);
  k.detail(() => {
    const box = (e0: number, e1: number, v0: number, v1: number, d0: number, d1: number, l: RGB, g = 0) => f.box('inn', e0, e1, y0 + v0, y0 + v1, d - d1, d - d0, I(l, d0, g));
    for (let u = a + 0.4; u < b - 3; u += 5.2) { const e = Math.min(b - 0.4, u + 4.4); box(u, e, 0, 1.05, 3.6, 4.3, rgb(90, 70, 54)), box(u, e, 1.05, 1.1, 3.5, 4.35, rgb(190, 186, 176)); for (let j = 0; j < 4; j++) box(u, e, 0.6 + j * 0.6, 0.65 + j * 0.6, 5.5, 5.95, rgb(150, 134, 112)), box(u + R(), e - R() * 1.5, 0.65 + j * 0.6, 0.9 + j * 0.6, 5.55, 5.9, rgb(90 + R() * 90, 80 + R() * 80, 70 + R() * 80)); box(u + 0.6, e - 0.6, 2.5, 3.1, 5.9, 5.97, rgb(150, 170, 176), 0.8); if (R() < 0.4) { const p = f.at(u + 1 + R() * 2.5, y0, d - 2.2); guest(k, p[0], p[1], p[2], R() * 6.3, false, rgb(70 + R() * 80, 70 + R() * 70, 74 + R() * 70), rgb(28, 24, 22), 2.5); } }
  });
}
export function twintop(k: Kit) {
  const O: V2[] = [[-643, -8717.3], [-642.35, -8688.25], [-625.4, -8688.65], [-625.9, -8710.4], [-603.9, -8710.9], [-602.15, -8633.45], [-609.95, -8633.3], [-610.1, -8642.15], [-624.75, -8641.8], [-625.4, -8671.15], [-641.05, -8670.8], [-640.6, -8651.4], [-649.2, -8651.25], [-663.4, -8657.6], [-663.6, -8666.8], [-671.65, -8666.6], [-672.8, -8716.65]];
  const P = 14, iron = L(IRON, 1.5, 0), trades: Trade[][] = [['cafe', 'bakery', 'market', 'clothes'], ['bank', 'cafe', 'beauty'], ['books', 'cafe', 'shoes']];
  // ---- three storeys of arcade: shops behind a frame of dark piers, offices over them
  k.faces(O).forEach((f, i) => {
    f.rect('stone', 0, f.len, -2.5, 0.12, 0.02, L(FOOT, 1.2, 0));
    const n = Math.max(1, Math.round(f.len / 6.4)), s = f.len / n;
    if (f.len > 12) { (f.len > 50 ? (plainShop(k, f, 0.3, 21, 0.12, 4.7, -0.7, 3), fitOut(k, f, 21, 49, 0.12, 4.7, -0.7, trades[0], 41), plainShop(k, f, 49, f.len - 0.3, 0.12, 4.7, -0.7, 4)) : plainShop(k, f, 0.3, f.len - 0.3, 0.12, 4.7, -0.7, 40 + i)); f.rect('metal', 0, f.len, 4.7, 5.3, -0.1, iron); sheet(f, 0, f.len, 5.3, 9.2, -0.35, { nu: n * 4, nv: 1, col: rgb(72, 82, 86), line: 0.04, use: 2 }); f.rect('metal', 0, f.len, 9.2, 9.8, -0.1, iron); sheet(f, 0, f.len, 9.8, 13.2, -0.35, { nu: n * 4, nv: 1, col: rgb(66, 78, 84), line: 0.04, use: 0 }); f.rect('metal', 0, f.len, 13.2, P + 1, 0, iron); }
    else f.rect('metal', 0, f.len, 0.12, P + 1, 0, iron);
    for (let j = 0; j <= n; j++) { const u = Math.min(f.len - 0.35, Math.max(0.35, j * s)); f.box('metal', u - 0.35, u + 0.35, 0, P + 1, -0.7, 0.3, iron); }
    if (f.len <= 12) return;
    k.detail(() => {
      for (let u = s / 2, c = 0; u < f.len; u += s, c++) { if (c % 3 === 1) door(k, f, u - 0.95, u + 0.95, 0.12, 2.65, -0.6, { leaves: 2, col: DARK, mat: true }); f.box('metal', u - s / 2 + 0.35, u + s / 2 - 0.35, 2.75, 2.85, -0.68, -0.55, L(DARK)); for (const e of [-0.3, 0.3]) f.box('metal', u + s * e - 0.03, u + s * e + 0.03, 0.12, 4.7, -0.68, -0.56, L(DARK)); f.wash(u - 1.2, u + 1.2, 4.6, 2, -0.55, rgb(70, 56, 36)); }
      for (let j = 0; j < n; j++) { const u = (j + 0.5) * s, R = rng(i * 50 + j); if (R() < 0.4) f.letters(`eunpyeong_b_${['coffee', 'eye', 'rice', 'land', 'skin', 'phar', 'dent', 'hair'][Math.floor(R() * 8)]}` as never, u, 4.82, 0.38, { col: rgb(198, 194, 182), d: -0.08, t: 0.05, day: 0.06, night: 1.1, ...{ fit: Math.min(3.6, s * 0.6) } }); if (R() < 0.5) notice(k, f, u + 1.6, 1.3, 0.5, 0.7, -0.55); }
      for (let u = 3; u < f.len - 2; u += 9) f.box('metal', u, u + 1.4, 9.9, 10.6, -0.3, 0.02, L(rgb(96, 98, 98), 0.1, 0));
    });
  });
  k.cap('stone', O, P, L(rgb(124, 122, 116), 1.2, 1.2));
  // ---- the western slab: cells of pale metal, both end walls plain in ribbed champagne, an open frame on the roof
  const ring = (x0: number, x1: number, z0: number, z1: number): V2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], HT = 66.6, YC = 60.4;
  const crown = (f: Face, y0: number, y1: number, bay: number) => { const n = Math.round(f.len / bay); for (let i = 0; i <= n; i++) { const u = (f.len * i) / n; f.box('metal', Math.max(0, u - 0.17), Math.min(f.len, u + 0.17), y0, y1, -0.5, 0.45, L(PALE)); } for (const y of [y0 + (y1 - y0) * 0.5, y1 - 0.45]) f.box('metal', 0, f.len, y, y + 0.45, -0.5, 0.45, L(PALE), true); };
  const tower = (r: V2[], lo: number, ends: 'x' | 'z', bay: number) => k.faces(r).forEach((f) => {
    const end = ends === 'z' ? Math.abs(f.n[1]) > 0.7 : Math.abs(f.n[0]) > 0.7;
    if (end) { f.box('metal', 0, f.len * 0.62, lo, HT, -0.6, 0.5, L(CHAMP, 0.3, 0)); cells(k, f, lo, YC, 1.7, 3.1, { u0: f.len * 0.62, u1: f.len, gl: rgb(70, 96, 120), w: 0.14, h: 0.3, out: 0.2 }); crown(face(k, f.xz(f.len * 0.62), f.xz(f.len)), YC, HT, 3.4); }
    else cells(k, f, lo, YC, bay, 3.1), crown(f, YC, HT, bay * 2);
  });
  const W = ring(-672.4, -644.5, -8716.6, -8667), E = ring(-625.6, -604, -8710.2, -8643);
  tower(W, P, 'z', 1.75);
  for (const r of [W, E]) k.cap('metal', r, YC - 0.4, L(rgb(112, 114, 112), 1.4, 1.4));
  // ---- the eastern one: a base of white with windows cut in, a dark belt, glass in a fine white net over it
  k.faces(E).forEach((f) => { cells(k, f, P, 27, 2.1, 3.25, { w: 1.1, h: 1.4, out: 0.3 }); f.rect('metal', 0, f.len, 27, 29.2, -0.4, L(rgb(40, 42, 46), 1.5, 0)); k.quad('metal', f.at(0, 29.2, -0.4), f.at(f.len, 29.2, -0.4), f.at(f.len, 29.2, 0.4), f.at(0, 29.2, 0.4), iron), k.quad('metal', f.at(0, 27, 0.3), f.at(f.len, 27, 0.3), f.at(f.len, 27, -0.4), f.at(0, 27, -0.4), L(PALE)); });
  tower(E, 29.2, 'z', 1.55);
  // the link between them, lower
  const M = ring(-644.5, -625.6, -8688.4, -8671);
  k.faces(M).forEach((f) => { if (Math.abs(f.n[1]) > 0.7) cells(k, f, P, 51.2, 1.75, 3.1, { gl: rgb(60, 78, 94) }); });
  k.cap('metal', M, 51.2, L(rgb(112, 114, 112), 1.4, 1.4));
  for (const [r, u, d] of [[W, 16, -14], [W, 36, -14], [E, 20, -11], [E, 48, -11]] as [V2[], number, number][]) roofGear(k, k.faces(r).find((f) => f.len > 40)!, u, d, YC - 0.4, 6);
  // solar panels in rows under the open frame
  k.detail(() => { for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) k.box('metal', -669 + j * 2.4, YC + 0.5, -8714 + i * 2.3, 1.05, 0.12, 0.8, 0, L(rgb(34, 42, 60), 0.35, 0.35)); });
  // name: upright on the end wall, and over the way in
  const se = k.faces(E).find((f) => f.n[1] > 0.7)!, sw = k.faces(W).find((f) => f.n[1] > 0.7)!, road = face(k, [-602.2, -8635], [-603.9, -8709]);
  for (const f of [se, sw]) f.letters('eunpyeong_hanui', 2.6, HT - 2, 1.8, { col: rgb(74, 64, 48), d: 0.52, t: 0.16, day: 0, night: 1.1, down: 1.15 });
  road.box('metal', 30, 44, 4.5, 5.5, 0.3, 3.4, L(rgb(70, 64, 56), 1.2, 0), true), road.letters('eunpyeong_hanui_ko', 37, 5.6, 0.95, { col: rgb(198, 192, 176), d: 3.2, t: 0.12, night: 1.2 });
  k.detail(() => { for (let i = 0; i < 6; i++) road.box('lamp', 31 + i * 2.3, 31.4 + i * 2.3, 4.46, 4.5, 1.6, 2, { col: rgb(255, 238, 208) }, true); });
  // the terrace on the podium: glass rail, planters, parasols
  const t = ring(-640.4, -610.6, -8670.5, -8643.5); void t;
  k.detail(() => { for (const [x, z] of [[-634, -8664], [-630, -8655], [-636, -8648]] as V2[]) void x, void z; const f = face(k, [-624.8, -8642], [-610.2, -8642.3]); rail(k, f, [[0, P, -0.3], [f.len, P, -0.3]], 1.2, L(rgb(168, 170, 172)), 4); });
  // the two courts between the wings: paving, trees in tubs, benches
  for (const [x0, x1, z0, z1, s] of [[-641.8, -626.2, -8716, -8689.4, 1], [-640.3, -625.9, -8669.9, -8643, 2]] as const) {
    k.cap('stone', ring(x0, x1, z0, z1), 0.05, L(rgb(128, 126, 120), 0.9, 0.45, 0.5));
    for (let i = 0; i < 4; i++) { const x = x0 + 3.4 + (i % 2) * (x1 - x0 - 6.8), z = z0 + 6 + Math.floor(i / 2) * 11; k.box('stone', x, -0.4, z, 1.3, 0.95, 1.3, 0, L(rgb(108, 106, 102), 1, 0)), k.cap('conc', ring(x - 1.15, x + 1.15, z - 1.15, z + 1.15), 0.56, L(rgb(66, 54, 42))), slimTree(k, x, 0.5, z, 5.4, s * 20 + i, 0.8); }
    const f = face(k, [x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2]); bench(k, f, 5, 0), bench(k, f, 9.5, 0);
  }
}

/** The ground before the hospital: the name on a dark wall at the street corner, pines and maples over it; coloured setts, the long glass roof and the hall behind revolving doors at its way in. */
export function hospitalFront(k: Kit) {
  const gr = L(rgb(48, 48, 50), 1.5, 0.75), fo = L(rgb(146, 140, 130), 1.5, 0);
  // the wall runs round the corner of the crossing in three stretches, the glass edge over it lit
  const w: V2[] = [[-793, -8508.6], [-775, -8508.6], [-768.3, -8503.4], [-767.4, -8488]];
  for (let i = 0; i < 3; i++) {
    const f = face(k, w[i + 1], w[i]), top = i === 2 ? 1.5 : 2.9;
    f.box('stone', 0, f.len, -2.5, 0.75, -0.55, 0.35, fo, true), f.box('stone', 0, f.len, 0.75, top, -0.35, 0, gr, true);
    k.quad('pane', f.at(0, top, 0.03), f.at(f.len, top, 0.03), f.at(f.len, top + 0.3, 0.03), f.at(0, top + 0.3, 0.03), { col: [1, 1, 1], aux: [0.35, 1, 0] }), f.box('face', 0, f.len, top, top + 0.05, -0.3, 0.03, { col: rgb(120, 168, 152), aux: [0.06, 1, 0] });
    if (i < 2) f.letters('eunpyeong_hosp', f.len / 2, 1.72, i ? 0.62 : 0.95, { col: rgb(198, 200, 200), d: 0.03, t: 0.09, day: 0.05, night: 1.2, fit: Math.min(7.5, f.len * 0.78) });
    k.detail(() => { if (!i) f.letters('eunpyeong_hosp_en', f.len / 2, 1.28, 0.24, { col: rgb(190, 192, 192), d: 0.03, t: 0.05, night: 1, fit: 7.2 }); for (let u = 0.8; u < f.len; u += 2.4) f.wash(u - 0.9, u + 0.9, 0.78, 2.4, 0.02, rgb(72, 78, 74)); for (let u = 0.7; u < f.len - 0.4; u += 1.1) { const p = f.xz(u, -1.2); k.shrub(p[0], 0.1, p[1], 0.75, 600 + i * 40 + Math.round(u * 3)); } });
  }
  for (const [x, z, h] of [[-779, -8505.5, 8], [-772.5, -8502.5, 7.4], [-787, -8505.6, 7.6], [-769.5, -8495, 6.8]] as const) k.pine(x, -0.2, z, h, Math.round(-x));
  for (const [x, z] of [[-783, -8503.6], [-791, -8503.4], [-769.9, -8490.5]] as const) slimTree(k, x, -0.2, z, 5.5, Math.round(-z), 1.05);
  // a row of zelkovas and low hedges along the glass of the street side
  for (let i = 0; i < 6; i++) { const x = -806 - i * 8.4; slimTree(k, x, 0, -8503.6, 6.4, 40 + i, 1), k.detail(() => { for (let j = 0; j < 5; j++) k.shrub(x - 2 - j * 0.95, 0, -8504.2, 0.6, 900 + i * 8 + j); }); }
  // ---- the way in, on the side away from the street: coloured setts as the photograph has them
  const f = face(k, [-852.6, -8498], [-852.6, -8461.5]), R = rng(1021), x0 = -866.5, x1 = -852.7, z0 = -8497.5, z1 = -8462;
  k.cap('stone', [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0.04, L(rgb(92, 84, 76), 0.3, 0.15, 0.5));
  k.detail(() => { for (let i = 0; i < 620; i++) { const x = x0 + 0.2 + Math.floor(R() * 45) * 0.3, z = z0 + 0.2 + Math.floor(R() * 230) * 0.15, c = [rgb(150, 92, 60), rgb(172, 168, 150), rgb(160, 128, 76), rgb(112, 56, 40)][Math.floor(R() * 4)]; k.quad('conc', [x, 0.047, z + 0.145], [x + 0.29, 0.047, z + 0.145], [x + 0.29, 0.047, z], [x, 0.047, z], L(c)); } for (let i = 0; i < 24; i++) k.quad('conc', [-858.9, 0.05, z0 + i * 1.45 + 1.4], [-858.55, 0.05, z0 + i * 1.45 + 1.4], [-858.55, 0.05, z0 + i * 1.45], [-858.9, 0.05, z0 + i * 1.45], L(rgb(186, 140, 50), 0.3, 0.3)); });
  // glass canopy on ribs hung from the wall
  const st = L(rgb(176, 180, 180));
  f.box('metal', 2, 35, 5.25, 5.5, 7.4, 7.7, st, true);
  for (let i = 0; i <= 15; i++) { const u = 2.2 + i * 2.17; k.bar('metal', f.at(u, 5.3, 7.6), f.at(u, 6.35, 0), 0.1, 0.34, st), k.detail(() => { k.bar('metal', f.at(u, 5.2, 7.6), f.at(u, 4.9, 8.5), 0.08, 0.16, st); }); if (i < 15) k.quad('glass', f.at(u, 5.5, 7.5), f.at(u + 2.17, 5.5, 7.5), f.at(u + 2.17, 6.55, 0), f.at(u, 6.55, 0), { col: rgb(112, 146, 138), aux: [0.02, 0.02, 4] }, [[i, 0], [i + 1, 0], [i + 1, 3], [i, 3]]); }
  // behind the glass: a hall two storeys high, its desk, seats, a wall of wood; the doors, one of them turning
  room(k, f, 5, 32, 0.08, 4.9, -1.15, 10, { floor: rgb(168, 162, 150), wall: rgb(150, 118, 84), ceil: rgb(206, 204, 198), lamps: 'discs' }), f.pane(5, 32, 0.08, 4.9, -0.85, 0.12, 1.1);
  f.rect('metal', 0, 5, 0, 5, 0.06, L(rgb(140, 134, 126), 1.35, 0.62)), f.rect('metal', 32, f.len, 0, 5, 0.06, L(rgb(140, 134, 126), 1.35, 0.62));
  k.detail(() => {
    const box = (a: number, b: number, y0: number, y1: number, v0: number, v1: number, c: RGB, g = 0): void => f.box('inn', a, b, y0, y1, -1.15 - v1, -1.15 - v0, I(c, v0, g));
    box(11, 26, 0.08, 1.15, 7.2, 7.9, rgb(206, 200, 188)), box(10.9, 26.1, 1.15, 1.22, 7.1, 8, rgb(120, 92, 66)), box(11, 26, 2.5, 3.1, 9.6, 9.75, rgb(70, 110, 112), 0.5);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const u = 8 + i * 6; box(u, u + 2.6, 0.42, 0.5, 2.6 + j * 1.8, 3.1 + j * 1.8, rgb(64, 96, 104)), box(u, u + 2.6, 0.5, 0.95, 3.1 + j * 1.8, 3.16 + j * 1.8, rgb(64, 96, 104)); for (let q = 0; q < 3; q++) if (R() < 0.5) { const p = f.at(u + 0.45 + q * 0.85, 0.5, -1.15 - 2.85 - j * 1.8); guest(k, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]), true, rgb(80 + R() * 70, 84 + R() * 60, 90 + R() * 60), rgb(30, 27, 25), 3); } }
    for (let i = 0; i < 6; i++) { const p = f.at(12 + i * 2.6, 0.08, -1.15 - 8.6); guest(k, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]), false, rgb(196, 200, 200), rgb(28, 25, 23), 8); }
    for (let u = 5; u <= 32.01; u += 1.8) f.box('metal', u - 0.04, u + 0.04, 0.06, 4.9, -0.86, -0.72, L(DARK));
    for (const y of [2.7, 4.85]) f.box('metal', 5, 32, y, y + 0.1, -0.86, -0.7, L(DARK));
    for (const u of [9.5, 25.2]) door(k, f, u, u + 2, 0.06, 2.65, -0.7, { leaves: 2, col: DARK, mat: true });
    for (const u of [14.5, 20.5]) { const p = f.xz(u, -0.75); for (let a = 0; a < 20; a++) { const t = (a / 20) * 6.283, q = ((a + 1) / 20) * 6.283, X = (v: number): V2 => [p[0] + Math.cos(v) * 1.5, p[1] + Math.sin(v) * 1.5]; if (a % 10 < 7) k.quad('pane', [X(q)[0], 0.1, X(q)[1]], [X(t)[0], 0.1, X(t)[1]], [X(t)[0], 2.4, X(t)[1]], [X(q)[0], 2.4, X(q)[1]], { col: [1, 1, 1], aux: [0.1, 1, 0] }); } k.tube('metal', p[0], p[1], 1.58, 2.4, 2.75, L(DARK), 24); for (const a of [0.4, 1.97]) for (const e of [-1, 1]) k.box('metal', p[0] + Math.cos(a) * 0.7 * e, 0.1, p[1] + Math.sin(a) * 0.7 * e, 0.7, 2.2, 0.03, -a, L(rgb(70, 72, 74))); disc(k, [p[0], 2.38, p[1]], 0.5, I(rgb(255, 246, 230), 2, 2)); }
    // bins, a red board of the pharmacy window, wheelchairs, bollards along the drive
    lightbox(f, 1.2, 4.6, 2.9, 3.6, 0.06, 0.2, rgb(128, 46, 40)), f.letters('eunpyeong_b_phar', 2.9, 3.05, 0.36, { col: rgb(206, 202, 192), d: 0.21, t: 0.02, night: 1 });
    for (const [u, c] of [[6.4, rgb(54, 84, 124)], [7.3, rgb(170, 172, 168)], [28.6, rgb(54, 84, 124)]] as const) f.box('metal', u, u + 0.65, 0.05, 1.1, -0.4, 0.2, L(c), true);
    for (let i = 0; i < 5; i++) { const u = 29.6 + i * 0.7, s = L(rgb(160, 162, 162)); for (const e of [0, 0.42]) f.wire('metal', Array.from({ length: 10 }, (_, j) => [u + e, 0.34 + Math.sin(j * 0.628) * 0.28, 0.6 + Math.cos(j * 0.628) * 0.28]), 0.03, L(DARK), true); f.box('metal', u + 0.03, u + 0.4, 0.48, 0.53, 0.4, 0.85, L(rgb(40, 60, 84)), true), f.box('metal', u + 0.03, u + 0.4, 0.53, 0.95, 0.36, 0.4, L(rgb(40, 60, 84)), true), f.wire('metal', [[u, 0.9, 0.3], [u + 0.42, 0.9, 0.3]], 0.03, s); }
    for (let i = 0; i < 12; i++) bollard(k, -866, 0, -8495 + i * 2.9, { h: 0.8 });
    for (const u of [3, 18, 33]) cctv(f, u, 4.4, 0.08);
    for (let i = 0; i < 8; i++) f.box('lamp', 4 + i * 4, 4.5 + i * 4, 6.15, 6.19, 1.2, 1.7, { col: rgb(255, 240, 214) }, true);
    notice(k, f, 5.6, 1.4, 0.8, 1.2, 0.08);
  });
}

/** The square before the mall's north side and the strip along the street: granite in two greys, beds of pines and shrubs behind seats of stone, lamps, bicycles; the plinth of a sculpture that is left out. */
export function mallFront(k: Kit, Y: (x: number, z: number) => number) {
  const pave = (r: V2[], y: number, c: RGB, a = 0.6) => k.cap('stone', r, y, L(c, a, a * 0.5, 0.5)), B = (x0: number, x1: number, z0: number, z1: number): V2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const step = L(rgb(150, 148, 142), 1.2, 0);
  for (const [x0, x1, z0, z1, s] of [[-633.5, -616.5, -9036, -9013, 1], [-688, -645.5, -9035, -9015, 2]] as const) {
    // the ground falls to the crossing: three flat terraces, a step of granite between them
    for (let i = 0; i < 3; i++) { const a = z0 + ((z1 - z0) * i) / 3, b = z0 + ((z1 - z0) * (i + 1)) / 3, y = Math.max(Y(x0, b), Y(x1, b), Y((x0 + x1) / 2, a)) + 0.04; k.block('stone', B(x0, x1, a, b), y - 1.6, y, L(rgb(132, 130, 125), 0.6, 0.3, 0.5), false, L(i % 2 ? rgb(122, 120, 116) : rgb(138, 136, 130), 0.6, 0.3, 0.5)); }
    const R = rng(s * 31);
    for (let i = 0; i < (s > 1 ? 5 : 2); i++) {
      const x = x0 + 4.4 + i * 8.3, z = z0 + 8 + (i % 2) * 5, w = 2.7, d = 2.3, y = Math.max(Y(x - w, z), Y(x + w, z), Y(x, z - d), Y(x, z + d)) + 0.05;
      k.block('stone', B(x - w, x + w, z - d, z + d), y - 1.2, y + 0.45, step), k.cap('conc', B(x - w + 0.4, x + w - 0.4, z - d + 0.4, z + d - 0.4), y + 0.5, L(rgb(62, 56, 42)));
      i % 3 === 2 ? slimTree(k, x, y + 0.45, z, 6.2, s * 9 + i, 1) : k.pine(x, y + 0.4, z, 6 + R() * 2, s * 50 + i);
      k.detail(() => { for (let j = 0; j < 8; j++) k.shrub(x - w + 0.8 + (j % 4) * 1.25, y + 0.42, z - d + 0.9 + Math.floor(j / 4) * 2.6, 0.5, s * 300 + i * 10 + j); const f = new Face(k, [x - w, z + d], [x + w, z + d]); f.box('metal', 0.3, 2 * w - 0.3, y + 0.45, y + 0.52, -0.38, 0.06, L(rgb(118, 90, 64), 0.12, 0), true); });
    }
  }
  // the white plinth where the real square has a work of art
  { const y = Y(-622, -9019) + 0.1; k.tube('stone', -621.5, -9018, 2.1, y - 1, y + 0.35, L(rgb(176, 176, 170), 0.9, 0), 28), k.tube('stone', -621.5, -9018, 1.5, y + 0.35, y + 0.6, L(rgb(184, 184, 178), 0.9, 0), 28); k.detail(() => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; k.tube('lamp', -621.5 + Math.cos(a) * 2.5, -9018 + Math.sin(a) * 2.5, 0.09, y - 0.02, y + 0.02, { col: rgb(255, 240, 210) }, 8); } }); }
  // the forecourt between the house and the lay-by: paving, planters, seats, bicycle stands, the pylon with the mall's name
  const e = new Face(k, [-632.6, -8745], [-643.5, -8908]);
  void e; pave(B(-630, -627.6, -8900, -8746), Y(-629, -8820) + 0.03, rgb(128, 126, 120));
  for (let i = 0; i < 9; i++) { const z = -8895 + i * 17.5, x = -633.5 + (i > 6 ? 4 : i > 3 ? 1.5 : -2.5), y = Y(x, z); k.box('stone', x, y - 0.6, z, 0.85, 1.15, 2.2, 0, L(rgb(140, 138, 132), 1.1, 0)); slimTree(k, x, y + 0.5, z, 5.2, 70 + i, 0.9), k.detail(() => { for (let j = 0; j < 4; j++) k.shrub(x, y + 0.48, z - 1.6 + j * 1.05, 0.45, 800 + i * 5 + j); }); }
  { const x = -618.6, z = -9000.5, y = Y(x, z), f = new Face(k, [x - 1.1, z], [x + 1.1, z]), g = new Face(k, [x + 1.1, z - 0.5], [x - 1.1, z - 0.5]); k.box('metal', x, y - 0.5, z - 0.25, 1.1, 7.4, 0.25, 0, L(rgb(176, 178, 178), 1.1, 0)); for (const h of [f, g]) { h.rect('metal', 0.1, 2.1, y + 4.6, y + 6.6, 0.01, L(rgb(122, 42, 56))), h.letters('eunpyeong_latte', 1.1, y + 5.5, 0.42, { col: rgb(206, 204, 198), d: 0.02, t: 0.05, night: 1.2, fit: 1.7 }), h.letters('eunpyeong_latte_ko', 1.1, y + 5, 0.24, { col: rgb(206, 204, 198), d: 0.02, t: 0.04, night: 1 }); k.detail(() => leaf(h, 'eunpyeong_mallguide', 0.2, 2, y + 1.2, y + 4.3, 0.015, 0.4)); } }
  k.detail(() => { const f = new Face(k, [-626, -8890], [-626, -8870]); void f; rack(k, new Face(k, [-630.5, -9004], [-622, -9004]), 1, 0, 9, Y(-627, -9004), 0.7, 5); });
  void G, void ({} as Look);
}
