// The garden before the store on 국제금융로 and the plaza at its corner: the sunk square with its waves of black and white stone, two
// glass roofs over the ways down to the lower floors and the passage to the station, beds under trees, clipped hedges along the
// kerb, banner posts in red; round the corner the leaning red masts, curved seats, the long wall with the pine, the silver drop,
// the three red air pipes; on the apartments' side the cars' ramp under its flat roof and the avenue of trees.
import { disc, guest, I } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { bike, tree } from '../itaewon/extras';
import { DARK, L, Plan } from './parts';
import { bed, bench, bollards, paving, post } from './street';
import { both, glassRail, plan, q3, RED, rod } from './storeparts';

const red = L(RED), STONE = rgb(112, 108, 102), DSTONE = rgb(96, 94, 92), SOIL = L(rgb(76, 62, 44));
const PATCH = [rgb(146, 146, 146), rgb(160, 158, 154), rgb(132, 134, 138), rgb(158, 134, 120), rgb(128, 136, 150), rgb(168, 156, 132)];
/** Slabs with odd ones of other colours among them, as the plaza has. */
function quilt(k: Kit, p: Plan, u0: number, u1: number, v0: number, v1: number, seed: number, n: number) {
  paving(k, p.rect(u0, u1, v0, v1), STONE, 0.3);
  const R = rng(seed);
  k.detail(() => { for (let i = 0; i < n; i++) { const u = u0 + 0.3 * Math.floor((R() * (u1 - u0 - 0.6)) / 0.3), v = v0 + 0.3 * Math.floor((R() * (v1 - v0 - 0.6)) / 0.3); k.cap('stone', p.rect(u + 0.01, u + 0.29, v + 0.01, v + 0.59), 0.034, L(PATCH[i % 6], 0, 0)); } });
}
/** A bed of earth and shrubs with a low kerb and trees in it. */
function grove(k: Kit, p: Plan, r: [number, number, number, number], trees: V2[], seed: number, h = 5.4, col = STONE) {
  const [u0, u1, v0, v1] = r, R = rng(seed);
  k.ring('stone', p.rect(u0, u1, v0, v1), -0.2, 0.3, L(col, 1.5, 0)), k.cap('stone', p.rect(u0, u1, v0, v1), 0.3, L(shade(col, 1.06), 1.5, 0), false, [p.rect(u0 + 0.2, u1 - 0.2, v0 + 0.2, v1 - 0.2)]), k.cap('conc', p.rect(u0 + 0.2, u1 - 0.2, v0 + 0.2, v1 - 0.2), 0.26, SOIL);
  trees.forEach(([u, v], i) => tree(k, ...p.p(u, 0.2, v), h * (0.85 + 0.3 * R()), seed + i, h * 0.24));
  k.detail(() => {
    const n = Math.round((u1 - u0) * (v1 - v0) * 0.36);
    for (let i = 0; i < n; i++) { const q = p.p(u0 + 0.6 + R() * (u1 - u0 - 1.2), 0.2, v0 + 0.6 + R() * (v1 - v0 - 1.2)); k.shrub(q[0], q[1], q[2], 0.26 + 0.24 * R(), seed * 17 + i); }
    // three stakes to each tree
    for (const [u, v] of trees) for (const w of [0.5, 2.6, 4.7]) k.bar('conc', p.p(u + Math.cos(w) * 0.9, 0.2, v + Math.sin(w) * 0.9), p.p(u + Math.cos(w) * 0.1, 1.9, v + Math.sin(w) * 0.1), 0.06, 0.06, L(rgb(122, 104, 82)));
  });
}
/** A clipped hedge in a stone trough. */
function hedge(k: Kit, p: Plan, u0: number, u1: number, v0: number, v1: number, seed: number) {
  k.ring('stone', p.rect(u0, u1, v0, v1), -0.2, 0.32, L(STONE, 1.5, 0)), k.cap('conc', p.rect(u0, u1, v0, v1), 0.3, SOIL);
  k.detail(() => { const R = rng(seed), n = Math.round((v1 - v0) / 0.95); for (let i = 0; i < n; i++) for (const u of [u0 + 0.6, u1 - 0.6]) k.shrub(...p.p(u, 0.2, v0 + 0.3 + ((i + 0.3 * R()) * (v1 - v0 - 0.6)) / n), 0.66 + 0.1 * R(), seed * 7 + i * 2 + Math.round(u)); });
}
/** A red post, straight or leaning, with a long cloth on it or not. */
function mast(k: Kit, p: Plan, u: number, v: number, h: number, o: { lean?: V2; r?: number; cloth?: string } = {}) {
  const [a, b] = o.lean ?? [0, 0], top = p.p(u + a, h, v + b); rod(k, p.p(u, 0, v), top, o.r ?? 0.09, red, 9); k.detail(() => { const q = p.p(u, 0, v); k.tube('stone', q[0], q[2], (o.r ?? 0.09) * 2.4, 0, 0.1, L(DSTONE), 12); });
  if (o.cloth) { const f = new Face(k, p.xz(u + 0.14, v), p.xz(u + 0.94, v)), g = new Face(k, p.xz(u + 0.94, v), p.xz(u + 0.14, v)); for (const q of [f, g]) q.pic(o.cloth, 0, 0.8, h - 2.5, h - 0.5, 0.01, 0.1, 0.1); k.detail(() => { for (const y of [h - 0.48, h - 2.52]) k.bar('metal', p.p(u, y, v), p.p(u + 0.98, y, v), 0.04, 0.04, L(DARK)); }); }
}
/** A roof of glass on white posts over a way down: moving stairs beside a stair, glass round it, the board over the mouth. `v0`: its mouth, `s`: the way it goes down. */
function wayDown(k: Kit, p: Plan, u0: number, u1: number, v0: number, s: 1 | -1, len: number, id: 'yeouido_way_station' | 'yeouido_way_food') {
  const w = L(rgb(196, 199, 198)), v1 = v0 + s * len, y = 3.3, V = (e: number) => v0 + s * e, yaw = p.yaw;
  k.cap('stone', p.rect(u0 - 0.3, u1 + 0.3, Math.min(v0, v1) - 0.3, Math.max(v0, v1) + 0.3), 0.045, L(rgb(132, 130, 126), 0.6, 0.6));
  // (the ground cannot be cut: the shared well is drawn on its lid, kit.ts `pit`)
  const a = s > 0 ? p.xz(u1 - 0.25, V(1.8)) : p.xz(u0 + 0.25, V(1.8)), b = s > 0 ? p.xz(u0 + 0.25, V(1.8)) : p.xz(u1 - 0.25, V(1.8)), W = u1 - u0 - 0.5, D = len - 2.1, n: V3 = [-(p.xz(0, 1)[0] - p.xz(0, 0)[0]) * s, 0, -(p.xz(0, 1)[1] - p.xz(0, 0)[1]) * s], A: V3 = [a[0], 0.06, a[1]], B: V3 = [b[0], 0.06, b[1]], C: V3 = [b[0] - n[0] * D, 0.06, b[1] - n[2] * D], E: V3 = [a[0] - n[0] * D, 0.06, a[1] - n[2] * D];
  const up = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) > 0, T = (x: number): number => x, look = { col: rgb(188, 184, 176), aux: [W, D, 0] as V3 };
  const e = n[2] * (A[0] - B[0]) - n[0] * (A[2] - B[2]) > 0 ? [W, 0] : [0, W];
  const UA: V2 = [T(e[0]), 0], UB: V2 = [e[1], 0], UC: V2 = [e[1], D], UE: V2 = [e[0], D];
  if (up) k.tri('pit', A, B, C, look, [UA, UB, UC], [n, n, n]), k.tri('pit', A, C, E, look, [UA, UC, UE], [n, n, n]); else k.tri('pit', A, C, B, look, [UA, UC, UB], [n, n, n]), k.tri('pit', A, E, C, look, [UA, UE, UC], [n, n, n]);
  for (const u of [u0, u1]) for (let i = 0; i <= 3; i++) { const q = p.p(u, 0, V((i * len) / 3)); k.box('metal', q[0], 0, q[2], 0.09, y, 0.09, yaw, w); }
  for (const u of [u0, u1]) k.bar('metal', p.p(u, y + 0.12, V(-0.9)), p.p(u, y + 0.12, V(len + 0.5)), 0.2, 0.3, w);
  for (const [h, n, c] of [[0.4, 1, rgb(146, 164, 162)], [0.37, -1, rgb(186, 196, 194)]] as const) q3(k, 'metal', p.p(u0 - 0.5, y + h, V(-1)), p.p(u1 + 0.5, y + h, V(-1)), p.p(u1 + 0.5, y + h, V(len + 0.6)), p.p(u0 - 0.5, y + h, V(len + 0.6)), [0, n, 0], L(c, 1.3, 1.9));
  for (let i = 0; i <= 6; i++) k.bar('metal', p.p(u0 - 0.4, y + 0.3, V(-0.8 + (i * (len + 1.2)) / 6)), p.p(u1 + 0.4, y + 0.3, V(-0.8 + (i * (len + 1.2)) / 6)), 0.08, 0.14, w);
  // glass at both flanks and the back
  for (const [q, r] of [[[u0, V(1.2)], [u0, V(len)]], [[u1, V(1.2)], [u1, V(len)]], [[u0, V(len)], [u1, V(len)]]] as [V2, V2][]) both(k, 'pane', p.p(q[0], 0.1, q[1]), p.p(r[0], 0.1, r[1]), p.p(r[0], y - 0.5, r[1]), p.p(q[0], y - 0.5, q[1]), { col: [1, 1, 1], aux: [0.14, 1, 0] });
  k.detail(() => {
    for (const u of [u0 + 0.25, (u0 + u1) / 2, u1 - 0.25]) k.bar('metal', p.p(u, 1, V(1.5)), p.p(u, 1, V(len - 0.4)), 0.06, 0.06, L(rgb(180, 183, 184)));
    for (const u of [u0, u1]) k.bar('metal', p.p(u, y - 0.45, V(1.2)), p.p(u, y - 0.45, V(len)), 0.06, 0.06, w);
    for (let i = 0; i < 3; i++) disc(k, p.p((u0 + u1) / 2, y + 0.2, V(1 + i * len * 0.3)), 0.12, I(rgb(255, 244, 222), 0.2, 3), 8);
    k.bar('stone', p.p(u0 + 0.3, 0.05, V(1.25)), p.p(u1 - 0.3, 0.05, V(1.25)), 0.5, 0.03, L(rgb(190, 150, 62), 0.3, 0.3));
  });
  const f = s > 0 ? p.face(u1, v0 - 0.9, u0, v0 - 0.9) : p.face(u0, v0 + 0.9, u1, v0 + 0.9); f.box('metal', 0.1, f.len - 0.1, y - 0.42, y + 0.02, -0.08, 0.04, L(rgb(46, 50, 54)), true), f.letters(id, f.len / 2, y - 0.31, 0.22, { col: rgb(226, 226, 220), d: 0.045, t: 0.015, day: 0.35, night: 1.5, fit: f.len - 0.8 });
}

export function storeYard(k: Kit) {
  const p = plan(k), R = rng(88), yaw = p.yaw;
  // ---- the ground: warm grey slabs by the wall, pale strips, the walk before the kerb is the map's
  quilt(k, p, -23.4, 2.4, -14, 124, 7, 520);
  // ---- the sunk square: a kerb of dark stone, waves in black and white on its floor, glass round it (u -14 .. -3.6, v 45 .. 59)
  {
    const o: V2[] = [[-3.6, 44.6], [-3.6, 59.4], [-14, 56.6], [-14, 47.4]], i: V2[] = [[-4, 45.1], [-4, 58.9], [-13.6, 56.2], [-13.6, 47.8]], M = (r: V2[]) => r.map(([u, v]) => p.xz(u, v));
    k.ring('stone', M(o), 0, 0.5, L(DSTONE, 1.2, 0)), k.cap('stone', M(o), 0.5, L(shade(DSTONE, 1.1), 1.2, 0), false, [M(i)]), k.ring('stone', M(i).reverse(), 0.03, 0.5, L(DSTONE, 1.2, 0)), k.cap('stone', M(i), 0.04, L(rgb(184, 183, 178), 0.4, 0.4));
    k.detail(() => {
      for (let j = 0; j < 9; j++) { // (each wave a ribbon across the floor)
        const at = (t: number, d: number): V3 => { const u = -4 - 9.6 * t, half = 6.9 - 2.7 * t, v = 52 - half + ((j + 0.7) / 9.4) * 2 * half + 0.85 * Math.sin(t * 7.5 + j * 0.55); return p.p(u, 0.05, Math.max(52 - half, Math.min(52 + half, v + d))); };
        for (let t = 0; t < 18; t++) { const w = (0.16 + 0.14 * Math.sin(j + t * 0.4)) * 1.3; q3(k, 'stone', at(t / 18, -w), at((t + 1) / 18, -w), at((t + 1) / 18, w), at(t / 18, w), [0, 1, 0], L(rgb(46, 46, 48))); }
      }
      bench(k, p.xz(-5, 47.5), p.xz(-5, 56.5), { col: rgb(188, 186, 180), w: 0.6, h: 0.42 });
      for (let j = 0; j < 4; j++) guest(k, ...p.p(-7 - j * 1.6, 0.05, 48.5 + R() * 7), R() * 6.28, false, rgb(80 + R() * 100, 76 + R() * 90, 80 + R() * 80), rgb(28, 24, 22), -1);
    });
    const q = o.map(([u, v]) => p.p(u, 0.5, v)); glassRail(k, [p.p(-8.2, 0.5, 46.1), q[0], q[1], q[2], q[3], p.p(-11, 0.5, 46.6)], 1.05, rgb(70, 74, 76));
  }
  // ---- the two ways down and the cube of pale stone with the lift
  wayDown(k, p, -17.6, -13, 26.5, 1, 11, 'yeouido_way_station'), wayDown(k, p, -17.6, -13, 80.5, -1, 11.5, 'yeouido_way_food');
  {
    const r = p.rect(-13.2, -9.9, 62.2, 65.6); k.block('stone', r, 0, 3.7, L(rgb(178, 170, 156), 1.1, 0.6)); const f = p.face(-13.2, 62.2, -9.9, 62.2), g = new Face(k, f.b, f.a);
    g.box('metal', 0.95, 2.35, 0.05, 2.3, 0.01, 0.06, L(rgb(168, 172, 174))), g.box('metal', 1.63, 1.67, 0.05, 2.25, 0.06, 0.075, L(DARK)), g.box('metal', 0.85, 2.45, 2.3, 2.42, 0, 0.1, L(DARK)); k.detail(() => { g.box('face', 1.3, 2, 2.6, 2.95, 0.01, 0.05, { col: rgb(56, 84, 122), aux: [0.3, 1, 0] }), g.box('metal', 2.65, 2.78, 1, 1.3, 0, 0.04, L(rgb(190, 190, 186))); });
  }
  // ---- beds and trees: two with maples, a long one round the roof of the ramp to the lower shops, hedges by the kerb
  grove(k, p, [-12.6, -3.4, 15, 35.6], [[-9.5, 18], [-6, 21.5], [-10, 25], [-6, 28.5], [-9.5, 32.5]], 501, 5.2), grove(k, p, [-12.6, -3.4, 69, 83], [[-9.6, 72], [-6.2, 75.6], [-9.8, 79.6]], 521, 5.2), grove(k, p, [-16.4, -3.6, 86, 120.6], [], 541);
  for (const v of [88.5, 101, 112.5, 119]) tree(k, ...p.p(-14.6, 0.2, v), 5.6, 560 + Math.round(v), 1.4); for (const v of [90, 96, 107, 117.5]) tree(k, ...p.p(-5, 0.2, v), 4.8, 580 + Math.round(v), 1.2);
  grove(k, p, [-15.4, -3.4, -12.5, 11.6], [[-12.6, -9], [-6.4, -6], [-12.2, -1.5], [-6.2, 2.5], [-12.4, 7]], 601, 5.4);
  for (const [a, b] of [[-13.5, 14], [17, 43.5], [60.5, 84], [87, 104], [107, 121.5]]) hedge(k, p, -22.9, -20.7, a, b, 620 + a);
  // the grey slab over the ramp inside the long bed, its slit of light, air grilles on top
  k.block('conc', p.rect(-11.6, -7, 91, 117), 0.3, 1.5, L(rgb(166, 165, 160), 3, 0)), k.detail(() => { const f = p.face(-11.6, 91, -11.6, 117); f.rect('metal', 1, 25, 0.5, 1.2, 0.01, L(rgb(70, 74, 76), 0, 0.14)); for (let i = 0; i < 4; i++) k.block('metal', p.rect(-10.6, -8, 93 + i * 6, 97 + i * 6), 1.5, 1.62, L(rgb(120, 124, 126), 0.12, 0.12)); });
  // two tall pointed conifers by the cube
  for (const [u, v, h] of [[-8.2, 66.8, 8.6], [-10.6, 67.8, 5.4], [-7.6, 37.8, 7]] as const) { const q = p.p(u, 0, v); k.bar('conc', q, [q[0], h * 0.9, q[2]], 0.2, 0.2, L(rgb(84, 72, 60))); for (let i = 0; i < 9; i++) k.shrub(q[0], 0.25 + i * h * 0.1, q[2], h * 0.135 * (1 - i * 0.085), 660 + i + Math.round(h)); k.ring('stone', [p.xz(u - 1.2, v - 1.2), p.xz(u + 1.2, v - 1.2), p.xz(u + 1.2, v + 1.2), p.xz(u - 1.2, v + 1.2)], 0, 0.3, L(STONE, 1.2, 0)), k.cap('conc', p.rect(u - 1.2, u + 1.2, v - 1.2, v + 1.2), 0.28, SOIL); }
  // ---- red posts with long cloths before the doors, red markers along the walk
  for (const [u, v] of [[-2.2, 41], [-2.6, 42.2], [-2.2, 47.4], [-2.2, 56.6], [-2.6, 61.8], [-2.2, 63]]) mast(k, p, u, v, 5.6, { cloth: 'store_cloth', r: 0.085 });
  for (const [u, v] of [[-18.9, 14], [-19.2, 15.2], [-18.6, 40.5], [-18.9, 43.8], [-18.9, 61], [-19.2, 84.6], [-18.9, 105.5], [-16.9, -13.2]]) mast(k, p, u, v, 4.6, { r: 0.1 });
  for (const v of [6, 30, 54, 74, 98, 119]) { const q = p.xz(-19.3, v); post(k, q[0], q[1], 6.2, yaw + 1.57, { col: rgb(74, 78, 82) }); }
  k.detail(() => {
    for (const v of [-4, 20, 74, 96, 110]) bench(k, p.xz(-17.2, v - 1), p.xz(-17.2, v + 1), { wood: true }); for (const v of [38.6, 65.8]) bench(k, p.xz(-2.2, v), p.xz(-2.2, v + 2.6), { col: rgb(188, 186, 180), w: 0.6 });
    // a stand of bicycles, the bins, the walkers
    for (let i = 0; i < 7; i++) bike(k, ...p.p(-18.4, 0.03, 87.5 + i * 0.62), yaw + 0.05, [rgb(70, 120, 84), rgb(150, 152, 150), rgb(60, 66, 76)][i % 3]);
    for (const v of [44.2, 60]) { const q = p.xz(-15.6, v); k.box('metal', q[0], 0, q[1], 0.28, 0.95, 0.24, yaw, L(rgb(96, 100, 102))), k.box('metal', q[0], 0.7, q[1], 0.29, 0.14, 0.12, yaw, L(DARK)); }
    for (let i = 0; i < 9; i++) guest(k, ...p.p(i % 2 ? -0.4 + R() * 1.5 : -18 + R() * 1.2, 0.03, -10 + i * 14 + R() * 5), R() * 6.28, false, rgb(60 + R() * 120, 60 + R() * 100, 66 + R() * 90), rgb(28, 24, 22), -1);
    bollards(k, p.xz(-19.8, 45), p.xz(-19.8, 59), 9, 0.07, 0.8);
  });
}

/** The plaza between the store's end and the hotel, on both sides, and the apartments' side with the ramp. */
export function storePlaza(k: Kit) {
  const p = plan(k), R = rng(99), yaw = p.yaw, M = (r: V2[]) => r.map(([u, v]) => p.xz(u, v));
  quilt(k, p, -22, 13.4, 124, 161, 17, 1100), quilt(k, p, 79.5, 122, 136.6, 172, 19, 900), quilt(k, p, 13.4, 79.5, 136.2, 140, 21, 60), quilt(k, p, 105, 122, -14, 136.6, 23, 420);
  const blob = (u: number, v: number, a: number, b: number, t: number, n = 22): V2[] => Array.from({ length: n }, (_, i) => { const w = (i / n) * 6.28319, x = a * Math.cos(w) * (1 + 0.1 * Math.cos(2 * w)), y = b * Math.sin(w); return p.xz(u + x * Math.cos(t) - y * Math.sin(t), v + x * Math.sin(t) + y * Math.cos(t)); });
  // ---- the corner by 국제금융로: three red masts leaning together, flower beds, curved white seats, the wall with the name and its pine
  for (const [u, v, a, b, h] of [[-9, 137, 0.9, 0.5, 9.4], [-8.3, 137.7, -0.4, -0.5, 8.2], [-9.8, 138.1, -0.2, 0.7, 8.6]]) mast(k, p, u, v, h, { lean: [a, b], r: 0.24 });
  bed(k, blob(-8.8, 137.6, 4.4, 2.7, 0.5), { seed: 801, h: 0.3, dense: 1.5, col: rgb(128, 120, 112) });
  bed(k, blob(0, 129.5, 3.6, 1.5, 1.45), { seed: 811, h: 0.42, dense: 1.3 });
  for (const [u, v, r, a0, a1] of [[-15, 130, 4.6, -0.6, 1.5], [-15, 130, 6.9, -0.3, 1.3], [-16, 143.5, 4.2, 2.3, 4.5]]) { const n = 10; for (let i = 0; i < n; i++) { const A = a0 + ((a1 - a0) * i) / n, B = a0 + ((a1 - a0) * (i + 1)) / n, q = (w: number, e: number): V2 => p.xz(u + Math.cos(w) * (r + e), v + Math.sin(w) * (r + e)); k.block('stone', [q(A, 0), q(B, 0), q(B, 0.6), q(A, 0.6)], 0.03, 0.46, L(rgb(190, 188, 182), 0, 0)); } }
  const wall: V2[] = [[3, 142.2], [5.8, 142], [8.6, 143.2], [10.8, 145.4], [11.9, 148.2], [12, 158], [9.5, 158], [3, 153], [1.2, 148]], W = M(wall);
  k.ring('stone', W, 0, 1.25, L(rgb(122, 121, 118), 1.3, 0.6)), k.cap('stone', W, 1.25, L(rgb(134, 133, 130), 1.3, 0), false, [M(wall.map(([u, v]) => [7 + (u - 7) * 0.9, 149.6 + (v - 149.6) * 0.92]))]), k.cap('conc', M(wall.map(([u, v]) => [7 + (u - 7) * 0.9, 149.6 + (v - 149.6) * 0.92])), 1.2, SOIL);
  k.pine(...p.p(7, 1.2, 148.8), 11.5, 88);
  k.detail(() => { for (let i = 0; i < 36; i++) { const a = R() * 6.28, q = p.p(7 + Math.cos(a) * 3.4 * R(), 1.15, 149.4 + Math.sin(a) * 6 * R()); k.shrub(q[0], q[1], q[2], 0.45 + 0.2 * R(), 840 + i); } });
  { const g = p.face(1.5, 147.2, 6.6, 155.6), q = (g.n[0] * p.t[0] + g.n[1] * p.t[1]) < 0 ? g : p.face(6.6, 155.6, 1.5, 147.2); q.letters('yeouido_maru', q.len / 2, 1.28, 1.7, { col: rgb(212, 212, 208), d: 0.1, t: 0.3, day: 0.06, night: 1.6, side: rgb(168, 168, 164), fit: q.len - 0.8 }); }
  for (const [u, v] of [[-3, 133.6], [-4, 134.4], [-2.2, 141.4], [-12.6, 126.2], [-18, 150]]) mast(k, p, u, v, 5.6, { cloth: 'store_cloth', r: 0.085 });
  grove(k, p, [-21, -14.4, 147, 158], [[-18.6, 150], [-16.6, 155]], 861, 5), hedge(k, p, -22.9, -20.7, 124, 141, 871);
  // ---- the other corner: wavy beds with pines, the silver drop between two red blades, three red pipes that bring air down
  const beds: [number, number, number, number, number, number[]][] = [[100, 158.5, 6, 3.4, 0.5, [5.4, 4.6]], [111.5, 151, 5, 2.6, 1.2, [5, 4.2]], [112, 163.5, 5, 2.8, -0.5, [4.6, 5.2]], [89.5, 165.5, 5.4, 2.6, 0.3, []], [113, 131.5, 3.4, 5.6, 0.1, [4.8, 4.2]]];
  beds.forEach(([u, v, a, b, t, pines], i) => bed(k, blob(u, v, a, b, t), { seed: 881 + i * 9, h: 0.55, pines, dense: 0.9, col: rgb(176, 168, 152) }));
  {
    const c = p.p(109.5, 0, 142), n = 20, m = 12, prof = (t: number): [number, number] => { const w = t * Math.PI; return [1.45 * Math.sin(w) * (1 - 0.42 * t * t), 0.25 + 3.9 * (1 - Math.cos(w)) / 2]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const P = (a: number, b: number): V3 => { const [r, y] = prof(b / m), w = (a / n) * 6.28319; return [c[0] + r * Math.cos(w) + 0.32 * (y / 4) ** 2, y, c[2] + r * Math.sin(w)]; }, N = (a: number, b: number): V3 => { const w = (a / n) * 6.28319, [r0, y0] = prof(Math.max(0, b - 0.2) / m), [r1, y1] = prof(Math.min(m, b + 0.2) / m), d = Math.hypot(r1 - r0, y1 - y0) || 1, h = (y1 - y0) / d; return [h * Math.cos(w), -(r1 - r0) / d, h * Math.sin(w)]; }; k.tri('glass', P(i + 1, j), P(i, j), P(i, j + 1), { col: rgb(196, 200, 203), aux: [0, 0, -1] }, [[0, 0], [0, 0], [0, 0]], [N(i + 1, j), N(i, j), N(i, j + 1)]), k.tri('glass', P(i + 1, j), P(i, j + 1), P(i + 1, j + 1), { col: rgb(196, 200, 203), aux: [0, 0, -1] }, [[0, 0], [0, 0], [0, 0]], [N(i + 1, j), N(i, j + 1), N(i + 1, j + 1)]); }
    k.box('metal', ...p.p(111.2, 0, 143), 0.24, 9.4, 0.5, yaw + 0.3, red), k.box('metal', ...p.p(110.9, 0, 140.8), 0.22, 7.2, 0.42, yaw - 0.2, red);
    k.block('stone', blob(110.2, 142, 3, 2.6, 0), 0.03, 0.24, L(rgb(120, 118, 114), 1, 0));
  }
  for (let i = 0; i < 3; i++) { // (bent over at the head, their mouths dark)
    const u = 81.8 + i * 2.5, v = 146.2, q = p.p(u, 0, v); k.tube('metal', q[0], q[2], 1.02, 0, 3.2, red, 20);
    for (let j = 0; j < 5; j++) { const P = (t: number): V3 => p.p(u, 3.2 + 1.3 * Math.sin(t), v + 1.3 - 1.3 * Math.cos(t)); rod(k, P((j * Math.PI) / 10), P(((j + 1.15) * Math.PI) / 10), 1.02, red, 18); }
    const a = p.p(u, 4.5, v + 1.3), b = p.p(u, 4.5, v + 2); rod(k, a, b, 1.02, red, 20); const f = p.face(u - 1, v + 2.02, u + 1, v + 2.02); f.plate('metal', Array.from({ length: 20 }, (_, n) => [1 + 0.94 * Math.cos(n * 0.314), 4.5 + 0.94 * Math.sin(n * 0.314)] as V2), 0, 0.01, L(rgb(40, 32, 32), 0.16, 0.16)), f.plate('metal', Array.from({ length: 20 }, (_, n) => [1 + 1.02 * Math.cos(n * 0.314), 4.5 + 1.02 * Math.sin(n * 0.314)] as V2), -0.02, 0, red);
  }
  // ---- the apartments' side: the ramp for cars down under a flat dark roof with walls of glass, then open between low walls; trees along the walk
  const pv: V2[] = Array.from({ length: 12 }, (_, i) => [120.6, -9 + i * 11.8] as V2).filter(([, v]) => v < 60 || v > 108); pv.forEach(([u, v], i) => { tree(k, ...p.p(u, 0.05, v), 6.4 + (i % 3) * 0.5, 940 + i, 1.5); k.ring('stone', p.rect(u - 0.8, u + 0.8, v - 0.8, v + 0.8), 0, 0.1, L(DSTONE, 0.8, 0)), k.cap('conc', p.rect(u - 0.75, u + 0.75, v - 0.75, v + 0.75), 0.08, SOIL); });
  {
    const a = 114.6, b = 121.4, v0 = 64, v1 = 104, wl = L(rgb(150, 150, 146), 3, 0);
    for (const u of [a, b - 0.35]) k.block('conc', p.rect(u, u + 0.35, v0, v1), 0, 1.1, wl); k.block('conc', p.rect(a, b, v0, v0 + 0.35), 0, 1.1, wl);
    k.cap('conc', p.rect(a + 0.35, b - 0.35, v0, v1), 0.05, L(rgb(70, 72, 74), 0.5, 0)), k.block('metal', p.rect(a - 0.4, b + 0.4, v0 - 0.4, 88), 3.1, 3.45, L(rgb(64, 68, 72), 2, 2), true);
    for (const u of [a + 0.17, b - 0.17]) for (let v = v0 + 0.4; v < 88; v += 5.8) { const q = p.p(u, 1.1, v); k.box('metal', q[0], 1.1, q[2], 0.1, 2, 0.1, yaw, L(rgb(64, 68, 72))); }
    for (const u of [a + 0.17, b - 0.17]) both(k, 'pane', p.p(u, 1.1, v0), p.p(u, 1.1, 88), p.p(u, 3.1, 88), p.p(u, 3.1, v0), { col: [1, 1, 1], aux: [0.25, 1.1, 0] });
    { const f = p.face(a + 0.35, 72, b - 0.35, 72); f.rect('inn', 0, f.len, 0.05, 3.1, 0, I(rgb(30, 31, 33), 5)); }
    k.detail(() => {
      for (let v = 90; v < v1; v += 2.6) k.cap('conc', p.rect(a + 2.2, a + 4.4, v, v + 1.2), 0.056, L(rgb(190, 190, 184)));
      const f = p.face(a, 88.42, b, 88.42); f.box('metal', 1.6, f.len - 1.6, 2.35, 3, 0, 0.12, L(rgb(44, 72, 112))), f.letters('yeouido_park', f.len / 2, 2.5, 0.34, { col: rgb(226, 228, 228), d: 0.13, t: 0.02, day: 0.35, night: 1.5 }); for (const u of [1.1, f.len - 1.1]) f.box('lamp', u - 0.3, u + 0.3, 2.98, 3.05, -0.8, -0.6, L(rgb(255, 244, 220)), true);
      const q = p.p(a + 0.9, 0, 101), e = p.p(a + 0.9, 1, 101), g = p.p(a + 5.6, 1.1, 101); k.box('metal', q[0], 0, q[2], 0.2, 1.1, 0.2, yaw, L(rgb(196, 160, 60))), k.bar('metal', e, g, 0.07, 0.1, L(rgb(206, 204, 198))); for (let i = 0; i < 4; i++) { const t = 0.15 + i * 0.22, w = (x: number): V3 => [e[0] + (g[0] - e[0]) * x, e[1] + (g[1] - e[1]) * x + 0.002, e[2] + (g[2] - e[2]) * x]; k.bar('metal', w(t), w(t + 0.1), 0.075, 0.106, red); }
    });
  }
  // a crossing painted over the drive, the yellow studs of the guide for the blind along the wall and to the doors
  for (const v of [30.7, 115.9]) for (let i = 0; i < 6; i++) k.cap('stone', p.rect(106.6 + i * 0.95, 107.15 + i * 0.95, v - 2.4, v + 2.4), 0.05, L(rgb(190, 190, 184)));
  for (const [a, b, c, d] of [[110.9, 111.5, -12, 134], [104.9, 110.9, 51.7, 52.3]]) k.cap('stone', p.rect(a, b, c, d), 0.045, L(rgb(178, 146, 66), 0.3, 0.3));
  for (const v of [-4, 22, 48, 112]) { const q = p.xz(112.2, v); post(k, q[0], q[1], 6.2, yaw, { col: rgb(74, 78, 82) }); } for (const [u, v] of [[97.5, 149], [104.5, 166], [-5, 148.5], [-17, 135.5]]) { const q = p.xz(u, v); post(k, q[0], q[1], 5.2, yaw + 0.8, { col: rgb(74, 78, 82), twin: true }); }
  k.detail(() => {
    for (const [u, v] of [[107.5, 156.5], [95, 163.5], [118, 158]]) bench(k, p.xz(u, v), p.xz(u + 1.6, v + 1), { wood: true }); for (let i = 0; i < 12; i++) guest(k, ...p.p(i < 6 ? 84 + R() * 20 : -12 + R() * 22, 0.03, i < 6 ? 138 + R() * 14 : 132 + R() * 8), R() * 6.28, false, rgb(60 + R() * 120, 60 + R() * 100, 66 + R() * 90), rgb(28, 24, 22), -1);
    for (let v = -6; v < 130; v += 15) { bollards(k, p.xz(112.6, v), p.xz(112.6, v + 3), 3, 0.06, 0.8); }
  });
}
