// Between the station and 숭례문: the insurer's gold and blue tower, the twin offices on 후암로, the dark frame tower behind
// 서울로, then the chamber of commerce, the bank's head office, the white-piered tower, a white bowed block, the market's corner.
import { Face, inset, outward, rgb, type Hole, type Kit, type RGB, type V2 } from '../../kit';
import { backs, DARK, DECK, L, every, fins, front, rail, roofPlant, rounded, storeys } from './parts';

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

/** 후암로98길: two dark slabs side by side, rows of deep square frames on their flanks, wide panes to the south. */
export function twinOffices(k: Kit) {
  const A: V2 = [4278.6, -62.5], f0 = new Face(k, A, [4334.7, -22.4]), H = 124, FH = 4.05, base = 13.4, N = 26;
  const coal = L(rgb(46, 45, 47)), glass = rgb(66, 76, 88), blind = L(rgb(108, 111, 113)), top = base + N * FH;
  const at = (a: number, b: number, d0: number, d1: number): V2[] => [f0.xz(a, d1), f0.xz(b, d1), f0.xz(b, d0), f0.xz(a, d0)];
  for (const [a, b, d] of [[0, 29.5, -1], [33.5, 66, -3]] as const) {
    const ring = at(a, b, -42, d);
    for (const f of k.faces(ring)) {
      const south = Math.abs(f.n[0] * f0.n[0] + f.n[1] * f0.n[1]) > 0.9, w = f.len;
      f.glass(0, w, base, top, 0, { nu: Math.round(w / 1.45), nv: N * 2, col: glass, line: 0.02, use: 0 });
      if (south) {
        // four square frames up each edge, a sheet of panes with its blinds down between dark posts
        const us = every(3.1, w - 3.1, 8);
        fins('metal', f, us, 0.34, base, top, 0, 0.42, coal);
        for (let i = 0; i <= N; i++) f.box('metal', 0, w, base + i * FH - 0.55, base + i * FH + 0.35, 0, 0.3, coal);
        for (let i = 0; i < N; i++) {
          f.rect('metal', 3.3, w - 3.3, base + i * FH + 2.4, base + i * FH + 3.5, 0.015, blind);
          for (const e of [0, w - 3]) {
            const h: Hole = { u0: e + 0.6, u1: e + 2.4, y0: base + i * FH + 1, y1: base + i * FH + 2.9 };
            f.wall('metal', e, e + 3, base + i * FH + 0.35, base + (i + 1) * FH - 0.55, [h], coal, 0.3);
            f.reveal('metal', h, 0.3, L(rgb(82, 82, 83)), 0.3);
          }
        }
      } else {
        const n = Math.round(w / 2.35), s = w / n;
        fins('metal', f, every(0, w, n), 0.62, base, top, 0, 0.5, coal);
        for (let i = 0; i <= N; i++) f.rect('metal', 0, w, base + i * FH - 0.7, base + i * FH + 0.65, 0.4, coal);
        k.detail(() => {
          for (let i = 0; i < N; i++) f.rect('metal', 0, w, base + i * FH + 0.6, base + i * FH + 0.72, 0.42, L(rgb(118, 116, 116)));
          void s;
        });
      }
      // an open crown
      f.box('metal', 0, w, top + 3.4, H - 13.4 + 13.4, -0.8, 0.45, coal, true);
      for (const u of every(0.4, w - 0.4, Math.round(w / 3))) f.box('metal', u - 0.3, u + 0.3, top, top + 3.5, -0.8, 0.4, coal, true);
    }
    k.cap('conc', ring, top, L(DECK));
    const m = f0.xz((a + b) / 2, -22);
    roofPlant(k, m[0], m[1], top, 16, 22, 3, 0.6, 8 + a);
  }
  // the glass hall they stand on
  const hall = at(-0.5, 68, -44, 0);
  for (const f of k.faces(hall)) {
    f.glass(0, f.len, 5, base - 0.8, 0, { nu: Math.round(f.len / 1.5), nv: 4, col: rgb(64, 96, 102), line: 0.03, use: 2 });
    f.box('metal', 0, f.len, base - 0.8, base, -0.3, 0.2, L(rgb(150, 154, 154)));
    if (f.n[1] > 0.7) front(k, f, 0, f.len, 0, 5, Math.round(f.len / 6.5), 0.7, coal, ['lobby', 'cafe', 'office', 'bank'], 1, { d: -0.8, m: 'metal', door: [2, 6] });
    else backs(f, 0, f.len, 0, 5, Math.round(f.len / 6.5), 0.7, coal, 'metal');
  }
  k.cap('conc', hall, base, L(DECK));
  for (const u of [31.5]) f0.box('metal', u - 2, u + 2, 0, base + 3, -40, -5, L(rgb(90, 94, 96), 1.5, 1.5));
}

/** 퇴계로 6: dark bronze frames before blue glass, tall storeys, a wide flat roof on slim posts. */
export function frames(k: Kit) {
  const ring: V2[] = outward([[4324.65, 40.45], [4339.95, 32.75], [4330.9, 14.75], [4315.6, 22.2]]), bronze = L(rgb(58, 54, 53)), glass = rgb(92, 106, 112), base = 10.2, FH = 4.5, N = 11, top = base + N * FH, roof = 66.6;
  for (const f of k.faces(ring)) {
    const n = Math.round(f.len / 3.05), s = f.len / n;
    f.glass(0, f.len, base, top, 0, { nu: n * 2, nv: N * 2, col: glass, line: 0.03, use: 0 });
    fins('metal', f, every(0, f.len, n), 0.42, base, top, 0, 0.6, bronze);
    for (let i = 0; i <= N; i++) f.box('metal', 0, f.len, base + i * FH - 0.24, base + i * FH + 0.24, 0, 0.45, bronze);
    k.detail(() => {
      for (let j = 0; j < n; j++) f.box('metal', (j + 0.5) * s - 0.07, (j + 0.5) * s + 0.07, base, top, 0, 0.2, L(rgb(84, 80, 78)));
      for (let i = 0; i < N; i++) f.box('metal', 0, f.len, base + i * FH + 1.25, base + i * FH + 1.35, 0, 0.12, L(rgb(84, 80, 78)));
    });
    // the open storey under the roof
    for (const u of every(0.3, f.len - 0.3, n * 2)) f.box('metal', u - 0.12, u + 0.12, top, roof, -0.5, -0.1, bronze, true);
    // two storeys of green glass at the foot
    f.glass(0, f.len, 4.8, base, 0, { nu: n * 2, nv: 2, col: rgb(60, 82, 78), line: 0.04, use: 2 });
    front(k, f, 0, f.len, 0, 4.6, Math.max(2, Math.round(f.len / 6)), 0.6, bronze, ['lobby', 'office', 'cafe'], 1, { d: -0.5, m: 'metal', door: [1] });
    f.box('metal', 0, f.len, 4.5, 4.9, -0.5, 0.5, bronze);
  }
  k.cap('conc', ring, top + 0.4, L(DECK));
  k.block('metal', inset(ring, 5), top, roof, L(rgb(84, 82, 80), 1.2, 0));
  k.block('metal', inset(ring, -2.1), roof, roof + 0.9, L(rgb(92, 84, 80), 1.5, 0), true, L(DECK));
  const w = new Face(k, [4315.6, 22.2], [4324.65, 40.45]), s = new Face(k, [4324.65, 40.45], [4339.95, 32.75]);
  w.letters('seoulstn_frames', w.len / 2, top + 1.1, 1.35, { col: rgb(212, 214, 212), d: 0.35, t: 0.2, night: 1.2 });
  s.letters('seoulstn_frames', s.len - 5.5, top + 1.1, 1.35, { col: rgb(212, 214, 212), d: 0.35, t: 0.2, night: 1.2 });
}

/** 세종대로 39: a glass front bowed to the gate under a loggia of stone posts, terraces behind it, a tower at the back. */
export function chamber(k: Kit) {
  const stone = L(rgb(172, 166, 156), 0, 1.4), pale = L(rgb(186, 182, 172), 1.2, 0.8), glass = rgb(160, 170, 172), A: V2 = [4272.5, -345.15], B: V2 = [4299.55, -383.35], ax = new Face(k, A, B);
  // the bow: a flat arc 2.6 m deep over the end wall, all but what the map has kept inside
  const bow: V2[] = Array.from({ length: 13 }, (_, i) => ax.xz((ax.len * i) / 12, Math.sin((Math.PI * i) / 12) * 2.6 - 2.6));
  const W: V2 = [4205.6, -391.95], back = (t: number): [V2, V2] => [[A[0] + (W[0] - A[0]) * t, A[1] + (W[1] - A[1]) * t], [B[0] + (4229.65 - B[0]) * t, B[1] + (-430.75 - B[1]) * t]];
  const [p1, q1] = back(0.34), low: V2[] = [...bow, q1, p1], FH = 4.1, y0 = 8.6, N = 8, y1 = y0 + N * FH;
  for (const f of k.faces(low)) {
    const end = f.n[0] * ax.n[0] + f.n[1] * ax.n[1] > 0.5;
    storeys(f, 0, f.len, y0, N, FH, { band: 0.36, out: 0.24, l: L(rgb(156, 164, 164)), col: glass, pane: end ? 1.9 : 1.6, nv: 2, line: 0.025 });
    // the loggia: two storeys of posts before set-back glass, a double beam over it
    const n = Math.max(1, Math.round(f.len / 1.9));
    f.glass(0, f.len, y1, 48.6, -0.5, { nu: n, nv: 2, col: rgb(76, 92, 106), line: 0.03, use: 0 });
    for (const u of every(0, f.len, n, true)) f.box('stone', u - 0.28, u + 0.28, y1, 48.6, -0.5, 0.42, stone);
    f.box('stone', 0, f.len, y1 - 0.2, y1 + 0.3, -0.5, 0.5, stone);
    f.box('stone', 0, f.len, 48.6, 49.3, -1, 0.6, stone);
    f.box('stone', 0, f.len, 50.5, 51.2, -1, 0.6, stone);
    for (const u of every(0, f.len, n, true)) f.box('stone', u - 0.15, u + 0.15, 49.3, 50.5, -0.6, 0.2, stone);
    // aslant over the glass: pale ribbons, the storeys' floors hung lower towards the west
    f.rect('stone', 0, f.len, 0, 0.5, 0, pale);
  }
  const rib = (i: number, y: number) => y + (1 - i / 12) * 1.5;
  bow.slice(0, 12).forEach((p, i) => {
    const f = new Face(k, p, bow[i + 1]);
    for (const y of [36.6, 32.5, 28.4]) k.quad('metal', f.at(0, rib(i, y), 0.34), f.at(f.len, rib(i + 1, y), 0.34), f.at(f.len, rib(i + 1, y) + 0.7, 0.34), f.at(0, rib(i, y) + 0.7, 0.34), L(rgb(168, 176, 176)));
  });
  // the tall recess with close posts in the middle of the end
  const m = new Face(k, bow[4], bow[9]);
  m.box('metal', 0, m.len, y0 + 0.2, 29.6, -0.4, 0.42, L(rgb(58, 66, 70)));
  fins('metal', m, every(0, m.len, 20), 0.09, y0 + 0.4, 29.2, 0.42, 0.62, L(rgb(118, 124, 124)));
  k.detail(() => {
    for (const y of every(y0 + 2, 29.4, 6)) m.box('metal', 0, m.len, y - 0.05, y + 0.05, 0.42, 0.6, L(rgb(120, 126, 126)));
  });
  k.cap('conc', low, 49.4, L(DECK));
  // the foot: brown stone piers, glazed doors deep under the front
  const e = new Face(k, bow[0], bow[12]);
  k.ring('stone', inset(low, 10), 0, y0, L(rgb(120, 104, 94), 1.2, 0.8));
  for (const [a, b] of [[0, 3], [e.len - 3, e.len]]) e.box('stone', a, b, 0, y0, -10, -3, L(rgb(120, 104, 94), 1.2, 0.8));
  e.box('stone', 3, e.len - 3, 5, y0, -10, -2.8, L(rgb(120, 104, 94), 1.2, 0.8));
  k.cap('metal', low, y0, L(rgb(140, 142, 140), 1.2, 1.2), true);
  for (let i = 0; i < 13; i += 2) k.tube('stone', bow[i][0] - ax.n[0] * 0.8, bow[i][1] - ax.n[1] * 0.8, 0.55, 0, y0, L(rgb(134, 118, 106), 0, 1), 14);
  front(k, e, 3, e.len - 3, 0, 5, 6, 0.6, L(rgb(120, 104, 94), 1.2, 0.8), ['lobby', 'office', 'cafe'], 1, { d: -2.9, door: [2, 3] });
  // the long body and the tower
  const tier = (t: number, y: number, h: number, d: number) => {
    const [p, q] = back(t), r = inset([p, W, [4195.95, -404.8], [4200.75, -412], [4214.05, -422.15], [4229.65, -430.75], q], d), n = Math.round((h - y - 1.6) / FH), fh = (h - y - 1.6) / n;
    for (const f of k.faces(r)) {
      storeys(f, 0, f.len, y, n, fh, { band: 1.0, out: 0.16, l: pale, m: 'stone', col: rgb(70, 86, 98), pane: 1.6, line: 0.035 });
      fins('stone', f, every(0, f.len, Math.max(1, Math.round(f.len / 3.2))), 0.7, y, h, 0, 0.4, pale);
      f.box('stone', 0, f.len, h - 1.6, h, -0.6, 0.45, pale);
    }
    k.cap('conc', r, h - 1, L(DECK));
  };
  tier(0.34, 6.5, 45, 0);
  const [bp, bq] = back(0.34);
  k.ring('stone', inset(outward([bp, W, [4195.95, -404.8], [4200.75, -412], [4214.05, -422.15], [4229.65, -430.75], bq]), 0.3), 0, 6.5, L(rgb(120, 104, 94), 1.2, 0.8));
  tier(0.4, 44, 60, 1.5);
  tier(0.52, 59, 76.2, 3);
  roofPlant(k, 4226, -404, 75.2, 18, 10, 3.6, 0.6, 9);
  // the name, blue mark before it
  const s = new Face(k, bow[4], bow[11]);
  s.letters('seoulstn_chamber', 5.2, 46.4, 2.3, { col: rgb(214, 216, 216), side: rgb(130, 134, 136), d: 1.3, t: 0.25, night: 1.1, align: 'left' });
  s.box('metal', 5, 17.5, 46.2, 46.4, 0.5, 1.5, stone);
  s.box('metal', 1.8, 4.6, 46, 49.2, 0.6, 1.4, L(rgb(60, 118, 168)));
}

/** 세종대로9길 20: the bank's head office, travertine and glass in level bands, every edge rounded. */
export function headOffice(k: Kit) {
  const ring = rounded([[4297.2, -418.3], [4308.2, -449.6], [4369, -428.2], [4358, -396.9]], 3.2, 5), stone = L(rgb(200, 194, 182), 1.5, 0.95), glass = rgb(94, 120, 134), FH = 3.86, y0 = 13.2, N = 17, end = y0 + N * FH, top = 87.2;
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
      f.glass(u, f.len - u, y + 2.02 + up, y + FH, 0, { nu: Math.max(1, Math.round((f.len - 2 * u) / 1.45)), nv: 1, col: glass, line: 0.028, use: 0 });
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
  // the hall under it: square posts, tall glass set back
  const hall = inset(ring, 3.4);
  const s = new Face(k, [4297.2, -418.3], [4358, -396.9]);
  for (const f of k.faces(hall)) {
    f.glass(0, f.len, 5, 9.4, 0, { nu: Math.max(1, Math.round(f.len / 1.8)), nv: 2, col: rgb(74, 88, 92), line: 0.04, use: 2 });
    if (f.len > 5 && f.n[1] < 0 && f.n[0] < 0.5) backs(f, 0, f.len, 0, 5, Math.round(f.len / 6), 0.5, stone);
    else if (f.len > 5) front(k, f, 0, f.len, 0, 5, Math.round(f.len / 6), 0.5, stone, ['bank', 'lobby', 'bank', 'cafe'], 1, { d: -0.3, door: [2, 5] });
    else f.rect('stone', 0, f.len, 0, 5, 0, stone);
  }
  for (const f of k.faces([[4297.2, -418.3], [4308.2, -449.6], [4369, -428.2], [4358, -396.9]])) for (const u of every(3.4, f.len - 3.4, Math.round(f.len / 7.6))) f.box('stone', u - 0.6, u + 0.6, 0, 9.4, -1.6, -0.4, stone, true);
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

/** 세종대로 36: white panels round a bow, ribbons of windows that start behind a blind end, a bank at the foot. */
export function whiteBow(k: Kit) {
  const ring: V2[] = outward([[4480.35, -375.1], [4477.8, -375.15], [4474.8, -375.75], [4471.3, -377.4], [4466.5, -382.6], [4462.3, -388.2], [4460.75, -390.95], [4460.5, -392.75], [4460.85, -394.6], [4471, -427.25], [4471.35, -427.45], [4496.2, -419.75], [4497.1, -417.65], [4497.35, -393.8], [4502.8, -395.15], [4506.9, -386.25], [4486.2, -377.6]]);
  const white = L(rgb(204, 204, 208), 2.1, 1.05), glass = rgb(148, 160, 160), base = 5.2, FH = 3.55, N = 8, H = base + N * FH + 1.3;
  for (const f of k.faces(ring)) {
    const road = f.n[0] < -0.4 || (f.n[1] > 0.6 && f.a[0] < 4482), long = f.len > 30, a0 = long ? f.len * 0.36 : 0;
    f.rect('stone', 0, f.len, 0, road ? 0.3 : base, 0, white);
    for (let i = 0; i < N; i++) {
      const y = base + i * FH, a = long ? (i < 2 ? f.len * 0.58 : i === 2 ? f.len * 0.46 : a0) : 0;
      if (!road) {
        f.rect('metal', 0, f.len, y, y + FH, 0, white);
        const n = Math.floor(f.len / 3.4);
        for (let j = 0; j < n; j++) f.glass(((j + 0.5) * f.len) / n - 0.8, ((j + 0.5) * f.len) / n + 0.8, y + 1, y + 2.7, 0.03, { nu: 2, nv: 1, col: glass, line: 0.04 });
        continue;
      }
      if (a) f.rect('metal', 0, a, y, y + FH, 0.12, white);
      f.rect('metal', a, f.len, y, y + 1.25, 0.12, white);
      f.rect('metal', a, f.len, y + 3.05, y + FH, 0.12, white);
      f.glass(a, f.len, y + 1.7, y + 3.05, -0.02, { nu: Math.max(1, Math.round((f.len - a) / 1.75)), nv: 1, col: glass, line: 0.04, use: 0 });
      f.glass(a, f.len, y + 1.25, y + 1.7, -0.02, { nu: Math.max(1, Math.round((f.len - a) / 1.75)), nv: 1, col: rgb(66, 72, 80), line: 0.06, use: -1 });
      for (const [q, e] of [[y + 1.25, 1], [y + 3.05, -1]] as const) k.quad('metal', f.at(a, q, e > 0 ? 0.12 : -0.02), f.at(f.len, q, e > 0 ? 0.12 : -0.02), f.at(f.len, q, e > 0 ? -0.02 : 0.12), f.at(a, q, e > 0 ? -0.02 : 0.12), white);
      if (a) f.box('metal', a - 0.08, a + 0.04, y + 1.25, y + 3.05, 0, 0.14, white);
      k.detail(() => {
        for (const u of every(a, f.len, Math.max(1, Math.round((f.len - a) / 1.75))).slice(1, -1)) f.box('metal', u - 0.04, u + 0.04, y + 1.25, y + 3.05, -0.02, 0.06, L(rgb(120, 124, 126)));
      });
    }
    f.rect('metal', 0, f.len, base + N * FH, H, road ? 0.12 : 0, white);
    if (road) {
      if (f.len > 4) front(k, f, 0, f.len, 0, 3.8, Math.max(1, Math.round(f.len / 5)), 0.2, L(rgb(188, 180, 164)), ['bank', 'office', 'cafe', 'bank'], 2, { d: -0.9, door: [2] });
      else f.room(0, f.len, 0.3, 3.8, -0.6, 5, 3.5, 0);
      f.box('metal', 0, f.len, 3.8, base, -1.1, 0.16, L(rgb(62, 60, 58)));
    }
  }
  k.roof('metal', inset(ring, -0.11), H, 1.1, 0.35, white, L(DECK));
  const w = new Face(k, [4471, -427.25], [4460.85, -394.6]);
  for (const u of [3, 9.6, 16.2, 22.8, 29.4]) {
    const p = w.xz(u, -0.1);
    k.tube('stone', p[0], p[1], 0.5, 0, 3.8, L(rgb(196, 188, 172), 0, 1.2), 14);
  }
  w.letters('seoulstn_bow_bank', 26, 4.15, 0.72, { col: rgb(200, 156, 70), d: 0.18, t: 0.12, night: 1.2 });
  w.letters('seoulstn_bow_ins', 14.5, 4.15, 0.6, { col: rgb(206, 206, 204), d: 0.18, t: 0.12, night: 1.2 });
  // the board on the roof, two sides to the road
  const s: V2[] = [[4464.8, -396.5], [4469.2, -411], [4480, -407.6], [4475.6, -393]];
  k.block('metal', s, H - 1, H + 7.2, L(rgb(196, 160, 74)), true);
  k.block('metal', inset(s, -0.03), H - 1, H + 1.6, L(rgb(150, 58, 50)), true);
  for (const f of k.faces(s)) if (f.n[0] < -0.5 || f.n[1] > 0.5 || f.n[1] < -0.5) f.letters('seoulstn_bow_ad', f.len / 2, H + 3.2, 2.2, { col: rgb(150, 50, 42), d: 0.04, t: 0.05, night: 0.5, day: 0.05, lean: 0.18, fit: f.len * 0.72 });
}

/** The corner of 남대문시장 facing the gate: four storeys with a rounded corner, shops below, a restaurant's dark board, a billiard hall, an agency. */
export function marketCorner(k: Kit) {
  const ring = rounded([[4490.6, -312.4], [4487.75, -312.35], [4486.35, -317.35], [4477.6, -319.3], [4472.65, -311.7], [4470.1, -306.3], [4466.6, -297.1], [4474.75, -299.3], [4484.8, -302.3], [4492.6, -304.45]], (i) => (i === 6 || i === 3 ? 2.6 : 0), 6);
  const conc = L(rgb(136, 132, 126), 1.2, 0), board = L(rgb(58, 52, 50)), pale = L(rgb(176, 176, 170));
  const face = (f: Face) => f.n[0] < -0.2 || (f.n[1] > 0.2 && f.a[0] < 4494);
  let run = 0;
  const stair = new Face(k, [4477.6, -319.3], [4466.6, -297.1]); // (the restaurant's stairs come down between two shops)
  for (const f of k.faces(ring)) {
    if (!face(f)) {
      f.rect('conc', 0, f.len, 0, 14.6, 0, conc);
      for (const y of [4.6, 8.4, 11.8]) if (f.len > 3) f.glass(1, Math.min(f.len - 0.6, 3), y, y + 1.4, 0.03, { nu: 2, nv: 1, col: rgb(84, 100, 104), line: 0.05 });
      continue;
    }
    const n = Math.max(1, Math.round(f.len / 1.55)), short = f.len < 1.6;
    // 4: a strip of tinted glass under a white roof edge; 3: big panes between concrete; the restaurant's board; 2: dark windows
    f.rect('conc', 0, f.len, 10.7, 11.75, 0, conc);
    f.glass(0, f.len, 11.75, 14.1, 0.02, { nu: n, nv: 1, col: rgb(112, 138, 138), line: 0.04, use: 0 });
    f.box('metal', 0, f.len, 14.1, 14.6, -0.4, 0.22, pale);
    f.glass(0, f.len, 8.1, 10.7, -0.12, { nu: short ? 1 : Math.max(1, Math.round(f.len / 2.6)), nv: 1, col: rgb(72, 104, 102), line: 0.08, use: 2 });
    f.box('metal', 0, f.len, 10.25, 10.7, -0.12, 0.02, L(rgb(108, 48, 46)));
    f.rect('conc', 0, f.len, 7.75, 8.1, 0.04, conc);
    f.box('metal', 0, f.len, 6.6, 7.75, -0.2, 0.32, board);
    f.glass(0, f.len, 4.6, 6.6, -0.05, { nu: n, nv: 1, col: rgb(50, 56, 60), line: 0.05, use: 2 });
    f.rect('conc', 0, f.len, 4.3, 4.6, 0, conc);
    if (!short && f.len > 2.4) {
      const m = Math.max(1, Math.round(f.len / 3.4));
      front(k, f, 0, f.len, 0, 3.1, m, 0.35, conc, ['clothes', 'cafe', 'books', 'clothes', 'office'], 1 + Math.round(run), { d: -0.35, m: 'conc', door: Array.from({ length: m }, (_, i) => i) });
      // each shop's own board and awning
      for (let i = 0; i < m; i++) {
        const a = (i * f.len) / m + 0.1, b = ((i + 1) * f.len) / m - 0.1, q = (Math.round(run) + i) % 6, C = [rgb(66, 104, 150), rgb(196, 194, 186), rgb(158, 58, 52), rgb(196, 160, 84), rgb(88, 62, 96), rgb(74, 76, 78)][q];
        f.box('metal', a, b, 3.15, 4.25, 0, 0.3, L(C));
        const c = f.xz((a + b) / 2), e = stair.xz(16.8);
        if (Math.hypot(c[0] - e[0], c[1] - e[1]) > 1.9) f.letters(`seoulstn_mk_${q}` as any, (a + b) / 2, 3.42, 0.52, { col: q === 1 ? rgb(66, 78, 110) : q === 3 ? rgb(70, 56, 40) : rgb(212, 212, 206), d: 0.31, t: 0.05, night: 1.1, day: 0.06, ...(b - a < 2.9 ? { fit: (b - a) * 0.84 } : {}) });
        k.detail(() => {
          const c = L([rgb(70, 92, 130), rgb(176, 70, 60), rgb(196, 170, 110)][(q + 1) % 3]);
          k.quad('metal', f.at(a, 2.65, 1.25), f.at(b, 2.65, 1.25), f.at(b, 3.12, 0.1), f.at(a, 3.12, 0.1), c);
          k.quad('metal', f.at(b, 2.62, 1.25), f.at(a, 2.62, 1.25), f.at(a, 3.09, 0.1), f.at(b, 3.09, 0.1), c);
          f.box('metal', a, b, 2.45, 2.66, 1.22, 1.25, c, true);
        });
      }
    } else {
      f.room(0, f.len, 0.2, 3.1, -0.2, 3, 2.9, 1);
      f.box('metal', 0, f.len, 3.1, 4.3, -0.2, 0.3, L(rgb(108, 40, 62)));
    }
    k.detail(() => {
      for (const u of every(0, f.len, short ? 1 : Math.max(1, Math.round(f.len / 2.6)))) f.box('conc', u - 0.16, u + 0.16, 8.1, 10.7, -0.12, 0.1, conc);
      // a coloured ball on each pane of the billiard hall
      if (!short) for (const [i, u] of every(0, f.len, Math.max(1, Math.round(f.len / 2.6)), true).entries()) {
        const c = [rgb(150, 66, 56), rgb(158, 160, 70), rgb(66, 116, 90), rgb(72, 92, 140)][(i + Math.round(run)) % 4];
        f.plate('metal', Array.from({ length: 16 }, (_, q) => [u + Math.cos(q * 0.3927) * 0.42, 9.5 + Math.sin(q * 0.3927) * 0.42] as V2), -0.11, -0.09, L(c));
      }
      // the window units of the storeys above, hung in a row over the shop boards
      if (f.len > 5) for (let i = 0; i * 4.2 < f.len - 2; i++) {
        f.box('metal', 1 + i * 4.2, 1.85 + i * 4.2, 4.6, 5.25, 0, 0.36, L(rgb(186, 186, 180)));
        f.plate('metal', Array.from({ length: 12 }, (_, q) => [1.4 + i * 4.2 + Math.cos(q * 0.5236) * 0.25, 4.93 + Math.sin(q * 0.5236) * 0.25] as V2), 0.36, 0.37, L(DARK));
      }
    });
    run += f.len / 3.4;
  }
  k.cap('conc', ring, 14.2, L(DECK));
  const w = new Face(k, [4477.6, -319.3], [4466.6, -297.1]), s = new Face(k, [4466.6, -297.1], [4484.8, -302.3]), on = (f: Face, id: string, u: number, y: number, h: number, col: RGB, d: number, o = {}) => f.letters(id as any, u, y, h, { col, d, t: 0.07, night: 1, day: 0.06, ...o });
  on(w, 'seoulstn_mk_meat', 7, 6.8, 0.72, rgb(212, 208, 196), 0.7);
  on(w, 'seoulstn_mk_meat', 17.5, 6.8, 0.72, rgb(212, 208, 196), 1.6);
  w.box('metal', 14, 22, 12.3, 13.7, 0.4, 1.75, L(rgb(58, 74, 118)));
  on(w, 'seoulstn_mk_job', 18, 12.65, 0.75, rgb(210, 212, 210), 1.76);
  on(s, 'seoulstn_mk_meat', 8, 6.8, 0.72, rgb(212, 208, 196), 0.5);
  // slats before the restaurant's stairs, its name down them
  k.detail(() => {
    for (let i = 0; i < 9; i++) w.box('metal', 15.9 + i * 0.22, 16.02 + i * 0.22, 3.2, 6.7, 0.7, 1.55, L(rgb(122, 100, 80)));
  });
  // on the roof: a shed, a rail along the edge, tanks
  k.block('metal', [[4474, -311], [4478, -317.4], [4485, -315.6], [4482, -306]], 14.2, 16.4, L(rgb(120, 124, 122), 0.3, 0), false, L(rgb(110, 112, 108)));
  rail(w, 2, w.len - 3, 14.6, -0.6, 1);
  k.tube('metal', 4487, -308, 0.9, 14.2, 16, L(rgb(96, 128, 150)), 14);
}
