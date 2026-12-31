// 은평: the shopping mall of 구파발.
import { Face, rgb, rng, shade, type Hole, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { DARK, L, roofGear } from './parts';

/**
 * A white box 62 m along the street and 49 m high, a round glass tower in a lattice of leaning brass fins at its north-east corner,
 * a wall of glass beside white panels, a band of brown louvres under the parapet to the north and a rounded far end; south of it
 * the lower half with a brown wave over glass and brass portals. The north-east views are measured from two photographs of the
 * same corner (height from the map); the west and south sides have no photograph and are plain panels.
 */
export function mall(k: Kit) {
  const H = 48.8, HW = 32, wh = rgb(150, 151, 154), W = L(wh, 1.5, 0.9), IN = L(shade(wh, 0.6)), gl = rgb(92, 116, 126), brass = rgb(112, 101, 72), BR = L(brass), brown = rgb(92, 78, 68), R = rng(1050);
  const north: V2[] = [[-689.6, -8988.8], [-699.4, -8981.4], [-707.6, -8972.05], [-713, -8964.4], [-715.8, -8957.3], [-715.25, -8934.9], [-710.9, -8910.75]];
  const box: V2[] = [[-630.15, -8992.6], ...north, [-641.15, -8910.85], [-624.5, -8924.1]];
  const e = new Face(k, [-624.5, -8924.1], [-630.15, -8992.6]), n = new Face(k, [-630.15, -8992.6], [-689.6, -8988.8]), E = e.len, U = (m: number) => E - m;
  /** Panels a shade off here and there, as the real ones. */
  const flecks = (f: Face, u0: number, u1: number, y0: number, y1: number, c: number, d = 0.012) => { for (let i = 0; i < c; i++) { const u = u0 + R() * (u1 - u0 - 0.8), y = y0 + R() * (y1 - y0 - 2.4); f.rect('metal', u, u + 0.75, y, y + 2.3, d, L(shade(wh, R() < 0.5 ? 0.74 : 0.86))); } };
  // east: white frame and head, glass, white field with its rim, brass portal
  const glassy: Hole = { u0: U(56), u1: U(29), y0: 0.1, y1: 41.3 }, band: Hole = { u0: U(29), u1: E, y0: 38.2, y1: 41.3 }, foot: Hole = { u0: U(29), u1: U(17.4), y0: 0.1, y1: 4.7 }, gate: Hole = { u0: U(17), u1: U(9.4), y0: 0, y1: 14.6 }, under: Hole = { u0: U(8.4), u1: E, y0: 0, y1: 4.7 };
  e.wall('metal', 0, E, 0, H, [glassy, band, foot, gate, under], W);
  e.reveal('metal', glassy, 0.5, IN), e.reveal('metal', band, 0.5, IN);
  e.glass(glassy.u0, glassy.u1, 5.2, 41.3, -0.45, { nu: 15, nv: 14, col: gl, line: 0.03, use: 0 });
  e.glass(band.u0, band.u1, band.y0, band.y1, -0.45, { nu: 24, nv: 2, col: gl, line: 0.03, use: 0 });
  e.rect('conc', glassy.u0, foot.u1, 4.7, 5.2, -0.3, L(DARK));
  k.detail(() => fitOut(k, e, glassy.u0, glassy.u1, 0.1, 4.7, -0.45, ['clothes', 'cafe', 'shoes', 'beauty'], 105));
  e.glass(foot.u0, foot.u1, 0.1, 4.7, -0.45, { nu: 10, nv: 2, col: rgb(56, 76, 82), line: 0.04, use: 2 });
  flecks(e, U(29), U(18), 15, 37, 7), flecks(e, U(15), U(9), 16, 37, 5);
  k.detail(() => e.frame({ u0: U(27), u1: U(19.8), y0: 14.8, y1: 28 }, 0, 0.22, 0.14, L(rgb(122, 124, 128))));
  // the portal: brass frame out of the wall, glass in it, doors
  for (const [a, b, y0, y1] of [[gate.u0, gate.u0 + 0.7, 0, 14.6], [gate.u1 - 0.7, gate.u1, 0, 14.6], [gate.u0 + 0.7, gate.u1 - 0.7, 13.7, 14.6]] as const) e.box('metal', a, b, y0, y1, -1, 1.2, BR);
  e.glass(gate.u0 + 0.7, gate.u1 - 0.7, 3.4, 13.7, -0.7, { nu: 4, nv: 5, col: rgb(72, 98, 98), line: 0.05, use: 2 });
  e.glass(gate.u0 + 0.7, gate.u1 - 0.7, 0.05, 3.1, -1, { nu: 6, nv: 1, col: rgb(60, 66, 66), line: 0.07, use: 3 });
  e.rect('metal', gate.u0 + 0.7, gate.u1 - 0.7, 3.1, 3.4, -0.68, BR);
  // grey louvres between portal and tower
  const louvre = (f: Face, u0: number, u1: number, y0: number, y1: number, c = rgb(104, 106, 110)) => {
    f.rect('metal', u0, u1, y0, y1, 0.02, L(shade(c, 0.45)));
    k.detail(() => { const m = Math.round((y1 - y0) / 0.3); for (let i = 0; i < m; i++) f.rect('metal', u0, u1, y0 + (i * (y1 - y0)) / m, y0 + ((i + 0.6) * (y1 - y0)) / m, 0.05, L(c)); });
  };
  louvre(e, U(8.8), U(7), 4.7, 34);
  // north: glass band, brown louvres, grilles, a poster of plain colours, a box of dark glass running round the end
  const nb: Hole = { u0: 0, u1: 14.5, y0: 38.2, y1: 41.3 }, open: Hole = { u0: 0, u1: 26, y0: 0, y1: 4.7 };
  n.wall('metal', 0, n.len, 0, H, [nb, open], W);
  n.reveal('metal', nb, 0.5, IN);
  n.glass(nb.u0, nb.u1, nb.y0, nb.y1, -0.45, { nu: 12, nv: 2, col: gl, line: 0.03, use: 0 });
  const curve = north.slice(0, -1).map((p, i) => new Face(k, p, north[i + 1])), slats = (f: Face, u0: number, u1: number) => {
    f.rect('metal', u0, u1, 33.6, 41.2, 0.03, L(shade(brown, 0.55)));
    k.detail(() => { const m = Math.round((u1 - u0) / 0.75); for (let i = 0; i < m; i++) f.box('metal', u0 + (i * (u1 - u0)) / m, u0 + ((i + 0.6) * (u1 - u0)) / m, 33.6, 41.2, 0.03, 0.28, L(brown)); });
  };
  slats(n, 14.9, n.len), slats(curve[0], 0, curve[0].len);
  for (const [a, b] of [[29.4, 31], [22.6, 23.9], [15.9, 18.6], [6.7, 10.1]]) louvre(n, 10.6, 15.2, a, b);
  flecks(n, 16, n.len, 26, 33, 7), flecks(n, 7, 18, 6, 30, 5), flecks(n, 20, n.len, 5, 12, 6);
  for (const u of [35.5, 37.2, 38.9]) n.rect('metal', u, u + 0.6, 26.5, 30, 0.015, L(rgb(60, 62, 66)));
  n.box('metal', 19.5, 29, 13.3, 24.6, 0, 0.16, L(rgb(120, 122, 126)));
  n.rect('metal', 19.7, 28.8, 13.5, 24.4, 0.17, L(rgb(108, 152, 160)));
  n.plate('metal', [[19.7, 13.5], [28.8, 13.5], [28.8, 17], [24, 18.6], [19.7, 15.8]], 0.17, 0.18, L(rgb(70, 116, 134)));
  n.letters('eunpyeong_open', 24.2, 20.4, 2.1, { col: rgb(144, 62, 58), d: 0.18, t: 0.02, day: 0.02, night: 0.3, fit: 7.4 });
  const dark = (f: Face, u0: number, u1: number) => {
    f.box('metal', u0, u1, 13.2, 24.5, 0, 0.3, L(rgb(46, 50, 58)));
    f.glass(u0, u1, 13.4, 24.3, 0.31, { nu: Math.max(2, Math.round((u1 - u0) / 1.5)), nv: 6, col: rgb(30, 40, 54), line: 0.02, use: 0 });
    for (const y of [15.6, 17.8, 20, 22.2]) f.rect('metal', u0, u1, y - 0.06, y + 0.06, 0.33, L(rgb(120, 128, 138)));
  };
  dark(n, 30.4, n.len), dark(curve[0], 0, curve[0].len), dark(curve[1], 0, curve[1].len), dark(curve[2], 0, curve[2].len * 0.6);
  curve.forEach((f, i) => {
    // the parapet at the round end is cut by long slots
    const s: Hole[] = i < 3 ? [{ u0: 1.2, u1: f.len, y0: 42.4, y1: 44 }, { u0: 0.4, u1: f.len, y0: 45, y1: 46.6 }] : [];
    f.wall('metal', 0, f.len, 0, H, s, W);
    for (const h of s) f.reveal('metal', h, 0.4, W);
    if (i > 2) flecks(f, 0.5, f.len, 8, 44, Math.round(f.len / 3));
    if (i > 2) for (let y = 1; y < 2; y++) f.glass(1, f.len - 1, 0.1, 4.2, 0.02, { nu: Math.round(f.len / 1.6), nv: 1, col: rgb(50, 60, 64), line: 0.05, use: 2 });
  });
  // the back to the lower half
  for (const [a, b] of [[north[6], box[8]], [box[8], box[9]]] as [V2, V2][]) { const f = new Face(k, a, b); f.rect('metal', 0, f.len, HW - 2, H, 0, W); f.rect('metal', 0, f.len, 0, HW - 2, 0, W); }
  k.roof('metal', box, H, 1.6, 0.5, W);
  // the round tower
  const c: V2 = [e.xz(E - 2.4, -2.2)[0] - 1.2, e.xz(E - 2.4, -2.2)[1]], rad = 6.3, m = 28, P = (i: number, r = rad): V2 => [c[0] + Math.cos((i / m) * 6.2832) * r, c[1] + Math.sin((i / m) * 6.2832) * r], Y0 = 4.7, Y1 = 36.6;
  const rings = 9;
  for (let i = 0; i < m; i++) {
    const f = new Face(k, P(i + 1), P(i));
    for (let j = 0; j < rings; j++) { const y = Y0 + ((Y1 - Y0) * j) / rings; f.glass(0, f.len, y, y + (Y1 - Y0) / rings, 0, { nu: 1, nv: 1, col: [rgb(82, 106, 104), rgb(92, 116, 126), rgb(70, 96, 114)][(j * 2) % 3], line: 0.03, use: 2 }); }
    // brass fins, leaning one way and the other
    const q = (a: number, y: number): [number, number, number] => [c[0] + Math.cos((a / m) * 6.2832) * (rad + 0.26), y, c[1] + Math.sin((a / m) * 6.2832) * (rad + 0.26)];
    const half = 0, put = (j: number, lean: number) => { const t0 = j / 6, t1 = (j + 1) / 6; k.bar('metal', q(i + half + lean * (t0 - 0.5), Y0 + (Y1 - Y0) * t0), q(i + half + lean * (t1 - 0.5), Y0 + (Y1 - Y0) * t1), 0.1, 0.3, L(shade(brass, 1.1)), [Math.cos((i / m) * 6.2832), 0, Math.sin((i / m) * 6.2832)]); };
    for (let j = 0; j < 6; j++) put(j, 1.7), put(j, i % 2 ? -1.7 : 0.6);
  }
  const disc = Array.from({ length: m }, (_, i) => P(i));
  k.cap('metal', disc, Y1, L(rgb(120, 134, 138))), k.cap('metal', disc, Y0, W, true);
  k.ring('metal', disc.map((_, i) => P(i, rad + 0.05)), Y0 - 0.25, Y0 + 0.1, W);
  // under it: white piers inside the outline, a dark way in
  for (const [a, b] of [[E - 8, 0], [E - 1, 0], [E - 4.5, -4]] as V2[]) { const p = e.xz(a, b - 0.8); k.box('metal', p[0], 0, p[1], 0.7, 4.7, 0.7, 0, W); }
  for (const [f, u0, u1] of [[e, E - 8.4, E], [n, 0, 26]] as [Face, number, number][]) f.rect('metal', u0, u1, 0, 4.7, -7, L(rgb(108, 106, 102), 1.2, 1.2)), k.quad('metal', f.at(u0, 4.7, -7), f.at(u1, 4.7, -7), f.at(u1, 4.7, 0), f.at(u0, 4.7, 0), L(rgb(120, 120, 118)));
  for (let u = 6; u < 26; u += 6.4) n.box('metal', u, u + 1, 0, 4.7, -1.2, -0.05, W, true);
  // the name
  e.letters('eunpyeong_latte', U(13), 44.4, 2.5, { col: rgb(128, 40, 56), d: 0.05, t: 0.3, day: 0.1, night: 1.2, fit: 15.5 });
  e.letters('eunpyeong_latte_ko', U(13), 42.4, 1.15, { col: rgb(128, 40, 56), d: 0.05, t: 0.2, day: 0.1, night: 1.1 });
  // the lower half: white, a brown wave over glass, brass portals
  const s: V2[] = [[-641.15, -8910.85], [-710.9, -8910.75], [-702.0, -8738.3], [-628.85, -8741.55]], ew = new Face(k, s[3], s[0]), Lw = ew.len;
  const gates = [0.12, 0.33, 0.55, 0.78].map((t) => ({ u0: Lw * t - 4, u1: Lw * t + 4, y0: 0, y1: 11 }));
  ew.wall('metal', 0, Lw, 0, 17, gates, W);
  for (const h of gates) {
    for (const [a, b, y0, y1] of [[h.u0, h.u0 + 0.6, 0, 11], [h.u1 - 0.6, h.u1, 0, 11], [h.u0 + 0.6, h.u1 - 0.6, 10.2, 11]] as const) ew.box('metal', a, b, y0, y1, -0.8, 0.9, BR);
    ew.glass(h.u0 + 0.6, h.u1 - 0.6, 0.05, 10.2, -0.6, { nu: 5, nv: 5, col: rgb(72, 92, 92), line: 0.05, use: 2 });
  }
  gates.slice(1).forEach((h, i) => { const a = gates[i].u1 + 3, b = h.u0 - 3; ew.box('metal', a, b, 0, 4.2, 0, 0.02, L(DARK)); ew.glass(a, b, 0.1, 4, 0.03, { nu: Math.round((b - a) / 1.7), nv: 1, col: rgb(54, 66, 70), line: 0.05, use: 2 }); });
  flecks(ew, 2, Lw - 2, 12, 16.8, 12);
  const wave = (u: number) => 20 + 5.5 / (1 + Math.exp((u - Lw * 0.62) / 5)) - 4.5 / (1 + Math.exp((u - Lw * 0.2) / 6)), M = 48;
  ew.glass(0, Lw, 17, 26.5, -0.6, { nu: 90, nv: 5, col: gl, line: 0.03, use: 0 });
  for (let i = 0; i < M; i++) {
    const a = (Lw * i) / M, b = (Lw * (i + 1)) / M, ya = wave(a), yb = wave(b);
    k.quad('metal', ew.at(a, ya), ew.at(b, yb), ew.at(b, HW), ew.at(a, HW), L(brown, 0.6, 0), [[a, ya], [b, yb], [b, HW], [a, HW]]);
    k.quad('metal', ew.at(a, ya, -0.6), ew.at(b, yb, -0.6), ew.at(b, yb, 0), ew.at(a, ya, 0), L(shade(brown, 0.6)));
    ew.rect('metal', a, b, 17, 17.6 + 1.6 * Math.max(0, Math.sin((i / M) * 9)), -0.05, W);
  }
  for (const [a, b] of [[s[2], s[3]], [s[1], s[2]]] as [V2, V2][]) {
    const f = new Face(k, a, b);
    f.rect('metal', 0, f.len, 0, HW, 0, W);
    flecks(f, 1, f.len, 7, HW - 2, Math.round(f.len / 5));
    f.box('metal', 2, f.len - 2, 0, 5, 0, 0.02, L(DARK));
    f.glass(2, f.len - 2, 0.1, 4.8, 0.03, { nu: Math.round(f.len / 2), nv: 1, col: rgb(54, 66, 70), line: 0.05, use: 2 });
  }
  k.roof('metal', s, HW, 1.4, 0.4, W);
  for (const u of [30, 75, 125]) roofGear(k, ew, u, -34, HW - 1.4, 5);
  roofGear(k, e, 30, -40, H - 1.6, 6);
}
