// 마포아트센터 in 대흥동: a long street wing of pale stone lifted off the plaza at its north end, a fan-shaped hall behind it with a
// bowed front of glass under a steel visor, the glass foyer before that, and a second block whose stone upper half leans out over
// three storeys of glass (docs/districts/gongdeok.md section 8). Measured in 360° photographs of 2025 and 2026.
import { disc, guest, I } from '../../indoors';
import { Face, inset, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { curtain, punch, tree } from '../yeouido/blocks';
import { Plan } from '../yeouido/parts';
import { bed, bench, bollards, camera, hall, paving, post, racks } from '../yeouido/street';
import { meters } from '../ydp/fittings';
import { DARK, L, STEEL } from './parts';

const STONE = rgb(174, 171, 166), WHITE = rgb(198, 200, 199), GLASS = rgb(50, 62, 64), BLUE = rgb(42, 56, 68), DUSK = rgb(96, 100, 102);
const A: V2 = [1809.5, 806.4], B: V2 = [1792.5, 854.2], N0: V2 = [1825.35, 764.8], W = 11.4;

/** The stone heads of the wing (towers without windows), their joints, the slots near the top. */
function head(k: Kit, ring: V2[], y1: number, slots: [number, number][]) {
  for (const f of k.faces(ring)) {
    f.rect('stone', 0, f.len, -2.6, y1, 0, L(STONE, 1.2, 0.62));
    f.box('metal', -0.04, f.len + 0.04, y1, y1 + 0.16, -0.4, 0.06, L(shade(STONE, 0.86)));
    k.detail(() => { for (const [i, u] of slots) if (Math.round(f.len) === i) { f.box('metal', u - 1, u + 1, y1 - 2.3, y1 - 1.5, 0, 0.06, L(DARK)); for (let j = 0; j < 4; j++) f.box('metal', u - 0.95, u + 0.95, y1 - 2.25 + j * 0.2, y1 - 2.15 + j * 0.2, 0.06, 0.12, L(rgb(70, 74, 76))); } });
  }
  k.cap('conc', inset(ring, 0.4), y1 - 0.9, L(rgb(124, 124, 118)));
  k.cap('stone', ring, y1 + 0.02, L(STONE), false, [inset(ring, 0.4)]);
}

export function artWing(k: Kit) {
  const s = new Plan(k, A, B), n = new Plan(k, N0, A), U = 50.73, TW = 38.9, H = 23.2, NL = Math.hypot(A[0] - N0[0], A[1] - N0[1]);
  // (u runs from north to south down the street, v into the block: the face looks east, so its a is the south end)
  const at = (u: number, v: number): V2 => (u < 0 ? n.xz(NL + u, v) : s.xz(u, v));
  const S = (u0: number, u1: number, v = 0) => new Face(k, at(u1, v), at(u0, v));
  const tower = [at(TW, 0), at(U, 0), at(U, 9), at(TW, 9)], north = [at(-NL, 0), at(-NL + 12.4, 0), at(-NL + 12.4, W), at(-NL, W)];
  head(k, tower, 27.4, [[12, 9.5], [9, 4.5]]), head(k, north, 26, [[12, 3]]);
  // the louvred air shaft in the tower's street side, the plate with the centre's sign on the north head
  const t = S(TW, U); t.rect('metal', 4.2, 6.6, 9.2, 17.6, 0.02, L(DARK)); for (let y = 9.4; y < 17.5; y += 0.62) t.box('metal', 4.15, 6.65, y, y + 0.2, 0, 0.18, L(rgb(152, 150, 146)));
  const nf = new Face(k, at(-NL, 0), at(-NL, W)); nf.box('metal', 3.4, 8, 17.5, 23.2, 0.1, 0.5, L(rgb(188, 190, 188))); nf.letters('gongdeok_art_m', 5.7, 18.6, 3.4, { col: rgb(86, 66, 128), d: 0.52, t: 0.1, day: 0.1, night: 1.4 });
  // the long side to the street: bands from the eaves down
  const run: [number, number][] = [[-NL + 12.4, 0], [0, TW]];
  for (const [u0, u1] of run) {
    const f = S(u0, u1), l = f.len;
    f.box('metal', 0, l, 21.7, H, -0.3, 0.45, L(WHITE, 1.5, 0.75)); f.box('metal', 0, l, 16.9, 18, -0.3, 0.3, L(WHITE, 1.5, 0.55));
    const m = Math.round(l / 2.95), w = l / m; f.glass(0, l, 18, 21.7, -0.35, { nu: m * 2, nv: 3, col: GLASS, line: 0.03 });
    for (let i = 0; i <= m; i++) f.box('metal', Math.max(0, i * w - 0.06), Math.min(l, i * w + 0.06), 18, 21.7, -0.35, 0.75, L(DUSK));
    k.detail(() => { for (let u = 0.3; u < l; u += 1.5) f.box('metal', u - 0.02, u + 0.02, H, H + 0.95, 0.1, 0.14, L(STEEL)); for (const y of [0.3, 0.6, 0.93]) f.box('metal', 0, l, H + y, H + y + 0.03, 0.1, 0.14, L(STEEL)); for (let u = 1; u < l; u += 3) camera(f, u < 2 ? u : 1e-3 + u, 16.6, 0.1); });
  }
  // south of the joint: glass louvres, slots in stone, the glazed stair
  const f = S(0, TW), q = (u: number) => TW - u;
  f.glass(0, q(4), 9.4, 16.9, -0.25, { nu: 24, nv: 6, col: GLASS, line: 0.025 });
  for (let i = 0; i < 15; i++) { const y = 9.45 + i * 0.5; f.box('metal', 0, q(4), y, y + 0.09, -0.05, 0.42, L(rgb(92, 108, 108))); k.detail(() => f.rect('metal', 0, q(4), y + 0.09, y + 0.3, 0.18, L(rgb(104, 126, 126)))); }
  f.box('stone', 0, TW, 8.2, 9.4, -0.3, 0.02, L(shade(STONE, 0.94), 1.2, 0.6));
  const slot = Array.from({ length: 8 }, (_, i) => { const c = q(37 - i * 3.3); return { u0: c - 0.66, u1: c + 0.66, y0: 1.5, y1: 8.2 }; }), bay = { u0: q(10.4), u1: q(5.1), y0: 0, y1: 8.2 };
  f.wall('stone', 0, TW, -2.6, 8.2, [...slot, bay], L(STONE, 1.2, 0.62));
  for (const h of slot) f.reveal('stone', h, 0.45, L(shade(STONE, 0.9))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.45, { nu: 1, nv: 5, col: GLASS, line: 0.05 });
  k.detail(() => { for (const h of slot.slice(0, 6)) f.box('metal', h.u0 - 0.5, h.u1 + 1.4, 0.15, 0.95, 0, 0.1, L(rgb(60, 62, 62))), [0, 1, 2, 3].forEach((i) => f.box('metal', h.u0 - 0.45, h.u1 + 1.35, 0.22 + i * 0.18, 0.28 + i * 0.18, 0.1, 0.15, L(rgb(110, 112, 110)))); });
  hall(f, bay.u0, bay.u1, 0.05, 8.2, { d: -0.5, deep: 5, lights: 'lines', floor: rgb(150, 142, 130), wall: rgb(186, 176, 160), ceil: rgb(206, 204, 198), col: rgb(96, 108, 110), pane: 1.3, bars: [5.2], doors: [bay.u0 + 1.4], lifts: 0, gates: 0, desk: NaN, people: 2, seed: 41 });
  // the stair seen through the glass: two flights and a landing
  k.detail(() => { for (let i = 0; i < 12; i++) f.box('inn', bay.u0 + 2.2 + i * 0.25, bay.u0 + 2.5 + i * 0.25, 0.1 + i * 0.3, 0.3 + i * 0.3, -4.2, -2.6, I(rgb(168, 160, 148), 3)); f.box('inn', bay.u0 + 0.1, bay.u1 - 0.1, 3.9, 4.15, -5.3, -2.2, I(rgb(196, 190, 180), 3)); f.box('pane', bay.u0 + 0.1, bay.u1 - 0.1, 4.15, 5.1, -2.24, -2.2, { col: [1, 1, 1], aux: [0.1, 1, 0] }); });
  // the piece with five tall blades, then blank stone, then the lower ribbon; north of it the wing stands on round columns
  f.wall('stone', q(4), TW, 9.4, 16.9, [{ u0: q(3.6), u1: TW, y0: 9.9, y1: 16.9 }], L(STONE, 1.2, 0.62)); f.glass(q(3.6), TW, 9.9, 16.9, -0.4, { nu: 3, nv: 5, col: GLASS }); f.box('metal', q(3.6), TW, 12.6, 14, -0.4, -0.1, L(WHITE, 1.2, 0.7));
  const g = S(-NL + 12.4, 0), e = g.len, J = 0, blades = 7.2;   // (g's u: from the joint northwards)
  g.glass(J, blades, 9.9, 16.9, -0.4, { nu: 6, nv: 5, col: GLASS }); g.box('metal', J, blades, 12.6, 14, -0.4, -0.1, L(WHITE, 1.2, 0.7)); g.rect('stone', J, blades, 8.9, 9.9, 0, L(STONE, 1.2, 0.5));
  for (let i = 0; i < 5; i++) { const u = 0.3 + i * 1.65; g.box('metal', u - 0.12, u + 0.12, 9.3, 16.9, -0.4, 0.95, L(rgb(134, 136, 134))); }
  g.rect('stone', blades, 13, 8.9, 16.9, 0, L(STONE, 1.2, 0.62));
  punch(g, 13, e, 8.9, 16.9, { w: 2.9, h: 4, pier: 0.14, band: 1.5, deep: 0.4, col: WHITE, glass: GLASS, mat: 'metal', joint: [1.5, 0.75], nu: 2 });
  g.glass(J, 12, 5.9, 8.9, -0.3, { nu: 8, nv: 2, col: GLASS }), g.rect('stone', 12, e, 5.9, 8.9, 0, L(STONE, 1.2, 0.62)), g.box('stone', 0, e, 4.3, 5.9, -0.3, 0.02, L(shade(STONE, 0.95), 1.2, 0.6));
  f.glass(q(4.6), TW, 8.3, 9.3, -0.1, { nu: 3, nv: 1, col: GLASS });
  const soff: V2[] = [at(0, 0), at(-NL + 12.4, 0), at(-NL + 12.4, W), at(0, W)]; k.cap('stone', soff, 4.3, L(rgb(190, 188, 180), 0, 0), true);
  // (the underside is a field of round dishes)
  k.detail(() => { for (let u = 1; u < e - 0.6; u += 1.25) for (let v = 1; v < W - 0.5; v += 1.25) { const p = at(-u, v); disc(k, [p[0], 4.27, p[1]], 0.48, { col: rgb(206, 204, 196), aux: [0.05, 0.2, 0.9] }, 10); disc(k, [p[0], 4.255, p[1]], 0.3, { col: rgb(168, 166, 158), aux: [0.02, 0.2, 0.7] }, 8); } for (let u = 3; u < e; u += 6) { const p = at(-u, W / 2); disc(k, [p[0], 4.24, p[1]], 0.16, I(rgb(255, 238, 210), 0.2, 3.4), 8); } });
  for (const u of [-3, -10.5, -18, -25.5]) for (const v of [1.3, W - 1.3]) { const p = at(u, v); k.tube('stone', p[0], p[1], 0.5, -1.6, 4.3, L(rgb(140, 126, 118), 0.7, 1.9), 16); }
  // (the low wall with air machines under it, and a row of old chairs along it)
  const lw = new Face(k, at(-1, 2.6), at(-11.4, 2.6)); lw.box('stone', 0, lw.len, -1.4, 1.3, -0.3, 0, L(STONE, 1.2, 0.6), true);
  k.detail(() => { for (let i = 0; i < 4; i++) { const p = at(-2.4 - i * 1.5, 1.6); k.box('metal', p[0], -0.2, p[1], 0.5, 1.15, 0.24, n.yaw, L(rgb(190, 190, 184))); } for (let i = 0; i < 5; i++) { const p = at(-4 - i * 0.95, 3.5); k.box('metal', p[0], 0.4, p[1], 0.22, 0.05, 0.22, n.yaw, L(i % 2 ? rgb(60, 62, 66) : rgb(200, 198, 190)), true); k.box('metal', at(-4 - i * 0.95, 3.25)[0], 0.45, at(-4 - i * 0.95, 3.25)[1], 0.22, 0.4, 0.02, n.yaw, L(i % 2 ? rgb(60, 62, 66) : rgb(200, 198, 190)), true); for (const o of [-0.18, 0.18]) for (const v of [3.32, 3.68]) { const c = at(-4 - i * 0.95 + o, v); k.box('metal', c[0], 0, c[1], 0.015, 0.4, 0.015, 0, L(STEEL)); } } });
  // the side to the plaza: the same white and dark bands
  const b = new Face(k, at(-NL + 12.4, W), at(0, W)), bl = b.len;
  for (const [y0, y1] of [[4.3, 6.2], [9, 10.6], [13.4, 15], [17.8, 19.2], [22, H]]) b.box('metal', 0, bl, y0, y1, -0.35, 0.3, L(WHITE, 1.5, 0.75)); for (const [y0, y1] of [[6.2, 9], [10.6, 13.4], [15, 17.8], [19.2, 22]]) b.glass(0, bl, y0, y1, -0.3, { nu: Math.round(bl / 1.45), nv: 2, col: GLASS, line: 0.03 });
  // over the roof: clipped round trees in a row, seen from the street; the joint's ends
  const top: V2[] = [at(-NL + 12.4, 0), at(0, 0), at(TW, 0), at(TW, W), at(0, W), at(-NL + 12.4, W)]; k.cap('conc', top, H - 0.6, L(rgb(112, 118, 100)));
  k.detail(() => { for (let i = 0; i < 16; i++) { const p = at(-14 + i * 3 + (i % 3) * 0.4, 1.5); if (i % 5 === 4) continue; k.bar('conc', [p[0], H - 0.6, p[1]], [p[0], H + 1.4, p[1]], 0.1, 0.1, L(rgb(86, 72, 60))), k.shrub(p[0], H + 1.1, p[1], 1.5, 900 + i); } });
  // the street: the fence and the banners on it, bicycles in a rack, a cabinet of meters, two planes in the yard by the tower
  k.detail(() => {
    // (the street falls 1 m from the joint to the tower)
    const r = S(0, TW - 1), m = 2.1, gy = (u: number) => -0.58 + u * 0.021, bar = (a: number, b: number, y: number, w: number) => k.bar('metal', r.at(a, gy(a) + y, m), r.at(b, gy(b) + y, m), w, w, L(rgb(168, 160, 138))); for (let u = 0.4; u < r.len; u += 0.16) k.bar('metal', r.at(u, gy(u) + 0.08, m), r.at(u, gy(u) + 0.85, m), 0.02, 0.02, L(rgb(168, 160, 138))); for (const y of [0.1, 0.86]) bar(0.3, r.len, y, 0.05);
    for (const [u, id] of [[6, 'g_art1'], [27, 'g_art2']] as const) r.pic(id, u, u + 5.4, gy(u) + 0.12, gy(u) + 0.84, m + 0.06, 0, 0, 'sign');
    meters(t, 1.5, 1, 3, 0); camera(t, 11, 5.2, 0); camera(f, 1, 7.6, 0); f.wash(0.4, 20, -0.4, 5, 0.04, rgb(92, 84, 66)); t.wash(0.4, 11, -0.4, 8, 0.04, rgb(92, 84, 66));
    racks(k, at(20, -1.3), at(32, -1.3), 12);
  });
}

/** The fan-shaped hall: its bowed glass front with the visor over it, the roof, the stage house behind. */
export function artHall(k: Kit) {
  const arc: V2[] = [[1761.8, 804.65], [1768.15, 803.1], [1772.2, 802.55], [1775.3, 802.35], [1779.85, 802.3], [1784.35, 802.45], [1789.15, 803.05], [1791.2, 803.45]], FT = 19, HALL = 17.4;
  const ring: V2[] = [...arc, [1797.8, 808.3], [1785, 842], [1763.4, 840], [1763.05, 812.35]], stage: V2[] = [[1763.4, 838], [1785.8, 840], [1785.5, 856.95], [1771.15, 856.45], [1771, 853], [1759.6, 851.6]];
  for (const f of k.faces(ring)) { const bow = f.n[1] < -0.9; if (!bow) f.rect('stone', 0, f.len, -2.6, HALL, 0, L(STONE, 1.2, 0.62)); else curtain(f, 0, f.len, 0, FT, 0, { w: 1.45, h: 1.55, col: BLUE, fin: [0.06, 0.08], rail: [0.06, 0.07], finCol: rgb(54, 66, 74), line: 0.03 }); }
  // the slant roof of pale sheet, its deck behind the bow
  const c: V3 = [1776, HALL, 850], back = arc.map(([x, z]): V2 => [x + (1776 - x) * 0.18, z + 7]); k.cap('conc', [...arc, [1797.8, 808.3], ...back.slice().reverse(), [1763.05, 812.35]], FT, L(rgb(120, 122, 118)));
  for (let i = 0; i + 1 < back.length; i++) { const a = back[i], b = back[i + 1], e = (p: V2): V3 => [p[0] + (c[0] - p[0]) * 0.28, HALL + 2.6, 838]; k.quad('metal', [b[0], FT, b[1]], [a[0], FT, a[1]], e(a), e(b), L(rgb(140, 146, 148), 0.5, 0)); }
  for (const [p, q] of [[back[0], [1763.4, 838]], [[1785, 838], back[back.length - 1]]] as [V2, V2][]) { const f = new Face(k, p, q); f.rect('metal', 0, f.len, HALL - 0.4, FT + 1, 0, L(rgb(150, 154, 154), 1, 0)), new Face(k, q, p).rect('metal', 0, f.len, HALL - 0.4, FT + 1, 0, L(rgb(150, 154, 154), 1, 0)); }
  for (const f of k.faces(stage)) { f.rect('stone', 0, f.len, -2.6, 18.5, 0, L(STONE, 1.2, 0.62)); f.box('metal', 0, f.len, 18.5, 18.7, -0.4, 0.08, L(shade(STONE, 0.85))); k.detail(() => { if (f.len > 9 && f.n[1] > 0) { for (let i = 0; i < 3; i++) f.box('metal', 2 + i * 3, 3.6 + i * 3, 3, 4.1, 0, 0.12, L(DARK)); f.box('metal', 1, 2.2, -1, 1.2, 0, 0.06, L(rgb(96, 98, 98))); f.wash(0.5, f.len - 0.5, 0, 5, 0.05, rgb(80, 74, 60)); } }); }
  k.cap('conc', stage, 17.9, L(rgb(104, 132, 112)));
  k.detail(() => { for (let i = 0; i < 5; i++) k.box('metal', 1767 + i * 3.6, 17.9, 848, 1, 1.5, 0.8, 0.04, L(rgb(182, 184, 182))); });
  // the visor: a broad sickle of steel slats carried on leaning struts of white tube
  const mid: V2 = [1774, 846], out = (x: number, r: number): V2 => [mid[0] + Math.sin(x) * r, mid[1] - Math.cos(x) * r], R0 = 43, M = 18, a0 = -0.36, a1 = 0.44;
  for (let i = 0; i < M; i++) { const p = a0 + ((a1 - a0) * i) / M, q = a0 + ((a1 - a0) * (i + 1)) / M; for (let j = 0; j < 7; j++) { const r = R0 + 0.6 + j * 0.72, y = 20.6 + j * 0.06; const A0 = out(p, r), B0 = out(q, r), C0 = out(q, r + 0.5), D0 = out(p, r + 0.5), l = L(rgb(150, 156, 156)); k.quad('metal', [A0[0], y, A0[1]], [B0[0], y, B0[1]], [C0[0], y + 0.04, C0[1]], [D0[0], y + 0.04, D0[1]], l), k.quad('metal', [D0[0], y + 0.03, D0[1]], [C0[0], y + 0.03, C0[1]], [B0[0], y - 0.02, B0[1]], [A0[0], y - 0.02, A0[1]], L(rgb(120, 126, 126))); } for (const r of [R0 + 0.4, R0 + 5.7]) { const A1 = out(p, r), B1 = out(q, r); k.bar('metal', [A1[0], r > 46 ? 21 : 20.6, A1[1]], [B1[0], r > 46 ? 21 : 20.6, B1[1]], 0.26, 0.3, L(rgb(168, 172, 170))); } }
  for (let i = 0; i < 5; i++) { const p = a0 + 0.06 + ((a1 - a0 - 0.12) * i) / 4, lo = out(p, R0 + 1.2), hi = out(p, R0 + 4); k.bar('metal', [lo[0], 11.5, lo[1]], [hi[0], 20.7, hi[1]], 0.5, 0.5, L(rgb(192, 194, 192))); k.detail(() => k.bar('metal', [out(p, R0)[0], 20.5, out(p, R0)[1]], [out(p, R0 + 6)[0], 20.95, out(p, R0 + 6)[1]], 0.16, 0.3, L(rgb(150, 154, 154)))); }
  // a shield of stone on the bow
  const sh = new Face(k, [1778.5, 801.2], [1768, 802]); sh.box('stone', 1.5, 9.6, 9.4, 15.2, -0.6, 0.3, L(shade(STONE, 0.98), 1.2, 0.62), true);
}

/** The foyer: a tall glass room on the plaza, doors under a broad stone-grey lintel, the season's banner over them. */
export function artFoyer(k: Kit) {
  const a: V2 = [1793.2, 790.2], b: V2 = [1752.2, 799.2], f = new Face(k, a, b), LN = f.len, H = 9.2, p = new Plan(k, a, b), DOOR = 20.5;
  const ring: V2[] = [a, b, [1762, 805], [1776, 802.3], [1791.4, 803.6]];
  hall(f, 0.1, DOOR, 0.1, 8.9, { d: -0.05, deep: 9, floor: rgb(128, 110, 98), wall: rgb(132, 108, 84), ceil: rgb(206, 204, 198), lights: 'discs', col: rgb(40, 46, 52), pane: 1.55, bars: [1.5, 4.4, 5.9, 7.4], people: 7, seats: [5], desk: 13, lifts: 0, gates: 0, seed: 77, mirror: 1.3 });
  // above the doors glass goes on; the doors stand back under it
  curtain(f, DOOR, LN, 4.1, 8.9, 0, { w: 1.55, h: 1.5, col: BLUE, fin: [0.07, 0.07], rail: [0.07, 0.06], finCol: rgb(40, 46, 52) });
  f.box('metal', DOOR - 0.3, LN + 0.2, 3.2, 4.1, -4, 0.35, L(rgb(134, 138, 140), 2.2, 0)); f.box('metal', 0, LN, 8.9, H + 0.1, -0.4, 0.14, L(rgb(70, 76, 80)));
  const d = f.part(DOOR, LN, -3.9); hall(d, 0.05, d.len - 0.05, 0.05, 3.2, { deep: 5.2, floor: rgb(128, 110, 98), wall: rgb(132, 108, 84), ceil: rgb(206, 204, 198), lights: 'discs', col: rgb(112, 118, 120), pane: 1.6, doors: [4, 6.4, 8.8, 11.2], people: 2, lifts: 0, gates: 0, desk: NaN, seed: 79 });
  for (const u of [DOOR + 0.3, LN - 0.4]) f.box('stone', u - 0.35, u + 0.35, -0.6, 3.2, -3.9, 0.1, L(STONE, 0.7, 0.6)); for (const u of [DOOR + 7, DOOR + 14]) { const q = f.xz(u, -0.6); k.tube('stone', q[0], q[1], 0.32, -0.5, 3.2, L(STONE, 0.5, 0.8), 14); }
  for (const g of k.faces(ring)) if (g.n[1] > -0.9 && g.len > 3) { if (g.n[0] > 0.6) curtain(g, 0, g.len, 0.1, 8.9, 0, { w: 1.5, h: 1.5, col: BLUE, fin: [0.07, 0.07], rail: [0.07, 0.06], finCol: rgb(40, 46, 52) }); else if (g.n[0] < -0.4) g.rect('stone', 0, g.len, -0.6, H, 0, L(STONE, 1.2, 0.62)); }
  k.cap('conc', ring, H, L(rgb(126, 130, 130))); f.box('stone', 0, DOOR, -1, 0.1, -0.2, 0.12, L(shade(STONE, 0.8), 1.4, 0));
  k.detail(() => {
    f.box('metal', 17, 31.5, 5.8, 8.6, 0.1, 0.22, L(rgb(190, 190, 184)), true); f.pic('g_artbig', 17.1, 31.4, 5.9, 8.5, 0.24, 0, 0, 'sign');
    f.letters('gongdeok_art', (DOOR + LN) / 2 + 3, 3.38, 0.5, { col: rgb(226, 226, 220), d: 0.36, t: 0.06, day: 0.12, night: 1.5 });
    for (let u = DOOR + 1.5; u < LN; u += 2) disc(k, f.at(u, 3.17, -1.6), 0.12, I(rgb(255, 240, 214), 0.3, 3.2), 8);
    f.wash(DOOR + 0.5, LN - 0.5, 3.1, 0.2, -3.8, rgb(110, 96, 72)); camera(f, DOOR + 1, 2.8, 0.1);
    // a screen on a foot, a card with the week's pieces
    for (const [u, id] of [[DOOR + 5.2, 'g_art1'], [DOOR + 12.6, 'g_art2']] as const) { const q = f.part(u - 0.4, u + 0.4, -2.6); q.box('metal', 0, 0.8, 0.5, 1.7, -0.06, 0, L(DARK), true), q.pic(id, 0.04, 0.76, 0.55, 1.65, 0.01, 0.5, 0, 'sign'), q.box('metal', 0.36, 0.44, 0, 0.5, -0.05, -0.01, L(DARK), true); }
  });
  // the plaza: small square setts, trees in round seats, lamps with three heads, bicycles, bollards at the kerb
  const pl: V2[] = [[1796, 770.5], [1754, 775.5], [1750.6, 781.5], [1754, 798.4], [1793.2, 788], [1799, 779]]; paving(k, pl, rgb(158, 152, 142), 0.62);
  for (const [i, c] of ([[1759.5, 783.4], [1765.4, 781.6], [1771.6, 780.2]] as V2[]).entries()) {
    tree(k, c[0], c[1], 6.6, 60 + i, { y: 0.35 }); k.detail(() => { for (let j = 0; j < 14; j++) { const A0 = (j / 14) * 6.2832, B0 = ((j + 1) / 14) * 6.2832, P = (r: number, a1: number): V2 => [c[0] + Math.cos(a1) * r, c[1] + Math.sin(a1) * r]; const g = new Face(k, P(1.5, B0), P(1.5, A0)); g.rect('metal', 0, g.len, 0, 0.45, 0, L(rgb(122, 84, 60), 0.12, 0)); k.cap('metal', [P(1.5, A0), P(1.5, B0), P(0.95, B0), P(0.95, A0)], 0.45, L(rgb(140, 96, 68), 0.1, 0)); } k.cap('conc', Array.from({ length: 12 }, (_, j) => [c[0] + Math.cos(j * 0.5236) * 0.96, c[1] + Math.sin(j * 0.5236) * 0.96] as V2), 0.36, L(rgb(70, 60, 48))); });
  }
  k.detail(() => {
    for (const q of [p.xz(4, 5), p.xz(18, 8), p.xz(30, 4)]) { post(k, q[0], q[1], 5.4, 0.4, { col: rgb(150, 154, 156) }), post(k, q[0], q[1], 5.2, 2.5, { col: rgb(150, 154, 156) }); }
    racks(k, [1781, 776.3], [1790, 775.1], 10); bollards(k, [1754.5, 776.4], [1772, 774.2], 9);
    bed(k, [[1774, 776.2], [1779, 775.6], [1779.3, 777.6], [1774.3, 778.2]], { seed: 9, h: 0.4, dense: 1.2 }); bench(k, [1783, 781.5], [1785.4, 781.1], { wood: true }), bench(k, [1787, 780.9], [1789.4, 780.5], { wood: true });
    for (let i = 0; i < 4; i++) { const q = p.xz(8 + i * 7, 3.5 + (i % 3) * 2); guest(k, q[0], 0.03, q[1], i * 2, false, [rgb(70, 78, 92), rgb(186, 176, 160), rgb(60, 60, 64), rgb(120, 86, 74)][i], rgb(28, 24, 22), 0.3); }
  });
}

/** The west block: the upper half a box of stone that leans out over three floors of glass louvres, columns at the foot, racks of solar panels on the long roof behind. */
export function artWest(k: Kit) {
  const a: V2 = [1746.75, 781.95], b: V2 = [1724.95, 786.6], top: V2[] = [a, b, [1729.05, 806.1], [1752.3, 806.4]], H = 20, UN = 11.8, GF = 5, long: V2[] = [[1752.3, 806.4], [1729.05, 806.1], [1724.85, 807.1], [1728.9, 842.75], [1734.75, 851.85], [1753.6, 849.35], [1759, 846], [1754.3, 814.5]];
  for (const f of k.faces(top)) { f.rect('stone', 0, f.len, UN, H, 0, L(STONE, 1.2, 0.62)), f.box('metal', 0, f.len, H, H + 0.14, -0.4, 0.05, L(shade(STONE, 0.86))); }
  k.cap('stone', top, UN, L(shade(STONE, 0.9), 1.2, 0.6), true), k.cap('conc', top, H - 0.7, L(rgb(126, 126, 120))), k.cap('stone', top, H + 0.02, L(STONE), false, [inset(top, 0.4)]);
  const core = inset(top, 2.6);
  for (const f of k.faces(core)) {
    f.glass(0, f.len, GF, UN, 0, { nu: Math.round(f.len / 1.4), nv: 8, col: GLASS, line: 0.03 }); for (let y = GF + 0.6; y < UN; y += 1.05) f.box('metal', 0, f.len, y, y + 0.16, 0, 0.42, L(rgb(112, 124, 124))); f.box('stone', 0, f.len, GF - 0.7, GF, -0.2, 0.5, L(STONE, 1.2, 0));
    const open = f.n[1] < -0.5 || f.n[0] > 0.5; if (open) hall(f, 0.2, f.len - 0.2, 0.05, GF - 0.7, { d: -1.4, deep: 5, lights: 'lines', floor: rgb(150, 146, 138), wall: rgb(196, 190, 180), ceil: rgb(206, 204, 198), col: rgb(120, 126, 128), pane: 1.7, doors: [f.len / 2], lifts: 0, gates: 0, desk: NaN, people: 2, seed: 91 }); else f.rect('stone', 0, f.len, -3.2, GF - 0.7, -0.1, L(STONE, 1.2, 0.62));
  }
  // its west wall comes down to the ground as one sheet
  const wf = k.faces(top).find((f) => f.n[0] < -0.7)!; wf.box('stone', 0, wf.len, -3.2, UN, -1, 0, L(STONE, 1.2, 0.62), true);
  for (const f of k.faces(inset(top, 0.9))) for (let u = 2; u < f.len - 1; u += 5) if (f.n[0] > -0.7 && f.n[1] < 0.5) { const q = f.xz(u); k.tube('stone', q[0], q[1], 0.4, -1.4, UN, L(STONE, 0.6, 1.2), 14); }
  for (const f of k.faces(long)) {
    if (f.n[1] < -0.7) continue; const east = f.n[0] > 0.6, h = 16.4;
    if (east && f.len > 8) { f.rect('stone', 0, f.len, -2.6, h, 0, L(STONE, 1.2, 0.62)); f.glass(1, f.len - 1, 11.6, 14.6, 0.03, { nu: Math.round(f.len / 1.5), nv: 2, col: GLASS }); } else if (f.len > 8) punch(f, 0, f.len, 1.4, h, { w: 3.3, h: 3.75, pier: 1.5, band: 2, deep: 0.3, col: STONE, glass: GLASS, joint: [1.2, 0.62] }), f.rect('stone', 0, f.len, -3.6, 1.4, 0, L(STONE, 1.2, 0.62)); else f.rect('stone', 0, f.len, -3.6, h, 0, L(STONE, 1.2, 0.62));
    f.box('metal', 0, f.len, h, h + 0.14, -0.4, 0.06, L(shade(STONE, 0.85))); k.detail(() => { if (f.len > 8) f.wash(0.4, f.len - 0.4, -1, 4, 0.05, rgb(70, 66, 54)), f.box('metal', 2, 3.1, -2.4, -0.3, 0, 0.06, L(rgb(104, 106, 106))), f.box('metal', 5, 7.4, -1.2, -0.4, 0, 0.1, L(DARK)); });
  }
  k.cap('conc', long, 15.9, L(rgb(122, 124, 120))); k.cap('stone', long, 16.42, L(STONE), false, [inset(long, 0.4)]);
  // four banks of panels on steel, each rising to the north
  const s = new Plan(k, [1752, 806.6], [1758.6, 846]), sl = L(rgb(34, 44, 66), 1, 1.65);
  for (let i = 0; i < 4; i++) { const u = 3.5 + i * 9.2, P = (e: number, y: number, v: number): V3 => s.p(u + e, y, v), q: [V3, V3, V3, V3] = [P(0, 20.4, 3.5), P(6.4, 17.4, 3.5), P(6.4, 17.4, 24), P(0, 20.4, 24)]; k.quad('metal', q[3], q[2], q[1], q[0], sl), k.quad('metal', q[0], q[1], q[2], q[3], L(rgb(120, 122, 122))); for (const v of [4, 13.7, 23.4]) k.bar('metal', P(0.2, 16, v), P(0.2, 20.3, v), 0.14, 0.14, L(rgb(186, 190, 190))), k.bar('metal', P(6.2, 16, v), P(6.2, 17.5, v), 0.14, 0.14, L(rgb(186, 190, 190))), k.detail(() => k.bar('metal', P(0.2, 16.2, v), P(6.2, 17.3, v), 0.07, 0.07, L(STEEL))); }
  // flags by the corner, the glazed roof over the way down
  k.detail(() => { const f = k.faces(top).find((g) => g.n[1] < -0.7)!; for (let i = 0; i < 4; i++) { const q = f.xz(3 + i * 1.1, 2.4); k.tube('metal', q[0], q[1], 0.05, -0.6, 8.6, L(rgb(196, 198, 200)), 8); const g = new Face(k, [q[0], q[1]], [q[0] - 1.5, q[1] - 0.5]); for (const o of [g, new Face(k, g.b, g.a)]) o.rect('metal', 0, o.len, 6.9, 8.4, 0, L(i === 1 ? rgb(66, 120, 128) : rgb(196, 198, 196))); } camera(f, 20, 4.6, 0.1); });
  for (let j = 0; j < 2; j++) { const c: V2 = [1749.6 + j * 1.4, 779.2 + j * 7.4], N = 9; for (let i = 0; i < N; i++) { const t = (x: number): V3 => [c[0] - 3.4 + x * 6.8, 3.4 + Math.sin(x * Math.PI) * 1.1, 0], p = t(i / N), q = t((i + 1) / N), e = (v: V3, z: number): V3 => [v[0], v[1], z]; k.quad('glass', e(p, c[1] + 3.2), e(q, c[1] + 3.2), e(q, c[1] - 3.2), e(p, c[1] - 3.2), { col: rgb(40, 84, 110), aux: [0.03, 0.03, -1] }); } for (const z of [-3.2, 0, 3.2]) for (const x of [-3.3, 3.3]) k.tube('metal', c[0] + x, c[1] + z, 0.09, -0.8, 3.45, L(rgb(168, 172, 172)), 8); }
}
