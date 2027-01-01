// 을지로2가 네거리 (삼일대로 × 을지로): the towers at its corners. Measured on 360° street photographs of June 2025
// taken from four sides of the crossing and fitted together (tools/heroes/pano.py): docs/districts/euljiro.md.
import { fitOut } from '../../trades';
import { Face, rgb, type Hole, type Kit, type V2, type V3 } from '../../kit';
import { bankHall, camera } from '../ydp/fittings';
import { along, arc, column, curtain, DARK, doors, foyer, nameOf, roofGear, G, glassPlate, hedge, L, put, STEEL, sunk } from './parts';

/**
 * 을지로 79: a long bar of teal glass that ends at both sides in a prow of dark stone, split up its middle by a strip of
 * glass. Panes 1.74 m square, two to a storey. The long walls stop at 60.3 m; a dark roof leans back from there to 79 m,
 * and the glass of the slanting facets climbs with it to the stone.
 */
export function bankHead(k: Kit) {
  const c: V2[] = [[5363.7, -1000.4], [5353.15, -1009.6], [5348.8, -1013.6], [5348.75, -1018.1], [5353.25, -1022.4], [5362.2, -1032.6], [5419.8, -1034.7], [5429.4, -1025.1], [5434.25, -1021.55], [5434.2, -1017.0], [5429.9, -1012.85], [5421.0, -1002.7]];
  const F = (i: number, j: number) => new Face(k, c[i], c[j]);
  const TEAL = rgb(42, 76, 78), BLUE = rgb(52, 92, 106), stone = L(rgb(64, 59, 57), 1.2, 0.6), band = L(rgb(82, 78, 76), 2.4, 1.2), P = 1.74;
  const EAVE = 60.3, TOP = 79, FOOT = 6.96, rows = (EAVE - FOOT) / P;
  const long: V3[][] = [];
  // the two long walls, the lobby set back under the southern one behind round steel columns
  for (const [i, j] of [[0, 11], [6, 5]] as const) {
    const f = F(i, j), n = Math.round(f.len / P), s = i === 0;
    f.glass(0, f.len, FOOT, EAVE, 0, { nu: n, nv: Math.round(rows), col: TEAL, line: 0.045 });
    const a = 2 * (f.len / n), b = s ? f.len : f.len - a;
    f.glass(0, a, 0.3, FOOT, 0, { nu: 2, nv: 4, col: TEAL, line: 0.045, use: 0 });
    if (!s) f.glass(b, f.len, 0.3, FOOT, 0, { nu: 2, nv: 4, col: TEAL, line: 0.045, use: 0 });
    f.rect('stone', 0, a, 0, 0.3, 0.01, L(rgb(70, 72, 74), 1.2, 0));
    if (!s) f.rect('stone', b, f.len, 0, 0.3, 0.01, L(rgb(70, 72, 74), 1.2, 0));
    // under it
    const g = f.part(a, b, -4.6), warm = rgb(226, 206, 172);
    // (the bank's counters to the crossing, the rest of it the hall of the head office)
    const B0 = s ? g.len - 19 : 19, stl = { floor: rgb(150, 144, 134), wall: warm, ceil: rgb(190, 184, 172), panel: rgb(112, 96, 80), desk: rgb(70, 62, 56), seat: rgb(72, 88, 112), name: 'bankMark' };
    bankHall(k, g, s ? B0 : 0.05, s ? g.len - 0.05 : B0, 0.05, FOOT - 0.5, 0, { deep: 7, col: rgb(40, 84, 128), name: nameOf('bankMark'), atm: 4, right: !s, seed: s ? 5 : 9 });
    foyer(k, g, s ? 0.05 : B0 + 0.1, s ? B0 - 0.1 : g.len - 0.05, FOOT - 0.5, 0, 9, stl, s ? 6 : 10);
    curtain(k, g, 0, g.len, FOOT - 0.5, 0, { bay: 1.9, bars: [4.4], col: DARK, gates: [g.len * 0.3, g.len * 0.45, s ? g.len - 8 : 8], dark: 0.08 });
    for (const u of [5, g.len - 4]) camera(g, u, 5.4);
    k.detail(() => { for (let q = 0; q < 7; q++) { const p = f.xz(a + 4 + q * 6.9, -0.55); k.tube('stone', p[0], p[1], 0.45, 0.04, 0.55, L(rgb(92, 90, 88)), 14), k.shrub(p[0], 0.5, p[1], 0.56, 120 + q), k.shrub(p[0], 0.9, p[1], 0.36, 140 + q); } });
    g.wash(0, g.len, FOOT - 0.5, 3.4, 0.12, rgb(54, 46, 34));
    g.box('metal', 0, g.len, FOOT - 0.5, FOOT, -0.1, 0.02, L(rgb(70, 62, 56)));
    k.quad('metal', f.at(a, FOOT, -4.6), f.at(b, FOOT, -4.6), f.at(b, FOOT, 0), f.at(a, FOOT, 0), L(rgb(104, 88, 74), 1.74, 1.15));
    k.quad('stone', f.at(a, 0.04, 0), f.at(b, 0.04, 0), f.at(b, 0.04, -4.6), f.at(a, 0.04, -4.6), L(rgb(150, 146, 140), 0.9, 0.9));
    f.box('metal', a, b, FOOT - 0.12, FOOT + 0.06, -0.3, 0.05, L(rgb(70, 62, 56)));
    const wall = new Face(k, f.xz(a, -4.6), f.xz(a, 0));
    wall.glass(0, 4.6, 0, FOOT, 0, { nu: 3, nv: 4, col: TEAL, line: 0.045 });
    if (!s) new Face(k, f.xz(b, 0), f.xz(b, -4.6)).glass(0, 4.6, 0, FOOT, 0, { nu: 3, nv: 4, col: TEAL, line: 0.045 });
    const m = Math.floor((b - a) / 7.6);
    for (let q = 0; q <= m; q++) column(k, f.xz(b - 2.2 - q * 7.6 - (s ? 0 : 1), -1.4), 0.52, 0, FOOT);
    k.detail(() => {
      // lights sunk in the ceiling of it
      for (let u = a + 1.9; u < b - 1; u += 3.8) for (const d of [-1.1, -3.3]) k.box('lamp', f.xz(u, d)[0], FOOT - 0.03, f.xz(u, d)[1], 0.11, 0.02, 0.11, 0, L(rgb(236, 214, 170)), true);
    });
    long.push([f.at(0, EAVE, 0), f.at(f.len, EAVE, 0)]);
    if (s) put(f, 'bankLong', 1.75, 0.55, 0.34, { col: rgb(196, 170, 96), align: 'left', side: rgb(110, 90, 46), night: 0.5, d: 0.02, t: 0.03, fit: 3 });
    // the leaning roof over it
    const e = 9.3, W = i === 0 ? F(1, 0) : F(7, 6), E = i === 0 ? F(11, 10) : F(5, 4);
    const A = f.at(0, EAVE, 0), B = f.at(f.len, EAVE, 0), C = E.at(e, TOP, 0), D = W.at(W.len - e, TOP, 0), up: V3 = [f.n[0], 0.28, f.n[1]], N: [V3, V3, V3] = [up, up, up];
    k.tri('metal', A, B, C, band, undefined, N), k.tri('metal', A, C, D, band, undefined, N);
    // (what the roof leaves of the facets beside it: one skin with it)
    for (const [g, right] of [[E, true], [W, false]] as const) {
      const X = (u: number) => (right ? u : g.len - u), P3 = (u: number, y: number) => g.at(X(u), y, 0.04), T = (a: V3, b: V3, c: V3) => (right ? k.tri('metal', a, b, c, band, undefined, N) : k.tri('metal', a, c, b, band, undefined, N));
      T(P3(0, EAVE), P3(11.7, EAVE + 11.9), P3(e, TOP)), T(P3(11.7, EAVE + 11.9), P3(g.len, TOP), P3(e, TOP)), T(P3(11.7, EAVE + 11.9), P3(g.len, EAVE + 11.9), P3(g.len, TOP));
    }
    k.detail(() => f.box('metal', 0, f.len, EAVE - 0.05, EAVE + 0.12, -0.05, 0.1, L(rgb(48, 46, 46))));
  }
  // the four slanting facets; `r`: the stone is at their right end
  for (const [i, j, r] of [[11, 10, true], [1, 0, false], [5, 4, true], [7, 6, false]] as const) {
    const f = F(i, j), X = (u: number) => (r ? u : f.len - u), sl = 11.7, rise = (EAVE + 11.9 - EAVE) / sl;
    const front = i === 11, pw = sl / 7;
    // (its glass counted from the long wall's corner)
    const top = (u: number) => EAVE + rise * u;
    glassPlate(k, f, [[X(0), FOOT], [X(sl), FOOT], [X(sl), top(sl)], [X(0), EAVE]], 0, pw, P, i === 11 || i === 7 ? BLUE : TEAL, { line: 0.045, y0: FOOT });
    const cut = front ? pw * 3 : 0;
    const A = Math.min(X(cut), X(sl)), B = Math.max(X(cut), X(sl));
    f.glass(A, B, 0.3, FOOT, 0, { nu: Math.round((B - A) / pw), nv: 4, col: TEAL, line: 0.045 });
    f.rect('stone', A, B, 0, 0.3, 0.01, L(rgb(70, 72, 74), 1.2, 0));
    if (front) {
      const q = f.part(0, cut, -3.4);
      q.glass(-2, cut, 0, FOOT, 0, { nu: 4, nv: 3, col: rgb(58, 74, 76), line: 0.04, use: 2 });
      k.tri('metal', f.at(-3.2, FOOT, -4.6), f.at(cut, FOOT, 0), f.at(0, FOOT, 0), L(rgb(104, 88, 74), 1.74, 1.15));
      k.tri('metal', f.at(-3.2, FOOT, -4.6), f.at(cut, FOOT, -3.4), f.at(cut, FOOT, 0), L(rgb(104, 88, 74), 1.74, 1.15));
      new Face(k, f.xz(cut, -3.4), f.xz(cut, 0)).glass(0, 3.4, 0, FOOT, 0, { nu: 2, nv: 4, col: TEAL, line: 0.045 });
      f.box('metal', 0, cut, FOOT - 0.12, FOOT + 0.06, -0.3, 0.05, L(rgb(70, 62, 56)));
    }
    // the slot of louvres, the pier's flank
    const s0 = Math.min(X(sl), X(sl + 0.75)), s1 = Math.max(X(sl), X(sl + 0.75)), p0 = Math.min(X(sl + 0.75), X(f.len)), p1 = Math.max(X(sl + 0.75), X(f.len));
    f.rect('metal', s0, s1, 0, top(sl), -0.45, L(rgb(22, 23, 25), 0, 0.12));
    new Face(k, f.xz(s0, -0.45), f.xz(s0, 0)).rect('metal', 0, 0.45, 0, top(sl), 0, L(rgb(30, 31, 33)));
    new Face(k, f.xz(s1, 0), f.xz(s1, -0.45)).rect('metal', 0, 0.45, 0, top(sl), 0, L(rgb(30, 31, 33)));
    f.rect('stone', p0, p1, 0, top(sl), 0, stone);
  }
  // the prows: two piers and the strip of glass between them, folded outwards down its middle; a round hole over it
  for (const [i, j] of [[10, 9], [8, 7], [4, 3], [2, 1]] as const) {
    const f = F(i, j);
    f.rect('stone', 0, f.len, 0, TOP, 0, stone);
  }
  for (const [i, j] of [[9, 8], [3, 2]] as const) {
    const f = F(i, j), h = f.len / 2, mid = f.xz(h, 0), l = new Face(k, f.xz(0.02, -1.1), mid), r = new Face(k, mid, f.xz(f.len - 0.02, -1.1));
    for (const [g, side] of [[l, 0], [r, 1]] as const) {
      g.glass(0, g.len, 0.4, 72, 0, { nu: 1, nv: 41, col: BLUE, line: 0.05 });
      g.rect('stone', 0, g.len, 0, 0.4, 0, stone);
      g.rect('stone', 0, g.len, 72, TOP - 0.4, 0, L(rgb(176, 178, 178), 0, 0));
      const u = side ? g.len * 0.42 : g.len * 0.58;
      g.plate('metal', Array.from({ length: 18 }, (_, q) => [u + Math.cos((q / 9) * Math.PI) * 0.85, 75.6 + Math.sin((q / 9) * Math.PI) * 1.5] as V2), 0, 0.02, L(rgb(28, 30, 33)));
    }
    // the cheeks of the piers where the glass stands back
    new Face(k, f.xz(0, 0), f.xz(0, -1.1)).rect('stone', 0, 1.1, 0, TOP, 0, stone);
    new Face(k, f.xz(f.len, -1.1), f.xz(f.len, 0)).rect('stone', 0, 1.1, 0, TOP, 0, stone);
  }
  // roof
  const top: V2[] = [F(1, 0).xz(F(1, 0).len - 9.3), c[1], c[2], c[3], c[4], F(5, 4).xz(9.3), F(7, 6).xz(F(7, 6).len - 9.3), c[7], c[8], c[9], c[10], F(11, 10).xz(9.3)];
  k.roof('stone', top, TOP, 1.4, 0.5, band);
  k.detail(() => {
    const f = F(0, 11);
    for (let u = 9; u < 50; u += 5.2) {
      f.box('metal', u, u + 3.6, TOP - 1.4, TOP - 0.1, -18.5, -14.5, L(rgb(172, 175, 174), 0.2, 0));
      for (const e of [0.95, 2.65]) column(k, f.xz(u + e, -16.5), 0.72, TOP - 0.1, TOP + 0.15, L(DARK));
    }
  });
  roofGear(k, F(0, 11), TOP - 1.4, { house: [26, 33, -25, -19.5], tank: [38, -23], vents: [[12, -10], [16, -9], [44, -10]], duct: [12, 22, -24], units: [20, -11.5, 5] });
  // before the prow to the crossing: a court sunk below the street with its steps, railed in; three bowls of concrete with bright rims, a tree in each
  { const [x0, x1, z0, z1] = COURT, o: V2[] = [[x0, z0], [x1 - 2.5, z0], [x1, z0 + 2.5], [x1, z1 - 2.5], [x1 - 2.5, z1], [x0, z1]], rail = L(rgb(150, 154, 156));
    k.cap('conc', o, 0.03, L(rgb(58, 58, 56), 0.8, 0.8));
    for (const f of k.faces(o)) { if (Math.abs(f.a[0] - x0) < 0.1 && Math.abs(f.b[0] - x0) < 0.1) continue; f.box('stone', 0, f.len, 0, 0.28, -0.35, 0, L(rgb(112, 112, 108), 1.2, 0), true); k.detail(() => { f.box('metal', 0, f.len, 1.12, 1.17, -0.2, -0.14, rail, true), f.box('metal', 0, f.len, 0.34, 0.37, -0.19, -0.15, rail, true); for (let u = 0.07; u < f.len; u += 0.15) f.box('metal', u - 0.008, u + 0.008, 0.36, 1.13, -0.18, -0.16, L(rgb(120, 124, 126)), true); for (let u = 0; u <= f.len; u += f.len / Math.max(1, Math.round(f.len / 2))) f.box('metal', u - 0.03, u + 0.03, 0.28, 1.15, -0.2, -0.14, rail, true); }); }
    k.detail(() => { for (let i = 0; i < 9; i++) k.box('conc', x0 + 2.4 + i * 0.34, 0.032 + 0.004 * i, z1 - 2, 0.16, 0.012, 1.3, 0, L(rgb(132 - i * 7, 130 - i * 7, 124 - i * 7)), true); });
    for (const [x, z, r, h] of BOWLS) {
      const ring = (q: number, y: number, m = 20): V3[] => Array.from({ length: m }, (_, i) => [x + Math.cos((i / m) * 6.2832) * q, y, z + Math.sin((i / m) * 6.2832) * q]), prof = [[0.42, 0], [0.4, h * 0.45], [0.62, h * 0.68], [r * 0.62, h * 0.86], [r, h]] as V2[], cn = L(rgb(134, 128, 118));
      for (let j = 0; j + 1 < prof.length; j++) { const a = ring(...prof[j]), b = ring(...prof[j + 1]); for (let i = 0; i < 20; i++) { const n = (i + 1) % 20; k.quad('conc', a[n], a[i], b[i], b[n], cn); } }
      const a = ring(r + 0.02, h - 0.02), b = ring(r + 0.16, h + 0.12), c0 = ring(r - 0.06, h + 0.26), br = L(rgb(176, 180, 182));
      for (let i = 0; i < 20; i++) { const n = (i + 1) % 20; k.quad('metal', a[n], a[i], b[i], b[n], br), k.quad('metal', b[n], b[i], c0[i], c0[n], br); }
      k.cap('conc', c0.map((p) => [p[0], p[2]] as V2), h + 0.2, L(rgb(70, 66, 44))), k.pine(x, h + 0.15, z, 3.4 + r * 0.5, Math.round(x + z)), k.detail(() => { for (let i = 0; i < 6; i++) k.shrub(x + Math.cos(i * 1.05) * r * 0.6, h + 0.12, z + Math.sin(i * 1.05) * r * 0.6, 0.36, Math.round(x) + i); });
    } }
  // the bank's square badge on the pier to the crossing, and a sheet of advertising on the glass beside it
  const p = F(10, 9), a = F(11, 10);
  for (const [f, u] of [[p, 1.7], [F(8, 7), F(8, 7).len - 1.7]] as const) {
    f.box('metal', u - 2.1, u + 2.1, 71.2, 74.4, 0.12, 0.42, L(rgb(214, 217, 219)), true);
    f.rect('face', u - 1.95, u + 1.95, 71.35, 74.25, 0.43, G(rgb(38, 92, 142), 0.14, 0.8));
    f.plate('face', [[u - 1.95, 71.35], [u + 0.1, 71.35], [u + 0.75, 72.4], [u + 0.2, 73.1], [u + 0.55, 74.25], [u - 1.95, 74.25]], 0.43, 0.436, G(rgb(58, 134, 178), 0.14, 0.8), undefined, 'face');
    put(f, 'bankMark', u, 72.1, 1.35, { d: 0.44, t: 0.03, fit: 2.9 });
  }
  a.rect('metal', 1.4, 11.6, 38.3, 60.3, 0.1, L(rgb(198, 199, 200)));
  a.pic('euljiro_bankAd', 1.4, 11.6, 38.3, 60.3, 0.12, 0.1, 0, 'sign');
  // flag poles and the troughs of box hedge before the lobby
  const s = F(0, 11);
  hedge(k, s, 0.2, 3.4, 0.05, 0.75, 0.35, 11, L(rgb(120, 122, 120), 1.2, 0));
  k.detail(() => {
    for (const [i, q] of [0, 1.4, 2.8].entries()) {
      const x = a.xz(0.6 + q, 0.35);
      k.tube('metal', x[0], x[1], 0.05, 0, 11.5, L(STEEL), 8);
      const g = new Face(k, x, [x[0] - 1.9, x[1] + 0.25]);
      for (const e of [0, 1]) (e ? new Face(k, g.b, g.a) : g).rect('conc', 0.05, 1.75, 10, 11.2, 0, L([rgb(214, 214, 212), rgb(40, 78, 128), rgb(196, 200, 200)][i]));
    }
  });
}

/** The sunken court before its eastern prow (west, east, north, south edge), and the bowls in it: middle, radius of the rim, height. */
export const COURT = [5436.5, 5448.5, -1023, -1008] as const;
export const BOWLS: [number, number, number, number][] = [[5444.6, -1011.2, 1.5, 2.2], [5440.4, -1014.6, 1.25, 2], [5445, -1018.8, 1.9, 2.1]];

/**
 * 삼일대로 363: a tall office tower of pale panels made of two slabs slipped along each other, a round shaft of green glass in the
 * joint at each end. Ribbons of windows run round the slanting corners; the lower ten storeys are broader (40 m), with small
 * single windows at their corners; the ground floor stands back under them behind stout dark columns.
 */
export function officeTower(k: Kit) {
  const wall = L(rgb(166, 166, 160), 1.7, 0.86), cap = L(rgb(178, 176, 168), 1.7, 0), GL = rgb(66, 84, 98), GREEN = rgb(38, 78, 70), FH = 3.42, SLAB = 6.5, STEP = 40, TOP = 109, base = SLAB + 1.55;
  const floors = (y0: number, y1: number) => Array.from({ length: 26 }, (_, i) => base + i * FH).filter((y) => y >= y0 - 0.2 && y + 2 < y1);
  const ribbon = (f: Face, y0: number, y1: number, kind: 'round' | 'long' | 'edge' | 'low' | 'pair') => {
    const h: Hole[] = [];
    for (const y of floors(y0, y1)) {
      const a = y + 0.55, b = y + 2.25;
      if (kind === 'round') h.push({ u0: 0.35, u1: f.len - 0.12, y0: a, y1: b });
      else if (kind === 'edge') h.push({ u0: 0.5, u1: 1.9, y0: a, y1: b });
      else if (kind === 'pair') h.push({ u0: f.len / 2 - 0.9, u1: f.len / 2 - 0.06, y0: a, y1: b }, { u0: f.len / 2 + 0.06, u1: f.len / 2 + 0.9, y0: a, y1: b });
      else if (kind === 'low' && y > 24) h.push({ u0: 0.3, u1: f.len / 2 - 0.25, y0: a, y1: b }, { u0: f.len / 2 + 0.25, u1: f.len - 0.3, y0: a, y1: b });
      else if (kind === 'low') for (const u of [0.18, 0.5, 0.82]) h.push({ u0: f.len * u - (u === 0.5 ? 1 : 0.55), u1: f.len * u + (u === 0.5 ? 1 : 0.55), y0: a - 0.1, y1: b });
      else {
        const n = Math.max(1, Math.round(f.len / 6.2)), w = f.len / n;
        for (let i = 0; i < n; i++) h.push({ u0: i * w + 0.3, u1: (i + 1) * w - 0.3, y0: a, y1: b });
      }
    }
    return h;
  };
  const W = (f: Face, y0: number, y1: number, kind: Parameters<typeof ribbon>[3] | null, crown = false) => {
    const h = kind ? ribbon(f, y0, crown ? 99 : y1, kind) : [];
    if (crown) {
      // the plant floors: tall dark openings side by side
      const n = Math.max(2, Math.round((f.len - 0.6) / 1.25)), w = (f.len - 0.6) / n;
      for (let i = 0; i < n; i++) h.push({ u0: 0.3 + i * w + 0.12, u1: 0.3 + (i + 1) * w - 0.12, y0: 99.6, y1: 104.4 });
    }
    sunk(k, f, 'stone', y0, y1, h, wall, { col: GL, pw: 1.25, deep: 0.16, frame: null, flat: 37 });
  };
  // the two slabs, east and west of the shafts; `S` the end to 을지로 and `N` the one to 청계천 are the same turned round
  const up: V2[] = [[5441.3, -1069.4], [5443.4, -1070.3], [5448, -1075.8], [5447.7, -1117.5], [5443.1, -1122.4], [5434.3, -1122.4], [5433.2, -1119.6], [5431, -1119.6], [5430.9, -1118.15], [5428.3, -1118.2], [5422.75, -1112.25], [5423.3, -1068.75], [5428.9, -1063.15], [5438.2, -1063.5], [5438.3, -1066], [5440, -1068]];
  const F = (j: number, i: number) => new Face(k, up[i], up[j]);
  W(F(1, 0), STEP, TOP - 4, 'pair', false);
  W(F(2, 1), STEP, TOP - 4, 'round', true);
  W(F(3, 2), STEP, TOP - 4, 'long', true);
  W(F(4, 3), STEP, TOP - 4, 'round', true);
  W(F(5, 4), 0, TOP, null);
  W(F(9, 8), 0, TOP, null);
  W(F(10, 9), 0, TOP, 'round', false);
  W(F(11, 10), STEP, TOP, 'long', true);
  W(F(12, 11), 0, TOP, 'edge', true);
  W(F(13, 12), 0, TOP, null);
  for (const [i, j] of [[14, 13], [0, 15], [6, 5], [8, 7]] as const) F(i, j).rect('stone', 0, F(i, j).len, 0, i === 0 ? TOP - 4 : TOP, 0, wall);
  k.roof('stone', [up[0], up[1], up[2], up[3], up[4], [5434.3, -1122.4], [5434.3, -1069.4]], TOP - 4, 1.4, 0.5, cap);
  k.roof('stone', [up[5], up[6], up[7], up[8], up[9], up[10], up[11], up[12], up[13], up[14], up[15], [5438.2, -1069.4], [5434.3, -1069.4]], TOP, 1.4, 0.5, cap);
  new Face(k, [5434.3, -1069.4], [5434.3, -1122.4]).rect('stone', 0, 53, TOP - 4, TOP, 0, wall);
  k.box('stone', 5430, TOP - 1.4, -1092, 3.4, 5.2, 9, 0, wall);
  k.detail(() => {
    for (let i = 0; i < 6; i++) k.box('metal', 5440.5, TOP - 5.4, -1112 + i * 6.4, 2.2, 2.6, 2.4, 0, L(rgb(176, 178, 176), 0.2, 0)), column(k, [5440.5, -1112 + i * 6.4], 1.5, TOP - 2.8, TOP - 2.4, L(DARK));
    for (const [x, z] of [up[12], up[13], up[2]]) k.tube('metal', x, z, 0.05, TOP - 0.2, TOP + 2.2, L(STEEL), 6);
  });
  // the shafts of green glass: a white ring at every quarter of a storey
  for (const [c, a0] of [[[5439.75, -1066.9], 0.15], [[5432.7, -1120.6], 0.15 + Math.PI]] as [V2, number][]) {
    const p = arc(c, 1.5, a0 + 2.75, a0 - 1.25, 13);
    for (const g of along(k, p)) g.glass(0, g.len, 0.5, TOP - 1, 0, { nu: 1, nv: Math.round((TOP - 1.5) / 0.855), col: GREEN, line: 0.0118, dark: false, use: 0 });
    k.cap('stone', arc(c, 1.62, 0, Math.PI * 1.98, 16), TOP - 0.6, cap);
    for (const g of along(k, arc(c, 1.6, a0 + 2.75, a0 - 1.25, 13))) g.rect('stone', 0, g.len, TOP - 1, TOP - 0.6, 0, cap), g.rect('stone', 0, g.len, 0, 0.5, 0, cap);
    k.detail(() => {
      for (const g of along(k, p)) for (let y = 0.5 + 0.855; y < TOP - 1; y += 0.855) g.rect('metal', 0, g.len, y - 0.05, y + 0.05, 0.05, L(rgb(176, 182, 178)));
    });
  }
  // the broader foot to the east, over the pavement on columns; its middle floors set the same windows wider apart
  const e: V2[] = [[5441.55, -1069.2], [5444, -1069.15], [5449.7, -1075], [5449.35, -1118.3], [5443.8, -1124.05], [5434.35, -1124.1]];
  const E = along(k, e);
  for (const [i, g] of E.entries()) {
    if (i === 2) W(g, SLAB, STEP, 'long');
    else if (i === 0) W(g, SLAB, STEP, 'pair');
    else W(g, SLAB, STEP, i === 4 ? null : 'low');
    g.box('stone', 0, g.len, SLAB - 0.35, SLAB + 0.25, -0.4, 0.22, cap);
  }
  const back: V2[] = [[5441.55, -1080], [5434.35, -1080]];
  k.cap('stone', [...e, ...back.slice(1)], STEP, L(rgb(150, 148, 142), 1, 1));
  k.cap('metal', [...e, [5434.35, -1069.3]], SLAB - 0.33, L(rgb(146, 142, 134), 1.2, 1.2), true);
  k.cap('stone', [...e, [5434.35, -1069.3]], 0.05, L(rgb(126, 124, 120), 0.8, 0.8));
  const inner = along(k, [[5438.4, -1072.6], [5441.5, -1072.6], [5445.2, -1076.4], [5445, -1116.8], [5441.8, -1119.6]]);
  for (const [i, g] of inner.entries()) {
    fitOut(k, g, 0, g.len, 0.06, SLAB - 0.4, 0, i === 2 ? ['lobby', 'office', 'bank', 'cafe', 'lobby', 'office'] : ['lobby'], 20 + i, rgb(158, 152, 138));
    k.detail(() => {
      for (let u = 0; u <= g.len + 0.05; u += g.len / Math.max(1, Math.round(g.len / 2.1))) g.box('metal', u - 0.04, u + 0.04, 0, SLAB - 0.4, 0, 0.12, L(rgb(70, 72, 74)));
      g.box('metal', 0, g.len, 3.0, 3.12, 0, 0.14, L(rgb(70, 72, 74)));
    });
  }
  doors(k, inner[1], 0.6, 4.6, 0.06, 2.9, 0.02, 4);
  for (const z of [-1077.6, -1086, -1094.4, -1102.8, -1111.2]) column(k, [5447.9, z], 0.62, 0, SLAB, L(rgb(48, 46, 46)));
  for (const p of [[5444.2, -1072.3], [5443.6, -1121.2]] as V2[]) column(k, p, 0.62, 0, SLAB, L(rgb(48, 46, 46)));
  // the lower wing to the west
  const w: V2[] = [[5423.85, -1072.2], [5418.85, -1072.35], [5412.95, -1078.2], [5412.45, -1102.7], [5415.3, -1106], [5424.05, -1105.95]];
  for (const [i, g] of along(k, [...w]).map((f) => new Face(k, f.b, f.a)).entries()) {
    const h: Hole[] = ribbon(g, 6, 34, i === 2 ? 'long' : i === 1 || i === 3 ? 'low' : 'pair');
    const n = Math.max(2, Math.round(g.len / 1.5));
    for (let q = 0; q < n; q++) h.push({ u0: (q + 0.18) * (g.len / n), u1: (q + 0.82) * (g.len / n), y0: 35.6, y1: 38.4 });
    if (i === 2) h.push({ u0: 2, u1: 9, y0: 0.2, y1: 4 }, { u0: 11, u1: 21, y0: 0.2, y1: 4 });
    sunk(k, g, 'stone', 0, STEP, h, wall, { col: GL, pw: 1.25, deep: 0.16 });
  }
  k.roof('stone', w, STEP, 1.1, 0.4, cap);
  F(11, 10).rect('stone', 0, F(11, 10).len, 0, STEP, 0, wall);
  // seven big letters down the wall to the crossing, the screen folded round its corner, the office's name over the columns
  const s = F(13, 12);
  put(s, 'labour', s.len * 0.42, 84.6, 3.05, { col: rgb(52, 48, 58), side: rgb(40, 38, 44), day: 0, night: 0.05, down: 1.42, d: 0.35, t: 0.3 });
  const c = F(12, 11);
  for (const [g, u0, u1, id] of [[c, c.len - 4.5, c.len, 'euljiro_led1'], [s, 0, 4.7, 'euljiro_led2']] as [Face, number, number, string][]) {
    const a = Math.min(u0, u1), b = Math.max(u0, u1);
    g.box('metal', a, b, 31.2, 39.2, 0, 0.55, L(rgb(40, 38, 40)), true);
    g.pic(id, a + 0.12, b - 0.12, 31.35, 39.05, 0.57, 0.5, 0, 'sign');
  }
  put(E[2], 'labour', 4.4, SLAB + 0.75, 0.72, { col: rgb(244, 245, 244), d: 0.12 });
  put(E[2], 'jobs', 10.4, SLAB + 0.75, 0.6, { col: rgb(74, 110, 186), d: 0.12 });
}
