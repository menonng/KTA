// 신대방동, before 보라매공원: the noodle company's campus. The head office (1996): a long block of white stone, a pier and a strip of dark glass
// by turns over its whole height; the tower at the corner (twelve storeys): windows three storeys tall in a stone grid, a glass hall at its foot, a box with
// two boards on its roof; and the square between them and the street. After a press view from the roof across the street (2025), two photographs of the tower
// from the crossing (office agents, 2024-2025), the plan of its typical floor and the satellite's. Plans: the map's outlines.
import { Face, rgb, rng, shade, type Hole, type Kit, type V2, type V3 } from '../../kit';
import { ashtray, bench, bollard, camera, door, notice, pipe, planter, tree } from '../itaewon/extras';
import { bed, lamp, shops } from '../sangam/parts';
import { bankHall } from '../ydp/fittings';
import { landFrom } from './land';
import { ON } from './pavements';
import { DARK, eaves, GLASS, grid, L, lay, pickets, Plan, pole, punched, roomy, spread, STEEL } from './parts';

const STONE = L(rgb(178, 177, 171), 1.2, 0.7), BAND = L(rgb(184, 183, 178), 1.6, 0.8), FOOT = L(rgb(132, 131, 126), 1, 0.5), BROWN = rgb(58, 42, 38), SMOKE = rgb(34, 38, 42), BLUE = rgb(66, 90, 112), WHITE = L(rgb(192, 194, 192));

/** The head office. */
export function noodle(k: Kit) {
  const P = new Plan(k, [-634.5, 6704.1], [-560.4, 6682]), LEN = 77.3, DEEP = 39.8, H = 35.2, FH = 3.72, y0 = 0.9, [N, E, S, W] = P.walls(0, LEN, 0, DEEP), land = landFrom(ON.noodle);
  const R = rng(3), strips = (f: Face, n: number, pier: number, door_ = -1) => {
    const w = (f.len - pier) / n;
    f.rect('stone', 0, f.len, H - 5, H, 0, BAND), f.rect('stone', 0, f.len, -2, y0, 0.02, FOOT);
    for (let i = 0; i <= n; i++) { const a = i * w; f.rect('stone', a, a + pier, y0, H - 5, 0, STONE); }
    for (let i = 0; i < n; i++) {
      const a = i * w + pier, b = (i + 1) * w, d = -0.55;
      for (const [u, s] of [[a, 1], [b, -1]] as const) k.quad('stone', ...(s > 0 ? [f.at(u, y0, 0), f.at(u, y0, d), f.at(u, H - 5, d), f.at(u, H - 5, 0)] : [f.at(u, y0, d), f.at(u, y0, 0), f.at(u, H - 5, 0), f.at(u, H - 5, d)]) as [V3, V3, V3, V3], STONE);
      k.quad('stone', f.at(a, H - 5, d), f.at(b, H - 5, d), f.at(b, H - 5, 0), f.at(a, H - 5, 0), STONE);
      for (let s = 0; s < 8; s++) {
        const y = y0 + s * FH;
        if (y + 1 > H - 5) break;
        const t = Math.min(H - 5, y + FH);
        if (!s) { if (i !== door_) f.glass(a, b, y, t, d, { nu: 4, nv: 2, col: shade(SMOKE, 1.2), line: 0.035 }); continue; }
        // a brown panel at each floor, then the panes: a tall one, and a row of small ones that open
        f.glass(a, b, y, y + 0.95, d, { nu: 4, nv: 1, col: BROWN, line: 0.03, use: -1 }), f.glass(a, b, y + 0.95, t, d, { nu: 4, nv: 1, col: shade(SMOKE, 0.9 + 0.3 * R()), line: 0.035 });
        k.detail(() => { for (let j = 0; j < 4; j += 1) if ((j + i + s) % 2) f.box('metal', a + ((b - a) * (j + 0.12)) / 4, a + ((b - a) * (j + 0.88)) / 4, y + 1.02, y + 1.72, d, d + 0.07, L(rgb(120, 104, 96)), true), f.box('glass', a + ((b - a) * (j + 0.2)) / 4, a + ((b - a) * (j + 0.8)) / 4, y + 1.1, y + 1.64, d + 0.07, d + 0.075, { col: shade(SMOKE, 1.4), aux: [0, 0, -1] }); });
      }
    }
    k.detail(() => { for (let i = 0; i <= n; i++) f.box('stone', i * w - 0.05, i * w + pier + 0.05, -1, y0 + 0.15, 0, 0.12, FOOT); for (let u = w; u < f.len; u += w) f.box('metal', u - 0.02 + pier / 2, u + 0.02 + pier / 2, H - 5, H, 0.002, 0.02, L(rgb(132, 132, 128))); });
  };
  strips(N, 13, 1.6, 4), strips(S, 13, 1.6), strips(E, 6, 1.7), strips(W, 6, 1.7);
  // ---- its way in at the middle: doors under a flat dark canopy, a hall behind clear glass, the company's name high at the left
  { const w = (LEN - 1.6) / 13, a = 4 * w + 1.6, b = 5 * w, f = N; roomy(k, f, a, b, 0.05, 3.9, -0.5, 5, { kind: 'hall', deep: 9, wall: rgb(190, 180, 160) }); f.rect('stone', a, b, -1, 0.08, -0.45, FOOT); for (const u of [(a + b) / 2 - 1.1, (a + b) / 2 + 1.1]) door(k, f, u - 1, u + 1, 0.06, 2.7, -0.42, { leaves: 2, mat: true });
    f.box('metal', a - 2.6, b + 2.6, 4.1, 4.75, -0.2, 7, L(rgb(74, 66, 62), 1.2, 0), true), f.box('metal', a - 2.3, b + 2.3, 4.04, 4.1, 0, 6.7, L(rgb(140, 138, 132), 1, 1), true); for (const u of [a - 1.8, b + 1.8]) f.box('stone', u - 0.35, u + 0.35, -1, 4.1, 5.7, 6.4, STONE);
    k.detail(() => { for (const u of spread(a - 2, b + 2, 4)) for (const d of [1.6, 3.6, 5.4]) f.box('lamp', u - 0.13, u + 0.13, 4.01, 4.05, d - 0.13, d + 0.13, { col: rgb(255, 238, 208) }, true); ashtray(k, ...f.at(b + 3.4, 0, 2.2)); notice(k, f, a - 0.6, 1.5, 0.5, 0.36, 0.02); });
    f.letters('boramae_noodle', 7.6, H - 3.5, 1.9, { col: rgb(52, 54, 58), side: rgb(120, 122, 122), d: 0.05, t: 0.16, day: 0.05, night: 0.6 });
    // the round mark beside it: a bowl with steam, the company's own
    f.plate('face', Array.from({ length: 24 }, (_, i): V2 => [2.1 + Math.cos(i * 0.2618) * 1.35, H - 2.6 + Math.sin(i * 0.2618) * 1.2]), 0.04, 0.2, { col: rgb(160, 44, 38), aux: [0.1, 0.9, 0] }, L(rgb(110, 40, 36))), f.plate('face', [[1.25, H - 2.55], [2.95, H - 2.55], [2.65, H - 3.15], [1.55, H - 3.15]], 0.2, 0.24, { col: rgb(214, 208, 196), aux: [0.1, 1, 0] }), k.detail(() => { for (const u of [1.7, 2.1, 2.5]) f.wire('face', [[u, H - 2.4, 0.22], [u + 0.1, H - 2.2, 0.22], [u - 0.05, H - 2, 0.22], [u + 0.05, H - 1.8, 0.22]], 0.07, { col: rgb(214, 208, 196), aux: [0.1, 1, 0] }); });
  }
  // ---- the roof: green deck behind the band, the house of machines, coolers, two white tanks, the grey deck at the west with its skylight
  k.roof('stone', P.ring(0, LEN, 0, DEEP), H, 1.5, 0.5, BAND, L(rgb(88, 116, 92), 1.2, 1.2)); P.block('stone', 29, 47, 8, 15, H - 1.5, H + 4.2, BAND), P.block('metal', 24, 62, 17, 23.5, H - 1.5, H + 1.6, L(rgb(140, 144, 144), 0.6, 0)), P.block('stone', 46, 52, 31, 38, H - 1.5, H + 2.8, BAND), P.cap('conc', 0.6, 20, 0.6, DEEP - 0.6, H - 1.44, L(rgb(116, 118, 118), 1.2, 1.2)), P.block('glass', 7, 15, 17, 22, H - 1.5, H - 0.6, { col: rgb(38, 46, 54), aux: [0.03, 0.03, -1] });
  k.detail(() => { for (let i = 0; i < 6; i++) { const q = P.p(50 + i * 3.6, 8.5); k.box('metal', q[0], H - 1.5, q[1], 1.5, 2.1, 1.2, 0.29, L(rgb(176, 178, 174), 0.16, 0)), k.tube('metal', q[0], q[1], 0.8, H + 0.6, H + 0.85, L(DARK), 12); } for (const u of [30, 33]) { const q = P.p(u, 36); k.tube('metal', q[0], q[1], 1.2, H - 1.5, H + 0.7, L(rgb(190, 192, 190), 0.8, 0), 16); } for (let i = 0; i < 12; i++) { const q = P.p(4 + (i % 4) * 4, 5 + Math.floor(i / 4) * 12); k.box('metal', q[0], H - 1.44, q[1], 0.9, 0.5, 0.5, 0.29, L(rgb(152, 155, 154))); } });
  // ---- behind: the low hall and the round glass room of the dining hall over its sunken garden
  { const c = P.p(38.5, 55.5), r = 6.6, ring = Array.from({ length: 22 }, (_, i): V2 => [c[0] + Math.cos((i / 22) * 6.283) * r, c[1] + Math.sin((i / 22) * 6.283) * r]); k.faces(ring).forEach((f) => { f.rect('stone', 0, f.len, -1, 1.6, 0, FOOT), f.glass(0, f.len, 1.6, 7.6, 0, { nu: 1, nv: 3, col: GLASS, line: 0.05, use: 2 }), f.rect('stone', 0, f.len, 7.6, 9.4, 0.06, BAND); }), k.cap('conc', ring, 9.4, L(rgb(128, 130, 128), 1, 1)); P.block('stone', 32, 45.2, DEEP, 49.6, -1, 8.6, STONE), P.walls(32, 45.2, DEEP, 49.6)[1].glass(1, 8, 2, 7.4, 0.02, { nu: 4, nv: 3, col: GLASS, use: 2 }), P.walls(32, 45.2, DEEP, 49.6)[3].glass(1, 8, 2, 7.4, 0.02, { nu: 4, nv: 3, col: GLASS, use: 2 }); }
  eaves(N, 1, LEN - 1, H - 5.1, 5, (LEN - 1.6) / 13, 0.02, rgb(110, 104, 92)), pipe(k, E, 39.4, 0, H - 5), camera(k, E, 2, 4), camera(k, W, 2, 4), camera(k, N, 40, 4.9), notice(k, N, 30.2, 1.5, 0.6, 0.9, 0.03);
  for (const [f, a, b] of [[N, 3, 20], [N, 34, 75], [S, 4, 44]] as const) for (let u = a; u < b - 4; u += 6.4) { const q = f.xz(u + 2, 1), y = land(...q); planter(k, f, u, u + 4, 0.7, 1.5, y - 0.1, 0.4, FOOT, 30 + u, { r: 0.42 }); }
}

/** The tower at the corner. */
export function noodleTower(k: Kit) {
  const P = new Plan(k, [-544.9, 6636.1], [-506.9, 6624.7]), LEN = 39.7, B = 11.4, ROW = 12.3, TOP = B + 3 * ROW, CR = 57.5, [N, E, S, W] = P.walls(0, LEN, 0, 39.5), land = landFrom(ON.tower), R = rng(8);
  /** Windows three storeys tall, three panes wide, a blind pane at every floor. */
  const tall = (f: Face, a: number, b: number, y: number) => {
    const h: Hole = { u0: a, u1: b, y0: y + 0.9, y1: y + ROW - 0.35 }, s = (h.y1 - h.y0) / 3;
    f.reveal('stone', h, 0.4, STONE);
    for (let i = 0; i < 3; i++) { const q = h.y0 + i * s; f.glass(a, b, q, q + s - 1.05, -0.39, { nu: 3, nv: 1, col: shade(BLUE, 0.85 + 0.3 * R()), line: 0.04 }), f.glass(a, b, q + s - 1.05, q + s, -0.39, { nu: 3, nv: 1, col: shade(BLUE, 1.25), line: 0.04, use: -1 }); }
    k.detail(() => f.frame(h, -0.39, 0.09, 0.12, L(rgb(86, 92, 98))));
    return h;
  };
  const side = (f: Face, bays: [number, number][], recess?: [number, number]) => {
    const holes: Hole[] = [];
    for (let r = 0; r < 3; r++) { const y = B + r * ROW; for (const [a, b] of bays) holes.push(tall(f, a, b, y)); if (recess) holes.push({ u0: recess[0], u1: recess[1], y0: y + 0.6, y1: y + ROW - 0.2 }); }
    f.wall('stone', 0, f.len, B, TOP + 1.3, holes, STONE);
    k.detail(() => { for (let r = 0; r <= 3; r++) f.box('stone', 0, f.len, B + r * ROW - 0.1, B + r * ROW + 0.35, 0, 0.14, BAND); });
    if (recess) for (let r = 0; r < 3; r++) { // the deep bay: a wall of glass far in behind white rails, a beam across at its foot
      const [a, b] = recess, y = B + r * ROW, h: Hole = { u0: a, u1: b, y0: y + 0.6, y1: y + ROW - 0.2 };
      f.reveal('stone', h, 2.4, STONE), f.glass(a, b, h.y0, h.y1, -2.38, { nu: 7, nv: 3, col: rgb(70, 92, 96), line: 0.04, dark: false }), f.box('metal', a, b, y + 0.2, y + 1.3, -0.3, 0.5, WHITE, true);
      k.detail(() => { for (let q = y + 2; q < h.y1; q += 0.8) f.box('metal', a, b, q, q + 0.1, -0.55, -0.4, WHITE, true); for (const u of spread(a, b, 3)) f.box('metal', u - 0.05, u + 0.05, h.y0, h.y1, -0.6, -0.5, WHITE); });
    }
  };
  const six = (n: number, l: number): [number, number][] => Array.from({ length: n }, (_, i) => { const w = (l - 1.6) / n; return [1.35 + i * w, 1.35 + i * w + w - 1.1]; });
  side(N, six(6, LEN)), side(S, six(6, LEN)), side(E, six(6, 39.5)), side(W, [[1.5, 6.3], [7.6, 12.4], [27.1, 31.9], [33.2, 38]], [14, 25.5]);
  // ---- the foot: stepped stone piers, shopfronts two storeys high between them; the bank at the street corner
  const foot = (f: Face, bays: [number, number][], what: (a: number, b: number, i: number) => void) => {
    f.wall('stone', 0, f.len, 0, B, bays.map(([a, b]) => ({ u0: a, u1: b, y0: 0, y1: B - 2.4 })), STONE), f.rect('stone', 0, f.len, -1.6, 0.02, 0.03, FOOT);
    bays.forEach(([a, b], i) => { f.reveal('stone', { u0: a, u1: b, y0: 0, y1: B - 2.4 }, 0.8, STONE), f.glass(a, b, 4.6, B - 2.4, -0.78, { nu: Math.max(2, Math.round((b - a) / 1.6)), nv: 2, col: rgb(56, 72, 80), line: 0.05 }), f.box('metal', a, b, 4.2, 4.6, -0.8, -0.55, L(rgb(96, 100, 104))), what(a, b, i); });
    k.detail(() => { for (let i = 0; i < bays.length; i++) for (const u of [bays[i][0] - 0.55, bays[i][1] + 0.55]) f.box('stone', Math.max(0, u - 0.45), Math.min(f.len, u + 0.45), 0, B - 1.6, 0, 0.22, STONE), f.box('stone', Math.max(0, u - 0.55), Math.min(f.len, u + 0.55), 0, 1.1, 0.22, 0.34, FOOT), f.box('stone', Math.max(0, u - 0.55), Math.min(f.len, u + 0.55), B - 1.9, B - 1.5, 0, 0.36, BAND); });
  };
  const bank = (f: Face, a: number, b: number, seed: number) => bankHall(k, f, a, b, 0.1, 4.2, -0.78, { deep: 7, col: rgb(38, 74, 128), name: 'boramae_bank', atm: 2.4, seed });
  foot(W, [[1.9, 6], [7.8, 12], [14.6, 25], [27.4, 31.6], [33.6, 37.6]], (a, b, i) => { if (i < 2) bank(W, a, b, 2 + i); else if (i === 2) { roomy(k, W, a, b, 0.05, 4.2, -0.78, 13, { kind: 'hall', deep: 10, wall: rgb(176, 168, 152) }); for (const u of [a + 2, a + 5.2, a + 8.4]) door(k, W, u - 1, u + 1, 0.05, 2.8, -0.7, { leaves: 2, mat: true }); } else shops(k, W, a, b, 4.2, ['cafe'], 5 + i, { d: -0.72, post: 1.3 }); });
  foot(N, [[1.9, 7], [8.6, 13.2], [14.8, 19.4], [21, 25.6], [27.2, 31.8], [33.4, 37.9]], (a, b, i) => { if (i === 5) bank(N, a, b, 9), door(k, N, (a + b) / 2 - 1.1, (a + b) / 2 + 1.1, 0.1, 2.8, -0.68, { leaves: 2, mat: true }); else if (i === 4) roomy(k, N, a, b, 0.1, 4.2, -0.78, 20, { kind: 'office' }); });
  foot(S, [[2, 7.4], [9, 14.4], [16, 21.4], [23, 28.4], [30, 35.4]], (a, b, i) => roomy(k, S, a, b, 0.1, 4.2, -0.78, 30 + i, { kind: i % 2 ? 'office' : 'shop' })), foot(E, [[3, 8], [12, 17], [21, 26], [31, 36]], (a, b, i) => roomy(k, E, a, b, 0.1, 4.2, -0.78, 40 + i, { kind: 'office' }));
  for (const [f, u] of [[N, LEN - 3.9], [W, 3.9]] as const) f.letters('boramae_bank', u + 0.5, B - 1.25, 0.95, { col: rgb(58, 86, 130), side: rgb(40, 60, 96), d: 0.16, t: 0.12, day: 0.14, night: 1.2 }), k.detail(() => f.plate('face', Array.from({ length: 16 }, (_, i): V2 => [u - 3 + Math.cos(i * 0.3927) * 0.55, B - 0.85 + Math.sin(i * 0.3927) * 0.55]), 0.16, 0.26, { col: rgb(70, 104, 146), aux: [0.14, 1.2, 0] }));
  // the canopy on rods before the side door
  { const a = 13.6, b = 26; k.quad('glass', W.at(a, 5.1, 0.2), W.at(a, 5.7, 5.4), W.at(b, 5.7, 5.4), W.at(b, 5.1, 0.2), { col: rgb(120, 146, 150), aux: [0.03, 0.03, 4] }, [[0, 0], [0, 3], [8, 3], [8, 0]]), k.quad('glass', W.at(b, 5.08, 0.2), W.at(b, 5.68, 5.4), W.at(a, 5.68, 5.4), W.at(a, 5.08, 0.2), { col: rgb(96, 120, 124), aux: [0.03, 0.03, 4] }, [[0, 0], [0, 3], [8, 3], [8, 0]]);
    for (let i = 0; i <= 4; i++) { const u = a + ((b - a) * i) / 4; k.bar('metal', W.at(u, 5.1, 0), W.at(u, 5.75, 5.5), 0.1, 0.16, WHITE); k.detail(() => k.bar('metal', W.at(u, 8.6, 0), W.at(u, 5.8, 4.6), 0.05, 0.05, WHITE)); } k.bar('metal', W.at(a, 5.74, 5.45), W.at(b, 5.74, 5.45), 0.14, 0.14, WHITE); }
  // ---- the hall of glass along the street: a lean-to on white posts, shops and a diner inside, steps up to the corner
  { const a = 0, b = 31.5, D = 7.6, H = 9.3, g = N.part(a, b, D), e = new Face(k, N.xz(b, D), N.xz(b, 0)), w = new Face(k, N.xz(a, 0), N.xz(a, D)), gl = { col: rgb(92, 128, 130), line: 0.03, dark: false, use: 2 } as const;
    shops(k, g, 0.2, b - 0.2, 3.9, ['cafe', 'bakery', 'market', 'cafe'], 3, { full: 2, post: 1.5, door: 8 }), g.glass(0, b, 3.9, H, 0, { nu: 20, nv: 3, ...gl }), g.box('metal', 0, b, 3.82, 3.95, -0.05, 0.12, WHITE), w.glass(0, D, 0.1, H, 0, { nu: 5, nv: 5, ...gl }), e.glass(0, D, 0.1, H, 0, { nu: 5, nv: 5, ...gl }), k.quad('glass', N.at(a, H, D), N.at(b, H, D), N.at(b, H + 1, 0), N.at(a, H + 1, 0), { col: rgb(96, 128, 130), aux: [0.03, 0.03, -1] }, [[0, 0], [20, 0], [20, 5], [0, 5]]);
    for (const [f, l] of [[w, D], [e, D]] as const) k.tri('glass', f.at(0, H, 0), f.at(l, H, 0), f === w ? f.at(0, H + 1, 0) : f.at(l, H + 1, 0), { col: rgb(92, 128, 130), aux: [0, 0, -1] });
    for (let i = 0; i <= 7; i++) { const u = Math.min(b - 0.1, Math.max(0.1, (b * i) / 7)); g.box('metal', u - 0.08, u + 0.08, -0.5, H, 0.02, 0.18, WHITE); k.detail(() => k.bar('metal', N.at(u, H, D), N.at(u, H + 1.02, 0), 0.1, 0.16, WHITE)); }
    g.box('metal', -0.1, b + 0.1, H - 0.1, H + 0.15, -0.1, 0.2, WHITE), g.rect('stone', 0, b, -1.6, 0.1, 0.03, FOOT);
    k.detail(() => { for (let i = 0; i < 3; i++) e.pic(`boramae_menu${i % 2}` as string, 1 + i * 1.3, 2 + i * 1.3, 0.8, 2.2, 0.06, 0.4, 0, 'sign'); const q = e.xz(1.2, 1.3); k.box('metal', q[0], 0, q[1], 0.55, 5.6, 0.14, 0.29, L(rgb(186, 164, 92))), k.box('metal', q[0], 0.1, q[1], 0.57, 2.9, 0.15, 0.29, L(rgb(56, 80, 118))); });
    // three steps up from the crossing
    for (let i = 0; i < 3; i++) N.box('stone', 31.9, LEN + 1.2 - i * 0.35, -0.6, -0.34 + i * 0.16, 0, 4.2 - i * 0.36, FOOT); N.box('stone', 31.9, LEN + 0.1, -0.6, 0.1, 0, 3.1, L(rgb(148, 146, 140), 0.9, 0.9));
    pickets(k, N, 24, 31, 0, D + 3.2, 1, 1.2, L(rgb(88, 66, 58))), bed(k, [N.xz(1, D + 0.6), N.xz(22, D + 0.6), N.xz(22, D + 2), N.xz(1, D + 2)], land, 0.55, 1.5, 61); camera(k, N, 30.5, 5); }
  // ---- the crown: rails of steel in rows before a house of machines set back; the box with two boards
  { const r = P.ring(1.4, LEN - 1.4, 1.4, 38.1); k.roof('stone', P.ring(0, LEN, 0, 39.5), TOP + 1.3, 0.6, 0.5, STONE, L(rgb(122, 124, 120), 1.2, 1.2));
    k.faces(r).forEach((f) => { f.rect('metal', 0, f.len, TOP + 0.6, CR, -0.5, L(rgb(150, 156, 156), 2.4, 1.2)); for (let y = TOP + 1.8; y < CR; y += 0.85) f.box('metal', 0, f.len, y, y + 0.22, -0.05, 0.3, L(rgb(182, 186, 185)), true); k.detail(() => { for (const u of spread(0, f.len, 9)) f.box('metal', u - 0.05, u + 0.05, TOP + 0.6, CR, -0.4, 0.05, L(STEEL)); }); });
    k.cap('conc', P.ring(1.9, LEN - 1.9, 1.9, 37.6), CR - 0.6, L(rgb(118, 120, 118), 1.2, 1.2));
    const [u0, u1, v0, v1] = [2.6, 16.6, 2.6, 16.6]; P.block('metal', u0 + 1.2, u1 - 1.2, v0 + 1.2, v1 - 1.2, CR - 0.6, CR + 3.4, L(rgb(122, 126, 126), 1.2, 0)), P.block('metal', u0, u1, v0, v1, CR + 3.4, CR + 11.4, L(rgb(186, 188, 186), 2, 0), true);
    const F = P.walls(u0, u1, v0, v1); F[0].pic('boramae_ad_water', 0.7, 13.3, CR + 4.2, CR + 10.7, 0.06, 0.9, 0, 'sign'), F[3].pic('boramae_ad_chips', 0.7, 13.3, CR + 4.2, CR + 10.7, 0.06, 0.9, 0, 'sign'), F[2].pic('boramae_ad_water', 0.7, 13.3, CR + 4.2, CR + 10.7, 0.06, 0.9, 0, 'sign');
    k.detail(() => { for (const f of F) { for (const [a, b, c, d] of [[0.5, 13.5, CR + 3.95, CR + 4.2], [0.5, 13.5, CR + 10.7, CR + 10.95], [0.45, 0.7, CR + 3.95, CR + 10.95], [13.3, 13.55, CR + 3.95, CR + 10.95]]) f.box('metal', a, b, c, d, 0, 0.16, WHITE, true); for (const u of spread(1, 13, 5)) k.bar('metal', f.at(u, CR + 11.5, 0), f.at(u, CR + 11.9, 1.3), 0.05, 0.05, L(DARK)), f.box('lamp', u - 0.2, u + 0.2, CR + 11.75, CR + 11.85, 1.2, 1.4, { col: rgb(246, 242, 226) }, true); }
      for (let i = 0; i < 8; i++) { const q = P.p(22 + (i % 4) * 4, 8 + Math.floor(i / 4) * 16); k.box('metal', q[0], CR - 0.6, q[1], 1.4, 1.9, 1.1, 0.29, L(rgb(176, 178, 174), 0.16, 0)), k.tube('metal', q[0], q[1], 0.75, CR + 1.3, CR + 1.55, L(DARK), 12); } }); }
  eaves(W, 1, 38.5, B - 2.5, 4, 6.4, 0.03);
}

/** The square before them: lawns in a grid of stone, two bands of dark pebbles set in pale stone, twenty tall pines in clumps, shrubs at the street. */
export function noodleSquare(k: Kit) {
  const P = new Plan(k, [-644.2, 6658.5], [-571, 6637.5]), land = landFrom(ON.square), W = 72, D = 27.5, R = rng(23), pale = L(rgb(154, 153, 147), 1.2, 0.6), at = (u: number, v: number): V3 => { const q = P.p(u, v); return [q[0], land(...q), q[1]]; };
  lay(k, 'stone', P.ring(0, W, 0, D), 0.05, pale, land);
  const lawn = (a: number, b: number, c: number, d: number) => { lay(k, 'conc', P.ring(a, b, c, d), 0.09, L(rgb(66, 82, 42), 0, 0), land); k.detail(() => { for (const [f, l] of P.walls(a, b, c, d).map((q) => [q, q.len] as const)) for (let u = 0; u < l; u += 5) { const e = Math.min(l, u + 5), y = Math.min(land(...f.xz(u)), land(...f.xz(e))); f.box('stone', u, e, y - 0.1, y + 0.13, -0.06, 0.08, L(rgb(132, 131, 126), 1.2, 0)); } for (let i = 0; i < (b - a) * (d - c) * 0.08; i++) { const q = at(a + 0.3 + R() * (b - a - 0.6), c + 0.3 + R() * (d - c - 0.6)); k.shrub(q[0], q[1] + 0.02, q[2], 0.16 + 0.1 * R(), 2000 + i); } }); };
  // (from the east: lawn under pines, pebbles, pines, pebbles, pines, then the grid of twelve)
  const rows: [number, number][] = [[1.2, 8.6], [10, 17.4], [18.8, 26.4]];
  for (const [c, d] of rows) { lawn(64, 71, c, d), lawn(50, 55.5, c, d), lawn(34.5, 40.5, c, d); for (let i = 0; i < 4; i++) lawn(3 + i * 7.9, 9.4 + i * 7.9, c, d); }
  for (const [a, b] of [[56.6, 62.8], [42, 48.6]]) { lay(k, 'stone', P.ring(a, b, 1, D - 1), 0.07, L(rgb(168, 167, 160), 0.6, 0.6), land); k.detail(() => { for (let i = 0; i < 430; i++) { const q = at(a + 0.2 + R() * (b - a - 0.4), 1.2 + R() * (D - 2.4)), s = 0.07 + R() * 0.12; k.box('conc', q[0], q[1] + 0.05, q[2], s * 1.5, 0.05, s, R() * 3, L(rgb(44 + 20 * R(), 46 + 18 * R(), 48 + 18 * R()))); } }); }
  const pines: [number, number][] = [[66, 4], [68.4, 6], [66.5, 12], [69, 14.6], [67, 21], [51.4, 4], [53.4, 6.6], [51.8, 11.6], [54, 14], [52, 16.4], [53.6, 20], [51.5, 24], [36, 4.2], [38.6, 6], [37, 12], [39.2, 15], [36, 21], [38.4, 24], [65.2, 25], [69.4, 23.6]];
  pines.forEach(([u, v], i) => { const q = at(u, v); k.pine(q[0], q[1], q[2], 11 + R() * 3, 300 + i); });
  // shrubs banked at the street's side, two spreading old trees in them, lamps, seats, posts against cars, the flags
  for (const [a, b] of [[2, 12], [58, 70]] as const) { const r = P.ring(a, b, -4.6, -0.4); lay(k, 'conc', r, 0.1, L(rgb(74, 78, 46)), land), k.detail(() => bed(k, r, land, 0.7, 1.1, 90 + a)); tree(k, ...at((a + b) / 2, -2.4), 5.4, 95 + a, 2.3, 3); }
  for (const u of [16, 24, 32, 41, 49]) { const q = at(u, -2.2); tree(k, ...q, 7 + R(), 110 + u), k.detail(() => k.box('metal', q[0], q[1], q[2], 0.7, 0.05, 0.7, 0.28, L(rgb(70, 66, 62), 0.1, 0.1))); }
  for (const [u, v] of [[1, 0], [33, 0], [71, 0], [1, 27], [33, 27], [71, 27]]) lamp(k, ...at(u, v), 1.3, false, 5.2);
  for (let i = 0; i < 3; i++) pole(k, ...at(44 + i * 1.9, 26.8), 11);
  k.detail(() => { const f = P.walls(0, W, 0, D)[2]; for (const u of [6, 14, 22, 30]) bench(k, f, u, u + 1.7, -0.9, at(u, D)[1] + 0.05); for (let u = 13; u < 57; u += 1.9) if (u < 40 || u > 50) bollard(k, ...at(u, -4.9), { h: 0.8 }); });
}
