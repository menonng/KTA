// 공덕 네거리: the tower of white bands with ribbons of blue glass between them, a stack of open balconies in the middle of its front,
// the café on its corner and the hall under a long black canopy.
import { Face, inset, rgb, rng, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { coffee } from '../itaewon/rooms';
import { camera, condenser, doors, drain } from '../ydp/fittings';
import { coping, DARK, floors, grid, hedge, L, roofRow, STEEL, topGear, WARM, WHITE, type Span } from './parts';

/** Plan from the map. Bays (9.4, five of 6.1, 8.7), storeys of 3.55 m and the podium of 8.5 m from 1473133913176996, 712449316603390, 657567509413284. */
export function bands(k: Kit) {
  const N: V2 = [2218.9, 1593.85], W: V2 = [2192.4, 1634.55], S: V2 = [2211.2, 1646.75], a1: V2 = [2219.9, 1633.4], a2: V2 = [2213.95, 1629.6], b1: V2 = [2223.25, 1615.35], b2: V2 = [2229.2, 1619.2], E: V2 = [2237.85, 1605.95];
  const ring = [N, W, S, a1, a2, b1, b2, E], NW = new Face(k, N, W), NE = new Face(k, E, N), rest = [new Face(k, W, S), new Face(k, S, a1), new Face(k, a1, a2), new Face(k, a2, b1), new Face(k, b1, b2), new Face(k, b2, E)], w = NW.len;
  const G = 8.5, n = 18, F = 3.55, T = 75, stone = L(rgb(178, 175, 167), 3.05, 0.9), post = L(rgb(170, 168, 161), 0, 1.5), glass = rgb(34, 52, 100), black = L(rgb(40, 43, 50), 3.05, 0), iron = L(DARK), steel = L(STEEL);
  const win = floors(G, n, F, 1.8, F - 0.01);
  /** One ribbon a storey, its panes 1.4 m, every third with a narrow vent. */
  const ribbon = (f: Face, u0: number, u1: number, e0 = 0.95, e1 = 0.95, vents = true) => {
    const nu = Math.max(1, Math.round((u1 - u0 - e0 - e1) / 1.43)), s = (u1 - u0 - e0 - e1) / nu;
    grid(k, f, u0, u1, G, T, [[u0 + e0, u1 - e1]], win, { look: stone, r: 0.34, out: 0, glass: () => ({ nu, nv: 1, col: glass, line: 0.011 }) });
    k.detail(() => { for (const [y, q] of win) { for (const e of [y + 0.03, q - 0.03]) f.rect('metal', u0 + e0, u1 - e1, e - 0.03, e + 0.03, -0.29, L(rgb(52, 56, 66))); for (let i = 1; i < nu; i++) f.rect('metal', u0 + e0 + i * s - 0.028, u0 + e0 + i * s + 0.028, y, q, -0.29, L(rgb(52, 56, 66))); for (let i = 1; i < nu && vents; i += 5) f.box('metal', u0 + e0 + i * s + 0.06, u0 + e0 + i * s + 0.56, y + 0.1, q - 0.1, -0.33, -0.27, L(rgb(30, 36, 52))); } });
  };
  // ---- the front: ribbons on either side of the balconies, which stand open between two round columns
  const A = 21.4, B = 28.6;
  ribbon(NW, 0, A, 0.95, 0.1), ribbon(NW, B, w, 0.1, 0.95), ribbon(NE, 0, NE.len);
  NW.wall('stone', A, B, G, T, win.map(([p, q]) => ({ u0: A, u1: B, y0: p, y1: q })), stone);
  for (const [p, q] of win) {
    for (const [y, up] of [[p, true], [q, false]] as [number, boolean][]) { const P = (u: number, d: number) => NW.at(u, y, d); if (up) k.quad('stone', P(A, 0), P(B, 0), P(B, -1.7), P(A, -1.7), L(rgb(128, 126, 120), 0.6, 0.6)); else k.quad('stone', P(A, -1.7), P(B, -1.7), P(B, 0), P(A, 0), stone); }
    for (const [a, e, g] of [[A, -1.7, 0], [B, 0, -1.7]]) new Face(k, NW.xz(a, e), NW.xz(a, g)).rect('stone', 0, 1.7, p, q, 0, stone);
    NW.glass(A, B, p, q, -1.7, { nu: 5, nv: 1, col: rgb(52, 62, 84), line: 0.045, dark: false });
  }
  for (const u of [A + 0.55, B - 0.55]) { const c = NW.xz(u, -0.52); k.tube('stone', c[0], c[1], 0.5, G, T - 1.6, post, 14); }
  k.detail(() => { for (const [p] of win) { for (const h of [0.42, 0.72]) NW.box('metal', A + 1.05, B - 1.05, p + h, p + h + 0.04, -0.14, -0.1, steel); for (let u = A + 1.2; u < B - 1.1; u += 1.35) NW.box('metal', u, u + 0.035, p, p + 0.74, -0.14, -0.1, steel); } });
  for (const f of rest) if (f.len > 8) ribbon(f, 0, f.len, 0.95, 0.95, false); else f.rect('stone', 0, f.len, G, T, 0, stone);

  // ---- the podium. Seven bays between piers: café (two), the hall under the canopy (three), a shop, an empty one to let
  const piers = [0.45, 9.4, 15.5, 21.6, 27.7, 33.8, 39.9, w - 0.45], D = -0.75;
  const bay = (i: number): Span => [piers[i] + (i ? 0.5 : 0.45), piers[i + 1] - (i < 6 ? 0.5 : 0.45)];
  for (const [i, u] of piers.entries()) {
    if (i === 3 || i === 4) { const c = NW.xz(u, -0.5); k.tube('stone', c[0], c[1], 0.5, 0, G, post, 16), k.detail(() => k.tube('stone', c[0], c[1], 0.56, 0, 0.3, L(rgb(120, 118, 112)), 16)); }
    else { const h = i === 0 || i === 7 ? 0.45 : 0.5; NW.box('stone', u - h, u + h, 0, G, D - 0.9, 0.02, post), k.detail(() => NW.box('stone', u - h - 0.03, u + h + 0.03, 0, 0.32, D, 0.05, L(rgb(120, 118, 112)))); }
  }
  k.quad('stone', NW.at(0, G, -2.4), NW.at(w, G, -2.4), NW.at(w, G, 0), NW.at(0, G, 0), stone);
  const frame = (f: Face, a: number, b: number, y0: number, y1: number, c: number, d: number, ys: number[] = []) => k.detail(() => { for (let j = 0; j <= c; j++) { const u = a + ((b - a) * j) / c; f.box('metal', Math.max(a, u - 0.035), Math.min(b, u + 0.035), y0, y1, d, d + 0.1, iron); } for (const y of [y0 + 0.035, ...ys, y1 - 0.035]) f.box('metal', a, b, y - 0.035, y + 0.035, d, d + 0.09, iron); });
  const second = (f: Face, a: number, b: number, c: number, d = D) => { f.glass(a, b, 6.75, G - 0.05, d, { nu: c, nv: 1, col: rgb(74, 66, 58), line: 0.05, use: 2 }), f.box('stone', a, b, 5.05, 6.75, d - 0.1, d + 0.5, stone); };
  for (const i of [0, 1, 5, 6]) {
    const [a, b] = bay(i); second(NW, a, b, i % 5 ? 3 : 5), NW.box('stone', a, b, 0, 0.25, D - 0.1, D + 0.35, L(rgb(132, 130, 124), 1.5, 0));
    if (i === 0) coffee(k, NW, [a, b, 0.25, 5.05], D, 531, { deep: 6.5, wall: rgb(128, 112, 94), people: 0.35 }), NW.pane(a, b, 0.25, 5.05, D, 0.16, 1.4);
    else fitOut(k, NW, a, b, 0.25, 5.05, D, [i === 1 ? 'cafe' : i === 5 ? 'lobby' : 'office'], i), NW.pane(a, b, 0.25, 5.05, D + 0.012, 0.16, 1.4);
    frame(NW, a, b, 0.25, 5.05, i === 0 ? 5 : 3, D, i === 0 ? [] : [2.75]);
  }
  doors(NW, bay(1)[0] + 0.1, bay(1)[0] + 1.75, 0.25, 2.72, D + 0.06, L(rgb(120, 122, 124)));
  { const [a, b] = bay(1), m = b - 1.6, c = (r: number): V2[] => Array.from({ length: 22 }, (_, i) => [m + Math.cos(i * 0.2856) * r, 3.9 + Math.sin(i * 0.2856) * r]); NW.plate('face', c(0.52), D + 0.14, D + 0.2, { col: rgb(168, 170, 164), aux: [0.1, 0.9, 0] }), NW.plate('face', c(0.42), D + 0.2, D + 0.22, { col: rgb(42, 92, 72), aux: [0.1, 0.8, 0] }), NW.plate('face', [[m - 0.2, 3.72], [m + 0.2, 3.72], [m + 0.27, 4.05], [m - 0.27, 4.05]], D + 0.22, D + 0.24, { col: rgb(186, 188, 182), aux: [0.1, 0.9, 0] }); }
  // (bay 6: the way in to a clinic's lift, its poster; bay 7: a banner that it is to let)
  { const [a, b] = bay(5); doors(NW, a + 0.3, a + 2.5, 0.25, 2.72, D + 0.06), NW.box('metal', b - 1.5, b - 0.1, 0.35, 4.6, D + 0.02, D + 0.12, L(rgb(166, 162, 152))), k.detail(() => { NW.rect('metal', b - 1.38, b - 0.22, 2.4, 3.9, D + 0.125, L(rgb(70, 58, 50))), NW.plate('metal', Array.from({ length: 18 }, (_, i) => [b - 0.8 + Math.cos(i * 0.349) * 0.36, 3.15 + Math.sin(i * 0.349) * 0.36] as V2), D + 0.125, D + 0.13, L(rgb(168, 150, 120))), NW.letters('gongdeok_haeoreum', b - 0.8, 4.15, 0.14, { col: rgb(70, 64, 58), d: D + 0.125, t: 0, day: 0, night: 0.2 }); }); }
  { const [a, b] = bay(6), m = a + 1.7; k.detail(() => { NW.box('metal', m - 1.35, m + 1.35, 2.9, 3.85, D + 0.1, D + 0.12, L(rgb(54, 86, 120))), NW.letters('gongdeok_lease', m, 3.14, 0.46, { col: rgb(206, 208, 206), d: D + 0.125, t: 0, day: 0.03, night: 0.3 }); }); }
  // the café's board of copper ribs, round the corner too
  const board = (f: Face, u0: number, u1: number) => { f.box('metal', u0, u1, 5.25, 6.35, D + 0.5, 0.14, L(rgb(132, 84, 58), 0.16, 0)), f.letters('gongdeok_star', (u0 + u1) / 2 + 0.2, 5.56, 0.52, { col: WHITE, side: rgb(120, 110, 100), d: 0.15, t: 0.08, day: 0.14, night: 1.2, track: 0.05 }), k.detail(() => { for (let u = u0 + 0.08; u < u1; u += 0.32) f.box('metal', u, u + 0.05, 5.27, 6.33, 0.14, 0.165, L(rgb(108, 66, 46))); f.box('metal', u0 - 0.03, u1 + 0.03, 6.35, 6.41, D + 0.5, 0.2, L(rgb(84, 56, 42))); }); };
  board(NW, 0.95, 8.85);

  // ---- the hall behind bays three to five, its glass set back; the canopy; a second floor open over it
  { const a = bay(2)[0], b = bay(4)[1], R = -2.4, y = 0.3, H = 4.2;
    k.quad('stone', NW.at(a, y, D + 0.9), NW.at(b, y, D + 0.9), NW.at(b, y, R), NW.at(a, y, R), L(rgb(128, 126, 120), 0.9, 0.9)); for (let i = 0; i < 2; i++) NW.box('stone', a, b, 0, y - i * 0.15, 0, 0.35 + i * 0.35, L(rgb(140, 138, 132), 1.5, 0));
    fitOut(k, NW, a, b, y + 0.02, H, R, ['lobby', 'lobby'], 1, rgb(150, 142, 130)), NW.pane(a, b, y, H, R + 0.012, 0.2, 1.5), frame(NW, a, b, y, H, 12, R, [2.8]);
    NW.rect('stone', a, b, H, 6, R, stone), NW.glass(a, b, 6, G - 0.05, R, { nu: 9, nv: 1, col: rgb(40, 48, 62), line: 0.05, use: 2 });
    for (const [u, e, g] of [[a, R, D], [b, D, R]]) new Face(k, NW.xz(u, e), NW.xz(u, g)).rect('stone', 0, D - R, 0, G, 0, post);
    // the doors: a steel box at the left, two drums that turn
    NW.box('metal', a + 2.2, a + 4.9, 2.55, 2.8, R, R + 1.3, steel); for (const u of [a + 2.2, a + 4.8]) NW.box('metal', u, u + 0.1, y, 2.55, R, R + 1.3, steel); doors(NW, a + 2.35, a + 4.75, y, 2.55, R + 1.2);
    for (const u of [a + 7.9, b - 5.6]) { const c = NW.xz(u, R + 0.55), ar = (t: number): V2 => [c[0] + Math.cos(t) * 1.1, c[1] + Math.sin(t) * 1.1]; k.tube('metal', c[0], c[1], 1.18, 2.5, 2.8, steel, 20); k.detail(() => { const r0 = Math.atan2(NW.n[1], NW.n[0]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const p = ar(r0 + s * (0.55 + i * 0.3)), q = ar(r0 + s * (0.85 + i * 0.3)), f = s > 0 ? new Face(k, q, p) : new Face(k, p, q); f.pane(0, f.len, y, 2.5, 0, 0.1, 1), f.box('metal', -0.02, 0.03, y, 2.5, -0.02, 0.03, steel); } for (let i = 0; i < 4; i++) { const t = 0.5 + i * 1.571; k.bar('metal', [c[0], 1.35, c[1]], [c[0] + Math.cos(t) * 1.0, 1.35, c[1] + Math.sin(t) * 1.0], 0.04, 0.05, steel), k.bar('metal', [c[0] + Math.cos(t) * 1.02, y, c[1] + Math.sin(t) * 1.02], [c[0] + Math.cos(t) * 1.02, 2.5, c[1] + Math.sin(t) * 1.02], 0.05, 0.05, steel); } k.tube('metal', c[0], c[1], 0.05, y, 2.5, steel, 8); }); }
    k.detail(() => { NW.box('metal', b - 3.4, b - 0.7, 2.95, 4.0, R + 0.06, R + 0.08, L(rgb(44, 74, 108))), NW.letters('gongdeok_lease', b - 2.05, 3.22, 0.5, { col: rgb(206, 208, 206), d: R + 0.085, t: 0, day: 0.03, night: 0.35 }); for (const u of [a + 3.5, a + 7.9, b - 5.6]) NW.box('conc', u - 1.1, u + 1.1, y, y + 0.015, R + 1.75, R + 2.9, L(rgb(54, 56, 58))); });
    const c0 = 15.9, c1 = 35.4, y0 = 4.45, y1 = 5.75, out = 3.4;
    NW.box('metal', c0, c1, y0, y1, -1.6, out, black, true), k.detail(() => { for (const y of [y0 + 0.02, y1 - 0.1]) NW.box('metal', c0 - 0.03, c1 + 0.03, y, y + 0.08, -0.2, out + 0.04, L(rgb(66, 70, 78))); for (let d = 0.3; d < out; d += 0.42) NW.box('metal', c0 + 0.1, c1 - 0.1, y0 - 0.05, y0, d, d + 0.05, L(rgb(58, 62, 68))); for (let u = c0 + 1.3; u < c1; u += 2.4) for (const d of [0.9, 2.5]) k.quad('lamp', NW.at(u - 0.13, y0 - 0.055, d - 0.13), NW.at(u + 0.13, y0 - 0.055, d - 0.13), NW.at(u + 0.13, y0 - 0.055, d + 0.13), NW.at(u - 0.13, y0 - 0.055, d + 0.13), L(WARM)); });
    NW.letters('gongdeok_goeul', (c0 + c1) / 2, y0 + 0.4, 0.5, { col: rgb(190, 184, 166), side: rgb(84, 80, 70), d: out + 0.01, t: 0.07, day: 0.06, night: 1, track: 0.25 });
    NW.wash(a, b, H - 0.1, 0.4, R + 0.12, rgb(40, 36, 28)); }

  // ---- the plaza side: the café goes on round the corner, offices after it
  { const m = 3, s = NE.len / m; for (let i = 0; i <= m; i++) NE.box('stone', Math.max(0, i * s - 0.5), Math.min(NE.len, i * s + 0.5), 0, G, D - 0.2, 0.02, post);
    for (let i = 0; i < m; i++) { const a = i * s + 0.5, b = (i + 1) * s - 0.5; second(NE, a, b, 4), fitOut(k, NE, a, b, 0.25, 5.05, D, [i === 2 ? 'cafe' : i ? 'market' : 'office'], 3 + i), NE.pane(a, b, 0.25, 5.05, D + 0.012, 0.16, 1.4), frame(NE, a, b, 0.25, 5.05, 4, D, [2.75]), NE.box('stone', a, b, 0, 0.25, D - 0.1, D + 0.35, L(rgb(132, 130, 124), 1.5, 0)); }
    board(NE, NE.len - 6.6, NE.len - 0.95), doors(NE, s + 2, s + 4, 0.25, 2.72, D + 0.06); }
  // the back: stone with small windows, the ramp, the staff door, units
  for (const [i, f] of rest.entries()) {
    if (f.len < 8) { f.rect('stone', 0, f.len, 0, G, 0, stone); continue; }
    const c = Math.round(f.len / 4.2), cols = Array.from({ length: c }, (_, j): Span => [((j + 0.5) * f.len) / c - 1.2, ((j + 0.5) * f.len) / c + 1.2]);
    grid(k, f, 0, f.len, 0, G, cols, [[2.6, 4.2], [6, 7.6]], { look: stone, r: 0.28, out: 0, glass: () => ({ nu: 2, nv: 1, col: glass, line: 0.045 }) });
    k.detail(() => { f.box('metal', 0.5, 1.5, 0.05, 2.15, 0, 0.06, L(rgb(104, 108, 110))), f.box('metal', 0.3, 1.7, 2.35, 2.43, 0, 0.7, black); });
    drain(f, 0.2, 0, G, 0, rgb(150, 148, 142)), camera(f, 2, 3.2); for (let j = 0; j < 2 + (i % 2); j++) condenser(f, 3 + j * 1.3, 0.1, 0.05, true);
  }
  camera(NW, 9.4, 4.2, 0.02), camera(NW, 39.9, 4.2, 0.02);
  // ---- bed, pots, stands on the pavement side of the café
  hedge(k, NW, 1, 14.6, 3.4, 4.5, L(rgb(128, 126, 120), 1, 0), 533, 0.4, 0.52);
  k.detail(() => { const r = rng(9); for (const [u, d] of [[9.9, 0.6], [15, 0.6], [34.3, 0.7], [39.4, 0.6]]) { const p = NW.xz(u, d); k.tube('conc', p[0], p[1], 0.24, 0, 0.5, L(rgb(96, 94, 90)), 12), k.shrub(p[0], 0.47, p[1], 0.5 + r() * 0.1, Math.round(u * 13)); } const u = 13.6; NW.plate('metal', [[u - 0.3, 0.05], [u + 0.3, 0.05], [u + 0.3, 1.1], [u - 0.3, 1.1]], 0.9, 0.93, L(rgb(46, 44, 42))), NW.pic('menu', u - 0.26, u + 0.26, 0.15, 1.05, 0.935, 0.1, 0, 'sign'), NW.wire('metal', [[u - 0.25, 1, 0.9], [u - 0.25, 0.02, 0.5]], 0.025, iron), NW.wire('metal', [[u + 0.25, 1, 0.9], [u + 0.25, 0.02, 0.5]], 0.025, iron); });
  // ---- the roof
  k.roof('stone', ring, T, 1.5, 0.45, stone, L(rgb(118, 118, 112), 1.5, 1.5)); for (const f of [NW, NE, ...rest]) coping(f, T, L(rgb(150, 150, 146)), 0.5);
  topGear(k, inset([N, W, a2, b1, E], 2.5), T - 1.5, 3, { col: rgb(160, 158, 152), h: 3.6, mast: 4 }), roofRow(k, NW, 4, 24, T - 1.5, -2.3, 535);
}
