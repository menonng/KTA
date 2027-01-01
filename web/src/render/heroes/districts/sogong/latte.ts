// The big hotel of two towers on 을지로 and the department store joined to it, the office tower behind the store, and the two houses of the same
// company further down 남대문로 are in ./luxe.ts. Here: the white slab of 1979 on a blank foot of brown stone, the later tower over the store, and the store
// with its round corner. Photographs of 2025 from both avenues, a satellite picture for the roofs and for how the towers stand (docs/districts/sogong.md).
import { inset, rgb, rng, shade, Face, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { ball } from '../../indoors';
import { groundFrom } from './ground';
import { LATTE_ON, STORE_ON } from './pavements';
import { arcOf, panels, storeFoot, TAN, WHITE } from './storeparts';
import { backs, bollard, camera, door, glass, planter, roofPlant, roofTop } from './street';
import { L } from './timber';

const STONE = L(rgb(152, 139, 119), 1.7, 0.85, 2), PALE = L(rgb(182, 178, 166), 1.5, 1.5), DARK = rgb(44, 50, 58), WIN = rgb(66, 88, 112), STEEL = L(rgb(150, 156, 158)), GREEN = rgb(38, 74, 62);

/** A slab of hotel rooms: white ribs from foot to head, windows and dark boards in turn between them. */
function rooms(f: Face, u0: number, u1: number, y0: number, n: number, fh: number, bay: number, rib: Look, seed: number, o: { rib?: number; out?: number } = {}) {
  const k = f.k, w = u1 - u0, m = Math.round(w / bay), s = w / m, r = rng(seed), q = (o.rib ?? 0.5) / 2, out = o.out ?? 0.35, top = y0 + n * fh;
  for (let j = 0; j < n; j++) {
    const y = y0 + j * fh;
    f.rect('metal', u0, u1, y, y + fh * 0.44, 0, L(shade(DARK, 0.9 + 0.2 * r()), s, 0));
    glass(f, u0, u1, y + fh * 0.44, y + fh, 0, { nu: m * 2, nv: 1, col: shade(WIN, 0.75 + 0.5 * r()), line: 0.04, use: 1 });
  }
  for (let i = 0; i <= m; i++) { const a = Math.max(u0, u0 + i * s - q), b = Math.min(u1, u0 + i * s + q); f.rect('stone', a, b, y0, top, out, rib), k.quad('stone', f.at(a, y0, 0), f.at(a, y0, out), f.at(a, top, out), f.at(a, top, 0), rib), k.quad('stone', f.at(b, y0, out), f.at(b, y0, 0), f.at(b, top, 0), f.at(b, top, out), rib); }
  k.detail(() => { for (let i = 0; i < m; i++) { const u = u0 + (i + 0.5) * s; f.rect('metal', u - 0.06, u + 0.06, y0, top, 0.05, L(shade(DARK, 1.3))); } });
}

/** The tower of 1979 (37 storeys) and the low stone house before it. */
export function lattehotel(k: Kit) {
  const T = groundFrom(LATTE_ON), TOP = 138, Y = 15, FH = 3.18, N = 34, rib = L(rgb(194, 191, 182), 0, 3.18), end = L(rgb(190, 187, 177), 2.05, 1.59);
  const R: V2[] = [[4822, -889], [4906, -889], [4906, -867.2], [4822, -867.2]], top = Y + N * FH;
  for (const f of k.faces(R)) {
    const w = f.len, side = w > 40;
    if (!side) { // the ends: blank stone, a deep line down the middle with a strip of windows in it
      for (const [a, b] of [[0, w / 2 - 0.55], [w / 2 + 0.55, w]]) f.rect('stone', a, b, 0, TOP, 0.35, end, a);
      f.rect('metal', w / 2 - 0.55, w / 2 + 0.55, 0, TOP, -0.25, L(rgb(120, 118, 112), 0, 3.18)); for (const [u, s] of [[w / 2 - 0.55, 1], [w / 2 + 0.55, -1]]) k.quad('stone', f.at(u, 0, s > 0 ? 0.35 : -0.25), f.at(u, 0, s > 0 ? -0.25 : 0.35), f.at(u, TOP, s > 0 ? -0.25 : 0.35), f.at(u, TOP, s > 0 ? 0.35 : -0.25), rib);
      continue;
    }
    rooms(f, 0.8, w - 0.8, Y, N, FH, 3.05, rib, 1979 + (f.n[1] > 0 ? 1 : 0)), f.rect('stone', 0, 0.8, 0, TOP, 0.35, rib), f.rect('stone', w - 0.8, w, 0, TOP, 0.35, rib), f.rect('stone', 0, w, 0, Y, 0.1, PALE);
    // the head: halls behind great panes of smoked glass that lean out a little, white piers between them
    f.rect('stone', 0, w, top, TOP, 0, L(rgb(70, 72, 76)));
    const m = 9, s = (w - 1.6) / m;
    for (let i = 0; i < m; i++) {
      const a = 0.8 + i * s + 0.5, b = a + s - 1, y0 = top + 1, y1 = TOP - 3.4, G = (u: number, y: number, d: number) => f.at(u, y, d), gl: Look = { col: rgb(50, 54, 60), aux: [-0.02, 0.03, 0] };
      k.quad('glass', G(a, y0, 0.5), G(b, y0, 0.5), G(b, y1, 1.5), G(a, y1, 1.5), gl, [[i * 9, 0], [i * 9 + 3, 0], [i * 9 + 3, 3], [i * 9, 3]]);
      k.quad('metal', G(a, y0, 0), G(a, y0, 0.5), G(a, y1, 1.5), G(a, y1, 0), L(DARK)), k.quad('metal', G(b, y0, 0.5), G(b, y0, 0), G(b, y1, 0), G(b, y1, 1.5), L(DARK)), k.quad('metal', G(a, y1, 1.5), G(b, y1, 1.5), G(b, y1, 0), G(a, y1, 0), L(DARK)), k.quad('metal', G(a, y0, 0), G(b, y0, 0), G(b, y0, 0.5), G(a, y0, 0.5), L(DARK));
      k.detail(() => { for (const t of [0, 1 / 3, 2 / 3, 1]) k.bar('metal', G(a + (b - a) * t, y0, 0.53), G(a + (b - a) * t, y1, 1.53), 0.1, 0.08, L(shade(DARK, 1.5))); });
    }
    f.box('stone', -0.1, w + 0.1, TOP - 2.6, TOP, 0, 0.5, L(rgb(190, 187, 177), 3.05, 0));
  }
  k.roof('conc', R, TOP, 1.5, 0.4, rib), roofTop(k, R, TOP, TOP - 1.5, 79, { rail: true });
  // on the roof, as the satellite sees them: the landing square on legs over the lifts' house, a white block, four round coolers, tanks
  k.box('conc', 4842, TOP - 1.5, -879, 8, 7.2, 7, 0, L(rgb(168, 166, 158), 2.4, 1.2)), k.box('conc', 4838, TOP + 6.4, -881, 6.6, 0.4, 6.6, 0, L(rgb(78, 116, 88), 3, 3), true), k.box('conc', 4856, TOP - 1.5, -877, 5, 11, 8.4, 0, L(rgb(186, 184, 176), 2.4, 1.2));
  k.detail(() => { for (let i = 0; i < 20; i++) { const a = i * 0.314, b = a + 0.314, q = (t: number): V3 => [4838 + Math.cos(t) * 4, TOP + 6.83, -881 + Math.sin(t) * 4]; k.bar('conc', q(a), q(b), 0.4, 0.04, L(rgb(190, 192, 188))); } for (const [x, z, a, b] of [[-1.2, 0, 0.25, 1.8], [1.2, 0, 0.25, 1.8], [0, 0, 1.2, 0.25]]) k.box('conc', 4838 + x, TOP + 6.8, -881 + z, a, 0.03, b, 0, L(rgb(190, 192, 188))); });
  for (let i = 0; i < 4; i++) k.box('metal', 4868 + i * 7, TOP - 1.5, -876, 2.8, 3.4, 3, 0, L(rgb(160, 164, 162), 0.3, 0)), k.tube('metal', 4868 + i * 7, -876, 1.9, TOP + 1.9, TOP + 2.9, L(rgb(70, 74, 76)), 14);
  roofPlant(k, 4898, -878, TOP - 1.5, 9, 9, 5, 0, 79);
  for (const g of k.faces(R)) if (g.len > 40) k.detail(() => { for (let i = 0; i < 14; i++) { const p = g.xz(4 + i * 6, 0.2); k.tube('lamp', p[0], p[1], 0.12, TOP, TOP + 0.25, { col: rgb(210, 90, 70) }, 6); } });
  // ---- the low house: blank brown stone to the avenue, a hall of glass under a canopy beside it, lower grey blocks to the lane
  const W: V2[] = [[4794.4, -883.9], [4794.2, -942], [4850.8, -942], [4850.7, -908.4], [4916, -907.6], [4916, -889], [4822, -889], [4822, -872.3], [4811.2, -878.4], [4811.1, -884.8]];
  for (const f of k.faces(W)) {
    const w = f.len, north = f.n[1] < -0.9, lo = Math.min(T(...f.a), T(...f.b)) - 0.8;
    if (north && w > 50 && f.a[1] > -920) { entrance(k, f, Y, lo); continue; }
    if (w > 84 || (f.n[1] > 0.9 && w > 60)) continue; // (under the tower)
    f.rect('stone', 0, w, lo, Y, 0, north || f.n[0] > 0.5 ? STONE : L(rgb(154, 152, 146), 2.4, 1.2)), f.box('metal', -0.05, w + 0.05, Y - 0.35, Y + 0.1, 0, 0.25, L(rgb(86, 78, 66)));
    if (north) { // a board with bills, a thin bent line of bronze, the company's round sign
      f.box('metal', w * 0.2, w * 0.45, 3.4, 11.6, 0, 0.35, L(rgb(120, 122, 120))), f.pic('so_ad2', w * 0.2 + 0.2, w * 0.45 - 0.2, 3.6, 11.4, 0.37, 0.25, 0, 'sign');
      k.detail(() => { f.wire('metal', [[w * 0.62, 10.5, 0.2], [w * 0.625, 7, 0.25], [w * 0.655, 3.8, 0.2]], 0.16, L(rgb(70, 50, 38))), f.wash(w * 0.15, w * 0.9, 0.3, 9, 0.02, rgb(52, 40, 26)); });
      // beds in steps along its foot, clipped bushes and pines
      { const y = T(...f.xz(w / 2, 1.5)); planter(k, f, 2, w - 2, 0.05, 1.3, y - 0.3, 1.3, L(rgb(150, 140, 124), 1.2, 0.65), 4400, { r: 0.55, gap: 1 }), planter(k, f, 2, w - 2, 1.3, 2.5, y - 0.3, 0.75, L(rgb(150, 140, 124), 1.2, 0), 4500, { r: 0.45, gap: 0.9 }); for (const [u, h] of [[7, 5.6], [33, 6.4], [50, 5.2]]) { const p = f.xz(u, 1.5); k.pine(p[0], y + 0.5, p[1], h, Math.round(u)); } }
      f.letters('sogong_latteh', w * 0.79, 9.6, 1.5, { col: rgb(206, 196, 176), d: 0.05, t: 0.22, day: 0.06, night: 1.3 });
    }
    if (f.n[0] < -0.9) { for (let i = 0; i < 4; i++) { const u = 6 + i * 12.5; if (u + 4 > w) break; f.box('metal', u, u + 4, 7.5, 12.4, 0, 0.5, L(rgb(64, 70, 76), 0, 0.3)), f.box('stone', u + 5, u + 9, 3, 6.5, 0, 1.2, L(rgb(166, 164, 158), 2, 1.1)); } backs(f, 0, w, 0.02, 3, Math.round(w / 6), 1.2, L(rgb(140, 138, 132), 1.2, 0.8)); camera(k, f, 4, 4.6), camera(k, f, w - 4, 4.6); }
  }
  k.roof('conc', W, Y, 0.9, 0.5, STONE, L(rgb(96, 112, 86), 2, 2));
  // the terrace over it: a long shed of green glass with arched heads against the tower, hedges
  const g = new Face(k, [4912, -903.5], [4860, -903.5]), a = g.len / 9;
  for (let i = 0; i < 9; i++) { g.part(i * a, (i + 1) * a).glass(0, a, Y, Y + 3.4, 0, { nu: 3, nv: 2, col: GREEN, line: 0.05, dark: false, use: 2 }); const P = arcOf(i * a, (i + 1) * a, Y + 3.4, 1.5, 6); for (let j = 0; j < 6; j++) k.quad('glass', g.at(P[j][0], P[j][1], 0), g.at(P[j + 1][0], P[j + 1][1], 0), g.at(P[j + 1][0], P[j + 1][1] + 1.2, -12), g.at(P[j][0], P[j][1] + 1.2, -12), { col: shade(GREEN, 1.1), aux: [0.03, 0.02, -1] }, [[j / 2, 0], [(j + 1) / 2, 0], [(j + 1) / 2, 4], [j / 2, 4]]); g.plate('glass', [...P], 0, 0.02, { col: GREEN, aux: [0, 0, -1] }, L(GREEN)); k.detail(() => { for (let j = 0; j < 6; j++) g.wire('metal', [[...P[j], 0.05], [...P[j + 1], 0.05]], 0.12, L(rgb(178, 190, 184))); g.box('metal', i * a - 0.07, i * a + 0.07, Y, Y + 3.4, -0.05, 0.1, L(rgb(178, 190, 184))); }); }
  k.detail(() => { const r = rng(5); for (let i = 0; i < 46; i++) k.shrub(4797 + (i % 23) * 2.3, Y - 0.1, -940.4 + (i > 22 ? 2.6 : 0) + r(), 1 + 0.5 * r(), 4200 + i); });
  for (let i = 0; i < 7; i++) k.pine(4800 + i * 7.6, Y - 0.9, -931 + (i % 3) * 7, 5.4 + (i % 3), 70 + i);
}

/** The way in: a long hall of clear glass set back under a lid of steel, a round drive's canopy on four posts, doors that turn. */
function entrance(k: Kit, f: Face, Y: number, lo: number) {
  const w = f.len, d = -3, h = 6.6, l = L(rgb(122, 104, 86), 1.2, 1.2);
  f.rect('stone', 0, w, h + 0.9, Y, 0, STONE), f.box('metal', 0, w, h, h + 0.9, d - 0.4, 0.3, L(rgb(70, 64, 58), 1.5, 0)), k.quad('conc', f.at(0, h, d), f.at(w, h, d), f.at(w, h, 0), f.at(0, h, 0), L(rgb(150, 140, 126), 1.2, 1.2)), f.rect('stone', 0, w, lo, 0.05, 0.05, l), k.quad('stone', f.at(0, 0.04, 0.05), f.at(w, 0.04, 0.05), f.at(w, 0.04, d), f.at(0, 0.04, d), L(rgb(140, 132, 120), 1.2, 1.2));
  const n = 9, s = w / n;
  for (let i = 0; i < n; i++) { const a = i * s + 0.1, b = (i + 1) * s - 0.1; i % 2 ? glass(f, a, b, 0.05, h, d, { nu: 4, nv: 2, col: rgb(70, 74, 72), line: 0.05, use: 2 }) : fitOut(k, f, a, b, 0.05, h, d, ['lobby'], 300 + i); k.detail(() => { f.frame({ u0: a, u1: b, y0: 0.05, y1: h }, d, 0.08, 0.12, L(rgb(132, 110, 76)), { u: [(a + b) / 2], y: [3.2] }); for (const u of [a + 1.4, b - 1.4]) f.box('lamp', u - 0.1, u + 0.1, h - 0.05, h - 0.01, -1.6, -1.4, { col: rgb(255, 222, 170) }, true), f.wash(u - 1, u + 1, h - 0.3, 1, d + 0.1, rgb(110, 84, 50)); }); f.box('stone', i * s - 0.35, i * s + 0.35, 0, h, -0.75, -0.05, l); }
  const c = w * 0.5; for (const u of [c - 4, c + 1.6]) door(k, f, u, u + 2.4, 0.05, 2.8, d + 0.06, { leaves: 2, col: rgb(132, 110, 76) });
  const y = Math.min(0, lo + 0.8);
  f.box('metal', c - 11, c + 11, 5.2, 5.9, -0.2, 9.4, L(rgb(96, 86, 74), 1.5, 1.5), true); for (const [u, e] of [[c - 9.6, 1.4], [c + 9.6, 1.4], [c - 9.6, 8.6], [c + 9.6, 8.6]]) { const p = f.xz(u, e); k.box('stone', p[0], y - 0.4, p[1], 0.5, 5.7, 0.5, 0, l); }
  f.letters('sogong_latteh', c, 6, 0.9, { col: rgb(198, 176, 128), d: 9.2, t: 0.14, day: 0.08, night: 1.3 });
  k.detail(() => { for (let i = 0; i < 8; i++) for (const e of [1.8, 4.6, 7.6]) f.box('lamp', c - 9.5 + i * 2.7, c - 9.3 + i * 2.7, 5.15, 5.19, e, e + 0.2, { col: rgb(255, 222, 170) }, true); });
}

/** The store of 1979 with its later fronts, the second tower of the hotel (1988, 35 storeys) standing on it. */
export function lattestore(k: Kit) {
  const T = groundFrom(STORE_ON), H = 54;
  const S: V2[] = [[4916, -907.5], [4949.9, -909.1], [4962.9, -908.7], [4962.6, -902.9], [4999.5, -902.2], [5003.9, -900.4], [5006.4, -896.2], [5007.1, -889.7], [5006.8, -876.3], [5005.8, -868.7], [5002.6, -853.8], [4939.4, -854.6], [4939.6, -866.4], [4916, -866.6]];
  for (const f of k.faces(S)) {
    const w = f.len, lo = Math.min(T(...f.a), T(...f.b)) - 0.8, north = f.n[1] < -0.8, east = f.n[0] > 0.8;
    if (w < 7 && f.a[0] > 4990) { corner(k, f, H, lo); continue; }
    if (w < 7) { f.rect('stone', 0, w, lo, 8, 0, TAN), f.rect('stone', 0, w, 8, H, 0, WHITE); continue; }
    if (!north && !east) { f.rect('stone', 0, w, lo, 0.02, 0, TAN), backs(f, 0, w, 0.02, 5, Math.max(2, Math.round(w / 5)), 1, TAN), f.rect('stone', 0, w, 5, H, 0, L(rgb(170, 166, 156), 2.4, 1.3)); continue; }
    const wide = w > 20;
    storeFoot(k, f, 0, w, lo, 880 + Math.round(f.a[0]), { sign: wide, portal: east && wide ? 0.55 : undefined });
    panels(k, f, 0, w, 12.6, H, { strips: wide ? (north ? [[w * 0.06, 4.4], [w * 0.72, 4.4]] : [[w * 0.12, 3.4], [w * 0.8, 3.4]]) : [], ad: wide ? [north ? 'so_ad2' : 'so_ad3', w * (north ? 0.2 : 0.3), w * (north ? 0.62 : 0.66), 22, north ? 40 : 44] : undefined }, 40 + Math.round(f.a[0]));
  }
  k.roof('conc', S, H, 1.1, 0.5, WHITE, L(rgb(94, 122, 96), 2, 2)), roofTop(k, S, H, H - 1.1, 54, {});
  for (let i = 0; i < 9; i++) k.box('metal', 4983 + (i % 3) * 5.4, H - 1.1, -893 + Math.floor(i / 3) * 9, 1.9, 2.6, 1.9, 0, L(rgb(170, 174, 170), 0.3, 0)), k.tube('metal', 4983 + (i % 3) * 5.4, -893 + Math.floor(i / 3) * 9, 1.4, H + 1.5, H + 2.2, L(rgb(70, 74, 76)), 12);
  // ---- the tower: rooms in pairs between beige ribs, ends like the bow of a ship with a deep dark line down them
  const Y = H, FH = 3.14, N = 22, top = Y + N * FH, TOP = top + 6.6, rib = L(rgb(178, 168, 148), 0, 3.14), E = L(rgb(180, 170, 150), 2.2, 1.57);
  const bow = (x: number, s: number): V2[] => Array.from({ length: 7 }, (_, i) => { const t = (i / 6) * 2 - 1; return [x + s * 3.6 * (1 - t * t), -892 + s * t * 10.6] as V2; });
  const R: V2[] = [...bow(4974.5, 1), ...bow(4920, -1)];
  for (const f of k.faces(R)) {
    const w = f.len;
    if (w > 30) {
      const north = f.n[1] < 0;
      rooms(f, 0.3, w - 0.3, Y, N, FH, 2.94, rib, 1988 + (north ? 1 : 0), { rib: 0.7, out: 0.45 });
      f.rect('stone', 0, w, top, TOP, 0, L(DARK)), f.box('stone', -0.1, w + 0.1, TOP - 1.3, TOP, 0, 0.55, E);
      for (let i = 0; i < 9; i++) { const a = 0.5 + (i * (w - 1)) / 9, b = a + (w - 1) / 9 - 0.7; f.glass(a, b, top + 0.6, TOP - 1.5, 0.4, { nu: 2, nv: 2, col: rgb(46, 50, 56), line: 0.05, use: 0 }), f.box('stone', b, b + 0.7, top, TOP - 1.3, 0, 0.55, E); }
      if (north) { f.rect('stone', 0, w, 41.5, Y, 0.55, L(rgb(168, 160, 142))); for (let i = 0; i < 9; i++) { const a = 0.5 + (i * (w - 1)) / 9, b = a + (w - 1) / 9 - 0.8; f.glass(a, b, 42.3, Y - 0.6, 0.6, { nu: 2, nv: 4, col: rgb(70, 88, 92), line: 0.06, use: 2 }); } }
      continue;
    }
    const mid = Math.abs(f.n[1]) < 0.12;
    f.rect('stone', 0, w, Y, TOP, 0, E);
    if (mid || Math.abs(f.n[1]) < 0.3) f.box('metal', f.n[1] * f.n[0] > 0 ? w - 0.5 : 0, f.n[1] * f.n[0] > 0 ? w : 0.5, Y, TOP - 3, 0, 0.06, L(rgb(58, 56, 52), 0, 3.14));
  }
  k.roof('conc', R, TOP, 1.4, 0.4, E), roofPlant(k, 4962, -892, TOP - 1.4, 16, 8, 5.4, 0, 90), k.box('conc', 4936, TOP - 1.4, -892, 7.6, 4, 7, 0, L(rgb(170, 164, 150), 2.4, 1.2)), k.box('conc', 4936, TOP + 2.6, -892, 7, 0.4, 7, 0, L(rgb(78, 116, 88), 3, 3), true), k.tube('metal', 4922, -892, 0.1, TOP, TOP + 9, STEEL, 6);
}
export const storefront = (k: Kit) => square(k, groundFrom(STORE_ON));

/** The round corner at the crossing: a bay of curved glass, a stage for a figure over the name, a lit screen bent round it, rings of glass at its head. */
function corner(k: Kit, f: Face, H: number, lo: number) {
  f.rect('stone', 0, f.len, lo, H - 7, 0, WHITE), f.rect('stone', 0, f.len, lo, 7, 0.06, TAN), f.glass(0, f.len, H - 7, H, 0, { nu: 3, nv: 3, col: rgb(84, 112, 104), line: 0.05, dark: false, use: 2 }), f.box('metal', 0, f.len, H, H + 0.4, -0.3, 0.3, STEEL), f.box('metal', 0, f.len, H - 7.3, H - 6.9, 0, 0.3, STEEL);
  if (f.n[0] < 0.55 || f.n[0] > 0.9) return;
  const c: V2 = [4999.2, -893.4], A = (t: number) => -2.35 + t * 1.9, P = (t: number, r: number): V2 => [c[0] + Math.cos(A(t)) * r, c[1] + Math.sin(A(t)) * r], N = 12, G = rgb(92, 122, 124);
  for (let i = 0; i < N; i++) {
    const F = (r: number, a = i / N, b = (i + 1) / N) => new Face(k, P(b, r), P(a, r)), g = F(8.9), w = g.len;
    for (let j = 0; j < 6; j++) g.glass(0, w, 11 + j * 5, 15.4 + j * 5, 0, { nu: 1, nv: 3, col: G, line: 0.045, dark: false, use: 2 }), g.box('metal', 0, w, 15.4 + j * 5, 16 + j * 5, -0.6, 0.15, STEEL);
    g.rect('metal', 0, w, 10.4, 11, 0.1, STEEL), g.glass(0, w, 1, 10.4, -0.3, { nu: 1, nv: 3, col: rgb(74, 88, 88), line: 0.05, use: 2 }), g.rect('stone', 0, w, lo, 1, 0, TAN);
    const s = F(9.9), p = k.page.at('so_led'), m = 30, h = 43, X = (q: number) => p.u1 - ((p.u1 - p.u0) * q) / N; // the screen
    k.quad('sign', s.at(0, m), s.at(s.len, m), s.at(s.len, h), s.at(0, h), { col: [1, 1, 1], aux: [0.9, 0, 0] }, [[X(i + 1), p.v0], [X(i), p.v0], [X(i), p.v1], [X(i + 1), p.v1]]);
    s.box('metal', 0, s.len, m - 0.8, m, -1, 0.06, STEEL), s.box('metal', 0, s.len, h, h + 0.5, -1, 0.06, STEEL);
  }
  const g = new Face(k, P(0.5 + 0.06, 9.1), P(0.5 - 0.06, 9.1)), u = g.len / 2; // the name, and a gilded tree on the stage over it
  g.box('metal', u - 2.9, u + 2.9, 10.3, 10.7, -0.4, 0.9, STEEL, true), g.letters('sogong_latte', u, 7.6, 1.5, { col: rgb(206, 208, 206), d: 0.3, t: 0.2, day: 0.12, night: 1.4 }), g.letters('sogong_lattedept', u, 6.8, 0.42, { col: rgb(206, 208, 206), d: 0.3, t: 0.1, day: 0.12, night: 1.4 });
  k.detail(() => { for (let i = 0; i < 26; i++) { const t = i / 26, r = 1.5 * (1 - t), a = i * 2.4, q = g.at(u + Math.cos(a) * r, 11 + t * 3.4, 0.35 + Math.sin(a) * r * 0.3); ball(k, 'metal', q, 0.2, L(rgb(176, 138, 70)), 6); } });
}

/** The square before the corner: the tree of steel balls on its mound of azaleas (not the real one's shape), pines, stone beds, steps, benches. */
function square(k: Kit, T: (x: number, z: number) => number) {
  const r = rng(77), P: V3[] = [], M = L(rgb(188, 192, 194)), c: V2 = [4978, -921];
  const bed: V2[] = Array.from({ length: 18 }, (_, i) => [c[0] + Math.cos(i * 0.349) * 9.5, c[1] + Math.sin(i * 0.349) * 5.6]), y = T(...c);
  k.ring('stone', bed, y - 1, y + 0.7, TAN), k.cap('conc', bed, y + 0.66, L(rgb(70, 58, 46)));
  k.detail(() => {
    for (let i = 0; i < 70; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.9; k.shrub(c[0] + Math.cos(a) * q * 9, y + 0.5 + (1 - q) * 1.2, c[1] + Math.sin(a) * q * 5.2, 0.8, 5100 + i); }
    for (let i = 0; i < 22; i++) { const q: V3 = [c[0] - 6 + 12 * r(), y + 2 + 5.6 * r(), c[1] - 2 + 4 * r()], s = 0.3 + 0.35 * r(); ball(k, 'metal', q, s, M, 9); const near = P.slice().sort((a, b) => Math.hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2]) - Math.hypot(b[0] - q[0], b[1] - q[1], b[2] - q[2])); for (const o of near.slice(0, 2)) k.bar('metal', q, o, 0.14, 0.14, M); if (i % 3 === 0) k.bar('metal', q, [q[0] - 0.6 + 1.2 * r(), q[1] + 1.6, q[2]], 0.16, 0.16, M); if (i < 5) k.bar('metal', q, [q[0], y + 0.8, q[2]], 0.18, 0.18, M); P.push(q); }
  });
  for (const [x, z, h, i] of [[4963, -917, 5.4, 4], [4991, -915, 5.8, 9], [4994, -924, 6.4, 12], [4956, -924, 6, 15]]) { const q = T(x, z), b: V2[] = Array.from({ length: 10 }, (_, j) => [x + Math.cos(j * 0.628) * 1.6, z + Math.sin(j * 0.628) * 1.6]); k.ring('stone', b, q - 0.5, q + 0.5, TAN), k.cap('conc', b, q + 0.46, L(rgb(70, 58, 46))), k.pine(x, q + 0.4, z, h, i); k.detail(() => { for (let j = 0; j < 7; j++) k.shrub(x + Math.cos(j * 0.9) * 1.1, q + 0.4, z + Math.sin(j * 0.9) * 1.1, 0.5, 5300 + i * 10 + j); }); }
  const e = new Face(k, [5009.3, -864], [5011, -880]); void e;
  for (const [x, z] of [[5011.2, -872], [5013, -880], [5014.6, -888]]) bollard(k, x, T(x, z), z);
}
export const unused: RGB = WIN;
void camera, planter, inset;
