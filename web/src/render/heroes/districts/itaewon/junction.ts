// The brick hotel over its shopping house at the 이태원역 junction
// (docs/districts/itaewon.md 1-11). Widths from the map, heights and set-backs measured off a frontal photograph.
import { Face, rgb, rng, type Kit, type RGB, type V2 } from '../../kit';
import { DARK, fitOut, foot, L, roofGear } from './parts';

const BR = L(rgb(112, 77, 64)), PAN = L(rgb(106, 78, 72), 1.5, 1.35), CREAM = rgb(206, 192, 160);

/** Brick with square openings, each with its sill and a dark frame; `use` as for glass. */
function brick(k: Kit, f: Face, y0: number, y1: number, holes: { u: number; y: number; w: number; h: number }[], fine = true) {
  const hs = holes.map((h) => ({ u0: h.u - h.w / 2, u1: h.u + h.w / 2, y0: h.y - h.h / 2, y1: h.y + h.h / 2 }));
  if (fine) f.wall('brick', 0, f.len, y0, y1, hs, BR);
  else f.rect('brick', 0, f.len, y0, y1, 0, BR);
  for (const h of hs) {
    f.glass(h.u0, h.u1, h.y0, h.y1, fine ? -0.2 : 0.03, { nu: h.u1 - h.u0 > 1.6 ? 3 : 2, nv: 1, col: rgb(66, 76, 82), line: 0.05, use: 1 });
    if (fine) k.detail(() => {
      f.reveal('brick', h, 0.2, L(rgb(92, 58, 46)));
      f.box('stone', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.08, h.y0, -0.15, 0.06, L(rgb(108, 66, 52)), true);
    });
  }
}

export function junction(k: Kit) {
  const f = new Face(k, [5997.15, 2511.2], [6032.1, 2508.3]), W = f.len, F = (a: V2, b: V2) => new Face(k, f.xz(...a), f.xz(...b)), R = rng(29);
  foot(k, ([[-0.2, -41], [-0.2, 0.2], [W + 0.2, 0.2], [W + 0.2, -17.3], [66.4, -17.3], [66.4, -32]] as V2[]).map((p) => f.xz(...p)), 1.6);
  const UP = [28.1, 25.2, 22.2, 19.2, 16.2], H = 30.3;

  // the hotel: east wing with its glazed stair, the west wing standing forward behind the shops
  const e = F([35.8, -17.5], [66.4, -17.5]), CU = [3.4, 6.5, 9.4, 12.2, 18.8, 21.8, 24.9, 27.9];
  brick(k, e, 0, H - 0.3, [
    ...UP.flatMap((y) => CU.map((u) => ({ u, y: y - 0.7, w: 1.25, h: 1.25 }))),
    ...[[11.7, 1.7], [8.2, 2.1], [5, 2.1]].flatMap(([y, h]) => CU.map((u) => ({ u, y, w: 2.2, h }))),
  ]);
  e.box('brick', 27.7, 30.62, H - 0.4, H + 1.2, -4, 0.05, BR, true);
  e.box('metal', 14.6, 16.6, 3.8, H - 1.4, -0.1, 0.16, L(rgb(104, 104, 102)), true);
  e.glass(14.75, 16.45, 4, H - 1.6, 0.2, { nu: 2, nv: 22, col: rgb(84, 94, 98), line: 0.07, use: 0 });
  const w = F([4.8, -12], [35.8, -12]), CW = [1.9, 5, 8.1, 11.1, 14.2, 17, 20.3, 23.2, 26.5, 29.2];
  brick(k, w, 14, H, UP.slice(0, 4).flatMap((y) => CW.map((u) => ({ u, y, w: 1.25, h: 1.25 }))));
  const side = F([35.8, -12], [35.8, -17.5]), far = F([66.4, -17.5], [66.4, -32]), nor = F([66.4, -32], [35.8, -32]), nw = F([35.8, -26.2], [4.8, -26.2]), wst = F([4.8, -26.2], [4.8, -12]);
  side.rect('brick', 0, side.len, 0, H, 0, BR);
  brick(k, far, 0, H - 0.3, UP.map((y) => ({ u: 7.2, y: y - 0.7, w: 1.1, h: 1.25 })), false);
  brick(k, nor, 0, H - 0.3, UP.concat(12.6, 9, 5.6).flatMap((y) => CU.map((u) => ({ u, y: y - 0.7, w: 1.25, h: 1.25 }))), false);
  brick(k, nw, 13, H, UP.slice(0, 4).flatMap((y) => CW.map((u) => ({ u, y, w: 1.25, h: 1.25 }))), false);
  wst.rect('brick', 0, wst.len, 13, H, 0, BR);
  F([35.8, -32], [35.8, -26.2]).rect('brick', 0, 5.8, 13, H - 0.3, 0, BR);
  const cap = (p: V2[], y: number) => k.cap('conc', p.map((q) => f.xz(...q)), y, L(rgb(136, 134, 128), 1.2, 1.2));
  cap([[4.8, -12], [35.8, -12], [35.8, -26.2], [4.8, -26.2]], H - 0.5), cap([[35.8, -17.5], [66.4, -17.5], [66.4, -32], [35.8, -32]], H - 0.8);
  for (const [s, y] of [[w, H], [e, H - 0.3], [wst, H], [side, H], [far, H - 0.3], [nor, H - 0.3], [nw, H]] as const) s.box('metal', -0.04, s.len + 0.04, y - 0.08, y + 0.08, -0.3, 0.06, L(rgb(70, 50, 44)), true);
  roofGear(k, w, 10, -8, H - 0.5, 3), roofGear(k, e, 15, -8, H - 0.8, 8);

  // the shopping house: panels with a few pale ones among them, the great hoarding, a floor of windows, shops
  const T = 18.6, es = F([W, 0], [W, -17.5]), ws = F([0, -41], [0, 0]);
  for (const [s, i] of [[f, 0], [es, 1], [ws, 2]] as const) {
    s.rect('metal', 0, s.len, 8.8, T, 0, PAN);
    s.rect('metal', 0, s.len, 3.8, 8.6, 0, i === 0 ? L(rgb(134, 108, 76), 1.5, 1.2) : PAN);
    s.box('metal', -0.1, s.len + 0.1, 8.55, 8.85, -0.1, 0.35, L(rgb(140, 116, 104)), true);
    s.box('metal', -0.05, s.len + 0.05, T - 0.1, T + 0.15, -0.3, 0.1, L(rgb(84, 60, 56)), true);
    k.detail(() => { for (let q = 0; q < s.len / 2.6; q++) { const u = Math.floor(R() * (s.len / 1.5 - 1)) * 1.5, y = 8.9 + Math.floor(R() * 5) * 1.35; s.rect('metal', u, u + 1.5, y, y + 1.35, 0.012, L([rgb(136, 110, 78), rgb(128, 90, 80), rgb(136, 98, 76)][q % 3])); } });
  }
  cap([[0, 0], [W, 0], [W, -17.5], [35.8, -17.5], [35.8, -12], [4.8, -12], [4.8, -26.2], [0, -26.2]], T - 0.2);
  // hoarding: stands out over the pavement, a made-up lotion on it
  f.box('metal', -1, W + 0.8, 15, 20.4, -0.6, 0.95, L(rgb(74, 56, 54)), true);
  f.rect('stone', -0.85, W + 0.65, 15.15, 20.25, 0.97, L(rgb(196, 202, 206)));
  k.detail(() => {
    f.rect('stone', 8.2, W + 0.65, 15.15, 20.25, 0.98, L(rgb(176, 188, 198)));
    f.letters('itaewon_dew', 0.6, 17.1, 1.5, { col: rgb(74, 104, 130), d: 0.98, t: 0, align: 'left', day: 0, night: 0.5 });
    f.plate('stone', [[17.6, 15.5], [19.4, 15.5], [19.4, 18.4], [19, 18.8], [19, 19.9], [18, 19.9], [18, 18.8], [17.6, 18.4]], 0.98, 1, L(rgb(178, 122, 70)), L(rgb(178, 122, 70)));
    f.rect('stone', 17.75, 19.25, 16.1, 17.6, 1.01, L(rgb(206, 196, 178)));
    for (const [y, l] of [[18.1, 8.5], [17.2, 7], [16.3, 7.6]]) f.rect('stone', 21, 21 + l, y, y + (y === 16.3 ? 0.65 : 0.4), 1, L(rgb(96, 128, 156)));
    f.wash(-0.85, W + 0.65, 20.25, 16, 1.02, rgb(58, 62, 66));
    for (let u = 1; u < W; u += 4.2) f.box('metal', u - 0.05, u + 0.05, 20.35, 20.45, 0.9, 2, L(DARK), true), f.box('lamp', u - 0.3, u + 0.3, 20.38, 20.5, 1.8, 2.05, { col: rgb(170, 172, 170) });
  });
  // first floor: a dark diner front on the left, ochre panels and windows on the right
  const win = (s: Face, u0: number, u1: number, y0: number, y1: number, d: number) => {
    s.glass(u0, u1, y0, y1, d, { nu: Math.max(2, Math.round((u1 - u0) / 1.2)), nv: 1, col: rgb(72, 82, 86), line: 0.05, use: 2 });
    k.detail(() => s.frame({ u0, u1, y0, y1 }, d, 0.09, 0.09, L(rgb(58, 52, 50))));
  };
  f.box('metal', 0, 20.4, 3.9, 8.5, -0.1, 0.18, L(rgb(58, 62, 64)), true);
  for (const u of [3.4, 7.4, 11.2]) f.box('metal', u - 2, u + 2, 5.3, 7.4, 0.18, 0.4, L(rgb(168, 160, 146), 0.16, 4), true), win(f, u - 1.5, u + 1.5, 5.7, 7, 0.42);
  f.box('metal', 14, 19.4, 5.2, 7.5, 0.18, 0.55, L(rgb(178, 172, 160), 0.16, 4), true);
  for (const u of [22.6, 26]) win(f, u - 1.4, u + 1.4, 5.5, 7, 0.02);
  f.box('stone', 27.8, 34.6, 5.6, 8.3, 0, 0.12, L(rgb(196, 188, 184)), true);
  for (const u of [3, 7.6, 12.4]) win(es, u - 1.8, u + 1.8, 5.5, 6.8, 0.03);
  for (const y of [16.2]) es.glass(4, 10.5, y, y + 0.7, 0.03, { nu: 5, nv: 1, col: rgb(40, 40, 42), line: 0.05, use: -1 });
  for (let u = 20; u < 40; u += 4.4) win(ws, u - 1.6, u + 1.6, 5.5, 6.8, 0.03);
  // the shops
  const G = L(rgb(66, 68, 70)), front = [[0.6, 4.7, 0], [5.3, 9.3, 1], [9.9, 13.6, 2], [14.4, 19.6, 3], [20.8, 26.9, 4], [28.1, 34.4, 5]] as const;
  const head: RGB[] = [rgb(60, 62, 66), rgb(60, 62, 66), rgb(60, 62, 66), rgb(142, 106, 66), rgb(38, 38, 40), rgb(172, 168, 158)];
  f.rect('metal', 0, W, 3.7, 3.85, 0, G);
  for (const [a, b, i] of front) {
    f.rect('inn', a, b, 0.12, 3, -7.2, { col: rgb(150, 146, 138), aux: [0, 4, 1] });
    k.detail(() => fitOut(k, f, a, b, 0.12, 3, -0.45, [(['shoes', 'shoes', 'clothes', 'lobby', 'beauty', 'beauty'] as const)[i]], 40 + i));
    f.box('metal', a - 0.3, b + 0.3, 3, 3.85, -0.3, 0.12, L(head[i]), true);
    k.detail(() => {
      const m = (a + b) / 2;
      f.frame({ u0: a, u1: b, y0: 0.12, y1: 3 }, -0.4, 0.1, 0.12, L(DARK), { u: [m - 0.95, m, m + 0.95], y: [2.5] });
      f.wash(a, b, 3, 0.5, -0.36, rgb(20, 18, 14));
    });
  }
  for (const [a, b] of [[0, 0.6], [4.7, 5.3], [9.3, 9.9], [13.6, 14.4], [19.6, 20.8], [26.9, 28.1], [34.4, W]]) f.box('stone', a, b, 0, 3.7, -0.5, 0.1, L(a < 20 ? rgb(84, 86, 86) : rgb(158, 154, 146), 0.9, 1.2), true);
  es.rect('stone', 0, es.len, 0, 3.8, 0, L(rgb(120, 110, 104), 0.9, 1.2));
  win(es, 0.7, 3.6, 0.5, 3.1, 0.03), win(es, 4.6, 7.2, 0.5, 3.1, 0.03);
  ws.rect('stone', 0, ws.len, 0, 3.8, 0, L(rgb(128, 112, 104), 0.9, 1.2));
  k.detail(() => {
    const S = (id: string, u: number, y: number, h: number, col: RGB, d = 0.13, night = 1) => f.letters(id as never, u, y, h, { col, d, t: 0.08, day: 0.1, night });
    S('itaewon_diner', 10, 7.75, 0.5, rgb(150, 60, 52), 0.2), S('itaewon_diner2', 16.7, 6, 0.75, rgb(158, 58, 50), 0.56), S('itaewon_mall', 16.9, 3.98, 0.38, rgb(196, 190, 180), 0.2);
    S('itaewon_run', 7.3, 3.25, 0.36, rgb(202, 202, 200)), S('itaewon_soap', 23.8, 3.2, 0.42, rgb(206, 206, 204)), S('itaewon_glow', 31.2, 3.2, 0.38, rgb(70, 104, 76));
    S('itaewon_mall', 29.4, 12.6, 0.75, rgb(200, 194, 186), 0.05);
  });

  // roof letters and the hotel's door under its canopy
  k.detail(() => {
    w.letters('itaewon_yun', 15.5, H - 1.05, 1.5, { col: CREAM, d: 0.1, t: 0.4, day: 0.05, night: 1.1, wide: 1.25, side: rgb(120, 110, 90) });
    e.letters('itaewon_yunk', 13.6, H - 1.75, 1.35, { col: CREAM, d: 0.1, t: 0.4, day: 0.05, night: 1.1, track: 1.1, side: rgb(120, 110, 90) });
    e.letters('itaewon_yun', 4.8, 3.5, 0.32, { col: CREAM, d: 5.05, t: 0.06, day: 0.1, night: 1 });
    e.wash(0.2, 9, 3.1, 0.4, 0.02, rgb(48, 38, 24));
    e.box('metal', 0.6, 8.8, 0, 3, 0.02, 0.1, L(rgb(52, 44, 40)), true);
    e.glass(0.9, 8.5, 0.1, 2.9, 0.12, { nu: 6, nv: 1, col: rgb(98, 92, 78), line: 0.06, use: 3 });
    for (let i = 0; i < 9; i++) { const q = e.xz(11 + i * 2.2, 1.2); k.shrub(q[0], 0.1, q[1], 0.85 + (i % 3) * 0.25, i * 11 + 2); }
  });
  e.box('metal', 0.1, 9.6, 3.35, 3.95, 0, 5, L(rgb(72, 46, 40)), true);
  for (const u of [0.8, 8.9]) e.box('stone', u - 0.2, u + 0.2, 0, 3.4, 4.3, 4.7, L(rgb(96, 62, 52)), true);
  e.box('stone', 10, 30.4, 0, 0.7, 0.4, 2.4, L(rgb(122, 114, 102), 0.45, 0.24), true);

  // the lower house behind, along the back lane (seen in no photograph)
  const B: V2[] = [[35.8, -26.2], [35.8, -39.5], [21, -41], [0, -41], [0, -26.2]];
  for (let i = 0; i < 3; i++) {
    const s = F(B[i], B[i + 1]);
    brick(k, s, 0, 13.8, [5.2, 8.4, 11.6].flatMap((y) => Array.from({ length: Math.floor(s.len / 3.4) }, (_, j) => ({ u: 2 + j * 3.4, y, w: 1.4, h: 1.3 }))), false);
  }
  cap(B, 13.7);
}
