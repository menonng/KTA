// 와우산로18길 34: the spa under one leaning sheet of concrete.
import * as THREE from 'three';
import { ball, disc, I } from '../indoors';
import { Face, outward, rgb, rng, shade, type Hole, type Kit, type Look, type RGB, type V2, type V3 } from '../kit';
import { BLACK, camera, coffee, condenser, cone, doors, drain, flat, gas, L, meters, outTable, put, sash, STEEL, tub } from './parts';

/**
 * 와우산로18길 34: one sheet of concrete that rises from the street and bends back to a ridge along the far
 * side, its corner lifted off a glass hall; a plumb wall beside it with wavering grooves. Every corner was
 * found in space from two photographs (tools/photo/leaning.py) and written here as measured, then drawn 1.1
 * times as large: the map's outline gives a door of 1.8 m and a height of 19.8 m, its register 22.6 m.
 */
export function leaningSpa(k: Kit) {
  const Q = (x: number, y: number, z: number): V3 => [-130.5 + (x + 130.5) * 1.1, y * 1.1, 618 + (z - 618) * 1.1], q2 = (x: number, z: number): V2 => [Q(x, 0, z)[0], Q(x, 0, z)[2]];
  const C = L(rgb(136, 136, 133), 0, 3.39), D = L(rgb(100, 100, 98)), G = L(rgb(44, 45, 46));
  // the sheet: z over (x, height), a surface through eighteen measured points (0.1 m off at the most)
  const sheet = (x: number, y: number) => {
    const u = (x + 130) / 6, v = (y - 10) / 9;
    return 617.856 + 0.311 * u + 4.747 * v - 0.798 * u * v - 0.445 * v * v - 0.295 * u * u + 0.482 * u * v * v + 0.235 * v * v * v;
  };
  const along = (t: [number, number][], y: number) => {
    let i = 0;
    while (i + 2 < t.length && y > t[i + 1][0]) i++;
    const [a, b] = [t[i], t[i + 1]], s = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
    return a[1] + (b[1] - a[1]) * s;
  };
  // its edges at each height: over the opening, up the plumb wall (waving in at 8 m), along the ridge
  const westT: [number, number][] = [[-0.6, -128.8], [1.2, -128.8], [2.2, -129.7], [3.0, -132], [3.6, -133.6], [4.2, -135.3], [4.6, -136.4], [4.77, -136.84], [5.6, -136.75], [6.7, -136.2], [7.7, -135.7], [8.25, -135.7], [9, -135.85], [10.05, -136.2], [11.1, -136.4], [12.4, -136.7], [14, -136.8], [18.06, -136.9]];
  const ridge: [number, number][] = [[18.06, -136], [18.18, -135.1], [18.53, -132.8], [19, -129.2], [19.47, -125.5], [19.75, -122.7]];
  const west = (y: number) => (y > 18.06 ? along(ridge, y) : along(westT, y)), east = (y: number) => along([[-0.6, -124.95], [0.86, -124.79], [5.84, -123.55], [11.3, -123.2], [19.75, -122.7]], y);
  const holes: V2[][] = [
    [[-125.23, 14.99], [-125.17, 18.73], [-130.87, 17.94], [-131.05, 15.14]],
    [[-126.96, 11.09], [-126.7, 12.93], [-129.21, 12.98], [-129.47, 11.12]],
    [[-130.35, 7.94], [-129.75, 9.8], [-132.35, 9.72], [-132.85, 7.97]],
    [[-125.23, 8.53], [-125.16, 9.36], [-126.18, 9.38], [-126.32, 8.51]],
    [[-128.62, 4.92], [-128.76, 5.83], [-130.14, 5.85], [-129.95, 4.74]],
    [[-123.78, 5.83], [-123.76, 6.29], [-124.12, 6.31], [-124.17, 5.82]],
    [[-135.31, 15.26], [-135.44, 15.58], [-135.85, 15.63], [-135.79, 15.31]],
  ];
  const sN = (x: number, y: number, h = 0.05): V3 => {
    const zx = (sheet(x + h, y) - sheet(x - h, y)) / (2 * h), zy = (sheet(x, y + h) - sheet(x, y - h)) / (2 * h), l = Math.hypot(zx, zy, 1);
    return [zx / l, zy / l, -1 / l];
  };
  const P = (x: number, y: number, back = 0): V3 => {
    const n = sN(x, y);
    return Q(x - n[0] * back, y - n[1] * back, sheet(x, y) - n[2] * back);
  };
  // drawn in level rows broken at every corner of an opening, so that their edges come out clean
  const cuts = [...new Set([-0.6, ...westT.map((t) => t[0]), ...ridge.map((t) => t[0]), ...holes.flat().map((p) => p[1]), ...Array.from({ length: 56 }, (_, i) => 0.3 + i * 0.35)])].filter((y) => y <= 19.75).sort((a, b) => a - b);
  const span = (h: V2[], y: number): [number, number] => {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 4; i++) {
      const a = h[i], b = h[(i + 1) % 4];
      if ((a[1] <= y && b[1] >= y) || (b[1] <= y && a[1] >= y)) {
        const x = Math.abs(a[1] - b[1]) < 1e-6 ? a[0] : a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
        (lo = Math.min(lo, x)), (hi = Math.max(hi, x));
      }
    }
    return [lo, hi];
  };
  const tile = (a: V2, b: V2, c: V2, d: V2) => {
    const uv = (p: V2): V2 => [p[0] * 1.1, p[1] * 1.1];
    k.tri('conc', P(...a), P(...c), P(...b), C, [uv(a), uv(c), uv(b)], [sN(...a), sN(...c), sN(...b)]);
    k.tri('conc', P(...a), P(...d), P(...c), C, [uv(a), uv(d), uv(c)], [sN(...a), sN(...d), sN(...c)]);
  };
  for (let i = 0; i + 1 < cuts.length; i++) {
    const y0 = cuts[i], y1 = cuts[i + 1], e = 1e-5;
    if (y1 - y0 < 1e-3) continue;
    const ym = (y0 + y1) / 2, act = holes.filter((h) => Math.min(...h.map((p) => p[1])) < ym && Math.max(...h.map((p) => p[1])) > ym).sort((a, b) => a[2][0] - b[2][0]);
    const edges: [number, number][] = [[west(y0 + e), west(y1 - e)]];
    for (const h of act) {
      const a = span(h, y0 + e), b = span(h, y1 - e);
      edges.push([a[0], b[0]], [a[1], b[1]]);
    }
    edges.push([east(y0), east(y1)]);
    for (let j = 0; j < edges.length; j += 2) {
      const [a, b] = [edges[j], edges[j + 1]], n = Math.max(1, Math.round((b[0] - a[0]) / 0.7));
      for (let m = 0; m < n; m++) {
        const x = (r: number, t: number) => a[r] + ((b[r] - a[r]) * t) / n;
        tile([x(0, m), y0], [x(0, m + 1), y0], [x(1, m + 1), y1], [x(1, m), y1]);
      }
    }
  }
  // the little horn where the plumb wall runs past the ridge
  k.tri('conc', P(-136.9, 18.06), P(-136.95, 18.3), P(-136, 18.06), C);
  // openings: cheeks 0.35 m deep, dark frames, glass; the big one is a roof terrace open to the sky
  holes.forEach((h, i) => {
    const o = h.map((p) => P(...p)), b = h.map((p) => P(p[0], p[1], i ? 0.32 : 0.45));
    for (let j = 0; j < 4; j++) {
      const m = (j + 1) % 4;
      k.quad('conc', o[j], o[m], b[m], b[j], D);
      k.quad('conc', o[m], o[j], b[j], b[m], D);
    }
    if (i === 0) return;
    const gl: Look = { col: rgb(96, 114, 124), aux: [-0.02, 0.02, 0] };
    k.quad('glass', b[0], b[3], b[2], b[1], gl, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    k.quad('glass', b[3], b[0], b[1], b[2], gl, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    k.detail(() => {
      for (let j = 0; j < 4; j++) k.bar('metal', b[j], b[(j + 1) % 4], 0.09, 0.09, G);
      // one light of them stands open from its head
      if (i === 1 || i === 4) { const q = (p: V3, t: number): V3 => [p[0], p[1] + 0.02, p[2] - t], e = [q(b[0], 0.55), q(b[3], 0.55), q(b[2], 0.02), q(b[1], 0.02)]; k.quad('glass', e[0], e[1], e[2], e[3], { col: rgb(120, 140, 150), aux: [0.02, 0.02, -1] }, [[0, 0], [1, 0], [1, 1], [0, 1]]), k.quad('glass', e[1], e[0], e[3], e[2], { col: rgb(90, 104, 112), aux: [0.02, 0.02, -1] }, [[0, 0], [1, 0], [1, 1], [0, 1]]); for (let j = 0; j < 4; j++) k.bar('metal', e[j], e[(j + 1) % 4], 0.06, 0.06, G); k.bar('metal', e[0], b[0], 0.025, 0.025, L(STEEL)), k.bar('metal', e[1], b[3], 0.025, 0.025, L(STEEL)); }
    });
  });
  // the glass box standing out of the third one: plumb in front, level on top
  {
    const [a, , , d] = holes[2], y0 = 7.94, y1 = 9.76, zf = sheet(-131.5, 7.94) - 0.12, z1 = sheet(-131, 9.76), xa = a[0], xb = d[0] + 0.1;
    const v = [Q(xa, y0, zf), Q(xb, y0, zf), Q(xb, y1, zf), Q(xa, y1, zf), Q(xa, y1, z1), Q(xb, y1, z1)], g = { col: [1, 1, 1] as RGB, aux: [0.16, 1.1, 0] as V3 };
    k.quad('pane', v[0], v[1], v[2], v[3], g);
    k.quad('pane', v[3], v[2], v[5], v[4], g);
    k.tri('pane', v[1], v[5], v[2], g);
    k.tri('pane', v[4], v[0], v[3], g);
    k.detail(() => {
      for (const [p, r] of [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [2, 5], [4, 5], [1, 5], [0, 4]]) k.bar('metal', v[p], v[r], 0.08, 0.08, G);
    });
  }
  // the plumb wall: from the far corner to the sheet's edge, or to the opening's below it
  const wx = -136.92, sz = 622.6, openT: [number, number][] = [[0, 1.45], [1.85, 3.95], [3.5, 6.4], [4.62, 7.95], [4.77, 8.66]];
  const uE = (y: number) => (y < 4.77 ? along(openT, Math.max(0, y)) + 0.48 : sz - sheet(west(Math.min(y, 18.06)), Math.min(y, 18.06)));
  // near its edge it swings in and out with the sheet
  const bulge = (y: number) => {
    if (y < 4.77) return 0.35 * Math.sin(Math.min(1, Math.max(0, y) / 4.77) * Math.PI);
    return west(Math.min(y, 18.06)) - wx;
  };
  const W = (u: number, y: number, d = 0): V3 => {
    const e = uE(y), t = Math.max(0, 1 - (e - u) / 3.1), w = t * t * (3 - 2 * t);
    return Q(wx + bulge(y) * w - d, y, sz - u);
  };
  const wN = (u: number, y: number): V3 => {
    const q = 0.12, a = W(u - q, y), b = W(u + q, y), c = W(u, y - q), d = W(u, y + q), v: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w: V3 = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    const n: V3 = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]], l = Math.hypot(...n) || 1, g = n[0] > 0 ? -1 : 1;
    return [(n[0] / l) * g, (n[1] / l) * g, (n[2] / l) * g];
  };
  const rowsW = [...new Set([-0.6, 0, ...openT.map((t) => t[0]), ...westT.map((t) => t[0]).filter((y) => y > 4.77), 10.25, 11.04, 18.3, ...Array.from({ length: 60 }, (_, i) => i * 0.3)])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < rowsW.length; i++) {
    const y0 = rowsW[i], y1 = rowsW[i + 1], n = 20, win = y0 >= 10.24 && y1 <= 11.05 ? 1.4 : 0;
    for (let j = 0; j < n; j++) {
      const at = (y: number, t: number) => win + (uE(y) - win) * t, a = at(y0, j / n), b = at(y0, (j + 1) / n), c = at(y1, (j + 1) / n), d = at(y1, j / n);
      const A = W(a, y0), B = W(b, y0), Cc = W(c, y1), Dd = W(d, y1), na = wN(a, y0), nb = wN(b, y0), nc = wN(c, y1), nd = wN(d, y1);
      k.tri('conc', B, A, Dd, C, [[b * 1.1, y0 * 1.1], [a * 1.1, y0 * 1.1], [d * 1.1, y1 * 1.1]], [nb, na, nd]);
      k.tri('conc', B, Dd, Cc, C, [[b * 1.1, y0 * 1.1], [d * 1.1, y1 * 1.1], [c * 1.1, y1 * 1.1]], [nb, nd, nc]);
    }
  }
  k.detail(() => {
    const LIP = L(rgb(138, 138, 135));
    // grooves, longer and shorter, following the swell
    const r = rng(34), endT: [number, number][] = [[2.2, 4.2], [2.5, 3.4], [3.1, 2.8], [3.6, 3], [4.5, 3.8], [5.2, 2.2], [6, 2.8], [6.6, 2.1], [6.9, 1.3], [7.4, 3.1], [7.9, 3.6], [8.9, 3.4], [9.6, 4.3], [10.3, 5]];
    for (let i = 0; i < 31; i++) {
      const y = 2.2 + i * 0.27, e = uE(y) - (y < 4.77 ? 0.2 : 0.02), s = Math.min(e - 0.4, along(endT, y) + (r() - 0.5) * 1.1), n = Math.max(3, Math.round((e - s) / 0.16));
      const w = (u: number) => y - 0.16 * Math.sin(((e - u) / Math.max(1.5, e - s)) * Math.PI * 1.15 + 0.2);
      for (let j = 0; j < n; j++) {
        const a = s + ((e - s) * j) / n, b = s + ((e - s) * (j + 1)) / n;
        k.quad('metal', W(b, w(b) - 0.035, 0.035), W(a, w(a) - 0.035, 0.035), W(a, w(a) + 0.035, 0.035), W(b, w(b) + 0.035, 0.035), L(rgb(38, 39, 40)));
        // (each course laps over the next: a lip over the shadow)
        const o = 0.1 * Math.min(1, (b - s) / 1.2); k.quad('conc', W(b, w(b) + 0.03, o), W(a, w(a) + 0.03, o), W(a, w(a) + 0.21, 0.01), W(b, w(b) + 0.21, 0.01), LIP), k.quad('conc', W(a, w(a) + 0.03, o), W(b, w(b) + 0.03, o), W(b, w(b) + 0.03, 0.03), W(a, w(a) + 0.03, 0.03), L(rgb(60, 60, 60)));
      }
    }
  });
  // a window that turns the far corner
  k.quad('glass', W(1.4, 10.25, -0.15), W(0.14, 10.25, -0.15), W(0.14, 11.04, -0.15), W(1.4, 11.04, -0.15), { col: rgb(100, 118, 128), aux: [-0.02, 0.02, 0] }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  k.quad('conc', W(1.4, 10.25, -0.3), W(0, 10.25, -0.3), W(0, 10.25), W(1.4, 10.25), D), k.quad('conc', W(1.4, 11.04), W(0, 11.04), W(0, 11.04, -0.3), W(1.4, 11.04, -0.3), D), k.quad('conc', W(1.4, 10.25, -0.3), W(1.4, 10.25), W(1.4, 11.04), W(1.4, 11.04, -0.3), D);
  k.detail(() => { const e = [W(1.4, 10.25, -0.1), W(0.1, 10.25, -0.1), W(0.1, 11.04, -0.1), W(1.4, 11.04, -0.1)]; for (let j = 0; j < 4; j++) k.bar('metal', e[j], e[(j + 1) % 4], 0.09, 0.09, G); });
  // the opening's rim, a band of brown metal
  const rim = L(rgb(96, 84, 72)), low: V3[] = [], lowI: V3[] = [];
  for (const y of [0, 1.2, 2.2, 3.0, 3.6, 4.2, 4.6, 4.77]) low.push(P(west(y), y, -0.02)), lowI.push(P(west(y), y, 0.5));
  for (const y of [4.7, 4.62, 3.5, 2.7, 1.85, 0.9, 0]) low.push(W(uE(y), y, 0.02)), lowI.push(W(uE(y), y, -0.45));
  for (let i = 0; i + 1 < low.length; i++) {
    k.quad('metal', low[i], low[i + 1], lowI[i + 1], lowI[i], rim);
    k.quad('metal', low[i + 1], low[i], lowI[i], lowI[i + 1], rim);
    k.bar('metal', low[i], low[i + 1], 0.12, 0.07, rim);
  }
  // the back: plumb, its windows as its drawings give them (u from the lane), a terrace at 15 m behind the big opening
  const both = (a: V3, b: V3, c: V3, d: V3, l = C) => (k.quad('conc', a, b, c, d, l), k.quad('conc', b, a, d, c, l));
  const top = (x: number) => {
    for (let i = 0; i + 1 < ridge.length; i++) if (x <= ridge[i + 1][1]) return ridge[i][0] + ((ridge[i + 1][0] - ridge[i][0]) * (x - ridge[i][1])) / (ridge[i + 1][1] - ridge[i][1]);
    return 19.75;
  };
  const S = new Face(k, q2(wx, sz), q2(-122.7, sz)), LN = S.len, rise = (u: number) => (Math.max(18.06, top(wx + u / 1.1)) * 1.1), tf = 14.9, TF = tf * 1.1, o0 = (wx + 131.03) * -1.1, o1 = (-125.2 - wx) * 1.1;
  const pts = (h: Hole): V2[] => [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], path = (r: V2[]) => new THREE.Path(r.map(([x, y]) => new THREE.Vector2(x, y)));
  const big: V2[] = [[o0, TF + 0.1], [o1, TF + 0.1], [o1, rise(o1) - 1.1], [o0, rise(o0) - 1.1]];
  const small: Hole[] = [[2.6, 3.1, 11.9, 12.4], [2.27, 3.08, 7.2, 8], [4.55, 6.05, 5.2, 6.7], [0.84, 1.65, 2.9, 3.65]].map(([u0, u1, y0, y1]) => ({ u0, u1, y0, y1 })), tall: Hole[] = [[8.7, 11.4, 10.8, 13.5], [8.7, 11.4, 7.4, 10.1], [8.7, 11.4, 4, 6.7]].map(([u0, u1, y0, y1]) => ({ u0, u1, y0, y1 })), turn: Hole = { u0: -0.01, u1: 1.3, y0: 11.28, y1: 12.14 };
  { const s = new THREE.Shape([[0, -0.66] as V2, [LN, -0.66] as V2, ...ridge.map(([y, x]) => [(x - wx) * 1.1, y * 1.1] as V2).reverse(), [0, 18.06 * 1.1] as V2].map(([x, y]) => new THREE.Vector2(x, y)));
    for (const h of [...small, ...tall, { ...turn, u0: 0.01 }]) s.holes.push(path(pts(h)));
    s.holes.push(path(big)), flat(k, S, 'conc', s, 0, C);
    // (and the side of it that the terrace sees)
    const N = new Face(k, S.b, S.a), t = new THREE.Shape([[LN - o1 - 0.2, TF], [LN - o0 + 0.2, TF], [LN - o0 + 0.2, rise(o0 - 0.2) - 0.1], [LN - o1 - 0.2, rise(o1) - 0.1]].map(([x, y]) => new THREE.Vector2(x, y))); t.holes.push(path(big.map(([u, y]) => [LN - u, y] as V2))), flat(k, N, 'conc', t, -0.35, C);
    big.forEach((p, i) => { const q = big[(i + 1) % 4]; both(S.at(...p), S.at(...q), S.at(q[0], q[1], -0.35), S.at(p[0], p[1], -0.35), D); });
    for (const h of small) sash(S, h, { m: 'conc', wall: C, r: 0.22, nu: 1, w: 0.06, frame: rgb(44, 46, 48), col: rgb(92, 110, 118), open: h.u0 > 4 ? 0 : undefined });
    tall.forEach((h, i) => { const m = i === 1 ? h.u0 + 0.95 : h.u1 - 0.95, A = i === 1 ? { ...h, u1: m } : { ...h, u0: m }, B = i === 1 ? { ...h, u0: m } : { ...h, u1: m }; S.reveal('conc', h, 0.22, D), S.glass(A.u0, A.u1, h.y0, h.y1, -0.22, { nu: 1, nv: 2, col: rgb(92, 110, 118), line: 0.01, use: 0 }), S.glass(B.u0, B.u1, h.y0, h.y1, -0.22, { nu: 1, nv: 1, col: rgb(84, 102, 112), line: 0.01, use: 0 }); k.detail(() => S.frame(h, -0.22, 0.07, 0.08, G, { u: [m] })); });
    S.glass(0.14, 1.3, 11.28, 12.14, -0.16, { nu: 1, nv: 1, col: rgb(100, 118, 128), line: 0.01 }), S.reveal('conc', { ...turn, u0: 0.01 }, 0.3, D), k.detail(() => S.frame({ ...turn, u0: 0.1 }, -0.14, 0.07, 0.08, G));
    drain(S, 7.3, 0, 15.6, 0, rgb(112, 112, 110)), condenser(S, 7.3 + 1.4, 1.2, 0, true), condenser(S, 10.1, 1.2, 0, true), gas(S, 11.9, 1.1, 3.9), meters(S, 2.4, 1.2, 3), camera(S, 3.6, 10.8);
    k.detail(() => S.box('conc', 7.8, 11, 0, 1.14, 0.04, 0.5, L(rgb(120, 119, 115)), true)); }
  // its ridge, and the underside of the beam over the terrace
  const xs = [wx, -136, -134, -132.8, -131, -129.2, -127.2, -125.2, -123.9, -122.7];
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i], b = xs[i + 1], ta = Math.max(18.06, top(a)), tb = Math.max(18.06, top(b)), open = a >= -131.01 && b <= -125.1;
    both(Q(a, ta, sheet(a, ta)), Q(b, tb, sheet(b, tb)), Q(b, tb, sz), Q(a, ta, sz));
    if (open) both(Q(a, ta - 1.0, sheet(a, ta - 1) + 0.3), Q(b, tb - 1.0, sheet(b, tb - 1) + 0.3), Q(b, tb - 1.0, sz), Q(a, ta - 1.0, sz), D);
  }
  both(Q(-125.2, tf, sheet(-125.2, tf) + 0.2), Q(-131, tf, sheet(-131, tf) + 0.2), Q(-131, tf, sz), Q(-125.2, tf, sz), L(rgb(74, 84, 58)));
  for (const x of [-125.2, -131.03]) both(Q(x, tf, sheet(x, tf) + 0.1), Q(x, tf, sz), Q(x, top(x), sz), Q(x, top(x), sheet(x, top(x)) + 0.1));
  k.detail(() => { // the terrace: plastic grass, a round table and three chairs, a glazed door to the stairs, a tub
    const e = new Face(k, q2(-130.98, sz), q2(-130.98, 618)); e.glass(0.9, 1.9, TF + 0.05, TF + 2.2, 0.03, { nu: 1, nv: 1, col: rgb(92, 104, 110), line: 0.05 }), e.box('metal', 1.05, 1.09, TF + 0.95, TF + 1.2, 0.06, 0.12, L(STEEL));
  });
  outTable(S, 9.6, -2.0, TF, 4, rgb(150, 120, 90), rgb(120, 92, 68), 0.6), tub(k, S.xz(12.3, -1.1)[0], TF, S.xz(12.3, -1.1)[1], 0.26, 5), tub(k, S.xz(7.4, -1.0)[0], TF, S.xz(7.4, -1.0)[1], 0.22, 6);
  // the east side, leaning in with the sheet: three small windows over each other, one larger, and the hall's glass below
  const fl = 0.16, y1 = 3.32, E = (u: number, y: number, o = 0): V3 => { const z = sz - u / 1.1, yy = y / 1.1, x1 = east(yy), z1 = sheet(x1, yy), t = (sz - z) / (sz - z1); return Q(-122.7 + (x1 + 122.7) * t + o / 1.1, yy, z); }, eEnd = (y: number) => (sz - sheet(east(y / 1.1), y / 1.1)) * 1.1;
  { const GO = 2.9, gt = 3.62, hs: Hole[] = [[3.1, 3.62, 12.6, 13.1], [3.1, 3.62, 9.4, 9.9], [3.1, 3.62, 6, 6.5], [4.2, 5, 5.25, 6.05]].map(([u0, u1, y0, y1]) => ({ u0, u1, y0, y1 }));
    const ys = [...new Set([-0.66, 0, gt, ...hs.flatMap((h) => [h.y0, h.y1]), ...Array.from({ length: 27 }, (_, i) => 0.3 + i * 0.8)])].filter((y) => y <= 21.7).sort((a, b) => a - b); ys.push(21.72);
    for (let i = 0; i + 1 < ys.length; i++) {
      const a = ys[i], b = ys[i + 1], m = (a + b) / 2, row = hs.filter((h) => h.y0 < m && h.y1 > m), cutl: [number, number, number, number][] = [];
      if (m > 0 && m < gt) cutl.push([0, 0, GO, GO], [eEnd(a) - 0.42, eEnd(b) - 0.42, eEnd(a), eEnd(b)]);
      else { let u = 0; for (const h of row.sort((p, q) => p.u0 - q.u0)) cutl.push([u, u, h.u0, h.u0]), (u = h.u1); cutl.push([u, u, eEnd(a), eEnd(b)]); }
      for (const [a0, b0, a1, b1] of cutl) k.quad('conc', E(a0, a), E(a1, a), E(b1, b), E(b0, b), C, [[a0, a], [a1, a], [b1, b], [b0, b]]);
    }
    const ring = (p: V3[], q: V3[], l: Look) => p.forEach((_, i) => both(p[i], p[(i + 1) % p.length], q[(i + 1) % p.length], q[i], l));
    for (const h of hs) { const c = pts(h), p = c.map(([u, y]) => E(u, y)), q = c.map(([u, y]) => E(u, y, -0.25)); ring(p, q, D), k.quad('glass', q[0], q[1], q[2], q[3], { col: rgb(92, 110, 118), aux: [-0.03, 0.03, 0] }, [[0, 0], [1, 0], [1, 1], [0, 1]]), k.detail(() => { for (let j = 0; j < 4; j++) k.bar('metal', q[j], q[(j + 1) % 4], 0.07, 0.1, G); }); }
    const c: V2[] = [[GO, 0], [eEnd(0) - 0.42, 0], [eEnd(gt) - 0.42, gt], [GO, gt]]; ring(c.map(([u, y]) => E(u, y)), c.map(([u, y]) => E(u, y, -0.3)), D);
    k.detail(() => { for (const u of [2.0, 2.55]) { const a = E(u, 7.5), b = E(u, 7.5, 0.12); k.bar('metal', a, b, 0.17, 0.17, L(STEEL)), k.bar('metal', b, E(u, 7.44, 0.16), 0.13, 0.13, L(BLACK)); } }); }
  // ---- the hall, one room seen from three sides: glass set back from both edges, a beam of timber, a room above it in the corner's peak
  const hn = new Face(k, q2(-128.9, 614.55), q2(-135.7, 614.55)), hw = new Face(k, q2(-136.25, 615.1), q2(-136.25, 620.7)), hc = new Face(k, q2(-135.7, 614.55), q2(-136.25, 615.1)), he = new Face(k, q2(-123.4, 619.95), q2(-124.4, 615.15)), hb0 = new Face(k, q2(-124.4, 615.15), q2(-128.9, 615.15)), hj = new Face(k, q2(-128.9, 615.15), q2(-128.9, 614.55));
  for (const f of [hn, hw, hc, he, hb0, hj]) f.pane(0, f.len, fl, y1, 0, 0.1, 1.1), f.rect('conc', 0, f.len, -0.66, fl, 0, L(rgb(112, 108, 102)));
  he.box('conc', -0.1, he.len + 0.1, y1, 3.9, -0.5, 0.12, D, true), hb0.box('conc', 0, hb0.len, y1, 3.9, -0.5, 0.05, D, true);
  const HF = new Face(k, q2(-124, 614.55), q2(-136.25, 614.55)), HH = y1 - fl, q = put(k, HF, fl, 0), T2 = (o: number, r: V2[]) => r.map(([a, b]) => [a + o, b] as V2), R = (u: number, h: number, v: number): V3 => HF.at(u, fl + h, -v), SAND = rgb(146, 130, 108), CEIL = rgb(138, 126, 110);
  const plan: V2[] = [[-123.35, 620], [-124.4, 615.15], [-128.9, 615.15], [-128.9, 614.55], [-135.7, 614.55], [-136.25, 615.1], [-136.25, sz - 0.2], [-123, sz - 0.2]];
  for (const [y, down] of [[fl, false], [y1, true]] as const) { const before = k.buf('inn').t.length; k.cap('inn', outward(plan.map(([x, z]) => q2(x, z))), y, I(down ? CEIL : rgb(128, 120, 108), 2.6), down); const t = k.buf('inn').t; for (let i = before; i < t.length; i += 2) t[i] += down ? 3000 : 1000; }
  const wallIn = (a: V3, b: V3, v0: number, v1: number, l: number) => k.quad('inn', a, b, [b[0], b[1] + HH, b[2]], [a[0], a[1] + HH, a[2]], I(SAND, (v0 + v1) / 2, 0, -1), T2(2000, [[0, 0], [l, 0], [l, HH], [0, HH]]) as [V2, V2, V2, V2]);
  wallIn(R(-1.2, 0, 8.6), R(13.4, 0, 8.6), 8.6, 8.6, 14.6), wallIn(R(13.35, 0, 8.6), R(13.35, 0, 6.8), 8, 6, 1.8);
  k.detail(() => {
    // the wall before the back, its round niche with two shelves and a globe on its stem; a curtain beside it
    const V = 6.55, N0 = 3.9, N1 = 9.6, c = 6.6;
    q.box(N0, N1, 0, HH, V, V + 0.25, rgb(168, 158, 142));
    { const dn = I(rgb(104, 92, 78), V, 0.05), rim: V3[] = Array.from({ length: 33 }, (_, i) => R(c + Math.cos(i * 0.19635) * 0.95, 1.5 + Math.sin(i * 0.19635) * 0.95, V - 0.02 + 0.06 - 0.06)); for (let i = 0; i < 32; i++) k.tri('inn', R(c, 1.5, V - 0.02 + 0.06 - 0.06), rim[i], rim[i + 1], dn), k.bar('inn', rim[i], rim[i + 1], 0.05, 0.05, I(rgb(190, 180, 164), V, 0.15)); }
    for (const h of [0.95, 1.35]) q.box(c - 0.8, c + 0.8, h, h + 0.05, V - 0.16, V, rgb(182, 172, 156)); for (let i = 0; i < 7; i++) { const u = c - 0.6 + i * 0.2; q.box(u, u + 0.08, i % 2 ? 1.4 : 1.0, (i % 2 ? 1.4 : 1.0) + 0.12 + (i % 3) * 0.05, V - 0.13, V - 0.05, [rgb(120, 96, 72), rgb(196, 190, 178), rgb(84, 92, 84)][i % 3]); }
    q.drop(c + 0.25, 2.05, V - 0.12, 2.44, 0.11, rgb(255, 226, 180), 3);
    for (let i = 0; i < 16; i++) q.box(N1 + 0.1 + i * 0.07, N1 + 0.16 + i * 0.07, 0.02, HH - 0.25, V + 0.1 + (i % 2) * 0.05, V + 0.16 + (i % 2) * 0.05, rgb(104, 90, 80));
    q.box(N1, N1 + 1.4, HH - 0.25, HH, V, V + 0.3, SAND), q.box(N1 + 0.05, N1 + 1.35, HH - 0.28, HH - 0.25, V + 0.05, V + 0.1, rgb(255, 214, 150), 1.6);
    // the desk before it, a screen and a vase on it, somebody behind, somebody asking
    q.box(4.3, 6.1, 0, 0.98, V - 1.5, V - 0.95, rgb(176, 166, 150)), q.box(4.25, 6.15, 0.98, 1.03, V - 1.55, V - 0.9, rgb(198, 192, 180)), q.box(5.3, 5.75, 1.08, 1.36, V - 1.2, V - 1.17, rgb(34, 36, 40)), q.box(4.5, 4.58, 1.03, 1.25, V - 1.3, V - 1.22, rgb(110, 120, 108));
    for (let i = 0; i < 7; i++) q.box(4.5 + Math.sin(i) * 0.1, 4.52 + Math.sin(i) * 0.1, 1.2, 1.5 + (i % 3) * 0.06, V - 1.27 + Math.cos(i) * 0.1, V - 1.25 + Math.cos(i) * 0.1, rgb(86, 104, 74));
    q.who(5.2, V - 0.55, 0), q.who(5.6, V - 2.1, Math.PI - 0.3, false, 0, 3), q.who(8.9, 2.2, 0.6, false, 0, 1);
    // the lift in its block, the basin by the corner window, the raised seat along the glass of the east side
    q.box(-1.0, 2.9, 0, HH, 5.9, 8.5, rgb(150, 142, 130)), q.box(2.9, 2.93, 0, 2.15, 6.5, 7.6, rgb(150, 152, 152)), q.box(2.93, 2.94, 0, 2.15, 7.03, 7.05, rgb(60, 62, 64)), q.box(2.9, 2.94, 1.0, 1.25, 7.75, 7.87, rgb(60, 62, 64));
    q.box(1.4, 3.3, 0, 0.85, 0.85, 1.4, rgb(146, 136, 120)), q.box(1.37, 3.33, 0.85, 0.9, 0.82, 1.43, rgb(206, 204, 196)); for (const u of [1.9, 2.8]) q.bar([u, 0.9, 1.3], [u, 1.12, 1.3], 0.025, rgb(140, 118, 80)), q.bar([u, 1.12, 1.3], [u, 1.1, 1.14], 0.025, rgb(140, 118, 80));
    for (const u of [1.9, 2.4, 2.9]) q.box(u - 0.005, u + 0.005, 0.05, 0.8, 0.84, 0.85, rgb(96, 88, 78));
    q.box(0.0, 2.2, 0, 0.3, 2.4, 5.2, rgb(146, 136, 120)), q.box(0.9, 2.6, 0.3, 0.33, 2.45, 2.95, rgb(168, 156, 138)), q.table(1.5, 3.9, 0.42, 0.5, rgb(166, 152, 132)), q.who(1.3, 3.3, 2.4, true, 0.46);
    for (const [u, v] of [[3.9, 2.0], [12.2, 2.0]]) q.box(u - 0.35, u + 0.35, 0, HH, v, v + 0.55, rgb(140, 138, 132));
    // the stairs up along the lane's side, their rail of uprights
    for (let i = 0; i < 13; i++) q.box(11.6, 12.9, i * 0.18, (i + 1) * 0.18, 3.6 + i * 0.27, 3.87 + i * 0.27, rgb(150, 146, 138));
    for (let i = 0; i < 16; i++) q.box(11.52, 11.55, i * 0.15, 1.0 + i * 0.15, 3.4 + i * 0.22, 3.43 + i * 0.22, rgb(54, 50, 46)); q.bar([11.53, 1.0, 3.4], [11.53, 3.1, 6.4], 0.045, rgb(54, 50, 46));
    for (let i = 0; i < 10; i++) q.box(10.0 + i * 0.16, 10.02 + i * 0.16, 0, 1.0, 3.38, 3.41, rgb(54, 50, 46)); q.box(10.0, 11.55, 1.0, 1.04, 3.37, 3.42, rgb(54, 50, 46));
    // rails of spots, two air conditioners, lamps on the walls, a sign for the way out
    for (const v of [1.5, 3.4, 5.3]) { q.box(1.5, 11.5, HH - 0.02, HH, v - 0.015, v + 0.015, rgb(190, 186, 176)); for (let u = 2.1; u < 11.4; u += 1.55) { const p = q.at(u, HH - 0.2, v); k.tube('inn', p[0], p[2], 0.035, p[1], p[1] + 0.16, I(rgb(206, 204, 198), v), 8), disc(k, [p[0], p[1] - 0.004, p[2]], 0.034, I(rgb(255, 240, 214), v, 4), 8); } }
    for (const [u, v] of [[4.8, 2.1], [8.6, 3.9]]) { q.box(u - 0.45, u + 0.45, HH - 0.03, HH - 0.005, v, v + 0.9, rgb(206, 206, 202)); for (let i = 0; i < 5; i++) q.box(u - 0.28, u + 0.28, HH - 0.034, HH - 0.03, v + 0.2 + i * 0.1, v + 0.25 + i * 0.1, rgb(120, 122, 122)); }
    for (const u of [3.3, 9.3]) { const p = R(u, 1.9, u < 4 ? 5.86 : V - 0.03); ball(k, 'inn', p, 0.07, I(rgb(255, 224, 170), 4, 3.4), 8); }
    q.box(9.9, 10.2, HH - 0.3, HH - 0.14, 3.2, 3.23, rgb(70, 130, 96), 0.9);
  });
  const un = new Face(k, q2(-133.4, 615.4), q2(-136.2, 615.4)), uw = new Face(k, q2(-136.3, 615.2), q2(-136.3, 617.2));
  coffee(k, un, [0, un.len, 3.95, 5.5], 0, 3, { deep: 3.4, shelves: false, people: 0.9, wall: rgb(150, 124, 96), bar: [0.2, 0.9] }), un.pane(0, un.len, 3.95, 5.5, 0, 0.1, 1);
  uw.pane(0, uw.len, 3.95, 5.2, 0, 0.1, 1);
  const T = L(rgb(112, 70, 46), 0.3, 0);
  const bm = [q2(-131.6, 613.95), q2(-136.5, 613.95), q2(-136.6, 614.3), q2(-136.6, 617.1)];
  for (let i = 0; i < 3; i++) {
    const f = new Face(k, bm[i], bm[i + 1]);
    f.rect('metal', 0, f.len, 3.36, 3.92, 0, T);
    if (f.len > 1) f.wash(0.2, f.len - 0.2, 3.36, 3.92, 0.01, rgb(92, 62, 34));
  }
  const soff = outward([bm[0], bm[1], bm[2], bm[3], q2(-136.25, 617.1), q2(-136.25, 615.1), q2(-135.7, 614.55), q2(-131.6, 614.55)]);
  k.cap('metal', soff, 3.36, T, true), k.cap('metal', outward([bm[0], bm[1], bm[2], bm[3], q2(-134, 617.1), q2(-131.6, 615)]), 3.93, T);
  k.detail(() => { for (const x of [-132.6, -133.8, -135]) { const p = q2(x, 614.25); disc(k, [p[0], 3.35, p[1]], 0.06, I(rgb(255, 232, 196), 0, 3), 10); } });
  k.detail(() => {
    const bar = (f: Face, us: number[], t = 0.06) => { for (const u of us) f.box('metal', u - 0.025, u + 0.025, fl, y1, 0, t, G); f.box('metal', 0, f.len, fl, fl + 0.07, 0, t, G), f.box('metal', 0, f.len, y1 - 0.07, y1, 0, t, G); };
    bar(hn, [0.03, 1.1, 2.6, 4.1, 5.4, 6.6]), bar(hw, [0.05, 1.2, 2.3, 3.45, 4.6]), bar(he, [0.05, 0.6, 2.35, hn.len ? 4.2 : 0, he.len - 0.05]), bar(hb0, [1.6, 3.2]), bar(hc, []);
    he.box('metal', 0.6, 2.35, 2.5, 2.6, 0, 0.07, G), hw.box('metal', 2.3, 3.45, 2.45, 2.55, 0, 0.07, G), hn.box('metal', 2.6, 5.4, 2.5, 2.58, 0, 0.07, G);
    // on the glass: a line of small letters, a comma of grey
    for (const [f, u] of [[hn, 0.3], [hw, 0.2], [he, 2.6]] as const) for (let i = 0; i < 7; i++) f.rect('face', u + i * 0.09, u + 0.065 + i * 0.09, 1.55, 1.62, 0.012, { col: rgb(196, 194, 186), aux: [0.1, 0.25, 0] });
  });
  doors(he, 0.62, 2.33, fl, 2.5, 0.02, G), doors(hw, 2.33, 3.42, fl, 2.45, 0.02, G), doors(hn, 2.63, 5.37, fl, 2.5, 0.02, G);
  // the pier of concrete between the two glazed sides and the block with the fire plug
  k.box('conc', q2(-136.0, 0)[0], fl, q2(0, 614.85)[1], 0.3, y1 - fl, 0.3, 0.6, L(rgb(118, 124, 122)));
  const hb = q2(-137.05, 616.2);
  k.box('conc', hb[0], -0.2, hb[1], 0.32, 0.86, 0.36, 0, L(rgb(130, 131, 129)));
  k.detail(() => { k.box('metal', hb[0] - 0.33, 0.42, hb[1], 0.02, 0.14, 0.07, 0, L(rgb(150, 48, 42))), k.box('metal', hb[0] - 0.33, 0.2, hb[1] + 0.15, 0.015, 0.16, 0.05, 0, L(STEEL)), k.tube('metal', hb[0] - 0.1, hb[1] - 0.15, 0.05, 0.66, 0.8, L(rgb(150, 48, 42)), 10); });
  cone(k, q2(-137.4, 621.3)[0], q2(-137.4, 621.3)[1]);
  // a smooth floor out to the kerb, a channel under its grate, the stairs down to the basement between low stones, black rails along the higher pavement
  const floor = outward([q2(-128.4, 613.2), q2(-134.6, 611.9), q2(-138.6, 612.6), q2(-138.1, 621.2), q2(-136.6, 621.2), q2(-129, 616)]);
  k.cap('conc', floor, fl - 0.02, L(rgb(122, 114, 104), 1.6, 1.6)), k.ring('conc', floor, -0.6, fl - 0.02, L(rgb(130, 128, 122)));
  const ef = outward([q2(-122.3, 612.4), q2(-121.3, 621), q2(-123.6, 621), q2(-124.7, 615), q2(-128.6, 615), q2(-128.4, 612.9)]); // (and before the east door)
  k.cap('conc', ef, 0.06, L(rgb(120, 117, 110), 1.6, 1.6)), k.ring('conc', ef, -0.6, 0.06, L(rgb(130, 128, 122)));
  k.detail(() => {
    const grate = (a: V2, b: V2, w: number, y: number) => { const f = new Face(k, a, b), n = Math.round(f.len / 0.055); k.cap('metal', outward([f.xz(0, 0), f.xz(f.len, 0), f.xz(f.len, w), f.xz(0, w)]), y + 0.006, L(rgb(40, 42, 44))); for (let i = 0; i <= n; i++) f.box('metal', (i * f.len) / n - 0.008, (i * f.len) / n + 0.008, y, y + 0.016, 0.01, w - 0.01, L(rgb(120, 124, 126))); for (const e of [0, w - 0.03]) f.box('metal', 0, f.len, y, y + 0.018, e, e + 0.03, L(rgb(120, 124, 126))); };
    grate(q2(-137.9, 613.4), q2(-137.5, 618.6), 0.26, fl - 0.02), grate(q2(-123.3, 612.9), q2(-124.6, 613.4), 0.24, 0.06);
    { const p = q2(-123.2, 613.9); k.tube('metal', p[0], p[1], 0.33, 0.05, 0.075, L(rgb(84, 86, 86)), 20), k.tube('metal', p[0], p[1], 0.27, 0.075, 0.08, L(rgb(64, 66, 66), 0.06, 0.06), 20); }
    { const a = new Face(k, q2(-124.9, 614.75), q2(-127.9, 614.75)); k.cap('metal', outward([a.xz(0.15, 0.1), a.xz(3.1, 0.1), a.xz(3.1, 1.0), a.xz(0.15, 1.0)]), 0.07, L(rgb(24, 24, 24))); for (let i = 0; i < 6; i++) a.box('conc', 0.2 + i * 0.3, 0.42 + i * 0.3, 0.065, 0.075 - i * 0.0005, 0.12, 0.98, L(shade(rgb(120, 117, 110), 0.8 - i * 0.13))); a.box('stone', 0, 3.2, 0.05, 0.3, 1.0, 1.22, L(rgb(126, 124, 118))), a.box('stone', -0.2, 0.1, 0.05, 0.2, 0.0, 1.22, L(rgb(126, 124, 118))); for (let i = 0; i < 8; i++) a.box('metal', 0.6 + i * 0.35, 0.625 + i * 0.35, 0.3, 1.15, 1.08, 1.1, L(BLACK)); a.box('metal', 0.6, 3.1, 1.13, 1.17, 1.07, 1.11, L(BLACK)); }
    // rails: along the pavement, turning down into the floor, and round the east side
    const run = (p: V2[], y: number) => { for (let j = 0; j + 1 < p.length; j++) { const f = new Face(k, p[j], p[j + 1]), n = Math.max(1, Math.round(f.len / 1.5)); for (let i = 0; i <= n; i++) k.bar('metal', f.at((f.len * i) / n, y - 0.2), f.at((f.len * i) / n, y + 1.1), 0.05, 0.05, L(BLACK)); for (const h of [0.35, 0.72, 1.1]) k.bar('metal', f.at(0, y + h), f.at(f.len, y + h), 0.04, 0.04, L(BLACK)); } };
    run([q2(-126.6, 612.5), q2(-131, 611.95), q2(-134.4, 611.6), q2(-136, 611.75), q2(-136.9, 612.3)], 0.02), run([q2(-121.9, 613), q2(-126, 612.45)], 0.02);
    const p = q2(-125, 622.4);
    k.tube('metal', p[0], p[1], 0.035, 21, 24.6, L(rgb(150, 150, 148)), 6); for (let i = 0; i < 4; i++) k.bar('metal', [p[0] - 0.4, 24.4 - i * 0.18, p[1]], [p[0] + 0.4, 24.4 - i * 0.18, p[1]], 0.016, 0.016, L(rgb(150, 150, 148)));
    for (const x of [-132.6, -133.1, -134]) { const t = Q(x, top(x), sheet(x, top(x)) + 0.1); k.box('metal', t[0], t[1], t[2], 0.05, 0.22, 0.05, 0, L(rgb(52, 52, 54))); }
  });
  for (const [x, z, s] of [[-127.6, 612.75, 1]]) tub(k, q2(x, z)[0], fl - 0.02, q2(x, z)[1], 0.2, s + 20, rgb(96, 94, 90), 0.34);
}
