// Along 마포대로 and in 대흥동: the granite tower of strips over arches by 마포역, the two beige and green towers over the station, the
// house of local finance in rose granite, and the chemist's corner with its rounded tiles (docs/districts/gongdeok.md section 8).
import { guest } from '../../indoors';
import { fitOut, type Trade } from '../../trades';
import { Face, inset, rgb, shade, type Kit, type V2 } from '../../kit';
import { bench, camera, canopy, hall, paving, post, racks } from '../yeouido/street';
import { pad, top } from '../yeouido/blocks';
import { Plan, roofKit } from '../yeouido/parts';
import { condenser, drain, meters } from '../ydp/fittings';
import { DARK, hedge, L, STEEL } from './parts';

const GLASS = rgb(40, 56, 66), COPPER = rgb(150, 88, 62);

/** Fifteen floors of pale granite: nine strips of glass up the front, two storeys of flat arches under them with copper doors. */
export function stripTower(k: Kit) {
  const A: V2 = [1830.45, 1974.6], B: V2 = [1803.5, 1999.75], C: V2 = [1816.3, 2013.4], D: V2 = [1843.25, 1988.25], H = 51, ST = rgb(160, 155, 148), l = L(ST, 1.15, 0.58), ring = [A, B, C, D];
  for (const f of k.faces(ring)) {
    const W = f.len, front = f.n[0] < 0 && f.n[1] < 0, long = W > 25, n = long ? 9 : 4, s0 = (W - (n - 1) * 3.03) / 2, strips = Array.from({ length: n }, (_, i) => ({ u0: s0 + i * 3.03 - 0.8, u1: s0 + i * 3.03 + 0.8, y0: 9.3, y1: H - 4.2 }));
    // arches: at the ends narrow ones, four broad between
    const arch = front ? [[5.5, 1.6], [10, 4.7], [16, 4.3], [22, 4.3], [27.4, 4.1], [31.6, 1.6]].map(([c, w]) => ({ u0: c - w / 2, u1: c + w / 2, y0: 0, y1: 6.6, w })) : [];
    f.wall('stone', 0, W, -0.6, H, [...strips, ...arch.map((a) => ({ ...a, y0: a.w < 2 ? 2 : 0.05 }))], l);
    for (const s of strips) { f.reveal('stone', s, 0.75, L(shade(ST, 0.92), 0.75, 0.58)); f.glass(s.u0, s.u1, s.y0, s.y1, -0.75, { nu: 1, nv: 24, col: GLASS, line: 0.06 }); k.detail(() => { for (let y = s.y0 + 3.4; y < s.y1; y += 3.45) f.box('metal', s.u0, s.u1, y, y + 0.28, -0.75, -0.6, L(rgb(58, 62, 64))); }); }
    f.box('stone', 0, W, H - 1, H, -0.5, 0.25, L(shade(ST, 0.95), 1.15, 0)); f.box('stone', 0, W, 7.9, 8.2, 0, 0.12, L(shade(ST, 0.94), 1.15, 0));
    if (!front) { if (!long) for (let i = 0; i < 3; i++) f.glass(3 + i * 5, 6 + i * 5, 1.2, 5, 0.02, { nu: 3, nv: 2, col: GLASS, use: 2 }); k.detail(() => { if (long) { f.box('metal', 5, 11, 0, 4, 0, 0.1, L(rgb(140, 142, 142), 0, 0.16)), f.box('metal', 14, 15.1, 0, 2.2, 0, 0.07, L(rgb(96, 98, 98))), f.box('metal', 18, 23, 2, 4, 0, 0.14, L(DARK)), meters(f, 27, 1.1, 3, 0), drain(f, 1, 0, H, 0, rgb(140, 138, 134)), drain(f, W - 1, 0, H, 0, rgb(140, 138, 134)); } f.wash(1, W - 1, 0, 5, 0.05, rgb(76, 68, 54)); }); continue; }
    arch.forEach((a, i) => {
      // the head of each is a shallow bow: two wedges of stone fill its corners
      const m = (a.u0 + a.u1) / 2, q = 0.75; for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const u = (t: number) => m + s * (a.w / 2) * (1 - t * 0.55), y = (t: number) => a.y1 - q * (1 - t) ** 2; f.plate('stone', [[u(j / 3), a.y1], [u((j + 1) / 3), a.y1], [u((j + 1) / 3), y((j + 1) / 3)], [u(j / 3), y(j / 3)]], -0.6, 0, l, l, 'stone'); }
      f.reveal('stone', { ...a, y0: a.w < 2 ? 2 : 0.05 }, 0.6, l);
      if (a.w < 2) { f.glass(a.u0, a.u1, 2, a.y1, -0.55, { nu: 1, nv: 4, col: GLASS }); return; }
      f.glass(a.u0, a.u1, 3.5, a.y1, -0.55, { nu: 3, nv: 2, col: i === 4 ? rgb(72, 104, 74) : GLASS });
      if (i === 1) fitOut(k, f, a.u0, a.u1, 0.05, 3.1, -0.55, ['cafe'], 1200), f.box('metal', a.u0, a.u1, 3, 3.9, -0.55, 0.1, L(rgb(190, 186, 176), 2, 0)), f.letters('gongdeok_seoulcup', m, 3.22, 0.44, { col: rgb(168, 88, 52), d: 0.11, t: 0.06, day: 0.15, night: 1.5 });
      if (i === 2) hall(f, a.u0, a.u1, 0.05, 3.1, { d: -0.55, deep: 8, turn: [m], people: 2, lifts: 2, gates: 0, desk: NaN, floor: rgb(150, 136, 120), wall: rgb(170, 152, 130), ceil: rgb(206, 198, 184), lights: 'discs', col: COPPER, pane: 1.1, seed: 1201 }), f.box('metal', a.u0, a.u1, 3.1, 3.5, -0.55, 0.06, L(COPPER, 1.4, 0));
      if (i === 3) fitOut(k, f, a.u0, a.u1, 0.05, 3.1, -0.55, ['bank'], 1202), f.box('metal', a.u0, a.u1, 3.1, 3.5, -0.55, 0.06, L(COPPER, 1.4, 0)), f.letters('gongdeok_duna', m, 3.6, 0.5, { col: rgb(206, 214, 212), d: 0.02, t: 0.08, day: 0.15, night: 1.6 }), k.detail(() => { for (let t = 0; t <= 4; t++) f.box('metal', a.u0 + (a.w * t) / 4 - 0.05, a.u0 + (a.w * t) / 4 + 0.05, 0, 3.1, -0.6, -0.44, L(COPPER)); });
      if (i === 4) f.box('metal', a.u0, a.u1, 0.05, 3.3, -0.55, -0.3, L(rgb(194, 196, 194), 1.35, 1.1)), f.pic('g_notice', m - 0.8, m + 1, 0.9, 1.9, -0.28, 0.05, 0, 'sign');
      k.detail(() => { f.box('stone', a.u0 - 0.1, a.u1 + 0.1, -0.02, 0.06, -0.5, 0.5, L(rgb(120, 112, 106), 1, 0)); });
    });
    // torch lamps on the piers
    k.detail(() => { for (const u of [7, 13.1, 19, 24.8, 30.1]) f.box('metal', u - 0.05, u + 0.05, 2.1, 2.75, 0.05, 0.2, L(DARK)), f.box('metal', u - 0.35, u + 0.35, 2.75, 2.86, 0, 0.4, L(DARK)), f.box('lamp', u - 0.28, u + 0.28, 2.86, 2.9, 0.04, 0.36, L(rgb(255, 226, 184))), f.wash(u - 0.9, u + 0.9, 2.9, 6.8, 0.02, rgb(120, 98, 66)); camera(f, 13.6, 5.2, 0); });
    paving(k, [f.xz(0, 0.1), f.xz(W, 0.1), f.xz(W, 4.6), f.xz(0, 4.6)], rgb(146, 138, 128), 0.6); k.detail(() => { racks(k, f.xz(5, 3.8), f.xz(14, 3.8), 9), racks(k, f.xz(21, 3.8), f.xz(30, 3.8), 8); for (const u of [1.4, 3.2, 33.6, 35.4]) { const c = f.xz(u, 0.9); k.pine(c[0], 0, c[1], 2.4, 1210 + Math.round(u)); } });
  }
  top(k, ring, H, 1.1, ST), roofKit(new Plan(k, A, B), 6, 30, 3, 15, H - 1.1, 12), k.box('stone', 1823.4, H - 1.1, 1994, 6, 5.6, 5, 0.75, L(ST, 1.15, 0.58));
}

/** One of the pair over the station: bays of green glass in dark frames between corners of beige panels, set-backs at the corners, a dark open crown. */
function obelisk(k: Kit, ring: V2[], H: number, seed: number) {
  const BE = rgb(168, 154, 134), GR = rgb(58, 68, 64), FR = rgb(58, 68, 62), FOOT = 23, n = Math.round((H - 8 - FOOT) / 2.95), h = (H - 8 - FOOT) / n; let z = seed;
  for (const f of k.faces(ring)) {
    const l = f.len, big = l > 9, p = big ? 0.9 : l > 4 ? 0.5 : l; z++;
    if (!big && l < 4) { f.rect('metal', 0, l, 0, H - 8, 0, L(BE, Math.max(1, l / 2), 1.475)); f.rect('metal', 0, l, H - 8, H, 0, L(rgb(70, 76, 74), 1.5, 2.6)); continue; }
    f.glass(p, l - p, FOOT, H - 8, -0.3, { nu: Math.max(1, Math.round((l - 2 * p) / 1.5)), nv: n * 2, col: GR, use: 1, line: 0.04 });
    for (const [a, b] of [[0, p], [l - p, l]]) f.box('metal', a, b, 0, H - 8, -0.3, 0.06, L(BE, 0.9, 1.475));
    // a dark green breast under each floor's glass; a beige post in the longer walls
    for (let j = 0; j <= n; j++) f.rect('metal', p, l - p, FOOT + j * h - 0.42, FOOT + j * h + 0.3, -0.06, L(FR, 1.5, 0)); if (l > 15) for (const u of [l * 0.5]) f.box('metal', u - 0.45, u + 0.45, FOOT, H - 8, -0.3, 0.03, L(BE, 0.9, 1.475));
    k.detail(() => { for (let j = 0; j < n; j += 1) { f.box('metal', p, l - p, FOOT + j * h + 0.3, FOOT + j * h + 0.38, -0.3, 0.02, L(rgb(92, 108, 98))); if (big && (j * 7 + z) % 5 === 0) f.box('metal', p + 1.2, p + 2, FOOT + j * h + 0.5, FOOT + j * h + 1.3, -0.26, -0.06, L(rgb(176, 178, 172))); } });
    // the crown
    f.glass(0.3, l - 0.3, H - 7.4, H - 1.6, -0.5, { nu: Math.max(1, Math.round(l / 1.6)), nv: 3, col: rgb(52, 84, 84) }); f.box('metal', -0.1, l + 0.1, H - 8, H - 7.2, -0.5, 0.3, L(rgb(64, 70, 68))), f.box('metal', -0.2, l + 0.2, H - 1.6, H, -0.6, 0.45, L(rgb(64, 70, 68), 1.6, 0)); for (let u = 0; u <= l; u += Math.max(2, l / Math.round(l / 2.6))) f.box('metal', u - 0.1, u + 0.1, H - 7.2, H - 1.6, -0.5, 0.2, L(rgb(64, 70, 68)));
    // six floors of clinics and schools, shops at the street
    const m = Math.max(1, Math.round(l / 6.4)), w = l / m; f.glass(p, l - p, 5.6, FOOT, -0.3, { nu: Math.max(1, Math.round(l / 1.6)), nv: 10, col: GR }); for (let j = 0; j < 5; j++) f.box('metal', p, l - p, 5.2 + j * 3.6, 6.2 + j * 3.6, -0.3, 0, L(BE, 1.6, 0)); f.box('metal', 0, l, FOOT - 0.5, FOOT + 0.3, -0.3, 0.25, L(BE, 3, 0)); for (let i = 1; i < m; i++) f.box('stone', i * w - 0.4, i * w + 0.4, 0, FOOT, -0.3, 0.1, L(BE, 0.8, 1.2));
    const names = ['gongdeok_dental2', 'gongdeok_ortho', 'gongdeok_hair', 'gongdeok_gg', 'gongdeok_cafe', 'gongdeok_pot'] as const, tr: Trade[] = ['cafe', 'bakery', 'market', 'bank', 'beauty', 'office'];
    for (let i = 0; i < m; i++) { const a = i * w + (i ? 0.4 : p), b = (i + 1) * w - (i < m - 1 ? 0.4 : p), c = (a + b) / 2, q = z * 3 + i; if (b - a < 2) { f.rect('metal', a, b, 0, 5.2, -0.1, L(BE, 1, 1.2)); continue; } if (l > 16 && i === 0) { hall(f, a, b, 0.05, 4.4, { d: -0.8, deep: 7, doors: [c], people: 2, lifts: 2, gates: 0, desk: NaN, floor: rgb(150, 138, 122), wall: rgb(168, 146, 118), ceil: rgb(206, 196, 182), lights: 'discs', col: rgb(80, 74, 64), seed: 1300 + q }); canopy(f, a, b, 4.4, 2.2, rgb(96, 104, 98), { d: 0.1 }); f.letters('gongdeok_obelisk', c, 4.74, 0.46, { col: rgb(222, 212, 188), d: 2.32, t: 0.06, day: 0.15, night: 1.5 }); continue; } if (q % 13 === 0) fitOut(k, f, a, b, 0.05, 4, -0.35, [tr[q % 6]], 1310 + q); else f.glass(a, b, 0.1, 4, -0.35, { nu: 3, nv: 1, col: GR, use: 2 }); f.box('metal', a, b, 4, 5.2, -0.4, 0.15, L([rgb(64, 74, 70), rgb(120, 66, 48), rgb(54, 62, 84), rgb(166, 156, 136)][q % 4], 3, 0)); k.detail(() => { for (let t = 0; t <= 3; t++) f.box('metal', a + ((b - a) * t) / 3 - 0.03, a + ((b - a) * t) / 3 + 0.03, 0, 4, -0.42, -0.28, L(DARK)); f.letters(names[q % 6], c, 4.3, 0.5, { col: rgb(228, 222, 208), d: 0.17, t: 0.07, day: 0.15, night: 1.5, fit: Math.min(b - a - 0.6, 3.2) }); if (q % 2) f.letters(names[q % 3], c, 9.05 + (q % 3) * 3.6, 0.55, { col: rgb(222, 224, 216), d: 0.02, t: 0.06, day: 0.12, night: 1.3, fit: Math.min(b - a - 0.6, 4) }); }); }
    k.detail(() => { if (l > 8) f.wash(0.5, l - 0.5, 5, 0.6, 0.12, rgb(96, 82, 60)); });
  }
  k.cap('conc', ring, H - 2, L(rgb(112, 114, 108))); const c = ring.reduce((a, q) => [a[0] + q[0] / ring.length, a[1] + q[1] / ring.length] as V2, [0, 0] as V2); k.box('conc', c[0], H - 2, c[1], 5, 5, 4, 0.75, L(rgb(160, 156, 146), 1.5, 0)), pad(k, c, 4.4, H + 3.4, 0.75);
}
const O1: V2[] = [[1810.15, 1899.25], [1799.7, 1909], [1795.8, 1904.8], [1782.6, 1904.2], [1760.9, 1924.15], [1746.95, 1909.05], [1768.65, 1889.1], [1769.4, 1875.75], [1765.4, 1871.45], [1775.65, 1861.85], [1779.75, 1865.95], [1790.1, 1866.45], [1789.5, 1878.55], [1794, 1883.55], [1806.75, 1884.4], [1806.35, 1895.2]];
const O2: V2[] = [[1757.3, 1946], [1748.55, 1954.4], [1746.6, 1952.15], [1734.7, 1951.5], [1731, 1947.6], [1729, 1949.25], [1719.15, 1938.45], [1721.2, 1936.45], [1717.05, 1932.6], [1717.65, 1921.4], [1716.25, 1918.45], [1724.65, 1910.6], [1726.45, 1912.5], [1739.05, 1913.2], [1738.45, 1923.55], [1745.75, 1931.3], [1756.1, 1932.05], [1755.45, 1944.1]];
export const obeliskEast = (k: Kit) => {
  obelisk(k, O1, 110, 1);
  // the two low storeys that stand out before its north-east corner (an outline of its own on the map; its looks are a guess from the foot beside it)
  const Q: V2[] = [[1813.2, 1902.45], [1803.05, 1911.65], [1800.2, 1908.8], [1810.3, 1899.4]], BE = rgb(168, 154, 134), GR = rgb(58, 68, 64);
  for (const f of k.faces(Q)) {
    const n = Math.max(1, Math.round(f.len / 4.5)), w = f.len / n; f.box('metal', 0, f.len, 5.9, 6.7, -0.3, 0.12, L(BE, 1.6, 0)); f.box('metal', 0, f.len, 3.6, 4.3, -0.3, 0.06, L(BE, 1.6, 0));
    for (let i = 0; i < n; i++) { f.glass(i * w + 0.35, (i + 1) * w - 0.35, 0.15, 3.6, -0.2, { nu: 3, nv: 1, col: GR, use: 2 }); f.glass(i * w + 0.35, (i + 1) * w - 0.35, 4.3, 5.9, -0.2, { nu: 3, nv: 1, col: GR }); }
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - 0.35), Math.min(f.len, i * w + 0.35), 0, 5.9, -0.3, 0.04, L(BE, 0.8, 1.2));
    k.detail(() => f.wash(0.3, f.len - 0.3, 1.4, 0, 0.1, rgb(96, 82, 60)));
  }
  k.cap('conc', Q, 6.5, L(rgb(112, 114, 108)));
};
export const obeliskWest = (k: Kit) => obelisk(k, O2, 104, 40);

/** The house of local finance: rows of square windows in rose granite; at the foot a floor of glass behind round piers over a long black board with gold letters, hedges in troughs of brown stone. */
export function financeHouse(k: Kit) {
  const A: V2 = [2452.6, 1185.1], B: V2 = [2431.35, 1220.95], C: V2 = [2446.1, 1229.65], D: V2 = [2467.2, 1193.7], ring = [A, B, C, D], H = 68, RO = rgb(148, 128, 120), BR = rgb(84, 64, 56), F0 = 8.3, n = 16, h = (H - 2.2 - F0) / n;
  for (const f of k.faces(ring)) {
    const W = f.len, front = f.n[0] < -0.6, m = Math.round((W - 1.6) / 2.6), w = (W - 1.6) / m, holes = Array.from({ length: m * n }, (_, q) => { const i = q % m, j = Math.floor(q / m), u = 0.8 + i * w + (w - 1.65) / 2; return { u0: u, u1: u + 1.65, y0: F0 + j * h + 0.95, y1: F0 + j * h + 2.95 }; });
    // (glass behind the whole wall, piers and bands of stone over it: the same look for a tenth of the cost)
    f.glass(0.8, W - 0.8, F0 + 0.4, H - 2.2, -0.28, { nu: m * 2, nv: n, col: rgb(52, 62, 76), line: 0.05 }); for (let i = 0; i <= m; i++) { const a = i ? 0.8 + i * w - (w - 1.65) / 2 : 0, b = i < m ? 0.8 + i * w + (w - 1.65) / 2 : W; f.rect('stone', a, b, F0, H, 0, L(RO, 0.95, h / 4)); if (i) k.quad('stone', f.at(a, F0, -0.28), f.at(a, F0, 0), f.at(a, H - 2, 0), f.at(a, H - 2, -0.28), L(shade(RO, 0.9))); if (i < m) k.quad('stone', f.at(b, F0, 0), f.at(b, F0, -0.28), f.at(b, H - 2, -0.28), f.at(b, H - 2, 0), L(shade(RO, 0.9))); } for (let j = 0; j <= n; j++) { const y0 = j ? F0 + (j - 1) * h + 2.95 : F0, y1 = j < n ? F0 + j * h + 0.95 : H; f.rect('stone', 0, W, y0, y1, -0.006, L(RO, 0.825, h / 4)); if (j < n) k.quad('stone', f.at(0.8, y1, 0), f.at(W - 0.8, y1, 0), f.at(W - 0.8, y1, -0.28), f.at(0.8, y1, -0.28), L(shade(RO, 1.05))); }
    k.detail(() => { for (let q = 0; q < holes.length; q += 7) f.box('metal', holes[q].u0, holes[q].u1, holes[q].y0, holes[q].y0 + 0.55, -0.24, -0.16, L(rgb(70, 74, 80))); });
    f.box('stone', 0, W, H - 0.5, H, -0.5, 0.2, L(shade(RO, 0.92), 1.65, 0));
    if (!front) { f.rect('stone', 0, W, -1.4, F0, 0, L(BR, 1, 0.7)); f.glass(2, W - 2, 4.6, 7.4, 0.02, { nu: Math.round(W / 1.5), nv: 1, col: GLASS }); k.detail(() => { if (W > 30) f.box('metal', 4, 10, -0.6, 3.4, 0, 0.1, L(rgb(140, 142, 142), 0, 0.16)), f.box('metal', 13, 14.1, -0.6, 1.7, 0, 0.07, L(rgb(96, 98, 98))), f.box('metal', 18, 23, 1.6, 3.6, 0, 0.14, L(DARK)), meters(f, 28, 1, 3, 0); f.wash(1, W - 1, 0, 4, 0.05, rgb(74, 60, 50)); }); continue; }
    // the foot, 1.1 m over the pavement: the doors stand back behind piers of brown stone
    const G = 1.05, q = Math.round(W / 8), b = W / q; f.box('stone', 0, W, -0.6, G, -3.4, 0.4, L(BR, 1.2, 0.5)); for (let i = 0; i <= q; i++) { const u = Math.min(W - 0.6, Math.max(0.6, i * b)), c = f.xz(u, -0.5); k.tube('stone', c[0], c[1], 0.55, G, F0, L(shade(BR, 1.35), 0.6, 1.5), 16); }
    f.box('metal', 0, W, 4.6, 6.1, -0.9, 0.7, L(rgb(32, 33, 36), 3, 0)); f.glass(0, W, 6.1, F0, -1, { nu: Math.round(W / 1.4), nv: 1, col: GLASS }); f.box('stone', 0, W, F0 - 0.3, F0, -1, 0.15, L(rgb(70, 52, 46), 1.65, 0)); k.quad('stone', f.at(W, 4.6, -3), f.at(0, 4.6, -3), f.at(0, 4.6, 0.7), f.at(W, 4.6, 0.7), L(rgb(60, 58, 56), 1.2, 1.2));
    for (let i = 0; i < q; i++) { const a = i * b + 0.1, c = (i + 1) * b - 0.1, m2 = (a + c) / 2; if (i === 1) hall(f, a, c, G, 4.6, { d: -2.6, deep: 8, turn: [m2], people: 3, lifts: 3, gates: 0, desk: NaN, floor: rgb(140, 118, 104), wall: rgb(156, 128, 108), ceil: rgb(206, 196, 184), lights: 'discs', col: rgb(60, 54, 50), seed: 1400 }); else if (i === q - 2) fitOut(k, f, a, c, G, 4.6, -2.6, ['bank'], 1402), k.detail(() => { f.box('metal', a + 0.3, a + 1, G, G + 2.2, -2.4, -2.2, L(rgb(44, 66, 116))), f.box('metal', a + 1.3, a + 2.9, G, G + 2, -2.5, -2.4, L(rgb(62, 104, 80))); }); else f.glass(a, c, G, 4.6, -2.6, { nu: 5, nv: 2, col: GLASS, use: i % 2 ? 0 : 2 }); k.detail(() => { if (i !== 1) for (let t = 0; t <= 4; t++) f.box('metal', a + ((c - a) * t) / 4 - 0.03, a + ((c - a) * t) / 4 + 0.03, G, 4.6, -2.68, -2.5, L(DARK)); }); }
    const gold = rgb(206, 168, 88); f.letters('gongdeok_finance', b * 1.1, 5.1, 0.7, { col: gold, d: 0.72, t: 0.08, day: 0.15, night: 1.5 }), f.letters('gongdeok_mutual', b * 2.7, 5.1, 0.7, { col: gold, d: 0.72, t: 0.08, day: 0.15, night: 1.5 }), f.letters('gongdeok_duna', W - b * 1.5, 5.1, 0.7, { col: rgb(222, 224, 220), d: 0.72, t: 0.08, day: 0.15, night: 1.6 });
    // steps before both doors, troughs of brown stone with clipped hedges in two heights, round lamps on them
    for (const c of [b * 1.5, W - b * 1.5]) for (let j = 0; j < 6; j++) f.box('stone', c - 3.6, c + 3.6, -0.5, G - (j + 1) * 0.15, 0.4 + j * 0.34, 0.74 + j * 0.34, L(shade(BR, 1.4 + (j % 2) * 0.08), 1.5, 0)); for (const [a, c] of [[0.2, b * 1.5 - 3.9], [b * 1.5 + 3.9, W - b * 1.5 - 3.9], [W - b * 1.5 + 3.9, W - 0.2]]) if (c - a > 1.4) { f.box('stone', a, c, -0.5, 0.95, 0.4, 2.5, L(BR, 1.2, 0.5)); k.detail(() => { hedge(k, f, a + 0.2, c - 0.2, 0.5, 1.4, L(BR), 1410 + Math.round(a), 1.25, 0.6), hedge(k, f, a + 0.2, c - 0.2, 1.5, 2.4, L(BR), 1430 + Math.round(a), 0.8, 0.5); const p = f.xz((a + c) / 2, 1.5); k.tube('metal', p[0], p[1], 0.05, 0.9, 3.5, L(STEEL), 8); k.tube('face', p[0], p[1], 0.2, 3.5, 3.85, { col: rgb(255, 236, 206), aux: [0.12, 1.6, 0] }, 12); }); }
    k.detail(() => { f.wash(0.5, W - 0.5, F0, F0 + 6, 0.04, rgb(84, 64, 50)); camera(f, b * 2, 4.2, 0.5); });
  }
  top(k, ring, H, 1.2, RO), roofKit(new Plan(k, A, B), 6, 34, 3, 14, H - 1.2, 21);
}

/** The chemist's corner: five floors of beige tiles with round ends and bands of brown glass, a foot of rose granite, boards in sea green; air machines and crates along the lane. */
export function chemist(k: Kit) {
  const P: V2[] = [[1769.9, 1197.2], [1751.1, 1187], [1750.35, 1186.3], [1750.15, 1185.3], [1750.5, 1184.4], [1756.5, 1173.9], [1757.4, 1173.4], [1764.65, 1177.4], [1763.15, 1180.3], [1765.2, 1181.6], [1764, 1184.25], [1769.7, 1187.2], [1772.25, 1193.4]], TI = rgb(178, 160, 140), GR = rgb(142, 120, 112), H = 18.2, SEA = rgb(50, 128, 132), GL = rgb(50, 44, 44);
  for (const f of k.faces(P)) {
    const l = f.len, road = f.n[1] > 0.6 && l > 15, lane = f.n[0] < -0.6 && l > 9, bow = l < 1.4 && f.a[0] < 1752;
    f.rect('stone', 0, l, -0.4, 4.1, 0, L(GR, 1.25, 0.95));
    for (let j = 0; j < 4; j++) { const y = 4.1 + j * 3.45; f.rect('stone', 0, l, y, y + 1.15, 0, L(TI, 0.3, 0.3)); if (road || lane || bow) { f.glass(0, l, y + 1.15, y + 2.75, -0.14, { nu: Math.max(1, Math.round(l / 1.6)), nv: 1, col: GL, line: 0.06 }); k.detail(() => { if (!bow) for (let u = 2.2; u < l - 1; u += 3.2) f.box('stone', u, u + 0.24, y + 1.15, y + 2.75, -0.14, 0, L(TI, 0.24, 0.3)); f.box('stone', 0, l, y + 1.05, y + 1.15, -0.1, 0.05, L(shade(TI, 0.86), 0.6, 0)); }); } else { f.rect('stone', 0, l, y + 1.15, y + 2.75, 0, L(TI, 0.3, 0.3)); if (l > 4) f.glass(1, l - 1, y + 1.3, y + 2.5, 0.02, { nu: 2, nv: 1, col: GL }); } f.rect('stone', 0, l, y + 2.75, y + 3.45, 0, L(TI, 0.3, 0.3)); }
    f.box('stone', 0, l, H - 0.4, H, -0.25, 0.08, L(shade(TI, 0.9), 0.6, 0));
    if (road) {
      // (its a is the corner by the lane) the chemist, a café with a dark deck, shops and the stair
      const bays: [number, number, Trade | null, string | null, V2, [number, number, number]][] = [[0.6, 6.2, 'beauty', 'gongdeok_saebom', [3.7, 5.9], SEA], [6.5, 10.6, 'cafe', 'gongdeok_cafe', [3.3, 4.7], rgb(74, 138, 140)], [11, 15.2, 'clothes', 'gongdeok_hair', [3.3, 4.5], rgb(168, 158, 160)], [17, 21, 'market', 'gongdeok_pot', [3.3, 4.5], rgb(54, 92, 78)]];
      for (const [a, b, t, nm, [y0, y1], c] of bays) { const m = (a + b) / 2; f.box('stone', a, b, 0, 3.1, -0.06, 0.005, L(DARK)); if (t) fitOut(k, f, a, b, 0.05, 3.1, 0.03, [t], 1500 + Math.round(a)); f.box('metal', a - 0.3, b + 0.2, y0, y1, 0, 0.35, L(c, 3, 0)); if (nm) f.letters(nm as never, m, y0 + (y1 - y0) * 0.36, (y1 - y0) * 0.42, { col: rgb(226, 222, 206), d: 0.37, t: 0.07, day: 0.18, night: 1.6, fit: Math.min((b - a) * 0.8, 4.2) }); k.detail(() => { for (let u = 0; u <= 3; u++) f.box('metal', a + ((b - a) * u) / 3 - 0.04, a + ((b - a) * u) / 3 + 0.04, 0, 3.1, 0, 0.1, L(rgb(150, 152, 150))); f.box('metal', a, b, 2.5, 2.58, 0, 0.1, L(rgb(150, 152, 150))); f.wash(a, b, 3.1, 0.3, 0.06, rgb(110, 104, 90)); }); }
      f.letters('gongdeok_med', 2, 1.15, 1, { col: rgb(176, 52, 60), d: 0.05, t: 0.05, day: 0.2, night: 1.6 }); hall(f, 15.5, 16.8, 0.05, 2.6, { d: 0.02, deep: 4, doors: [16.15], lifts: 0, gates: 0, desk: NaN, people: 0, floor: rgb(130, 120, 112), wall: rgb(170, 160, 148), ceil: rgb(206, 200, 190), lights: 'discs', col: rgb(120, 122, 122), pane: 1.3, seed: 1520 });
      k.detail(() => { f.box('metal', 6.6, 10.6, 0, 0.3, 0.1, 2.3, L(rgb(58, 56, 56), 0.14, 0)); for (const u of [6.7, 8.6, 10.5]) f.box('metal', u - 0.03, u + 0.03, 0.3, 1.2, 2.2, 2.26, L(DARK)); f.box('metal', 6.7, 10.5, 1.15, 1.2, 2.2, 2.26, L(DARK)); f.letters('gongdeok_ortho', 6, 9.55, 0.75, { col: rgb(206, 204, 198), d: 0.02, t: 0.05, day: 0.12, night: 1.3 }), f.letters('gongdeok_dental2', 6, 13, 0.75, { col: rgb(206, 204, 198), d: 0.02, t: 0.05, day: 0.12, night: 1.3 }); f.box('metal', l - 1.6, l - 0.7, 6, 14, 0.5, 0.75, L(rgb(140, 58, 76))); new Face(k, f.xz(l - 1.6, 0.76), f.xz(l - 0.7, 0.76)).letters('gongdeok_hair', 0.45, 12.6, 0.62, { col: rgb(228, 220, 214), d: 0.01, t: 0.04, day: 0.15, night: 1.5, down: 1.05 }); const c = f.xz(4, 2.6); guest(k, c[0], 0.02, c[1], 2, false, rgb(40, 42, 46), rgb(26, 22, 20), 0.3); const d = f.xz(13, 3); guest(k, d[0], 0.02, d[1], 5, false, rgb(130, 116, 104), rgb(26, 22, 20), 0.3); });
      paving(k, [f.xz(-0.4, 0.05), f.xz(l, 0.05), f.xz(l, 2.9), f.xz(-0.4, 2.9)], rgb(132, 96, 84), 0.22);
    }
    if (lane) k.detail(() => {
      // the lane: the board round the corner, a window with the sign of the trade, four air machines on a ledge, chairs stacked, crates
      f.box('metal', l - 5.6, l + 0.1, 3.5, 5.7, 0, 0.35, L(SEA, 3, 0)), f.letters('gongdeok_saebom', l - 2.4, 4.2, 0.95, { col: rgb(226, 222, 206), d: 0.37, t: 0.07, day: 0.18, night: 1.6, fit: 3.7 }); f.glass(l - 2.6, l - 0.5, 1.2, 2.8, 0.03, { nu: 2, nv: 1, col: rgb(70, 104, 96), use: 2 }), f.letters('gongdeok_med', l - 1.5, 1.6, 0.85, { col: rgb(176, 52, 60), d: 0.06, t: 0.04, day: 0.2, night: 1.6 }); f.box('stone', l - 7, l - 2.8, 0, 0.45, 0, 0.9, L(GR, 1, 0)); for (const u of [l - 6.2, l - 4.6, l - 3.4]) condenser(f, u, 0.45, 0.1, false, false); condenser(f, l - 1.4, 0.1, 0.1); meters(f, 1.6, 1.2, 3, 0), drain(f, 3, 0, H, 0, rgb(150, 142, 132)); for (let i = 0; i < 4; i++) f.box('metal', l - 8.4, l - 7.9, 0.4 + i * 0.1, 0.45 + i * 0.1, 0.3, 0.8, L(rgb(168, 70, 82)), true); f.box('metal', 4.4, 5.3, 0, 0.9, 0.1, 0.7, L(rgb(60, 72, 74))); f.box('metal', 0.4, 1.2, 0, 2.1, 0, 0.06, L(rgb(110, 104, 98)));
    });
  }
  k.cap('conc', P, H - 0.5, L(rgb(96, 120, 96))), k.cap('stone', P, H, L(TI), false, [inset(P, 0.24)]); k.box('conc', 1760, H - 0.5, 1183, 2.4, 2.8, 2, -0.45, L(rgb(160, 150, 138), 0.3, 0.3)); k.detail(() => { k.tube('metal', 1766, 1191, 0.9, H - 0.5, H + 1.1, L(rgb(92, 120, 150)), 14), k.box('metal', 1758, H - 0.5, 1188, 0.5, 0.9, 0.4, -0.5, L(rgb(190, 190, 184))); });
  k.detail(() => { bench(k, [1762, 1196.6], [1763.6, 1197.4], { wood: true }); post(k, 1757, 1193.6, 5.4, 0.5); });
}
