// What stands in the mall over 용산역: rails of clothes, shelves, tables of goods, counters with clerks, beds, machines full of dolls, each
// on the rectangle the walker is kept out of (mallplan.ts). Few shapes, used over and over.
import { ball, guest, I, shelves } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { P } from './land';
import { along, board, bush, card, DYE, flat, furnish, hung, lying, leaning, manne, pair, pile, shoe, shown, type Ware } from './mallgoods';
import type { R4, Thing, Way } from './mallplan';

export const COATS: RGB[] = [rgb(40, 44, 54), rgb(112, 98, 82), rgb(74, 82, 74), rgb(168, 160, 148), rgb(86, 58, 56), rgb(64, 78, 110)], HAIR = rgb(26, 22, 20), DOLL = rgb(214, 208, 200);
const WEAR: RGB[] = [rgb(34, 36, 42), rgb(206, 202, 194), rgb(150, 132, 108), rgb(72, 84, 104), rgb(118, 122, 110), rgb(150, 66, 58), rgb(190, 172, 148), rgb(92, 104, 88)];
const WHITE = rgb(194, 193, 188), BLACK = rgb(30, 31, 34), WOOD = rgb(132, 116, 96), STEEL = rgb(150, 153, 155), WARM = rgb(255, 232, 196), CYAN = rgb(70, 196, 210);
const In = (c: RGB, glow = 0) => I(c, 6, glow);

/** The front of a rectangle as a wall, seen from where it looks to: u along it, d below 0 into it. */
export function front(k: Kit, [s0, t0, s1, t1]: R4, o: Way): Face {
  const [a, b] = o === 't+' ? [P(s0, t1), P(s1, t1)] : o === 't-' ? [P(s1, t0), P(s0, t0)] : o === 's-' ? [P(s0, t0), P(s0, t1)] : [P(s1, t1), P(s1, t0)];
  return new Face(k, a, b);
}
export const deepOf = ([s0, t0, s1, t1]: R4, o: Way) => (o[0] === 't' ? t1 - t0 : s1 - s0);
/** Somebody at (s, t) who looks along `way` (radians off the front of `o`). */
export function someone(k: Kit, p: V2, y: number, yaw: number, sits = false, coat = 0, doll = false) { guest(k, p[0], y, p[1], yaw, sits, doll ? WEAR[coat % 8] : COATS[coat % 6], doll ? DOLL : HAIR, 6); }
const yawOf = (f: Face) => Math.atan2(f.n[0], f.n[1]);

export function thing(k: Kit, q: Thing, y: number, seed: number) {
  const f = front(k, q.r, q.o), W = f.len, D = deepOf(q.r, q.o), R = rng(seed * 97 + 5), h = q.h;
  const box = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, c: RGB, glow = 0, back = true) => f.box('inn', u0, u1, y + y0, y + y1, -v1, -v0, In(c, glow), back);
  const who = (u: number, v: number, turn: number, sits = false, up = 0, doll = false) => someone(k, f.xz(u, -v), y + up, yawOf(f) + turn, sits, Math.floor(R() * 8), doll);
  switch (q.k) {
    case 'rail': {
      const two = D > 1, wall = h > 1.55, top = wall ? h + 0.12 : h;
      for (const v of two ? [D * 0.25, D * 0.75] : [D * 0.5]) {
        box(0, W, top - 0.05, top - 0.02, v - 0.015, v + 0.015, STEEL); const n = Math.max(1, Math.round(W / 2.2)); if (!wall) for (let i = 0; i <= n; i++) box((W * i) / n - 0.015, (W * i) / n + 0.015, 0, top - 0.02, v - 0.015, v + 0.015, STEEL, 0, false);
        hung(f, 0.08, W - 0.1, y + top - 0.03, v, seed * 5 + Math.round(v * 9), Math.min(1.15, top - 0.35), 0.02, wall);
      }
      if (!wall) { box(0, W, 0.04, 0.07, D * 0.2, D * 0.8, STEEL); for (const [u, t] of [[W * 0.24, -0.02], [W * 0.72, -0.02]] as V2[]) if (W > 2) shown(f, u, y + top + 0.02, t, DYE[Math.floor(R() * 12)], Math.floor(R() * 8), 1.02); box(W / 2 - 0.01, W / 2 + 0.01, top, top + 0.16, D / 2, D / 2 + 0.02, STEEL), box(W / 2 - 0.12, W / 2 + 0.12, top + 0.14, top + 0.42, D / 2, D / 2 + 0.015, BLACK), flat(f, 'sale', 0, W / 2 - 0.11, W / 2 + 0.11, y + top + 0.15, y + top + 0.41, -D / 2 + 0.005, 0.4); }
      else { // over the rail a shelf of folded things and bags, boards between the bays, one piece of each bay shown
        box(0, W, top + 0.1, top + 0.13, 0.1, D, WOOD); for (let u = 0.2; u < W - 0.5; u += 0.48) { const q = R(); if (q < 0.5) pile(f, u, 0.18, y + top + 0.13, 0.1 + R() * 0.16, DYE[Math.floor(R() * 12)]); else if (q < 0.75) { const c = shade(DYE[Math.floor(R() * 12)], 0.9), e = u + 0.36; box(u, e, top + 0.13, top + 0.38, 0.24, 0.4, c), f.wire('inn', [[u + 0.1, y + top + 0.38, -0.3], [u + 0.13, y + top + 0.5, -0.3], [u + 0.23, y + top + 0.5, -0.3], [u + 0.26, y + top + 0.38, -0.3]], 0.016, In(shade(c, 0.7))); } }
        box(0, W, 0, 0.1, 0.05, D, shade(WOOD, 0.7)); const n = Math.max(1, Math.round(W / 2.4)); for (let i = 0; i <= n; i++) box(Math.max(0, (W * i) / n - 0.03), Math.min(W, (W * i) / n + 0.03), 0, top + 0.13, 0.12, D, shade(WOOD, 0.85)); for (let i = 0; i < n; i++) { for (let u = (W * i) / n + 0.14; u < (W * (i + 1)) / n - 0.3; u += 0.56) pair(f, u, 0.12, y + 0.1, DYE[Math.floor(R() * 12)]); shown(f, (W * (i + 0.5)) / n, y + top, 0.03, DYE[Math.floor(R() * 12)], Math.floor(R() * 8), 1.1); }
      }
      break;
    }
    case 'shelf': {
      if (!q.g) { shelves(k, f, 0, W, y + 0.5, y + h, -D + 0.02, h > 2.3 ? 6 : 5, 'g_beauty', seed, rgb(206, 204, 198), 0.5, 6), box(0, W, 0, 0.5, 0, D, WHITE); for (let u = 0.6; u < W; u += 0.9) box(u - 0.006, u + 0.006, 0.04, 0.46, -0.004, 0, STEEL, 0, false); box(0, W, 0.5, 0.52, 0, D, rgb(176, 174, 168)); for (let u = 0.15; u < W - 0.2; u += 0.3) if (R() < 0.7) { const e = 0.05 + R() * 0.04; box(u, u + e, 0.52, 0.6 + R() * 0.12, 0.06, 0.06 + e, [rgb(190, 160, 148), rgb(150, 84, 88), rgb(178, 176, 170), rgb(104, 124, 142)][Math.floor(R() * 4)], 0.1, false); } break; }
      const n = Math.round((h - 0.14) / (q.g === 1 ? 0.47 : 0.37)), t = (h - 0.14) / n, c = q.g === 1 ? rgb(118, 100, 82) : WHITE, lit = rgb(206, 196, 176); f.rect('inn', 0, W, y, y + h, -D + 0.02, In(q.g === 1 ? rgb(158, 142, 122) : rgb(186, 192, 196), 0.25)), box(0, W, 0, 0.14, 0, D, BLACK);
      for (let i = 0; i < n; i++) { const a = y + 0.17 + i * t; if (q.g === 1) { f.rect('inn', 0, W, a - 0.03, a, -0.02, In(c)), k.quad('inn', f.at(0, a, -0.02), f.at(W, a, -0.02), f.at(W, a, -D), f.at(0, a, -D), In(shade(c, 1.1))), f.rect('inn', 0, W, a + t - 0.05, a + t - 0.03, -D + 0.05, In(WARM, 1)); for (let u = 0.12; u < W - 0.28; u += 0.38) if (i === 0) box(u, u + 0.3, 0.17, 0.3, 0.06, 0.32, rgb(168, 160, 148)), (u += 0.1), shoe(f, u, 0.06, y + 0.3, DYE[Math.floor(R() * 12)]); else shoe(f, u + 0.08, 0.06, a, DYE[Math.floor(R() * 12)]); } else board(f, 0.02, W - 0.02, a, t, 0.03, D - 0.06, i === n - 1 ? 'figs' : i === n - 2 && q.g === 2 && seed % 3 === 0 ? 'plush' : (['boxes', 'boxes', 'packs', 'boxes'] as Ware[])[(i + seed) % 4], seed * 9 + i, 0.14, c); }
      const m = Math.max(1, Math.round(W / 1.2)); for (let i = 0; i <= m; i++) box(Math.max(0, (W * i) / m - 0.015), Math.min(W, (W * i) / m + 0.015), 0, h, 0.01, D, c, 0, false); box(0, W, h - 0.01, h + 0.03, 0, D, c), box(0, W, h - 0.05, h - 0.01, 0.01, 0.05, lit, 1); break;
    }
    case 'gond': {
      const b = new Face(k, f.xz(W, -D), f.xz(0, -D)), foot = [rgb(178, 166, 74), rgb(66, 128, 132), rgb(46, 62, 96), rgb(150, 52, 48), BLACK][seed % 5], n = 3, t = (h - 0.42) / n, W0: Ware[] = q.g === 4 ? ['fold', 'plush', 'fold'] : seed % 2 ? ['boxes', 'boxes', 'packs'] : ['boxes', 'plush', 'boxes'];
      box(0, W, 0, 0.24, 0, D, foot), box(0, W, 0.24, h, D / 2 - 0.015, D / 2 + 0.015, WHITE); for (const e of [0, W]) box(e ? e - 0.03 : 0, e ? e : 0.03, 0.24, h + 0.02, 0.08, D - 0.08, WHITE);
      for (const e of [f, b]) for (let i = 0; i < n; i++) board(e, 0.03, W - 0.03, y + 0.27 + i * (t + 0.05), t, i * 0.05 + 0.02, D / 2 - 0.05 - i * 0.05, W0[(i + (e === f ? 0 : 1)) % 3], seed * 7 + i + (e === f ? 0 : 40), 0.1);
      for (const [e, j] of [[new Face(k, f.xz(W, 0), f.xz(W, -D)), 0], [new Face(k, f.xz(0, -D), f.xz(0, 0)), 1]] as [Face, number][]) flat(e, 'post', (seed + j * 2) % 6, D / 2 - 0.3, D / 2 + 0.3, y + 0.3, y + h - 0.05, 0.004, 0.3); // (a picture on each end)
      for (let u = 0.7; u < W - 0.5; u += 1.8) { const c = [rgb(146, 50, 48), rgb(50, 66, 104), rgb(58, 110, 112)][Math.floor(R() * 3)]; box(u, u + 1, h + 0.02, h + 0.36, D / 2 - 0.02, D / 2 + 0.02, c, 0.05); for (const e of [f, b]) { const a = e === f ? u : W - u - 1; flat(e, R() < 0.5 ? 'folk' : 'name', 0, a + 0.04, a + 0.96, y + h + 0.05, y + h + 0.33, -D / 2 + 0.026, 0.5); } } break;
    }
    case 'table': {
      if (h < 0.5) { box(0, W, h - 0.05, h, 0, D, rgb(112, 98, 84)), box(0.1, W - 0.1, 0.1, 0.13, 0.1, D - 0.1, rgb(112, 98, 84)); for (const u of [0.05, W - 0.05]) for (const v of [0.05, D - 0.05]) box(u - 0.02, u + 0.02, 0, h - 0.05, v - 0.02, v + 0.02, BLACK, 0, false); for (let i = 0; i < 3; i++) lying(f, W * 0.3 + i * 0.24, D * 0.35, y + h, 1 + i, i + seed, 0.2); const p = f.xz(W * 0.8, -D * 0.5); k.tube('inn', p[0], p[1], 0.07, y + h, y + h + 0.16, In(rgb(172, 166, 154)), 8), bush(k, p[0], y + h + 0.14, p[1], 0.2, seed); break; }
      const w = q.g === 2 || q.g === 3 || q.g === undefined ? WOOD : WHITE, g = q.g ?? 0; box(0, W, h - 0.06, h, 0, D, w); for (const u of [0.06, W - 0.06]) for (const v of [0.06, D - 0.06]) box(u - 0.03, u + 0.03, 0, h - 0.06, v - 0.03, v + 0.03, g === 1 ? WHITE : g === 3 ? w : BLACK, 0, false);
      if (h > 0.6) { box(0.1, W - 0.1, 0.16, 0.2, 0.1, D - 0.1, w); for (const e of [f, new Face(k, f.xz(W, -D), f.xz(0, -D))]) for (let u = 0.2; u < W - 0.5; u += 0.42) if (R() < (e === f ? 0.85 : g === 0 ? 0.3 : 0.7)) { if (g === 0 || g === 4) g ? e.box('inn', u, u + 0.34, y + 0.2, y + 0.33 + (R() < 0.5 ? 0.13 : 0), -0.44, -0.14, In(rgb(168, 160, 148))) : pile(e, u, 0.14, y + 0.2, 0.12 + R() * 0.2, DYE[Math.floor(R() * 12)]); else if (g === 3) along(e, 'spine', Math.floor(R() * 2), u, u + 0.4, y + 0.2, y + 0.46, -0.16, 2.2, R()); else e.box('inn', u, u + 0.36, y + 0.2, y + 0.44, -0.44, -0.14, In(shade(rgb(158, 124, 90), 0.85 + R() * 0.3))); } }
      const nv = Math.max(1, Math.floor((D - 0.06) / (g === 2 ? 0.52 : 0.38))), dv = (D - 0.06) / nv, mid = Math.floor(W / 2 / 0.4);
      if (g === 3) { for (let u = 0.1, i = 0; u < W - 0.18; u += 0.2, i++) for (let j = 0; j < nv; j++) { if (R() < 0.08) continue; const t = Math.floor(i / 2) * 3 + j * 5 + seed; j === nv - 1 && i % 5 < 2 ? leaning(f, u, 0.06 + j * dv, y + h + 0.01, t % 8, 0.17) : lying(f, u, 0.05 + j * dv, y + h, 2 + Math.floor(((t * 7) % 11) * 0.9), t % 8, 0.165); } }
      else if (g === 4) { for (let u = 0.16; u < W - 0.24; u += 0.31) for (let j = 0; j < nv; j++) { const up = j ? 0.14 : 0; if (j) box(u - 0.05, u + 0.2, h, h + up, 0.06 + j * dv, 0.04 + (j + 1) * dv, rgb(160, 152, 140)); pair(f, u, 0.07 + j * dv, y + h + up, DYE[Math.floor(R() * 12)]); } }
      else if (g === 2) { // bread in trays, loaves, rolls and rings, a card before each
        for (let u = 0.08; u < W - 0.4; u += 0.54) for (let j = 0; j < nv; j++) { const v = 0.04 + j * dv, c = [rgb(188, 142, 90), rgb(168, 112, 66), rgb(200, 166, 112), rgb(126, 82, 54)][Math.floor(R() * 4)], m = Math.floor(R() * 3); box(u, u + 0.44, h, h + 0.03, v, v + dv - 0.05, rgb(96, 74, 56)), box(u + 0.02, u + 0.42, h + 0.03, h + 0.035, v + 0.02, v + dv - 0.07, rgb(196, 188, 170)); for (let i = 0; i < 6; i++) { const p = f.at(u + 0.09 + (i % 3) * 0.13, y + h + 0.075, -v - 0.1 - Math.floor(i / 3) * 0.15); m === 0 ? ball(k, 'inn', p, 0.065, In(shade(c, 0.9 + R() * 0.2), 0.05), 6, 0.72) : m === 1 ? k.box('inn', p[0], p[1] - 0.04, p[2], 0.045, 0.065, 0.075, yawOf(f) + 0.3, In(shade(c, 0.9 + R() * 0.2), 0.05)) : k.tube('inn', p[0], p[2], 0.06, p[1] - 0.04, p[1] + 0.01, In(c, 0.05), 7); } box(u + 0.15, u + 0.29, h, h + 0.09, v - 0.01, v, rgb(44, 48, 46)); }
      } else if (g === 1) { for (let u = 0.08; u < W - 0.3; u += 0.4) for (let j = 0; j < nv; j++) { const v = 0.05 + j * dv, t = 0.26, z = h + j * 0.1; if (j) box(u - 0.02, u + 0.38, h, z, v - 0.01, v + dv, WHITE); const i = Math.floor(R() * 10); box(u, u + 0.34, z, z + t, v + 0.05, v + 0.22, rgb(150, 154, 158)), flat(f, 'boxes', i % 2, u, u + 0.34, y + z, y + z + t, -v - 0.045, 0.1, undefined, (i >> 1) * 0.2, (i >> 1) * 0.2 + 0.196), flat(new Face(k, f.xz(W, -D), f.xz(0, -D)), 'boxes', 1 - (i % 2), W - u - 0.34, W - u, y + z, y + z + t, -D + v + 0.225, 0.1, undefined, (i >> 1) * 0.2, (i >> 1) * 0.2 + 0.196); } }
      else for (let i = 0; i * 0.4 < W - 0.4; i++) for (let j = 0; j < nv; j++) { if (i === mid && W > 2.4) continue; if (R() < 0.06) continue; pile(f, 0.06 + i * 0.4, 0.05 + j * dv, y + h, 0.07 + R() * 0.16, DYE[Math.floor(R() * 12)], 0.34, Math.min(0.3, dv - 0.05)); }
      if (g !== 2 && W > 2.4) { const u = g === 0 ? mid * 0.4 + 0.24 : W * 0.5; box(u - 0.01, u + 0.01, h, h + 0.3, D / 2, D / 2 + 0.02, BLACK), flat(f, 'sale', 0, u - 0.13, u + 0.13, y + h + 0.3, y + h + 0.6, -D / 2 + 0.01, 0.4), flat(new Face(k, f.xz(W, -D), f.xz(0, -D)), 'sale', 0, W - u - 0.13, W - u + 0.13, y + h + 0.3, y + h + 0.6, -D / 2 + 0.01, 0.4); }
      break;
    }
    case 'case': {
      const lo = q.g ? 0.72 : h - 0.3, b = new Face(k, f.xz(W, -D), f.xz(0, -D)), c = q.g ? WHITE : seed % 2 ? rgb(52, 53, 58) : rgb(176, 168, 154); box(0, W, 0, lo, 0.03, D - 0.03, c), box(0, W, lo - 0.05, lo, 0, D, q.g ? WHITE : rgb(168, 144, 96), 0.06), box(0.03, W - 0.03, 0.03, 0.06, 0.01, 0.03, q.g ? CYAN : WARM, 1.2);
      if (q.g) for (const e of [f, b]) for (let i = 0; i < 2; i++) f.k.quad('inn', e.at(0.04, y + 0.1 + i * 0.3, -0.02), e.at(W - 0.04, y + 0.1 + i * 0.3, -0.02), e.at(W - 0.04, y + 0.1 + i * 0.3, -0.05), e.at(0.04, y + 0.1 + i * 0.3, -0.05), In(WHITE)), along(e, 'boxes', (i + seed) % 2, 0.05, W - 0.05, y + 0.11 + i * 0.3, y + 0.35 + i * 0.3, -0.022, 1.9, 0.2 * (seed % 5), 0.1), e.rect('inn', 0.04, W - 0.04, y + 0.36 + i * 0.3, y + 0.39 + i * 0.3, -0.02, In(WHITE, 0.3));
      else for (let u = 0.9; u < W - 0.3; u += 0.9) box(u - 0.008, u + 0.008, 0.08, lo - 0.06, 0.02, 0.03, rgb(168, 144, 96), 0, false);
      box(0.04, W - 0.04, lo, lo + 0.01, 0.04, D - 0.04, rgb(204, 202, 196), 0.5, false); for (const e of k.faces([f.xz(0, 0), f.xz(W, 0), f.xz(W, -D), f.xz(0, -D)])) e.pane(0, e.len, y + lo, y + h, 0, 0.05, 0.7), e.box('inn', 0, e.len, y + h - 0.02, y + h, -0.02, 0, In(STEEL)), e.box('inn', -0.012, 0.012, y + lo, y + h, -0.012, 0.012, In(STEEL));
      if (q.g) { for (let u = 0.3, i = 0; u < W - 0.2; u += 0.42, i++) if (i % 3 === 1) robot(k, f.at(u, y + lo + 0.02, -D * 0.36), yawOf(f) + (R() - 0.5), 0.46 + R() * 0.08, [[rgb(186, 188, 190), rgb(48, 78, 140)], [rgb(150, 44, 42), rgb(60, 60, 64)], [rgb(60, 74, 104), rgb(184, 152, 72)]][Math.floor(R() * 3)] as [RGB, RGB]); for (const v of [0.2, 0.62, 0.84]) along(f, 'figs', Math.round(v * 10) % 2, 0.06, W - 0.06, y + lo + 0.02, y + lo + 0.36, -D * v, 2.6, (seed % 11) / 11 + v, 0.12); box(0.04, W - 0.04, h - 0.045, h - 0.025, D / 2 - 0.02, D / 2 + 0.02, rgb(240, 240, 232), 2); if (W > 3) for (const u of [W / 2]) for (const v of [0, D]) box(u - 0.012, u + 0.012, lo, h, v - 0.012, v + 0.012, STEEL); }
      else { for (let u = 0.15; u < W - 0.1; u += 0.27) for (const v of [D * 0.25, D * 0.55]) { const e = 0.028 + R() * 0.02, p = f.xz(u, -v), m = [rgb(190, 160, 146), rgb(150, 70, 78), rgb(186, 182, 176), rgb(96, 114, 132), rgb(182, 150, 92)][Math.floor(R() * 5)]; R() < 0.5 ? k.tube('inn', p[0], p[1], e, y + lo + 0.01, y + lo + 0.07 + R() * 0.1, In(m, 0.12), 6) : box(u - e, u + e, lo + 0.01, lo + 0.06 + R() * 0.12, v - e, v + e, m, 0.12, false); } box(0.03, W - 0.03, h, h + 0.02, D * 0.72, D - 0.03, rgb(170, 176, 176)); const p = W * 0.7; box(p, p + 0.4, h + 0.02, h + 0.5, D * 0.78, D * 0.82, BLACK), flat(f, 'post', (seed + 3) % 6, p + 0.03, p + 0.37, y + h + 0.03, y + h + 0.49, -D * 0.78 + 0.006, 0.7); for (let u = W * 0.12; u < W * 0.5; u += 0.3) box(u, u + 0.08, h + 0.02, h + 0.14 + R() * 0.1, D * 0.78, D * 0.86, [rgb(186, 156, 142), rgb(176, 172, 164), rgb(100, 120, 134)][Math.floor(R() * 3)], 0.1, false); }
      if (!q.g && R() < 0.18) who(W * (0.3 + R() * 0.4), D + 0.45, 0); break;
    }
    case 'counter': {
      box(0, W, 0, h - 0.06, 0.06, D, shade(WOOD, 0.75)), box(0, W, h - 0.06, h, 0, D, WHITE), box(0.1, W - 0.1, 0.1, 0.14, 0.02, 0.06, WARM, 1.2);
      for (let u = 0.7; u < W - 0.5; u += 2.4) box(u, u + 0.34, h + 0.08, h + 0.34, D * 0.4, D * 0.4 + 0.03, BLACK), box(u + 0.14, u + 0.2, h, h + 0.1, D * 0.4, D * 0.4 + 0.05, BLACK);
      box(W * 0.45, W * 0.45 + Math.min(1.6, W * 0.35), h, h + 0.34, 0.1, D - 0.1, rgb(190, 170, 130), 0.5); for (let u = W * 0.46; u < W * 0.45 + Math.min(1.5, W * 0.33); u += 0.2) box(u, u + 0.13, h + 0.36, h + 0.44, 0.15, 0.4, rgb(176, 124, 70), 0.1);
      who(W * 0.25, D + 0.45, 0), W > 6 && who(W * 0.72, D + 0.45, 0);
      break;
    }
    case 'pod': { box(0, W, 0, h, 0, D, WHITE), box(0.02, W - 0.02, 0.02, 0.05, -0.02, 0, WARM, 1.4); const n = Math.max(2, Math.round(W / 0.75)); for (let i = 0; i < n; i++) manne(k, f.xz((W * (i + 0.5)) / n, -D * (0.35 + 0.3 * (i % 2))), y + h, yawOf(f) + (R() - 0.5) * 0.9, seed * 5 + i); const u = W - 0.3; box(u - 0.14, u + 0.14, h, h + 0.3, D * 0.7, D * 0.7 + 0.02, BLACK), flat(f, 'sale', 0, u - 0.12, u + 0.12, y + h + 0.02, y + h + 0.28, -D * 0.7 + 0.006, 0.4); break; }
    case 'bed': {
      const c = WEAR[[3, 7, 2, 5][Math.floor(R() * 4)]]; box(0, W, 0.06, 0.32, 0.1, D, WOOD), box(0.06, W - 0.06, 0.32, h, 0.14, D - 0.1, WHITE), box(0.02, W - 0.02, 0.36, h + 0.04, 0.1, D * 0.62, c), box(0.02, W - 0.02, 0.36, h + 0.06, D * 0.5, D * 0.64, shade(c, 1.35)), box(0, W, 0.06, 1.15, D - 0.1, D, shade(WOOD, 0.7));
      for (const u of [0.25, W / 2 + 0.1]) box(u, u + W / 2 - 0.4, h, h + 0.16, D - 0.62, D - 0.16, rgb(200, 198, 190)); break;
    }
    case 'sofa': {
      const c = [rgb(116, 108, 98), rgb(132, 130, 124), rgb(78, 86, 86), rgb(140, 124, 106)][Math.floor(R() * 4)], n = Math.max(1, Math.round(W / 0.9)); box(0, W, 0.1, 0.34, 0, D, shade(c, 0.8)), box(0, W, 0.34, h, D - 0.25, D, c), box(0, 0.2, 0.34, 0.6, 0, D, c), box(W - 0.2, W, 0.34, 0.6, 0, D, c);
      for (let i = 0; i < n; i++) { const a = 0.22 + ((W - 0.44) * i) / n, b = a + (W - 0.44) / n - 0.03; box(a, b, 0.34, 0.46, 0.02, D - 0.26, shade(c, 1.1)), box(a + 0.06, b - 0.06, 0.48, h + 0.05, D - 0.4, D - 0.26, shade(c, 1.15)); }
      if (R() < 0.5) who(W * 0.35, D * 0.42, 0, true, 0.46); break;
    }
    case 'claw': {
      const n = Math.max(1, Math.round(W / 0.95)), w = W / n, C = [rgb(182, 84, 116), rgb(190, 190, 192), rgb(76, 118, 168), rgb(190, 190, 192)];
      for (let i = 0; i < n; i++) {
        const a = i * w + 0.02, b = (i + 1) * w - 0.02, c = C[(i + seed) % 4], m = (a + b) / 2, neon = i % 2 ? rgb(90, 190, 200) : rgb(190, 90, 160); box(a, b, 0, 0.75, 0, D, c, 0.1), f.plate('inn', [[a + 0.06, y + 0.1], [a + 0.5, y + 0.1], [b - 0.06, y + 0.68], [b - 0.34, y + 0.68]], 0.004, 0.004, In(shade(neon, 0.8), 0.2)), box(a + 0.08, a + 0.36, 0.12, 0.44, -0.012, 0.01, rgb(28, 28, 32)), box(a, b, 0.75, 0.9, -0.14, 0.3, shade(c, 0.75)), f.wire('inn', [[a + 0.25, y + 0.9, 0.06], [a + 0.25, y + 1.02, 0.06]], 0.025, In(BLACK)), ball(k, 'inn', f.at(a + 0.25, y + 1.04, 0.06), 0.035, In(rgb(160, 50, 50)), 5), box(b - 0.34, b - 0.22, 0.9, 0.93, -0.1, 0, rgb(190, 150, 70), 0.5, false);
        box(a, b, 1.62, h, 0, D, c, 0.3), flat(f, 'plush', 0, a + 0.04, b - 0.04, y + 1.63, y + h - 0.02, 0.006, 0.6, undefined, ((i * 2) % 6) / 6, ((i * 2) % 6) / 6 + 0.333), box(a + 0.05, b - 0.05, 1.58, 1.62, 0.05, D - 0.05, rgb(255, 246, 230), 2), box(a, b, 0.9, 1.62, D - 0.04, D, rgb(182, 190, 196), 0.5), box(a + 0.03, b - 0.03, 0.76, 0.96, 0.03, D - 0.05, rgb(176, 182, 186), 0.2);
        for (const u of [a, b - 0.04]) { box(u, u + 0.04, 0.9, 1.62, 0, 0.04, neon, 1.3, false), box(u, u + 0.04, 0.9, 1.62, D - 0.05, D, STEEL, 0, false); }
        f.pane(a, b, y + 0.9, y + 1.62, -0.01, 0.05, 0.8); for (const [v, e, s] of [[0.16, 0.3, 1], [0.34, 0.36, 0.9], [0.52, 0.42, 0.8]]) flat(f, 'plush', 0, a + 0.05, b - 0.05, y + 0.94 + (e - 0.3) * 0.7, y + 1.1 + e * 0.7 - 0.08, -v * D, 0.2, [s, s, s], ((i + Math.round(v * 9)) % 3) / 6, ((i + Math.round(v * 9)) % 3) / 6 + 0.5);
        k.bar('inn', f.at(m, y + 1.6, -D * 0.4), f.at(m, y + 1.38, -D * 0.4), 0.03, 0.03, In(STEEL)); for (const e of [-1, 1]) k.bar('inn', f.at(m, y + 1.38, -D * 0.4), f.at(m + e * 0.09, y + 1.27, -D * 0.4), 0.02, 0.02, In(STEEL));
      }
      if (R() < 0.7) who(W * 0.4, -0.55, Math.PI); break;
    }
    case 'seats': {
      const nu = Math.max(1, Math.floor(W / 2)), nv = Math.max(1, Math.floor(D / 1.45));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const u = ((i + 0.5) * W) / nu, v = ((j + 0.5) * D) / nv, p = f.xz(u, -v); box(u - 0.36, u + 0.36, h - 0.04, h, v - 0.33, v + 0.33, rgb(172, 142, 104)), k.tube('inn', p[0], p[1], 0.03, y, y + h - 0.04, In(BLACK), 6), k.tube('inn', p[0], p[1], 0.24, y, y + 0.025, In(BLACK), 10);
        for (const e of [-1, 1]) { const a = u + e * 0.66, c = [rgb(74, 62, 54), rgb(96, 112, 96), rgb(150, 112, 74)][(i * 2 + j + (e > 0 ? 1 : 0)) % 3], L = In(shade(c, 0.7)); box(a - 0.2, a + 0.2, 0.43, 0.46, v - 0.2, v + 0.2, c); k.quad('inn', f.at(a + e * 0.18, y + 0.58, -v - 0.2), f.at(a + e * 0.18, y + 0.58, -v + 0.2), f.at(a + e * 0.24, y + 0.84, -v + 0.18), f.at(a + e * 0.24, y + 0.84, -v - 0.18), In(c)), k.quad('inn', f.at(a + e * 0.2, y + 0.58, -v + 0.2), f.at(a + e * 0.2, y + 0.58, -v - 0.2), f.at(a + e * 0.26, y + 0.84, -v - 0.18), f.at(a + e * 0.26, y + 0.84, -v + 0.18), In(c)); for (const g of [-0.17, 0.17]) k.bar('inn', f.at(a - e * 0.17, y, -v + g), f.at(a - e * 0.16, y + 0.43, -v + g), 0.03, 0.03, L), k.bar('inn', f.at(a + e * 0.2, y, -v + g), f.at(a + e * 0.2, y + 0.66, -v + g), 0.03, 0.03, L);
          const sit = R() < 0.14; if (sit) who(a, v, e * -1.57, true, 0.46); if (sit || R() < 0.22) { const s = f.at(u + e * 0.17, y + h, -v); k.box('inn', s[0], s[1], s[2], 0.14, 0.015, 0.19, yawOf(f), In(rgb(128, 52, 46))), card(k, [f.at(u + e * 0.17 - 0.1, y + h + 0.04, -v + 0.1), f.at(u + e * 0.17 + 0.1, y + h + 0.04, -v + 0.1), f.at(u + e * 0.17 + 0.1, y + h + 0.04, -v - 0.1), f.at(u + e * 0.17 - 0.1, y + h + 0.04, -v - 0.1)], 'dish', Math.floor(R() * 5), 0.1); } }
        if (R() < 0.6) { const s = f.xz(u + 0.02, -v + 0.25); k.tube('inn', s[0], s[1], 0.036, y + h, y + h + 0.11, In(R() < 0.5 ? rgb(190, 186, 176) : rgb(120, 84, 60)), 7); } box(u - 0.06, u + 0.02, h, h + 0.1, v + 0.24, v + 0.3, BLACK, 0, false);
      }
      break;
    }
    case 'books': {
      const both = D > 0.9, c = rgb(114, 98, 80), lit = rgb(206, 190, 158), low = h < 1.8;
      for (const [e, dd, s] of both ? [[f, D / 2, 0], [new Face(k, f.xz(W, -D), f.xz(0, -D)), D / 2, 50]] as [Face, number, number][] : [[f, D, 0]] as [Face, number, number][]) {
        const rows = Math.max(3, Math.floor((h - 0.16) / 0.36)), t = (h - 0.16) / rows, bays = Math.max(1, Math.round(W / 1.15)), w = W / bays; e.rect('inn', 0, W, y, y + h, -dd + 0.02, In(shade(c, 0.95), 0.12)), e.rect('inn', 0, W, y, y + 0.12, -0.02, In(shade(c, 0.6)));
        for (let i = 0; i < rows; i++) { const a = y + 0.14 + i * t, out = i === Math.floor(rows / 2) - 1 && !low ? 0.14 : 0; for (let b = 0; b < bays; b++) board(e, b * w + 0.03, (b + 1) * w - 0.03, a, t, 0.02, dd - 0.05, i === rows - 1 || (i === rows - 2 && (b + seed) % 3 === 0) ? 'cover' : 'spine', seed * 11 + s + i * 7 + b, 0.1, c, i > 0); e.rect('inn', 0.03, W - 0.03, a + t - 0.065, a + t - 0.035, -dd + 0.05, In(lit, 1.1)); if (out) for (let u = 0.1; u < W - 0.2; u += 0.21) if (R() < 0.8) lying(e, u, -0.24, a - 0.02, 2 + Math.floor(R() * 7), Math.floor(u * 3 + seed) % 8, 0.17); if (out) e.box('inn', 0, W, a - 0.06, a - 0.02, 0, 0.27, In(c)); }
        for (let b = 0; b <= bays; b++) e.box('inn', Math.max(0, b * w - 0.03), Math.min(W, b * w + 0.03), y, y + h, -dd, 0, In(c)); e.box('inn', 0, W, y + h - 0.02, y + h + (low ? 0.02 : 0.14), -dd, 0.01, In(shade(c, 0.9))); if (!low) flat(e, 'tag', (seed + s) % 5, W / 2 - 0.3, W / 2 + 0.3, y + h, y + h + 0.13, 0.016, 0.3);
        if (low) for (let u = 0.12; u < W - 0.2; u += 0.22) if (R() < 0.75) lying(e, u, 0.06, y + h + 0.02, 1 + Math.floor(R() * 8), Math.floor(u * 2.3 + seed) % 8, 0.17);
      }
      break;
    }
    case 'ring': {
      const c = f.xz(W / 2, -D / 2), r = W / 2, n = 28, glow = q.g ? CYAN : WARM, g1 = q.g ? 1.5 : 1, at = (a: number, e: number, v: number): V3 => [c[0] + Math.cos((a / n) * 6.2832) * e, y + v, c[1] + Math.sin((a / n) * 6.2832) * e];
      const turn = (r0: number, y0: number, r1: number, y1: number, co: RGB, g = 0) => { for (let i = 0; i < n; i++) k.quad('inn', at(i + 1, r0, y0), at(i, r0, y0), at(i, r1, y1), at(i + 1, r1, y1), In(co, g)); };
      turn(r - 0.12, 0.05, r, 0.5, WHITE), turn(r, 0.5, r, h - 0.1, WHITE), turn(r + 0.01, h - 0.16, r + 0.01, h - 0.08, glow, g1), turn(r - 0.1, 0.02, r - 0.1, 0.07, glow, g1), turn(r, h, r - 0.6, h, rgb(196, 198, 198)), turn(r - 0.6, h, r - 0.6, 0, rgb(120, 124, 128)), turn(r, h - 0.08, r, h, WHITE);
      turn(0.5, 0, 0.5, 2.9, q.g ? rgb(70, 100, 130) : rgb(140, 138, 132), 0.1); // the post within, the lit crown over it
      turn(1.1, 2.3, 1.1, 2.5, glow, g1), turn(1.1, 2.5, 1.3, 2.9, q.g ? rgb(90, 110, 130) : rgb(186, 184, 178)), turn(1.4, 2.62, 1.4, 2.72, glow, g1);
      for (let i = 0; i < 5; i++) { const p = at(i * 5.6 + 1, r - 0.35, h); k.box('inn', p[0], p[1], p[2], 0.17, 0.3, 0.02, (-i * 5.6 - 1) * 0.2244 + 1.57, In(BLACK)); }
      if (q.g) for (let i = 0; i < 12; i++) { const a = i * 2.33 + 0.5, p = at(a, r - 0.14, h), yaw = Math.atan2(Math.cos((a / n) * 6.2832), Math.sin((a / n) * 6.2832)), F = new Face(k, [p[0], p[2]], [p[0] + Math.cos(yaw), p[2] - Math.sin(yaw)]); i % 3 === 0 ? flat(F, 'sale', 0, -0.11, 0.11, p[1], p[1] + 0.26, 0, 0.5) : (flat(F, 'boxes', i % 2, -0.16, 0.16, p[1], p[1] + 0.22, 0, 0.12, undefined, (i % 5) * 0.2, (i % 5) * 0.2 + 0.196), k.quad('inn', F.at(-0.16, p[1] + 0.22, 0), F.at(0.16, p[1] + 0.22, 0), F.at(0.16, p[1] + 0.22, -0.1), F.at(-0.16, p[1] + 0.22, -0.1), In(rgb(140, 146, 152)))); }
      for (const a of q.g ? [4, 15] : [4, 13, 22]) { const p = at(a, r - 1, 0); someone(k, [p[0], p[2]], y, Math.atan2(Math.cos((a / n) * 6.2832), Math.sin((a / n) * 6.2832)), false, 5); } break;
    }
    case 'stage': furnish(q.k, f, W, D, h, y, 0, seed, who), robot(k, f.at(W * 0.62, y + 0.28, -D * 0.52), yawOf(f) - 0.15, 2.45, [rgb(196, 197, 196), rgb(54, 82, 142)]); break;
    default: furnish(q.k, f, W, D, h, y, q.g ?? 0, seed, (u, v, turn, sits, up) => who(u, v, turn, sits, up)); break;
    case 'plant': { const p = f.xz(W / 2, -D / 2); k.tube('inn', p[0], p[1], W * 0.42, y, y + 0.55, In(rgb(150, 146, 138)), 12); bush(k, p[0], y + 0.5, p[1], 0.75, seed), bush(k, p[0], y + 1.1, p[1], 0.6, seed + 1); break; }
    case 'desk': {
      if (q.g && W < 1.5) { box(0.1, W - 0.1, 0, h + 0.25, 0.3, D - 0.3, rgb(150, 44, 42), 0.15), flat(f, 'tap', 0, 0.18, W - 0.18, y + 0.8, y + h + 0.15, -0.29, 1), flat(f, 'post', seed % 6, 0.3, W - 0.3, y + 0.1, y + 0.72, -0.29, 0.3), box(W - 0.3, W - 0.14, h * 0.5, h * 0.62, 0.24, 0.3, BLACK); break; }
      box(0, W, h - 0.05, h, 0, D, q.g ? WHITE : WOOD); for (const u of [0.06, W - 0.06]) box(u - 0.04, u + 0.04, 0, h - 0.05, 0.1, D - 0.1, q.g ? WHITE : BLACK);
      if (q.g) for (let u = 0.3; u < W - 0.5; u += 1.1) f.box('inn', u, u + 0.7, y + h + 0.05, y + h + 0.48, -D + 0.1, -D + 0.14, In(BLACK), true), f.rect('inn', u + 0.03, u + 0.67, y + h + 0.08, y + h + 0.45, -D + 0.145, In([rgb(84, 140, 200), rgb(200, 110, 80), rgb(110, 170, 130)][Math.floor(R() * 3)], 1.3)), box(u + 0.2, u + 0.45, h, h + 0.04, 0.15, 0.3, BLACK);
      else box(W / 2 - 0.22, W / 2 + 0.22, 0.42, 0.47, -0.5, -0.1, rgb(70, 82, 84)), box(W / 2 - 0.22, W / 2 + 0.22, 0.5, 0.95, -0.55, -0.5, rgb(70, 82, 84)), box(W / 2 - 0.03, W / 2 + 0.03, 0, 0.42, -0.34, -0.28, BLACK), box(0.2, 0.24, h, h + 0.4, D * 0.6, D * 0.6 + 0.04, BLACK), box(0.12, 0.36, h + 0.34, h + 0.42, D * 0.4, D * 0.7, WARM, 1.5);
      break;
    }
    case 'screen': for (let i = 0, n = Math.max(1, Math.round(W / 2.6)), w = W / n; i < n; i++) { const c = [[150, 44, 42], [36, 84, 160], [120, 60, 130], [40, 120, 110]][(i + seed) % 4]; f.box('inn', i * w + 0.1, (i + 1) * w - 0.1, y + 0.7, y + h, -D, -D + 0.1, In(BLACK)), f.rect('inn', i * w + 0.16, (i + 1) * w - 0.16, y + 0.76, y + h - 0.06, -D + 0.11, In(rgb(c[0], c[1], c[2]), 1)), f.plate('inn', [[i * w + 0.16, y + 0.76], [i * w + w * 0.55, y + 0.76], [i * w + w * 0.8, y + h - 0.06], [i * w + w * 0.4, y + h - 0.06]], -D + 0.12, -D + 0.12, In(rgb(c[0] * 1.3, c[1] * 1.3, c[2] * 1.2), 1.1)); } break;
    case 'bench': { const c = rgb(150, 122, 92), a = W > D; box(0, W, h - 0.1, h, 0, D, c); for (const e of [0.12, 0.88]) a ? box(W * e - 0.06, W * e + 0.06, 0, h - 0.1, 0.08, D - 0.08, STEEL) : box(0.08, W - 0.08, 0, h - 0.1, D * e - 0.06, D * e + 0.06, STEEL); if (R() < 0.55) who(a ? W * 0.3 : W / 2, a ? D / 2 : D * 0.3, 0, true, h); break; }
    case 'board': { box(0, W, 0, h, 0.05, D, BLACK); for (const e of [f, new Face(k, f.xz(W, -D), f.xz(0, -D))]) e.pic('yongsan_i_guide', W * 0.06, W * 0.94, y + 0.35, y + h - 0.12, 0.01, 1, 6); break; }
    case 'house': {
      // a cottage of yellow walls between brown timbers, a striped awning over its window, a steep roof
      const Y = rgb(186, 148, 76), B = rgb(74, 50, 36), ev = 2.5, ridge = h - 0.1; f.wall('inn', 0, W, y, y + ev, [{ u0: 0.8, u1: 2.6, y0: y + 0.9, y1: y + 1.9 }, { u0: 3.4, u1: 4.4, y0: y, y1: y + 2.1 }], In(Y), 0), f.rect('inn', 3.4, 4.4, y, y + 2.1, -0.12, In(rgb(70, 76, 66))), f.rect('inn', 0.8, 2.6, y + 0.9, y + 1.9, -0.3, In(WARM, 0.7));
      for (const e of [new Face(k, f.xz(W, 0), f.xz(W, -D)), new Face(k, f.xz(0, -D), f.xz(0, 0)), new Face(k, f.xz(W, -D), f.xz(0, -D))]) e.rect('inn', 0, e.len, y, y + ev, 0, In(shade(Y, 0.9))), e.box('inn', 0, e.len, y + ev - 0.16, y + ev, 0, 0.05, In(B)), e.box('inn', 0, e.len, y, y + 0.16, 0, 0.05, In(B));
      f.plate('inn', [[0, y + ev], [W, y + ev], [W / 2, y + ridge]], -0.02, 0, In(Y)); for (const u of [0.06, 2.9, W - 0.06]) f.box('inn', u - 0.08, u + 0.08, y, y + ev, 0, 0.05, In(B)); f.box('inn', 0, W, y + ev - 0.14, y + ev, 0, 0.06, In(B)), f.wire('inn', [[0, y + ev, 0.04], [W / 2, y + ridge, 0.04], [W, y + ev, 0.04]], 0.16, In(B)), f.wire('inn', [[W / 2, y + ev, 0.03], [W / 2, y + ridge, 0.03]], 0.12, In(B));
      for (const e of [-1, 1]) { const a = W / 2 + (e * (W / 2 + 0.35)), yb = y + ev - 0.2; k.quad('inn', f.at(a, yb, 0.35), f.at(W / 2, y + ridge + 0.05, 0.35), f.at(W / 2, y + ridge + 0.05, -D - 0.2), f.at(a, yb, -D - 0.2), In(rgb(112, 66, 52))); for (let i = 1; i < 5; i++) { const t = i / 5; k.bar('inn', f.at(a + (W / 2 - a) * t, yb + (ridge + 0.05 - ev + 0.2) * t + 0.03, 0.35), f.at(a + (W / 2 - a) * t, yb + (ridge + 0.05 - ev + 0.2) * t + 0.03, -D - 0.2), 0.06, 0.05, In(rgb(88, 50, 40))); } }
      for (let i = 0; i < 6; i++) k.quad('inn', f.at(0.6 + i * 0.37, y + 1.85, 0.7), f.at(0.97 + i * 0.37, y + 1.85, 0.7), f.at(0.97 + i * 0.37, y + 2.25, 0.03), f.at(0.6 + i * 0.37, y + 2.25, 0.03), In(i % 2 ? rgb(206, 198, 184) : rgb(140, 48, 46)));
      f.box('inn', 0.7, 2.7, y + 0.7, y + 0.9, 0, 0.3, In(B)); for (let i = 0; i < 4; i++) { const p = f.xz(0.95 + i * 0.5, 0.15); bush(k, p[0], y + 0.85, p[1], 0.24, seed + i); } f.letters('yongsan_i_house', W / 2, y + ev + 0.35, 0.3, { col: rgb(206, 190, 150), d: 0.02, t: 0.02, day: 0.5, night: 0.7, m: 'inn', ms: 'inn' }); break;
    }
  }
}
/** A model on its stand: a robot of boxes, arms out, a blade in its hand. */
export function robot(k: Kit, p: V3, yaw: number, h: number, [a, b]: [RGB, RGB]) {
  const c = Math.cos(yaw), s = Math.sin(yaw), q = (x: number, y: number, z: number): V3 => [p[0] + (x * c + z * s) * h, p[1] + y * h, p[2] + (z * c - x * s) * h], bar = (m: V3, n: V3, w: number, t: number, l: RGB) => k.bar('inn', m, n, w * h, t * h, In(l, 0.1));
  bar(q(0, 0, 0), q(0, 0.04, 0), 0.5, 0.4, rgb(40, 42, 46));
  for (const e of [-1, 1]) bar(q(e * 0.17, 0.04, 0.03), q(e * 0.09, 0.45, 0), 0.13, 0.15, a), bar(q(e * 0.17, 0.04, 0.06), q(e * 0.17, 0.11, 0.06), 0.15, 0.24, b), bar(q(e * 0.2, 0.74, 0), q(e * 0.36, 0.5, 0.1), 0.1, 0.1, a), bar(q(e * 0.16, 0.76, 0), q(e * 0.3, 0.76, 0), 0.16, 0.16, b), bar(q(e * 0.08, 0.7, -0.12), q(e * 0.4, 1.02, -0.3), 0.14, 0.03, b);
  bar(q(0, 0.42, 0), q(0, 0.54, 0), 0.2, 0.15, b), bar(q(0, 0.54, 0), q(0, 0.8, 0), 0.3, 0.2, a), bar(q(0, 0.8, 0.01), q(0, 0.94, 0.01), 0.13, 0.13, a), bar(q(0, 0.9, 0.08), q(0.1, 1.02, 0.06), 0.03, 0.02, rgb(200, 164, 80)), bar(q(0, 0.9, 0.08), q(-0.1, 1.02, 0.06), 0.03, 0.02, rgb(200, 164, 80)), bar(q(0.36, 0.48, 0.1), q(0.52, 1.0, 0.34), 0.035, 0.035, rgb(206, 140, 150));
}
