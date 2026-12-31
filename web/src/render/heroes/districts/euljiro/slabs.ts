// Two office slabs known from their architects' own photographs: the telecom company's tower of tilted panes at 을지로입구 and the
// white-framed headquarters by 청계천 (docs/districts/euljiro.md).
import { Face, rgb, rng, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { along, column, G, hall, L, put } from './parts';

/**
 * 을지로 65: a slab of blue glass whose south wall leans in over the avenue and out again near the top, its north edge cut back under
 * the crown; every storey is a row of single panes, many of them turned a little out of the wall. The lowest storeys are a hall
 * behind a grey ribbon that runs level round the corner, loops and comes down to the ground.
 */
export function tiltTower(k: Kit) {
  const W = 5228.9, E = 5294.1, S = -1004.6, N = -1025, FH = 4.16, LOW = 6.4, CROWN = LOW + 32 * FH, TOP = 148.7;
  const zs = (y: number) => S + (y < 98 ? 0.35 - (1.75 * y) / 98 : -1.4 + (1.75 * (y - 98)) / (TOP - 98)), zn = (y: number) => N + Math.max(0, y - 128) * 0.29;
  /** A point of wall i (south, east, north, west), t of its way along, d out of it. */
  const P = (i: number, t: number, y: number, d: number): V3 => {
    const a = zs(y), b = zn(y);
    return i === 0 ? [W + (E - W) * t, y, a + d] : i === 1 ? [E + d, y, a + (b - a) * t] : i === 2 ? [E + (W - E) * t, y, b - d] : [W - d, y, b + (a - b) * t];
  };
  const blues: RGB[] = [rgb(27, 52, 78), rgb(33, 60, 86), rgb(22, 44, 68), rgb(43, 70, 94)], green = rgb(58, 104, 108), slit = L(rgb(16, 24, 34)), R = rng(65);
  const HALL = 0.225, edge = (i: number, t: number) => (i === 0 ? (t < HALL ? 15 - (4 * t) / HALL : 11) : i === 3 ? 15 : LOW);
  for (let i = 0; i < 4; i++) {
    const n = i % 2 ? 14 : 44, len = i % 2 ? 20.4 : 65.2, o = 40 + i * 60;
    // what shows in the gaps between panes
    for (const [a, b] of [[LOW, 98], [98, 128], [128, CROWN]]) k.quad('metal', P(i, 0, Math.max(a, i === 1 || i === 2 ? a : 15), -0.12), P(i, 1, Math.max(a, i === 1 || i === 2 ? a : 15), -0.12), P(i, 1, b, -0.12), P(i, 0, b, -0.12), slit);
    for (let j = 0; j < 32; j++)
      for (let c = 0; c < n; c++) {
        const t0 = c / n, t1 = (c + 1) / n, lo = edge(i, (t0 + t1) / 2), y1 = LOW + (j + 1) * FH, y0 = Math.max(LOW + j * FH, lo), q = R(), v = R();
        if (y1 - y0 < 0.8) continue;
        // turned about an upright edge, about its foot, or flat
        const turn = q < 0.16 ? 0.24 : 0, side = v < 0.7, d = turn ? (side ? [0, turn, turn, 0] : [turn, turn, 0, 0]) : q > 0.8 ? [0.05, 0.05, 0.05, 0.05] : [0, 0, 0, 0];
        const stair = i === 1 && ((c > 2 && c < 5) || (c === 11 && j < 17)), e = 0.022, m = 0.05;
        const p = [P(i, t0 + e / len, y0 + m, d[0]), P(i, t1 - e / len, y0 + m, d[1]), P(i, t1 - e / len, y1, d[2]), P(i, t0 + e / len, y1, d[3])];
        k.quad('glass', p[0], p[1], p[2], p[3], { col: stair ? green : blues[Math.floor(v * 97) % 4], aux: [-0.012, 0.03, stair ? 3 : v > 0.3 ? -1 : 0] }, [[o + c, j], [o + c + 1, j], [o + c + 1, j + 1], [o + c, j + 1]]);
        if (turn) k.detail(() => {
          const w0 = side ? P(i, t1 - e / len, y0 + m, 0) : P(i, t0, y0, 0), w1 = side ? P(i, t1 - e / len, y1, 0) : P(i, t1, y0, 0);
          if (side) k.quad('metal', p[1], w0, w1, p[2], slit);
          else k.quad('metal', w0, w1, p[1], p[0], slit);
        });
      }
    // the crown: dark, slotted
    k.quad('glass', P(i, 0, CROWN, 0), P(i, 1, CROWN, 0), P(i, 1, TOP, 0), P(i, 0, TOP, 0), { col: rgb(17, 25, 36), aux: [-0.06, 0.03, -1] }, [[o, 0], [o + n, 0], [o + n, 3], [o, 3]]);
    for (let c = 0; c <= n; c++) k.bar('metal', P(i, c / n, CROWN - 0.1, 0.05), P(i, c / n, TOP, 0.05), 0.1, 0.22, L(rgb(30, 40, 52)), [i === 1 ? 1 : i === 3 ? -1 : 0, 0, i === 0 ? 1 : i === 2 ? -1 : 0]);
    for (const y of [CROWN, TOP - 0.1]) k.bar('metal', P(i, 0, y, 0.06), P(i, 1, y, 0.06), 0.3, 0.2, L(rgb(36, 48, 60)), [i === 1 ? 1 : i === 3 ? -1 : 0, 0, i === 0 ? 1 : i === 2 ? -1 : 0]);
  }
  const rim = (y: number): V2[] => [P(0, 0, y, 0), P(1, 0, y, 0), P(2, 0, y, 0), P(3, 0, y, 0)].map((p) => [p[0], p[2]]);
  k.cap('conc', rim(TOP - 3), TOP - 3, L(rgb(96, 100, 104)));
  k.box('metal', 5262, TOP - 3, zn(TOP) + 6, 20, 2.4, 4, 0, L(rgb(120, 126, 132), 1.2, 0));
  const ef = new Face(k, [E, zs(144)], [E, zn(144)]), sf = new Face(k, [W, zs(143)], [E, zs(143)]);
  put(ef, 'sq', 2.7, 141.6, 4.2, { d: 0.35, t: 0.3 }), put(sf, 'sq', 5, 141.6, 4.2, { d: 0.35, t: 0.3 });
  // the hall at the corner: glass to 15 m on the west and on the first bays of the south, the ribbon, the band of light
  const s = new Face(k, [W, zs(8)], [E, zs(8)]), w = new Face(k, [W, N], [W, zs(8)]), n = new Face(k, [E, N], [W, N]), e = new Face(k, [E, zs(4)], [E, N]), u0 = 65.2 * HALL, tint = rgb(54, 78, 88);
  const grid = { col: tint, line: 0.035, use: 3 };
  w.glass(0, w.len, 5.6, 15, -0.3, { nu: 14, nv: 4, ...grid }), s.glass(0, u0, 5.6, 14.2, -0.3, { nu: 10, nv: 4, ...grid });
  const back = -4.2;
  s.glass(u0, 65.2, 5.6, 11.2, back, { nu: 34, nv: 3, ...grid });
  const cheek = new Face(k, s.xz(u0, -0.3), s.xz(u0, back));
  cheek.glass(0, cheek.len, 0.1, 14, 0, { nu: 3, nv: 6, ...grid });
  s.glass(65.2 - 0.02, 65.2, 5.6, 11, -0.3, { nu: 1, nv: 1, ...grid });
  hall(k, w, 0, w.len, 0.06, 5, -0.4, ['lobby', 'office'], 201, rgb(150, 122, 84), { fill: 12, bay: 1.5, bar: 3 });
  hall(k, s, 0, u0, 0.06, 5, -0.4, ['lobby'], 205, rgb(150, 122, 84), { fill: u0, bay: 1.5, bar: 3, door: 5.4 });
  hall(k, s, u0, 65.2, 0.06, 5.6, back, ['lobby', 'office', 'lobby'], 209, rgb(140, 118, 86), { fill: 21, bay: 1.5, bar: 3, door: 22 });
  k.cap('metal', [s.xz(u0, 0), s.xz(65.2, 0), s.xz(65.2, back - 0.3), s.xz(u0, back - 0.3)], 11.02, L(rgb(92, 104, 114), 1.5, 1.5), true);
  k.cap('stone', [s.xz(0, 0), s.xz(65.2, 0), s.xz(65.2, back - 0.3), s.xz(0, back - 0.3)], 0.05, L(rgb(118, 120, 122), 1.2, 0.6));
  e.glass(0, e.len, 0, LOW, 0, { nu: 14, nv: 2, col: rgb(22, 34, 44), line: 0.03 }), n.glass(0, n.len, 0, LOW, 0, { nu: 44, nv: 2, col: rgb(22, 34, 44), line: 0.03 });
  for (const f of [e, n]) f.box('stone', 0, f.len, 0, 0.5, -0.1, 0.12, L(rgb(110, 112, 114)));
  const post = L(rgb(100, 106, 112), 0, 2.4);
  for (const u of [1.1, u0 - 0.6]) s.box('metal', u - 0.55, u + 0.55, 0, 5, -1.5, -0.35, post);
  for (let u = u0 + 5.4; u < 64; u += 8.8) column(k, s.xz(u, -1.4), 0.62, 0, 11.1, post);
  // the band of screens
  for (const [f, a, b] of [[w, 1, w.len + 0.35], [s, -0.35, u0]] as [Face, number, number][]) {
    f.box('metal', a, b, 4.9, 5.75, -0.4, 0.3, L(rgb(120, 122, 124)));
    const c: RGB[] = [rgb(158, 60, 52), rgb(196, 176, 172), rgb(204, 196, 190), rgb(182, 124, 62), rgb(70, 142, 120)], m = 5;
    for (let i = 0; i < m; i++) f.rect('face', a + ((b - a) * i) / m, a + ((b - a) * (i + 1)) / m, 5, 5.65, 0.32, G(c[f === w ? i ? 1 : 0 : i], 0.08, 0.85));
  }
  // the ribbon of folded sheet metal
  const steel = L(rgb(74, 77, 81), 0.12, 0);
  w.box('metal', 0, w.len + 0.2, 11, 11.75, -0.3, 0.16, steel);
  const way: V2[] = [[-0.1, 11.4], [15.6, 11.4], [18.6, 11.1], [20.3, 10.1], [20.8, 8.6], [20, 7.1], [17.6, 5.6], [8.8, 0]];
  for (let i = 0; i + 1 < way.length; i++) k.bar('metal', s.at(...way[i], -0.02), s.at(...way[i + 1], -0.02), 0.78, 0.5, steel, [0, 0, 1]);
  k.detail(() => {
    // spider fittings of the hall's glass
    for (let i = 1; i < 10; i++) for (let j = 1; j < 4; j++) s.box('metal', i * (u0 / 10) - 0.05, i * (u0 / 10) + 0.05, 5.6 + j * 2.15 - 0.05, 5.6 + j * 2.15 + 0.05, -0.3, -0.2, L(rgb(140, 146, 150)));
  });
  put(w, 'sqt', 5.6, 1.1, 0.5, { d: 0.1, t: 0.06 });
}

/**
 * 청계천로 86: a headquarters under a net of white frames. Upright posts at every pane, a beam at every floor; within each frame the
 * glass is split high or low by turns, and on the sunny walls many frames fold out into a hood with a solar panel on its back. The
 * lowest five storeys step out; the way in is a glazed hall and a box of timber slats under a slanting grey band.
 */
export function netHouse(k: Kit) {
  const c: V2[] = [[5350.8, -1116], [5405.8, -1116.2], [5422.6, -1133.2], [5423.6, -1150.1], [5368.6, -1149.2], [5353, -1133.4]], F = along(k, [...c, c[0]]);
  const FH = 3.95, Y0 = -0.85, ROWS = 29, TOP = Y0 + ROWS * FH, SLAT = 11, R = rng(86);
  const white = L(rgb(104, 104, 101)), shade = L(rgb(90, 91, 91)), panel = L(rgb(24, 25, 34), 0.16, 0.5), glass = rgb(30, 47, 66);
  const out = (y: number) => (y < 19 ? 0 : y < 22.9 ? -0.45 : -0.9);
  for (const [fi, f] of F.entries()) {
    const n = Math.round(f.len / 1.83), w = f.len / n, sun = fi === 0 ? 1 : fi === 1 || fi === 5 ? 0.6 : 0.22;
    // the south front above the way in: where its net begins at u
    const foot = (u: number) => (fi ? 0 : u < 40 ? SLAT : Math.max(0, SLAT - (u - 40)));
    for (const [y0, y1] of [[0, 19], [19, 22.9], [22.9, TOP]]) {
      const d = out(y0 + 0.1), lo = fi === 0 && y0 === 0 ? SLAT : y0, rows = Math.round((y1 - lo) / FH) || 1;
      f.glass(-d * 0.4, f.len + d * 0.4, lo, y1, d - 0.42, { nu: n, nv: rows, col: glass, line: 0.02 });
      if (fi === 0 && y0 === 0) f.glass(40, f.len, 0, SLAT, d - 0.42, { nu: 8, nv: 3, col: glass, line: 0.02 });
      for (let i = 0; i <= n; i++) {
        const u = i * w, a = Math.max(y0, foot(u)), h = 0.17;
        if (y1 - a < 0.3) continue;
        f.rect('metal', u - h, u + h, a, y1, d, white);
        k.quad('metal', f.at(u - h, a, d - 0.42), f.at(u - h, a, d), f.at(u - h, y1, d), f.at(u - h, y1, d - 0.42), shade);
        k.quad('metal', f.at(u + h, a, d), f.at(u + h, a, d - 0.42), f.at(u + h, y1, d - 0.42), f.at(u + h, y1, d), shade);
      }
      if (y0) f.box('metal', 0, f.len, y0 - 0.2, y0 + 0.16, d - 0.42, d + 0.46, white);
    }
    for (let j = 0; j <= ROWS; j++) {
      const y = Y0 + j * FH, d = out(y - 0.05), a = fi === 0 && y < SLAT - 0.1 ? 40 + SLAT - y : 0;
      if (y > 0) f.box('metal', a, f.len, y - 0.2, y + 0.2, d - 0.42, d, white);
    }
    for (let j = 0; j < ROWS; j++)
      for (let i = 0; i < n; i++) {
        const u = i * w + 0.17, v = (i + 1) * w - 0.17, y = Y0 + j * FH, a = Math.max(y + 0.2, 0), b = y + FH - 0.2, d = out(y + 1), q = R();
        if (foot(u) > y + 0.4) continue;
        const up = (i + j) % 2 === 0, m = up ? y + 2.55 : y + 1.35;
        const zone = sun * Math.min(1, Math.max(0, (y - 26) / 24)) * (y > 100 ? 0.6 : 1);
        if (q < zone * 0.72) {
          // a hood: the panel sloping out and down, the white sheet turning back in under it
          const e = 0.5, t = b - 0.05, h = t - (up ? 0.75 : 1.5);
          k.quad('metal', f.at(u - 0.17, h, d + e), f.at(v + 0.17, h, d + e), f.at(v + 0.17, t + 0.2, d + 0.01), f.at(u - 0.17, t + 0.2, d + 0.01), R() < 0.75 ? panel : white);
          k.quad('metal', f.at(u - 0.17, h - 0.55, d + 0.01), f.at(v + 0.17, h - 0.55, d + 0.01), f.at(v + 0.17, h, d + e), f.at(u - 0.17, h, d + e), white);
        } else if (q < 0.86 && m > a + 0.5) {
          f.rect('metal', u, v, m - 0.17, m + 0.17, d, white);
          k.detail(() => {
            k.quad('metal', f.at(u, m + 0.17, d), f.at(v, m + 0.17, d), f.at(v, m + 0.17, d - 0.42), f.at(u, m + 0.17, d - 0.42), shade);
            k.quad('metal', f.at(u, m - 0.17, d - 0.42), f.at(v, m - 0.17, d - 0.42), f.at(v, m - 0.17, d), f.at(u, m - 0.17, d), shade);
          });
        } else if (q > 0.94) f.rect('metal', u, v, a, a + 0.8, d, white);
      }
  }
  // dark red crown of fins, set back
  const set = (q: number) => along(k, [...c, c[0]].map(([x, z]) => [5387 + (x - 5387) * (1 - q / 36), -1133 + (z + 1133) * (1 - q / 17)] as V2));
  for (const f of set(1.4)) {
    f.rect('metal', 0, f.len, TOP - 0.2, 118.4, 0, L(rgb(44, 24, 21), 0.6, 0));
    f.box('metal', 0, f.len, 118.1, 118.5, -0.4, 0.3, L(rgb(74, 42, 36)));
  }
  k.cap('metal', c, TOP - 0.02, L(rgb(128, 128, 124)));
  k.cap('conc', set(1.6).map((f) => f.a), 117.4, L(rgb(100, 100, 98)));
  k.box('metal', 5388, 117.4, -1133, 14, 2.6, 6, 0.02, L(rgb(118, 120, 120), 1.2, 0));
  put(F[0], 'hh', 4.6, 109.4, 2.6, { d: -0.3, t: 0.2, align: 'left' });
  // the way in
  const s = F[0], wood = L(rgb(72, 55, 38), 0, 0.2), band = L(rgb(62, 60, 58), 1.6, 0);
  s.rect('metal', 0, 21.4, 6.6, SLAT - 0.35, -0.1, L(rgb(52, 40, 30)));
  for (let y = 6.7; y < SLAT - 0.4; y += 0.36) s.rect('metal', 0, 21.4, y, y + 0.22, 0, wood);
  k.detail(() => {
    for (let y = 6.7; y < SLAT - 0.4; y += 0.36) k.quad('metal', s.at(0, y + 0.22, 0), s.at(21.4, y + 0.22, 0), s.at(21.4, y + 0.22, -0.1), s.at(0, y + 0.22, -0.1), wood);
  });
  s.glass(21.4, 40, 5.6, SLAT - 0.35, -0.9, { nu: 12, nv: 3, col: rgb(40, 52, 54), line: 0.03, use: 3 });
  // (the glass goes on under the slant)
  for (let i = 0; i < 6; i++) {
    const u = 40 + i * 1.7, h = SLAT - 0.6 - (i + 1) * 1.7;
    if (h > 0.6) s.glass(u, u + 1.7, 0.1, h + 0.9, -0.3, { nu: 1, nv: Math.max(1, Math.round(h / 1.9)), col: rgb(40, 52, 54), line: 0.03, use: 3 });
  }
  hall(k, s, 0.4, 40, 0.06, 5.6, -0.9, ['lobby', 'lobby', 'office'], 221, rgb(168, 160, 148), { fill: 21, bay: 1.6, bar: 3, door: 29 });
  s.box('metal', 0, 21.4, 5.6, 6.7, -0.95, -0.02, L(rgb(58, 46, 36)));
  s.box('metal', 0, 40.3, SLAT - 0.4, SLAT + 0.3, -0.4, 0.42, band);
  k.bar('metal', s.at(39.9, SLAT - 0.05, 0.02), s.at(51.2, 0, 0.02), 0.72, 0.9, band, [0, 0, 1]);
  s.box('metal', 51, s.len, 0, 0.5, -0.4, 0.3, band);
  // the long white canopy with round ends
  const cn: V2[] = [];
  for (let i = 0; i <= 8; i++) cn.push(s.xz(20.6 - Math.sin((i / 8) * Math.PI) * 1.2, -0.5 + 1.5 - 1.5 * Math.cos((i / 8) * Math.PI)));
  for (let i = 0; i <= 8; i++) cn.push(s.xz(44 + Math.sin((i / 8) * Math.PI) * 1.2, -0.5 + 1.5 + 1.5 * Math.cos((i / 8) * Math.PI)));
  k.cap('metal', cn, 3.5, L(rgb(150, 150, 148))), k.cap('stone', cn, 3.14, L(rgb(140, 138, 132)), true);
  for (const f of along(k, cn)) f.rect('metal', 0, f.len, 3.14, 3.5, 0, L(rgb(146, 146, 144)));
  k.detail(() => {
    for (let u = 22; u < 44; u += 2.4) {
      const p = s.xz(u, 1);
      k.box('lamp', p[0], 3.1, p[1], 0.3, 0.05, 0.08, 0, L(rgb(248, 238, 214)), true);
    }
  });
  k.cap('stone', c, 0.04, L(rgb(120, 118, 114), 0.9, 0.9));
  put(s, 'hh', 9, 7.7, 1.1, { d: 0.06, t: 0.1 });
}
