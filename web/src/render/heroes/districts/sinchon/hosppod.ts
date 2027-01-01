// The hospital's podium: the long wing of examination rooms at the back, the glass-roofed street behind it, the block towards 성산로
// on round columns with its name over the road, its terrace under a cornice on posts, the dark plant storeys on top.
import { guest } from '../../indoors';
import { Face, rgb, rng, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { door } from '../itaewon/extras';
import { at3, column, CREAM, DARK, foot, gr, holes, L, louvres, P, PANE, PANEL, POD, ribbon, SHADE, STEEL } from './hosp';
import { T } from './hospland';

const WALL = PANEL, big = L(CREAM, 2.4, 1.2);
export function podium(k: Kit) {
  const R = rng(8), pale = L(CREAM, 2.4, 0), deck = L(rgb(112, 112, 106), 2, 2);
  // ---- the back wing (v 0 to 30): three rows of windows over the slope, a dark band under its head; a penthouse set back
  const wt = 25, W: V2[] = [P(-0.5, 0), P(-0.5, 29.5), P(104, 29.5), P(107, 24), P(113.7, 14), P(113.7, 0)], back = new Face(k, W[5], W[0]), bl = back.len;
  const long = (f: Face, hi: number, rows: number[], bay: number, band = true) => {
    const lo = foot(f) - 0.5, h = rows.flatMap((y) => Array.from({ length: Math.floor((f.len - 2) / bay) }, (_, i) => { const m = (f.len - Math.floor((f.len - 2) / bay) * bay) / 2 + i * bay; return { u0: m + 0.4, u1: m + bay - 0.4, y0: y, y1: y + 1.6 }; })).filter((q) => q.y0 > gr(f, (q.u0 + q.u1) / 2) + 0.7);
    f.wall('metal', 0, f.len, lo, band ? hi - 3.4 : hi, h, WALL);
    for (const q of h) { f.glass(q.u0, q.u1, q.y0, q.y1, -0.22, { nu: Math.round((q.u1 - q.u0) / 1.3), nv: 1, col: PANE, line: 0.04 }); k.detail(() => f.reveal('metal', q, 0.22, L(SHADE))); }
    if (band) { louvres(k, f, 0.5, f.len - 0.5, hi - 3.4, hi - 1.5, -0.25, 1.4); f.rect('metal', 0, f.len, hi - 1.5, hi, 0, WALL); for (const u of [0, f.len - 0.5]) f.rect('metal', u, u + 0.5, hi - 3.4, hi - 1.5, 0, WALL); f.box('metal', -0.1, f.len + 0.1, hi, hi + 0.25, -0.4, 0.3, pale); }
  };
  long(back, wt, [12, 16.2], 7.1);
  for (const [a, b] of [[0, 1], [3, 4], [4, 5]] as const) long(new Face(k, W[a], W[b]), wt, [7.4, 12, 16.2], 5.6);
  new Face(k, W[2], W[3]).rect('metal', 0, new Face(k, W[2], W[3]).len, 9, wt, 0, WALL);
  k.cap('conc', W, wt - 0.1, deck);
  { const q = [P(4, 3), P(4, 25), P(88, 25), P(88, 3)], h = 29.4; for (const f of k.faces(q)) { f.rect('metal', 0, f.len, wt - 0.2, wt + 1, 0, WALL), louvres(k, f, 0.6, f.len - 0.6, wt + 1, wt + 3, -0.2, 1.5), f.rect('metal', 0, f.len, wt + 3, h, 0, WALL); for (const u of [0, f.len - 0.6]) f.rect('metal', u, u + 0.6, wt + 1, wt + 3, 0, WALL); } k.cap('conc', q, h - 0.05, deck); for (const u of [26, 52]) k.block('glass', [P(u, 10), P(u + 1.8, 10), P(u + 1.8, 18), P(u, 18)], h, h + 0.7, { col: rgb(120, 140, 146), aux: [0, 0, -1] }); }
  // ---- the glass-roofed street between (v 30 to 46): steel beams, panes, its far end of glass towards the lane
  { const y = 22.4; for (let u = 1; u < 103; u += 6) { k.quad('glass', at3(P(u, 46), y), at3(P(u + 5.7, 46), y), at3(P(u + 5.7, 38), y + 1.7), at3(P(u, 38), y + 1.7), { col: rgb(118, 142, 150), aux: [-0.04, 0.04, 0] }, [[0, 0], [5, 0], [5, 5], [0, 5]]), k.quad('glass', at3(P(u + 5.7, 29.5), y), at3(P(u, 29.5), y), at3(P(u, 38), y + 1.7), at3(P(u + 5.7, 38), y + 1.7), { col: rgb(118, 142, 150), aux: [-0.04, 0.04, 0] }, [[0, 0], [5, 0], [5, 5], [0, 5]]), k.bar('metal', at3(P(u - 0.15, 46), y), at3(P(u - 0.15, 38), y + 1.75), 0.3, 0.35, L(rgb(176, 178, 176))), k.bar('metal', at3(P(u - 0.15, 29.5), y), at3(P(u - 0.15, 38), y + 1.75), 0.3, 0.35, L(rgb(176, 178, 176))); }
    k.bar('metal', at3(P(0, 38), y + 1.8), at3(P(104, 38), y + 1.8), 0.4, 0.4, L(rgb(176, 178, 176))); const f = new Face(k, P(104, 46), P(104, 29.5)); f.rect('metal', 0, f.len, foot(f) - 0.5, foot(f) + 0.3, 0, WALL), f.glass(0, f.len, foot(f) + 0.2, y, 0, { nu: 9, nv: 6, col: rgb(84, 104, 112), line: 0.06 }); }
  // ---- the block towards the road (v 46 to 132.8)
  const S1 = 8, S2 = POD - 2.9, c: V2[] = [P(6.4, 76.2), P(40.4, 132.7), P(104, 132.8), P(104, 46), P(3, 46), P(3, 64)];
  // north-east side, up the lane: two rows of long windows, louvres over them, the ramp's garage mouth under it
  { const f = new Face(k, c[2], c[3]), l = f.len, lo = foot(f) - 0.5, h = [S1 + 1.9, S1 + 6.2].flatMap((y) => Array.from({ length: 9 }, (_, i) => ({ u0: 4 + i * 9.1, u1: 11.6 + i * 9.1, y0: y, y1: y + 1.9 }))).filter((q) => q.u1 < l && q.y0 > gr(f, q.u0) + 0.8 && q.y0 > gr(f, q.u1) + 0.8), g = { u0: 9.5, u1: 20, y0: gr(f, 14) - 0.4, y1: 6.4 };
    f.wall('metal', 0, l, lo, S2 + 1, [...h, g], WALL); for (const q of h) { f.glass(q.u0, q.u1, q.y0, q.y1, -0.25, { nu: 6, nv: 1, col: PANE, line: 0.045 }); k.detail(() => { f.reveal('metal', q, 0.25, L(SHADE)), f.box('metal', q.u0 - 0.1, q.u1 + 0.1, q.y1 + 0.45, q.y1 + 0.6, 0, 0.35, L(SHADE)); }); }
    f.reveal('metal', g, 3, L(rgb(96, 98, 98), 1.2, 1.2)), f.rect('inn', g.u0, g.u1, g.y0, g.y1, -3, { col: rgb(22, 24, 26), aux: [0, 3, 0.4] }), f.box('face', g.u0 + 1, g.u1 - 1, g.y1 + 0.2, g.y1 + 0.9, 0, 0.12, { col: rgb(70, 88, 130), aux: [0.15, 0.9, 0] }), f.letters('hs_park', (g.u0 + g.u1) / 2, g.y1 + 0.36, 0.38, { col: rgb(226, 228, 228), d: 0.13, t: 0.03, day: 0.3, night: 1.3 });
    louvres(k, f, 12, l - 0.5, S2 + 1, POD - 1.5, -0.3, 1.5), f.rect('metal', l - 0.5, l, S2 + 1, POD - 1.5, 0, WALL); for (const u of [0.9, 11]) f.box('metal', u - 0.5, u + 0.5, S2 + 1, POD - 1.5, -1, 0, big); }
  // the front on 성산로: a tall arcade on round columns, two storeys of cream panels with paired windows over it, the terrace, the cornice
  const f = new Face(k, c[1], c[2]), l = f.len, g0 = 1.5, glassIn = -2.6;
  f.wall('metal', 7.5, l - 1.2, S1, S2 + 1, [], big);
  { const h: { u0: number; u1: number; y0: number; y1: number }[] = []; for (const y of [S1 + 1.7, S1 + 6.1]) for (let i = 0; i < 12; i++) if (i < 10) h.push({ u0: 11 + i * 3.9, u1: 13.9 + i * 3.9, y0: y, y1: y + 2 }); for (const y of [S1 + 1.3, S1 + 5.9]) h.push({ u0: l - 9.4, u1: l - 3.4, y0: y, y1: y + 3.3 });
    // (the wall again with its holes, in front of the plain one)
    f.wall('metal', 7.5, l - 1.2, S1, S2 + 1, h, big, 0.02), f.box('metal', 7.5, l - 1.2, S1 - 0.5, S1, -1, 0.02, big, true);
    for (const q of h) { const w = q.u1 - q.u0 > 4; f.glass(q.u0, q.u1, q.y0, q.y1, 0.03, { nu: w ? 4 : 2, nv: w ? 2 : 1, col: PANE, line: 0.05 }); k.detail(() => { f.frame(q, 0.03, 0.09, 0.07, L(rgb(120, 124, 126))), f.box('metal', q.u0 - 0.15, q.u1 + 0.15, q.y1 + 0.3, q.y1 + 0.42, 0, 0.3, L(SHADE)), f.box('metal', q.u0, q.u1, q.y0 - 0.1, q.y0, 0, 0.12, L(SHADE)); }); }
    for (const q of [l - 3, l - 9.8]) { const p = f.xz(q + 0.2, 0.25); k.tube('metal', p[0], p[1], 0.42, S1, S2 + 1, L(STEEL, 0, 1.6), 14); } }
  // (its western end: an open stair of balconies beside the sheer panel at the corner)
  f.box('metal', 0, 2.4, foot(f) - 0.5, POD - 1.4, -4, 0.25, L(CREAM, 2.4, 1.5)); for (let j = 0; j < 5; j++) { const y = 0.2 + j * 4.2; f.glass(2.4, 7.5, y + 1, y + 4.1, -2, { nu: 3, nv: 1, col: rgb(66, 84, 94), line: 0.05 }), f.box('metal', 2.4, 7.5, y - 0.1, y + 1, -2.1, -0.3, big, true); }
  // the terrace: glass set back, posts in front, the slab on them
  f.glass(3, l - 1, S2 + 1, POD - 1.4, -3.4, { nu: 24, nv: 1, col: rgb(70, 86, 94), line: 0.05 }), k.quad('stone', f.at(7.5, S2 + 1, 0), f.at(l, S2 + 1, 0), f.at(l, S2 + 1, -3.4), f.at(7.5, S2 + 1, -3.4), L(rgb(150, 146, 136), 0.6, 0.6)); for (let i = 0; i < 8; i++) { const p = f.xz(8.6 + (i * (l - 10)) / 7, -0.8); k.tube('metal', p[0], p[1], 0.36, S2 + 1, POD - 1.4, L(STEEL), 14); }
  k.detail(() => { const c2 = [rgb(70, 88, 54), rgb(84, 96, 58)]; for (let u = 9; u < l - 2; u += 1.5) { const p = f.at(u, S2 + 1.05, -1.7); k.shrub(p[0], p[1], p[2], 0.5 + 0.25 * R(), 700 + u * 3); } void c2; });
  // the cornice all round the block, in two steps
  for (const [a, b] of [[0, 1], [1, 2], [2, 3]] as const) { const q = new Face(k, c[a], c[b]); q.box('metal', -0.5, q.len + 0.5, POD - 1.4, POD - 0.5, -5, 0.7, pale, true), q.box('metal', -0.2, q.len + 0.2, POD - 0.5, POD + 0.5, -0.5, 0.3, pale); }
  k.cap('conc', c, POD, deck);
  // plant storeys: the one over the corner, and the rounded one by the lane
  for (const [q, h] of [[[P(77, 96), P(77, 130), P(101, 130), P(101, 96)], 27.4], [[P(69, 52), P(74, 84), P(81, 86), P(89, 84.4), P(92.5, 77), P(93.8, 64), P(90.5, 53), P(86, 50)], 25.8]] as [V2[], number][]) { for (const s of k.faces(q)) { s.rect('metal', 0, s.len, POD, POD + 0.6, 0, WALL), s.rect('metal', 0, s.len, h - 1.9, h, 0, WALL), louvres(k, s, 0, s.len, POD + 0.6, h - 1.9, -0.15, 1.3), s.box('metal', -0.1, s.len + 0.1, h, h + 0.2, -0.3, 0.12, pale); } k.cap('metal', q, h, L(rgb(150, 154, 156), 1.2, 0)); }
  // the name over the road
  f.letters('hs_univ', l - 31.5, S1 + 9.5, 0.9, { col: rgb(58, 76, 126), d: 0.1, t: 0.16, day: 0.08, night: 1.1 }), f.letters('hs_name', l - 16.5, S1 + 9.2, 1.75, { col: rgb(48, 72, 138), d: 0.1, t: 0.25, day: 0.08, night: 1.3 }), f.letters('hs_enlong', l - 24, S1 + 8.5, 0.42, { col: rgb(96, 104, 116), d: 0.06, t: 0.06, day: 0.06, night: 0.6 });
  // ---- under it: round columns, the drive in and the glass of the emergency hall and a coffee shop, lamps in the soffit
  for (let i = 0; i < 9; i++) { const p = f.xz(8.4 + (i * (l - 10)) / 8, -0.5); column(k, p[0], p[1], 0.55, T(...p) - 0.3, S1 - 0.2); }
  k.cap('metal', [f.xz(7.5, 0), f.xz(l, 0), f.xz(l, glassIn), f.xz(7.5, glassIn)], S1 - 0.5, L(rgb(120, 124, 124), 1.5, 1.5), true);
  const b = f.part(0, l, glassIn); b.rect('metal', 0, l, 5.9, S1, 0, WALL); k.quad('metal', f.at(l, 0, glassIn), f.at(l, 0, 0), f.at(l, S1, 0), f.at(l, S1, glassIn), WALL);
  b.box('stone', 7.4, l, -2, g0, -0.1, 3.4, L(rgb(134, 132, 124), 0.6, 0.6)); for (let i = 1; i < 6; i++) b.box('stone', 7.4, l, -2, g0 - i * 0.16, 3.4, 3.4 + i * 0.34, L(rgb(146, 143, 135), 1.2, 0));
  fitOut(k, b, 9, 23, g0, 5.6, 0, ['cafe', 'cafe', 'lobby'], 4); fitOut(k, b, 36, l - 3, g0, 5.6, 0, ['lobby', 'office', 'market', 'lobby'], 6);
  { const q = { u0: 25, u1: 34, y0: g0, y1: 5.5 }; b.rect('metal', 23, 25, g0, 5.9, 0, WALL), b.rect('metal', 34, 36, g0, 5.9, 0, WALL), b.rect('metal', l - 3, l, g0, 5.9, 0, WALL); b.rect('inn', q.u0, q.u1, q.y0, q.y1, -5, { col: rgb(26, 28, 30), aux: [0, 4, 0.5] }), b.reveal('metal', q, 5, L(rgb(108, 110, 108), 1.2, 1.2)); f.box('face', 24.4, 34.6, S1 + 0.1, S1 + 1.3, 0.02, 0.32, { col: rgb(168, 44, 40), aux: [0.2, 1, 0] }), f.letters('hs_er', 29.5, S1 + 0.38, 0.66, { col: rgb(236, 234, 228), d: 0.32, t: 0.05, day: 0.3, night: 1.6 }), b.letters('hs_coffee', 16, 6.1, 0.6, { col: rgb(214, 210, 200), d: 0.05, t: 0.08, day: 0.2, night: 1.5 }); }
  k.detail(() => {
    for (const u of [11.5, 19, 40, 48, 55]) door(k, b, u, u + 1.8, g0, 4, 0.06, { leaves: 2 }); for (let u = 9; u < l - 3; u += 1.5) if (u < 23 || u > 36) b.box('metal', u - 0.03, u + 0.03, g0, 5.6, 0, 0.09, L(DARK)); b.box('metal', 9, 23, 4.1, 4.18, 0, 0.1, L(DARK)), b.box('metal', 36, l - 3, 4.1, 4.18, 0, 0.1, L(DARK));
    for (let u = 9; u < l - 2; u += 3.4) for (const d of [-0.9, -1.9]) { const p = f.at(u, S1 - 0.53, d); k.box('lamp', p[0], p[1], p[2], 0.16, 0.02, 0.16, 0, L(rgb(255, 240, 214)), true); } for (let u = 9; u < l - 4; u += 4.5) b.wash(u, u + 3.4, S1 - 0.6, 5.9, 0.02, rgb(110, 98, 76));
    for (let i = 0; i < 9; i++) { const p = f.at(9 + R() * (l - 12), g0, 0.9 + R() * 1.1); guest(k, p[0], p[1] + 0.02, p[2], R() * 6.3, false, rgb(70 + R() * 110, 74 + R() * 100, 80 + R() * 90), rgb(26, 23, 22), -1); }
    for (const u of [13, 21, 42, 51]) { const p = f.xz(u, 1.4); k.box('conc', p[0], g0 + 0.42, p[1], 0.9, 0.06, 0.22, 0.741, L(rgb(128, 96, 68))), k.box('metal', p[0], g0, p[1], 0.06, 0.42, 0.2, 0.741, L(DARK)); }
  });
  // ---- the side over the forecourt (c0 to c1): a sharp corner, one row of hooded windows, the glazed hall below behind a canopy on columns
  const q = new Face(k, c[0], c[1]), ql = q.len, gy = 4.9, H = [gy + 6.6, gy + 11].flatMap((y) => Array.from({ length: 9 }, (_, i) => ({ u0: 3 + i * 5.1, u1: 6 + i * 5.1, y0: y, y1: y + 1.6 })));
  q.wall('metal', 0, ql, gy + 4.4, POD - 1.4, H, big), holes(k, q, 'metal', H, { nu: 2 }); for (const h of H) k.detail(() => q.box('metal', h.u0 - 0.1, h.u1 + 0.1, h.y1 + 0.2, h.y1 + 0.34, 0, 0.5, L(STEEL)));
  q.rect('metal', 40, ql, foot(q) - 0.5, gy + 4.4, 0, big), q.box('stone', 0, 40, foot(q) - 0.5, gy, -0.5, 0.05, L(rgb(120, 118, 110), 1.2, 0.6)), fitOut(k, q, 0.4, 34, gy, gy + 4.3, -1.4, ['lobby', 'lobby', 'office', 'lobby'], 3), q.rect('metal', 34, 40, gy, gy + 4.4, 0, big); q.box('metal', 0, 34, gy + 4.2, gy + 4.5, -1.5, 0, L(SHADE), true);
  k.detail(() => { for (let u = 0.4; u <= 34; u += 1.4) q.box('metal', u - 0.035, u + 0.035, gy, gy + 4.3, -1.4, -1.28, L(DARK)); q.box('metal', 0.4, 34, gy + 2.6, gy + 2.7, -1.4, -1.27, L(DARK)); for (const u of [6, 9, 20]) door(k, q, u, u + 2, gy, gy + 2.5, -1.33, { leaves: 2 }); });
  // its end over the great stairs, and the wall towards the glass street
  const e = new Face(k, c[5], c[0]), eh = [{ u0: 2.2, u1: 4.2, y0: gy + 8.4, y1: gy + 10.3 }, { u0: 7.4, u1: 11.4, y0: gy + 10, y1: gy + 13 }]; e.wall('metal', 0, e.len, gy - 1.5, POD - 1.4, eh, big), holes(k, e, 'metal', eh, { nu: 3, nv: 2 });
  new Face(k, c[4], c[5]).rect('metal', 0, 18, 3, POD - 1.4, -24, WALL);
  void ribbon;
}
