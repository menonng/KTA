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

/** The mall: a box of pale metal panels 100 m long, squares of orange and yellow scattered over it, a glazed corner; the stair hall beside it. */
export function stationMall(k: Kit) {
  const ring: V2[] = [[1482, -311.8], [1490.3, -312], [1490.35, -308.75], [1508.35, -309.1], [1508.3, -311], [1509.75, -311], [1509.65, -246.5], [1440.75, -244.5], [1440.7, -244.85], [1405.7, -243.95], [1404.15, -299.3], [1441.7, -300.4], [1441.5, -308.6], [1462.55, -309.25], [1462.55, -311.2], [1470.7, -311.45], [1470.75, -308.3], [1482.05, -308.6]];
  const H = 41.1, P = L(PANEL, 1.25, 0.85), joint = L(shade(PANEL, 0.82), 1.25, 0.85), R = rng(2006), dark = L(rgb(92, 98, 104));
  for (const f of k.faces(ring)) {
    if (f.n[1] > 0.9 && f.len > 60) front(f);
    else if (f.n[1] > 0.9 && f.len > 30) front2(f);
    else if (f.n[0] > 0.9 && f.len > 40) side(f);
    else {
      // the back over the tracks: panels with bands of louvres
      const rows: Hole[] = [];
      if (f.len > 8) for (const y of [14, 22, 30]) for (let u = 2; u + 5 < f.len; u += 9) rows.push({ u0: u, u1: u + 5, y0: y, y1: y + 1.6 });
      f.wall('metal', 0, f.len, 0, H, rows, P);
      for (const h of rows) f.reveal('metal', h, 0.25, dark), f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.24, L(rgb(70, 76, 80), 0, 0.16));
      if (f.len > 8) f.box('metal', 0, f.len, 11.2, 11.7, 0, 0.35, joint);
    }
    f.box('metal', -0.05, f.len + 0.05, H - 0.35, H, -0.1, 0.12, L(shade(PANEL, 0.94)));
  }
  k.roof('metal', ring, H, 1.4, 0.4, P, L(rgb(126, 128, 126)));
  plant(k, [[1420, -290], [1500, -292], [1500, -262], [1420, -260]], H - 1.4, 7);

  function glassStrip(f: Face, u0: number, u1: number, y0: number, y1: number) {
    const n = Math.max(2, Math.round((u1 - u0) / 1.35)), h: Hole = { u0, u1, y0, y1 };
    f.reveal('metal', h, 0.3, dark);
    f.glass(u0, u1, y0, y1, -0.28, { nu: n, nv: Math.round((y1 - y0) / 1.75), col: rgb(108, 126, 132), line: 0.03, dark: true, use: 0 });
    k.detail(() => { for (let i = 1; i < 6; i++) f.box('metal', u0, u1, y0 + ((y1 - y0) * i) / 6 - 0.05, y0 + ((y1 - y0) * i) / 6 + 0.05, -0.28, -0.12, L(shade(PANEL, 0.7))); });
    return h;
  }
  /** `u` runs from the mall's west; the photograph is measured from its east corner. */
  function front(f: Face) {
    const w = f.len, e = (m: number) => w - m, base = 11.3, holes: Hole[] = [];
    holes.push(glassStrip(f, e(4.4), e(0.12), base + 0.4, 34.9), glassStrip(f, e(58.6), e(51.2), base + 0.8, 32.3));
    f.wall('metal', 0, w, base + 0.4, H, holes, P);
    f.box('metal', 0, w, base - 0.15, base + 0.4, 0, 0.35, L(shade(PANEL, 0.9)));
    // ground floor: smooth stone, a run of shutters under a ledge, dark glass over it
    const g: Hole[] = [];
    for (let i = 0; i < 5; i++) g.push({ u0: e(49 - i * 6.6), u1: e(43.4 - i * 6.6), y0: 0.05, y1: 5.2 }, { u0: e(49 - i * 6.6), u1: e(43.4 - i * 6.6), y0: 6.5, y1: 9.9 });
    f.wall('stone', 0, w, 0, base - 0.15, g, L(rgb(178, 181, 184), 1.8, 0.95));
    for (const [i, h] of g.entries()) {
      f.reveal('stone', h, 0.5, L(rgb(150, 152, 154)));
      if (i % 2) f.glass(h.u0, h.u1, h.y0, h.y1, -0.45, { nu: 4, nv: 2, col: rgb(70, 78, 82), line: 0.04, dark: true, use: -1 });
      else f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.45, L(rgb(156, 160, 162), 0, 0.12));
    }
    f.box('metal', e(50.5), e(14.8), 5.6, 6.1, -0.1, 1.5, L(shade(PANEL, 0.92)));
    // the framed field, two upright panels in it, the board box, pipes stepping across the top
    const line = (u0: number, u1: number, y0: number, y1: number, t = 0.22) => { const l = L(rgb(108, 112, 116)); f.box('metal', u0, u1, y1 - t, y1, 0, 0.12, l); f.box('metal', u0, u0 + t, y0, y1, 0, 0.12, l); f.box('metal', u1 - t, u1, y0, y1, 0, 0.12, l); };
    line(e(49.2), e(14.6), 12.2, 33.2);
    line(e(24.9), e(18), 12.3, 29.2);
    line(e(47.7), e(41.8), 13.4, 28.2);
    f.box('metal', e(40), e(27.8), 16.2, 25.7, 0, 1.3, L(rgb(120, 122, 124)));
    f.rect('face', e(39.6), e(28.2), 16.6, 25.3, 1.31, G(rgb(206, 208, 208), 0.03, 0.35));
    for (const [i, id] of (['sc_ad1', 'sc_ad2', 'sc_ad3'] as const).entries()) f.letters(id as never, e(33.9), 22.4 - i * 2.2, 1.15, { col: rgb(66, 72, 80), d: 1.31, t: 0.02, day: 0, night: 0.1 });
    const red = L(rgb(112, 74, 66));
    for (const q of [0, 1.15]) f.wire('metal', [[e(54), 30.4 - q, 0.35], [e(40.5), 30.4 - q, 0.35], [e(40.5), 31.2 - q, 0.35], [e(31), 31.2 - q, 0.35], [e(31), 32.4 - q, 0.35], [e(24.5), 32.4 - q, 0.35], [e(24.5), 33.6 - q, 0.35], [e(14.7), 33.6 - q, 0.35]], 0.3, red);
    // squares of coloured panel on the grid, dense in two drifts
    const C: RGB[] = [rgb(184, 154, 104), rgb(188, 168, 112), rgb(178, 126, 100), rgb(166, 112, 98), rgb(150, 152, 108), rgb(192, 182, 146)];
    const sq = (m: number, y: number, s: number, c: RGB) => f.box('metal', e(m), e(m - s), y, y + s, 0, 0.05, L(c));
    for (const [m, y, s, c] of [[18.6, 25.2, 3.0, 4], [27.0, 15.6, 3.0, 1], [40.4, 26.2, 1.6, 2], [28.6, 26.8, 1.7, 1], [20.9, 23.4, 1.8, 1], [24.2, 19.6, 1.4, 1], [50, 14.8, 2.4, 3], [47.4, 18.8, 1.3, 2], [31.9, 14, 1.7, 0], [22.2, 22.0, 1.0, 1], [17.6, 13.3, 1.0, 5], [21.6, 26.4, 0.8, 1]] as [number, number, number, number][]) sq(m, y, s, C[c]);
    for (let i = 0; i < 70; i++) { const left = i % 2, t = R(), m = left ? 49 - t * 13 + R() * 2 : 29 - t * 13, y = left ? 14 + t * 14 + R() * 4 - 2 : 15 + t * 12 + R() * 4 - 2, s = 0.35 + R() * R() * 0.9; if (!(m < 40.6 && m - s > 27.2 && y < 26.2 && y + s > 15.8) && y > 12.6 && y < 29.6) sq(m, y, s, C[Math.floor(R() * 6)]); }
    // the tall poster, the owner's name along the top
    f.box('metal', e(12.9), e(5.4), 14, 33.4, 0, 0.3, L(rgb(70, 72, 76)));
    f.sign('sc_poster', e(9.15), 23.7, 19, 0.31, [0.62, 0.62, 0.62], 0.35);
    f.letters('sc_group' as never, e(12.6), 36.2, 2.6, { col: rgb(74, 78, 84), side: rgb(120, 124, 128), d: 0.25, t: 0.5, day: 0.02, night: 0.7 });
    for (const u of [e(48), e(30), e(12)]) k.detail(() => { for (let i = 0; i < 5; i++) f.rect('metal', u + i * 2.2, u + i * 2.2 + 0.07, H - 3 - R() * 3, H - 0.4, 0.01, L(shade(PANEL, 0.8))); });
  }
  function front2(f: Face) {
    const w = f.len, h = [glassStrip(f, w - 7, w - 1.5, 12, 32.3), glassStrip(f, 6, 12, 12, 32.3)];
    f.wall('metal', 0, w, 11.3, H, h, P);
    const g: Hole[] = [0, 1, 2, 3].map((i) => ({ u0: 2.5 + i * 8, u1: 8.5 + i * 8, y0: 0.05, y1: 5.2 }));
    f.wall('stone', 0, w, 0, 11.3, g, L(rgb(178, 181, 184), 1.8, 0.95));
    for (const o of g) f.reveal('stone', o, 0.5, L(rgb(150, 152, 154))), f.rect('metal', o.u0, o.u1, o.y0, o.y1, -0.45, L(rgb(156, 160, 162), 0, 0.12));
    f.box('metal', 0, w, 11.15, 11.7, 0, 0.35, joint);
  }
  function side(f: Face) {
    // over the stair hall: small dark windows in two staggered rows near the top
    const w = f.len, holes: Hole[] = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) holes.push({ u0: 5 + i * 11.5 + j * 1.5, u1: 6.2 + i * 11.5 + j * 1.5, y0: 35.6, y1: 37.4 });
    for (const u of [4, 8, 20, 23, 26, 29, 44, 47]) holes.push({ u0: u, u1: u + 1.9, y0: 25.6, y1: 27.6 });
    const g = f.a[1] > f.b[1] ? { u0: 0.12, u1: 4.2, y0: 11.7, y1: 34.9 } : { u0: w - 4.2, u1: w - 0.12, y0: 11.7, y1: 34.9 };
    glassStrip(f, g.u0, g.u1, g.y0, g.y1);
    f.wall('metal', 0, w, 0, H, [...holes, g], P);
    for (const h of holes) f.reveal('metal', h, 0.2, dark), f.glass(h.u0, h.u1, h.y0, h.y1, -0.18, { nu: 1, nv: 1, col: rgb(58, 66, 72), line: 0.05, dark: true, use: 0 });
    f.box('metal', 0, w, 11.2, 11.7, 0, 0.35, joint);
  }

  // the stair hall between the mall and the station: a broad flight up from the square under a deep canopy, a glazed roof climbing with it
  const xa = 1509.9, xb = 1521.4, zf = -236.4, zt = -262, up = 9.6, S = L(rgb(168, 168, 164), 1.2, 0), wA = new Face(k, [xa, zf], [xb, zf]);
  const st = wA.n[1] > 0 ? wA : new Face(k, [xb, zf], [xa, zf]), n = 32, W = st.len;
  for (let i = 0; i < n; i++) st.box('stone', 1.4, W - 2.6, 0, ((i + 1) * up) / n, -2.2 - ((i + 1) * 22) / n, -2.2 - (i * 22) / n, i % 11 === 10 ? L(rgb(150, 150, 146)) : S);
  st.box('metal', W - 2.5, W - 0.5, 0, 0.4, -4, -1.8, L(rgb(120, 124, 126)));
  k.detail(() => { for (const u of [1.45, 4.6, W - 2.7]) st.wire('metal', [[u, 1.0, -2.2], [u, up + 1, -24.2]], 0.06, L(rgb(170, 174, 176))); });
  const up2 = (u: number) => k.quad('metal', st.at(u, 0.4, -4), st.at(u + 0.9, 0.4, -4), st.at(u + 0.9, up, -24.2), st.at(u, up, -24.2), L(rgb(86, 90, 92), 0, 0.25));
  up2(W - 2.4), up2(W - 1.4);
  for (const u of [W - 2.45, W - 1.45, W - 0.45]) k.quad('metal', st.at(u, 1.4, -4), st.at(u, 0.4, -4), st.at(u, up, -24.2), st.at(u, up + 1, -24.2), L(rgb(150, 160, 162))), k.quad('metal', st.at(u, 0.4, -4), st.at(u, 1.4, -4), st.at(u, up + 1, -24.2), st.at(u, up, -24.2), L(rgb(150, 160, 162)));
  // canopy: thin at the lip, thick at the back
  const lip = L(rgb(170, 174, 178), 1.5, 0), at = (u: number, y: number, d: number) => st.at(u, y, d);
  for (const [a, b, c, d] of [[at(-1.6, 5.9, 3), at(W + 1.6, 5.9, 3), at(W + 1.6, 6.9, 3), at(-1.6, 6.9, 3)], [at(-1.6, 6.9, 3), at(W + 1.6, 6.9, 3), at(W + 1.6, 7.6, -7), at(-1.6, 7.6, -7)], [at(-1.6, 6.5, -7), at(W + 1.6, 6.5, -7), at(W + 1.6, 5.9, 3), at(-1.6, 5.9, 3)], [at(-1.6, 6.5, -7), at(-1.6, 5.9, 3), at(-1.6, 6.9, 3), at(-1.6, 7.6, -7)], [at(W + 1.6, 5.9, 3), at(W + 1.6, 6.5, -7), at(W + 1.6, 7.6, -7), at(W + 1.6, 6.9, 3)]] as [V3, V3, V3, V3][]) k.quad('metal', a, b, c, d, lip);
  for (const u of [0.8, W - 0.8]) { const p = st.xz(u, -1); k.tube('metal', p[0], p[1], 0.28, 0, 6.2, L(rgb(186, 188, 190)), 14); }
  st.letters('sc_station' as never, W - 2.6, 6.98, 1.0, { col: rgb(54, 84, 140), d: 2.7, t: 0.15, day: 0.04, night: 0.8, track: 0.2 });
  st.box('metal', 3.4, 8.2, 4.4, 5.2, -4.2, -4.0, L(rgb(50, 84, 142)), true);
  st.letters('sc_stair' as never, 5.8, 4.6, 0.4, { col: rgb(226, 228, 228), d: -3.99, t: 0.01, day: 0.1, night: 0.7 });
  k.detail(() => { for (let i = 0; i < 3; i++) st.box('lamp', 2 + i * 3.4, 3.2 + i * 3.4, 5.93, 5.96, -1.4, -1.2, L(rgb(255, 244, 226)), true); });
  // the climbing roof: glass on ribs, its sides
  k.quad('glass', at(0.1, 7.4, -7), at(W - 0.1, 7.4, -7), at(W - 0.1, 15.5, -25), at(0.1, 15.5, -25), { col: rgb(96, 128, 134), aux: [-0.05, 0.05, 3] }, [[0, 0], [8, 0], [8, 10], [0, 10]]);
  k.quad('metal', at(W - 0.1, 7.35, -7), at(0.1, 7.35, -7), at(0.1, 15.45, -25), at(W - 0.1, 15.45, -25), L(rgb(140, 150, 152)));
  for (let i = 0; i <= 5; i++) { const u = 0.1 + ((W - 0.2) * i) / 5; k.bar('metal', at(u, 7.5, -7), at(u, 15.6, -25), 0.16, 0.3, L(rgb(150, 154, 156))); }
  // the hall on top of the stairs, going back beside the mall
  const hall: V2[] = [[xa, zt], [xb, zt], [xb, -316.5], [xa, -316.5]];
  for (const f of k.faces(hall)) { f.rect('metal', 0, f.len, 15.6, 17, 0, P); if (f.n[1] > 0.9) f.glass(0, f.len, up, 15.6, 0, { nu: 8, nv: 3, col: TEAL, line: 0.05, dark: true, use: 3 }), f.rect('stone', 0, f.len, 0, up, 0, L(rgb(120, 122, 122))); else f.rect('metal', 0, f.len, 0, 15.6, 0, P); }
  k.cap('metal', hall, 17, L(rgb(140, 142, 142)));
}

/** The new station: green glass in long bands, a slab of white panels at its corner with the station's name. */
export function newStation(k: Kit) {
  const m: V2[] = [[1575.75, -288.25], [1575.65, -283.5], [1575.95, -272.45], [1576.15, -271.7], [1571.9, -271.5], [1572.25, -260.15], [1531.85, -258.8], [1531.95, -256.6], [1521.6, -256.2], [1521.6, -310], [1530.35, -310.15], [1530.4, -308.15], [1570.6, -309.25], [1571.1, -299.3], [1571.4, -288.95], [1575.7, -289.1]];
  const ring = outward(m), H = 18.6, P = L(PANEL, 1.4, 1.05), R = rng(77);
  const bands = (f: Face, u0: number, u1: number) => {
    // three heights of glass, an opening row of small dark vents in the middle one
    for (const [y0, y1, nv] of [[0.6, 7.2, 5], [7.5, 11.0, 3], [11.9, 17.6, 5]]) f.glass(u0, u1, y0, y1, 0.02, { nu: Math.max(1, Math.round((u1 - u0) / 1.9)), nv, col: TEAL, line: 0.022, dark: false, use: 0 });
    f.rect('metal', u0, u1, 0, 0.6, 0.02, L(rgb(120, 124, 124)));
    f.box('metal', u0, u1, 7.2, 7.5, 0, 0.12, L(rgb(160, 166, 166)));
    f.box('metal', u0, u1, 11.0, 11.9, 0, 0.06, L(rgb(170, 176, 176)));
    k.detail(() => {
      for (let u = u0 + 0.2; u + 1.1 < u1; u += 1.45) f.rect('metal', u, u + 1.1, 11.15, 11.75, 0.07, L(rgb(62, 70, 72)));
      for (let i = 0; i < 9; i++) f.box('metal', u0, u1, 1.8 + i * 1.8, 1.86 + i * 1.8, 0.02, 0.1, L(rgb(140, 168, 166)));
      for (let u = u0; u < u1; u += 5.7) f.box('metal', u, u + 0.08, 0.6, 17.6, 0.02, 0.18, L(rgb(170, 178, 178)));
    });
  };
  for (const f of k.faces(ring)) {
    if (f.len > 8) bands(f, 0, f.len);
    else f.rect('metal', 0, f.len, 0, 17.6, 0, P);
    f.box('metal', 0, f.len, 17.6, H, -0.3, 0.2, P);
  }
  k.roof('metal', ring, H, 0.9, 0.3, P);
  plant(k, [[1538, -300], [1562, -300], [1562, -280], [1538, -279]], H - 0.9, 5);
  // the corner slab, taller than the rest: a striped glass flank and white panels with the name
  const s = k.faces([[1521.5, -256.1], [1533.9, -255.9], [1533.9, -266], [1521.5, -266]]), T = 23.2;
  for (const f of s) {
    const south = f.n[1] > 0.9, g = south ? 3.6 : 0;
    if (south) f.glass(0, g, 1, 17.6, 0.06, { nu: 2, nv: 15, col: rgb(84, 104, 106), line: 0.05, dark: false, use: 0 });
    f.rect('metal', g, f.len, 0, 17.6, 0.06, P);
    f.rect('metal', 0, f.len, 17.6, T, 0.06, P);
    f.rect('metal', 0, g, 0, 1, 0.06, P);
    if (south) {
      f.letters('sc_station' as never, f.len / 2, 20.3, 1.9, { col: rgb(84, 92, 116), d: 0.3, t: 0.25, day: 0.03, night: 1.0, track: 0.34 });
      f.letters('sc_station_en' as never, f.len / 2 - 1.2, 18.9, 0.8, { col: rgb(84, 92, 116), d: 0.2, t: 0.12, day: 0.03, night: 0.9 });
      f.letters('sc_station_han' as never, f.len / 2 + 4.1, 18.85, 0.8, { col: rgb(84, 92, 116), d: 0.2, t: 0.12, day: 0.03, night: 0.9 });
      k.detail(() => { for (let i = 0; i < 6; i++) f.rect('metal', 4 + R() * 7.5, 4.06 + R() * 7.5, 8, 17.5, 0.066, L(shade(PANEL, 0.86))); });
    }
  }
  k.cap('metal', s.map((f) => f.a), T, P);
  // the bar that runs on at roof height, flags over it
  k.bar('metal', [1534, 19.6, -258], [1572, 19.6, -259.5], 1.6, 0.5, L(shade(PANEL, 0.9)));
  for (let i = 0; i < 12; i++) k.box('metal', 1535.5 + i * 3.1, H - 0.2, -258.2 - i * 0.12, 0.12, 1.2, 0.3, 0, L(shade(PANEL, 0.8)));
  k.detail(() => { for (let i = 0; i < 4; i++) { const x = 1540 + i * 2.6; k.tube('metal', x, -262, 0.05, H, H + 6, L(rgb(200, 202, 202)), 6); k.quad('conc', [x, H + 4.9, -262], [x + 1.4, H + 4.8, -261.8], [x + 1.4, H + 5.7, -261.8], [x, H + 5.8, -262], L([rgb(206, 206, 204), rgb(70, 96, 146), rgb(70, 122, 96), rgb(206, 206, 204)][i])); k.quad('conc', [x + 1.4, H + 4.8, -261.8], [x, H + 4.9, -262], [x, H + 5.8, -262], [x + 1.4, H + 5.7, -261.8], L([rgb(206, 206, 204), rgb(70, 96, 146), rgb(70, 122, 96), rgb(206, 206, 204)][i])); } });
}
