// 서엑스 (the convention and exhibition centre of 삼성동, which the map has as one low lump; docs/districts/samsung.md 2): the north hall under
// its long silver vault, the west wing with rows of skylights, the white-roofed south hall, the low block with cars on its roof, the glass
// wing along 영동대로 and the glass drum of the east gate under a dark ring on round columns. `plaza`: the square before it with
// the mall's wide flat canopy between the drum and the trade tower, the black glass pavilion, bowls of green, beds with pines.
import { bollards, box4, camera, canopy, downlights, frame, hall, L, paving, rgb, rng, roundBed, shade, storeys, bands, fins, tree, wall, type Kit, type RGB, type V2, type V3 } from './parts';
import { bench, roofRow } from './parts';

export const Q = frame([11678.9, 4884.9], [0.916, -0.4012]);
const PANEL = rgb(178, 174, 166), SILVER = rgb(158, 162, 166), BLUE = rgb(50, 70, 88), DRUM: V2 = [11920, 5089], RD = 41;
const stone = L(PANEL, 1.8, 0.9);
/** A hall: stone panels with a band of glass at street level and one high up. */
function mass(k: Kit, ring: V2[], h: number, o: { roof?: RGB; glass?: (i: number) => boolean; low?: number } = {}) {
  for (const [i, f] of k.faces(ring).entries()) {
    const e = f.len; f.rect('stone', 0, e, 0, h, 0, stone); f.rect('stone', 0, e, 0, 1, 0.05, L(rgb(104, 100, 96), 1.2, 0));
    if (e > 20 && (o.glass?.(i) ?? true)) { storeys(f, 3, e - 3, 1.2, o.low ?? 5.4, 4.2, 2.4, rgb(44, 56, 62), { d: 0.03, use: 2, rows: 1 }); for (let y = 9; y < h - 4; y += 6.5) storeys(f, 3, e - 3, y, y + 2.4, 2.4, 2.4, rgb(48, 60, 68), { d: 0.03, rows: 1 }); k.detail(() => { for (let u = 3; u < e - 2; u += 9.6) f.box('stone', u - 0.35, u + 0.35, 0, h, 0, 0.3, L(shade(PANEL, 0.9), 0.7, 0.9)); camera(f, 4, 5.8, 0.06); }); }
  }
  k.roof('stone', ring, h, 1, 0.5, stone, { col: o.roof ?? rgb(120, 122, 118) });
}
export function coex(k: Kit) {
  // the north hall: eaves at 24 m, the vault's ridge along the hall (어림: its height and the way it runs)
  const N = box4(Q, 0, 120, 0, 165), EV = 24, UP = 7; mass(k, N, EV, { glass: (i) => i !== 2 });
  const arc = (u: number) => EV + 0.4 + UP * (1 - ((u - 60) / 62) ** 2), seam = L(SILVER, 0.5, 0), y3 = (p: V2, y: number): V3 => [p[0], y, p[1]];
  for (let i = 0; i < 12; i++) { const a = -2 + i * (124 / 12), b = a + 124 / 12; k.quad('metal', y3(Q(a, 167), arc(a)), y3(Q(b, 167), arc(b)), y3(Q(b, -2), arc(b)), y3(Q(a, -2), arc(a)), seam); }
  for (const v of [-2, 167]) { const f = wall(k, Q(-2, v), Q(122, v), Q(60, v < 0 ? -200 : 400)), r = Math.hypot(f.a[0] - Q(-2, v)[0], f.a[1] - Q(-2, v)[1]) < 0.1, pts: V2[] = []; for (let i = 0; i <= 12; i++) { const u = -2 + (i * 124) / 12; pts.push([r ? u + 2 : 122 - u, arc(u)]); } f.plate('metal', [[r ? 0 : 124, EV - 0.6], [r ? 124 : 0, EV - 0.6], ...(r ? pts.reverse() : pts)], 0, 0, L(shade(SILVER, 0.85), 1.2, 0)); }
  for (const u of [-2, 122]) { const f = wall(k, Q(u, -2), Q(u, 167), Q(u < 0 ? -200 : 300, 80)); f.box('metal', 0, f.len, EV - 0.6, EV + 0.5, -1, 0, L(shade(SILVER, 0.8), 2.4, 0)); }
  // the front on 봉은사로: four storeys of glass between stone ends, a canopy the length of the doors, the name
  const nf = wall(k, Q(0, 0), Q(120, 0), Q(60, -200)); storeys(nf, 14, 106, 0.3, 19, 4.6, 2.3, BLUE, { d: 0.25, use: 2 }); fins(nf, 14, 106, 0.3, 19, 4.6, 0.12, 0.5, L(rgb(168, 172, 174)), 0.25); canopy(nf, 40, 80, 4.4, 4.5, rgb(120, 124, 126), { posts: true });
  nf.letters('ss_coex', 60, 20.2, 2.6, { col: rgb(52, 60, 84), d: 0.1, t: 0.25, day: 0.1, night: 1.6 });
  k.detail(() => { nf.wash(14, 106, 19.4, 23.5, 0.03, rgb(60, 64, 70)); for (const u of [46, 60, 74]) nf.box('metal', u - 1.5, u + 1.5, 0.3, 2.9, 0.26, 0.34, L(rgb(70, 74, 78), 0, 0.5)); });
  // the west wing: three storeys of offices, rows of skylights on its roof
  const Wg = box4(Q, -61, 0, 55, 192); mass(k, Wg, 17, { low: 4.4 }); k.detail(() => { for (let v = 62; v < 186; v += 7.2) for (const u of [-52, -38, -24, -10]) { const c = Q(u, v); k.box('metal', c[0], 16, c[1], 5.4, 2.1, 1.3, Math.atan2(0.4012, 0.916), L(rgb(196, 198, 196), 1.2, 0)); } });
}
/** The link with its green roof, the white-roofed south hall, the block east of it, the low block with cars on its roof. */
export function south(k: Kit) {
  // the link with its green roof, the white-roofed south hall, the block east of it, the low block with cars on its roof
  mass(k, box4(Q, 0, 124, 165, 195), 19, { roof: rgb(84, 112, 84), glass: () => false });
  const SH = box4(Q, -46, 72, 195, 265); mass(k, SH, 25, { roof: rgb(206, 208, 206), glass: (i) => i === 3 }); k.detail(() => { for (let u = -40; u < 70; u += 5.5) { const a = Q(u, 198), b = Q(u, 262); k.bar('metal', [a[0], 24.2, a[1]], [b[0], 24.2, b[1]], 0.18, 0.12, L(rgb(178, 180, 178))); } });
  mass(k, box4(Q, 72, 155, 195, 246), 21, { glass: () => false }); const SB = box4(Q, -46, 157.5, 265, 341); mass(k, SB, 17, { roof: rgb(96, 96, 94) });
  k.detail(() => { const w = L(rgb(188, 188, 182)); for (const v of [280, 297, 314, 331]) for (let u = -38; u < 120; u += 2.6) { const a = Q(u, v - 2.5), b = Q(u, v + 2.5); k.bar('conc', [a[0], 16.04, a[1]], [b[0], 16.04, b[1]], 0.12, 0.02, w); } const f = wall(k, Q(-46, 341), Q(157.5, 341), Q(0, 600)); roofRow(k, f, 130, 190, 16, -8, 7, { units: 9 }); });
}
/** The glass wing along the road, the drum of the east gate, the mall's doors south of it. */
export function gate(k: Kit) {
  // the glass wing on the road: blue glass in storeys behind fins, a stone foot
  const EW: V2[] = [Q(123.7, 122.8), Q(140.6, 155.2), Q(154, 171.8), Q(158.6, 191.3), Q(155.3, 246.1), Q(124, 246), Q(124, 165)], EH = 24;
  for (const f of k.faces(EW)) { const m = f.xz(f.len / 2, 2), inn = (m[0] - Q(0, 0)[0]) * 0.916 + (m[1] - Q(0, 0)[1]) * -0.4012 < 126; if (inn) { f.rect('stone', 0, f.len, 0, EH, 0, stone); continue; } storeys(f, 0.6, f.len - 0.6, 4.8, EH - 1, 4.8, 1.6, BLUE, { d: 0.1 }); bands(f, 0, f.len, 4.8, EH, 4.8, 0.7, 0.32, L(rgb(170, 174, 176), 1.6, 0)); f.rect('stone', 0, f.len, 0, 0.8, 0.12, L(rgb(100, 98, 94), 1.2, 0)); f.glass(0.8, f.len - 0.8, 0.8, 4.6, 0, { nu: Math.max(2, Math.round(f.len / 2.4)), nv: 1, col: rgb(40, 52, 58), use: 2 }); k.detail(() => { f.wash(1, f.len - 1, 4.8, 9, 0.12, rgb(50, 56, 60)); camera(f, 2, 4.2, 0.02); }); }
  k.roof('metal', EW, EH, 1, 0.5, L(rgb(168, 172, 174), 1.6, 0));
  // the drum of the east gate: glass in four storeys, a dark ring at 7 m on round columns
  const M = 40, ring = Array.from({ length: M }, (_, i): V2 => [DRUM[0] + Math.cos((i / M) * 6.2832) * RD, DRUM[1] + Math.sin((i / M) * 6.2832) * RD]), DH = 27, out = (p: V2) => (p[0] - DRUM[0]) * 0.916 + (p[1] - DRUM[1]) * -0.4012 > 6;
  for (const f of k.faces(ring)) { const e = f.len, o = out(f.xz(e / 2)); if (!o) { f.rect('stone', 0, e, 17, DH, 0, stone); continue; } f.glass(0, e, 8.4, DH - 1.2, 0, { nu: 3, nv: 8, col: rgb(58, 76, 90), line: 0.03 }); f.rect('metal', 0, e, DH - 1.2, DH, 0.1, L(rgb(70, 74, 80), 2, 0)); f.glass(0, e, 0.4, 7, -0.6, { nu: 2, nv: 2, col: rgb(38, 48, 54), use: 2 }); f.rect('stone', 0, e, 0, 0.4, -0.55, L(rgb(96, 94, 90))); f.box('metal', -0.05, e + 0.05, 7, 8.4, -0.6, 4.2, L(rgb(52, 54, 58), 2.2, 0), false); k.detail(() => downlights(f, 0.5, e, 6.98, 0.6, 4, 3.2)); }
  for (let i = 0; i < M; i += 2) { const p: V2 = [DRUM[0] + Math.cos(((i + 0.5) / M) * 6.2832) * (RD + 3.4), DRUM[1] + Math.sin(((i + 0.5) / M) * 6.2832) * (RD + 3.4)]; if (out(p)) k.tube('metal', p[0], p[1], 0.42, 0, 7, L(rgb(64, 64, 66), 0, 0), 12); }
  k.cap('metal', ring, DH, L(rgb(96, 116, 100), 1.8, 1.8));
  // its name on the ring towards the road, banners in the glass above
  const fs = k.faces(ring).filter((f) => out(f.xz(f.len / 2))).sort((a, b) => b.n[0] * 0.916 - b.n[1] * 0.4012 - (a.n[0] * 0.916 - a.n[1] * 0.4012));
  fs[0].letters('ss_coex', fs[0].len / 2, 7.25, 0.9, { col: rgb(226, 226, 220), d: 4.25, t: 0.12, day: 0.12, night: 1.8 });
  k.detail(() => { for (const [i, f] of [fs[3], fs[4]].entries()) f.pic(i ? 'ss_fair2' : 'ss_fair1', -f.len * 0.9, f.len * 1.9, 11, 21, 0.06, 0.5, 0, 'sign'); });
  // the mall's doors in the notch south of the drum
  const nd = wall(k, Q(157.5, 319.6), Q(157.5, 341), Q(400, 330)); hall(nd, 1, nd.len - 1, 0.05, 5.6, { d: 0.02, deep: 10, doors: [nd.len / 2 - 3, nd.len / 2 + 3], turn: [nd.len / 2], lifts: 0, gates: 0, desk: NaN, lights: 'discs', floor: rgb(170, 166, 158), wall: rgb(176, 170, 158), ceil: rgb(196, 194, 188), col: rgb(90, 92, 96), seed: 61, people: 0 });
  nd.letters('ss_mall', nd.len / 2, 6.1, 0.9, { col: rgb(60, 62, 70), d: 0.1, t: 0.1, day: 0.1, night: 1.7 });
}

/** The square before the east gate (outside the map's outlines: places.ts OUTSIDE has what must be walked round). */
export function plaza(k: Kit) {
  // granite slabs in two tones, a band of darker stone every 12 m
  paving(k, box4(Q, 160, 199, 318, 372), rgb(148, 144, 136), 0.9); paving(k, box4(Q, 181.5, 199, 236, 318), rgb(150, 146, 138), 0.9);
  k.detail(() => { for (let v = 240; v < 372; v += 12) k.cap('stone', box4(Q, v < 318 ? 182 : 161, 198.5, v, v + 1.2), 0.035, L(rgb(108, 104, 100), 0.6, 0.6)); });
  // the canopy of the mall's way in: a thin flat roof 56 m long on slender columns, its underside a quilt of lit diamonds
  const C = box4(Q, 150, 172, 316, 372), CY = 6.6; k.block('metal', C, CY, CY + 0.7, L(rgb(176, 178, 180), 2.2, 0), false); k.cap('metal', C, CY, L(rgb(150, 150, 160), 2, 2), true);
  for (const [u, v] of [[152, 318], [170, 318], [170, 334], [170, 355], [152, 370], [170, 370]]) { const p = Q(u, v); k.tube('metal', p[0], p[1], 0.3, 0, CY, L(rgb(170, 172, 174)), 12); }
  const cf = wall(k, Q(172, 316), Q(172, 372), Q(400, 344)); cf.letters('ss_mall', cf.len / 2, CY + 0.12, 0.46, { col: rgb(60, 62, 70), d: 0.03, t: 0.06, day: 0.1, night: 1.6 });
  k.detail(() => { const R = rng(9); for (let u = 152; u < 171; u += 3) for (let v = 318; v < 371; v += 3) { const p = Q(u + 1.5, v + 1.5), c: RGB = R() < 0.5 ? rgb(170, 160, 255) : rgb(255, 214, 170); k.quad('lamp', [p[0] + 0.5, CY - 0.02, p[1]], [p[0], CY - 0.02, p[1] - 0.5], [p[0] - 0.5, CY - 0.02, p[1]], [p[0], CY - 0.02, p[1] + 0.5], L(c, 1.2, 0, 0)); } });
  // the pavilion: three storeys of clear glass in a black frame, stairs seen in it
  const PV = box4(Q, 180, 192, 320, 332); for (const f of k.faces(PV)) { for (let j = 0; j < 3; j++) f.glass(0.3, f.len - 0.3, 0.3 + j * 4, 4 + j * 4, 0, { nu: 4, nv: 2, col: rgb(46, 56, 58), line: 0.05, use: 2 }); for (let j = 0; j <= 3; j++) f.box('metal', 0, f.len, j * 4 - 0.02, j * 4 + 0.3, -0.1, 0.12, L(rgb(32, 33, 36), 0, 0)); for (const u of [0, f.len / 2, f.len]) f.box('metal', u - 0.15, u + 0.15, 0, 12.3, -0.1, 0.14, L(rgb(32, 33, 36), 0, 0)); }
  k.cap('metal', PV, 12.3, L(rgb(44, 46, 50), 1.5, 1.5));
  // bowls of dark stone with clipped green (8), benches, beds with pines along the pavement, a row of posts
  for (const [i, [u, v]] of [[176, 250], [190, 262], [178, 276], [191, 290], [177, 302], [188, 340], [176, 356], [190, 362]].entries()) {
    const p = Q(u, v), n = 12; for (let j = 0; j < n; j++) { const a = (j / n) * 6.2832, b = ((j + 1) / n) * 6.2832, P = (t: number, r: number, y: number): V3 => [p[0] + Math.cos(t) * r, y, p[1] + Math.sin(t) * r]; k.quad('stone', P(b, 0.5, 0), P(a, 0.5, 0), P(a, 1.3, 0.62), P(b, 1.3, 0.62), L(rgb(54, 54, 56), 0.5, 0.3)); }
    k.detail(() => { for (let j = 0; j < 5; j++) k.shrub(p[0] + Math.cos(j * 1.3) * 0.5, 0.5, p[1] + Math.sin(j * 1.3) * 0.5, 0.75, 70 + i * 5 + j); });
  }
  for (const [i, [v0, v1]] of [[238, 262], [270, 296], [322, 340], [352, 370]].entries()) { const b = box4(Q, 194.5, 198.5, v0, v1); k.block('stone', b, 0, 0.75, L(rgb(84, 84, 86), 1.2, 0.4), false, L(rgb(66, 60, 50))); for (let v = v0 + 1.2; v < v1 - 0.6; v += 1.5) for (const u of [195.5, 197.5]) { const p = Q(u, v); k.shrub(p[0], 0.7, p[1], 0.95, 90 + i * 40 + Math.round(v)); } const c = Q(196.5, (v0 + v1) / 2); k.pine(c[0], 0.7, c[1], 7 + i * 0.4, 31 + i); const c2 = Q(196.5, v0 + 3); tree(k, c2[0], c2[1], 6.5, 35 + i, { y: 0.7 }); }
  k.detail(() => { for (const v of [256, 284, 310]) bench(k, Q(184, v - 1), Q(184, v + 1), { wood: true }); });
  bollards(k, Q(199.3, 300), Q(199.3, 318), 7);
}
