// 서엑스 아티움 (the hall of shows west of the trade tower; docs/districts/samsung.md 3): a box of dark glass whose south and east faces carry
// one screen 81 m long and 20 m high, bent round the corner between them, over a foot of stone with shops and under a dark eave.
import { fitOut } from '../../trades';
import { camera, downlights, L, rgb, shade, storeys, bands, type Kit, type V2, type V3 } from './parts';

const RING: V2[] = [[11866.65, 5258.3], [11845.8, 5212.65], [11902.65, 5187.05], [11923.45, 5232.75]], H = 38, S0 = 10, S1 = 30, R = 4;
export function artium(k: Kit) {
  const F = k.faces(RING), dark = rgb(34, 42, 46), st = L(rgb(150, 146, 140), 1.2, 0.6);
  const s = F.find((f) => f.n[1] > 0.8)!, e = F.find((f) => f.n[0] > 0.8)!, page = k.page.at('ss_wall'), TOT = 52 + 1.5708 * R + 26;
  for (const f of F) {
    const n = f.len, scr = f === s || f === e;
    f.rect('stone', 0, n, 0, S0, 0, st), f.rect('stone', 0, n, 0, 0.9, 0.06, L(rgb(92, 90, 86), 1.2, 0));
    if (scr) { const m = Math.round((n - 4) / 8); if (f === s) fitOut(k, f, 2, n - 2, 0.3, 4.6, 0.04, ['clothes', 'cafe', 'music', 'beauty', 'books', 'bakery'], 71, rgb(150, 146, 140)); else f.glass(2, n - 2, 0.9, 4.6, 0.02, { nu: m * 3, nv: 1, col: rgb(40, 50, 54), use: 2 }); k.detail(() => { for (let i = 0; i <= m; i++) f.box('stone', 2 + (i * (n - 4)) / m - 0.3, 2 + (i * (n - 4)) / m + 0.3, 0, S0, 0, 0.25, st); f.wash(2, n - 2, S0 - 0.2, 5, 0.03, rgb(80, 74, 60)); camera(f, 3, 5, 0.26); }); storeys(f, 0, n, S1, H - 1.5, 3.3, 1.6, dark, { d: -0.1 }); }
    else { storeys(f, 0.8, n - 0.8, S0, H - 1.5, 4.6, 1.6, rgb(54, 70, 72), { d: 0.02 }); bands(f, 0, n, S0, H - 1, 4.6, 0.6, 0.2, L(rgb(140, 146, 146), 1.6, 0)); f.glass(4, n - 4, 0.9, 5, 0.02, { nu: Math.round((n - 8) / 2.4), nv: 1, col: rgb(40, 50, 54), use: 2 }); }
    // the eave: a dark slab standing out over all of it
    f.box('metal', -2.2, n + 2.2, H - 1.5, H, -1, 2.2, L(rgb(40, 42, 46), 2, 0), false); k.detail(() => downlights(f, 0, n, H - 1.52, 0.4, 2, 3));
  }
  k.cap('metal', RING, H, L(rgb(70, 72, 74), 2, 2)); k.detail(() => { const c: V2 = [11884.6, 5222.7]; for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832, b = ((i + 1) / 20) * 6.2832, P = (t: number, r: number): V3 => [c[0] + Math.cos(t) * r, H + 0.05, c[1] + Math.sin(t) * r]; k.quad('conc', P(a, 7), P(b, 7), P(b, 7.6), P(a, 7.6), L(rgb(200, 200, 190))); } });
  // the screen: its case 0.5 m out of the glass, the picture running round the corner
  const C = s.xz(s.len - R, -R), a0 = Math.atan2(s.n[1], s.n[0]), at = (t: number): [V2, V2] => {
    if (t < 52) { const u = s.len - R - 52 + t; return [s.xz(u, 0.5), s.n]; }
    if (t > TOT - 26) { const u = R + (t - (TOT - 26)); return [e.xz(u, 0.5), e.n]; }
    const a = a0 - (t - 52) / R, n: V2 = [Math.cos(a), Math.sin(a)]; return [[C[0] + n[0] * (R + 0.5), C[1] + n[1] * (R + 0.5)], n];
  };
  const cuts = [0, 13, 26, 39, 52, ...[1, 2, 3, 4, 5, 6].map((i) => 52 + (i * 1.5708 * R) / 6), TOT - 13, TOT], case_ = L(rgb(30, 31, 34));
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [p, pn] = at(cuts[i]), [q, qn] = at(cuts[i + 1]), u0 = page.u0 + ((page.u1 - page.u0) * cuts[i]) / TOT, u1 = page.u0 + ((page.u1 - page.u0) * cuts[i + 1]) / TOT, l = { col: [1, 1, 1] as V3, aux: [1.5, 0, 0] as V3 };
    k.tri('sign', [p[0], S0, p[1]], [q[0], S0, q[1]], [q[0], S1, q[1]], l, [[u0, page.v0], [u1, page.v0], [u1, page.v1]], [[pn[0], 0, pn[1]], [qn[0], 0, qn[1]], [qn[0], 0, qn[1]]]);
    k.tri('sign', [p[0], S0, p[1]], [q[0], S1, q[1]], [p[0], S1, p[1]], l, [[u0, page.v0], [u1, page.v1], [u0, page.v1]], [[pn[0], 0, pn[1]], [qn[0], 0, qn[1]], [pn[0], 0, pn[1]]]);
    for (const [y, up] of [[S0, 0], [S1, 1]]) { const A: V3 = [p[0], y, p[1]], B: V3 = [q[0], y, q[1]], Cc: V3 = [q[0] - qn[0] * 0.6, y, q[1] - qn[1] * 0.6], D: V3 = [p[0] - pn[0] * 0.6, y, p[1] - pn[1] * 0.6]; if (up) k.quad('metal', A, B, Cc, D, case_); else k.quad('metal', D, Cc, B, A, case_); }
  }
  for (const t of [0, TOT]) { const [p, n] = at(t), b: V3 = [p[0] - n[0] * 0.6, S0, p[1] - n[1] * 0.6]; k.bar('metal', [(p[0] + b[0]) / 2, S0, (p[1] + b[2]) / 2], [(p[0] + b[0]) / 2, S1, (p[1] + b[2]) / 2], 0.6, 0.1, case_); }
  s.letters('ss_artium', s.len - 18, S1 + 1.6, 1.3, { col: rgb(222, 222, 216), d: 0, t: 0.1, day: 0.1, night: 1.6 });
  void shade;
}
