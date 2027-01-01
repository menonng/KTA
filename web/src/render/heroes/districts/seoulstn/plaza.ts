// The east side of 한강대로 facing the station: the red-brown office block, the police station beside it, the blue tower
// of the university's hospital foundation, and the two towers south of them. (docs/districts/seoulstn.md: photographs, measures.)
import { Face, inset, outward, rgb, type Kit, type V2 } from '../../kit';
import { DARK, DECK, L, STEEL, WHITE, belt, every, fins, front, rail, rect, roofPlant, storeys, toothed } from './parts';

/** 한강대로 416: a brick podium with slit windows on a glazed ground floor, a slab of brick piers over it. */
export function square(k: Kit) {
  const podium: V2[] = [[4226.15, 248.5], [4224.7, 147.4], [4263, 147], [4263, 148.7], [4273.15, 149.1], [4273, 141.25], [4281.4, 141.3], [4292.55, 154.25], [4292.85, 179.85], [4295.3, 181.65], [4297.15, 184.2], [4297.6, 204.95], [4296.6, 208.4], [4293.85, 211.55], [4296.35, 214.1], [4297.85, 218.95], [4298, 236.75], [4296.3, 240.75], [4293.8, 242.75], [4293.85, 246.85], [4264.4, 247.15], [4264.45, 248.1]];
  const brick = L(rgb(98, 65, 58), 0.6, 0.09, 2), pale = L(rgb(196, 190, 180)), steel = L(rgb(158, 162, 164), 0, 2.4), gran = L(rgb(112, 112, 112), 1.2, 0.75);
  const S = 7.7, T = 22.8;
  for (const f of k.faces(podium)) {
    const road = f.n[0] < -0.9 && f.len > 40;
    if (road) {
      const p = f.len / 19;
      front(k, f, 0, f.len, 0, S, 19, 1.15, steel, ['lobby', 'bank', 'cafe', 'office', 'clothes', 'books'], 3, { m: 'metal', d: -1.1, plinth: 1.5, pl: gran, door: [3, 9, 15] });
      f.box('metal', 0, f.len, S - 0.25, S, -1.3, 0.12, L(rgb(120, 116, 110)));
      const holes = [];
      for (let i = 0; i < 38; i++) for (const y of [10.9, 17.35]) holes.push({ u0: (i + 0.5) * (p / 2) - 0.32, u1: (i + 0.5) * (p / 2) + 0.32, y0: y, y1: y + 3.7 });
      f.wall('brick', 0, f.len, S, T, holes, brick);
      for (const h of holes) {
        f.reveal('brick', h, 0.35, brick);
        f.glass(h.u0, h.u1, h.y0, h.y1, -0.35, { nu: 1, nv: 2, col: rgb(38, 46, 54), line: 0.04, use: 0 });
      }
    } else {
      f.rect('brick', 0, f.len, 0, T, 0, brick);
      const n = Math.floor(f.len / 2.62);
      for (let i = 0; i < n; i++) for (const y of [10.9, 17.35]) f.glass(((i + 0.5) * f.len) / n - 0.32, ((i + 0.5) * f.len) / n + 0.32, y, y + 3.7, 0.02, { nu: 1, nv: 2, col: rgb(38, 46, 54), line: 0.04 });
    }
    k.detail(() => {
      for (const y of [S + 2.4, 16.4, 21.7]) for (const e of [0, 0.16]) f.box('metal', 0, f.len, y + e, y + e + 0.05, 0, 0.05, pale);
    });
    f.box('stone', 0, f.len, T - 0.32, T, -0.3, 0.14, pale);
  }
  k.cap('conc', podium, T - 0.3, L(DECK));
  // the slab
  const X0 = 4230.6, X1 = 4267.4, Z0 = 147.7, Z1 = 247.8, FH = 3.6, N = 18, top = T + N * FH, end = 89.4;
  const slab = rect(X0, Z0, X1, Z1), tile = L(rgb(158, 119, 104), 0, 1.2), band = L(rgb(152, 113, 99), 2.05, 1.1);
  for (const f of k.faces(slab)) {
    const n = Math.round(f.len / 2.05), us = every(0, f.len, n);
    f.glass(0, f.len, T, top, 0, { nu: n, nv: N * 2, col: rgb(46, 56, 68), line: 0.05, use: 0 });
    for (let i = 0; i < N; i++) f.rect('metal', 0, f.len, T + i * FH, T + i * FH + 0.95, 0.04, L(rgb(70, 50, 46)));
    fins('stone', f, us.slice(1, -1), 1.12, T, top, 0, 0.38, tile);
    f.box('stone', 0, 0.8, T, top, 0, 0.38, tile);
    f.box('stone', f.len - 0.8, f.len, T, top, 0, 0.38, tile);
    f.box('stone', -0.38, f.len + 0.38, top, end, -0.4, 0.38, band);
    // sills in the strips: a window is a pane over a panel
    k.detail(() => {
      for (let i = 1; i < N; i++) f.box('metal', 0, f.len, T + i * FH + 0.93, T + i * FH + 1.0, 0.04, 0.12, L(DARK));
    });
  }
  k.roof('stone', inset(slab, -0.36), end, 1.6, 0.6, band, L(DECK));
  k.block('stone', rect(4244, 186, 4262, 214), end - 1.6, end + 2.6, tile);
  roofPlant(k, 4249, 165, end - 1.6, 14, 9, 2.8, 0, 5, rgb(150, 120, 108));
  const s = new Face(k, [X0, Z1], [X1, Z1]), nn = new Face(k, [X1, Z0], [X0, Z0]);
  const ink = { col: rgb(214, 208, 196), side: rgb(120, 100, 88), d: 0.42, t: 0.2, day: 0.12, night: 0.9 };
  s.letters('seoulstn_square', 1.2, end - 2.45, 1.9, { ...ink, align: 'left' });
  nn.letters('seoulstn_square', nn.len - 1.2, end - 2.45, 1.9, { ...ink, align: 'right' });
  // names of who rents, small along the podium's top
  const p = new Face(k, [4224.7, 147.4], [4226.15, 248.5]);
  p.letters('seoulstn_sq_a', 66, T - 1.75, 0.9, { col: rgb(206, 206, 200), d: 0.1, t: 0.1, night: 0.9 });
  p.letters('seoulstn_sq_b', 44, T - 1.75, 0.9, { col: rgb(74, 148, 140), d: 0.1, t: 0.1, night: 0.9 });
  p.letters('seoulstn_sq_c', 82, T - 1.75, 0.9, { col: rgb(178, 58, 52), d: 0.1, t: 0.1, night: 0.9 });
}

/** 통일로 10: a slab of blue mirror glass between two bowed ends with pale bands. */
export function hospitalTower(k: Kit) {
  const ring: V2[] = outward([[4261.9, 56.15], [4260.95, 55.85], [4257.35, 51.5], [4254.85, 53.45], [4252.85, 53.85], [4251.05, 53.05], [4219.7, 15.15], [4218.95, 13.35], [4219.25, 11.25], [4222.1, 8.6], [4218.85, 4.6], [4218.5, 3.35], [4220.45, 0.05], [4222.35, -2.4], [4226.2, -6.2], [4229.15, -8.35], [4231.6, -9.95], [4233.75, -11.15], [4238.45, -10.25], [4242.85, -8.25], [4245.1, -10.05], [4246.9, -10.55], [4249.2, -10], [4280.8, 28.3], [4281.25, 30.6], [4280.2, 32.9], [4278, 34.55], [4281.25, 38.4], [4281.8, 39.5], [4280, 42.5], [4278.5, 44.75], [4274.9, 48.35], [4270.8, 51.55], [4268.35, 53.1], [4264.95, 54.95]]);
  const s = (p: V2) => 0.638 * p[0] + 0.77 * p[1], mid = (s([4219.7, 15.15]) + s([4251.05, 53.05])) / 2;
  const base = 6.2, FH = 3.94, N = 24, roof = base + N * FH, top = 104.8, blue = rgb(58, 82, 116), white = L(rgb(206, 208, 208), 1.5, 0), gran = L(rgb(122, 120, 118), 1.1, 0.7);
  for (const f of k.faces(ring)) {
    const bay = Math.abs((s(f.a) + s(f.b)) / 2 - mid) > 26, big = f.len > 20;
    if (big && f.n[0] < 0) {
      f.box('stone', 0, f.len, 5.4, base, -0.5, 0.2, white);
      front(k, f, 0, f.len, 0, 5.4, 9, 0.9, gran, ['lobby', 'bank', 'cafe', 'office'], 1, { d: -1, door: [4], frame: rgb(120, 124, 126) });
    } else {
      f.rect('stone', 0, f.len, 0, 1.1, 0, gran);
      if (f.len > 1.5) f.room(0, f.len, 1.1, 5.4, 0, 5, 4.3, 0);
      else f.rect('stone', 0, f.len, 1.1, 5.4, 0, gran);
      f.rect('stone', 0, f.len, 5.4, base, 0.1, bay ? white : gran);
    }
    storeys(f, 0, f.len, base, N, FH, bay ? { band: 0.72, out: 0.22, l: white, col: blue, pane: 1.5, nv: 2, line: 0.02 } : { band: 0.07, out: 0.05, l: L(rgb(150, 172, 190)), col: blue, pane: 1.35, nv: 2, line: 0.014 });
    f.box('metal', 0, f.len, roof, top, -0.3, big ? 0.3 : bay ? 0.22 : 0.05, white);
  }
  // blinds half down in some of the panes of the long front
  k.detail(() => {
    const f = new Face(k, [4219.7, 15.15], [4251.05, 53.05]), n = Math.round(f.len / 1.35), w = f.len / n;
    for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) if ((i * 7919 + j * 104729 + ((j / 5) | 0) * i * 31) % 11 < 2) f.rect('metal', j * w + 0.05, (j + 1) * w - 0.05, base + i * FH + 2.05, base + i * FH + 3.4, 0.012, L(rgb(76, 98, 124)));
  });
  k.cap('conc', ring, roof + 2.6, L(DECK));
  roofPlant(k, 4250, 22, roof + 2.6, 20, 11, 4.6, -0.88, 3);
  const f = new Face(k, [4219.7, 15.15], [4251.05, 53.05]);
  f.letters('seoulstn_hosp', 24.6, roof + 1.05, 2.2, { col: rgb(84, 92, 104), side: rgb(60, 66, 76), d: 0.36, t: 0.2, night: 0.9, day: 0.02 });
}

/** 한강대로 392: pale precast folded like a screen, a window strip under every sill, two steps back near the top. */
export function folded(k: Kit) {
  const ring: V2[] = [[4226.85, 428.25], [4226.9, 422.3], [4240.95, 408.05], [4242.15, 408.15], [4244.5, 405.6], [4250.7, 405.65], [4253.2, 407.95], [4254.35, 407.85], [4256, 409.5], [4258.35, 409], [4267.5, 417.2], [4268.65, 418.7], [4268.4, 429.7], [4267.25, 431.25], [4230.75, 431.1]];
  const stone = L(rgb(204, 200, 190), 1.25, 0.72), FH = 3.75, base = 6, glass = rgb(78, 84, 88);
  const tier = (r: V2[], y0: number, n: number) => {
    const t = toothed(r, 2.7, 0.55);
    for (const f of k.faces(t)) {
      // (the narrow folds of the corners are closed)
      storeys(f, 0, f.len, y0, n, FH, { band: 2.35, out: 0.2, l: stone, m: 'stone', col: glass, pane: 1.35, line: 0.03 });
      f.rect('stone', 0, f.len, y0 + n * FH, y0 + n * FH + 1.7, 0.2, stone);
    }
    k.roof('stone', inset(t, -0.19), y0 + n * FH + 1.7, 1.2, 0.4, stone, L(DECK));
  };
  tier(ring, base, 17);
  const y1 = base + 17 * FH, two = inset(ring, (i) => (i === 14 || i === 13 ? 1.2 : 4.4)), y2 = y1 + 4 * FH, three = inset(ring, (i) => (i === 14 || i === 13 ? 3.4 : 7.6));
  tier(two, y1, 4);
  tier(three, y2, 2);
  // the slot of dark glass up the front, and belts of shade every sixth floor
  const f = new Face(k, [4258.35, 409], [4244.5, 405.6]);
  for (const [d, a, b] of [[1.6, base, y1], [-2.8, y1, y2], [-6, y2, y2 + 2 * FH + 1.7]]) f.box('metal', 5.6, 7.1, a, b, d - 1.2, d, L(rgb(52, 66, 62), 0, FH));
  k.detail(() => {
    for (const y of [base + 6 * FH, base + 12 * FH, y1]) belt(k, 'metal', toothed(ring, 2.7, 0.55), y - 0.16, y, 0.12, L(rgb(84, 84, 82)));
  });
  for (const g of k.faces(ring)) {
    if (g.len > 5) front(k, g, 0, g.len, 0, 4.6, Math.max(1, Math.round(g.len / 5)), 1.0, stone, ['lobby', 'office', 'cafe', 'bank'], 2, { d: -0.8, door: [0] });
    else g.rect('stone', 0, g.len, 0, 4.6, 0, stone);
    g.box('stone', 0, g.len, 4.6, base, -1, 0.3, stone);
  }
  roofPlant(k, 4248, 420, y2 + 2 * FH + 0.5, 9, 6, 2.6, 0, 7);
  const w = new Face(k, two[1], two[2]);
  w.letters('seoulstn_gate', w.len / 2, y2 - 2.0, 1.9, { col: rgb(60, 118, 84), d: 0.3, t: 0.2, night: 0.9 });
}

/** 후암로 110: a grey stone fin with the name down it between a flat glass front and a round bay, crowned by a ring on posts. */
export function cityTower(k: Kit) {
  const flat: V2[] = [[4263.8, 315.35], [4296, 301.6], [4300.5, 308.5], [4315.75, 333.35], [4316, 336.8], [4305.75, 352.45], [4293.4, 355.75], [4290.75, 349.1]];
  const bay: V2[] = [[4290.75, 349.1], [4287.45, 350.45], [4284.65, 351.7], [4281.9, 351.1], [4279.4, 349.9], [4276.2, 348.2], [4273.7, 346.45], [4270.85, 344.05], [4268.9, 342.3], [4266.6, 339.45], [4265.1, 336.5], [4263.7, 333.5], [4262.5, 330.3], [4262.45, 328.75], [4263.5, 326.35], [4265.35, 325.4], [4267.5, 324.6], [4280, 319]];
  const stone = L(rgb(156, 152, 146), 0.9, 0.9), white = L(rgb(204, 206, 206), 1.6, 0), blue = rgb(34, 60, 84), FH = 4.05, base = 5.6, N = 20, top = base + N * FH, roof = 90.6;
  const two = { band: 0.42, out: 0.2, l: white, col: blue, pane: 1.7, nv: 1, line: 0.025 };
  for (const f of k.faces(flat)) {
    if (f.len > 40) continue;
    const nn = f.n[1] < -0.85, west = f.len < 12 && f.n[0] < -0.5;
    f.rect('stone', 0, f.len, 0, base, 0, stone);
    if (nn) {
      // the station's side: the fin's edge at the right, glass with paired white bands, a stone edge at the left
      f.rect('stone', 0, 3.2, base, top, 0, stone);
      f.box('stone', f.len - 5, f.len, base, roof, -0.4, 0.5, stone);
      storeys(f, 3.2, f.len - 5, base, N, FH, two);
      for (let i = 0; i < N; i++) f.box('metal', 3.2, f.len - 5, base + i * FH + 0.75, base + i * FH + 0.95, 0, 0.2, white);
      f.box('metal', 0, f.len - 5, top, roof, -0.6, 0.25, white);
      k.detail(() => f.glass(3.2, f.len - 5, top + 0.6, top + 3, 0.27, { nu: 12, nv: 1, col: rgb(60, 66, 70), line: 0.06, use: -1 }));
    } else if (west) f.rect('stone', 0, f.len, base, roof, 0, stone);
    else {
      storeys(f, 0, f.len, base, N, FH, two);
      f.box('metal', 0, f.len, top, roof, -0.6, 0.25, white);
    }
  }
  // the fin's own west side carries the name
  const fin: V2[] = [[4263.8, 315.35], [4268.6, 313.3], [4272.4, 322.6], [4267.5, 324.6]];
  k.block('stone', fin, 0, roof, stone);
  const w = new Face(k, [4263.8, 315.35], [4267.5, 324.6]);
  w.letters('seoulstn_city', 5.2, 74, 3.1, { col: rgb(58, 60, 64), d: 0.06, t: 0.3, night: 0.7, day: 0.02, down: 1.25 });
  const crown = 80;
  for (const f of k.faces(bay)) {
    if (f.len > 9) continue;
    f.rect('stone', 0, f.len, 0, base, 0, stone);
    storeys(f, 0, f.len, base, 18, FH, { band: 0.8, out: 0.24, l: white, col: blue, pane: 1.5, nv: 1, line: 0.025 });
  }
  const by = base + 18 * FH;
  k.cap('conc', bay, by, L(DECK));
  // the open storey: posts, a glass wall set back, the ring they carry
  k.ring('metal', inset(bay, 1.6), by, crown + 3, L(rgb(78, 98, 112), 1.5, 0));
  bay.slice(1, 16).forEach((p, i) => (i % 2 ? 0 : k.tube('metal', p[0] + 0.5, p[1] - 0.3, 0.32, by, crown + 2.6, white, 8)));
  k.block('metal', inset(bay, -0.7), crown + 2.6, crown + 4.6, white, true, L(DECK));
  k.cap('conc', flat, roof - 1.4, L(DECK));
  roofPlant(k, 4292, 328, roof - 1.4, 16, 12, 4, 0.42, 11);
  // street level: the lobby under the north front and shops round the bay
  const g = new Face(k, [4296, 301.6], [4263.8, 315.35]);
  front(k, g, 1, g.len - 5, 0, 4.9, 6, 0.8, stone, ['lobby', 'cafe', 'bank', 'office'], 4, { d: 0.02, door: [2] });
}
