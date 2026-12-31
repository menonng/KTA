// 영등포·문래·당산·대림: the department store before the tracks of 영등포역 (docs/districts/ydp.md).
import { Face, inset, rgb, rng, shade, type Hole, type Kit, type V2 } from '../../kit';
import { plant } from '../../station';
import { fitOut } from '../../trades';
import { banner, bend, DARK, G, L, PALE, ROOF, run, STEEL } from './parts';

/**
 * Two slabs of pale stone on tall posts with a wall of dark glass between, bands of green glass standing out of them two floors
 * apart and slits staggered over the rest; a block of fritted glass at the east end, its foot cut in a wave; the older wing, all
 * glass, further back. Laid out on two photographs from opposite sides by the map's front (they agree within 0.5 m); the heights
 * hang on the front's length and may be 10 % out.
 * The station's own plan (data/stations) keeps the ground below the posts, the way through to exit 3 and all over the tracks.
 */
export function railStore(k: Kit) {
  const st = rgb(192, 182, 168), S = L(st, 1.3, 0.65, 2), IN = L(shade(st, 0.55)), gl = rgb(122, 142, 136), dk = rgb(78, 92, 94), fr = L(rgb(70, 78, 78)), so = 6, mid = L(rgb(150, 158, 156));
  const P0: V2 = [-1588.1, 4516.7], P1: V2 = [-1622.1, 4534.4], Q0: V2 = [-1629.9, 4545.2], Q1: V2 = [-1661.2, 4562.3], C: V2 = [-1561, 4509.3], G0: V2 = [-1585.3, 4521.6];
  const a = new Face(k, P0, P1), b = new Face(k, Q0, Q1), HA = 43, HB = 46;
  /** A slit in the stone. */
  const slit = (f: Face, u: number, y0: number, y1: number): Hole => ({ u0: u - 0.32, u1: u + 0.32, y0, y1 });
  const wall = (f: Face, y0: number, y1: number, H: Hole[]) => {
    f.wall('stone', 0, f.len, y0, y1, H, S);
    for (const h of H) f.reveal('stone', h, 0.35, IN), f.glass(h.u0, h.u1, h.y0, h.y1, -0.35, { nu: 1, nv: 2, col: dk, line: 0.05, dark: true, use: 0 });
  };
  /** A band of green glass standing out of the wall. */
  const band = (f: Face, u0: number, u1: number, y0: number, y1: number, out = 0.75) => {
    const g = f.part(u0, u1, out);
    f.box('metal', u0, u1, y0, y0 + 0.25, 0, out, fr, true), f.box('metal', u0, u1, y1 - 0.2, y1, 0, out, fr, true);
    for (const q of [g, new Face(k, f.xz(u0), f.xz(u0, out)), new Face(k, f.xz(u1, out), f.xz(u1))]) q.glass(0, q.len, y0 + 0.25, y1 - 0.2, 0, { nu: Math.max(1, Math.round(q.len / 0.95)), nv: 1, col: gl, line: 0.04, dark: false, use: 2 });
    k.detail(() => { for (let u = 0; u <= g.len + 0.01; u += g.len / Math.round(g.len / 1.9)) g.box('metal', u - 0.04, u + 0.04, y0 + 0.2, y1 - 0.15, 0, 0.12, fr); });
  };
  // --- the first slab: bands over its east half, wrapped short of the round corner; slits by twos
  const ab = [6.6, 15.2, 23.4, 31.8], ac = [27.5, 35.7], ad = [2.7, 11, 19.2, 27.5, 35.6];
  wall(a, so, HA, [...ab.flatMap((u) => [[30.4, 34.2], [23, 26.3], [16.2, 19.4], [9.7, 12.6]].map(([y0, y1]) => slit(a, u, y0, y1))), ...ac.flatMap((u) => [[26.3, 30.3], [19.4, 22.9], [12.7, 16.1]].map(([y0, y1]) => slit(a, u, y0, y1))), ...ad.map((u) => slit(a, u, 6.9, 9.6))]);
  for (const [y0, y1] of [[34.2, 38.4], [26.3, 30.3], [19.4, 22.9], [12.6, 16.2]]) band(a, 2.4, 22.8, y0, y1);
  band(a, 26.8, a.len, 34.2, 38.2, 0.15);
  const ra = run(k, bend(G0, [-1590.6 + 6.6, 4514.6], P0, 7));
  for (const f of ra) f.rect('stone', 0, f.len, so, HA, 0, S);
  const ae = new Face(k, P1, a.xz(a.len, -5));
  ae.rect('stone', 0, ae.len, 0, HA, 0, S);
  a.letters('ydp_lat', 9.6, 39.4, 1.9, { col: rgb(74, 78, 90), side: rgb(46, 48, 56), t: 0.25, day: 0.04, night: 1.4 });
  a.letters('ydp_lat_s', 16.4, 39.7, 1.05, { col: rgb(74, 78, 90), side: rgb(46, 48, 56), t: 0.2, day: 0.04, night: 1.4 });
  // --- the wall of dark glass between, its foot cut aslant
  const n0 = a.xz(a.len, -4.4), n = new Face(k, n0, b.xz(-0.02, -0.5));
  n.glass(0, n.len, 9.4, HA - 0.8, 0, { nu: 4, nv: 9, col: dk, line: 0.09, dark: true, use: 2 });
  n.glass(0, n.len * 0.5, 0.2, 9.4, -0.3, { nu: 2, nv: 3, col: dk, line: 0.09, dark: true, use: 2 });
  n.rect('stone', n.len * 0.5, n.len, so, 9.4, 0.05, S), n.box('stone', 0, n.len, 9.2, 9.6, -0.4, 0.25, S);
  k.detail(() => { for (let i = 0; i <= 4; i++) n.box('metal', (n.len * i) / 4 - 0.06, (n.len * i) / 4 + 0.06, 9.4, HA - 0.8, 0, 0.16, mid); for (let j = 0; j < 8; j++) n.box('metal', 0, n.len, 9.4 + j * 4.1 - 0.06, 9.4 + j * 4.1 + 0.06, 0, 0.12, mid); });
  n.rect('stone', -1.5, n.len, HA - 0.8, HB, 0.1, S);
  // --- the second slab, over the way into the station
  const bb = [22, 29.5], be = [[34.5, 38], [27, 30.2], [19.6, 22.8], [13, 16], [7.4, 10]];
  wall(b, so, HB, [...bb.flatMap((u) => [[30.2, 34.7], [23, 26.5], [16.2, 19.7], [9.8, 13]].map(([y0, y1]) => slit(b, u, y0, y1))), ...be.map(([y0, y1]) => slit(b, 1.6, y0, y1)), slit(b, 22.8, 6.9, 9.6), slit(b, 34.4, 30.6, 34.4), slit(b, 34.4, 23.4, 27), slit(b, 34.4, 16.4, 19.8), slit(b, 34.4, 9.8, 13), slit(b, 33.4, 6.8, 9.4)]);
  band(b, 3.8, 31, 34.7, 38.4), band(b, 20.5, 30.6, 26.5, 30.3), band(b, 20.2, 30.3, 19.7, 23), band(b, 3.4, 29.8, 13, 16.2);
  // the screen of bronze mesh with the picture
  b.box('metal', 3.6, 20.4, 16.4, 31.6, 0, 0.5, L(rgb(118, 104, 88)));
  k.detail(() => { for (let u = 3.7; u < 20.4; u += 0.42) b.box('metal', u, u + 0.09, 16.4, 31.6, 0.5, 0.78, L(rgb(140, 124, 104))); for (let y = 17.6; y < 31.6; y += 1.75) b.box('metal', 3.6, 20.4, y, y + 0.05, 0.5, 0.8, L(rgb(124, 110, 92))); });
  banner(b.part(0, b.len, 0.8), 'ydp_b4', 7.4, 17.7, 19, 28.6, 0.25);
  b.letters('ydp_station', 13.4, 42.4, 2, { col: rgb(52, 72, 124), side: rgb(34, 44, 76), t: 0.25, day: 0.05, night: 1.3 });
  b.letters('ydp_station_en', 13.4, 40.9, 0.75, { col: rgb(52, 72, 124), side: rgb(34, 44, 76), t: 0.15, day: 0.05, night: 1.3 });
  b.letters('ydp_lat_s', 7.6, 10.3, 0.95, { col: rgb(60, 62, 70), t: 0.14, day: 0.04, night: 1.2 });
  b.letters('ydp_station', 15.4, 10.3, 0.95, { col: rgb(52, 72, 124), t: 0.14, day: 0.05, night: 1.3 });
  const rb = run(k, [...bend(Q1, [-1665.2, 4564.6], [-1665.7, 4569], 7), [-1664.45, 4574.2], [-1660.65, 4581.15]]), back: V2 = [-1650.2, 4604.2];
  rb.forEach((f, i) => wall(f, so, HB, i > 6 ? [slit(f, f.len / 2, 27, 30.4), slit(f, f.len / 2, 13, 16.2)] : []));
  // the canopy of glass on slanting stays, and the glass lobby under it
  k.quad('metal', b.at(3.6, 8.7, 0.1), b.at(18.4, 8.7, 0.1), b.at(19, 6.9, 4.6), b.at(3, 6.9, 4.6), L(rgb(104, 116, 114))), k.quad('metal', b.at(19, 6.8, 4.6), b.at(18.4, 8.6, 0.1), b.at(3.6, 8.6, 0.1), b.at(3, 6.8, 4.6), L(rgb(120, 128, 126)));
  b.box('metal', 3, 19, 6.75, 7, 4.5, 4.75, L(rgb(196, 200, 200)), true);
  k.detail(() => { for (let i = 0; i <= 6; i++) { const u = 3.2 + i * 2.6; b.wire('metal', [[u, 8.7, 0.1], [u, 7, 4.5]], 0.07, L(STEEL)); if (i % 2) b.wire('metal', [[u, 9.6, 0.1], [u, 7, 4.4]], 0.05, L(STEEL)); } });
  // --- soffits and posts: the street runs on under both slabs
  const under: V2[][] = [[P0, P1, a.xz(a.len, -9), a.xz(-2, -9), G0], [b.xz(-4.5, -0.5), Q0, Q1, ...bend(Q1, [-1665.2, 4564.6], [-1665.7, 4569], 7).slice(1), [-1664.4, 4574.2], b.xz(b.len - 3, -6), b.xz(-4.5, -6)]];
  for (const r of under) k.cap('metal', r, so, L(rgb(186, 184, 178)), true);
  for (let i = 0; i < 6; i++) for (const e of [0, 1]) a.box('stone', 1.4 + i * 7 + e * 1.35, 2.2 + i * 7 + e * 1.35, 0, so, -1.7, -0.7, L(rgb(150, 128, 108), 0, 0.9));
  for (const u of [0.4, 19.6, 27.6, 34.6]) b.box('stone', u, u + 1.1, 0, so, -1.5, -0.4, L(st, 0, 1));
  // shops behind the first slab's posts, on the map's own wall
  const w0: V2 = [-1583, 4523.9], w1: V2 = [-1622.4, 4543.4], sh = new Face(k, w0, w1);
  sh.rect('stone', 0, sh.len, 4.5, so, 0, L(shade(st, 0.7)));
  for (let i = 0; i < 6; i++) { const u = 1 + i * 7; fitOut(k, sh, u, u + 6.2, 0.15, 4.4, 0.02, ['clothes', 'beauty', 'lobby', 'cafe', 'shoes'], 7 + i), sh.box('stone', u + 6.2, u + 7, 0, 4.6, -0.3, 0.15, L(rgb(120, 104, 90))); }
  k.detail(() => { for (let i = 0; i < 12; i++) a.box('lamp', 2.5 + i * 3.1, 3.7 + i * 3.1, so - 0.09, so - 0.02, -4.6, -4.3, G(rgb(240, 226, 196), 0.35, 1.5)); for (let i = 0; i < 9; i++) b.box('lamp', 1.5 + i * 3.8, 2.7 + i * 3.8, so - 0.09, so - 0.02, -3, -2.7, G(rgb(240, 226, 196), 0.35, 1.5)); });
  // --- the block of fritted glass, clear bars and dark fins; its foot cut in a wave
  const E1: V2 = [-1541.6, 4544.65], g = new Face(k, C, G0), e = new Face(k, E1, C), HG = 42.4;
  const foot = (u: number) => 7.6 + Math.max(0, Math.cos((u / g.len) * 5.2 + 0.5)) * 1.9;
  for (const [f, m] of [[g, 6], [e, 9]] as [Face, number][]) {
    f.glass(0, f.len, 9.6, HG - 0.5, 0, { nu: m * 4, nv: 8, col: rgb(150, 154, 138), line: 0.03, dark: true, use: 2 });
    f.box('metal', 0, f.len, HG - 0.5, HG, -0.3, 0.15, mid);
    for (let i = 0; i <= m; i++) f.box('metal', (f.len * i) / m - 0.09, (f.len * i) / m + 0.09, 7.6, HG - 0.3, 0, 0.2, L(rgb(186, 188, 182)));
    for (let j = 0; j < 8; j++) { const y = 9.6 + (j * (HG - 10.1)) / 8; f.box('metal', 0, f.len, y - 0.08, y + 0.08, 0, 0.14, L(rgb(186, 188, 182))); }
    k.detail(() => { const R = rng(m); for (let i = 0; i < m * 4; i++) for (let j = 0; j < 8; j++) { if (R() < 0.18) continue; const u = ((i + 0.5 + (R() - 0.5) * 0.3) * f.len) / m / 4, y = 9.6 + (j * (HG - 10.1)) / 8; f.box('metal', u - 0.035, u + 0.035, y + 0.1, y + 3.9, 0, 0.12, L(rgb(74, 80, 76))); } });
  }
  const N = 18, buff = L(rgb(184, 170, 148));
  for (let i = 0; i < N; i++) {
    const u0 = (g.len * i) / N, u1 = (g.len * (i + 1)) / N, [y0, y1] = [foot(u0), foot(u1)], [z0, z1] = [y0 - 1.6, y1 - 1.6];
    g.plate('glass', [[u0, y0], [u1, y1], [u1, 9.6], [u0, 9.6]], -0.05, 0, { col: rgb(120, 126, 114), aux: [-0.002, 0.002, -1] });
    g.plate('conc', [[u0, z0 - 0.2], [u1, z1 - 0.2], [u1, y1], [u0, y0]], -0.5, 0.06, buff);
    // the thin roof below, waving the other way out
    k.quad('metal', g.at(u0, z0, 0), g.at(u1, z1, 0), g.at(u1, z1 - 0.35, 3.2), g.at(u0, z0 - 0.35, 3.2), L(rgb(168, 176, 176))), k.quad('metal', g.at(u1, z1 - 0.55, 3.2), g.at(u1, z1 - 0.3, 0), g.at(u0, z0 - 0.3, 0), g.at(u0, z0 - 0.55, 3.2), L(rgb(150, 152, 148)));
    k.quad('metal', g.at(u0, z0 - 0.55, 3.2), g.at(u1, z1 - 0.55, 3.2), g.at(u1, z1 - 0.35, 3.2), g.at(u0, z0 - 0.35, 3.2), L(rgb(200, 204, 202)));
  }
  // under it a plastered shop with two windows, a dark way in at the corner
  const sg = g.part(0, g.len, -3), win: Hole[] = [{ u0: 9, u1: 14.4, y0: 1.2, y1: 4 }, { u0: 16.6, u1: 22, y0: 1.2, y1: 4 }];
  sg.wall('conc', 5.6, sg.len + 0.8, 0, 7.8, win, buff);
  for (const h of win) sg.reveal('conc', h, 0.3, buff), fitOut(k, sg, h.u0, h.u1, h.y0, h.y1, -0.3, ['beauty'], Math.round(h.u0)), sg.frame(h, -0.1, 0.1, 0.16, L(DARK));
  const wd = new Face(k, g.xz(5.6, -12), g.xz(5.6, -3));
  wd.rect('conc', 0, wd.len, 0, 7.8, 0, buff);
  sg.glass(0.4, 5.6, 0.1, 7, -1, { nu: 3, nv: 2, col: dk, line: 0.05, dark: true, use: 3 });
  k.cap('conc', [g.xz(0, 0), g.xz(g.len, 0), g.xz(g.len, -4), g.xz(0, -4)], 7.6, buff, true);
  e.rect('conc', 0, e.len, 0, 9.6, -0.4, buff);
  // --- the roof line, trees over the first slab, the taller plant floor behind
  const back1 = new Face(k, back, E1);
  back1.rect('stone', 0, back1.len, so, HA, 0, S);
  const w9 = new Face(k, [-1660.65, 4581.15], back);
  w9.rect('stone', 0, w9.len, so, HB, 0, S), w9.rect('stone', 0, w9.len, 0, so, -0.3, IN);
  const top: V2[] = [C, G0, P0, P1, n0, a.xz(a.len, -30), E1];
  k.roof('stone', top, HA, 1.2, 0.5, L(PALE), ROOF);
  const top2: V2[] = [a.xz(a.len, -4.3), Q0, Q1, [-1665.7, 4569], [-1664.45, 4574.2], [-1660.65, 4581.15], back, a.xz(a.len, -44)];
  k.roof('stone', top2, HB, 1.2, 0.5, L(PALE), ROOF);
  const jt = new Face(k, a.xz(a.len, -44), a.xz(a.len, -4.3));
  jt.rect('stone', 0, jt.len, HA - 1.3, HB, 0, S);
  k.block('conc', [a.xz(-14, -14), a.xz(a.len - 4, -14), a.xz(a.len - 4, -30), a.xz(-14, -30)], HA - 1.2, HB + 1.4, L(rgb(178, 172, 164)), false, ROOF);
  plant(k, inset(top2, 9), HB - 1.2, 31);
  k.detail(() => { const R = rng(5); for (let i = 0; i < 16; i++) { const p = a.xz(5 + i * 1.7, -2 - R() * 5); k.tube('conc', p[0], p[1], 0.11, HA - 1.2, HA + 0.8, L(rgb(96, 80, 66)), 6), k.shrub(p[0], HA + 0.4, p[1], 1.5, 200 + i); } });
  // --- the older wing further back: glass on all sides (its front seen from afar only; the map has 60 m)
  const O: V2[] = [[-1485.85, 4518.85], [-1491.05, 4513.6], [-1501.45, 4517.5], [-1535.35, 4538.45], [-1500.25, 4601.05], [-1457.4, 4579.4]], HO = 42.4;
  k.faces(O).forEach((f) => {
    const m = Math.max(1, Math.round(f.len / 4.2));
    f.glass(0, f.len, 11, HO - 0.6, 0.02, { nu: m * 3, nv: 9, col: rgb(98, 122, 116), line: 0.05, dark: true, use: 2 });
    f.glass(0, f.len, 0.2, 10.4, -0.4, { nu: m * 2, nv: 3, col: rgb(54, 76, 74), line: 0.05, dark: true, use: 2 });
    f.box('metal', 0, f.len, 10.4, 11, -0.5, 0.2, L(rgb(132, 138, 136))), f.box('metal', 0, f.len, HO - 0.6, HO, -0.3, 0.2, mid);
    k.detail(() => { for (let i = 0; i <= m; i++) f.box('metal', (f.len * i) / m - 0.06, (f.len * i) / m + 0.06, 11, HO - 0.5, 0, 0.18, mid); for (let j = 1; j < 9; j++) f.box('metal', 0, f.len, 11 + j * 3.42 - 0.05, 11 + j * 3.42 + 0.05, 0, 0.12, mid); });
  });
  const od = new Face(k, O[2], O[3]);
  od.box('metal', 12, 27, 4.2, 4.6, 0, 3, L(rgb(196, 200, 200)), true);
  fitOut(k, od, 13, 26, 0.2, 3.9, -0.2, ['lobby', 'beauty'], 5);
  k.roof('metal', O, HO, 1.1, 0.4, mid, ROOF), plant(k, inset(O, 8), HO - 1.1, 33);
}
