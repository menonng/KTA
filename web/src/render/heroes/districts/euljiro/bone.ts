// 청계천로 100: two broad towers joined at their back, west and east ends clad in shingled piers of stone, the long sides in
// pale green glass with black slots. Read anew on street photographs of 2023 and 2025: docs/districts/euljiro.md.
import { I, room } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { camera, drain, inside, meters, roll, roofUnit } from '../ydp/fittings';
import { landOf } from './land';
import { along, curtain, DARK, foyer, G, L, paintedPanes, put, quiet, roofGear, STEEL, turning } from './parts';

const TOP = 75.2, FOOT = 7.7, CR = 71.2, GLASS = rgb(50, 74, 78);
/** Storeys a band of piers is tall, from the foot up: three of 4.27 m, then thirteen of 3.9 m. */
const BANDS = [3, 2, 1, 1, 2, 1, 1, 2, 2, 1], LEVELS: number[] = Array.from({ length: 17 }, (_, i) => Math.round((i < 4 ? FOOT + i * 4.267 : 20.5 + (i - 3) * 3.9) * 1000) / 1000);
const stone = L(rgb(64, 58, 51), 0, 1.3), flat = L(rgb(64, 58, 51), 1.3, 0.65), dim = L(rgb(40, 37, 34)), slot = L(rgb(15, 17, 18)), frame = L(rgb(44, 50, 52));

/** An end: bands of stone piers, each pier leaning out to its foot like a shingle, set anew in every band; glass between. */
function piers(k: Kit, f: Face, seed: number, flat = false) {
  const R = rng(seed);
  for (const [a, b] of [[0, 3], [3, 16]]) paintedPanes(f, { u0: 0, u1: f.len, y0: LEVELS[a], y1: LEVELS[b] }, 0, Math.round(f.len / 1.25), b - a, GLASS, 0.03, 0);
  for (let i = 0, lv = 0; i < BANDS.length; lv += BANDS[i++]) {
    const y0 = LEVELS[lv], y1 = LEVELS[lv + BANDS[i]], w = 1.34;
    f.rect('metal', 0, f.len, y0 - 0.16, y0 + 0.2, 0.06, dim);
    // (narrow and wide gaps by turns, as they fall; a pier at either end)
    const at: number[] = [0];
    for (let u = 0; ; ) { u += R() < 0.36 ? 2.02 : 2.72; if (u > f.len - w - 1.5) break; at.push(u); }
    const s = (f.len - w - 2.1) / Math.max(1, at[at.length - 1]);
    for (const q of [...at.map((u) => (s < 1 ? u * s : u)), f.len - w]) {
      const P = (u: number, y: number): V3 => f.at(u, y, flat ? (y > y0 + 0.01 ? 0.04 : 0.16) : y > y0 + 0.01 ? 0.14 : 0.5), B = (u: number, y: number) => f.at(u, y, 0), e = q + w;
      k.quad('stone', P(q, y0), P(e, y0), P(e, y1 - 0.12), P(q, y1 - 0.12), stone, [[q, y0], [e, y0], [e, y1], [q, y1]]);
      const sides = () => { k.quad('stone', B(q, y0), B(e, y0), P(e, y0), P(q, y0), dim), k.quad('stone', B(q, y0), P(q, y0), P(q, y1 - 0.12), B(q, y1 - 0.12), dim), k.quad('stone', P(e, y0), B(e, y0), B(e, y1 - 0.12), P(e, y1 - 0.12), dim); };
      if (!flat) k.detail(sides);
    }
  }
  k.detail(() => { for (let j = 0; j < 16; j++) for (const y of [LEVELS[j] + 0.85, LEVELS[j] + 2.95]) f.rect('metal', 0, f.len, y - 0.035, y + 0.035, 0.03, frame); });
  crown(f, 2.44, 1.24);
}
/** A long side: pale green glass in storeys, one slot of black to every other pane, sidling from storey to storey. */
function slots(k: Kit, f: Face, seed: number, u0 = 0, u1 = f.len, near = false) {
  const R = rng(seed), n = Math.round((u1 - u0) / 1.36), w = (u1 - u0) / n;
  for (const [a, b] of [[0, 3], [3, 16]]) paintedPanes(f, { u0, u1, y0: LEVELS[a], y1: LEVELS[b] }, 0, n, b - a, rgb(60, 82, 82), 0.03, 0);
  for (let j = 0, q = 0, way = 1; j < 16; j++) {
    const y0 = LEVELS[j], y1 = LEVELS[j + 1];
    f.rect('metal', u0, u1, y0 - 0.05, y0 + 0.16, 0.05, L(rgb(92, 108, 104)));
    for (let i = 0; i < n / 2; i++) {
      const a = u0 + (i * 2 + 0.5) * w + q * 0.5;
      if (a + 0.5 > u1) continue;
      f.rect('metal', a, a + 0.5, y0 + 0.16, y1 - 0.05, 0.13, slot);
      if (near) k.detail(() => { for (const [e, s] of [[a, 1], [a + 0.5, -1]] as const) { const p = f.at(e, y0 + 0.16, 0), r = f.at(e, y0 + 0.16, 0.13), t = f.at(e, y1 - 0.05, 0.13), v = f.at(e, y1 - 0.05, 0); s > 0 ? k.quad('metal', p, r, t, v, L(rgb(34, 38, 38))) : k.quad('metal', r, p, v, t, L(rgb(34, 38, 38))); } });
    }
    if (q + way > 2 || q + way < 0 || R() < 0.3) way = -way;
    q = Math.max(0, Math.min(2, q + way));
  }
  k.detail(() => { for (let j = 0; j < 16; j++) f.rect('metal', u0, u1, LEVELS[j] + 0.98, LEVELS[j] + 1.04, 0.03, L(rgb(84, 100, 98))); });
  crown(f.part(u0, u1), 1.5, 0.42);
}
/** A post between two beams: four sides, no ends. */
function post(f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, l: Look) {
  const p = (u: number, y: number, d: number) => f.at(u, y, d), q = (a: V2, b: V2) => f.k.quad('stone', p(a[0], y0, a[1]), p(b[0], y0, b[1]), p(b[0], y1, b[1]), p(a[0], y1, a[1]), l);
  q([u0, d1], [u1, d1]), q([u1, d1], [u1, d0]), q([u1, d0], [u0, d0]), q([u0, d0], [u0, d1]);
}
/** The open storey at the top: posts between two beams, the sky through them; at night a lamp on every third. */
function crown(f: Face, step: number, w: number) {
  const n = Math.max(1, Math.round((f.len - w) / step)), b = rgb(60, 55, 49);
  f.box('stone', 0, f.len, CR, CR + 0.7, -0.5, 0.06, L(b, 1.3, 0), true), f.box('stone', 0, f.len, TOP - 0.75, TOP, -0.5, 0.06, L(b, 1.3, 0), true);
  for (let i = 0; i <= n; i++) { const u = ((f.len - w) * i) / n; post(f, u, u + w, CR + 0.7, TOP - 0.75, -0.45, 0.02, L(b)); if (i % 3 === 1) f.wash(u, u + w, CR + 0.75, TOP - 0.8, 0.05, rgb(54, 50, 40)); }
}

/** A car to be sold: its sides cut from a sheet, the cabin narrower than the body; its nose towards yaw. */
function car(k: Kit, x: number, z: number, yaw: number, col: RGB, deep: number) {
  const C = Math.cos(yaw), S = Math.sin(yaw), body: V2[] = [[-2.3, 0.34], [-1.86, 0.3], [-1.74, 0.56], [-1.45, 0.69], [-1.14, 0.56], [-1.04, 0.24], [1.04, 0.24], [1.14, 0.56], [1.45, 0.69], [1.74, 0.56], [1.86, 0.28], [2.32, 0.34], [2.36, 0.62], [2.2, 0.8], [1.1, 0.95], [-1.5, 1.0], [-2.28, 0.94]], cab: V2[] = [[-1.72, 0.97], [1.02, 0.93], [0.28, 1.36], [-0.1, 1.44], [-0.75, 1.43], [-1.2, 1.3]], roof: V2[] = [[-1.14, 1.34], [0.26, 1.375], [-0.1, 1.46], [-0.75, 1.45]];
  for (const s of [1, -1]) {
    const a: V2 = [x - 3 * C * s, z - 3 * S * s], b: V2 = [x + 3 * C * s, z + 3 * S * s], f = new Face(k, a, b), m = (r: V2[]) => r.map(([u, y]) => [3 + u * s, y + 0.1] as V2);
    f.plate('inn', m(body), 0, 0.92, I(col, deep), I(shade(col, 1.15), deep), 'inn'), f.plate('inn', m(cab), 0, 0.74, I(rgb(26, 32, 38), deep), I(rgb(34, 42, 50), deep), 'inn'), f.plate('inn', m(roof), 0, 0.72, I(col, deep), I(col, deep), 'inn');
    for (const u of [-1.45, 1.45]) { const q = (d: number) => f.at(3 + u * s, 0.43, d); roll(k, 'inn', q(0.6), q(0.9), 0.32, I(rgb(22, 23, 25), deep), 12), roll(k, 'inn', q(0.9), q(0.925), 0.21, I(rgb(150, 154, 158), deep), 8); }
    f.box('inn', 3 + 2.1 * s - 0.12, 3 + 2.1 * s + 0.12, 0.76, 0.86, 0.6, 0.93, I(rgb(226, 232, 236), deep, 0.9)), f.box('inn', 3 - 2.2 * s - 0.1, 3 - 2.2 * s + 0.1, 0.84, 0.94, 0.55, 0.93, I(rgb(150, 40, 36), deep, 0.5)), f.box('inn', 3 + 0.72 * s - 0.1, 3 + 0.72 * s + 0.1, 1.06, 1.18, 0.86, 1.05, I(shade(col, 0.8), deep));
  }
}
/** A house for the steps down to the shops below the street (west, east, north, south): walls of stone and a sloping roof of glass. */
export const STAIR = [5500.4, 5505.2, -1159, -1147] as const;
/** Mounds of turf along the avenue (west, east, north, south). */
export const MOUNDS = [[5500.8, 5506.6, -1144.4, -1134.6], [5500.8, 5506.6, -1130, -1121.6], [5500.8, 5506.6, -1117.8, -1101.6]] as const;
/** The cobbler's box on the kerb: middle, half sizes. */
export const BOOTH = [5496.6, -1096.2, 1.05, 1.9] as const;

export function boneTowers(k: Kit) {
  const o: V2[] = [[5508.85, -1099.4], [5547.65, -1098.75], [5547.75, -1132.5], [5561.3, -1132.35], [5561.05, -1098.7], [5596.95, -1098.25], [5597.65, -1153.25], [5559.15, -1153.75], [5559.1, -1151.25], [5548, -1151.4], [5548.05, -1153.9], [5509.55, -1154.35]], NK = -1141;
  const land = landOf('bone'), black = L(rgb(30, 29, 29), 1.8, 0.65), f = along(k, [...o, o[0]]), [S1, E1, C1, W2, S2, E2, N2, , NL, , N1, W1] = f;
  // ---- above the foot
  piers(k, W1, 41), piers(k, E2, 42), piers(k, E1, 43, true), piers(k, W2, 44, true);
  piers(k, new Face(k, [5548.05, NK], [5548.05, -1153.9]), 45, true), piers(k, new Face(k, [5559.1, -1153.75], [5559.1, NK]), 46, true);
  // (by the avenue's corners a strip of plain dark glass runs up beside the stone)
  slots(k, S1, 51, 2.4, S1.len, true), slots(k, S2, 52), slots(k, N2, 53), slots(k, N1, 54, 0, N1.len - 0.1, true), slots(k, C1, 55), slots(k, new Face(k, [5559.1, NK], [5548.05, NK]), 56);
  paintedPanes(S1, { u0: 0, u1: 2.4, y0: FOOT, y1: CR }, 0, 2, 16, rgb(24, 34, 36), 0.04, 0);
  const up: V2[] = [...o.slice(0, 7), [5559.1, -1153.75], [5559.1, NK], [5548.05, NK], [5548.05, -1153.9], o[11]];
  k.cap('conc', up, CR + 0.1, L(rgb(112, 112, 106), 2.4, 2.4));
  // ---- the roofs: plant houses with louvres, cooling towers, a frame for the cleaners' cradle
  for (const [x, z, a, b] of [[5527, -1122, 9, 12], [5580, -1120, 8.5, 12]]) { k.box('metal', x, CR + 0.1, z, a, 3.4, b, 0, L(rgb(130, 131, 126), 1.3, 0)); k.detail(() => { for (const g of k.faces([[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]])) for (let u = 1.2; u + 2.4 < g.len; u += 3.6) g.box('metal', u, u + 2.4, CR + 0.8, CR + 2.9, 0, 0.06, L(rgb(84, 88, 88), 0, 0.14)); }); }
  for (const [x, z] of [[5516, -1143], [5521.5, -1143], [5566, -1143], [5571.5, -1143], [5577, -1143]]) { k.box('metal', x, CR + 0.5, z, 2.2, 2.5, 2.2, 0, L(rgb(146, 150, 148), 0, 0.3)); k.detail(() => { k.tube('metal', x, z, 1.5, CR + 3, CR + 3.5, L(rgb(120, 126, 126)), 16), k.tube('metal', x, z, 1.36, CR + 3.3, CR + 3.51, L(DARK), 16), k.box('metal', x, CR + 0.1, z, 2, 0.4, 2, 0, L(rgb(70, 74, 76)), true); }); }
  for (const [g, u] of [[S1, 8], [S2, 8]] as const) roofGear(k, g, CR + 0.1, { units: [u, -7, 6], house: [u + 15, u + 20, -8.4, -4.4], tank: [u + 25, -6], vents: [[3, -12], [3, -16], [u + 22.5, -9.5]], duct: [u, u + 11, -9.6] });
  k.detail(() => { for (const [x, z] of [[5512, -1110], [5593, -1110]]) { k.box('metal', x, CR + 0.1, z, 1, 1.5, 1.6, 0, L(rgb(168, 150, 92))), k.bar('metal', [x, CR + 1.6, z], [x + (x < 5550 ? -2.6 : 2.6), TOP + 1, z], 0.3, 0.4, L(rgb(168, 150, 92))); } for (const [g, s] of [[W1, 1], [E2, 1]] as const) for (const u of [2, 27, 53]) g.box('face', u - 0.1, u + 0.1, TOP, TOP + 0.24, -0.35, -0.15, G(rgb(190, 44, 38), 0.2, 1.4 * s)); });

  // ---- the ground floor, set back under the towers: soffit with its lamps, square posts of stone, dark glass over the shops' heads
  const M0 = 5, M1 = 5.35, under = L(rgb(70, 68, 64), 1.3, 1.3);
  k.cap('metal', o, FOOT - 0.18, under, true), k.cap('stone', o, 0.05, L(rgb(104, 101, 96), 0.9, 0.9));
  for (const g of [W1, N1, N2, E2, S1, S2, E1, W2, C1]) g.box('metal', 0, g.len, FOOT - 0.42, FOOT, -0.3, 0.1, L(rgb(38, 38, 38), 1.34, 0));
  const head = (g: Face, a = 0, b = g.len, lit = 0) => { g.box('metal', a, b, M0, M1, -0.1, 0.08, L(rgb(40, 41, 42))); g.glass(a, b, M1, FOOT - 0.18, -0.02, { nu: Math.max(1, Math.round((b - a) / 1.5)), nv: 1, col: rgb(34, 48, 50), line: 0.035, use: lit }); };
  const bare = (g: Face, bay = 1.5) => { curtain(k, g, 0, g.len, M0, 0, { bay, col: rgb(74, 80, 80), dark: 0.06, mirror: 1 }), head(g); };
  const gW = new Face(k, [5513.4, -1141.5], [5513, -1101.5]), gN = new Face(k, [5547.9, -1149.5], [5524, -1149.5]), gS = new Face(k, [5513, -1101.5], [5547.6, -1100.9]), SHOW = 19.6;
  // the hall: pale stone, a long lamp let into its ceiling, broad posts clad in wood by the glass
  foyer(k, gW, 0.05, SHOW - 0.05, M0, 0, 9, { floor: rgb(150, 142, 128), wall: rgb(146, 140, 128), ceil: rgb(206, 198, 180), panel: rgb(128, 122, 110), desk: rgb(86, 76, 66), seat: rgb(96, 92, 84), name: 'bone', crowd: 0.38 }, 71);
  { const q = inside(k, gW, 0.06, 0, 72); k.detail(() => { for (const [a, b, v] of [[1.5, 9, 2.6], [10.5, 18, 2.6], [4, 16, 5.6]]) q.box(a, b, M0 - 0.14, M0 - 0.1, v, v + 0.26, rgb(255, 240, 206), 2.6); for (const u of [3, 12.6, 18.4]) q.box(u - 0.55, u + 0.55, 0, M0 - 0.1, 0.7, 1.5, rgb(150, 126, 92), 0.06); }); }
  curtain(k, gW, 0, SHOW, M0, 0, { bay: 2.45, bars: [3.3], col: rgb(96, 104, 102), dark: 0.05, mirror: 1, gates: [15.6] }), head(gW);
  turning(k, gW, 9.2, 0.35, L(rgb(40, 40, 42)), L(rgb(46, 46, 48), 0.6, 0));
  bare(new Face(k, [5524, -1141.5], [5513.4, -1141.5])), bare(new Face(k, [5524, -1149.5], [5524, -1141.5]));
  // the cars' showroom on the corner: a black board with the maker's name over its glass, a railed terrace before the storey above
  { const a = SHOW + 0.05, b = gW.len - 0.05, q = inside(k, gW, 0.06, 0, 81), deep = 9;
    room(k, gW, a, b, 0.06, M0, -0.05, deep, { floor: rgb(146, 148, 148), wall: rgb(84, 80, 76), ceil: rgb(52, 52, 54), lamps: 'spots' });
    k.detail(() => {
      for (const [u, v, t, c] of [[a + 3.4, 2.7, 0.22, rgb(150, 154, 158)], [a + 9.6, 3.1, -0.2, rgb(52, 62, 74)], [a + 16, 2.8, 0.26, rgb(168, 160, 142)]] as [number, number, number, RGB][]) { const p = gW.xz(u, -v); car(k, p[0], p[1], Math.atan2(gW.t[1], gW.t[0]) + t, c, v), q.box(u - 2.7, u + 2.7, 0, 0.05, v - 1.4, v + 1.4, rgb(60, 60, 62)); }
      for (let u = a + 0.3; u < b - 0.4; u += 1.15) q.box(u, u + 0.9, 0.2, M0 - 0.3, deep - 0.16, deep - 0.08, rgb(104, 84, 62), 0.04);
      q.box(a + 11, a + 15, 1.3, 3.2, deep - 0.3, deep - 0.2, rgb(104, 128, 142), 0.9), q.box(a + 12.2, a + 16.4, 0, 1.05, 6.4, 7.1, rgb(206, 204, 198)), q.who(a + 13.2, 7.6), q.who(a + 12.6, 2, false, 2), q.who(a + 13.3, 2.3, false, -1.4);
      q.box(a + 17.4, a + 19.6, 0.1, 0.44, 6.6, 7.4, rgb(70, 72, 76)), q.box(a + 17.4, a + 19.6, 0.44, 0.85, 7.3, 7.45, rgb(70, 72, 76));
    });
    curtain(k, gW, SHOW, gW.len, M0, 0, { bay: 2.9, col: rgb(56, 58, 60), dark: 0.05, mirror: 1, gates: [SHOW + 1.6] });
    const t = W1.part(35, 53.4, -0.25), sd = S1.part(0.4, 4.1, -0.3);
    t.box('metal', 0, t.len, 4.25, 5.75, -3.5, 0, black), sd.box('metal', 0, sd.len, 4.25, 5.75, -0.2, 0, black);
    k.detail(() => { for (const y of [5.98, 6.24, 6.5, 6.8]) t.box('metal', 0, t.len, y - 0.02, y + 0.02, -0.12, -0.08, L(STEEL)); for (let u = 0.05; u < t.len; u += 1.53) t.box('metal', u - 0.03, u + 0.03, 5.75, 6.82, -0.14, -0.06, L(STEEL)); for (let u = 1.4; u < t.len; u += 2.9) t.box('lamp', u, u + 0.24, 4.22, 4.245, -1.6, -1.36, L(rgb(255, 240, 214))); });
    k.detail(() => put(t, 'motors', 9.9, 4.72, 0.56, { d: 0.02, t: 0.08, col: rgb(206, 210, 214) }));
    const ring = (w: number, h: number) => Array.from({ length: 20 }, (_, i) => [7.1 + Math.cos(i * 0.31416) * w, 5 + Math.sin(i * 0.31416) * h] as V2);
    t.plate('face', ring(0.62, 0.36), 0.02, 0.08, G(rgb(198, 204, 208), 0.08, 0.9)), t.plate('metal', ring(0.5, 0.26), 0.08, 0.1, black), t.plate('face', [[6.86, 4.82], [6.98, 4.82], [7.34, 5.18], [7.22, 5.18]], 0.1, 0.12, G(rgb(198, 204, 208), 0.08, 0.9));
    // (the white pier at the very corner)
    W1.box('stone', 53.4, W1.len, 0, FOOT - 0.4, -1.3, 0.02, L(rgb(150, 150, 146), 0, 1.5), true); }
  for (const u of [2.2, 10.4, 18.8, 27.2]) W1.box('stone', u - 0.6, u + 0.6, 0, FOOT - 0.4, -1.5, -0.3, flat, true), W1.wash(u - 0.6, u + 0.6, 0.15, 5.4, -0.27, rgb(66, 58, 44));
  // the side to the stream: shops behind slanting posts of pale stone, on a terrace over the land that falls away to the east
  quiet(k, gN, 0, gN.len, M0, ['shelf', 'eat', 'eat'], 301), curtain(k, gN, 0, gN.len, M0, 0, { bay: 1.7, bars: [3.3], col: rgb(60, 62, 62), dark: 0.02, mirror: 0.4, gates: [5.4, 17.4] }), head(gN);
  gN.box('metal', 9.6, 21.6, 3.45, 4.3, 0.04, 0.3, L(rgb(84, 38, 30), 1.2, 0), true), k.detail(() => put(gN, 'stream', 15.6, 3.62, 0.5, { d: 0.31, t: 0.06 }));
  const gN2 = new Face(k, [5594.4, -1149.6], [5559.6, -1150]), gE = new Face(k, [5594.3, -1107], [5594.4, -1143]), gS2 = new Face(k, [5561.6, -1100.3], [5594.3, -1100]);
  quiet(k, gN2, 0, gN2.len, M0, ['eat', 'desk', 'shelf', 'eat'], 311), curtain(k, gN2, 0, gN2.len, M0, 0, { bay: 2.3, bars: [3.3], col: rgb(60, 62, 62), dark: 0.02, mirror: 0.4, gates: [8.5, 22.5] }), head(gN2);
  for (const [g, hi] of [[N1, N1.len - 1], [N2, N2.len]] as const) for (let u = 2.6, i = 0; u < hi; u += i % 3 === 1 ? 4.6 : 1.35, i++) k.bar('conc', g.at(u + (i % 2 ? 0.55 : -0.5), -0.1, -0.5), g.at(u + (i % 2 ? -0.35 : 0.45), FOOT - 0.3, -0.5), 0.34, 0.5, L(rgb(140, 135, 124)), [g.t[0], 0, g.t[1]]);
  // the low hall between the towers
  { const g = new Face(k, [5559.1, -1151.2], [5548, -1151.2]); quiet(k, g, 0.05, g.len - 0.05, M0, ['desk'], 351), curtain(k, g, 0, g.len, M0, 0, { bay: 1.85, bars: [3.3], col: rgb(96, 104, 102), dark: 0.05, mirror: 1, gates: [5.55] }), head(g);
    NL.box('metal', 0, NL.len, FOOT - 0.4, FOOT + 0.6, -0.4, 0.1, L(rgb(70, 72, 72), 1.4, 0)), k.cap('conc', [[5548, -1151.4], [5559.1, -1151.25], [5559.1, NK], [5548, NK]], FOOT + 0.1, L(rgb(92, 102, 70)));
    k.detail(() => { for (let i = 0; i < 7; i++) k.shrub(5549.2 + i * 1.5, FOOT + 0.1, -1149.8 + (i % 2), 0.6, 700 + i); }); }
  // the side streets: shops to the south, offices and a bank to the east
  const L2 = { bars: [3.3], col: rgb(60, 62, 62), dark: 0.02, mirror: 0.4 };
  quiet(k, gS, 9.4, gS.len, M0, ['desk', 'eat', 'shelf'], 321), curtain(k, gS, 0, gS.len, M0, 0, { ...L2, bay: 2.3, gates: [15, 24.4] }), head(gS);
  quiet(k, gS2, 0, gS2.len, M0, ['eat', 'shelf', 'desk', 'eat'], 331), curtain(k, gS2, 0, gS2.len, M0, 0, { ...L2, bay: 2.3, gates: [9, 21] }), head(gS2);
  quiet(k, gE, 0, gE.len, M0, ['desk', 'shelf', 'desk', 'eat'], 341), curtain(k, gE, 0, gE.len, M0, 0, { ...L2, bay: 2.3, gates: [10.8, 25] }), head(gE);
  for (const [a, b] of [[[5594.3, -1100], [5594.3, -1107]], [[5594.4, -1143], [5594.4, -1149.6]]] as [V2, V2][]) bare(new Face(k, a, b), 1.7);
  for (const g of [S1, S2, E2]) for (let u = 9; u < g.len; u += 8.6) g.box('stone', u - 0.55, u + 0.55, 0, FOOT - 0.4, -1.2, -0.2, flat, true), g.wash(u - 0.55, u + 0.55, 0.15, 5, -0.17, rgb(58, 52, 40));
  // the court between the towers: loading doors, a ramp down to the cars, meters, units; the hall's back door
  for (const [g, c] of [[E1, 0], [W2, 1]] as const) {
    const w = g.len, D: [number, number, number][] = c ? [[3, 8.6, 3.6], [14, 17, 3], [19.5, 22.5, 3]] : [[6, 9, 3], [11, 14, 3], [22, 28.5, 3.8]];
    g.wall('stone', 0, w, 0, FOOT - 0.3, D.map(([a, b, h]) => ({ u0: a, u1: b, y0: 0, y1: h })), flat);
    for (const [a, b, h] of D) {
      g.reveal('stone', { u0: a, u1: b, y0: 0, y1: h }, 0.5, flat), g.box('metal', a - 0.1, b + 0.1, h, h + 0.34, 0, 0.5, L(rgb(58, 60, 62), 1, 0));
      if (b - a > 5) { g.rect('conc', a, b, 0, h, -0.5, L(rgb(22, 22, 23))), k.detail(() => { for (let q = 0; q < 9; q++) g.box('conc', a + (q * (b - a)) / 9, a + ((q + 1) * (b - a)) / 9, h - 0.45, h - 0.2, 0.5, 0.54, L(q % 2 ? rgb(150, 124, 46) : rgb(38, 38, 38))); for (const u of [a + 0.3, b - 0.3]) g.box('conc', u - 0.12, u + 0.12, 0, 0.9, 0.1, 0.34, L(rgb(150, 124, 46))); g.box('metal', b + 0.4, b + 0.9, 1.1, 1.7, 0, 0.14, L(rgb(178, 180, 176))); }), k.detail(() => put(g, 'parking', (a + b) / 2, h + 0.5, 0.5, { d: 0.05, t: 0.06 })); }
      else g.rect('metal', a, b, 0, h, -0.46, L(rgb(112, 114, 110), 0, 0.1)), k.detail(() => { g.box('metal', a, b, 0, 0.12, -0.46, -0.4, L(DARK)); for (const u of [a + 0.06, b - 0.06]) g.box('metal', u - 0.06, u + 0.06, 0, h, -0.46, -0.36, L(rgb(90, 92, 92))); });
    }
    k.detail(() => { for (const [a, b] of c ? [[10, 12.4], [25, 29]] : [[1.4, 4.4], [16, 20]]) { g.box('metal', a, b, 3.9, 5.6, 0, 0.07, L(rgb(78, 80, 80), 0, 0.14)); g.box('metal', a + 0.3, a + 1.3, 0.05, 2.15, 0, 0.05, L(rgb(82, 90, 92))), g.box('metal', a + 1.12, a + 1.18, 1, 1.12, 0.05, 0.11, L(STEEL)); } });
    meters(g, c ? 23.4 : 15, 1.1, 3), camera(g, c ? 9.6 : 21, 4.2), drain(g, w - 0.7, 0.1, FOOT - 0.5, 0, rgb(96, 94, 88)), drain(g, 0.6, 0.1, FOOT - 0.5, 0, rgb(96, 94, 88));
    k.detail(() => { for (let i = 0; i < 3; i++) roofUnit(g, (c ? 25.4 : 16.4) + i * 1.3, 0.05, 0.1); });
  }
  { const g = C1.part(0.1, C1.len - 0.1, -0.1); quiet(k, g, 0, g.len, M0, ['desk', 'eat'], 361), curtain(k, g, 0, g.len, M0, 0, { ...L2, bay: 1.9, gates: [6.6] }), head(g); }
  // lamps under the soffit, cameras
  k.detail(() => { for (const [g, d] of [[W1, -2.4], [N1, -2.4], [N2, -2], [E2, -1.7], [S1, -1]] as const) for (let u = 1.6; u < g.len - 1; u += 2.9) { const p = g.xz(u, d); k.box('lamp', p[0], FOOT - 0.22, p[1], 0.1, 0.03, 0.1, 0, L(rgb(250, 236, 208)), true); } });
  for (const [g, u] of [[W1, 1], [W1, 26], [N1, 3], [S2, 3], [E2, 30]] as const) camera(g, u, FOOT - 0.8, -0.28);

  // ---- names along the foot of the western end, and big on the crown
  const nm = { align: 'left' as const, d: 0.5, t: 0.1 };
  put(W1, 'five', 1.2, FOOT + 0.5, 0.72, nm), k.detail(() => (put(W1, 'health', 14.4, FOOT + 0.6, 0.6, { ...nm, col: rgb(222, 230, 240) }), put(W1, 'save', 26.2, FOOT + 0.55, 0.66, { ...nm, col: rgb(240, 236, 218) })));
  W1.plate('face', Array.from({ length: 14 }, (_, i) => [13.7 + Math.cos(i * 0.4488) * 0.36, FOOT + 0.9 + Math.sin(i * 0.4488) * 0.36] as V2), 0.5, 0.56, G(rgb(52, 104, 176), 0.2, 1));
  W1.box('metal', 51.4, 54.7, FOOT + 0.3, FOOT + 1.25, 0.5, 0.74, L(rgb(60, 64, 68)), true), W1.rect('face', 51.46, 54.64, FOOT + 0.36, FOOT + 1.19, 0.75, G(rgb(66, 122, 172), 0.25, 1)), W1.rect('face', 51.46, 54.64, FOOT + 0.86, FOOT + 1.19, 0.755, G(rgb(206, 214, 218), 0.25, 1));
  put(W1, 'bone', W1.len - 10, TOP - 3, 1.5, { d: 0.1, t: 0.16, col: rgb(150, 62, 44), night: 1 });

  // ---- outside, on the land. Turf along the avenue inside a low kerb: pines held by wires, shrubs, lamps at their feet
  const turf = L(rgb(44, 56, 26)), H = (x: number, z: number) => land(x, z);
  for (const [m, [x0, x1, z0, z1]] of MOUNDS.entries()) {
    const nz = Math.max(3, Math.round((z1 - z0) / 2.4)), P = (i: number, j: number): V3 => { const x = x0 + ((x1 - x0) * i) / 4, z = z0 + ((z1 - z0) * j) / nz; return [x, H(x, z) + 0.22 + 0.62 * Math.sin((i / 4) * Math.PI) * Math.min(1, Math.sin((j / nz) * Math.PI) * 1.6), z]; };
    for (let i = 0; i < 4; i++) for (let j = 0; j < nz; j++) k.quad('conc', P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), turf);
    for (const g of k.faces([[x0, z0], [x1, z0], [x1, z1], [x0, z1]])) for (let u = 0; u < g.len - 0.01; u += g.len / Math.ceil(g.len / 3)) { const e = u + g.len / Math.ceil(g.len / 3), h = H(...g.xz((u + e) / 2)); g.box('stone', u, e, h - 0.4, h + 0.26, -0.22, 0, L(rgb(112, 110, 106), 1.5, 0), true); }
    k.detail(() => {
      const R = rng(900 + m), n = m === 2 ? 4 : 2;
      for (let i = 0; i < n; i++) {
        const x = x0 + 2 + (i % 2) * 1.9, z = z0 + ((i + 0.5) * (z1 - z0)) / n, y = H(x, z) + 0.7, h = 11.6 + R() * 2.6;
        k.pine(x, y, z, h, 330 + m * 9 + i);
        for (let q = 0; q < 3; q++) { const a = q * 2.09 + R(), t: V2 = [Math.max(x0 + 0.4, Math.min(x1 - 0.4, x + Math.cos(a) * 2.3)), Math.max(z0 + 0.4, Math.min(z1 - 0.4, z + Math.sin(a) * 2.3))]; k.bar('metal', [x, y + h * 0.42, z], [t[0], H(...t) + 0.35, t[1]], 0.022, 0.022, L(rgb(120, 122, 120))); }
        k.box('metal', x - 0.9, y - 0.25, z + 0.5, 0.12, 0.3, 0.12, 0.5, L(DARK)), k.box('lamp', x - 0.84, y + 0.05, z + 0.5, 0.08, 0.012, 0.08, 0.5, L(rgb(255, 234, 190)));
      }
      for (let z = z0 + 0.6; z < z1 - 0.3; z += 1.9) k.shrub(x0 + 0.78, H(x0, z) + 0.2, z, 0.62 + R() * 0.16, Math.round(z * 7) + m), R() < 0.5 && k.shrub(x1 - 0.7, H(x1, z) + 0.2, z, 0.5 + R() * 0.16, Math.round(z * 5) + m);
    });
  }
  // the steps down to the shops under the street: walls of stone, a roof of glass climbing southwards; over it hoops of bright steel, made up for here
  { const [x0, x1, z0, z1] = STAIR, c = (x0 + x1) / 2, y = (z: number) => H(c, z), wall = L(rgb(96, 94, 90), 1.5, 0.75);
    for (const [a, b, s] of [[x0, x0 + 0.35, -1], [x1 - 0.35, x1, 1]]) for (let i = 0; i < 6; i++) { const p = z0 + ((z1 - z0) * i) / 6, q = z0 + ((z1 - z0) * (i + 1)) / 6, g = new Face(k, [(a + b) / 2, p], [(a + b) / 2, q]); g.box('stone', 0, g.len, y(p) - 0.5, y((p + q) / 2) + 1 + i * 0.17, -0.175, 0.175, wall, true), s; }
    k.box('stone', c, y(z1) - 0.5, z1 - 0.18, (x1 - x0) / 2, 2.4, 0.18, 0, wall), k.cap('conc', [[x0 + 0.3, z0], [x1 - 0.3, z0], [x1 - 0.3, z1 - 0.3], [x0 + 0.3, z1 - 0.3]], y(z0) + 0.06, L(rgb(20, 20, 21)));
    k.detail(() => {
      for (let i = 0; i < 8; i++) k.box('stone', c, y(z0) + 0.062 + i * 0.002, z0 + 0.35 + i * 0.42, 1.9, 0.01, 0.19, 0, L(rgb(118 - i * 12, 116 - i * 12, 110 - i * 12)));
      const A = (x: number, t: number): V3 => [x, y(z0) + 2.5 + 1.3 * t, z0 + 0.4 + (z1 - z0 - 0.4) * t], ir = L(rgb(64, 68, 70));
      for (const x of [x0 + 0.18, x1 - 0.18]) { k.bar('metal', A(x, 0), A(x, 1), 0.1, 0.16, ir); for (let i = 0; i <= 5; i++) k.bar('metal', [x, y(z0) + 0.9, A(x, i / 5)[2]], A(x, i / 5), 0.08, 0.08, ir); }
      for (let i = 0; i <= 6; i++) k.bar('metal', A(x0 + 0.1, i / 6), A(x1 - 0.1, i / 6), 0.06, 0.1, ir);
      for (const s of [1, -1]) { const q = [A(x0 + 0.1, 0), A(x0 + 0.1, 1), A(x1 - 0.1, 1), A(x1 - 0.1, 0)].map((p) => [p[0], p[1] + 0.06 * s, p[2]] as V3); k.quad('pane', ...((s > 0 ? q : [...q].reverse()) as [V3, V3, V3, V3]), { col: [1, 1, 1], aux: [0.12, 0.8, 0] }); }
      for (const x of [x0 + 0.5, c, x1 - 0.5]) k.bar('metal', [x, y(z0) + 0.92, z0 + 0.3], [x, y(z0) + 0.5, z0 + 4], 0.045, 0.045, L(STEEL));
      const br = L(rgb(176, 180, 182)), N = 11, at = (i: number): [V3, number] => { const t = i / (N - 1); return [[c + Math.sin(t * 5) * 0.5, y(z0) + 4.9 + Math.sin(t * 4.4) * 0.55, z0 + 0.3 + t * 12], 0.42 + 0.86 * Math.sin(0.35 + t * 2.5)]; };
      for (let i = 0; i < N; i++) { const [p, r] = at(i), q = (j: number): V3 => [p[0] + Math.cos(j * 0.5236) * r, p[1] + Math.sin(j * 0.5236) * r, p[2] + Math.sin(i * 1.3) * 0.12 * Math.sin(j * 0.5236)]; for (let j = 0; j < 12; j++) k.bar('metal', q(j), q(j + 1), 0.1, 0.16, br, [0, 0, 1]); if (i + 1 < N) { const [b, s] = at(i + 1); k.bar('metal', [p[0], p[1] - r, p[2]], [b[0], b[1] - s, b[2]], 0.14, 0.1, br); } }
      for (const i of [1, 5, 9]) { const [p, r] = at(i); for (const x of [x0 + 0.2, x1 - 0.2]) k.bar('metal', [x, y(z0) + 1.2, p[2]], [p[0], p[1] - r, p[2]], 0.12, 0.12, L(rgb(70, 74, 76))); }
      for (const z of [z0 + 3, z1 - 2]) k.box('lamp', c, y(z0) + 2.66 + (z - z0) * 0.1, z, 0.9, 0.02, 0.06, 0, L(rgb(255, 244, 220)), true);
    }); }
  // the terrace to the stream: its wall down to the land, rails, two flights of steps, troughs of green; posts at the crossing
  for (const [g, flights] of [[N1, [17.4, 27]], [N2, [8.5, 22.5]]] as const) {
    const floor = (u: number) => H(...g.xz(u, 2)), rail = L(rgb(64, 68, 70));
    for (let u = 0; u < g.len - 0.1; u += g.len / 10) { const e = u + g.len / 10; g.box('stone', u, e, floor((u + e) / 2) - 0.6, 0.06, -0.3, 0.08, L(rgb(96, 94, 90), 1.2, 0.6)); }
    for (const c of flights) { const h = -floor(c), n = Math.max(1, Math.round(h / 0.16)); for (let i = 0; i < n; i++) g.box('stone', c - 1.9, c + 1.9, -h - 0.3, 0.05 - ((i + 1) * h) / (n + 1), 0.08 + i * 0.3, 0.38 + i * 0.3, L(rgb(122, 120, 114), 1.9, 0)); k.detail(() => { for (const u of [c - 1.9, c + 1.9]) { g.wire('metal', [[u, 0.95, 0], [u, 0.95 - h, n * 0.3 + 0.1], [u, -h, n * 0.3 + 0.1]], 0.05, L(STEEL)); } }); }
    k.detail(() => { const cut = (u: number) => flights.some((c) => Math.abs(u - c) < 1.9); for (let u = 0.2; u < g.len; u += 1.3) { if (!cut(u)) g.box('metal', u - 0.025, u + 0.025, 0.05, 1.08, -0.12, -0.07, rail); if (!cut(u) && !cut(u + 1.3) && u + 1.3 < g.len) for (const y of [0.34, 0.7, 1.08]) g.box('metal', u, u + 1.3, y - 0.018, y + 0.018, -0.11, -0.08, rail); }
      for (let u = 1; u < g.len - 1; u += 2.1) if (!flights.some((c) => Math.abs(u - c) < 2.6)) { const p = g.xz(u, 0.75); k.shrub(p[0], H(...p), p[1], 0.85, 1200 + Math.round(u * 9)); } });
  }
  k.detail(() => {
    for (let i = 0; i < 7; i++) { const x = 5497.6 + i * 1.7, z = -1163.5, y = H(x, z); k.tube('metal', x, z, 0.07, y - 0.1, y + 0.9, L(rgb(36, 37, 38)), 10), k.tube('metal', x, z, 0.075, y + 0.7, y + 0.8, L(rgb(150, 146, 120)), 10); }
    // the tower's own board by the kerb: a dark slab with a round head
    const b = new Face(k, [5498.6, -1119.6], [5498.6, -1118.4]), y = H(5498.6, -1119), o: V2[] = [[0.1, 0], [1.1, 0], [1.18, 1.6], ...Array.from({ length: 9 }, (_, i) => [0.6 + Math.cos((i * Math.PI) / 8) * 0.6, y * 0 + 1.75 + Math.sin((i * Math.PI) / 8) * 0.6] as V2), [0.02, 1.6]];
    for (const g of [b, new Face(k, b.b, b.a)]) g.plate('metal', o.map(([u, q]) => [u, q + y] as V2), 0, 0.1, L(rgb(34, 34, 35), 0, 0)), put(g, 'bone', 0.6, y + 1.75, 0.15, { d: 0.112, t: 0, day: 0.2 }), g.rect('face', 0.24, 0.96, y + 1.1, y + 1.5, 0.105, G(rgb(150, 154, 156), 0.2, 0.7)), g.rect('face', 0.24, 0.6, y + 0.5, y + 1, 0.105, G(rgb(70, 72, 74), 0.1, 0.3));
  });
  // the cobbler's box on the kerb: a case of dark steel and glass, posters behind it
  { const [x, z, a, b] = BOOTH, y = H(x, z), ir = L(rgb(46, 46, 47));
    k.box('metal', x, y - 0.2, z, a, 0.35, b, 0, ir), k.box('metal', x, y + 2.3, z, a + 0.08, 0.16, b + 0.08, 0, ir, true);
    for (const g of k.faces([[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]])) {
      const wide = g.len > 3; g.rect('metal', 0, g.len, y + 0.15, y + 1, 0, ir), g.rect('inn', 0.05, g.len - 0.05, y + 1, y + 2.3, -0.5, I(rgb(120, 104, 84), 0.5, 0.25)), g.pane(0, g.len, y + 1, y + 2.3, -0.01, 0.2, 1);
      k.detail(() => { for (let u = 0; u <= g.len + 0.01; u += g.len / (wide ? 3 : 2)) g.box('metal', u - 0.05, u + 0.05, y + 0.1, y + 2.3, -0.06, 0.03, ir); g.box('metal', 0, g.len, y + 0.96, y + 1.04, -0.05, 0.03, ir); if (wide) { g.box('inn', 0.3, 1.1, y + 1.1, y + 2.1, -0.3, -0.28, I(rgb(150, 54, 44), 0.3, 0.3)), g.box('inn', 1.5, 2.3, y + 1.1, y + 2.1, -0.3, -0.28, I(rgb(170, 160, 140), 0.3, 0.3)); for (let i = 0; i < 6; i++) g.box('inn', 2.6 + (i % 3) * 0.3, 2.82 + (i % 3) * 0.3, y + 1.1 + (i > 2 ? 0.5 : 0), y + 1.24 + (i > 2 ? 0.5 : 0), -0.4, -0.15, I(shade(rgb(92, 60, 40), 0.7 + i * 0.1), 0.3)); } });
      if (wide) k.detail(() => put(g, 'cobbler', g.len / 2, y + 2.33, 0.11, { d: 0.09, t: 0, day: 0.3 }));
    } }
}
