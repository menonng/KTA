// Two blocks of plain years: the young men's hall on 종로 and the white slab over 남인사마당 (docs/districts/jongno.md).
import { inset, rgb, shade, type Hole, type Kit, type RGB, type V2, type Face } from '../../kit';
import { fitOut } from '../../trades';
import { L, turned } from './parts';

const ROOF = L(rgb(140, 138, 128), 1.4, 1.4), DK = L(rgb(52, 54, 56));

/** An outdoor unit on a bracket. */
const unit = (k: Kit, f: Face, u: number, y: number) => {
  f.box('metal', u - 0.42, u + 0.42, y, y + 0.72, 0.08, 0.42, L(rgb(178, 178, 170)));
  k.detail(() => f.box('metal', u - 0.3, u + 0.18, y + 0.12, y + 0.6, 0.42, 0.44, L(rgb(96, 98, 98))));
};

/**
 * The young men's hall (1967), eight storeys along 종로: pale stone uprights every 4.4 m through six storeys, between them bands of blue-green
 * tile and white windows with a small light under each large one; the top storey is one long band under a plain parapet. Front from a
 * picture of the 2020s and the street of July 2018, side lane from the same; the plan is the map's. The lower wing behind was seen from the lane only.
 */
export function youthHall(k: Kit) {
  const R: V2[] = [[5248.7, -1446.65], [5301.9, -1446.6], [5307.6, -1451.45], [5307.5, -1462.95], [5248.8, -1463.05]], ST = L(rgb(186, 180, 168), 1.1, 0.8), TI = L(rgb(104, 114, 114), 0.15, 0.15), WF: RGB = rgb(186, 188, 184), GL = rgb(52, 60, 64);
  const g = 4.2, fh = 3.22, top = g + 6 * fh, H = 28;
  for (const f of k.faces(R)) {
    const back = f.n[1] < -0.9, n = Math.max(1, Math.round(f.len / (f.len < 9 ? 3.8 : 4.42))), w = f.len / n, p = 0.42;
    if (back || f.n[0] < -0.9) {
      const hs: Hole[] = [];
      if (back) for (let s = 0; s < 7; s++) for (let i = 0; i < n; i++) hs.push({ u0: i * w + 1.1, u1: (i + 1) * w - 1.1, y0: g + s * fh + 1, y1: g + s * fh + 2.5 });
      f.wall('conc', 0, f.len, 0, H, hs, L(rgb(178, 174, 162), 2.6, fh));
      for (const h of hs) f.reveal('conc', h, 0.15, L(rgb(160, 156, 146))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.15, { nu: 2, nv: 1, col: GL, line: 0.06, dark: false, use: 0 });
      k.detail(() => { for (const [i, h] of hs.entries()) if ((i * 7) % 5 === 0) unit(k, f, h.u1 + 0.6, h.y0 - 0.1); });
      continue;
    }
    // upper storeys: glass and tile set back between the uprights
    for (let s = 0; s < 6; s++) {
      const y = g + s * fh;
      f.rect('stone', 0, f.len, y, y + 1.02, -0.22, TI);
      f.box('metal', 0, f.len, y + 1.0, y + 1.07, -0.22, -0.08, L(WF));
      for (let i = 0; i < n; i++) {
        const a = i * w + p, m = (w - 2 * p) / 3;
        f.glass(a, a + 3 * m, y + 1.07, y + 1.58, -0.2, { nu: 3, nv: 1, col: GL, line: 0.05, dark: false, use: 0 });
        f.glass(a, a + 3 * m, y + 1.58, y + fh, -0.2, { nu: 3, nv: 1, col: GL, line: 0.05, dark: false, use: 0 });
        f.box('metal', a, a + 3 * m, y + 1.53, y + 1.63, -0.2, -0.1, L(WF));
        for (const j of [0, 1, 2, 3]) f.box('metal', a + j * m - 0.05, a + j * m + 0.05, y + 1.07, y + fh, -0.2, -0.1, L(WF));
      }
    }
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - p), Math.min(f.len, i * w + p), g - 0.3, top, -0.25, 0.06, ST);
    k.detail(() => { for (let i = 0; i < n; i++) if ((i * 5) % 7 < 4) unit(k, f, i * w + 1.4 + (i % 3) * 0.7, g + 0.12); });
    // top storey: a strip of small windows in stone
    const hs: Hole[] = Array.from({ length: n }, (_, i) => ({ u0: i * w + 0.28, u1: (i + 1) * w - 0.28, y0: top + 0.75, y1: top + 2.15 }));
    f.wall('stone', 0, f.len, top, H, hs, L(ST.col, 1.1, 0.7));
    for (const h of hs) f.reveal('stone', h, 0.18, ST), f.glass(h.u0, h.u1, h.y0, h.y1, -0.18, { nu: 4, nv: 1, col: GL, line: 0.06, dark: false, use: 0 });
    f.box('stone', 0, f.len, top - 0.12, top + 0.12, 0, 0.14, ST);
    // the street floor: a shop in every other bay, the hall's own door in the middle, the bank at the corner
    const own = f.n[1] > 0.9 ? 6 : -1, INK: RGB[] = [rgb(66, 74, 84), rgb(146, 114, 62), rgb(62, 92, 82), rgb(104, 62, 54)];
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i * w), b = (i + 1) * w, bank = f.n[1] < 0.9 || i > 8;
      f.box('stone', Math.max(0, a - 0.3), a + 0.3, 0, g - 0.3, -0.5, 0.05, i === own || i === own + 1 ? ST : L(bank ? rgb(52, 62, 80) : rgb(172, 168, 158)));
      const kind = i === own ? 'lobby' : bank ? 'bank' : (['cafe', 'books', 'shoes', 'cafe', 'clothes', 'beauty', 'office', 'shoes', 'music'] as const)[i % 9];
      fitOut(k, f, a + 0.32, b - 0.32, 0.06, 3.0, -0.3, [kind], 200 + i * 3);
      const c = i === own ? ST.col : bank ? rgb(52, 62, 80) : INK[i % 4];
      f.box('metal', a + 0.05, b - 0.05, 3.0, g - 0.25, -0.3, 0.16, L(c, 1.4, 0));
      if (i === own) f.letters('jongno_youth', (a + b) / 2, 3.22, 0.42, { col: rgb(120, 48, 42), d: 0.18, t: 0.05, day: 0.04, night: 0.7 });
      else if (!bank) f.letters((['jongno_y1', 'jongno_y2', 'jongno_y3', 'jongno_y4'] as const)[i % 4], (a + b) / 2, 3.24, 0.42, { col: rgb(214, 210, 198), d: 0.18, t: 0.05, day: 0.06, night: 0.9 });
    }
    f.box('stone', f.len - 0.3, f.len, 0, g - 0.3, -0.5, 0.05, L(rgb(52, 62, 80)));
    if (f.n[1] > 0.9) f.letters('jongno_bank', 11 * w - 0.4, 3.22, 0.46, { col: rgb(214, 216, 216), d: 0.18, t: 0.05, day: 0.06, night: 1 });
  }
  // the old letters on the roof edge
  const S = k.faces(R).find((f) => f.n[1] > 0.9 && f.len > 40)!;
  S.letters('jongno_youth', S.len / 2, H - 1.5, 1.5, { track: 0.35, col: rgb(150, 54, 44), d: 0.12, t: 0.12, day: 0.05, night: 0.8 });
  k.cap('conc', inset(R, 0.3), H - 0.9, ROOF);
  for (const f of k.faces(inset(R, 0.3))) k.quad('conc', f.at(f.len, H - 0.9, 0), f.at(0, H - 0.9, 0), f.at(0, H, 0), f.at(f.len, H, 0), L(rgb(166, 162, 152)));
  k.cap('stone', R, H, L(rgb(176, 172, 160)), false, [inset(R, 0.3)]);
  k.block('conc', [[5296, -1452], [5302, -1452], [5302, -1460], [5296, -1460]], H - 0.9, H + 2.8, L(rgb(178, 172, 160), 2, 1.4));
  k.block('conc', [[5254, -1453], [5259, -1453], [5259, -1460], [5254, -1460]], H - 0.9, H + 2.6, L(rgb(178, 172, 160), 2, 1.4));
  for (let i = 0; i < 4; i++) k.box('metal', 5268 + i * 3.4, H + 0.15, -1457, 1.1, 1.05, 0.9, 0, L(rgb(168, 170, 166)));
  // the wing on the lane behind: a white wall with a few slit windows
  const B: V2[] = [[5270.15, -1463.1], [5306.5, -1463.1], [5306.8, -1487.9], [5299.75, -1487.95], [5299.55, -1491.5], [5291.8, -1491.3], [5291.25, -1475.1], [5270.3, -1474.75]], h = 13.8;
  for (const f of k.faces(B)) {
    if (f.n[1] > 0.9 && f.len > 30) continue;
    const n = Math.floor(f.len / 4.6), hs: Hole[] = [];
    for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) if ((i + s) % 3) hs.push({ u0: (i + 0.5) * (f.len / n) - 0.35, u1: (i + 0.5) * (f.len / n) + 0.35, y0: 1.5 + s * 3.2, y1: 2.9 + s * 3.2 });
    f.wall('conc', 0, f.len, 0, h, hs, L(rgb(188, 186, 178), 2.4, 1.2));
    for (const q of hs) f.reveal('conc', q, 0.15, L(rgb(168, 166, 158))), f.glass(q.u0, q.u1, q.y0, q.y1, -0.15, { nu: 1, nv: 2, col: GL, line: 0.05, dark: false, use: 0 });
    f.box('metal', 0, f.len, h - 0.02, h + 0.1, -0.3, 0.05, DK);
  }
  k.cap('conc', B, h, ROOF);
}

/**
 * The white slab over 남인사마당 (15 storeys, 66 m on the map): cream panels, blue ribbon windows round the long sides, at each end a
 * slab standing free by a notch with three columns of single windows, its corners rounded. Read off pictures from the park, from the square
 * and from 삼일대로 (2018); storeys 3.9 m by the window rows against the 14.7 m end. The far long side is taken as the near one.
 */
export function ribbonSlab(k: Kit) {
  const R: V2[] = [[5444.1, -1594.95], [5447.2, -1595.8], [5449.6, -1591.2], [5463.2, -1597.6], [5461.25, -1602.3], [5464.4, -1604.2], [5463.4, -1606.2], [5465.05, -1607.2], [5465.3, -1613.4], [5454.35, -1636.25], [5447.05, -1632.85], [5444.7, -1637.3], [5430.95, -1631], [5433, -1628], [5430.15, -1624.7]];
  const P = L(rgb(204, 192, 174), 1.45, 0.96), GL = rgb(48, 78, 108), g = 5.2, fh = 3.9, N = 14, H = 66, along = (p: V2) => 0.427 * p[0] + 0.904 * p[1];
  for (const f of k.faces(R)) {
    const s = [along(f.a), along(f.b)], slab = Math.min(...s) > 882.6 || Math.max(...s) < 850.4;
    if (slab && f.len > 12) {
      const hs: Hole[] = [];
      for (let j = 0; j < N; j++) for (const c of [0.3, 0.52, 0.74]) hs.push({ u0: f.len * c - 0.62, u1: f.len * c + 0.62, y0: g + j * fh + 1.15, y1: g + j * fh + 3.1 });
      f.wall('metal', 0, f.len, 0, H, hs, P);
      for (const h of hs) f.reveal('metal', h, 0.12, L(rgb(120, 116, 108))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.12, { nu: 1, nv: 2, col: GL, line: 0.04, dark: false, use: 0 });
      f.letters('jongno_dawn', f.len / 2, H - 3.2, 2.4, { col: rgb(156, 52, 44), d: 0.1, t: 0.18, day: 0.05, night: 1 });
      // rounded edges
      for (const u of [0.05, f.len - 0.05]) { const p = f.xz(u, -0.35); k.tube('metal', p[0], p[1], 0.42, 0, H, L(shade(P.col, 1.04), 0, 0.96), 10); }
    } else if (slab) f.wall('metal', 0, f.len, 0, H, [], P);
    else {
      const long = f.len > 15;
      f.rect('metal', 0, f.len, g - 1.1, g + 1.15, 0, P);
      for (let j = 0; j < N; j++) {
        const y = g + j * fh + 1.15, e = j === N - 1 ? H : y + fh;
        f.glass(0, f.len, y, y + 1.75, -0.02, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 1, col: GL, line: 0.04, dark: false, use: 0 });
        f.rect('metal', 0, f.len, y + 1.75, e, 0, P);
        if (long) k.detail(() => f.box('metal', 0, f.len, y - 0.05, y + 0.03, 0, 0.05, L(rgb(156, 150, 138))));
      }
      f.rect('stone', 0, f.len, long ? 3.4 : 0, g - 1.1, long ? -1.2 : 0, long ? L(rgb(72, 70, 68), 1.2, 1.2) : L(rgb(168, 160, 148), 1.2, 0.8));
      if (long) for (const u of [0, f.len - 0.3]) f.box('stone', u, u + 0.3, 0, g - 1.1, -1.25, 0, L(rgb(168, 160, 148), 1.2, 0.8));
      if (long) {
        // an open walk behind round columns, dark shop glass at the back of it
        const n = Math.round(f.len / 5.6), w = f.len / n;
        for (let i = 0; i <= n; i++) f.rect('stone', Math.max(0, i * w - 0.3), Math.min(f.len, i * w + 0.3), 0, 3.4, -1.2, L(rgb(72, 70, 68), 1.2, 1.2));
        for (let i = 0; i < n; i++) {
          if (i % 2) fitOut(k, f, i * w + 0.3, (i + 1) * w - 0.3, 0.1, 3.4, -1.18, [(['cafe', 'office', 'lobby'] as const)[i % 3]], 330 + i);
          else f.glass(i * w + 0.3, (i + 1) * w - 0.3, 0.1, 3.4, -1.15, { nu: 4, nv: 1, col: rgb(52, 56, 58), line: 0.05, dark: false, use: 2 });
        }
        for (let i = 0; i <= n; i++) { const p = f.xz(Math.min(f.len - 0.5, Math.max(0.5, i * w)), -0.45); k.tube('stone', p[0], p[1], 0.42, 0, g - 1.1, L(rgb(172, 166, 156), 0, 1.3), 12); }
        k.quad('conc', f.at(0, g - 1.1, -1.2), f.at(f.len, g - 1.1, -1.2), f.at(f.len, g - 1.1, 0), f.at(0, g - 1.1, 0), L(rgb(150, 146, 138)));
        k.quad('stone', f.at(0, 0.08, 0), f.at(f.len, 0.08, 0), f.at(f.len, 0.08, -1.2), f.at(0, 0.08, -1.2), L(rgb(140, 136, 128), 0.6, 0.6));
        // the tall signs at the edge
        for (const [i, id] of (['jongno_dawn', 'jongno_art'] as const).entries()) k.detail(() => {
          f.box('metal', 0.35 + i * 0.02, 1.35, 12 + i * 11, 20.6 + i * 11, 0.02, 0.2, L([rgb(148, 56, 50), rgb(56, 76, 116)][i], 0, 2));
          f.letters(id, 0.85, 19.4 + i * 11, 0.8, { col: rgb(212, 208, 200), d: 0.22, t: 0.03, day: 0.06, night: 0.9, down: 1.6 });
        });
      }
    }
  }
  k.cap('metal', R, H, ROOF);
  for (const f of k.faces(R)) f.box('metal', 0, f.len, H, H + 0.5, -0.3, 0, P);
  k.block('metal', turned(5447.5, -1614, 5, 8, -0.44), H, H + 4.2, L(rgb(188, 182, 170), 1.45, 0.96));
}
