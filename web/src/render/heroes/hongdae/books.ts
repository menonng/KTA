// 와우산로 177: the red corner with the second-hand bookshop.
import { guest, I, room } from '../indoors';
import { Face, rgb, rng, shade, type Hole, type Kit, type RGB, type V2 } from '../kit';
import { BLACK, boardLamp, cables, condenser, drain, G, gas, L, meters, roofUnit, sash } from './parts';

/** A shop so full of old books that they stand to the ceiling behind the glass: crates below, flat piles over them, tubes of light. `open`: one walks in, shelves at the back. */
function stacked(k: Kit, f: Face, a: number, b: number, y0: number, y1: number, d: number, seed: number, open = false) {
  const R = rng(seed), deep = open ? 1.9 : 1.3, H = y1 - y0, C = [rgb(176, 166, 146), rgb(120, 84, 66), rgb(70, 84, 104), rgb(150, 70, 58), rgb(92, 104, 84), rgb(190, 184, 170), rgb(60, 58, 62), rgb(164, 134, 88)], pick = () => shade(C[Math.floor(R() * 8)], 0.75 + R() * 0.4);
  room(k, f, a, b, y0, y1, d - 0.03, deep, { floor: rgb(112, 104, 92), wall: rgb(126, 104, 80), ceil: rgb(176, 176, 170), lamps: 'none' });
  f.pane(a, b, y0, y1, d, 0.1, 1);
  k.detail(() => {
    for (let u = a + 0.3; u < b - 0.9; u += 1.9) f.box('inn', u, Math.min(b - 0.2, u + 1.3), y1 - 0.1, y1 - 0.06, d - 0.6, d - 0.5, I(rgb(246, 250, 244), 0.5, 3));
    const pile = (u0: number, u1: number, from: number, to: number, v: number) => { for (let y = from; y < to; ) { const t = 0.022 + R() * 0.045, e = R() * 0.05; f.rect('inn', u0 + e * 0.6, u1 - e, y + 0.003, y + t, d - v - e, I(pick(), v, 0.05)); y += t; } };
    if (!open) {
      for (let y = y0; y < y0 + H * 0.45; y += 0.2) for (let u = a + 0.02 + R() * 0.1; u < b - 0.1; ) { const w = 0.16 + R() * 0.14; f.rect('inn', u, Math.min(b, u + w - 0.01), y + 0.005, y + 0.19, d - 0.2 - R() * 0.02, I(shade(rgb(138, 118, 92), 0.7 + R() * 0.5), 0.2, 0.05)); u += w; }
      for (let u = a + 0.02; u < b - 0.15; ) { const w = 0.2 + R() * 0.09; pile(u, Math.min(b, u + w - 0.01), y0 + H * 0.45, y0 + H * (0.68 + R() * 0.17), 0.24 + R() * 0.15); u += w; }
    } else {
      for (let r = 0; r < 7; r++) { const y = y0 + 0.1 + r * 0.36; f.box('inn', a, b, y - 0.02, y, d - deep + 0.02, d - deep + 0.3, I(rgb(104, 76, 52), deep)); for (let u = a + 0.03; u < b - 0.05; ) { const t = 0.022 + R() * 0.035; if (R() < 0.95) f.rect('inn', u, u + t, y, y + 0.2 + R() * 0.1, d - deep + 0.22, I(pick(), deep, 0.06)); u += t + 0.004; } }
      for (let u = a + 0.2; u < b - 0.6; u += 0.3) if (R() < 0.7) pile(u, u + 0.27, y0, y0 + 0.5 + R() * 0.7, 0.9 + R() * 0.25);
      for (const q of [0.34, 0.8]) { const p = f.at(a + (b - a) * q, y0, d - 1.35); guest(k, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]) + 2.6 * q, false, rgb(70, 76, 84), rgb(26, 22, 20), 1.3); }
    }
  });
}

/**
 * The red corner building beside it, a bookshop on its two lower floors. Measured with the tower
 * (tools/photo/brace.py): 12.7 m high, a black shop front to 6.45 m, two floors of boxed windows under
 * gold half moons at 7.0 and 9.9 m.
 */
export function redCorner(k: Kit) {
  const R0: V2 = [520.84, 55.89], R1: V2 = [519.11, 48.64], R2: V2 = [510.4, 45.03], ring: V2[] = [R0, R1, R2, [508.0, 50.4], [520.35, 56.15]];
  const red = rgb(170, 70, 60), R = L(red, 0.24, 0.12), gold = rgb(176, 138, 72), H = 12.7, wood = L(rgb(70, 48, 44)), BK = L(rgb(40, 40, 44), 0.6, 0);
  const plan: { f: Face; s: number; box: [number, number][]; plain: [number, number][]; ledge: number[]; shop: [number, number, number][]; aw: [number, number] }[] = [
    { f: new Face(k, R0, R1), s: 1.028, box: [[1.4, 3.73], [4.4, 6.7]], plain: [], ledge: [0, 1], shop: [[1.45, 6.65, 3.15]], aw: [0.96, 7.25] },
    { f: new Face(k, R1, R2), s: 1.028, box: [[0.75, 2.94], [3.88, 6.23]], plain: [[6.86, 8.76]], ledge: [1], shop: [[0.54, 3.18, 3.1], [3.7, 6.39, 3.08], [6.93, 8.82, 4.17]], aw: [0.5, 8.46] },
  ];
  const fronts = plan.map((p) => p.f);
  for (const f of k.faces(ring)) if (!fronts.some((g) => Math.hypot(g.n[0] - f.n[0], g.n[1] - f.n[1]) < 0.05 && f.len > 5)) {
    // the back: the same painted brick, small windows up one end, pipes, a painted strip of hills along its foot (the figure over it is left out)
    const hs: Hole[] = f.len > 8 ? [3.9, 6.9, 9.9].map((y) => ({ u0: f.len - 1.9, u1: f.len - 1.1, y0: y, y1: y + 0.72 })) : f.len > 4 ? [4.2, 7.2, 10.2].map((y) => ({ u0: 1.6, u1: 2.9, y0: y, y1: y + 1 })) : [];
    f.wall('brick', 0, f.len, -0.5, H, hs, R); for (const h of hs) sash(f, h, { m: 'brick', wall: R, r: 0.16, nu: 2, w: 0.05, frame: rgb(70, 72, 74), col: rgb(74, 86, 88), sill: L(rgb(120, 116, 110)) });
    if (f.len < 4) continue;
    const E = f.len, hill = (p: V2[], d: number, c: RGB) => f.plate('conc', p.filter(([u]) => u <= E).map(([u, y]) => [Math.min(u, E - 0.02), y] as V2), 0.005, 0.006 + d, L(c));
    if (E > 8) { f.rect('conc', 0.02, E - 0.02, -0.4, 2.9, 0.005, L(rgb(70, 96, 128))), hill([[0.02, 1.2], [1.4, 2.1], [2.6, 1.5], [4.4, 2.5], [6, 1.6], [7.6, 2.2], [9.4, 1.4], [11.5, 2.0], [13.5, 1.3], [13.5, 0.9], [0.02, 0.9]], 0.002, rgb(84, 116, 92)), hill([[0.02, 1.1], [13.5, 1.1], [13.5, 0.3], [0.02, 0.3]], 0.004, rgb(146, 138, 92)), hill([[0.02, 0.5], [3, 0.8], [7, 0.4], [11, 0.75], [13.5, 0.5], [13.5, -0.4], [0.02, -0.4]], 0.006, rgb(62, 92, 66)); }
    drain(f, 0.3, 0, H - 0.2, 0.01, rgb(150, 66, 56)), drain(f, E - 0.35, 0, H - 0.2, 0.01, rgb(150, 66, 56)), meters(f, E * 0.5, 1.3, 3, 0.02), gas(f, E * 0.5 + 1.6, 1, 4.1, 0.02), cables(f, 0.5, E - 0.5, 3.3, 0.01, 3, 6);
    for (let i = 0; i < 2; i++) condenser(f, 1.3 + i * 1.2, 0.15, 0.02, true), condenser(f, 1.3 + i * 1.2, 3.6, 0);
  }
  plan.forEach(({ f, s, box, plain, ledge, shop, aw }, side) => {
    const holes: Hole[] = [];
    for (const y of [6.99, 9.87]) {
      for (const [a, b] of box) holes.push({ u0: a * s + 0.12, u1: b * s - 0.12, y0: y + 0.12, y1: y + 1.42 });
      for (const [a, b] of plain) holes.push({ u0: a * s, u1: b * s, y0: y + 0.07, y1: y + 1.28 });
    }
    f.wall('brick', 0, f.len, 6.45, H, holes, R);
    holes.forEach((h, i) => {
      const plainOne = plain.length > 0 && i % 3 === 2;
      f.reveal('brick', h, plainOne ? 0.14 : 0.06, L(shade(red, 0.6)));
      const d = plainOne ? -0.14 : 0.05, slide = plainOne || (i + side) % 4 === 1 || (side === 1 && i % 3 < 2 && i !== 4);
      f.glass(h.u0, h.u1, h.y0, h.y1, d, { nu: 1, nv: 1, col: i % 2 ? rgb(72, 96, 96) : rgb(92, 114, 110), line: 0.01, dark: false, use: 1 });
      if (slide) k.detail(() => f.frame(h, d + 0.02, 0.08, 0.07, plainOne ? L(rgb(60, 54, 54)) : L(rgb(196, 198, 198)), { u: [(h.u0 + h.u1) / 2] }));
      if (plainOne) return;
      const c = (h.u0 + h.u1) / 2, r = (h.u1 - h.u0) / 2 - 0.12, sy = h.y1 + 0.12, n = 16;
      // the box round it: dark wood, gold on the cheeks
      f.box('metal', h.u0 - 0.13, h.u0, h.y0 - 0.1, h.y1 + 0.04, 0, 0.24, L(gold));
      f.box('metal', h.u1, h.u1 + 0.13, h.y0 - 0.1, h.y1 + 0.04, 0, 0.24, L(gold));
      f.box('metal', h.u0 - 0.17, h.u1 + 0.17, h.y0 - 0.16, h.y0, 0, 0.27, wood, true);
      f.box('metal', h.u0 - 0.36, h.u1 + 0.36, h.y1 + 0.03, h.y1 + 0.13, 0, 0.34, L(shade(gold, 0.92)), true);
      f.box('metal', h.u0 - 0.38, h.u1 + 0.38, h.y1 - 0.01, h.y1 + 0.03, 0, 0.36, wood, true);
      const P = (t: number, q: number, e: number) => f.at(c + Math.cos(t) * q, sy + Math.sin(t) * q, e);
      for (let j = 0; j < n; j++) {
        const a = (Math.PI * j) / n, b = (Math.PI * (j + 1)) / n;
        k.tri('conc', f.at(c, sy, 0.2), P(a, r, 0.2), P(b, r, 0.2), L(gold));
        k.quad('metal', P(b, r + 0.04, 0), P(b, r + 0.04, 0.23), P(a, r + 0.04, 0.23), P(a, r + 0.04, 0), wood);
        k.quad('metal', P(a, r, 0.23), P(a, r + 0.04, 0.23), P(b, r + 0.04, 0.23), P(b, r, 0.23), wood);
      }
      k.detail(() => {
        // a little lantern in the middle of the moon
        f.box('metal', c - 0.05, c + 0.05, sy + r * 0.34, sy + r * 0.62, 0.2, 0.36, L(BLACK));
        f.box('metal', c - 0.1, c + 0.1, sy + r * 0.62, sy + r * 0.66, 0.2, 0.4, L(BLACK));
        f.box('lamp', c - 0.035, c + 0.035, sy + r * 0.37, sy + r * 0.56, 0.36, 0.37, L(rgb(255, 226, 170)));
        if (i < box.length + plain.length && ledge.includes(i)) {
          f.box('metal', c - 0.62, c + 0.62, 6.52, 6.86, 0.02, 0.42, wood, true);
          for (let u = -0.5; u < 0.55; u += 0.2) f.box('metal', c + u - 0.02, c + u + 0.02, 6.86, 7.0, 0.36, 0.4, wood);
        }
      });
    });
    // the black shop front: books to the ceiling behind the first floor's glass
    const sh: Hole[] = shop.map(([a, b, y]) => ({ u0: a * s, u1: b * s, y0: y, y1: 5.52 }));
    f.wall('metal', 0, f.len, 2.7, 6.45, sh, BK, 0.06);
    f.box('metal', 0, f.len, 6.4, 6.5, -0.1, 0.14, L(BLACK), true);
    f.box('metal', 0, f.len, 5.62, 5.68, 0.06, 0.12, L(BLACK));
    for (const h of sh) {
      f.reveal('metal', h, 0.14, L(BLACK), 0.06);
      stacked(k, f, h.u0, h.u1, h.y0, h.y1, -0.08, 5 + Math.round(h.u0) + side * 9);
      k.detail(() => f.frame(h, -0.04, 0.05, 0.05, L(rgb(150, 150, 148))));
    }
    // white letters with the word in a round red mark between them, the cases' screws and the lamps over them
    const nm = { col: rgb(206, 204, 198), side: rgb(60, 60, 62), d: 0.13, t: 0.07, day: 0.14, night: 1.2 }, mark = (u: number, r: number) => { const o = (q: number) => Array.from({ length: 20 }, (_, i) => [u + Math.cos(i * 0.31416) * q, 6.08 + Math.sin(i * 0.31416) * q] as V2); f.plate('face', o(r), 0.12, 0.24, G(rgb(150, 44, 46), 0.1, 0.9), L(rgb(70, 30, 30))), f.plate('face', o(r * 0.88), 0.24, 0.25, G(rgb(206, 202, 194), 0.14, 1)), f.plate('face', o(r * 0.76), 0.25, 0.26, G(rgb(206, 202, 194), 0.14, 1)), f.letters('book_m', u, 6.08 - r * 0.5, r, { col: rgb(150, 44, 46), d: 0.25, t: 0.02, day: 0.06, night: 0.6 }); };
    f.box('metal', 0.5 * s, f.len - 0.5, 5.78, 5.84, 0.06, 0.16, L(BLACK));
    if (side) mark(1.1, 0.34), f.letters('book_c', 1.6, 5.9, 0.4, { ...nm, align: 'left', fit: 4.9 }); else { mark(3.75, 0.4); f.letters('book_a', 3.2, 5.9, 0.36, { ...nm, align: 'right', fit: 2.4 }), f.letters('book_b', 4.3, 5.9, 0.36, { ...nm, align: 'left', fit: 2.3 }); }
    for (const [a] of shop) boardLamp(f, (a + 0.9) * s, 6.3, 0.1, 0.5);
    f.wash(0.5, f.len - 0.5, 6.45, 5.5, 0.07, rgb(58, 54, 46));
    // the ground floor open to the street under a brown awning, stalls of books before it
    f.rect('metal', 0, aw[0] * s, -0.5, 2.7, 0.03, BK);
    f.rect('metal', aw[1] * s, f.len, -0.5, 2.7, 0.03, BK);
    stacked(k, f, aw[0] * s, aw[1] * s, 0.05, 2.7, -0.5, 19 + side, true);
    f.box('conc', aw[0] * s, aw[1] * s, -0.5, 0.05, -0.55, 0, L(rgb(120, 116, 112)), true);
    f.wash(aw[0] * s, aw[1] * s, 2.7, 0.3, 0.1, rgb(66, 60, 50));
    const a0 = aw[0] * s, a1 = aw[1] * s, br = rgb(96, 74, 70);
    k.quad('metal', f.at(a0, 2.38, 1.15), f.at(a1, 2.38, 1.15), f.at(a1, 2.84, 0.07), f.at(a0, 2.84, 0.07), L(br));
    k.quad('metal', f.at(a1, 2.38, 1.15), f.at(a0, 2.38, 1.15), f.at(a0, 2.84, 0.07), f.at(a1, 2.84, 0.07), L(shade(br, 0.5)));
    k.quad('metal', f.at(a0, 2.18, 1.16), f.at(a1, 2.18, 1.16), f.at(a1, 2.4, 1.15), f.at(a0, 2.4, 1.15), L(br));
    k.detail(() => {
      // the awning's arms and roll, its scalloped edge, tubes under it, the sliding door's rail, a board of trades by the door
      for (const u of [a0 + 0.4, (a0 + a1) / 2, a1 - 0.4]) f.wire('metal', [[u, 2.7, 0.1], [u + 0.25, 2.5, 0.6], [u, 2.36, 1.13]], 0.035, L(rgb(120, 120, 118)));
      f.box('metal', a0, a1, 2.8, 2.95, 0.03, 0.2, L(rgb(110, 108, 106)), true); for (let u = a0 + 0.3; u < a1 - 1.3; u += 1.9) f.box('lamp', u, u + 1.2, 2.52, 2.56, 0.35, 0.4, L(rgb(244, 248, 240)));
      for (let u = a0; u < a1 - 0.1; u += 0.3) f.plate('metal', [[u, 2.19], [u + 0.15, 2.1], [u + 0.3, 2.19]], 1.16, 1.168, L(shade(rgb(96, 74, 70), 0.9)));
      { const u = side ? 0.06 : f.len - 0.6; f.box('metal', u, u + 0.5, 0.9, 2.5, 0.05, 0.12, L(rgb(40, 52, 86))); for (let i = 0; i < 4; i++) f.rect('face', u + 0.06, u + 0.42 - (i % 2) * 0.08, 2.28 - i * 0.34, 2.42 - i * 0.34, 0.125, G(rgb(200, 200, 192), 0.12, 0.5)); }
      const rnd = rng(17 + side), cols = [rgb(196, 190, 178), rgb(206, 196, 176), rgb(150, 168, 186), rgb(176, 92, 80), rgb(108, 132, 116), rgb(222, 198, 130), rgb(88, 96, 116)];
      for (let u = a0 + 0.3; u < a1 - 1.1; u += 1.18) {
        if (side === 1 && u > 3 && u < 4.4) continue; // (the way in)
        f.box('metal', u, u + 1.05, 0, 0.42, 0.12, 0.82, L(rgb(120, 96, 74)));
        for (let x = 0; x < 4; x++)
          for (let z = 0; z < 2; z++) {
            for (let h = 0.42, top = 0.62 + rnd() * 0.5; h < top; ) { const t = 0.02 + rnd() * 0.05, j = (rnd() - 0.5) * 0.03; f.box('metal', u + 0.03 + x * 0.255 + j, u + 0.24 + x * 0.255 + j, h, h + t, 0.16 + z * 0.33, 0.45 + z * 0.33 + j, L(shade(cols[Math.floor(rnd() * cols.length)], 0.8 + rnd() * 0.3))); h += t; }
          }
      }
      // price lists beside the window
      const pu = side ? [7.55, 8.6] : [0.02, 0.86], py = side ? [2.75, 3.95] : [3.69, 4.89];
      f.box('metal', pu[0] * s, pu[1] * s, py[0], py[1], 0.06, 0.09, L(rgb(220, 228, 234)));
      for (let r = 0; r < 4; r++) for (let x = 0; x < 3; x++) f.box('metal', (pu[0] + 0.08 + x * 0.25) * s, (pu[0] + 0.24 + x * 0.25) * s, py[1] - 0.22 - r * 0.27, py[1] - 0.12 - r * 0.27, 0.09, 0.094, L(x % 2 ? rgb(196, 70, 64) : rgb(70, 88, 130)));
    });
  });
  k.roof('brick', ring, H, 0.7, 0.22, R);
  k.detail(() => {
    k.box('conc', 513.4, H - 0.7, 50.4, 1.3, 1.9, 1.1, 0.4, L(rgb(196, 186, 176)));
    k.tube('metal', 514.6, 48.4, 0.02, H - 0.7, H + 1.1, L(rgb(120, 120, 120)), 5);
    k.box('metal', 513.4, H - 0.7, 48.3, 0.5, 2, 0.04, 0.4, L(rgb(96, 102, 106))), k.tube('conc', 517.2, 52.6, 0.7, H - 0.4, H + 1.0, L(rgb(70, 96, 120)), 16);
    for (let i = 0; i < 2; i++) roofUnit(fronts[1], 3 + i * 1.3, H - 0.7, -2.4);
  });
}
