// The offices behind 황궁우, seen in every picture of it (을지로 12 둘레, 1964, 14 storeys): cream tiles and small paired windows towards the square,
// towards the shrine a wall of orange-brown with an open stair of white landings zigzagging up it. Pictures of the shrine from its gate (2019 to
// 2024), street photographs of 2018 (docs/districts/sogong.md).
import { rgb, rng, shade, type Hole, type Kit, type RGB, type V2 } from '../../kit';
import { condenserOf, front, backs, glass, pipe, roofPlant, roofTop } from './street';
import { L } from './timber';

const CREAM = L(rgb(170, 158, 134), 0.6, 0.3), BROWN = L(rgb(126, 86, 66), 0.45, 0.225), PALE = L(rgb(180, 176, 164), 1.4, 1.72), WIN: RGB = rgb(40, 66, 69);

export function behind(k: Kit) {
  const R: V2[] = [[4746.1, -874.4], [4736.25, -880.2], [4736.9, -882.3], [4731.2, -884.65], [4730.65, -883.4], [4723.2, -887], [4736.05, -914.4], [4759, -892.4], [4751.55, -880.65], [4750, -881.2]], TOP = 55.2, Y = 4.4, FH = 3.58, N = 14, r = rng(1964);
  for (const [i, f] of k.faces(R).entries()) {
    const w = f.len, west = f.n[0] < -0.75, shrine = f.n[0] > 0.5 && w > 5, wall = west ? CREAM : shrine ? BROWN : PALE;
    if (w < 3) { f.rect('stone', 0, w, -2, TOP, 0, wall); continue; }
    const n = Math.max(1, Math.round(w / 3.05)), s = w / n;
    for (let j = 0; j < N; j++) {
      const y = Y + j * FH, H: Hole[] = Array.from({ length: n }, (_, b) => ({ u0: b * s + s * 0.2, u1: (b + 1) * s - s * 0.2, y0: y + 1.05, y1: y + 2.75 })).filter((h) => !shrine || h.u1 < w * 0.3 || h.u0 > w * 0.66);
      f.wall('stone', 0, w, y, y + FH, H, wall);
      for (const h of H) { glass(f, h.u0, h.u1, h.y0, h.y1, -0.16, { nu: 2, nv: 1, col: shade(WIN, 0.85 + 0.35 * r()), line: 0.045, use: 0 }); if (y < 30) k.detail(() => f.reveal('stone', h, 0.16, wall)); k.detail(() => f.box('stone', h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.1, h.y0, -0.1, 0.07, L(shade(wall.col, 1.16)))); }
      if (west) { if (j < 2) for (const h of H) f.rect('stone', h.u0, h.u1, y + 0.2, y + 0.92, 0.015, L(rgb(150, 116, 74), 0.6, 0)); k.detail(() => f.box('stone', 0, w, y - 0.06, y + 0.06, 0, 0.06, L(shade(wall.col, 1.12)))); }
      if (shrine) k.detail(() => f.box('stone', 0, w, y - 0.035, y + 0.035, 0, 0.02, L(shade(wall.col, 0.7))));
    }
    f.rect('stone', 0, w, Y + N * FH, TOP, 0.03, wall), f.rect('stone', 0, w, -3, 0.02, 0.03, L(rgb(122, 116, 106), 0.8, 0.5)), f.box('stone', 0, w, Y - 0.5, Y, -0.2, 0.14, L(shade(wall.col, 0.9)));
    if (west) front(k, f, 0, w, 0.02, Y - 0.5, 7, 0.75, L(rgb(182, 178, 168), 0.9, 0.9), ['market', 'cafe', 'bank', 'bakery'], 77, { d: -0.4, door: [0, 2, 4, 6], bare: [3, 5] }); else if (w > 6) backs(f, 0, w, 0.02, Y - 0.5, Math.max(2, Math.round(w / 4)), 0.6, PALE); else f.rect('stone', 0, w, 0, Y - 0.5, 0, PALE);
    if (west) for (const [id, u] of [['sogong_kong', w * 0.22], ['sogong_bapsang', w * 0.5], ['sogong_clinic', w * 0.8]] as const) f.letters(id, u, Y - 0.38, 0.27, { col: rgb(206, 96, 62), d: 0.15, t: 0.05, day: 0.15, night: 1.4 });
    if (shrine && w > 11) stair(f, w * 0.34, w * 0.62, Y, FH, N);
    if (!west) { pipe(k, f, 0.5, 0, TOP - 1); for (let j = 0; j < 6; j++) condenserOf(f, w * 0.18 + (j % 3) * 1.4, Y + j * FH + 0.2, 0.05); }
  }
  k.roof('conc', R, TOP, 1, 0.3, CREAM), roofTop(k, R, TOP, TOP - 1, 12, { rail: true }), roofPlant(k, 4742, -894, TOP - 1, 9, 6, 3.6, 0.76, 12);
}

/** The open stair: a landing at every floor and one between, white parapets, flights from one to the next. */
function stair(f: ReturnType<Kit['faces']>[number], u0: number, u1: number, Y: number, FH: number, N: number) {
  const k = f.k, W = L(rgb(190, 188, 180)), S = L(rgb(146, 144, 138)), m = (u0 + u1) / 2, out = 1.5;
  for (let j = 0; j < N; j++) for (const h of [0, 1]) {
    const y = Y + (j + h / 2) * FH, a = h ? m + 0.5 : u0, b = h ? u1 : m - 0.5;
    f.box('conc', a, b, y - 0.16, y, 0, out, S), f.box('conc', a, b, y - 0.2, y + 0.95, out - 0.1, out, W);
    for (const e of h ? [b - 0.1] : [a]) f.box('conc', e, e + 0.1, y, y + 0.95, 0, out, W);
    // the flight on to the next landing, its parapet
    const y1 = y + FH / 2, d0 = h ? out / 2 : 0.05, d1 = h ? out : out / 2, p = h ? a + 0.4 : b - 0.4, q = h ? m - 0.9 : m + 0.9;
    k.quad('conc', f.at(Math.min(p, q), p < q ? y - 0.1 : y1 - 0.1, d1), f.at(Math.max(p, q), p < q ? y1 - 0.1 : y - 0.1, d1), f.at(Math.max(p, q), p < q ? y1 + 0.85 : y + 0.85, d1), f.at(Math.min(p, q), p < q ? y + 0.85 : y1 + 0.85, d1), W);
    k.detail(() => { for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7, u = p + (q - p) * t; f.box('conc', u - 0.16, u + 0.16, y + (FH / 2) * t - 0.1, y + (FH / 2) * t + 0.06, d0, d1 - 0.05, S, true); } });
  }
}
