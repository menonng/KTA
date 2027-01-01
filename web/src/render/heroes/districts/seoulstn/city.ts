// 후암로 110: a fin of grey stone with the name down it between a flat glass front to the station and a round bay, which ends in an
// open storey under a white ring on posts (docs/districts/seoulstn.md: photographs, measures).
import { Face, inset, outward, rgb, type Hole, type Kit, type V2 } from '../../kit';
import { inside } from '../ydp/fittings';
import { storeyOf } from '../itaewon/rooms';
import { ashtray, bench, bike, camera, condenserUnit, door, grille, mast, notice, pipe, racks, sconce, tree, win } from './bits';
import { DARK, DECK, L, STEEL, every, front, kerb, roofPlant, roofTop } from './parts';

export function cityTower(k: Kit) {
  const flat: V2[] = [[4263.8, 315.35], [4296, 301.6], [4300.5, 308.5], [4315.75, 333.35], [4316, 336.8], [4305.75, 352.45], [4293.4, 355.75], [4290.75, 349.1]];
  const bay: V2[] = [[4290.75, 349.1], [4287.45, 350.45], [4284.65, 351.7], [4281.9, 351.1], [4279.4, 349.9], [4276.2, 348.2], [4273.7, 346.45], [4270.85, 344.05], [4268.9, 342.3], [4266.6, 339.45], [4265.1, 336.5], [4263.7, 333.5], [4262.5, 330.3], [4262.45, 328.75], [4263.5, 326.35], [4265.35, 325.4], [4267.5, 324.6], [4280, 319]];
  const stone = L(rgb(150, 147, 141), 1.3, 0.58), white = L(rgb(190, 193, 194), 1.5, 0), gap = L(rgb(44, 50, 56)), blue = rgb(38, 60, 78), FH = 4.05, base = 5.6, N = 20, top = base + N * FH, roof = 90.6;
  /** Level bands at every floor, a broad one and a narrow one by turns; `two`: the broad one is a pair with a groove between. */
  const bands = (f: Face, a: number, b: number, n: number, two: boolean) => {
    f.glass(a, b, base, base + n * FH, 0, { nu: Math.max(1, Math.round((b - a) / 1.6)), nv: n, col: blue, line: 0.022, use: 0 });
    for (let i = 0; i <= n; i++) {
      const y = base + i * FH, broad = i % 2 === 0;
      if (broad && two) f.box('metal', a, b, y, y + 0.24, 0, 0.22, white), f.rect('metal', a, b, y + 0.24, y + 0.56, 0.06, gap), f.box('metal', a, b, y + 0.56, y + 0.8, 0, 0.22, white);
      else f.box('metal', a, b, y, y + (broad ? 0.86 : 0.3), 0, broad ? 0.26 : 0.2, white);
      if (broad) k.detail(() => f.box('metal', a, b, y + (two ? 0.8 : 0.86), y + (two ? 0.84 : 0.9), 0, 0.3, L(rgb(150, 154, 156)))); // (its sill)
    }
  };
  // ---- the flat sides
  for (const f of k.faces(flat)) {
    if (f.len > 40) continue;
    const nn = f.n[1] < -0.85, west = f.len < 12 && f.n[0] < -0.5;
    if (nn) {
      // the station's side: the fin's edge at the right, its bands stopping short of it, a stone edge at the left
      const a = 3.2, b = f.len - 5;
      f.rect('stone', 0, a, base, roof - 1.9, 0, stone), f.box('stone', b, f.len, base, roof, -0.4, 0.5, stone), bands(f, a, b, N, true);
      k.detail(() => { for (let i = 0; i <= N; i += 2) f.box('metal', b - 1.5, b - 0.1, base + i * FH - 0.14, base + i * FH + 0.94, 0.02, 0.26, white); });
      // the plant storey under the roof: dark slots between white posts, a cornice in pieces
      f.glass(a, b, top + 0.3, top + 2.2, 0.1, { nu: 12, nv: 1, col: rgb(50, 56, 60), line: 0.05, use: -1 });
      f.box('metal', 0, b, roof - 1.9, roof, -0.6, 0.4, L(white.col, 2.2, 0));
      k.detail(() => { for (const u of every(0.2, b - 0.2, 12)) f.box('metal', u - 0.12, u + 0.12, top + 0.3, roof - 1.9, 0.05, 0.3, white); for (const u of every(0.4, b - 0.4, 24)) f.box('metal', u - 0.28, u + 0.28, roof - 0.62, roof - 0.34, 0.4, 0.41, gap); });
    } else if (west) f.rect('stone', 0, f.len, base, roof, 0, stone);
    else if (f.len < 4) f.rect('stone', 0, f.len, base, top + 0.4, 0, stone), f.box('metal', 0, f.len, top + 0.4, roof, -0.6, 0.3, white);
    else {
      f.rect('stone', 0, 1.2, base, top + 0.4, 0.02, stone), f.rect('stone', f.len - 1.2, f.len, base, top + 0.4, 0.02, stone), bands(f, 1.2, f.len - 1.2, N, true);
      f.box('metal', 0, f.len, top + 0.9, roof, -0.6, 0.3, L(white.col, 2.2, 0));
    }
    // their foot: shops' windows to the station, sunk windows, a loading door and pipes behind
    if (nn) { f.rect('stone', 0, 1, 0, base, 0, stone), f.box('stone', f.len - 5, f.len, 0, base, -0.4, 0.5, stone), f.box('stone', 0, f.len - 5, 4.9, base, -1, 0.1, stone); continue; }
    if (f.len < 6) { f.rect('stone', 0, f.len, 0, base, 0, stone); continue; }
    const n = Math.round(f.len / 4.4), w = f.len / n, dock = f.len > 20 ? 1 : -1, hs: Hole[] = [];
    for (let i = 0; i < n; i++) hs.push(i === dock ? { u0: i * w + 0.4, u1: (i + 1) * w - 0.4, y0: 0, y1: 3.6 } : { u0: i * w + 0.7, u1: (i + 1) * w - 0.7, y0: 1.1, y1: 3.9 });
    f.wall('stone', 0, f.len, 0, base, hs, stone);
    hs.forEach((h, i) => {
      if (i === dock) { f.reveal('stone', h, 0.5, stone), f.rect('metal', h.u0, h.u1, 0, 3.6, -0.5, L(rgb(132, 136, 138), 0, 0.12)); k.detail(() => { for (const u of [h.u0, h.u1 - 0.12]) f.box('conc', u, u + 0.12, 0, 1, 0, 0.14, L(rgb(170, 150, 70)), true); }); return; }
      win(k, f, h, { deep: 0.35, wall: stone, col: rgb(60, 74, 82), nu: 2, nv: 2, use: 0 });
      if (i % 3 === 2) grille(k, f, h.u0, h.u1, 0.25, 0.85);
      if (i % 3 === 0) condenserUnit(f, (h.u0 + h.u1) / 2, 0.06);
    });
    pipe(k, f, 0.5, 0, base), pipe(k, f, f.len - 0.5, 0, base), camera(k, f, f.len / 2, 4.5), sconce(k, f, w, 3.2), sconce(k, f, f.len - w, 3.2);
  }
  // ---- the fin's own west side carries the name
  k.block('stone', [[4263.8, 315.35], [4268.6, 313.3], [4272.4, 322.6], [4267.5, 324.6]], 0, roof, stone);
  const w = new Face(k, [4263.8, 315.35], [4267.5, 324.6]);
  w.letters('seoulstn_city', 5.2, 76.4, 2.9, { col: rgb(58, 60, 64), side: rgb(30, 31, 34), d: 0.06, t: 0.34, night: 0.9, day: 0.02, down: 1.25 });
  { // (the mark over it: a square frame with its corner open)
    const g = { col: rgb(58, 60, 64), aux: [0.02, 0.9, 0] as [number, number, number] }, y = 80.6, u = 3.85;
    for (const [a, b, c, d] of [[0, 2.7, 0, 0.45], [0, 0.45, 0, 2.7], [0, 1.9, 2.25, 2.7], [2.25, 2.7, 0, 1.8], [1, 1.7, 1, 1.7]]) w.plate('face', [[u + a, y + c], [u + b, y + c], [u + b, y + d], [u + a, y + d]], 0.06, 0.4, g, L(rgb(30, 31, 34)));
  }
  w.box('stone', -0.06, w.len + 0.06, 11, 11.3, 0, 0.04, L(rgb(110, 108, 104))), sconce(k, w, 2, 3.4, { w: 0.08, up: true }), sconce(k, w, 7, 3.4, { w: 0.08, up: true }), camera(k, w, 9, 4.4);
  // the address cut by the corner, a stone bench along it
  w.letters('seoulstn_city_no' as any, 4.6, 2.1, 0.62, { col: rgb(196, 198, 196), side: rgb(110, 112, 112), d: 0.02, t: 0.05, day: 0.05, night: 0.5 });
  // ---- the round bay
  const B = k.faces(bay).filter((f) => f.len < 9), NB = 17, by = base + NB * FH, ring0 = 80.4, ring1 = 82.9;
  for (const f of B) bands(f, 0, f.len, NB, false);
  k.cap('conc', bay, by + 0.3, L(DECK));
  // the open storey: round posts at the edge, glass set back behind them, the broad ring they carry
  for (const f of k.faces(inset(bay, 1.7))) if (f.len < 9) f.glass(0, f.len, by + 0.3, ring0, 0, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 2, col: rgb(72, 92, 104), line: 0.03, use: 0 }), k.detail(() => f.box('metal', -0.06, 0.06, by + 0.3, ring0, -0.05, 0.08, white));
  for (let i = 1; i < 16; i += 2) { const p = bay[i], q = inset(bay, 0.55)[0] && p, d = Math.hypot(q[0] - 4280, q[1] - 334); k.tube('metal', q[0] + ((4280 - q[0]) / d) * 0.6, q[1] + ((334 - q[1]) / d) * 0.6, 0.38, by + 0.86, ring0, white, 12); }
  { const o = inset(bay, -0.75); k.block('metal', o, ring0, ring1, L(white.col, 1.5, 0), true, L(DECK)); for (const f of k.faces(o)) if (f.len < 9) f.box('metal', 0, f.len, ring0 - 0.16, ring0, -0.3, 0.1, white), k.detail(() => { f.box('metal', 0, f.len, ring0 + 1.18, ring0 + 1.26, 0, 0.03, gap), f.box('lamp', f.len * 0.3, f.len * 0.3 + 0.25, ring0 - 0.02, ring0 - 0.01, -1.3, -1.1, { col: rgb(255, 232, 196) }, true); }); }
  { const f = new Face(k, bay[13], bay[9]), m = f.part(0, f.len, 1.6); m.letters('seoulstn_city_bay' as any, m.len / 2 - 0.3, by - 3.1, 1.5, { col: rgb(88, 92, 98), side: rgb(48, 50, 54), d: 0, t: 0.25, night: 1, day: 0.03, fit: 9.4 }), k.detail(() => { for (const u of every(1.5, m.len - 1.5, 5)) k.bar('metal', m.at(u, by - 3.15, 0.1), m.at(u, by - 3.15, -1.7), 0.08, 0.08, L(DARK)); m.box('metal', 1, m.len - 1, by - 3.2, by - 3.1, 0, 0.2, L(DARK), true); }); }
  // ---- roofs
  k.cap('conc', flat, roof - 1.4, L(DECK)), roofPlant(k, 4294, 330, roof - 1.4, 17, 13, 4.2, 0.42, 11), roofTop(k, outward(flat), roof, roof - 1.4, 7, { gear: 7, rail: true, out: 0.42 });
  for (const p of [[4270, 316], [4272, 319.6]] as V2[]) mast(k, p, roof, 5), mast(k, [p[0] + 1.4, p[1] + 0.6], roof, 3.2);
  // ---- street level, north: the lobby and its shops behind tall glass, a long flat canopy over the middle doors
  const g = new Face(k, [4296, 301.6], [4263.8, 315.35]);
  front(k, g, 1, g.len - 5, 0, 4.9, 6, 0.8, stone, ['lobby', 'cafe', 'bank', 'office'], 4, { d: -0.7, door: [2, 3], frame: rgb(120, 126, 130) });
  g.box('metal', 10.2, 20.6, 3.5, 3.85, 0, 2.6, white, true), g.letters('seoulstn_city_bay' as any, 15.4, 3.9, 0.5, { col: rgb(206, 208, 206), d: 2.3, t: 0.08, night: 1.1, day: 0.1 });
  k.detail(() => { for (const u of [11.5, 13.5, 15.4, 17.3, 19.3]) g.box('lamp', u - 0.14, u + 0.14, 3.47, 3.5, 1.2, 1.48, { col: rgb(255, 234, 200) }, true); for (const u of [10.6, 20.2]) g.k.bar('metal', g.at(u, 5.2, 0), g.at(u, 3.85, 2.3), 0.06, 0.06, L(STEEL)); for (const y of [0.16, 0.32]) g.box('stone', 10.2, 20.6, y - 0.16, y, 0, y > 0.2 ? 0.01 : 0.02, stone); });
  kerb(k, g, 1.5, g.len - 1, 5, { beds: [[1.6, 5], [5.8, 9.4], [21.4, 25], [25.8, 29]], d: 0.35, post: 3.2, gap: 3 }), ashtray(k, ...g.at(9.8, 0, 1)), bench(k, g, 21.8, 24, 1.6);
  // ---- round the bay: a coffee house in the whole curve behind bent glass, its floor, counter, tables and guests really there
  { const r = inset(bay, 0.45), F = k.faces(r), open = F.map((_, i) => i).filter((i) => F[i].len < 9);
    storeyOf(k, r, 0.1, 4.7, open, { floor: rgb(122, 104, 86), wall: rgb(150, 134, 116), ceil: rgb(74, 72, 70), lit: 1 });
    for (const f of k.faces(bay)) if (f.len < 9) f.rect('stone', 0, f.len, 4.7, base, 0.1, stone), f.box('stone', 0, f.len, 4.55, 4.72, -0.5, 0.16, stone), f.box('stone', 0, f.len, 0, 0.35, -0.5, 0.04, stone);
    F.forEach((f, i) => { if (f.len > 9) return; f.pane(0, f.len, 0.35, 4.6, 0, 0.1, 1.15), k.detail(() => { f.box('metal', -0.04, 0.04, 0.35, 4.6, -0.04, 0.09, L(DARK)), f.box('metal', 0, f.len, 2.9, 2.96, 0, 0.07, L(DARK)), f.box('metal', 0, f.len, 0.35, 0.43, 0, 0.09, L(DARK)); }); if (i % 4 === 0 && f.len > 2) notice(k, f, f.len / 2, 1.3, 0.3, 0.42, 0.02); });
    // (looking in from the west)
    const s = new Face(k, [4263.7, 331], [4272.5, 345.6]), q = inside(k, s, 0.12, 0, 77), T = rgb(176, 136, 92);
    k.detail(() => {
      q.box(4.5, 13.5, 0, 1.08, 7.2, 7.9, rgb(70, 62, 56)), q.box(4.4, 13.6, 1.08, 1.13, 7.1, 8, rgb(196, 190, 178)), q.box(6, 7, 1.13, 1.6, 7.3, 7.8, rgb(170, 172, 174)), q.box(8, 9.6, 1.13, 1.5, 7.3, 7.8, rgb(206, 176, 128), 0.5), q.who(7.6, 8.5), q.who(10.6, 8.4), q.who(9, 6.2, false, 3);
      s.pic('menu', 6, 11.5, 2.5, 3.6, -9.4, 0.9, 6);
      for (const [u, v] of [[2.5, 2.4], [5.5, 2], [8.5, 1.8], [11.5, 2], [14, 2.8], [3.5, 5], [11, 4.6], [6.8, 4.4]]) { q.box(u - 0.35, u + 0.35, 0.7, 0.74, v - 0.35, v + 0.35, T), q.box(u - 0.03, u + 0.03, 0, 0.7, v - 0.03, v + 0.03, rgb(40, 40, 42)); for (const e of [-0.75, 0.75]) q.box(u + e - 0.2, u + e + 0.2, 0.42, 0.46, v - 0.2, v + 0.2, rgb(60, 52, 46)), q.box(u + e * 1.25 - 0.02, u + e * 1.25 + 0.02, 0.46, 0.9, v - 0.2, v + 0.2, rgb(60, 52, 46)); if (q.R() < 0.7) q.who(u - 0.75, v, true, 1.57); if (q.R() < 0.5) q.who(u + 0.75, v, true, -1.57); q.bar([u, 4.5, v], [u, 2.6, v], 0.015, rgb(20, 20, 20)), q.box(u - 0.16, u + 0.16, 2.4, 2.6, v - 0.16, v + 0.16, rgb(255, 222, 170), 2.4); }
    });
    const e = F.find((f) => f.len > 3.3 && f.len < 9 && f.n[0] < -0.5)!; door(k, e, e.len / 2 - 0.9, e.len / 2 + 0.9, 0.1, 2.5, 0.02, { leaves: 2, col: DARK });
    { const m = new Face(k, bay[12], bay[9]).part(0, 9.6, 0.9); m.letters('seoulstn_city_cafe' as any, 5, 4.86, 0.5, { col: rgb(208, 206, 198), d: -0.05, t: 0.08, night: 1.2, day: 0.08 }); }
    for (const [x, z, s] of [[4258.8, 333.6, 5], [4261.5, 343.2, 9], [4271.5, 351.2, 14]]) k.tube('stone', x, z, 0.75, 0, 0.5, L(rgb(140, 138, 132)), 16), k.detail(() => tree(k, x, 0.45, z, 5.4, s, 1.4));
    racks(k, w, 3, 1.1, 4), bike(k, ...w.at(3.4, 0, 1.15), 1.2, rgb(70, 92, 104)); }
}
