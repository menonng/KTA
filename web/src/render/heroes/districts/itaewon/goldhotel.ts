// The big hotel over 장문로: a pale tower of staggered windows on a podium wrapped in gold mesh
// (docs/districts/itaewon.md 1-6). Widths from the map and the architects' floor plan, heights off the photographs.
import { room, table, guest } from '../../indoors';
import { Face, rgb, rng, type Kit, type V2, type V3 } from '../../kit';
import { DARK, foot, L, slab } from './parts';

const A: V2 = [5935, 3169.35], B: V2 = [5935 + 0.778 * 63.4, 3169.35 + 0.627 * 63.4];
const WALL = L(rgb(200, 193, 179), 1.46, 1.55), GOLD = L(rgb(146, 122, 82)), BRZ = L(rgb(62, 46, 38)), BRN = L(rgb(70, 52, 44)), GRAN = L(rgb(122, 78, 62), 0, 1.2);

export function goldHotel(k: Kit) {
  const f = new Face(k, A, B), face = (a: V2, b: V2) => new Face(k, f.xz(...a), f.xz(...b)), R = rng(77);
  foot(k, ([[-7.4, -23], [-7.4, -13.5], [0, -13.5], [0, 0], [40.8, 0], [41, -2], [63.4, -2.5], [63.4, -27.6]] as V2[]).map((p) => f.xz(...p)), 1.5);

  // the tower: rows of paired windows, every other row half a bay along
  const F0 = 12.5, P = 3.1, TOP = 54.7, front = face([2.1, -13], [63.4, -13]), back = face([63.4, -27.2], [2.1, -27.2]);
  const row = (g: Face, i: number, base: number, from: number, to: number, rich: boolean) => {
    const r3 = (v: number) => Math.round(v * 1000) / 1000, y0 = r3(base + i * P), y1 = r3(y0 + 1.7), c0 = i % 2 ? 4.3 : 8.68, hs: { u0: number; u1: number; y0: number; y1: number; r: number }[] = [];
    for (let c = c0 - 8.77; c < g.len + 5; c += 8.77) {
      const u0 = Math.max(from, c - 3.68), u1 = Math.min(to, c + 3.68);
      if (u1 - u0 < 0.8) continue;
      hs.push({ u0, u1, y0, y1, r: c });
    }
    g.wall('stone', 0, g.len, r3(y0 - 1.4), y1, hs, WALL);
    for (const h of hs) {
      const a = h.r - 0.78, b = h.r + 0.78;
      if (a > h.u0) g.glass(h.u0, Math.min(a, h.u1), y0, y1, -0.16, { nu: 1, nv: 1, col: rgb(92, 104, 116), line: 0, use: 1 });
      if (b < h.u1) g.glass(Math.max(b, h.u0), h.u1, y0, y1, -0.16, { nu: 1, nv: 1, col: rgb(92, 104, 116), line: 0, use: 1 });
      if (b > h.u0 && a < h.u1) g.rect('metal', Math.max(a, h.u0), Math.min(b, h.u1), y0, y1, -0.1, BRN);
      if (rich) k.detail(() => {
        g.reveal('stone', h, 0.16, L(rgb(150, 144, 134)));
        for (const u of [a - 0.95, a - 0.06, b + 0.06, b + 0.95]) if (u > h.u0 && u < h.u1) g.box('metal', u - 0.045, u + 0.045, y0, y1, -0.15, -0.07, L(DARK));
      });
    }
  };
  for (const [g, rich] of [[front, true], [back, false]] as const) {
    for (let i = 0; i < 12; i++) row(g, i, F0, 0.65, g.len - 0.65, rich);
    const y = 48.3;
    g.wall('stone', 0, g.len, y, TOP, [{ u0: 0.6, u1: g.len - 0.6, y0: 50.1, y1: 52.35 }], WALL);
    g.glass(0.6, g.len - 0.6, 50.1, 52.35, -0.1, { nu: 24, nv: 1, col: rgb(120, 130, 140), line: 0.02, use: 1 });
    k.detail(() => g.frame({ u0: 0.6, u1: g.len - 0.6, y0: 50.1, y1: 52.35 }, -0.02, 0.16, 0.12, L(DARK)));
    if (!rich) g.rect('stone', 0, g.len, 0, F0 - 1.4, 0, WALL);
  }
  for (const g of [face([2.1, -27.2], [2.1, -13]), face([63.4, -13], [63.4, -27.2])]) {
    const hs = Array.from({ length: 12 }, (_, i) => ({ u0: 6.4, u1: 7.8, y0: F0 + i * P, y1: F0 + i * P + 1.7 }));
    g.wall('stone', 0, g.len, 0, TOP, hs, WALL);
    for (const h of hs) g.glass(h.u0, h.u1, h.y0, h.y1, -0.12, { nu: 1, nv: 1, col: rgb(92, 104, 116), line: 0 });
  }
  const deck = (pts: V2[], y: number) => k.cap('conc', pts.map((p) => f.xz(...p)), y, L(rgb(150, 148, 142), 1.2, 1.2));
  deck([[2.1, -13], [63.4, -13], [63.4, -27.2], [2.1, -27.2]], TOP - 0.9);
  for (const g of [front, back]) g.box('stone', -0.05, g.len + 0.05, TOP - 0.12, TOP + 0.06, -0.35, 0.07, WALL, true);
  // plant rooms on top, the roof bar's frame
  const ph = face([23.6, -15.5], [41.2, -15.5]);
  slab(k, f, 'stone', [[23.6, -15.5], [41.2, -15.5], [41.2, -25], [23.6, -25]], 60.7, 6.9, WALL, L(rgb(140, 138, 132)));
  k.detail(() => {
    for (const u of [2, 15.6]) ph.glass(u - 1, u + 1, 56, 58.4, 0.02, { nu: 1, nv: 1, col: rgb(110, 122, 132), line: 0 });
    const w = L(rgb(202, 198, 190));
    for (const y of [55.6, 56.2, 56.9]) front.wire('metal', [[1, y, -0.6], [21.5, y, -0.6]], 0.07, w);
    for (let u = 1; u < 22; u += 4.1) front.box('metal', u - 0.06, u + 0.06, TOP, 56.9, -0.7, -0.5, w, true);
    front.box('stone', 38, 60.8, 56.2, 56.9, -1.2, -0.6, w, true);
    for (let u = 38.3; u < 61; u += 4.4) front.box('stone', u - 0.5, u + 0.5, TOP, 56.2, -1.2, -0.6, w, true);
    front.letters('itaewon_soyo', 50.5, 52.75, 1.55, { col: rgb(52, 52, 56), d: 0.05, t: 0.25, day: 0, night: 0.75 });
  });
  // the low wing on the west and the lift shaft on the back
  const wing: V2[] = [[2.1, -22.8], [-7.3, -22.8], [-7.3, -13.4], [2.1, -13.4]];
  slab(k, f, 'stone', wing, 19.3, 19.3, WALL, L(rgb(150, 148, 142)));
  slab(k, f, 'stone', [[2.1, -22.4], [-2, -22.4], [-2, -13.8], [2.1, -13.8]], 22.6, 3.4, WALL, L(rgb(150, 148, 142)));
  const wf = face([-7.3, -13.4], [2.1, -13.4]);
  for (const y of [12.5, 15.6]) for (const u of [2.2, 6.6]) { wf.glass(u - 1.4, u + 1.4, y, y + 1.7, 0.03, { nu: 2, nv: 1, col: rgb(92, 104, 116), line: 0.05, use: 1 }); }
  for (const u of [1.6, 3.6]) face([-2, -13.8], [2.1, -13.8]).glass(u - 0.7, u + 0.5, 19.8, 21.6, 0.03, { nu: 1, nv: 1, col: rgb(92, 104, 116), line: 0.04, use: 1 });
  slab(k, f, 'stone', [[28.4, -27], [44.1, -27], [44.1, -31], [28.4, -31]], 57, 57, WALL, L(rgb(150, 148, 142)));
  face([41, -31], [31.5, -31]).glass(0, 9.5, 1, 55, 0.05, { nu: 4, nv: 18, col: rgb(120, 134, 140), line: 0.06, use: 0 });

  // the podium: two gold belts round a floor of glass
  const path: V2[] = [[0, -13.4], [0, -1.3], [0.35, -0.4], [1.2, 0], [39.6, 0], [40.5, -0.4], [40.85, -1.3], [41, -2], [61.8, -2.1], [62.9, -2.5], [63.4, -3.6], [63.4, -13]];
  const BANDS: [number, number][] = [[5.9, 6.95], [9.7, 12.1]];
  slab(k, f, 'conc', path, 5.95, 0.35, L(rgb(96, 88, 80), 1.2, 1.2));
  slab(k, f, 'conc', path, 11.2, 1.5, L(rgb(140, 136, 128), 1.2, 1.2));
  let next = 0.4, along = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const g = face(path[i], path[i + 1]), long = g.len > 5;
    g.glass(0, g.len, 6.9, 9.75, -0.95, { nu: Math.max(1, Math.round(g.len / 1.4)), nv: 1, col: rgb(74, 90, 98), line: 0.05, use: 1 });
    for (const [a, b] of BANDS) {
      g.rect('metal', 0, g.len, a, b, 0, GOLD);
      k.quad('metal', g.at(g.len, a, 0), g.at(0, a, 0), g.at(0, b, 0), g.at(g.len, b, 0), GOLD);
      for (const y of [a, b]) g.box('metal', 0, g.len, y - 0.05, y + 0.05, -0.1, 0.1, BRZ, true);
      k.detail(() => { g.wash(0, g.len, a + 0.05, b, 0.02, rgb(150, 100, 40)); g.wash(0, g.len, b - 0.05, a, 0.022, rgb(150, 100, 40)); });
    }
    // fins in twos and threes at uneven distances, right across both belts and the glass
    for (; next < along + g.len; next += 0.75 + R() * 1.5) {
      const u = next - along, n = 1 + Math.floor(R() * 3);
      for (let j = 0; j < n; j++) if (u + j * 0.28 < g.len) { const x = u + j * 0.28; g.box('metal', x - 0.03, x + 0.03, 5.85, 12.2, 0.02, 0.24, BRZ, true); }
    }
    along += g.len;
    if (long) for (let u = 4.6; u < g.len - 1; u += 7.25) g.box('lamp', u - 0.18, u + 0.18, 7, 9.65, -0.3, -0.1, { col: rgb(196, 176, 146) });
  }
  // bamboo behind the parapet and the white pergola on the right
  for (let u = 1; u < 62; u += 1.25) { const q = f.xz(u, u < 40 ? -1.1 : -3.2); k.shrub(q[0], u < 40 ? 11.3 : 11.2, q[1], u < 40 ? 1.25 : 0.8, Math.round(u * 13)); }
  const W = L(rgb(204, 201, 194));
  f.box('stone', 38, 62.5, 14.2, 14.8, -4.9, -4.3, W, true);
  for (let u = 38.4; u < 63; u += 4.7) f.box('stone', u - 0.3, u + 0.3, 11.2, 14.2, -4.9, -4.3, W, true), f.box('stone', u - 0.12, u + 0.12, 14.5, 14.8, -13, -4.9, W, true);
  f.box('metal', 2, 38, 13.9, 14.3, -7.5, -7, L(rgb(196, 194, 188)), true);

  // the lobby: glass between round granite columns, a hall of warm wood behind it
  const back1 = -3.6;
  room(k, f, 2.2, 38.8, 0.1, 5.5, back1, 9, { floor: rgb(150, 132, 112), wall: rgb(150, 104, 76), ceil: rgb(226, 214, 196), lamps: 'lines', lit: 1.6 });
  f.pane(2.2, 38.8, 0.1, 5.5, back1 + 0.03, 0.22, 1.2);
  for (const [a, b, c, e] of [[0.4, 2.2, 0, back1], [38.8, 40.8, 0, back1]]) f.rect('stone', a, b, c, 5.6, e, L(rgb(84, 76, 70), 0.9, 1.4));
  for (const u of [4.6, 11, 17.4, 23.8, 30.2, 36.6]) { const q = f.xz(u, -1.3); k.tube('stone', q[0], q[1], 0.47, 0.35, 5.6, GRAN, 18); k.tube('stone', q[0], q[1], 0.6, 0, 0.36, L(rgb(100, 66, 54)), 18); }
  k.detail(() => {
    f.frame({ u0: 2.2, u1: 38.8, y0: 0.1, y1: 5.5 }, back1 + 0.05, 0.09, 0.12, BRZ, { u: Array.from({ length: 22 }, (_, i) => 3.8 + i * 1.62), y: [3.1] });
    for (const u of [15.6, 17.4, 19.2, 21]) f.box('metal', u - 0.05, u + 0.05, 0.1, 3.1, back1 + 0.02, back1 + 0.3, L(DARK), true);
    f.box('metal', 15.4, 21.2, 3, 3.25, back1, back1 + 1.4, L(DARK), true);
    for (let i = 0; i < 9; i++) {
      const u = 5 + i * 3.9 + R(), d = back1 - 2.2 - R() * 3, c = f.xz(u, d), z = -d + back1;
      if (Math.abs(u - 18.3) < 2.6) continue;
      table(k, c[0], 0.1, c[1], 0.45, 0.5, rgb(76, 58, 48), z);
      const g = f.xz(u + 0.8, d);
      guest(k, g[0], 0.1, g[1], R() * 6, true, [rgb(70, 76, 88), rgb(136, 122, 104), rgb(58, 60, 58)][i % 3], rgb(30, 26, 24), z);
    }
    f.wash(6, 14, 5.4, 3, back1 - 8.9, rgb(120, 84, 48));
  });
  // the canopy over the drive: dark, its underside a field of lit panels, the name standing on its edge
  const cy = 4.55;
  f.box('metal', 3, 38.6, cy, cy + 0.42, -2.8, 5.2, L(rgb(58, 54, 54), 0, 0), true);
  k.detail(() => {
    for (let u = 4.4; u < 37.5; u += 4) for (const [a, b] of [[-2.2, 0.9], [1.3, 4.6]]) for (let i = 0; i < 5; i++)
      k.quad('lamp', f.at(u + i * 0.62, cy - 0.02, a), f.at(u + i * 0.62 + 0.52, cy - 0.02, a), f.at(u + i * 0.62 + 0.52, cy - 0.02, b), f.at(u + i * 0.62, cy - 0.02, b), { col: rgb(150, 132, 108) });
    for (let u = 6; u < 38; u += 6.4) f.box('metal', u - 0.1, u + 0.1, cy + 0.42, cy + 0.7, -2.6, 4.6, L(rgb(48, 44, 44)), true);
    f.letters('itaewon_soyo', 19.5, cy + 0.5, 0.52, { col: rgb(206, 202, 196), d: 5.1, t: 0.1, day: 0.12, night: 1 });
    const v = f.at(9.4, 0, 1.2);
    k.box('metal', v[0], 1.2, v[2], 0.7, 1.2, 0.5, Math.atan2(-0.627, 0.778), L(rgb(108, 98, 88)));
  });
  // the restaurant on the right, on a raised terrace, awnings over its windows
  const r = face([41, -2.9], [63.3, -3.4]);
  r.wall('stone', 0, r.len, 0, 5.6, [{ u0: 1, u1: r.len - 1, y0: 2.2, y1: 5.3 }], L(rgb(150, 140, 126), 0.9, 1.1));
  r.room(1, r.len - 1, 2.2, 5.3, -0.2, 5, 3.1, 2, rgb(196, 168, 134));
  r.pane(1, r.len - 1, 2.2, 5.3, -0.17, 0.3, 1.3);
  for (const u of [5.4, 11, 16.6]) r.box('stone', u - 0.5, u + 0.5, 0, 5.6, -0.2, 0.25, GRAN);
  k.detail(() => {
    r.frame({ u0: 1, u1: r.len - 1, y0: 2.2, y1: 5.3 }, -0.14, 0.07, 0.08, BRZ, { u: Array.from({ length: 11 }, (_, i) => 2.7 + i * 1.75) });
    const aw = L(rgb(82, 88, 102));
    for (let i = 0; i < 4; i++) {
      const a = 0.7 + i * 5.45, b = a + 4.8;
      k.quad('stone', r.at(a, 3.5, 2.6), r.at(b, 3.5, 2.6), r.at(b, 4.7, 0.05), r.at(a, 4.7, 0.05), aw), k.quad('stone', r.at(b, 3.48, 2.6), r.at(a, 3.48, 2.6), r.at(a, 4.68, 0.05), r.at(b, 4.68, 0.05), aw);
      r.box('stone', a, b, 3.28, 3.52, 2.57, 2.62, aw, true);
    }
  });
  // the glass-roofed lounge at the west end and a stone planter before it
  const g2 = face([0.4, -13], [0.4, -3.6]);
  g2.glass(0, g2.len, 0, 5.6, 0, { nu: 6, nv: 2, col: rgb(70, 82, 86), line: 0.05, use: 2 });
  const e = face([63.4, -3.4], [63.4, -13]);
  e.rect('stone', 0, e.len, 0, 5.6, -0.3, WALL);
}
