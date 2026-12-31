// 영등포·문래·당산·대림: the mall behind the department store, its hotel, its two office towers and the cinema block.
// All of it is one outline on the map; the parts were laid out by the architects' site plan fitted to that outline (2 to 8 m) and
// measured on their photograph from the crossing (docs/districts/ydp.md).
import { Face, inset, rgb, rng, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { plant } from '../../station';
import { fitOut } from '../../trades';
import { banner, cloud, DARK, flecks, L, lightbox, louvres, ROOF, run, STEEL } from './parts';

const STONE = rgb(128, 119, 114), S = L(STONE, 1.6, 0.8, 2), IN = L(shade(STONE, 0.55)), PANE = rgb(86, 102, 100);
/** Middle of the glass drum and how far out its glass stands. */
const DRUM: V2 = [-1953.9, 4406.6], RD = 16.7;

/**
 * Six storeys of brown-grey granite along the forecourt, open at the foot; upright strips of green glass and blind panels, narrow
 * slits between them. A glass hall lies between the first two blocks and a round one, 28 m high, before the third; over that a
 * folded metal roof rises to the west above a set-back storey of glass.
 */
export function mallPodium(k: Kit) {
  const H = 22.9, foot = 4.6;
  const P: V2[] = [[-1824.9, 4360.35], [-1839.25, 4365.75], [-1837.15, 4370.15], [-1850.65, 4375.65], [-1854, 4367.65], [-1895.6, 4384.1], [-1922.1, 4394.8], [-1938.9, 4405.05]];
  const Q: V2[] = [[-1968.8, 4392.05], [-1972.6, 4378.5], [-2022.75, 4367.35], [-2024.9, 4392.55], [-2026.1, 4392.4], [-2030, 4437.1]];
  const back: V2[] = [[-1972.8, 4444.3], [-1969.9, 4474.2], [-1927.9, 4478.6], [-1927.55, 4484.8], [-1822.95, 4442.9], [-1823.4, 4441.65], [-1821.85, 4440.75], [-1825.9, 4429.9], [-1828.15, 4430.7], [-1830.2, 4424.95], [-1816.15, 4419.6], [-1816.7, 4417.9], [-1803.35, 4412.45]];
  const slim = { nu: 1, nv: 3, col: rgb(56, 70, 70), line: 0.04, dark: true, use: 0 };
  /** A block of stone from the foot up: strips of windows [u0, u1], slits [u, y], louvred fields. */
  const block = (f: Face, u0: number, u1: number, y1: number, strips: V2[], slits: V2[], o: { y0?: number; shops?: boolean; plain?: boolean } = {}) => {
    const y0 = o.y0 ?? foot, H1: Hole[] = strips.map(([a, b]) => ({ u0: a, u1: b, y0: 5.4, y1: y1 - 0.6 })), H2: Hole[] = slits.map(([u, y]) => ({ u0: u, u1: u + 0.85, y0: y, y1: y + 3.9 }));
    f.wall('stone', u0, u1, y0, y1, [...H1, ...H2], S);
    for (const h of H2) f.reveal('stone', h, 0.3, IN), f.glass(h.u0, h.u1, h.y0, h.y1, -0.3, slim);
    for (const h of H1) {
      // a chequer of glass and blind panel, half a storey each
      const n = Math.max(2, Math.round((h.u1 - h.u0) / 1.05)), w = (h.u1 - h.u0) / n, m = 5, s = (h.y1 - h.y0) / m;
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.12, { nu: n, nv: m * 2, col: PANE, line: 0.04, dark: false, use: 2 });
      f.reveal('stone', h, 0.12, IN);
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if ((i * 2 + j * 3 + Math.round(h.u0)) % 6 === 0 || j === m - 1) f.rect('metal', h.u0 + i * w + 0.05, h.u0 + (i + 1) * w - 0.05, h.y0 + (j + 0.5) * s, h.y0 + (j + 1) * s - 0.05, -0.1, L(rgb(150, 143, 134), 0.16, 0));
      k.detail(() => { for (let i = 0; i <= n; i++) f.box('metal', h.u0 + i * w - 0.03, h.u0 + i * w + 0.03, h.y0, h.y1, -0.12, 0.02, L(rgb(150, 152, 150))); });
    }
    if (o.shops !== false) {
      const g = f.part(u0, u1, -1.6);
      // (round the corners: glazing only, no rooms built behind)
      if (o.plain) g.glass(0, g.len, 0.5, 4, 0, { nu: Math.round(g.len / 1.5), nv: 1, col: rgb(74, 86, 86), line: 0.04, dark: true, use: 2 }), g.rect('stone', 0, g.len, 0, 0.5, 0.02, L(shade(STONE, 0.6), 1.2, 0));
      else fitOut(k, g, 0, g.len, 0.1, 4, 0, ['cafe', 'beauty', 'clothes', 'cafe', 'lobby', 'bakery'], Math.round(u0 + y1));
      k.quad('metal', f.at(u0, foot, -1.7), f.at(u1, foot, -1.7), f.at(u1, foot, 0), f.at(u0, foot, 0), L(rgb(182, 178, 170)));
      g.rect('metal', 0, g.len, 4, foot, 0.02, L(DARK));
      for (let u = 0.3; u < g.len; u += 7.4) f.box('stone', u0 + u, u0 + u + 0.8, 0, foot, -1.6, -0.1, L(shade(STONE, 0.85), 1.2, 0.8));
    }
  };
  // from the department store west: a blind block with louvres, the glass hall, the hotel's block
  const first = run(k, [P[0], P[1]])[0];
  first.wall('stone', 0, first.len, foot + 1.9, 24.6, [], S);
  first.rect('stone', 0, first.len, 4.2, foot + 1.9, 0, S);
  for (const [u, y] of [[4.0, 16.6], [12, 16.6], [9.1, 11.8], [6.4, 6.8], [12.2, 7]] as V2[]) { const h = { u0: u, u1: u + 0.8, y0: y, y1: y + 4.6 }; first.box('metal', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.06, h.y1 + 0.06, 0, 0.03, L(shade(STONE, 0.5))); first.glass(h.u0, h.u1, h.y0, h.y1, 0.04, slim); }
  k.detail(() => louvres(first, 7.4, 12, 8.2, 10.2, 0.02, 0.2, L(rgb(140, 138, 134)), 0.12, 0.08));
  {
    const g = first.part(0, first.len, -1.2);
    g.rect('brick', 9, g.len, 0, 4.2, 0, L(rgb(112, 76, 60)));
    fitOut(k, g, 0, 9, 0.1, 3.9, 0, ['beauty', 'shoes'], 8);
    k.quad('metal', first.at(0, 4.2, -1.3), first.at(first.len, 4.2, -1.3), first.at(first.len, 4.2, 0), first.at(0, 4.2, 0), L(rgb(182, 178, 170)));
  }
  for (const [a, b] of [[P[1], P[2]], [P[3], P[4]]]) { const f = new Face(k, a, b); f.rect('stone', 0, f.len, 0, H, 0, S); }
  {
    const f = run(k, [P[2], P[3]])[0], floors = 5;
    f.glass(0, f.len, 0.1, 4.4, -3.4, { nu: 10, nv: 1, col: rgb(84, 96, 94), line: 0.04, dark: false, use: 3 });
    for (let j = 0; j < floors; j++) {
      const y = 5 + j * 3.55;
      f.box('inn', 0, f.len, y - 0.5, y, -7, -3.4, { col: rgb(226, 220, 204), aux: [0.3, 3.5, 0.6] });
      f.rect('inn', 0, f.len, y, y + 3.05, -7, { col: rgb(116, 104, 86), aux: [0.12, 7, 0.7] });
      for (let i = 0; i < 4; i++) f.rect('inn', i * 3.6 + 0.4, i * 3.6 + 3.2, y + 0.05, y + 2.5, -6.9, { col: [rgb(206, 190, 158), rgb(84, 92, 96), rgb(214, 212, 204), rgb(140, 118, 98)][(i * 3 + j) % 4], aux: [0.3, 7, 0.7] });
      k.detail(() => {
        f.box('inn', 0, f.len, y + 0.95, y + 1, -3.45, -3.4, { col: rgb(210, 214, 212), aux: [0.1, 3.4, 0.6] });
        // moving stairs climbing one way and the other
        if (j < floors - 1) k.bar('inn', f.at(j % 2 ? 11.5 : 2.5, y - 0.2, -3), f.at(j % 2 ? 2.5 : 11.5, y + 3.3, -3), 1.1, 0.5, { col: rgb(196, 192, 180), aux: [0.2, 3, 0.6] });
      });
    }
    f.pane(0, f.len, 0.1, H, -0.06, 0.1, 1);
    k.detail(() => {
      for (let u = 0; u <= f.len + 0.1; u += f.len / 8) f.box('metal', u - 0.05, u + 0.05, 0, H, -0.2, 0.02, L(rgb(206, 208, 206)));
      for (let y = 5; y < H; y += 1.8) f.box('metal', 0, f.len, y - 0.03, y + 0.03, -0.18, 0.03, L(rgb(206, 208, 206)));
    });
    f.box('metal', 1, f.len - 1, 3.3, 3.6, -0.2, 2.4, L(rgb(178, 180, 180)), true);
    cloud(k, f, f.len / 2, 7, 11, 3.2, 0.3, 5);
    f.letters('ydp_mall', f.len / 2, 4.1, 0.8, { col: rgb(232, 232, 226), side: rgb(90, 92, 96), d: 0.5, day: 0.16, night: 1.2 });
    f.box('metal', 0, f.len, H, H + 0.4, -0.3, 0.1, L(STEEL));
  }
  const [A, B, C] = run(k, [P[4], P[5], P[6], P[7]]);
  block(A, 0, A.len, H, [[5.2, 9.3], [14.1, 16.2]], [[1.6, 15.6], [3.2, 9.4], [11, 6.2], [12.2, 13], [19, 9], [39.8, 15], [40.8, 7.4]]);
  block(B, 0, B.len, H, [[8, 12.2], [15.2, 17.2], [24, 27]], [[2, 15], [4.4, 7], [13.4, 9.4], [20.4, 14.6], [22, 6.6]]);
  block(C, 0, C.len, H, [[2.4, 4.6]], [[8, 15], [15.6, 8]], { plain: true });
  banner(C, 'ydp_d2', 10, 14, 7.4, 17, 0.2);
  // the round hall
  const n = 40, ang = (i: number) => (i / n) * Math.PI * 2, R = (r: number, i: number): V2 => [DRUM[0] + Math.cos(ang(i)) * r, DRUM[1] + Math.sin(ang(i)) * r], top = 28.2, white = L(rgb(206, 208, 208));
  for (let i = 0; i < n; i++) {
    const a = R(RD, i + 1), b = R(RD, i), f = new Face(k, a, b), out = b[1] < 4405 && b[0] > -1970, y0 = out ? 0.1 : H - 2;
    if (out) {
      const g = new Face(k, R(RD - 3.6, i + 1), R(RD - 3.6, i));
      g.glass(0, g.len, 0.1, 4.3, 0, { nu: 2, nv: 1, col: rgb(84, 96, 94), line: 0.04, dark: false, use: 3 });
      for (let j = 0; j < 5; j++) {
        const y = 5.2 + j * 4.3;
        g.rect('inn', 0, g.len, y - 0.9, y + 0.1, 0.1, { col: rgb(232, 230, 222), aux: [0.4, 3.5, 0.6] });
        g.rect('inn', 0, g.len, y + 0.1, y + 3.4, -1.6, { col: [rgb(150, 134, 108), rgb(92, 98, 100), rgb(196, 188, 170), rgb(120, 84, 66)][(i * 3 + j * 5) % 4], aux: [0.2, 5, 0.6] });
      }
      f.pane(0, f.len, y0, top, 0, 0.14, 1.2);
    } else f.glass(0, f.len, y0, top, 0, { nu: 2, nv: 4, col: rgb(120, 140, 138), line: 0.05, dark: false, use: 3 });
    f.box('metal', -0.05, 0.08, y0, top, -0.1, 0.12, white);
    f.box('metal', 0, f.len, top - 0.35, top + 0.25, -0.4, 0.3, white);
    if (out) k.detail(() => { for (let y = 1.6; y < top; y += 1.7) f.box('metal', 0, f.len, y, y + 0.1, 0.16, 0.34, white); });
    // its roof: a shallow cone of glass on white ribs
    const c: V3 = [DRUM[0], top + 3, DRUM[1]], p: V3 = [b[0], top, b[1]], q: V3 = [a[0], top, a[1]];
    k.tri('glass', q, p, c, { col: rgb(130, 152, 158), aux: [0.02, 0.02, 3] }, [[i * 2, 0], [i * 2 + 2, 0], [i * 2 + 1, 6]]);
    if (i % 2 === 0) k.bar('metal', [b[0], top + 0.1, b[1]], [c[0], c[1] + 0.1, c[2]], 0.22, 0.3, white);
  }
  {
    // doors to the forecourt under a flat canopy, the lit squares over them
    const f = new Face(k, R(RD + 0.3, 31.6), R(RD + 0.3, 27.4));
    f.box('metal', -0.6, f.len + 0.6, 4.2, 4.6, -0.6, 3.2, L(rgb(178, 180, 180)), true);
    cloud(k, f, f.len / 2, 7.4, 9.5, 3, 0.8, 6);
    f.letters('ydp_mall', f.len / 2, 4.9, 0.75, { col: rgb(232, 232, 226), side: rgb(90, 92, 96), d: 2.6, day: 0.16, night: 1.2 });
  }
  // the third block: windows in a field, posters, and the roof that folds upward
  const W = run(k, Q), hw = 20.8;
  block(W[0], 0, W[0].len, hw, [], [[3, 13], [8.6, 7]], { plain: true });
  const w1 = W[1], field: Hole[] = [];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if ((i * 3 + j * 5) % 7) field.push({ u0: 5.4 + i * 1.75, u1: 6.7 + i * 1.75, y0: 5.8 + j * 3.2, y1: 8 + j * 3.2 });
  w1.wall('stone', 0, w1.len, foot, hw, field, S);
  for (const h of field) w1.reveal('stone', h, 0.2, IN), w1.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 1, nv: 2, col: PANE, line: 0.05, dark: true, use: 0 });
  for (const [u, y] of [[2.4, 14], [22.8, 14.8], [25.4, 8], [28, 13], [30, 6.4], [38, 14.6], [40.4, 7]] as V2[]) w1.box('metal', u - 0.06, u + 0.86, y - 0.06, y + 3.96, 0, 0.03, L(shade(STONE, 0.5))), w1.glass(u, u + 0.8, y, y + 3.9, 0.04, slim);
  banner(w1, 'ydp_d2', 32.4, 36.8, 6.6, 17.2, 0.25);
  banner(w1, 'ydp_d1', 42, 49.4, 6.4, 17.2, 0.25);
  {
    const g = w1.part(0.5, w1.len - 0.5, -2);
    fitOut(k, g, 0, g.len, 0.1, 4.1, 0, ['cafe', 'lobby', 'bakery', 'cafe', 'clothes'], 17);
    g.rect('metal', 0, g.len, 4.1, foot, 0.02, L(DARK));
    k.quad('metal', w1.at(0, foot, -2.1), w1.at(w1.len, foot, -2.1), w1.at(w1.len, foot, 0), w1.at(0, foot, 0), L(rgb(182, 178, 170)));
    for (let u = 0.4; u < w1.len; u += 8.2) w1.box('stone', u, u + 0.8, 0, foot, -2, -0.1, L(shade(STONE, 0.85), 1.2, 0.8));
    for (const u of [4, 12.5, 21, 29.5]) lightbox(g, u, u + 4.4, 4.12, 4.55, 0.05, 0.2, [rgb(196, 188, 170), rgb(92, 60, 48), rgb(70, 92, 84), rgb(168, 150, 120)][Math.round(u / 8.5) % 4]);
  }
  block(W[2], 0, W[2].len, hw, [[10, 13]], [[4, 14], [18, 7]], { plain: true });
  block(W[4], 0, W[4].len, hw, [[8, 12], [30, 34]], [[4, 14], [18, 7], [24, 13]], { shops: false });
  W[4].rect('stone', 0, W[4].len, 0, foot, 0, S), W[3].rect('stone', 0, W[3].len, 0, hw, 0, S);
  k.cap('conc', [Q[0], Q[1], Q[2], Q[3], Q[5], back[0], [-1972, 4420]], hw, ROOF);
  {
    // set-back storey and folded roof
    const f = w1.part(1.5, w1.len - 1, -2.6), m = f.len, deep = 20, E: V2[] = [[-2, 25.8], [11, 27.6], [30, 32.4], [m + 3, 33.6]], ht = (u: number) => { for (let i = 1; i < E.length; i++) if (u <= E[i][0]) { const [a, b] = [E[i - 1], E[i]]; return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]); } return E[3][1]; };
    for (let i = 0; i < 12; i++) {
      const a = (i * m) / 12, b = ((i + 1) * m) / 12, y = Math.min(ht(a), ht(b)) - 0.5;
      f.glass(a, b, hw, y, 0, { nu: 3, nv: 3, col: rgb(128, 146, 142), line: 0.05, dark: false, use: 2 });
      f.plate('metal', [[a, y], [b, y], [b, ht(b) - 0.3], [a, ht(a) - 0.3]], -0.05, 0.02, L(rgb(150, 150, 148)));
    }
    for (let i = 1; i < E.length; i++) {
      const [a, b] = [E[i - 1], E[i]], q = (p: V2, d: number, e = 0): V3 => f.at(p[0], p[1] - (d < 0 ? 3.4 : 0) + e, d < 0 ? -deep : 3.2), c = L(rgb(150, 150, 152), 1.2, 0), u = L(rgb(116, 112, 108));
      k.quad('metal', q(a, 1), q(b, 1), q(b, -1), q(a, -1), c);
      k.quad('metal', q(a, -1, -0.45), q(b, -1, -0.45), q(b, 1, -0.45), q(a, 1, -0.45), u);
      k.quad('metal', q(a, 1, -0.45), q(b, 1, -0.45), q(b, 1), q(a, 1), c);
    }
    for (const [u, o] of [[0, 0], [m, 1]]) {
      const g = o ? new Face(k, f.xz(u), f.xz(u, -deep)) : new Face(k, f.xz(u, -deep), f.xz(u)), y = ht(u);
      g.plate('glass', o ? [[0, hw], [g.len, hw], [g.len, y - 3.8], [0, y - 0.4]] : [[0, hw], [g.len, hw], [g.len, y - 0.4], [0, y - 3.8]], -0.02, 0, L(rgb(120, 138, 134), 0.02, 0.02, 2));
    }
  }
  // behind: paler stone, few openings, a garden on the roof
  const RB = run(k, [Q[5], ...back]), pale = L(rgb(170, 164, 156), 1.6, 0.8, 2);
  for (const f of RB) {
    f.rect('stone', 0, f.len, 0, f.len > 60 ? 18 : H, 0, f.len > 60 ? pale : S);
    if (f.len > 30) flecks(k, f, 1, f.len - 1, 5, 17, 31 + Math.round(f.len), { du: 5, dy: 4.2, w: 0.8, h: 3, cols: [rgb(66, 74, 74)] });
  }
  {
    // the long hall over the lane (roof garden, slanting posts: photographs of 2009)
    const f = RB.find((q) => q.len > 60)!;
    f.box('metal', 3, f.len - 4, 24.4, 25.2, -16, 0.6, L(rgb(196, 196, 192)), true);
    f.glass(4, f.len - 5, 18, 24.4, -1.2, { nu: 44, nv: 2, col: rgb(120, 134, 132), line: 0.05, dark: false, use: 2 });
    for (const [a, b] of [[4, 1], [f.len - 5, 0]]) { const g = b ? new Face(k, f.xz(a, -15), f.xz(a, -1.2)) : new Face(k, f.xz(a, -1.2), f.xz(a, -15)); g.rect('stone', 0, g.len, 18, 24.4, 0, pale); }
    f.box('stone', 4, f.len - 5, 18, 24.4, -15, -14.9, pale);
    k.detail(() => { for (let u = 8; u < f.len - 8; u += 8) for (const s of [-2.4, 2.4]) k.bar('metal', f.at(u, 18, -0.4), f.at(u + s, 24.4, -0.4), 0.3, 0.3, L(rgb(206, 206, 202))); });
    f.letters('ydp_hall', 16, 20.4, 1.5, { col: rgb(224, 222, 214), side: rgb(110, 110, 108), day: 0.14, night: 1, d: 0 });
  }
  k.cap('conc', [P[0], P[1], P[2], P[3], P[4], P[5], P[6], P[7], [-1955, 4423], back[0], back[1], back[2], back[3], back[4], back[5], back[6], back[7], back[8], back[9], back[10], back[11], back[12]], 18, ROOF);
  k.cap('conc', [P[4], P[5], P[6], P[7], [-1942, 4421], [-1922, 4416], [-1888, 4402], [-1846, 4387]], H, ROOF);
  for (const f of run(k, [[-1942, 4421], [-1922, 4416], [-1888, 4402], [-1846, 4387], P[4]])) f.rect('stone', 0, f.len, 18, H, 0, S);
  k.cap('conc', [P[0], P[1], P[2], P[3], [-1846, 4387], [-1816, 4378]], 24.6, ROOF);
  for (const f of run(k, [P[3], [-1846, 4387], [-1816, 4378], P[0]])) f.rect('stone', 0, f.len, 18, 24.6, 0, S);
  // on the forecourt: four stair heads of pale stone leaning the same way, small glass tents at the corner
  for (const r of [[[-1920.1, 4372.9], [-1921.3, 4381.45], [-1925.55, 4381.05], [-1924.35, 4372.55]], [[-1910.9, 4374.55], [-1911.85, 4382.75], [-1915.2, 4382.45], [-1914.2, 4374.25]], [[-1915.2, 4374.05], [-1916.05, 4382], [-1919.35, 4381.65], [-1918.5, 4373.7]], [[-1906.7, 4375.15], [-1907.75, 4383.15], [-1911.35, 4382.65], [-1910.3, 4374.65]], [[-1908.75, 4365.05], [-1909.4, 4371.85], [-1913.8, 4371.45], [-1913.2, 4364.65]]] as V2[][]) {
    const [a, b, c, d] = r, y = (p: V2) => (p === a || p === d ? 1.3 : 3.2), v = (p: V2, h = y(p)): V3 => [p[0], h, p[1]], pl = L(rgb(188, 186, 180), 1.4, 0.7);
    k.quad('stone', v(d), v(c), v(b), v(a), pl);
    for (const [p, q] of [[a, d], [d, c], [b, a]]) k.quad('stone', v(p, 0), v(q, 0), v(q), v(p), pl);
    const g = new Face(k, c, b);
    g.glass(0.15, g.len - 0.15, 0.1, 3, 0.01, { nu: 3, nv: 1, col: rgb(84, 96, 96), line: 0.05, dark: false, use: 3 });
    g.box('stone', 0, g.len, 3, 3.2, -0.1, 0.05, pl);
    for (const u of [0, g.len - 0.15]) g.box('stone', u, u + 0.15, 0, 3, -0.1, 0.05, pl);
  }
  for (const r of [[[-2023.55, 4376.75], [-2023.8, 4379.55], [-2029.55, 4378.75], [-2029.3, 4376]], [[-2023.25, 4373.15], [-2023.5, 4376.2], [-2029.2, 4375.55], [-2028.85, 4372.5]], [[-2022.9, 4369.05], [-2028.45, 4368.4], [-2028.2, 4365.6], [-2022.65, 4366.25]], [[-2022.95, 4369.6], [-2023.2, 4372.55], [-2028.85, 4371.9], [-2028.6, 4368.95]], [[-2020.95, 4359.95], [-2021.6, 4365.35], [-2027.95, 4364.6], [-2027.3, 4359.15]], [[-2022.85, 4356.45], [-2023.05, 4359], [-2027.75, 4358.5], [-2027.55, 4355.95]]] as V2[][]) {
    const F = k.faces(r), o = [...F].sort((p, q) => p.len - q.len)[0];
    for (const f of F) f.glass(0, f.len, 0, 2.3, 0, { nu: Math.max(2, Math.round(f.len / 1.2)), nv: 1, col: rgb(150, 164, 162), line: 0.05, dark: false, use: 3 }), f.box('metal', 0, f.len, 2.25, 2.4, -0.1, 0.12, white);
    const h = o.at(o.len / 2, 3.3, 0), L0 = F.find((f) => f.len > o.len * 1.5) ?? F[1], e: V3 = [h[0] - o.n[0] * L0.len, 3.3, h[2] - o.n[1] * L0.len], q = (u: number, d: number): V3 => o.at(u, 2.4, d);
    k.quad('metal', q(0, -L0.len), q(0, 0), h, e, L(rgb(196, 198, 196))), k.quad('metal', q(o.len, 0), q(o.len, -L0.len), e, h, L(rgb(196, 198, 196)));
    k.tri('metal', q(0, 0), q(o.len, 0), h, L(rgb(176, 178, 176))), k.tri('metal', q(o.len, -L0.len), q(0, -L0.len), e, L(rgb(176, 178, 176)));
  }
  // pines on the first block, a dark house of machines behind them
  k.block('metal', [[-1838, 4372], [-1851, 4377.4], [-1846.5, 4387], [-1833.6, 4382]], H, 31, L(rgb(108, 110, 112), 1.5, 2.6), false, ROOF);
  k.detail(() => {
    const Z = rng(77);
    for (let i = 0; i < 16; i++) {
      const p = first.xz(1 + (i % 8) * 1.75, -1.6 - Math.floor(i / 8) * 2.4), h = 2.6 + Z() * 1.6;
      k.tube('conc', p[0], p[1], 0.1, 24.6, 24.6 + h, L(rgb(96, 70, 54)), 6);
      k.shrub(p[0], 24.4 + h * 0.75, p[1], 1.5, 500 + i);
    }
    for (let i = 0; i < 26; i++) { k.shrub(-1838 - i * 3.1, 18, 4432 + i * 1.18 + (i % 3) * 3, 1.2, 640 + i); }
  });
}

/**
 * The hotel over it: a bent slab of pale green glass and white-curtained windows, a thin dark ledge at every floor, thirteen
 * storeys to the east and sixteen or so to the west, stood on white posts over an open floor. A shaft of glass comes down its front
 * to the drive and ends in a curved canopy; above it a hole two storeys high.
 */
export function mallHotel(k: Kit) {
  const y0 = 27, fh = 3.33, A: V2 = [-1854.1, 4365.9], B: V2 = [-1895.6, 4383.3], C: V2 = [-1933.6, 4407.4], N = 17.2;
  const f1 = new Face(k, A, B), f2 = new Face(k, B, C), a2 = f1.xz(0, -N), c2 = f2.xz(f2.len, -N), b2: V2 = [-1887.6, 4398.4];
  const cut = 24, low = y0 + 10 * fh, high = y0 + 13 * fh, P = f1.xz(cut), P2 = f1.xz(cut, -N);
  const frit = rgb(146, 166, 158), win = rgb(140, 150, 150), dark = L(rgb(60, 66, 68));
  const skin = (f: Face, u0: number, u1: number, from: number, to: number, hole?: Hole) => {
    for (let y = from, i = 0; y < to - 0.1; y += fh, i++)
      for (const [a, b] of hole && y + 1 > hole.y0 && y + 1 < hole.y1 ? [[u0, hole.u0], [hole.u1, u1]] : [[u0, u1]]) {
        const n = Math.max(1, Math.round((b - a) / 1.5));
        f.glass(a, b, y, y + 1.15, 0, { nu: n, nv: 1, col: frit, line: 0.025, dark: false, use: -1 });
        f.glass(a, b, y + 1.15, y + fh, 0, { nu: n, nv: 1, col: win, line: 0.03, dark: false, use: 1 });
        f.box('metal', a, b, y - 0.07, y + 0.07, -0.05, 0.24, dark);
        k.detail(() => {
          const Z = rng(Math.round(a * 13 + y * 7 + f.a[0]));
          // white curtains drawn part of the way, a sash here and there
          for (let j = 0; j < n; j++) if (Z() < 0.42) { const w = (b - a) / n; f.rect('metal', a + j * w + 0.08, a + (j + (Z() < 0.5 ? 0.55 : 0.95)) * w, y + 1.25, y + fh - 0.12, 0.012, L(rgb(188, 196, 190))); }
        });
      }
  };
  const hole: Hole = { u0: 23.6, u1: 36.4, y0: y0 + 5.42 * fh, y1: y0 + 8 * fh };
  skin(f1, 0, cut, y0, low, hole);
  skin(f1, cut, f1.len, y0, high, { ...hole, u0: cut });
  skin(f2, 0, f2.len, y0, high);
  const g2 = new Face(k, b2, a2), g1 = new Face(k, c2, b2), e = new Face(k, a2, A), w = new Face(k, C, c2), step = new Face(k, P2, P);
  const uP = Math.max(0, g2.len - cut);
  skin(g1, 0, g1.len, y0, high), skin(g2, 0, uP, y0, high), skin(g2, uP, g2.len, y0, low), skin(e, 0, e.len, y0, low), skin(w, 0, w.len, y0, high), skin(step, 0, step.len, low, high);
  // the hole through the front, one white post in it
  k.quad('metal', f1.at(cut, hole.y1, -6), f1.at(hole.u1, hole.y1, -6), f1.at(hole.u1, hole.y1, 0), f1.at(cut, hole.y1, 0), L(rgb(90, 96, 96)));
  f1.glass(cut, hole.u1, hole.y0, hole.y1, -6, { nu: 8, nv: 4, col: rgb(70, 84, 84), line: 0.05, dark: true, use: 1 });
  for (const [u, s] of [[cut, 1], [hole.u1, -1]]) { const q = s > 0 ? new Face(k, f1.xz(u), f1.xz(u, -6)) : new Face(k, f1.xz(u, -6), f1.xz(u)); q.rect('metal', 0, 6, hole.y0, hole.y1, 0, L(rgb(108, 116, 114), 1.5, 1.6)); }
  k.cap('metal', [f1.xz(cut), f1.xz(hole.u1), f1.xz(hole.u1, -6), f1.xz(cut, -6)], hole.y0 + 0.05, L(rgb(140, 140, 136)));
  { const p = f1.xz(28.4, -0.8); k.tube('conc', p[0], p[1], 0.55, hole.y0, hole.y1, L(rgb(200, 200, 196)), 12); }
  // the shaft of glass and its canopy
  const top = 45;
  f1.glass(23.2, 36.8, 6.4, top, 1.1, { nu: 14, nv: 26, col: rgb(150, 164, 166), line: 0.022, dark: false, use: 3 });
  for (const [u, s] of [[23.2, 1], [36.8, 0]]) { const q = s ? new Face(k, f1.xz(u, -0.5), f1.xz(u, 1.1)) : new Face(k, f1.xz(u, 1.1), f1.xz(u, -0.5)); q.glass(0, 1.6, 6.4, top, 0, { nu: 1, nv: 26, col: rgb(140, 156, 158), line: 0.03, dark: false, use: 3 }); }
  k.cap('metal', [f1.xz(23.2, 1.1), f1.xz(36.8, 1.1), f1.xz(36.8, 0), f1.xz(23.2, 0)], top, L(STEEL));
  f1.box('metal', 23.1, 36.9, top - 0.3, top + 0.2, 1, 1.3, L(STEEL));
  const cv = Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [8.8 - 3.6 * Math.sin((t * Math.PI) / 2), 1.1 + t * t * 7.4] as V2; });
  for (let i = 0; i < 7; i++) {
    const [ya, da] = cv[i], [yb, db] = cv[i + 1], P4 = (u: number, y: number, d: number) => f1.at(u, y, d);
    k.quad('glass', P4(23.2, yb, db), P4(36.8, yb, db), P4(36.8, ya, da), P4(23.2, ya, da), { col: rgb(160, 174, 174), aux: [0.03, 0.03, -1] }, [[0, i], [10, i], [10, i + 1], [0, i + 1]]);
    k.quad('metal', P4(36.8, yb - 0.1, db), P4(23.2, yb - 0.1, db), P4(23.2, ya - 0.1, da), P4(36.8, ya - 0.1, da), L(rgb(150, 154, 154), 1.3, 0));
    k.detail(() => { for (const u of [23.2, 26.6, 30, 33.4, 36.8]) k.bar('metal', P4(u, ya - 0.2, da), P4(u, yb - 0.2, db), 0.16, 0.3, L(rgb(196, 198, 196))); });
  }
  f1.box('metal', 23, 37, 4.95, 5.35, 8.3, 8.7, L(rgb(196, 198, 196)));
  for (const u of [24.2, 35.8]) k.bar('metal', f1.at(u, 0, 7.6), f1.at(u, 5.2, 7.9), 0.34, 0.34, L(rgb(188, 190, 190)));
  f1.letters('ydp_hotel', 30, 5.45, 0.55, { col: rgb(228, 228, 222), side: rgb(120, 122, 122), d: 8.4, day: 0.16, night: 1.2 });
  // the open floor on its posts, dark glass behind
  k.cap('metal', [A, B, C, c2, b2, a2], y0, L(rgb(168, 168, 164)), true);
  for (const f of [f1, f2, g1, g2, e, w]) {
    const q = f.part(1.5, f.len - 1.5, -3);
    q.glass(0, q.len, 22.9, y0, 0, { nu: Math.round(q.len / 1.6), nv: 1, col: rgb(70, 76, 74), line: 0.05, dark: true, use: 2 });
    for (let u = 1.2; u < f.len - 0.5; u += 6.8) { const p = f.xz(u, -0.9); k.tube('conc', p[0], p[1], 0.42, 22.9, y0, L(rgb(204, 204, 200)), 10); }
    f.box('metal', 0, f.len, y0 - 0.35, y0, -0.2, 0.3, L(rgb(196, 198, 196)));
  }
  // roofs, and the open steel rail that carries the glass line on over them
  const L1: V2[] = [A, P, P2, a2], L2: V2[] = [P, B, C, c2, b2, P2];
  k.cap('conc', L1, low, ROOF), k.cap('conc', L2, high, ROOF);
  const crown = (f: Face, a: number, b: number, y: number, h: number) => {
    f.glass(a, b, y, y + 1.1, 0, { nu: Math.round((b - a) / 1.5), nv: 1, col: frit, line: 0.03, dark: false, use: -1 });
    f.box('metal', a, b, y + h - 0.16, y + h, -0.1, 0.12, L(rgb(196, 200, 198)), true);
    k.detail(() => { for (let u = a; u <= b + 0.01; u += (b - a) / Math.max(1, Math.round((b - a) / 1.5))) f.box('metal', u - 0.05, u + 0.05, y, y + h, -0.1, 0.05, L(rgb(196, 200, 198))); });
    f.box('metal', a, b, y + 1.1 + (h - 1.1) / 2 - 0.05, y + 1.15 + (h - 1.1) / 2, -0.06, 0.06, L(rgb(196, 200, 198)), true);
  };
  crown(f1, 0, cut, low, 2.6), crown(e, 0, e.len, low, 2.6), crown(g2, uP, g2.len, low, 2.6);
  for (const [f, a, b] of [[f1, cut, f1.len], [f2, 0, f2.len], [g1, 0, g1.len], [g2, 0, uP], [w, 0, w.len], [step, 0, step.len]] as [Face, number, number][]) crown(f, a, b, high, 2.4);
  k.block('glass', inset(L2, 4), high, high + 4.4, L(rgb(140, 158, 154), 0.03, 0.03, -1), false, ROOF);
  plant(k, inset(L1, 4), low, 33);
  f1.letters('ydp_hotel', cut + 9, high - 2.4, 1.7, { col: rgb(214, 220, 214), side: rgb(70, 90, 82), day: 0.14, night: 1.2, d: 0.25 });
}

/** An office tower of the mall: panes half a storey high, clear and fritted by turns without order, white tubes up its ends. */
function tower(k: Kit, ring: V2[], H: number, y0: number, seed: number, name: number, o: { fins: number[]; fields?: number } = { fins: [] }) {
  const F = run(k, [...ring, ring[0]]), fh = 4.15, half = fh / 2, rows = Math.floor((H - 4 - y0) / half), R = rng(seed), clear = rgb(86, 108, 116), pale = [rgb(134, 158, 152), rgb(120, 148, 142), rgb(152, 170, 166)];
  F.forEach((f, q) => {
    const n = Math.round(f.len / 1.36), w = f.len / n, T = y0 + rows * half;
    f.glass(0, f.len, y0, T, 0, { nu: n, nv: rows, col: clear, line: 0.03, dark: false, use: 0 });
    for (let i = 0; i < n; i++)
      for (let j = 0, run = 0; j < rows; j += run + 1) {
        for (run = 0; j + run < rows && run < 3 && R() < 0.44; run++);
        if (run) f.glass(i * w + 0.03, (i + 1) * w - 0.03, y0 + j * half + 0.03, y0 + (j + run) * half - 0.03, 0.015, { nu: 1, nv: run, col: pale[Math.floor(R() * 3)], line: 0.03, dark: false, use: -1 });
      }
    // the top storey runs on into the air as a screen
    for (let i = 0; i < n; i++) f.glass(i * w + 0.02, (i + 1) * w - 0.02, T, H - (R() < 0.3 ? 2 : 0), 0, { nu: 1, nv: 2, col: R() < 0.4 ? rgb(190, 194, 194) : pale[1], line: 0.04, dark: false, use: -1 });
    f.box('metal', 0, f.len, H - 0.15, H, -0.15, 0.1, L(STEEL), true);
    if (o.fins.includes(q))
      k.detail(() => {
        for (let i = 0; i <= n; i++) { const a = y0 + Math.floor(R() * 3) * half * 2, b = H + 1.2 - Math.floor(R() * 2) * 2; f.box('metal', i * w - 0.07, i * w + 0.07, a, b, 0.25, 0.5, L(rgb(200, 204, 206))); }
        for (let y = y0 + fh; y < H; y += fh) f.box('metal', 0, f.len, y - 0.04, y + 0.04, 0.1, 0.3, L(rgb(170, 174, 176)));
      });
    if (o.fields === q)
      // three fields of level tubes before the lower floors
      k.detail(() => {
        const u = f.len * 0.34;
        for (const [a, b] of [[u, u + 8.4], [u + 9.6, u + 18], [u + 19.2, f.len - 0.5]]) {
          louvres(f, a, b, y0 + 1.5, 32, 0.3, 0.52, L(rgb(196, 200, 202)), 0.13, 0.16);
          for (const x of [a + 0.4, (a + b) / 2, b - 0.4]) f.box('metal', x - 0.05, x + 0.05, y0 + 1, 32.4, 0.1, 0.32, L(rgb(140, 144, 146)));
        }
      });
  });
  k.cap('conc', ring, H - 4, ROOF);
  plant(k, inset(ring, 5), H - 4, seed, rgb(160, 162, 160));
  F[name].letters('ydp_mall', F[name].len / 2, H - 5.6, 2.9, { col: rgb(214, 218, 220), side: rgb(70, 78, 86), day: 0.12, night: 1.2, d: 0.3, t: 0.3 });
}
/** The higher office tower, over the third block. */
export function officeNorth(k: Kit) {
  const r: V2[] = [[-1982.9, 4398.4], [-2024.2, 4394.1], [-2026.4, 4420.9], [-1985.8, 4425.9]];
  tower(k, r, 93.4, 20.8, 501, 0, { fins: [1, 3] });
}
/** The lower one to the south, on the ground: a drive with a steel canopy before its door. */
export function officeSouth(k: Kit) {
  const r: V2[] = [[-1927.7, 4484.8], [-1930.4, 4512.05], [-1973.45, 4507.4], [-1970.2, 4476]], q: V2[] = [r[2], r[3], [-1928.6, 4479], r[0], r[1]];
  const ring: V2[] = [q[4], q[3], q[2], q[1], q[0]];
  tower(k, ring, 68.5, 5.4, 502, 1, { fins: [0, 3], fields: 4 });
  const f = run(k, [q[0], q[4]])[0];
  const inn = inset(ring, 2.4);
  k.cap('metal', ring, 5.4, L(rgb(170, 172, 172)), true);
  for (const g of k.faces(inn)) if (g.len > 5) fitOut(k, g, 0, g.len, 0.1, 5.2, 0, ['lobby', 'office', 'lobby'], 9);
  k.faces(inn).forEach((g) => g.rect('metal', 0, g.len, 5.2, 5.4, 0.02, L(DARK)));
  for (const g of run(k, [...ring, ring[0]])) for (let u = 1.2; u < g.len; u += 8.6) { const p = g.xz(u, -1); k.tube('metal', p[0], p[1], 0.45, 0, 5.4, L(rgb(180, 184, 186)), 12); }
  // the canopy: four fat steel posts, a frame open to the sky
  const c = f.len / 2, st = L(rgb(178, 182, 184)), e = L(rgb(200, 202, 202));
  f.box('metal', c - 9, c + 9, 5, 6, 6.2, 7, e, true), f.box('metal', c - 9, c + 9, 5, 6, 0, 0.8, e, true);
  for (let i = 0; i <= 6; i++) f.box('metal', c - 9 + i * 2.87, c - 8.2 + i * 2.87, 5.2, 5.9, 0.8, 6.2, e, true);
  for (const u of [c - 7, c + 7]) for (const d of [5.4]) { const p = f.xz(u, d); k.tube('metal', p[0], p[1], 0.5, 0, 5, st, 16); }
}

/**
 * The cinema over the supermarket: pale metal in lozenges, its upper bands drawn in and out like cloth, a dark slot between them, an open
 * stair at the south-west corner, a six-sided field of level tubes with three boards on it. Heights are estimated: no photograph shows its foot.
 */
export function cinemaBlock(k: Kit) {
  const A: V2 = [-2045.95, 4498.7], B: V2 = [-1978.55, 4506.4], C: V2 = [-1972.8, 4444.3], D: V2 = [-2038.9, 4436.1], H = 46;
  const f = new Face(k, A, B), w = new Face(k, D, A), e = new Face(k, B, C), n = new Face(k, C, D), M = (c: RGB) => L(c, 1.5, 0.9, 0), wh = rgb(204, 206, 210), skin = M(wh), dark = L(rgb(46, 48, 54)), UL = L(rgb(120, 122, 126));
  /** How far in the upper bands stand along the south side. */
  const D0: V2[] = [[0, 0], [7.9, 0], [17.2, -3.6], [30, -2.6], [55.8, 0], [f.len, 0]], dep = (u: number) => { for (let i = 1; i < D0.length; i++) if (u <= D0[i][0]) { const [a, b] = [D0[i - 1], D0[i]]; return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]); } return 0; };
  /** A band between two lines of [u, y], following that depth (or flat), with its upper and lower edge. */
  const band = (g: Face, lo: V2[], hi: V2[], wave: boolean, l = skin) => {
    const at = (p: V2[], u: number) => { for (let i = 1; i < p.length; i++) if (u <= p[i][0] + 1e-6) { const [a, b] = [p[i - 1], p[i]]; return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0] || 1); } return p[p.length - 1][1]; };
    const us = [...new Set([...lo, ...hi, ...(wave ? D0 : [])].map((p) => p[0]))].filter((u) => u >= Math.max(lo[0][0], hi[0][0]) - 1e-6 && u <= Math.min(lo[lo.length - 1][0], hi[hi.length - 1][0]) + 1e-6).sort((a, b) => a - b);
    for (let i = 0; i + 1 < us.length; i++) {
      const [a, b] = [us[i], us[i + 1]], da = wave ? dep(a) : 0, db = wave ? dep(b) : 0, la = at(lo, a), lb = at(lo, b), ha = at(hi, a), hb = at(hi, b);
      k.quad('metal', g.at(a, la, da), g.at(b, lb, db), g.at(b, hb, db), g.at(a, ha, da), l, [[a, la], [b, lb], [b, hb], [a, ha]]);
      k.quad('metal', g.at(a, ha, da), g.at(b, hb, db), g.at(b, hb, -7), g.at(a, ha, -7), L(rgb(176, 178, 182)));
      k.quad('metal', g.at(a, la, -7), g.at(b, lb, -7), g.at(b, lb, db), g.at(a, la, da), UL);
    }
  };
  for (const g of [f, w]) {
    const s = g === f, m = g.len, X = (u: number) => (s ? u : m - (u * m) / f.len), flip = (p: V2[]) => (s ? p : p.map(([u, y]) => [X(u), y] as V2).reverse());
    // what lies behind the slots
    g.rect('metal', 0, m, 24, H - 1, -6.9, dark);
    band(g, flip([[0, 39.1], [7.9, 39.4], [17.2, 37], [42, 36.4], [56.5, 37.4]]), flip([[0, H], [56.5, H]]), s);
    band(g, flip([[0, 28.2], [7.9, 28.6], [17.2, 28.8], [42, 32.6]]), flip([[0, 34.6], [7.9, 34.6], [17.2, 34.4], [42, 33.2]]), s);
    band(g, flip([[42, 33], [56.5, 33]]), flip([[42, 36.4], [56.5, 37.4]]), s);
    band(g, flip([[0, 25], [22, 25.6], [45, 26.2], [f.len, 26.2]]), flip([[0, 26.8], [22, 28.8], [25, 28.8], [44, 29], [46, 33.4], [f.len, 37.2]]), false);
    band(g, flip([[25, 32.4], [42, 33], [47, 33.4]]), flip([[25, 33.4], [42, 34], [47, 34]]), false);
    g.glass(...(flip([[24, 0], [45, 0]]).map((p) => p[0]) as V2), 28.8, 32.8, -0.8, { nu: 16, nv: 2, col: rgb(80, 96, 108), line: 0.04, dark: false, use: 2 });
    // the field of tubes, pointed at its far end
    const fld: V2[] = flip([[0.6, 10.1], [40.6, 9.6], [43.6, 16], [39.4, 25.4], [0.6, 24.6]]);
    band(g, flip([[0, 5.4], [f.len, 5.4]]), flip([[0, 10], [40.6, 9.5], [f.len, 9.5]]), false);
    band(g, flip([[39.4, 25.4], [43.6, 16]]), flip([[39.4, 26.1], [43.6, 26.2]]), false);
    band(g, flip([[40.6, 9.4], [43.6, 9.4]]), flip([[40.6, 9.6], [43.6, 16]]), false);
    band(g, flip([[43.6, 12.4], [f.len, 12.4]]), flip([[43.6, 26.3], [f.len, 26.3]]), false);
    band(g, flip([[63.4, 9.4], [f.len, 9.4]]), flip([[63.4, 12.5], [f.len, 12.5]]), false);
    g.glass(...(flip([[43.6, 0], [63.4, 0]]).map((p) => p[0]) as V2), 9.4, 12.4, -0.5, { nu: 14, nv: 1, col: rgb(70, 84, 92), line: 0.05, dark: false, use: 2 });
    const xs = fld.map((p) => p[0]);
    g.glass(Math.min(...xs), Math.max(...xs), 9.5, 25.6, -0.9, { nu: 30, nv: 4, col: rgb(72, 86, 92), line: 0.05, dark: false, use: 2 });
    k.detail(() => {
      for (let y = 10.4; y < 25; y += 0.7) { const r = y < 16 ? 40.6 + ((y - 9.6) / 6.4) * 3 : 43.6 - ((y - 16) / 9.4) * 4.2, [a, b] = flip([[0.6, y], [r - 0.3, y]]); g.box('metal', a[0], b[0], y, y + 0.2, -0.45, -0.2, L(rgb(168, 172, 176))); }
      for (let i = 0; i < 11; i++) { const u = X(1 + i * 3.9); g.box('metal', u - 0.07, u + 0.07, 10, 25, -0.6, -0.45, L(rgb(110, 114, 118))); }
      // small windows leaning the same way, in threes
      for (const [u, y] of [[47, 23], [50.4, 22.4], [54, 21.8], [47, 18.6], [50.4, 18], [54.2, 17.6], [58, 17.2], [47.4, 14.4], [51.4, 14], [56, 13.8], [60.4, 13.6]] as V2[]) { const c = X(u); g.plate('metal', [[c, y], [c + 1.6, y], [c + 2.1, y + 1], [c + 0.5, y + 1]], 0, 0.03, dark); }
      // panels a shade yellower or greyer than the rest
      const Z = rng(s ? 91 : 92);
      for (let i = 0; i < 70; i++) { const u = X(44 + Z() * 21), y = 13 + Math.floor(Z() * 26) * 0.9; if (y > 24 + (s ? 0 : -4)) continue; g.plate('metal', [[u, y + 0.45], [u + 0.75, y], [u + 1.5, y + 0.45], [u + 0.75, y + 0.9]], 0, 0.012, L(Z() < 0.5 ? rgb(202, 194, 170) : rgb(186, 190, 196))); }
    });
    // the foot: glass under the skin
    k.quad('metal', g.at(0, 5.4, -3), g.at(m, 5.4, -3), g.at(m, 5.4, 0), g.at(0, 5.4, 0), UL);
    const q = g.part(0.5, m - 0.5, -2.4);
    fitOut(k, q, 0, q.len, 0.1, 4.4, 0, ['market', 'market', 'cafe', 'market', 'lobby'], s ? 2 : 6);
    q.rect('metal', 0, q.len, 4.4, 5.4, 0.02, L(rgb(110, 114, 118)));
    for (let u = 1; u < m; u += 9) g.box('metal', u, u + 0.9, 0, 5.4, -2, -1, L(rgb(170, 172, 176)), true);
  }
  // the open stair at the corner
  for (const u of [1.6, 7.4]) { const p = f.xz(u, -1); k.tube('conc', p[0], p[1], 0.45, 34.6, 39.4, L(rgb(206, 208, 210)), 12); }
  k.detail(() => {
    k.bar('conc', f.at(2.4, 34.8, -3), f.at(7, 37.4, -3), 1.6, 0.3, L(rgb(180, 182, 184)));
    for (const h of [0.5, 1]) k.bar('metal', f.at(1.4, 34.6 + h, -0.4), f.at(7.8, 34.6 + h, -0.4), 0.05, 0.05, L(rgb(120, 124, 128)));
  });
  banner(f, 'ydp_c1', 3, 9.6, 10.6, 22.4, 0.1), banner(f, 'ydp_c2', 11.4, 18.4, 10.6, 22.4, 0.1), banner(f, 'ydp_c3', 19, 25.8, 10.6, 22.4, 0.1);
  f.letters('ydp_mart', 4, 41.6, 2, { col: rgb(196, 160, 84), side: rgb(60, 48, 34), day: 0.08, night: 1, fit: 6.8, t: 0.3 });
  const up = new Face(k, f.xz(17.2, dep(17.2)), f.xz(55.8, 0));
  up.letters('ydp_cinema', 17, 40.6, 2.6, { col: rgb(62, 108, 168), side: rgb(34, 60, 96), day: 0.08, night: 1.1, fit: 25, t: 0.35 });
  for (const g of [e, n]) g.rect('metal', 0, g.len, 0, 44, 0, M(rgb(176, 174, 170)));
  // the roof: a lawn sunk between plant and seats (aerial view)
  const ring: V2[] = [A, B, C, D];
  k.cap('conc', inset(ring, 0.2), 44, ROOF), k.cap('conc', inset(ring, 13), 44.05, L(rgb(96, 122, 62)));
  k.box('metal', -1992, 44, 4468, 9, 5, 16, 0.12, L(rgb(170, 172, 174), 1.4, 0));
}
