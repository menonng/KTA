// The company's other houses on 남대문로: the office tower behind the store with the store's south half before it (26 storeys), the house of fine brands
// (a white store of ten storeys under a tower of glass, once a bank's head office), and the one for the young behind curtains of ribbed glass, a
// bridge between the two. Photographs of 2024 and 2025, evening 360° pictures from across the road, a satellite picture (docs/districts/sogong.md).
import { Face, outward, rgb, rng, shade, type Hole, type Kit, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { groundFrom } from './ground';
import { LUXE_ON, OFFICE_ON, YOUNG_ON } from './pavements';
import { JADE, TAN, WHITE, panels, storeFoot } from './storeparts';
import { backs, camera, door, glass, planter, roofPlant, roofTop, rounded } from './street';
import { L, lathe } from './timber';

const STEEL = L(rgb(152, 158, 158)), OFF = L(rgb(190, 188, 180), 2.6, 3.9), ICE = rgb(88, 116, 120), NIGHT = rgb(52, 64, 72);

/** The office tower (#8): a frame of white with square windows on three sides, its south end blank; before it on the avenue the store. */
export function latteoffice(k: Kit) {
  const T = groundFrom(OFFICE_ON), TOP = 105.5, FH = 3.9, N = 24, Y = 9, r = rng(26);
  const A: V2 = [4927.9, -808], B: V2 = [4967, -797.1], C: V2 = [4978.8, -842.3], D: V2 = [4939.2, -853.5], R: V2[] = [A, B, C, D];
  for (const f of k.faces(R)) {
    const w = f.len, south = f.n[1] > 0.8, lo = Math.min(T(...f.a), T(...f.b)) - 0.8;
    f.rect('stone', 0, w, lo, Y, 0, L(rgb(160, 156, 146), 1.6, 0.9));
    if (south) { f.rect('stone', 0, w, Y, TOP, 0, L(rgb(192, 190, 183), 3.3, 1.95)); k.detail(() => { for (const u of [w * 0.34, w * 0.66]) f.box('metal', u - 0.06, u + 0.06, Y, TOP, 0, 0.05, L(rgb(120, 122, 120))); }); backs(f, 0, w, 0.02, 3.4, 6, 1.2, L(rgb(160, 156, 146), 1.6, 0.9)); continue; }
    const n = Math.round(w / 3.4), s = (w - 2.4) / n, q = 0.55;
    for (let j = 0; j < N; j++) { const y = Y + j * FH; f.rect('stone', 0, w, y, y + 1.5, 0, OFF), f.rect('stone', 0, w, y + 3.55, y + FH, 0, OFF), k.quad('stone', f.at(0, y + 1.5, 0), f.at(w, y + 1.5, 0), f.at(w, y + 1.5, -0.5), f.at(0, y + 1.5, -0.5), OFF), k.quad('stone', f.at(0, y + 3.55, -0.5), f.at(w, y + 3.55, -0.5), f.at(w, y + 3.55, 0), f.at(0, y + 3.55, 0), L(rgb(140, 138, 132))), glass(f, 0, w, y + 1.5, y + 3.55, -0.5, { nu: n * 2, nv: 1, col: shade(NIGHT, 0.8 + 0.5 * r()), line: 0.04, use: 0 }); }
    for (let i = 0; i <= n; i++) { const u = 1.2 + i * s, a = i ? u - q : 0, b = i < n ? u + q : w; f.box('stone', a, b, Y, Y + N * FH, -0.5, 0.03, OFF); }
    f.rect('stone', 0, w, Y + N * FH, TOP, 0.03, OFF);
    if (f.n[0] < -0.8 || f.n[1] < -0.8) backs(f, 0, w, 0.02, 3.4, Math.round(w / 5), 1.2, L(rgb(160, 156, 146), 1.6, 0.9));
  }
  k.roof('conc', R, TOP, 1.3, 0.5, OFF), roofTop(k, R, TOP, TOP - 1.3, 26, { rail: true });
  const yaw = 0.27; k.box('conc', 4944, TOP - 1.3, -839, 8.6, 3, 8.6, yaw, L(rgb(166, 164, 158), 2.4, 1.2)), k.box('conc', 4944, TOP + 1.7, -839, 8, 0.4, 8, yaw, L(rgb(78, 116, 88), 3, 3), true), k.box('conc', 4964, TOP - 1.3, -838, 6, 4.6, 5, yaw, L(rgb(176, 174, 166), 2.4, 1.2)), k.box('conc', 4969, TOP - 1.3, -819, 3, 3.4, 18, yaw, OFF);
  for (let i = 0; i < 6; i++) { const x = 4937 + i * 4.7, z = -819 + i * 1.3; k.box('metal', x, TOP - 1.3, z, 1.9, 2.6, 1.9, yaw, L(rgb(170, 174, 170), 0.3, 0)), k.tube('metal', x, z, 1.4, TOP + 1.3, TOP + 2, L(rgb(70, 74, 76)), 12); }
  // ---- the store's south half
  const H = 50, S: V2[] = [B, [4991.1, -790.4], [5003, -835.5], C];
  for (const f of k.faces(S)) {
    const w = f.len, east = f.n[0] > 0.8, lo = Math.min(T(...f.a), T(...f.b)) - 0.8;
    if (f.n[0] < -0.8) continue;
    if (east) { storeFoot(k, f, 0, w, lo, 81, { sign: true }), panels(k, f, 0, w, 12.6, H, { strips: [[w * 0.07, 3.4], [w * 0.93, 3.4]], ad: ['so_ad1', w * 0.36, w * 0.64, 20, 35] }, 81); continue; }
    storeFoot(k, f, 0, w, lo, 91), panels(k, f, 0, w, 12.6, H, { strips: [[w * 0.5, 4]] }, 91);
  }
  k.roof('conc', S, H, 1.1, 0.5, WHITE, L(rgb(120, 122, 118), 2, 2)), roofPlant(k, 4984, -815, H - 1.1, 11, 20, 3.6, yaw, 50);
  // a belt of beds with pines and round box along the kerb
  const g = k.faces(S).find((f) => f.n[0] > 0.8)!;
  for (const [a, b, i] of [[3, 15, 1], [20, 31, 2], [35, 44, 3]]) { const y = T(...g.xz((a + b) / 2, 7)); planter(k, g, a, b, 6.4, 8, y - 0.15, 0.4, L(rgb(140, 132, 118), 1.2, 0), 8100 + i * 40, { r: 0.62 }); for (const u of [a + 2.5, b - 2.5]) { const p = g.xz(u, 7.2); k.pine(p[0], y + 0.2, p[1], 8.4 + (i % 3) * 0.7, i * 7 + Math.round(u)); } }
}

/** The house of fine brands (#403): a cube of white stone with a hollow in its face, fluted piers and tall bronze doors under a wing of glass; the tower over it. */
export function luxe(k: Kit) {
  const T = groundFrom(LUXE_ON), H = 49, TOP = 86, r = rng(403), R: V2[] = [[4988.8, -783], [4977.1, -733.2], [4931.8, -747], [4928, -753.5], [4936.4, -781], [4944.7, -794.6]], W = L(rgb(180, 177, 169), 3.1, 2.35);
  for (const f of k.faces(R)) {
    const w = f.len, east = f.n[0] > 0.8, south = f.n[1] > 0.8 && w > 20, lo = Math.min(T(...f.a), T(...f.b)) - 0.8;
    f.rect('stone', 0, w, lo, 0.04, 0.05, TAN);
    if (!east) {
      const h: Hole[] = south ? [{ u0: 3.2, u1: 7.4, y0: 12, y1: H - 3 }, { u0: w - 8, u1: w - 6.6, y0: 18, y1: H - 6 }] : [];
      f.wall('stone', 0, w, south ? 8 : 4, H, h, W);
      for (const q of h) { f.reveal('stone', q, 0.5, W); const n = 8; for (let j = 0; j < n; j++) { const a = q.y0 + ((q.y1 - q.y0) * j) / n, b = a + (q.y1 - q.y0) / n; glass(f, q.u0, q.u1, a, b - 0.6, -0.45, { nu: q.u1 - q.u0 > 2 ? 3 : 1, nv: 2, col: shade(NIGHT, 0.8 + 0.6 * r()), line: 0.05, use: 2 }), f.rect('metal', q.u0, q.u1, b - 0.6, b, -0.43, STEEL); } }
      if (south) { // fronts of shops to the lane, a screen of pale glass over them
        const n = 6, s = w / n; for (let i = 0; i < n; i++) { const a = i * s + 0.5, b = a + s - 1; fitOut(k, f, a, b, 0.05, 5, -0.6, [(['shoes', 'clothes', 'cafe'] as const)[i % 3]], 73 + i), k.detail(() => { f.frame({ u0: a, u1: b, y0: 0.05, y1: 5 }, -0.6, 0.08, 0.1, L(rgb(120, 98, 62)), { u: [(a + b) / 2], y: [3.2] }); if (i % 2) door(k, f, (a + b) / 2 - 0.9, (a + b) / 2 + 0.9, 0.05, 2.6, -0.57, { leaves: 2, col: rgb(120, 98, 62) }); }), f.box('stone', i * s - 0.5 < 0 ? 0 : i * s - 0.5, i * s + 0.5, 0, 5.2, -0.7, 0.1, TAN); } f.box('stone', w - 0.5, w, 0, 5.2, -0.7, 0.1, TAN), f.box('stone', 0, w, 5.2, 8, -0.7, 0.1, W);
        f.letters('sogong_luxe', w * 0.78, 6, 0.8, { col: rgb(60, 52, 44), d: 0.1, t: 0.12, day: 0, night: 0.9 });
      } else backs(f, 0, w, 0.04, 4, Math.max(1, Math.round(w / 5)), 1.1, TAN);
      continue;
    }
    // the avenue: two towers of stone, between them a face set back with the name and one picture; slots of glass at both its sides
    const a = 8.5, b = w - 9;
    f.wall('stone', 0, a, 12.4, H, [{ u0: 5.4, u1: 6.5, y0: 24, y1: H - 5 }], W), f.wall('stone', b, w, 12.4, H, [{ u0: w - 6.4, u1: w - 5.3, y0: 24, y1: H - 5 }], W);
    for (const u of [5.4, w - 6.4]) f.reveal('stone', { u0: u, u1: u + 1.1, y0: 24, y1: H - 5 }, 0.4, W), glass(f, u, u + 1.1, 24, H - 5, -0.35, { nu: 1, nv: 10, col: NIGHT, line: 0.05, use: 2 });
    f.rect('stone', a + 2, b - 2, 12.4, H - 6, -1.2, W), f.box('stone', a, b, H - 6, H - 5.2, -1.2, 0.3, W), f.glass(a, b, H - 5.2, H, -0.8, { nu: 14, nv: 2, col: ICE, line: 0.05, use: 2 });
    for (const [p, q] of [[a, a + 2], [b - 2, b]]) { for (let j = 0; j < 8; j++) { const y = 12.4 + ((H - 18.4) * j) / 8; glass(f, p, q, y, y + (H - 18.4) / 8 - 0.4, -1.4, { nu: 1, nv: 2, col: shade(NIGHT, 0.8 + 0.6 * r()), line: 0.05, use: 2 }), f.rect('metal', p, q, y + (H - 18.4) / 8 - 0.4, y + (H - 18.4) / 8, -1.38, STEEL); } }
    for (const [u, g] of [[a, 1], [b, -1]]) k.quad('stone', f.at(u, 12.4, g > 0 ? 0 : -1.4), f.at(u, 12.4, g > 0 ? -1.4 : 0), f.at(u, H - 6, g > 0 ? -1.4 : 0), f.at(u, H - 6, g > 0 ? 0 : -1.4), W);
    f.box('metal', w / 2 - 5.4, w / 2 + 5.4, 20.4, 33.6, -1.2, -0.9, L(rgb(96, 90, 84))), f.pic('so_ad1', w / 2 - 5.2, w / 2 + 5.2, 20.6, 33.4, -0.88, 0.3, 0, 'sign'), f.letters('sogong_luxe', w / 2, 36, 2.2, { col: rgb(74, 68, 60), d: -1.15, t: 0.25, day: 0, night: 1.3 });
    // a screen of green panes hung before its lower part
    k.detail(() => { const m = 11; for (let i = 0; i < m; i++) { const u = a - 4 + (i * (b - a + 8)) / m, e = u + (b - a + 8) / m - 0.25, y = 14.5 + (i % 3) * 0.9; f.rect('pane', u, e, y, y + 3.6, 1.6, { col: [1, 1, 1], aux: [0.3, 1.6, 0] }), f.frame({ u0: u, u1: e, y0: y, y1: y + 3.6 }, 1.58, 0.07, 0.05, STEEL); k.bar('metal', f.at((u + e) / 2, y + 2, 0), f.at((u + e) / 2, y + 2, 1.6), 0.08, 0.08, STEEL); } });
    // the wing of glass over the doors, on brackets
    { const y = 11.4, m = 16; k.quad('glass', f.at(4, y, 4.6), f.at(w - 4, y, 4.6), f.at(w - 4, y + 1, 0), f.at(4, y + 1, 0), { col: JADE, aux: [0.03, 0.02, -1] }, [[0, 0], [m, 0], [m, 3], [0, 3]]), k.quad('glass', f.at(4, y + 0.96, 0), f.at(w - 4, y + 0.96, 0), f.at(w - 4, y - 0.04, 4.6), f.at(4, y - 0.04, 4.6), { col: JADE, aux: [0.03, 0.02, -1] }, [[0, 0], [m, 0], [m, 3], [0, 3]]); f.box('metal', 4, w - 4, y - 0.2, y + 0.12, 4.5, 4.75, STEEL, true); k.detail(() => { for (let i = 0; i <= m; i++) { const u = 4 + ((w - 8) * i) / m; k.bar('metal', f.at(u, y + 0.9, 0), f.at(u, y - 0.1, 4.6), 0.12, 0.3, STEEL); } }); }
    // piers of yellow stone, each of three flutes, between them doors and windows two storeys high behind a bronze tracery
    const n = 7, s = (w - 2) / n, Y = L(rgb(176, 158, 122), 0, 1.3);
    f.rect('stone', 0, w, 9.6, 12.4, 0, W);
    for (let i = 0; i <= n; i++) { const u = 1 + i * s; for (const [d, h] of [[1.1, 0.12], [0.75, 0.3], [0.4, 0.45]]) f.box('stone', Math.max(0, u - d), Math.min(w, u + d), 0, 9.6, -0.9, h, Y); }
    for (let i = 0; i < n; i++) {
      const p = 1 + i * s + 1.1, q = p + s - 2.2; fitOut(k, f, p, q, 0.05, 4.4, -0.8, [(['lobby', 'shoes', 'clothes', 'beauty'] as const)[i % 4]], 400 + i), glass(f, p, q, 4.4, 9.6, -0.8, { nu: 2, nv: 2, col: rgb(72, 70, 62), line: 0.05, use: 2 });
      k.quad('stone', f.at(p, 9.6, -0.85), f.at(q, 9.6, -0.85), f.at(q, 9.6, 0), f.at(p, 9.6, 0), L(rgb(150, 140, 120)));
      k.detail(() => { const br = L(rgb(112, 92, 58)); f.frame({ u0: p, u1: q, y0: 0.05, y1: 9.6 }, -0.8, 0.12, 0.14, br, { u: [(p + q) / 2], y: [4.4] }); for (let j = 0; j < 5; j++) { const y = 4.7 + j * 0.95; for (const e of [0, 1]) { const a0 = e ? (p + q) / 2 : p, b0 = e ? q : (p + q) / 2; f.wire('metal', [[a0 + 0.1, y, -0.72], [(a0 + b0) / 2, y + 0.9, -0.72], [b0 - 0.1, y, -0.72]], 0.05, br); } } if (i % 2) door(k, f, (p + q) / 2 - 1.1, (p + q) / 2 + 1.1, 0.05, 2.9, -0.74, { leaves: 2, col: rgb(112, 92, 58) }); f.wash(1 + i * s - 1, 1 + i * s + 1, 0.2, 7, 0.47, rgb(140, 108, 62)); });
      if (i === 5) f.letters('sogong_luxe', (p + q) / 2, 10.4, 0.7, { col: rgb(60, 52, 44), d: 0.02, t: 0.1, day: 0, night: 0.9 });
    }
    // steps up to them, tubs like goblets with cut yews
    for (let i = 0; i < 2; i++) f.box('stone', 2, w - 2, lo, 0.02 - i * 0.14, 0, 1.6 + i * 0.4, L(rgb(168, 160, 144), 1.2, 0));
    k.detail(() => { for (const u of [4.6, 12, w - 12, w - 4.6]) { const p = f.xz(u, 2.9), y = T(...p); lathe(k, 'stone', p[0], y, p[1], [[0.45, 0], [0.4, 0.12], [0.22, 0.25], [0.3, 0.4], [0.72, 0.75], [0.8, 0.95], [0.66, 0.95], [0.01, 0.86]], L(rgb(190, 186, 176)), 16); for (let j = 0; j < 7; j++) k.shrub(p[0], y + 0.75 + j * 0.34, p[1], 0.6 - j * 0.07, 7000 + j + Math.round(u)); } });
  }
  k.roof('conc', R, H, 1.1, 0.5, W, L(rgb(122, 120, 112), 2, 2));
  // ---- the tower: a skin of blue glass in an edge of stone with one window a floor, dark fins at the corner to the lane
  const Q: V2[] = [[4985.3, -780.4], [4974.4, -737.2], [4941.5, -747], [4952.5, -789.8]], FH = 3.62, N = 9, y0 = H - 1.1, TE = L(rgb(178, 180, 178), 2.7, 1.81);
  for (const f of k.faces(Q)) {
    const w = f.len, t = y0 + N * FH, east = f.n[0] > 0.8, west = f.n[0] < -0.8, e = west ? 1 : 5.4, m = Math.round((w - 2 * e) / 1.55);
    for (let j = 0; j < N; j++) { const y = y0 + j * FH; glass(f, e, w - e, y, y + 1.4, 0, { nu: m, nv: 1, col: shade(ICE, 0.55), line: 0.03, dark: false, use: 0 }), glass(f, e, w - e, y + 1.4, y + FH, 0, { nu: m, nv: 1, col: shade(ICE, 0.8 + 0.4 * r()), line: 0.03, dark: false, use: 0 }); }
    for (const [a, b] of [[0, e], [w - e, w]]) { const fin = !west && ((east && a === 0) || (!east && f.n[1] > 0 && b === w)); const h: Hole[] = fin || west ? [] : Array.from({ length: N }, (_, j) => ({ u0: (a + b) / 2 - 0.9, u1: (a + b) / 2 + 0.9, y0: y0 + j * FH + 1.2, y1: y0 + j * FH + 2.9 })); if (fin) { glass(f, a, b, y0, t, 0, { nu: 3, nv: N, col: NIGHT, line: 0.05, use: 0 }); for (let i = 0; i < 8; i++) f.box('metal', a + (i + 0.3) * ((b - a) / 8), a + (i + 0.6) * ((b - a) / 8), y0, t + 2, 0, 0.55, L(rgb(60, 74, 84))); } else { f.wall('stone', a, b, y0, t, h, TE, 0.1); for (const q of h) f.reveal('stone', q, 0.35, TE, 0.1), glass(f, q.u0, q.u1, q.y0, q.y1, -0.2, { nu: 1, nv: 1, col: shade(NIGHT, 0.8 + 0.6 * r()), line: 0.05, use: 0 }); } }
    f.rect('stone', 0, w, t, TOP, 0.1, TE), k.detail(() => { for (let i = 0; i < Math.round(w / 2.6); i++) f.box('metal', i * 2.6 + 0.8, i * 2.6 + 1.9, t + 1, t + 2, 0.1, 0.16, L(rgb(64, 70, 74))); });
    if (!east && f.n[1] > 0) f.letters('sogong_luxe', w - 7.5, TOP - 2.9, 1.7, { col: rgb(160, 58, 56), d: 0.6, t: 0.2, day: 0.1, night: 1.6 });
  }
  k.roof('conc', Q, TOP, 1.2, 0.4, TE), roofTop(k, Q, TOP, TOP - 1.2, 43, { rail: true }), roofPlant(k, 4958, -766, TOP - 1.2, 13, 14, 4.6, 0.25, 44), k.box('conc', 4974, TOP - 1.2, -758, 5, 3.4, 7, 0.25, TE);
  void camera;
}

/** The house for the young (#402): ribbed glass hung in six bands round a broad bend, white stone at both ends, a crown of dark mesh with the name on it. */
export function young(k: Kit) {
  const T = groundFrom(YOUNG_ON), H = 31.3, Y = 5.6, r = rng(402), Q = outward([[4919, -666], [4933.4, -716.2], [4971.6, -704.4], [4958.9, -656.7], [4943.4, -662.1], [4941.4, -657]]), R = rounded(Q, (i) => (Q[i][0] > 4970 ? 9 : 0), 9), G = rgb(144, 152, 155), BR = L(rgb(60, 54, 48), 0.9, 0.5), wh = L(rgb(196, 194, 188), 2.4, 1.2);
  const F = k.faces(R), n = F.length; let run = 0;
  for (const [i, f] of F.entries()) {
    const w = f.len, lo = Math.min(T(...f.a), T(...f.b)) - 0.8, street = f.n[0] > 0.25 && f.a[0] > 4945 || (f.n[1] < -0.8 && w > 20) || (f.n[0] > -0.35 && f.n[1] < -0.3 && w < 6), east = f.n[0] > 0.9 && w > 20, north = f.n[1] < -0.8 && w > 12;
    f.rect('stone', 0, w, lo, 0.04, 0.02, L(rgb(120, 118, 114), 1.2, 0.6));
    if (!street) { backs(f, 0, w, 0.04, 4.4, Math.max(1, Math.round(w / 5)), 1, L(rgb(150, 148, 142), 1.2, 0.8)), f.rect('stone', 0, w, 4.4, H, 0, L(rgb(168, 166, 160), 2.4, 1.2)); continue; }
    // where the glass runs on this wall: the ends of it are white stone with a tall slot
    const a = north ? (f.a[0] < f.b[0] ? 10 : 0) : east ? 9.5 : 0, b = north ? (f.a[0] < f.b[0] ? w : w - 10) : w, [p, q] = [a, b];
    for (const [s, t] of [[0, p], [q, w]] as V2[]) if (t - s > 1) { const m = (s + t) / 2, h: Hole = north ? { u0: m - 1, u1: m + 1, y0: Y + 3, y1: H - 7 } : { u0: m - 2.6, u1: m + 2.6, y0: 12, y1: 22.5 }; f.wall('stone', s, t, Y, H - 4.2, north ? [h] : [], wh, 0.5); if (north) f.reveal('stone', h, 0.5, wh, 0.5), glass(f, h.u0, h.u1, h.y0, h.y1, 0.05, { nu: 1, nv: 6, col: NIGHT, line: 0.05, use: 2 }); else f.box('metal', h.u0 - 0.2, h.u1 + 0.2, h.y0 - 0.2, h.y1 + 0.2, 0.5, 0.75, L(rgb(110, 112, 110))), f.pic('so_ad3', h.u0, h.u1, h.y0, h.y1, 0.77, 0.3, 0, 'sign'); k.quad('stone', f.at(s === 0 ? t : s, Y, s === 0 ? 0.5 : 0), f.at(s === 0 ? t : s, Y, s === 0 ? 0 : 0.5), f.at(s === 0 ? t : s, H - 4.2, s === 0 ? 0 : 0.5), f.at(s === 0 ? t : s, H - 4.2, s === 0 ? 0.5 : 0), wh); }
    const m = Math.max(1, Math.round((q - p) / 2.1)), fh = (H - 4.2 - Y) / 6;
    for (let j = 0; j < 6; j++) {
      const y = Y + j * fh;
      // (behind the ribs a bright store: they glow after dark, and by day one sees shelves and posts through them as grey shapes)
      glass(f, p, q, y + 0.12, y + fh, 0, { nu: m, nv: 1, col: shade(G, 0.86 + 0.2 * r()), line: 0.03, dark: false, use: 4 }), f.box('metal', p, q, y - 0.1, y + 0.12, 0, 0.18, STEEL);
      f.wash(p, q, y + 0.12, y + fh * 2.2, 0.03, shade(rgb(204, 184, 148), 0.08 + 0.09 * r())); // (the lit store behind it, after dark)
      k.detail(() => { const c = Math.round((q - p) / 0.34); for (let u = 0; u <= c; u++) { const e = p + ((q - p) * u) / c; f.rect('metal', e - 0.02, e + 0.02, y + 0.12, y + fh, 0.05, L(shade(G, u % 6 ? 1.05 : 0.6))); } for (let u = 0; u < m; u++) if (r() < 0.45) f.box('metal', p + ((q - p) * (u + 0.2)) / m, p + ((q - p) * (u + 0.75)) / m, y + 0.5, y + 1 + r() * 2, -0.02, 0.012, L(shade(G, 0.55 + 0.3 * r()))); });
    }
    f.box('metal', 0, w, Y - 0.9, Y, -0.9, 0.7, L(rgb(92, 94, 94))), f.box('stone', 0, w, H - 4.2, H - 3.3, 0, 0.6, wh), f.rect('metal', 0, w, H - 3.3, H, 0.3, BR), f.box('metal', 0, w, H - 0.16, H, 0, 0.4, STEEL);
    // the foot: clear shops under the dark beam, steel posts, doors at the bend
    const c = Math.max(1, Math.round(w / 5.4)), s = w / c;
    for (let j = 0; j < c; j++) { const u = j * s + 0.35, v = u + s - 0.7; w > 3 ? fitOut(k, f, u, v, 0.05, Y - 0.9, -0.85, [(['beauty', 'clothes', 'music', 'beauty', 'books'] as const)[(i + j) % 5]], 500 + i * 7 + j) : glass(f, 0, w, 0.05, Y - 0.9, -0.85, { nu: 1, nv: 2, col: rgb(62, 72, 74), line: 0.05, use: 2 }); if (w > 3 || i % 3 === 0) f.box('metal', Math.max(0, j * s - 0.3), Math.min(w, j * s + 0.3), 0, Y - 0.9, -0.9, 0.1, L(rgb(168, 172, 172), 0, 1.5)); if (w > 3) k.detail(() => { f.frame({ u0: u, u1: v, y0: 0.05, y1: Y - 0.9 }, -0.85, 0.07, 0.1, L(rgb(70, 72, 74)), { u: [(u + v) / 2], y: [3] }); if (j % 2 === 0) door(k, f, (u + v) / 2 + 0.1, v - 0.2, 0.05, 2.5, -0.82, { leaves: 2 }); for (const e of [u + 1, v - 1]) f.box('lamp', e - 0.1, e + 0.1, Y - 0.95, Y - 0.91, -0.5, -0.3, { col: rgb(255, 240, 214) }, true); if (j % 2) f.box('face', u + 0.2, v - 0.2, 3.9, 4.5, -0.8, -0.72, { col: [rgb(104, 62, 66), rgb(62, 78, 84), rgb(122, 102, 70)][(i + j) % 3], aux: [0.06, 1, 0] }); }); }
    if (w < 6 && street && i % 3 === 1) k.detail(() => f.wash(0, w, H - 3.4, H - 0.3, 0.32, rgb(90, 74, 52)));
    run += w;
  }
  void run, n;
  // the name round the crown at the bend, letter by letter; the small ones over the doors
  const bend = F.filter((f) => f.len < 6 && f.n[0] > 0.05 && f.n[1] < 0.2 && f.a[0] > 4955).sort((a, b) => b.a[1] - a.a[1]), P: V2[] = [...bend.map((f) => f.a), bend[bend.length - 1].b];
  const word = (text: string, cols: number[][], y: number, h: number, wide: number, start: number, d: number) => { let s = start; [...text].forEach((ch, i) => { let u = s, j = 0; while (j < bend.length - 1 && u > bend[j].len) u -= bend[j++].len; const f = bend[j]; if (ch !== ' ') f.letters({ t: ch, f: 'extra' }, u, y, h, { col: rgb(...(cols[i % cols.length] as [number, number, number])), d, t: 0.18, day: 0.14, night: 1.5 }); s += wide; }); };
  word('young', [[176, 62, 58], [206, 132, 62], [186, 170, 70], [92, 142, 96], [84, 128, 168]], H - 2.5, 1.5, 1.38, 0.9, 0.34), word('SQUARE', [[200, 202, 200]], H - 2.35, 1.05, 1.08, 8.3, 0.34);
  void P;
  k.roof('conc', R, H, 1.1, 0.4, BR, L(rgb(120, 122, 118), 2, 2)), roofPlant(k, 4942, -684, H - 1.1, 16, 10, 3.2, 0.28, 62), roofPlant(k, 4950, -667, H - 1.1, 7, 5, 2.6, 0.28, 63);
  // on its roof a picture one sees from the towers: clouds of colour (drawn by rule)
  k.detail(() => { for (let i = 0; i < 9; i++) { const c: V2 = [4952 + (i % 3) * 4.6, -699 + Math.floor(i / 3) * 6], q = 1.6 + (i % 4) * 0.35; k.cap('conc', Array.from({ length: 16 }, (_, j) => { const t = j * 0.3927, e = q * (1 + 0.16 * Math.sin(5 * t + i)); return [c[0] + Math.cos(t) * e, c[1] + Math.sin(t) * e] as V2; }), H - 1.06 + i * 0.004, L([rgb(160, 92, 104), rgb(188, 160, 96), rgb(104, 140, 150), rgb(190, 186, 176)][i % 4])); } });
  // ---- the bridge over the lane to the house of fine brands: a tube of glass on a white belly
  const e0: V2 = [4953, -709.4], e1: V2 = [4957.2, -739.6], g = new Face(k, e0, e1), h = new Face(k, [e1[0] - g.n[0] * 5, e1[1] - g.n[1] * 5], [e0[0] - g.n[0] * 5, e0[1] - g.n[1] * 5]), y = 21.6;
  for (const f of [g, h]) { const w = f.len; f.glass(0, w, y + 1, y + 4.4, 0, { nu: 14, nv: 2, col: rgb(104, 126, 126), line: 0.05, dark: false, use: 2 }), f.box('metal', 0, w, y + 4.4, y + 5, -0.3, 0.3, STEEL), f.rect('metal', 0, w, y, y + 1, 0.1, L(rgb(180, 180, 174), 2.3, 0)); k.detail(() => { for (let i = 0; i < 14; i += 2) f.wire('metal', [[(i * w) / 14, y + 1, 0.06], [((i + 1) * w) / 14, y + 4.4, 0.06], [((i + 2) * w) / 14, y + 1, 0.06]], 0.14, STEEL); }); }
  const X = (u: number, d: number, yy: number): V3 => g.at(u, yy, d); k.quad('metal', X(0, -5.1, y), X(g.len, -5.1, y), X(g.len, 0.1, y), X(0, 0.1, y), L(rgb(176, 176, 170), 2.3, 1.3)), k.quad('metal', X(0, 0.2, y + 5), X(g.len, 0.2, y + 5), X(g.len, -5.2, y + 5), X(0, -5.2, y + 5), L(rgb(126, 130, 130), 2.3, 1.3));
}
