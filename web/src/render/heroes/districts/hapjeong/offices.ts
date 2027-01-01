// Two offices towards the river: the white-banded slab on the bridge road, 24 floors on a foot of plain blue glass, and the house of
// dark stone over 강변북로 that frames its roof terrace (docs/districts/hapjeong.md section 8).
import { fitOut } from '../../trades';
import { guest } from '../../indoors';
import { Face, inset, rgb, shade, type Kit, type V2 } from '../../kit';
import { bed, bench, bollards, camera, canopy, crane, hall, paving, post, racks } from '../yeouido/street';
import { curtain, pad } from '../yeouido/blocks';
import { meters } from '../ydp/fittings';
import { DARK, L, STEEL } from './parts';

const BLUE = rgb(42, 62, 84), DEEP = rgb(32, 44, 56), WHITE = rgb(194, 197, 199);

export function bandedSlab(k: Kit) {
  // (the map's outline, its steps of half a metre left out)
  const A: V2 = [-1297.8, 893.8], B: V2 = [-1229.75, 878.3], C: V2 = [-1222.35, 907], D: V2 = [-1284.45, 924], E: V2 = [-1295.05, 904.5], ring = [A, B, C, D, E], FOOT = 31, H = 112, n = 18, h = (H - 1.2 - FOOT) / n;
  // the slab stands on the eastern two thirds; the low end to the west is a wing of six floors
  const s = (t: number): V2 => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], e = (t: number): V2 => [D[0] + (C[0] - D[0]) * t, D[1] + (C[1] - D[1]) * t], tower: V2[] = [s(0.2), B, C, e(0.1)];
  for (const f of k.faces(tower)) {
    const l = f.len; f.glass(0, l, FOOT, H, -0.12, { nu: Math.round(l / 1.45), nv: n * 2, col: BLUE, line: 0.025 });
    for (let j = 0; j <= n; j++) { const y = FOOT + j * h; f.box('metal', 0, l, y, y + 1.75, -0.12, 0.3, L(WHITE, 1.45, 0.88)); k.detail(() => { f.box('metal', 0, l, y + 1.75, y + 1.84, 0.1, 0.5, L(rgb(160, 168, 174))), f.box('metal', 0, l, y - 0.08, y, 0, 0.36, L(rgb(110, 120, 128))); }); }
    f.box('metal', 0, l, H, H + 2.6, -0.5, 0.25, L(shade(WHITE, 0.96), 1.45, 1.3)); k.detail(() => { for (let u = 0; u <= l; u += 1.45) f.box('metal', u - 0.03, u + 0.03, FOOT, H, -0.1, 0.05, L(rgb(84, 106, 126))); });
    if (l > 40) f.letters('hapjeong_dam', f.n[1] < 0 ? 8 : l - 8, H - 0.5, 2.6, { col: rgb(44, 84, 128), d: 0.3, t: 0.25, day: 0.1, night: 1.7 });
  }
  // the machine house stands over the roof at the west end under a flat lid; the deck for landing
  const m = inset([s(0.22), s(0.56), e(0.5), e(0.13)], 2.4); for (const f of k.faces(m)) f.rect('metal', 0, f.len, H, H + 7.2, 0, L(rgb(176, 180, 182), 2.2, 1.2)), k.detail(() => { for (let y = H + 3; y < H + 6.6; y += 0.5) f.box('metal', 1, f.len - 1, y, y + 0.16, 0, 0.16, L(rgb(140, 146, 150))); }); const lid = inset(m, -2.2); k.ring('metal', lid, H + 7.2, H + 7.9, L(WHITE, 2, 0)), k.cap('metal', lid, H + 7.9, L(shade(WHITE, 0.9))), k.cap('metal', lid, H + 7.2, L(shade(WHITE, 0.8)), true);
  k.cap('conc', tower, H + 0.6, L(rgb(114, 118, 114))); pad(k, [-1240, 896], 5.6, H + 2.8, 0.22, true, rgb(96, 128, 108)); k.detail(() => crane(k, -1252, H + 0.6, 886, [0.2, -0.98], 8, 10));
  // the foot: one skin of mirror blue with thin joints, a dark slot under the bands; the ground floor behind piers
  for (const f of k.faces(ring)) {
    const l = f.len, lo = f.a[0] < -1280 && f.b[0] < -1280; const top = lo ? FOOT - 7 : FOOT - 1.4;
    curtain(f, 0, l, 7.6, top, 0, { w: 1.45, h: 2, col: BLUE, fin: [0.05, 0.06], rail: [0.05, 0.05], finCol: rgb(70, 98, 124) }); if (!lo) f.rect('metal', 0, l, FOOT - 1.4, FOOT, -0.3, L(rgb(44, 52, 60), 1.45, 0));
    if (l < 12) { f.glass(0, l, 0.1, 7.6, 0, { nu: Math.max(1, Math.round(l / 1.5)), nv: 3, col: DEEP }); continue; }
    const q = Math.round(l / 7.2), w = l / q, road = f.n[1] > 0.5; for (let i = 0; i <= q; i++) f.box('stone', Math.max(0, i * w - 0.5), Math.min(l, i * w + 0.5), -0.5, 7.6, -0.7, 0.2, L(rgb(150, 150, 146), 1, 0.95)); f.box('metal', 0, l, 6.6, 7.7, -0.6, 0.3, L(WHITE, 2, 0));
    if (road) { const a = Math.floor(q / 2) * w + 0.5, b = a + w * 2 - 1; hall(f, a, b, 0.05, 6.6, { d: -0.8, deep: 9, floor: rgb(156, 152, 144), wall: rgb(170, 160, 142), ceil: rgb(206, 202, 194), lights: 'lines', col: rgb(80, 88, 94), pane: 1.7, bars: [4.2], turn: [(a + b) / 2], doors: [(a + b) / 2 - 3, (a + b) / 2 + 3], people: 5, lifts: 3, gates: 4, seats: [a + 2.4], seed: 3100 }); canopy(f, a, b, 4.6, 4, rgb(150, 156, 160), { d: 0.2 }); f.letters('hapjeong_dam', (a + b) / 2, 5, 0.8, { col: rgb(226, 228, 226), d: 4.24, t: 0.1, day: 0.15, night: 1.6 }); for (let i = 0; i < q; i++) { const u = i * w + 0.5, v = (i + 1) * w - 0.5; if (u > a - 1 && v < b + 1) continue; if (i % 3 === 1) fitOut(k, f, u, v, 0.05, 4.2, -0.6, [i < 3 ? 'bank' : 'cafe'], 3110 + i); else f.glass(u, v, 0.1, 4.2, -0.6, { nu: 4, nv: 2, col: DEEP, use: 2 }); f.glass(u, v, 4.2, 6.6, -0.6, { nu: 4, nv: 1, col: DEEP }); k.detail(() => { f.box('metal', u, v, 4.1, 4.3, -0.65, -0.45, L(DARK)); for (let t = 0; t <= 4; t++) f.box('metal', u + ((v - u) * t) / 4 - 0.03, u + ((v - u) * t) / 4 + 0.03, 0, 4.2, -0.65, -0.52, L(DARK)); }); } k.detail(() => { f.wash(1, l - 1, 6.5, 1, 0.22, rgb(96, 92, 80)); camera(f, a - 2, 4.4, 0.2); }); }
    else for (let i = 0; i < q; i++) { const u = i * w + 0.5, v = (i + 1) * w - 0.5; if (i % 4 === 2) f.rect('metal', u, v, 0, 4.4, -0.4, L(rgb(140, 144, 146), 0, 0.16)), f.rect('stone', u, v, 4.4, 6.6, -0.5, L(rgb(140, 140, 136), 1.2, 0.6)); else if (i % 4 === 0 && l > 40) fitOut(k, f, u, v, 0.05, 4.2, -0.6, ['office'], 3130 + i), f.glass(u, v, 4.2, 6.6, -0.6, { nu: 4, nv: 1, col: DEEP }); else f.glass(u, v, 0.1, 6.6, -0.6, { nu: 4, nv: 3, col: DEEP }); k.detail(() => { if (i % 4 === 2) meters(f, v - 1, 1.2, 2, -0.3); f.wash(u, v, 6.4, 1.4, -0.3, rgb(66, 62, 54)); }); }
  }
  k.cap('conc', ring, FOOT - 0.3, L(rgb(112, 118, 108))); k.cap('conc', [A, s(0.2), e(0.1), D, E], FOOT - 7, L(rgb(110, 124, 96)));
  // the forecourt on the road: slabs, two beds of pines, seats, posts, bicycles
  const f = new Face(k, D, C); paving(k, [f.xz(1, 0.3), f.xz(f.len - 1, 0.3), f.xz(f.len - 1, 5.5), f.xz(1, 5.5)], rgb(150, 148, 142), 1); bed(k, [f.xz(3, 2.6), f.xz(18, 2.6), f.xz(18, 4.6), f.xz(3, 4.6)], { seed: 3150, h: 0.5, pines: [6, 5.2, 6.6], dense: 0.9 }), bed(k, [f.xz(46, 2.6), f.xz(61, 2.6), f.xz(61, 4.6), f.xz(46, 4.6)], { seed: 3151, h: 0.5, pines: [5.4, 6.2], dense: 0.9 });
  k.detail(() => { bench(k, f.xz(22, 3), f.xz(24.6, 3)), bench(k, f.xz(39, 3), f.xz(41.6, 3)), racks(k, f.xz(63, 3), f.xz(63.8, 3), 2), bollards(k, f.xz(26, 5.3), f.xz(38, 5.3), 7, 0.08, 0.85, true); for (const u of [20, 44]) { const c = f.xz(u, 4.8); post(k, c[0], c[1], 5, 0.3); } const c = f.xz(33, 3.4); guest(k, c[0], 0.03, c[1], 2.2, false, rgb(56, 60, 72), rgb(26, 22, 20), 0.3); });
}

/** The dark stone house by the river road: five floors of glass in a frame that rises over a terrace on its roof, nine floors behind it under a black head. Measured against the corners in the photograph of 2023. */
export function terraceHouse(k: Kit) {
  const SE: V2 = [-128.35, 1387.2], SW: V2 = [-173.25, 1394.75], NW: V2 = [-174.9, 1377.4], NE: V2 = [-125.2, 1373.85], BR = rgb(74, 62, 54), GL = rgb(66, 86, 100), SL = rgb(190, 194, 196), LOW = 27.3, HIGH = 44.3, tS = 0.5;
  const sAt = (t: number): V2 => [SE[0] + (SW[0] - SE[0]) * t, SE[1] + (SW[1] - SE[1]) * t], nAt = (t: number): V2 => [NE[0] + (NW[0] - NE[0]) * t, NE[1] + (NW[1] - NE[1]) * t], st = L(BR, 1.3, 0.62);
  const S = new Face(k, SW, SE), E = new Face(k, SE, NE), SL0 = S.len, sj = SL0 * (1 - tS), EW = E.len;
  const rib = (f: Face, u0: number, u1: number, y0: number, y1: number, fl: number, d = 0.1) => { const n = Math.round((y1 - y0) / fl), h = (y1 - y0) / n; f.glass(u0, u1, y0, y1, d - 0.06, { nu: Math.max(1, Math.round((u1 - u0) / 1.5)), nv: n * 2, col: GL, line: 0.03 }); for (let j = 0; j <= n; j++) for (const e of [0, 0.35, 0.7]) if (y0 + j * h + e <= y1 + 0.01) f.box('metal', u0, u1, y0 + j * h + e - 0.05, y0 + j * h + e + 0.05, d - 0.06, d + 0.1, L(e ? rgb(150, 164, 172) : SL)); };
  // the low part: east end
  E.wall('stone', 0, EW, -1, 11.6, [{ u0: 1.1, u1: EW - 2.6, y0: 7.3, y1: 10.3 }], st); E.glass(1.1, EW - 2.6, 7.3, 10.3, -0.25, { nu: 5, nv: 1, col: GL, use: 2 }); E.reveal('stone', { u0: 1.1, u1: EW - 2.6, y0: 7.3, y1: 10.3 }, 0.25, st);
  rib(E, 0, EW - 3.9, 11.6, 22, 5.2); E.box('metal', -0.1, EW - 3.8, 22, 22.5, -0.2, 0.35, L(SL)); E.box('metal', EW - 3.95, EW - 3.75, 11.5, 22.4, 0, 0.35, L(SL)); E.box('metal', -0.1, EW - 3.8, 11.4, 11.65, -0.1, 0.35, L(SL));
  E.wall('stone', EW - 3.9, EW, 11.6, LOW, [{ u0: EW - 2.5, u1: EW - 1.3, y0: 8, y1: 21.5 }], st), E.rect('stone', EW - 2.6, EW, -1, 11.6, 0.005, st), E.glass(EW - 2.5, EW - 1.3, 7.3, 21.5, 0.02, { nu: 1, nv: 9, col: rgb(44, 88, 132), line: 0.05 }); E.box('stone', EW - 0.15, EW + 0.35, -1, LOW + 0.4, -1, 0.55, L(shade(BR, 0.85), 0, 0.62));
  // the two big signs on the glass, lit panels of film behind it
  for (const [y, id, h] of [[18.1, 'hapjeong_audio2', 0.95], [12.9, 'hapjeong_bath', 1.2]] as const) E.box('metal', 1.6, EW - 5.6, y - 0.6, y + 2.2, 0.06, 0.12, L(rgb(196, 200, 200))), E.letters(id, (EW - 4) / 2, y + 0.3, h, { col: rgb(58, 92, 138), d: 0.13, t: 0.06, day: 0.1, night: 1.5, fit: 6.4 }); E.letters('hapjeong_audio', (EW - 3.8) / 2, 23, 1.35, { col: rgb(84, 122, 88), d: 0.1, t: 0.2, day: 0.15, night: 1.8, fit: 8.6 });
  // the long side to the river: stone foot with a strip of windows, then glass to the terrace
  S.wall('stone', 0, SL0, -1, 11.6, [{ u0: sj + 1, u1: SL0 - 1.2, y0: 7.3, y1: 10.3 }, { u0: 3, u1: sj - 1, y0: 5, y1: 8 }], st); for (const h of [{ u0: sj + 1, u1: SL0 - 1.2, y0: 7.3, y1: 10.3 }, { u0: 3, u1: sj - 1, y0: 5, y1: 8 }]) S.glass(h.u0, h.u1, h.y0, h.y1, -0.25, { nu: Math.round((h.u1 - h.u0) / 1.6), nv: 1, col: GL }), S.reveal('stone', h, 0.25, st);
  rib(S, sj, SL0, 11.6, 22, 3.5), S.box('metal', sj, SL0 + 0.1, 22, 22.5, -0.2, 0.35, L(SL)), rib(S, 0, sj, 11.6, HIGH - 5.6, 3.45);
  // the frame over the terrace: a beam of stone on slim posts all along the edge, glass rails under it
  const fr = (f: Face, u0: number, u1: number) => { f.box('stone', u0, u1, LOW - 1.5, LOW, -1.9, 0.35, L(BR, 1.3, 0), true); k.detail(() => { f.pane(u0, u1, 22.5, 24, 0.1, 0.1, 1), f.box('metal', u0, u1, 23.96, 24.04, 0.06, 0.14, L(STEEL)); }); for (let u = u0 + 0.5; u < u1; u += 4.6) { const c = f.xz(u, -0.7); k.tube('metal', c[0], c[1], 0.17, 22, LOW - 1.5, L(rgb(186, 190, 192)), 10); } };
  fr(S, sj, SL0), fr(E, 0, EW - 3.9); const deck: V2[] = [SE, sAt(tS), nAt(tS), NE]; k.cap('conc', deck, 22, L(rgb(136, 104, 78), 0.16, 0)); k.detail(() => { for (let i = 0; i < 3; i++) { const c = S.xz(SL0 - 4 - i * 5.4, -4); k.box('metal', c[0], 22.7, c[1], 0.6, 0.05, 0.6, 0.2, L(rgb(150, 120, 90))), k.box('metal', c[0], 22, c[1], 0.05, 0.7, 0.05, 0, L(DARK)); const p = S.xz(SL0 - 4.9 - i * 5.4, -4); guest(k, p[0], 22.44, p[1], i * 2, true, [rgb(70, 78, 92), rgb(160, 140, 118), rgb(96, 72, 66)][i], rgb(28, 24, 22), 0.3); } for (let i = 0; i < 9; i++) { const c = E.xz(1 + i * 1.1, -1.2); k.shrub(c[0], 22, c[1], 0.5, 3200 + i); } });
  // north side: stone, slits; the service door and the way to the cars
  const N = new Face(k, NE, NW), NL = N.len; N.rect('stone', 0, NL * 0.5, -1, LOW, 0, st), N.rect('stone', NL * 0.5, NL, -1, HIGH, 0, st); for (let j = 0; j < 9; j++) { const y = 2 + j * 4.4; if (y > 22) N.glass(NL * 0.56, NL - 3, y, y + 1.9, 0.02, { nu: 10, nv: 1, col: GL }); else N.glass(4, NL - 4, y, y + 1.9, 0.02, { nu: 26, nv: 1, col: GL }); } k.detail(() => { N.box('metal', 6, 12, 0, 3.6, 0, 0.1, L(rgb(140, 142, 142), 0, 0.16)), hall(N, 16, 24, 0.05, 3.4, { d: 0.12, deep: 5, doors: [20], lifts: 2, gates: 0, desk: NaN, people: 2, floor: rgb(140, 134, 124), wall: rgb(150, 136, 114), ceil: rgb(200, 196, 188), lights: 'discs', col: rgb(56, 54, 52), seed: 3210 }), canopy(N, 15.4, 24.6, 3.5, 2, BR, { d: 0.1 }), N.letters('hapjeong_audio', 20, 3.95, 0.5, { col: rgb(206, 208, 200), d: 2.14, t: 0.06, day: 0.15, night: 1.5 }), meters(N, 28, 1.2, 3, 0), N.box('metal', 32, 37, 2.2, 4, 0, 0.14, L(DARK)), N.wash(1, NL - 1, 0, 5, 0.05, rgb(70, 60, 46)), camera(N, 14, 3.4, 0.05); });
  // the high part: its east side over the terrace has glass and a black head, a lid that runs out to the north
  const X = new Face(k, sAt(tS), nAt(tS)), XW = X.len; X.rect('stone', 0, XW, 22, HIGH, 0, st); rib(X, 0.3, XW * 0.62, 22.6, HIGH - 5.8, 3.45, 0.14); X.box('metal', XW * 0.62 - 0.1, XW * 0.62 + 0.1, 22.5, HIGH - 5.7, 0, 0.35, L(SL)); S.rect('stone', 0, sj, HIGH - 5.6, HIGH, 0.05, L(shade(BR, 0.8), 1.3, 0.62)), S.letters('hapjeong_audio', sj * 0.55, HIGH - 4, 1.5, { col: rgb(84, 122, 88), d: 0.1, t: 0.2, day: 0.12, night: 1.7 }); for (const f of [X, S]) { const a = f === S ? 0 : 0, b = f === S ? sj : XW; f.box('stone', a, b, HIGH - 0.6, HIGH, -0.5, 0.4, L(shade(BR, 0.85), 1.3, 0)); }
  const Wt = new Face(k, NW, SW); Wt.rect('stone', 0, Wt.len, -1, HIGH, 0, st); Wt.glass(3, 7, 4, HIGH - 7, 0.02, { nu: 3, nv: 20, col: GL }); const hi: V2[] = [sAt(tS), SW, NW, nAt(tS)]; k.cap('conc', hi, HIGH - 0.8, L(rgb(110, 110, 106))); X.box('stone', XW * 0.72, XW + 1.4, HIGH, HIGH + 0.7, -3, 1.3, L(shade(BR, 0.8), 1.3, 0), true); k.detail(() => { for (let i = 0; i < 5; i++) { const c = S.xz(4 + i * 3.2, -5); k.box('metal', c[0], HIGH - 0.8, c[1], 1, 1.7, 1, 0.16, L(rgb(186, 188, 186))); } });
  // between it and the road: a strip of trees behind the sound barrier
  k.detail(() => { for (let i = 0; i < 9; i++) { const c = S.xz(3 + i * 5, 1.6); k.shrub(c[0], -0.1, c[1], 1, 3230 + i); } });
}
