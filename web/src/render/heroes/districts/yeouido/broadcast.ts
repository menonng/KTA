// The broadcaster by the park: the main hall behind its thirteen bays of granite piers, the slab of green glass under a red truss with
// the studios behind it, the round concert hall and the paved square before it (docs/districts/yeouido.md section 9).
import { fitOut } from '../../trades';
import { disc, I } from '../../indoors';
import { Face, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { bed, bench, bollards, camera, hall, paving, poles, post, racks } from './street';
import { curtain, dish, lattice4, pad, punch, top, tree } from './blocks';
import { DARK, L, Plan, STEEL } from './parts';

const GRAN = rgb(182, 176, 163), COPPER = rgb(58, 92, 80), COAL = rgb(48, 45, 46), RED = rgb(146, 42, 46), BLUE = rgb(44, 104, 128);

/** 126 x 94 m under its roof, 20 m: piers all round at 9 m, behind them blank granite at the ends and dark storeys between; it stands on a terrace with a broad flight of steps. */
export function tvMain(k: Kit) {
  const p = new Plan(k, [-791.5, 3683.7], [-692.3, 3605.5]), U = 126.3, V = 94, H = 20.4, TER = 2.4, roof = p.rect(0, U, -V, 0), B = 9, in0 = 4.65, body = p.rect(in0 + 1.9, U - in0 - 1.9, -V + 6.4, -6.4), E = H - 2.1;
  // the roof: a deep white edge, its underside in beams, the deck in green copper paint
  k.ring('stone', roof, E, H - 0.45, L(rgb(188, 187, 180), 4.5, 0.55)), k.ring('metal', p.rect(-0.25, U + 0.25, -V - 0.25, 0.25), H - 0.45, H, L(shade(COPPER, 0.9))), k.cap('metal', p.rect(-0.25, U + 0.25, -V - 0.25, 0.25), H, L(COPPER, 4.5, 4.5)), k.cap('conc', roof, E, L(rgb(120, 114, 104), 3, 3), true);
  for (const f of k.faces(body)) {
    const n = Math.round(f.len / B), w = f.len / n, main = f.n[0] > 0 && f.n[1] > 0, back = f.n[0] < 0 && f.n[1] < 0, blank = main || back ? [0, 1, n - 2, n - 1] : [0, n - 1];
    // piers, square, standing free a stride before the wall
    for (let i = 0; i <= n; i++) { const u = i * w; for (const s of main || back ? [-0.62, 0.62] : [0]) f.box('stone', u + s - 0.5, u + s + 0.5, TER, E, 0.9, 2.5, L(GRAN, 1, 1.5), true); k.detail(() => { f.box('stone', u - 1.25, u + 1.25, TER, TER + 0.35, 0.8, 2.6, L(shade(GRAN, 0.78), 1.2, 0)), f.box('metal', u - 0.2, u + 0.2, TER + 3.1, TER + 3.8, 2.5, 2.75, L(rgb(196, 194, 186)))  ; f.wash(u - 1.1, u + 1.1, TER + 3.8, TER + 12, 2.53, rgb(120, 92, 58)); }); }
    for (let i = 0; i < n; i++) {
      const a = i * w, b = a + w;
      if (blank.includes(i)) { f.rect('stone', a, b, TER, E, 0, L(rgb(178, 178, 174), 2.25, 1.35)); continue; }
      // dark bays: four rows of windows in ribs of bronze sheet
      const y0 = TER + 4.6, r = (E - y0) / 3;
      f.rect('metal', a, b, y0, E, 0, L(COAL, 0.75, r)); for (let j = 0; j < 3; j++) { f.glass(a + 0.5, b - 0.5, y0 + j * r + r * 0.42, y0 + j * r + r * 0.86, 0.06, { nu: 7, nv: 1, col: rgb(96, 104, 98), line: 0.05 }); }
      k.detail(() => { for (let q = 0; q <= 12; q++) { const u = a + (w * q) / 12; f.box('metal', u - 0.05, u + 0.05, y0, E, 0, 0.14, L(shade(COAL, 1.2))); } for (let j = 0; j < 3; j++) f.box('metal', a, b, y0 + j * r + r * 0.36, y0 + j * r + r * 0.42, 0, 0.2, L(shade(COAL, 1.3))); });
      f.box('metal', a, b, y0 - 0.5, y0, -0.2, 0.2, L(rgb(36, 34, 35), 3, 0));
      if (main && [4, 6].includes(i)) { f.rect('metal', a, b, TER, y0 - 0.5, 0.02, L(rgb(54, 56, 60), 1.8, 1.4)); k.detail(() => { f.pic(i === 4 ? 'tv_poster1' : 'tv_poster2', a + 2, b - 2, TER + 1.3, TER + 3.9, 0.1, 0.5, 0, 'sign'); f.box('metal', a + 1.9, b - 1.9, TER + 1.2, TER + 1.3, 0, 0.14, L(STEEL)); f.box('metal', a + 1.9, b - 1.9, TER + 3.9, TER + 4, 0, 0.14, L(STEEL)); }); }
      else if (main) hall(f, a + 0.05, b - 0.05, TER + 0.03, y0 - 0.5, { d: -0.05, deep: 7.5, open: [false, false], floor: rgb(150, 144, 134), wall: rgb(168, 158, 142), ceil: rgb(210, 204, 192), lights: 'discs', col: rgb(92, 78, 60), pane: 1.5, bars: [], turn: i === 5 ? [(a + b) / 2] : [], doors: i === 5 ? [a + 1.7, b - 1.7] : i === 8 || i === 2 ? [(a + b) / 2] : [], seed: 800 + i, people: i % 2 ? 2 : 1, desk: i === 5 ? NaN : i === 7 ? (a + b) / 2 : NaN, lifts: i === 5 ? 2 : 0, gates: 0, seats: i === 3 ? [(a + b) / 2] : [] });
      else { f.glass(a, b, TER, y0 - 0.5, -0.05, { nu: 6, nv: 2, col: rgb(62, 66, 66) }); }
    }
    if (main) {
      // the round sign of the house on the blank bay, and its letters
      const u = w * 1.5, R = 2.35, N = 28, at = (q: number, i: number, e = 0): V3 => f.at(u + Math.cos((i / N) * 6.2832) * q, TER + 10.6 + Math.sin((i / N) * 6.2832) * q, 0.28 + e);
      for (let i = 0; i < N; i++) { k.quad('metal', at(0, i), at(R, i), at(R, i + 1), at(0, i), L(BLUE)); k.quad('metal', at(R, i, -0.28), at(R, i), at(R, i + 1), at(R, i + 1, -0.28), L(shade(BLUE, 0.7))); }
      for (const s of [-0.35, 0.45]) f.wire('face', Array.from({ length: 15 }, (_, i): V3 => [u - 1.75 + i * 0.25, TER + 10.5 + s + Math.sin(i * 0.45) * 0.3, 0.34]), 0.3, { col: rgb(206, 210, 206), aux: [0.1, 1.2, 0] });
      f.letters('yeouido_tv', u, TER + 13.4, 1.7, { col: rgb(56, 58, 64), d: 0.05, t: 0.2, night: 1, day: 0 });
      // the visitors' door in blue at the other end
      const q = w * 3.5; f.box('metal', q - 3, q + 3, TER, TER + 3.9, 0, 0.6, L(rgb(44, 118, 168), 1.5, 0)), k.detail(() => { f.pane(q - 2.3, q + 2.3, TER + 0.05, TER + 2.6, 0.62, 0.35, 1), [-2.3, -0.8, 0.8, 2.3].forEach((e) => f.box('metal', q + e - 0.05, q + e + 0.05, TER, TER + 2.6, 0.6, 0.7, L(DARK))); f.letters('yeouido_tv_ko', q, TER + 2.95, 0.55, { col: rgb(214, 218, 218), d: 0.62, t: 0.06, night: 1.3, day: 0.15 }); });
    }
  }
  // the storey over the roof: white, a strip of windows under its edge; the mast and its dishes, the board of dark panels with the name, the landing square
  const A = p.rect(20, 112, -66, -42), K = H + 4.6; for (const f of k.faces(A)) { punch(f, 0, f.len, H, K, { w: 2.9, h: 4.6, pier: 0.5, band: 0.6, deep: 0.25, mat: 'metal', col: rgb(186, 190, 192), joint: [2.9, 1.5], glass: rgb(70, 84, 86), nu: 2 }); f.rect('metal', 0, f.len, H + 2.1, K - 0.5, 0.02, L(rgb(186, 190, 192), 1.45, 0)); f.box('metal', -0.6, f.len + 0.6, K - 0.1, K + 0.5, -0.5, 0.7, L(rgb(186, 190, 190), 2.9, 0), true); }
  k.cap('metal', p.rect(19.4, 112.6, -66.6, -41.4), K + 0.5, L(shade(COPPER, 1.1), 4, 4));
  const m = p.xz(67, -56); lattice4(k, m[0], m[1], K + 0.5, K + 33, 3.4, 0.5, 14);
  k.detail(() => { for (const [u, v, r] of [[54, -50, 1.1], [57, -58, 1.5], [61, -50, 1.2], [75, -50, 1], [78, -60, 1.5], [104, -50, 1]] as const) { const q = p.xz(u, v); dish(k, q[0], K + 0.5, q[1], r, (u % 7) * 0.3 + 2); } for (let i = 0; i < 9; i++) { const q = p.xz(26 + i * 9, -63); k.box('metal', q[0], K + 0.5, q[1], 1, 0.9 + (i % 3) * 0.3, 0.8, p.yaw, L(rgb(172, 176, 172), 0, 0.2)); } });
  const g = p.xz(115, -60); dish(k, g[0], H, g[1], 3.1, 2.5);
  { const q = new Face(k, p.xz(56, -24), p.xz(80, -24)), P = (u: number, e: number): V3 => [q.at(u, 0, e)[0], H + 0.6 + (-e) * 0.42, q.at(u, 0, e)[2]]; k.quad('metal', P(0, 0), P(24, 0), P(24, -7), P(0, -7), L(rgb(34, 36, 46), 1.6, 1)); k.quad('metal', P(24, -7), P(0, -7), P(0, -7).map((v, i) => (i === 1 ? H : v)) as V3, P(24, -7).map((v, i) => (i === 1 ? H : v)) as V3, L(rgb(90, 92, 94))); for (const u of [0.4, 8, 16, 23.6]) k.detail(() => k.bar('metal', P(u, -6.6), q.at(u, H, -6.6), 0.16, 0.16, L(STEEL)));
    // letters lying on the slope, of flat bars
    const bar = (a: V2, b: V2) => k.bar('face', [P(a[0], a[1])[0], P(a[0], a[1])[1] + 0.06, P(a[0], a[1])[2]], [P(b[0], b[1])[0], P(b[0], b[1])[1] + 0.06, P(b[0], b[1])[2]], 0.55, 0.05, { col: rgb(214, 206, 176), aux: [0.1, 1.3, 0] }); for (const [a, b] of [[[7, -5.4], [8.4, -3.6]], [[9.8, -5.4], [8.4, -3.6]], [[8.4, -3.6], [8.4, -1.6]], [[11, -5.4], [11, -1.6]], [[11, -5.4], [13, -4.8]], [[13, -4.8], [13, -2.2]], [[13, -2.2], [11, -1.6]], [[14.6, -5.4], [14.6, -1.6]], [[14.6, -5.4], [16.6, -4.9]], [[16.6, -4.9], [14.6, -3.5]], [[14.6, -3.5], [16.8, -2.6]], [[16.8, -2.6], [14.6, -1.6]]] as [V2, V2][]) bar(a, b); }
  { const q = p.xz(14.5, -16); k.box('metal', q[0], H, q[1], 11, 0.5, 9, p.yaw, L(shade(COPPER, 0.95), 3, 3)), pad(k, q, 6.4, H + 0.5, p.yaw, false); }
  k.detail(() => { for (const f of k.faces(roof)) for (const e of [0.5, 1]) f.box('metal', 0, f.len, H + e, H + e + 0.05, -0.4, -0.35, L(STEEL)); });
  // the terrace: a wall of white slabs with beds on it, the flight of steps in the middle, a green ramp, banners' poles
  const T = (a: number, b: number, c: number, d: number, h: number) => { const r = p.rect(a, b, c, d); k.ring('stone', r, 0, h, L(rgb(170, 167, 158), 1.8, 1.2)), k.cap('stone', r, h, L(rgb(150, 146, 136), 0.9, 0.9)); };
  T(2, U - 2, -V + 2, -1, TER), T(2, 47, -1, 15, TER), T(77, U - 2, -1, 15, TER), T(47, 77, -1, 9, TER);
  const st = new Face(k, p.xz(77, 9), p.xz(47, 9)), face = st.n[0] * 0.6 + st.n[1] * 0.78 > 0 ? st : new Face(k, p.xz(47, 9), p.xz(77, 9)); for (let i = 0; i < 16; i++) face.box('stone', 0, face.len, (i * TER) / 16, ((i + 1) * TER) / 16, 0, (16 - i) * 0.36, L(i % 2 ? rgb(158, 154, 146) : rgb(148, 144, 136), 1.8, 0));
  k.detail(() => { for (const u of [0.3, face.len / 3, (face.len * 2) / 3, face.len - 0.3]) { k.bar('metal', face.at(u, 0.9, 5.9), face.at(u, TER + 0.9, 0), 0.06, 0.06, L(STEEL)); for (let i = 0; i <= 3; i++) { const e = (i / 3) * 5.8; k.bar('metal', face.at(u, TER - (e / 5.8) * TER, e), face.at(u, TER + 0.9 - (e / 5.8) * TER, e), 0.05, 0.05, L(STEEL)); } } });
  for (const [a, b] of [[4, 19], [24, 46], [78, 100], [105, U - 4]]) { const r = p.rect(a, b, 11.6, 14.6), y = TER; k.ring('stone', r, y, y + 0.55, L(rgb(176, 173, 165), 1.8, 0)), k.cap('conc', r, y + 0.5, L(rgb(70, 64, 48))); for (let i = 0; i * 2.1 < b - a - 1.6; i++) { const q = p.xz(a + 1.2 + i * 2.1, 13.1); k.shrub(q[0], y + 0.42, q[1], 0.95 + 0.25 * ((i * 7) % 3), a * 7 + i); } k.detail(() => { for (let i = 0; i * 2.1 < b - a - 2.4; i++) { const q = p.xz(a + 2.2 + i * 2.1, 12.2); k.shrub(q[0], y + 0.42, q[1], 0.6, a * 9 + i); } }); }
  for (let i = 0; i < 4; i++) { const q = p.xz(38 + i * 15, 8); k.tube('metal', q[0], q[1], 0.07, TER, TER + 9.5, L(rgb(196, 198, 200)), 8), k.tube('metal', q[0], q[1], 0.12, TER + 9.5, TER + 9.7, L(rgb(186, 166, 108)), 8); }
  paving(k, p.rect(44, 80, 14.8, 20), rgb(132, 126, 118), 0.28); k.detail(() => { bollards(k, p.xz(46, 19.4), p.xz(78, 19.4), 12, 0.08, 0.7); for (const u of [30, 96]) { const q = p.xz(u, 17.4); post(k, q[0], q[1], 6, p.yaw); } });
}

/** The glass slab with the red truss on its head, and the studios behind it. */
export function tvNew(k: Kit) {
  const p = new Plan(k, [-763.3, 3515.1], [-713.4, 3476.2]), U = 63.3, V = 21.6, H = 29.6, TR = 37.4, ST = rgb(186, 182, 172), GR = rgb(20, 42, 38), LO = 8.6, HI = 57.8, WE = 11.4;
  // both ends: towers of pale stone, a row of small round openings up the western one
  for (const [a, b] of [[0, WE], [HI, U]]) { const r = p.rect(a, b, -V, 0); k.ring('stone', r, 0, H, L(ST, 1.3, 1)), k.cap('stone', r, H, L(ST, 1.3, 1)); }
  const body = p.rect(WE, HI, -V + 0.8, -0.8);
  for (const f of k.faces(body)) {
    if (f.len < 30) continue;
    const main = f.n[1] > 0; curtain(f, 0, f.len, LO - 3, H, 0, { w: 1.25, h: 1.7, col: GR, fin: [0.07, 0.12], rail: [0.07, 0.1], finCol: rgb(84, 104, 98) });
    f.box('metal', 0, f.len, LO - 3.5, LO - 2.9, -0.3, 0.3, L(rgb(44, 48, 46), 2.5, 0));
    hall(f, 0.1, f.len - 0.1, 0.05, LO - 3.5, { d: -0.1, deep: 8, floor: rgb(156, 150, 140), wall: rgb(172, 164, 150), ceil: rgb(206, 202, 192), lights: 'lines', col: rgb(96, 100, 98), pane: 1.9, bars: [3.6], turn: main ? [f.len * 0.42] : [], doors: main ? [f.len * 0.36, f.len * 0.48] : [f.len * 0.3], seed: main ? 851 : 852, people: main ? 6 : 3, desk: main ? f.len * 0.62 : NaN, lifts: main ? 3 : 0, gates: main ? 4 : 0, seats: main ? [f.len * 0.16] : [], screen: main ? ['tv_screen', f.len * 0.8] : undefined });
  }
  k.cap('conc', body, H, L(rgb(128, 128, 122)));
  const F = new Face(k, p.xz(0, 0), p.xz(U, 0)), wu = (u: number) => u;
  k.detail(() => { for (let i = 0; i < 6; i++) { const u = wu(2.8), y = 6 + i * 3.9; f6(F, u, y); } });
  function f6(f: Face, u: number, y: number) { const N = 12; for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832; k.tri('metal', f.at(u, y, 0.03), f.at(u + Math.cos(a) * 0.42, y + Math.sin(a) * 0.42, 0.03), f.at(u + Math.cos(b) * 0.42, y + Math.sin(b) * 0.42, 0.03), L(rgb(40, 44, 46))); } }
  F.letters('yeouido_tv', wu(60.5), 24.6, 1.5, { col: rgb(54, 58, 66), d: 0.03, t: 0.16, night: 1.1, day: 0 });
  { const u = wu(60.5), N = 24; for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832, P = (t: number, q: number, e: number): V3 => F.at(u + Math.cos(t) * q, 21.8 + Math.sin(t) * q, e); k.tri('metal', P(a, 0, 0.16), P(a, 1.7, 0.16), P(b, 1.7, 0.16), L(BLUE)); } F.wire('face', Array.from({ length: 7 }, (_, i): V3 => [u - 1.1 + i * 0.37, 21.8 + Math.sin(i * 0.9) * 0.28, 0.22]), 0.3, { col: rgb(206, 210, 206), aux: [0.1, 1.2, 0] }); }
  // the truss: chords, posts, crosses on both sides, ties between
  const red = L(RED), sides = [0.3, -V - 0.3], n = 12, q = (i: number) => -0.6 + ((U + 1.2) * i) / n, P = (u: number, y: number, v: number) => p.p(u, y, v);
  for (const v of sides) { for (const y of [H + 0.4, H + 4, TR]) k.bar('metal', P(q(0), y, v), P(q(n), y, v), 0.55, 0.55, red); for (let i = 0; i <= n; i++) k.bar('metal', P(q(i), H, v), P(q(i), TR, v), 0.5, 0.5, red); for (let i = 0; i < n; i++) k.bar('metal', P(q(i), H + 0.4, v), P(q(i + 1), TR, v), 0.34, 0.34, red), k.bar('metal', P(q(i + 1), H + 0.4, v), P(q(i), TR, v), 0.34, 0.34, red); }
  for (let i = 0; i <= n; i++) for (const y of [H + 4, TR]) k.bar('metal', P(q(i), y, sides[0]), P(q(i), y, sides[1]), 0.34, 0.34, red); k.detail(() => { for (let i = 0; i < n; i++) k.bar('metal', P(q(i), TR, sides[i % 2]), P(q(i + 1), TR, sides[(i + 1) % 2]), 0.22, 0.22, red); });
  // the white machine floor inside it and the round turret with its mast at the western end
  { const c = p.xz(36, -V / 2); k.box('metal', c[0], H, c[1], 20, 3.4, 6, p.yaw, L(rgb(186, 190, 188), 1.5, 0)); const g = p.xz(6, -V / 2); k.tube('stone', g[0], g[1], 3.4, H, TR + 2.4, L(ST, 1.3, 1), 20), k.tube('metal', g[0], g[1], 4.2, TR + 2.4, TR + 3.2, L(rgb(190, 192, 188)), 20), k.tube('metal', g[0], g[1], 3, TR + 3.2, TR + 6, L(rgb(190, 96, 60), 0, 0.6), 16), k.tube('metal', g[0], g[1], 1.4, TR + 6, TR + 8.4, L(rgb(200, 202, 198)), 12); k.detail(() => { for (let i = 0; i < 5; i++) { const a = i * 1.257; dish(k, g[0] + Math.cos(a) * 3.3, TR + 3.2, g[1] + Math.sin(a) * 3.3, 0.55, a); } k.bar('metal', [g[0], TR + 8.4, g[1]], [g[0], TR + 14, g[1]], 0.16, 0.16, L(rgb(176, 70, 52))); }); }
  // the porch for cars before it
  { const b = p.rect(20, 38, 0.8, 21), y = 4.6; k.ring('metal', b, y, y + 1, L(rgb(120, 146, 146), 2, 0)), k.cap('metal', b, y + 1, L(rgb(126, 150, 150), 2, 2)), k.cap('metal', b, y, L(rgb(196, 196, 190), 1.5, 1.5), true); for (const [u, v] of [[21, 20], [37, 20], [21, 11], [37, 11]]) { const c = p.xz(u, v); k.box('stone', c[0], 0, c[1], 0.4, y, 0.4, p.yaw, L(ST, 0.8, 0.8)); } k.detail(() => { for (let u = 22; u < 37; u += 2.6) for (let v = 3; v < 20; v += 3.2) disc(k, p.p(u, y - 0.02, v), 0.13, I(rgb(255, 240, 214), 0.3, 4), 8); }); F.letters('yeouido_tv_new', wu(29), y + 0.2, 0.62, { col: rgb(222, 222, 214), d: 21.1, t: 0.08, night: 1.5, day: 0.15 }); }
  // the studios: a big closed block in pale panels, rows of dark panels on its roof
  const S: V2[] = [[-775.1, 3496.6], [-813.2, 3447.5], [-831.5, 3468], [-826, 3474.6], [-832.4, 3480.2], [-835.4, 3504.8], [-798.7, 3553.2], [-758.1, 3521.7], [-763.3, 3515.1]], SH = 23;
  for (const f of k.faces(S)) { f.rect('metal', 0, f.len, 4.4, SH, 0, L(rgb(178, 178, 170), 1.8, 1.2)), f.rect('stone', 0, f.len, 0, 4.4, 0, L(rgb(132, 128, 120), 1.5, 0.9)); if (f.len < 14) continue; f.glass(2, f.len - 2, 14.6, 16.4, 0.06, { nu: Math.round(f.len / 1.5), nv: 1, col: rgb(50, 60, 62) }); const n = Math.max(1, Math.round(f.len / 11)); for (let i = 0; i < n; i++) { const u = ((i + 0.5) * f.len) / n; if (i % 2) fitOut(k, f, u - 3, u + 3, 0.05, 3.4, 0.02, ['office'], 860 + i); else { f.rect('metal', u - 2.4, u + 2.4, 0, 3.6, 0.04, L(rgb(100, 108, 112), 0, 0.3)); k.detail(() => { f.box('metal', u - 2.8, u + 2.8, 3.7, 3.95, 0, 1.4, L(rgb(150, 154, 152))); camera(f, u + 3.2, 3.6, 0.02); }); } } k.detail(() => { f.box('metal', 1, 1.14, 0, SH - 0.5, 0.02, 0.16, L(rgb(150, 150, 144))); f.wash(0.2, f.len - 0.2, 0.3, 4, 0.06, rgb(90, 78, 58)); }); }
  top(k, S, SH + 0.6, 0.9, rgb(184, 184, 176), rgb(112, 128, 108));
  const sp = new Plan(k, [-798.7, 3553.2], [-758.1, 3521.7]); for (const v of [14, 21, 28]) { const c = sp.xz(24, -v), d = sp.xz(24, v), o = Math.hypot(c[0] + 795, c[1] - 3500) < Math.hypot(d[0] + 795, d[1] - 3500) ? c : d; k.box('metal', o[0], SH + 0.2, o[1], 12, 1, 1.7, sp.yaw, L(rgb(36, 38, 48), 1.6, 1)); }
}

/** The concert hall: a drum of dark blue glass under a green roof, a block of sandstone rising behind it with the name, the lower wings to the north. */
export function tvHall(k: Kit) {
  const C: V2 = [-902.6, 3473.4], R = 28, H = 18.4, SAND = rgb(178, 152, 116), N = 40, GLZ = rgb(22, 44, 54);
  // the drum from its eastern flank round the south to the western
  const at = (i: number, r = R): V2 => { const a = -0.3 + (i / N) * 3.74; return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]; };
  const arc = Array.from({ length: N + 1 }, (_, i) => at(i)), rim: V2[] = [...Array.from({ length: N + 1 }, (_, i) => at(i, R + 1.6)), [-929.6, 3452], [-875, 3452]];
  for (let i = 0; i < N; i++) {
    const f = new Face(k, arc[i + 1], arc[i]), o = i % 5 === 0;
    f.glass(0, f.len, 4.8, H, 0, { nu: 2, nv: 7, col: GLZ, line: 0.035 }), f.box('metal', 0, f.len, 4.3, 4.8, -0.3, 0.25, L(rgb(96, 112, 118)));
    if (i % 2 === 0) { const g = new Face(k, arc[i + 2], arc[i]); hall(g, 0, g.len, 0.05, 4.3, { d: 0, deep: 5, open: [true, true], floor: rgb(150, 132, 112), wall: rgb(150, 108, 76), ceil: rgb(206, 196, 180), lights: 'lines', col: rgb(110, 118, 120), pane: 1.9, doors: i % 8 === 4 ? [g.len / 2] : [], desk: NaN, lifts: 0, gates: 0, people: i % 8 === 0 ? 1 : 0, seed: 900 + i }); }
    k.detail(() => { for (const u of [0, f.len / 2]) f.box('metal', u - 0.05, u + 0.05, 4.8, H, 0, 0.22, L(rgb(96, 116, 124))); if (o) { const q = f.xz(0, 1.1); k.tube('metal', q[0], q[1], 0.14, 0, 4.3, L(STEEL), 10); } });
  }
  k.ring('metal', rim, H, H + 0.9, L(rgb(120, 128, 126), 2, 0)), k.cap('metal', rim, H, L(rgb(150, 150, 144), 1.5, 1.5), true), k.cap('conc', rim, H + 0.9, L(rgb(122, 132, 84)));
  // the sandstone block behind
  const S: V2[] = [[-919, 3452], [-915.7, 3408.4], [-877.4, 3412.1], [-874.9, 3454.4]], SH = 30;
  for (const f of k.faces(S)) { f.rect('stone', 0, f.len, 0, SH, 0, L(SAND, 1.6, 0.8)); k.detail(() => f.wash(0.3, f.len - 0.3, H + 1, SH, 0.05, rgb(120, 82, 44))); if (f.n[1] > 0.6) { f.letters('yeouido_tv_hall', f.len * 0.45, SH - 4.6, 2.6, { col: rgb(214, 210, 198), d: 0.05, t: 0.22, night: 1.5, day: 0.1 }); } }
  top(k, S, SH + 0.5, 0.8, SAND, rgb(124, 134, 88));
  { const q: V2 = [-897, 3430]; k.box('metal', q[0], SH - 0.3, q[1], 5, 2.6, 4, -0.1, L(rgb(190, 192, 188), 1.4, 0)); }
  // the glass wedge between the block and the studios, and the wing to the north
  const W: V2[] = [[-874.9, 3454.4], [-841.6, 3458.9], [-848, 3434], [-876.2, 3430]]; for (const f of k.faces(W)) curtain(f, 0, f.len, 0, 12.5, 0, { w: 1.8, h: 2.1, col: rgb(64, 92, 102), fin: [0.08, 0.14], finCol: rgb(150, 160, 162) }); k.quad('glass', [-874.9, 12.5, 3454.4], [-841.6, 12.5, 3458.9], [-848, 17, 3434], [-876.2, 17, 3430], { col: rgb(86, 116, 124), aux: [-0.03, 0.03, 0] }, [[0, 0], [16, 0], [16, 8], [0, 8]]); k.cap('metal', W, 12.4, L(rgb(120, 124, 122)));
  const Q: V2[] = [[-929.8, 3416.6], [-848.6, 3360.2], [-825.9, 3389.2], [-793, 3431.7], [-813.2, 3447.5], [-831.5, 3468], [-841.6, 3458.9], [-848, 3434], [-876.2, 3430], [-877.4, 3412.1], [-915.7, 3408.4], [-917.9, 3440.1], [-932.4, 3438.7]], QH = 19.6;
  for (const f of k.faces(Q)) { f.rect('stone', 0, f.len, 0, QH, 0, L(rgb(168, 160, 144), 1.6, 0.8)); if (f.len < 20) continue; const n = Math.round(f.len / 8); for (let i = 0; i < n; i++) { const u = ((i + 0.5) * f.len) / n; f.glass(u - 2.8, u + 2.8, 6, 17, 0.05, { nu: 4, nv: 3, col: rgb(46, 60, 64) }); k.detail(() => { for (const y of [5.9, 9.6, 13.3, 17]) f.box('metal', u - 2.9, u + 2.9, y - 0.08, y + 0.08, 0, 0.2, L(rgb(120, 122, 118))); }); if (i % 3 === 1) fitOut(k, f, u - 2.8, u + 2.8, 0.05, 3.4, 0.03, ['office'], 940 + i); else f.rect('metal', u - 2.4, u + 2.4, 0, 3.4, 0.05, L(rgb(104, 106, 102), 0, 0.25)); } }
  top(k, Q, QH + 0.6, 0.9, rgb(174, 168, 152), rgb(150, 152, 146));
  k.detail(() => { for (let i = 0; i < 7; i++) k.box('metal', -850 + i * 6.4, QH - 0.3, 3385 + i * 6.6, 2, 1.8 + (i % 3) * 0.5, 1.5, 0.67, L(rgb(186, 188, 184), 0, 0.2)); });
}

/** The square before the concert hall: granite in a grid, steps round it, a flat fountain, a row of trees, the guards' booth by the road in, the wall with the name. */
export function tvSquare(k: Kit) {
  const lines: [V2, V2][] = [];
  // (its own frame: u towards the south-west, v to the south-east)
  const q = new Plan(k, [-845, 3512], [-905, 3513]); for (let u = 4; u < 56; u += 4) lines.push([q.xz(u, -1), q.xz(u, -38)]); for (let v = -5; v > -38; v -= 4) lines.push([q.xz(1, v), q.xz(58, v)]);
  paving(k, q.rect(0, 59, -39, 0), rgb(142, 130, 112), 1, { lines, col: rgb(112, 104, 94), w: 0.34 });
  const c = q.xz(28, -18), N = 24, r = (R: number): V2[] => Array.from({ length: N }, (_, i) => [c[0] + Math.cos((i / N) * 6.2832) * R, c[1] + Math.sin((i / N) * 6.2832) * R]);
  k.ring('stone', r(5), 0, 0.42, L(rgb(160, 152, 138), 1, 0)), k.cap('stone', r(5), 0.42, L(rgb(168, 160, 146), 1, 0), false, [r(4.4)]), k.cap('glass', r(4.4), 0.32, { col: rgb(48, 66, 70), aux: [0, 0, -1] }); k.detail(() => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.2832, b: V3 = [c[0] + Math.cos(a) * 2.2, 0.3, c[1] + Math.sin(a) * 2.2]; k.bar('face', b, [b[0], 1.5, b[2]], 0.03, 0.03, { col: rgb(206, 216, 220), aux: [0.05, 0.3, 0] }); } });
  for (const [a, b] of [[3, 15], [42, 56]]) { bed(k, q.rect(a, b, -36.5, -33), { seed: 970 + a, h: 0.5, col: rgb(156, 148, 134), dense: 0.9 }); for (const u of [a + 2, a + 6.2, a + 10.2]) { const g = q.xz(u, -34.7); tree(k, g[0], g[1], 7, 80 + u, { y: 0.3 }); } k.detail(() => bench(k, q.xz(a + 3, -32), q.xz(a + 7, -32), { wood: true })); }
  k.detail(() => { for (const [u, v] of [[18, -8], [40, -8], [18, -28], [40, -28]]) { const g = q.xz(u, v); post(k, g[0], g[1], 5.4, q.yaw); } racks(k, q.xz(3, -4), q.xz(11, -4), 10); });
  poles(k, q.xz(50, -6), q.xz(56, -6), 3, 11);
}
