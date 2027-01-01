// 충무로1가: 서울중앙우체국, two slabs of white stone that lean apart as they rise over a glazed vault (2007, 21 storeys, 90 m)
// (docs/districts/sogong.md section 8).
import { Face, inset, rgb, type Kit, type Look, type V2, type V3 } from '../../kit';
import { curtain, pad, top } from '../yeouido/blocks';
import { cap3, L, STEEL } from '../yeouido/parts';
import { bed, bench, bollards, camera, hall, post } from '../yeouido/street';
import { boxTree, downlights, drape, rows, seq, shopFront, slats, yard } from '../jongno/downtown';
import { Plan } from '../yeouido/parts';
import { landOf } from '../jongno/downland';
import { POST_ON } from './pavements';

const WHITE = rgb(198, 196, 190), W: Look = L(WHITE, 1.5, 0.75), BLUE = rgb(44, 84, 128), DEEP = rgb(26, 42, 62), PALE = rgb(118, 150, 158), FH = 3.72, Y0 = 15.4, H = 90;
const RING: V2[] = [[4990.9, -515], [5014.2, -515.5], [5019.4, -495.6], [5020.6, -490.6], [5021.9, -464.9], [5017.9, -440.1], [4994.8, -438.9], [4985.9, -473.2], [4985.8, -479.5]];

/** One of the white slabs on the wall `f`; `s` 1: the middle of the house is at its far end, -1: at its near one. Its inner edge leans away in a curve. */
function plate(k: Kit, f: Face, s: 1 | -1, t = 1) {
  const U = (q: number) => (s > 0 ? q : f.len - q), O = (y: number) => f.len * 0.055 * (y / H), I = (y: number) => f.len * (1 - 0.43 * Math.max(0, (y - 26) / (H - 26)) ** 1.55), TP = (q: number) => 82 + (8 * (q - O(82))) / (I(H) - O(82)), B = 2.9;
  const P = (q: number, y: number, d: number) => f.at(U(q), y, d), quad = (m: 'stone' | 'glass' | 'metal', q0: number, y0: number, q1: number, y1: number, q2: number, y2: number, q3: number, y3: number, d: number, l: Look, uv?: [V2, V2, V2, V2]) => (s > 0 ? k.quad(m, P(q0, y0, d), P(q1, y1, d), P(q2, y2, d), P(q3, y3, d), l, uv) : k.quad(m, P(q1, y1, d), P(q0, y0, d), P(q3, y3, d), P(q2, y2, d), l, uv && [uv[1], uv[0], uv[3], uv[2]]));
  const n = 18, y = (i: number) => 11 + ((82 - 11) * i) / n;
  // the frame: two legs, the slanting head over an open window of sky, and their edges
  for (let i = 0; i < n; i++) {
    const a = y(i), b = y(i + 1); quad('stone', O(a), a, O(a) + B, a, O(b) + B, b, O(b), b, t, W), quad('stone', I(a) - B, a, I(a), a, I(b), b, I(b) - B, b, t, W);
    for (const [q, in1] of [[O, 1], [I, -1]] as const) { const e: [V3, V3, V3, V3] = [P(q(a), a, -3.4), P(q(a), a, t), P(q(b), b, t), P(q(b), b, -3.4)]; in1 * s > 0 ? k.quad('stone', ...e, W) : k.quad('stone', e[1], e[0], e[3], e[2], W); }
  }
  quad('stone', O(82), 82, O(82) + B, 82, O(82) + B, TP(O(82) + B), O(82), TP(O(82)), t, W), quad('stone', I(82) - B, 82, I(82), 82, I(H), H, I(H) - B, TP(I(H) - B), t, W), quad('stone', O(82) + B, TP(O(82) + B) - 2.1, I(H) - B, TP(I(H) - B) - 2.1, I(H) - B, TP(I(H) - B), O(82) + B, TP(O(82) + B), t, W);
  k.quad('stone', ...(s > 0 ? [P(O(82), TP(O(82)), t), P(I(H), H, t), P(I(H), H, -3.4), P(O(82), TP(O(82)), -3.4)] : [P(I(H), H, t), P(O(82), TP(O(82)), t), P(O(82), TP(O(82)), -3.4), P(I(H), H, -3.4)]) as [V3, V3, V3, V3], W);
  // the storeys: a strip of blue glass, a white band over it, brackets that carry the sun shade
  const N = 18; for (let j = 0; j < N; j++) {
    const a = Y0 + j * FH, b = a + FH, m = a + 2.35, l0 = O(a) + B, r0 = I(a) - B, l1 = O(m) + B, r1 = I(m) - B, l2 = O(b) + B, r2 = I(b) - B, nu = Math.round((r0 - l0) / 1.3), tall = j === 8 || j === 9;
    quad('glass', l0, a, r0, a, r1, m, l1, m, t - 0.5, { col: BLUE, aux: [-0.035, 0.03, 0] }, [[j * 40, 0], [j * 40 + nu, 0], [j * 40 + nu, 1], [j * 40, 1]]);
    quad('stone', l1, m, tall ? l1 + (r1 - l1) * 0.45 : r1, m, tall ? l2 + (r2 - l2) * 0.45 : r2, b, l2, b, t - 0.1, W);
    if (tall) { const c = l1 + (r1 - l1) * 0.45, e = l2 + (r2 - l2) * 0.45; quad('glass', c, m - 0.1, r1, m - 0.1, r2, b + 0.1, e, b + 0.1, t - 0.46, { col: rgb(56, 100, 142), aux: [-0.05, 0.02, 0] }, [[0, 0], [nu * 0.5, 0], [nu * 0.5, 1], [0, 1]]); }
    k.detail(() => { const g = s > 0 ? [l1, tall ? l1 + (r1 - l1) * 0.45 : r1] : [f.len - (tall ? l1 + (r1 - l1) * 0.45 : r1), f.len - l1]; f.box('metal', g[0], g[1], m + 0.1, m + 0.18, t - 0.1, t + 0.55, L(rgb(190, 190, 184)), true), slats(f, g[0], Math.floor((g[1] - g[0]) / 1.3) + 1, 1.3, 0.12, m - 0.1, m + 0.45, t - 0.3, t + 0.5, L(rgb(184, 184, 178))); });
  }
  // a row of slits under them, the sky's window under the head
  quad('stone', O(11) + B, 11, I(11) - B, 11, I(Y0) - B, Y0, O(Y0) + B, Y0, t - 0.1, W);
  for (let q = O(11) + B + 0.8; q < I(11) - B - 0.6; q += 1.3) quad('glass', q, 11.6, q + 0.5, 11.6, q + 0.5, Y0 - 0.5, q, Y0 - 0.5, t - 0.08, { col: DEEP, aux: [0.02, 0.02, -1] }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  k.detail(() => { const e0 = O(80) + B; for (let q = e0; q < I(84) - B; q += 1.3) k.bar('metal', P(q, TP(q) - 2.3, t - 0.3), P(q, TP(q) - 3.1, t - 0.3), 0.1, 0.25, L(WHITE)); });
}

export function postTower(k: Kit) {
  const fn = new Face(k, [4990.9, -515], [4985.8, -479.5]), fs = new Face(k, [4985.9, -473.2], [4994.8, -438.9]), en = new Face(k, [5020.6, -490.6], [5014.2, -515.5]), es = new Face(k, [5017.9, -440.1], [5021.9, -464.9]), land = landOf('post', POST_ON);
  plate(k, fn, 1), plate(k, fs, -1), plate(k, en, -1), plate(k, es, 1);
  // ---- the body: one house to 46 m, then two towers of blue glass apart, each under an eave that turns up
  const walls = (ring: V2[], y0: number, y1: number, skip: (f: Face) => boolean) => { for (const f of k.faces(ring)) { if (skip(f)) continue; curtain(f, 0, f.len, y0, y1, 0, { w: 1.5, h: FH / 2, col: BLUE, line: 0.03, fin: [0.06, 0.1], rail: [0.1, 0.1], railCol: rgb(150, 156, 160) }); rows(f, 0, f.len, seq(y0 + FH - 1.3, Math.floor((y1 - y0) / FH), FH), 1.1, 0, 0.06, L(rgb(52, 62, 74), 1.5, 0)); } };
  const low = 46.5, body = inset(RING, 0.3), faceIs = (f: Face, g: Face) => Math.hypot(f.a[0] + f.b[0] - g.a[0] - g.b[0], f.a[1] + f.b[1] - g.a[1] - g.b[1]) < 8;
  walls(body, 11, low, (f) => [fn, fs].some((g) => faceIs(f, g))), k.cap('conc', body, low, L(rgb(120, 122, 118), 1.2, 1.2));
  const NB: V2[] = [[4991.6, -514.4], [5013.6, -514.9], [5018, -497.5], [4989.3, -494.6]], SB: V2[] = [[4995, -439.6], [5017.4, -440.6], [5020.4, -459.6], [4990.2, -458.4]];
  for (const [b, out] of [[NB, -494], [SB, -459]] as const) {
    walls(b, low, 84.5, () => false); const e = inset(b, (i) => 0 * i - 1.7); k.ring('metal', e, 84.5, 85.3, L(WHITE, 1.5, 0)), k.cap('metal', e, 84.5, L(rgb(140, 144, 146), 1.5, 1.5), true), k.cap('metal', e, 85.3, L(WHITE, 1.5, 0)); top(k, inset(b, 2), 88, 2.6, rgb(150, 154, 154));
    const c: V2 = [(b[0][0] + b[1][0] + b[2][0] + b[3][0]) / 4, (b[0][1] + b[1][1] + b[2][1] + b[3][1]) / 4]; pad(k, c, 6, 88.2, 0.06), void out;
  }
  // the lintel between them, and the three round balconies on their stalk at the joint
  const g = new Face(k, [4985.9, -482], [4985.9, -470.6]); curtain(g, 0, g.len, 11, low, 0.3, { w: 1.4, h: FH / 2, col: PALE, line: 0.04 }), g.box('stone', -0.5, g.len + 0.5, low, low + 1.2, -3, 0.7, W);
  const c: V2 = [4984.6, -476.3], drum = (r: number, y0: number, y1: number, l: Look, m: 'stone' | 'metal' = 'stone') => k.tube(m, c[0], c[1], r, y0, y1, l, 20);
  drum(2.1, 21, 27.6, W), drum(1.7, 27.6, 45.5, L(rgb(70, 92, 108))); for (const y of [31, 36.6, 42.2]) { drum(2.9, y, y + 1.5, W), drum(2.5, y - 0.6, y, W), drum(3.05, y + 1.5, y + 1.62, L(WHITE)); k.cap('stone', Array.from({ length: 20 }, (_, i) => [c[0] + Math.cos(i * 0.314) * 2.5, c[1] + Math.sin(i * 0.314) * 2.5] as V2), y - 0.6, W, true); } drum(3, 45.4, 46, W);
  k.cap('stone', Array.from({ length: 20 }, (_, i) => [c[0] + Math.cos(i * 0.314) * 2.1, c[1] + Math.sin(i * 0.314) * 2.1] as V2), 21, W, true);
  // ---- the foot: white stone piers and glass, the hall of the post; the back towards the theatre's lane closed
  const foot = (f: Face, a: number, b: number, w: number) => { const m = Math.max(1, Math.round((b - a) / w)), q = (b - a) / m; for (let i = 0; i <= m; i++) { const u = a + i * q; f.box('stone', Math.max(a, u - 0.5), Math.min(b, u + 0.5), -2.4, 11, -0.5, 0.9, W); } f.rect('stone', a, b, 9.6, 11, 0.5, W), f.box('stone', a, b, -2.4, 0.03, -0.5, 0.95, L(rgb(132, 130, 124), 1.5, 0)); };
  for (const [f, d] of [[fn, [30.5]], [fs, [4.5]]] as const) { hall(f, 0.3, f.len - 0.3, 0.03, 9.6, { d: -0.3, deep: 11, doors: [...d], seed: f === fn ? 61 : 62, wall: rgb(190, 186, 176), ceil: rgb(206, 204, 198), lights: 'lines', bars: [5.6], seats: f === fn ? [6, 14] : [22], people: 4, lifts: f === fn ? 0 : 3, desk: f === fn ? 22 : 13 }); foot(f, 0, f.len, 5.9); }
  const nn = new Face(k, [5014.2, -515.5], [4990.9, -515]), ss = new Face(k, [4994.8, -438.9], [5017.9, -440.1]); shopFront(nn, 0.5, nn.len - 0.5, 0.05, 5, 0, ['office', 'cafe', 'market'], 7, { doors: [5, 15] }), shopFront(ss, 0.5, ss.len - 0.5, 0.05, 5, 0, ['cafe', 'office', 'bank'], 9, { doors: [6, 17] });
  for (const f of [nn, ss]) f.rect('stone', 0, f.len, 5, 11, 0.02, W), f.rect('stone', 0, f.len, -3, 0.05, 0.02, W), k.detail(() => { for (let u = 2; u < f.len - 2; u += 2.6) f.glass(u, u + 1.3, 6.3, 9.6, 0.04, { nu: 1, nv: 2, col: DEEP, line: 0.05 }); });
  for (const f of [en, new Face(k, [5021.9, -464.9], [5020.6, -490.6]), es]) f.rect('stone', 0, f.len, -3, 11, 0.6, W), k.detail(() => { for (let u = 2; u < f.len - 4; u += 6.5) f.box('metal', u, u + 3.6, 2, 5.4, 0.6, 0.7, L(rgb(120, 124, 126), 0, 0.12), true); });
  // ---- the vault of glass before the joint: nine ribs in a low bow, panes between, glass walls that lean out
  const v = new Plan(k, [4984.6, -503], [4984.6, -449.5]), VL = 53.5, N = 16, arch = (u: number) => 5.4 + 5 * Math.sin((Math.PI * u) / VL), out = (u: number) => -(1.4 + 5.6 * Math.sin((Math.PI * u) / VL) ** 0.7), R0 = (u: number) => v.p(u, arch(u) + 1.1, 0.4), R1 = (u: number) => v.p(u, arch(u), -out(u));
  for (let i = 0; i < N; i++) { const a = (i * VL) / N, b = ((i + 1) * VL) / N; for (const t of [0, 1]) { const q: [V3, V3, V3, V3] = [R1(a), R1(b), R0(b), R0(a)]; t ? k.quad('pane', q[1], q[0], q[3], q[2], { col: [1, 1, 1], aux: [0.35, 1.2, 0] }) : k.quad('pane', ...q, { col: [1, 1, 1], aux: [0.35, 1.2, 0] }); } k.bar('metal', R1(a), R1(b), 0.3, 0.5, L(WHITE)), k.bar('metal', R0(a), R0(b), 0.16, 0.16, L(WHITE)), k.bar('metal', R0(a), R1(a), 0.14, 0.34, L(WHITE)); }
  k.detail(() => { for (let i = 2; i < N - 1; i++) { const a = (i * VL) / N, t = v.p(a, 0, -out(a) - 1.2), h = R1(a); if (i === 7 || i === 9) continue; k.bar('metal', t, [h[0], h[1] - 0.1, h[2]], 0.09, 0.12, L(rgb(170, 174, 174))); if (i < N - 2 && i !== 6 && i !== 8) { const b = ((i + 1) * VL) / N, t2 = v.p(b, 0, -out(b) - 1.2), h2 = R1(b); k.quad('pane', t2, t, [h[0], h[1], h[2]], [h2[0], h2[1], h2[2]], { col: [1, 1, 1], aux: [0.16, 1.1, 0] }), k.quad('pane', t, t2, [h2[0], h2[1], h2[2]], [h[0], h[1], h[2]], { col: [1, 1, 1], aux: [0.16, 1.1, 0] }); } } });
  const sg = new Face(k, v.xz(18, 7.1), v.xz(36, 7.1)); sg.letters('sogong_post', 8.8, 9.3, 0.95, { col: rgb(170, 50, 44), d: 0, t: 0.12, night: 1.3 });
  fs.letters('sogong_posten', fs.len - 13.5, 84.6, 1.6, { col: rgb(176, 52, 46), d: 0.55, t: 0.2, night: 1.4 });
  downlights(fn, 2, 34, 1.2, 2, 9.6, 8, 1), downlights(fs, 2, 34, 1.2, 2, 9.6, 8, 1);
  // ---- the pavement: slabs, benches, a red post box, pines in beds, bollards
  const p = new Plan(k, [4984, -517], [4984, -437]); yard(p, 0, 80, 1, 12, land, rgb(160, 156, 148), { slab: 0.6, band: 8 });
  drape(k, land, () => {
    bed(k, p.rect(3, 12, 6, 10.4), { h: 0.5, seed: 11, pines: [6, 5] }), bed(k, p.rect(63, 74, 3, 7), { h: 0.5, seed: 13, pines: [5.6, 6.2] }), boxTree(k, ...p.xz(17, 9.5), 7, 12), boxTree(k, ...p.xz(56, 9.8), 7, 14);
    k.detail(() => { const q = p.xz(24, 8.6); k.box('metal', q[0], 0.25, q[1], 0.26, 1.05, 0.3, 0, L(rgb(150, 36, 34))), k.box('metal', q[0], 1.3, q[1], 0.3, 0.12, 0.34, 0, L(rgb(124, 30, 30))), k.box('metal', q[0], 0, q[1], 0.1, 0.25, 0.1, 0, L(STEEL)), k.box('metal', q[0] - 0.27, 1.02, q[1], 0.01, 0.07, 0.2, 0, L(rgb(30, 30, 30))); for (const u of [14, 47, 60]) bench(k, p.xz(u, 8), p.xz(u + 2.2, 8), { col: rgb(120, 118, 112) }); for (const u of [10, 34, 66]) post(k, ...p.xz(u, 11.4), 6, 3.14); bollards(k, p.xz(26, 11.6), p.xz(52, 11.6), 12); for (const f of [fn, fs]) camera(f, 2, 8.8, 0.9), camera(f, 33, 8.8, 0.9), f.wash(1, f.len - 1, 11.3, 30, 1.03, rgb(64, 66, 72)); });
  }), void cap3;
}
