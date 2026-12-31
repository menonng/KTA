// What the buildings of this district share: looks, rounded and toothed outlines, storeys of glass between bands,
// standing fins, and a street front of piers with rooms behind.
import { fitOut, type Trade } from '../../trades';
import { inset, outward, rgb, rng, type Face, type Kit, type Look, type Mat, type RGB, type V2 } from '../../kit';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const DARK = rgb(44, 46, 50), STEEL = rgb(178, 182, 184), WHITE = rgb(214, 214, 210), DECK = rgb(122, 122, 118);

/** Corners x0..x1, z0..z1. */
export const rect = (x0: number, z0: number, x1: number, z1: number): V2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** The ring with corner i rounded to radius r(i). */
export function rounded(ring: V2[], r: number | ((i: number) => number), seg = 6): V2[] {
  const o = outward(ring), n = o.length, out: V2[] = [];
  o.forEach((p, i) => {
    const R = typeof r === 'number' ? r : r(i), a = o[(i + n - 1) % n], b = o[(i + 1) % n];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (R <= 0) return void out.push(p);
    const ua: V2 = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], ub: V2 = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    const half = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))) / 2, d = Math.min(R / Math.tan(half), la * 0.49, lb * 0.49);
    // (a curve through both ends that leans on the corner)
    const A: V2 = [p[0] + ua[0] * d, p[1] + ua[1] * d], B: V2 = [p[0] + ub[0] * d, p[1] + ub[1] * d], w = Math.sin(half);
    for (let j = 0; j <= seg; j++) {
      const t = j / seg, q = (1 - t) * (1 - t), m = 2 * t * (1 - t) * w, s = t * t, k = q + m + s;
      out.push([(A[0] * q + p[0] * m + B[0] * s) / k, (A[1] * q + p[1] * m + B[1] * s) / k]);
    }
  });
  return out;
}

/** The ring with its long sides folded: every other point `deep` further in. */
export function toothed(ring: V2[], pitch: number, deep: number): V2[] {
  const o = outward(ring), out: V2[] = [];
  o.forEach((a, i) => {
    const b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / pitch / 2) * 2, t: V2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    out.push(a);
    for (let j = 1; j < n; j++) out.push([a[0] + t[0] * ((l * j) / n) + (j % 2 ? t[1] * deep : 0), a[1] + t[1] * ((l * j) / n) - (j % 2 ? t[0] * deep : 0)]);
  });
  return out;
}

export interface Storeys {
  /** The band at each floor: how tall, how far out, of what. */
  band: number;
  out?: number;
  l: Look;
  m?: Mat;
  /** Panes: how wide, how many over each other. */
  pane?: number;
  nv?: number;
  col: RGB;
  use?: number;
  line?: number;
  dark?: boolean;
}
/** Storeys on one wall: a band at each floor with glass over it. */
export function storeys(f: Face, u0: number, u1: number, y0: number, n: number, fh: number, o: Storeys) {
  const k = f.k, w = u1 - u0, out = o.out ?? 0.15, nu = Math.max(1, Math.round(w / (o.pane ?? 1.5)));
  for (let i = 0; i < n; i++) {
    const y = y0 + i * fh, t = y + o.band;
    f.rect(o.m ?? 'metal', u0, u1, y, t, out, o.l);
    if (out > 0.02) {
      k.quad(o.m ?? 'metal', f.at(u0, t, out), f.at(u1, t, out), f.at(u1, t, 0), f.at(u0, t, 0), o.l);
      k.quad(o.m ?? 'metal', f.at(u0, y, 0), f.at(u1, y, 0), f.at(u1, y, out), f.at(u0, y, out), o.l);
    }
    f.glass(u0, u1, t, y + fh, 0, { nu, nv: o.nv ?? 1, col: o.col, line: o.line ?? 0.03, use: o.use ?? 0, dark: o.dark });
  }
}

/** Upright fins on a wall: front and two sides each. */
export function fins(m: Mat, f: Face, us: number[], w: number, y0: number, y1: number, d0: number, d1: number, l: Look) {
  for (const u of us) {
    const a = u - w / 2, b = u + w / 2, P = (q: number, y: number, d: number) => f.at(q, y, d);
    f.rect(m, a, b, y0, y1, d1, l);
    f.k.quad(m, P(a, y0, d0), P(a, y0, d1), P(a, y1, d1), P(a, y1, d0), l);
    f.k.quad(m, P(b, y0, d1), P(b, y0, d0), P(b, y1, d0), P(b, y1, d1), l);
  }
}
export const every = (u0: number, u1: number, n: number, half = false) => Array.from({ length: half ? n : n + 1 }, (_, i) => u0 + ((u1 - u0) * (i + (half ? 0.5 : 0))) / n);

/** A belt round a ring, standing `out` from it. */
export function belt(k: Kit, m: Mat, ring: V2[], y0: number, y1: number, out: number, l: Look) {
  const o = inset(ring, -out);
  k.ring(m, o, y0, y1, l);
  k.cap(m, o, y1, l, false, [ring]);
  k.cap(m, o, y0, l, true, [ring]);
}

/** A street front: piers every so often, a beam, rooms behind clear glass, doors in the middle bay. */
export function front(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, n: number, pier: number, l: Look, trades: Trade[], seed: number, o: { d?: number; m?: Mat; plinth?: number; pl?: Look; tint?: RGB; door?: number[]; frame?: RGB } = {}) {
  const w = (u1 - u0) / n, d = o.d ?? -0.6, p0 = y0 + (o.plinth ?? 0), fr = L(o.frame ?? DARK);
  for (let i = 0; i <= n; i++) f.box(o.m ?? 'stone', Math.max(u0, u0 + i * w - pier / 2), Math.min(u1, u0 + i * w + pier / 2), y0, y1, d - 0.2, 0, l);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + (i ? pier / 2 : pier / 2), b = u0 + (i + 1) * w - pier / 2, open = o.door?.includes(i);
    if (o.plinth && !open) f.box(o.m ?? 'stone', a, b, y0, p0, d - 0.1, d + 0.12, o.pl ?? l);
    const s = open ? y0 + 0.02 : p0;
    fitOut(k, f, a, b, s, y1 - 0.02, d, [trades[(seed + i) % trades.length]], seed + i * 3, o.tint);
    k.detail(() => {
      const H = { u0: a, u1: b, y0: s, y1 }, m = Math.max(1, Math.round((b - a) / 1.5)), us = every(a, b, m).slice(1, -1), t = Math.min(y0 + 2.7, y1 - 0.6);
      f.frame(H, d, 0.07, 0.09, fr, { u: us, y: y1 - y0 > 3.4 ? [t] : [] });
      if (open) {
        const c = (a + b) / 2;
        for (const q of [-0.9, 0, 0.9]) f.box('metal', c + q - 0.035, c + q + 0.035, y0, y0 + 2.45, d, d + 0.12, fr);
        f.box('metal', c - 0.93, c + 0.93, y0 + 2.38, y0 + 2.5, d, d + 0.14, fr);
        for (const q of [-0.1, 0.1]) f.box('metal', c + q - 0.015, c + q + 0.015, y0 + 0.8, y0 + 1.6, d + 0.12, d + 0.17, L(STEEL));
        f.box('conc', c - 1.3, c + 1.3, y0, y0 + 0.02, d, 0.6, L(rgb(96, 94, 90)));
      }
    });
  }
}

/** The same towards yards and lanes: piers and lit rooms, no fittings. */
export function backs(f: Face, u0: number, u1: number, y0: number, y1: number, n: number, pier: number, l: Look, m: Mat = 'stone') {
  f.room(u0, u1, y0 + 0.6, y1, -0.3, 6, y1 - y0 - 0.6, 0);
  f.box(m, u0, u1, y0, y0 + 0.6, -0.4, 0, l);
  for (const u of every(u0, u1, n)) f.box(m, Math.max(u0, u - pier / 2), Math.min(u1, u + pier / 2), y0, y1, -0.4, 0.02, l);
}

/** Roof plant: a louvred house, fans, tanks. */
export function roofPlant(k: Kit, x: number, z: number, y: number, w: number, d: number, h: number, yaw: number, seed: number, col: RGB = rgb(172, 172, 168)) {
  const r = rng(seed), c = Math.cos(yaw), s = Math.sin(yaw), at = (i: number, j: number): V2 => [x + i * c + j * s, z - i * s + j * c];
  k.box('metal', x, y, z, w / 2, h, d / 2, yaw, L(col, 1.2, 0));
  k.detail(() => {
    for (let i = 0; i < 5; i++) {
      const p = at(w * 0.62 + (i % 2) * 2.6, -d * 0.4 + i * (d * 0.2));
      k.box('metal', p[0], y + 0.3, p[1], 1, 1.4 + r() * 0.6, 0.9, yaw, L(rgb(190, 192, 190), 0.16, 0));
      k.tube('metal', p[0], p[1], 0.6, y + 1.9, y + 2.2 + r() * 0.3, L(DARK), 10);
    }
    const p = at(-w * 0.3, 0);
    k.tube('metal', p[0], p[1], 0.07, y + h, y + h + 5.5, L(rgb(188, 188, 184)), 6);
  });
}
/** Railing along a face at a height. */
export function rail(f: Face, u0: number, u1: number, y: number, d: number, h = 1.1, l: Look = L(STEEL), gap = 1.5) {
  f.k.detail(() => {
    const n = Math.max(1, Math.round((u1 - u0) / gap));
    for (const u of every(u0, u1, n)) f.box('metal', u - 0.025, u + 0.025, y, y + h, d - 0.05, d, l, true);
    for (const t of [h, h * 0.66, h * 0.33]) f.box('metal', u0, u1, y + t - 0.03, y + t, d - 0.05, d, l, true);
  });
}
