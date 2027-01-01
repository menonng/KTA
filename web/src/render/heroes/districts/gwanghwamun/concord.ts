// 신문로: the glass tower with the clear hall three storeys high, the louvred stair beside it and the flared glass porch (2008, 29 storeys, 119 m)
// (docs/districts/gwanghwamun.md section 9).
import { Face, inset, rgb, rng, type Kit, type V2, type V3 } from '../../kit';
import { curtain, pad, top } from '../yeouido/blocks';
import { L, Plan, roofKit, skin, STEEL } from '../yeouido/parts';
import { bench, bollards, camera, hall, poles, post, ribs } from '../yeouido/street';
import { boxTree, downlights, drape, slats, yard } from '../jongno/downtown';
import { landOf } from '../jongno/downland';
import { CONCORD_ON } from './pavements';

const SKY = rgb(38, 62, 90), NIGHT = rgb(22, 32, 48), FOG = rgb(104, 134, 150), ALU = rgb(150, 158, 162), SAND = rgb(176, 166, 146);

export function concord(k: Kit) {
  // u: from the west end along 새문안로 (north) … seen from the street the east end is on the left
  const p = new Plan(k, [4232.1, -1394.4], [4174.6, -1394.1]), U = 57.5, V = 29.2, Y0 = 13.6, H = 119, FH = 3.9, n = 26, T = Y0 + n * FH, land = landOf('concord', CONCORD_ON), R = rng(17);
  const ring = p.rect(0, U, -V, 0), nf = p.face(0, 0, U, 0), wf = p.face(U, 0, U, -V), ef = p.face(0, -V, 0, 0);
  // ---- the front: a calm sheet of blue with a darker field of blinds in its middle and two tall pale strips, the floors a thin line
  curtain(nf, 0, U, Y0, T, 0, { w: 1.44, h: FH / 2, col: SKY, line: 0.02, rail: [0.07, 0.08], railCol: rgb(120, 140, 152), fin: [0.05, 0.1], finCol: rgb(110, 128, 140) });
  for (const [a, b, c, d] of [[13, 15.9, FOG, 0.06], [20.2, 33.1, NIGHT, 0.1], [40.3, 43.2, FOG, 0.06]] as const) { curtain(nf, a, b, Y0 + 0.2, T - 0.2, d, { w: 1.44, h: FH / 2, col: c, line: 0.03, rail: [0.07, 0.08], railCol: rgb(120, 140, 152), fin: [0.05, 0.1], finCol: rgb(110, 128, 140) }); for (const u of [a, b]) nf.box('metal', u - 0.08, u + 0.08, Y0, T, 0, d + 0.12, L(rgb(140, 154, 162))); }
  for (let i = 0; i < 70; i++) { const u = Math.floor(R() * 39) * 1.44, j = Math.floor(R() * n); nf.glass(u + 0.05, u + 1.39, Y0 + j * FH + 2, Y0 + j * FH + 3.8, 0.13, { nu: 1, nv: 1, col: R() < 0.5 ? rgb(150, 160, 160) : rgb(34, 58, 84), line: 0.01 }); }
  for (const f of [wf, ef]) curtain(f, 0, f.len, Y0, T, 0, { w: 1.46, h: FH / 2, col: SKY, line: 0.02, rail: [0.07, 0.08], railCol: rgb(120, 140, 152), fin: [0.05, 0.1], finCol: rgb(110, 128, 140) });
  // ---- the back: glass that bellies out at its foot and leans away as it rises, panels for pictures of light in a slit down its end
  const Q = [[Y0, 3.4], [34, 1.8], [62, 0.5], [90, 0], [T, 0]]; for (let i = 0; i + 1 < Q.length; i++) { const [y0, d0] = Q[i], [y1, d1] = Q[i + 1], a = p.p(U, y0, -V - d0), b = p.p(6, y0, -V - d0), c = p.p(6, y1, -V - d1), d = p.p(U, y1, -V - d1), nv = Math.round((y1 - y0) / (FH / 2)); skin(k, a, b, c, d, 36, nv, { col: rgb(66, 92, 100), line: 0.03 }, 1.43, 1.95); k.detail(() => ribs(k, a, b, c, d, 36, nv, { along: [0.08, 0.1], up: [0.05, 0.1], rows: 2, every: 2, l: L(ALU) })); for (const u of [6, U]) { const s: [V3, V3, V3] = [p.p(u, y0, -V), p.p(u, y0, -V - d0), p.p(u, y1, -V - d1)], e: V3 = p.p(u, y1, -V); u === 6 ? k.quad('metal', s[1], s[0], e, s[2], L(ALU, 1.5, 1.95)) : k.quad('metal', s[0], s[1], s[2], e, L(ALU, 1.5, 1.95)); } }
  const sf = p.face(U, -V, 0, -V); sf.rect('stone', U - 6, U, 0, T, 0, L(SAND, 1.5, 0.75)); for (let j = 0; j < 22; j++) sf.box('face', U - 4.4, U - 2, Y0 + 2 + j * 4.5, Y0 + 5 + j * 4.5, 0, 0.1, { col: rgb(70 + 6 * (j % 5), 92, 118 + 8 * (j % 4)), aux: [0.05, 1.1, 0] });
  k.cap('metal', [p.xz(6, -V), p.xz(U, -V), p.xz(U, -V - 3.4), p.xz(6, -V - 3.4)], Y0, L(ALU, 1.5, 1.5), true);
  // ---- the head: an open screen of glass round the plant
  for (const f of k.faces(ring)) f.glass(0, f.len, T, H, 0, { nu: Math.round(f.len / 1.44), nv: 1, col: rgb(84, 116, 142), line: 0.03, use: -1 }), k.detail(() => slats(f, 0, Math.round(f.len / 2.88) + 1, 2.86, 0.06, T, H, 0, 0.14, L(ALU)));
  top(k, ring, H, H - T + 0.4, rgb(150, 158, 162)), roofKit(p, 6, 40, -24, -5, T - 0.4, 23), pad(k, p.xz(49, -14), 6.4, H - 0.4, p.yaw);
  nf.letters('gwanghwamun_hwaum', 8, H - 3.6, 2.2, { col: rgb(208, 212, 214), d: 0.16, t: 0.2, night: 1.5 });
  // ---- the hall: clear to 13 m on three sides, a wall of pale stone behind it, two canopies of glass the breadth of the front
  k.cap('metal', ring, Y0, L(rgb(150, 150, 146), 1.44, 1.44), true); k.block('stone', inset(ring, 0.3), -1.6, 0.02, L(rgb(120, 122, 122), 1.2, 0.6));
  [nf, wf, ef].forEach((f, i) => hall(f, 0.1, f.len - 0.1, 0.03, Y0 - 0.4, { deep: 9, open: i ? [i === 2, i === 1] : [true, true], wall: SAND, floor: rgb(186, 182, 172), ceil: rgb(206, 202, 192), lights: 'lines', pane: 2.88, bars: [5.2, 9.3], seed: 50 + i, doors: i ? [] : [9.5, 24, 38.6], turn: i ? [] : [12.5, 16, 34.4], desk: i ? NaN : 29, lifts: i ? 0 : 4, people: i ? 1 : 6, gates: i ? 0 : 6, seats: i ? [14] : [5, 46] }));
  k.detail(() => { for (let u = 0; u <= U; u += 2.88) nf.box('pane', u - 0.015, u + 0.015, 0.03, Y0 - 0.4, 0, 0.55, { col: [1, 1, 1], aux: [0.3, 1.4, 0] }, true); downlights(nf, 1, U - 1, 0.3, 1, Y0, 20, 1); });
  for (const [y, o, a, b] of [[5.6, 4.6, 3, 44], [13.2, 2.6, 0, 44]] as const) { nf.box('metal', a, b, y, y + 0.1, o - 0.12, o, L(ALU), true); for (let u = a; u <= b + 0.01; u += (b - a) / 14) k.bar('metal', nf.at(u, y + 0.1, 0), nf.at(u, y + 0.1, o), 0.06, 0.24, L(ALU)); for (const t of [0, 1]) { const q: [V3, V3, V3, V3] = [nf.at(a, y + 0.24, 0), nf.at(b, y + 0.24, 0), nf.at(b, y + 0.24, o), nf.at(a, y + 0.24, o)]; t ? k.quad('pane', q[0], q[1], q[2], q[3], { col: [1, 1, 1], aux: [0.3, 1.2, 0] }) : k.quad('pane', q[3], q[2], q[1], q[0], { col: [1, 1, 1], aux: [0.3, 1.2, 0] }); } }
  sf.rect('stone', 0, U - 6, 0, Y0, 0, L(SAND, 1.5, 0.75)); k.detail(() => { for (let u = 3; u < U - 9; u += 7) { const h = { u0: u, u1: u + 4, y0: 0.4, y1: 4 }; sf.glass(h.u0, h.u1, h.y0, h.y1, 0.03, { nu: 3, nv: 1, col: rgb(54, 72, 80), line: 0.05, use: 2 }), sf.frame(h, 0.02, 0.08, 0.1, L(ALU)); } for (const f of [nf, wf, ef]) camera(f, 1.5, 4.7, 0.05); nf.wash(2, 42, 0.1, 7, 0.06, rgb(52, 56, 60)); });
  // ---- at the west end: a porch of white frames and a tall box of glass that flares as it rises
  const g = new Plan(k, p.xz(46, 1.2), p.xz(56.6, 1.2)), y1 = 11.6, lo = [g.p(0, 0.05, 2.4), g.p(7.4, 0.05, 2.4), g.p(7.4, 0.05, -0.6), g.p(0, 0.05, -0.6)], hi = [g.p(-0.6, y1, 3.8), g.p(9.6, y1, 3.8), g.p(9.6, y1, -0.8), g.p(-0.6, y1, -0.8)];
  for (const i of [0, 1, 3]) { const j = (i + 1) % 4; for (const t of [0, 1]) { const q: [V3, V3, V3, V3] = [lo[i], lo[j], hi[j], hi[i]]; t ? k.quad('pane', q[1], q[0], q[3], q[2], { col: [1, 1, 1], aux: [0.34, 1.1, 0] }) : k.quad('pane', q[0], q[1], q[2], q[3], { col: [1, 1, 1], aux: [0.34, 1.1, 0] }); } } for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.bar('metal', lo[i], hi[i], 0.12, 0.12, L(rgb(196, 200, 200))), k.bar('metal', hi[i], hi[j], 0.16, 0.16, L(rgb(196, 200, 200))); }
  nf.box('metal', 44.6, U + 1.6, Y0 + 1.5, Y0 + 2, 0, 5.6, L(rgb(168, 160, 146), 1.5, 1.5), true); nf.box('metal', 44.4, 45, 0, Y0 + 2, 0.2, 1, L(rgb(196, 200, 200)), true);
  // ---- at the east end: the stair in its cage of level louvres round a core of sand stone
  const c = new Plan(k, p.xz(-13.5, -3), p.xz(-3.5, -3)), ch = 21, core = c.rect(3.2, 7.4, -6.4, -2.2); k.block('stone', core, -0.8, ch - 1.4, L(SAND, 1.2, 0.6));
  for (const f of k.faces(c.rect(0, 10, -8.6, 0))) { for (let y = 2.9; y < ch; y += 0.62) f.box('metal', 0, f.len, y, y + 0.16, -0.05, 0.22, L(rgb(140, 138, 128)), true); for (const u of [0.08, f.len / 2, f.len - 0.08]) f.box('metal', u - 0.08, u + 0.08, -0.6, ch, -0.3, -0.05, L(rgb(120, 122, 120)), true); k.detail(() => f.wash(0.5, f.len - 0.5, 0.1, 9, -2, rgb(70, 60, 44))); }
  k.cap('metal', c.rect(-0.2, 10.2, -8.8, 0.2), ch, L(rgb(120, 120, 114), 1, 0));
  k.detail(() => { for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) { const q = c.p(1.2 + i * 0.3, 0.3 + j * 3.6 + i * 0.2, -1.2); k.box('metal', q[0], q[1], q[2], 0.16, 0.05, 0.7, c.yaw, L(rgb(110, 112, 110)), true); } });
  // ---- the pavement: slate-grey slabs with a white stripe or two, a long hedge in timber, planes, flags, a slab of stone with the name
  yard(p, -14, U + 4, 0, 20.5, land, rgb(124, 130, 134), { slab: 0.9, band: 9.6, bandCol: rgb(186, 186, 180), w: 0.35 });
  drape(k, land, () => {
    boxTree(k, ...p.xz(4, 19.2), 9, 5, { w: 15, d: 1.5, yaw: p.yaw, tree: false }), boxTree(k, ...p.xz(51, 19.2), 9, 6, { w: 11, d: 1.5, yaw: p.yaw, tree: false });
    for (const [i, u] of [-10, 4, 18, 32, 46, 58].entries()) boxTree(k, ...p.xz(u, i === 1 || i === 4 ? 17.2 : 18.6), 9.5 + (i % 3) * 0.6, 90 + i, { w: 1.5, d: 1.5, yaw: p.yaw });
    for (const [i, u] of [22, 47.5].entries()) boxTree(k, ...p.xz(u, 9), 5.4, 97 + i, { w: 1.2, d: 1.2, yaw: p.yaw });
    k.detail(() => { poles(k, p.xz(-11, 5), p.xz(-6, 5), 3, 10), post(k, ...p.xz(12, 16), 6, p.yaw + 1.57, { twin: true }), post(k, ...p.xz(40, 16), 6, p.yaw + 1.57, { twin: true }), bollards(k, p.xz(25, 20), p.xz(38, 20), 9); for (const u of [26, 31]) bench(k, p.xz(u, 12), p.xz(u + 2.4, 12), { col: rgb(150, 150, 146) }); });
    const s = new Face(k, p.xz(53, 7), p.xz(54.6, 7)); s.box('stone', 0, 1.6, -0.3, 6.4, -0.5, 0, L(rgb(132, 138, 138), 0, 1.6), true), k.detail(() => s.letters('gwanghwamun_hwaumv', 0.8, 4.4, 0.5, { col: rgb(40, 44, 48), d: 0, t: 0.03, down: 1.25, night: 0.2 }));
  }), void STEEL;
}
