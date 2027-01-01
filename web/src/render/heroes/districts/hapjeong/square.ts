// The four pale apartment towers at the 합정 crossing and the shops under them (docs/districts/hapjeong.md).
import { Face, inset, outward, rgb, rng, shade, type Kit, type V2 } from '../../kit';
import { shop, person } from './court';
import { cooler, DARK, L, mix } from './parts';
import { aboard, ALU, bed, bench, bike, bin, bollard, camera, can, caged, grate, guard, hoops, INK, IRON, louvre, manhole, pipe, sheetOf, spots, tree, vent } from './street';

const WALL = rgb(170, 168, 160), GREY = rgb(126, 127, 128), SLATE = rgb(92, 104, 124), WOOD = rgb(82, 60, 51), LAWN = L(rgb(66, 74, 42));

/** An apartment tower with three wings. `ends`: which walls of the outline are the ends of wings. */
function flats(k: Kit, pts: V2[], H: number, foot: number, seed: number) {
  const r = outward(pts), st = 3, n = Math.round((H - foot - 5) / st), y0 = foot + 5, y1 = y0 + n * st, F = k.faces(r), R = rng(seed);
  // a field of windows: the glass's own pale lines, drawn wide, are the wall between them
  const grid = (f: Face, u0: number, u1: number, nu: number, tall: number, wide: number, col = rgb(92, 112, 116)) => {
    const o = Math.floor(Math.abs(f.a[0] * 7.3 + f.a[1] * 3.1 + u0 * 1.7)) % 997;
    k.quad('glass', f.at(u0, y0, 0.02), f.at(u1, y0, 0.02), f.at(u1, y1, 0.02), f.at(u0, y1, 0.02), { col, aux: [(1 - wide) / 2, (1 - tall) / 2, 1] }, [[o, 4], [o + nu, 4], [o + nu, 4 + n], [o, 4 + n]]);
  };
  k.ring('conc', inset(r, 0.8), foot - 0.9, y0, L(rgb(128, 130, 132), 2, 1.2));
  k.cap('conc', r, y0, L(shade(WALL, 0.8)), true);
  F.forEach((f, i) => {
    f.rect('conc', 0, f.len, y0, y1 + 1.2, 0, L(WALL, 3, st));
    if (f.len < 3) return f.rect('metal', 0, f.len, y0, y1, 0.015, L(SLATE, 0, st));
    const end = f.len > 8 && f.len < 15 && ((f.b[0] - f.a[0]) * (F[(i + 1) % F.length].b[1] - f.b[1]) - (f.b[1] - f.a[1]) * (F[(i + 1) % F.length].b[0] - f.b[0])) !== 0 && F[(i + 1) % F.length].len > 6 && F[(i + F.length - 1) % F.length].len > 6;
    if (f.len < 8.8 && end) {
      grid(f, 1.2, f.len - 1.2, 2, 0.5, 0.62);
    } else if (end) {
      // a wing's end: a dark slot of kitchen windows between blank panels, a field of windows, a slate stripe
      f.box('conc', 0, f.len * 0.38, y0 - 2.4, y1 + 5, 0, 0.45, L(shade(WALL, 1.04), 3, st));
      k.quad('glass', f.at(1.6, y0, 0.47), f.at(2.6, y0, 0.47), f.at(2.6, y1, 0.47), f.at(1.6, y1, 0.47), { col: rgb(70, 62, 58), aux: [0.02, 0.2, 1] }, [[3, 4], [4, 4], [4, 4 + n], [3, 4 + n]]);
      grid(f, f.len * 0.42, f.len - 0.6, 3, 0.56, 0.72);
    } else {
      grid(f, 0.9, f.len * 0.55, Math.max(1, Math.round(f.len * 0.2)), 0.5, 0.52);
      // slate recess by the joint of the wings, living-room windows across it
      f.rect('metal', f.len * 0.6, f.len - 0.4, y0, y1, 0.03, L(SLATE, 0, st));
      k.quad('glass', f.at(f.len * 0.64, y0, 0.05), f.at(f.len - 0.9, y0, 0.05), f.at(f.len - 0.9, y1, 0.05), f.at(f.len * 0.64, y1, 0.05), { col: rgb(74, 92, 104), aux: [-0.03, 0.16, 1] }, [[9, 4], [11, 4], [11, 4 + n], [9, 4 + n]]);
    }
    if (f.len > 7) k.detail(() => {
      for (let j = 0; j < n; j++) {
        // floor lines; a balcony plate now and then at the edge of a wing
        f.box('conc', f.len * 0.6, f.len - 0.4, y0 + j * st - 0.12, y0 + j * st + 0.12, 0, 0.16, L(rgb(170, 174, 178)));
        if (j % 2 === 0 && !end) cooler(f, f.len * 0.57, y0 + j * st + 0.35, 0.02);
        if (R() < 0.8 && !end) f.box('metal', 0.05, 0.85, y0 + j * st + 0.1, y0 + j * st + 1.1, 0, 0.55, L(rgb(150, 156, 158)));
      }
    });
  });
  k.roof('conc', r, y1 + 1.2, 1.2, 0.3, L(WALL));
  // crowns: each wing ends in a white portal round open sky, a slanting green-dark screen in the middle
  F.forEach((f) => {
    if (f.len < 8 || f.len > 15) return;
    const w = L(rgb(206, 205, 200)), t = y1 + 5.5;
    for (const u of [0, f.len - 0.7]) f.box('conc', u, u + 0.7, y1, t, -5, 0.05, w, true);
    f.box('conc', 0, f.len, t - 0.9, t, -5, 0.05, w, true);
    f.rect('glass', 0.7, f.len - 0.7, y1 + 1.2, t - 0.9, -2.5, { col: rgb(48, 72, 70), aux: [0.05, 0.05, -1] });
    const g = new Face(k, f.xz(f.len, -2.5), f.xz(0, -2.5));
    g.rect('metal', 0.7, f.len - 0.7, y1 + 1.2, t - 0.9, 0, L(rgb(58, 78, 76), 1, 1));
  });
  const m = r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length] as V2, [0, 0] as V2);
  k.box('conc', m[0], y1, m[1], 4.5, 6.5, 4.5, 0.4, L(WALL, 2, 2));
  k.detail(() => {
    // on the roof: a tank, two masts with their dishes, rows of machines, a rail
    k.tube('metal', m[0] + 1.5, m[1], 1.4, y1 + 6.5, y1 + 8.6, L(rgb(168, 170, 166), 0.6, 0.6), 16);
    for (const s of [-1, 1]) k.tube('metal', m[0] + s * 3.4, m[1] + 2.6, 0.06, y1 + 6.5, y1 + 11.5, ALU, 6), k.tube('metal', m[0] + s * 3.4, m[1] + 2.6, 0.45, y1 + 9.2, y1 + 9.35, L(rgb(190, 190, 186)), 12), k.box('lamp', m[0] + s * 3.4, y1 + 11.5, m[1] + 2.6, 0.1, 0.14, 0.1, 0, L(rgb(190, 60, 44)), true);
    for (let i = 0; i < 4; i++) k.box('metal', m[0] - 3 + i * 1.9, y1 + 6.5, m[1] - 2.4, 0.6, 1.3, 0.5, 0.4, L(rgb(158, 160, 158), 0.09, 0), true);
  });
  // the entrance storey: steel louvres and lamps round the legs over the garden deck
  F.forEach((f) => { if (f.len > 6) { const g = new Face(k, f.xz(0, -0.8), f.xz(f.len, -0.8)); g.glass(1, f.len * 0.55, foot + 0.1, foot + 3, 0.03, { nu: Math.max(1, Math.round(f.len / 3)), nv: 1, col: rgb(70, 82, 84), line: 0.05, use: 3 }), louvre(k, g, f.len * 0.62, f.len - 1, foot + 0.4, foot + 3), spots(k, [f.at(f.len * 0.3, y0 - 0.02, -0.4), f.at(f.len * 0.7, y0 - 0.02, -0.4)], 0.1); } });
}
const A1: V2[] = [[-1215, 708.7], [-1215.35, 707.05], [-1204.7, 704.85], [-1202.15, 717.1], [-1213.1, 719.35], [-1213.45, 717.7], [-1217, 718.4], [-1223.25, 731.6], [-1236.45, 725.35], [-1229.95, 712.2], [-1236.8, 703.15], [-1229.95, 698.25], [-1221.1, 709.95]];
const A2: V2[] = [[-1230.9, 642.5], [-1231.25, 640.9], [-1220.65, 638.7], [-1218.1, 650.95], [-1229, 653.2], [-1229.35, 651.55], [-1232.9, 652.2], [-1239.2, 665.45], [-1252.35, 659.2], [-1245.9, 646.05], [-1252.7, 637], [-1245.9, 632.1], [-1237, 643.75]];
const B1: V2[] = [[-1161.95, 790.5], [-1146.55, 795.55], [-1132.8, 783.05], [-1126.4, 790.1], [-1140.7, 803.05], [-1136.65, 820.1], [-1145.5, 822.15], [-1149.75, 804.2], [-1164.6, 799.25]];
const B2: V2[] = [[-1173.55, 789.7], [-1172.55, 798.85], [-1185.85, 800.25], [-1194.35, 817.3], [-1204.4, 812.6], [-1195.85, 795.35], [-1204.35, 784], [-1197.05, 778.75], [-1187.65, 791.2]];
export const flatsN1 = (k: Kit) => flats(k, A1, 118, 9.5, 2);
export const flatsN2 = (k: Kit) => flats(k, A2, 118, 9.5, 3);
export const flatsS1 = (k: Kit) => flats(k, B1, 122, 13, 4);
export const flatsS2 = (k: Kit) => flats(k, B2, 122, 13, 5);

/** Glass along a wall: upstairs panes with the painted shops behind them in real frames, at the street real shops side by side. */
function front(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, w = 1.6, deep = 4, lite = false) {
  const k = f.k, len = u1 - u0;
  if (y0 > 1 || len < 2.6) {
    f.glass(u0, u1, y0, y1, d, { nu: Math.max(1, Math.round(len / w)), nv: 1, col: rgb(74, 88, 90), line: 0.05, use: 2 });
    return k.detail(() => f.frame({ u0, u1, y0, y1 }, d, 0.05, 0.08, INK, { u: Array.from({ length: Math.max(0, Math.round(len / w) - 1) }, (_, i) => u0 + ((i + 1) * len) / Math.round(len / w)), y: y1 - y0 > 2.6 ? [y0 + 0.9] : [] }));
  }
  const n = Math.max(1, Math.round(len / 9)), s = len / n, g = new Face(k, f.xz(0, d), f.xz(f.len, d)), h = Math.min(y1, 4.6), q = Math.abs(Math.round(f.a[0] * 3 + f.a[1] * 5));
  for (let i = 0; i < n; i++) {
    shop(k, g, y0, h, deep, q + i * 5, { u0: u0 + i * s + 0.06, u1: u0 + (i + 1) * s - 0.06, name: (q + i) % 5 === 4 ? undefined : `hj_f${((q + i) % 8) + 1}`, people: (q + i) % (lite ? 6 : 3) === 0, lite });
    g.box('metal', u0 + i * s - 0.06, u0 + i * s + 0.06, y0, h, -0.1, 0.1, IRON);
  }
  g.box('metal', u1 - 0.06, u1 + 0.06, y0, h, -0.1, 0.1, IRON), g.box('stone', u0, u1, 0, y0, -0.05, 0.14, L(rgb(84, 82, 78)));
}
function roofGarden(k: Kit, p: V2[], y: number, spots: V2[], seed: number) {
  k.cap('conc', p, y, LAWN);
  k.detail(() => spots.forEach((q, i) => { for (let j = 0; j < 4; j++) k.shrub(q[0] + Math.sin(i * 2 + j * 1.9) * 2.4, y, q[1] + Math.cos(i + j * 2.3) * 2.4, 0.8 + ((i + j) % 3) * 0.3, seed + i * 5 + j); }));
}

/** North half: a slate block with a louvred glass front on the avenue, a curved court behind it, a second block at the corner. */
export function squareNorth(k: Kit) {
  const H = 14.2, P = L(GREY, 2.2, 0.75), dark = L(rgb(60, 63, 68)), rim = L(rgb(150, 153, 156));
  const E: V2[] = [[-1189.7, 666.6], [-1166.4, 660.95], [-1157.4, 697.75], [-1182.2, 698.9], [-1184.4, 698.65], [-1190.25, 675.15]];
  const e = new Face(k, [-1157.4, 697.75], [-1166.4, 660.95]), n = new Face(k, [-1166.4, 660.95], [-1189.7, 666.6]);
  // avenue front: glass shops, the louvres over them hung in a slate frame, a deep band on top
  front(e, 0.4, e.len - 3.5, 0.1, 4.6, -0.9, 2.2), e.box('metal', e.len - 3.4, e.len, 0, H, -1, 0, P), e.box('metal', 0, e.len, 4.6, 5.5, -1, 0, P), e.box('metal', 0, e.len, 11.2, H, -1, 0, P);
  e.box('metal', 0, 4.2, 5.5, 11.2, -1, 0, P), e.glass(4.2, e.len - 3.4, 5.5, 11.2, -0.7, { nu: 14, nv: 2, col: rgb(96, 124, 118), line: 0.04, use: 2 });
  for (let y = 5.7; y < 11.1; y += 0.42) e.box('metal', 4.2, e.len - 3.4, y, y + 0.05, -0.45, 0.12, L(rgb(178, 196, 188)), true);
  k.detail(() => {
    for (let u = 4.2; u < e.len - 3.3; u += 2.05) e.box('metal', u - 0.05, u + 0.05, 5.5, 11.2, -0.7, 0.05, rim);
    for (let u = 1.6; u < e.len - 4; u += 3.3) e.box('metal', u - 0.22, u + 0.22, 0, 4.6, -0.9, -0.3, dark, true);
    e.letters('hapjeong_square', 11, 12.1, 1.05, { col: rgb(214, 214, 210), d: 0.02, t: 0.12, day: 0.05, night: 1 });
  });
  // short side to the crossing: a terrace cut out of the corner over a stair
  n.rect('metal', 6.4, n.len, 0, H, 0, P), n.rect('metal', 0, 6.4, 11.2, H, 0, P), n.rect('metal', 0, 0.9, 0, 11.2, 0, P), n.box('conc', 0.9, 6.4, 4.7, 5.3, -4, 0, rim, true), n.box('conc', 0.9, 6.4, 8.4, 8.9, -4, 0, rim, true);
  n.rect('metal', 0.9, 6.4, 0, 11.2, -4, dark), n.glass(1.4, 6, 5.4, 8.3, -3.9, { nu: 3, nv: 1, col: rgb(74, 88, 90), use: 2 }), n.glass(1.4, 6, 0.1, 4.4, -3.9, { nu: 3, nv: 1, col: rgb(74, 88, 90), use: 2 });
  k.quad('metal', n.at(6.4, 0, 0), n.at(6.4, 0, -4), n.at(6.4, 11.2, -4), n.at(6.4, 11.2, 0), P), k.quad('metal', n.at(0.9, 0, -4), n.at(0.9, 0, 0), n.at(0.9, 11.2, 0), n.at(0.9, 11.2, -4), P), k.quad('metal', n.at(0.9, 11.2, 0), n.at(0.9, 11.2, -4), n.at(6.4, 11.2, -4), n.at(6.4, 11.2, 0), dark);
  for (const y of [5.3, 8.9]) k.detail(() => n.pane(0.9, 6.4, y, y + 1.1, -0.05, 0.1, 0.5));
  const w1 = new Face(k, [-1189.7, 666.6], [-1184.4, 698.65]), s1 = new Face(k, [-1184.4, 698.65], [-1157.4, 697.75]);
  w1.rect('metal', 0, w1.len, 0, H, 0, P), front(w1, 1, w1.len - 1, 0.1, 4.2, 0.03), front(w1, 1, w1.len - 1, 5.6, 8.6, 0.03);
  s1.rect('metal', 0, s1.len, 4.6, H, 0, P), front(s1, 0.5, s1.len - 0.5, 0.1, 4.6, -0.3);
  k.roof('metal', E, H, 0.9, 0.35, rim, L(rgb(178, 178, 172), 3, 3));
  k.detail(() => { for (let i = 0; i < 3; i++) { const p = e.xz(12 + i * 4.4, -9); k.box('metal', p[0], H - 0.9, p[1], 1.9, 2, 1.1, 1.33, L(rgb(182, 184, 182), 0.5, 0.5)); } });
  // the brown box at its far end, on a round column
  const bx: V2[] = [[-1157.4, 697.75], [-1154.6, 711.85], [-1168.4, 716.65], [-1178.05, 712.3], [-1182.45, 698.9]];
  k.block('metal', bx, 4.6, H + 0.8, L(WOOD, 0.4, 0), true, L(rgb(120, 112, 104)));
  for (const f of k.faces(inset(bx, 2.4))) front(f, 0, f.len, 0.1, 4.6, 0);
  for (const q of [[-1156.3, 709.8], [-1167.4, 714.6]]) k.tube('conc', q[0], q[1], 0.5, 0, 4.6, L(rgb(176, 176, 172)), 12);
  // low brown frames in a row to the south, open under
  const S: V2[] = [[-1168.4, 716.65], [-1177.05, 722.3], [-1184.15, 728.8], [-1192.15, 739.85], [-1196.9, 737.2], [-1187.9, 724.8], [-1185.05, 727.45], [-1176.15, 719.6]];
  k.block('metal', S, 4.4, 9.2, L(shade(WOOD, 1.1), 0.4, 0), true, LAWN), k.cap('metal', outward(S), 4.39, L(DARK), true);
  for (const f of k.faces(inset(S, 0.9))) front(f, 0, f.len, 0.1, 4.4, 0, 1.6, 2.2, true);
  // the garden deck under the flats, its wall round the court in three grey bands
  const W: V2[] = [[-1249.25, 636.75], [-1246, 637.7], [-1240.7, 633.45], [-1229.95, 646.8], [-1205.95, 641], [-1204.05, 648.15], [-1204.1, 649.4], [-1201.2, 657.8], [-1198.6, 660.8], [-1203, 666.05], [-1206.15, 671.75], [-1208.15, 680.25], [-1207.75, 686.75], [-1205.85, 693.95], [-1202.25, 700.45], [-1199.05, 703.75], [-1194.65, 699.65], [-1191.85, 703.55], [-1188.55, 710.75], [-1187.15, 718.25], [-1187.9, 724.8], [-1196.3, 733.45], [-1207.3, 736.1], [-1218.55, 746.85], [-1228.7, 735.05], [-1239.5, 716.95], [-1246.05, 702.45], [-1259.35, 650.25], [-1251.4, 648.4]];
  const in1 = inset(W, 0.9), stone = L(rgb(122, 120, 116), 1.2, 0.3);
  for (const f of k.faces(in1)) front(f, 0, f.len, 0.1, 3.5, 0, 1.6, 4, true), front(f, 0, f.len, 5.6, 8.2, 0, 2.4);
  k.cap('metal', outward(in1), 3.52, L(DARK), true);
  k.ring('conc', W, 3.5, 5.6, stone), k.cap('conc', W, 3.5, stone, true), k.cap('conc', W, 5.6, stone, false, [in1]), k.ring('conc', W, 8.2, 10.4, stone), k.cap('conc', W, 8.2, stone, true), k.cap('conc', W, 10.4, stone, false, [inset(W, 0.4)]);
  roofGarden(k, inset(W, 0.35), 9.6, [[-1212, 672], [-1213, 688], [-1194, 712], [-1196, 724], [-1250, 690], [-1238, 690], [-1226, 668], [-1212, 656]], 40);
  // the corner block
  const Q: V2[] = [[-1204.1, 638], [-1218, 641.4], [-1221.45, 627.15], [-1196.95, 621.15], [-1189.65, 647.6], [-1197.25, 651.7], [-1198.1, 647.85], [-1201.75, 647.7]];
  k.block('metal', Q, 4.4, 13.8, P, true, L(rgb(150, 150, 146)));
  for (const f of k.faces(inset(Q, 0.7))) front(f, 0, f.len, 0.1, 4.4, 0);
  // what stands and hangs about it: lamps under the edges, louvres and pipes on the short sides, machines in cages,
  // trees and benches along the avenue, bicycles, boards
  const avenue = Math.atan2(e.n[0], e.n[1]), flat = Math.atan2(-e.t[1], e.t[0]);
  spots(k, [...Array.from({ length: 9 }, (_, i) => e.at(2 + i * 3.8, 4.59, -0.45)), ...[1, 2, 3].map((i) => n.at(0.9 + i * 1.4, 4.69, -2)), ...Array.from({ length: 7 }, (_, i) => s1.at(2 + i * 3.8, 4.59, -0.15))]);
  louvre(k, n, 9, 14, 8.8, 10.4), louvre(k, n, 15, 20, 8.8, 10.4), louvre(k, n, 9, 12, 2.6, 3.8), louvre(k, w1, 20, 26, 9.6, 11), pipe(k, n, 22.8, 0, H), pipe(k, w1, 0.5, 0, H), pipe(k, w1, 27.4, 0, H);
  for (const u of [8, 16, 21.5]) can(k, n, u, 2.9, 0, { up: 1.6, down: 2.4 });
  camera(k, n, 6.7, 3.6), camera(k, e, 37.4, 3.9), vent(k, n, 13.2, 3.2), vent(k, n, 13.7, 3.2), sheetOf(k, n, 'hj_map', 7.6, 0.8, 1.5, 0, { night: 0.9 }), sheetOf(k, n, 'hj_p3', 17.8, 1, 1.15, 0, { night: 0.6 });
  for (let i = 0; i < 4; i++) caged(k, e, 8 + i * 1.7, H - 0.9, -12), caged(k, n, 6 + i * 1.7, H - 0.9, -22);
  guard(k, [e.at(0.5, H - 0.05, -0.5), e.at(e.len - 0.5, H - 0.05, -0.5), n.at(n.len - 0.5, H - 0.05, -0.5)], 1, ALU, 2);
  for (const u of [5, 12, 19, 26]) bed(k, e, u - 1.3, u + 1.3, 2, 3.1, 0.45, 300 + u, { l: L(rgb(132, 130, 124), 1.2, 0), m: 'stone', r: 0.42 }), tree(k, ...e.xz(u, 2.55), 6, 60 + u, 0.35);
  for (const u of [8.5, 22.5]) bench(k, ...e.xz(u, 2.5), avenue, 1.8, 0.04);
  k.block('stone', [e.xz(-0.3, 3.4), e.xz(e.len + 0.3, 3.4), e.xz(e.len + 0.3, -0.9), e.xz(-0.3, -0.9)], 0, 0.04, L(rgb(140, 137, 130), 0.9, 0.45));
  aboard(k, ...e.xz(15.4, 1.1), avenue + 0.3, 'hj_lunch', undefined, 0.95, 0.04), aboard(k, ...e.xz(30.2, 1), avenue - 0.3, 'hj_cafe', undefined, 0.95, 0.04), bin(k, ...e.xz(29, 2.6), 0.04), grate(k, ...e.xz(16, 1.9), flat, 3, 0.22, 0.04), manhole(k, ...e.xz(3.5, 1.3), 0.33, 0.04);
  hoops(k, ...n.xz(14, 1.3), avenue, 4, 0.7), bike(k, ...n.xz(13.3, 1.3), Math.atan2(n.n[0], n.n[1]) + 1.57, rgb(64, 88, 96)), bike(k, ...n.xz(14.7, 1.3), Math.atan2(n.n[0], n.n[1]) + 1.57, rgb(128, 120, 104));
  k.detail(() => { [[10, 1.4, 0.3], [17.2, 1.5, 3.2], [18, 1.6, 2.9], [24.5, 1.2, 1.5]].forEach(([u, d, a], i) => person(k, e.at(u, 0.04, d), avenue + a, i)); });
  for (const u of [0.6, 33]) bollard(k, ...e.xz(u, 3), 0.04);
  for (const f of k.faces(Q)) if (f.len > 12) f.glass(1.4, f.len - 1.4, 6, 11.4, 0.04, { nu: Math.round(f.len / 2), nv: 2, col: rgb(84, 100, 102), line: 0.05, use: 2 });
}

/** South half: shops in dark slatted bands bent round the corner, boxes of brown panels standing out of the top one. */
export function squareSouth(k: Kit) {
  const P: V2[] = [[-1224.95, 783.85], [-1208.15, 779.8], [-1204.3, 777.5], [-1194.7, 771.1], [-1189.1, 777.35], [-1186.7, 778.8], [-1181.95, 780.5], [-1173.45, 779.7], [-1166.1, 776.7], [-1156.65, 769.45], [-1149.1, 775.85], [-1154.3, 781.1], [-1147.9, 785.95], [-1144.45, 782.8], [-1137.4, 779.8], [-1131.2, 779.7], [-1130.2, 785.2], [-1131.7, 792.25], [-1137.4, 799.65], [-1133.65, 810.15], [-1128.8, 813.05], [-1133.15, 820.65], [-1144.95, 833.5], [-1156.4, 841.2], [-1166.6, 845.95], [-1176.65, 848.9], [-1188.6, 850.45], [-1200.4, 850], [-1209.35, 848.3], [-1211.2, 841.6]];
  const g = inset(P, 1), band = L(rgb(62, 56, 53), 2.4, 0.25), wood = L(WOOD, 0.4, 0);
  for (const f of k.faces(g)) front(f, 0, f.len, 0.1, 4.4, 0), front(f, 0, f.len, 6.6, 9, 0, 2.2), front(f, 0, f.len, 9.8, 12.6, 0, 2.6);
  k.ring('metal', P, 4.4, 6.6, band), k.cap('metal', P, 4.4, L(DARK), true), k.cap('metal', P, 6.6, band, false, [g]);
  k.ring('metal', P, 9, 9.8, band), k.cap('metal', P, 9, L(DARK), true), k.cap('metal', P, 9.8, band, false, [g]);
  k.ring('metal', P, 12.6, 13.8, band), k.cap('metal', P, 12.6, L(DARK), true), k.cap('metal', P, 13.8, band, false, [inset(P, 0.4)]);
  k.faces(P).forEach((f) => {
    if (f.len < 8) return;
    const n = Math.max(1, Math.round(f.len / 9)), w = f.len / n;
    for (let i = 0; i < n; i++) f.box('metal', i * w + 1.2, i * w + mix(3.5, w - 1.6, 0.6), 9.6, 14.3, -0.9, 0.3, wood, true);
  });
  roofGarden(k, inset(P, 0.35), 13.2, [[-1180, 784], [-1168, 785], [-1140, 786], [-1150, 830], [-1170, 838], [-1195, 842], [-1215, 795], [-1210, 830]], 80);
  // lamps in the soffits, pipes behind the bands, machines in a cage, and the pavement along the longer walls
  // (only where no footpath of the map runs along the wall)
  const clear: V2[] = [[-1216.5, 781.8], [-1161.4, 773.1], [-1152.9, 772.7], [-1150.7, 837.4], [-1161.5, 843.6], [-1194.5, 850.2]];
  const long = clear.map((q) => k.faces(P).find((f) => Math.hypot((f.a[0] + f.b[0]) / 2 - q[0], (f.a[1] + f.b[1]) / 2 - q[1]) < 1)!);
  for (const f of k.faces(P)) if (f.len > 2.5) spots(k, Array.from({ length: Math.round(f.len / 2.6) }, (_, i) => f.at(((i + 0.5) * f.len) / Math.round(f.len / 2.6), 4.39, -0.5)));
  long.forEach((f, i) => {
    const yaw = Math.atan2(f.n[0], f.n[1]), m = f.len / 2;
    if (i % 2) bench(k, ...f.xz(m, 1.9), yaw, 1.8), bin(k, ...f.xz(m + 1.6, 1.9)), aboard(k, ...f.xz(m - 2.4, 1), yaw + 0.3, i % 4 > 1 ? 'hj_lunch' : 'hj_cafe');
    else bed(k, f, m - 1.5, m + 1.5, 1.5, 2.4, 0.45, 400 + i, { l: L(rgb(132, 130, 124), 1.2, 0), m: 'stone', r: 0.42 }), tree(k, ...f.xz(m, 1.95), 5.4, 90 + i, 0.35);
    camera(k, f, 0.5, 4.9), grate(k, ...f.xz(m, 0.5), Math.atan2(-f.t[1], f.t[0]), 2, 0.22, 0.01), f.wash(0.2, f.len - 0.2, 4.45, 6.5, 0.02, rgb(70, 52, 32));
    k.detail(() => (person(k, f.at(m + 2.6, 0, 1.5), yaw + 1.4 + i, i), i % 4 === 1 ? person(k, f.at(m + 3.3, 0, 1.6), yaw - 1.9, i + 3) : 0));
  });
  { const f = long[0]; for (let i = 0; i < 6; i++) caged(k, f, 1 + i * 1.6, 13.2, -8); hoops(k, ...f.xz(3, 1.5), Math.atan2(f.n[0], f.n[1]), 3), bike(k, ...f.xz(2.7, 1.5), Math.atan2(f.n[0], f.n[1]) + 1.57, rgb(112, 62, 54)), manhole(k, ...f.xz(6, 1.3), 0.33, 0.01), pipe(k, f, 0.4, 0, 13.6, -0.9), vent(k, f, 1.2, 5.6); }
  const q = k.faces(P).filter((f) => f.len > 14)[0];
  if (q) k.detail(() => q.letters('hapjeong_square', q.len / 2, 5, 0.9, { col: rgb(210, 208, 202), d: 0.02, t: 0.1, day: 0.05, night: 1 }));
}
