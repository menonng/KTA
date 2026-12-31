// 연남·연희·홍대 나머지, at the crossings of the inner streets: the house under the folded zinc roof, the dark granite café corner, the
// orange brick estate agent's and the grey house with gridded windows. Measured on the 360° walk of 2025-06-13 (docs/districts/yeonnam.md).
import { Face, inset, outward, rgb, rng, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { archBand, archHead, archWall, blade, cooler, DARK, G, L, lightbox, roofGear, type Arch } from './parts';

/** The face between two corners of a ring, looking out. */
const between = (k: Kit, ring: V2[], a: V2, b: V2) => {
  const near = (p: V2, q: V2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3;
  const r = outward(ring), i = r.findIndex((p, j) => { const q = r[(j + 1) % r.length]; return (near(p, a) && near(q, b)) || (near(p, b) && near(q, a)); });
  return new Face(k, r[i], r[(i + 1) % r.length]);
};
/** A leaning strip of wall or glass: from u0..u1 at y0 to v0..v1 at y1. */
const lean = (f: Face, u0: number, u1: number, y0: number, v0: number, v1: number, y1: number, d: number): [V3, V3, V3, V3] => [f.at(u0, y0, d), f.at(u1, y0, d), f.at(v1, y1, d), f.at(v0, y1, d)];

/**
 * A house of black metal: cars stand under it, over them a screen two storeys high of black panels and green glass, every strip leaning a little
 * more than the last; on top a grey roof folded from the ground of the third floor up to a peak that hangs over the street, a wooden
 * balcony cut into it.
 */
export function zincFold(k: Kit) {
  const ring: V2[] = [[-781.75, -473.55], [-779.7, -460.9], [-800.5, -457.55], [-802.5, -470.15]];
  const f = between(k, ring, [-800.5, -457.55], [-802.5, -470.15]), W = f.len, fs = k.faces(ring);
  const blk = rgb(23, 25, 28), B = L(blk, 2.2, 0.62), zinc = rgb(66, 70, 74), Z = L(zinc, 0.45, 0), gr = rgb(46, 88, 82), gd = rgb(26, 54, 52), y1 = 3.5, y2 = 9.6;
    for (const g of fs) {
    if (g.n[0] * f.n[0] + g.n[1] * f.n[1] > 0.9) continue;
    const back = g.n[0] * f.n[0] + g.n[1] * f.n[1] < -0.9, right = !back && Math.hypot(g.a[0] - f.xz(W)[0], g.a[1] - f.xz(W)[1]) < 1, H = back ? 12.5 : right ? 14.6 : 10.2, holes: Hole[] = [];
    for (let u = 2.2; u + 1.6 < g.len; u += 3.6) for (const y of [4.4, 7.4, 10.4]) if (y + 1.6 < H) holes.push({ u0: u, u1: u + 1.6, y0: y, y1: y + 1.7 });
    const under = back ? 0 : 6;
    g.wall('metal', 0, g.len, y1, H, holes, L(rgb(96, 100, 102), 1.2, 1.5));
    g.rect('conc', right ? under : 0, right ? g.len : g.len - under, 0, y1, 0, L(rgb(104, 106, 106)));
    for (const h of holes) {
      g.reveal('metal', h, 0.12, L(DARK));
      g.glass(h.u0, h.u1, h.y0, h.y1, -0.12, { nu: 2, nv: 1, col: gr, line: 0.05, dark: true, use: 1 });
    }
    if (right) k.detail(() => { for (const [u, y] of [[8.2, 6.2], [12, 6.2], [12, 9.2]]) cooler(g, u, y, 0.02); });
  }
  // under the house: a floor of blocks, a glass hall set 5.5 m back, two round columns
  const P0 = (u: number, y: number, d: number) => f.at(u, y, d);
  k.quad('stone', P0(0, 0.04, 0.1), P0(W, 0.04, 0.1), P0(W, 0.04, -6), P0(0, 0.04, -6), L(rgb(120, 120, 118), 0.6, 0.6));
  k.quad('metal', P0(0, y1, -6), P0(W, y1, -6), P0(W, y1, 0.3), P0(0, y1, 0.3), L(rgb(66, 68, 70), 1.2, 1.2));
  f.glass(0.2, W - 0.2, 0.05, y1, -5.8, { nu: 9, nv: 1, col: rgb(48, 56, 60), line: 0.05, dark: true, use: 3 });
  for (const u of [0.5, 6.2, W - 0.5]) k.tube('conc', ...f.xz(u, -0.8), 0.22, 0, y1, L(rgb(120, 122, 122)), 12);
  k.detail(() => { for (const u of [2, 5, 8, 11]) for (const d of [-1.6, -4]) f.box('lamp', u - 0.5, u + 0.5, y1 - 0.05, y1 - 0.02, d - 0.06, d + 0.06, L(rgb(236, 240, 244))); });
  // ---- the screen, 0.35 m proud: glass strips between black ones, both leaning to the right as they go up
  const D = 0.35;
  f.box('metal', -0.05, W + 0.05, y1 - 0.12, y1 + 0.12, -0.1, D + 0.05, L(shade(blk, 0.8)), true);
  k.quad('metal', ...lean(f, 0, W, y1, 0, W, y2, D - 0.03), L(shade(blk, 0.7)));
  for (const u of [0, W]) k.quad('conc', ...((u ? [f.at(u, y1, D), f.at(u, y1, -0.1), f.at(u, y2, -0.1), f.at(u, y2, D)] : [f.at(u, y1, -0.1), f.at(u, y1, D), f.at(u, y2, D), f.at(u, y2, -0.1)]) as [V3, V3, V3, V3]), B);
  const S: [number, number, number][] = [[0.15, 0.85, 1.1], [1.55, 0.7, 0.95], [2.85, 1.15, 0.8], [4.6, 0.5, 0.66], [5.65, 1.1, 0.5], [7.75, 1.05, 0.32], [9.65, 0.9, 0.12], [11.35, 0.75, 0]];
  let at = 0, lt = 0;
  for (const [u, w, by] of [...S, [W, 0, 0] as [number, number, number]]) {
    // (the black panel before this strip)
    k.quad('conc', ...lean(f, at, u, y1 + 0.12, lt, u + by, y2, D), B);
    if (w) {
      const N = 5, mix = (t: number) => [u + by * t, u + w + by * t], R = rng(Math.round(u * 10));
      for (let i = 0; i < N; i++) {
        const a = i / N, b = (i + 1) / N, [p, q] = mix(a), [r, s] = mix(b), Y = (t: number) => y1 + 0.12 + (y2 - y1 - 0.12) * t;
        k.quad('glass', ...lean(f, p, q, Y(a), r, s, Y(b), D - 0.02), { col: R() < 0.3 ? gr : i === 2 || R() < 0.4 ? gd : shade(gr, 0.8), aux: [-0.03, 0.02, 1] }, [[i, i], [i + 1, i], [i + 1, i + 1], [i, i + 1]]);
      }
      k.detail(() => {
        for (const e of [0, w]) f.wire('metal', [[u + e, y1 + 0.12, D + 0.01], [u + e + by, y2, D + 0.01]], 0.05, L(DARK));
        for (const t of [0.2, 0.4, 0.6, 0.8]) f.box('metal', mix(t)[0], mix(t)[1], y1 + 0.12 + (y2 - y1 - 0.12) * t - 0.02, y1 + 0.12 + (y2 - y1 - 0.12) * t + 0.02, D - 0.03, D + 0.03, L(DARK));
      });
    }
    at = u + w, lt = u + w + by;
  }
  // ---- above it: a box of black panels on the right, a slot of glass under and in it, the balcony on the left
  const b0 = 5.6;
  f.glass(b0, W, y2, 10.2, 0.1, { nu: 6, nv: 1, col: gr, line: 0.04, dark: true, use: 1 });
  f.box('conc', b0, W + 0.05, 10.2, 13.6, -4, 0.55, B, true);
  f.glass(b0 + 0.5, W - 0.6, 11.9, 12.5, 0.56, { nu: 5, nv: 1, col: gr, line: 0.05, dark: true, use: 1 });
  f.glass(0.5, 3.4, y2, 11.0, -0.5, { nu: 4, nv: 1, col: gr, line: 0.05, dark: true, use: 1 });
  f.box('metal', 3.4, b0, y2, 11.0, -2.5, -0.3, L(shade(blk, 0.8)));
  f.rect('inn', 1.6, b0, 11.2, 13.4, -2.4, { col: rgb(120, 84, 58), aux: [0.15, 2, 0.5] });
  f.box('conc', 1.4, b0, 10.95, 11.15, -2.5, 0.1, L(rgb(120, 90, 62)));
  k.detail(() => {
    for (let y = 11.2; y < 12.1; y += 0.16) f.box('conc', 1.7, b0, y, y + 0.12, 0, 0.05, L(rgb(146, 104, 68)), true);
    f.letters('y_seil', 0.7, 9.0, 0.5, { col: rgb(206, 178, 84), side: rgb(110, 88, 34), d: D + 0.35, t: 0.05, day: 0.1, night: 0.7, down: 1.25 });
    f.box('conc', 0.36, 1.04, 6.85, 9.6, D + 0.05, D + 0.34, B, true);
  });
  f.glass(b0, W - 0.3, 13.6, 14.8, -1.6, { nu: 6, nv: 1, col: gd, line: 0.05, dark: true, use: 1 });
  // the roof: one folded sheet, its long slope and its hanging peak, dark underneath
  const deep = -20.4, T: V2[] = [[-0.25, 9.9], [7.6, 15.8], [W + 0.6, 14.95]], th = 0.32;
  for (let i = 0; i < 2; i++) {
    const [a, b] = [T[i], T[i + 1]], out = 1.25, back = i ? -9 : deep, n = Math.ceil((b[0] - a[0]) / 0.45);
    k.quad('metal', f.at(a[0], a[1] + th, out), f.at(b[0], b[1] + th, out), f.at(b[0], b[1] + th, back), f.at(a[0], a[1] + th, back), Z);
    k.quad('metal', f.at(b[0], b[1], out), f.at(a[0], a[1], out), f.at(a[0], a[1], back), f.at(b[0], b[1], back), L(rgb(40, 42, 45), 0.6, 0));
    k.quad('metal', f.at(a[0], a[1], out), f.at(b[0], b[1], out), f.at(b[0], b[1] + th, out), f.at(a[0], a[1] + th, out), L(rgb(58, 61, 65)));
    if (i) k.quad('metal', f.at(b[0], b[1], out), f.at(b[0], b[1], back), f.at(b[0], b[1] + th, back), f.at(b[0], b[1] + th, out), L(rgb(58, 61, 65)));
    k.detail(() => {
      for (let j = 0; j <= n; j++) {
        const t = j / n, u = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t + th;
        k.bar('metal', f.at(u, y + 0.02, out), f.at(u, y + 0.02, back), 0.03, 0.05, L(shade(zinc, 0.85)));
      }
    });
  }
  k.cap('conc', inset(ring, 0.2), 12.4, L(rgb(110, 112, 112)));
}

/**
 * The café on the corner of 동교로: bands of dark flamed granite with great windows between them on three floors, a white cornice that kinks up to the
 * corner, a storey of grey brick over it; down the street the brick comes to the ground, five storeys of deep windows.
 */
export function graniteCafe(k: Kit) {
  const ring: V2[] = [[-201.15, -49.8], [-206.85, -44.3], [-209.3, -47.15], [-211.45, -45.65], [-218.4, -52.9], [-214.05, -59.25], [-209.4, -59.1]];
  const st = rgb(66, 66, 66), S = L(st, 0.9, 0), IN = L(shade(st, 0.7)), br = rgb(94, 88, 92), B = L(br), glassC = rgb(70, 78, 80), H = 15.6, white = L(rgb(196, 194, 190));
  const main = between(k, ring, [-218.4, -52.9], [-214.05, -59.25]), side = between(k, ring, [-214.05, -59.25], [-209.4, -59.1]), long = between(k, ring, [-209.4, -59.1], [-201.15, -49.8]);
  /** Granite bands with windows between u0 and u1, the café behind the lowest. */
  const cafe = (f: Face, u0: number, u1: number, bays: V2[], door = -1) => {
    const rows: V2[] = [[0.55, 3.55], [5.0, 7.35], [8.75, 10.55]], holes: Hole[] = bays.flatMap(([a, b]) => rows.map(([y0, y1]) => ({ u0: a, u1: b, y0, y1 })));
    f.wall('stone', u0, u1, 0, 11.3, holes, S);
    for (const h of holes) {
      f.reveal('stone', h, 0.35, IN);
      if (h.y0 < 1) fitOut(k, f, h.u0, h.u1, 0.55, h.y1, -0.33, ['cafe'], 263 + Math.round(h.u0));
      else if (h.y0 < 6) f.room(h.u0, h.u1, h.y0, h.y1, -0.33, 5, 2.6, 0, rgb(112, 98, 82));
      else f.glass(h.u0, h.u1, h.y0, h.y1, -0.33, { nu: 2, nv: 1, col: f === main ? rgb(122, 112, 136) : glassC, line: 0.03, dark: true, use: 2 });
      k.detail(() => f.frame(h, -0.36, 0.06, 0.08, L(DARK), h.y0 < 1 ? { u: [(h.u0 + h.u1) / 2] } : {}));
    }
    // the bands stand a little proud of the piers and throw their joints
    for (const y of [3.75, 7.55]) f.box('stone', u0, u1, y, y + 1.05, -0.05, 0.07, S);
    k.detail(() => {
      for (const [i, [a]] of bays.entries()) for (const y of [3.0, 6.6, 9.9]) {
        f.box('metal', a - 0.3, a - 0.18, y, y + 0.34, 0.02, 0.14, L(DARK), true);
        if (i || y > 4) f.wash(a - 0.5, a + 0.05, y - 0.05, y - 1.3, 0.02, rgb(120, 96, 60));
      }
      if (door >= 0) {
        f.box('metal', door, door + 1.15, 0.2, 3.3, -0.05, 0.06, L(rgb(52, 50, 48)));
        f.plate('face', Array.from({ length: 14 }, (_, i) => [door + 0.57 + Math.cos(i * 0.449) * 0.24, 2.35 + Math.sin(i * 0.449) * 0.24] as V2), 0.06, 0.08, G(rgb(196, 170, 130), 0.12, 0.6), L(DARK));
      }
    });
    for (let i = 0; i < 2; i++) f.box('stone', u0, u1, 0, 0.36 - i * 0.18, 0, 0.35 + i * 0.32, L(rgb(110, 110, 108)));
  };
  const cut = 4.75;
  const left = Math.hypot(main.a[0] + 214.05, main.a[1] + 59.25) < 0.5; // (is the corner this face's left end?)
  const U = (u: number, v: number): V2 => (left ? [u, v] : [main.len - v, main.len - u]);
  cafe(main, ...U(0, cut), [U(1.05, cut - 0.25)], left ? 0.08 : main.len - 1.0);
  cafe(side, 0, side.len, [[0.7, side.len - 0.35]]);
  cafe(long, 0, long.len, [[0.4, 4.2], [5.0, 8.4], [9.2, long.len - 0.5]]);
  // the white cornice: rises towards the corner, a thin dark line under it
  for (const [f, a, b, y0, y1] of [[main, ...U(0, cut), left ? 12.0 : 11.55, left ? 11.55 : 12.0], [side, 0, side.len, 12.0, 12.0], [long, 0, long.len, 12.0, 12.0]] as [Face, number, number, number, number][]) {
    f.plate('conc', [[a, 11.3], [b, 11.3], [b, y1 + 0.25], [a, y0 + 0.25]], -0.1, 0.16, white, white, 'conc');
    f.plate('metal', [[a - 0.1, y0 + 0.25], [b + 0.1, y1 + 0.25], [b + 0.1, y1 + 0.4], [a - 0.1, y0 + 0.4]], -0.1, 0.32, L(DARK));
  }
  // the brick storey over it and the brick house beside it
  const storey = (f: Face, a: number, b: number, n: number) => {
    const w = (b - a) / n, holes = Array.from({ length: n }, (_, i) => ({ u0: a + i * w + w * 0.16, u1: a + (i + 1) * w - w * 0.16, y0: 13.0, y1: 14.5 }));
    f.wall('brick', a, b, 11.9, H, holes, B);
    for (const h of holes) f.reveal('brick', h, 0.3, L(shade(br, 0.7))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.28, { nu: 3, nv: 1, col: rgb(96, 140, 140), line: 0.05, dark: false, use: 0 });
  };
  storey(main, ...U(0, cut), 1);
  storey(side, 0, side.len, 1);
  storey(long, 0, long.len, 3);
  {
    const f = main, [a, b] = U(cut, main.len), top = 16.6, holes: Hole[] = [4.6, 7.6, 10.6, 13.6].map((y) => ({ u0: a + 0.45, u1: b - 0.45, y0: y, y1: y + 1.75 })), door: Hole = { u0: a + 0.35, u1: b - 0.35, y0: 0.05, y1: 3.2 };
    f.wall('brick', a, b, 0, top, [...holes, door], B, 0.02);
    for (const h of holes) f.reveal('brick', h, 0.55, L(shade(br, 0.6)), 0.02), f.glass(h.u0, h.u1, h.y0, h.y1, -0.5, { nu: 2, nv: 1, col: rgb(54, 58, 62), line: 0.05, dark: true, use: 0 });
    f.reveal('brick', door, 1.6, L(shade(br, 0.6)), 0.02);
    f.glass(door.u0, door.u1, 0.05, 2.5, -1.5, { nu: 2, nv: 1, col: rgb(50, 54, 56), line: 0.06, dark: false, use: 3 });
    f.rect('metal', door.u0, door.u1, 2.5, 3.2, -1.5, L(DARK));
    lightbox(f, a + 0.1, b - 0.1, 3.35, 4.1, 0.02, 0.22, rgb(30, 28, 34), { day: 0.1, night: 0.4 });
    f.letters('y_coin', (a + b) / 2, 3.5, 0.42, { col: rgb(214, 176, 62), side: rgb(150, 60, 70), d: 0.22, t: 0.07, day: 0.2, night: 1.5, fit: (b - a) * 0.8 });
    blade(k, f, left ? b - 0.12 : a + 0.12, 4.4, 5.5, 0.15, 0.7, rgb(186, 52, 92), (s) => { s.letters('y_coin2', s.len / 2, 4.8, 0.26, { col: rgb(246, 236, 240), d: 0.004, t: 0.01, day: 0.3, night: 1.4 }); });
    blade(k, f, left ? a + 0.12 : b - 0.12, 0.9, 3.1, 0.12, 0.42, rgb(232, 230, 224), (s) => { s.letters('y_noraebang', s.len / 2, 2.6, 0.24, { col: rgb(176, 56, 60), d: 0.004, t: 0.01, day: 0.1, night: 0.5, down: 1.3 }); });
    k.detail(() => { f.box('metal', a, b, top, top + 0.1, -0.3, 0.08, L(rgb(150, 150, 150))); });
  }
  for (const f of k.faces(ring)) {
    if ([main, side, long].some((q) => Math.hypot(q.a[0] - f.a[0], q.a[1] - f.a[1]) < 0.1)) continue;
    const n = Math.max(1, Math.floor(f.len / 3)), holes: Hole[] = f.len < 3 ? [] : Array.from({ length: n }, (_, i) => [4.6, 7.6, 10.6].map((y) => ({ u0: ((i + 0.5) * f.len) / n - 0.6, u1: ((i + 0.5) * f.len) / n + 0.6, y0: y, y1: y + 1.4 }))).flat();
    f.wall('brick', 0, f.len, 0, H, holes, B);
    for (const h of holes) f.reveal('brick', h, 0.12, IN), f.glass(h.u0, h.u1, h.y0, h.y1, -0.12, { nu: 2, nv: 1, col: glassC, line: 0.04, use: 0 });
  }
  k.roof('brick', ring, H, 0.8, 0.25, B);
  roofGear(k, long, 7.5, -6, H - 0.8, 263);
  // its name in solid letters at the street end of the third floor, a lit one behind the glass
  const mid = (U(0, cut)[0] + U(0, cut)[1]) / 2;
  main.letters('y_hollos', mid + (left ? 1.2 : -1.2), 10.75, 0.42, { col: rgb(176, 48, 62), side: rgb(90, 28, 34), d: 0.06, t: 0.1, day: 0.1, night: 1.2, fit: 1.9 });
  side.letters('y_hollos', side.len / 2, 4.0, 0.42, { col: rgb(226, 222, 214), side: rgb(110, 108, 104), d: 0.08, t: 0.08, day: 0.12, night: 1.2, fit: 2.8 });
  long.letters('y_hollos', 6.6, 4.0, 0.42, { col: rgb(226, 222, 214), side: rgb(110, 108, 104), d: 0.08, t: 0.08, day: 0.12, night: 1.2, fit: 2.8 });
  k.detail(() => {
    // olive trees in pots, a board on legs before the café
    for (const [i, u] of [1.4, 2.6].entries()) {
      const p = main.xz(left ? u + 0.6 : main.len - u - 0.6, 1.1);
      k.tube('conc', p[0], p[1], 0.24, 0, 0.5, L(rgb(196, 190, 178)), 10);
      k.shrub(p[0], 0.7, p[1], 0.6, 263 + i);
    }
  });
}

/**
 * The estate agent's corner: five storeys of orange brick, cut corners, steel windows behind black frames, a collar of dark green tiles for a roof; at its
 * back a round stair with a gable. Round the foot a yellow board and a blue one under it, a green awning on the side street.
 */
export function orangeBrick(k: Kit) {
  const ring: V2[] = [[-466.9, -453.7], [-466.1, -451.95], [-464.55, -452.6], [-460.35, -446.35], [-468.3, -441.05], [-472.0, -446.75], [-471.35, -450.5]];
  const br = rgb(128, 90, 66), B = L(br), H = 14.2, tile = L(rgb(46, 66, 58), 0.3, 0.22), gls = rgb(76, 104, 100), IR = L(DARK), R = rng(1793);
  const A = between(k, ring, [-471.35, -450.5], [-466.9, -453.7]), C = between(k, ring, [-472, -446.75], [-471.35, -450.5]), D = between(k, ring, [-468.3, -441.05], [-472, -446.75]);
  for (const f of k.faces(ring)) {
    const is = (g: Face) => Math.hypot(g.a[0] - f.a[0], g.a[1] - f.a[1]) < 0.1, street = is(A) || is(C) || is(D), n = f.len < 2.5 ? 0 : is(D) ? 2 : is(A) ? 2 : 1, w = f.len / Math.max(1, n), holes: Hole[] = [];
    for (let i = 0; i < n; i++) for (const [j, y] of [4.6, 7.35, 10.1, 12.35].entries()) {
      const ww = is(C) ? 1.9 : is(D) && i === (0) ? 1.0 : 1.55, hh = j === 3 ? 1.15 : 1.45;
      holes.push({ u0: (i + 0.5) * w - ww / 2, u1: (i + 0.5) * w + ww / 2, y0: y, y1: y + hh });
    }
    f.wall('brick', 0, f.len, street ? 3.3 : 0, H, holes, B);
    for (const h of holes) {
      f.reveal('brick', h, 0.16, L(shade(br, 0.6)));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.14, { nu: 2, nv: 1, col: gls, line: 0.04, dark: true, use: 1 });
      k.detail(() => {
        f.frame({ u0: h.u0 - 0.05, u1: h.u1 + 0.05, y0: h.y0 - 0.05, y1: h.y1 + 0.05 }, 0, 0.06, 0.05, IR);
        // a grille over the lower half, a course of standing bricks over the head
        for (const y of [0.16, 0.34, 0.52]) f.box('metal', h.u0, h.u1, h.y0 + y, h.y0 + y + 0.02, 0.04, 0.06, IR);
        for (let u = h.u0; u < h.u1; u += 0.16) f.box('metal', u, u + 0.018, h.y0, h.y0 + 0.54, 0.04, 0.06, IR);
        f.box('brick', h.u0 - 0.12, h.u1 + 0.12, h.y1 + 0.08, h.y1 + 0.3, 0, 0.03, L(shade(br, 0.85)));
        if (street && R() < 0.3) cooler(f, h.u1 + 0.5, h.y0 - 0.3, 0.02);
      });
    }
    if (street) k.detail(() => {
      // the corners' toothed bricks, course on course
      for (const u of [0, f.len]) for (let y = 3.6; y < H - 0.3; y += 0.3) f.box('brick', Math.max(0, u - 0.28), Math.min(f.len, u + 0.28), y, y + 0.15, 0, 0.04, L(shade(br, 0.92)));
      for (const y of [6.7, 9.45, 12.05]) f.box('brick', 0, f.len, y, y + 0.14, 0, 0.05, L(shade(br, 1.12)));
    });
    // the collar of tiles, steep
    const e = 0.45;
    k.quad('metal', f.at(-0.2, H - 0.1, e), f.at(f.len + 0.2, H - 0.1, e), f.at(f.len, H + 0.95, -0.1), f.at(0, H + 0.95, -0.1), tile);
    k.quad('metal', f.at(0, H - 0.1, 0), f.at(f.len, H - 0.1, 0), f.at(f.len + 0.2, H - 0.1, e), f.at(-0.2, H - 0.1, e), L(rgb(120, 116, 106)));
  }
  k.roof('brick', ring, H + 0.9, 0.7, 0.2, B);
  // the round stair with its gable at the back end of the front
  {
    const f = A, flip = Math.hypot(f.a[0] + 471.35, f.a[1] + 450.5) < 0.5, c = flip ? f.len - 1.0 : 1.0, p = f.xz(c, -0.5), r = 1.35;
    k.tube('brick', p[0], p[1], r, 3.3, H + 1.4, B, 18);
    for (const y of [6, 9, 12]) { const q = 0.0; f.glass(c - 0.4 + q, c + 0.4 + q, y, y + 1.3, r - 0.48, { nu: 1, nv: 2, col: gls, line: 0.05, dark: true, use: 3 }); }
    const a: Arch = { u0: c - 0.42, u1: c + 0.42, y0: H + 1.5, y1: H + 2.9, spring: H + 2.4 };
    archWall(k, f, 'brick', c - 1.35, c + 1.35, H + 1.3, H + 3.2, [a], B, 0.3, L(shade(br, 0.7)), r - 0.55);
    archHead(k, f, a, r - 0.8, gls);
    f.glass(a.u0, a.u1, a.y0, a.spring, r - 0.8, { nu: 1, nv: 1, col: gls, line: 0.05, dark: true, use: 3 });
    archBand(f, { u0: c - 1.35, u1: c + 1.35, y0: H + 1.4, y1: H + 4.0, spring: H + 3.2 }, 0.16, r - 0.4, 'conc', L(rgb(150, 142, 128)));
    f.plate('brick', [[c - 1.35, H + 3.2], [c + 1.35, H + 3.2], ...Array.from({ length: 11 }, (_, i) => [c + 1.35 * Math.cos((i * Math.PI) / 10), H + 3.2 + 0.8 * Math.sin((i * Math.PI) / 10)] as V2)], r - 0.85, r - 0.55, B, B, 'brick');
  }
  // ---- the foot: glass between brick piers, the boards round the corner
  const yel = rgb(196, 166, 66), blu = rgb(48, 70, 140);
  for (const [f, id, kind, ink] of [[A, 'y_estate', 'office', rgb(60, 58, 110)], [C, 'y_land', 'office', rgb(170, 60, 54)], [D, 'y_gim', 'cafe', rgb(236, 232, 214)]] as [Face, string, 'office' | 'cafe', RGB][]) {
    const green = f === D;
    for (const u of [0, f.len - 0.5]) f.box('brick', u, u + 0.5, 0, 3.4, -0.4, 0.02, L(shade(br, 0.8)));
    f.box('stone', 0, f.len, 0, 0.12, -0.4, 0.1, L(rgb(140, 138, 132)));
    f.rect('metal', 0, f.len, 2.6, 3.4, -0.1, L(DARK));
    fitOut(k, f, 0.5, f.len - 0.5, 0.12, 2.65, -0.12, [kind], 1793 + Math.round(f.len));
    if (green) {
      k.quad('metal', f.at(0.1, 2.5, 1.0), f.at(f.len - 0.1, 2.5, 1.0), f.at(f.len - 0.1, 3.5, 0.05), f.at(0.1, 3.5, 0.05), L(rgb(48, 112, 76)));
      f.box('metal', 0.1, f.len - 0.1, 2.25, 2.5, 0.97, 1.0, L(rgb(48, 112, 76)), true);
      f.letters(id, f.len / 2, 3.62, 0.5, { col: ink, side: rgb(40, 70, 52), d: 0.08, t: 0.1, day: 0.15, night: 1.0, fit: 3 });
    } else {
      lightbox(f, -0.05, f.len + 0.05, 3.2, 4.15, 0.02, 0.28, yel, { day: 0.1, night: 0.6 });
      lightbox(f, -0.05, f.len + 0.05, 2.8, 3.2, 0.02, 0.3, blu, { day: 0.1, night: 0.6 });
      f.letters(id, f === A ? f.len / 2 + (Math.hypot(f.a[0] + 471.35, f.a[1] + 450.5) < 0.5 ? -0.85 : 0.85) : f.len / 2, 3.42, 0.52, { col: ink, d: 0.29, t: 0.03, day: 0.12, night: 0.4, fit: f === A ? 3 : Math.min(f.len * 0.8, 3.6) });
      f.letters('y_sale', f.len / 2, 2.89, 0.22, { col: rgb(236, 236, 232), d: 0.31, t: 0.01, day: 0.2, night: 0.8, fit: f.len * 0.62 });
    }
    k.detail(() => {
      f.frame({ u0: 0.5, u1: f.len - 0.5, y0: 0.12, y1: 2.65 }, -0.14, 0.06, 0.1, L(rgb(170, 172, 172)), { u: [f.len / 2] });
      // listings taped over the glass
      if (!green) for (let i = 0; i < 6; i++) f.rect('face', 0.65 + (i % 3) * 0.34, 0.93 + (i % 3) * 0.34, 1.2 + Math.floor(i / 3) * 0.45, 1.58 + Math.floor(i / 3) * 0.45, -0.06, G(rgb(232, 230, 222), 0.1, 0.25)), f.rect('face', 0.65 + (i % 3) * 0.34, 0.93 + (i % 3) * 0.34, 1.5 + Math.floor(i / 3) * 0.45, 1.58 + Math.floor(i / 3) * 0.45, -0.055, G(rgb(170, 70, 60), 0.1, 0.25));
    });
  }
  const f = C;
  blade(k, f, f.len - 0.3, 4.2, 6.6, 0.2, 0.72, yel, (s) => { s.letters('y_estate_v', s.len / 2, 5.85, 0.6, { col: rgb(170, 60, 54), d: 0.004, t: 0.01, day: 0.12, night: 0.6, down: 1.15 }); });
  k.detail(() => {
    // the standing board, a mail box, meters and pipes on the side
    f.box('metal', 0.4, 1.0, 0, 1.25, 1.3, 1.6, L(yel), true);
    f.letters('y_estate_v', 0.7, 0.8, 0.3, { col: rgb(170, 60, 54), d: 1.605, t: 0.01, day: 0.12, night: 0.4, down: 1.2 });
    for (const g of [A, D]) g.wire('metal', [[g.len - 0.7, 3.5, 0.05], [g.len - 0.7, H - 0.2, 0.05]], 0.09, L(rgb(170, 168, 160)));
  });
}

/**
 * The grey house at the junction: walls of big dull panels, blank at the corner, then two bays of windows six panes each through three storeys; along
 * the side street a dark curtain; a paler top floor set with black dormer boxes, a white board over a restaurant below.
 */
export function gridGrey(k: Kit) {
  const ring: V2[] = [[-442.7, -369.3], [-433.2, -376.85], [-428.15, -369.8], [-429.1, -364.75], [-435.65, -360.15]];
  const gp = rgb(80, 82, 83), P = L(gp, 2.3, 0.86), H = 13.9, H2 = 16.9, sky = rgb(56, 78, 102), IR = L(rgb(30, 32, 35)), pale = L(rgb(136, 138, 138), 2.3, 0.86);
  const main = between(k, ring, [-433.2, -376.85], [-428.15, -369.8]), side = between(k, ring, [-442.7, -369.3], [-433.2, -376.85]);
  const near = Math.hypot(main.a[0] + 433.2, main.a[1] + 376.85) < 0.5, U = (a: number, b: number): V2 => (near ? [a, b] : [main.len - b, main.len - a]);
  for (const f of k.faces(ring)) {
    const m = Math.hypot(f.a[0] - main.a[0], f.a[1] - main.a[1]) < 0.1, s = Math.hypot(f.a[0] - side.a[0], f.a[1] - side.a[1]) < 0.1, holes: Hole[] = [];
    const bays: V2[] = m ? [U(2.7, 5.3), U(5.75, 8.35)] : s ? [[0.5, f.len / 2 - 0.15], [f.len / 2 + 0.15, f.len - 1.6]] : f.len > 4 ? [[f.len / 2 - 0.9, f.len / 2 + 0.9]] : [];
    if (m || s) for (const [a, b] of bays) for (const y of [4.45, 7.65, 10.85]) holes.push({ u0: a, u1: b, y0: y, y1: y + 2.55 });
    else for (const [a, b] of bays) for (const y of [4.8, 8, 11.2]) holes.push({ u0: a, u1: b, y0: y, y1: y + 1.5 });
    f.wall('metal', 0, f.len, m || s ? 3.3 : 0, H, holes, P);
    for (const h of holes) {
      f.reveal('metal', h, 0.2, L(shade(gp, 0.55)));
      const w = Math.max(2, Math.round((h.u1 - h.u0) / 0.95));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.18, { nu: w, nv: 2, col: s ? shade(sky, 0.6) : sky, line: 0.05, dark: true, use: 0 });
      k.detail(() => f.frame(h, -0.18, 0.09, 0.1, IR, { u: Array.from({ length: w - 1 }, (_, i) => h.u0 + ((i + 1) * (h.u1 - h.u0)) / w), y: [h.y0 + 1.3] }));
    }
    if (m || s) k.detail(() => { for (const y of [3.85, 7.05, 10.25]) f.box('metal', m ? U(2.6, 8.45)[0] : 0.4, m ? U(2.6, 8.45)[1] : f.len - 1.5, y + 3.18, y + 3.26, 0, 0.09, IR); });
    // the top floor, a hand's breadth in, black boxes with glass standing out of it
    f.box('metal', 0, f.len, H, H + 0.14, -0.4, 0.16, L(rgb(60, 62, 64)));
    f.wall('metal', 0, f.len, H, H2, [], pale, -0.14);
    if (m || s) for (const [a, b] of m ? [U(1.6, 3.3), U(5.0, 6.2)] : [[2, 4.6], [6.4, 9]] as V2[]) {
      f.box('metal', a, b, H + 0.5, H2 + 0.35, -0.2, 0.25, IR);
      f.glass(a + 0.1, b - 0.1, H + 0.6, H2 + 0.25, 0.26, { nu: 2, nv: 2, col: sky, line: 0.05, dark: true, use: 1 });
    }
  }
  k.roof('metal', inset(ring, 0.14), H2, 0.4, 0.2, pale);
  // ---- the foot: the way in under the corner, the restaurant's dark front with its white board
  for (const [f, a, b, kind] of [[main, ...U(2.5, main.len - 0.1), 'cafe'], [side, 0.3, side.len - 2.2, 'cafe']] as [Face, number, number, 'cafe'][]) {
    f.rect('metal', 0, f.len, 0, 3.4, -2.3, L(rgb(60, 60, 62), 0.9, 0.9));
    k.quad('metal', f.at(0, 3.3, -2.3), f.at(f.len, 3.3, -2.3), f.at(f.len, 3.3, 0), f.at(0, 3.3, 0), L(rgb(90, 92, 94), 1.2, 0.3));
    for (const u of [a, b]) f.box('metal', u - 0.12, u + 0.12, 0, 3.3, -2.3, 0.0, L(rgb(52, 46, 42)), true);
    f.box('metal', a, b, 2.75, 3.3, -0.4, -0.02, L(rgb(44, 40, 38)), true);
    f.box('conc', a, b, 0, 0.75, -0.42, -0.1, L(rgb(86, 48, 36)), true);
    fitOut(k, f, a + 0.12, b - 0.12, 0.05, 2.75, -0.24, [kind], 1881 + Math.round(f.len));
    k.detail(() => {
      f.frame({ u0: a + 0.12, u1: b - 0.12, y0: 0.75, y1: 2.75 }, -0.24, 0.06, 0.12, L(rgb(60, 48, 40)), { u: [a + (b - a) * 0.34, a + (b - a) * 0.67] });
      for (const t of [0.17, 0.5, 0.84]) {
        const u = a + (b - a) * t;
        f.wire('metal', [[u, 4.5, 0.02], [u, 4.62, 0.4]], 0.03, IR);
        f.box('metal', u - 0.12, u + 0.12, 4.5, 4.62, 0.34, 0.62, L(rgb(190, 160, 90)));
      }
    });
  }
  const [a, b] = U(3.1, 7.7);
  main.box('metal', a, b, 3.2, 4.3, 0.0, 0.14, L(rgb(200, 198, 192)));
  main.letters('y_yuna', (a + b) / 2, 3.52, 0.5, { col: rgb(40, 40, 42), side: rgb(20, 20, 22), d: 0.14, t: 0.05, day: 0.02, night: 0.1, fit: 1.5 });
  k.detail(() => {
    main.frame({ u0: (a + b) / 2 - 0.95, u1: (a + b) / 2 + 0.95, y0: 3.36, y1: 4.16 }, 0.14, 0.04, 0.03, IR);
    for (const u of [a + 0.8, b - 0.8]) main.wash(u - 0.6, u + 0.6, 4.3, 3.2, 0.15, rgb(120, 104, 74));
    for (let i = 0; i < 3; i++) cooler(side, side.len - 1.4, 0.1 + i * 0.75, 0.02);
    main.wire('metal', [[U(0.3, 0.3)[0], 0.1, 0.06], [U(0.3, 0.3)[0], H, 0.06]], 0.08, L(rgb(96, 98, 100)));
  });
}

/**
 * The boarded house at the sharp corner: dark red-brown boards laid flat over the upper floor, four tall strips of upright slats let into them; under it
 * white roughcast piers with a coloured sheet over every window.
 */
export function boardHouse(k: Kit) {
  const ring: V2[] = [[-681.9, -202.25], [-688.85, -192.6], [-697.9, -202.8], [-692.65, -210.6], [-688.05, -207.55], [-688.6, -206.65]];
  const wd = rgb(70, 42, 36), W = L(wd, 40, 0.17), S = L(shade(wd, 0.8)), st = L(rgb(188, 184, 174)), H = 8.3, y1 = 3.05;
  const f = between(k, ring, [-688.85, -192.6], [-697.9, -202.8]), lane = between(k, ring, [-681.9, -202.25], [-688.85, -192.6]);
  // u counted from the sharp corner
  const first = Math.hypot(f.a[0] + 688.85, f.a[1] + 192.6) < 0.5, U = (a: number, b: number): V2 => (first ? [a, b] : [f.len - b, f.len - a]);
  const strips = [2.0, 5.0, 8.0, 11.2].map((a) => U(a, a + 1.25)), wins = [U(0.95, 3.6), U(4.3, 6.2), U(6.9, 9.0), U(9.8, 13.0)];
  f.wall('metal', 0, f.len, y1, H, strips.map(([a, b]) => ({ u0: a, u1: b, y0: y1 + 0.1, y1: H - 0.9 })), W, 0.12);
  f.wall('conc', 0, f.len, 0, y1, wins.map(([a, b]) => ({ u0: a, u1: b, y0: 0.32, y1: y1 - 0.05 })), st);
  k.quad('metal', f.at(0, y1, -0.05), f.at(f.len, y1, -0.05), f.at(f.len, y1, 0.12), f.at(0, y1, 0.12), S);
  for (const [a, b] of strips) {
    f.reveal('metal', { u0: a, u1: b, y0: y1 + 0.1, y1: H - 0.9 }, 0.13, S, 0.12);
    f.rect('metal', a, b, y1 + 0.1, H - 0.9, 0.0, L(shade(wd, 0.5)));
    f.glass(a + 0.1, b - 0.1, y1 + 1.2, H - 1.6, 0.01, { nu: 2, nv: 1, col: rgb(120, 128, 130), line: 0.05, dark: true, use: 0 });
    for (let u = a + 0.05; u < b - 0.02; u += 0.15) f.box('metal', u, u + 0.05, y1 + 0.1, H - 0.9, 0.02, 0.13, S);
  }
  const R = rng(2798);
  for (const [i, [a, b]] of wins.entries()) {
    const c = [rgb(66, 88, 158), rgb(206, 138, 84), rgb(204, 84, 134), rgb(52, 144, 162)][i], h = { u0: a, u1: b, y0: 0.32, y1: y1 - 0.05 }, m = (a + b) / 2, r = Math.min(0.72, (b - a) * 0.36);
    f.reveal('conc', h, 0.3, st);
    f.rect('face', a, b, h.y0, h.y1, -0.24, G(c, 0.1, 0.5));
    k.detail(() => {
      f.frame(h, -0.26, 0.06, 0.08, L(DARK));
      // a pale disc and a little town of blocks on it, each sheet its own
      const disc = (q: number, col: RGB, d: number) => f.plate('face', Array.from({ length: 20 }, (_, j) => [m + Math.cos(j * 0.314) * q, 1.55 + Math.sin(j * 0.314) * q] as V2), d, d + 0.003, G(col, 0.1, 0.5));
      disc(r * 1.12, shade(c, 1.12), -0.236);
      disc(r * 0.92, shade(c, 1.25), -0.231);
      for (let j = 0; j < 9; j++) {
        const u = m + (R() - 0.5) * r * 1.1, y = 1.3 + R() * 0.45, w = 0.06 + R() * 0.12, t = 0.08 + R() * 0.2;
        f.rect('face', u - w, u + w, y, y + t, -0.225 + j * 0.0006, G([rgb(216, 212, 204), rgb(90, 96, 130), rgb(214, 176, 96), rgb(170, 84, 90)][j % 4], 0.1, 0.4));
      }
      f.letters('y_soon', m, h.y1 - 0.42, 0.16, { col: rgb(236, 234, 228), d: -0.236, t: 0.004, day: 0.15, night: 0.6 });
    });
  }
  // the lane: the boards go on, one door under them
  for (const g of k.faces(ring)) {
    if (Math.hypot(g.a[0] - f.a[0], g.a[1] - f.a[1]) < 0.1) continue;
    const is = Math.hypot(g.a[0] - lane.a[0], g.a[1] - lane.a[1]) < 0.1, near = Math.hypot(g.a[0] + 688.85, g.a[1] + 192.6) < 0.5, D: Hole[] = is ? [near ? { u0: 1.6, u1: 2.8, y0: 0.1, y1: 2.5 } : { u0: g.len - 2.8, u1: g.len - 1.6, y0: 0.1, y1: 2.5 }, { u0: g.len / 2 - 0.7, u1: g.len / 2 + 0.7, y0: 1.1, y1: 2.3 }] : [];
    g.wall('conc', 0, g.len, 0, y1, D, st);
    g.rect('metal', 0, g.len, y1, H, is ? 0.12 : 0, W);
    for (const [i, h] of D.entries()) g.reveal('conc', h, 0.2, st), g.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: i ? 2 : 1, nv: 1, col: rgb(54, 60, 62), line: 0.06, dark: true, use: 0 });
    if (is) k.detail(() => { cooler(g, g.len / 2 + 2.2, 0.1, 0.02); cooler(g, g.len / 2 + 2.2, 0.85, 0.02); });
  }
  k.roof('metal', ring, H, 0.35, 0.12, S);
  k.detail(() => {
    const [s0] = U(0.35, 0.75);
    f.box('metal', s0, s0 + 0.55, 3.45, 3.7, 0.13, 0.2, L(rgb(60, 84, 130)));
    f.box('metal', U(0.15, 0.7)[0], U(0.15, 0.7)[1], 1.75, 2.1, 0, 0.02, L(rgb(196, 160, 58)));
  });
}

/**
 * The upholsterer's: a brown brick house of four floors with a cut corner, small white windows, three humped dormers on the roof; red boards round the
 * foot over a sagging cream awning, rolls of cloth and a settee put out before them.
 */
export function upholstery(k: Kit) {
  const ring: V2[] = [[-474.6, -432.3], [-482.2, -425.8], [-486.2, -430.4], [-484.75, -431.6], [-489.2, -437.25], [-484.35, -440.85], [-480.05, -440.15]];
  const br = rgb(78, 58, 50), B = L(br), H = 13.1, IN = L(shade(br, 0.6)), wh = L(rgb(190, 190, 184)), gl = rgb(66, 84, 92);
  const cut = between(k, ring, [-484.35, -440.85], [-480.05, -440.15]), main = between(k, ring, [-489.2, -437.25], [-484.35, -440.85]), long = between(k, ring, [-480.05, -440.15], [-474.6, -432.3]);
  const same = (a: Face, b: Face) => Math.hypot(a.a[0] - b.a[0], a.a[1] - b.a[1]) < 0.1;
  for (const f of k.faces(ring)) {
    const street = [cut, main, long].some((g) => same(g, f)), H0: [number, number, number, number][] = [];
    if (same(f, main)) H0.push([0.8, 3.6, 4.5, 1.25], [0.9, 3.7, 7.1, 1.25], [0.9, 1.9, 9.9, 1.0], [2.4, 3.9, 9.8, 1.1]);
    else if (same(f, cut)) H0.push([1.2, 3.0, 4.6, 1.15], [1.1, 2.7, 7.2, 1.15], [0.9, 1.4, 10.4, 0.5]);
    else if (same(f, long)) for (const y of [4.6, 7.3, 10]) H0.push([1.2, 2.6, y, 1.2], [4.6, 6.2, y, 1.2], [7.4, 8.4, y, 1.2]);
    else if (f.len > 4) for (const y of [4.6, 7.3, 10]) H0.push([f.len / 2 - 0.7, f.len / 2 + 0.7, y, 1.2]);
    const holes = H0.map(([u0, u1, y, h]) => ({ u0, u1, y0: y, y1: y + h }));
    f.wall('brick', 0, f.len, street ? 3.0 : 0, H, holes, B);
    for (const h of holes) {
      f.reveal('brick', h, 0.14, IN);
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.12, { nu: h.u1 - h.u0 > 2 ? 3 : 2, nv: 1, col: gl, line: 0.05, dark: false, use: 1 });
      k.detail(() => f.frame(h, -0.1, 0.05, 0.07, wh));
    }
    f.box('conc', -0.05, f.len + 0.05, H, H + 0.16, -0.3, 0.14, L(rgb(84, 80, 76)));
    if (!street) continue;
    // ---- the foot
    for (const u of [0, f.len - 0.35]) f.box('brick', u, u + 0.35, 0, 3.0, -0.4, 0.02, B);
    f.rect('metal', 0, f.len, 2.55, 3.0, -0.08, L(DARK));
    fitOut(k, f, 0.35, f.len - 0.35, 0.05, 2.6, -0.12, ['clothes'], 1871 + Math.round(f.len));
    if (same(f, long)) continue;
    lightbox(f, 0.02, f.len - 0.02, 3.0, 3.85, 0.02, 0.3, rgb(146, 42, 46), { day: 0.05, night: 0.5 });
    f.letters('y_deco', f.len / 2, 3.33, 0.42, { col: rgb(220, 214, 204), d: 0.305, t: 0.03, day: 0.15, night: 1.0, fit: f.len * 0.72 });
    f.letters('y_deco2', f.len / 2, 3.07, 0.16, { col: rgb(220, 214, 204), d: 0.305, t: 0.01, day: 0.15, night: 1.0, fit: f.len * 0.5 });
    const aw = rgb(172, 152, 106), n = Math.round(f.len / 0.8);
    for (let i = 0; i < n; i++) {
      const a = (i * f.len) / n, b = ((i + 1) * f.len) / n, sag = (u: number) => 2.32 + 0.05 * Math.sin(u * 2.4), c = L(shade(aw, i % 2 ? 1 : 0.93));
      k.quad('metal', f.at(a, sag(a), 1.5), f.at(b, sag(b), 1.5), f.at(b, 2.98, 0.05), f.at(a, 2.98, 0.05), c);
      k.quad('metal', f.at(a, sag(a) - 0.26, 1.5), f.at(b, sag(b) - 0.26, 1.5), f.at(b, sag(b), 1.5), f.at(a, sag(a), 1.5), c);
    }
    f.letters('y_deco3', f.len / 2, 2.13, 0.16, { col: rgb(74, 58, 40), d: 1.51, t: 0.005, day: 0.02, night: 0.05, fit: f.len * 0.7 });
    k.detail(() => {
      const R = rng(Math.round(f.len * 100));
      for (const u of [0.1, f.len - 0.1]) f.wire('metal', [[u, 2.3, 1.48], [u, 1.9, 0.05]], 0.04, L(rgb(120, 118, 112)));
      // rolls of cloth on end, leaning on the glass
      for (let i = 0; i < 11; i++) {
        const u = 0.5 + i * 0.17, p = f.xz(u, 0.2 + R() * 0.08);
        k.tube('conc', p[0], p[1], 0.065, 0, 1.3 + R() * 0.55, L([rgb(150, 60, 56), rgb(172, 150, 104), rgb(66, 84, 100), rgb(108, 116, 82), rgb(190, 182, 166), rgb(120, 84, 60)][Math.floor(R() * 6)]), 8);
      }
    });
  }
  {
    // the settee at the corner, under its sheet
    const f = cut, s = L(rgb(170, 168, 160));
    k.detail(() => {
      f.box('conc', 0.9, 2.9, 0.1, 0.45, 1.5, 2.3, s, true);
      f.box('conc', 0.9, 2.9, 0.45, 0.85, 1.5, 1.72, s, true);
      for (const u of [0.9, 2.7]) f.box('conc', u, u + 0.2, 0.45, 0.65, 1.7, 2.3, s, true);
    });
    const end = Math.hypot(cut.a[0] + 480.05, cut.a[1] + 440.15) < 0.5 ? 0.12 : cut.len - 0.12;
    blade(k, f, end, 6.6, 9.4, 0.2, 0.75, rgb(190, 190, 184), (q) => { q.letters('y_noraebang', q.len / 2, 8.6, 0.36, { col: rgb(50, 54, 72), d: 0.004, t: 0.01, day: 0.1, night: 0.6, down: 1.35 }); });
  }
  k.roof('conc', ring, H + 0.1, 0.4, 0.2, L(rgb(84, 80, 76)));
  for (const [f, u] of [[cut, cut.len / 2], [main, 1.6], [main, 4.4]] as [Face, number][]) {
    const a: Arch = { u0: u - 0.5, u1: u + 0.5, y0: H + 0.35, y1: H + 1.15, spring: H + 0.8 };
    archWall(k, f, 'conc', u - 0.65, u + 0.65, H + 0.1, H + 1.3, [a], L(rgb(96, 94, 90)), 0.2, L(rgb(70, 68, 66)), -0.2);
    archHead(k, f, a, -0.4, gl);
    f.glass(a.u0, a.u1, a.y0, a.spring, -0.4, { nu: 2, nv: 1, col: gl, line: 0.06, dark: false, use: 1 });
    archBand(f, { u0: u - 0.65, u1: u + 0.65, y0: H, y1: H + 1.5, spring: H + 1.1 }, 0.1, 0, 'metal', L(rgb(52, 52, 54)));
    f.box('conc', u - 0.65, u + 0.65, H + 0.1, H + 1.28, -2.2, -0.42, L(rgb(80, 78, 76)));
  }
}
