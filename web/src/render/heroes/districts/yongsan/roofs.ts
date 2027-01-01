// What stands over 용산역's tracks behind the two fronts: the car decks and the big pale blocks of the mall, its roof garden under a
// curved wall of glass, the football pitches on the roof, the cinemas' blocks with their blue bands, the blue gallery along the
// tracks. Laid out from a satellite picture of 2026-01-01 (roofs moved back by their height) and aerials of 2024 and 2026
// (docs/districts/yongsan.md 8). The great hall below is the station's (stations/yongsan.json).
import { Face, rng, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { tree } from '../itaewon/extras';
import { land, P, P3, slab, sq, W } from './land';
import { DARK, hedge, L, louvres, people, plant, poster, railing, rgb, shops, SOOT, STEEL } from './parts';
import { parasol } from './steps';

const WARM = L(183, 179, 168, 3, 1.2), PALE = L(188, 189, 185, 2.4, 1.2), CONC = L(158, 156, 148, 4, 0), COPE = L(166, 168, 167), ROOF = L(128, 130, 128, 0, 0), BLUE = L(58, 84, 116, 3, 0), SEDUM = L(126, 104, 78), GREYROOF = L(142, 146, 148, 0.9, 0), NAVY = rgb(38, 66, 98);
const box = (k: Kit, s0: number, t0: number, s1: number, t1: number, y0: number, y1: number, l: Look, top: Look = ROOF, bottom = false) => slab(k, 'metal', s0, t0, s1, t1, y0, y1, l, bottom, top);
/** Four walls of a block, its cap a little out of them. */
const coped = (k: Kit, s0: number, t0: number, s1: number, t1: number, y: number) => { for (const f of k.faces(sq(s0, t0, s1, t1))) f.box('metal', -0.15, f.len + 0.15, y - 0.5, y + 0.45, -0.35, 0.2, COPE, true); };
const bands = (k: Kit, f: Face, ys: [number, number][], l = BLUE) => { void k; for (const [a, b] of ys) f.box('metal', 0, f.len, a, b, 0, 0.1, l); };

/** Open car decks: a parapet at each level, darkness, piers and parked cars behind. */
function decks(k: Kit, f: Face, y0: number, n: number, h: number, seed: number) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const y = y0 + i * h;
    f.box('conc', 0, f.len, y, y + 1.25, -0.3, 0.1, CONC, true), f.rect('conc', 0, f.len, y + 1.25, y + h, -3.4, L(44, 44, 43));
    k.detail(() => {
      for (let u = 4; u < f.len - 1; u += 8.1) f.box('conc', u - 0.35, u + 0.35, y + 1.2, y + h, -1.1, -0.45, L(140, 138, 131));
      for (let u = 6; u < f.len - 4; u += 2.7) if (R() < 0.5) f.box('metal', u, u + 1.9, y + 0.6, y + 1.72, -2.9, -1, { col: [rgb(150, 152, 152), rgb(52, 54, 58), rgb(180, 180, 176), rgb(74, 82, 96)][Math.floor(R() * 4)], aux: [0, 0, 0] });
      for (let u = 5; u < f.len - 2; u += 6) { const p = f.at(u, y + h - 0.12, -2.2); k.box('lamp', p[0], p[1], p[2], 0.7, 0.07, 0.1, Math.atan2(-f.t[1], f.t[0]), { col: rgb(214, 226, 232) }, true); }
    });
  }
}
/** One football pitch in its cage. */
function pitch(k: Kit, s0: number, t0: number, s1: number, t1: number, y: number, c: RGB) {
  const g: Look = { col: c, aux: [0, 0, 0] }, line = L(206, 208, 198), W0 = s1 - s0, L0 = t1 - t0, lng = L0 > W0;
  k.cap('conc', sq(s0, t0, s1, t1), y + 0.06, g);
  const strip = (a: number, b: number, c2: number, d: number) => k.cap('conc', sq(a, b, c2, d), y + 0.075, line);
  strip(s0 + 0.8, t0 + 0.8, s1 - 0.8, t0 + 0.92), strip(s0 + 0.8, t1 - 0.92, s1 - 0.8, t1 - 0.8), strip(s0 + 0.8, t0 + 0.9, s0 + 0.92, t1 - 0.9), strip(s1 - 0.92, t0 + 0.9, s1 - 0.8, t1 - 0.9);
  if (lng) strip(s0 + 0.9, (t0 + t1) / 2 - 0.06, s1 - 0.9, (t0 + t1) / 2 + 0.06); else strip((s0 + s1) / 2 - 0.06, t0 + 0.9, (s0 + s1) / 2 + 0.06, t1 - 0.9);
  k.detail(() => {
    const m: V2 = [(s0 + s1) / 2, (t0 + t1) / 2], n = 18, h = 6, wh = L(196, 199, 197), at = (s: number, v: number, t: number) => P3(s, y + v, t);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, q = (e: number, r: number) => P3(m[0] + Math.cos(e) * r, y + 0.08, m[1] + Math.sin(e) * r); k.quad('conc', q(a, 2.6), q(b, 2.6), q(b, 2.72), q(a, 2.72), line); }
    for (const e of [0, 1]) for (const half of [1.5]) {
      const A = lng ? [[m[0] - half, e ? t1 - 0.9 : t0 + 0.9], [m[0] + half, e ? t1 - 0.9 : t0 + 0.9]] : [[e ? s1 - 0.9 : s0 + 0.9, m[1] - half], [e ? s1 - 0.9 : s0 + 0.9, m[1] + half]];
      for (const [s, t] of A) k.bar('metal', at(s, 0, t), at(s, 2, t), 0.1, 0.1, wh); k.bar('metal', at(A[0][0], 2, A[0][1]), at(A[1][0], 2, A[1][1]), 0.1, 0.1, wh);
    }
    // the cage: posts, rails, wires across the top; the net itself is a faint sheet
    const ns = Math.max(1, Math.round(W0 / 4.5)), nt = Math.max(1, Math.round(L0 / 4.5)), ring: [number, number][] = [];
    for (let i = 0; i <= ns; i++) ring.push([s0 + (W0 * i) / ns, t0], [s0 + (W0 * i) / ns, t1]), k.bar('metal', at(s0 + (W0 * i) / ns, h, t0), at(s0 + (W0 * i) / ns, h, t1), 0.05, 0.05, wh);
    for (let i = 0; i <= nt; i++) ring.push([s0, t0 + (L0 * i) / nt], [s1, t0 + (L0 * i) / nt]), k.bar('metal', at(s0, h, t0 + (L0 * i) / nt), at(s1, h, t0 + (L0 * i) / nt), 0.05, 0.05, wh);
    for (const [s, t] of ring) k.bar('metal', at(s, 0, t), at(s, h, t), 0.09, 0.09, wh);
    for (const v of [1.1, 3.5]) for (const [a, b, c2, d] of [[s0, t0, s1, t0], [s1, t0, s1, t1], [s1, t1, s0, t1], [s0, t1, s0, t0]]) k.bar('metal', at(a, v, b), at(c2, v, d), 0.05, 0.05, wh);
    for (const f of k.faces(sq(s0, t0, s1, t1))) f.rect('pane', 0, f.len, y + 0.1, y + h, 0, { col: [1, 1, 1], aux: [0.03, 0.1, 0] });
    for (const [s, t] of [[s0, t0], [s1, t1]]) { k.bar('metal', at(s, 0, t), at(s, 9, t), 0.14, 0.14, wh); const p = at(s, 9, t); k.box('metal', p[0], p[1], p[2], 0.5, 0.4, 0.16, 0.7, DARK, true); k.box('lamp', p[0], p[1] - 0.05, p[2], 0.4, 0.05, 0.14, 0.7, { col: rgb(238, 242, 240) }, true); }
  });
}

/** South of the hall: car decks, the block over them, six pitches round a brown court, sunken lights, stair heads. */
export function south(k: Kit) {
  const y = 38;
  // --- the decks: three sides, over the tracks on piers, and a belt of them round the block's foot
  for (const [f, s] of [[W(k, -190, 33.4, -118, 33.4), 1], [W(k, -190, -78.2, -190, 33.4), 2], [W(k, -118.2, -78.2, -190, -78.2), 3]] as const) decks(k, f, 9.2, 4, 3.05, s);
  k.cap('conc', sq(-190, -78.2, -118, 33.4), 9.2, L(92, 92, 89, 8, 8), true);
  for (const a of [sq(-190, -78.2, -177, 33.4), sq(-177, 30, -118, 33.4)]) k.cap('conc', a, 21.4, L(118, 118, 113, 6, 0));
  for (const f of [W(k, -190, 33.4, -118, 33.4), W(k, -190, -78.2, -190, 33.4)]) f.box('conc', 0, f.len, 21.4, 22.5, -0.3, 0.1, CONC, true);
  k.detail(() => {
    // the cars' way along the edge: bays painted, a few cars, lamps on the parapet; lamps under the lowest deck
    for (let t = -70; t < 28; t += 5.6) { k.cap('conc', sq(-189, t, -184.4, t + 0.12), 21.42, L(196, 196, 188)); if ((t * 7) % 5 > 1.5) slab(k, 'metal', -188.8, t + 0.6, -184.8, t + 2.4, 21.6, 22.9, [L(176, 178, 176), L(58, 60, 64), L(96, 104, 116)][Math.abs(Math.round(t)) % 3]); }
    for (let s = -184; s < -120; s += 9) for (let t = -70; t < 30; t += 16) { const p = P(s, t); k.box('lamp', p[0], 9.1, p[1], 1.2, 0.08, 0.12, 0.74, { col: rgb(206, 220, 226) }, true); }
    for (let s = -186; s < -118; s += 16) { const f = W(k, s, -76, s, 32); f.box('conc', 0, f.len, 8.2, 9.2, -0.4, 0.4, L(104, 103, 99), true); }
  });
  // --- the block
  const b: [number, number, number, number] = [-177, -84, -92, 30];
  for (const f of k.faces(sq(...b))) {
    const sw = f.n[0] * -0.7388 + f.n[1] * 0.674 > 0.7, nw = f.n[0] * -0.674 + f.n[1] * -0.7388 > 0.7;
    f.rect('metal', 0, f.len, nw ? 9 : 12.5, y, 0, WARM);
    if (sw) { for (const q of [23.4, 25.5, 27.6]) louvres(f, 3, f.len - 9, q, q + 1.1, 0.04, 0.34, L(108, 108, 103), 6, L(40, 40, 40)); poster(f, 'yongsan_fair', 7, 15, 29.4, 36.6, 0.3); f.box('metal', f.len - 8, f.len - 3, 12.5, 40.5, 0, 1.6, PALE); }
    if (nw) { bands(k, f, [[17.5, 19], [23.4, 25], [30, 31.4]]); f.letters('yongsan_rail', 15, 33, 2, { col: rgb(40, 52, 78), t: 0.25, day: 0.05, night: 0.9 }), f.letters('yongsan_mall', 27.5, 33, 2, { col: rgb(40, 52, 78), t: 0.25, day: 0.05, night: 0.9 }); k.detail(() => louvres(f, 50, 78, 26, 29, 0.05, 0.5, L(150, 152, 150), 5)); }
  }
  k.cap('conc', sq(...b), y, L(138, 126, 110, 2.4, 2.4)), coped(k, ...b, y + 0.8);
  for (const f of k.faces(sq(...b))) f.rect('metal', 0, f.len, y, y + 0.8, 0, WARM);
  const g = rgb(70, 92, 60), g2 = rgb(82, 102, 70), brown = rgb(104, 88, 62);
  pitch(k, -175, -70, -159, -30, y, brown), pitch(k, -157, -80, -124, -62, y, g), pitch(k, -138, -58, -121, -26, y, g2), pitch(k, -175, -16, -157, 26, y, g2), pitch(k, -154, 4, -121, 24, y, g), pitch(k, -114, -62, -97, -20, y, g), pitch(k, -114, -10, -97, 28, y, rgb(62, 84, 56));
  // the court between them: two dark light wells, boxes of plant, pots, benches
  for (const [s0, t0, s1, t1] of [[-152, -44, -143, -33], [-151, -22, -141, -12]]) { slab(k, 'metal', s0, t0, s1, t1, y, y + 1.1, L(70, 72, 74, 1, 0), false, L(30, 32, 36, 1.5, 1.5)); }
  slab(k, 'metal', -140, -20, -133, -12, y, y + 3, PALE, false), slab(k, 'metal', -119, -82, -108, -70, y, y + 4, PALE, false), slab(k, 'metal', -95.5, -80, -92.5, -40, y, y + 2.6, WARM, false);
  plant(k, sq(-119, -24, -116, 26), y, 61, 5), plant(k, sq(-122, -82, -98, -66), y, 62, 7);
  k.detail(() => {
    for (let i = 0; i < 9; i++) { const p = P(-139 + (i % 3) * 6, -8 + Math.floor(i / 3) * 4.2); k.box('conc', p[0], y, p[1], 0.7, 0.7, 0.7, 0.74, L(104, 88, 72)), k.shrub(p[0], y + 0.65, p[1], 0.75, 300 + i); }
    for (const t of [-76, -60, -40]) tree(k, ...xyz(-94, y, t), 3.4, 320 + t, 1.3);
    people(k, [[...P(-146, -6), 1], [...P(-145, -5), 4], [...P(-165, -45), 2], [...P(-162, -52), 5], [...P(-170, 8), 1], [...P(-163, 14), 3], [...P(-140, 14), 0.4], [...P(-132, 11), 2.8], [...P(-130, -42), 5]], y + 0.08);
    railing(k, [P(-176.4, -83.4), P(-92.6, -83.4)], y + 0.8, 1);
  });
  // the stair tower at the south corner
  slab(k, 'metal', -189, 33.4, -181, 42, -0.5, 27, PALE, false); const q = W(k, -189, 42, -181, 42); for (let i = 0; i < 6; i++) q.glass(2.2, 5.8, 2 + i * 4.1, 4.9 + i * 4.1, 0.06, { nu: 3, nv: 1, col: NAVY, line: 0.05, use: 0 });
}
const xyz = (s: number, y: number, t: number): [number, number, number] => { const p = P(s, t); return [p[0], y, p[1]]; };

/** The roof garden: a court of lawn, timber and low trees under a curved glass wall, a red frame across its far end, a planted bank to the hall's glass. */
export function garden(k: Kit) {
  const y = 23.5, n = 16, A: V2[] = Array.from({ length: n + 1 }, (_, i) => { const a = ((118 + (124 * i) / n) * Math.PI) / 180; return [-52 + Math.cos(a) * 36, -15 + Math.sin(a) * 36]; });
  const pts = (q: V2[]) => q.map((p) => P(...p));
  k.cap('stone', pts([[-69, 41], ...A, [-69, -62], [-38, -62], [-38, 38.25], [-54.1, 38.25], [-54.1, 41]]), y, L(172, 164, 150, 1.8, 0.45));
  // --- the glass wall: panes between white lines, leaning out a little, a belt of shops under a dark eave at its foot, slats of panels on top
  const top = 42.5, lean = (p: V2, e: number): V2 => { const d = Math.hypot(p[0] + 52, p[1] + 15); return [p[0] + ((p[0] + 52) / d) * e, p[1] + ((p[1] + 15) / d) * e]; };
  const wall: V2[] = [[-69, 34], ...A, [-69, -62]];
  for (let i = 0; i + 1 < wall.length; i++) {
    const a = wall[i], b = wall[i + 1], f = new Face(k, P(...a), P(...b)), flat = i === 0 || i === wall.length - 2;
    const c = P(...lean(b, flat ? 0 : 1.4)), d = P(...lean(a, flat ? 0 : 1.4)), nu = Math.max(2, Math.round(f.len / 1.7)), e0 = i * 7;
    k.quad('glass', f.at(0, y + 4.2, 0), f.at(f.len, y + 4.2, 0), [c[0], top, c[1]], [d[0], top, d[1]], { col: rgb(104, 128, 128), aux: [0.016, 0.026, 0] }, [[e0, 0], [e0 + nu, 0], [e0 + nu, 13], [e0, 13]]);
    f.box('metal', 0, f.len, y + 3.3, y + 4.2, 0, 2, L(54, 50, 46), true);
    if (i % 3 === 1) shops(k, f, 0.1, f.len - 0.1, y + 0.05, y + 3.3, 0.02, ['cafe', 'bakery', 'cafe'], 900 + i); else { f.glass(0, f.len, y + 0.05, y + 3.3, 0.02, { nu, nv: 1, col: rgb(60, 66, 66), line: 0.04, use: 2 }); }
    // the slats over its head
    const o = P(...lean(b, flat ? -2 : -1.9)), q = P(...lean(a, flat ? -2 : -1.9)), v = P(...lean(b, 2.4)), w = P(...lean(a, 2.4)), pv = L(52, 62, 76, 0.9, 0.6);
    k.quad('metal', [o[0], top + 1.9, o[1]], [q[0], top + 1.9, q[1]], [w[0], top + 3.4, w[1]], [v[0], top + 3.4, v[1]], pv), k.quad('metal', [v[0], top + 3.3, v[1]], [w[0], top + 3.3, w[1]], [q[0], top + 1.8, q[1]], [o[0], top + 1.8, o[1]], L(120, 122, 122, 1.2, 0));
    k.detail(() => { k.bar('metal', [c[0], top, c[1]], [o[0], top + 1.85, o[1]], 0.18, 0.18, STEEL), k.bar('metal', [c[0], top, c[1]], [v[0], top + 3.3, v[1]], 0.18, 0.18, STEEL); });
  }
  k.cap('metal', pts([[-92, 34], [-69, 34], ...A.map((p) => lean(p, 1.4)), [-69, -62], [-92, -62]]), top, GREYROOF);
  for (const f of [W(k, -92, 34, -69, 34), W(k, -92, -62, -92, 34)]) f.rect('metal', 0, f.len, f.len > 30 ? 38 : y, top, 0, PALE);
  coped(k, -91, -30, -71.5, 20, top + 1.4), slab(k, 'metal', -91, -30, -89.5, 20, top, top + 1.2, PALE, false);
  // --- the red frame: three storeys of it with blue glass between, a pale canopy, its roof; over the hall it bridges
  const f = W(k, -69, -62, 17, -62), red = L(142, 52, 48, 0, 0), h = 4.55, bay = f.len / 16;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 16; j++) {
    const y0 = y + 0.5 + i * h, u = j * bay; if (i === 0 && j > 5) continue;
    if (i === 2 || (i + j) % 3) f.glass(u + 0.5, u + bay - 0.5, y0 + 0.9, y0 + h - 0.3, -0.35, { nu: 3, nv: 1, col: i === 2 ? rgb(62, 110, 150) : rgb(58, 78, 92), line: 0.04, use: 2, dark: false }); else f.rect('metal', u + 0.5, u + bay - 0.5, y0 + 0.9, y0 + h - 0.3, -0.35, PALE);
    f.rect('metal', u, u + bay, y0 - 0.1, y0 + 0.9, 0, red), f.rect('metal', u, u + 0.5, y0 + 0.9, y0 + h, 0, red), f.rect('metal', u + bay - 0.5, u + bay, y0 + 0.9, y0 + h, 0, red), f.rect('metal', u + 0.5, u + bay - 0.5, y0 + h - 0.35, y0 + h, 0, red);
  }
  slab(k, 'metal', -69, -87.5, 17.4, -62.4, 28.2, 38.2, PALE, true, GREYROOF), slab(k, 'metal', -69, -87.5, -38, -62.4, y, 28.2, PALE, false);
  f.box('metal', -0.5, f.len + 0.3, 37.7, 38.7, -0.4, 1.9, L(196, 196, 190, 3, 0), true);
  plant(k, sq(-60, -84, -20, -68), 38.2, 71, 8);
  k.detail(() => { for (let i = 0; i < 9; i++) slab(k, 'metal', -30 + i * 4.6, -80, -26.4 + i * 4.6, -72, 38.5, 38.7, L(46, 58, 78, 1, 1.6)); });
  // --- the court: a curved walk of timber with parasols, two six-sided beds, lawn, broad timber steps, the slat wall and pots to the hall's glass
  k.cap('conc', pts([...A.slice(1, -1).map((p) => lean(p, -2.1)), ...A.slice(1, -1).reverse().map((p) => lean(p, -6.4))]), y + 0.03, L(128, 102, 82, 0, 0.18));
  const lawn = [[-66, 22], [-58, 26], [-50, 14], [-46, 2], [-50, -10], [-56, -22], [-66, -32], [-72, -24], [-69, -8], [-71, 6]] as V2[];
  k.cap('conc', pts(lawn), y + 0.05, { col: rgb(84, 106, 56), aux: [0, 0, 0] });
  const bed = (c: V2, r: number, seed: number, m: number, lng = 1) => {
    const ring = [0, 1, 2, 3, 4, 5].map((i): V2 => [c[0] + Math.cos(i * 1.047 + 0.3) * r, c[1] + Math.sin(i * 1.047 + 0.3) * r * lng]), R = rng(seed);
    k.block('metal', pts(ring), y, y + 0.75, L(108, 74, 54, 0, 0.16), false, L(74, 78, 50));
    for (let i = 0; i < 2; i++) { const a = i * 3 + 0.8; tree(k, ...xyz(c[0] + Math.cos(a) * r * 0.45, y + 0.7, c[1] + Math.sin(a) * r * 0.45 * lng), 4.6 + i, seed + i, 1.8); }
    k.detail(() => { for (let i = 0; i < m; i++) { const a = i * 2.4, q = r * 0.78 * Math.sqrt((i + 0.5) / m), p = xyz(c[0] + Math.cos(a) * q, y + 0.68, c[1] + Math.sin(a) * q * lng); if (i % 3 === 1) tree(k, ...p, 3.2 + R() * 1.5, seed * 3 + i, 1.15); else k.shrub(...p, 0.55 + R() * 0.35, seed + i); } });
  };
  bed([-52.5, 17], 6.4, 510, 9, 1.25), bed([-61.5, -6], 3.9, 540, 6), bed([-57, -34], 4.6, 560, 7, 1.2);
  for (let i = 0; i < 6; i++) slab(k, 'metal', -52 + i * 1.5, -50 + i * 0.4, -39.4, -30 - i * 0.6, y + i * 0.38, y + (i + 1) * 0.38, L(108, 88, 74, 0, 0.14), false);
  const e = W(k, -38, 34, -38, -62); e.rect('metal', 0, e.len, 22.6, y + 0.9, 0, L(104, 82, 64, 0.14, 0)), k.cap('conc', sq(-42.5, -28, -38, 34), y + 0.9, { col: rgb(84, 104, 56), aux: [0, 0, 0] }), W(k, -42.5, 34, -42.5, -28).rect('metal', 0, 0.01, y, y + 0.9, 0, WARM), W(k, -42.5, -28, -42.5, 34).rect('metal', 0, 62, y, y + 0.9, 0, L(116, 90, 68, 0.16, 0));
  k.detail(() => {
    for (let i = 2; i < n - 1; i++) { const p = lean([(A[i][0] + A[i + 1][0]) / 2, (A[i][1] + A[i + 1][1]) / 2], -4.3); parasol(k, P(...p), y + 0.03); }
    for (let i = 0; i < 9; i++) { const p = P(-39.6, 30 - i * 6.6); k.box('metal', p[0], y + 0.9, p[1], 0.55, 0.7, 0.55, 0.74, L(50, 52, 54)), tree(k, p[0], y + 1.55, p[1], 2.1, 600 + i, 0.8); }
    railing(k, [P(-38.3, 34), P(-38.3, -62)], y + 0.9, 1.1);
    // the red gates at the near end, over the walk to the link
    for (const [s, t] of [[-61.8, 33.4], [-47, 35.6]]) { const g = W(k, s - 4.5, t, s + 4.5, t), r = L(150, 46, 44); for (const u of [0.3, 3.2, 5.9, 8.7]) g.box('metal', u - 0.16, u + 0.16, y, y + 3.4, -0.2, 0.2, r, true); g.box('metal', -0.2, 9.2, y + 2.9, y + 3.3, -0.25, 0.25, r, true), g.box('metal', -0.5, 9.5, y + 3.6, y + 4, -0.35, 0.35, r, true); }
    people(k, [[...P(-64, 8), 1], [...P(-63, 9), 4], [...P(-55, -2), 2], [...P(-70, -18), 5], [...P(-66, 30), 0.5], [...P(-52, 32), 3], [...P(-47, -22), 1.2], [...P(-60, -46), 2.6], [...P(-75, 2), 0.2], [...P(-79, -14), 1.7]], y + 0.06);
  });
  for (const f2 of [W(k, -69, 41, -54.2, 41)]) railing(k, [f2.xz(0), f2.xz(f2.len)], y, 1.2);
}

/** North of the hall: the cinemas and the living shops, blocks of several heights with blue bands. */
export function north(k: Kit) {
  const B: [number, number, number, number, number, number][] = [[17.4, -42, 62, 33, 12.5, 47], [62, -42, 98.4, 33, 12.5, 43.5], [17.4, -88, 98.4, -42, 12.5, 45], [98.4, -88, 160, 31, 9.2, 36.5]];
  B.forEach(([a, b, c, d, y0, y1], i) => {
    const wl = i === 3 ? PALE : WARM, sq4 = sq(a, b, c, d); k.cap('metal', sq4, y1, i % 2 ? GREYROOF : ROOF), k.cap('metal', sq4, y0, wl, true), coped(k, a, b, c, d, y1);
    for (const f of k.faces(sq4)) {
      // (the first one's wall towards the eastern block: open where the lobby of glass goes into the cinema's hall, mallin.ts)
      const way = i === 0 && f.n[0] * 0.674 + f.n[1] * 0.7388 > 0.7, h = { u0: 1.2, u1: 13, y0: 33.4, y1: 36.25 };
      f.wall('metal', 0, f.len, y0, y1, way ? [h] : [], wl);
      if (way) bands(k, f.part(13.4, f.len), [[33.4, 35.2]]), bands(k, f, [[24, 25.6], [39, 40.2]]); else bands(k, f, i === 3 ? [[14, 15.4], [20, 21.2]] : [[24, 25.6], [33.4, 35.2], [39, 40.2]]);
    }
  });
  // the lobby of glass between it, the terrace on the eastern block and the long hall behind the drum
  const gb: [number, number, number, number] = [17.5, 33, 30.7, 46.3], dz = { u0: 5.2, u1: 9.2, y0: 33.4, y1: 36.25 }, zg = rgb(64, 96, 116); k.cap('metal', sq(...gb), 38.6, L(126, 128, 122)), k.cap('metal', sq(17.5, 33, 30.7, 40), 32.9, WARM, true);
  { const q = W(k, 17.5, 46.3, 30.7, 46.3), e = W(k, 30.7, 46.3, 30.7, 33), w = W(k, 17.5, 33, 17.5, 38.3); for (const [g, u, v] of [[q, 0, 5.2], [q, 9.2, 13.2], [e, 0, 13.3], [w, 0, 5.3]] as [Face, number, number][]) g.glass(u, v, 33.4, 38.2, 0, { nu: Math.max(1, Math.round((v - u) / 2)), nv: 2, col: zg, line: 0.04, use: 2, dark: false }); q.glass(5.2, 9.2, 36.25, 38.2, 0, { nu: 2, nv: 1, col: zg, line: 0.04, use: 2 }); for (const g of [q, e, w]) g.box('metal', 0, g.len, 38.1, 38.9, -0.3, 0.3, COPE, true), g.rect('metal', 0, g.len, 32.9, 33.4, 0, COPE); k.detail(() => q.frame(dz, 0, 0.12, 0.14, DARK)); }
  // (towards the hall's roof a white wall with a screen and the names; towards the road, glass and louvres)
  const f = W(k, 17.4, -88, 17.4, 33); f.letters('yongsan_czv', 100, 42.4, 1.8, { col: rgb(176, 44, 42), t: 0.25, day: 0.1 }); poster(f, 'yongsan_screen', 82, 91, 27, 33, 0.25);
  const g = W(k, 160, 31, 160, -88); for (let i = 0; i < 3; i++) louvres(g, 8 + i * 34, 34 + i * 34, 26, 31, 0.05, 0.6, L(132, 134, 132), 6);
  decks(k, W(k, 98.4, 31.2, 160, 31.2), 9.2, 3, 3.1, 7), decks(k, W(k, 160.2, 31, 160.2, -88), 9.2, 3, 3.1, 8);
  // --- roofs: ribbed sheet with a ridge, sedum beds, white risers, the walk between with its striped lights
  const ridge = (s0: number, t0: number, s1: number, t1: number, y: number, h: number) => { const m = (t0 + t1) / 2, l = L(150, 155, 158, 0.55, 0); slab(k, 'metal', s0, t0, s1, t1, y, y + 1, PALE, false, l); k.quad('metal', P3(s0, y + 1.02, t1), P3(s1, y + 1.02, t1), P3(s1, y + 1 + h, m), P3(s0, y + 1 + h, m), l), k.quad('metal', P3(s1, y + 1.02, t0), P3(s0, y + 1.02, t0), P3(s0, y + 1 + h, m), P3(s1, y + 1 + h, m), l); k.tri('metal', P3(s0, y + 1, t0), P3(s0, y + 1, t1), P3(s0, y + 1 + h, m), PALE), k.tri('metal', P3(s1, y + 1, t1), P3(s1, y + 1, t0), P3(s1, y + 1 + h, m), PALE); };
  ridge(100.5, -84, 147, -28, 36.5, 1.6), ridge(101, -22, 148, 28, 36.5, 3), ridge(66, 4, 95, 31, 43.5, 1.4), ridge(70, -38, 94, -8, 43.5, 1);
  for (const [a, b, c, d, y] of [[38, 8, 59, 31, 47], [72, -84, 94, -66, 45], [66, -62, 84, -46, 45], [20, -82, 32, -66, 45]]) k.cap('conc', sq(a, b, c, d), y + 0.25, SEDUM), coped(k, a, b, c, d, y + 0.35);
  slab(k, 'metal', 40, -36, 60, -4, 47, 50.4, PALE, false, L(118, 124, 120)), slab(k, 'metal', 47, -24, 52, -18, 50.4, 52, PALE, false);
  slab(k, 'metal', 98.6, -60, 104, -30, 36.5, 46, PALE, false), slab(k, 'metal', 148, -70, 158, -30, 36.5, 40, PALE, false);
  k.cap('stone', sq(27, -86, 36, 33), 47.02, L(178, 166, 158, 1.2, 1.2));
  k.detail(() => {
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) slab(k, 'metal', 28.4 + j * 1.7, -38 + i * 7.6, 29.3 + j * 1.7, -35.4 + i * 7.6, 47.02, 47.35, L(206, 208, 204), false);
    for (let i = 0; i < 6; i++) { const p = P(50 + (i % 3) * 3, -30 + Math.floor(i / 3) * 14); k.tube('metal', p[0], p[1], 0.9, 50.4, 51.5, STEEL, 12); }
    for (const t of [-34, -12, 10]) { const q = P(108 + t * 0.3, t); k.box('metal', q[0], 38, q[1], 1, 1.4, 1, 0.74, L(170, 172, 170, 1, 0.7)); }
  });
  plant(k, sq(150, -66, 157, 26), 36.5, 81, 9), plant(k, sq(36, -62, 64, -46), 45, 82, 8);
  // the white box with the station's name in blue, the dark box with the mall's
  slab(k, 'metal', 44, 24, 60, 29, 47, 53.5, L(202, 204, 201, 1.5, 1), false); const s = W(k, 44, 29, 60, 29); s.letters('yongsan_stn', 8, 50, 2.3, { col: rgb(38, 84, 146), t: 0.2, day: 0.08, night: 1 }), s.letters('yongsan_stn_en', 8, 48.7, 0.72, { col: rgb(38, 84, 146), t: 0.1, day: 0.08, night: 1 });
  slab(k, 'metal', 20, -87, 38, -81, 45, 55, L(52, 56, 62, 3, 1.6), false); for (const b of [W(k, 20, -81, 38, -81), W(k, 38, -87, 20, -87)]) b.letters('yongsan_rail', 9, 50.6, 2, { col: rgb(222, 224, 224), t: 0.25, day: 0.14, night: 1.1 }), b.letters('yongsan_mall', 9, 47, 2, { col: rgb(222, 224, 224), t: 0.25, day: 0.14, night: 1.1 });
}

/** Along the tracks' far side: the white wall of the mall, the blue gallery hung from it on struts, the net of the footbridge to the hotels. */
export function west(k: Kit) {
  const f = W(k, 62, -88.2, -118, -88.2), blue = L(38, 72, 104, 3, 0), L0 = f.len;
  for (const [u, v, y0, y1] of [[0, 44, 7.8, 12.5], [110, L0, 7.8, 38]] as const) f.rect('metal', u, v, y0, y1, 0.02, PALE);
  // (the hall's own end: its wall from outside, open where the footbridge comes in)
  f.wall('metal', 44, 110, 7.8, 28.2, [{ u0: 44.5, u1: 50.2, y0: 8.6, y1: 13 }], PALE, 0.02);
  bands(k, f.part(44, 110), [[17, 18.4], [24, 25.4]]), bands(k, f.part(110, L0), [[17, 18.4], [24, 25.4], [31, 32.2]]);
  k.detail(() => { const g = f.part(112, L0 - 2); g.letters('yongsan_m1', 24, 27, 3, { col: rgb(176, 138, 46), t: 0.2, day: 0.08 }), g.letters('yongsan_m2', 28, 27, 3, { col: rgb(176, 138, 46), t: 0.2, day: 0.08 }), g.letters('yongsan_m3', 32, 27, 3, { col: rgb(176, 138, 46), t: 0.2, day: 0.08 }); });
  // what breaks it up in the aerial of 2024: a run of windows under the roof, louvres, stair strips, two banners, pipes
  f.glass(52, 104, 32.8, 35.6, 0.06, { nu: 26, nv: 2, col: rgb(74, 96, 112), line: 0.05, use: 2, dark: false }), f.glass(118, 138, 33.4, 36, 0.06, { nu: 10, nv: 1, col: rgb(74, 96, 112), line: 0.05, use: 2, dark: false });
  for (const [u, v, a, b] of [[150, 168, 26.4, 30], [142, 148, 8.4, 36], [56, 70, 26.6, 30.4]]) louvres(f, u, v, a, b, 0.06, 0.55, L(150, 152, 150), 4);
  for (const u of [113, 139.5]) f.box('metal', u - 1.6, u + 1.6, 7.8, 38.4, 0, 0.9, WARM), k.detail(() => { for (let i = 0; i < 6; i++) f.glass(u - 0.7, u + 0.7, 12 + i * 4.3, 14.4 + i * 4.3, 0.93, { nu: 1, nv: 2, col: NAVY, line: 0.04, use: 0 }); });
  poster(f, 'yongsan_dopa', 76, 81, 19.6, 30.6, 0.3), poster(f, 'yongsan_fair', 94, 98.6, 20, 29.6, 0.3);
  k.detail(() => { for (const u of [60, 90, 126, 158]) k.bar('metal', f.at(u, 8, 0.12), f.at(u, 37, 0.12), 0.16, 0.16, L(150, 152, 150)); });
  // the gallery: a sloping blue box of two levels, a strip of window, V struts of steel under white panels
  const d = 4.6, y0 = 10.6, y1 = 15.4;
  f.box('metal', 6, 160, y0, y0 + 1.2, 0, d, blue, true), f.glass(6, 160, y0 + 1.2, y1 - 1.2, d - 0.06, { nu: 64, nv: 1, col: NAVY, line: 0.05, use: 3 }), f.box('metal', 6, 160, y1 - 1.2, y1, 0, d + 0.25, blue, true), f.box('metal', 5.8, 6.2, y0, y1, 0, d, blue), f.box('metal', 159.8, 160.2, y0, y1, 0, d, blue);
  for (let i = 0; i < 18; i++) { const u = 10 + i * 8.6; f.rect('metal', u - 2.6, u + 2.6, 7, y0, 0.08, PALE); k.detail(() => { for (const e of [-3.2, 3.2]) k.bar('metal', f.at(u, 7.3, 0.2), f.at(u + e, y0, d - 0.4), 0.24, 0.24, L(44, 74, 104)); k.bar('metal', f.at(u, 7.2, 0), f.at(u, 7.2, d - 1), 0.3, 0.3, STEEL); }); }
  // --- the net of white steel round the footbridge (its deck, walls and piers: render/skyway.ts)
  const a: V2 = [3431.6, 2975], b: V2 = [3359.6, 2850.6], len = Math.hypot(b[0] - a[0], b[1] - a[1]), t: V2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], m: V2 = [-t[1], t[0]], R = 4.1, N = 26, M = 8, wh = L(204, 207, 206), lift = 1;
  const q = (i: number, j: number): V3 => { const u = (len * i) / N, g = (j / M) * 6.2832 + (i % 2 ? Math.PI / M : 0), y = lift + 8.7 - (2.1 * i) / N + 1.5 + Math.sin(g) * R * 0.86, e = Math.cos(g) * R; return [a[0] + t[0] * u + m[0] * e, y, a[1] + t[1] * u + m[1] * e]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { k.bar('metal', q(i, j), q(i + 1, j), 0.16, 0.16, wh), k.bar('metal', q(i, j), q(i + 1, i % 2 ? j + 1 : j - 1), 0.16, 0.16, wh); if (i % 2 === 0) k.detail(() => k.bar('metal', q(i, j), q(i, j + 1), 0.12, 0.12, wh)); }
  k.detail(() => { for (let i = 1; i < N; i += 2) { const p = q(i, 6); k.box('lamp', p[0], p[1] + 0.2, p[2], 0.3, 0.08, 0.3, 0, { col: rgb(214, 228, 236) }, true); } });
  void SOOT; void hedge; void land; void rng;
}
