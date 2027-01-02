// 대방동: the air force's hall (built 2002, 서울시건축상 2004): under a white roof folded like a wing a tall front of glass that leans in to a
// knee and out again, five white ribs bent along it; behind a court a curved slab of seven storeys, glass in bands to the court, windows in rows to the lane.
// After the architects' plans and four elevations, twenty-two photographs (건축도시정책정보센터, record 350) and the satellite's. Plan: the map's outline;
// the slab is drawn 12.5 m deep as in the plans (the map has it 7 m).
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type V2, type V3 } from '../../kit';
import { ball } from '../../indoors';
import { camera, door, pipe, planter, tree } from '../itaewon/extras';
import { lamp } from '../sangam/parts';
import { landFrom } from './land';
import { ON } from './pavements';
import { DARK, eaves, grid, L, lay, pole, punched, roomy, spread, STEEL } from './parts';

const WHITE = L(rgb(186, 190, 193), 1.5, 0.75), RIB = L(rgb(196, 199, 201)), BLUE = rgb(40, 62, 84), DEEP = rgb(30, 42, 54), UNDER = L(rgb(74, 82, 90), 1.5, 1.5);
const gl = (col: [number, number, number], w: number, h: number, use = 0, line = 0.035): Look => ({ col, aux: [line / w, line / h, use] });

export function air(k: Kit) {
  const land = landFrom(ON.air), SE: V2 = [-150.2, 5244.6], K: V2 = [-142.7, 5221.9], NE: V2 = [-126.2, 5186.8], NW: V2 = [-155, 5177.2], SW: V2 = [-174.6, 5236.9], KW: V2 = [-167.1, 5214.1];
  const S = new Face(k, SE, K), N = new Face(k, K, NE), yS = 17, yK = 15.2, yN = 20.4;
  // ---- the folded front: u from the fold (south) to the north end
  const top = (u: number) => yK + ((yN - yK) * u) / N.len, knee = (u: number) => top(u) * 0.56, P = (u: number, t: 0 | 1 | 2) => (t === 0 ? N.at(u, 0, 1.3) : t === 1 ? N.at(u, knee(u), -1.9) : N.at(u, top(u), 1.1));
  const R = rng(11), part = (a: number, b: number) => {
    const w = 1.62, n = Math.round((b - a) / w), h = 1.24, cut = (t: 0 | 1, q: number, u: number): V3 => { const A = P(u, t), B = P(u, (t + 1) as 1 | 2); return [A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, A[2] + (B[2] - A[2]) * q]; };
    const quad = (t: 0 | 1, q0: number, q1: number, col: [number, number, number], rows: number, use: number) => k.quad('glass', cut(t, q0, a), cut(t, q0, b), cut(t, q1, b), cut(t, q1, a), gl(col, w, h, use), [[a, 0], [a + n, 0], [a + n, rows], [a, rows]].map(([x, y]) => [x + 311, y + t * 9 + (q0 > 0.1 ? 3 : 0)] as V2) as [V2, V2, V2, V2]);
    const c = shade(BLUE, 0.92 + 0.16 * R());
    quad(0, 0, 0.3, DEEP, 3, 0), quad(0, 0.3, 1, c, 5, 0), quad(1, 0, 1, shade(c, 1.06), 6, 0);
  };
  for (let i = 0; i < 6; i++) part((N.len * i) / 6, (N.len * (i + 1)) / 6);
  // its white rails low down, close together (sun screens before the lowest panes)
  k.detail(() => { for (let i = 0; i < 9; i++) { const q = 0.03 + i * 0.045, e = (u: number): V3 => { const A = P(u, 0), B = P(u, 1); return [A[0] + (B[0] - A[0]) * q + N.n[0] * 0.28, A[1] + (B[1] - A[1]) * q, A[2] + (B[2] - A[2]) * q + N.n[1] * 0.28]; }; k.bar('metal', e(0.2), e(N.len - 0.2), 0.16, 0.05, RIB); }
    for (let i = 1; i < 12; i++) for (const t of [0, 1] as const) { const q = i / 12, e = (u: number): V3 => { const A = P(u, t), B = P(u, (t + 1) as 1 | 2); return [A[0] + (B[0] - A[0]) * q + N.n[0] * 0.05, A[1] + (B[1] - A[1]) * q, A[2] + (B[2] - A[2]) * q + N.n[1] * 0.05]; }; k.bar('metal', e(0), e(N.len), 0.06, 0.05, L(rgb(128, 138, 146))); } });
  // the five ribs: from the roof's edge down and south to the knee, round it, down and north to the ground
  for (const b of [7.6, 15.2, 22.8, 30.4, 38]) {
    const kn = b - 5.2, tp = Math.min(N.len - 0.6, b - 0.6), A: V3 = [tp, top(tp) - 0.1, 2.1], B: V3 = [kn, knee(kn), -1.15], C: V3 = [b, -0.3, 2.1], m = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], pts: V3[] = [A];
    for (let i = 0; i <= 5; i++) { const t = i / 5, p = m(A, B, 0.72), q = m(B, C, 0.2); pts.push(m(m(p, B, t), m(B, q, t), t)); }
    pts.push(C);
    for (let i = 0; i + 1 < pts.length; i++) k.bar('metal', N.at(...pts[i]), N.at(...pts[i + 1]), 0.62, 0.95, RIB, [N.n[0], 0, N.n[1]]);
  }
  // ---- south of the fold: an upright front, eight white blades before it, the entrance under a deep canopy
  const sTop = (u: number) => yS + ((yK - yS) * u) / S.len;
  for (let i = 0; i < 4; i++) { const a = (S.len * i) / 4, b = (S.len * (i + 1)) / 4, n = 4; k.quad('glass', S.at(a, 4.6, 0), S.at(b, 4.6, 0), S.at(b, sTop(b), 0), S.at(a, sTop(a), 0), gl(shade(BLUE, 0.9 + 0.2 * R()), b / n - a / n, 1.24), [[a + 70, 0], [a + 70 + n, 0], [a + 70 + n, 9], [a + 70, 9]]); }
  roomy(k, S, 0.4, S.len, 0.05, 4.4, 0, 21, { kind: 'hall', deep: 8, wall: rgb(150, 74, 62), floor: rgb(120, 122, 122) }), S.box('metal', 0, S.len, 4.4, 4.75, -0.1, 0.25, RIB), S.rect('stone', 0, S.len, -1, 0.06, 0.02, L(rgb(120, 122, 124), 1.2, 0));
  for (let i = 0; i < 8; i++) { const u = 1 + i * 1.72; S.box('metal', u - 0.09, u + 0.09, -0.3, 12.4, 0.35, 1.05, RIB, true); }
  k.detail(() => { for (let y = 0.6; y < 12.4; y += 0.62) S.box('metal', 0.5, 13.4, y, y + 0.05, 0.3, 0.42, RIB); for (let y = 5.9; y < 15.4; y += 1.24) S.box('metal', 0, S.len, y, y + 0.05, 0, 0.06, L(rgb(128, 138, 146))); for (const u of spread(13.4, S.len, 7)) S.box('metal', u - 0.03, u + 0.03, 0, 4.4, 0, 0.1, L(DARK)); });
  { const a = 14.4, b = 23.4; S.box('metal', a, b, 4.5, 5.05, 0, 6.2, RIB, true), S.box('metal', a + 0.3, b - 0.3, 4.42, 4.5, 0.3, 5.9, UNDER, true);
    for (const u of [a + 0.9, b - 0.9]) for (const d of [5.4]) S.box('metal', u - 0.28, u + 0.28, -0.4, 4.5, d - 0.28, d + 0.28, RIB, true);
    k.detail(() => { for (let d = 1.2; d < 6; d += 1.2) S.box('metal', a + 0.3, b - 0.3, 4.3, 4.44, d - 0.06, d + 0.06, RIB, true); for (const u of spread(a + 1, b - 1, 5)) for (const d of [1.8, 4.2]) S.box('lamp', u - 0.14, u + 0.14, 4.39, 4.42, d - 0.14, d + 0.14, { col: rgb(255, 240, 214) }, true); for (const u of [16.3, 18.6, 20.9]) door(k, S, u - 1, u + 1, 0.05, 2.7, 0.14, { leaves: 2, mat: true }); });
    S.letters('boramae_air', (a + b) / 2, 5.25, 0.75, { col: rgb(206, 208, 208), side: rgb(90, 96, 100), d: 6, t: 0.14, day: 0.14, night: 1.2 }); }
  // ---- the ends: white sheet in big panels, a strip of glass under the roof
  const end = (f: Face, ya: number, yb: number, glassFrom: number, seed: number) => {
    const H: Hole[] = grid(spread(3, f.len - 3, 3), 2.2, [[1, 3.2], [5.6, 7.8]]).filter((_, i) => (i + seed) % 2);
    punched(k, f, 0, f.len, -1, glassFrom, H, 'metal', WHITE, { deep: 0.2, pw: 1.1, ph: 1.1, col: DEEP });
    k.quad('glass', f.at(0, glassFrom, -0.3), f.at(f.len, glassFrom, -0.3), f.at(f.len, yb, -0.3), f.at(0, ya, -0.3), gl(BLUE, 1.5, 1.4), [[0, 0], [f.len / 1.5, 0], [f.len / 1.5, 3], [0, 3]]), f.box('metal', 0, f.len, glassFrom - 0.1, glassFrom + 0.06, -0.3, 0.06, RIB);
  };
  end(new Face(k, SW, SE), yS, yS, 12.4, 1), end(new Face(k, NE, NW), yN, yN, 17, 2);
  { const f = new Face(k, NE, NW), e = new Face(k, N.xz(N.len, -2), N.xz(N.len, 1.3)); void e; f.box('metal', -0.2, 2.6, -0.5, 20.3, 0.05, 0.5, WHITE, true); // (the cheek that the bent front dies into)
    k.detail(() => { for (const y of [4.2, 8.4, 12.6]) f.box('metal', 0, f.len, y - 0.04, y + 0.04, 0, 0.05, RIB); }); pipe(k, f, f.len - 0.5, 0, 16.8); camera(k, f, 3, 4); }
  const back = [new Face(k, KW, SW), new Face(k, NW, KW)];
  back.forEach((f, i) => { const [a, b] = i ? [yN, yK] : [yK, yS]; f.wall('metal', 0, f.len, -1, 14.4, grid(spread(0, f.len, i ? 7 : 4), 3, [[5, 7.4], [9.6, 12]]), WHITE); for (const h of grid(spread(0, f.len, i ? 7 : 4), 3, [[5, 7.4], [9.6, 12]])) f.reveal('metal', h, 0.2, WHITE), f.glass(h.u0, h.u1, h.y0, h.y1, -0.19, { nu: 3, nv: 2, col: DEEP, line: 0.03 }); k.quad('metal', f.at(0, 14.4, 0), f.at(f.len, 14.4, 0), f.at(f.len, b, 0), f.at(0, a, 0), WHITE); });
  // ---- the roof: two planes folded over the valley, white edges, dark beneath, ribs of standing seam
  { const o = (p: V2, a: V2, e: number, b: V2, g: number): V2 => [p[0] + a[0] * e + b[0] * g, p[1] + a[1] * e + b[1] * g], n = new Face(k, SW, SE).n, m = new Face(k, NE, NW).n;
    const pS = o(SE, S.n, 3.6, n, 2), pSw = o(SW, n, 2, [-S.n[0], -S.n[1]], 1.2), pK: V2 = [K[0] + (S.n[0] + N.n[0]) * 1.9, K[1] + (S.n[1] + N.n[1]) * 1.9], pKw: V2 = [KW[0] - S.n[0] * 1.2, KW[1] - S.n[1] * 1.2], pN = o(NE, N.n, 4.6, m, 2.6), pNw = o(NW, m, 2.6, [-N.n[0], -N.n[1]], 1.2), T = 0.85, z = (p: V2, y: number): V3 => [p[0], y, p[1]];
    const plane = (a: V2, b: V2, c: V2, d: V2, y0: number, y1: number) => { // a,d at y0 (front, back); b,c at y1
      k.quad('metal', z(a, y0 + T), z(b, y1 + T), z(c, y1 + T), z(d, y0 + T), L(rgb(168, 172, 174), 0.6, 0)), k.quad('metal', z(d, y0), z(c, y1), z(b, y1), z(a, y0), UNDER), k.quad('metal', z(a, y0), z(b, y1), z(b, y1 + T), z(a, y0 + T), RIB), k.quad('metal', z(c, y1), z(d, y0), z(d, y0 + T), z(c, y1 + T), RIB);
      k.detail(() => { const n = 13; for (let i = 1; i < n; i++) { const t = i / n, e = (p: V2, q: V2, y: number): V3 => [p[0] + (q[0] - p[0]) * t, y + T + 0.04, p[1] + (q[1] - p[1]) * t]; k.bar('metal', e(a, d, y0), e(b, c, y1), 0.06, 0.1, L(rgb(140, 145, 148))); } });
    };
    plane(pS, pK, pKw, pSw, yS + 0.9, yK + 0.02), plane(pK, pN, pNw, pKw, yK + 0.02, yN + 0.5);
    k.quad('metal', z(pSw, yS + 0.9), z(pS, yS + 0.9), z(pS, yS + 0.9 + T), z(pSw, yS + 0.9 + T), RIB), k.quad('metal', z(pN, yN + 0.5), z(pNw, yN + 0.5), z(pNw, yN + 0.5 + T), z(pN, yN + 0.5 + T), RIB);
    // the band of roof lights over the hall between its two rooms
    const q = (t: number, e: number): V3 => { const a: V2 = [pK[0] + (pN[0] - pK[0]) * e, pK[1] + (pN[1] - pK[1]) * e], b: V2 = [pKw[0] + (pNw[0] - pKw[0]) * e, pKw[1] + (pNw[1] - pKw[1]) * e]; return [a[0] + (b[0] - a[0]) * t, yK + 0.02 + (yN + 0.48 - yK) * e + T + 0.12, a[1] + (b[1] - a[1]) * t]; };
    k.quad('glass', q(0.15, 0.02), q(0.15, 0.13), q(0.9, 0.13), q(0.9, 0.02), gl([0.03, 0.05, 0.07], 1, 1, -1), [[0, 0], [3, 0], [3, 12], [0, 12]]);
  }
  // ---- the slab of seven storeys behind the court: three stretches of a shallow curve
  const W: V2[] = [[-174.9, 5169.4], [-180, 5191], [-184.7, 5212.2], [-193.7, 5230.8]], E: V2[] = [[-162.6, 5172.2], [-167.8, 5193.6], [-172.8, 5216.4], [-182.4, 5236.2]], H = (i: number) => [35, 33.8, 32.6, 31.4][i], FH = 4.15;
  for (let i = 0; i < 3; i++) {
    const c = new Face(k, E[i + 1], E[i]), w = new Face(k, W[i], W[i + 1]), lo = Math.min(H(i), H(i + 1));
    // to the court: bands of white sheet standing out of glass
    for (let s = 0; s < 7; s++) { const y = s * FH; c.glass(0, c.len, y + 1.25, y + FH, 0, { nu: Math.round(c.len / 1.55), nv: 2, col: shade(rgb(50, 82, 94), 0.9 + 0.2 * R()), line: 0.035, use: 1, dark: false }), c.box('metal', 0, c.len, y + (s ? 0 : -1), y + 1.25, 0, 0.32, WHITE, true); k.detail(() => c.box('metal', 0, c.len, y + 2.6, y + 2.68, 0, 0.5, RIB, true)); }
    k.quad('metal', c.at(0, 7 * FH, 0.35), c.at(c.len, 7 * FH, 0.35), c.at(c.len, H(i), 0.35), c.at(0, H(i + 1), 0.35), WHITE);
    // to the lane: windows in rows
    const n = Math.round(w.len / 3.1), rows = Array.from({ length: 7 }, (_, s): [number, number] => [s * FH + 1.15, s * FH + 3.05]), holes = grid(spread(0, w.len, n), 1.9, rows);
    punched(k, w, 0, w.len, -1, 7 * FH, holes, 'metal', WHITE, { deep: 0.16, pw: 0.95, ph: 1.9, col: rgb(48, 66, 78), use: 1 }), k.quad('metal', w.at(0, 7 * FH, 0), w.at(w.len, 7 * FH, 0), w.at(w.len, H(i + 1), 0), w.at(0, H(i), 0), WHITE);
    k.cap('conc', [W[i], W[i + 1], E[i + 1], E[i]], lo - 1.3, L(rgb(124, 126, 122), 1.2, 1.2));
    for (const [f, a, b] of [[c, H(i + 1), H(i)], [w, H(i), H(i + 1)]] as const) k.quad('metal', f.at(f.len, lo - 1.3, -0.3), f.at(0, lo - 1.3, -0.3), f.at(0, a, -0.3), f.at(f.len, b, -0.3), WHITE), k.quad('metal', f.at(0, a, 0.35), f.at(f.len, b, 0.35), f.at(f.len, b, -0.3), f.at(0, a, -0.3), RIB);
  }
  for (const [a, b, i] of [[E[0], W[0], 0], [W[3], E[3], 3]] as const) { const f = new Face(k, a, b); punched(k, f, 0, f.len, -1, H(i), grid([f.len / 2], 1.3, Array.from({ length: 7 }, (_, s): [number, number] => [s * FH + 1.1, s * FH + 3.2])), 'metal', WHITE, { deep: 0.16, pw: 1.3, ph: 2.1, use: 1 }); k.quad('metal', f.at(f.len, H(i) - 2, -0.3), f.at(0, H(i) - 2, -0.3), f.at(0, H(i), -0.3), f.at(f.len, H(i), -0.3), WHITE); }
  // its stair tower standing out to the lane, the sky lounge cut into the top, masts, coolers
  { const t: V2[] = [[-184.7, 5212.2], [-188.3, 5210.2], [-191.1, 5217.6], [-187.8, 5219.4], [-181, 5218], [-178.5, 5212]]; k.ring('metal', t, -1, 37.4, WHITE), k.cap('conc', t, 37.4, L(rgb(140, 142, 140), 1, 1)); const f = new Face(k, t[1], t[2]); f.glass(2.6, 5, 2, 34, 0.03, { nu: 2, nv: 20, col: rgb(52, 72, 84), line: 0.04, use: -1 }); k.detail(() => f.box('metal', 2.5, 5.1, 1.9, 2, 0, 0.2, RIB, true));
    const c = new Face(k, E[1], E[0]); c.box('glass', 3, 15, 7 * FH + 0.5, 7 * FH + 3.2, 0.36, 0.4, { col: rgb(36, 52, 62), aux: [0.03, 0.03, 0] });
    k.detail(() => { for (let i = 0; i < 9; i++) { const s = 0.1 + i * 0.1, a = Math.min(2, Math.floor(s * 3)), e = s * 3 - a, x = (W[a][0] + E[a][0]) / 2 * (1 - e) + (W[a + 1][0] + E[a + 1][0]) / 2 * e, z = (W[a][1] + E[a][1]) / 2 * (1 - e) + (W[a + 1][1] + E[a + 1][1]) / 2 * e; if (i === 7) continue; k.box('metal', x, 30.5, z, 1.2, 1.7, 0.8, 1.3, L(rgb(172, 175, 172), 0.14, 0)), k.tube('metal', x + 0.4, z, 0.45, 32.2, 32.45, L(DARK), 10); } k.tube('metal', -184, 5214, 0.07, 37.4, 43, L(STEEL), 6); }); }
  // ---- between them: the glass hall of stairs, lower wings, the court with its pines and red maples
  { const r: V2[] = [[-173.4, 5199.4], [-163.4, 5202.6], [-169.6, 5221.2], [-178.5, 5219]]; k.faces(r).forEach((f) => { for (let s = 0; s < 4; s++) f.glass(0, f.len, s * 4.3 + 0.5, s * 4.3 + 4.3, 0, { nu: Math.max(2, Math.round(f.len / 1.5)), nv: 3, col: shade(rgb(52, 76, 88), 0.9 + 0.2 * R()), line: 0.035 }), f.box('metal', 0, f.len, s * 4.3 - (s ? 0 : 1), s * 4.3 + 0.5, 0, 0.12, RIB); }), k.roof('metal', r, 17.9, 0.6, 0.3, WHITE); k.faces(r).forEach((f) => f.rect('metal', 0, f.len, 17.2, 17.9, 0.01, WHITE));
    lay(k, 'stone', [[-162.4, 5172.4], [-155.4, 5177.6], [-163.4, 5202.6], [-172, 5199.6]], 0.05, L(rgb(126, 122, 112), 0.5, 0.5), land); tree(k, -162, land(-162, 5181), 5181, 6.5, 31), tree(k, -166, land(-166, 5190), 5190, 6, 32); k.pine(-161, land(-161, 5187), 5187, 7, 5), k.pine(-164.5, land(-164, 5196), 5196, 6.4, 6);
    k.detail(() => { for (let i = 0; i < 14; i++) k.shrub(-158.5 - i * 0.7, land(-160, 5180 + i * 1.5), 5179 + i * 1.5, 0.5 + 0.2 * R(), 40 + i); }); }
  // ---- the forecourt: pale paving, the big tree at the north corner, hedges, three poles for flags, lamps
  { const pave: V2[] = [S.xz(-1, 0), S.xz(-1, 12), [(S.xz(S.len, 13)[0] + N.xz(0, 13)[0]) / 2, (S.xz(S.len, 13)[1] + N.xz(0, 13)[1]) / 2], N.xz(N.len + 1, 12), N.xz(N.len + 1, 0), K]; lay(k, 'stone', pave, 0.05, L(rgb(150, 150, 146), 0.9, 0.9), land);
    const at = (f: Face, u: number, d: number): V3 => { const q = f.xz(u, d); return [q[0], land(...q), q[1]]; }, big = at(N, N.len - 3, 8); tree(k, ...big, 10.5, 77, 3.6); { const s = at(N, N.len - 3, 8); k.detail(() => { k.tube('stone', s[0], s[2], 1.5, s[1] - 0.2, s[1] + 0.35, L(rgb(128, 128, 124), 0.5, 0), 20); }); }
    for (let i = 0; i < 3; i++) { const q = at(S, 2 + i * 3.1, 9); pole(k, q[0], q[1], q[2], 9.5); }
    for (const [u, d] of [[6, 8.5], [14, 9], [22, 8.5]] as const) k.pine(...at(N, u, d), 5.6 + u * 0.04, 90 + u);
    for (const [f, a, b] of [[N, 3, 12], [N, 14, 24], [N, 26, 33], [S, 1, 11]] as const) planter(k, f, a, b, 10.6, 11.6, at(f, (a + b) / 2, 11)[1] - 0.1, 0.45, L(rgb(132, 132, 128), 1.2, 0), 100 + a, { r: 0.5 });
    for (const [f, u] of [[N, 10], [N, 28], [S, 6]] as const) { const q = at(f, u, 12); lamp(k, q[0], q[1], q[2], 1.1, false, 6); }
    k.detail(() => { for (let i = 0; i < 7; i++) { const q = at(N, 3 + i * 5, 3.4); ball(k, 'conc', [q[0], q[1] + 0.2, q[2]], 0.22, L(rgb(150, 150, 146)), 8); } for (let u = 3; u < N.len; u += 7.6) { const q = at(N, u + 1.2, 2.6); k.box('lamp', q[0], q[1] + 0.06, q[2], 0.15, 0.03, 0.15, 0, { col: rgb(240, 240, 226) }); } });
    eaves(S, 0.5, 13, 4.4, 2.4, 2.2); }
}
