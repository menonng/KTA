// 상암: the music-and-drama company's tower: pale dotted panels, a great window of glass framed by one red line, a second
// window that wraps its corner in steps, a low black-fronted annex.
import { type Kit, rgb, rng, type V2, type V3 } from '../../kit';
import { bed, DARK, edge, face, L, lobby, shops, skin, type Skin, STEEL, top } from './parts';
import { bench, planter } from '../itaewon/extras';
import { landFrom } from './land';
import { ON } from './pavements';

const A: V2 = [-2994.96, -2301.42], B: V2 = [-3030.83, -2328.19], C: V2 = [-3017.99, -2345.52], C1: V2 = [-2999.36, -2332.01], C2: V2 = [-2984.61, -2350.33], C3: V2 = [-2993.29, -2365.3], D1: V2 = [-2970.49, -2378.49], D: V2 = [-2954.76, -2351.39];
const LOW: V2[] = [[-2993.29, -2365.3], [-3001.44, -2379.35], [-2975.53, -2394.35], [-2949.12, -2348.85], [-2990.15, -2297.84], [-2994.96, -2301.42], [-2954.76, -2351.39], [-2970.49, -2378.49]];
export function screen(k: Kit) {
  const H = 79.5, RED = L(rgb(122, 42, 36), 0, 3), pan = L(rgb(156, 160, 163), 0.6, 3), glass: Skin = { fh: 4.15, band: 0.95, pane: 1.5, col: rgb(84, 118, 126), bandCol: rgb(112, 138, 140), mix: 0.2, line: 0.04 }, rnd = rng(12), land = landFrom(ON.screen);
  // u from B (west) to A on the street side; from A north on the long side
  const F = face(k, B, A), E = face(k, A, D), W = face(k, C, B), X0 = 26.8, X1 = 35.8;
  // ---- street side: panels, the big window from 30 m up, the red line under it and up its side
  skin(F, 0.5, X0 - 0.5, 30.3, H - 2.2, -0.15, glass, 1);
  F.rect('metal', 0, X0, 0, 29.5, 0, pan), F.rect('metal', X0 + 0.6, X1, 29.5, H, 0, pan), F.rect('metal', X0, F.len, 0, 29.5, 0, pan), F.rect('metal', 0, X0, H - 2.2, H - 1.6, -0.15, L(rgb(140, 146, 146)));
  F.box('metal', 0, X0 + 0.6, 29.5, 30.3, -0.2, 0.32, RED), F.box('metal', X0 - 0.5, X0 + 0.6, 30.3, H + 0.3, -0.2, 0.32, RED);
  // ---- the corner window: narrow at the head, a step wider below 65 m, round on to the long side
  const X2 = 39.4;
  F.rect('metal', X1, X2, 65, H, 0, pan), F.rect('metal', X2, F.len, 76.2, H, 0, pan), F.rect('metal', X1, F.len, 29.5, 34.2, 0, pan);
  skin(F, X2, F.len, 65, 76.2, -0.12, glass, 2), skin(F, X1, F.len, 34.2, 65, -0.12, glass, 3);
  skin(E, 0, 43, 34.2, 65, -0.12, glass, 4), skin(E, 0, 47, 65, 76.2, -0.12, glass, 5), E.rect('metal', 43, E.len, 26, 65, 0, pan), E.rect('metal', 47, E.len, 65, 76.2, 0, pan), E.rect('metal', 0, E.len, 76.2, H, 0, pan), E.rect('metal', 0, 43, 26, 34.2, 0, pan);
  for (const [f, u0, u1, y] of [[F, X1, F.len, 34.2], [F, X2, F.len, 76.2], [E, 0, 43, 34.2], [E, 0, 47, 76.2], [F, X1, X2, 65], [E, 43, 47, 65]] as const) k.quad('metal', f.at(u0, y, -0.15), f.at(u1, y, -0.15), f.at(u1, y, 0.01), f.at(u0, y, 0.01), pan);
  // ---- the other sides
  skin(W, 0.5, W.len - 0.5, 30.3, H - 2.2, -0.1, glass, 6), W.rect('metal', 0, W.len, 0, 30.3, 0, pan), W.rect('metal', 0, W.len, H - 2.2, H - 1.6, 0, pan);
  for (const [a, b] of [[C1, C], [C2, C1], [C3, C2], [D1, C3], [D, D1]] as [V2, V2][]) { const f = face(k, a, b); f.rect('metal', 0, f.len, 26, H, 0, pan), f.rect('metal', 0, f.len, 0, 26, 0, pan); if (f.len > 15) for (let y = 30; y < H - 6; y += 4.15) f.glass(4, f.len - 4, y, y + 2, 0.03, { nu: Math.round((f.len - 8) / 1.5), nv: 1, col: rgb(72, 100, 110), line: 0.05 }); }
  // ---- odd windows low on the street side, bays of them on the glass at night the same as by day
  for (const [f, u0, u1, y0, y1] of [[F, 6.2, 9.8, 21.7, 23.9], [F, 28.5, 31, 15, 25.6], [F, 28.5, 31, 4, 10.6], [F, 35.5, 38.4, 15.2, 17.2], [E, 48.5, 51.5, 69, 74], [E, 49, 50.6, 54, 61], [E, 55, 57.6, 38, 40.2]] as const) { const h = { u0, u1, y0, y1 }; f.box('metal', u0 - 0.1, u1 + 0.1, y0 - 0.1, y1 + 0.1, 0.005, 0.03, L(DARK)), f.glass(u0, u1, y0, y1, 0.05, { nu: Math.max(1, Math.round((u1 - u0) / 1.3)), nv: Math.max(1, Math.round((y1 - y0) / 2)), col: rgb(56, 76, 86), line: 0.05 }), k.detail(() => f.frame(h, 0.03, 0.1, 0.14, L(rgb(132, 134, 134)))); }
  // rows of pinholes in the panels (they read as pale dots from the street)
  k.detail(() => { for (let i = 0; i < 620; i++) { const e = i % 3 === 0, f = e ? E : F, u = Math.floor(rnd() * (e ? 40 : 29)) * 1.2 * (e ? 1.25 : 1) + 0.6, y = Math.floor(rnd() * 19) * 1.5 + 0.8 + (e ? 26 : 0); if (u > f.len - 1 || (e && y > 33 && u < 44) || (!e && y > 28)) continue; f.box('metal', u - 0.14, u + 0.14, y - 0.34, y + 0.34, 0, 0.03, L(rgb(148, 150, 149), 0.07, 0.07)); } });
  // ---- the annex: panels, a red seam up its street corner, a black glass front, the way in under a canopy
  LOW.forEach((_, i) => {
    if (i > 4) return;
    const f = edge(k, LOW, i), h = 26;
    if (i === 3) { // to the gallery's side: u from the street corner north
      f.rect('metal', 0, f.len, 12, h, 0, pan), f.rect('metal', 30, f.len, 0, 12, 0, pan), f.rect('metal', 0, 3, 0, 12, 0, pan);
      f.box('metal', 3, 30, 5.6, 21, 0, 0.5, L(rgb(36, 38, 42), 3, 5)), f.glass(4, 29, 6.6, 20, 0.52, { nu: 14, nv: 5, col: rgb(30, 36, 44), line: 0.04, use: 2 }), lobby(k, f, 3, 30, 0.05, 5.6, -0.4, 7, { wall: rgb(150, 136, 122) }), f.rect('stone', 3, 30, -1.5, 0.05, -0.38, L(rgb(120, 120, 116), 1.2, 0));
      f.box('metal', 9, 24, 5, 5.5, 0, 4.2, L(rgb(168, 172, 173), 1.5, 1.5), true); for (const u of [9.6, 23.4]) { const p = f.xz(u, 3.8); k.tube('metal', p[0], p[1], 0.14, -0.3, 5, L(STEEL), 10); }
      f.letters('sangam_ent', 16.5, 5.62, 0.9, { col: rgb(206, 204, 198), side: rgb(120, 46, 40), d: 4, t: 0.12, night: 1.2 });
      f.pic('sangam_poster', 32.5, 40, 3, 13.5, 0.06, 0.25, 2, 'sign'), f.box('metal', 32.3, 40.2, 2.8, 13.7, 0, 0.05, L(DARK));
      k.detail(() => { for (let u = 6; u < 29; u += 3) f.box('lamp', u, u + 0.3, 4.96, 4.99, 2, 2.3, { col: rgb(255, 238, 206) }, true); });
    } else { f.rect('metal', 0, f.len, 0, h, 0, pan); if (i === 1 || i === 2) { const q = Math.min(f.len - 2, 26); shops(k, f, 2, q, 5, ['beauty', 'cafe', 'market', 'cafe'], 90 + i, { d: 0.02, door: 8 }), f.box('metal', 1.6, q + 0.4, 5, 5.5, 0, 1, L(rgb(120, 124, 125), 2, 0), true), k.detail(() => f.letters('sangam_beauty', q / 2, 5.55, 0.62, { col: rgb(150, 186, 120), d: 0.4, t: 0.1, night: 1.2 })); } }
    f.rect('stone', 0, f.len, -1.5, 0, 0.02, L(rgb(118, 118, 114), 1.2, 0));
  });
  F.box('metal', F.len - 2.7, F.len - 1.9, 0, 26, 0, 0.35, RED), k.cap('metal', LOW, 26, L(rgb(118, 120, 118), 1.5, 1.5));
  F.rect('stone', 0, F.len, -1.5, 0, 0.02, L(rgb(118, 118, 114), 1.2, 0)), W.rect('stone', 0, W.len, -1.5, 0, 0.02, L(rgb(118, 118, 114), 1.2, 0));
  top(k, [A, B, C, C1, C2, C3, D1, D], H, 31, { plant: 12, drop: 2.5, col: rgb(162, 163, 160) });
  { const p: V3 = [-2978, H - 2.5, -2350]; k.box('metal', p[0], p[1], p[2], 8, 4, 6, 0.9, L(rgb(154, 157, 156), 0.24, 0)); for (let i = 0; i < 9; i++) k.box('metal', -3002 + i * 2.1, H + 0.4, -2318 - i * 1.4, 0.16, 0.5, 8, 0.64, L(rgb(178, 180, 178)), true); }
  F.letters('sangam_ent', (X0 + X2) / 2 + 2.5, H - 3, 1.5, { col: rgb(176, 92, 60), side: rgb(100, 60, 50), d: 0.08, t: 0.18, day: 0.06, night: 1.2 });
  // ---- the garden before the street side: rows of maples and low hedges, seats
  k.detail(() => {
    const q = (u: number, d: number) => F.xz(u, d);
    bed(k, [q(2, 3), q(F.len - 4, 3), q(F.len - 4, 12), q(2, 12)], land, 0.6, 0.4, 8);
    for (let i = 0; i < 4; i++) bench(k, F, 5 + i * 10, 7 + i * 10, 13.6, land(-3005, -2297)), planter(k, E, 4 + i * 14, 9 + i * 14, 9, 10.2, land(-2960, -2320), 0.5, L(rgb(142, 140, 134), 1.2, 0), 400 + i * 15);
    for (const u of [4, 14, 32, 42]) F.wash(u, u + 3, 0.2, 12, 0.03, rgb(110, 98, 80));
  });
}
