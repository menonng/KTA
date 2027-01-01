// The store at the pavement: glass 10 m high with shops' windows in it and pleated cloth over them, the doors and their canopies,
// and under every truss the white pier with its two red brackets, the tie between them and the small white house below.
import { fitOut, type Trade } from '../../trades';
import { disc, guest, I } from '../../indoors';
import { rgb, rng, shade, type Face, type Kit, type V3 } from '../../kit';
import { DARK as BLACKISH, door, L } from './parts';
import { bench, camera, turning } from './street';
import { CREAM, DARK, ends, FRAME, front, PALE, plan, q3, rear, RED, rod, WHITE, type Side } from './storeparts';
import { CRANES, V0, V1, W1, X0, Y1 } from './storeplan';

const D = -0.6, T = 4.7, red = L(RED), CLOTH = rgb(150, 126, 78);
/** Glass from the ground to the screens: shops below, cloth in folds above. */
function glazing(k: Kit, f: Face, a: number, b: number, trades: readonly Trade[], seed: number, o: { shops?: boolean } = {}) {
  const n = Math.max(1, Math.round((b - a) / 2.05)), c = L(FRAME), R = rng(seed);
  if (o.shops !== false) {
    // (the last stretch of a long front is one wide show window: a painted wall, blocks, figures)
    const m = b - a > 25 ? b - 13 : b - a > 14.5 ? b - 9 : b; fitOut(k, f, a, m, 0.12, T - 0.25, D, trades, seed, rgb(150, 138, 120)), f.pane(a, b, 0.12, T - 0.25, D + 0.02, 0.28, 0.7);
    if (m < b) { const c = [rgb(126, 74, 62), rgb(70, 92, 100), rgb(150, 128, 88)][seed % 3]; f.rect('inn', m, b, 0.12, T - 0.25, D - 2.2, I(c, 2, 0.35)), q3(k, 'inn', f.at(m, 0.14, D - 2.2), f.at(b, 0.14, D - 2.2), f.at(b, 0.14, D), f.at(m, 0.14, D), [0, 1, 0], I(shade(c, 0.7), 1, 0.1)), q3(k, 'inn', f.at(m, T - 0.27, D - 2.2), f.at(b, T - 0.27, D - 2.2), f.at(b, T - 0.27, D), f.at(m, T - 0.27, D), [0, -1, 0], I(rgb(60, 58, 56), 2)); k.detail(() => { f.pic('store_post', m + 3.4, m + 5.6, 0.7, 4.2, D - 2.17, 0.5, 2); for (const [u, h] of [[1.3, 0.5], [2.5, 0.9], [6.6, 0.7], [7.8, 0.35], ...(b - m > 10 ? [[9.9, 0.55], [11.6, 0.9]] : [])]) { f.box('inn', m + u - 0.45, m + u + 0.45, 0.14, 0.14 + h, D - 1.5, D - 0.7, I(rgb(206, 198, 184), 1, 0.15)); if (h > 0.6) guest(k, ...f.at(m + u, 0.15 + h, D - 1.1), Math.atan2(f.n[0], f.n[1]) + (u - 4.5) * 0.12, false, rgb(150, 90, 70), rgb(226, 222, 214), 1); } for (let u = m + 0.8; u < b; u += 1.5) f.box('lamp', u - 0.06, u + 0.06, T - 0.42, T - 0.3, D - 0.6, D - 0.45, L(rgb(255, 236, 200)), true); }); }
  }
  // (by day it stands dark blue-green; after dark the cloth behind it glows)
  f.pane(a, b, T, Y1, D, 0.5, 1.5);
  f.rect('face', a, b, T, Y1, D - 1.9, { col: CLOTH, aux: [0, 2.6, 0] });
  q3(k, 'inn', f.at(a, T, D - 1.9), f.at(b, T, D - 1.9), f.at(b, T, D), f.at(a, T, D), [0, 1, 0], I(rgb(150, 142, 126), 1));
  f.box('metal', a, b, T - 0.25, T, D - 0.1, D + 0.12, c), f.box('metal', a, b, Y1 - 0.25, Y1, D - 0.1, D + 0.12, c), f.box('stone', a, b, 0, 0.12, D - 0.2, D + 0.12, L(rgb(88, 88, 88), 1.5, 0));
  k.detail(() => {
    for (let u = a; u < b - 0.1; u += 0.8) { const t = 0.8 + 0.28 * R(); k.quad('face', f.at(u, T, D - 1.86), f.at(u + 0.4, T, D - 1.66), f.at(u + 0.4, Y1, D - 1.66), f.at(u, Y1, D - 1.86), { col: shade(CLOTH, t), aux: [0, 2.6, 0] }), k.quad('face', f.at(u + 0.4, T, D - 1.66), f.at(u + 0.8, T, D - 1.86), f.at(u + 0.8, Y1, D - 1.86), f.at(u + 0.4, Y1, D - 1.66), { col: shade(CLOTH, t * 0.66), aux: [0, 2.6, 0] }); }
    for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; f.box('metal', Math.max(a, u - 0.035), Math.min(b, u + 0.035), 0.1, Y1, D - 0.12, D + 0.1, c); }
    for (const y of [2.5, 7.6]) f.box('metal', a, b, y - 0.03, y + 0.03, D - 0.08, D + 0.06, c);
    for (let u = a + 1.4; u < b; u += 2.8) f.box('lamp', u - 0.13, u + 0.13, Y1 - 0.05, Y1 - 0.01, 0.1, 0.35, L(rgb(255, 232, 190)), true);
  });
}
/** A way in: real depth behind it, doors that turn and doors that swing, a thin white canopy on round posts, the name on its edge. */
function entrance(k: Kit, f: Face, a: number, b: number, o: { canopy: [number, number]; name?: boolean; deep?: boolean }) {
  const c = L(FRAME), m = (a + b) / 2, n = Math.round((b - a) / 2), [e0, e1] = o.canopy;
  const gap = b - a > 12 ? 1.7 : 1.45;
  // (the middle stands open: one walks in, walk.ts)
  f.pane(a, m - gap, 0.05, 2.9, D, 0.08, 1.05), f.pane(m + gap, b, 0.05, 2.9, D, 0.08, 1.05), f.pane(a, b, 2.9, Y1, D, 0.08, 1.05);
  if (o.deep) { q3(k, 'inn', f.at(a, T + 1.9, D - 4), f.at(b, T + 1.9, D - 4), f.at(b, Y1, D - 4), f.at(a, Y1, D - 4), [f.n[0], 0, f.n[1]], { col: CREAM, aux: [0.22, 1.8, 1] }), q3(k, 'inn', f.at(a, Y1, D - 4), f.at(b, Y1, D - 4), f.at(b, Y1, D), f.at(a, Y1, D), [0, -1, 0], I(rgb(200, 192, 178), 2, 0.15)); for (const u of [a, b]) q3(k, 'inn', f.at(u, 0, D - 4), f.at(u, 0, D), f.at(u, Y1, D), f.at(u, Y1, D - 4), [f.t[0] * (u === a ? 1 : -1), 0, f.t[1] * (u === a ? 1 : -1)], I(CREAM, 2, 0.1)); }
  f.box('metal', a, b, Y1 - 0.25, Y1, D - 0.1, D + 0.12, c), f.box('metal', a, b, 2.9, 3.15, D - 0.14, D + 0.14, c);
  k.detail(() => {
    for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n, over = Math.abs(u - m) < (b - a > 12 ? 7.1 : 4); f.box('metal', u - 0.04, u + 0.04, over ? 3 : 0, Y1, D - 0.14, D + 0.1, c); }
    for (const y of [5.4, 7.8]) f.box('metal', a, b, y - 0.03, y + 0.03, D - 0.08, D + 0.06, c);
    // leaves slid to both sides of the open middle; turning and swinging doors beside them
    for (const g of [-1, 1]) { const e = m + g * (gap + 0.05), q = m + g * (gap + 0.9); f.box('metal', Math.min(e, q), Math.max(e, q), 2.5, 2.9, D - 0.1, D + 0.12, c); for (const u of [e, q]) f.box('metal', u - 0.03, u + 0.03, 0, 2.9, D - 0.16, D - 0.06, c); f.pane(Math.min(e, q), Math.max(e, q), 0.05, 2.5, D - 0.12, 0.1, 1); }
    if (b - a > 12) for (const g of [-1, 1]) turning(f, m + g * 4, 0, D), door(f, m + g * 6.3, 0.03, D + 0.04); else for (const g of [-1, 1]) door(f, m + g * 3.3, 0.03, D + 0.04);
    f.box('metal', a + 0.2, b - 0.2, 0, 0.03, D + 0.1, D + 2.2, L(rgb(66, 68, 70), 0, 0.1));
    camera(f, a + 1, 6.4, D), camera(f, b - 1, 6.4, D);
  });
  // the canopy: beams that run out, glass between, a white board with the name on its front edge
  const y = 3.9, O = 5.6, w = L(rgb(196, 199, 200));
  for (const u of [e0 + 0.4, (e0 + e1) / 2 - (e1 - e0) * 0.17, (e0 + e1) / 2 + (e1 - e0) * 0.17, e1 - 0.4]) { const q = f.xz(u, D + O - 0.7); k.tube('metal', q[0], q[1], 0.11, 0, y, w, 12); }
  f.box('metal', e0, e1, y, y + 0.3, D + O - 0.25, D + O, w), f.box('metal', e0, e1, y + 0.05, y + 0.3, D + 1, D + 1.2, w), f.box('metal', e0, e1, y + 0.05, y + 0.3, D + O - 1, D + O - 0.8, w);
  q3(k, 'metal', f.at(e0, y + 0.36, D + 0.1), f.at(e1, y + 0.36, D + 0.1), f.at(e1, y + 0.5, D + O), f.at(e0, y + 0.5, D + O), [0, 1, 0], L(rgb(150, 166, 168), 1.5, 1.5)), q3(k, 'metal', f.at(e0, y + 0.33, D + 0.1), f.at(e1, y + 0.33, D + 0.1), f.at(e1, y + 0.46, D + O), f.at(e0, y + 0.46, D + O), [0, -1, 0], L(rgb(170, 182, 183), 1.5, 1.5));
  k.detail(() => { for (let u = e0; u <= e1 + 0.01; u += (e1 - e0) / Math.round((e1 - e0) / 1.1)) k.bar('metal', f.at(u, y + 0.2, D), f.at(u, y + 0.34, D + O), 0.08, 0.24, w); for (let u = e0 + 1.1; u < e1; u += 2.2) for (const d of [1.8, 4]) disc(k, f.at(u, y + 0.3, D + d), 0.13, I(rgb(255, 240, 214), 0.2, 3), 8); f.wash(a + 0.3, b - 0.3, 3.1, 0.4, D + 0.16, rgb(96, 82, 58)); });
  if (o.name) f.letters('yeouido_store', (e0 + e1) / 2, y + 0.52, 0.62, { col: rgb(232, 230, 224), d: D + O - 0.1, t: 0.08, day: 0.3, night: 1.9, side: rgb(120, 124, 128) });
}
/** Brackets, tie, house and the strip of wall at the foot of a pier. */
function foot(k: Kit, f: Face, c: number, o: number, shop: boolean) {
  f.box('metal', c - 5, c + 5, 0, 1, -2.6, -2.5, L(PALE, 2.5, 0));
  for (const g of [-1, 1]) {
    const u = c + g * 4.7, P = (y: number, d: number, e = 0): V3 => f.at(u + e, y, d);
    k.bar('metal', P(0.1, -0.35), P(Y1 - 0.2, -0.35), 0.5, 0.34, red, [f.n[0], 0, f.n[1]]);
    // the arrowhead: two plates to the pin
    k.bar('metal', P(Y1 - 1, -0.3), P(5.3, 1.55), 0.26, 0.62, red), k.bar('metal', P(0.5, -0.3), P(5.3, 1.55), 0.3, 0.8, red), k.bar('metal', P(5.3, -0.3), P(5.3, 1.7), 0.34, 0.5, red);
    rod(k, f.at(u - 0.75, 5.3, 1.75), f.at(u + 0.75, 5.3, 1.75), 0.27, red, 10);
    k.detail(() => { for (const q of [-0.28, 0.28]) rod(k, f.at(u + q, 4.6, 1.86), f.at(u + q, 6.4, 1.96), 0.13, L(shade(RED, 1.1)), 7); for (const q of [-0.76, 0.76]) rod(k, f.at(u + q * 0.96, 5.3, 1.75), f.at(u + q * 1.06, 5.3, 1.75), 0.33, L(shade(RED, 0.8)), 10); f.box('stone', u - 0.5, u + 0.5, 0, 0.12, -0.7, 0.3, L(rgb(96, 95, 93), 1, 0)); });
  }
  k.bar('metal', f.at(c - 4.7, 5.15, 1.5), f.at(c + 4.7, 5.15, 1.5), 0.34, 0.34, red);
  k.detail(() => { k.bar('metal', f.at(c - 4.7, 4.6, 0.4), f.at(c + 4.7, 4.6, 0.4), 0.16, 0.16, red); for (let i = -3; i <= 3; i++) k.bar('metal', f.at(c + i * 1.4, 5.1, 1.5), f.at(c + i * 1.4, 4.6, 0.4), 0.1, 0.1, red); });
  // the house: a way down for the staff, or a small shop
  const a = c - o * 1.1 - 2.7, b = a + 5.4, d1 = 0.95;
  if (shop) {
    f.box('metal', a, b, 3.1, 4.2, -2.6, d1, L(WHITE, 1.8, 1.05)), f.box('metal', a, a + 0.5, 0, 3.1, -2.6, d1, L(WHITE, 0, 1.05)), f.box('metal', b - 0.5, b, 0, 3.1, -2.6, d1, L(WHITE, 0, 1.05)), f.box('stone', a, b, 0, 0.35, d1 - 0.3, d1, L(rgb(96, 95, 93), 1.2, 0));
    const h = f.part(a + 0.5, b - 0.5, d1 - 0.12); h.rect('inn', 0, h.len, 0.3, 3.1, -1.9, I(rgb(232, 220, 196), 1.5, 0.5)), q3(k, 'inn', h.at(0, 0.36, -1.9), h.at(h.len, 0.36, -1.9), h.at(h.len, 0.36, 0), h.at(0, 0.36, 0), [0, 1, 0], I(rgb(150, 136, 118), 0.8)); h.pane(0, h.len, 0.35, 3.1, 0, 0.08, 1);
    k.detail(() => { for (const u of [0.9, 2.2, 3.5]) { const q = h.at(u, 0.4, -0.9); k.box('inn', q[0], 0.36, q[2], 0.34, u > 2 && u < 3 ? 0.7 : 0.35, 0.34, 0, I(rgb(206, 200, 190), 1, 0.15)), guest(k, q[0], u > 2 && u < 3 ? 1.06 : 0.71, q[2], Math.atan2(f.n[0], f.n[1]) + (u - 2.2) * 0.4, false, [rgb(132, 60, 52), rgb(196, 188, 172), rgb(54, 66, 88)][Math.round((u - 0.9) / 1.3)], rgb(224, 220, 212), 1); } h.box('lamp', 0.3, h.len - 0.3, 3, 3.06, -0.5, -0.35, L(rgb(255, 238, 206)), true); for (const u of [0, h.len / 2, h.len]) h.box('metal', u - 0.03, u + 0.03, 0.35, 3.1, -0.05, 0.05, L(FRAME)); });
  } else {
    f.box('metal', a, b, 0, 4.2, -2.6, d1, L(WHITE, 1.8, 1.05));
    k.detail(() => { f.box('metal', a + 0.7, a + 1.7, 0.05, 2.25, d1, d1 + 0.04, L(rgb(164, 168, 170))), f.box('metal', a + 1.52, a + 1.58, 1, 1.25, d1 + 0.04, d1 + 0.1, L(DARK)), f.rect('metal', a + 2.4, b - 0.5, 0.4, 2.3, d1 + 0.02, L(rgb(74, 78, 80), 0, 0.14)); for (let y = 0.45; y < 2.25; y += 0.14) f.box('metal', a + 2.4, b - 0.5, y, y + 0.05, d1, d1 + 0.07, L(rgb(150, 154, 156))); f.box('metal', a + 0.95, a + 1.45, 2.5, 2.62, d1, d1 + 0.22, L(BLACKISH)), f.rect('lamp', a + 1, a + 1.4, 2.47, 2.5, d1 + 0.2, L(rgb(255, 238, 206))); });
  }
}
const MIX: readonly (readonly Trade[])[] = [['clothes', 'shoes', 'clothes'], ['beauty', 'clothes', 'beauty'], ['clothes', 'cafe', 'shoes'], ['shoes', 'clothes', 'clothes']];
function side(k: Kit, sd: Side, seed: number, street: boolean) {
  const { f, s } = sd, c = CRANES.map(s).sort((p, q) => p - q), m = f.len / 2;
  glazing(k, f, 0.2, c[0] - 4.9, MIX[0], seed), glazing(k, f, c[0] + 4.9, c[1] - 4.9, MIX[1], seed + 1);
  glazing(k, f, c[1] + 4.9, m - 10, MIX[2], seed + 2), glazing(k, f, m + 10, c[2] - 4.9, MIX[3], seed + 3);
  glazing(k, f, c[2] + 4.9, c[3] - 4.9, MIX[2], seed + 4), glazing(k, f, c[3] + 4.9, f.len - 0.2, MIX[3], seed + 5);
  entrance(k, f, m - 10, m + 10, { canopy: [m - 7.2, m + 7.2], name: true, deep: true });
  c.forEach((u, i) => foot(k, f, u, i < 2 ? -1 : 1, street && (i === 0 || i === 3)));
  k.detail(() => {
    // tall screens in the glass beside the doors
    for (const u of [m - 8.6, m + 8.6]) f.box('metal', u - 0.75, u + 0.75, 0.25, 2.65, D + 0.3, D + 0.55, L(rgb(30, 32, 36)), true), f.pic('store_post', u - 0.66, u + 0.66, 0.4, 2.55, D + 0.56, 1, 0.1);
    for (const u of [c[0] + 9, c[1] - 9, c[2] + 9, c[3] - 9]) bench(k, f.xz(u - 1.1, 1.6), f.xz(u + 1.1, 1.6), { col: rgb(150, 148, 144), w: 0.55 });
    const R = rng(seed + 60); for (let i = 0; i < (street ? 6 : 2); i++) { const q = f.xz(m - 8 + 3 * i + R(), 2.2 + R() * 2.4); guest(k, q[0], 0.03, q[1], R() * 6.28, false, rgb(60 + R() * 120, 60 + R() * 100, 66 + R() * 90), rgb(28, 24, 22), -1); }
  });
}
/** The front on 국제금융로. */
export function storeFront(k: Kit) { side(k, front(plan(k)), 611, true); }
/** The side towards the apartments, and both ends. */
export function storeEast(k: Kit) {
  const p = plan(k); side(k, rear(p), 711, false);
  const [A, B, C, E] = ends(p);
  // the plaza end: doors at the inner corner of each wing, windows beside them
  glazing(k, A, 0.2, 15, MIX[0], 741), entrance(k, A, 15, 25.8, { canopy: [15, 25.8], name: true, deep: true });
  glazing(k, B, 11, 25.8, MIX[1], 751), entrance(k, B, 0.2, 11, { canopy: [0.2, 11], name: true, deep: true });
  // between them, back to the hotel's hall: clear glass before the great pool
  const g = p.face(W1, V1 - 4.3, X0, V1 - 4.3); g.pane(0, g.len, 0.05, Y1, 0, 0.08, 1.05);
  k.detail(() => { for (let u = 0; u <= g.len + 0.01; u += g.len / 20) g.box('metal', u - 0.04, u + 0.04, 0, Y1, -0.12, 0.1, L(FRAME)); for (const y of [0.06, 3, 6.5, Y1 - 0.1]) g.box('metal', 0, g.len, y - 0.06, y + 0.06, -0.08, 0.08, L(FRAME)); });
  // the door of the towers' side, back between the wings: glass, doors under a canopy, show windows beside them
  { const f = p.face(X0, V0 + 4, W1, V0 + 4), m = f.len / 2; entrance(k, f, m - 7.2, m + 7.2, { canopy: [m - 7.2, m + 7.2], name: true, deep: true }), glazing(k, f, 0.2, m - 7.2, MIX[1], 761, { shops: false }), glazing(k, f, m + 7.2, f.len - 0.2, MIX[1], 763, { shops: false }); for (const [a, b] of [[0.2, m - 7.2], [m + 7.2, f.len - 0.2]]) f.pane(a, b, 0.12, T - 0.25, D, 0.1, 1.05), f.rect('inn', a, b, 0, T - 0.25, D - 0.5, I(rgb(150, 112, 82), 0.6, 0.3)), k.detail(() => { for (let u = a + 1.4; u < b - 2; u += 4.2) f.pic('store_led1', u, u + 2.6, 0.6, 3.9, D - 0.46, 0.8, 0.5); }); }
  // the end by the towers: a loading bay with three shutters in the one wing, the cars' way down in the other, glass between
  for (const [i, f] of [C, E].entries()) {
    f.wall('metal', 0, f.len, 0, Y1, [[2, 8], [9.6, 15.6], [17.2, 23.2]].map(([a, b]) => ({ u0: a, u1: b, y0: 0, y1: 4.9 })), L(PALE, 2.6, 1.3), -0.6);
    [[2, 8], [9.6, 15.6], [17.2, 23.2]].forEach(([a, b], j) => {
      const h = { u0: a, u1: b, y0: 0, y1: 4.9 }, open = (i + j) % 3 === 1; f.reveal('metal', h, 1.1, L(rgb(150, 153, 155)), -0.6);
      if (open) { f.rect('inn', a, b, 0, 4.9, -9, I(rgb(150, 150, 146), 7, 0.1)); q3(k, 'inn', f.at(a, 0.03, -9), f.at(b, 0.03, -9), f.at(b, 0.03, -1.7), f.at(a, 0.03, -1.7), [0, 1, 0], I(rgb(110, 110, 108), 3)), q3(k, 'inn', f.at(a, 4.9, -9), f.at(b, 4.9, -9), f.at(b, 4.9, -1.7), f.at(a, 4.9, -1.7), [0, -1, 0], I(rgb(170, 170, 166), 4)); for (const u of [a, b]) q3(k, 'inn', f.at(u, 0, -9), f.at(u, 0, -1.7), f.at(u, 4.9, -1.7), f.at(u, 4.9, -9), [f.t[0] * (u === a ? 1 : -1), 0, f.t[1] * (u === a ? 1 : -1)], I(rgb(160, 160, 156), 4)); k.detail(() => { for (let q = 0; q < 7; q++) f.box('inn', a + 0.4 + (q % 4) * 1.3, a + 1.4 + (q % 4) * 1.3, 0.05 + Math.floor(q / 4) * 1.1, 1.1 + Math.floor(q / 4) * 1.1, -6.6, -5.4, I(rgb(172, 138, 98), 4)); for (const d of [-3, -6]) f.box('inn', a + 0.8, b - 0.8, 4.7, 4.78, d, d + 0.14, I(rgb(240, 244, 250), 3, 2)); }); }
      else { f.rect('metal', a, b, 0, 4.9, -1.6, L(rgb(168, 172, 174), 0, 0.12)); k.detail(() => { for (let y = 0.3; y < 4.9; y += 0.5) f.box('metal', a, b, y - 0.02, y + 0.02, -1.6, -1.56, L(rgb(120, 124, 126))); }); }
      k.detail(() => { for (const u of [a - 0.35, b + 0.35]) { const q = f.xz(u, -0.1); k.tube('metal', q[0], q[1], 0.1, 0, 1.05, L(rgb(196, 168, 62)), 10); } f.box('metal', (a + b) / 2 - 0.5, (a + b) / 2 + 0.5, 5.3, 5.8, -0.6, -0.5, L(rgb(50, 62, 74))), f.box('face', (a + b) / 2 - 0.42, (a + b) / 2 + 0.42, 5.4, 5.7, -0.5, -0.48, { col: rgb(206, 208, 204), aux: [0.1, 1.1, 0] }); f.box('metal', a, b, 0.55, 0.85, -0.6, -0.42, L(rgb(40, 40, 42))); });
    });
    k.detail(() => { f.box('metal', 0, 26, 9.2, 9.35, -0.6, -0.2, L(rgb(120, 124, 128))), camera(f, 8.8, 6.2, -0.6), camera(f, 16.4, 6.2, -0.6), f.wash(0.5, 25.5, 9, 4.8, -0.56, rgb(120, 112, 96)); });
  }
  void X0;
}
