// The garden on the store's fifth floor under the glass roof: pavers, lawns of ivy with evergreens, arbours of blue-grey steel, green tables,
// round lamps, and the café in a cage of white hoops with a deck at the height of the sixth floor.
import { guest, shelves, table } from '../../indoors';
import { rgb, rng, type Kit, type V2, type V3 } from '../../kit';
import { FL, ov, SIX } from './storefloors';
import { band, lit, OAK, P3, paved, rail, ring, WHITE, YAW } from './storein';
import { drum } from './storeparts';
import { tub } from './storegoods';
import { card, plant } from './storethings';
import { toward } from './storeshops';

const BLUE = lit(rgb(100, 108, 114), 0.8, 0.14), STONE = lit(rgb(168, 160, 148), 0.8, 0.16);
const LAWNS: V2[][] = [
  [[-14.6, 80], [-9, 78.6], [-4, 80.4], [3, 79.6], [14.8, 80.4], [14.2, 88], [7, 95.6], [2.4, 97.8], [-2.4, 97.8], [-7, 95.6], [-14.2, 88]],
  [[-14.6, 62], [-9.4, 63], [-8.4, 68], [-10, 74.6], [-14.8, 75]], [[14.6, 62], [9.4, 62.6], [8.6, 67], [10, 73], [14.8, 74.6]],
  [[-8.6, 58], [8.6, 58], [6, 61.4], [-5.6, 61.8]], [[-14.6, 30.6], [-9.6, 31], [-9.8, 42.6], [-14.8, 43]], [[14.6, 30.6], [6.6, 31], [7.4, 43], [14.8, 43]],
];
export function storeGarden(k: Kit) {
  const R = rng(93), Y = FL[4], green = { col: rgb(50, 58, 40), aux: [0.16, 0.5, 1] as V3 };
  for (const l of LAWNS) { k.ring('inn', ring(l), Y, Y + 0.12, STONE), k.cap('inn', ring(l), Y + 0.13, green); }
  const inside = (l: V2[], o: number, v: number) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > v !== l[j][1] > v && o < ((l[j][0] - l[i][0]) * (v - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
  // (ivy over them: its picture laid in pieces, tufts that stand up out of it)
  k.detail(() => LAWNS.forEach((l, n) => { const u = l.map((p) => p[0]), w = l.map((p) => p[1]), m = 0.6; for (let o = Math.min(...u); o < Math.max(...u); o += m) for (let v = Math.min(...w); v < Math.max(...w); v += m) { if (![[0, 0], [m, 0], [m, m], [0, m]].every(([a, b]) => inside(l, o + a, v + b))) continue; const q = Math.abs(Math.round(o * 7 + v * 13 + n)), a = (q % 3) * 0.33, b = (q % 2) * 0.5, y = Y + 0.17, c = 0.75 + 0.07 * (q % 5); card(k, 'tx_ivy', P3(o, y, v), P3(o + m, y, v), P3(o + m, y, v + m), P3(o, y, v + m), [c, c, c], 0.1, [a, b, a + 0.33, b + 0.33]); if (q % 3 === 0) plant(k, P3(o + 0.3, Y + 0.12, v + 0.3), 0.3, 'pl_broad', q, 2, [0.62, 0.7, 0.6]); } }));
  // evergreens: narrow dark heads on short stems
  const T: [number, number, number][] = [[-12.6, 85, 4.6], [-10.6, 90, 3.6], [-7.6, 87, 4.4], [-5.4, 92.4, 3.8], [-3, 88.4, 4.2], [-1, 94, 3.4], [1.6, 90, 4.6], [3.4, 84.4, 3.2], [5, 91.6, 4.4], [6.4, 87, 4.8], [8.6, 92, 3.6], [12.6, 87.4, 4.2], [-2.6, 83, 3], [-13, 66, 4], [-12.4, 72.6, 3.8], [13, 64.4, 4.6], [12.6, 72, 4.2], [10.6, 66.6, 3.6], [-7, 59.6, 3], [-4, 60, 3.6], [0, 59.8, 4], [3.8, 60, 3.8], [6.8, 59.4, 3], [-12.8, 33, 4], [-12, 40, 3.6], [12.8, 33.4, 4.2], [11, 40.6, 3.8], [8.8, 34.6, 3.2]];
  T.forEach(([o, v, h], i) => { const q = P3(o, Y, v); k.bar('inn', q, [q[0], Y + h * 0.5, q[2]], 0.09, 0.09, lit(rgb(84, 70, 56), 0.8, 0.04)); for (let j = 0; j < 4; j++) k.shrub(q[0], Y + h * (0.16 + j * 0.2), q[2], h * (0.27 - j * 0.045), 700 + i * 7 + j); });
  k.detail(() => {
    // ivy over the lawns: low tufts, and little lights in it
    LAWNS.forEach((l, n) => { const u = l.map((p) => p[0]), w = l.map((p) => p[1]), a = Math.min(...u), b = Math.max(...u), c = Math.min(...w), d = Math.max(...w); for (let i = 0, m = 0; i < 400 && m < (n ? 6 : 34); i++) { const o = a + R() * (b - a), v = c + R() * (d - c); if (!inside(l, o, v) || (o > 9 && o < 11.6 && n === 0)) continue; m++; k.shrub(...P3(o, Y + 0.05, v), 0.4 + R() * 0.35, 1500 + n * 60 + m); if (m % 7 === 0) { const q = P3(o + 0.3, Y + 0.3, v); k.box('inn', q[0], q[1], q[2], 0.04, 0.08, 0.04, 0, lit(rgb(255, 226, 170), 0.8, 2.6)); } } });
    // stepping boards through the ivy, stone benches
    for (let i = 0; i < 15; i++) { const q = P3(10.3 - Math.max(0, i - 9) * 0.5, Y + 0.14, 81 + i * 0.62); k.box('inn', q[0], q[1], q[2], 1, 0.05, 0.22, YAW, lit(rgb(178, 160, 142), 0.8, 0.14)); }
    for (const [o, v, t] of [[7.6, 82.4, 0], [7.4, 84.6, 0], [-2, 78, 0], [3, 78.4, 0], [-6.6, 66, 1.57], [6.8, 68, 1.57], [0, 62.6, 0], [-7, 36, 1.57], [-10, 44.2, 0], [10, 44.2, 0]]) { const q = P3(o, Y + 0.05, v); k.box('inn', q[0], q[1], q[2], 0.85, 0.4, 0.22, YAW + t, STONE); }
    // ---- arbours: a box of steel sheet round plants, four posts, a barrel of hoops, half-moons at both ends
    for (const [n, [o, v, t]] of ([[-9.6, 84.6, 0.35], [-11.4, 69.6, 0], [12.2, 79, 0.3], [8.8, 72.4, 0.1], [11.4, 58.4, 0], [-11.6, 36.6, 0]] as const).entries()) {
      const C = Math.cos(t), N = Math.sin(t), at = (a: number, h: number, b: number): V3 => P3(o + a * C - b * N, Y + h, v + a * N + b * C);
      for (const a of [-1.35, 1.35]) { for (const b of [-2, 0, 2]) k.bar('inn', at(a, 0, b), at(a, 2.3, b), 0.07, 0.07, BLUE); k.bar('inn', at(a, 2.3, -2), at(a, 2.3, 2), 0.07, 0.07, BLUE), k.bar('inn', at(a, 0.4, -2), at(a, 0.4, 2), 0.05, 0.7, BLUE, [0, 1, 0]); }
      for (const b of [-2, -1, 0, 1, 2]) for (let i = 0; i < 6; i++) { const c = (w: number): V3 => at(Math.cos(w) * 1.35, 2.3 + Math.sin(w) * 1.35, b), w0 = (i * Math.PI) / 6, w1 = ((i + 1) * Math.PI) / 6; k.bar('inn', c(w0), c(w1), 0.05, 0.05, BLUE); if (Math.abs(b) === 2) k.tri('inn', at(0, 2.3, b), c(w0), c(w1), BLUE), k.tri('inn', at(0, 2.3, b), c(w1), c(w0), BLUE); }
      table(k, ...at(0, 0.02, 0.2), 0.4, 0.7, rgb(60, 82, 76), 1); const f = toward(k, [o - 1, v], [o + 1, v], [o, v + 9]); void f;
      for (const [a, b] of [[-0.9, 1.5], [0.9, 1.5], [-0.9, -1.5], [0.9, -1.5]]) k.shrub(...at(a, 0.5, b), 0.42, 900 + n * 5 + Math.round(a + b)); for (const b of [-1.4, 1.3]) k.shrub(...at(0.3, 2.5, b), 0.4, 960 + n * 3 + Math.round(b));
      if (n < 2) { const q = at(0, 0.46, -0.75); guest(k, q[0], q[1], q[2], YAW - t, true, rgb(90 + R() * 90, 84 + R() * 80, 80 + R() * 70), rgb(30, 25, 22), 1); }
    }
    // green tables and chairs on the pavers, tubs, clay pots, the lamps
    for (let i = 0; i < 12; i++) { const o = -5 + (i % 3) * 5 + (i % 2) * 0.8, v = [65.4, 69.6, 73.6, 76.6][Math.floor(i / 3)]; table(k, ...P3(o, Y, v), 0.4, 0.72, rgb(54, 76, 68), 1); for (const [n, t] of [0.5, 2.6, 4.7].entries()) { const c = P3(o + Math.cos(t) * 0.78, Y, v + Math.sin(t) * 0.78), w = YAW + Math.atan2(-Math.cos(t), -Math.sin(t)); k.box('inn', c[0], Y + 0.42, c[2], 0.2, 0.05, 0.2, w, lit(rgb(54, 76, 68), 0.9, 0.1)), k.bar('inn', [c[0], Y, c[2]], [c[0], Y + 0.42, c[2]], 0.05, 0.05, lit(rgb(54, 76, 68), 0.9, 0.1)); const e = P3(o + Math.cos(t) * 0.98, Y, v + Math.sin(t) * 0.98); k.box('inn', e[0], Y + 0.45, e[2], 0.19, 0.4, 0.02, w, lit(rgb(54, 76, 68), 0.9, 0.1)); if ((i * 3 + n) % 9 === 0) guest(k, c[0], Y + 0.47, c[2], w, true, rgb(80 + R() * 110, 78 + R() * 90, 80 + R() * 80), rgb(30, 25, 22), 1); } }
    for (const [n, [o, v]] of ([[-3, 71.6], [2.6, 67.6], [-7.6, 77], [7.4, 75.6], [-7.6, 46], [7.6, 46], [-4.4, 30.2], [4.4, 30.2], [0, 29.6]] as const).entries()) tub(k, P3(o, Y, v), n % 2 ? 1.9 : 1.1, 1800 + n * 5, n % 2 ? rgb(110, 108, 104) : rgb(160, 112, 84));
    for (const [o, v] of [[-6.6, 79], [5.4, 78], [-8, 64.4], [7.8, 64], [-9, 45.4], [9.4, 45.4], [0, 86]]) { const c = ov(o, v); drum(k, c[0], c[1], 0.045, Y, Y + 2.7, lit(rgb(44, 50, 52), 0.9, 0.06), 6), drum(k, c[0], c[1], 0.15, Y + 2.7, Y + 2.98, lit(rgb(255, 236, 204), 0.8, 2), 9), drum(k, c[0], c[1], 0.1, Y, Y + 0.3, lit(rgb(44, 50, 52), 0.9, 0.06), 7); }
    for (const [o, v, t] of [[-2, 64, 1], [4.6, 71.4, 2], [-6, 74.4, 4], [1, 46, 0.4], [-9.4, 56.4, 5], [10.8, 46.4, 3]]) guest(k, ...P3(o, Y, v), t, false, rgb(70 + R() * 120, 70 + R() * 100, 74 + R() * 90), rgb(30, 25, 22), 0.9);
  });
  // ---- the café: a room of wood and glass on the garden, its deck, the cage of hoops
  const D = FL[5], ca = SIX.cafe, cage = lit(rgb(196, 204, 198), 0.7, 0.16), a = 9.35, v0 = 4.3, v1 = 27.3;
  paved(k, ca, D, lit(rgb(150, 120, 92), 0.8, 0.2)), k.cap('inn', ring(ca), D - 0.55, lit(WHITE, 1.4, 0.36), true), band(k, ring(ca), D, D - 0.55, () => [0, 0], true, cage);
  const house = ring([[-4.5, 10.1], [4.5, 10.1], [4.5, 21.9], [-4.5, 21.9]]); k.ring('inn', house, Y, D - 0.55, lit(rgb(150, 112, 78), 1.6, 0.26));
  const hut = ring([[-3.9, 11.7], [3.9, 11.7], [3.9, 20.3], [-3.9, 20.3]]); k.ring('inn', hut, D, D + 2.9, lit(rgb(170, 132, 92), 1, 0.36)), k.cap('inn', hut, D + 2.9, lit(rgb(140, 106, 74), 0.7, 0.1));
  k.detail(() => {
    const open = ca.findIndex((p) => p[0] < -9 && p[1] === 27.6), r = [...ca.slice(open), ...ca.slice(0, open)]; rail(k, ring(r.filter((p) => !(p[1] < 4.4 && Math.abs(p[0]) < 4.4))).slice(1), D, false), rail(k, [ov(-4.6, 27.6), ov(4.5, 27.6)], D, false);
    for (let i = 0; i < 9; i++) { const q = v0 + ((v1 - v0) * i) / 8, pt = (w: number): V3 => P3(-Math.cos(w) * a, D + 1.9 + Math.sin(w) * 4.6, q); for (const s of [-1, 1]) k.bar('inn', P3(s * a, Y, q), P3(s * a, D + 1.9, q), 0.12, 0.12, cage); for (let j = 0; j < 9; j++) k.bar('inn', pt((j * Math.PI) / 9), pt(((j + 1) * Math.PI) / 9), 0.1, 0.1, cage); }
    for (const w of [0, 0.5, 1.05, 1.57, 2.09, 2.64, 3.14]) k.bar('inn', P3(-Math.cos(w) * a, D + 1.9 + Math.sin(w) * 4.6, v0), P3(-Math.cos(w) * a, D + 1.9 + Math.sin(w) * 4.6, v1), 0.08, 0.08, cage);
    // (half hoops close both ends)
    for (const [q, s] of [[v0, -1], [v1, 1]]) for (let i = 1; i < 6; i++) { const w = (i * Math.PI) / 6, o = -Math.cos(w) * a, h = D + 1.9 + Math.sin(w) * 4.6; k.bar('inn', P3(o, D + (s > 0 && o < -4 ? 0 : 1.1), q), P3(o, h, q), 0.07, 0.07, cage); }
    for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, long = i < 20, q = long ? P3(s * (a + 0.2), D - 0.5 - R() * 0.3, v0 + 1 + Math.floor(i / 2) * 2.3) : P3(-3 + (i - 20) * 0.9, D - 0.4, v1 + 0.4); k.shrub(q[0], q[1], q[2], 0.55, 1700 + i); }
    // below: glass fronts all round with lamps in them, the counter's board; above: bottles behind a bar, tables
    for (const [p, q, to] of [[[-4.5, 21.95], [4.5, 21.95], [0, 60]], [[-4.55, 10.1], [-4.55, 21.9], [-20, 16]], [[4.55, 10.1], [4.55, 21.9], [20, 16]], [[-4.5, 10.05], [4.5, 10.05], [0, -9]]] as [V2, V2, V2][]) { const f = toward(k, p, q, to), w = f.len; for (let u = 0.3; u < w - 1; u += 2.9) f.box('inn', u, u + 2.6, Y + 0.3, Y + 3.2, 0, 0.05, lit(rgb(60, 52, 44), 1.2, 0.1)), shelves(k, f, u + 0.1, u + 2.5, Y + 0.5, Y + 2.9, 0.06, 4, 'g_bakery', Math.round(u * 3), rgb(206, 170, 120), 0.7, 1); f.letters('yeouido_s_cafe', w / 2, Y + 3.6, 0.42, { col: rgb(236, 226, 206), d: 0.06, t: 0, day: 0.4, night: 1.1 }); }
    for (const [p, q, to] of [[[-3.9, 20.35], [3.9, 20.35], [0, 60]], [[-3.95, 11.7], [-3.95, 20.3], [-20, 16]], [[3.95, 11.7], [3.95, 20.3], [20, 16]]] as [V2, V2, V2][]) { const f = toward(k, p, q, to), w = f.len; shelves(k, f, 0.3, w - 0.3, D + 1.2, D + 2.6, 0.03, 2, 'g_beauty', 9, rgb(224, 190, 130), 0.9, 1), f.box('inn', 0.2, w - 0.2, D, D + 1.05, 0.1, 0.6, lit(OAK, 1, 0.24)); for (let u = 0.8; u < w; u += 1.1) drum(k, f.at(u, 0, 0.9)[0], f.at(u, 0, 0.9)[2], 0.1, D + 2.1, D + 2.3, lit(rgb(255, 220, 160), 1, 2.4), 7); }
    for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, v = 7 + Math.floor(i / 2) * 4, c = P3(s * 7.4, D, v); if (v > 20 && s < 0) continue; table(k, ...c, 0.42, 0.72, OAK, 1); for (const e of [-1, 1]) { const q = P3(s * 7.4, D, v + e * 0.85); k.box('inn', q[0], D, q[2], 0.2, 0.44, 0.2, YAW, lit(rgb(70, 88, 80), 1, 0.12)); if ((i + e) % 5 === 0) guest(k, q[0], D + 0.45, q[2], YAW + (e > 0 ? 3.14 : 0), true, rgb(80 + R() * 100, 74 + R() * 90, 76 + R() * 80), rgb(30, 25, 22), 1); } }
    // the name of the garden on a low wall of green before the stairs
    { const f = toward(k, [-3, 62.2], [3, 62.2], [0, 90]); f.box('inn', 0, 6, Y, Y + 0.7, -0.25, 0, STONE), f.letters('yeouido_s_garden', 3, Y + 0.2, 0.3, { col: rgb(60, 74, 66), d: 0.02, t: 0, day: 0.15, night: 0.8 }); }
  });
}
