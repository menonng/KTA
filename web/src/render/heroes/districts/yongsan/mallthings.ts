// What stands in the mall over 용산역: rails of clothes, shelves, tables of goods, counters with clerks, beds, machines full of dolls, each
// on the rectangle the walker is kept out of (mallplan.ts). Few shapes, used over and over.
import { ball, guest, I, shelves } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { P } from './land';
import type { R4, Thing, Way } from './mallplan';

export const COATS: RGB[] = [rgb(40, 44, 54), rgb(112, 98, 82), rgb(74, 82, 74), rgb(168, 160, 148), rgb(86, 58, 56), rgb(64, 78, 110)], HAIR = rgb(26, 22, 20), DOLL = rgb(214, 208, 200);
const WEAR: RGB[] = [rgb(34, 36, 42), rgb(206, 202, 194), rgb(150, 132, 108), rgb(72, 84, 104), rgb(118, 122, 110), rgb(150, 66, 58), rgb(190, 172, 148), rgb(92, 104, 88)];
const WHITE = rgb(194, 193, 188), BLACK = rgb(30, 31, 34), WOOD = rgb(146, 122, 96), STEEL = rgb(150, 153, 155), WARM = rgb(255, 232, 196), CYAN = rgb(70, 196, 210);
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
  /** One piece on a hanger: its broad side and its two edges. */
  const garment = (u: number, y0: number, y1: number, v: number, c: RGB) => { const l = In(c), a = y + y0, b = y + y1, m = u + 0.045; k.quad('inn', f.at(m, a, -v - 0.22), f.at(m, a, -v + 0.22), f.at(m, b, -v + 0.16), f.at(m, b, -v - 0.16), l); for (const e of [-0.21, 0.21]) k.quad('inn', f.at(u, a, -v + e), f.at(u + 0.095, a, -v + e), f.at(u + 0.095, b, -v + e * 0.8), f.at(u, b, -v + e * 0.8), l); };
  switch (q.k) {
    case 'rail': {
      const two = D > 1;
      for (const v of two ? [D * 0.25, D * 0.75] : [D * 0.5]) {
        box(0, W, h - 0.05, h - 0.02, v - 0.015, v + 0.015, BLACK);
        for (const u of [0, W / 2, W]) box(u - 0.015, u + 0.015, 0, h - 0.02, v - 0.015, v + 0.015, BLACK, 0, false);
        let c = WEAR[Math.floor(R() * 8)];
        for (let u = 0.1; u < W - 0.12; u += 0.115) { if (R() < 0.2) { c = WEAR[Math.floor(R() * 8)]; if (R() < 0.35) { u += 0.25; continue; } } const l = 0.6 + R() * 0.35; garment(u, h - 0.1 - l, h - 0.1, v, shade(c, 0.85 + R() * 0.25)); }
      }
      if (h > 1.55) { box(0, W, h + 0.25, h + 0.29, 0.1, D, WOOD); for (let u = 0.3; u < W - 0.5; u += 0.75) if (R() < 0.7) box(u, u + 0.4, h + 0.29, h + 0.42 + R() * 0.14, 0.2, D - 0.15, WEAR[Math.floor(R() * 8)]); }
      break;
    }
    case 'shelf': shelves(k, f, 0, W, y + 0.12, y + h, -D + 0.02, h > 2.3 ? 7 : 5, q.g === 2 || q.g === 1 ? 'g_game' : 'g_beauty', seed, q.g === 1 ? rgb(96, 84, 72) : rgb(214, 212, 206), q.g === 1 ? 0.25 : 0.5, 6); box(0, W, 0, 0.12, 0, D, BLACK); break;
    case 'gond': {
      const b = new Face(k, f.xz(W, -D), f.xz(0, -D)); box(0, W, 0, 0.14, 0, D, BLACK), box(0, W, h - 0.03, h, 0, D, WHITE);
      for (const e of [f, b]) shelves(k, e, 0, W, y + 0.14, y + h - 0.02, -D / 2 + 0.01, 3, 'g_game', seed + (e === f ? 0 : 3), rgb(210, 208, 202), 0.3, 6);
      for (let u = 0.35; u < W - 0.3; u += 0.62) if (R() < 0.7) box(u, u + 0.3, h, h + 0.2 + R() * 0.2, D * 0.25, D * 0.7, [rgb(178, 62, 56), rgb(58, 96, 150), rgb(206, 172, 84), rgb(92, 140, 104)][Math.floor(R() * 4)], 0.08);
      break;
    }
    case 'table': {
      const w = q.g === 2 || q.g === undefined ? WOOD : WHITE; box(0, W, h - 0.06, h, 0, D, w);
      for (const u of [0.08, W - 0.08]) for (const v of [0.08, D - 0.08]) box(u - 0.03, u + 0.03, 0, h - 0.06, v - 0.03, v + 0.03, BLACK, 0, false);
      if (h < 0.5) { box(W * 0.4, W * 0.62, h, h + 0.05, D * 0.3, D * 0.7, WEAR[3]); break; }
      if (h > 0.6 && q.g !== 2) box(0.15, W - 0.15, 0.2, 0.25, 0.15, D - 0.15, w);
      const nu = Math.floor((W - 0.2) / 0.5), nv = Math.max(1, Math.floor((D - 0.1) / 0.45));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        if (R() < 0.12) continue;
        const u = 0.12 + i * 0.5, v = 0.08 + j * 0.45, c = WEAR[Math.floor(R() * 8)];
        if (q.g === 2) { const p = f.at(u + 0.2, y + h + 0.11, -v - 0.18); ball(k, 'inn', p, 0.15 + R() * 0.05, In(shade([rgb(196, 148, 96), rgb(214, 176, 120), rgb(170, 112, 66)][Math.floor(R() * 3)], 1)), 6, 0.75); }
        else if (q.g === 3) for (let n = 0, a = 0; n < 2; n++) { const t = 0.04 + R() * 0.05; box(u + n * 0.02, u + 0.19 + n * 0.02, h + a, h + a + t, v, v + 0.27, [rgb(150, 60, 50), rgb(60, 84, 120), rgb(206, 200, 184), rgb(70, 100, 80), rgb(196, 156, 76)][Math.floor(R() * 5)]), a += t; }
        else if (q.g === 4) for (const e of [0, 0.13]) box(u + e, u + e + 0.1, h, h + 0.1, v, v + 0.28, shade(c, 0.9));
        else box(u, u + 0.34, h, h + 0.08 + R() * 0.14, v, v + 0.3, c);
      }
      break;
    }
    case 'case': {
      const dark = h < 1.25, lo = q.g ? 0.35 : h - 0.3; box(0, W, 0, lo, 0, D, dark ? rgb(44, 45, 49) : WHITE), box(0, W, lo - 0.04, lo, -0.01, D + 0.01, rgb(176, 148, 92), 0.1), box(0.04, W - 0.04, lo, lo + 0.02, 0.04, D - 0.04, WHITE, 0.9, false);
      for (const e of k.faces([f.xz(0, 0), f.xz(W, 0), f.xz(W, -D), f.xz(0, -D)])) e.pane(0, e.len, y + lo, y + h, 0, 0.06, 1);
      box(0, W, h, h + 0.025, 0, D, q.g ? rgb(120, 170, 176) : rgb(150, 152, 150));
      if (q.g) for (let u = 0.45; u < W - 0.3; u += 0.8) robot(k, f.at(u, y + lo + 0.02, -D / 2), yawOf(f) + (R() - 0.5), 0.72 + R() * 0.12, [[rgb(190, 192, 194), rgb(48, 78, 140)], [rgb(150, 44, 42), rgb(60, 60, 64)], [rgb(60, 74, 104), rgb(190, 156, 70)]][Math.floor(R() * 3)] as [RGB, RGB]);
      else for (let u = 0.15; u < W - 0.1; u += 0.21) box(u, u + 0.07, lo + 0.02, lo + 0.1 + R() * 0.13, D * 0.3, D * 0.3 + 0.07, [rgb(206, 176, 160), rgb(160, 60, 70), rgb(200, 196, 190), rgb(90, 110, 130)][Math.floor(R() * 4)], 0.15, false);
      if (!q.g && R() < 0.35) who(W * (0.3 + R() * 0.4), D + 0.45, 0);
      break;
    }
    case 'counter': {
      box(0, W, 0, h - 0.06, 0.06, D, shade(WOOD, 0.75)), box(0, W, h - 0.06, h, 0, D, WHITE), box(0.1, W - 0.1, 0.1, 0.14, 0.02, 0.06, WARM, 1.2);
      for (let u = 0.7; u < W - 0.5; u += 2.4) box(u, u + 0.34, h + 0.08, h + 0.34, D * 0.4, D * 0.4 + 0.03, BLACK), box(u + 0.14, u + 0.2, h, h + 0.1, D * 0.4, D * 0.4 + 0.05, BLACK);
      box(W * 0.45, W * 0.45 + Math.min(1.6, W * 0.35), h, h + 0.34, 0.1, D - 0.1, rgb(190, 170, 130), 0.5); for (let u = W * 0.46; u < W * 0.45 + Math.min(1.5, W * 0.33); u += 0.2) box(u, u + 0.13, h + 0.36, h + 0.44, 0.15, 0.4, rgb(176, 124, 70), 0.1);
      who(W * 0.25, D + 0.45, 0), W > 6 && who(W * 0.72, D + 0.45, 0);
      break;
    }
    case 'pod': box(0, W, 0, h, 0, D, WHITE), box(0.02, W - 0.02, 0.02, 0.05, -0.02, 0, WARM, 1.4); who(W * 0.3, D / 2, 0, false, h, true), who(W * 0.7, D / 2, 0.5, false, h, true); break;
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
      const n = Math.max(1, Math.round(W / 0.95)), w = W / n, C = [rgb(196, 92, 120), rgb(70, 120, 180), rgb(206, 164, 80), rgb(104, 160, 120)];
      for (let i = 0; i < n; i++) {
        const a = i * w + 0.03, b = (i + 1) * w - 0.03, c = C[(i + seed) % 4]; box(a, b, 0, 0.75, 0, D, c, 0.12), box(a, b, 0.75, 0.9, -0.12, 0.3, shade(c, 0.7)), box(a, b, 1.62, h, 0, D, c, 0.5), box(a + 0.05, b - 0.05, 1.58, 1.62, 0.05, D - 0.05, rgb(255, 246, 230), 2), box(a, b, 0.9, 1.62, D - 0.04, D, WHITE, 0.5);
        for (const u of [a, b - 0.05]) for (const v of [0, D - 0.05]) box(u, u + 0.05, 0.75, 1.62, v, v + 0.05, STEEL, 0, false);
        f.pane(a, b, y + 0.9, y + 1.62, -0.01, 0.05, 1); for (let j = 0; j < 7; j++) ball(k, 'inn', f.at(a + 0.16 + (j % 3) * 0.25, y + 0.88 + Math.floor(j / 4) * 0.16, -0.3 - (j % 4) * 0.17), 0.125, In([rgb(214, 190, 160), rgb(190, 120, 130), rgb(130, 160, 190), rgb(204, 176, 90)][(j + i) % 4], 0.2), 6);
        k.bar('inn', f.at((a + b) / 2, y + 1.6, -D / 2), f.at((a + b) / 2, y + 1.28, -D / 2), 0.03, 0.03, In(STEEL));
      }
      if (R() < 0.7) who(W * 0.4, -0.55, Math.PI); break;
    }
    case 'seats': {
      const nu = Math.max(1, Math.floor(W / 2)), nv = Math.max(1, Math.floor(D / 1.45));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const u = ((i + 0.5) * W) / nu, v = ((j + 0.5) * D) / nv; box(u - 0.36, u + 0.36, h - 0.04, h, v - 0.33, v + 0.33, rgb(188, 156, 116)), box(u - 0.03, u + 0.03, 0, h - 0.04, v - 0.03, v + 0.03, BLACK), box(u - 0.22, u + 0.22, 0, 0.03, v - 0.22, v + 0.22, BLACK);
        for (const e of [-1, 1]) { const a = u + e * 0.68, c = (i + j) % 3 ? rgb(52, 48, 46) : rgb(96, 112, 96); box(a - 0.2, a + 0.2, 0.42, 0.46, v - 0.2, v + 0.2, c), box(a + e * 0.17, a + e * 0.17 + e * 0.03, 0.46, 0.86, v - 0.2, v + 0.2, c); for (const g of [-0.16, 0.16]) for (const m of [-0.16, 0.16]) box(a + g - 0.012, a + g + 0.012, 0, 0.42, v + m - 0.012, v + m + 0.012, BLACK, 0, false); if (R() < 0.16) who(a, v, e * -1.57, true, 0.46); }
        if (R() < 0.6) box(u - 0.05, u + 0.03, h, h + 0.13, v - 0.04, v + 0.04, WHITE);
      }
      break;
    }
    case 'books': {
      const both = D > 0.9, c = shade(WOOD, 0.62);
      for (const [e, dd] of both ? [[f, D / 2], [new Face(k, f.xz(W, -D), f.xz(0, -D)), D / 2]] as [Face, number][] : [[f, D]] as [Face, number][]) {
        const rows = Math.floor((h - 0.1) / 0.37); e.rect('inn', 0, W, y, y + h, -dd + 0.03, In(shade(c, 0.7))); for (let i = 0; i <= rows; i++) e.box('inn', 0, W, y + 0.08 + i * 0.37, y + 0.11 + i * 0.37, -dd, 0, In(c)); for (let u = 0; u <= W + 0.01; u += W / Math.max(1, Math.round(W / 1.1))) e.box('inn', u - 0.02, u + 0.02, y, y + h, -dd, 0, In(c));
        for (let i = 0; i < rows; i++) for (let u = 0.06; u < W - 0.1; ) { const w = 0.06 + R() * 0.12; if (R() < 0.92) e.rect('inn', u, u + w - 0.006, y + 0.11 + i * 0.37, y + 0.33 + i * 0.37 + R() * 0.07, -0.06, In([rgb(160, 58, 50), rgb(60, 84, 120), rgb(206, 200, 184), rgb(70, 100, 80), rgb(44, 44, 50), rgb(196, 156, 76), rgb(150, 140, 130)][Math.floor(R() * 7)], 0.05)); u += w; }
      }
      box(0, W, h, h + 0.04, 0, D, c); break;
    }
    case 'ring': {
      const c = f.xz(W / 2, -D / 2), r = W / 2, n = 28, glow = q.g ? CYAN : WARM, g1 = q.g ? 1.5 : 1, at = (a: number, e: number, v: number): V3 => [c[0] + Math.cos((a / n) * 6.2832) * e, y + v, c[1] + Math.sin((a / n) * 6.2832) * e];
      const turn = (r0: number, y0: number, r1: number, y1: number, co: RGB, g = 0) => { for (let i = 0; i < n; i++) k.quad('inn', at(i + 1, r0, y0), at(i, r0, y0), at(i, r1, y1), at(i + 1, r1, y1), In(co, g)); };
      turn(r - 0.12, 0.05, r, 0.5, WHITE), turn(r, 0.5, r, h - 0.1, WHITE), turn(r + 0.01, h - 0.16, r + 0.01, h - 0.08, glow, g1), turn(r - 0.1, 0.02, r - 0.1, 0.07, glow, g1), turn(r, h, r - 0.6, h, rgb(196, 198, 198)), turn(r - 0.6, h, r - 0.6, 0, rgb(120, 124, 128)), turn(r, h - 0.08, r, h, WHITE);
      turn(0.5, 0, 0.5, 2.9, q.g ? rgb(70, 100, 130) : rgb(140, 138, 132), 0.1); // the post within, the lit crown over it
      turn(1.1, 2.3, 1.1, 2.5, glow, g1), turn(1.1, 2.5, 1.3, 2.9, q.g ? rgb(90, 110, 130) : rgb(186, 184, 178)), turn(1.4, 2.62, 1.4, 2.72, glow, g1);
      for (let i = 0; i < 5; i++) { const p = at(i * 5.6 + 1, r - 0.35, h); k.box('inn', p[0], p[1], p[2], 0.17, 0.3, 0.02, (-i * 5.6 - 1) * 0.2244 + 1.57, In(BLACK)); }
      for (const a of [4, 13, 22]) { const p = at(a, r - 1, 0); someone(k, [p[0], p[2]], y, Math.atan2(Math.cos((a / n) * 6.2832), Math.sin((a / n) * 6.2832)), false, 5); } break;
    }
    case 'plant': { const p = f.xz(W / 2, -D / 2); k.tube('inn', p[0], p[1], W * 0.42, y, y + 0.55, In(rgb(150, 146, 138)), 12); k.shrub(p[0], y + 0.5, p[1], 0.75, seed), k.shrub(p[0], y + 1.1, p[1], 0.6, seed + 1); break; }
    case 'desk': {
      if (q.g && W < 1.5) { box(0.1, W - 0.1, 0, h + 0.25, 0.3, D - 0.3, rgb(150, 44, 42), 0.15), f.rect('inn', 0.18, W - 0.18, y + 0.75, y + h + 0.15, -0.29, In(rgb(150, 190, 214), 1.3)); break; }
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
      f.box('inn', 0.7, 2.7, y + 0.7, y + 0.9, 0, 0.3, In(B)); for (let i = 0; i < 4; i++) { const p = f.xz(0.95 + i * 0.5, 0.15); k.shrub(p[0], y + 0.85, p[1], 0.24, seed + i); } f.letters('yongsan_i_house', W / 2, y + ev + 0.35, 0.3, { col: rgb(206, 190, 150), d: 0.02, t: 0.02, day: 0.5, night: 0.7, m: 'inn', ms: 'inn' }); break;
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
