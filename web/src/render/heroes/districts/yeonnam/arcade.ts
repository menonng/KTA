// 연남·연희·홍대 나머지, along 월드컵북로 and 성미산로: the arcade of dark stone, the blue glass corner and the bank.
// Measured on the 360° walk of 2025-06-13 (docs/districts/yeonnam.md).
import { Face, inset, outward, rgb, rng, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { archBand, archHead, archWall, blade, cooler, DARK, G, L, lightbox, moulding, rail, roofGear, stall, STEEL, type Arch } from './parts';

/** The face of a ring that looks most towards n. */
const facing = (fs: Face[], n: V2) => fs.reduce((a, b) => (a.n[0] * n[0] + a.n[1] * n[1] > b.n[0] * n[0] + b.n[1] * n[1] ? a : b));

/**
 * A four-storey house of grey polished granite: tall bays between square piers, each closed by a flat arch at the top, light glass and
 * black panels in turn within them; across the front a box of ribbed black metal with gold letters, a ramp with a brown deck before it.
 */
export function darkArcade(k: Kit) {
  const map: V2[] = [[-629, -147.1], [-647, -134.2], [-657.45, -148.75], [-639.5, -161.65]];
  const street: V2 = [-0.812, 0.583];
  const r0 = outward(map), face = (i: number) => { const a = r0[i], b = r0[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return (-(b[1] - a[1]) / l) * street[0] + ((b[0] - a[0]) / l) * street[1]; };
  const ring = inset(map, (i) => (face(i) > 0.9 ? 2.6 : 0)), fs = k.faces(ring), front = facing(fs, street), H = 17.4;
  const st = rgb(136, 143, 145), S = L(st, 1.05, 0.62), IN = L(shade(st, 0.62), 0, 0), black = rgb(48, 49, 56), sky = rgb(150, 182, 186);
  const beam = 4.75;
  for (const f of fs) {
    const back = f.n[0] * street[0] + f.n[1] * street[1] < -0.9, n = Math.max(2, Math.round((f.len - 2) / 3.2)), e = f === front ? 0.95 : 1.4, w = (f.len - 2 * e) / n;
    const bays = Array.from({ length: n }, (_, i) => ({ u0: e + i * w + 0.3, u1: e + (i + 1) * w - 0.3 }));
    if (back) {
      const holes: Hole[] = [];
      for (const y of [6.1, 9.9, 13.6]) for (const b of bays) holes.push({ u0: b.u0 + 0.5, u1: b.u1 - 0.5, y0: y, y1: y + 1.5 });
      f.wall('conc', 0, f.len, 0, H, holes, L(rgb(150, 150, 146)));
      for (const h of holes) f.reveal('conc', h, 0.14, L(rgb(120, 120, 116))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.14, { nu: 2, nv: 1, col: sky, line: 0.03 });
      continue;
    }
    const arches: Arch[] = bays.map((b) => ({ ...b, y0: beam + 0.4, y1: 16.0, spring: 15.05 }));
    archWall(k, f, 'stone', 0, f.len, beam - 0.05, H, arches, S, 0.45, IN);
    for (const [i, a] of arches.entries()) {
      const m = (a.u0 + a.u1) / 2, D = -0.44;
      // black panels, a row of light glass, black panels, light glass up into the arch
      f.rect('metal', a.u0, a.u1, a.y0, 9.95, D, L(black, 0.92, 1.55));
      f.glass(a.u0, a.u1, 9.95, 11.75, D, { nu: 3, nv: 1, col: sky, line: 0.03, dark: true, use: 0 });
      f.rect('metal', a.u0, a.u1, 11.75, 13.4, D, L(black, 0.92, 0));
      f.glass(a.u0, a.u1, 13.4, a.spring, D, { nu: 3, nv: 1, col: sky, line: 0.03, dark: true, use: 0 });
      archHead(k, f, a, D, sky);
      k.detail(() => {
        archBand(f, a, 0.05, 0.02, 'metal', L(DARK), 0);
        for (const y of [9.95, 11.75, 13.4]) f.box('metal', a.u0, a.u1, y - 0.04, y + 0.04, D, D + 0.07, L(rgb(58, 60, 66)));
        for (const u of [a.u0 + (a.u1 - a.u0) / 3, a.u1 - (a.u1 - a.u0) / 3]) f.box('metal', u - 0.025, u + 0.025, a.y0, a.spring + 0.5, D, D + 0.06, L(rgb(62, 64, 70)));
        // the hoppers: one below, one in each row of glass, some of them open
        f.frame({ u0: m - 0.42, u1: m + 0.42, y0: 7.2, y1: 7.95 }, D, 0.05, 0.05, L(rgb(34, 35, 40)));
        for (const y of [10.0, 13.45]) {
          f.frame({ u0: m - 0.42, u1: m + 0.42, y0: y, y1: y + 0.72 }, D, 0.05, 0.06, L(rgb(196, 200, 200)));
          if ((i * 5 + Math.floor(y)) % 3 === 0) k.quad('glass', f.at(m - 0.38, y + 0.04, D + 0.42), f.at(m + 0.38, y + 0.04, D + 0.42), f.at(m + 0.38, y + 0.68, D + 0.08), f.at(m - 0.38, y + 0.68, D + 0.08), { col: sky, aux: [-0.03, 0.03, -1] }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
        }
        // joints of the piers' stone, a cable stapled down one of them
        if (i === 0) f.wire('metal', [[a.u0 - 0.2, 0.6, 0.02], [a.u0 - 0.22, 6, 0.02], [a.u0 - 0.14, H - 0.4, 0.02]], 0.03, L(rgb(196, 192, 180)));
      });
    }
    // the ground floor: windows between the piers under a pale beam (the front has the black box before it)
    if (f === front) f.rect('metal', 0, f.len, 0, beam, 0, L(DARK));
    else {
      const holes: Hole[] = bays.map((b) => ({ u0: b.u0, u1: b.u1, y0: 1.35, y1: beam - 0.4 }));
      f.wall('stone', 0, f.len, 0, beam, holes, S);
      for (const [i, h] of holes.entries()) {
        f.reveal('stone', h, 0.4, IN);
        f.glass(h.u0, h.u1, h.y0, h.y1, -0.38, { nu: 3, nv: 2, col: rgb(74, 78, 84), line: 0.035, dark: false, use: 0 });
        f.box('stone', h.u0 - 0.02, h.u1 + 0.02, beam - 0.38, beam + 0.36, -0.3, 0.1, L(rgb(188, 184, 172)));
        k.detail(() => { if (i === 1) cooler(f, h.u0 + 0.5, 2.6, -0.1); });
      }
      if (f.n[1] < -0.5) k.detail(() => {
        // on the lane: a row of big coolers, the watchman's booth, brooms leaning on the wall
        for (let i = 0; i < 4; i++) cooler(f, 5.6 + i * 1.08, 0.12, 0.25, true);
        f.box('metal', 2.2, 4.0, 0.15, 2.35, 0.25, 1.75, L(rgb(58, 66, 64)), true);
        f.box('metal', 2.05, 4.15, 2.35, 2.52, 0.15, 1.9, L(rgb(44, 50, 50)), true);
        f.glass(2.4, 3.8, 1.05, 2.1, 1.76, { nu: 2, nv: 1, col: rgb(96, 150, 140), line: 0.03, use: 3 });
        for (let i = 0; i < 4; i++) f.wire('metal', [[1.5 + i * 0.13, 0.1, 0.35], [1.56 + i * 0.12, 1.5, 0.06]], 0.03, L(rgb(170, 136, 90)));
      });
    }
  }
  k.roof('stone', ring, H, 0.9, 0.35, S);
  roofGear(k, front, front.len * 0.55, -9, H - 0.9, 2133);

  // ---- the black box: ribs, a gold name, the door in a recess, a second house's board at its far end
  const f = front, W = f.len, D = 0.75, top = 5.35, rib = rgb(37, 38, 42), door: V2 = [8.1, 10.3], shop: V2 = [13.4, 15.6];
  for (const [a, b, y] of [[0.35, door[0], 0], [door[0], door[1], 3.1], [door[1], shop[0], 0], [shop[0], shop[1], 3.1], [shop[1], W - 0.1, 0]] as V3[]) f.box('metal', a, b, y, top, -0.05, D, L(rib));
  f.box('metal', 0.2, W + 0.05, top, top + 0.2, -0.05, D + 0.16, L(rgb(28, 29, 32)));
  k.detail(() => {
    for (let u = 0.42; u < W - 0.15; u += 0.15) {
      const y = (u > door[0] - 0.05 && u < door[1]) || (u > shop[0] - 0.05 && u < shop[1]) ? 3.12 : 0;
      f.box('metal', u, u + 0.055, y, top, D, D + 0.05, L(rgb(46, 47, 52)));
    }
    for (const u of [0.6, 6.8, 11.9]) f.box('metal', u, u + 0.34, top + 0.02, top + 0.12, D + 0.16, D + 0.5, L(rgb(206, 206, 202))), f.wash(u - 1.1, u + 1.4, top - 0.05, 1.2, D + 0.06, rgb(120, 104, 74));
  });
  for (const [a, b] of [door, shop]) {
    f.glass(a, b, 0.75, 3.1, 0.12, { nu: 2, nv: 1, col: rgb(56, 58, 62), line: 0.05, use: 2 });
    f.box('metal', a, b, 0, 0.75, -0.05, 0.2, L(rgb(70, 70, 72)));
    k.quad('metal', f.at(a, 3.1, 0.1), f.at(b, 3.1, 0.1), f.at(b, 3.1, D), f.at(a, 3.1, D), L(rgb(60, 60, 62)));
    k.detail(() => f.box('metal', (a + b) / 2 - 0.18, (a + b) / 2 + 0.18, 1.7, 1.76, 0.14, 0.2, L(STEEL)));
  }
  const gold = { col: rgb(190, 158, 96), side: rgb(120, 90, 38), d: D + 0.08, t: 0.12, day: 0.12, night: 0.55 };
  // the mark: a disc with a leaf cut out of it, then the names
  f.plate('face', Array.from({ length: 18 }, (_, i) => [3.05 + Math.cos(i * 0.349) * 0.62 * (i > 4 && i < 14 ? 0.72 : 1), 3.75 + Math.sin(i * 0.349) * 0.72] as V2), D + 0.08, D + 0.2, G(rgb(190, 158, 96), 0.12, 0.5), L(rgb(120, 90, 38)));
  f.letters('y_dawon', 5.35, 3.72, 0.72, { ...gold });
  f.letters('y_dawon_en', 5.35, 3.05, 0.36, { ...gold });
  f.letters('y_dawon_hall', 9.2, 3.4, 0.4, { ...gold });
  lightbox(f, 14.0, 15.7, 3.3, 4.7, D + 0.02, D + 0.2, rgb(30, 31, 34));
  f.letters('y_grid', 14.85, 3.62, 0.62, { col: rgb(236, 236, 234), d: D + 0.2, t: 0.03, day: 0.3, night: 1.1 });
  // ---- the ramp: black sides, a deck of brown boards rising along the front, steps at its far end
  const R0 = 0.2, R1 = 7.4, d0 = D + 0.1, d1 = D + 1.75, up = 0.75, Y = (u: number) => 0.12 + ((u - R0) / (R1 - R0)) * (up - 0.12);
  k.quad('conc', f.at(R0, 0, d1), f.at(R1, 0, d1), f.at(R1, Y(R1) + 0.1, d1), f.at(R0, Y(R0) + 0.1, d1), L(rgb(40, 41, 45)));
  k.quad('conc', f.at(R0, 0, d0), f.at(R0, 0, d1), f.at(R0, Y(R0) + 0.1, d1), f.at(R0, Y(R0) + 0.1, d0), L(rgb(40, 41, 45)));
  k.quad('metal', f.at(R0, Y(R0) + 0.1, d1), f.at(R1, up + 0.1, d1), f.at(R1, up + 0.1, d0), f.at(R0, Y(R0) + 0.1, d0), L(rgb(136, 92, 70), 0.14, 0));
  f.box('conc', R1, 13.2, 0, up + 0.1, 0.1, d1, L(rgb(40, 41, 45)));
  k.quad('metal', f.at(R1, up + 0.11, d1), f.at(13.2, up + 0.11, d1), f.at(13.2, up + 0.11, 0.1), f.at(R1, up + 0.11, 0.1), L(rgb(136, 92, 70), 0.14, 0));
  for (let i = 0; i < 4; i++) f.box('stone', 13.2, 13.2 + 0.32 * (4 - i), i * 0.2, (i + 1) * 0.2, 0.1, d1, L(rgb(150, 150, 148)));
  const steel = L(rgb(176, 178, 180));
  rail(k, f, [[R0 + 0.1, Y(R0) + 0.1, d1 - 0.08], [R1, up + 0.1, d1 - 0.08], [13.1, up + 0.1, d1 - 0.08]], 0.95, steel, 2, 0.42);
  rail(k, f, [[R0 + 0.3, Y(R0) + 0.12, d0 + 0.1], [R1, up + 0.1, d0 + 0.1]], 0.95, steel, 2, 1.2);
}

/**
 * The corner of 성미산로 and 월드컵북로: a tower of blue glass, light blue panes and dark ones in turn, white mullions; on the side street
 * its flats have open balconies in grey concrete and a stair with louvres. A greengrocer has the whole foot of it, a yellow coffee
 * shop the back end.
 */
export function blueCorner(k: Kit) {
  const c: V2[] = [[-775.7, -330.5], [-774.8, -329.3], [-783.3, -323.0], [-788.7, -330.25], [-787.9, -335.85], [-780.35, -341.45], [-777.95, -338.2], [-776.75, -339.1], [-773.4, -334.65], [-774.6, -333.75], [-773.45, -332.15]];
  const H = 20.7, y0 = 4.75, fh = 2.66, n = 6, con = rgb(150, 150, 148), C = L(con), R = rng(2496);
  const f = (i: number) => new Face(k, c[(i + 1) % c.length], c[i]), glassy = [1, 2, 3];
  const face = (i: number) => { const q = new Face(k, c[i], c[(i + 1) % c.length]), m = q.xz(q.len / 2, 0.5); return Math.hypot(m[0] + 780.5, m[1] + 332) > Math.hypot(q.xz(q.len / 2)[0] + 780.5, q.xz(q.len / 2)[1] + 332) ? q : f(i); };
  const lit = [rgb(134, 168, 186), rgb(146, 178, 194), rgb(120, 156, 178)], deep = [rgb(52, 80, 102), rgb(44, 70, 92), rgb(64, 94, 118)];
  /** The curtain: panes a good metre wide, each storey a light band over two dark ones. */
  const curtain = (q: Face, a: number, b: number, top: number) => {
    const m = Math.max(1, Math.round((b - a) / 1.25)), w = (b - a) / m;
    for (let s = 0; y0 + s * fh < top - 0.5; s++) for (let j = 0; j < m; j++) {
      const y = y0 + s * fh, row: V3[] = [[0, 0.75, 1], [0.75, 1.9, 0], [1.9, fh, 0]];
      for (const [p, e, l] of row) {
        const on = l > 0.5 ? R() > 0.12 : R() < 0.1, set = on ? lit : deep;
        q.glass(a + j * w, a + (j + 1) * w, y + p, Math.min(top, y + e), 0, { nu: 1, nv: 1, col: set[Math.floor(R() * 3)], line: 0.03, dark: false, use: on ? -1 : 1 });
      }
    }
    k.detail(() => {
      for (let j = 0; j <= m; j++) q.box('metal', a + j * w - 0.03, a + j * w + 0.03, y0, top, 0, 0.07, L(rgb(206, 214, 218)));
      for (let s = 1; y0 + s * fh < top; s++) q.box('metal', a, b, y0 + s * fh - 0.03, y0 + s * fh + 0.03, 0, 0.06, L(rgb(206, 214, 218)));
    });
    q.box('metal', a - 0.05, b + 0.05, top, top + 0.22, -0.3, 0.12, L(rgb(196, 202, 206)), true);
  };
  for (let i = 0; i < c.length; i++) {
    const q = face(i);
    if (glassy.includes(i)) { curtain(q, 0, q.len, H); continue; }
    if (i === 4) {
      // the side street: glass at the corner, then five storeys of open balconies, the stair with its louvres
      const flip = Math.hypot(q.a[0] - c[4][0], q.a[1] - c[4][1]) > 1, P = (u: number, v: number): V2 => (flip ? [q.len - v, q.len - u] : [u, v]);
      const [g0, g1] = P(0, 1.3), [b0, b1] = P(1.3, 5.1), [s0, s1] = P(5.1, q.len);
      curtain(q, g0, g1, H);
      q.rect('conc', b0, b1, y0, H, -1.5, L(shade(con, 0.7)));
      for (const u of [b0, b1]) k.quad('conc', ...((u === b0 ? [q.at(u, y0, 0), q.at(u, y0, -1.5), q.at(u, H, -1.5), q.at(u, H, 0)] : [q.at(u, y0, -1.5), q.at(u, y0, 0), q.at(u, H, 0), q.at(u, H, -1.5)]) as [V3, V3, V3, V3]), C);
      for (let s = 0; s < 6; s++) {
        const y = y0 + 0.4 + s * 2.9;
        q.box('conc', b0, b1, y - 0.18, y, -1.5, 0.28, C);
        if (s === 5) break;
        q.box('conc', b0, b1, y, y + 0.55, 0.12, 0.28, L(rgb(120, 120, 120)), true);
        q.glass(b0 + 0.4, b1 - 0.4, y + 0.05, y + 2.3, -1.46, { nu: 4, nv: 1, col: rgb(56, 70, 80), line: 0.04, dark: false, use: 1 });
        k.detail(() => {
          rail(k, q, [[b0, y + 0.55, 0.2], [b1, y + 0.55, 0.2]], 0.5, L(DARK), 2, 0.6);
          cooler(q, b0 + 0.8 + R() * 2.6, y + 0.02, -0.7);
          if (R() < 0.6) for (let j = 0; j < 5; j++) q.box('conc', b0 + 1.6 + j * 0.3, b0 + 1.84 + j * 0.3, y + 1.0, y + 1.7 + R() * 0.2, -0.6, -0.58, L([rgb(206, 204, 198), rgb(86, 100, 130), rgb(170, 90, 80), rgb(60, 62, 66)][Math.floor(R() * 4)]), true);
        });
      }
      q.rect('conc', s0, s1, 0, 23.7, 0.5, C);
      q.glass(s0 + 0.35, s1 - 0.35, 5.2, 23, 0.52, { nu: 3, nv: 14, col: rgb(86, 124, 150), line: 0.05, dark: false, use: 3 });
      k.detail(() => { for (let y = 5.3; y < 23; y += 0.42) q.box('metal', s0 + 0.3, s1 - 0.3, y, y + 0.09, 0.52, 0.66, L(rgb(190, 196, 200))); });
      for (const u of [s0, s1]) k.quad('conc', ...((u === s0 ? [q.at(u, 0, 0.5), q.at(u, 0, -3.5), q.at(u, 23.7, -3.5), q.at(u, 23.7, 0.5)].reverse() : [q.at(u, 0, 0.5), q.at(u, 0, -3.5), q.at(u, 23.7, -3.5), q.at(u, 23.7, 0.5)]) as [V3, V3, V3, V3]), C);
      q.box('conc', s0, s1, 20, 23.7, -3.5, 0.49, C, true);
      continue;
    }
    const holes: Hole[] = [];
    if (q.len > 2.5) for (let y = 5.6; y < 18.5; y += 2.9) for (let u = 0.8; u + 1.2 < q.len; u += 2.3) holes.push({ u0: u, u1: u + 1.2, y0: y, y1: y + 1.3 });
    q.wall('conc', 0, q.len, 0, H - 0.5, holes, L(rgb(190, 188, 182)));
    for (const h of holes) q.reveal('conc', h, 0.12, C), q.glass(h.u0, h.u1, h.y0, h.y1, -0.12, { nu: 2, nv: 1, col: rgb(70, 88, 98), line: 0.03, dark: false, use: 1 });
  }
  k.roof('conc', c, H - 0.4, 0.8, 0.2, C);
  // ---- the foot: shop glass, the greengrocer's long board, green awning, his crates out on the pavement
  for (const i of [1, 2, 3, 4]) {
    const q = face(i), cafe = i === 1, bus = i === 2 ? [2.6, q.len] : [0, q.len];
    q.rect('metal', 0, q.len, 2.75, y0, -0.02, L(rgb(70, 72, 74)));
    if (cafe) { q.rect('metal', 0, 0.3, 0, 2.8, -0.02, L(rgb(70, 72, 74))); continue; }
    const near = i === 4 && Math.hypot(q.a[0] - c[4][0], q.a[1] - c[4][1]) > 1, [a, b] = i === 4 ? (near ? [q.len - 6.4, q.len] : [0, 6.4]) : bus;
    q.rect('metal', 0, i === 2 ? 0 : a + 0.1, 0, 2.75, -0.02, L(rgb(70, 72, 74)));
    q.rect('metal', b - 0.1, q.len, 0, 2.75, -0.02, L(rgb(70, 72, 74)));
    q.box('stone', a, b, 0, 0.12, -0.2, 0.1, L(rgb(140, 138, 134)));
    fitOut(k, q, a + 0.1, b - 0.1, 0.12, 2.78, 0.02, ['market'], 2496 + i);
    q.box('metal', a, b, 3.35, y0, 0, 0.3, L(rgb(206, 206, 202)));
    q.rect('face', a + 0.03, b - 0.03, 3.4, y0 - 0.05, 0.306, G(rgb(232, 230, 222), 0.16, 0.7));
    q.rect('face', a + 0.03, b - 0.03, y0 - 0.32, y0 - 0.05, 0.31, G(rgb(196, 62, 54), 0.12, 0.6));
    const w = b - a, m = (a + b) / 2;
    if (w > 5) {
      q.letters('y_veg', m - w * 0.16, 3.52, 0.72, { col: rgb(44, 120, 72), d: 0.31, t: 0.03, day: 0.2, night: 0.8, fit: w * 0.32 });
      q.letters('y_fruit', m + w * 0.2, 3.52, 0.72, { col: rgb(196, 62, 54), d: 0.31, t: 0.03, day: 0.2, night: 0.8, fit: w * 0.26 });
    } else q.letters('y_veg', m, 3.55, 0.62, { col: rgb(44, 120, 72), d: 0.31, t: 0.03, day: 0.2, night: 0.8, fit: w * 0.7 });
    // the awning: a green sheet from under the board, its hem with the shop's name
    const G0 = L(rgb(38, 98, 84));
    k.quad('metal', q.at(a, 2.55, 1.9), q.at(b, 2.55, 1.9), q.at(b, 3.36, 0.1), q.at(a, 3.36, 0.1), G0);
    k.quad('metal', q.at(a, 3.34, 0.1), q.at(b, 3.34, 0.1), q.at(b, 2.53, 1.9), q.at(a, 2.53, 1.9), L(rgb(16, 78, 64)));
    q.box('metal', a, b, 2.28, 2.55, 1.88, 1.9, G0, true);
    k.detail(() => {
      q.letters('y_crossveg', a + 0.4, 2.33, 0.16, { col: rgb(232, 234, 228), d: 1.905, t: 0.01, align: 'left', day: 0.1, night: 0.1 });
      for (const u of [a + 0.05, m, b - 0.05]) q.wire('metal', [[u, 2.5, 1.86], [u, 3.0, 0.1]], 0.03, L(STEEL));
      stall(q, a + 0.2, m - 0.6, 0.35, 3, 40 + i);
      stall(q, m + 0.6, b - 0.2, 0.35, 3, 60 + i);
      for (let u = a + 0.6; u < b - 0.5; u += 1.3) {
        const p = q.at(u, 2.35, 1.2);
        q.box('lamp', u - 0.05, u + 0.05, 2.32, 2.44, 1.15, 1.25, L(rgb(255, 226, 170)));
        k.bar('metal', p, [p[0], 3.0, p[2]], 0.012, 0.012, L(DARK));
      }
      for (const [j, t] of [[0, rgb(224, 226, 222)], [1, rgb(150, 196, 214)], [2, rgb(236, 210, 120)]] as [number, RGB][]) q.rect('face', a + 0.35 + j * 0.9, a + 1.05 + j * 0.9, 1.5, 2.3, 0.06, G(t, 0.12, 0.35));
    });
  }
  // the coffee shop: yellow case with pale letters, yellow awning, a counter open to the street
  const q = face(1), Y = rgb(206, 166, 62);
  for (const [g, a, b] of [[q, 0.2, q.len], [face(2), 0, 2.6]] as [Face, number, number][]) {
    fitOut(k, g, a + 0.1, b - 0.1, 0.12, 2.8, 0.02, ['cafe'], 77, rgb(214, 170, 60));
    g.box('metal', a, b, 3.1, y0, 0, 0.35, L(Y));
    g.rect('face', a + 0.03, b - 0.03, 3.13, y0 - 0.03, 0.356, G(Y, 0.16, 0.7));
    g.letters('y_giga', (a + b) / 2, 3.62, 0.62, { col: rgb(250, 246, 232), side: rgb(120, 92, 30), d: 0.36, t: 0.1, day: 0.25, night: 1.2, fit: (b - a) * 0.76 });
    k.quad('metal', g.at(a, 2.55, 1.3), g.at(b, 2.55, 1.3), g.at(b, 3.1, 0.1), g.at(a, 3.1, 0.1), L(rgb(230, 184, 52)));
    k.quad('metal', g.at(a, 3.08, 0.1), g.at(b, 3.08, 0.1), g.at(b, 2.53, 1.3), g.at(a, 2.53, 1.3), L(rgb(176, 134, 30)));
    g.box('metal', a, b, 0, 0.95, 0, 0.12, L(Y));
    k.detail(() => { for (let u = a + 0.3; u < b - 0.4; u += 0.8) g.rect('face', u, u + 0.55, 0.12, 0.85, 0.13, G([rgb(240, 236, 222), rgb(120, 70, 44), rgb(228, 120, 66)][Math.floor(R() * 3)], 0.12, 0.3)); });
  }
  void n;
  void blade;
}

/**
 * The bank on 성미산로: two storeys of pale metal panels, long windows whose ends lean, set in orange; a dark canopy as long as half
 * the front with the bank's name on it, a wall of black slats, the cash machines' own door.
 */
export function slantBank(k: Kit) {
  const ring: V2[] = [[-751.7, -313.3], [-765.45, -303.1], [-778.8, -321.05], [-765.1, -331.3]], street: V2 = [-0.802, 0.597];
  const fs = k.faces(ring), f = facing(fs, street), H = 9.0, pan = rgb(160, 164, 166), P = L(pan, 2.4, 0.86), OR = rgb(190, 132, 56), O = L(OR), base = L(rgb(140, 140, 138), 1.2, 0.9), dk = rgb(48, 50, 56);
  for (const g of fs) {
    if (g === f) continue;
    const holes: Hole[] = [];
    for (let u = 1.6; u + 2.2 < g.len; u += 4.6) for (const y of [1.5, 5.6]) holes.push({ u0: u, u1: u + 2.2, y0: y, y1: y + 1.7 });
    g.wall('metal', 0, g.len, 0, H, holes, P);
    for (const h of holes) g.reveal('metal', h, 0.12, L(dk)), g.glass(h.u0, h.u1, h.y0, h.y1, -0.12, { nu: 2, nv: 1, col: rgb(72, 110, 134), line: 0.035 });
  }
  // the front: a base of stone, panels, two long bands of window and orange behind them
  const W = f.len, end = 19.4;
  f.rect('metal', 0, W, 0, H, -0.12, L(dk));
  f.box('stone', 0, 11.6, 0, 1.25, -0.12, 0.06, base);
  const band = (y0: number, y1: number, parts: [number, number, number, number, 'o' | 'g' | 'p'][]) => {
    for (const [a0, a1, b0, b1, w] of parts) {
      // (a0..a1 at the foot, b0..b1 at the head)
      const q: V2[] = [[a0, y0], [a1, y0], [b1, y1], [b0, y1]], P4 = (d: number) => q.map(([u, y]) => f.at(u, y, d)) as [V3, V3, V3, V3];
      if (w === 'o') { f.plate('metal', q, -0.1, 0.07, O, O); continue; }
      if (w === 'p') { k.quad('metal', ...P4(-0.02), L(rgb(214, 214, 210))); continue; }
      const m = Math.max(2, Math.round((a1 - a0) / 1.7));
      k.quad('glass', ...P4(-0.08), { col: y0 > 4 ? rgb(84, 134, 160) : rgb(52, 76, 88), aux: [-0.02, 0.03, 0] }, [[0, 0], [m, 0], [m, 2], [0, 2]]);
      k.detail(() => {
        for (let i = 0; i <= m; i++) { const t = i / m; f.wire('metal', [[a0 + (a1 - a0) * t, y0, -0.03], [b0 + (b1 - b0) * t, y1, -0.03]], 0.08, L(rgb(44, 46, 50))); }
        for (const y of [y0, y0 + (y1 - y0) * 0.62, y1]) f.box('metal', Math.min(a0, b0) + ((y - y0) / (y1 - y0)) * Math.max(0, b0 - a0), Math.max(a1, b1), y - 0.04, y + 0.04, -0.08, 0.02, L(rgb(44, 46, 50)));
      });
    }
  };
  band(1.25, 4.05, [[0, 0.7, 0, 0.45, 'o'], [0.7, 3.2, 0.45, 2.7, 'g'], [3.2, 4.4, 2.7, 3.6, 'o'], [4.4, 8.0, 3.6, 7.3, 'g'], [8.0, 9.0, 7.3, 8.2, 'o'], [9.0, 11.5, 8.2, 11.5, 'g']]);
  band(5.75, 7.75, [[0, 0.9, 0, 0.9, 'o'], [0.9, 3.0, 0.9, 3.4, 'p'], [3.0, 3.9, 3.4, 4.3, 'o'], [3.9, 7.2, 4.3, 7.7, 'g'], [7.2, 8.5, 7.7, 9.0, 'o'], [8.5, 11.6, 9.0, 12.0, 'g'], [11.6, 12.7, 12.0, 13.1, 'o'], [12.7, 15.6, 13.1, 15.6, 'g']]);
  f.rect('metal', 0, 15.6, 4.05, 5.75, 0.02, P);
  f.rect('metal', 0, 15.6, 7.75, H, 0.02, P);
  for (const y of [4.05, 5.75, 7.75]) f.box('metal', 0, 15.6, y - 0.04, y + 0.04, -0.1, 0.05, L(shade(pan, 0.7)));
  // black slats, the cash machines' door in a leaning frame, the plain end
  f.box('metal', 15.6, end, 0, H, -0.1, 0.02, L(rgb(24, 25, 27)));
  for (let y = 0.3; y < H - 0.1; y += 0.24) f.box('metal', 15.6, end, y, y + 0.1, 0.02, 0.09, L(rgb(52, 48, 46)));
  f.wall('metal', end, W, 0, H, [{ u0: end + 0.55, u1: end + 2.0, y0: 5.7, y1: 7.5 }], P, 0.03);
  f.glass(end + 0.55, end + 2.0, 5.7, 7.5, -0.05, { nu: 2, nv: 2, col: rgb(150, 160, 162), line: 0.04, dark: true });
  const FR = L(rgb(112, 114, 118));
  f.box('metal', 16.5, 18.7, 0, 3.7, 0.05, 0.75, FR);
  f.rect('inn', 16.8, 18.4, 0.45, 3.4, 0.755, { col: rgb(196, 200, 204), aux: [0.5, 1, 0] });
  k.detail(() => {
    for (const u of [16.95, 17.75]) f.box('metal', u, u + 0.6, 0.5, 1.9, 0.76, 0.8, L(rgb(120, 126, 134))), f.box('lamp', u + 0.08, u + 0.52, 1.35, 1.75, 0.8, 0.81, L(rgb(110, 160, 206)));
    f.pane(16.8, 18.4, 0.45, 2.85, 0.84, 0.15);
    f.rect('face', 16.8, 18.4, 2.9, 3.35, 0.82, G(rgb(60, 62, 70), 0.2, 0.7));
    f.letters('y_bank', 17.6, 2.99, 0.24, { col: rgb(240, 238, 230), d: 0.83, t: 0.01, day: 0.3, night: 1.2 });
    for (let i = 0; i < 2; i++) f.box('stone', 16.4, 18.8, 0, 0.42 - i * 0.2, 0.75, 1.05 + i * 0.3, base);
  });
  // the way in: a black recess, a rolling grille, four steps and their landing, a stone pier
  f.box('metal', 11.6, 15.6, 0.8, 4.3, -0.12, 0.0, L(rgb(28, 28, 30), 0.9, 0.9));
  f.glass(12.7, 14.7, 0.85, 3.5, 0.03, { nu: 2, nv: 1, col: rgb(90, 100, 104), line: 0.05, dark: false, use: 2 });
  f.box('stone', 11.3, 15.8, 0, 0.8, -0.12, 1.5, base);
  for (let i = 0; i < 4; i++) f.box('stone', 11.5, 15.3, 0, 0.64 - i * 0.16, 1.5, 1.83 + i * 0.33, L(rgb(156, 154, 150)));
  f.box('stone', 15.0, 15.75, 0.8, 4.3, 0.9, 1.65, L(rgb(150, 152, 152), 0.9, 1.2), true);
  k.detail(() => {
    for (let y = 1.0; y < 3.5; y += 0.13) f.box('metal', 12.7, 14.7, y, y + 0.025, 0.06, 0.09, L(rgb(176, 180, 180)));
    f.rect('face', 12.0, 12.5, 1.9, 2.8, 0.02, G(rgb(230, 228, 220), 0.12, 0.3));
    f.plate('metal', Array.from({ length: 6 }, (_, i) => [15.38 + Math.cos(i * 1.047 + 0.52) * 0.26, 3.3 + Math.sin(i * 1.047 + 0.52) * 0.26] as V2), 1.65, 1.67, L(rgb(70, 124, 178)), L(DARK));
    f.rect('metal', 15.2, 15.56, 2.2, 2.75, 1.66, L(rgb(150, 100, 60)));
  });
  // the canopy
  const c0 = 9.2, c1 = 16.9, out = 2.1;
  f.box('metal', c0, c1, 4.3, 5.75, -0.05, out, L(rgb(66, 68, 78)), true);
  f.box('metal', c0 - 0.03, c1 + 0.03, 5.75, 5.95, -0.05, out + 0.08, O);
  k.quad('metal', f.at(c0, 4.29, 0), f.at(c1, 4.29, 0), f.at(c1, 4.29, out), f.at(c0, 4.29, out), L(rgb(130, 122, 110), 0.6, 0.6));
  const white = { col: rgb(238, 238, 236), side: rgb(120, 122, 126), d: out, t: 0.14, day: 0.25, night: 1.2 };
  f.letters('y_bankgroup', 10.35, 5.0, 0.32, { ...white, t: 0.06, fit: 1.7 });
  // its mark: three orange strokes crossing, a ring beside them
  for (const a of [0.2, 1.25, 2.3]) f.wire('metal', [[12.2 - Math.cos(a) * 0.46, 5.02 - Math.sin(a) * 0.46, out + 0.1], [12.2 + Math.cos(a) * 0.46, 5.02 + Math.sin(a) * 0.46, out + 0.1]], 0.12, L(rgb(222, 152, 48)));
  f.letters('y_bank', 14.6, 4.68, 0.7, { ...white, fit: 3.4 });
  k.detail(() => {
    f.letters('y_bank_br', 16.55, 4.75, 0.2, { ...white, t: 0.03, fit: 0.5 });
    for (let u = c0 + 1; u < c1; u += 1.6) f.box('lamp', u - 0.14, u + 0.14, 4.26, 4.285, 1.0, 1.28, L(rgb(255, 240, 214)));
    f.letters('y_bank', 6.2, 1.6, 0.17, { col: rgb(226, 160, 60), d: -0.07, t: 0.01, day: 0.2, night: 0.6 });
    // a planting bed along the foot, a ramp's rail before it
    for (let i = 0; i < 9; i++) { const p = f.xz(0.8 + i * 1.12, 0.75); k.shrub(p[0], 0.1, p[1], 0.5, 90 + i); }
  });
  f.box('stone', 0.2, 10.2, 0, 0.3, 0.1, 1.35, base);
  f.box('stone', 2.4, 11.4, 0, 0.62, 1.4, 1.6, base);
  rail(k, f, [[2.4, 0.5, 1.5], [11.3, 0.75, 1.5]], 0.95, L(rgb(172, 174, 176)), 4, 1.3);
  // the name again on the roof's edge, a blade at the near corner
  f.box('metal', 0, W, H, H + 0.28, -0.35, 0.12, L(rgb(176, 180, 182)), true);
  for (let u = 1; u < 9.5; u += 2) f.box('metal', u, u + 0.06, H + 0.28, H + 1.2, -0.6, -0.5, L(rgb(150, 152, 154)));
  f.letters('y_bank', 5.0, H + 0.4, 1.15, { col: rgb(206, 208, 208), side: rgb(120, 122, 124), d: -0.45, t: 0.2, day: 0.12, night: 1.1, fit: 7.2 });
  blade(k, f, 0.3, 5.0, 8.2, 0.25, 0.8, rgb(66, 62, 64), (s) => { s.letters('y_bank', s.len / 2, 7.45, 0.44, { col: rgb(238, 236, 228), d: 0.004, t: 0.01, day: 0.3, night: 1.2, down: 1.25 }); });
  k.roof('metal', ring, H, 0.6, 0.3, L(pan));
  roofGear(k, f, 13, -9, H - 0.6, 2507);
  void moulding;
}
