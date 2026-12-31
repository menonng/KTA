// 영등포·문래·당산·대림: the department store at the crossing.
import { Face, inset, rgb, shade, type Hole, type Kit, type V2 } from '../../kit';
import { plant } from '../../station';
import { fitOut } from '../../trades';
import { banner, bend, DARK, flecks, G, L, PALE, ROOF, run } from './parts';

/**
 * Ten storeys of grey granite without a window but one row of slits, its corner at the crossing rounded. A slot of light goes up the
 * side, turns level under the ninth floor and runs round the corner; under it the stone stands a little further out. The ground
 * floor steps back behind round piers. Measured on the photograph of 2009 (camera from the map's corners, 1 to 3 px).
 */
export function departmentStore(k: Kit) {
  const A: V2 = [-1758.15, 4398.3], B: V2 = [-1772.3, 4363.9], C: V2 = [-1787.2, 4350.85], D: V2 = [-1810.55, 4348.75], E: V2 = [-1826.0, 4357.8], F: V2 = [-1803.35, 4412.45], Q: V2 = [-1801.85, 4416.1];
  const H = 49.8, y0 = 7, st = rgb(166, 163, 159), S = L(st, 1.5, 0.75, 2), IN = L(shade(st, 0.55)), glow = G(rgb(232, 208, 136), 0.2, 1.1), bars = L(rgb(150, 146, 130));
  /** The slot: light behind thin uprights. */
  const slot = (f: Face, u0: number, u1: number, a: number, b: number, step = 1.6) => {
    f.rect('face', u0, u1, a, b, -0.55, glow);
    k.detail(() => {
      if (u1 - u0 > 1) for (let u = u0 + step / 2; u < u1; u += step) f.box('metal', u - 0.04, u + 0.04, a, b, -0.55, -0.35, bars);
      else for (let y = a + 1.6; y < b; y += 3) f.box('metal', u0, u1, y, y + 0.08, -0.55, -0.35, bars);
    });
  };
  const corner = bend(B, [-1777.6, 4351.5], C, 9), far = bend(D, [-1820.5, 4348.3], E, 6);
  const ring: V2[] = [A, ...corner, ...far, F, Q];
  const east = new Face(k, A, B), north = new Face(k, C, D), round = run(k, corner), end = run(k, far), out = 0.35;
  // above the slot, and beside it
  const T0 = 37.7, B1 = 35.7, su = 13.7;
  const wins: Hole[] = Array.from({ length: 10 }, (_, i) => ({ u0: 14 + i * 2.62, u1: 14.75 + i * 2.62, y0: 40.7, y1: 43.4 })).filter((h) => h.u1 < east.len);
  east.wall('stone', 0, east.len, T0, H, wins, S);
  for (const h of wins) east.reveal('stone', h, 0.3, IN), east.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: 1, nv: 3, col: rgb(70, 84, 100), line: 0.03, dark: true, use: 0 });
  east.rect('stone', 0, su, y0, T0, 0, S);
  slot(east, su, su + 0.8, y0, T0);
  east.reveal('stone', { u0: su, u1: su + 0.8, y0, y1: T0 }, 0.6, IN);
  east.box('stone', su + 0.8, east.len, y0, B1, -0.6, out, S);
  slot(east, su, east.len, B1, T0);
  east.reveal('stone', { u0: su, u1: east.len, y0: B1, y1: T0 }, 0.55, IN);
  for (const f of [...round, north]) {
    f.rect('stone', 0, f.len, T0, H, 0, S);
    const w = f === north ? f.len - 1.5 : f.len;
    slot(f, 0, w, B1, T0);
    if (f === north) {
      f.rect('stone', w, f.len, y0, T0, 0, S);
      f.box('stone', 0, w, y0, B1, -0.6, out, S);
    } else {
      // (the lower skin of the curve, a little wider than the upper)
      const g = new Face(k, f.xz(-0.03, out), f.xz(f.len + 0.03, out));
      g.rect('stone', 0, g.len, y0, B1, 0, S);
      k.quad('stone', f.at(0, B1, out), f.at(f.len, B1, out), f.at(f.len, B1, -0.6), f.at(0, B1, -0.6), S);
    }
    k.quad('stone', f.at(0, T0, -0.6), f.at(f.len, T0, -0.6), f.at(f.len, T0, 0), f.at(0, T0, 0), IN);
  }
  for (const f of [...end, ...run(k, [E, F, Q, A])]) f.rect('stone', 0, f.len, f.len > 30 ? 0 : y0, H, 0, S);
  const mid = [...round.slice(3, 6)];
  for (const f of mid) flecks(k, f, 0, f.len, y0, B1, 41 + f.a[0], { du: 2.4, d: out });
  flecks(k, east, 0.5, su - 0.5, y0, H - 1, 11);
  flecks(k, east, su + 1, east.len, y0, B1, 12, { d: out, not: [{ u0: 21.5, u1: 34.2, y0: 13, y1: 30.6 }] });
  flecks(k, east, su, east.len, T0, H - 1, 13, { not: [{ u0: su, u1: east.len, y0: 40, y1: 44 }] });
  flecks(k, north, 0.4, north.len - 2, y0, B1, 14, { d: out, not: [{ u0: 2.2, u1: 19.2, y0: 12.6, y1: 31 }] });
  flecks(k, run(k, [E, F])[0], 1, 55, 26, H - 2, 15);
  // the two banners (measured: 11.6 m and 15.4 m wide, 13.6 to 30 m up)
  banner(east, 'ydp_b1', 22.1, 33.6, 13.6, 30, out + 0.15);
  banner(north, 'ydp_b2', 3.4, 14, 13.2, 29.8, out + 0.15);
  // names: the store's on the side, the mall's round the front
  east.letters('ydp_dept', 7.2, 41.6, 1.7, { col: rgb(226, 226, 222), side: rgb(120, 120, 120), day: 0.14, night: 1.1, t: 0.2 });
  north.letters('ydp_mall', 12.4, 43, 3.1, { col: rgb(84, 92, 106), side: rgb(40, 44, 50), day: 0.04, night: 1.6, t: 0.3, fit: 21 });
  // lamps in the pavement wash the stone after dark
  for (const f of [...round, north]) f.wash(0, f.len, y0, 34, out + 0.04, rgb(62, 58, 46));
  east.wash(0, su, y0, 34, 0.04, rgb(62, 58, 46));
  east.wash(su + 0.8, east.len, y0, 34, out + 0.04, rgb(62, 58, 46));
  // the ground floor behind its piers
  const low = inset(ring, (i) => (i === 0 ? 2.2 : i <= 9 ? 4.2 : i === 10 ? 4.4 : i <= 16 ? 2 : 0.05)), g = k.faces(low);
  k.cap('metal', ring, y0, L(rgb(196, 194, 188)), true);
  g.forEach((f, i) => {
    if (f.len < 0.3) return;
    const front = f.len > 25 && f.n[0] > 0.8;
    if (front) {
      // doors in the middle under a flat canopy, shop windows and dark uprights either side
      f.rect('stone', 0, 3, 0, y0, 0, L(shade(st, 0.8), 1.2, 0.6));
      fitOut(k, f, 3, f.len, 0.25, 4.3, -0.25, ['clothes', 'beauty', 'lobby', 'beauty', 'shoes'], 3);
      f.box('metal', 3, f.len, 4.3, 4.7, -0.3, 0.05, L(DARK));
      f.glass(3, f.len, 4.7, y0, -0.1, { nu: 34, nv: 1, col: rgb(150, 150, 140), line: 0.05, dark: true, use: 3 });
      k.detail(() => {
        for (let u = 3; u < f.len; u += 0.9) f.box('metal', u, u + 0.07, u > 8 && u < 16 ? 4.7 : 0.2, y0, 0, 0.22, L(rgb(70, 72, 74)));
        f.box('metal', 8, 16, 3.5, 3.75, 0, 2.2, L(rgb(178, 178, 176)), true);
        f.letters('ydp_dept', 12, 3.95, 0.5, { col: rgb(232, 230, 224), side: rgb(110, 110, 108), d: 1.9, day: 0.14, night: 1.2 });
        for (const u of [8.6, 10.5, 12.4, 14.3]) f.frame({ u0: u, u1: u + 1.8, y0: 0.1, y1: 3.3 }, -0.12, 0.06, 0.1, L(rgb(150, 150, 148)));
      });
    } else if (i <= 17 && f.len < 60) {
      if (f.len < 6) f.room(0, f.len, 0.3, 4, 0.03, 5, 3.7, 2);
      f.glass(0, f.len, 0.3, y0, 0, { nu: Math.max(1, Math.round(f.len / 1.3)), nv: 3, col: rgb(96, 98, 94), line: 0.04, dark: true, use: 2 });
      f.rect('stone', 0, f.len, 0, 0.3, 0.01, L(shade(st, 0.7)));
      if (f.len > 14) fitOut(k, f, 1, f.len - 1, 0.3, 4, 0.05, ['beauty', 'shoes', 'clothes'], 5);
    }
  });
  const pier = L(rgb(188, 186, 180));
  for (const u of [1.2, 9.6, 18, 25.4]) if (u < north.len) { const p = north.xz(u, -1.4); k.tube('conc', p[0], p[1], 0.62, 0, y0, pier, 14); }
  for (const u of [28.5, 36.4]) { const p = east.xz(u, -1.1); k.tube('conc', p[0], p[1], 0.62, 0, y0, pier, 14); }
  for (const i of [3, 7]) { const p = round[i].xz(0, -1.5); k.tube('conc', p[0], p[1], 0.62, 0, y0, pier, 14); }
  // the roof: the wall's own thickness, a sunk garden and the plant house (aerial view)
  k.roof('stone', ring, H, 2.4, 1.2, L(PALE), ROOF);
  const yard = inset(ring, 9);
  k.block('conc', yard, H - 2.4, H + 1.5, L(rgb(176, 176, 172)), false, ROOF);
  plant(k, inset(ring, 15), H + 1.5, 21, rgb(150, 152, 152));
  k.detail(() => {
    const [f] = run(k, [yard[1], yard[0]]);
    for (let i = 0; i < 9; i++) { const p = f.xz(3 + i * 2.4, -2); k.shrub(p[0], H - 2.3, p[1], 1, 60 + i); }
  });
}
