// The hotel at the corner of 서울광장 and 을지로 (1971, 28 storeys; its lower front made new since): a round front of rust-red clay blocks with eight-sided
// holes in a white frame, a dark foot of offices and banks under it, the white tower behind: ribs and dark boards to the square, to 을지로's east a
// blank side with strips of windows and its name from top to bottom. Photographs of 2018 and 2025 and a press picture at dusk (docs/districts/sogong.md).
import { Face, inset, rgb, rng, shade, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { groundFrom } from './ground';
import { RESIDENT_ON } from './pavements';
import { backs, camera, door, glass, roofPlant, roofTop } from './street';
import { L } from './timber';

const CLAY = rgb(106, 58, 42), W = L(rgb(192, 189, 181), 0, 3), DK = L(rgb(46, 46, 48), 1.3, 0.9), FR = L(rgb(196, 194, 188), 2.2, 0);

export function resident(k: Kit) {
  const T = groundFrom(RESIDENT_ON), r = rng(1971), P: V2[] = [[4759.1, -892.8], [4736.2, -914.8], [4735.8, -917.9], [4737.9, -922.1], [4741.1, -928], [4743.9, -932.5], [4747, -937], [4750.3, -941], [4753.9, -943.6], [4759.2, -946.5], [4764.2, -947.5], [4771, -947.9], [4778.6, -948.1], [4778.6, -903.6]];
  const y0 = 10.4, y1 = 27.4, H = 29;
  for (const [i, f] of k.faces(P).entries()) {
    const w = f.len, lo = Math.min(T(...f.a), T(...f.b)) - 0.8, mid: V2 = [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2], round = mid[1] < -915 && mid[0] < 4778;
    f.rect('stone', 0, w, lo, 0.05, 0.03, DK);
    if (!round) { // towards the lanes: plain walls, a dark mesh over the one to the south-west
      f.rect('stone', 0, w, 4.4, H, 0, L(rgb(150, 146, 138), 2, 1.1)), backs(f, 0, w, 0.05, 4.4, Math.max(2, Math.round(w / 5)), 1, L(rgb(130, 126, 120), 1.2, 0.8));
      if (w > 20) for (let j = 0; j < 6; j++) glass(f, 2, w - 2, 7 + j * 3.6, 8.7 + j * 3.6, 0.02, { nu: Math.round(w / 1.6), nv: 1, col: rgb(66, 74, 80), line: 0.05, use: 0 });
      continue;
    }
    // the clay: blocks with eight-sided holes, lit rooms behind them
    for (let j = 0; j < 4; j++) { const y = y0 + 0.3 + j * 4.15; glass(f, 0, w, y + 1.2, y + 3.4, -0.75, { nu: Math.max(1, Math.round(w / 1.4)), nv: 1, col: shade(rgb(64, 66, 66), 0.9 + 0.5 * r()), line: 0.05, use: 0 }), f.rect('stone', 0, w, y - 0.3, y + 1.2, -0.76, L(rgb(70, 50, 44))), f.rect('stone', 0, w, y + 3.4, y + 4, -0.76, L(rgb(70, 50, 44))); }
    f.rect('brick', 0, w, y0, y1, 0.06, { col: CLAY, aux: [0.9, 0.9, 1] });
    k.detail(() => {
      const n = Math.max(1, Math.round(w / 1.22)), s = w / n, m = 14, h = (y1 - y0) / m, c = L(CLAY), d = L(shade(CLAY, 0.62));
      for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) {
        const u = (a + 0.5) * s, y = y0 + (b + 0.5) * h, q = (a + b) % 2 ? 0.43 : 0.3, O = Array.from({ length: 8 }, (_, e): V2 => [u + Math.cos((e + 0.5) * 0.7854) * q * s, y + Math.sin((e + 0.5) * 0.7854) * q * h * 1.02]), S: V2[] = [[u + s / 2, y + h / 4], [u + s / 4, y + h / 2], [u - s / 4, y + h / 2], [u - s / 2, y + h / 4], [u - s / 2, y - h / 4], [u - s / 4, y - h / 2], [u + s / 4, y - h / 2], [u + s / 2, y - h / 4]];
        for (let e = 0; e < 8; e++) { const g = (e + 1) % 8; k.quad('brick', f.at(...S[e], 0.16), f.at(...S[g], 0.16), f.at(...O[g], 0.16), f.at(...O[e], 0.16), c), q > 0.4 && k.quad('brick', f.at(...O[e], 0.16), f.at(...O[g], 0.16), f.at(...O[g], -0.08), f.at(...O[e], -0.08), d); }
        for (const [x, z] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const A: V2 = [u + x * s / 2, y + z * h / 4], B: V2 = [u + x * s / 4, y + z * h / 2], C: V2 = [u + x * s / 2, y + z * h / 2], t = x * z > 0 ? [A, C, B] : [A, B, C]; k.tri('brick', f.at(...t[0], 0.16), f.at(...t[1], 0.16), f.at(...t[2], 0.16), c); }
      }
    });
    f.box('stone', -0.05, w + 0.05, y0 - 0.9, y0, -0.8, 0.55, FR), f.box('stone', -0.05, w + 0.05, y1, H, -0.8, 0.55, FR), k.detail(() => { f.box('lamp', 0.2, w - 0.2, H + 0.02, H + 0.12, 0.2, 0.35, { col: rgb(255, 214, 190) }), f.wash(0, w, y0 + 0.1, y0 + 9, 0.18, rgb(96, 50, 34)); });
    // the dark foot: a band of glass with the tenants' boards, then banks and a café between black piers
    glass(f, 0, w, 7.4, y0 - 0.9, -0.5, { nu: Math.max(1, Math.round(w / 1.5)), nv: 1, col: rgb(88, 96, 98), line: 0.05, use: 0 }), f.box('metal', 0, w, 5.5, 7.4, -0.5, 0.1, L(rgb(150, 154, 156), 2, 0)), f.box('stone', 0, w, 4.5, 5.5, -1, 0, DK);
    if (w > 3) { i % 3 === 2 ? glass(f, 0.35, w - 0.35, 0.05, 4.5, -0.9, { nu: 3, nv: 2, col: rgb(70, 78, 80), line: 0.05, use: 2 }) : fitOut(k, f, 0.35, w - 0.35, 0.05, 4.5, -0.9, [(['bank', 'cafe', 'office', 'office'] as const)[i % 4]], 71 + i), k.detail(() => { f.frame({ u0: 0.35, u1: w - 0.35, y0: 0.05, y1: 4.5 }, -0.9, 0.07, 0.1, L(rgb(70, 72, 74)), { u: w > 5 ? [w / 3, (2 * w) / 3] : [w / 2], y: [2.9] }); if (i % 2) door(k, f, w / 2 - 0.9, w / 2 + 0.9, 0.05, 2.5, -0.87, { leaves: 2 }), f.box('face', w * 0.15, w * 0.85, 5.9, 6.9, 0.1, 0.2, { col: [rgb(54, 66, 88), rgb(92, 52, 48), rgb(66, 84, 72)][i % 3], aux: [0.05, 0.9, 0] }); }); } else glass(f, 0, w, 0.05, 4.5, -0.9, { nu: 1, nv: 2, col: rgb(62, 70, 72), line: 0.05, use: 2 });
    f.box('stone', 0, 0.4, 0, y0 - 0.9, -1, 0.14, DK), f.box('stone', w - 0.4, w, 0, y0 - 0.9, -1, 0.14, DK);
  }
  const N = k.faces(P).filter((f) => f.a[1] < -946 && f.b[1] < -946 && f.len > 6), sg = N[0]; if (sg) sg.letters('sogong_resident', sg.len / 2, H + 0.15, 1.9, { col: rgb(206, 204, 200), d: 0.1, t: 0.25, day: 0.14, night: 1.6, fit: 12 });
  { const c = new Face(k, [4736.3, -918.2], [4744.2, -933.6]), f = c.n[0] < 0 ? c : new Face(k, [4744.2, -933.6], [4736.3, -918.2]); f.letters('sogong_resident', f.len / 2, H + 0.15, 2, { col: rgb(206, 204, 200), d: 0.9, t: 0.25, day: 0.14, night: 1.6, fit: 13 }), k.detail(() => { for (let u = 1.5; u < f.len; u += 2.4) k.bar('metal', f.at(u, H, 0.2), f.at(u, H + 1.6, 0.9), 0.08, 0.08, L(rgb(120, 122, 122))); }); }
  k.roof('conc', P, H, 0.9, 0.4, FR, L(rgb(90, 112, 90), 2, 2));
  // ---- the tower
  const TOP = 90, R: V2[] = [[4747.5, -936], [4778.2, -939.5], [4778.2, -904], [4760.5, -895.5], [4742.5, -913]], FH = 2.98, M = Math.floor((TOP - H - 5) / FH), top = H + M * FH - 0.9, wh = L(rgb(194, 192, 184), 2.6, 1.49);
  for (const f of k.faces(R)) {
    const w = f.len, east = f.n[0] > 0.9, Y = H - 0.9;
    if (east) { // blank white with three strips, its name down the edge
      const st = [[2.2, 3.6], [15.6, 22.4], [25.6, 27.4]]; let a = 0;
      for (const [p, q] of st) { f.rect('stone', a, p, 0, TOP, 0.25, wh, a), f.rect('stone', p, q, 0, Y, 0, wh), k.quad('stone', f.at(p, Y, 0.25), f.at(p, Y, -0.1), f.at(p, top, -0.1), f.at(p, top, 0.25), wh), k.quad('stone', f.at(q, Y, -0.1), f.at(q, Y, 0.25), f.at(q, top, 0.25), f.at(q, top, -0.1), wh); for (let j = 0; j < M; j++) { const y = Y + j * FH; f.rect('metal', p, q, y, y + 1.2, -0.1, L(rgb(84, 82, 78))), glass(f, p, q, y + 1.2, y + FH, -0.1, { nu: Math.max(1, Math.round((q - p) / 1.5)), nv: 1, col: shade(rgb(80, 86, 88), 0.8 + 0.5 * r()), line: 0.04, use: 1 }); } a = q; }
      f.rect('stone', a, w, 0, TOP, 0.25, wh, a), f.glass(14, 26, top, TOP - 1, 0.3, { nu: 6, nv: 1, col: rgb(56, 60, 64), line: 0.06, use: 0 });
      f.letters('sogong_residentko', 30.6, TOP - 12, 1.75, { col: rgb(64, 60, 56), d: 0.27, t: 0.2, day: 0.02, night: 1.2, down: 1.32 });
      continue;
    }
    const n = Math.max(2, Math.round(w / 3.3)), s = w / n;
    f.rect('stone', 0, w, 0, Y, 0, wh);
    for (let j = 0; j < M; j++) { const y = Y + j * FH; f.rect('metal', 0, w, y, y + 1.15, 0, L(shade(rgb(72, 72, 74), 0.9 + 0.2 * r()), s / 2, 0)), glass(f, 0, w, y + 1.15, y + FH, 0, { nu: n * 2, nv: 1, col: shade(rgb(84, 92, 96), 0.75 + 0.6 * r()), line: 0.05, use: 1 }); }
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * s - 0.32), Math.min(w, i * s + 0.32), Y, TOP - 2, 0, 0.45, W);
    f.box('stone', 0, w, TOP - 2.2, TOP, 0, 0.5, wh), f.rect('metal', 0, w, top, TOP - 2.2, 0, L(rgb(60, 62, 66), s, 0));
  }
  k.roof('conc', R, TOP, 1.3, 0.4, wh, L(rgb(78, 116, 88), 2, 2)), roofTop(k, R, TOP, TOP - 1.3, 71, { rail: true }), k.box('conc', 4755, TOP - 1.3, -922, 6, 3.4, 6, 0.3, L(rgb(168, 166, 158), 2.4, 1.2)), k.box('conc', 4755, TOP + 2.1, -922, 5.6, 0.4, 5.6, 0.3, L(rgb(78, 116, 88), 3, 3), true), roofPlant(k, 4770, -916, TOP - 1.3, 8, 10, 4.4, 0, 72), k.box('conc', 4771, TOP - 1.3, -934, 5, 5.4, 3.6, 0, wh);
  const g = k.faces(P)[4]; camera(k, g, 1, 7);
  void inset;
}
