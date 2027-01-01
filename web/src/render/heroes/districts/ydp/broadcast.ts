// 선유도역 둘레: the home shopping broadcaster's head office, a slab of blue glass over a tall glass hall with striped walls curling
// inside it, and the twin work towers of 당산 on their shared foot (docs/districts/ydp.md section 7).
import { disc, guest, I } from '../../indoors';
import { fitOut, type Trade } from '../../trades';
import { Face, rgb, shade, type Kit, type RGB, type V2 } from '../../kit';
import { bed, bench, bollards, camera, canopy, crane, hall, paving, post, racks } from '../yeouido/street';
import { curtain, pad, tree } from '../yeouido/blocks';
import { Plan, roofKit } from '../yeouido/parts';
import { DARK, L, PALE, STEEL } from './parts';
import { meters } from './fittings';

const BLUE = rgb(38, 54, 72), NIGHTBLUE = rgb(24, 32, 46), WHITE = rgb(194, 197, 198), LINE = rgb(64, 84, 104);

/** One floor after another of blue panes with two dark lines and a pale one between, as the broadcaster's are. */
function slab(f: Face, y0: number, y1: number, fl: number, col: RGB = BLUE) {
  const n = Math.round((y1 - y0) / fl), h = (y1 - y0) / n; f.glass(0, f.len, y0, y1, 0, { nu: Math.max(1, Math.round(f.len / 1.35)), nv: n * 2, col, line: 0.022 });
  for (let j = 0; j <= n; j++) { f.box('metal', 0, f.len, y0 + j * h - 0.05, y0 + j * h + 0.07, 0, 0.14, L(rgb(36, 46, 60))); if (j < n) f.box('metal', 0, f.len, y0 + j * h + 0.72, y0 + j * h + 0.8, 0, 0.1, L(rgb(36, 46, 60))), f.rect('metal', 0, f.len, y0 + j * h + 0.1, y0 + j * h + 0.68, 0.035, L(shade(LINE, 1.05))); }
  f.k.detail(() => { for (let i = 0, m = Math.round(f.len / 1.35); i <= m; i++) f.box('metal', (i * f.len) / m - 0.025, (i * f.len) / m + 0.025, y0, y1, 0, 0.09, L(rgb(70, 92, 114))); });
}
export function homeShop(k: Kit) {
  // u from the corner of the two streets along the north-east side, v into the block
  const p = new Plan(k, [-2838.55, 2188.6], [-2893.9, 2153.7]), U = 65.4, V = -54.2, at = (u: number, v: number) => p.xz(u, v), q = (u0: number, u1: number, v0: number, v1: number): V2[] => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  const H = 79, LOW = 66, FOOT = 14.5, tall = q(13, 55, -10, -32), low = q(13, 55, -33.5, -45), slot = q(13.9, 54, -31.9, -33.6);
  for (const f of k.faces(tall)) {
    slab(f, FOOT, H - 8.2, 3.72); const big = f.len > 30;
    // the head: a dark screen of small squares with the name in red
    f.rect('metal', 0, f.len, H - 8.2, H, 0.05, L(NIGHTBLUE, 1.35, 1.35)); f.box('metal', 0, f.len, H - 0.3, H + 0.2, -0.5, 0.2, L(rgb(70, 92, 114)));
    for (let i = 0; i < 26; i++) { const s = Math.sin(i * 77.1 + f.len) * 43758.5, r = s - Math.floor(s), e = i % 2 ? r * 0.16 : 1 - r * 0.16; f.rect('metal', e * (f.len - 1.3), e * (f.len - 1.3) + 1.25, H - 8.1 + (i % 6) * 1.35, H - 6.85 + (i % 6) * 1.35, 0.07, L(i % 3 ? rgb(66, 88, 112) : rgb(104, 124, 142))); }
    f.letters('ydp_shopping', f.len / 2, H - 6.6, big ? 5 : 3.9, { col: rgb(190, 46, 42), d: 0.1, t: 0.35, day: 0.2, night: 1.9, fit: big ? 30 : 17.5 });
    if (big) f.box('metal', f.len * 0.72, f.len + 0.2, H - 15, H - 13.8, 0, 1.3, L(rgb(44, 54, 66))), k.detail(() => f.box('metal', f.len * 0.72, f.len + 0.2, H - 13.8, H - 12.8, 1.2, 1.26, L(rgb(90, 104, 116), 0.12, 0)));
  }
  for (const f of k.faces(low)) slab(f, FOOT, LOW, 3.72), f.box('metal', 0, f.len, LOW, LOW + 1.1, -0.2, 0.12, L(rgb(60, 78, 96), 1.35, 0));
  for (const f of k.faces(slot)) if (f.len < 4) { f.rect('metal', 0, f.len, FOOT, LOW + 5, 0, L(rgb(36, 42, 50), 0, 0.6)); k.detail(() => { for (let y = FOOT + 1; y < LOW; y += 0.9) f.box('metal', 0, f.len, y, y + 0.12, 0, 0.12, L(rgb(84, 98, 110))); }); }
  // roofs: the ring, the machines, the brown garden on the lower one
  k.cap('conc', tall, H - 1.2, L(rgb(108, 112, 108))), pad(k, at(33, -20), 7, H - 0.3, p.yaw, true, rgb(84, 128, 96)), roofKit(p, 46, 54, -30, -12, H - 1.2, 5); k.cap('conc', low, LOW, L(rgb(126, 100, 70)));
  k.detail(() => { for (let i = 0; i < 11; i++) { const c = at(16 + i * 3.5, -40 - (i % 3)); k.shrub(c[0], LOW, c[1], 1.1, 500 + i); } crane(k, ...([at(16, -26)[0], H - 1.2, at(16, -26)[1]] as [number, number, number]), [0.84, 0.54], 8, 9); });
  // the foot: the hall along the street to the south-east, one storey of glass fourteen metres high, leaning steel posts behind it
  const foot = q(0.6, U, -0.6, V), HF: Face[] = k.faces(foot);
  const front = new Face(k, at(0.6, V + 0.6), at(0.6, -0.6)), side = new Face(k, at(0.6, -0.6), at(U, -0.6)), FL = front.len;
  const inner = (f: Face, u0: number, u1: number, seed: number, doors: number[], people: number) => hall(f, u0, u1, 0.1, FOOT - 1.4, { deep: 11.5, d: 0, floor: rgb(176, 168, 156), wall: rgb(212, 196, 164), ceil: rgb(196, 190, 176), lights: 'lines', col: rgb(70, 78, 86), pane: 2.35, bars: [4.3, 8.6], doors, people, lifts: 0, gates: 0, desk: NaN, seats: [u0 + 6, u0 + 20], seed });
  inner(front, 0.1, FL, 511, [13, 37], 9);
  // the striped wall: white and red boards that curl out from the back, a stair in red up its side
  const S = (u: number) => { const t = (u - 12) / 26; return 9.8 - 4.6 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, t)))); };
  for (let j = 0; j < 9; j++) { const y = 2.4 + j * 1.1, red = j % 3 === 1, N = 12; for (let i = 0; i < N; i++) { const a = 12 + (26 * i) / N, b = 12 + (26 * (i + 1)) / N, l = red ? I(rgb(158, 50, 42), 6, 0.1) : I(rgb(214, 208, 196), 6, 0.12); k.quad('inn', front.at(a, y, -S(a)), front.at(b, y, -S(b)), front.at(b, y + (red ? 0.6 : 0.78), -S(b)), front.at(a, y + (red ? 0.6 : 0.78), -S(a)), l); } }
  k.detail(() => {
    for (let i = 0; i < 24; i++) front.box('inn', 38 + i * 0.34, 38.36 + i * 0.34, 0.1 + i * 0.18, 0.28 + i * 0.18, -8.4, -6.2, I(rgb(186, 178, 166), 6)); front.box('inn', 38, 46.4, 4.3, 4.8, -8.5, -8.3, I(rgb(158, 50, 42), 6, 0.1)); front.box('inn', 42, FL - 0.3, 4.4, 5.1, -11, -5.6, I(rgb(170, 54, 46), 6, 0.1));
    for (let i = 0; i < 4; i++) { const g = front.at(44 + i * 1.9, 5.1, -6.6 - (i % 2)); guest(k, g[0], g[1], g[2], i * 1.7, false, [rgb(52, 56, 66), rgb(178, 168, 150), rgb(92, 66, 60), rgb(70, 86, 98)][i], rgb(26, 22, 20), 6); }
    for (let u = 1.5; u < FL; u += 3.1) for (const d of [-2, -5, -8]) disc(k, front.at(u, FOOT - 1.45, d), 0.13, I(rgb(255, 238, 206), 4, 4), 6);
  });
  for (const f of [front, side]) f.box('metal', f === side ? 0 : 0, f === side ? 9 : FL, FOOT - 1.4, FOOT, -0.3, 0.06, L(rgb(58, 92, 116), 2.35, 0)), f.box('metal', -0.1, f === side ? 9 : FL + 0.1, FOOT, FOOT + 0.25, -0.5, 0.2, L(rgb(120, 136, 148)));
  front.letters('ydp_onair', FL - 9, FOOT - 1.15, 0.85, { col: rgb(190, 46, 42), d: 0.08, t: 0.08, day: 0.2, night: 1.8 });
  // round the corner nine metres more of it, then the studios: a long white block with one big window
  curtain(side, 0, 9, 0.1, FOOT - 1.4, 0, { w: 1.8, h: 2.1, col: rgb(60, 84, 96), fin: [0.06, 0.1], rail: [0.06, 0.08], finCol: rgb(70, 78, 86), use: 3 });
  side.rect('metal', 9, U - 0.6, 5, FOOT + 1.6, 0.05, L(WHITE, 2.4, 1.2)); side.box('metal', 9, U - 0.6, FOOT + 1.6, FOOT + 1.9, -0.5, 0.12, L(shade(WHITE, 0.8)));
  side.box('metal', 16, 31, 6.4, 13.4, 0.05, 0.4, L(rgb(70, 90, 110), 2, 0)); side.glass(16.3, 30.7, 6.7, 13.1, 0.42, { nu: 8, nv: 3, col: BLUE }); side.glass(9, U - 0.6, 3.5, 5, -0.15, { nu: 30, nv: 1, col: NIGHTBLUE });
  for (const [a, b, x] of [[9.4, 15, 'lou'], [15.6, 22, 'lou'], [22.6, 30, 'sh'], [30.6, 38, 'sh'], [38.6, 44, 'of'], [44.6, 56, 'sh'], [56.6, 64, 'of']] as const) { if (x === 'of') fitOut(k, side, a, b, 0.05, 3.5, -0.2, ['office'], 520 + Math.round(a)); else { side.rect('metal', a, b, 0, 3.5, -0.2, L(x === 'sh' ? rgb(146, 150, 152) : rgb(130, 96, 72), 0, x === 'sh' ? 0.16 : 0.1)); if (x === 'sh') k.detail(() => { side.box('metal', a, b, 3.2, 3.5, -0.2, 0.1, L(DARK)), side.box('metal', a + 0.2, a + 0.5, 0, 0.9, 0.2, 0.5, L(rgb(176, 152, 72))); }); } side.box('metal', a - 0.5, a, 0, 3.5, -0.3, 0.06, L(WHITE, 0, 1.2)); }
  // the two sides behind: bands of glass and white sheet; the lobby of the offices under a leaning white plane with a tall pine in a tray
  for (const f of HF) { if (f.n[0] > 0.3 && f.n[1] > 0.1 || f.n[1] < -0.5) continue; const back = f.n[0] < -0.5 && f.n[1] < 0.3; f.rect('metal', 0, f.len, 5, FOOT, 0, L(WHITE, 2.4, 1.2)); f.glass(1, f.len - 1, 7, 12.4, 0.03, { nu: Math.round(f.len / 1.5), nv: 3, col: BLUE });
    if (back) { f.rect('metal', 0, f.len, 0, 5, 0, L(rgb(128, 132, 134), 1.2, 1.2)); k.detail(() => { f.box('metal', 6, 12, 0.1, 4.2, 0, 0.1, L(rgb(150, 154, 154), 0, 0.16)), f.box('metal', 15, 16.1, 0, 2.2, 0, 0.08, L(rgb(96, 98, 100))), meters(f, 20, 1.1, 3, 0), f.box('metal', 24, 29, 2.6, 4.2, 0, 0.15, L(DARK)); }); }
    else { hall(f, 8, f.len - 14, 0.05, 5, { d: -2.4, deep: 8, floor: rgb(160, 160, 158), wall: rgb(176, 176, 172), ceil: rgb(150, 150, 148), lights: 'discs', col: rgb(50, 54, 58), pane: 2, bars: [3.3], doors: [16, 24], people: 5, lifts: 3, gates: 4, desk: 36, seed: 531 }); k.quad('metal', f.at(8, 5, -2.4), f.at(f.len - 14, 5, -2.4), f.at(f.len - 14, 5.4, 4.6), f.at(8, 5.4, 4.6), L(rgb(196, 192, 184), 2, 1)); k.quad('metal', f.at(f.len - 14, 5.4, 4.6), f.at(8, 5.4, 4.6), f.at(8, 7.6, 0), f.at(f.len - 14, 7.6, 0), L(WHITE, 2, 1)); k.quad('metal', f.at(f.len - 14, 0, 0.4), f.at(f.len - 13.4, 0, -0.5), f.at(f.len - 10, 7, 0), f.at(f.len - 14, 5.4, 4.6), L(WHITE, 1.2, 1.2)); k.quad('metal', f.at(f.len - 13.4, 0, -0.5), f.at(f.len - 14, 0, 0.4), f.at(f.len - 14, 5.4, 4.6), f.at(f.len - 10, 7, 0), L(rgb(176, 172, 164), 1.2, 1.2)); for (const [a, b] of [[0, 8], [f.len - 13.4, f.len]]) f.rect('metal', a, b, 0, 5, 0, L(WHITE, 2.4, 1.2)); k.detail(() => { for (let u = 10; u < f.len - 15; u += 3) disc(k, f.at(u, 5.1, 1), 0.16, I(rgb(255, 240, 214), 0.3, 3.4), 8); }); } }
  k.cap('conc', foot, FOOT, L(rgb(128, 132, 128)));
  k.detail(() => { for (const [u, v] of [[6, -20], [60, -20], [60, -40]]) { const c = at(u, v); k.box('metal', c[0], FOOT, c[1], 1.6, 1.8, 2.4, p.yaw, L(rgb(186, 188, 186))); } front.wash(1, FL - 1, FOOT, 9, 0.05, rgb(66, 84, 100)); camera(front, FL - 1, 4, 0.05); camera(side, 12, 4.6, 0.1); });
  // the walk before the hall: slabs, a low roof at the crossing of the lane, trees, posts, bicycles, drums of steel for umbrellas
  const g = front; paving(k, [g.xz(0, 0.1), g.xz(FL, 0.1), g.xz(FL, 7), g.xz(0, 7)], rgb(150, 150, 148), 1.2); for (let i = 0; i < 5; i++) { const c = g.xz(6 + i * 10.4, 5.4); tree(k, c[0], c[1], 6.4, 540 + i, { props: i === 2 }); k.detail(() => k.box('metal', c[0], 0.03, c[1], 0.75, 0.03, 0.75, 0.3, L(rgb(74, 76, 78), 0.12, 0))); }
  canopy(g, 3, 15, 3.2, 3.4, rgb(120, 126, 130), { d: 0.1, posts: true });
  k.detail(() => { bollards(k, g.xz(1, 6.8), g.xz(FL, 6.8), 16); racks(k, g.xz(30, 5), g.xz(36, 5), 7); for (const u of [FL - 8, FL - 4.6]) { const c = g.xz(u, 3.2); k.tube('metal', c[0], c[1], 1.15, 0, 1.5, L(rgb(168, 170, 170), 0.2, 0.3), 18); } for (const u of [19, 47]) { const c = g.xz(u, 6); post(k, c[0], c[1], 5.6, 1); } bench(k, g.xz(24, 4.4), g.xz(26.4, 4.4), { wood: true }); });
  const r = new Face(k, at(U, V + 0.6), at(0.6, V + 0.6)); bed(k, [r.xz(FL - 2, 8), r.xz(FL + 5, 8), r.xz(FL + 5, 10.5), r.xz(FL - 2, 10.5)], { seed: 551, h: 0.6, col: PALE, pines: [4.4], dense: 0.5 });
}

/** The twin work towers of 당산: nineteen and twenty floors, half of each face clear blue glass and half banded with white; the foot of four floors runs between them. */
export function twinWorks(k: Kit) {
  const W: V2[] = [[-2457.1, 2905.3], [-2440.7, 2879.4], [-2408.6, 2899.6], [-2418.2, 2914.7], [-2411.8, 2918.7], [-2420.6, 2932.5], [-2424.5, 2938.5], [-2461.6, 2915.3]], E: V2[] = [[-2366.7, 2974.6], [-2398.7, 2954.4], [-2386.3, 2934.8], [-2369.1, 2907.8], [-2337, 2928], [-2342.1, 2936]], FOOT: V2[] = [[-2443.7, 2876.4], [-2391.75, 2917.75], [-2381.75, 2904.1], [-2337.15, 2935.95], [-2343.85, 2945.2], [-2339.4, 2947.45], [-2363.45, 2979.75], [-2368.45, 2977.15], [-2371.05, 2981.5], [-2459.35, 2913], [-2452.65, 2904.9], [-2461.05, 2899.2]];
  const y0 = 15.6, GL = rgb(48, 64, 74), G2 = rgb(36, 48, 56);
  for (const [ring, H, seed] of [[W, 76, 1], [E, 79.5, 2]] as const) {
    for (const f of k.faces(ring)) {
      const n = Math.round((H - y0) / 3.86), h = (H - y0) / n, l = f.len, big = l > 24, a = big ? l * (seed % 2 ? 0.44 : 0.5) : 0, cut = f.n[1] > 0.4 ? [0, a] : [l - a, l];
      // clear glass over one part, its rails thin; over the other each floor has a deep white band and a shallow ribbon
      const [c0, c1] = big ? cut : [0, 0], b0 = big && cut[0] === 0 ? c1 : 0, b1 = big && cut[0] !== 0 ? c0 : l;
      if (big) curtain(f, c0, c1, y0, H, 0.05, { w: 1.4, h: h / 3, col: GL, fin: [0.05, 0.09], rail: [0.05, 0.07], finCol: rgb(78, 108, 122) });
      f.glass(b0, b1, y0, H, -0.1, { nu: Math.max(1, Math.round((b1 - b0) / 1.4)), nv: n * 2, col: G2, line: 0.025 }); for (let j = 0; j <= n; j++) { const y = y0 + j * h; f.box('metal', b0, b1, Math.max(y0, y - 0.55), Math.min(H, y + 0.62), -0.1, 0.16, L(WHITE, 1.4, 0)), k.detail(() => f.box('metal', b0, b1, y + 0.62, y + 0.7, 0.1, 0.34, L(rgb(170, 176, 178)))); }
      // where they meet, a dark slot of louvres on the sides that look at each other
      if (big && f.n[0] * (seed % 2 ? 1 : -1) > 0.3) { const m = cut[0] === 0 ? c1 : c0; f.box('metal', m - 1.6, m + 1.6, y0, H, 0.05, 0.3, L(rgb(64, 60, 58), 0, 0.5)); }
      f.box('metal', 0, l, H, H + 2.2, -0.35, 0.1, L(rgb(120, 140, 150), 1.4, 1.1)); f.box('metal', -0.06, l + 0.06, H + 2.2, H + 2.4, -0.5, 0.18, L(WHITE));
      if (big && Math.abs(f.n[1]) > 0.4) f.letters('ydp_twin', (c0 + c1) / 2, H - 4.2, 2.1, { col: rgb(206, 208, 206), d: 0.2, t: 0.2, day: 0.1, night: 1.6 });
    }
    const c = ring.reduce((a, q) => [a[0] + q[0] / ring.length, a[1] + q[1] / ring.length] as V2, [0, 0] as V2); k.cap('conc', ring, H, L(rgb(122, 100, 78))); pad(k, c, 5.4, H + 1, 0.56, true, rgb(104, 150, 116)); k.detail(() => { for (let i = 0; i < 5; i++) k.box('metal', c[0] + 7 - i * 0.9, H, c[1] - 9 + i * 2.1, 0.8, 1.6, 0.9, 0.56, L(rgb(186, 188, 186))); });
  }
  // the foot
  const trades: Trade[] = ['cafe', 'bank', 'market', 'office', 'bakery', 'beauty'], nm = ['ydp_bankold', 'ydp_t1', 'ydp_t2', null, 'ydp_t3', 'ydp_t4'] as const; let z = 0;
  for (const f of k.faces(FOOT)) {
    const l = f.len, n = Math.max(1, Math.round(l / 7)), w = l / n;
    f.glass(0, l, 5.2, 14.6, -0.15, { nu: Math.max(1, Math.round(l / 1.45)), nv: 6, col: G2 }); for (const y of [5, 8.6, 12.2]) f.box('metal', 0, l, y - 0.45, y + 0.5, -0.15, 0.3, L(WHITE, 1.45, 0)); f.box('metal', 0, l, 14.5, 16, -0.3, 0.3, L(WHITE, 1.45, 0.75));
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - 0.4), Math.min(l, i * w + 0.4), -0.4, 4.6, -0.8, 0.12, L(rgb(132, 130, 126), 0.8, 0.9));
    for (let i = 0; i < n; i++, z++) { const a = i * w + 0.4, b = (i + 1) * w - 0.4, m = (a + b) / 2; if (l < 6) { f.rect('stone', a, b, -0.4, 4.6, -0.2, L(rgb(120, 118, 114), 0.9, 0.6)); continue; }
      if (i === (n >> 1) && l > 70) { hall(f, a, b, 0.05, 4.5, { d: -2, deep: 8, doors: [m], people: 2, lifts: 2, gates: 0, desk: NaN, lights: 'discs', col: rgb(70, 78, 84), floor: rgb(150, 148, 142), wall: rgb(170, 160, 142), ceil: rgb(206, 204, 198), seed: 560 + z }); canopy(f, a, b, 4.1, 2.6, rgb(120, 126, 130), { d: 0.15 }); f.letters('ydp_twin', m, 4.5, 0.42, { col: rgb(226, 226, 222), d: 2.8, t: 0.06, day: 0.15, night: 1.5 }); continue; }
      if (z % 17) { f.glass(a, b, 0.1, 3.5, -0.5, { nu: 4, nv: 1, col: G2, use: 2 }); } else fitOut(k, f, a, b, 0.05, 3.5, -0.5, [trades[z % 6]], 570 + z); f.box('metal', a, b, 3.5, 4.5, -0.55, 0, L([rgb(56, 60, 66), rgb(54, 76, 104), rgb(128, 74, 52), rgb(168, 164, 152)][z % 4], 3, 0));
      k.detail(() => { for (let e = 0; e <= 3; e++) f.box('metal', a + ((b - a) * e) / 3 - 0.03, a + ((b - a) * e) / 3 + 0.03, 0, 3.5, -0.55, -0.42, L(DARK)); f.box('metal', a, b, 0, 0.1, -0.55, -0.42, L(DARK)), f.box('metal', a, b, 2.45, 2.52, -0.55, -0.42, L(DARK)); f.box('metal', m + 0.1, m + 0.14, 0.9, 1.6, -0.42, -0.38, L(STEEL)); const s = nm[z % 6]; if (s) f.letters(s, m, 3.72, 0.5, { col: rgb(228, 226, 218), d: 0.02, t: 0.07, day: 0.15, night: 1.5 }); }); }
    k.detail(() => { f.wash(0.4, l - 0.4, 4.4, 0.6, 0.16, rgb(84, 78, 64)); if (l > 20) camera(f, 4, 4, 0.14); });
  }
  k.cap('conc', FOOT, 15.4, L(rgb(112, 120, 104)));
  // the garden between the towers on the foot's roof, and the trees along the street with their kerbed beds
  k.detail(() => { for (let i = 0; i < 9; i++) k.shrub(-2405 + (i % 3) * 5, 15.4, 2921 + i * 2.6, 1, 590 + i); });
  const s = k.faces(FOOT).find((f) => f.len > 90)!; paving(k, [s.xz(0, 0.35), s.xz(s.len, 0.35), s.xz(s.len, 5), s.xz(0, 5)], rgb(146, 142, 134), 0.9);
  for (const u of [10, 26, 74, 92]) bed(k, [s.xz(u, 2.4), s.xz(u + 7, 2.4), s.xz(u + 7, 4), s.xz(u, 4)], { seed: 600 + u, h: 0.45, col: rgb(150, 148, 142), pines: [5.2], dense: 1 }); k.detail(() => { racks(k, s.xz(40, 3.4), s.xz(43, 3.4), 4); for (const u of [22, 62, 88]) { const c = s.xz(u, 4.4); post(k, c[0], c[1], 5, 0.7); } bench(k, s.xz(64, 3.2), s.xz(66.4, 3.2), { wood: true }); });
}
