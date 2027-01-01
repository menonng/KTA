// 이태원·연남: the small things at eye level that its shops have in common: whole windows, door furniture, wall lamps, pipes, cameras,
// pots, boards on legs, bicycles, benches. Most of it is small parts (call them anywhere: they go to `k.detail` themselves).
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';

const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
const BLACK = rgb(34, 35, 38), INOX = rgb(168, 171, 173);

/** A whole window: the depth of the wall, glass with its rooms, a frame round it with bars, a sill that throws the rain off. */
export function win(k: Kit, f: Face, h: Hole, o: { deep?: number; m?: Mat; wall: Look; col?: RGB; nu?: number; nv?: number; use?: number; frame?: RGB; w?: number; sill?: Look | null; d?: number }) {
  const r = o.deep ?? 0.16, d = o.d ?? 0, nu = o.nu ?? Math.max(1, Math.round((h.u1 - h.u0) / 0.9)), nv = o.nv ?? 1, fr = o.frame ?? BLACK, w = o.w ?? 0.05;
  f.reveal(o.m ?? 'stone', h, r, o.wall, d);
  f.glass(h.u0, h.u1, h.y0, h.y1, d - r + 0.01, { nu, nv, col: o.col ?? rgb(70, 82, 88), line: 0.02, dark: true, use: o.use ?? 1 });
  k.detail(() => {
    const at = (a: number, b: number, n: number) => Array.from({ length: n - 1 }, (_, i) => a + ((b - a) * (i + 1)) / n);
    f.frame(h, d - r + 0.01, w, 0.06, L(fr), { u: at(h.u0, h.u1, nu), y: at(h.y0, h.y1, nv) });
    if (o.sill !== null) f.box('stone', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.06, h.y0, d - r, d + 0.06, o.sill ?? o.wall, true);
  });
}

/** A glazed door of one or two leaves standing in front of a pane at depth d: stiles, rails, long handles, closer, mat, sill. */
export function door(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, o: { leaves?: number; col?: RGB; handle?: RGB; kick?: number; w?: number; mat?: boolean; bar?: 'long' | 'knob' | 'push' } = {}) {
  const n = o.leaves ?? 1, c = L(o.col ?? BLACK), hd = L(o.handle ?? INOX), w = o.w ?? 0.06, s = (u1 - u0) / n;
  k.detail(() => {
    for (const u of [u0 - 0.05, u1]) f.box('metal', u, u + 0.05, y0, y1 + 0.05, d - 0.05, d + 0.1, c);
    f.box('metal', u0 - 0.05, u1 + 0.05, y1, y1 + 0.06, d - 0.05, d + 0.1, c, true);
    for (let i = 0; i < n; i++) {
      const a = u0 + i * s + 0.008, b = a + s - 0.016, e = d + 0.02, t = e + 0.045;
      for (const [p, q, r, v] of [[a, a + w, y0 + 0.02, y1 - 0.01], [b - w, b, y0 + 0.02, y1 - 0.01], [a + w, b - w, y0 + 0.02, y0 + 0.02 + (o.kick ?? 0.14)], [a + w, b - w, y1 - 0.01 - w, y1 - 0.01]]) f.box('metal', p, q, r, v, e, t, c);
      const h = n === 1 || i % 2 === 0 ? b - w / 2 : a + w / 2;
      if (o.bar === 'knob') f.box('metal', h - 0.1, h + 0.03, y0 + 0.98, y0 + 1.01, t, t + 0.05, hd, true), f.box('metal', h - 0.03, h + 0.03, y0 + 0.9, y0 + 1.1, t, t + 0.012, hd);
      else if (o.bar === 'push') f.box('metal', a + 0.05, b - 0.05, y0 + 1.0, y0 + 1.06, t, t + 0.06, hd, true);
      else {
        f.box('metal', h - 0.015, h + 0.015, y0 + 0.75, y0 + 1.65, t + 0.04, t + 0.07, hd, true);
        for (const y of [0.85, 1.55]) f.box('metal', h - 0.01, h + 0.01, y0 + y - 0.01, y0 + y + 0.01, t, t + 0.05, hd);
      }
      f.box('metal', a + 0.1, a + 0.38, y1 - w - 0.02, y1 - w + 0.05, t, t + 0.04, hd); // its closer
    }
    f.box('metal', u0 - 0.03, u1 + 0.03, y0, y0 + 0.025, d - 0.05, d + 0.14, hd);
    if (o.mat !== false) f.box('conc', u0 + 0.05, u1 - 0.05, y0, y0 + 0.02, d + 0.25, d + 0.95, L(rgb(48, 46, 46)));
  });
}

/** A small lamp on the wall with its pool of light going down (and up). */
export function sconce(k: Kit, f: Face, u: number, y: number, o: { d?: number; col?: RGB; up?: boolean; case?: RGB; h?: number; w?: number; warm?: number } = {}) {
  const d = o.d ?? 0, h = o.h ?? 0.2, w = o.w ?? 0.045, q = o.warm ?? 1;
  k.detail(() => {
    f.box('metal', u - w, u + w, y, y + h, d, d + w * 2, L(o.case ?? BLACK), true);
    f.box('lamp', u - w * 0.7, u + w * 0.7, y - 0.012, y, d + 0.01, d + w * 1.8, { col: o.col ?? rgb(255, 226, 176) }, true);
    f.wash(u - 0.42, u + 0.42, y - 0.02, y - 1.7, d + 0.012, shade(rgb(190, 142, 84), 0.5 * q));
    if (o.up) f.wash(u - 0.42, u + 0.42, y + h, y + h + 1.5, d + 0.012, shade(rgb(190, 142, 84), 0.42 * q));
  });
}

/** A round pipe down the wall, its clamps, a shoe at its foot. */
export function pipe(k: Kit, f: Face, u: number, y0: number, y1: number, o: { d?: number; r?: number; col?: RGB } = {}) {
  const r = o.r ?? 0.05, d = (o.d ?? 0) + r + 0.03, c = L(o.col ?? rgb(112, 112, 110));
  k.detail(() => {
    const p = f.xz(u, d);
    k.tube('metal', p[0], p[1], r, y0, y1, c, 8);
    for (let y = y0 + 0.5; y < y1; y += 1.6) f.box('metal', u - r - 0.015, u + r + 0.015, y, y + 0.04, d - r - 0.03, d + r + 0.01, L(shade(c.col, 0.8)));
    f.wire('metal', [[u, y0 + 0.06, d], [u, y0, d + 0.14]], r * 1.7, c);
  });
}

/** A camera on a short arm, looking down the street. */
export function camera(k: Kit, f: Face, u: number, y: number, d = 0, turn = 0.6) {
  k.detail(() => {
    const c = L(rgb(196, 197, 196)), a = f.at(u, y, d + 0.16), t = Math.atan2(f.n[0], f.n[1]) + turn, e: V3 = [a[0] + Math.sin(t) * 0.24, a[1] - 0.07, a[2] + Math.cos(t) * 0.24];
    f.box('metal', u - 0.05, u + 0.05, y - 0.05, y + 0.05, d, d + 0.03, c);
    k.bar('metal', f.at(u, y, d), a, 0.03, 0.03, c);
    k.bar('metal', a, e, 0.085, 0.085, c);
    k.bar('metal', e, [e[0] + Math.sin(t) * 0.01, e[1], e[2] + Math.cos(t) * 0.01], 0.07, 0.07, L(BLACK));
  });
}

/** An outdoor unit standing on a bracket, its two pipes in a white sheath going up to a hole. */
export function unit(k: Kit, f: Face, u: number, y: number, d = 0, rise = 0.9, sheath: RGB = rgb(186, 184, 176)) {
  k.detail(() => {
    const c = L(rgb(190, 190, 184)), g = L(rgb(58, 60, 62)), b = L(rgb(120, 122, 122));
    for (const s of [-0.3, 0.3]) f.box('metal', u + s - 0.02, u + s + 0.02, y - 0.05, y, d, d + 0.5, b, true), f.wire('metal', [[u + s, y - 0.05, d + 0.42], [u + s, y - 0.38, d + 0.02]], 0.03, b);
    f.box('metal', u - 0.4, u + 0.4, y, y + 0.58, d + 0.12, d + 0.44, c, true);
    const ring = (r: number) => Array.from({ length: 12 }, (_, i) => [u - 0.1 + Math.cos(i * 0.5236) * r, y + 0.29 + Math.sin(i * 0.5236) * r] as V2);
    f.plate('metal', ring(0.24), d + 0.44, d + 0.455, g, g), f.plate('metal', ring(0.07), d + 0.455, d + 0.47, c, c);
    for (let i = 0; i < 5; i++) f.box('metal', u - 0.33, u + 0.13, y + 0.1 + i * 0.095, y + 0.108 + i * 0.095, d + 0.455, d + 0.465, c);
    f.box('metal', u + 0.18, u + 0.34, y + 0.08, y + 0.5, d + 0.44, d + 0.447, L(rgb(164, 165, 160)));
    f.wire('metal', [[u + 0.38, y + 0.2, d + 0.2], [u + 0.52, y + 0.2, d + 0.06], [u + 0.52, y + rise, d + 0.05]], 0.07, L(sheath));
  });
}

/** Slats in a frame: an air grille. */
export function grille(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d = 0, col: RGB = rgb(92, 94, 96)) {
  k.detail(() => {
    f.rect('metal', u0, u1, y0, y1, d + 0.004, L(shade(col, 0.25)));
    f.frame({ u0, u1, y0, y1 }, d, 0.03, 0.03, L(col));
    for (let y = y0 + 0.06; y < y1 - 0.04; y += 0.06) f.box('metal', u0 + 0.02, u1 - 0.02, y, y + 0.025, d, d + 0.022, L(col));
  });
}

/** Gas meters and the yellow pipe that feeds them, or boxes for electricity. */
export function meters(k: Kit, f: Face, u: number, y: number, n: number, d = 0, gas = true) {
  k.detail(() => {
    const c = L(gas ? rgb(168, 168, 160) : rgb(150, 152, 150)), p = L(rgb(178, 150, 62));
    for (let i = 0; i < n; i++) {
      const a = u + i * 0.34;
      f.box('metal', a - 0.12, a + 0.12, y, y + 0.28, d + 0.05, d + 0.2, c, true);
      f.box('metal', a - 0.06, a + 0.06, y + 0.15, y + 0.22, d + 0.2, d + 0.206, L(rgb(40, 42, 44)));
      if (gas) f.wire('metal', [[a - 0.07, y + 0.28, d + 0.12], [a - 0.07, y + 0.46, d + 0.06]], 0.03, p);
    }
    if (gas) f.wire('metal', [[u - 0.2, y + 0.46, d + 0.05], [u + n * 0.34 - 0.1, y + 0.46, d + 0.05]], 0.04, p);
  });
}

/** A blue number plate, as on every house here. */
export function number(k: Kit, f: Face, u: number, y: number, d = 0) {
  k.detail(() => {
    f.plate('metal', [[-0.15, 0], [0.15, 0], [0.15, 0.2], [0.07, 0.26], [-0.07, 0.26], [-0.15, 0.2]].map(([a, b]) => [u + a, y + b] as V2), d, d + 0.012, L(rgb(38, 62, 118)));
    f.rect('metal', u - 0.07, u + 0.07, y + 0.03, y + 0.11, d + 0.014, L(rgb(196, 198, 200))), f.rect('metal', u - 0.1, u + 0.1, y + 0.145, y + 0.175, d + 0.014, L(rgb(196, 198, 200)));
  });
}

/** Paper taped behind or on the glass: hours, a card, a bill. */
export function notice(k: Kit, f: Face, u: number, y: number, w: number, h: number, d: number, paper: RGB = rgb(216, 212, 202), ink: RGB = rgb(60, 58, 58)) {
  k.detail(() => {
    const g = (c: RGB): Look => ({ col: c, aux: [0.02, 0.06, 0] });
    f.rect('face', u, u + w, y, y + h, d, g(paper));
    for (let i = 0, n = Math.max(2, Math.floor(h / 0.05)); i < n - 1; i++) f.rect('face', u + w * 0.12, u + w * (i ? 0.5 + ((i * 37) % 38) / 100 : 0.7), y + h - (i + 1) * (h / n) - 0.006, y + h - (i + 1) * (h / n) + (i ? 0.006 : 0.016), d + 0.002, g(ink));
  });
}

/** A pot with something green in it; tall > 0 makes a small tree of it. */
export function pot(k: Kit, x: number, y: number, z: number, r: number, h: number, seed: number, o: { col?: RGB; green?: number; tall?: number; square?: boolean } = {}) {
  k.detail(() => {
    const c = L(o.col ?? rgb(126, 124, 118)), R = o.green ?? r * 1.9;
    if (o.square) k.box('conc', x, y, z, r, h, r, seed % 2 ? 0.1 : -0.06, c);
    else {
      const n = 12, ring = (q: number, yy: number): V3[] => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * 6.2832) * q, yy, z + Math.sin((i / n) * 6.2832) * q]);
      const a = ring(r * 0.74, y), b = ring(r, y + h), e = ring(r * 0.86, y + h), u = ring(r * 0.86, y + h - 0.05);
      const N = (i: number): V3 => [Math.cos((i / n) * 6.2832), 0, Math.sin((i / n) * 6.2832)];
      for (let i = 0; i < n; i++) k.tri('conc', a[i + 1], a[i], b[i], c, undefined, [N(i + 1), N(i), N(i)]), k.tri('conc', a[i + 1], b[i], b[i + 1], c, undefined, [N(i + 1), N(i), N(i + 1)]), k.quad('conc', b[i + 1], b[i], e[i], e[i + 1], c), k.quad('conc', e[i + 1], e[i], u[i], u[i + 1], c);
      k.cap('conc', u.slice(0, n).map((p) => [p[0], p[2]] as V2), y + h - 0.05, L(rgb(58, 46, 38)));
    }
    if (o.tall) {
      const t = y + h + o.tall;
      k.bar('conc', [x, y + h - 0.05, z], [x + 0.05, t - R * 0.3, z + 0.03], 0.05, 0.05, L(rgb(92, 76, 62)));
      k.shrub(x, t - R * 0.7, z, R, seed), k.shrub(x + R * 0.3, t - R * 0.2, z - R * 0.2, R * 0.7, seed + 50);
    } else k.shrub(x, y + h - 0.06, z, R, seed);
  });
}

/** A broad-leaved street or garden tree: a trunk that forks, clumps of leaves about its boughs. */
export function tree(k: Kit, x: number, y: number, z: number, h: number, seed: number, r = h * 0.28, multi = 1) {
  const R = rng(seed * 13 + 5), bk = L(rgb(96, 88, 78));
  for (let s = 0; s < multi; s++) {
    const a = s * 2.1 + R() * 2, ox = multi > 1 ? Math.cos(a) * 0.14 : 0, oz = multi > 1 ? Math.sin(a) * 0.14 : 0, t0: V3 = [x + ox, y - 0.1, z + oz], t1: V3 = [x + ox * 3 + (R() - 0.5) * 0.3, y + h * 0.45, z + oz * 3 + (R() - 0.5) * 0.3], w = h * (multi > 1 ? 0.016 : 0.026);
    k.bar('conc', t0, t1, w, w, bk);
    k.detail(() => {
      for (let i = 0; i < 4; i++) { const b = i * 1.6 + R(), e: V3 = [t1[0] + Math.cos(b) * r * 0.6, y + h * (0.62 + 0.2 * R()), t1[2] + Math.sin(b) * r * 0.6]; k.bar('conc', t1, e, w * 0.55, w * 0.55, bk); }
    });
  }
  for (let i = 0; i < 9; i++) { const b = i * 2.4 + R(), q = i < 2 ? 0.1 : 0.55 + 0.3 * R(), v = 0.5 + (i / 9) * 0.34; k.shrub(x + Math.cos(b) * r * q, y + h * v, z + Math.sin(b) * r * q, r * (0.62 + 0.2 * R()), seed * 31 + i); }
}

/** A long planter with a hedge or grasses in it. */
export function planter(k: Kit, f: Face, u0: number, u1: number, d0: number, d1: number, y: number, h: number, l: Look, seed: number, o: { m?: Mat; r?: number; gap?: number } = {}) {
  k.detail(() => {
    f.box(o.m ?? 'stone', u0, u1, y, y + h, d0, d1, l, true);
    const r = o.r ?? 0.4, g = o.gap ?? r * 1.35, c = f.at(0, y + h + 0.004, 0)[1], e = 0.05;
    k.quad('conc', f.at(u0 + e, c, d1 - e), f.at(u1 - e, c, d1 - e), f.at(u1 - e, c, d0 + e), f.at(u0 + e, c, d0 + e), L(rgb(58, 46, 38)));
    for (let u = u0 + r * 0.8, i = 0; u < u1 - r * 0.4; u += g, i++) { const p = f.at(u, y + h - 0.04, (d0 + d1) / 2 + ((i * 7) % 3 - 1) * 0.06); k.shrub(p[0], p[1], p[2], r * (0.85 + ((i * 5) % 4) * 0.09), seed + i); }
  });
}

/** A board on two legs put out before the door, written on both sides. */
export function easel(k: Kit, f: Face, u: number, d: number, yaw = 0, y = 0, o: { h?: number; col?: RGB; pic?: boolean } = {}) {
  k.detail(() => {
    const h = o.h ?? 1.05, w = 0.3, p = f.xz(u, d), c = Math.cos(yaw), s = Math.sin(yaw), fr = L(o.col ?? rgb(104, 74, 50));
    for (const e of [1, -1]) {
      const g = new Face(k, [p[0] + (-f.t[0] * c - f.n[0] * s) * w * e + (f.n[0] * c - f.t[0] * s) * 0.2 * e, p[1] + (-f.t[1] * c - f.n[1] * s) * w * e + (f.n[1] * c - f.t[1] * s) * 0.2 * e], [p[0] + (f.t[0] * c + f.n[0] * s) * w * e + (f.n[0] * c - f.t[0] * s) * 0.2 * e, p[1] + (f.t[1] * c + f.n[1] * s) * w * e + (f.n[1] * c - f.t[1] * s) * 0.2 * e]);
      const q = (a: number, b: number, t = 0): V3 => g.at(a, y + b, -0.19 * (b / h) + t), W = g.len;
      k.quad('metal', q(0, 0.12), q(W, 0.12), q(W, h), q(0, h), L(rgb(38, 42, 40)));
      for (const a of [0.015, W - 0.015]) k.bar('metal', q(a, 0), q(a, h), 0.035, 0.03, fr);
      for (const b of [0.12, h]) k.bar('metal', q(0, b), q(W, b), 0.035, 0.03, fr);
      const S = k.page.at('menu');
      if (o.pic !== false) k.quad('pic', q(0.05, 0.18, 0.006), q(W - 0.05, 0.18, 0.006), q(W - 0.05, h - 0.06, 0.006), q(0.05, h - 0.06, 0.006), { col: [0.8, 0.8, 0.8], aux: [0.05, 0.1, 1] }, [[S.u0, S.v0], [S.u0 + (S.u1 - S.u0) * 0.34, S.v0], [S.u0 + (S.u1 - S.u0) * 0.34, S.v1], [S.u0, S.v1]]);
    }
  });
}

/** A bicycle leaning a little, along direction `yaw` (0 is east). */
export function bike(k: Kit, x: number, y: number, z: number, yaw: number, col: RGB) {
  k.detail(() => {
    const c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, h: number, e = 0): V3 => [x + a * c - s * (h * 0.06 + e), y + h, z + a * s + c * (h * 0.06 + e)], out: V3 = [-s, 0, c], T = L(rgb(30, 30, 32)), C = L(col), M = L(rgb(150, 152, 154));
    for (const a of [-0.52, 0.52]) {
      const P = (i: number, r: number) => at(a + Math.cos(i * 0.5236) * r, 0.34 + Math.sin(i * 0.5236) * r);
      for (let i = 0; i < 12; i++) k.bar('metal', P(i, 0.33), P(i + 1, 0.33), 0.035, 0.04, T, out);
      for (let i = 0; i < 12; i += 2) k.bar('metal', at(a, 0.34), P(i, 0.32), 0.006, 0.006, M, out);
    }
    for (const [p, q, w] of [[at(-0.52, 0.34), at(-0.14, 0.3), 0.02], [at(-0.52, 0.34), at(-0.24, 0.78), 0.018], [at(-0.14, 0.3), at(-0.26, 0.9), 0.03], [at(-0.14, 0.3), at(0.36, 0.72), 0.035], [at(-0.24, 0.8), at(0.35, 0.84), 0.03], [at(0.52, 0.34), at(0.34, 0.94), 0.028]] as [V3, V3, number][]) k.bar('metal', p, q, w, w, C, out);
    k.bar('metal', at(0.34, 0.94, -0.26), at(0.34, 0.94, 0.26), 0.025, 0.025, T);
    k.bar('metal', at(-0.4, 0.92), at(-0.14, 0.93), 0.13, 0.05, T);
    k.bar('metal', at(-0.14, 0.3, -0.07), at(-0.14, 0.3, 0.07), 0.14, 0.14, M);
  });
}

/** Staple racks to lock bicycles to. */
export function racks(k: Kit, f: Face, u: number, d: number, n: number, y = 0, gap = 0.75) {
  k.detail(() => {
    for (let i = 0; i < n; i++) f.wire('metal', [[u + i * gap, y, d - 0.35], [u + i * gap, y + 0.75, d - 0.3], [u + i * gap, y + 0.75, d + 0.3], [u + i * gap, y, d + 0.35]], 0.05, L(INOX));
  });
}

/** A wooden bench on steel feet. */
export function bench(k: Kit, f: Face, u0: number, u1: number, d: number, y = 0, col: RGB = rgb(122, 88, 62), h = 0.43) {
  k.detail(() => {
    for (let i = 0; i < 4; i++) f.box('conc', u0, u1, y + h - 0.045, y + h, d - 0.2 + i * 0.105, d - 0.2 + i * 0.105 + 0.09, L(shade(col, 0.9 + (i % 2) * 0.12)), true);
    for (const u of [u0 + 0.2, u1 - 0.25]) f.box('metal', u, u + 0.05, y, y + h - 0.045, d - 0.18, d + 0.19, L(BLACK), true);
  });
}

/** A post that keeps cars off. */
export function bollard(k: Kit, x: number, y: number, z: number, o: { h?: number; r?: number; col?: RGB; lit?: boolean; band?: RGB } = {}) {
  const h = o.h ?? 0.85, r = o.r ?? 0.055;
  k.detail(() => {
    k.tube('metal', x, z, r, y, y + h, L(o.col ?? rgb(120, 122, 124)), 10);
    if (o.lit) k.tube('lamp', x, z, r * 1.02, y + h - 0.16, y + h - 0.06, { col: rgb(255, 226, 178) }, 10);
    if (o.band) k.tube('metal', x, z, r * 1.04, y + h - 0.24, y + h - 0.14, L(o.band), 10);
    k.tube('metal', x, z, r * 1.9, y, y + 0.02, L(rgb(90, 92, 94)), 10);
  });
}

/** A smokers' bin: a steel post with a tray of sand. */
export function ashtray(k: Kit, x: number, y: number, z: number) {
  k.detail(() => {
    k.tube('metal', x, z, 0.13, y, y + 0.62, L(rgb(128, 130, 132)), 12), k.tube('metal', x, z, 0.14, y + 0.6, y + 0.66, L(rgb(52, 54, 56)), 12), k.tube('conc', x, z, 0.115, y + 0.655, y + 0.665, L(rgb(168, 158, 138)), 12);
  });
}

/** A cable between two points, hanging. */
export function cable(k: Kit, a: V3, b: V3, sag: number, w = 0.02, col: RGB = rgb(26, 26, 28), n = 7) {
  k.detail(() => {
    const P = (i: number): V3 => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; };
    for (let i = 0; i < n; i++) k.bar('metal', P(i), P(i + 1), w, w, L(col));
  });
}

/** The coping of a parapet: a metal cap a little wider than the wall, with its joints. */
export function coping(k: Kit, f: Face, y: number, o: { in?: number; out?: number; t?: number; col?: RGB; ext?: number } = {}) {
  const t = o.t ?? 0.06, c = L(o.col ?? rgb(92, 94, 96), 2.4, 0), e = o.ext ?? 0.03;
  f.box('metal', -e, f.len + e, y, y + t, -(o.in ?? 0.25), o.out ?? 0.04, c, true);
}

/** A flat roof as one finds them: cooling units on rails, ducts with a cowl, a hatch, a rail of pipe. */
export function roofKit(k: Kit, f: Face, u0: number, u1: number, d0: number, d1: number, y: number, seed: number, n = 3) {
  const R = rng(seed);
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      const u = u0 + 0.6 + i * 1.15, d = d0 - 0.6;
      if (u > u1 - 0.5) break;
      for (const s of [-0.3, 0.3]) f.box('conc', u + s - 0.06, u + s + 0.06, y, y + 0.14, d - 0.3, d + 0.3, L(rgb(140, 138, 132)));
      f.box('metal', u - 0.46, u + 0.46, y + 0.14, y + 1.5, d - 0.3, d + 0.3, L(rgb(190, 190, 184)), true);
      for (const yy of [0.5, 1.12]) f.plate('metal', Array.from({ length: 12 }, (_, j) => [u - 0.06 + Math.cos(j * 0.5236) * 0.28, y + yy + Math.sin(j * 0.5236) * 0.28] as V2), d + 0.3, d + 0.315, L(rgb(58, 60, 62)), L(rgb(58, 60, 62)));
    }
    for (let i = 0; i < 2; i++) { const p = f.xz(u0 + (u1 - u0) * (0.3 + 0.5 * R()), d0 + (d1 - d0) * (0.4 + 0.5 * R())); k.tube('metal', p[0], p[1], 0.11, y, y + 0.7 + R() * 0.5, L(rgb(168, 170, 170)), 10), k.tube('metal', p[0], p[1], 0.18, y + 1.25, y + 1.36, L(rgb(150, 152, 152)), 10), k.tube('metal', p[0], p[1], 0.07, y + 0.7, y + 1.3, L(rgb(120, 122, 122)), 8); }
    f.wire('metal', [[u0 + 0.3, y + 0.12, d0 - 1.1], [u1 - 0.4, y + 0.12, d0 - 1.1], [u1 - 0.4, y + 0.12, d1 + 0.5]], 0.07, L(rgb(176, 176, 170)));
  });
}
