// The towers of 청계천 and 삼일대로 (docs/districts/jongno.md: photographs, measures, estimates).
import { ball, I } from '../../indoors';
import { Face, inset, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { plant } from '../../station';
import { fitOut } from '../../trades';
import { cheek, G, hall, L, shelf, steps, storeys } from './parts';

/**
 * 삼일빌딩 (1970, 김중업; done up in 2020): 31 storeys of black steel. Counted and measured on the architects' pictures square to the
 * front, scaled by the map's 39.7 m: 45 panes 0.88 m wide between upright steel sections, 27 like storeys of 3.26 m with a band of
 * 0.6 m, a blind storey under the top one, a blind band 2.1 m high at the foot, and under it a hall two storeys high whose
 * piers stand 8.8 m apart, 2 m behind the face above.
 */
export function samil(k: Kit) {
  const ring: V2[] = [[5421.6, -1242.3], [5461.3, -1241.6], [5461.6, -1263.15], [5421.95, -1263.9]];
  const ST = rgb(25, 26, 28), S = L(ST), BAND = L(rgb(32, 33, 36), 0.88, 0), GL = rgb(34, 41, 50), y0 = 1.3, ys = 10.8, yb = 12.9, fh = 3.26, n = 27;
  const top = yb + n * fh, H = top + 9.6, F = k.faces(ring);
  const rows: [number, number][] = [];
  for (let i = 0; i < n; i++) rows.push([yb + i * fh, yb + (i + 1) * fh - 0.6]);
  rows.push([top, top + 3.55], [top + 5.2, top + 7.7]);
  for (const f of F) {
    const m = Math.round(f.len / 0.882), w = f.len / m;
    f.rect('metal', 0, f.len, ys, yb, 0, BAND);
    // (a blind or a lit room is five panes wide, as the floors are let)
    storeys(f, 0, f.len, rows.flat(), -0.04, Math.round(m / 5), GL, { line: 0.012, use: 0 });
    for (let i = 0; i < rows.length; i++) f.box('metal', 0, f.len, rows[i][1], rows[i + 1]?.[0] ?? H, -0.06, 0.03, BAND);
    // the steel sections run from the foot of the wall to its top: a web and a flange each
    for (let i = 0; i <= m; i++) {
      const u = Math.min(f.len - 0.05, Math.max(0.05, i * w));
      f.box('metal', u - 0.05, u + 0.05, ys, H, 0.16, 0.2, S);
      cheek(f, 'metal', u - 0.012, ys, H, 0, 0.17, false, S);
      cheek(f, 'metal', u + 0.012, ys, H, 0, 0.17, true, S);
    }
    k.detail(() => { for (const [a] of rows) f.box('metal', 0, f.len, a - 0.04, a, 0.02, 0.07, S); });
  }
  k.roof('metal', ring, H, 1.4, 0.3, S);
  const roof = inset(ring, 5);
  k.block('metal', roof, H - 1.4, H + 2.2, L(rgb(52, 53, 56), 1.2, 0));
  plant(k, inset(ring, 7), H + 2.2, 31, rgb(70, 72, 74));
  // the shaft of stairs and lifts on the north side: closed, upright joints only
  const shaft: V2[] = [[5430.2, -1263.6], [5445.8, -1263.4], [5445.4, -1273.65], [5430.0, -1274.25]];
  k.block('metal', shaft, 0, H + 3.4, L(rgb(29, 30, 33), 0.88, 0));

  // ---- the hall: a floor 1.3 m over the pavement, glass between piers, a luminous ceiling over the upper storey
  const low = inset(ring, 2.0), P = k.faces(low);
  k.cap('metal', ring, ys, L(rgb(40, 41, 44), 0.88, 0.88), true);
  k.block('stone', inset(ring, 1.2), 0, y0, L(rgb(168, 164, 156), 1.2, 0.65), false, L(rgb(150, 148, 142), 0.9, 0.9));
  const mid = 5.45, glassIn = inset(ring, 2.5);
  hall(k, glassIn, y0 + 0.01, mid - 0.05, rgb(176, 168, 154), rgb(74, 74, 76));
  hall(k, glassIn, 6.9, ys - 0.35, rgb(120, 116, 108), rgb(250, 238, 214), 1.1);
  k.block('inn', inset(ring, (i) => (inset(ring, 1)[i][1] > -1245 && Math.abs(inset(ring, 1)[(i + 1) % 4][1] - inset(ring, 1)[i][1]) < 2 ? 12.5 : 6)), y0, ys, I(rgb(172, 158, 132), 8, 0.05, -1));
  k.detail(() => {
    // lines of light in the lower ceiling, dark joints in the upper one
    const f = P[0], g = P[0].len;
    for (let u = 1; u < g; u += 1.5) f.box('inn', u, u + 0.06, mid - 0.12, mid - 0.06, -6.6, -0.8, I(rgb(255, 238, 206), 3, 3));
    for (let u = 1.1; u < g; u += 1.1) f.box('inn', u, u + 0.09, ys - 0.42, ys - 0.36, -6.4, -0.6, I(rgb(60, 58, 54), 3));
    for (let d = 1.6; d < 6.4; d += 1.6) f.box('inn', 0.6, g - 0.6, ys - 0.43, ys - 0.37, -d - 0.09, -d, I(rgb(60, 58, 54), d));
    // the white stair that winds up behind the third bay
    const c = f.at(21.8, 0, -4.2), N = 22;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 5.2 + 0.6, b = ((i + 1) / N) * 5.2 + 0.6, ya = y0 + (i / N) * 5, yb2 = y0 + ((i + 1) / N) * 5;
      const p = (t: number, y: number, r: number): V3 => [c[0] + Math.cos(t) * r, y, c[2] + Math.sin(t) * r];
      for (const r of [1.0, 2.5]) k.quad('inn', p(a, ya - 0.3, r), p(b, yb2 - 0.3, r), p(b, yb2 + 1, r), p(a, ya + 1, r), I(rgb(244, 238, 226), 4, 0.25));
      k.quad('inn', p(a, ya - 0.3, 1), p(b, yb2 - 0.3, 1), p(b, yb2 - 0.3, 2.5), p(a, ya - 0.3, 2.5), I(rgb(210, 200, 184), 4, 0.1));
    }
  });
  for (const [i, f] of P.entries()) {
    if (i === 2) {
      // the back: closed, a door to the yard
      f.rect('metal', 0, f.len, y0, ys, 0, L(rgb(30, 31, 34), 0.88, 3.1));
      continue;
    }
    const bays = i === 0 ? 4 : 2, w = (f.len - 0.6) / bays;
    for (let b = 0; b < bays; b++) {
      const a = 0.3 + b * w + 0.88, e = 0.3 + (b + 1) * w - 0.88, s = (e - a) / 3;
      f.pane(a, e, y0, mid, -0.5, 0.16, 1);
      f.pane(a, e, 6.9, ys - 0.3, -0.5, 0.1, 1);
      f.rect('metal', a, e, mid, 6.9, -0.42, L(rgb(24, 25, 28), s, 0));
      f.rect('metal', a, e, ys - 0.35, ys, -0.42, S);
      for (const u of [a + s, a + 2 * s]) f.box('metal', u - 0.035, u + 0.035, y0, ys, -0.5, -0.32, S);
      f.box('metal', a, e, y0 + 2.75, y0 + 2.83, -0.5, -0.36, S);
      if (i === 0 && b === 3) {
        // the doors under a canopy, at the east end
        f.box('metal', a + 0.2, e - 0.1, 4.1, 4.3, -0.5, 1.2, S);
        k.detail(() => {
          for (let q = 0; q < 5; q++) f.frame({ u0: a + 0.5 + q * 1.15, u1: a + 1.6 + q * 1.15, y0: y0 + 0.02, y1: 4.05 }, -0.46, 0.06, 0.08, L(rgb(52, 53, 56)));
          for (let q = 0; q < 5; q++) f.box('metal', a + 1.42 + q * 1.15, a + 1.46 + q * 1.15, y0 + 0.8, y0 + 1.9, -0.36, -0.3, L(rgb(150, 150, 150)));
        });
      }
    }
    for (let b = 0; b <= bays; b++) {
      const u = 0.3 + b * w, a = Math.max(-0.3, u - 0.88), e = Math.min(f.len + 0.3, u + 0.88);
      // (a steel section each: two flanges, the web set back between them)
      f.box('metal', a, e, 0.2, ys, -0.6, -0.05, S);
      for (const q of [a, e - 0.55]) f.box('metal', q, q + 0.55, y0, ys, -0.05, 0.22, L(rgb(30, 31, 34)));
    }
  }
  // before the front: a low granite wall with a glass rail on it, a bed of grass, the wide steps at the east end
  const f = F[0], GR = L(rgb(178, 174, 166), 1.2, 0.65);
  f.box('stone', 1.2, 29.6, 0, y0, -1.2, 0.5, GR);
  f.box('stone', 1.2, 33.8, 0, 0.62, 2.6, 2.95, GR);
  shelf(f, 'stone', 1.2, 33.8, 0.5, 0.5, 2.6, L(rgb(118, 96, 62)));
  steps(f, 30, 38.6, -1.2, 2.2, 0, y0, L(rgb(170, 168, 162), 1.4, 0));
  f.box('stone', 38.6, 39.3, 0, 2.4, -1.2, 2.4, GR);
  k.detail(() => {
    f.pane(1.2, 29.6, y0, y0 + 1.05, 0.4, 0.12, 0.8);
    for (let i = 0; i < 150; i++) {
      const u = 1.5 + ((i * 7.31) % 31.9), d = 0.7 + ((i * 1.37) % 1.7), p = f.at(u, 0.5, d), q = f.at(u + 0.12 * ((i % 5) - 2), 1.0 + (i % 4) * 0.07, d + 0.1);
      k.bar('conc', p, q, 0.12, 0.02, L(shade(rgb(176, 140, 92), 0.8 + (i % 5) * 0.08)));
    }
    for (const [u, r] of [[4.5, 1.2], [7.6, 1.5], [11.5, 1.6]]) {
      const p = f.at(u, 0, 1.6);
      k.tube('conc', p[0], p[2], 0.08, 0.5, 1.6, L(rgb(84, 62, 48)), 6);
      k.shrub(p[0], 1.3, p[2], r, Math.round(u * 10));
    }
    for (const u of [32.5, 36]) f.wire('metal', [[u, y0 + 0.9, -0.6], [u, 0.9, 2.1], [u, 0.1, 2.1]], 0.04, L(rgb(120, 120, 122)));
    ball(k, 'lamp', f.at(34, 4.05, -1.4), 0.08, G(rgb(255, 236, 200), 0.3, 2), 6);
  });
}

/**
 * The language school's tower at 청계2가 (2011): 70 m and 16 storeys, wrapped in level bars from the street to the crown, its corner to
 * the crossing cut off: 6 m wide at the top, 12 m from two thirds of the height down, and the lowest four storeys flared like a skirt.
 * Seen from all four sides on street pictures of 2025; the plan is OpenStreetMap's laid on the map's outlines, the heights of the
 * folds are read off those pictures to a couple of metres.
 */
export function louvreTower(k: Kit) {
  // the ring at a few heights: north-west corner (rounded: two points), north-east, south-east, the two ends of the cut corner
  const R: [number, V2[]][] = [
    [0, [[5506, -1250.6], [5508, -1252], [5542.6, -1248], [5542, -1223.6], [5513, -1224.6], [5505, -1232.7]]],
    [5, [[5506.3, -1250.2], [5508.3, -1251.8], [5542.4, -1247.9], [5542, -1226.4], [5514.3, -1227], [5505.7, -1234.8]]],
    [15, [[5507, -1249.8], [5509, -1251.5], [5542.2, -1247.8], [5541.9, -1230.6], [5517, -1230.9], [5507.4, -1238.7]]],
    [44, [[5508.7, -1249.4], [5510.7, -1251.1], [5542, -1247.7], [5541.7, -1231.7], [5518, -1231.9], [5508.9, -1239.3]]],
    [70, [[5512.2, -1248.6], [5514, -1250.4], [5541.7, -1247.5], [5541.4, -1232.2], [5516.8, -1232.6], [5512.6, -1236.9]]],
  ];
  const at = (y: number, out = 0): V2[] => {
    const i = Math.max(0, Math.min(R.length - 2, R.findIndex((r) => r[0] > y) - 1 < 0 ? (y >= 70 ? 3 : 0) : R.findIndex((r) => r[0] > y) - 1)), [a, p] = R[i], [b, q] = R[i + 1], t = (y - a) / (b - a);
    const r = p.map((v, j) => [v[0] + (q[j][0] - v[0]) * t, v[1] + (q[j][1] - v[1]) * t] as V2);
    return out ? inset(r, -out) : r;
  };
  const BAR = L(rgb(136, 143, 135)), PANEL = L(rgb(44, 50, 46), 1.4, 0), GL = rgb(56, 70, 68), fh = 4.2, y1 = 4.4, crown = 66;
  const lens = R[2][1].map((p, i, a) => Math.hypot(a[(i + 1) % 6][0] - p[0], a[(i + 1) % 6][1] - p[1]));
  /** The skin between two heights, all round. */
  const skin = (a: number, b: number, d: number, f: (i: number, q: [V3, V3, V3, V3]) => void) => {
    const lo = at(a, d), hi = at(b, d);
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      // (the ring runs the way that its walls look out when taken backwards)
      f(i, [[lo[j][0], a, lo[j][1]], [lo[i][0], a, lo[i][1]], [hi[i][0], b, hi[i][1]], [hi[j][0], b, hi[j][1]]]);
    }
  };
  const flip = new Face(k, R[2][1][0], R[2][1][1]).n[1] < 0;
  const Q = (q: [V3, V3, V3, V3]): [V3, V3, V3, V3] => (flip ? [q[1], q[0], q[3], q[2]] : q);
  // the wall behind the bars: a dark band at each floor, a sheet of green glass; the north face mostly closed
  for (let n = 0; ; n++) {
    const a = y1 + n * fh, b = Math.min(a + 1.3, crown), c = Math.min(a + fh, crown);
    if (a >= crown) break;
    skin(a, b, -0.55, (_, q) => k.quad('metal', ...Q(q), PANEL));
    skin(b, c, -0.6, (i, q) => {
      const m = Math.max(1, Math.round(lens[i] / 1.45));
      k.quad('glass', ...Q(q), { col: GL, aux: [-0.03, 0.02, 0] }, [[i * 50, n], [i * 50 + m, n], [i * 50 + m, n + 1], [i * 50, n + 1]]);
    });
  }
  k.cap('conc', at(crown, -0.5), crown, L(rgb(104, 106, 102)));
  plant(k, at(crown, -3.5), crown, 93);
  // the bars: 0.62 m apart, flat aluminium blades 0.25 m deep; on the corner they stop over the door
  const step = 0.62;
  for (let y = 0.7; y < 70.2; y += step) {
    const o = at(y, 0.05), n = at(y, -0.2);
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6, corner = i === 4 && y < 4.6;
      const A: V3 = [o[i][0], y, o[i][1]], B: V3 = [o[j][0], y, o[j][1]], C: V3 = [n[j][0], y, n[j][1]], D: V3 = [n[i][0], y, n[i][1]], u = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]];
      const mix = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t];
      // (round the door they stop short)
      for (const [s, e] of corner ? [[0, 0.2], [0.8, 1]] : [[0, 1]]) {
        const a = mix(A, B, s), b = mix(A, B, e), c = mix(D, C, e), d = mix(D, C, s);
        k.quad('metal', ...Q([b, a, u(a, 0.09), u(b, 0.09)]), BAR);
        k.quad('metal', a, b, c, d, L(rgb(100, 106, 100)));
        k.quad('metal', u(a, 0.09), u(d, 0.09), u(c, 0.09), u(b, 0.09), BAR);
      }
    }
  }
  // the posts that carry them
  k.detail(() => {
    for (let s = 0; s + 1 < R.length; s++) {
      const a = Math.max(R[s][0], 0.1), b = R[s + 1][0], lo = at(a + 0.001, -0.25), hi = at(b - 0.001, -0.25);
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6, m = Math.max(1, Math.round(lens[i] / 2.9));
        for (let e = 0; e < m; e++) {
          if (i === 4 && s === 0) continue;
          const t = e / m, p = (r: V2[], y: number): V3 => [r[i][0] + (r[j][0] - r[i][0]) * t, y, r[i][1] + (r[j][1] - r[i][1]) * t];
          k.bar('metal', p(lo, a), p(hi, b), 0.09, 0.14, L(rgb(96, 100, 96)));
        }
      }
    }
  });
  // ---- the ground floor: closed to the back and the canal behind the bars, shops and the way in at the crossing
  const g = at(0, -1.1), fs = k.faces(g);
  for (const f of fs) {
    const west = f.n[0] < -0.9, corner = f.n[0] < -0.5 && f.n[1] > 0.5;
    f.rect('metal', 0, f.len, y1 - 0.35, y1 + 0.3, 0, PANEL);
    if (corner || west) {
      fitOut(k, f, 0.3, f.len - 0.3, 0.1, y1 - 0.35, 0, corner ? ['lobby'] : ['cafe', 'books'], corner ? 40 : 41);
      f.box('metal', 0, 0.3, 0, y1 - 0.3, -0.2, 0.12, L(rgb(92, 96, 92)));
      f.box('metal', f.len - 0.3, f.len, 0, y1 - 0.3, -0.2, 0.12, L(rgb(92, 96, 92)));
      k.detail(() => {
        const n = Math.round(f.len / 1.5);
        for (let i = 1; i < n; i++) f.box('metal', (f.len * i) / n - 0.03, (f.len * i) / n + 0.03, 0, y1 - 0.35, -0.02, 0.08, L(rgb(60, 64, 62)));
        f.box('metal', 0.3, f.len - 0.3, 2.5, 2.58, -0.02, 0.07, L(rgb(60, 64, 62)));
      });
      if (corner) f.box('metal', 2.2, f.len - 2.2, 3.1, 3.3, 0, 1.5, L(rgb(120, 124, 120), 1.2, 0));
    } else f.glass(0, f.len, 0.1, y1 - 0.35, 0, { nu: Math.round(f.len / 1.45), nv: 1, col: shade(GL, 0.8), line: 0.03, use: 2 });
    f.box('stone', 0, f.len, 0, 0.12, -0.2, 0.9, L(rgb(140, 138, 132), 0.9, 0));
  }
  shelfAll(k, at(4.45, -0.3), at(0, -1.2), 4.45);
  // the school's name in red on the crown, to the crossing and to the west; again over the door
  const top = k.faces(at(68.2, 0.08));
  for (const f of top) {
    if (f.n[1] > 0.9) f.letters('jongno_lang_en', f.len * 0.3, 67.1, 1.7, { col: rgb(190, 44, 52), side: rgb(120, 30, 36), d: 0.05, t: 0.12, day: 0.12, night: 1.1, fit: 11 });
    if (f.n[0] < -0.9) f.letters('jongno_lang_en', f.len * 0.5, 67.1, 1.5, { col: rgb(190, 44, 52), side: rgb(120, 30, 36), d: 0.05, t: 0.12, day: 0.12, night: 1.1, fit: 8.5 });
  }
  const door = fs.find((f) => f.n[0] < -0.5 && f.n[1] > 0.5)!;
  door.letters('jongno_lang', door.len / 2, 3.45, 0.42, { col: rgb(236, 234, 228), d: 1.3, t: 0.06, day: 0.2, night: 1.1, fit: 5 });
}
/** The underside between two rings. */
function shelfAll(k: Kit, outer: V2[], inner: V2[], y: number) {
  k.cap('metal', outer, y, L(rgb(70, 74, 70), 1.2, 1.2), true, [inner]);
}
