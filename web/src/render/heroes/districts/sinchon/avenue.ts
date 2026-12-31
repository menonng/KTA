// 충정로 and the 신촌 plaza: the pension office, the white block at the bend, the green glass insurer, the terracotta tower, the blue annexe.
import { Face, outward, rgb, rng, shade, type Hole, type Kit, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { plant } from '../../station';
import { DARK, L, roofGear } from './parts';
import { grid, spread } from './towers';

const face = (k: Kit, a: V2, b: V2, c: V2) => { const f = new Face(k, a, b); return f.n[0] * (a[0] - c[0]) + f.n[1] * (a[1] - c[1]) > 0 ? f : new Face(k, b, a); };
/** A measure along a face that starts at the end where `p` is. */
const along = (f: Face, p: V2) => (Math.hypot(f.a[0] - p[0], f.a[1] - p[1]) < 1.5 ? (m: number) => m : (m: number) => f.len - m);
const span = (M: (m: number) => number, a: number, b: number) => [Math.min(M(a), M(b)), Math.max(M(a), M(b))] as const;

/** The pension office: blue glass and white bands in steps on a foot of pale granite, a stone gateway three storeys high in the middle. */
export function pensionHouse(k: Kit) {
  const R: V2[] = [[3462.75, -528.3], [3447.15, -497], [3445.9, -496.65], [3422.65, -507.9], [3422.5, -509.6], [3437.65, -540.35], [3439.25, -540.8], [3462.2, -529.55]];
  const C: V2 = [3442, -518], ring = outward([R[0], R[2], R[3], R[4], R[5], R[6]]), y0 = 10.2, h = 3.86, n = 14, T = y0 + n * h, H = 68.8;
  const stone = L(rgb(188, 187, 182), 1.5, 0.75), pale = L(rgb(202, 204, 206), 1.45, 0.86), blue = rgb(108, 124, 144), grey = rgb(118, 134, 144), line = L(rgb(66, 80, 98)), dark = L(rgb(56, 58, 60)), r = rng(4);
  const w4 = face(k, R[4], R[5], C), w2 = face(k, R[2], R[3], C), w0 = face(k, R[0], R[2], C), w6 = face(k, R[6], R[0], C);
  const F = along(w4, R[5]);
  const glassy = (f: Face, a: number, b: number, col = blue) => { f.glass(a, b, y0, T, 0, { nu: Math.round((b - a) / 1.45), nv: n * 2, col, line: 0.03, dark: true, use: 0 }); for (let j = 1; j < n; j++) f.rect('metal', a, b, y0 + j * h - 0.06, y0 + j * h + 0.06, 0.02, line); };
  // the street front: mostly glass; white panels step in from both edges, never the same length twice
  glassy(w4, 0, w4.len);
  for (let j = 0; j < n; j++) {
    const y = y0 + j * h + (j ? 0 : 2.9), L1 = [6.4, 3.2, 4.8, 2.2, 6.4, 3.2, 1.6, 4.8, 3.2, 6.4, 2.2, 4.8, 3.2, 6.4][j], L2 = [0, 3.2, 1.6, 4.8, 3.2, 1.6, 4.8, 3.2, 6.4, 3.2, 4.8, 3.2, 6.4, 8][j];
    w4.box('metal', ...span(F, 0, L1), y, y + 1.5, 0, 0.09, pale);
    if (L2) w4.box('metal', ...span(F, 34.28 - L2, 34.28), y, y + 1.5, 0, 0.09, pale);
    w4.rect('metal', ...span(F, 1.4, 2.8), y + 1.55, y + h - 0.1, 0.05, L(rgb(58, 62, 70), 0, 0.12));
  }
  // the other sides: bands right across, windows between
  for (const f of [w2, w0, w6]) {
    glassy(f, 0, f.len, f === w2 ? blue : grey);
    for (let j = 0; j < n; j++) f.box('metal', 0, f.len, y0 + j * h, y0 + j * h + 1.62, 0, 0.1, pale);
    k.detail(() => { for (let j = 0; j < n; j++) for (let u = 1.45; u < f.len; u += 1.45) if (r() < 0.12) f.box('metal', u, u + 1.3, y0 + j * h + 2.7, y0 + j * h + 3.7, 0, 0.18, L(rgb(70, 86, 100))); });
  }
  for (const f of k.faces(ring)) if (f.len < 4) { f.rect('metal', 0, f.len, 0, T, 0, pale); for (let j = 0; j < n; j++) f.glass(0, f.len, y0 + j * h + 1.62, y0 + (j + 1) * h, 0.03, { nu: 1, nv: 1, col: blue, line: 0.05, dark: true, use: 0 }); }
  // the blind crown with the name
  k.block('metal', ring, T, H, pale);
  for (const f of k.faces(ring)) f.box('metal', 0, f.len, H - 0.3, H + 0.1, -0.3, 0.12, L(shade(rgb(202, 204, 206), 0.9)));
  k.roof('metal', ring, H + 0.1, 1.2, 0.3, pale, L(rgb(126, 128, 126)));
  plant(k, [[3430, -512], [3446, -504], [3456, -526], [3440, -534]], H - 1.1, 12);
  w2.letters('cj_pension' as never, w2.len * 0.52, T + 2.2, 2.2, { col: rgb(66, 84, 118), d: 0.05, t: 0.25, day: 0.03, night: 1 });
  // the foot: rusticated granite, a moulded cornice, tall shop windows with small square ones over them
  const bays = (f: Face, M: (m: number) => number, list: number[], a: number, b: number) => {
    const hs: Hole[] = [];
    for (const m of list) { const [u0, u1] = span(M, m - 0.88, m + 0.88); hs.push({ u0, u1, y0: 0.9, y1: 5.0 }, { u0, u1, y0: 7.0, y1: 8.5 }); }
    const [p, q] = span(M, a, b);
    f.wall('stone', p, q, 0, 9.4, hs, stone);
    for (const [i, o] of hs.entries()) {
      f.reveal('stone', o, 0.35, stone);
      if (i % 2) f.glass(o.u0, o.u1, o.y0, o.y1, -0.3, { nu: 2, nv: 1, col: rgb(86, 108, 132), line: 0.05, dark: true, use: 0 });
      else fitOut(k, f, o.u0, o.u1, o.y0, o.y1, -0.3, [i < 6 && f === w4 ? 'cafe' : 'office'], 20 + i, rgb(198, 186, 164)), f.frame(o, -0.28, 0.08, 0.08, dark, { y: [o.y1 - 1] });
    }
    for (let i = 0; i + 1 < list.length; i++) { const m = (list[i] + list[i + 1]) / 2; f.box('stone', ...span(M, m - 0.42, m + 0.42), 0.6, 9.4, 0, 0.14, stone); }
    f.box('stone', p, q, 0, 0.7, 0, 0.16, L(rgb(170, 168, 162), 1.5, 0));
  };
  const gate = [12.6, 21.8] as const;
  bays(w4, F, [5.2, 8.4, 11.3], 0, gate[0]);
  bays(w4, F, [23.6, 26.8, 30, 32.8], gate[1], 34.28);
  for (const f of [w2, w0, w6]) bays(f, (m) => m, spread(1, f.len - 1, Math.round(f.len / 3.4)), 0, f.len);
  for (const f of k.faces(ring)) for (const [a, b, o] of [[9.4, 9.75, 0.2], [9.75, 10.05, 0.42], [10.05, 10.2, 0.55]]) f.box('stone', -o, f.len + o, a, b, -0.1, o, stone, true);
  // the gateway, a frame within a frame, a deep porch behind the opening
  {
    const [a, b] = span(F, ...gate), [p, q] = span(F, 15.4, 19), out = 0.75, top = 15.9;
    for (const [u0, u1, y1, y2] of [[a, p, 0, top], [q, b, 0, top], [p, q, 9.2, top]]) w4.box('stone', u0, u1, y1, y2, 0, out, stone);
    for (const [t, d] of [[0, 0.22], [0.45, 0.12]]) { w4.box('stone', a + t, b - t, top - 0.35 - t, top - t, out, out + d, stone, true); for (const s of [a + t, b - t - 0.35]) w4.box('stone', s, s + 0.35, 0, top - t, out, out + d, stone); }
    w4.box('stone', a - 0.25, b + 0.25, top, top + 0.4, -0.2, out + 0.3, stone, true);
    const o: Hole = { u0: p, u1: q, y0: 0, y1: 9.2 };
    w4.part(0, w4.len, out).reveal('stone', o, 3.2, stone);
    w4.glass(p, q, 3.6, 9.2, -2.4, { nu: 4, nv: 3, col: rgb(66, 74, 78), line: 0.04, dark: true, use: 3 });
    fitOut(k, w4, p, q, 0.15, 3.3, -2.4, ['lobby'], 9, rgb(206, 200, 188));
    w4.box('metal', p, q, 3.3, 3.75, -2.5, -1.4, dark, true);
    for (const [i, m] of [13.6, 20.8].entries()) { const [u, v] = span(F, m - 0.55, m + 0.55); w4.box('conc', u, v, 5.2, 14.2, out + 0.02, out + 0.05, L(i ? rgb(120, 144, 172) : rgb(142, 146, 178))); w4.letters('cj_ban' as never, (u + v) / 2, 12.6, 0.62, { col: rgb(206, 208, 212), d: out + 0.055, t: 0.01, day: 0, night: 0.15, down: 1.3 }); }
    w4.letters('cj_pension' as never, (a + b) / 2, 11.6, 1.05, { col: rgb(62, 82, 116), d: out + 0.02, t: 0.14, day: 0.03, night: 0.9 });
  }
  // awnings and the café's board
  k.detail(() => {
    for (const m of [5.2, 11.3]) { const [u, v] = span(F, m - 1.05, m + 1.05); const g = L(rgb(52, 100, 86)); k.quad('conc', w4.at(u, 5.1, 0.95), w4.at(v, 5.1, 0.95), w4.at(v, 6.3, 0.04), w4.at(u, 6.3, 0.04), g); k.quad('conc', w4.at(v, 5.1, 0.95), w4.at(u, 5.1, 0.95), w4.at(u, 6.3, 0.04), w4.at(v, 6.3, 0.04), g); k.tri('conc', w4.at(u, 5.1, 0.95), w4.at(u, 6.3, 0.04), w4.at(u, 5.1, 0.04), g); k.tri('conc', w4.at(v, 6.3, 0.04), w4.at(v, 5.1, 0.95), w4.at(v, 5.1, 0.04), g); }
    const [u, v] = span(F, 7.4, 9.4);
    w4.box('metal', u, v, 5.2, 6.3, 0, 0.1, L(rgb(206, 206, 202)));
    w4.letters('cj_mono' as never, (u + v) / 2, 5.6, 0.34, { col: rgb(70, 72, 74), d: 0.1, t: 0.02, day: 0.02, night: 0.4 });
    for (const [a, b] of [[1.5, 12.2], [22.4, 33]]) for (let m = a; m < b; m += 0.8) if (Math.abs(m - 8.4) > 1) { const p = w4.xz(F(m), 0.55); k.shrub(p[0], 0, p[1], 0.42, Math.round(m * 10)); }
  });
}

/** A white-painted block of five storeys on the bend, windows in pairs, the poster on its cut corner; two low shops lean before it. */
export function whiteBlock(k: Kit) {
  const O: V2[] = [[3583.75, -780.7], [3583, -780.6], [3581.95, -778.6], [3582.9, -778.1], [3579.95, -772.35], [3595.6, -770.4], [3594.8, -764.9], [3601.55, -763.95], [3600.25, -754.25], [3572.55, -758], [3572.95, -763.9], [3566.65, -770.15], [3575.95, -787.4], [3582, -790.05], [3634.6, -792.7], [3636.4, -788.9], [3629.45, -766.4], [3596, -765.45], [3595.55, -780.25], [3583.95, -779.95]];
  const h = 3.77, H = 20.4, col = rgb(198, 198, 194), W = L(col), pane = rgb(72, 80, 86), fr = rgb(62, 66, 70), stripe = L(rgb(178, 180, 180)), foot = 1.35, n = 5;
  for (const f of k.faces(O)) {
    const w = f.len, main = w > 6;
    if (!main) { f.rect('conc', 0, w, 0, H, 0, W); continue; }
    const cut = Math.abs(w - 6.6) < 0.2, m = Math.max(1, Math.floor((w - 1) / 3.6)), cols = cut ? [] : spread((w - m * 3.6) / 2, w - (w - m * 3.6) / 2, m).flatMap((c) => [c - 0.76, c + 0.76]);
    grid(k, f, { u0: 0, u1: w, y0: foot - 0.6, n: n, h, cols, w: 1.12, lo: 0.85, hi: 2.85, m: 'conc', look: W, col: pane, bars: [0.5], frame: fr, d: 0.2 });
    f.rect('conc', 0, w, 0, foot - 0.6, 0, L(rgb(150, 150, 146)));
    f.rect('conc', 0, w, foot - 0.6 + n * h, H, 0, W);
    // each floor's old paint shows as a greyer band, sills stand out a hand's breadth
    for (let j = 1; j <= n; j++) f.rect('conc', 0, w, foot - 0.6 + j * h - 0.75, foot - 0.6 + j * h - 0.2, 0.006, stripe);
    k.detail(() => {
      for (let j = 0; j < n; j++) for (const c of cols) { const y = foot - 0.6 + j * h; f.box('conc', c - 0.62, c + 0.62, y + 0.76, y + 0.86, 0, 0.09, stripe); f.rect('metal', c - 0.56, c + 0.56, y + 1.78, y + 1.84, -0.14, L(fr)); }
      for (const u of [0.25, w - 0.25]) f.wire('metal', [[u, H - 0.6, 0.08], [u, 0.2, 0.08]], 0.09, L(rgb(170, 172, 172)));
    });
    f.box('conc', -0.05, w + 0.05, H - 0.35, H, -0.2, 0.1, stripe);
    if (cut) { f.box('metal', 0.9, w - 0.9, 11.1, 18.9, 0, 0.06, L(rgb(150, 150, 146))); f.sign('cj_poster', w / 2, 15, 7.6, 0.065, [0.7, 0.7, 0.7], 0.25); }
  }
  k.roof('conc', O, H, 0.8, 0.25, W, L(rgb(132, 134, 130)));
  k.detail(() => { const f = new Face(k, [3582, -790.05], [3634.6, -792.7]), g = f.n[1] < 0 ? f : new Face(k, f.b, f.a); for (let i = 0; i < 6; i++) roofGear(k, g, 6 + i * 7.5, -4, H - 0.8, 50 + i); });
  // low shops in front: a grill in black boards with red awnings, a showroom of white corrugated sheet with blue trim
  const S: V2[] = [[3575.85, -787.45], [3566.7, -770.4], [3559, -778.25], [3565.05, -788.6], [3572.55, -789.15]], top = 4.7;
  for (const f of k.faces(S)) {
    const west = f.n[0] < -0.7 && f.n[1] < 0, north = f.n[1] < -0.9, w = f.len;
    if (west) {
      const m = 4, p = (w - 0.4) / m;
      for (let i = 0; i <= m; i++) f.box('conc', Math.max(0, i * p), Math.min(w, i * p + 0.4), 0, 3.2, -0.3, 0, L(rgb(186, 186, 182)));
      for (let i = 0; i < m; i++) { fitOut(k, f, i * p + 0.4, (i + 1) * p, 0.08, 3.0, -0.25, ['cafe'], 71 + i, rgb(170, 130, 92)); if (i % 2 === 0) f.box('conc', i * p + 0.4, (i + 1) * p, 0.08, 0.9, -0.24, -0.1, L(rgb(178, 178, 174))); }
      f.box('metal', -0.1, w + 0.1, 3.2, top, -0.3, 0.25, L(rgb(44, 45, 50), 0.6, 0));
      f.letters('cj_grill' as never, w * 0.52, 3.55, 0.8, { col: rgb(214, 208, 192), d: 0.26, t: 0.08, day: 0.05, night: 1 });
      k.detail(() => { for (const [a, b] of [[0.3, p], [p * 1.3, p * 2.7], [p * 3.1, w - 0.1]]) { const red = L(rgb(122, 44, 50)); k.quad('conc', f.at(a, 2.75, 1.3), f.at(b, 2.75, 1.3), f.at(b, 3.25, 0.25), f.at(a, 3.25, 0.25), red); k.quad('conc', f.at(b, 2.75, 1.3), f.at(a, 2.75, 1.3), f.at(a, 3.25, 0.25), f.at(b, 3.25, 0.25), red); f.box('conc', a, b, 2.5, 2.76, 1.27, 1.3, red); } f.box('metal', p * 0.5, p * 1.4, 1.9, 2.6, 0.02, 0.05, L(rgb(196, 176, 92))); });
    } else if (north) {
      const g: Hole = { u0: 0.5, u1: w - 0.5, y0: 0.4, y1: 2.8 };
      f.wall('metal', 0, w, 0, top, [g], L(rgb(202, 204, 202), 0.22, 0));
      f.reveal('metal', g, 0.15, L(DARK));
      fitOut(k, f, g.u0, g.u1, 0.4, 2.8, -0.14, ['market'], 88, rgb(200, 202, 200));
      f.box('metal', -0.05, w + 0.05, 2.85, 3.1, 0, 0.5, L(rgb(62, 96, 138)));
      f.box('metal', -0.05, w + 0.05, top - 0.12, top + 0.05, -0.2, 0.12, L(rgb(62, 96, 138)));
      f.letters('cj_tuna' as never, w / 2, 3.45, 0.62, { col: rgb(58, 86, 130), d: 0.03, t: 0.1, day: 0.03, night: 0.9 });
    } else f.rect('conc', 0, w, 0, top, 0, L(rgb(176, 176, 170)));
  }
  k.roof('conc', S, top, 0.3, 0.2, L(rgb(150, 150, 146)), L(rgb(112, 112, 108)));
}

/** The green glass house: white bands along the lane, four kinds of glass to the avenue, a clear hall and a folded canopy at the corner. */
export function greenGlass(k: Kit) {
  const c13: V2 = [3558, -753.7], c8: V2 = [3546.45, -726.05], c7: V2 = [3570.1, -713.05], c5: V2 = [3591.2, -704.65], c0: V2 = [3596.6, -721.2], c17: V2 = [3602.85, -732.8], C: V2 = [3575, -730];
  const out = new Face(k, c13, c8), fr = out.n[0] < 0 ? out : new Face(k, c8, c13), n0 = fr.n, back = (p: V2, d: number): V2 => [p[0] - n0[0] * d, p[1] - n0[1] * d];
  const p13 = back(c13, 3.2), p8 = back(c8, 3.2), y0 = 10.8, h = 3.76, n = 14, H = y0 + n * h, teal = rgb(92, 128, 130), sea = rgb(120, 150, 138), white = L(rgb(196, 199, 202), 1.5, 0), mul = L(rgb(150, 164, 162));
  const front = face(k, p13, p8, C), M = along(front, p13), w = front.len;
  const seg = (a: number, b: number) => span(M, a, b);
  // teal glass, a dark slit, white panels with louvred windows, glass behind close rails, an edge of green
  { const [a, b] = seg(0, 11.8); front.glass(a, b, y0, H, 0, { nu: 9, nv: n * 3, col: teal, line: 0.035, dark: false, use: 0 }); for (let j = 0; j <= n; j++) front.box('metal', a, b, y0 + j * h - 0.05, y0 + j * h + 0.05, 0, 0.07, mul); }
  { const [a, b] = seg(11.8, 13.4); front.reveal('metal', { u0: a, u1: b, y0, y1: H }, 0.6, L(rgb(84, 98, 98))); front.glass(a, b, y0, H, -0.55, { nu: 1, nv: n, col: rgb(60, 84, 84), line: 0.03, dark: true, use: 0 }); }
  { const [a, b] = seg(13.4, 17); grid(k, front, { u0: a, u1: b, y0, n, h, cols: [(a + b) / 2], w: 2.6, lo: 1.2, hi: 2.9, m: 'metal', look: white, shut: (_, j) => (j % 3 === 2 ? undefined : rgb(74, 84, 86)), col: rgb(104, 118, 116) }); }
  {
    const [a, b] = seg(17, w - 1.4);
    front.glass(a, b, y0, H, 0, { nu: 8, nv: n * 2, col: rgb(104, 122, 134), line: 0.03, dark: true, use: 0 });
    for (let j = 0; j < n; j++) { front.box('metal', a, b, y0 + j * h - 0.1, y0 + j * h + 0.55, 0, 0.12, white); for (const q of [1.5, 2.1, 2.7]) front.box('metal', a, b, y0 + j * h + q, y0 + j * h + q + 0.08, 0.1, 0.42, mul); }
    k.detail(() => { for (let u = a; u <= b + 0.01; u += (b - a) / 8) front.box('metal', u - 0.04, u + 0.04, y0, H, 0, 0.4, mul); });
  }
  { const [a, b] = seg(w - 1.4, w); front.glass(a, b, y0, H, 0.02, { nu: 1, nv: n * 2, col: sea, line: 0.04, dark: false, use: 0 }); }
  // the lane side: white bands and teal ones; the far sides the same, plainer
  const lane = face(k, p13, c17, C), rest = [[c17, c0], [c0, c5], [c5, c7], [c7, p8]].map(([a, b]) => face(k, a as V2, b as V2, C));
  for (const f of [lane, ...rest]) {
    const m = f === lane ? along(f, p13) : (v: number) => v, q0 = f === lane ? 3.2 : 0, [a, b] = span(m, q0, f.len);
    if (q0) { const [p, q] = span(m, 0, q0); f.glass(p, q, y0, H, 0, { nu: 2, nv: n * 3, col: teal, line: 0.035, dark: false, use: 0 }); }
    f.glass(a, b, y0, H, 0, { nu: Math.round((b - a) / 1.5), nv: n, col: teal, line: 0.03, dark: false, use: 0 });
    for (let j = 0; j < n; j++) f.box('metal', a, b, y0 + j * h - 0.1, y0 + j * h + 1.45, 0, 0.06, white);
    if (f === lane) {
      // under the bands: a colonnade, dark stone further in
      const [p, q] = span(m, 9, f.len);
      f.rect('stone', p, q, 0, y0, 0, L(rgb(72, 76, 78), 1.2, 0.6));
      const [s, t] = span(m, 0, 9);
      f.glass(s, t, 0.3, y0, -2, { nu: 5, nv: 4, col: rgb(92, 108, 106), line: 0.03, dark: false, use: 3 });
      k.quad('metal', f.at(s, y0, 0), f.at(t, y0, 0), f.at(t, y0, -2), f.at(s, y0, -2), white);
    } else f.rect('stone', 0, f.len, 0, y0, 0, L(rgb(92, 96, 96), 1.2, 0.6));
  }
  const ring = outward([p13, p8, c7, c5, c0, c17]);
  k.roof('metal', ring, H + 0.9, 0.9, 0.3, white, L(rgb(124, 128, 126)));
  for (const f of k.faces(ring)) f.rect('metal', 0, f.len, H, H + 0.9, 0, white);
  plant(k, [[3566, -740], [3578, -734], [3590, -716], [3568, -722]], H, 17);
  // the hall before the tower: clear glass on thin mullions, shops behind, lit names hung inside
  const F = along(fr, c13), hall = [4.6, 21.2] as const, top = 10.4, [ha, hb] = span(F, ...hall);
  fr.glass(ha, hb, 4.6, top, 0, { nu: 8, nv: 2, col: rgb(112, 128, 122), line: 0.018, dark: false, use: 3 });
  const wd = (hb - ha) / 4;
  for (let i = 0; i < 4; i++) fitOut(k, fr, ha + i * wd + 0.05, ha + (i + 1) * wd - 0.05, 0.1, 4.6, -0.02, [(['shoes', 'cafe', 'lobby', 'beauty'] as const)[i]], 31 + i, rgb(190, 188, 178));
  fr.box('metal', ha, hb, top - 0.2, top + 0.15, -3.2, 0.12, mul);
  fr.box('metal', ha, hb, 4.5, 4.75, -0.1, 0.06, mul);
  k.detail(() => { for (let i = 0; i <= 8; i++) { const u = ha + ((hb - ha) * i) / 8; fr.box('metal', u - 0.05, u + 0.05, 0, top, -0.05, 0.1, L(rgb(110, 122, 120))); } });
  for (const s of [ha, hb]) { const a = fr.xz(s, 0), b = fr.xz(s, -3.2), g = face(k, a, b, fr.xz((ha + hb) / 2, -1.6)); g.glass(0, g.len, 0.1, top, 0, { nu: 2, nv: 3, col: rgb(112, 128, 122), line: 0.03, dark: false, use: 3 }); }
  fr.letters('cj_ginseng' as never, (ha + hb) / 2 - wd * 0.6, 4.95, 0.5, { col: rgb(196, 176, 122), d: 0.1, t: 0.06, day: 0.05, night: 1 });
  fr.letters('cj_cafe2' as never, (ha + hb) / 2 + wd * 1.1, 4.95, 0.45, { col: rgb(150, 62, 58), d: 0.1, t: 0.06, day: 0.05, night: 1.1 });
  // right of it a flat canopy of slats on one post
  { const [a, b] = span(F, 21.2, fr.len); fr.box('metal', a, b, 8.3, 8.75, -3, 0.3, L(rgb(170, 172, 172)), true); const [p, q] = span(F, 21.4, fr.len - 0.2); for (let i = 0; i < 6; i++) fr.box('metal', p + ((q - p) * i) / 6, p + ((q - p) * i) / 6 + 0.35, 8.05, 8.3, -2.6, 0.1, L(rgb(70, 74, 74)), true); const c = fr.xz((a + b) / 2 + 2, -0.3); k.tube('metal', c[0], c[1], 0.16, 0, 8.3, L(rgb(180, 182, 182)), 10); front.glass(...seg(22, w), 0.2, y0, 0, { nu: 6, nv: 4, col: rgb(104, 122, 120), line: 0.025, dark: false, use: 3 }); }
  // the folded canopy at the corner: a white edge, dark under it, on a square white pillar
  {
    const u0 = Math.min(F(0), F(4.6)), u1 = Math.max(F(0), F(4.6)), a = fr.at(u0 - (F(0) < F(1) ? 1.4 : 0), 9.4, 0.7), b = fr.at(u1 + (F(0) < F(1) ? 0 : 1.4), 9.4, 0.7), c = lane.at(along(lane, p13)(6.5), 7.2, 1.2), d = fr.at((u0 + u1) / 2, 9.4, -3), drop = (p: V3): V3 => [p[0], p[1] - 0.75, p[2]];
    const under = L(rgb(52, 62, 60));
    for (const [p, q, s] of [[a, b, d], [F(0) < F(1) ? a : b, d, c]] as [V3, V3, V3][]) { k.tri('metal', p, q, s, white); k.tri('metal', q, p, s, white); k.tri('metal', drop(p), drop(q), drop(s), under); k.tri('metal', drop(q), drop(p), drop(s), under); }
    const corner = F(0) < F(1) ? a : b;
    for (const [p, q] of [[a, b], [corner, c]] as [V3, V3][]) { k.quad('metal', drop(p), drop(q), q, p, white); k.quad('metal', drop(q), drop(p), p, q, white); }
    const pil = fr.xz(F(1.0), -0.8);
    k.box('metal', pil[0], 0, pil[1], 0.55, 8.7, 0.55, Math.atan2(-fr.t[1], fr.t[0]), white);
    fr.letters('sd_bank' as never, (u0 + u1) / 2, 8.8, 0.45, { col: rgb(58, 74, 104), d: 0.72, t: 0.1, day: 0.03, night: 1 });
  }
}

/** The terracotta tower: ribs and square windows on every side but one, and that one blind, with stepped boxes and a screen. */
export function terracotta(k: Kit) {
  const P: V2[] = [[3301.9, -268.25], [3310.1, -286.9], [3318.2, -284.6], [3345.5, -271.4], [3352, -266.8], [3343.7, -247.4], [3335, -250.2]], C: V2 = [3327, -268];
  const tone = rgb(140, 102, 84), T = L(tone, 2.4, 1.1), rib = L(shade(tone, 0.92)), deep = L(shade(tone, 0.8)), glass = rgb(52, 58, 62), y0 = 9.8, h = 3.36, n = 12, H = y0 + n * h, alu = L(rgb(164, 168, 170)), dark = L(rgb(48, 44, 42));
  const ring = outward([P[0], P[1], P[3], P[4], P[5]]), faces = k.faces(ring);
  const blindI = faces.map((f, i) => [f.n[1], i]).sort((a, b) => a[0] - b[0])[0][1];
  for (const [i, f] of faces.entries()) {
    const w = f.len;
    if (i === blindI) {
      // blind: long shallow ribs, a row of boxes climbing on each side of the middle, slots of windows at the ends
      const M = along(f, P[1]), [a, b] = span(M, 3.2, w - 3.2);
      f.rect('stone', a, b, 0, H, 0, L(tone, 3.4, 0));
      for (const e of [[0, 1.0], [w - 1.0, w], [2.6, 3.2], [w - 3.2, w - 2.6]]) f.box('stone', ...span(M, e[0], e[1]), 0, H, -1, 0.15, T);
      for (const e of [[1.0, 2.6], [w - 2.6, w - 1]]) { const [p, q] = span(M, e[0], e[1]); f.glass(p, q, 3, H, -0.7, { nu: 1, nv: n + 2, col: glass, line: 0.05, dark: true, use: 0 }); f.rect('stone', p, q, 0, 3, -0.7, deep); for (let j = 0; j <= n; j++) f.box('stone', p, q, y0 + j * h - 1.2, y0 + j * h, -0.7, -0.25, deep); }
      for (const m of [6.8, 8.6, w - 8.6, w - 6.8]) f.box('stone', M(m) - 0.12, M(m) + 0.12, 0, H, 0, 0.14, rib);
      for (const m of [9.9, w - 9.9]) for (let j = 1; j < n + 1; j++) f.box('stone', M(m) - 0.75, M(m) + 0.75, y0 + j * h - 2.6, y0 + j * h - 1.5, 0, 0.75, T, true);
      const s = span(M, w / 2 - 4.2, w / 2 + 4.2);
      f.box('metal', s[0], s[1], H - 14.6, H - 8.2, 0, 0.7, L(rgb(52, 56, 58)));
      f.sign('cj_screen', (s[0] + s[1]) / 2, H - 11.4, 6, 0.71, [0.75, 0.75, 0.75], 0.9);
      f.box('stone', a, b, H, H + 1.4, -0.4, 0.2, T);
      continue;
    }
    const m = Math.max(2, Math.round((w - 1.6) / 1.78)), cols = spread(0.8, w - 0.8, m), s = (w - 1.6) / m;
    grid(k, f, { u0: 0, u1: w, y0, n, h, cols, w: s - 0.62, lo: 1.15, hi: 3.0, look: T, col: glass, use: 0, d: 0.42, frame: rgb(60, 48, 42) });
    // ribs between the windows, thicker at the corners, a sloped sill of its own to each window
    for (let c = 0; c <= m; c++) { const u = 0.8 + c * s; f.box('stone', u - 0.17, u + 0.17, y0, H, 0, 0.3, rib); }
    k.detail(() => { for (let j = 0; j < n; j++) for (const c of cols) { const y = y0 + j * h; k.quad('stone', f.at(c - s / 2 + 0.17, y + 0.82, 0.16), f.at(c + s / 2 - 0.17, y + 0.82, 0.16), f.at(c + s / 2 - 0.17, y + 1.15, 0), f.at(c - s / 2 + 0.17, y + 1.15, 0), deep); f.rect('stone', c - s / 2 + 0.17, c + s / 2 - 0.17, y + 0.7, y + 0.82, 0.16, rib); f.box('stone', c - s / 2 + 0.17, c + s / 2 - 0.17, y + 3.06, y + 3.2, 0, 0.12, rib); } });
    f.box('stone', 0, w, H, H + 1.4, -0.4, 0.35, T);
    f.box('stone', 0, w, y0 - 0.5, y0, -0.8, 0.35, deep, true);
    // two storeys of glass between aluminium piers, a dark board with the firm's name
    const p = w / Math.max(1, Math.round(w / 6.4)), q = Math.round(w / p);
    f.rect('metal', 0, w, y0 - 1.2, y0 - 0.5, -0.6, dark);
    for (let c = 0; c <= q; c++) f.box('metal', Math.max(0, c * p - 0.45), Math.min(w, c * p + 0.45), 0, y0 - 0.5, -0.9, -0.05, alu);
    for (let c = 0; c < q; c++) {
      const a = c * p + 0.45, b = (c + 1) * p - 0.45;
      f.glass(a, b, 4.6, y0 - 1.2, -0.7, { nu: 4, nv: 3, col: rgb(112, 124, 128), line: 0.03, dark: false, use: 3 });
      f.box('metal', a, b, 3.5, 4.6, -0.8, -0.4, dark);
      fitOut(k, f, a, b, 0.1, 3.5, -0.7, [(['lobby', 'office', 'lobby', 'office', 'cafe'] as const)[(c + i * 2) % 5]], 90 + c + i * 7, rgb(196, 180, 154));
    }
    if (w > 15) f.letters('cj_arcade' as never, w / 2, 3.8, 0.55, { col: rgb(206, 206, 200), d: -0.39, t: 0.05, day: 0.03, night: 0.8, track: 0.4 });
  }
  // the round pillar at the street corner
  const e = faces[blindI].xz(along(faces[blindI], P[1])(0.7), -0.7);
  k.tube('stone', e[0], e[1], 1.15, 0, y0, T, 20);
  k.cap('conc', ring, H, L(rgb(128, 118, 110)));
  plant(k, [[3314, -272], [3334, -262], [3330, -254], [3310, -264]], H, 19);
}

/** The department store's annexe: a dozen storeys of blue glass behind upright fins, posters hung on it, a red brow over a black foot. */
export function annexe(k: Kit) {
  const R: V2[] = [[966, 72.2], [960.15, 72.15], [960.2, 54.95], [974.35, 43.15], [974.35, 42.45], [994.2, 42.7], [993.75, 67], [994.55, 67.05], [994.25, 76.4], [965.95, 76.4]];
  const blue = rgb(116, 134, 150), slab = L(rgb(150, 166, 178)), fin = L(rgb(150, 160, 170)), fin2 = L(rgb(84, 92, 104)), white = L(rgb(188, 190, 192), 1.6, 0.8), red = L(rgb(150, 46, 58)), black = L(rgb(54, 56, 60), 1.2, 0.6), y0 = 6.6, H = 59.7, n = 13, h = (H - y0) / n;
  for (const f of k.faces(outward(R))) {
    const w = f.len, north = f.n[1] < -0.95 && w > 15, slant = f.n[0] < -0.4 && f.n[1] < -0.4, west = f.n[0] < -0.9;
    if (w < 2) { f.rect('metal', 0, w, 0, H, 0, fin2); continue; }
    if (north || slant || west) {
      const pitch = north ? 1.98 : 1.32, m = Math.round(w / pitch);
      f.glass(0, w, y0, H, 0, { nu: m, nv: n * 2, col: blue, line: 0.02, dark: false, use: 2 });
      for (let j = 0; j <= n; j++) f.box('metal', 0, w, y0 + j * h - 0.12, y0 + j * h + 0.12, 0, 0.08, slab);
      for (let i = 0; i <= m; i++) f.box('metal', (i * w) / m - 0.07, (i * w) / m + 0.07, y0, H, 0, north ? 0.45 : 0.6, north ? fin : fin2);
      // the red brow and the foot of black stone
      f.box('metal', -0.3, w + 0.3, 5.3, 6.5, -0.3, 0.9, red, true);
      f.box('metal', -0.35, w + 0.35, 6.5, 6.65, -0.3, 1.0, L(rgb(180, 182, 184)), true);
      f.box('metal', -0.35, w + 0.35, 5.15, 5.3, -0.3, 0.95, L(rgb(180, 182, 184)), true);
      const q = Math.round(w / 4.6), p = w / q;
      // (towards the lane, a strip of paler dotted glass runs down to the ground through brow and all)
      if (north) f.glass(0, 3.1, 0.9, H, 0.95, { nu: 2, nv: 2 * n + 4, col: rgb(134, 158, 160), line: 0.03, dark: false, use: 2 });
      f.box('stone', 0, w, 0, 0.9, -0.5, 0.25, black);
      for (let i = 0; i < q; i++) {
        const a = i * p + 0.3, b = (i + 1) * p - 0.3, shop = north ? i === 1 || i === 2 : i > 0;
        f.box('stone', i * p, a, 0, 5.15, -0.5, 0, black);
        f.box('stone', b, (i + 1) * p, 0, 5.15, -0.5, 0, black);
        if (shop) { fitOut(k, f, a, b, 0.92, 3.9, -0.4, [(['beauty', 'clothes', 'shoes', 'clothes', 'cafe'] as const)[(i + (north ? 0 : 2)) % 5]], 100 + i, rgb(198, 198, 196)); f.rect('stone', a, b, 3.9, 5.15, -0.3, black); }
        else { f.rect('stone', a, b, 0, 5.15, -0.1, black); f.box('metal', a, b, 1.3, 4.6, -0.1, 0.02, L(rgb(70, 72, 74))); f.sign('sc_bill2', (a + b) / 2, 2.95, 1.9, 0.03, [0.7, 0.7, 0.7], 0.5); }
      }
    } else {
      // the backs: white tile with a strip of windows here and there
      const cols = w > 6 ? spread(1, w - 1, Math.floor(w / 3)) : [];
      grid(k, f, { u0: 0, u1: w, y0: 5.4, n: 13, h: (H - 5.4) / 13, cols, w: 1.6, lo: 1.4, hi: 2.7, look: white, m: 'metal', col: rgb(84, 104, 118) });
      f.rect('metal', 0, w, 0, 5.4, 0, white);
    }
    f.box('metal', -0.05, w + 0.05, H - 0.3, H + 1.1, -0.35, 0.5, slab, true);
    if (north) {
      for (const [id, u, y, bh] of [['sc_bill1', w * 0.5, 45.5, 9.2], ['sc_bill2', w * 0.5, 27.5, 6.8]] as const) { f.box('metal', u - bh * (id === 'sc_bill1' ? 0.62 : 0.92), u + bh * (id === 'sc_bill1' ? 0.62 : 0.92), y - bh / 2, y + bh / 2, 0.3, 0.85, L(rgb(96, 100, 104))); f.sign(id, u, y, bh - 0.4, 0.86, [0.7, 0.7, 0.7], 0.6); }
      f.letters('sc_store' as never, w / 2, 5.55, 0.7, { col: rgb(214, 212, 208), d: 0.91, t: 0.06, day: 0.05, night: 1.1 });
    }
    if (slant) { f.box('metal', 2, 9.6, 46, 50.8, 0.45, 1.0, L(rgb(178, 164, 84))); f.letters('sc_store_en' as never, 5.8, 47.5, 1.3, { fit: 6.6, col: rgb(60, 62, 66), d: 1.0, t: 0.03, day: 0, night: 0.3 }); f.box('metal', w - 5, w - 1.4, 20, 26, 0.45, 1.0, L(rgb(192, 194, 196))); f.letters('sc_store' as never, w / 2, 5.55, 0.62, { col: rgb(214, 212, 208), d: 0.91, t: 0.06, day: 0.05, night: 1.1 }); }
  }
  k.cap('conc', outward(R), H + 0.05, L(rgb(130, 134, 136)));
  plant(k, [[966, 50], [990, 48], [990, 70], [966, 70]], H, 27);
  // a plant room of glass stands on one half of the roof
  const top = outward([[976, 46], [991, 46], [991, 60], [976, 60]]);
  for (const f of k.faces(top)) f.glass(0, f.len, H, H + 5, 0, { nu: Math.round(f.len / 2), nv: 2, col: blue, line: 0.03, dark: false, use: -1 });
  k.cap('metal', top, H + 5, slab);
}
