// 서울혁신파크 at 불광역: the buildings of the old government laboratories that still stand (satellite picture), after the photographs of 2018 to 2024 listed in
// docs/districts/eunpyeong.md, 8: the cream office block with coral panels, the orange row on the slope, the hostel, the bridge on columns, the tall grey and
// orange one beside it.
import { fitOut } from '../../trades';
import { Face, outward, rgb, rng, shade, type Hole, type Kit, type Look, type Mat, type RGB, type V2 } from '../../kit';
import { room } from '../../indoors';
import { bollard, door, notice } from '../itaewon/extras';
import { leaf } from './hanok';
import { cctv, DARK, G, L, louvre, pipe, rail, roofGear } from './parts';

const CREAM = rgb(168, 147, 114), ORANGE = rgb(118, 64, 47), GREY = rgb(104, 107, 110), WHITE = rgb(186, 188, 184), MINT = rgb(118, 158, 140), PANE = rgb(62, 78, 86), FOOT = rgb(128, 127, 122);
const rib = (c: RGB, w = 0.45): Look => L(c, w, 0);
/** Glazed holes `r` deep with a dark frame near by. */
function glaze(k: Kit, f: Face, m: Mat, hs: Hole[], l: Look, r = 0.22, o: { nu?: number; nv?: number; col?: RGB; use?: number; d?: number } = {}) {
  for (const h of hs) { const d = o.d ?? 0; f.reveal(m, h, r, L(shade(l.col, 0.7)), d); f.glass(h.u0, h.u1, h.y0, h.y1, d - r, { nu: o.nu ?? Math.max(1, Math.round((h.u1 - h.u0) / 0.9)), nv: o.nv ?? 1, col: o.col ?? PANE, line: 0.04, use: o.use ?? 0 }); }
}
/** Coping, deck, a stair head and machines. */
function lid(k: Kit, ring: V2[], y: number, c: RGB, gear: [number, number, number][] = [], m: Mat = 'metal') {
  k.roof(m, ring, y, 1.1, 0.35, L(c, 1.2, 0), L(rgb(116, 118, 112), 1.5, 1.5));
  const f = k.faces(ring).reduce((a, b) => (b.len > a.len ? b : a));
  for (const [u, d, n] of gear) roofGear(k, f, u, d, y - 1.1, n);
}
const wall = (k: Kit, a: V2, b: V2) => new Face(k, a, b);
/** A lobby behind glass under a canopy. */
function entry(k: Kit, f: Face, u0: number, u1: number, h: number, d: number, seed: number, col: RGB = DARK) {
  fitOut(k, f, u0, u1, 0.06, h, d, ['lobby'], seed);
  k.detail(() => { const n = Math.max(2, Math.round((u1 - u0) / 1.5)); for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; f.box('metal', u - 0.04, u + 0.04, 0, h, d, d + 0.1, L(col)); } f.box('metal', u0, u1, 2.5, 2.6, d, d + 0.1, L(col)); const m = (u0 + u1) / 2; door(k, f, m - 0.95, m + 0.95, 0.03, 2.48, d + 0.1, { leaves: 2, col }); notice(k, f, m + 1.6, 1.3, 0.42, 0.6, d + 0.06); });
}

/** 미래청: two office blocks set off against each other, a stair of dark glass between them, a porch before it. */
export function mirae(k: Kit) {
  const H = 26.6, R = rng(684);
  const M: V2[] = [[781.2, -5711.2], [765.4, -5678.15], [753.5, -5684.8], [749.7, -5676.15], [758.8, -5671.3], [754.3, -5662.15], [745.95, -5666.75], [742.2, -5659.2], [737.3, -5662.65], [728.9, -5646.9], [708.85, -5657.85], [697.35, -5664.5], [716.95, -5698.35], [731.95, -5690.55], [748.95, -5727]];
  let named = 0;
  for (const f of k.faces(M)) {
    f.rect('stone', 0, f.len, -1.2, 0.9, 0.06, L(rgb(120, 116, 108), 0.9, 0.45));
    if (f.len < 11) { f.rect('metal', 0, f.len, 0.9, H, 0, rib(CREAM)); if (f.len > 6) k.detail(() => pipe(k, f, f.len - 0.4, 0.3, H - 1, L(shade(CREAM, 0.8)))); continue; }
    // windows in pairs between rows of coral, pink and cream boards, blank ribbed cream at both ends
    const e = Math.min(3.4, f.len * 0.12), a = f.len > 30 ? f.len * 0.2 : e, b = f.len - e, n = Math.round((b - a) / 2.3), s = (b - a) / n, hs: Hole[] = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < n; j++) hs.push({ u0: a + j * s + 0.16, u1: a + (j + 1) * s - 0.16, y0: 1.9 + i * 4.05, y1: 3.75 + i * 4.05 });
    f.wall('metal', 0, f.len, 0.9, H, hs, rib(CREAM));
    glaze(k, f, 'metal', hs, rib(CREAM), 0.2, { nu: 2 });
    for (let i = 0; i < 5; i++) { const y = 3.75 + i * 4.05, m = Math.max(1, Math.round((b - a) / 8.4)); for (let j = 0; j < m; j++) leaf(f, 'eunpyeong_coral', a + ((b - a) * j) / m, a + ((b - a) * (j + 1)) / m, y + 0.06, y + 2.14, 0.03); }
    k.detail(() => { for (const h of hs) if (h.y0 > 0 && R() < 0.5) { f.box('metal', h.u0, h.u1, h.y0 - 0.06, h.y0, -0.1, 0.07, L(rgb(170, 168, 160))); if (R() < 0.18) f.rect('inn', h.u0 + 0.1, (h.u0 + h.u1) / 2, h.y0 + 0.5, h.y1, -0.17, { col: rgb(190, 184, 170), aux: [0.02, 0.6, 1] }); } });
    if (f.n[1] > 0.3 && f.len < 24 && named++ < 2) f.letters('eunpyeong_mirae', f.len - 3.4, H - 2, 1.05, { col: rgb(206, 204, 196), d: 0.05, t: 0.12, night: 1, fit: 4.2 });
  }
  lid(k, M, H, CREAM, [[14, -12, 6]]);
  k.box('metal', 758, H - 1.1, -5702, 7, 3.4, 5, 0.46, rib(rgb(170, 172, 168))), k.box('metal', 722, H - 1.1, -5670, 7, 3.2, 5, 0.53, rib(rgb(170, 172, 168)));
  for (const [x, z] of [[709, -5668], [713, -5661]]) k.tube('metal', x, z, 1.4, H - 1.1, H + 1.1, L(rgb(186, 188, 190)), 16), k.tube('metal', x, z, 0.4, H + 1.1, H + 2, L(DARK), 8);
  k.detail(() => { const f = k.faces(M)[0]; for (let i = 0; i < 9; i++) k.box('metal', 772 - i * 3.1, H - 0.9, -5706 - i * 1.5 + 6, 1, 0.9, 2.2, 0.46, L(rgb(46, 54, 70), 0.3, 0.3)); void f; });
  // the stair tower, its street side all dark glass
  const T: V2[] = [[754.05, -5663.95], [745.95, -5668.05], [750.1, -5676.45], [758.4, -5672.5]];
  for (const f of k.faces(T)) { if (f.n[0] > 0.6) { f.box('metal', 0, 1.1, 0, 29.6, 0, 0.95, rib(CREAM)), f.box('metal', f.len - 1.1, f.len, 0, 29.6, 0, 0.95, rib(CREAM)), f.glass(1.1, f.len - 1.1, 5, 28.4, 0.8, { nu: 6, nv: 13, col: rgb(44, 50, 54), line: 0.06, use: 0 }), f.rect('metal', 1.1, f.len - 1.1, 28.4, 29.6, 0.95, rib(CREAM)), k.quad('metal', f.at(0, 29.6, 0), f.at(f.len, 29.6, 0), f.at(f.len, 29.6, 0.95), f.at(0, 29.6, 0.95), rib(CREAM)); } else f.rect('metal', 0, f.len, H - 1.2, 29.6, 0, rib(CREAM)); }
  k.cap('metal', T, 29.6, L(CREAM, 1.5, 1.5));
  // the porch: a broad dark roof on posts over the drive, lamps under it, ramp and steps
  const Q = wall(k, [752.6, -5659.9], [760.2, -5675.2]), W = Q.len, dk = L(rgb(56, 50, 48), 0.3, 0);
  Q.box('metal', 0, W, 3.7, 4.75, 0.4, 8.4, L(rgb(50, 46, 46), 1.2, 0)), Q.rect('metal', 0, W, 4.1, 4.5, 8.42, L(rgb(110, 50, 38)));
  for (const u of [0.6, W - 0.6]) for (const d of [3.4, 7.8]) Q.box('metal', u - 0.22, u + 0.22, -0.5, 3.7, d - 0.22, d + 0.22, L(rgb(70, 66, 64)), true);
  entry(k, Q, 3.2, W - 3.2, 3.6, 0.5, 11), Q.rect('metal', 0, 3.2, 0, 3.7, 0.5, dk), Q.rect('metal', W - 3.2, W, 0, 3.7, 0.5, dk);
  k.detail(() => {
    for (let i = 0; i < 4; i++) for (const d of [3, 6]) Q.box('lamp', 2.4 + i * 4, 2.8 + i * 4, 3.66, 3.7, d, d + 0.4, { col: rgb(255, 240, 214) }, true);
    Q.letters('eunpyeong_mirae', W / 2, 3.95, 0.5, { col: rgb(200, 196, 184), d: 8.43, t: 0.06, night: 1.1 });
    Q.box('stone', 3, W - 3, -0.5, 0.02, 0.5, 2.6, L(FOOT, 0.6, 0.6)), Q.box('conc', -3.5, -0.2, -0.5, 1, 2.5, 2.8, L(rgb(150, 150, 146), 1.5, 0)), rail(k, Q, [[-3.4, 0, 3.3], [-0.3, 0, 3.3]], 0.95, L(rgb(168, 170, 172)), 2);
    cctv(Q, 0.9, 3.3, 0.5), cctv(Q, W - 1, 3.3, 0.5);
    for (let i = 0; i < 5; i++) { const p = Q.xz(-4 - i * 1.6, 1 + (i % 2)); k.shrub(p[0], -0.15, p[1], 0.75, 60 + i); const q = Q.xz(W + 1.5 + i * 1.5, 1 + (i % 2)); k.shrub(q[0], -0.15, q[1], 0.7, 80 + i); }
  });
  for (const [u, d, h] of [[-7, 4.5, 8.5], [W + 7.5, 5, 9.5], [W + 12, 3, 8]] as const) { const p = Q.xz(u, d); k.pine(p[0], -0.1, p[1], h, Math.round(u + 20)); }
  // the low wing at the far end
  const A: V2[] = [[708.85, -5657.85], [705.3, -5652.15], [700.8, -5643.4], [722.8, -5632.45], [728.9, -5646.9]];
  for (const f of k.faces(A)) { if (f.n[1] < -0.3 && f.len > 15) continue; const n = Math.floor(f.len / 2.6), hs: Hole[] = []; for (const y of [1.2, 5.2]) for (let j = 0; j < n; j++) hs.push({ u0: (j + 0.14) * (f.len / n), u1: (j + 0.86) * (f.len / n), y0: y, y1: y + 1.9 }); f.wall('metal', 0, f.len, -1.2, 9.2, hs, rib(CREAM)), glaze(k, f, 'metal', hs, rib(CREAM)); }
  lid(k, A, 9.2, CREAM, [[7, -6, 3]]);
}

/** Windows lying side by side in orange or grey boards: `rows` of [y, height], each w long. */
function slots(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, rows: number[], w: number, c: RGB, seed: number, h = 1.35, d = 0) {
  const R = rng(seed), l = L(c, 1.5, 0.42), hs: Hole[] = [];
  for (const y of rows) for (let u = u0 + 0.9 + R() * 0.6; u + w < u1 - 0.5; u += w + 1.3 + (R() < 0.2 ? 1.5 : 0)) hs.push({ u0: u, u1: u + w, y0: y, y1: y + h });
  f.wall('metal', u0, u1, y0, y1, hs, l, d), glaze(k, f, 'metal', hs, l, 0.32, { d, nu: Math.round(w / 1.1), col: rgb(74, 100, 100) });
  k.detail(() => { for (const q of hs) f.frame(q, d - 0.03, 0.06, 0.05, L(rgb(70, 44, 36))); });
}
const storeys = (n: number, y: number, fh: number) => Array.from({ length: n }, (_, i) => y + i * fh);
/** 상상청: an orange row of five storeys dug into the slope, a taller part in its middle, the white and mint wall of the bridge climbing before it. */
export function sangsang(k: Kit) {
  const r: V2[] = [[827.4, -5668.65], [848.4, -5710.25], [850.85, -5708.85], [852.45, -5712], [858.65, -5710.95], [866.15, -5704.05], [864.65, -5701.1], [873.7, -5696.6], [852.75, -5655.8], [846.95, -5657.2], [831.45, -5627], [823.95, -5630.85], [826.2, -5635.45], [818.95, -5639.05], [831.95, -5664.8]], H = 19.4;
  for (const f of k.faces(r)) {
    if (f.len < 7) { f.rect('metal', 0, f.len, -2, H, 0, L(ORANGE, 1.5, 0.42)); continue; }
    const grey = f.len < 30 && f.n[0] < -0.4;
    slots(k, f, 0, f.len, -2, H, storeys(5, 1.4, 3.75), f.len > 30 ? 3.5 : 2.6, grey ? GREY : ORANGE, 30 + Math.round(f.len));
    k.detail(() => { pipe(k, f, 0.5, 0, H - 0.5, L(shade(ORANGE, 0.7))); if (f.n[0] > 0) for (let i = 0; i < 4; i++) louvre(f, 3 + i * 6, 4.4 + i * 6, 15.9, 16.7, L(rgb(120, 122, 122)), 0.01); });
  }
  lid(k, r, H, ORANGE, [[10, -9, 5]]);
  const w = wall(k, [848.4, -5710.25], [827.4, -5668.65]), up: V2[] = [w.xz(20, -1.4), w.xz(46, -1.4), w.xz(46, -18), w.xz(20, -18)];
  for (const f of k.faces(up)) slots(k, f, 0, f.len, H - 1.1, 27, storeys(2, H + 1.2, 3.5), 3.3, f.n[0] > 0.5 || f.len < 20 ? GREY : ORANGE, 77);
  lid(k, up, 27, ORANGE, [[9, -7, 4]]);
  const nf = k.faces(up).find((f) => f.n[0] < -0.6)!;
  nf.letters('eunpyeong_sangsang', 4.6, 24.4, 1.5, { col: rgb(206, 208, 206), d: 0.06, t: 0.16, night: 1.1 }), k.detail(() => nf.letters('eunpyeong_sangsang_en', 4.6, 23.6, 0.42, { col: rgb(206, 208, 206), d: 0.06, t: 0.05, night: 0.9 }));
  // the wall before it: white boards and mint glass by turns, its head rising like a stair, a blue frame round the way in
  const R = rng(9), cols = [WHITE, MINT, WHITE, GREY, MINT], top = (u: number) => 4.4 + Math.max(0, Math.min(1, (u - 17) / 16)) * 4.6;
  for (let u = 4, i = 0; u < 45; i++) { const q = Math.min(45, u + 0.7 + R() * 0.9), c = cols[Math.floor(R() * 5)]; if (q > 27 && u < 34) { u = q; continue; } w.plate(c === MINT ? 'metal' : 'metal', [[u, -1], [q, -1], [q, top(q)], [u, top(u)]], 0, 0.5, c === MINT ? L(shade(MINT, 0.8), 0, 1.2) : L(c, 0, 2.4)); u = q; }
  w.box('metal', 27, 34, 4, top(30), 0, 0.5, L(WHITE, 1.2, 0), true);
  const blue = L(rgb(38, 66, 122));
  for (const [a, b, y0, y1] of [[27, 27.5, 0, 4], [33.5, 34, 0, 4], [27.5, 33.5, 3.4, 4]] as const) w.box('metal', a, b, y0, y1, 0, 0.9, blue, true);
  entry(k, w, 27.5, 33.5, 3.4, 0.05, 5);
  k.detail(() => { w.wire('metal', Array.from({ length: 11 }, (_, i) => [17 + i * 1.8, top(17 + i * 1.8) + 0.9, 0.25]), 0.05, L(rgb(168, 60, 44))); for (let i = 0; i < 11; i++) w.box('metal', 17 + i * 1.8 - 0.02, 17 + i * 1.8 + 0.02, top(17 + i * 1.8), top(17 + i * 1.8) + 0.9, 0.22, 0.28, L(rgb(168, 60, 44))); });
  lights(k, w, [[14, 7], [20, 9], [26, 7.5], [35, 8], [39, 10]]);
}
/** The square lights of the court: dark posts with a strip of white light down each side. */
function lights(k: Kit, f: Face, at: [number, number][]) {
  for (const [u, d] of at) { const p = f.xz(u, d); k.box('metal', p[0], -0.6, p[1], 0.14, 4.3, 0.14, 0.46, L(rgb(58, 60, 62)), false); k.detail(() => { for (const e of [0, Math.PI / 2]) k.box('lamp', p[0], 1.5, p[1], 0.145, 1.9, 0.07, 0.46 + e, { col: rgb(246, 244, 236) }); }); }
}
/** 연수동: two white storeys, over them a grey box of two more, windows here and there. */
export function yeonsu(k: Kit) {
  const r: V2[] = [[830.25, -5690.45], [826.95, -5689.2], [810.05, -5696.15], [804.75, -5699.7], [807.75, -5712.1], [816.3, -5709.7], [833.1, -5702.6], [834.9, -5700.45]], R = rng(55);
  for (const f of k.faces(r)) {
    const lo: Hole[] = [], hi: Hole[] = [];
    for (let u = 1.1; u < f.len - 1.6; u += 2.7) { if (R() < 0.8) lo.push({ u0: u, u1: u + 1.05, y0: 4.6, y1: 6.5 }); if (R() < 0.8) hi.push({ u0: u + 0.5, u1: u + 1.55, y0: 8.7, y1: 10.9 }); if (R() < 0.6) hi.push({ u0: u, u1: u + 1.05, y0: 12.2, y1: 13.9 }); }
    f.wall('metal', 0, f.len, -1.5, 7.6, lo, L(WHITE, 1.2, 0)), glaze(k, f, 'metal', lo, L(WHITE));
    k.faces(r);
    f.wall('metal', -0.2, f.len + 0.2, 7.6, 15.2, hi, rib(GREY, 0.5), 0.5), glaze(k, f, 'metal', hi, rib(GREY), 0.4, { d: 0.5 });
    k.quad('metal', f.at(0, 7.6, 0), f.at(f.len, 7.6, 0), f.at(f.len, 7.6, 0.5), f.at(0, 7.6, 0.5), L(shade(GREY, 0.7))), k.quad('metal', f.at(0, 15.2, 0.5), f.at(f.len, 15.2, 0.5), f.at(f.len, 15.2, -0.3), f.at(0, 15.2, -0.3), L(GREY));
    k.detail(() => { for (const h of [...lo, ...hi]) f.frame(h, (h.y0 > 7.6 ? 0.5 : 0) - 0.14, 0.05, 0.05, L(DARK), { u: [(h.u0 + h.u1) / 2] }); });
    if (f.len > 15 && f.n[1] > 0) { const a = f.len - 7; f.box('metal', a, a + 5.4, 3.1, 3.5, 0, 1.6, L(rgb(38, 66, 122)), true), f.rect('metal', a, a + 0.3, 0, 3.1, 0.3, L(rgb(38, 66, 122))), f.rect('metal', a + 5.1, a + 5.4, 0, 3.1, 0.3, L(rgb(38, 66, 122))); entry(k, f, a + 0.3, a + 5.1, 3.1, 0.05, 19); for (let u = 1.2; u < a - 2; u += 2.6) f.glass(u, u + 1.8, 0.9, 3, 0.02, { nu: 2, nv: 1, col: PANE, line: 0.05, use: 1 }); k.detail(() => { for (let i = 0; i < 7; i++) { const p = f.xz(1 + i * 1.7, 1.2); k.shrub(p[0], -0.3, p[1], 0.5, 200 + i); } }); }
  }
  lid(k, r, 15.2, GREY, [[6, -6, 3]]);
}
/** 연결동: a band of two storeys on round white columns, bent round a court: strips of white board, mint board and glass, two grey boxes looking out of it. */
export function bridge(k: Kit) {
  const r: V2[] = [[828.65, -5655.25], [823.15, -5656.5], [815.15, -5656.4], [805.25, -5634.4], [818.95, -5628.1], [814.1, -5618], [792.1, -5629.4], [802.75, -5667.5], [835.9, -5670.5]], U = 4.7, H = 12, R = rng(4);
  for (const f of k.faces(r)) {
    f.rect('metal', 0, f.len, U, U + 0.3, 0.02, L(WHITE)), f.rect('metal', 0, f.len, H - 0.5, H, 0.02, L(WHITE, 1.2, 0));
    const outer = f.len > 20, box: [number, number][] = outer ? (f.len > 36 ? [[9, 14.5], [27, 32]] : [[f.len - 12, f.len - 6]]) : [];
    for (let u = 0; u < f.len - 0.01; ) {
      const q = Math.min(f.len, u + 0.45 + R() * 0.75), t = R();
      if (box.some(([a, b]) => q > a && u < b)) { u = q; continue; }
      if (t < 0.34) f.glass(u, q, U + 0.3, H - 0.5, -0.06, { nu: 1, nv: 2, col: rgb(50, 62, 66), line: 0.04, use: 0 });
      else f.rect('metal', u, q, U + 0.3, H - 0.5, t < 0.72 ? 0 : -0.03, L(t < 0.72 ? WHITE : t < 0.92 ? MINT : GREY, 0, 2.4));
      u = q;
    }
    for (const [a, b] of box) { f.box('metal', a - 0.2, b + 0.2, U - 0.1, H - 0.4, 0, 1.3, rib(GREY, 0.4), true); const h: Hole = { u0: a + 0.5, u1: b - 0.5, y0: U + 2.6, y1: H - 1.7 }; f.rect('metal', h.u0, h.u1, h.y0, h.y1, 1.31, L(rgb(20, 22, 24))), f.glass(h.u0 + 0.2, h.u1 - 0.2, h.y0 + 0.2, h.y1 - 0.15, 1.33, { nu: 4, nv: 1, col: rgb(38, 48, 52), line: 0.04, use: 0 }), k.detail(() => { f.box('metal', h.u0, h.u1, h.y0 - 0.05, h.y0 + 0.3, 1.3, 1.6, L(DARK)); for (let i = 0; i < 7; i++) { const p = f.at(h.u0 + 0.4 + i * 0.65, h.y0 + 0.25, 1.45); k.shrub(p[0], p[1], p[2], 0.25, 320 + i); } }); }
    if (!outer) continue;
    for (let u = 1.6; u < f.len; u += 6.6) { const p = f.xz(u, -1.1); k.tube('conc', p[0], p[1], 0.42, -1.5, U, L(rgb(192, 192, 188)), 16); }
    fitOut(k, f, 7, f.len - 4, 0.1, 4.2, -6.2, ['lobby', 'cafe', 'books'], 14), f.rect('metal', 0, 7, 0, U, -6.2, L(GREY, 0.5, 0)), f.rect('metal', f.len - 4, f.len, 0, U, -6.2, L(GREY, 0.5, 0)), f.rect('metal', 7, f.len - 4, 4.2, U, -6.2, L(DARK));
    k.detail(() => { for (let i = 0; i < Math.floor((f.len - 3) / 2.5); i++) for (const e of [0.15, 1.05]) f.box('conc', 1.7 + i * 2.5 + e, 1.7 + i * 2.5 + e + 0.7, -0.02, 0.1, -3, -2.85, L(rgb(44, 44, 46))); for (let i = 0; i <= Math.floor((f.len - 3) / 2.5); i++) f.box('conc', 1.6 + i * 2.5, 1.7 + i * 2.5, -0.1, 0.03, -3, 1.6, L(rgb(190, 190, 184))); for (let u = 4; u < f.len; u += 5) f.box('lamp', u, u + 1.2, U - 0.05, U - 0.02, -3.4, -3.2, { col: rgb(255, 244, 222) }, true); });
  }
  k.cap('metal', r, U, L(rgb(150, 152, 150), 1.5, 1.5), true), lid(k, r, H, WHITE);
  k.cap('stone', r, 0.04, L(rgb(136, 134, 128), 0.6, 0.3, 0.5));
  const s = wall(k, [802.75, -5667.5], [792.1, -5629.4]);
  s.letters('eunpyeong_bridge', s.len - 3, H - 2, 1.2, { col: rgb(118, 58, 44), d: 0.06, t: 0.16, day: 0.05, night: 1 }), k.detail(() => s.letters('eunpyeong_bridge_en', s.len - 3, H - 2.7, 0.4, { col: rgb(118, 58, 44), d: 0.06, t: 0.05, night: 0.8 }));
  lights(k, s, [[6, 4.5], [14, 6], [22, 4.5], [30, 6]]);
}
/** 공유동: seven storeys, grey boards to the court with an orange head and bays of mint glass, orange with rows of windows to the lane. */
export function gongyu(k: Kit) {
  const r: V2[] = [[806.75, -5605.9], [816.15, -5624.4], [849.7, -5607.9], [845.25, -5599.7], [840.05, -5589.3]], H = 27.2, rows = storeys(7, 1.4, 3.75);
  const w = wall(k, [816.15, -5624.4], [806.75, -5605.9]), l = rib(GREY, 0.42), W = w.len;
  // the court side
  const hs: Hole[] = [{ u0: 2, u1: 3, y0: 20.2, y1: 21.6 }, { u0: 2, u1: 3, y0: 16.4, y1: 17.8 }, { u0: 2, u1: 3, y0: 12.6, y1: 14 }, { u0: 6.4, u1: 8, y0: 12.8, y1: 22.5 }, { u0: 5, u1: 15.6, y0: 4.6, y1: 12 }, { u0: 11.2, u1: 17.6, y0: 22.3, y1: 23.5 }];
  w.wall('metal', 0, W, 3.9, H, hs, l);
  glaze(k, w, 'metal', hs.slice(0, 3), l), glaze(k, w, 'metal', [hs[3]], l, 0.2, { nu: 2, nv: 5, col: rgb(78, 120, 118) }), glaze(k, w, 'metal', [hs[4]], l, 0.15, { nu: 8, nv: 4, col: rgb(86, 124, 112) });
  for (let i = 0; i < 2; i++) w.rect('metal', 5, 15.6, 6.4 + i * 3.7, 7.5 + i * 3.7, -0.12, L(MINT, 1.3, 0));
  w.plate('metal', [[10.4, 20.9], [W, 20.9], [W, H], [10.4, H]], 0, 0.14, L(ORANGE, 1.5, 0.42)), w.glass(11.2, 17.6, 22.3, 23.5, 0.16, { nu: 5, nv: 1, col: rgb(70, 92, 92), line: 0.05, use: 0 });
  w.letters('eunpyeong_gongyu', 15.6, 24.6, 1.35, { col: rgb(200, 202, 198), d: 0.17, t: 0.16, night: 1.1 }), k.detail(() => w.letters('eunpyeong_gongyu_en', 15.6, 23.95, 0.4, { col: rgb(200, 202, 198), d: 0.17, t: 0.05, night: 0.9 }));
  leaf(w, 'eunpyeong_banner', 10.4, 16.8, 13.6, 20, 0.08, 0.15), w.rect('metal', 0, W, -1.5, 3.9, -0.3, L(shade(MINT, 0.85), 1.1, 0)), entry(k, w, 3, 9, 3.2, -0.25, 23), k.quad('metal', w.at(0, 3.9, -0.3), w.at(W, 3.9, -0.3), w.at(W, 3.9, 0), w.at(0, 3.9, 0), L(DARK));
  for (let u = 10; u < W - 2; u += 2.2) w.glass(u, u + 1.7, 0.6, 3.1, -0.27, { nu: 2, nv: 1, col: PANE, line: 0.05, use: 0 });
  // the lane side and the back
  for (const f of k.faces(r)) { if (f.n[0] < -0.7 && f.len > 18) continue; if (f.len < 8) { f.rect('metal', 0, f.len, -3, H, 0, L(ORANGE, 1.5, 0.42)); continue; } slots(k, f, 0, f.len, -3, H, rows, 3.3, f.n[1] > 0.4 ? ORANGE : GREY, 60); k.detail(() => { pipe(k, f, 0.4, 0, H - 0.4, L(shade(ORANGE, 0.7))), pipe(k, f, f.len - 0.5, 0, H - 0.4, L(shade(ORANGE, 0.7))); }); }
  lid(k, r, H, ORANGE, [[12, -9, 6]]);
  k.box('metal', 832, H - 1.1, -5604, 5, 3.6, 4, 0.46, rib(GREY));
  k.detail(() => { for (let i = 0; i < 3; i++) { const p = w.xz(4 + i * 5.5, 3); k.tube('conc', p[0], p[1], 0.05, -0.6, 2.2, L(rgb(96, 84, 70)), 6), k.shrub(p[0], 1.7, p[1], 1, 410 + i), k.shrub(p[0], 2.6, p[1], 0.7, 420 + i); } for (let i = 0; i < 6; i++) { const p = w.xz(2 + i * 3, 5); bollard(k, p[0], -0.5, p[1], { h: 1.1 }); } });
}

/** 서울기록원: a podium of grey brick under a block banded in white, and at its corner a wedge of glass beside broad red steps that climb to the roof garden. */
export function archive(k: Kit) {
  const O: V2 = [797.8, -5583.4], c = 0.8951, s = 0.4459, q = (u: number, v: number): V2 => [O[0] + c * u - s * v, O[1] + s * u + c * v], F = (u0: number, v0: number, u1: number, v1: number) => wall(k, q(u0, v0), q(u1, v1));
  const BR = L(rgb(122, 118, 112), 0.42, 0.11, 0.5), ST = L(rgb(150, 148, 142), 1.2, 0.6), WH = rgb(182, 181, 176), P = 8.2, HT = 24.6;
  // the podium, its two roofs planted
  const pod: V2[] = [q(22, 0), q(78.3, 0), q(78.3, 52), q(69, 52), q(69, 58.3), q(44, 58.3), q(44, 24.6), q(22, 24.6)];
  for (const f of k.faces(pod)) {
    const n = Math.floor(f.len / 6), hs: Hole[] = [];
    if (f.len > 14) for (let i = 0; i < n; i++) hs.push({ u0: (i + 0.3) * (f.len / n), u1: (i + 0.72) * (f.len / n), y0: 1.2, y1: 3.6 });
    f.wall('brick', 0, f.len, -2, P, hs, BR), glaze(k, f, 'brick', hs, BR, 0.35);
    f.box('stone', -0.1, f.len + 0.1, P - 0.25, P, -0.3, 0.12, ST);
    k.detail(() => { for (let u = 2; u < f.len; u += 4) f.wash(u - 1.4, u + 1.4, 0.2, 4.5, 0.03, rgb(120, 84, 44)); });
  }
  k.cap('stone', pod, P - 0.3, L(rgb(132, 128, 118), 0.6, 0.6));
  for (const [u0, v0, u1, v1] of [[26, 15, 43, 23.5], [30, 2, 44, 6]]) { k.cap('conc', [q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1)], P - 0.1, L(rgb(70, 82, 50))); k.detail(() => { for (let i = 0; i < 12; i++) { const p = q(u0 + 1 + ((i * 5.3) % (u1 - u0 - 2)), v0 + 1 + ((i * 2.7) % (v1 - v0 - 1.5))); k.shrub(p[0], P - 0.15, p[1], 0.55, 500 + i); } }); }
  // the block: six bands of white louvres, dark glass between them
  const B: V2[] = [q(46, 4), q(77, 4), q(77, 50), q(68, 50), q(68, 56), q(46, 56)];
  for (const f of k.faces(B)) {
    f.rect('metal', 0, f.len, P - 0.5, HT - 1, 0, L(rgb(70, 76, 80), 1.3, 0));
    for (let i = 0; i < 5; i++) { const y = P + 0.2 + i * 3.1; f.glass(0.3, f.len - 0.3, y, y + 1, 0.02, { nu: Math.max(1, Math.round(f.len / 1.3)), nv: 1, col: rgb(52, 62, 68), line: 0.04, use: 0 }); f.box('metal', -0.35, f.len + 0.35, y + 1, y + 2.9, 0, 0.35, L(WH, 0, 0), true); k.detail(() => { for (let j = 0; j < 6; j++) f.box('metal', -0.38, f.len + 0.38, y + 1.06 + j * 0.31, y + 1.24 + j * 0.31, 0.35, 0.42, L(rgb(192, 191, 186))); }); }
    f.box('metal', -0.35, f.len + 0.35, HT - 1, HT, 0, 0.35, L(WH, 2.4, 0), true);
  }
  lid(k, B, HT, WH, [[14, -14, 6], [30, -16, 5]]);
  const north = F(77, 4, 46, 4); north.letters('eunpyeong_archive', 8, HT - 0.85, 0.62, { col: rgb(60, 64, 68), d: 0.37, t: 0.08, day: 0, night: 0.9 });
  // the red steps from the court up to the podium's roof, a wall of rubble on their far side, lamps let into them
  const n = 26, wood = L(rgb(94, 40, 38), 0.14, 0);
  for (let i = 0; i < n; i++) { const u = (i * 27) / n, y = ((i + 1) * (P - 0.3)) / n, a = F(u, 0.6, u, 8.6).a, b = F(u, 0.6, u, 8.6).b, f = new Face(k, a, b); f.rect('metal', 0, 8, y - (P - 0.3) / n, y, 0, L(rgb(74, 32, 32))); k.quad('metal', [...[a[0], y, a[1]]] as never, [b[0], y, b[1]], [b[0] + c * (27 / n), y, b[1] + s * (27 / n)], [a[0] + c * (27 / n), y, a[1] + s * (27 / n)], wood); if (i % 2) k.detail(() => { for (const v of [1.3, 3.1, 4.9]) f.box('lamp', v, v + 0.3, y - 0.12, y - 0.06, 0, 0.02, { col: rgb(255, 214, 150) }); }); }
  for (const v of [0, 8.6]) { const f = F(0, v, 27, v), g = F(27, v, 0, v), y = (u: number) => 1.1 + (u * (P - 0.3)) / 27; f.plate('stone', [[0, -1.5], [27, -1.5], [27, y(27)], [0, y(0)]], v ? -0.2 : 0, v ? 0 : 0.35, L(rgb(118, 116, 112), 0.4, 0.2, 0.6)), g.plate('stone', [[0, -1.5], [27, -1.5], [27, y(0)], [0, y(27)]], v ? 0 : -0.35, v ? 0.2 : 0, L(rgb(118, 116, 112), 0.4, 0.2, 0.6)); }
  // the wedge: glass two storeys and more, its roof falling to the steps
  const gl = rgb(92, 104, 110), W0 = F(0, 9, 0, 24.6), y0 = 8.6, y1 = 12.6, fr = L(rgb(64, 68, 72));
  const pane = (f: Face, ya: number, yb: number, open: [number, number] | null) => { const m = Math.round(f.len / 1.75); for (let i = 0; i < m; i++) { const a = (f.len * i) / m, b = (f.len * (i + 1)) / m, t = (u: number) => ya + ((yb - ya) * u) / f.len; if (!(open && b > open[0] && a < open[1])) f.glass(a, b, 0.25, 3.2, 0, { nu: 1, nv: 1, col: gl, line: 0.03, use: 3 }); f.glass(a, b, 3.2, 5.9, 0, { nu: 1, nv: 1, col: gl, line: 0.03, use: 3 }); const Y = [5.9, 5.9, t(b), t(a)]; k.quad('glass', f.at(a, Y[0]), f.at(b, Y[1]), f.at(b, Y[2]), f.at(a, Y[3]), { col: shade(gl, 1.05), aux: [-0.03, 0.02, 3] }, [[i, 2], [i + 1, 2], [i + 1, 4], [i, 4]]); k.detail(() => f.box('metal', a - 0.025, a + 0.025, 0.2, t(a), 0, 0.09, fr)); } f.rect('metal', 0, f.len, -1.5, 0.25, 0.02, L(rgb(110, 110, 108), 1.5, 0)); k.detail(() => { for (const y of [3.2, 5.9, 8]) f.box('metal', 0, f.len, y - 0.03, y + 0.03, 0, 0.08, fr); }); };
  pane(W0, y0, y1, [9.2, 14.8]), pane(F(0, 24.6, 22, 24.6), y1, y1, null), pane(F(22, 9, 0, 9), y0, y0, null);
  k.quad('metal', W0.at(0, y0, 0.2), W0.at(W0.len, y1, 0.2), [q(22, 24.6)[0], y1, q(22, 24.6)[1]], [q(22, 9)[0], y0, q(22, 9)[1]], L(rgb(96, 110, 122), 1.4, 1.4));
  { const f = F(22, 24.6, 22, 9); f.plate('metal', [[0, P - 0.5], [f.len, P - 0.5], [f.len, y0], [0, y1]], -0.05, 0, L(rgb(96, 100, 104), 1.2, 0)); }
  // its door in a dark box, with the name on its edge; the stand of steps inside is seen through the glass
  const db = L(rgb(48, 50, 54), 1.5, 0);
  W0.box('metal', 9, 15, 3.1, 3.75, 0, 2.4, db, true), W0.box('metal', 9, 9.3, -0.5, 3.1, 0, 2.2, db), W0.box('metal', 14.7, 15, -0.5, 3.1, 0, 2.2, db), entry(k, W0, 9.3, 14.7, 3.1, 0.1, 31);
  W0.letters('eunpyeong_archive', 11, 3.8, 0.62, { col: rgb(70, 74, 78), d: 2.2, t: 0.08, day: 0, night: 1 });
  k.detail(() => {
    for (const [u, w] of [[9.1, 0.8], [10, 0.5]] as const) notice(k, W0, u, 1.4, w, 1.1, 2.3);
    // pines and cones of yew in the bed before the glass, a great poster in a frame, flags of stone, benches
    for (let i = 0; i < 4; i++) { const p = W0.xz(1 + i * 2, 1.2); k.tube('conc', p[0], p[1], 0.3, -0.3, 0.5, L(rgb(60, 78, 48)), 7), k.tube('conc', p[0], p[1], 0.18, 0.5, 1.5, L(rgb(64, 84, 50)), 7); }
    const po = W0.xz(-6, 7), pf = new Face(k, [po[0], po[1]], [po[0] - s * 2.6, po[1] + c * 2.6]); pf.box('metal', -0.1, 2.7, -0.5, 3.6, -0.12, 0.05, db, true), leaf(pf, 'eunpyeong_archposter', 0, 2.6, 0.3, 3.5, 0.07, 0.3);
    W0.box('stone', -1, 8, -0.5, 0.4, 0.5, 2.2, L(rgb(150, 148, 142), 1.4, 0));
    for (let i = 0; i < 2; i++) W0.box('metal', 18 + i * 3, 20 + i * 3, 0.38, 0.46, 2, 2.5, L(rgb(120, 92, 66), 0.12, 0), true);
  });
  for (const [u, d, h] of [[3.6, 1.4, 4.2], [6.6, 1.5, 3.6], [1, 1.3, 3.2]] as const) { const p = W0.xz(u, d); k.pine(p[0], 0.1, p[1], h, Math.round(u * 7)); }
}
void G, void room, void outward;
