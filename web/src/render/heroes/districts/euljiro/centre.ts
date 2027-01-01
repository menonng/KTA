// 수하동: the pair of glass towers over 청계천 (2010, 32 storeys, 148 m): the west one in boxes that step back as they rise, the east one a plain sheet with a
// steel frame for a crown, and between them and the stream the long low hall with its white blades, the open roof on posts and the twisted lattice
// (docs/districts/euljiro.md section 10).
import { Face, rgb, rng, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { curtain, pad, top, tree } from '../yeouido/blocks';
import { L, Plan, roofKit, STEEL } from '../yeouido/parts';
import { bed, bench, camera, canopy, hall, post } from '../yeouido/street';
import { downlights, drape, rows, seq, shopFront, slats, yard } from '../jongno/downtown';
import { landOf } from '../jongno/downland';
import { CENTRE_ON } from './pavements';

const SEA = rgb(44, 82, 112), LIGHT = rgb(78, 114, 136), GREENY = rgb(34, 60, 66), ALU = rgb(168, 172, 170), FH = 4.3;
const glassy = (k: Kit, f: Face, y0: number, y1: number, col: RGB, d = 0, a = 0, b = f.len) => { const n = Math.max(1, Math.round((y1 - y0) / FH)), h = (y1 - y0) / n; curtain(f, a, b, y0, y1, d, { w: 1.5, h: h / 2, col, line: 0.022, fin: [0.05, 0.14], finCol: rgb(140, 156, 162) }); rows(f, a, b, seq(y0, n, h), 0.2, d, d + 0.2, L(ALU, 1.5, 0)); void k; };
const box = (k: Kit, ring: V2[], y0: number, y1: number, col: RGB, lid = true, skip?: (f: Face) => boolean) => { for (const f of k.faces(ring)) if (f.len > 0.3 && !skip?.(f)) glassy(k, f, y0, y1, col); if (lid) { k.cap('metal', ring, y1, L(rgb(126, 132, 132), 1.5, 1.5)); k.detail(() => { for (const f of k.faces(ring)) f.box('metal', 0, f.len, y1 - 0.1, y1 + 0.35, -0.2, 0.2, L(ALU), true); }); } k.cap('metal', ring, y0, L(rgb(96, 102, 104), 1.5, 1.5), true); };

/** The west tower. A lane of the map crosses under it: it keeps its way through (4.7 m clear). */
export function centreWest(k: Kit) {
  const W0: V2[] = [[5222.1, -1093.5], [5222.1, -1136.5], [5256.6, -1146.7], [5256.6, -1093.5]], Y0 = 13.4, R1 = (x0: number, x1: number, z0: number, z1: number): V2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  // the boxes: the whole foot to 92 m, a slab at the street corner to 122, the shaft behind to 137, the crown
  box(k, W0, Y0, 92, GREENY); box(k, [[5222.1, -1093.6], [5222.1, -1136.3], [5240.5, -1141.8], [5240.5, -1093.6]], 92, 123, LIGHT), box(k, [[5240.5, -1093.6], [5240.5, -1135], [5249.5, -1137.6], [5249.5, -1093.6]], 92, 105, SEA), box(k, R1(5223.6, 5255.4, -1130.5, -1093.6), 92, 138, SEA);
  const jut = [[5256.6, -1139.5], [5258.6, -1139.5], [5258.6, -1112], [5256.6, -1112]] as V2[]; box(k, jut, 46, 79, LIGHT);
  const C = R1(5223.6, 5255.4, -1130.5, -1093.6), H = 148; for (const f of k.faces(C)) {
    // the crown: folded panes, over them an open frame with the name before it
    const n = Math.round(f.len / 6.2), w = f.len / n; for (let i = 0; i < n; i++) { const P = (u: number, y: number, d: number) => f.at(u, y, d), a = i * w, m = a + w * 0.5, b = a + w; for (const [u0, d0, u1, d1] of [[a, 0, m, 0.9], [m, 0.9, b, 0]] as const) k.quad('glass', P(u0, 133.5, d0), P(u1, 133.5, d1), P(u1, 138.4, d1), P(u0, 138.4, d0), { col: SEA, aux: [-0.03, 0.03, 0] }, [[0, 0], [2, 0], [2, 1], [0, 1]]), k.quad('pane', P(u0, 138.4, d0), P(u1, 138.4, d1), P(u1, H, d1), P(u0, H, d0), { col: [1, 1, 1], aux: [0.3, 1, 0] }), k.bar('metal', P(u0, H, d0), P(u1, H, d1), 0.25, 0.35, L(ALU)), k.bar('metal', P(u0, 138.4, d0), P(u1, 138.4, d1), 0.2, 0.3, L(ALU)); k.bar('metal', P(a, 133.5, 0), P(a, H, 0), 0.2, 0.2, L(ALU)), k.bar('metal', P(m, 138.4, 0.9), P(m, H, 0.9), 0.12, 0.12, L(ALU)), k.detail(() => { for (let y = 139.6; y < H; y += 1.2) k.bar('metal', P(a, y, 0), P(m, y, 0.9), 0.06, 0.1, L(ALU)), k.bar('metal', P(m, y, 0.9), P(b, y, 0), 0.06, 0.1, L(ALU)); }); }
  }
  k.cap('conc', C, 138.2, L(rgb(118, 122, 120), 1.2, 1.2)); const p = new Plan(k, [5223.6, -1093.6], [5223.6, -1130.5]); roofKit(p, 4, 32, -28, -4, 138.2, 71), pad(k, [5239.5, -1104], 6.6, 147, 0);
  new Face(k, [5255.4, -1130.5], [5223.6, -1130.5]).letters('euljiro_naeil', 16, 141.4, 3, { col: rgb(206, 208, 206), d: 1.15, t: 0.25, night: 1.5, fit: 25 }), new Face(k, [5223.6, -1130.5], [5223.6, -1093.6]).letters('euljiro_naeil', 19, 141.4, 3, { col: rgb(206, 208, 206), d: 1.15, t: 0.25, night: 1.5, fit: 25 });
  // ---- its foot, in two halves with the lane between
  const ceil = L(rgb(112, 114, 112), 1.5, 1.5); k.cap('metal', R1(5222.1, 5256.6, -1119.4, -1114.9), 4.75, ceil, true);
  const halves: V2[][] = [R1(5222.1, 5256.6, -1114.9, -1093.5), [[5222.1, -1119.4], [5222.1, -1136.5], [5256.6, -1146.7], [5256.6, -1119.4]]];
  halves.forEach((r, h) => k.faces(r).forEach((f, i) => { const m = f.xz(f.len / 2), lane = Math.abs(m[1] + 1114.9) < 0.3 || Math.abs(m[1] + 1119.4) < 0.3; f.rect('stone', 0, f.len, -0.8, 0.04, 0.03, L(rgb(96, 98, 98), 1.2, 0)); if (lane) return void (f.rect('stone', 0, f.len, 0.04, 4.75, 0, L(rgb(150, 148, 142), 1.2, 0.8)), k.detail(() => downlights(f, 1, f.len - 1, 1, 3, 4.75, 6, 1)), f.glass(4, f.len - 4, 0.6, 3.6, 0.02, { nu: 12, nv: 1, col: rgb(60, 76, 84), line: 0.04, use: 2 }));
    const west = m[0] < 5223; if (west || h) hall(f, 0.05, f.len - 0.05, 0.05, Y0 - 0.6, { deep: h ? 9 : 8, seed: 90 + h * 4 + i, doors: [f.len * 0.3, f.len * 0.7], turn: [f.len / 2], wall: rgb(186, 180, 166), lights: 'lines', bars: [4.9, 9], lifts: west && !h ? 3 : 0, people: 3, desk: f.len * 0.5 + 1 }); else f.glass(0, f.len, 0.05, Y0, 0, { nu: Math.round(f.len / 1.5), nv: 3, col: GREENY, line: 0.04, use: 2 }); f.rect('metal', 0, f.len, Y0 - 0.6, Y0, 0.05, L(ALU, 1.5, 0)); k.detail(() => { slats(f, 0, Math.round(f.len / 3) + 1, 3, 0.1, 0.05, Y0, 0, 0.3, L(ALU)); camera(f, 1, 4.6, 0.1); }); }));
  for (const x of [5222.1, 5256.6]) { const f = x < 5230 ? new Face(k, [x, -1119.4], [x, -1114.9]) : new Face(k, [x, -1114.9], [x, -1119.4]); f.rect('metal', 0, f.len, 4.75, Y0, 0, L(rgb(84, 92, 94), 1.3, 1.4)); }
}
/** The east tower and the grey shaft of lifts between the two. */
export function centreEast(k: Kit) {
  const R: V2[] = [[5273.6, -1115.2], [5309.4, -1115.2], [5309.4, -1062.6], [5273.7, -1062.8]], Y0 = 11.6, H = 143, GT = 134.5;
  for (const f of k.faces(R)) { const m = f.xz(f.len / 2), north = m[1] < -1114; glassy(k, f, Y0, 86, north ? GREENY : SEA), glassy(k, f, 86, GT, north ? LIGHT : SEA);
    // the crown: a frame of pale steel, three rails, the plant seen through it
    const n = Math.round(f.len / 3), w = f.len / n; for (let i = 0; i <= n; i++) f.box('metal', Math.min(f.len - 0.16, i * w), Math.min(f.len, i * w + 0.16), GT, H, -0.3, 0.1, L(ALU)); for (const y of [GT, GT + 2.8, GT + 5.6, H - 0.4]) f.box('metal', 0, f.len, y, y + 0.4, -0.3, 0.14, L(ALU), true); k.detail(() => { for (let y = GT + 0.9; y < H - 0.6; y += 0.9) f.box('metal', 0, f.len, y, y + 0.08, -0.1, 0.02, L(rgb(180, 182, 178)), true); }); }
  k.cap('conc', R, GT + 0.3, L(rgb(120, 124, 122), 1.2, 1.2)); const p = new Plan(k, [5309.4, -1062.6], [5309.4, -1115.2]); roofKit(p, 6, 34, -30, -6, GT + 0.3, 73, rgb(150, 126, 100)), pad(k, [5291, -1073], 6.6, H + 0.1, 0);
  box(k, [[5273.6, -1117.4], [5282.6, -1117.4], [5282.6, -1115.2], [5273.6, -1115.2]], 73, 88, LIGHT);
  // (the shaft joins them over the lane's court)
  const S: V2[] = [[5261, -1107], [5270.4, -1107], [5270.4, -1095], [5261, -1095]]; for (const f of k.faces(S)) f.rect('metal', 0, f.len, 5.2, 89, 0, L(rgb(124, 130, 130), 1.5, 2.15)); k.cap('metal', S, 89, L(rgb(112, 118, 118))), k.cap('metal', S, 5.2, L(rgb(112, 118, 118)), true);
  for (const [a, b] of [[5256.7, 5261], [5270.4, 5273.6]]) for (let y = 30; y < 88; y += 8.6) { k.block('metal', [[a, -1104], [b, -1104], [b, -1099], [a, -1099]], y, y + 3.4, L(rgb(70, 96, 108), 1, 3.4), true); }
  for (const x of [5262, 5269.4]) for (const z of [-1106, -1096]) k.tube('stone', x, z, 0.5, -0.3, 5.2, L(rgb(150, 148, 142), 0, 1.3), 14);
  k.faces(R).forEach((f, i) => { const m = f.xz(f.len / 2), pub = m[0] > 5305 || m[1] > -1064; f.rect('stone', 0, f.len, -0.8, 0.04, 0.03, L(rgb(96, 98, 98), 1.2, 0)); pub ? hall(f, 0.05, f.len - 0.05, 0.05, Y0 - 0.5, { deep: 9, seed: 96 + i, doors: [f.len * 0.34, f.len * 0.5, f.len * 0.66], wall: rgb(186, 180, 166), lights: 'discs', bars: [4.9], lifts: 3, people: 4, seats: [6] }) : f.glass(0, f.len, 0.05, Y0 - 0.5, 0, { nu: Math.round(f.len / 1.5), nv: 2, col: GREENY, line: 0.04, use: 2 }); f.rect('metal', 0, f.len, Y0 - 0.5, Y0, 0.05, L(ALU, 1.5, 0)); k.detail(() => slats(f, 0, Math.round(f.len / 3) + 1, 3, 0.1, 0.05, Y0, 0, 0.3, L(ALU))); if (pub) canopy(f, f.len * 0.3, f.len * 0.7, 4.3, 2.6, rgb(150, 154, 152), { ties: 4 }); });
}
/** The low hall along the stream, its roof garden, the white open roof at its east end, the lattice, the square. */
export function centreHall(k: Kit) {
  const land = landOf('centre', CENTRE_ON), rnd = rng(28), A: V2 = [5309.3, -1162.4], B: V2 = [5257, -1146.9], n = new Plan(k, A, B), len = Math.hypot(A[0] - B[0], A[1] - B[1]), T = 10.6;
  // the diagonal front: shops behind tall glass, over them a band 5 m high of white blades before pale glass, a white lip
  const fr = n.face(13, 0, len, 0), hallR: V2[] = [n.xz(13, 0), B, [5256.7, -1119.4], [5297, -1119.4]];
  shopFront(fr, 0.3, fr.len - 0.3, 0.05, 4.8, 0, ['cafe', 'bakery', 'lobby', 'bank', 'books'], 41, { doors: [5, 15, 24, 34], col: rgb(150, 154, 152), step: 1.5, transom: 2.7 }); fr.glass(0, fr.len, 4.8, T, 0, { nu: Math.round(fr.len / 1.5), nv: 2, col: rgb(120, 146, 148), line: 0.03, dark: false, use: 2 }), slats(fr, 0, Math.floor(fr.len / 0.62) + 1, 0.62, 0.09, 4.6, T, 0.25, 0.6, L(rgb(192, 194, 190))), fr.box('metal', -0.2, fr.len + 0.1, T, T + 0.7, -0.3, 0.9, L(rgb(200, 202, 198), 1.5, 0), true), fr.box('metal', 0, fr.len, 4.45, 4.8, -0.1, 0.5, L(ALU), true);
  const eg = new Face(k, [5297, -1119.4], n.xz(13, 0)); eg.glass(0, eg.len, 0.05, T, 0, { nu: Math.round(eg.len / 1.5), nv: 3, col: rgb(74, 104, 108), line: 0.04, use: 2 }), eg.box('metal', 0, eg.len, T, T + 0.7, -0.3, 0.5, L(rgb(200, 202, 198), 1.5, 0), true); const sb = new Face(k, [5256.7, -1119.4], [5297, -1119.4]); sb.rect('stone', 0, sb.len, 0.05, T + 0.7, 0, L(rgb(150, 148, 142), 1.5, 0.9));
  k.cap('glass', hallR, T + 0.5, { col: rgb(52, 92, 92), aux: [0.04, 0.04, -1] }); fr.letters('euljiro_naeil', fr.len * 0.55, T + 1, 1.5, { col: rgb(60, 66, 72), side: rgb(40, 44, 48), d: 0.6, t: 0.16, night: 0.9 });
  // the two steps of terrace behind it, lawn and hedges on the upper
  const t1: V2[] = [[5257, -1139], [5287, -1139], [5287, -1119.6], [5257, -1119.6]], t2: V2[] = [[5257, -1134], [5284, -1134], [5284, -1119.6], [5257, -1119.6]]; box(k, t1, T + 0.5, 15.4, rgb(64, 100, 102)), box(k, t2, 15.4, 20.4, rgb(64, 100, 102)); k.cap('conc', [[5258.5, -1132.6], [5282.6, -1132.6], [5282.6, -1121], [5258.5, -1121]], 20.5, L(rgb(74, 92, 48)));
  k.detail(() => { for (let x = 5258.5; x < 5283; x += 1) k.shrub(x, 20.4, -1132.9, 0.6, Math.round(x)), k.shrub(x, 20.4, -1120.8, 0.55, Math.round(x) + 50); });
  // ---- the open roof: a grid of white steel on posts, one corner raised
  const E: V2[] = [n.xz(-0.3, 0.6), n.xz(13.4, 0.6), [5297.6, -1120.5], [5309.4, -1120.5]], up = (i: number, j: number, d = 0): V3 => { const a = i / 8, b = j / 12, x = (E[0][0] * (1 - a) + E[1][0] * a) * (1 - b) + (E[3][0] * (1 - a) + E[2][0] * a) * b, z = (E[0][1] * (1 - a) + E[1][1] * a) * (1 - b) + (E[3][1] * (1 - a) + E[2][1] * a) * b; return [x, 11.4 + 2.4 * (1 - b) * (1 - a) + d, z]; }, WH = L(rgb(202, 203, 200));
  for (let i = 0; i <= 8; i++) k.bar('metal', up(i, 0), up(i, 12), 0.22, i % 8 ? 0.45 : 0.8, WH); for (let j = 0; j <= 12; j++) k.bar('metal', up(0, j, 0.1), up(8, j, 0.1), 0.2, j % 12 ? 0.4 : 0.8, WH); k.detail(() => { for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) if ((i * 5 + j * 3) % 4 < 2) { k.bar('metal', up(i + 0.5, j), up(i + 0.5, j + 1), 0.5, 0.06, WH); } });
  for (const [i, j] of [[1, 1], [1, 6], [1, 11], [7, 1], [7, 6]]) { const t = up(i, j); k.tube('metal', t[0], t[2], 0.28, -0.3, t[1] - 0.1, WH, 14); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1.4], [0, -1]]) k.bar('metal', [t[0], t[1] - 2.6, t[2]], up(Math.max(0, Math.min(8, i + di)), Math.max(0, Math.min(12, j + dj))), 0.14, 0.14, WH); }
  // ---- a turning lattice of steel by its posts (the game's own: eight legs that wind about a core)
  const c = n.xz(4, 1.4), NL = 10, LH = 12, at = (i: number, t: number, w: number): V3 => { const a = (i / 8) * 6.2832 + w * t * 2.1, r = 1.25 + 0.35 * Math.cos(t * 9.4); return [c[0] + Math.cos(a) * r, 0.2 + LH * t, c[1] + Math.sin(a) * r]; };
  drape(k, land, () => {
    for (let i = 0; i < 8; i++) for (const w of [1, -1]) for (let j = 0; j < NL; j++) k.bar('metal', at(i, j / NL, w), at(i, (j + 1) / NL, w), 0.09, 0.09, L(rgb(168, 170, 166))); k.tube('stone', c[0], c[1], 1.9, -0.2, 0.25, L(rgb(110, 110, 106), 1, 0), 20);
    // ---- the square down to the lane: beds of grass in timber edges, birches, benches, lamps
    for (const [a, b] of [[20, 25], [30, 34.5], [39, 44.5]]) { bed(k, n.rect(a, b, 0.75, 1.7), { h: 0.4, seed: 30 + a, dense: 2, col: rgb(122, 98, 66) }); }
    k.detail(() => { for (const u of [25.6, 35.1]) bench(k, n.xz(u, 1.2), n.xz(u + 1.6, 1.2), { wood: true }); for (const u of [19, 51]) post(k, ...n.xz(u, 1.7), 5, n.yaw + 1.57); });
  });
  yard(n, -1, 54, 0, 2.3, land, rgb(150, 150, 146), { slab: 0.9, band: 6 }), void top, void tree, void rnd, void STEEL;
}
