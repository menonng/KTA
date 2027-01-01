// By 청계광장: the newspaper's tower. Panoramas of 2023-12-01 (docs/districts/gwanghwamun.md).
import { rgb, type Kit, type V2 } from '../../kit';
import { rail } from '../itaewon/parts';
import { bankHall, camera } from '../ydp/fittings';
import { bollards, DARK, DECK, facing, front, L, parlour, roofPlant, soffit, STEEL, stoneFloor } from './lib';

/**
 * The newspaper's tower (청계천로 1): a slab of glass with a rounded west end, a ledge at every storey (balconies with rails round
 * the end), twenty storeys of 4.05 m over a stone foot 16.6 m tall, a wide cut near the top of the south wall, a round lid that
 * reaches out over the end. 101 m. The great curved screen that hangs on it from 13 to 61 m is placescreen.ts's: behind it the wall
 * is kept flat.
 */
export function media(k: Kit) {
  const arc: V2[] = [[4613.8, -1349.05], [4612.7, -1348.75], [4611.25, -1348.65], [4610.3, -1348.65], [4609.0, -1348.75], [4607.7, -1349.35], [4606.3, -1350.15], [4605.0, -1351.05], [4603.9, -1352.55], [4603.3, -1354.25], [4603.15, -1356.3], [4603.2, -1357.8], [4603.65, -1359.2], [4604.4, -1360.8], [4605.55, -1362.3], [4607.0, -1363.2], [4608.6, -1364.05], [4610.6, -1364.4]];
  const ring: V2[] = [[4658.2, -1344.6], ...arc, [4648.4, -1364.4], [4655.25, -1362.45], [4659.35, -1355.6]];
  const T = 98.4, y0 = 16.6, fh = 4.05, n = 20, glass = rgb(70, 88, 97), pale = L(rgb(186, 190, 190)), SC = 62;
  const slot = { u0: 19.5, u1: 33.5, j: 16 };
  for (const f of k.faces(ring)) {
    const south = f.len > 40 && f.n[1] > 0.9, end = f.len < 3.4, ln = south || (end && f.n[0] < 0.2) ? 0.03 : 0.011;
    for (let j = 0; j < n; j++) {
      const y = y0 + j * fh, S: [number, number][] = south && (j === slot.j || j === slot.j + 1) ? [[0, slot.u0], [slot.u1, f.len]] : [[0, f.len]];
      for (const [a, b] of S) {
        const c = Math.max(1, Math.round((b - a) / 1.5));
        // (what the great screen hides has its bars painted only)
        const hid = y < SC - 3 && (south ? 31 : end ? b : 0), P: [number, number, number][] = hid && hid < b ? [[a, hid, 0.011], [hid, b, ln]] : [[a, b, hid ? 0.011 : ln]];
        for (const [p, q, l] of P) { const m = Math.max(1, Math.round(((q - p) / (b - a)) * c)); f.glass(p, q, y, y + 1.25, 0, { nu: m, nv: 1, col: rgb(104, 122, 124), line: 0.011, dark: false, use: 4 }), f.glass(p, q, y + 1.25, y + fh, 0, { nu: m, nv: 1, col: glass, line: l, use: 0 }); }
      }
      if (south) {
        // (the ledge stops where the screen hangs)
        f.box('metal', y < SC ? 31 : 0, f.len, y - 0.2, y + 0.02, 0, 0.8, pale, true);
        // (a walk of open grating on brackets, two rails)
        k.detail(() => { const u0 = y < SC ? 31 : 0; for (const h of [0.55, 1.05]) f.wire('metal', [[u0, y + h, 0.77], [f.len, y + h, 0.77]], 0.04, L(STEEL)); for (let u = u0 + 0.2; u < f.len; u += 1.55) f.wire('metal', [[u, y - 0.75, 0.02], [u, y - 0.18, 0.78], [u, y + 1.05, 0.77]], 0.045, L(rgb(160, 166, 166))); });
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
    const g = L(rgb(146, 148, 146), 1.35, 1.1), milk = rgb(120, 138, 134);
    if (south) {
      const W = f.len, D = -3.2, F = 0.15, c1 = 5.6, i = f.part(0, W, D), rooms: [number, number, string][] = [[0.3, 8.4, 'cakes'], [8.8, 19, 'lobby'], [19.4, 31, 'bank'], [31.4, 38, 'desk'], [38.4, W - 0.3, 'soap']];
      f.glass(0, W, 7.6, y0, 0, { nu: 30, nv: 3, col: rgb(56, 72, 78), line: 0.04, use: 0 });
      // (the milky band over the columns, lit from behind; soffit lamps)
      f.box('stone', 0, W, 6.3, 6.5, D, 0.1, g, true), f.glass(0, W, 6.5, 7.6, 0.06, { nu: 22, nv: 1, col: milk, line: 0.03, dark: false, use: 3 }), f.box('metal', 0, W, 7.55, 7.7, 0, 0.16, pale, true), soffit(f, 1, W - 1, 6.3, -1.9, 14, { wall: D + 0.05, fall: 4 });
      for (const [a, b, kind] of rooms) {
        if (kind === 'bank') bankHall(k, i, a, b, F, c1, 0, { deep: 7.5, col: rgb(150, 116, 62), atm: 3, seed: 1, name: 'bank' });
        else parlour(k, i, [a, b, F, c1], 0, 6.5, kind as Parameters<typeof parlour>[5], 450 + Math.round(a));
        i.pane(a, b, F, c1, 0, 0.12, 1.15), front(i, a, b, F, c1, 0, { doors: kind === 'lobby' ? [10.9, 12.9, 14.9] : [(a + b) / 2 - 0.95], transom: 2.7, step: 1.6, col: rgb(74, 78, 80) });
      }
      for (const u of [0.15, 8.6, 19.2, 31.2, 38.2, W - 0.15]) i.box('stone', u - 0.2, u + 0.2, 0, c1, -0.3, 0.2, g, true);
      i.box('metal', 0, W, c1, 6.3, -0.1, 0.1, L(DARK, 1.6, 0)), i.box('metal', 10.4, 17.4, 3.5, 3.7, 0, 1.9, L(rgb(150, 154, 154), 1.2, 0), true);
      i.letters('bank', 25.2, 5.72, 0.46, { col: rgb(210, 208, 200), d: 0.12, t: 0.06, day: 0.02, night: 1 }), i.letters('daily', 13.9, 5.72, 0.42, { col: rgb(200, 204, 204), d: 0.12, t: 0.06, day: 0.02, night: 1 });
      for (let u = 2.5; u < W; u += 6.6) { const p = f.xz(u, -0.75); k.tube('stone', p[0], p[1], 0.55, 0, 6.3, L(rgb(158, 158, 152), 0, 1.6), 18), k.tube('stone', p[0], p[1], 0.64, 0, 0.25, L(rgb(110, 110, 106)), 18); f.wash(u - 0.6, u + 0.6, 0.3, 5, -0.18, rgb(48, 46, 40)); }
      // the long cloth over the colonnade with two programmes on it, tenants' names at its right end, the paper's name on a frame above
      f.box('metal', 1.6, 42.4, 7.85, 12.75, 0.3, 0.5, L(rgb(120, 124, 124)), true), f.pic('gb_news', 1.7, 42.3, 7.92, 12.68, 0.51, 0, 0, 'sign');
      k.detail(() => {
        for (let u = 2; u < 43; u += 3.4) f.box('metal', u, u + 0.08, 7.8, 13.6, 0.1, 0.3, L(STEEL)), f.wire('metal', [[u, 12.7, 0.5], [u, 13.05, 1.1]], 0.04, L(STEEL)), f.box('metal', u - 0.14, u + 0.14, 12.98, 13.1, 1.02, 1.24, L(DARK), true), f.wash(u - 1.3, u + 1.3, 12.7, 8.2, 0.53, rgb(60, 56, 48));
        for (const [n, c] of [[0, rgb(92, 84, 60)], [1, rgb(52, 70, 92)], [2, rgb(70, 62, 60)]] as const) f.box('metal', 34.6 + n * 2.8, 37.2 + n * 2.8, 6.6, 7.4, 0.1, 0.2, L(rgb(44, 48, 52)), true), f.rect('face', 34.7 + n * 2.8, 35.3 + n * 2.8, 6.72, 7.28, 0.21, { col: c, aux: [0.1, 0.9, 0] }), Array.from({ length: 4 }, (_, t) => f.rect('face', 35.5 + n * 2.8 + t * 0.38, 35.8 + n * 2.8 + t * 0.38, 6.86, 7.14, 0.21, { col: rgb(190, 192, 188), aux: [0.05, 0.9, 0] }));
        for (const u of [13.1, 27]) f.box('conc', u - 0.4, u + 0.4, 2.2, 4.4, -0.3, -0.27, L(rgb(96, 84, 112)), true), f.wire('metal', [[u - 0.5, 4.45, -0.28], [u + 0.5, 4.45, -0.28]], 0.04, L(STEEL));
      });
      f.letters('daily', 37.4, 13.2, 1.5, { col: rgb(196, 200, 200), side: rgb(110, 114, 116), d: 0.7, t: 0.2, day: 0.05, night: 1.1 });
      // a terrace before it: a low wall with a rail, ramps down both ways from the doors, tubs
      f.box('stone', 4, 9.8, 0, 0.7, 3.2, 3.45, g, true), f.box('stone', 17, 36, 0, 0.7, 3.2, 3.45, g, true);
      rail(k, f, [[4, 0.7, 3.32], [9.8, 0.7, 3.32]], 0.55, L(rgb(168, 172, 172)), 2, 1.4), rail(k, f, [[17, 0.7, 3.32], [36, 0.7, 3.32]], 0.55, L(rgb(168, 172, 172)), 2, 1.4);
      for (let t = 0; t < 7; t++) { const u = [5, 7.6, 18.4, 22, 26, 30, 34][t], p = f.xz(u, 2.5); k.detail(() => { k.tube('conc', p[0], p[1], 0.42, 0, 0.55, L(rgb(140, 138, 130)), 14), k.shrub(p[0], 0.48, p[1], 0.55, 455 + t); }); }
      bollards(f, [10.6, 12.2, 13.8, 15.4], 3.4), camera(f, 0.8, 5.6, -0.1), camera(f, W - 1, 5.6, -0.1);
    } else {
      f.glass(0, f.len, 5.4, y0, 0, { nu: Math.max(1, Math.round(f.len / 1.4)), nv: 4, col: end ? milk : rgb(50, 64, 70), line: end ? 0.03 : 0.011, dark: !end, use: end ? 4 : 0 });
      if (end) f.rect('stone', 0, f.len, 0, 5.4, 0, g), k.detail(() => f.box('stone', -0.02, f.len + 0.02, 0, 0.5, -0.05, 0.1, L(rgb(104, 104, 100)))), f.box('metal', -0.02, f.len + 0.02, 5.3, 5.5, 0, 0.14, pale, true);
      else stoneFloor(f, 0, f.len, 5.4, g, { step: 4.8, w: 3, sill: 1, head: 4.3, not: (i) => i % 4 === 2 }), camera(f, f.len / 2, 4.9, 0);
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
