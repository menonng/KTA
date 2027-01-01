// Round 광화문 사거리, south of the square: the old newspaper hall and the tower and post office behind it, the duty-free
// house, the insurer's tower of staggered fins, the tiled corner block with the board on its roof, the hotel, the stacked
// tower at the head of 종로3길. Panoramas of 2023-12-01…03, phone pictures of 2023-12-02 (docs/districts/gwanghwamun.md).
import { Face, rgb, rng, shade, type Hole, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { back, BLACK, bed, DARK, DECK, doors, facing, fins, flat, L, roofPlant, STEEL, storeys } from './lib';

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
