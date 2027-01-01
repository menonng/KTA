// The foreign ministry's own ground and what faces it over 사직로8길 and 세종로공원 (docs/districts/gwanghwamun.md 8): the house for petitions with
// its green columns and the great screen, the covered bridge to the government's main building, the gate with its guards, walls and railings,
// the park's edge, the substation's wall; over the street the main building's white wall and gate. Plans from OpenStreetMap and a satellite
// picture; the rest from a drive along 사직로8길 (July 2018) and from panoramas taken on the square (December 2023).
import { guest } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { bench as seat, tree } from '../itaewon/extras';
import { rail } from '../itaewon/parts';
import { camera, drain } from '../ydp/fittings';
import { back, BLACK, DARK, facing, flat, G, L, notice, roofPlant, STEEL } from './lib';
import { landFrom } from './ground';
import { ANNEX_ON, BRIDGE_ON, COURT_ON, WALL_ON } from './pavements';

type Land = (x: number, z: number) => number;
const GRAN = L(rgb(166, 161, 152), 1.3, 0.62), GREY = L(rgb(138, 137, 132), 1.3, 0.6), CAPS = L(rgb(150, 147, 140), 1.3, 0), INOX = L(rgb(172, 176, 178)), IRON = L(rgb(44, 47, 50)), GREEN = L(rgb(74, 128, 112)), HAIR = rgb(26, 23, 22), BLUE = rgb(40, 50, 74), YEL = rgb(184, 134, 52);

/** The state's round mark on a rail: white, half red, half blue. */
function mark(f: Face, u: number, y: number, d: number, r = 0.17) {
  const arc = (a: number, b: number, q: number, n = 8): V2[] => Array.from({ length: n + 1 }, (_, i) => [u + Math.cos(a + ((b - a) * i) / n) * q, y + Math.sin(a + ((b - a) * i) / n) * q]);
  f.plate('metal', arc(0, 6.283, r, 16).slice(0, 16), d, d + 0.03, L(rgb(206, 208, 206)));
  f.plate('metal', arc(0.35, 3.49, r * 0.66), d + 0.031, d + 0.034, L(rgb(150, 54, 50))), f.plate('metal', arc(3.49, 6.63, r * 0.66), d + 0.031, d + 0.034, L(rgb(38, 62, 110)));
}
/** A low wall of granite (h high, 0 a kerb) with a black lattice between round steel posts along a to b, on the land; `slats`: a pale louvre at its foot. */
function railing(k: Kit, T: Land, a: V2, b: V2, h: number, o: { slats?: boolean; gap?: [number, number][]; every?: number; lattice?: number } = {}) {
  const f = new Face(k, a, b), n = Math.max(1, Math.round(f.len / 2.45)), p = f.len / n, H = o.lattice ?? 1.75;
  for (let i = 0; i < n; i++) {
    const u0 = i * p, u1 = u0 + p, m = (u0 + u1) / 2;
    if (o.gap?.some(([q, r]) => m > q && m < r)) continue;
    const c = f.xz(m), y = T(c[0], c[1]), g = f.part(u0, u1), y1 = y + h, top = y1 + H;
    g.box('stone', 0, p, y - 0.25, y1, -0.14, 0.14, GRAN, true), h > 0.5 && g.box('stone', 0, p, y1 - 0.1, y1 + 0.02, -0.19, 0.19, CAPS, true);
    const q = g.xz(0), e = g.xz(p);
    k.tube('metal', q[0], q[1], 0.065, y1, top + 0.12, INOX, 8);
    if (i === n - 1) k.tube('metal', e[0], e[1], 0.065, y1, top + 0.12, INOX, 8);
    k.detail(() => {
      for (const d of [-0.012, 0.012]) for (let j = 0; j <= 9; j++) { const v = y1 + 0.1 + (j * (H - 0.2)) / 9; if (d > 0) { const P = [g.at(0.07, v, d), g.at(p - 0.07, v, d), g.at(p - 0.07, v + 0.028, d), g.at(0.07, v + 0.028, d)]; k.quad('metal', P[0], P[1], P[2], P[3], IRON); } else { const P = [g.at(p - 0.07, v, d), g.at(0.07, v, d), g.at(0.07, v + 0.028, d), g.at(p - 0.07, v + 0.028, d)]; k.quad('metal', P[0], P[1], P[2], P[3], IRON); } }
      for (let j = 1; j < 14; j++) { const u = 0.07 + (j * (p - 0.14)) / 14; for (const s of [1, -1]) { const P = [g.at(u - 0.011, y1 + 0.05, s * 0.014), g.at(u + 0.011, y1 + 0.05, s * 0.014), g.at(u + 0.011, top, s * 0.014), g.at(u - 0.011, top, s * 0.014)]; if (s < 0) P.reverse(); k.quad('metal', P[0], P[1], P[2], P[3], IRON); } }
      if (o.slats) { g.box('metal', 0.1, p - 0.1, y1 + 0.02, y1 + 0.98, 0.02, 0.05, L(rgb(156, 158, 156), 0, 0), true); for (let j = 0; j < 9; j++) g.box('metal', 0.14, p - 0.14, y1 + 0.07 + j * 0.1, y1 + 0.13 + j * 0.1, 0.05, 0.085, L(rgb(184, 186, 184))); }
      if (i % (o.every ?? 2) === 0) mark(g, p / 2, y1 + (o.slats ? 1.3 : 0.9), 0.03);
      for (const r of i === n - 1 ? [q, e] : [q]) k.tube('metal', r[0], r[1], 0.085, top + 0.12, top + 0.22, INOX, 8);
    });
  }
}
/** A guard's round box: green glass between steel rims. */
function booth(k: Kit, p: V2, y: number, man = -1, h = 2.55, r = 0.62) {
  k.tube('stone', p[0], p[1], r + 0.1, y, y + 0.22, GREY, 14), k.tube('metal', p[0], p[1], r + 0.1, y + h, y + h + 0.16, L(rgb(150, 154, 154)), 14);
  for (let i = 0; i < 12; i++) {
    const P = (j: number, v: number): V3 => [p[0] + Math.cos((j / 12) * 6.2832) * r, v, p[1] + Math.sin((j / 12) * 6.2832) * r], l = { col: rgb(62, 120, 104), aux: [0.02, 0.02, -1] as V3 };
    if (i % 12 === 3) continue;
    k.quad('glass', P(i + 1, y + 0.22), P(i, y + 0.22), P(i, y + 1.3), P(i + 1, y + 1.3), l), k.quad('pane', P(i + 1, y + 1.3), P(i, y + 1.3), P(i, y + h), P(i + 1, y + h), { col: [1, 1, 1], aux: [0.35, 1, 0] });
    k.detail(() => { if (i % 2 === 0) k.bar('metal', P(i, y + 0.2), P(i, y + h), 0.05, 0.05, INOX); k.bar('metal', P(i, y + 1.3), P(i + 1, y + 1.3), 0.04, 0.05, INOX); });
  }
  if (man >= 0) k.detail(() => guest(k, p[0], y + 0.22, p[1], man, false, BLUE, HAIR, 0.3));
}

/**
 * The house for petitions (정부합동민원센터): an eight-sided hall with a band of pale metal at its head, 17 to 21 m up, over dark glass; its street
 * storey is glass in teeth under a parapet of stone folded the same way. To the east a plain wing of stone with a hollow of green columns
 * and crossed braces, doors under black hoods, and the landing of the bridge. On the roof a screen of 14 by 7.7 m looks over the square.
 */
export function annex(k: Kit) {
  const T = landFrom(ANNEX_ON), stone = L(rgb(178, 173, 166), 1.3, 0.62), dusk = L(rgb(146, 142, 136), 1.3, 0.62), gl = rgb(20, 28, 32), black = L(rgb(40, 42, 44), 1.2, 0);
  const plan: V2[] = [[4379.2, -1817.6], [4378.95, -1820.5], [4378.15, -1819.65], [4376.45, -1821], [4375.2, -1819.65], [4373.5, -1821.1], [4372.05, -1819.65], [4370.3, -1820.8], [4369.2, -1819.65], [4366.95, -1820.9], [4365.15, -1819.55], [4363.6, -1820.9], [4362.25, -1819.45], [4360.7, -1820.55], [4359.1, -1819.25], [4355.5, -1822.3], [4350.5, -1822.3], [4350.4, -1827.1], [4348.5, -1828.8], [4350.35, -1830.25], [4348.9, -1831.6], [4350.15, -1833.6], [4348.55, -1835.1], [4350.1, -1836.9], [4348.35, -1838.35], [4349.65, -1840.1], [4349.55, -1845], [4355.1, -1845.2], [4357.9, -1848.4], [4359.65, -1847], [4361.1, -1848.3], [4362.85, -1847.15], [4364.8, -1848.4], [4366.15, -1847.15], [4367.75, -1848.5], [4369.2, -1847.1], [4371, -1848.7], [4372.4, -1847.25], [4374, -1848.85], [4375.9, -1847.35], [4377.55, -1848.7], [4379.4, -1848.8]];
  const F0 = 5.2, F1 = 10.4, W1 = 10.2;
  // ---- the toothed storey: glass to the ground, the folded parapet over it standing out a hand
  for (const f of k.faces(plan)) {
    if (f.len < 0.25 || (f.n[0] > 0.9 && f.len > 20)) continue;
    const c = f.xz(f.len / 2), y = Math.min(0, T(c[0], c[1])) - 0.1, n = Math.max(1, Math.round(f.len / 1.2)), street = f.n[1] < 0.2 || c[0] < 4352;
    f.glass(0, f.len, y, F0, -0.12, { nu: n, nv: 2, col: gl, line: street ? 0.035 : 0.011, use: -1 });
    f.rect('stone', 0, f.len, F0, F1, 0, stone), f.rect('metal', 0, f.len, F0 - 0.02, F0 + 0.34, 0.015, L(rgb(120, 120, 118)));
  }
  k.cap('stone', plan, F0, dusk, true), k.cap('conc', plan, F1, L(rgb(120, 122, 118)));
  // green pipes crossed behind the dark glass
  k.detail(() => { const f = new Face(k, [4374.5, -1847], [4357, -1846.6]); for (const u of [3.4, 9, 14.6]) k.bar('metal', f.at(u, 0, -0.4), f.at(u + 1.7, F0, -0.4), 0.2, 0.2, GREEN), k.bar('metal', f.at(u + 1.7, 0, -0.4), f.at(u, F0, -0.4), 0.2, 0.2, GREEN); });
  // ---- the hall over it
  const oct: V2[] = [[4355.3, -1846.4], [4378.5, -1847.2], [4386.4, -1841.2], [4386, -1825.2], [4379.6, -1820.9], [4356.6, -1821.2], [4351.3, -1825.8], [4351, -1842.2]], band = L(rgb(166, 168, 168), 2.4, 1.33), T1 = 21;
  for (const f of k.faces(oct)) {
    const n = Math.max(1, Math.round(f.len / 1.5)), seen = f.n[0] > 0.4 || f.n[1] < -0.4;
    f.glass(0, f.len, F1, 17, -0.5, { nu: n, nv: 3, col: rgb(36, 54, 68), line: seen ? 0.035 : 0.011, use: 0 });
    k.detail(() => f.box('metal', 0, f.len, 13.4, 13.7, -0.5, -0.3, L(rgb(120, 124, 126))));
  }
  // (its band is one smooth bow: the corners rounded off, a narrow lip at its foot and head)
  const bow: V2[] = [];
  oct.forEach((p, i) => { const a = oct[(i + 7) % 8], b = oct[(i + 1) % 8], m = (q: V2, t: number): V2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), A = m(a, Math.min(0.48, 3.4 / la)), B = m(b, Math.min(0.48, 3.4 / lb)); for (let j = 0; j <= 4; j++) { const t = j / 4, s = 1 - t; bow.push([A[0] * s * s + 2 * p[0] * s * t + B[0] * t * t, A[1] * s * s + 2 * p[1] * s * t + B[1] * t * t]); } });
  k.ring('metal', back(bow, -0.35), 17, T1, band), k.ring('metal', back(bow, -0.45), 16.85, 17.15, L(rgb(110, 114, 116))), k.ring('metal', back(bow, -0.45), T1 - 0.15, T1 + 0.05, L(rgb(130, 134, 134)));
  k.cap('metal', back(bow, -0.4), 16.85, L(rgb(120, 122, 122), 1.5, 1.5), true), k.cap('metal', back(bow, -0.45), T1 + 0.05, L(rgb(130, 134, 134)), false, [back(bow, 0.1)]), k.cap('conc', back(bow, 0.1), T1 - 0.6, L(rgb(64, 92, 78)));
  { const r = back(bow, 0.1); for (const f of k.faces(r)) { const P = [f.at(f.len, T1 - 0.6), f.at(0, T1 - 0.6), f.at(0, T1 + 0.05), f.at(f.len, T1 + 0.05)]; k.quad('metal', P[0], P[1], P[2], P[3], band); } }
  // ---- the wing of stone: to the street from the east a guarded way in, the hollow, windows and doors under their hoods
  const N: V2[] = [[4401.2, -1849.6], [4402.4, -1818.2], [4379.2, -1817.6], [4379.4, -1848.8]], f = new Face(k, [4401.2, -1849.6], [4374.6, -1848.55]), W = f.len;
  const q0 = 4.4, q1 = 11.6, D = -2.6, HY = 7.2;
  const holes = [{ u0: 1, u1: 3.6, y0: 0.1, y1: 3.3 }, { u0: q0, u1: q1, y0: 0, y1: HY }, { u0: 11.95, u1: 13.9, y0: 1.5, y1: 3.2 }, { u0: 15, u1: 17.8, y0: 0.1, y1: 3.3 }, { u0: 18.9, u1: 20.9, y0: 1.5, y1: 3.2 }];
  f.wall('stone', 0, 25.2, -0.3, W1, holes, stone);
  { const c = f.xz(25.2, -1.5), R = 1.5; for (let i = 0; i < 8; i++) { const a = (i / 8) * 2.4, b = ((i + 1) / 8) * 2.4, P = (t: number, y: number): V3 => f.at(25.2 + Math.sin(t) * R, y, -1.5 + Math.cos(t) * R), nn = (t: number): V3 => { const p = P(t, 0); return [(p[0] - c[0]) / R, 0, (p[2] - c[1]) / R]; }; k.tri('stone', P(a, -0.3), P(b, -0.3), P(b, W1), stone, [[25.2 + a * R, -0.3], [25.2 + b * R, -0.3], [25.2 + b * R, W1]], [nn(a), nn(b), nn(b)]), k.tri('stone', P(a, -0.3), P(b, W1), P(a, W1), stone, [[25.2 + a * R, -0.3], [25.2 + b * R, W1], [25.2 + a * R, W1]], [nn(a), nn(b), nn(a)]); } }
  for (const h of [holes[2], holes[4]]) f.reveal('stone', h, 0.3, dusk), f.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: 2, nv: 1, col: rgb(50, 82, 80), line: 0.05, use: 0 });
  for (const h of [holes[0], holes[3]]) { f.reveal('stone', h, 1, dusk), f.rect('metal', h.u0, h.u1, h.y0, h.y1, -1, L(rgb(28, 31, 34), 0.55, 0.55)); k.detail(() => { const m = (h.u0 + h.u1) / 2; for (const u of [h.u0 + 0.04, m, h.u1 - 0.04]) f.box('metal', u - 0.03, u + 0.03, h.y0, h.y1, -1, -0.93, L(rgb(110, 114, 114))); for (const s of [-0.12, 0.12]) f.box('metal', m + s - 0.02, m + s + 0.02, 1, 1.6, -0.95, -0.88, INOX); }); }
  // the black hoods, chamfered below
  for (const [a, b] of [[14, 20]]) { f.box('metal', a, b, 4, 5.05, 0, 2, black, true); k.quad('metal', f.at(a + 0.5, 3.65, 0), f.at(b - 0.5, 3.65, 0), f.at(b, 4, 2), f.at(a, 4, 2), black); for (let u = a + 1; u < b; u += 1.6) k.detail(() => f.box('lamp', u, u + 0.3, 3.77, 3.81, 0.7, 1, { col: rgb(255, 236, 204) }, true)); }
  f.box('metal', 0.8, 3.8, 3.45, 3.85, 0, 0.12, L(rgb(206, 206, 202)), true), f.letters('mo_annex', 2.3, 3.56, 0.2, { col: rgb(44, 54, 80), d: 0.12, t: 0.02, day: 0, night: 0.6 });
  // the hollow: a bowed wall behind two green columns, a cross of pipes between them, a round slab of stone overhead
  {
    const m = (q0 + q1) / 2, n = 10, B = (t: number): [number, number] => [q0 + (q1 - q0) * t, D * Math.sin(t * Math.PI) ** 0.5];
    for (let i = 0; i < n; i++) { const a = B(i / n), b = B((i + 1) / n); k.quad('stone', f.at(a[0], 2.5, a[1]), f.at(b[0], 2.5, b[1]), f.at(b[0], HY, b[1]), f.at(a[0], HY, a[1]), dusk), k.quad('glass', f.at(a[0], 0, a[1]), f.at(b[0], 0, b[1]), f.at(b[0], 2.3, b[1]), f.at(a[0], 2.3, a[1]), { col: rgb(40, 62, 62), aux: [0.03, 0.03, 0] }, [[0, 0], [1, 0], [1, 1], [0, 1]]), k.quad('stone', f.at(a[0], HY, a[1]), f.at(b[0], HY, b[1]), f.at(b[0], HY, 1.1 * Math.sin(((i + 1) / n) * Math.PI)), f.at(a[0], HY, 1.1 * Math.sin((i / n) * Math.PI)), dusk); const s = (j: number): [number, number] => [B(j / n)[0], 1.1 * Math.sin((j / n) * Math.PI)], A = s(i), C = s(i + 1); k.quad('stone', f.at(A[0], HY, A[1]), f.at(C[0], HY, C[1]), f.at(C[0], W1, C[1]), f.at(A[0], W1, A[1]), stone), k.cap('stone', [f.xz(...A), f.xz(...C), f.xz(C[0], 0), f.xz(A[0], 0)], W1, stone); }
    for (const u of [q0 + 0.85, q1 - 0.85]) { const p = f.xz(u, 0.05); k.tube('metal', p[0], p[1], 0.36, 0, HY, GREEN, 16); }
    for (const [a, b] of [[q0 + 1, q1 - 1], [q1 - 1, q0 + 1]]) k.bar('metal', f.at(a, 3.4, 0), f.at(b, 6.9, 0), 0.26, 0.26, GREEN);
    f.box('metal', q0 + 0.9, q1 - 0.9, 2.95, 3.25, -0.15, 0.15, GREEN, true);
    k.detail(() => { const c = f.xz(m, 0); k.tube('metal', c[0], c[1], 0.3, 5.05, 5.25, GREEN, 10); for (let u = q0 + 1.5; u < q1 - 1; u += 1.1) f.box('metal', u, u + 0.08, 0.1, 2.95, -0.1, 0, GREEN); });
    f.wash(q0 + 0.5, q1 - 0.5, 0.4, 6, D + 0.1, rgb(40, 46, 40));
  }
  // its other walls: to the drive east of it windows in a row, a door; to the south the ministry itself
  const ring = k.faces(N);
  for (const g of ring) {
    if (g.n[1] < -0.9) continue;
    if (g.n[0] < -0.9) { g.rect('stone', 0, g.len, F1, W1, 0, stone); continue; }
    const east = g.n[0] > 0.9, hs = [{ u0: 20, u1: 21.6, y0: 0.1, y1: 2.3 }];
    // (to the drive it is blank stone with one grey door)
    g.wall('stone', 0, g.len, -0.3, W1, hs, stone);
    for (const h of hs) g.reveal('stone', h, 0.25, dusk), g.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.25, L(rgb(96, 102, 104), 0.8, 0));
    if (east) drain(g, 0.6, 0, W1, 0, rgb(150, 147, 140), 0.08), camera(g, 2, 4.4, 0), camera(g, g.len - 2, 4.4, 0);
  }
  flat(k, [N[0], N[1], N[2], N[3]], W1, 0.5, 0.3, stone), k.cap('stone', [f.xz(25, 0), f.xz(26.7, -1.5), f.xz(25, -3.2), f.xz(22, -3.2), f.xz(22, 0)], W1 - 0.02, stone);
  // the head of the bridge on its roof
  k.block('metal', [[4397, -1849.2], [4389, -1848.9], [4389, -1843.5], [4397, -1843.7]], W1 - 0.5, 12.6, L(rgb(150, 156, 158), 1.5, 1.2));
  camera(f, 4.1, 4.4, 0), camera(f, 24, 4.6, 0), notice(f, 14.4, 1.4, 0.4, 0.55, 0.01);
  // ---- the corner to the north-west: a square white pier under the overhang, a tall window over it
  { const c: V2 = [4349.9, -1845.3]; k.box('stone', c[0] + 0.4, -0.3, c[1] + 0.5, 0.55, F0 + 0.4, 0.55, 0, stone, true); }
  // ---- the screen on the roof, on its frame
  const sc = new Face(k, [4383.4, -1825.6], [4383.4, -1839.9]), sb = new Face(k, [4382.5, -1839.9], [4382.5, -1825.6]), y0 = T1 - 0.6;
  sc.box('metal', 0, sc.len, 23.5, 31.7, -0.9, 0, L(rgb(32, 34, 38), 1.6, 1.6), true), sc.pic('scr_city', 0.2, sc.len - 0.2, 23.75, 31.45, 0.03, 0.22, 0, 'sign');
  sb.rect('metal', 0, sb.len, 23.5, 31.7, 0.01, L(rgb(70, 74, 78), 1.2, 1.35));
  for (let i = 0; i < 6; i++) { const u = 0.8 + (i * (sc.len - 1.6)) / 5; k.bar('metal', sc.at(u, y0, -0.45), sc.at(u, 23.6, -0.45), 0.24, 0.24, L(rgb(90, 94, 96))), k.bar('metal', sc.at(u, y0, -4.6), sc.at(u, 29.5, -0.9), 0.16, 0.16, L(rgb(90, 94, 96))), k.detail(() => { k.bar('metal', sc.at(u, 24.4, -3.1), sc.at(u, 24.4, -0.9), 0.1, 0.1, L(rgb(90, 94, 96))); if (i < 5) k.bar('metal', sc.at(u, y0 + 0.2, -0.45), sc.at(u + (sc.len - 1.6) / 5, 23.5, -0.45), 0.08, 0.08, L(rgb(90, 94, 96))); }); }
  const r = new Face(k, [4378, -1846], [4357, -1846]);
  roofPlant(k, r, 2, 19, -18, -7, y0, 1101, 2.3), rail(k, sb, [[-1, y0, 1.6], [sb.len + 1, y0, 1.6]], 1.1, L(STEEL));
  // ---- the railing on the street: louvres at its foot before the wing, a wall of granite from the glass on and round the corner
  const A: V2 = [4398, -1851.7], B1: V2 = [4358, -1850.1];
  railing(k, T, A, B1, 0.28, { slats: true, lattice: 2.55, gap: [[11.8, 14.6]] });
  const P: V2[] = [B1, [4346.5, -1849.6], [4343.5, -1848.6], [4341.8, -1846.6], [4341.3, -1844], [4343, -1808], [4344.6, -1773]];
  for (let i = 0; i + 1 < P.length; i++) railing(k, T, P[i], P[i + 1], 1.15, { every: 2 });
  k.detail(() => {
    // behind it crates of steel tubes and lamps with two globes, as the photographs have them; a hydrant
    const h = new Face(k, [4396, -1850.9], [4360, -1849.5]);
    for (let u = 1; u < 33; u += 3.1) { if (u > 9 && u < 13) continue; const c = h.xz(u), y = T(c[0], c[1]); h.box('metal', u, u + 2.5, y + 0.3, y + 1.75, -0.45, 0.1, L(rgb(92, 94, 92), 0, 0.16), true); }
    for (const [x, z] of [[4347, -1847.5], [4358.5, -1849.4], [4344.2, -1838], [4345.2, -1822]] as V2[]) { const y = T(x, z); k.tube('metal', x, z, 0.06, y, y + 4, L(rgb(110, 110, 106)), 8), k.tube('face', x, z, 0.2, y + 4, y + 4.5, G(rgb(208, 204, 188), 0.1, 1.5), 10), k.tube('metal', x, z, 0.24, y + 4.5, y + 4.62, L(rgb(110, 110, 106)), 10); }
    { const c: V2 = [4395.8, -1852.9], y = T(...c), red = L(rgb(150, 52, 44)); k.tube('metal', c[0], c[1], 0.11, y, y + 0.72, red, 10), k.tube('metal', c[0], c[1], 0.15, y + 0.45, y + 0.56, red, 10), k.tube('metal', c[0], c[1], 0.07, y + 0.72, y + 0.84, red, 8); }
    for (const [x, z, a] of [[4399.3, -1850.9, 3.1], [4398, -1850.4, 2.6]]) guest(k, x, T(x, z), z, a, false, BLUE, HAIR, 0.3);
  });
  // (the garden between the glass and the street's corner)
  const R = rng(1120);
  k.detail(() => { for (let i = 0; i < 16; i++) { const x = 4344 + R() * 4, z = -1845 + i * 4.4; k.shrub(x, T(x, z), z, 0.7 + R() * 0.35, 1130 + i); } });
  for (const [x, z, h, i] of [[4346.2, -1842, 6.5, 1], [4346, -1826, 8, 2], [4346.5, -1812, 7, 3], [4346.5, -1793, 8, 4], [4347, -1781, 7, 5]]) tree(k, x, T(x, z), z, h, 1150 + i);
}

/** The covered bridge from the annex to the main building: 5.4 m wide, floor at 8.2 m, glass behind trusses in zigzag, a thin white roof at 12 m, a stair tower of blue panels at its north end. */
export function bridge(k: Kit) {
  const white = L(rgb(186, 190, 190)), deck = L(rgb(128, 132, 132), 1.5, 0), f = new Face(k, [4395.7, -1849.3], [4395.7, -1899.6]), g = new Face(k, [4390.3, -1899.6], [4390.3, -1849.3]), W = f.len, y0 = 7.75, y1 = 8.25, y2 = 11.2;
  f.box('metal', 0, W, y0, y1, -5.4, 0, deck, true), f.box('metal', 0, W, 11.5, 11.95, -6.1, 0.7, L(rgb(196, 198, 196), 3, 0), true), f.box('metal', 0, W, y2, 11.5, -5.4, 0, L(rgb(120, 126, 130)), true);
  for (const s of [f, g]) {
    s.glass(0, W, y1, y2, -0.35, { nu: Math.round(W / 1.95), nv: 1, col: rgb(52, 74, 84), line: 0.03, use: 3 });
    s.box('metal', 0, W, y1, y1 + 0.18, -0.2, 0.02, white, true), s.box('metal', 0, W, y2 - 0.16, y2, -0.2, 0.02, white, true);
    const n = Math.round((W - 10) / 3.95), p = (W - 10) / n, o = s === f ? 0.6 : 9.4;
    for (let i = 0; i < n; i++) k.bar('metal', s.at(o + i * p, y1 + 0.1, -0.08), s.at(o + (i + 0.5) * p, y2 - 0.1, -0.08), 0.2, 0.2, white), k.bar('metal', s.at(o + (i + 0.5) * p, y2 - 0.1, -0.08), s.at(o + (i + 1) * p, y1 + 0.1, -0.08), 0.2, 0.2, white);
    k.detail(() => { s.box('metal', 0, W, y1 + 1.05, y1 + 1.11, -0.34, -0.28, L(STEEL)); for (let u = 1; u < W; u += 3.95) s.box('lamp', u, u + 1.2, y2 - 0.05, y2 - 0.02, -0.9, -0.75, { col: rgb(255, 240, 214) }, true); });
  }
  // the piers stand on the far pavement and by the tower; its south end rests on the annex, clear of the street
  for (const u of [26.4, 39]) for (const d of [-0.7, -4.7]) { const p = f.xz(u, d); k.tube('conc', p[0], p[1], 0.42, -0.4, y0 - 0.45, L(rgb(150, 150, 146), 0, 1.2), 16); }
  for (const u of [26.4, 39]) f.box('conc', u - 0.5, u + 0.5, y0 - 0.5, y0, -5.3, -0.1, L(rgb(150, 150, 146)), true);
  const t = L(rgb(84, 124, 142), 1.2, 1.2), R: V2[] = [[4396.6, -1889.8], [4396.6, -1893.8], [4389.4, -1893.8], [4389.4, -1889.8]];
  k.block('metal', R, 11.95, 13.3, t), k.ring('metal', R.map(([x, z]) => [x, z]), -0.3, y0, t);
  const e = facing(k, R, 1, 0), s = facing(k, R, 0, 1);
  e.glass(0.6, e.len - 0.6, 0.4, y0 - 0.3, 0.02, { nu: 2, nv: 5, col: rgb(58, 92, 104), line: 0.04, use: 3 }), k.detail(() => { s.frame({ u0: 2.6, u1: 4.6, y0: 0, y1: 2.3 }, 0.01, 0.08, 0.06, L(DARK)), s.rect('metal', 2.7, 4.5, 0, 2.2, 0.02, L(rgb(150, 156, 158), 0.9, 0)); });
  k.detail(() => { for (let u = 2; u < W - 8; u += 6) f.box('metal', u, u + 0.25, y0 - 0.18, y0, 0.02, 0.2, L(rgb(70, 74, 76)), true); f.box('metal', 16, 20.5, 6.9, 7.7, 0.02, 0.12, L(rgb(44, 78, 66)), true), f.letters('mo_high', 18.25, 7.08, 0.4, { col: rgb(206, 206, 200), d: 0.12, t: 0.02, day: 0.1, night: 1 }); });
}

/**
 * The court to the east: the gate on 사직로8길 (walls with the names, guards' boxes of green glass, barriers), the drive down to the porch with its
 * garden of pines, the railing and hedge of 세종로공원 beside it, the memorial's pavement there, the granite wall of the substation to the south.
 */
export function court(k: Kit) {
  const T = landFrom(COURT_ON), at = (x: number, z: number): V3 => [x, T(x, z), z];
  const lay = (pts: V2[], up: number, l: ReturnType<typeof L>, m: 'stone' | 'conc' = 'stone', n = 6) => { const [a, b, c, d] = pts, M = (p: V2, q: V2, t: number): V2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let i = 0; i < n; i++) { const P = [M(a, d, i / n), M(b, c, i / n), M(b, c, (i + 1) / n), M(a, d, (i + 1) / n)].map(([x, z]) => [x, T(x, z) + up, z] as V3), up3 = (P[1][0] - P[0][0]) * (P[2][2] - P[0][2]) - (P[1][2] - P[0][2]) * (P[2][0] - P[0][0]); if (up3 > 0) P.reverse(); k.quad(m, P[0], P[1], P[2], P[3], l); } };
  // ---- the drive and the forecourt: tar, a kerb, pale paving at the porch, the crossing at the gate
  lay([[4405.9, -1852.4], [4411.1, -1852.4], [4411.1, -1771], [4405.9, -1771]], 0.03, L(rgb(70, 71, 73)), 'conc', 10), lay([[4391.6, -1801.8], [4405.9, -1801.8], [4405.9, -1776], [4391.6, -1776]], 0.025, L(rgb(140, 137, 130), 0.9, 0.9), 'stone', 4);
  k.detail(() => { for (let i = 0; i < 6; i++) lay([[4406.3 + i * 0.85, -1854.6], [4406.75 + i * 0.85, -1854.6], [4406.75 + i * 0.85, -1852.5], [4406.3 + i * 0.85, -1852.5]], 0.034, L(rgb(196, 196, 190)), 'conc', 1); lay([[4408.4, -1849], [4408.55, -1849], [4408.55, -1805], [4408.4, -1805]], 0.036, L(rgb(176, 140, 60)), 'conc', 8); });
  // ---- the gate: to the west a thick wall with the government's plates, to the east the ministry's name; a box of green glass at each end
  const wallAt = (a: V2, b: V2, h: number) => { const f = new Face(k, a, b), y = T(...a); f.box('stone', 0, f.len, y - 0.3, y + h, -0.9, 0, GRAN, true), f.box('stone', -0.06, f.len + 0.06, y + h, y + h + 0.1, -0.98, 0.08, CAPS, true); return { f, y }; };
  const w = wallAt([4404.6, -1852.3], [4401.5, -1852.2], 2.5), e = wallAt([4416.3, -1852.6], [4412.2, -1852.5], 2.6);
  booth(k, [4405.0, -1852.2], w.y, 3.1), booth(k, [4401.2, -1852.5], w.y, 2.9), booth(k, [4411.9, -1852.3], e.y, 3.1);
  k.detail(() => {
    w.f.box('metal', 1.05, 2.15, w.y + 1.15, w.y + 1.75, 0, 0.05, L(rgb(36, 38, 40)), true), w.f.letters('gov', 1.6, w.y + 1.48, 0.13, { col: rgb(190, 184, 160), d: 0.05, t: 0.012, day: 0, night: 0.4 }), w.f.letters('mo_sub', 1.6, w.y + 1.26, 0.1, { col: rgb(190, 184, 160), d: 0.05, t: 0.012, day: 0, night: 0.4 }), mark(w.f, 0.66, w.y + 1.5, 0.01, 0.2);
    // (a wicket of black iron drawn back at each side, yellow posts with cameras, a barrier's arm)
    for (const [x, s] of [[4405.7, 1], [4411.3, -1]]) { const y = T(x, -1851); for (let i = 0; i < 9; i++) k.bar('metal', [x, y, -1851.2 + i * 0.3], [x, y + 2, -1851.2 + i * 0.3], 0.03, 0.03, IRON); for (const h of [0.15, 1.1, 1.95]) k.bar('metal', [x, y + h, -1851.2], [x, y + h, -1848.8], 0.04, 0.05, IRON); k.box('metal', x + s * 0.1, y, -1852.9, 0.12, 1.15, 0.12, 0, L(YEL), true), k.box('metal', x + s * 0.1, y + 1.15, -1852.95, 0.26, 0.1, 0.34, 0.2, L(YEL), true); }
    k.bar('metal', [4405.9, T(4406, -1848) + 1, -1848], [4410.9, T(4411, -1848) + 1, -1848], 0.09, 0.09, L(rgb(190, 188, 180)));
    for (let i = 0; i < 4; i++) k.bar('metal', [4406.6 + i * 1.2, T(4406, -1848) + 1, -1847.99], [4407.1 + i * 1.2, T(4406, -1848) + 1, -1847.99], 0.1, 0.1, L(rgb(150, 54, 46)));
    // the police's yellow barrier before the name
    const b = e.f, y = e.y; for (const u of [1.1, 2.9]) for (const d of [0.45, 1.05]) b.box('metal', u - 0.05, u + 0.05, y, y + 0.95, d - 0.05, d + 0.05, L(YEL), true); for (const d of [0.45, 1.05]) b.box('metal', 1.05, 2.95, y + 0.7, y + 0.95, d - 0.03, d + 0.03, L(YEL), true), b.letters('mo_line', 2, y + 0.77, 0.1, { col: rgb(40, 38, 34), d: d + 0.03, t: 0.004, day: 0, night: 0.1 });
    for (const [x, z, a] of [[4406.3, -1850.6, 3.1], [4410.6, -1850.2, 3.4]]) guest(k, x, T(x, z), z, a, false, BLUE, HAIR, 0.3);
  });
  e.f.letters('gov2', 1.85, e.y + 1.95, 0.36, { col: rgb(66, 66, 66), side: rgb(50, 50, 50), d: 0.02, t: 0.06, track: 0.5, day: 0, night: 0.5 }), e.f.letters('mofa_en', 1.85, e.y + 1.68, 0.115, { col: rgb(66, 66, 66), d: 0.02, t: 0.03, day: 0, night: 0.4 });
  for (const u of [0.8, 2, 3.2]) e.f.wash(u - 0.7, u + 0.7, e.y + 0.1, e.y + 2.4, 0.02, rgb(44, 42, 34));
  // ---- the garden between the annex and the drive: hedges, clipped pines on a low wall of stone
  const gd = new Face(k, [4405.5, -1802.5], [4405.5, -1847.5]);
  for (let i = 0; i < 9; i++) { const a = gd.part(i * 5, i * 5 + 5), y = T(4405.5, -1805 - i * 5); a.box('stone', 0, 5, y - 0.3, y + 0.45, -0.25, 0, CAPS, true); k.detail(() => { for (let j = 0; j < 5; j++) { const p = a.xz(0.5 + j, -0.8); k.shrub(p[0], y + 0.1, p[1], 0.66, 1200 + i * 7 + j); } }); }
  for (const [x, z, h, i] of [[4403.9, -1843, 4.4, 1], [4404, -1836, 5, 2], [4403.9, -1829, 4.2, 3], [4404, -1821.5, 5.4, 4], [4402.5, -1812.5, 6.5, 5], [4403.5, -1806, 4.6, 6], [4398, -1785, 6, 7], [4402.4, -1780.5, 7, 8], [4396, -1777.8, 5, 9]]) k.detail(() => k.pine(x, T(x, z) + 0.05, z, h, 1230 + i));
  // ---- the park's side: a wall of granite under black rails, a bank of clipped green before it, tall pines by the gate
  railing(k, T, [4412.6, -1772], [4412.6, -1850.8], 0.75, { lattice: 1.5, every: 2 });
  { const s = new Face(k, [4414, -1772], [4414, -1849]); k.detail(() => { for (let u = 1; u < s.len; u += 1.25) { const p = s.xz(u, -0.2); k.shrub(p[0], T(...p) - 0.05, p[1], 0.72, 1260 + Math.round(u)); } }); }
  for (const [x, z, h, i] of [[4415.5, -1846.5, 8.5, 1], [4420.5, -1848.5, 4.2, 2], [4419, -1839, 9, 3], [4436.5, -1849, 7.5, 4]]) k.detail(() => k.pine(x, T(x, z), z, h, 1290 + i));
  // (the edge on the street: a low kerb of granite round a bank of azaleas, the path in, the yellow box of sand, the car park's blue sign)
  const ed = new Face(k, [4434, -1854.6], [4417.4, -1853.4]);
  for (const [a, b] of [[0, 9.6], [12.4, ed.len]]) { const p = ed.xz((a + b) / 2), y = T(...p); ed.box('stone', a, b, y - 0.3, y + 0.34, -0.3, 0, CAPS, true); k.detail(() => { for (let u = a + 0.5; u < b - 0.2; u += 0.95) for (const d of [-0.9, -2]) { const q = ed.xz(u, d); k.shrub(q[0], y, q[1], 0.58, 1310 + Math.round(u * 3 - d)); } }); }
  lay([ed.xz(9.8, 0.2), ed.xz(12.2, 0.2), [4424.5, -1838], [4422, -1838]], 0.035, L(rgb(136, 134, 127), 0.6, 0.3), 'stone', 5);
  k.detail(() => {
    const p = ed.xz(3, 0.55), y = T(...p), yaw = Math.atan2(-ed.t[1], ed.t[0]); k.box('metal', p[0], y, p[1], 0.62, 0.62, 0.4, yaw, L(YEL), true), k.box('metal', p[0], y + 0.62, p[1], 0.7, 0.16, 0.48, yaw, L(shade(YEL, 1.15)), true), ed.letters('mo_sand', 3, y + 0.25, 0.14, { col: rgb(60, 52, 38), d: 0.96, t: 0.004, day: 0, night: 0.1 });
    const s = new Face(k, [4438.9, -1855.1], [4438.1, -1855.1]), v = T(4438.5, -1855); s.box('metal', 0, 0.8, v, v + 5.6, -0.3, 0, L(rgb(42, 44, 48), 0, 1.2), true), s.box('metal', -0.03, 0.83, v + 4.4, v + 5.6, -0.33, 0.03, L(rgb(44, 104, 146)), true), s.letters({ t: 'P', f: 'extra' }, 0.4, v + 4.65, 0.7, { col: rgb(206, 210, 210), d: 0.04, t: 0.02, day: 0.1, night: 1.3 }), s.letters('mo_park', 0.4, v + 3.7, 0.3, { col: rgb(206, 210, 210), d: 0.01, t: 0.015, down: 1.35, day: 0.05, night: 1 });
  });
  // ---- the memorial's place in the park: a floor of granite, a round plinth, upright slabs of dark stone with lines of writing. (The monument of
  // bronze that stands on it is a work of art and is left out.)
  const mc: V2 = [4425.5, -1797], my = T(...mc), ring = (r: number): V2[] => Array.from({ length: 24 }, (_, i) => [mc[0] + Math.cos(i * 0.2618) * r, mc[1] + Math.sin(i * 0.2618) * r]);
  k.cap('stone', ring(6.2), my + 0.06, L(rgb(142, 140, 134), 0.9, 0.9)), k.ring('stone', ring(6.2), my - 0.3, my + 0.06, CAPS), k.block('stone', ring(2.1), my + 0.06, my + 0.42, L(rgb(120, 119, 114), 0.9, 0));
  k.detail(() => { for (const [a, h, b] of [[-0.9, 1.75, 0.5], [0.95, 2.3, 0.42], [0.2, 1.3, 0.5]]) { const x = mc[0] + Math.cos(a) * 3.6, z = mc[1] + Math.sin(a) * 3.6, t: V2 = [-Math.sin(0.2 * a), Math.cos(0.2 * a)], s = new Face(k, [x + t[0] * b, z + t[1] * b], [x - t[0] * b, z - t[1] * b]), g = s.n[0] > 0 ? s : new Face(k, s.b, s.a); g.box('stone', 0, g.len, my + 0.06, my + h, -0.3, 0, L(rgb(52, 54, 57)), true); for (let j = 0; j < (h - 0.6) / 0.11; j++) g.rect('metal', 0.1, g.len - 0.12 - ((j * 3) % 4) * 0.05, my + h - 0.25 - j * 0.11, my + h - 0.215 - j * 0.11, 0.004, L(rgb(120, 122, 122))); } });
  for (const [x, z] of [[4428, -1806], [4428, -1788]]) seat(k, new Face(k, [x, z + 1], [x, z - 1]), 0, 2, 0, T(x, z));
  for (const [x, z, h, i] of [[4418, -1808, 8, 1], [4418.5, -1786, 8.5, 2], [4433, -1778, 7.5, 3], [4436, -1811, 8, 4], [4419, -1822, 8, 5], [4433, -1826, 7, 6]]) tree(k, x, T(x, z), z, h, 1340 + i);
  // ---- the substation: a long house of granite, its vents behind louvres over a sloping flap of copper, green shutters; the lane is to its south
  const sub: V2[] = [[4363, -1738.4], [4404.5, -1736.7], [4404.1, -1745.2], [4362.7, -1746.9]], H = 5.7, s = facing(k, sub, 0, 1), y = T(4384, -1737), L0 = L(rgb(142, 142, 138), 1.3, 0.95);
  for (const f of k.faces(sub)) {
    const south = f === s || Math.abs(f.n[1] - s.n[1]) < 1e-6 && f.n[1] > 0;
    f.rect('stone', 0, f.len, y - 0.4, y + 2.75, 0, L0), f.rect('stone', 0, f.len, y + 4.5, y + H, 0, L0), f.rect('metal', 0, f.len, y + 2.75, y + 4.5, -0.25, L(rgb(34, 36, 38)));
    k.quad('metal', f.at(0, y + 2.75, 0), f.at(f.len, y + 2.75, 0), f.at(f.len, y + 3.35, 0.45), f.at(0, y + 3.35, 0.45), L(rgb(112, 80, 58), 1.9, 0)), k.quad('metal', f.at(0, y + 3.35, 0.45), f.at(f.len, y + 3.35, 0.45), f.at(f.len, y + 3.4, -0.25), f.at(0, y + 3.4, -0.25), L(rgb(112, 80, 58), 1.9, 0));
    k.detail(() => { for (let v = 3.45; v < 4.5; v += 0.17) f.box('metal', 0, f.len, y + v, y + v + 0.05, -0.22, -0.02, L(rgb(84, 86, 86))); });
    f.box('stone', 0, f.len, y + H, y + H + 0.12, -0.3, 0.08, CAPS, true);
    if (south) for (const u of [10, 24, 37]) { f.box('metal', u - 0.9, u + 0.9, y, y + 4.6, -0.2, 0.03, L(rgb(54, 62, 62)), true); k.detail(() => { for (let j = 0; j < 5; j++) f.box('metal', u - 0.78, u + 0.78, y + 0.12 + j * 0.56, y + 0.6 + j * 0.56, 0.03, 0.05, L(rgb(78, 92, 88), 0.05, 0.05)); }); }
  }
  k.cap('conc', sub, y + H, L(rgb(112, 114, 110)));
  // (a strip of earth with ginkgos behind a low rail before it, a globe lamp)
  const st = s.part(0, s.len, 0); st.box('stone', 0, st.len, y - 0.3, y + 0.14, 1.5, 1.62, CAPS, true);
  k.detail(() => { st.rect('conc', 0, st.len, y, y, 1.5, CAPS); for (let u = 0; u <= st.len; u += 0.42) st.box('metal', u, u + 0.05, y + 0.14, y + 0.5, 1.53, 1.58, L(rgb(60, 62, 64))); for (let u = 0.8; u < st.len; u += 1.7) { const p = st.xz(u, 0.8); k.shrub(p[0], y - 0.05, p[1], 0.34, 1370 + Math.round(u)); } });
  for (let i = 0; i < 4; i++) { const p = st.xz(5 + i * 10.2, 0.85); tree(k, p[0], y, p[1], 8.5, 1390 + i, 1.7); }
  // the lawn with its round path between the substation and the ministry
  const gx = 4384, gz = -1758; for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4, x = gx + Math.cos(a) * 9, z = gz + Math.sin(a) * 5.5; k.detail(() => k.pine(x, T(x, z), z, 4.5 + (i % 3), 1400 + i)); }
  k.detail(() => { for (let i = 0; i < 26; i++) { const a = i * 0.2417, x = gx + Math.cos(a) * 15, z = gz + Math.sin(a) * 8.6; k.shrub(x, T(x, z), z, 0.6, 1410 + i); } });
  void at;
}

/** The main building's wall to the square and to the ramp of 사직로8길: white panels between capped posts, guards' rooms, a gate that slides, flags and cameras over it. */
export function wall(k: Kit) {
  const T = landFrom(WALL_ON), white = L(rgb(186, 190, 192), 0, 0), pale = L(rgb(176, 180, 182), 0.3, 0), f = new Face(k, [4483, -1891.2], [4482.4, -1950]), g = new Face(k, [4410, -1881], [4483, -1887.2]);
  const run = (f: Face, a: number, b: number, h = 2.75) => {
    const n = Math.max(1, Math.round((b - a) / 3)), p = (b - a) / n;
    for (let i = 0; i <= n; i++) {
      const c = f.xz(a + i * p), y = T(...c);
      k.box('metal', c[0], y - 0.3, c[1], 0.13, h + 0.55, 0.13, Math.atan2(-f.t[1], f.t[0]), white, true), k.tube('metal', c[0], c[1], 0.1, y + h + 0.25, y + h + 0.42, white, 8);
      if (i === n) break;
      const q = f.part(a + i * p + 0.13, a + (i + 1) * p - 0.13), m = T(...q.xz(q.len / 2));
      q.box('metal', 0, q.len, m + 0.25, m + h - 0.55, -0.04, 0.04, pale, true), q.box('stone', 0, q.len, m - 0.3, m + 0.25, -0.16, 0.16, CAPS, true);
      k.detail(() => { for (const v of [0.3, h - 0.56, h - 0.05]) q.box('metal', 0, q.len, m + v, m + v + 0.07, -0.06, 0.06, white, true); for (let u = 0.12; u < q.len; u += 0.16) for (const s of [1, -1]) { const P = [q.at(u - 0.015, m + h - 0.5, s * 0.012), q.at(u + 0.015, m + h - 0.5, s * 0.012), q.at(u + 0.015, m + h, s * 0.012), q.at(u - 0.015, m + h, s * 0.012)]; if (s < 0) P.reverse(); k.quad('metal', P[0], P[1], P[2], P[3], white); } });
    }
  };
  run(g, 0, g.len), run(f, 0, 12.4);
  // ---- from the south: a dark guards' room, a white frame with two clipped conifers in it, pillars, the gate, more rooms
  const y = T(4483, -1910), room2 = (u0: number, u1: number, col: ReturnType<typeof L>, h: number) => { f.box('metal', u0, u1, y - 0.3, y + h, -2.6, 0, col, true), f.box('metal', u0 - 0.3, u1 + 0.3, y + h, y + h + 0.22, -2.9, 0.5, white, true), f.glass(u0 + 0.4, u1 - 0.4, y + 1, y + h - 0.35, 0.02, { nu: Math.round((u1 - u0) / 1.1), nv: 1, col: rgb(48, 62, 70), line: 0.04, use: 3 }); };
  room2(12.7, 18.4, L(rgb(62, 64, 66), 1.1, 0), 2.6), run(f, 18.8, 21.6);
  f.box('metal', 21.9, 22.3, y - 0.3, y + 2.9, -0.5, 0.2, white, true), f.box('metal', 26.2, 26.6, y - 0.3, y + 2.9, -0.5, 0.2, white, true), f.box('metal', 21.9, 26.6, y + 2.5, y + 2.95, -0.5, 0.2, white, true), f.box('metal', 22.3, 26.2, y, y + 2.5, -0.5, -0.4, L(rgb(150, 142, 124), 1.3, 0), true), f.box('stone', 22.3, 26.2, y - 0.3, y + 0.45, -0.4, 1.1, CAPS, true);
  k.detail(() => { for (const u of [23.2, 25.3]) { const p = f.xz(u, 0.35); for (const [v, r] of [[0.4, 0.42], [0.85, 0.34], [1.25, 0.26], [1.6, 0.17]]) k.shrub(p[0], y + v, p[1], r, 1500 + Math.round(u * 3 + v * 10)); } });
  const pier = (u: number) => { f.box('stone', u - 0.55, u + 0.55, y - 0.3, y + 2.9, -0.55, 0.55, L(rgb(178, 178, 172), 1.1, 0.6), true), f.box('stone', u - 0.68, u + 0.68, y + 2.9, y + 3.1, -0.68, 0.68, L(rgb(190, 190, 184)), true); const p = f.xz(u); k.detail(() => k.tube('face', p[0], p[1], 0.22, y + 3.1, y + 3.5, G(rgb(208, 206, 196), 0.1, 1.5), 12)); };
  for (const u of [28, 37.6, 40.2, 46.4]) pier(u);
  // the gate: bars under a bow of white tube, one leaf before the cars' way and one before the walkers'
  for (const [a, b] of [[28.6, 37], [40.8, 45.8]]) {
    const n = Math.round((b - a) / 0.22), top = (u: number) => y + 1.75 + 0.85 * Math.sin(((u - a) / (b - a)) * Math.PI), dd = a > 40 ? 0 : 0;
    k.detail(() => { for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; k.bar('metal', f.at(u, y + 0.12, dd), f.at(u, top(u), dd), 0.03, 0.03, white); } });
    for (let i = 0; i < 10; i++) { const u = a + ((b - a) * i) / 10, v = a + ((b - a) * (i + 1)) / 10; k.bar('metal', f.at(u, top(u), dd), f.at(v, top(v), dd), 0.1, 0.1, white); }
    f.box('metal', a, b, y + 0.08, y + 0.2, -0.05, 0.05, white, true), f.box('metal', a, b, y + 1.1, y + 1.2, -0.05, 0.05, white, true);
  }
  run(f, 38.2, 39.6), room2(47.2, 51.4, white, 2.6), run(f, 51.8, f.len);
  // flags on high staffs inside, masts with lamps and cameras, guards
  for (const [u, id] of [[30.5, 'taegeuk'], [43.5, 'gb_gov']] as const) { const p = f.xz(u, -34), z = T(...p); k.tube('metal', p[0], p[1], 0.11, z, z + 15, L(rgb(190, 192, 192)), 8); k.detail(() => { f.pic(id, u + 0.12, u + 3.1, z + 12.8, z + 14.8, -34, 0, 0, 'sign'), new Face(k, f.xz(u + 3.1, -34), f.xz(u + 0.12, -34)).pic(id, 0, 2.98, z + 12.8, z + 14.8, 0.01, 0, 0, 'sign'); }); }
  for (const u of [3, 20.2, 52.5]) { const p = f.xz(u, -1.4), z = T(...p); k.tube('metal', p[0], p[1], 0.08, z, z + 6.4, L(rgb(120, 124, 126)), 8); k.detail(() => { f.box('metal', u - 0.7, u + 0.7, z + 6, z + 6.1, -1.45, -1.35, L(rgb(120, 124, 126)), true); for (const s of [-0.6, 0.6]) f.box('metal', u + s - 0.14, u + s + 0.14, z + 5.7, z + 5.95, -1.6, -1.1, L(rgb(196, 198, 196)), true); }); }
  k.detail(() => { for (const [u, d] of [[27.2, 1.2], [39, 1.1], [46.9, 1.4]]) { const p = f.at(u, 0, d); guest(k, p[0], T(p[0], p[2]), p[2], 1.57, false, BLUE, HAIR, 0.3); } void BLACK; void GREY; });
}
