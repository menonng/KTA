// 세종대로 39: the chamber of commerce. A glass front bowed to the gate, its storeys banded clear and frosted, a wide recess of close
// upright bars cut into it, a loggia of stone posts over it with the name; a stepped stone body behind, tall red pines before
// (docs/districts/seoulstn.md: photographs, measures).
import { Face, inset, outward, rgb, type Kit, type Look, type RGB, type V2 } from '../../kit';
import { ashtray, bench, bollard, camera, flag, mast, racks, sconce } from './bits';
import { backs, DARK, DECK, L, every, fins, front, kerb, roofPlant, roofTop, storeys } from './parts';

export function chamber(k: Kit) {
  const stone = L(rgb(158, 152, 142), 0, 1.4), stoneB = L(rgb(158, 152, 142), 2.4, 0), pale = L(rgb(182, 178, 168), 1.2, 0.8), brown = L(rgb(108, 94, 86), 1.2, 0.8), clear = rgb(92, 106, 112), frost = L(rgb(142, 158, 156), 1.9, 0), edge = L(rgb(112, 122, 122)), A: V2 = [4272.5, -345.15], B: V2 = [4299.55, -383.35], ax = new Face(k, A, B);
  const G = (c: RGB, day = 0.06, night = 1): Look => ({ col: c, aux: [day, night, 0] });
  // the bow: a flat arc 2.6 m deep over the end wall; the recess runs from its second point to its eighth
  const T = [0, 0.11, 0.21, 0.31, 0.41, 0.515, 0.62, 0.717, 0.81, 0.905, 1], bow: V2[] = T.map((t) => ax.xz(ax.len * t, Math.sin(Math.PI * t) * 2.6 - 2.6)), R0 = 1, R1 = 7, RT = 31.4;
  const W: V2 = [4205.6, -391.95], back = (t: number): [V2, V2] => [[A[0] + (W[0] - A[0]) * t, A[1] + (W[1] - A[1]) * t], [B[0] + (4229.65 - B[0]) * t, B[1] + (-430.75 - B[1]) * t]];
  const [p1, q1] = back(0.34), FH = 4.1, y0 = 8.6, N = 8, y1 = y0 + N * FH, low: V2[] = [...bow, q1, p1];
  /** Storeys from y to y1: clear panes between a frosted sill band and a frosted head band, thin edges standing out. */
  const skin = (f: Face, i0: number, i1: number, seed: number) => {
    const n = Math.max(1, Math.round(f.len / 1.9));
    f.glass(0, f.len, y0 + i0 * FH, y0 + i1 * FH, 0, { nu: n, nv: i1 - i0, col: clear, line: 0.02, use: 0 });
    k.detail(() => { for (const u of every(0, f.len, n)) f.box('metal', u - 0.025, u + 0.025, y0 + i0 * FH, y0 + i1 * FH, 0.02, 0.09, edge); });
    for (let i = i0; i < i1; i++) {
      const y = y0 + i * FH;
      f.rect('metal', 0, f.len, y, y + 0.95, 0.03, frost), f.rect('metal', 0, f.len, y + FH - 0.6, y + FH, 0.03, frost), f.box('metal', 0, f.len, y - 0.05, y + 0.05, 0, 0.26, edge);
      k.detail(() => {
        for (const e of [0.95, FH - 0.6]) f.box('metal', 0, f.len, y + e - 0.03, y + e + 0.03, 0, 0.11, edge);
        // (here and there a sunshade or an open light stands out)
        const u = ((i * 37 + seed * 53) % 97) / 97; if ((i + seed) % 3 && f.len > 3) f.box('metal', u * (f.len - 2), u * (f.len - 2) + 1.9, y + FH - 0.62, y + FH - 0.54, 0, 0.5, L(rgb(150, 158, 158)), true);
      });
    }
  };
  k.faces(low).forEach((f, q) => {
    const i = bow.findIndex((p) => Math.hypot(p[0] - f.a[0], p[1] - f.a[1]) < 0.05), arc = i >= 0 && i < bow.length - 1, cut = arc && i >= R0 && i < R1;
    if (cut) skin(f, 6, N, q); else skin(f, 0, N, q);
    // the loggia: two storeys of stone posts before set-back glass, a ladder of openings and a slab over it
    const n = Math.max(1, Math.round(f.len / 3.1)), m = n * 2;
    f.glass(0, f.len, y1, 48.6, -0.6, { nu: m, nv: 2, col: rgb(70, 84, 98), line: 0.03, use: 0 }), f.rect('metal', 0, f.len, y1 + 3.3, y1 + 4.1, -0.57, frost);
    for (const u of every(0, f.len, n, true)) f.box('stone', u - 0.3, u + 0.3, y1, 48.6, -0.6, 0.42, stone);
    f.box('stone', 0, f.len, y1 - 0.25, y1 + 0.25, -0.6, 0.5, stoneB), f.box('stone', 0, f.len, 48.6, 49.1, -1, 0.6, stoneB), f.box('stone', 0, f.len, 50.7, 51.2, -1, 0.7, stoneB);
    for (const u of every(0, f.len, n, true)) f.box('stone', u - 0.2, u + 0.2, 49.1, 50.7, -0.6, 0.3, stone);
    if (arc) f.rect('metal', 0, f.len, 49.1, 50.7, -0.62, L(rgb(58, 66, 72)));
    k.detail(() => { for (const u of every(0, f.len, n)) f.box('metal', u - 0.05, u + 0.05, 49.1, 50.7, -0.3, -0.1, edge, true); for (const y of [49.6, 50.15]) f.box('metal', 0, f.len, y, y + 0.06, -0.3, -0.12, edge, true); f.box('lamp', f.len / 2 - 0.3, f.len / 2 + 0.3, y1 + 0.25, y1 + 0.3, -0.4, -0.3, { col: rgb(255, 226, 180) }, true); f.wash(f.len * 0.2, f.len * 0.8, y1 + 0.3, 48, -0.56, rgb(96, 78, 52)); });
  });
  // ---- the recess: its glass 1.1 m in, pale bars close before it, floors, a dark head and glazed cheeks
  for (let i = R0; i < R1; i++) {
    const f = new Face(k, bow[i], bow[i + 1]), d = -1.1, y = RT + 1.8;
    f.glass(0, f.len, y0, y, d, { nu: Math.round(f.len / 1.55), nv: 6, col: rgb(66, 80, 86), line: 0.03, use: 0 });
    for (let j = 0; j < 6; j++) f.box('metal', 0, f.len, y0 + j * FH - 0.05, y0 + j * FH + 0.45, d, d + 0.12, frost);
    fins('metal', f, every(0, f.len, Math.round(f.len / 0.92), true), 0.1, y0, y - 0.9, d + 0.1, d + 0.46, L(rgb(136, 146, 146)));
    k.detail(() => { for (let j = 0; j < 6; j++) for (const e of [0.45, 1.5]) f.box('metal', 0, f.len, y0 + j * FH + e, y0 + j * FH + e + 0.06, d + 0.3, d + 0.5, L(rgb(150, 158, 156)), true); });
    f.box('metal', 0, f.len, y - 0.9, y + 0.05, d, 0.04, L(rgb(52, 58, 60), 1.55, 0));
  }
  for (const [p, s] of [[R0, 1], [R1, -1]] as const) { const e = new Face(k, bow[p - (s > 0 ? 0 : 1)], bow[p + (s > 0 ? 1 : 0)]), u = s > 0 ? 0.02 : e.len - 0.02, c = s > 0 ? new Face(k, e.xz(u, 0), e.xz(u, -1.1)) : new Face(k, e.xz(u, -1.1), e.xz(u, 0)); c.glass(0, c.len, y0, RT + 1.8, 0, { nu: 1, nv: 12, col: rgb(74, 88, 92), line: 0.05, use: 0 }); }
  k.cap('conc', low, 49.4, L(DECK));
  // ---- the foot: a deep porch on round posts, a hall of glass two storeys high, brown stone at both ends
  const e = new Face(k, bow[0], bow[bow.length - 1]), u0 = 8, u1 = e.len - 5;
  k.cap('metal', low, y0 - 0.05, L(rgb(118, 120, 118), 1.2, 1.2), true);
  e.box('stone', 0, u0, 0, y0, -10, -2.6, brown), e.box('stone', u1, e.len, 0, y0, -10, -2.6, brown);
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) { const p: V2 = [bow[i][0] - ax.n[0] * 0.9, bow[i][1] - ax.n[1] * 0.9]; i < 8 ? k.tube('stone', p[0], p[1], 0.52, 0, y0, L(rgb(118, 102, 92), 0, 1), 16) : k.box('stone', p[0], 0, p[1], 0.6, y0, 0.6, 0.95, L(rgb(118, 102, 92), 0, 1)); }
  front(k, e, u0, u1, 0, 5, 6, 0.6, brown, ['lobby', 'office', 'lobby', 'cafe', 'bank', 'lobby'], 0, { d: -3.4, door: [2, 3], frame: rgb(80, 84, 84) });
  e.box('metal', u0, u1, 5, 5.5, -3.6, -3, L(rgb(74, 78, 78), 2, 0)), e.glass(u0, u1, 5.5, y0 - 0.05, -3.3, { nu: Math.round((u1 - u0) / 1.7), nv: 2, col: rgb(62, 76, 78), line: 0.035, use: 2 });
  e.box('metal', 20, 28.4, 3.3, 3.55, -3.4, -0.4, L(rgb(96, 100, 100), 1.4, 0), true), e.letters('seoulstn_chamber', 24.2, 3.62, 0.5, { col: rgb(206, 208, 206), d: -0.7, t: 0.08, day: 0.08, night: 1.1 });
  k.detail(() => {
    for (const u of every(2, e.len - 2, 11)) for (const d of [-0.9, -2.2]) e.box('lamp', u - 0.11, u + 0.11, y0 - 0.1, y0 - 0.06, d - 0.11, d + 0.11, { col: rgb(255, 232, 196) }, true);
    for (const u of [21.5, 24.2, 26.9]) e.box('lamp', u - 0.1, u + 0.1, 3.27, 3.3, -1.9, -1.7, { col: rgb(255, 232, 196) }, true);
    // the floor of the porch, two steps round it, a stone with the house's name
    e.box('stone', -0.5, e.len + 0.5, 0, 0.12, -3.4, 1.9, L(rgb(132, 128, 122), 1.2, 1.2), true);
    for (const [a, b, h] of [[2, 6.6, 1.3]]) e.box('stone', a, b, 0.12, h, -1.9, -1.3, L(rgb(146, 142, 134), 2, 0), true);
  });
  e.letters('seoulstn_chamber', 4.3, 0.5, 0.48, { col: rgb(70, 66, 62), d: -1.29, t: 0.04, day: 0.02, night: 0.4 });
  for (const u of [1, 3.9, 6.8]) sconce(k, e, u, 3.4, { d: -2.6, w: 0.08, up: true }); camera(k, e, u0 - 0.5, 4.6, -2.6), camera(k, e, u1 + 0.5, 4.6, -2.6, -0.6);
  // ---- the long body and the tower: stone grid, windows sunk in it; its foot with windows, doors and pipes
  const body = (p: V2, q: V2): V2[] => [p, W, [4195.95, -404.8], [4200.75, -412], [4214.05, -422.15], [4229.65, -430.75], q];
  const tier = (t: number, y: number, h: number, d: number, plain = false) => {
    const [p, q] = back(t), r = inset(body(p, q), d), n = Math.round((h - y - 1.6) / FH), fh = (h - y - 1.6) / n;
    for (const f of k.faces(r)) {
      storeys(f, 0, f.len, y, n, fh, { band: 1.0, out: 0.16, l: pale, m: 'stone', col: rgb(66, 80, 90), pane: 1.6, line: 0.0118 });
      fins('stone', f, every(0, f.len, Math.max(1, Math.round(f.len / 3.2))), 0.7, y, h, 0, 0.4, pale), f.box('stone', 0, f.len, h - 1.6, h, -0.6, 0.45, pale);
    }
    k.cap('conc', r, h - 1, L(DECK)); if (!plain) roofTop(k, r, h, h - 1, 7 + d, { gear: 4, rail: true, out: 0.48, col: rgb(140, 138, 130) });
  };
  tier(0.34, 6.5, 45, 0, true), tier(0.4, 44, 60, 1.5), tier(0.52, 59, 76.2, 3);
  for (const f of k.faces(inset(outward(body(...back(0.34))), 0.1))) if (f.len > 4) backs(f, 0, f.len, 0, 6.5, Math.max(2, Math.round(f.len / 6)), 0.9, brown); else f.rect('stone', 0, f.len, 0, 6.5, 0, brown);
  roofPlant(k, 4226, -404, 75.2, 18, 10, 3.6, 0.6, 9), mast(k, [4220, -400], 78.8, 6), mast(k, [4232, -408], 78.8, 4, true);
  // the name over the loggia's right half, a gear and a square of blue before it
  const s = new Face(k, bow[3], bow[9]), ink = { col: rgb(210, 212, 212), side: rgb(120, 124, 126), d: 2.2, t: 0.28, night: 1.1, day: 0.08, align: 'left' as const };
  s.letters('seoulstn_chamber', 9.2, 48.4, 2.35, ink);
  s.rect('face', 5.2, 8.4, 48, 51.2, 2.3, G(rgb(52, 112, 168))), s.box('metal', 5.2, 8.4, 48, 51.2, 1.9, 2.29, L(rgb(70, 76, 84)), true);
  { const c: V2 = [5.3, 49.7], g: V2[] = Array.from({ length: 40 }, (_, i) => { const r = Math.floor(i / 2) % 2 ? 1.42 : 1.66, a = (i * Math.PI) / 20; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; }); s.plate('face', g, 2.3, 2.46, G(rgb(44, 62, 104)), L(rgb(34, 44, 70))), s.plate('face', Array.from({ length: 24 }, (_, i) => [c[0] + 0.55 + Math.cos(i * 0.2618) * 0.85, c[1] + Math.sin(i * 0.2618) * 0.85] as V2), 2.46, 2.49, G(rgb(206, 210, 212))); }
  k.detail(() => { for (const u of every(5.6, 26, 9)) for (const y of [48.6, 50.6]) k.bar('metal', s.at(u, y, 0.2), s.at(u, y, 2.2), 0.08, 0.08, L(DARK)); for (const y of [48.5, 50.5]) s.box('metal', 5.2, 26.4, y, y + 0.1, 2.05, 2.15, L(DARK), true); });
  // ---- before it: a lawn of tall pines on their props, lower ones behind, hedge, flags, benches
  k.detail(() => {
    const prop = (p: V2, h: number, q: number) => { for (let i = 0; i < 3; i++) { const a = q + i * 2.094; k.bar('conc', [p[0] + Math.cos(a) * 1.7, 0, p[1] + Math.sin(a) * 1.7], [p[0], h, p[1]], 0.1, 0.1, L(rgb(142, 130, 112))); } };
    for (const [u, d, h, n] of [[3, 8, 13, 2], [8.2, 6.6, 12, 5], [12.5, 9, 13.5, 8], [17, 7, 12.5, 11], [30.5, 8, 11, 14], [36, 6.5, 9, 17]]) { const p = e.xz(u, d); k.pine(p[0], 0, p[1], h, n), prop(p, 3.2, n); }
    for (const [u, d, h, n] of [[1, 5, 5.6, 22], [14.5, 5.2, 6, 25], [41, 5, 6.2, 28]]) { const p = e.xz(u, d); k.pine(p[0], 0, p[1], h, n); }
  });
  kerb(k, e, 0, e.len, 55, { beds: [[0, 9], [10, 18], [29, 37], [38, 45]], d: 4.4, l: L(rgb(132, 128, 122), 1.2, 0) });
  { const f = e.part(38, 46, 3.2); for (const u of [2, 4, 6]) { const p = f.xz(u, 0); k.detail(() => { k.tube('metal', p[0], p[1], 0.07, 0, 10, L(rgb(190, 192, 192)), 8); }); } for (const [u, c] of [[2, rgb(206, 206, 202)], [4, rgb(52, 84, 140)], [6, rgb(206, 206, 202)]] as const) flag(k, f.part(0, 8, -1.5), u, 6.6, c); }
  for (const u of [20.5, 26]) bench(k, e, u, u + 2, 2.6, 0); ashtray(k, ...e.at(23.5, 0.12, 1.2)), racks(k, e, 29, 2.8, 4);
  for (let u = 19.4; u < 29; u += 1.9) { const p = e.xz(u, 5); bollard(k, p[0], 0, p[1]); }
}
