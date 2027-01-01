// Across the crossing of 공덕: the two towers of green glass east of it (apartments over shops; offices with a bank's name along the
// head) and the pair of round-armed towers north-west of it on their eight-storey foot (docs/districts/gongdeok.md section 8).
import { fitOut, type Trade } from '../../trades';
import { Face, rgb, rng, shade, type Kit, type RGB, type V2 } from '../../kit';
import { crane, hall, bed, bench, paving, post, racks, canopy, camera } from '../yeouido/street';
import { curtain, pad, tree } from '../yeouido/blocks';
import { DARK, L, STEEL } from './parts';

const GREEN = rgb(56, 65, 69), PANEL = rgb(150, 154, 152), GRAN = rgb(104, 104, 102);

/** A row of shops between piers of granite, `h` high, a lit name over each. */
function shops(k: Kit, f: Face, h: number, trades: readonly Trade[], seed: number, names: (string | null)[], col: RGB = GRAN, glass: RGB = GREEN) {
  const n = Math.max(1, Math.round(f.len / 6.2)), w = f.len / n;
  for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - 0.45), Math.min(f.len, i * w + 0.45), -1, h, -0.6, 0.15, L(col, 0.9, 0.9));
  f.box('stone', 0, f.len, h - 0.8, h, -0.6, 0.3, L(col, 1.8, 0.8));
  for (let i = 0; i < n; i++) {
    const a = i * w + 0.45, b = (i + 1) * w - 0.45, name = names[i % names.length];
    if (i === 1 && f.len > 15) fitOut(k, f, a, b, 0.05, 3.4, -0.45, [trades[i % trades.length]], seed + i * 3); else f.glass(a, b, 0.1, 3.4, -0.45, { nu: 4, nv: 1, col: glass, use: 2 }); f.box('metal', a, b, 3.4, 4.3, -0.5, 0.05, L([rgb(52, 56, 60), rgb(120, 62, 50), rgb(62, 84, 78), rgb(150, 146, 136)][(seed + i) % 4], 3, 0)); f.glass(a, b, 4.3, h - 0.8, -0.45, { nu: 3, nv: Math.max(1, Math.round((h - 5) / 1.9)), col: glass });
    k.detail(() => { const m = (a + b) / 2, c = L(DARK); for (let q = 0; q <= 4; q++) { const u = a + ((b - a) * q) / 4; f.box('metal', u - 0.03, u + 0.03, 0, 3.4, -0.5, -0.38, c); } f.box('metal', a, b, 2.5, 2.57, -0.5, -0.38, c), f.box('metal', a, b, 0, 0.12, -0.5, -0.38, c); for (const s of [-0.12, 0.12]) f.box('metal', m + s - 0.02, m + s + 0.02, 0.8, 1.7, -0.36, -0.32, L(rgb(196, 198, 200))); f.box('stone', m - 1, m + 1, -0.02, 0.05, -0.4, 0.6, L(rgb(84, 84, 82))); if (name) f.letters(name as never, m, 3.6, 0.48, { col: rgb(228, 224, 214), d: 0.06, t: 0.07, day: 0.15, night: 1.5 }); });
  }
  k.detail(() => f.wash(0.5, f.len - 0.5, h - 1, 1, 0.2, rgb(90, 82, 64)));
}
/** Blocks and machines on a roof: a core, boxes, tanks. */
function gear(k: Kit, c: V2, y: number, yaw: number, r: number, seed: number) {
  const R = rng(seed), C = Math.cos(yaw), S = Math.sin(yaw), at = (u: number, v: number): V2 => [c[0] + u * C + v * S, c[1] - u * S + v * C];
  k.box('conc', c[0], y, c[1], r * 0.5, 4.2, r * 0.38, yaw, L(rgb(160, 162, 158), 1.5, 0));
  k.detail(() => { for (let i = 0; i < 6; i++) { const p = at((i - 2.5) * r * 0.3, r * (0.62 + 0.1 * R())); k.box('metal', p[0], y + 0.3, p[1], r * 0.11, 1.5 + R() * 0.7, r * 0.13, yaw, L(rgb(186, 188, 186))), k.tube('metal', p[0], p[1], r * 0.07, y + 2, y + 2.35, L(DARK), 10); } const t = at(-r * 0.2, 0); k.tube('metal', t[0], t[1], 1.5, y + 4.2, y + 6.4, L(rgb(190, 186, 176)), 14); });
}

/** Thirty floors of small panes in sea green, grey panels in pairs scattered down them, a white frame standing open over the roof; four floors of dark granite at the foot. */
export function metroTower(k: Kit) {
  const P: V2[] = [[2421, 1502.4], [2413.7, 1516.4], [2429.7, 1525.8], [2437.65, 1511.3], [2448.25, 1517.25], [2429.5, 1551.1], [2391.1, 1530.1], [2391.1, 1527.6], [2410.35, 1496.25]], H = 101, FOOT = 13.5, n = 27, h = (H - FOOT) / n, R = rng(8);
  for (const f of k.faces(P)) {
    if (f.len < 3) { f.glass(0, f.len, FOOT, H, 0, { nu: 2, nv: n * 2, col: GREEN, use: 1 }), f.rect('stone', 0, f.len, -1.5, FOOT, 0, L(GRAN, 0.9, 0.9)); continue; }
    const main = f.n[0] < -0.5, south = f.n[1] > 0.5, big = f.len > 20, w = 1.25, m = Math.round(f.len / w), W = f.len / m;
    curtain(f, 0, f.len, FOOT, H, 0, { w, h: h / 2, col: GREEN, use: 1, fin: [0.05, 0.05], rail: [0.05, 0.05], finCol: rgb(86, 112, 110), line: 0.025 });
    f.box('metal', 0, f.len, FOOT - 0.3, FOOT + 0.2, -0.2, 0.15, L(rgb(140, 146, 144), 3, 0));
    // the panels: pairs in two or three stacks, missing here and there; all over the side to the south
    const stacks = main ? [0.14, 0.41, 0.52] : south ? [0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 0.92] : [0.3, 0.7];
    for (let j = 0; j < n; j++) for (const s of stacks) { const sh = j > 19 && main ? 0.06 : 0; if (R() < (main ? 0.16 : 0.3)) continue; const c = Math.round((s + sh) * m + (R() < 0.3 ? 1 : 0)); for (const e of [0, 1]) f.rect('metal', (c + e) * W + 0.05, (c + e + 0.62) * W, FOOT + j * h + 0.15, FOOT + (j + 1) * h - 0.2, 0.06, L(shade(PANEL, 0.9 + 0.18 * R()))); k.detail(() => { if (R() < 0.35) f.box('metal', (c + 2) * W + 0.05, (c + 3) * W - 0.05, FOOT + j * h + 0.2, FOOT + j * h + 1.2, 0.02, 0.28, L(rgb(64, 82, 82))); }); }
    // the open frame
    f.box('metal', -0.2, f.len + 0.2, H + 3.1, H + 3.8, -0.9, 0.3, L(rgb(196, 198, 194), 3, 0)); f.box('metal', 0, f.len, H, H + 1, -0.3, 0.06, L(rgb(168, 174, 172), 2, 0));
    for (let i = 0, q = Math.max(1, Math.round(f.len / 6.5)); i <= q; i++) { const u = (i * f.len) / q; f.box('metal', Math.max(0, u - 0.22), Math.min(f.len, u + 0.22), big ? H - 6.6 : H, H + 3.1, -0.3, 0.3, L(rgb(196, 198, 194))); }
    // the foot: granite frames, shops, offices over them; the entrance on the side to the crossing
    if (main) {
      const mid = f.len * 0.62; shops(k, f.part(0, mid - 5), FOOT, ['bank', 'cafe', 'office'], 211, ['gongdeok_bada', 'gongdeok_cafe', 'gongdeok_ortho']); shops(k, f.part(mid + 5, f.len), FOOT, ['beauty'], 214, ['gongdeok_gg']);
      hall(f, mid - 5, mid + 5, 0.05, 7.6, { d: -1.2, deep: 7, floor: rgb(150, 142, 130), wall: rgb(150, 132, 108), ceil: rgb(206, 200, 190), lights: 'discs', col: rgb(70, 74, 76), pane: 1.6, bars: [4.4], turn: [mid], doors: [mid - 2.6, mid + 2.6], people: 3, lifts: 2, gates: 0, desk: mid + 2.8, seed: 215 }); f.glass(mid - 5, mid + 5, 7.6, FOOT, -0.3, { nu: 6, nv: 3, col: GREEN }); f.box('stone', mid - 5, mid + 5, 7.1, 8, -1.3, 0.2, L(GRAN, 1.8, 0.9)); canopy(f, mid - 4.4, mid + 4.4, 4.6, 2.6, rgb(126, 132, 130), { d: 0.1 }); f.letters('gongdeok_metro', mid, 5.06, 0.7, { col: rgb(226, 222, 210), d: 2.72, t: 0.08, day: 0.15, night: 1.5 });
    } else if (big || f.n[1] < -0.5) shops(k, f, FOOT, ['cafe', 'bakery', 'market', 'office'], 220 + Math.round(f.len), ['gongdeok_hair', 'gongdeok_dental2', null, 'gongdeok_pot']);
    else f.rect('stone', 0, f.len, -1.5, FOOT, 0, L(GRAN, 0.9, 0.9)), k.detail(() => { f.box('metal', 1, 2.1, -0.3, 1.9, 0, 0.07, L(rgb(96, 98, 98))), f.box('metal', 3, 5.6, 2.4, 3.8, 0, 0.12, L(DARK)); });
  }
  k.cap('conc', P, H, L(rgb(118, 122, 118))), gear(k, [2421, 1530], H, 0.5, 9, 31); pad(k, [2428, 1533], 5, H + 3.2, 0.5);
  k.detail(() => { crane(k, 2401, H, 1519, [-0.86, -0.5], 8, 7); });
  // the strip before it: slabs, planters, a lamp, bicycles
  const a: V2 = [2409, 1494.6], b: V2 = [2389.8, 1527]; const g = new Face(k, a, b); paving(k, [g.xz(0, 0.2), g.xz(g.len, 0.2), g.xz(g.len, 4), g.xz(0, 4)], rgb(140, 136, 128), 0.6);
  k.detail(() => { bed(k, [g.xz(2, 2), g.xz(11, 2), g.xz(11, 3.4), g.xz(2, 3.4)], { seed: 231, h: 0.5, dense: 1.3, col: rgb(128, 126, 120) }); racks(k, g.xz(28, 2.6), g.xz(34, 2.6), 7); bench(k, g.xz(13, 2.7), g.xz(15, 2.7), { wood: true }); const q = g.xz(25.6, 3.2); post(k, q[0], q[1], 5, 1.2); camera(g, 20, 4.2, 0.2); });
}

/** The social welfare people's: 23 floors, its corner to the crossing rounded, silver panels in the middle of each floor and dark ribbons on the right of it. */
export function renaiTower(k: Kit) {
  const A: V2 = [2399.35, 1488.75], B: V2 = [2394.3, 1467.9], C: V2 = [2397.3, 1463.1], D: V2 = [2432.35, 1454.65], E: V2 = [2435.65, 1468.2], F: V2 = [2425, 1481], G: V2 = [2422.05, 1483.9], H = 86.5, FOOT = 12, n = 20, h = (H - 4 - FOOT) / n, W = rgb(178, 180, 178), R = rng(12);
  const bow: V2[] = Array.from({ length: 6 }, (_, i) => { const t = i / 5, q = (p: number, c: number, e: number) => p * (1 - t) ** 2 + 2 * c * t * (1 - t) + e * t * t; return [q(B[0], 2393.2, C[0]), q(B[1], 1464.1, C[1])]; }), ring: V2[] = [A, ...bow, D, E, F, G];
  for (const f of k.faces(ring)) {
    const west = f.n[0] < -0.9 && f.len > 15, l = f.len, north = f.n[1] < -0.9 && l > 15; 
    f.glass(0, l, FOOT, H - 4, 0, { nu: Math.max(1, Math.round(l / 1.35)), nv: n * 2, col: GREEN, line: 0.025 });
    for (let j = 0; j <= n; j++) { const y = FOOT + j * h; for (const e of [0, h * 0.42]) if (y + e < H - 4) f.box('metal', 0, l, y + e - 0.05, y + e + 0.07, 0, 0.12, L(rgb(168, 176, 172))); }
    if (west || north) for (let j = 0; j < n; j++) {
      // (seen from outside its a is on the left: the rounded corner lies at the right end of the north side and the left of the west)
      const y = FOOT + j * h, s = [0.36, 0.3, 0.42][j % 3], e = [0.68, 0.6, 0.72][(j * 2) % 3], u = (v: number) => v * l;
      f.rect('metal', u(s), u(e), y + 0.07, y + h * 0.42, 0.08, L(shade(W, 0.9 + 0.12 * R()), 1.35, 0)); if (west) f.glass(u(e), l - 0.3, y + h * 0.42, y + h - 0.1, 0.04, { nu: Math.round((u(1 - e)) / 1.3), nv: 1, col: rgb(20, 34, 38) }); if (j % 2) f.rect('metal', u(0.5), u(0.5) + 2.6, y + h * 0.45, y + h - 0.05, 0.07, L(shade(W, 1.04), 1.35, 0));
    }
    f.box('metal', 0, l, H - 4, H, -0.3, 0.1, L(W, 1.6, 1.3)); f.box('metal', -0.05, l + 0.05, H, H + 0.2, -0.5, 0.16, L(shade(W, 0.8)));
    if (west) f.letters('gongdeok_bada', l * 0.5, H - 3.1, 2.3, { col: rgb(38, 66, 120), d: 0.12, t: 0.25, day: 0.12, night: 1.6 });
    if (north) f.letters('gongdeok_bada', l * 0.25, H - 3.1, 2.3, { col: rgb(38, 66, 120), d: 0.12, t: 0.25, day: 0.12, night: 1.6 });
    k.detail(() => { for (let u = 0; u <= l; u += 2.7) f.box('metal', u - 0.03, u + 0.03, FOOT, H - 4, 0, 0.09, L(rgb(96, 120, 116))); });
    // the foot: a bank's hall behind tall glass, a clinic's floor with a board over it
    if (west) { const p = f.part(0, l, 0); for (const u of [0.5, l * 0.33, l * 0.66, l - 0.5]) p.box('stone', u - 0.5, u + 0.5, -0.6, FOOT, -0.7, 0.2, L(rgb(150, 148, 142), 1, 0.9)); fitOut(k, p, 1, l * 0.33 - 0.5, 0.05, 4.4, -0.4, ['bank'], 241); fitOut(k, p, l * 0.66 + 0.5, l - 1, 0.05, 4.4, -0.4, ['bank'], 243); hall(p, l * 0.33 + 0.5, l * 0.66 - 0.5, 0.05, 4.4, { d: -0.9, deep: 7, doors: [l / 2 - 1.2, l / 2 + 1.2], people: 2, lifts: 2, gates: 0, desk: NaN, col: rgb(90, 96, 96), floor: rgb(150, 146, 138), wall: rgb(176, 168, 152), ceil: rgb(206, 202, 194), lights: 'discs', seed: 244 }); p.box('metal', 0, l, 4.4, 5.6, -0.5, 0.3, L(rgb(40, 62, 104), 3, 0)); p.letters('gongdeok_bada', l * 0.2, 4.66, 0.7, { col: rgb(226, 228, 226), d: 0.32, t: 0.08, day: 0.2, night: 1.6 }); p.letters('gongdeok_365', l * 0.82, 4.74, 0.5, { col: rgb(226, 228, 226), d: 0.32, t: 0.06, day: 0.2, night: 1.6 }); p.glass(0, l, 5.6, FOOT - 1.6, -0.4, { nu: 14, nv: 2, col: GREEN }); p.box('metal', 0, l, FOOT - 1.6, FOOT, -0.4, 0.25, L(rgb(52, 58, 60), 2.4, 0)); p.letters('gongdeok_ortho', l * 0.5, FOOT - 1.25, 0.85, { col: rgb(214, 222, 218), d: 0.27, t: 0.08, day: 0.15, night: 1.5 }); k.detail(() => { p.wash(1, l - 1, 4.3, 0.4, 0.05, rgb(90, 84, 68)); camera(p, 2, 4, 0.1); }); }
    else if (north) shops(k, f, FOOT, ['cafe', 'office', 'beauty', 'bakery'], 250, ['gongdeok_pot', 'gongdeok_hair', null, 'gongdeok_med24'], rgb(150, 148, 142));
    else if (l > 9) shops(k, f, FOOT, ['office'], 262, [null], rgb(150, 148, 142)); else f.rect('stone', 0, l, -1, FOOT, 0, L(rgb(150, 148, 142), 1, 0.9)), f.len > 1.2 && f.glass(0.1, l - 0.1, 0.4, FOOT - 1.6, 0.03, { nu: 1, nv: 5, col: GREEN });
  }
  k.cap('conc', ring, H - 0.9, L(rgb(118, 122, 118))), gear(k, [2415, 1470], H - 0.9, 0.24, 8, 32);
  k.detail(() => { for (let i = 0; i < 7; i++) { const p: V2 = [2395.6 + i * 1.1 + (i % 2), 1466 + i * 2.6]; k.bar('metal', [p[0], H - 0.5, p[1]], [p[0], H + 4 + (i % 3), p[1]], 0.09, 0.09, L(STEEL)); k.box('metal', p[0], H + 2.4, p[1], 0.12, 1.4, 0.1, 0.2, L(rgb(206, 208, 204))); } });
  const g = new Face(k, A, B); paving(k, [g.xz(0, 0.3), g.xz(g.len, 0.3), g.xz(g.len, 4), g.xz(0, 4)], rgb(144, 140, 132), 0.6); k.detail(() => { bed(k, [g.xz(1.5, 2.1), g.xz(6, 2.1), g.xz(6, 3.3), g.xz(1.5, 3.3)], { seed: 271, h: 0.45, dense: 1.4 }), racks(k, g.xz(15, 2.6), g.xz(20, 2.6), 6); });
}

const GOLD = rgb(58, 60, 54), BRONZE = rgb(90, 82, 66), CONC = rgb(150, 146, 138);
/** One of the pair: four arms with bowed ends round a drum, the arms stopping short of it, all in green-gold glass with bronze lines; under it eight floors of pale balconies that follow the arms in a soft wave. */
function castle(k: Kit, c: V2, yaw: number, H: number, seed: number, link?: V2) {
  const C = Math.cos(yaw), S = Math.sin(yaw), at = (u: number, v: number): V2 => [c[0] + u * C - v * S, c[1] + u * S + v * C], FOOT = 29, R = rng(seed);
  // a quarter of the outline: one arm, bowed at its end, and the curve into the next
  const outline = (reach: number, half: number, bow: number, soft: number): V2[] => { const o: V2[] = []; for (let q = 0; q < 4; q++) { const a = (q * Math.PI) / 2, e = (u: number, v: number) => o.push(at(u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a))); for (const t of [-1, -0.5, 0, 0.5, 1]) e(reach - bow * t * t, half * t); e(half + soft, half + soft * 0.25); } return o; };
  const lo = outline(24.5, 7.4, 2.4, 2.6), up = outline(20.5, 6.6, 2, 2), body = (ring: V2[], y0: number, y1: number, n: number) => {
    for (const f of k.faces(ring)) {
      const bowed = f.len < 4.6; f.glass(0, f.len, y0, y1, 0, { nu: Math.max(1, Math.round(f.len / 1.6)), nv: n * 2, col: GOLD, use: 1, line: 0.03 }); const h = (y1 - y0) / n;
      for (let j = 0; j <= n; j++) f.rect('metal', 0, f.len, y0 + j * h - 0.16, y0 + j * h + 0.16, 0.1, L(BRONZE));
      // (the faces along the arms have open balconies behind bronze rails)
      if (!bowed) for (let j = 0; j < n; j++) { f.rect('metal', f.len * 0.2, f.len * 0.62, y0 + j * h + 0.2, y0 + j * h + 1.2, 0.12, L(rgb(88, 74, 56), 0.14, 0)); k.detail(() => f.box('metal', f.len * 0.2, f.len * 0.62, y0 + j * h + 1.16, y0 + j * h + 1.26, 0.06, 0.2, L(rgb(132, 110, 74)))); }
      k.detail(() => { for (const u of bowed ? [0] : [0, f.len * 0.2, f.len * 0.62]) f.box('metal', u - 0.07, u + 0.07, y0, y1, 0, 0.2, L(rgb(124, 106, 74))); });
      f.box('metal', 0, f.len, y1 - 0.2, y1 + 1, -0.3, 0.14, L(BRONZE, 2, 0));
    }
    k.cap('conc', ring, y1, L(rgb(116, 112, 102)));
  };
  body(lo, FOOT, H * 0.84, Math.round((H * 0.84 - FOOT) / 3.35)), body(up, H * 0.84, H * 0.92, 4);
  const drum = (r: number, N = 18): V2[] => Array.from({ length: N }, (_, i) => at(Math.cos((i / N) * 6.2832) * r, Math.sin((i / N) * 6.2832) * r));
  for (const f of k.faces(drum(11.2))) f.glass(0, f.len, H * 0.84, H - 6.5, 0, { nu: 2, nv: 9, col: GOLD, use: 1 }), f.rect('metal', 0, f.len, H - 6.5, H, 0.1, L(rgb(72, 72, 68), 1.3, 2.2)), f.box('metal', 0, f.len, H - 6.7, H - 6.3, 0, 0.5, L(BRONZE)), f.box('metal', 0, f.len, H, H + 0.3, -0.4, 0.3, L(BRONZE)), k.detail(() => f.box('metal', -0.08, 0.08, H * 0.84, H - 6.5, 0, 0.2, L(BRONZE)));
  k.cap('conc', drum(11.2), H - 1, L(rgb(112, 118, 108))), pad(k, c, 6.4, H - 0.2, yaw); gear(k, at(4, -6), H - 1, yaw, 5, seed + 3);
  for (const a of [0.9, 2.5]) { const f = new Face(k, at(Math.cos(a + 0.42) * 11.5, Math.sin(a + 0.42) * 11.5), at(Math.cos(a - 0.42) * 11.5, Math.sin(a - 0.42) * 11.5)); f.letters('gongdeok_latte', f.len / 2, H - 4.5, 2.6, { col: rgb(196, 188, 160), d: 0.55, t: 0.3, day: 0.1, night: 1.6, fit: 8.4 }); }
  // the foot: eight floors of pale bands that wave round the arms, glass set back behind them
  const wave = outline(27.3, 9.4, 3.4, 4.4), back = outline(25, 8, 2.6, 3.4), fl = 3.5, GL = 4.6; 
  for (const f of k.faces(back)) f.glass(0, f.len, GL, FOOT, 0, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 14, col: rgb(46, 58, 56), use: 1, line: 0.03 });
  for (let j = 0; j < 7; j++) { const y = GL + j * fl; for (const f of k.faces(wave)) { f.rect('stone', 0, f.len, y, y + 1.25, 0, L(shade(CONC, j === 6 ? 1.12 : 1), 1.5, 0.62)); f.rect('stone', 0, f.len, y + 1.25, y + 1.3, 0.05, L(shade(CONC, 0.8))); if (j === 6) f.rect('stone', 0, f.len, y + fl - 0.4, y + fl + 0.5, 0, L(shade(CONC, 1.12), 1.5, 0)); k.detail(() => { f.rect('metal', 0, f.len, y + 1.3, y + 1.55, -0.06, L(rgb(120, 122, 118), 0.13, 0)); f.box('metal', 0, f.len, y + 1.55, y + 1.6, -0.1, 0, L(STEEL)); if (R() < 0.5) f.box('stone', -0.16, 0.16, y + 1.25, y + fl, -0.5, -0.05, L(CONC, 0.5, 0.9)); }); } k.cap('stone', wave, y, L(shade(CONC, 0.86)), true, [back]), k.cap('stone', wave, y + 0.12, L(shade(CONC, 0.8)), false, [back]); }
  k.cap('stone', wave, FOOT + 0.5, L(CONC, 1.5, 1.5));
  // the street floor: shops under a canopy, the residents' hall towards the garden
  for (const [i, f] of k.faces(back).entries()) { const gard = f.n[1] > 0.3; if (f.len > 2.6) { if (gard && f.len > 3.3 && i % 2 === 0) hall(f, 0.1, f.len - 0.1, 0.05, GL - 0.5, { deep: 5, doors: [f.len / 2], people: i % 8 ? 0 : 1, lifts: 0, gates: 0, desk: NaN, floor: rgb(150, 138, 120), wall: rgb(160, 136, 104), ceil: rgb(206, 198, 184), lights: 'discs', col: rgb(96, 84, 62), seed: seed + i }); else if (i % 7 === 1) fitOut(k, f, 0.1, f.len - 0.1, 0.05, GL - 0.5, 0, [(['cafe', 'bank', 'bakery', 'beauty', 'office'] as const)[i % 5]], seed * 3 + i); else f.glass(0.1, f.len - 0.1, 0.1, GL - 0.5, 0, { nu: 2, nv: 2, col: rgb(52, 60, 56), use: 2 }); } else f.rect('stone', 0, f.len, -3, GL, 0, L(CONC, 0.9, 0.9)); f.box('metal', 0, f.len, GL - 0.5, GL, -0.2, 0.3, L(rgb(84, 76, 60), 2, 0)); f.rect('stone', 0, f.len, -4, 0.05, 0.02, L(shade(CONC, 0.8), 1.2, 0.6)); k.detail(() => { f.box('metal', -0.05, 0.05, 0, GL - 0.5, -0.05, 0.08, L(DARK)); if (i % 4 === 1) f.letters((['gongdeok_pot', 'gongdeok_hair', 'gongdeok_gg', 'gongdeok_cafe'] as const)[(i >> 2) % 4], f.len / 2, GL - 0.42, 0.36, { col: rgb(226, 220, 204), d: 0.32, t: 0.05, day: 0.15, night: 1.5 }); }); }
  if (link) { const d: V2 = [(link[0] + c[0]) / 2, (link[1] + c[1]) / 2], l = Math.hypot(link[0] - c[0], link[1] - c[1]), ly = Math.atan2(-(link[1] - c[1]), link[0] - c[0]), b: V2[] = []; const q = new Face(k, c, link); for (const [u, v] of [[l / 2 - 7, -7], [l / 2 + 7, -7], [l / 2 + 7, 7], [l / 2 - 7, 7]]) b.push(q.xz(u, v)); for (const f of k.faces(b)) for (let j = 0; j < 6; j++) { const y = GL + j * 3.5; f.glass(0, f.len, y + 1.2, y + 3.5, -0.1, { nu: 8, nv: 1, col: rgb(46, 58, 56), use: 1 }), f.rect('stone', 0, f.len, y, y + 1.2, 0, L(CONC, 1.5, 0.6)); } k.cap('conc', b, GL + 21, L(rgb(110, 116, 100))), k.box('stone', d[0], -2, d[1], 6.6, GL + 2, 6.6, ly, L(CONC, 1.2, 0.9)); }
}
const P1: V2 = [2190.6, 1384.8], P2: V2 = [2240.4, 1349.2];
export const castleWest = (k: Kit) => castle(k, P1, -0.28, 150, 281, P2);
/** The nearer of the pair, and the garden before both: a path in curves between pines and clipped beds down to the crossing. */
export function castleEast(k: Kit) {
  castle(k, P2, -0.28, 152, 291);
  const beds: V2[][] = [[[2244, 1384], [2262, 1379], [2270, 1386], [2266, 1397], [2250, 1401], [2241, 1394]], [[2216, 1404], [2234, 1397], [2244, 1403], [2240, 1416], [2224, 1419], [2214, 1413]], [[2257, 1405], [2270, 1401], [2275, 1407], [2266, 1418], [2252, 1417]]];
  const pv: V2[] = [[2212, 1392], [2236, 1380], [2262, 1372], [2276, 1381], [2280, 1402], [2268, 1422], [2236, 1426], [2210, 1420]]; paving(k, pv, rgb(150, 142, 130), 0.9);
  beds.forEach((b, i) => bed(k, b, { seed: 300 + i, h: 0.45, col: rgb(140, 134, 124), pines: [6.4, 5.6, 7], dense: 0.7 })); tree(k, 2239, 1388, 7, 71), tree(k, 2275, 1393, 7.4, 72);
  k.detail(() => { bench(k, [2246, 1404], [2248.4, 1405.6], { wood: true }), bench(k, [2238, 1393], [2239.6, 1391], { wood: true }); for (const q of [[2248, 1379], [2238, 1424], [2277, 1396]] as V2[]) post(k, q[0], q[1], 4.6, 0.3); });
}
