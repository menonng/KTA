// 양화로 172: the concrete block of clinics next to the cinema, a letter in each of its windows.
import { Face, inset, rgb, shade, type Hole, type Kit, type V2, type V3 } from '../kit';
import type { NameId } from '../letters';
import { plant } from '../station';
import { fitOut } from '../trades';
import { aBoard, BLACK, cables, camera, doors, drain, G, gas, L, meters, put, roofUnit, sash, STEEL, tub } from './parts';

/**
 * After a street photograph of 2026 (seoulpi.io) that shows its whole front: eight bays on the map's 28.5 m, five floors of wide windows deep in
 * sand-coloured concrete over the shops, a frame with square openings along the roof, a glazed corner two floors high at its right
 * end. Heights were shared out over the map's 27 m by the rows in the picture.
 */
export function squareGrid(k: Kit) {
  const ring: V2[] = [[-97.0, 32.9], [-76.15, 13.45], [-65.4, 24.95], [-86.25, 44.35]];
  const H = 27, st = rgb(160, 153, 137), S = L(st, 1.75, 1.85), D = L(shade(st, 0.72)), base = 5.3, P = 3.72, IR = L(rgb(52, 54, 58)), glassC = rgb(78, 94, 100);
  const front = new Face(k, [-76.15, 13.45], [-97.0, 32.9]), N = 8, W = front.len;
  for (const f of k.faces(ring)) {
    const c = f.n[0] * front.n[0] + f.n[1] * front.n[1], isF = c > 0.99, street = isF || f.b[0] < -86 && f.a[0] < -90, n = isF ? N : Math.max(3, Math.round(f.len / 3.56)), q = f.len / n, holes: Hole[] = [], roof: Hole[] = [];
    const corner = isF ? n - 1.55 : 99;
    for (let i = 0; i < 5; i++) for (let j = 0; j < n; j++) if (!(i === 4 && j + 0.6 > corner)) holes.push({ u0: (j + 0.5) * q - 1.3, u1: (j + 0.5) * q + 1.3, y0: base + 0.75 + i * P, y1: base + 2.5 + i * P });
    for (let j = 0; j < n; j++) if (!(j + 0.6 > corner) && !(isF && j === 3)) roof.push({ u0: (j + 0.5) * q - 1.15, u1: (j + 0.5) * q + 1.15, y0: 24.9, y1: 26.3 });
    const big: Hole = { u0: f.len - 5.4, u1: f.len - 0.55, y0: base + 4 * P + 0.3, y1: 26.4 };
    f.wall('conc', 0, f.len, base, H, [...holes, ...roof, ...(isF ? [big, { u0: 3.15 * q, u1: 3.85 * q, y0: 24.3, y1: H }] : [])], S);
    holes.forEach((h, i) => {
      if (street) sash(f, h, { m: 'conc', wall: S, r: 0.42, nu: 3, w: 0.05, frame: rgb(70, 74, 78), col: glassC, use: 0, sill: L(shade(st, 0.82)), open: (i * 7) % 11 === 3 ? 2 : undefined });
      else f.reveal('conc', h, 0.3, D), f.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: 3, nv: 1, col: glassC, line: 0.03 });
    });
    // the roof's frame: its openings show the sky, its back a wall of the same thickness
    for (const h of roof) f.reveal('conc', h, 0.5, D);
    { const b = new Face(k, f.xz(f.len, -0.5), f.xz(0, -0.5)); b.wall('conc', 0, f.len, 24.2, H, roof.map((h) => ({ ...h, u0: f.len - h.u1, u1: f.len - h.u0 })), S), k.quad('conc', f.at(0, H, 0), f.at(f.len, H, 0), f.at(f.len, H, -0.5), f.at(0, H, -0.5), S); }
    if (!street) {
      // towards the neighbours and behind: plain to the ground, doors, pipes, outdoor units
      f.rect('conc', 0, f.len, -0.5, base, 0, S), drain(f, 0.5, 0, H - 1, 0, rgb(120, 116, 106)), drain(f, f.len - 0.5, 0, H - 1, 0, rgb(120, 116, 106)), meters(f, f.len * 0.45, 1.2, 6), gas(f, f.len * 0.7, 1, 3.8), cables(f, 1, f.len - 1, 4.2, 0, 4, 5), camera(f, 3, 3.3);
      k.detail(() => { for (let i = 0; i < 5; i++) roofUnit(f, 1.6 + i * 1.25, 0, 0.1); f.box('metal', f.len * 0.82, f.len * 0.82 + 1.1, 0, 2.15, 0, 0.05, L(rgb(92, 96, 100))), f.box('metal', f.len * 0.82 + 0.92, f.len * 0.82 + 0.97, 0.95, 1.15, 0.05, 0.12, L(STEEL)); });
      continue;
    }
    if (!isF) {
      // round the corner: the spectacle shop's glass, then a door to the stairs, slats over both
      fitOut(k, f, 0.5, 9, 0.12, 4.2, -0.4, ['shoes'], 5), f.rect('conc', 9, f.len, -0.5, base, 0, S), f.box('conc', 0, 9, -0.5, 0.12, -0.45, 0, D), f.box('metal', 0, 9, 4.2, base, -0.4, 0.14, L(rgb(176, 174, 168), 2.2, 0), true);
      k.detail(() => { for (let u = 0.5; u <= 9.01; u += 2.125) f.box('metal', u - 0.04, u + 0.04, 0.12, 4.2, -0.42, -0.28, IR); for (const y of [0.16, 2.9, 4.16]) f.box('metal', 0.5, 9, y - 0.035, y + 0.035, -0.42, -0.3, IR); });
      f.rect('metal', 10.2, 12, 0, 2.5, 0.02, IR), doors(f, 10.3, 11.9, 0, 2.3, 0.03), k.detail(() => f.box('metal', 9.9, 12.3, 2.6, 2.72, 0, 0.9, L(STEEL), true)), camera(f, 9.5, 3.4), f.wash(10, 12.2, 2.6, 0.4, 0.02, rgb(60, 52, 38));
      for (let i = 0; i < 2; i++) { const p = f.xz(2.4 + i * 4.4, 0.55); tub(k, p[0], 0, p[1], 0.3, 210 + i, rgb(128, 124, 116), 0.5); }
      continue;
    }
    // ---- the front
    f.reveal('conc', big, 0.35, D), f.glass(big.u0, big.u1, big.y0, big.y1, -0.35, { nu: 5, nv: 3, col: rgb(58, 70, 78), line: 0.03 }), f.rect('conc', 3.15 * q, 3.85 * q, 24.3, H, -0.5, L(shade(st, 0.6)));
    k.detail(() => f.letters('goun', (big.u0 + big.u1) / 2, 23.0, 1.15, { col: rgb(196, 200, 196), d: -0.3, t: 0.03, day: 0.1, night: 1, fit: 4.3 }));
    // one letter to a window, pale on the glass; small bills in the others
    const TXT = ['도수치료', '임플란트'];
    k.detail(() => {
      TXT.forEach((t, r) => [...t].forEach((ch, j) => { const u = (j + (r ? 1.5 : 2.5)) * q; f.letters({ t: ch, f: 'extra' }, u, base + 0.98 + (3 - r) * P, 1.25, { col: rgb(206, 208, 204), d: -0.33, t: 0.02, day: 0.1, night: 1 }); }));
      for (const [j, i, id] of [[4, 2, 'ad_face2'], [5, 2, 'ad_face3'], [6, 1, 'ad_face1'], [1, 0, 'film1'], [5, 0, 'film2']] as const) f.pic(id, (j + 0.5) * q - 1.15, (j + 0.5) * q - 0.35, base + 0.82 + i * P, base + 2.42 + i * P, -0.36, 0.2, 0, 'sign');
      // boxes of letters on rails over the second and third floors
      for (const [id, u, y, fit, col] of [['skin', 3.6, base + P + 0.12, 4.8, rgb(206, 150, 160)], ['eye', 20, base + P + 0.12, 5.2, rgb(206, 190, 150)], ['dental', 22.5, base + 0.1, 5.6, rgb(206, 158, 74)], ['oriental', 9.6, base + 0.1, 4.6, rgb(188, 200, 184)], ['pilates', 14, base + P + 0.12, 4, rgb(206, 206, 200)]] as [NameId, number, number, number, ReturnType<typeof rgb>][]) {
        f.box('metal', u - fit / 2 - 0.4, u + fit / 2 + 0.4, y - 0.1, y - 0.03, 0.18, 0.26, L(BLACK)), f.letters(id, u, y, 0.48, { col, side: rgb(40, 40, 42), d: 0.18, t: 0.12, day: 0.12, night: 1.2, fit });
        for (const s of [-1, 1]) f.box('metal', u + s * fit * 0.4 - 0.03, u + s * fit * 0.4 + 0.03, y - 0.09, y - 0.04, 0, 0.18, L(BLACK));
      }
      // a clock of red lights in one window
      for (const [a, b, c2, d] of [[0, 0.06, 0, 0.7], [0.3, 0.36, 0, 0.7], [0, 0.36, 0.64, 0.7], [0, 0.36, 0.3, 0.36], [0.5, 0.56, 0, 0.7], [0.86, 0.92, 0, 0.7], [0.5, 0.92, 0, 0.06], [0.5, 0.92, 0.64, 0.7]]) f.box('face', 7.5 * q - 0.5 + a, 7.5 * q - 0.5 + b, base + 1.2 + c2, base + 1.2 + d, -0.36, -0.34, G(rgb(206, 74, 54), 0.25, 1.5));
    });
    // the shops: two under a brow of pale slats, a great poster, the spectacle maker's white corner
    const g0 = 17.2, g1 = 21.4;
    fitOut(k, f, 0.5, g0 - 0.4, 0.12, 3.55, -0.5, ['market', 'office', 'cafe'], 4), fitOut(k, f, g1 + 0.3, W - 0.5, 0.12, 4.2, -0.5, ['shoes'], 9);
    f.box('conc', 0, W, -0.5, 0.12, -0.55, 0, D);
    for (const u of [0, 8.4, g0 - 0.4, g1 - 0.1, W - 0.5]) f.box('conc', u, u + 0.5, 0, base, -0.6, 0.04, S);
    f.box('metal', 0, g0, 3.55, base, -0.5, 0.1, L(rgb(96, 88, 76)), true);
    k.detail(() => { for (let y = 3.62; y < base - 0.05; y += 0.2) f.box('metal', 0, g0, y, y + 0.12, 0.1, 0.2, L(rgb(150, 138, 116))); });
    k.detail(() => f.letters('hongdae', 4, 4.1, 0.5, { col: rgb(206, 204, 196), d: 0.22, t: 0.1, day: 0.12, night: 1.1 })), k.detail(() => f.letters('black', 12.6, 4.1, 0.5, { col: rgb(206, 204, 196), d: 0.22, t: 0.1, day: 0.12, night: 1.1 }));
    f.box('metal', g0, g1, 0.5, base - 0.05, -0.4, 0.12, L(rgb(186, 184, 178)), true), f.pic('film_wall', g0 + 0.1, g1 - 0.1, 0.6, base - 0.15, 0.13, 0.35, 0, 'sign');
    f.box('metal', g1, W, 4.2, base, -0.5, 0.14, L(rgb(178, 176, 170), 2.2, 0), true), f.letters('hippo', (g1 + W) / 2, 4.42, 0.6, { col: rgb(206, 206, 200), side: rgb(90, 90, 92), d: 0.16, t: 0.14, day: 0.2, night: 1.3, fit: 5.8 });
    k.detail(() => {
      for (const [a, b, y] of [[0.5, g0 - 0.4, 3.55], [g1 + 0.3, W - 0.5, 4.2]]) { const m = Math.round((b - a) / 2); for (let i = 0; i <= m; i++) f.box('metal', a + ((b - a) * i) / m - 0.04, a + ((b - a) * i) / m + 0.04, 0.12, y, -0.52, -0.38, IR); for (const h of [0.16, 2.7, y - 0.04]) f.box('metal', a, b, h - 0.035, h + 0.035, -0.52, -0.4, IR); }
      const r = put(k, f, 0.12, -0.5); for (const [u, v, t] of [[2.4, 1.2, 2.9], [15, 1, 0.3], [25.2, 1.1, 3.3]] as V3[]) r.who(u, v, t, false, 0, u);
      for (let i = 0; i < 10; i++) f.box('lamp', 1.4 + i * 1.6, 1.55 + i * 1.6, 3.53, 3.55, -0.2, -0.05, L(rgb(255, 236, 206)));
    });
    doors(f, 4.45, 6.35, 0.12, 2.5, -0.48), doors(f, 12.2, 14.1, 0.12, 2.5, -0.48), doors(f, 23.6, 25.5, 0.12, 2.5, -0.48);
    f.wash(0.6, g0 - 0.6, base + 0.05, base + 1.6, 0.02, rgb(48, 40, 30)), f.wash(g0, g1, base, 1, 0.14, rgb(60, 52, 44)), f.wash(1, W - 1, 24.2, 26.9, 0.02, rgb(26, 24, 20));
    camera(f, 8.65, 3.2, 0.05), aBoard(f, 10.6, 0.7, 0, 'menu');
    for (const u of [1.2, 16, 20, 27.4]) { const p = f.xz(u, 0.55); tub(k, p[0], 0, p[1], 0.3, 200 + Math.round(u), rgb(128, 124, 116), 0.5); }
  }
  k.cap('conc', inset(ring, 0.45), 24.25, L(rgb(108, 108, 102), 0.9, 0.9));
  plant(k, inset(ring, 5), 24.25, 170);
  for (let i = 0; i < 6; i++) roofUnit(front, 5 + i * 1.5, 24.25, -5);
}
