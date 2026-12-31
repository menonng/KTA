// 낙원상가 (1968), the arcade that stands over 삼일대로 (docs/districts/jongno.md: photographs, measures, estimates).
import { inset, rgb, shade, type Face, type Hole, type Kit, type RGB, type V2 } from '../../kit';
import { plant } from '../../station';
import { L, railing } from './parts';

const PALE = rgb(198, 195, 184), WIN = rgb(64, 78, 82), DARK = L(rgb(66, 68, 68), 1.6, 0);

/** A wall of ribbed pale panels with low strips of window let into it. */
function panelled(k: Kit, f: Face, y0: number, y1: number, bands: V2[], col: RGB, u0 = 0, u1 = f.len) {
  const l = L(col, 1.24, 2.4), hs: Hole[] = [], n = Math.max(1, Math.round((u1 - u0) / 7.6)), w = (u1 - u0) / n;
  if (w > 2) for (const [a, b] of bands) for (let i = 0; i < n; i++) hs.push({ u0: u0 + i * w + 0.45, u1: u0 + (i + 1) * w - 0.45, y0: a, y1: b });
  f.wall('conc', u0, u1, y0, y1, hs, l);
  for (const h of hs) {
    f.reveal('conc', h, 0.22, L(shade(col, 0.8)));
    f.glass(h.u0, h.u1, h.y0, h.y1, -0.22, { nu: Math.max(1, Math.round((h.u1 - h.u0) / 1.5)), nv: 1, col: WIN, line: 0.06, use: 0 });
  }
  k.detail(() => {
    // the ribs of the panels, a sill under each strip, rain pipes
    for (let u = u0 + 0.31; u < u1; u += 0.62) f.box('conc', u - 0.03, u + 0.03, bands.length ? bands[bands.length - 1][1] + 0.35 : y0, y1, 0, 0.035, L(shade(col, 0.95)));
    for (const h of hs) f.box('metal', h.u0 - 0.05, h.u1 + 0.05, h.y0 - 0.07, h.y0, -0.05, 0.08, L(rgb(150, 150, 146)));
    for (let i = 1; i < n; i += 2) f.box('metal', u0 + i * w - 0.06, u0 + i * w + 0.06, 0.2, y1 - 0.3, 0.03, 0.15, L(rgb(150, 148, 140)));
  });
}

/**
 * Three bodies on one deck over the street: the cinema to the south (26 m), a low link, the arcade of five storeys (20.5 m) with ten
 * storeys of flats on it. The outline and the flats' place are the map's and OpenStreetMap's; storeys and heights are read off
 * pictures of the south front (30.7 m wide) and of the west side. The east and north sides had no picture: they follow the west.
 */
export function arcade(k: Kit) {
  const A: V2[] = [[5475.15, -1632.4], [5505.8, -1628.75], [5511.3, -1669], [5480, -1669]], C: V2[] = [[5480, -1669], [5511.3, -1669], [5512.8, -1684], [5481.65, -1684.1]];
  const B: V2[] = [[5481.65, -1684.1], [5512.8, -1684], [5516.6, -1694.5], [5559.25, -1692.5], [5560.75, -1703.65], [5539.3, -1733], [5527.25, -1747.7], [5517.6, -1763.75], [5502.9, -1796.05], [5475.85, -1783.9], [5489.45, -1751.35], [5487.05, -1738.6], [5483.75, -1712.45]];
  const y0 = 4.75, WB: V2[] = [[8.1, 9.0], [12.0, 12.95], [16.2, 17.1]], S: RGB[] = [rgb(196, 176, 146), rgb(176, 138, 106), rgb(202, 188, 164)];
  // ---- the cinema: panels, a taller screen in the middle of the front, a box hung before the top storey
  const south = (f: Face) => f.n[1] > 0.9, west = (f: Face) => f.n[0] < -0.9;
  for (const f of k.faces(A)) {
    if (south(f)) {
      const a = 6.95, b = 23.2;
      panelled(k, f, y0, 17.8, WB, PALE, 0, a);
      panelled(k, f, y0, 17.8, WB, PALE, b, f.len);
      f.box('conc', -0.6, a, 17.6, 24.5, 0, 0.75, L(PALE, 1.24, 2.4), true);
      f.box('conc', b, f.len + 0.6, 17.6, 24.5, 0, 0.75, L(PALE, 1.24, 2.4), true);
      f.box('conc', a, b, 5.95, 26.2, -0.5, 1.05, L(PALE, 1.24, 2.4), true);
      f.box('conc', a, b, 4.75, 5.95, -0.6, 0.4, DARK);
      // the hoardings in their case, lamps over them
      f.box('metal', a - 0.35, b + 0.15, 10.0, 17.35, 1.05, 1.9, L(rgb(200, 200, 194), 1.5, 0));
      for (const [i, [c, e]] of ([[rgb(104, 142, 164), 'jn_film1'], [rgb(176, 122, 58), 'jn_film2'], [rgb(96, 158, 146), 'jn_film3']] as [RGB, string][]).entries()) {
        const u = a + 0.35 + i * 5.4;
        f.box('metal', u, u + 4.85, 11.2, 17.2, 1.9, 1.98, L(c));
        f.pic(e, u + 0.28, u + 4.57, 11.45, 16.95, 2.0, 0.06, -2);
        k.detail(() => {
          f.wire('metal', [[u + 2.4, 17.6, 1.05], [u + 2.4, 18.3, 1.5], [u + 2.4, 18.1, 2.5]], 0.06, DARK);
          f.box('metal', u + 2.15, u + 2.65, 17.85, 18.1, 2.4, 2.75, DARK);
          f.box('face', u + 2.2, u + 2.6, 17.83, 17.86, 2.45, 2.7, { col: rgb(214, 200, 170), aux: [0, 1.6, 0] });
          f.wash(u + 0.3, u + 4.5, 17, 12, 2.01, [0.22, 0.19, 0.14]);
        });
      }
      f.letters('jongno_cinema', a + 0.5, 21.6, 1.35, { col: rgb(132, 48, 52), side: rgb(90, 34, 38), d: 1.05, t: 0.18, day: 0.04, night: 0.9, align: 'left' });
      // the blue board: white letters a storey high
      f.box('metal', a - 0.1, b + 0.1, 6.05, 9.6, 1.05, 1.3, L(rgb(66, 112, 152), 2.7, 0));
      f.letters('jongno_nakwon', (a + b) / 2, 7.75, 1.45, { col: rgb(214, 216, 214), d: 1.3, t: 0.22, day: 0.05, night: 0.95, track: 0.5, fit: 13 });
      f.letters('jongno_under', (a + b) / 2, 6.4, 0.8, { col: rgb(214, 216, 214), d: 1.3, t: 0.12, day: 0.05, night: 0.95, track: 0.4, fit: 7 });
      // the culture rooms under the west end
      f.box('metal', 0.2, a - 0.5, 3.55, 5.2, 0.02, 0.75, L(rgb(96, 64, 118), 2.2, 0));
      f.letters('jongno_culture', 3.4, 4.15, 0.45, { col: rgb(220, 216, 224), d: 0.75, t: 0.04, day: 0.08, night: 1, fit: 5.4 });
    } else {
      panelled(k, f, y0, 17.8, f.n[1] < -0.9 ? [] : WB, PALE);
      f.wall('conc', 0, f.len, 17.8, 24.5, [], L(PALE, 1.24, 2.4), 0.7);
      f.rect('conc', 0, f.len, 17.75, 17.8, 0.35, L(shade(PALE, 0.7)));
      if (!(f.n[1] < -0.9)) {
        k.quad('conc', f.at(0, 17.8, 0), f.at(f.len, 17.8, 0), f.at(f.len, 17.8, 0.7), f.at(0, 17.8, 0.7), L(shade(PALE, 0.7)));
        for (let i = 0; i < 6; i++) f.rect('conc', f.len * 0.62 + i * 0.75, f.len * 0.62 + i * 0.75 + 0.45, 21.4, 22.0, 0.71, L(rgb(54, 56, 58)));
      }
      if (west(f)) f.letters('jongno_cinema', f.len * 0.4, 14.2, 0.9, { col: rgb(132, 48, 52), d: 0.03, t: 0.06, day: 0.04, night: 0.8 });
    }
  }
  const top = inset(A, -0.7);
  k.cap('conc', top, 24.5, L(rgb(132, 132, 126), 1.5, 1.5));
  k.block('metal', inset(A, 5), 24.5, 25.6, L(rgb(176, 188, 190), 1.2, 0));
  plant(k, inset(A, 6.5), 25.6, 17);
  // ---- the link: striped in ochre like the arcade
  const striped = (f: Face, a: number, b: number, bands: V2[]) => {
    const n = Math.max(1, Math.round(f.len / 7.5)), w = f.len / n, rows = Math.round((b - a) / 1.12);
    for (let i = 0; i < rows; i++) {
      const p = a + ((b - a) * i) / rows, q = a + ((b - a) * (i + 1)) / rows, m = (p + q) / 2, band = bands.some(([s, e]) => m > s - 0.2 && m < e + 0.2);
      if (!band) f.rect('conc', 0, f.len, p, q, 0, L(S[(i * 5 + (i >> 1)) % 3], 2.48, 0));
      else {
        f.rect('conc', 0, f.len, p, q, -0.18, L(rgb(108, 104, 96), 0, 0.16));
        for (let j = 0; j <= n; j++) f.box('conc', Math.max(0, j * w - 0.4), Math.min(f.len, j * w + 0.4), p, q, -0.18, 0, L(S[i % 3]));
        k.quad('conc', f.at(0, p, -0.18), f.at(f.len, p, -0.18), f.at(f.len, p, 0), f.at(0, p, 0), L(shade(S[0], 0.8)), undefined);
      }
    }
    f.box('conc', -0.05, f.len + 0.05, b - 0.25, b + 0.15, -0.3, 0.1, L(rgb(160, 142, 118)));
  };
  for (const f of k.faces(C)) if (Math.abs(f.n[0]) > 0.9) striped(f, y0, 15.6, [[7.6, 8.7], [12.0, 13.1]]);
  k.cap('conc', C, 15.6, L(rgb(134, 132, 124), 1.5, 1.5));
  k.detail(() => { for (const f of k.faces(inset(C, 0.8))) if (Math.abs(f.n[0]) > 0.9) railing(f, 0, f.len, 15.6, 1.1, 0, L(rgb(110, 112, 110))); });
  // ---- the arcade under the flats
  for (const f of k.faces(B)) {
    if (f.n[1] > 0.9 && f.len > 30 && f.a[0] < 5500) { f.wall('conc', 0, f.len, 15.6, 20.5, [], L(S[2], 1.24, 2.4)); continue; }
    if (f.len < 3) f.wall('conc', 0, f.len, y0, 20.5, [], L(S[2], 1.24, 2.4));
    else striped(f, y0, 20.5, [[7.6, 8.7], [12.0, 13.1], [15.4, 16.5]]);
  }
  k.cap('conc', B, 20.5, L(rgb(130, 132, 122), 1.8, 1.8));
  for (const f of k.faces(inset(B, 0.3))) if (f.len > 2) f.box('conc', 0, f.len, 20.5, 21.3, -0.2, 0, L(rgb(178, 164, 140)));
  // the west entrance: an orange frame round glass on the first floor, a concrete landing on a gallows of beams, stairs down both ways
  const wf = k.faces(B).find((f) => west(f) && f.len > 27 && f.a[1] < -1700 && f.a[1] > -1720)!, OR = L(rgb(188, 96, 48), 2.2, 0), CON = L(rgb(186, 182, 170), 2.6, 0), w1 = wf.len;
  const e0 = w1 - 19, e1 = w1 - 3.5, fl = 5.75;
  wf.box('metal', e0 - 0.6, e1 + 0.6, 9.3, 10.1, 0, 1.3, OR);
  wf.box('metal', e0 - 0.6, e0, fl, 9.3, 0, 1.2, OR);
  wf.box('metal', e1, e1 + 0.6, fl, 9.3, 0, 1.2, OR);
  wf.glass(e0, e1, fl, 9.3, 0.08, { nu: 9, nv: 1, col: rgb(96, 104, 104), line: 0.05, dark: false, use: 2 });
  wf.letters('jongno_nakwon', e1 - 2, 18.2, 1.0, { col: rgb(62, 92, 116), d: 0.02, t: 0.12, day: 0.04, night: 0.9, fit: 4.4 });
  wf.letters('jongno_nakwon_en', e1 - 2, 17.6, 0.36, { col: rgb(62, 118, 130), d: 0.02, t: 0.05, day: 0.04, night: 0.9, fit: 4.4 });
  wf.box('conc', e0 - 0.6, e1 + 0.6, fl - 0.5, fl, 0, 3.4, CON);
  wf.box('conc', e0 - 0.6, e1 + 0.6, fl - 0.5, fl + 1.05, 3.2, 3.42, CON);
  for (let i = 0; i < 4; i++) wf.box('conc', e0 + 1 + i * 4.4, e0 + 1.4 + i * 4.4, fl - 1.1, fl - 0.5, 0, 3.3, CON);
  for (const u of [e0 + 0.2, e1 - 0.2]) wf.box('conc', u - 0.35, u + 0.35, 0, fl - 0.5, 2.2, 2.9, CON);
  for (const s of [-1, 1]) {
    // each flight falls 5.75 m over 9.5 m, a solid balustrade outside
    const a = s < 0 ? e0 - 0.6 : e1 + 0.6, P = (t: number, y: number): V2 => [a + s * t, y], n = 34;
    wf.plate('conc', [P(0, fl - 0.6), P(0, fl + 1.05), P(9.5, 1.1), P(9.9, 1.1), P(9.9, 0), P(8.7, 0)], 3.2, 3.42, CON, CON, 'conc');
    for (let i = 0; i < n; i++) {
      const u = a + s * (i * (9.5 / n)), v = u + s * (9.5 / n);
      wf.box('conc', Math.min(u, v), Math.max(u, v), Math.max(0, fl - ((i + 1) * fl) / n - 0.3), fl - ((i + 1) * fl) / n, 1.7, 3.2, L(rgb(150, 146, 136)));
    }
    wf.plate('conc', [P(0, fl - 0.6), P(0, fl + 1.0), P(9.5, 1.0), P(9.5, 0), P(8.7, 0)], 1.5, 1.7, CON, CON, 'conc');
  }
  // ---- the flats: ten storeys round a well, windows in pairs, coolers under some of them
  const T: V2[] = [[5489.9, -1737.8], [5485.6, -1709.7], [5531, -1703.7], [5534.2, -1732.2]], fh = 3.32, CREAM = rgb(204, 194, 172);
  for (const f of k.faces(T)) {
    const n = Math.max(2, Math.round(f.len / 3.75)), w = f.len / n;
    for (let s = 0; s < 10; s++) {
      const y = 20.5 + s * fh, hs = Array.from({ length: n }, (_, i) => ({ u0: i * w + 0.55, u1: (i + 1) * w - 0.55, y0: y + 1.0, y1: y + 2.6 }));
      f.wall('conc', 0, f.len, y, y + fh, hs, L(CREAM, 0, 3.32));
      for (const [i, h] of hs.entries()) {
        f.glass(h.u0, h.u1, h.y0, h.y1, -0.16, { nu: 3, nv: 1, col: rgb(86, 112, 100), line: 0.05, dark: false, use: 1 });
        k.quad('conc', f.at(h.u0, h.y0, -0.16), f.at(h.u1, h.y0, -0.16), f.at(h.u1, h.y0, 0), f.at(h.u0, h.y0, 0), L(shade(CREAM, 0.9)));
        if ((i * 7 + s * 5) % 4 === 0) k.detail(() => f.box('metal', h.u0 + 0.2, h.u0 + 1.05, y + 0.25, y + 0.9, 0.05, 0.42, L(rgb(190, 190, 184))));
      }
      f.box('conc', 0, f.len, y - 0.1, y + 0.12, 0, 0.14, L(shade(CREAM, 0.93)));
    }
    k.detail(() => { for (let i = 0; i <= n; i += 2) f.box('conc', Math.max(0, i * w - 0.16), Math.min(f.len, i * w + 0.16), 20.5, 53.7, 0, 0.12, L(shade(CREAM, 0.96))); });
    f.box('conc', -0.1, f.len + 0.1, 53.7, 55, -0.25, 0.16, L(CREAM, 2, 0));
  }
  k.cap('conc', T, 53.7, L(rgb(138, 138, 130), 1.6, 1.6));
  const mid = inset(T, 11);
  k.block('metal', mid, 53.7, 56.2, L(rgb(150, 160, 160), 1.0, 0));
  plant(k, inset(T, 3), 53.7, 23);
  // ---- the street floor: the map's two strips beside the carriageways, shops outside, piers and dark tile inside
  const W: V2[] = [[5475.15, -1632.4], [5485.8, -1630], [5495.8, -1686.45], [5481.65, -1684.1]], E: V2[] = [[5498.05, -1628.95], [5505.8, -1628.75], [5512.2, -1683.35], [5508.75, -1683.85]];
  const N: V2[] = [[5483.75, -1712.45], [5499.2, -1706.5], [5500.9, -1734], [5496.45, -1753.1], [5484, -1787.4], [5475.85, -1783.9], [5489.45, -1751.35], [5487.05, -1738.6]], EE: V2[] = [[5510.85, -1694.75], [5559.25, -1692.5], [5560.75, -1703.65], [5539.3, -1733], [5527.25, -1747.7], [5517.6, -1763.75], [5502.9, -1796.05], [5498.6, -1794.15], [5515.75, -1746], [5517.1, -1728.9]];
  for (const [r, seed] of [[W, 0], [E, 3], [N, 5], [EE, 8]] as [V2[], number][]) for (const [i, f] of k.faces(r).entries()) {
    const out = [A, B, C].some((q) => k.faces(q).some((g) => { const p = f.xz(f.len / 2), dx = p[0] - g.a[0], dz = p[1] - g.a[1]; return Math.abs(dx * g.n[0] + dz * g.n[1]) < 1.2 && g.n[0] * f.n[0] + g.n[1] * f.n[1] > 0.95; })) && f.len > 4;
    if (!out) {
      f.rect('stone', 0, f.len, 0, 1.3, 0, L(rgb(74, 76, 78), 0.6, 0.3));
      f.rect('conc', 0, f.len, 1.3, y0, 0, L(rgb(150, 148, 140), 2.4, 0));
      continue;
    }
    const n = Math.max(1, Math.round(f.len / 6.2)), w = f.len / n;
    f.wall('conc', 0, f.len, 0, y0 + 0.05, Array.from({ length: n }, (_, j) => ({ u0: j * w + 0.45, u1: (j + 1) * w - 0.45, y0: 0.12, y1: 3.4 })), L(rgb(168, 164, 152), 2.4, 0));
    for (let j = 0; j < n; j++) {
      const h = { u0: j * w + 0.45, u1: (j + 1) * w - 0.45, y0: 0.12, y1: 3.4 };
      f.reveal('conc', h, 0.3, L(rgb(120, 118, 110)));
      if ((j + i + seed) % 3 === 2) f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.28, L(rgb(142, 146, 146), 0, 0.09));
      else {
        f.glass(h.u0, h.u1, h.y0, 2.5, -0.28, { nu: 4, nv: 1, col: rgb(70, 78, 80), line: 0.03, dark: false, use: 2 });
        f.box('metal', h.u0, h.u1, 2.5, 3.4, -0.3, 0.12, L([rgb(98, 72, 60), rgb(70, 88, 100), rgb(150, 142, 124), rgb(86, 98, 82)][(j * 3 + seed) % 4], 1.8, 0));
      }
    }
  }
  k.cap('conc', [...A], y0, L(rgb(120, 122, 120), 2.4, 2.4), true);
  k.cap('conc', B, y0, L(rgb(120, 122, 120), 2.4, 2.4), true);
  k.cap('conc', C, y0, L(rgb(120, 122, 120), 2.4, 2.4), true);
}
