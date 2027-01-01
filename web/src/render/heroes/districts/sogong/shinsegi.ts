// The department store on the square of the fountain: the house of 1930 (five storeys of pale stone, windows in threes between flat piers, a bend at the
// crossing; the game hangs its great lit screen before it: render/placebok.ts), the annexe of 2005 behind it, and beside it the bank's head
// office of 1935 that now belongs to it: four giant fluted columns between blank corners. Press pictures of 2021 to 2025, street pictures of 2025
// from 남대문로, a satellite picture (docs/districts/sogong.md).
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { groundFrom } from './ground';
import { ANNEXE_ON, HERITAGE_ON, MAIN_ON } from './pavements';
import { backs, camera, door, glass, pipe, planter, roofPlant, roofTop, tree } from './street';
import { L, lathe } from './timber';

const COL = rgb(168, 162, 150), ST = L(COL, 1.5, 0.75), SM = L(shade(COL, 1.05)), DEEP = L(shade(COL, 0.7)), BLIND = rgb(92, 92, 90), BRONZE = L(rgb(84, 70, 56));

/** A cornice: steps of stone, each further out. */
const cornice = (f: Face, y: number, h: number, out: number, l: Look, n = 3) => { for (let i = 0; i < n; i++) f.box('stone', -out * ((i + 1) / n) * 0.6, f.len + out * ((i + 1) / n) * 0.6, y + (h * i) / n, y + (h * (i + 1)) / n, 0, (out * (i + 1)) / n, l); };

export function mainstore(k: Kit) {
  const T = groundFrom(MAIN_ON), H = 26.4, Y = 7.2, FH = 4.1, N = 4, r = rng(1930);
  const R: V2[] = [[4884.2, -386.7], [4886.9, -427.5], [4887.8, -428.15], [4913.1, -426.95], [4919.8, -426.3], [4922.5, -425.5], [4924.4, -424.3], [4925.9, -422.6], [4943.4, -391.6], [4944.6, -389.2], [4944.9, -386.6], [4943.8, -384.2], [4943.1, -379], [4887.5, -382.75]];
  for (const [i, f] of k.faces(R).entries()) {
    const w = f.len, lo = Math.min(T(...f.a), T(...f.b)) - 0.8, mid: V2 = [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2], back = mid[1] > -384 && w > 20 || mid[0] < 4886, bend = w < 5 && !back;
    f.rect('stone', 0, w, lo, 0.5, 0.12, L(shade(COL, 0.7), 1.2, 0.5));
    const n = bend ? 1 : Math.max(1, Math.round(w / 5.2)), s = w / n, q = bend ? 0.16 : 0.55;
    // storeys: groups of three windows, blinds down in most, a sunk panel under them, a flat pier up through all
    for (let j = 0; j < N; j++) {
      const y = Y + j * FH, a = y + 1.15, b = y + 3.45;
      f.rect('stone', 0, w, y, a, 0, ST), f.rect('stone', 0, w, b, y + FH, 0, ST);
      for (let c = 0; c < n; c++) {
        const u = c * s + q, v = (c + 1) * s - q; if (v - u < 0.4) { f.rect('stone', c * s, (c + 1) * s, a, b, 0, ST); continue; }
        f.rect('stone', c * s, u, a, b, 0, ST), f.rect('stone', v, (c + 1) * s, a, b, 0, ST), f.reveal('stone', { u0: u, u1: v, y0: a, y1: b }, 0.35, SM);
        const m = bend ? 1 : 3, g = (v - u) / m;
        glass(f, u, v, a, b, -0.34, { nu: m, nv: 2, col: shade(rgb(64, 70, 72), 0.8 + 0.5 * r()), line: 0.05, use: 2 });
        for (let e = 0; e < m; e++) if (r() < 0.7) f.rect('metal', u + e * g + 0.06, u + (e + 1) * g - 0.06, a + (r() < 0.3 ? 0.9 : 0.05), b - 0.05, -0.28, L(shade(BLIND, 0.9 + 0.2 * r()), 0, 0.09));
        k.detail(() => { for (let e = 1; e < m; e++) f.box('stone', u + e * g - 0.09, u + e * g + 0.09, a, b, -0.34, -0.02, SM); f.box('stone', u - 0.1, v + 0.1, a - 0.14, a, -0.3, 0.12, SM); f.box('stone', u + 0.1, v - 0.1, y + 0.3, a - 0.3, 0, 0.05, SM); });
      }
    }
    if (!back) for (let c = 0; c <= n; c++) { const u = Math.max(0, Math.min(w, c * s)); f.box('stone', Math.max(0, u - q + 0.1), Math.min(w, u + q - 0.1), Y + 0.6, Y + N * FH - 0.3, 0, 0.16, SM); k.detail(() => { if (!bend) for (const e of [-0.2, 0, 0.2]) if (u + e > 0.1 && u + e < w - 0.1) f.box('stone', u + e - 0.04, u + e + 0.04, Y + 1, Y + N * FH - 1, 0.16, 0.2, DEEP); }); }
    const t = Y + N * FH; f.rect('stone', 0, w, t, H, 0, ST), cornice(f, t + 0.2, 0.9, back ? 0.3 : 0.7, SM), f.box('stone', 0, w, H - 0.35, H, -0.4, 0.14, SM);
    k.detail(() => { if (!back) for (let u = 0.3; u < w; u += 0.55) f.box('stone', u, u + 0.26, t - 0.1, t + 0.2, 0, 0.3, SM); });
    f.box('stone', 0, w, Y - 1.1, Y - 0.1, 0, back ? 0.1 : 0.3, SM), f.rect('stone', 0, w, Y - 0.1, Y, 0, SM);
    if (back) { f.rect('stone', 0, w, 4, Y - 1.1, 0, ST), backs(f, 0, w, 0.5, 4, Math.round(w / 5), 1, L(shade(COL, 0.9), 1.2, 0.7)), pipe(k, f, w * 0.4, 0, H - 1); continue; }
    // the ground floor: shop windows under bronze lintels, two ways in: at the bend and in the middle of the long side
    for (let c = 0; c <= n; c++) { const u = c * s; f.box('stone', Math.max(0, u - q - 0.25), Math.min(w, u + q + 0.25), 0, Y - 1.1, -0.9, 0.06, ST); k.detail(() => { if (!bend && c % 2) { f.box('metal', u - 0.12, u + 0.12, 3.5, 4.3, 0.12, 0.4, BRONZE, true), f.box('lamp', u - 0.09, u + 0.09, 3.6, 4.1, 0.4, 0.42, { col: rgb(255, 220, 164) }), f.wash(u - 0.8, u + 0.8, 3.5, 0.4, 0.08, rgb(132, 100, 58)); } }); }
    for (let c = 0; c < n; c++) {
      const u = c * s + q + 0.25, v = (c + 1) * s - q - 0.25; if (v - u < 0.5) continue;
      f.box('stone', u, v, 5.2, Y - 1.1, -0.9, 0, ST); const open = bend ? i % 2 === 0 : (i * 3 + c) % 5 === 2;
      if (bend) glass(f, u, v, 0.1, 5.2, -0.8, { nu: 1, nv: 2, col: rgb(50, 46, 42), line: 0.06, use: 2 }); else fitOut(k, f, u, v, open ? 0.05 : 0.5, 5.2, -0.8, [(['beauty', 'clothes', 'shoes', 'lobby'] as const)[(i + c) % 4]], 193 + i * 5 + c);
      k.detail(() => { f.frame({ u0: u, u1: v, y0: 0.1, y1: 5.2 }, -0.8, 0.12, 0.16, BRONZE, { u: bend ? [] : [(u + v) / 2], y: [3.7] }); for (let e = 0; e < (v - u) / 0.4; e++) f.box('metal', u + 0.1 + e * 0.4, u + 0.13 + e * 0.4, 3.8, 5.1, -0.7, -0.66, BRONZE); if (open && !bend) door(k, f, (u + v) / 2 - 1, (u + v) / 2 + 1, 0.05, 2.7, -0.75, { leaves: 2, col: rgb(84, 70, 56) }); });
    }
    if (w > 6 && w < 9 && mid[0] > 4940) f.letters('sogong_shin', w / 2, Y - 0.95, 0.75, { col: rgb(80, 74, 66), d: 0.3, t: 0.12, day: 0, night: 1 });
    if (w > 20 && f.n[0] > 0.5) f.letters('sogong_shin', w * 0.5, Y - 0.95, 0.75, { col: rgb(80, 74, 66), d: 0.3, t: 0.12, day: 0, night: 1 });
  }
  // the roof garden: lawn and hedges round a court, a glazed house with a flat lid, parapet lamps
  k.roof('conc', R, H, 1, 0.5, ST, L(rgb(96, 92, 80), 1, 1));
  const g: [number, number, number, number][] = [[4892, -415, 4.6, 9], [4903, -421.5, 10, 2.4], [4920, -415, 3, 5], [4905, -388, 14, 2.4], [4934, -394, 3, 4]];
  for (const [x, z, a, b] of g) k.box('stone', x, H - 1, z, a, 0.5, b, 0, SM), k.cap('conc', [[x - a + 0.2, z - b + 0.2], [x + a - 0.2, z - b + 0.2], [x + a - 0.2, z + b - 0.2], [x - a + 0.2, z + b - 0.2]], H - 0.48, L(rgb(76, 96, 50), 0, 0));
  k.detail(() => { for (const [x, z, a, b] of g) for (let i = 0; i < 9; i++) k.shrub(x - a * 0.8 + r() * a * 1.6, H - 0.55, z - b * 0.7 + r() * b * 1.4, 0.7 + 0.5 * r(), 3300 + Math.round(x) + i); });
  const C: V2[] = [[4909, -410], [4929, -408], [4928, -396], [4908, -397]]; for (const f of k.faces(C)) fitOutHigh(k, f, H - 1); k.block('conc', [[4907, -412], [4931, -410], [4930, -394.4], [4906, -395.4]], H + 3, H + 3.5, L(rgb(150, 128, 100), 2, 0), true, L(rgb(96, 118, 76)));
  roofPlant(k, 4897, -396, H - 1, 9, 6, 2.8, 0, 30);
}
const fitOutHigh = (k: Kit, f: Face, y: number) => { f.glass(0, f.len, y, y + 4, 0, { nu: Math.round(f.len / 1.6), nv: 1, col: rgb(92, 104, 100), line: 0.06, use: 2 }); void k; };

/** The annexe (2005, 19 storeys): a blank cube of grey-brown stone with one high portal and a screen, a flank of pale metal, an office tower with small square windows. */
export function annexe(k: Kit) {
  const T = groundFrom(ANNEXE_ON), H = 50, r = rng(2005), R: V2[] = [[4931.35, -363.3], [4929.25, -330.65], [4919.15, -331.4], [4919.15, -328.6], [4922.1, -327.35], [4876.1, -302.65], [4834.5, -305.45], [4838.7, -369.35]], A = L(rgb(136, 129, 119), 2.9, 3.3), M = L(rgb(170, 172, 172), 3.6, 3.3);
  for (const f of k.faces(R)) {
    const w = f.len, east = f.n[0] > 0.9, north = f.n[1] < -0.9 && w > 50, lo = Math.min(T(...f.a), T(...f.b)) - 1;
    f.rect('stone', 0, w, lo, 0.04, 0.02, A);
    if (east && w > 20) { // towards the avenue: the portal two storeys high, glass far back in it
      const a = 9, b = 20, t = 11.5; f.wall('stone', 0, w, 0.04, H, [{ u0: a, u1: b, y0: 0.04, y1: t }], A), f.reveal('stone', { u0: a, u1: b, y0: 0.04, y1: t }, 2.4, L(rgb(70, 68, 66), 1.4, 1.1));
      fitOut(k, f, a, b, 0.05, 5, -2.4, ['lobby'], 205), glass(f, a, b, 5, t, -2.4, { nu: 5, nv: 4, col: rgb(104, 124, 122), line: 0.06, dark: false, use: 2 }), f.box('metal', a, b, 4.7, 5.5, -2.4, -1.9, L(rgb(64, 64, 64))), f.letters('sogong_shin', (a + b) / 2, 4.85, 0.5, { col: rgb(206, 206, 202), d: -1.88, t: 0.08, day: 0.1, night: 1.3 });
      k.detail(() => { f.frame({ u0: a, u1: b, y0: 0.04, y1: t }, 0, 0.5, 0.18, L(rgb(58, 57, 56))); for (const u of [(a + b) / 2 - 2.3, (a + b) / 2 + 0.1]) door(k, f, u, u + 2.2, 0.05, 2.8, -2.35, { leaves: 2 }); for (let y = 3.3; y < H; y += 3.3) f.box('metal', 0, w, y - 0.04, y + 0.04, 0, 0.02, L(rgb(70, 66, 62))); });
      f.box('metal', 3.6, 13.6, 27.6, 38.4, 0, 0.7, L(rgb(34, 35, 37))); const p = k.page.at('so_led'); k.quad('sign', f.at(4, 28, 0.72), f.at(13.2, 28, 0.72), f.at(13.2, 38, 0.72), f.at(4, 38, 0.72), { col: [1, 1, 1], aux: [0.9, 0, 0] }, [[p.u0 + (p.u1 - p.u0) * 0.3, p.v0], [p.u0 + (p.u1 - p.u0) * 0.7, p.v0], [p.u0 + (p.u1 - p.u0) * 0.7, p.v1], [p.u0 + (p.u1 - p.u0) * 0.3, p.v1]]);
      f.letters('sogong_shin', 23.6, H - 4.4, 1.7, { col: rgb(206, 206, 202), d: 0.05, t: 0.25, day: 0.1, night: 1.5 });
    } else if (north) { // to the lane between both houses: brown stone below, pale sheets above, a slot of louvres, awnings over the shops
      f.rect('stone', 0, w, 5.6, 16.5, 0, A), f.rect('metal', 0, w, 16.5, H, 0.05, M);
      for (const u of [w * 0.1, w * 0.46]) f.box('metal', u, u + 1.5, 14, H - 3, 0.02, 0.14, L(rgb(54, 56, 58), 0, 0.3));
      for (let j = 0; j < 2; j++) glass(f, w * 0.55, w * 0.9, 38 + j * 4.2, 40.6 + j * 4.2, 0.08, { nu: 16, nv: 1, col: shade(rgb(84, 104, 112), 0.9 + 0.3 * r()), line: 0.05, use: 2 });
      const n = 13, s = w / n; for (let i = 0; i < n; i++) { const a = i * s + 0.6, b = (i + 1) * s - 0.6; f.box('stone', i * s, a, 0, 5.6, -1, 0.05, A), f.box('stone', b, (i + 1) * s, 0, 5.6, -1, 0.05, A), f.box('stone', a, b, 4.6, 5.6, -1, 0.05, A); i % 2 ? fitOut(k, f, a, b, 0.05, 4.6, -0.8, [(['clothes', 'shoes', 'beauty', 'cafe'] as const)[(i >> 1) % 4]], 260 + i) : glass(f, a, b, 0.05, 4.6, -0.8, { nu: 3, nv: 2, col: rgb(60, 62, 62), line: 0.05, use: 2 }); k.detail(() => { f.frame({ u0: a, u1: b, y0: 0.05, y1: 4.6 }, -0.8, 0.08, 0.1, L(rgb(50, 50, 50)), { u: [(a + b) / 2], y: [3] }); if (i % 3 === 1) { k.quad('conc', f.at(a, 4.1, 1.4), f.at(b, 4.1, 1.4), f.at(b, 5, 0.06), f.at(a, 5, 0.06), L(rgb(140, 48, 58))), k.quad('conc', f.at(a, 4.98, 0.06), f.at(b, 4.98, 0.06), f.at(b, 4.08, 1.4), f.at(a, 4.08, 1.4), L(rgb(110, 38, 46))), f.box('conc', a, b, 3.75, 4.1, 1.38, 1.41, L(rgb(140, 48, 58))); } }); }
    } else { f.rect('stone', 0, w, 4.4, H, 0, w > 20 ? M : A), backs(f, 0, w, 0.04, 4.4, Math.max(1, Math.round(w / 6)), 1.2, A); if (w > 20) for (const u of [w * 0.2, w * 0.7]) f.box('metal', u, u + 1.5, 12, H - 3, 0.02, 0.12, L(rgb(54, 56, 58), 0, 0.3)); }
    f.box('metal', 0, w, H - 0.4, H, -0.3, 0.12, L(rgb(110, 110, 108)));
  }
  k.roof('conc', R, H, 1.2, 0.5, A, L(rgb(112, 112, 106), 2, 2)), roofTop(k, R, H, H - 1.2, 50, {});
  k.box('metal', 4893, H - 1.2, -340, 15, 6.5, 12, 0.06, L(rgb(168, 170, 170), 3.6, 3.3)), roofPlant(k, 4915, -350, H - 1.2, 12, 9, 3.4, 0.06, 51); k.detail(() => { for (let i = 0; i < 26; i++) k.shrub(4876 + (i % 13) * 1.6, H - 1.3, -366 + Math.floor(i / 13) * 1.6, 1, 3900 + i); });
  // ---- the offices
  const Q: V2[] = [[4838.4, -366.5], [4874, -364.2], [4871, -308.5], [4835, -308]], TOP = 90, FH = 3.55, N = 10, y0 = H - 1.2, G = L(rgb(172, 168, 158), 2.6, FH);
  for (const f of k.faces(Q)) {
    const w = f.len, n = Math.round(w / 2.75), s = w / n, H2: Hole[] = [];
    for (let j = 0; j < N; j++) { const y = y0 + j * FH + 1.2; glass(f, 0.5, w - 0.5, y, y + 1.75, -0.36, { nu: n, nv: 1, col: shade(rgb(70, 96, 108), 0.8 + 0.5 * r()), line: 0.04, use: 0 }); for (let i = 0; i < n; i++) H2.push({ u0: (i + 0.5) * s - 0.72, u1: (i + 0.5) * s + 0.72, y0: y, y1: y + 1.75 }); k.quad('stone', f.at(0.4, y, 0), f.at(w - 0.4, y, 0), f.at(w - 0.4, y, -0.38), f.at(0.4, y, -0.38), G); }
    f.wall('stone', 0, w, y0, y0 + N * FH, H2, G); k.detail(() => { for (const h of H2) for (const [u, e] of [[h.u0, 1], [h.u1, -1]]) { const a = f.at(u, h.y0, e > 0 ? 0 : -0.36), b = f.at(u, h.y0, e > 0 ? -0.36 : 0), c = f.at(u, h.y1, e > 0 ? -0.36 : 0), d = f.at(u, h.y1, e > 0 ? 0 : -0.36); k.quad('stone', a, b, c, d, G); } });
    f.rect('metal', 0, w, y0 + N * FH, TOP, 0.05, L(rgb(62, 64, 66), 2.75, 2)), f.box('metal', 0, w, TOP - 0.3, TOP, -0.3, 0.15, L(rgb(90, 92, 94)));
    if (f.n[1] < -0.8 || f.n[0] > 0.8) f.letters('sogong_shin', w * (f.n[0] > 0.8 ? 0.78 : 0.2), TOP - 2.9, 1.7, { col: rgb(208, 208, 204), d: 0.08, t: 0.22, day: 0.12, night: 1.6 });
  }
  k.roof('conc', Q, TOP, 1.2, 0.4, L(rgb(90, 92, 94))), roofTop(k, Q, TOP, TOP - 1.2, 90, { rail: true }), k.box('conc', 4848, TOP - 1.2, -342, 7, 3, 7, 0.06, L(rgb(160, 158, 150), 2.4, 1.2)), k.box('conc', 4848, TOP + 1.8, -342, 6.6, 0.4, 6.6, 0.06, L(rgb(78, 116, 88), 3, 3), true), roofPlant(k, 4862, -336, TOP - 1.2, 9, 30, 4, 0.06, 91);
  // the bridge to the old house, over the lane
  const a: V2 = [4921, -363.6], b: V2 = [4922.2, -381.6], g = new Face(k, a, b), h = new Face(k, [b[0] + 4.4, b[1]], [a[0] + 4.4, a[1]]), y = 13.6;
  for (const f of [g, h]) f.glass(0, f.len, y + 0.9, y + 4.2, 0, { nu: 7, nv: 2, col: rgb(92, 98, 96), line: 0.07, use: 2 }), f.box('metal', 0, f.len, y, y + 0.9, -0.2, 0.2, L(rgb(98, 92, 86), 2.5, 0)), f.box('metal', 0, f.len, y + 4.2, y + 4.9, -0.2, 0.2, L(rgb(98, 92, 86), 2.5, 0));
  k.cap('metal', [a, b, [b[0] + 4.4, b[1]], [a[0] + 4.4, a[1]]], y, L(rgb(120, 116, 110), 2, 2), true), k.cap('metal', [a, b, [b[0] + 4.4, b[1]], [a[0] + 4.4, a[1]]], y + 4.9, L(rgb(110, 110, 106), 2, 2));
  const e = k.faces(R).find((f) => f.n[0] > 0.9 && f.len > 20)!; for (const [u, d, i] of [[3, 7, 1], [25, 6, 2], [29, 11, 3]]) { const p = e.xz(u, d); tree(k, p[0], T(...p), p[1], 6.5, 60 + i, 1.8); } camera(k, e, 7, 5); for (const u of [6, 22, 30]) { const p = e.xz(u, 4); k.box('metal', p[0], T(...p), p[1], 0.17, 4.6, 0.17, 0, L(rgb(44, 45, 47))), k.detail(() => k.box('lamp', p[0], T(...p) + 3, p[1], 0.18, 1.3, 0.1, 0, { col: rgb(255, 236, 204) })); }
}

/** The old bank's head office (1935, a city monument): granite; four fluted columns between windows, corners with small openings, a broad cornice. */
export function heritage(k: Kit) {
  const T = groundFrom(HERITAGE_ON), H = 26.5, R: V2[] = [[4838.1, -432.1], [4879.5, -429.3], [4877.1, -397.5], [4829.7, -401.4]], W = rgb(182, 179, 170), G = L(W, 1.35, 0.62, 2), P = L(shade(W, 1.03)), D = L(shade(W, 0.85)), PANE = rgb(60, 76, 78);
  const win = (f: Face, h: Hole, nu: number, nv: number) => { f.reveal('stone', h, 0.4, P), f.glass(h.u0, h.u1, h.y0, h.y1, -0.36, { nu, nv, col: PANE, line: 0.045, use: 0 }), k.detail(() => f.box('stone', h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.14, h.y0, -0.3, 0.1, P)); };
  for (const f of k.faces(R)) {
    const w = f.len, front = f.n[1] < -0.9, side = f.n[0] > 0.9 || f.n[0] < -0.9, lo = Math.min(T(...f.a), T(...f.b)) - 0.8;
    f.rect('stone', 0, w, lo, 1.1, 0.2, L(shade(W, 0.84), 1.5, 0.6)), f.box('stone', 0, w, 1.1, 1.3, 0, 0.26, P);
    const top = 21.4;
    if (front) {
      const a = 7.4, b = w - 7.4, n = 5, s = (b - a) / n, ys = [[12.2, 14.6], [15.6, 18], [18.9, 20.8]];
      for (const [p, q] of [[0, a], [b, w]]) { const m = (p + q) / 2, H2: Hole[] = [[2.2, 5.2, 0.6], [9.2, 11.9, 0.5], [13.6, 16.2, 0.5], [18.4, 19.5, 0.55]].map(([y, z, e]) => ({ u0: m - e, u1: m + e, y0: y, y1: z })); f.wall('stone', p, q, 1.3, top, H2, G); H2.forEach((h) => win(f, h, 1, 2)); k.quad('stone', f.at(p ? p : q, 1.3, p ? -1.5 : 0), f.at(p ? p : q, 1.3, p ? 0 : -1.5), f.at(p ? p : q, top, p ? 0 : -1.5), f.at(p ? p : q, top, p ? -1.5 : 0), G); }
      const g = f.part(a, b, -1.5), H3: Hole[] = [];
      for (let i = 0; i < n; i++) { const c = (i + 0.5) * s, e = 1.35; for (const [y, z] of [[7.6, 10.2], ...ys]) H3.push({ u0: c - e, u1: c + e, y0: y, y1: z }); if (i !== 2) H3.push({ u0: c - 1.25, u1: c + 1.25, y0: 1.7, y1: 5.9 }); }
      g.wall('stone', 0, g.len, 0.05, top, [...H3, { u0: 2.5 * s - 1.5, u1: 2.5 * s + 1.5, y0: 0.05, y1: 6.2 }], G), H3.forEach((h) => win(g, h, 3, 2));
      for (let i = 0; i < 4; i++) { const p = g.xz((i + 1) * s, 0.55); k.box('stone', p[0], 0.3, p[1], 1.15, 1.1, 1.15, -Math.atan2(f.t[1], f.t[0]), P); // columns: twenty flutes each
        const seg = 40, at = (j: number, y: number): [number, number, number] => { const t = (j / seg) * 6.28319, q = (j % 2 ? 0.86 : 0.95) * (1 - 0.1 * ((y - 1.4) / 18)); return [p[0] + Math.cos(t) * q, y, p[1] + Math.sin(t) * q]; }; for (let j = 0; j < seg; j++) k.quad('stone', at(j + 1, 1.8), at(j, 1.8), at(j, 20), at(j + 1, 20), P); lathe(k, 'stone', p[0], 1.4, p[1], [[1.15, 0], [1.16, 0.18], [1, 0.28], [0.95, 0.42]], P, 20), lathe(k, 'stone', p[0], 20, p[1], [[0.86, 0], [0.9, 0.3], [1.1, 0.6], [1.1, 0.72]], P, 20), k.box('stone', p[0], 20.7, p[1], 1.2, 0.7, 1.2, -Math.atan2(f.t[1], f.t[0]), P); }
      // the door: bronze under a hood with the company's word, white awnings over the shop windows
      const c = 2.5 * s; fitOut(k, g, c - 1.5, c + 1.5, 0.05, 6.2, -0.6, ['lobby'], 1935); g.reveal('stone', { u0: c - 1.5, u1: c + 1.5, y0: 0.05, y1: 6.2 }, 0.6, P), g.box('stone', c - 2.1, c + 2.1, 6.3, 6.9, 0, 0.7, P), k.detail(() => { g.frame({ u0: c - 1.5, u1: c + 1.5, y0: 0.05, y1: 6.2 }, -0.55, 0.14, 0.2, BRONZE, { y: [3.2], u: [c] }), door(k, g, c - 1.2, c + 1.2, 0.05, 3, -0.5, { leaves: 2, col: rgb(84, 70, 56) }); for (const i of [0, 1, 3, 4]) { const u = (i + 0.5) * s; k.quad('conc', g.at(u - 1.5, 5, 1.3), g.at(u + 1.5, 5, 1.3), g.at(u + 1.5, 6, 0.05), g.at(u - 1.5, 6, 0.05), L(rgb(196, 192, 184))), k.quad('conc', g.at(u - 1.5, 5.98, 0.05), g.at(u + 1.5, 5.98, 0.05), g.at(u + 1.5, 4.98, 1.3), g.at(u - 1.5, 4.98, 1.3), L(rgb(160, 156, 148))); } for (let i = 1; i <= 4; i++) g.wash(i * s - 1.3, i * s + 1.3, 1.4, 12, 0.05, rgb(120, 98, 66)); });
      k.quad('stone', f.at(a, 0.3, 0.9), f.at(b, 0.3, 0.9), f.at(b, 0.3, -1.5), f.at(a, 0.3, -1.5), L(shade(W, 0.9), 1.2, 1.2)), f.box('stone', a, b, lo, 0.3, 0, 0.9, P), f.box('stone', a + 6, b - 6, lo, 0.15, 0.9, 1.5, P);
      k.quad('stone', f.at(a, top, -1.5), f.at(b, top, -1.5), f.at(b, top, 0), f.at(a, top, 0), D);
      f.letters('sogong_shin', 6.6, 23.1, 1.15, { col: rgb(64, 66, 68), d: 0.05, t: 0.14, day: 0, night: 1.2 }); k.detail(() => { for (let i = 0; i < n; i++) f.plate('stone', Array.from({ length: 12 }, (_, j) => [a + (i + 0.5) * s + Math.cos(j * 0.5236) * 0.42, 23.6 + Math.sin(j * 0.5236) * 0.42] as V2), 0, 0.14, P, P, 'stone'); });
    } else {
      const n = Math.round(w / 4.2), s = w / n, H2: Hole[] = []; for (let i = 0; i < n; i++) for (const [y, z] of [[2.2, 5.9], [8.2, 10.6], [12.2, 14.6], [15.6, 18], [19, 20.4]]) H2.push({ u0: (i + 0.5) * s - (side ? 0.6 : 0.9), u1: (i + 0.5) * s + (side ? 0.6 : 0.9), y0: y, y1: z });
      f.wall('stone', 0, w, 1.3, top, H2, G), H2.forEach((h) => win(f, h, 2, 2)); if (!side) { pipe(k, f, 3, 0, H - 2), camera(k, f, 6, 5); }
    }
    f.box('stone', 0, w, top, top + 1, 0, 0.14, P), f.rect('stone', 0, w, top + 1, 24.6, 0, G), cornice(f, 24.6, 1.5, 1.1, P, 4), f.box('stone', 0, w, 26.1, H, -0.5, 0.2, P);
    k.detail(() => { for (let u = 0.3; u < w; u += 0.62) f.box('stone', u, u + 0.32, 24.3, 24.7, 0, 0.42, P); });
  }
  k.roof('conc', R, H, 0.9, 0.5, P, L(rgb(120, 118, 110), 1.2, 1.2)); k.box('metal', 4856, H - 0.9, -414, 11, 3.2, 7, 0.07, L(rgb(120, 130, 132), 1.5, 0)), roofPlant(k, 4842, -407, H - 0.9, 7, 5, 2.6, 0.07, 35);
  const f = k.faces(R).find((q) => q.n[1] < -0.9)!; for (const [u, h, i] of [[9, 10.5, 3], [15, 12, 7]]) { const p = f.xz(u, 5.4); k.pine(p[0], T(...p), p[1], h, i); } for (const u of [24, 31]) { const p = f.xz(u, 5.2); tree(k, p[0], T(...p), p[1], 6, u, 1.7); } planter(k, f, 1, 6, 2.4, 3.8, T(...f.xz(3, 3)) - 0.1, 0.8, L(rgb(132, 118, 102), 0.9, 0), 3700, { r: 0.6 });
}
