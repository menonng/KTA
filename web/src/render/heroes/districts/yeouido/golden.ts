// The golden tower at the island's east corner and the gallery at its feet.
import { disc, I } from '../../indoors';
import { Face, inset, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { BLACK, DARK, door, flutes, L, lobby, mast, Plan, roofKit, skin, STEEL } from './parts';
import { bed, bench, bollards, camera, hall, paving, poles, post, racks, ribs } from './street';

const GOLD = rgb(204, 176, 128), A: V2 = [1216.55, 4144.05], B: V2 = [1288.8, 4237.4];

/**
 * 249 m to the roof (the map's, and the press's), sixty storeys: two mirror slabs back to back that part at the
 * short ends, where a dark slot runs up between them with a lift in it, and spread at the foot.
 * From a photograph over the river (0.69 m a pixel): 27.6 m wide at the top, straight down to 136 m, 31 m wide at 84,
 * 36 at 45, 42 at the ground; the slot 9.5 m; dark slits at 82, 86, 151, 155 and 238 m.
 */
export function golden(k: Kit) {
  const p = new Plan(k, A, B), U = 49, V0 = -95.6, V1 = -41, slot = 4.7, H = 249, DOOR = 5.4, W = 14, MID = (V0 + V1) / 2;
  const half = (y: number) => 13.2 + (y < 136 ? 7.8 * ((136 - y) / 136) ** 1.2 : 0);
  const ys = [0, DOOR, 16, 33, 50, 67, 84, 101, 118, 136, 192.5, 234, 238.5, H], band = (y0: number) => y0 > 233 && y0 < 238, g = (y0: number) => ({ col: band(y0) ? rgb(74, 88, 104) : GOLD, line: 0.05, use: 0 });
  // (bronze bars, all standing out of the mirror; along them the level ones thinner)
  const bar = { up: [0.065, 0.075] as V2, along: [0.055, 0.05] as V2, l: L(rgb(66, 50, 38)) };
  const wall = (q: [V3, V3, V3, V3], nu: number, nv: number, y0: number) => (skin(k, ...q, nu, nv, g(y0)), k.detail(() => ribs(k, ...q, nu, nv, bar)));
  for (let i = 0; i + 1 < ys.length; i++) {
    const y0 = ys[i], y1 = ys[i + 1], a = half(y0), b = half(y1), nv = Math.max(1, Math.round((y1 - y0) / 2.04)), c = 0.9;
    // the broad fronts (round the halls at the foot), a dark rail down each edge of them
    for (const s of [1, -1]) {
      const cut: V2[] = i ? [[V1 - c, V0 + c]] : [[V1 - c, MID + W], [MID - W, V0 + c]];
      for (const [v, w] of cut) { const [e, h] = s > 0 ? [v, w] : [w, v]; wall([p.p(U + s * a, y0, e), p.p(U + s * a, y0, h), p.p(U + s * b, y1, h), p.p(U + s * b, y1, e)], Math.round(Math.abs(v - w) / 1.47), nv, y0); }
    }
    const rail = L(rgb(104, 90, 76));
    for (const s of [1, -1]) for (const [v, w] of [[V1, V1 - c], [V0, V0 + c]] as V2[]) {
      const flip = (s > 0) === (v === V1), q: [V3, V3, V3, V3] = [p.p(U + s * (a - 0.5), y0, v), p.p(U + s * a, y0, w), p.p(U + s * b, y1, w), p.p(U + s * (b - 0.5), y1, v)];
      if (flip) k.quad('metal', ...q, rail);
      else k.quad('metal', q[1], q[0], q[3], q[2], rail);
    }
    // the ends: two halves, the slot between them going in four metres
    for (const s of [1, -1]) for (const end of [1, -1]) {
      const v = end > 0 ? V1 : V0, x0 = U + s * slot, xa = U + s * (a - 0.5), xb = U + s * (b - 0.5), n = Math.round((a - slot) / 1.47);
      if (s !== end) wall([p.p(xa, y0, v), p.p(x0, y0, v), p.p(x0, y1, v), p.p(xb, y1, v)], n, nv, y0);
      else wall([p.p(x0, y0, v), p.p(xa, y0, v), p.p(xb, y1, v), p.p(x0, y1, v)], n, nv, y0);
    }
  }
  const out = (f: Face, u: number, v: number, a: V2, b: V2) => (f.n[0] * (p.t[0] * u - p.t[1] * v) + f.n[1] * (p.t[1] * u + p.t[0] * v) > 0 ? f : p.face(b[0], b[1], a[0], a[1]));
  const turn = (a: V2, b: V2, u: number, v: number) => out(p.face(a[0], a[1], b[0], b[1]), u, v, a, b);
  const dark = rgb(52, 50, 54);
  for (const [v, w, s] of [[V1, V1 - 4, 1], [V0, V0 + 4, -1]]) {
    const f = turn([U + slot, w], [U - slot, w], 0, s);
    f.glass(0, f.len, DOOR, 238.5, 0, { nu: 6, nv: 114, col: dark, line: 0.06, use: -1 });
    f.glass(0, f.len, 238.5, H, 3.4, { nu: 6, nv: 5, col: GOLD, line: 0.05 });
    f.rect('metal', 0, f.len, 238.2, 238.5, 3.4, L(DARK));
    for (const u of [0, f.len]) {
      const q = u ? [f.at(u, 0, 0), f.at(u, 0, 4), f.at(u, H, 4), f.at(u, H, 0)] : [f.at(u, 0, 4), f.at(u, 0, 0), f.at(u, H, 0), f.at(u, H, 4)];
      k.quad('metal', q[1], q[0], q[3], q[2], L(rgb(78, 70, 64), 0, 4.1));
    }
    // beside the dark recess a shaft of grey-blue glass over the whole height; the lifts' lamps on the river end
    const [e0, e1] = s > 0 ? [0.1, 0.5] : [0.5, 0.9], a = f.len * e0, b = f.len * e1, blue = rgb(92, 108, 120);
    f.glass(a, b, DOOR, 237, 2.6, { nu: 3, nv: 113, col: blue, line: 0.05 });
    for (const [u, t] of [[a, 1], [b, -1]]) { const q = [f.at(u, DOOR, 0), f.at(u, DOOR, 2.6), f.at(u, 237, 2.6), f.at(u, 237, 0)] as const; if (t > 0) k.quad('metal', q[0], q[1], q[2], q[3], L(shade(blue, 0.6), 0, 2.04)); else k.quad('metal', q[1], q[0], q[3], q[2], L(shade(blue, 0.6), 0, 2.04)); }
    if (s < 0) f.box('face', f.len * 0.91, f.len * 0.94, DOOR + 1, 236, 0, 2.4, { col: rgb(214, 150, 84), aux: [0, 0.9, 0] });
    k.detail(() => {
      ribs(k, f.at(a, DOOR, 2.6), f.at(b, DOOR, 2.6), f.at(b, 237, 2.6), f.at(a, 237, 2.6), 3, 57, { up: [0.09, 0.1], along: [0.06, 0.05], l: L(rgb(60, 64, 68)) });
      for (const u of [0.02, 0.98]) f.box('metal', f.len * u - 0.06, f.len * u + 0.06, DOOR, 238, 3.7, 4.1, L(rgb(70, 54, 42)));
    });
    // at its foot a way in of its own, a slab of stone over it
    lobby(f, 0.1, f.len - 0.1, 0.05, DOOR - 0.7, { deep: 7, wall: rgb(168, 150, 126), floor: rgb(120, 112, 102), col: rgb(74, 62, 50), doors: [f.len / 2 - 1.6, f.len / 2 + 1.6] });
    f.box('metal', 0, f.len, DOOR - 0.7, DOOR, -0.2, 4.6, L(rgb(120, 98, 70), 1.5, 0));
    k.detail(() => { for (let u = 1; u < f.len; u += 1.5) disc(k, f.at(u, DOOR - 0.72, 2.4), 0.09, I(rgb(255, 236, 206), 0.2, 3), 8); f.wash(0.3, f.len - 0.3, DOOR + 0.2, 26, 0.05, rgb(70, 58, 40)); });
    // the slits of the plant floors across both halves: black, blades in them
    for (const y of [82, 85.5, 151, 155]) for (const e of [1, -1]) {
      const z = turn([U + e * slot, v], [U + e * (half(y) - 0.6), v], 0, s);
      z.box('metal', 0, z.len, y, y + 1.9, 0, 0.12, L(BLACK));
      k.detail(() => { for (let i = 0; i < 6; i++) z.box('metal', 0.05, z.len - 0.05, y + 0.12 + i * 0.3, y + 0.22 + i * 0.3, 0.12, 0.26, L(rgb(50, 46, 42))); });
    }
  }
  k.detail(() => {
    // the brackets and warning lamps up the edges (seen against the sky in every photograph)
    for (let y = 30; y < 236; y += 20.4) for (const s of [1, -1]) for (const v of [V0, V1]) {
      const q = p.p(U + s * (half(y) + 0.1), y, v), yaw = p.yaw;
      k.box('metal', q[0], y, q[2], 0.35, 0.18, 0.18, yaw, L(DARK)), k.box('metal', q[0] + p.t[0] * s * 0.34, y + 0.1, q[2] + p.t[1] * s * 0.34, 0.1, 0.34, 0.1, yaw, L(DARK));
      k.box('face', q[0] + p.t[0] * s * 0.34, y + 0.44, q[2] + p.t[1] * s * 0.34, 0.09, 0.16, 0.09, yaw, { col: rgb(196, 64, 48), aux: [0.1, 1.4, 0] });
    }
  });
  // ---- the foot: a hall through each broad front, doors that turn in drums of bronze, a deep canopy pricked with round holes
  const BRONZE = rgb(146, 118, 84), h0 = half(0), BASE = L(rgb(112, 98, 86), 1.5, 0);
  for (const s of [1, -1]) {
    const f = turn([U + s * h0, V0], [U + s * h0, V1], s, 0), m = f.len / 2, l = m - W, r = m + W;
    for (const [a, b] of [[0, l], [r, f.len]]) { f.box('stone', a, b, 0, 0.75, -1, 0.25, BASE), f.box('stone', a, b, 0.75, 0.83, -1, 0.32, L(rgb(136, 120, 104), 1.5, 0)); }
    for (const u of [l, r]) f.box('stone', u - 0.6, u + 0.6, 0, DOOR, -1.4, 0.5, L(rgb(124, 104, 84), 0, 0.9));
    hall(f, l + 0.6, r - 0.6, 0.05, 4.6, { d: 0.1, deep: 11, floor: rgb(98, 90, 80), wall: rgb(146, 122, 92), ceil: rgb(150, 138, 118), lights: 'discs', col: rgb(96, 78, 56), pane: 1.75, turn: [m - 4.4, m + 4.4], doors: [m - 1.05, m + 1.05, m - 8, m + 8], seed: s + 5, people: 7, desk: m, lifts: 4, gates: 6, seats: [l + 3.4], screen: ['golden_screen', r - 6], mirror: 1 });
    f.box('metal', l, r, 4.6, DOOR, -1.2, 0.35, L(BRONZE, 1.75, 0));
    const c0 = m - 9.2, c1 = m + 9.2, D = 6.2, pale = rgb(196, 190, 174);
    f.box('metal', c0, c1, 4.25, 4.75, 0.2, D, L(BRONZE, 2.3, 0)), f.box('metal', c0 - 0.08, c1 + 0.08, 4.75, 4.83, 0.2, D + 0.08, L(shade(BRONZE, 0.7)));
    k.quad('inn', f.at(c0 + 0.15, 4.24, 0.3), f.at(c1 - 0.15, 4.24, 0.3), f.at(c1 - 0.15, 4.24, D - 0.15), f.at(c0 + 0.15, 4.24, D - 0.15), I(rgb(124, 116, 100), 0.5, 0.12));
    for (const u of [c0 + 0.5, c1 - 0.5]) { const q = f.xz(u, D - 0.5); k.tube('metal', q[0], q[1], 0.17, 0, 4.25, L(shade(BRONZE, 0.9)), 14); }
    // the side of the passage: a screen of the same pale metal, lit from behind through its holes
    const side = new Face(k, f.xz(c1 - 0.9, 1.9), f.xz(c1 - 0.9, D - 0.9)), other = new Face(k, side.b, side.a);
    const sc = [side, other];
    for (const z of sc) z.rect('metal', 0, z.len, 0.05, 4.24, 0.07, L(pale, 1.1, 0));
    for (const e of [0, side.len]) side.box('metal', e - 0.04, e + 0.04, 0, 4.24, -0.08, 0.08, L(shade(pale, 0.8)), true);
    k.detail(() => {
      const R = rng(s + 9), put: [number, number, number][] = [];
      const hole = (at: (x: number, y: number) => V3, W0: number, H0: number, n: number, lk: Look, flip: boolean, tall: number) => {
        put.length = 0;
        for (let q = 0, c = 0; q < n * 9 && c < n; q++) { const z = R() ** 2 * 0.24 + 0.05, x = z + R() * (W0 - 2 * z), y = z * tall + R() * (H0 - 2 * z * tall); if (put.some((e) => Math.hypot(e[0] - x, (e[1] - y) / tall) < (e[2] + z) * 1.12)) continue; put.push([x, y, z]), c++; for (let i = 0, N = z > 0.15 ? 12 : 7; i < N; i++) { const P = (j: number) => at(x + Math.cos((j / N) * 6.2832) * z, y + Math.sin((j / N) * 6.2832) * z * tall); if (flip) k.tri('inn', at(x, y), P(i + 1), P(i), lk); else k.tri('inn', at(x, y), P(i), P(i + 1), lk); } }
      };
      for (const z of sc) hole((x, y) => z.at(x, 0.15 + y, 0.075), z.len, 3.95, 70, { col: rgb(72, 88, 90), aux: [0.12, 1, 0.8] }, false, 1.35);
      hole((x, y) => f.at(c0 + 0.3 + x, 4.232, 0.45 + y), c1 - c0 - 0.6, D - 0.8, 190, { col: rgb(214, 204, 180), aux: [0.45, 1, 1] }, true, 1);
      for (let u = c0 + 1.4; u < c1; u += 2.6) disc(k, f.at(u, 4.225, D - 0.8), 0.1, I(rgb(255, 240, 214), 0.2, 3.2), 8);
      f.letters('yeouido_64', m, 4.3, 0.36, { col: rgb(226, 210, 178), d: D + 0.01, t: 0.05, night: 1.2, day: 0.1, side: rgb(96, 76, 50) });
      // the foot of the wall: lamps laid in the ground that graze the gold, cameras, hydrant, drains
      f.wash(1, l - 1, 0.85, 13, 0.09, rgb(96, 68, 36)), f.wash(r + 1, f.len - 1, 0.85, 13, 0.09, rgb(96, 68, 36));
      camera(f, l - 0.9, 4.6, 0.3), camera(f, r + 0.9, 4.6, 0.3);
      f.box('metal', r + 2.2, r + 2.85, 0.84, 1.6, 0.1, 0.34, L(rgb(150, 52, 42))), f.box('metal', r + 2.3, r + 2.75, 1.66, 1.72, 0.1, 0.36, L(rgb(196, 190, 176)));
    });
    // ---- before it: dark stone underfoot, beds with pines and clipped green along the wall, posts, benches, lamps, flags
    const at = (u: number, d: number) => f.xz(u, d), E = s > 0 ? 14.5 : 9, rect = (a: number, b: number, c: number, d: number): V2[] => [at(a, c), at(a, d), at(b, d), at(b, c)], lines: [V2, V2][] = [];
    for (let u = 3; u < f.len; u += 4.9) lines.push([at(u, 0.25), at(u, E)]);
    lines.push([at(0, D + 0.6), at(f.len, D + 0.6)]);
    paving(k, rect(0, f.len, -0.2, E), rgb(112, 108, 104), 0.9, { lines, col: rgb(156, 148, 136), w: 0.3 });
    bed(k, rect(0.6, l - 1.6, 0.9, 4), { seed: s * 3 + 20, pines: [5.6, 4.2], dense: 1.1, col: rgb(132, 118, 104) }), bed(k, rect(r + 3.6, f.len - 0.6, 0.9, 4), { seed: s * 3 + 31, pines: [4.6, 5.8], dense: 1.1, col: rgb(132, 118, 104) });
    k.detail(() => {
      bollards(k, at(m - 9, E - 0.7), at(m + 9, E - 0.7), 9, 0.09, 0.85, true);
      for (const [a, b] of [[2, 4.2], [6, 8.2], [f.len - 4.2, f.len - 2]]) bench(k, at(a, 4.9), at(b, 4.9), { wood: true });
      for (const u of [l - 3, r + 3]) { const q = at(u, E - 1.2); post(k, q[0], q[1], 5.2, Math.atan2(-f.n[1], f.n[0]) + 3.14159, { col: rgb(86, 78, 68) }); }
      if (s > 0) poles(k, at(m - 13.5, 9), at(m - 10.7, 9), 3, 12);
      else racks(k, at(f.len - 9, 6.4), at(f.len - 5.4, 6.4), 5);
      const mat = (u: number) => k.cap('stone', rect(u - 1.2, u + 1.2, 0.3, 2.6), 0.05, L(rgb(54, 52, 50), 0.3, 0)); for (const u of [m - 8, m, m + 8]) mat(u);
    });
  }
  // ---- the crown: a long dark slot with the sign standing in it, a grey-blue band under it; coping, cleaning cranes, dishes, the mast
  const T = 13.2, top = p.rect(U - T, U + T, V0, V1);
  for (const s of [1, -1]) {
    const f = turn([U + s * T, V0], [U + s * T, V1], s, 0);
    f.box('metal', f.len * 0.09, f.len * 0.86, H - 5.3, H - 4.1, 0, 0.09, L(BLACK));
    k.detail(() => { for (const y of [H - 5.34, H - 4.1]) f.box('metal', f.len * 0.09, f.len * 0.86, y, y + 0.06, 0, 0.2, L(rgb(96, 78, 58))); f.box('metal', 0, f.len, H - 0.25, H + 0.06, 0, 0.16, L(rgb(120, 98, 70), 2.95, 0)); });
    f.letters('yeouido_64', f.len * 0.46, H - 6.5, 3.6, { col: rgb(206, 186, 148), d: 0.32, t: 0.42, night: 1.2, side: rgb(108, 82, 50) });
  }
  k.roof('metal', top, H, 1.4, 0.5, L(rgb(150, 122, 84)));
  roofKit(p, U - 9, U + 9, V0 + 6, V1 - 6, H - 1.4, 3, rgb(150, 150, 150));
  const c = p.xz(U, MID), R0 = H - 1.4;
  k.box('conc', c[0], R0, c[1], 5, 6.4, 9, p.yaw, L(rgb(150, 148, 146), 2, 0));
  mast(k, c[0], c[1], H + 5, H + 27, 0.16);
  k.detail(() => {
    // the mast is a lattice: four legs to a point, rings and crossed stays, red and white by turns
    const y0 = H + 5, y1 = H + 25, N = 10, q = (i: number, e: number): V3 => { const a = (e * Math.PI) / 2 + 0.4, r = 1.15 * (1 - (0.82 * i) / N); return [c[0] + Math.cos(a) * r, y0 + ((y1 - y0) * i) / N, c[1] + Math.sin(a) * r]; };
    for (let i = 0; i < N; i++) for (let e = 0; e < 4; e++) { const l = L(i % 2 ? rgb(200, 198, 192) : rgb(170, 60, 46)); k.bar('metal', q(i, e), q(i + 1, e), 0.09, 0.09, l), k.bar('metal', q(i, e), q(i + 1, e + 1), 0.05, 0.05, l), k.bar('metal', q(i, e), q(i, e + 1), 0.05, 0.05, l); }
    const red = { col: rgb(206, 58, 44), aux: [0.2, 2.4, 0] as V3 }; for (const y of [H + 12, H + 27]) k.box('face', c[0], y, c[1], 0.16, 0.34, 0.16, 0, red);
    for (const [u, v, r] of [[-7, 6, 1.5], [-6, -12, 1.1], [7, -15, 1.3]]) { const d = p.xz(U + u, MID + v); k.tube('metal', d[0], d[1], 0.1, R0, R0 + 1.9, L(STEEL), 8); for (let i = 0; i < 14; i++) { const P = (j: number): V3 => { const a = (j / 14) * 6.2832; return [d[0] + Math.cos(a) * r * 0.85 + 0.4, R0 + 2.3 + Math.sin(a) * r, d[1] + Math.cos(a) * r * 0.5 - 0.5]; }; k.tri('metal', [d[0], R0 + 2.1, d[1]], P(i), P(i + 1), L(rgb(196, 198, 196))), k.tri('metal', [d[0], R0 + 2.1, d[1]], P(i + 1), P(i), L(rgb(150, 152, 152))); } }
    // two cranes for the cradles on rails round the roof, one cradle out over the edge
    for (const [s, v] of [[1, -16], [-1, 14]]) {
      const b = p.xz(U + s * 10.4, MID + v); k.box('metal', b[0], R0 + 0.3, b[1], 1.1, 1.7, 1.6, p.yaw, L(rgb(186, 170, 120)));
      const o = p.p(U + s * 10.4, R0 + 2.4, MID + v), e = p.p(U + s * 15.2, R0 + 4, MID + v); k.bar('metal', o, e, 0.3, 0.36, L(rgb(186, 170, 120)));
      for (const g1 of [-1.1, 1.1]) { const h = p.p(U + s * 15, R0 + 3.9, MID + v + g1), z = p.p(U + s * 14.1, H - 12, MID + v + g1); k.bar('metal', e, h, 0.1, 0.1, L(STEEL)), k.bar('metal', h, z, 0.025, 0.025, L(DARK)); }
      const w = p.xz(U + s * 14.1, MID + v); k.box('metal', w[0], H - 13.1, w[1], 0.35, 1.05, 1.5, p.yaw, L(rgb(196, 198, 196), 0.5, 0));
    }
    for (const s of [1, -1]) k.bar('metal', p.p(U + s * 10.9, R0 + 0.12, V0 + 2), p.p(U + s * 10.9, R0 + 0.12, V1 - 2), 0.14, 0.18, L(DARK));
    for (const s of [1, -1]) for (let v = V0 + 1.5; v < V1 - 1; v += 2.4) { const q = p.p(U + s * 12.3, R0, v); k.bar('metal', q, [q[0], H + 0.9, q[2]], 0.04, 0.04, L(STEEL)); }
    for (const s of [1, -1]) for (const y of [H + 0.5, H + 0.9]) k.bar('metal', p.p(U + s * 12.3, y, V0 + 1.5), p.p(U + s * 12.3, y, V1 - 1.5), 0.04, 0.04, L(STEEL));
  });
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
