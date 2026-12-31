// Round 광화문 사거리, south of the square: the old newspaper hall and the tower and post office behind it, the duty-free
// house, the insurer's tower of staggered fins, the tiled corner block with the board on its roof, the hotel, the stacked
// tower at the head of 종로3길. Panoramas of 2023-12-01…03, phone pictures of 2023-12-02 (docs/districts/gwanghwamun.md).
import { Face, rgb, rng, shade, type Hole, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { back, BLACK, bed, DARK, DECK, doors, facing, fins, flat, L, roofPlant, STEEL, storeys } from './lib';

/**
 * The old newspaper hall (세종대로 152), a museum of art now: five storeys of sand-coloured tile, 21.4 m to the parapet, piers
 * between windows in twos, a bay with cut corners in the left half, a cornice with small square capitals, a long banner.
 */
export function press(k: Kit) {
  const ring: V2[] = [[4596.4, -1372.6], [4595.35, -1408.5], [4615.15, -1408.75], [4615.25, -1374.95], [4602.55, -1374.25], [4602.45, -1372.4]];
  const st = rgb(178, 163, 132), S = L(st, 0.9, 0.42), trim = L(rgb(190, 178, 150), 1.8, 0), T = 21.4, glass = rgb(44, 50, 54), fh = 4.08, y0 = 3.75;
  const R = rng(26), f = facing(k, ring, -1, 0);
  /** Windows a..b along the wall, four storeys and the ground floor. */
  const bays = (g: Face, W: [number, number][], u0: number, u1: number) => {
    const holes: Hole[] = [];
    for (const [a, b] of W) for (let j = 0; j < 5; j++) holes.push(j ? { u0: a, u1: b, y0: y0 + (j - 1) * fh + 0.35, y1: y0 + (j - 1) * fh + 2.75 } : { u0: a, u1: b, y0: 0.55, y1: 2.6 });
    g.wall('stone', u0, u1, 0, T - 1.5, holes, S);
    for (const h of holes) {
      g.reveal('stone', h, 0.42, L(shade(st, 0.74)));
      const n = h.u1 - h.u0 > 1.5 ? 2 : 1, blind = R();
      g.glass(h.u0, h.u1, h.y0, h.y1, -0.42, { nu: n, nv: 1, col: blind > 0.82 ? rgb(116, 116, 106) : glass, line: 0.05, dark: false, use: 0 });
      k.detail(() => {
        for (let i = 0; i < n; i++) {
          const w = (h.u1 - h.u0) / n;
          g.frame({ u0: h.u0 + i * w, u1: h.u0 + (i + 1) * w, y0: h.y0, y1: h.y1 }, -0.42, 0.08, 0.07, L(rgb(62, 58, 54)));
          g.box('metal', h.u0 + i * w + 0.06, h.u0 + (i + 1) * w - 0.06, h.y0 + (h.y1 - h.y0) * 0.62, h.y0 + (h.y1 - h.y0) * 0.62 + 0.06, -0.42, -0.35, L(rgb(62, 58, 54)));
        }
        if (h.y0 > 1) g.box('stone', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.12, h.y0, 0, 0.09, trim);
      });
    }
  };
  /** Shallow piers from the plinth to the cornice, a capital on each. */
  const piers = (g: Face, U: number[], w = 0.62) => {
    for (const u of U) {
      g.box('stone', u - w / 2, u + w / 2, 0, T - 2.1, 0, 0.55, S);
      g.box('stone', u - w / 2 - 0.32, u + w / 2 + 0.32, 0, T - 2.1, 0, 0.24, S);
      g.box('stone', u - w * 0.42, u + w * 0.42, T - 2.1, T - 1.5, 0, 0.7, L(rgb(170, 154, 122)));
      k.detail(() => g.box('stone', u - w * 0.22, u + w * 0.22, T - 2.45, T - 1.6, 0.55, 0.8, trim));
    }
  };
  const crown = (g: Face, u0: number, u1: number) => {
    g.box('stone', u0, u1, T - 1.5, T - 1.0, 0, 0.85, trim, true);
    g.rect('stone', u0, u1, T - 1.0, T - 0.3, 0.12, S);
    g.box('stone', u0, u1, T - 0.3, T, -0.3, 0.3, trim, true);
    g.box('stone', u0, u1, 3.1, 3.4, 0, 0.12, trim, true);
    g.box('stone', u0, u1, 0, 0.5, 0, 0.14, L(rgb(128, 122, 112), 1.2, 0.5));
  };
  const W = f.len;
  for (const g of k.faces(ring)) {
    if (g.n[0] < -0.9 && g.len > 30) continue;
    const n = Math.max(1, Math.floor((g.len - 1.2) / 4.1)), p = (g.len - 1.2) / n;
    if (g.len < 4) { g.rect('stone', 0, g.len, 0, T - 1.5, 0, S); crown(g, 0, g.len); continue; }
    bays(g, Array.from({ length: n }, (_, i) => [0.6 + i * p + p / 2 - 1.15, 0.6 + i * p + p / 2 + 1.15] as [number, number]), 0, g.len);
    piers(g, Array.from({ length: n + 1 }, (_, i) => 0.6 + i * p));
    crown(g, 0, g.len);
  }
  // the front: a narrow bay, the wall the banner hangs on, the bay with cut corners, five bays of pairs and singles
  bays(f, [[2.4, 3.3], [5.4, 7.2], [8.0, 9.8]], 0, 10.9);
  bays(f, [[15.0, 17.3], [18.9, 21.2], [23.5, 24.5], [26.6, 28.9], [30.7, 33.0]], 14.2, W);
  piers(f, [0.7, 4.4, 14.6, 18.1, 22.3, 25.6, 29.8, 34.0, W - 0.5]);
  crown(f, 0, 10.9);
  crown(f, 14.2, W);
  const P = 1.05, A = new Face(k, f.xz(10.9, 0), f.xz(11.6, P)), B = new Face(k, f.xz(11.6, P), f.xz(13.5, P)), C = new Face(k, f.xz(13.5, P), f.xz(14.2, 0));
  bays(B, [[0.4, 1.5]], 0, B.len);
  crown(B, 0, B.len);
  for (const g of [A, C]) { g.rect('stone', 0, g.len, 0, T - 1.5, 0, S); crown(g, 0, g.len); }
  k.cap('stone', [f.xz(10.9, -0.3), f.xz(11.6, P), f.xz(13.5, P), f.xz(14.2, -0.3)], T, trim);
  // doors under a flat stone hood
  f.box('stone', 15.3, 21, 3.0, 3.35, 0, 1.5, trim, true);
  doors(k, f, 15.1, 1, 0.1, 0.15, rgb(70, 58, 44));
  k.detail(() => {
    f.box('metal', 5.1, 10.1, 2.6, 18.6, 0.6, 0.66, L(rgb(206, 203, 192)));
    f.pic('ban_art', 5.12, 10.08, 2.65, 18.55, 0.67, 0, 0, 'sign');
    f.letters('press', 27.8, 3.55, 0.5, { col: rgb(70, 60, 48), side: rgb(52, 44, 36), d: 0.06, t: 0.07, day: 0, night: 0.6 });
  });
  flat(k, ring, T, 1.0, 0.35, trim);
  const s = facing(k, ring, 0, 1);
  roofPlant(k, f, 4, 32, -16, -6, T - 1, 152, 2.6);
  s.box('metal', 1, s.len - 1, T - 1, T + 1.6, -30, -29.8, L(rgb(168, 170, 166), 0.4, 0), true);
}

/**
 * The post office behind it (종로 6): blue glass banded with white tile, white posts between the windows of the top floor, a
 * basket of aerials, a screen on a frame that looks over the hall's roof. 49.6 m (the map says 51.5).
 */
export function post(k: Kit) {
  const ring: V2[] = [[4618.2, -1368.3], [4617.3, -1408.2], [4667.65, -1408.6], [4668.05, -1368.7]];
  const white = L(rgb(190, 194, 192), 0.9, 0.45), blue = rgb(62, 86, 112), T = 49.6, fh = 3.62, top = 45.1;
  for (const f of k.faces(ring)) {
    const west = f.n[0] < -0.9, n = Math.round(f.len / 3.55), p = f.len / n;
    // from the ground: nine storeys of a band and a strip of glass
    const y0 = top - 11 * fh;
    for (let j = 0; j < 11; j++) {
      const y = y0 + j * fh, mid = west && j > 6 ? [9, 29.4] : j > 6 && f.len > 45 ? [f.len * 0.3, f.len * 0.7] : null;
      const S: [number, number][] = mid ? [[0, mid[0]], [mid[1], f.len]] : [[0, f.len]];
      for (const [a, b] of S) {
        f.glass(a, b, y, y + 1.95, 0, { nu: Math.round((b - a) / 1.18), nv: 1, col: blue, line: 0.03, use: 0 });
        f.box('stone', a, b, y + 1.95, y + fh, 0, 0.1, white);
      }
      if (mid) f.glass(mid[0], mid[1], y, y + fh, 0, { nu: Math.round((mid[1] - mid[0]) / 1.18), nv: 2, col: blue, line: 0.03, use: 0 });
    }
    for (let i = 0; i <= n; i++) {
      const u = Math.min(Math.max(i * p, 0.3), f.len - 0.3), low = west ? u > 9 && u < 29 : f.len > 45 && u > f.len * 0.3 && u < f.len * 0.7;
      f.box('stone', u - 0.3, u + 0.3, low ? 35 : top, T - 0.8, 0, 0.34, white);
    }
    f.glass(0, f.len, top, T - 0.8, -0.1, { nu: n * 3, nv: 1, col: rgb(48, 58, 72), line: 0.04, use: 0 });
    f.box('stone', 0, f.len, T - 0.8, T, -0.3, 0.42, white, true);
    f.box('stone', 0, f.len, top - 0.3, top, 0, 0.2, white, true);
    // the public hall at the pavement
    const open = f.n[1] < -0.9 || f.n[0] > 0.9;
    f.rect('stone', 0, f.len, open ? 6.4 : 0, y0 + 0.02, 0.01, L(rgb(128, 128, 124), 1.2, 0.8));
    if (open) {
      const h = 4.6;
      f.wall('stone', 0, f.len, 0, 6.4, [{ u0: 3, u1: f.len - 3, y0: 0.15, y1: h }], L(rgb(150, 150, 146), 1.2, 0.8), 0.3);
      fitOut(k, f, 3, f.len - 3, 0.15, h, 0.12, ['bank', 'office', 'bank'], 6);
      doors(k, f, f.len / 2 - 2, 2, 0.15, 0.16);
      f.letters('post', f.len / 2, 5.0, 0.95, { col: rgb(196, 160, 84), side: rgb(120, 92, 48), d: 0.32, t: 0.1, day: 0.02, night: 1 });
    }
  }
  flat(k, ring, T, 0.9, 0.3, white);
  const f = facing(k, ring, -1, 0);
  ['post'].forEach((id) => f.letters(id, 19.6, 45.9, 2.1, { col: rgb(188, 170, 120), side: rgb(120, 104, 70), d: 0.36, t: 0.12, day: 0.02, night: 1, track: 1.45 }));
  // the screen on its frame
  const D = 1.7;
  f.box('metal', 0.2, 27, 26.6, 38.2, D - 0.5, D, L(rgb(44, 46, 50), 1.6, 1.6), true);
  f.pic('scr_wave', 0.35, 26.85, 26.75, 38.05, D + 0.03, 0.2, 0, 'sign');
  k.detail(() => {
    for (let u = 0.6; u < 27; u += 2.2) {
      k.bar('metal', f.at(u, 38.2, D - 0.2), f.at(u, 39.6, 0.1), 0.09, 0.09, L(STEEL));
      f.box('metal', u - 0.05, u + 0.05, 26.6, 38.2, 0.05, 0.15, L(STEEL));
    }
    for (const y of [27, 32, 37.6]) f.box('metal', 0.3, 27, y, y + 0.1, 0.4, 0.5, L(STEEL));
  });
  roofPlant(k, f, 3, 16, -34, -14, T - 0.9, 6, 3.6);
  f.box('metal', 18.5, 26, T - 0.9, T + 1.4, -12, -4, L(rgb(96, 102, 104), 1.2, 0), true);
  k.detail(() => {
    // the ring of aerials
    const c = f.xz(18, -4.2), n = 14, r = 2.1;
    k.tube('metal', c[0], c[1], 0.12, T - 0.9, T + 1.6, L(STEEL), 8);
    for (const y of [T + 0.9, T + 1.9]) f.wire('metal', Array.from({ length: n + 1 }, (_, i) => [18 + Math.cos((i / n) * 6.283) * r, y, -4.2 + Math.sin((i / n) * 6.283) * r] as [number, number, number]), 0.07, L(STEEL));
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, u = 18 + Math.cos(a) * r, d = -4.2 + Math.sin(a) * r, h = 2.6 + (i % 3) * 0.9; f.box('metal', u - 0.05, u + 0.05, T + 0.7, T + h, d - 0.05, d + 0.05, L(rgb(186, 188, 186))); }
    f.box('metal', 17.96, 18.04, T + 1, T + 6.5, -4.24, -4.16, L(STEEL));
  });
}

/**
 * The newspaper's tower (청계천로 1): a slab of glass with a rounded west end, a ledge at every storey (balconies with rails round
 * the end), twenty storeys of 4.05 m over a stone foot 16.6 m tall, a wide cut near the top of the south wall, a round lid that
 * reaches out over the end. 101 m. The great curved screen that hangs on it from 13 to 61 m is placescreen.ts's: behind it the wall
 * is kept flat.
 */
export function media(k: Kit) {
  const arc: V2[] = [[4613.8, -1349.05], [4612.7, -1348.75], [4611.25, -1348.65], [4610.3, -1348.65], [4609.0, -1348.75], [4607.7, -1349.35], [4606.3, -1350.15], [4605.0, -1351.05], [4603.9, -1352.55], [4603.3, -1354.25], [4603.15, -1356.3], [4603.2, -1357.8], [4603.65, -1359.2], [4604.4, -1360.8], [4605.55, -1362.3], [4607.0, -1363.2], [4608.6, -1364.05], [4610.6, -1364.4]];
  const ring: V2[] = [[4658.2, -1344.6], ...arc, [4648.4, -1364.4], [4655.25, -1362.45], [4659.35, -1355.6]];
  const T = 98.4, y0 = 16.6, fh = 4.05, n = 20, glass = rgb(112, 130, 140), pale = L(rgb(186, 190, 190)), SC = 62;
  const slot = { u0: 19.5, u1: 33.5, j: 16 };
  for (const f of k.faces(ring)) {
    const south = f.len > 40 && f.n[1] > 0.9, end = f.len < 3.4;
    for (let j = 0; j < n; j++) {
      const y = y0 + j * fh, S: [number, number][] = south && (j === slot.j || j === slot.j + 1) ? [[0, slot.u0], [slot.u1, f.len]] : [[0, f.len]];
      for (const [a, b] of S) {
        const c = Math.max(1, Math.round((b - a) / 1.5));
        f.glass(a, b, y, y + 1.25, 0, { nu: c, nv: 1, col: rgb(150, 168, 172), line: 0.03, dark: false, use: 4 });
        f.glass(a, b, y + 1.25, y + fh, 0, { nu: c, nv: 1, col: glass, line: 0.03, use: 0 });
      }
      if (south) {
        // (the ledge stops where the screen hangs)
        f.box('metal', y < SC ? 31 : 0, f.len, y - 0.2, y + 0.02, 0, 0.8, pale, true);
        k.detail(() => f.wire('metal', [[y < SC ? 31 : 0, y + 0.5, 0.75], [f.len, y + 0.5, 0.75]], 0.05, L(STEEL)));
      } else if (!end) f.box('metal', 0, f.len, y - 0.2, y + 0.02, 0, 0.5, pale, true);
    }
    f.rect('metal', 0, f.len, y0 + n * fh, T, 0.05, L(rgb(206, 207, 203), 1.5, 0));
    if (south) {
      const h = { u0: slot.u0, u1: slot.u1, y0: y0 + slot.j * fh, y1: y0 + (slot.j + 2) * fh };
      f.reveal('metal', h, 2.6, L(rgb(196, 198, 196), 1.5, 1.5));
      f.glass(h.u0, h.u1, h.y0, h.y1, -2.6, { nu: 9, nv: 2, col: glass, line: 0.04, use: 0 });
      f.letters('daily', 11.5, y0 + n * fh + 0.15, 1.35, { col: rgb(72, 96, 122), side: rgb(50, 66, 84), d: 0.12, t: 0.15, day: 0, night: 1 });
    }
    // the foot: grey stone and tall glass, a colonnade on the south
    const g = L(rgb(150, 152, 150), 1.35, 1.1);
    if (south) {
      f.glass(0, f.len, 7.6, y0, 0, { nu: 28, nv: 3, col: rgb(92, 106, 112), line: 0.04, use: 0 });
      f.box('stone', 0, f.len, 6.4, 7.6, -3.2, 0.1, g, true);
      const i = f.part(0, f.len, -3.2);
      fitOut(k, i, 0, f.len, 0.12, 5.6, 0, ['lobby', 'bank', 'cafe', 'lobby'], 1);
      i.box('metal', 0, f.len, 5.6, 6.4, -0.1, 0.05, L(DARK));
      doors(k, i, 20, 3, 0.12, 0.03);
      for (let u = 2.5; u < f.len; u += 6.6) { const p = f.xz(u, -0.75); k.tube('stone', p[0], p[1], 0.55, 0, 6.4, g, 18); }
      i.letters('bank', 14.5, 5.72, 0.5, { col: rgb(210, 208, 200), d: 0.06, t: 0.06, day: 0.02, night: 1 });
    } else {
      f.glass(0, f.len, 5.4, y0, 0, { nu: Math.max(1, Math.round(f.len / 1.4)), nv: 4, col: rgb(92, 106, 112), line: 0.04, use: 0 });
      f.rect('stone', 0, f.len, 0, 5.4, 0, g);
      if (!end && f.n[1] < -0.9) fitOut(k, f, 6, f.len - 6, 0.12, 4.6, 0.02, ['lobby', 'office'], 3);
    }
    f.box('stone', 0, f.len, y0 - 0.55, y0 - 0.2, 0, south ? 0.05 : 0.35, g, true);
  }
  // balconies round the end: a slab, its rail of steel mesh, a hand rail
  const A = arc.slice(1);
  const out = (d: number): V2[] => A.map((p, i) => {
    const a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] - ((b[1] - a[1]) / l) * -d * -1, p[1] + ((b[0] - a[0]) / l) * -d * -1] as V2;
  });
  const sgn = Math.hypot(out(1)[9][0] - 4625, out(1)[9][1] + 1357) > Math.hypot(A[9][0] - 4625, A[9][1] + 1357) ? 1 : -1, O = out(1.15 * sgn);
  for (let j = 0; j < n; j++) {
    const y = y0 + j * fh, low = y < SC;
    const from = low ? 11 : 0; // north of the screen only
    for (let i = from; i + 1 < A.length; i++) {
      k.quad('metal', [A[i][0], y, A[i][1]], [A[i + 1][0], y, A[i + 1][1]], [O[i + 1][0], y, O[i + 1][1]], [O[i][0], y, O[i][1]], pale);
      k.quad('metal', [O[i][0], y, O[i][1]], [O[i + 1][0], y, O[i + 1][1]], [A[i + 1][0], y, A[i + 1][1]], [A[i][0], y, A[i][1]], pale);
      k.quad('metal', [O[i][0], y - 0.3, O[i][1]], [O[i + 1][0], y - 0.3, O[i + 1][1]], [O[i + 1][0], y + 1.05, O[i + 1][1]], [O[i][0], y + 1.05, O[i][1]], L(rgb(188, 194, 194), 0.6, 0.3, 1));
      k.quad('metal', [O[i + 1][0], y - 0.3, O[i + 1][1]], [O[i][0], y - 0.3, O[i][1]], [O[i][0], y + 1.05, O[i][1]], [O[i + 1][0], y + 1.05, O[i + 1][1]], L(rgb(160, 166, 166), 0.6, 0.3, 1));
      k.detail(() => k.bar('metal', [O[i][0], y + 1.08, O[i][1]], [O[i + 1][0], y + 1.08, O[i + 1][1]], 0.08, 0.06, L(STEEL)));
    }
  }
  k.cap('conc', ring, T - 0.8, DECK);
  // the drum and the lid
  const c: V2 = [4611.2, -1356.6];
  k.tube('metal', c[0], c[1], 6.8, T - 1, T + 1.4, L(rgb(176, 180, 180), 1.2, 0), 32);
  k.tube('metal', c[0], c[1], 9.7, T + 1.4, T + 2.2, L(rgb(168, 160, 146)), 40);
  const f = facing(k, ring, 0, 1);
  roofPlant(k, f, 16, 42, -16, -3, T - 0.8, 452, 2.6);
}

/**
 * The duty-free house (세종대로 149): blue curtain wall whose edges are bitten by silver bands of uneven length on the front, bands
 * all the way along the other sides, round corners, a blank grey frieze with the name, a stone and glass foot 10.4 m tall. 85.3 m.
 */
export function dutyFree(k: Kit) {
  const c = 3.0, cor = (x: number, z: number, a: number): V2[] => [0, 1, 2, 3].map((i) => { const t = a + (i / 3) * (Math.PI / 2); return [x + Math.cos(t) * c, z + Math.sin(t) * c] as V2; });
  const ring: V2[] = [...cor(4486 - c, -1333.9 - c, 0), ...cor(4454.8 + c, -1333.2 - c, Math.PI / 2), ...cor(4453.7 + c, -1383.8 + c, Math.PI), ...cor(4485 - c, -1384.2 + c, Math.PI * 1.5)];
  const T = 85.3, y0 = 10.6, n = 18, fh = 3.8, blue = rgb(66, 86, 106), silver = L(rgb(170, 173, 172), 2.6, 0.7), grey = L(rgb(146, 152, 154), 1.3, 1.6), R = rng(149);
  const foot = L(rgb(176, 172, 164), 1.5, 0.85), top = y0 + n * fh;
  for (const f of k.faces(ring)) {
    const front = f.len > 40, round = f.len < 4;
    for (let j = 0; j < n; j++) {
      const y = y0 + j * fh;
      if (front) {
        f.glass(0, f.len, y, y + fh, 0, { nu: 32, nv: 3, col: blue, line: 0.03, use: 0 });
        // bands from both edges, each in two steps
        const a = 5.2 + 2.6 * Math.sin(j * 1.9) + R() * 1.6, b = 5.2 + 2.6 * Math.sin(j * 1.9 + 2.2) + R() * 1.6;
        for (const e of [0, 1]) {
          const la = a - e * 2.4, lb = b - e * 2.4;
          f.box('metal', 0, la, y + (e ? 1.05 : 0), y + (e ? 1.9 : 1.05), 0, 0.12, silver);
          f.box('metal', f.len - lb, f.len, y + (e ? 1.05 : 0), y + (e ? 1.9 : 1.05), 0, 0.12, silver);
        }
      } else {
        const m = Math.max(1, Math.round(f.len / 1.35));
        f.glass(0, f.len, y + 1.9, y + fh, 0, { nu: m, nv: 1, col: rgb(74, 112, 134), line: 0.04, use: 0 });
        f.box('metal', 0, f.len, y, y + 1.9, 0, 0.12, silver);
        if (!round) k.detail(() => f.box('metal', 0, f.len, y + 0.92, y + 0.98, 0.12, 0.16, L(rgb(120, 124, 126))));
      }
    }
    f.rect('metal', 0, f.len, top, T, 0.12, front ? grey : silver);
    f.box('metal', 0, f.len, top - 0.12, top, 0, 0.3, L(rgb(132, 136, 138)), true);
    // the foot
    if (round || f.n[0] < -0.9 || f.n[1] < -0.9) {
      f.rect('stone', 0, f.len, 0, y0, 0.12, foot);
      if (!round) f.glass(4, f.len - 4, 5.4, 9.2, 0.14, { nu: Math.round((f.len - 8) / 2), nv: 2, col: rgb(70, 92, 102), line: 0.05, use: 2 });
    } else {
      const e = front ? 9.5 : 6, w = f.len;
      f.wall('stone', 0, w, 0, y0, [{ u0: e, u1: w - (front ? 3 : 5), y0: 0.12, y1: 9.3 }], foot, 0.12);
      const i = f.part(e, w - (front ? 3 : 5), -1.6);
      i.glass(0, i.len, 5.0, 9.3, 0, { nu: Math.round(i.len / 1.6), nv: 2, col: rgb(92, 116, 122), line: 0.04, use: 2 });
      i.box('metal', 0, i.len, 4.6, 5.0, -0.1, 0.06, L(DARK));
      fitOut(k, i, 0, i.len, 0.12, 4.6, 0, front ? ['beauty', 'clothes', 'beauty', 'shoes'] : ['clothes', 'lobby', 'beauty'], 149);
      f.reveal('stone', { u0: e, u1: w - (front ? 3 : 5), y0: 0.12, y1: 9.3 }, 1.7, foot);
      for (let u = e + 3.6; u < w - 5; u += 7.2) { const p = f.xz(u, -0.75); k.tube('stone', p[0], p[1], 0.5, 0, 9.3, L(rgb(186, 184, 178), 0, 1.6), 18); }
      doors(k, i, i.len / 2 - 3, 3, 0.12, 0.03);
      k.detail(() => {
        f.box('metal', 2.2, 7.6, 1.6, 9.0, 0.12, 0.18, L(DARK));
        f.pic('ban_shop', 2.3, 7.5, 1.7, 8.9, 0.19, 0, 0.25, 'sign');
      });
    }
  }
  k.cap('metal', back(ring, -0.12), T, silver, false, [back(ring, 0.7)]);
  for (const f of k.faces(back(ring, 0.7))) { const b = new Face(k, f.xz(f.len, 0), f.xz(0, 0)); b.rect('metal', 0, b.len, T - 1.2, T, 0, silver); }
  k.cap('conc', back(ring, 0.68), T - 1.2, DECK);
  const f = facing(k, ring, 1, 0);
  // (the name stood in red letters at the left end of the frieze)
  f.letters('dfs', 11.2, top + 3.35, 2.1, { col: rgb(176, 58, 52), side: rgb(120, 40, 38), d: 0.14, t: 0.22, day: 0.05, night: 1.2 });
  f.letters('dfs2', 9.4, top + 0.75, 1.7, { col: rgb(64, 66, 72), side: rgb(48, 50, 54), d: 0.14, t: 0.18, day: 0, night: 0.9 });
  roofPlant(k, f, 4, 40, -27, -5, T - 1.2, 197, 4.2);
  k.cap('stone', back(ring, -0.1), 0.1, L(rgb(168, 164, 156), 0.9, 0.9));
  bed(k, f, 1.5, 8.5, 1.2, 2.3, 8);
}

/**
 * The insurer's tower (세종대로 163): sixteen bays of blue-grey glass between deep stone fins that step sideways from storey to
 * storey, a ledge at each floor, close louvres over the plant floors, tall open fins for a crown. 56.6 m (the map says 57.9).
 */
export function insurer(k: Kit) {
  const ring: V2[] = [[4491.55, -1494.45], [4462.55, -1493.55], [4451.75, -1512.0], [4450.95, -1528.9], [4490.1, -1530.25]];
  const st = rgb(122, 126, 122), F = L(st, 0, 3.3), glass = rgb(98, 118, 132), T = 56.6, y0 = 7.4, fh = 3.3, n = 11, D = 0.62;
  const core = back(ring, D);
  for (const f of k.faces(core)) {
    const W = f.len, m = Math.max(4, Math.round(W / 2.24)), p = W / m;
    for (let j = 0; j < n; j++) {
      const y = y0 + j * fh, s = j % 2 ? 0.42 : -0.02;
      f.glass(0, W, y + 0.12, y + 0.85, 0, { nu: m, nv: 1, col: rgb(70, 88, 100), line: 0.04, use: 4 });
      f.glass(0, W, y + 0.85, y + fh, 0, { nu: m * 2, nv: 1, col: glass, line: 0.03, use: 0 });
      fins(f, 'stone', 0.05 + s, m, p * ((W - 0.52) / W), 0.42, y, y + fh, 0, D, F);
      f.box('stone', 0, W, y - 0.1, y + 0.12, 0, D + 0.1, L(shade(st, 0.94)), true);
    }
    // the plant floors: ledges close together
    const a = y0 + n * fh, b = T - 4.4;
    f.rect('metal', 0, W, a, b, 0, L(rgb(70, 78, 84), 1.2, 0.3));
    for (let y = a, i = 0; y < b - 0.2; y += 1.18, i++) {
      f.box('stone', 0, W, y - 0.1, y + 0.12, 0, D + 0.1, L(shade(st, 0.94)), true);
      fins(f, 'stone', 0.05 + (i % 2 ? 0.42 : 0), m, p * ((W - 0.52) / W), 0.42, y, y + 1.18, 0, D, F);
    }
    // the crown
    f.box('stone', 0, W, b - 0.1, b + 0.9, -0.2, D + 0.1, L(rgb(142, 145, 140)), true);
    fins(f, 'stone', 0.05, m + 1, (W - 0.2) / m, 0.14, b + 0.9, T - 0.25, -1.2, D, F);
    f.box('stone', 0, W, T - 0.25, T, -1.4, D + 0.16, L(shade(st, 1.05)), true);
    const g = new Face(k, f.xz(W, -1.3), f.xz(0, -1.3));
    f.rect('metal', 0, W, b + 0.9, T - 0.25, -1.4, L(rgb(120, 124, 122), 0.5, 0));
    g.rect('metal', 0, W, b, T - 0.25, 0.12, L(rgb(120, 124, 122), 0.5, 0));
  }
  k.cap('conc', back(core, 1.4), b0(T), DECK);
  k.cap('stone', ring, y0 - 0.1, L(rgb(120, 118, 112), 1.4, 1.4), true);
  // the hall stands back behind dark granite piers, under a thin roof
  const hall = back(ring, 3.4), dark = L(rgb(82, 80, 76), 1.1, 1.4);
  for (const f of k.faces(hall)) {
    f.glass(0, f.len, 4.7, y0, 0, { nu: Math.round(f.len / 1.6), nv: 1, col: rgb(62, 78, 84), line: 0.05, use: 2 });
    f.box('metal', 0, f.len, 4.4, 4.7, -0.1, 0.06, L(BLACK));
    if (f.n[0] > 0.9 || f.n[1] < -0.9) { fitOut(k, f, 0, f.len, 0.12, 4.4, 0, ['lobby', 'cafe', 'lobby'], 163); doors(k, f, f.len * 0.5 - 2, 3, 0.12, 0.03); }
    else storeys(f, 0, f.len, 0, 1, 4.4, 1, rgb(60, 72, 78), dark, { m: 'stone', pane: 2 });
  }
  for (const f of k.faces(ring)) for (let u = 1; u < f.len; u += 6.72) f.box('stone', Math.min(u, f.len - 1.1), Math.min(u + 1.1, f.len), 0, y0, -1.2, -0.1, dark);
  const n2 = facing(k, ring, 0, -1);
  n2.box('metal', 5, 16, 4.3, 4.62, 0, 3.4, L(rgb(140, 138, 130), 1.3, 0), true);
  k.cap('stone', ring, 0.1, L(rgb(150, 148, 142), 0.9, 0.9));
  const f = facing(k, ring, 1, 0);
  roofPlant(k, f, 6, 30, -30, -6, b0(T), 163, 2.8);
  f.letters('sea', f.len - 6.2, T - 6.1, 1.15, { col: rgb(206, 208, 204), side: rgb(120, 122, 122), d: 0.1, t: 0.16, day: 0.03, night: 1.1 });
}
const b0 = (T: number) => T - 3.2;

/**
 * The corner block (세종대로 159): nine storeys of cream tile with ribbon windows in green glass over three dark ones, a board across
 * the roof that hides the plant.
 */
export function cornerBlock(k: Kit) {
  const ring: V2[] = [[4492.45, -1464.5], [4490.8, -1463.6], [4479.05, -1474.95], [4486.2, -1480.25], [4491.8, -1482.1]];
  const cream = L(rgb(170, 162, 138), 1.2, 0.85), dark = L(rgb(46, 46, 48), 1.6, 0.8), T = 37.8, y0 = 11.2, n = 8, fh = 3.28;
  const R = rng(196);
  for (const f of k.faces(ring)) {
    const W = f.len, e = W > 5 ? 1.7 : 0.3;
    for (let j = 0; j < n; j++) {
      const y = y0 + j * fh;
      if (W < 3) { f.rect('stone', 0, W, y, y + fh, 0, cream); continue; }
      const h = { u0: e, u1: W - e, y0: y + 1.15, y1: y + 2.65 };
      f.rect('stone', 0, W, y, h.y0, 0, cream);
      f.rect('stone', 0, h.u0, h.y0, h.y1, 0, cream);
      f.rect('stone', h.u1, W, h.y0, h.y1, 0, cream);
      f.rect('stone', 0, W, h.y1, y + fh, 0, cream);
      f.reveal('stone', h, 0.22, cream);
      const m = Math.max(2, Math.round((W - 2 * e) / 1.35));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.22, { nu: m, nv: 1, col: R() > 0.4 ? rgb(92, 130, 122) : rgb(64, 84, 86), line: 0.05, use: 0 });
      k.detail(() => {
        for (let i = 0; i < m; i += 3) f.frame({ u0: h.u0 + ((h.u1 - h.u0) * i) / m, u1: h.u0 + ((h.u1 - h.u0) * Math.min(m, i + 3)) / m, y0: h.y0, y1: h.y1 }, -0.22, 0.07, 0.07, L(rgb(196, 194, 182)));
        f.box('metal', h.u0, h.u1, h.y0 + 0.42, h.y0 + 0.48, -0.22, -0.15, L(rgb(196, 194, 182)));
      });
    }
    f.rect('stone', 0, W, y0 + n * fh, T, 0, cream);
    // the dark foot, with the shops
    f.rect('stone', 0, W, 4.4, y0, 0.05, dark);
    if (W > 5) {
      for (const y of [5.6, 8.6]) f.glass(e, W - e, y, y + 1.7, 0.07, { nu: Math.round(W / 1.6), nv: 1, col: rgb(52, 58, 62), line: 0.05, use: 2 });
      f.box('stone', 0, 0.8, 0, 4.4, -0.3, 0.05, dark);
      f.box('stone', W - 0.8, W, 0, 4.4, -0.3, 0.05, dark);
      f.box('metal', 0.8, W - 0.8, 3.5, 4.4, -0.2, 0.05, L(BLACK));
      // (the block narrows to a point at its north end: rooms only where there is depth for them)
      const e1 = f.n[0] > 0.9 ? 9.6 : 0.8;
      if (e1 > 1) fitOut(k, f, 0.8, e1, 0.1, 3.5, -0.1, ['cafe'], 159);
      f.glass(e1, W - 0.8, 0.1, 3.5, -0.05, { nu: Math.max(2, Math.round((W - e1) / 1.6)), nv: 1, col: rgb(92, 96, 92), line: 0.05, use: 2 });
      k.detail(() => f.box('metal', 0, W, 4.4, 4.5, 0.05, 0.3, L(rgb(90, 88, 84)), true));
    } else f.rect('stone', 0, W, 0, 4.4, 0.05, dark);
  }
  flat(k, ring, T, 0.7, 0.25, cream);
  const f = facing(k, ring, 1, 0);
  f.letters('books', f.len * 0.36, 3.72, 0.44, { col: rgb(206, 202, 190), d: 0.06, t: 0.05, day: 0.02, night: 1.1 });
  f.letters('law', f.len * 0.5, y0 + 7 * fh + 0.3, 0.55, { col: rgb(70, 84, 104), d: 0.02, t: 0.06, day: 0, night: 0.9 });
  // the board, a second one round the corner to the south
  const s = facing(k, ring, -0.6, 1);
  for (const [g, a, b] of [[f, 0.4, f.len], [s, 0.2, s.len]] as const) {
    g.box('metal', a, b, T + 0.4, T + 7.6, -0.9, -0.25, L(rgb(36, 40, 46), 1.4, 1.4), true);
    g.pic('ad_roof', a + 0.12, b - 0.12, T + 0.5, T + 7.5, -0.22, 0, 0.5, 'sign');
  }
  k.detail(() => {
    for (let u = 1; u < f.len; u += 2.6) k.bar('metal', f.at(u, T + 6.4, -0.9), f.at(u, T - 0.6, -4), 0.12, 0.12, L(STEEL));
    for (let u = 1; u < f.len; u += 2.6) f.box('metal', u, u + 0.1, T + 7.6, T + 7.9, -0.3, 0.6, L(STEEL), true);
  });
}

/**
 * The hotel (새문안로 97): two slabs of glass with close upright blades, a dark slot between them on the east side, a crown of open
 * grid, a splayed soffit over a glass podium. 101.5 m. The map holds seven scraps of old houses here instead: its corners were
 * found by crossing the bearings from three panoramas (within about 2 m); the depth to the north is from one bearing.
 */
export function hotel(k: Kit) {
  const x0 = 4395.6, x1 = 4433.8, z0 = -1453.9, z1 = -1500, s0 = -1463.4, s1 = -1465.8, T = 101.5, y0 = 23.5;
  const A: V2[] = [[x1, z0], [x0, z0], [x0, s0], [x1, s0]], B: V2[] = [[x1, s1], [x0, s1], [x0, z1], [x1, z1]];
  const blade = L(rgb(156, 154, 148)), glass = rgb(82, 94, 102);
  for (const [i, ring] of [A, B].entries()) {
    const top = T - i * 0.6;
    for (const f of k.faces(ring)) {
      if ((i === 0 && f.n[1] < -0.9) || (i === 1 && f.n[1] > 0.9)) { f.rect('metal', 0, f.len, y0, top - 5, 0, L(rgb(54, 58, 62), 1.5, 3.6)); continue; }
      const m = Math.round(f.len / 1.32), n = 20, fh = (top - 5 - y0) / n;
      f.glass(0, f.len, y0, top - 5, 0, { nu: m, nv: n * 2, col: glass, line: 0.03, use: 1 });
      for (let j = 0; j < n; j++) f.box('metal', 0, f.len, y0 + j * fh, y0 + j * fh + 0.42, 0, 0.1, L(rgb(110, 116, 118)));
      fins(f, 'metal', 0, m + 1, (f.len - 0.14) / m, 0.14, y0 - 0.6, top - 5, 0, 0.42, blade);
      // the open grid of the crown
      fins(f, 'metal', 0, m + 1, (f.len - 0.14) / m, 0.14, top - 5, top, -0.4, 0.42, blade);
      for (let y = top - 4.2; y < top; y += 1.0) f.box('metal', 0, f.len, y, y + 0.14, -0.3, 0.2, blade, true);
    }
    k.cap('conc', ring, top - 5, DECK);
  }
  const slot: V2[] = [[x1 - 3.4, s0], [x0 + 3.4, s0], [x0 + 3.4, s1], [x1 - 3.4, s1]];
  for (const f of k.faces(slot)) if (Math.abs(f.n[0]) > 0.9) f.glass(0, f.len, y0, T - 6, 0, { nu: 2, nv: 40, col: rgb(36, 42, 48), line: 0.05, use: 1 });
  k.cap('conc', slot, T - 6, DECK);
  const e = facing(k, B, 1, 0);
  for (const f of [e]) f.box('metal', 8, 28, T - 5.6, T - 1.4, -26, -8, L(rgb(120, 126, 128), 1.2, 0), true);
  // the splay and the podium
  const all: V2[] = [[x1, z0], [x0, z0], [x0, z1], [x1, z1]], low = back(all, 2.2), n = all.length;
  const lo = [...k.faces(low)], hi = [...k.faces(all)];
  for (let i = 0; i < n; i++) { const a = lo[i], b = hi[i]; k.quad('metal', a.at(0, y0 - 3, 0), a.at(a.len, y0 - 3, 0), b.at(b.len, y0 - 0.6, 0.42), b.at(0, y0 - 0.6, 0.42), L(rgb(196, 190, 176), 1.3, 0)); }
  k.cap('metal', back(all, -0.42), y0 - 0.6, DECK);
  for (const f of k.faces(low)) {
    for (let j = 0; j < 4; j++) {
      const y = 5.3 + j * 3.8;
      f.glass(0, f.len, y, y + 3.8 - 0.25, 0, { nu: Math.round(f.len / 1.6), nv: 1, col: rgb(96, 108, 112), line: 0.04, use: 2 });
      f.box('metal', 0, f.len, y + 3.55, y + 3.8, 0, 0.12, L(rgb(120, 122, 120)));
    }
    f.box('stone', 0, f.len, 4.7, 5.3, -0.1, 0.12, L(rgb(120, 112, 100), 1.6, 0));
    const st = L(rgb(150, 142, 128), 1.4, 0.9);
    if (f.n[1] > 0.9 || f.n[0] > 0.9) {
      const a = 5, b = f.len - 5;
      f.box('stone', 0, a, 0, 4.7, -0.3, 0.05, st);
      f.box('stone', b, f.len, 0, 4.7, -0.3, 0.05, st);
      fitOut(k, f, a, b, 0.12, 4.7, 0, ['lobby', 'cafe'], 97);
      doors(k, f, (a + b) / 2 - 3, 3, 0.12, 0.03, rgb(120, 96, 60));
    } else f.rect('stone', 0, f.len, 0, 4.7, 0, st);
  }
  const s = facing(k, low, 0, 1);
  s.box('metal', s.len / 2 - 7, s.len / 2 + 7, 4.4, 4.9, 0.1, 2.0, L(rgb(120, 96, 60), 1.4, 0), true);
  s.letters('hotel', s.len / 2, 4.95, 0.62, { col: rgb(190, 166, 112), side: rgb(120, 100, 66), d: 1.7, t: 0.08, day: 0.03, night: 1.1 });
  k.cap('stone', all, 0.1, L(rgb(162, 156, 146), 0.9, 0.9));
}

/**
 * The stacked tower (종로3길 17): boxes set a little out of line, dark lattice over a glass foot of five storeys, a tan one whose lower
 * half is pierced with square holes, blue glass on top; a second stack behind it to the north, pierced gold from the foot up. 107 m
 * (the map has the north stack and a block of 16 m). The south stack is measured on its west and south walls; the north stack's height is the map's,
 * what it wears over 74 m an estimate.
 */
export function stacks(k: Kit) {
  const X0 = 4698.4, X1 = 4735.7, Z0 = -1462.2, Z1 = -1568.2, M0 = -1507, M1 = -1519;
  const box = (x0: number, x1: number, za: number, zb: number): V2[] => [[x1, za], [x0, za], [x0, zb], [x1, zb]];
  const tan = L(rgb(130, 117, 104), 3, 1.33), gold = rgb(134, 112, 78), blue = rgb(92, 116, 140), brown = rgb(58, 52, 52);
  const Y = [24, 52.6, 66, 81.5, 104.5];
  const south: [V2[], number, number][] = [[box(X0 + 0.1, X1 - 0.1, Z0 - 1.2, M0), Y[0], Y[1]], [box(X0 - 0.2, X1 + 0.2, Z0 - 0.1, M0 - 1), Y[1], Y[3]], [box(X0 + 1.2, X1 - 1.2, Z0 - 1.6, M0 + 1), Y[3], Y[4]]];
  /** A wall of pierced sheet: panels of 12 by 8 holes, drawn. */
  const pierced = (f: Face, a: number, b: number, y0: number, y1: number, d = 0) => {
    const nu = Math.max(1, Math.round((b - a) / 11)), nv = Math.max(1, Math.round((y1 - y0) / 7.4));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) f.pic('holes', a + ((b - a) * i) / nu, a + ((b - a) * (i + 1)) / nu, y0 + ((y1 - y0) * j) / nv, y0 + ((y1 - y0) * (j + 1)) / nv, d, 0, 0.1, 'sign');
  };
  const lines = (f: Face, y0: number, y1: number, fh: number, l: ReturnType<typeof L>) => k.detail(() => { for (let y = y0; y < y1; y += fh) f.box('metal', 0, f.len, y, y + 0.09, 0, 0.14, l); });
  // the dark lattice, storeys showing through as thin lines
  for (const f of k.faces(south[0][0])) {
    f.rect('metal', 0, f.len, Y[0], Y[1], 0, L(brown, 1.24, 0.95));
    f.glass(0, f.len, Y[0] + 0.3, Y[1] - 0.4, 0.03, { nu: Math.round(f.len / 1.24), nv: 21, col: rgb(56, 54, 56), line: 0.12, use: 0 });
    lines(f, Y[0] + 1.33, Y[1], 1.33, L(rgb(98, 86, 78)));
  }
  for (const f of k.faces(south[1][0])) {
    if (Math.abs(f.n[0]) > 0.9) {
      pierced(f, 0, f.len, Y[1], Y[2]);
      f.rect('metal', 0, f.len, Y[2], Y[3], 0, tan);
    } else { f.rect('metal', 0, f.len, Y[1], Y[3], 0, L(rgb(148, 136, 118), 0, 1.33)); }
    lines(f, Y[2] + 1.33, Y[3], 1.33, L(rgb(124, 108, 92)));
    if (Math.abs(f.n[0]) < 0.9) lines(f, Y[1] + 1.33, Y[2], 1.33, L(rgb(136, 120, 102)));
    f.box('metal', 0, f.len, Y[1] - 0.05, Y[1] + 0.35, 0, 0.2, L(rgb(92, 72, 56)), true);
    f.box('metal', 0, f.len, Y[3] - 0.3, Y[3], 0, 0.2, L(rgb(120, 104, 88)), true);
  }
  k.cap('metal', south[1][0], Y[1], L(rgb(70, 58, 50), 1.5, 1.5), true);
  k.cap('metal', south[1][0], Y[3], DECK);
  for (const f of k.faces(south[2][0])) {
    storeys(f, 0, f.len, Y[3], 5, 4.2, 0.9, blue, L(rgb(88, 106, 124), 1.4, 0), { pane: 1.4, nv: 1 });
    f.glass(0, f.len, Y[3] + 21, Y[4] + 2.4, 0, { nu: Math.round(f.len / 1.4), nv: 1, col: rgb(104, 140, 172), line: 0.03, use: -1 });
  }
  k.cap('conc', south[2][0], Y[4], DECK);
  const w = new Face(k, [X0, Z1], [X0, Z0]), WL = w.len;
  roofPlant(k, w, WL - 40, WL - 5, -34, -5, Y[4], 17, 3.2);
  // ---- the north stack
  const N: [V2[], number, number][] = [[box(X0 - 0.4, X1 - 1, M1, Z1 + 0.2), Y[0] + 0.1, 74], [box(X0 + 1, X1, M1 - 1.4, Z1 + 1.6), 74, 105.5]];
  for (const f of k.faces(N[0][0])) {
    pierced(f, 0, f.len, N[0][1] + 0.9, N[0][2]);
    f.box('metal', 0, f.len, N[0][1], N[0][1] + 0.9, -0.2, 0.15, L(rgb(84, 62, 46)), true);
    f.box('metal', 0, f.len, N[0][2] - 0.3, N[0][2], -0.2, 0.15, L(gold), true);
  }
  k.cap('metal', N[0][0], N[0][1], L(rgb(84, 62, 46), 1.5, 1.5), true);
  k.cap('conc', N[0][0], 73.9, DECK);
  for (const f of k.faces(N[1][0])) storeys(f, 0, f.len, 74, 7, 4.5, 0.9, rgb(120, 146, 160), L(rgb(128, 144, 152), 1.4, 0), { pane: 1.4 });
  k.cap('conc', N[1][0], 105.5, DECK);
  roofPlant(k, w, 6, 42, -30, -6, 105.5, 18, 3);
  // ---- the foot: five storeys of clear glass in brown frames, along the whole block, terraces cut into its corners
  const foot = box(X0 + 0.7, X1 - 0.7, Z0 - 1.6, Z1 + 0.7), iron = L(rgb(92, 74, 60));
  for (const f of k.faces(foot)) {
    const W = f.len, a0 = 5.4;
    f.glass(0, W, a0, Y[0], 0, { nu: Math.round(W / 1.5), nv: 9, col: rgb(84, 98, 104), line: 0.04, use: 2 });
    for (let j = 0; j < 5; j++) f.box('metal', 0, W, a0 + j * 4.2, a0 + j * 4.2 + 0.24, 0, 0.16, iron, true);
    const m = Math.max(2, Math.round(W / 9.3));
    for (let i = 0; i <= m; i++) { const u = Math.min(Math.max((i * W) / m, 0.2), W - 0.2); f.box('metal', u - 0.2, u + 0.2, 0, Y[0], -0.2, 0.2, iron); }
    const shop = f.n[0] < -0.9 ? 46 : f.n[1] > 0.9 ? W - 0.4 : 0.4, a1 = f.n[0] < -0.9 ? W - shop : 0.4, b1 = f.n[0] < -0.9 ? W - 0.4 : shop;
    if (b1 > a1) fitOut(k, f, a1, b1, 0.12, 4.9, 0, ['cafe', 'bakery', 'lobby', 'cafe'], 17 + Math.round(W));
    f.glass(b1 > a1 && a1 < 1 ? b1 : 0.4, b1 > a1 && a1 > 1 ? a1 : W - 0.4, 0.12, 4.9, 0, { nu: Math.round(W / 3), nv: 2, col: rgb(84, 98, 104), line: 0.05, use: 2 });
    f.box('metal', 0, W, 4.9, a0, -0.1, 0.1, L(DARK), true);
    doors(k, f, W * 0.48, 3, 0.12, 0.03, rgb(92, 74, 60));
    k.detail(() => { for (let i = 0; i < m; i++) f.box('conc', (i * W) / m + 1, ((i + 1) * W) / m - 1, 3.5, 3.62, 0.1, 1.1, L([rgb(96, 60, 46), rgb(60, 72, 66), rgb(142, 132, 112)][i % 3]), true); });
  }
  k.cap('conc', foot, Y[0], DECK);
  const s = facing(k, foot, 0, 1);
  s.box('metal', s.len / 2 - 5, s.len / 2 + 5, 5.0, 5.3, 0, 1.4, iron, true);
  s.letters('tower', 3.4, 18.6, 2.4, { col: rgb(200, 196, 184), side: rgb(110, 96, 82), d: 0.18, t: 0.14, day: 0.03, night: 1.1 });
  k.cap('stone', box(X0, X1, Z0, Z1), 0.1, L(rgb(156, 154, 150), 0.9, 0.9));
}
