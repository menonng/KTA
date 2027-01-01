// 도렴동, over the street from the foreign ministry (docs/districts/gwanghwamun.md 8): the office house of pale piers, the tower of blue
// glass beside it, the church behind them. Fronts were laid flat from panoramas taken on the square on 2023-12-03 and read off in metres;
// what stands at the pavement comes from a drive along 사직로8길 in July 2018.
import { guest } from '../../indoors';
import { landFrom } from './ground';
import { CHURCH_ON, DORY_ON, POINT_ON } from './pavements';
import { Face, rgb, rng, shade, type Hole, type Kit, type V2 } from '../../kit';
import { bench as seat, pot, tree } from '../itaewon/extras';
import { rail } from '../itaewon/parts';
import { bankHall, camera, condenser, drain, gas, meters } from '../ydp/fittings';
import { back, BLACK, bollards, DARK, directory, easel, facing, fins, flat, front, G, L, notice, parlour, punched, roofPlant, soffit, STEEL, stoneFloor } from './lib';

/** A hedge clipped square in a low bed edged with brick, along the wall f. */
export function hedge(k: Kit, f: Face, u0: number, u1: number, d: number, seed: number, o: { w?: number; h?: number; kerb?: number; brick?: boolean; T?: (x: number, z: number) => number } = {}) {
  if (o.T && u1 - u0 > 7) { const n = Math.ceil((u1 - u0) / 6), p = (u1 - u0) / n; for (let i = 0; i < n; i++) hedge(k, f, u0 + i * p, u0 + (i + 1) * p, d, seed + i * 20, o); return; }
  const w = o.w ?? 1, h = o.h ?? 1.25, q = f.xz((u0 + u1) / 2, d + w / 2), y = o.T ? o.T(q[0], q[1]) : 0, b = y + (o.kerb ?? 0.35);
  k.detail(() => {
    f.box(o.brick === false ? 'stone' : 'brick', u0, u1, y - 0.3, b, d, d + w, o.brick === false ? L(rgb(150, 147, 139), 1, 0) : L(rgb(112, 72, 60), 0.21, 0.07, 2), true);
    f.box('conc', u0 + 0.16, u1 - 0.16, b, b + 0.03, d + 0.14, d + w - 0.14, L(rgb(76, 64, 50)), true);
    const r = Math.min(0.62, h * 0.55), n = Math.max(1, Math.round((u1 - u0 - 0.4) / (r * 1.15)));
    for (let i = 0; i < n; i++) { const p = f.xz(u0 + 0.2 + ((i + 0.5) * (u1 - u0 - 0.4)) / n, d + w / 2); k.shrub(p[0], b - 0.02, p[1], r * (0.96 + ((i * 7) % 5) * 0.03), seed + i); if (h > 1.05) k.shrub(p[0], b + h * 0.42, p[1], r * 0.86, seed + 300 + i); }
  });
}

/**
 * The office house (새문안로5길 37): twelve storeys, 45.2 m; pale piers 1.7 m wide and 3.32 m apart run from the pavement to the roof with
 * dark windows half a metre deep between them, the corners blank; on the roof a pale house of plant with black openings.
 */
export function doryeomHouse(k: Kit) {
  const T0 = landFrom(DORY_ON), ring: V2[] = [[4310.8, -1778], [4291.5, -1777.65], [4288.2, -1842.05], [4307.4, -1843]];
  const pale = L(rgb(178, 171, 154), 1.7, 3.5), dim = L(rgb(138, 132, 118), 1.7, 3.5), dark = L(rgb(46, 50, 54), 1.6, 0), glass = rgb(34, 42, 49), T = 45.2, top = 44.6, F = 5.2, fh = (top - F) / 11, D = -0.55;
  for (const f of k.faces(ring)) {
    const W = f.len, east = f.n[0] > 0.9, north = f.n[1] < -0.9, seen = east || north, c = W > 40 ? 4.5 : 2.2, n = W > 40 ? 17 : 5, p = (W - 2 * c + 1.65) / n, w = p - 1.67, U = Array.from({ length: n }, (_, i) => c + i * p);
    // the blank corners and the piers between the windows
    f.rect('stone', 0, c, 0, T, 0, pale), f.rect('stone', W - c, W, 0, T, 0, pale), f.rect('stone', c, W - c, top, T, 0, pale);
    for (let i = 0; i < n - 1; i++) f.rect('stone', U[i] + w, U[i + 1], 0, top, 0, pale);
    for (const u of U) {
      k.quad('stone', f.at(u, 0, 0), f.at(u, 0, D), f.at(u, top, D), f.at(u, top, 0), dim), k.quad('stone', f.at(u + w, 0, D), f.at(u + w, 0, 0), f.at(u + w, top, 0), f.at(u + w, top, D), dim), k.quad('stone', f.at(u, top, D), f.at(u + w, top, D), f.at(u + w, top, 0), f.at(u, top, 0), dim);
      for (let j = 0; j < 11; j++) {
        const y = F + j * fh;
        f.glass(u, u + w, y - 0.35, y + 0.55, D + 0.03, { nu: 2, nv: 1, col: rgb(26, 30, 34), line: 0.011, use: -1 });
        f.glass(u, u + w, y + 0.55, y + fh - 0.35, D, { nu: 2, nv: 1, col: glass, line: seen && j < 3 ? 0.035 : 0.011, use: 0 });
        if (seen && j < 3) k.detail(() => f.box('metal', u, u + w, y + 1.15, y + 1.2, D, D + 0.05, L(rgb(96, 100, 102))));
      }
      f.rect('metal', u, u + w, top - 0.5, top, D + 0.04, dark);
    }
    // the small windows of the stairs at the corner to the north, the name down it, letter by letter
    if (east) {
      k.detail(() => { for (let j = 1; j < 10; j++) { const h: Hole = { u0: W - 1.75, u1: W - 0.9, y0: F + j * fh + 0.7, y1: F + j * fh + 1.6 }; f.box('metal', h.u0 - 0.05, h.u1 + 0.05, h.y0 - 0.05, h.y1 + 0.05, 0, 0.05, L(rgb(120, 116, 104))), f.glass(h.u0, h.u1, h.y0, h.y1, 0.055, { nu: 1, nv: 1, col: glass, line: 0.03, use: -1 }); } });
      f.letters('mo_dory', W - 3.35, 43.2, 1.15, { col: rgb(52, 60, 76), side: rgb(40, 44, 52), d: 0.04, t: 0.12, down: 2.05, day: 0.02, night: 0.7 });
    }
    // ---- the foot
    if (!seen) { for (let i = 0; i < n; i++) { f.rect('metal', U[i], U[i] + w, 0, 1, D + 0.05, L(rgb(120, 116, 104), 1.6, 0)), f.glass(U[i], U[i] + w, 1, F - 0.5, D, { nu: 1, nv: 2, col: glass, line: 0.04, use: 0 }); } drain(f, 0.5, 0, T, 0, rgb(150, 142, 120), 0.08), drain(f, W - 0.5, 0, T, 0, rgb(150, 142, 120), 0.08), meters(f, 1, 1.3, 4); for (let i = 0; i < 6; i++) condenser(f, c + 1.7 + w + (i % 3) * p * 2, 0.1 + Math.floor(i / 3) * 1.2, 0.02, true); continue; }
    const q0 = c - 0.3, q1 = W - c + 0.3, g = f.part(0, W, D), red = rgb(52, 84, 124);
    if (north) {
      // the bank: its hall along the whole north side
      bankHall(k, g, q0, q1, 0.15, F - 0.55, 0, { deep: 9, col: red, atm: 3.2, seed: 81, name: 'bank' });
      for (let i = 0; i < n; i++) g.pane(U[i], U[i] + w, 0.15, F - 0.5, 0, 0.14, 1.1), front(g, U[i], U[i] + w, 0.15, F - 0.5, 0, { step: w, transom: 2.6, doors: i === 1 ? [U[1] + 0.05] : [], dw: w - 0.1, col: rgb(74, 76, 78) });
      f.box('metal', U[1] - 0.2, U[4] + w + 0.2, 3.5, 4.35, 0.02, 0.2, L(rgb(34, 62, 84)), true), f.letters('bank', (U[1] + U[4] + w) / 2, 3.68, 0.48, { col: rgb(196, 200, 200), d: 0.2, t: 0.05, day: 0.1, night: 1.1 });
      hedge(k, f, 2, W - 0.5, 2.6, 900, { h: 1.05, T: T0 });
    } else {
      // from the south: tea and cakes, the way in, offices, a shop, rooms to let
      const R: [number, number, 'cakes' | 'lobby' | 'desk' | 'soap' | 'choc'][] = [[0, 2, 'cakes'], [2, 5, 'desk'], [5, 9, 'lobby'], [9, 12, 'desk'], [12, 14, 'lobby'], [14, 17, 'desk']];
      R.forEach(([a, b, t], i) => parlour(k, g, [U[a] - 0.3, U[b - 1] + w + 0.3, 0.15, F - 0.55], 0, 6.5, t, 820 + i));
      for (let i = 0; i < n; i++) {
        const way = i === 6 || i === 7, door = way || i === 1 || i === 10 || i === 13;
        g.pane(U[i], U[i] + w, 0.15, F - 0.5, 0, 0.14, 1.1), front(g, U[i], U[i] + w, 0.15, F - 0.5, 0, { step: w, transom: 2.5, doors: door ? [U[i] + 0.04] : [], dw: w - 0.08, sill: door ? undefined : 0.5, col: rgb(74, 76, 78) });
        if (i % 3 === 0 && !door) notice(f, U[i] + 0.2, 1.3, 0.4, 0.6, D);
      }
      f.box('metal', U[5] - 0.5, U[8] + w + 0.5, 4.2, 4.65, 0, 2.6, L(rgb(92, 92, 88), 1.5, 0), true), soffit(f, U[5], U[8] + w, 4.2, 1.5, 7, { wall: 0.02, fall: 3.2 });
      f.letters('mo_dory', (U[5] + U[8] + w) / 2, 4.75, 0.5, { col: rgb(60, 62, 66), d: 2.4, t: 0.08, day: 0.02, night: 0.9 });
      for (const [s, u, col] of [['gb_tea', (U[0] + U[1] + w) / 2, rgb(206, 196, 172)], ['gb_soap', (U[9] + U[11] + w) / 2, rgb(190, 196, 184)], ['gb_tax', (U[12] + U[13] + w) / 2, rgb(206, 182, 140)]] as const) f.box('metal', u - 3.2, u + 3.2, 3.7, 4.4, 0.02, 0.18, L(rgb(48, 50, 52)), true), f.letters(s, u, 3.88, 0.36, { col, d: 0.18, t: 0.05, day: 0.05, night: 1.1 });
      directory(f, U[8] + w + 0.25, U[8] + w + 1.45, 1.1, 2.9, 0.02, 12);
      // the court before it: hedge and trees on the kerb's side, the arched roof over the stairs to the shops below
      for (const [a, b] of [[5, 13], [15, 26], [47.5, 57.5]]) hedge(k, f, a, b, 7.2, 930 + a, { h: 0.95, T: T0 });
      const s0 = W - 5.6, s1 = W - 1.6, a0 = 3.4, a1 = 6.1, green = L(rgb(50, 84, 70));
      k.detail(() => {
        const A = (t: number): [number, number] => [a0 + 0.1 + (a1 - a0 - 0.2) * (0.5 - 0.5 * Math.cos(t)), 2.35 + Math.sin(t) * 0.95], P = (u: number, t: number) => { const [d, y] = A(t); return f.at(u, y, d); };
        for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI, v = ((i + 1) / 8) * Math.PI, l = { col: rgb(70, 104, 92), aux: [0.02, 0.02, -1] as [number, number, number] }; k.quad('glass', P(s0, t), P(s0, v), P(s1, v), P(s1, t), l), k.quad('glass', P(s0, v), P(s0, t), P(s1, t), P(s1, v), l); }
        for (let j = 0; j < 6; j++) { const u = s0 + ((s1 - s0) * j) / 5; for (let i = 0; i < 8; i++) k.bar('metal', P(u, (i / 8) * Math.PI), P(u, ((i + 1) / 8) * Math.PI), 0.07, 0.07, green); for (const d of [a0 + 0.1, a1 - 0.1]) k.bar('metal', f.at(u, 0, d), f.at(u, 2.35, d), 0.08, 0.08, green); }
        for (const d of [a0, a1]) f.box('stone', s0, s1, 0, 0.9, d, d + 0.12, L(rgb(150, 147, 138), 1, 0.9), true);
        // the steps going down: dark treads under the roof
        for (let i = 0; i < 9; i++) f.box('stone', s1 - 0.62 - i * 0.42, s1 - 0.2 - i * 0.42, 0.01, 0.03, a0 + 0.15, a1 - 0.05, L(shade(rgb(120, 118, 112), 1 - i * 0.1)), true);
      });
      const m = new Face(k, f.xz(s1, a1), f.xz(s1, a0));
      k.detail(() => { m.box('metal', 0.1, m.len - 0.1, 2.35, 2.95, 0.02, 0.1, green, true), m.letters('mo_dory2', m.len / 2, 2.52, 0.24, { col: rgb(206, 206, 196), d: 0.1, t: 0.03, day: 0.05, night: 1 }); });
      // round lamps on posts
      for (const u of [14, 27, 41, 58.2]) { const q = f.xz(u, 7.7), g0 = T0(q[0], q[1]); k.tube('metal', q[0], q[1], 0.06, g0 - 0.1, g0 + 3.3, L(rgb(70, 76, 74)), 8); k.detail(() => { const r = 0.24; for (let i = 0; i < 8; i++) for (let j = -2; j < 2; j++) { const P = (a: number, b: number): [number, number, number] => [q[0] + Math.cos(a) * Math.cos(b) * r, g0 + 3.5 + Math.sin(b) * r, q[1] + Math.sin(a) * Math.cos(b) * r], a = i * 0.7854, b = j * 0.7854; k.quad('face', P(a + 0.7854, b), P(a, b), P(a, b + 0.7854), P(a + 0.7854, b + 0.7854), G(rgb(214, 212, 198), 0.1, 1.5)); } }); }
      seat(k, f, 29, 31, 7.3, T0(...f.xz(30, 7.5))), seat(k, f, 44, 46, 7.3, T0(...f.xz(45, 7.5))), easel(f, U[1] - 1, 1.5, 'gb_cake');
      bollards(f, [32.5, 34.5, 36.5, 38.5, 40.5], 8.2);
      k.detail(() => { for (const [u, d, a] of [[15, 2.4, 1.5], [26, 3.5, 4.4], [27, 3.6, 1.2], [47, 2.2, 3]]) { const q = f.at(u, 0, d); guest(k, q[0], q[1], q[2], a, false, rgb(70, 74, 84), rgb(26, 23, 22), 0.3); } });
    }
    for (let i = 0; i < n; i += 3) f.wash(U[i] + w, U[i] + w + 1.67, 0.3, 6, 0.02, rgb(46, 42, 32));
    camera(f, 0.6, 4, 0), camera(f, W - 0.6, 4, 0);
  }
  flat(k, ring, T, 0.9, 0.35, pale);
  k.ring('stone', back(ring, -0.02), -1.2, 0.12, L(rgb(112, 108, 98), 1.7, 0));
  // the house of plant on the roof, black openings in it; two chillers' round mouths; the lift head
  const e = facing(k, ring, 1, 0), p0 = T - 0.9, pw = L(rgb(178, 172, 152), 1.7, 1.5);
  e.box('stone', 25, 51, p0, 48.6, -9, -0.8, pw, true);
  for (const [a, b] of [[25.5, 28], [29, 31.7], [40.4, 43], [44, 46.5]]) e.rect('metal', a, b, 45.6, 47.9, -0.79, L(rgb(30, 33, 36), 0.2, 0)), k.detail(() => { for (let y = 45.7; y < 47.9; y += 0.3) e.box('metal', a, b, y, y + 0.07, -0.79, -0.7, L(rgb(64, 68, 70))); });
  e.box('stone', 33, 40, 48.6, 50.4, -8, -2.5, pw, true);
  roofPlant(k, e, 5, 23, -15, -5, p0, 815, 2.6);
  for (const d of [-9, -13.5]) { const q = e.xz(14.5, d - 3); k.detail(() => { k.tube('metal', q[0], q[1], 1.5, p0, p0 + 2.6, L(rgb(168, 172, 170), 0.3, 0), 16), k.tube('metal', q[0], q[1], 1.1, p0 + 2.6, p0 + 2.75, L(BLACK), 16); }); }
  rail(k, e, [[1, T - 0.9, -1], [24, T - 0.9, -1]], 1.1, L(STEEL));
  k.detail(() => { for (const [u, h] of [[3, 5], [28, 3.4]] as const) { const q = e.xz(u, -5); k.tube('metal', q[0], q[1], 0.06, p0, p0 + 4 + h, L(rgb(180, 182, 182)), 6); } });
}

/**
 * The tower of blue glass (새문안로5길 31, 2013): twenty storeys, 88.7 m, in plan a wedge that narrows to the south. Fins of grey metal 1.5 m
 * apart hang before the glass from 16.8 to 73.2 m, cut by dark belts after two, three, four and five storeys; over them smooth glass with the
 * name in it, and a bay of it that hangs down a storey lower to the east.
 */
export function pointTower(k: Kit) {
  const T0 = landFrom(POINT_ON), ring: V2[] = [[4287.5, -1764.6], [4287.5, -1757.5], [4313.5, -1711.5], [4327.9, -1716.8], [4321.8, -1766.2]];
  const blue = rgb(50, 82, 116), sky = rgb(62, 98, 130), band = L(rgb(52, 58, 66), 3, 0), fin = L(rgb(134, 138, 142)), belts = [16.8, 24.7, 36.9, 53.1, 73.2], T = 88.7, B = 5.2;
  for (const f of k.faces(ring)) {
    const W = f.len, east = f.n[0] > 0.9, n = Math.max(1, Math.round(W / 1.5)), p = W / n;
    const s0 = east ? Math.round(29.5 / p) * p : -9, s1 = east ? s0 + 3 * p : -9;
    for (let b = 0; b < 4; b++) {
      const y0 = belts[b], y1 = belts[b + 1], m = [2, 3, 4, 5][b], fh = (y1 - y0) / m;
      f.glass(0, W, y0, y1, -0.02, { nu: n, nv: m, col: blue, line: 0.011, use: 0 });
      for (let j = 1; j < m; j++) k.detail(() => f.box('metal', 0, W, y0 + j * fh - 0.06, y0 + j * fh + 0.06, -0.02, 0.05, band));
      for (const [a, c] of east && b === 3 ? [[0, s0], [s1, W]] : [[0, W]]) f.box('metal', a, c, y1 - 0.38, y1 + 0.38, -0.02, 0.4, band, true);
      // (the fins leave out the hanging bay)
      for (let i = 0; i <= n; i++) { const u = Math.min(Math.max(i * p - 0.11, 0), W - 0.22), h = east && b === 3 && u > s0 - 0.2 && u < s1 + 0.1 ? 68.4 : y1; fins(f, 'metal', u, 1, 1, 0.22, y0, h, -0.02, 0.34, fin); }
    }
    f.box('metal', 0, W, belts[0] - 0.3, belts[0] + 0.25, -0.02, 0.34, band, true);
    // smooth glass over them: three storeys and a half, then the parapet's own, clear
    f.glass(0, W, 73.45, 87.25, 0.02, { nu: n, nv: 7, col: sky, line: 0.011, use: 0 });
    f.glass(0, W, 87.25, T, 0.02, { nu: n, nv: 1, col: rgb(96, 128, 150), line: 0.02, use: -1 }), f.box('metal', 0, W, T, T + 0.08, -0.1, 0.1, L(rgb(140, 150, 156)), true);
    if (east) {
      f.box('metal', s0, s1, 68.15, 68.4, 0, 0.75, band, true), f.glass(s0, s1, 68.4, 87.25, 0.75, { nu: 3, nv: 5, col: sky, line: 0.03, use: 0 });
      for (const [u, s] of [[s0, 1], [s1, -1]] as const) { const P = [f.at(u, 68.4, 0), f.at(u, 68.4, 0.75), f.at(u, 87.25, 0.75), f.at(u, 87.25, 0)]; if (s < 0) P.reverse(); k.quad('glass', P[0], P[1], P[2], P[3], { col: shade(sky, 0.8), aux: [0.02, 0.02, -1] }); }
      k.cap('metal', [f.xz(s0, 0), f.xz(s1, 0), f.xz(s1, 0.75), f.xz(s0, 0.75)], 87.25, band);
      f.letters('mo_point', 2.4, 84.9, 1.75, { col: rgb(196, 202, 206), side: rgb(120, 126, 132), d: 0.25, t: 0.16, align: 'left', day: 0.04, night: 1.5, fit: 15 }), f.letters('mo_point2', 18.2, 85.05, 1.35, { col: rgb(196, 202, 206), side: rgb(120, 126, 132), d: 0.25, t: 0.16, align: 'left', day: 0.04, night: 1.5, fit: 8.6 });
    }
    // ---- below the fins: three storeys of clear glass, the pavement storey drawn in behind round piers
    const south = f.n[1] > 0.75 && !east, D = -3, g = f.part(0, W, D);
    f.glass(0, W, B, belts[0] - 0.3, -0.5, { nu: n, nv: 3, col: rgb(58, 80, 96), line: east ? 0.03 : 0.011, use: 0 }), f.box('metal', 0, W, B - 0.5, B, -0.55, 0.1, band, true);
    k.cap('metal', [f.xz(0, -0.5), f.xz(W, -0.5), f.xz(W - 2.9, D), f.xz(2.9, D)], B - 0.5, L(rgb(150, 152, 150), 1.5, 1.5), true);
    for (let u = 1.4; u < W - 1; u += (W - 2.8) / Math.max(1, Math.round((W - 2.8) / 9))) { const q = f.xz(Math.min(u, W - 1.4), -1.1); k.tube('stone', q[0], q[1], 0.42, 0, B - 0.5, L(rgb(140, 138, 132), 1.3, 1.2), 16); }
    if (W < 9 || south) { g.rect('stone', 2.9, W - 2.9, 0, B - 0.5, 0, L(rgb(116, 116, 112), 1.2, 0.6)); continue; }
    const a = 3, z = W - 3, L0 = z - a, k0 = a + L0 * 0.36, k1 = a + L0 * 0.66, c1 = B - 0.55;
    if (east) parlour(k, g, [a, a + L0 * 0.18, 0.12, c1], 0, 6, 'choc', 840), parlour(k, g, [a + L0 * 0.18 + 0.15, k0 - 0.1, 0.12, c1], 0, 6.5, 'cakes', 841), parlour(k, g, [k0 + 0.1, k1 - 0.1, 0.12, c1], 0, 8, 'lobby', 842), parlour(k, g, [k1 + 0.1, z, 0.12, c1], 0, 6.5, 'soap', 843);
    else parlour(k, g, [k0 + 0.1, k1 - 0.1, 0.12, c1], 0, 5.5, 'lobby', 846);
    const mid = (k0 + k1) / 2;
    for (const [q0, q1, D0] of [[a, k0, [a + 1.5, k0 - 4]], [k0, k1, east ? [mid - 3, mid - 1, mid + 1] : [mid - 1]], [k1, z, [k1 + 2]]] as [number, number, number[]][]) if (!east && q0 !== k0) g.rect('stone', q0, q1, 0, 0.9, 0, L(rgb(96, 96, 92), 1.2, 0)), g.glass(q0, q1, 0.9, c1, 0, { nu: Math.round((q1 - q0) / 1.6), nv: 2, col: rgb(50, 62, 70), line: 0.04, use: 0 }); else g.pane(q0, q1, 0.12, c1, 0, 0.1, 1.15), front(g, q0, q1, 0.12, c1, 0, { doors: D0, transom: 2.7, step: 1.5, col: rgb(60, 62, 66) });
    soffit(f, 3, W - 3, B - 0.51, -1.9, Math.round(W / 4), { wall: D + 0.05, fall: 3.6 });
    if (east) {
      // the dark stone frame of the door and its sign, the shops' signs on the glass above, green before it all
      g.box('stone', k0 - 0.2, k0 + 1.6, 0, c1, 0, 0.5, L(rgb(70, 70, 70), 0.9, 1.2), true), g.box('stone', k1 - 1.6, k1 + 0.2, 0, c1, 0, 0.5, L(rgb(70, 70, 70), 0.9, 1.2), true);
      f.box('metal', mid - 4.6, mid + 4.6, 5.3, 5.55, -0.4, 2.2, L(rgb(70, 74, 78), 1.5, 0), true), f.letters('mo_point', mid, 5.7, 0.62, { col: rgb(190, 192, 190), d: 2, t: 0.1, day: 0.02, night: 1.1 });
      for (const [s, u] of [['gb_deli', 8], ['gb_forest', 15.5], ['gb_lounge', 41]] as const) f.box('metal', u - 2.6, u + 2.6, 5.9, 6.75, -0.48, -0.28, L(rgb(38, 40, 44)), true), f.letters(s, u, 6.12, 0.42, { col: rgb(206, 200, 184), d: -0.28, t: 0.05, day: 0.05, night: 1.2 });
      for (const [u, v] of [[4, 13], [33.5, 46]]) hedge(k, f, u, v, 0.5, 960 + u, { brick: false, h: 0.8, w: 0.95, kerb: 0.42, T: T0 });
      for (const u of [14.5, 31.8]) { const q = f.xz(u, 1); pot(k, q[0], 0, q[1], 0.45, 0.7, 980 + Math.round(u)); }
      bollards(f, [17, 19, 21, 23.6, 26, 28, 30], 1.6), easel(f, 15.5, 0.8, 'gb_choc');
      k.detail(() => { for (const [u, d, t] of [[19, -1.8, 1.4], [25, 0.8, 4.3], [39, -1.9, 0.3]]) { const q = f.at(u, 0, d); guest(k, q[0], q[1], q[2], t, false, rgb(52, 62, 84), rgb(26, 23, 22), 0.3); } });
    } else { camera(g, a + 1, 3.8, 0.02), notice(g, a + 3, 1.3, 0.5, 0.7, 0.01), gas(g, z - 0.3, 1, 3, 0.02); }
  }
  k.ring('stone', ring, -1.2, 0.1, L(rgb(132, 131, 126), 0.9, 0)), k.cap('stone', ring, 0.1, L(rgb(132, 131, 126), 0.9, 0.9)), k.cap('metal', back(ring, 2.9), B - 0.5, L(rgb(150, 152, 150), 1.5, 1.5), true);
  // ---- the roof: a walk behind the glass, the plant's house with the landing circle, a planted strip to the south-east
  flat(k, back(ring, 0.12), 87.25, 0.5, 0.3, band, 'metal');
  const e = facing(k, ring, 1, 0), y = 86.75, hs = L(rgb(112, 118, 116), 1.5, 1.5);
  e.box('metal', 17, 43, y, y + 3.6, -14.5, -7, hs, true), e.box('conc', 33, 42, y + 3.6, y + 3.72, -14.4, -7.1, L(rgb(70, 100, 82)), true);
  k.detail(() => {
    const c = e.xz(37.5, -10.75), R = (r: number) => Array.from({ length: 24 }, (_, i) => [c[0] + Math.cos(i * 0.2618) * r, c[1] + Math.sin(i * 0.2618) * r] as V2);
    k.cap('conc', R(3.4), y + 3.74, L(rgb(186, 186, 178)), false, [R(2.9)]);
    for (const [a, b, c2, d] of [[36.5, 36.8, -12, -9.5], [38.2, 38.5, -12, -9.5], [36.8, 38.2, -10.9, -10.6]]) k.cap('conc', [e.xz(a, c2), e.xz(b, c2), e.xz(b, d), e.xz(a, d)], y + 3.74, L(rgb(186, 186, 178)));
    for (let i = 0; i < 5; i++) { const q = e.xz(19 + i * 1.9, -5.4); k.tube('metal', q[0], q[1], 0.7, y, y + 1.9, L(rgb(178, 180, 176), 0.3, 0), 12), k.tube('metal', q[0], q[1], 0.5, y + 1.9, y + 2, L(BLACK), 12); }
    for (let i = 0; i < 9; i++) { const q = e.xz(3 + i * 1.35, -2.8 - (i % 2) * 1.3); k.shrub(q[0], y, q[1], 0.6, 990 + i); }
    e.box('metal', 2, 46, y, y + 0.16, -1.2, -0.9, L(STEEL), true);
  });
  // ---- the low part to the south: three storeys of eating-houses under a deck, a glass lid over the stairs down beside it
  const lowR: V2[] = [[4313.5, -1711.5], [4319.4, -1701.2], [4329.3, -1701.2], [4327.9, -1716.8]], H = 12.4, low = rgb(64, 78, 86);
  for (const f of k.faces(lowR)) {
    if (f.n[1] < -0.8) continue;
    const W = f.len, n = Math.round(W / 1.5), c0 = 0.12, c1 = 3.6;
    for (let j = 1; j < 3; j++) f.glass(0, W, 4.1 + (j - 1) * 4.05, 7.6 + (j - 1) * 4.05, 0, { nu: n, nv: 2, col: low, line: 0.035, use: 2 }), f.box('metal', 0, W, 7.6 + (j - 1) * 4.05, 8.15 + (j - 1) * 4.05, 0, 0.18, band, true);
    f.box('metal', 0, W, 3.6, 4.1, -0.1, 0.18, band, true);
    parlour(k, f, [0.3, W - 0.3, c0, c1], -0.3, Math.min(5, 4 + W / 9), f.n[1] > 0.8 ? 'cakes' : 'desk', 860 + Math.round(W)), f.pane(0.1, W - 0.1, c0, c1, -0.3, 0.1, 1.1), front(f, 0.1, W - 0.1, c0, c1, -0.3, { doors: [W * 0.42], transom: 2.5, step: 1.5, col: rgb(60, 52, 46) });
    f.letters(f.n[1] > 0.8 ? 'gb_forest' : f.n[0] > 0 ? 'gb_tea' : 'gb_cacao', W / 2, 3.66, 0.36, { col: rgb(206, 196, 170), d: 0.18, t: 0.05, day: 0.05, night: 1.2 });
    f.box('metal', 0.4, W - 0.4, 2.95, 3.05, -0.2, 1.1, L(rgb(122, 58, 46)), true);
  }
  flat(k, lowR, H, 0.3, 0.2, band, 'metal');
  k.ring('stone', lowR, -1, 0.12, L(rgb(132, 131, 126), 0.9, 0));
  const s = facing(k, lowR, 0, 1), g0 = T0(4324, -1697);
  rail(k, s, [[0.2, H, -0.2], [s.len - 0.2, H, -0.2]], 1.1, L(STEEL));
  for (let i = 0; i < 4; i++) { const q = s.xz(1.6 + i * 2.2, -2.5); pot(k, q[0], H - 0.3, q[1], 0.35, 0.6, 870 + i); }
  k.detail(() => {
    // the lid: clear glass in a steel frame, sloping, light from below
    const P = (u: number, d: number, h: number) => s.at(u, h ? h + g0 : g0 - 0.3, d), U = [1, 2.75, 4.5, 6.25, 8], h = (d: number) => 3.1 - (d - 2.4) * 0.2;
    for (let i = 0; i < 4; i++) { k.quad('glass', P(U[i], 7.6, h(7.6)), P(U[i + 1], 7.6, h(7.6)), P(U[i + 1], 2.4, h(2.4)), P(U[i], 2.4, h(2.4)), { col: rgb(120, 140, 146), aux: [0.02, 0.02, -1] }); }
    for (const u of U) k.bar('metal', P(u, 2.4, h(2.4)), P(u, 7.6, h(7.6)), 0.08, 0.14, L(STEEL)), k.bar('metal', P(u, 7.6, 0), P(u, 7.6, h(7.6)), 0.08, 0.08, L(STEEL)), k.bar('metal', P(u, 2.4, 0), P(u, 2.4, h(2.4)), 0.08, 0.08, L(STEEL));
    for (const d of [2.4, 5, 7.6]) k.bar('metal', P(1, d, h(d)), P(8, d, h(d)), 0.08, 0.12, L(STEEL));
    s.box('stone', 0.9, 8.1, g0 - 0.3, g0 + 0.5, 7.5, 7.75, L(rgb(122, 62, 48), 1, 0), true), s.box('stone', 0.9, 8.1, g0 - 0.3, g0 + 0.5, 2.3, 2.5, L(rgb(122, 62, 48), 1, 0), true);
    for (let i = 0; i < 14; i++) s.box('stone', 1.2 + i * 0.45, 1.65 + i * 0.45, g0 + 0.02, g0 + 0.05, 2.6, 7.4, L(shade(rgb(150, 146, 138), 1 - i * 0.055)), true);
    for (let i = 0; i < 4; i++) s.box('face', U[i] + 0.3, U[i] + 1.4, g0 + h(5) - 0.24, g0 + h(5) - 0.18, 4.9, 5.05, G(rgb(255, 226, 180), 0.2, 1.6), true);
  });
}

/**
 * The church (사직로8길 48): granite walls; over the steps to 사직로8길 an arched roof of glass before a drum of rough stone, plain walls with a
 * strip of windows to both sides; a tower 61.7 m high, its thin slab bent over at the top, with a cross; to the west the house steps back.
 */
export function church(k: Kit) {
  // (the map's outline, its west side in six steps)
  const T0 = landFrom(CHURCH_ON), N = -1842.6, gr = L(rgb(190, 183, 174), 1.2, 0.6), dim = L(rgb(158, 152, 145), 1.2, 0.6), rough = L(rgb(142, 138, 133), 0.9, 0.45, 2), gl = rgb(34, 47, 50), fr = L(rgb(112, 116, 116)), dk = L(rgb(60, 64, 66));
  const S: V2[] = [[4283.6, -1804.7], [4264.4, -1803.2], [4264.2, -1806.8], [4262.6, -1806.8], [4262.4, -1810.8], [4260.6, -1810.8], [4260.3, -1816.3], [4258.5, -1816.3], [4258.3, -1822], [4256.3, -1822], [4255.9, -1827.7], [4254.6, -1827.7], [4254.3, -1838], [4253.2, -1838], [4253.1, N + 1.6], [4282.75, N + 1.6]];
  const H = 30.5, f = new Face(k, [4282.75, N], [4252.6, N]), W = f.len;
  for (const g of k.faces(S)) {
    if (g.len < 0.3) continue;
    const west = g.n[0] < -0.9, north = g.n[1] < -0.9 && g.len > 20;
    if (north) { g.rect('stone', 0, g.len, 0, H, 0, gr); continue; }
    const n = west && g.len > 3.4 ? Math.max(1, Math.floor(g.len / 2.9)) : g.len > 12 ? Math.floor(g.len / 4.2) : 0, p = g.len / Math.max(1, n);
    if (!n) { g.rect('stone', 0, g.len, 0, H, 0, dim); continue; }
    punched(k, g, 0, g.len, 4.4, H, { n, u: p / 2 - 0.5, pitch: p, w: 1, rows: 7, y: 5.6, fh: 3.5, h: 1, depth: 0.3, wall: gr, glass: gl, line: 0.05, use: 0 });
    stoneFloor(g, 0, g.len, 4.4, gr, { step: p, w: 1.6, sill: 1.1, head: 3.1, use: 0, glass: gl });
    drain(g, 0.3, 0, H, 0, rgb(150, 144, 138), 0.07);
    k.detail(() => { for (let i = 0; i < Math.min(3, Math.floor(g.len / 2)); i++) condenser(g, 0.9 + i * 1.5, 0.05, 0.02, true); });
  }
  flat(k, S, H, 0.7, 0.3, gr), k.ring('stone', [...S.slice(0, 14), [4252.6, N], [4283.2, N]], -1.2, 0.05, dim);
  // ---- the front, from the east: wall, windows in a strip, rough stone drawn in, the drum with the door, and the same again
  const a = 12.0, b = 19.2, deepN = -1.6, strips: [number, number][] = [[5.1, 6.35], [24.5, 25.8]];
  const plain = (u0: number, u1: number, h: number) => { f.rect('stone', u0, u1, 0, h, 0, gr), k.cap('stone', [f.xz(u0, 0), f.xz(u1, 0), f.xz(u1, deepN), f.xz(u0, deepN)], h, gr); };
  plain(0, 5.1, 33), plain(6.35, 7.6, 33), plain(23.1, 24.5, 42), plain(25.8, W, 42);
  for (const [i, [u0, u1]] of strips.entries()) {
    const h = i ? 41 : 32, o: Hole = { u0, u1, y0: 1.6, y1: h };
    f.reveal('stone', o, 0.4, dim), f.glass(u0, u1, 1.6, h, -0.4, { nu: 1, nv: Math.round((h - 1.6) / 1.25), col: gl, line: 0.05, use: 0 }), f.rect('stone', u0, u1, 0, 1.6, 0, gr), f.rect('stone', u0, u1, h, h + 1, 0, gr);
  }
  const ret = (u: number, h: number, s: 1 | -1) => { const P = [f.at(u, 0, deepN), f.at(u, 0, 0), f.at(u, h, 0), f.at(u, h, deepN)]; if (s < 0) P.reverse(); k.quad('stone', P[0], P[1], P[2], P[3], dim); };
  ret(0, 33, 1), ret(7.6, 33, -1), ret(23.1, 42, 1), ret(W, 42, -1);
  for (const [u0, u1] of [[7.6, 10.4], [20.8, 23.1]]) f.rect('stone', u0, u1, 0, u0 > 15 ? 38 : 30.5, deepN + 0.02, rough), u0 > 15 && k.block('stone', [f.xz(u0, deepN + 0.01), f.xz(u1, deepN + 0.01), f.xz(u1, -6), f.xz(u0, -6)], 29, 38, gr);
  // the drum: rough courses bowed out between two rough piers, a window over the door as wide as it
  const c = (a + b) / 2, R = 9.2, hw = 5.2, A0 = Math.asin(hw / R), m = 10, D = (t: number): [number, number] => [c + Math.sin(t) * R, Math.cos(t) * R - Math.cos(A0) * R - 0.9], DH = (q: number) => 17 + 21 * Math.sqrt(1 - (1 - q) ** 2); // (its head rises in a quarter round to the tower)
  for (let i = 0; i < m; i++) {
    const t0 = -A0 + (2 * A0 * i) / m, t1 = -A0 + (2 * A0 * (i + 1)) / m, p = D(t0), q = D(t1), g = new Face(k, f.xz(...p), f.xz(...q)), mid = i > 1 && i < m - 2, e0 = DH(i / m), e1 = DH((i + 1) / m), from = mid ? 12.2 : 0;
    if (mid) g.glass(0, g.len, 4.9, 12.2, -0.25, { nu: 1, nv: 4, col: gl, line: 0.05, use: 0 }), k.quad('stone', g.at(0, 12.2, -0.25), g.at(g.len, 12.2, -0.25), g.at(g.len, 12.2, 0), g.at(0, 12.2, 0), rough);
    k.quad('stone', g.at(0, from, 0), g.at(g.len, from, 0), g.at(g.len, e1, 0), g.at(0, e0, 0), rough, [[i * g.len, from], [(i + 1) * g.len, from], [(i + 1) * g.len, e1], [i * g.len, e0]]);
    k.quad('stone', f.at(p[0], e0, p[1]), f.at(q[0], e1, q[1]), f.at(q[0], e1, -6), f.at(p[0], e0, -6), gr), k.quad('stone', f.at(q[0], 29, -6), f.at(p[0], 29, -6), f.at(p[0], Math.max(29, e0), -6), f.at(q[0], Math.max(29, e1), -6), gr);
    // (rough stones: some stand out of the wall)
    k.detail(() => { const r = rng(40 + i); for (let j = 0; j < (mid ? 10 : 22); j++) { const u = 0.1 + r() * (g.len - 0.7), y = (mid ? 12.6 : 0.5) + Math.floor(r() * ((Math.min(e0, e1) - (mid ? 13 : 1)) / 0.45)) * 0.45, t = 0.05 + r() * 0.1; g.box('stone', u, Math.min(g.len, u + 0.45 + r() * 0.4), y, y + 0.42, 0, t, L(shade(rough.col, 0.86 + r() * 0.16)), false); } });
  }
  for (const u of [a - 1.5, b]) { f.box('stone', u, u + 1.5, 0, 14, deepN, 0.5, rough), k.cap('stone', [f.xz(u, 0.5), f.xz(u + 1.5, 0.5), f.xz(u + 1.5, deepN), f.xz(u, deepN)], 14, gr); k.detail(() => { const r = rng(Math.round(u * 9)); for (let j = 0; j < 26; j++) f.box('stone', u + (j % 2) * 0.7 + 0.03, u + 0.72 + (j % 2) * 0.7, 0.05 + Math.floor(j / 2) * 1.06, 1.02 + Math.floor(j / 2) * 1.06, 0.5, 0.56 + r() * 0.1, L(shade(rough.col, 0.9 + r() * 0.3)), false); }); }
  // behind the door: a hall with lifts and a desk
  const dz = -0.95;
  parlour(k, f, [a, b, 0.45, 4.3], dz, 5, 'lobby', 882), f.pane(a, b, 0.45, 4.3, dz, 0.5, 1.2), front(f, a, b, 0.45, 4.3, dz, { doors: [a + 0.9, c - 0.95, b - 2.8], transom: 2.4, step: 1.4, col: rgb(50, 54, 56) }), f.rect('metal', a, b, 4.3, 4.9, dz + 0.1, dk);
  f.letters('mo_church', c, 4.38, 0.4, { col: rgb(176, 142, 82), side: rgb(110, 86, 48), d: dz + 0.12, t: 0.06, day: 0.05, night: 1 });
  for (let j = 0; j < 3; j++) f.box('stone', a - 1.2 - j * 0.2, b + 1.2 + j * 0.2, 0, 0.45 - j * 0.15, dz, 1.4 + j * 0.36, L(rgb(158, 155, 148), 1.2, 0), true);
  // the arched glass roof on thin ribs
  const AR = (t: number, d: number) => f.at(c + Math.cos(t) * (hw + 0.1), 3.1 + Math.sin(t) * 2.15, d), q = 9;
  for (let i = 0; i < q; i++) {
    const t0 = (i / q) * Math.PI, t1 = ((i + 1) / q) * Math.PI, l = { col: rgb(140, 158, 160), aux: [0.02, 0.02, -1] as [number, number, number] };
    k.quad('glass', AR(t0, 2.6), AR(t1, 2.6), AR(t1, 0), AR(t0, 0), l), k.quad('glass', AR(t1, 2.6), AR(t0, 2.6), AR(t0, 0), AR(t1, 0), l);
    k.detail(() => { for (const d of [0.05, 1.3, 2.6]) k.bar('metal', AR(t0, d), AR(t1, d), d > 2 ? 0.22 : 0.07, d > 2 ? 0.16 : 0.07, L(rgb(176, 178, 176))); k.bar('metal', AR(t0, 0), AR(t0, 2.6), 0.05, 0.07, L(rgb(176, 178, 176))); });
  }
  soffit(f, a, b, 4.28, 0.1, 5, { wall: dz + 0.05, fall: 3 });
  for (const u of [3, 9, 11.2, 20, 22, 28]) f.wash(u - 0.9, u + 0.9, 0.5, 9, 0.6, rgb(46, 40, 32));
  // ---- the tower at the west end: a tall block under a bowed lantern, the slab with the name and the cross, a strip of glass
  const bw = new Face(k, [4252.6, N], [4252.6, N + 14.4]), w = bw; // (looks west)
  const u0 = 23.1, lan = 42;
  k.block('stone', [f.xz(u0, deepN), f.xz(W - 0.05, deepN), f.xz(W - 0.05, -7), f.xz(u0, -7)], H - 1, lan, gr);
  // the lantern: glass walls under a roof that rises to the west in a bow
  const LT = (t: number) => lan + 2.4 + 5.6 * Math.sin((t * Math.PI) / 2), nl = 7, lw = (W - u0) / nl;
  for (let i = 0; i < nl; i++) {
    const s0 = u0 + i * lw, s1 = s0 + lw, y0 = LT(i / nl), y1 = LT((i + 1) / nl);
    for (const d of [-0.1, -6.9]) { const P = [f.at(s0, lan, d), f.at(s1, lan, d), f.at(s1, y1, d), f.at(s0, y0, d)], uv: [V2, V2, V2, V2] = [[0, 0], [1, 0], [1, 2], [0, 2]]; if (d < -1) P.reverse(), uv.reverse(); k.quad('glass', P[0], P[1], P[2], P[3], { col: gl, aux: [-0.05, 0.03, 0] }, uv); }
    k.quad('metal', f.at(s0, y0 + 0.35, 0.3), f.at(s1, y1 + 0.35, 0.3), f.at(s1, y1 + 0.35, -7.2), f.at(s0, y0 + 0.35, -7.2), dk), k.quad('metal', f.at(s1, y1, 0.3), f.at(s0, y0, 0.3), f.at(s0, y0, -7.2), f.at(s1, y1, -7.2), dk), k.quad('metal', f.at(s0, y0, 0.3), f.at(s1, y1, 0.3), f.at(s1, y1 + 0.35, 0.3), f.at(s0, y0 + 0.35, 0.3), dk);
    k.detail(() => f.box('metal', s0 - 0.05, s0 + 0.05, lan, y0, -0.12, 0.06, fr, true));
  }
  { const P = [f.at(u0, lan, -6.9), f.at(u0, lan, -0.1), f.at(u0, LT(0), -0.1), f.at(u0, LT(0), -6.9)]; k.quad('glass', P[0], P[1], P[2], P[3], { col: gl, aux: [-0.01, 0.03, 0] }, [[0, 0], [5, 0], [5, 1], [0, 1]]); }
  // the slab: 5 m along the west side, a metre and a half thick, its head bent over to the north
  const t0 = 1.4, t1 = 6.4, th = 1.5, TT = 61.7, O = -0.3;
  w.rect('stone', t0, t1, 0, TT - 2.2, th + O, L(rgb(196, 190, 182), 1.25, 0.8)), w.rect('stone', t0, t1, TT - 2.2, TT, th + O, L(rgb(196, 190, 182), 1.25, 0.8));
  const side = (u: number, flip: boolean) => { const P = [w.at(u, 0, O), w.at(u, 0, th + O), w.at(u, TT - 0.05, th + O), w.at(u, TT - 0.05, O)]; if (flip) P.reverse(); k.quad('stone', P[0], P[1], P[2], P[3], gr); };
  side(t0, false), side(t1, true), k.quad('stone', w.at(t1, H - 1, O), w.at(t0, H - 1, O), w.at(t0, TT, O), w.at(t1, TT, O), gr), k.cap('stone', [w.xz(t0, O), w.xz(t1, O), w.xz(t1, th + O), w.xz(t0, th + O)], TT, gr);
  {
    // its head: a quarter round out over the street, hollow below; a second small shelf lower down
    const hk = (rr: number, t: number): [number, number] => [t0 - Math.sin(t) * rr, TT - 4.6 + Math.cos(t) * rr], K = 7;
    for (let i = 0; i < K; i++) {
      const p = hk(4.6, (i / K) * 1.5), s = hk(4.6, ((i + 1) / K) * 1.5), p2 = hk(4.1, (i / K) * 1.5), s2 = hk(4.1, ((i + 1) / K) * 1.5), P = (v: [number, number], d: number) => w.at(v[0], v[1], d);
      k.quad('stone', P(s, th + O), P(p, th + O), P(p, -2.2), P(s, -2.2), gr), k.quad('stone', P(p2, th + O), P(s2, th + O), P(s2, -2.2), P(p2, -2.2), dim), k.quad('stone', P(s2, th + O), P(p2, th + O), P(p, th + O), P(s, th + O), gr), k.quad('stone', P(p2, -2.2), P(s2, -2.2), P(s, -2.2), P(p, -2.2), gr);
    }
    w.box('stone', t0 - 4, t0, 50.2, 50.8, -2.2, th + O, gr, true), w.box('stone', t0 - 4, t0 - 3.6, 50.8, 54, -2.2, th + O, gr, true), w.box('stone', t0 - 4, t0, 53.6, 54, -2.2, th + O, gr, true);
    k.detail(() => { for (let i = 0; i < 8; i++) w.box('metal', t0 - 3.5 + i * 0.45, t0 - 3.3 + i * 0.45, 50.8, 53.6, -1.9, -1.8, fr, true); });
  }
  k.bar('metal', w.at(t0 + 0.5, TT, 0.6), w.at(t0 + 0.5, TT + 7.4, 0.6), 0.16, 0.16, L(rgb(196, 198, 198))), k.bar('metal', w.at(t0 - 1.1, TT + 5.2, 0.6), w.at(t0 + 2.1, TT + 5.2, 0.6), 0.16, 0.16, L(rgb(196, 198, 198)));
  k.detail(() => { const r: [number, number, number] = [1, 0.3, 0.24]; k.bar('face', w.at(t0 + 0.5, TT + 0.3, 0.7), w.at(t0 + 0.5, TT + 7.3, 0.7), 0.07, 0.07, G([0.5, 0.05, 0.04], 0.1, 1.6)), k.bar('face', w.at(t0 - 1, TT + 5.2, 0.7), w.at(t0 + 2, TT + 5.2, 0.7), 0.07, 0.07, G([r[0] * 0.5, 0.05, 0.04], 0.1, 1.6)); });
  w.letters('mo_church', (t0 + t1) / 2, 38.5, 2, { col: rgb(74, 110, 150), side: rgb(48, 66, 92), d: th + O + 0.05, t: 0.2, down: 1.95, day: 0.04, night: 1.2 });
  w.glass(t1, 9.6, 3, 46, 0.1, { nu: 3, nv: 24, col: rgb(74, 104, 104), line: 0.04, use: 0 }), w.rect('stone', t1, 9.6, 0, 3, 0.1, gr);
  w.box('metal', t1, 9.6, 46, 46.3, -5, 0.2, fr, true); { const P = [w.at(9.6, H - 1, 0.1), w.at(9.6, H - 1, -5), w.at(9.6, 46, -5), w.at(9.6, 46, 0.1)]; k.quad('glass', P[0], P[1], P[2], P[3], { col: gl, aux: [0.03, 0.03, 0] }, [[0, 0], [4, 0], [4, 8], [0, 8]]); }
  for (let i = 0; i < 4; i++) w.wash(t0 + i * 1.25, t0 + 1.25 + i * 1.25, 1, 26, th + O + 0.03, rgb(50, 44, 36));
  // ---- before it: raised beds of hedge, pines, a board with the week's services, the name on a stone, flags, bollards
  const bed = (q0: number, q1: number, s: number) => { hedge(k, f, q0, q1, 1.1, s, { brick: false, w: 1.7, h: 0.7, kerb: 0.55, T: T0 }); };
  bed(0.4, 9.4, 1010), bed(21.6, 29.6, 1030);
  k.detail(() => {
    for (const [u, h, s] of [[2.4, 4.6, 1], [5, 3.6, 2], [22.6, 5.2, 3], [27.4, 4.4, 4]]) { const p = f.xz(u, 1.95); k.pine(p[0], 0.5, p[1], h, 1050 + s); }
    f.box('metal', 23.2, 25.4, 1.25, 2.55, 3.1, 3.2, L(rgb(60, 62, 76)), true), f.rect('face', 23.3, 25.3, 1.35, 2.35, 3.205, G(rgb(176, 176, 168), 0.04, 0.8)); for (let i = 0; i < 4; i++) f.box('metal', 23.4 + i * 0.47, 23.8 + i * 0.47, 1.42, 2.28, 3.2, 3.212, L([rgb(96, 110, 130), rgb(150, 132, 112), rgb(110, 124, 104), rgb(140, 100, 92)][i]));
    for (const u of [23.3, 25.3]) f.box('metal', u - 0.03, u + 0.03, 0, 1.3, 3.12, 3.18, L(DARK), true);
    // (the stone: a cushion on a block)
    f.box('stone', 27.5, 28.9, 0, 0.6, 3.05, 3.75, L(rgb(138, 134, 122)), true), f.plate('stone', [[26.8, 1.75], [27.1, 1], [27.8, 0.6], [28.7, 0.6], [29.4, 1], [29.6, 1.8], [28.9, 1.68], [28.2, 1.64], [27.5, 1.7]], 3.1, 3.7, L(rgb(166, 161, 148)), L(rgb(150, 145, 133)), 'stone'), f.letters('mo_church', 28.2, 1.05, 0.3, { col: rgb(44, 42, 40), d: 3.7, t: 0.015, day: 0, night: 0.1 });
  });
  // the flag staffs, and a plinth with nothing of the sculpture that stands on it
  for (const [u, id] of [[30.6, 'taegeuk'], [32, 'mo_flag']] as const) { const p = f.xz(u, 1.5); k.tube('metal', p[0], p[1], 0.06, 0, 8.5, L(rgb(190, 192, 192)), 8); k.detail(() => { f.pic(id, u + 0.08, u + 1.8, 7.1, 8.3, 1.5, 0, 0, 'sign'), new Face(k, f.xz(u + 1.8, 1.5), f.xz(u + 0.08, 1.5)).pic(id, 0, 1.72, 7.1, 8.3, 0.01, 0, 0, 'sign'); }); }
  f.box('stone', 31, 32, 0, 1.4, 2.7, 3.7, L(rgb(46, 46, 46), 1, 0.7), true);
  bollards(f, [33.4], 3.4), seat(k, f, 9.7, 10.9, 3.2), camera(f, 7, 4.5, 0), notice(f, b + 0.35, 1.3, 0.4, 0.55, 0.52);
  // ---- on the roof: a planted court under a white pergola to the east, plant
  const er = facing(k, S, 1, 0), y = H - 0.7;
  roofPlant(k, er, 10, 24, -15, -8, y, 890, 2.4);
  k.detail(() => {
    const wh = L(rgb(190, 192, 188));
    for (let u = 3; u < 32; u += 4.5) { for (const d of [-1, -5]) er.box('metal', u - 0.08, u + 0.08, y, y + 2.7, d - 0.08, d + 0.08, wh, true); er.box('metal', u - 0.06, u + 0.06, y + 2.6, y + 2.8, -5.3, -0.7, wh, true); }
    for (const d of [-1, -3, -5]) er.box('metal', 2.6, 30.4, y + 2.8, y + 2.95, d - 0.06, d + 0.06, wh, true);
    for (let i = 0; i < 8; i++) { const p = er.xz(4 + i * 3.4, -6.2); k.shrub(p[0], y, p[1], 0.6, 895 + i); }
  });
}
