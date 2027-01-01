// The corner block by the crossing (세종대로 159): eight storeys of cream panels with ribbons of window over three black ones,
// whose face is crossed by thin lines of light; four shops and the way up to the offices; a board of letters on the roof.
// Read off three panoramas of 2023-12-03 (docs/districts/gwanghwamun.md).
import { Face, rgb, rng, type Hole, type Kit, type V2 } from '../../kit';
import type { NameId } from '../../letters';
import { rail } from '../itaewon/parts';
import { cables, camera, condenser, drain, gas, meters, roofUnit } from '../ydp/fittings';
import { BLACK, DARK, directory, easel, facing, flat, front, G, L, notice, parlour, soffit, STEEL } from './lib';

const N = (id: string) => id as NameId;

export function cornerBlock(k: Kit) {
  const ring: V2[] = [[4492.45, -1464.5], [4490.8, -1463.6], [4479.05, -1474.95], [4486.2, -1480.25], [4491.8, -1482.1]];
  const cream = L(rgb(172, 160, 130), 1.96, 1.63), side = L(rgb(140, 127, 98)), black = L(rgb(34, 34, 35), 1.3, 1.62), T = 37.8, y0 = 11.2, n = 8, fh = 3.26, H1 = 3.3;
  const R = rng(196), trim = L(rgb(176, 174, 162)), f = facing(k, ring, 1, 0), W = f.len;
  for (const g of k.faces(ring)) {
    const w = g.len, e = w > 14 ? 1.75 : 1.5, street = g.len === f.len;
    if (w < 3) { g.rect('stone', 0, w, y0, T, 0, cream), g.rect('stone', 0, w, 0, y0, 0.05, black); continue; }
    // ---- the cream storeys: a ribbon each, in three groups of panes whose lower lights open
    const a = street ? e : w > 14 ? 3 : 2, b = w - a, H: Hole[] = Array.from({ length: n }, (_, j) => ({ u0: a, u1: b, y0: y0 + j * fh + 0.36, y1: y0 + j * fh + 1.88 }));
    g.wall('stone', 0, w, y0, T, H, cream);
    H.forEach((h, j) => {
      g.reveal('stone', h, 0.24, side);
      const m = Math.max(3, Math.round((h.u1 - h.u0) / 1.38)), s = (h.u1 - h.u0) / m, lit = R();
      g.glass(h.u0, h.u1, h.y0, h.y1, -0.24, { nu: m, nv: 1, col: lit > 0.7 ? rgb(52, 74, 70) : lit > 0.3 ? rgb(34, 44, 48) : rgb(42, 54, 56), line: 0.035, use: 0 });
      k.detail(() => {
        g.box('metal', h.u0, h.u1, h.y0, h.y0 + 0.07, -0.24, -0.12, trim), g.box('metal', h.u0, h.u1, h.y1 - 0.06, h.y1, -0.24, -0.14, trim);
        g.box('stone', h.u0 - 0.05, h.u1 + 0.05, h.y0 - 0.07, h.y0, -0.05, 0.07, L(rgb(150, 138, 108)), true);
        for (let i = 0; i < m; i++) {
          const u = h.u0 + i * s;
          if (i % 3 === 0) g.box('metal', u - (i ? 0.05 : 0), u + 0.06, h.y0, h.y1, -0.24, -0.12, trim);
          // the awning light at the foot of two panes in three: its frame, now and then pushed open
          if (i % 3 !== 1) {
            const q = { u0: u + 0.06, u1: u + s - 0.03, y0: h.y0 + 0.08, y1: h.y0 + 0.58 };
            g.frame(q, -0.24, 0.05, 0.06, trim);
            if (R() > 0.82) k.quad('metal', g.at(q.u0, q.y1, -0.18), g.at(q.u0, q.y0, 0.02), g.at(q.u1, q.y0, 0.02), g.at(q.u1, q.y1, -0.18), L(rgb(70, 88, 90))), k.quad('metal', g.at(q.u1, q.y1, -0.17), g.at(q.u1, q.y0, 0.03), g.at(q.u0, q.y0, 0.03), g.at(q.u0, q.y1, -0.17), L(rgb(96, 112, 114)));
          }
        }
      });
      // (names on the glass of two storeys)
      if (street && j === 6) g.rect('metal', 8.1, 10.9, h.y0 + 0.62, h.y1 - 0.1, -0.19, L(rgb(44, 70, 112))), g.letters('law', 9.5, h.y0 + 0.86, 0.4, { col: rgb(196, 200, 204), d: -0.185, t: 0.02, day: 0.1, night: 0.8, fit: 2.5 });
      if (street && j === 7) g.letters(N('gb_trip'), 3.4, h.y0 + 0.78, 0.42, { col: rgb(176, 190, 206), d: -0.19, t: 0.02, day: 0.08, night: 0.6 });
      if (street && j === 3) g.letters(N('gb_tax'), 3.9, h.y0 + 0.78, 0.38, { col: rgb(190, 192, 184), d: -0.19, t: 0.02, day: 0.08, night: 0.6 });
    });
    g.box('metal', 0, w, T - 0.02, T + 0.07, -0.3, 0.06, L(rgb(120, 118, 110)), true);
    g.box('metal', 0, w, y0 - 0.1, y0 + 0.03, 0, 0.12, L(rgb(64, 64, 66)), true);
    if (street) continue;
    // ---- the sides nobody fronts: black below too, two rows of small windows, a door for the bins
    const q: Hole[] = [];
    for (const y of [5.0, 8.3]) for (let u = 1.4; u < w - 2; u += 3.1) q.push({ u0: u, u1: u + 1.5, y0: y, y1: y + 1.3 });
    const door: Hole = { u0: w * 0.45, u1: w * 0.45 + 1, y0: 0.05, y1: 2.15 };
    g.wall('stone', 0, w, 0, y0, [...q, door], black, 0.05);
    for (const h of q) g.reveal('stone', h, 0.2, black, 0.05), g.glass(h.u0, h.u1, h.y0, h.y1, -0.14, { nu: 2, nv: 1, col: rgb(44, 54, 58), line: 0.035, use: 2 });
    g.reveal('stone', door, 0.16, black, 0.05), g.rect('metal', door.u0, door.u1, door.y0, door.y1, -0.1, L(rgb(82, 86, 88), 0, 0));
    k.detail(() => { g.frame(door, -0.1, 0.06, 0.08, L(DARK)), g.box('metal', door.u1 - 0.18, door.u1 - 0.1, 1, 1.12, -0.1, 0, L(STEEL)), g.box('metal', door.u0 - 0.2, door.u1 + 0.2, 2.4, 2.46, 0.05, 0.7, L(DARK), true); for (const u of [w * 0.2, w * 0.72]) g.box('metal', u, u + 0.7, 3.1, 3.6, 0.05, 0.12, L(rgb(70, 72, 74), 0, 0.07)); });
  }

  // ---- the black face: panels, two rows of narrow windows with their blinds down towards the north end
  const tall: Hole[] = [[7.0, 8.0], [10.5, 11.4], [14.5, 15.3]].flatMap(([a, b]) => [[4.55, 6.15], [7.45, 9.3]].map(([c, d]) => ({ u0: a, u1: b, y0: c, y1: d })));
  f.wall('stone', 0, W, H1, y0, tall, black, 0.05);
  for (const h of tall) f.reveal('stone', h, 0.16, black, 0.05), f.glass(h.u0, h.u1, h.y0, h.y1, -0.11, { nu: 1, nv: 1, col: rgb(84, 82, 74), line: 0.03, use: 2 }), k.detail(() => f.frame(h, -0.11, 0.05, 0.1, L(rgb(70, 70, 72))));
  // (the lines of light let into it: two long crosses and what is left of a third)
  for (const [a, b, c, d] of [[0.2, 10.9, 6.9, 4.2], [0.3, 5.9, 5.3, 10.9], [6.2, 10.9, 13.0, 4.1], [9.0, 4.0, 15.9, 10.9], [13.6, 10.9, 17.4, 7.1], [2.2, 3.9, 4.0, 5.7]]) {
    k.bar('face', f.at(a, b, 0.06), f.at(c, d, 0.06), 0.026, 0.03, G(rgb(150, 152, 150), 0.02, 0.75), [f.n[0], 0, f.n[1]]);
  }
  const ch = facing(k, ring, -0.48, 0.88);
  // ---- the shops: how deep each can be is what the house leaves it
  const c1 = 3.72, c2 = 7.3, c3 = 12.3, c4 = 15.45, D = -0.35, h0 = 0.12, h1 = 2.95;
  for (const [a, b] of [[0, 0.45], [c1 - 0.12, c1 + 0.12], [c2 - 0.14, c2 + 0.14], [c3 - 0.14, c3 + 0.14], [c4, W]]) f.box('stone', a, b, 0, h1, D - 0.1, 0.05, black, true);
  f.box('stone', 0, W, h1, H1, D - 0.1, 0.05, L(BLACK, 1.3, 0), true), f.box('stone', 0.4, c4, 0, h0, D - 0.3, 0.03, L(rgb(120, 118, 112), 0.9, 0));
  const shops: [number, number, number, Parameters<typeof parlour>[5], number[]][] = [[0.45, c1 - 0.12, 2.3, 'cakes', [2.3]], [c1 + 0.12, c2 - 0.14, 4.6, 'soap', [5.9]], [c2 + 0.14, c3 - 0.14, 5.6, 'choc', [9.0]], [c3 + 0.14, c4, 5.2, 'lobby', [13.1]]];
  shops.forEach(([a, b, deep, kind, doors], i) => {
    parlour(k, f, [a, b, h0, h1], D, deep, kind, 159 + i * 7), f.pane(a, b, h0, h1, D, 0.1, 1.1), front(f, a, b, h0, h1, D, { doors: doors.map((u) => Math.min(u, b - 1.32)), dw: 1.3, step: 1.25, transom: 2.2, col: i === 2 ? rgb(92, 74, 50) : rgb(50, 52, 56) });
    notice(f, a + 0.16, 1.35, 0.3, 0.42, D + 0.01), notice(f, b - 0.44, 1.2, 0.24, 0.34, D + 0.01, rgb(150, 162, 160));
  });
  const word = (id: string, u: number, h: number, c = rgb(206, 206, 200), y = 3.02) => f.letters(N(id), u, y, h, { col: c, side: rgb(70, 70, 72), d: 0.07, t: 0.05, day: 0.06, night: 1.1 });
  word('gb_tea', 2.05, 0.3), word('gb_soap', 5.5, 0.2, undefined, 3.06), word('gb_cacao', 9.3, 0.34, undefined, 3.0), word('gb_cacao2', 13.8, 0.2, rgb(188, 166, 120), 3.06);
  soffit(f, 0.6, c4, h1, -0.15, 12, { wall: D + 0.05, fall: 1.4 });
  directory(f, 15.72, 17.1, 0.6, 3.05, 0.06, 13);
  camera(f, 12.3, 3.75, 0.05), camera(ch, 0.9, 3.4, 0.05);
  k.detail(() => {
    // a mat at the lift hall, its keypad, a hand rail by the step, posters stood out before two shops
    f.box('conc', 12.9, 14.8, 0.0, 0.03, 0.1, 1.5, L(rgb(64, 62, 60))), f.box('metal', c4 + 0.06, c4 + 0.2, 1.2, 1.5, 0.05, 0.09, L(rgb(150, 152, 152))), f.rect('face', c4 + 0.09, c4 + 0.17, 1.38, 1.46, 0.095, G(rgb(110, 150, 170), 0.1, 0.8));
    f.box('stone', 0.5, c4, 0, 0.06, 0.03, 0.4, L(rgb(126, 124, 118), 1.2, 0), true);
    // the speakers under the roof at the corner, seen on the photograph
    for (const y of [33.6, 30.4]) ch.box('metal', 0.55, 1.25, y, y + 0.75, 0.05, 0.5, L(DARK), true), ch.box('metal', 0.85, 0.95, y - 0.3, y + 0.9, 0, 0.1, L(STEEL));
  });
  easel(f, 8.3, 1.25, 'gb_choc'), easel(f, 1.5, 1.2, 'gb_cake', 0.55, 1.0);
  f.wash(0.5, 4.2, H1 + 0.05, 7, 0.06, rgb(20, 19, 17)), f.wash(7.6, 12, H1 + 0.05, 7, 0.06, rgb(20, 19, 17));

  // ---- behind: pipes, meters, units on the lane
  const w1 = facing(k, ring, -0.69, 0.72), w2 = facing(k, ring, -0.6, -0.8), w3 = facing(k, ring, -0.3, -0.95);
  drain(w1, 0.5, 0, T, 0.05, rgb(150, 138, 108), 0.06), drain(w1, w1.len - 0.5, 0, T, 0.05, rgb(150, 138, 108), 0.06), drain(w2, 0.4, 0, T, 0.05, rgb(150, 138, 108), 0.06);
  gas(w1, 11.6, 1.1, 3.2, 0.05), meters(w2, 1.2, 1.4, 4, 0.05), cables(w1, 1, w1.len - 1, 4.2, 0.06, 3, 5), camera(w2, 4.4, 3.4, 0.05);
  for (let i = 0; i < 4; i++) condenser(w1, 2 + i * 1.15, 0.1, 0.05, i % 2 === 0);
  for (let i = 0; i < 6; i++) condenser(w3, 0.9 + (i % 3) * 1.6, y0 + 2.15 + Math.floor(i / 3) * fh * 2, 0, false, true);
  for (let j = 0; j < 7; j += 2) condenser(w2, 1, y0 + 0.5 + j * fh, 0), condenser(w2, w2.len - 1, y0 + 0.5 + j * fh, 0);

  // ---- the roof: stair head, cooling, a tank; the board of letters over the front and round the corner on a frame of steel
  flat(k, ring, T, 0.75, 0.25, L(rgb(150, 138, 108), 1.96, 0));
  const y = T - 0.75, B0 = T + 0.45, B1 = T + 9.7, navy = L(rgb(24, 28, 38), 0, 0.3);
  f.box('conc', 8, 12.2, y, y + 2.9, -7.4, -3.9, L(rgb(160, 152, 132), 2, 0), true), f.box('conc', 7.8, 12.4, y + 2.9, y + 3.1, -7.6, -3.7, L(rgb(120, 118, 110)), true);
  k.detail(() => {
    f.box('metal', 11, 11.9, y, y + 2.05, -3.9, -3.84, L(rgb(92, 102, 104)));
    for (let i = 0; i < 4; i++) roofUnit(f, 12.8 + (i % 2) * 1.3, y, -3.4 - Math.floor(i / 2) * 1.5);
    const t = f.xz(6, -4.6); k.tube('metal', t[0], t[1], 1.0, y + 0.3, y + 2.4, L(rgb(150, 158, 158), 0.5, 0), 16);
    for (let i = 0; i < 4; i++) k.box('metal', t[0] + Math.cos(i * 1.57 + 0.8) * 0.75, y, t[1] + Math.sin(i * 1.57 + 0.8) * 0.75, 0.05, 0.3, 0.05, 0, L(STEEL));
    f.wire('metal', [[6, y + 0.4, -3.6], [6, y + 0.4, -2], [13, y + 0.4, -2]], 0.07, L(rgb(160, 160, 154)));
    for (let u = 1; u < W; u += 2.05) { k.bar('metal', f.at(u, B1 - 1.2, -0.95), f.at(u, y, -Math.min(3.6, 1 + u * 0.7)), 0.1, 0.1, L(STEEL)), k.bar('metal', f.at(u, B1 - 5, -0.95), f.at(u, y, -Math.min(2.4, 0.9 + u * 0.5)), 0.08, 0.08, L(STEEL)); f.box('metal', u - 0.05, u + 0.05, y, B1, -1.05, -0.9, L(STEEL)); }
    for (const v of [B0 + 0.4, B0 + 3.3, B0 + 6.3, B1 - 0.3]) f.box('metal', 0.5, W - 0.2, v, v + 0.1, -1.02, -0.9, L(STEEL), true);
  });
  const C = f.xz(0.1, -0.2), A2: V2 = [4488.6, -1466.0], s = new Face(k, A2, C);
  f.box('metal', 0.1, W - 0.5, B0, B1, -0.9, -0.2, navy, true), s.box('metal', 0, s.len, B0, B1, -0.6, 0, navy, true);
  const put = (id: string, u: number, v: number, h: number, c = rgb(198, 200, 204), al: 'left' | 'right' = 'left') => f.letters(N(id), u, v, h, { col: c, side: rgb(90, 92, 98), d: -0.19, t: 0.12, day: 0.1, night: 1.25, align: al });
  put('gb_board', 1.9, B0 + 3.6, 2.35), put('gb_board2', 2.0, B0 + 7.0, 0.82), put('gb_lz', W - 1.3, B1 - 1.3, 0.75, undefined, 'right'), put('gb_board2', W - 1.3, B0 + 1.2, 0.5, undefined, 'right');
  rail(k, f, [[13.2, y, -6.6], [13.2, y, -4.2], [16.6, y, -4.2]], 1.05, L(STEEL), 3);
  k.cap('stone', ring, 0.05, L(rgb(150, 146, 138), 0.9, 0.9));
}
