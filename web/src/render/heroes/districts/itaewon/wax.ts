// The record shop beside the empty frame: an old house painted cream and red, a glazed steel gallery hung before its upper floor, the shop
// open to the pavement under it (docs/districts/itaewon.md 1-14). Two photographs of the front at dusk, one of the shop inside.
import { Face, rgb, type Kit, type V2 } from '../../kit';
import { bench, bike, camera, coping, door, easel, grille, meters, notice, number, pipe, pot, racks, roofKit, unit } from './extras';
import { DARK, foot, glassRail, L, roofGear, sheet } from './parts';
import { coffee, records } from './rooms';

export function vinyl(k: Kit) {
  const f = new Face(k, [6652.1, 2248.45], [6638.25, 2266.7]), W = f.len, F = (a: V2, b: V2) => new Face(k, f.xz(...a), f.xz(...b)), ST = L(rgb(44, 58, 68)), H = 7.8;
  const CR = L(rgb(158, 148, 120), 1.6, 0.9), RED = L(rgb(122, 34, 46), 1.6, 0.9);
  foot(k, ([[0, 0], [W, 0], [W, -21.9], [0, -9.8]] as V2[]).map((p) => f.xz(...p)), 2.4);
  // the old house behind: a painted wall two metres back, cream above and red below along a stepped line
  const steps: V2[] = [[2.4, 2.6], [3.9, 2.6], [3.9, 4], [6.2, 4], [6.2, 5.5], [8.8, 5.5], [8.8, 5.1], [10.4, 5.1], [10.4, 5.5], [14.2, 5.5], [14.2, 6.6], [20.6, 6.6]], wins: V2[][] = [[7.2, 11.4], [11.8, 15.8], [16.2, 20.2]].map(([a, b]) => [[a, 2.95], [b, 2.95], [b, 4.5], [a, 4.5]]);
  f.wall('conc', 1.6, W - 1.2, 2.5, 7.4, wins.map((h) => ({ u0: h[0][0], u1: h[1][0], y0: 2.95, y1: 4.5 })), CR, -2.05);
  sheet(k, f, 'conc', [[3.9, 2.6], [20.6, 2.6], ...steps.slice(2).reverse()], wins, RED, { d: -2, deep: 0.35 });
  for (const h of wins) k.detail(() => glassRail(k, f, [[h[0][0], 2.95, -2.1], [h[1][0], 2.95, -2.1]], 0.7, L(DARK)));
  wins.forEach((h, i) => { // the floor of cups and discs over the shop, its boards a hand under the sills
    const [a, b] = [h[0][0], h[1][0]];
    if (i === 1) coffee(k, f, [a, b, 2.76, 4.9], -2.2, 31, { deep: 5, wall: rgb(128, 118, 104), ceil: rgb(70, 68, 66), floor: rgb(112, 84, 60), people: 0.9, lamp: 3.6 });
    else records(k, f, [a, b, 2.76, 4.9], -2.2, 37 + i, { deep: 5, pallet: false, people: 1, lit: 1.3 });
    f.pane(a, b, 2.95, 4.5, -2.3, 0.08, 0.8), k.detail(() => f.frame({ u0: a, u1: b, y0: 2.95, y1: 4.5 }, -2.25, 0.06, 0.08, L(DARK), { u: [a + (b - a) / 3, a + ((b - a) * 2) / 3] }));
  });
  k.detail(() => { for (let i = 1; i < steps.length; i++) f.wire('metal', [[...steps[i - 1], -1.94], [...steps[i], -1.94]], 0.09, L(DARK)); });
  // glass box in front of it on dark steel, thick fins
  f.pane(0, W, 2.7, H - 0.15, -0.05, 0.1, 1.3);
  for (const s of [F([0, -2.1], [0, 0]), F([W, 0], [W, -2.1])]) s.pane(0, 2.1, 0.1, H - 0.15, 0, 0.16, 1.2), s.box('metal', -0.05, 2.15, H - 0.2, H, -0.12, 0.05, ST, true), s.box('metal', 0, 2.1, 2.45, 2.7, -0.1, 0.1, ST, true);
  f.box('metal', -0.1, W + 0.1, H - 0.2, H, -0.15, 0.08, ST, true), f.box('metal', -0.1, W + 0.25, 2.42, 2.68, -0.5, 0.55, ST, true);
  for (let i = 0; i <= 20; i++) { const u = (i * W) / 20; f.box('metal', u - 0.035, u + 0.035, 2.6, H - 0.1, -0.02, 0.26, ST, true); }
  for (const u of [0.35, 1.3, 6, 11.4, 17, 22]) f.box('metal', u - 0.1, u + 0.1, 0, H - 0.1, -0.5, -0.3, ST, true);
  k.quad('pane', f.at(0, H - 0.1, 0), f.at(W, H - 0.1, 0), f.at(W, H - 0.1, -2.1), f.at(0, H - 0.1, -2.1), { col: [1, 1, 1], aux: [0.14, 1, 0] });
  k.detail(() => {
    for (let u = 1; u < W; u += 1.9) k.bar('metal', f.at(u, H - 0.25, -0.1), f.at(u + 0.4, H - 0.25, -2), 0.08, 0.14, L(rgb(120, 112, 90)));
    for (let i = 0; i + 1 < steps.length; i += 2) { const [q, y] = steps[i], r = steps[i + 1][0]; if (i) f.wash(q, r, 2.6, y + 2, -1.9, rgb(200, 30, 52)); f.wash(q, r, 7.4, y - 0.6, -1.88, rgb(136, 112, 78)); }
    f.letters('itaewon_wax', 19.4, 2.72, 0.52, { col: rgb(206, 208, 208), d: 0.5, t: 0.1, day: 0.15, night: 1.3 });
  });
  // at the pavement: the shop behind clear glass, then ribbed dark metal
  records(k, f, [0.4, 13.8, 0.05, 2.42], -0.6, 4, { deep: 9, people: 3, lit: 1.0, wall: rgb(86, 82, 76), floor: rgb(84, 84, 84), ceil: rgb(50, 52, 54) });
  f.pane(0.4, 5.98, 0.05, 2.42, -0.6, 0.06, 1.1), f.pane(8.22, 13.8, 0.05, 2.42, -0.6, 0.06, 1.1), f.pane(5.98, 8.22, 2.15, 2.42, -0.6, 0.06, 1.1);
  door(k, f, 6.02, 8.18, 0.06, 2.13, -0.58, { leaves: 2, col: rgb(40, 50, 58), w: 0.06, bar: 'long' });
  // the forecourt's paving comes up to it: stone slabs, a drain, a bench, an easel, bicycles
  k.quad('stone', f.at(0, 0.03, 0.55), f.at(W, 0.03, 0.55), f.at(W, 0.03, -1.2), f.at(0, 0.03, -1.2), L(rgb(122, 124, 126), 1.2, 0.6));
  f.box('metal', 0.1, W - 0.1, 0.03, 0.036, 0.34, 0.48, L(rgb(54, 56, 60), 0.05, 0.14), true), bench(k, f, 1.6, 3.6, 0.12, 0.03, rgb(140, 100, 66)), easel(k, f, 9.3, 0.15, 0.1, 0.03, { pic: false });
  for (const [u, s] of [[0.9, 1], [4.4, 2], [12.9, 3], [13.5, 4]]) { const p = f.xz(u, 0.1); pot(k, p[0], 0.03, p[1], 0.22, 0.45, s * 31, { col: rgb(66, 72, 78), tall: s % 2 ? 1.1 : 0, green: 0.4 }); }
  racks(k, f, 18.2, 0.05, 3, 0.03, 0.7); { const p = f.xz(18.9, 0.1); bike(k, p[0], 0.03, p[1], Math.atan2(f.n[0], f.n[1]), rgb(96, 52, 46)); }
  k.detail(() => {
    f.letters('itaewon_waxk', 4.9, 1.5, 0.15, { col: rgb(206, 206, 200), d: -0.57, t: 0.006, day: 0.08, night: 0.6 }), f.letters('itaewon_wax', 10.6, 1.5, 0.16, { col: rgb(206, 206, 200), d: -0.57, t: 0.006, day: 0.08, night: 0.6 });
    for (const u of [1.3, 3.5, 5.1, 9.0, 10.9, 12.8]) f.box('lamp', u - 0.06, u + 0.06, 2.405, 2.42, -0.25, -0.13, { col: rgb(255, 226, 180) }, true), f.wash(u - 0.4, u + 0.4, 2.4, 0.4, -0.56, rgb(60, 46, 26));
    f.box('metal', 0.4, 13.8, 0.03, 0.14, -0.64, -0.5, ST, true);
  });
  k.detail(() => f.frame({ u0: 0.4, u1: 13.8, y0: 0.05, y1: 2.42 }, -0.55, 0.06, 0.08, ST, { u: Array.from({ length: 11 }, (_, i) => 1.5 + i * 1.12).filter((u) => u < 5.95 || u > 8.25) }));
  f.box('metal', 13.8, W, 0, 2.42, -1.2, -0.62, L(rgb(52, 72, 78), 0.16, 0), true);
  k.detail(() => { for (let u = 13.9; u < W; u += 0.18) f.box('metal', u, u + 0.07, 0.05, 2.4, -0.62, -0.57, L(rgb(64, 86, 92)), true); f.wash(17, W, 2.4, 0.1, -0.55, rgb(20, 44, 44)); f.frame({ u0: 14.6, u1: 16.4, y0: 0, y1: 2.2 }, -0.6, 0.07, 0.1, ST, { u: [15.5] });
    for (const u of [15.38, 15.58]) f.box('metal', u, u + 0.04, 0.9, 1.3, -0.5, -0.46, L(rgb(150, 152, 154)), true); });
  notice(k, f, 17.2, 1.5, 0.5, 0.7, -0.54, rgb(150, 54, 52), rgb(206, 196, 176)), notice(k, f, 17.9, 1.5, 0.5, 0.7, -0.54, rgb(60, 78, 92), rgb(206, 196, 176)), camera(k, f, 14.1, 2.25, -0.55, 0.5), number(k, f, 14.3, 1.6, -0.56);
  // the rest of the house, down the hill behind (its back is in no photograph)
  const HW = L(rgb(142, 138, 128), 1.6, 3), R: V2[] = [[0.3, -9.8], [W - 0.1, -9.8], [W, -21.9], [0, -21.9]];
  k.block('conc', R.map((p) => f.xz(...p)), -10, 7.4, HW, false);
  k.cap('conc', ([[0.3, -2.1], [W - 0.1, -2.1], [W, -21.9], [0, -21.9]] as V2[]).map((p) => f.xz(...p)), 7.4, L(rgb(140, 138, 130), 1.2, 1.2));
  F([0.3, -9.8], [0.3, -2.1]).rect('conc', 0, 7.7, -3, 7.4, 0, HW), F([W - 0.1, -2.1], [W - 0.1, -9.8]).rect('conc', 0, 7.7, -3, 7.4, 0, HW);
  for (const [g, n] of [[F([0.3, -9.8], [0.3, -2.1]), 0], [F([W - 0.1, -2.1], [W - 0.1, -9.8]), 1]] as const) {
    unit(k, g, 2.2, 3.4), unit(k, g, 3.3, 3.4), pipe(k, g, 7.2, -3, 7.3, { col: rgb(120, 118, 110) }), grille(k, g, 4.6, 5.5, 5.4, 5.9, 0), meters(k, g, 5.2, 1.0, 3), camera(k, g, n ? 0.5 : 7.5, 3.2);
    f.box('conc', n ? W - 0.35 : 0.28, n ? W - 0.08 : 0.55, 7.35, 7.62, -21.9, -2.1, L(rgb(120, 118, 110)), true);
  }
  f.rect('conc', 0.3, 1.6, 2.5, 7.4, -2.05, HW), f.rect('conc', W - 1.2, W - 0.1, 2.5, 7.4, -2.05, HW);
  const b = F([W, -21.9], [0, -21.9]);
  for (const y of [-7.6, -4.4, -1.2, 2, 4.8]) for (let u = 2.4; u < W - 1; u += 3.6) b.glass(u - 1.1, u + 1.1, y, y + 1.5, 0.03, { nu: 2, nv: 1, col: rgb(84, 96, 104), line: 0.05, use: 0 });
  for (const u of [1.1, 8.4, 15.6, W - 0.6]) pipe(k, b, u, -10, 7.3, { col: rgb(118, 116, 108) });
  for (const [u, y] of [[6.2, -3.2], [13.5, 0], [20, 3.3]]) unit(k, b, u, y);
  coping(k, b, 7.4, { col: rgb(118, 116, 108) }), roofKit(k, f, 12, 21, -18, -10, 7.4, 23, 4);
  roofGear(k, f, 6, -13, 7.4, 21);
}
