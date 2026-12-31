// 은평: the shopping blocks round 구파발역.
import { Face, inset, outward, rgb, rng, shade, type Hole, type Kit, type V2 } from '../../kit';
import { fitOut, type Trade } from '../../trades';
import { cooler, DARK, G, L, nameRow, rail, roofGear, row, windows } from './parts';

const face = (k: Kit, ring: V2[], a: V2, b: V2) => {
  const near = (p: V2, q: V2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3;
  const f = k.faces(ring).find((q) => (near(q.a, a) && near(q.b, b)) || (near(q.a, b) && near(q.b, a)));
  if (!f) throw new Error(`no wall ${a} ${b}`);
  return f;
};

/**
 * White panels, a leaning field of bright blue glass at its street corner, ribbons of blue windows beside it and three storeys of
 * dark granite full of shop signs below. Measured from the south-west in one photograph and close on its base in another; the
 * north and east sides are estimated.
 */
export function bluePlaza(k: Kit) {
  const ring: V2[] = [[-573.15, -9016.25], [-572.55, -9012.6], [-569.65, -9012.25], [-569.2, -9006.75], [-555.35, -9007.3], [-555.75, -9014.15], [-541.65, -9014.35], [-541.2, -8998.65], [-543.7, -8996.5], [-548.95, -8978.75], [-582.3, -8978.8], [-585.75, -9016.4]];
  const H = 41.6, B0 = 13, wh = rgb(160, 160, 163), W = L(wh, 1.5, 0.75), IN = L(shade(wh, 0.7)), blue = rgb(22, 72, 112), st = rgb(88, 85, 81), S = L(st, 0.6, 0.4), SI = L(shade(st, 0.7));
  const s = face(k, ring, [-582.3, -8978.8], [-548.95, -8978.75]), w = face(k, ring, [-585.75, -9016.4], [-582.3, -8978.8]);
  const win = { r: 0.2, nu: 5, nv: 2, col: blue, line: 0.03, inner: IN, use: 0 };
  // south: the leaning field from 0 to 18.1 m at the top, 14 m at its foot
  const y0 = 22.6, N = 14, V = 9;
  for (let i = 0; i < V; i++) {
    const a = y0 + ((H - y0) * i) / V, b = y0 + ((H - y0) * (i + 1)) / V, ua = 14 + (4.1 * i) / V, ub = 14 + (4.1 * (i + 1)) / V;
    k.quad('glass', s.at(0, a, 0.15), s.at(ua, a, 0.15), s.at(ub, b, 0.15), s.at(0, b, 0.15), { col: i % 2 ? blue : shade(blue, 0.82), aux: [0.022, 0.02, 0] }, [[40, 20 + i], [40 + (ua / 18.1) * N, 20 + i], [40 + (ub / 18.1) * N, 21 + i], [40, 21 + i]]);
    k.quad('metal', s.at(ua, a, 0), s.at(ub, b, 0), s.at(ub, b, 0.15), s.at(ua, a, 0.15), W);
  }
  const right: Hole[] = [];
  for (const [a, b] of [[23, 25.6], [27.3, 30.4], [31.8, 34.9]]) for (const [p, q] of [[19.3, 23.2], [23.9, 27.9], [28.6, 32.6]]) right.push({ u0: p, u1: q, y0: a, y1: b });
  const top = { u0: 19.1, u1: 32.8, y0: 36.4, y1: 39.6 };
  windows(k, s, 'metal', 18.1, s.len, y0, H, [...right, top], W, win);
  // (between the leaning edge and that wall)
  for (let i = 0; i < V; i++) {
    const a = y0 + ((H - y0) * i) / V, b = y0 + ((H - y0) * (i + 1)) / V, ua = 14 + (4.1 * i) / V, ub = 14 + (4.1 * (i + 1)) / V;
    k.quad('metal', s.at(ua, a), s.at(18.1, a), s.at(18.1, b), s.at(ub, b), W, [[ua, a], [18.1, a], [18.1, b], [ub, b]]);
  }
  for (const [a, b] of [[23, 25.6], [27.3, 30.4]]) s.glass(17.1, 17.7, a, b, 0.01, { nu: 1, nv: 2, col: blue, line: 0.03, use: 0 });
  k.detail(() => {
    s.frame(top, -0.02, 0.28, 0.14, L(rgb(44, 78, 82)));
    for (const u of [23.5, 28.2]) s.box('metal', u - 0.25, u + 0.25, 36.7, 39.3, -0.18, 0.02, W);
  });
  const low = (f: Face) => {
    const n = Math.round(f.len / 11.5), bays = row(0.4, f.len - 0.4, n, (f.len - 0.8) / n - 1.1, 0, 1);
    windows(k, f, 'metal', 0, f.len, B0, y0, [...bays.map((h) => ({ ...h, y0: 13.9, y1: 16.2 })), ...bays.map((h) => ({ ...h, y0: 17.4, y1: 20.4 }))], W, { ...win, nu: 8 });
    // the granite base: two storeys of glass between piers, shops at the foot
    const g = row(0.2, f.len - 0.2, n * 2, (f.len - 0.4) / n / 2 - 0.95, 0, 1), shops = g.map((h) => ({ ...h, y0: 0.05, y1: 3.5 }));
    windows(k, f, 'stone', 0, f.len, 4.6, B0, [...g.map((h) => ({ ...h, y0: 5.5, y1: 7.9 })), ...g.map((h) => ({ ...h, y0: 9.8, y1: 12 }))], S, { r: 0.3, nu: 4, nv: 2, col: rgb(26, 74, 116), line: 0.035, inner: SI, use: 2 });
    f.wall('stone', 0, f.len, 0, 4.6, shops, S);
    shops.forEach((h, i) => { f.reveal('stone', h, 0.3, SI); k.detail(() => fitOut(k, f, h.u0, h.u1, 0.1, 3.5, -0.3, [(['cafe', 'bank', 'beauty', 'bakery', 'market', 'clothes'] as Trade[])[(i * 5) % 6]], 80 + i)); });
    for (const [y, d] of [[3.75, 0.4], [8.35, 0.42], [12.15, 0.4]]) nameRow(k, f, 0.4, f.len - 0.4, y, d, 11 + Math.round(y * 3), { pale: true, every: 6.6 });
  };
  low(s), low(w);
  // west: the glass turns the corner 5 m, then ribbons in white
  w.glass(w.len - 5, w.len, y0, H, 0.15, { nu: 4, nv: 9, col: shade(blue, 0.7), line: 0.03, dark: false, use: 0 });
  k.quad('metal', w.at(w.len - 5, y0, 0), w.at(w.len - 5, y0, 0.15), w.at(w.len - 5, H, 0.15), w.at(w.len - 5, H, 0), W);
  const ribs: Hole[] = [];
  for (const y of [23, 27.3, 31.8, 36.4]) for (const [a, b] of [[11.5, 16], [17, 21.5], [22.5, 27], [28, 31.6]]) ribs.push({ u0: a, u1: b, y0: y, y1: y + 2.9 });
  windows(k, w, 'metal', 9.5, w.len - 5, y0, H, ribs, W, win);
  w.glass(0, 9.5, y0, H - 4, 0.12, { nu: 7, nv: 8, col: shade(blue, 0.8), line: 0.03, dark: false, use: 0 });
  w.rect('metal', 0, 9.5, H - 4, H, 0, W);
  // the sides nobody photographed: the same ribbons, plain
  for (const f of k.faces(ring)) {
    if (Math.abs(f.len - s.len) < 0.01 || Math.abs(f.len - w.len) < 0.01) continue;
    const n = Math.max(1, Math.floor(f.len / 3.6)), hs: Hole[] = [];
    if (f.len > 3) for (const y of [13.9, 18.1, 23, 27.3, 31.8, 36.4]) hs.push(...row(0.3, f.len - 0.3, n, 2.3, y, y + 2));
    windows(k, f, 'metal', 0, f.len, B0, H, hs, W, { ...win, nu: 3 });
    f.rect('stone', 0, f.len, 0, B0, 0, S);
  }
  k.roof('metal', ring, H, 1.1, 0.3, L(wh));
  roofGear(k, s, 14, -14, H - 1.1);
  s.letters('eunpyeong_plaza', 6.6, 39.7, 1.35, { col: rgb(212, 212, 208), d: 0.17, t: 0.14, day: 0.12, night: 1.2, fit: 9.6 });
  rail(k, w, [[w.len - 8, H, -0.2], [w.len, H, -0.2]], 1.4, L(rgb(150, 152, 154)), 3, 1.2);
  k.detail(() => { for (let i = 0; i < 5; i++) cooler(s, 21 + i * 1.3, H - 1.1, -5, true); });
}

/**
 * A quarter round of dark glass nine storeys high: four storeys of pale bands with shop signs run round it, over them glass between
 * fine pale mullions, and towards the street a glass box in a white frame hangs over the pavement. Heights and the box measured from
 * the street photograph, the plan is the map's.
 */
export function arcTower(k: Kit) {
  const arcs: V2[] = [[-558.35, -8699.7], [-553.1, -8699.0], [-547.0, -8697.2], [-540.25, -8694.75], [-532.15, -8691.1], [-523.95, -8686.45], [-517.6, -8682.45], [-510.8, -8677.3], [-502.05, -8669.0], [-498.8, -8665.6]];
  // the north-west corner is round
  const nose: V2[] = [[-561.85, -8694.2], [-561.75, -8696.2], [-561.1, -8697.9], [-560, -8699.1]];
  const ring: V2[] = [[-561.85, -8673.3], ...nose, ...arcs, [-498.35, -8658.0], [-564.3, -8656.45], [-565.05, -8673.1]];
  const H = 41, B0 = 13.3, band = rgb(130, 129, 126), C = L(band, 3.2, 0), IN = L(shade(band, 0.6)), gl = rgb(24, 38, 48), pale = L(rgb(172, 176, 178)), white = L(rgb(176, 176, 173));
  const base = (f: Face, s: number, shop: boolean) => {
    const levels: V2[] = [[3.0, 5.4], [7.6, 9.8], [12.1, B0]];
    for (const [a, b] of levels) {
      f.box('conc', 0, f.len, a, b, -0.1, 0.12, C);
      if (b - a > 1.5) f.box('conc', 0, f.len, (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, 0.12, 0.17, L(shade(band, 0.8)));
    }
    const n = Math.max(1, Math.round(f.len / 1.25));
    for (const [a, b] of [[5.4, 7.6], [9.8, 12.1]]) {
      f.rect('glass', 0, f.len, a, b, -0.12, { col: rgb(60, 82, 88), aux: [-0.03, 0.03, 2] });
      f.glass(0, f.len, a, b, -0.1, { nu: n, nv: 2, col: rgb(62, 84, 90), line: 0.03, use: 2 });
    }
    if (shop) k.detail(() => fitOut(k, f, 0, f.len, 0.08, 3, -0.25, [(['cafe', 'market', 'beauty', 'bakery', 'bank', 'shoes'] as Trade[])[Math.floor(s / 7) % 6]], 30 + Math.floor(s)));
    else f.glass(0, f.len, 0.05, 3, -0.2, { nu: n, nv: 1, col: rgb(46, 54, 58), line: 0.04, use: 2 });
    f.box('conc', 0, 0.35, 0, 3, -0.35, 0.05, C);
  };
  let s = 0;
  const walls = k.faces(ring), is = (f: Face, a: V2, b: V2) => [a, b].every((q) => [f.a, f.b].some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.2));
  for (const f of walls) {
    const box = is(f, [-565.05, -8673.1], [-564.3, -8656.45]), slot = is(f, [-547, -8697.2], [-553.1, -8699]), back = f.n[1] > 0.8 || f.n[0] > 0.9, step = is(f, [-561.85, -8673.3], [-565.05, -8673.1]);
    if (back) {
      windows(k, f, 'conc', 0, f.len, 0, H, f.len > 20 ? [5, 9, 14, 18.5, 23, 27.5, 32, 36.5].flatMap((y) => row(1, f.len - 1, 16, 2.2, y, y + 1.7)) : [], L(rgb(150, 151, 150), 1.8, 0.9), { r: 0.1, nu: 2, col: gl, use: 0 });
      s += f.len;
      continue;
    }
    base(f, s, f.len > 3.3 && !step);
    if (box) {
      // finned glass, a pale strip, and the box over it
      f.glass(0, f.len, B0, 17.9, 0.02, { nu: 17, nv: 2, col: gl, line: 0.02, use: 0 });
      k.detail(() => { for (let i = 0; i <= 17; i++) f.box('metal', (i * (f.len - 0.06)) / 17, (i * (f.len - 0.06)) / 17 + 0.06, B0, 17.9, 0, 0.2, pale); });
      f.glass(0, f.len, 17.9, 19.8, -0.6, { nu: 12, nv: 1, col: rgb(112, 130, 128), line: 0.03, use: 0 });
      k.quad('metal', f.at(0, 17.9, 0), f.at(f.len, 17.9, 0), f.at(f.len, 17.9, -0.6), f.at(0, 17.9, -0.6), pale);
      f.box('metal', -0.2, f.len - 0.6, 19.8, H, -0.6, 0.6, white);
      f.glass(0.1, f.len - 0.9, 20.2, H - 0.35, 0.62, { nu: 12, nv: 12, col: shade(gl, 1.35), line: 0.022, use: 0 });
      k.detail(() => { for (const [u, y] of [[3.2, 24.4], [8.1, 26.1], [10.6, 21.8], [5, 33]]) k.quad('glass', f.at(u, y, 1.0), f.at(u + 1.15, y, 1.0), f.at(u + 1.15, y + 0.85, 0.64), f.at(u, y + 0.85, 0.64), { col: rgb(70, 92, 106), aux: [-0.04, 0.04, -1] }, [[0, 0], [1, 0], [1, 1], [0, 1]]); });
      f.rect('face', -0.2, f.len - 0.6, 19.8, 19.98, 0.63, G(rgb(208, 208, 204), 0.05, 1.3));
      f.rect('face', -0.2, 0.02, 19.98, H, 0.63, G(rgb(208, 208, 204), 0.05, 1.3));
    } else if (slot) {
      // balconies set back between a dark pier and the round end
      f.box('conc', 0, 1.9, B0, H - 0.5, -0.1, 0.35, L(rgb(70, 72, 76), 1.9, 1.5));
      f.rect('face', 0, 0.22, B0, H, 0.36, G(rgb(208, 208, 204), 0.05, 1.3));
      f.glass(1.9, f.len, B0, H, -1.4, { nu: 4, nv: 8, col: rgb(52, 70, 80), line: 0.04, use: 0 });
      for (let y = B0; y < H; y += 4.6) f.box('conc', 1.9, f.len, y - 0.25, y, -1.4, 0.05, C), f.rect('pane', 1.9, f.len, y, y + 1.05, 0.02, { col: [1, 1, 1], aux: [0.14, 1, 0] });
      k.quad('conc', f.at(f.len, B0, -1.4), f.at(f.len, B0, 0), f.at(f.len, H, 0), f.at(f.len, H, -1.4), C);
    } else {
      const n = Math.max(1, Math.round(f.len / 1.2));
      f.glass(0, f.len, B0, H, 0, { nu: n, nv: 13, col: gl, line: 0.02, use: 0 });
      const fins = () => { for (let i = 0; i < n; i++) f.box('metal', (i * f.len) / n, (i * f.len) / n + 0.05, B0, H - 0.4, 0, 0.12, pale); };
      k.detail(fins);
      f.rect('face', 0, f.len, H - 0.4, H, 0.1, G(rgb(208, 208, 204), 0.05, 1.3));
    }
    if (f.len > 3) {
      if (Math.round(s) % 2) nameRow(k, f, 0, f.len, 3.3, 0.5, 100 + Math.round(s), { d: 0.12, every: 5 });
      nameRow(k, f, 0, f.len, 4.45, 0.55, 140 + Math.round(s), { d: 0.12, every: 7 });
      nameRow(k, f, 0, f.len, 7.8, 0.5, 170 + Math.round(s), { d: 0.12, every: 9 });
      nameRow(k, f, 0, f.len, 8.95, 0.55, 210 + Math.round(s), { d: 0.12, every: 7 });
      nameRow(k, f, 0, f.len, 12.4, 0.55, 260 + Math.round(s), { d: 0.12, every: 7 });
      if (Math.round(s) % 2 === 0) k.detail(() => k.quad('metal', f.at(0.3, 2.55, 1.2), f.at(f.len - 0.2, 2.55, 1.2), f.at(f.len - 0.2, 2.98, 0.14), f.at(0.3, 2.98, 0.14), L([rgb(116, 60, 54), rgb(172, 150, 80), rgb(50, 82, 66), rgb(82, 84, 88)][Math.round(s) % 4])));
    }
    s += f.len;
  }
  k.roof('conc', ring, H, 0.9, 0.35, C);
  const g = face(k, ring, [-498.35, -8658.0], [-564.3, -8656.45]);
  roofGear(k, g, 40, -12, H - 0.9);
  roofGear(k, g, 22, -8, H - 0.9);
}

/**
 * Eighteen storeys of small paired windows in white panels over three of brown stone: a slab along the street behind the round
 * block, blank to the north but for a blue stripe of landings. Storeys and base measured from the street photograph; the
 * east half and the back are estimated.
 */
export function gridTower(k: Kit) {
  const ring: V2[] = [[-561.0, -8650.65], [-546.3, -8651.45], [-545.05, -8643.35], [-539.0, -8643.4], [-518.55, -8644.5], [-515.5, -8642.55], [-515.05, -8651.95], [-494.5, -8653.05], [-494.3, -8648.95], [-490.7, -8641.3], [-486.85, -8641.5], [-482.2, -8633.65], [-481.8, -8625.6], [-559.75, -8621.45]];
  const H = 63.5, B0 = 10.8, wh = rgb(150, 151, 149), W = L(wh, 1.6, 1.5), IN = L(shade(wh, 0.65)), br = rgb(96, 80, 68), B = L(br, 0.9, 0.45), gl = rgb(30, 38, 46), st = 3.02, n = 17, blue = rgb(58, 92, 142), tan = rgb(178, 160, 122);
  for (const f of k.faces(ring)) {
    const west = f.n[0] < -0.9 && f.len > 20, south = f.n[1] > 0.9 && f.len > 40, mid = (f.a[0] + f.b[0]) / 2, north = f.n[1] < -0.9 && mid < -522 && f.len > 10, hs: Hole[] = [];
    if (west || south) {
      // four pairs of windows to a storey on the narrow side
      const pairs = Math.round(f.len / 7), w = f.len / pairs;
      for (let i = 0; i < n; i++) for (let j = 0; j < pairs; j++) for (const u of [0.19, 0.42, 0.69, 0.92]) hs.push({ u0: (j + u) * w - 0.7, u1: (j + u) * w + 0.6, y0: B0 + 0.95 + i * st, y1: B0 + 2.45 + i * st });
      windows(k, f, 'metal', 0, f.len, B0, H, hs, W, { r: 0.14, nu: 2, col: gl, line: 0.03, dark: false, inner: IN, use: 1 });
      const g = row(0.6, f.len - 0.6, Math.round(f.len / 7), 5.2, 0, 1), shops = g.map((h) => ({ ...h, y0: 0.05, y1: 3.4 }));
      windows(k, f, 'stone', 0, f.len, 4.6, B0, g.map((h) => ({ ...h, y0: 5.5, y1: 8 })), B, { r: 0.25, nu: 5, nv: 2, col: rgb(46, 78, 104), line: 0.035, use: 2 });
      f.wall('stone', 0, f.len, 0, 4.6, shops, B);
      if (west) shops.forEach((h, i) => { f.reveal('stone', h, 0.3, L(shade(br, 0.7))); k.detail(() => fitOut(k, f, h.u0, h.u1, 0.08, 3.4, -0.3, [(['cafe', 'market', 'beauty', 'bank'] as Trade[])[i % 4]], 50 + i)); });
      else for (const h of shops) f.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 4, nv: 1, col: rgb(46, 54, 58), line: 0.04, use: 2 });
      nameRow(k, f, 0.4, f.len - 0.4, 3.8, 0.5, west ? 5 : 9, { pale: true, every: 6.8 });
      nameRow(k, f, 0.4, f.len - 0.4, 8.7, 0.6, west ? 2 : 14, { pale: true, every: 7 });
      f.box('stone', 0, f.len, B0 - 0.4, B0, 0, 0.12, B);
    } else {
      if (f.len > 10) {
        const c = f.len / 2;
        for (let i = 0; i < n; i++) for (const u of north ? [2.2, f.len - 2.2] : [c - 6.5, c + 6.5]) if (u > 1 && u < f.len - 1) hs.push({ u0: u - 0.5, u1: u + 0.5, y0: B0 + 1.1 + i * st, y1: B0 + 2.2 + i * st });
        for (let i = 0; i < n; i++) hs.push({ u0: c - 0.9, u1: c + 0.9, y0: B0 + 1 + i * st, y1: B0 + 2.2 + i * st });
      }
      windows(k, f, 'metal', 0, f.len, B0, H, hs, L(f.n[1] < -0.9 && mid > -522 ? tan : wh, 2.4, 1.5), { r: 0.12, nu: 2, col: gl, line: 0.035, dark: false, inner: IN, use: 1 });
      if (f.len > 10) for (const h of hs.filter((h) => h.u1 - h.u0 > 1.5)) f.rect('metal', h.u0 - 0.1, h.u1 + 0.1, h.y1 + 0.05, h.y0 + st - 0.05, 0.02, L(north ? tan : blue));
      f.rect('stone', 0, f.len, 0, B0, 0, B);
    }
  }
  k.roof('metal', ring, H, 1.2, 0.35, W);
  // a dark visor over the west end, held off the roof
  const v = inset(outward([[-561.0, -8650.4], [-546, -8650.9], [-544.6, -8622.6], [-559.75, -8621.8]]), -0.5);
  k.cap('metal', v, H + 2.6, L(rgb(64, 70, 84))), k.cap('metal', v, H + 2.2, L(rgb(52, 58, 70)), true), k.ring('metal', v, H + 2.2, H + 2.6, L(rgb(64, 70, 84)));
  for (const [x, z] of inset(v, 0.9)) k.tube('metal', x, z, 0.18, H, H + 2.2, L(DARK), 6);
  const g = face(k, ring, [-481.8, -8625.6], [-559.75, -8621.45]);
  roofGear(k, g, 30, -9, H - 1.2), roofGear(k, g, 58, -9, H - 1.2);
}

/** Six storeys of grey panels and ribbon windows, pale green fins running up its street front, a garden on its roof. */
export function finBlock(k: Kit) {
  const ring: V2[] = [[-563.75, -8585.25], [-539.65, -8586.55], [-524.8, -8588.25], [-510.35, -8588.15], [-495.75, -8589.8], [-495.35, -8587.45], [-492.9, -8583.6], [-484.7, -8584.05], [-481.85, -8581.6], [-467.8, -8568.4], [-558.75, -8563.45], [-562.8, -8567.1]];
  const r = rng(12), H = 28.4, gr = rgb(126, 129, 134), P = L(gr, 1.9, 0.9), IN = L(shade(gr, 0.65)), fin = L(rgb(130, 158, 140)), gl = rgb(66, 78, 90);
  for (const f of k.faces(ring)) {
    const long = f.len > 9, hs: Hole[] = [], n = Math.max(1, Math.round(f.len / 6));
    if (long) for (let i = 1; i < 6; i++) hs.push(...row(0.3, f.len - 0.3, n, (f.len - 0.6) / n - 0.7, 4.9 + (i - 1) * 4.2, 7.3 + (i - 1) * 4.2));
    windows(k, f, 'metal', 0, f.len, 3.6, H, hs, P, { r: 0.18, nu: 5, nv: 2, col: gl, line: 0.035, inner: IN, use: 0 });
    if (long) {
      f.box('metal', 0, f.len, 3.4, 4.5, 0, 0.14, L(rgb(108, 106, 104), 2.4, 0));
      nameRow(k, f, 0.4, f.len - 0.4, 3.7, 0.55, Math.round(f.len), { d: 0.14, pale: true });
      nameRow(k, f, 0.4, f.len - 0.4, 7.7, 0.5, Math.round(f.len) + 3, { pale: true, every: 9 });
      if (f.n[1] < -0.7 && f.a[0] + f.b[0] < -1088 || f.n[0] < -0.9) k.detail(() => fitOut(k, f, 0.4, f.len - 0.4, 0.08, 3.3, -0.3, ['cafe', 'market', 'bakery', 'books'], 91));
      else f.glass(0.3, f.len - 0.3, 0.05, 3.4, -0.25, { nu: n * 3, nv: 1, col: rgb(46, 54, 58), line: 0.05, use: 2 });
      f.rect('conc', 0, 0.4, 0, 3.6, 0, IN), f.rect('conc', f.len - 0.4, f.len, 0, 3.6, 0, IN);
      for (let u = 3; u < f.len; u += 12.4) f.box('metal', u, u + 0.7, 4.6, H + 1.1, 0, 0.5, fin);
    } else f.rect('conc', 0, f.len, 0, 3.6, 0, P);
    k.detail(() => { if (long) for (let i = 0; i < f.len / 14; i++) cooler(f, 2 + i * 14, 7.4 + Math.floor(r() * 4) * 4.2, 0); });
  }
  k.roof('metal', ring, H, 1, 0.3, P);
  k.detail(() => { for (let i = 0; i < 26; i++) { const x = -556 + (i % 13) * 6.4, z = -8583 + Math.floor(i / 13) * 13; k.shrub(x, H - 1, z, 0.9 + r() * 0.6, 500 + i); } });
  const g = k.faces(ring).sort((a, b) => b.len - a.len)[0];
  roofGear(k, g, 50, -9, H - 1);
}
