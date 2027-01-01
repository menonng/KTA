// 청진동: the blue glass tower with white blades on 종로 (2015, 23 storeys, 105 m), its low front with a roof terrace, and the corner square with the
// hut over the well found there (docs/districts/jongno.md section 7).
import { Face, rgb, rng, type Kit, type V2, type V3 } from '../../kit';
import { curtain, pad, top, tree } from '../yeouido/blocks';
import { DARK, L, Plan, roofKit, STEEL } from '../yeouido/parts';
import { bed, bench, bollards, camera, canopy, hall, post, racks } from '../yeouido/street';
import { downlights, drape, shopFront, slats, yard } from './downtown';
import { landOf } from './downland';
import { EIGHT_ON } from './pavements';

const WHITE = rgb(204, 206, 206), SEA = rgb(44, 86, 112), DEEP = rgb(20, 44, 62), LOW = rgb(20, 40, 50), GR = rgb(166, 162, 152);

export function towerEight(k: Kit) {
  const p = new Plan(k, [4831.9, -1451.3], [4880.8, -1451.3]), H = 105, PT = 17.6, FH = 3.9, land = landOf('eight', EIGHT_ON), R = rng(8);
  // ---- the tower: back from the street, sheets of glass darker in shifting patches, blades the height of the house from every second or third post
  const tw: V2[] = [[4831.9, -1462], [4875.4, -1462], [4876.6, -1500.8], [4831.9, -1500.9]], F = [0, 1, 2, 3].map((i) => new Face(k, tw[i], tw[(i + 1) % 4])), Y0 = 5.4, n = Math.round((H - 4.6 - Y0) / FH), fh = (H - 4.6 - Y0) / n;
  F.forEach((f, q) => {
    const nu = Math.round(f.len / 1.5), w = f.len / nu;
    curtain(f, 0, f.len, Y0, H - 4.6, 0, { w, h: fh, col: SEA, line: 0.025, rail: [0.16, 0.05], railCol: rgb(70, 100, 116) }), f.glass(0, f.len, H - 4.6, H, 0, { nu, nv: 1, col: rgb(78, 118, 140), line: 0.03, use: -1 });
    // (panes printed dark: one to three storeys high, two posts wide)
    for (let i = 0; i < nu * 1.7; i++) { const a = Math.floor(R() * (nu - 1)) * w, j = Math.floor(R() * (n - 2)), m = 1 + Math.floor(R() * 2); f.glass(a, a + w, Y0 + j * fh + 0.1, Y0 + (j + m) * fh - 0.1, 0.02, { nu: 1, nv: m, col: R() < 0.7 ? DEEP : rgb(90, 130, 148), line: 0.01 }); }
    for (let i = 0, s = 0; i <= nu; i += [2, 2, 3, 2, 1][(s + q) % 5], s++) slats(f, Math.min(f.len - 0.12, i * w), 1, 1, 0.12, q === 0 ? PT : Y0, H + (s % 3 ? 0 : 0.8), 0, 0.42, L(WHITE));
    k.detail(() => slats(f, 0.02, nu, w, 0.05, q === 0 ? PT : Y0, H - 4.6, 0, 0.08, L(rgb(96, 122, 136))));
  });
  top(k, tw, H, 3.2, rgb(160, 168, 170)), roofKit(p, 8, 38, -44, -16, H - 3.2, 21), pad(k, p.xz(17, -30), 6, H + 0.4, 0);
  F[0].letters('jongno_sea', F[0].len - 11, H - 3.7, 2.5, { col: rgb(212, 214, 212), d: 0.45, t: 0.2, day: 0.2, night: 1.5 }), F[1].letters('jongno_sea', 11, H - 3.7, 2.5, { col: rgb(212, 214, 212), d: 0.45, t: 0.2, day: 0.2, night: 1.5 });
  // ---- the low front: dark glass five storeys high behind white blades 2.7 m apart
  const P0 = p.rect(0, 48.9, -10.7, 0), s = p.face(0, 0, 48.9, 0), e = p.face(48.9, 0, 48.9, -10.5), w = p.face(0, -10.7, 0, 0), nb = p.face(48.9, -10.5, 43.6, -10.5);
  for (const f of [s, e, w, nb]) {
    const m = Math.max(1, Math.round(f.len / 1.36)), b = f === s || f === e ? 4.6 : 0; f.glass(0, f.len, b, PT - 0.9, 0, { nu: m, nv: Math.round((PT - b) / 3.3), col: LOW, line: 0.03, use: 2 }), f.rect('metal', 0, f.len, PT - 0.9, PT, 0.02, L(rgb(150, 154, 154), 2.7, 0));
    slats(f, 0, Math.round(f.len / 2.72) + (f.len > 8 ? 1 : 0), f.len > 8 ? (f.len - 0.16) / Math.round(f.len / 2.72) : 2.7, 0.16, b ? 1.2 : 0, PT, 0, 0.5, L(WHITE));
    k.detail(() => { for (const y of [b || 4.6, 8, 11.2, 14.4]) f.box('metal', 0, f.len, y - 0.08, y + 0.08, 0, 0.1, L(rgb(56, 66, 72))); });
  }
  shopFront(s, 0.2, 48.7, 0.02, 4.6, -0.05, ['cafe', 'bank', 'bakery', 'bank', 'beauty', 'cafe', 'clothes'], 4, { doors: [5, 19, 33, 42.6], col: rgb(40, 46, 50), step: 1.36, transom: 2.6 });
  shopFront(e, 0.2, 10.3, 0.02, 4.6, -0.05, ['bank', 'bank'], 6, { doors: [5], col: rgb(40, 46, 50), step: 1.36 });
  for (const f of [s, e, w, F[1], F[2], F[3]]) f.rect('stone', 0, f.len, -1.2, 0.02, 0.02, L(rgb(96, 96, 94), 1.2, 0.6));
  s.letters('jongno_farm', 43.6, 15.2, 1.15, { col: rgb(206, 170, 70), d: 0.55, t: 0.16, day: 0.15, night: 1.4 }), e.letters('jongno_farm', 5.3, 15.2, 1.15, { col: rgb(206, 170, 70), d: 0.55, t: 0.16, day: 0.15, night: 1.4 });
  s.letters('jongno_ears', 35, 13.2, 0.95, { col: rgb(64, 126, 176), d: 0.55, t: 0.14, day: 0.1, night: 1.3 }), s.letters('jongno_rings', 31, 5.1, 0.55, { col: rgb(210, 208, 202), d: 0.16, t: 0.1, night: 1.2 });
  // the terrace: a white house for the stair, parasols, tubs, a rail of glass
  k.roof('metal', P0, PT, 0.5, 0.3, L(rgb(160, 164, 164)), L(rgb(150, 138, 116), 0.3, 3)), k.box('metal', ...p3(p, 18, PT - 0.5, -5.6), 7.6, 3.4, 2.5, p.yaw, L(rgb(190, 190, 186), 1.5, 1.5));
  k.detail(() => {
    for (const f of [s, e]) f.pane(0.3, f.len - 0.3, PT, PT + 1.05, -0.2, 0.1, 0.9), f.box('metal', 0.3, f.len - 0.3, PT + 1.03, PT + 1.08, -0.23, -0.17, L(STEEL));
    for (const [u, v] of [[31, -4], [35, -6.5], [39.5, -3.6], [5, -5]]) { const q = p.xz(u, v), N = 8; k.tube('metal', q[0], q[1], 0.04, PT - 0.5, PT + 2.3, L(STEEL), 6); for (let i = 0; i < N; i++) { const A = (i / N) * 6.283, B = ((i + 1) / N) * 6.283, a: V3 = [q[0] + Math.cos(A) * 1.7, PT + 1.75, q[1] + Math.sin(A) * 1.7], b: V3 = [q[0] + Math.cos(B) * 1.7, PT + 1.75, q[1] + Math.sin(B) * 1.7], t: V3 = [q[0], PT + 2.35, q[1]]; k.tri('conc', b, a, t, L(rgb(204, 202, 196))), k.tri('conc', a, b, t, L(rgb(150, 148, 142))); } k.tube('metal', q[0], q[1], 0.5, PT + 0.2, PT + 0.24, L(rgb(120, 96, 70)), 10); }
    for (let u = 27; u < 47; u += 1.1) k.shrub(...p3(p, u, PT - 0.5, -9.6), 0.5, Math.round(u * 7)); for (let u = 1.2; u < 9; u += 1.2) k.shrub(...p3(p, u, PT - 0.5, -1), 0.45, Math.round(u * 11));
    for (const f of [s, e]) camera(f, 0.9, 4.3, 0.1), f.wash(1, f.len - 1, 4.6, 7.5, 0.12, rgb(40, 46, 52));
  });
  // ---- the way in from the square: a hall behind the tower's east wall under a dark canopy; its west and north walls
  const E = F[1]; hall(E, 1, 20, 0.02, Y0, { deep: 9, doors: [4.4, 15.4], turn: [9.8], seed: 8, wall: rgb(188, 180, 166), ceil: rgb(190, 186, 178), lights: 'lines', lifts: 3, people: 4, desk: 14 }), canopy(E, 5, 15, 3.9, 4.2, rgb(46, 48, 52), { ties: 3 });
  shopFront(E, 20, 38.6, 0.02, Y0, 0, ['cafe', 'office', 'books'], 9, { doors: [25, 32], col: DARK }), k.detail(() => downlights(E, 5, 15, 0.5, 4, 3.9, 6, 3));
  for (const f of [F[2], F[3]]) { f.rect('stone', 0, f.len, 0.02, Y0, 0, L(GR, 1.2, 0.6)); k.detail(() => { for (let u = 3; u < f.len - 4; u += 6) f.box('metal', u, u + 3.4, 0.4, 2.9, 0, 0.08, L(rgb(110, 114, 116), 0, 0.12), true), f.box('metal', u, u + 3.4, 3.3, 4.6, 0, 0.1, L(rgb(70, 74, 76), 0, 0.1), true); }); }
  // ---- the pavement and the square
  yard(p, -6, 58, 0, 2.2, land, rgb(160, 156, 146), { slab: 0.6, band: 8 }), yard(p, 49, 61, -50, 0, land, rgb(178, 172, 158), { slab: 0.9, band: 5, bandCol: rgb(120, 116, 106), step: 4 }), yard(p, 44.6, 49, -50, -10.6, land, rgb(178, 172, 158), { slab: 0.9, step: 4.4 });
}
const p3 = (p: Plan, u: number, y: number, v: number): V3 => p.p(u, y, v);

/** The square at the corner: the hut over the old well, a white eight that leans, trees in round beds, benches, lamps. */
export function eightSquare(k: Kit) {
  const p = new Plan(k, [4831.9, -1451.3], [4880.8, -1451.3]), land = landOf('eight', EIGHT_ON), R = rng(3);
  drape(k, land, () => {
    // ---- the well: a low ring of old stone under a roof of shingles on six posts
    const c = p.xz(55, -5.5), P6 = (r: number, i: number): V2 => [c[0] + Math.cos((i / 6) * 6.2832 + 0.3) * r, c[1] + Math.sin((i / 6) * 6.2832 + 0.3) * r], ring = (r: number) => Array.from({ length: 6 }, (_, i) => P6(r, i));
    k.block('stone', ring(2.5), -0.3, 0.3, L(rgb(140, 134, 122), 0.8, 0.5)), k.tube('stone', c[0], c[1], 0.95, 0.3, 1.05, L(rgb(128, 118, 102), 0.5, 0.35), 14), k.tube('metal', c[0], c[1], 0.72, 1.05, 1.07, L(rgb(18, 20, 22)), 14);
    for (let i = 0; i < 6; i++) { const a = P6(2.1, i); k.tube('conc', a[0], a[1], 0.13, 0.3, 2.7, L(rgb(92, 70, 52)), 10); const e0 = P6(3.1, i), e1 = P6(3.1, i + 1), a3: V3 = [e0[0], 2.7, e0[1]], b3: V3 = [e1[0], 2.7, e1[1]], t: V3 = [c[0], 4.5, c[1]];
      for (let j = 0; j < 7; j++) { const s = j / 7, q = (j + 1) / 7, lift = 0.05, M = (x: V3, h: number, up: number): V3 => [x[0] + (t[0] - x[0]) * h, x[1] + (t[1] - x[1]) * h + up, x[2] + (t[2] - x[2]) * h]; k.quad('conc', M(b3, s, lift), M(a3, s, lift), M(a3, q, 0), M(b3, q, 0), L(rgb(104 + 8 * (j % 2), 88 + 7 * (j % 2), 70), 0.22, 0)); }
      k.tri('conc', a3, b3, [c[0], 2.95, c[1]], L(rgb(112, 86, 62), 0.2, 0)); k.bar('conc', [a[0], 2.6, a[1]], [P6(2.1, i + 1)[0], 2.6, P6(2.1, i + 1)[1]], 0.14, 0.2, L(rgb(92, 70, 52))); }
    k.detail(() => { const f = new Face(k, p.xz(52.4, -1.9), p.xz(54, -1.9)); f.box('stone', 0, 1.6, 0, 0.9, -0.3, 0, L(rgb(96, 94, 90))), f.letters('jongno_well', 0.8, 0.5, 0.18, { col: rgb(212, 208, 196), d: 0, t: 0.01, night: 0.3 }); });
    // ---- a figure of eight of white steel, leaning (not the work that stands there: only that there is an eight)
    const o = p.xz(51.6, -12), N = 40, at = (t: number): V3 => { const a = (t / N) * 6.2832, y = 2.5 + 2.1 * Math.cos(a), x = 1.15 * Math.sin(2 * a); return [o[0] + x, y, o[1] + 0.5 * Math.sin(a) + (y - 2.5) * 0.12]; };
    for (let i = 0; i < N; i++) k.bar('metal', at(i), at(i + 1), 0.42, 0.42, L(rgb(206, 206, 202))); k.box('stone', o[0], -0.2, o[1], 1.2, 0.5, 0.8, 0, L(rgb(120, 118, 112), 1, 0));
    // ---- beds and trees
    for (const [i, [u, v, r]] of ([[54, -15.5, 1.5], [57.5, -20, 1.7], [53, -24, 1.6], [57.6, -29, 1.5], [53.4, -34, 1.7], [57.4, -39.5, 1.5], [52.6, -44, 1.5], [58, -46.5, 1.2]] as const).entries()) {
      const q = p.xz(u, v), rg = Array.from({ length: 14 }, (_, j) => [q[0] + Math.cos(j * 0.4488) * r * 1.25, q[1] + Math.sin(j * 0.4488) * r] as V2);
      bed(k, rg, { h: 0.34, col: rgb(150, 146, 136), seed: 20 + i, dense: 1.3 }), tree(k, q[0], q[1], 5.5 + 2 * R(), 20 + i, { y: 0.2 });
    }
    for (const u of [3, 12.5, 22, 31.5, 41]) tree(k, ...p.xz(u, 6.4), 8 + R(), Math.round(u * 3));
    k.detail(() => { for (const v of [-18, -26.5, -37]) bench(k, p.xz(51, v), p.xz(51, v - 2), { wood: true }); for (const v of [-10, -22, -33, -43]) post(k, ...p.xz(60, v), 5, 3.14); bollards(k, p.xz(61, 0), p.xz(61, -48), 17, 0.09, 0.8), racks(k, p.xz(46, -46.5), p.xz(46, -43.5), 4); });
  });
}
