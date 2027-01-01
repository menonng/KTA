// 신촌기차역: the little station house of 1920, the mall over the railway behind it, the new station's glass halls.
import { Face, outward, rgb, rng, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { plant } from '../../station';
import { DARK, G, L } from './parts';

const TEAL = rgb(92, 114, 118), PANEL = rgb(194, 198, 202);

/**
 * Cream render under pale green tiles: a steep gable to the street with its tip clipped, a low wing to the right behind a lean-to on
 * wooden posts. The wide window over the door follows the roof with cut corners. A visitors' centre now.
 */
export function oldStation(k: Kit) {
  const x0 = 1522.65, x1 = 1531.5, z0 = -239.5, z1 = -250.8, cx = (x0 + x1) / 2, cream = L(rgb(194, 178, 142)), wood = L(rgb(58, 42, 34)), tile = rgb(134, 148, 142), soffit = L(rgb(50, 38, 32)), base = L(rgb(112, 82, 72));
  const eave = 4.45, ridge = 8.9, over = 0.95, half = (x1 - x0) / 2, R = rng(1920);
  const f = new Face(k, [x1, z0], [x0, z0]).n[1] > 0 ? new Face(k, [x1, z0], [x0, z0]) : new Face(k, [x0, z0], [x1, z0]), w = f.len;
  /** Height of the roof's underside `e` from the ridge line: steeper near the top, a slight kick at the eaves. */
  const roofY = (e: number) => ridge - 0.25 - e * 0.98 + Math.max(0, e - 3.6) * 0.16;
  // the gable wall: its outline follows the roof, the tip cut off
  const clip = 1.7, yc = roofY(clip) - 0.1;
  const door: Hole = { u0: 3.7, u1: 5.85, y0: 0.05, y1: 3.4 }, wl: Hole = { u0: 0.95, u1: 2.6, y0: 1.02, y1: 4.2 }, wr: Hole = { u0: 6.75, u1: 8.05, y0: 1.02, y1: 3.95 }, wide: Hole = { u0: 2.6, u1: 6.8, y0: 4.4, y1: 5.4 };

  const H = [door, wl, wr, wide];
  f.wall('conc', 0, w, 0, +(eave - 0.2).toFixed(2), H.slice(0, 3), cream);
  const yh = +(roofY(half) + 0.02).toFixed(2);
  f.wall('conc', 0, w, +(eave - 0.2).toFixed(2), yh, [wide], cream);
  
  // (above the eaves in strips up to the slope)
  const n = 24;
  for (let i = 0; i < n; i++) {
    const a = (i * w) / n, b = ((i + 1) * w) / n, t = (u: number) => Math.min(yc, Math.max(yh, roofY(Math.abs(u - w / 2)) - 0.02));
    const lo = b > wide.u0 && a < wide.u1 && a >= wide.u0 - 0.3 && b <= wide.u1 + 0.3 ? wide.y1 : yh;
    if (t(a) > lo || t(b) > lo) k.quad('conc', f.at(a, lo), f.at(b, lo), f.at(b, Math.max(lo, t(b))), f.at(a, Math.max(lo, t(a))), cream);
    if (lo > yh) for (const [p, q] of [[a, Math.min(b, wide.u0)], [Math.max(a, wide.u1), b]]) if (q > p) f.rect('conc', p, q, yh, lo, 0, cream);
  }
  f.box('brick', 0, door.u0 - 0.15, 0, 0.55, 0, 0.06, base);
  f.box('brick', door.u1 + 0.15, w, 0, 0.55, 0, 0.06, base);
  const pane = rgb(54, 58, 58);
  const win = (g: Face, h: Hole, bars: { u?: number[]; y?: number[] }, t = 0.13) => {
    g.reveal('conc', h, 0.16, cream);
    g.glass(h.u0, h.u1, h.y0, h.y1, -0.14, { nu: 1, nv: 2, col: pane, line: 0.02, dark: true, use: 3 });
    g.frame(h, -0.14, t, 0.18, wood, bars, 'stone');
    g.box('stone', h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.12, h.y0, -0.1, 0.1, wood);
  };
  win(f, wl, { y: [2.85, 2.0], u: [] });
  win(f, wr, { y: [2.75, 1.95], u: [] });
  // the wide window: cut corners filled with wall
  f.reveal('conc', wide, 0.16, cream);
  f.glass(wide.u0, wide.u1, wide.y0, wide.y1, -0.14, { nu: 6, nv: 2, col: pane, line: 0.03, dark: true, use: 3 });
  f.frame(wide, -0.14, 0.12, 0.18, wood, { u: [3.65, 5.75] }, 'stone');
  for (const s of [-1, 1]) { const e = w / 2 - 0.0 + s * 2.1, c = 4.7; f.plate('conc', [[e, wide.y1 + 0.01], [e - s * 1.0, wide.y1 + 0.01], [e, wide.y0 + 0.62]].map(([u, y]) => [u + (c - w / 2), y] as V2), -0.12, 0.003, cream, cream, 'conc'); f.wire('stone', [[e + c - w / 2, wide.y0 + 0.62, 0.02], [e - s + c - w / 2, wide.y1, 0.02]], 0.12, wood); }
  // the door: glass leaves in dark frames, a lit hall behind, a transom, the bracketed board over it
  f.reveal('conc', door, 0.3, wood);
  fitOut(k, f, door.u0 + 0.1, door.u1 - 0.1, 0.05, 2.45, -0.25, ['lobby'], 3, rgb(206, 178, 128));
  f.frame({ ...door, y1: 2.5 }, -0.25, 0.09, 0.09, L(DARK), { u: [(door.u0 + door.u1) / 2] });
  f.glass(door.u0, door.u1, 2.5, 3.4, -0.2, { nu: 5, nv: 1, col: pane, line: 0.03, dark: true, use: 3 });
  f.frame({ ...door, y0: 2.5 }, -0.2, 0.09, 0.2, wood, {}, 'stone');
  f.box('stone', 3.0, 6.95, 3.58, 4.05, 0.35, 0.62, L(rgb(74, 70, 64)), true);
  for (const u of [3.75, 5.8]) f.wire('stone', [[u, 2.75, 0.05], [u, 3.6, 0.5]], 0.11, wood), f.box('stone', u - 0.06, u + 0.06, 2.6, 3.75, 0, 0.1, wood);
  f.letters('sc_tour' as never, w / 2 + 0.3, 4.07, 0.36, { col: rgb(214, 214, 208), side: rgb(70, 66, 60), d: 0.45, t: 0.09, day: 0.05, night: 0.5 });
  f.letters('sc_tour_en' as never, w / 2 + 0.3, 3.68, 0.2, { col: rgb(214, 214, 206), d: 0.625, t: 0.02, day: 0.05, night: 0.5 });
  // the blue board of the station
  f.box('metal', 3.55, 5.95, 5.72, 7.2, 0.02, 0.18, L(rgb(196, 200, 204)));
  f.rect('face', 3.6, 5.9, 5.77, 6.93, 0.185, G(rgb(66, 100, 150), 0.06, 0.6));
  f.letters('sc_station' as never, 4.75, 6.22, 0.55, { col: rgb(196, 176, 112), d: 0.186, t: 0.03, day: 0.05, night: 0.5, track: 0.16 });
  f.letters('sc_station_en' as never, 4.75, 5.88, 0.2, { col: rgb(196, 176, 112), d: 0.186, t: 0.01, day: 0.05, night: 0.5 });
  // side walls of the hall
  const west = new Face(k, [x0, z0], [x0, z1]).n[0] < 0 ? new Face(k, [x0, z0], [x0, z1]) : new Face(k, [x0, z1], [x0, z0]);
  const east = new Face(k, [x1, z1], [x1, z0]).n[0] > 0 ? new Face(k, [x1, z1], [x1, z0]) : new Face(k, [x1, z0], [x1, z1]);
  const slits = [1.3, 3.6, 5.9, 8.2].map((u) => ({ u0: u, u1: u + 0.62, y0: 1.1, y1: 3.5 }));
  west.wall('conc', 0, west.len, 0, eave + 0.1, slits, cream);
  for (const h of slits) win(west, h, { y: [2.7] }, 0.08);
  west.box('brick', 0, west.len, 0, 0.55, 0, 0.05, base);
  east.rect('conc', 0, east.len, 0, eave + 0.1, 0, cream);
  const bk = new Face(k, [f.b[0], z1], [f.a[0], z1]);
  bk.wall('conc', 0, w, 0, eave, [{ u0: 3, u1: 4, y0: 1, y1: 3 }, { u0: 5.5, u1: 6.5, y0: 1, y1: 3 }], cream);
  for (const u of [3, 5.5]) win(bk, { u0: u, u1: u + 1, y0: 1, y1: 3 }, { y: [2.2] }, 0.08);
  for (let i = 0; i < n; i++) { const a = (i * w) / n, b = ((i + 1) * w) / n, t = (u: number) => Math.max(eave, roofY(Math.abs(u - w / 2))); k.quad('conc', bk.at(a, eave), bk.at(b, eave), bk.at(b, t(b)), bk.at(a, t(a)), cream); }

  /** Tiles on a slope from its foot (a-b) to its head (d-c): courses, and a round rib to every other. */
  const slope = (a: V3, b: V3, c: V3, d: V3, ribs = true) => {
    k.quad('stone', a, b, c, d, L(tile, 0.3, 0.26, 2));
    k.quad('conc', b, a, d, c, soffit);
    if (!ribs) return;
    k.detail(() => {
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]), m = Math.round(l / 0.3), mix = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      for (let i = 0; i <= m; i++) { const p = mix(a, b, i / m), q = mix(d, c, i / m); if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.3) k.bar('stone', [p[0], p[1] + 0.05, p[2]], [q[0], q[1] + 0.05, q[2]], 0.12, 0.1, L(shade(tile, 0.86 + R() * 0.26), 0, 0.26)); }
    });
  };
  const zf = z0 + 0.95, zb = z1 - 0.5, ye = roofY(half + over), yr = ridge, ytip = ridge - clip * 0.98;
  // the two long slopes, clipped at the front: the tip leans back to the ridge
  const zr = zf - 1.35;
  for (const s of [-1, 1]) {
    const E = cx + s * (half + over), C = cx + s * clip;
    const p = (x: number, y: number, z: number): V3 => [x, y, z];
    const A = p(E, ye + 0.25, zf), B = p(E, ye + 0.25, zb), Cb = p(C, ytip, zb), Cf = p(C, ytip, zf), Rb = p(cx, yr, zb), Rf = p(cx, yr, zr);
    if (s < 0) slope(B, A, Cf, Cb), slope(Cb, Cf, Rf, Rb);
    else slope(A, B, Cb, Cf), slope(Cf, Cb, Rb, Rf);
    // barge boards, gutter, brackets under the eaves
    k.bar('stone', [E, ye + 0.12, zf], [C, ytip - 0.12, zf], 0.08, 0.26, wood, [0, 0, 1]);
    k.bar('stone', [E, ye + 0.33, zf + 0.02], [C, ytip + 0.1, zf + 0.02], 0.2, 0.16, L(shade(tile, 1.1)), [0, 0, 1]);
    k.bar('metal', [E, ye + 0.2, zf], [E, ye + 0.2, zb], 0.14, 0.14, L(rgb(44, 42, 40)));
    k.detail(() => { for (const t of [0.22, 0.5, 0.78]) { const e = clip + (half + over - clip) * t, y = roofY(e) - 0.14; k.bar('stone', [cx + s * e, y, z0], [cx + s * e, y, zf], 0.14, 0.14, wood); } });
  }
  slope([cx - clip, ytip, zf], [cx + clip, ytip, zf], [cx, yr, zr], [cx, yr, zr], false);
  k.quad('conc', [cx + clip, ytip - 0.02, zf], [cx - clip, ytip - 0.02, zf], [cx - clip, ytip - 0.1, z0], [cx + clip, ytip - 0.1, z0], soffit);
  k.bar('stone', [cx - clip, ytip - 0.08, zf], [cx + clip, ytip - 0.08, zf], 0.08, 0.24, wood, [0, 0, 1]);
  for (const s of [-1, 1]) k.bar('stone', [cx + s * clip, ytip + 0.12, zf], [cx, yr + 0.1, zr], 0.24, 0.2, L(shade(tile, 1.12)));
  k.bar('stone', [cx, yr + 0.12, zr], [cx, yr + 0.12, zb], 0.26, 0.26, L(shade(tile, 1.12)));
  k.box('stone', cx, yr + 0.1, zr, 0.14, 0.42, 0.14, 0, L(shade(tile, 1.1)));

  // the low wing: gable ends east and west, a lean-to on posts before it
  const wx1 = 1539.7, wz0 = -245.1, wz1 = -251.0, zm = (wz0 + wz1) / 2, wy = 3.75, wr2 = 6.1;
  const s1 = new Face(k, [x1, wz0], [wx1, wz0]).n[1] > 0 ? new Face(k, [x1, wz0], [wx1, wz0]) : new Face(k, [wx1, wz0], [x1, wz0]);
  const L2 = s1.len, sw: Hole[] = [{ u0: L2 - 1.75, u1: L2 - 0.85, y0: 1.0, y1: 2.9 }, { u0: 2.2, u1: 3.4, y0: 0.05, y1: 2.5 }];
  s1.wall('conc', 0, L2, 0, wy, sw, cream);
  win(s1, sw[0], { u: [L2 - 1.3], y: [1.6, 2.25] }, 0.09);
  s1.reveal('conc', sw[1], 0.16, wood);
  s1.rect('metal', sw[1].u0, sw[1].u1, 0.05, 2.5, -0.14, L(rgb(70, 54, 44), 0.2, 0));
  s1.box('brick', 0, 2.2, 0, 0.45, 0, 0.05, base);
  s1.box('brick', 3.4, L2, 0, 0.45, 0, 0.05, base);
  const s2 = new Face(k, [wx1, wz0], [wx1, wz1]).n[0] > 0 ? new Face(k, [wx1, wz0], [wx1, wz1]) : new Face(k, [wx1, wz1], [wx1, wz0]);
  s2.wall('conc', 0, s2.len, 0, wy, [{ u0: 2.2, u1: 3.4, y0: 1, y1: 2.8 }], cream);
  win(s2, { u0: 2.2, u1: 3.4, y0: 1, y1: 2.8 }, { u: [2.8] }, 0.09);
  k.tri('conc', s2.at(0, wy), s2.at(s2.len, wy), s2.at(s2.len / 2, wr2 - 0.1), cream);
  new Face(k, s2.b, [x1, wz1]).rect('conc', 0, wx1 - x1, 0, wy, 0, cream);
  for (const [xa, xb] of [[x1 - 1.6, wx1 + 0.6], [x0 - 0.75, x0 + 1.4]]) {
    slope([xa, wy - 0.2, wz0 + 0.55], [xb, wy - 0.2, wz0 + 0.55], [xb, wr2, zm], [xa, wr2, zm]);
    slope([xb, wy - 0.2, wz1 - 0.55], [xa, wy - 0.2, wz1 - 0.55], [xa, wr2, zm], [xb, wr2, zm]);
    k.bar('stone', [xa, wr2 + 0.1, zm], [xb, wr2 + 0.1, zm], 0.24, 0.24, L(shade(tile, 1.12)));
    k.bar('metal', [xa, wy - 0.24, wz0 + 0.56], [xb, wy - 0.24, wz0 + 0.56], 0.12, 0.12, L(rgb(44, 42, 40)));
    const e = xa < x0 ? xa : xb;
    k.tri('conc', [e, wy - 0.3, wz0 + 0.5], [e, wy - 0.3, wz1 - 0.5], [e, wr2 - 0.08, zm], soffit);
    k.tri('conc', [e, wy - 0.3, wz1 - 0.5], [e, wy - 0.3, wz0 + 0.5], [e, wr2 - 0.08, zm], soffit);
  }
  const pz = wz0 + 2.2;
  slope([x1 + 0.1, 2.95, pz + 0.4], [wx1 + 0.5, 2.95, pz + 0.4], [wx1 + 0.5, 3.55, wz0], [x1 + 0.1, 3.55, wz0]);
  k.bar('stone', [x1, 2.8, pz], [wx1 + 0.4, 2.8, pz], 0.16, 0.2, wood);
  for (const x of [x1 + 2.6, x1 + 5.3, wx1]) {
    k.box('stone', x, 0, pz, 0.08, 2.8, 0.08, 0, wood);
    for (const s of [-1, 1]) k.bar('stone', [x, 2.1, pz], [x + s * 0.6, 2.75, pz], 0.1, 0.1, wood);
    k.bar('stone', [x, 2.75, pz], [x, 2.95, wz0], 0.1, 0.1, wood);
  }
  k.box('stone', (x1 + wx1) / 2, 0, (wz0 + pz) / 2, (wx1 - x1) / 2, 0.12, (pz - wz0) / 2 + 0.1, 0, L(rgb(140, 136, 126), 0.6, 0.6));
  // two chimneys of odd brick
  k.box('brick', wx1 - 2.4, wr2 - 0.5, zm - 0.5, 0.34, 1.35, 0.34, 0, L(rgb(136, 104, 80)));
  k.box('brick', x0 + 2.2, 7.0, z1 + 3.4, 0.36, 2.1, 0.36, 0, L(rgb(118, 116, 84)));
  // before it: a rail of steel hoops along the way, a ramp's rail, a stone with the house's story
  k.detail(() => {
    const r = new Face(k, f.xz(-2.2, 2.6), f.xz(w + 8, 2.6)), st = L(rgb(164, 166, 160));
    for (let i = 0; i * 0.34 < r.len; i++) { const u = i * 0.34; r.box('metal', u, u + 0.03, 0.1, 0.72, 0, 0.03, st); }
    for (const y of [0.12, 0.72]) r.wire('metal', [[0, y, 0], [r.len, y, 0]], 0.04, st);
    for (let i = 0; i * 0.62 < r.len - 0.8; i++) { const c = i * 0.62 + 0.4; for (const q of [0.38, 0.24]) r.wire('metal', Array.from({ length: 8 }, (_, j) => [c - Math.cos((j * Math.PI) / 7) * q, 0.74 + Math.sin((j * Math.PI) / 7) * q, 0] as V3), 0.028, st); }
    for (let i = 0; i * 2.5 < r.len; i++) r.box('metal', i * 2.5 - 0.04, i * 2.5 + 0.04, 0, 1.12, -0.04, 0.04, st, true);
    f.box('stone', w + 0.15, w + 0.65, 0, 1.7, 0.5, 0.62, L(rgb(150, 150, 144)), true);
    const g = west;
    for (const y of [0.55, 1.0]) g.wire('metal', [[0, y - 0.3, 1.5], [g.len, y, 1.5]], 0.05, st);
    f.box('metal', 0.4, 0.95, 2.15, 2.7, 0, 0.03, L(rgb(214, 214, 208)));
    f.letters('sc_30' as never, 0.67, 2.34, 0.2, { col: rgb(40, 42, 48), d: 0.031, t: 0.005, day: 0, night: 0.1 });
    for (const [u, y] of [[2.75, 1.3], [6.2, 2.4], [6.25, 1.1]]) f.box('conc', u, u + 0.4, y, y + 0.32, 0, 0.02, L(rgb(214, 212, 206)));
    f.box('conc', 6.2, 6.45, 2.4, 2.7, 0.02, 0.03, L(rgb(170, 50, 48)));
  });
}
