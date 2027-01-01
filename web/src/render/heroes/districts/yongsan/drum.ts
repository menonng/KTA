// The round glass house on 용산역's front, and the glass drum of the mall's way in under it: widening to the top, rows of blue
// glass between thin steel ledges, a ribbed dome, a belly of steel panels on granite columns. Circle from the map; heights and rows
// from an aerial of 2026 and photographs of 2019 and 2026 taken at its foot (docs/districts/yongsan.md 8). Before, render/surfacedrum.ts.
import { Face, type Kit, type V2, type V3 } from '../../kit';
import { guest, I, room } from '../../indoors';
import { fitOut } from '../../trades';
import { P, land } from './land';
import { LEGS } from './lines';
import { DARK, L, poster, rgb, SOOT, STEEL } from './parts';

/** Its middle (the station's frame), the yard's level under it. */
export const MID: V2 = P(-10.45, 62.35);
const Y0 = 20.2, Y1 = 48.6, SKIN = L(178, 182, 184, 2.2, 1.6), SHELL = L(186, 188, 186, 2.4, 2.4), GRAN = L(182, 180, 172, 1.25, 1.1);
/** A place round it: a in degrees from the square, towards the east block. */
export const round = (a: number, r: number): V2 => { const t = (a * Math.PI) / 180, p = P(-10.45 + Math.sin(t) * r, 62.35 + Math.cos(t) * r); return p; };
const arc = (k: Kit, a0: number, a1: number, r: number) => new Face(k, round(a0, r), round(a1, r));

/** A ring of surface between two radii and heights, over directions a0..a1. */
function band(k: Kit, m: 'metal' | 'conc' | 'glass' | 'stone', a0: number, a1: number, n: number, r0: number, y0: number, r1: number, y1: number, l: ReturnType<typeof L>, panes = 0) {
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, A = round(a, r0), B = round(b, r0), C = round(b, r1), D = round(a, r1), g = (Math.max(r0, r1) * Math.PI) / 180, h = Math.hypot(r1 - r0, y1 - y0);
    k.quad(m, [A[0], y0, A[1]], [B[0], y0, B[1]], [C[0], y1, C[1]], [D[0], y1, D[1]], l, panes ? [[i * panes, y0], [(i + 1) * panes, y0], [(i + 1) * panes, y0 + 1], [i * panes, y0 + 1]].map(([u, v]) => [u, Math.round(v)]) as [V2, V2, V2, V2] : [[a * g, 0], [b * g, 0], [b * g, h], [a * g, h]]);
  }
}
/** Solid letters standing round a curve, each on its own tangent. */
export function curved(k: Kit, ids: string[], mid: number, r: number, y: number, h: number, step: number, col: ReturnType<typeof rgb>, o: { day?: number; night?: number; t?: number } = {}) {
  ids.forEach((id, i) => { const a = mid + (i - (ids.length - 1) / 2) * step, c = (Math.asin(h / r) * 180) / Math.PI; const f = arc(k, a - c, a + c, r); f.letters(id, f.len / 2, y, h, { col, d: r * (1 - Math.cos((c * Math.PI) / 180)) + 0.12, t: o.t ?? 0.3, day: o.day ?? 0.14, night: o.night ?? 1.1 }); });
}

export function drum(k: Kit) {
  const rows = 8, h = (Y1 - Y0 - 2.4) / rows, rad = (y: number) => 20.9 + 2.5 * ((y - Y0) / (Y1 - Y0)) ** 0.8, n = 40, blue = rgb(34, 66, 98), lip = L(158, 163, 166);
  // --- the rows of glass, a pair of ledges between each: the lower thick, the upper thin; they run out to the louvres of the east block
  for (let i = 0; i < rows; i++) {
    const y = Y0 + 2.4 + i * h, r0 = rad(y + 0.5), r1 = rad(y + h);
    band(k, 'glass', 0, 360, n, r0, y + 0.55, r1, y + h, { col: i % 3 === 1 ? rgb(46, 90, 124) : blue, aux: [0.022, 0.008, i < 3 ? 2 : 0] }, 2);
    band(k, 'metal', 0, 360, n, r0 - 0.02, y + 0.06, r0, y + 0.56, L(66, 76, 86));
    for (const [d, out, t] of [[0.06, 0.5, 0.11], [0.5, 0.26, 0.05]] as const) {
      const r = r0 + out;
      band(k, 'metal', 0, 360, n, r, y + d, r, y + d + t, lip), band(k, 'metal', 0, 360, n, r, y + d + t, r0 - 0.1, y + d + t, lip), band(k, 'metal', 0, 360, n, r0 - 0.1, y + d, r, y + d, lip);
    }
    // (every other ledge goes on to the block beside it)
    if (i % 2 === 1) { const a = round(62, r0), b = round(88, r0), q = P(17, 73), w = P(17, 66); k.block('metal', [a, b, w, q], y - 0.3, y + 0.25, SHELL, true); }
  }
  // --- the brim and the dome, its panels drawn out in a net
  const rt = rad(Y1);
  band(k, 'metal', 0, 360, n, rt + 0.1, Y1, rt + 0.75, Y1 + 0.3, lip), band(k, 'metal', 0, 360, n, rt + 0.75, Y1 + 0.3, rt + 0.75, Y1 + 1, lip), band(k, 'metal', 0, 360, n, rt + 0.75, Y1 + 1, rt, Y1 + 1, lip);
  const D = [[rt, 0.85], [rt * 0.84, 2.1], [rt * 0.64, 3.3], [rt * 0.42, 4.15], [rt * 0.2, 4.6], [0.02, 4.75]], dome = L(146, 140, 126, 0, 0);
  for (let i = 0; i + 1 < D.length; i++) band(k, 'metal', 0, 360, n, D[i][0], Y1 + D[i][1], D[i + 1][0], Y1 + D[i + 1][1], dome);
  k.detail(() => {
    const rib = L(112, 110, 102), at = (a: number, i: number): V3 => { const p = round(a, D[i][0]); return [p[0], Y1 + D[i][1] + 0.03, p[1]]; };
    for (let i = 0; i < 4; i++) for (let a = 0; a < 360; a += [10, 12, 18, 30][i]) { const s = [10, 12, 18, 30][i], o = i % 2 ? s / 2 : 0; k.bar('metal', at(a + o, i), at(a + o + s / 2, i + 1), 0.1, 0.05, rib), k.bar('metal', at(a + o + s, i), at(a + o + s / 2, i + 1), 0.1, 0.05, rib), i && k.bar('metal', at(a + o, i), at(a + o + s, i), 0.1, 0.05, rib); }
    k.tube('metal', MID[0], MID[1], 0.55, Y1 + 4.6, Y1 + 6.4, L(98, 84, 72), 10), k.tube('metal', MID[0], MID[1], 1, Y1 + 6.4, Y1 + 6.7, L(98, 84, 72), 10);
    for (const a of [20, 100, 190, 280, 330]) { const p = round(a, rt); k.bar('metal', [p[0], Y1 + 1, p[1]], [p[0], Y1 + 2.6, p[1]], 0.06, 0.06, STEEL); }
    const b = round(-150, 9); k.box('metal', b[0], Y1 + 3.2, b[1], 2.2, 1.6, 1.3, 0.7, L(176, 174, 164, 1, 1));
  });
  // --- the belly: a steel rim in two steps, a shallow bowl of panels with lamps and slots
  for (const [r0, y0, r1, y1] of [[20.6, Y0 - 0.1, 22.5, Y0 + 0.5], [22.5, Y0 + 0.5, 22.5, Y0 + 1.5], [22.5, Y0 + 1.5, 21.4, Y0 + 2.4]]) band(k, 'metal', 0, 360, n, r0, y0, r1, y1, SHELL);
  for (const [r0, y0, r1, y1] of [[0.02, 17.4, 9.5, 17.5], [9.5, 17.5, 15, 18.5], [15, 18.5, 20.6, Y0 - 0.1]]) band(k, 'metal', 0, 360, n, r0, y0, r1, y1, L(150, 154, 154, 1.8, 1.8));
  k.detail(() => {
    for (const [a, r] of [[-40, 13], [-10, 12.5], [22, 13], [52, 13], [-62, 15.5], [6, 17.5]]) { const p = round(a, r); k.box('metal', p[0], (r > 15 ? 18.7 : 17.9) - 0.06, p[1], 1.1, 0.1, 0.28, 0.74 - (a * Math.PI) / 180, SOOT, true); }
    for (let a = -96; a < 100; a += 16) for (const r of [11.4, 17]) { const p = round(a, r); k.box('lamp', p[0], (r > 15 ? 18.85 : 17.75) - 0.05, p[1], 0.17, 0.05, 0.17, 0.7, { col: rgb(255, 238, 210) }, true); }
  });
  // --- columns: granite drums, a dark ring where they meet the belly
  for (const a of LEGS) {
    const p = round(a, 19), g = land(...p) - 0.3;
    k.tube('stone', p[0], p[1], 1.15, g, 18.7, GRAN, 20), k.tube('metal', p[0], p[1], 1.3, 18.4, 19.5, SOOT, 20);
  }
  // --- the name over the square, and toward the road
  curved(k, ['yongsan_yo', 'yongsan_sa', 'yongsan_ye'], 5, rt + 0.5, Y1 - 4.3, 2.9, 11, rgb(226, 229, 230), { t: 0.45 });
  const e = arc(k, -7.5, 17.5, rt + 0.15); e.letters('yongsan_stn_en', e.len / 2, Y1 - 6, 1.02, { col: rgb(226, 229, 230), d: 0.75, t: 0.16, day: 0.12, night: 1 });
  entrance(k);
}

/** The mall's way in under the belly: a glass drum two storeys high behind a dark curved roof, lit from within. */
function entrance(k: Kit) {
  const r = 11.2, g0 = land(...round(0, r)), n = 14, a0 = -66, a1 = 66, s = (a1 - a0) / n, warm = rgb(236, 206, 150);
  // the room: one floor deep into the block, its shops along the back
  const f = W2(k, -r + 2, r - 2, r * 0.42), y = g0 + 0.06;
  room(k, f, 0, f.len, y, y + 4.2, 0, 9.5, { floor: rgb(196, 190, 180), wall: rgb(210, 200, 182), ceil: rgb(226, 222, 214), lamps: 'spots' });
  room(k, f, 0, f.len, y + 5, y + 9.4, 0, 9.5, { floor: rgb(190, 176, 150), wall: rgb(226, 204, 160), ceil: rgb(236, 226, 206), lamps: 'discs' });
  k.cap('inn', [...Array.from({ length: n + 1 }, (_, i) => round(a0 + s * i, r - 0.1))], y, I(rgb(196, 190, 180), 1)), k.cap('inn', Array.from({ length: n + 1 }, (_, i) => round(a0 + s * i, r - 0.1)), y + 4.2, I(rgb(226, 222, 214), 2, 0.3), true);
  k.cap('inn', Array.from({ length: n + 1 }, (_, i) => round(a0 + s * i, r - 0.1)), y + 9.4, I(rgb(236, 226, 206), 2, 0.35), true), k.cap('inn', Array.from({ length: n + 1 }, (_, i) => round(a0 + s * i, r - 0.1)), y + 5, I(rgb(190, 176, 150), 1));
  k.detail(() => {
    const b = W2(k, -r + 3, r - 3, -3.6); fitOut(k, b, 0, b.len, y, y + 3.6, 0, ['beauty', 'shoes', 'cafe'], 21);
    const C = [rgb(58, 64, 76), rgb(112, 98, 82), rgb(128, 124, 118), rgb(86, 58, 56)];
    for (let i = 0; i < 9; i++) { const p = round(-50 + i * 13, 5 + ((i * 7) % 5)); guest(k, p[0], y, p[1], i * 1.9, false, C[i % 4], rgb(26, 22, 20), 3); }
  });
  for (let i = 0; i < n; i++) {
    const q = arc(k, a0 + s * i, a0 + s * (i + 1), r), W = q.len, mid = Math.abs(i - (n - 1) / 2) < 2.2;
    q.pane(0, W, y, y + 3.5, 0, 0.14, 1.1), q.pane(0, W, y + 5.1, y + 9.4, 0, 0.1, 1.2);
    q.box('metal', 0, W, y + 3.5, y + 5.1, -0.1, 0.12, DARK), q.box('metal', 0, W, y + 9.4, 17.6, -0.4, 0.05, L(120, 122, 120, 1.6, 1.6)), q.rect('metal', 0, W, g0 - 0.4, y, 0.05, DARK);
    k.detail(() => {
      q.box('metal', -0.05, 0.05, y, y + 9.4, -0.08, 0.1, DARK);
      for (const u of [W / 3, (W * 2) / 3]) q.box('metal', u - 0.03, u + 0.03, y + 5.1, y + 9.4, -0.06, 0.08, DARK);
      for (const v of [6.5, 7.9]) q.box('metal', 0, W, y + v, y + v + 0.06, -0.06, 0.08, DARK);
      if (mid) for (const e of [0.04, W / 2 - 0.12, W / 2 + 0.12]) q.box('metal', e - 0.02, e + 0.02, y + 0.8, y + 1.7, 0.1, 0.14, STEEL); else poster(q, 'yongsan_week', W * 0.2, W * 0.8, y + 0.5, y + 3.2, 0.12, { night: 0.7 });
    });
  }
  // the dark roof over the doors, its name along the edge
  const cap = [...Array.from({ length: 13 }, (_, i) => round(-60 + i * 10, r + 2.6)), ...Array.from({ length: 13 }, (_, i) => round(60 - i * 10, r - 0.05))];
  k.cap('metal', cap, y + 3.85, L(34, 35, 37, 1.5, 1.5), true), k.cap('metal', cap, y + 5.05, L(60, 62, 64, 1.5, 1.5));
  for (let i = 0; i < 12; i++) arc(k, -60 + i * 10, -50 + i * 10, r + 2.6).rect('metal', 0, ((r + 2.6) * Math.PI) / 18, y + 3.85, y + 5.05, 0, L(38, 39, 41));
  const c = arc(k, -24, 24, r + 2.6); c.letters('yongsan_railmall', c.len / 2, y + 4.1, 0.86, { col: rgb(232, 232, 228), d: 1.28, t: 0.14, day: 0.16, night: 1.2 });
  k.detail(() => { for (let a = -54; a <= 54; a += 9) { const p = round(a, r + 1.4); k.box('lamp', p[0], y + 3.8, p[1], 0.14, 0.05, 0.14, 0, { col: rgb(255, 232, 196) }, true); } });
  for (let i = 0; i < 6; i++) { const q = arc(k, -45 + i * 15, -30 + i * 15, r); k.detail(() => q.wash(0, q.len, y + 9.4, y + 14, 0.08, [warm[0] * 0.3, warm[1] * 0.3, warm[2] * 0.3])); }
}
/** A wall facing the square, `a`..`b` along the tracks from the drum's middle, `t` before it. */
const W2 = (k: Kit, a: number, b: number, t: number) => new Face(k, P(-10.45 + a, 62.35 + t), P(-10.45 + b, 62.35 + t));
