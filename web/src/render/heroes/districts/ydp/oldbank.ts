// 영등포·문래·당산·대림: the old bank before the department store (docs/districts/ydp.md).
import { Face, rgb, rng, shade, type Hole, type Kit, type V2 } from '../../kit';
import { bankHall, camera, condenser, doors, drain, gas, meters } from './fittings';
import { DARK, L, ROOF, STEEL } from './parts';

/**
 * Five storeys, 23 m by the photograph (the map has 17). A front of white granite in level courses, two broad piers and a beam with
 * three sunk squares round a tall screen of bronze glass; the hall behind three tall bays between two posts, a bronze porch before
 * them; the sides in big buff slabs with small windows, white coursed corners; a round aerial over the front corner.
 */
export function oldBank(k: Kit) {
  const A: V2 = [-1734.7, 4399.7], B: V2 = [-1742.4, 4379.5], C: V2 = [-1755.5, 4384.75], D: V2 = [-1751.35, 4406.35], H = 23.2;
  const f = new Face(k, A, B), w = f.len, gr = rgb(176, 175, 171), course = 0.74, S = L(gr, 0, course), IN = L(shade(gr, 0.62), 0, course), bz = L(rgb(104, 92, 76)), tan = rgb(122, 107, 92), buff = rgb(137, 123, 109), T = L(buff, 2.9, 1.9), a = 4.7, b = w - 4.5, R = rng(41);
  const blue = rgb(52, 74, 104), pale = rgb(226, 226, 222), groove = L(shade(gr, 0.42));
  const mid: Hole = { u0: a, u1: b, y0: 0, y1: 20.8 }, hatch: Hole = { u0: w - 2.5, u1: w - 1.2, y0: 0.15, y1: 2.35 };
  f.wall('stone', 0, w, 0, H, [mid, hatch], S);
  f.reveal('stone', mid, 1.3, IN);
  k.detail(() => {
    // the open joints of the courses, each long stone a little lighter or darker than the next
    for (const [u0, u1] of [[0, a], [b, w]] as const) for (let i = 1; i * course < H - 0.2; i++) {
      const y = i * course; if (u0 > 1 && y < 2.5) { f.rect('stone', u0, hatch.u0, y - 0.018, y + 0.018, 0.006, groove); continue; }
      f.rect('stone', u0, u1, y - 0.018, y + 0.018, 0.006, groove);
      if (R() < 0.5) { const m = u0 + (u1 - u0) * (R() < 0.5 ? 0 : 0.5), e = m + (u1 - u0) / 2; if (y > 3) f.rect('stone', m, e, y + 0.02, Math.min(H, y + course - 0.02), 0.003, L(shade(gr, 0.93 + R() * 0.12))); }
      if (y > 3) f.rect('stone', (u0 + u1) / 2 + (i % 2 ? 0.7 : -0.7) - 0.008, (u0 + u1) / 2 + (i % 2 ? 0.7 : -0.7) + 0.008, y, y + course, 0.005, groove);
    }
    // what the rain has left under the beam's edge and the cap
    for (let i = 0; i < 26; i++) { const u = R() * w, h = 0.5 + R() * 1.5; if (u > a && u < b) continue; f.rect('stone', u, u + 0.06 + R() * 0.16, H - 0.3 - h, H - 0.3, 0.008, L(shade(gr, 0.8))); }
  });
  // the beam: three sunk squares with lips of stone, a thin cap along the whole front
  for (let i = 0; i < 3; i++) {
    const u = a + ((b - a) * (i + 0.5)) / 3, q = 1.45;
    f.rect('stone', u - q, u + q, 21.25, 22.6, 0.004, L(shade(gr, 0.66)));
    for (const [x0, x1, y0, y1] of [[u - q - 0.1, u + q + 0.1, 21.13, 21.27], [u - q - 0.1, u + q + 0.1, 22.55, 22.69], [u - q - 0.1, u - q, 21.13, 22.69], [u + q, u + q + 0.1, 21.13, 22.69]]) f.box('stone', x0, x1, y0, y1, 0, 0.16, L(gr));
  }
  f.box('stone', -0.05, w + 0.05, H - 0.16, H + 0.02, -0.4, 0.1, L(shade(gr, 1.06), 1.5, 0));
  // ---- the bronze screen: nine bays, a band of stained panels and two panes at each floor, every third fin a pair
  const n = 9, s = (b - a) / n, y0 = 8.4, y1 = 19.3, fl = (y1 - y0) / 4;
  f.box('stone', a, b, y0 - 1.1, y0, -1.3, -0.5, L(tan, 1.44, 0)), f.box('stone', a, b, y1, 20.8, -1.3, -0.5, L(tan, 1.44, 0));
  for (let j = 0; j < 4; j++) {
    const y = y0 + j * fl;
    for (let i = 0; i < n; i++) f.rect('metal', a + i * s, a + (i + 1) * s, y, y + 0.72, -0.98, L([rgb(58, 49, 40), rgb(64, 54, 42), rgb(52, 45, 38)][(i * 2 + j) % 3]));
    f.glass(a, b, y + 0.72, y + fl, -1, { nu: n, nv: 1, col: rgb(36, 35, 32), line: 0.05, dark: true, use: 0 });
  }
  k.detail(() => {
    for (let i = 0; i <= n; i++) for (const e of i % 3 ? [0] : [-0.14, 0.14]) f.box('metal', a + i * s + e - 0.055, a + i * s + e + 0.055, y0, y1, -1, -0.42, bz);
    for (let j = 0; j < 4; j++) for (const h of [0, 0.72, 1.3]) f.box('metal', a, b, y0 + j * fl + h - 0.035, y0 + j * fl + h + 0.035, -1, h === 1.3 ? -0.93 : -0.8, bz);
    // some sashes tipped open
    for (const [i, j] of [[1, 1], [4, 2], [7, 0], [6, 3]]) { const u = a + i * s, y = y0 + j * fl + 0.76; k.quad('glass', f.at(u + 0.1, y, -0.62), f.at(u + s - 0.1, y, -0.62), f.at(u + s - 0.1, y + 0.52, -0.95), f.at(u + 0.1, y + 0.52, -0.95), { col: rgb(74, 74, 66), aux: [0.03, 0.03, -1] }); }
  });
  // ---- the hall: two posts before it, tall glass in bronze, the counters behind
  for (const i of [1, 2]) { const u = a + ((b - a) * i) / 3; f.box('stone', u - 0.35, u + 0.35, 0.5, y0 - 1.1, -1.3, -0.45, S); }
  const back = -1.5, top = 7.3, tr = 3.3;
  bankHall(k, f, a, b, 0.51, 5.2, back - 0.06, { deep: 9, col: blue, name: 'ydp_bankold', atm: 3.6, seed: 61, posters: ['ydp_bk1', 'ydp_bk2'] });
  f.pane(a, b, 0.51, 5.2, back, 0.2, 1.2);
  f.glass(a, b, 5.2, top, back, { nu: 9, nv: 1, col: rgb(50, 47, 41), line: 0.05, dark: true, use: -1 });
  const cw = (b - a) / 9;
  for (let i = 0; i <= 9; i++) f.box('metal', a + i * cw - 0.045, a + i * cw + 0.045, 0.5, top, back - 0.05, back + 0.14, bz);
  for (const y of [0.5, tr, 5.14, top - 0.08]) f.box('metal', a, b, y, y + 0.08, back - 0.05, back + 0.12, bz);
  const mv = (a + b) / 2;
  doors(f, a + cw * 0.06, a + cw * 1.94, 0.56, 2.7, back + 0.02, bz), doors(f, mv - 0.95, mv + 0.95, 0.56, 2.7, back + 0.02, bz);
  k.detail(() => {
    f.box('metal', a, a + 2 * cw, 2.72, 3.26, back + 0.02, back + 0.12, L(blue)), f.letters('ydp_atm', a + cw, 2.87, 0.2, { col: pale, d: back + 0.12, t: 0.02, day: 0.08, night: 1 });
    for (const i of [2, 7, 8]) f.pic('ydp_bk2', a + i * cw + 0.25, a + i * cw + 0.25 + 0.66, 1.5, 2.45, back + 0.006, 0.1, 0, 'sign');
    f.rect('face', a + 2 * cw, b, 1.32, 1.42, back + 0.006, { col: rgb(176, 180, 178), aux: [0.04, 0.12, 0] });
    // lamps sunk in the soffit
    for (let i = 0; i < 6; i++) { const u = a + ((i + 0.5) * (b - a)) / 6, P = (x: number, d: number) => f.at(x, top - 0.005, d); k.quad('lamp', P(u - 0.14, -1.05), P(u + 0.14, -1.05), P(u + 0.14, -0.8), P(u - 0.14, -0.8), L(rgb(255, 232, 196))); }
  });
  k.quad('metal', f.at(a, top, back), f.at(b, top, back), f.at(b, top, -0.45), f.at(a, top, -0.45), L(rgb(104, 92, 78), 1.44, 0));
  f.wash(a, b, 1.2, 7.2, back + 0.16, rgb(60, 46, 30)), f.wash(a + 0.3, b - 0.3, y0, 16, -0.4, rgb(30, 24, 16));
  f.wash(0.2, a - 0.2, 0.6, 9, 0.02, rgb(44, 38, 28)), f.wash(b + 0.2, w - 0.2, 0.6, 9, 0.02, rgb(44, 38, 28));
  // ---- steps, rails, a ramp along the left pier, the bronze porch
  const st = L(rgb(150, 148, 143), 1.2, 0);
  k.cap('stone', [f.xz(a, back), f.xz(b, back), f.xz(b, 0), f.xz(a, 0)], 0.5, L(rgb(146, 144, 139), 0.6, 0.6));
  f.box('stone', a, b, 0, 0.5, -0.1, 0, st);
  for (let i = 0; i < 3; i++) f.box('stone', a - 0.3, b + 0.3, 0, 0.5 - i * 0.165, i * 0.34, (i + 1) * 0.34, st);
  const pc = mv + 0.05, pr = f.part(pc - 1.5, pc + 1.5, 0.95), sides = [pr, new Face(k, pr.xz(0, -1.3), pr.xz(0)), new Face(k, pr.xz(3), pr.xz(3, -1.3))];
  pr.box('stone', -0.1, 3.1, 0, 0.5, -1.3, 0.08, st), pr.box('stone', 0, 3, 0, 0.25, 0.08, 0.42, st);
  for (const q of sides) {
    q.pane(0, q.len, 0.5, 3.2, 0, 0.3, 1.1), q.frame({ u0: 0, u1: q.len, y0: 0.5, y1: 3.2 }, -0.05, 0.1, 0.12, bz, q === pr ? { u: [0.52, 2.48], y: [2.62] } : { y: [2.62] });
    k.detail(() => q.rect('face', 0.08, q.len - 0.08, 1.4, 1.5, 0.01, { col: rgb(182, 186, 184), aux: [0.05, 0.12, 0] }));
  }
  doors(pr, 0.56, 2.44, 0.52, 2.58, 0, bz);
  pr.box('metal', -0.14, 3.14, 3.2, 3.95, -1.4, 0.2, L(rgb(84, 71, 57), 0.6, 0), true);
  pr.letters('ydp_bankold', 1.5, 3.42, 0.34, { col: pale, d: 0.2, t: 0.03, day: 0.1, night: 1.1 });
  k.detail(() => {
    k.quad('lamp', pr.at(1, 3.19, -0.8), pr.at(2, 3.19, -0.8), pr.at(2, 3.19, -0.5), pr.at(1, 3.19, -0.5), L(rgb(255, 240, 214)));
    for (const u of [a + 0.15, a + 3.2, b - 0.15]) { for (const [h, d] of [[0.5, -0.05], [0, 1.15]]) { const q = f.xz(u, d); k.tube('metal', q[0], q[1], 0.024, h, h + 0.92, L(STEEL), 8); } f.wire('metal', [[u, 1.42, -0.05], [u, 0.92, 1.15]], 0.045, L(STEEL)); }
    // at the piers: a plate of bronze with the branch's name, a bell for the wheelchair ramp, the fire brigade's two inlets, a night safe
    f.box('metal', 1.6, 3.1, 2, 2.7, 0, 0.04, L(rgb(112, 94, 66))), f.letters('ydp_bank_ydp', 2.35, 2.25, 0.2, { col: rgb(226, 220, 204), d: 0.04, t: 0.012, day: 0.05, night: 0.2, fit: 1.3 });
    f.box('metal', 3.5, 3.62, 1.1, 1.28, 0, 0.05, L(rgb(190, 192, 190)));
    f.box('metal', b + 0.5, b + 1.1, 0.55, 0.95, 0, 0.05, L(STEEL)); for (const e of [0.65, 0.95]) f.box('metal', b + e - 0.06, b + e + 0.06, 0.66, 0.78, 0.05, 0.2, L(rgb(138, 58, 46)));
    f.box('metal', b + 0.5, b + 1.0, 1.35, 1.85, 0, 0.03, L(rgb(120, 124, 126))), f.box('metal', b + 0.6, b + 0.9, 1.5, 1.62, 0.03, 0.06, L(DARK));
    for (const u of [2.3, w - 2.3]) f.box('metal', u - 0.1, u + 0.1, 3.5, 3.9, 0, 0.14, L(rgb(70, 62, 52)), true);
  });
  // the small door in the right pier
  f.reveal('stone', hatch, 0.5, IN), f.box('metal', hatch.u0, hatch.u1, hatch.y0, hatch.y1, -0.55, -0.45, L(rgb(62, 60, 58)));
  k.detail(() => { f.frame(hatch, -0.45, 0.07, 0.07, L(rgb(90, 88, 84))); f.box('metal', hatch.u1 - 0.22, hatch.u1 - 0.14, 1.1, 1.24, -0.45, -0.36, L(STEEL)); for (let i = 0; i < 5; i++) f.box('metal', hatch.u0 + 0.25, hatch.u1 - 0.25, 0.5 + i * 0.07, 0.53 + i * 0.07, -0.45, -0.42, L(rgb(96, 94, 90))); });
  f.letters('ydp_bankold', mv - 2, 7.6, 0.5, { col: pale, d: -0.5, t: 0.08, day: 0.04, night: 1.1 }), f.letters('ydp_bank_ydp', mv + 2.1, 7.66, 0.36, { col: pale, d: -0.5, t: 0.06, day: 0.04, night: 1 });
  // ---- the sides: big buff slabs, small windows in dark frames, white coursed corners
  const wn = (q: Face, us: V2[], floors: number[], seed: number) => {
    const Z = rng(seed), Hs: Hole[] = floors.flatMap((y) => us.map(([u, x]) => ({ u0: u, u1: u + x, y0: x < 0.9 ? y + 0.5 : y, y1: y + 1.45 })));
    q.wall('stone', 0, q.len, 0, H - 0.2, Hs, T);
    for (const h of Hs) {
      q.reveal('stone', h, 0.2, L(shade(buff, 0.55))), q.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 1, nv: 1, col: rgb(52, 58, 62), line: 0.05, dark: true, use: 0 });
      k.detail(() => {
        q.frame(h, -0.2, 0.06, 0.07, L(rgb(54, 50, 46)), h.u1 - h.u0 > 1 ? { u: [(h.u0 + h.u1) / 2] } : {}), q.box('stone', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.07, h.y0, -0.18, 0.05, L(shade(buff, 0.82)));
        if (Z() < 0.6) q.rect('stone', h.u0 + 0.02 + Z() * 0.1, h.u0 + 0.16 + Z() * 0.1, h.y0 - 0.9 - Z() * 0.7, h.y0 - 0.07, 0.005, L(shade(buff, 0.8)));
      });
    }
    k.detail(() => { for (let i = 1; i * 1.9 < H - 0.3; i++) q.rect('stone', 0, q.len, i * 1.9 - 0.014, i * 1.9 + 0.014, 0.004, L(shade(buff, 0.5))); for (let u = 2.9; u < q.len; u += 2.9) for (let y = 0; y < H - 1; y += 1.9) { const h = Hs.some((o) => u > o.u0 && u < o.u1 && y + 1.9 > o.y0 && y < o.y1); if (!h) q.rect('stone', u - 0.012, u + 0.012, y, Math.min(H - 0.2, y + 1.9), 0.004, L(shade(buff, 0.5))); } });
  };
  const fls = [5.6, 9.6, 13.6, 17.6], north = new Face(k, B, C), west = new Face(k, C, D), south = new Face(k, D, A);
  wn(north, [[1.5, 1.5], [3.7, 1.5], [9.2, 0.6], [11.3, 1.4]], fls, 3), wn(west, [[2, 1.5], [6, 1.5], [10, 1.5], [15, 1.5]], fls, 4), wn(south, [[2, 1.5], [6, 1.5], [11, 1.5]], fls, 5);
  for (const [q, u0, u1] of [[north, -0.1, 0.9], [north, north.len - 0.9, north.len + 0.1], [west, -0.1, 0.8], [south, south.len - 0.9, south.len + 0.1]] as [Face, number, number][]) { q.box('stone', u0, u1, 0, H, -0.2, 0.12, S); k.detail(() => { for (let y = course; y < H; y += course) q.rect('stone', u0, u1, y - 0.018, y + 0.018, 0.126, groove); }); }
  // what the walls carry: drains, cameras, meters, the kitchen's vent, condensers on brackets, a door to the yard with its step and lid
  for (const [q, u] of [[north, 7.6], [west, 13], [west, 19.5], [south, 9]] as [Face, number][]) drain(q, u, 0, H - 0.5, 0, shade(buff, 0.86));
  camera(f, 0.6, 4.4), camera(f, w - 0.6, 4.4), camera(north, 2.9, 4.6), meters(north, 8.4, 1.4, 3), gas(north, 11, 0.9, 4.6);
  for (const [u, y] of [[2, 3.6], [6.4, 3.6], [10.4, 11.5], [15.4, 7.5]]) condenser(west, u + 0.5, y, 0, false, false);
  k.detail(() => {
    north.box('metal', 5.6, 6.7, 0.15, 2.25, -0.02, 0.05, L(rgb(96, 92, 86))), north.box('metal', 6.5, 6.58, 1.1, 1.22, 0.05, 0.11, L(STEEL)), north.box('conc', 5.4, 6.9, 0, 0.14, 0, 0.9, L(rgb(140, 138, 132))), north.box('metal', 5.3, 7, 2.55, 2.63, 0, 0.9, L(rgb(84, 74, 62)), true);
    for (const y of [3.2, 3.6]) north.wire('metal', [[0.95, y, 0.05], [7.4, y, 0.05]], 0.03, L(rgb(96, 92, 86)));
    for (const u of [1.6, 4.4]) { north.box('metal', u, u + 0.9, 2.9, 3.35, 0, 0.05, L(rgb(92, 90, 86), 0, 0.07)); }
  });
  // ---- the roof: concrete, a parapet, the lift house, two bowls of water tanks, condensers, the round aerial at the front corner
  k.roof('stone', [A, B, C, D], H, 1.1, 0.5, L(gr, 1.5, course), ROOF);
  const ry = H - 1.1;
  k.box('conc', -1748.6, ry, 4398.6, 4.4, 3, 3.2, 0.36, L(rgb(150, 146, 138), 1.5, 1.5)), k.box('conc', -1748.6, ry + 3, 4398.6, 4.7, 0.18, 3.5, 0.36, L(rgb(132, 130, 124)));
  for (let i = 0; i < 4; i++) condenser(west, 4 + i * 1.3, ry, -3.4, true);
  k.detail(() => {
    for (const [u, d] of [[13.4, -5.4], [16, -5.8]]) { const q = f.xz(u, d); k.tube('conc', q[0], q[1], 1.02, ry, ry + 0.3, L(rgb(136, 134, 128)), 18), k.tube('metal', q[0], q[1], 0.98, ry + 0.3, ry + 1.5, L(rgb(178, 180, 174), 0, 0.4), 20), k.tube('metal', q[0], q[1], 0.3, ry + 1.5, ry + 1.62, L(STEEL), 12); }
    const g = new Face(k, [-1746.4, 4401.3], [-1747.2, 4399.2]); g.box('metal', 0.4, 1.3, ry + 0.05, ry + 2.1, 0.3, 0.42, L(rgb(92, 98, 102)));
    for (let i = 0; i < 4; i++) { const q = f.xz(6 + i * 1.8, -8 - (i % 2)); k.tube('metal', q[0], q[1], 0.15, ry, ry + 0.7, L(STEEL), 10), k.tube('metal', q[0], q[1], 0.25, ry + 0.7, ry + 0.84, L(shade(STEEL, 0.8)), 10); }
    f.wire('metal', [[2, ry + 0.16, -1.4], [w - 2, ry + 0.16, -1.4]], 0.08, L(rgb(120, 120, 116)));
    const c = f.xz(w - 3.2, -1.6), y = H + 0.95; k.tube('metal', c[0], c[1], 0.1, ry, y, L(STEEL), 8);
    const q = f.part(w - 4.4, w - 2, -1.4), P = (r: number, i: number): V2 => [1.2 + Math.cos(i * 0.2618) * r, y + Math.sin(i * 0.2618) * r];
    const dish = (r0: number, r1: number, d0: number, d1: number, c: number) => { for (let i = 0; i < 24; i++) k.quad('metal', q.at(...P(r0, i), d0), q.at(...P(r1, i), d1), q.at(...P(r1, i + 1), d1), q.at(...P(r0, i + 1), d0), L(rgb(c, c, c - 4))); };
    dish(0.02, 0.5, 0, 0.05, 186), dish(0.5, 0.92, 0.05, 0.16, 194), dish(0.92, 1.18, 0.16, 0.3, 202), q.plate('metal', Array.from({ length: 24 }, (_, i) => P(1.18, i)), -0.06, -0.01, L(rgb(168, 168, 164)));
    for (const i of [2, 10, 18]) q.wire('metal', [[...P(1.1, i), 0.26], [1.2, y, 0.95]], 0.03, L(STEEL)); q.box('metal', 1.12, 1.28, y - 0.08, y + 0.08, 0.9, 1.08, L(rgb(70, 72, 74)));
  });
  // ---- before it: paving, two long beds in granite with clipped shrubs, a propped tree, bollards, a board of today's rates
  k.cap('stone', [f.xz(0, 0), f.xz(w, 0), f.xz(w, 3.4), f.xz(0, 3.4)], 0.02, L(rgb(118, 115, 110), 0.6, 0.3, 0.5));
  for (const [u0, u1] of [[0.2, a - 0.6], [b + 0.6, w - 2.8]]) {
    f.box('stone', u0, u1, 0, 0.45, 0.35, 1.5, L(shade(gr, 0.86), 1.1, 0)), f.rect('conc', u0, u0, 0, 0, 0, L(gr));
    k.cap('conc', [f.xz(u0 + 0.12, 0.47), f.xz(u1 - 0.12, 0.47), f.xz(u1 - 0.12, 1.38), f.xz(u0 + 0.12, 1.38)], 0.456, L(rgb(66, 55, 45)));
    k.detail(() => { for (let u = u0 + 0.4, i = 0; u < u1 - 0.2; u += 0.55, i++) { const q = f.xz(u, 0.75 + (i % 2) * 0.35); k.shrub(q[0], 0.4, q[1], 0.5 + R() * 0.12, 300 + i + Math.round(u0)); } });
  }
  k.detail(() => {
    const t = f.xz(1.7, 2.6); k.tube('conc', t[0], t[1], 0.09, 0, 3, L(rgb(84, 70, 58)), 8);
    for (let i = 0; i < 3; i++) { const g = i * 2.094, e: V2 = [t[0] + Math.cos(g) * 0.75, t[1] + Math.sin(g) * 0.75]; k.bar('conc', [e[0], 0, e[1]], [t[0], 1.6, t[1]], 0.06, 0.06, L(rgb(142, 116, 84))); }
    for (const [x, y, z, r] of [[0, 2.5, 0, 1.3], [0.5, 3.1, 0.3, 1.1], [-0.5, 3, -0.3, 1.1], [0.1, 3.9, 0, 0.95]]) k.shrub(t[0] + x, y, t[1] + z, r, 340 + Math.round(y * 10));
    for (let i = 0; i < 6; i++) { const q = f.xz(3.9 + i * 2.5, 3.1); k.tube('stone', q[0], q[1], 0.1, 0, 0.78, L(shade(gr, 0.9)), 12), k.tube('metal', q[0], q[1], 0.104, 0.6, 0.66, L(rgb(190, 184, 150)), 12); }
    const g = f.part(b - 1.1, b - 0.3, 1.5); g.box('metal', 0, 0.8, 0.25, 1.5, -0.04, 0.04, L(rgb(60, 58, 56)), true), g.pic('ydp_bk1', 0.06, 0.74, 0.32, 1.44, 0.045, 0.1, 0, 'sign'); for (const u of [0.08, 0.68]) g.box('metal', u, u + 0.05, 0, 0.25, -0.2, 0.2, L(rgb(60, 58, 56)));
  });
}
