// What the buildings of this district share: looks, rounded and toothed outlines, storeys of glass between bands,
// standing fins, and a street front of piers with rooms behind.
import { room } from '../../indoors';
import { fitOut, type Trade } from '../../trades';
import { inset, outward, rgb, rng, type Face, type Hole, type Kit, type Look, type Mat, type RGB, type V2 } from '../../kit';
import { condenser } from '../ydp/fittings';
import { bollard, camera, coping, door, grille, notice, pipe, planter, roofKit, win } from '../itaewon/extras';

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
export function front(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, n: number, pier: number, l: Look, trades: Trade[], seed: number, o: { d?: number; m?: Mat; plinth?: number; pl?: Look; tint?: RGB; door?: number[]; frame?: RGB; bare?: number[] } = {}) {
  const w = (u1 - u0) / n, d = o.d ?? -0.6, p0 = y0 + (o.plinth ?? 0), fr = L(o.frame ?? DARK);
  for (let i = 0; i <= n; i++) f.box(o.m ?? 'stone', Math.max(u0, u0 + i * w - pier / 2), Math.min(u1, u0 + i * w + pier / 2), y0, y1, d - 0.2, 0, l);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + (i ? pier / 2 : pier / 2), b = u0 + (i + 1) * w - pier / 2, open = o.door?.includes(i);
    if (o.plinth && !open) f.box(o.m ?? 'stone', a, b, y0, p0, d - 0.1, d + 0.12, o.pl ?? l);
    const s = open ? y0 + 0.02 : p0;
    if (o.bare?.includes(i)) room(k, f, a, b, s, y1 - 0.02, d - 0.06, 5, { floor: rgb(150, 148, 142), wall: rgb(196, 194, 188), ceil: rgb(216, 216, 210), lamps: 'lines' }), f.pane(a, b, s, y1 - 0.02, d, 0.1, 1.15); // (its panes are covered, or nobody is in)
    else fitOut(k, f, a, b, s, y1 - 0.02, d, [trades[(seed + i) % trades.length]], seed + i * 3, o.tint);
    k.detail(() => {
      const H = { u0: a, u1: b, y0: s, y1 }, m = Math.max(1, Math.round((b - a) / 1.5)), us = every(a, b, m).slice(1, -1), t = Math.min(y0 + 2.7, y1 - 0.6), c = (a + b) / 2;
      const gap = open ? us.filter((u) => Math.abs(u - c) > 1.02) : us; // (the door stands between its own posts)
      f.frame(H, d, 0.07, 0.09, fr, { u: gap, y: y1 - y0 > 3.4 ? [t] : [] });
      if (open) door(k, f, c - 0.9, c + 0.9, y0, Math.min(y0 + 2.45, t), d, { leaves: 2, col: o.frame ?? DARK }), notice(k, f, c + 1.12, y0 + 1.25, 0.22, 0.32, d + 0.02);
      else if (!o.plinth) f.box(o.m === 'metal' ? 'metal' : 'stone', a, b, y0, y0 + 0.14, d, d + 0.14, l, true);
      // what one stands on and under in the recess: its paving, lamps in its ceiling and their light on the piers
      if (d < -0.45) {
        k.quad('conc', f.at(a, y0 + 0.012, 0), f.at(b, y0 + 0.012, 0), f.at(b, y0 + 0.012, d), f.at(a, y0 + 0.012, d), L(rgb(128, 126, 120), 0.6, 0.6));
        for (const u of every(a, b, Math.max(1, Math.round((b - a) / 2.2)), true)) f.box('lamp', u - 0.09, u + 0.09, y1 - 0.035, y1 - 0.015, d * 0.5 - 0.09, d * 0.5 + 0.09, { col: rgb(255, 232, 194) }, true);
      }
      if (pier > 0.3 && i % 2 === seed % 2) f.wash(Math.max(u0, u0 + i * w - pier * 0.5), u0 + i * w + pier * 0.5, y1 - 0.2, y0 + 0.5, 0.015, rgb(112, 92, 66));
    });
  }
}

/** The same towards yards and lanes: piers, windows sunk between them over a plain foot, a steel door, a pipe, grilles and coolers. */
export function backs(f: Face, u0: number, u1: number, y0: number, y1: number, n: number, pier: number, l: Look, m: Mat = 'stone') {
  const k = f.k, w = (u1 - u0) / n, mid = Math.floor(n / 2);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w, b = a + w, p = a + pier / 2, q = b - pier / 2, h: Hole = { u0: p, u1: q, y0: y0 + 1.1, y1: Math.min(y1 - 0.45, y0 + 3.2) };
    if (q - p < 0.9) { f.rect(m, a, b, y0, y1, -0.02, l, a); continue; }
    if (i === mid) {
      f.rect(m, a, b, y0, y1, -0.02, l, a);
      k.detail(() => {
        f.box('metal', (p + q) / 2 - 0.75, (p + q) / 2 + 0.75, y0, y0 + 2.2, -0.02, 0.04, L(rgb(96, 100, 102), 0.75, 0)), f.box('metal', (p + q) / 2 + 0.06, (p + q) / 2 + 0.1, y0 + 0.95, y0 + 1.15, 0.04, 0.1, L(STEEL));
        f.box('metal', (p + q) / 2 - 1, (p + q) / 2 + 1, y0 + 2.4, y0 + 2.48, -0.02, 0.8, L(DARK), true), f.box('lamp', (p + q) / 2 - 0.15, (p + q) / 2 + 0.15, y0 + 2.36, y0 + 2.4, 0.2, 0.3, { col: rgb(255, 232, 194) }, true);
      });
      camera(k, f, (p + q) / 2 + 1.1, y0 + 2.9), condenser(f, p + 0.35, y0 + 0.1, 0);
      continue;
    }
    f.wall(m, a, b, y0, y1, [h], l, -0.02);
    win(k, f, h, { deep: 0.2, m, wall: l, use: 0, col: rgb(74, 84, 90), d: -0.02, sill: null });
    if (i % 3 === 1) grille(k, f, p + 0.2, Math.min(q, p + 1.5), y0 + 0.3, y0 + 0.8, 0);
    if (i % 3 === 2) condenser(f, q - 0.5, y0 + 0.1, 0);
  }
  for (const u of every(u0, u1, n)) f.box(m, Math.max(u0, u - pier / 2), Math.min(u1, u + pier / 2), y0, y1, -0.3, 0.06, l);
  pipe(k, f, u0 + Math.min(0.5, pier), y0, y1, { d: 0.06 });
}

/** Before a street front: low hedges in stone troughs where there is no door, steel posts along the kerb side. */
export function kerb(k: Kit, f: Face, u0: number, u1: number, seed: number, o: { beds?: [number, number][]; d?: number; post?: number; gap?: number; l?: Look } = {}) {
  const d = o.d ?? 0.35;
  (o.beds ?? []).forEach(([a, b], i) => planter(k, f, a, b, d, d + 0.6, 0, 0.45, o.l ?? L(rgb(150, 148, 142), 1.2, 0), seed * 50 + i * 9, { r: 0.38 }));
  if (o.post) for (const u of every(u0, u1, Math.max(1, Math.round((u1 - u0) / (o.gap ?? 2.4))))) { const p = f.xz(u, o.post); bollard(k, p[0], 0, p[1], { r: 0.06 }); }
}

/** A flat roof made whole: a cap of sheet on the parapet, and on the deck behind it a rail, coolers, ducts, a hatch. */
export function roofTop(k: Kit, ring: V2[], top: number, deck: number, seed: number, o: { col?: RGB; out?: number; gear?: number; rail?: boolean } = {}) {
  const F = k.faces(ring), long = [...F].sort((a, b) => b.len - a.len)[0];
  for (const f of F) if (f.len > 1.2) k.detail(() => coping(k, f, top, { in: 0.34, out: o.out ?? 0.05, col: o.col }));
  if (o.gear !== 0) roofKit(k, long, long.len * 0.12, long.len * 0.12 + (o.gear ?? 5) * 1.2, -2.4, -Math.min(9, long.len * 0.25), deck, seed, o.gear ?? 5);
  if (o.rail) for (const f of F) if (f.len > 4) rail(f, 1.2, f.len - 1.2, deck, -1.1, 1.1, L(STEEL), 2.4);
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
