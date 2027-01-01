// 을지로 65: the telecom company's tower of tilted panes (docs/districts/euljiro.md). Its architects' own photographs and street ones of June 2025.
import { ball, disc, I, room } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { camera, doors, inside } from '../ydp/fittings';
import { DARK, G, hall, L, put, roofGear } from './parts';

/**
 * A slab of blue glass whose south wall leans in over the avenue and out again near the top, its north edge cut back under the crown; every
 * storey is a row of single panes, a third of them turned out of the wall about an edge. The foot is a hall of frameless glass: gilded walls of
 * lifts, an escalator, a mezzanine, tied with a broad band of pleated steel that runs level round the corner, loops and comes down to the ground.
 */
export function tiltTower(k: Kit) {
  const W = 5228.9, E = 5294.1, S = -1004.6, N = -1025, FH = 4.16, LOW = 6.4, CROWN = LOW + 32 * FH, TOP = 148.7;
  const zs = (y: number) => S + (y < 98 ? 0.35 - (1.75 * y) / 98 : -1.4 + (1.75 * (y - 98)) / (TOP - 98)), zn = (y: number) => N + Math.max(0, y - 128) * 0.29;
  /** A point of wall i (south, east, north, west), t of its way along, d out of it. */
  const P = (i: number, t: number, y: number, d: number): V3 => {
    const a = zs(y), b = zn(y);
    return i === 0 ? [W + (E - W) * t, y, a + d] : i === 1 ? [E + d, y, a + (b - a) * t] : i === 2 ? [E + (W - E) * t, y, b - d] : [W - d, y, b + (a - b) * t];
  };
  const blues: RGB[] = [rgb(34, 66, 96), rgb(38, 71, 101), rgb(30, 60, 90), rgb(42, 76, 104)], green = rgb(58, 104, 108), slit = L(rgb(12, 17, 24)), R = rng(65), LEN = E - W;
  const U0 = 20.6, HALL = U0 / LEN, edge = (i: number, t: number) => (i === 0 ? (t < HALL ? 15 - (3.2 * t) / HALL : 11.2) : i === 3 ? 15 : LOW), outOf: V3[] = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]];
  for (let i = 0; i < 4; i++) {
    const n = i % 2 ? 14 : 44, len = i % 2 ? 20.4 : LEN, o = 40 + i * 60, much = i === 3 ? 0.42 : i === 1 ? 0.3 : 0.34;
    // what shows in the gaps between panes
    for (const [a, b] of [[LOW, 98], [98, 128], [128, CROWN]]) { const a0 = Math.max(a, i === 1 || i === 2 ? a : 15); k.quad('conc', P(i, 0, a0, -0.14), P(i, 1, a0, -0.14), P(i, 1, b, -0.14), P(i, 0, b, -0.14), slit); }
    for (let j = 0; j < 32; j++)
      for (let c = 0; c < n; c++) {
        const t0 = c / n, t1 = (c + 1) / n, lo = edge(i, (t0 + t1) / 2), y1 = LOW + (j + 1) * FH, y0 = Math.max(LOW + j * FH, lo), q = R(), v = R();
        if (y1 - y0 < 0.8) continue;
        // turned about an upright edge, about its head or its foot, or flat
        const turn = q < much ? 0.17 + 0.13 * R() : 0, way = v < 0.45 ? 0 : v < 0.6 ? 1 : v < 0.85 ? 2 : 3, d = !turn ? (q > 0.86 ? [0.05, 0.05, 0.05, 0.05] : [0, 0, 0, 0]) : way === 0 ? [turn, 0, 0, turn] : way === 1 ? [0, turn, turn, 0] : way === 2 ? [turn, turn, 0, 0] : [0, 0, turn, turn];
        const stair = i === 1 && ((c > 2 && c < 5) || (c === 11 && j < 17)), e = 0.018, m = 0.035;
        const A = [[t0 + e / len, y0 + m], [t1 - e / len, y0 + m], [t1 - e / len, y1], [t0 + e / len, y1]] as V2[], p = A.map(([t, y], s) => P(i, t, y, d[s]));
        k.quad('glass', p[0], p[1], p[2], p[3], { col: stair ? green : blues[Math.floor(v * 97) % 4], aux: [-0.01, 0.006, stair ? 3 : R() < 0.5 ? -1 : 0] }, [[o + c, j], [o + c + 1, j], [o + c + 1, j + 1], [o + c, j + 1]]);
        if (turn) k.detail(() => {
          // the pane's own edges: the dark wedges at its two sides and under (or over) it
          const w = A.map(([t, y]) => P(i, t, y, -0.1));
          for (let s = 0; s < 4; s++) { const r = (s + 1) % 4; if (d[s] + d[r] > 0) k.quad('conc', w[s], w[r], p[r], p[s], slit); }
        });
      }
    // the crown: dark, slotted
    k.quad('glass', P(i, 0, CROWN, 0), P(i, 1, CROWN, 0), P(i, 1, TOP, 0), P(i, 0, TOP, 0), { col: rgb(17, 25, 36), aux: [-0.06, 0.03, -1] }, [[o, 0], [o + n, 0], [o + n, 3], [o, 3]]);
    for (let c = 0; c <= n; c++) (c % 2 ? (q: () => void) => k.detail(q) : (q: () => void) => q())(() => k.bar('metal', P(i, c / n, CROWN - 0.1, 0.05), P(i, c / n, TOP, 0.05), 0.1, 0.22, L(rgb(30, 40, 52)), outOf[i]));
    for (const y of [CROWN, TOP - 0.1]) k.bar('metal', P(i, 0, y, 0.06), P(i, 1, y, 0.06), 0.3, 0.2, L(rgb(36, 48, 60)), outOf[i]);
    k.bar('metal', P(i, 0, LOW + 0.2, 0.02), P(i, 0, CROWN, 0.02), 0.07, 0.1, L(rgb(108, 116, 118)), outOf[i]);
  }
  const rim = (y: number, d = 0): V2[] => [P(0, 0, y, d), P(1, 0, y, d), P(2, 0, y, d), P(3, 0, y, d)].map((p) => [p[0], p[2]]);
  // roof, sunk behind the crown: plant in a louvred house, cooling towers, a gondola's rail and crane, masts with their red lamps
  const DECK = TOP - 3.4, rf = new Face(k, [W, zs(TOP)], [E, zs(TOP)]);
  k.cap('conc', rim(DECK), DECK, L(rgb(96, 100, 104), 3, 3));
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) { const r = rim(TOP), f = new Face(k, r[b], r[a]); f.rect('metal', 0, f.len, DECK, TOP, 0.12, L(rgb(70, 78, 86), 1.5, 0)); }
  rf.box('metal', 14, 44, DECK, DECK + 2.9, -10.5, -4.5, L(rgb(120, 126, 132), 0, 0.2)), rf.box('metal', 13.8, 44.2, DECK + 2.9, DECK + 3.05, -10.7, -4.3, L(rgb(140, 146, 150), 2, 2), true);
  k.detail(() => {
    for (let i = 0; i < 4; i++) { const p = rf.xz(18 + i * 7, -7.5); k.tube('metal', p[0], p[1], 1.3, DECK + 3.05, DECK + 3.7, L(rgb(150, 154, 156)), 16), k.tube('metal', p[0], p[1], 1.1, DECK + 3.66, DECK + 3.72, L(DARK), 16); }
    for (const d of [-1.6, -3]) rf.box('metal', 2, 63, DECK + 0.25, DECK + 0.33, d - 0.05, d + 0.05, L(rgb(150, 130, 70)));
    rf.box('metal', 52, 55, DECK + 0.4, DECK + 1.9, -3.1, -1.5, L(rgb(170, 170, 164)), true), rf.wire('metal', [[53.5, DECK + 1.9, -2.3], [53.5, DECK + 3, -2.3], [53.5, DECK + 3.9, 0.9]], 0.22, L(rgb(170, 170, 164)));
    for (const [x, z] of [...rim(TOP)].map((p, i) => [p[0] + (i % 3 ? -0.3 : 0.3), p[1] + (i < 2 ? -0.3 : 0.3)])) k.tube('metal', x, z, 0.05, TOP, TOP + 1.6, L(rgb(150, 152, 152)), 6), ball(k, 'face', [x, TOP + 1.7, z], 0.14, G(rgb(150, 40, 34), 0.1, 2), 8);
  });
  roofGear(k, rf, DECK, { house: [47, 50.5, -9.5, -5.5], tank: [58.5, -6.5], vents: [[8, -6], [10, -8], [62, -4]] });
  const ef = new Face(k, [E, zs(144)], [E, zn(144)]), sf = new Face(k, [W, zs(143)], [E, zs(143)]);
  put(ef, 'sq', 2.7, 141.6, 4.2, { d: 0.35, t: 0.3 }), put(sf, 'sq', 5, 141.6, 4.2, { d: 0.35, t: 0.3 });

  // ---- the hall: frameless glass on points, storey-high panes; the band of light; the rooms behind
  const s = new Face(k, [W, zs(8)], [E, zs(8)]), w = new Face(k, [W, N], [W, zs(8)]), n = new Face(k, [E, N], [W, N]), e = new Face(k, [E, zs(4)], [E, N]), D = -0.3, back = -4.2, MEZ = 5.75, steel = L(rgb(126, 132, 138), 0, 2.4);
  const gold = rgb(168, 124, 70), lobby = { floor: rgb(118, 118, 116), wall: gold, ceil: rgb(52, 53, 54), lamps: 'none' as const }, up = { floor: rgb(120, 118, 114), wall: rgb(176, 184, 184), ceil: rgb(206, 208, 204), lamps: 'spots' as const };
  // (the rooms of the corner are seen from both streets: a side wall is not there from behind)
  room(k, s, 0.35, U0, 0.06, 4.9, D - 0.05, 13, lobby), room(k, s, 0.35, U0, MEZ, 10.9, D - 0.05, 13, up);
  room(k, s, U0, LEN - 0.3, 0.06, MEZ, back - 0.05, 9, lobby), room(k, s, U0, LEN - 0.3, MEZ + 0.3, 10.9, back - 0.05, 9, up);
  const spotty = (f: Face, a: number, b: number, d0: number, deep: number, y: number) => { for (let u = a + 1.2; u < b; u += 2.6) for (let v = 1; v < deep; v += 2.4) disc(k, f.at(u, y, d0 - v), 0.17, I(rgb(255, 244, 220), 9, 2.6), 10); };
  spotty(s, 0.35, U0, D, 13, 4.87), spotty(s, U0, LEN - 0.3, back, 9, MEZ - 0.03);
  w.glass(0, 7.2, 0.06, 11, D, { nu: 5, nv: 4, col: rgb(50, 74, 88), line: 0.014 });
  for (const [f, a, b, d] of [[w, 7.2, w.len + D, D], [s, 0, U0, D], [s, U0, LEN - 0.3, back]] as [Face, number, number, number][]) {
    f.pane(a, b, 0.06, 4.95, d, 0.06, 1.1), f.pane(a, b, 5.7, 11, d, 0.12, 2.5);
    k.detail(() => {
      const nn = Math.round((b - a) / 1.48), q = (b - a) / nn, fin = L(rgb(120, 140, 144));
      for (let i = 0; i <= nn; i++) {
        const u = a + i * q;
        // (a blade of glass behind each joint, a cross of steel at every corner of four panes)
        f.box('metal', u - 0.008, u + 0.008, 0.06, 11, d - 0.01, d + 0.008, L(rgb(58, 72, 76))), k.quad('pane', f.at(u, 0.1, d - 0.02), f.at(u, 0.1, d - 0.2), f.at(u, 10.9, d - 0.2), f.at(u, 10.9, d - 0.02), { col: [1, 1, 1], aux: [0.06, 0.4, 0] });
        for (const y of [2.45, 7.45, 9.2]) f.box('metal', u - 0.13, u + 0.13, y - 0.012, y + 0.012, d - 0.1, d + 0.02, fin), f.box('metal', u - 0.012, u + 0.012, y - 0.13, y + 0.13, d - 0.1, d + 0.02, fin), f.box('metal', u - 0.03, u + 0.03, y - 0.03, y + 0.03, d, d + 0.05, L(rgb(168, 172, 174)));
      }
      for (const y of [2.45, 7.45, 9.2]) f.box('metal', a, b, y - 0.007, y + 0.007, d - 0.01, d + 0.008, L(rgb(58, 72, 76)));
      f.box('metal', a, b, 0.03, 0.1, d - 0.06, d + 0.06, L(rgb(130, 134, 134)));
    });
    // over the band the glass of the storey between: offices
    if (d === D) f.glass(f === w ? 0 : a, b, 11, 15, d, { nu: Math.round((b - (f === w ? 0 : a)) / 1.48), nv: 1, col: rgb(52, 80, 100), line: 0.014 });
  }
  const cheek = new Face(k, s.xz(U0, D), s.xz(U0, back));
  cheek.pane(0, cheek.len, 0.06, 11, 0, 0.1, 1.3), k.detail(() => { for (let i = 0; i <= 3; i++) cheek.box('metal', (i * cheek.len) / 3 - 0.02, (i * cheek.len) / 3 + 0.02, 0.06, 11, -0.03, 0.03, L(rgb(110, 124, 128))); });
  k.cap('metal', [s.xz(0, D), s.xz(LEN, D), s.xz(LEN, back - 0.3), s.xz(0, back - 0.3)], 11.02, L(rgb(96, 106, 114), 1.48, 1.48), true);
  k.cap('stone', [s.xz(-0.6, 1.6), s.xz(LEN, 1.6), s.xz(LEN, back - 0.3), s.xz(-0.6, back - 0.3)], 0.055, L(rgb(118, 119, 120), 1.2, 0.6));
  s.box('inn', 0.35, U0, 4.9, MEZ, D - 13, D - 0.3, I(rgb(150, 152, 150), 1)), s.box('inn', U0, LEN - 0.3, MEZ, MEZ + 0.3, back - 9, back - 0.06, I(rgb(150, 152, 150), 1));

  // what stands in it: gilded mesh before the walls with lift doors in their lit niches, a stone desk, gates, benches, people; the escalator
  const q = inside(k, s, 0.06, D, 650), b2 = inside(k, s, 0.06, back, 651), m2 = inside(k, s, MEZ, D, 652), m3 = inside(k, s, MEZ + 0.3, back, 653);
  const wallOf = (o: typeof q, a: number, b: number, v: number, H: number, lifts: number[]) => {
    for (let u = a; u < b - 0.2; u += 2) for (let y = 0; y < H - 0.3; y += 1.9) { const g = shade(gold, 0.86 + o.R() * 0.3); o.box(u + 0.012, Math.min(b, u + 1.988), y + 0.012, Math.min(H, y + 1.888), v - 0.06, v - 0.03, g, 0.16); }
    for (const u of lifts) { o.box(u - 0.85, u + 0.85, 0, 2.7, v - 0.14, v - 0.05, rgb(120, 92, 56), 0.1), o.box(u - 0.7, u + 0.7, 0, 2.5, v - 0.16, v - 0.14, rgb(228, 206, 140), 0.7), o.box(u - 0.006, u + 0.006, 0, 2.5, v - 0.165, v - 0.16, rgb(90, 74, 46)), o.box(u + 0.95, u + 1.07, 1, 1.25, v - 0.1, v - 0.06, rgb(40, 40, 42)), o.box(u - 0.2, u + 0.2, 2.56, 2.66, v - 0.16, v - 0.14, rgb(206, 96, 54), 1.6); }
  };
  k.detail(() => {
    wallOf(q, 0.4, U0 - 0.1, 12.9, 4.8, [3, 6.4, 9.8, 13.2, 16.6]), wallOf(b2, U0 + 0.1, LEN - 0.4, 8.9, 5.6, [26, 29.4, 32.8, 46, 49.4]);
    // (a band of pictures runs along the ceiling to the back)
    k.quad('inn', s.at(8.4, 4.86, D - 0.5), s.at(8.4, 4.86, D - 12.8), s.at(9.8, 4.86, D - 12.8), s.at(9.8, 4.86, D - 0.5), I(rgb(176, 132, 140), 2, 1.1));
    q.box(2.2, 6.6, 0, 1.08, 8.4, 9.2, rgb(74, 74, 76)), q.box(2.1, 6.7, 1.08, 1.13, 8.3, 9.3, rgb(196, 192, 184)), q.who(3.6, 9.9), q.who(5.2, 9.9), q.who(4.4, 7.5, false, 3.14);
    for (let i = 0; i < 6; i++) q.box(9.2 + i * 0.95, 9.44 + i * 0.95, 0, 1, 9.2, 10.6, rgb(150, 154, 156)), q.box(9.25 + i * 0.95, 9.39 + i * 0.95, 1, 1.02, 9.3, 9.5, rgb(96, 190, 140), 1);
    for (const [u, v, t] of [[1.6, 2.4, 0.4], [7.4, 4.2, 2.4], [8.2, 4.6, 5.4], [11, 6.8, 3.1], [14.6, 7.8, 1]]) q.who(u, v, false, t);
    // the escalator climbs beside the steel band: two flights between walls of glass, their steps, rails and lit skirts
    for (const v of [1.1, 2.9]) {
      const a: V2 = [8.6, 0], z: V2 = [18, 5.7], N0 = 26, at = (t: number, h: number, e: number): V3 => [a[0] + (z[0] - a[0]) * t, h + (z[1] - a[1]) * t, e];
      for (let i = 0; i < N0; i++) { const u = a[0] + ((z[0] - a[0]) * i) / N0, y = (z[1] * i) / N0; q.box(u, u + (z[0] - a[0]) / N0 + 0.01, Math.max(0, y - 0.3), y + 0.12, v + 0.14, v + 1.06, rgb(64, 66, 68)); }
      for (const g of [v, v + 1.12]) q.bar(at(0, 0.1, g + 0.04), at(1, 0.1, g + 0.04), 0.3, rgb(176, 180, 182)), q.bar(at(-0.04, 1.02, g + 0.04), at(1.02, 1.02, g + 0.04), 0.09, rgb(30, 31, 33)), k.quad('pane', q.at(...at(0, 0.2, g)), q.at(...at(1, 0.2, g)), q.at(...at(1, 1, g)), q.at(...at(0, 1, g)), { col: [1, 1, 1], aux: [0.1, 0.5, 0] });
      for (const t of v < 2 ? [0.28, 0.62] : [0.45]) { const p = at(t, 0.14, v + 0.6); p[1] += 0; const f = inside(k, s, p[1] + 0.06, D, 700 + Math.round(t * 99)); f.who(p[0], p[2], false, v < 2 ? 1.57 : -1.57); }
    }
    // the mezzanine: a rail of glass, tables and lamps, people at the window; offices on over the porch
    m2.box(0.5, U0 - 3, 1.02, 1.07, 1.5, 1.56, rgb(176, 180, 182));
    for (let i = 0; i < 6; i++) { const u = 1.6 + i * 2.4, v = 3 + (i % 2) * 1.3; m2.box(u - 0.5, u + 0.5, 0.7, 0.74, v, v + 0.9, rgb(186, 160, 124)), m2.box(u - 0.04, u + 0.04, 0, 0.7, v + 0.4, v + 0.48, DARK); if (i % 3 === 1) m2.who(u - 0.75, v + 0.45, true, 1.57); m2.box(u - 0.95, u - 0.55, 0.4, 0.46, v + 0.2, v + 0.65, rgb(60, 70, 84)), m2.box(u + 0.55, u + 0.95, 0.4, 0.46, v + 0.2, v + 0.65, rgb(60, 70, 84)); }
    m2.who(13.4, 1.9, false, 0.2), m2.who(15.2, 2.1, false, -0.4);
    for (let u = U0 + 1.4; u < LEN - 2; u += 3.1) { m3.box(u - 1.1, u + 1.1, 0.7, 0.74, 1.3, 2, rgb(196, 192, 182)), m3.box(u - 1.1, u + 1.1, 0.74, 1.15, 2, 2.04, rgb(110, 124, 134)), m3.box(u - 0.6, u - 0.1, 0.85, 1.18, 1.8, 1.83, DARK), m3.box(u + 0.3, u + 0.8, 0.85, 1.18, 1.8, 1.83, DARK); if (m3.R() < 0.25) m3.who(u - 0.3, 2.6, true, 0); m3.box(u - 1, u + 0.9, 0, 1.7, 8.3, 8.8, rgb(160, 164, 164)); }
    // the hall beyond: benches, planters, a stand of phones under lamps, who waits for the lift
    for (const u of [24.5, 37, 42, 55.5, 60]) b2.box(u - 1.1, u + 1.1, 0.14, 0.44, 2.6, 3.2, rgb(70, 72, 76)), b2.R() < 0.8 && b2.who(u + 0.4, 2.9, true, 0), b2.R() < 0.5 && b2.who(u - 0.5, 2.9, true, 0.3);
    for (const u of [34.5, 39.5, 52.5]) { b2.box(u - 0.9, u + 0.9, 0, 0.9, 4.6, 5.3, rgb(206, 206, 202)), b2.box(u - 0.95, u + 0.95, 0.9, 0.94, 4.55, 5.35, rgb(226, 226, 222), 0.3); for (let i = 0; i < 5; i++) b2.box(u - 0.72 + i * 0.34, u - 0.62 + i * 0.34, 0.94, 1.12, 4.8, 4.84, rgb(40, 42, 48)); b2.who(u + 0.3, 3.9, false, 3.14); }
    for (const u of [27.8, 31, 47.8]) b2.who(u, 7.6, false, 3.14);
  });
  // the turning door by the corner, two plain ones, mats; names and notices on the glass
  const turning = (f: Face, u: number, d: number) => {
    const c = f.xz(u, d), r = 1.55, ring = (i: number, h: number): V3 => [c[0] + Math.cos((i * Math.PI) / 8) * r, h, c[1] + Math.sin((i * Math.PI) / 8) * r], l = L(rgb(178, 182, 184));
    k.tube('metal', c[0], c[1], r + 0.06, 2.45, 2.95, L(rgb(176, 180, 182), 0.6, 0), 24), k.cap('metal', Array.from({ length: 16 }, (_, i) => [ring(i, 0)[0], ring(i, 0)[2]] as V2), 2.46, L(rgb(120, 122, 124)), true), k.cap('metal', Array.from({ length: 16 }, (_, i) => [ring(i, 0)[0], ring(i, 0)[2]] as V2), 0.07, L(rgb(70, 72, 74), 0.05, 0));
    k.detail(() => {
      for (const g of [6, 7, 8, 9, 14, 15, 0, 1]) { k.quad('pane', ring(g + 1, 0.1), ring(g, 0.1), ring(g, 2.45), ring(g + 1, 2.45), { col: [1, 1, 1], aux: [0.05, 0.9, 0] }); for (const i of [g, g + 1]) k.bar('metal', ring(i, 0.06), ring(i, 2.46), 0.04, 0.04, l); }
      for (let i = 0; i < 4; i++) { const a = 0.4 + (i * Math.PI) / 2, x = c[0] + Math.cos(a) * 1.45, z = c[1] + Math.sin(a) * 1.45; k.quad('pane', [c[0], 0.12, c[1]], [x, 0.12, z], [x, 2.4, z], [c[0], 2.4, c[1]], { col: [1, 1, 1], aux: [0.05, 0.9, 0] }), k.quad('pane', [x, 0.12, z], [c[0], 0.12, c[1]], [c[0], 2.4, c[1]], [x, 2.4, z], { col: [1, 1, 1], aux: [0.05, 0.9, 0] }); for (const h of [0.14, 1.05, 2.38]) k.bar('metal', [c[0], h, c[1]], [x, h, z], 0.05, 0.05, l); k.bar('metal', [x, 0.1, z], [x, 2.42, z], 0.05, 0.05, l); }
      k.tube('metal', c[0], c[1], 0.05, 0.06, 2.45, l, 8);
    });
  };
  turning(s, 5.4, D + 0.2);
  for (const u of [8.6, 30.6, 45]) doors(s, u - 0.95, u + 0.95, 0.08, 2.45, (u < U0 ? D : back) + 0.02);
  put(s, 'sqt', 11.2, 4.28, 0.36, { d: D + 0.02, t: 0.03, day: 0.1 });
  for (const [f, u] of [[s, 2.6], [w, w.len - 3], [s, 40]] as const) camera(f, u, 4.7, u === 40 ? back : D);
  // posts clad in pale steel: one at the corner under the band of light, the rest up to the tower's foot
  for (const [u, t] of [[0.95, 4.9], [15.4, 12.6], [24.4, 11.1], [33.2, 11.1], [42, 11.1], [50.8, 11.1], [59.6, 11.1]]) { s.box('metal', u - 0.78, u + 0.78, 0, t, -1.5, u < 2 ? -0.1 : 0.1, steel, true); k.detail(() => s.box('metal', u - 0.84, u + 0.84, 0.05, 0.22, -1.56, u < 2 ? -0.04 : 0.16, L(rgb(70, 74, 78)))); }
  // the band of light: dull rose and white by day
  for (const [f, a, b] of [[w, 1, w.len + 0.35], [s, -0.35, U0]] as [Face, number, number][]) {
    f.box('metal', a, b, 4.88, 5.78, D - 0.1, 0.34, L(rgb(120, 122, 124)));
    const c: RGB[] = [rgb(128, 84, 84), rgb(158, 124, 124), rgb(174, 156, 156), rgb(184, 176, 174), rgb(186, 182, 180), rgb(182, 174, 168), rgb(170, 156, 138), rgb(150, 132, 110), rgb(134, 142, 136)], m = c.length;
    for (let i = 0; i < m; i++) f.rect('face', a + ((b - a) * i) / m, a + ((b - a) * (i + 1)) / m, 4.98, 5.68, 0.36, G(c[f === w ? Math.min(i, 4) : Math.min(m - 1, i + 2)], 0.04, 0.8));
    k.detail(() => { for (let u = a; u <= b; u += 0.96) f.box('metal', u - 0.008, u + 0.008, 4.98, 5.68, 0.36, 0.366, L(rgb(90, 92, 94))); });
  }
  // ---- the band of pleated steel, a metre broad: level round the corner, a loop, and slantwise down to the ground
  const pleat = (f: Face, way: V2[], d: number) => {
    const ends = way.map((p, i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; return [[p[0] + nx * 0.5, p[1] + ny * 0.5], [p[0] - nx * 0.5, p[1] - ny * 0.5]] as [V2, V2]; }), l: Look = L(rgb(92, 95, 99), 0.1, 0), dk = L(rgb(70, 73, 77));
    let run = 0;
    for (let i = 0; i + 1 < way.length; i++) {
      const [a, b] = ends[i], [c, e] = ends[i + 1], r1 = run + Math.hypot(way[i + 1][0] - way[i][0], way[i + 1][1] - way[i][1]);
      k.quad('metal', f.at(...b, d), f.at(...e, d), f.at(...c, d), f.at(...a, d), l, [[run, 0], [r1, 0], [r1, 1], [run, 1]]);
      k.quad('metal', f.at(...a, d), f.at(...c, d), f.at(...c, d - 0.5), f.at(...a, d - 0.5), dk), k.quad('metal', f.at(...e, d), f.at(...b, d), f.at(...b, d - 0.5), f.at(...e, d - 0.5), dk);
      // (single sheets stand out of it, no two alike)
      k.detail(() => { const m = Math.max(1, Math.round((r1 - run) / 0.17)); for (let j = 0; j < m; j++) { const t = (j + R()) / m, u = t + 0.05 / (r1 - run), X = (p: V2, z: V2, g: number): V2 => [p[0] + (z[0] - p[0]) * g, p[1] + (z[1] - p[1]) * g], h0 = R() * 0.25, h1 = 0.7 + R() * 0.3, Y = (g: number, h: number, o: number) => { const lo = X(b, e, g), hi = X(a, c, g), p = X(lo, hi, h); return f.at(p[0], p[1], d + o); }; k.quad('metal', Y(t, h0, 0.005), Y(u, h0, 0.06), Y(u, h1, 0.06), Y(t, h1, 0.005), L(shade(rgb(118, 122, 126), 0.8 + R() * 0.4))); } });
      run = r1;
    }
  };
  const loop: V2[] = [[-0.12, 11.5], [6, 11.5], [12, 11.5], [16.4, 11.5]];
  for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 - (i / 10) * 2.52; loop.push([17.6 + Math.cos(a) * (2.5 + 0.5 * Math.sin((i / 10) * 3.14)), 8.9 + Math.sin(a) * 2.6]); }
  loop.push([12.4, 3.75], [7.1, 0.3]);
  pleat(s, loop, 0.08), pleat(w, [[0, 11.5], [7, 11.5], [14, 11.5], [w.len + 0.1, 11.5]], 0.1);

  // ---- the other two sides at the ground: a café to the east, the service side to the north
  const grey = L(rgb(104, 108, 112), 1.5, 0.9);
  e.rect('stone', 0, e.len, 0, 0.5, 0.02, grey), e.glass(0, e.len, 4.5, LOW, 0, { nu: 14, nv: 1, col: rgb(34, 52, 64), line: 0.03 });
  hall(k, e, 0.1, e.len - 0.1, 0.5, 4.5, -0.1, ['cafe', 'cafe', 'bakery'], 219, rgb(150, 128, 100), { fill: e.len, bay: 1.46, bar: 2.4, col: rgb(50, 58, 64), door: 8.2 });
  e.box('metal', 0, e.len, 4.4, 4.62, -0.1, 0.16, L(rgb(70, 80, 88))), e.box('stone', 7.8, 12.4, 0, 0.32, 0, 0.9, L(rgb(120, 120, 118), 0.9, 0)), e.box('stone', 7.8, 12.4, 0, 0.16, 0.9, 1.25, L(rgb(120, 120, 118), 0.9, 0));
  n.rect('stone', 0, 30, 0, LOW, 0, grey), n.glass(30, n.len, 0.6, LOW, 0, { nu: 23, nv: 2, col: rgb(34, 52, 64), line: 0.03 }), n.rect('stone', 30, n.len, 0, 0.6, 0.02, grey);
  for (const [a, b] of [[3, 9], [11, 17]]) n.rect('metal', a, b, 0, 4.4, 0.03, L(rgb(112, 118, 120), 0, 0.12)), n.box('metal', a - 0.15, b + 0.15, 4.4, 4.6, 0, 0.14, L(rgb(70, 76, 80))), n.box('face', (a + b) / 2 - 0.5, (a + b) / 2 + 0.5, 4.8, 5.1, 0.02, 0.12, G(rgb(196, 168, 92), 0.05, 1));
  k.detail(() => {
    for (const u of [20, 24]) n.box('metal', u, u + 1.1, 0.02, 2.2, 0, 0.06, L(rgb(84, 92, 98))), n.box('metal', u + 0.92, u + 0.97, 1, 1.15, 0.06, 0.12, L(rgb(180, 182, 182))), n.box('lamp', u + 0.35, u + 0.75, 2.5, 2.6, 0.02, 0.1, L(rgb(255, 236, 200)));
    for (const u of [18.4, 22.2, 26.6]) n.box('metal', u, u + 1.1, 3.4, 5.4, 0, 0.1, L(rgb(70, 76, 82), 0, 0.1));
    for (const u of [2.4, 9.6, 17.6]) n.box('metal', u - 0.09, u + 0.09, 0, 1, 0.3, 0.48, L(rgb(168, 146, 70)));
  });
  camera(n, 10, 5.2), camera(n, 28, 5.2), camera(e, 1, 4, 0.05);

  // ---- before it: a low wall of granite with round box bushes, the company's stone, a well of steps behind rails of glass, bowls, bollards
  for (const [u0, u1] of GARDEN) {
    s.box('stone', u0, u1, 0, 0.62, 4.2, 5.5, L(rgb(140, 138, 132), 1.2, 0)), s.box('conc', u0 + 0.12, u1 - 0.12, 0.62, 0.64, 4.32, 5.38, L(rgb(60, 48, 38)));
    for (let u = u0 + 0.7, i = 0; u < u1 - 0.4; u += 1.05, i++) { const p = s.xz(u, 4.85); k.detail(() => k.shrub(p[0], 0.6, p[1], 0.5 + (i % 3) * 0.06, 900 + i + Math.round(u0) * 20)); }
  }
  k.detail(() => {
    for (const u of [4.8, 8.4, 30.6, 45]) for (const o of [-1.9, 1.9]) { const p = s.xz(u + o, 2.1); if (u === 8.4 && o < 0) continue; k.tube('stone', p[0], p[1], 0.42, 0.05, 0.5, L(rgb(122, 104, 88)), 14), k.shrub(p[0], 0.48, p[1], 0.46, 940 + Math.round(u + o)); }
    for (let u = 1; u < LEN; u += 2.2) { if (GARDEN.some(([a, b]) => u > a - 0.4 && u < b + 0.4)) continue; const p = s.xz(u, 5.2); k.tube('metal', p[0], p[1], 0.07, 0, 0.85, L(rgb(140, 144, 146)), 10), k.tube('metal', p[0], p[1], 0.075, 0.68, 0.76, L(rgb(196, 198, 196)), 10); }
  });
  { const a = s.xz(-4.2, 2.6), f = new Face(k, a, [a[0] + 3, a[1] + 0.4]); f.box('stone', 0, 3, 0, 0.95, -0.35, 0, L(rgb(70, 72, 74), 1.5, 0), true), put(f, 'sqt', 1.5, 0.42, 0.26, { d: 0.01, t: 0.03 }), f.wash(0, 3, 0.05, 0.9, 0.02, rgb(70, 66, 58)); }
  for (const u of [0.95, 15.4, 24.4, 33.2, 42, 50.8, 59.6]) s.wash(u - 0.9, u + 0.9, 0.2, 4.4, u < 2 ? -0.03 : 0.13, rgb(96, 88, 72));
  w.wash(0, w.len, 11, 8, 0.02, rgb(36, 44, 46));
}
/** The walls of green before it, from and to along the front. */
export const GARDEN: V2[] = [[11, 18.6], [22.4, 28.2], [33.4, 42.4], [47.6, 61]];
