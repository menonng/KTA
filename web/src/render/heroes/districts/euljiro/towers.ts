// The offices and the hotel round 을지로2가 네거리, on both sides of 삼일대로. Measured with cross.ts, on the same photographs.
import { fitOut } from '../../trades';
import { bankHall, camera, drain, meters } from '../ydp/fittings';
import { Face, rgb, rng, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { along, birch, column, curtain, DARK, foyer, foyers, G, nameOf, roofGear, glassPlate, hall, hedge, L, oblong, paintedPanes, put, ringOf, STEEL, sunk } from './parts';

/** To whole millimetres (Face.wall drops a strip whose edge rounds past its own). */
const mm = (y: number) => Math.round(y * 1000) / 1000;

/** Upright fins on a wall, w wide, standing d out, at every step from u0 to u1. */
function fins(f: Face, u0: number, u1: number, step: number, y0: number, y1: number | ((u: number) => number), w: number, d: number, col: RGB, low?: (u: number) => number) {
  const n = Math.max(1, Math.round((u1 - u0) / step));
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n, a = low ? low(u) : y0, b = typeof y1 === 'number' ? y1 : y1(u);
    if (b - a > 0.5) f.box('metal', u - w / 2, u + w / 2, a, b, 0, d, L(col));
  }
}

/**
 * 삼일대로 343: a tower in a net of silver bars, fourteen panes to its short side and two rows of them to a storey, an open band of
 * louvres round its head. Its lowest storeys are a smooth skirt of mirror glass that flares out over the columns of the ground floor.
 */
export function netTower(k: Kit) {
  const c: V2[] = [[5402.75, -840.55], [5459.95, -843.55], [5458.1, -878.5], [5400.9, -875.5]];
  const TOP = 119.6, HEAD = 113.8, HEM = 24.5, FOOT = 8.6, R = 1.96, glass = rgb(58, 72, 80), bar = L(rgb(140, 144, 146)), IN = 1.1;
  const outer = along(k, [...c, c[0]]);
  const inner = outer.map((f) => f.part(IN, f.len - IN, -IN)), feet: Face[] = [];
  for (const [i, f] of inner.entries()) {
    const n = Math.round(f.len / 2.42), rows = Math.round((HEAD - HEM) / R), slot = i === 1 ? f.len - 4.6 : f.len, N = i === 1 ? n - 2 : n;
    f.glass(0, slot, HEM, HEAD, 0, { nu: N, nv: rows, col: glass, line: 0.07, dark: true });
    for (let j = 0; j <= N; j++) f.box('metal', (slot * j) / N - 0.06, (slot * j) / N + 0.06, HEM, TOP, 0, 0.16, bar);
    for (let j = 0; j <= rows; j++) f.box('metal', 0, slot, HEM + j * ((HEAD - HEM) / rows) - 0.07, HEM + j * ((HEAD - HEM) / rows) + 0.07, 0, 0.13, bar);
    // the open band round the head: dark louvres behind the bars
    f.rect('metal', 0, f.len, HEAD, TOP - 0.5, -0.5, L(rgb(92, 90, 88), 0, 0.3));
    f.box('metal', 0, f.len, TOP - 0.5, TOP, -0.6, 0.18, bar);
    if (i === 1) {
      // a dark strip of glass up the north end of the avenue's front, and the black box of stone it stands on
      f.glass(slot + 0.1, f.len, 17, HEAD, -0.5, { nu: 3, nv: Math.round((HEAD - 17) / 3.92), col: rgb(34, 42, 48), line: 0.05 });
      f.box('stone', slot - 1.6, f.len + 0.9, 0, 17, -2, 1.1, L(rgb(38, 38, 40), 2.4, 1.6), true);
      put(f, 'finance', slot + 1.6, 14.2, 1.35, { down: 1.35, d: 1.12, t: 0.1, night: 1.1, col: rgb(222, 226, 230) });
    }
    // the skirt, flaring out to the map's outline
    const o = outer[i], a = f.at(0, HEM, 0), b = f.at(f.len, HEM, 0), m0 = f.at(-0.25, 15, 0.28), m1 = f.at(f.len + 0.25, 15, 0.28), p = o.at(0, FOOT, 0), q = o.at(o.len, FOOT, 0), G = { col: rgb(58, 72, 80), aux: [-0.012, 0.012, 0] as V3 };
    const nn = Math.round(f.len / 2.42);
    k.quad('glass', m0, m1, b, a, G, [[300, 3], [300 + nn, 3], [300 + nn, 7], [300, 7]]);
    k.quad('glass', p, q, m1, m0, G, [[300, 0], [300 + nn, 0], [300 + nn, 3], [300, 3]]);
    o.box('metal', 0, o.len, FOOT - 0.3, FOOT + 0.05, -0.3, 0.04, bar);
    const g = o.part(3.4, o.len - 3.4, -3.4);
    feet.push(g);
    const cn = Math.round((o.len - 3) / 8.2);
    for (let j = 0; j <= cn; j++) column(k, o.xz(1.5 + ((o.len - 3) * j) / cn, -1.2), 0.48, 0, FOOT, L(rgb(150, 152, 152)));
  }
  foyers(k, feet, 0, FOOT - 0.5, 9, { floor: rgb(138, 136, 130), wall: rgb(150, 146, 136), ceil: rgb(176, 174, 168), panel: rgb(132, 126, 114), desk: rgb(72, 70, 68), seat: rgb(84, 88, 94), name: 'finance' }, 51, { bay: 2.2, bars: [5.3], gates: { 0: [21, 30], 1: [10.5, 17], 2: [25], 3: [14] }, mirror: 1.5, crowd: [0.8, 1, 0.5, 0.5] });
  // lamps sunk in its soffit, cameras at the corners, lights at the posts' feet; pots, a stone with the name, bollards along the avenue
  const AV = outer[1];
  k.detail(() => {
    for (const o of outer) for (let u = 3; u < o.len - 1; u += 3.4) { const p = o.xz(u, -2.2); k.box('lamp', p[0], FOOT - 0.33, p[1], 0.13, 0.04, 0.13, 0, L(rgb(244, 236, 214)), true); }
    for (let u = 2; u < AV.len - 2; u += 2) { const p = AV.xz(u, -0.15); k.tube('metal', p[0], p[1], 0.07, 0, 0.85, L(rgb(132, 136, 138)), 10), k.tube('metal', p[0], p[1], 0.075, 0.66, 0.74, L(rgb(60, 62, 64)), 10); }
    for (const [o, us] of [[outer[1], [6.6, 21.5]], [outer[0], [12, 27, 42]], [outer[2], [14, 40]]] as [Face, number[]][]) for (const u of us) { const p = o.xz(u, -2); k.tube('stone', p[0], p[1], 0.5, 0.05, 0.6, L(rgb(112, 110, 106)), 14), k.shrub(p[0], 0.55, p[1], 0.62, 560 + Math.round(u)), k.shrub(p[0], 0.95, p[1], 0.42, 590 + Math.round(u)); }
  });
  for (const o of outer) { camera(o, 4, FOOT - 0.8, -3.3); for (let u = 1.5; u < o.len; u += 8) o.wash(u - 0.9, u + 0.9, 0.2, 5, -0.7, rgb(60, 62, 60)); }
  k.cap('metal', c, FOOT - 0.28, L(rgb(128, 128, 124), 1.2, 1.2), true);
  k.cap('stone', c, 0.05, L(rgb(128, 126, 122), 0.9, 0.9));
  const top = [inner[0].a, inner[1].a, inner[2].a, inner[3].a] as V2[];
  k.roof('metal', top, TOP, 4.6, 0.4, bar);
  k.box('metal', 5430, TOP - 4.6, -859.5, 15, 4.2, 9, 0.052, L(rgb(150, 154, 156), 1.5, 0));
  k.detail(() => {
    for (let i = 0; i < 6; i++) column(k, [5418 + i * 5, -859], 1.5, TOP - 0.4, TOP + 0.3, L(DARK));
  });
  roofGear(k, inner[0], TOP - 4.6, { units: [3, -6, 5], house: [44, 50, -10, -5], tank: [50, -26], vents: [[5, -28], [8, -29], [30, -4]], duct: [12, 30, -5.6] });
  k.detail(() => { for (const f of inner) for (let u = 2; u < f.len; u += 6) f.box('face', u - 0.3, u + 0.3, HEAD + 0.25, HEAD + 0.34, -0.3, -0.2, G(rgb(206, 210, 212), 0, 0.9)); });
  put(inner[1], 'financeEn', 12, HEAD + 1.5, 2.2, { d: 0.18, t: 0.12, col: rgb(196, 92, 52), night: 1 });
}

/**
 * 을지로 100: two towers of fine upright lines. Strips of white panel between slits of glass, each strip broken every other storey and
 * shifted by half its width; part of each long front is plain glass behind thin fins; the ends have level bands. A card company's
 * name over the lobby, whose walls of pale wood show through tall clear glass.
 */
export function twinLines(k: Kit) {
  const R = rng(5), TOP = 103, FOOT = 9.2, FH = 3.92, glass = rgb(42, 56, 66), white = L(rgb(150, 153, 156)), grey = L(rgb(104, 108, 112)), rows = Math.round((TOP - 4.6 - FOOT) / FH);
  const strips = (f: Face, u0: number, u1: number, top: number) => {
    const n = Math.round((u1 - u0) / 1.42), w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) {
      const odd = i % 2 ? FH : 0;
      f.box('metal', u0 + i * w - 0.04, u0 + i * w + 0.04, FOOT, top, 0, 0.26, grey);
      for (let y = FOOT - odd, j = 0; y < top; y += FH * 2, j++) {
        const a = Math.max(FOOT, y), b = Math.min(top, y + FH * 2 - 0.02), s = j % 2 ? 0.16 : 0.44;
        if (b - a < 0.4) continue;
        f.rect('metal', u0 + (i + s) * w, u0 + (i + s) * w + 0.62, a, b, 0.17, white);
        k.detail(() => {
          // (the edge turned to the avenue)
          const e = u0 + (i + s) * w + (f.n[0] < 0 ? 0 : 0.62);
          new Face(k, f.xz(e, 0), f.xz(e, 0.17)).rect('metal', 0, 0.17, a, b, 0, grey);
        });
      }
    }
  };
  const tower = (w: number, e: number, s: number, n: number, split: number, own: number) => {
    const f = oblong(k, w, e, s, n), gl = TOP - 4.6, lob: Face[] = [];
    for (const [i, g] of f.entries()) {
      const nu = Math.round(g.len / 1.42);
      g.glass(0, g.len, FOOT, gl, 0, { nu, nv: rows, col: glass, line: 0.03 });
      g.rect('metal', 0, g.len, gl, TOP - 0.7, -1.6, L(rgb(120, 124, 128), 0, 0.34));
      g.box('metal', 0, g.len, TOP - 0.7, TOP, -0.5, 0.2, white);
      if (i === 1 || i === 3) {
        // the long fronts: lines, and beside the avenue's end smooth glass behind thin fins
        const c = i === 3 ? 4.3 : g.len - split - 4.3;
        strips(g, 0, c, TOP - 0.7), strips(g, c + split, g.len, TOP - 0.7);
        fins(g, c, c + split, 1.42, FOOT, gl, 0.07, 0.3, rgb(108, 112, 116));
        g.box('metal', c, c + split, gl - 0.1, gl + 0.25, 0, 0.3, white);
        k.detail(() => {
          // a few panes tipped open
          for (let q = 0; q < 14; q++) {
            const u = c + 1.42 * Math.floor(R() * (split / 1.42 - 1)), y = FOOT + FH * Math.floor(R() * rows);
            g.box('metal', u + 0.1, u + 1.3, y + 0.5, y + 1.5, 0.02, 0.1, L(rgb(34, 40, 46)));
          }
        });
      } else {
        // the ends: white bands, a dark slot by the corner to the avenue and the lines again past it
        const m = i === 0 ? 0 : g.len - 5.4, u0 = i === 0 ? 5.4 : 0, u1 = i === 0 ? g.len : g.len - 5.4;
        for (let y = 0; y < rows; y++) for (const o of [0, FH / 2]) g.box('metal', u0, u1, FOOT + y * FH + o, FOOT + y * FH + o + 0.95, 0, 0.32, o ? grey : white);
        g.box('metal', i === 0 ? 4.2 : g.len - 5.4, i === 0 ? 5.4 : g.len - 4.2, FOOT, TOP - 0.7, -0.2, 0.05, L(rgb(44, 50, 58)));
        strips(g, m + (i === 0 ? 0 : 1.2), m + (i === 0 ? 4.2 : 5.4), TOP - 0.7);
      }
      g.box('metal', 0, g.len, FOOT - 0.9, FOOT + 0.1, -0.4, 0.34, L(rgb(74, 80, 88)));
      // the lobby
      const l = g.part(2.6, g.len - 2.6, -2.6);
      lob.push(l);
      const cn = Math.max(1, Math.round((g.len - 3) / 9.4));
      for (let j = 0; j <= cn; j++) g.box('stone', 0.9 + ((g.len - 3) * j) / cn, 2.1 + ((g.len - 3) * j) / cn, 0, FOOT, -1.7, -0.5, L(rgb(150, 148, 144), 0, 1.2), true);
    }
    foyers(k, lob, 1, FOOT - 0.9, 9, { floor: rgb(160, 150, 134), wall: rgb(146, 126, 98), ceil: rgb(90, 80, 68), panel: rgb(148, 124, 92), ribs: true, slats: rgb(122, 98, 70), desk: rgb(112, 84, 58), seat: rgb(96, 104, 112), name: own === 61 ? 'card' : 'pine' }, own, { bay: 1.9, bars: [5.2], col: rgb(122, 126, 128), gates: { 0: [lob[0].len * 0.5], 1: [14, 40], 2: [lob[2].len * 0.5], 3: [18, 47] }, dark: 0.05, mirror: 1, crowd: own === 61 ? [0.3, 0.15, 0.5, 1] : [0.2, 0.15, 0.3, 0.3] });
    for (const g of [f[0], f[2], f[3]]) camera(g, 4, FOOT - 1.4, -2.5);
    const r = ringOf(w, e, s, n);
    k.cap('metal', r, FOOT - 0.88, L(rgb(186, 184, 178), 1.4, 1.4), true);
    k.cap('stone', r, 0.05, L(rgb(142, 140, 136), 0.9, 0.9));
    k.detail(() => {
      for (let z = n + 2; z < s - 1; z += 3.6) for (const x of [w + 1.2, e - 1.2]) k.box('lamp', x, FOOT - 0.94, z, 0.14, 0.03, 0.14, 0, L(rgb(236, 218, 178)), true);
    });
    k.cap('conc', r, TOP - 4.6, L(rgb(120, 120, 116)));
    k.box('metal', (w + e) / 2, TOP - 4.6, (s + n) / 2, (e - w) * 0.3, 3.8, (s - n) * 0.36, 0, L(rgb(160, 164, 166), 1.4, 0));
    roofGear(k, f[0], TOP - 4.6, { units: [3, -6.5, 6], house: [f[0].len - 9, f[0].len - 4, -9, -4], tank: [f[0].len - 6, -(s - n) + 7], vents: [[4, -(s - n) + 5], [7, -(s - n) + 6]], duct: [5, 15, -(s - n) + 10] });
    return f;
  };
  const a = tower(5517.8, 5555, -886.7, -952.9, 25, 61), b = tower(5569, 5599.8, -904.6, -965.9, 22, 71);
  // names over the lobby of the western one, on both sides of its corner
  put(a[3], 'card', 3.4, FOOT + 0.2, 1.3, { align: 'left', d: 0.36, t: 0.12 });
  put(a[3], 'pay', 12.6, FOOT + 0.25, 1.1, { align: 'left', d: 0.36, t: 0.12, col: rgb(168, 196, 224) });
  put(a[2], 'card', a[2].len - 3.4, FOOT + 0.2, 1.3, { align: 'right', d: 0.36, t: 0.12 });
  put(a[2], 'card', 8.6, TOP - 4, 2.6, { d: 0.25, t: 0.2 });
  put(b[2], 'pine', 14, FOOT - 0.7, 0.62, { d: 0.36, t: 0.06 });
  // a strip of green along the western one's lobby
  hedge(k, a[3], 6, 16, 0.7, 1.9, 0.35, 5, L(rgb(120, 118, 114), 1.2, 0)), hedge(k, a[3], 20.5, 47.5, 0.7, 1.9, 0.35, 15, L(rgb(120, 118, 114), 1.2, 0));
  // birches out of the bed, small floods on the strip of turf behind it; the emblem and the name again big on the glass of the hall
  for (let i = 0; i < 9; i++) { const u = [7.5, 10.6, 14.6, 21.6, 25.4, 29.4, 34.6, 39.8, 45.6][i], p = a[3].xz(u, 1.3); birch(k, p[0], p[1], 7 + ((i * 5) % 4) * 0.7, 31 + i); }
  k.cap('conc', [a[3].xz(6, 0.68), a[3].xz(47.5, 0.68), a[3].xz(47.5, -0.3), a[3].xz(6, -0.3)], 0.07, L(rgb(66, 84, 42)));
  k.detail(() => { for (const u of [9, 15, 23, 31, 39, 46]) a[3].box('metal', u, u + 0.24, 0.07, 0.34, 0.3, 0.42, L(DARK), true), a[3].rect('lamp', u + 0.03, u + 0.21, 0.14, 0.3, 0.295, L(rgb(255, 238, 206))); });
  { const g = a[3].part(0, a[3].len, -2.5), o = Array.from({ length: 20 }, (_, i) => [31 + Math.cos(i * 0.31416) * 0.75, 4.1 + Math.sin(i * 0.31416) * 0.75] as V2); g.plate('face', o, 0.03, 0.07, G(rgb(206, 208, 206), 0.1, 0.8)), g.plate('metal', [[30.65, 3.75], [31.05, 3.8], [31.4, 4.45], [30.9, 4.4]], 0.07, 0.09, L(rgb(58, 74, 104))), put(g, 'card', 32.2, 3.7, 0.8, { align: 'left', d: 0.03, t: 0.04 }); }
  for (let u = 4; u < 60; u += 9.4) a[3].wash(u - 1, u + 1, 0.2, 5, -0.48, rgb(70, 64, 52));
  // two covered bridges between them
  for (const y of [13.1, 17]) {
    for (const z of [-918, -922.2]) {
      const g = z === -918 ? new Face(k, [5555, z], [5569, z]) : new Face(k, [5569, z], [5555, z]);
      g.glass(0, g.len, y + 0.5, y + 3.2, 0, { nu: 7, nv: 1, col: rgb(74, 92, 104), line: 0.04 });
      g.box('metal', 0, g.len, y, y + 0.5, -0.1, 0.1, white), g.box('metal', 0, g.len, y + 3.2, y + 3.5, -0.1, 0.1, white);
    }
    k.cap('metal', [[5555, -918], [5569, -918], [5569, -922.2], [5555, -922.2]], y + 3.5, grey);
    k.cap('metal', [[5555, -918], [5569, -918], [5569, -922.2], [5555, -922.2]], y, grey, true);
  }
}

/**
 * 을지로 82: blue glass whose corner to the crossing is folded: two creases run down from its top, one along each front, and the glass
 * between them leans out to the foot. A dark box of glass, six storeys, is pushed against it from the west.
 */
export function foldedTower(k: Kit) {
  const W = 5506.5, E = 5540.8, S = -1007.9, N = -1032.4, TOP = 97, BOX = 18.4, FOOT = 6.1, blue = rgb(28, 50, 72), pale = rgb(40, 60, 76), deep = rgb(13, 28, 42), P = 1.52, FH = 3.95;
  const s = new Face(k, [W, S], [E, S]), w = new Face(k, [W, N], [W, S]), e = new Face(k, [E, S], [E, N]), n = new Face(k, [E, N], [W, N]);
  const fin = rgb(92, 104, 114), A: V3 = [W, TOP, S];
  // the south front right of its crease, the west one left of its own
  const cs = 21.5, cw = w.len - 13.8, dy = TOP - FOOT;
  glassPlate(k, s, [[0, TOP], [cs, FOOT], [s.len, FOOT], [s.len, TOP]], 0, P, FH, blue, { y0: FOOT, line: 0.035 });
  fins(s, 0, s.len, P, FOOT, TOP, 0.06, 0.22, fin, (u) => (u < cs ? TOP - (dy * u) / cs : FOOT));
  glassPlate(k, w, [[w.len, TOP], [cw, BOX], [0, BOX], [0, TOP]], 0, P, FH, blue, { y0: FOOT, line: 0.035 });
  fins(w, 0, w.len, P, BOX, TOP, 0.09, 0.3, rgb(124, 132, 138), (u) => (u > cw ? BOX + ((TOP - BOX) * (u - cw)) / (w.len - cw) : BOX));
  // the folded pieces, in panes along their own planes
  const p1: V3 = [5499.8, BOX, -998.6], p2: V3 = [5505.8, FOOT, -998.6], Cs: V3 = [W + cs, FOOT, S], Cw: V3 = [W, BOX, S - 13.8];
  const G = (a: V3, b: V3, c: V3, col: RGB, o: number, ax: 0 | 2) => k.tri('glass', a, b, c, { col, aux: [-0.035 / P, 0.035 / FH, 0] }, [a, b, c].map((q) => [o + (ax ? -q[2] : q[0]) / P, (q[1] - FOOT) / FH]) as [V2, V2, V2]);
  G(p2, Cs, A, pale, 11, 0), G(p1, p2, A, pale, 11, 0), G(p1, A, Cw, pale, 402, 2);
  const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (let i = 1; i < 14; i++) k.bar('metal', lerp(p2, Cs, i / 14), lerp(A, Cs, i / 14), 0.06, 0.2, L(fin), [0.2, 0, 1]);
  for (let i = 1; i < 9; i++) k.bar('metal', lerp(p1, Cw, i / 9), lerp(A, Cw, i / 9), 0.08, 0.24, L(rgb(124, 132, 138)), [-1, 0, 0.3]);
  for (const [a, b] of [[A, Cs], [A, p1], [A, Cw], [p1, p2]] as [V3, V3][]) k.bar('metal', a, b, 0.14, 0.26, L(rgb(58, 70, 82)), [-0.5, 0, 1]);
  // the north and east sides: pale panels, a dark slot by the glass, small windows and in the lowest storeys wide ones
  const panel = L(rgb(140, 143, 146), 1.5, 1.32);
  const windows = (f: Face, u0: number, u1: number, n: number) => {
    const h: Hole[] = [];
    for (let j = 0; j < 22; j++) {
      const y = FOOT + 1 + j * FH;
      if (y + 1.5 > TOP - 3) break;
      if (y < 24) h.push({ u0: u0 + 0.6, u1: u1 - 0.8, y0: y + 0.3, y1: y + 1.6 });
      else for (let i = 0; i < n; i++) h.push({ u0: u0 + ((i + 0.34) * (u1 - u0)) / n, u1: u0 + ((i + 0.34) * (u1 - u0)) / n + 1.35, y0: y + 0.4, y1: y + 1.75 });
    }
    return h;
  };
  const g = 5;
  sunk(k, n, 'metal', 0, TOP, windows(n, 3, n.len - g - 2, 4), panel, { col: rgb(42, 66, 88), pw: 1.35, u0: 0, u1: n.len - g - 1.1, frame: DARK });
  n.rect('metal', n.len - g - 1.1, n.len - g, 0, TOP, -0.7, L(rgb(42, 48, 54), 0, 0.3));
  n.glass(n.len - g, n.len, BOX - 12, TOP, 0, { nu: 3, nv: 23, col: blue, line: 0.035 });
  sunk(k, e, 'metal', 0, TOP, windows(e, 6, e.len - 1, 3), panel, { col: rgb(42, 66, 88), pw: 1.35, u0: 5, u1: e.len, frame: DARK });
  e.glass(0, 5, FOOT, TOP, 0, { nu: 3, nv: 23, col: blue, line: 0.035 });
  k.roof('metal', ringOf(W, E, S, N), TOP, 2.4, 0.3, L(rgb(112, 128, 142)));
  k.box('metal', 5524, TOP - 2.4, -1021, 10, 4.4, 6, 0, L(rgb(150, 158, 164), 1.4, 0));
  // the box
  const bx: V2[] = [[5494.1, -1031.6], [5495.4, -998.1]], bw = new Face(k, bx[0], bx[1]), bs = new Face(k, bx[1], [5506.2, -998.4]), bn = new Face(k, [W, -1031.8], bx[0]);
  bw.glass(0, bw.len, FOOT, BOX, 0, { nu: 22, nv: 6, col: deep, line: 0.04 });
  glassPlate(k, bs, [[0, FOOT], [10.4, FOOT], [4.4, BOX], [0, BOX]], 0, P, 2.05, deep, { y0: FOOT, line: 0.04 });
  bn.glass(0, bn.len, FOOT, BOX, 0, { nu: 8, nv: 6, col: deep, line: 0.04 });
  fins(bw, 0, bw.len, P, FOOT, BOX + 0.4, 0.06, 0.2, fin);
  fins(bs, 0, 9.1, P, FOOT, (u) => Math.min(BOX + 0.4, BOX - ((u - 4.4) * 12.3) / 6), 0.06, 0.2, fin);
  bw.box('metal', 0, bw.len, BOX, BOX + 0.35, -0.3, 0.12, L(rgb(108, 128, 142)));
  k.cap('conc', [bx[0], bx[1], [5499.8, -998.6], [W, S], [W, -1031.8]], BOX - 0.1, L(rgb(120, 124, 124)));
  // foot: a band the colour of brass, posts and the ground floor behind
  const under: V2[] = [[5494.1, -1031.6], [5495.4, -998.1], [5506.2, -998.4], [W + cs, S], [E, S], [E, N]];
  for (const f of along(k, [bx[0], bx[1], [5506.2, -998.4], [W + cs, S], [E, S]])) f.box('metal', 0, f.len, FOOT - 0.75, FOOT + 0.05, -0.3, 0.1, L(rgb(78, 72, 54), 1.1, 0));
  k.cap('metal', under, FOOT - 0.7, L(rgb(84, 80, 70), 1.2, 1.2), true);
  k.cap('stone', under, 0.05, L(rgb(112, 110, 108), 0.9, 0.9));
  const l1 = new Face(k, [5498, -1031.4], [5499, -1001.8]), l2 = new Face(k, [5499, -1001.8], [5507, -1002.4]), l3 = new Face(k, [5507, -1002.4], [5529, -1011.4]), l4 = new Face(k, [5529, -1011.4], [E - 0.2, -1011.4]);
  const style = { floor: rgb(124, 122, 116), wall: rgb(140, 132, 116), ceil: rgb(168, 164, 154), panel: rgb(104, 92, 76), ribs: true, desk: rgb(62, 62, 64), seat: rgb(70, 84, 104), name: 'fin' };
  // (the bank's branch to the avenue, the towers' hall behind the slanting front, a café at its end)
  bankHall(k, l1, 0.05, 20, 0.06, FOOT - 0.75, 0, { deep: 7, col: rgb(44, 74, 124), name: nameOf('fin'), atm: 3.2, seed: 81 }), fitOut(k, l1, 20.1, l1.len - 0.05, 0.06, FOOT - 0.75, 0, ['lobby', 'office'], 83, rgb(140, 132, 116));
  foyer(k, l3, 2, l3.len - 0.05, FOOT - 0.75, 0, 9, style, 85), fitOut(k, l4, 0.05, l4.len, 0.06, FOOT - 0.75, 0, ['cafe'], 86, rgb(140, 120, 92));
  curtain(k, l1, 0, l1.len, FOOT - 0.75, 0, { gates: [6, 24] }), curtain(k, l2, 0, l2.len, FOOT - 0.75, 0, { gates: [3.4] }), curtain(k, l3, 0, l3.len, FOOT - 0.75, 0, { gates: [8, 13] }), curtain(k, l4, 0, l4.len, FOOT - 0.75, 0, { gates: [4] });
  for (const [f, u] of [[l1, 3], [l2, 1], [l3, 18]] as const) camera(f, u, 4.6);
  k.detail(() => {
    for (const [f, us] of [[l1, [4, 10, 16, 22, 28]], [l2, [2, 6]], [l3, [3, 9, 15, 21]], [l4, [3, 8]]] as [Face, number[]][]) for (const u of us) { const p = f.xz(u, 1.5); k.box('lamp', p[0], FOOT - 0.75, p[1], 0.14, 0.05, 0.14, 0, L(rgb(244, 232, 204)), true); }
    for (const [x, z] of [[5496.2, -1023.5], [5496.6, -1014], [5503, -1000.2], [5513, -1002.6], [5523, -1006.6], [5533, -1008.9]]) k.tube('stone', x, z, 0.42, 0.05, 0.55, L(rgb(96, 94, 92)), 14), k.shrub(x, 0.5, z, 0.55, Math.round(x)), k.shrub(x, 0.9, z, 0.36, Math.round(x) + 50);
  });
  for (const f of [l1, l2, l3, l4]) f.wash(0, f.len, FOOT - 0.7, 3.2, 0.12, rgb(56, 50, 38));
  for (const p of [[5497, -1029], [5497.3, -1019], [5497.5, -1009.5], [5497.8, -1000.3], [5507.5, -1000.7], [5517.5, -1004.8], [5527, -1008.6], [5538, -1009.2]] as V2[]) column(k, p, 0.42, 0, FOOT, L(rgb(160, 162, 162)));
  // the other two sides at the street: a shutter to the cellars, doors, louvres, meters; pipes, units; what stands on both roofs
  n.box('metal', 6, 11.4, 0, 4, 0, 0.06, L(rgb(108, 112, 114), 0, 0.12)), n.box('metal', 5.8, 11.6, 4, 4.3, 0, 0.3, L(rgb(70, 76, 80)), true), n.box('face', 7.9, 9.5, 4.45, 4.8, 0.02, 0.14, L(rgb(180, 152, 88), 0.04, 0.9));
  k.detail(() => { for (const u of [14, 22]) n.box('metal', u, u + 1, 0.04, 2.2, 0, 0.06, L(rgb(88, 96, 102))), n.box('metal', u + 0.82, u + 0.87, 1, 1.15, 0.06, 0.12, L(STEEL)); for (const u of [16.4, 19]) n.box('metal', u, u + 1.6, 2.4, 4.4, 0, 0.1, L(rgb(84, 90, 94), 0, 0.1)); });
  meters(n, 24, 1.2, 5), drain(n, 2, 0, TOP, 0, rgb(132, 136, 138)), drain(e, e.len - 0.6, 0, TOP, 0, rgb(132, 136, 138)), camera(n, 12.4, 4.6);
  roofGear(k, s, TOP - 2.4, { units: [3, -5.5, 5], house: [27, 32, -22, -17], tank: [30, -6], vents: [[4, -21], [7, -22]], duct: [10, 20, -20.5] });
  roofGear(k, bw, BOX - 0.1, { units: [8, -7, 4], vents: [[4, -5], [20, -8]], duct: [16, 26, -5] });
  // names: along the head of the west front, on the box over the crossing
  put(w, 'fin', w.len * 0.42, TOP - 2.9, 2.1, { d: 0.34, t: 0.2, col: rgb(236, 240, 244) });
  put(bs, 'ortho', 0.7, FOOT + 1.35, 0.6, { align: 'left', d: 0.24, t: 0.1, col: rgb(188, 226, 186) });
  put(bs, 'rehab', 0.7, FOOT + 0.45, 0.5, { align: 'left', d: 0.24, t: 0.1 });
}

/**
 * 삼일대로 362: a hotel. Rows of windows of three widths between piers that shift from storey to storey, a grey sill board under each
 * reaching past it to one side, the corner to the avenue rounded; an open crown; below, a belt of glass behind level fins that
 * juts out past the tower at both sides on slim round columns, a terrace and the hotel's name under it.
 */
export function hotel(k: Kit) {
  const W = 5512.6, E = 5538.2, S = -1052.2, N = -1079.4, BELT = 22, LOW = 10.4, TOP = 95, CROWN = 88.6, FH = 3.16, glass = rgb(36, 56, 76), pier = L(rgb(108, 107, 105), 0, 1.58), sill = L(rgb(60, 57, 56)), rows = 21;
  const R = 2.2, base = CROWN - rows * FH;
  const s = new Face(k, [W, S], [E, S]), e = new Face(k, [E, S], [E, N]), n = new Face(k, [E, N], [W + R, N]), w = new Face(k, [W, N + R], [W, S]);
  // windows of a row by turns: [from, to] in shares of the wall; the three patterns are what the rows of the avenue's front repeat
  const cuts = [[0.012, 0.118, 0.158, 0.272, 0.298, 0.392, 0.442, 0.556, 0.582, 0.672, 0.712, 0.82, 0.852, 0.95], [0.012, 0.118, 0.142, 0.246, 0.292, 0.41, 0.434, 0.53, 0.576, 0.692, 0.716, 0.806, 0.846, 0.965], [0.03, 0.134, 0.158, 0.272, 0.314, 0.41, 0.434, 0.54, 0.598, 0.692, 0.716, 0.82, 0.862, 0.965]];
  for (const [i, f] of [w, n, e, s].entries()) {
    const wide = i === 0 || i === 2, u0 = i === 3 ? 9.5 : 0;
    f.rect('metal', 0, f.len, BELT - 2, base, 0, pier);
    for (let j = 0; j < rows; j++) {
      const y = mm(base + j * FH), c = cuts[(j * 2 + (j >> 2) + i) % 3], h: Hole[] = [];
      for (let q = 0; q < c.length; q += 2) {
        const a = c[q] * f.len, b = c[q + 1] * f.len;
        if (a < u0 || (!wide && i === 1 && q % 6 === 4)) continue;
        h.push({ u0: a, u1: b, y0: y + 0.52, y1: y + FH - 0.2 });
        const side = (q / 2 + j) % 2 ? -0.42 : 0.42;
        f.box('metal', a + Math.min(0, side), b + Math.max(0, side), y + 0.1, y + 0.5, 0, 0.09, sill);
      }
      f.wall('metal', 0, f.len, y, mm(base + (j + 1) * FH), h, pier);
      for (const q of h) {
        q.y0 > 50 ? paintedPanes(f, q, -0.16, q.u1 - q.u0 > 2.6 ? 2 : 1, 1, glass, 0.022, 1) : f.glass(q.u0, q.u1, q.y0, q.y1, -0.16, { nu: q.u1 - q.u0 > 2.6 ? 2 : 1, nv: 1, col: glass, line: 0.022, use: 1, dark: false });
        k.detail(() => {
          f.reveal('metal', q, 0.16, pier);
          f.rect('metal', q.u0 + 0.5, q.u0 + 0.55, q.y0, q.y1, -0.11, L(DARK));
        });
      }
    }
  }
  // tall blank panels up the south side, folded a little out
  for (let j = 0; j < 7; j++) s.box('metal', 1.2 + (j % 3) * 2.6, 3.4 + (j % 3) * 2.6, base + 4 + j * 8.6, base + 11.4 + j * 8.6, 0, 0.16, L(rgb(144, 143, 140)));
  // the rounded corner: glass bent round it in every row
  const q = Array.from({ length: 7 }, (_, i) => [W + R - Math.sin((i / 6) * Math.PI * 0.5) * R, N + R - Math.cos((i / 6) * Math.PI * 0.5) * R] as V2);
  for (const f of along(k, q))
    for (let j = -1; j <= rows; j++) {
      const y = base + j * FH;
      if (j < 0) f.rect('metal', 0, f.len, BELT - 2, base, 0, pier);
      else if (j < rows) {
        f.rect('metal', 0, f.len, y, y + 0.1, 0, pier), f.rect('metal', 0, f.len, y + 0.1, y + 0.52, 0.05, sill), f.rect('metal', 0, f.len, y + FH - 0.2, y + FH, 0, pier);
        f.glass(0, f.len, y + 0.52, y + FH - 0.2, -0.04, { nu: 1, nv: 1, col: glass, line: 0.02, use: 1 });
      } else f.rect('metal', 0, f.len, CROWN, CROWN + 1.6, 0, pier), f.rect('metal', 0, f.len, TOP - 0.9, TOP, 0, pier);
    }
  // the crown: posts and a beam, the sky through them
  for (const f of [w, n, e, s]) {
    f.box('metal', 0, f.len, CROWN, CROWN + 1.6, -0.5, 0, pier, true);
    f.box('metal', 0, f.len, TOP - 0.9, TOP, -0.6, 0, pier, true);
    const m = Math.round(f.len / 2.5);
    for (let i = 0; i <= m; i++) f.box('metal', (f.len * i) / m - 0.38 * (i ? 1 : 0), (f.len * i) / m + 0.38 * (i < m ? 1 : 0), CROWN + 1.6, TOP - 0.9, -0.55, 0, pier, true);
  }
  k.cap('conc', ringOf(W, E, S, N), CROWN + 1, L(rgb(120, 120, 116)));
  k.box('metal', 5526, CROWN + 1, -1066, 7, 3.4, 8, 0, L(rgb(158, 160, 160), 1.3, 0));
  put(w, 'hotel', w.len * 0.55, TOP - 3.4, 1.7, { d: -0.3, t: 0.2, col: rgb(92, 84, 82), night: 1, day: 0.02 });
  // the belt of glass, wider than the tower, its south end an open frame
  const bw = W - 3.2, be = E - 2, bs = S + 6.6, bn = N - 3.4, b = oblong(k, bw, be, bs, bn);
  for (const [i, f] of b.entries()) {
    const open = i === 3 ? f.len - 5.4 : i === 1 ? f.len : i === 0 ? 0 : f.len;
    const a = i === 1 ? 5.4 : 0;
    if (open > a) f.glass(a, open, LOW, BELT, 0, { nu: Math.round((open - a) / 1.45), nv: 3, col: rgb(24, 42, 54), line: 0.035, use: 0 });
    for (let y = LOW + 0.4; y < BELT; y += y < LOW + 4 || y > BELT - 3.4 ? 0.36 : 0.72) f.box('metal', 0, f.len, y, y + 0.06, 0.06, 0.34, L(rgb(72, 88, 96)));
    for (let u = 0; u <= f.len + 0.1; u += f.len / Math.round(f.len / 4.35)) f.box('metal', u - 0.05, u + 0.05, LOW, BELT, 0, 0.3, L(rgb(62, 74, 82)));
    f.box('metal', 0, f.len, LOW - 0.35, LOW + 0.1, -0.4, 0.2, L(rgb(150, 152, 150)));
  }
  const bi = new Face(k, [bw, bs - 5.4], [be, bs - 5.4]);
  bi.glass(0, bi.len, LOW, BELT, 0, { nu: 14, nv: 3, col: rgb(24, 42, 54), line: 0.035, use: 0 });
  k.cap('metal', ringOf(bw, be, bs - 5.4, bn), BELT, L(rgb(134, 138, 138), 2, 2));
  k.cap('metal', ringOf(bw, be, bs, bn), LOW - 0.33, L(rgb(118, 114, 108), 1.4, 1.4), true);
  for (const f of b) k.detail(() => f.box('metal', 0, f.len, BELT + 1, BELT + 1.08, -0.3, -0.24, L(STEEL)));
  // under it: a restaurant with a terrace on the hotel's board, the hall of the ground floor, round columns up to the belt
  const T0 = 4.5, f2 = new Face(k, [W, N + 0.6], [W, S - 0.4]), f1 = new Face(k, [W + 0.8, N + 0.6], [W + 0.8, S - 0.4]), side = new Face(k, [W, S - 0.4], [E, S - 0.4]);
  fitOut(k, f2, 0, f2.len, T0 + 1, LOW - 0.4, 0, ['cafe', 'music', 'cafe', 'cafe'], 91, rgb(150, 126, 96));
  fitOut(k, side, 0, side.len, T0 + 1, LOW - 0.4, 0, ['cafe', 'lobby', 'cafe'], 93, rgb(150, 126, 96));
  hall(k, f1, 0, f1.len, 0.06, T0, 0, ['cafe', 'bakery', 'lobby', 'lobby'], 94, rgb(150, 132, 106), { bay: 1.7, bar: 2.7, door: f1.len * 0.7 });
  hall(k, side, 0, side.len, 0.06, T0, 0, ['lobby', 'cafe', 'office'], 97, rgb(150, 132, 106), { bay: 1.7, bar: 2.7, door: 3 });
  const deck = oblong(k, bw + 1, E - 6, S + 3.2, N + 8);
  for (const [i, f] of deck.entries()) {
    if (i === 1 || i === 2) continue;
    f.box('metal', 0, f.len, T0 - 0.2, T0 + 1, -0.3, 0, L(rgb(152, 150, 145)));
    f.glass(0, f.len, T0 + 1, T0 + 2.05, -0.06, { nu: Math.round(f.len / 1.3), nv: 1, col: rgb(150, 164, 168), line: 0.012, use: -1 });
  }
  k.cap('metal', ringOf(bw + 1, E - 6, S + 3.2, N + 8), T0 - 0.2, L(rgb(130, 126, 120), 1.4, 1.4), true);
  k.cap('stone', ringOf(bw + 1, E - 6, S + 3.2, N + 8), T0 + 0.95, L(rgb(150, 142, 130), 0.6, 0.6));
  new Face(k, [bw + 1, N + 8], [W, N + 8]).rect('metal', 0, 0.01, T0, T0 + 1, 0, pier);
  put(deck[3], 'hotel', deck[3].len - 4.8, T0 + 0.08, 0.72, { d: 0.02, t: 0.06, col: rgb(104, 88, 78), day: 0.02, night: 0.8 });
  put(deck[0], 'hotel', 4.4, T0 + 0.08, 0.72, { d: 0.02, t: 0.06, col: rgb(104, 88, 78), day: 0.02, night: 0.8 });
  put(b[3], 'saffron', 9.5, LOW + 0.75, 0.9, { d: 0.36, t: 0.1, col: rgb(196, 62, 44) });
  put(f1, 'angel', 7.4, T0 - 0.62, 0.42, { d: 0.16, t: 0.05 });
  for (const p of COLUMNS) column(k, p, 0.42, 0, LOW, L(rgb(140, 138, 134)), 'stone');
  k.cap('stone', ringOf(W, E, S, N), 0.05, L(rgb(132, 128, 122), 0.6, 0.6));
}
/** The hotel's columns under its belt, before the map's outline. */
export const COLUMNS: V2[] = [[5510.6, -1046.6], [5510.6, -1055], [5522, -1046.6], [5533.6, -1046.6], [5510.6, -1064], [5510.6, -1073]];

/**
 * 청계천로 100: two broad towers joined at their back, their short fronts to the avenue in rough bronze-grey stone with slots of glass
 * that jump from storey to storey, the long ones in pale green glass with black slots; the top storey stands open to the sky.
 */
export function boneTowers(k: Kit) {
  const TOP = 75.2, FOOT = 7.4, rows = 16, CR = TOP - 4.6, FH = (CR - FOOT) / rows, stone = L(rgb(56, 52, 47), 1.5, 0), green = rgb(46, 68, 66), dark = L(rgb(18, 21, 21)), hazy = L(rgb(76, 94, 90)), R = rng(77);
  const o: V2[] = [[5508.85, -1099.4], [5547.65, -1098.75], [5547.75, -1132.5], [5561.3, -1132.35], [5561.05, -1098.7], [5596.95, -1098.25], [5597.65, -1153.25], [5559.15, -1153.75], [5559.1, -1151.25], [5548, -1151.4], [5548.05, -1153.9], [5509.55, -1154.35]];
  const f = along(k, [...o, o[0]]);
  for (const [i, g] of f.entries()) {
    if (g.len < 3) {
      g.rect('stone', 0, g.len, 0, TOP, 0, stone);
      continue;
    }
    const long = i !== 5 && i !== 11, back = i === 6 || i === 10 || (i > 0 && i < 4) || (i > 6 && i < 10), n = Math.max(2, Math.round(g.len / 1.5)), w = g.len / n;
    if (long) {
      g.glass(0, g.len, FOOT, CR, 0, { nu: n, nv: rows, col: green, line: 0.05 });
      for (let j = 0; j < rows; j++) {
        const y = FOOT + j * FH, s = j % 2 ? 0.52 : 0;
        // (strips a hand wide: from where only the coarse half of the building is drawn they are finer than a dot)
        (back ? (f: () => void) => k.detail(f) : (f: () => void) => f())(() => { for (let q = 0; q < n; q++) {
          g.rect('metal', (q + s) * w, Math.min(g.len, (q + s) * w + 0.34), y + 0.3, y + FH, 0.02, dark);
          if (!back && (q * 5 + j * 3) % 7 < 3) k.detail(() => g.rect('metal', (q + s) * w + 0.4, Math.min(g.len, (q + s) * w + 0.72), y + 0.3, y + FH, 0.015, hazy));
        } });
        g.box('metal', 0, g.len, y - 0.06, y + 0.2, 0, 0.12, L(rgb(66, 76, 72)));
      }
      for (const u of [0, g.len - 1]) g.box('stone', u, u + 1, FOOT, TOP, 0, 0.2, stone);
    } else {
      const h: Hole[] = [];
      for (let j = 0; j < rows; j++) for (let q = 0; q < n; q++) if (R() > 0.1) h.push({ u0: (q + 0.2 + 0.3 * ((j + q) % 2)) * w, u1: (q + 0.2 + 0.3 * ((j + q) % 2)) * w + w * 0.44, y0: FOOT + j * FH + 0.35, y1: FOOT + (j + 1) * FH - 0.1 });
      for (let q = 0; q < n - 1; q += 1) h.push({ u0: (q + 0.3) * w, u1: (q + 1.0) * w, y0: CR + 0.7, y1: CR + 2 }, { u0: (q + 0.3) * w, u1: (q + 1.0) * w, y0: CR + 2.4, y1: TOP - 0.7 });
      const lo = h.filter((q) => q.y1 < CR), hi = h.filter((q) => q.y0 > CR);
      sunk(k, g, 'stone', FOOT, CR, lo, stone, { col: rgb(36, 54, 51), pw: 2, deep: 0.34, use: 0 });
      g.wall('stone', 0, g.len, CR, TOP, hi, stone);
      const rear = new Face(k, g.xz(g.len, -0.5), g.xz(0, -0.5));
      rear.wall('stone', 0, g.len, CR, TOP, hi.map((q) => ({ ...q, u0: g.len - q.u1, u1: g.len - q.u0 })), stone);
      k.detail(() => {
        for (const q of hi) g.reveal('stone', q, 0.5, stone);
      });
    }
    if (long) {
      const m = Math.round(g.len / 1.5);
      g.box('stone', 0, g.len, TOP - 0.7, TOP, -0.5, 0.05, stone, true), g.box('stone', 0, g.len, CR, CR + 0.5, -0.5, 0.05, stone, true);
      for (let q = 0; q <= m; q++) g.box('stone', Math.max(0, (g.len * q) / m - 0.24), Math.min(g.len, (g.len * q) / m + 0.24), CR + 0.5, TOP - 0.7, -0.5, 0, stone, true);
    }
    // ground floor: piers of the same stone and glass between
    g.box('stone', 0, g.len, FOOT - 1.2, FOOT, -2.6, 0.12, stone);
    if (back) {
      g.rect('stone', 0, g.len, 0, FOOT - 1.2, 0, stone);
      continue;
    }
    const l = g.part(0, g.len, -2.4), cn = Math.max(1, Math.round(g.len / 7.6));
    hall(k, l, 0, l.len, 0.06, FOOT - 1.2, 0, i % 2 ? ['lobby', 'bank', 'cafe', 'office', 'lobby', 'office'] : ['cafe', 'bakery', 'lobby', 'office'], 111 + i, rgb(132, 120, 102), { fill: i === 11 ? 21 : 7, bay: 1.9, bar: 2.8, door: g.len > 20 ? g.len * 0.4 : undefined });
    for (let q = 0; q <= cn; q++) g.box('stone', Math.max(0, (g.len * q) / cn - 0.6), Math.min(g.len, (g.len * q) / cn + 0.6), 0, FOOT - 1.2, -1.2, 0.02, stone, true);
  }
  k.cap('conc', o, CR + 0.1, L(rgb(118, 118, 112)));
  k.cap('stone', o, 0.05, L(rgb(120, 116, 110), 0.9, 0.9));
  for (const x of [5528, 5579]) k.box('metal', x, CR + 0.1, -1124, 9, 3.6, 13, 0, L(rgb(140, 140, 134), 1.3, 0));
  put(f[11], 'bone', 9, FOOT - 0.95, 0.72, { d: 0.14, t: 0.07, col: rgb(214, 208, 192) });
}
