// The state bank by the park: a long slab of pale stone, before it a hall of glass under one vast roof that reaches out over
// an oval drum at the corner (docs/districts/yeouido.md section 9).
import { disc, I } from '../../indoors';
import { Face, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { bed, bollards, camera, hall, paving, post } from './street';
import { curtain, facing, pad, top } from './blocks';
import { cap3, L, Plan, roofKit, STEEL } from './parts';

const STONE = rgb(168, 167, 163), ICE = rgb(64, 88, 100), SKIN = rgb(176, 181, 184);

export function stateBank(k: Kit) {
  // u from the north-eastern end to the corner by the park's road, v out of the front towards the park
  const o = new Plan(k, [-427.5, 3398.9], [-329.1, 3322.7]), p = { xz: (u: number, v: number) => o.xz(124.4 - u, v), p: (u: number, y: number, v: number) => o.p(124.4 - u, y, v), rect: (a: number, b: number, c: number, d: number) => o.rect(124.4 - b, 124.4 - a, c, d), yaw: o.yaw }, U = 124.4, D = 45.2, H = 34, BAND = 27.6, P = (u: number, y: number, v: number) => p.p(u, y, v);
  const roof = p.rect(0, U, -D, 0), IN = 88, body = p.rect(1.5, IN, -D, -2.6), OV: V2 = [104, -21], A = 15.5, B = 10.5;
  // the roof: a strip of windows all round between two edges of white metal, the underside of boards, light along it
  for (const f of k.faces(roof)) {
    f.box('metal', 0, f.len, BAND, BAND + 1.7, -0.6, 0, L(SKIN, 3, 0)), f.box('metal', 0, f.len, H - 1.7, H, -0.6, 0.5, L(SKIN, 3, 0), true);
    curtain(f, 0, f.len, BAND + 1.7, H - 1.7, -0.5, { w: 1.5, h: 2.6, col: ICE, fin: [0.08, 0.14], finCol: rgb(150, 158, 162) });
    k.detail(() => { f.rect('face', 0, f.len, H - 1.78, H - 1.7, 0.45, { col: rgb(255, 240, 220), aux: [0.05, 1.6, 0] }); });
  }
  k.cap('metal', roof, BAND, L(rgb(212, 213, 211), 0.6, 6), true);
  top(k, roof, H, 0.9, SKIN, rgb(186, 188, 184));
  k.detail(() => {
    // lamps in two rows along the edge of the underside, as the photograph shows them lit
    for (let u = IN + 2; u < U - 1; u += 1.9) for (const v of [-1.2, -D + 1.2]) disc(k, P(u, BAND - 0.02, v), 0.16, I(rgb(255, 242, 222), 0.3, 4.5), 8);
    for (let v = -2; v > -D + 1; v -= 1.9) disc(k, P(U - 1.2, BAND - 0.02, v), 0.16, I(rgb(255, 242, 222), 0.3, 4.5), 8);
  });
  // the skylights: nine lean-to sheds of glass across the roof
  for (let i = 0; i < 9; i++) { const a = 22 + i * 5.4, q = [P(a, H - 0.2, -12), P(a + 4.6, H + 2.4, -12), P(a + 4.6, H + 2.4, -33), P(a, H - 0.2, -33)]; cap3(k, 'glass', q, [0, 1, 0], { col: rgb(112, 136, 138), aux: [0, 0, 0] }); for (const v of [-12, -33]) cap3(k, 'metal', [P(a, H - 0.9, v), P(a + 4.6, H - 0.9, v), P(a + 4.6, H + 2.4, v)], [v > -20 ? 0.6 : -0.6, 0, v > -20 ? 0.8 : -0.8], L(rgb(190, 192, 190))); k.quad('metal', P(a + 4.6, H - 0.9, -33), P(a + 4.6, H - 0.9, -12), P(a + 4.6, H + 2.4, -12), P(a + 4.6, H + 2.4, -33), L(rgb(190, 192, 190))), k.quad('metal', P(a + 4.6, H - 0.9, -12), P(a + 4.6, H - 0.9, -33), P(a + 4.6, H + 2.4, -33), P(a + 4.6, H + 2.4, -12), L(rgb(190, 192, 190))); k.detail(() => { for (let v = -12; v >= -33; v -= 3) k.bar('metal', P(a, H - 0.1, v), P(a + 4.6, H + 2.5, v), 0.1, 0.1, L(STEEL)); }); }
  // five storeys of glass under it, their floors drawn in pale lines
  for (const f of k.faces(body)) {
    if (f.n[1] < -0.5 && f.n[0] < 0) continue;
    const south = f.n[0] < 0, main = f.n[1] > 0.5 && f.n[0] > 0;
    curtain(f, 0, f.len, 6.6, BAND, 0, { w: 1.5, h: 2.1, col: ICE, fin: [0.06, 0.12], rail: [0.1, 0.1], finCol: rgb(150, 160, 164) });
    for (let j = 0; j <= 5; j++) f.box('metal', 0, f.len, 6.3 + j * 4.2, 6.9 + j * 4.2, -0.05, 0.26, L(SKIN, 3, 0));
    const m = f.len / 2; hall(f, 0.1, f.len - 0.1, 0.05, 6.3, { deep: 8, open: [main, south], floor: rgb(176, 172, 164), wall: rgb(186, 178, 164), ceil: rgb(212, 210, 204), lights: 'zigzag', col: rgb(150, 156, 158), pane: 1.9, bars: [4.2], turn: main ? [m - 12] : [], doors: main ? [m - 8, m - 16] : [m], seed: 1000 + Math.round(f.len), people: main ? 8 : 4, desk: main ? m + 8 : NaN, lifts: main ? 4 : 0, gates: main ? 5 : 0, seats: main ? [m - 28, m + 26, m + 34] : [m + 10], screen: main ? ['bank_screen', m - 3] : undefined });
    k.detail(() => { f.wash(0.4, f.len - 0.4, 0.2, 5, 0.12, rgb(96, 92, 82)); for (let u = 6; u < f.len; u += 12) camera(f, u, 5.6, 0.05); });
  }
  // the oval drum: two bands of slats over a clear foot, a smaller round going on up to the roof
  const ring = (a: number, b: number, n: number): V2[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.2832; return p.xz(OV[0] + Math.cos(t) * a, OV[1] + Math.sin(t) * b); }), N = 44;
  for (const [i, f] of k.faces(ring(A, B, N)).entries()) {
    f.glass(0, f.len, 0.05, 15.8, -0.12, { nu: 1, nv: 7, col: rgb(98, 96, 86), use: 3, line: 0.03 });
    for (const [a, b] of [[4.9, 5.6], [10.2, 10.8], [15.4, 16.6]]) f.box('metal', 0, f.len, a, b, -0.2, 0.25, L(SKIN));
    f.box('metal', -0.07, 0.07, 0, 15.6, -0.1, 0.36, L(rgb(140, 132, 116)));
    k.detail(() => { f.box('metal', f.len / 2 - 0.04, f.len / 2 + 0.04, 5.6, 15.4, -0.1, 0.3, L(rgb(140, 132, 116))); if (i % 11 === 3) f.box('metal', 0.2, f.len - 0.2, 0.05, 2.6, -0.1, 0.02, L(rgb(60, 58, 54))); });
  }
  k.cap('metal', ring(A, B, N), 16.6, L(rgb(190, 192, 188), 2, 2));
  for (const f of k.faces(ring(5.6, 5, 24))) f.rect('metal', 0, f.len, 16.6, BAND, 0, L(rgb(190, 186, 178), 1.4, 0.7)), k.detail(() => f.wash(0, f.len, 16.7, BAND, 0.05, rgb(130, 112, 84)));
  // one leg of the roof at the far corner of the void: a wall of glass fins with a stair behind
  { const c = p.rect(112, 120, -43, -40); for (const f of k.faces(c)) f.rect('stone', 0, f.len, 0, BAND, 0, L(STONE, 1.5, 0.75)); }
  // the slab behind: courses of stone, ribbons of windows to the park's side, small ones to the lane
  const s: V2[] = [[-470.9, 3375.7], [-483, 3360.1], [-365.2, 3268.3], [-352.9, 3284.1]], HS = 40;
  for (const f of k.faces(s)) {
    const long = f.len > 60, back = long && f.n[0] < 0, n = Math.round(f.len / 7.2), w = f.len / n;
    f.rect('stone', 0, f.len, 0, HS, 0, L(STONE, 1.5, 0.75));
    if (back) for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const y = 2.4 + j * 4.5, u = i * w + 1; f.glass(u, u + w - 2, y, y + 2, 0.05, { nu: 4, nv: 1, col: rgb(50, 64, 72) }); k.detail(() => { f.box('stone', u - 0.1, u + w - 1.9, y - 0.16, y, 0, 0.22, L(shade(STONE, 1.05), 1.5, 0)), f.box('metal', u - 0.06, u + w - 1.94, y + 2, y + 2.12, 0, 0.26, L(rgb(150, 154, 154))); }); }
    else if (long) for (let j = 0; j < 8; j++) f.glass(f.len - 22, f.len - 2.5, 2.6 + j * 4.5, 4.7 + j * 4.5, 0.05, { nu: 12, nv: 1, col: rgb(50, 64, 72) });
    else { f.rect('metal', f.len * 0.2 - 2, f.len * 0.2 + 2, 0, 3.4, 0.06, L(rgb(96, 100, 100), 0, 0.3)); for (let j = 1; j < 8; j++) f.glass(f.n[0] < 0 ? f.len * 0.42 : 1.5, f.n[0] < 0 ? f.len - 1.5 : f.len * 0.58, 2.6 + j * 4.5, 4.7 + j * 4.5, 0.05, { nu: 7, nv: 1, col: rgb(50, 64, 72) }); }
    k.detail(() => f.wash(0.4, f.len - 0.4, 0.2, 12, 0.06, rgb(96, 80, 88)));
  }
  top(k, s, HS + 0.5, 1, STONE, rgb(168, 170, 166)); const bp = new Plan(k, [-470.9, 3375.7], [-352.9, 3284.1]); roofKit(bp, 44, 84, -17, -4, HS - 0.5, 31); pad(k, bp.xz(112, -10), 6.4, HS + 1, bp.yaw, true, rgb(176, 178, 174));
  const sf = k.faces(s).find((f) => f.len < 30 && f.n[0] < 0); sf?.letters('yeouido_bank', sf.len / 2, HS - 3.4, 2, { col: rgb(60, 84, 112), d: 0.05, t: 0.2, night: 1.4, day: 0.05 });
  facing(k.faces(roof), 0.6, 0.8, 40).letters('yeouido_bank', 13, H - 1.5, 1.3, { col: rgb(60, 84, 112), d: 0.52, t: 0.14, night: 1.4, day: 0.05 });
  // the forecourt: paving under the roof, a lawn, two rows of low pines on props, four discs of steel on a line
  paving(k, p.rect(IN - 2, U + 6, -D, 4), rgb(150, 147, 140), 0.9);
  for (const [a, b] of [[4, 30], [34, 60], [64, 86]]) bed(k, p.rect(a, b, 6, 10.5), { seed: 1100 + a, h: 0.35, col: rgb(160, 156, 148), pines: [5.2, 4.6, 5, 4.8], dense: 0.6 });
  bed(k, p.rect(96, 121, 7, 11.5), { seed: 1188, h: 0.35, col: rgb(160, 156, 148), pines: [4.8, 5.2, 4.6, 5], dense: 0.6 });
  for (let i = 0; i < 4; i++) { const f = new Face(k, p.xz(133.6 + i * 0.2, -32 + i * 6.2), p.xz(133.6 + i * 0.2, -28 + i * 6.2)), g = new Face(k, p.xz(132.8 + i * 0.2, -28 + i * 6.2), p.xz(132.8 + i * 0.2, -32 + i * 6.2)), n = 28;
    for (const e of [f, g]) for (let j = 0; j < n; j++) { const t = (q: number, r: number): V3 => e.at(2 + Math.cos((q / n) * 6.2832) * r, 2.25 + Math.sin((q / n) * 6.2832) * r, 0), T = (q: number, r: number): V3 => e.at(2 + Math.cos((q / n) * 6.2832) * r, 2.25 + Math.sin((q / n) * 6.2832) * r, -0.8); k.quad('metal', t(j, 0.55), t(j, 2.2), t(j + 1, 2.2), t(j + 1, 0.55), L(rgb(160, 164, 168))); if (e === f) k.quad('metal', T(j, 2.2), t(j, 2.2), t(j + 1, 2.2), T(j + 1, 2.2), L(rgb(140, 144, 148))), k.quad('metal', t(j, 0.55), T(j, 0.55), T(j + 1, 0.55), t(j + 1, 0.55), L(rgb(120, 124, 128))); } }
  k.detail(() => { bollards(k, p.xz(90, 5), p.xz(122, 5), 14, 0.07, 0.8, true); for (const u of [32, 62, 92]) { const q = p.xz(u, 8); post(k, q[0], q[1], 5, p.yaw); } });
}
