// 신문로: the insurer's tower with the bowed glass front and the curved roof on round columns (2000, 23 storeys, 122.5 m), and the square before it
// (docs/districts/gwanghwamun.md section 9).
import { Face, rgb, rng, type Kit, type V2, type V3 } from '../../kit';
import { curtain, pad, punch } from '../yeouido/blocks';
import { cap3, L, Plan, roofKit, STEEL } from '../yeouido/parts';
import { bed, bench, bollards, camera, hall, poles, post } from '../yeouido/street';
import { boxTree, downlights, drape, shopFront, slats, yard } from '../jongno/downtown';
import { landOf } from '../jongno/downland';
import { HAMMER_ON } from './pavements';

const PALE = rgb(168, 164, 158), GLASS = rgb(66, 92, 104), SLOT = rgb(40, 74, 84), LEAD = rgb(104, 110, 114), W = 51.2;
const A: V2 = [4129.8, -1394.3], B: V2 = [4083.4, -1372.6];
/** How far the bowed front stands out at u. */
const bow = (u: number) => 0.5 + 3.6 * (1 - ((u - 23.4) / 21.6) ** 2);

export function hammer(k: Kit) {
  const p = new Plan(k, A, B), fr = p.face(0, 0, W, 0), ne = new Face(k, [4146.2, -1362.6], A), sw = [new Face(k, B, [4095.8, -1351.4]), new Face(k, [4095.8, -1351.4], [4099.4, -1353.2]), new Face(k, [4099.4, -1353.2], [4104.4, -1342.7])], se = new Face(k, [4104.4, -1342.7], [4146.2, -1362.6]);
  const ring: V2[] = [A, B, [4095.8, -1351.4], [4099.4, -1353.2], [4104.4, -1342.7], [4146.2, -1362.6]], H = 109.5, G0 = 17, FH = 4.2, n = 21, GT = G0 + FH * n, wall = { mat: 'stone' as const, col: PALE, joint: [1.3, 0.7] as V2, glass: GLASS, nu: 2, nv: 1, line: 0.035 };
  // ---- pale granite with square windows: three tall storeys under the glass, the whole height beside and behind it
  const stone = (f: Face, a: number, b: number, lo = 0, w = 3.94) => { punch(f, a, b, Math.max(lo, 7), G0, { ...wall, w, h: 5, pier: 1.5, band: 1.5, deep: 0.45 }); punch(f, a, b, G0, GT, { ...wall, w, h: FH, pier: 1.5, band: 1.7, deep: 0.4 }); f.rect('stone', a, b, GT, H, 0, L(PALE, 1.3, 0.7)); };
  punch(fr, 0, 45, 7, G0, { ...wall, w: 3.94, h: 5, pier: 1.5, band: 1.5, deep: 0.45 }), stone(fr, 45, W, 7, 3.1);
  stone(ne, 0, 20.8), stone(ne, 26.8, 31.3, 0, 4.5), sw.forEach((f) => stone(f, 0, f.len)), stone(se, 0, se.len);
  // the slot of glass in the north-east side, as high as the upper roof, set back
  const s0 = ne.part(20.8, 26.8, -1.6); curtain(s0, 0, 6, 0, 116.5, 0, { w: 1.5, h: FH / 2, col: SLOT, fin: [0.06, 0.1], rail: [0.1, 0.1], line: 0.04 }), s0.rect('metal', 0, 6, 116.5, 118.5, 0, L(LEAD, 1.5, 0));
  for (const [u, t] of [[20.8, 1], [26.8, -1]] as const) { const q: [V3, V3, V3, V3] = [ne.at(u, 0, -1.6), ne.at(u, 0, 0), ne.at(u, H, 0), ne.at(u, H, -1.6)]; t > 0 ? k.quad('stone', q[0], q[1], q[2], q[3], L(PALE, 1.3, 0.7)) : k.quad('stone', q[1], q[0], q[3], q[2], L(PALE, 1.3, 0.7)); }
  // ---- the bowed front: fourteen flat sheets, a clear storey and a banded one by turns as the blinds fall, its soffit, its cheeks
  const N = 14, P = (i: number): V2 => { const u = 1.8 + (43.2 * i) / N; return p.xz(u, bow(u)); }, arc = Array.from({ length: N + 1 }, (_, i) => P(i)), R = rng(12);
  arc.slice(1).forEach((b, i) => {
    const f = new Face(k, arc[i], b);
    f.glass(0, f.len, G0, GT + 1, 0, { nu: 2, nv: n * 3, col: GLASS, line: 0.022 });
    for (let j = 0; j < n; j++) f.rect('metal', 0, f.len, G0 + j * FH - 0.16, G0 + j * FH + 0.16, 0.05, L(rgb(92, 112, 118))), R() < 0.34 && f.glass(0, f.len / 2, G0 + j * FH + 0.3, G0 + j * FH + 2.8, 0.02, { nu: 1, nv: 2, col: R() < 0.5 ? rgb(108, 146, 156) : rgb(40, 62, 70), line: 0.02 });
    k.detail(() => { slats(f, 0, 3, f.len / 2 - 0.03, 0.06, G0, GT + 1, 0, 0.12, L(rgb(120, 134, 138))); for (let j = 0; j < n; j++) for (const y of [0.55, 0.95, 3.35]) f.box('metal', 0, f.len, G0 + j * FH + y, G0 + j * FH + y + 0.07, 0, 0.09, L(rgb(116, 134, 140))); });
  });
  const foot = [...arc, p.xz(45, 0), p.xz(1.8, 0)]; k.cap('metal', foot, G0, L(rgb(70, 82, 86), 1.5, 1.5), true), k.cap('metal', foot, GT + 1, L(LEAD));
  for (const [u, v] of [[1.8, bow(1.8)], [45, bow(45)]]) for (const t of [1, -1]) { const f = t > 0 ? p.face(u, 0, u, v) : p.face(u, v, u, 0); f.glass(0, f.len, G0, GT + 1, 0, { nu: 1, nv: n, col: SLOT, line: 0.05 }); }
  // (the glass turns the corner into the north-east side)
  curtain(ne, 31.3, ne.len, G0, GT + 1, 0.06, { w: 1.5, h: FH / 2, col: SLOT, fin: [0.05, 0.1], rail: [0.08, 0.08] }), punch(ne, 31.3, ne.len, 7, G0, { ...wall, w: 4.5, h: 5, pier: 1.5, band: 1.5, deep: 0.45 });
  // ---- the roofs: a lead-grey blade that follows the bow on eight columns, a higher one behind it over the slot
  const deck = H - 1; k.cap('conc', ring, deck, L(rgb(116, 120, 116))), k.roof('stone', ring, H, 1, 0.5, L(PALE, 1.3, 0));
  const blade = (pts: V3[], t: number) => { const c = pts.map(([x, , z]) => [x, z] as V2); k.ring('metal', c, pts[0][1], pts[0][1] + t, L(LEAD, 2.4, t)), k.cap('metal', c, pts[0][1] + t, L(rgb(122, 128, 130), 2.4, 0)), k.cap('metal', c, pts[0][1], L(rgb(66, 72, 76), 2.4, 2.4), true); };
  const roofAt = (u: number, e: number, y: number): V3 => { const q = p.xz(u, bow(Math.min(45.4, Math.max(1.4, u))) + e); return [q[0], y, q[1]]; };
  blade([...Array.from({ length: 13 }, (_, i) => roofAt(-1.2 + (50.4 * i) / 12, 2.4, 114.2)), p.p(49.2, 114.2, -9), p.p(-1.2, 114.2, -9)], 2.6);
  for (const u of [3.5, 9.6, 15.7, 21.8, 27.9, 34, 40.1, 45]) { const q = p.xz(u, bow(u) - 2.2); k.tube('conc', q[0], q[1], 0.62, GT + 1, 114.3, L(rgb(150, 150, 146)), 16); k.detail(() => { for (const y of [GT + 3, GT + 4.8]) k.tube('conc', q[0], q[1], 0.635, y, y + 0.05, L(rgb(96, 98, 98)), 16); }); }
  const hi = [[-2.6, -3.5], [6, -5.4], [15, -8.4], [22, -12.4], [22, -27], [-2.6, -27]].map(([u, v]) => p.p(u, 120.2, v)); blade(hi as V3[], 2.2);
  const drum = p.rect(0.6, 9, -25.4, -8.6); for (const f of k.faces(drum)) curtain(f, 0, f.len, H - 1, 120.2, 0, { w: 1.6, h: 2.6, col: rgb(92, 120, 126), fin: [0.08, 0.1], rail: [0.1, 0.1] });
  roofKit(p, 12, 45, -30, -12, deck, 31), pad(k, p.xz(38, -21), 6, H + 3, p.yaw), k.tube('metal', p.xz(30, -4)[0], p.xz(30, -4)[1], 0.12, 116.8, 125, L(STEEL), 8);
  fr.letters('gwanghwamun_sol', 23, 114.9, 1.3, { col: rgb(206, 208, 206), d: bow(23) + 2.5, t: 0.15, night: 1.4 });
  // ---- the ground floor: granite piers, a hall behind them, windows 5 m high; stone at the back
  const PL = L(rgb(122, 118, 112), 1.3, 0.7), pier = (f: Face, a: number, b: number, w: number) => { const m = Math.round((b - a) / w), q = (b - a) / m; for (let i = 0; i <= m; i++) { const u = Math.min(b, Math.max(a, a + i * q)), x0 = Math.max(a, u - 0.75), x1 = Math.min(b, u + 0.75); f.box('stone', x0, x1, -1.6, 7, -0.6, 0, L(PALE, 1.3, 0.7)); } f.rect('stone', a, b, 6.1, 7, 0, L(PALE, 1.3, 0.7)), f.rect('stone', a, b, -1.6, 0.5, -0.2, PL); };
  hall(fr, 0.4, 25, 0.5, 6.1, { d: -0.5, deep: 10, open: [false, true], seed: 31, wall: rgb(188, 184, 174), lights: 'lines', seats: [5, 11], people: 4, pane: 1.3, lifts: 0, desk: NaN }), hall(fr, 25, W - 0.4, 0.02, 6.1, { d: -0.5, deep: 10, open: [true, false], seed: 32, wall: rgb(188, 184, 174), lights: 'lines', doors: [30.6, 43.6], turn: [34.6, 38.6], lifts: 3, people: 5, pane: 1.3 });
  pier(fr, 0, 27, 3.94), pier(fr, 46, W, 3); for (const u of [29, 32.6, 36.6, 40.6]) fr.box('stone', u - 0.4, u + 0.4, 0, 7, -0.5, 0.1, L(PALE, 1.3, 0.7)); fr.rect('stone', 27, 46, 6.1, 7, 0, L(PALE, 1.3, 0.7));
  shopFront(ne, 27.2, ne.len - 0.3, 0.5, 6.1, -0.5, ['lobby'], 3, { step: 1.4 }), pier(ne, 26.8, ne.len, 4.4);
  for (const f of [ne.part(0, 20.8), ...sw, se]) { f.rect('stone', 0, f.len, -2.4, 7, 0, L(PALE, 1.3, 0.7)); if (f.len > 9) k.detail(() => { for (let u = 2; u < f.len - 3; u += 7.9) f.glass(u, u + 2.6, 2.2, 5.4, 0.02, { nu: 2, nv: 2, col: SLOT, line: 0.05 }), f.frame({ u0: u, u1: u + 2.6, y0: 2.2, y1: 5.4 }, 0, 0.08, 0.1, L(LEAD)), f.box('metal', u + 4, u + 5.3, 0, 2.3, 0, 0.06, L(rgb(96, 100, 102))); }); }
  // the canopy: glass on blades of steel that rises to the street
  for (let u = 27.4; u < 47; u += 1.94) k.bar('metal', fr.at(u, 6.5, 0), fr.at(u, 7.9, 7.4), 0.12, 0.42, L(rgb(122, 140, 140)));
  k.quad('pane', fr.at(27, 6.75, 0.1), fr.at(46.9, 6.75, 0.1), fr.at(46.9, 8.1, 7.4), fr.at(27, 8.1, 7.4), { col: [1, 1, 1], aux: [0.3, 1.3, 0] }), k.quad('pane', fr.at(46.9, 6.7, 0.1), fr.at(27, 6.7, 0.1), fr.at(27, 8.05, 7.4), fr.at(46.9, 8.05, 7.4), { col: [1, 1, 1], aux: [0.3, 1.3, 0] });
  k.detail(() => { for (const u of [30, 35, 40, 45]) k.bar('metal', fr.at(u, 11.5, 0), fr.at(u, 7.6, 5.4), 0.06, 0.06, L(STEEL)); k.bar('metal', fr.at(27, 7.95, 7.4), fr.at(46.9, 7.95, 7.4), 0.1, 0.2, L(rgb(122, 140, 140))); for (const u of [1, 20, 50]) camera(fr, u, 5.9, 0.02); for (let u = 2; u < W; u += 7.9) fr.wash(u - 1, u + 2, 0.6, 6, 0.03, rgb(62, 56, 46)); });
  fr.letters('gwanghwamun_art', 8.6, 14.2, 0.8, { col: rgb(208, 210, 208), d: -0.42, t: 0.05, night: 0.9 }), downlights(fr, 2, 45, -0.3, 2, G0, 12, 1, 0.12), void cap3;
}

/** The square: a tall figure of dark steel under an umbrella, waves of black stone ribs, a pool of glass, pines, steps in a bow, the cinema's drum, four flags. */
export function hammerSquare(k: Kit) {
  const p = new Plan(k, A, B), land = landOf('hammer', HAMMER_ON);
  yard(p, -9, W + 3, 0, 15.5, land, rgb(170, 167, 160), { slab: 0.9, step: 4 }), yard(p, W + 3, W + 12, 2, 13, land, rgb(170, 167, 160), { slab: 0.9, step: 4 });
  drape(k, land, () => {
    // ---- the figure: 22 m, cut from plates as a shadow is, white and red boots; he holds an umbrella (made for the game: what stands there is an artist's work)
    const o = p.xz(-3.6, 5.2), f = new Face(k, [o[0] + 5, o[1] - 1.6], [o[0] - 5, o[1] + 1.6]), INK = L(rgb(30, 34, 40), 0, 0), c = 5.25, pl = (q: V2[], d: number, t = 0.5, l = INK) => { f.plate('metal', q.map(([u, y]) => [c + u, y] as V2), d, d + t, l, INK); const b = new Face(k, f.b, f.a); b.plate('metal', q.map(([u, y]) => [f.len - c - u, y] as V2), -d - t, -d - t + 0.02, l, INK); };
    pl([[-1.5, 4], [-0.5, 4], [-0.1, 9.6], [0.5, 9.9], [-1.1, 10.4], [-1.5, 8]], -0.5), pl([[0.3, 4], [1.25, 4], [1.3, 8], [1, 10.5], [-0.6, 10.3], [0, 7.6]], 0.1);
    pl([[-1.2, 10], [1.1, 10], [1.35, 13], [1.3, 15.4], [0.5, 16.3], [-0.8, 16.3], [-1.35, 15.2], [-1.15, 12.6]], -0.2, 0.7), pl([[-0.5, 16.2], [0.4, 16.2], [0.9, 17.1], [0.8, 18.4], [0, 19], [-0.85, 18.5], [-0.95, 17.5], [-1.15, 17.2], [-0.9, 16.9]], -0.15, 0.6);
    pl([[-1, 15.3], [-0.6, 14.4], [-2.2, 13], [-2.5, 15.8], [-2.95, 15.7], [-2.8, 12.2], [-2.3, 11.9]], -0.75, 0.4);
    for (const [u, d] of [[-1.5, -0.6], [0.28, 0]] as const) { pl([[u, 1.4], [u + 1.05, 1.4], [u + 1.02, 3.4], [u, 3.4]], d, 0.7, L(rgb(150, 36, 36))), pl([[u - 0.9, -0.3], [u + 1.1, -0.3], [u + 1.05, 1.42], [u, 1.42], [u - 0.5, 0.7]], d, 0.7, L(rgb(150, 36, 36))), pl([[u - 0.02, 3.4], [u + 1.06, 3.4], [u + 1.06, 4.05], [u - 0.02, 4.05]], d, 0.7, L(rgb(200, 198, 192))); }
    const h = f.at(c - 2.72, 0, -0.55); k.bar('metal', [h[0], 12.6, h[2]], [h[0], 21.6, h[2]], 0.16, 0.16, INK);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832, b = ((i + 1) / 12) * 6.2832, q = (r: number, t: number, y: number): V3 => [h[0] + Math.cos(t) * r, y, h[2] + Math.sin(t) * r]; for (const [r0, y0, r1, y1] of [[3.6, 19.4, 2.3, 20.9], [2.3, 20.9, 0, 21.7]]) { k.quad('metal', q(r0, b, y0), q(r0, a, y0), q(r1, a, y1), q(r1, b, y1), INK), k.quad('metal', q(r0, a, y0), q(r0, b, y0), q(r1, b, y1), q(r1, a, y1), L(rgb(44, 48, 54))); } }
    // ---- two waves of ribs that rise out of the paving and sink again, hedges along them, a line of dark setts that joins them
    const wave = (u0: number, v0: number, r: number, a0: number, a1: number, hi: number) => { const m = Math.round(Math.abs(a1 - a0) * r * 2.6); for (let i = 0; i <= m; i++) { const t = i / m, a = a0 + (a1 - a0) * t, q = p.xz(u0 + Math.cos(a) * r, v0 + Math.sin(a) * r), y = hi * Math.sin(Math.PI * t) ** 0.8; if (y > 0.05) k.box('stone', q[0], -0.1, q[1], 0.11, y + 0.1, 0.75 + 0.35 * y, -Math.atan2(p.t[1], p.t[0]) - a, L(rgb(44, 45, 48))); } };
    k.detail(() => { wave(-3, 3.6, 5.6, 0.1, -2.6, 0.75), wave(18.4, 2.4, 6.2, 2.3, 0.5, 0.7); for (let a = 0.5; a < 2.7; a += 0.1) { const q = p.xz(7.4 + Math.cos(a) * 11, 4 + Math.sin(a) * 9.6); k.box('stone', q[0], 0.03, q[1], 0.45, 0.02, 0.2, -Math.atan2(p.t[1], p.t[0]) - a - 1.57, L(rgb(48, 49, 52))); } });
    // ---- a pyramid of glass over the rooms below, a bed with a pine, the bowed steps
    const g = p.rect(8.5, 14, 1.2, 5.6), gm = p.p(11.2, 0.95, 3.4); k.block('stone', g, -0.3, 0.35, L(rgb(118, 116, 110), 1.2, 0)); k.faces(p.rect(8.8, 13.7, 1.5, 5.3)).forEach((w) => k.tri('glass', w.at(0, 0.36), w.at(w.len, 0.36), gm, { col: rgb(52, 110, 100), aux: [-0.03, 0.03, 2] }, [[0, 0], [4, 0], [2, 3]]));
    bed(k, p.rect(15.4, 25.6, 0.8, 4.6), { h: 0.75, col: rgb(98, 96, 92), pines: [6.4, 5.2, 5.6], seed: 3, dense: 1.1 }), bed(k, p.rect(46, 51, 1, 5.4), { h: 0.7, col: rgb(98, 96, 92), pines: [5.6, 5], seed: 5, dense: 1.1 }), bed(k, p.rect(W + 4, W + 11, 4, 10), { h: 0.9, col: rgb(98, 96, 92), pines: [6, 5.6], seed: 7, dense: 1.1 });
    for (let j = 0; j < 4; j++) { const r = 9.4 - j * 0.42, pts = Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return p.xz(36 + Math.cos(a) * r, 0.3 + Math.sin(a) * (r - 4.2)); }); k.block('stone', pts, -0.5, 0.02 + j * 0.005, L(rgb(140 + 6 * (j % 2), 138, 131), 1.2, 0)); }
    // ---- the cinema's drum: corrugated steel over three posters
    const d = p.xz(W + 7.5, 1.4), M = 18, at = (i: number, r = 2.5): V2 => [d[0] - Math.cos((i / M) * 6.2832) * r, d[1] + Math.sin((i / M) * 6.2832) * r];
    for (let i = 0; i < M; i++) { const w = new Face(k, at(i), at(i + 1)); w.rect('metal', 0, w.len, 0.8, 4.4, 0, L(rgb(36, 38, 42))), w.rect('metal', 0, w.len, 4.4, 4.9, 0.12, L(rgb(196, 198, 196))), w.rect('metal', 0, w.len, 4.9, 7.2, 0.06, L(rgb(150, 154, 154), 0, 0.16)), w.rect('stone', 0, w.len, -0.4, 0.8, 0.1, L(rgb(98, 96, 92), 1, 0)); }
    k.cap('metal', Array.from({ length: M }, (_, i) => at(i)), 7.2, L(rgb(130, 134, 134)));
    const look = Math.atan2(-p.t[0], -p.t[1]); ['gw_film1', 'gw_film2', 'gw_film3'].forEach((id, i) => { const a = Math.atan2(p.t[0], -p.t[1]) + (i - 1) * 0.95, n: V2 = [Math.cos(a), Math.sin(a)], m: V2 = [d[0] + n[0] * 2.62, d[1] + n[1] * 2.62], w = new Face(k, [m[0] - n[1] * 1.05, m[1] + n[0] * 1.05], [m[0] + n[1] * 1.05, m[1] - n[0] * 1.05]); w.box('metal', -0.06, 2.16, 1, 4.25, -0.1, 0, L(rgb(30, 32, 34)), true), w.pic(id, 0.02, 2.08, 1.08, 4.17, 0.02, 0.35, 0, 'sign'), w.letters('gwanghwamun_cine', 1.05, 4.46, 0.36, { col: rgb(44, 48, 54), d: 0.06, t: 0.03, night: 0.4 }); }), void look;
    k.detail(() => {
      poles(k, p.xz(46.4, 7), p.xz(51.8, 7), 4, 9); for (let i = 0; i < 4; i++) { const q = p.p(46.4 + i * 1.8, 7.4, 7), c2 = [rgb(150, 50, 52), rgb(52, 92, 140), rgb(200, 200, 196), rgb(46, 50, 96)][i], e: V3 = [q[0] + 0.5, q[1] - 0.2, q[2] + 0.42]; for (const t of [0, 1]) { const v: [V3, V3, V3, V3] = [[q[0], 7.3, q[2]], [e[0], 7.1, e[2]], [e[0], 8.5, e[2]], [q[0], 8.8, q[2]]]; t ? k.quad('conc', v[0], v[1], v[2], v[3], L(c2)) : k.quad('conc', v[1], v[0], v[3], v[2], L(c2)); } }
      // bent pipes along the kerb, lamps with two heads, the board of directions, benches
      for (let u = -6; u < 40; u += 2.3) { const q = p.p(u, 0, 14.6), r = p.p(u + 1.5, 0, 14.6); k.bar('metal', q, [q[0], 0.85, q[2]], 0.06, 0.06, L(STEEL)), k.bar('metal', [q[0], 0.85, q[2]], [r[0], 0.7, r[2]], 0.06, 0.06, L(STEEL)), k.bar('metal', [r[0], 0.7, r[2]], [r[0] + 0.1, 0, r[2]], 0.06, 0.06, L(STEEL)); }
      for (const u of [-6.5, 20, 43]) post(k, ...p.xz(u, 12.6), 7.5, p.yaw + 1.57, { twin: true });
      const q = p.xz(-7.2, 2.4); k.tube('metal', q[0], q[1], 0.08, 0, 4.2, L(rgb(60, 62, 66)), 8); for (let i = 0; i < 6; i++) k.box('metal', q[0], 1.7 + i * 0.4, q[1], 0.75, 0.34, 0.05, p.yaw, L(rgb(48, 52, 58)));
      for (const u of [1, 28.5]) bench(k, p.xz(u, 9), p.xz(u + 2.2, 9), { col: rgb(96, 96, 96) }); bollards(k, p.xz(-8.6, 9), p.xz(-8.6, 14), 4);
    });
    for (const [i, [u, v]] of ([[-6.8, 13.6], [14, 13.4], [27, 13], [44, 11.8]] as const).entries()) boxTree(k, ...p.xz(u, v), 8.5 + (i % 2), 80 + i, { w: 2, d: 1.6, yaw: p.yaw });
  });
}
