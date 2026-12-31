// The finance centre: three towers cut like crystals, the black hotel between them, two glass gates to the mall below.
import { rgb, shade, type Face, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { cutBlock, isLid, lattice, lid, net, slice, type Slice } from './crystal';
import { cap3, DARK, door, L, lobby, Plan, roofKit, STEEL } from './parts';

const ICE = rgb(160, 180, 198), GRANITE = rgb(182, 178, 172), GLOW = rgb(212, 202, 184);

/** The stone foot: tall lobby windows, a row of dark louvred openings over them, broad piers. */
function foot(f: Face, h: number, bay = 8.4) {
  const n = Math.max(1, Math.round(f.len / bay)), w = f.len / n, p = Math.min(1.9, w * 0.24), s = L(GRANITE, 1.2, 0.8);
  f.box('stone', 0, f.len, h - 1.1, h, -0.4, 0.05, s);
  f.box('stone', 0, f.len, 6, 6.9, -0.4, 0.05, s);
  for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - p / 2), Math.min(f.len, i * w + p / 2), 0, h - 1.1, -0.4, 0.16, s);
  f.rect('metal', 0, f.len, 6.9, h - 1.1, -0.38, L(rgb(58, 62, 66), 0, 0.22));
  if (f.len > 12) lobby(f, p / 2, f.len - p / 2, 0.08, 6, { d: -0.36, deep: 5, open: f.len > 24, wall: rgb(196, 178, 150), pane: 2.1, bars: [3.6], col: DARK, doors: [f.len / 2 - 1.2, f.len / 2 + 1.2] });
  else f.glass(p / 2, f.len - p / 2, 0.08, 6, -0.36, { nu: Math.max(1, Math.round(f.len / 2)), nv: 2, col: rgb(84, 98, 104), use: 3 });
}

interface Tower {
  ring: V2[];
  H: number;
  foot: number;
  /** Panes: across, up. */
  w: number;
  h: number;
  cuts: Slice[];
  tubes: number;
}
function tower(k: Kit, t: Tower) {
  const F = cutBlock(t.ring, t.foot, t.H, t.cuts);
  for (const f of F) {
    if (isLid(f)) lid(k, { ...f, pts: f.pts.map((p) => [p[0], p[1] - 0.9, p[2]] as V3) });
    else net(k, f, t.w, t.h, { col: f.of >= 0 ? shade(ICE, 0.86) : ICE, line: 0.032, dark: false }, t.foot);
    if (f.of >= 0 && !isLid(f) && t.tubes) lattice(k, f, t.tubes, 0.34, GLOW, 1.0);
  }
  // the lid's rim, and a bright line down each edge
  const top = F.find(isLid)!;
  if (top) top.pts.forEach((p, i) => k.bar('metal', p, top.pts[(i + 1) % top.pts.length], 0.35, 0.5, L(rgb(176, 184, 188))));
  for (const f of k.faces(t.ring)) foot(f, t.foot);
  return F;
}

/**
 * The tallest: 283 m (the map's row for it), 66 x 39 m. Read off a photograph from the park (camera solved in plan from
 * the three towers' edges): the slice at its north corner starts 99 m up and is 21.6 m wide along the front at the top.
 */
export function ifc3(k: Kit) {
  const N: V2 = [51.9, 3527.8], W: V2 = [-0.25, 3568.75], E: V2 = [75.8, 3558.6], H = 283, foot = 15;
  const on = (a: V2, b: V2, m: number, y: number): V3 => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] + ((b[0] - a[0]) * m) / l, y, a[1] + ((b[1] - a[1]) * m) / l];
  };
  tower(k, { ring: [W, N, E, [27.3, 3596.65], [21.15, 3595.9]], H, foot, w: 1.55, h: 2.1, tubes: 4, cuts: [slice([N[0], 99, N[1]], on(N, W, 21.6, H), on(N, E, 12, H), [N[0], H, N[1]])] });
  // the landing deck: a ring of steel on a cone of struts
  const p = new Plan(k, W, N), c = p.xz(24, 20), y = H + 7;
  roofKit(p, 6, 40, 6, 34, H - 0.9, 4);
  k.tube('metal', c[0], c[1], 9.6, y, y + 0.5, L(rgb(140, 144, 146)), 28);
  k.cap('metal', Array.from({ length: 28 }, (_, i) => [c[0] + 9.6 * Math.cos((i / 28) * 6.2832), c[1] + 9.6 * Math.sin((i / 28) * 6.2832)] as V2), y, L(rgb(96, 100, 102)), true);
  k.detail(() => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.2832, b = ((i + 1) / 14) * 6.2832;
      k.bar('metal', [c[0] + 5.5 * Math.cos(a), H - 0.9, c[1] + 5.5 * Math.sin(a)], [c[0] + 9 * Math.cos(b), y, c[1] + 9 * Math.sin(b)], 0.22, 0.22, L(STEEL));
      k.bar('metal', [c[0] + 5.5 * Math.cos(b), H - 0.9, c[1] + 5.5 * Math.sin(b)], [c[0] + 9 * Math.cos(a), y, c[1] + 9 * Math.sin(a)], 0.22, 0.22, L(STEEL));
      k.bar('metal', [c[0] + 10.6 * Math.cos(a), y + 0.4, c[1] + 10.6 * Math.sin(a)], [c[0] + 10.6 * Math.cos(b), y + 0.4, c[1] + 10.6 * Math.sin(b)], 0.12, 0.12, L(STEEL));
    }
  });
}

/** 185 m, 32 storeys: its north corner sliced from 108 m up until next to nothing of the front is left; the south corner less. */
export function ifc1(k: Kit) {
  const p = new Plan(k, [20.95, 3451.9], [42.9, 3434.9]), H = 185;
  // (u along the front from its west corner, v into the block: 31 x 57 m before the slices)
  const U = 31.4, V = 53.6, P = (u: number, y: number, v: number) => p.p(u, y, v);
  tower(k, {
    ring: [p.xz(0, 0), p.xz(U, 0), p.xz(U, V), p.xz(0, V)], H, foot: 13.8, w: 1.5, h: 2.1, tubes: 5,
    cuts: [slice(P(U, 108, 0), P(1.6, H, 0), P(U, H, 17), P(U, H, 0)), slice(P(0, 80, V), P(0, H, 44), P(13, H, V), P(0, H, V))],
  });
  roofKit(p, 6, 26, 20, 40, H - 0.9, 6);
}

/** 176 m, 29 storeys: sliced at its west and east corners; the map's outline is what is left at the top. */
export function ifc2(k: Kit) {
  const p = new Plan(k, [-93.57, 3539.83], [-62.25, 3515.6]), H = 176, U = 39.6, V = 60;
  const P = (u: number, y: number, v: number) => p.p(u, y, v);
  // (the block's own west and east corners would stand outside the map's outline at the foot: held in to it there)
  const ring: V2[] = [p.xz(29.1, 0), p.xz(U, 0), p.xz(U, 42.8), p.xz(20, V), p.xz(0, V), p.xz(0, 25.9)];
  tower(k, {
    ring: [p.xz(8, 0), p.xz(U, 0), p.xz(U, 52), p.xz(31, V), p.xz(0, V), p.xz(0, 8)], H, foot: 13.8, w: 1.5, h: 2.1, tubes: 4,
    cuts: [slice(P(4, 75, 4), P(U - 10, H, 0), P(0, H, 25.9), P(0, H, 0)), slice(P(U - 4, 75, V - 4), P(U, H, 42.8), P(19.6, H, V), P(U, H, V))],
  });
  void ring;
  roofKit(p, 10, 32, 18, 44, H - 0.9, 7);
}

/** The hotel: a black slab of 38 storeys, 199 m at its east end, its top falling 14 m to the west; paler windows in rows. */
export function blackHotel(k: Kit) {
  const ring: V2[] = [[103.8, 3490.05], [142.15, 3538.75], [107.2, 3567.35], [105.5, 3567.15], [67.5, 3518.9], [67.7, 3517.25]], H = 199;
  const F = cutBlock(ring, 13, H, [slice([142.15, H, 3538.75], [107.2, H, 3567.35], [103.8, H - 14, 3490.05], [67.5, H + 20, 3517])]);
  for (const f of F) {
    if (isLid(f)) lid(k, { ...f, pts: f.pts.map((p) => [p[0], p[1] - 0.8, p[2]] as V3) });
    else net(k, f, 3.05, 3.55, { col: rgb(74, 80, 90), line: 0.62, use: 1 }, 13);
  }
  const top = F.find(isLid)!;
  top.pts.forEach((p, i) => k.bar('metal', p, top.pts[(i + 1) % top.pts.length], 0.4, 0.8, L(rgb(52, 55, 60))));
  for (const f of k.faces(ring)) {
    if (f.len < 5) {
      f.rect('stone', 0, f.len, 0, 13, 0, L(rgb(120, 118, 116), 1.2, 0.8));
      continue;
    }
    f.box('stone', 0, f.len, 11.6, 13, -0.4, 0.06, L(rgb(120, 118, 116), 1.4, 0.7));
    const n = Math.max(2, Math.round(f.len / 7)), w = f.len / n;
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - 0.7), Math.min(f.len, i * w + 0.7), 0, 11.6, -0.4, 0.1, L(rgb(120, 118, 116), 1.4, 0.9));
    lobby(f, 0.7, f.len - 0.7, 0.08, 6, { d: -0.36, deep: 5, open: f.len > 30, wall: rgb(150, 110, 70), col: DARK, pane: 2.2, bars: [3.8], doors: [f.len / 2] });
    f.box('metal', 0, f.len, 6, 6.5, -0.38, 0, L(DARK));
    f.glass(0.7, f.len - 0.7, 6.5, 11.6, -0.36, { nu: Math.round(f.len / 1.75), nv: 2, col: rgb(70, 78, 84), use: 3 });
    // the band of the top restaurant, and the name over it on the two long walls
    if (f.len > 40) {
      const y = 172;
      f.box('metal', 1, f.len - 1, y - 0.6, y + 5.4, 0, 0.12, L(rgb(40, 43, 48), 3, 0));
      f.glass(2, f.len - 2, y, y + 4.8, 0.14, { nu: Math.round(f.len / 4.6), nv: 1, col: rgb(150, 122, 84), line: 0.5, use: 3 });
      const east = f.n[0] > 0, m = east ? f.len - 13.5 : 13.5;
      f.letters('yeouido_hotel', m, H - 14, 3.6, { col: rgb(206, 208, 208), d: 0.2, t: 0.3, night: 1.4, track: 0.06 });
    }
    f.box('metal', f.len / 2 - 7, f.len / 2 + 7, 5.1, 5.5, 0, f.len > 40 ? 5 : 2.4, L(rgb(70, 72, 76), 1.5, 1.5));
  }
  const p = new Plan(k, [67.5, 3518.9], [103.8, 3490.05]);
  roofKit(p, 10, 36, 14, 44, H - 13, 12, rgb(90, 94, 98));
}

/** Struts between glass skins, a pair of them crossing in every bay. */
function web(k: Kit, a: V3, b: V3, c: V3, d: V3, n: number, w = 0.22, col: RGB = rgb(172, 170, 156)) {
  const m = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  for (let i = 0; i < n; i++) {
    const s = i / n, e = (i + 1) / n, x = (i * 0.37) % 0.6;
    // (they stand indoors: lit by the hall below)
    const l = { col, aux: [0.22, 0.6, 1] as V3 };
    k.bar('inn', m(a, b, s), m(d, c, s + (e - s) * (0.5 + x)), w, w, l);
    k.bar('inn', m(a, b, e), m(d, c, s + (e - s) * (0.5 - x)), w, w, l);
  }
}
/** Clear glass between four points with a net of thin bars. */
function sheet(k: Kit, a: V3, b: V3, c: V3, d: V3, nu: number, nv: number, col: RGB = rgb(150, 160, 158)) {
  k.quad('pane', a, b, c, d, { col: [1, 1, 1], aux: [0.26, 2.3, 0] });
  const m = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  k.detail(() => {
    for (let i = 0; i <= nu; i++) k.bar('metal', m(a, b, i / nu), m(d, c, i / nu), 0.07, 0.07, L(col));
    for (let j = 0; j <= nv; j++) k.bar('metal', m(a, d, j / nv), m(b, c, j / nv), 0.07, 0.07, L(col));
  });
}
/** The metal doorway that stands out of both gates. */
function portal(f: Face, u: number, w: number, h: number, d0: number, d1: number, id: string, th: number) {
  const s = L(rgb(178, 172, 164), 1.6, 0);
  f.box('metal', u - w / 2, u - w / 2 + 1.1, 0, h, d0, d1, s);
  f.box('metal', u + w / 2 - 1.1, u + w / 2, 0, h, d0, d1, s);
  f.box('metal', u - w / 2, u + w / 2, h - 1.1, h, d0, d1, s);
  f.letters(id, u, h - 0.9, th, { col: rgb(48, 48, 50), d: d1, t: 0.06, day: 0, night: 0.1 });
  const a = u - w / 2 + 1.1, b = u + w / 2 - 1.1, n = Math.round((b - a) / 2.2);
  f.pane(a, b, 0.05, h - 1.1, d1 - 1.4, 0.14, 1.3);
  k0(f, a, b, h - 1.1, d1 - 1.4);
  f.k.detail(() => {
    for (let i = 0; i < n; i++) door(f, a + ((i + 0.5) * (b - a)) / n, 0, d1 - 1.36, 1.9, 2.35);
  });
}
/** The bright hall seen through the doors. */
function k0(f: Face, a: number, b: number, h: number, d: number) {
  const inn = (c: RGB, g: number) => ({ col: c, aux: [g, 2, 1] as V3 });
  f.k.quad('inn', f.at(a, 0.03, d), f.at(b, 0.03, d), f.at(b, 0.03, d - 9), f.at(a, 0.03, d - 9), inn(rgb(176, 170, 160), 0.05));
  f.k.quad('inn', f.at(a, 0, d - 9), f.at(b, 0, d - 9), f.at(b, h, d - 9), f.at(a, h, d - 9), inn(rgb(210, 186, 150), 0.3));
}

/**
 * The gate by the lawn: 58 m of clear glass, its edge 10 m up at the north end, 5.8 m over the doorway, 8.2 m again and
 * down to the grass at the south; heights against the 3.4 m doorway on a photograph.
 */
export function gateNorth(k: Kit) {
  const A: V2 = [2.45, 3475], B: V2 = [-17.55, 3529.95], p = new Plan(k, B, A), l = Math.hypot(A[0] - B[0], A[1] - B[1]);
  // (u from the south end; v into the building)
  const S = [0, 0.06, 0.34, 0.57, 1].map((s) => s * l), T = [0.5, 1.6, 8.2, 5.8, 10], D = [16, 19, 24, 25, 24];
  const fr = (i: number, y = T[i]) => p.p(S[i], y, 0), bk = (i: number, y = T[i] * 0.72 + 0.3) => p.p(S[i], y, D[i]);
  const f0 = p.face(0, 0, l, 0), out = f0.n[0] < 0 ? f0 : p.face(l, 0, 0, 0), flip = out !== f0;
  for (let i = 0; i + 1 < S.length; i++) {
    const n = Math.max(1, Math.round((S[i + 1] - S[i]) / 2)), hi = i > 1 ? 4 : 3;
    const Q: [V3, V3, V3, V3] = [fr(i, 0), fr(i + 1, 0), fr(i + 1), fr(i)];
    if (flip) sheet(k, Q[1], Q[0], Q[3], Q[2], n, hi);
    else sheet(k, ...Q, n, hi);
    // roof: glass on a web of struts, and the back
    const R: [V3, V3, V3, V3] = [fr(i), fr(i + 1), bk(i + 1), bk(i)];
    if (flip) sheet(k, R[1], R[0], R[3], R[2], n, 8);
    else sheet(k, ...R, n, 8);
    web(k, R[0], R[1], R[2], R[3], n, 0.24);
    web(k, fr(i, 0), fr(i + 1, 0), fr(i + 1), fr(i), Math.max(1, Math.round(n / 2)), 0.3);
    const G: [V3, V3, V3, V3] = [bk(i, 0), bk(i + 1, 0), bk(i + 1), bk(i)];
    if (flip) sheet(k, ...G, n, 2);
    else sheet(k, G[1], G[0], G[3], G[2], n, 2);
  }
  sheet(k, fr(4, 0), bk(4, 0), bk(4), fr(4), 8, 4);
  // inside: pale floor, the opening with moving stairs down to the mall, glowing from below
  k.cap('inn', p.rect(0.5, l - 0.3, 0.3, 23), 0.05, { col: rgb(186, 178, 164), aux: [0.05, 2, 1] });
  k.cap('inn', p.rect(l * 0.16, l * 0.48, 7, 19), 0.08, { col: rgb(255, 206, 148), aux: [0.5, 1, 1] });
  k.detail(() => {
    for (const v of [8.5, 12, 15.5]) for (const e of [-0.55, 0.55]) k.bar('metal', p.p(l * 0.18, 1.0, v + e), p.p(l * 0.46, 1.0, v + e), 0.12, 0.9, L(rgb(150, 156, 158)));
  });
  const u = flip ? l - (S[2] + S[3] + 4) / 2 : (S[2] + S[3] + 4) / 2;
  portal(out, u, 9, 3.6, -0.4, 1.5, 'yeouido_mall', 0.55);
  k.block('stone', p.rect(1, l - 1, 23.4, 24), 0, 0.5, L(GRANITE, 1.2, 0));
}

/** The gate on the south street: a wedge of glass, 7.9 m high at its west end and 14.6 at its east, that leans out over its doorway. */
export function gateSouth(k: Kit) {
  const p = new Plan(k, [-21, 3636], [8.4, 3641.2]), l = 29.8, D = -30, f = p.face(3, 0, 26, 0);
  const a = p.p(3.2, 0, -1), b = p.p(24.4, 0, -1), c = p.p(l, 14.6, 1.4), d = p.p(0.4, 7.9, 1.2);
  const e = p.p(3.5, 0, D), g = p.p(22, 0, D), h = p.p(24, 6.5, D), i = p.p(2, 4.6, D);
  sheet(k, a, b, c, d, 12, 6), sheet(k, b, g, h, c, 12, 5), sheet(k, g, e, i, h, 8, 2), sheet(k, e, a, d, i, 12, 4), sheet(k, d, c, h, i, 12, 12);
  web(k, p.p(2.4, 3.9, -0.4), p.p(25.4, 3.9, -0.3), c, d, 6, 0.32), web(k, d, c, h, i, 9, 0.3), web(k, i, d, c, h, 8, 0.26), web(k, b, g, h, c, 7, 0.3), web(k, e, a, d, i, 7, 0.3);
  k.cap('inn', p.rect(3.6, 23, D + 0.5, -1.4), 0.05, { col: rgb(186, 178, 164), aux: [0.05, 2, 1] });
  k.cap('inn', p.rect(6, 20, -24, -10), 0.08, { col: rgb(255, 206, 148), aux: [0.5, 1, 1] });
  cap3(k, 'metal', [p.p(3.2, 0.25, -0.9), p.p(24.4, 0.25, -0.9), p.p(24.4, 0.25, -1.4), p.p(3.2, 0.25, -1.4)], [0, 1, 0], L(rgb(120, 118, 114)));
  portal(f, 10.6, 17, 3.9, -2, 0.2, 'yeouido_mall', 0.6);
}
