// The water garden of the store's first floor: a white pool in two steps, over it a lobed basin at the height of the second floor with three
// slim trees, strings of water between them; beside it a disc on three posts with a tree of its own, from which water falls 12 m.
import { guest } from '../../indoors';
import { rgb, rng, type Kit, type Look, type V2, type V3 } from '../../kit';
import { FL, ov, POOLS } from './storefloors';
import { lit, P3, slim, WHITE, YAW } from './storein';
import { qd } from './storeparts';

const WATER: Look = { col: rgb(22, 27, 30), aux: [0.06, 0.5, 1] }, EARTH = lit(rgb(70, 60, 48), 0.8, 0.04);
/** A lobed outline round (o, v). */
const lobed = (o: number, v: number, a: number, b: number, n = 36, e = 0.08): V2[] => Array.from({ length: n }, (_, i) => { const w = (i / n) * 6.28319, q = 1 + e * Math.sin(w * 2 + 0.7) + e * 0.5 * Math.sin(w * 3 + o); return ov(o + a * q * Math.cos(w), v + b * q * Math.sin(w)); });
export function storeFall(k: Kit) {
  const R = rng(31), y = FL[0];
  const basin = (o: number, v: number, a: number, b: number, top: number, h: number, hang: boolean) => {
    const out = lobed(o, v, a, b), inn = lobed(o, v, a - 0.55, b - 0.55);
    if (!hang) { const seat = lobed(o, v, a + 0.75, b + 0.75); k.ring('inn', seat, y, y + 0.44, lit(WHITE, 0.8, 0.34)), k.cap('inn', seat, y + 0.44, lit(WHITE, 0.6, 0.4), false, [out]); }
    k.cap('inn', out, top, lit(WHITE, 0.5, 0.42), false, [inn]), k.cap('inn', inn, top - 0.22, WATER);
    for (const f of k.faces(inn)) f.rect('inn', 0, f.len, top - 0.24, top, 0, lit(WHITE, 0.8, 0.3));
    // (the basin in the air is dressed in white rods)
    const fs = k.faces(out); for (const f of fs) { if (!hang) { f.rect('inn', 0, f.len, top - h, top, 0, lit(WHITE, 0.8, 0.38)); continue; } const n = 4; for (let j = 0; j < n; j++) f.rect('inn', (f.len * j) / n, (f.len * (j + 1)) / n, top - h, top, 0, lit(j % 2 ? rgb(188, 187, 184) : WHITE, 0.8, j % 2 ? 0.28 : 0.44)); }
    if (hang) k.cap('inn', out, top - h, lit(WHITE, 1.3, 0.36), true);
  };
  const [[o, v, a, b], [o2, v2, a2, b2]] = POOLS;
  basin(o, v, a, b, y + 0.95, 0.95, false), basin(o2, v2, a2, b2, y + 0.8, 0.8, false);
  const B = FL[1] + 0.75; basin(-6.6, 99, 7, 3.9, B, 2.1, true);
  const D = FL[2] - 0.2, disc = lobed(9.3, 99.8, 4, 3.1, 30, 0.05); // (the disc: thin at its edge, deeper in the middle)
  { const low = lobed(9.3, 99.8, 1.8, 1.4, 30, 0.05); k.ring('inn', disc, D - 0.3, D, lit(WHITE, 0.7, 0.42)), k.cap('inn', disc, D, lit(WHITE, 0.5, 0.4)); disc.forEach((p, i) => { const q = disc[(i + 1) % 30], s = low[i], t = low[(i + 1) % 30]; qd(k, [p[0], D - 0.3, p[1]], [q[0], D - 0.3, q[1]], [t[0], D - 1.2, t[1]], [s[0], D - 1.2, s[1]], lit(WHITE, 1, 0.36)); }), k.cap('inn', low, D - 1.2, lit(WHITE, 1.1, 0.34), true), k.cap('inn', lobed(9.3, 99.8, 3.2, 2.4, 24, 0.05), D + 0.02, WATER); }
  for (const [p, q, r] of [[8.4, 99.4, 0.22], [10.2, 99.3, 0.22], [9.4, 100.9, 0.22]]) { const c = ov(p, q); k.tube('inn', c[0], c[1], r, y + 0.5, D - 1.1, lit(WHITE, 1, 0.4), 12); }
  for (const [p, q, r, h] of [[-4, 99, 0.55, B - 2.1], [-9.4, 97.6, 0.55, B - 2.1]]) { const c = ov(p, q); k.tube('inn', c[0], c[1], r, y, h, lit(WHITE, 1, 0.38), 16); }
  // green islands with white rims
  const isle = (p: number, q: number, s: number, t: number, h: number, seed: number) => { const r = lobed(p, q, s, t, 18, 0.12); k.ring('inn', r, h - 0.25, h + 0.12, lit(WHITE, 0.7, 0.4)), k.cap('inn', r, h + 0.1, EARTH); k.detail(() => { for (let i = 0; i < 7; i++) { const w = i * 0.9 + R(); k.shrub(...P3(p + Math.cos(w) * s * 0.55, h + 0.05, q + Math.sin(w) * t * 0.5), 0.34 + 0.25 * R(), seed + i); } }); };
  isle(-11, 94.8, 1.5, 1.1, y + 0.95, 200), isle(-2.6, 94.6, 1, 0.8, y + 0.95, 220), isle(6.6, 97, 0.9, 0.7, y + 0.8, 240), isle(11.4, 98.9, 0.8, 0.9, y + 0.8, 260), isle(-7, 99.3, 4.6, 1.6, B, 280), isle(9.2, 100, 1.7, 1.2, D + 0.05, 300);
  for (const [p, q, h, s] of [[-10, 99.4, 6.8, 61], [-7, 99.2, 7.4, 62], [-4.2, 99.4, 6.2, 63]]) slim(k, P3(p, B, q), h, s);
  slim(k, P3(9.3, D, 100), 6, 64);
  // ---- the water: strings from the lip of the basin and of the disc, rings where they fall
  k.detail(() => {
    const string = (p: V3, to: number, w: number, c: number) => { const l = lit(rgb(c, c + 5, c + 7), 0.6, 0.5); qd(k, [p[0] - w, to, p[2]], [p[0] + w, to, p[2]], [p[0] + w, p[1], p[2]], [p[0] - w, p[1], p[2]], l), qd(k, [p[0], to, p[2] - w], [p[0], to, p[2] + w], [p[0], p[1], p[2] + w], [p[0], p[1], p[2] - w], l); };
    for (let i = 0; i < 96; i++) { const w = 3.25 + (i / 95) * 2.9, e = (i % 2) * 0.12; string(P3(-6.6 + (6.3 - e) * Math.cos(w), B - 2.1, 98.6 + (4 - e) * Math.sin(w)), y + 0.75, 0.012, 176 + Math.floor(R() * 36)); }
    for (let i = 0; i < 40; i++) { const w = (i / 40) * 6.283; string(P3(9 + 1.5 * Math.cos(w), D - 1, 99 + 1.2 * Math.sin(w)), y + 0.6, 0.012, 176 + Math.floor(R() * 36)); }
    for (let i = 0; i < 24; i++) { const w = 3.3 + (i / 24) * 2.8, q = P3(-6.6 + 6.2 * Math.cos(w), y + 0.74, 98.6 + 3.9 * Math.sin(w)); k.box('inn', q[0], q[1], q[2], 0.09, 0.03 + 0.07 * R(), 0.09, R() * 3, lit(rgb(200, 206, 208), 0.6, 0.4)); }
    // a line of light under both rims, people on the white step
    for (const [p, q, s, t, h] of [[o, v, a + 0.78, b + 0.78, y + 0.06], [-6.6, 99, 7.03, 3.93, B - 2.08]]) { const r = lobed(p, q, s, t); r.forEach((c, i) => { const e = r[(i + 1) % r.length]; k.bar('inn', [c[0], h, c[1]], [e[0], h, e[1]], 0.05, 0.05, lit(rgb(255, 236, 200), 1, 1.2)); }); }
    for (const [i, w] of [3.6, 4.1, 4.7, 5.3, 1.2, 2.2].entries()) { const c = P3(o + (a + 0.35) * Math.cos(w), y + 0.45, v + (b + 0.35) * Math.sin(w)); guest(k, c[0], c[1], c[2], YAW + Math.atan2(Math.cos(w), Math.sin(w)), true, [rgb(40, 42, 48), rgb(190, 180, 164), rgb(96, 110, 126)][i % 3], rgb(30, 25, 22), 1); }
    for (const [p, q, t] of [[-15, 90, 1], [-14, 103.3, 2.5], [1, 103.6, 4], [14, 101, 5], [3.5, 100, 3]]) guest(k, ...P3(p, y, q), t, false, rgb(70 + R() * 90, 70 + R() * 80, 74 + R() * 70), rgb(30, 25, 22), 1);
  });
}
