// The southern end of 여의대로: two towers of sea-green glass with bowed sides, the telephone company's white frame with its
// mast between them, and the eight-sided one with a round badge under its roof (docs/districts/yeouido.md section 9).
import { ball } from '../../indoors';
import { fitOut } from '../../trades';
import { Face, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { bed, bench, camera, canopy, crane, hall, paving, post } from './street';
import { curtain, lattice4, pad, punch, top, tree } from './blocks';
import { DARK, L, Plan, STEEL } from './parts';

/** One of the pair: 38 storeys of living rooms, 135 m; the crown a screen of upright slats. */
function green(k: Kit, ring: V2[], sign: boolean, seed: number, yard: V2) {
  const H = 135, CR = 126.5, FOOT = 8.2, GR = rgb(24, 66, 62), PALE = rgb(104, 136, 130), F = k.faces(ring), T = ring.reduce((a, q) => [a[0] + q[0] / ring.length, a[1] + q[1] / ring.length] as V2, [0, 0] as V2);
  const longF = F.filter((f) => f.len > 4.5);
  for (const f of F) {
    const n = Math.round((CR - FOOT) / 3.3), h = (CR - FOOT) / n;
    curtain(f, 0, f.len, FOOT, CR, 0, { w: 1.55, h: h / 2, col: GR, use: 1, fin: [0.06, 0.1], rail: [0.07, 0.08], finCol: PALE, rows: 2 });
    // every floor a pale line, every eighth a darker storey
    for (let j = 0; j <= n; j += 1) f.rect('metal', 0, f.len, FOOT + j * h - 0.24, FOOT + j * h + 0.24, 0.07, L(j % 9 === 0 ? rgb(50, 80, 76) : rgb(70, 108, 102)));
    // the crown
    f.rect('metal', 0, f.len, CR, H, 0.05, L(rgb(150, 156, 156), 0.5, 2.8)), f.box('metal', 0, f.len, CR - 0.3, CR + 0.3, -0.1, 0.35, L(rgb(168, 174, 172))), f.box('metal', 0, f.len, H - 0.4, H, -0.5, 0.35, L(rgb(168, 174, 172)), true);
    k.detail(() => { for (let u = 0.3; u < f.len; u += 0.62) f.box('metal', u - 0.05, u + 0.05, CR + 0.3, H - 0.4, 0.05, 0.3, L(rgb(170, 176, 176))); });
    const c = Math.max(1, Math.round(f.len / 5)), w = f.len / c;
    for (let i = 0; i <= c; i++) if (i % 2 === 0 || c < 2) f.box('stone', Math.max(0, i * w - 0.5), Math.min(f.len, i * w + 0.5), 0, FOOT, -0.4, 0.3, L(rgb(150, 148, 140), 1, 0.9));
    f.box('metal', 0, f.len, FOOT - 1, FOOT, -0.3, 0.25, L(rgb(120, 130, 126), 3, 0));
    if (f.len > 2) hall(f, 0.05, f.len - 0.05, 0.05, FOOT - 1, { d: -0.3, deep: 5.4, open: [true, true], floor: rgb(160, 150, 136), wall: rgb(150, 122, 92), ceil: rgb(206, 196, 180), lights: 'lines', col: rgb(112, 122, 118), pane: 1.7, bars: [4], doors: longF.indexOf(f) % 3 === 1 ? [f.len / 2] : [], desk: NaN, lifts: 0, gates: 0, people: longF.indexOf(f) % 2 ? 1 : 0, seats: f.len > 5 && longF.indexOf(f) % 3 === 0 ? [f.len / 2] : [], seed: seed + Math.round(f.at(0, 0)[0] * 3) });
    k.detail(() => f.wash(0.1, f.len - 0.1, FOOT - 1, 2, 0.06, rgb(112, 96, 66)));
  }
  top(k, ring, H, 5.5, rgb(160, 166, 164), rgb(92, 130, 104), false); pad(k, [T[0] + 4, T[1] + 2], 5.6, H - 1, 0.66, true, rgb(100, 138, 110)); k.box('metal', T[0] - 5, H - 5.5, T[1] - 4, 4.4, 4, 3.4, 0.66, L(rgb(186, 188, 184), 1.4, 0)); k.detail(() => crane(k, T[0] - 2, H - 5.5, T[1] + 6, [0.6, 0.8], 11, 9));
  // the porch over the drive, on the side of the yard
  const f = F.filter((g) => g.len > 3).sort((a, b) => b.n[0] * yard[0] + b.n[1] * yard[1] - a.n[0] * yard[0] - a.n[1] * yard[1])[0], m = f.len / 2; canopy(f, m - 5, m + 5, 4.6, 5.2, rgb(150, 158, 154), { d: 0.1, posts: true });
  f.letters('yeouido_saegang', m, 5.05, 0.62, { col: rgb(222, 218, 206), d: 5.36, t: 0.08, night: 1.5, day: 0.15 });
  if (sign) for (const g of F.filter((e) => e.len > 4.6 && (e.n[0] < -0.2 || e.n[1] > 0.2)).filter((_, i) => i % 3 === 1).slice(0, 2)) g.letters('yeouido_saegang_en', g.len / 2, CR + 2.6, 3, { col: rgb(178, 52, 48), d: 0.35, t: 0.3, night: 1.7, day: 0.15, fit: Math.min(16, 14) });
}
const W1: V2[] = [[-604.5, 3985.7], [-611, 3992.4], [-617.8, 3985.8], [-622.4, 3980.4], [-630, 3969.9], [-635.5, 3961.1], [-628, 3956.7], [-620, 3949], [-613.6, 3955.8], [-606.8, 3963.7], [-598, 3976.1], [-595.8, 3980.3]];
const W2: V2[] = [[-591.1, 4033.8], [-596.8, 4039.8], [-604.3, 4032.1], [-609, 4026.8], [-616.2, 4016.8], [-621.2, 4008.2], [-614, 4004.2], [-606, 3996.3], [-600, 4002.4], [-591.5, 4012.8], [-584, 4024], [-581.4, 4027.6]];
export function greenNorth(k: Kit) {
  green(k, W1, true, 1200, [0.8, -0.6]);
  // what lies between the pair: paving, clipped beds, trees, a wall with the name
  const p = new Plan(k, [-592, 3990], [-604, 4000]); paving(k, [[-594, 3983], [-611.5, 3993.6], [-606.5, 3995.2], [-599.6, 4001], [-586, 4000], [-582, 3988]], rgb(150, 142, 128), 0.8);
  bed(k, [[-591, 3986], [-584.6, 3988], [-587, 3996], [-592, 3994]], { seed: 1260, h: 0.45, col: rgb(150, 142, 130), dense: 1.1 }); tree(k, -588.6, 3991, 7, 91, { y: 0.3 }); k.detail(() => { post(k, -595, 3996, 4.6, p.yaw); bench(k, [-598, 3988.6], [-596, 3987.2], { wood: true }); });
}
export const greenSouth = (k: Kit) => green(k, W2, false, 1230, [0.8, -0.6]);

/** The telephone company's: 84 m, white frames of cast stone, a pair of slots in each, sea-green glass at the corners, half barrels of white along the head, the mast. */
export function phoneTower(k: Kit) {
  const p = new Plan(k, [-567, 3975.2], [-528.9, 3945.2]), U = 48.5, V = 45.6, H = 78, FOOT = 8, WH = rgb(190, 189, 182), GR = rgb(40, 76, 74), ring = p.rect(0, U, -V, 0), C = 6.4;
  for (const f of k.faces(ring)) {
    const road = f.n[0] < 0 && f.n[1] < 0, m = f.len / 2, n = 7, w = (f.len - 2 * C) / n, K = Math.round((H - FOOT - 5) / 4), h = (H - 5 - FOOT) / K;
    // glass corners, then the frames: a broad pier, two slots with a slender post between, a deep sill at each floor
    for (const [a, b] of [[0, C], [f.len - C, f.len]]) curtain(f, a, b, FOOT, H - 5, -0.3, { w: 1.6, h: 2, col: GR, fin: [0.08, 0.14], rail: [0.34, 0.12], finCol: rgb(120, 146, 140), rows: 2 });
    punch(f, C, f.len - C, FOOT, H - 5, { w, h, pier: w * 0.5, band: 1.1, deep: 0.5, col: WH, joint: [w / 4, h / 2], glass: rgb(36, 50, 52), nu: 2 });
    for (let i = 0; i < n; i++) f.box('stone', C + (i + 0.5) * w - 0.16, C + (i + 0.5) * w + 0.16, FOOT, H - 5, -0.5, -0.05, L(shade(WH, 0.95), 0.6, h / 2));
    // the head: a cornice, a row of white half barrels lying across it
    f.box('stone', 0, f.len, H - 5, H - 3.4, -0.5, 0.5, L(WH, 1.8, 0)); const q = 6, r = f.len / q / 2;
    for (let i = 0; i < q; i++) for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI, b = ((j + 1) / 8) * Math.PI, c = (i * 2 + 1) * r, e = (t: number, d: number): V3 => f.at(c - Math.cos(t) * r * 0.94, H - 3.4 + Math.sin(t) * r * 0.9, d); k.quad('metal', e(b, 0.3), e(b, -7), e(a, -7), e(a, 0.3), L(shade(WH, 0.92 + 0.1 * Math.sin(a)))), k.tri('glass', f.at(c, H - 3.4, 0.25), e(b, 0.25), e(a, 0.25), { col: GR, aux: [0, 0, 0] }); }
    const N = Math.round(f.len / 6), W = f.len / N; for (let i = 0; i <= N; i++) f.box('stone', Math.max(0, i * W - 0.7), Math.min(f.len, i * W + 0.7), 0, FOOT, -0.6, 0.25, L(shade(WH, 0.92), 1.4, 0.9)); f.box('stone', 0, f.len, FOOT - 1.3, FOOT, -0.6, 0.3, L(WH, 1.8, 0));
    if (road) { hall(f, W * 3 + 0.7, f.len - 0.5, 0.05, FOOT - 1.3, { d: -0.5, deep: 7.6, floor: rgb(150, 146, 140), wall: rgb(170, 164, 152), ceil: rgb(210, 206, 198), lights: 'discs', col: rgb(98, 104, 104), pane: 1.8, bars: [4.2], turn: [m + 3], doors: [m + 6.2], seed: 1301, people: 5, desk: m + 12, lifts: 3, gates: 4 }); fitOut(k, f, 0.5, W * 3 - 0.7, 0.05, 4, -0.5, ['office', 'beauty'], 1310); f.box('metal', 0.5, W * 3 - 0.7, 4, 5.2, -0.5, 0.35, L(rgb(168, 60, 48), 3, 0)); f.letters('yeouido_qt', 4.2, 4.2, 0.8, { col: rgb(226, 224, 218), d: 0.37, t: 0.08, night: 1.6, day: 0.2 }); f.glass(0.5, W * 3 - 0.7, 5.2, FOOT - 1.3, -0.5, { nu: 9, nv: 1, col: GR }); k.detail(() => { for (let i = 0; i <= 9; i++) { const u = 0.5 + ((W * 3 - 1.2) * i) / 9; f.box('metal', u - 0.03, u + 0.03, 0, 4, -0.56, -0.42, L(DARK)); } f.box('metal', 0.5, W * 3 - 0.7, 0.02, 0.14, -0.56, -0.42, L(DARK)); }); canopy(f, m - 2, m + 9, 4.6, 3.6, rgb(160, 164, 162), { d: 0.25 }); }
    else for (let i = 0; i < N; i++) { const a = i * W + 0.7, b = (i + 1) * W - 0.7; if (i % 3 === 2) { f.rect('metal', a, b, 0, FOOT - 1.3, -0.4, L(rgb(110, 114, 112), 0, 0.3)); } else if (i % 3) fitOut(k, f, a, b, 0.05, 4, -0.5, ['office'], 1320 + i), f.glass(a, b, 4, FOOT - 1.3, -0.5, { nu: 3, nv: 1, col: GR }); else f.glass(a, b, 0.1, FOOT - 1.3, -0.5, { nu: 3, nv: 2, col: GR }); }
    k.detail(() => { f.wash(0.4, f.len - 0.4, 0.2, 6, 0.28, rgb(96, 86, 66)); camera(f, m - 3, 5, 0.3); });
    if (road || (f.n[0] < 0 && f.n[1] > 0)) f.letters('yeouido_qt', f.len - C / 2, H - 12, 3, { col: rgb(188, 58, 48), d: 0, t: 0.3, night: 1.7, day: 0.1 });
  }
  k.cap('conc', ring, H - 3.3, L(rgb(104, 128, 104))); const c = p.xz(U / 2, -V / 2); k.box('stone', c[0], H - 3.3, c[1], 9, 8, 8, p.yaw, L(WH, 1.8, 1.3)); lattice4(k, c[0], c[1], H + 4.7, H + 34, 2.8, 0.4, 13, rgb(140, 54, 46), rgb(190, 188, 180)); pad(k, p.xz(38, -12), 5, H - 1.6, p.yaw, true, rgb(104, 140, 110));
  k.detail(() => { for (let i = 0; i < 4; i++) for (const y of [14, 20]) { const a = i * 1.57 + y; k.tube('metal', c[0] + Math.cos(a) * 2, c[1] + Math.sin(a) * 2, 0.8, H + y, H + y + 0.35, L(rgb(200, 200, 194)), 12); } });
  const g = p.rect(4, 20, -V - 7, -V - 3); bed(k, g, { seed: 1330, h: 0.45, col: rgb(150, 146, 138), pines: [5, 5.6], dense: 1 });
}

/** The eight-sided one, 83 m: white courses and dark ribbons, a bay of blue blades up the middle of each side under a round badge, a roof that slopes in to a ball. */
export function sailTower(k: Kit) {
  const p = new Plan(k, [-317.3, 3886.3], [-284.7, 3927.4]), U = 52.4, V = 22, H = 80, FOOT = 9, WH = rgb(194, 192, 186), INK = rgb(30, 36, 44), c = 5;
  const ring = (d: number): V2[] => [[c + d * 0.41, d], [U - c - d * 0.41, d], [U - d, c + d * 0.41], [U - d, V - c - d * 0.41], [U - c - d * 0.41, V - d], [c + d * 0.41, V - d], [d, V - c - d * 0.41], [d, c + d * 0.41]].map(([u, v]) => p.xz(u, -v));
  const R = ring(0);
  for (const f of k.faces(R)) {
    const big = f.len > 9, m = f.len / 2, s = f.len > 30 ? 5.4 : 3.6, K = Math.round((H - FOOT) / 3.75), h = (H - FOOT) / K, parts: V2[] = big ? [[0, m - s], [m + s, f.len]] : [[0, f.len]];
    for (const [a, b] of parts) { f.glass(a, b, FOOT, H, -0.25, { nu: Math.max(2, Math.round((b - a) / 1.5)), nv: K * 2, col: INK }); for (let j = 0; j <= K; j++) f.box('stone', a, b, Math.max(FOOT, FOOT + j * h - 0.95), Math.min(H, FOOT + j * h + 0.95), -0.25, 0.1, L(WH, 1.5, 0)); }
    if (big) {
      f.glass(m - s, m + s, FOOT, H, -0.35, { nu: Math.round(s / 0.6), nv: K, col: rgb(28, 40, 58) }); for (let i = 0, n = Math.round((2 * s) / 1.2); i <= n; i++) { const u = m - s + (2 * s * i) / n; f.box('metal', u - 0.14, u + 0.14, FOOT, H, -0.35, 0.3, L(rgb(108, 116, 130))); } for (const e of [-1, 1]) f.box('stone', m + e * s - 0.35, m + e * s + 0.35, FOOT, H + 3, -0.3, 0.42, L(WH, 0.7, 1.9));
      // the badge: a ring with ticks, a sail and a wave in it
      const r = s * 0.94, y = H - 0.6, P = (t: number, q: number, d: number): V3 => f.at(m + Math.cos(t) * q, y + Math.sin(t) * q, d), N = 32; for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832; k.quad('metal', P(a, r * 0.8, 0.75), P(a, r, 0.75), P(b, r, 0.75), P(b, r * 0.8, 0.75), L(rgb(200, 198, 190))), k.quad('metal', P(a, r, 0), P(a, r, 0.75), P(b, r, 0.75), P(b, r, 0), L(rgb(170, 168, 160))), k.tri('metal', P(0, 0, 0.55), P(a, r * 0.8, 0.55), P(b, r * 0.8, 0.55), L(rgb(40, 62, 66))); k.detail(() => { if (i % 2 === 0) k.bar('metal', P(a, r * 0.84, 0.8), P(a, r * 0.96, 0.8), 0.24, 0.06, L(rgb(44, 48, 52)), [f.n[0], 0, f.n[1]]); }); }
      const w = { col: rgb(206, 208, 200), aux: [0.1, 1.5, 0] as V3 }; f.plate('face', [[m - 0.1 * r, y - 0.3 * r], [m - 0.1 * r, y + 0.62 * r], [m - 0.5 * r, y - 0.3 * r]], 0.56, 0.68, w, L(WH)), f.plate('face', [[m + 0.02 * r, y - 0.3 * r], [m + 0.48 * r, y - 0.3 * r], [m + 0.02 * r, y + 0.48 * r]], 0.56, 0.68, w, L(WH)), f.plate('face', [[m - 0.56 * r, y - 0.4 * r], [m - 0.3 * r, y - 0.6 * r], [m + 0.3 * r, y - 0.6 * r], [m + 0.56 * r, y - 0.4 * r]], 0.56, 0.68, w, L(WH));
    }
    const main = f.len > 30 && f.n[1] < 0, N = Math.max(1, Math.round(f.len / 5.2)), W = f.len / N;
    for (let i = 0; i <= N; i++) f.box('stone', Math.max(0, i * W - 0.55), Math.min(f.len, i * W + 0.55), 0, FOOT, -0.5, 0.2, L(shade(WH, 0.9), 1.1, 0.9)); f.box('stone', 0, f.len, FOOT - 1.6, FOOT, -0.5, 0.3, L(WH, 1.6, 0.8));
    if (main) hall(f, 0.5, f.len - 0.5, 0.05, FOOT - 1.6, { d: -0.45, deep: 7, floor: rgb(140, 132, 124), wall: rgb(162, 144, 120), ceil: rgb(206, 200, 188), lights: 'discs', col: rgb(96, 92, 84), pane: 1.8, bars: [4.3], turn: [m], doors: [m - 3, m + 3], seed: 1401, people: 5, desk: m + 9, lifts: 3, gates: 4, seats: [m - 12] }), canopy(f, m - 5, m + 5, 4.6, 3.4, rgb(150, 150, 144), { d: 0.2 }), f.letters('yeouido_sail', m, 5, 0.6, { col: rgb(222, 218, 206), d: 3.62, t: 0.08, night: 1.5, day: 0.15 });
    else for (let i = 0; i < N; i++) { const a = i * W + 0.55, b = (i + 1) * W - 0.55; if (f.len > 30 && i % 2 === 0) fitOut(k, f, a, b, 0.05, 4, -0.45, [i % 4 ? 'cafe' : 'bank'], 1410 + i), f.glass(a, b, 4, FOOT - 1.6, -0.45, { nu: 2, nv: 1, col: INK }), k.detail(() => { for (let q = 0; q <= 3; q++) f.box('metal', a + ((b - a) * q) / 3 - 0.03, a + ((b - a) * q) / 3 + 0.03, 0, 4, -0.5, -0.38, L(DARK)); }); else f.glass(a, b, 0.1, FOOT - 1.6, -0.45, { nu: 2, nv: 3, col: INK }); }
    k.detail(() => f.wash(0.3, f.len - 0.3, 0.2, 6, 0.22, rgb(96, 86, 66)));
  }
  // the roof: sloping fields of pale metal up to a deck, the ball on its stand
  const q = ring(5.6), y1 = H + 6.2; const a = k.faces(R), b = k.faces(q); a.forEach((f, i) => { const g = b[i]; k.quad('metal', f.at(0, H + 0.6), f.at(f.len, H + 0.6), g.at(g.len, y1), g.at(0, y1), L(rgb(166, 176, 168), 1.2, 1.5)), f.box('stone', -0.1, f.len + 0.1, H - 0.3, H + 0.6, -0.4, 0.45, L(WH, 1.5, 0)); k.detail(() => k.bar('metal', f.at(0, H + 0.7), g.at(0, y1 + 0.1), 0.2, 0.2, L(rgb(190, 192, 186)))); });
  k.cap('conc', q, y1, L(rgb(126, 144, 122))); pad(k, p.xz(36, -V / 2), 4.6, y1 + 1, p.yaw, true, rgb(104, 142, 112)); const o = p.xz(13, -V / 2); k.tube('metal', o[0], o[1], 1.4, y1, y1 + 2.4, L(rgb(190, 190, 184)), 14), ball(k, 'metal', [o[0], y1 + 4, o[1]], 1.9, L(rgb(200, 200, 194)), 12); k.detail(() => k.bar('metal', [o[0], y1 + 5.8, o[1]], [o[0], y1 + 10, o[1]], 0.1, 0.1, L(STEEL)));
}
