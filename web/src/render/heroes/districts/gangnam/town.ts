// The headquarters south-west of 강남역 (docs/districts/gangnam.md 1): three towers of blue glass, each two boxes pushed out of one
// another like a joint of wood, lines across on one and fins upright on the other. 심송전자 (the tallest, by 강남대로, with a low
// house of glass and a garden on its roof to the north), 심송생명 (by 서초대로, a cube of pale glass at its foot), 심송물산 (behind).
import { inset, rgb, shade, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { apron, band, bed, bench, crown, frame, L, lobby, pad, paving, rect, roofRow, side, skin, STEEL, strip, topGear, tree, volume, type Wall } from './parts';

const AX: V2 = [0.3545, 0.935];
const C = frame([8906.05, 6665.65], AX), A = frame([8825.9, 6672.1], AX), B = frame([8855.8, 6778.4], AX);
const SEA = rgb(70, 90, 108), DEEP = rgb(60, 78, 94), PALE = rgb(128, 142, 150), FIN = rgb(146, 156, 162), CUBE = rgb(112, 134, 132);
const HL: Wall = { kind: 'h', glass: SEA, metal: PALE }, VL: Wall = { kind: 'v', glass: DEEP, metal: FIN }, PAVE = rgb(134, 132, 126);

/** 심송전자: a foot the whole plot wide with fins, over it the east box with lines pulled out to the north and east, the west box with fins, lower. */
export function elecTower(k: Kit) {
  const low = rect(C, 43, 121, 0, 47.3), Y = 86, H = 203, u1 = rect(C, 38, 118, 15, 50.3), u2 = rect(C, 43, 121, 0, 13.6), G = 9.6;
  for (const f of k.faces(low)) {
    const w = side(C, f); lobby(k, f, { seed: 11 + Math.round(f.len), door: w === 'w' || w === 'e', name: w === 'w' ? 'gn_elec' : 'gn_simsong', sub: w === 'w' ? 'gn_simsong' : undefined, board: w === 'w' });
    skin(f, 0, f.len, G, Y, VL); apron(k, f, 6, PAVE, 0.6);
    if (w === 'w') strip(k, f, 3, f.len * 0.3, 4.4, 5.8, 21, { trees: 3, th: 7 }), strip(k, f, f.len * 0.7, f.len - 3, 4.4, 5.8, 22, { trees: 3, th: 7.5 });
    if (w === 'e') strip(k, f, 4, f.len * 0.32, 4.6, 5.8, 23, { trees: 3, th: 8 }), strip(k, f, f.len * 0.68, f.len - 4, 4.6, 5.8, 24, { trees: 3, th: 8 });
    if (w === 's') k.detail(() => { f.letters('gn_park', f.len * 0.3, 4.9, 0.4, { col: rgb(224, 222, 214), d: 0.14, t: 0.04, night: 1.2 }); });
  }
  k.cap('conc', low, Y, L(rgb(108, 110, 108)));
  band(k, rect(C, 43.6, 117.4, 15.6, 46.7), Y, Y + 4);
  volume(k, u1, Y + 4, H - 6, HL, { under: true });
  crown(k, u1, H - 6, 6, rgb(150, 158, 164), HL);
  volume(k, u2, Y, 177, VL, { skip: (f) => side(C, f) === 'e' });
  k.block('metal', rect(C, 47, 117, 13.6, 15), Y, 175, L(rgb(40, 44, 48), 1.5, 4.4));
  for (const f of k.faces(u2)) f.box('metal', -0.05, f.len + 0.05, 177, 177.5, -0.8, 0.2, L(rgb(150, 158, 164), 3, 0), true);
  // roofs: lift houses and coolers behind the crown, the ring of a landing deck
  const r1 = inset(u1, 6); topGear(k, r1, H - 6, 31, { h: 4.6, mast: 7 }); pad(k, C(100, 33), 7, H - 1.2, 0.36); roofRow(k, k.faces(u2)[3], 6, 60, 177, -3, 33, { units: 14 });
  k.detail(() => { for (const f of k.faces(u1)) for (const u of [0.4, f.len - 0.4]) k.quad('lamp', f.at(u - 0.2, H - 0.3, 0.3), f.at(u + 0.2, H - 0.3, 0.3), f.at(u + 0.2, H + 0.1, 0.3), f.at(u - 0.2, H + 0.1, 0.3), L(rgb(220, 70, 56))); });
}

/** Its low house to the north: eight storeys of glass behind white blades, a garden on the roof, the showroom at its foot; the striped square before it. */
export function elecPodium(k: Kit) {
  const R = rect(C, 0, 35, 0, 44.7), H = 35, G = 8.2, link = rect(C, 35, 43, 5, 41);
  for (const f of k.faces(R)) {
    const w = side(C, f), l = f.len;
    if (w === 's') { f.rect('metal', 0, l, 0, H, 0, L(rgb(100, 108, 114), 1.5, 4.4)); continue; }
    // blades across, three to a storey, before dark glass
    f.glass(0, l, G, H, -0.5, { nu: Math.round(l / 1.5), nv: 6, col: rgb(62, 82, 98), line: 0.03 });
    for (let y = G + 0.5; y < H - 0.3; y += 1.48) f.box('metal', 0, l, y, y + 0.1, -0.5, 0.12, L(rgb(134, 146, 154), 3, 0));
    k.detail(() => { for (let u = 0; u <= l + 0.01; u += l / Math.round(l / 6)) f.box('metal', u - 0.08, u + 0.08, G, H, -0.5, 0.16, L(rgb(140, 148, 152))); });
    f.box('metal', 0, l, G - 1, G, -0.9, 0.2, L(rgb(120, 128, 134), 1.5, 0), true);
    if (w === 'n') lobby(k, f, { seed: 41, door: true, top: G, name: 'gn_dlight', lifts: 0, gates: 0, screen: undefined });
    else {
      // shops under the blades
      const n = Math.round(l / 7), names = ['gn_cafe', 'gn_bank', 'gn_gg24', 'gn_b1'] as const;
      for (let i = 0; i < n; i++) { const a = (i * l) / n + 0.5, b = ((i + 1) * l) / n - 0.5; fitOut(k, f, a, b, 0.1, G - 1, -0.6, [(['cafe', 'bank', 'market', 'books', 'bakery'] as const)[(i + (w === 'e' ? 2 : 0)) % 5]], 50 + i + Math.round(l)); f.box('stone', a - 1, a, 0, G - 1, -0.8, 0, L(rgb(150, 148, 142), 1.2, 0.6)); k.detail(() => f.letters(names[(i + (w === 'e' ? 1 : 0)) % 4], (a + b) / 2, G - 0.78, 0.44, { col: rgb(226, 226, 222), d: 0.22, t: 0.06, night: 1.5, fit: Math.min(b - a - 1, 5) })); }
      f.box('stone', l - 0.5, l, 0, G - 1, -0.8, 0, L(rgb(150, 148, 142), 1.2, 0.6)); k.detail(() => f.wash(0.5, l - 0.5, G - 1.05, G - 4, -0.58, rgb(76, 70, 58)));
    }
    apron(k, f, 5, PAVE, 0.6);
  }
  // the garden on the roof: a rail of glass, lawn in beds, trees, a house over the stairs, a long skylight
  k.cap('conc', R, H, L(rgb(120, 118, 112))); const g = rect(C, 3, 32, 3, 41.7); k.cap('conc', rect(C, 5, 31, 11, 40), H + 0.04, L(rgb(84, 104, 70)));
  for (const f of k.faces(R)) f.box('metal', 0, f.len, H, H + 0.35, -0.4, 0.1, L(rgb(150, 156, 160), 3, 0), true), k.detail(() => f.rect('glass', 0.2, f.len - 0.2, H + 0.35, H + 1.3, -0.2, { col: rgb(120, 146, 150), aux: [0.02, 0.02, -1] }));
  bed(k, rect(C, 6, 20, 14, 38), { seed: 61, h: 0.35, dense: 1.2, col: rgb(120, 116, 108) }); bed(k, rect(C, 22, 30, 8, 38), { seed: 62, h: 0.35, dense: 1, col: rgb(120, 116, 108) });
  for (const [s, t, h] of [[8, 16, 5], [9, 30, 5.6], [17, 22, 4.8], [18, 35, 5.4], [25, 12, 5], [26, 28, 5.8], [28, 36, 4.6]]) { const p = C(s, t); tree(k, p[0], p[1], h, 63 + s, { y: H + 0.3 }); }
  { const p = C(12, 7); k.box('metal', p[0], H, p[1], 2.5, 3.2, 4, -Math.atan2(AX[1], AX[0]), L(rgb(150, 156, 160), 1.5, 1.5)); const q = C(28, 5); k.box('glass', q[0], H, q[1], 1.6, 0.9, 5, -Math.atan2(AX[1], AX[0]), { col: rgb(110, 140, 150), aux: [0.03, 0.03, -1] }); }
  k.detail(() => { bench(k, C(21, 16), C(21, 19), { wood: true }), bench(k, C(21, 26), C(21, 29), { wood: true }); void g; });
  // the link to the tower
  for (const f of k.faces(link)) if (side(C, f) === 'e' || side(C, f) === 'w') skin(f, 0, f.len, 0.1, 26, { kind: 'p', glass: rgb(56, 72, 84), metal: PALE });
  k.cap('conc', link, 26, L(rgb(112, 112, 108)));
  // the square to the north: stripes of pale and dark stone in chevrons, tall lanterns of mesh, trees, benches
  const sq = rect(C, -36, -0.4, 2, 44), lines: [V2, V2][] = [];
  for (let i = 0; i < 12; i++) { const s = -34 + i * 3; lines.push([C(s, 2), C(s + 5, 23)], [C(s + 5, 23), C(s, 44)]); }
  paving(k, sq, rgb(150, 148, 142), 0.6, { lines, col: rgb(84, 84, 86), w: 1.1 });
  for (const [s, t] of LANTERNS) { const p = C(s, t); k.box('metal', p[0], 0, p[1], 0.45, 6.5, 0.45, -Math.atan2(AX[1], AX[0]), L(rgb(168, 170, 168), 0.12, 0.12)); k.detail(() => { k.box('stone', p[0], 0, p[1], 0.55, 0.45, 0.55, -Math.atan2(AX[1], AX[0]), L(rgb(110, 108, 104), 1.2, 0)); k.box('lamp', p[0], 0.6, p[1], 0.3, 5.6, 0.3, -Math.atan2(AX[1], AX[0]), L(shade(rgb(255, 232, 196), 0.5))); }); }
  for (const [s, t, h] of [[-8, 6, 8], [-16, 5, 8.6], [-24, 6, 7.6], [-6, 40, 8.2], [-14, 41, 7.8]]) { const p = C(s, t); tree(k, p[0], p[1], h, 70 - s); }
  k.detail(() => { bench(k, C(-10, 16), C(-10, 19)), bench(k, C(-18, 27), C(-18, 30)), bench(k, C(-26, 14), C(-26, 17)); });
}
/** The lanterns of the square, in the site's axes (places.ts keeps walkers off them). */
export const LANTERNS: V2[] = [[-31, 8], [-31, 16], [-31, 24], [-31, 32], [-31, 40], [-22, 12], [-22, 36], [-13, 22], [-13, 32]];

/** 심송생명: a tall slab with lines, its upper part pushed out north over a cube of pale glass; a lower slab of fins against its east side. */
export function lifeTower(k: Kit) {
  const W = rect(A, 13, 58.9, 0, 25.5), U = rect(A, 8, 58.9, -2, 25.5), E = rect(A, 13, 62.9, 25.5, 34.4), Y = 62, H = 150, HE = 136, G = 9.6;
  const cube: V2[] = [A(0, 0), A(0, 25.5), A(4.3, 25.5), A(4.3, 34.4), A(13, 34.4), A(13, 0)], HC = 35;
  const foot: V2[] = [A(13, 0), A(13, 34.4), A(62.9, 34.4), A(62.9, 25.5), A(58.9, 25.5), A(58.9, 0)];
  for (const f of k.faces(foot)) { const w = side(A, f); if (w === 'n') continue; lobby(k, f, { seed: 81 + Math.round(f.len), door: w === 'w' || (w === 'e' && f.len > 20), name: w === 'w' ? 'gn_life' : 'gn_simsong', board: w === 'w' }); apron(k, f, 5, PAVE, 0.6); if (w === 'w') strip(k, f, 2, f.len * 0.28, 3.8, 5, 83, { trees: 2, th: 7 }), strip(k, f, f.len * 0.72, f.len - 2, 3.8, 5, 84, { trees: 2, th: 7 }); }
  volume(k, W, G, Y, HL, { skip: (f) => side(A, f) === 'e' });
  band(k, rect(A, 13.5, 58.4, 0.5, 25), Y, Y + 4);
  volume(k, U, Y + 4, H - 5, VL, { under: true }); crown(k, U, H - 5, 5, rgb(150, 158, 164), VL);
  volume(k, E, G, HE, HL, { skip: (f) => side(A, f) === 'w' && false });
  for (const f of k.faces(E)) f.box('metal', -0.05, f.len + 0.05, HE, HE + 1.2, -0.6, 0.2, L(rgb(150, 158, 164), 3, 0), true);
  topGear(k, inset(U, 5), H - 5, 85, { h: 4, mast: 6 }); pad(k, A(20, 12), 6.5, H - 0.8, 0.36); roofRow(k, k.faces(E)[1], 4, 44, HE, -3, 86, { units: 12 });
  // the cube: pale glass in lines, a green roof, a café at its foot
  for (const f of k.faces(cube)) {
    const w = side(A, f), l = f.len; if (w === 's') continue;
    skin(f, 0, l, 5.2, HC, { kind: 'h', glass: CUBE, metal: rgb(156, 168, 166), fl: 4.25 });
    if (l > 8) { fitOut(k, f, 0.6, l - 0.6, 0.1, 4.4, -0.5, w === 'n' ? ['cafe', 'lobby'] : ['bank'], 91 + Math.round(l)); f.box('stone', 0, 0.6, 0, 4.4, -0.7, 0, L(rgb(150, 148, 142), 1.2, 0.6)), f.box('stone', l - 0.6, l, 0, 4.4, -0.7, 0, L(rgb(150, 148, 142), 1.2, 0.6)); k.detail(() => { f.letters(w === 'n' ? 'gn_cafe' : 'gn_bank', l / 2, 4.55, 0.42, { col: rgb(228, 228, 224), d: 0.2, t: 0.06, night: 1.5 }); f.wash(0.6, l - 0.6, 4.35, 1.2, -0.48, rgb(76, 70, 58)); }); }
    else f.rect('stone', 0, l, 0, 4.4, 0, L(rgb(150, 148, 142), 1.2, 0.6));
    f.box('metal', 0, l, 4.4, 5.2, -0.7, 0.15, L(rgb(120, 128, 134), 1.5, 0), true); apron(k, f, 4.5, PAVE, 0.6);
  }
  k.cap('conc', cube, HC, L(rgb(96, 112, 84))); k.detail(() => { for (let i = 0; i < 14; i++) { const p = A(1.5 + (i % 2) * 8 + (i * 0.37) % 2, 2 + i * 1.6); k.shrub(p[0], HC, p[1], 0.8, 92 + i); } });
  void STEEL;
}

/** 심송물산: two slabs side by side, the north one's upper part pushed out east and north. */
export function tradeTower(k: Kit) {
  const N = rect(B, 0, 16.8, 0, 51.7), U = rect(B, -2.5, 16.8, 4, 54.7), Sl: V2[] = [B(16.8, 0), B(16.8, 48), B(33.5, 48), B(33.5, 19.8), B(36.8, 19.8), B(36.8, 0)], Y = 70, H = 150, HS = 141, G = 9.6;
  const foot: V2[] = [B(0, 0), B(0, 51.7), B(16.8, 51.7), B(16.8, 48), B(33.5, 48), B(33.5, 19.8), B(36.8, 19.8), B(36.8, 0)];
  for (const f of k.faces(foot)) { const w = side(B, f); lobby(k, f, { seed: 101 + Math.round(f.len), door: w === 'n', name: 'gn_trade', board: true }); apron(k, f, 5, PAVE, 0.6); if (w === 'n') strip(k, f, 2, f.len * 0.3, 3.8, 5, 103, { trees: 3, th: 7 }), strip(k, f, f.len * 0.7, f.len - 2, 3.8, 5, 104, { trees: 3, th: 7.4 }); }
  volume(k, N, G, Y, HL, { skip: (f) => side(B, f) === 's' });
  band(k, rect(B, 0.5, 16.3, 0.5, 51.2), Y, Y + 4);
  volume(k, U, Y + 4, H - 5, VL, { under: true }); crown(k, U, H - 5, 5, rgb(150, 158, 164), VL);
  volume(k, Sl, G, HS, HL, { each: (f) => (side(B, f) === 's' ? VL : HL) });
  for (const f of k.faces(Sl)) f.box('metal', -0.05, f.len + 0.05, HS, HS + 1.2, -0.6, 0.2, L(rgb(150, 158, 164), 3, 0), true);
  topGear(k, inset(U, 4), H - 5, 105, { h: 4, mast: 6 }); pad(k, B(7, 40), 5.5, H - 0.8, 0.36); roofRow(k, k.faces(Sl)[2], 4, 40, HS, -3, 106, { units: 12 });
}
