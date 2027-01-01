// 은평한옥마을: timber houses under curved roofs of grey tiles, put together from each outline's own wings: 팔작 roofs whose eaves lift towards the
// corners, rows of tiles with white plugs, rafters, posts and beams in orange pine, white plaster, lattice doors, walls of brick and mortar.
import { Face, outward, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { L } from './parts';
import { GROUPS, type House } from './hanokplan';

export const TILE = rgb(58, 61, 66), PINE = rgb(132, 84, 50), PLASTER = rgb(190, 187, 178), GRAN = rgb(150, 148, 142), LIME = rgb(182, 180, 172), SLATE = rgb(74, 74, 74);
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A quad turned so that it faces `to`. */
export function facing(k: Kit, m: Mat, q: [V3, V3, V3, V3], to: V3, l: Look, uv?: [V2, V2, V2, V2]) {
  const s = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], u = s(q[2], q[0]), v = s(q[3], q[1]), n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (dot(n, to) >= 0) k.quad(m, q[0], q[1], q[2], q[3], l, uv);
  else k.quad(m, q[3], q[2], q[1], q[0], l, uv && [uv[3], uv[2], uv[1], uv[0]]);
}
/** A wing: middle, half length and half width to its walls, turn, its ends: 1/2 run into another. */
export interface Wing { x: number; z: number; a: number; b: number; yaw: number; open: number }
export interface RoofLook { tile?: RGB; wood?: RGB; out?: number; lift?: number; gable?: number; soffit?: RGB }
/**
 * The roof of a wing. `E` its eaves over the floor, `rise` from there to the ridge. Tiles are rows of half-round ones (near by), the slope has their joints (far off).
 * `hide(x, z)`: that bit of eave is under another roof.
 */
export function roof(k: Kit, w: Wing, E: number, rise: number, o: RoofLook = {}, hide: (x: number, z: number) => boolean = () => false) {
  const out = o.out ?? 0.9, a = w.a + out, b = w.b + out, c = Math.cos(w.yaw), s = Math.sin(w.yaw), th = o.gable ?? 0.5, lift = o.lift ?? 0.42, tile = o.tile ?? TILE, wood = o.wood ?? PINE, T = L(tile, 0.31, 0.3), dark = L(shade(tile, 0.8));
  const at = (u: number, v: number, y: number): V3 => [w.x + c * u - s * v, y, w.z + s * u + c * v], near = (w.open & 1) > 0, far = (w.open & 2) > 0;
  const f = (t: number) => rise * (0.66 * t + 0.34 * t * t);
  /** On a long slope, and on the skirt under a gable. */
  const S = (u: number, t: number, e: number): V3 => at(u, e * b * (1 - t), E + f(t) + lift * ((Math.abs(u) / a) ** 4 * (1 - t) ** 2 * ((u < 0 ? near : far) ? 0 : 1) + 0.25 * 0));
  const K = (v: number, t: number, e: number): V3 => at(e * (a - t * b), v, E + f(t) + lift * (Math.abs(v) / b) ** 4 * (1 - t) ** 2);
  const end = (t: number, e: -1 | 1) => ((e < 0 ? near : far) ? w.a : a - Math.min(t, th) * b + (t > th ? 0.3 : 0));
  const up: V3 = [0, 1, 0], NU = Math.max(4, Math.round(a / 1.4)), TS = [0, 0.2, th, th + 0.001, 0.75, 1];
  for (const e of [-1, 1] as const)
    for (let j = 0; j < 5; j++) {
      if (j === 2) continue;
      const t0 = TS[j], t1 = TS[j + 1];
      for (let i = 0; i < NU; i++) {
        const U = (q: number, t: number) => { const p = -end(t, -1), r = end(t, 1), x = Math.sign(q - 0.5) * (1 - (1 - Math.abs(2 * q - 1)) ** 1.5) * 0.5 + 0.5; return p + (r - p) * x; }, q0 = i / NU, q1 = (i + 1) / NU, tt = (t: number) => (j === 3 ? Math.max(t, th + 0.01) : t);
        const A = U(q0, tt(t0)), B = U(q1, tt(t0)), C = U(q1, tt(t1)), D = U(q0, tt(t1));
        facing(k, 'stone', [S(A, t0, e), S(B, t0, e), S(C, t1, e), S(D, t1, e)], up, T, [[A, t0 * b], [B, t0 * b], [C, t1 * b], [D, t1 * b]]);
      }
    }
  const ends = ([-1, 1] as const).filter((e) => !(e < 0 ? near : far));
  for (const e of ends)
    for (const [t0, t1] of [[0, 0.25], [0.25, th]]) for (let i = 0; i < 4; i++) { const V = (q: number, t: number) => (q * 2 - 1) * b * (1 - t); facing(k, 'stone', [K(V(i / 4, t0), t0, e), K(V((i + 1) / 4, t0), t0, e), K(V((i + 1) / 4, t1), t1, e), K(V(i / 4, t1), t1, e)], up, T, [[V(i / 4, t0), t0 * b], [V((i + 1) / 4, t0), t0 * b], [V((i + 1) / 4, t1), t1 * b], [V(i / 4, t1), t1 * b]]); }
  // the gable: plaster between boards that follow the tiles
  for (const e of ends) {
    const u = e * (a - th * b - 0.28), P = (v: number, y: number, d = 0) => at(u + e * d, v, y), h = (v: number) => E + f(1 - Math.abs(v) / b) - 0.1, vs = [-(1 - th), -0.25, 0, 0.25, 1 - th].map((q) => q * b), to: V3 = [e * c, 0, e * s], lo = E + f(th) - 0.15;
    for (let i = 0; i < 4; i++) {
      facing(k, 'conc', [P(vs[i], lo), P(vs[i + 1], lo), P(vs[i + 1], h(vs[i + 1])), P(vs[i], h(vs[i]))], to, L(PLASTER));
      facing(k, 'metal', [P(vs[i], h(vs[i]) - 0.36, 0.2), P(vs[i + 1], h(vs[i + 1]) - 0.36, 0.2), P(vs[i + 1], h(vs[i + 1]) + 0.05, 0.2), P(vs[i], h(vs[i]) + 0.05, 0.2)], to, L(wood, 0, 0.2));
    }
    k.detail(() => { for (const [v, q] of [[0, 0.95], [-0.32 * b, 0.5], [0.32 * b, 0.5]]) facing(k, 'metal', [P(v - 0.07, lo, 0.04), P(v + 0.07, lo, 0.04), P(v + 0.07, lo + q * (h(v) - lo), 0.04), P(v - 0.07, lo + q * (h(v) - lo), 0.04)], to, L(wood)); });
  }
  // ridges: the top one, those down the gables, those to the corners; a white foot runs along them
  const ridge = (p: V3[], m: number, hh: number) => { for (let i = 0; i + 1 < p.length; i++) { const g = (q: V3, y: number): V3 => [q[0], q[1] + y, q[2]]; k.bar('conc', g(p[i], hh * 0.5), g(p[i + 1], hh * 0.5), m, hh, dark); if (!k.small) k.detail(() => k.bar('conc', g(p[i], 0.03), g(p[i + 1], 0.03), m + 0.05, 0.06, L(LIME))); } };
  const E0 = near ? -w.a : -end(1, -1), E1 = far ? w.a : end(1, 1), top = (u: number): V3 => { const q = S(u, 1, 1); return [q[0], q[1] + 0.16 * ((2 * (u - E0)) / (E1 - E0) - 1) ** 2, q[2]]; };
  ridge([0, 0.25, 0.5, 0.75, 1].map((q) => top(E0 + (E1 - E0) * q)), 0.26, 0.4);
  for (const e of ends) for (const g of [-1, 1] as const) {
    ridge([1, 0.78, th].map((t) => S(e * (a - th * b + 0.16), t, g)), 0.2, 0.24);
    ridge([th, 0.25, 0.02].map((t) => S(e * (a - t * b), t, g)), 0.2, 0.26);
    k.detail(() => { const q = S(e * (a - 0.02 * b), 0.02, g); k.box('conc', q[0], q[1] - 0.02, q[2], 0.13, 0.34, 0.13, 0.78 - w.yaw, L(LIME)); });
  }
  k.detail(() => { for (const [u, e] of [[E0, near], [E1, far]] as const) if (!e) { const q = top(u); k.box('conc', q[0], q[1], q[2], 0.1, 0.52, 0.16, -w.yaw, L(LIME)); } });
  // under the eaves: boards, rafters side by side, an edge of timber
  const wl = (v: V3): V3 => [v[0], v[1] - 0.07, v[2]], soff = L(o.soffit ?? shade(wood, 0.62)), down: V3 = [0, -1, 0], ty = out / b, yw = E + f(ty) - 0.1;
  for (const e of [-1, 1] as const) {
    for (let i = 0; i < NU; i++) { const u0 = -w.a - (near ? 0 : out) + ((2 * w.a + (near ? 0 : out) + (far ? 0 : out)) * i) / NU, u1 = u0 + (2 * w.a + (near ? 0 : out) + (far ? 0 : out)) / NU, cl = (u: number) => Math.max(-w.a, Math.min(w.a, u)); facing(k, 'metal', [wl(S(u0, 0, e)), wl(S(u1, 0, e)), at(cl(u1), e * w.b, yw), at(cl(u0), e * w.b, yw)], down, soff); facing(k, 'metal', [wl(S(u0, 0, e)), wl(S(u1, 0, e)), S(u1, 0, e), S(u0, 0, e)], [-e * s, 0, e * c], L(wood)); }
  }
  for (const e of ends) for (let i = 0; i < 4; i++) { const v0 = -b + (b * i) / 2, v1 = v0 + b / 2, cl = (v: number) => Math.max(-w.b, Math.min(w.b, v)); facing(k, 'metal', [wl(K(v0, 0, e)), wl(K(v1, 0, e)), at(e * w.a, cl(v1), yw), at(e * w.a, cl(v0), yw)], down, soff); facing(k, 'metal', [wl(K(v0, 0, e)), wl(K(v1, 0, e)), K(v1, 0, e), K(v0, 0, e)], [e * c, 0, e * s], L(wood)); }
  k.detail(() => {
    const row = (P: (t: number) => V3, t1: number, sx: V3) => {
      // (one row of round tiles: two faces that meet on top, and the white plug at its foot)
      const n = t1 > 0.6 ? 3 : 2, p = Array.from({ length: n + 1 }, (_, i) => P((t1 * i) / n)), q = (v: V3, e: number, h: number): V3 => [v[0] + sx[0] * 0.085 * e, v[1] + h, v[2] + sx[2] * 0.085 * e];
      for (let i = 0; i < n; i++) { facing(k, 'conc', [q(p[i], -1, 0.01), q(p[i], 0, 0.1), q(p[i + 1], 0, 0.1), q(p[i + 1], -1, 0.01)], [-sx[0], 1, -sx[2]], dark); facing(k, 'conc', [q(p[i], 1, 0.01), q(p[i], 0, 0.1), q(p[i + 1], 0, 0.1), q(p[i + 1], 1, 0.01)], [sx[0], 1, sx[2]], dark); }
      const g = P(-0.006), d: V3 = [p[0][0] - p[1][0], 0, p[0][2] - p[1][2]];
      facing(k, 'conc', [[g[0] - sx[0] * 0.07, g[1] - 0.05, g[2] - sx[2] * 0.07], [g[0] + sx[0] * 0.07, g[1] - 0.05, g[2] + sx[2] * 0.07], [g[0] + sx[0] * 0.05, g[1] + 0.09, g[2] + sx[2] * 0.05], [g[0] - sx[0] * 0.05, g[1] + 0.09, g[2] - sx[2] * 0.05]], d, L(LIME));
    };
    const step = 0.37, a0 = near ? w.a : a, a1 = far ? w.a : a, n = Math.round((a0 + a1) / step);
    for (const e of [-1, 1] as const) for (let i = 0; i <= n; i++) {
      const u = -a0 + 0.1 + ((a0 + a1 - 0.2) * i) / n, over = (u < 0 ? near : far) ? 0 : Math.abs(u) - (a - th * b), t1 = over > 0.1 ? Math.max(0.05, (a - Math.abs(u)) / b) : 1, p = S(u, 0, e);
      if (hide(p[0], p[2])) continue;
      row((t) => S(u, t, e), t1, [c, 0, s]);
      const q = at(Math.max(-w.a, Math.min(w.a, u)), e * w.b, yw - 0.02), r = S(u, 0, e), v: V3 = [c * 0.055, 0, s * 0.055];
      facing(k, 'metal', [[r[0] - v[0], r[1] - 0.2, r[2] - v[2]], [r[0] + v[0], r[1] - 0.2, r[2] + v[2]], [q[0] + v[0], q[1] - 0.12, q[2] + v[2]], [q[0] - v[0], q[1] - 0.12, q[2] - v[2]]], down, L(wood));
    }
    for (const e of ends) { const m = Math.round((2 * b) / step); for (let i = 0; i <= m; i++) { const v = -b + 0.1 + ((2 * b - 0.2) * i) / m, p = K(v, 0, e); if (hide(p[0], p[2])) continue; row((t) => K(v, t, e), Math.max(0.05, Math.min(th, 1 - Math.abs(v) / b)), [-s, 0, c]); const q = at(e * w.a, Math.max(-w.b, Math.min(w.b, v)), yw - 0.02), d: V3 = [-s * 0.055, 0, c * 0.055]; facing(k, 'metal', [[p[0] - d[0], p[1] - 0.2, p[2] - d[2]], [p[0] + d[0], p[1] - 0.2, p[2] + d[2]], [q[0] + d[0], q[1] - 0.12, q[2] + d[2]], [q[0] - d[0], q[1] - 0.12, q[2] - d[2]]], down, L(wood)); } }
  });
}
/** The lower roof that runs round a wing with a storey over it: from the wall at `y` out to the eaves at `E`. */
export function apron(k: Kit, w: Wing, E: number, y: number, o: RoofLook = {}, hide: (x: number, z: number) => boolean = () => false) {
  const out = o.out ?? 0.9, tile = o.tile ?? TILE, wood = o.wood ?? PINE, c = Math.cos(w.yaw), s = Math.sin(w.yaw), lift = 0.28, dark = L(shade(tile, 0.8));
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const, at = (u: number, v: number, h: number): V3 => [w.x + c * u - s * v, h, w.z + s * u + c * v];
  for (let n = 0; n < 4; n++) {
    const [i0, j0] = C[n], [i1, j1] = C[(n + 1) % 4], len = 2 * (i0 === i1 ? w.b : w.a), M = Math.max(3, Math.round(len / 2.5));
    const P = (q: number, t: number): V3 => { const r = (v0: number, v1: number, half: number, o2: number) => (v0 === v1 ? v0 * (half + o2 * (1 - t)) : (v0 + (v1 - v0) * q) * (half + o2 * (1 - t))); return at(r(i0, i1, w.a, out), r(j0, j1, w.b, out), E + (y - E) * (0.8 * t + 0.2 * t * t) + lift * (1 - t) * Math.abs(2 * q - 1) ** 5); };
    const o3: V3 = i0 === i1 ? [c * i0, 0, s * i0] : [-s * j0, 0, c * j0], sx: V3 = i0 === i1 ? [-s, 0, c] : [c, 0, s];
    for (let i = 0; i < M; i++) {
      const a = i / M, b = (i + 1) / M, m = P((a + b) / 2, 0), u = (q: number) => q * (len + 2 * out);
      if (hide(m[0], m[2])) continue;
      facing(k, 'stone', [P(a, 0), P(b, 0), P(b, 1), P(a, 1)], [0, 1, 0], L(tile, 0.31, 0.3), [[u(a), 0], [u(b), 0], [u(b), out], [u(a), out]]);
      const dn = (v: V3, h: number): V3 => [v[0], v[1] - h, v[2]], W0 = P(a, 1), W1 = P(b, 1);
      facing(k, 'metal', [dn(P(a, 0), 0.08), dn(P(b, 0), 0.08), [W1[0], E + 0.25, W1[2]], [W0[0], E + 0.25, W0[2]]], [0, -1, 0], L(shade(wood, 0.62)));
      facing(k, 'metal', [dn(P(a, 0), 0.08), dn(P(b, 0), 0.08), P(b, 0), P(a, 0)], o3, L(wood));
    }
    k.detail(() => {
      const m = Math.round((len + 2 * out) / 0.37);
      for (let i = 0; i <= m; i++) {
        const q = 0.01 + (0.98 * i) / m, p = P(q, 0), r = P(q, 1), e = (v: V3, g: number, h: number): V3 => [v[0] + sx[0] * 0.085 * g, v[1] + h, v[2] + sx[2] * 0.085 * g];
        if (hide(p[0], p[2])) continue;
        for (const g of [-1, 1]) facing(k, 'conc', [e(p, g, 0.01), e(p, 0, 0.1), e(r, 0, 0.1), e(r, g, 0.01)], [g * sx[0], 1, g * sx[2]], dark);
        const t: V3 = [p[0] + o3[0] * 0.01, p[1], p[2] + o3[2] * 0.01];
        facing(k, 'conc', [e(t, -0.8, -0.05), e(t, 0.8, -0.05), e(t, 0.6, 0.09), e(t, -0.6, 0.09)], o3, L(LIME));
        facing(k, 'metal', [e(p, -0.6, -0.2), e(p, 0.6, -0.2), [r[0] + sx[0] * 0.05, E + 0.12, r[2] + sx[2] * 0.05], [r[0] - sx[0] * 0.05, E + 0.12, r[2] - sx[2] * 0.05]], [0, -1, 0], L(wood));
      }
      const q0 = P(0, 0.02), q1 = P(0, 1); if (!hide(q0[0], q0[2])) k.bar('conc', [q0[0], q0[1] + 0.12, q0[2]], [q1[0], q1[1] + 0.12, q1[2]], 0.2, 0.24, dark);
    });
  }
}
/** A panel from the page of signs (paper doors, chequered brick). */
export function leaf(f: Face, id: string, u0: number, u1: number, y0: number, y1: number, d: number, glow = 0, rep = 1) {
  const s = f.k.page.at(id);
  for (let i = 0; i < rep; i++) f.k.quad('sign', f.at(u0 + ((u1 - u0) * i) / rep, y0, d), f.at(u0 + ((u1 - u0) * (i + 1)) / rep, y0, d), f.at(u0 + ((u1 - u0) * (i + 1)) / rep, y1, d), f.at(u0 + ((u1 - u0) * i) / rep, y1, d), { col: [0.78, 0.78, 0.78], aux: [glow, 0, 0] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
}
/** A wall of a house between posts: plaster, beams, and in each bay doors of lattice, a window, or brick laid in white mortar below. */
export function bays(k: Kit, f: Face, y0: number, y1: number, R: () => number, o: { wood?: RGB; up?: boolean; kinds?: string; bay?: number } = {}) {
  const Lw = L(o.wood ?? PINE), n = Math.max(1, Math.round(f.len / (o.bay ?? 2.6))), s = f.len / n, h = y1 - y0, hd = Math.min(h - 0.35, 2.3), K = o.kinds ?? (o.up ? 'wwwdw' : 'dbwbd');
  f.rect('conc', 0, f.len, y0, y1, 0, L(PLASTER));
  f.rect('metal', 0, f.len, y1 - 0.24, y1, 0.02, Lw);
  for (let i = 0; i < n; i++) {
    const a = i * s + 0.1, b = (i + 1) * s - 0.1, t = s < 1.3 ? 'p' : K[Math.floor(R() * K.length)], w = b - a, lit = R() < 0.4 ? 1 : 0.1;
    if (t === 'd') leaf(f, 'eunpyeong_chang', a + 0.08, b - 0.08, y0 + 0.16, y0 + hd, 0.03, lit, Math.max(1, Math.round(w / 1.3)));
    else if (t === 'w') leaf(f, 'eunpyeong_salchang', a + w * 0.16, b - w * 0.16, y0 + 0.95, y0 + hd, 0.03, lit);
    else if (t === 'b') { leaf(f, 'eunpyeong_hwabang', a, b, y0 + 0.12, y0 + 1.15, 0.05, 0, Math.max(1, Math.round(w / 1.3))); leaf(f, 'eunpyeong_salchang', a + w * 0.2, b - w * 0.2, y0 + 1.4, y0 + hd, 0.03, lit); }
    k.detail(() => {
      const bar = (u0: number, u1: number, h0: number, h1: number, d = 0.07) => { f.rect('metal', u0, u1, h0, h1, d, Lw); k.quad('metal', f.at(u0, h1, d), f.at(u1, h1, d), f.at(u1, h1, 0), f.at(u0, h1, 0), Lw); k.quad('metal', f.at(u0, h0, 0), f.at(u1, h0, 0), f.at(u1, h0, d), f.at(u0, h0, d), Lw); };
      bar(a, b, y0, y0 + 0.14), bar(a, b, y0 + hd, y0 + hd + 0.14);
      if (t === 'd') for (const u of [a, b - 0.09]) bar(u, u + 0.09, y0 + 0.14, y0 + hd);
      if (t === 'w' || t === 'b') { const p = a + w * (t === 'w' ? 0.16 : 0.2), q = b - w * (t === 'w' ? 0.16 : 0.2), g = y0 + (t === 'w' ? 0.95 : 1.4); bar(p - 0.09, q + 0.09, g - 0.1, g), bar(p - 0.09, p, g, y0 + hd), bar(q, q + 0.09, g, y0 + hd); if (t === 'b') bar(a, b, y0 + 1.15, y0 + 1.27, 0.08); }
      if (t === 'p') return;
      if (t === 'w') bar(a, b, y0 + 0.62, y0 + 0.74, 0.06);
    });
  }
  k.detail(() => { for (let i = 0; i <= n; i++) { const u = Math.min(f.len - 0.02, Math.max(0.02, i * s)); f.box('metal', u - 0.1, u + 0.1, y0, y1, 0, 0.1, Lw); if (!o.up) f.box('stone', u - 0.16, u + 0.16, y0 - 0.12, y0 + 0.06, 0, 0.17, L(GRAN)); } });
}
/** A balcony on brackets before a wall, its rail leaning out. */
export function balcony(k: Kit, f: Face, u0: number, u1: number, y: number, out: number, wood: RGB) {
  const w = L(wood);
  f.box('metal', u0, u1, y - 0.16, y, 0, out, w);
  k.detail(() => {
    for (const h of [0.34, 0.9]) f.wire('metal', [[u0, y + h, 0], [u0, y + h, out + h * 0.12], [u1, y + h, out + h * 0.12], [u1, y + h, 0]], h > 0.5 ? 0.09 : 0.05, w);
    const n = Math.round((u1 - u0) / 0.42);
    for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; f.wire('metal', [[u, y, out - 0.04], [u, y + 0.34, out + 0.02], [u, y + 0.9, out + 0.1]], i % 3 ? 0.045 : 0.09, w); }
    for (let u = u0 + 0.3; u < u1; u += 1.3) f.wire('metal', [[u, y - 0.65, 0.04], [u, y - 0.16, out * 0.8]], 0.1, w);
  });
}
/** A wall before a court: granite below, brick in white mortar or rubble, its own little roof. `gate` u0..u1 along it. */
export function court(k: Kit, a: V2, b: V2, y: number, lo: number, seed: number, gate: [number, number] | null, rubble: boolean, tile = TILE, wood = PINE) {
  const f = new Face(k, a, b), h = 1.62, T = L(shade(tile, 0.95), 0.3, 0);
  const cap = (u0: number, u1: number, y0: number, half: number, rise: number) => {
    for (const e of [-1, 1]) facing(k, 'stone', [f.at(u0, y0, e * half), f.at(u1, y0, e * half), f.at(u1, y0 + rise, 0), f.at(u0, y0 + rise, 0)], [f.n[0] * e, 1, f.n[1] * e], T, [[u0, 0], [u1, 0], [u1, half], [u0, half]]);
    facing(k, 'metal', [f.at(u0, y0, -half), f.at(u1, y0, -half), f.at(u1, y0, half), f.at(u0, y0, half)], [0, -1, 0], L(shade(wood, 0.6)));
    k.bar('conc', f.at(u0, y0 + rise + 0.06, 0), f.at(u1, y0 + rise + 0.06, 0), 0.16, 0.16, L(shade(tile, 0.8)));
    k.detail(() => { const n = Math.round((u1 - u0) / 0.36); for (let i = 0; i <= n; i++) for (const e of [-1, 1]) { const u = u0 + ((u1 - u0) * i) / n; for (const g of [-1, 1]) facing(k, 'conc', [f.at(u + 0.07 * g, y0 + 0.01, e * half), f.at(u, y0 + 0.08, e * half), f.at(u, y0 + rise + 0.08, 0), f.at(u + 0.07 * g, y0 + rise, 0)], [f.t[0] * g, 1, f.t[1] * g], L(shade(tile, 0.8))); facing(k, 'conc', [f.at(u - 0.055, y0 - 0.04, e * (half + 0.01)), f.at(u + 0.055, y0 - 0.04, e * (half + 0.01)), f.at(u + 0.04, y0 + 0.08, e * (half + 0.01)), f.at(u - 0.04, y0 + 0.08, e * (half + 0.01))], [f.n[0] * e, 0, f.n[1] * e], L(LIME)); } });
  };
  const run = (u0: number, u1: number) => {
    if (u1 - u0 < 0.15) return;
    f.box('stone', u0, u1, lo - 0.6, y + 0.55, -0.17, 0.17, L(GRAN, 0.55, 0.28, 0.5), true);
    if (rubble) f.box('stone', u0, u1, y + 0.55, y + h, -0.15, 0.15, L(rgb(140, 120, 98), 0.34, 0.24, 0.7), true);
    else { f.box('conc', u0, u1, y + 0.55, y + h, -0.15, 0.15, L(LIME), true); const n = Math.max(1, Math.round((u1 - u0) / 1.4)); leaf(f, 'eunpyeong_hwabang', u0, u1, y + 0.56, y + h - 0.02, 0.155, 0, n); const g = new Face(k, b, a); leaf(g, 'eunpyeong_hwabang', f.len - u1, f.len - u0, y + 0.56, y + h - 0.02, 0.155, 0, n); }
    cap(u0, u1, y + h, 0.38, 0.24);
  };
  if (!gate) return run(0, f.len);
  const [g0, g1] = gate;
  run(0, g0), run(g1, f.len), cap(g0 - 0.45, g1 + 0.45, y + 2.45, 0.8, 0.55);
  f.box('stone', g0, g1, lo - 0.6, y + 0.02, -0.4, 0.4, L(GRAN, 1, 0.3));
  for (const u of [g0, g1 - 0.2]) f.box('metal', u, u + 0.2, y, y + 2.45, -0.14, 0.14, L(wood), true);
  f.box('metal', g0, g1, y + 2.2, y + 2.45, -0.12, 0.12, L(wood), true), f.box('metal', g0 + 0.2, g1 - 0.2, y + 0.05, y + 2.2, -0.05, 0.03, L(shade(wood, 1.15), 0.18, 0), true);
  k.detail(() => { const m = (g0 + g1) / 2; f.rect('conc', m - 0.012, m + 0.012, y + 0.05, y + 2.2, 0.034, L(rgb(40, 28, 20))); for (const e of [-0.16, 0.16]) k.bar('metal', f.at(m + e, y + 1.15, 0.03), f.at(m + e, y + 1.15, 0.08), 0.13, 0.13, L(rgb(58, 52, 46))); for (const q of [0.5, 1.7]) for (const [p, r] of [[g0 + 0.24, m - 0.04], [m + 0.04, g1 - 0.24]]) f.box('metal', p, r, y + q, y + q + 0.09, 0.03, 0.05, L(wood)); f.box('conc', g1 + 0.1, g1 + 0.36, y + 1.2, y + 1.36, 0.15, 0.17, L(rgb(60, 60, 60))); f.box('lamp', m - 0.09, m + 0.09, y + 2.02, y + 2.18, 0.12, 0.26, { col: rgb(255, 218, 160) }, true); });
}
/** A jar of the soy terrace. */
export function jar(k: Kit, x: number, y: number, z: number, r: number, h: number) {
  const c = L(rgb(74, 46, 34)), q: V2[] = [[0.62, 0], [0.95, 0.35], [1, 0.6], [0.72, 0.9], [0.8, 0.93], [0.78, 1], [0, 1.08]], n = 10;
  for (let i = 0; i + 1 < q.length; i++) for (let j = 0; j < n; j++) { const P = (a: number, b: V2): V3 => [x + Math.cos((a / n) * 6.2832) * b[0] * r, y + b[1] * h, z + Math.sin((a / n) * 6.2832) * b[0] * r], m = ((j + 0.5) / n) * 6.2832; facing(k, 'metal', [P(j, q[i]), P(j + 1, q[i]), P(j + 1, q[i + 1]), P(j, q[i + 1])], [Math.cos(m), i > 4 ? 3 : 0.2, Math.sin(m)], c); }
}
const inWing = (w: Wing, x: number, z: number, e: number) => { const c = Math.cos(w.yaw), s = Math.sin(w.yaw), dx = x - w.x, dz = z - w.z; return Math.abs(dx * c + dz * s) < w.a + e && Math.abs(-dx * s + dz * c) < w.b + e; };
export interface Touch { plate?: { side: (f: Face) => boolean; name: string; at?: number }; shop?: { side: (f: Face) => boolean; trade: 'cafe' | 'market' | 'beauty'; name: string; col?: RGB }; gate?: number; wood?: RGB; low?: boolean; balcony?: boolean }
/** One house, `g` the height of the map's zero under the floor of what it belongs to. */
export function house(k: Kit, h: House, g: number, o: Touch = {}) {
  const [id, H, fy, low, ring, wings, walls, yard] = h, R = rng(id * 977 + 5), y = fy - g + 0.18, lo = low - g, W = wings.map(([x, z, a, b, yaw, open]): Wing => ({ x, z, a, b, yaw, open }));
  const woods = [PINE, rgb(120, 78, 50), rgb(146, 98, 60), rgb(104, 68, 46)], wood = o.wood ?? woods[Math.floor(R() * 4)], tile = [TILE, rgb(52, 55, 60), rgb(68, 71, 75)][Math.floor(R() * 3)], two = H > 7.7 && !o.low, lk: RoofLook = { wood, tile };
  const p: V2[] = []; for (let i = 0; i < ring.length; i += 2) p.push([ring[i], ring[i + 1]]);
  const r = outward(p), E = y + 2.72, hide = (me: number, e = 0.5) => (x: number, z: number) => W.some((w, i) => i !== me && inWing(w, x, z, e));
  // the plinth, the walls
  k.ring('stone', r.map((q) => q), lo - 0.7, y, L(GRAN, 0.9, 0.3, 0.5));
  let hung = false;
  k.faces(p).forEach((f) => {
    if (f.len < 0.25) return f.rect('conc', 0, f.len, y, E + 0.42, 0, L(PLASTER));
    f.box('stone', -0.1, f.len + 0.1, lo - 0.7, y - 0.02, -0.1, 0.22, L(GRAN, 0.9, 0.3, 0.5));
    if (o.shop && f.len > 4 && o.shop.side(f)) return front(k, f, y, E + 0.42, wood, o.shop, id);
    bays(k, f, y, E + 0.42, R, { wood });
    if (o.plate && !hung && f.len > 3.4 && o.plate.side(f)) {
      hung = true;
      const u = f.len * (o.plate.at ?? 0.5), w = k.page && 2.5;
      k.detail(() => { f.box('metal', u - w / 2, u + w / 2, y + 2.38, y + 2.92, 0.08, 0.15, L(rgb(62, 44, 32)), true), f.letters(o.plate!.name as never, u, y + 2.5, 0.3, { col: rgb(206, 200, 184), d: 0.155, t: 0.02, day: 0.06, night: 0.9, fit: w * 0.82 }); f.box('stone', u - 1.5, u + 1.5, lo - 0.6, y - 0.16, 0.2, 0.62, L(GRAN, 1.5, 0.3)); });
    }
  });
  // one storey: a roof on every wing. Two: the first stands on through the others' roofs
  W.forEach((w, i) => {
    if (two && i === 0) return;
    roof(k, w, E - i * 0.05, Math.min(0.62 * (w.b + 0.9), 2.9), { ...lk, lift: 0.34 }, hide(i, 0.45));
  });
  if (two) {
    const w = W[0], rise = Math.min(0.6 * (w.b + 1), 3.1, H - 5.9), E2 = y + Math.max(5.35, H - 0.5 - rise), c = Math.cos(w.yaw), s = Math.sin(w.yaw), q = (i: number, j: number): V2 => [w.x + c * i * w.a - s * j * w.b, w.z + s * i * w.a + c * j * w.b], up = k.faces([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)]), y2 = y + 3.62;
    const deck = o.balcony ?? R() < 0.45, long = up.reduce((m, f) => (f.len > m.len ? f : m), up[0]);
    up.forEach((f) => { bays(k, f, y2, E2 + 0.42, R, { wood, up: true }); });
    if (deck) balcony(k, long, 0.15, long.len - 0.15, y2 + 0.1, 0.72, wood);
    apron(k, w, E, y2 + 0.05, lk, hide(0, 0.1));
    roof(k, w, E2, rise, { ...lk, open: 0 } as RoofLook);
  }
  // walls and a gate before the court, in it jars, a tree and the way to the door
  let best = -1, bl = 3.1;
  walls.forEach((v, i) => { const l = Math.hypot(v[2] - v[0], v[3] - v[1]); if (l > bl) (bl = l), (best = i); });
  const stony = R() < 0.35;
  walls.forEach((v, i) => { const l = Math.hypot(v[2] - v[0], v[3] - v[1]), m = l * (0.35 + 0.3 * R()); court(k, [v[0], v[1]], [v[2], v[3]], y - 0.15, lo, id + i, i === best ? [m - 0.85, m + 0.85] : null, stony, tile, wood); });
  if (yard) {
    const [x, z, a, b, yaw] = yard, c = Math.cos(yaw), s = Math.sin(yaw), q = (i: number, j: number): V2 => [x + c * i * a - s * j * b, z + s * i * a + c * j * b];
    k.block('stone', [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], lo - 0.7, y - 0.16, L(rgb(134, 130, 120), 0.6, 0.6));
    k.detail(() => {
      if (!walls.length || Math.min(a, b) < 1.3) return;
      const n = 2 + Math.floor(R() * 4);
      for (let i = 0; i < n; i++) { const t = q(-0.72 + 0.3 * (i % 3), 0.55 - 0.32 * Math.floor(i / 3)); jar(k, t[0], y - 0.16, t[1], 0.2 + 0.1 * R(), 0.45 + 0.35 * R()); }
      const t = q(0.55, -0.45);
      R() < 0.55 ? k.pine(t[0], y - 0.16, t[1], 2.6 + R() * 1.2, id) : k.shrub(t[0], y - 0.16, t[1], 0.6, id);
      for (let i = 0; i < 4; i++) { const u = q(0.1 * i - 0.1, 0.4 - 0.26 * i); k.box('stone', u[0], y - 0.17, u[1], 0.26, 0.05, 0.2, R(), L(rgb(158, 156, 150))); }
    });
  }
}
/** A shop let into the timber front: glass from post to post with the room behind, a name on the beam, a menu stand. */
function front(k: Kit, f: Face, y0: number, y1: number, wood: RGB, o: NonNullable<Touch['shop']>, seed: number) {
  const w = L(wood), n = Math.max(1, Math.round(f.len / 2.5)), s = f.len / n, hd = y0 + 2.45;
  f.rect('conc', 0, f.len, hd, y1, 0, L(PLASTER)), f.box('metal', 0, f.len, y1 - 0.26, y1, 0, 0.04, w);
  fitOut(k, f, 0.1, f.len - 0.1, y0 + 0.05, hd, -0.1, [o.trade], seed);
  for (let i = 0; i <= n; i++) { const u = Math.min(f.len - 0.11, Math.max(0.11, i * s)); f.box('metal', u - 0.11, u + 0.11, y0, y1, -0.1, 0.1, w, true); }
  k.detail(() => {
    for (let i = 0; i < n; i++) { const a = i * s + 0.11, b = a + s - 0.22; for (const y of [y0, y0 + 2.05, hd - 0.02]) f.box('metal', a, b, y, y + 0.09, -0.09, 0.03, w); f.box('metal', (a + b) / 2 - 0.035, (a + b) / 2 + 0.035, y0, hd, -0.08, 0.02, w); if (i === (n >> 1)) for (const e of [-0.12, 0.12]) f.box('metal', (a + b) / 2 + e - 0.015, (a + b) / 2 + e + 0.015, y0 + 0.8, y0 + 1.5, 0.03, 0.07, L(rgb(60, 58, 54))); }
    f.box('metal', f.len * 0.2, f.len * 0.8, hd + 0.12, hd + 0.62, 0.05, 0.12, L(o.col ?? shade(wood, 0.55)));
    f.letters(o.name as never, f.len / 2, hd + 0.23, 0.28, { col: rgb(206, 200, 186), d: 0.125, t: 0.02, day: 0.06, night: 1 });
    f.box('stone', 0, f.len, y0 - 0.4, y0 - 0.16, 0.2, 0.62, L(GRAN, 1, 0.3));
  });
}
const SHOPS: Record<number, Touch> = {
  118: { plate: { side: (f) => f.n[1] > 0.5, name: 'eunpyeong_hk_geumam' }, low: true },
  257: { plate: { side: (f) => f.n[0] < -0.5, name: 'eunpyeong_hk_three' } },
  156: { plate: { side: (f) => f.n[0] < -0.7, name: 'eunpyeong_hk_neona' } },
  123: { shop: { side: (f) => f.n[1] > 0.7, trade: 'cafe', name: 'eunpyeong_hk_cafe' }, balcony: true },
  125: { shop: { side: (f) => f.n[1] > 0.7, trade: 'market', name: 'eunpyeong_hk_store', col: rgb(70, 52, 88) } },
  122: { shop: { side: (f) => f.n[1] > 0.7, trade: 'beauty', name: 'eunpyeong_hk_hanbok' } },
  126: { balcony: true },
  114: { shop: { side: (f) => f.n[1] < -0.7, trade: 'cafe', name: 'eunpyeong_hk_bread' }, balcony: true },
  115: { shop: { side: (f) => f.n[1] < -0.7, trade: 'cafe', name: 'eunpyeong_hk_tea' } },
};
/** The n-th part of the village. */
export const village = (n: number) => (k: Kit) => { const q = GROUPS[n]; for (const h of q.h) house(k, h, q.y, SHOPS[h[0]]); };
