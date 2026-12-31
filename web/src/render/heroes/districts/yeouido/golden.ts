// The golden tower at the island's east corner and the gallery at its feet.
import { inset, rgb, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { BLACK, DARK, door, flutes, L, lobby, mast, Plan, roofKit, skin } from './parts';

const GOLD = rgb(204, 176, 128), A: V2 = [1216.55, 4144.05], B: V2 = [1288.8, 4237.4];

/**
 * 249 m to the roof (the map's, and the press's), sixty storeys: two mirror slabs back to back that part at the
 * short ends, where a dark slot runs up between them with a lift in it, and spread at the foot.
 * From a photograph over the river (0.69 m a pixel): 27.6 m wide at the top, straight down to 136 m, 31 m wide at 84,
 * 36 at 45, 42 at the ground; the slot 9.5 m; dark slits at 82, 86, 151, 155 and 238 m.
 */
export function golden(k: Kit) {
  const p = new Plan(k, A, B), U = 49, V0 = -95.6, V1 = -41, slot = 4.7, H = 249;
  const half = (y: number) => 13.2 + (y < 136 ? 7.8 * ((136 - y) / 136) ** 1.2 : 0);
  const ys = [0, 16, 33, 50, 67, 84, 101, 118, 136, 192.5, 234, 238.5, H], g = (y0: number) => ({ col: y0 > 233 && y0 < 238 ? rgb(60, 66, 74) : GOLD, line: 0.05, use: 0 });
  for (let i = 0; i + 1 < ys.length; i++) {
    const y0 = ys[i], y1 = ys[i + 1], a = half(y0), b = half(y1), nv = Math.round((y1 - y0) / 2.04);
    // the broad fronts, a pale rail down each edge of them
    const c = 0.9;
    skin(k, p.p(U + a, y0, V1 - c), p.p(U + a, y0, V0 + c), p.p(U + b, y1, V0 + c), p.p(U + b, y1, V1 - c), 36, nv, g(y0));
    skin(k, p.p(U - a, y0, V0 + c), p.p(U - a, y0, V1 - c), p.p(U - b, y1, V1 - c), p.p(U - b, y1, V0 + c), 36, nv, g(y0));
    const rail = L(rgb(150, 142, 132));
    for (const s of [1, -1]) for (const [v, w] of [[V1, V1 - c], [V0, V0 + c]] as V2[]) {
      const flip = (s > 0) === (v === V1), q: [V3, V3, V3, V3] = [p.p(U + s * (a - 0.5), y0, v), p.p(U + s * a, y0, w), p.p(U + s * b, y1, w), p.p(U + s * (b - 0.5), y1, v)];
      if (flip) k.quad('metal', ...q, rail);
      else k.quad('metal', q[1], q[0], q[3], q[2], rail);
    }
    // the ends: two halves, the slot between them going in four metres
    for (const s of [1, -1]) for (const end of [1, -1]) {
      const v = end > 0 ? V1 : V0, x0 = U + s * slot, xa = U + s * (a - 0.5), xb = U + s * (b - 0.5), n = Math.round((a - slot) / 1.47), out = s !== end;
      if (out) skin(k, p.p(xa, y0, v), p.p(x0, y0, v), p.p(x0, y1, v), p.p(xb, y1, v), n, nv, g(y0));
      else skin(k, p.p(x0, y0, v), p.p(xa, y0, v), p.p(xb, y1, v), p.p(x0, y1, v), n, nv, g(y0));
    }
  }
  const dark = rgb(52, 50, 54);
  for (const [v, w, s] of [[V1, V1 - 4, 1], [V0, V0 + 4, -1]]) {
    const back = s > 0 ? p.face(U + slot, w, U - slot, w) : p.face(U - slot, w, U + slot, w);
    // (Face looks out to the right of its line)
    const f = back.n[0] * -p.t[1] * s + back.n[1] * p.t[0] * s > 0 ? back : s > 0 ? p.face(U - slot, w, U + slot, w) : p.face(U + slot, w, U - slot, w);
    f.glass(0, f.len, 0, 238.5, 0, { nu: 6, nv: 117, col: dark, line: 0.06, use: -1 });
    f.glass(0, f.len, 238.5, H, 3.4, { nu: 6, nv: 5, col: GOLD, line: 0.05 });
    f.rect('metal', 0, f.len, 238.2, 238.5, 3.4, L(DARK));
    for (const u of [0, f.len]) {
      const q = u ? [f.at(u, 0, 0), f.at(u, 0, 4), f.at(u, H, 4), f.at(u, H, 0)] : [f.at(u, 0, 4), f.at(u, 0, 0), f.at(u, H, 0), f.at(u, H, 4)];
      k.quad('metal', q[1], q[0], q[3], q[2], L(rgb(78, 70, 64), 0, 4.1));
    }
    // the lift's glass shaft, a line of lamps beside it, on the river end
    if (s < 0) {
      f.box('glass', f.len * 0.52, f.len * 0.86, 4, 236, 0, 2.2, { col: rgb(96, 82, 66), aux: [-0.05, 0.03, 0] });
      f.box('face', f.len * 0.87, f.len * 0.91, 4, 236, 0, 2.4, { col: rgb(214, 150, 84), aux: [0, 0.9, 0] });
    } else for (const u of [0.33, 0.66]) f.box('metal', f.len * u - 0.2, f.len * u + 0.2, 4, 238, 0, 0.8, L(rgb(96, 88, 78)));
    // the slits of the plant floors across both halves
    for (const y of [82, 85.5, 151, 155]) for (const e of [1, -1]) {
      const q = p.face(U + e * slot, v, U + e * (half(y) - 0.6), v), z = q.n[0] * -p.t[1] * s + q.n[1] * p.t[0] * s > 0 ? q : p.face(U + e * (half(y) - 0.6), v, U + e * slot, v);
      z.box('metal', 0, z.len, y, y + 1.9, 0, 0.35, L(BLACK, 0, 0.3));
    }
  }
  // the foot: doors in both broad fronts under a thin canopy, a dark plinth
  for (const s of [1, -1]) {
    const h = half(0), f = s > 0 ? p.face(U + h, V1, U + h, V0) : p.face(U - h, V0, U - h, V1), g2 = f.n[0] * p.t[0] * s + f.n[1] * p.t[1] * s > 0 ? f : s > 0 ? p.face(U + h, V0, U + h, V1) : p.face(U - h, V1, U - h, V0);
    g2.box('stone', 0, g2.len, 0, 0.7, -1, 0.25, L(rgb(120, 104, 90), 1.5, 0));
    const m = g2.len / 2;
    lobby(g2, m - 7, m + 7, 0.1, 4.2, { d: 0.35, deep: 2.6, wall: rgb(170, 140, 104), col: rgb(120, 96, 66), doors: [m - 4, m, m + 4] });
    g2.box('metal', m - 8, m + 8, 4.2, 4.6, -1.5, 3, L(rgb(156, 124, 84), 1.6, 0));
  }
  // the roof: the sign under its edge, plant, the mast
  const top = p.rect(U - 13.2, U + 13.2, V0, V1);
  k.roof('metal', top, H, 1.4, 0.5, L(rgb(150, 122, 84)));
  roofKit(p, U - 9, U + 9, V0 + 6, V1 - 6, H - 1.4, 3, rgb(150, 150, 150));
  const c = p.xz(U, (V0 + V1) / 2);
  k.box('conc', c[0], H - 1.4, c[1], 5, 6.4, 9, p.yaw, L(rgb(150, 148, 146), 2, 0));
  mast(k, c[0], c[1], H + 5, H + 27, 0.9);
  for (const s of [1, -1]) {
    const f0 = p.face(U + s * 13.2, V0, U + s * 13.2, V1), f = f0.n[0] * p.t[0] * s + f0.n[1] * p.t[1] * s > 0 ? f0 : p.face(U + s * 13.2, V1, U + s * 13.2, V0);
    f.letters('yeouido_64', f.len / 2, H - 5.6, 4, { col: rgb(214, 196, 160), d: 0.3, t: 0.4, night: 1.1, side: rgb(120, 92, 56) });
  }
}

const MILK = rgb(204, 216, 213), STONE = rgb(178, 176, 170);
/**
 * The gallery: a low bar along the street (8.2 m: its glass begins 2.7 m up) before a long four-storey box (17.5 m),
 * all in hollow panes of milky glass a metre wide. Heights from the people on the pavement in a street photograph.
 */
export function museum(k: Kit) {
  const p = new Plan(k, A, B), win = rgb(96, 108, 116);
  const long: V2[] = [p.xz(-28.6, -29.9), p.xz(18.5, -30), p.xz(18.5, -32.5), p.xz(31.2, -32.5), p.xz(31.2, -37), p.xz(33, -39.4), p.xz(65, -39.4), p.xz(67.6, -36.5), p.xz(65, -33), p.xz(118.6, -32.6), p.xz(118.2, 0), p.xz(0, 0), p.xz(-0.3, -2), p.xz(-28.6, -1.9)];
  const H = 17.5, sides = k.faces(long);
  k.block('stone', inset(long, 0.45), 0, H - 0.8, L(STONE, 1.2, 0.6), false, L(rgb(168, 168, 162), 1.2, 1.2));
  for (const f of sides) {
    if (f.len < 8) {
      flutes(f, 0, f.len, 3.4, H, 0.1, 1.1, 0.22, MILK, 0.24, 2);
      f.rect('stone', 0, f.len, 0, 3.4, -0.2, L(STONE, 1.2, 0.6));
      continue;
    }
    const lit = 0.24, e0 = 4.4, e1 = f.len - 4.4;
    // the street's end is hidden low down by the bar
    flutes(f, 0, f.len, 13.6, H, 0.1, 1.05, 0.24, MILK, lit);
    flutes(f, 0, e0, 3.4, 13.5, 0.1, 1.1, 0.24, MILK, lit);
    flutes(f, e1, f.len, 3.4, 13.5, 0.1, 1.1, 0.24, MILK, lit);
    flutes(f, e0, e1, 3.4, 6.8, 0.1, 1.05, 0.24, MILK, lit);
    f.room(e0, e1, 7, 10.2, -0.25, 6, 3.2, 2, rgb(214, 212, 206));
    f.room(e0, e1, 10.4, 13.5, -0.25, 6, 3.1, 2, rgb(214, 212, 206));
    f.box('metal', e0, e1, 10.2, 10.4, -0.4, 0.12, L(rgb(170, 176, 176)));
    for (const y of [3.4, 6.85, 13.55]) f.box('metal', 0, f.len, y - 0.05, y + 0.05, -0.3, 0.16, L(rgb(160, 166, 166)));
    k.detail(() => {
      for (let u = e0 + 0.5; u < e1; u += 1.05) f.box('metal', u - 0.03, u + 0.03, 6.9, 13.5, -0.24, 0.1, L(rgb(196, 204, 204)));
    });
    // the ground floor: glass between stone piers
    const n = Math.max(2, Math.round(f.len / 9)), w = f.len / n;
    for (let i = 0; i < n; i++) {
      f.box('stone', i * w, i * w + 1.1, 0, 3.4, -0.3, 0.02, L(STONE, 0.6, 1.1));
      if (i % 3 === 1) lobby(f, i * w + 1.1, (i + 1) * w, 0.05, 3.2, { d: -0.12, deep: 0.3 + 0.1, wall: rgb(150, 132, 108), col: DARK, doors: [(i + 0.55) * w] });
      else f.room(i * w + 1.1, (i + 1) * w, 0.1, 3.2, -0.12, 5, 3.1, 2, rgb(196, 188, 176));
    }
    f.rect('metal', 0, f.len, 3.2, 3.4, -0.1, L(DARK));
  }
  // rails and paving of the roof terrace, the long glass gable over the escalators, pointing at the tower
  k.detail(() => {
    for (const f of sides) if (f.len > 8) for (let u = 0.6; u < f.len; u += 1.05) f.box('metal', u - 0.05, u + 0.05, H - 0.1, H + 0.12, -0.05, 0.12, L(rgb(170, 176, 176)));
  });
  const y = H - 0.8, w = 4.4, h = 6.4, U = 49, v0 = -5, v1 = -29, n = 9;
  skin(k, p.p(U - w, y, v0), p.p(U - w, y, v1), p.p(U, y + h, v1), p.p(U, y + h, v0), n, 2, { col: rgb(150, 164, 172), line: 0.09, dark: false }, 2.7, 3.6);
  skin(k, p.p(U + w, y, v1), p.p(U + w, y, v0), p.p(U, y + h, v0), p.p(U, y + h, v1), n, 2, { col: rgb(150, 164, 172), line: 0.09, dark: false }, 2.7, 3.6);
  skin(k, p.p(U - w, y, v0), p.p(U + w, y, v0), p.p(U, y + h, v0), p.p(U, y + h, v0), 4, 2, { col: rgb(120, 132, 140), line: 0.09, dark: false });
  skin(k, p.p(U + w, y, v1), p.p(U - w, y, v1), p.p(U, y + h, v1), p.p(U, y + h, v1), 4, 2, { col: rgb(120, 132, 140), line: 0.09, dark: false });
  roofKit(p, 78, 110, -28, -6, y, 8, rgb(186, 188, 186));
  roofKit(p, -20, 20, -26, -8, y, 9, rgb(186, 188, 186));

  // the bar along the street
  const f = k.faces([[1228.35, 4092.65], [1195.55, 4118.15], [1197.85, 4121.3], [1233.9, 4099.7]]).sort((a, b) => b.len - a.len).find((q) => q.n[1] < -0.5)!;
  const D = -5.6, B0 = 2.7, B1 = 8.2, len = f.len;
  flutes(f, 0, len, B0, B1, 0.05, 1.01, 0.26, MILK, 0.3, 4);
  f.box('metal', 0, len, B0 - 0.18, B0, D, 0.02, L(rgb(150, 154, 152), 1.2, 1.2));
  f.rect('stone', 0, len, B0, B1, -0.3, L(STONE, 1.2, 1.2));
  k.quad('stone', f.at(0, B1 - 0.4, -0.3), f.at(len, B1 - 0.4, -0.3), f.at(len, B1 - 0.4, D), f.at(0, B1 - 0.4, D), L(rgb(168, 168, 162), 1.2, 1.2));
  const wall = L(STONE, 1.2, 0.62);
  k.quad('stone', f.at(0, 0, D), f.at(0, 0, -0.1), f.at(0, B1, -0.1), f.at(0, B1, D), wall);
  k.quad('stone', f.at(len, 0, -0.1), f.at(len, 0, D), f.at(len, B1, D), f.at(len, B1, -0.1), wall);
  k.quad('stone', f.at(len, 0, D), f.at(0, 0, D), f.at(0, B1, D), f.at(len, B1, D), wall);
  // below: the doors in a recess, the lit panes, a dark way in, windows on
  f.box('stone', 0, 1.3, 0, B0 - 0.18, D, -0.1, wall);
  lobby(f, 1.3, 7.4, 0.05, B0 - 0.2, { d: -1.2, deep: 4.2, wall: rgb(196, 182, 158), col: rgb(120, 112, 100), doors: [3, 5.6] });
  f.box('stone', 7.4, 9.6, 0, B0 - 0.18, D, -0.3, wall);
  flutes(f, 9.6, 23.2, 0.05, B0 - 0.2, -0.3, 1.1, 0.06, MILK, 0.34, 2);
  lobby(f, 23.2, 25.8, 0.05, B0 - 0.2, { d: -1.2, deep: 4, wall: rgb(92, 74, 58), col: DARK });
  f.box('stone', 25.8, 27, 0, B0 - 0.18, D, -0.3, wall);
  f.box('stone', 27, 30, 0, B0 - 0.18, D, -1.2, L(rgb(92, 76, 62), 0.3, 0));
  lobby(f, 30, len - 1.2, 0.05, B0 - 0.2, { d: -0.6, deep: 4.6, wall: rgb(184, 172, 150), col: DARK, doors: [33, 38] });
  f.box('stone', len - 1.2, len, 0, B0 - 0.18, D, -0.1, wall);
  k.detail(() => {
    for (let i = 0; i <= 41; i++) f.box('metal', (i * len) / 41 - 0.05, (i * len) / 41 + 0.05, B1 - 0.12, B1 + 0.1, -0.2, 0.14, L(rgb(150, 156, 156)));
    for (let i = 0; i <= 41; i++) f.box('metal', (i * len) / 41 - 0.05, (i * len) / 41 + 0.05, B0 - 0.06, B0 + 0.08, -0.2, 0.14, L(rgb(90, 94, 94)));
    door(f, 28.5, 0, -1.1);
  });
  f.letters('yeouido_art1', 8.2, 5, 0.95, { col: rgb(58, 62, 68), d: 0.12, t: 0.12, align: 'left', night: 0, day: 0 });
  f.letters('yeouido_art2', 8.2, 3.75, 0.85, { col: rgb(58, 62, 68), d: 0.12, t: 0.12, align: 'left', night: 0, day: 0 });
}
