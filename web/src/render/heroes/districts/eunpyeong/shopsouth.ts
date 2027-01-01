// 응암·불광·연신내: the big store in tan ribbed boards, the department store of green glass with its porch of leaning beams, the market at the crossing
// (docs/districts/eunpyeong.md, 8: photographs of the tourist office and of the city's magazine).
import { fitOut, type Trade } from '../../trades';
import { ball, I, room, guest } from '../../indoors';
import { Face, inset, rgb, rng, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { bollard, door, notice } from '../itaewon/extras';
import { facing, leaf } from './hanok';
import { plainShop } from './foothold';
import { cctv, cooler, DARK, G, L, lightbox, louvre, pipe, rack, roofGear, slimTree } from './parts';

const TAN = rgb(146, 112, 80), BROWN = rgb(96, 64, 42);
/** The store at 은평로: nine storeys of ribbed tan boards, blue glass beside the way in, the way in cut deep into the north side. */
export function bigStore(k: Kit) {
  const r: V2[] = [[-471.6, -4787.45], [-457.15, -4791.3], [-456.55, -4788.9], [-452.25, -4789.65], [-418.3, -4764], [-428.85, -4753.05], [-502.95, -4732.55], [-510.2, -4759.05], [-482.45, -4783.25], [-471.25, -4786.2]], H = 41.5, T = L(TAN, 0.3, 0), R = rng(111);
  const seam = (f: Face, a: number, b: number, lo: number) => { for (let y = lo; y < H - 1; y += 5.2) f.box('metal', a, b, y - 0.16, y + 0.16, 0, 0.07, L(shade(TAN, 0.72))); };
  for (const f of k.faces(r)) {
    const glass = f.n[0] > 0.5 && f.n[1] < -0.3 && f.len > 30, plain = f.n[0] < -0.5 && f.n[1] < -0.5, s = f.n[1] > 0.9, door0 = f.len > 14 && f.len < 16 && f.n[1] < -0.9;
    f.rect('stone', 0, f.len, -1.5, 0.6, 0.05, L(rgb(118, 104, 92), 0.9, 0.3));
    if (door0) { f.rect('metal', 0, f.len, 5.6, H, 0, T), seam(f, 0, f.len, 11); entrance(k, f); continue; }
    if (glass) {
      // blue glass over the whole height at the corner, tan beams across it
      const g1 = f.len, g0 = g1 - 11.5;
      f.glass(g0, g1, 5, H - 1.5, -0.15, { nu: 7, nv: 14, col: rgb(50, 78, 116), line: 0.05, use: 0 });
      for (let y = 5; y < H; y += 5.2) f.box('metal', g0, g1, y, y + 0.9, -0.15, 0.25, L(TAN, 1.5, 0));
      for (const u of [g0 - 0.5, g1 - 0.5]) f.box('metal', u, u + 0.9, 0, H, -0.2, 0.3, L(TAN));
      f.rect('metal', 0, g0, 4.6, H, 0, T), seam(f, 0, g0, 11), fitOut(k, f, 2, 16, 0.6, 4, -0.5, ['cafe', 'bakery'] as Trade[], 31), plainShop(k, f, 16, g1 - 1, 0.6, 4, -0.55, 8), f.rect('metal', 0, 2, 0.6, 4.6, 0, T), f.rect('metal', g1 - 1, g1, 0.6, 4.6, 0, T), f.box('metal', 2, g1 - 1, 4, 4.9, -0.5, 0.1, L(BROWN, 1.2, 0));
      k.detail(() => { for (let u = 2; u <= g1 - 1; u += 2.3) f.box('metal', u - 0.05, u + 0.05, 0.6, 4, -0.5, -0.36, L(DARK)); for (let i = 0; i < 26; i++) { const p = f.xz(1 + i * 1.3, 1 + (i % 2) * 0.7); k.shrub(p[0], -0.1, p[1], 0.65 + R() * 0.3, 700 + i); } });
      for (const [u, h] of [[3, 8.5], [8, 7], [13, 9], [19, 7.6]] as const) { const p = f.xz(f.len - u, 1.9); k.pine(p[0], -0.1, p[1], h, Math.round(u)); }
      board(f, 8, 33);
    } else {
      const hs: Hole[] = [];
      if (plain || s) for (let j = 0; j < 7; j++) for (let u = 5; u < f.len - 5; u += 11) if (R() < 0.62) hs.push({ u0: u, u1: u + 5.6, y0: 8.4 + j * 4.6, y1: 9.9 + j * 4.6 });
      f.wall('metal', 0, f.len, s || plain ? 5 : 0.6, H, hs, T);
      for (const h of hs) f.reveal('metal', h, 0.3, L(shade(TAN, 0.6))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.28, { nu: 5, nv: 1, col: rgb(54, 72, 92), line: 0.05, use: 0 });
      if (f.len > 10) seam(f, 0, f.len, 11);
      if (s || plain) {
        const n = Math.round(f.len / 9), q = f.len / n;
        for (let i = 0; i < n; i++) { const a = i * q + 0.8, b = (i + 1) * q - 0.8; f.rect('stone', i * q, a, 0.6, 5, 0, L(rgb(120, 92, 66), 1, 0.5)), f.rect('stone', b, (i + 1) * q, 0.6, 5, 0, L(rgb(120, 92, 66), 1, 0.5)); if (s && i === n - 2) { f.rect('metal', a, b, 0.05, 4.4, -2, L(rgb(42, 42, 44), 0.16, 0)), f.rect('metal', a, b, 4.4, 5, 0, L(rgb(180, 140, 60))), k.detail(() => f.letters('eunpyeong_park', (a + b) / 2, 4.5, 0.38, { col: rgb(40, 40, 42), d: 0.02, t: 0.03, day: 0.03, night: 0.5 })); } else (i % 3 ? plainShop(k, f, a, b, 0.6, 4.4, -0.4, 50 + i) : fitOut(k, f, a, b, 0.6, 4.4, -0.35, ['market', 'shoes', 'cafe'] as Trade[], 50 + i)), f.box('metal', a, b, 4.4, 5, -0.35, 0.3, L(BROWN)); k.detail(() => { door(k, f, (a + b) / 2 - 0.95, (a + b) / 2 + 0.95, 0.05, 2.6, -0.25, { leaves: 2, col: DARK, mat: true }); }); }
        k.detail(() => { for (let u = 3; u < f.len; u += 12) pipe(k, f, u, 0.6, H - 1, L(shade(TAN, 0.75))), cctv(f, u + 2, 5.3); });
        board(f, f.len * 0.5, 34);
      }
    }
  }
  // the roof: a garden with paths in the middle, chillers in a white-walled pen at the eastern end, a plant house in the west
  k.roof('metal', r, H, 1.5, 0.5, L(TAN, 1.2, 0), L(rgb(128, 128, 122), 1.2, 1.2));
  const pen: V2[] = [[-456, -4787], [-426, -4764], [-432, -4757], [-460, -4775]], ph: V2[] = [[-503, -4756], [-486, -4767], [-481, -4746], [-499, -4741]];
  for (const f of k.faces(pen)) f.box('metal', 0, f.len, H - 1.5, H + 3.2, -0.2, 0.1, L(rgb(178, 172, 158), 1.2, 0), true);
  k.block('metal', ph, H - 1.5, H + 4.4, L(rgb(104, 88, 72), 1.2, 0.6));
  k.detail(() => { for (let i = 0; i < 12; i++) { const t = i / 12, x = -454 + t * 22, z = -4782 + t * 20 + (i % 2) * 2.4; k.tube('metal', x, z, 1.1, H - 1.3, H + 1.8, L(rgb(168, 172, 172), 0.5, 0), 14), k.tube('metal', x, z, 0.8, H + 1.8, H + 2.1, L(DARK), 14); } for (let i = 0; i < 16; i++) { const x = -479 + i * 1.5, z = -4775 + i * 0.55 + (i % 3) * 1.6; k.shrub(x, H - 1.3, z, 0.9, 820 + i); } });
  for (const [x, z] of [[-476, -4768], [-470, -4772], [-466, -4766]] as const) slimTree(k, x, H - 1.4, z, 4.6, Math.round(-x), 0.9);
  roofGear(k, k.faces(r).find((f) => f.n[1] > 0.9)!, 40, -8, H - 1.5, 5);
}
/** Its lit board: the name in dark letters on amber. */
function board(f: Face, u: number, y: number) { lightbox(f, u - 5.2, u + 5.2, y, y + 3.4, 0, 0.5, rgb(188, 142, 48), { night: 1 }), f.letters('eunpyeong_mart', u, y + 0.95, 1.5, { col: rgb(44, 42, 42), d: 0.52, t: 0.08, day: 0.02, night: 0.05, fit: 8.4 }); }
function entrance(k: Kit, f: Face) {
  const W = f.len, o = L(rgb(122, 86, 58), 1.2, 0), D = 4.2;
  // a porch cut into the wall: round-cornered piers, a soffit with lamps, the name over sliding doors
  for (const [a, b] of [[0, 1.3], [W - 1.3, W]] as const) f.box('metal', a, b, 0, 5.6, -D, 0.1, o);
  k.quad('metal', f.at(1.3, 5.6, -D), f.at(W - 1.3, 5.6, -D), f.at(W - 1.3, 5.6, 0), f.at(1.3, 5.6, 0), L(rgb(140, 116, 92), 1.2, 1.2)), f.rect('stone', 1.3, W - 1.3, 0.03, 0.05, 0, o), k.quad('stone', f.at(0, 0.05, 2.4), f.at(W, 0.05, 2.4), f.at(W, 0.05, -D), f.at(0, 0.05, -D), L(rgb(128, 120, 112), 0.6, 0.6));
  f.rect('metal', 1.3, W - 1.3, 3.5, 5.6, -D, L(rgb(44, 42, 42), 1.5, 0)), f.letters('eunpyeong_mart', W / 2, 4.1, 0.95, { col: rgb(196, 150, 54), d: -D + 0.06, t: 0.12, night: 1.3, fit: 5.4 });
  fitOut(k, f, 1.3, W - 1.3, 0.05, 3.5, -D - 0.1, ['market', 'bakery'] as Trade[], 77);
  k.detail(() => {
    for (let u = 1.3; u < W - 1; u += 1.55) f.box('metal', u - 0.05, u + 0.05, 0.05, 3.5, -D - 0.1, -D + 0.04, L(DARK));
    for (const u of [W / 2 - 2.2, W / 2 + 0.3]) door(k, f, u, u + 1.9, 0.05, 2.6, -D + 0.05, { leaves: 2, col: DARK, mat: true });
    for (let i = 0; i < 5; i++) for (const d of [-3, -1.3]) f.box('lamp', 2.3 + i * 2.5, 2.7 + i * 2.5, 5.55, 5.6, d, d + 0.4, { col: rgb(255, 232, 190) }, true);
    // flood lights on arms over it
    for (let i = 0; i < 4; i++) { const u = 1.6 + i * 3.8; f.wire('metal', [[u, 7.6, 0], [u, 7.9, 1.1]], 0.05, L(DARK)), f.box('metal', u - 0.28, u + 0.28, 7.6, 7.95, 1, 1.35, L(DARK), true), f.wash(u - 1.6, u + 1.6, 7.5, 12.5, 0.04, rgb(120, 92, 54)); }
    // carts pushed together, scooters, bicycles, notices
    for (let j = 0; j < 9; j++) { const u = 1.9 + j * 0.3, c = L(rgb(150, 152, 154)); f.wire('metal', [[u, 0.55, -3.4], [u, 1, -3.4], [u, 1, -2.6], [u, 0.55, -2.7]], 0.025, c, true), f.wire('metal', [[u, 0.15, -3.3], [u, 0.55, -3.3], [u, 0.3, -2.6]], 0.025, c); }
    for (let i = 0; i < 5; i++) { const u = -9 + i * 1.5, c = L([rgb(122, 40, 36), rgb(44, 46, 50), rgb(160, 160, 154)][i % 3]), t = L(rgb(28, 28, 30)), wh = (d: number) => f.wire('metal', Array.from({ length: 10 }, (_, j) => [u, 0.27 + Math.sin(j * 0.628) * 0.24, d + Math.cos(j * 0.628) * 0.24] as V3), 0.1, t, true); wh(1.5), wh(2.7), f.box('metal', u - 0.16, u + 0.16, 0.35, 0.72, 1.3, 2.1, c, true), f.box('metal', u - 0.13, u + 0.13, 0.72, 0.8, 1.2, 2, t, true), f.wire('metal', [[u, 0.3, 2.7], [u, 1, 2.45]], 0.14, c), f.box('metal', u - 0.28, u + 0.28, 1, 1.04, 2.38, 2.44, t, true), f.box('metal', u - 0.17, u + 0.17, 0.25, 0.3, 1.9, 2.4, c, true); }
    rack(k, f, W + 0.8, 1.6, 6, 0, 0.8, 9), notice(k, f, 2.4, 1.4, 0.6, 0.9, 0.12), notice(k, f, W - 0.65, 1.5, 0.7, 1, 0.12);
    for (let i = 0; i < 6; i++) { const p = f.xz(1 + i * 2.6, 3.4); bollard(k, p[0], 0, p[1], { h: 0.8 }); }
    // the round of setts before it, rings of two reds let into grey
    for (let n = 0; n < 4; n++) for (let i = 0; i < 20; i++) { const a = Math.PI * ((i + 0.5 * (n % 2)) / 20), q = 1.1 + n * 1.05, p = f.at(W / 2 + Math.cos(a) * q * 1.25, 0.055, 0.3 + Math.sin(a) * q * 0.55), c = (i + n * 3) % 7 < 2 ? rgb(138, 84, 66) : rgb(132, 130, 124); k.box('stone', p[0], 0.03, p[2], 0.16, 0.03, 0.1, a, L(c)); }
  });
  // the pylon by the street: amber box over a round clinic's board on a dark post
  const p = f.xz(-4, 0.9), q = new Face(k, [p[0] - 0.05, p[1] - 1.1], [p[0] - 0.05, p[1] + 1.1]), h = new Face(k, [p[0] + 0.45, p[1] + 1.1], [p[0] + 0.45, p[1] - 1.1]), z = new Face(k, f.xz(-2.8, 1.2), f.xz(-5.2, 1.2));
  void q, void h;
  k.box('metal', p[0], -0.4, p[1], 0.16, 7.6, 0.16, 0.25, L(rgb(52, 54, 58))); const b = new Face(k, z.b, z.a);
  for (const g of [z, b]) lightbox(g, 0, g.len, 4.9, 7, g === z ? -0.55 : 0, g === z ? 0.02 : 0.05, rgb(188, 142, 48), { night: 1.1 }), g.letters('eunpyeong_mart', g.len / 2, 5.6, 0.62, { col: rgb(40, 40, 42), d: g === z ? 0.03 : 0.06, t: 0.04, day: 0.02, night: 0.05, fit: 2 }), lightbox(g, 0.15, g.len - 0.15, 3.9, 4.7, g === z ? -0.5 : 0, g === z ? 0 : 0.04, rgb(70, 86, 110), { night: 0.8 }), g.letters('eunpyeong_b_hair', g.len / 2, 4.1, 0.36, { col: rgb(206, 206, 200), d: g === z ? 0.01 : 0.05, t: 0.03, night: 1, fit: 1.6 });
}

/** The department store of 불광역: pale stone ends, a skin of dark green glass in a net of silver, a taller block behind, the porch on leaning beams. */
export function deptStore(k: Kit) {
  const r: V2[] = [[338.85, -5761.7], [330.75, -5752.3], [310.9, -5767.65], [304.6, -5773], [272.6, -5793.05], [259.95, -5802.55], [265.65, -5809.75], [279.85, -5828], [294.2, -5846.6], [320.5, -5828], [331.1, -5819.8], [327.75, -5815.15], [341.5, -5804.35], [336.65, -5796.85]], ST = rgb(172, 170, 162), P = 47, H = 77.9, S = L(ST, 1.2, 0.6), GR = rgb(32, 50, 46), net = L(rgb(150, 156, 154));
  const skin = (f: Face, a: number, b: number, y0: number, y1: number) => { const n = Math.max(1, Math.round((b - a) / 1.45)), m = Math.round((y1 - y0) / 2.45); f.glass(a, b, y0, y1, 0, { nu: n, nv: m, col: GR, line: 0.03, use: 0 }); for (let i = 0; i <= m; i++) { const y = y0 + ((y1 - y0) * i) / m; f.box('metal', a, b, y - 0.07, y + 0.07, 0, 0.16, i % 2 ? L(rgb(96, 110, 104)) : net); } for (let i = 0; i <= n; i += 4) { const u = a + ((b - a) * i) / n; f.box('metal', Math.max(a, u - 0.08), Math.min(b, u + 0.08), y0, y1, 0, 0.24, net); } };
  k.faces(r).forEach((f, i) => {
    f.rect('stone', 0, f.len, -1.5, 0.3, 0.06, L(rgb(122, 120, 114), 1.2, 0));
    if (f.len < 9) { f.rect('stone', 0, f.len, 0.3, P, 0, S); return; }
    const e = Math.min(2.6, f.len * 0.16), street = f.n[0] < -0.6 && f.n[1] < -0.3;
    f.rect('stone', 0, e, 0.3, P, 0.25, S), f.rect('stone', f.len - e, f.len, 0.3, P, 0.25, S), f.rect('stone', e, f.len - e, 8.6, 11, 0.1, S), f.rect('stone', e, f.len - e, P - 2.2, P, 0.25, S);
    if (street || i % 2 === 0) skin(f, e, f.len - e, 11, P - 2.2);
    else { const hs: Hole[] = []; for (let j = 0; j < 8; j++) for (let u = e + 1.5; u < f.len - e - 4; u += 6) hs.push({ u0: u, u1: u + 3.4, y0: 13 + j * 4, y1: 14.5 + j * 4 }); f.wall('stone', e, f.len - e, 11, P - 2.2, hs, S); for (const h of hs) f.reveal('stone', h, 0.3, L(shade(ST, 0.65))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.28, { nu: 3, nv: 1, col: rgb(56, 72, 72), line: 0.05, use: 0 }); }
    if (street) return;
    // shop windows all round
    const n = Math.max(1, Math.round((f.len - 2 * e) / 7)), q = (f.len - 2 * e) / n;
    for (let j = 0; j < n; j++) { const a = e + j * q + 0.4, b = a + q - 0.8; f.rect('stone', e + j * q, a, 0.3, 8.6, 0.1, S), f.rect('stone', b, b + 0.4, 0.3, 8.6, 0.1, S), (i % 3 === 1 && j === 1 ? fitOut(k, f, a, b, 0.3, 4.3, -0.3, ['clothes'] as Trade[], 20 + i) : plainShop(k, f, a, b, 0.3, 4.3, -0.35, 20 + i * 5 + j)), f.box('metal', a, b, 4.3, 5, -0.3, 0.15, L(DARK)), f.glass(a, b, 5, 8.6, -0.1, { nu: Math.round(q / 1.5), nv: 2, col: rgb(56, 76, 72), line: 0.04, use: 2 }); k.detail(() => { f.box('metal', (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, 0.3, 4.3, -0.3, -0.18, L(DARK)); if (j % 2) door(k, f, (a + b) / 2 + 0.1, b - 0.5, 0.1, 2.7, -0.2, { leaves: 2, col: DARK, mat: true }); }); }
    k.detail(() => { pipe(k, f, e * 0.5, 0.3, P - 1, L(rgb(150, 148, 140))), cctv(f, e + 1, 5.3, 0.2), louvre(f, f.len - e + 0.4, f.len - 0.4, 3, 4.6, L(rgb(130, 132, 130)), 0.26); });
  });
  k.roof('stone', r, P, 1.3, 0.5, S, L(rgb(124, 126, 118), 1.3, 1.3));
  // the block over it, set back from the street
  const c: V2 = [0.806, 0.592], up: V2[] = [[291, -5802], [331, -5775], [338, -5797], [312, -5828], [296, -5832]];
  void c;
  k.faces(up).forEach((f, i) => { const e = Math.min(2.2, f.len * 0.14); f.rect('stone', 0, e, P - 1.3, H, 0.2, S), f.rect('stone', f.len - e, f.len, P - 1.3, H, 0.2, S), f.rect('stone', e, f.len - e, H - 2.4, H, 0.2, S); if (i % 2) skin(f, e, f.len - e, P - 1.3, H - 2.4); else { f.rect('stone', e, f.len - e, P - 1.3, H - 2.4, 0, S); for (let y = P + 2; y < H - 5; y += 4.2) f.glass(e + 1, f.len - e - 1, y, y + 1.7, 0.03, { nu: Math.round(f.len / 1.5), nv: 1, col: rgb(52, 70, 68), line: 0.05, use: 0 }); } });
  k.roof('stone', up, H, 1.3, 0.5, S, L(rgb(124, 126, 118), 1.3, 1.3)), roofGear(k, k.faces(up)[0], 20, -14, H - 1.3, 6), roofGear(k, k.faces(up)[3], 8, -12, H - 1.3, 4);
  k.detail(() => { const f = k.faces(r)[0]; for (let i = 0; i < 8; i++) cooler(f, 2 + i * 1.3, P - 1.3, -4, true); });
  // ---- the street front: a hall two storeys high behind stone piers, the roof before it on beams that lean out and up
  const f = new Face(k, [294.2, -5846.6], [259.95, -5802.55]), W = f.len, a = 6, b = W - 7;
  f.rect('stone', 2.6, a, 0.3, 8.6, 0.1, S), f.rect('stone', b, W - 2.6, 0.3, 8.6, 0.1, S);
  room(k, f, a, b, 0.1, 6.6, -0.6, 9, { floor: rgb(170, 166, 156), wall: rgb(190, 184, 172), ceil: rgb(206, 204, 198), lamps: 'spots' }), f.pane(a, b, 0.1, 6.6, -0.3, 0.12, 1.1), f.rect('stone', a, b, 6.6, 8.6, 0.1, S);
  const beams = 13, conc = L(rgb(168, 164, 154), 1.2, 0), out = 8.2;
  for (let i = 0; i < beams; i++) { const u = a - 1 + ((b - a + 2) * i) / (beams - 1), q = (y: number, d: number) => f.at(u, y, d); for (const s of [-0.22, 0.22]) { const o = (y: number, d: number): V3 => f.at(u + s, y, d); facing(k, 'metal', [o(5.7, 0), o(6.9, out), o(7.5, out), o(7.3, 0)], [f.t[0] * s, 0, f.t[1] * s], conc); } facing(k, 'metal', [f.at(u - 0.22, 5.7, 0), f.at(u + 0.22, 5.7, 0), f.at(u + 0.22, 6.9, out), f.at(u - 0.22, 6.9, out)], [0, -1, 0], conc); void q; }
  facing(k, 'metal', [f.at(a - 1.4, 7.3, 0), f.at(b + 1.4, 7.3, 0), f.at(b + 1.4, 7.5, out), f.at(a - 1.4, 7.5, out)], [0, -1, 0], L(rgb(176, 172, 162), 1.4, 1.4)), facing(k, 'metal', [f.at(a - 1.4, 7.6, 0), f.at(b + 1.4, 7.6, 0), f.at(b + 1.4, 7.8, out), f.at(a - 1.4, 7.8, out)], [0, 1, 0], conc), f.box('metal', a - 1.4, b + 1.4, 7.2, 8, out - 0.1, out + 0.35, conc, true);
  for (let i = 0; i < 5; i++) { const u = a + 2 + i * ((b - a - 4) / 4); f.box('stone', u - 0.55, u + 0.55, -0.5, 6.3, 1.3, 2.3, L(rgb(186, 184, 176), 1.1, 0.6), true); }
  f.letters('eunpyeong_nuri', W / 2 - 6, 8.05, 2, { col: rgb(206, 208, 206), d: out - 0.05, t: 0.25, night: 1.3 }), f.letters('eunpyeong_nuri_en', W / 2 + 6.5, 8.15, 0.85, { col: rgb(206, 208, 206), d: out, t: 0.12, night: 1.2 });
  k.detail(() => {
    for (let i = 0; i < beams - 1; i++) { const u = a - 1 + ((b - a + 2) * (i + 0.5)) / (beams - 1); for (const d of [2.6, 5.4]) { const p = f.at(u, 7.3 + d * 0.02 - 0.04, d); k.tube('lamp', p[0], p[2], 0.14, p[1] - 0.05, p[1], { col: rgb(255, 246, 228) }, 10), k.quad('face', f.at(u - 0.14, p[1] - 0.06, d + 0.14), f.at(u - 0.14, p[1] - 0.06, d - 0.14), f.at(u + 0.14, p[1] - 0.06, d - 0.14), f.at(u + 0.14, p[1] - 0.06, d + 0.14), G(rgb(255, 246, 228), 0.3, 2)); } }
    // the draught lobby of white frames that stands before the doors, show cases, a second sign on the stone
    const g0 = W / 2 - 5, g1 = W / 2 + 4;
    for (let i = 0; i <= 8; i++) { const u = g0 + ((g1 - g0) * i) / 8; f.box('metal', u - 0.05, u + 0.05, 0, 3.6, 3.4, 3.5, L(rgb(190, 192, 190)), true); if (i < 8) k.quad('pane', f.at(u + 0.05, 0.1, 3.45), f.at(u + (g1 - g0) / 8 - 0.05, 0.1, 3.45), f.at(u + (g1 - g0) / 8 - 0.05, 3.5, 3.45), f.at(u + 0.05, 3.5, 3.45), { col: [1, 1, 1], aux: [0.22, 1, 0] }); }
    f.box('metal', g0, g1, 3.6, 3.75, 0, 3.5, L(rgb(190, 192, 190)), true), f.box('metal', g0, g1, 2.6, 2.7, 3.4, 3.5, L(rgb(190, 192, 190)));
    for (const [p, q] of [[a + 0.6, a + 7.5], [b - 8, b - 1]] as const) { f.box('metal', p, q, 0.5, 4, -0.2, 0.1, L(rgb(52, 54, 56)), true); for (let j = 0; j < 3; j++) leaf(f, 'eunpyeong_fashion', p + 0.15 + (j * (q - p)) / 3, p - 0.1 + ((j + 1) * (q - p)) / 3, 0.7, 3.8, 0.12, 0.5); }
    lightbox(f, W - 6.4, W - 3, 4.4, 5.8, 0.1, 0.35, rgb(186, 184, 178)), f.letters('eunpyeong_nuri', W - 4.7, 4.75, 0.72, { col: rgb(122, 46, 48), d: 0.37, t: 0.05, day: 0.05, night: 0.6 });
    for (let i = 0; i < 12; i++) { const p = f.at(a + 2 + i * ((b - a - 4) / 11), 0.1, -3 - (i % 3) * 1.6); guest(k, p[0], p[1], p[2], i * 1.7, false, rgb(70 + (i * 37) % 80, 74 + (i * 23) % 70, 80 + (i * 51) % 60), rgb(28, 25, 23), 3); }
    for (let i = 0; i < 5; i++) { const u0 = a + 3 + i * 8; f.box('inn', u0, u0 + 2.4, 0.1, 1.1, -6.4, -5.6, I(rgb(206, 202, 194), 5)), f.box('inn', u0 + 0.1, u0 + 2.3, 1.1, 1.14, -6.4, -5.6, I(rgb(236, 232, 224), 5, 0.3)); for (let j = 0; j < 8; j++) f.box('inn', u0 + 0.15 + j * 0.28, u0 + 0.3 + j * 0.28, 1.14, 1.3, -6.2, -6, I([rgb(168, 80, 88), rgb(190, 160, 120), rgb(96, 130, 124)][j % 3], 5, 0.1)); }
    for (let i = 0; i < 9; i++) { const p = f.xz(a + i * 5, 9.4); bollard(k, p[0], 0, p[1], { h: 0.85 }); }
  });
}

/** 연서시장 at the crossing of 연신내역: the blue house with its long green awning, the row with the market's round sign over the way in, the hall of iron roofs behind them. */
export function yeonseo(k: Kit, part: 0 | 1) {
  const R = rng(850), goods: RGB[] = [rgb(150, 62, 46), rgb(168, 120, 56), rgb(92, 118, 62), rgb(176, 168, 150), rgb(120, 54, 60), rgb(186, 142, 92)];
  /** An open shop of the market: a floor full of crates and trays under bare bulbs, somebody behind them. */
  const stall = (f: Face, a: number, b: number, h: number, seed: number) => {
    const Q = rng(seed * 13 + 1); room(k, f, a, b, 0.05, h, -0.1, 4.5, { floor: rgb(96, 92, 88), wall: rgb(112, 104, 92), ceil: rgb(120, 114, 104), lamps: 'none' });
    k.detail(() => {
      for (let d = 0; d < 2; d++) for (let u = a + 0.3; u < b - 0.9; u += 1.02) { const y = 0.45 + d * 0.22, c = goods[Math.floor(Q() * 6)], z = 0.45 - d * 0.75; f.box('metal', u, u + 0.78, 0.05, y, z - 0.6, z, L([rgb(150, 110, 50), rgb(60, 92, 120), rgb(140, 140, 134)][Math.floor(Q() * 3)], 0.1, 0.1), true); for (let i = 0; i < 4; i++) ball(k, 'conc', [f.at(u + 0.2 + (i % 2) * 0.36, 0, z - 0.16 - Math.floor(i / 2) * 0.27)[0], y + 0.05, f.at(u + 0.2 + (i % 2) * 0.36, 0, z - 0.16 - Math.floor(i / 2) * 0.27)[2]], 0.15, L(shade(c, 0.8 + Q() * 0.35)), 4, 0.8); }
      for (let i = 0; i < Math.round((b - a) / 1.9); i++) { const p = f.at(a + 0.6 + i * 1.9, h - 0.75, 0.3 - (i % 2)); ball(k, 'inn', p, 0.09, I(rgb(255, 232, 180), 0.5, 3), 6), k.bar('conc', p, [p[0], h, p[2]], 0.012, 0.012, L(DARK)); }
      for (let i = 0; i < (Q() < 0.5 ? 1 : 0); i++) { const p = f.at(a + 1 + Q() * (b - a - 2), 0.05, -2 - Q()); guest(k, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]) + (Q() - 0.5), false, rgb(80 + Q() * 90, 60 + Q() * 70, 60 + Q() * 60), rgb(34, 30, 28), 1.5); }
    });
  };
  /** A canvas awning from y down to y - drop, its ragged skirt. */
  const awning = (f: Face, a: number, b: number, y: number, drop: number, out: number, c: RGB) => { const n = Math.max(2, Math.round((b - a) / 2.2)); for (let i = 0; i < n; i++) { const p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n, s = L(shade(c, 0.9 + 0.14 * R())), m = (p + q) / 2, sag = 0.1; for (const [u0, u1, s0, s1] of [[p, m, 0, sag], [m, q, sag, 0]] as const) for (const up of [1, -1]) facing(k, 'metal', [f.at(u0, y - s0, 0.05), f.at(u1, y - s1, 0.05), f.at(u1, y - drop - s1, out), f.at(u0, y - drop - s0, out)], [0, up, 0], up > 0 ? s : L(shade(c, 0.5))); for (const e of [1, -1]) facing(k, 'metal', [f.at(p, y - drop - 0.28, out), f.at(q, y - drop - 0.28, out), f.at(q, y - drop, out), f.at(p, y - drop, out)], [f.n[0] * e, 0, f.n[1] * e], s); } k.detail(() => { for (let i = 0; i <= n; i++) f.wire('metal', [[a + ((b - a) * i) / n, y - 1.2, 0.05], [a + ((b - a) * i) / n, y - drop - 0.05, out - 0.05]], 0.035, L(rgb(120, 122, 122))); }); };
  const sign = (f: Face, id: string, u: number, y: number, h: number, c: RGB, ink: RGB, w: number) => { lightbox(f, u - w / 2, u + w / 2, y, y + h, 0.02, 0.2, c), f.letters(id as never, u, y + h * 0.24, h * 0.5, { col: ink, d: 0.21, t: 0.03, day: 0.06, night: 1, fit: w * 0.78 }); };
  if (part) return hall();
  // ---- the blue house (two storeys) on the corner
  const A: V2[] = [[-361.9, -6839.7], [-341.35, -6848.55], [-334, -6842.7], [-356.55, -6833.05]], BLUE = rgb(48, 64, 104), HA = 7.6;
  for (const f of k.faces(A)) {
    const s = f.n[1] > 0.6, hs: Hole[] = [];
    for (let u = 1.6; u < f.len - 2; u += 4.4) hs.push({ u0: u, u1: u + 1.7, y0: 5, y1: 6.5 });
    f.wall('conc', 0, f.len, 3.6, HA, hs, L(BLUE, 2.4, 0)), f.rect('conc', 0, f.len, -0.5, 0.05, 0.02, L(rgb(110, 108, 104)));
    for (const h of hs) f.reveal('conc', h, 0.14, L(shade(BLUE, 0.7))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.12, { nu: 2, nv: 1, col: rgb(74, 88, 96), line: 0.05, use: 0, dark: false });
    const n = Math.max(1, Math.round(f.len / 4.6)), q = f.len / n;
    for (let i = 0; i < n; i++) stall(f, i * q + 0.15, (i + 1) * q - 0.15, 2.95, Math.round(f.len * 10) + i), f.box('conc', i * q - 0.15, i * q + 0.15, 0, 3.6, -0.1, 0.06, L(rgb(140, 136, 128)));
    f.box('conc', f.len - 0.15, f.len, 0, 3.6, -0.1, 0.06, L(rgb(140, 136, 128))), f.rect('metal', 0, f.len, 2.95, 3.6, 0, L(rgb(82, 80, 78)));
    awning(f, 0.1, f.len - 0.1, 3.55, 0.9, s ? 1.9 : 1.5, rgb(74, 108, 86));
    if (f.len > 10) { ['eunpyeong_mk_ginseng', 'eunpyeong_mk_fish', 'eunpyeong_mk_eomuk', 'eunpyeong_mk_side'].slice(0, s ? 3 : 2).forEach((id, i) => f.letters(id as never, f.len * (0.13 + i * (s ? 0.24 : 0.5)), 3.85, 0.62, { col: rgb(206, 204, 196), side: rgb(120, 40, 40), d: 0.04, t: 0.08, night: 1 })); if (s) lightbox(f, f.len - 5.2, f.len - 1, 4.7, 6.9, 0.02, 0.22, rgb(196, 192, 184)), f.letters('eunpyeong_mk_pc', f.len - 3.1, 5.4, 0.8, { col: rgb(128, 40, 42), d: 0.23, t: 0.04, night: 0.8, fit: 3.5 }); }
    k.detail(() => { cooler(f, f.len * 0.45, 4.6, 0.02), pipe(k, f, 0.3, 0.1, HA, L(rgb(120, 122, 122))); for (let i = 0; i < 3; i++) { const y = HA - 0.2 - i * 0.13; f.wire('conc', Array.from({ length: 9 }, (_, j) => [(f.len * j) / 8, y - 0.22 * Math.sin((j / 8) * 3.14), 0.12 + i * 0.05]), 0.025, L(DARK)); } });
  }
  k.roof('conc', A, HA, 0.5, 0.25, L(BLUE, 1.2, 0), L(rgb(92, 112, 100)));
  k.box('metal', -347, HA - 0.5, -6841, 3, 2.2, 1.6, 0.4, L(rgb(150, 152, 150), 0.3, 0)), k.detail(() => { for (let i = 0; i < 9; i++) k.bar('metal', [-358 + i * 2.4, HA - 0.4, -6835 - i * 0.95], [-358 + i * 2.4, HA + 2.3 - (i % 3) * 0.4, -6835 - i * 0.95], 0.05, 0.05, L(rgb(110, 90, 76))); for (const y of [1, 1.9]) k.bar('metal', [-358, HA + y, -6835], [-339, HA + y, -6842.6], 0.05, 0.05, L(rgb(110, 90, 76))); });
  // ---- the row along 통일로: a bakery, the way into the market under its round sign, a fishmonger under a blue awning, a grill under a red one
  const B: V2[] = [[-366.7, -6848.7], [-373.45, -6858.25], [-342.75, -6871.5], [-336.75, -6860.75]], HB = 7.3;
  for (const f of k.faces(B)) {
    const w = f.n[0] < -0.6, st = [rgb(176, 168, 150), rgb(150, 142, 126)][f.n[1] > 0 ? 0 : 1];
    f.rect('conc', 0, f.len, 3.5, HB, 0, L(st, 1.4, 1.2));
    const n = Math.max(1, Math.round(f.len / (w ? 4 : 5))), q = f.len / n;
    for (let i = 0; i < n; i++) {
      const a = i * q, mid = w && i === 1;
      if (mid) { // the way in: the lane of stalls that runs on behind
        room(k, f, a + 0.2, a + q - 0.2, 0.05, 3.4, -0.05, 10, { floor: rgb(104, 100, 94), wall: rgb(120, 110, 96), ceil: rgb(90, 86, 80), lamps: 'lines' });
        k.detail(() => { for (let j = 0; j < 5; j++) for (const e of [0, 1]) { const u = e ? a + q - 1.1 : a + 0.3; f.box('inn', u, u + 0.8, 0.05, 0.85, -2.6 - j * 1.8, -1.2 - j * 1.8, I(goods[(j + e * 2) % 6], 1.5 + j)), f.box('inn', u, u + 0.8, 2.2, 2.7, -2 - j * 1.8, -1.9 - j * 1.8, I(goods[(j * 2 + e) % 6], 1.5 + j, 1)); } const p = f.at(a + q / 2, 0.05, -3); guest(k, p[0], p[1], p[2], 0.4, false, rgb(70, 78, 96), rgb(30, 26, 24), 3); });
        f.box('metal', a + 0.1, a + q - 0.1, 3.7, 6.7, 0.02, 0.3, L(rgb(156, 66, 52)), true), leaf(f, 'eunpyeong_yeonseo', a + 0.25, a + q - 0.25, 3.8, 6.6, 0.31, 0.6);
      } else { stall(f, a + 0.15, a + q - 0.15, 3, 60 + i * 7 + Math.round(f.len)); f.rect('metal', a, a + q, 3, 3.5, 0.02, L(rgb(70, 70, 72))), sign(f, ['eunpyeong_mk_bread', 'eunpyeong_mk_mandu', 'eunpyeong_mk_raw', 'eunpyeong_mk_grill'][(i + (w ? 0 : 2)) % 4], a + q / 2, 3.1, 0.75, [rgb(40, 56, 92), rgb(184, 150, 72), rgb(78, 132, 150), rgb(150, 62, 48)][(i + (w ? 0 : 2)) % 4], rgb(206, 204, 194), q - 0.5), awning(f, a + 0.1, a + q - 0.1, 3.05, 0.6, 1.5, [rgb(40, 56, 92), rgb(46, 98, 132), rgb(142, 48, 40)][(i + (w ? 0 : 1)) % 3]); f.glass(a + 0.8, a + q - 0.8, 4.5, 6.3, 0.02, { nu: 3, nv: 1, col: rgb(78, 92, 98), line: 0.05, use: 0, dark: false }), k.detail(() => { if (R() < 0.6) notice(k, f, a + q - 0.8, 4.6, 0.7, 1.4, 0.03); }); }
      f.box('conc', a - 0.12, a + 0.12, 0, 3.5, -0.1, 0.08, L(rgb(130, 126, 118)));
    }
  }
  k.roof('conc', B, HB, 0.4, 0.22, L(rgb(150, 144, 130), 1.2, 0), L(rgb(78, 108, 84)));
  k.detail(() => { const f = k.faces(B)[0]; for (let i = 0; i < 4; i++) cooler(f, 3 + i * 5, HB - 0.4, -2, true); k.tube('metal', -352, -6861, 0.9, HB - 0.4, HB + 1.6, L(rgb(58, 92, 138)), 14); });
  // ---- the street's own things
  street();
  function hall() {
  // ---- the hall: brick and boards, roofs of ribbed iron in two blues, a lantern of light along the ridge; the low row north of it
  const C: V2[] = [[-303.7, -6879.05], [-289.6, -6854.5], [-325.25, -6841.45], [-338.75, -6865.1]], HC = 5.2, ridge: [V3, V3] = [[(-289.6 - 325.25) / 2, 8.2, (-6854.5 - 6841.45) / 2], [(-303.7 - 338.75) / 2, 8.2, (-6879.05 - 6865.1) / 2]];
  for (const f of k.faces(C)) { const s = f.len > 30; f.rect('conc', 0, f.len, 3.1, HC, 0, L(rgb(140, 130, 112), 2.4, 1)); const n = Math.round(f.len / 4.4), q = f.len / n; for (let i = 0; i < n; i++) { stall(f, i * q + 0.15, (i + 1) * q - 0.15, 2.9, 200 + i + Math.round(f.len)), f.box('conc', i * q - 0.15, i * q + 0.15, 0, 3.1, -0.1, 0.05, L(rgb(120, 112, 98))); if (i % 3 === 1) sign(f, ['eunpyeong_mk_veg', 'eunpyeong_mk_tteok', 'eunpyeong_mk_oil', 'eunpyeong_mk_shoes'][(i + (s ? 1 : 0)) % 4], (i + 0.5) * q, 3.25, 0.85, [rgb(74, 104, 66), rgb(150, 62, 48), rgb(184, 150, 72), rgb(60, 84, 130)][i % 4], rgb(206, 204, 194), q - 0.6); } awning(f, 0.1, f.len - 0.1, 3.1, 0.55, 1.3, f.n[1] > 0 ? rgb(74, 108, 86) : rgb(142, 48, 40)); }
  const e0 = C[0], e1 = C[1], e2 = C[2], e3 = C[3], top = (p: V2): V3 => [p[0], HC, p[1]], iron = L(rgb(56, 88, 138), 0.28, 0), iron2 = L(rgb(84, 118, 156), 0.28, 0);
  facing(k, 'metal', [top(e0), top(e1), ridge[0], ridge[1]], [0, 1, 0], iron, [[0, 0], [28, 0], [28, 18], [0, 18]]), facing(k, 'metal', [top(e2), top(e3), ridge[1], ridge[0]], [0, 1, 0], iron2, [[0, 0], [27, 0], [27, 18], [0, 18]]);
  for (const [p, q, t] of [[e1, e2, ridge[0]], [e3, e0, ridge[1]]] as [V2, V2, V3][]) for (const s of [1, -1]) k.tri('metal', ...((s > 0 ? [top(p), top(q), t] : [top(q), top(p), t]) as [V3, V3, V3]), L(rgb(120, 124, 120), 0.3, 0));
  k.bar('metal', [ridge[0][0], 8.5, ridge[0][2]], [ridge[1][0], 8.5, ridge[1][2]], 2.2, 0.7, L(rgb(168, 178, 176), 0.9, 0));
  const Dd: V2[] = [[-304.8, -6881], [-339.75, -6866.6], [-342.65, -6871.65], [-307.75, -6886.1]];
  for (const f of k.faces(Dd)) { f.rect('brick', 0, f.len, 3, 6.6, 0, L(rgb(122, 74, 58), 0.2, 0.067, 0.5)); const n = Math.max(1, Math.round(f.len / 4.7)), q = f.len / n; for (let i = 0; i < n; i++) { f.len > 20 ? stall(f, i * q + 0.15, (i + 1) * q - 0.15, 2.9, 300 + i) : f.rect('brick', i * q, (i + 1) * q, 0, 3, 0, L(rgb(122, 74, 58), 0.2, 0.067, 0.5)), f.glass(i * q + 1, (i + 1) * q - 1, 4, 5.6, 0.02, { nu: 2, nv: 1, col: rgb(78, 92, 98), line: 0.05, use: 1, dark: false }); } f.rect('metal', 0, f.len, 2.9, 3, 0.02, L(DARK)); }
  k.roof('conc', Dd, 6.6, 0.4, 0.2, L(rgb(130, 126, 118), 1.2, 0), L(rgb(78, 108, 84)));
  }
  function street() {
  // ---- the street: a pair of pruned plane trees, crates and a red parasol, the yellow-banded rail of the median is the map's
  k.detail(() => { const f = k.faces([[-361.9, -6839.7], [-341.35, -6848.55], [-334, -6842.7], [-356.55, -6833.05]]).find((g) => g.n[1] > 0.6)!; for (const u of [5, 16]) { const p = f.xz(u, 2.9); k.tube('conc', p[0], p[1], 0.16, -0.3, 3.1, L(rgb(108, 98, 84)), 8); for (let j = 0; j < 6; j++) { const a = j * 1.05; k.bar('conc', [p[0], 2.9, p[1]], [p[0] + Math.cos(a) * 1, 4.3 + (j % 2) * 0.6, p[1] + Math.sin(a) * 1], 0.1, 0.1, L(rgb(108, 98, 84))); } } const q = f.xz(0.8, 2.6); k.tube('metal', q[0], q[1], 0.025, 0, 2.3, L(rgb(150, 152, 150)), 6); for (let j = 0; j < 8; j++) { const a = (j / 8) * 6.283, b = ((j + 1) / 8) * 6.283, P = (t: number): V3 => [q[0] + Math.cos(t) * 1.25, 1.95, q[1] + Math.sin(t) * 1.25]; for (const s of [1, -1]) facing(k, 'metal', [P(a), P(b), [q[0], 2.45, q[1]], [q[0], 2.45, q[1]]], [0, s, 0], L(j % 2 ? rgb(140, 40, 38) : rgb(156, 52, 46))); } });
  }
  void inset;
}
