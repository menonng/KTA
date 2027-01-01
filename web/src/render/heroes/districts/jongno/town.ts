// 청진동: the officetel of ivory piers and green glass on 종로 (2007, 20 storeys, 87 m) over a grey block of shops and a lower one with a garden on its roof
// (docs/districts/jongno.md section 7).
import { Face, rgb, rng, type Kit, type V2 } from '../../kit';
import { curtain, pad, punch, top, tree } from '../yeouido/blocks';
import { DARK, L, Plan, roofKit, STEEL } from '../yeouido/parts';
import { bench, bollards, camera, canopy, hall, racks } from '../yeouido/street';
import { boxTree, downlights, drape, rows, seq, shopFront, slats, yard } from './downtown';
import { landOf } from './downland';
import { TOWN_ON } from './pavements';

const IVORY = rgb(170, 156, 132), JADE = rgb(28, 62, 60), GREY = rgb(112, 114, 114), SLATE = rgb(76, 80, 82), AMBER = rgb(138, 104, 66), PALEJ = rgb(92, 120, 106);

export function jongnoTown(k: Kit) {
  const p = new Plan(k, [4764.9, -1466.4], [4825.2, -1466.2]), land = landOf('town', TOWN_ON), P1 = 25.4, LOW = 17.2, H = 86.8, CR = 76.4, R = rng(5);
  // ---- the tower: thirteen strips of green glass between ivory piers of pillowed blocks, louvres over them, a crown of amber and green panels
  const U0 = 9, U1 = 60.3, V0 = -62, V1 = -18, T = [p.face(U0, V1, U1, V1), p.face(U1, V1, U1, V0), p.face(U1, V0, U0, V0), p.face(U0, V0, U0, V1)], ring = p.rect(U0, U1, V0, V1), fh = (CR - 2.2 - P1) / 15;
  for (const f of T) {
    const n = Math.round(f.len / 3.95), w = f.len / n;
    punch(f, 0, f.len, P1, CR - 2.2, { w, h: fh, pier: 1.62, band: 0.34, deep: 0.35, back: 0.24, mat: 'stone', col: IVORY, joint: [1.62, fh / 3], glass: JADE, bandCol: rgb(56, 92, 86), nu: 2, nv: 2, use: 1, line: 0.03 });
    f.rect('metal', 0, f.len, CR - 2.2, CR, -0.1, L(rgb(96, 104, 98), 0, 0.22)), slats(f, -0.5, n + 1, w, 1, CR - 2.2, CR, -0.1, 0.12, L(IVORY));
    k.detail(() => { rows(f, 0, f.len, [CR - 0.1], 0.3, 0, 0.3, L(rgb(140, 140, 130))); });
    // the crown
    const m = Math.round(f.len / 1.3), q = f.len / m; f.glass(0, f.len, CR + 0.2, H, -0.06, { nu: m, nv: 3, col: rgb(58, 76, 74), line: 0.05, dark: false, use: 0 });
    for (let i = 0; i < m; i++) { const c = [AMBER, 0, PALEJ, AMBER, 0, 0][i % 6]; if (c) f.rect('metal', i * q + 0.05, (i + 1) * q - 0.05, CR + 0.3, H - 0.1, 0, L(c as never, 0, 3.4)); }
    k.detail(() => { rows(f, 0, f.len, seq(CR + 0.2, 4, 3.45), 0.1, 0, 0.1, L(rgb(150, 142, 120))), slats(f, 0, m + 1, q, 0.05, CR + 0.2, H, 0, 0.1, L(rgb(140, 138, 124))); for (let i = 1; i < n; i += 2) for (let j = 0; j < 15; j += 5) f.box('metal', i * w - 0.12, i * w + 0.12, P1 + j * fh + 1.5, P1 + j * fh + 2.5, 0.01, 0.12, L(rgb(70, 74, 72))); });
  }
  top(k, ring, H, 2.4, rgb(150, 146, 134)), roofKit(p, U0 + 6, U1 - 8, V0 + 6, V1 - 6, H - 2.4, 12), pad(k, p.xz(24, -42), 6, H + 0.3, p.yaw);
  // ---- the grey block: bands of glass and metal, louvres at its head. The map's outline is stepped in at the north-west
  const block: V2[] = [p.xz(0, -49), p.xz(11, -49), p.xz(10.6, -65.8), p.xz(60.5, -65.4), p.xz(60.3, 0), p.xz(29, 0), p.xz(29, -15), p.xz(0, -15)], low: V2[] = p.rect(0, 29, -15, 0);
  const deck = (f: Face, y1: number, seed: number) => {
    const m = Math.max(1, Math.round(f.len / 1.55)), w = f.len / m, fl = Math.round((y1 - 2.2 - 4.8) / 4.1), h = (y1 - 2.2 - 4.8) / fl; f.glass(0, f.len, 4.8, y1 - 2.2, -0.12, { nu: m, nv: fl, col: rgb(74, 92, 94), line: 0.035, use: 2 });
    rows(f, 0, f.len, seq(4.8, fl + 1, h), 1.15, -0.12, 0.04, L(GREY, 1.55, 1.15)), f.rect('metal', 0, f.len, y1 - 2.2, y1, 0.04, L(SLATE, 1.55, 0.2)), slats(f, 0, Math.floor(f.len / (w * 4)) + 1, w * 4, 0.5, 4.6, y1, -0.1, 0.1, L(SLATE, 0, 1.1));
    k.detail(() => { slats(f, 0, m, w, 0.06, 4.8, y1 - 2.2, 0, 0.08, L(rgb(90, 94, 96))); for (let u = 2 + (seed % 3); u < f.len - 4; u += 9) f.box('metal', u, u + 3.1, 5.0 + 1.3, 5.0 + 1.3 + 1.6, -0.1, 0.02, { col: rgb(186, 184, 172), aux: [0, 0, 0] }); });
  };
  k.faces(block).forEach((f, i) => { const m = f.xz(f.len / 2), inner = Math.abs(m[0] - 4794) < 1.5 || (Math.abs(m[1] + 1481.4) < 1 && m[0] < 4794); inner ? f.rect('metal', 0, f.len, LOW - 1, P1, 0, L(GREY, 1.55, 1.15)) : deck(f, P1, i); });
  k.faces(low).forEach((f, i) => { const m = f.xz(f.len / 2); if (m[1] > -1468 || m[0] < 4766) deck(f, LOW, 20 + i); });
  top(k, block, P1, 0.7, rgb(120, 122, 120)), k.roof('metal', low, LOW, 0.5, 0.35, L(SLATE), L(rgb(74, 88, 52)));
  // the garden on the lower one: small trees and bushes that hang over its edge
  for (let i = 0; i < 8; i++) tree(k, ...p.xz(2 + R() * 25, -2 - R() * 11), 3.2 + 1.5 * R(), 70 + i, { y: LOW - 0.5 });
  k.detail(() => { for (let u = 0.8; u < 28.5; u += 0.95) k.shrub(...p.p(u, LOW - 0.35, -0.75), 0.62, Math.round(u * 17)); for (let v = 1.5; v < 14; v += 1) k.shrub(...p.p(0.8, LOW - 0.35, -v), 0.58, Math.round(v * 19)); });
  // ---- the street: shops, the way up to the flats, signs on a dark band
  const s = p.face(0, 0, 60.3, 0), e = p.face(60.3, 0, 60.5, -65.4), w = p.face(0, -49, 0, 0), nn = p.face(60.5, -65.4, 10.6, -65.8);
  for (const f of [s, e, w, nn, p.face(10.6, -65.8, 11, -49), p.face(11, -49, 0, -49)]) f.rect('stone', 0, f.len, -1, 0.02, 0.05, L(rgb(90, 90, 88), 1.2, 0.5)), f.len < 20 && f.rect('stone', 0, f.len, 0.02, 4.8, 0, L(GREY, 1.2, 0.6));
  shopFront(s, 0.3, 26, 0.02, 4.1, -0.25, ['cafe', 'market', 'bakery', 'bank'], 11, { doors: [4, 11, 18.4], col: DARK }), hall(s, 26, 36, 0.02, 4.5, { d: -0.25, deep: 8, doors: [28.5, 33.5], turn: [31], seed: 2, wall: rgb(170, 158, 138), lights: 'discs', lifts: 2, desk: 28.4, people: 3 }), shopFront(s, 36, 53, 0.02, 4.1, -0.25, ['bank', 'cafe'], 15, { doors: [39, 47], col: DARK });
  shopFront(e, 0.3, 14, 0.02, 4.1, -0.25, ['cafe', 'bakery', 'books'], 21, { doors: [4, 11], col: DARK }), shopFront(w, 34, 48.7, 0.02, 4.1, -0.25, ['market', 'office'], 25, { doors: [37, 44], col: DARK });
  for (const [f, a, b] of [[s, 53, 60.3], [e, 14, 65.4], [w, 0, 34], [nn, 0, 49.9]] as const) { f.rect('stone', a, b, 0.02, 4.1, 0, L(GREY, 1.2, 0.6)); k.detail(() => { for (let u = a + 2; u < b - 5; u += 8) f.box('metal', u, u + 4.6, 0.1, 3.3, 0, 0.07, L(rgb(132, 136, 136), 0, 0.11), true); }); }
  for (const f of [s, e, w, nn]) f.box('metal', 0, f.len, 4.1, 4.8, -0.2, 0.25, L(rgb(44, 47, 50), 3.1, 0)), k.detail(() => { downlights(f, 1, f.len - 1, -0.1, 0.2, 4.1, Math.round(f.len / 2.4), 1, 0.07), camera(f, 1, 3.9, 0.25), f.wash(1, f.len - 1, 4, 1, 0, rgb(70, 62, 46)); });
  canopy(s, 26.4, 35.6, 4.2, 2.1, rgb(150, 152, 150), { ties: 3, d: 0.1 });
  s.letters('jongno_town', 31, 5.1, 0.75, { col: rgb(206, 190, 150), d: 0.3, t: 0.12, night: 1.3 }), s.letters('jongno_due', 47.5, 4.22, 0.5, { col: rgb(206, 210, 208), side: rgb(40, 110, 92), d: 0.26, t: 0.08, night: 1.3 });
  s.letters('jongno_gukbap', 7.4, 4.22, 0.46, { col: rgb(214, 196, 160), d: 0.26, t: 0.08, night: 1.3 }), s.letters('jongno_dabang', 20.5, 4.22, 0.46, { col: rgb(206, 204, 198), d: 0.26, t: 0.08, night: 1.3 }), s.letters('jongno_clinic', 12, LOW - 1.7, 0.95, { col: rgb(206, 206, 200), d: 0.12, t: 0.1, night: 1.2 });
  e.letters('jongno_gogi', 16, 4.22, 0.46, { col: rgb(206, 150, 96), d: 0.26, t: 0.08, night: 1.3 });
  T[0].letters('jongno_townbig', T[0].len / 2, H - 5.4, 1.9, { col: rgb(208, 204, 192), d: 0.12, t: 0.16, night: 1.3 });
  // ---- before it
  yard(p, -3, 64, 0, 12.6, land, rgb(154, 150, 142), { slab: 0.6, band: 7 });
  drape(k, land, () => { for (const [i, u] of [4, 15, 25, 38, 50, 60].entries()) boxTree(k, ...p.xz(u, 9.2), 8 + (i % 2), 44 + i, { w: 2, d: 1.6 }); k.detail(() => { racks(k, p.xz(43, 7), p.xz(46.5, 7), 5), bollards(k, p.xz(-2.5, 1), p.xz(-2.5, 11.5), 6); for (const u of [8, 20, 31, 55]) bench(k, p.xz(u, 7), p.xz(u + 2, 7), { wood: true }); }); });
  void STEEL;
}
