// By the crossing's south-east corner: the old newspaper hall, a museum of art now, and the post office that stands over its roof
// with a long screen between the two. Panoramas of 2023-12-03 and a photograph of 2026-04-02 (docs/districts/gwanghwamun.md).
import { guest } from '../../indoors';
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type V2 } from '../../kit';
import type { NameId } from '../../letters';
import { glassRail, sheet } from '../itaewon/parts';
import { gallery } from '../itaewon/rooms';
import { bankHall, camera, condenser, drain, gas, meters } from '../ydp/fittings';
import { back, BLACK, bollards, facing, flat, front, L, notice, parlour, roofPlant, soffit, STEEL, stoneFloor } from './lib';

/**
 * The hall (세종대로 152): five storeys of sand-coloured tile, 21.4 m to the parapet; piers between windows in twos and ones, a bay
 * with cut corners under a stone wheel in the left half, a cornice with small square capitals, a long banner. Its side to 종로 is flat.
 */
export function press(k: Kit) {
  const ring: V2[] = [[4596.4, -1372.6], [4595.35, -1408.5], [4615.15, -1408.75], [4615.25, -1374.95], [4602.55, -1374.25], [4602.45, -1372.4]];
  const st = rgb(170, 155, 126), S = L(st, 0.22, 0.066, 0.5), dim = L(shade(st, 0.74), 0.22, 0.066, 0.5), trim = L(rgb(186, 170, 138), 1.8, 0), T = 21.4, fh = 4.08, y0 = 3.75, R = rng(26), f = facing(k, ring, -1, 0), iron = L(rgb(58, 54, 50)), cream = L(rgb(178, 174, 160));
  /** Windows a..b along the wall, four storeys and the ground floor; `open`: a room stands behind the lowest. */
  const bays = (g: Face, W: [number, number][], u0: number, u1: number, open = false, rows = [0, 1, 2, 3, 4], from = 0) => {
    const H: (Hole & { j: number })[] = W.flatMap(([a, b]) => rows.map((j) => (j ? { j, u0: a, u1: b, y0: y0 + (j - 1) * fh + 0.35, y1: y0 + (j - 1) * fh + (j === 4 ? 2.85 : 2.75) } : { j, u0: a, u1: b, y0: 0.62, y1: 2.85 })));
    g.wall('brick', u0, u1, from, T - 1.5, H, S);
    for (const h of H) {
      const n = h.u1 - h.u0 > 1.5 ? 2 : 1, w = (h.u1 - h.u0) / n, blind = R(), gnd = !h.j, fr = gnd ? cream : iron;
      g.reveal('brick', h, 0.42, dim);
      if (gnd && open) g.pane(h.u0, h.u1, h.y0, h.y1, -0.42, 0.1, 1.1);
      else g.glass(h.u0, h.u1, h.y0, h.y1, -0.42, { nu: n, nv: 1, col: blind > 0.85 ? rgb(92, 92, 84) : rgb(34, 38, 41), line: 0.05, use: 0 });
      k.detail(() => {
        for (let i = 0; i < n; i++) {
          const q = { u0: h.u0 + i * w, u1: h.u0 + (i + 1) * w, y0: h.y0, y1: h.y1 }, m = h.y0 + (h.y1 - h.y0) * (gnd ? 0.72 : 0.5);
          g.frame(q, -0.42, gnd ? 0.1 : 0.075, 0.1, fr), g.box('metal', q.u0 + 0.06, q.u1 - 0.06, m, m + 0.06, -0.42, -0.33, fr);
          if (gnd) g.box('metal', (q.u0 + q.u1) / 2 - 0.02, (q.u0 + q.u1) / 2 + 0.02, h.y0, m, -0.42, -0.34, fr);
        }
        if (n > 1) g.box('brick', h.u0 + w - 0.13, h.u0 + w + 0.13, h.y0, h.y1, -0.42, -0.12, dim);
        g.box('stone', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.12, h.y0, -0.1, 0.09, trim, true);
        // between the ground floor and the next: a carved square, nine small blocks in a frame
        if (h.j === 1 && open) { const c = (h.u0 + h.u1) / 2; g.box('stone', c - 0.42, c + 0.42, 3.02, 3.78, 0, 0.05, trim); for (let i = 0; i < 9; i++) g.box('stone', c - 0.33 + (i % 3) * 0.24, c - 0.15 + (i % 3) * 0.24, 3.09 + Math.floor(i / 3) * 0.22, 3.25 + Math.floor(i / 3) * 0.22, 0.05, 0.11, L(shade(st, 0.9 + (i % 2) * 0.14))); }
      });
    }
  };
  /** Piers from the plinth to the cornice, one on another, a small carved capital on each. */
  const piers = (g: Face, U: number[], w = 0.62) => {
    for (const u of U) {
      g.box('brick', u - w / 2, u + w / 2, 0, T - 2.1, 0, 0.55, S), g.box('brick', u - w / 2 - 0.32, u + w / 2 + 0.32, 0, T - 2.1, 0, 0.24, S);
      g.box('stone', u - w * 0.42, u + w * 0.42, T - 2.1, T - 1.5, 0, 0.7, L(rgb(168, 150, 116)));
      k.detail(() => { for (const s of [-1, 1]) g.box('stone', u + s * 0.17 - 0.11, u + s * 0.17 + 0.11, T - 2.5, T - 1.62, 0.5, 0.84, trim); g.box('stone', u - 0.2, u + 0.2, T - 2.75, T - 2.5, 0.5, 0.72, trim), g.box('stone', u - w / 2 - 0.02, u + w / 2 + 0.02, 0, 0.62, 0, 0.6, L(rgb(128, 120, 106), 0.9, 0)); });
    }
  };
  const crown = (g: Face, u0: number, u1: number, plain = false) => {
    g.box('stone', u0, u1, T - 1.5, T - 1.3, 0, plain ? 0.14 : 0.85, trim, true), g.box('stone', u0, u1, T - 1.3, T - 1.05, 0, plain ? 0.08 : 0.6, trim, true);
    g.rect('brick', u0, u1, T - 1.05, T - 0.3, 0.12, S), g.box('stone', u0, u1, T - 0.3, T, -0.3, 0.3, trim, true), g.box('stone', u0, u1, 0, 0.5, 0, 0.14, L(rgb(122, 114, 102), 1.2, 0.5));
    if (plain) k.detail(() => { for (const y of [T - 5.3, T - 5.1]) g.box('stone', u0, u1, y, y + 0.07, 0, 0.06, trim); });
  };
  const W = f.len;
  for (const g of k.faces(ring)) {
    if (g.n[0] < -0.9 && g.len > 30) continue;
    const n = g.len;
    if (n < 4) { g.rect('brick', 0, n, 0, T - 1.5, 0, S), crown(g, 0, n, true); continue; }
    if (g.n[1] < -0.9) { // to 종로: two bays of pairs by the corner, then odd ones; its own sign in letters one under another
      bays(g, [[14.6, 16.9], [10.4, 12.7], [7.2, 8.1]], 6.4, n, true), bays(g, [[1.5, 2.3], [3.5, 4.3]], 0, 6.4);
      parlour(k, g, [6.6, 13.3, 0.55, 3.3], -0.46, 5, 'soap', 27), parlour(k, g, [13.5, n - 0.5, 0.55, 3.3], -0.46, 4.5, 'desk', 28);
      g.letters('press_en', n - 0.62, 18.3, 0.42, { col: rgb(196, 192, 180), side: rgb(90, 84, 72), d: 0.1, t: 0.06, down: 1.28, day: 0.05, night: 0.9 });
      drain(g, 9.3, 0, T - 1.5, 0, rgb(150, 136, 108), 0.06), drain(g, 5.2, 0, T - 1.5, 0, rgb(150, 136, 108), 0.06), camera(g, 13.5, 3.5, 0);
    } else {
      const m = Math.max(1, Math.floor((n - 1.2) / 4.1)), p = (n - 1.2) / m;
      bays(g, Array.from({ length: m }, (_, i) => [0.6 + i * p + p / 2 - 1.15, 0.6 + i * p + p / 2 + 1.15] as [number, number]), 0, n);
      if (g.n[0] > 0.9) { meters(g, 1, 1.3, 4), gas(g, 2.9, 1, 3.3), drain(g, 0.4, 0, T - 1.5, 0, rgb(150, 136, 108), 0.06); for (let i = 0; i < 4; i++) condenser(g, 5 + i * 1.3, 0.1, 0.02, i % 2 > 0); }
    }
    crown(g, 0, n, true);
  }
  // ---- the front: a narrow bay, the wall the banner hangs on, the bay with cut corners, bays of pairs and ones
  const A0 = 4.9, door: Hole = { u0: 15.25, u1: 17.05, y0: 0.14, y1: 3.0 };
  bays(f, [[2.4, 3.3], [5.4, 7.2], [8.0, 9.8]], 0, 10.9, true);
  bays(f, [[15.0, 17.3]], 14.2, 18.1, false, [1, 2, 3, 4], y0 + 0.2), bays(f, [[18.9, 21.2], [23.5, 24.5], [26.6, 28.9], [30.7, 33.0]], 18.1, W, true);
  piers(f, [0.7, 4.4, 14.6, 18.1, 22.3, 25.6, 29.8, 34.0, W - 0.5]), crown(f, 0, 10.9), crown(f, 14.2, W);
  const P = 1.05, A = new Face(k, f.xz(10.9, 0), f.xz(11.6, P)), B = new Face(k, f.xz(11.6, P), f.xz(13.5, P)), C = new Face(k, f.xz(13.5, P), f.xz(14.2, 0));
  bays(B, [[0.4, 1.5]], 0, B.len), crown(B, 0, B.len);
  for (const g of [A, C]) g.rect('brick', 0, g.len, 0, T - 1.5, 0, S), crown(g, 0, g.len);
  k.cap('stone', [f.xz(10.9, -0.3), f.xz(11.6, P), f.xz(13.5, P), f.xz(14.2, -0.3)], T, trim);
  // the stone wheel over that bay, on a raised piece of parapet
  B.box('stone', -0.2, B.len + 0.2, T, T + 0.55, -0.5, 0.3, trim, true);
  k.detail(() => {
    const o = (r: number) => Array.from({ length: 20 }, (_, i) => [B.len / 2 + Math.cos(i * 0.31416) * r, T - 0.62 + Math.sin(i * 0.31416) * r] as V2);
    B.plate('stone', o(0.52), 0.12, 0.26, trim), B.plate('stone', o(0.38), 0.26, 0.262, dim), B.plate('stone', o(0.13), 0.262, 0.34, trim);
    for (let i = 0; i < 8; i++) B.wire('stone', [[B.len / 2, T - 0.62, 0.29], [B.len / 2 + Math.cos(i * 0.785) * 0.42, T - 0.62 + Math.sin(i * 0.785) * 0.42, 0.29]], 0.06, trim);
  });
  // ---- what is behind the street windows: tea rooms under the banner, the way in, two rooms of pictures
  parlour(k, f, [0.7, 10.7, 0.55, 3.35], -0.46, A0, 'cakes', 152), gallery(k, f, [18.3, 25.4, 0.55, 3.35], -0.4, 61, { deep: 6, people: 2 }), gallery(k, f, [25.6, W - 0.6, 0.55, 3.35], -0.4, 62, { deep: 6, people: 2, bench: true });
  parlour(k, f, [14.5, 17.9, 0.14, 3.2], -0.46, 5, 'lobby', 153);
  f.wall('brick', 14.2, 18.1, 0, y0 + 0.2, [door], S), f.reveal('stone', door, 0.42, trim), f.pane(door.u0, door.u1, door.y0, door.y1, -0.42, 0.12, 1.1), front(f, door.u0, door.u1, door.y0, door.y1, -0.42, { doors: [door.u0], dw: 1.8, transom: 2.2, step: 2, col: rgb(70, 58, 44) });
  f.box('stone', 14.9, 17.4, 0, 0.14, -0.4, 0.75, L(rgb(130, 124, 112), 1.2, 0), true);
  // (a dark hood on dentils over the door, a lantern to each side, the letter box)
  f.box('stone', 14.1, 18.6, 3.72, 4.0, 0, 1.25, L(rgb(64, 60, 54)), true), f.box('stone', 14.3, 18.4, 3.5, 3.72, 0, 0.9, L(rgb(120, 108, 88)), true);
  k.detail(() => {
    for (let i = 0; i < 12; i++) f.box('stone', 14.45 + i * 0.33, 14.6 + i * 0.33, 3.3, 3.5, 0, 0.7, L(rgb(86, 78, 64)), true);
    for (const u of [14.75, 17.55]) f.box('metal', u - 0.03, u + 0.03, 2.1, 2.2, 0.5, 0.75, iron), f.box('face', u - 0.1, u + 0.1, 2.15, 2.6, 0.62, 0.82, { col: rgb(226, 200, 150), aux: [0.2, 1.4, 0] }, true), f.box('metal', u - 0.13, u + 0.13, 2.6, 2.68, 0.59, 0.85, iron, true), f.wash(u - 0.7, u + 0.7, 2.6, 0.4, 0.58, rgb(40, 32, 20));
    f.box('metal', 17.5, 17.85, 1.1, 1.5, 0.55, 0.68, L(rgb(70, 72, 74)), true), f.box('metal', 17.54, 17.81, 1.38, 1.41, 0.68, 0.69, L(BLACK));
    // the banner: a dark cloth on its frame from the second storey to the cornice, lit from below
    f.box('metal', 5.0, 10.2, 3.75, 19.3, 0.6, 0.68, L(rgb(40, 42, 46)), true), f.pic('ban_art', 5.08, 10.12, 3.83, 19.22, 0.69, 0, 0, 'sign');
    for (const u of [5.6, 7.6, 9.6]) f.wire('metal', [[u, 3.7, 0.6], [u, 3.55, 1.1]], 0.04, iron), f.box('metal', u - 0.12, u + 0.12, 3.48, 3.6, 1.05, 1.2, iron, true), f.wash(u - 1, u + 1, 3.8, 11, 0.7, rgb(46, 42, 34));
    // tea room gear under it: tubs of green, a sign on the wall
    for (const u of [4.9, 7.6, 10.3]) { const p = f.xz(u, 1.1); k.tube('conc', p[0], p[1], 0.27, 0, 0.5, L(rgb(112, 92, 76)), 12), k.shrub(p[0], 0.42, p[1], 0.48, 520 + Math.round(u)); }
  });
  f.letters('gb_tower' as NameId, 7.6, 3.02, 0.3, { col: rgb(74, 62, 46), side: rgb(52, 44, 36), d: 0.05, t: 0.05, day: 0, night: 0.5 });
  f.letters('press', 27.8, 3.12, 0.44, { col: rgb(70, 60, 48), side: rgb(52, 44, 36), d: 0.09, t: 0.07, day: 0, night: 0.7 });
  notice(f, 19.2, 1.2, 0.4, 0.6, -0.4), notice(f, 2.5, 1.2, 0.3, 0.45, -0.4), camera(f, 13.9, 3.6, 0), camera(f, W - 1.2, 3.5, 0);
  for (const u of [20.2, 24, 27.7, 31.9]) f.wash(u - 1.3, u + 1.3, 3.0, 8, 0.03, rgb(38, 32, 22));
  bollards(f, [1.5, 3.4, 19, 21, 23, 25, 27, 29, 31, 33], 2.6);
  // ---- the roof: a glass rail round a deck, plant behind
  flat(k, ring, T, 0.5, 0.35, trim);
  const r = back(ring, 0.8), g = facing(k, r, -1, 0), h = facing(k, r, 0, -1);
  for (const q of [g, h]) glassRail(k, q, [[0, T - 0.5, 0], [q.len, T - 0.5, 0]], 1.55, L(STEEL), 0.14), k.detail(() => { for (let u = 0; u <= q.len; u += 1.6) q.box('metal', u - 0.025, u + 0.025, T - 0.5, T + 1.05, -0.04, 0.03, L(STEEL)); });
  roofPlant(k, f, 5, 30, -17, -9, T - 0.5, 152, 2.6);
}

/**
 * The post office (종로 6): dark blue glass banded with white panels at the corners, upright white fins all the way down its middle to
 * 종로, a top floor of tall openings with the name in them on a black lattice, round stone arches at the pavement, a ring of aerials.
 * 49.6 m (the map says 51.5). The long screen and its small neighbour stand out over the old hall's roof on a frame.
 */
export function post(k: Kit) {
  const ring: V2[] = [[4618.2, -1368.3], [4617.3, -1408.2], [4667.65, -1408.6], [4668.05, -1368.7]];
  const white = L(rgb(186, 190, 189), 0.9, 0.45), pier = L(rgb(190, 193, 191), 0, 1.35), blue = rgb(24, 36, 58), night = rgb(22, 28, 38), T = 49.6, fh = 3.62, top = 45.1, y0 = top - 11 * fh, granite = L(rgb(146, 145, 140), 1.2, 0.72);
  for (const f of k.faces(ring)) {
    const west = f.n[0] < -0.9, north = f.n[1] < -0.9, n = west ? 12 : Math.round(f.len / 2.96), p = f.len / n, j0 = north ? 1 : 0;
    const M: [number, number] | null = north ? [4 * p, 13 * p] : west ? [3 * p, 9 * p] : f.n[1] > 0.9 ? [f.len * 0.3, f.len * 0.7] : null;
    for (let j = j0; j < 11; j++) {
      const y = y0 + j * fh, mid = M && (north || j > 6) ? M : null, E: [number, number][] = mid ? [[0, mid[0]], [mid[1], f.len]] : [[0, f.len]];
      for (const [a, b] of E) {
        f.glass(a, b, y, y + 1.85, -0.12, { nu: Math.round((b - a) / 1.26), nv: 1, col: blue, line: west || north ? 0.035 : 0.011, use: 0 });
        f.box('stone', a, b, y + 1.85, y + fh, -0.12, 0.1, white);
        if (west || north) k.detail(() => { f.box('metal', a, b, y - 0.02, y + 0.05, -0.12, 0.13, L(rgb(120, 124, 124))), f.box('metal', a, b, y + 0.55, y + 0.6, -0.1, -0.04, L(rgb(70, 76, 84))); });
      }
      if (mid) f.glass(mid[0], mid[1], y, y + 2.3, -0.2, { nu: Math.round((mid[1] - mid[0]) / 1.26), nv: 1, col: blue, line: 0.035, use: 0 }), f.rect('metal', mid[0], mid[1], y + 2.3, y + fh, -0.18, L(rgb(44, 52, 64), 1.26, 0.66));
    }
    // the fins down the middle, a tall opening between every two of the top floor: a lattice of black rods before dark glass, a pale blind in some
    if (M) for (let u = M[0]; u < M[1] + 0.1; u += p) f.box('stone', u - 0.27, u + 0.27, north ? y0 + fh : y0 + 7 * fh, top, -0.2, 0.3, pier);
    for (let i = 0; i <= n; i++) { const u = Math.min(Math.max(i * p, 0.3), f.len - 0.3); f.box('stone', u - 0.3, u + 0.3, top, T - 0.55, -0.9, 0.32, pier); }
    for (let i = 0; i < n; i++) {
      const a = i * p + 0.3, b = (i + 1) * p - 0.3, dark = west || (i * 7) % 5 < 2;
      f.glass(a, b, top, T - 0.55, -0.9, { nu: 2, nv: 1, col: dark ? night : rgb(104, 106, 104), line: 0.04, use: 0 });
      k.detail(() => { if (west) for (let y = top + 0.2; y < T - 0.6; y += 0.32) f.box('metal', a, b, y, y + 0.05, -0.5, -0.45, L(BLACK)); if (west) for (let u = a + 0.15; u < b; u += 0.32) f.box('metal', u, u + 0.03, top, T - 0.55, -0.46, -0.42, L(BLACK)); });
    }
    f.box('stone', 0, f.len, T - 0.55, T, -0.3, 0.34, white, true), f.box('stone', 0, f.len, top - 0.35, top, -0.2, 0.36, white, true), f.box('metal', 0, f.len, T, T + 0.06, -0.3, 0.38, L(rgb(70, 104, 92)), true);
    // ---- the foot
    if (north) {
      // ten round arches, a walk behind them, the halls behind that
      const H = y0 + fh, m = 10, q = f.len / m, w = 1.62, sp = 3.9, arch = (c: number): V2[] => [[c - w, 0.1], [c + w, 0.1], ...Array.from({ length: 13 }, (_, i) => [c + Math.cos((i / 12) * Math.PI) * w, sp + Math.sin((i / 12) * Math.PI) * w] as V2)];
      sheet(k, f, 'stone', [[0, 0], [f.len, 0], [f.len, H], [0, H]], Array.from({ length: m }, (_, i) => arch((i + 0.5) * q)), granite, { d: 0.35, deep: 0.8, inner: L(rgb(124, 123, 118), 0.6, 0.6) });
      cheekEnds(k, f, H, granite);
      k.detail(() => {
        for (let i = 0; i < m; i++) { const c = (i + 0.5) * q; for (let a = 0; a < 11; a++) { const t = ((a + 0.5) / 11) * Math.PI, e = 0.13; f.plate('stone', [[-e, 0.02], [e, 0.02], [e * 1.5, a === 5 ? 0.62 : 0.46], [-e * 1.5, a === 5 ? 0.62 : 0.46]].map(([x, r]) => { const R = w + r; return [c + Math.cos(t) * R - Math.sin(t) * x * 1.35, sp + Math.sin(t) * R + Math.cos(t) * x * 1.35] as V2; }), 0.35, 0.44, L(rgb(160, 158, 150))); } }
        for (let i = 0; i <= m; i++) { const u = Math.min(Math.max(i * q, 0.6), f.len - 0.6); f.box('stone', u - 0.5, u + 0.5, 0, 0.6, 0.35, 0.47, L(rgb(112, 110, 104))), f.box('stone', u - 0.45, u + 0.45, sp - 0.14, sp + 0.04, 0.35, 0.45, L(rgb(162, 160, 152))); if (i && i < m) f.box('face', u - 0.1, u + 0.1, 3.0, 3.45, 0.4, 0.55, { col: rgb(226, 206, 166), aux: [0.15, 1.3, 0] }, true), f.wash(u - 0.7, u + 0.7, 3.5, 7.4, 0.37, rgb(42, 36, 26)); }
      });
      f.box('stone', 0, f.len, H - 0.5, H - 0.2, 0.3, 0.55, L(rgb(160, 158, 150), 1.4, 0), true);
      f.letters('post', f.len / 2, 6.35, 0.72, { col: rgb(188, 156, 86), side: rgb(120, 92, 48), d: 0.37, t: 0.1, day: 0.02, night: 1 });
      const D = -2.6, c0 = 0.12, c1 = 4.7, i = f.part(0, f.len, D), red = rgb(150, 62, 48), B = [0.4, 15.3, 20.1, 25.1, 30.2, f.len - 0.4];
      k.quad('stone', f.at(0, 5.5, -0.4), f.at(0, 5.5, D), f.at(f.len, 5.5, D), f.at(f.len, 5.5, -0.4), L(rgb(166, 164, 156), 1.26, 1.26)), i.rect('stone', 0, i.len, c1, 5.6, 0.02, granite);
      // (from the east: cards and parcels to be written on, the long hall of counters, the way up, boxes for sale, a tea room)
      parlour(k, i, [B[0], B[1] - 9.9, c0, c1], 0, 6, 'desk', 9), bankHall(k, i, B[1] - 9.7, B[1] - 0.1, c0, c1, 0, { deep: 8, col: red, atm: 2.3, seed: 6, name: 'gb_opt' }), parlour(k, i, [B[1] + 0.1, B[2] - 0.2, c0, c1], 0, 6, 'soap', 10), parlour(k, i, [B[2] + 0.2, B[3] - 0.2, c0, c1], 0, 7, 'lobby', 7), parlour(k, i, [B[3] + 0.2, B[4] - 0.2, c0, c1], 0, 6, 'desk', 11), parlour(k, i, [B[4] + 0.2, B[4] + 11, c0, c1], 0, 6, 'cakes', 8), parlour(k, i, [B[4] + 11.2, B[5], c0, c1], 0, 6, 'lobby', 13);
      for (let b = 0; b < 5; b++) { i.pane(B[b] + 0.1, B[b + 1] - 0.1, c0, c1, 0, 0.1, 1.1), front(i, B[b] + 0.1, B[b + 1] - 0.1, c0, c1, 0, { doors: [[6.6, 11.6], [16.6], [21.6], [26.6], [36.8, 46.9]][b], transom: 2.5, step: 1.6, col: rgb(64, 66, 68) }); }
      for (const u of B) i.box('stone', u - 0.2, u + 0.2, 0, c1, -0.3, 0.2, granite);
      soffit(f, 1, f.len - 1, 5.49, -1.5, 18, { wall: D + 0.05, fall: 3.4, r: 0.11 });
      k.detail(() => {
        // people in the walk, red letter boxes, mats
        for (const [u, d, a] of [[6.2, -1.4, 1.7], [13.5, -1.2, 4.6], [27, -1.7, 0.4], [33.2, -1.3, 1.5], [46, -1.5, 3.2]]) { const q = f.at(u, 0.12, d); guest(k, q[0], q[1], q[2], a, false, rgb(70, 74, 84), rgb(26, 23, 22), 1.2); }
        for (const u of [19.9, 20.5]) f.box('metal', u - 0.24, u + 0.24, 0.12, 1.25, -2.5, -2.05, L(rgb(140, 52, 42)), true), f.box('metal', u - 0.16, u + 0.16, 0.98, 1.03, -2.05, -2.04, L(BLACK)), f.rect('metal', u - 0.14, u + 0.14, 0.5, 0.8, -2.045, L(rgb(196, 192, 182)));
      });
      bollards(f, Array.from({ length: 17 }, (_, i) => 1.2 + i * 3), 2.4);
    } else stoneFloor(f, 0, f.len, y0, granite, { step: 4.4, w: 2.8, sill: 1, head: 4.2, use: 0, glass: rgb(44, 54, 62) });
  }
  flat(k, ring, T, 0.9, 0.3, white);
  const f = facing(k, ring, -1, 0), e = facing(k, ring, 1, 0), pw = f.len / 12;
  // the name, a letter in every opening; before it the sign of the post: an envelope with a wing
  [...'광화문우체국'].forEach((t, i) => f.letters({ t, f: 'extra' }, (3.5 + i) * pw, 45.95, 2.05, { col: rgb(196, 180, 132), side: rgb(120, 104, 70), d: 0.02, t: 0.14, day: 0.05, night: 1 }));
  k.detail(() => {
    const c = 2 * pw, red: Look = { col: rgb(168, 72, 62), aux: [0.05, 1, 0] };
    f.box('metal', c - 2.4, c + 2.4, 45.5, 48.7, -0.1, 0.36, L(BLACK), true);
    for (const P of [[[-1.1, 48.3], [1.1, 48.3], [0, 47.45]], [[-1.1, 48.05], [-0.15, 47.3], [-1.1, 46.6]], [[1.1, 48.05], [0.15, 47.3], [1.1, 46.6]], [[-1.1, 46.3], [1.1, 46.3], [0, 47.1]]] as V2[][]) f.plate('face', P.map(([x, y]) => [c + x, y] as V2), 0.36, 0.44, red);
  });
  // ---- the screens: their backs and the frame of steel that carries them over the old hall's roof
  const X = 6.6, s0 = 26.3, s1 = 36.4, a0 = 2.6, a1 = 28.6, steel = L(STEEL);
  f.box('metal', a0, a1, s0, s1, X - 0.55, X, L(rgb(40, 42, 46), 1.6, 1.6), true), f.pic('scr_wave', a0 + 0.15, a1 - 0.1, s0 + 0.15, s1 - 0.15, X + 0.03, 0.2, 0, 'sign');
  const nf = new Face(k, f.xz(a0, 0.9), f.xz(a0, X - 0.1)), sf = nf.n[0] * (f.xz(a0, 0)[0] - f.xz(a1, 0)[0]) + nf.n[1] * (f.xz(a0, 0)[1] - f.xz(a1, 0)[1]) > 0 ? nf : new Face(k, nf.b, nf.a);
  sf.box('metal', 0, sf.len, s0, s1, -0.45, 0.05, L(rgb(40, 42, 46), 1.6, 1.6), true), sf.pic('gb_scr2', 0.12, sf.len - 0.12, s0 + 0.15, s1 - 0.15, 0.08, 0.2, 0, 'sign');
  k.detail(() => {
    for (let u = a0 + 0.5; u < a1; u += 2.1) {
      for (const d of [X - 0.7, 1.0]) f.box('metal', u - 0.07, u + 0.07, 21, s1, d - 0.07, d + 0.07, steel);
      for (const y of [s0 - 1.5, s0 + 2, s0 + 6, s1 - 0.1]) f.wire('metal', [[u, y, 1], [u, y, X - 0.7]], 0.09, steel);
      f.wire('metal', [[u, s0 + 2, 1], [u, s0 + 6, X - 0.7]], 0.06, steel), f.wire('metal', [[u, s1, X - 0.7], [u, s1 + 1.1, 0.1]], 0.05, steel);
    }
    for (const d of [X - 0.7, 1.0]) for (const y of [s0 - 1.5, s0 + 2, s0 + 6, s1 - 0.1]) f.box('metal', a0, a1, y - 0.06, y + 0.06, d - 0.06, d + 0.06, steel, true);
    f.box('metal', a0, a1, s0 - 1.2, s0 - 1.14, 1.2, X - 0.8, L(rgb(120, 124, 122), 0.1, 0.1, 1), true);
  });
  // ---- the roof
  roofPlant(k, f, 3, 16, -34, -14, T - 0.9, 6, 3.6), f.box('metal', 18.5, 26, T - 0.9, T + 1.4, -12, -4, L(rgb(96, 102, 104), 1.2, 0), true), e.box('conc', 8, 15, T - 0.9, T + 3.2, -16, -7, L(rgb(168, 168, 162), 1.3, 1.3), true);
  k.detail(() => {
    const c = f.xz(20, -4.2), n = 14, r = 2.4;
    k.tube('metal', c[0], c[1], 0.16, T - 0.9, T + 2.4, steel, 8);
    for (const y of [T + 1.3, T + 2.4]) f.wire('metal', Array.from({ length: n + 1 }, (_, i) => [20 + Math.cos((i / n) * 6.283) * r, y, -4.2 + Math.sin((i / n) * 6.283) * r] as [number, number, number]), 0.08, steel);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, u = 20 + Math.cos(a) * r, d = -4.2 + Math.sin(a) * r, h = 2.8 + (i % 3) * 0.9; f.box('metal', u - 0.09, u + 0.09, T + 1.1, T + h, d - 0.06, d + 0.06, L(rgb(186, 188, 186))); if (i % 2) f.wire('metal', [[20, T + 1.3, -4.2], [u, T + 1.3, d]], 0.05, steel); }
    f.box('metal', 19.96, 20.04, T + 1, T + 6.5, -4.24, -4.16, steel);
    for (const [u, d] of [[0.9, -0.9], [2, -1.2], [3.1, -0.9], [38.6, -1]]) f.box('metal', u - 0.03, u + 0.03, T - 0.9, T + 2.6, d - 0.03, d + 0.03, steel), f.wire('metal', [[u, T + 0.9, d], [u + 0.35, T + 2.5, d + 0.2]], 0.16, L(rgb(190, 192, 190)));
  });
  for (let i = 0; i < 6; i++) condenser(e, 3 + i * 1.3, 0.1, 0.02, true);
  drain(e, 0.5, 0, T, 0.1, rgb(170, 174, 172), 0.08), drain(e, e.len - 0.5, 0, T, 0.1, rgb(170, 174, 172), 0.08);
  k.cap('stone', ring, 0.1, L(rgb(146, 144, 138), 0.9, 0.9));
}
/** The short returns of the arcade's wall at both ends. */
function cheekEnds(k: Kit, f: Face, H: number, l: Look) {
  const P = (u: number, y: number, d: number) => f.at(u, y, d);
  k.quad('stone', P(0, 0, -2.6), P(0, 0, 0.35), P(0, H, 0.35), P(0, H, -2.6), l), k.quad('stone', P(f.len, 0, 0.35), P(f.len, 0, -2.6), P(f.len, H, -2.6), P(f.len, H, 0.35), l);
  k.quad('stone', P(0.01, 0, 0.35), P(0.01, 0, -2.6), P(0.01, 5.6, -2.6), P(0.01, 5.6, 0.35), l), k.quad('stone', P(f.len - 0.01, 0, -2.6), P(f.len - 0.01, 0, 0.35), P(f.len - 0.01, 5.6, 0.35), P(f.len - 0.01, 5.6, -2.6), l);
  k.quad('stone', P(0, H, 0.35), P(f.len, H, 0.35), P(f.len, H, -0.2), P(0, H, -0.2), l);
}
