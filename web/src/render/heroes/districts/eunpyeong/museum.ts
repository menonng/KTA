// 은평: the museum of the district and of the 한옥, at the foot of the hill beside the 한옥 village.
import { ball } from '../../indoors';
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type V2, type V3 } from '../../kit';
import { bench, books, card, cctv, chair, DARK, In, inWall, L, landOf, louvre, meadow, notice, picket, pipe, rail, roofGear, row, slimTree, strip, who } from './parts';

/** The hill over its floor (the game's land). */
const land = landOf(1060, -9240, [[-1.74, -2.18, -2.7, -4.4, -5.7, -6.38], [-1.24, -1.78, -2.24, -4.86, -6.14, -6.32], [-0.12, 2.5, 6.16, 2, -4.7, -5.96], [2.04, 6.7, 7.98, 6.44, -2.64, -5.08], [6.2, 10.3, 8.94, 6.04, -1.46, -3.76], [11.56, 13.68, 11.62, 6.6, -0.22, -2.68]]);
/** The ring with its corners rounded, r metres each. */
const round = (ring: V2[], r: number[], n = 8): V2[] => ring.flatMap((p, i) => {
  if (!r[i]) return [p];
  const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], to = (q: V2): V2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) / l) * r[i], p[1] + ((q[1] - p[1]) / l) * r[i]]; }, s = to(a), e = to(b);
  return Array.from({ length: n + 1 }, (_, j): V2 => { const t = j / n, u = 1 - t; return [u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]; });
});

/**
 * A long box of split black slate with round ends floating on pale posts over a balcony of the same stone, the way in beneath it,
 * the ticket window at its left and walls that climb the hill behind. Two photographs, both from the drive: the hill is on their
 * left and the row of five-storey houses on their right, so the balcony's two fronts are the map's east and north-east walls.
 * Height from the map, its division from the photographs. The land inside the outline rises 1 m in 2.5 m (the game's own):
 * the pavement under the balcony and the floor of the hall climb with it, which they do not in truth.
 */
export function museum(k: Kit) {
  const O4: V2 = [1134.7, -9182.1], O3: V2 = [1129.1, -9195.75], O2: V2 = [1109.65, -9211.2], O1: V2 = [1092.9, -9203.5], O0: V2 = [1079.6, -9178.95], O8: V2 = [1093, -9156.7], O7: V2 = [1116.6, -9149.9], O6: V2 = [1121.6, -9163.3], O5: V2 = [1129.5, -9161.3];
  const R = rng(1187), slate = rgb(56, 57, 59), S = L(slate, 0.62, 0.11, 2), pale = L(rgb(104, 100, 92), 0.62, 0.11, 2), cope = L(rgb(38, 39, 41)), post = L(rgb(158, 159, 157), 0, 0), wood = L(rgb(122, 98, 74), 0.18, 0), dk = L(DARK), steel = L(rgb(150, 154, 155)), white = rgb(184, 183, 176);
  const Y1 = 3.9, Y2 = 6.5, Y3 = 9.1, H = 17.4, DN = -4.5;
  const A = new Face(k, O4, O3), B = new Face(k, O3, O2), T = new Face(k, O5, O4), g = (f: Face, u: number, d: number, up = 0): V3 => { const p = f.xz(u, d); return [p[0], land(p[0], p[1]) + up, p[1]]; };
  /** Courses of split stone that stand out of the wall here and there, near by. */
  const split = (f: Face, u0: number, u1: number, y0: number, y1: number, l: Look, n: number) => k.detail(() => { for (let i = 0; i < n; i++) { const u = u0 + R() * (u1 - u0 - 0.7), y = y0 + Math.floor((R() * (y1 - y0 - 0.12)) / 0.11) * 0.11; f.box('stone', u, u + 0.3 + 0.35 * R(), y, y + 0.1, 0, 0.012 + 0.02 * R(), L(shade(l.col, 0.8 + 0.5 * R()))); } });
  // ---- the lower walls: windows where they stand out of the hill, a coping
  const plain = (f: Face, u0: number, u1: number, top: number, hs: Hole[]) => {
    const ok = hs.filter((h) => { const p = f.xz((h.u0 + h.u1) / 2, 0.5); return land(p[0], p[1]) < h.y0 - 0.2; });
    f.wall('brick', u0, u1, DN, top, ok, S), f.box('metal', u0, u1, top, top + 0.09, -0.34, 0.06, cope, true);
    for (const h of ok) f.reveal('brick', h, 0.3, cope), f.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: Math.max(1, Math.round((h.u1 - h.u0) / 0.9)), nv: 1, col: rgb(58, 66, 68), line: 0.05, use: 0 });
  };
  for (const [a, b] of [[O2, O1], [O1, O0], [O0, O8], [O8, O7], [O7, O6], [O6, O5]] as const) { const f = new Face(k, a, b); plain(f, 0, f.len, Y2, row(1.2, f.len - 1.2, Math.max(1, Math.round(f.len / 4.5)), 1.8, 3.6, 5.1)); if (f.len > 10) k.detail(() => (pipe(k, f, 0.8, DN, Y2, L(rgb(58, 60, 62))), louvre(f, f.len - 3.4, f.len - 1.6, 5.3, 6, L(rgb(82, 84, 86))))); }
  // ---- the south wall with the ticket window, its top in steps as the hill climbs
  { const n = T.len, win: Hole = { u0: n - 6.2, u1: n - 2.2, y0: 1.25, y1: 2.65 };
    T.wall('brick', n - 8.4, n, DN, 5.1, [win], S), T.reveal('brick', win, 0.25, cope), T.box('metal', n - 8.4, n, 5.1, 5.19, -0.4, 0.06, cope, true);
    plain(T, n - 14.6, n - 8.4, 5.9, []), plain(T, 0, n - 14.6, 6.8, []);
    for (const [u, y0, y1] of [[n - 8.4, 5.1, 5.9], [n - 14.6, 5.9, 6.8]]) { const e = new Face(k, T.xz(u, 0), T.xz(u, -7)); e.rect('brick', 0, 7, y0 - 0.1, y1, 0, S), e.box('metal', 0, 7, y1, y1 + 0.09, -0.3, 0.05, cope); }
    k.cap('stone', [T.xz(n, -0.4), T.xz(n - 8.4, -0.4), T.xz(n - 8.4, -7), T.xz(n, -7)].reverse() as V2[], 4.9, L(rgb(96, 96, 92), 0.6, 0.6)), split(T, 0.5, n, 1, 5, S, 90);
    k.detail(() => {
      const y = win.y0, oak = rgb(150, 118, 82);
      T.pane(win.u0, win.u1, y, win.y1, -0.22, 0.12, 1.1);
      k.quad('inn', T.at(win.u0, y - 0.3, -0.25), T.at(win.u1, y - 0.3, -0.25), T.at(win.u1, y - 0.3, -2.8), T.at(win.u0, y - 0.3, -2.8), In(rgb(120, 112, 100), 2)), k.quad('inn', T.at(win.u0, win.y1 + 0.1, -2.8), T.at(win.u1, win.y1 + 0.1, -2.8), T.at(win.u1, win.y1 + 0.1, -0.25), T.at(win.u0, win.y1 + 0.1, -0.25), In(rgb(224, 220, 210), 2));
      inWall(k, T, win.u0, win.u1, y - 0.3, win.y1 + 0.1, -2.8, rgb(206, 198, 180), 3), inWall(k, new Face(k, T.xz(win.u0, -0.25), T.xz(win.u0, -2.8)), 0, 2.55, y - 0.3, win.y1 + 0.1, 0, rgb(206, 198, 180), 1.5), inWall(k, new Face(k, T.xz(win.u1, -2.8), T.xz(win.u1, -0.25)), 0, 2.55, y - 0.3, win.y1 + 0.1, 0, rgb(206, 198, 180), 1.5);
      T.box('inn', win.u0, win.u1, y - 0.02, y + 0.03, -0.9, -0.26, In(oak, 1)), who(k, T, n - 5, y - 0.72, -1.2, 0, false, 1.2), who(k, T, n - 3.3, y - 0.72, -1.4, 0.4, false, 1.4), T.box('inn', n - 4.6, n - 4.1, y + 0.05, y + 0.4, -0.85, -0.8, In(rgb(40, 42, 46), 0.9)), strip(k, T.at(win.u0 + 0.3, win.y1 + 0.05, -1), T.at(win.u1 - 0.3, win.y1 + 0.05, -1), 0.14), T.pic('eunpyeong_show', win.u0 + 0.3, win.u0 + 1, y + 0.1, y + 1.1, -2.77, 0.2, 2.8);
      for (let i = 0; i <= 3; i++) { const u = win.u0 + ((win.u1 - win.u0) * i) / 3; T.box('metal', u - 0.03, u + 0.03, y, win.y1, -0.27, -0.16, dk); }
      T.box('metal', win.u0 - 0.1, win.u1 + 0.1, y - 0.07, y, -0.05, 0.3, cope), T.letters('eunpyeong_ticket', n - 4.2, 3.05, 0.42, { col: white, d: 0.02, t: 0.05, day: 0.03, night: 0.8 });
      notice(k, T, 'eunpyeong_fees', n - 1.15, 1.3, 1.05, 0.05, 0.15), notice(k, T, 'eunpyeong_plan', n - 7.3, 1.1, 1, 0.05, 0.1), cctv(T, n - 0.5, 4.4);
      // a queue's rails before the window, rocks and low pines up the slope
      for (let i = 0; i < 4; i++) { const u = n - 6 + i * 1.3, a = g(T, u, 1), b = g(T, u, 2.1); for (const p of [a, b]) k.bar('metal', p, [p[0], p[1] + 0.95, p[2]], 0.045, 0.045, steel); k.bar('metal', [a[0], a[1] + 0.95, a[2]], [b[0], b[1] + 0.95, b[2]], 0.045, 0.045, steel); }
      for (let i = 0; i < 26; i++) { const u = 0.6 + (i % 13) * 0.95, d = 1 + Math.floor(i / 13) * 0.9 + R() * 0.4, p = g(T, u, d, 0.12); ball(k, 'conc', p, 0.4 + 0.3 * R(), L(shade(rgb(138, 134, 126), 0.8 + 0.3 * R())), 7, 0.75); }
      for (let i = 0; i < 9; i++) { const p = g(T, 1.2 + i * 1.35, 0.5, 0.05); k.shrub(p[0], p[1], p[2], 0.5 + R() * 0.35, 70 + i); }
      const s = T.xz(n - 9.2, 0.18); k.tube('metal', s[0], s[1], 0.05, 0.4, 5.6, steel, 7);
    }); }

  // ---- under the balcony: a pavement that climbs to the glass, pale posts, the hall behind
  const GD = -2.9, GU = A.len - 1.2, floor = (u: number, d: number) => { const p = A.xz(u, d); return Math.max(land(p[0], p[1]) + 0.06, 0); }, gp = (u: number, d: number): V3 => A.at(u, floor(u, d), d), pave = L(rgb(126, 125, 121), 0.6, 0.3);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const a = (A.len * i) / 8, b = (A.len * (i + 1)) / 8, c = (GD * (j + 1)) / 3, d = (GD * j) / 3; k.tri('conc', gp(a, d), gp(b, d), gp(b, c), pave), k.tri('conc', gp(a, d), gp(b, c), gp(a, c), pave); }
  { const q = (u: number, d: number): V3 => g(B, u, d, 0.06); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const a = -0.4 + i * 1.67, b = a + 1.67, d = -j, c = -j - 1; k.tri('conc', q(a, d), q(b, d), q(b, c), pave), k.tri('conc', q(a, d), q(b, c), q(a, c), pave); } }
  for (let i = 0; i < 3; i++) for (const f of [A, B]) { const w = f === A ? f.len : 4.6, y = -i * 0.17; f.box('conc', 0, w, y - 1.2, y, i * 0.34 - 0.02, (i + 1) * 0.34, L(rgb(140, 138, 132), 1.2, 0), true); }
  { const f = new Face(k, B.xz(4.6, -3.4), B.xz(4.6, 0)); f.rect('brick', 0, 3.4, -1, Y1, 0, S), new Face(k, A.xz(0.02, 0), A.xz(0.02, -4)).rect('brick', 0, 4, -1, Y1, 0, S); }
  const y0 = (u: number) => floor(u, GD) + 0.02, corner = A.xz(GU, GD), C2 = new Face(k, corner, B.xz(4.6, -2.2));
  C2.rect('brick', 0, C2.len, -1, Y1, 0, S);
  A.rect('metal', 0, GU, 3.35, Y1, GD - 0.02, L(rgb(44, 46, 48))), A.pane(0, GU, 0.3, 3.35, GD, 0.16, 1.15);
  k.detail(() => {
    const oak = rgb(168, 126, 82), D = -7.2, y = (u: number, d: number) => floor(u, d) + 0.05;
    for (let i = 0; i <= 10; i++) { const u = (GU * i) / 10; A.box('metal', u - 0.035, u + 0.035, y0(u) - 0.2, 3.35, GD - 0.06, GD + 0.06, dk); }
    for (const v of [2.75, 3.32]) A.box('metal', 0, GU, v - 0.035, v + 0.035, GD - 0.06, GD + 0.06, dk);
    // (the hall: boards in broad steps up to a wall of books, a desk, tables, screens with the show)
    const rows = 5, ds = (GD - D) / rows;
    for (let i = 0; i < rows; i++) { const d = GD - i * ds, v = Math.max(y(0, d - ds), y(GU / 2, d - ds), y(GU, d - ds)), lo = i ? 0 : y0(0) - 0.3; k.quad('inn', A.at(0, v, d), A.at(GU, v, d), A.at(GU, v, d - ds), A.at(0, v, d - ds), In(i ? rgb(132, 112, 88) : rgb(104, 102, 98), i + 1), [[1000, 0], [1013, 0], [1013, 1], [1000, 1]]), A.rect('inn', 0, GU, Math.min(lo, v - 0.6), v, d, In(rgb(104, 86, 66), i + 1)); }
    k.quad('inn', A.at(0, 4.5, D), A.at(GU, 4.5, D), A.at(GU, 4.5, GD - 0.1), A.at(0, 4.5, GD - 0.1), In(rgb(168, 120, 84), 3)), inWall(k, A, 0, GU, 1, 4.5, D, rgb(196, 176, 142), 5), inWall(k, new Face(k, A.xz(0.05, GD), A.xz(0.05, D)), 0, -D + GD, 0, 4.5, 0, rgb(196, 176, 142), 3), inWall(k, new Face(k, A.xz(GU, D), A.xz(GU, GD)), 0, -D + GD, 0, 4.5, 0, rgb(188, 182, 172), 3);
    const top = Math.max(y(0, D), y(GU, D), y(GU / 2, D)); books(k, A, 0.5, 6.4, top, 4, D + 0.02, 4, 31, oak), books(k, A, 9.2, GU - 0.4, top, 4, D + 0.02, 4, 32, oak);
    for (const [id, u] of [['eunpyeong_show', 7.1], ['eunpyeong_show2', 8.4]] as const) { const s = k.page.at(id), w = id === 'eunpyeong_show' ? 1 : 0.55; A.pic(id, u - w / 2, u + w / 2, top + 0.15, top + 0.15 + w / s.w, D + 0.05, 0.3, 4); }
    const v1 = Math.max(y(0, GD - ds), y(GU, GD - ds), y(GU / 2, GD - ds)), v2 = Math.max(y(0, GD - 2 * ds), y(GU, GD - 2 * ds), y(GU / 2, GD - 2 * ds));
    A.box('inn', 8.6, 11.6, v1, v1 + 1, GD - 0.8, GD - 0.35, In(oak, 1)), A.box('inn', 8.5, 11.7, v1 + 1, v1 + 1.05, GD - 0.85, GD - 0.3, In(rgb(222, 218, 208), 1)), who(k, A, 9.3, v2, GD - 1.3, 0, false, 1.4), who(k, A, 10.8, v2, GD - 1.3, 0.3, false, 1.4);
    for (const u of [1.6, 3.7, 5.8]) { A.box('inn', u - 0.55, u + 0.55, v1 + 0.7, v1 + 0.74, GD - 0.75, GD - 0.2, In(oak, 0.7)), A.box('inn', u - 0.04, u + 0.04, v1, v1 + 0.7, GD - 0.5, GD - 0.44, In(rgb(60, 60, 62), 0.7)), chair(k, A, u, v2, GD - 1.25, 0, rgb(120, 82, 58), 1.2); if (u > 2) who(k, A, u, v2, GD - 1.22, 0, true, 1.2); }
    who(k, A, 7.4, v2, GD - 1.5, 2.6, false, 1.6);
    for (const u of [1, 3.6, 6.2, 8.8, 11.4]) strip(k, A.at(u, 4.44, GD - 0.3), A.at(u, 4.44, D + 0.5), 0.1);
    // doors: a frame of steel, bars, the word over it, notices on the glass, a mat, a fire brigade's box
    for (const u of [7.1, 8.05]) A.box('metal', u - 0.014, u + 0.014, y0(u) + 0.8, y0(u) + 1.5, GD + 0.06, GD + 0.1, steel);
    for (const u of [6.45, 7.57, 8.7]) A.box('metal', u - 0.05, u + 0.05, y0(u) - 0.2, 2.75, GD - 0.07, GD + 0.08, L(rgb(96, 98, 98)));
    A.letters('eunpyeong_gate', 7.6, 3.47, 0.3, { col: white, d: GD, t: 0.05, day: 0.03, night: 0.8 }), A.letters('eunpyeong_study', 2.9, 3.47, 0.3, { col: white, d: GD, t: 0.05, day: 0.03, night: 0.8 });
    for (const [id, u, w] of [['eunpyeong_hours', 5.6, 0.5], ['eunpyeong_fees', 9.5, 0.5], ['eunpyeong_event', 10.9, 0.5]] as const) { const s = k.page.at(id), v = y0(u) + 0.95; A.pic(id, u - w / 2, u + w / 2, v, v + w / s.w, GD + 0.02, 0.05, 0.1, 'sign'); }
    C2.box('metal', 0.5, 1.1, 1.7, 2.5, 0, 0.14, L(rgb(140, 52, 46)));
    { const a = g(A, 11.9, -1.7, 0.1), f = new Face(k, A.xz(11.6, -1.7), A.xz(12.3, -1.7)); f.box('metal', 0, 0.7, a[1], a[1] + 1.7, -0.06, 0, L(rgb(52, 54, 56)), true), f.pic('eunpyeong_show', 0.05, 0.65, a[1] + 0.7, a[1] + 1.6, 0.01, 0.1, 0.1, 'sign'); }
    for (const [u, d] of [[1.6, -1], [4, -1], [6.4, -1], [8.8, -1], [11.2, -1], [2.8, -2.2], [7.6, -2.2], [10, -2.2]]) { const q = [-0.1, 0.1]; k.quad('inn', A.at(u + q[0], Y1 - 0.012, d + q[0]), A.at(u + q[1], Y1 - 0.012, d + q[0]), A.at(u + q[1], Y1 - 0.012, d + q[1]), A.at(u + q[0], Y1 - 0.012, d + q[1]), In(rgb(255, 238, 208), 1, 2.4)); }
  });
  const column = (f: Face, u: number, d: number, b: number, t: number, r = 0.42) => { const p = f.xz(u, d); k.tube('metal', p[0], p[1], r, b, t, post, 22), k.detail(() => (k.tube('metal', p[0], p[1], r + 0.02, t - 0.05, t, L(rgb(120, 121, 120)), 22), b < 2 && k.tube('metal', p[0], p[1], r + 0.012, b + 0.05, b + 0.25, L(rgb(96, 98, 98)), 22))); };
  column(A, 4.6, -0.75, -1, Y1), column(A, 12.9, -0.8, -1, Y1), column(B, 3.9, -0.8, -1, Y1);
  k.detail(() => { const p = A.xz(4.6, -0.3), f = new Face(k, A.xz(4.35, -0.31), A.xz(4.85, -0.31)); void p; notice(k, f, 'eunpyeong_rules', 0.25, 0.9, 0.34, 0.02); });
  // ---- the north-east wall: glazed beside the posts, then solid with a row of small windows
  { const gl: Hole = { u0: 5, u1: 12.2, y0: 1.5, y1: 3.5 }, hs = row(14.5, 23.5, 3, 1.1, 2, 3.4);
    B.wall('brick', 4.6, B.len, DN, Y1, [gl, ...hs], S), B.reveal('brick', gl, 0.5, cope), B.glass(gl.u0, gl.u1, gl.y0, gl.y1, -0.5, { nu: 6, nv: 1, col: rgb(48, 56, 58), line: 0.06, use: 2 });
    for (const h of hs) B.reveal('brick', h, 0.3, cope), B.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: 1, nv: 2, col: rgb(58, 66, 68), line: 0.05, use: 0 }), k.detail(() => B.box('stone', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.07, h.y0, 0, 0.07, L(rgb(120, 118, 112))));
    split(B, 12.6, B.len, 1, Y1, S, 60); k.detail(() => (notice(k, B, 'eunpyeong_event', 13.3, 1.9, 0.7, 0.04, 0.1), notice(k, B, 'eunpyeong_hours', 18.9, 1.9, 0.7, 0.04, 0.1))); }
  // ---- the balcony: a band of split stone round the corner, pale where it faces east, its underside boarded
  const band = round([A.xz(0, 0), O3, O2], [0, 2.4, 0], 6), inner: V2[] = [B.xz(B.len, -3), B.xz(4, -7.5), A.xz(0, -7.5)], under: V2[] = [...band, ...inner];
  k.cap('metal', under, Y1, L(rgb(150, 140, 126), 0.3, 0), true), k.cap('stone', under, Y2 - 1.15, L(rgb(108, 106, 100), 0.6, 0.6));
  for (let i = 0; i + 1 < band.length; i++) {
    const f = new Face(k, band[i], band[i + 1]), l = i < 3 ? pale : i < 5 ? L(rgb(100, 98, 94), 0.62, 0.11, 2) : S;
    f.box('brick', 0, f.len, Y1, Y2, -0.35, 0, l, true), f.box('metal', 0, f.len, Y2, Y2 + 0.09, -0.4, 0.06, cope, true), f.box('metal', 0, f.len, Y1 - 0.05, Y1, -0.35, 0.03, cope);
    if (f.len > 3) split(f, 0.1, f.len, Y1 + 0.1, Y2 - 0.1, l, Math.round(f.len * 9));
  }
  { const e = new Face(k, A.xz(0, -7), A.xz(0, 0)); e.rect('brick', 0, 7, 5, Y2, 0, pale); }
  k.detail(() => { // a cloth hung from it
    const s = k.page.at('eunpyeong_show'), f = B; void s;
    f.box('metal', 7, 12.4, Y2 - 1.75, Y2 - 0.1, 0.03, 0.05, L(rgb(142, 150, 84))), f.letters('eunpyeong_cloth', 9.9, Y2 - 1.15, 0.5, { col: rgb(52, 58, 44), d: 0.052, t: 0, day: 0.02, night: 0.02 });
    for (const u of [7, 12.4]) f.wire('metal', [[u, Y2 - 0.1, 0.05], [u, Y2 + 0.1, -0.1]], 0.015, steel);
  });
  k.cap('stone', [O0, O1, O2, B.xz(B.len, -3), B.xz(4, -7.5), A.xz(0, -7.5), T.xz(T.len, -7), T.xz(T.len - 8.4, -7), T.xz(T.len - 8.4, 0), O5, O6, O7, O8], Y2 - 0.3, L(rgb(104, 104, 100), 0.6, 0.6));
  // ---- the box: round at its ends, every course a hair in or out, rust run down from the coping
  const N: V2 = [1132.4, -9181.9], E: V2 = [1108.9, -9209.2], bx = round([N, E, [1094, -9195.9], [1117.2, -9168.6]], [5.2, 4, 3, 5], 9);
  const nm = new Face(k, bx[9], bx[10]);
  for (let i = 0; i < bx.length; i++) {
    const f = new Face(k, bx[i], bx[(i + 1) % bx.length]), east = f.n[0] > 0.86 && f.n[1] > -0.55, l = east ? pale : i < 9 && f.n[1] > -0.62 ? L(rgb(78, 76, 72), 0.62, 0.11, 2) : S;
    f.rect('brick', 0, f.len, Y3, H, 0, l), f.box('metal', -0.05, f.len + 0.05, H, H + 0.16, -0.5, 0.1, cope, true), f.box('metal', 0, f.len, Y3 - 0.05, Y3 + 0.02, -0.3, 0.03, cope), f.rect('conc', 0, f.len, H - 0.5, H, -0.5, L(rgb(96, 96, 94)));
    if (i < 10) split(f, 0, f.len, Y3 + 0.2, H - 0.2, l, Math.round(f.len * 8));
  }
  k.cap('metal', bx, Y3, wood, true), k.cap('conc', bx, H - 0.5, L(rgb(126, 124, 118), 2, 2));
  k.detail(() => {
    for (let i = 0; i < 17; i++) { const u = 1 + R() * (nm.len - 3), w = 0.3 + R() * 1.3, y = H - 1 - R() * 3.6 * (i % 3 ? 0.6 : 1), t = 0.85 + 0.3 * R(); nm.plate('brick', [[u + w * 0.35, y], [u + w * 0.5, y - 0.5 * R()], [u + w, y + 1], [u + w * 0.9, H], [u, H], [u + w * 0.1, y + 0.8]], 0.003, 0.008, L([0.102 * t, 0.062 * t, 0.045 * t], 0.62, 0.11, 2)); }
    for (const [u, d] of [[3, -2], [8, -2.6], [13, -2], [18, -2.6], [23, -2], [28, -2.6], [5.5, -5], [15.5, -5], [25.5, -5]]) k.quad('inn', nm.at(u - 0.12, Y3 - 0.012, d - 0.12), nm.at(u + 0.12, Y3 - 0.012, d - 0.12), nm.at(u + 0.12, Y3 - 0.012, d + 0.12), nm.at(u - 0.12, Y3 - 0.012, d + 0.12), In(rgb(255, 236, 204), 1, 2.4));
  });
  // between balcony and box: rooms far back behind glass, posts, a rail, tables out of doors
  const core = [nm.xz(2, -5.6), nm.xz(nm.len - 3, -5.6), nm.xz(nm.len - 3, -13), nm.xz(2, -13)] as V2[];
  for (const f of k.faces(core)) f.glass(0, f.len, Y2 - 0.4, Y3, 0, { nu: Math.round(f.len / 1.5), nv: 1, col: rgb(60, 68, 68), line: 0.06, use: 2 });
  for (const u of [0.4, 8, 16.5, 25, nm.len - 1]) column(nm, u, -1.8, Y2 - 1.2, Y3, 0.36);
  { const q = new Face(k, bx[bx.length - 1], bx[0]); column(q, q.len / 2, -1.6, Y2 - 1.2, Y3, 0.36); }
  // ---- the name in pale letters, over it the line of a roof with its rafters
  { const u0 = 5.4, l = { col: white, aux: [0.05, 0.9, 0] as V3 }, y = 14.15;
    nm.letters('eunpyeong_museum', u0 + 4.1, y, 1.02, { col: white, d: 0.05, t: 0.1, day: 0.05, night: 0.9, align: 'left' }), nm.letters('eunpyeong_museum_en', u0 + 4.1, y - 0.62, 0.42, { col: white, d: 0.05, t: 0.05, day: 0.05, night: 0.8, align: 'left' });
    nm.plate('face', [[u0, y + 0.95], [u0 + 1.7, y + 1.5], [u0 + 3.4, y + 0.95], [u0 + 3.4, y + 1.1], [u0 + 1.7, y + 1.68], [u0, y + 1.1]], 0.04, 0.12, l), nm.box('face', u0 + 0.2, u0 + 3.2, y + 0.5, y + 0.62, 0.04, 0.12, l);
    for (let i = 0; i < 5; i++) nm.box('face', u0 + 0.45 + i * 0.6, u0 + 0.57 + i * 0.6, y - 0.1 + (i % 2) * 0.05, y + 0.4, 0.04, 0.12, l); }
  // ---- on the roof: a look-out with boards, rails and benches towards the mountain, a stair head, machines
  k.detail(() => {
    const y = H - 0.5;
    k.quad('conc', nm.at(5, y + 0.05, -2), nm.at(20, y + 0.05, -2), nm.at(20, y + 0.05, -9), nm.at(5, y + 0.05, -9), L(rgb(128, 92, 64), 0.14, 2.4)), rail(k, nm, [[4, y, -1.2], [nm.len - 3, y, -1.2]], 1.35, L(rgb(112, 74, 50)), 3, 1.8), rail(k, nm, [[4, y, -14], [nm.len - 3, y, -14]], 1.35, L(rgb(112, 74, 50)), 3, 1.8);
    for (const u of [8, 12.5, 17]) bench(k, nm, u, -4, y + 0.05, 2);
    roofGear(k, nm, 25, -9, y, 4);
  });
  // ---- before it: lawn, pines, two carved posts, little stone men, lamps, boxes of flowers, benches
  k.detail(() => {
    const lawn: V2[] = [B.xz(13.5, 1), B.xz(24, 1), B.xz(24, 4.6), B.xz(13.5, 4.6)], gy = (x: number, z: number) => land(x, z) + 0.05;
    meadow(k, lawn, gy, 7, 77, 0.16);
    for (const [u, d, h, s] of [[6.8, 1.9, 5.4, 5], [21, 3.2, 4.8, 9]] as const) { const p = g(B, u, d, -0.1); k.pine(p[0], p[1], p[2], h, s); }
    for (const [u, d, h, s] of [[15.6, 3.6, 5.2, 14], [26.5, 2.6, 5.6, 17]] as const) { const p = g(B, u, d, -0.1); slimTree(k, p[0], p[1], p[2], h, s, 0.9); }
    for (const [u, d] of [[11.2, 1.3], [12.3, 1.5]]) { const p = g(B, u, d), w = L(rgb(112, 84, 60)); k.tube('conc', p[0], p[2], 0.17, p[1] - 0.2, p[1] + 2.3, w, 9), ball(k, 'conc', [p[0], p[1] + 2.45, p[2]], 0.24, w, 9, 1.2), k.tube('conc', p[0], p[2], 0.27, p[1] + 2.62, p[1] + 2.68, L(rgb(74, 58, 44)), 9); for (let i = 0; i < 3; i++) k.tube('conc', p[0], p[2], 0.185, p[1] + 0.5 + i * 0.5, p[1] + 0.56 + i * 0.5, L(rgb(80, 60, 44)), 9); }
    for (const [u, d] of [[14.6, 2], [17, 2.6], [19, 1.8], [22.6, 2.2]]) { const p = g(B, u, d), s = L(rgb(164, 156, 138)); k.tube('stone', p[0], p[2], 0.2, p[1] - 0.1, p[1] + 0.55, s, 8), ball(k, 'conc', [p[0], p[1] + 0.68, p[2]], 0.17, s, 9, 1.1), k.box('stone', p[0], p[1] + 0.3, p[2], 0.34, 0.1, 0.34, 0.5, s); }
    for (const [f, u, d] of [[B, 13.2, 4.8], [B, 18, 4.9], [B, 23, 4.9], [A, 9.5, 1.7]] as const) { const p = g(f, u, d); k.box('conc', p[0], p[1] - 0.1, p[2], 0.17, 0.72, 0.17, 0.5, L(rgb(58, 54, 50))), k.box('lamp', p[0], p[1] + 0.62, p[2], 0.14, 0.16, 0.14, 0.5, { col: rgb(255, 226, 178), aux: [0.1, 1.9, 0] }), k.box('conc', p[0], p[1] + 0.78, p[2], 0.18, 0.05, 0.18, 0.5, L(rgb(58, 54, 50))); }
    for (const [u, d] of [[0.9, 1.9], [2.4, 2.1], [9.4, 1.4]]) { const p = g(B, u, d); k.box('metal', p[0], p[1] - 0.1, p[2], 0.8, 0.5, 0.8, 0.6, L(rgb(120, 92, 66), 0.12, 0)), k.shrub(p[0], p[1] + 0.35, p[2], 0.5, 610 + u * 3), card(k, 'eunpyeong_twig', [p[0], p[1] + 0.5, p[2]], u, 0.3, 0.7, 0.2, 0.7, [p[0], p[1], p[2]]); }
    bench(k, B, 16.4, 1.1, g(B, 16.4, 1.1)[1], 1.7), bench(k, B, 20, 1.1, g(B, 20, 1.1)[1], 1.7);
    for (let i = 0; i < 12; i++) { const p = g(B, 13.4 + i * 0.95, 0.45, -0.1); k.shrub(p[0], p[1], p[2], 0.42 + R() * 0.14, 640 + i); }
    { const p = g(A, 2, 2), f = new Face(k, A.xz(1.7, 2), A.xz(2.3, 2)); f.box('metal', 0, 0.6, p[1] - 0.2, p[1] + 2.2, -0.14, 0, L(rgb(178, 180, 178)), true), f.pic('eunpyeong_show2', 0.06, 0.54, p[1] + 0.5, p[1] + 2.07, 0.01, 0.1, 0.1, 'sign'); }
    picket(k, [B.at(4.7, land(...B.xz(4.7, 0.3)), 0.3), B.at(5.9, land(...B.xz(5.9, 0.3)), 0.3)], 0.9, steel, 0.14);
  });
}
