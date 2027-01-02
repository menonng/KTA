// 삼성역·테헤란로의 탑들 (docs/districts/samsung.md 4–11): the tower of the Asia–Europe meeting in two slipped slabs with rounded ends, the box
// with the great ring and the leaning pole, the grey tower of fine lines with its glass wedge and the beige hotel beside it, the two
// glass towers of the steel company with the atrium between them, the shards of the finance tower, the two finned towers of 역삼,
// the tower with the arts hall at its foot.
import { inset } from '../../kit';
import { sheet } from '../gongdeok/parts';
import { facing, punch } from '../yeouido/blocks';
import { bands, box4, crown, downlights, fins, foot, frame, L, notch, rgb, rounded, shade, shaft, slab, storeys, taper, tree, wall, type Kit, type RGB, type V2, type V3 } from './parts';

const SILVER = rgb(184, 188, 190), y3 = (p: V2, y: number): V3 => [p[0], y, p[1]];
/** 아센타워: 174 m, 41 storeys; the east slab four storeys lower with a garden on it. */
export function asem(k: Kit) {
  const q = frame([11859.45, 4853.3], [0.4008, 0.9162]), FL = 174.3 / 41, G = rgb(64, 84, 96), Y0 = 2 * FL, H0 = 37 * FL, H1 = 41 * FL, lo = rounded(q, 10, 92, 0, 21.5, 6), hi = rounded(q, 0, 82, 20, 41, 6), st = rgb(168, 164, 156);
  for (const [r, h] of [[lo, H0], [hi, H1]] as const) shaft(k, r, Y0, h, { fl: FL, glass: G, band: [1, 0.25, SILVER], fin: [3, 0.1, 0.32, rgb(164, 168, 172)], min: 8 });
  const ef = facing(k.faces(lo), 0.9162, -0.4008, 30), hf = facing(k.faces(hi), 0.9162, -0.4008, 30);
  for (const r of [lo, hi]) for (const f of k.faces(r)) { if (f === ef) foot(k, f, Y0, { name: 'ss_asem', stone: st, seed: 21, hallW: 18, bay: 9 }); else if (f.len > 8) foot(k, f, Y0, { plain: true, stone: st, seed: 22, bay: 9 }); else f.glass(0, f.len, 0.35, Y0, 0, { nu: 1, nv: 2, col: rgb(40, 50, 56), use: 2 }); }
  k.roof('metal', lo, H0 + 1.2, 1.2, 0.4, L(SILVER, 1.6, 0), { col: rgb(82, 110, 80) }); k.detail(() => { for (let u = 20; u < 86; u += 9) { const p = q(u, 9); tree(k, p[0], p[1], 3.6, 200 + u, { y: H0 }); } });
  crown(k, hi, H1 + 1.2, SILVER, { pad: true, seed: 21 }); hf.letters('ss_asem', hf.len / 2, H1 - 3.4, 2.4, { col: rgb(214, 216, 214), d: 0.3, t: 0.25, day: 0.1, night: 1.7 });
}

const RED = rgb(170, 40, 46);
/** 유파크타워: fifteen storeys of blue glass; on the road a ring 54 m across with red and white rods in it, and a white pole leaning through its north end. */
export function ipark(k: Kit) {
  const R: V2[] = [[11970.75, 4802.5], [11991.7, 4852.2], [11986.1, 4864.35], [11960.65, 4806.45]], H = 65, GF = 5.2, FL = (H - GF) / 14, G = rgb(52, 72, 94), F = k.faces(R), w = facing(F, -0.916, 0.403, 30), e = w.len;
  for (const f of F) { storeys(f, 0, f.len, GF, H, FL, 1.5, G); bands(f, 0, f.len, GF, H, FL, 0.3, 0.1, L(rgb(146, 152, 158), 1.6, 0)); if (f !== w) foot(k, f, GF, { plain: true, stone: rgb(70, 72, 76), seed: 32, beds: false }); }
  foot(k, w, GF, { name: 'ss_upark', stone: rgb(70, 72, 76), seed: 31, hallW: 12, letter: rgb(200, 200, 196) }); crown(k, R, H + 1.2, rgb(146, 152, 158), { seed: 31, h: 2.4 });
  // the ring: its middle 40 m up, its top above the roof
  const C: V2 = [e / 2, 40], RO = 27, RI = 25.5, N = 56, white = L(rgb(204, 206, 206), 0, 0), P = (a: number, r: number, d: number) => w.at(C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, d), far = w.at(C[0], C[1], 400);
  for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832; slab(k, 'metal', [P(a, RI, 1.7), P(b, RI, 1.7), P(b, RO, 1.7), P(a, RO, 1.7)], white, far); slab(k, 'metal', [P(a, RO, 0.5), P(b, RO, 0.5), P(b, RO, 1.7), P(a, RO, 1.7)], white, P(a, RO + 300, 1)); slab(k, 'metal', [P(a, RI, 0.5), P(b, RI, 0.5), P(b, RI, 1.7), P(a, RI, 1.7)], white, w.at(C[0], C[1], 1)); }
  k.detail(() => { for (let i = 0; i < 8; i++) { const a = 0.4 + i * 0.785; k.bar('metal', P(a, RO - 0.7, 0), P(a, RO - 0.7, 1.1), 0.25, 0.25, white); } });
  // the rods across it, cut off at the ring: white ones long and steep, red ones in a fan; red boxes hung among them
  const chord = (px: number, py: number, an: number, t0 = 0, t1 = 1): [V3, V3] => { const dx = Math.cos(an), dy = Math.sin(an), b = px * dx + py * dy, s = Math.sqrt(Math.max(0, b * b - px * px - py * py + RI * RI)), A = -b - s, B = -b + s, m = (t: number): V3 => w.at(C[0] + px + dx * (A + (B - A) * t), C[1] + py + dy * (A + (B - A) * t), 0.8); return [m(t0), m(t1)]; };
  for (const [px, py, an] of [[0, 9, -0.42], [-3, -7, -0.2], [5, -15, 0.14], [2, 2, -0.75]]) k.bar('metal', ...chord(px, py, an), 0.7, 0.3, white, [w.n[0], 0, w.n[1]]);
  for (let i = 0; i < 9; i++) k.bar('metal', ...chord(0, -19 + i * 4.6, -0.16 - i * 0.012, (i * 0.37) % 0.3, 1 - ((i * 0.53) % 0.35)), 0.34, 0.25, L(RED), [w.n[0], 0, w.n[1]]);
  for (const [u, y] of [[-14, 6], [-6, 15], [3, 9], [10, 14], [-9, -4], [6, -8], [14, -2], [-2, -15]]) w.box('metal', C[0] + u - 1.1, C[0] + u + 1.1, C[1] + y - 1.5, C[1] + y + 1.5, 0.1, 1.5, L(RED, 1.1, 1.5));
  w.box('metal', C[0] - 14.5, C[0] - 9.5, C[1] + 12.5, C[1] + 17.5, 0.1, 1.2, L(RED)); w.letters('ss_u', C[0] - 12, C[1] + 13.4, 3.2, { col: rgb(226, 226, 222), d: 1.22, t: 0.1, day: 0.15, night: 1.8 });
  // the pole: from the pavement north of the doors up through the roof's corner
  taper(k, w.at(-9, 0, 6), w.at(11, 88, -5), 1.5, 0.25, white);
  k.detail(() => { for (const f of F) f.wash(0.5, f.len - 0.5, GF, GF + 10, 0.03, rgb(50, 54, 60)); });
}

/** 헬리콘타워: 183.5 m of grey glass ruled with fine lines, a wedge of clear glass let into the top of its road face. */
export function parnas(k: Kit) {
  const R: V2[] = [[11952.45, 5269.35], [11979.65, 5257.55], [11991.7, 5260.65], [12011.6, 5304], [11991.7, 5314.5], [11971.4, 5312.5]], H = 183.5, Y0 = 10, FL = (H - Y0) / 38, G = rgb(62, 66, 80), F = k.faces(R), dk = rgb(54, 54, 58);
  shaft(k, R, Y0, H, { fl: FL, glass: G, rows: 4, line: 0.045, band: [0.22, 0.2, rgb(150, 152, 162)] });
  const ef = facing(F, 0.909, -0.417, 30), wf = facing(F, -0.909, 0.417, 30), sf = facing(F, 0.1, 1, 12);
  sheet(k, ef, [[ef.len * 0.22, H - 52, 0.3], [ef.len * 0.36, H - 52, 0.3], [ef.len * 0.8, H - 3, 0.3], [ef.len * 0.22, H - 3, 0.3]], 1.5, FL, rgb(104, 120, 128), { dark: false });
  storeys(wf, wf.len * 0.38, wf.len * 0.62, Y0, H * 0.5, FL, 1.5, rgb(84, 100, 106), { d: 0.28, rows: 2 });
  for (const f of F) { if (f === ef) foot(k, f, Y0, { name: 'ss_helikon', stone: dk, seed: 41, hallW: 16, letter: rgb(206, 196, 170), pines: true }); else if (f.len > 10) foot(k, f, Y0, { plain: true, stone: dk, seed: 42, beds: false }); else f.rect('stone', 0, f.len, 0, Y0, 0.05, L(dk, 1.2, 0.6)); }
  crown(k, R, H + 1.2, rgb(96, 98, 110), { seed: 41, pad: true });
  // the porch on the south: a wedge with a soffit of bronze, lit
  const n = sf.len, A = sf.at(1, 8.2, 0), B = sf.at(n - 1, 8.2, 0), Cc = sf.at(n - 1, 13.5, 13), D = sf.at(1, 13.5, 13), up: V3 = [A[0], 500, A[2]];
  k.quad('metal', D, Cc, B, A, L(rgb(170, 134, 82), 1.5, 2.6)); slab(k, 'metal', [sf.at(1, 8.6, 0), sf.at(n - 1, 8.6, 0), sf.at(n - 1, 13.9, 13), sf.at(1, 13.9, 13)], L(SILVER, 1.5, 0), up); slab(k, 'metal', [D, Cc, sf.at(n - 1, 13.9, 13), sf.at(1, 13.9, 13)], L(SILVER), sf.at(n / 2, 13, 300));
  k.detail(() => { for (let u = 3; u < n - 2; u += 3) for (const t of [0.25, 0.5, 0.75]) { const p = sf.at(u, 8.18 + 5.3 * t, 13 * t); k.quad('lamp', [p[0] + 0.15, p[1], p[2] + 0.15], [p[0] + 0.15, p[1], p[2] - 0.15], [p[0] - 0.15, p[1], p[2] - 0.15], [p[0] - 0.15, p[1], p[2] + 0.15], L(rgb(255, 222, 170), 1.6, 0, 0)); } });
}

const BEIGE = rgb(190, 178, 156);
/** 그랜드 헬리콘 호텔 (1988): a beige slab of 33 storeys of rooms on a broad low foot, a stripe of green glass up its middle. */
export function hotel(k: Kit) {
  const POD: V2[] = [[11904.6, 5374.4], [11877.65, 5312.35], [11887.55, 5308.1], [11881.2, 5293.5], [11943.3, 5266.8], [11968.2, 5324.15], [11976.5, 5320.55], [11984.85, 5339.8], [11966.25, 5347.85], [11969.7, 5355.8], [11923.05, 5375.35], [11919.8, 5367.85]];
  const q = frame([11881.2, 5293.5], [0.9187, -0.395]), S = box4(q, 0.2, 67.4, 0.2, 24), PH = 18, H = 112, FL = (H - PH - 6) / 28, st = L(BEIGE, 1.2, 0.6), Fp = k.faces(POD), front = facing(Fp, 0.395, 0.9187, 30);
  for (const f of Fp) { const e = f.len; if (f === front) { f.rect('stone', 0, e, 6, PH, 0, st); foot(k, f, 6, { name: 'ss_grand', stone: BEIGE, seed: 51, hallW: 16, pines: true, letter: rgb(84, 70, 48) }); } else { f.rect('stone', 0, e, 0, PH, 0, st); if (e > 12) f.glass(1.5, e - 1.5, 0.5, 4.4, 0.03, { nu: Math.round(e / 2.6), nv: 1, col: rgb(42, 50, 52), use: 2 }); } if (e > 12) for (const y of [8, 12.5]) f.glass(2, e - 2, y, y + 2.6, 0.03, { nu: Math.round(e / 2), nv: 1, col: rgb(52, 62, 64) }); }
  k.roof('stone', POD, PH, 1, 0.5, st, { col: rgb(104, 118, 96) }); k.detail(() => { for (let i = 0; i < 6; i++) { const p = q(8 + i * 9, 34 + (i % 2) * 8); tree(k, p[0], p[1], 4, 510 + i, { y: PH - 1 }); } });
  for (const f of k.faces(S)) { const e = f.len; if (e < 30) { f.rect('stone', 0, e, PH, H, 0, st); for (let j = 0; j < 28; j++) f.glass(e / 2 - 1.2, e / 2 + 1.2, PH + 1.2 + j * FL, PH + 2.8 + j * FL, 0.02, { nu: 2, nv: 1, col: rgb(56, 66, 66), use: 1 }); continue; }
    punch(f, 0, e / 2 - 4.5, PH, PH + 28 * FL, { w: 3.9, h: FL, pier: 0.9, band: 1.25, deep: 0.3, mat: 'stone', col: BEIGE, joint: [1.2, 0.6], glass: rgb(56, 66, 66), use: 1, nu: 2, nv: 1 }); punch(f, e / 2 + 4.5, e, PH, PH + 28 * FL, { w: 3.9, h: FL, pier: 0.9, band: 1.25, deep: 0.3, mat: 'stone', col: BEIGE, joint: [1.2, 0.6], glass: rgb(56, 66, 66), use: 1, nu: 2, nv: 1 });
    storeys(f, e / 2 - 4.5, e / 2 + 4.5, PH, PH + 28 * FL, FL, 1.5, rgb(64, 98, 90), { d: 0.25 }); f.rect('stone', 0, e, PH + 28 * FL, H, 0, st); f.rect('metal', 4, e - 4, H - 5, H - 1.4, 0.06, L(rgb(120, 112, 98), 0, 0.2));
    f.letters('ss_grand', e / 2, H - 4.4, 2, { col: rgb(84, 70, 48), d: 0.1, t: 0.2, day: 0.1, night: 1.7 }); }
  crown(k, S, H + 1.2, BEIGE, { m: 'stone', seed: 51, pad: true });
}

/** 철강센터: the east tower (31 storeys, 135.6 m) and the west (21, 95 m) of blue-green glass in a fine silver grid, corners cut in; the atrium between. */
function steel(k: Kit, q: ReturnType<typeof frame>, u0: number, u1: number, v0: number, v1: number, H: number, n: number, seed: number, name: boolean) {
  const FL = (H - 9) / (n - 2), G = rgb(52, 84, 92), R = notch(q, u0, u1, v0, v1, 3), st = rgb(156, 154, 150);
  shaft(k, R, 9, H, { fl: FL, glass: G, band: [0.28, 0.1, SILVER], fin: [1.5, 0.08, 0.16, rgb(176, 180, 182)], min: 6 });
  const nf = facing(k.faces(R), -q(0, 1)[0] + q(0, 0)[0], -q(0, 1)[1] + q(0, 0)[1], 20);
  for (const f of k.faces(R)) { if (f === nf) foot(k, f, 9, { name: name ? 'ss_steel' : undefined, stone: st, seed, hallW: 16, pines: true }); else if (f.len > 6) foot(k, f, 9, { plain: true, stone: st, seed: seed + 1, beds: false }); else f.rect('stone', 0, f.len, 0, 9, 0, L(st, 1.2, 0.6)); f.rect('metal', 0, f.len, H, H + 5, 0.1, L(rgb(150, 156, 158), 0, 0.3)); }
  k.cap('metal', R, H + 5, L(rgb(120, 124, 124), 2, 2)); crown(k, inset(R, 2.5), H + 6.2, rgb(150, 156, 158), { seed, pad: true });
  if (name) nf.letters('ss_steel2', nf.len / 2, H + 1.2, 2.4, { col: rgb(220, 222, 222), d: 0.14, t: 0.2, day: 0.1, night: 1.7 });
}
export function steelEast(k: Kit) {
  const q = frame([11536.25, 5667.15], [0.9232, -0.3843]); steel(k, q, 4, 46, 6, 50, 135.6, 31, 61, true);
  const lowR = box4(q, 6, 44, 50, 64); shaft(k, lowR, 0.4, 12, { fl: 4, glass: rgb(48, 66, 70), band: [0.5, 0.15, SILVER], use: 2 }); k.roof('metal', lowR, 13, 1, 0.4, L(SILVER, 1.6, 0));
}
export function steelWest(k: Kit) {
  const q = frame([11461.45, 5676.05], [0.8972, -0.4416]); steel(k, q, 4, 44, 8, 50, 95, 21, 63, false);
  // the atrium: a hall of clear glass in a frame of white steel, its roof rising to the south
  const A = box4(q, 44, 67, 10, 48), AH = 24; for (const f of k.faces(A)) { f.glass(0, f.len, 0.4, AH, 0, { nu: Math.round(f.len / 3), nv: 6, col: rgb(60, 84, 90), line: 0.05, dark: false, use: 3 }); fins(f, 0, f.len, 0, AH, 6, 0.35, 0.5, L(rgb(206, 208, 208))); }
  k.quad('glass', y3(A[0], AH), y3(A[3], AH + 6), y3(A[2], AH + 6), y3(A[1], AH), { col: rgb(70, 96, 102), aux: [0.02, 0.02, -1] }); for (const [a, b] of [[A[0], A[3]], [A[1], A[2]]]) { const f = wall(k, a, b, [a[0] * 2 - (A[0][0] + A[1][0]) / 2, a[1] * 2 - (A[0][1] + A[1][1]) / 2]); f.plate('glass', [[0, AH], [f.len, AH], f.a === a ? [f.len, AH + 6] : [0, AH + 6]], 0, 0, { col: rgb(60, 84, 90), aux: [0.02, 0.02, -1] }); }
  const sf = wall(k, A[3], A[2], q(55, 200)); sf.rect('metal', 0, sf.len, AH, AH + 6, 0, L(SILVER, 3, 1));
}

/** DV금융센터: three shards of glass side by side, 152, 140 and 126 m, the middle one leaning out over the road under a sloped top. */
export function dv(k: Kit) {
  const q = frame([11381.6, 5682.65], [0.9326, -0.3609]), G = rgb(58, 76, 92), FL = 152 / 35, Y0 = 2 * FL, st = rgb(84, 84, 88), north = q(25, -300);
  const P: [number, number, number, number, number][] = [[0, 17, 1.6, 26.4, 152], [17, 34, 0, 25, 35 * FL - 12], [34, 49.6, 2.6, 26.4, 29 * FL]];
  for (const [i, [u0, u1, v0, v1, H]] of P.entries()) {
    const R = box4(q, u0, u1, v0, v1), hi = i === 1 ? H + 10 : H;
    for (const f of k.faces(R)) { const nf = f.n[0] * (north[0] - f.a[0]) + f.n[1] * (north[1] - f.a[1]) > 0 && f.len > 12 && Math.abs(f.n[0] * 0.9326 - f.n[1] * 0.3609) < 0.3;
      if (i === 1 && nf) { sheet(k, f, [[0, 40, 0], [f.len, 40, 0], [f.len, hi, 3], [0, hi, 3]], 1.5, FL / 3, G); storeys(f, 0, f.len, Y0, 40, FL, 1.5, G, { rows: 3 }); }
      else storeys(f, 0, f.len, Y0, H, FL, 1.5, G, { rows: 3 });
      bands(f, 0, f.len, Y0, i === 1 && nf ? 40 : H, FL, 0.16, 0.14, L(rgb(140, 148, 156), 1.6, 0));
      if (nf) { if (i === 1) foot(k, f, Y0, { name: 'ss_dv', stone: st, seed: 71, hallW: 12, letter: rgb(210, 210, 206) }); else foot(k, f, Y0, { plain: true, stone: st, seed: 72 + i }); } else f.rect('stone', 0, f.len, 0, Y0, 0.04, L(st, 1.2, 0.6)); }
    if (i === 1) { const a = q(u0, v0 - 3), b = q(u1, v0 - 3), c = q(u1, v1), d = q(u0, v1); k.quad('metal', y3(a, hi), y3(d, H), y3(c, H), y3(b, hi), L(rgb(120, 126, 132), 1.5, 1.5)); for (const [m, n2, far] of [[a, d, q(-200, 12)], [b, c, q(300, 12)]] as const) { const p0 = q(m === a ? u0 : u1, v0); slab(k, 'glass', [y3(p0, 40), y3(m, hi), y3(n2, H), y3(n2, 40)], { col: G, aux: [0.02, 0.02, -1] }, y3(far, 100)); } }
    else crown(k, R, H + 1.2, rgb(140, 148, 156), { seed: 70 + i, h: 2.2 });
  }
}

/** 미들필드 이스트·웨스트: 158 m each; close fins of pale stone colour on dark glass, a belt every twelve storeys, a frame of dark stone two storeys high at the foot. */
function midfield(k: Kit, R0: V2[], n: number, seed: number, name: 'ss_mide' | 'ss_midw', fx: number, fz: number) {
  const R = inset(R0, 5), H = 158, Y0 = 10, FL = (H - Y0) / (n - 2), fin = rgb(178, 170, 154), dk = rgb(58, 58, 60);
  shaft(k, R, Y0, H, { fl: FL, glass: rgb(50, 58, 64), fin: [1.25, 0.2, 0.42, fin], band: [0.2, 0.08, rgb(90, 92, 96)] });
  for (const f of k.faces(R)) { for (const j of [12, 24]) f.box('metal', 0, f.len, Y0 + j * FL - 0.6, Y0 + j * FL + 0.6, 0, 0.5, L(fin, 2.5, 0)); for (const u of [0, f.len]) f.box('stone', u - 0.5, u + 0.5, Y0, H + 6, -0.5, 0.5, L(fin, 1.2, 0.6)); f.box('metal', 0, f.len, H, H + 6, -0.3, 0.45, L(fin, 1.25, 0)); }
  const ff = facing(k.faces(R), fx, fz, 20); for (const f of k.faces(R)) { if (f === ff) foot(k, f, Y0, { name, stone: dk, seed, hallW: 16, bay: 10, letter: rgb(206, 200, 186), pave: rgb(140, 138, 134) }); else foot(k, f, Y0, { plain: true, stone: dk, seed: seed + 1, bay: 10, beds: false }); }
  crown(k, inset(R, 2), H + 5.5, fin, { seed, pad: true });
  // the square before it: dark strips in the slabs, a black post with the name
  k.detail(() => { for (let i = 0; i < 9; i++) { const a = ff.xz(4 + i * 4.4, 6.4 + (i % 3) * 1.1), b = ff.xz(6.2 + i * 4.4, 6.4 + (i % 3) * 1.1); k.bar('stone', [a[0], 0.03, a[1]], [b[0], 0.03, b[1]], 0.42, 0.03, L(rgb(66, 66, 68), 0.6, 0.6)); } });
  ff.box('metal', 1.2, 2.5, 0, 3.4, 6.2, 6.6, L(rgb(34, 34, 38)), true);
}
export const midEast = (k: Kit) => midfield(k, [[10279.75, 5958.35], [10230.25, 5976.5], [10211.05, 5924.7], [10260.5, 5906.6]], 36, 81, 'ss_mide', 0.94, -0.34);
export const midWest = (k: Kit) => midfield(k, [[10239.6, 5979.75], [10258.55, 6031.85], [10223.1, 6044.55], [10209.05, 6050.0], [10189.85, 5998.25]], 35, 83, 'ss_midw', -0.94, 0.34);

/** GG타워: 38 storeys of green-blue glass between bands of pale granite; the arts hall in the low wing west of it. */
export function gg(k: Kit) {
  const T: V2[] = [[9885.8, 6097.35], [9875.25, 6069.5], [9902.9, 6056.65], [9925.9, 6115.85], [9897.05, 6127]], Wg: V2[] = [[9828.95, 6152.5], [9817.7, 6122.85], [9885.8, 6097.35], [9897.05, 6127]], H = 173, Y0 = 9.6, FL = (H - Y0) / 36, gr = rgb(176, 170, 158);
  shaft(k, T, Y0, H, { fl: FL, glass: rgb(54, 82, 86), band: [1.05, 0.22, gr, 'stone'], fin: [3, 0.14, 0.3, rgb(160, 164, 164)], min: 8 });
  const F = k.faces(T), nf = facing(F, -0.36, -0.93, 12), ef = facing(F, 0.93, -0.36, 30);
  for (const f of F) { for (const u of [0, f.len]) f.box('stone', u - 0.7, u + 0.7, 0, H + 3, -0.7, 0.45, L(gr, 1.2, 0.6)); f.box('stone', 0, f.len, H, H + 3, -0.5, 0.45, L(gr, 1.2, 0.6)); if (f === ef) foot(k, f, Y0, { name: 'ss_gg', stone: gr, seed: 91, hallW: 16, pines: true }); else if (f.len > 10) foot(k, f, Y0, { plain: true, stone: gr, seed: 92, beds: f === nf }); else f.rect('stone', 0, f.len, 0, Y0, 0, L(gr, 1.2, 0.6)); }
  crown(k, inset(T, 2), H + 2.6, gr, { m: 'stone', seed: 91, pad: true }); ef.letters('ss_gg', ef.len / 2, H - 4.2, 2.6, { col: rgb(214, 216, 212), d: 0.3, t: 0.22, day: 0.1, night: 1.7 });
  // the wing: stone below, a tall band of glass before the foyer, the hall's blank box above
  const WH = 26, sf = facing(k.faces(Wg), 0.36, 0.93, 30); for (const f of k.faces(Wg)) { const e = f.len; f.rect('stone', 0, e, 0, WH, 0, L(gr, 1.2, 0.6)); if (e > 20) { f.glass(3, e - 3, 0.5, 12, 0.04, { nu: Math.round(e / 2.5), nv: 3, col: rgb(46, 60, 64), use: 2 }); fins(f, 3, e - 3, 0.5, 12, 5, 0.3, 0.4, L(shade(gr, 0.9))); } }
  k.roof('stone', Wg, WH, 1, 0.5, L(gr, 1.2, 0.6)); sf.letters('ss_ggart', sf.len / 2, 13.4, 1.2, { col: rgb(70, 66, 60), d: 0.06, t: 0.12, day: 0.1, night: 1.6 }); k.detail(() => { sf.wash(3, sf.len - 3, 12.2, 20, 0.03, rgb(70, 64, 52)); downlights(sf, 4, sf.len - 4, 12, -0.5, 0.5, 4); });
}
