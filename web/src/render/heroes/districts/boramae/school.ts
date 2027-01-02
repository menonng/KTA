// 대방동: the main hall of the technical high school (1939; registered heritage no. 13, 2002): three storeys of red brick under a hipped roof of tiles, the
// same to both sides of a gabled middle with a porch on two round posts, white lines drawn through its windows; stair towers and low brick wings behind.
// After seven photographs (1964 to 2012) in 이금진, "등록문화재 13호 대방동 서울공업고등학교 본관" (한국교육시설학회지 19-4) and the satellite's.
// Plan: the map's outline; storeys and bays counted in the photographs.
import { rgb, rng, type Face, type Hole, type Kit, type V3 } from '../../kit';
import { bike, pipe, tree, unit } from '../itaewon/extras';
import { bed } from '../sangam/parts';
import { landFrom } from './land';
import { ON } from './pavements';
import { L, lay, Plan, roomy, spread } from './parts';

const BRICK = L(rgb(90, 55, 47), 0.21, 0.068, 2), WHITE = L(rgb(196, 194, 186)), TILE = L(rgb(116, 76, 56), 0.3, 0.34), FOOT = L(rgb(132, 130, 124), 1.2, 0.5), WOOD = L(rgb(104, 66, 44), 0.5, 0), PANE = rgb(50, 58, 60), FRAME = rgb(206, 204, 196);

export function school(k: Kit) {
  const LEN = 100.7, P = new Plan(k, [-337.5, 6153.2], [-240.6, 6180.7]), land = landFrom(ON.school), F = 3.75, Y = 0.7, EAVE = Y + 3 * F + 0.5, D = -13, MID = LEN / 2, GW = 8.8;
  /** One storey's window: panes in a white frame, a white lintel over it and a sill under it. */
  const window_ = (f: Face, h: Hole, n: number) => {
    f.reveal('brick', h, 0.22, BRICK), f.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: n * 2, nv: 2, col: PANE, line: 0.03, dark: false });
    k.detail(() => { f.frame(h, -0.2, 0.07, 0.09, L(FRAME), { u: Array.from({ length: n - 1 }, (_, i) => h.u0 + ((h.u1 - h.u0) * (i + 1)) / n) }); });
  };
  const wall = (f: Face, a: number, b: number, rows: number, us: number[], w: number, n: number, top = EAVE, lines = true) => {
    const H: Hole[] = [];
    for (let r = 0; r < rows; r++) for (const u of us) H.push({ u0: u - w / 2, u1: u + w / 2, y0: Y + r * F + 0.95, y1: Y + r * F + 2.95 });
    f.wall('brick', a, b, Y, top, H, BRICK), f.rect('stone', a, b, -2.5, Y, 0.04, FOOT), H.forEach((h) => window_(f, h, n));
    for (const h of H) { f.box('conc', h.u0 - 0.18, h.u1 + 0.18, h.y1, h.y1 + 0.22, 0, 0.1, WHITE), f.box('conc', h.u0 - 0.18, h.u1 + 0.18, h.y0 - 0.16, h.y0, -0.1, 0.12, WHITE); }
    if (lines) f.box('conc', a, b, top - 0.34, top, 0, 0.35, WHITE, true);
  };
  const [N, E, S, W] = P.walls(0, LEN, D, 0);
  // ---- the long front: ten windows each side of the middle
  const left = spread(1.2, MID - GW - 0.4, 10), right = left.map((u) => LEN - u).reverse();
  wall(S, 0, MID - GW, 3, left, 2.75, 3), wall(S, MID + GW, LEN, 3, right, 2.75, 3);
  // the middle stands a little forward: a gable, windows in two groups of four held by white lines
  { const f = P.walls(MID - GW, MID + GW, D, 0.5)[2], w = GW * 2, sh = EAVE + 1.1, ap = EAVE + 5.1, H: Hole[] = []; for (const r of [1, 2]) for (const u of [w / 2 - 3.2, w / 2 + 3.2]) H.push({ u0: u - 2.9, u1: u + 2.9, y0: Y + r * F + 0.95, y1: Y + r * F + 2.95 });
    const g: Hole[] = [{ u0: 1.1, u1: 3.3, y0: 1.2, y1: 3.1 }, { u0: w - 3.3, u1: w - 1.1, y0: 1.2, y1: 3.1 }, { u0: 4.9, u1: w - 4.9, y0: 0.1, y1: 3.5 }];
    f.wall('brick', 0, w, Y, sh, [...H, ...g], BRICK), f.rect('stone', 0, 4.9, -2.5, Y, 0.04, FOOT), f.rect('stone', w - 4.9, w, -2.5, Y, 0.04, FOOT), H.forEach((h) => window_(f, h, 4)), window_(f, g[0], 2), window_(f, g[1], 2), f.reveal('brick', g[2], 1.1, BRICK);
    for (const s of [0, 1]) { const q = P.walls(MID - GW, MID + GW, D, 0.5)[s ? 1 : 3]; q.rect('brick', s ? 0 : q.len - 0.5, s ? 0.5 : q.len, 0, sh, 0, BRICK); }
    k.tri('brick', f.at(0, sh, 0), f.at(w, sh, 0), f.at(w / 2, ap, 0), BRICK, [[0, sh], [w, sh], [w / 2, ap]]);
    for (const [a, b] of [[0, w / 2], [w, w / 2]]) k.bar('conc', f.at(a, sh + 0.06, 0.1), f.at(b, ap + 0.08, 0.1), 0.3, 0.3, WHITE, [f.n[0], 0, f.n[1]]);
    for (const r of [1, 2]) for (const y of [Y + r * F + 2.95, Y + r * F + 0.75]) f.box('conc', w / 2 - 6.4, w / 2 + 6.4, y, y + 0.22, -0.05, 0.14, WHITE, true);
    for (const a of [-0.1, w - 0.6]) f.box('conc', a, a + 0.7, sh - 0.2, sh + 0.06, 0, 0.2, WHITE, true);
    k.detail(() => { f.box('conc', w / 2 - 0.45, w / 2 + 0.45, ap - 2, ap - 1.15, 0, 0.06, L(rgb(92, 54, 46)), true); for (let i = 0; i < 4; i++) f.box('metal', w / 2 - 0.4, w / 2 + 0.4, ap - 1.92 + i * 0.18, ap - 1.84 + i * 0.18, 0.06, 0.1, L(rgb(70, 46, 42)), true); });
    // its mark: cloud, pillar and cogs, in white
    f.plate('conc', [[w / 2 - 0.34, EAVE + 1.35], [w / 2 + 0.34, EAVE + 1.35], [w / 2 + 0.34, EAVE + 2.3], [w / 2 - 0.34, EAVE + 2.3]], 0.03, 0.12, L(rgb(206, 206, 200))), f.plate('conc', Array.from({ length: 12 }, (_, i) => [w / 2 + Math.cos(Math.PI * (1 + i / 11)) * 0.95, EAVE + 1.5 + Math.sin(Math.PI * (1 + i / 11)) * 0.62] as [number, number]), 0.03, 0.1, L(rgb(168, 168, 164)));
    // ---- the doors under the porch: timber with lattice over them as in old palaces, the stair hall behind
    { const a = 4.9, b = w - 4.9, d = -1.1; roomy(k, f, a, b, 0.1, 2.5, d - 0.06, 3, { kind: 'hall', deep: 9, wall: rgb(186, 184, 172), floor: rgb(120, 118, 112) }); f.box('conc', a, b, -0.4, 0.1, d - 0.4, 1.2, FOOT), f.box('metal', a, b, 2.5, 2.66, d - 0.1, d + 0.08, WOOD, true);
      const n = 6, s = (b - a) / n; f.rect('metal', a, b, 2.6, 3.5, d, L(rgb(120, 78, 52), 0.4, 0)); for (let i = 0; i < n; i++) { const u = a + i * s; if (i !== 2 && i !== 3) f.box('metal', u, u + s, 0.1, 2.5, d - 0.06, d, WOOD), f.glass(u + s / 2 - 0.16, u + s / 2 + 0.16, 0.8, 2.1, d + 0.012, { nu: 1, nv: 4, col: rgb(150, 156, 150), line: 0.02, use: -1 }); }
      k.detail(() => { for (let i = 0; i <= n; i++) f.box('metal', a + i * s - 0.06, a + i * s + 0.06, 0.1, 3.5, d, d + 0.1, WOOD, true); for (let i = 0; i < n * 3; i++) { const u = a + (i + 0.5) * (s / 3); f.box('metal', u - 0.02, u + 0.02, 2.66, 3.45, d, d + 0.05, WOOD, true); } for (const y of [2.85, 3.05, 3.25]) f.box('metal', a, b, y - 0.02, y + 0.02, d, d + 0.05, WOOD, true); for (let i = 0; i < n; i++) for (const y of [0.35, 1.3]) f.box('metal', a + i * s + 0.15, a + (i + 1) * s - 0.15, y, y + 0.05, d, d + 0.04, WOOD, true);
        // the stair seen through them
        for (let i = 0; i < 9; i++) f.box('inn', w / 2 - 1.7, w / 2 + 1.7, 0.1 + i * 0.17, 0.27 + i * 0.17, d - 8 - i * 0.3, d - 7.7 - i * 0.3, { col: rgb(150, 146, 136), aux: [0.1, 7, 1] }); }); }
    // the porch: a broad white slab on two thick posts, the school's line along its edge
    { const a = -0.4, b = w + 0.4, D2 = 7.6; f.plate('conc', [[a, 4.1], [b, 4.1], [b, 5.15], [a, 5.15]], D2 - 0.25, D2, WHITE, WHITE, 'conc'); k.block('conc', [f.xz(a, 0), f.xz(b, 0), f.xz(b, D2 - 0.2), f.xz(a, D2 - 0.2)], 4.1, 4.95, WHITE, true, L(rgb(90, 112, 128), 1.5, 1.5)); f.pic('boramae_line', a + 0.1, b - 0.1, 4.2, 5.08, D2 + 0.02, 0.08, 0, 'sign');
      for (const u of [w / 2 - 4.3, w / 2 + 4.3]) { const q = f.xz(u, D2 - 2.2); k.tube('conc', q[0], q[1], 0.62, -1.5, 4.1, WHITE, 22); } k.detail(() => { for (const u of [w / 2 - 5, w / 2, w / 2 + 5]) for (const d of [2, 5]) f.box('lamp', u - 0.18, u + 0.18, 4.05, 4.1, d - 0.18, d + 0.18, { col: rgb(255, 236, 206) }, true); });
      lay(k, 'stone', [f.xz(a - 3, 0.5), f.xz(b + 3, 0.5), f.xz(b + 3, 15), f.xz(a - 3, 15)], 0.05, L(rgb(146, 142, 132), 1, 0.5), land); }
    // the gable's own roof running back to the ridge
    const A = (u: number, y: number, v: number): V3 => P.at(u, y, v); k.quad('stone', A(MID - GW - 0.3, sh + 0.02, 0.8), A(MID, ap + 0.2, 0.8), A(MID, ap + 0.2, D / 2 - 1), A(MID - GW - 0.3, sh + 0.02, D / 2), TILE), k.quad('stone', A(MID, ap + 0.2, 0.8), A(MID + GW + 0.3, sh + 0.02, 0.8), A(MID + GW + 0.3, sh + 0.02, D / 2), A(MID, ap + 0.2, D / 2 - 1), TILE); }
  // ---- ends: a door under a white arch, white lines round its windows; the wing at the west runs further back
  for (const [f, s] of [[E, 1], [W, 2]] as const) { wall(f, 0, f.len, 3, [f.len / 2], 1.5, 2), k.detail(() => { const c = s === 1 ? 2.6 : f.len - 2.6; f.box('metal', c - 1, c + 1, 0, 2.5, 0.02, 0.1, WOOD), f.wire('conc', Array.from({ length: 11 }, (_, i): V3 => [c - Math.cos((i / 10) * Math.PI) * 1.25, 2.3 + Math.sin((i / 10) * Math.PI) * 1.1, 0.1]), 0.28, WHITE); for (const u of [c - 1.25, c + 1.25]) f.box('conc', u - 0.14, u + 0.14, 0, 2.3, 0, 0.2, WHITE); }); }
  wall(N, 0, LEN, 3, spread(2, LEN - 2, 20).filter((_, i) => ![2, 3, 9, 10, 16, 17].includes(i)), 1.7, 2);
  // ---- hipped roof of tiles over the whole length, its eaves dark beneath
  { const o = 0.55, r = EAVE + 4.3, a = -o, b = LEN + o, c = D - o, d = o, m = D / 2, h = 6.6, A = (u: number, y: number, v: number): V3 => P.at(u, y, v), y = EAVE + 0.02; k.quad('stone', A(a, y, d), A(b, y, d), A(b - h, r, m), A(a + h, r, m), TILE), k.quad('stone', A(b, y, c), A(a, y, c), A(a + h, r, m), A(b - h, r, m), TILE), k.tri('stone', A(b, y, d), A(b, y, c), A(b - h, r, m), TILE), k.tri('stone', A(a, y, c), A(a, y, d), A(a + h, r, m), TILE); P.cap('conc', a, b, c, d, y - 0.02, L(rgb(120, 116, 108)), true);
    k.detail(() => { const ri = L(rgb(98, 62, 46)); k.bar('stone', A(a + h, r + 0.06, m), A(b - h, r + 0.06, m), 0.34, 0.26, ri); for (const [u, v, q] of [[a, d, a + h], [a, c, a + h], [b, d, b - h], [b, c, b - h]] as const) k.bar('stone', A(u, y + 0.08, v), A(q, r + 0.06, m), 0.28, 0.22, ri); for (let i = 0; i < 26; i++) { const t = (i + 0.5) / 26, u = a + 4 + (b - a - 8) * t; if (Math.abs(u - MID) < GW + 2) continue; k.bar('stone', A(u, y + 0.05, d), A(u, r - 0.1, m), 0.07, 0.08, ri); } for (const u of [22, 40, 62, 80]) { const q = P.p(u, m); k.box('brick', q[0], r - 0.6, q[1], 0.5, 1.8, 0.5, 0.28, BRICK), k.box('conc', q[0], r + 1.2, q[1], 0.58, 0.1, 0.58, 0.28, WHITE); }
      for (const u of [0.5, 24, MID - GW - 0.5, MID + GW + 0.5, 76, LEN - 0.5]) pipe(k, S, u, 0, EAVE - 0.3, { col: rgb(120, 116, 110), r: 0.055 }); }); }
  // ---- behind: three towers of stairs and washrooms with their own hips, low wings with white edges, bicycles under a clear roof
  const R = rng(5);
  for (const [a, b, c, top] of [[9, 17, -20.6, EAVE], [44, 57, -17.5, EAVE + 0.6], [84, 92, -20.6, EAVE]] as const) {
    const w = P.walls(a, b, c, D); w.forEach((f, i) => { if (i === 2) return; wall(f, 0, f.len, 3, i ? [f.len / 2] : spread(0.6, f.len - 0.6, 2), i ? 0.9 : 1.5, 1, top, false), f.box('conc', 0, f.len, top - 0.3, top, 0, 0.2, WHITE, true); });
    const A = (u: number, y: number, v: number): V3 => P.at(u, y, v), m = (a + b) / 2, h = 2.6; k.quad('stone', A(a - 0.3, top, D), A(a - 0.3, top, c - 0.3), A(m, top + h, c + 3), A(m, top + h, D + 1), { ...TILE }), k.quad('stone', A(b + 0.3, top, c - 0.3), A(b + 0.3, top, D), A(m, top + h, D + 1), A(m, top + h, c + 3), TILE), k.tri('stone', A(b + 0.3, top, c - 0.3), A(a - 0.3, top, c - 0.3), A(m, top + h, c + 3), TILE);
  }
  for (const [a, b, c, h] of [[19, 30, -18.6, 7.6], [66, 78, -18.6, 7.6], [31, 42, -17, 3.6]] as const) {
    const w = P.walls(a, b, c, D); w.forEach((f, i) => { if (i === 2) return; const H: Hole[] = []; for (let y = 1.9; y < h - 1; y += 3.6) for (const u of spread(0.5, f.len - 0.5, i ? 2 : 4)) H.push({ u0: u - 0.55, u1: u + 0.55, y0: y, y1: y + 0.8 }); f.wall('brick', 0, f.len, -2.5, h, H, BRICK), H.forEach((q) => window_(f, q, 2)), f.box('conc', -0.3, f.len + 0.3, h - 0.55, h, 0, 0.45, WHITE, true); if (h > 5) f.box('conc', 0, f.len, 3.7, 4.05, 0, 0.06, WHITE); });
    P.cap('conc', a, b, c, D, h - 0.1, L(rgb(134, 132, 124), 1.2, 1.2)); k.detail(() => { const f = w[0]; for (let i = 0; i < 3; i++) { const q = P.p(a + 2 + i * 2.4, c + 1.6); k.box('metal', q[0], h - 0.1, q[1], 0.9, 1.5, 0.4, -0.277, L(rgb(190, 192, 188), 0.1, 0)); } f.box('metal', 1, 1.95, land(...f.xz(1.5)), land(...f.xz(1.5)) + 2.1, 0, 0.06, L(rgb(196, 196, 190))), unit(k, f, f.len - 1.4, 1.2); }); }
  k.detail(() => { const f = P.walls(20, 76, -22.6, -19)[0], y = (u: number) => land(...f.xz(u, 0)); for (let i = 0; i < 2; i++) { const a = 3 + i * 29, b = a + 18, g = y((a + b) / 2); for (let u = a; u <= b; u += 3.6) f.box('metal', u - 0.04, u + 0.04, g - 0.4, g + 2.1, -0.05, 0.03, L(rgb(70, 92, 84)), true), f.wire('metal', [[u, g + 2.1, 0], [u, g + 2.4, 0.9], [u, g + 2.2, 1.7]], 0.05, L(rgb(70, 92, 84)));
      k.quad('glass', f.at(a, g + 2.44, 0.9), f.at(a, g + 2.22, 1.8), f.at(b, g + 2.22, 1.8), f.at(b, g + 2.44, 0.9), { col: rgb(120, 142, 140), aux: [0.02, 0.02, -1] }), k.quad('glass', f.at(a, g + 2.14, -0.1), f.at(a, g + 2.44, 0.9), f.at(b, g + 2.44, 0.9), f.at(b, g + 2.14, -0.1), { col: rgb(120, 142, 140), aux: [0.02, 0.02, -1] });
      for (let j = 0; j < 17; j++) { const u = a + 0.7 + j * 1.02, q = f.xz(u, 0.9); if (R() < 0.85) bike(k, q[0], land(...q), q[1], Math.atan2(-f.n[1], f.n[0]) + (R() - 0.5) * 0.15, [rgb(60, 66, 74), rgb(120, 52, 46), rgb(150, 152, 150), rgb(44, 62, 84)][Math.floor(R() * 4)]); } } });
  // ---- before it: beds of pines and clipped shrubs along the whole front, the stone that says what it is
  { const at = (u: number, v: number): V3 => { const q = P.p(u, v); return [q[0], land(...q), q[1]]; }; for (const [a, b] of [[2, 36], [66, 98]] as const) { lay(k, 'conc', P.ring(a, b, 1.2, 6), 0.06, L(rgb(76, 76, 48)), land), k.detail(() => bed(k, P.ring(a, b, 1.3, 5.8), land, 0.6, 0.55, 30 + a)); for (let u = a + 3; u < b; u += 6.5) u % 2 < 1.2 ? k.pine(...at(u, 3.4), 7 + R() * 2.5, 60 + u) : tree(k, ...at(u, 3.6), 5.4 + R(), 60 + u); }
    k.detail(() => { const q = at(MID + GW + 3, 2.2); k.box('stone', q[0], q[1] - 0.1, q[2], 0.9, 1.2, 0.25, -0.277, L(rgb(120, 120, 116), 0.6, 0)), S.pic('boramae_heritage', MID - GW - 1.3, MID - GW - 0.7, 1.5, 2.1, 0.03, 0, 0, 'sign'); }); }
}
