// What stands round the station house of 서울역: the great roof over the platforms, the low glass wings towards 한강대로 and 청파로,
// the mart over the tracks north of it, the railway's office of cast concrete. Roofs after a satellite picture, walls after street
// photographs as far as there are any (docs/districts/seoulstn.md 8).
import { guest } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { bench, camera, coping, door, grille, notice, pipe, planter, tree } from '../itaewon/extras';
import { condenser } from '../ydp/fittings';
import { landFrom } from './land';
import { KTX_ON } from './pavements';
import { DECK, arc3, clear } from './station';
import { DARK, L, STEEL, backs, every, fins, front, kerb, rail, roofPlant, roofTop } from './parts';

const PANEL = L(rgb(158, 163, 168), 1.8, 1.2), PALE = L(rgb(178, 180, 178), 1.5, 0), BLACK = L(rgb(38, 41, 44)), SHEET = L(rgb(104, 109, 114), 0.6, 0), BEAM = L(rgb(186, 188, 186)), FR = L(rgb(150, 158, 158));

/** The roof over the platforms: grey sheet with skylights, a vault of glass hung between two white beams; the platforms under it, and the long roofs that go on south. */
export function tracks(k: Kit) {
  const X0 = 3937.5, X1 = 4061.6, Z0 = 384.2, Z1 = 546.4, Z2 = 421, TOP = 14.6, R = rng(77), xy = (x0: number, x1: number, z0: number, z1: number): V2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  // (each sheet: openings with a raised kerb of steel and fritted glass in them)
  const sheet = (x0: number, x1: number, z0: number, z1: number, holes: [number, number, number, number][]) => {
    k.cap('metal', xy(x0, x1, z0, z1), TOP, SHEET, false, holes.map((h) => xy(...h))), k.cap('metal', xy(x0, x1, z0, z1), TOP - 0.5, L(rgb(132, 136, 136), 1.2, 0), true, holes.map((h) => xy(...h)));
    for (const h of holes) {
      const g = { col: rgb(96, 116, 118), aux: [0.02, 0.02, -1] as V3 }, n = 6, lng = h[1] - h[0] > h[3] - h[2];
      k.ring('metal', xy(h[0] - 0.15, h[1] + 0.15, h[2] - 0.15, h[3] + 0.15), TOP, TOP + 0.45, PALE);
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, q = lng ? [h[0] + (h[1] - h[0]) * a, h[0] + (h[1] - h[0]) * b, h[2], h[3]] : [h[0], h[1], h[2] + (h[3] - h[2]) * a, h[2] + (h[3] - h[2]) * b]; for (const s of [0, 1]) { const r = [[q[0], TOP + 0.42, q[3]], [q[1], TOP + 0.42, q[3]], [q[1], TOP + 0.42, q[2]], [q[0], TOP + 0.42, q[2]]] as V3[]; if (s) k.quad('pane', r[3], r[2], r[1], r[0], { col: [1, 1, 1], aux: [0.25, 1, 0] }); else k.quad('glass', r[0], r[1], r[2], r[3], g, [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]]); } }
    }
    for (const f of k.faces(xy(x0, x1, z0, z1))) f.box('metal', 0, f.len, TOP - 0.9, TOP + 0.22, -0.3, 0.05, PALE, true);
  };
  sheet(X0, X1, Z0, Z2, Array.from({ length: 14 }, (_, i) => [3945.5 + i * 8.15, 3948.6 + i * 8.15, 391, 416] as [number, number, number, number]));
  const Zs = Array.from({ length: 9 }, (_, i) => 421.6 + i * 14.9);
  sheet(X0 + 1, 3974.4, Z2, Z1, Zs.map((z) => [3944.5, 3970.6, z + 0.5, Math.min(Z1 - 0.6, z + 3.6)])), sheet(4037, X1, Z2, Z1, Zs.map((z) => [4040.4, 4060.5, z + 0.5, Math.min(Z1 - 0.6, z + 3.6)]));
  // the vault: glass in its small squares between the beams, lifted in the middle; masts and stays over it
  const A = 3984, B = 4027.4, n = 10, V = (i: number, z: number): V3 => [A + ((B - A) * i) / n, TOP + 0.2 + Math.sin((i / n) * Math.PI) * 2.6, z];
  for (let j = 0; j < 11; j++) for (let i = 0; i < n; i++) {
    const z0 = Z2 + ((Z1 - Z2) * j) / 11, z1 = Z2 + ((Z1 - Z2) * (j + 1)) / 11, a = V(i, z1), b = V(i + 1, z1), c = V(i + 1, z0), d = V(i, z0);
    k.quad('glass', a, b, c, d, { col: shade(rgb(74, 100, 98), 0.9 + R() * 0.2), aux: [0.03, 0.03, -1] }, [[i * 3, j * 8], [i * 3 + 3, j * 8], [i * 3 + 3, j * 8 + 8], [i * 3, j * 8 + 8]]), k.quad('pane', d, c, b, a, { col: [1, 1, 1], aux: [0.3, 1, 0] });
  }
  for (let j = 0; j <= 11; j++) { const z = Z2 + ((Z1 - Z2) * j) / 11; for (let i = 0; i < n; i += 2) k.bar('metal', [V(i, z)[0], V(i, z)[1] - 0.25, z], [V(i + 2, z)[0], V(i + 2, z)[1] - 0.25, z], 0.16, 0.34, BEAM); k.detail(() => k.bar('metal', [A, TOP - 0.3, z], [B, TOP - 0.3, z], 0.08, 0.08, BEAM)); }
  for (const x of [A - 0.8, B + 0.8]) { k.bar('metal', [x, TOP + 0.5, Z2 - 0.5], [x, TOP + 0.5, Z1 + 0.5], 1.5, 1.9, BEAM); for (let j = 0; j < 4; j++) { const z = 436 + j * 30; k.bar('metal', [x, TOP + 1.2, z], [x + (x < 4000 ? -3.5 : -3.5), TOP + 4.6, z + 0.6], 0.3, 0.3, BEAM); } }
  for (const [x0, x1] of [[3974.4, A - 1.5], [B + 1.5, 4037]]) for (const s of [0, 1]) { const q = [[x0, TOP - 0.2, Z1], [x1, TOP - 0.2, Z1], [x1, TOP - 0.2, Z2], [x0, TOP - 0.2, Z2]] as V3[]; if (s) q.reverse(), k.quad('pane', q[0], q[1], q[2], q[3], { col: [1, 1, 1], aux: [0.35, 1.2, 0] }); else k.quad('glass', q[0], q[1], q[2], q[3], { col: rgb(70, 92, 92), aux: [0.03, 0.03, -1] }, [[0, 0], [6, 0], [6, 80], [0, 80]]); }
  // platforms (edges where the map has them at the middle of the hall), branching posts, girders across
  const PF: [number, number, string][] = [[3941.6, 3950.9, '13·14'], [3959.2, 3967.8, '11·12'], [3975.5, 3984.8, '9·10'], [3993, 4004.5, '7·8'], [4017.5, 4027, '5·6'], [4042.2, 4052.5, '3·4']];
  for (const [x0, x1] of PF) {
    k.block('stone', xy(x0, x1, 384, x0 > 4040 ? 569 : 640), -0.6, 1.1, L(rgb(112, 110, 105), 0.6, 0.6));
    const m = (x0 + x1) / 2;
    k.detail(() => { for (const x of [x0 + 1, x1 - 1]) k.cap('stone', xy(x - 0.15, x + 0.15, 385, 640), 1.112, L(rgb(172, 138, 62), 0.3, 0.3)); for (const x of [x0, x1]) k.box('stone', x, 0.85, 512, 0.06, 0.26, 128, 0, L(rgb(168, 166, 160), 2, 0)); });
    for (let j = 0; j < 11; j++) { const z = 393 + j * 15; if (j === 1 || j === 2) continue; k.tube('metal', m, z, 0.34, 1.1, 8.4 + (j ? 0 : 2.6), BEAM, 12); if (!j) { for (const u of [-3, 3]) k.bar('metal', [m, 11, z], [m + u, TOP - 0.7, z], 0.18, 0.18, BEAM); continue; } for (const [u, v] of [[-3.6, -3.4], [3.6, -3.4], [-3.6, 3.4], [3.6, 3.4]]) k.bar('metal', [m, 8.3, z], [m + u, TOP - 0.7, z + v], 0.18, 0.18, BEAM); }
    // the long roof south of the great one
    for (let j = 0; j < 6; j++) { const z = 552 + j * 15.5; k.tube('metal', m, z, 0.2, 1.1, 5.1, BEAM, 10); for (const s of [-1, 1]) k.bar('metal', [m, 4.9, z], [m + s * 3.9, 5.5, z], 0.14, 0.3, BEAM); }
    for (const s of [-1, 1]) { const q: V3[] = [[m, 5.2, 640], [m + 4.4 * s, 5.75, 640], [m + 4.4 * s, 5.75, 547.5], [m, 5.2, 547.5]], u: [V2, V2, V2, V2] = [[0, 0], [4, 0], [4, 92], [0, 92]]; if (s < 0) q.reverse(); k.quad('metal', q[0], q[1], q[2], q[3], L(rgb(164, 168, 168), 0, 0.9), u); const w = q.map((p) => [p[0], p[1] - 0.14, p[2]] as V3).reverse(); k.quad('metal', w[0], w[1], w[2], w[3], L(rgb(146, 150, 150), 0, 0.9), u), k.bar('metal', [m + 4.4 * s, 5.68, 547.5], [m + 4.4 * s, 5.68, 640], 0.12, 0.3, BEAM); }
    k.detail(() => {
      const f = new Face(k, [m, 560], [m, 388]);
      for (let j = 0; j < 3; j++) { bench(k, f, 20 + j * 38, 22.4 + j * 38, 0.6, 1.1), bench(k, f, 28 + j * 38, 30.4 + j * 38, -0.6, 1.1); }
      for (const z of [470, 530]) for (const s of [1, -1]) { const g = s > 0 ? new Face(k, [m - 1.6, z + 0.12], [m + 1.6, z + 0.12]) : new Face(k, [m + 1.6, z - 0.12], [m - 1.6, z - 0.12]); g.box('metal', 0, 3.2, 4.4, 5.4, -0.12, 0, BLACK), g.rect('face', 0.1, 1.1, 4.5, 5.3, 0.01, { col: rgb(44, 84, 150), aux: [0.2, 0.8, 0] }), g.rect('face', 1.3, 3, 4.95, 5.1, 0.01, { col: rgb(206, 190, 110), aux: [0.4, 0.9, 0] }), g.rect('face', 1.3, 2.6, 4.65, 4.8, 0.01, { col: rgb(110, 180, 120), aux: [0.4, 0.9, 0] }), k.bar('metal', [m - s * 1.2, 5.4, z], [m - s * 1.2, TOP - 0.6, z], 0.04, 0.04, BLACK); }
      for (let i = 0; i < 4; i++) guest(k, x0 + 1.6 + R() * (x1 - x0 - 3.2), 1.1, 442 + R() * 100, R() * 6.3, false, [rgb(40, 44, 54), rgb(120, 104, 88), rgb(96, 44, 48), rgb(54, 72, 110)][i], rgb(30, 25, 23), 1);
    });
  }
  for (let j = 0; j < 12; j++) { const z = 393 + j * 13.6; k.bar('metal', [X0 + 0.5, TOP - 1, z], [X1 - 0.5, TOP - 1, z], 0.2, 0.7, BEAM); }
  for (const x of [X0 + 0.6, X1 - 0.6]) for (let j = 0; j < 12; j++) k.tube('metal', x, 393 + j * 13.6, 0.26, -0.6, TOP - 0.5, BEAM, 10);
  k.detail(() => { for (const m of [3955, 3972, 3989, 4011, 4034]) for (let j = 0; j < 7; j++) k.bar('lamp', [m, TOP - 1.5, 400 + j * 21], [m, TOP - 1.5, 402 + j * 21], 0.4, 0.1, { col: rgb(255, 248, 232) }); });
}

/** The wing between the deck and 한강대로: two storeys of glass under a thin bent roof, a food hall at the foot of it. */
export function eastWing(k: Kit) {
  const T = landFrom(KTX_ON), H = 11.6, N = arc3([4117.9, 334.6], [4101, 336.6], [4083.4, 346.5], 8), ring: V2[] = [...N, [4078.5, 353], [4072, 372], [4083.4, 364.7], [4117.7, 339.5]], R = rng(39);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], f = new Face(k, a, b), w = f.len, y = Math.min(T(...a), T(...b)) - 0.2;
    if (w < 0.2) return;
    f.box('metal', -0.05, w + 0.05, H - 0.7, H, -0.3, 0.4, PANEL, true);
    const street = i < 8 || ring.length - i < 3;
    if (!street) return f.rect('metal', 0, w, y, H - 0.7, 0, PANEL);
    const lo = i < 5 ? DECK + 0.3 : DECK, nu = Math.max(1, Math.round(w / 2.6));
    for (let j = 0; j < 2; j++) f.glass(0, w, lo + ((H - 0.7 - lo) * j) / 2, lo + ((H - 0.7 - lo) * (j + 1)) / 2, 0, { nu, nv: 1, col: shade(rgb(50, 70, 74), 0.9 + R() * 0.2), line: 0.035, use: j ? 0 : 2 });
    if (i > 4 && i < 8) return; // (its foot is behind the deck)
    f.rect('conc', 0, w, y - 1, y + 0.1, 0.02, L(rgb(132, 130, 124), 1.2, 0));
    f.box('metal', 0, w, DECK - 0.5, DECK + 0.3, -0.25, 0.2, BLACK);
    if (w > 3) {
      fitOut(k, f, 0.1, w - 0.1, y + 0.1, DECK - 0.5, -0.1, ['cafe', 'bakery', 'market', 'cafe'], i + 2);
      for (const u of every(0.05, w - 0.05, Math.round(w / 1.9))) f.box('metal', u - 0.045, u + 0.045, y, DECK - 0.5, -0.12, 0.06, BLACK);
      k.detail(() => { door(k, f, w / 2 - 0.9, w / 2 + 0.9, y + 0.1, y + 2.6, -0.05, { leaves: 2, col: rgb(60, 62, 64) }), notice(k, f, w / 2 + 1.3, y + 1.3, 0.5, 0.7, 0.02), f.wash(w * 0.2, w * 0.8, DECK - 0.6, y + 0.5, 0.05, rgb(90, 80, 60)); });
    }
  });
  k.cap('metal', ring, H, L(rgb(128, 131, 131), 0.6, 0));
  const n = (i: number) => new Face(k, N[i], N[i + 1]);
  n(1).letters('seoulstn_st_food', 2.1, DECK - 0.45, 0.62, { col: rgb(176, 50, 44), d: 0.22, t: 0.08, day: 0.2, night: 1.2 }), n(3).letters('seoulstn_st_pastry', 2.1, DECK - 0.42, 0.5, { col: rgb(214, 206, 188), d: 0.22, t: 0.08, day: 0.2, night: 1.2 });
  n(2).letters('seoulstn_st_mall', 2.1, H - 1.9, 0.72, { col: rgb(214, 216, 214), d: 0.1, t: 0.08, day: 0.3, night: 1.25 });
  k.detail(() => {
    const s = new Face(k, [4083.4, 364.7], [4117.7, 339.5]);
    for (let i = 0; i < 4; i++) condenser(s, 4 + i * 2.1, -0.4, 0, true), grille(k, s, 14 + i * 4, 16.6 + i * 4, 0.6, 1.5, 0);
    pipe(k, s, 12.6, -0.6, H - 0.7), camera(k, s, 20, 4), coping(k, s, H, { in: 0.4, out: 0.44, col: rgb(140, 144, 146) });
    for (const u of [8, 16, 24, 32]) s.box('metal', u - 1.2, u + 1.2, H, H + 1.5, -4.4, -2.8, L(rgb(180, 182, 180), 0.2, 0), true);
  });
  // the big screen on its post, over the yard behind
  { const x = 4103, z = 372, y = T(x, z), f = new Face(k, [x - 8, z - 0.6], [x + 8, z - 0.6]), g = new Face(k, f.b, f.a); k.box('metal', x, y, z, 0.9, 17.5 - y, 0.7, 0, PANEL); for (const h of [g, f]) h.box('metal', -0.3, 16.3, 17, 26.4, h === g ? -1 : 0, h === g ? 0 : 0.02, PANEL); g.rect('face', 0.3, 15.7, 17.6, 25.8, 0.03, { col: rgb(40, 92, 140), aux: [0.55, 0.8, 0] }), g.plate('face', [[0.3, 17.6], [15.7, 17.6], [15.7, 20], [9, 22.4], [0.3, 19.6]], 0.035, 0.035, { col: rgb(60, 110, 76), aux: [0.5, 0.75, 0] }), g.letters('seoulstn_st_ko', 11, 22.8, 1.7, { col: rgb(206, 210, 212), d: 0.05, t: 0, day: 0.5, night: 1 }); }
}

/** The wing at the western way in, the airport railway's: a bent wall of glass under a pale roof that rises and comes down again towards the south; steps and a slope to its doors, a flat canopy with names on it. */
export function westWing(k: Kit) {
  const W: V2[] = [[3906.6, 366], [3891, 381.2], [3887.2, 388.6], [3886, 393.1], [3885.5, 399.8], [3885.8, 407], [3886.8, 416.5], [3888.6, 423], [3892.6, 431.9], [3901, 435]], back: V2[] = [[3909.3, 435], [3908.8, 408.2], [3911.1, 408], [3911, 385.2], [3923, 374.4]], top = (i: number) => [12.3, 13.6, 13.7, 13.3, 12.3, 10.9, 8.9, 7.4, 6, 5.4][i] ?? 5.4, white = L(rgb(178, 181, 180), 1.6, 0), fin = L(rgb(186, 188, 185), 3, 0.5), UP = 1.15, CAN = 4.15, Y1 = 4.75;
  for (let i = 0; i + 1 < W.length; i++) {
    const f = new Face(k, W[i], W[i + 1]), w = f.len, a = top(i), b = top(i + 1), y = -0.3, nu = Math.max(1, Math.round(w / 1.55)), glazed = i < 6, fl = i > 0 ? UP : -0.05;
    // the roof's edge: a broad pale band, louvres under it, a narrow band
    f.plate('metal', [[0, a - 0.8], [w, b - 0.8], [w, b], [0, a]], -0.5, 0.75, white, white);
    if (!glazed) { // (the southern end: pale boards, some of them standing out as shelves; the name of the line)
      f.plate('metal', [[0, y], [w, y], [w, b - 0.8], [0, a - 0.8]], 0, 0, fin);
      k.detail(() => { for (let j = 0; j < 7; j++) { const t = 1.4 + j * 0.75, u = (j % 3) * 0.5; if (t < Math.min(a, b) - 1.1) f.box('metal', u, Math.min(w, u + 1.7 + (j % 2)), t, t + 0.08, 0, 0.24, white, true); } });
      if (i === 6) f.letters('seoulstn_wg_line', w / 2, 4.7, 0.85, { col: rgb(36, 82, 140), d: 0.05, t: 0.1, day: 0.15, night: 1.2 });
      if (i === 7) k.detail(() => { door(k, f, 3.6, 4.6, 0, 2.1, 0.02, { col: rgb(120, 124, 126) }), camera(k, f, 2, 4), grille(k, f, 6, 8, 2.5, 3.2, 0.01), pipe(k, f, 9.1, -0.3, 5.4); });
      continue;
    }
    const lo = Math.min(a, b) - 1.75, g0 = i ? Y1 : 3.9, rows = Math.max(1, Math.round((lo - g0) / 2.3));
    f.plate('metal', [[0, a - 1.3], [w, b - 1.3], [w, b - 0.8], [0, a - 0.8]], 0.05, 0.05, L(rgb(50, 54, 56), 0, 0.12)), f.plate('metal', [[0, a - 1.6], [w, b - 1.6], [w, b - 1.3], [0, a - 1.3]], -0.1, 0.3, white, white);
    k.detail(() => { for (const u of every(0, w, Math.round(w / 1.55))) f.box('metal', u - 0.05, u + 0.05, a + ((b - a) * u) / w - 1.34, a + ((b - a) * u) / w - 0.78, 0, 0.2, white, true); });
    for (let j = 0; j < rows; j++) f.glass(0, w, g0 + ((lo - g0) * j) / rows, g0 + ((lo - g0) * (j + 1)) / rows, 0, { nu, nv: 1, col: shade(rgb(56, 78, 80), 0.92 + (j % 2) * 0.14), line: 0.03, use: j ? 0 : 2 });
    f.plate('glass', [[0, lo], [w, lo], [w, b - 1.6], [0, a - 1.6]], 0, 0, { col: rgb(50, 70, 74), aux: [0.03, 0.03, -1] });
    k.detail(() => { for (const u of every(0, w, Math.max(1, Math.round(w / 4.6)))) { k.bar('metal', f.at(u, g0, 0.1), f.at(u, a + ((b - a) * u) / w - 1.6, 0.1), 0.14, 0.14, FR); } });
    // below: rooms behind clear glass, on a floor some steps above the plaza
    f.rect('conc', 0, w, y, fl, 0, L(rgb(150, 149, 143), 1.5, 0)), f.box('metal', 0, w, i ? CAN - 0.1 : 3.4, g0, -0.3, 0.15, i ? white : BLACK);
    fitOut(k, f, 0.05, w - 0.05, fl, i ? CAN - 0.1 : 3.4, -0.1, [['cafe', 'lobby', 'lobby', 'lobby', 'market', 'market'][i] as 'cafe'], i * 3 + 1);
    for (const u of every(0.05, w - 0.05, Math.max(1, Math.round(w / 2.2)))) f.box('metal', u - 0.045, u + 0.045, fl, i ? CAN - 0.1 : 3.4, -0.12, 0.06, i > 3 ? FR : BLACK);
    if (i > 0 && i < 4) k.detail(() => { for (const u of w > 7 ? [w * 0.3, w * 0.75] : [w / 2]) { door(k, f, u - 1, u + 1, fl, fl + 2.35, 0.02, { leaves: 2, col: rgb(168, 172, 174) }); for (const s of [-1.35, 1.35]) for (let j = 0; j < 5; j++) f.box('metal', u + s - 0.22, u + s + 0.22, fl + 0.2 + j * 0.5, fl + 0.25 + j * 0.5, 0, 0.05, FR, true); } f.wash(w * 0.1, w * 0.9, CAN - 0.2, fl, 0.05, rgb(110, 102, 84)); });
    if (i > 3) k.detail(() => { const C = [rgb(190, 196, 194), rgb(74, 112, 140), rgb(184, 186, 176), rgb(118, 146, 154)]; for (const [j, u] of every(0.3, w - 0.3, Math.round(w / 1.6), true).entries()) f.rect('face', u - 0.68, u + 0.68, fl + 0.05, fl + 1.5 + ((j * 3) % 4) * 0.2, 0.07, { col: C[(j + i) % 4], aux: [0.06, 0.6, 0] }), j % 2 && f.rect('face', u - 0.35, u + 0.35, fl + 0.5, fl + 0.72, 0.075, { col: rgb(52, 92, 140), aux: [0.06, 0.6, 0] }); }); // (pictures stuck on the shop's panes)
  }
  // the bent roof: strips from the glass back to the wall behind
  const pr = back.slice().reverse(), at = (i: number): V2 => { const t = (i / (W.length - 1)) * (pr.length - 1), j = Math.min(pr.length - 2, Math.floor(t)), q = t - j; return [pr[j][0] + (pr[j + 1][0] - pr[j][0]) * q, pr[j][1] + (pr[j + 1][1] - pr[j][1]) * q]; };
  for (let i = 0; i + 1 < W.length; i++) { const a = W[i], b = W[i + 1], c = at(i + 1), d = at(i); k.quad('metal', [a[0], top(i), a[1]], [b[0], top(i + 1), b[1]], [c[0], top(i + 1), c[1]], [d[0], top(i), d[1]], L(rgb(132, 136, 136), 0.6, 0), [[0, 0], [9, 0], [9, 20], [0, 20]]); }
  for (let i = 0; i + 1 < pr.length; i++) { const f = new Face(k, pr[i + 1], pr[i]), g = new Face(k, pr[i], pr[i + 1]); const h = Math.max(5.4, 12.4 - i * 2.1); for (const q of [f, g]) q.rect('metal', 0, q.len, -0.4, h, 0, PANEL); }
  { const g = new Face(k, [3901, 435], [3909.3, 435]); g.rect('metal', 0, g.len, -0.4, 5.3, 0, PANEL), pipe(k, g, 1, -0.3, 5.2), condenser(g, 4, 0, 0, true), condenser(g, 5.6, 0, 0, true); }
  // the long rooflight of the satellite picture
  for (let i = 0; i < 6; i++) k.box('glass', 3896.4, 10.8 - i * 0.38, 408.2 + i * 2, 1.9 - Math.abs(i - 2.5) * 0.25, 0.9, 0.95, 0, { col: rgb(86, 104, 104), aux: [0.03, 0.03, -1] });
  // the canopy over the doors, bent with the wall; the names that stand on it, tied back by a white strut
  {
    const o = (i: number): V2 => { const a = new Face(k, W[Math.max(0, i - 1)], W[i]).n, b = new Face(k, W[i], W[i + 1]).n, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, l = Math.hypot(x, z); return [W[i][0] + (x / l) * 2.5, W[i][1] + (z / l) * 2.5]; }, I = [1, 2, 3, 4, 5, 6], N = I.map((i) => (i === 1 ? new Face(k, W[1], W[2]).xz(1.2, 2.5) : o(i))), F0 = new Face(k, W[1], W[2]).xz(1.2, 0), ring: V2[] = [...N, W[6], W[5], W[4], W[3], W[2], F0];
    k.cap('metal', ring, Y1, L(rgb(170, 173, 172), 1.5, 0)), k.cap('metal', ring, CAN, L(rgb(150, 152, 150), 1.2, 1.2), true);
    for (const [a, b] of [[F0, N[0]], ...N.slice(0, -1).map((p, i) => [p, N[i + 1]]), [N[5], W[6]]] as [V2, V2][]) { const f = new Face(k, a, b); f.rect('metal', 0, f.len, CAN, Y1, 0, white), k.detail(() => f.box('metal', 0, f.len, Y1, Y1 + 0.05, -0.1, 0.04, BEAM)); }
    const face = (i: number) => new Face(k, N[i], N[i + 1]), R1 = rgb(150, 84, 42), B1 = rgb(46, 78, 128), sg = (i: number, id: string, u: number, h: number, c: [number, number, number], y = Y1 + 0.1) => face(i).letters(id as never, u, y, h, { col: c, d: -0.14, t: 0.12, day: 0.08, night: 1.25 });
    sg(0, 'seoulstn_wg_line', 2, 0.78, R1), sg(0, 'seoulstn_st_ko', 5.1, 0.78, B1), sg(1, 'seoulstn_wg_city', 2.5, 0.78, R1), face(0).letters('seoulstn_wg_sub', 3.5, CAN + 0.2, 0.3, { col: rgb(54, 96, 140), d: 0.01, t: 0.01, night: 0.8 });
    sg(2, 'seoulstn_wg_a1', 1.9, 0.56, rgb(40, 72, 122)), sg(2, 'seoulstn_wg_a2', 5.3, 0.56, rgb(150, 140, 126)), sg(3, 'seoulstn_wg_a3', 1.3, 0.6, rgb(138, 92, 48)), sg(3, 'seoulstn_wg_a4', 4.3, 0.56, rgb(140, 66, 46)), sg(4, 'seoulstn_wg_a5', 1.4, 0.56, rgb(50, 82, 88)), sg(4, 'seoulstn_st_cvs', 5.6, 0.6, rgb(112, 62, 140));
    k.detail(() => { for (let i = 0; i < 5; i++) { const f = face(i); for (const u of every(0.6, f.len - 0.6, Math.max(1, Math.round(f.len / 1.7)))) f.box('lamp', u - 0.1, u + 0.1, CAN - 0.03, CAN - 0.005, -1.3, -1.1, { col: rgb(255, 244, 220) }, true); } const f = new Face(k, W[1], W[2]); k.bar('metal', f.at(1.2, 7.4, 0.05), f.at(1.6, Y1, 2.3), 0.2, 0.2, BEAM); });
  }
  // the bill tied across the glass: a pale half with rings on a line, a warm half with the words
  {
    const f = new Face(k, [W[2][0] - 0.75, W[2][1] - 1.6], [W[4][0] - 0.95, W[4][1] - 0.4]), w = f.len, y = 7;
    f.box('face', 0, w, y + 1.9, y + 3.7, 0, 0.03, { col: rgb(198, 203, 204), aux: [0.05, 0.5, 0] }, true), f.box('face', 0, w, y, y + 1.9, 0, 0.03, { col: rgb(152, 104, 66), aux: [0.02, 0.5, 0] }, true);
    k.detail(() => {
      const ink = { col: rgb(120, 130, 142), aux: [0.05, 0.4, 0] as V3 }, pale = { col: rgb(206, 208, 204), aux: [0.05, 0.5, 0] as V3 }; f.rect('face', 2.6, w - 2.4, y + 2.78, y + 2.84, 0.04, ink);
      for (const u of [5, 6.8, 8.6]) for (const [r, d, l] of [[0.56, 0.05, ink], [0.47, 0.055, { col: rgb(206, 210, 210), aux: [0.05, 0.5, 0] as V3 }]] as const) f.plate('face', Array.from({ length: 16 }, (_, i) => [u + Math.cos(i * 0.3927) * r, y + 2.81 + Math.sin(i * 0.3927) * r] as V2), d, d, l);
      f.plate('face', [[0.3, y + 2.1], [2.2, y + 2.1], [2.2, y + 3.1], [1.5, y + 3.3], [0.3, y + 3.3]], 0.04, 0.04, { col: rgb(176, 186, 192), aux: [0.05, 0.4, 0] }), f.plate('face', [[1, y + 2.5], [2, y + 2.5], [1.8, y + 2.9], [1, y + 2.9]], 0.05, 0.05, ink);
      f.letters('seoulstn_wg_easy2', w / 2, y + 1.35, 0.3, { col: rgb(62, 52, 104), d: 0.035, t: 0.01, day: 0.05, night: 0.6 }), f.letters('seoulstn_wg_easy', w / 2, y + 0.4, 0.72, { col: rgb(214, 214, 208), d: 0.035, t: 0.01, day: 0.05, night: 0.6 }), f.rect('face', 0.4, 1.5, y + 0.66, y + 0.76, 0.04, pale), f.rect('face', w - 1.5, w - 0.4, y + 0.66, y + 0.76, 0.04, pale);
      for (const [u, v, p, q] of [[0, 3.7, -0.5, 4.6], [w, 3.7, w + 0.5, 4.5], [0, 0, -0.5, -0.9], [w, 0, w + 0.6, -0.9]]) k.bar('metal', f.at(u, y + v, 0.02), f.at(p, y + q, 0.02), 0.02, 0.02, BEAM);
    });
  }
  // the steps before the doors with their rails, the slope for wheels along the shop
  {
    const s = new Face(k, [3884.4, 388.4], [3882.6, 401.2]), w = s.len, st = L(rgb(150, 146, 138), 1.5, 0), n = 7;
    k.cap('stone', [[3891.5, 380.6], s.a, s.b, [3885.5, 401.4], W[3], W[2]], UP, L(rgb(132, 131, 127), 0.6, 0.6));
    { const f = new Face(k, [3891.5, 380.6], s.a); f.rect('conc', 0, f.len, -0.3, UP, 0, L(rgb(160, 158, 152), 1.5, 0)), rail(f, 0.2, f.len - 0.1, UP, -0.05, 1, L(STEEL), 1.6); }
    for (let i = 0; i < n; i++) s.box('stone', 0, w, -0.25, UP - ((i + 1) * UP) / (n + 1), i * 0.33 - 0.01, (i + 1) * 0.33, { col: shade(st.col, 0.95 + (i % 2) * 0.07), aux: st.aux });
    k.detail(() => { for (const u of [0.1, w * 0.52, w - 0.1]) for (const e of u > 1 && u < w - 1 ? [-0.3, 0.3] : [0]) { for (const t of [0.9, 0.55]) k.bar('metal', s.at(u + e, UP + t, -0.1), s.at(u + e, t, 2.45), 0.05, 0.05, L(STEEL)); for (const d of [-0.1, 1.15, 2.45]) k.bar('metal', s.at(u + e, UP - ((d + 0.1) / 2.55) * UP - 0.05, d), s.at(u + e, UP - ((d + 0.1) / 2.55) * UP + 0.9, d), 0.045, 0.045, L(STEEL)); } });
    const r = new Face(k, [3883.1, 401.4], [3884.2, 414.8]), c = L(rgb(168, 167, 161), 2.4, 0), q = (u: number, y: number, d: number) => r.at(u, y, d);
    k.quad('conc', q(0, -0.3, 0), q(r.len, -0.3, 0), q(r.len, 0.12, 0), q(0, UP, 0), c), k.quad('stone', q(0, UP, 0), q(r.len, 0.1, 0), q(r.len, 0.1, -2.2), q(0, UP, -2.4), L(rgb(128, 127, 123), 0.6, 0.6)), new Face(k, s.b, r.a).rect('conc', 0, Math.hypot(r.a[0] - s.b[0], r.a[1] - s.b[1]), -0.3, UP, 0, c);
    k.detail(() => { for (const t of [0.95, 0.6, 0.3]) k.bar('metal', q(0, UP + t, -0.06), q(r.len, 0.1 + t, -0.06), 0.04, 0.04, L(STEEL)); for (const u of every(0, r.len, 44)) { const y = UP + ((0.1 - UP) * u) / r.len; k.bar('metal', q(u, y, -0.06), q(u, y + 0.95, -0.06), u % 1.5 < 0.3 ? 0.05 : 0.016, 0.03, L(STEEL)); } });
  }
  void arc3, void bench, void planter;
}

/** The mart over the tracks: long walls of panels, its roof full of cars, a planted terrace and towers of stairs in the west. */
export function mart(k: Kit) {
  const H = 20.6, W: V2[] = [[4050.9, 182.5], [3912.5, 182.8], [3912.1, 204.8], [3878.4, 205], [3877.8, 165.8], [3873.3, 157], [3877.4, 150.8], [3877.6, 109.1], [3911.5, 109.1], [3913.8, 117], [3917.2, 125.8], [3949, 126.6], [3949.4, 130.4], [4051.9, 130.5]], R = rng(21), T = landFrom([3868, 150]), tile = L(rgb(150, 148, 142), 1.2, 0.6);
  for (const [i, f] of k.faces(W).entries()) {
    const w = f.len, west = f.n[0] < -0.7 && f.a[0] < 3880, gr = -2.2;
    if (w < 5) { f.rect('metal', 0, w, gr, H, 0, PANEL); continue; }
    if (west) {
      // towards 청파로: shops at the foot, panels with long windows over them
      front(k, f, 0, w, 0, 4.4, Math.max(1, Math.round(w / 8.5)), 0.6, tile, ['market', 'clothes', 'cafe', 'market', 'lobby'], i, { door: [1, 3], bare: w < 30 ? [0] : [] }), f.rect('stone', 0, w, gr, 0, 0, tile);
      f.rect('metal', 0, w, 4.4, 6, 0, PANEL);
      for (let j = 0; j < 3; j++) { const y = 6 + j * 4.4; f.glass(0.6, w - 0.6, y, y + 1.9, -0.25, { nu: Math.round(w / 1.6), nv: 1, col: rgb(50, 62, 68), line: 0.04, use: 2 }), f.reveal('metal', { u0: 0.6, u1: w - 0.6, y0: y, y1: y + 1.9 }, 0.25, PANEL), f.rect('metal', 0, 0.6, y, y + 1.9, 0, PANEL), f.rect('metal', w - 0.6, w, y, y + 1.9, 0, PANEL), f.rect('metal', 0, w, y + 1.9, j < 2 ? y + 4.4 : H, 0, PANEL); }
      if (w > 30) f.letters('seoulstn_st_mart', w / 2, 17.1, 2.1, { col: rgb(164, 46, 44), d: 0.1, t: 0.2, day: 0.12, night: 1.2 });
      kerb(k, f, 1, w - 1, i, { beds: [[2, 5], [9, 12.5]], d: 0.5, post: 3, gap: 2.6 });
    } else {
      f.rect('conc', 0, w, gr, 5.2, 0, L(rgb(142, 142, 136), 3, 1.3)), f.rect('metal', 0, w, 5.2, H, 0, PANEL);
      for (let j = 0; j < 3; j++) for (const u of every(0, w, Math.max(1, Math.round(w / 9)), true)) { if (w < 9) continue; f.glass(u - 2.6, u + 2.6, 7 + j * 4.3, 8.6 + j * 4.3, 0.02, { nu: 4, nv: 1, col: rgb(50, 60, 66), line: 0.05, use: 0 }); }
      fins('metal', f, every(0, w, Math.max(1, Math.round(w / 9))), 0.3, 5.2, H, 0, 0.3, L(rgb(132, 138, 142)));
      k.detail(() => { for (const u of every(4, w - 4, Math.max(1, Math.round(w / 24)), true)) grille(k, f, u - 1.4, u + 1.4, 2.4, 4, 0), pipe(k, f, u + 3.4, gr, H - 0.2); });
    }
  }
  k.roof('metal', W, H, 1.1, 0.3, PANEL, L(rgb(122, 121, 114), 5, 2.5));
  const Y = H - 1.1, sq = (x0: number, x1: number, z0: number, z1: number): V2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  k.cap('stone', sq(3915, 3947, 129, 161), Y + 0.04, L(rgb(132, 98, 72), 0.9, 0.3)), k.cap('conc', sq(3881, 3911, 184, 202), Y + 0.04, L(rgb(108, 92, 66)));
  k.block('conc', sq(3952, 4008, 147, 155.5), Y, Y + 3.4, L(rgb(160, 160, 154), 1.5, 1.5)), k.block('metal', sq(3955, 3978, 131.5, 139), Y, Y + 3.8, L(rgb(178, 180, 178), 1.5, 1.2)), k.block('conc', sq(4016.5, 4030, 124.4, 137), -2, Y + 5.4, L(rgb(160, 160, 154), 1.5, 1.5)), k.block('conc', sq(3890, 3901, 168, 179), Y, Y + 6, L(rgb(168, 167, 160), 1.5, 1.5)), k.block('conc', sq(3886, 3900, 126, 139), Y, Y + 4.6, L(rgb(168, 167, 160), 1.5, 1.5));
  roofPlant(k, 3970, 172, Y, 8, 4, 2.6, 0, 5), roofTop(k, W, H, Y, 9, { gear: 6 });
  k.detail(() => {
    const C = [rgb(176, 178, 180), rgb(40, 42, 46), rgb(120, 124, 130), rgb(60, 74, 100), rgb(96, 44, 42)];
    for (const z of [142, 161, 176]) for (let x = 3952; x < 4046; x += 2.7) { if (R() < 0.55 || (z < 150 && x > 4012 && x < 4032)) continue; const q = L(C[Math.floor(R() * 5)]); k.block('metal', sq(x, x + 1.8, z - 2.2, z + 2.2), Y + 0.25, Y + 0.85, q), k.block('metal', sq(x + 0.1, x + 1.7, z - 1.2, z + 1.3), Y + 0.85, Y + 1.45, L(rgb(36, 40, 44))); }
    for (let i = 0; i < 12; i++) k.shrub(3883 + (i % 6) * 5, Y, 187 + Math.floor(i / 6) * 11, 0.8, 50 + i);
    const f = new Face(k, [3947, 161], [3947, 129]); for (let i = 0; i < 4; i++) planter(k, f, 2 + i * 8, 7 + i * 8, 0.3, 1.4, Y, 0.5, L(rgb(140, 138, 132), 1, 0), 70 + i * 8), bench(k, f, 3 + i * 8, 5.4 + i * 8, -0.5, Y);
  });
  for (const z of [118, 138, 190]) tree(k, 3871, T(3871, z), z, 6.2, z);
  void DARK;
}

/** The railway's office beside the western way in: storeys of cast concrete, a deep frame round every window, a lower front before it. */
export function railOffice(k: Kit) {
  const P: V2[] = [[3901.8, 252.4], [3901.8, 332.2], [3871.3, 332.2], [3871.3, 252.4]], H = 27.2, Y0 = 4.4, n = 7, fh = (H - 1.9 - Y0) / n, c = L(rgb(168, 160, 144), 1.8, 0), dark = rgb(44, 52, 56), R = rng(8);
  for (const f of k.faces(P)) {
    const w = f.len, long = w > 50, m = Math.round(w / 1.95), b = w / m, west = f.n[0] < -0.5;
    for (let j = 0; j < n; j++) {
      const y = Y0 + j * fh, s = y + 1.35, t = y + fh - 0.12;
      f.rect('conc', 0, w, y, s, 0.55, c), k.quad('conc', f.at(0, s, 0.55), f.at(w, s, 0.55), f.at(w, s, -0.2), f.at(0, s, -0.2), c, [[0, 0], [w, 0], [w, 0.7], [0, 0.7]]), k.quad('conc', f.at(0, y, -0.2), f.at(w, y, -0.2), f.at(w, y, 0.55), f.at(0, y, 0.55), c, [[0, 0], [w, 0], [w, 0.7], [0, 0.7]]);
      f.rect('conc', 0, w, t, y + fh, 0, c);
      for (let i = 0; i < m; i += 8) { const e = Math.min(m, i + 8); f.glass(i * b, e * b, s, t, -0.2, { nu: e - i, nv: 1, col: shade(dark, 0.85 + R() * 0.3), line: 0.06, use: 0 }); }
      fins('conc', f, every(0, w, m), 0.34, s, t, -0.2, 0.42, c);
      k.detail(() => { for (let i = 0; i < 3; i++) { const u = (Math.floor(R() * (m - 1)) + 0.5) * b; f.box('metal', u - 0.4, u + 0.4, s + 0.02, s + 0.55, -0.15, 0.3, L(rgb(190, 188, 180)), true); } });
    }
    f.box('conc', -0.5, w + 0.5, H - 1.9, H, -0.3, 0.75, c), f.box('conc', 0, w, Y0 - 0.4, Y0, -0.2, 0.6, c);
    if (west) front(k, f, 0, w, 0, Y0 - 0.4, 14, 0.5, L(rgb(140, 136, 126), 1.2, 0.9), ['lobby', 'office', 'bank', 'office', 'office'], 3, { door: [6, 7] }), f.box('conc', -1, w + 1, Y0 - 0.55, Y0 - 0.25, 0.4, 3.6, c, true), kerb(k, f, 2, w - 2, 9, { beds: [[3, 12], [20, 30], [50, 60]], d: 1 });
    else backs(f, 0, w, 0, Y0 - 0.4, Math.round(w / 6), 0.6, L(rgb(140, 136, 126), 1.2, 0.9));
    f.rect('conc', 0, w, -1.6, 0, 0.05, L(rgb(132, 130, 122), 1.5, 0));
    if (west) f.letters('seoulstn_st_rail', w * 0.72, H - 1.65, 1.5, { col: rgb(44, 62, 140), d: 0.77, t: 0.25, day: 0.1, night: 1.2 });
    if (!long && f.n[1] < 0) f.letters('seoulstn_st_rail', w / 2, H - 1.5, 1.2, { col: rgb(44, 62, 140), d: 0.77, t: 0.25, day: 0.1, night: 1.2 });
  }
  k.roof('conc', P, H, 1.2, 0.35, c, L(rgb(88, 116, 92), 0, 0));
  k.block('conc', [[3880, 262], [3893, 262], [3893, 322], [3880, 322]], H - 1.2, H + 2.6, c, false, L(rgb(136, 136, 130), 1, 1)), roofTop(k, P, H, H - 1.2, 4, { gear: 5 });
  // the northern low part with its strip windows
  { const q: V2[] = [[3901.5, 241], [3901.5, 252.4], [3871.9, 252.4], [3871.9, 241]]; for (const f of k.faces(q)) { f.rect('conc', 0, f.len, -1.6, 7.4, 0, c); if (f.n[1] > 0.5) continue; for (const y of [1, 4.4]) f.glass(1, f.len - 1, y, y + 1.7, 0.02, { nu: Math.round(f.len / 1.6), nv: 1, col: dark, line: 0.05 }); k.detail(() => coping(k, f, 7.4)); } k.cap('conc', q, 7.4, L(rgb(126, 126, 120), 1, 1)); }
  // the mast, red and white, and the dishes
  const x = 3886, z = 268, y0 = H + 2.6;
  for (let i = 0; i < 7; i++) { const s = (t: number) => 1.1 - t * 0.12, l = L(i % 2 ? rgb(186, 186, 180) : rgb(150, 50, 46)), a = y0 + i * 2.3, b = a + 2.3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.bar('metal', [x + u * s(i), a, z + v * s(i)], [x + u * s(i + 1), b, z + v * s(i + 1)], 0.12, 0.12, l); k.detail(() => { for (const [u, v, p, q] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) k.bar('metal', [x + u * s(i), a, z + v * s(i)], [x + p * s(i + 1), b, z + q * s(i + 1)], 0.06, 0.06, l), k.bar('metal', [x + u * s(i), a, z + v * s(i)], [x + p * s(i), a, z + q * s(i)], 0.07, 0.07, l); }); }
  k.bar('metal', [x, y0 + 16, z], [x, y0 + 21, z], 0.08, 0.08, L(rgb(186, 186, 180)));
  k.detail(() => { for (let i = 0; i < 4; i++) { const p: V2 = [x + Math.cos(i * 1.6) * 1.1, z + Math.sin(i * 1.6) * 1.1]; k.box('metal', p[0], y0 + 9 + i, p[1], 0.35, 0.9, 0.2, i, L(rgb(200, 200, 194)), true); } rail(new Face(k, [3871.3, 252.4], [3871.3, 332.2]), 1, 78, H - 1.2, -1, 1.2, L(STEEL), 3); });
  void clear, void FR;
}
