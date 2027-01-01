// The east side of 한강대로 facing the station: the red-brown office block, the police station beside it, the blue tower
// of the university's hospital foundation, and the two towers south of them. (docs/districts/seoulstn.md: photographs, measures.)
import { Face, inset, outward, rgb, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { inside } from '../ydp/fittings';
import { storeyOf } from '../itaewon/rooms';
import { ashtray, bench, bollard, camera, condenserUnit, door, mast, pipe, racks, sconce, tree, win } from './bits';
import { backs, belt, DARK, DECK, L, STEEL, every, fins, front, kerb, rail, rect, roofPlant, roofTop, storeys, toothed } from './parts';

/** 한강대로 416: a brick podium with slit windows on a glazed ground floor, a slab of brick piers over it. */
export function square(k: Kit) {
  const podium: V2[] = [[4226.15, 248.5], [4224.7, 147.4], [4263, 147], [4263, 148.7], [4273.15, 149.1], [4273, 141.25], [4281.4, 141.3], [4292.55, 154.25], [4292.85, 179.85], [4295.3, 181.65], [4297.15, 184.2], [4297.6, 204.95], [4296.6, 208.4], [4293.85, 211.55], [4296.35, 214.1], [4297.85, 218.95], [4298, 236.75], [4296.3, 240.75], [4293.8, 242.75], [4293.85, 246.85], [4264.4, 247.15], [4264.45, 248.1]];
  const brick = L(rgb(94, 58, 54), 1.2, 0.4, 2), pale = L(rgb(196, 190, 180)), steel = L(rgb(146, 149, 151), 0, 3.85), gran = L(rgb(112, 112, 112), 1.2, 0.75);
  const S = 7.7, T = 22.8;
  for (const f of k.faces(podium)) {
    const road = f.n[0] < -0.9 && f.len > 40;
    if (road) {
      const p = f.len / 19;
      front(k, f, 0, f.len, 0, S, 19, 1.15, steel, ['lobby', 'cafe', 'lobby', 'lobby', 'office', 'lobby'], 3, { m: 'metal', d: -1.1, plinth: 0.35, pl: gran, door: [3, 9, 15], bare: [0, 6, 12, 13, 14, 16, 17, 18] });
      f.box('metal', 0, f.len, S - 0.25, S, -1.3, 0.12, L(rgb(120, 116, 110)));
      // the bank's posters over the lower half of its panes: blue sheets with its name and a row of pale houses; cafe boards, lamps
      k.detail(() => {
        for (const i of [13, 14, 16, 17, 18]) { const a = i * p + 0.7, b = (i + 1) * p - 0.7, m = (a + b) / 2, c = (q: RGB): Look => ({ col: q, aux: [0.06, 0.32, 0] }); f.rect('face', a, b, 0.5, 4.3, -1.04, c(rgb(42, 78, 128))), f.letters('seoulstn_sq_a', m, 2.9, 0.62, { col: rgb(206, 210, 212), d: -1.03, t: 0.01, day: 0.1, night: 0.5 }); for (let j = 0; j < 5; j++) { const u = a + 0.35 + j * 0.62, h = 0.5 + ((i * 7 + j * 5) % 4) * 0.16; f.rect('face', u, u + 0.5, 0.75, 0.75 + h, -1.03, c(rgb(150, 168, 186))), f.plate('face', [[u - 0.05, 0.75 + h], [u + 0.55, 0.75 + h], [u + 0.25, 1.05 + h]], -1.035, -1.03, c(rgb(176, 190, 202))); } }
      });
      for (let i = 1; i < 19; i += 4) sconce(k, f, i * p, 4.2, { w: 0.1, h: 0.34, up: true });
      for (const i of [3, 9, 15]) { const m = (i + 0.5) * p; f.box('metal', m - 2, m + 2, 3.2, 3.45, -1, 1.6, L(rgb(120, 124, 126), 1.3, 0), true), k.detail(() => { for (const u of [-1.2, 0, 1.2]) f.box('lamp', m + u - 0.1, m + u + 0.1, 3.17, 3.2, 0.6, 0.8, { col: rgb(255, 234, 200) }, true); }); }
      f.letters('seoulstn_square', 9.5 * p, 3.52, 0.5, { col: rgb(206, 206, 200), d: 1.35, t: 0.08, day: 0.08, night: 1.1 });
      for (const u of [1, 34, 66, 99]) camera(k, f, u, 7, 0.1);
      // the row of dense pines along the kerb in their beds, posts at the doors
      kerb(k, f, 0, f.len, 31, { beds: [[6, 12.5], [24, 30.5], [38, 44.5], [70, 76.5], [88, 94.5]], d: 3.6, l: gran });
      k.detail(() => { for (const [i, u] of [9, 27, 41, 57, 73, 91].entries()) { const q = f.xz(u, 3.9); k.pine(q[0], 0.35, q[1], 7.4 + ((i * 7) % 5) * 0.4, 50 + i); } });
      for (const c of [18.5, 50.5, 82.4]) for (const u of [-2.4, -0.8, 0.8, 2.4]) { const q = f.xz(c + u, 4.2); bollard(k, q[0], 0, q[1]); }
      bench(k, f, 63, 65.2, 3.9), racks(k, f, 79, 3.6, 3), ashtray(k, ...f.at(47, 0, 3.9));
      const holes = [];
      for (let i = 0; i < 38; i++) for (const y of [10.9, 17.35]) holes.push({ u0: (i + 0.5) * (p / 2) - 0.32, u1: (i + 0.5) * (p / 2) + 0.32, y0: y, y1: y + 3.7 });
      f.wall('brick', 0, f.len, S, T, holes, brick);
      for (const h of holes) {
        f.reveal('brick', h, 0.35, brick);
        f.glass(h.u0, h.u1, h.y0, h.y1, -0.35, { nu: 1, nv: 2, col: rgb(38, 46, 54), line: 0.04, use: 0 });
      }
    } else {
      f.rect('brick', 0, f.len, 5, T, 0, brick), f.len > 6 ? backs(f, 0, f.len, 0, 5, Math.max(2, Math.round(f.len / 9)), 0.9, gran) : f.rect('stone', 0, f.len, 0, 5, 0, gran);
      const n = Math.floor(f.len / 2.62);
      for (let i = 0; i < n; i++) for (const y of [10.9, 17.35]) f.glass(((i + 0.5) * f.len) / n - 0.32, ((i + 0.5) * f.len) / n + 0.32, y, y + 3.7, 0.02, { nu: 1, nv: 2, col: rgb(38, 46, 54), line: 0.04 });
    }
    k.detail(() => {
      for (const y of [S + 2.4, 16.4, 21.7]) for (const e of [0, 0.16]) f.box('metal', 0, f.len, y + e, y + e + 0.05, 0, 0.05, pale);
    });
    f.box('stone', 0, f.len, T - 0.32, T, -0.3, 0.14, pale);
  }
  k.cap('conc', podium, T - 0.3, L(DECK)), roofTop(k, podium, T, T - 0.3, 31, { gear: 2, rail: true, out: 0.16, col: rgb(168, 162, 152) });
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
  roofTop(k, slab, end, end - 1.6, 33, { gear: 4, rail: true, out: 0.42, col: rgb(120, 92, 82) }), mast(k, [4238, 238], end - 1.6, 9), mast(k, [4256, 200], end + 2.6, 6, true);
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
  const base = 6.2, FH = 3.94, N = 24, roof = base + N * FH, top = 104.8, blue = rgb(54, 74, 100), white = L(rgb(206, 208, 208), 1.5, 0), gran = L(rgb(122, 120, 118), 1.1, 0.7);
  // the north bay's foot is a coffee house: bent glass on a low wall, one room behind it
  const nb: V2[] = [[4222.1, 8.6], [4218.85, 4.6], [4218.5, 3.35], [4220.45, 0.05], [4222.35, -2.4], [4226.2, -6.2], [4229.15, -8.35], [4231.6, -9.95], [4233.75, -11.15], [4238.45, -10.25], [4242.85, -8.25]], cafeAt = (f: Face) => f.len < 6 && f.a[1] < 9 && f.b[1] < 9 && (f.a[0] + f.b[0]) / 2 < 4243;
  { const o = inset(nb, 0.1), F = k.faces(o); storeyOf(k, o, 0.9, 5.4, F.map((_, i) => i).filter((i) => F[i].len < 12), { floor: rgb(116, 100, 84), wall: rgb(132, 118, 102), ceil: rgb(70, 68, 66) });
    const c = new Face(k, [4230, -9.5], [4219, 1.5]), q = inside(k, c, 0.92, 0, 71);
    k.detail(() => { q.box(4, 12, 0, 1.08, 5.9, 6.5, rgb(64, 78, 70)), q.box(3.9, 12.1, 1.08, 1.13, 5.8, 6.6, rgb(196, 190, 178)), q.box(5, 6, 1.13, 1.6, 6, 6.4, rgb(170, 172, 174)), q.who(6.6, 7), q.who(9.4, 7), q.who(8, 5, false, 3); c.pic('menu', 5, 10.5, 3.2, 4.1, -7.5, 0.9, 6); for (const [u, v] of [[2.4, 2.2], [6, 1.9], [9.6, 2], [13, 2.4], [5, 4], [10.6, 4]]) { q.box(u - 0.35, u + 0.35, 0.7, 0.74, v - 0.35, v + 0.35, rgb(160, 122, 84)), q.box(u - 0.03, u + 0.03, 0, 0.7, v - 0.03, v + 0.03, rgb(40, 40, 42)); for (const e of [-0.7, 0.7]) q.box(u + e - 0.2, u + e + 0.2, 0.42, 0.46, v - 0.2, v + 0.2, rgb(50, 46, 42)); if (q.R() < 0.7) q.who(u - 0.7, v, true, 1.57); q.bar([u, 4.4, v], [u, 2.5, v], 0.015, rgb(20, 20, 20)), q.box(u - 0.14, u + 0.14, 2.3, 2.5, v - 0.14, v + 0.14, rgb(255, 222, 170), 2.4); } });
    const m = new Face(k, [4226.2, -6.2], [4220.45, 0.05]); m.plate('face', Array.from({ length: 24 }, (_, i) => [6.5 + Math.cos(i * 0.2618) * 0.55, 5.8 + Math.sin(i * 0.2618) * 0.55] as V2), 0.3, 0.42, { col: rgb(54, 96, 76), aux: [0.1, 1, 0] }), m.letters('seoulstn_shell_cafe', 2.4, 5.58, 0.44, { col: rgb(206, 208, 204), d: 0.35, t: 0.08, day: 0.08, night: 1.1 }); }
  for (const f of k.faces(ring)) {
    const bay = Math.abs((s(f.a) + s(f.b)) / 2 - mid) > 26, big = f.len > 20;
    if (big && f.n[0] < 0) {
      f.box('stone', 0, f.len, 5.4, base, -0.5, 0.2, white);
      front(k, f, 0, f.len, 0, 5.4, 9, 0.9, gran, ['office', 'lobby', 'bank', 'lobby', 'lobby', 'lobby', 'cafe', 'lobby', 'office'], 0, { d: -1, door: [1, 4], frame: rgb(120, 124, 126) });
    } else {
      f.rect('stone', 0, f.len, 0, 1.1, 0, gran);
      if (cafeAt(f)) f.pane(0, f.len, 1.1, 5.4, -0.05, 0.12, 1.2), k.detail(() => { f.frame({ u0: 0, u1: f.len, y0: 1.1, y1: 5.4 }, -0.05, 0.05, 0.1, L(DARK), { u: f.len > 3 ? [f.len / 2] : [], y: [3.2] }); });
      else if (f.len > 2.2) { const m = Math.max(1, Math.round(f.len / 4)), hs = every(0, f.len, m, true).map((u) => ({ u0: u - Math.min(1.3, f.len / m / 2 - 0.35), u1: u + Math.min(1.3, f.len / m / 2 - 0.35), y0: 1.7, y1: 4.4 })); f.wall('stone', 0, f.len, 1.1, 5.4, hs, gran); for (const h of hs) win(k, f, h, { deep: 0.3, wall: gran, col: rgb(58, 72, 84), nu: 2, nv: 2, use: 0 }); if (f.len > 20) for (const u of [4, 8, 12]) condenserUnit(f, u, 0.06); if (f.len > 10) pipe(k, f, 0.4, 0, 5.4), pipe(k, f, f.len - 0.4, 0, 5.4), sconce(k, f, f.len / 2, 4.6), f.box('metal', f.len / 2 - 1.4, f.len / 2 - 0.2, 0, 2.15, 0, 0.05, L(rgb(96, 100, 102), 0.6, 0)); }
      else f.rect('stone', 0, f.len, 1.1, 5.4, 0, gran);
      f.rect('stone', 0, f.len, 5.4, base, 0.1, bay ? white : gran);
    }
    storeys(f, 0, f.len, base, N, FH, bay ? { band: 0.72, out: 0.22, l: white, col: blue, pane: 1.5, nv: 2, line: 0.0118 } : { band: 0.07, out: 0.05, l: L(rgb(150, 172, 190)), col: blue, pane: 1.35, nv: 2, line: 0.0118 });
    k.detail(() => { const n = Math.max(1, Math.round(f.len / (bay ? 1.5 : 1.35))); for (const u of every(0, f.len, n).slice(1, -1)) f.box('metal', u - 0.02, u + 0.02, base, roof, 0, 0.06, L(rgb(110, 130, 148))); });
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
  roofTop(k, ring, top, roof + 2.6, 51, { gear: 7, rail: true, out: 0.24, col: rgb(150, 156, 160) }), mast(k, [4246, 16], roof + 7.2, 6), mast(k, [4256, 30], roof + 7.2, 5, true);
  // before the long front: a canopy, then the terrace of the arcade below: walls of rusted steel with its name, steps, cones of yew, beds
  const rust = L(rgb(98, 58, 44), 2, 0), pv = L(rgb(146, 144, 138), 1.2, 0), D0 = (4.5 * f.len) / 9;
  f.box('metal', D0 - 2.9, D0 + 2.9, 3.6, 3.9, -0.8, 2.4, L(rgb(170, 174, 176), 1.4, 0), true), f.letters('seoulstn_hosp', D0, 3.97, 0.48, { col: rgb(70, 78, 92), d: 2.1, t: 0.08, day: 0.04, night: 0.9 });
  f.box('metal', 3, 19, 0, 1.5, 6.8, 7.1, rust, true), f.box('metal', 3, 3.3, 0, 1.5, 3.4, 6.8, rust, true), f.letters('seoulstn_arcade' as any, 14.6, 0.72, 0.42, { col: rgb(206, 206, 200), d: 7.11, t: 0.05, day: 0.08, night: 1 });
  k.detail(() => {
    for (const u of [-1.9, 0, 1.9]) f.box('lamp', D0 + u - 0.13, D0 + u + 0.13, 3.57, 3.6, 0.8, 1.06, { col: rgb(255, 234, 200) }, true);
    k.quad('conc', f.at(3.3, 1.3, 6.8), f.at(19, 1.3, 6.8), f.at(19, 1.3, 5.4), f.at(3.3, 1.3, 5.4), L(rgb(70, 56, 44))), f.box('stone', 3.3, 19, 0, 1.4, 5.1, 5.4, pv, true);
    for (const [i, u] of [4.6, 7.4, 10.2, 13, 15.8, 18].entries()) { const p = f.xz(u, 6.1); for (let j = 0; j < 5; j++) k.shrub(p[0], 1.2 + j * 0.42, p[1], 0.62 - j * 0.11, 800 + i * 7 + j); }
    for (let i = 0; i < 4; i++) f.box('stone', 19.4, 24, 0, 0.12 * (4 - i), 3.2, 4 + i * 0.36, pv, true);
    for (const u of [19.5, 23.9]) k.bar('metal', f.at(u, 1.45, 3.4), f.at(u, 0.95, 5.3), 0.05, 0.05, L(rgb(178, 182, 184))), f.box('metal', u - 0.02, u + 0.02, 0.4, 1.45, 3.4, 3.44, L(rgb(178, 182, 184)));
    for (const [u, s] of [[27, 3], [36, 7]]) { const p = f.xz(u, 6.2); tree(k, p[0], 0.3, p[1], 6.4, s, 1.6); }
  });
  kerb(k, f, 0, f.len, 97, { beds: [[25.5, 31], [32.5, 38.5]], d: 5.9, l: pv }), bench(k, f, 26, 28, 5), bench(k, f, 33.5, 35.5, 5), ashtray(k, ...f.at(25, 0, 2)), racks(k, f, 40, 2, 4), camera(k, f, 1, 4.8, 0.1), camera(k, f, f.len - 1, 4.8, 0.1, -0.6);
  f.letters('seoulstn_hosp', 24.6, roof + 1.05, 2.2, { col: rgb(84, 92, 104), side: rgb(60, 66, 76), d: 0.36, t: 0.2, night: 0.9, day: 0.02 });
}

/** 한강대로 392: pale precast folded like a screen, a window strip under every sill, two steps back near the top. */
export function folded(k: Kit) {
  const ring: V2[] = [[4226.85, 428.25], [4226.9, 422.3], [4240.95, 408.05], [4242.15, 408.15], [4244.5, 405.6], [4250.7, 405.65], [4253.2, 407.95], [4254.35, 407.85], [4256, 409.5], [4258.35, 409], [4267.5, 417.2], [4268.65, 418.7], [4268.4, 429.7], [4267.25, 431.25], [4230.75, 431.1]];
  const stone = L(rgb(178, 174, 165), 1.25, 0.72), FH = 3.75, base = 6, glass = rgb(78, 84, 88);
  const tier = (r: V2[], y0: number, n: number) => {
    const t = toothed(r, 2.7, 0.55);
    // (the sills as rings of their own, mitred at every fold, so that no corner gapes; posts stand out of the glass low down only)
    const o = k.faces(inset(t, -0.2));
    k.faces(t).forEach((f, q) => {
      const g = o[q], P = (p: V2, y: number): V3 => [p[0], y, p[1]], nu = Math.max(1, Math.round(f.len / 1.35));
      for (let i = 0; i < n; i++) {
        const y = y0 + i * FH, e = y + 2.35;
        g.rect('stone', 0, g.len, y, e, 0, stone), k.quad('stone', P(g.a, e), P(g.b, e), P(f.b, e), P(f.a, e), stone), k.quad('stone', P(f.a, y), P(f.b, y), P(g.b, y), P(g.a, y), stone);
        f.glass(0, f.len, e, y + FH, 0, { nu, nv: 1, col: glass, line: y < 22 ? 0.03 : 0.0118, use: 0 });
      }
      g.rect('stone', 0, g.len, y0 + n * FH, y0 + n * FH + 1.7, 0, stone);
      // a groove under the coping of each sill, and small vents of white metal strewn over them
      k.detail(() => { for (let i = 0; i < n; i++) { const y = y0 + i * FH; g.rect('metal', 0, g.len, y + 2.02, y + 2.08, 0.01, L(rgb(96, 94, 90))); if ((i * 13 + q * 7) % 17 === 0 && g.len > 1.2) g.box('metal', g.len * 0.3, g.len * 0.3 + 0.7, y + 1.2, y + 1.5, 0, 0.06, L(rgb(64, 64, 64), 0, 0.08)); } });
    });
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
    if (g.len > 5) front(k, g, 0, g.len, 0, 4.6, Math.max(1, Math.round(g.len / 5)), 1.0, stone, ['lobby', 'lobby', 'office', 'cafe', 'lobby', 'bank'], 0, { d: -0.8, door: [0] });
    else g.rect('stone', 0, g.len, 0, 4.6, 0, stone);
    g.box('stone', 0, g.len, 4.6, base, -1, 0.3, stone);
  }
  roofPlant(k, 4248, 420, y2 + 2 * FH + 0.5, 9, 6, 2.6, 0, 7), mast(k, [4246, 424], y2 + 2 * FH + 3, 7), mast(k, [4252, 417], y2 + 2 * FH + 3, 4, true);
  for (const [r, y] of [[ring, y1], [two, y2], [three, y2 + 2 * FH]] as const) for (const g of k.faces(r)) if (g.len > 6) rail(g, 0.8, g.len - 0.8, y + 0.6, -1.4, 1.7, L(STEEL), 3);
  // the street: the south-west front's canopy and name, beds with dense pines as along this avenue, posts, seats
  { const g = k.faces(ring).filter((q) => q.len > 12 && q.n[0] < 0.2).sort((p, q) => p.n[0] - q.n[0])[0], st = L(rgb(140, 137, 130), 1.2, 0), c = g.len / 2;
    g.box('metal', c - 2.4, c + 2.4, 3.3, 3.55, -0.6, 2, L(rgb(120, 118, 112), 1.3, 0), true), g.letters('seoulstn_gate', c, 3.62, 0.5, { col: rgb(206, 206, 198), d: 1.7, t: 0.08, day: 0.08, night: 1.1 }), door(k, g, c - 0.9, c + 0.9, 0, 2.5, -0.78, { leaves: 2, col: DARK });
    k.detail(() => { for (const u of [-1.5, 0, 1.5]) g.box('lamp', c + u - 0.1, c + u + 0.1, 3.27, 3.3, 0.5, 0.7, { col: rgb(255, 232, 196) }, true); for (const [u, h, q] of [[2.4, 7.4, 71], [g.len - 3, 7.8, 74]]) { const p = g.xz(u, 1.6); k.pine(p[0], 0.3, p[1], h, q); } });
    kerb(k, g, 0, g.len, 99, { beds: [[0.6, c - 3], [c + 3, g.len - 0.6]], d: 1.3, l: st }), sconce(k, g, c - 2.8, 2.9, { w: 0.08, up: true }), sconce(k, g, c + 2.8, 2.9, { w: 0.08, up: true }), camera(k, g, 0.6, 4.2), ashtray(k, ...g.at(c - 2.7, 0, 1)); }
  for (const g of k.faces(ring)) if (g.len > 12 && g.n[1] > 0.9) { bench(k, g, 6, 8, 1.4), racks(k, g, 20, 1.2, 4), condenserUnit(g, 30, 0.1), condenserUnit(g, 31.2, 0.1), pipe(k, g, g.len - 0.4, 0, 6, { d: 0.05 }); }
  const w = new Face(k, two[1], two[2]);
  w.letters('seoulstn_gate', w.len / 2, y2 - 2.0, 1.9, { col: rgb(60, 118, 84), d: 0.3, t: 0.2, night: 0.9 });
}
