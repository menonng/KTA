// The smaller halls round the hospital: the medical school's long stone wall of little square windows on 성산로 and the round hall of
// green glass beside it, the dental hospital up the lane, the alumni's hall with its gables and dormers.
import { Face, inset, outward, rgb, rng, shade, type Hole, type Kit, type Look, type RGB, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { bollard, door } from '../itaewon/extras';
import { drape, gear, grow, terraceWall } from '../sookdae/parts';
import { CREAM, DARK, foot, gr, L, louvres, PANE, run, SHADE, STEEL } from './hosp';
import { DENT_ON, HALL_ON, landFrom, T0 } from './hospland';
import { archBand, archHead, archWall, type Arch } from './parts';

type Ground = (x: number, z: number) => number;
/** A wall of windows set deep in rows: how far apart, how wide and high, over which floors; panes across. */
export interface Rows { y: number; n: number; fl: number; bay: number; w: number; h: number; top: number; m?: 'stone' | 'conc' | 'metal' | 'brick'; l: Look; nu?: number; col?: RGB; u0?: number; u1?: number; deep?: number; sill?: boolean; use?: number; from?: number; plain?: boolean; skip?: (i: number, j: number) => boolean }
export function windows(k: Kit, G: Ground, f: Face, o: Rows) {
  const a = o.u0 ?? 0, b = o.u1 ?? f.len, nb = Math.max(0, Math.floor((b - a - 0.6) / o.bay)), m = a + (b - a - nb * o.bay) / 2, lo = o.from ?? foot(f, G) - 0.5, h: Hole[] = [], M = o.m ?? 'stone', deep = o.deep ?? 0.28;
  for (let j = 0; j < o.n; j++) for (let i = 0; i < nb; i++) { if (o.skip?.(i, j)) continue; const c = m + (i + 0.5) * o.bay, y = o.y + j * o.fl; if (y > gr(f, c, 0.3, G) + 0.5) h.push({ u0: c - o.w / 2, u1: c + o.w / 2, y0: y, y1: y + o.h }); }
  f.wall(M, a, b, lo, o.top, h, o.l);
  for (const q of h) { f.glass(q.u0, q.u1, q.y0, q.y1, -deep, { nu: o.nu ?? 1, nv: 1, col: o.col ?? PANE, line: o.plain ? 0.011 : 0.045, use: o.use ?? 0 }); k.detail(() => { f.reveal(M, q, deep, L(shade(o.l.col, 0.82))); if (o.plain) return; if (o.sill !== false) f.box(M === 'brick' ? 'stone' : M, q.u0 - 0.08, q.u1 + 0.08, q.y0 - 0.1, q.y0, -0.1, 0.09, L(shade(o.l.col, 1.05))); f.box('metal', q.u0, q.u1, q.y0 + (q.y1 - q.y0) * 0.34, q.y0 + (q.y1 - q.y0) * 0.34 + 0.05, -deep, -deep + 0.06, L(rgb(164, 168, 166))); }); }
}
const pipes = (k: Kit, f: Face, us: number[], y0: number, y1: number, c: RGB = rgb(112, 110, 104)) => k.detail(() => { for (const u of us) f.box('metal', u - 0.06, u + 0.06, y0, y1, 0.02, 0.14, L(c)), f.box('metal', u - 0.14, u + 0.14, y1 - 0.35, y1, 0.02, 0.24, L(c)); });

/** The medical school (the map's #799): seven storeys of pale stone, small windows in even rows, its name near the western end. */
export function medical(k: Kit) {
  const S = L(rgb(172, 169, 160), 1.5, 0.5), H = 28.6, r = outward([[1273.95, -352.4], [1332.3, -405.2], [1317.4, -421.6], [1258.85, -368.9]]), F = k.faces(r), R = rng(4);
  for (const f of F) {
    const long = f.len > 50, front = long && f.n[0] + f.n[1] > 0;
    windows(k, T0, f, { y: 5.2, n: 6, fl: 3.85, bay: long ? 3.9 : 3.6, w: 1.15, h: 1.35, top: H, l: S, deep: 0.34, col: rgb(84, 112, 116) });
    f.box('stone', 0, f.len, H, H + 0.3, -0.45, 0.06, L(rgb(182, 179, 170), 1.5, 0)), f.box('stone', 0, f.len, foot(f, T0) - 0.5, 0.9, 0, 0.12, L(rgb(122, 120, 112), 1.5, 0.5)); pipes(k, f, [0.5, f.len - 0.5], 0.9, H);
    if (front) {
      f.letters('hs_univ', 19, H - 2.3, 1.35, { col: rgb(54, 78, 116), d: 0.06, t: 0.16, day: 0.08, night: 1.2 });
      // the way in: dark glass under a steel roof, lamps
      const a = f.len - 14, g0 = 0.35; f.box('stone', a - 0.6, a + 9.6, g0 - 0.9, 4.6, 0, 0.35, L(rgb(140, 138, 130), 1.2, 0.6)), f.rect('inn', a, a + 9, g0, 4.2, 0.36, { col: rgb(40, 42, 44), aux: [0, 1, 0.4] }); const q = f.part(a, a + 9, 0.4); q.glass(0, 9, g0, 4.2, 0, { nu: 6, nv: 2, col: rgb(62, 78, 84), line: 0.05, use: 3 }), door(k, q, 3.2, 5.8, g0, g0 + 2.5, 0.05, { leaves: 2 }), f.box('metal', a - 1, a + 10, 4.3, 4.6, 0, 2.6, L(STEEL, 1.4, 0), true); for (let i = 1; i < 3; i++) q.box('stone', 2.4, 6.6, g0 - 0.9, g0 - i * 0.15, 0.2, 0.2 + i * 0.35 + 0.5, L(rgb(150, 147, 138), 1.2, 0));
      k.detail(() => { for (const u of [a + 1, a + 8]) { const p = f.at(u, 4.28, 1.6); k.box('lamp', p[0], p[1], p[2], 0.2, 0.02, 0.2, 0, L(rgb(255, 238, 208)), true); } for (let u = 4; u < f.len - 16; u += 1.15) { const p = f.at(u, 0, 1.5), y = T0(p[0], p[2]); k.shrub(p[0], y, p[2], 0.55 + 0.15 * R(), 30 + u * 3); } for (let u = 6; u < f.len - 16; u += 9) f.wash(u, u + 3, 0.9, 7, 0.14, rgb(96, 88, 68)); });
    }
  }
  k.cap('conc', inset(r, 0.4), H - 1, L(rgb(116, 122, 112), 1.5, 1.5)); k.ring('stone', [...inset(r, 0.42)].reverse(), H - 1, H + 0.1, L(rgb(150, 148, 140)));
  const c: V2 = [1296, -387], q = (u: number, d: number): V2 => [c[0] + u * 0.745 + d * 0.667, c[1] - u * 0.667 + d * 0.745]; for (const [u, w, h] of [[-14, 7, 4], [16, 9, 3.4]]) { const s = [q(u - w / 2, -4), q(u + w / 2, -4), q(u + w / 2, 3), q(u - w / 2, 3)]; k.block('stone', s, H - 1, H - 1 + h, S); } gear(k, [-4, 1, 6, 28].map((u) => [...q(u, -2), 3, 2.2] as [number, number, number, number]), H - 1, 0.73);
}
/** The round hall (#740): a drum of green glass with bright rings, a stone back. */
export function roundHall(k: Kit) {
  const A: V2[] = [[1255.8, -364.4], [1254.6, -355.1], [1242.6, -344.6], [1229.85, -337.8], [1224.6, -335.4], [1219.5, -334.4], [1214.35, -335.75], [1210.85, -338.1], [1208.3, -341.9], [1207, -346.35], [1207.55, -351], [1209.15, -354.9], [1239.8, -382.55]], r = outward(A), H = 26.8, fl = 3.75, y0 = -1.1, R = rng(6);
  k.faces(r).forEach((f) => {
    const m = f.xz(f.len / 2), glass = m[1] > -353 || m[0] < 1210, lo = foot(f, T0) - 0.5, S = L(rgb(170, 166, 156), 1.2, 0.6);
    if (glass) { f.rect('stone', 0, f.len, lo, Math.max(lo + 0.4, y0 + 0.5), 0, L(rgb(118, 116, 110), 1.2, 0.5)); for (let j = 0; j < 7; j++) { const y = y0 + 0.5 + j * fl; f.glass(0, f.len, y, y + 1, 0, { nu: Math.max(1, Math.round(f.len / 1.4)), nv: 1, col: rgb(76, 100, 104), line: 0.03, use: 4 }), f.glass(0, f.len, y + 1, y + fl, 0, { nu: Math.max(1, Math.round(f.len / 1.4)), nv: 1, col: rgb(42, 70, 80), line: 0.035, use: 0 }), f.box('metal', -0.02, f.len + 0.02, y - 0.06, y + 0.07, 0, 0.1, L(rgb(150, 166, 164))); } }
    else windows(k, T0, f, { y: y0 + 1.4, n: 6, fl, bay: 3.4, w: 1.9, h: 1.7, top: H - 0.6, l: S, nu: 2 });
    f.box('metal', -0.05, f.len + 0.05, H - 0.75, H + 0.3, -0.5, 0.2, L(rgb(132, 146, 146), 1.6, 0));
  });
  k.cap('conc', inset(r, 0.5), H - 0.7, L(rgb(96, 128, 108), 1.5, 1.5)); const b: V2[] = [[1240, -376], [1251, -363.6], [1243, -356.4], [1232, -369]]; k.block('conc', b, H - 0.7, H + 3.2, L(rgb(168, 166, 158), 1.6, 1.6)); gear(k, [[1230, -350, 3.4, 2.4], [1224, -356, 2.6, 2], [1236, -353, 2.8, 2]], H - 0.7, 0.75);
  k.detail(() => { for (const [x, z] of [[1222, -343], [1226, -341], [1234, -346]]) { k.tube('metal', x, z, 0.05, H, H + 4.6, L(STEEL), 8); for (const y of [2.4, 3.4]) k.box('metal', x, H + y, z, 0.12, 0.8, 0.07, 0.4, L(rgb(206, 208, 206))); } k.ring('metal', inset(r, 1), H + 0.9, H + 0.95, L(STEEL)); for (let i = 0; i < 30; i++) { const w = i / 29, x = 1206 + 26 * w, z = -343 + 12 * Math.sin(w * 3.14) * 0.9 + 3; if (z > -331) continue; k.shrub(x, T0(x, z), z, 0.5 + 0.2 * R(), 80 + i); } });
}
/** The dental hospital (#731): cream walls of paired windows in three lengths, a bay of blue glass between, its name on the raised middle. */
export function dental(k: Kit) {
  const G = landFrom(DENT_ON), W = L(rgb(176, 175, 169), 1.3, 0.65), H = 27.8, fl = 3.85, R = rng(12), p: V2[] = [[1418.8, -595.7], [1437, -613.1], [1450.4, -626.6], [1441.8, -635], [1464.8, -657.8], [1452.9, -669.9], [1434.9, -652.4], [1428, -653.1], [1419, -645.4], [1416.3, -634.2], [1419.5, -625.8], [1406.8, -607.9]];
  const w0: Omit<Rows, 'top'> = { y: 1.2, n: 7, fl, bay: 4.1, w: 2.5, h: 1.75, l: W, nu: 2, m: 'metal', col: rgb(98, 116, 120), deep: 0.2 };
  run(k, [...p, p[0]]).forEach(([f], i) => {
    const top = i < 2 || i > 9 ? H + 1.6 : i === 2 ? H + 1.6 : H - 1.4;
    if (i === 1) { // (the bay of glass, windows to both sides of it)
      const a = 5.4, b = 12.6; windows(k, G, f, { ...w0, top, u1: a, bay: 4 }), windows(k, G, f, { ...w0, top, u0: b, bay: 4.2, w: 2 }); f.rect('metal', a, b, H - 2.4, top, 0, W); for (let j = 0; j < 6; j++) { const y = 0.6 + j * 4.05; f.glass(a, b, y, y + 1.15, 0.5, { nu: 5, nv: 1, col: rgb(104, 134, 144), line: 0.05, use: 4 }), f.glass(a, b, y + 1.15, y + 4.05, 0.5, { nu: 5, nv: 1, col: rgb(54, 90, 112), line: 0.05, use: 0 }); } for (const [u, v] of [[a, a + 0.2], [b - 0.2, b]]) f.box('metal', u, v, 0.2, H - 2.3, 0, 0.6, L(SHADE)); f.box('metal', a, b, H - 2.5, H - 2.3, 0, 0.6, L(SHADE)), f.rect('metal', a, b, foot(f, G) - 0.4, 0.6, 0.4, W);
    } else windows(k, G, f, { ...w0, top });
    f.box('metal', -0.02, f.len + 0.02, top, top + 0.3, -0.4, 0.1, L(CREAM, 2, 0)), pipes(k, f, [0.4], foot(f, G), top);
    if (i === 0) f.letters('hs_univ0', 7.6, H - 0.9, 0.95, { col: rgb(72, 84, 110), d: 0.06, t: 0.12, day: 0.06, night: 1 }), f.letters('hs_dent', 18, H - 1, 1.5, { col: rgb(58, 74, 112), d: 0.06, t: 0.18, day: 0.08, night: 1.3 }), f.rect('stone', 0, f.len, foot(f, G) - 0.5, 0.4, 0.05, L(rgb(118, 116, 110), 1.2, 0.5));
    if (i === 4) for (let j = 0; j < 2; j++) louvres(k, f, 1, f.len - 1, H + 0.2 + j, H + 0.9 + j, -3);
  });
  k.cap('conc', [p[0], p[1], p[2], p[3], [1434.9, -652.4], ...p.slice(7)], H + 0.9, L(rgb(96, 132, 112), 1.5, 1.5)); k.cap('conc', [p[3], p[4], p[5], p[6]], H - 2, L(rgb(96, 132, 112), 1.5, 1.5));
  k.block('metal', [[1422, -618], [1430, -626], [1424, -633], [1419.8, -626]], H + 0.9, H + 4.6, W); gear(k, [[1426, -610, 3.4, 2.4], [1432, -616, 3, 2], [1438, -624, 3.4, 2.2], [1434, -640, 4, 2.6]], H + 0.9, 0.78), gear(k, [[1446, -646, 4, 2.4], [1453, -654, 3.4, 2.2]], H - 2, 0.78);
  // the door at its foot, a green slope before it with maples behind a wall
  { const f = new Face(k, p[0], p[1]); const y = gr(f, 20, 0.5, G) + 0.1; f.box('metal', 16.5, 23.5, y + 3.1, y + 3.5, 0, 2.6, L(STEEL, 1.4, 0), true); const q = f.part(17, 23, 0.1); q.glass(0, 6, y, y + 3.1, 0, { nu: 4, nv: 2, col: rgb(62, 78, 84), line: 0.05, use: 3 }), door(k, q, 2, 4.2, y, y + 2.4, 0.05, { leaves: 2 }); }
  const b: V2[] = [[1421.5, -595.4], [1445, -618], [1450, -613], [1427, -590.6]]; for (let i = 0; i < 4; i++) terraceWall(k, G, b[i], b[(i + 1) % 4], 0.5, 0.35, L(rgb(150, 146, 136), 1.2, 0.4)); drape(k, G, b[0], b[1], b[2], b[3], L(rgb(78, 86, 46)), 0.4, 4, 'conc'); grow(k, G, [0.12, 0.34, 0.56, 0.78, 0.94].map((t, i) => [b[3][0] + (b[2][0] - b[3][0]) * t - 2, b[3][1] + (b[2][1] - b[3][1]) * t - 2, 6 + (i % 3)] as [number, number, number]), 720, 0.34);
  k.detail(() => { for (let i = 0; i < 30; i++) { const t = R(), x = 1424 + 23 * t + R() * 3, z = -593 - 22.4 * t + R() * 3; k.shrub(x, G(x, z) + 0.35, z, 0.4 + R() * 0.3, 740 + i); } });
}
/** The alumni's hall (#798, #797): cream stone under red-brown roofs; a gable at its southern end and a taller one standing forward, each
 * with a tall arch of dark glass; between and beyond them rows of slim windows under stone dormers; shops along the pavement. */
export function alumni(k: Kit) {
  const G = landFrom(HALL_ON), S = L(rgb(178, 172, 160), 1.6, 0.55), pal = L(rgb(188, 183, 172), 1.6, 0), RED = L(rgb(112, 62, 50), 0.34, 0.3, 2), R = rng(17);
  const A: V2 = [1493.6, -575.4], B: V2 = [1530.3, -612], f = new Face(k, A, B), l = f.len, D = -15.4, E0 = 19.4, RI = 25, g0 = 0.3, sh = 4.5, dark = rgb(58, 64, 70);
  const X = { a: 17.6, b: 33.4, d: 1.7, top: 27.4 }; // (the forward gable)
  // shops under it all
  f.rect('stone', 0, l, foot(f, G) - 0.5, g0, 0, L(rgb(118, 114, 106), 1.2, 0.3)), f.rect('stone', 0, l, sh, 5.3, 0, pal); for (let i = 0; i <= 9; i++) { const u = Math.min(l - 0.5, Math.max(0.5, (i * l) / 9)); f.box('stone', u - 0.5, u + 0.5, g0 - 0.6, sh, -0.6, 0.08, S); } fitOut(k, f, 0.5, l - 0.5, g0, sh, -0.5, ['cafe', 'clothes', 'office', 'bakery', 'bank', 'cafe', 'market'], 11);
  f.box('metal', 1, 10.6, 3.5, 4.4, 0, 0.5, L(rgb(64, 66, 62), 1, 0)), f.letters('hs_coffee', 5.8, 3.72, 0.46, { col: rgb(226, 220, 204), d: 0.52, t: 0.05, day: 0.2, night: 1.6 }); f.box('metal', 34.8, 44.4, 3.5, 4.4, 0, 0.5, L(rgb(92, 44, 40), 1, 0)), f.letters('hs_cafe2', 39.6, 3.72, 0.46, { col: rgb(232, 222, 196), d: 0.52, t: 0.05, day: 0.2, night: 1.6 });
  k.detail(() => { for (let i = 0; i < 9; i++) { const u = ((i + 0.5) * l) / 9; door(k, f, u - 0.9, u + 0.9, g0, g0 + 2.5, -0.42, { leaves: 2 }); for (const e of [-2.1, 2.1]) f.box('metal', u + e - 0.04, u + e + 0.04, g0, sh, -0.5, -0.36, L(DARK)); } for (let i = 0; i < 6; i++) { const u = 12 + i * 4.2, n = 8, r: V2[] = Array.from({ length: n + 1 }, (_, j) => [u - 1.6 + (j / n) * 3.2, 3.3 + 0.9 * Math.sin((j / n) * 3.1416)] as V2); if (u > 32) continue; for (let j = 0; j < n; j++) k.quad('conc', f.at(r[j][0], r[j][1] - 0.5, 1.1), f.at(r[j + 1][0], r[j + 1][1] - 0.5, 1.1), f.at(r[j + 1][0], r[j + 1][1], 0.02), f.at(r[j][0], r[j][1], 0.02), L(rgb(66, 38, 34), 0.4, 0)); } });
  // the two lengths between: slim windows two to a bay, a string course, a stone eave with dormers
  for (const [a, b, n, nd] of [[6.5, X.a, 4, 3], [X.b, l, 5, 4]]) {
    windows(k, G, f, { y: 7.2, n: 3, fl: 3.95, bay: (b - a) / n / 1.02, w: 1.9, h: 2.1, top: E0, l: S, nu: 2, u0: a, u1: b, deep: 0.35, col: dark, from: 5.3 }); k.detail(() => { const w = (b - a) / n; for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) f.box('stone', a + (i + 0.5) * w - 0.16, a + (i + 0.5) * w + 0.16, 7.2 + j * 3.95, 9.3 + j * 3.95, -0.35, 0, S); });
    for (const y of [5.3, 10.6, 14.6]) f.box('stone', a, b, y - 0.12, y + 0.14, 0, 0.1, pal); f.box('stone', a, b, E0 - 0.2, E0 + 0.3, -0.3, 0.35, pal);
    for (let i = 0; i < nd; i++) { const c = a + ((i + 0.5) * (b - a)) / nd, q: Arch = { u0: c - 0.5, u1: c + 0.5, y0: E0 + 0.5, y1: E0 + 2.3, spring: E0 + 1.8 }; f.plate('stone', [[c - 1, E0], [c + 1, E0], [c + 1, E0 + 2.1], [c, E0 + 3.3], [c - 1, E0 + 2.1]], -2.6, 0.1, S, S, 'stone'); f.glass(q.u0, q.u1, q.y0, q.spring, 0.12, { nu: 1, nv: 2, col: dark, line: 0.05, use: 0 }), archHead(k, f, q, 0.12, dark), k.detail(() => archBand(f, q, 0.16, 0.18, 'stone', pal)); }
  }
  // the southern gable: a side of its own to 성산로 with one wide window, its glass to the lane
  f.wall('stone', 0, 6.5, 5.3, E0 + 1.6, [{ u0: 2, u1: 4.8, y0: 15, y1: 17.2 }, { u0: 2, u1: 4.8, y0: 11, y1: 13 }, { u0: 2, u1: 4.8, y0: 7, y1: 9 }], S); for (const y of [7, 11, 15]) f.glass(2, 4.8, y, y + 2.1, -0.3, { nu: 2, nv: 1, col: dark, line: 0.05 });
  const s = new Face(k, f.xz(0, D), f.xz(0, 0)), ar: Arch = { u0: 4.9, u1: 10.5, y0: 5.4, y1: 20.6, spring: 17.8 }, bay = (q: Face, m: Arch) => { const n = Math.round((m.spring - m.y0) / 1.24), h = (m.spring - m.y0) / n; for (let j = 0; j < n; j++) q.glass(m.u0, m.u1, m.y0 + j * h, m.y0 + (j + 1) * h, -0.45, { nu: 4, nv: 1, col: j % 3 === 2 ? rgb(38, 42, 48) : rgb(70, 78, 82), line: 0.05, use: j % 3 === 2 ? 4 : 0 }); archHead(k, q, m, -0.45, rgb(74, 82, 86)); k.detail(() => archBand(q, m, 0.4, 0.14, 'stone', pal, m.spring - m.y0)); };
  archWall(k, s, 'stone', 0, s.len, foot(s, G) - 0.5, E0 + 0.6, [{ ...ar, y1: Math.min(ar.y1, E0 + 0.5), spring: 17.2 }], S, 0.5), bay(s, { ...ar, y1: E0 + 0.5, spring: 17.2 }), s.plate('stone', [[0, E0 + 0.6], [s.len, E0 + 0.6], [s.len / 2 + 0.8, RI + 1], [s.len / 2 - 0.8, RI + 1]], -0.6, 0.1, S, S, 'stone');
  // the forward gable
  { const q = f.part(X.a, X.b, X.d), w = q.len, m: Arch = { u0: w / 2 - 3.1, u1: w / 2 + 3.1, y0: 5.4, y1: 23.4, spring: 20.3 }, side = [{ u0: 1.4, u1: 2.3, y0: 7.2, y1: 9.3 }, { u0: 1.4, u1: 2.3, y0: 12, y1: 14 }, { u0: 1.4, u1: 2.3, y0: 17, y1: 19 }]; archWall(k, q, 'stone', 0, w, 5.3, 23.8, [m], S, 0.5), bay(q, m); for (const h of side) for (const z of [0, w - 3.7]) { q.box('stone', h.u0 + z - 0.15, h.u1 + z + 0.15, h.y0 - 0.15, h.y1 + 0.15, 0, 0.05, pal), q.glass(h.u0 + z, h.u1 + z, h.y0, h.y1, 0.06, { nu: 1, nv: 1, col: dark, line: 0.05 }); }
    q.plate('stone', [[2, 23.8], [w - 2, 23.8], [w / 2 + 1.5, X.top], [w / 2 - 1.5, X.top]], -0.6, 0.05, S, S, 'stone'); for (const [a, b] of [[0, 2.4], [w - 2.4, w]]) q.box('stone', a, b, 21.6, 24.1, -0.5, 0.2, pal); k.detail(() => { q.plate('stone', Array.from({ length: 14 }, (_, i) => [w / 2 + 0.7 * Math.cos(i * 0.4488), X.top - 1.8 + 0.7 * Math.sin(i * 0.4488)] as V2), 0.05, 0.12, pal, pal, 'stone'); });
    for (const [a, b] of [[f.xz(X.a, D), f.xz(X.a, X.d)], [f.xz(X.b, X.d), f.xz(X.b, D)]]) new Face(k, a, b).rect('stone', 0, 17, sh, 23.8, 0, S); k.quad('stone', f.at(X.a, 5.3, 0), f.at(X.b, 5.3, 0), f.at(X.b, 5.3, X.d), f.at(X.a, 5.3, X.d), pal); for (const u of [X.a + 0.5, X.b - 0.5]) f.box('stone', u - 0.5, u + 0.5, g0 - 0.6, 5.3, 0, X.d, S);
    const a = f.at(X.a, 23.8, X.d), b = f.at(X.b, 23.8, X.d), c = f.at(X.b, 23.8, D), d = f.at(X.a, 23.8, D), m0 = f.at((X.a + X.b) / 2, X.top, X.d - 0.4), m1 = f.at((X.a + X.b) / 2, X.top, D); k.quad('brick', d, a, m0, m1, RED), k.quad('brick', b, c, m1, m0, RED); }
  // roofs, the back, the plain hall behind with its green deck
  for (const [a, b] of [[0, X.a], [X.b, l]]) { const p = (u: number, y: number, d: number) => f.at(u, y, d), m = D / 2; k.quad('brick', p(a, E0 + 0.3, 0), p(b, E0 + 0.3, 0), p(b, RI, m), p(a, RI, m), RED), k.quad('brick', p(b, E0 + 0.3, D), p(a, E0 + 0.3, D), p(a, RI, m), p(b, RI, m), RED); }
  const bk = new Face(k, f.xz(l, D), f.xz(0, D)), e = new Face(k, f.xz(l, 0), f.xz(l, D)); windows(k, G, bk, { y: 7.2, n: 3, fl: 3.95, bay: 4.2, w: 1.9, h: 1.9, top: E0 + 0.3, l: S, nu: 2, col: dark }), windows(k, G, e, { y: 7.2, n: 3, fl: 3.95, bay: 4.6, w: 1.8, h: 1.9, top: E0 + 0.3, l: S, nu: 2, col: dark }), e.plate('stone', [[0, E0 + 0.3], [e.len, E0 + 0.3], [e.len / 2, RI]], -0.4, 0, S, S, 'stone');
  f.letters('hs_hall', 12, E0 - 1.6, 1.15, { col: rgb(58, 74, 118), d: 0.06, t: 0.14, day: 0.08, night: 1.3 }), f.letters('hs_the', l - 5.5, E0 - 1.45, 0.95, { col: rgb(70, 74, 82), d: 0.06, t: 0.1, day: 0.06, night: 1 });
  { const r = outward([[1478.6, -607.6], [1467.2, -619.2], [1486.75, -638.55], [1498, -626.95]]); for (const q of k.faces(r)) windows(k, G, q, { y: 8.6, n: 4, fl: 3.9, bay: 4, w: 2, h: 1.7, top: 25.6, l: S, nu: 2, col: dark }), q.box('stone', 0, q.len, 25.6, 26, -0.4, 0.15, pal); k.cap('conc', inset(r, 0.4), 25, L(rgb(70, 142, 92), 0.4, 0)); gear(k, [[1481, -622, 3, 2.2], [1486, -628, 2.6, 2]], 25, 0.78); }
  pipes(k, f, [6.6, X.a - 0.5, X.b + 0.5, l - 0.4], 5.3, E0, rgb(70, 62, 56)); k.detail(() => { for (const u of [3.2, 11, 25.5, 38, 47]) { const y = 6.2; f.box('metal', u - 0.09, u + 0.09, y, y + 0.4, 0.05, 0.3, L(DARK)), f.box('lamp', u - 0.06, u + 0.06, y - 0.02, y, 0.1, 0.26, L(rgb(255, 226, 176)), true), f.wash(u - 1, u + 1, y, 4.6, 0.14, rgb(130, 106, 70)); } for (let i = 0; i < 9; i++) { const p = f.xz(3 + i * 5.4, 2.3); bollard(k, p[0], G(...p), p[1], { h: 0.8, col: rgb(96, 92, 86) }); } for (let i = 0; i < 5; i++) { const p = f.xz(6 + i * 10, 1); k.box('stone', p[0], G(...p) - 0.2, p[1], 0.7, 0.7, 0.35, 0.78, L(rgb(132, 128, 120), 0.7, 0)), k.shrub(p[0], G(...p) + 0.45, p[1], 0.5 + 0.1 * R(), 800 + i); } });
}
