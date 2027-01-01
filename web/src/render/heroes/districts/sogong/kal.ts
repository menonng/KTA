// The air company's offices between 소공로 and 남대문로: the tower of 1970 in its later skin (21 storeys: blue-green glass behind level louvres of steel, a blank
// end of pale metal to the north, blue lamps at its corners after dark), the lower one of 1976 of the same glass, the car park of twelve decks between.
// Photographs of 2025 from both streets, an evening 360° picture from across the crossing (docs/districts/sogong.md).
import { rgb, rng, shade, type Face, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { groundFrom } from './ground';
import { KAL_ON, KAL2_ON, PARK_ON } from './pavements';
import { backs, bollard, camera, door, glass, planter, roofPlant, roofTop } from './street';
import { L } from './timber';

const TEAL = rgb(50, 74, 86), BAR = L(rgb(168, 174, 176)), DK = L(rgb(70, 72, 74), 1.3, 1.1), PALE = L(rgb(176, 180, 182), 1.5, 0.62), TILE = L(rgb(178, 176, 168), 0.6, 0.6);

/** Storeys of glass with level louvres standing before them, upright double lines every so often. */
function louvres(f: Face, u0: number, u1: number, y0: number, n: number, fh: number, seed: number, o: { per?: number; lines?: number; out?: number } = {}) {
  const k = f.k, r = rng(seed), m = Math.max(1, Math.round((u1 - u0) / 1.5)), per = o.per ?? 3, out = o.out ?? 0.42;
  for (let j = 0; j < n; j++) { const y = y0 + j * fh; glass(f, u0, u1, y, y + fh, 0, { nu: m, nv: 2, col: shade(TEAL, 0.72 + 0.5 * r()), line: 0.03, use: 0 }); for (let q = 0; q < per; q++) { const t = y + (q * fh) / per; f.rect('metal', u0, u1, t, t + 0.12, out, BAR), k.quad('metal', f.at(u0, t + 0.12, out), f.at(u1, t + 0.12, out), f.at(u1, t + 0.12, 0), f.at(u0, t + 0.12, 0), BAR), k.quad('metal', f.at(u0, t, 0), f.at(u1, t, 0), f.at(u1, t, out), f.at(u0, t, out), L(rgb(110, 116, 118))); } }
  const l = o.lines ?? Math.max(1, Math.round((u1 - u0) / 12));
  for (let i = 1; i < l; i++) for (const e of [-0.25, 0.25]) { const u = u0 + ((u1 - u0) * i) / l + e; f.box('metal', u - 0.06, u + 0.06, y0, y0 + n * fh, 0, out + 0.1, L(rgb(190, 194, 194))); }
  k.detail(() => { for (let i = 0; i <= m; i += 2) { const u = u0 + ((u1 - u0) * i) / m; f.box('metal', u - 0.03, u + 0.03, y0, y0 + n * fh, 0, out - 0.06, L(rgb(120, 126, 128))); } });
}
/** A hall behind dark piers: clear glass, steps, a low wall of pale stone. */
function hall(k: Kit, f: Face, lo: number, h: number, seed: number, doorAt: number) {
  const w = f.len, n = Math.max(2, Math.round(w / 6.4)), s = w / n;
  f.rect('stone', 0, w, lo, 0.05, 0.05, TILE), f.box('metal', 0, w, h - 0.7, h, -1.2, 0.3, DK), k.quad('conc', f.at(0, h - 0.7, -1.2), f.at(w, h - 0.7, -1.2), f.at(w, h - 0.7, 0), f.at(0, h - 0.7, 0), L(rgb(64, 64, 64), 1.2, 1.2));
  for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * s - 0.55), Math.min(w, i * s + 0.55), 0, h - 0.7, -1.2, 0.12, L(rgb(122, 118, 108), 0, 1.8));
  for (let i = 0; i < n; i++) {
    const a = i * s + 0.55, b = (i + 1) * s - 0.55, d = i === Math.floor(n * doorAt); d || i % 2 === 0 ? fitOut(k, f, a, b, 0.05, h - 0.7, -1.1, ['lobby'], seed + i) : glass(f, a, b, 0.05, h - 0.7, -1.1, { nu: 3, nv: 2, col: rgb(54, 62, 62), line: 0.05, use: 2 });
    k.detail(() => { f.frame({ u0: a, u1: b, y0: 0.05, y1: h - 0.7 }, -1.1, 0.07, 0.1, L(rgb(60, 62, 64)), { u: [(a + b) / 2], y: [3] }); f.box('lamp', a + 0.8, b - 0.8, h - 0.75, h - 0.71, -0.7, -0.6, { col: rgb(240, 240, 232) }, true); if (!d) f.box('stone', a, b, 0, 1, -0.95, -0.2, TILE, true); });
    if (d) door(k, f, (a + b) / 2 - 2.1, (a + b) / 2 - 0.1, 0.05, 2.7, -1.06, { leaves: 2, col: rgb(150, 154, 156) }), door(k, f, (a + b) / 2 + 0.1, (a + b) / 2 + 2.1, 0.05, 2.7, -1.06, { leaves: 2, col: rgb(150, 154, 156) });
  }
}

export function kal(k: Kit) {
  const T = groundFrom(KAL_ON), R: V2[] = [[4945.4, -612.1], [4904.6, -626.1], [4917.2, -661.4], [4943.6, -651.7], [4945.2, -657], [4960.2, -654.3]], TOP = 83, Y = 7.6, FH = 3.5, N = 20, t = Y + N * FH;
  for (const f of k.faces(R)) {
    const w = f.len, east = f.n[0] > 0.8 && w > 30, north = f.n[1] < -0.8, lo = Math.min(T(...f.a), T(...f.b)) - 0.8, blank = north && f.a[0] > 4940;
    if (blank || w < 7) { f.rect('stone', 0, w, lo, TOP, 0, PALE), blank && k.detail(() => f.box('metal', w / 2 - 0.05, w / 2 + 0.05, 0, TOP, 0, 0.06, L(rgb(120, 124, 126)))); continue; }
    east ? hall(k, f, lo, Y, 190, 0.5) : (f.rect('stone', 0, w, 3.4, Y, 0, TILE), glass(f, 0.5, w - 0.5, 5, 6.3, 0.03, { nu: Math.round(w / 1.5), nv: 1, col: rgb(54, 64, 68), line: 0.05, use: 0 }), f.rect('stone', 0, w, lo, 0.05, 0.02, TILE), backs(f, 0, w, 0.05, 3.4, Math.round(w / 5.5), 1, TILE));
    const e = east || north || f.n[0] < -0.8 ? 1.6 : 0.6;
    louvres(f, e, w - e, Y, N, FH, 19 + Math.round(w), { lines: east ? 4 : undefined });
    for (const [a, b] of [[0, e], [w - e, w]]) { f.rect('metal', a, b, Y, t, 0.3, L(rgb(52, 60, 66), 0, FH)); if (e > 1) for (let j = 1; j < 15; j++) f.box('face', a + 0.15, b - 0.15, Y + j * FH * 1.33, Y + j * FH * 1.33 + 0.34, 0.3, 0.5, { col: rgb(74, 92, 168), aux: [0.02, 1.5, 0] }); }
    f.glass(0, w, t, TOP, 0.25, { nu: Math.round(w / 1.5), nv: 2, col: rgb(30, 40, 48), line: 0.03, use: 0 }), f.box('metal', 0, w, TOP - 0.25, TOP, -0.2, 0.35, L(rgb(54, 64, 70)));
    if (east) f.plate('metal', Array.from({ length: 20 }, (_, i) => [w * 0.24 + Math.cos(i * 0.314) * 1.25, TOP - 3 + Math.sin(i * 0.314) * 1.25] as V2), 0.3, 0.55, L(rgb(70, 104, 140))), f.letters('sogong_sky', w * 0.24 + 2, TOP - 3.9, 1.9, { col: rgb(206, 210, 212), d: 0.34, t: 0.22, day: 0.12, night: 1.6, align: 'left' });
  }
  k.roof('conc', R, TOP, 1.2, 0.4, L(rgb(70, 76, 80)), L(rgb(78, 112, 88), 2, 2)), roofTop(k, R, TOP, TOP - 1.2, 19, { rail: true }), roofPlant(k, 4932, -640, TOP - 1.2, 16, 12, 5, 0.35, 20), k.box('conc', 4919, TOP - 1.2, -634, 6, 3, 6, 0.35, L(rgb(160, 160, 154), 2.4, 1.2)), k.box('conc', 4919, TOP + 1.8, -634, 5.6, 0.4, 5.6, 0.35, L(rgb(78, 116, 88), 3, 3), true), k.tube('metal', 4934, -622, 0.12, TOP, TOP + 10, BAR, 6);
  const g = k.faces(R).find((f) => f.n[0] > 0.8 && f.len > 30)!; // a strip of hedge in its green mesh, pines, staffs
  for (const [a, b, i] of [[3, 15, 1], [39.5, 44, 2]]) { const y = T(...g.xz((a + b) / 2, 6)); planter(k, g, a, b, 5.6, 6.9, y - 0.2, 0.3, TILE, 1900 + i * 50, { r: 0.5 }); for (const u of [a + 1.8, b - 1.8]) { const p = g.xz(u, 6.2); k.pine(p[0], y, p[1], 9 + i, i * 5 + Math.round(u)); } }
  for (let i = 0; i < 2; i++) { const p = g.xz(20 + i * 2, 4.6); k.tube('metal', p[0], p[1], 0.07, T(...p), 11, BAR, 6); k.detail(() => k.box('face', p[0] + 0.9, 9.3, p[1], 0.85, 1.2, 0.02, 0.3, { col: [rgb(200, 202, 204), rgb(70, 104, 140)][i], aux: [0.02, 0.1, 0] })); }
}

/** 소공로 88: seventeen storeys, its glass paler, at its foot a wall of white tiles with one long window. */
export function kalwest(k: Kit) {
  const T = groundFrom(KAL2_ON), R: V2[] = [[4898.9, -618.7], [4873.1, -625.9], [4889.8, -681.4], [4903.1, -677.6], [4900.8, -671.2], [4913.9, -666.9]], TOP = 56.7, Y = 7, FH = 3.05, N = 15, t = Y + N * FH;
  for (const f of k.faces(R)) {
    const w = f.len, west = f.n[0] < -0.8, lo = Math.min(T(...f.a), T(...f.b)) - 0.8;
    if (w < 8) { f.rect('stone', 0, w, lo, TOP, 0, PALE); continue; }
    if (west) hall(k, f, lo, Y - 2, 210, 0.35), f.rect('stone', 0, w, Y - 2, Y, 0.1, TILE), glass(f, 1, w - 1, Y - 1.6, Y - 0.5, 0.13, { nu: Math.round(w / 1.5), nv: 1, col: rgb(54, 64, 68), line: 0.05, use: 0 }); else f.rect('stone', 0, w, 3.4, Y, 0, TILE), f.rect('stone', 0, w, lo, 0.05, 0.02, TILE), backs(f, 0, w, 0.05, 3.4, Math.round(w / 5.5), 1, TILE);
    louvres(f, 0.5, w - 0.5, Y, N, FH, 88 + Math.round(w), { per: 2, lines: west ? 5 : 3 });
    for (const [a, b] of [[0, 0.5], [w - 0.5, w]]) f.box('metal', a, b, Y, t, 0, 0.5, BAR);
    f.box('metal', 0, w, t, TOP, -0.2, 0.4, L(rgb(120, 128, 132), 1.5, 2));
  }
  k.roof('conc', R, TOP, 1.1, 0.4, PALE), roofTop(k, R, TOP, TOP - 1.1, 88, { rail: true }), roofPlant(k, 4890, -640, TOP - 1.1, 12, 10, 4, 0.28, 89), roofPlant(k, 4897, -664, TOP - 1.1, 8, 10, 3, 0.28, 90);
  const g = k.faces(R).find((f) => f.n[0] < -0.8)!; for (let i = 0; i < 9; i++) { const p = g.xz(3 + i * 6.4, 3.4); i % 3 ? bollard(k, p[0], T(...p), p[1]) : (planter(k, g, 2 + i * 6.4, 5 + i * 6.4, 2.8, 4, T(...p) - 0.1, 0.5, TILE, 2500 + i, { r: 0.45 })); }
}

/** The car park: a white cage of twelve decks, rails of steel across every opening, a stair tower of blank panels. */
export function carpark(k: Kit) {
  const T = groundFrom(PARK_ON), R: V2[] = [[4911.5, -595.1], [4895.2, -600.9], [4903.8, -625], [4919.8, -619.3]], TOP = 36.9, Y = 4.6, FH = 2.9, N = 11, W = L(rgb(188, 190, 188), 1.2, 1.45), C = L(rgb(120, 120, 116), 2, 0);
  for (const f of k.faces(R)) {
    const w = f.len, lo = Math.min(T(...f.a), T(...f.b)) - 0.8, n = Math.max(2, Math.round(w / 3.3)), bl = w > 20 ? 2 : 1, s = w / n;
    f.rect('stone', 0, w, lo, 0.05, 0.02, L(rgb(150, 142, 118), 1.2, 0.8)), f.rect('stone', 0, w, 3.2, Y, 0, L(rgb(172, 160, 128), 1.2, 0.7)), backs(f, 0, w, 0.05, 3.2, n, 0.7, L(rgb(172, 160, 128), 1.2, 0.7));
    for (let j = 0; j < N; j++) { const y = Y + j * FH; f.box('stone', bl * s, w, y, y + 0.95, -0.3, 0, W), f.box('stone', bl * s, w, y + 2.65, y + FH, -0.3, 0, W), f.rect('conc', bl * s, w, y + 0.95, y + 2.65, -2.4, L(rgb(34, 35, 36))), k.quad('conc', f.at(bl * s, y + 2.65, -2.4), f.at(w, y + 2.65, -2.4), f.at(w, y + 2.65, 0), f.at(bl * s, y + 2.65, 0), C), k.quad('conc', f.at(bl * s, y + 0.95, 0), f.at(w, y + 0.95, 0), f.at(w, y + 0.95, -2.4), f.at(bl * s, y + 0.95, -2.4), C); k.detail(() => { for (const e of [1.2, 1.45]) f.box('metal', bl * s, w, y + e, y + e + 0.06, -0.15, -0.09, L(rgb(140, 120, 104)), true); for (let i = bl; i < n; i++) if ((i * 7 + j * 3) % 4) f.box('metal', i * s + 0.5, i * s + 2.2, y + 0.95, y + 1.7, -1.8, -1.2, L([rgb(150, 152, 154), rgb(60, 62, 66), rgb(120, 54, 48), rgb(178, 178, 174)][(i + j * 5) % 4])), f.box('lamp', i * s + 1.2, i * s + 1.9, y + 2.55, y + 2.62, -1.6, -1.5, { col: rgb(220, 232, 226) }, true); }); }
    for (let i = bl; i <= n; i++) f.box('stone', Math.max(0, i * s - 0.35), Math.min(w, i * s + 0.35), Y, TOP - 0.4, -0.5, 0.05, W);
    f.rect('stone', 0, bl * s, Y, TOP, 0.05, L(rgb(178, 184, 186), 1.65, 1.45)), f.box('stone', 0, w, TOP - 0.5, TOP + 0.6, -0.3, 0.08, W), camera(k, f, 1.2, 4);
  }
  k.roof('conc', R, TOP + 0.6, 1, 0.3, W), roofPlant(k, 4907, -610, TOP - 0.4, 6, 8, 3, 0.35, 18);
}
