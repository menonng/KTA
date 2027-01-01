// 종각: the dark steel tower over 청계천 (1999, 35 storeys, 160 m) and the garden before it (docs/districts/jongno.md section 7).
import { Face, inset, rgb, rng, type Kit, type V2 } from '../../kit';
import { ball } from '../../indoors';
import { curtain, pad, punch, steps, tree } from '../yeouido/blocks';
import { cap3, L, Plan, roofKit, STEEL } from '../yeouido/parts';
import { bed, bench, bollards, camera, canopy, hall, poles, post } from '../yeouido/street';
import { boxTree, downlights, drape, green, slats, yard } from './downtown';
import { landOf } from './downland';
import { SEORIN_ON } from './pavements';

const IRON = rgb(38, 40, 43), RIB = rgb(54, 56, 60), GL = rgb(48, 60, 64), MARBLE = rgb(206, 202, 194), GRANITE = rgb(150, 147, 140);
const SW: V2 = [4811.4, -1366.7], SE: V2 = [4862.7, -1366.3], U = 51.3, V = 33.3;

/** 17 by 11 windows a storey in a grid of black steel, 3.02 m apart; a colonnade two storeys high round a hall of pale marble; a canopy of green copper; the plant behind a dark screen. */
export function seorin(k: Kit) {
  const p = new Plan(k, SW, SE), ring = p.rect(0, U, -V, 0), Y0 = 9, FH = 4.19, N = 34, TOP = Y0 + FH * N, H = 160.2, land = landOf('seorin', SEORIN_ON);
  const F = [p.face(0, 0, U, 0), p.face(U, 0, U, -V), p.face(U, -V, 0, -V), p.face(0, -V, 0, 0)];
  F.forEach((f) => {
    const n = Math.round(f.len / 3.02), w = f.len / n;
    punch(f, 0, f.len, Y0, TOP, { w, h: FH, pier: 0.62, band: 1.05, deep: 0.3, mat: 'metal', col: IRON, joint: [w, FH], glass: GL, line: 0.02 });
    f.rect('metal', 0, f.len, TOP, TOP + 0.9, 0, L(IRON, w, 0));
    // (two sections of steel stand on every pier, the height of the house)
    k.detail(() => { slats(f, -0.02, n + 1, w, 0.07, Y0, TOP + 0.5, 0, 0.16, L(RIB)); slats(f, 0.22, n, w, 0.06, Y0, TOP + 0.5, 0, 0.12, L(RIB)); slats(f, w - 0.28, n, w, 0.06, Y0, TOP + 0.5, 0, 0.12, L(RIB)); for (const y of [Y0, TOP + 0.5]) f.box('metal', 0, f.len, y, y + 0.3, 0, 0.18, L(RIB)); });
  });
  k.roof('metal', ring, TOP + 0.9, 1.2, 0.35, L(IRON, 1.5, 0));
  // ---- the screen round the plant: dark slats on a dark wall, the letters at its two seen corners
  const crown = p.rect(7, U - 2.5, -V + 4, -2.6);
  for (const f of k.faces(crown)) { f.rect('metal', 0, f.len, TOP - 0.3, H, 0, L(rgb(28, 29, 32), 0.3, 0)); k.detail(() => slats(f, 0.1, Math.floor(f.len / 2.9), 2.9, 0.14, TOP - 0.3, H, 0, 0.2, L(RIB))); }
  k.roof('metal', crown, H, 1.6, 0.3, L(IRON)), roofKit(p, 9, U - 5, -V + 6, -5, H - 1.6, 5), pad(k, p.xz(33, -16), 7, H + 0.6, p.yaw);
  for (const [f, u] of [[p.face(7, -2.55, U - 2.5, -2.55), 3.2], [p.face(U - 2.45, -2.6, U - 2.45, -V + 4), 3.4], [p.face(6.95, -V + 4, 6.95, -2.6), 20.4]] as const) f.letters('jongno_sq', u, TOP + 1.6, 4.6, { col: rgb(190, 48, 42), side: rgb(96, 28, 26), d: 0.3, t: 0.35, day: 0.3, night: 1.6 });
  // ---- the colonnade: piers 10.3 m apart, the hall 4.3 m behind them
  k.cap('metal', ring, Y0, L(rgb(120, 120, 116), 1.5, 1.5), true), k.block('stone', inset(ring, -0.5), -2.6, 0.02, L(GRANITE, 1.2, 0.6), false, L(rgb(170, 166, 158), 0.9, 0.9));
  const hallRing = inset(ring, 4.3), hf = [p.face(4.3, -4.3, U - 4.3, -4.3), p.face(U - 4.3, -4.3, U - 4.3, -V + 4.3), p.face(U - 4.3, -V + 4.3, 4.3, -V + 4.3), p.face(4.3, -V + 4.3, 4.3, -4.3)];
  for (const [i, f] of F.entries()) for (let j = 0, m = i % 2 ? 3 : 5; j < m; j++) { const u = (j * f.len) / m + (j ? 0 : 0.65); f.box('metal', u - 0.65, u + 0.65, 0, Y0, -1.3, 0, L(IRON, 0, 3)); k.detail(() => slats(f, u - 0.66, 3, 0.62, 0.08, 0, Y0, 0, 0.1, L(RIB))); }
  hf.forEach((f, i) => { hall(f, 0, f.len, 0.03, Y0 - 0.5, { deep: i % 2 ? 6 : 8, open: [true, true], wall: MARBLE, floor: rgb(196, 188, 172), ceil: rgb(216, 212, 202), lights: 'discs', pane: 3.02, bars: [4.1], seed: 3 + i, doors: i === 0 ? [17, 25.5] : i === 2 ? [13] : [f.len / 2], turn: i === 0 ? [21.3] : i === 2 ? [21] : [], desk: i % 2 ? NaN : i ? 30 : 33, people: i % 2 ? 1 : 4, lifts: i === 0 ? 4 : 0, gates: i === 0 ? 6 : 0, seats: i === 0 ? [7] : [] }); downlights(f, 1, f.len - 1, 0.8, 3.6, Y0, Math.round(f.len / 3), 1, 0.12); });
  k.cap('metal', inset(hallRing, 0.1), Y0 - 0.45, L(IRON), true);
  const s = F[0];
  canopy(s, 9.4, 41.8, 6.3, 7.4, rgb(78, 104, 92), { d: -4.3, t: 0.5, ties: 0 });
  k.detail(() => { for (let u = 9.6; u < 42; u += 2.3) s.box('metal', u, u + 0.12, 6.75, 6.95, -4.2, 3.1, L(rgb(66, 90, 80))); });
  // ---- down to the garden: steps the breadth of the front, mats, tubs of box, rails
  const drop = -land(4837, -1361.5), n = Math.max(3, Math.round(drop / 0.16));
  drape(k, -drop, () => steps(s, 3, U - 3, n, drop / n, 0.34, 0.5, rgb(160, 157, 149)));
  yard(p, -2, U + 2, 0.5 + n * 0.34, 6.6, land, rgb(150, 146, 138), { band: 10.3, slab: 0.9 });
  k.detail(() => {
    for (const u of [16, 21.3, 26.5, 33]) s.box('stone', u - 1.4, u + 1.4, 0.03, 0.05, -2.9, -1.1, L(rgb(62, 60, 58)));
    for (const u of [5.5, 12, 38.6, 46]) { const q = s.xz(u, -1.9); k.tube('conc', q[0], q[1], 0.5, 0, 0.62, L(rgb(120, 116, 108)), 14), ball(k, 'conc', [q[0], 0.66, q[1]], 0.3, L(rgb(70, 60, 48)), 8), k.shrub(q[0], 0.55, q[1], 0.58, Math.round(u * 9)); }
    for (const u of [14, 31.5]) { s.wire('metal', [[u, 0.9, 0.3], [u, 0.9 - drop, 0.5 + n * 0.34]], 0.05, L(STEEL)); for (const t of [0, 1]) s.wire('metal', [[u, t ? -drop : 0, t ? 0.45 + n * 0.34 : 0.35], [u, (t ? -drop : 0) + 0.9, t ? 0.45 + n * 0.34 : 0.35]], 0.05, L(STEEL)); }
    for (const f of hf) camera(f, 1.2, 4.4, 0.06), camera(f, f.len - 1.2, 4.4, 0.06);
    for (const f of F) for (let u = 2; u < f.len; u += 10) f.wash(u, u + 5, 0.05, 6, 0.05 - 1.3, rgb(46, 40, 30));
  });
  // ---- towards 종로: granite, a strip of trees in boxes, bollards
  yard(p, -2, U + 4, -V - 7.5, -V - 0.5, land, rgb(146, 143, 136), { band: 6, slab: 0.9 });
  drape(k, land, () => { for (const [i, u] of [3, 15, 27, 39, 50].entries()) { const q = p.xz(u, -V - 6); boxTree(k, q[0], q[1], 7.5 + (i % 3) * 0.7, 30 + i); } k.detail(() => bollards(k, p.xz(-1.5, -V - 2), p.xz(-1.5, 2), 9)); });
}

/** The garden: a little theatre in a curved wall, a white kiosk, maples, pines and hedges, lanterns along the walk. */
export function seorinGarden(k: Kit) {
  const p = new Plan(k, SW, SE), land = landOf('seorin', SEORIN_ON), R = rng(41), G0 = 13.2, G1 = 35.5;
  green(p, -1, 56, G0, G1, land, 9, { shrubs: 70, r: 0.6 });
  // the walk through it and the round floor of the theatre
  yard(p, -1, 56, 22.6, 25, land, rgb(164, 158, 146), { slab: 0.6, y: 0.14 }), yard(p, 30.4, 32.8, G0, G1, land, rgb(164, 158, 146), { slab: 0.6, y: 0.15 });
  const c = p.xz(11, 20), r = 8.6, yc = land(c[0], c[1]), at = (q: number, a: number): V2 => p.xz(11 + Math.cos(a) * q, 20 + Math.sin(a) * q), N = 18;
  k.cap('stone', Array.from({ length: 28 }, (_, i) => at(r, (i / 28) * 6.2832)), yc + 0.2, L(rgb(186, 182, 172), 0.8, 0.8));
  for (let i = 0; i < N; i++) {
    const a = 3.0 + (i / N) * 3.5, b = 3.0 + ((i + 1) / N) * 3.5;
    const inn = new Face(k, at(r, a), at(r, b)), out = new Face(k, at(r + 0.5, b), at(r + 0.5, a));
    for (const f of [inn, out]) f.rect('stone', 0, f.len, yc - 1.2, yc + 2.9, 0, L(rgb(158, 146, 124), 0.9, 0.55, 2));
    k.cap('stone', [at(r - 0.06, a), at(r - 0.06, b), at(r + 0.56, b), at(r + 0.56, a)], yc + 2.95, L(rgb(178, 172, 160), 1, 0));
    // three rows of seats
    for (let j = 0; j < 3; j++) { const q = r - 0.7 - j * 0.75, f = new Face(k, at(q, a), at(q, b)); f.rect('stone', 0, f.len, yc + 0.2, yc + 1.4 - j * 0.4, 0, L(rgb(170, 164, 152), 1, 0)), k.cap('stone', [at(q, a), at(q, b), at(q + 0.75, b), at(q + 0.75, a)], yc + 1.4 - j * 0.4, L(rgb(184, 178, 166), 1, 0)); }
    if (i % 3 === 1) k.detail(() => inn.wash(0, inn.len, yc + 1.4, yc + 2.8, 0.03, rgb(120, 96, 60)));
  }
  // the kiosk: a white slab on steel posts over a counter of glass
  const kp = new Plan(k, p.xz(36, 30.6), p.xz(46, 30.6)), yk = land(...p.xz(41, 29));
  drape(k, yk, () => {
    k.block('metal', kp.rect(-0.8, 10.8, -4.2, 0.9), 3.1, 3.4, L(rgb(206, 206, 200), 1.5, 1.5), true); k.block('stone', kp.rect(-0.4, 10.4, -3.8, 0.3), -0.6, 0.12, L(GRANITE, 1, 0.6));
    for (const [i, f] of k.faces(kp.rect(0.4, 9.6, -3.4, -0.4)).entries()) { curtain(f, 0, f.len, 0.12, 3.1, 0, { w: 1.5, h: 2.98, col: rgb(120, 140, 140), fin: [0.06, 0.08], use: 2 }); if (i % 2 === 0) downlights(f, 0.5, f.len - 0.5, 0.15, 0.6, 3.1, 5, 1); }
  });
  drape(k, land, () => {
    for (let i = 0; i < 26; i++) {
      const u = 1 + R() * 54, v = G0 + 1 + R() * (G1 - G0 - 2);
      if (Math.hypot(u - 11, v - 20) < r + 2 || (v > 21.4 && v < 26) || Math.abs(u - 31.6) < 2.2 || (u > 34 && u < 48 && v > 25)) continue;
      const q = p.xz(u, v); i % 4 === 1 ? k.pine(q[0], 0.05, q[1], 7 + 2.5 * R(), 60 + i) : tree(k, q[0], q[1], 6.5 + 4 * R(), 60 + i, { y: 0.05 });
    }
    k.detail(() => { for (const u of [22, 27, 36, 43, 50]) bench(k, p.xz(u, 26), p.xz(u + 1.9, 26), { wood: true }); for (const u of [24.6, 40, 53]) post(k, ...p.xz(u, 22), 4, p.yaw + 1.57, { twin: true }); poles(k, p.xz(25, 31.5), p.xz(28, 31.5), 3, 9); });
  });
  bed(k, p.rect(50, 55, 12.4, 16), { seed: 8, pines: [6, 5], h: 0.35 }), void cap3;
}
