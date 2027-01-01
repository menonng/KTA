// The national museum (서빙고로 137): a wall 400 m long with one great opening under its roof, the glass drum of the
// exhibition hall in it, the steps up to the view of 남산, and before it terraces, pines and the mirror pond.
import { guest } from '../../indoors';
import { Face, rgb, rng, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { hedge, inset, L, louvres, plant, railing, STEEL } from './parts';
import { between } from './towers';

const LONG: V2[] = [[4637.9, 3680.05], [4646.4, 3680.05], [4647.25, 3663.55], [4638.7, 3661.85], [4640.3, 3639.6], [4646, 3635.2], [4734.15, 3633.15], [4733.5, 3648.75], [4853.75, 3652.75], [4854.55, 3640.55], [4924.85, 3642], [4925.8, 3632.15], [4936.9, 3628.15], [4973.7, 3627.4], [4972.5, 3648.05], [4997.05, 3650.2], [4996.25, 3663.2], [5016.95, 3667.85], [5016.8, 3673.2], [5034.6, 3679.6], [5033.55, 3693.3], [5017.35, 3696.7], [5017.25, 3709.2], [5042.5, 3714.35], [5041.8, 3729.25], [4752.95, 3717.4], [4753.1, 3708.65], [4656.05, 3711.25], [4657.05, 3693.1], [4637.2, 3689.3]];
/** The near edge of the pond's water as the map draws it (seoul.plains.json, render/plains.ts). */
const KERB: V2[] = [[4709.4, 3834], [4709.2, 3822], [4710.8, 3814], [4714.4, 3806.6], [4720, 3800.6], [4728, 3796.2], [4740, 3794.6], [4750, 3793.4], [4765, 3793], [4779, 3793.6], [4788, 3796.2], [4799, 3798.8], [4806, 3802.6], [4811, 3807.6], [4815.6, 3812.4], [4826, 3813]];
/** The land over the floor of the building's front (from seoul.terrain.bin), 20 m apart from (4700, 3720) on. */
const LAND = [[-1, -1, -1, -0.9, -0.8, -0.6, -0.4, -0.1, 0.1], [-1.1, -1.1, -1, -0.9, -0.7, -0.5, -0.3, 0, 0.2], [-1.2, -1.2, -1.1, -1.1, -0.9, -0.5, -0.1, 0.1, 0.4], [-1.3, -1.3, -1.3, -1.3, -1.1, -0.4, 0.3, 0.1, 0.3], [-1.4, -1.5, -1.5, -1.6, -1.5, -1, -0.1, -0.4, 0.1], [-1.4, -1.6, -1.6, -1.6, -1.7, -1.8, -1.6, -1.1, -0.2], [-1.3, -1.5, -1.6, -1.6, -1.7, -1.8, -1.7, -1.4, -0.3], [-1.2, -1.5, -1.5, -1.5, -1.3, -1.5, -1.6, -1.2, -0.1], [-1.2, -1.4, -1.5, -1.4, -1.3, -1.3, -1.1, -0.6, 0.3], [-1.4, -1.4, -1.4, -1.1, -0.7, -0.4, -0.2, 0.1, 0.7]];
const land = (x: number, z: number) => {
  const f = (v: number, n: number) => { const q = Math.max(0, Math.min(n - 1.001, v)); return [Math.floor(q), q % 1]; }, [i, a] = f((z - 3720) / 20, 10), [j, b] = f((x - 4700) / 20, 9);
  return (LAND[i][j] * (1 - b) + LAND[i][j + 1] * b) * (1 - a) + (LAND[i + 1][j] * (1 - b) + LAND[i + 1][j + 1] * b) * a;
};

/**
 * Plan and height (43 m) from the map; the opening, the drum and what hangs on the walls scaled from design-plus 2026-08 and
 * mediahub 2023-06 photographs (a door of the drum 2.7 m: its stone foot 6 m, five rows of panes over it). The stairs up from
 * the walk in the south are on the map as a path only: their shape is a guess.
 */
export function museum(k: Kit) {
  const wall = L(170, 171, 170, 1.8, 0.9), pale = L(184, 183, 178, 1.8, 0.9), dim = L(150, 149, 146, 1.8, 0.9), R = rng(372), top = 43, y0 = 8.6, y1 = 34.4, x0 = 4758, x1 = 4818;
  const roof = L(150, 150, 146, 3, 3), dark = L(58, 62, 64), rail = L(168, 172, 173), bronze = L(150, 148, 138);
  const quads = (pts: V3[], m: 'stone' | 'metal', l: ReturnType<typeof L>) => k.quad(m, pts[0], pts[1], pts[2], pts[3], l);
  // ---- the two long masses: big slabs, a coping, a clerestory down the spine of the eastern one
  const S = new Face(k, [4752.95, 3717.4], [5041.8, 3729.25]), us = (x: number) => (x - 4752.95) / S.t[0];
  const low: Hole[] = Array.from({ length: 9 }, (_, i) => ({ u0: 196 + i * 9.4, u1: 201.4 + i * 9.4, y0: 1, y1: 5.4 })), big: Hole = { u0: 98, u1: 116, y0: 11, y1: 26 };
  for (const r of [between(LONG, 4600, x0), between(LONG, x1, 5100)]) {
    for (const f of k.faces(r)) {
      if (f.len < 0.2) continue;
      if (f.len > 150 && f.n[1] > 0.9) { const s = us(x1); S.wall('stone', s, S.len, 0, top, [big, ...low], wall); }
      else f.rect('stone', 0, f.len, 0, top, 0, f.len > 30 ? wall : pale);
      f.box('stone', 0, f.len, top - 0.5, top + 0.2, -0.6, 0.1, pale);
      f.box('stone', 0, f.len, 0, 0.9, 0, 0.14, L(138, 137, 133, 1.8, 0.9));
    }
    k.cap('conc', r, top - 0.6, roof);
  }
  { const sky = [4838, 4990], z = 3676, w = 5.5, g = rgb(96, 116, 122); // (the glazed ridge over the hall one walks along)
    for (const s of [-1, 1]) { const a: V3 = [sky[s > 0 ? 0 : 1], top - 0.4, z + s * w], b: V3 = [sky[s > 0 ? 1 : 0], top - 0.4, z + s * w]; k.quad('glass', a, b, [b[0], top + 2, z], [a[0], top + 2, z], { col: g, aux: [0.03, 0.03, 0] }, [[0, 0], [76, 0], [76, 3], [0, 3]]); }
    k.detail(() => { for (let x = sky[0]; x <= sky[1]; x += 4) for (const s of [-1, 1]) k.bar('metal', [x, top - 0.35, z + s * w], [x, top + 2.06, z], 0.12, 0.16, STEEL); });
    for (const x of sky) k.box('metal', x, top - 0.6, z, 0.3, 2.7, w, 0, STEEL);
    plant(k, [[4846, 3690], [4985, 3694], [4985, 3706], [4846, 3702]], top - 0.6, 77, 16), plant(k, [[4662, 3690], [4750, 3688], [4750, 3702], [4662, 3704]], top - 0.6, 78, 10); }

  // ---- the opening: roof and its lattice over a floor of granite
  const gap = between(LONG, x0, x1), sx0 = 4770.5, sx1 = 4785.5, sz = 3700;
  k.cap('conc', gap, top - 0.6, roof), k.cap('metal', inset(gap, 0.1), y1 + 0.9, L(44, 46, 47), true);
  for (const r of [between(gap, x0, sx0), between(gap, sx1, x1), [[sx0, 3655], [sx1, 3655], [sx1, sz], [sx0, sz]] as V2[]]) k.cap('stone', r, y0, L(124, 124, 122, 1.2, 0.6));
  k.detail(() => {
    const G = L(146, 146, 142);
    for (let x = x0 + 0.6; x < x1; x += 1.2) k.bar('metal', [x, y1 + 0.2, 3650], [x, y1 + 0.2, 3717], 0.07, 0.4, G);
    for (let z = 3650.4; z < 3717; z += 1.2) k.bar('metal', [x0, y1 + 0.2, z], [x1, y1 + 0.2, z], 0.07, 0.4, G);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 14; j++) { const x = x0 + 3 + i * 4.8, z = 3652 + j * 4.8; if (Math.hypot(x - 4797, z - 3680) < 20) continue; k.box('lamp', x, y1 - 0.06, z, 0.3, 0.05, 0.3, 0, { col: rgb(236, 224, 196) }, true); }
  });
  for (const f of k.faces(gap)) if (Math.abs(f.b[1] - f.a[1]) < 6 && f.len > 30) {
    const south = f.n[1] > 0;
    f.rect('stone', 0, f.len, y1, top, 0, wall), f.box('stone', 0, f.len, top - 0.5, top + 0.2, -0.6, 0.1, pale);
    f.box('stone', 0, f.len, y1 - 0.02, y1 + 0.5, -1.6, 0, wall, true);
    const b = new Face(k, f.xz(f.len, -1.6), f.xz(0, -1.6)); b.rect('stone', 0, b.len, y1, y1 + 2, 0, wall);
    if (south) {
      // terraces before it: courses of stone drawn back one over another, light between them after dark; the stair through them
      for (const [a, c] of [[0, sx0 - 0.5 - x0], [sx1 + 0.5 - x0, f.len]]) for (let i = 0; i < 7; i++) {
        f.box('stone', a, c, i * 1.23, i * 1.23 + 0.95, -4.4, -i * 0.5, pale), f.rect('stone', a, c, i * 1.23 + 0.95, i * 1.23 + 1.23, -0.4 - i * 0.5, dim), f.rect('face', a, c, i * 1.23 + 1.1, i * 1.23 + 1.2, -0.38 - i * 0.5, { col: rgb(232, 218, 182), aux: [0, 0.8, 0] });
        if (i < 6) f.wash(a, c, i * 1.23 + 1.24, i * 1.23 + 2.2, -0.48 - i * 0.5, rgb(104, 92, 64));
      }
      railing(k, [f.xz(0, -3.6), f.xz(sx0 - 0.5 - x0, -3.6)], y0), railing(k, [f.xz(sx1 + 0.5 - x0, -3.6), f.xz(f.len, -3.6)], y0);
      // steps of the same stone, a slope beside them, rails
      const n = 50, t = (3717.4 - sz) / n, h = y0 / n, W = new Face(k, [sx0, 3717.4], [sx1, 3717.4]);
      for (let i = 0; i < n; i++) W.rect('stone', 0, W.len, i * h, (i + 1) * h, -i * t, L(122, 121, 118, 1.5, 0)), k.quad('stone', W.at(0, (i + 1) * h, -i * t), W.at(W.len, (i + 1) * h, -i * t), W.at(W.len, (i + 1) * h, -(i + 1) * t), W.at(0, (i + 1) * h, -(i + 1) * t), L(136, 135, 132, 1.5, 0));
      for (const [u, q] of [[-0.5, 0], [W.len, W.len]]) W.box('stone', u, u + 0.5, 0, y0 + 0.02, -17.4, 0.3, pale), q || W.box('stone', -0.5, 0, y0, y0 + 0.02, -17.4, 0.3, pale);
      k.detail(() => {
        for (const u of [0.15, 5, 10, W.len - 0.15]) { k.bar('metal', W.at(u, 0.95, 0), W.at(u, y0 + 0.95, -17.4), 0.05, 0.05, rail), k.bar('metal', W.at(u, 0.6, 0), W.at(u, y0 + 0.6, -17.4), 0.03, 0.03, rail); for (let i = 0; i <= 10; i++) k.bar('metal', W.at(u, (i * y0) / 10, -i * 1.74), W.at(u, (i * y0) / 10 + 0.95, -i * 1.74), 0.04, 0.04, rail); }
        for (let i = 0; i < n; i += 1) W.rect('metal', 0.3, W.len - 0.3, (i + 1) * h - 0.035, (i + 1) * h - 0.01, -i * t + 0.004, L(92, 92, 90));
      });
    } else {
      // the far side: two piers, a slotted beam over them
      for (const u of [13.5, 31]) { const p = [f.xz(u, 0), f.xz(u + 4.4, 0), f.xz(u + 4.4, -4.4), f.xz(u, -4.4)]; k.block('stone', p, 0, y1 + 0.4, wall); }
      for (let i = 0; i < 26; i++) b.box('metal', 3 + i * 2.1, 3.9 + i * 2.1, y1 + 0.45, y1 + 1.7, 0, 0.03, dark);
    }
  }
  for (const f of k.faces(gap)) if (Math.abs(f.b[1] - f.a[1]) > 30) {
    const g = new Face(k, f.b, f.a), e = g.a[0] > 4800; // (looking into the opening)
    for (let i = 0; i < 6; i++) g.wash((g.len * i) / 6, (g.len * (i + 1)) / 6, y0 + 0.1, y1 + 14, 0.05, rgb(122, 110, 86)), g.wash((g.len * i) / 6, (g.len * (i + 1)) / 6, y1, y0 - 8, 0.06, rgb(122, 110, 86));
    k.detail(() => { // doors in its foot, a strip of window high up, slabs standing a hand's breadth out of the rest
      for (const [u, w] of e ? [[6, 3]] : [[12, 3], [44, 4]]) g.box('metal', u, u + w, y0, y0 + 2.6, 0, 0.06, L(96, 98, 98, 1, 0)), g.box('metal', u - 0.15, u + w + 0.15, y0 + 2.6, y0 + 2.75, 0, 0.16, STEEL);
      for (let i = 0; i < 14; i++) { const u = Math.floor(R() * (g.len / 1.8 - 2)) * 1.8, y = 9 + Math.floor(R() * 24) * 0.9; g.box('stone', u, u + 1.8, y, y + 0.9, 0, 0.07, L(168 + R() * 16, 168 + R() * 14, 163 + R() * 12, 1.8, 0.9)); }
    });
  }
  // ---- inside it: wide steps to the platform in the north, from which one sees the mountain
  const PY = y0 + 6, SZ0 = 3661, SZ1 = 3676.5, U = new Face(k, [4760.2, SZ1], [4780.2, SZ1]), n = 36, t = (SZ1 - SZ0) / n, h = 6 / n;
  for (let i = 0; i < n; i++) U.rect('stone', 0, U.len, y0 + i * h, y0 + (i + 1) * h, -i * t, L(128, 128, 125, 2, 0)), k.quad('stone', U.at(0, y0 + (i + 1) * h, -i * t), U.at(U.len, y0 + (i + 1) * h, -i * t), U.at(U.len, y0 + (i + 1) * h, -(i + 1) * t), U.at(0, y0 + (i + 1) * h, -(i + 1) * t), L(156, 156, 152, 2, 0));
  const ramp: V2[] = [[0, y0], [t * n, y0], [t * n, PY]];
  { const e = new Face(k, [4780.2, SZ1], [4780.2, SZ0]), w = new Face(k, [4760.2, SZ0], [4760.2, SZ1]); e.plate('stone', ramp, -0.02, 0, wall), w.plate('stone', ramp.map(([u, y]) => [w.len - u, y] as V2), -0.02, 0, wall); }
  const P0: V2[] = [[4758.1, 3649.2], [4817.9, 3651.4], [4817.9, SZ0], [4758.1, SZ0]];
  k.block('stone', P0, y0, PY, wall, false, L(156, 155, 151, 1.2, 0.6)), railing(k, [[4758.4, 3649.6], [4817.6, 3651.8]], PY), railing(k, [[4780.4, SZ0 - 0.2], [4784, SZ0 - 0.2]], PY);
  k.detail(() => {
    for (const u of [0.1, 6.4, 8.8, 19.9]) { k.bar('metal', U.at(u, y0 + 0.95, 0), U.at(u, PY + 0.95, -t * n), 0.05, 0.05, rail), k.bar('metal', U.at(u, y0 + 0.5, 0), U.at(u, PY + 0.5, -t * n), 0.03, 0.03, rail); for (let i = 0; i <= 8; i++) k.bar('metal', U.at(u, y0 + (i * 6) / 8, (-i * t * n) / 8), U.at(u, y0 + (i * 6) / 8 + 0.95, (-i * t * n) / 8), 0.04, 0.04, rail); }
    // (the smooth slope between the two runs)
    k.quad('stone', U.at(6.6, y0 + 0.12, 0.05), U.at(8.6, y0 + 0.12, 0.05), U.at(8.6, PY + 0.06, -t * n), U.at(6.6, PY + 0.06, -t * n), L(140, 140, 137, 0, 2.4));
    // people who rest on them
    for (const [u, i, turn] of [[2, 8, 0], [2.8, 8, 0.3], [4.2, 14, -0.2], [11, 5, 0.1], [11.7, 5, 0], [12.4, 6, -0.3], [17.3, 20, 0]]) { const p = U.at(u, y0 + (i + 1) * h, -(i + 0.55) * t); guest(k, p[0], p[1] + 0.02, p[2], turn, true, rgb(70, 76, 90), rgb(26, 22, 20), 1); }
    for (const [x, z, a] of [[4773, 3693, 0.6], [4774, 3693.4, -2.4], [4786, 3708, 2.8], [4803, 3708, 3], [4804.2, 3708.3, 2.7], [4812, 3705.5, 4]]) guest(k, x, y0, z, a, false, rgb(70, 76, 90), rgb(26, 22, 20), 1);
  });

  // ---- the drum: a foot of stone with the doors in it, panes leaning out over it, a ring of steel under the lattice
  const c: V2 = [4797, 3680], N = 52, pt = (a: number, r: number): V2 => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], at = (a: number, r: number, y: number): V3 => { const p = pt(a, r); return [p[0], y, p[1]]; }, D = Math.PI / 180;
  const seg = (a1: number, a0: number, r: number) => new Face(k, pt(a1, r), pt(a0, r)); // (from a1 down to a0: it looks out)
  const B = 18.4, A0 = 54 * D, A1 = 150 * D, step = (2 * Math.PI) / N, rows = [PY, PY + 3.2, PY + 7.4, PY + 11.6, PY + 15.8, y1 - 0.3], rad = (y: number) => 16.9 + ((y - PY) / (y1 - PY)) * 1.7;
  const gl = [rgb(96, 114, 114), rgb(90, 110, 110), rgb(102, 118, 116)];
  for (let i = 0; i < N; i++) {
    const a = i * step, b = a + step, m = a + step / 2, door = m > A0 && m < A1, tall = m < A0 && m > -2 * D, f = seg(b, a, B);
    if (tall) { // here the glass comes down to the floor: a row of white panes, a row of green
      for (const [p, q, col] of [[y0 + 0.15, y0 + 3, rgb(150, 164, 164)], [y0 + 3, PY - 0.1, rgb(128, 148, 148)]] as [number, number, RGB][]) f.glass(0, f.len, p, q, -0.1, { nu: 1, nv: 1, col: i % 5 ? col : rgb(70, 120, 118), line: 0.04, dark: false, use: 3 });
      f.box('stone', 0, f.len, y0, y0 + 0.15, -0.3, 0.05, dim), f.box('metal', 0, f.len, PY - 0.12, PY, -1.6, 0.12, bronze);
    } else {
      f.rect('stone', 0, f.len, door ? y0 + 2.9 : y0, PY, 0, L(176, 175, 171, 1.13, 0.6), i * 2.25);
      f.box('stone', 0, f.len, PY - 0.12, PY + 0.06, -1.6, 0.1, pale);
    }
    for (let j = 0; j < 5; j++) {
      const p = rows[j], q = rows[j + 1], u = i * 7 + j * 3;
      k.quad('glass', at(b, rad(p), p), at(a, rad(p), p), at(a, rad(q), q), at(b, rad(q), q), { col: shade(gl[(i * 5 + j * 3) % 3], 0.94 + ((i * 7 + j) % 5) * 0.03), aux: [0.035, 0.02, 3] }, [[u, j], [u + 1, j], [u + 1, j + 1], [u, j + 1]]);
    }
    k.detail(() => {
      k.bar('metal', at(a, rad(PY) + 0.06, PY), at(a, rad(y1) + 0.06, y1 - 0.3), 0.07, 0.16, bronze, [Math.cos(a), 0, Math.sin(a)]);
      for (let j = 1; j < 5; j++) k.bar('metal', at(b, rad(rows[j]) + 0.03, rows[j]), at(a, rad(rows[j]) + 0.03, rows[j]), 0.07, 0.09, bronze);
      k.bar('metal', at(b, rad(rows[1]) + 0.42, rows[1]), at(a, rad(rows[1]) + 0.42, rows[1]), 0.1, 0.1, rail), k.bar('metal', at(a, rad(rows[1]), rows[1]), at(a, rad(rows[1]) + 0.42, rows[1]), 0.05, 0.05, rail);
    });
    const e = [at(b, 19.9, y1 - 0.35), at(a, 19.9, y1 - 0.35), at(a, 19.9, y1 + 0.9), at(b, 19.9, y1 + 0.9)];
    quads(e, 'metal', STEEL), quads([at(b, 18.5, y1 - 0.35), at(a, 18.5, y1 - 0.35), at(a, 19.9, y1 - 0.35), at(b, 19.9, y1 - 0.35)].reverse(), 'metal', L(158, 161, 162));
    k.detail(() => quads([at(b, 19.1, y1 - 0.37), at(a, 19.1, y1 - 0.37), at(a, 19.5, y1 - 0.37), at(b, 19.5, y1 - 0.37)].reverse(), 'metal', dark));
  }
  // doors: three straight runs of glazing behind the stone's lip
  for (let i = 0; i < 3; i++) {
    const a1 = A1 - (i * (A1 - A0)) / 3, a0 = A1 - ((i + 1) * (A1 - A0)) / 3, f = seg(a1, a0, B - 0.02), w = f.len, arc: V2[] = Array.from({ length: 7 }, (_, j) => pt(a1 + ((a0 - a1) * j) / 6, B)), g = i ? 0 : 4.6, hi = y0 + 2.9;
    k.cap('metal', arc, hi, L(120, 122, 122, 0.9, 0.9), true);
    if (g) f.rect('metal', 0, g, y0, hi, 0, L(112, 110, 108, 1.15, 1.45)), k.detail(() => f.box('face', 1.9, 2.3, y0 + 1.5, y0 + 1.95, 0, 0.04, { col: rgb(206, 190, 96), aux: [0.15, 0.3, 0] }));
    fitOut(k, f, g, w, y0, hi, 0, ['lobby'], 11 + i);
    k.detail(() => {
      for (let u = g; u <= w + 0.01; u += (w - g) / Math.round((w - g) / 1.1)) f.box('metal', Math.max(0, u - 0.04), Math.min(w, u + 0.04), y0, hi, -0.06, 0.07, dark);
      for (const y of [y0 + 0.06, y0 + 2.25, hi - 0.06]) f.box('metal', g, w, y - 0.05, y + 0.05, -0.06, 0.07, dark);
      for (let u = g + 1.1; u < w - 2.4; u += 3.3) for (const s of [0.96, 1.2]) f.box('metal', u + s, u + s + 0.04, y0 + 0.8, y0 + 1.6, 0.09, 0.14, rail);
      // one pair turns: a round of glass standing out under a flat lid
      if (i === 1) { const p = f.xz(w * 0.72, 0.5); for (let j = 0; j < 14; j++) { const q = (j / 14) * 6.2832, o = ((j + 1) / 14) * 6.2832; if (j % 7 > 1) k.quad('pane', [p[0] + Math.cos(o) * 1.5, y0, p[1] + Math.sin(o) * 1.5], [p[0] + Math.cos(q) * 1.5, y0, p[1] + Math.sin(q) * 1.5], [p[0] + Math.cos(q) * 1.5, y0 + 2.3, p[1] + Math.sin(q) * 1.5], [p[0] + Math.cos(o) * 1.5, y0 + 2.3, p[1] + Math.sin(o) * 1.5], { col: [1, 1, 1], aux: [0.2, 1, 0] }); k.bar('metal', [p[0] + Math.cos(q) * 1.5, y0, p[1] + Math.sin(q) * 1.5], [p[0] + Math.cos(q) * 1.5, y0 + 2.3, p[1] + Math.sin(q) * 1.5], 0.05, 0.05, rail); } k.tube('metal', p[0], p[1], 1.58, y0 + 2.3, y0 + 2.75, L(140, 142, 142), 20); for (const q of [0.4, 1.97]) k.bar('metal', [p[0] - Math.cos(q) * 1.4, y0 + 1.1, p[1] - Math.sin(q) * 1.4], [p[0] + Math.cos(q) * 1.4, y0 + 1.1, p[1] + Math.sin(q) * 1.4], 0.04, 2.1, L(120, 132, 132)); }
      f.box('conc', g + 0.4, w - 0.4, y0, y0 + 0.03, 0.3, 2.2, L(52, 54, 56));
      f.box('metal', w * 0.3, w * 0.3 + 0.7, y0, y0 + 2, 1.7, 1.78, L(54, 70, 92), true), f.rect('face', w * 0.3 + 0.08, w * 0.3 + 0.62, y0 + 0.5, y0 + 1.9, 1.785, { col: rgb(196, 200, 200), aux: [0.05, 0.3, 0] });
    });
  }
  { const f = seg(117 * D, 105 * D, B), g = seg(92 * D, 82 * D, B), ink = { col: rgb(56, 58, 58), d: 0.14, t: 0.05, day: 0.02, night: 0.1 };
    f.letters('yongsan_exh', f.len / 2, y0 + 4.5, 0.66, ink), f.letters('yongsan_exh_en', f.len / 2, y0 + 3.95, 0.34, ink), k.detail(() => { g.letters('yongsan_in', g.len / 2, y0 + 4.35, 0.36, ink), g.letters('yongsan_in_en', g.len / 2, y0 + 4, 0.2, ink); }); }
  // a low wing between the drum and the eastern wall: a glass door below, a balcony on it
  { const f = new Face(k, [4811.5, 3692.5], [x1, 3692.5]); f.rect('stone', 0, f.len, y0 + 3.4, PY, 0, wall), f.glass(0, f.len, y0, y0 + 3.4, -0.4, { nu: 5, nv: 2, col: rgb(84, 104, 104), line: 0.05, use: 0 }); k.cap('stone', [f.xz(0), f.xz(f.len), f.xz(f.len, -6), f.xz(0, -6)], PY, dim), railing(k, [f.xz(0, -0.2), f.xz(f.len, -0.2)], PY); k.detail(() => { for (let i = 0; i <= 5; i++) f.box('metal', (f.len * i) / 5 - 0.04, (f.len * i) / 5 + 0.04, y0, y0 + 3.4, -0.45, -0.3, dark); }); }
  k.detail(() => {
    // posts and belts of the queue, bowls of green, seats of stone by the west wall
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const x = 4786 + i * 2.3, z = 3702.2 + j * 1.7; k.tube('metal', x, z, 0.16, y0, y0 + 0.03, dark, 10), k.tube('metal', x, z, 0.03, y0 + 0.03, y0 + 0.95, dark, 6); if (i < 7 && (i + j) % 5) k.bar('metal', [x, y0 + 0.9, z], [x + 2.3, y0 + 0.9, z], 0.015, 0.05, L(146, 96, 48)); }
    for (const [x, z] of [[4766, 3700], [4767.9, 3700.4], [4766.9, 3702], [4788, 3711.4], [4790, 3711.8], [4792, 3711.4], [4807, 3711.8], [4809, 3711.4]]) {
      for (let j = 0; j < 14; j++) for (const [r0, h0, r1, h1] of [[0.34, 0, 0.72, 0.26], [0.72, 0.26, 0.9, 0.6]]) { const a = (j / 14) * 6.2832, b = ((j + 1) / 14) * 6.2832; k.quad('conc', [x + Math.cos(b) * r0, y0 + h0, z + Math.sin(b) * r0], [x + Math.cos(a) * r0, y0 + h0, z + Math.sin(a) * r0], [x + Math.cos(a) * r1, y0 + h1, z + Math.sin(a) * r1], [x + Math.cos(b) * r1, y0 + h1, z + Math.sin(b) * r1], L(182, 182, 178)); }
      for (let j = 0; j < 2; j++) k.shrub(x + Math.cos(j * 2.1) * 0.4, y0 + 0.5, z + Math.sin(j * 2.1) * 0.4, 0.45, 800 + Math.floor(x * 3 + z) + j);
    }
    for (let i = 0; i < 4; i++) k.box('stone', 4760, y0, 3680 + i * 4.4, 0.35, 0.45, 1.2, 0, dim);
  });
  // ---- the drum's head over the roof: a glazed ring under a wide flat hat, lit from within
  for (let i = 0; i < 40; i++) { const f = seg(((i + 1) * Math.PI) / 20, (i * Math.PI) / 20, 20); f.glass(0, f.len, top - 0.6, top + 2.4, 0, { nu: 2, nv: 1, col: rgb(70, 88, 92), line: 0.05, use: 3 }); }
  k.tube('metal', c[0], c[1], 21.6, top + 2.4, top + 3.3, L(112, 120, 121, 2, 0), 44), k.cap('metal', Array.from({ length: 44 }, (_, i) => pt((i * Math.PI) / 22, 21.5)), top + 2.4, L(96, 102, 104), true);

  // ---- the long front: the square opening with its deep cheeks, the green glass bay, the comb of slots, the rooms at its foot
  k.detail(() => S.reveal('stone', big, 1.8, dim)), S.glass(big.u0, big.u1, big.y0, big.y1, -1.8, { nu: 9, nv: 5, col: rgb(56, 78, 82), line: 0.05, use: 0 });
  S.box('metal', 122.5, 123.1, 14, 27, 0.1, 0.7, L(196, 198, 196), true), S.rect('face', 122.55, 123.05, 22, 26.8, 0.71, { col: rgb(232, 230, 216), aux: [0.1, 0.9, 0] });
  S.box('metal', 166, 172, 6, 36, 0, 1.6, STEEL, true), S.glass(166.2, 171.8, 6.3, 35.6, 1.63, { nu: 4, nv: 12, col: rgb(70, 116, 110), line: 0.05, use: 3 });
  for (const s of [0, 1]) { const f = s ? new Face(k, S.xz(172.02, 1.55), S.xz(172.02, 0.05)) : new Face(k, S.xz(165.98, 0.05), S.xz(165.98, 1.55)); f.glass(0, f.len, 6.3, 35.6, 0, { nu: 1, nv: 12, col: rgb(70, 116, 110), line: 0.05, use: 3 }); }
  for (let i = 0; i < 24; i++) S.rect('metal', 206 + i * 2.5, 207.1 + i * 2.5, 36, 39.4, 0.02, L(62, 66, 67)), k.detail(() => S.box('stone', 207.1 + i * 2.5, 208.5 + i * 2.5, 36, 39.4, 0, 0.35, pale));
  low.forEach((q, i) => {
    k.detail(() => S.reveal('stone', q, 0.7, dim)), S.box('stone', q.u0 - 0.2, q.u1 + 0.2, q.y0 - 0.2, q.y0, 0, 0.25, pale);
    if (i % 4) S.glass(q.u0, q.u1, q.y0, q.y1, -0.7, { nu: 4, nv: 2, col: rgb(60, 78, 82), line: 0.045, use: 0 });
    else { fitOut(k, S, q.u0, q.u1, q.y0, q.y1, -0.7, [(['cafe', 'books', 'lobby'] as const)[i / 4]], 30 + i); k.detail(() => S.frame(q, -0.72, 0.07, 0.1, dark, { u: [1, 2, 3].map((j) => q.u0 + ((q.u1 - q.u0) * j) / 4), y: [q.y0 + 2.9] })); }
  });
  for (let u = us(x1) + 2; u < S.len - 14; u += 12) { S.wash(u, u + 12, 0.9, 52, 0.06, rgb(118, 104, 78)); k.detail(() => { const p = S.xz(u + 6, 1.1); k.box('metal', p[0], 0, p[1], 0.2, 0.3, 0.2, 0, dark), k.box('lamp', p[0], 0.3, p[1], 0.15, 0.02, 0.15, 0, { col: rgb(240, 222, 180) }); }); }
  const w = new Face(k, [4656.05, 3711.25], [4753.1, 3708.65]);
  for (let u = 2; u < w.len - 12; u += 12) w.wash(u, u + 12, 0.9, 52, 0.06, rgb(118, 104, 78));
  w.box('stone', 57.4, 92.6, 9, 9.8, 0, 1.6, pale, true), fitOut(k, w, 71.6, 85.2, 0.3, 4.6, 0.3, ['lobby', 'books'], 2), w.glass(58, 71.6, 0.3, 4.6, 0.3, { nu: 8, nv: 1, col: rgb(60, 76, 78), line: 0.05, use: 0 }), w.glass(85.2, 92, 0.3, 4.6, 0.3, { nu: 4, nv: 1, col: rgb(60, 76, 78), line: 0.05, use: 0 }), w.glass(58, 92, 5, 9, 0.3, { nu: 20, nv: 2, col: rgb(74, 98, 98), line: 0.045, use: 0 }), w.box('metal', 58, 92, 4.6, 5, 0, 0.4, dark);
  for (const u of [57.6, 92]) w.box('stone', u, u + 0.4, 0, 9, 0, 0.6, pale);
  k.detail(() => { for (let i = 0; i <= 20; i++) w.box('metal', 58 + i * 1.7 - 0.04, 58 + i * 1.7 + 0.04, 0.3, 4.6, 0.26, 0.42, dark); w.box('metal', 58, 92, 2.7, 2.78, 0.26, 0.4, dark); });
  louvres(w, 20, 40, 24, 30, 0.1, 0.45, L(132, 134, 134), 8);

  // ---- before it: beds with pines up to the walks, low walls of stone, lamps
  const WAY: V2[][] = [[[4775.8, 3759], [4777.7, 3717]], [[4776.75, 3738], [4850, 3742]], [[4747.7, 3763.2], [4758.75, 3761.5], [4775.8, 3758.9], [4812.9, 3760.9], [4850.2, 3762.5]], [[4704.5, 3808.7], [4712.4, 3795.4], [4721.3, 3787.4], [4730.8, 3782], [4742.6, 3778], [4756.4, 3775.2], [4772.5, 3775.5], [4791.4, 3778.2], [4806, 3782.2], [4820.6, 3802.5], [4842, 3804.6]], [[4704.5, 3808.7], [4717.8, 3800.6], [4729.2, 3794.6], [4759, 3790.8], [4772.6, 3791.5], [4797, 3796.3]], [[4791.4, 3778.2], [4813.7, 3775.2], [4850, 3770.2]], [[4812.9, 3760.9], [4813.7, 3775.2]], [[4813, 3777], [4837, 3799], [4893, 3776]]];
  const far = (x: number, z: number) => Math.min(...WAY.flatMap((l) => l.slice(1).map((b, i) => { const a = l[i], dx = b[0] - a[0], dz = b[1] - a[1], q = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * q, z - a[1] - dz * q); })));
  for (let i = 0, m = 0; i < 400 && m < 18; i++) { const x = 4698 + R() * 138, z = (i % 3 ? 3765 : 3724) + R() * (i % 3 ? 27 : 34); if (far(x, z) < 2.8 || (x > 4812 && z > 3772)) continue; const h = 8 + R() * 5.5, put = () => k.pine(x, land(x, z) - 0.1, z, h, 1300 + i); m++ % 3 ? k.detail(put) : put(); }
  hedge(k, [4706, 3722.6], [4769, 3722.2], -0.9, 0.6, 1500, 1.5), hedge(k, [4788, 3724], [4846, 3726], -0.4, 0.6, 1600, 1.5);
  { const g = new Face(k, [4702, 3792.6], [4771, 3786.4]), y = land(4740, 3790) - 0.3; void g; for (const [a, b] of [[[4727, 3788.6], [4757, 3783]], [[4778, 3786.6], [4800, 3790.4]]] as [V2, V2][]) { const q = new Face(k, a, b); q.box('stone', 0, q.len, y, y + 1.15, -0.25, 0.25, L(176, 175, 170, 1.5, 0.5), true); q.wash(0, q.len, y + 1.1, y + 0.2, 0.27, rgb(84, 74, 50)); } }
  // ---- the mirror pond: the map has its water; here the kerb of pale stone along its near side, lamps on it, benches by the walk
  const Y = (p: V2, e = 0) => land(p[0], p[1]) + e, back = KERB.map((p, i): V2 => { const a = KERB[Math.max(0, i - 1)], b = KERB[Math.min(KERB.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + ((b[1] - a[1]) / l) * 0.6, p[1] - ((b[0] - a[0]) / l) * 0.6]; });
  for (let i = 0; i + 1 < KERB.length; i++) {
    const a = KERB[i], b = KERB[i + 1], c1 = back[i + 1], d = back[i], p = (q: V2, e: number): V3 => [q[0], Y(q, e), q[1]];
    k.quad('stone', p(a, 0.3), p(b, 0.3), p(c1, 0.3), p(d, 0.3), pale), k.quad('stone', p(a, -0.3), p(b, -0.3), p(b, 0.3), p(a, 0.3), L(150, 151, 142, 1.5, 0.6)), k.quad('stone', p(c1, -0.3), p(d, -0.3), p(d, 0.3), p(c1, 0.3), pale);
  }
  k.detail(() => {
    for (let i = 1; i < 14; i++) { const p: V2 = [(back[i][0] + KERB[i][0]) / 2, (back[i][1] + KERB[i][1]) / 2]; k.box('metal', p[0], Y(p, 0.3), p[1], 0.14, 0.14, 0.14, 0, dark), k.box('lamp', p[0], Y(p, 0.34), p[1] + 0.02, 0.12, 0.07, 0.15, 0, { col: rgb(244, 220, 168) }); }
    for (const [x, z, a] of [[4736, 3790.8, 0.15], [4743, 3789.4, 0.12], [4750, 3788.4, 0.1], [4784.5, 3790.6, -0.2], [4791, 3792, -0.2]]) { const y = land(x, z); k.box('conc', x, y + 0.38, z, 0.95, 0.09, 0.24, a, L(118, 72, 50, 0, 0.12), true); for (const s of [-0.75, 0.75]) k.box('stone', x + Math.cos(a) * s, y, z - Math.sin(a) * s, 0.1, 0.38, 0.2, a, dim); }
  });
}
