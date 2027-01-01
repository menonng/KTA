// Between the station and 숭례문: the insurer's gold and blue tower, the twin offices on 후암로, the dark frame tower behind
// 서울로, then the chamber of commerce, the bank's head office, the white-piered tower, a white bowed block, the market's corner.
import { Face, inset, outward, rgb, type Hole, type Kit, type RGB, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { bankHall } from '../ydp/fittings';
import { ashtray, bench, bollard, camera, door, mast, notice, racks, sconce } from './bits';
import { backs, DARK, DECK, L, STEEL, every, fins, front, kerb, rail, roofPlant, roofTop, rounded, storeys } from './parts';

/** 세종대로 14: blue glass beside a slab of gold stone, a flared deck over the lifts. */
export function gold(k: Kit) {
  const A: V2 = [4197.8, -137.25], B: V2 = [4220.4, -121.3], C: V2 = [4244.55, -154.45], D: V2 = [4222.4, -170.4];
  const ring: V2[] = outward([A, B, C, D]), sand = L(rgb(170, 160, 130), 1.35, 0.9), blue = rgb(84, 96, 102), rim = L(rgb(112, 126, 136)), FH = 3.72, base = 5.4, N = 19, top = base + N * FH;
  const f = new Face(k, A, B), e = new Face(k, B, C), w = new Face(k, D, A), n = new Face(k, C, D);
  // the gold slab: the left third of the front and all the west side, with its stepped edge
  f.rect('stone', 0, 8.4, 0, 79.4, 0.3, sand);
  w.rect('stone', 0, w.len, 0, 79.4, 0, sand);
  f.box('stone', 7.3, 8.4, 0, 81, -4, 0.75, sand);
  k.quad('stone', f.at(0, 0, 0), f.at(0, 0, 0.3), f.at(0, 79.4, 0.3), f.at(0, 79.4, 0), sand);
  for (let i = 0; i < 19; i++) for (const u of [9, 19, 29]) w.glass(u, u + 1.6, base + i * FH + 1, base + i * FH + 2.7, 0.03, { nu: 1, nv: 1, col: blue, line: 0.05 });
  f.rect('metal', 2, 7.2, 72.6, 76.2, 0.32, L(rgb(70, 68, 60), 0, 0.3));
  for (const [g, a] of [[f, 8.4], [e, 0], [n, 0]] as const) {
    storeys(g, a, g.len, base, N, FH, { band: 0.34, out: 0.16, l: rim, col: blue, pane: 1.35, nv: 2, line: 0.03 });
    fins('metal', g, every(a, g.len, Math.round((g.len - a) / 2.7)), 0.14, base, top, 0, 0.22, rim);
    g.box('metal', a, g.len, top, top + 1.4, -0.2, 0.1, L(blue));
    g.box('metal', a - 0.2, g.len + 0.5, top + 2.6, top + 3.2, -1.4, 0.6, L(rgb(150, 150, 138)));
    for (const u of every(a + 0.5, g.len - 0.5, Math.round((g.len - a) / 3))) g.box('metal', u - 0.08, u + 0.08, top + 1.4, top + 2.6, -0.3, -0.1, L(DARK), true);
    if (g === n) backs(g, a, g.len, 0, 4.7, 5, 0.8, sand);
    else front(k, g, a, g.len, 0, 4.7, Math.round((g.len - a) / 5), 0.8, sand, ['lobby', 'bank', 'cafe'], 1, { d: -0.7, door: [1] });
    g.box('stone', a, g.len, 4.7, base, -0.8, 0.2, sand);
  }
  // the setback corner at the far end of the long side
  e.box('metal', e.len - 9, e.len + 0.3, base, top - 5, 0, 0.9, L(rgb(64, 82, 104), 1.35, FH / 2));
  k.cap('conc', ring, top + 0.4, L(DECK));
  // the lifts' house and its deck, flaring out
  const c: V2 = [4217, -147], core = ([[-7, -6], [7, -6], [7, 6], [-7, 6]] as V2[]).map(([u, v]) => [c[0] + f.t[0] * u + f.n[0] * v, c[1] + f.t[1] * u + f.n[1] * v] as V2);
  k.block('stone', core, top, 83.4, sand);
  k.block('metal', inset(core, -0.1), 80.4, 82, L(rgb(66, 64, 58), 0.8, 0));
  const lo = inset(core, 1), hi = inset(core, -4.4);
  k.faces(lo).forEach((g, i) => {
    const h = k.faces(hi)[i];
    k.quad('stone', [g.a[0], 82.6, g.a[1]], [g.b[0], 82.6, g.b[1]], [h.b[0], 87, h.b[1]], [h.a[0], 87, h.a[1]], sand);
    h.box('stone', 0, h.len, 87, 88, -0.3, 0, sand);
    rail(h, 0, h.len, 88, -0.2, 1, L(rgb(206, 206, 196)));
  });
  k.cap('conc', hi, 87.9, L(DECK));
  f.letters('seoulstn_gold', 20, top - 2.4, 2.3, { col: rgb(214, 216, 216), side: rgb(120, 126, 132), d: 0.3, t: 0.25, night: 1.1 });
  e.letters('seoulstn_gold', 9.5, top - 2.4, 2.3, { col: rgb(214, 216, 216), side: rgb(120, 126, 132), d: 0.3, t: 0.25, night: 1.1 });
}

/** 세종대로9길 20: the bank's head office, travertine and glass in level bands, every edge rounded. */
export function headOffice(k: Kit) {
  const ring = rounded([[4297.2, -418.3], [4308.2, -449.6], [4369, -428.2], [4358, -396.9]], 3.2, 5), stone = L(rgb(200, 194, 182), 1.5, 0.95), glass = rgb(84, 100, 110), FH = 3.86, y0 = 13.2, N = 17, end = y0 + N * FH, top = 87.2;
  for (const f of k.faces(ring)) {
    const flat = f.len > 5;
    for (let i = 0; i < N; i++) {
      // the bands of windows step up a hand's breadth where they turn the corner
      const y = y0 + i * FH, up = flat ? 0 : 0.42, u = flat ? 1.7 : 0;
      if (flat)
        for (const [a, b] of [[0, u], [f.len - u, f.len]]) {
          f.rect('stone', a, b, y, y + 2.45, 0.3, stone);
          f.glass(a, b, y + 2.45, y + FH, 0, { nu: 1, nv: 1, col: glass, line: 0.03, use: 0 });
          f.rect('stone', a, b, y + 2.05, y + 2.45, 0.32, stone);
        }
      f.rect('stone', u, f.len - u, y, y + 2.02 + up, 0.3, stone);
      k.quad('stone', f.at(u, y + 2.02 + up, 0.3), f.at(f.len - u, y + 2.02 + up, 0.3), f.at(f.len - u, y + 2.02 + up, 0), f.at(u, y + 2.02 + up, 0), stone);
      f.glass(u, f.len - u, y + 2.02 + up, y + FH, 0, { nu: Math.max(1, Math.round((f.len - 2 * u) / 1.45)), nv: 1, col: glass, line: i < 7 ? 0.028 : 0.0118, use: 0 });
      k.quad('stone', f.at(0, y, 0), f.at(f.len, y, 0), f.at(f.len, y, 0.3), f.at(0, y, 0.3), stone);
    }
    // the plain head with one long slot
    if (flat && f.len > 20) {
      const h: Hole = { u0: f.len * 0.24, u1: f.len * 0.74, y0: 79.6, y1: 81.5 };
      f.wall('stone', 0, f.len, end, top, [h], stone, 0.3);
      f.reveal('stone', h, 0.8, stone, 0.3);
      f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.5, L(rgb(44, 48, 52)));
      k.detail(() => fins('metal', f, every(h.u0, h.u1, 18).slice(1, -1), 0.14, h.y0, h.y1, -0.5, 0.1, L(rgb(150, 146, 138))));
    } else f.rect('stone', 0, f.len, end, top, 0.3, stone);
    f.rect('stone', 0, f.len, 9.4, y0, 0.3, stone);
  }
  const out = inset(ring, -0.29);
  k.roof('stone', out, top, 2, 0.5, stone, L(DECK));
  k.cap('stone', out, 9.4, stone, true);
  roofPlant(k, 4333, -423, top - 2, 26, 12, 3.4, 0.34, 13);
  // the hall under it: square posts, tall glass set back between bronze bars, a soffit in panels with lamps
  const hall = inset(ring, 3.4), bronze = rgb(92, 84, 74), stoneD = L(rgb(150, 145, 136), 1.2, 0.8);
  const s = new Face(k, [4297.2, -418.3], [4358, -396.9]);
  for (const f of k.faces(hall)) {
    const back = f.n[0] < 0.5 && f.len < 62 && f.n[1] < 0.5 || f.n[1] < -0.5;
    f.glass(0, f.len, 5.4, 9.4, 0, { nu: Math.max(1, Math.round(f.len / 1.8)), nv: 2, col: rgb(66, 80, 84), line: 0.04, use: 2 }), f.box('metal', 0, f.len, 4.95, 5.45, -0.3, 0.12, L(bronze, 2, 0));
    if (f.len > 5 && back) backs(f, 0, f.len, 0, 5, Math.round(f.len / 6), 0.5, stone);
    else if (f.len > 40) {
      // the long front: the bank's own hall in its left half, the lobby in the middle, a cafe at the far end
      const m = f.len * 0.24, bars = (a: number, b: number) => k.detail(() => f.frame({ u0: a, u1: b, y0: 0.12, y1: 4.98 }, 0, 0.07, 0.1, L(bronze), { u: every(a, b, Math.round((b - a) / 1.9)).slice(1, -1), y: [2.8] }));
      bankHall(k, f, 0.4, m, 0.12, 4.98, -0.02, { deep: 8, col: rgb(62, 88, 138), name: 'seoulstn_bank', atm: 4, seed: 3 }), f.pane(0.4, m, 0.12, 4.98, 0, 0.1, 1.2), bars(0.4, m);
      fitOut(k, f, m + 0.5, f.len - 0.4, 0.12, 4.98, 0, ['lobby', 'lobby', 'lobby', 'lobby', 'cafe'], 2), bars(m + 0.5, f.len - 0.4);
      for (const u of [0, m, f.len - 0.4]) f.box('stone', u, u + (u === m ? 0.5 : 0.4), 0, 5, -0.4, 0.15, stone);
      for (const u of [m * 0.6, m + 9.5, m + 13.5]) door(k, f, u, u + 1.9, 0.12, 2.75, 0.02, { leaves: 2, col: bronze }), notice(k, f, u + 2.1, 1.3, 0.24, 0.34, 0.02);
      for (const [u, id] of [[m * 0.5, 'seoulstn_bank'], [m + 12.5, 'seoulstn_bank'], [f.len - 5, 'seoulstn_bank_cafe']] as const) f.letters(id as any, u, 5.02, 0.4, { col: rgb(206, 206, 198), d: 0.13, t: 0.07, day: 0.08, night: 1.1 });
    } else if (f.len > 5) front(k, f, 0, f.len, 0, 5, Math.round(f.len / 6), 0.5, stone, ['lobby', 'office', 'lobby'], 1, { d: -0.3, door: [1], frame: bronze });
    else f.rect('stone', 0, f.len, 0, 5, 0, stone);
  }
  for (const f of k.faces([[4297.2, -418.3], [4308.2, -449.6], [4369, -428.2], [4358, -396.9]])) {
    const us = every(3.4, f.len - 3.4, Math.round(f.len / 7.6));
    for (const u of us) f.box('stone', u - 0.6, u + 0.6, 0, 9.4, -1.6, -0.4, L(stone.col, 0, 0.95), true), sconce(k, f, u, 3.2, { d: -0.4, w: 0.08, up: true });
    k.detail(() => { for (const u of every(2.4, f.len - 2.4, Math.round(f.len / 3.8))) f.box('lamp', u - 0.12, u + 0.12, 9.34, 9.38, -2.6, -2.36, { col: rgb(255, 232, 198) }, true); for (const u of us) f.box('stone', u - 0.68, u + 0.68, 0, 0.35, -1.68, -0.32, stoneD); });
  }
  k.cap('stone', inset(outward([[4297.2, -418.3], [4308.2, -449.6], [4369, -428.2], [4358, -396.9]]), 0.3), 0.1, L(rgb(140, 137, 130), 0.9, 0.9));
  for (const f of k.faces(inset(outward([[4297.2, -418.3], [4308.2, -449.6], [4369, -428.2], [4358, -396.9]]), 0.3))) f.rect('stone', 0, f.len, 0, 0.1, 0, stoneD);
  // the forecourt: a planted terrace wall with its hedge, steps through it, banners on posts, low spreading pines, seats
  for (const [a, b] of [[1, 23], [30.5, 62]] as const) kerb(k, s, a, b, 60 + a, { beds: every(a, b, Math.round((b - a) / 7.4)).slice(0, -1).map((u) => [u, u + (b - a) / Math.round((b - a) / 7.4) - 0.3] as [number, number]), d: 2.2, l: stoneD });
  k.detail(() => { for (const [u, h, q] of [[4, 6, 1], [18.5, 5.8, 7], [34, 6.4, 10], [42, 6.8, 13], [58, 6.5, 19]]) { const p = s.xz(u, 2.5); k.pine(p[0], 0.3, p[1], h, q + 70); }
    for (const [u, c] of [[24, rgb(172, 74, 98)], [29.6, rgb(74, 98, 148)]] as const) { const p = s.xz(u, 2.6); k.tube('metal', p[0], p[1], 0.04, 0, 3.4, L(STEEL), 8), s.box('metal', u + 0.06, u + 0.86, 1, 3.3, 2.58, 2.61, L(c), true), s.box('metal', u + 0.16, u + 0.76, 2.1, 2.7, 2.575, 2.615, L(rgb(200, 200, 196)), true); } });
  for (const u of [24.8, 27.4]) bench(k, s, u, u + 1.9, 2.4); ashtray(k, ...s.at(27, 0, 1)), racks(k, s, 12.5, 1.1, 4), camera(k, s, 3.4, 5.6, -0.4), camera(k, s, 57.4, 5.6, -0.4, -0.6);
  for (let u = 24; u < 30.5; u += 1.6) { const p = s.xz(u, 4); bollard(k, p[0], 0, p[1]); }
  roofTop(k, out, top + 0.01, top - 2, 21, { gear: 7, rail: true, out: 0.05, col: rgb(150, 146, 136) }), mast(k, [4330, -426], top + 1.4, 6, true), mast(k, [4338, -420], top + 1.4, 5);
  const e = new Face(k, [4358, -396.9], [4369, -428.2]), ink = { col: rgb(58, 82, 128), side: rgb(40, 54, 84), d: 0.32, t: 0.3, night: 1.2, day: 0.05 };
  s.letters('seoulstn_bank', 31.5, 82.6, 2.7, ink);
  e.letters('seoulstn_bank', e.len / 2, 82.6, 2.7, ink);
  s.plate('metal', Array.from({ length: 20 }, (_, i) => [21.5 + Math.cos(i * 0.31416) * 1.75, 84 + Math.sin(i * 0.31416) * 1.75] as V2), 0.3, 0.6, L(rgb(62, 88, 140)));
  s.plate('metal', [[21, 82.9], [21.9, 83.3], [22.3, 84], [21.6, 84.3], [21, 84.7], [21.6, 85.2], [22.3, 85.1], [21.4, 85.5], [20.6, 85], [20.6, 84.3], [21.5, 83.8], [20.9, 83.4]], 0.6, 0.63, L(rgb(206, 210, 214)));
}

/** 소월로 3: white aluminium piers from the pavement to a plain head, a dark strip between each two. */
export function piers(k: Kit) {
  const ring: V2[] = [[4463.1, -200.8], [4465.1, -259.7], [4490.4, -259], [4488.5, -200.4]], white = L(rgb(202, 204, 202), 0, 3.3), pan = L(rgb(150, 154, 154), 0, 0), FH = 3.16, base = 5.2, N = 20, top = base + N * FH, H = 73.2;
  for (const f of k.faces(ring)) {
    const n = Math.round(f.len / 2.42), us = every(0, f.len, n), s = f.len / n;
    f.glass(0, f.len, base, top, 0, { nu: n * 2, nv: N, col: rgb(38, 42, 48), line: 0.03, use: 0 });
    for (let i = 0; i < N; i++) f.rect('metal', 0, f.len, base + i * FH, base + i * FH + 1.0, 0.03, L(rgb(84, 86, 88)));
    fins('metal', f, us.slice(1, -1), 0.98, 0, top, 0, 0.55, white);
    // the piers are folded sheets: a pair of ribs with a shallow groove
    k.detail(() => {
      for (const u of us.slice(1, -1)) f.box('metal', u - 0.1, u + 0.1, 0.4, top, 0.55, 0.57, L(rgb(168, 170, 168)));
      for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) if ((i * 31 + j * 17) % 23 === 1) f.rect('metal', j * s + 0.52, (j + 1) * s - 0.52, base + i * FH + 1.8, base + i * FH + FH, 0.02, L(rgb(170, 172, 168)));
    });
    for (const a of [0, f.len - 0.75]) f.box('metal', a, a + 0.75, 0, top, 0, 0.55, white);
    f.box('metal', -0.55, f.len + 0.55, top, H, -0.6, 0.55, L(rgb(202, 204, 202), 2.42, 0));
    f.box('metal', 0, f.len, base - 0.6, base, 0, 0.2, pan);
    if (f.n[0] > 0.8) backs(f, 0, f.len, 0, base - 0.6, Math.round(n / 3), 0.98, white, 'metal');
    else front(k, f, 0, f.len, 0, base - 0.6, Math.round(n / 3), 0.98, white, ['lobby', 'bank', 'cafe', 'office'], 1, { d: -0.7, m: 'metal', door: [1, 4] });
  }
  k.roof('metal', inset(ring, -0.54), H, 1.8, 0.5, white, L(DECK));
  roofPlant(k, 4477, -228, H - 1.8, 12, 22, 3.2, 0, 17);
  const n = new Face(k, [4490.4, -259], [4465.1, -259.7]);
  n.letters('seoulstn_piers', n.len / 2, top + 1.3, 1.9, { col: rgb(178, 62, 54), d: 0.6, t: 0.2, night: 1.1 });
}
