// The mall over 합정역: three glass towers, the office tower on its raised concrete tray, and the curved stone terraces,
// round court and slatted hall between them (docs/districts/hapjeong.md).
import { Face, inset, outward, rgb, rng, shade, type Kit, type Look, type V2, type V3 } from '../../kit';
import { DARK, L, mix } from './parts';

export const TEAL = rgb(88, 130, 133), LINE = L(rgb(164, 176, 174)), TAN = rgb(180, 171, 157), STONE = L(TAN, 1.2, 0.6, 2), LAWN = L(rgb(66, 74, 42)), CAP = L(shade(TAN, 1.03), 1.2, 0.6);

/** The south-east tower's outline (the other two are the same shape further west and north). */
const T: V2[] = [[-1010.3, 695.65], [-1006.05, 700.3], [-1006.6, 702.35], [-1000.25, 704.3], [-1001.45, 708.4], [-999.1, 709.1], [-998.2, 704.85], [-991.9, 706.7], [-991.45, 704.5], [-985.5, 703.05], [-984.7, 706.85], [-981.9, 706.15], [-979.95, 714.4], [-983.55, 715.35], [-981.9, 722.25], [-1004.65, 743.5], [-1016.05, 739.75], [-1018.35, 736.15], [-1022.5, 722.8], [-1023.7, 709.95], [-1018.5, 705.1], [-1021.2, 702.2], [-1015.05, 696.35], [-1013.15, 698.35]];

/** A pane wall that is seen from both sides, its top slanting from y1 at a to y2 at b, slats across it. */
function sail(k: Kit, a: V2, b: V2, y0: number, y1: number, y2: number, slats: boolean) {
  for (const [p, q, s, t] of [[a, b, y1, y2], [b, a, y2, y1]] as [V2, V2, number, number][]) {
    const f = new Face(k, p, q), n = Math.round(f.len / 1.35);
    if (!slats) k.tri('glass', f.at(0, y0), f.at(f.len, y0), f.at(f.len, t), { col: TEAL, aux: [0.02, 0.02, -1] }, [[0, 0], [n, 0], [n, (t - y0) / 1.65]]), k.tri('glass', f.at(0, y0), f.at(f.len, t), f.at(0, s), { col: TEAL, aux: [0.02, 0.02, -1] }, [[0, 0], [n, (t - y0) / 1.65], [0, (s - y0) / 1.65]]);
  }
  const f = new Face(k, a, b), top = (u: number) => mix(y1, y2, u / f.len), hi = Math.max(y1, y2);
  k.bar('metal', f.at(0, y1), f.at(f.len, y2), 0.35, 0.35, LINE);
  k.bar('metal', f.at(0, y0), f.at(0, y1), 0.3, 0.3, LINE), k.bar('metal', f.at(f.len, y0), f.at(f.len, y2), 0.3, 0.3, LINE);
  if (slats)
    for (let y = y0 + 0.5; y < hi; y += 0.75) {
      // (each slat runs as far as the slope lets it)
      const c = y1 === y2 ? 0 : ((y - y1) / (y2 - y1)) * f.len, u0 = y > y1 ? Math.max(0, c) : 0, u1 = y > y2 ? Math.min(f.len, c) : f.len;
      if (u1 - u0 > 0.4) f.box('metal', u0, u1, y, y + 0.16, -0.25, 0.1, L(rgb(150, 164, 162)), true);
    }
  k.detail(() => {
    for (let u = 2.7; u < f.len - 1; u += 2.7) k.bar('metal', f.at(u, y0, -0.2), f.at(u, top(u), -0.2), 0.14, 0.14, LINE);
  });
}

function tower(k: Kit, dx: number, dz: number, floors: number, seed: number) {
  const pts = T.map(([x, z]) => [x + dx, z + dz] as V2), at = (i: number): V2 => pts[i], y0 = 13, st = 3.12, H = y0 + floors * st, R = rng(seed);
  k.ring('stone', pts, 0, y0 - 3, STONE);
  for (const f of k.faces(pts)) {
    f.rect('glass', 0, f.len, y0 - 3, y0, -0.6, { col: rgb(40, 52, 54), aux: [0.02, 0.02, 0] });
    const n = Math.max(1, Math.round(f.len / 1.35));
    // tall panes with a low one under them, floor over floor
    f.glass(0, f.len, y0, H, 0, { nu: n, nv: floors, col: TEAL, line: 0.028, dark: false, use: 1 });
    if (f.len < 1.6) continue;
    k.detail(() => {
      for (let i = 0; i < floors; i++) f.rect('metal', 0, f.len, y0 + i * st + 0.94, y0 + i * st + 0.99, 0.02, LINE);
    });
    for (let i = 0; i < floors; i += 1) if (f.len > 5) f.box('metal', 0, f.len, y0 + i * st - 0.04, y0 + i * st + 0.05, 0, 0.09, LINE);
    f.box('metal', 0, 0.28, y0 - 3, H + 0.6, -0.1, 0.12, LINE), f.box('metal', f.len - 0.28, f.len, y0 - 3, H + 0.6, -0.1, 0.12, LINE);
    if (f.len < 5) continue;
    // pale blind strips the whole height, small vents that open beside them
    const w = f.len / n, cols = f.len > 20 ? [0.1, 0.5, 0.86] : f.len > 10 ? [0.28, 0.78] : [0.62];
    for (const c of cols) {
      const u = Math.round(c * n) * w;
      f.box('metal', u, u + 0.85, y0, H, 0, 0.12, L(rgb(168, 176, 173), 0.85, st));
      k.detail(() => {
        for (let i = 0; i < floors; i++)
          for (const s of [-1, 1.7, f.len > 10 ? 3.7 : -9]) {
            const v = u + s * w + 0.12;
            if (s < -5 || v < 0.4 || v > f.len - 1 || R() < 0.12) continue;
            f.rect('metal', v, v + w * 0.52, y0 + i * st + 1.08, y0 + i * st + 2.25, 0.03, LINE);
            f.rect('glass', v + 0.07, v + w * 0.52 - 0.07, y0 + i * st + 1.15, y0 + i * st + 2.18, 0.04, { col: rgb(30, 40, 44), aux: [-0.001, 0.001, 0] });
          }
      });
    }
  }
  k.roof('metal', pts, H + 0.6, 1, 0.3, LINE);
  const mid = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length] as V2, [0, 0] as V2);
  k.box('conc', mid[0], H, mid[1], 7, 5.5, 5, 0.8, L(rgb(190, 192, 188), 2.4, 1.8));
  k.box('metal', mid[0] + 1, H + 5.5, mid[1], 8.5, 0.6, 6.5, 0.8, L(rgb(178, 182, 180)));
  // the crowns: glass drawn up past the roof to a point at the east end of the long side, slats on the west side, a slim
  // lattice at the north corner
  sail(k, at(15), at(14), H, H + 1.2, H + 9.5, false);
  sail(k, at(19), at(18), H, H + 8.5, H + 3.5, true);
  sail(k, at(18), at(17), H, H + 3.5, H + 0.8, true);
  sail(k, at(9), at(8), H, H + 6, H + 6, false), sail(k, at(10), at(9), H, H + 6, H + 6, false);
  sail(k, at(12), at(11), H, H + 4, H + 5.5, false);
  sail(k, at(0), at(23), H, H + 5, H + 5, false), sail(k, at(22), at(21), H, H + 6.5, H + 4, true);
}
export const mallEast = (k: Kit) => {
  tower(k, 0, 0, 39, 3);
  frontTerrace(k);
};
export const mallWest = (k: Kit) => {
  tower(k, -74.6, -21.7, 39, 5);
  westBase(k);
};
export const mallNorth = (k: Kit) => tower(k, -17.35, -79.3, 29, 7);

/** Points on a smooth closed line through p. */
export function smooth(p: V2[], n = 4): V2[] {
  const o: V2[] = [];
  for (let i = 0; i < p.length; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((j) => p[(i + j + p.length) % p.length]);
    for (let s = 0; s < n; s++) {
      const t = s / n, q = (e: 0 | 1) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t);
      o.push([q(0), q(1)]);
    }
  }
  return o;
}
/** Glass round a ring, one pane a stretch. */
export function ribbon(k: Kit, pts: V2[], y0: number, y1: number, col = rgb(52, 62, 62), use = 2, w = 1.5) {
  for (const f of k.faces(pts)) f.glass(0, f.len, y0, y1, 0, { nu: Math.max(1, Math.round(f.len / w)), nv: 1, col, line: 0.04, use });
}
/** Planting on a roof. */
export function garden(k: Kit, pts: V2[], y: number, n: number, r: number, seed: number) {
  const R = rng(seed), x = pts.map((p) => p[0]), z = pts.map((p) => p[1]), lo = [Math.min(...x), Math.min(...z)], hi = [Math.max(...x), Math.max(...z)];
  k.cap('conc', pts, y, LAWN);
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      const p: V2 = [mix(lo[0], hi[0], R()), mix(lo[1], hi[1], R())];
      let c = false;
      pts.forEach((a, j) => { const b = pts[(j + 1) % pts.length]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < a[0] + ((p[1] - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) c = !c; });
      if (c) k.shrub(p[0], y, p[1], r * (0.6 + R() * 0.7), seed + i);
    }
  });
}

/** The curved stone podium before the south-east tower: shops under a blind wall with the mall's name, a lawn on it. */
const FRONT: V2[] = [[-981, 721.5], [-973, 720], [-967.6, 725], [-968.8, 734.5], [-977.5, 743.5], [-990, 752.6], [-1000, 757.5], [-1006.4, 753.5], [-1005.2, 746.5], [-1000.5, 740]];
function frontTerrace(k: Kit) {
  const p = smooth(FRONT), g = inset(p, 1.6);
  ribbon(k, g, 0, 4.3), k.cap('metal', p, 4.3, L(rgb(120, 112, 100)), true);
  k.ring('stone', p, 4.3, 12, STONE), k.cap('stone', p, 12, CAP, false, [inset(p, 0.55)]);
  k.ring('metal', p, 4.2, 4.34, L(DARK));
  garden(k, inset(p, 0.5), 11.5, 34, 1.1, 4);
  // name on the wall
  const f = new Face(k, p[20], p[16]), out = (p[18][0] - f.a[0]) * f.n[0] + (p[18][1] - f.a[1]) * f.n[1];
  k.detail(() => f.letters('hapjeong_mall', f.len / 2, 7.6, 1.15, { col: rgb(64, 58, 52), side: rgb(52, 48, 44), d: out, t: 0.12, day: 0, night: 0.7 }));
  // glass lift beside it
  k.box('glass', -1007.8, 0, 748.5, 1.5, 13.4, 1.5, 0.75, { col: rgb(88, 132, 128), aux: [0.03, 0.03, 3] });
}
/** The stone base behind the west tower (the map has it 164 m high). */
function westBase(k: Kit) {
  const p: V2[] = [[-1049.05, 671.7], [-1051.15, 677.2], [-1066.35, 680.65], [-1080.5, 678.35], [-1094.65, 684.7], [-1101.8, 670.3], [-1104.7, 662.85], [-1107.5, 647.6], [-1077.5, 641.45], [-1070.4, 640.6], [-1065.2, 640.4], [-1060.05, 640.8], [-1057.95, 641.7], [-1055.95, 644.0], [-1054.0, 648.05], [-1050.6, 657.95], [-1047.95, 669.35]];
  k.ring('stone', p, 0, 9.6, STONE), k.cap('stone', p, 9.6, CAP, false, [inset(p, 0.5)]);
  garden(k, inset(p, 0.45), 9.2, 40, 1.3, 9);
  // a blue gate at the corner of the avenue, louvred glass between its posts
  const blue = L(rgb(44, 54, 116)), gate: V2 = [-1104.6, 651.4];
  k.box('metal', gate[0], 0, gate[1], 2.3, 0.7, 2.3, 0.2, blue, true);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box('metal', gate[0] + i * 2.1 + j * 0.4, 0, gate[1] + j * 2.1 - i * 0.4, 0.28, 14, 0.28, 0.2, blue);
  k.box('glass', gate[0], 0.7, gate[1], 1.9, 12.6, 1.9, 0.2, { col: rgb(110, 136, 136), aux: [0.02, 0.02, 3] });
  k.box('metal', gate[0], 13.2, gate[1], 2.6, 0.8, 2.6, 0.2, blue, true), k.box('glass', gate[0], 14, gate[1], 2.4, 4, 2.4, 0.2, { col: rgb(150, 176, 172), aux: [0.02, 0.02, 3] });
  for (let i = 0; i < 6; i++) k.box('metal', gate[0], 14.2 + i * 0.75, gate[1], 2.55, 0.12, 2.55, 0.2, L(rgb(190, 200, 196)), true);
  for (const f of k.faces(p)) if (f.len > 9) {
    // louvred vents under the edge, a dark run of shops at the street
    for (let u = 1.5; u + 6 < f.len; u += 8) f.box('metal', u, u + 6, 5.9, 8, -0.05, 0.04, L(rgb(118, 104, 92), 6, 0.2));
    f.glass(1.2, f.len - 1.2, 0.1, 3.4, 0.03, { nu: Math.round((f.len - 2.4) / 1.8), nv: 1, col: rgb(52, 60, 60), line: 0.05, use: 2 });
  }
}

/** Offices, 164 m: slabs of blue and pale glass pushed past one another, a two-storey gap with columns part way up, all on
 * a flaring concrete tray that stands on columns over the mall's way in. */
export function officeTower(k: Kit) {
  const O: V2 = [-1014.6, 789.05], s: V2 = [-0.7354, 0.6774], t: V2 = [-0.6774, -0.7354], P = (a: number, b: number): V2 => [O[0] + s[0] * a + t[0] * b, O[1] + s[1] * a + t[1] * b];
  const box = (a0: number, a1: number, b0: number, b1: number): V2[] => [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)];
  const conc = L(rgb(158, 158, 154), 1.8, 0.9), LAW = 21.5;
  // ground: columns, a glazed lobby and two floors well back
  const lob = box(8, 38, 9, 42);
  ribbon(k, lob, 0, 11, rgb(78, 100, 102), 2, 2.4);
  k.ring('conc', lob, 5, 5.7, conc);
  for (let i = 0; i < 5; i++) for (const b of [3.5, 47]) { const p = P(5 + i * 9.2, b * (1 - i * 0.03)); k.tube('conc', p[0], p[1], 0.75, 0, 13, L(rgb(176, 176, 172)), 14); }
  for (const b of [14, 25, 36]) for (const a of [4, 44]) { const p = P(a, b); k.tube('conc', p[0], p[1], 0.7, 0, 13, L(rgb(176, 176, 172)), 14); }
  // the tray: in at the foot, out at the rim
  const rim = outward([[-1014.6, 789.05], [-1049.35, 821.05], [-1063.55, 806.4], [-1070.5, 786.95], [-1076.35, 786.3], [-1081.8, 764.65], [-1045.25, 748.15]]), foot = inset(rim, 4.2);
  rim.forEach((p, i) => {
    const j = (i + 1) % rim.length, q = rim[j], a = foot[i], b = foot[j], y0 = 12, y1 = LAW;
    k.quad('conc', [a[0], y0, a[1]], [b[0], y0, b[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], conc);
    // a dark slot of louvres where the slope starts
    const f = new Face(k, p, q);
    f.rect('metal', 0, f.len, y1, y1 + 0.9, 0, L(rgb(170, 170, 166)));
  });
  k.cap('conc', foot, 12, L(rgb(140, 140, 136), 1.8, 1.8), true);
  garden(k, inset(rim, 0.3), LAW + 0.4, 70, 1.5, 21);
  // tower
  const blue = rgb(74, 122, 144), pale = rgb(150, 178, 194), deep = rgb(50, 82, 100), dark = L(rgb(64, 72, 80));
  const slab = (a0: number, a1: number, b0: number, b1: number, y0: number, y1: number, col: typeof blue, lw = 0.045, roof = true, w = 1.5) => {
    const p = box(a0, a1, b0, b1), n = Math.round((y1 - y0) / 4.05);
    for (const f of k.faces(p)) {
      f.glass(0, f.len, y0, y1, 0, { nu: Math.round(f.len / w), nv: n, col, line: lw, dark: col === blue || col === deep, use: 0 });
      for (let i = 0; i <= n; i++) f.box('metal', 0, f.len, y0 + ((y1 - y0) * i) / n - 0.1, y0 + ((y1 - y0) * i) / n + 0.14, 0, 0.07, L(col === pale ? rgb(196, 206, 212) : rgb(108, 134, 146)));
      for (const u of [0, f.len - 0.2]) f.box('metal', u, u + 0.2, y0, y1 + 1, -0.1, 0.1, L(rgb(172, 182, 186)));
    }
    k.cap('metal', p, y0, dark, true);
    if (roof) k.roof('metal', p, y1 + 1, 1, 0.3, L(rgb(172, 182, 186)));
  };
  for (const a of [7, 15, 23, 31]) for (const b of [7, 38]) { const p = P(a, b); k.tube('conc', p[0], p[1], 0.65, LAW, 29, L(rgb(176, 178, 176)), 12); }
  ribbon(k, box(9, 29, 10, 36), LAW, 29, rgb(48, 60, 66), 0, 2);
  slab(11, 32, 8, 40, 29, 153, blue); // the core slab, the tallest
  slab(5, 11.5, 12, 38, 29, 150, deep); // the thin dark one on the north-east
  slab(4.5, 23, 4.5, 9, 97, 146, pale, 0.03), slab(4.5, 23, 4.5, 9, 29, 88, pale, 0.03);
  slab(1.8, 12, 9.5, 28, 61, 121, blue);
  // the gap: a dark floor, four columns, a terrace
  for (const f of k.faces(box(5, 22.5, 7.6, 8.4))) f.rect('metal', 0, f.len, 89, 97, 0, L(rgb(44, 50, 58), 1.5, 2));
  for (const a of [5.4, 11, 16.6, 22.2]) { const p = P(a, 5); k.tube('metal', p[0], p[1], 0.4, 88, 97, L(rgb(190, 196, 198)), 10); }
  // the crown: open glass on two sides, a plant room behind
  const C = box(11, 32, 8, 40), co = outward(C);
  for (let i = 0; i < 4; i++) sail(k, co[i], co[(i + 1) % 4], 153, 164, 164, false);
  k.box('conc', ...((p) => [p[0], 153, p[1]] as V3)(P(20, 28)), 6, 8, 8, 0.74, L(rgb(196, 200, 200), 2, 1.4));
  for (const f of k.faces(C)) if (f.len < 22) k.detail(() => f.letters('hapjeong_iron', f.len / 2, 157.2, 3.4, { col: rgb(214, 218, 218), side: rgb(150, 158, 162), d: 0.2, t: 0.25, day: 0.05, night: 1.1 }));
}
