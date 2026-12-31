// The rust-red corner house on the steps of 신흥로25길 (docs/districts/itaewon.md 1-4): old brick below, two
// glazed floors between steel bands, a spiral stair outside. Plans and elevations are the architects'.
import { Face, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { DARK, L, sheet, skin } from './parts';

// x east, y south of the glass corner (the plan's north is up); level 0 is the lane at that corner
const M = (x: number, y: number): V2 => [5108.35 + 0.9956 * x - 0.07 * y, 1405.6 + 0.094 * x + 0.9975 * y];
const RUST = L(rgb(76, 46, 38)), RUST2 = L(rgb(62, 38, 32)), BRICK = L(rgb(88, 71, 63)), RED = L(rgb(84, 48, 40)), CLEAR = shade(rgb(255, 170, 96), 0.13);
const SW: V2 = [0.65, 5.75], SE: V2 = [5.2, 5.75], E: V2 = [8.65, 1.3], NE: V2 = [8.8, 0.3], N1: V2 = [6.8, -0.2], N0: V2 = [5.2, -0.2];
const TOP: V2[] = [[0, 0], [0, 4.7], SW, SE, E, NE, N1, N0, [5.2, 0]];
const LOW: V2[] = [[0.65, 0], SW, SE, E, NE, N1, N0, [5.2, 0]];

export function spiralHouse(k: Kit) {
  const face = (a: V2, b: V2) => new Face(k, M(...a), M(...b)), v = (p: V2, h: number): V3 => { const q = M(...p); return [q[0], h, q[1]]; };
  const ring = (r: V2[], out: number): V2[] => {
    const c = r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]);
    return r.map((p) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + ((p[0] - c[0]) / d) * out, p[1] + ((p[1] - c[1]) / d) * out] as V2; });
  };
  const sides = (r: V2[], f: (g: Face, i: number) => void) => r.forEach((p, i) => f(face(p, r[(i + 1) % r.length]), i));
  const lit = (f: Face, u0: number, u1: number, y0: number, y1: number, d = 0) => {
    f.room(u0, u1, y0, y1, d - 0.06, 5, y1 - y0, 2, rgb(176, 158, 132));
    f.pane(u0, u1, y0, y1, d - 0.04, 0.42, 1.6);
  };
  const win = (f: Face, h: [number, number, number, number], n = 1, d = 0.14) => {
    lit(f, ...h, -d);
    f.reveal('metal', { u0: h[0], u1: h[1], y0: h[2], y1: h[3] }, d, RUST2);
    k.detail(() => f.frame({ u0: h[0], u1: h[1], y0: h[2], y1: h[3] }, -d + 0.02, 0.06, 0.06, RUST2, { u: Array.from({ length: n - 1 }, (_, i) => h[0] + ((h[1] - h[0]) * (i + 1)) / n) }));
  };
  type Win = [number, number, number, number];
  const wall = (f: Face, m: 'brick' | 'stone', y0: number, y1: number, hs: Win[], l: ReturnType<typeof L>) => {
    f.wall(m, 0, f.len, y0, y1, hs.map((h) => ({ u0: h[0], u1: h[1], y0: h[2], y1: h[3] })), l);
    for (const h of hs) win(f, h, h[1] - h[0] > 1.6 ? 2 : 1);
  };
  // the two old storeys: painted base, bare brick
  const w0: Record<number, Win[]> = { 0: [[0.7, 2.1, 0.68, 1.6], [3.15, 4.55, 0.68, 1.6]] };
  const w1: Record<number, Win[]> = { 0: [[0.9, 3, 2.9, 4.08], [3.8, 5.2, 2.9, 4.08]], 2: [[2.1, 2.7, 2.7, 3.3]] };
  sides(LOW, (f, i) => {
    wall(f, 'stone', -1.5, 2.1, w0[i] ?? [], RUST);
    f.box('metal', -0.02, f.len + 0.02, 2.06, 2.13, 0, 0.05, RUST2);
    if (i === 0) k.detail(() => f.wash(0, f.len, 2.05, 1.2, 0.02, shade(CLEAR, 0.5)));
    wall(f, i > 2 ? 'stone' : 'brick', 2.1, 4.15, w1[i] ?? [], i > 2 ? RUST : BRICK);
  });
  // the bands, a lamp line on top of each
  for (const [a, b] of [[4.12, 4.6], [6.8, 7.25], [9.4, 9.87]]) {
    k.block('stone', ring(TOP, 0.1).map((p) => M(...p)), a, b, RUST, true, L(rgb(120, 112, 104)));
    sides(ring(TOP, 0.11), (f, i) => {
      f.box('metal', -0.03, f.len + 0.03, b - 0.03, b + 0.03, -0.12, 0.04, RUST2);
      if (i < 3 || i > 6) k.detail(() => f.wash(0, f.len, b - 0.03, a, 0.015, CLEAR));
    });
  }
  // the two glazed floors
  for (const s of [0, 1]) {
    const y0 = s ? 7.25 : 4.6, y1 = s ? 9.4 : 6.8, m = s ? 'stone' : 'brick', l = s ? RUST : BRICK;
    sides(TOP, (f, i) => {
      const glaze = (u0: number, u1: number, cuts: number[]) => {
        lit(f, u0, u1, y0, y1);
        k.detail(() => f.frame({ u0, u1, y0, y1 }, 0, 0.05, 0.08, L(rgb(74, 42, 34)), { u: cuts }));
      };
      if (i === 0) glaze(0, f.len, [1.54, 3.16]);
      else if (i === 1) glaze(0, f.len, []);
      else if (i === 2) {
        wall(f, m, y0, y1, [[2.8, 4.05, y0 + 0.02, y1 - 0.05]], l);
        k.detail(() => { f.box('metal', 3.05, 3.09, y0 + 0.6, y0 + 1.7, 0.02, 0.06, L(DARK)); const q = f.at(4.3, y0 + 1.7, 0.1); k.box('lamp', q[0], q[1], q[2], 0.07, 0.07, 0.07, 0.4, { col: rgb(255, 214, 160) }, true); });
      } else if (i === 3) wall(f, m, y0, y1, s ? [] : [[1.4, 2.2, y0 + 1.1, y1 - 0.05], [3.6, 3.95, y0 + 1.5, y1 - 0.1]], l);
      else if (i === 5) wall(f, 'stone', y0, y1, [[0.9, 1.4, y0 + 1.25, y0 + 1.8]], RUST);
      else if (i === 8) {
        const e = s ? 0.7 : 4.57;
        glaze(e, f.len, s ? [1.8, 3, 4.1] : []);
        if (e > 0) wall(face([5.2, 0], [5.2 - e, 0]), s ? 'stone' : 'brick', y0, y1, s ? [] : [[0.05, 1.1, y0 + 0.02, y1 - 0.02]], s ? RUST : BRICK);
      } else wall(f, 'stone', y0, y1, [], RUST);
    });
  }
  // the roof terrace behind perforated panels
  const P = L(rgb(74, 46, 39)), mesh = (a: V3, b: V3, c: V3, e: V3) => { k.quad('pane', a, b, c, e, { col: [1, 1, 1], aux: [0.26, 0.5, 0] }); k.quad('pane', b, a, e, c, { col: [1, 1, 1], aux: [0.26, 0.5, 0] }); };
  sides(ring(TOP, 0.04), (f, i) => {
    if (f.len < 0.5) return;
    const g0 = i === 2 ? 2.6 : f.len, bay = (u0: number, u1: number) => {
      const n = Math.max(1, Math.round((u1 - u0) / 0.95));
      mesh(f.at(u0, 9.95, 0), f.at(u1, 9.95, 0), f.at(u1, 11.2, 0), f.at(u0, 11.2, 0));
      for (const y of [9.95, 11.2]) f.box('metal', u0, u1, y - 0.025, y + 0.025, -0.03, 0.03, P, true);
      for (let j = 0; j <= n; j++) { const u = Math.min(u1 - 0.02, Math.max(u0 + 0.02, u0 + ((u1 - u0) * j) / n)); f.box('metal', u - 0.02, u + 0.02, 9.87, 11.2, -0.03, 0.03, P, true); }
      k.detail(() => { f.wire('metal', [[u0, 10.9, -0.07], [u1, 10.9, -0.07]], 0.04, P); f.wash(u0, u1, 11.17, 10.7, -0.035, shade(CLEAR, 0.6)); });
    };
    bay(0, g0);
    if (g0 < f.len - 0.8) bay(4.1, f.len);
  });

  // the spiral stair: one turn from landing to landing round a post
  const C: V2 = [2.34, 6.83], R = 0.93;
  const path = (r: number): V2[] => {
    const q: V2[] = [[3.4, C[1] - r], [2.9, C[1] - r]];
    for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 - (i * Math.PI) / 10; q.push([C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)]); }
    q.push([2.9, C[1] + r], [3.4, C[1] + r]);
    return q;
  };
  const out = path(R), inn = path(0.12), n = out.length;
  for (const h of [4.6, 7.25]) {
    const rise = h === 4.6 ? 2.65 : 2.62, y = (i: number) => h + (rise * Math.max(0, i - 0.4)) / (n - 1.4);
    skin(k, 'metal', [out.map((p, i) => v(p, y(i) - 0.32)), out.map((p, i) => v(p, y(i) + 0.14))], RUST2);
    skin(k, 'metal', [out.map((p, i) => v(p, y(i) - 0.32)), inn.map((p, i) => v(p, y(i) - 0.24))], RUST2);
    k.detail(() => {
      const a = out.map((p, i) => v(p, y(i) + 0.14)), b = out.map((p, i) => v(p, y(i) + 1.15));
      for (let i = 0; i + 1 < n; i++) {
        mesh(a[i], a[i + 1], b[i + 1], b[i]);
        k.bar('metal', b[i], b[i + 1], 0.045, 0.045, P);
        k.bar('metal', a[i], a[i + 1], 0.03, 0.03, P);
        const st = 17, s0 = Math.floor((i * st) / (n - 1)), s1 = Math.floor(((i + 1) * st) / (n - 1));
        for (let s = s0; s < s1; s++) {
          const t0 = s / st, t1 = (s + 1) / st, at = (q: V2[], t: number): V2 => { const x = t * (n - 1), j = Math.min(n - 2, Math.floor(x)); return [q[j][0] + (q[j + 1][0] - q[j][0]) * (x - j), q[j][1] + (q[j + 1][1] - q[j][1]) * (x - j)]; };
          const hh = h + (rise * (s + 1)) / 18;
          k.quad('metal', v(at(inn, t0), hh), v(at(out, t0), hh), v(at(out, t1), hh), v(at(inn, t1), hh), RUST);
          k.quad('metal', v(at(inn, t0), hh - rise / 18), v(at(out, t0), hh - rise / 18), v(at(out, t0), hh), v(at(inn, t0), hh), RUST2);
        }
      }
      for (const i of [0, 4, 7, 10, n - 1]) k.bar('metal', a[i], b[i], 0.035, 0.035, P);
    });
    // the landing it reaches, white underneath
    const g = h + rise, tri: V2[] = [[3.38, 5.75], [3.38, 7.78], [3.75, 7.78], [5.3, 5.8]];
    k.block('metal', tri.map((p) => M(...p)), g - 0.34, g, RUST2, true, RUST);
    k.cap('stone', tri.map((p) => M(p[0] + (4 - p[0]) * 0.12, p[1] + (6.6 - p[1]) * 0.12)), g - 0.35, L(rgb(206, 200, 188)), true);
    k.detail(() => {
      const e = face([3.75, 7.78], [5.3, 5.8]);
      mesh(e.at(0, g, 0), e.at(e.len, g, 0), e.at(e.len, g + 1.2, 0), e.at(0, g + 1.2, 0));
      for (const u of [0.03, e.len / 2, e.len - 0.03]) e.box('metal', u - 0.02, u + 0.02, g, g + 1.2, -0.03, 0.03, P, true);
      e.wire('metal', [[0, g + 1.2, 0], [e.len, g + 1.2, 0]], 0.05, P);
      const q = M(4.1, 6.6);
      k.box('lamp', q[0], g - 0.37, q[1], 0.08, 0.03, 0.08, 0, { col: rgb(255, 230, 190) }, true);
    });
  }
  k.bar('metal', v(C, 3), v(C, 10.9), 0.13, 0.13, P);
  // the brick block under it with the shop's door, and the red steps up beside it
  const D = face([1.9, 5.75], [1.9, 7.9]);
  D.wall('brick', 0, D.len, -1.5, 4.6, [{ u0: 0, u1: 0.85, y0: 1.95, y1: 3.95 }], BRICK);
  lit(D, 0, 0.85, 1.95, 3.95, -0.1);
  D.box('metal', -0.05, 1.05, 4, 4.12, 0, 0.6, RUST2);
  face([1.9, 7.9], [3.1, 7.9]).rect('brick', 0, 1.2, -1.5, 4.6, 0, BRICK);
  k.cap('stone', [[1.9, 5.75], [1.9, 7.9], [3.4, 7.9], [5.2, 5.75]].map((p) => M(...(p as V2))), 4.6, L(rgb(120, 76, 66)));
  k.detail(() => {
    D.frame({ u0: 0, u1: 0.85, y0: 1.95, y1: 3.95 }, -0.08, 0.05, 0.05, RUST2);
    const q = D.at(1.12, 3.5, 0.1);
    k.box('lamp', q[0], q[1], q[2], 0.08, 0.08, 0.08, 0.4, { col: rgb(255, 214, 160) }, true);
  });
  // (the steps climb from the public stair, at 3.1, to the landing)
  const S = face([2.45, 9.1], [3.9, 7.25]);
  for (let i = 0; i < 9; i++) S.box('stone', (i * S.len) / 9, S.len, i ? 3.07 + i * 0.17 : -1.5, 3.07 + (i + 1) * 0.17, -0.95, 0, L(rgb(104, 62, 54)), true);
  for (const d of [0.02, -1.05]) sheet(k, S, 'metal', [[-0.1, 3], [0.4, 3], [S.len, 4.5], [S.len, 5.6], [0, 4.1], [-0.1, 4.1]], [], RUST2, { d });
  S.box('stone', 0, S.len, -1.5, 3.1, -1.05, 0, RED, true);
  const B = face([1.25, 6.9], [2.2, 8.5]);
  B.box('brick', 0, B.len, -1.5, 3.65, -0.25, 0, RED, true);
  k.detail(() => B.wash(0, B.len, 3.6, 2.8, 0.015, shade(CLEAR, 0.7)));
  k.cap('stone', [[0.65, 5.75], [0.65, 5.9], [1.3, 6.95], [1.95, 6.9], [1.95, 5.75]].map((p) => M(...(p as V2))), 1.95, L(rgb(120, 76, 66)));
  face([0.65, 5.85], [1.3, 6.95]).rect('stone', 0, 1.28, -1.5, 1.95, 0, RED);
  // the stepped wall before the sunk windows and its lamp post
  const W = face([-0.45, -0.15], [-0.45, 5.2]);
  for (const [a, b, h] of [[0.4, 2.9, 0.95], [2.9, 4.3, 1.3], [4.3, W.len, 1.65]]) W.box('stone', a, b, -1.5, h, -0.2, 0, RED, true);
  W.box('brick', 0, 0.45, -1.5, 1.35, -0.42, 0.03, RED, true);
  W.box('stone', -0.04, 0.49, 1.35, 1.43, -0.46, 0.07, RUST2, true);
  k.detail(() => {
    for (const y of [0.85, 1.15]) { const q = W.at(0.22, y, 0.1); k.box('lamp', q[0], q[1], q[2], 0.08, 0.08, 0.08, 0.3, { col: rgb(255, 222, 172) }, true); }
    // the gas pipe up the corner
    const F = face([0.65, 0], SW), pipe = L(rgb(120, 58, 46));
    F.wire('metal', [[4.4, 1.7, 0.09], [4.4, 2.35, 0.09], [5.5, 2.35, 0.09], [5.5, 4.05, 0.09]], 0.045, pipe);
    D.wire('metal', [[0, 4.02, 0.09], [1.6, 4.02, 0.09], [1.6, 3.5, 0.09]], 0.045, pipe);
    D.box('metal', 1.35, 1.85, 3.1, 3.5, 0.02, 0.22, L(DARK));
  });
}
