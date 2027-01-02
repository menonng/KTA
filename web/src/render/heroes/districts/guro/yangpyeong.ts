// 양평동's work towers: BETAPLEX (two white slabs full of upright windows on a deck that hangs over its own forecourt, one of them
// with a tall black pane for a face), 퀸하이테크시티 3 (a blue box on five storeys of sandstone frames), INNOPLUS (blue glass in
// silver lines, its name on a board over a terrace), and the e-BIG center (sea-green glass between white shafts, pines at its corner).
import { Face, inset, rgb, rng, shade, type Kit, type RGB, type V2 } from '../../kit';
import { punch } from '../yeouido/blocks';
import { apron, awning, bed, bench, bollards, camera, coping, DARK, down, drain, hall, hut, L, meters, pad, paving, post, racks, rail, roofRow, service, shops, skin, slat, STEEL, strip, topGear, tree } from './parts';

/** Points by metres along a front (a) and away from it (b), from its corner o. */
const frame = (o: V2, t: V2, n: V2) => (a: number, b: number): V2 => [o[0] + t[0] * a + n[0] * b, o[1] + t[1] * a + n[1] * b];
const box4 = (q: (a: number, b: number) => V2, a0: number, a1: number, b0: number, b1: number): V2[] => [q(a0, b0), q(a1, b0), q(a1, b1), q(a0, b1)];

const SNOW = rgb(192, 196, 200), SMOKE = rgb(46, 52, 60);
export function betaplex(k: Kit) {
  // a: from the south-east corner north along the street, b: in from it
  const q = frame([-3202.2, 3646.3], [0.19, -0.982], [-0.982, -0.19]), W = 31, D = 45.6, Y0 = 7, h = 4.2, Y = Y0 + h * 3, HS = Y0 + h * 10, HN = HS + 4.6, l = L(SNOW, 3, 1.05);
  const S = box4(q, 0, 13, 0, D), N = box4(q, 17, W, 0, D), all = box4(q, 0, W, 0, D), core = box4(q, 13, 17, 7, D - 5);
  const win = { w: 2.2, h, pier: 0.95, band: 1, deep: 0.45, mat: 'metal' as const, col: SNOW, joint: [2.2, 1.05] as V2, glass: SMOKE, nu: 1, nv: 2, use: 0, line: 0.035 };
  const sides = (r: V2[]) => k.faces(r).map((f) => ({ f, east: f.n[0] > 0.8, north: f.n[1] < -0.8, south: f.n[1] > 0.8 }));
  for (const { f, east, north } of sides(all)) {
    const e = f.len; f.box('metal', 0, e, Y0 - 0.9, Y0 + 0.2, -0.5, 0.02, l); punch(f, 0, e, Y0 + 0.2, Y, { ...win, h: (Y - Y0 - 0.2) / 3 });
    if (east) { f.letters('gu_beta', e - 6.4, Y0 - 0.72, 1.15, { col: rgb(54, 76, 118), d: 0.06, t: 0.16, day: 0.12, night: 1.7 }); }
    if (north) {
      // the black pane cut askew out of the white, over two storeys at the street end and five at the other
      const a = e * 0.14, b = e * 0.78, P = [f.at(a, Y0 + 0.6, 0.06), f.at(b, Y0 + 0.6, 0.06), f.at(b - 3, Y + h * 2.4, 0.06), f.at(a + 9, Y - 1, 0.06)] as const; void P;
      for (let j = 0; j < 3; j++) { const y = Y0 + 0.5 + j * 4, x0 = a + j * 1.6, x1 = b; f.glass(x0, x1, y, y + 4, 0.08, { nu: Math.round((x1 - x0) / 1.5), nv: 2, col: SMOKE, line: 0.035 }); } f.glass(a + 8, b - 1.4, Y0 + 12.5, Y + h * 1.4, 0.08, { nu: 16, nv: 3, col: SMOKE, line: 0.035 });
      k.detail(() => { for (let u = a + 1.5; u < b; u += 1.5) f.box('metal', u - 0.03, u + 0.03, Y0 + 0.5, Y0 + 12.5, 0.08, 0.16, L(rgb(72, 78, 86))); });
    }
  }
  for (const { f, east, north, south } of sides(S)) { if (north) punch(f, 0, f.len, Y, HS, { ...win, h: h }); else punch(f, 0, f.len, Y, HS, win); f.box('metal', 0, f.len, HS - 0.2, HS + 1, -0.4, 0.03, l, true); void east, void south; }
  for (const { f, east, south } of sides(N)) {
    const e = f.len;
    if (east) {
      // a wide white frame, a dark storey, and the tall black pane set back in the frame
      f.box('metal', 0, 1.1, Y, HN + 1, -0.6, 0.02, l), f.box('metal', e - 2.6, e, Y, HN + 1, -0.6, 0.02, l), f.box('metal', 1.1, e - 2.6, HN - 1.4, HN + 1, -0.6, 0.02, l), f.box('metal', 1.1, e - 2.6, Y + 3, Y + 4.4, -0.6, 0.02, l);
      skin(f, 1.1, e - 2.6, Y + 0.1, Y + 3, { n: 1, glass: SMOKE, w: 1.25, band: 0, rows: 2, seed: 3, d: -0.4, postCol: rgb(76, 82, 92) }); skin(f, 1.1, e - 2.6, Y + 4.4, HN - 1.4, { n: 7, glass: shade(SMOKE, 0.8), w: 1.25, band: 0.08, out: 0.05, col: rgb(64, 70, 80), rows: 2, seed: 4, d: -0.45, open: 0.04, vent: 0, postCol: rgb(70, 76, 86) });
      for (const [u, s] of [[1.1, 1], [e - 2.6, -1]] as const) { const w = s > 0 ? new Face(k, f.xz(u, 0), f.xz(u, -0.5)) : new Face(k, f.xz(u, -0.5), f.xz(u, 0)); w.rect('metal', 0, 0.5, Y, HN, 0, l); }
    } else { punch(f, 0, e, Y, HN - 1.2, { ...win, h: h }); f.box('metal', 0, e, HN - 1.2, HN + 1, -0.4, 0.03, l, true); } void south;
  }
  // the slot between the slabs: a sunk wall with open landings on every floor
  for (const f of k.faces(core)) { if (Math.abs(f.n[0]) < 0.8) continue; f.glass(0, f.len, Y, HS - 1, 0, { nu: 2, nv: 14, col: SMOKE }); for (let y = Y; y < HS - 1; y += h) { const d = f.n[0] > 0 ? 3.4 : 2.4; f.box('conc', 0, f.len, y - 0.2, y + 0.1, 0, d, L(rgb(168, 170, 172), 2, 0), true), f.box('metal', 0, f.len, y + 0.1, y + 1.15, d - 0.08, d, L(SNOW, 0.14, 0)); } }
  k.cap('conc', S, HS, L(rgb(120, 122, 122))), k.cap('conc', N, HN - 1, L(rgb(120, 112, 100))), k.cap('conc', core, HS - 1, L(rgb(116, 116, 114))), k.cap('conc', all, Y, L(rgb(116, 116, 114)), false, [box4(q, 0, 13, 0, D), box4(q, 17, W, 0, D)]);
  const sf = k.faces(S).find((f) => f.n[1] > 0.8)!, nf = k.faces(N).find((f) => f.n[1] < -0.8)!; hut(k, sf, 23, -6.5, 8, 3.6, HS, 4, L(rgb(176, 178, 180), 2, 1)), roofRow(k, sf, 32, 44, HS, -3, 21, { units: 7 }); topGear(k, box4(q, 18, 30, 20, 42), HN - 1, 22, { h: 3.4 }); void nf;
  // louvres as a roof over the south slab's plant
  k.detail(() => { for (let b = 2; b < 12; b += 0.9) { const a0 = q(1, b), a1 = q(12, b); k.bar('metal', [a0[0], HS + 2.6, a0[1]], [a1[0], HS + 2.6, a1[1]], 0.3, 0.06, L(STEEL)); } });
  // below the deck: three fat piers at the street, a ceiling of slats, the glass hall far back, shops beside it, the ramp down on the north
  const e0 = k.faces(all).find((f) => f.n[0] > 0.8)!, in1 = e0.part(0, W, -5.4), SOF = L(rgb(104, 100, 94), 0.16, 0);
  k.quad('metal', e0.at(W, Y0 - 0.9, 0), e0.at(0, Y0 - 0.9, 0), e0.at(0, Y0 - 0.9, -5.4), e0.at(W, Y0 - 0.9, -5.4), SOF);
  for (const u of [1.3, 11.6, 21.4, W - 1.3]) e0.box('stone', u - 1.1, u + 1.1, -0.5, Y0 - 0.9, -2.2, -0.2, L(rgb(150, 148, 144), 1.1, 0.75), true);
  hall(in1, 9.5, 21, 0.05, 5.4, { deep: 9, doors: [14, 16.8], lifts: 4, gates: 0, desk: 19, lights: 'lines', floor: rgb(140, 138, 134), wall: rgb(92, 92, 94), ceil: rgb(70, 72, 74), col: rgb(60, 64, 70), seed: 23, people: 0 }); in1.letters('gu_beta', 15.2, 5.5, 0.42, { col: rgb(206, 210, 214), d: 0.1, t: 0.05, day: 0.2, night: 1.6 });
  shops(k, in1, 0.2, 9.3, Y0 - 0.9, 2, ['cafe', 'bakery'], ['gu_cafe', null], 24, { look: L(rgb(112, 112, 114), 1.1, 0.75), board: [rgb(58, 60, 64)], pier: 0.5 }), shops(k, in1, 21.2, W - 0.2, Y0 - 0.9, 2, ['office', 'beauty'], ['gu_realty', 'gu_hair'], 26, { look: L(rgb(112, 112, 114), 1.1, 0.75), board: [rgb(58, 60, 64), rgb(126, 108, 88)], pier: 0.5 });
  in1.box('metal', 9.3, 21.2, 5.4, Y0 - 0.9, -0.2, 0.05, L(rgb(74, 76, 80), 2, 0));
  k.detail(() => { for (let u = 2.5; u < W; u += 2.6) for (const d of [-1.6, -3.9]) k.quad('lamp', e0.at(u + 0.12, Y0 - 0.92, d), e0.at(u - 0.12, Y0 - 0.92, d), e0.at(u - 0.12, Y0 - 0.92, d + 0.24), e0.at(u + 0.12, Y0 - 0.92, d + 0.24), L(rgb(255, 224, 180))); camera(e0, 3, Y0 - 1.3, -0.3); for (let u = 3.4; u < W - 2; u += 3) for (const d of [-4.9]) { const p = e0.xz(u + 0.9, d); if (Math.abs(u - 15) > 3.4) k.tube('stone', p[0], p[1], 0.3, 0, 0.5, L(rgb(96, 92, 88)), 10), k.shrub(p[0], 0.48, p[1], 0.42, 230 + Math.round(u)); } });
  for (const { f, north, south, east } of sides(all)) {
    if (east) continue; const l0 = f.len, st = L(rgb(134, 134, 136), 1.2, 0.6);
    if (north) { f.rect('stone', 0, l0 * 0.62, -1, Y0 - 0.9, -1.4, st); k.quad('metal', f.at(l0, Y0 - 0.9, 0), f.at(0, Y0 - 0.9, 0), f.at(0, Y0 - 0.9, -1.5), f.at(l0, Y0 - 0.9, -1.5), SOF); f.glass(8, l0 * 0.62, 1, 5.6, -1.35, { nu: 12, nv: 2, col: SMOKE, use: 0 }), f.box('stone', 8, l0 * 0.62, 3.1, 3.7, -1.4, -1.25, L(rgb(122, 100, 78), 1.2, 0)); f.rect('conc', l0 * 0.62, l0 - 3.4, -1, Y0 - 0.9, -3.2, L(rgb(44, 46, 48), 2, 1)), f.box('stone', l0 - 3.4, l0, -1, Y0 - 0.9, -3.2, -0.4, L(rgb(168, 168, 166), 1.2, 0.6)); k.detail(() => { f.box('metal', l0 * 0.63, l0 - 3.6, 4.4, 4.65, -1.2, -1, L(rgb(172, 140, 54), 0.5, 0)), f.letters('gu_parcel', l0 * 0.78, 5, 0.5, { col: rgb(206, 206, 204), d: -3.1, t: 0.05 }); }); strip(k, f, 9, l0 * 0.6, 0.2, 1.3, 27, { h: 0.35 }); }
    else { f.rect('stone', 0, l0, -1, Y0 - 0.9, 0, st), service(k, f, Y0 - 1, { at: south ? 8 : 3, col: rgb(150, 150, 150) }); drain(f, 0.3, Y0, HS, 0, SNOW); }
  }
  apron(k, e0, 2.2, rgb(134, 132, 128), 0.6), paving(k, [e0.xz(0.2, -5.3), e0.xz(W - 0.2, -5.3), e0.xz(W - 0.2, 0.1), e0.xz(0.2, 0.1)], rgb(122, 120, 118), 0.9); strip(k, e0, 2.6, 9.4, 0.5, 1.6, 28, { h: 0.45 }), strip(k, e0, 22.6, 28.6, 0.5, 1.6, 29, { h: 0.45 }); racks(k, e0.xz(17.6, 1.2), e0.xz(20.4, 1.2), 4);
}

const SANDST = rgb(172, 158, 140), NAVY = rgb(36, 58, 92), BROWN = rgb(70, 52, 42);
export function queenThree(k: Kit) {
  const R0: V2[] = [[-3026.8, 3496.1], [-2979.4, 3507.6], [-2986.7, 3542.6], [-2996.3, 3538.9], [-3000.1, 3559.2], [-3037.7, 3551.1]], Y = 22.6, H = 70, G = 5.6;
  const q = frame([-3026.8, 3496.1], [-0.194, 0.981], [0.981, 0.194]), T1 = box4(q, 3.4, 53.4, 1.8, 21), T2 = box4(q, 6.5, 27, 24, 41), J = box4(q, 10, 25, 21, 24), l = L(SANDST, 1.2, 0.8);
  // the foot: pairs of tall windows in frames of sandstone, four storeys over the shops
  for (const f of k.faces(R0)) {
    const e = f.len, west = f.n[0] < -0.8, north = f.n[1] < -0.8, seen = west || north;
    punch(f, 0, e, G, Y - 1, { w: 3.1, h: 4, pier: 0.75, band: 1, deep: 0.5, col: SANDST, joint: [1.55, 0.8], glass: rgb(48, 54, 62), nu: 2, nv: 2, line: 0.05, back: -0.06 }); f.box('stone', 0, e, Y - 1, Y + 0.7, -0.5, 0.06, l); coping(f, Y + 0.7, L(shade(SANDST, 0.72)), 0.55);
    k.detail(() => { const n = Math.round(e / 3.1), w = e / n; for (let i = 0; i < n; i++) f.box('metal', (i + 0.5) * w - 0.14, (i + 0.5) * w + 0.14, G, Y - 1, -0.5, -0.12, L(rgb(108, 94, 80))); for (let y = G; y < Y - 2; y += 4) f.box('metal', 0, e, y + 2.3, y + 2.42, -0.5, -0.34, L(rgb(108, 94, 80))); });
    if (west) {
      // the entrance stands out as a frame two storeys high: brass drums of doors, a tall lattice window on its left
      const a = 20, b = 33.4; shops(k, f, 0.4, a - 0.4, G - 0.5, 3, ['cafe', 'cafe', 'office'], ['gu_bq', null, 'gu_realty'], 41, { look: l, board: [rgb(92, 50, 34), rgb(92, 50, 34), rgb(70, 72, 78)], top: 3.7, pier: 0.9 }), shops(k, f, b + 0.4, e - 0.4, G - 0.5, 4, ['market', 'office', 'cafe', 'bank'], ['gu_cuz', 'gu_pharm', 'gu_lunch', 'gu_bank'], 45, { look: l, board: [rgb(92, 66, 120), rgb(150, 140, 124), rgb(84, 92, 84), rgb(64, 78, 98)], top: 3.7, pier: 0.9 });
      for (const [u0, u1] of [[a, a + 1.5], [a + 4.8, a + 6], [b - 1.5, b]]) f.box('stone', u0, u1, -0.5, 11.4, -0.6, 1.5, l); f.box('stone', a, b, 9.4, 11.6, -0.6, 1.55, l, true), coping(f.part(a, b, 1.5), 11.6, L(shade(SANDST, 0.72)), 1.6);
      f.glass(a + 1.5, a + 4.8, 0.2, 9.4, 0.3, { nu: 3, nv: 9, col: rgb(54, 58, 62), line: 0.05 }), f.glass(a + 6, b - 1.5, 4.5, 9.4, 0.1, { nu: 5, nv: 3, col: rgb(54, 58, 62), line: 0.05 });
      hall(f, a + 6, b - 1.5, 0.05, 4.3, { d: 0.1, deep: 9, turn: [a + 8, a + 10], doors: [b - 2.5], lifts: 4, gates: 0, desk: NaN, lights: 'discs', floor: rgb(150, 138, 122), wall: rgb(160, 144, 122), ceil: rgb(206, 200, 190), col: rgb(150, 116, 58), seed: 49, people: 0 }); f.box('metal', a + 6, b - 1.5, 4.2, 4.6, 0, 0.9, L(rgb(150, 116, 58), 2, 0)); f.letters('gu_queen3', (a + b) / 2 + 0.6, 10, 0.72, { col: rgb(58, 62, 76), d: 1.57, t: 0.09, day: 0.12, night: 1.6 });
      k.detail(() => { f.letters('gu_med', 8.6, 13.4, 0.8, { col: rgb(60, 62, 74), d: 0.1, t: 0.07, night: 1.3 }), f.letters('gu_dent', 42, 9.35, 0.8, { col: rgb(60, 62, 74), d: 0.1, t: 0.07, night: 1.3 }), f.letters('gu_print', 11, 9.35, 0.7, { col: rgb(140, 50, 44), d: 0.1, t: 0.07, night: 1.3 }); f.wash(a + 1, b - 1, 0.3, 8, 1.52, rgb(104, 92, 68)); f.pic('gu_let', 36, 39.4, 6.9, 7.9, -0.2, 0.1, 0, 'sign'); camera(f, a - 0.3, 5, 0.1); });
      apron(k, f, 6.5, rgb(148, 142, 132), 0.6); for (const [u, w] of [[2, 15], [36, 51]]) strip(k, f, u, w, 5, 6.3, 50 + u, { trees: 3, th: 5.6, h: 0.42 }); bollards(k, f.xz(21, 6), f.xz(33, 6), 7); racks(k, f.xz(15.6, 3.4), f.xz(18.6, 3.4), 4); k.detail(() => { const p = f.xz(34.6, 4.6); k.box('stone', p[0], 0, p[1], 0.45, 1.9, 0.16, 1.37, L(rgb(96, 92, 88), 0.9, 0.9)); });
    } else if (north) shops(k, f, 0.4, e - 0.4, G - 0.5, 7, ['cafe', 'market', 'office', 'cafe', 'bakery', 'office', 'cafe'], ['gu_print', 'gu_soup', null, 'gu_hair', 'gu_lunch', 'gu_gg24', 'gu_bq'], 52, { look: l, board: [rgb(150, 140, 124), rgb(96, 50, 36), rgb(70, 72, 78)], top: 3.7, pier: 0.9 }), apron(k, f, 1.5, rgb(148, 142, 132), 0.6);
    else f.rect('stone', 0, e, -1, G, 0, l), e > 14 && service(k, f, G, { at: 3, col: SANDST }); void seen;
  }
  k.cap('conc', R0, Y, L(rgb(118, 114, 108)));
  for (const [r, top, sd] of [[T1, H, 61], [T2, H - 3.4, 64]] as const) for (const f of k.faces(r)) {
    const e = f.len, n = Math.round((top - Y - 0.9) / 3.9); f.rect('metal', 0, e, Y, Y + 1.1, -0.5, L(BROWN));
    skin(f, 0, e, Y + 0.9, top, { n, glass: NAVY, w: 1.35, band: 0.16, out: 0.08, col: rgb(104, 124, 148), rows: 3, seed: sd, open: 0.07, vent: 0, postCol: rgb(96, 116, 140) });
    for (let j = 0; j < n; j++) { const y = Y + 0.9 + (j * (top - Y - 0.9)) / n; f.glass(0, e, y + 0.16, y + 1, 0.02, { nu: Math.round(e / 1.35), nv: 1, col: shade(NAVY, 0.7), line: 0.03, dark: true }); } for (let u = 0; u <= e + 0.1; u += e / Math.max(1, Math.round(e / 8.1))) f.box('metal', Math.max(0, u - 0.07), Math.min(e, u + 0.07), Y + 0.9, top, 0, 0.24, L(rgb(122, 140, 160)));
    f.box('metal', -0.05, e + 0.05, top, top + 1.2, -0.4, 0.12, L(rgb(96, 108, 126), 1.35, 1.2)); if (f.n[0] < -0.8 && top === H) f.letters('gu_queen', e - 8, top - 2.4, 1.7, { col: rgb(206, 210, 214), d: 0.26, t: 0.18, day: 0.12, night: 1.7 });
  }
  for (const f of k.faces(J)) f.rect('metal', 0, f.len, Y, H - 6, 0, L(BROWN, 1.2, 0.35));
  k.cap('conc', T1, H, L(rgb(118, 118, 116))), k.cap('conc', T2, H - 3.4, L(rgb(118, 118, 116))), k.cap('conc', J, H - 6, L(rgb(110, 110, 108)));
  // the roof: a long house of ribbed metal over the plant, as on the satellite picture
  const wf = k.faces(T1).find((f) => f.n[0] < -0.8)!; for (const u of [9, 22, 35]) hut(k, wf, u, -9.5, 5.6, 6, H, 3.4, L(rgb(138, 142, 144), 0.5, 0), 'metal'); pad(k, wf.xz(45, -9.5), 4.6, H + 1, 0.2); roofRow(k, k.faces(T2)[0], 3, 15, H - 3.4, -3, 66, { units: 7 }); k.detail(() => { for (let i = 0; i < 6; i++) { const p = q(8 + i * 7.6, 24 + (i % 2) * 3); if (i > 3) k.shrub(p[0], Y, p[1], 0.9, 70 + i); } });
}

const COBALT = rgb(40, 66, 88), SILVER = rgb(172, 180, 186), TEAL = rgb(72, 88, 87);
export function innoplus(k: Kit) {
  // the long block north of 양산로: the south end stands forward on a low foot with the terrace
  const q = frame([-3179.7, 3527.8], [-0.983, -0.183], [0.183, -0.983]), H = 54, Y = 16.6, GF = 4.8, W = 17.6;
  const TE = box4(q, 0, W, 0, 49.4), TW = box4(q, 10.2, 24.6, -3.6, 41), FOOT = box4(q, 8.2, 24.7, -9, 2), all: [V2[], number, number][] = [[TE, H, 31], [TW, H - 0.02, 33]];
  for (const [r, top, sd] of all) for (const f of k.faces(r)) {
    const e = f.len, n = 12, y0 = GF + 0.9, long = e > 30; if (r === TW && f.n[0] > 0.8) { const g = f.part(0, 3.6); skin(g, 0, g.len, y0, top, { n, glass: COBALT, w: 1.2, band: 0.8, col: SILVER, seed: sd }); continue; } if (r === TE && f.n[0] < -0.8) continue;
    const u0 = r === TE && f.n[1] > 0.8 ? e - 10.2 : 0, u1 = e;
    skin(f, u0, u1, y0, top, { n, glass: COBALT, w: 1.5, band: 0.85, out: 0.16, col: rgb(66, 80, 92), rows: 2, seed: sd, open: 0.05, vent: 0.08, postCol: rgb(140, 150, 156) });
    for (let j = 0; j < n; j++) { const y = y0 + (j * (top - y0)) / n; for (const d of [0.02, 0.8]) slat(f, u0 - 0.1, u1 + 0.1, y + d, y + d + 0.2, 0.1, 0.34, L(SILVER)); }
    if (long) for (let i = 0; i <= 5; i++) { const u = Math.min(e - 0.5, Math.max(0.5, (i * e) / 5)); f.box('metal', u - 0.45, u + 0.45, GF, top, 0, 0.24, L(rgb(60, 70, 80), 0.9, 4)); }
    // the eave: a flat ladder of steel standing out from the head
    slat(f, u0 - 1, u1 + 1, top + 1.5, top + 1.8, 1.3, 1.6, L(SILVER)), slat(f, u0, u1, top + 1.5, top + 1.8, -0.2, 0.1, L(SILVER)); f.box('metal', u0, u1, top, top + 1.2, -0.4, 0.1, L(rgb(120, 130, 136), 1.5, 1.2)); k.detail(() => { for (let u = u0 + 0.6; u < u1; u += 1.5) f.box('metal', u - 0.05, u + 0.05, top + 1.55, top + 1.75, 0, 1.4, L(SILVER)); });
    if (r === TE && f.n[0] > 0.8) { // the long side on the street: shops, the doors, the ramp
      const S = L(rgb(150, 148, 142), 1.2, 0.6); f.box('metal', 0, e, GF - 0.6, GF + 0.9, -0.3, 0.5, L(rgb(186, 190, 190), 3, 1.5)); shops(k, f, 0.4, 16, GF - 0.6, 3, ['office', 'cafe', 'market'], ['gu_realty', 'gu_lunch', 'gu_gg24'], 71, { look: S, board: [rgb(120, 62, 44), rgb(150, 138, 118), rgb(58, 60, 64)] }), shops(k, f, 27, 38, GF - 0.6, 2, ['bakery', 'office'], ['gu_cafe', 'gu_print'], 75, { look: S, board: [rgb(120, 62, 44), rgb(58, 60, 64)] });
      hall(f, 16.4, 26.6, 0.05, 3.9, { d: -0.8, deep: 7, doors: [20, 23], lifts: 3, gates: 0, desk: NaN, lights: 'lines', floor: rgb(146, 142, 134), wall: rgb(150, 144, 134), ceil: rgb(206, 204, 198), col: rgb(74, 80, 84), seed: 76, people: 0 }); awning(k, f, 17, 26, 3.7, 0.3, 2.4, L(DARK, 2, 0), 1.2); f.rect('stone', 38, e, -1, GF, 0, S); f.box('metal', 39.5, 45, 0, 3.6, 0.01, 0.06, L(rgb(36, 38, 40))); k.detail(() => { f.box('metal', 39.3, 45.2, 3.6, 3.9, 0, 0.5, L(rgb(170, 138, 52), 0.5, 0)), f.letters('gu_parcel', 42.2, 4.02, 0.4, { col: rgb(70, 74, 78), d: 0.05, t: 0.05 }), camera(f, 16.2, 3.8, 0.5), meters(f, 46.4, 1.2, 2); });
      apron(k, f, 3.6, rgb(134, 130, 124), 0.5), strip(k, f, 1, 14, 2.4, 3.5, 77, { h: 0.4, pines: [4.6, 5.2] }), strip(k, f, 27.5, 38, 2.4, 3.5, 78, { h: 0.4, pines: [5, 4.4] }), racks(k, f.xz(20, 3), f.xz(24, 3), 5);
    } else { const S = L(rgb(150, 148, 142), 1.2, 0.6); if (r === TE && f.n[1] > 0.8) { f.box('metal', u0, u1, GF - 0.6, GF + 0.9, -0.3, 0.5, L(rgb(186, 190, 190), 3, 1.5)), shops(k, f, u0 + 0.3, u1 - 0.3, GF - 0.6, 2, ['bakery', 'cafe'], ['gu_lunch', 'gu_hair'], 89, { look: S, board: [rgb(150, 132, 104), rgb(128, 58, 44)] }); continue; } f.rect('stone', u0, u1, -1, GF + 0.9, 0, S); if (e > 15 && f.n[1] < 0.5) service(k, f, GF, { at: 4, col: rgb(140, 142, 140) }); }
  }
  // the foot and its terrace: dotted sea-green glass under white bands, the name on a tilted board over it
  for (const f of k.faces(FOOT)) {
    const e = f.len, back = f.n[1] < -0.8, S = L(rgb(190, 192, 190), 2.4, 0); if (back) continue;
    f.glass(0, e, GF + 1, Y, 0, { nu: Math.round(e / 1.6), nv: 7, col: TEAL, line: 0.03, use: 0 }); for (const y of [GF - 0.6, 8.9, 12.7]) slat(f, -0.3, e + 0.3, y, y + (y < 5 ? 1.5 : 0.45), 0, y < 5 ? 0.9 : 0.3, S, 'stone'); f.box('stone', -0.4, e + 0.4, Y, Y + 0.6, -0.5, 0.6, S);
    k.detail(() => { const R = rng(79); for (let i = 0; i < e * 2.2; i++) { const u = 0.5 + R() * (e - 1), y = GF + 2 + R() * 9; f.box('metal', u - 0.09, u + 0.09, y, y + 0.18, 0, 0.06, L(rgb(206, 210, 206))); } for (let u = 1.6; u < e; u += 1.6) f.box('metal', u - 0.03, u + 0.03, GF + 1, Y, 0, 0.07, L(rgb(120, 146, 140))); for (const y of [Y + 1, Y + 1.5, Y + 1.9]) k.bar('metal', f.at(0, y, 0.3), f.at(e, y, 0.3), 0.06, 0.06, L(STEEL)); for (let u = 0; u <= e + 0.1; u += 1.6) k.bar('metal', f.at(u, Y + 0.6, 0.3), f.at(u, Y + 1.9, 0.3), 0.06, 0.06, L(STEEL)); });
    shops(k, f, 0.3, e - 0.3, GF - 0.6, e > 14 ? 3 : 2, ['cafe', 'bakery', 'office'], ['gu_soup', 'gu_cafe', 'gu_pharm'], 80 + Math.round(e), { look: L(rgb(150, 148, 142), 1.2, 0.6), board: [rgb(128, 58, 44), rgb(150, 132, 104), rgb(64, 84, 78)] }); apron(k, f, 3.4, rgb(134, 130, 124), 0.5);
  }
  k.cap('conc', FOOT, Y + 0.3, L(rgb(126, 112, 92)));
  { const f = k.faces(FOOT).find((g) => g.n[1] > 0.8)!, e = f.len; const a = (u: number, y: number, d: number) => f.at(u, y, d), B = L(rgb(178, 182, 184), 3, 0); k.quad('metal', a(-0.5, Y + 4.6, 1), a(e + 0.5, Y + 4.6, 1), a(e + 0.5, Y + 7.2, 1.6), a(-0.5, Y + 7.2, 1.6), B), k.quad('metal', a(e + 0.5, Y + 4.6, 0.7), a(-0.5, Y + 4.6, 0.7), a(-0.5, Y + 7.2, 1.3), a(e + 0.5, Y + 7.2, 1.3), B), k.quad('metal', a(-0.5, Y + 7.2, 1.6), a(e + 0.5, Y + 7.2, 1.6), a(e + 0.5, Y + 7, -5), a(-0.5, Y + 7, -5), B), k.quad('metal', a(e + 0.5, Y + 4.6, 0.9), a(-0.5, Y + 4.6, 0.9), a(-0.5, Y + 6.8, -5), a(e + 0.5, Y + 6.8, -5), L(rgb(120, 122, 122), 3, 0)); f.letters('gu_inno', e / 2, Y + 4.95, 1.75, { col: rgb(150, 40, 52), d: 1.5, t: 0.14, day: 0.15, night: 1.8 }); for (const u of [0.6, e - 0.6]) k.bar('metal', a(u, Y + 0.6, -0.6), a(u, Y + 5.4, -0.4), 0.3, 0.3, L(STEEL)); strip(k, f, 1, e * 0.4, 4, 5.6, 85, { h: 0.45, pines: [5.6, 6.2, 5] }); }
  for (const [r, top] of [[TE, H], [TW, H - 0.02]] as const) k.cap('conc', r, top, L(rgb(114, 116, 116))); const ef = k.faces(TE).find((f) => f.n[0] > 0.8)!; hut(k, ef, 14, -9, 6, 4.4, H, 4.6, L(rgb(168, 170, 168), 2, 1)), topGear(k, [ef.xz(22, -3), ef.xz(46, -3), ef.xz(46, -18), ef.xz(22, -18)], H, 86, { h: 3.8 }), roofRow(k, ef, 2, 9, H, -3, 87, { units: 4, tank: 0 });
}

const SEAG = rgb(82, 103, 101), SHELL = rgb(188, 192, 192), CLAY = rgb(120, 104, 90);
export function ebig(k: Kit) {
  const R0: V2[] = [[-3274.1, 3464.8], [-3276.6, 3481.8], [-3280.2, 3481.2], [-3282.8, 3496.4], [-3280, 3497.1], [-3283.6, 3514.6], [-3349.1, 3501.8], [-3345.5, 3484.1], [-3341.5, 3484.8], [-3338.4, 3470], [-3342.9, 3469.3], [-3339.1, 3451.4]], H = 55, GF = 5.4, N = 12, h = (H - GF) / N;
  /** White panels in courses with slits, a shaft standing out from the glass. */
  const shaft = (f: Face, a: number, b: number, top: number, d = 0.5, slits = true) => { f.box('metal', a, b, GF, top, -0.4, d, L(SHELL, 1.6, 1.03)); f.rect('metal', a - 0.9, a, GF, H - 0.4, 0.06, L(CLAY, 0, 0.13)), f.rect('metal', b, b + 0.9, GF, H - 0.4, 0.06, L(CLAY, 0, 0.13)); if (slits) for (let j = 0; j < N; j++) f.glass((a + b) / 2 - 1.1 + (j % 2) * 0.4, (a + b) / 2 + 1.1 + (j % 2) * 0.4, GF + j * h + 1.9, GF + j * h + 2.45, d + 0.012, { nu: 3, nv: 1, col: shade(SEAG, 0.7), dark: true }); k.detail(() => f.box('metal', a - 0.05, b + 0.05, top, top + 0.14, -0.45, d + 0.05, L(shade(SHELL, 0.75)))); };
  const green = (f: Face, a: number, b: number, sd: number) => { skin(f, a, b, GF, H, { n: N, glass: SEAG, w: 1.6, band: 0.6, out: 0.12, col: SHELL, rows: 3, seed: sd, open: 0.06, vent: 0.04, postCol: rgb(176, 190, 186) }); for (let j = 0; j < N; j++) slat(f, a, b, GF + j * h + h * 0.6, GF + j * h + h * 0.6 + 0.12, 0, 0.4, L(SHELL)); };
  for (const f of k.faces(R0)) {
    const e = f.len, south = f.n[1] > 0.8 && e > 40, north = f.n[1] < -0.8 && e > 40, side = Math.abs(f.n[0]) > 0.8, ST = L(rgb(146, 144, 138), 1.2, 0.6);
    if (south || north) { green(f, 0, e, 91); shaft(f, 9, 15.5, H + 1.6, 0.5, false), shaft(f, e - 15.5, e - 9, H + 1.6, 0.5, false); for (const u of [24, 33, 42]) f.rect('metal', u - 0.5, u + 0.5, GF, H, 0.1, L(CLAY, 0, 0.13)); if (south) down(k, f, 'gu_ebig', 11, H - 2, 2.6, rgb(54, 84, 104), 0.56, 0.2); }
    else if (side && e > 16) { green(f, 0, e, 94); const near = f.n[0] > 0 ? f.n[1] > 0 : true; void near; const lo = f.a[1] < 3475 && f.b[1] < 3490 ? f.a[1] < f.b[1] : f.a[1] > f.b[1]; void lo; /* the shaft stands by the recess */ const mid = (v: V2) => Math.abs(v[1] - 3483), at = mid(f.a) < mid(f.b) ? 0.9 : e - 8; shaft(f, at, at + 7, H + 1); }
    else if (side && e > 10) { f.glass(0, e, GF, H, 0, { nu: 8, nv: N * 3, col: shade(SEAG, 0.75) }); for (let j = 0; j < N; j++) { const y = GF + j * h; f.box('conc', 0, e, y - 0.2, y + 0.15, 0, 1.6, L(rgb(170, 172, 168), 2, 0), true), f.box('metal', 0, e, y + 0.15, y + 1.2, 1.52, 1.6, L(SHELL, 0.16, 0)); } k.detail(() => { for (let j = 0; j < N; j++) for (const u of [2.5, 6, 10]) f.box('metal', u, u + 1, GF + j * h + 0.2, GF + j * h + 1, 0.4, 0.8, L(rgb(190, 192, 188))); }); }
    else f.rect('metal', 0, e, GF, H, 0, L(SHELL, 1.6, 1.03));
    if (south || north || (side && e > 16)) { for (const d of [0.1, 1.3]) slat(f, -0.4, e + 0.4, H + 1.3, H + 1.6, d, d + 0.25, L(SHELL)); k.detail(() => { for (let u = 0.5; u < e; u += 1.6) f.box('metal', u - 0.05, u + 0.05, H + 1.35, H + 1.55, 0, 1.5, L(SHELL)); for (let u = 1; u < e; u += 6) f.box('metal', u - 0.08, u + 0.08, H, H + 1.3, 0, 0.16, L(STEEL)); }); } f.box('metal', 0, e, H, H + 0.9, -0.4, 0.08, L(SHELL, 1.6, 0.9));
    f.box('stone', 0, e, GF - 0.9, GF, -0.4, 0.3, ST);
    if (south) { shops(k, f, 1, 24, GF - 0.9, 4, ['cafe', 'office', 'market', 'bank'], ['gu_soup', 'gu_realty', 'gu_gg24', 'gu_bank'], 101, { look: ST }), shops(k, f, 40, e - 1, GF - 0.9, 5, ['cafe', 'bakery', 'office', 'beauty', 'office'], ['gu_cafe', null, 'gu_pharm', 'gu_hair', 'gu_dent'], 106, { look: ST }); hall(f, 24.4, 39.6, 0.05, 4.2, { d: -0.9, deep: 9, doors: [30, 34], lifts: 4, gates: 0, desk: 37, lights: 'lines', floor: rgb(160, 156, 148), wall: rgb(176, 172, 164), ceil: rgb(208, 206, 200), col: rgb(90, 96, 96), seed: 109, people: 0 }); awning(k, f, 25.5, 38.5, 4, 0.35, 3, L(rgb(120, 128, 128), 2, 0), 1.2); f.letters('gu_ebig', 32, 4.5, 0.7, { col: rgb(54, 84, 104), d: 0.34, t: 0.08, day: 0.12, night: 1.5 });
      apron(k, f, 8, rgb(142, 132, 122), 0.4); for (const [a, b, n] of [[1, 14, 3], [16, 27, 2], [37, 48, 2], [50, e - 1, 3]] as const) bed(k, [f.xz(a, 5.2), f.xz(b, 5.2), f.xz(b - 0.6, 7.6), f.xz(a + 0.6, 7.6)], { seed: 110 + a, h: 0.42, dense: 1.5, pines: Array.from({ length: n }, (_, i) => 6.4 + (i % 2) * 1.2) }); k.detail(() => { bench(k, f.xz(28.6, 6.6), f.xz(30.6, 6.6), { wood: true }), bench(k, f.xz(33.4, 6.6), f.xz(35.4, 6.6), { wood: true }); f.pic('gu_board', 39.9, 40.6, 1, 2.3, -0.02, 0.2, 0, 'sign'); }); racks(k, f.xz(49, 3.4), f.xz(54, 3.4), 7); for (const u of [15, 49]) { const p = f.xz(u, 6.4); post(k, p[0], p[1], 5, 0.2); } }
    else if (f.n[0] > 0.8 && e > 16) { shops(k, f, 0.5, e - 0.5, GF - 0.9, 3, ['office', 'cafe', 'bakery'], ['gu_print', 'gu_lunch', null], 120 + Math.round(f.a[1]) % 7, { look: ST }); apron(k, f, 3, rgb(142, 132, 122), 0.4), strip(k, f, 1, e - 1, 2, 3, 123, { trees: 2, th: 6.4 }); }
    else { f.rect('stone', 0, e, -1, GF - 0.9, 0, ST); if (e > 14) service(k, f, GF - 1, { at: 3, col: rgb(150, 150, 146) }); }
  }
  k.cap('conc', R0, H, L(rgb(112, 122, 112))); const s = k.faces(R0).find((f) => f.n[1] > 0.8 && f.len > 40)!; hut(k, s, 33, -24, 12, 7, H, 5, L(rgb(178, 180, 176), 2, 1)); topGear(k, [s.xz(4, -6), s.xz(24, -6), s.xz(24, -24), s.xz(4, -24)], H, 125, { h: 4 }), roofRow(k, s, 40, 60, H, -4, 126, { units: 10 }), pad(k, s.xz(33, -24), 5, H + 5.5, 0.2); { const p = s.xz(46, -24); k.detail(() => { for (let i = 0; i < 3; i++) tree(k, p[0] + i * 2.4, p[1] - i, 3, 127 + i, { y: H }); }); }
  void inset;
}
